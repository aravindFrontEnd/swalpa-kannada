import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { sarvam } from "../ai/sarvam";
import { VoiceChatRecorder } from "../VoiceChatRecorder";
import { heardWords, type HeardWord } from "./heard";
import type { Practice } from "./ride";
import { recordSpoken } from "../learning";

export function Practised({ practice }: { practice?: Practice }) {
  if (!practice) return null;
  const { first, best, total } = practice;
  return (
    <p className="practised">
      <Check size={16} />
      <span>
        You said {best} of {total} words
        {best > first && ` · up from ${first}`}
      </span>
    </p>
  );
}

/** Say the Kannada line aloud, then see which words Sarvam heard. */
export function SayIt({
  kannada,
  practice,
  disabled,
  onActive,
  onHeard,
}: {
  kannada: string;
  practice?: Practice;
  disabled: boolean;
  /** True while the microphone or the check is in use. */
  onActive: (active: boolean) => void;
  onHeard: (practice: Practice, text: string) => void;
}) {
  const [checking, check] = useState(false),
    [error, setError] = useState(""),
    [result, setResult] = useState<{ words: HeardWord[]; text: string }>();
  const box = useRef<HTMLDivElement>(null),
    alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    if (result || checking || error)
      box.current?.scrollIntoView({ block: "nearest" });
  }, [checking, result, error]);
  async function listen(audio: Blob) {
    onActive(true);
    check(true);
    try {
      const { text } = await sarvam.hear(audio);
      if (!alive.current) return;
      if (!text.trim())
        throw new Error("No words were heard. Speak a little closer.");
      const words = heardWords(kannada, text);
      const total = words.filter((word) => word.heard !== undefined).length;
      const count = words.filter((word) => word.heard).length;
      setResult({ words, text });
      if (count) recordSpoken(kannada, count);
      onHeard(
        {
          first: practice?.first ?? count,
          best: Math.max(practice?.best ?? 0, count),
          total,
        },
        text,
      );
    } catch (e) {
      if (alive.current) setError((e as Error).message);
    } finally {
      if (alive.current) {
        check(false);
        onActive(false);
      }
    }
  }
  const missed = result?.words.filter((word) => word.heard === false).length;
  return (
    <div className="say-again" ref={box}>
      {result && (
        <div role="status">
          <p className="kn-line heard-line" lang="kn">
            {result.words.map(({ word, heard }, i) => (
              <span key={i} className={heard === false ? "missed" : undefined}>
                {word}{" "}
              </span>
            ))}
          </p>
          <p className="heard-note">
            {missed
              ? "Try the underlined words again. "
              : "Every word was heard. Well said! "}
            Sarvam heard: <span lang="kn">{result.text}</span>
          </p>
        </div>
      )}
      <Practised practice={practice} />
      {checking ? (
        <p className="chat-note" role="status">
          Listening for each word…
        </p>
      ) : (
        <VoiceChatRecorder
          disabled={disabled}
          label={result ? "Say it again" : "Say the line"}
          hint=""
          done="Done"
          onStart={() => {
            setError("");
            onActive(true);
          }}
          onEnd={() => onActive(false)}
          onAudio={listen}
        />
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
