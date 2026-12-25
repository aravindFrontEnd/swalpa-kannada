import { createContext, useContext, useState, useRef, useEffect } from "react";
import { Volume2 } from "lucide-react";
import confetti from "canvas-confetti";
import { SarvamAIProvider } from "./ai/SarvamAIProvider";
import { presetAudio } from "./lessonAudio";
export const labels = {
  home: "Home|முகப்பு|होम|ഹോം",
  learn: "Learn|கற்க|सीखें|പഠനം",
  explore: "Scenarios|சூழல்கள்|स्थितियाँ|സാഹചര്യങ്ങൾ",
  practice: "Practice|பயிற்சி|अभ्यास|പരിശീലനം",
  profile: "Profile|சுயவிவரம்|प्रोफ़ाइल|പ്രൊഫൈൽ",
  arcade: "Arcade|ஆர்கேட்|आर्केड|ആർക്കേഡ്",
  session: "Practice round|பயிற்சி|अभ्यास|പരിശീലനം",
  search: "Find a word|சொல் தேடு|शब्द खोजें|വാക്ക് തിരയുക",
  topic: "Picture lessons|படப் பாடங்கள்|चित्रों से सीखें|ചിത്രപാഠങ്ങൾ",
  quiz: "Picture quiz|பட வினாடி வினா|चित्र प्रश्नोत्तरी|ചിത്ര ക്വിസ്",
  setup: "Learning preferences|கற்றல் விருப்பங்கள்|सीखने की पसंद|പഠന ക്രമീകരണങ്ങൾ",
  goals: "Challenges|சவால்கள்|चुनौतियाँ|വെല്ലുവിളികൾ",
  word: "Word of the day|இன்றைய சொல்|आज का शब्द|ഇന്നത്തെ വാക്ക്",
  wordPractice: "Word practice|சொல் பயிற்சி|शब्द अभ्यास|വാക്ക് പരിശീലനം",
  stickers: "Sticker Shuffle|சொற்களை அடுக்கு|शब्द सजाएँ|വാക്കുകൾ അടുക്കൂ",
  match: "Memory Match|சொல் பொருத்தம்|जोड़ी मिलाएँ|ജോഡി കണ്ടെത്തൂ",
  listen: "Listen & Tap|கேட்டுத் தேர்ந்தெடு|सुनकर चुनें|കേട്ട് തിരഞ്ഞെടുക്കൂ",
  book: "Mistake notebook|தவறுகள்|गलतियों की कॉपी|തെറ്റുകളുടെ പുസ്തകം",
  alphabet: "Kannada alphabet|கன்னட எழுத்துகள்|कन्नड़ वर्णमाला|കന്നഡ അക്ഷരങ്ങൾ",
  trace: "Trace Master|எழுதிப் பழகு|लिखने का अभ्यास|എഴുത്തുപരിശീലനം",
  vocab: "Vocabulary|சொற்கள்|शब्दावली|പദാവലി",
  talk: "Conversation|உரையாடல்|बातचीत|സംഭാഷണം",
  share: "Share a card|அட்டையைப் பகிர்|कार्ड साझा करें|കാർഡ് പങ്കിടൂ",
  phrases: "Useful phrases|பயனுள்ள வாக்கியங்கள்|उपयोगी वाक्य|ഉപയോഗമുള്ള വാക്യങ്ങൾ",
};
export type Page = keyof typeof labels;
export const worlds = [
  "Auto ride|ஆட்டோ பயணம்|ऑटो की सवारी|ഓട്ടോ യാത്ര",
  "IT office|அலுவலகம்|आईटी दफ़्तर|ഐടി ഓഫീസ്",
  "Market|சந்தை|बाज़ार|ചന്ത",
  "", // Retired scenario. Preserve the saved ID for City bus.
  "City bus|நகரப் பேருந்து|सिटी बस|സിറ്റി ബസ്",
];
export const langs = ["English", "தமிழ்", "हिन्दी", "മലയാളം"];
export function day() {
  const d = new Date();
  return Math.floor(
    Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000,
  );
}
type RecordDay = { xp: number; events: string[] };
const initial = {
  lang: 0,
  name: "",
  goal: 5,
  reason: 0,
  level: 0,
  start: day(),
  ready: false,
  days: {} as Record<number, RecordDay>,
  errors: {} as Record<string, number>,
  sound: false,
  englishHelp: true,
};
type Data = typeof initial;
let muted = localStorage.getItem("swalpa-audio-enabled") !== "true";
let audio: HTMLAudioElement | undefined,
  ac: AudioContext | undefined,
  serial = 0;
export function stop() {
  serial++;
  audio?.pause();
}
export async function playClip(url: string, rate = 1) {
  if (muted) return;
  stop();
  const clip = new Audio(url);
  audio = clip;
  clip.playbackRate = rate;
  await clip.play();
  return clip;
}
const lessonVoice = new SarvamAIProvider().textToSpeech;
export function say(s: string, rate = 1, onPlay?: () => void) {
  stop();
  if (muted) return;
  const id = serial;
  const failed = () => {
    if (id === serial) window.dispatchEvent(new Event("lesson-silent"));
  };
  function play(url: string) {
    if (id !== serial || muted) return;
    audio = new Audio(url);
    audio.playbackRate = rate;
    audio
      .play()
      .then(() => {
        if (id === serial) onPlay?.();
      })
      .catch(failed);
  }
  const local = presetAudio(s);
  if (local) return play(local);
  void lessonVoice.synthesize(s,"kn").then(({audioUrl})=>audioUrl?play(audioUrl):failed()).catch(failed);
}
export function tone(hz = 600) {
  if (muted || !window.AudioContext) return;
  ac ??= new AudioContext();
  const osc = ac.createOscillator(),
    gain = ac.createGain();
  osc.frequency.value = hz;
  osc.connect(gain).connect(ac.destination);
  gain.gain.value = 0.075;
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.18);
  osc.start();
  osc.stop(ac.currentTime + 0.2);
}
export const mix = <T,>(a: T[]) => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
export function useModel() {
  const [d, set] = useState<Data>(() => {
    const saved: Data = {
      ...initial,
      ...JSON.parse(localStorage.getItem("swalpa-1") || "null"),
      sound: !muted,
    };
    // Retire obsolete notebook links without changing earned XP or other records.
    delete saved.errors.story0;
    delete saved.errors.talk3;
    return saved;
  });
  const [stack, path] = useState<Page[]>(["home"]),
    [index, select] = useState(0),
    [reward, toast] = useState(""),
    [today, tick] = useState(day);
  useEffect(() => {
    const error = () =>
      toast("Sarvam voice unavailable. Check your connection and try again.");
    const storageNotice = () =>
      toast("Could not save progress. Check browser storage.");
    window.addEventListener("lesson-storage", storageNotice);
    const mutedNotice = () => toast("Turn on sound at the top to listen");
    window.addEventListener("lesson-muted", mutedNotice);
    window.addEventListener("lesson-silent", error);
    return () => {
      window.removeEventListener("lesson-storage", storageNotice);
      window.removeEventListener("lesson-muted", mutedNotice);
      window.removeEventListener("lesson-silent", error);
    };
  }, []);
  const page = stack.at(-1)!;
  const update = (p: Partial<Data>) => {
    if (p.sound !== undefined) {
      muted = !p.sound;
      localStorage.setItem("swalpa-audio-enabled", String(p.sound));
      if (muted) {
        stop();
        void ac?.suspend();
      } else void ac?.resume();
    }
    set((x) => ({ ...x, ...p }));
  };
  const t = (s: string) => s.split("|")[d.lang] || s.split("|")[0],
    tr = (r: string[]) => r[d.lang + 2];
  useEffect(() => {
    localStorage.setItem("swalpa-1", JSON.stringify(d));
    document.documentElement.lang = ["en", "ta", "hi", "ml"][d.lang];
  }, [d]);
  useEffect(() => {
    const id = setInterval(() => tick(day()), 15000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
    return stop;
  }, [page]);
  useEffect(() => {
    if (reward) {
      let id = setTimeout(() => toast(""), 2100);
      return () => clearTimeout(id);
    }
  }, [reward]);
  const sessionIndex = useRef(0),
    wordPracticeIndex = useRef(0),
    topicIndex = useRef(0);
  const go = (p: Page, i = 0) => {
    if (p === "wordPractice") wordPracticeIndex.current = i;
    if (p === "topic") topicIndex.current = i;
    if (p === "session") sessionIndex.current = i;
    select(i);
    path((a) =>
      Object.keys(labels).slice(0, 5).includes(p) ? [p] : [...a, p],
    );
  };
  const back = () => {
    if (stack.at(-2) === "wordPractice") select(wordPracticeIndex.current);
    if (stack.at(-2) === "topic") select(topicIndex.current);
    if (stack.at(-2) === "session") select(sessionIndex.current);
    if (page === "quiz" && stack.at(-2) === "topic")
      select(Math.floor(index / 100));
    path((a) => (a.length > 1 ? a.slice(0, -1) : ["home"]));
  };
  const records = Object.values(d.days),
    xp = records.reduce((a, b) => a + b.xp, 0),
    events = records.flatMap((x) => x.events),
    daily = d.days[today] || { xp: 0, events: [] };
  let streak = 0;
  while (d.days[today - (d.days[today] ? 0 : 1) - streak]) streak++;
  const miss = (s: string) => update({ errors: { ...d.errors, [s]: today } });
  function win(key: string, n = 10, resolve = key) {
    const errors = { ...d.errors };
    delete errors[resolve];
    update({
      errors,
      days: {
        ...d.days,
        [today]: { xp: daily.xp + n, events: [...daily.events, key] },
      },
    });
    if (d.sound) {
      tone();
      setTimeout(() => tone(900), 125);
    }
    toast("+" + n + " XP");
    confetti({
      particleCount: 48,
      spread: 85,
      origin: { y: 0.68 },
      disableForReducedMotion: true,
      colors: ["#ff85b3", "#ffca45", "#45c98b", "#a78bfa"],
    });
  }
  const week = [
    ["stickers", 0],
    ["match", 0],
    ["trace", 0],
    ["talk", 0],
    ["listen", 0],
    ["talk", 2],
    ["talk", 4],
  ] as [Page, number][];
  if (d.reason === 2) week[3][1] = 1;
  if (d.reason === 3 || d.level === 3) [week[0], week[2]] = [week[2], week[0]];
  else if (d.level > 0 || d.reason === 1)
    [week[0], week[3]] = [week[3], week[0]];
  const current = week[Math.max(0, (today - d.start) % 7)];
  return {
    d,
    update,
    t,
    tr,
    go,
    page,
    back,
    index,
    select,
    reward,
    today,
    xp,
    streak,
    daily,
    events,
    miss,
    win,
    week,
    current,
  };
}
export const Context = createContext<ReturnType<typeof useModel>>(null!);
export const useApp = () => useContext(Context);
export function Voice({ s, slow = false }: { s: string; slow?: boolean }) {
  const { t, d } = useApp();
  return (
    <button
      className="round"
      aria-label={t("Listen|கேள்|सुनें|കേൾക്കൂ") + (slow ? " 0.7×" : "")}
      onClick={() => {
        if (!d.sound) window.dispatchEvent(new Event("lesson-muted"));
        else say(s, slow ? 0.7 : 1);
      }}
    >
      {slow ? "0.7×" : <Volume2 size={21} />}
    </button>
  );
}
export function Bird({ size = 120 }: { size?: number }) {
  return (
    <img
      className="bird"
      style={{ width: size }}
      src="/bird.webp"
      alt="Chinnu"
    />
  );
}
export function Flower({ color = "#ffca45" }: { color?: string }) {
  return (
    <svg viewBox="-50 -50 100 100" className="flower" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <ellipse
          key={i}
          rx="13"
          ry="25"
          cy="-24"
          fill={color}
          transform={"rotate(" + 45 * i + ")"}
        />
      ))}
      <circle r="16" fill={color === "#ffca45" ? "#ff7849" : "#ffca45"} />
    </svg>
  );
}
