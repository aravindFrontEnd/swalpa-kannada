import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  BookOpen,
  Camera,
  Mic,
  Volume2,
  Star,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Headphones,
  RotateCcw,
  X,
  Gamepad2,
  Check,
  Pause,
  CassetteTape,
  Trophy,
} from "lucide-react";
import { useApp, labels, playClip, stop, worlds, mix } from "./core";
import { book, reviewId, reviewRows, record } from "./learning";
import { character } from "./arcade/characters";
import { VoiceSetup } from "./PersonalVoice";
import { useSynced } from "./sync";
import { scenes, progressKey, readStars, wordKey, tracks } from "./worlds";
import { meaning as translate, menuTongues } from "./translations";
import recordings from "./recordings.json";

const palette = [
  ["#c74927", "#fff6d5", 1],
  ["#5061a5", "#fff6e3", -1],
  ["#ffba48", "#322511", 1.8],
  ["#187581", "#fffadc", 0],
  ["#ea8e89", "#391b26", -1.5],
  ["#f2dfb6", "#323629", 1],
] as const;
const num = (i: number) => String(i + 1).padStart(2, "0");
const name = (id: number) => character(id)?.name ?? "Ravi";
const talk = (id: number) =>
  character(id)?.action ??
  "Talk to Ravi|ரவியுடன் பேசு|रवि से बात करें|രവിയോട് സംസാരിക്കൂ";
const storage = "swalpa-play-tape";
function tile(i: number): CSSProperties {
  return {
    backgroundPosition: (i % 2) * 100 + "% " + Math.floor(i / 2) * 50 + "%",
  };
}
function Portrait({ i }: { i: number }) {
  const [x, y] = scenes[i].face;
  return (
    <span
      aria-hidden
      className="portrait"
      style={{
        backgroundPosition:
          ((i % 2) * 100 + x - 18.23) / 1.6354 +
          "% " +
          (Math.floor(i / 2) * 100 + y - 41) / 2.18 +
          "%",
      }}
    />
  );
}
function KannadaTitle() {
  return <h1 className="kannada-title" lang="kn">ಸ್ವಲ್ಪ ಕನ್ನಡ<i aria-hidden="true" /></h1>;
}

export function TapeLibrary() {
  const { d, t, go } = useApp();
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      scenes.findIndex((s) => String(s.id) === sessionStorage.getItem(storage)),
    ),
  );
  const [shelf, showShelf] = useState(false);
  const [stars, setStars] = useState(readStars);
  useSynced(() => setStars(readStars()));
  const passport = useRef<HTMLDialogElement>(null);
  const { id } = scenes[index];
  const saved = book();
  const due = reviewRows().filter(
    ([word]) => saved[word]?.due <= Date.now(),
  ).length;
  const total = (i: number) =>
    scenes[i].items.filter((x) => stars.has(wordKey(scenes[i].id, x.row[2])))
      .length;
  function earn(k: string) {
    if (stars.has(k)) return;
    const next = new Set(stars).add(k);
    setStars(next);
    try {
      localStorage.setItem(progressKey, JSON.stringify([...next]));
      window.dispatchEvent(new Event("swalpa-progress"));
    } catch {
      window.dispatchEvent(new Event("lesson-storage"));
    }
  }
  function choose(i: number) {
    const next = (i + scenes.length) % scenes.length;
    stop();
    setIndex(next);
    sessionStorage.setItem(storage, String(scenes[next].id));
    showShelf(false);
    passport.current?.close();
    if (matchMedia("(max-width:820px)").matches) window.scrollTo(0, 0);
  }
  function enter(at: number) {
    sessionStorage.setItem(storage, String(at));
    go("arcade", at);
  }
  return (
    <div
      className={"playroom" + (shelf ? " show-rack" : "")}
      data-lang={d.lang}
    >
      <aside className="collection">
        <div className="welcome">
          <img src="/pico.webp" alt="" />
          <div>
            <KannadaTitle />
            <strong className="tape-invite">
              {t("Pick a tape!|கேசட்டைத் தேர்வு செய்!|कैसेट चुनें!|കാസറ്റ് തിരഞ്ഞെടുക്കൂ!")}
            </strong>
            <p>
              {t(
                "Explore Bengaluru in Kannada.|கன்னடத்தில் பெங்களூரைச் சுற்றலாம்.|कन्नड़ में बेंगलुरु घूमें।|കന്നഡയിൽ ബെംഗളൂരു ചുറ്റാം.",
              )}
            </p>
          </div>
        </div>
        <div className="rack">
          {scenes.map((scene, i) => {
            const [paper, ink, shift] = palette[i];
            return (
              <div
                key={scene.id}
                className={"case" + (index === i ? " selected" : "")}
                style={
                  {
                    "--paper": paper,
                    "--letter": ink,
                    "--shift": shift + "%",
                    "--order": i,
                  } as CSSProperties
                }
              >
                <button
                  className="spine"
                  aria-label={t(worlds[scene.id]) + " · " + name(scene.id)}
                  aria-pressed={index === i}
                  onClick={() => choose(i)}
                >
                  <Portrait i={i} />
                  <span>{t(worlds[scene.id])}</span>
                  <small>{name(scene.id)}</small>
                  {total(i) === 3 && <Star size={16} fill="currentColor" />}
                </button>
                <button
                  className="jump"
                  title={t(talk(scene.id))}
                  aria-label={t(talk(scene.id))}
                  onClick={() => enter(scene.id)}
                >
                  <Mic size={17} />
                </button>
              </div>
            );
          })}
        </div>
      </aside>
      <section className="player">
        <div className="phone-title">
          <img src="/pico.webp" alt="" />
          <KannadaTitle />
        </div>
        <div className="load-bar">
          <button aria-label="Previous tape" onClick={() => choose(index - 1)}>
            <ChevronLeft />
          </button>
          <div aria-live="polite">
            <small>
              {t("Tape|கேசட்|कैसेट|കാസറ്റ്")} {num(index)} / 06
            </small>
            <h2>
              {t(worlds[id])} <span>· {name(id)}</span>
            </h2>
          </div>
          <button aria-label="Next tape" onClick={() => choose(index + 1)}>
            <ChevronRight />
          </button>
        </div>
        <World
          key={id}
          index={index}
          earn={earn}
          stars={stars}
          enter={() => enter(id)}
          next={() => choose(index + 1)}
        />
      </section>
      <div className="shelf-footer">
        <button
          className="all-tapes"
          onClick={() => {
            stop();
            showShelf(!shelf);
          }}
        >
          <CassetteTape size={18} />
          {shelf
            ? t("Back|திரும்பு|वापस|തിരികെ")
            : t("All tapes|கேசட்டுகள்|कैसेट|കാസറ്റുകൾ")}
        </button>
        <button
          className="award"
          onClick={() => {
            stop();
            passport.current?.showModal();
          }}
        >
          <Star size={19} fill="#ffc746" /> {stars.size} / {tracks.length}{" "}
          <span>{t("stars|நட்சத்திரங்கள்|सितारे|നക്ഷത്രങ്ങൾ")}</span>
        </button>
        <button onClick={() => go("snap")}>
          <Camera size={18} />
          {t(labels.snap)}
        </button>
        <button onClick={() => go("board")}>
          <Trophy size={18} />
          {t(labels.board)}
        </button>
        <VoiceSetup />
        {due > 0 && (
          <button onClick={() => go("session", reviewId)}>
            <RotateCcw size={17} />
            {t("Review|மீள்பயிற்சி|दोहराएँ|ആവർത്തിക്കുക")} · {due}
          </button>
        )}
      </div>
      <dialog className="passport" ref={passport} aria-labelledby="album-title">
        <button
          className="close"
          aria-label="Close"
          onClick={() => passport.current?.close()}
        >
          <X />
        </button>
        <img src="/pico.webp" alt="" />
        <h2 id="album-title">
          {stars.size === tracks.length
            ? t(
                "You found them all!|அனைத்தையும் கண்டுபிடித்தாய்!|सब मिल गए!|എല്ലാം കണ്ടെത്തി!",
              )
            : t("My star book|என் நட்சத்திரங்கள்|मेरे सितारे|എന്റെ നക്ഷത്രങ്ങൾ")}
        </h2>
        <p>
          {stars.size} / {tracks.length} ·{" "}
          {stars.size === tracks.length
            ? t("Kannada explorer|கன்னட ஆய்வாளர்|कन्नड़ खोजी|കന്നഡ പര്യവേക്ഷകൻ")
            : t(
                "Find words to earn stars|சொற்களைக் கண்டுபிடித்து நட்சத்திரங்களைப் பெறு|शब्द ढूँढकर सितारे पाओ|വാക്കുകൾ കണ്ടെത്തി നക്ഷത്രങ്ങൾ നേടൂ",
              )}
        </p>
        {scenes.map((s, i) => (
          <button key={i} className="stamp" onClick={() => choose(i)}>
            <Portrait i={i} />
            {t(worlds[s.id])}
            <span>
              {[0, 1, 2].map((n) => (
                <Star
                  key={n}
                  size={20}
                  fill={n < total(i) ? "#ffc641" : "none"}
                />
              ))}
            </span>
            <ChevronRight size={18} />
          </button>
        ))}
      </dialog>
    </div>
  );
}

type Props = {
  index: number;
  earn: (key: string) => void;
  stars: Set<string>;
  enter: () => void;
  next: () => void;
};
function World({ index, earn, stars, enter, next }: Props) {
  const { d, t, go, update } = useApp();
  const { id, items } = scenes[index];
  const [picked, pick] = useState(-1);
  const [order, setOrder] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const [hint, setHint] = useState(false);
  const [playing, spin] = useState("");
  const [failed, fail] = useState(false);
  const [greeted, greet] = useState(false);
  const playback = useRef(0);
  const game = order.length > 0,
    finished = game && step >= order.length;
  const target = order[step];
  const answered = game && !finished && picked === target;
  const missed = game && !finished && picked !== -1 && !answered;
  const current = items[game ? target : picked];
  const keyFor = (i: number) => wordKey(id, items[i].row[2]);
  const meaning = (i: number) => translate(items[i].row, d.lang);
  const hello = character(id);
  const greeting = hello
    ? "/" + hello.speaker + "-welcome.mp3"
    : recordings["ನಮಸ್ಕಾರ"];
  function silence() {
    playback.current++;
    spin("");
    stop();
  }
  useEffect(
    () => () => {
      playback.current++;
      stop();
    },
    [],
  );
  async function hear(url: string, explicit = false) {
    silence();
    greet(url === greeting);
    fail(false);
    if (!d.sound && !explicit) return;
    if (!d.sound) update({ sound: true });
    const token = playback.current;
    try {
      const audio = await playClip(url);
      if (!audio || token !== playback.current) {
        audio?.pause();
        return;
      }
      spin(url);
      audio.onpause = audio.onended = () => {
        if (token === playback.current) spin("");
      };
    } catch {
      if (token === playback.current) {
        fail(true);
        spin("");
      }
    }
  }
  function start() {
    const queue = mix([0, 1, 2]).sort(
      (a, b) => Number(stars.has(keyFor(a))) - Number(stars.has(keyFor(b))),
    );
    setOrder(queue);
    setStep(0);
    pick(-1);
    setHint(false);
    void hear(items[queue[0]].clip);
  }
  function find(i: number) {
    if (answered || finished) return;
    if (game) {
      if (picked === -1 && !hint)
        record(
          items[target].row[0],
          d.sound ? "listening" : "reading",
          i === target,
        );
      if (i === target) earn(keyFor(i));
    }
    pick(i);
    void hear(game && i !== target ? items[target].clip : items[i].clip);
  }
  function advance() {
    const n = step + 1;
    setStep(n);
    pick(-1);
    setHint(false);
    if (n < order.length) void hear(items[order[n]].clip);
    else silence();
  }
  function explore() {
    silence();
    setOrder([]);
    pick(-1);
    setHint(false);
    fail(false);
  }
  return (
    <div
      className={
        "toy" + (playing ? " spinning" : "") + (answered ? " solved" : "")
      }
    >
      <div className="cartridge">
        <div
          className="art"
          style={tile(index)}
          role="group"
          aria-label={t(worlds[id])}
        >
          {!game && (
            <button
              className="say-hello"
              style={{
                left: scenes[index].face[0] + "%",
                top: scenes[index].face[1] + "%",
              }}
              aria-label={"Hear " + name(id)}
              onClick={() => hear(greeting, true)}
            />
          )}
          {items.map(({ x, y, w, h }, i) => (
            <button
              key={i}
              className={
                "spot" +
                (i === picked ? " picked" : "") +
                (hint && i === target ? " hint" : "")
              }
              style={{
                left: x + "%",
                top: y + "%",
                width: w + "%",
                height: h + "%",
              }}
              onClick={() => find(i)}
              disabled={answered || finished}
              aria-label={meaning(i)}
            >
              <i>
                {missed && picked === i ? (
                  <X />
                ) : answered && i === target ? (
                  <Check />
                ) : (
                  <Star fill="currentColor" />
                )}
              </i>
            </button>
          ))}
          {finished && (
            <div className="celebration" role="status">
              {Array.from({ length: 22 }, (_, n) => (
                <i
                  aria-hidden
                  key={n}
                  style={{
                    left: ((n * 37) % 100) + "%",
                    background: ["#ffbe39", "#5ee5c8", "#fe887b", "#fff5cb"][
                      n % 4
                    ],
                    animationDelay: ((n * 3) % 11) * 68 + "ms",
                  }}
                />
              ))}
              <img src="/pico.webp" alt="" />
              <div>
                <div className="gold">★★★</div>
                <strong>
                  {t("Tape complete!|முடித்துவிட்டாய்!|पूरा हुआ!|പൂർത്തിയായി!")}
                </strong>
              </div>
            </div>
          )}
        </div>
        <div className="reels">
          <div className="spool" />
          <div className="reader" aria-live="polite">
            {finished ? (
              <b>
                {t("Three words found!|மூன்று சொற்கள்!|तीन शब्द मिले!|മൂന്ന് വാക്കുകൾ!")}
              </b>
            ) : greeted && !game ? (
              <button
                className="repeat hello"
                aria-label="Replay greeting"
                onClick={() => hear(greeting, true)}
              >
                <span lang="kn">{hello?.greeting.kn ?? "ನಮಸ್ಕಾರ!"}</span>
                <small>
                  {hello?.greeting[menuTongues[d.lang]] ?? t("Hello!|வணக்கம்!|नमस्ते!|നമസ്കാരം!")}
                </small>
              </button>
            ) : current ? (
              <button
                className="repeat"
                onClick={() => hear(current.clip, true)}
                aria-label="Hear the word"
              >
                <span lang="kn">
                  {current.row[0]} <Volume2 size={17} />
                </span>
                <small>
                  {current.row[1]}
                  {!game || answered || hint
                    ? " · " + meaning(game ? target : picked)
                    : ""}
                </small>
              </button>
            ) : (
              <>
                <b>
                  {t("Tap a star!|நட்சத்திரத்தைத் தொடு!|सितारा छुओ!|നക്ഷത്രം തൊടൂ!")}
                </b>
                <small>
                  {t(
                    "Learn a Kannada word|கன்னடச் சொல் கற்றுக்கொள்|कन्नड़ शब्द सीखें|കന്നഡ വാക്ക് പഠിക്കൂ",
                  )}
                </small>
              </>
            )}
          </div>
          <div className="spool" />
        </div>
        <div className="tape-base">
          <i />
          <i />
          <span>
            {items.map((_, i) => (
              <Star
                key={i}
                size={15}
                fill={stars.has(keyFor(i)) ? "#ffba26" : "none"}
              />
            ))}
          </span>
          <i />
          <i />
        </div>
      </div>
      {failed && (
        <p role="alert">Audio unavailable. Tap the word to try again.</p>
      )}
      {game && !finished ? (
        <div className="challenge">
          <div role="status">
            {answered ? (
              <strong>{t("You got it!|சரிதான்!|सही!|ശരി!")}</strong>
            ) : missed ? (
              <span>
                {meaning(picked)} ·{" "}
                {t("Try again|மீண்டும் முயற்சி செய்|फिर कोशिश करो|വീണ്ടും ശ്രമിക്കൂ")}
              </span>
            ) : (
              <strong>
                {step + 1}/3 ·{" "}
                {t("Find the word|சொல்லைக் கண்டுபிடி|शब्द ढूँढो|വാക്ക് കണ്ടെത്തൂ")}
              </strong>
            )}
          </div>
          {answered ? (
            <button className="primary" onClick={advance}>
              {step === 2
                ? t("Finish|முடி|समाप्त|പൂർത്തിയാക്കൂ")
                : t("Next|அடுத்து|आगे|അടുത്തത്")}{" "}
              <ArrowRight size={18} />
            </button>
          ) : (
            <button
              onClick={() => {
                setHint(true);
                void hear(current.clip);
              }}
            >
              {t("Hint|உதவி|संकेत|സൂചന")}
            </button>
          )}
          <button aria-label="Exit game" onClick={explore}>
            <X size={19} />
          </button>
        </div>
      ) : (
        <div className="transport">
          <button
            onClick={
              finished
                ? explore
                : () =>
                    playing === greeting ? silence() : hear(greeting, true)
            }
          >
            {finished ? (
              <RotateCcw />
            ) : playing === greeting ? (
              <Pause />
            ) : (
              <Headphones />
            )}
            {finished ? t("Explore|பார்|देखें|കാണുക") : t("Listen|கேள்|सुनें|കേൾക്കൂ")}
          </button>
          <button data-quiet onClick={() => go("session", id)}>
            <BookOpen />
            {t("Words|சொற்கள்|शब्द|വാക്കുകൾ")}
          </button>
          <button onClick={start} className="primary">
            <Gamepad2 />
            {finished
              ? t("Play again|மீண்டும்|फिर खेलें|വീണ്ടും")
              : t("Play & find|தேடி விளையாடு|खोजो और खेलो|കളിക്കാം")}
          </button>
        </div>
      )}
      <div className="actions">
        <button
          className="talk"
          aria-label={t(talk(id)) + " · " + t(worlds[id])}
          onClick={enter}
        >
          <Mic size={21} />
          {t(talk(id))}
        </button>
        {finished && (
          <button
            className="next-world"
            aria-label="Continue to next tape"
            onClick={next}
          >
            {t("Next tape|அடுத்தது|अगला|അടുത്തത്")} <ArrowRight size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
