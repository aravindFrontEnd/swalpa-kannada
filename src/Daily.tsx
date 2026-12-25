import { useState, useEffect } from "react";
import { ArrowRight, Check, Volume2, Sun, Share2 } from "lucide-react";
import {
  deck,
  shareIndex,
  dailyPlan,
  restoreDaily,
  dailyKey,
  type DailyState,
} from "./dailyDeck";
import { useApp, Voice, say, stop, labels } from "./core";
import { record, type Skill } from "./learning";
import { Reading } from "./reading";
import { PictureAsset } from "./Picture";

import examples from "./presets.json";
import "./daily.css";

export function exampleFor(word: string) {
  return (examples as Record<string, string[]>)[word];
}
export function Example({ word }: { word: string }) {
  const row = exampleFor(word),
    { t, go, page } = useApp();
  const [open, toggle] = useState(false);
  if (!row) return null;
  const id = deck.findIndex((c) => c.row[0] === word);
  return (
    <details
      className="use-word"
      onToggle={(e) => toggle(e.currentTarget.open)}
    >
      <summary>{t("In a sentence|ஒரு வாக்கியத்தில்|वाक्य में|ഒരു വാക്യത്തിൽ")}</summary>
      {open && (
        <>
          <div className="spoken-example">
            <b lang="kn">{row[0]}</b>
            <Voice s={row[0]} />
          </div>
          <Reading row={row} meaning />
          {id >= 0 && page !== "word" && page !== "wordPractice" && (
            <button
              className="mini-practice"
              onClick={() => go("wordPractice", id)}
            >
              {t(labels.practice)} <ArrowRight size={18} />
            </button>
          )}
        </>
      )}
    </details>
  );
}
export function DailyCard() {
  const { t, go, today, daily } = useApp();
  const { card } = dailyPlan(today),
    done = daily.events.includes("daily-word");
  const state = restoreDaily(today);
  return (
    <article className="pick lavender daily-card">
      <button
        className="cover"
        aria-label={t(labels.word)}
        onClick={() => go("word")}
      />
      <small>
        <Sun size={18} />
        {t(labels.word)}
      </small>
      <PictureAsset src={card.art} />
      <h3 lang="kn">{card.row[0]}</h3>
      <div>
        <Reading row={card.row} meaning />
      </div>
      <footer>
        <Voice s={card.row[0]} />
        <span>
          {done ? (
            <>
              <Check size={17} />
              {t("Done|முடிந்தது|पूरा हुआ|പൂർത്തിയായി")}
            </>
          ) : (
            <>
              {state.step || state.attempts.length
                ? t("Continue|தொடரவும்|जारी रखें|തുടരുക")
                : t("Try 3 activities|3 பயிற்சிகள்|3 अभ्यास|3 പരിശീലനങ്ങൾ")}{" "}
              <ArrowRight size={17} />
            </>
          )}
        </span>
      </footer>
    </article>
  );
}

export function DailyLesson() {
  const { today, index, page } = useApp();
  return (
    <Round
      key={today}
      today={today}
      selected={page === "wordPractice" ? index : undefined}
    />
  );
}
function Round({ today, selected }: { today: number; selected?: number }) {
  const practice = selected !== undefined;
  const { d, t, tr, update, win, daily, go, back } = useApp();
  const { card, tasks, choices } = dailyPlan(today, selected);
  const row = card.row,
    word = row[0],
    sentence = exampleFor(word);
  const [state, setState] = useState<DailyState>(() =>
    practice
      ? { day: today, step: 0, attempts: [], solved: false }
      : restoreDaily(today),
  );
  const [wrong, setWrong] = useState(""),
    [typed, setTyped] = useState("");
  const [heard, markHeard] = useState(false),
    [silent, readInstead] = useState(false);
  const { step, attempts, solved } = state;
  const done = daily.events.includes("daily-word");
  const task = silent ? "meaning" : tasks[step];
  const [storageError, warn] = useState(false);
  function save(s: DailyState) {
    setState(s);
    if (practice) return;
    try {
      localStorage.setItem(dailyKey, JSON.stringify(s));
    } catch {
      warn(true);
    }
  }
  useEffect(() => {
    window.scrollTo(0, 0);
    return stop;
  }, [step]);
  const listen = () => {
    if (!d.sound) update({ sound: true });
    say(word, 1, () => markHeard(true));
  };
  function answer(value: string) {
    if (solved) return;
    const clean = (s: string) =>
      s.trim().normalize().toLowerCase().replace(/[\s-]/g, "");
    const roman = (s: string) =>
      clean(s)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
    const ok =
      clean(value) === clean(word) ||
      (task === "recall" && roman(value) === roman(row[1]));
    const first = attempts[step] === undefined;
    const scores = attempts.slice();
    if (first) {
      scores[step] = ok;
      const skill: Skill =
        task === "recall"
          ? "recall"
          : task === "listen"
            ? "listening"
            : task === "picture"
              ? "recognition"
              : "reading";
      if (practice || !done) record(word, skill, ok);
    }
    setWrong(ok ? "" : value || "?");
    save({ ...state, attempts: scores, solved: ok });
    if (!practice && ok && step === 2 && !done) win("daily-word", 15);
  }
  function next() {
    stop();
    setTyped("");
    setWrong("");
    markHeard(false);
    readInstead(false);
    save({ ...state, step: step + 1, solved: false });
  }
  if (step === 3)
    return (
      <section className="paper daily-lesson">
        <PictureAsset src={card.art} size={132} />
        <h2>
          {practice
            ? t(
                "Practice complete|பயிற்சி முடிந்தது|अभ्यास पूरा हुआ|പരിശീലനം പൂർത്തിയായി",
              )
            : t(
                "Today’s word complete|இன்றைய சொல் முடிந்தது|आज का शब्द पूरा हुआ|ഇന്നത്തെ വാക്ക് പൂർത്തിയായി",
              )}
        </h2>
        <h3 lang="kn">
          {word} <Voice s={word} />
        </h3>
        <Reading row={row} meaning />
        <p>
          {t("First try|முதல் முயற்சி|पहली कोशिश|ആദ്യ ശ്രമം")} ·{" "}
          {attempts.filter(Boolean).length}/3
        </p>
        <Example word={word} />
        <button
          className="cta"
          onClick={() => (practice ? back() : go("home"))}
        >
          {practice ? t("Back|திரும்பு|वापस|തിരികെ") : t(labels.home)}{" "}
          <ArrowRight />
        </button>
        <button
          className="choice"
          onClick={() =>
            save({ day: today, step: 0, attempts: [], solved: false })
          }
        >
          {t("Practise again|மீண்டும் பயிற்சி|फिर अभ्यास करें|വീണ്ടും പരിശീലിക്കുക")}
        </button>
        <button
          className="choice"
          onClick={() => go("share", shareIndex(word))}
        >
          <Share2 size={18} /> {t(labels.share)}
        </button>
      </section>
    );
  const prompt = {
    picture: "Choose the picture|படத்தைத் தேர்வுசெய்|चित्र चुनें|ചിത്രം തിരഞ്ഞെടുക്കുക",
    sentence:
      "Complete the sentence|வாக்கியத்தை நிரப்பவும்|वाक्य पूरा करें|വാക്യം പൂർത്തിയാക്കൂ",
    listen:
      "Which word did you hear?|எந்தச் சொல்லைக் கேட்டீர்கள்?|कौन सा शब्द सुना?|ഏത് വാക്കാണ് കേട്ടത്?",
    meaning: "What does it mean?|இதன் பொருள் என்ன?|इसका अर्थ क्या है?|അർത്ഥം എന്താണ്?",
    recall:
      "Name the picture|படத்தின் பெயர் என்ன?|चित्र का नाम लिखें|ചിത്രത്തിന്റെ പേര് എഴുതൂ",
  }[task];
  return (
    <section className="paper daily-lesson">
      <div className="daily-progress">
        <progress max={3} value={step + Number(solved)} />
        <span>{step + 1} / 3</span>
      </div>
      <h3>{t(prompt)}</h3>
      {storageError && (
        <p role="alert">Progress could not be saved on this device.</p>
      )}
      {solved ? (
        <div role="status">
          <PictureAsset src={card.art} size={120} />
          <h2 lang="kn">
            {word}{" "}
            <button
              className="round"
              onClick={listen}
              aria-label={t("Listen|கேள்|सुनें|കേൾക്കൂ")}
            >
              <Volume2 />
            </button>
          </h2>
          <Reading row={row} meaning />
          {task === "sentence" && (
            <div className="daily-line">
              <b lang="kn">{sentence[0]}</b>
              <Reading row={sentence} meaning />
            </div>
          )}
          <button className="cta" onClick={next}>
            <Check />
            {step === 2
              ? t("Finish|முடி|समाप्त|പൂർത്തിയാക്കൂ")
              : t("Next|அடுத்து|आगे|അടുത്തത്")}{" "}
            <ArrowRight />
          </button>
        </div>
      ) : (
        <>
          {(task === "picture" || task === "meaning") && (
            <h2 lang="kn">
              {word}{" "}
              <button
                className="round"
                onClick={listen}
                aria-label={t("Listen|கேள்|सुनें|കേൾക്കൂ")}
              >
                <Volume2 />
              </button>
            </h2>
          )}
          {task === "sentence" && (
            <div className="daily-line">
              <PictureAsset src={card.art} size={88} />
              <h2 lang="kn">{sentence[0].replace(word, "_____")}</h2>
              <p>{tr(sentence)}</p>
            </div>
          )}
          {task === "listen" && (
            <>
              <button className="cta" onClick={listen}>
                <Volume2 />
                {t("Listen|கேள்|सुनें|കേൾക്കൂ")}
              </button>
              <button
                className="read-instead"
                onClick={() => {
                  stop();
                  readInstead(true);
                }}
              >
                {t("Read instead|படிக்கவும்|पढ़कर करें|വായിക്കുക")}
              </button>
            </>
          )}
          {task === "recall" ? (
            <>
              <PictureAsset src={card.art} size={138} />
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  answer(typed);
                }}
              >
                <input
                  aria-label="Kannada or Roman spelling"
                  autoComplete="off"
                  value={typed}
                  placeholder={t(
                    "Kannada or Roman spelling|கன்னடம் அல்லது ஆங்கில எழுத்துகள்|कन्नड़ या रोमन लिपि|കന്നഡ അല്ലെങ്കിൽ റോമൻ ലിപി",
                  )}
                  onChange={(e) => setTyped(e.target.value)}
                />
                <button className="cta" disabled={!typed.trim()}>
                  {t("Check|சரிபார்|जाँचें|പരിശോധിക്കൂ")}
                </button>
                <button
                  type="button"
                  className="read-instead"
                  onClick={() => answer("")}
                >
                  {t("Hint|உதவி|संकेत|സൂചന")}
                </button>
              </form>
            </>
          ) : (
            <div className={"daily-options " + task}>
              {choices(step).map((c) => (
                <button
                  className={"choice " + (wrong === c.row[0] ? "bad" : "")}
                  disabled={task === "listen" && !heard}
                  key={c.art}
                  onClick={() => answer(c.row[0])}
                  aria-label={task === "picture" ? tr(c.row) : undefined}
                >
                  {task === "picture" ? (
                    <PictureAsset src={c.art} size={112} />
                  ) : task === "meaning" ? (
                    tr(c.row)
                  ) : (
                    c.row[0]
                  )}
                </button>
              ))}
            </div>
          )}
          <div role="status" className="daily-feedback">
            {wrong && (
              <>
                {t("Try again|மீண்டும் முயற்சி|फिर कोशिश करें|വീണ്ടും ശ്രമിക്കൂ")} ·{" "}
                {task === "recall" ? row[1] + " · " + word : tr(row)}
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}
