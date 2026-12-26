import { kannadaSpeech } from "../src/kannadaSpeech.ts";
import {chatSpeaker} from '../src/arcade/characters.ts';
import { speakAsMe } from './personal.ts';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { speechText } from '../src/lessonAudio.ts';
import { translateMessage } from './arcadeTranslation.ts';
import { arcade, manners as mannersQuestion } from './arcade.ts';
import { readName } from '../src/score.ts';
import { sendFile } from './site.ts';
import { AsyncLocalStorage } from 'node:async_hooks';
import { productFor, type Step } from '../src/arcade/work.ts';
import type { Database } from './database.ts';
import { cleanProgress, readCode } from '../src/progress.ts';
import { sign, story, thing } from './snap.ts';
import { isTongue } from '../src/languages.ts';
import { ApiError, object, text, tongue, validate, closeJson } from './schemas.ts';

type Usage = { day: string; requests: number; cacheHits: number; promptTokens: number; completionTokens: number; ttsCharacters: number; sttRequests: number };
type Config = { /** The public address and built files, when hosted. */ site?: { host?: string; folder?: string }; database?: Pick<Database, 'sync' | 'reserve' | 'rename' | 'board'>; lessons?: ReturnType<typeof import("./lessons.ts").lessonStore>; key: string; enabled: boolean; dailyLimit?: number; model?: string; visionModel?: string; pollMs?: number; sttModel?: string; ttsModel?: string; voice?: string;
  fetcher?: typeof fetch; usage?: Usage; saveUsage?: (usage: Usage) => void; timeoutMs?: number };
class BadReply extends ApiError {}
/** Turn a message away only when Prism is fairly sure. A wrong "sorry, what?" is worse. */
function likely(answers: any): unknown {
  // In live checks clean messages stayed under 0.35 and real abuse was above 0.6.
  const manners = answers?.manners;
  if ((manners?.probabilities?.abusive ?? Number(manners?.choice === 'abusive')) >= 0.5) return 'abuse';
  const answer = answers?.intent, odds = answer?.probabilities;
  if (answer?.choice !== 'outside' || !odds || odds.outside >= 0.65) return answer?.choice;
  return Object.keys(odds).filter(id => id !== 'outside').sort((a, b) => odds[b] - odds[a])[0];
}
// Names and words Saaras should expect to hear. Fifty at most.
const keyterms = ['Swalpa', 'Bengaluru', 'Majestic', 'Indiranagar', 'Koramangala', 'Jayanagar', 'Malleshwaram', 'Whitefield', 'Electronic City', 'Hebbal', 'Marathahalli', 'Silk Board', 'MG Road', 'Yeshwanthpur', 'Banashankari', 'BTM Layout', 'HSR Layout', 'KR Market', 'Metro', 'UPI', 'meter', 'auto', 'anna', 'akka'];
const sceneTerms: Record<number, string[]> = {
  0: ['Ravi', 'Manju'],
  1: ['Nisha', 'PR', 'pull request', 'code review', 'bug', 'deploy', 'standup', 'deadline'],
  2: ['Lakshmi', 'tomato', 'onion', 'potato', 'beans', 'carrot', 'brinjal', 'coriander', 'kilo'],
  4: ['Prakash', 'ticket', 'conductor', 'bus pass', 'stop'],
  5: ['Kavya', 'homework', 'exam', 'teacher', 'class', 'leave', 'marks'],
  6: ['Arun', 'doctor', 'fever', 'headache', 'cough', 'tablet', 'clinic'],
};
const today = () => new Date().toISOString().slice(0, 10);
const emptyUsage = (): Usage => ({ day: today(), requests: 0, cacheHits: 0, promptTokens: 0, completionTokens: 0, ttsCharacters: 0, sttRequests: 0 });

/** The Sarvam requests made for one answer, when the app asks to show them. */
const working = new AsyncLocalStorage<{ from: number; steps: Step[] }>();

export function createApp(config: Config) {
  const fetcher = config.fetcher || fetch;
  const configuredLimit = config.dailyLimit ?? 0;
  // Zero explicitly disables the daily cap for local testing. Usage is still tracked.
  const limit = configuredLimit === 0 ? null : Math.max(1, Math.floor(Number.isFinite(configuredLimit) ? configuredLimit : 20));
  const pending = new Map<string, Promise<unknown>>();
  const cache = new Map<string, { expires: number; value: unknown }>();
  let usage = config.usage?.day === today() ? config.usage : emptyUsage();
  /** The day the shared limit was used up. */
  let fullDay = '';
  let active = 0, recent: number[] = [];
  function save() { config.saveUsage?.({ ...usage }); }
  function refreshDay() { if (usage.day !== today()) { usage = emptyUsage(); save(); } }
  function configured() {
    if (!config.enabled) throw new ApiError(503, 'Live AI is disabled. Set AI_ENABLED=true in server/.env and restart the backend.');
    if (!config.key.trim()) throw new ApiError(503, 'Add SARVAM_API_KEY to server/.env and restart the backend. Never paste the key into chat.');
  }
  const sarvam = (path: string, body: object | FormData): Promise<any> => provider(path, body, async response => {
    const result: any = await response.json();
    const tokens = object(result).usage;
    if (tokens && Number.isFinite(tokens.prompt_tokens) && Number.isFinite(tokens.completion_tokens)) {
      usage.promptTokens += Math.max(0, tokens.prompt_tokens); usage.completionTokens += Math.max(0, tokens.completion_tokens); save();
    }
    return result;
  });
  /** Sends one request. It counts as active until read has finished with the response. Without a body it is a free status check. */
  async function provider<T>(path: string, body: object | FormData | undefined, read: (response: Response) => Promise<T>): Promise<T> {
    configured(); refreshDay();
    const now = Date.now(); recent = recent.filter(time => now - time < 60_000);
    const paid = body !== undefined;
    // A checked voice turn makes up to 14 short requests, some side by side.
    if (active >= 6 || (paid && recent.length >= 60)) throw new ApiError(429, 'Test rate limit reached. Wait a minute and try again.');
    if (paid && limit !== null && usage.requests >= limit) throw new ApiError(429, `Daily test limit (${limit} Sarvam requests) reached.`);
    if (paid) { usage.requests++; save(); recent.push(now); }
    if (paid && limit !== null && config.database) {
      if (fullDay === usage.day) throw new ApiError(429, 'Swalpa has reached today’s limit for live talk. Please come back tomorrow.');
      // Several servers share one count. Counting runs beside the chat, so a slow or sleeping database never delays a reply.
      const { day } = usage;
      void config.database.reserve(limit).then(allowed => { if (!allowed) fullDay = day; }, error => console.warn('Could not count the request:', error.message));
    }
    active++;
    let sent: number | undefined;
    try {
      const multipart = body instanceof FormData;
      sent = performance.now();
      const response = await fetcher('https://api.sarvam.ai' + path, {
        method: paid ? 'POST' : 'GET', headers: { 'api-subscription-key': config.key, ...(multipart || !paid ? {} : { 'Content-Type': 'application/json' }) },
        body: multipart ? body : paid ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(config.timeoutMs || 35_000),
      });
      if (!response.ok) {
        const messages: Record<number, string> = {
          400: 'Sarvam rejected the request or model settings. Check the configured model and voice.',
          401: 'Sarvam rejected the API key. Check server/.env and restart the backend.',
          402: 'Sarvam credits are exhausted. Add credits in your Sarvam dashboard.',
          403: 'The Sarvam key does not have access to this model or API.',
          422: 'Sarvam rejected the input format. Try a shorter sentence or recording.',
          429: 'Sarvam rate limit reached. Wait before trying again.',
        };
        // Never return provider bodies: they may echo credentials or sensitive input.
        throw new ApiError(response.status === 429 ? 429 : 502, messages[response.status] || 'Sarvam is temporarily unavailable. Try again later.');
      }
      return await read(response);
    } catch (e) {
      if (e instanceof ApiError) throw e;
      throw new ApiError(504, 'The Sarvam request timed out or could not connect. No automatic paid retry was made.');
    } finally {
      active--;
      const work = working.getStore(), product = productFor(path);
      if (work && product && sent !== undefined) work.steps.push({ product, at: Math.round(sent - work.from), ms: Math.round(performance.now() - sent) });
    }
  }
  // Share identical requests across tabs, including while the first one is in flight.
  // Never cache recordings, conversation turns or failed provider responses.
  async function cachedRequest<T>(key: string, load: () => Promise<T>): Promise<T> {
    configured();
    const entry = cache.get(key);
    if (entry && entry.expires > Date.now()) { usage.cacheHits++; save(); return entry.value as T; }
    cache.delete(key);
    const ongoing = pending.get(key);
    if (ongoing) return ongoing as Promise<T>;
    const request = load();
    pending.set(key, request);
    try {
      const value = await request;
      if (cache.size >= 100) cache.delete(cache.keys().next().value!);
      cache.set(key, { expires: Date.now() + 86400_000, value });
      return value;
    } finally { pending.delete(key); }
  }
  // Sarvam sometimes returns JSON that stops early. A live chat asks once more.
  const steadyChat = (system: string, user: unknown, schema: object) => chat(system, user, schema)
    .catch(error => { if (error instanceof BadReply) return chat(system, user, schema); throw error; });
  const chat = (system: string, user: unknown, schema: object) => complete(system, JSON.stringify(user), schema,
    { model: config.model || 'sarvam-105b-conversations', max_tokens: 1100, temperature: 0.3, stop: ['\n  \n  \n'] });
  // This model always thinks first, so it needs room for that before the answer.
  const look = (system: string, image: string, schema: object) => complete(system, [
    { type: 'text', text: 'What is this?' }, { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + image } },
  ], schema, { model: config.visionModel || 'glm5.3-flash', max_tokens: 3000, reasoning_effort: 'low' });
  async function complete(system: string, content: unknown, schema: object, settings: object) {
    const result = await sarvam('/v2/chat/completions', {
      ...settings,
      messages: [{ role: 'system', content: system }, { role: 'user', content }],
      response_format: { type: 'json_schema', json_schema: { name: 'swalpa', strict: true, schema } },
    });
    let value;
    try { value = JSON.parse(closeJson(result.choices[0].message.content)); }
    catch { throw new BadReply(502, 'Sarvam did not return a complete structured reply. Please retry.'); }
    try { validate(value, schema); } catch (error) { throw new BadReply(502, (error as Error).message); }
    return value;
  }
  /** The voice, wording and cache key for one spoken line. */
  function speech(input: Record<string, any>) {
    const value = speechText(text(input.text, 500));
    const speaker = typeof input.scenario === 'number' ? chatSpeaker(input.scenario, input.driver) : undefined;
    if(input.scenario!==undefined && !speaker)throw new ApiError(400,'Unknown voice scenario.');
    const model = speaker ? 'bulbul:v3' : config.ttsModel || 'bulbul:v3', voice = speaker || config.voice || 'shubh';
    const lang = input.language === undefined ? 'kn' : tongue(input.language);
    const spoken = lang === 'kn' ? kannadaSpeech(value) : value;
    const key = JSON.stringify(['tts', model, voice, lang, spoken]);
    return { value, lang, spoken, key, body: { text: spoken, language_code: lang + '-IN', model, speaker: voice, pace: 1, speech_sample_rate: 22050 } };
  }
  /** Passes Bulbul's MP3 on as it is made. A line that is already saved comes back as JSON instead. */
  async function streamSpeech(input: Record<string, any>, res: ServerResponse) {
    configured();
    const { value, lang, spoken, key, body } = speech(input);
    const kept = cache.get(key);
    const ready = kept && kept.expires > Date.now() ? kept.value : await pending.get(key);
    const lesson = ready ? undefined : lang === 'kn' && config.lessons?.get(key);
    if (ready || lesson) { usage.cacheHits++; save(); res.end(JSON.stringify(ready ?? { source: 'sarvam', text: value, audioUrl: lesson })); return; }
    await provider('/text-to-speech/stream', { ...body, output_audio_codec: 'mp3' }, async response => {
      if (!response.body || !/^audio\/(mpeg|mp3)\b/.test(response.headers.get('content-type') ?? ''))
        throw new ApiError(502, 'Sarvam returned invalid audio. Please try again.');
      const parts: Uint8Array[] = [];
      let size = 0;
      for await (const part of response.body) {
        size += part.length;
        if (size > 4_000_000) throw new ApiError(502, 'Sarvam returned invalid audio. Please try again.');
        if (!res.headersSent) res.setHeader('Content-Type', 'audio/mpeg');
        parts.push(part);
        // Keep reading if the listener leaves: the clip is paid for and can be reused.
        if (!res.destroyed) res.write(part);
      }
      if (size < 100) throw new ApiError(502, 'Sarvam returned incomplete audio. Please try again.');
      usage.ttsCharacters += spoken.length; save();
      if (cache.size >= 100) cache.delete(cache.keys().next().value!);
      cache.set(key, { expires: Date.now() + 86400_000, value: { source: 'sarvam', text: value, audioUrl: 'data:audio/mpeg;base64,' + Buffer.concat(parts).toString('base64') } });
      res.end();
    });
  }
  function recording(input: Record<string, any>) {
    const base64 = text(input.audio, 2_700_000);
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) throw new ApiError(400, 'Invalid recording data.');
    const mime = text(input.mimeType, 100).split(';')[0].trim().toLowerCase();
    const extensions: Record<string, string> = { 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/mp4': 'm4a', 'audio/mpeg': 'mp3' };
    if (!extensions[mime]) throw new ApiError(400, 'Unsupported recording format. Use Chrome or Edge for microphone recording.');
    const bytes = Buffer.from(base64, 'base64');
    if (bytes.length > 2_000_000 || bytes.length < 100) throw new ApiError(400, 'Record a short sentence, up to 20 seconds.');
    return { audio: new Blob([bytes], { type: mime }), name: 'reply.' + extensions[mime] };
  }
  async function route(path: string, input: Record<string, any>, ready?: (reply: object) => void): Promise<unknown> {
    if (path === '/api/progress/sync') {
      if (!config.database) throw new ApiError(501, 'Progress is saved in this browser only.');
      const code = readCode(input.code);
      if (!code) throw new ApiError(400, 'That code does not look right. It has 12 letters and numbers.');
      const progress = cleanProgress(input.progress);
      if (JSON.stringify(progress).length > 300_000) throw new ApiError(413, 'There is too much progress to save.');
      const all = await config.database.sync(code, progress, input.join === true).catch(error => {
        console.warn('Could not save progress:', error.message);
        throw new ApiError(503, 'Could not reach saved progress. Please try again.');
      });
      if (!all) throw new ApiError(404, 'No progress was found for that code. Check it and try again.');
      return { progress: all };
    }
    if (path.startsWith('/api/leaderboard/')) {
      const { database } = config;
      if (!database) throw new ApiError(501, 'The leaderboard needs a database.');
      const code = readCode(input.code);
      const reach = <T>(work: Promise<T>) => work.catch(error => {
        console.warn('Could not reach the leaderboard:', error.message);
        throw new ApiError(503, 'Could not reach the leaderboard. Please try again.');
      });
      if (path === '/api/leaderboard/join' || path === '/api/leaderboard/leave') {
        if (!code) throw new ApiError(400, 'Save your progress first.');
        const name = path.endsWith('join') ? readName(input.name) : null;
        if (name === undefined) throw new ApiError(400, 'Use 2 to 20 letters or numbers.');
        // Everyone sees this name, so Prism reads it first.
        if (name) {
          const { answers } = await sarvam('/v2/systemone', { model: 'sarvam-prism', state: { latest: name }, questions: { manners: mannersQuestion } });
          if (likely(answers) === 'abuse') throw new ApiError(422, 'Please choose a kinder name.');
        }
        if (!await reach(database.rename(code, name))) throw new ApiError(404, 'Save your progress first.');
      } else if (path !== '/api/leaderboard/top') throw new ApiError(404, 'Unknown AI endpoint.');
      return { places: await reach(database.board(code)) };
    }
    if (path === '/api/personal/speak') return speakAsMe(input, sarvam);
    if (path === '/api/arcade/interpret') {
      const spoken = input.language === undefined ? undefined : tongue(input.language);
      const into = input.into === undefined ? undefined : tongue(input.into);
      const judge = async (state: object, questions: object) => (await sarvam('/v2/systemone', { model: 'sarvam-prism', state, questions })).answers;
      const checking = input.accuracy === false ? undefined : judge;
      return arcade(input, steadyChat, async (state, questions) => {
        const answers = await judge(state, questions);
        const topic = likely(answers);
        if (topic !== 'abuse') return topic;
        // Accusing someone wrongly is worse than one more request. Ask again without the scene.
        const { manners } = questions as Record<string, object>;
        const again = await judge({ latest: text(input.text) }, { manners }).catch(() => answers);
        return likely({ ...answers, manners: again.manners });
      },
        message => cachedRequest(JSON.stringify(['arcade-kn-3', message, spoken, into, !!checking]), () => translateMessage(message, sarvam, { language: spoken, into, judge: checking, write: steadyChat })),
        async (state, questions) => {
          const { match, subtitleMatch, ...rest } = questions as Record<string, object>;
          return judge(state, checking ? questions : rest);
        }, ready);
    }
    if (path.startsWith('/api/snap/')) {
      const wanted = input.into === undefined ? 'en' : tongue(input.into), into = wanted === 'kn' ? 'en' : wanted;
      const tools = { post: sarvam, look, write: steadyChat, pause: config.pollMs,
        get: (path: string) => provider(path, undefined, response => response.json()),
        judge: async (state: object, questions: object) => (await sarvam('/v2/systemone', { model: 'sarvam-prism', state, questions })).answers };
      if (path === '/api/snap/thing') return thing(input, into, tools);
      if (path === '/api/snap/sign') return sign(input, into, tools);
      if (path === '/api/snap/story') { const { audio, name } = recording(input); return story(audio, name, into, tools); }
    }
    if (path === '/api/speech/synthesize') {
      const { value, lang, spoken, key, body } = speech(input);
      return cachedRequest(key, async () => {
        const saved = lang==='kn' && config.lessons?.get(key);
        if(saved){usage.cacheHits++;save();return {source:'sarvam',text:value,audioUrl:saved};}
        const result = await sarvam('/text-to-speech', { ...body, output_audio_codec: 'wav' });
        if (!Array.isArray(result.audios) || result.audios.length !== 1 || typeof result.audios[0] !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(result.audios[0]) || result.audios[0].length > 4_000_000)
          throw new ApiError(502, 'Sarvam returned invalid audio. Please try again.');
        const wav = Buffer.from(result.audios[0], 'base64');
        if (wav.length <= 44 || wav.toString('ascii', 0, 4) !== 'RIFF' || wav.toString('ascii', 8, 12) !== 'WAVE')
          throw new ApiError(502, 'Sarvam returned incomplete audio. Please try again.');
        usage.ttsCharacters += spoken.length; save();
        const audioUrl='data:audio/wav;base64,'+result.audios[0];
        if(lang==='kn')config.lessons?.put(key,value,audioUrl);
        return { source:'sarvam',text:value,audioUrl };
      });
    }
    if (path === '/api/speech/transcribe') {
      const inputLanguage = input.language === undefined || input.language === 'auto' ? 'auto' : tongue(input.language);
      const { audio, name } = recording(input);
      const form = new FormData();
      form.append('file', audio, name);
      form.append('model', config.sttModel || 'saaras:v4'); // Practice needs the words as they were said: numbers spelled out, nothing tidied.
      form.append('mode', input.practice === true ? 'verbatim' : 'transcribe');
      if (typeof input.scenario === 'number' && sceneTerms[input.scenario] && (config.sttModel || 'saaras:v4') === 'saaras:v4')
        form.append('keyterms', JSON.stringify([...sceneTerms[input.scenario], ...keyterms]));
      form.append('language_code', inputLanguage === 'auto' ? 'unknown' : inputLanguage + '-IN');
      let result = await sarvam('/speech-to-text', form);
      // Short Kannada replies are sometimes heard as Telugu. Sarvam is certain about real Telugu.
      if (inputLanguage === 'auto' && result.language_code === 'te-IN' && !(result.language_probability >= 0.9)) {
        form.set('language_code', 'kn-IN');
        result = { ...await sarvam('/speech-to-text', form), language_code: 'kn-IN' };
      }
      if (typeof result.transcript !== 'string' || result.transcript.length > 2000) throw new ApiError(502, 'Sarvam returned an invalid transcript.');
      usage.sttRequests++; save();
      const detected = typeof result.language_code === 'string' ? result.language_code.split('-')[0] : undefined;
      const detectedLanguage = isTongue(detected) ? detected : inputLanguage === 'auto' ? undefined : inputLanguage;
      if (inputLanguage === 'auto' && result.transcript.trim() && !detectedLanguage) throw new ApiError(422, 'Choose the language you speak and try again.');
      return { text: result.transcript, source: 'recognition', language: detectedLanguage };
    }
    throw new ApiError(404, 'Unknown AI endpoint.');
  }
  const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      const path = new URL(req.url || '/', 'http://127.0.0.1').pathname;
      if (config.site?.folder && !path.startsWith('/api/') && (req.method === 'GET' || req.method === 'HEAD')) { sendFile(config.site.folder, path, req.method, res); return; }
      const host = req.headers.host || '', origin = req.headers.origin;
      if (config.site) {
        if (config.site.host && host !== config.site.host) throw new ApiError(403, 'Unknown address.');
        if (origin && origin !== 'https://' + host) throw new ApiError(403, 'Origin not allowed.');
      } else {
        if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) throw new ApiError(403, 'Local testing only.');
        if (origin && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) throw new ApiError(403, 'Origin not allowed.');
      }
      refreshDay();
      if (req.method === 'GET' && path === '/api/status') {
        res.end(JSON.stringify({ configured: !!config.key.trim(), enabled: config.enabled, model: config.model || 'sarvam-105b-conversations', dailyLimit: limit, usage, remainingRequests: limit === null ? null : Math.max(0, limit - usage.requests) })); return;
      }
      if (req.method !== 'POST') throw new ApiError(405, 'Method not allowed.');
      if (req.headers['x-swalpa-client'] !== '1') throw new ApiError(403, 'Use the Swalpa app to make AI requests.');
      if (!req.headers['content-type']?.startsWith('application/json')) throw new ApiError(415, 'Expected application/json.');
      let size = 0; const chunks: Buffer[] = [];
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 2_800_000) throw new ApiError(413, 'Request too large. Keep recordings under 20 seconds.');
        chunks.push(chunk);
      }
      let input;
      try { input = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new ApiError(400, 'Invalid JSON.'); }
      if (path === '/api/speech/stream') { await streamSpeech(object(input), res); return; }
      // The chat asks for two lines: the reply, then the same reply with the translation.
      const ready = input?.partial === true ? (reply: object) => { res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8'); res.write(JSON.stringify(reply) + '\n'); } : undefined;
      if (input?.trace !== true) { res.end(JSON.stringify(await route(path, object(input), ready))); return; }
      const work = { from: performance.now(), steps: [] as Step[] };
      const result = await working.run(work, () => route(path, object(input), ready));
      res.end(JSON.stringify({ ...object(result), steps: work.steps }));
    } catch (e) {
      // Part of the answer is already out. Cut the connection so it is not mistaken for all of it.
      if (res.headersSent) { res.destroy(); return; }
      res.statusCode = e instanceof ApiError ? e.status : 500;
      res.end(JSON.stringify({ error: e instanceof ApiError ? e.message : 'The AI server could not finish the request.' }));
    }
  });
  server.requestTimeout = 45_000;
  return server;
}
