import OpenAI from 'openai';

let client = null;

/**
 * OpenAI client.
 * - If OPENAI_API_KEY is set (real OpenAI key starting with sk-...), use api.openai.com
 * - Else if EMERGENT_LLM_KEY is set, use Emergent's OpenAI-compatible proxy
 * Both are interchangeable thanks to OpenAI SDK supporting baseURL override.
 */
export function getClient() {
  if (client) return client;
  const realKey = process.env.OPENAI_API_KEY;
  const emergentKey = process.env.EMERGENT_LLM_KEY;
  if (realKey) {
    client = new OpenAI({ apiKey: realKey });
  } else if (emergentKey) {
    client = new OpenAI({
      apiKey: emergentKey,
      baseURL: process.env.EMERGENT_LLM_BASE_URL || 'https://integrations.emergentagent.com/llm/v1',
    });
  } else {
    throw new Error('No LLM key configured. Set OPENAI_API_KEY or EMERGENT_LLM_KEY in your environment.');
  }
  return client;
}

export function getModel() {
  return process.env.OPENAI_MODEL || 'gpt-4o-mini';
}
