import { useRef } from "react";
import { createPortal } from "react-dom";
import { Camera, CassetteTape, CircleHelp, Mic, Sparkles, Trophy, Volume2, X } from "lucide-react";
import { labels, stop, useApp } from "./core";
import "./guide.css";

/** What to do, and the Sarvam products that make it work. */
const steps = [
  {
    icon: CassetteTape,
    title: "Pick a place|ஓர் இடத்தைத் தேர்வு செய்யுங்கள்|एक जगह चुनें|ഒരു സ്ഥലം തിരഞ്ഞെടുക്കൂ",
    text: "Each tape is a place in Bengaluru. Tap the stars to learn words.|ஒவ்வொரு கேசட்டும் பெங்களூரில் ஓர் இடம். சொற்களைக் கற்க நட்சத்திரங்களைத் தட்டுங்கள்.|हर कैसेट बेंगलुरु की एक जगह है। शब्द सीखने के लिए सितारों पर टैप करें।|ഓരോ കാസറ്റും ബെംഗളൂരുവിലെ ഒരു സ്ഥലമാണ്. വാക്കുകൾ പഠിക്കാൻ നക്ഷത്രങ്ങളിൽ തൊടൂ.",
  },
  {
    icon: Mic,
    title: "Start talking|பேசத் தொடங்குங்கள்|बात शुरू करें|സംസാരിച്ചു തുടങ്ങൂ",
    text: "Speak or type in your own language. You see it in Kannada, and get a reply. Allow the microphone when asked.|உங்கள் மொழியில் பேசுங்கள் அல்லது எழுதுங்கள். அது கன்னடத்தில் தெரியும், பதிலும் வரும். கேட்கும்போது மைக்கை அனுமதியுங்கள்.|अपनी भाषा में बोलें या लिखें। वह कन्नड़ में दिखेगा और जवाब भी मिलेगा। पूछने पर माइक की अनुमति दें।|നിങ്ങളുടെ ഭാഷയിൽ പറയൂ അല്ലെങ്കിൽ എഴുതൂ. അത് കന്നഡയിൽ കാണാം, മറുപടിയും കിട്ടും. ചോദിക്കുമ്പോൾ മൈക്ക് അനുവദിക്കൂ.",
    by: "Saaras · Sarvam 105B · Prism · Bulbul",
  },
  {
    icon: Trophy,
    title: "Say it in Kannada|கன்னடத்தில் சொல்லுங்கள்|कन्नड़ में बोलें|കന്നഡയിൽ പറയൂ",
    text: "Repeat the Kannada line aloud. Every word heard is a point on the leaderboard.|கன்னட வரியைச் சத்தமாகச் சொல்லுங்கள். கேட்கும் ஒவ்வொரு சொல்லுக்கும் தரவரிசையில் ஒரு புள்ளி.|कन्नड़ वाक्य ज़ोर से दोहराएँ। सुने गए हर शब्द पर लीडरबोर्ड में एक अंक।|കന്നഡ വരി ഉറക്കെ പറയൂ. കേൾക്കുന്ന ഓരോ വാക്കിനും ലീഡർബോർഡിൽ ഒരു പോയിന്റ്.",
    by: "Saaras",
  },
  {
    icon: Camera,
    title: labels.snap,
    text: "Photograph a thing or a Kannada sign to learn from it, or talk about your day.|ஒரு பொருளையோ கன்னடப் பலகையையோ படம் எடுத்துக் கற்றுக்கொள்ளுங்கள், அல்லது உங்கள் நாளைப் பற்றிப் பேசுங்கள்.|किसी चीज़ या कन्नड़ बोर्ड की फ़ोटो लेकर सीखें, या अपने दिन के बारे में बताएँ।|ഒരു സാധനത്തിന്റെയോ കന്നഡ ബോർഡിന്റെയോ ഫോട്ടോ എടുത്ത് പഠിക്കൂ, അല്ലെങ്കിൽ നിങ്ങളുടെ ദിവസത്തെക്കുറിച്ച് പറയൂ.",
    by: "Document AI · Token Factory · Dictate",
  },
  {
    icon: Volume2,
    title: "Hear your own voice|உங்கள் குரலைக் கேளுங்கள்|अपनी आवाज़ सुनें|നിങ്ങളുടെ ശബ്ദം കേൾക്കൂ",
    text: "Record 12 seconds once. Then hear your lines in Kannada, in your own voice.|ஒரு முறை 12 விநாடிகள் பதிவு செய்யுங்கள். பிறகு உங்கள் வரிகளை உங்கள் குரலிலேயே கன்னடத்தில் கேளுங்கள்.|एक बार 12 सेकंड रिकॉर्ड करें। फिर अपने वाक्य अपनी ही आवाज़ में कन्नड़ में सुनें।|ഒരിക്കൽ 12 സെക്കൻഡ് റെക്കോർഡ് ചെയ്യൂ. പിന്നെ നിങ്ങളുടെ വരികൾ സ്വന്തം ശബ്ദത്തിൽ കന്നഡയിൽ കേൾക്കൂ.",
    by: "Voice Cloning",
  },
  {
    icon: Sparkles,
    title: "See Sarvam at work|Sarvam எப்படி வேலை செய்கிறது|Sarvam को काम करते देखें|Sarvam എങ്ങനെ പ്രവർത്തിക്കുന്നു",
    text: "Under each reply, open the timeline to see what made it and how long it took.|ஒவ்வொரு பதிலின் கீழும், அதை எது உருவாக்கியது, எவ்வளவு நேரம் ஆனது என்று பாருங்கள்.|हर जवाब के नीचे देखें कि उसे किसने बनाया और कितना समय लगा।|ഓരോ മറുപടിയുടെയും താഴെ, അത് എന്തുണ്ടാക്കി, എത്ര സമയമെടുത്തു എന്ന് കാണൂ.",
  },
];

/** The button in the header, and the short guide it opens. */
export function Guide() {
  const { t, go } = useApp();
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  const title = t("How to use|எப்படிப் பயன்படுத்துவது|कैसे इस्तेमाल करें|എങ്ങനെ ഉപയോഗിക്കാം");
  return (
    <>
      <button
        className="guide-open"
        aria-label={title}
        onClick={() => {
          stop();
          dialog.current?.showModal();
        }}
      >
        <CircleHelp size={21} /> <span>{title}</span>
      </button>
      {createPortal(
      <dialog
        className="guide"
        ref={dialog}
        aria-labelledby="guide-title"
        // A tap outside the card closes it.
        onClick={(event) => event.target === event.currentTarget && close()}
      >
        <div>
          <button className="close" aria-label="Close" onClick={close}>
            <X size={20} />
          </button>
          <h2 id="guide-title">{title}</h2>
          <ol>
            {steps.map(({ icon: Icon, title, text, by }) => (
              <li key={title}>
                <Icon size={24} aria-hidden="true" />
                <div>
                  <h3>{t(title)}</h3>
                  <p>{t(text)}</p>
                  {by && <small>Sarvam AI: {by}</small>}
                </div>
              </li>
            ))}
          </ol>
          <button
            className="cta"
            onClick={() => {
              close();
              go("arcade", 0);
            }}
          >
            <Mic /> {t("Start talking|பேசத் தொடங்குங்கள்|बात शुरू करें|സംസാരിച്ചു തുടങ്ങൂ")}
          </button>
        </div>
      </dialog>,
      document.body,
      )}
    </>
  );
}
