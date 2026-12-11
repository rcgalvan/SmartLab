import OpenAI from 'openai';

const PLACEHOLDER_KEYS = new Set([
  '',
  'your_openai_api_key_here',
  'your-openai-api-key',
  'sk-placeholder',
]);

export function getOpenAIKey() {
  const raw = (process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY || '').trim();
  if (!raw || PLACEHOLDER_KEYS.has(raw)) {
    return '';
  }
  return raw;
}

export function getOpenAIModel() {
  return (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim() || 'gpt-4o-mini';
}

export function getOpenAIAgentId() {
  const id = (process.env.OPENAI_AGENT_ID || '').trim();
  if (!id || id === 'your_openai_agent_id_here') return null;
  return id;
}

export function createOpenAIClient(options = {}) {
  const apiKey = getOpenAIKey();
  if (!apiKey) return null;
  return new OpenAI({ apiKey, ...options });
}

const reasoningModelCache = new Set();

function isReasoningOrNewModel(modelName = '') {
  const m = String(modelName).toLowerCase();
  return (
    reasoningModelCache.has(m) ||
    m.startsWith('gpt-5') ||
    m.startsWith('o1') ||
    m.startsWith('o3') ||
    m.startsWith('o4')
  );
}

/**
 * Executes openai.chat.completions.create with automatic compatibility fallback:
 * - If the API rejects temperature, seed, top_p, or response_format, retries once without them.
 * - If the API rejects max_tokens, retries with max_completion_tokens.
 */
export async function createChatCompletionWithRetry(openai, params) {
  const payload = { ...params };
  if (!payload.model) {
    payload.model = getOpenAIModel();
  }

  if (isReasoningOrNewModel(payload.model)) {
    delete payload.temperature;
    delete payload.seed;
    delete payload.top_p;
    if (payload.max_tokens !== undefined) {
      payload.max_completion_tokens = payload.max_tokens;
      delete payload.max_tokens;
    }
  }

  try {
    return await openai.chat.completions.create(payload);
  } catch (err) {
    const status = err?.status || err?.statusCode;
    const msg = String(err?.message || '').toLowerCase();
    const code = String(err?.code || '').toLowerCase();

    const isParamError =
      status === 400 ||
      code === 'unsupported_parameter' ||
      code === 'unsupported_value' ||
      msg.includes('temperature') ||
      msg.includes('seed') ||
      msg.includes('top_p') ||
      msg.includes('response_format') ||
      msg.includes('max_tokens') ||
      msg.includes('max_completion_tokens') ||
      msg.includes('unsupported');

    if (!isParamError) {
      throw err;
    }

    reasoningModelCache.add(String(payload.model).toLowerCase());

    const retryPayload = { ...payload };
    delete retryPayload.temperature;
    delete retryPayload.seed;
    delete retryPayload.top_p;
    if (msg.includes('reasoning_effort')) {
      delete retryPayload.reasoning_effort;
    }

    if (msg.includes('response_format') || msg.includes('json_object')) {
      delete retryPayload.response_format;
    } else if (
      msg.includes('temperature') ||
      msg.includes('seed') ||
      msg.includes('unsupported')
    ) {
      // Also drop response_format if the model rejects standard sampling/format params together
      if (msg.includes('response_format')) {
        delete retryPayload.response_format;
      }
    }

    if (
      retryPayload.max_tokens !== undefined &&
      (msg.includes('max_tokens') || msg.includes('max_completion_tokens'))
    ) {
      retryPayload.max_completion_tokens = retryPayload.max_tokens;
      delete retryPayload.max_tokens;
    }

    console.warn(
      `[SmartLab OpenAI] Parameter rejected (${err.message}); retrying once with compatible parameters.`
    );
    try {
      return await openai.chat.completions.create(retryPayload);
    } catch (retryErr) {
      // If response_format was still present and caused the second error, strip it too
      const retryMsg = String(retryErr?.message || '').toLowerCase();
      if (retryPayload.response_format && retryMsg.includes('response_format')) {
        delete retryPayload.response_format;
        return await openai.chat.completions.create(retryPayload);
      }
      throw retryErr;
    }
  }
}
