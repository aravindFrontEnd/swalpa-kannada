import { passages } from "./voicePassages";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Volume2 } from "lucide-react";
import { VoiceChatRecorder } from "./VoiceChatRecorder";
import { request } from "./ai/sarvam";
import { stop } from "./core";
import "./personal.css";

// The recording itself. It stays in this browser until the learner deletes it.
const storageKey = "swalpa-my-voice-1";
const clips = new Map<string, string>();
function read() {
  return localStorage.getItem(storageKey) || "";
}
function subscribe(change: () => void) {
  function refresh() {
    clips.clear();
    change();
  }
  window.addEventListener("storage", refresh);
  window.addEventListener(storageKey, refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener(storageKey, refresh);
  };
}
export function useMyVoice() {
  return useSyncExternalStore(subscribe, read);
}
export async function personalAudio(text: string) {
  const sample = read();
  if (!sample) throw Error("Set up your voice first.");
  const hit = clips.get(text);
  if (hit) return hit;
  const { audioUrl } = await request<{ audioUrl: string }>("personal/speak", {
    sample,
    text,
    // Saving a voice needs the learner's consent.
    consent: true,
  });
  if (sample !== read()) throw Error("Your voice was deleted.");
  if (clips.size >= 24) clips.delete(clips.keys().next().value!);
  clips.set(text, audioUrl);
  return audioUrl;
}

async function sampleWav(blob: Blob) {
  const decoder = new OfflineAudioContext(1, 1, 16000);
  const data = await decoder.decodeAudioData(await blob.arrayBuffer());
  if (data.duration < 10 || data.duration > 15)
    throw Error("Please speak for the full 12 seconds.");
  const frames = data.getChannelData(0);
  const bytes = new Uint8Array(44 + frames.length * 2),
    view = new DataView(bytes.buffer);
  const tag = (i: number, s: string) =>
    bytes.set(new TextEncoder().encode(s), i);
  tag(0, "RIFF");
  view.setUint32(4, bytes.length - 8, true);
  tag(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 16000, true);
  view.setUint32(28, 32000, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  tag(36, "data");
  view.setUint32(40, bytes.length - 44, true);
  frames.forEach((v, i) =>
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true),
  );
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
const sampleLabels: Record<keyof typeof passages, string> = {
  "ta-IN": "தமிழ் · Tamil",
  "en-IN": "English",
  "kn-IN": "ಕನ್ನಡ · Kannada",
  "hi-IN": "हिन्दी · Hindi",
  "te-IN": "తెలుగు · Telugu",
  "ml-IN": "മലയാളം · Malayalam",
  "mr-IN": "मराठी · Marathi",
  "bn-IN": "বাংলা · Bengali",
  "gu-IN": "ગુજરાતી · Gujarati",
  "pa-IN": "ਪੰਜਾਬੀ · Punjabi",
  "od-IN": "ଓଡ଼ିଆ · Odia",
};

export function VoiceSetup({
  disabled = false,
  onOpen = stop,
  setupOnly = false,
}: {
  disabled?: boolean;
  onOpen?: () => void;
  setupOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const saved = useMyVoice();
  if (setupOnly && saved && !open) return null;
  return (
    <>
      <button
        type="button"
        className="choice"
        disabled={disabled}
        onClick={() => {
          onOpen();
          setOpen(true);
        }}
      >
        <Volume2 size={18} />
        {saved ? "Manage my voice" : "Set up my voice"}
      </button>
      {open &&
        createPortal(<Setup close={() => setOpen(false)} />, document.body)}
    </>
  );
}
function Setup({ close }: { close: () => void }) {
  const saved = useMyVoice();
  const dialog = useRef<HTMLDialogElement>(null);
  const [lang, language] = useState<keyof typeof passages>("ta-IN");
  const [audio, setAudio] = useState(""),
    [consent, agree] = useState(false),
    [recording, record] = useState(false),
    [error, report] = useState("");
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  /** Saves the recording in this browser, or deletes it. */
  function keep(sample?: string) {
    report("");
    try {
      if (sample) localStorage.setItem(storageKey, sample);
      else localStorage.removeItem(storageKey);
    } catch {
      return report("This browser could not save your voice.");
    }
    window.dispatchEvent(new Event(storageKey));
    setAudio("");
    agree(false);
    if (!sample) close();
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="voice-heading"
      className="personal-dialog"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <h2 id="voice-heading">
        {saved ? "Your voice is ready" : "Hear yourself in Kannada"}
      </h2>
      {saved ? (
        <>
          <p>
            Tap <strong>My Kannada</strong> under your translated message. The
            other person keeps their own voice.
          </p>
          <p>
            Your recording is only in this browser. Deleting it removes it at
            once.
          </p>
          <button className="choice" onClick={() => keep()}>
            Delete my voice
          </button>
        </>
      ) : (
        <>
          {!audio ? (
            <>
              <p>
                Read aloud at your usual pace. You can review the recording
                before saving it.
              </p>
              <select
                aria-label="Sample language"
                disabled={recording}
                value={lang}
                onChange={(e) =>
                  language(e.target.value as keyof typeof passages)
                }
              >
                {Object.entries(sampleLabels).map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </select>
              <p className="passage" lang={lang === "od-IN" ? "or-IN" : lang}>
                {passages[lang]}
              </p>
              <VoiceChatRecorder
                sample
                disabled={false}
                onStart={() => {
                  record(true);
                  report("");
                }}
                onEnd={() => record(false)}
                onAudio={async (blob) => {
                  try {
                    setAudio(await sampleWav(blob));
                  } catch (e) {
                    report((e as Error).message);
                  }
                }}
              />
            </>
          ) : (
            <>
              <audio controls src={"data:audio/wav;base64," + audio} />
              <button
                className="choice"
                onClick={() => {
                  setAudio("");
                  agree(false);
                  report("");
                }}
              >
                Record again
              </button>
              <p>
                Your recording stays in this browser, and you can delete it at
                any time. When you tap <b>My Kannada</b>, it goes to Sarvam to
                make the sound. Swalpa does not keep it.
              </p>
              <label>
                <input
                  type="checkbox"
                    checked={consent}
                  onChange={(e) => agree(e.target.checked)}
                />{" "}
                This is my voice. I agree to Sarvam cloning it to speak my Kannada
                lines.
              </label>
              <button
                className="cta"
                disabled={!consent}
                onClick={() => keep(audio)}
              >
                Save my voice
              </button>
            </>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="choice" onClick={close}>
        {saved ? "Done" : "Cancel"}
      </button>
    </dialog>
  );
}
