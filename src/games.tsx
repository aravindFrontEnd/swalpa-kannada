import { LetterLab } from "./Path";
import { PictureAsset } from "./Picture";
import { record, extraLetters, vocabulary } from "./learning";
import { topics } from "./topics";
import { EnglishHelp, Reading } from "./reading";
import { pictures } from "./pictures";
import { useEffect, useRef, useState } from "react";
import { Lightbulb, ArrowRight, RotateCcw, Volume2 } from "lucide-react";
import { words, lines, alphabet } from "./content";
import { Bird, labels, mix, say, tone, useApp, Voice, worlds } from "./core";
export const nextText = "Next|அடுத்து|आगे|അടുത്തത്",
  checkText = "Check|சரிபார்|जाँचें|പരിശോധിക്കൂ",
  retry = "Try again|மீண்டும் முயலவும்|फिर कोशिश करें|വീണ്ടും ശ്രമിക്കൂ";
export function Games() {
  const { page, index } = useApp();
  return page === "stickers" ? (
    <Stickers key={index} />
  ) : page === "match" ? (
    <Match key={index} />
  ) : page === "listen" ? (
    <Listen key={index} />
  ) : page === "book" ? (
    <Notebook />
  ) : page === "alphabet" ? (
    <Alphabet />
  ) : (
    <Trace key={index} />
  );
}
function Stickers() {
  const { index, t, tr, d, select, win, miss } = useApp(),
    r = lines[index],
    answer = r[0].split(" ");
  const [pool] = useState(() =>
    mix([
      ...answer,
      ...mix(
        ["ನೀರು", "ಎರಡು", "ಬೇಕು", "ನಾಳೆ", "ಹಾಲು", "ಬೇಡ"].filter(
          (x) => !answer.includes(x),
        ),
      ).slice(0, 3),
    ]),
  );
  const [used, set] = useState<string[]>([]),
    [feedback, show] = useState("");
  const done = feedback === "ok",
    wrong = feedback === "bad";
  const first = answer.findIndex((w, i) => used[i] !== w);
  const drag = useRef<{ x: number; y: number; node: HTMLElement } | null>(null);
  function move(w: string, to?: number) {
    if (done) return;
    say(w);
    if (d.sound) tone(390);
    const a = used.filter((x) => x !== w);
    if (to !== undefined || !used.includes(w)) a.splice(to ?? a.length, 0, w);
    set(a);
    show("");
  }
  function tile(w: string, i?: number) {
    const id = pool.indexOf(w);
    return (
      <button
        key={w}
        data-slot={i}
        disabled={done}
        className={
          "tile c" +
          id +
          (wrong && i !== undefined && answer[i] !== w ? " shake" : "")
        }
        onClick={(e) => {
          if (!e.detail) move(w);
        }}
        onPointerDown={(e) => {
          if (e.button) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, node: e.currentTarget };
        }}
        onPointerMove={(e) => {
          const p = drag.current;
          if (!p || p.node !== e.currentTarget) return;
          p.node.style.cssText =
            "z-index:10;transform:translate(" +
            (e.clientX - p.x) +
            "px," +
            (e.clientY - p.y) +
            "px) scale(1.1)";
        }}
        onPointerCancel={(e) => {
          e.currentTarget.style.cssText = "";
          drag.current = null;
        }}
        onPointerUp={(e) => {
          const p = drag.current;
          if (!p) return;
          drag.current = null;
          p.node.style.pointerEvents = "none";
          const target = document
            .elementFromPoint(e.clientX, e.clientY)
            ?.closest<HTMLElement>("[data-slot]");
          p.node.style.cssText = "";
          move(
            w,
            Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8 && target
              ? Number(target.dataset.slot)
              : undefined,
          );
        }}
      >
        <span>{w}</span>
        <Reading row={words.find((x) => x[0] === w)!} />
      </button>
    );
  }
  return (
    <div className="center">
      <section className="paper taped">
        <small>
          {t("Say this in Kannada|கன்னடத்தில் சொல்லுங்கள்|कन्नड़ में कहें|കന്നഡയിൽ പറയൂ")}
        </small>
        <h2>{tr(r)}</h2>
        <Voice s={r[0]} />
      </section>
      <div className="tray" data-slot={used.length}>
        {used.map(tile)}
        {answer.slice(used.length).map((w, i) => (
          <span data-slot={i + used.length} key={i} />
        ))}
      </div>
      {!done && (
        <div className="pool">
          {pool.filter((w) => !used.includes(w)).map((w) => tile(w))}
        </div>
      )}
      {feedback && (
        <div className="paper pop">
          {done ? (
            <>
              <Bird size={72} />
              <h3>{r[0]} ✓</h3>
              <Reading row={r} />
              <p>
                {answer
                  .map((w) => tr(words.find((a) => a[0] === w)!))
                  .join(" · ")}
              </p>
              {t(
                r[0].endsWith("ಬೇಕು")
                  ? "ಬೇಕು comes last to express a need.|தேவையைக் காட்ட ಬೇಕು இறுதியில் வரும்.|ज़रूरत बताने के लिए ಬೇಕು अंत में आता है।|ആവശ്യം പറയാൻ ಬೇಕು അവസാനം വരും."
                  : "The polite verb comes last.|மரியாதை வினைச்சொல் கடைசியில் வரும்.|आदर वाला क्रिया रूप अंत में आता है।|ആദരസൂചകമായ ക്രിയ അവസാനം വരും.",
              )}
            </>
          ) : first < 0 ? (
            "✓"
          ) : (
            <>
              {wrong && t(retry)} · {first + 1} → {answer[first]} (
              {tr(words.find((w) => w[0] === answer[first])!)})
            </>
          )}
        </div>
      )}
      <div className="row">
        {!done && (
          <button
            className="round"
            aria-label="Hint"
            onClick={() => show("hint")}
          >
            <Lightbulb />
          </button>
        )}
        <button
          className="cta"
          disabled={!done && used.length !== answer.length}
          onClick={() => {
            if (done) return select((index + 1) % 7);
            if (first < 0 || (index === 5 && used.join(" ") === "ನಿಲ್ಲಿಸಿ ಇಲ್ಲಿ")) {
              win("stickers" + index);
              say(r[0]);
              show("ok");
            } else {
              miss("stickers" + index);
              show("bad");
            }
          }}
        >
          {t(done ? nextText : checkText)} <ArrowRight />
        </button>
      </div>
    </div>
  );
}
function Match() {
  const { index, select, t, tr, miss, win, update, d } = useApp();
  const [ids] = useState(() =>
    mix(words.map((_, i) => i).filter((i) => i !== index))
      .slice(0, 3)
      .concat(index),
  );
  const [order] = useState(() => mix(ids)),
    [chosen, pick] = useState(-1),
    [found, save] = useState<number[]>([]),
    [bad, error] = useState(-1);
  return (
    <section className="paper">
      <h3>
        {t(
          "Tap a word, then its meaning|சொல்லையும் அதன் பொருளையும் தொடு|शब्द और उसका अर्थ चुनें|വാക്കും അർഥവും തിരഞ്ഞെടുക്കൂ",
        )}
      </h3>
      <div className="pairs">
        {[ids, order].map((a, k) => (
          <div key={k}>
            {a.map((i) => (
              <button
                key={i}
                className={
                  "choice " +
                  (found.includes(i)
                    ? "correct"
                    : !k && chosen === i
                      ? "selected"
                      : k && bad === i
                        ? "bad"
                        : "")
                }
                disabled={found.includes(i) || (!!k && chosen < 0)}
                onClick={() => {
                  error(-1);
                  if (!k) {
                    pick(i);
                    say(words[i][0]);
                    return;
                  }
                  if (i !== chosen) {
                    error(i);
                    miss("match" + chosen);
                    return;
                  }
                  save([...found, i]);
                  pick(-1);
                  if (found.length === 3) win("match" + index, 10, "match" + i);
                  else {
                    const errors = { ...d.errors };
                    delete errors["match" + i];
                    update({ errors });
                    if (d.sound) tone();
                  }
                }}
              >
                {k ? (
                  tr(words[i])
                ) : (
                  <>
                    <span>{words[i][0]}</span>
                    <Reading row={words[i]} />
                  </>
                )}
              </button>
            ))}
          </div>
        ))}
      </div>
      {bad >= 0 && t(retry)}
      {found.length === 4 && (
        <button
          className="cta"
          onClick={() => select((index + 4) % words.length)}
        >
          {t(nextText)} →
        </button>
      )}
    </section>
  );
}
function Listen() {
  const { index, t, tr, win, miss, select, d, update } = useApp(),
    r = words[index];

  const [options] = useState(() =>
    mix([
      index,
      ...mix(words.map((_, i) => i).filter((i) => i !== index)).slice(0, 2),
    ]),
  );
  const [answer, set] = useState(-1);
  if (!d.sound)
    return (
      <section className="paper">
        <Bird />
        <button
          className="cta"
          onClick={() => {
            update({ sound: true });
            say(r[0]);
          }}
        >
          <Volume2 />
          {t(
            "Unmute to listen|கேட்க ஒலியை இயக்கு|सुनने के लिए आवाज़ चालू करें|കേൾക്കാൻ ശബ്ദം ഓണാക്കൂ",
          )}
        </button>
      </section>
    );
  return (
    <section className="paper">
      <Bird />
      <h3>
        {t(
          "Listen and choose the meaning|கேட்டு பொருளைத் தேர்ந்தெடு|सुनकर अर्थ चुनें|കേട്ട് അർഥം തിരഞ്ഞെടുക്കൂ",
        )}
      </h3>
      <div className="row">
        <button className="cta" aria-label="Play" onClick={() => say(r[0])}>
          <Volume2 /> 1×
        </button>
        <Voice s={r[0]} slow />
      </div>
      {options.map((i) => (
        <button
          key={i}
          disabled={answer === index}
          className={
            "choice " + (answer === i ? (i === index ? "correct" : "bad") : "")
          }
          onClick={() => {
            set(i);
            record(words[index][0], "listening", i === index);
            if (i === index) win("listen" + i);
            else miss("listen" + index);
          }}
        >
          {tr(words[i])}
        </button>
      ))}
      {answer === index ? (
        <>
          <h2>
            {r[0]} <Reading row={r} />
          </h2>
          <button
            className="cta"
            onClick={() => select((index + 1) % words.length)}
          >
            {t(nextText)} →
          </button>
        </>
      ) : (
        answer >= 0 && t(retry)
      )}
    </section>
  );
}
function Notebook() {
  const { d, t, go, today } = useApp();
  return (
    <div className="paper">
      <Bird />
      {!Object.keys(d.errors).length && (
        <p>
          {t(
            "All caught up! Missed answers will appear here.|தவறிய விடைகள் இங்கே தோன்றும்.|गलत जवाब यहाँ दिखेंगे।|തെറ്റിയ ഉത്തരങ്ങൾ ഇവിടെ കാണാം.",
          )}
        </p>
      )}
      {Object.keys(d.errors)
        .sort((a, b) => d.errors[a] - d.errors[b])
        .map((key) => {
          const [, p, n] = key.match(/([a-z]+)(\d+)/)!,
            i = +n;
          return (
            <button
              className="choice"
              key={key}
              onClick={() => go(p as keyof typeof labels, i)}
            >
              {t(labels[p as keyof typeof labels])} ·{" "}
              {p === "quiz"
                ? topics[Math.floor(i / 100)].cards[i % 100].row[0]
                : p === "stickers"
                  ? lines[i][0]
                  : p === "talk"
                    ? t(worlds[i])
                    : words[i][0]}{" "}
              {today > d.errors[key] ? "↻" : ""}
            </button>
          );
        })}
    </div>
  );
}

const groups = [
  "Vowels|உயிரெழுத்துகள்|स्वर|സ്വരങ്ങൾ",
  "Consonants|மெய்யெழுத்துகள்|व्यंजन|വ്യഞ്ജനങ്ങൾ",
  "Combinations|கூட்டெழுத்துகள்|संयोजन|കൂട്ടക്ഷരങ്ങൾ",
];
function Picture({
  letter,
  detail = false,
}: {
  letter: string;
  detail?: boolean;
}) {
  const { tr, t, d } = useApp();
  const picture = pictures[letter];
  if (!picture)
    return (
      <span>
        {letter} · {extraLetters.find((r) => r[0] === letter)?.[1]}
      </span>
    );
  const { src, word } = picture;
  const nasal = letter === "ಙ" || letter === "ಞ";
  return (
    <>
      <PictureAsset src={src} size={84} />
      <span className="meaning">
        <strong lang="kn">{word[0]}</strong>
        <Reading row={word} meaning />
        {nasal && (
          <span className="nasal">
            {letter} → ಂ{letter === "ಙ" ? "ಗ" : "ಜ"}
          </span>
        )}
        {detail && nasal && (
          <span>
            {t(
              "Here the dot represents the nasal sound.|இங்கே புள்ளி மூக்கொலியைக் குறிக்கிறது.|यहाँ बिंदु नासिक्य ध्वनि दिखाता है।|ഇവിടെ കുത്ത് നാസികാശബ്ദം സൂചിപ്പിക്കുന്നു.",
            )}
          </span>
        )}
      </span>
      {detail && d.sound && word[0] !== letter && <Voice s={word[0]} />}
    </>
  );
}
function Alphabet() {
  const { go, t, index } = useApp();
  const [group, setGroup] = useState(() =>
    Math.max(
      0,
      alphabet.findIndex(
        (_, i) => alphabet.slice(0, i + 1).flat().length > index,
      ),
    ),
  );
  const offset = alphabet.slice(0, group).flat().length;
  return (
    <section className="paper picture-book">
      <EnglishHelp />
      <div className="periods">
        {groups.map((name, i) => (
          <button
            key={name}
            aria-pressed={i === group}
            className={i === group ? "selected" : ""}
            onClick={() => setGroup(i)}
          >
            {t(name)}
          </button>
        ))}
      </div>
      <LetterLab />
      {group === 0 && <p>ಸ್ವರಗಳು · 13 vowels &amp; 2 signs (ಅಂ, ಅಃ)</p>}
      <div className="letters">
        {alphabet[group].map(([letter, roman], i) => (
          <button
            key={letter}
            onClick={() => {
              go("trace", offset + i);
            }}
          >
            <span className="sound">
              <b lang="kn">{letter}</b>
              {roman}
            </span>
            <Picture letter={letter} />
          </button>
        ))}
      </div>
    </section>
  );
}
const chars = [...alphabet.flat(), ...extraLetters];
function Trace() {
  const { index, select, t, win } = useApp(),
    r = chars[index],
    canvas = useRef<HTMLCanvasElement>(null),
    mask = useRef<Uint8ClampedArray | null>(null),
    [score, set] = useState(-1);
  useEffect(() => {
    say(r[0]);
  }, [index]);
  function reset() {
    const ctx = canvas.current!.getContext("2d")!;
    ctx.clearRect(0, 0, 360, 360);
    ctx.font = '700 214px "Noto Sans Kannada"';
    ctx.textAlign = "center";
    ctx.fillStyle = "#d9cbff";
    const metrics = ctx.measureText(r[0]);
    ctx.fillText(
      r[0],
      180,
      180 +
        (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) /
          2,
      310,
    );
    mask.current = ctx.getImageData(0, 0, 360, 360).data;
    ctx.beginPath();
    ctx.strokeStyle = "#16845f";
    ctx.lineCap = "round";
    ctx.lineWidth = 23;
    set(-1);
  }
  useEffect(() => {
    document.fonts.load('700 214px "Noto Sans Kannada"', r[0]).then(() => {
      if (canvas.current) reset();
    });
  }, []);
  function check() {
    if (!mask.current) return;
    const pix = canvas
      .current!.getContext("2d")!
      .getImageData(0, 0, 360, 360).data;
    let target = 0,
      paint = 0,
      hit = 0;
    for (let i = 0; i < pix.length; i += 4) {
      const a = mask.current[i + 3] > 100,
        b = pix[i + 3] > 100 && pix[i] < 100;
      if (a) target++;
      if (b) paint++;
      if (a && b) hit++;
    }
    const result = Math.round((200 * hit) / (target + paint || 1));
    set(result);
    record(r[0], "writing", result >= 58);
    if (result >= 58) win("trace" + index);
  }
  function draw(e: React.PointerEvent<HTMLCanvasElement>, start = false) {
    if (
      score >= 58 ||
      (!start && !e.currentTarget.hasPointerCapture(e.pointerId))
    )
      return;
    const el = e.currentTarget,
      ctx = el.getContext("2d")!,
      rect = el.getBoundingClientRect(),
      x = ((e.clientX - rect.left) * 360) / rect.width,
      y = ((e.clientY - rect.top) * 360) / rect.height;
    if (start) {
      el.setPointerCapture(e.pointerId);
      ctx.beginPath();
      ctx.moveTo(x - 0.1, y);
    }
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  return (
    <section className="paper">
      <h3>
        {t("Trace the letter|எழுத்தைத் தடமிடு|अक्षर पर लिखें|അക്ഷരം വരയ്ക്കൂ")} · {r[0]}{" "}
        ({r[1]}) <Voice s={r[0]} />
      </h3>
      <div className="picture-hint">
        <Picture letter={r[0]} detail />
      </div>
      {vocabulary
        .filter(
          (w) =>
            w.length > 2 &&
            w[0].startsWith(r[0]) &&
            w[0] !== pictures[r[0]]?.word[0],
        )
        .slice(0, 3)
        .map((w) => (
          <button className="example" key={w[0]} onClick={() => say(w[0])}>
            {w[0]} · {w[2]}
          </button>
        ))}
      <canvas
        ref={canvas}
        width="360"
        height="360"
        onPointerDown={(e) => draw(e, true)}
        onPointerMove={(e) => draw(e)}
      />
      {score >= 0 && (
        <p>
          {t("Shape overlap|வடிவ ஒற்றுமை|आकार का मेल|ആകൃതി സാമ്യം")} {score}% ·{" "}
          {score >= 58 ? "✓" : t(retry)}
        </p>
      )}
      <div className="row">
        <button className="round" onClick={reset} aria-label="Reset">
          <RotateCcw />
        </button>
        <button
          className="cta"
          onClick={() =>
            score >= 58 ? select((index + 1) % chars.length) : check()
          }
        >
          {t(score >= 58 ? nextText : checkText)}
        </button>
      </div>
    </section>
  );
}
