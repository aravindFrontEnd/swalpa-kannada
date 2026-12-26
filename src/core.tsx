import { createContext, useContext, useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import { sarvam } from "./ai/sarvam";
import { presetAudio } from "./lessonAudio";
import { htmlLang, label, menuNames, menuTongues } from "./translations";

export const labels = {
  home: "Home|முகப்பு|होम|ഹോം",
  settings: "Settings|அமைப்புகள்|सेटिंग|ക്രമീകരണങ്ങൾ",
  arcade: "Conversation|உரையாடல்|बातचीत|സംഭാഷണം",
  snap: "Snap & learn|படம் எடுத்துக் கற்றுக்கொள்|फ़ोटो से सीखें|ഫോട്ടോയിൽ നിന്ന് പഠിക്കൂ",
  board: "Leaderboard|தரவரிசை|लीडरबोर्ड|ലീഡർബോർഡ്",
  session: "Warm-up|சொல் பயிற்சி|शब्द अभ्यास|വാക്ക് പരിശീലനം",
};
export type Page = keyof typeof labels;
/** Place names, by conversation. */
export const worlds: Record<number, string> = {
  0: "Auto ride|ஆட்டோ பயணம்|ऑटो की सवारी|ഓട്ടോ യാത്ര",
  1: "IT office|அலுவலகம்|आईटी दफ़्तर|ഐടി ഓഫീസ്",
  2: "Market|சந்தை|बाज़ार|ചന്ത",
  4: "City bus|நகரப் பேருந்து|सिटी बस|സിറ്റി ബസ്",
  5: "School|பள்ளி|स्कूल|സ്കൂൾ",
  6: "Doctor’s clinic|மருத்துவமனை|डॉक्टर का क्लिनिक|ഡോക്ടറുടെ ക്ലിനിക്",
};

let muted = localStorage.getItem("swalpa-audio-enabled") === "false";
let audio: HTMLAudioElement | undefined,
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
/** Play a Kannada warm-up word: the bundled clip, or Sarvam when it is new. */
export async function say(text: string, rate = 1, onPlay?: () => void) {
  stop();
  if (muted) return;
  const id = serial;
  try {
    const url = presetAudio(text) ?? (await sarvam.speak(text)).audioUrl;
    if (id !== serial) return;
    await playClip(url, rate);
    onPlay?.();
  } catch {
    if (id === serial) window.dispatchEvent(new Event("lesson-silent"));
  }
}
export function mix<T>(items: T[]) {
  const list = items.slice();
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

type Data = { lang: number; sound: boolean; playful: boolean; taps: boolean };
function restore(): Data {
  let lang = 0, playful = true, taps = true;
  try {
    const saved = JSON.parse(localStorage.getItem("swalpa-1") || "{}");
    lang = saved.lang;
    playful = saved.playful !== false;
    taps = saved.taps !== false;
  } catch {
    /* Start again with English menus. */
  }
  return { lang: menuNames[lang] ? lang : 0, sound: !muted, playful, taps };
}
export function useModel() {
  const [d, set] = useState(restore);
  const [stack, path] = useState<{ page: Page; index: number }[]>([
    { page: "home", index: 0 },
  ]);
  const [notice, show] = useState("");
  const { page, index } = stack.at(-1)!;
  useEffect(() => {
    const messages = {
      "lesson-silent": "Sarvam voice unavailable. Check your connection.",
      "lesson-storage": "Could not save. Check browser storage.",
      "lesson-muted": "Turn on sound at the top to listen.",
    };
    const end = new AbortController();
    for (const [name, message] of Object.entries(messages))
      window.addEventListener(name, () => show(message), {
        signal: end.signal,
      });
    return () => end.abort();
  }, []);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => show(""), 2600);
    return () => clearTimeout(id);
  }, [notice]);
  useEffect(() => {
    localStorage.setItem("swalpa-1", JSON.stringify({ lang: d.lang, playful: d.playful, taps: d.taps }));
    document.documentElement.lang = htmlLang(menuTongues[d.lang]);
  }, [d.lang, d.playful, d.taps]);
  useEffect(() => {
    window.scrollTo(0, 0);
    return stop;
  }, [stack]);
  function update(change: Partial<Data>) {
    if (change.sound !== undefined) {
      muted = !change.sound;
      localStorage.setItem("swalpa-audio-enabled", String(change.sound));
      if (muted) stop();
    }
    set((old) => ({ ...old, ...change }));
  }
  const pick = (text: string) => label(text, d.lang);
  return {
    d,
    update,
    page,
    index,
    notice,
    t: pick,
    go: (page: Page, index = 0) =>
      path((old) =>
        page === "home" ? [{ page, index }] : [...old, { page, index }],
      ),
    back: () =>
      path((old) =>
        old.length > 1 ? old.slice(0, -1) : [{ page: "home", index: 0 }],
      ),
  };
}
export const Context = createContext<ReturnType<typeof useModel>>(null!);
export const useApp = () => useContext(Context);

export function Voice({ s }: { s: string }) {
  const { t, d } = useApp();
  return (
    <button
      className="round"
      aria-label={t("Listen|கேள்|सुनें|കേൾക്കൂ")}
      onClick={() => {
        if (d.sound) void say(s);
        else window.dispatchEvent(new Event("lesson-muted"));
      }}
    >
      <Volume2 size={21} />
    </button>
  );
}
