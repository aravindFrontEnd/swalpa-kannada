import { lines, words } from '../content.ts';
import type { Phrase } from './contracts.ts';
export function phrase(row: string[]): Phrase {
  return { text: row[0], roman: row[1], meanings: { kn: row[0], en: row[2], ta: row[3], hi: row[4], ml: row[5] } };
}
export const library = [...lines, ...words].map(phrase);
// Reuse existing draft translations and offline audio IDs; native review pending.
export const autoSteps = [
  { prompt: phrase(lines[7]), expected: phrase(lines[8]), choices: [phrase(lines[2]), phrase(lines[8])] },
  { prompt: phrase(lines[9]), expected: phrase(lines[10]), choices: [phrase(lines[10]), phrase(lines[6])] },
  { prompt: phrase(lines[9]), expected: phrase(words.find(row => row[0] === 'ಹೌದು')!), choices: [phrase(words.find(row => row[0] === 'ಹೌದು')!), phrase(lines[0])] },
];
export const finalPrompt = phrase(lines[11]);
export const tips = {
  en: 'Use ಹೋಗಿ to request a destination politely and ದಯವಿಟ್ಟು when asking for the meter. Confirm the ₹100 fare with ಹೌದು (yes).',
  ta: 'செல்ல வேண்டிய இடத்தைக் கூற ಹೋಗಿ பயன்படுத்துங்கள். மீட்டர் கேட்கும்போது ದಯವಿಟ್ಟು சேருங்கள். ₹100 கட்டணத்தை ಹೌದು (ஆம்) என்று உறுதி செய்யுங்கள்.',
  hi: 'मंज़िल बताने के लिए ಹೋಗಿ और मीटर के लिए ದಯವಿಟ್ಟು कहें। ₹100 किराए की पुष्टि ಹೌದು (हाँ) से करें।',
  ml: 'ലക്ഷ്യസ്ഥാനം പറയാൻ ಹೋಗಿ ഉപയോഗിക്കുക. മീറ്റർ ചോദിക്കുമ്പോൾ ದಯವಿಟ್ಟು ചേർക്കുക. ₹100 കൂലി ಹೌದು (അതെ) എന്ന് ഉറപ്പിക്കുക.',
  kn: 'ಸ್ಥಳವನ್ನು ಹೇಳಿ, ಮೀಟರ್ ಹಾಕಲು ಕೇಳಿ, ನೂರು ರೂಪಾಯಿ ಎಂದು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.',
};
export const retryTips = {
  en: 'Compare the transcript with the suggested reply. Missing and extra words describe text differences, not pronunciation quality.',
  ta: 'பரிந்துரைக்கப்பட்ட பதிலுடன் உரையை ஒப்பிடுங்கள். விடுபட்ட மற்றும் கூடுதல் சொற்கள் உரை வேறுபாடுகள்; உச்சரிப்பு மதிப்பீடு அல்ல.',
  hi: 'सुझाए गए उत्तर से पाठ मिलाएँ। छूटे और अतिरिक्त शब्द पाठ के अंतर हैं; उच्चारण का मूल्यांकन नहीं।',
  ml: 'നിർദേശിച്ച മറുപടിയുമായി വാചകം താരതമ്യം ചെയ്യുക. വിട്ടുപോയതും അധികമുള്ളതുമായ വാക്കുകൾ ഉച്ചാരണ വിലയിരുത്തലല്ല.',
  kn: 'ಸೂಚಿಸಿದ ಉತ್ತರದೊಂದಿಗೆ ಹೋಲಿಸಿ. ಇದು ಉಚ್ಚಾರಣೆಯ ಮೌಲ್ಯಮಾಪನವಲ್ಲ.',
};
