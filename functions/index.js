import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret, defineString } from 'firebase-functions/params';

const openAiApiKey = defineSecret('OPENAI_API_KEY');
const openAiModel = defineString('OPENAI_MODEL', { default: 'gpt-4o-mini' });

let cachedApp = null;

export const api = onRequest(
  {
    timeoutSeconds: 300,
    memory: '1GiB',
    secrets: [openAiApiKey],
  },
  async (req, res) => {
    if (!process.env.OPENAI_API_KEY) {
      const secretVal = openAiApiKey.value();
      if (secretVal) {
        process.env.OPENAI_API_KEY = secretVal;
      }
    }
    if (!process.env.OPENAI_MODEL) {
      process.env.OPENAI_MODEL = openAiModel.value() || 'gpt-4o-mini';
    }

    if (!cachedApp) {
      const mod = await import('../server/index.js');
      cachedApp = mod.app || mod.default;
    }

    return cachedApp(req, res);
  }
);
