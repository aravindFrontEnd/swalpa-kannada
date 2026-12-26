import { createRoot } from "react-dom/client";
import {
  ChevronLeft,
  Globe2,
  Settings as Gear,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Context, labels, useApp, useModel, worlds } from "./core";
import { menuNames } from "./translations";
import { Snap } from "./Snap";
import { TapeLibrary } from "./TapeLibrary";
import { Arcade } from "./arcade/Arcade";
import { Practice } from "./Practice";
import { VoiceSetup } from "./PersonalVoice";
import { ProgressSettings } from "./ProgressSettings";
import { startSync } from "./sync";
import { InstallApp } from "./install";
import { Leaderboard } from "./Leaderboard";
import { Guide } from "./Guide";
import { OfflineLessons, startOffline } from "./offline";
import "@fontsource-variable/nunito";
import "@fontsource-variable/nunito/wght-italic.css";
import "@fontsource/baloo-2/latin-800.css";
import "@fontsource/noto-sans-kannada/kannada-700.css";
import "./style.css";
import { NavigationSettings, useFeedback } from "./feedback";
import "@fontsource/kalam/latin-700.css";
import "./tapes.css";
import "./arcade/conversation.css";
import "./phone.css";

function App() {
  const model = useModel();
  useFeedback(model.d);
  const { page, index, notice, t, back } = model;
  return (
    <Context.Provider value={model}>
      <div className="shell">
        {page !== "arcade" && <Header />}
        <main key={page + index}>
          {page !== "home" && (
            <div className="bar">
              <button className="round" onClick={back} aria-label="Back">
                <ChevronLeft />
              </button>
              <h2>{t(page === "arcade" ? worlds[index] : labels[page])}</h2>
            </div>
          )}
          {page === "arcade" ? (
            <Arcade scenario={index} />
          ) : page === "snap" ? (
            <Snap />
          ) : page === "session" ? (
            <Practice id={index} />
          ) : page === "board" ? (
            <Leaderboard />
          ) : page === "settings" ? (
            <Settings />
          ) : (
            <TapeLibrary />
          )}
        </main>
      </div>
      {notice && (
        <div role="status" className="notice">
          {notice}
        </div>
      )}
    </Context.Provider>
  );
}

function Header() {
  const { d, t, go, update } = useApp();
  return (
    <header>
      <button className="logo home-logo" onClick={() => go("home")}>
        <img src="/swalpa.svg" alt="" />
        <span>Swalpa</span>
      </button>
      <div className="tools">
        <Guide />
        <label className="language">
          <Globe2 size={19} />
          <select
            aria-label="Menu language"
            value={d.lang}
            onChange={(event) => update({ lang: +event.target.value })}
          >
            {menuNames.map((name, i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <button
          aria-label={d.sound ? "Mute all sound" : "Unmute"}
          onClick={() => update({ sound: !d.sound })}
        >
          {d.sound ? <Volume2 size={21} /> : <VolumeX size={21} />}
        </button>
        <button aria-label={t(labels.settings)} onClick={() => go("settings")}>
          <Gear size={21} />
        </button>
      </div>
    </header>
  );
}

/** The Sarvam model behind each step of a conversation. */
const steps = [
  [
    "Saaras v4",
    "hears you in 11 languages|11 மொழிகளில் உங்களைக் கேட்கிறது|11 भाषाओं में आपको सुनता है|11 ഭാഷകളിൽ നിങ്ങളെ കേൾക്കുന്നു",
  ],
  [
    "Sarvam 105B",
    "puts it in Kannada and replies|கன்னடத்தில் மாற்றிப் பதிலளிக்கிறது|कन्नड़ में बदलकर जवाब देता है|കന്നഡയിലാക്കി മറുപടി നൽകുന്നു",
  ],
  [
    "Sarvam Prism",
    "checks meaning, manners and mood|பொருள், பண்பு, உணர்வைச் சரிபார்க்கிறது|अर्थ, शिष्टता और भाव जाँचता है|അർത്ഥവും മര്യാദയും ഭാവവും പരിശോധിക്കുന്നു",
  ],
  [
    "Bulbul v3",
    "speaks in each character’s voice|ஒவ்வொருவரின் குரலில் பேசுகிறது|हर किरदार की आवाज़ में बोलता है|ഓരോരുത്തരുടെയും ശബ്ദത്തിൽ സംസാരിക്കുന്നു",
  ],
  [
    "Token Factory",
    "sees what is in your photo|உங்கள் படத்தில் என்ன இருக்கிறது என்று பார்க்கிறது|आपकी फ़ोटो में क्या है देखता है|നിങ്ങളുടെ ഫോട്ടോയിൽ എന്തുണ്ടെന്ന് കാണുന്നു",
  ],
  [
    "Dictate",
    "cleans up your story|உங்கள் கதையைச் சீராக எழுதுகிறது|आपकी बात साफ़ लिखता है|നിങ്ങളുടെ കഥ വൃത്തിയായി എഴുതുന്നു",
  ],
];
function Settings() {
  const { t } = useApp();
  return (
    <section className="paper">
      <NavigationSettings />
      <h3>My progress</h3>
      <ProgressSettings />
      <InstallApp />
      <h3>My voice</h3>
      <p>Hear your Kannada sentences in your own voice.</p>
      <VoiceSetup />
      <h3>Offline</h3>
      <p>Warm-up words and pictures work without internet. Speaking and live talk need a connection.</p>
      <OfflineLessons />
      <details className="credits">
        <summary>Sarvam AI</summary>
        {steps.map(([name, job]) => (
          <p key={name}>
            <b>{name}</b> {t(job)}
          </p>
        ))}
      </details>
    </section>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
startOffline();
startSync();
