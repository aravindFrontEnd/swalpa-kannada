import { DailyCard, DailyLesson, Example } from "./Daily";
import { TopicLesson, TopicShelf, Illustration } from "./TopicLesson";
import { topics } from "./topics";
import { EnglishHelp, Reading } from "./reading";
import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  BookOpen,
  Map as MapIcon,
  Gamepad2,
  UserRound,
  Star,
  Flame,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Volume2,
  VolumeX,
  Languages,
  Headphones,
  NotebookPen,
  Pencil,
  Layers,
  MessagesSquare,
  Trophy,
  Share2,
  Shuffle,
  Globe2,
} from "lucide-react";
import {
  Bird,
  Context,
  Flower,
  labels,
  langs,
  Page,
  say,
  useApp,
  useModel,
  Voice,
  worlds,
} from "./core";
import { lines } from "./content";
import { deck, wordLibrary, shareIndex } from "./dailyDeck";
import { Games } from "./games";
import { Goals, Profile, Setup, Share } from "./journey";
import { Conversation } from "./Conversation";
import "@fontsource-variable/nunito";
import "@fontsource-variable/nunito/wght-italic.css";
import "@fontsource/baloo-2/latin-800.css";
import "@fontsource/noto-sans-kannada/kannada-700.css";
import "./style.css";
import { Arcade } from "./arcade/Arcade";
import { Scenarios, StudyTools, Session, FindWord } from "./Path";
document.documentElement.classList.toggle(
  "large-print",
  localStorage.getItem("swalpa-large") === "true",
);
const tabs = [House, BookOpen, MapIcon, Gamepad2, UserRound];
const pages = Object.keys(labels) as Page[];
function App() {
  const m = useModel(),
    { page, t, d, go, back, xp, streak, reward, update } = m;
  const [splash, show] = useState(true),
    [menu, toggle] = useState(false);
  useEffect(() => {
    let timer = setTimeout(() => show(false), 1150);
    return () => clearTimeout(timer);
  }, []);
  const primary = pages.indexOf(page) < 5;
  return (
    <Context.Provider value={m}>
      {splash && (
        <div className="splash" onClick={() => show(false)}>
          <Bird size={170} />
          <h1>Swalpa</h1>Swalpa Swalpa Kannada. A little more every day.
        </div>
      )}
      <div className="shell">
        <header>
          <button className="logo" onClick={() => go("home")}>
            <Flower />
            Swalpa
          </button>
          <div className="stats">
            <button onClick={() => go("goals")}>
              <Flame fill="#ff7849" color="#ff9666" />
              {streak}
            </button>
            <button onClick={() => go("profile")}>
              <Star fill="#ffca45" color="#ffda70" />
              {xp} XP
            </button>
            <button
              aria-label={
                d.sound
                  ? t("Mute all sound|ஒலியை நிறுத்து|आवाज़ बंद करें|ശബ്ദം നിർത്തൂ")
                  : t("Unmute|ஒலியை இயக்கு|आवाज़ चालू करें|ശബ്ദം ഓണാക്കൂ")
              }
              title={d.sound ? "Mute all sound" : "Unmute"}
              className={d.sound ? "" : "muted"}
              onClick={() => update({ sound: !d.sound })}
            >
              {d.sound ? <Volume2 /> : <VolumeX />}
            </button>
            <button
              className="language"
              aria-label="Language"
              onClick={() => toggle(!menu)}
            >
              <Globe2 size={20} />
              {["EN", "த", "हि", "മ"][d.lang]}
            </button>
          </div>
          {menu && (
            <>
              <div className="shade" onClick={() => toggle(false)} />
              <div className="menu">
                {langs.map((l, i) => (
                  <button
                    key={l}
                    onClick={() => {
                      update({ lang: i });
                      toggle(false);
                    }}
                  >
                    {l} {d.lang === i ? "✓" : ""}
                  </button>
                ))}
                <EnglishHelp />
              </div>
            </>
          )}
        </header>
        <main
          key={page}
          className={primary || page === "arcade" ? "" : "narrow"}
        >
          {!primary && (
            <div className="bar">
              <button className="round" onClick={back} aria-label="Back">
                <ChevronLeft />
              </button>
              <h2>
                {t(
                  page === "arcade"
                    ? worlds[m.index]
                    : page === "talk"
                      ? worlds[m.index]
                      : page === "topic"
                        ? topics[m.index].title
                        : page === "quiz"
                          ? topics[Math.floor(m.index / 100)].title
                          : labels[page],
                )}
              </h2>
            </div>
          )}
          {page === "session" ? (
            <Session />
          ) : page === "search" ? (
            <FindWord />
          ) : page === "arcade" ? (
            <Arcade key={m.index} scenario={m.index} />
          ) : page === "home" ? (
            <Home />
          ) : page === "setup" ? (
            <Setup />
          ) : page === "goals" ? (
            <Goals />
          ) : page === "profile" ? (
            <Profile />
          ) : page === "share" ? (
            <Share />
          ) : page === "talk" ? (
            <Conversation />
          ) : page === "explore" ? (
            <Scenarios />
          ) : page === "learn" || page === "practice" ? (
            <Library />
          ) : page === "topic" || page === "quiz" ? (
            <TopicLesson />
          ) : page === "word" || page === "wordPractice" ? (
            <DailyLesson />
          ) : page === "vocab" || page === "phrases" ? (
            <Dictionary />
          ) : (
            <Games />
          )}
        </main>
      </div>
      {primary && (
        <nav>
          {tabs.map((Icon, i) => (
            <button
              key={i}
              onClick={() => go(pages[i])}
              aria-current={page === pages[i] ? "page" : undefined}
            >
              <Icon size={24} strokeWidth={2.5} />
              {t(labels[pages[i]])}
            </button>
          ))}
        </nav>
      )}
      {reward && (
        <div role="status" className="reward">
          <Bird size={54} />
          {reward}
        </div>
      )}
    </Context.Provider>
  );
}
function Home() {
  const { d, t, go, daily } = useApp();
  const goal = d.goal * 2;
  return (
    <>
      <section className="hero">
        <div className="welcome">
          <h1 lang="kn">
            ನಮಸ್ಕಾರ!
            <i />
          </h1>
          <p>
            {d.name ? d.name + ", " : ""}
            {t(
              "What would you like to say today?|இன்று என்ன பேச விரும்புகிறீர்கள்?|आज आप क्या कहना चाहते हैं?|ഇന്ന് എന്തു പറയണം?",
            )}
          </p>
          <button className="cta" onClick={() => go("explore")}>
            {t("Choose a scenario|சூழலைத் தேர்வு செய்|स्थिति चुनें|സാഹചര്യം തിരഞ്ഞെടുക്കൂ")}
            <ArrowRight strokeWidth={3} />
          </button>
        </div>
        <button
          className="mascot"
          aria-label="Chinnu"
          onClick={(e) => {
            say("ನಮಸ್ಕಾರ");
            e.currentTarget.animate(
              [
                { transform: "rotate(-9deg)" },
                { transform: "translateY(-22%) rotate(12deg)" },
                { transform: "none" },
              ],
              { duration: 700 },
            );
          }}
        >
          <Bird size={400} />
        </button>
        <button
          className="ride"
          aria-label={t(worlds[0])}
          onClick={() => go("arcade")}
        />
      </section>
      <div className="heading">
        <h2>
          <span className="spark">✦</span>{" "}
          {t("Today’s picks|இன்றைய தேர்வுகள்|आज की पसंद|ഇന്നത്തെ തിരഞ്ഞെടുപ്പുകൾ")}
        </h2>
        <button className="goal" onClick={() => go("goals")}>
          <i
            style={{
              background:
                "conic-gradient(#45c98b " +
                Math.min(100, (daily.xp / goal) * 100) +
                "%,#525980 0)",
            }}
          />
          {t("Daily goal|தின இலக்கு|आज का लक्ष्य|ദിനലക്ഷ്യം")}{" "}
          <b>
            {daily.xp}/{goal} XP
          </b>
          <ChevronRight size={17} />
        </button>
      </div>
      <div className="picks daily-extras">
        <DailyCard />
        <button className="pick gold" onClick={() => go("stickers")}>
          <small>
            <Gamepad2 size={19} />
            {t("Mini game|சிறு விளையாட்டு|मिनी गेम|ചെറു കളി")}
          </small>
          <h3>{t(labels.stickers)}</h3>
          <div>{t("Build a sentence|வாக்கியம் அமை|वाक्य बनाएँ|വാക്യം ഉണ്ടാക്കൂ")}</div>
          <span className="round">
            <ArrowRight />
          </span>
          <div className="tiles">
            <b>ಕ</b>
            <b>ಅ</b>
            <b>ಮ</b>
          </div>
        </button>
      </div>
      {Object.keys(d.errors).length > 0 && (
        <button className="review" onClick={() => go("book")}>
          <NotebookPen />
          {t(labels.book)} · {Object.keys(d.errors).length}
          <ChevronRight />
        </button>
      )}
    </>
  );
}
function Library() {
  const { page, t, go } = useApp();
  const items: Page[] =
    page === "learn"
      ? ["alphabet", "vocab", "phrases", "setup"]
      : ["stickers", "match", "listen", "trace", "book", "goals"];
  const icons =
    page === "learn"
      ? [Languages, BookOpen, MessagesSquare, UserRound]
      : [Shuffle, Layers, Headphones, Pencil, NotebookPen, Trophy];
  return (
    <div className={page === "learn" ? "learning-library" : "narrow"}>
      <h2>{t(labels[page])}</h2>
      <StudyTools />
      {page === "learn" && <TopicShelf />}
      {items.map((p, i) => {
        const Icon = icons[i];
        return (
          <button key={p} className="item" onClick={() => go(p)}>
            <span>
              <Icon />
            </span>
            {t(labels[p])}
            <ChevronRight />
          </button>
        );
      })}
    </div>
  );
}
const artForWord = new Map(
  [...topics.flatMap((t) => t.cards), ...deck].map((c) => [c.row[0], c.art]),
);
function Dictionary() {
  const { page, go, t } = useApp();
  const [query, search] = useState("");
  const [limit, expand] = useState(55);
  const term = query.trim().normalize().toLowerCase().replaceAll("-", "");
  const list = (page === "phrases" ? lines : wordLibrary).filter(
    (row) =>
      !term ||
      row.some((cell) =>
        cell.normalize().toLowerCase().replaceAll("-", "").includes(term),
      ),
  );

  return (
    <>
      <EnglishHelp />
      {page === "vocab" && (
        <div className="find-word">
          <input
            type="search"
            aria-label={t(labels.search)}
            placeholder={t(labels.search) + " · " + wordLibrary.length}
            value={query}
            onChange={(e) => {
              search(e.target.value);
              expand(55);
            }}
          />
          {!list.length && (
            <p>
              {t(
                "No matching words|சொற்கள் கிடைக்கவில்லை|कोई शब्द नहीं मिला|വാക്കുകൾ കണ്ടെത്തിയില്ല",
              )}
            </p>
          )}
        </div>
      )}
      {list.slice(0, limit).map((r) => (
        <section className="paper entry" key={r[0]}>
          {artForWord.has(r[0]) && <Illustration art={artForWord.get(r[0])!} />}
          <h2>{r[0]}</h2>
          <Reading row={r} meaning />
          <Example word={r[0]} />
          <div className="row">
            <Voice s={r[0]} />
            <Voice s={r[0]} slow />
            <button
              className="round"
              aria-label={t(labels.share)}
              onClick={() => go("share", shareIndex(r[0]))}
            >
              <Share2 size={19} />
            </button>
          </div>
        </section>
      ))}
      {list.length > limit && (
        <button className="cta" onClick={() => expand(limit + 30)}>
          {t("More words|மேலும் சொற்கள்|और शब्द|കൂടുതൽ വാക്കുകൾ")} <ArrowRight />
        </button>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(console.warn);
