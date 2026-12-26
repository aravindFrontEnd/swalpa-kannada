import { useMyVoice, personalAudio, VoiceSetup } from "../PersonalVoice";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  CarFront,
  ChevronDown,
  ChevronUp,
  Flag,
  Palette,
  Eye,
  Check,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ChatRecap } from "./ChatRecap";
import { useApp, playClip, stop } from "../core";
import { VoiceChatRecorder } from "../VoiceChatRecorder";

import { requestParts, sarvam } from "../ai/sarvam";
import { scriptTongues, isTongue, tongues, type Tongue } from "../languages";
import { menuTongues } from "../translations";
import { faceFor, type Feeling } from "./faces";
import { Match } from "./Match";
import { Practised, SayIt } from "./SayIt";
import { SarvamAtWork } from "./SarvamAtWork";
import type { Step } from "./work";
import {
  initial,
  styles,
  driverStyle,
  type Ride,
  drivers,
  saveChat,
  restoreChat,
  storageKey,
  recentTurns,
  freshChat,
  openers,
  prompts,
  type Move,
  type Line,
  type Turn,
} from "./ride";
import { spokenMatches, record } from "../learning";
import { character } from "./characters";
import { CharacterScene } from "./CharacterScene";
import { Street } from "./Street";
import { Scene } from "./Scene";
import { voiceShape, type SpokenClip } from "./voiceShape";
import type { StageView } from "./three/Stage3D";
import "./arcade.css";
import "./work.css";
/** Small choices that stay the same between chats. */
function useSaved(key: string, start: string) {
  const [value, set] = useState(() => {
    try {
      return localStorage.getItem(key) ?? start;
    } catch {
      return start;
    }
  });
  return [
    value,
    (next: string) => {
      set(next);
      try {
        localStorage.setItem(key, next);
      } catch {
        /* Still applies until the page closes. */
      }
    },
  ] as const;
}
const all = Object.keys(tongues) as Tongue[];
export function Arcade({ scenario = 0 }: { scenario?: number }) {
  const person = character(scenario);
  const chatKey = person ? storageKey + "." + scenario : storageKey;
  const linked = useMyVoice();
  const { d, t, update } = useApp();
  const [live, setLive] = useState<boolean>(),
    [retry, setRetry] = useState(0),
    [loadingVoice, setLoadingVoice] = useState(""),
    [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [capturing, capture] = useState(false),
    [practising, practise] = useState(false);
  const [chat, setChat] = useState(() => restoreChat(chatKey));
  const { ride, history } = chat;
  useEffect(() => saveChat(chat, chatKey), [chat, chatKey]);
  const [draft, setDraft] = useState(""),
    [audio, setAudio] = useState<Blob>();
  const [talking, talk] = useState(false),
    [notice, setNotice] = useState("");
  const alive = useRef(true),
    epoch = useRef(0),
    urls = useRef<string[]>([]),
    sound = useRef(d.sound),
    spoken = useRef<SpokenClip>(undefined);
  sound.current = d.sound;
  const driver = person ?? drivers[ride.driver];
  const [palette, setPalette] = useState(false),
    [options, showOptions] = useState(false),
    [away, setAway] = useState(false),
    [finished, finish] = useState(false),
    [tall, setTall] = useState(false);
  const [savedTongue, setTongue] = useSaved("swalpa-speaking", "auto"),
    [checking, setChecking] = useSaved("swalpa-accuracy", "yes");
  const tongue = isTongue(savedTongue) ? savedTongue : "auto";
  // Replies are also shown and spoken in the learner's own language.
  const helper: Tongue =
    tongue !== "auto"
      ? tongue
      : ([...history].reverse().find((turn) => turn.language)?.language ??
        menuTongues[d.lang]);
  const [color, setColor] = useSaved("swalpa-paper", "Honey");
  const [pattern, setPattern] = useSaved("swalpa-doodles", "City");
  const [listen, setListen] = useSaved("swalpa-listen", "kn");
  const languages = [...new Set<Tongue>(["kn", helper, "en"])];
  const [hiddenText, saveHiddenText] = useSaved("swalpa-hidden-text", "");
  const hidden = new Set(hiddenText.split(",").filter(Boolean));
  const textLines = [
    "kn",
    "roman",
    ...languages.filter((id) => id !== "kn"),
  ] as const;
  function toggleLine(id: string) {
    const next = new Set(hidden);
    if (!next.delete(id)) next.add(id);
    saveHiddenText([...next].join(","));
  }
  const preferred =
    isTongue(listen) && languages.includes(listen) ? listen : "kn";
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Keep the chat above the on-screen keyboard.
    const view = window.visualViewport;
    if (!view) return;
    const fit = () => {
      frame.current?.style.setProperty("--screen", view.height + "px");
      frame.current?.style.setProperty("--top", view.offsetTop + "px");
    };
    fit();
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", fit);
      view.removeEventListener("scroll", fit);
    };
  }, []);
  const [pending, setPending] = useState("");
  const thread = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const log = thread.current;
    if (!log) return;
    // Start at the top of the newest reply when it is taller than the chat.
    const newest = log.querySelector<HTMLElement>(".driver-chat.now");
    log.scrollTop = log.scrollHeight;
    if (newest && !busy && !notice)
      log.scrollTop -= Math.max(
        0,
        log.getBoundingClientRect().top +
          8 -
          newest.getBoundingClientRect().top,
      );
  }, [
    // Not the whole history, so a practice result does not move the page.
    history.length,
    history.at(-1)?.translating,
    pending,
    busy,
    notice,
    error,
    capturing,
    finished,
    tall,
  ]);

  function clearRecordings() {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current = [];
  }
  function quiet() {
    epoch.current++;
    stop();
    setLoadingVoice("");
    talk(false);
  }
  useEffect(() => {
    alive.current = true;
    const abort = new AbortController();
    setLive(undefined);
    fetch("/api/status", {
      signal: AbortSignal.any([abort.signal, AbortSignal.timeout(5000)]),
    })
      .then((res) => res.json())
      .then((status) => {
        if (!abort.signal.aborted)
          setLive(!!(status.enabled && status.configured));
      })
      .catch(() => {
        if (!abort.signal.aborted) setLive(false);
      });
    return () => {
      alive.current = false;
      abort.abort();
      epoch.current++;
      stop();
      clearRecordings();
    };
  }, [retry]);
  useEffect(() => {
    if (!d.sound) quiet();
  }, [d.sound]);
  async function play(
    text: string,
    lang: Tongue = "kn",
    isDriver = false,
    recording = false,
    personal = false,
    partner = isDriver,
    driver = ride.driver,
  ) {
    quiet();
    const id = epoch.current;
    let started = false;
    setError("");
    if (!recording)
      setLoadingVoice(personal ? "My Kannada" : tongues[lang].name);
    if (!sound.current) {
      sound.current = true;
      update({ sound: true });
    }
    try {
      const { audioUrl: url, whole } = recording
        ? { audioUrl: text, whole: undefined }
        : personal
          ? { audioUrl: await personalAudio(text), whole: undefined }
          : await sarvam.open(
              text,
              lang,
              partner ? scenario : undefined,
              driver,
            );
      whole?.catch((e) => {
        if (alive.current && epoch.current === id)
          setError((e as Error).message + " Tap a language to hear it again.");
      });
      if (!alive.current || epoch.current !== id) return;
      if (!url) throw new Error("No speech was returned.");

      const clip = await playClip(url);
      if (clip && isDriver && epoch.current === id) {
        started = true;
        const current: SpokenClip = { clip };
        spoken.current = current;
        // The mouth needs the complete clip. Until then it keeps a simple rhythm.
        (whole ?? Promise.resolve(url)).then(voiceShape).then(
          (shape) => (current.shape = shape),
          () => {},
        );
        talk(true);
        clip.onended = clip.onpause = () => {
          if (alive.current && epoch.current === id) talk(false);
        };
      }
    } catch (e) {
      if (alive.current && epoch.current === id)
        setError((e as Error).message + " Tap a language to retry playback.");
    } finally {
      if (alive.current && epoch.current === id) setLoadingVoice("");
    }
    return started;
  }
  useEffect(() => {
    if (!person || history.length || !sound.current) return;
    const timer = setTimeout(
      () =>
        void play(
          person.greeting[preferred] || person.greeting.kn,
          person.greeting[preferred] ? preferred : "kn",
          true,
        ),
      0,
    );
    return () => clearTimeout(timer);
  }, [scenario]);
  function reset() {
    quiet();
    clearRecordings();
    setChat(freshChat(ride.style));
    finish(false);

    setAudio(undefined);
    setDraft("");
    setError("");
    setNotice("");
  }
  async function transcribe(blob: Blob) {
    setBusy("Turning your voice into text…");
    setError("");
    let result;
    const from = performance.now();
    try {
      result = await sarvam.transcribe(blob, tongue, scenario);
      if (!result.text.trim() || result.text.length > 500)
        throw new Error("Try a shorter sentence.");
    } catch (e) {
      if (alive.current) {
        setError((e as Error).message);
        setBusy("");
      }
      return;
    }
    if (alive.current)
      await submit(undefined, {
        text: result.text,
        blob,
        language: result.language,
        steps: result.steps,
        from,
      });
  }
  function changeTurn(id: string, change: Partial<Turn>) {
    setChat((old) => ({
      ...old,
      history: old.history.map((turn) =>
        turn.id === id ? { ...turn, ...change } : turn,
      ),
    }));
  }
  async function submit(
    choice?: string,
    spoken?: { text: string; blob: Blob; language?: Tongue; steps?: Step[]; from?: number },
  ) {
    if (!live || busy || practising || (capturing && !spoken)) return;
    quiet();
    setError("");
    if (localStorage.getItem("swalpa-audio-enabled") === null) {
      sound.current = true;
      update({ sound: true });
    }
    const original = spoken?.text ?? choice ?? draft.trim();
    const written = scriptTongues(original);
    const heard =
      spoken?.language ??
      (tongue !== "auto" && written.includes(tongue) ? tongue : written[0]);
    const language = heard === "kn" || heard === "en" ? undefined : heard;
    setBusy(
      (choice === prompts.change ? "Your next driver" : driver.name) +
        " is replying…",
    );
    setNotice("");

    setPending(original);

    const id = Date.now().toString(36) + Math.random().toString(36).slice(2);
    let shown = false;
    // Everything is timed from when the learner stopped speaking or pressed send.
    const asked = performance.now(),
      start = spoken?.from ?? asked;
    function worked(steps: Step[] = []) {
      if (alive.current && steps.length)
        setChat((old) => ({
          ...old,
          history: old.history.map((turn) =>
            turn.id === id
              ? { ...turn, steps: [...(turn.steps ?? []), ...steps] }
              : turn,
          ),
        }));
    }
    type Answer = {
      move: Move;
      ride: Ride;
      unclear: boolean;
      feeling?: Feeling;
      replyScore?: number;
      foul?: boolean;
      ideas?: string[];
      steps?: Step[];
    };
    /** Show and speak the reply. Its translation may still be on the way. */
    function show(answer: Omit<Answer, "move"> & { move?: Move }) {
      if (!alive.current || shown) return;
      shown = true;
      const {
        move,
        ride: next,
        unclear,
        feeling,
        replyScore,
        foul,
        ideas,
      } = answer;
      const blob = spoken?.blob ?? audio;
      const recording =
        !choice && !foul && blob ? URL.createObjectURL(blob) : undefined;
      if (recording) urls.current.push(recording);
      if (!unclear && !choice)
        for (const word of spokenMatches(original))
          record(word, "conversation", true);
      const name = person?.name ?? drivers[next.driver].name;
      setChat((old) => ({
        ride: { ...next, style: ride.style },
        history: [
          ...old.history,
          {
            id,
            original: foul ? "• • •" : original,
            language,
            foul,
            style: ride.style,
            move: move ?? { kannada: "", roman: "" },
            translating: !move && choice !== prompts.change,
            driver: name,
            reply: next.reply,
            recording,
            unclear,
            feeling,
            replyScore,
            ideas,
            steps: spoken?.steps,
          },
        ],
      }));
      setBusy("");
      setPending("");
      setDraft("");
      setAudio(undefined);
      if (next.driver !== ride.driver) setNotice(name + " pulled over.");
      const speaking = performance.now();
      if (sound.current)
        void play(
          next.reply[preferred] || next.reply.kn,
          next.reply[preferred] ? preferred : "kn",
          true,
          false,
          false,
          true,
          next.driver,
        ).then((started) => {
          if (started)
            worked([
              {
                product: "bulbul",
                at: Math.round(speaking - start),
                ms: Math.round(performance.now() - speaking),
              },
            ]);
        });
    }
    try {
      const answer = await requestParts<Answer>(
        "arcade/interpret",
        {
          text: original,
          language: spoken?.language ?? (heard || undefined),
          into: tongue === "auto" ? (language ?? helper) : helper,
          accuracy: checking === "yes",
          scenario,
          changeDriver: choice === prompts.change,
          style: ride.style,
          fare: ride.fare,
          destination: ride.destination,
          driver: ride.driver,
          meter: ride.meter,
          history: recentTurns(history),
          memory: ride.memory,
          travelling: ride.complete,
          trace: true,
        },
        (part) => show(part as Answer),
      );
      if (!alive.current) return;
      if (shown) changeTurn(id, { move: answer.move, translating: undefined });
      else show(answer);
      worked(
        answer.steps?.map((step) => ({
          ...step,
          at: step.at + Math.round(asked - start),
        })),
      );
    } catch (e) {
      // The reply arrived, so only the translation is missing.
      if (shown) {
        if (alive.current)
          changeTurn(id, {
            move: { kannada: "", roman: "", failed: true },
            translating: undefined,
          });
        return;
      }
      if (alive.current && !choice) {
        setDraft(original);
        setAudio(spoken?.blob ?? audio);
      }
      if (alive.current) setError((e as Error).message);
    } finally {
      // Once shown, the next message may already be on its way.
      if (alive.current && !shown) {
        setBusy("");
        setPending("");
      }
    }
  }
  const blocked = !!busy || capturing || practising;
  const last = history.at(-1);
  const view: StageView = {
    face: faceFor(ride.style, last?.feeling, last?.unclear, last?.foul),
    who: driver.name as StageView["who"],
    style: ride.style,
    mood: capturing ? "listening" : busy ? "thinking" : "idle",
    talking,
    second: !person && ride.driver === 1,
    fare: ride.fare,
    meter: ride.meter,
    moving: !person && ride.complete,
  };
  // Ideas that fit the last reply, or good ways to begin.
  const starters = person?.suggestions ?? openers;
  const ideas = history.length ? (last?.ideas ?? []) : starters;
  function driverBubble(
    name: string,
    reply: Line,
    current: boolean,
    score?: number,
  ) {
    const now = current && !pending;
    const spokenIn = languages.filter((lang) => reply[lang]);
    const selected = reply[preferred] ? preferred : "kn";
    const replay = (lang: Tongue) =>
      void play(
        reply[lang]!,
        lang,
        current,
        false,
        false,
        true,
        name === drivers[1].name ? 1 : 0,
      );
    return (
      <article className={"driver-chat" + (now ? " now" : "")}>
        <div className="arc-dialogue">
          <b className="who">{name}</b>
          {!hidden.has("kn") && (
            <p className="kn-line" lang="kn">
              {reply.kn}
            </p>
          )}
          {!hidden.has("roman") && (
            <p className="reading-line" lang="kn-Latn">
              {reply.roman}
            </p>
          )}
          {helper !== "en" &&
            helper !== "kn" &&
            reply[helper] &&
            !hidden.has(helper) && (
              <p
                className="meaning local-text"
                lang={helper === "od" ? "or" : helper}
              >
                {reply[helper]}
              </p>
            )}
          {!hidden.has("en") && (
            <p className="meaning english-text" lang="en">
              {reply.en}
            </p>
          )}
          {(!live || !spokenIn.length) &&
            !spokenIn.some((id) => !hidden.has(id)) &&
            (hidden.has("roman") || !reply.roman) && (
              <button onClick={() => toggleLine("kn")}>Show Kannada</button>
            )}
          <div className="bubble-tools">
            {live &&
              spokenIn.map((lang) => (
                <button
                  key={lang}
                  className="replay"
                  data-preferred={selected === lang}
                  aria-label={"Play in " + tongues[lang].name}
                  disabled={blocked || !!loadingVoice}
                  onClick={() => replay(lang)}
                >
                  <Volume2 size={16} />
                  {tongues[lang].name}
                </button>
              ))}
            <Match score={score} />
          </div>
        </div>
      </article>
    );
  }
  /** What the learner said, then how to say it in Kannada. */
  function myBubble(turn: (typeof history)[number]) {
    const { original, move, foul, recording } = turn;
    const source = turn.language ?? scriptTongues(original)[0] ?? "en";
    const already = !!move.kannada && original === move.kannada;
    const lesson = !!move.kannada && (
      <>
        {!hidden.has("kn") && (
          <p className="kn-line" lang="kn">
            {move.kannada}
          </p>
        )}
        {!hidden.has("roman") && move.roman && (
          <p className="reading-line" lang="kn-Latn">
            {move.roman}
          </p>
        )}
      </>
    );
    return (
      <article className="my-chat">
        {already ? (
          <>
            <b className="who">You said it in Kannada!</b>
            {lesson}
          </>
        ) : (
          <>
            {(!move.kannada || !hidden.has(source)) && (
              <p
                className={
                  source === "en"
                    ? "english-text"
                    : source === "kn"
                      ? "kn-line"
                      : "local-text"
                }
                lang={source === "od" ? "or" : source}
              >
                <b className="who">You</b> <span>{original}</span>
              </p>
            )}
            {foul && (
              <p className="chat-warning">
                Hidden. Bad words aren’t translated or answered here.
              </p>
            )}
            {lesson && (
              <div className="say-it">
                <b className="who">Say it in Kannada</b>
                {lesson}
                {live && turn === history.at(-1) && !!turn.id ? (
                  <SayIt
                    kannada={move.kannada}
                    practice={turn.practice}
                    disabled={!!busy || capturing || !!loadingVoice}
                    onActive={(on) => {
                      if (on) quiet();
                      practise(on);
                    }}
                    onHeard={(practice, text) => {
                      changeTurn(turn.id!, { practice });
                      for (const word of spokenMatches(text))
                        record(word, "conversation", true);
                    }}
                  />
                ) : (
                  <Practised practice={turn.practice} />
                )}
              </div>
            )}
            {turn.translating && (
              <p className="chat-note" role="status">
                Putting your line into Kannada…
              </p>
            )}
          </>
        )}
        {!move.kannada && <Match score={move.score} meaning={move.meaning} />}
        {move.failed ? (
          <p className="chat-warning">
            Sarvam couldn’t translate this exactly, so no Kannada is shown.
          </p>
        ) : (
          (move.score ?? 1) < 0.5 && (
            <p className="chat-warning">
              This Kannada may not match. Try saying it another way.
            </p>
          )
        )}
        {(recording || move.kannada) && (
          <div className="arc-audio">
            {move.kannada && (
              <button
                aria-label="Play my sentence in Kannada"
                className="replay"
                disabled={blocked || !!loadingVoice}
                onClick={() => void play(move.kannada)}
              >
                <Volume2 size={16} /> Kannada
              </button>
            )}
            {recording ? (
              <button
                disabled={blocked}
                onClick={() => void play(recording, "kn", false, true)}
              >
                <Volume2 size={16} />
                {!already && source !== "kn" && tongues[source].name + " · "}
                <span>Original</span>
              </button>
            ) : (
              move.kannada &&
              !already &&
              source !== "kn" &&
              !foul && (
                <button
                  disabled={blocked || !!loadingVoice}
                  onClick={() => void play(original, source)}
                >
                  <Volume2 size={16} />
                  {tongues[source].name}
                </button>
              )
            )}
            {move.kannada && (
              <Match score={move.score} meaning={move.meaning} />
            )}
            {move.kannada && turn === history.at(-1) && (
              <VoiceSetup
                setupOnly
                disabled={blocked || !!loadingVoice}
                onOpen={quiet}
              />
            )}
            {move.kannada && linked && (
              <button
                disabled={blocked || !!loadingVoice}
                onClick={() =>
                  void play(move.kannada, "kn", false, false, true)
                }
              >
                <Volume2 size={16} /> My Kannada
              </button>
            )}
          </div>
        )}
      </article>
    );
  }
  return (
    <div
      className={"arcade" + (tall || finished ? " tall-chat" : "")}
      data-paper={color}
      data-pattern={pattern}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setPalette(false);
          showOptions(false);
        }
      }}
      onClick={(e) => {
        const el = e.target as HTMLElement;
        if (!e.currentTarget.contains(el)) return;
        if (!el.closest(".chat-head")) {
          setPalette(false);
          showOptions(false);
        }
      }}
      ref={frame}
    >
      <aside className="trip">
        {person ? (
          <Scene
            scenario={scenario}
            view={view}
            voice={spoken}
            label={`${person.name}, ${person.role}. ${person.title}`}
            fallback={<CharacterScene scenario={scenario} talking={talking} />}
          />
        ) : (
          <Scene
            scenario={scenario}
            view={view}
            voice={spoken}
            label={
              ride.complete
                ? `Riding with ${driver.name} to ${ride.destination}`
                : `${driver.name} beside the auto, outside the tech park at sunset`
            }
            fallback={<Street ride={ride} talking={talking} />}
          />
        )}
      </aside>
      <div className={"chat-head" + (options ? " open" : "")}>
        <div className="chat-bar">
          <img
            alt=""
            src={`/people/face-${person ? scenario : ride.driver ? "manju" : 0}.webp`}
          />
          <strong>{driver.name}</strong>
          <span>
            {person?.role ?? (ride.destination || "Auto driver")}
            {ride.fare > 0 && " · ₹" + ride.fare}
          </span>
        </div>
        <div className="scene-buttons">
          <button
            aria-label={d.sound ? "Mute all sound" : "Unmute"}
            onClick={() => update({ sound: !d.sound })}
          >
            {d.sound ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
          <button
            aria-label="Chat background"
            aria-expanded={palette}
            onClick={() => {
              setPalette(!palette);
              showOptions(false);
            }}
          >
            <Palette size={21} />
          </button>
          <button
            className="option-toggle"
            aria-label="Chat options"
            aria-expanded={options}
            onClick={() => {
              showOptions(!options);
              setPalette(false);
            }}
          >
            <SlidersHorizontal size={19} />
          </button>
        </div>
        {palette && (
          <div
            className="paper-picker"
            role="group"
            aria-label="Chat background"
          >
            <strong>Background</strong>
            <div>
              {["Honey", "Mint", "Sky", "Lilac", "Rose", "Pearl"].map((c) => (
                <button
                  data-paper={c}
                  aria-label={c}
                  title={c}
                  aria-pressed={color === c}
                  key={c}
                  onClick={() => setColor(c)}
                >
                  {color === c && <Check size={18} />}
                </button>
              ))}
            </div>
            <strong>Doodles</strong>
            <div>
              {["City", "Stars", "Garden", "Plain"].map((p) => (
                <button
                  key={p}
                  aria-pressed={pattern === p}
                  onClick={() => setPattern(p)}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="scene-options">
          <button
            disabled={blocked}
            onClick={() => {
              reset();
              showOptions(false);
            }}
            aria-label="New chat"
          >
            <RotateCcw size={17} /> New chat
          </button>
          <label>
            Tone
            <select
              value={ride.style}
              disabled={blocked}
              onChange={(event) => {
                const style = driverStyle(event.target.value);
                quiet();
                setChat((old) => ({ ...old, ride: { ...old.ride, style } }));
              }}
            >
              {styles.map((style) => (
                <option key={style}>{style}</option>
              ))}
            </select>
          </label>
          <label title="Sarvam answers yes or no: does the Kannada mean the same as what you said?">
            <span>
              Accuracy<span className="wide-only"> check</span>
            </span>
            <select
              value={checking}
              disabled={blocked}
              onChange={(event) => setChecking(event.target.value)}
            >
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </label>
        </div>
      </div>
      <section
        className="chat-panel"
        aria-label={(person?.title ?? "Auto ride") + " chat"}
      >
        {!finished && (
          <button
            className="chat-size"
            aria-label={
              tall ? "Show more of the scene" : "Show more of the chat"
            }
            onClick={() => setTall(!tall)}
          >
            {tall ? <ChevronDown size={22} /> : <ChevronUp size={22} />}
          </button>
        )}
        {finished ? (
          <ChatRecap
            history={history}
            name={driver.name}
            error={error}
            loading={loadingVoice}
            onPlay={(kannada) => void play(kannada)}
            onContinue={() => {
              quiet();
              setError("");
              finish(false);
            }}
            onReset={reset}
          />
        ) : (
          <>
            <div className="language-bar">
              <label>
                I speak
                <select
                  value={tongue}
                  disabled={blocked}
                  onChange={(event) => setTongue(event.target.value)}
                >
                  <option value="auto">Auto</option>
                  {all.map((id) => (
                    <option key={id} value={id}>
                      {tongues[id].name}
                    </option>
                  ))}
                </select>
              </label>
              <div>
                <span>Listen in</span>
                {languages.map((lang) => (
                  <button
                    key={lang}
                    aria-pressed={lang === preferred}
                    onClick={() => setListen(lang)}
                  >
                    {lang === "kn" ? "ಕನ್ನಡ" : tongues[lang].name}
                  </button>
                ))}
              </div>
            </div>
            <div
              className="text-lines"
              role="group"
              aria-label="Show text in chat"
            >
              <span>
                <Eye size={16} aria-hidden="true" /> Show
              </span>
              {textLines.map((id) => {
                const label =
                  id === "roman" ? "Pronunciation" : tongues[id].name;
                return (
                  <button
                    key={id}
                    data-line={id}
                    aria-label={"Show " + label}
                    title={
                      id === "roman"
                        ? "Kannada pronunciation in English letters"
                        : label
                    }
                    aria-pressed={!hidden.has(id)}
                    onClick={() => toggleLine(id)}
                  >
                    {!hidden.has(id) && <Check size={13} strokeWidth={3} />}
                    {label}
                  </button>
                );
              })}
            </div>
            <div
              className="chat-stream"
              ref={thread}
              role="log"
              aria-label="Conversation"
              tabIndex={0}
              onScroll={({ currentTarget: log }) =>
                setAway(
                  log.scrollHeight - log.scrollTop - log.clientHeight > 260,
                )
              }
            >
              {driverBubble(
                person?.name ?? drivers[0].name,
                person?.greeting ??
                  initial(history[0]?.style ?? ride.style).reply,
                !history.length,
              )}
              {history.map((turn, i) => (
                <div key={i}>
                  {myBubble(turn)}
                  {driverBubble(
                    turn.driver,
                    turn.reply,
                    i === history.length - 1,
                    turn.replyScore,
                  )}
                  <SarvamAtWork turn={turn} />
                </div>
              ))}
              {live && !pending && !capturing && ideas.length > 0 && (
                <div className="moves" role="group" aria-label="You could say">
                  <b className="who">You could say</b>
                  {ideas.map((line) => (
                    <button
                      key={line}
                      onClick={() => void submit(line)}
                      disabled={blocked}
                    >
                      {line}
                    </button>
                  ))}
                </div>
              )}
              {pending && (
                <article className="my-chat">
                  <p>
                    <b className="who">You</b> <span>{pending}</span>
                  </p>
                </article>
              )}
              {notice && <p className="chat-note">{notice}</p>}
              {busy && <p className="chat-note">{busy}</p>}
              {away && (
                <button
                  className="latest"
                  onClick={() =>
                    thread.current?.scrollTo({
                      top: thread.current.scrollHeight,
                      behavior: "smooth",
                    })
                  }
                >
                  <ArrowDown size={18} />
                  Latest
                </button>
              )}
            </div>
            <div className="composer">
              {error && <p role="alert">{error}</p>}
              {loadingVoice && (
                <p role="status">Preparing {loadingVoice} audio…</p>
              )}
              {live === undefined ? (
                <p>Connecting to Sarvam…</p>
              ) : !live ? (
                <>
                  <p role="alert">
                    Live Sarvam unavailable. Check your connection and voice
                    server.
                  </p>
                  <button
                    className="cta"
                    onClick={() => setRetry((n) => n + 1)}
                  >
                    Reconnect
                  </button>
                </>
              ) : (
                <>
                  <div
                    className={"write-row" + (capturing ? " capturing" : "")}
                  >
                    {!capturing && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (draft.trim()) void submit();
                        }}
                      >
                        <textarea
                          aria-label="Your reply"
                          disabled={blocked}
                          rows={1}
                          placeholder="Tap the mic, or type"
                          maxLength={500}
                          value={draft}
                          onChange={(e) => {
                            setDraft(e.target.value);
                            setAudio(undefined);
                          }}
                          onKeyDown={(e) => {
                            if (
                              e.key === "Enter" &&
                              !e.shiftKey &&
                              !e.nativeEvent.isComposing
                            ) {
                              e.preventDefault();
                              if (draft.trim()) void submit();
                            }
                          }}
                        />
                        {!!draft.trim() && (
                          <button
                            className="send"
                            type="submit"
                            disabled={blocked}
                            aria-label="Send"
                          >
                            <Send size={21} />
                          </button>
                        )}
                      </form>
                    )}
                    {!draft.trim() && (
                      <VoiceChatRecorder
                        hint=""
                        disabled={!!busy || practising}
                        onStart={() => {
                          quiet();
                          capture(true);
                          setError("");
                          if (!d.sound) update({ sound: true });
                        }}
                        onEnd={() => capture(false)}
                        onAudio={transcribe}
                      />
                    )}
                  </div>
                  {!capturing && !practising && !busy && history.length > 0 && (
                    <div className="other-actions">
                      {!person && history.length > 0 && (
                        <button onClick={() => void submit(prompts.change)}>
                          <CarFront size={20} />
                          {prompts.change}
                        </button>
                      )}
                      {history.length > 0 && (
                        <button
                          onClick={() => {
                            quiet();
                            setError("");
                            setNotice("");
                            finish(true);
                          }}
                        >
                          <Flag size={20} />
                          {t("Finish|முடி|समाप्त|പൂർത്തിയാക്കൂ")}
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
