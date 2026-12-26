import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Camera, Check, ImageUp, Plus, RotateCcw, Volume2, X } from "lucide-react";
import { sarvam, type Lesson } from "./ai/sarvam";
import { labels, playClip, stop, useApp } from "./core";
import { sendToReview } from "./learning";
import { menuTongues } from "./translations";
import { VoiceChatRecorder } from "./VoiceChatRecorder";
import { SayIt } from "./arcade/SayIt";
import { Match } from "./arcade/Match";
import type { Practice } from "./arcade/ride";
import "./snap.css";

const modes = {
  thing: {
    name: "A thing|ஒரு பொருள்|कोई चीज़|ഒരു സാധനം",
    hint: "Photograph anything. Learn to say it in Kannada.|எதையும் படம் எடுங்கள். கன்னடத்தில் சொல்லக் கற்றுக்கொள்ளுங்கள்.|किसी भी चीज़ की फ़ोटो लें। उसे कन्नड़ में कहना सीखें।|എന്തിന്റെയും ഫോട്ടോ എടുക്കൂ. കന്നഡയിൽ പറയാൻ പഠിക്കൂ.",
    busy: "Looking at your photo…|உங்கள் படத்தைப் பார்க்கிறது…|आपकी फ़ोटो देखी जा रही है…|നിങ്ങളുടെ ഫോട്ടോ നോക്കുന്നു…",
  },
  sign: {
    name: "A sign|ஒரு பலகை|कोई बोर्ड|ഒരു ബോർഡ്",
    hint: "Photograph a Kannada sign or menu. Find out what it says.|கன்னடப் பலகை அல்லது மெனுவைப் படம் எடுங்கள். அது என்ன சொல்கிறது என்று அறியுங்கள்.|कन्नड़ बोर्ड या मेन्यू की फ़ोटो लें। जानें उस पर क्या लिखा है।|കന്നഡ ബോർഡിന്റെയോ മെനുവിന്റെയോ ഫോട്ടോ എടുക്കൂ. അതിൽ എന്താണെന്ന് അറിയൂ.",
    busy: "Reading the Kannada…|கன்னடத்தைப் படிக்கிறது…|कन्नड़ पढ़ी जा रही है…|കന്നഡ വായിക്കുന്നു…",
  },
  story: {
    name: "My day|என் நாள்|मेरा दिन|എന്റെ ദിവസം",
    hint: "Talk about your day in any language. Learn to tell it in Kannada.|எந்த மொழியிலும் உங்கள் நாளைப் பற்றிப் பேசுங்கள். அதைக் கன்னடத்தில் சொல்லக் கற்றுக்கொள்ளுங்கள்.|किसी भी भाषा में अपने दिन के बारे में बताएँ। उसे कन्नड़ में कहना सीखें।|ഏത് ഭാഷയിലും നിങ്ങളുടെ ദിവസത്തെക്കുറിച്ച് പറയൂ. അത് കന്നഡയിൽ പറയാൻ പഠിക്കൂ.",
    busy: "Listening to your story…|உங்கள் கதையைக் கேட்கிறது…|आपकी बात सुनी जा रही है…|നിങ്ങളുടെ കഥ കേൾക്കുന്നു…",
  },
};
type Mode = keyof typeof modes;

/** Shrinks a photo so it uploads quickly. Drawing it again also drops its location. */
async function shrink(source: CanvasImageSource, width: number, height: number) {
  const scale = Math.min(1, 1600 / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const paint = canvas.getContext("2d")!;
  paint.fillStyle = "#fff";
  paint.fillRect(0, 0, canvas.width, canvas.height);
  paint.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

/** Turn a photo or the learner's day into Kannada lines to say. */
export function Snap() {
  const { t, d } = useApp();
  const [mode, setMode] = useState<Mode>("thing"),
    [photo, setPhoto] = useState(""),
    [live, setLive] = useState(false),
    [busy, setBusy] = useState(false),
    [recording, setRecording] = useState(false),
    [error, setError] = useState(""),
    [result, setResult] = useState<Lesson>();
  // A result that arrives after the learner has moved on is ignored.
  const turn = useRef(0);
  useEffect(
    () => () => {
      turn.current++;
    },
    [],
  );
  function clear() {
    turn.current++;
    stop();
    setPhoto("");
    setLive(false);
    setBusy(false);
    setError("");
    setResult(undefined);
  }
  async function learn(load: () => Promise<Lesson>) {
    const id = ++turn.current;
    stop();
    setBusy(true);
    setError("");
    try {
      const next = await load();
      if (id === turn.current) setResult(next);
    } catch (e) {
      if (id === turn.current) setError((e as Error).message);
    } finally {
      if (id === turn.current) setBusy(false);
    }
  }
  const into = menuTongues[d.lang];
  function send(image: string) {
    setLive(false);
    setPhoto(image);
    if (mode !== "story")
      void learn(() => (mode === "sign" ? sarvam.sign : sarvam.snap)(image, into));
  }
  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) await open(file);
  }
  async function open(file: Blob) {
    setError("");
    try {
      const picture = await createImageBitmap(file);
      send(await shrink(picture, picture.width, picture.height));
      picture.close();
    } catch {
      setError("This photo could not be opened. Try a JPG or PNG.");
    }
  }
  const { hint, busy: waiting } = modes[mode];
  return (
    <section className="paper drill snap">
      <div className="skill-switch" role="group" aria-label={t(labels.snap)}>
        {(Object.keys(modes) as Mode[]).map((id) => (
          <button
            key={id}
            aria-pressed={mode === id}
            disabled={recording}
            onClick={() => {
              clear();
              setMode(id);
            }}
          >
            {t(modes[id].name)}
          </button>
        ))}
      </div>
      {!result && <p>{t(hint)}</p>}
      {photo && <img className="snap-photo" src={photo} alt="Your photo" />}
      {busy ? (
        <p role="status">{t(waiting)}</p>
      ) : result ? (
        <Learned result={result} mode={mode} again={clear} />
      ) : mode === "story" ? (
        <VoiceChatRecorder
          disabled={false}
          label={t(modes.story.name)}
          done="Done"
          onStart={() => {
            stop();
            setError("");
            setRecording(true);
          }}
          onEnd={() => setRecording(false)}
          onAudio={(audio) => learn(() => sarvam.story(audio, into))}
        />
      ) : live ? (
        <Viewfinder
          onPhoto={send}
          onClose={(problem = "") => {
            setLive(false);
            setError(problem);
          }}
        />
      ) : (
        <>
          <button
            className="cta"
            onClick={() => {
              setPhoto("");
              setError("");
              setLive(true);
            }}
          >
            <Camera />{" "}
            {t("Open camera|கேமராவைத் திற|कैमरा खोलें|ക്യാമറ തുറക്കൂ")}
          </button>
          <label className="choice snap-file">
            <ImageUp size={20} />{" "}
            {t("Choose a photo|படத்தைத் தேர்ந்தெடு|फ़ोटो चुनें|ഫോട്ടോ തിരഞ്ഞെടുക്കൂ")}
            <input type="file" accept="image/*" onChange={pick} />
          </label>
          {mode === "sign" && !photo && (
            <button
              className="sample-sign"
              onClick={async () => {
                const sample = await fetch("/sample-sign.jpg").catch(() => undefined);
                if (sample?.ok) await open(await sample.blob());
                else setError("The sample could not be opened. Choose a photo instead.");
              }}
            >
              <img src="/sample-sign.jpg" alt="" />
              {t("Try this sample sign|இந்த மாதிரிப் பலகையை முயன்று பாருங்கள்|यह नमूना बोर्ड आज़माएँ|ഈ മാതൃകാ ബോർഡ് പരീക്ഷിക്കൂ")}
            </button>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {!result && !live && (
        <small>
          {t(
            "Your photo or recording goes to Sarvam to be read. Swalpa does not keep it.|உங்கள் படம் அல்லது பதிவு படிப்பதற்காக Sarvam-க்கு அனுப்பப்படும். Swalpa அதை வைத்துக்கொள்ளாது.|आपकी फ़ोटो या रिकॉर्डिंग पढ़ने के लिए Sarvam को जाती है। Swalpa उसे नहीं रखता।|നിങ്ങളുടെ ഫോട്ടോയോ റെക്കോർഡിംഗോ വായിക്കാൻ Sarvam-ലേക്ക് അയയ്ക്കും. Swalpa അത് സൂക്ഷിക്കില്ല.",
          )}
        </small>
      )}
    </section>
  );
}

function Viewfinder({
  onPhoto,
  onClose,
}: {
  onPhoto: (image: string) => void;
  onClose: (problem?: string) => void;
}) {
  const { t } = useApp();
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let media: MediaStream | undefined,
      left = false;
    const end = () => media?.getTracks().forEach((track) => track.stop());
    const open = navigator.mediaDevices
      ? navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 1600 } },
        })
      : Promise.reject(new Error("No camera"));
    open
      .then(async (stream) => {
        media = stream;
        if (left) return end();
        video.current!.srcObject = stream;
        await video.current!.play();
        setReady(true);
      })
      .catch((e: Error) => {
        end();
        if (!left)
          onClose(
            e.name === "NotAllowedError"
              ? "Camera access is blocked. Allow it in your browser, or choose a photo."
              : "The camera could not open. Choose a photo instead.",
          );
      });
    return () => {
      left = true;
      end();
    };
  }, []);
  return (
    <>
      <video ref={video} className="snap-photo" muted playsInline />
      <button
        className="cta"
        disabled={!ready}
        onClick={async () => {
          const { videoWidth, videoHeight } = video.current!;
          onPhoto(await shrink(video.current!, videoWidth, videoHeight));
        }}
      >
        <Camera /> {t("Take photo|படம் எடு|फ़ोटो लें|ഫോട്ടോ എടുക്കൂ")}
      </button>
      <button className="choice" onClick={() => onClose()}>
        <X size={18} /> {t("Back|திரும்பு|वापस|തിരികെ")}
      </button>
    </>
  );
}

function Learned({
  result,
  mode,
  again,
}: {
  result: Lesson;
  mode: Mode;
  again: () => void;
}) {
  const { t, d, update } = useApp();
  const { phrases, said, summary } = result;
  const into = menuTongues[d.lang];
  const [practice, setPractice] = useState<Record<number, Practice>>({}),
    // The line being said. Its own recorder must stay usable.
    [active, setActive] = useState(-1),
    [loading, setLoading] = useState(-1),
    [error, setError] = useState(""),
    [added, setAdded] = useState(false);
  const alive = useRef(0);
  useEffect(
    () => () => {
      alive.current = -1;
      stop();
    },
    [],
  );
  async function hear(i: number) {
    const id = ++alive.current;
    if (!d.sound) update({ sound: true });
    stop();
    setLoading(i);
    setError("");
    try {
      const { audioUrl } = await sarvam.speak(phrases[i].kn);
      if (alive.current === id) await playClip(audioUrl);
    } catch (e) {
      if (alive.current === id) setError((e as Error).message);
    } finally {
      if (alive.current === id) setLoading(-1);
    }
  }
  return (
    <div className="snap-result" role="status">
      {said && (
        <p>
          <b>{t("You said|நீங்கள் சொன்னது|आपने कहा|നിങ്ങൾ പറഞ്ഞത്")}:</b> {said}
        </p>
      )}
      {summary && (
        <p className="sign-says">
          <b>{t("What it says|இது சொல்வது|इस पर लिखा है|ഇതിൽ പറയുന്നത്")}:</b> {summary}
        </p>
      )}
      <h3>{t("Learn these|இவற்றைக் கற்றுக்கொள்|इन्हें सीखें|ഇവ പഠിക്കൂ")}</h3>
      <ol>
        {phrases.map((line, i) => (
          <li key={i} className={mode === "thing" && i === 0 ? "main" : ""}>
            <h2 lang="kn">{line.kn}</h2>
            <p className="lesson-reading">{line.roman}</p>
            <p>{line[into] ?? line.en}</p>
            <Match score={line.score} />
            <div className="lesson-listen">
              <button
                disabled={active >= 0 || loading === i}
                onClick={() => void hear(i)}
              >
                <Volume2 size={20} />
                {t("Listen|கேள்|सुनें|കേൾക്കൂ")}
              </button>
            </div>
            <SayIt
              kannada={line.kn}
              practice={practice[i]}
              disabled={active >= 0 && active !== i}
              onActive={(on) => {
                if (on) {
                  alive.current++;
                  setLoading(-1);
                  stop();
                }
                setActive(on ? i : -1);
              }}
              onHeard={(done) => setPractice((old) => ({ ...old, [i]: done }))}
            />
          </li>
        ))}
      </ol>
      {error && <p role="alert">{error}</p>}
      <button
        className="choice"
        disabled={added}
        onClick={() =>
          setAdded(
            sendToReview(
              phrases.map((line) => [line.kn, line.roman, line[into] ?? line.en]),
            ),
          )
        }
      >
        {added ? <Check size={20} /> : <Plus size={20} />}{" "}
        {added
          ? t(
              "Added to your review|மீள்பயிற்சியில் சேர்க்கப்பட்டது|दोहराने की सूची में जोड़ा गया|ആവർത്തനത്തിൽ ചേർത്തു",
            )
          : t(
              "Add to review|மீள்பயிற்சியில் சேர்|दोहराने में जोड़ें|ആവർത്തനത്തിൽ ചേർക്കൂ",
            )}
      </button>
      <button className="cta" disabled={active >= 0} onClick={again}>
        <RotateCcw />{" "}
        {t("Try another|இன்னொன்றைப் பார்|एक और आज़माएँ|മറ്റൊന്ന് നോക്കൂ")}
      </button>
    </div>
  );
}
