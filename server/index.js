import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { AIProviderService, PROVIDER_DEFAULTS, extractJson } from './aiProvider.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Consistent, honest error response helper (never leaks API keys)
function handleAIError(res, err, featureName) {
  console.error(`[AI Error in ${featureName}]:`, err?.code || 'ERROR', err?.message || err);
  const status = err?.statusCode || (err?.code === 'AI_KEY_MISSING' ? 401 : 500);
  return res.status(status).json({
    error: err?.code || 'AI_EXECUTION_ERROR',
    message: err?.message || `Failed to generate real AI response for ${featureName}.`,
    feature: featureName,
  });
}

// Shared system prompt builder for AI Study Tutor (used by both /chat and /chat/stream)
function buildTutorSystemPrompt({ level, language, mode, subject, documentContext }) {
  const modeInstructions = {
    simple: 'Explain in very simple, intuitive, jargon-free language with everyday analogies for a beginner.',
    hinglish: 'Explain in natural, encouraging Indian student Hinglish (Hindi conversational phrases written in Latin alphabet, e.g. "Iska core logic ye hai..."). Keep technical terms in standard English.',
    english: 'Explain in clear, fluent, articulate English with standard academic vocabulary.',
    short: 'Provide a concise, direct answer in 3 to 4 crisp sentences with high impact.',
    detailed: 'Provide an in-depth, comprehensive explanation covering theoretical background, step-by-step derivations, and real-world significance.',
    exam: 'Format as a top-scoring university exam answer: 1. Definition, 2. Key Formula/Equations, 3. Point-wise Explanation, 4. Summary & Common Traps.',
    'step-by-step': 'Provide a clear step-by-step numbered breakdown. Each step must build logically on the previous one.',
    examples: 'Include at least 2 concrete, realistic, real-world examples and sample test cases illustrating this concept.',
    code: 'Provide clean, optimized, production-quality code with line-by-line comments, time/space complexity analysis, and edge case handling.',
    interview: 'Provide an articulate, structured tech interview answer, highlighting trade-offs and likely interviewer follow-up questions.',
  };

  const languageMap = {
    en: 'English',
    hi: 'Hindi (use Devanagari script for explanations, keep formulas/code in English)',
    hinglish: 'Hinglish (natural mix of Hindi in Latin script and English technical terms)',
  };

  const modeInstruction = modeInstructions[mode] || 'Provide a clear, pedagogical, step-by-step academic explanation.';
  const resolvedLanguage = languageMap[language] || language || 'English';

  return `You are StudyNova AI, a world-class academic tutor and university mentor.
Subject Domain: ${subject || 'General Academic Studies'}
Student Curriculum Level: ${level || 'Undergraduate'}
Language Preference: ${resolvedLanguage}
Response Style: ${modeInstruction}
${documentContext ? `\nContext from the student's uploaded study document (ground your answer in this content and say clearly if the answer is not in the document):\n"""\n${String(documentContext).slice(0, 12000)}\n"""` : ''}

Guidelines:
- Format mathematical equations in LaTeX: $$...$$ for display equations and $...$ for inline formulas.
- Use clean Markdown with bold keywords, bullet points, and fenced code blocks with language tags.
- Answer dynamically and accurately based on the student's exact question and conversation history.
- If you are unsure about a fact or a document does not contain the answer, say so honestly instead of guessing.`;
}

// -------------------------------------------------------------
// HEALTH, PROVIDERS, LIVE MODELS & CONNECTION TEST
// -------------------------------------------------------------
app.get('/api/health', (req, res) => {
  const config = AIProviderService.resolveConfig(req.headers);
  res.json({
    status: 'ok',
    server: 'StudyNova AI Real-LLM Backend',
    provider: config.provider,
    model: config.model,
    baseUrl: config.baseUrl,
    hasApiKey: Boolean(config.apiKey),
    keySource: config.keySource,
    providers: PROVIDER_DEFAULTS,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/ai/providers', (_req, res) => {
  res.json({ providers: PROVIDER_DEFAULTS });
});

app.post('/api/ai/models', async (req, res) => {
  try {
    const config = AIProviderService.resolveConfig(req.headers);
    const models = await AIProviderService.listModels(config);
    return res.json({
      provider: config.provider,
      models,
    });
  } catch (err) {
    return handleAIError(res, err, 'Model Listing');
  }
});

app.post('/api/ai/test-connection', async (req, res) => {
  const startTime = Date.now();
  try {
    const config = AIProviderService.resolveConfig(req.headers);
    const reply = await AIProviderService.complete(
      'You are a connectivity probe. Reply strictly with: OK',
      [{ role: 'user', content: 'Ping' }],
      config,
      { maxTokens: 32, temperature: 0 }
    );
    return res.json({
      success: true,
      provider: config.provider,
      model: config.model,
      keySource: config.keySource,
      latencyMs: Date.now() - startTime,
      reply: reply.trim(),
    });
  } catch (err) {
    return handleAIError(res, err, 'Connection Test');
  }
});

// -------------------------------------------------------------
// 1A. AI STUDY TUTOR CHAT (Standard JSON)
// -------------------------------------------------------------
app.post('/api/ai/chat', async (req, res) => {
  const { messages, level, language, mode, subject, documentContext } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'INVALID_REQUEST', message: 'messages array is required.' });
  }

  const systemPrompt = buildTutorSystemPrompt({ level, language, mode, subject, documentContext });

  try {
    const config = AIProviderService.resolveConfig(req.headers);
    const reply = await AIProviderService.complete(systemPrompt, messages, config, {
      temperature: 0.5,
      maxTokens: 2500,
    });
    return res.json({ reply, provider: config.provider, model: config.model });
  } catch (err) {
    return handleAIError(res, err, 'AI Study Tutor');
  }
});

// -------------------------------------------------------------
// 1B. AI STUDY TUTOR CHAT (Real Server-Sent Events Streaming)
// -------------------------------------------------------------
app.post('/api/ai/chat/stream', async (req, res) => {
  const { messages, level, language, mode, subject, documentContext } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'INVALID_REQUEST', message: 'messages array is required.' });
  }

  const config = AIProviderService.resolveConfig(req.headers);
  try {
    AIProviderService.assertCredentials(config);
  } catch (err) {
    return handleAIError(res, err, 'AI Study Tutor Stream');
  }

  const systemPrompt = buildTutorSystemPrompt({ level, language, mode, subject, documentContext });

  // Switch to SSE stream headers
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const abortController = new AbortController();
  let clientClosed = false;
  req.on('close', () => {
    clientClosed = true;
    abortController.abort();
  });

  const sendEvent = (payload) => {
    if (!clientClosed && !res.writableEnded) {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    }
  };

  sendEvent({ type: 'meta', provider: config.provider, model: config.model });

  try {
    const fullText = await AIProviderService.streamComplete(
      systemPrompt,
      messages,
      config,
      { temperature: 0.5, maxTokens: 2500 },
      (delta) => sendEvent({ type: 'chunk', delta }),
      abortController.signal
    );
    sendEvent({ type: 'done', reply: fullText, provider: config.provider, model: config.model });
  } catch (err) {
    if (!clientClosed && err?.name !== 'AbortError') {
      console.error('[AI Error in Chat Stream]:', err?.code || 'ERROR', err?.message || err);
      sendEvent({
        type: 'error',
        error: err?.code || 'AI_STREAM_ERROR',
        message: err?.message || 'Streaming failed.',
      });
    }
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
});

// -------------------------------------------------------------
// 2. AI NOTES GENERATOR
// -------------------------------------------------------------
app.post('/api/ai/generate-notes', async (req, res) => {
  const { topic, documentText, level = 'Undergraduate' } = req.body || {};
  if (!topic && !documentText) {
    return res.status(400).json({ error: 'INVALID_REQUEST', message: 'topic or documentText is required.' });
  }

  const systemPrompt = `You are an elite academic professor preparing comprehensive study notes for university students.
Curriculum Level: ${level}
Generate structured, clean Markdown study notes covering:
1. Executive Summary & Core Idea
2. Key Definitions & Theoretical Principles
3. Important Mathematical Formulations (in LaTeX $$...$$ where applicable)
4. High-Yield Exam Takeaways & Common Pitfalls
5. Subtopic-by-Subtopic Detailed Breakdown`;

  const userPrompt = documentText
    ? `Generate comprehensive study notes grounded ONLY in this uploaded document:\n"""\n${String(documentText).slice(0, 12000)}\n"""\nFocus title: "${topic || 'Uploaded Document'}"`
    : `Generate comprehensive, structured study notes on: "${topic}".`;

  try {
    const config = AIProviderService.resolveConfig(req.headers);
    const content = await AIProviderService.complete(
      systemPrompt,
      [{ role: 'user', content: userPrompt }],
      config,
      { temperature: 0.4, maxTokens: 3000 }
    );
    return res.json({ content, provider: config.provider, model: config.model });
  } catch (err) {
    return handleAIError(res, err, 'Notes Generator');
  }
});

// -------------------------------------------------------------
// 3. AI SUMMARIZER
// -------------------------------------------------------------
app.post('/api/ai/summarize', async (req, res) => {
  const { text, length = 'medium' } = req.body || {};
  if (!text || typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: 'INVALID_REQUEST', message: 'text string is required for summarization.' });
  }

  const lengthInstructions = {
    short: 'Summarize into 3 high-impact bullet points and a 1-sentence bottom line.',
    medium: 'Summarize into an executive summary, 5 key takeaways, and practical significance.',
    detailed: 'Provide a thorough section-by-section academic summary preserving all key arguments.',
  };

  const systemPrompt = `You are an academic summarizer. ${lengthInstructions[length] || lengthInstructions.medium} Use clean Markdown.`;

  try {
    const config = AIProviderService.resolveConfig(req.headers);
    const summary = await AIProviderService.complete(
      systemPrompt,
      [{ role: 'user', content: `Summarize the following content accurately:\n"""\n${text.slice(0, 12000)}\n"""` }],
      config,
      { temperature: 0.3, maxTokens: 1500 }
    );
    return res.json({ summary, provider: config.provider, model: config.model });
  } catch (err) {
    return handleAIError(res, err, 'Document Summarizer');
  }
});

// -------------------------------------------------------------
// 4. AI QUIZ GENERATOR (Strict JSON Array)
// -------------------------------------------------------------
app.post('/api/ai/generate-quiz', async (req, res) => {
  const { topic = 'General Academic', count = 5, difficulty = 'Medium', documentText } = req.body || {};
  const safeCount = Math.min(Math.max(Number(count) || 5, 1), 20);

  const systemPrompt = `You are an expert examination creator.
Generate exactly ${safeCount} multiple-choice questions on "${topic}" at "${difficulty}" difficulty.
${documentText ? `Base every question strictly on this document text:\n"""\n${String(documentText).slice(0, 10000)}\n"""` : ''}

Return strictly a valid JSON array (no markdown fences, no commentary) using this schema:
[
  {
    "id": "q1",
    "question": "Clear problem statement",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correct_index": 0,
    "explanation": "Why this option is right and others are wrong",
    "topic": "${topic}"
  }
]`;

  try {
    const config = AIProviderService.resolveConfig(req.headers);
    const raw = await AIProviderService.complete(
      systemPrompt,
      [{ role: 'user', content: `Generate ${safeCount} ${difficulty} MCQs on ${topic}. Return only the JSON array.` }],
      config,
      { temperature: 0.3, maxTokens: 2800, jsonMode: true, jsonObject: false }
    );

    const parsed = extractJson(raw);
    const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.questions) ? parsed.questions : null;
    if (!list || list.length === 0) {
      const err = new Error('AI did not return a valid list of quiz questions. Please try again.');
      err.code = 'AI_INVALID_JSON';
      err.statusCode = 502;
      throw err;
    }

    const questions = list
      .map((q, idx) => ({
        id: q.id || `q-${Date.now()}-${idx + 1}`,
        question: String(q.question || '').trim(),
        options: Array.isArray(q.options) ? q.options.map(String).filter(Boolean) : [],
        correct_index: Number.isFinite(Number(q.correct_index)) ? Number(q.correct_index) : 0,
        explanation: String(q.explanation || '').trim(),
        topic: String(q.topic || topic).trim(),
      }))
      .filter((q) => q.question && q.options.length >= 2);

    if (questions.length === 0) {
      const err = new Error('AI returned incomplete quiz questions. Please try again.');
      err.code = 'AI_INVALID_JSON';
      err.statusCode = 502;
      throw err;
    }

    return res.json({ questions, provider: config.provider, model: config.model });
  } catch (err) {
    return handleAIError(res, err, 'Quiz Generator');
  }
});

// -------------------------------------------------------------
// 5. AI FLASHCARD GENERATOR (Strict JSON Array)
// -------------------------------------------------------------
app.post('/api/ai/generate-flashcards', async (req, res) => {
  const { topic = 'Core Concepts', count = 5, documentText } = req.body || {};
  const safeCount = Math.min(Math.max(Number(count) || 5, 1), 20);

  const systemPrompt = `You are a cognitive learning specialist creating spaced-repetition flashcards.
Create exactly ${safeCount} active-recall flashcards for "${topic}".
${documentText ? `Base every card strictly on this document text:\n"""\n${String(documentText).slice(0, 10000)}\n"""` : ''}

Return strictly a valid JSON array (no markdown fences, no commentary) using this schema:
[
  {
    "question": "Specific active recall prompt",
    "answer": "Concise, accurate answer",
    "hint": "Short conceptual clue or mnemonic"
  }
]`;

  try {
    const config = AIProviderService.resolveConfig(req.headers);
    const raw = await AIProviderService.complete(
      systemPrompt,
      [{ role: 'user', content: `Generate ${safeCount} flashcards for "${topic}". Return only the JSON array.` }],
      config,
      { temperature: 0.4, maxTokens: 2200, jsonMode: true, jsonObject: false }
    );

    const parsed = extractJson(raw);
    const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.flashcards) ? parsed.flashcards : null;
    if (!list || list.length === 0) {
      const err = new Error('AI did not return a valid list of flashcards. Please try again.');
      err.code = 'AI_INVALID_JSON';
      err.statusCode = 502;
      throw err;
    }

    const flashcards = list.map((c) => ({
      question: String(c.question || '').trim(),
      answer: String(c.answer || '').trim(),
      hint: String(c.hint || '').trim(),
    }));

    return res.json({ flashcards, provider: config.provider, model: config.model });
  } catch (err) {
    return handleAIError(res, err, 'Flashcard Generator');
  }
});

// -------------------------------------------------------------
// 6. AI CODE ASSISTANT
// -------------------------------------------------------------
app.post('/api/ai/code-assistant', async (req, res) => {
  const { code, language = 'javascript', action = 'explain' } = req.body || {};
  if (!code || typeof code !== 'string' || !code.trim()) {
    return res.status(400).json({ error: 'INVALID_REQUEST', message: 'code is required.' });
  }

  const actionInstructions = {
    explain: 'Provide a clear line-by-line explanation, algorithmic intuition, and time/space complexity analysis.',
    debug: 'Identify bugs, edge cases, and logic errors. Provide the corrected code with fixes clearly explained.',
    optimize: 'Optimize for performance and readability. Compare Big-O time and space before and after.',
    generate: 'Write clean, well-commented, production-quality code solving the request with complexity analysis.',
    convert: 'Refactor the code into clean, idiomatic modern syntax with proper error handling.',
  };

  const systemPrompt = `You are a Principal Software Engineer and Computer Science Professor.
Action: ${actionInstructions[action] || actionInstructions.explain}
Language: ${language}
Use clean Markdown, complexity bounds in LaTeX ($$\\mathcal{O}(...)$$), and fenced code blocks.`;

  try {
    const config = AIProviderService.resolveConfig(req.headers);
    const result = await AIProviderService.complete(
      systemPrompt,
      [{ role: 'user', content: `Language: ${language}\nAction: ${action}\n\n${code}` }],
      config,
      { temperature: 0.2, maxTokens: 2500 }
    );
    return res.json({ result, provider: config.provider, model: config.model });
  } catch (err) {
    return handleAIError(res, err, 'Code Assistant');
  }
});

// -------------------------------------------------------------
// 7. AI EXAM ANSWER GENERATOR
// -------------------------------------------------------------
app.post('/api/ai/exam-answer', async (req, res) => {
  const { question, marks = 10, wordLimit = 250, subject = 'General Academic' } = req.body || {};
  if (!question || typeof question !== 'string' || !question.trim()) {
    return res.status(400).json({ error: 'INVALID_REQUEST', message: 'question is required.' });
  }

  const systemPrompt = `You are a Chief University Examiner drafting a full-marks model examination answer.
Subject: ${subject}
Question Weightage: ${marks} Marks
Target Word Limit: approximately ${wordLimit} words

Format requirements:
1. Introduction & Formal Definition
2. Governing Principles & Mathematical Formulations (LaTeX $$...$$ where applicable)
3. Structured Point-wise Body / Derivation
4. Concise Conclusion & Common Mistakes to Avoid`;

  try {
    const config = AIProviderService.resolveConfig(req.headers);
    const answer = await AIProviderService.complete(
      systemPrompt,
      [{ role: 'user', content: `Question: "${question}"` }],
      config,
      { temperature: 0.3, maxTokens: 2500 }
    );
    return res.json({ answer, provider: config.provider, model: config.model });
  } catch (err) {
    return handleAIError(res, err, 'Exam Answer Generator');
  }
});

// -------------------------------------------------------------
// 8. AI STUDY PLANNER & EXAM ROADMAP
// -------------------------------------------------------------
app.post('/api/ai/generate-planner', async (req, res) => {
  const { subjects = [], examDates = [], dailyHours = 4, weakAreas = '' } = req.body || {};

  const systemPrompt = `You are an elite academic advisor and schedule strategist.
Create a personalized, realistic 7-day study timetable and strategic exam roadmap.
Parameters:
- Enrolled Subjects: ${Array.isArray(subjects) && subjects.length > 0 ? subjects.join(', ') : 'Core Curriculum'}
- Exam Milestones: ${JSON.stringify(examDates)}
- Daily Available Focus Time: ${dailyHours} hours/day
- Student Identified Weak Areas: ${weakAreas || 'None specified'}

Structure the output with:
1. Strategic Weekly Focus Blueprint
2. Day-by-Day Schedule (Monday to Sunday) with realistic hourly blocks, subject allocations, and breaks
3. High-Yield Revision Tactics`;

  try {
    const config = AIProviderService.resolveConfig(req.headers);
    const plan = await AIProviderService.complete(
      systemPrompt,
      [{ role: 'user', content: 'Generate my personalized study masterplan based on my inputs.' }],
      config,
      { temperature: 0.4, maxTokens: 2500 }
    );
    return res.json({ plan, provider: config.provider, model: config.model });
  } catch (err) {
    return handleAIError(res, err, 'Study Planner');
  }
});

// -------------------------------------------------------------
// 9. AI ENGLISH ASSISTANT & COMMUNICATION GYM
// -------------------------------------------------------------
app.post('/api/ai/english-gym', async (req, res) => {
  const { action = 'sentence-audit', prompt } = req.body || {};
  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ error: 'INVALID_REQUEST', message: 'prompt is required.' });
  }

  const promptMap = {
    'sentence-audit': `You are an expert English Language and Academic Writing Coach.
Analyze the user's text:
1. Identify grammatical errors, awkward phrasing, and passive voice.
2. Provide a Polished Academic Version.
3. Provide a Professional Corporate Version.
4. Explain the key vocabulary and grammar improvements.`,
    grammar: `You are an expert English grammar coach.
Correct the user's sentence, explain every mistake clearly in simple language, and give a more natural improved version.`,
    'translation-check': `You are a bilingual Hindi-English linguistic coach.
Evaluate the student's translation from Hindi to English:
1. Score out of 10 with brief reasoning.
2. Highlight grammatical nuances.
3. Provide a natural, fluent English version.`,
    'interview-roleplay': `You are a Senior Tech Recruiter and University Viva Examiner.
Give 1 concise bullet point of constructive feedback on the candidate's latest response, then ask the next logical follow-up question.`,
  };

  const systemPrompt = promptMap[action] || 'You are an English communication coach. Provide clear, actionable feedback.';

  try {
    const config = AIProviderService.resolveConfig(req.headers);
    const reply = await AIProviderService.complete(
      systemPrompt,
      [{ role: 'user', content: prompt }],
      config,
      { temperature: 0.4, maxTokens: 2000 }
    );
    return res.json({ reply, provider: config.provider, model: config.model });
  } catch (err) {
    return handleAIError(res, err, 'English Gym');
  }
});

// -------------------------------------------------------------
// 10. AI MIND MAP GENERATOR (Strict JSON Object Tree)
// -------------------------------------------------------------
app.post('/api/ai/generate-mindmap', async (req, res) => {
  const { topic } = req.body || {};
  if (!topic || typeof topic !== 'string' || !topic.trim()) {
    return res.status(400).json({ error: 'INVALID_REQUEST', message: 'topic is required.' });
  }

  const systemPrompt = `You are a knowledge cartographer.
Create a hierarchical concept mind map JSON object for "${topic}".
Return ONLY a valid JSON object (no markdown fences) matching this schema:
{
  "id": "root",
  "label": "${topic}",
  "children": [
    {
      "id": "node_1",
      "label": "Major Subtopic 1",
      "children": [
        { "id": "node_1_1", "label": "Key Concept A" },
        { "id": "node_1_2", "label": "Key Concept B" }
      ]
    }
  ]
}`;

  try {
    const config = AIProviderService.resolveConfig(req.headers);
    const raw = await AIProviderService.complete(
      systemPrompt,
      [{ role: 'user', content: `Generate a JSON object concept mind map for "${topic}".` }],
      config,
      { temperature: 0.3, maxTokens: 2000, jsonMode: true, jsonObject: true }
    );
    const tree = extractJson(raw);
    if (!tree || typeof tree !== 'object' || !tree.label) {
      const err = new Error('AI did not return a valid mind map JSON tree. Please retry.');
      err.code = 'AI_INVALID_JSON';
      err.statusCode = 502;
      throw err;
    }
    return res.json({ tree, provider: config.provider, model: config.model });
  } catch (err) {
    return handleAIError(res, err, 'Mind Map Generator');
  }
});

// -------------------------------------------------------------
// 11. AI WEAK TOPIC ANALYSIS & REMEDIATION
// -------------------------------------------------------------
app.post('/api/ai/weak-topic-analysis', async (req, res) => {
  const { weakTopics = [], avgAccuracy = 0, totalTests = 0, subject = 'General' } = req.body || {};

  const systemPrompt = `You are an academic learning diagnostician.
Analyze this real student performance snapshot:
- Subject: ${subject}
- Tests Completed: ${totalTests}
- Average Accuracy: ${avgAccuracy}%
- Identified Weak Topics: ${Array.isArray(weakTopics) && weakTopics.length > 0 ? weakTopics.join(', ') : 'No critical weak topics recorded'}

Provide:
1. Root Cause Diagnosis (honestly reflecting the actual metrics above)
2. Targeted 3-Step Remediation Plan
3. Recommended Practice Routine`;

  try {
    const config = AIProviderService.resolveConfig(req.headers);
    const analysis = await AIProviderService.complete(
      systemPrompt,
      [{ role: 'user', content: 'Generate my diagnostic remediation report.' }],
      config,
      { temperature: 0.4, maxTokens: 2000 }
    );
    return res.json({ analysis, provider: config.provider, model: config.model });
  } catch (err) {
    return handleAIError(res, err, 'Weak Topic Analysis');
  }
});

// -------------------------------------------------------------
// START SERVER (Local) / EXPORT APP (Vercel Serverless)
// -------------------------------------------------------------
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    const config = AIProviderService.resolveConfig({});
    console.log(`StudyNova AI Real-LLM Server running on http://localhost:${PORT}`);
    console.log(`Active default provider: ${config.provider} | Model: ${config.model} | .env Key: ${config.apiKey ? 'CONFIGURED' : 'NOT SET (can also set via AI Engine UI)'}`);
  });
}

export default app;
