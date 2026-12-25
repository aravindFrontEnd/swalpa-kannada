import { VoiceSetup, useMyVoice, personalAudio } from "../PersonalVoice";
import { useEffect, useRef, useState } from "react";
import {
  Volume2,
  RotateCcw,
  Send,
  Keyboard,
  MessageCircle,
  X,
} from "lucide-react";
import { useApp, playClip, stop } from "../core";
import { VoiceChatRecorder } from "../VoiceChatRecorder";

import { request, SarvamAIProvider } from "../ai/SarvamAIProvider";
import type { VoiceLanguage } from "../ai/contracts";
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
  prompts,
  type Move,
  type Line,
} from "./ride";
import { spokenMatches, record } from "../learning";
import { character } from "./characters";
import { CharacterScene } from "./CharacterScene";
import { Street } from "./Street";
import "./arcade.css";
const sarvam = new SarvamAIProvider();
const voices = { kn: "Kannada", ta: "Tamil", en: "English" } as const;
export function Arcade({ scenario = 0 }: { scenario?: number }) {
  const person = character(scenario);
  const chatKey = person ? storageKey + "." + scenario : storageKey;
  const linked = useMyVoice();
  const { d, update } = useApp();
  const [live, setLive] = useState<boolean>(),
    [retry, setRetry] = useState(0),
    [loadingVoice, setLoadingVoice] = useState(""),
    [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [capturing, capture] = useState(false);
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
    sound = useRef(d.sound);
  sound.current = d.sound;
  const driver = person ?? drivers[ride.driver];
  const [typing, setTyping] = useState(false),
    [suggest, setSuggest] = useState(false);
  const [pending, setPending] = useState("");
  const thread = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const log = thread.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [history, pending, busy, typing, suggest, notice, error, capturing]);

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
    lang: VoiceLanguage = "kn",
    isDriver = false,
    recording = false,
    personal = false,
    partner = isDriver,
  ) {
    quiet();
    const id = epoch.current;
    setError("");
    if (!recording) setLoadingVoice(personal ? "My Kannada" : voices[lang]);
    if (!sound.current) {
      sound.current = true;
      update({ sound: true });
    }
    try {
      const url = recording
        ? text
        : personal
          ? await personalAudio(text)
          : person && partner
            ? (await sarvam.characterSpeech(text, lang, scenario)).audioUrl
            : (await sarvam.textToSpeech.synthesize(text, lang)).audioUrl;
      if (!alive.current || epoch.current !== id) return;
      if (!url) throw new Error("No speech was returned.");

      const clip = await playClip(url);
      if (clip && isDriver && epoch.current === id) {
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
  }
  useEffect(() => {
    if (!person || history.length || !sound.current) return;
    const timer = setTimeout(
      () => void play(person.greeting.kn, "kn", true),
      0,
    );
    return () => clearTimeout(timer);
  }, [scenario]);
  function reset() {
    quiet();
    clearRecordings();
    setChat(freshChat(ride.style));
    setTyping(false);
    setSuggest(false);
    setAudio(undefined);
    setDraft("");
    setError("");
    setNotice("");
  }
  async function transcribe(blob: Blob) {
    setBusy("Turning your voice into text…");
    setError("");
    try {
      const result = await sarvam.speechToText.transcribe({
        audio: blob,
        language: "auto",
      });
      if (!result.text.trim() || result.text.length > 500)
        throw new Error("Try a shorter sentence.");
      if (alive.current) {
        await submit(undefined, { text: result.text, blob });
      }
    } catch (e) {
      if (alive.current) setError((e as Error).message);
    } finally {
      if (alive.current) setBusy("");
    }
  }
  async function submit(
    choice?: string,
    spoken?: { text: string; blob: Blob },
  ) {
    if (!live || busy || (capturing && !spoken)) return;
    quiet();
    setError("");
    if (localStorage.getItem("swalpa-audio-enabled") === null) {
      sound.current = true;
      update({ sound: true });
    }
    const original = spoken?.text ?? choice ?? draft.trim();
    setBusy(
      (choice === prompts.change ? "Your next driver" : driver.name) +
        " is replying…",
    );
    setNotice("");

    setPending(original);
    setTyping(false);
    setSuggest(false);
    try {
      const {
        move,
        ride: next,
        unclear,
      } = await request<{ move: Move; ride: Ride; unclear: boolean }>(
        "arcade/interpret",
        {
          text: original,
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
        },
      );
      if (!alive.current) return;
      const blob = spoken?.blob ?? audio;
      const recording = !choice && blob ? URL.createObjectURL(blob) : undefined;
      if (recording) urls.current.push(recording);
      if (!unclear && !choice)
        for (const word of spokenMatches(original))
          record(word, "conversation", true);
      const name = person?.name ?? drivers[next.driver].name;
      setChat({
        ride: { ...next, style: ride.style },
        history: [
          ...history,
          {
            original,
            style: ride.style,
            move,
            driver: name,
            reply: next.reply,
            recording,
            unclear,
          },
        ],
      });
      setDraft("");
      setAudio(undefined);
      if (next.driver !== ride.driver) setNotice(name + " pulled over.");
      if (sound.current) void play(next.reply.kn, "kn", true);
    } catch (e) {
      if (alive.current && !choice) {
        setDraft(original);
        setAudio(spoken?.blob ?? audio);
        setTyping(true);
      }
      if (alive.current) setError((e as Error).message);
    } finally {
      if (alive.current) {
        setBusy("");
        setPending("");
      }
    }
  }
  const blocked = !!busy || capturing;
  const options = person?.suggestions ?? Object.values(prompts);
  function driverBubble(name: string, reply: Line, current: boolean) {
    return (
      <article className="driver-chat">
        {person ? (
          <CharacterScene
            scenario={scenario}
            portrait
            talking={current && talking}
          />
        ) : (
          <img src={name === "Ravi" ? "/ravi.png" : "/manju.png"} alt="" />
        )}
        <div className="arc-dialogue">
          <b>
            {name} · {person?.role ?? "Driver"}
          </b>
          <p className="kn-line" lang="kn">
            {reply.kn}
          </p>
          <p className="reading-line">{reply.roman}</p>
          <p>{reply.en}</p>
          {live && (
            <div className="arc-audio">
              {(Object.keys(voices) as VoiceLanguage[]).map((lang) => (
                <button
                  key={lang}
                  disabled={blocked || loadingVoice === voices[lang]}
                  onClick={() =>
                    void play(reply[lang], lang, current, false, false, true)
                  }
                >
                  <Volume2 size={18} />
                  {voices[lang]}
                </button>
              ))}
            </div>
          )}
        </div>
      </article>
    );
  }
  return (
    <div className="arcade">
      <div className="ride-intro">
        <div>
          <h2>{person ? "Talk to " + person.name : "Talk with a driver"}</h2>
          <label className="driver-style">
            {person ? "Tone" : "Driver"}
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
        </div>
        <button disabled={blocked} onClick={reset}>
          <RotateCcw size={19} /> New chat
        </button>
      </div>
      <div className="ride-layout">
        <aside className="trip">
          {person ? (
            <>
              <CharacterScene scenario={scenario} talking={talking} />
              <div>
                <h3>
                  {person.name} · {person.role}
                </h3>
                <p>{person.hint}</p>
              </div>
            </>
          ) : (
            <>
              <Street ride={ride} talking={talking} />
              <div>
                <h3>{ride.destination || "Bengaluru"}</h3>
                <p>
                  Ask about fares, routes or traffic. A little small talk is
                  welcome.
                </p>
                {ride.fare > 0 && (
                  <strong>
                    {ride.meter ? "Meter estimate" : "Fare"} ₹{ride.fare}
                  </strong>
                )}
              </div>
            </>
          )}{" "}
        </aside>
        <section
          className="chat-panel"
          aria-label={(person?.title ?? "Auto ride") + " chat"}
        >
          <div className="chat-bar">
            <strong>Chat with {driver.name}</strong>
            <span>
              {person?.title || ride.destination || "Auto ride"}
              {ride.fare > 0 && " · ₹" + ride.fare}
            </span>
          </div>
          <div
            className="chat-stream"
            ref={thread}
            role="log"
            aria-label="Conversation"
            tabIndex={0}
          >
            {driverBubble(
              person?.name ?? drivers[0].name,
              person?.greeting ??
                initial(history[0]?.style ?? ride.style).reply,
              !history.length,
            )}
            {history.map((turn, i) => (
              <div key={i}>
                <article className="my-chat">
                  <b>You</b>
                  <p>{turn.original}</p>
                  {turn.move.kannada && turn.original !== turn.move.kannada && (
                    <p className="kn-line" lang="kn">
                      {turn.move.kannada}
                    </p>
                  )}
                  {turn.move.roman && (
                    <p className="reading-line">{turn.move.roman}</p>
                  )}
                  <div className="arc-audio">
                    {turn.recording && (
                      <button
                        disabled={blocked}
                        onClick={() =>
                          void play(turn.recording!, "ta", false, true)
                        }
                      >
                        <Volume2 size={18} />
                        Original
                      </button>
                    )}
                    {turn.move.kannada && (
                      <button
                        disabled={blocked || loadingVoice === "Kannada"}
                        onClick={() => void play(turn.move.kannada)}
                      >
                        <Volume2 size={18} />
                        Kannada
                      </button>
                    )}
                    {turn.move.kannada &&
                      (linked ? (
                        <button
                          disabled={blocked || !!loadingVoice}
                          onClick={() =>
                            void play(
                              turn.move.kannada,
                              "kn",
                              false,
                              false,
                              true,
                            )
                          }
                        >
                          <Volume2 size={18} />
                          My Kannada
                        </button>
                      ) : (
                        <VoiceSetup disabled={blocked} onOpen={quiet} />
                      ))}
                  </div>
                </article>
                {driverBubble(
                  turn.driver,
                  turn.reply,
                  i === history.length - 1,
                )}
              </div>
            ))}
            {pending && (
              <article className="my-chat">
                <b>You</b>
                <p>{pending}</p>
              </article>
            )}
            {notice && <p className="chat-note">{notice}</p>}
            {busy && <p className="chat-note">{busy}</p>}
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
                <button className="cta" onClick={() => setRetry((n) => n + 1)}>
                  Reconnect
                </button>
              </>
            ) : (
              <>
                {typing ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (draft.trim()) void submit();
                    }}
                  >
                    <textarea
                      autoFocus
                      aria-label="Your reply"
                      rows={2}
                      placeholder="Type your message"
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
                    <button
                      className="cta"
                      type="submit"
                      disabled={blocked || !draft.trim()}
                    >
                      <Send size={19} />
                      Send
                    </button>
                  </form>
                ) : suggest ? (
                  <div className="moves">
                    {options.map((id) => (
                      <button
                        key={id}
                        onClick={() => void submit(id)}
                        disabled={blocked}
                      >
                        {id}
                      </button>
                    ))}
                  </div>
                ) : (
                  <VoiceChatRecorder
                    arcade
                    disabled={!!busy}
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
                {!capturing && !busy && (
                  <div className="other-actions">
                    {typing || suggest ? (
                      <button
                        onClick={() => {
                          setTyping(false);
                          setSuggest(false);
                          setDraft("");
                          setAudio(undefined);
                          setError("");
                        }}
                      >
                        <X size={20} />
                        Back to speaking
                      </button>
                    ) : (
                      <>
                        <button onClick={() => setTyping(true)}>
                          <Keyboard />
                          Type instead
                        </button>
                        <button onClick={() => setSuggest(true)}>
                          <MessageCircle size={21} />
                          Quick replies
                        </button>
                      </>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
