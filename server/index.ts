import { loadEnvFile } from 'node:process';
import { mkdirSync, existsSync, unlinkSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { lessonStore } from './lessons.ts';
import { createApp } from './app.ts';

try { loadEnvFile(fileURLToPath(new URL('.env', import.meta.url))); } catch { /* environment variables can be supplied externally */ }
const dataDir = fileURLToPath(new URL('data/', import.meta.url));
mkdirSync(dataDir, { recursive: true });
const usagePath = fileURLToPath(new URL('data/usage.json', import.meta.url));
let usage;
try {
  usage = JSON.parse(readFileSync(usagePath, 'utf8'));
  if (typeof usage.day !== 'string' || !['requests', 'cacheHits', 'promptTokens', 'completionTokens', 'ttsCharacters', 'sttRequests'].every(key => Number.isFinite(usage[key]) && usage[key] >= 0)) throw new Error('Invalid usage file');
} catch (e) {
  if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw new Error('Cannot read usage counters. Restore server/data/usage.json before enabling paid requests.');
}
const app = createApp({
  voiceLinks: {
    add(token,id){writeFileSync(dataDir+'voice-'+token,id,{mode:0o600,flag:'wx'});},
    lookup(token){const path=dataDir+'voice-'+token;return existsSync(path)?readFileSync(path,'utf8'):undefined;},
    remove(token){const path=dataDir+'voice-'+token;if(existsSync(path))unlinkSync(path);}
  },
  lessons: lessonStore(dataDir+'lessons.sqlite'),
  key: process.env.SARVAM_API_KEY || '', enabled: process.env.AI_ENABLED === 'true',
  dailyLimit: Number(process.env.AI_DAILY_REQUEST_LIMIT || 0),
  model: process.env.SARVAM_LLM_MODEL || undefined, visionModel: process.env.SARVAM_VISION_MODEL || undefined, sttModel: process.env.SARVAM_STT_MODEL || undefined,
  ttsModel: process.env.SARVAM_TTS_MODEL || undefined, voice: process.env.SARVAM_TTS_VOICE || undefined, usage,
  saveUsage(value) { writeFileSync(usagePath + '.tmp', JSON.stringify(value)); renameSync(usagePath + '.tmp', usagePath); },
});
const port = Number(process.env.SWALPA_API_PORT || 8787);
app.listen(port, '127.0.0.1', () => console.log(`Swalpa AI backend at http://127.0.0.1:${port} (local testing only)`));
