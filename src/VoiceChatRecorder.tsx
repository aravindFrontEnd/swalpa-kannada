import { useEffect, useRef, useState } from 'react';
import { Mic, Square } from 'lucide-react';

export function VoiceChatRecorder({ disabled, onStart, onEnd, onAudio, arcade, sample }: { sample?: boolean; arcade?: boolean; disabled: boolean; onStart: () => void; onEnd: () => void; onAudio: (audio: Blob) => Promise<void> }) {
  const [recording, setRecording] = useState(false), [requesting, setRequesting] = useState(false), [seconds, setSeconds] = useState(0), [level, setLevel] = useState(0), [error, setError] = useState('');
  const discard=useRef(false);
  const alive = useRef(true), pending = useRef(false), recorder = useRef<MediaRecorder | null>(null), stream = useRef<MediaStream | null>(null), context = useRef<AudioContext | null>(null);
  const limitTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined), monitor = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  function release() {
    clearTimeout(limitTimer.current); clearInterval(monitor.current);
    stream.current?.getTracks().forEach(track => track.stop()); stream.current = null;
    if (context.current) { void context.current.close().catch(() => {}); context.current = null; }
  }
  useEffect(() => { alive.current = true; return () => {
    alive.current = false;
    if (recorder.current?.state === 'recording') recorder.current.stop();
    release();
  }; }, []);
  async function start() {
    if (pending.current || disabled || recording) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('This browser cannot record your microphone. Open Swalpa in Chrome or Edge and allow microphone access.'); return;
    }
    discard.current=false;
    pending.current = true; onStart(); setRequesting(true); setError(''); setSeconds(0); setLevel(0);
    let cancelled = false, permissionTimer: ReturnType<typeof setTimeout> | undefined;
    try {
      const request = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      void request.then(media => { if (cancelled || !alive.current) media.getTracks().forEach(track => track.stop()); }).catch(() => {});
      const media = await Promise.race([request, new Promise<never>((_resolve, reject) => {
        permissionTimer = setTimeout(() => { cancelled = true; reject(new DOMException('Microphone permission was not answered.', 'PermissionTimeout')); }, 15_000);
      })]);
      clearTimeout(permissionTimer);
      if (!alive.current) { media.getTracks().forEach(track => track.stop()); return; }
      stream.current = media;
      const mime = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4'].find(type => MediaRecorder.isTypeSupported(type));
      const instance = new MediaRecorder(media, mime ? { mimeType: mime } : undefined), chunks: BlobPart[] = [];
      let analyser: AnalyserNode | undefined, samples: Uint8Array<ArrayBuffer> | undefined, measured = false, heard = false, failed = false;
      try {
        const ac = new AudioContext(); context.current = ac;
        analyser = ac.createAnalyser(); analyser.fftSize = 256;
        ac.createMediaStreamSource(media).connect(analyser);
        samples = new Uint8Array(analyser.fftSize); void ac.resume().catch(() => {});
      } catch { /* Recording can still work without a level meter. */ }
      recorder.current = instance;
      instance.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      instance.onerror = () => { failed = true; release(); if (alive.current) { onEnd(); setRecording(false); setError('Recording stopped unexpectedly. Try your microphone again.'); } };
      instance.onstop = () => {
        const audio = new Blob(chunks, { type: instance.mimeType }); release();
        if (!alive.current) return;
        onEnd(); setRecording(false); setLevel(0);
        if (failed || discard.current) return;
        if (audio.size < 100) { setError('No recording was captured. Tap the microphone and speak for a few seconds.'); return; }
        if (measured && !heard) { setError('The microphone received no sound. Check your microphone input and its mute switch, then try again.'); return; }
        void onAudio(audio).catch(() => { if (alive.current) setError('Could not prepare your reply. Please record again.'); });
      };
      instance.start(); setRecording(true);
      const began = Date.now();
      monitor.current = setInterval(() => {
        if (!alive.current) return;
        setSeconds(Math.floor((Date.now() - began) / 1000));
        if (analyser && samples && context.current?.state === 'running') {
          analyser.getByteTimeDomainData(samples);
          const rms = Math.sqrt(samples.reduce((sum, n) => sum + ((n - 128) / 128) ** 2, 0) / samples.length);
          measured = true; heard ||= rms > 0.002;
          setLevel(Math.min(100, Math.round(rms * 500)));
        }
      }, 100);
      limitTimer.current = setTimeout(() => { if (instance.state === 'recording') instance.stop(); }, sample ? 12_000 : 20_000);
    } catch (e) {
      release();
      if (alive.current) onEnd();
      const name = (e as Error).name;
      if (alive.current) setError(name === 'NotAllowedError' || name === 'PermissionDeniedError'
        ? 'Microphone access is blocked. Allow the microphone for this site in your browser, then try again.'
        : name === 'NotFoundError' ? 'No microphone was found. Connect or enable a microphone and try again.'
        : name === 'NotReadableError' ? 'The microphone is unavailable or in use by another app. Check your microphone input and try again.'
        : name === 'PermissionTimeout' ? 'Waiting for microphone access timed out. Allow the microphone in your browser, or open Swalpa in Chrome or Edge.'
        : 'Could not open the microphone. Try Chrome or Edge and allow microphone access.');
    } finally { clearTimeout(permissionTimer); pending.current = false; if (alive.current) setRequesting(false); }
  }
  return <div className="voice-chat-recorder">
    <button type="button" className={'cta voice-mic ' + (recording ? 'is-recording' : '')} disabled={disabled || requesting} onClick={() => recording ? recorder.current?.stop() : void start()}>
      {recording ? <Square size={20} fill="currentColor" /> : <Mic size={23} />}
      {requesting ? 'Allow microphone access…' : recording ? `${arcade ? "Stop & send" : "Done speaking"} · ${seconds}s` : sample ? 'Record 12 seconds' : arcade ? 'Speak your reply' : 'Speak in Tamil'}
    </button>
    <div role="status" className="voice-recorder-status">{requesting ? 'Choose Allow in your browser’s microphone prompt.' : sample ? recording ? 'Stops automatically at 12 seconds.' : 'Record in a quiet room. Only your voice should be audible.' : recording ? arcade ? 'Listening… sends automatically after 20 seconds.' : 'Listening… tap Done speaking when you finish.' : arcade ? 'Speak Tamil, Kannada or English. Sarvam processes your voice.' : 'Tap the microphone, speak, then tap Done. Kannada appears automatically.'}</div>
    {(arcade || sample) && recording && <button className="cancel-recording" onClick={()=>{discard.current=true;recorder.current?.stop()}}>Cancel recording</button>}
    {recording && <meter min={0} max={100} value={level} aria-label="Microphone input level" />}
    {error && <p role="alert">{error}</p>}
  </div>;
}
