import { useEffect } from "react";
import { MousePointer2, Volume2 } from "lucide-react";
import { useApp } from "./core";
import "./feedback.css";

// A short, damped impact. Keep it separate from the lesson audio player.
let context: AudioContext | undefined;
function tap(deep: boolean) {
  try {
    if (!context || context.state === "closed") context = new AudioContext();
    const ctx = context;
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    const t = ctx.currentTime;
    const tone = ctx.createOscillator();
    const level = ctx.createGain();
    tone.type = "triangle";
    tone.frequency.setValueAtTime(deep ? 620 : 1050, t);
    tone.frequency.exponentialRampToValueAtTime(deep ? 170 : 410, t + 0.028);
    level.gain.setValueAtTime(0, t);
    level.gain.linearRampToValueAtTime(deep ? 0.13 : 0.085, t + 0.002);
    level.gain.exponentialRampToValueAtTime(0.0001, t + (deep ? 0.088 : 0.052));
    tone.connect(level).connect(ctx.destination);
    tone.start(t);
    tone.stop(t + 0.09);
  } catch {
    /* Navigation still works without Web Audio. */
  }
}

export function useFeedback({
  playful,
  sound,
  taps,
}: {
  playful: boolean;
  sound: boolean;
  taps: boolean;
}) {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("playful", playful);
    function activate(e: Event) {
      const el = e.target;
      if (!(el instanceof Element)) return;
      const control = el.closest(
        e.type === "change" ? "select" : "button, summary, a[href], .snap-file",
      );
      if (
        !control ||
        control.matches(":disabled, [aria-disabled=true]") ||
        el.matches("input[type=file]")
      )
        return;
      if (
        playful &&
        control.matches("button") &&
        matchMedia("(prefers-reduced-motion: no-preference)").matches
      ) {
        control.animate(
          [{ scale: "0.95" }, { scale: "1.025" }, { scale: "1" }],
          { duration: 180, easing: "ease-out" },
        );
      }
      if (
        !sound ||
        !taps ||
        control.matches(".voice-mic,.cancel-recording,[data-quiet]") ||
        document.querySelector(".voice-mic.is-recording")
      )
        return;
      tap(
        control.matches(
          ".spine, .load-bar button, .jump, .all-tapes, .cta, .bar button, header button",
        ),
      );
    }
    document.addEventListener("click", activate, true);
    document.addEventListener("change", activate, true);
    return () => {
      root.classList.remove("playful");
      document.removeEventListener("click", activate, true);
      document.removeEventListener("change", activate, true);
    };
  }, [playful, sound, taps]);
}

export function NavigationSettings() {
  const { d, update } = useApp();
  return (
    <div className="nav-settings">
      <div>
        <strong>
          <MousePointer2 size={20} /> Cursor
        </strong>
        <div className="pointer-choice" role="group" aria-label="Cursor">
          <button
            aria-pressed={d.playful}
            onClick={() => update({ playful: true })}
          >
            <img src="/cursors/arrow.svg" alt="" /> Playful
          </button>
          <button
            aria-pressed={!d.playful}
            onClick={() => update({ playful: false })}
          >
            Default
          </button>
        </div>
      </div>
      <div>
        <strong>
          <Volume2 size={20} /> Navigation sounds
        </strong>
        <button
          data-quiet
          className="tap-switch"
          role="switch"
          aria-label="Navigation sounds"
          aria-checked={d.taps}
          onClick={() => {
            if (!d.taps && d.sound) tap(false);
            update({ taps: !d.taps });
          }}
        >
          {d.taps ? "On" : "Off"}
          <span />
        </button>
      </div>
      {!d.sound && d.taps && (
        <small>Unmute at the top to hear clicks and taps.</small>
      )}
    </div>
  );
}
