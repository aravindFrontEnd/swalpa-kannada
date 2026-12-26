import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  MessageCircle,
  Plus,
  RotateCcw,
  Volume2,
} from "lucide-react";
import { useApp } from "../core";
import { reviewId, sendToReview } from "../learning";
import { recap, type Said } from "./recap";
import type { Turn } from "./ride";

export function ChatRecap({
  history,
  name,
  error,
  loading,
  onPlay,
  onContinue,
  onReset,
}: {
  history: Turn[];
  name: string;
  error: string;
  loading: string;
  onPlay: (kannada: string) => void;
  onContinue: () => void;
  onReset: () => void;
}) {
  const { t, go } = useApp();
  const { said, learn, missed, words, messages } = useMemo(
    () => recap(history),
    [history],
  );
  const [added, add] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);
  function phrase(item: Said, own: boolean) {
    return (
      <li key={item.kannada}>
        <div>
          {!own && <p className="recap-original">{item.original}</p>}
          <p className="kn-line" lang="kn">
            {item.kannada}
          </p>
          <p className="reading-line">{item.roman}</p>
        </div>
        <button
          aria-label={t("Listen|கேள்|सुनें|കേൾക്കൂ") + ": " + item.roman}
          disabled={!!loading}
          onClick={() => onPlay(item.kannada)}
        >
          <Volume2 size={21} />
        </button>
      </li>
    );
  }
  return (
    <>
      <div className="chat-stream recap">
        <h3 ref={title} tabIndex={-1}>
          {t("Chat recap|உரையாடல் சுருக்கம்|बातचीत का सार|സംഭാഷണ സംഗ്രഹം")}
        </h3>
        <p className="recap-count">
          <b>
            {said.length
              ? t(
                  "Kannada in action|கன்னடத்தில் பேசினீர்கள்|आपने कन्नड़ बोली|നിങ്ങൾ കന്നഡ സംസാരിച്ചു",
                )
              : t("Good start|நல்ல தொடக்கம்|अच्छी शुरुआत|നല്ല തുടക്കം")}
          </b>
          {" · "}
          {t("Messages|செய்திகள்|संदेश|സന്ദേശങ്ങൾ")}: {messages}
        </p>
        {learn.length > 0 && (
          <section>
            <h4>
              {t(
                "Try these in Kannada next time|அடுத்த முறை இவற்றைக் கன்னடத்தில் சொல்லுங்கள்|अगली बार इन्हें कन्नड़ में कहें|അടുത്ത തവണ ഇവ കന്നഡയിൽ പറയൂ",
              )}
            </h4>
            <ul>{learn.map((item) => phrase(item, false))}</ul>
          </section>
        )}
        {said.length > 0 && (
          <section>
            <h4>
              {t(
                "You said these in Kannada|இவற்றைக் கன்னடத்தில் சொன்னீர்கள்|आपने ये कन्नड़ में कहा|നിങ്ങൾ ഇവ കന്നഡയിൽ പറഞ്ഞു",
              )}
            </h4>
            <ul>{said.map((item) => phrase(item, true))}</ul>
          </section>
        )}
        {words.length > 0 && (
          <section>
            <h4>
              {t(
                "Lesson words you used|நீங்கள் பயன்படுத்திய பாடச் சொற்கள்|आपके इस्तेमाल किए पाठ के शब्द|നിങ്ങൾ ഉപയോഗിച്ച പാഠത്തിലെ വാക്കുകൾ",
              )}
            </h4>
            <p className="recap-words" lang="kn">
              {words.map((word) => (
                <span key={word}>{word}</span>
              ))}
            </p>
          </section>
        )}
        {missed.length > 0 && (
          <section>
            <h4>
              {name}{" "}
              {t(
                "didn’t catch these|இவற்றைப் புரிந்துகொள்ளவில்லை|इन्हें समझ नहीं पाए|ഇവ മനസ്സിലാക്കിയില്ല",
              )}
            </h4>
            <ul>
              {missed.map((text) => (
                <li key={text}>
                  <p>{text}</p>
                </li>
              ))}
            </ul>
            <p>
              {t(
                "Try a shorter sentence about the scene.|சூழல் பற்றிச் சிறிய வாக்கியமாகச் சொல்லிப் பாருங்கள்.|इस स्थिति के बारे में छोटा वाक्य बोलकर देखें।|ഈ സാഹചര്യത്തെക്കുറിച്ച് ചെറിയ വാക്യം പറഞ്ഞുനോക്കൂ.",
              )}
            </p>
          </section>
        )}
      </div>
      <div className="composer recap-actions">
        {error && <p role="alert">{error}</p>}
        {learn.length > 0 &&
          (added ? (
            <>
              <p role="status">
                <Check size={18} />{" "}
                {t(
                  "Added to your review|மீள்பயிற்சியில் சேர்க்கப்பட்டது|दोहराने की सूची में जोड़ा गया|ആവർത്തനത്തിൽ ചേർത്തു",
                )}
              </p>
              <button className="cta" onClick={() => go("session", reviewId)}>
                {t("Review now|இப்போது பயிற்சி செய்|अभी दोहराएँ|ഇപ്പോൾ ആവർത്തിക്കൂ")}
                <ArrowRight size={20} />
              </button>
            </>
          ) : (
            <button
              className="cta"
              onClick={() =>
                add(
                  sendToReview(
                    learn.map((s) => [s.kannada, s.roman, s.original]),
                  ),
                )
              }
            >
              <Plus size={20} />
              {t(
                "Add to review|மீள்பயிற்சியில் சேர்|दोहराने में जोड़ें|ആവർത്തനത്തിൽ ചേർക്കൂ",
              )}{" "}
              · {learn.length}
            </button>
          ))}
        <div className="other-actions">
          <button onClick={onContinue}>
            <MessageCircle size={21} />
            {t("Keep talking|தொடர்ந்து பேசு|बात जारी रखें|സംസാരം തുടരൂ")}
          </button>
          <button onClick={onReset}>
            <RotateCcw size={19} />
            {t("Start again|மீண்டும் தொடங்கு|फिर से शुरू करें|വീണ്ടും തുടങ്ങൂ")}
          </button>
        </div>
      </div>
    </>
  );
}
