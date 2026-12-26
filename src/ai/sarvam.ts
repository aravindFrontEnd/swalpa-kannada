import {character, chatSpeaker} from "../arcade/characters.ts";
import {openSpeech, resolveSpeech, type Opened} from './voiceCache.ts';
import type { Tongue } from '../languages.ts';
import type { Line } from '../arcade/ride.ts';
import type { Step } from '../arcade/work.ts';

/** Kannada lines made from a photo or a story. */
export type Lesson = { phrases: (Line & { score?: number })[]; said?: string; summary?: string };

async function post(path: string, body: unknown, limit = 45_000): Promise<Response> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new Error('You are offline. Connect to the internet to talk.');
  try {
    return await fetch('/api/' + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Swalpa-Client': '1' },
      body: JSON.stringify(body), signal: AbortSignal.timeout(limit),
    });
  } catch { throw new Error('Cannot reach the AI server. Start the backend and check your connection.'); }
}
async function refused(response: Response) {
  const result = await response.json().catch(() => null);
  return new Error(result?.error || 'Sarvam request failed. Check the backend and your API credits.');
}
export async function request<T>(path: string, body: unknown, limit?: number): Promise<T> {
  const response = await post(path, body, limit);
  if (!response.ok) throw await refused(response);
  const result = await response.json().catch(() => null);
  if (result === null) throw new Error('The AI server returned an invalid response.');
  return result as T;
}
/** For answers sent in two lines. The first line goes to early, and the last one is returned. */
export async function requestParts<T>(path: string, body: object, early: (part: Partial<T>) => void): Promise<T> {
  const response = await post(path, { ...body, partial: true });
  if (!response.ok) throw await refused(response);
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  let rest = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    rest += value;
    for (let end; (end = rest.indexOf('\n')) >= 0; rest = rest.slice(end + 1)) early(JSON.parse(rest.slice(0, end)));
  }
  try { return JSON.parse(rest) as T; }
  catch { throw new Error('The AI server returned an invalid response.'); }
}
async function recorded(audio: Blob) {
  if (!audio.size) throw new Error('Record a short reply first.');
  if (audio.size > 2_000_000) throw new Error('Recording is too large. Keep it under 20 seconds.');
  const bytes = new Uint8Array(await audio.arrayBuffer());
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  return { audio: btoa(binary), mimeType: audio.type };
}
async function transcribe(audio: Blob, language: Tongue | 'auto', options: { scenario?: number; practice?: boolean; trace?: boolean }) {
  return request<{ text: string; language?: Tongue; steps?: Step[] }>('speech/transcribe', { ...await recorded(audio), language, ...options });
}
export const sarvam = {
  transcribe: (audio: Blob, language: Tongue | 'auto', scenario: number) => transcribe(audio, language, { scenario, trace: true }),
  /** What did the learner say, word for word, when repeating a Kannada line? */
  hear(audio: Blob) { return transcribe(audio, 'kn', { practice: true }); },
  /** Processing a photo can take half a minute, so these wait longer. */
  snap: (photo: string, into: Tongue) => request<Lesson>('snap/thing', { image: photo.split(',')[1], into }, 80_000),
  sign: (photo: string, into: Tongue) => request<Lesson>('snap/sign', { image: photo.split(',')[1], into }, 80_000),
  async story(audio: Blob, into: Tongue) { return request<Lesson>('snap/story', { ...await recorded(audio), into }, 80_000); },
  /** For chats: a new line starts playing while Bulbul is still speaking it. */
  async open(text: string, language: Tongue, scenario?: number, driver = 0): Promise<Opened> {
    const person = scenario === undefined ? undefined : character(scenario);
    if (language === 'kn' && person && text === person.greeting.kn) return { audioUrl: '/' + person.speaker + '-welcome.mp3' };
    const body = (value: string, lang: Tongue) => ({ text: value, language: lang, ...(scenario !== undefined && { scenario }), ...(scenario === 0 && { driver }) });
    return openSpeech(text, language, (value, lang) => request<{ audioUrl: string }>('speech/synthesize', body(value, lang)),
      async (value, lang) => {
        const response = await post('speech/stream', body(value, lang)).catch(() => undefined);
        if (response && !response.ok && response.status !== 404) throw await refused(response);
        return response?.ok ? response : undefined;
      }, scenario === undefined ? undefined : chatSpeaker(scenario, driver));
  },
  speak(text: string, language: Tongue = 'kn') {
    return resolveSpeech(text, language, (value, lang) => request<{ audioUrl: string }>('speech/synthesize', { text: value, language: lang }));
  },
};
