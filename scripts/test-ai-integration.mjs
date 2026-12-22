import { AIProviderService, extractJson, PROVIDER_DEFAULTS } from '../server/aiProvider.js';

console.log('------------------------------------------------------------');
console.log('🧪 StudyNova AI: Multi-Provider Real LLM Engine Tests');
console.log('------------------------------------------------------------');

let passedTests = 0;
let totalTests = 0;

function assert(condition, testName) {
  totalTests++;
  if (condition) {
    console.log(`✅ [PASS] ${testName}`);
    passedTests++;
  } else {
    console.error(`❌ [FAIL] ${testName}`);
    process.exitCode = 1;
  }
}

async function runTests() {
  // 1. Missing API key throws honest AI_KEY_MISSING error (zero fake fallback)
  try {
    const config = AIProviderService.resolveConfig({ 'x-ai-provider': 'gemini' });
    config.apiKey = '';
    await AIProviderService.complete('System test', [{ role: 'user', content: 'What is 2+2?' }], config);
    assert(false, 'Should throw AI_KEY_MISSING when API key is missing');
  } catch (err) {
    assert(err.code === 'AI_KEY_MISSING', 'Missing API key strictly throws AI_KEY_MISSING');
  }

  // 2. All 6 providers resolve properly with defaults
  const gemini = AIProviderService.resolveConfig({ 'x-ai-provider': 'gemini', 'x-ai-api-key': 'test-g' });
  assert(gemini.provider === 'gemini' && gemini.model === PROVIDER_DEFAULTS.gemini.model, 'Gemini provider & active default model resolved');

  const groq = AIProviderService.resolveConfig({ 'x-ai-provider': 'groq', 'x-ai-api-key': 'gsk_test' });
  assert(groq.provider === 'groq' && groq.baseUrl === 'https://api.groq.com/openai/v1', 'Groq provider & baseUrl resolved');

  const openai = AIProviderService.resolveConfig({ 'x-ai-provider': 'openai', 'x-ai-api-key': 'sk-test' });
  assert(openai.provider === 'openai' && openai.model === PROVIDER_DEFAULTS.openai.model, 'OpenAI provider & default model resolved');

  const anthropic = AIProviderService.resolveConfig({ 'x-ai-provider': 'anthropic', 'x-ai-api-key': 'sk-ant-test' });
  assert(anthropic.provider === 'anthropic' && anthropic.model === PROVIDER_DEFAULTS.anthropic.model, 'Anthropic Claude provider & default model resolved');

  const openrouter = AIProviderService.resolveConfig({ 'x-ai-provider': 'openrouter', 'x-ai-api-key': 'sk-or-test' });
  assert(openrouter.provider === 'openrouter' && openrouter.model === 'openrouter/free', 'OpenRouter provider & free auto-router resolved');

  const ollama = AIProviderService.resolveConfig({ 'x-ai-provider': 'ollama' });
  assert(ollama.provider === 'ollama' && ollama.baseUrl === 'http://localhost:11434/v1', 'Ollama local offline provider resolved');

  // 3. OpenAI-compatible JSON mode fix: never force json_object for array prompts
  const arrayBody = AIProviderService.buildOpenAIBody('Return JSON array', [{ role: 'user', content: 'quiz' }], groq, {
    jsonMode: true,
    jsonObject: false,
  });
  assert(arrayBody.response_format === undefined, 'Array JSON mode omits response_format json_object (avoids OpenAI/Groq 400 error)');

  const objBody = AIProviderService.buildOpenAIBody('Return JSON object', [{ role: 'user', content: 'mindmap' }], openai, {
    jsonMode: true,
    jsonObject: true,
  });
  assert(objBody.response_format?.type === 'json_object', 'Object JSON mode includes response_format json_object');

  // 4. Anthropic consecutive message merging & system prompt handling
  const anthBody = AIProviderService.buildAnthropicBody(
    'You are a tutor',
    [
      { role: 'assistant', content: 'Hi' },
      { role: 'user', content: 'Part 1' },
      { role: 'user', content: 'Part 2' },
    ],
    anthropic,
    { maxTokens: 512 },
    true
  );
  assert(anthBody.system === 'You are a tutor' && anthBody.stream === true, 'Anthropic sets system prompt & stream flag');
  assert(anthBody.messages[0].role === 'user', 'Anthropic body always begins with a user role message');
  assert(anthBody.messages.some((m) => m.content.includes('Part 1') && m.content.includes('Part 2')), 'Anthropic merges consecutive same-role messages');

  // 5. extractJson handles markdown fences, prose wrappers, and rejects bad output
  const fenced = extractJson('```json\n[{"question":"Q1"}]\n```');
  assert(Array.isArray(fenced) && fenced[0].question === 'Q1', 'extractJson strips markdown code fences');

  const proseWrapped = extractJson('Here is your result:\n{"id":"root","label":"AI","children":[]}\nHope this helps!');
  assert(proseWrapped.label === 'AI', 'extractJson extracts JSON object wrapped in prose');

  let threwOnBadJson = false;
  try {
    extractJson('Sorry, I cannot comply with that.');
  } catch (err) {
    threwOnBadJson = err.code === 'AI_INVALID_JSON';
  }
  assert(threwOnBadJson, 'extractJson throws AI_INVALID_JSON on non-JSON responses');

  // 6. Real error code mapping for missing credentials on Anthropic
  try {
    await AIProviderService.complete('test', [{ role: 'user', content: 'hi' }], {
      provider: 'anthropic',
      apiKey: '',
      model: PROVIDER_DEFAULTS.anthropic.model,
      baseUrl: PROVIDER_DEFAULTS.anthropic.baseUrl,
    });
    assert(false, 'Anthropic without key should throw');
  } catch (err) {
    assert(err.code === 'AI_KEY_MISSING', 'Anthropic without API key throws AI_KEY_MISSING');
  }

  console.log('------------------------------------------------------------');
  console.log(`Results: ${passedTests}/${totalTests} Tests Passed.`);
  console.log('------------------------------------------------------------');
}

runTests();
