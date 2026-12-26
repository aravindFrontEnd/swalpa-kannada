import { passages } from "./voicePassages";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Volume2 } from "lucide-react";
import { VoiceChatRecorder } from "./VoiceChatRecorder";
import { request } from "./ai/sarvam";
import { stop } from "./core";
import "./personal.css";

const storageKey = "swalpa-personal-voice";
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
  const token = read();
  if (!token) throw Error("Set up your voice first.");
  const key = JSON.stringify([token, text]);
  const hit = clips.get(key);
  if (hit) return hit;
  const { audioUrl } = await request<{ audioUrl: string }>("personal/speak", {
    token,
    text,
  });
  if (token !== read()) throw Error("Voice disconnected.");
  if (clips.size >= 24) clips.delete(clips.keys().next().value!);
  clips.set(key, audioUrl);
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
  const token = useMyVoice();
  // The public demo has no voice setup. See render.yaml.
  if (import.meta.env.VITE_PUBLIC_DEMO === "true") return null;
  if (setupOnly && token && !open) return null;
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
        {token ? "Manage my voice" : "Set up my voice"}
      </button>
      {open &&
        createPortal(<Setup close={() => setOpen(false)} />, document.body)}
    </>
  );
}
function Setup({ close }: { close: () => void }) {
  const token = useMyVoice();
  const dialog = useRef<HTMLDialogElement>(null);
  const [lang, language] = useState<keyof typeof passages>("ta-IN");
  const [audio, setAudio] = useState(""),
    [consent, agree] = useState(false),
    [busy, setBusy] = useState(false),
    [recording, record] = useState(false),
    [error, report] = useState("");
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  async function save() {
    setBusy(true);
    report("");
    try {
      if (token) {
        await request("personal/unlink", { token });
        localStorage.removeItem(storageKey);
      } else {
        if (!consent || !audio) return;
        localStorage.setItem(storageKey + "-check", "1");
        localStorage.removeItem(storageKey + "-check");
        const result = await request<{ token: string }>("personal/create", {
          language: lang,
          audio,
          consent,
        });
        localStorage.setItem(storageKey, result.token);
      }
      window.dispatchEvent(new Event(storageKey));
      setAudio("");
      agree(false);
      if (token) close();
    } catch (e) {
      report((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="voice-heading"
      className="personal-dialog"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <h2 id="voice-heading">
        {token ? "Your voice is ready" : "Hear yourself in Kannada"}
      </h2>
      {token ? (
        <>
          <p>
            Tap <strong>My Kannada</strong> under your translated message. The
            other person keeps their own voice.
          </p>
          <p>
            Disconnecting removes access from this browser. To delete the clone,
            remove <b>Swalpa-{token.slice(0, 8)}</b> in Sarvam Content Studio →
            Voice Library → My voices.
          </p>
          <button className="choice" disabled={busy} onClick={save}>
            Disconnect voice
          </button>
        </>
      ) : (
        <>
          {!audio ? (
            <>
              <p>
                Read aloud at your usual pace. You can review the recording
                before sending it.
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
                disabled={busy}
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
                disabled={busy}
                onClick={() => {
                  setAudio("");
                  agree(false);
                  report("");
                }}
              >
                Record again
              </button>
              <p>
                Sarvam stores the sample and clone. Everyone in your Sarvam
                workspace can use this voice. Only continue on a trusted device
                and workspace. Generation uses credits.
              </p>
              <label>
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={consent}
                  onChange={(e) => agree(e.target.checked)}
                />{" "}
                This is my voice. I consent to Sarvam saving and cloning it for
                speech playback.
              </label>
              <button
                className="cta"
                disabled={busy || !consent}
                onClick={save}
              >
                {busy ? "Saving…" : "Save my voice"}
              </button>
            </>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="choice" disabled={busy} onClick={close}>
        {token ? "Done" : "Cancel"}
      </button>
    </dialog>
  );
}
