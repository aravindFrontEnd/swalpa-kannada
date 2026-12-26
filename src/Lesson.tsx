import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Turtle, Volume2 } from "lucide-react";
import { sarvam } from "./ai/sarvam";
import { labels, say, stop, useApp, worlds } from "./core";
import { book, record } from "./learning";
import {
  checkSpoken,
  isTarget,
  lessons,
  nextLesson,
  type Step,
} from "./lessons";
import { meaning } from "./translations";
import { Round } from "./Practice";
import { VoiceChatRecorder } from "./VoiceChatRecorder";

const texts = {
  next: "Next|அடுத்து|आगे|അടുത്തത്",
  listen: "Listen|கேள்|सुनें|കേൾക്കൂ",
  slow: "Slowly|மெதுவாக|धीरे|പതുക്കെ",
  skip: "Skip speaking|பேசாமல் தொடர்|बिना बोले आगे|പറയാതെ തുടരൂ",
  again: "Say it again|மீண்டும் சொல்|फिर बोलें|വീണ്ടും പറയൂ",
  say: "Say it in Kannada|கன்னடத்தில் சொல்|कन्नड़ में बोलें|കന്നഡയിൽ പറയൂ",
};
/** Learn a word with its picture, meet it in a sentence, then say the sentence. */
export function Lesson({ id }: { id: number }) {
  const { t, go } = useApp();
  const all = useState(() => lessons(id))[0];
  const [set, setSet] = useState(() => nextLesson(all, book()));
  const [pos, setPos] = useState(0),
    [said, setSaid] = useState<string[]>([]),
    [quiz, setQuiz] = useState(false);
  const steps = all[set];
  function begin(next: number) {
    stop();
    setSet(next);
    setPos(0);
    setSaid([]);
  }
  if (quiz)
    return (
      <Round
        rows={steps.map((step) => step.word)}
        all={steps.map((step) => step.word)}
        label={t(worlds[id])}
        quiz
        done={() => setQuiz(false)}
      />
    );
  if (pos >= steps.length)
    return (
      <section className="paper drill lesson">
        <h3>
          {t("Well done!|அருமை!|शाबाश!|കൊള്ളാം!")}{" "}
          {t(
            "Sentences you said|நீங்கள் சொன்ன வாக்கியங்கள்|आपके बोले वाक्य|നിങ്ങൾ പറഞ്ഞ വാക്യങ്ങൾ",
          )}
          : {said.length}/{steps.length}
        </h3>
        <ul className="lesson-list">
          {steps.map(({ word, sentence }) => (
            <li key={word[0]}>
              <span lang="kn">{sentence[0]}</span>
              {said.includes(word[0]) && <Check size={20} aria-label="Said" />}
            </li>
          ))}
        </ul>
        <button className="cta" onClick={() => go("arcade", id)}>
          {t(labels.arcade)} · {t(worlds[id])} <ArrowRight />
        </button>
        <button className="choice" onClick={() => setQuiz(true)}>
          {t(
            "Quick quiz on these words|இந்தச் சொற்களில் சிறு வினாடி வினா|इन शब्दों की छोटी क्विज़|ഈ വാക്കുകളുടെ ചെറിയ ക്വിസ്",
          )}
        </button>
        {set + 1 < all.length && (
          <button className="choice" onClick={() => begin(set + 1)}>
            {t("Learn new words|புதிய சொற்கள்|नए शब्द सीखें|പുതിയ വാക്കുകൾ")}
          </button>
        )}
        <button className="choice" onClick={() => begin(set)}>
          {t("Start again|மீண்டும் தொடங்கு|फिर से शुरू करें|വീണ്ടും തുടങ്ങൂ")}
        </button>
      </section>
    );
  return (
    <Teach
      key={set + "-" + pos}
      step={steps[pos]}
      title={`${t(worlds[id])} · ${pos + 1}/${steps.length}`}
      onSaid={() => {
        const word = steps[pos].word[0];
        record(word, "conversation", true);
        setSaid((old) => [...new Set([...old, word])]);
      }}
      next={() => {
        stop();
        setPos(pos + 1);
      }}
    />
  );
}

function Picture({ step }: { step: Step }) {
  const [ready, setReady] = useState(false);
  return (
    <div className="lesson-picture">
      {!ready && <span aria-hidden="true">{step.emoji}</span>}
      <img
        src={step.picture}
        alt=""
        hidden={!ready}
        onLoad={() => setReady(true)}
      />
    </div>
  );
}

function Teach({
  step,
  title,
  onSaid,
  next,
}: {
  step: Step;
  title: string;
  onSaid: () => void;
  next: () => void;
}) {
  const { d, t, update } = useApp();
  const [recording, setRecording] = useState(false),
    [checking, check] = useState(false),
    [error, setError] = useState(""),
    [result, setResult] = useState<ReturnType<typeof checkSpoken>>();
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const row = step.sentence;
  useEffect(() => {
    if (d.sound) void say(row[0]);
    return stop;
  }, []);
  function listen(text: string, rate = 1) {
    if (!d.sound) update({ sound: true });
    void say(text, rate);
  }
  async function hear(audio: Blob) {
    check(true);
    try {
      const { text } = await sarvam.hear(audio);
      if (!alive.current) return;
      if (!text.trim())
        throw new Error("No words were heard. Speak a little closer.");
      const checked = checkSpoken(step, text);
      setResult(checked);
      if (checked.passed) onSaid();
    } catch (e) {
      if (alive.current) setError((e as Error).message);
    } finally {
      if (alive.current) check(false);
    }
  }
  const passed = !!result?.passed;
  return (
    <section className="paper drill lesson">
      <div className="warm-card">
        <p>{title}</p>
        <div className="word-pair">
          <Picture step={step} />
          <div>
            <h2 lang="kn">{step.word[0]}</h2>
            <p className="lesson-reading">{step.word[1]}</p>
            <h3>{meaning(step.word, d.lang)}</h3>
          </div>
          <button
            className="round"
            disabled={recording || checking}
            aria-label={t(texts.listen) + " · " + step.word[0]}
            data-quiet
            onClick={() => listen(step.word[0])}
          >
            <Volume2 size={20} />
          </button>
        </div>
        <h2 lang="kn">
          {row[0].split(/\s+/u).map((part, i) => {
            const heard = result?.words[i]?.heard;
            return (
              <Fragment key={i}>
                <span
                  className={
                    heard === false
                      ? "missed"
                      : isTarget(part, step.word[0])
                        ? "target"
                        : undefined
                  }
                >
                  {part}
                </span>{" "}
              </Fragment>
            );
          })}
        </h2>
        <p className="lesson-reading">{row[1]}</p>
        <h3>{meaning(row, d.lang)}</h3>
        <div className="lesson-listen">
          <button
            disabled={recording || checking}
            data-quiet
            onClick={() => listen(row[0])}
          >
            <Volume2 size={20} />
            {t(texts.listen)}
          </button>
          <button
            disabled={recording || checking}
            data-quiet
            onClick={() => listen(row[0], 0.7)}
          >
            <Turtle size={20} />
            {t(texts.slow)}
          </button>
        </div>
        {passed ? (
          <div role="status">
            <p className="lesson-pass">
              <Check size={22} /> {t("Passed!|தேர்ச்சி!|पास!|പാസായി!")}
            </p>
            <button data-quiet className="cta" onClick={next}>
              {t(texts.next)} <ArrowRight />
            </button>
          </div>
        ) : (
          <>
            {result && (
              <p role="status">
                {t(
                  "Almost! Try the underlined words again.|கிட்டத்தட்ட! அடிக்கோடிட்ட சொற்களை மீண்டும் சொல்லுங்கள்.|लगभग! रेखांकित शब्द फिर बोलिए।|ഏതാണ്ട് ശരി! അടിവരയിട്ട വാക്കുകൾ വീണ്ടും പറയൂ.",
                )}
              </p>
            )}
            {checking ? (
              <p role="status">
                {t(
                  "Checking your words…|உங்கள் சொற்களைச் சரிபார்க்கிறது…|आपके शब्द जाँचे जा रहे हैं…|നിങ്ങളുടെ വാക്കുകൾ പരിശോധിക്കുന്നു…",
                )}
              </p>
            ) : (
              <VoiceChatRecorder
                disabled={false}
                label={t(result ? texts.again : texts.say)}
                hint=""
                done="Done"
                onStart={() => {
                  stop();
                  setError("");
                  setRecording(true);
                }}
                onEnd={() => setRecording(false)}
                onAudio={hear}
              />
            )}
            {error && <p role="alert">{error}</p>}
            {!recording && !checking && (
              <button data-quiet className="lesson-skip" onClick={next}>
                {t(texts.skip)}
              </button>
            )}
          </>
        )}
      </div>
    </section>
  );
}
