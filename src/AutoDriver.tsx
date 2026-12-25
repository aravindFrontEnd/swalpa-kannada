import { useEffect, useRef, useState } from 'react';
import { useApp, Voice, labels } from './core';
import { detectProvider, createAIProvider } from './ai/provider';
import { AutoVoiceChat } from './AutoVoiceChat';
import type { AIProvider, Evaluation, Feedback, Language, Phrase, Session } from './ai/contracts';

export function AutoDriver() {
  const [provider, setProvider] = useState(() => {
    if (!navigator.onLine) return createAIProvider('mock');
    const saved = localStorage.getItem('swalpa-ai-provider');
    return saved === 'sarvam' || saved === 'mock' ? createAIProvider(saved) : undefined;
  });
  useEffect(() => {
    if (provider) return;
    const controller = new AbortController();
    void detectProvider(controller.signal).then(next => {
      if (!controller.signal.aborted) setProvider(next);
    });
    return () => controller.abort();
  }, [provider]);
  if (!provider) return <p role="status">Opening Auto ride…</p>;
  function selectProvider(name: 'mock' | 'sarvam') {
    localStorage.setItem('swalpa-ai-provider', name); setProvider(createAIProvider(name));
  }
  if (provider.mode === 'sarvam') return <AutoVoiceChat provider={provider} onOffline={() => selectProvider('mock')} />;
  return <>
    <div className="row ai-mode"><button className="choice" onClick={() => selectProvider('sarvam')}>Try Sarvam AI</button></div>
    <DemoMission ai={provider} />
  </>;
}
function DemoMission({ ai }: { ai: AIProvider }) {
  const { d, t, win, events, go } = useApp();
  const language = (['en', 'ta', 'hi', 'ml'] as Language[])[d.lang];
  const [session, setSession] = useState<Session>(), [result, setResult] = useState<Evaluation>(), [feedback, setFeedback] = useState<Feedback>();
  const [draft, setDraft] = useState(''), [submitted, setSubmitted] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [tip, setTip] = useState('');
  const locked = useRef(false), alive = useRef(true), rewarded = useRef(events.includes('auto-demo-complete'));
  async function start() {
    setError(''); setBusy(true);
    try {
      const next = await ai.conversation.start({ language });
      if (alive.current) { setSession(next); setResult(undefined); setFeedback(undefined); setDraft(''); setSubmitted(''); setTip(''); }
    } catch (e) { if (alive.current) setError((e as Error).message); }
    finally { if (alive.current) setBusy(false); }
  }
  useEffect(() => { alive.current = true; void start(); return () => { alive.current = false; }; }, []);
  async function reply(text: string) {
    if (!session || locked.current || session.complete) return;
    locked.current = true; setBusy(true); setError('');
    try {
      const transcript = await ai.speechToText.transcribe({ demoTranscript: text });
      const assessment = await ai.pronunciationFeedback.assess(ai.conversation.view(session).expected.text, transcript.text, language);
      const next = await ai.conversation.respond(session, transcript.text);
      const evaluation = next.complete ? await ai.conversation.evaluate(next, language) : undefined;
      if (!alive.current) return;
      setFeedback(assessment); setSession(next); setDraft(''); setSubmitted(transcript.text); setResult(evaluation);
      if (evaluation?.success && !rewarded.current) { rewarded.current = true; win('auto-demo-complete', evaluation.xp); }
    } catch (e) { if (alive.current) setError((e as Error).message); }
    finally { locked.current = false; if (alive.current) setBusy(false); }
  }
  function phrase(p: Phrase) { return <><strong lang="kn">{p.text}</strong><span className="reading">{p.roman}</span><span className="translation">{p.meanings[language]}</span></>; }
  const view = session && ai.conversation.view(session);
  return <section className="paper auto-demo" aria-busy={busy}>
    <span className="badge earned">Demo mode · offline scripted conversation</span>
    <h3>{t('Auto Driver · Ravi|ஆட்டோ ஓட்டுநர் · ரவி|ऑटो चालक · रवि|ഓട്ടോ ഡ്രൈവർ · രവി')}</h3>
    <img className="prop" src="/auto.webp" alt="" />
    <p>Mission: reach the metro station for ₹100. Ask for the meter and confirm the fare.</p>
    <small>Practice fare only. Draft language content awaits native review.</small>
    {error && <p role="alert">{error}</p>}
    {view && session && <>
      <progress aria-label="Mission progress" max={3} value={session.stage} />
      <div className="subtitle">{phrase(view.prompt)}<Voice s={view.prompt.text} /><Voice s={view.prompt.text} slow /></div>
      {result ? <div role="status">
        <h3>✓ {t('Mission complete|இலக்கு நிறைவேறியது|लक्ष्य पूरा|ലക്ഷ്യം പൂർത്തിയായി')}</h3>
        <p>Demo communication score: {result.communicationScore}/100 · {result.accurateReplies}/3 replies completed</p>
        <p>{result.suggestion}</p><p>Transcript practice only · no pronunciation or phoneme score.</p>
        <h4>{t('New vocabulary|புதிய சொற்கள்|नए शब्द|പുതിയ വാക്കുകൾ')}</h4>
        {result.vocabulary.map(p => <div className="subtitle" key={p.text}>{phrase(p)}<Voice s={p.text} /></div>)}
        <p>20 XP · awarded once per learner on this browser.</p>
        <button className="cta" disabled={busy} onClick={() => void start()}>Replay mission</button>
        <button className="choice" onClick={() => go('explore')}>{t(labels.explore)} →</button>
      </div> : <>
        <p>{t('Your reply|உங்கள் பதில்|आपका जवाब|നിങ്ങളുടെ മറുപടി')}</p>
        {view.choices.map(p => <button className="choice" key={p.text} disabled={busy} onClick={() => void reply(p.text)}>{phrase(p)}</button>)}
        <form onSubmit={e => { e.preventDefault(); void reply(draft); }}>
          <label htmlFor="demo-transcript">Demo transcript · type the suggested Kannada reply</label>
          <input id="demo-transcript" value={draft} maxLength={500} onChange={e => setDraft(e.target.value)} />
          <small>No microphone recognition in demo mode. Sample replies are scripted.</small>
          <button className="cta" disabled={busy || !draft.trim()}>Check reply</button>
        </form>
        <button className="under" disabled={busy} onClick={async () => { try { setTip(await ai.tutor.explain(view.expected.text, language)); } catch (e) { setError((e as Error).message); } }}>{t('Hint|குறிப்பு|संकेत|സൂചന')}</button>
        {tip && <p>{tip}</p>}
      </>}
      {submitted && <p>Submitted demo transcript: <span lang="kn">{submitted}</span></p>}
      {feedback && !feedback.exact && <div role="status"><p>{feedback.explanation}</p><p>Missing: {feedback.missing.join(' · ') || '—'}</p><p>Additional: {feedback.additional.join(' · ') || '—'}</p><p>Suggested reply: <span lang="kn">{view.expected.text}</span></p></div>}
      <details><summary>Conversation transcript</summary><ol>{session.turns.map((turn, i) => <li key={i}><small>{turn.speaker === 'driver' ? 'Ravi' : 'You'}</small>{phrase(turn.phrase)}</li>)}</ol></details>
    </>}
  </section>;
}
