import {
  photos,
  pictureCount,
  pictureRound,
  roundArt,
} from "./picturePractice";
import { Example } from "./Daily";
import { PictureAsset } from "./Picture";
import { ColourExplorer } from "./Path";
import { record, book } from "./learning";
import { useState, useRef } from "react";
import { ArrowRight, ArrowLeft, X, Check, RotateCcw } from "lucide-react";
import { topics, type Card } from "./topics";
import { Bird, labels, mix, say, tone, useApp, Voice, stop } from "./core";
import { EnglishHelp, Reading } from "./reading";

export function Illustration({ art }: { art: string }) {
  if (art.startsWith("#"))
    return <span className="swatch" style={{ background: art }} />;
  if (art.startsWith("n")) {
    const n = Number(art.slice(1));
    return (
      <span className="count">
        <b>
          {String(n).replace(/\d/g, (k) => "೦೧೨೩೪೫೬೭೮೯"[Number(k)])}{" "}
          <span>{n}</span>
        </b>
        <span className="dots">
          {Array.from({ length: n }, (_, i) => (
            <i key={i} />
          ))}
        </span>
      </span>
    );
  }
  return <PictureAsset src={art} />;
}
export function TopicShelf() {
  const { t, go } = useApp();
  const saved = book();
  return (
    <section className="shelf">
      <h3>{t(labels.topic)}</h3>
      <button className="find-link" onClick={() => go("search")}>
        Find a word <ArrowRight size={18} />
      </button>
      <div className="topic-grid">
        {topics.map(({ title, cards }, i) => (
          <button key={title} onClick={() => go("topic", i)}>
            <span className="topic-cover" aria-hidden="true">
              {i === 0 ? (
                <span className="paints">
                  {cards.slice(0, 6).map((c) => (
                    <i key={c.art} style={{ background: c.art }} />
                  ))}
                </span>
              ) : (
                <Illustration art={cards[i === 5 ? 3 : 0].art} />
              )}
            </span>
            <span>{t(title)}</span>
            <small className="picture-score">
              {pictureCount(cards, saved)} / {cards.length}{" "}
              {t("correct|சரி|सही|ശരി")}
            </small>
            {pictureCount(cards, saved) === cards.length && (
              <Check className="completed" aria-label="✓" />
            )}
          </button>
        ))}
      </div>
    </section>
  );
}

function Face({ card, photo = card.art }: { card: Card; photo?: string }) {
  return (
    <>
      <Illustration art={photo} />
      <strong lang="kn">{card.row[0]}</strong>
      <Reading row={card.row} meaning />
    </>
  );
}
export function TopicLesson() {
  const { page, index, go, t, d, update } = useApp();
  const dialog = useRef<HTMLDialogElement>(null);
  const [focus, setFocus] = useState(0);
  const [limit, setLimit] = useState(12);
  const [picture, showPicture] = useState(0);
  const saved = book();
  const id = page === "quiz" ? Math.floor(index / 100) : index;
  const { cards } = topics[id];
  if (page === "quiz")
    return <Quiz id={id} cards={cards} start={index % 100} />;
  const gallery = photos(cards[focus]);
  const score = pictureCount(cards, saved);
  function show(i: number) {
    showPicture(0);
    setFocus(i);
    say(cards[i].row[0]);
    dialog.current?.showModal();
  }
  return (
    <section className="paper topic-page">
      {id === 0 && <ColourExplorer />}
      <dialog ref={dialog} aria-label={cards[focus].row[0]} onClose={stop}>
        <button
          className="round close-card"
          aria-label={t("Close|மூடு|बंद करें|അടയ്ക്കൂ")}
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        <div className="flash" key={focus}>
          <Face card={cards[focus]} photo={gallery[picture]} />
          {gallery.length > 1 && (
            <div className="photo-picker">
              {gallery.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  aria-label={t("Picture|படம்|चित्र|ചിത്രം") + " " + (i + 1)}
                  aria-pressed={picture === i}
                  onClick={() => showPicture(i)}
                >
                  <PictureAsset src={src} size={46} />
                </button>
              ))}
            </div>
          )}
        </div>
        <Example key={"example-" + focus} word={cards[focus].row[0]} />
        <div className="row">
          {d.sound ? (
            <>
              <Voice s={cards[focus].row[0]} />
              <Voice s={cards[focus].row[0]} slow />
            </>
          ) : (
            <button
              className="choice"
              onClick={() => {
                update({ sound: true });
                say(cards[focus].row[0]);
              }}
            >
              {t(
                "Unmute to listen|கேட்க ஒலியை இயக்கு|सुनने के लिए आवाज़ चालू करें|കേൾക്കാൻ ശബ്ദം ഓണാക്കൂ",
              )}
            </button>
          )}
        </div>
        <div className="row">
          <button
            aria-label={t("Previous|முந்தையது|पिछला|മുൻപത്തെ")}
            className="round"
            onClick={() => show((focus + cards.length - 1) % cards.length)}
          >
            <ArrowLeft />
          </button>
          {focus + 1} / {cards.length}
          <button
            aria-label={t("Next|அடுத்து|आगे|അടുത്തത്")}
            className="round"
            onClick={() => show((focus + 1) % cards.length)}
          >
            <ArrowRight />
          </button>
        </div>
      </dialog>
      <div className="track-summary">
        <strong>
          {score} / {cards.length} {t("correct|சரி|सही|ശരി")}
        </strong>
        <progress
          value={score}
          max={cards.length}
          aria-label={t(topics[id].title)}
        />
      </div>
      <EnglishHelp example={cards[0].row} />
      <button className="cta" onClick={() => go("quiz", id * 100)}>
        {t(labels.quiz)} <ArrowRight size={19} />
      </button>
      <div className="topic-words">
        {cards.slice(0, id === 0 ? limit : cards.length).map((card, i) => (
          <button key={card.art} className="topic-word" onClick={() => show(i)}>
            <Face card={card} />
            {saved[card.row[0]]?.picture?.correct && (
              <Check className="completed" aria-label="✓" />
            )}
          </button>
        ))}
      </div>
      {id === 0 && cards.length > limit && (
        <button className="choice" onClick={() => setLimit(limit + 12)}>
          More shades · {limit}/{cards.length}
        </button>
      )}
      <button className="cta" onClick={() => go("quiz", id * 100)}>
        {t(labels.quiz)} <ArrowRight size={19} />
      </button>
    </section>
  );
}
function Quiz({
  cards,
  id,
  start,
}: {
  cards: Card[];
  id: number;
  start: number;
}) {
  const { d, t, tr, win, miss, update, go } = useApp();
  const saved = book();
  const [order, shuffle] = useState(() =>
    pictureRound(
      cards,
      saved,
      d.errors["quiz" + (id * 100 + start)] ? start : undefined,
    ),
  );
  const [step, advance] = useState(0);
  const [mistakes, mark] = useState<number[]>([]);
  const current = order[step];
  if (step === order.length)
    return (
      <section className="paper">
        <Bird />
        <h2>{t(topics[id].title)}</h2>
        <strong>
          {pictureCount(cards, saved)} / {cards.length}{" "}
          {t("correct|சரி|सही|ശരി")}
        </strong>
        <p>
          {t("First try|முதல் முயற்சி|पहली कोशिश|ആദ്യ ശ്രമം")} ·{" "}
          {order.length - mistakes.length}/{order.length}
        </p>
        <button className="cta" onClick={() => go("learn")}>
          {t(labels.learn)} <ArrowRight />
        </button>
        <button
          className="choice"
          onClick={() => {
            shuffle(pictureRound(cards, book()));
            mark([]);
            advance(0);
          }}
        >
          <RotateCcw size={18} />{" "}
          {t("Next round|அடுத்த சுற்று|अगला दौर|അടുത്ത റൗണ്ട്")}
        </button>
      </section>
    );
  const key = "quiz" + (id * 100 + current);
  function choose(correct: boolean) {
    if (!mistakes.includes(current))
      record(cards[current].row[0], "recognition", correct, true);
    if (!correct) {
      miss(key);
      if (!mistakes.includes(current)) mark([...mistakes, current]);
      return;
    }
    const errors = { ...d.errors };
    delete errors[key];
    update({ errors });
    if (d.sound) tone(730);
  }
  return (
    <Question
      key={current}
      card={cards[current]}
      cards={order.map((i) => cards[i])}
      pictureChoices={
        id !== 4 && !!cards[current].variants?.length && step % 2 === 1
      }
      count={step + 1}
      choose={choose}
      meaning={tr(cards[current].row)}
      next={() => {
        if (step + 1 === order.length) win("topic" + id, 20);
        advance(step + 1);
      }}
    />
  );
}
function Question({
  card,
  cards,
  count,
  pictureChoices,
  choose,
  meaning,
  next,
}: {
  card: Card;
  cards: Card[];
  count: number;
  pictureChoices: boolean;
  choose: (ok: boolean) => void;
  meaning: string;
  next: () => void;
}) {
  const { t, d } = useApp();
  const [choices] = useState(() =>
    mix([card, ...mix(cards.filter((c) => c !== card)).slice(0, 2)]),
  );
  const [art] = useState(() => {
    const saved = book();
    return new Map(choices.map((c) => [c, roundArt(c, saved)]));
  });
  const [answer, pick] = useState<Card>();
  const done = answer === card;
  return (
    <section className="paper picture-quiz">
      <small>
        {count} / {cards.length}
      </small>
      <progress value={count - 1 + Number(done)} max={cards.length} />
      <h3>
        {pictureChoices
          ? t("Choose the picture|படத்தைத் தேர்ந்தெடு|चित्र चुनें|ചിത്രം തിരഞ്ഞെടുക്കൂ")
          : t(
              "Choose the Kannada word|கன்னடச் சொல்லைத் தேர்ந்தெடு|कन्नड़ शब्द चुनें|കന്നഡ വാക്ക് തിരഞ്ഞെടുക്കൂ",
            )}
      </h3>
      {pictureChoices ? (
        <div className="picture-prompt">
          <strong lang="kn">{card.row[0]}</strong>
          <Voice s={card.row[0]} />
        </div>
      ) : (
        <Illustration art={art.get(card)!} />
      )}
      <p>{meaning}</p>
      <div className={pictureChoices ? "photo-options" : "word-options"}>
        {choices.map((c) => (
          <button
            key={c.art}
            className={
              "choice " + (answer === c ? (done ? "correct" : "bad") : "")
            }
            aria-label={pictureChoices ? c.row[d.lang + 2] : undefined}
            disabled={done}
            onClick={() => {
              pick(c);
              say(c.row[0]);
              choose(c === card);
            }}
          >
            {pictureChoices ? (
              <Illustration art={art.get(c)!} />
            ) : (
              <>
                <span lang="kn">{c.row[0]}</span>
                <Reading row={c.row} />
              </>
            )}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {answer && !done && (
          <p>
            {answer.row[0]} · {answer.row[d.lang + 2]} —{" "}
            {t("Try again|மீண்டும் முயலவும்|फिर कोशिश करें|വീണ്ടും ശ്രമിക്കൂ")}
          </p>
        )}
      </div>
      {done && (
        <button className="cta" onClick={next}>
          {t(
            count === cards.length
              ? "Finish|முடி|समाप्त करें|പൂർത്തിയാക്കൂ"
              : "Next|அடுத்து|आगे|അടുത്തത്",
          )}{" "}
          <ArrowRight />
        </button>
      )}
    </section>
  );
}
