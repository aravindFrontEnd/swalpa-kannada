import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from './app.ts';
import { openDatabase } from './database.ts';

// Vercel runs this instead of index.ts. Nothing here writes to disk.
const { env } = process;
const app = createApp({
  site: {},
  database: env.DATABASE_URL ? openDatabase(env.DATABASE_URL) : undefined,
  key: env.SARVAM_API_KEY || '', enabled: env.AI_ENABLED !== 'false',
  dailyLimit: Number(env.AI_DAILY_REQUEST_LIMIT || 1000),
  model: env.SARVAM_LLM_MODEL || undefined, visionModel: env.SARVAM_VISION_MODEL || undefined, sttModel: env.SARVAM_STT_MODEL || undefined,
  ttsModel: env.SARVAM_TTS_MODEL || undefined, voice: env.SARVAM_TTS_VOICE || undefined,
});
export default (req: IncomingMessage, res: ServerResponse) => { app.emit('request', req, res); };
