import { useState } from "react";
import { ArrowRight } from "lucide-react";
import {
  book,
  dueFirst,
  pictures,
  record,
  reviewId,
  reviewRows,
  rewards,
  savedPhrases,
  suggest,
} from "./learning";
import { mix, say, stop, useApp, Voice } from "./core";
import { meaning } from "./translations";
import { Lesson } from "./Lesson";
import { lines } from "./content";

/** A lesson before a chat, or a review of the sentences saved from one. */
export function Practice({ id }: { id: number }) {
  return id === reviewId ? <Review /> : <Lesson id={id} />;
}
function Review() {
  const { back } = useApp();
  const all = reviewRows();
  const [rows] = useState(() => {
    const saved = book();
    return dueFirst(mix(all), saved)
      .filter(([word]) => saved[word]?.due <= Date.now())
      .slice(0, 5);
  });
  return <Round rows={rows} all={all} label="Review" done={back} />;
}
/** Questions on words the learner has already met. */
export function Round({
  rows,
  all,
  label,
  quiz = false,
  done,
}: {
  rows: string[][];
  all: string[][];
  label: string;
  /** Always choose the Kannada for a picture and meaning. */
  quiz?: boolean;
  done: () => void;
}) {
  const { t } = useApp();
  const [round, restart] = useState(0);
  const [pos, setPos] = useState(0);
  const list = round % 2 ? [...rows].reverse() : rows;
  // A chat sentence among single words would give itself away.
  const phrases = savedPhrases();
  const phrase = phrases.some(([key]) => key === list[pos]?.[0]);
  if (pos >= rows.length)
    return (
      <section className="paper drill">
        <h3>
          {t("Round complete|பயிற்சி முடிந்தது|अभ्यास पूरा हुआ|പരിശീലനം പൂർത്തിയായി")}
        </h3>
        <button
          className="choice"
          onClick={() => {
            restart(round + 1);
            setPos(0);
          }}
        >
          {t("Practise again|மீண்டும் பயிற்சி|फिर अभ्यास करें|വീണ്ടും പരിശീലിക്കുക")}
        </button>
        <button className="choice" onClick={done}>
          {t("Back|திரும்பு|वापस|തിരികെ")}
        </button>
      </section>
    );
  return (
    <Drill
      key={round + "-" + pos}
      row={list[pos]}
      all={phrase ? [...phrases, ...lines] : all}
      phrase={phrase}
      quiz={quiz}
      label={label}
      step={pos + 1 + "/" + rows.length}
      next={() => {
        stop();
        setPos(pos + 1);
      }}
    />
  );
}
function Drill({
  row,
  all,
  phrase,
  quiz,
  label,
  next,
  step,
}: {
  row: string[];
  all: string[][];
  phrase: boolean;
  quiz: boolean;
  label: string;
  next: () => void;
  step: string;
}) {
  const { d, t, update } = useApp();
  const [options] = useState(() =>
    mix([
      row,
      ...mix(
        all.filter(
          (r) => r[0] !== row[0] && meaning(r, d.lang) !== meaning(row, d.lang),
        ),
      ).slice(0, 2),
    ]),
  );
  const [typed, setTyped] = useState(""),
    [result, setResult] = useState<boolean>();
  const [mode, setMode] = useState<
    "recall" | "recognition" | "listening" | "reading"
  >(() => {
    if (quiz) return "recognition";
    const mode = suggest(book()[row[0]], rewards(), d.sound);
    // Typing a whole sentence exactly is optional, never the default.
    return phrase && mode === "recall" ? "reading" : mode;
  });
  const [heard, listen] = useState(false);
  const answer = (v: string) => {
    if (result !== undefined) return;
    const clean = (s: string) =>
      s
        .trim()
        .normalize()
        .toLowerCase()
        .replace(/[\s.,!?-]/g, "");
    const ok =
      clean(v) === clean(row[0]) ||
      (mode === "recall" && clean(v) === clean(row[1]));
    record(row[0], mode, ok);
    setResult(ok);
  };
  const art = pictures[row[0]];
  return (
    <section className="paper drill">
      <p>
        {label} · {step}
      </p>
      {result === undefined && !quiz && (
        <div className="skill-switch">
          {(["recognition", "recall", "listening", "reading"] as const).map(
            (k, i) => (
              <button
                key={k}
                aria-pressed={mode === k}
                onClick={() => {
                  stop();
                  setMode(k);
                  setTyped("");
                }}
              >
                {["Choose", "Recall", "Listen", "Read"][i]}
              </button>
            ),
          )}
        </div>
      )}
      {mode === "listening" ? (
        <button
          className="cta"
          onClick={() => {
            if (!d.sound) update({ sound: true });
            void say(row[0], 1, () => listen(true));
          }}
        >
          Listen
        </button>
      ) : mode === "reading" ? (
        <h2 lang="kn">{row[0]}</h2>
      ) : (
        <>
          {result === undefined && mode === "recognition" && (
            <p>
              {t(
                "Which one is this in Kannada?|இது கன்னடத்தில் எது?|कन्नड़ में यह कौन सा है?|കന്നഡയിൽ ഇത് ഏതാണ്?",
              )}
            </p>
          )}
          {art && <img src={art} width={150} height={150} alt="" />}
          <h3>{meaning(row, d.lang)}</h3>
        </>
      )}
      {result === undefined ? (
        mode === "recall" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              answer(typed);
            }}
          >
            <input
              aria-label="Your answer"
              placeholder={"Kannada or Roman spelling"}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
            />
            <button className="cta" disabled={!typed.trim()}>
              Check
            </button>
            <button type="button" onClick={() => answer("")}>
              Show answer
            </button>
          </form>
        ) : (
          options.map((r) => (
            <button
              className="choice"
              disabled={mode === "listening" && !heard}
              key={r[0]}
              onClick={() => answer(r[0])}
            >
              {mode === "reading" ? meaning(r, d.lang) : r[0]}
            </button>
          ))
        )
      ) : (
        <div role="status">
          <p>{result ? "Correct" : "Review again"}</p>
          <h2>
            {row[0]} <Voice s={row[0]} />
          </h2>
          <p>
            {row[1]} · {meaning(row, d.lang)}
          </p>
          <button className="cta" onClick={next}>
            Next <ArrowRight />
          </button>
        </div>
      )}
    </section>
  );
}
