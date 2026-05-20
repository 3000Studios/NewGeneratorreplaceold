import OpenAI from 'openai';

let client = null;
export function getClient() {
  if (client) return client;
  client = new OpenAI({
    apiKey: process.env.EMERGENT_LLM_KEY,
    baseURL: process.env.EMERGENT_LLM_BASE_URL || 'https://integrations.emergentagent.com/llm/v1',
  });
  return client;
}
