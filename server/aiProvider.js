/**
 * StudyNova AI — Universal Multi-Provider Real LLM Engine
 * Supports: Google Gemini, Groq Cloud, OpenAI, Anthropic Claude, OpenRouter, and Local Ollama.
 * Zero fake responses. Strict real LLM execution with streaming, live model listing, and safe error handling.
 */

export const PROVIDER_DEFAULTS = {
  gemini: {
    label: 'Google Gemini',
    model: 'gemini-3.8-flash',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    requiresKey: true,
    keyUrl: 'https://aistudio.google.com/apikey',
  },
  groq: {
    label: 'Groq Cloud',
    model: 'llama-3.3-70b-versatile',
    baseUrl: 'https://api.groq.com/openai/v1',
    requiresKey: true,
    keyUrl: 'https://console.groq.com/keys',
  },
  openai: {
    label: 'OpenAI',
    model: 'gpt-4.1-mini',
    baseUrl: 'https://api.openai.com/v1',
    requiresKey: true,
    keyUrl: 'https://platform.openai.com/api-keys',
  },
  anthropic: {
    label: 'Anthropic Claude',
    model: 'claude-haiku-5-5',
    baseUrl: 'https://api.anthropic.com/v1',
    requiresKey: true,
    keyUrl: 'https://console.anthropic.com/settings/keys',
  },
  openrouter: {
    label: 'OpenRouter',
    model: 'openrouter/free',
    baseUrl: 'https://openrouter.ai/api/v1',
    requiresKey: true,
    keyUrl: 'https://openrouter.ai/keys',
  },
  ollama: {
    label: 'Local Ollama',
    model: 'llama3.2',
    baseUrl: 'http://localhost:11434/v1',
    requiresKey: false,
    keyUrl: 'https://ollama.com/download',
  },
};

export const SUPPORTED_PROVIDERS = Object.keys(PROVIDER_DEFAULTS);

/**
 * Safely extract JSON (object or array) from an LLM response string.
 * Handles markdown code fences and surrounding prose.
 */
export function extractJson(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('AI returned empty output while JSON was expected.');
  }

  let cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    // Fallback: locate the outermost JSON array or object
    const firstBracket = cleaned.indexOf('[');
    const lastBracket = cleaned.lastIndexOf(']');
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');

    const candidates = [];
    if (firstBracket !== -1 && lastBracket > firstBracket) {
      candidates.push(cleaned.slice(firstBracket, lastBracket + 1));
    }
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      candidates.push(cleaned.slice(firstBrace, lastBrace + 1));
    }

    // Prefer whichever starts earlier in the string
    candidates.sort((a, b) => cleaned.indexOf(a) - cleaned.indexOf(b));

    for (const candidate of candidates) {
      try {
        return JSON.parse(candidate);
      } catch {}
    }

    const err = new Error('The AI model did not return valid JSON. Please retry the request.');
    err.code = 'AI_INVALID_JSON';
    err.statusCode = 502;
    throw err;
  }
}

export class AIProviderService {
  /**
   * Resolve active configuration from request headers or server environment variables.
   * Priority: request headers > server .env variables > safe defaults.
   * @param {Record<string, string | string[] | undefined>} reqHeaders
   */
  static resolveConfig(reqHeaders = {}) {
    const getHeader = (name) => {
      const val = reqHeaders[name.toLowerCase()];
      if (Array.isArray(val)) return (val[0] || '').trim();
      return typeof val === 'string' ? val.trim() : '';
    };

    const headerKey = getHeader('x-ai-api-key') || getHeader('x-gemini-key');
    const headerProvider = getHeader('x-ai-provider').toLowerCase();
    const headerModel = getHeader('x-ai-model');
    const headerBaseUrl = getHeader('x-ai-base-url');

    // 1. Determine Provider
    let provider = 'gemini';
    if (headerProvider && SUPPORTED_PROVIDERS.includes(headerProvider)) {
      provider = headerProvider;
    } else if (process.env.AI_PROVIDER && SUPPORTED_PROVIDERS.includes(process.env.AI_PROVIDER.toLowerCase())) {
      provider = process.env.AI_PROVIDER.toLowerCase();
    } else if (process.env.GEMINI_API_KEY) {
      provider = 'gemini';
    } else if (process.env.GROQ_API_KEY) {
      provider = 'groq';
    } else if (process.env.OPENAI_API_KEY) {
      provider = 'openai';
    } else if (process.env.ANTHROPIC_API_KEY) {
      provider = 'anthropic';
    } else if (process.env.OPENROUTER_API_KEY) {
      provider = 'openrouter';
    }

    // 2. Determine API Key matching the active provider (only use env fallback when appropriate)
    const envKeyByProvider = {
      gemini: process.env.GEMINI_API_KEY || process.env.AI_API_KEY || '',
      groq: process.env.GROQ_API_KEY || process.env.AI_API_KEY || '',
      openai: process.env.OPENAI_API_KEY || process.env.AI_API_KEY || '',
      anthropic: process.env.ANTHROPIC_API_KEY || process.env.AI_API_KEY || '',
      openrouter: process.env.OPENROUTER_API_KEY || process.env.AI_API_KEY || '',
      ollama: process.env.AI_API_KEY || '',
    };

    const apiKey = headerKey || (envKeyByProvider[provider] || '').trim();
    const keySource = headerKey ? 'client' : apiKey ? 'env' : 'none';

    // 3. Determine Model
    const defaults = PROVIDER_DEFAULTS[provider] || PROVIDER_DEFAULTS.gemini;
    const model = headerModel || (process.env.AI_MODEL || '').trim() || defaults.model;

    // 4. Determine Base URL
    const rawBaseUrl = headerBaseUrl || (process.env.AI_BASE_URL || '').trim() || defaults.baseUrl;
    const baseUrl = rawBaseUrl.replace(/\/+$/, '');

    return { provider, apiKey, keySource, model, baseUrl };
  }

  /**
   * Ensure required credentials exist before making an upstream LLM request.
   */
  static assertCredentials(config) {
    const defaults = PROVIDER_DEFAULTS[config.provider];
    if (!defaults) {
      const err = new Error(`Unsupported AI provider "${config.provider}". Supported: ${SUPPORTED_PROVIDERS.join(', ')}.`);
      err.code = 'INVALID_PROVIDER';
      err.statusCode = 400;
      throw err;
    }

    if (defaults.requiresKey && !config.apiKey) {
      const err = new Error(
        `AI_KEY_MISSING: No API key configured for ${defaults.label}. Open AI Engine settings in the top navbar or set your key in server .env.`
      );
      err.code = 'AI_KEY_MISSING';
      err.statusCode = 401;
      throw err;
    }
  }

  /**
   * Parse upstream error responses consistently and attach useful HTTP status codes.
   */
  static async buildUpstreamError(response, providerLabel) {
    const errText = await response.text().catch(() => '');
    let message = `${providerLabel} API Error (HTTP ${response.status})`;
    try {
      const parsed = JSON.parse(errText);
      const detail =
        parsed.error?.message ||
        (typeof parsed.error === 'string' ? parsed.error : '') ||
        parsed.message;
      if (detail) message = `${providerLabel} Error: ${detail}`;
    } catch {
      if (errText) message = `${providerLabel} Error (HTTP ${response.status}): ${errText.slice(0, 300)}`;
    }

    const err = new Error(message);
    err.statusCode = response.status;
    if (response.status === 429) err.code = 'RATE_LIMITED';
    else if (response.status === 401 || response.status === 403) err.code = 'INVALID_API_KEY';
    else if (response.status === 404) err.code = 'MODEL_NOT_FOUND';
    else err.code = 'AI_API_ERROR';
    return err;
  }

  /**
   * Normalize conversation history so it stays valid for strict providers (Gemini/Anthropic).
   */
  static normalizeMessages(messages = []) {
    const cleaned = messages
      .filter((m) => m && typeof m.content === 'string' && m.content.trim() !== '' && (m.role === 'user' || m.role === 'assistant'))
      .map((m) => ({ role: m.role, content: m.content.trim() }));

    if (cleaned.length === 0) {
      return [{ role: 'user', content: 'Hello' }];
    }
    return cleaned;
  }

  /**
   * Non-streaming real LLM completion.
   */
  static async complete(systemPrompt, messages = [], config, options = {}) {
    this.assertCredentials(config);
    const normalized = this.normalizeMessages(messages);

    if (config.provider === 'gemini') {
      return this.callGemini(systemPrompt, normalized, config, options);
    }
    if (config.provider === 'anthropic') {
      return this.callAnthropic(systemPrompt, normalized, config, options);
    }
    return this.callOpenAICompatible(systemPrompt, normalized, config, options);
  }

  /**
   * Streaming real LLM completion — yields text delta chunks via callback onChunk(delta).
   * Returns full accumulated text.
   */
  static async streamComplete(systemPrompt, messages = [], config, options = {}, onChunk = () => {}, signal) {
    this.assertCredentials(config);
    const normalized = this.normalizeMessages(messages);

    if (config.provider === 'gemini') {
      return this.streamGemini(systemPrompt, normalized, config, options, onChunk, signal);
    }
    if (config.provider === 'anthropic') {
      return this.streamAnthropic(systemPrompt, normalized, config, options, onChunk, signal);
    }
    return this.streamOpenAICompatible(systemPrompt, normalized, config, options, onChunk, signal);
  }

  /**
   * Fetch live available model IDs from the configured provider.
   */
  static async listModels(config) {
    if (config.provider === 'ollama') {
      // Ollama exposes /api/tags on the host root (strip trailing /v1 if present)
      const rootUrl = config.baseUrl.replace(/\/v1\/?$/, '');
      const res = await fetch(`${rootUrl}/api/tags`);
      if (!res.ok) throw await this.buildUpstreamError(res, 'Ollama');
      const data = await res.json();
      return (data.models || []).map((m) => ({
        id: m.name || m.model,
        label: m.name || m.model,
      }));
    }

    this.assertCredentials(config);

    if (config.provider === 'gemini') {
      const url = `${config.baseUrl}/models?key=${encodeURIComponent(config.apiKey)}`;
      const res = await fetch(url);
      if (!res.ok) throw await this.buildUpstreamError(res, 'Gemini');
      const data = await res.json();
      return (data.models || [])
        .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
        .map((m) => ({
          id: (m.name || '').replace(/^models\//, ''),
          label: m.displayName || (m.name || '').replace(/^models\//, ''),
        }))
        .filter((m) => m.id);
    }

    if (config.provider === 'anthropic') {
      const res = await fetch(`${config.baseUrl}/models`, {
        headers: {
          'x-api-key': config.apiKey,
          'anthropic-version': '2023-06-01',
        },
      });
      if (!res.ok) throw await this.buildUpstreamError(res, 'Anthropic');
      const data = await res.json();
      return (data.data || []).map((m) => ({
        id: m.id,
        label: m.display_name || m.id,
      }));
    }

    // OpenAI / Groq / OpenRouter
    const headers = {};
    if (config.apiKey) headers['Authorization'] = `Bearer ${config.apiKey}`;
    const res = await fetch(`${config.baseUrl}/models`, { headers });
    if (!res.ok) throw await this.buildUpstreamError(res, PROVIDER_DEFAULTS[config.provider]?.label || 'AI');
    const data = await res.json();
    return (data.data || [])
      .map((m) => ({
        id: m.id,
        label: m.name || m.id,
      }))
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  // -----------------------------------------------------------
  // GOOGLE GEMINI REST API
  // -----------------------------------------------------------
  static buildGeminiBody(systemPrompt, messages, options = {}) {
    const contents = messages.map((msg) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }],
    }));

    const body = {
      contents,
      generationConfig: {
        temperature: options.temperature ?? 0.4,
        maxOutputTokens: options.maxTokens ?? 2048,
      },
    };

    if (systemPrompt) {
      body.system_instruction = { parts: [{ text: systemPrompt }] };
    }

    if (options.jsonMode) {
      body.generationConfig.responseMimeType = 'application/json';
    }
    return body;
  }

  static async callGemini(systemPrompt, messages, config, options = {}) {
    const url = `${config.baseUrl}/models/${encodeURIComponent(config.model)}:generateContent?key=${encodeURIComponent(config.apiKey)}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(this.buildGeminiBody(systemPrompt, messages, options)),
      signal: AbortSignal.timeout(45000),
    });

    if (!response.ok) {
      throw await this.buildUpstreamError(response, 'Gemini');
    }

    const data = await response.json();
    const candidate = data.candidates?.[0];
    const parts = candidate?.content?.parts || [];
    // Skip Gemini thinking parts (p.thought === true) so reasoning never corrupts JSON output
    const text = parts
      .filter((p) => !p.thought && typeof p.text === 'string')
      .map((p) => p.text)
      .join('');

    if (!text) {
      if (candidate?.finishReason === 'SAFETY') {
        throw new Error('Gemini blocked this response under safety filters. Please rephrase your question.');
      }
      if (candidate?.finishReason === 'MAX_TOKENS') {
        throw new Error('Gemini ran out of output tokens before finishing. Try fewer questions or a faster Flash model.');
      }
      throw new Error('Gemini API returned an empty response.');
    }
    return text;
  }

  static async streamGemini(systemPrompt, messages, config, options = {}, onChunk, signal) {
    const url = `${config.baseUrl}/models/${encodeURIComponent(config.model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(config.apiKey)}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(this.buildGeminiBody(systemPrompt, messages, options)),
      signal,
    });

    if (!response.ok) {
      throw await this.buildUpstreamError(response, 'Gemini');
    }

    let fullText = '';
    await this.readSSEStream(response, (dataStr) => {
      try {
        const parsed = JSON.parse(dataStr);
        const parts = parsed.candidates?.[0]?.content?.parts || [];
        const delta = parts
          .filter((p) => !p.thought && typeof p.text === 'string')
          .map((p) => p.text)
          .join('');
        if (delta) {
          fullText += delta;
          onChunk(delta);
        }
      } catch {}
    });

    if (!fullText) {
      throw new Error('Gemini stream returned an empty response.');
    }
    return fullText;
  }

  // -----------------------------------------------------------
  // ANTHROPIC CLAUDE MESSAGES API
  // -----------------------------------------------------------
  static buildAnthropicBody(systemPrompt, messages, config, options = {}, stream = false) {
    // Merge consecutive messages with the same role for Anthropic API strictness
    const merged = [];
    for (const msg of messages) {
      if (merged.length > 0 && merged[merged.length - 1].role === msg.role) {
        merged[merged.length - 1].content += `\n\n${msg.content}`;
      } else {
        merged.push({ role: msg.role, content: msg.content });
      }
    }
    if (merged.length === 0 || merged[0].role !== 'user') {
      merged.unshift({ role: 'user', content: 'Hello' });
    }

    const body = {
      model: config.model,
      max_tokens: options.maxTokens ?? 2048,
      temperature: options.temperature ?? 0.4,
      messages: merged,
    };
    if (systemPrompt) body.system = systemPrompt;
    if (stream) body.stream = true;
    return body;
  }

  static async callAnthropic(systemPrompt, messages, config, options = {}) {
    const response = await fetch(`${config.baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(this.buildAnthropicBody(systemPrompt, messages, config, options, false)),
    });

    if (!response.ok) {
      throw await this.buildUpstreamError(response, 'Anthropic');
    }

    const data = await response.json();
    const text = (data.content || [])
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('');

    if (!text) {
      throw new Error('Anthropic API returned an empty response.');
    }
    return text;
  }

  static async streamAnthropic(systemPrompt, messages, config, options = {}, onChunk, signal) {
    const response = await fetch(`${config.baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(this.buildAnthropicBody(systemPrompt, messages, config, options, true)),
      signal,
    });

    if (!response.ok) {
      throw await this.buildUpstreamError(response, 'Anthropic');
    }

    let fullText = '';
    await this.readSSEStream(response, (dataStr) => {
      try {
        const parsed = JSON.parse(dataStr);
        if (parsed.type === 'content_block_delta' && parsed.delta?.type === 'text_delta' && parsed.delta.text) {
          fullText += parsed.delta.text;
          onChunk(parsed.delta.text);
        }
      } catch {}
    });

    if (!fullText) {
      throw new Error('Anthropic stream returned an empty response.');
    }
    return fullText;
  }

  // -----------------------------------------------------------
  // OPENAI-COMPATIBLE API (OpenAI / Groq / OpenRouter / Ollama)
  // -----------------------------------------------------------
  static buildOpenAIBody(systemPrompt, messages, config, options = {}, stream = false) {
    const formattedMessages = [];
    if (systemPrompt) {
      formattedMessages.push({ role: 'system', content: systemPrompt });
    }
    for (const m of messages) {
      formattedMessages.push({ role: m.role, content: m.content });
    }

    const body = {
      model: config.model,
      messages: formattedMessages,
      temperature: options.temperature ?? 0.4,
      max_tokens: options.maxTokens ?? 2048,
    };

    // Only set response_format json_object when caller explicitly asks for an object.
    // Array prompts (quizzes/flashcards) fail with HTTP 400 on OpenAI/Groq if json_object is forced!
    if (options.jsonMode && options.jsonObject === true) {
      body.response_format = { type: 'json_object' };
    }

    if (stream) {
      body.stream = true;
    }
    return body;
  }

  static getOpenAIHeaders(config) {
    const headers = { 'Content-Type': 'application/json' };
    if (config.apiKey) {
      headers['Authorization'] = `Bearer ${config.apiKey}`;
    }
    if (config.provider === 'openrouter') {
      headers['HTTP-Referer'] = 'http://localhost:3000';
      headers['X-Title'] = 'StudyNova AI';
    }
    return headers;
  }

  static async callOpenAICompatible(systemPrompt, messages, config, options = {}) {
    const endpoint = `${config.baseUrl}/chat/completions`;
    const providerLabel = PROVIDER_DEFAULTS[config.provider]?.label || config.provider;

    let response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: this.getOpenAIHeaders(config),
        body: JSON.stringify(this.buildOpenAIBody(systemPrompt, messages, config, options, false)),
      });
    } catch (networkErr) {
      const err = new Error(
        config.provider === 'ollama'
          ? `Cannot reach local Ollama at ${config.baseUrl}. Make sure Ollama is installed and running ("ollama serve").`
          : `Network error connecting to ${providerLabel}: ${networkErr.message}`
      );
      err.code = 'NETWORK_ERROR';
      err.statusCode = 502;
      throw err;
    }

    if (!response.ok) {
      throw await this.buildUpstreamError(response, providerLabel);
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content;
    if (!reply) {
      throw new Error(`${providerLabel} returned an empty response.`);
    }
    return reply;
  }

  static async streamOpenAICompatible(systemPrompt, messages, config, options = {}, onChunk, signal) {
    const endpoint = `${config.baseUrl}/chat/completions`;
    const providerLabel = PROVIDER_DEFAULTS[config.provider]?.label || config.provider;

    let response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: this.getOpenAIHeaders(config),
        body: JSON.stringify(this.buildOpenAIBody(systemPrompt, messages, config, options, true)),
        signal,
      });
    } catch (networkErr) {
      if (networkErr.name === 'AbortError') throw networkErr;
      const err = new Error(
        config.provider === 'ollama'
          ? `Cannot reach local Ollama at ${config.baseUrl}. Make sure Ollama is installed and running ("ollama serve").`
          : `Network error connecting to ${providerLabel}: ${networkErr.message}`
      );
      err.code = 'NETWORK_ERROR';
      err.statusCode = 502;
      throw err;
    }

    if (!response.ok) {
      throw await this.buildUpstreamError(response, providerLabel);
    }

    let fullText = '';
    await this.readSSEStream(response, (dataStr) => {
      if (dataStr === '[DONE]') return;
      try {
        const parsed = JSON.parse(dataStr);
        const delta = parsed.choices?.[0]?.delta?.content;
        if (delta) {
          fullText += delta;
          onChunk(delta);
        }
      } catch {}
    });

    if (!fullText) {
      throw new Error(`${providerLabel} stream returned an empty response.`);
    }
    return fullText;
  }

  /**
   * Shared SSE stream reader for Gemini, Anthropic, and OpenAI-compatible responses.
   */
  static async readSSEStream(response, onData) {
    if (!response.body) {
      throw new Error('Streaming body is unavailable from AI provider response.');
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith(':')) continue;
        if (trimmed.startsWith('data:')) {
          const dataStr = trimmed.slice(5).trim();
          if (dataStr) onData(dataStr);
        }
      }
    }

    if (buffer.trim().startsWith('data:')) {
      const dataStr = buffer.trim().slice(5).trim();
      if (dataStr) onData(dataStr);
    }
  }
}
