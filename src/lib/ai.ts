import { TutorResponseMode } from '../types';

export type AIProviderId = 'gemini' | 'groq' | 'openai' | 'anthropic' | 'openrouter' | 'ollama';

export interface AIClientConfig {
  provider: AIProviderId;
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export interface AIProviderMeta {
  id: AIProviderId;
  name: string;
  desc: string;
  defaultModel: string;
  defaultBaseUrl: string;
  requiresKey: boolean;
  keyUrl: string;
  keyPlaceholder: string;
}

export const AI_PROVIDERS: AIProviderMeta[] = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    desc: 'Free Tier & Multimodal',
    defaultModel: 'gemini-3.8-flash',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    requiresKey: true,
    keyUrl: 'https://aistudio.google.com/apikey',
    keyPlaceholder: 'AIzaSy...',
  },
  {
    id: 'groq',
    name: 'Groq Cloud',
    desc: 'Ultra-fast Llama 3.3',
    defaultModel: 'llama-3.3-70b-versatile',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    requiresKey: true,
    keyUrl: 'https://console.groq.com/keys',
    keyPlaceholder: 'gsk_...',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    desc: 'GPT-4.1 mini (1M ctx)',
    defaultModel: 'gpt-4.1-mini',
    defaultBaseUrl: 'https://api.openai.com/v1',
    requiresKey: true,
    keyUrl: 'https://platform.openai.com/api-keys',
    keyPlaceholder: 'sk-proj-...',
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    desc: 'Claude Haiku / Sonnet',
    defaultModel: 'claude-haiku-5-5',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    requiresKey: true,
    keyUrl: 'https://console.anthropic.com/settings/keys',
    keyPlaceholder: 'sk-ant-...',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    desc: 'Auto-Free & Multi-Model',
    defaultModel: 'openrouter/free',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    requiresKey: true,
    keyUrl: 'https://openrouter.ai/keys',
    keyPlaceholder: 'sk-or-v1-...',
  },
  {
    id: 'ollama',
    name: 'Local Ollama',
    desc: '100% Offline, No Key',
    defaultModel: 'llama3.2',
    defaultBaseUrl: 'http://localhost:11434/v1',
    requiresKey: false,
    keyUrl: 'https://ollama.com/download',
    keyPlaceholder: '',
  },
];

export interface AIModelOption {
  id: string;
  label: string;
}

export class AIError extends Error {
  code: string;
  statusCode?: number;
  constructor(message: string, code = 'AI_ERROR', statusCode?: number) {
    super(message);
    this.name = 'AIError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export function getAIConfig(): AIClientConfig {
  try {
    const raw = localStorage.getItem('studynova_ai_config');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        provider: parsed.provider || 'ollama',
        apiKey: parsed.apiKey || '',
        model: parsed.model || 'llama3.2',
        baseUrl: parsed.baseUrl || '',
      };
    }
  } catch {}
  return {
    provider: 'ollama',
    apiKey: '',
    model: 'llama3.2',
    baseUrl: 'http://localhost:11434/v1',
  };
}

export function saveAIConfig(config: AIClientConfig): void {
  try {
    localStorage.setItem('studynova_ai_config', JSON.stringify(config));
  } catch (e) {
    console.error('Failed to save AI config to localStorage:', e);
  }
}

function hasSavedAIConfig(): boolean {
  try {
    return Boolean(localStorage.getItem('studynova_ai_config'));
  } catch {
    return false;
  }
}

function buildHeaders(config?: AIClientConfig): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  // Only send override headers when caller passed a custom config or user saved one in UI.
  // Otherwise let the backend server's .env (AI_PROVIDER / AI_MODEL / API key) take full control.
  if (!config && !hasSavedAIConfig()) {
    return headers;
  }
  const active = config || getAIConfig();
  if (active.apiKey) headers['x-ai-api-key'] = active.apiKey;
  if (active.provider) headers['x-ai-provider'] = active.provider;
  if (active.model) headers['x-ai-model'] = active.model;
  if (active.baseUrl) headers['x-ai-base-url'] = active.baseUrl;
  return headers;
}

async function parseErrorResponse(res: Response): Promise<AIError> {
  let errMessage = `AI Server responded with status ${res.status}`;
  let errCode = 'AI_ERROR';
  try {
    const errJson = await res.json();
    if (errJson.message) errMessage = errJson.message;
    if (errJson.error) errCode = errJson.error;
  } catch {
    const text = await res.text().catch(() => '');
    if (text) errMessage = text;
  }

  if (errCode === 'AI_KEY_MISSING' || res.status === 401) {
    window.dispatchEvent(new CustomEvent('studynova:open-ai-settings'));
  }

  return new AIError(errMessage, errCode, res.status);
}

async function fetchAIEndpoint<T>(endpoint: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 50000);
  const onExternalAbort = () => controller.abort();
  signal?.addEventListener('abort', onExternalAbort);

  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      if (signal?.aborted) throw err;
      throw new AIError(
        'The AI model took too long to respond (>50s). Try selecting a faster Flash model in AI Engine or fewer questions (3 Qs).',
        'TIMEOUT'
      );
    }
    throw new AIError(
      `Cannot connect to AI backend server at ${endpoint}. Please ensure the backend is running ("pnpm run server" on port 3001).`,
      'SERVER_UNREACHABLE'
    );
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);
  }

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  return (await res.json()) as T;
}

export interface AIChatPayload {
  messages: { role: 'user' | 'assistant'; content: string }[];
  level?: string;
  language?: string;
  mode?: TutorResponseMode;
  subject?: string;
  documentContext?: string;
}

export interface ChatStreamCallbacks {
  onMeta?: (meta: { provider: string; model: string }) => void;
  onChunk: (delta: string, accumulated: string) => void;
  signal?: AbortSignal;
}

export const aiService = {
  async getHealth(customConfig?: AIClientConfig): Promise<{
    serverOnline: boolean;
    provider?: string;
    model?: string;
    hasApiKey?: boolean;
    keySource?: string;
  }> {
    try {
      const res = await fetch('/api/health', {
        headers: customConfig ? buildHeaders(customConfig) : buildHeaders(),
      });
      if (!res.ok) return { serverOnline: false };
      const data = await res.json();
      return {
        serverOnline: true,
        provider: data.provider,
        model: data.model,
        hasApiKey: data.hasApiKey,
        keySource: data.keySource,
      };
    } catch {
      return { serverOnline: false };
    }
  },

  async listModels(customConfig?: AIClientConfig): Promise<{ provider: string; models: AIModelOption[] }> {
    const res = await fetch('/api/ai/models', {
      method: 'POST',
      headers: buildHeaders(customConfig),
      body: JSON.stringify({}),
    });
    if (!res.ok) {
      throw await parseErrorResponse(res);
    }
    return await res.json();
  },

  async testConnection(customConfig?: AIClientConfig): Promise<{
    success: boolean;
    latencyMs: number;
    reply: string;
    provider: string;
    model: string;
    keySource?: string;
  }> {
    let res: Response;
    try {
      res = await fetch('/api/ai/test-connection', {
        method: 'POST',
        headers: buildHeaders(customConfig),
        body: JSON.stringify({}),
      });
    } catch {
      throw new AIError(
        'Backend server is offline. Start it with "pnpm run server" (or run.bat) and retry.',
        'SERVER_UNREACHABLE'
      );
    }

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new AIError(errJson.message || `Test failed with status ${res.status}`, errJson.error || 'TEST_FAILED', res.status);
    }
    return await res.json();
  },

  // 1A. AI Study Tutor Chat (non-streaming)
  async chat(payload: AIChatPayload, signal?: AbortSignal): Promise<string> {
    const data = await fetchAIEndpoint<{ reply: string }>('/api/ai/chat', payload, signal);
    return data.reply;
  },

  // 1B. AI Study Tutor Chat (real SSE streaming)
  async chatStream(payload: AIChatPayload, callbacks: ChatStreamCallbacks): Promise<{ reply: string; provider?: string; model?: string }> {
    let res: Response;
    try {
      res = await fetch('/api/ai/chat/stream', {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
        signal: callbacks.signal,
      });
    } catch (err: any) {
      if (err?.name === 'AbortError') throw err;
      throw new AIError(
        'Cannot connect to AI backend server. Ensure "pnpm run server" is running on port 3001.',
        'SERVER_UNREACHABLE'
      );
    }

    if (!res.ok) {
      throw await parseErrorResponse(res);
    }

    if (!res.body) {
      // Graceful fallback to non-streaming if browser lacks ReadableStream
      const reply = await this.chat(payload, callbacks.signal);
      callbacks.onChunk(reply, reply);
      return { reply };
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let accumulated = '';
    let provider: string | undefined;
    let model: string | undefined;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const jsonStr = trimmed.slice(5).trim();
        if (!jsonStr) continue;

        let evt: any;
        try {
          evt = JSON.parse(jsonStr);
        } catch {
          continue;
        }

        if (evt.type === 'meta') {
          provider = evt.provider;
          model = evt.model;
          callbacks.onMeta?.({ provider: evt.provider, model: evt.model });
        } else if (evt.type === 'chunk' && evt.delta) {
          accumulated += evt.delta;
          callbacks.onChunk(evt.delta, accumulated);
        } else if (evt.type === 'done') {
          provider = evt.provider || provider;
          model = evt.model || model;
          if (!accumulated && evt.reply) {
            accumulated = evt.reply;
            callbacks.onChunk(evt.reply, accumulated);
          }
        } else if (evt.type === 'error') {
          if (evt.error === 'AI_KEY_MISSING') {
            window.dispatchEvent(new CustomEvent('studynova:open-ai-settings'));
          }
          throw new AIError(evt.message || 'Streaming AI request failed.', evt.error || 'AI_STREAM_ERROR');
        }
      }
    }

    return { reply: accumulated, provider, model };
  },

  // 2. AI Quiz Generator
  async generateQuiz(params: { topic: string; count?: number; difficulty?: string; documentText?: string }) {
    const data = await fetchAIEndpoint<{ questions: any[] }>('/api/ai/generate-quiz', params);
    return data.questions;
  },

  // 3. AI Notes Generator
  async generateNotes(params: { topic: string; documentText?: string; level?: string }): Promise<string> {
    const data = await fetchAIEndpoint<{ content: string }>('/api/ai/generate-notes', params);
    return data.content;
  },

  // 4. AI Summarizer
  async summarize(text: string, length = 'medium'): Promise<string> {
    const data = await fetchAIEndpoint<{ summary: string }>('/api/ai/summarize', { text, length });
    return data.summary;
  },

  // 5. AI Flashcards Generator
  async generateFlashcards(topic: string, count = 5, documentText?: string) {
    const data = await fetchAIEndpoint<{ flashcards: any[] }>('/api/ai/generate-flashcards', { topic, count, documentText });
    return data.flashcards;
  },

  // 6. AI Code Assistant
  async codeAssistant(code: string, language: string, action: string = 'explain'): Promise<string> {
    const data = await fetchAIEndpoint<{ result: string }>('/api/ai/code-assistant', { code, language, action });
    return data.result;
  },

  // 7. AI Exam Answer Generator
  async generateExamAnswer(question: string, marks = 10, wordLimit = 250, subject = 'General'): Promise<string> {
    const data = await fetchAIEndpoint<{ answer: string }>('/api/ai/exam-answer', { question, marks, wordLimit, subject });
    return data.answer;
  },

  // 8. AI Study Planner & Exam Roadmap
  async generatePlanner(subjects: string[], examDates: any[], dailyHours = 4, weakAreas = ''): Promise<string> {
    const data = await fetchAIEndpoint<{ plan: string }>('/api/ai/generate-planner', { subjects, examDates, dailyHours, weakAreas });
    return data.plan;
  },

  // 9. AI English Assistant & Gym
  async englishGym(action: string, prompt: string): Promise<string> {
    const data = await fetchAIEndpoint<{ reply: string }>('/api/ai/english-gym', { action, prompt });
    return data.reply;
  },

  // 10. AI Mind Map Generator
  async generateMindMap(topic: string): Promise<any> {
    const data = await fetchAIEndpoint<{ tree: any }>('/api/ai/generate-mindmap', { topic });
    return data.tree;
  },

  // 11. AI Weak Topic Diagnostic
  async weakTopicAnalysis(params: { weakTopics: string[]; avgAccuracy?: number; totalTests?: number; subject?: string }): Promise<string> {
    const data = await fetchAIEndpoint<{ analysis: string }>('/api/ai/weak-topic-analysis', params);
    return data.analysis;
  },
};
