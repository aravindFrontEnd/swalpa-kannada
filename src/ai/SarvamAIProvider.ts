import {character} from "../arcade/characters.ts";
import {resolveSpeech} from './voiceCache.ts';
import type { AIProvider, Evaluation, Phrase, Session } from './contracts.ts';
import { compareTranscript } from './transcriptFeedback.ts';

export async function request<T>(path: string, body: unknown): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new Error('You are offline. Choose Offline demo to practise without Sarvam.');
  let response: Response;
  try {
    response = await fetch('/api/' + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Swalpa-Client': '1' },
      body: JSON.stringify(body), signal: AbortSignal.timeout(45_000),
    });
  } catch { throw new Error('Cannot reach the AI server. Start the backend, check your connection, or use Offline demo.'); }
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.error || 'Sarvam request failed. Check the backend and your API credits.');
  if (result === null) throw new Error('The AI server returned an invalid response.');
  return result as T;
}
export class SarvamAIProvider implements AIProvider {
  readonly mode = 'sarvam' as const;
  speechToText: AIProvider['speechToText'] = {
    async transcribe({ audio, demoTranscript, language = 'auto' }) {
      if (!audio && demoTranscript?.trim()) return { text: demoTranscript.trim(), source: 'typed' };
      if (!audio?.size) throw new Error('Record a short reply first.');
      if (audio.size > 2_000_000) throw new Error('Recording is too large. Keep it under 20 seconds.');
      const bytes = new Uint8Array(await audio.arrayBuffer());
      let binary = '';
      for (let offset = 0; offset < bytes.length; offset += 8192) binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
      return request<{ text: string; source: 'recognition'; language?: import('./contracts.ts').Language }>('speech/transcribe', { audio: btoa(binary), mimeType: audio.type, language });
    },
  };
  textToSpeech: AIProvider['textToSpeech'] = {
    async synthesize(text, language = 'kn') {
      return resolveSpeech(text,language,(value,lang)=>request<{audioUrl:string}>('speech/synthesize',{text:value,language:lang}));
    },
  };
  characterSpeech(text:string,language:'kn'|'ta'|'en',scenario:number){
    const person=character(scenario);
    if(!person)throw Error("Unknown character.");
    if(language==='kn'&&text===person.greeting.kn)return Promise.resolve({audioUrl:'/'+person.speaker+'-welcome.wav'});
    return resolveSpeech(text,language,(value,lang)=>request<{audioUrl:string}>('speech/synthesize',{text:value,language:lang,scenario}),person.speaker);
  }
  translation: AIProvider['translation'] = { translate: (text, source, target) => request<Phrase>('translate', { text, source, target }) };
  conversation: AIProvider['conversation'] = {
    start: options => request<Session>('conversation/start', { language: options?.language || 'en' }),
    view(session) {
      if (!session.liveView) throw new Error('The live conversation is missing its view. Start again.');
      return session.liveView;
    },
    respond: (session, text, options) => request<Session>('conversation/respond', { id: session.id, stage: session.stage, turnCount: session.turns.length, text, inputLanguage: options?.inputLanguage || 'auto' }),
    evaluate: (session, language) => request<Evaluation>('conversation/evaluate', { id: session.id, language }),
  };
  pronunciationFeedback: AIProvider['pronunciationFeedback'] = { assess: async (expected, actual, language) => compareTranscript(expected, actual, language) };
  tutor: AIProvider['tutor'] = { explain: (text, language) => request<string>('tutor/chat', { text, language }) };
}
