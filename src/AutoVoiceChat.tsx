import {VoiceSetup, useMyVoice, personalAudio} from "./PersonalVoice";
import { useEffect, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { playClip, stop, useApp } from './core';
import { VoiceChatRecorder } from './VoiceChatRecorder';
import type { AIProvider, Phrase, Session, VoiceLanguage } from './ai/contracts';

const languages = { kn: 'Kannada', ta: 'Tamil', en: 'English' } as const;
type PreparedReply = { tamil: string; kannada: Phrase; recording: Blob };
export function AutoVoiceChat({ provider, onOffline }: { provider: AIProvider; onOffline: () => void }) {
  const linked=useMyVoice();
  const { d, update, win, events } = useApp();
  const [session, setSession] = useState<Session>(), [prepared, setPrepared] = useState<PreparedReply>();
  // Keep the actual transcript and reviewed translation separate from model-generated turns.
  const [sent, setSent] = useState<Record<number, PreparedReply>>({});
  const recordingUrl = useRef('');
  function releaseRecording() {
    if (recordingUrl.current) URL.revokeObjectURL(recordingUrl.current);
    recordingUrl.current = '';
  }
  const [busy, setBusy] = useState(''), [error, setError] = useState(''), [audioError, setAudioError] = useState(''), [english, setEnglish] = useState(false);
  const [playing, setPlaying] = useState(''), [capturing, setCapturing] = useState(false);
  const alive = useRef(true), locked = useRef(false), rewarded = useRef(events.includes('auto-live-complete'));
  const enabledVoice = useRef(false), sound = useRef(d.sound), audioEpoch = useRef(0), transcript = useRef<HTMLDivElement>(null);
  sound.current = d.sound;
  function cancelAudio() { audioEpoch.current++; stop(); setPlaying(''); }
  function enableAudio() {
    if (!sound.current) { update({ sound: true }); sound.current = true; }
  }
  async function replay(recording: Blob) {
    enableAudio(); cancelAudio(); releaseRecording(); setAudioError('');
    recordingUrl.current = URL.createObjectURL(recording);
    const epoch = audioEpoch.current;
    try { await playClip(recordingUrl.current); }
    catch { if (alive.current && epoch === audioEpoch.current) setAudioError('Could not replay your recording.'); }
  }
  async function speak(text: string, language: VoiceLanguage = 'kn', personal=false) {
    if (!sound.current) { setAudioError('Sound is muted. Enable the speaker in the header to hear speech.'); return; }
    const epoch = ++audioEpoch.current; stop();
    const key = language + ':' + text;
    setPlaying(key); setAudioError('');
    try {
      const url=personal?await personalAudio(text):(await provider.textToSpeech.synthesize(text,language)).audioUrl;
      if(!url)throw new Error('No speech audio was returned.');
      if (alive.current && epoch === audioEpoch.current && sound.current) await playClip(url);
    } catch (e) { if (alive.current && epoch === audioEpoch.current) setAudioError((e as Error).message + ' Tap Listen to try again.'); }
    finally { if (alive.current && epoch === audioEpoch.current) setPlaying(''); }
  }
  async function start() {
    if (locked.current) return;
    locked.current = true; cancelAudio(); setBusy('Starting conversation…'); setError(''); setPrepared(undefined);
    try {
      const next = await provider.conversation.start({ language: 'en' });
      if (alive.current) { releaseRecording(); setSent({}); setSession(next); }
    } catch (e) { if (alive.current) setError((e as Error).message); }
    finally { locked.current = false; if (alive.current) setBusy(''); }
  }
  useEffect(() => { alive.current = true; void start(); return () => { alive.current = false; audioEpoch.current++; stop(); releaseRecording(); }; }, []);
  useEffect(() => { if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight; }, [session?.turns.length, english]);
  async function prepare(audio: Blob) {
    if (locked.current || !session || session.complete) return;
    locked.current = true; setBusy('Turning your Tamil into Kannada…'); setError(''); setPrepared(undefined);
    try {
      const recognised = await provider.speechToText.transcribe({ audio, language: 'ta' });
      if (!recognised.text.trim()) throw new Error('No words were recognised. Please record your Tamil reply again.');
      if (!alive.current) return;
      const kannada = await provider.translation.translate(recognised.text, 'ta', 'kn');
      if (alive.current) { setPrepared({ tamil: recognised.text, kannada, recording: audio }); void speak(kannada.text); }
    } catch (e) { if (alive.current) setError((e as Error).message); }
    finally { locked.current = false; if (alive.current) setBusy(''); }
  }
  async function send() {
    if (!prepared || !session || session.complete || locked.current) return;
    const reply = prepared;
    locked.current = true; cancelAudio(); setBusy('Ravi is replying…'); setError('');
    try {
      // Only the reviewed Kannada is sent; Tamil recording/translation never advances the mission.
      const next = await provider.conversation.respond(session, reply.kannada.text, { inputLanguage: 'kn' });
      if (!alive.current) return;
      setSent(previous => ({ ...previous, [session.turns.length]: reply }));
      setSession(next); setPrepared(undefined);
      void speak(provider.conversation.view(next).prompt.text);
      if (next.complete && !rewarded.current) {
        try {
          const result = await provider.conversation.evaluate(next, 'en');
          if (alive.current && result.success) { rewarded.current = true; win('auto-live-complete', result.xp); }
        } catch { if (alive.current) setError('The ride is complete, but progress could not be awarded.'); }
      }
    } catch (e) { if (alive.current) setError((e as Error).message); }
    finally { locked.current = false; if (alive.current) setBusy(''); }
  }
  const view = session && provider.conversation.view(session);
  function listen(text: string, label: string, language: VoiceLanguage = 'kn', caption = 'Listen') {
    const loading = playing === language + ':' + text;
    return <button type="button" className="voice-listen" aria-label={label} disabled={capturing || loading} onClick={() => {
      enableAudio();
      void speak(text, language);
    }}><Volume2 size={17} />{loading ? 'Loading…' : caption}</button>;
  }
  function personalButton(text:string) {
    return linked?<button className="voice-listen" disabled={capturing||!!playing} onClick={()=>{enableAudio();void speak(text,'kn',true)}}><Volume2 size={17}/>My Kannada</button>:<VoiceSetup disabled={capturing||!!busy} onOpen={cancelAudio}/>
  }
  return <section className="paper auto-voice-chat">
    <header className="voice-chat-heading"><img src="/auto.webp" alt="" /><div><h3>Talk to Ravi</h3><p>Metro ride · ₹100 practice fare</p><small>Sarvam voice · Tamil → Kannada</small></div></header>
    <button type="button" className="under voice-english" aria-pressed={english} onClick={() => setEnglish(value => !value)}>{english ? 'Hide English meaning' : 'Show English meaning'}</button>
    <div className="voice-messages" role="log" aria-label="Conversation with Ravi" aria-live="polite" ref={transcript}>
      {session?.turns.map((turn, i) => {
        const original = sent[i];
        const phrase = original?.kannada ?? turn.phrase;
        return <article className={'voice-bubble ' + turn.speaker} key={i}>
          <small>{turn.speaker === 'driver' ? 'Ravi' : 'You'}</small>
          {original && <p className="voice-heard" lang="ta">{original.tamil}</p>}
          <p lang="kn">{phrase.text}</p><span className="reading">{phrase.roman}</span>
          {english && <p className="voice-meaning" lang="en">{phrase.meanings.en}</p>}
          <div className="voice-options">
            {turn.speaker === 'driver' ? (Object.keys(languages) as VoiceLanguage[]).map(lang =>
              <span key={lang}>{listen(lang === 'kn' ? phrase.text : phrase.meanings[lang],
                `Listen to Ravi message ${i + 1} in ${languages[lang]}`, lang, languages[lang])}</span>
            ) : <>
              {original && <button className="voice-listen" disabled={capturing} onClick={() => void replay(original.recording)}>
                <Volume2 size={15} />Original
              </button>}
              {listen(phrase.text, `Listen to your Kannada message ${i + 1}`, 'kn', 'Kannada')}
              {personalButton(phrase.text)}
            </>}
          </div>
        </article>;
      })}
    </div>
    {error && <p role="alert">{error}</p>}
    {audioError && <p role="alert">{audioError}</p>}
    {busy && <p role="status" className="voice-chat-progress">{busy}</p>}
    {!session && !busy && <button className="cta" onClick={() => void start()}>Try again</button>}
    {prepared && <div className="voice-preview" role="region" aria-label="Your Kannada reply">
      <small>Ready to send · Kannada</small><p lang="kn">{prepared.kannada.text}</p><span className="reading">{prepared.kannada.roman}</span>
      <p className="voice-heard" lang="ta">{prepared.tamil}</p>
      {english && <p lang="en">{prepared.kannada.meanings.en}</p>}
      <div className="row">{listen(prepared.kannada.text, 'Listen to prepared Kannada reply')}{personalButton(prepared.kannada.text)}<button className="cta" disabled={!!busy} onClick={() => void send()}>Send to Ravi</button></div>
    </div>}
    {session && !session.complete && <VoiceChatRecorder disabled={!!busy} onAudio={prepare} onEnd={() => setCapturing(false)} onStart={() => {
      setCapturing(true);
      cancelAudio(); setPrepared(undefined); setError(''); setAudioError('');
      if (!enabledVoice.current) { enabledVoice.current = true; update({ sound: true }); sound.current = true; }
    }} />}
    {view?.complete && <div className="voice-complete"><h4>Ride agreed!</h4><button className="cta" disabled={!!busy} onClick={() => void start()}>New conversation</button></div>}
    <footer className="voice-chat-footer"><small>Recordings go to Sarvam for transcription and use API credits.</small><button type="button" className="under" onClick={onOffline}>Offline practice</button></footer>
  </section>;
}
