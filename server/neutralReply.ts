// Only clean the character's speech. Never edit the learner's words, translation or examples.
const title = [
  "akkaa?|annaa?|sir|madam|ma['’]?am|brother|sister|didi|bhai(?:ya)?",
  "ಅಕ್ಕಾ?|ಅಣ್ಣಾ?|ಸರ್|ಸಾರ್|ಮೇಡಂ|ಮ್ಯಾಡಂ|ಮ್ಯಾಡಮ್|ಮೇಡಮ್|ತಮ್ಮ|ತಂಗಿ",
  "அக்கா|அண்ணா|சார்|மேடம்|தம்பி|தங்கை",
  "అక్కా?|అన్నా?|సార్|మేడం|ചേച്ചി|ചേട്ടാ|സാർ|മാഡം",
  "अक्का|अन्ना|दीदी|भैया|भाई|ताई|दादा|सर|मैडम|मॅडम",
  "দিদি|দাদা|স্যার|ম্যাডাম|બેન|ભાઈ|સર|મેડમ|ਵੀਰ ਜੀ|ਭੈਣ ਜੀ|ਸਰ|ਮੈਡਮ|ଭାଇ|ଦିଦି|ସାର୍|ମ୍ୟାଡାମ",
].join("|");
const start = String.raw`(^|[.!?।]\s+)`;
const opening = new RegExp(start + `(?:${title})[,،!，:]+\\s*`, "giu");
const afterGreeting = new RegExp(start + String.raw`(ಸರಿ|ಹೌದು|ಇಲ್ಲ|ಆಯ್ತು|ಆಗಲಿ|ನಮಸ್ಕಾರ|ಧನ್ಯವಾದಗಳು|ಸರಿ ಬಿಡಿ|சரி|ஆமா|இல்லை|வணக்கம்|நன்றி|yes|no|okay|ok|hello|thanks|thank you|sure|जी|हाँ|नहीं|ठीक है)[,،]?\s+(?:${title})(?=[,،.!?।]|$)`, "giu");
const closing = new RegExp(String.raw`[,،]\s*(?:${title})(?=[.!?।]|$)`, "giu");
// Speech transcripts often omit commas around direct address.
const beforeYou = new RegExp(start + String.raw`(?:${title})\s+(?=ನೀವು|ನಿಮಗೆ|ನಿಮ್ಮ|நீங்க|உங்களுக்கு|आप|you\b)`, "giu");
const afterRequest = new RegExp(String.raw`(ಬೇಕು|ಬೇಕಾ|ಕೊಡಲಿ|ಹೇಳಿ|ಬನ್ನಿ|ತಗೊಳ್ಳಿ|ಕೊಡಿ|ಇದೆ|வேணும்|சொல்லுங்க|வேணுமா|can I help you)\s+(?:${title})(?=[.!?।]|$)`, "giu");
export function neutralReply(text: string) {
  const cleaned = text
    .replace(afterGreeting, "$1$2")
    .replace(opening, "$1")
    .replace(beforeYou, "$1")
    .replace(afterRequest, "$1")
    .replace(closing, "")
    .trim();
  return cleaned && cleaned !== text ? cleaned.replace(/^[a-z]/, c => c.toUpperCase()) : text;
}
