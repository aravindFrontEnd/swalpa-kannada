import { character } from "./arcade/characters";
import { Example } from "./Daily";
import { useState } from "react";
import {
  ArrowRight,
  MessageCircle,
  RotateCcw,
  Search,
  BookOpen,
  BriefcaseBusiness,
} from "lucide-react";
import {
  suggest,
  rewards,
  book,
  dueFirst,
  reviewId,
  record,
  scenarios,
  vocabulary,
  consonants,
  families,
  joins,
  digits,
  extraLetters,
} from "./learning";
import { mix, say, stop, useApp, Voice, worlds, labels } from "./core";
import { alphabet } from "./content";
import { topics } from "./topics";
import { PictureAsset } from "./Picture";
import { Reading } from "./reading";
import { nearest, rgb } from "./colours";
import "./path.css";
const artwork = new Map(
  topics.flatMap((t) => t.cards.map((c) => [c.row[0], c.art] as const)),
);
export function StudyTools() {
  const { go, t, page } = useApp();
  const [size, setSize] = useState(
    localStorage.getItem("swalpa-large") === "true",
  );
  const saved = book();
  const due = vocabulary.filter(
    ([key]) => saved[key]?.due <= Date.now(),
  ).length;
  return (
    <div className="study-tools">
      {page === "practice" && (
        <button onClick={() => go("search")}>
          <Search size={18} />
          {t(labels.search)}
        </button>
      )}
      <button
        aria-pressed={size}
        onClick={() => {
          localStorage.setItem("swalpa-large", String(!size));
          document.documentElement.classList.toggle("large-print", !size);
          setSize(!size);
        }}
      >
        Aa · {t("Large print|பெரிய எழுத்து|बड़े अक्षर|വലിയ അക്ഷരങ്ങൾ")}
      </button>
      {due > 0 && (
        <button onClick={() => go("session", reviewId)}>
          <RotateCcw size={18} />
          {t("Review|மீள்பயிற்சி|दोहराएँ|ആവർത്തിക്കുക")} · {due}
        </button>
      )}
    </div>
  );
}
export function Scenarios() {
  const { go, t } = useApp();
  return (
    <section className="scenarios">
      <h2>
        {t("Choose a scenario|சூழலைத் தேர்வு செய்|स्थिति चुनें|സാഹചര്യം തിരഞ്ഞെടുക്കൂ")}
      </h2>
      <div className="scenario-grid">
        {scenarios.map(({ id, art, goal }) => (
          <article className="scenario" aria-label={t(worlds[id])} key={id}>
            <div className="scenario-intro">
              <span className="scenario-art">
                {!art ? (
                  <BriefcaseBusiness size={52} strokeWidth={1.8} />
                ) : (
                  <PictureAsset src={art} size={83} />
                )}
              </span>
              <div>
                <h3>{t(worlds[id])}</h3>
                <p>{t(goal)}</p>
              </div>
            </div>
            <div className="scenario-actions">
              <button className="start-talk" onClick={() => go("arcade", id)}>
                <MessageCircle size={19} />
                {id === 0
                  ? t("Talk to Ravi|ரவியுடன் பேசு|रवि से बात करें|രവിയോട് സംസാരിക്കൂ")
                  : t(character(id)!.action)}
              </button>
              <button className="learn-words" onClick={() => go("session", id)}>
                <BookOpen size={19} />
                {t("Practise words|சொல் பயிற்சி|शब्द अभ्यास|വാക്ക് പരിശീലനം")}
              </button>
            </div>
            {id !== 0 && (
              <button className="guided-auto" onClick={() => go("talk", id)}>
                {t("Guided chat|வழிகாட்டிய உரையாடல்|संवाद अभ्यास|സംഭാഷണ പരിശീലനം")}{" "}
                <ArrowRight size={16} />
              </button>
            )}
            {id === 0 && (
              <button className="guided-auto" onClick={() => go("talk", 0)}>
                {t(
                  "Guided auto ride|வழிகாட்டியுடன் ஆட்டோ பயணம்|निर्देशित ऑटो यात्रा|സഹായത്തോടെയുള്ള ഓട്ടോ യാത്ര",
                )}{" "}
                <ArrowRight size={16} />
              </button>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
function meaning(row: string[], lang: number) {
  return row[lang + 2] || row[1];
}
export function Session() {
  const { index: i, go, back, t } = useApp();
  const [round, restart] = useState(0);
  const scenario = scenarios.find((s) => s.id === i);
  const all = scenario?.rows ?? vocabulary;
  const draw = () => {
    const saved = book();
    return dueFirst(mix(all), saved)
      .filter(([word]) => i !== reviewId || saved[word]?.due <= Date.now())
      .slice(0, 5);
  };
  const [rows, setRows] = useState(draw);
  const [pos, setPos] = useState(0);
  const list = round % 2 ? [...rows].reverse() : rows;
  if (pos >= rows.length)
    return (
      <section className="paper drill">
        <h3>
          {t("Round complete|பயிற்சி முடிந்தது|अभ्यास पूरा हुआ|പരിശീലനം പൂർത്തിയായി")}
        </h3>
        {scenario && (
          <button className="cta" onClick={() => go("arcade", i)}>
            {t(labels.talk)} · {t(worlds[i])} <ArrowRight />
          </button>
        )}
        <button
          className="choice"
          onClick={() => {
            restart(round + 1);
            setPos(0);
          }}
        >
          {t("Practise again|மீண்டும் பயிற்சி|फिर अभ्यास करें|വീണ്ടും പരിശീലിക്കുക")}
        </button>
        {scenario && (
          <button
            className="choice"
            onClick={() => {
              setRows(draw());
              restart(round + 1);
              setPos(0);
            }}
          >
            {t("New set|புதிய தொகுப்பு|नया सेट|പുതിയ കൂട്ടം")}
          </button>
        )}
        <button className="choice" onClick={back}>
          {scenario ? t(labels.explore) : t("Back|திரும்பு|वापस|തിരികെ")}
        </button>
      </section>
    );
  return (
    <Drill
      key={round + "-" + pos}
      row={list[pos]}
      all={all}
      label={scenario ? t(worlds[i]) : "Review"}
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
  label,
  next,
  step,
}: {
  row: string[];
  all: string[][];
  label: string;
  next: () => void;
  step: string;
}) {
  const { d, update } = useApp();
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
  >(() => suggest(book()[row[0]], rewards(row[0]), d.sound));
  const [heard, listen] = useState(false);
  const letters = row.length === 2;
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
  const art = artwork.get(row[0]);
  return (
    <section className="paper drill">
      <p>
        {label} · {step}
      </p>
      {result === undefined && (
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
            say(row[0], 1, () => listen(true));
          }}
        >
          Listen
        </button>
      ) : mode === "reading" ? (
        <h2 lang="kn">{row[0]}</h2>
      ) : (
        <>
          {art?.startsWith("/") && <PictureAsset src={art} size={120} />}
          {art?.startsWith("#") && (
            <span className="swatch" style={{ background: art }} />
          )}
          <h3>
            {letters && mode === "recall" ? row[0] : meaning(row, d.lang)}
          </h3>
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
              placeholder={
                letters ? "Type the sound" : "Kannada or Roman spelling"
              }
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
            {row[1]} {letters ? "" : "· " + meaning(row, d.lang)}
          </p>
          <button className="cta" onClick={next}>
            Next <ArrowRight />
          </button>
        </div>
      )}
    </section>
  );
}
export function FindWord() {
  const [query, setQuery] = useState("");
  const rows = vocabulary.filter(
    (r) =>
      !query ||
      r.some((cell) =>
        cell
          .replaceAll("-", "")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      ),
  );
  const [limit, more] = useState(20);
  return (
    <div className="find-word">
      <input
        value={query}
        aria-label="Search vocabulary"
        placeholder="Kannada, English, Tamil…"
        onChange={(e) => {
          setQuery(e.target.value);
          more(20);
        }}
      />
      <p>{rows.length} results</p>
      {rows.slice(0, limit).map((r) => {
        const art = artwork.get(r[0]);
        return (
          <div className="station" key={r[0]}>
            {art?.startsWith("/") ? (
              <PictureAsset src={art} size={60} />
            ) : art?.startsWith("#") ? (
              <span
                style={{
                  background: art,
                  width: 50,
                  height: 50,
                  borderRadius: 20,
                }}
              />
            ) : null}
            <span>
              <b>{r[0]}</b>
              {r.length > 2 ? <Reading row={r} meaning /> : r[1]}
              <Example word={r[0]} />
            </span>
            <Voice s={r[0]} />
          </div>
        );
      })}
      {limit < rows.length && (
        <button className="cta" onClick={() => more(limit + 20)}>
          Show more
        </button>
      )}
    </div>
  );
}
export function LetterLab() {
  const { go } = useApp();
  const [base, setBase] = useState(0),
    [kind, setKind] = useState(0);
  const rows = [families[base], joins[base], digits][kind];
  return (
    <details className="letter-lab">
      <summary>Build letters & numbers</summary>
      <div className="skill-switch">
        {["Vowel signs", "Joined letters", "Numerals"].map((k, i) => (
          <button key={k} onClick={() => setKind(i)} aria-pressed={kind === i}>
            {k}
          </button>
        ))}
      </div>
      {kind !== 2 && (
        <label>
          First consonant{" "}
          <select value={base} onChange={(e) => setBase(+e.target.value)}>
            {consonants.map(([letter, roman], i) => (
              <option key={letter} value={i}>
                {letter} · {roman}
              </option>
            ))}
          </select>
        </label>
      )}
      <p>
        {kind === 0
          ? "ಗುಣಿತಾಕ್ಷರಗಳು"
          : kind === 1
            ? "ಒತ್ತಕ್ಷರಗಳು · Practice forms, including rare joins"
            : "ಕನ್ನಡ ಅಂಕಿಗಳು"}
      </p>
      <div className="letter-tiles">
        {rows.map((r) => (
          <button
            key={r[0]}
            onClick={() =>
              go("trace", alphabet.flat().length + extraLetters.indexOf(r))
            }
          >
            <b>{r[0]}</b>
            {r[1]}
          </button>
        ))}
      </div>
    </details>
  );
}
export function ColourExplorer() {
  const [hex, choose] = useState("#e83339");
  const hit = nearest(hex, topics[0].cards);
  return (
    <div className="palette">
      <label>
        Explore any colour
        <input
          aria-label="Choose colour"
          type="color"
          value={hex}
          onChange={(e) => choose(e.target.value)}
        />
      </label>
      <div>
        {hex.toUpperCase()} · RGB {rgb(hex).join(", ")}
      </div>
      <p>Closest shade</p>
      <strong lang="kn">{hit.row[0]}</strong> <Voice s={hit.row[0]} />
      <Reading row={hit.row} meaning />
    </div>
  );
}
