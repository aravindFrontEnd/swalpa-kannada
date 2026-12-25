import {VoiceSetup} from "./PersonalVoice";
import { shareRows } from "./dailyDeck";
import { useState } from "react";
import { ArrowRight, ChevronRight, Download, Trophy } from "lucide-react";
import { Bird, Flower, labels, langs, Page, useApp, worlds } from "./core";
import { nextText } from "./games";
const reasons = [
  "New to Bengaluru|பெங்களூருக்கு புதிது|बेंगलुरु में नया हूँ|ബെംഗളൂരുവിൽ പുതുതാണ്",
  "Talk to locals|உள்ளூர் மக்களிடம் பேச|स्थानीय लोगों से बातचीत|നാട്ടുകാരോട് സംസാരിക്കാൻ",
  "For work|வேலைக்காக|काम के लिए|ജോലിക്ക്",
  "Read and write|படிக்கவும் எழுதவும்|पढ़ना और लिखना|വായിക്കാനും എഴുതാനും",
  "Movies|திரைப்படங்கள்|फ़िल्में|സിനിമകൾ",
  "Friends and family|நண்பர்கள், குடும்பம்|दोस्त और परिवार|സുഹൃത്തുക്കളും കുടുംബവും",
  "Just for fun|ஆர்வம்|शौक़|വിനോദം",
];
const levels = [
  "Beginner|ஆரம்பம்|शुरुआत|തുടക്കം",
  "I know a few words|சில சொற்கள் தெரியும்|कुछ शब्द आते हैं|കുറച്ച് വാക്കുകൾ അറിയാം",
  "I understand only|புரியும், பேச முடியாது|सिर्फ़ समझता हूँ|മനസ്സിലാകും",
  "I speak but can’t read|பேசுவேன், படிக்க முடியாது|बोलता हूँ, पढ़ नहीं पाता|സംസാരിക്കും, വായിക്കാനാവില്ല",
  "Intermediate|இடைநிலை|मध्यम|ഇടത്തരം",
];
export function Setup() {
  const { t, d, update, go } = useApp(),
    [step, set] = useState(0);
  const titles = [
    "Let’s learn Kannada|கன்னடம் கற்போம்|कन्नड़ सीखें|കന്നഡ പഠിക്കാം",
    "Teach me in…|கற்பிக்கும் மொழி|मेरी भाषा|പഠന ഭാഷ",
    "Why Kannada?|ஏன் கன்னடம்?|कन्नड़ क्यों?|എന്തിന് കന്നഡ?",
    "Your Kannada level|உங்கள் நிலை|आपका स्तर|നിങ്ങളുടെ നില",
    "Daily commitment|தினசரி நேரம்|रोज़ का समय|ദിവസേന സമയം",
  ];
  return (
    <section className="paper">
      <progress max="5" value={step + 1} />
      {!step ? (
        <div className="arrive">
          <Bird />
          <img src="/auto.webp" width="140" />
        </div>
      ) : (
        <Bird size={78} />
      )}
      <h2>
        {!step && "ನಮಸ್ಕಾರ! "}
        {t(titles[step])}
      </h2>
      {step === 0 ? (
        <input
          value={d.name}
          maxLength={16}
          placeholder={t(
            "Your name (optional)|பெயர் (விருப்பம்)|नाम (वैकल्पिक)|പേര് (ഐച്ഛികം)",
          )}
          onChange={(e) => update({ name: e.target.value })}
        />
      ) : (
        [
          [],
          langs,
          reasons,
          levels,
          [5, 10, 15, 30].map((x) => x + " min · " + x * 2 + " XP"),
        ][step].map((s, i) => (
          <button
            className={
              "choice " +
              ([0, d.lang, d.reason, d.level, [5, 10, 15, 30].indexOf(d.goal)][
                step
              ] === i
                ? "selected"
                : "")
            }
            key={s}
            onClick={() =>
              update({
                [["", "lang", "reason", "level", "goal"][step]]:
                  step === 4 ? [5, 10, 15, 30][i] : i,
              })
            }
          >
            {t(s)}
          </button>
        ))
      )}
      <div className="row">
        {step > 0 && (
          <button className="round" onClick={() => set(step - 1)}>
            ←
          </button>
        )}
        <button
          className="cta"
          onClick={() => {
            if (step < 4) set(step + 1);
            else {
              update({ ready: true });
              go("explore");
            }
          }}
        >
          {t(step === 4 ? labels.explore : nextText)} <ArrowRight />
        </button>
      </div>
    </section>
  );
}
const periods = [
  "Daily|தினம்|दिन|ദിവസം",
  "Weekly|வாரம்|सप्ताह|ആഴ്ച",
  "Monthly|மாதம்|महीना|മാസം",
  "Yearly|ஆண்டு|साल|വർഷം",
];
export function Goals() {
  const { d, week, current, t, today, go, daily } = useApp(),
    [period, set] = useState(0);
  const elapsed = today - d.start,
    start = today - (elapsed % [1, 7, 30, 365][period]);
  const days = Object.entries(d.days).filter(([k]) => +k >= start);
  const total = days.reduce((a, [, v]) => a + v.xp, 0);
  function mission([p, i]: [Page, number], day: number) {
    return (
      <button className="choice" key={day} onClick={() => go(p, i)}>
        {day - start + 1} · {t(p === "talk" ? worlds[i] : labels[p])}{" "}
        {d.days[day]?.events.includes(p + i) ? "✓" : "→"}
      </button>
    );
  }
  const goal = d.goal * 2;
  return (
    <section className="paper">
      <div className="periods">
        {periods.map((s, i) => (
          <button
            className={i === period ? "selected" : ""}
            key={s}
            onClick={() => set(i)}
          >
            {t(s)}
          </button>
        ))}
      </div>
      <h2>{total} XP</h2>
      {period === 0 ? (
        <>
          <progress max={goal} value={daily.xp} />
          <p>
            {daily.xp} / {goal} XP
          </p>
          {mission(current, today)}
        </>
      ) : period === 1 ? (
        week.map((a, i) => mission(a, start + i))
      ) : (
        <>
          <h3>
            {days.length} / {period === 2 ? 30 : 365}{" "}
            {t("active days|பயிற்சி நாட்கள்|सक्रिय दिन|സജീവ ദിനങ്ങൾ")}
          </h3>
          <div className={"garden " + (period === 3 ? "year" : "")}>
            {Array.from({ length: period === 2 ? 30 : 365 }, (_, i) => (
              <span
                key={i}
                title={new Date((start + i) * 86400000)
                  .toISOString()
                  .slice(0, 10)}
              >
                {d.days[start + i] ? <Flower color="#ff85b3" /> : i + 1}
              </span>
            ))}
          </div>
          <button className="cta" onClick={() => go(...current)}>
            {t(labels[current[0]])} →
          </button>
        </>
      )}
    </section>
  );
}
export function Profile() {
  const { d, go, xp, streak, events, t, update } = useApp();
  const badges = [
    ["10 XP", xp >= 10],
    ["100 XP", xp >= 100],
    [
      "✓",
      events.some((e) => e.startsWith("talk") || e === "auto-demo-complete"),
    ],
    ["7 🔥", streak >= 7],
  ] as const;
  return (
    <div className="narrow">
      <section className="paper">
        <Bird />
        <h2>{d.name || t(labels.profile)}</h2>
        <h3>
          {xp} XP · {streak} 🔥 · {events.length}{" "}
          {t("activities|பயிற்சிகள்|गतिविधियाँ|പരിശീലനങ്ങൾ")}
        </h3>
        <div className="row">
          {badges.map(([s, on]) => (
            <span className={"badge " + (on ? "earned" : "")} key={s}>
              <Trophy />
              {s}
            </span>
          ))}
        </div>
        <select
          value={d.lang}
          aria-label="Language"
          onChange={(e) => update({ lang: +e.target.value })}
        >
          {langs.map((s, i) => (
            <option key={s} value={i}>
              {s}
            </option>
          ))}
        </select>
        <VoiceSetup profile />
        {(["setup", "goals", "book", "share"] as Page[]).map((p) => (
          <button key={p} className="choice" onClick={() => go(p)}>
            {t(labels[p])} <ChevronRight size={16} />
          </button>
        ))}
        <small>
          {t(
            "Preview · Translations and synthetic audio await review.|முன்னோட்டம் · மொழிபெயர்ப்பும் செயற்கைக் குரலும் ஆய்வில் உள்ளன.|पूर्वावलोकन · अनुवाद और कृत्रिम आवाज़ की समीक्षा बाकी है।|പ്രിവ്യൂ · പരിഭാഷയും കൃത്രിമ ശബ്ദവും പരിശോധനയ്ക്ക് വിധേയമാണ്.",
          )}
        </small>
      </section>
    </div>
  );
}
export function Share() {
  const { index, t, tr, xp, streak } = useApp(),
    [height, size] = useState(1350),
    [id, pick] = useState(index),
    all = shareRows,
    r = all[id];
  async function save() {
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = height;
    const g = c.getContext("2d")!;
    const img = new Image();
    img.src = "/city.webp";
    await img.decode();
    await document.fonts.ready;
    g.fillStyle = "#22284F";
    g.fillRect(0, 0, 1080, height);
    g.fillStyle = "#fff8ec";
    g.beginPath();
    g.roundRect(55, 200, 970, height - 400, 55);
    g.fill();
    g.save();
    g.clip();
    g.drawImage(img, -260, height - 650, 1350, 450);
    g.restore();
    g.textAlign = "center";
    function text(s: string, y: number, n: number, color: string) {
      g.fillStyle = color;
      g.font = "800 " + n + "px Nunito Variable, Noto Sans Kannada, sans-serif";
      g.fillText(s, 540, y, 880);
    }
    text("✿ Swalpa", 136, 83, "#ffca45");
    text(r[0], height * 0.33, 136, "#22284F");
    text(r[1], height * 0.33 + 115, 62, "#6852ac");
    text(tr(r), height * 0.33 + 233, 72, "#22284F");
    text(xp + " XP   •   " + streak + " 🔥", height - 78, 52, "#fff8ec");
    const a = document.createElement("a");
    a.download = "Swalpa-" + height + ".png";
    a.href = c.toDataURL();
    a.click();
  }
  return (
    <section className="paper">
      <select
        aria-label="Word"
        value={id}
        onChange={(e) => pick(+e.target.value)}
      >
        {all.map((a, i) => (
          <option key={i} value={i}>
            {a[0]}
          </option>
        ))}
      </select>
      <h2>{r[0]}</h2>
      <h3>
        {r[1]} · {tr(r)}
      </h3>
      <img src="/city.webp" width="100%" />
      <div className="row">
        {[1350, 1920].map((h) => (
          <button
            key={h}
            className={"choice " + (height === h ? "selected" : "")}
            onClick={() => size(h)}
          >
            1080 × {h}
          </button>
        ))}
      </div>
      <button className="cta" onClick={save}>
        <Download />
        {t(labels.share)}
      </button>
    </section>
  );
}
