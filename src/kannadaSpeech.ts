// Bulbul can omit digits in a Kannada fare. Expand only whole rupee amounts
// for speech, leaving the transcript, accounting and other languages intact.
const small = [
  "ಸೊನ್ನೆ",
  "ಒಂದು",
  "ಎರಡು",
  "ಮೂರು",
  "ನಾಲ್ಕು",
  "ಐದು",
  "ಆರು",
  "ಏಳು",
  "ಎಂಟು",
  "ಒಂಬತ್ತು",
  "ಹತ್ತು",
  "ಹನ್ನೊಂದು",
  "ಹನ್ನೆರಡು",
  "ಹದಿಮೂರು",
  "ಹದಿನಾಲ್ಕು",
  "ಹದಿನೈದು",
  "ಹದಿನಾರು",
  "ಹದಿನೇಳು",
  "ಹದಿನೆಂಟು",
  "ಹತ್ತೊಂಬತ್ತು",
];
const tens = [
  "",
  "",
  "ಇಪ್ಪತ್ತು",
  "ಮೂವತ್ತು",
  "ನಲವತ್ತು",
  "ಐವತ್ತು",
  "ಅರವತ್ತು",
  "ಎಪ್ಪತ್ತು",
  "ಎಂಬತ್ತು",
  "ತೊಂಬತ್ತು",
];
// Compound endings, e.g. ಇಪ್ಪತ್ತು + ಐದು → ಇಪ್ಪತ್ತೈದು.
const units = [
  "",
  "ೊಂದು",
  "ೆರಡು",
  "ಮೂರು",
  "ನಾಲ್ಕು",
  "ೈದು",
  "ಾರು",
  "ೇಳು",
  "ೆಂಟು",
  "ೊಂಬತ್ತು",
];
const hundreds = [
  "",
  "ನೂರು",
  "ಇನ್ನೂರು",
  "ಮುನ್ನೂರು",
  "ನಾನೂರು",
  "ಐನೂರು",
  "ಆರುನೂರು",
  "ಏಳುನೂರು",
  "ಎಂಟುನೂರು",
  "ಒಂಬೈನೂರು",
];

export function words(n: number): string {
  if (n < 20) return small[n];
  if (n < 100) {
    const base = tens[Math.floor(n / 10)];
    return n % 10 ? base.slice(0, -1) + units[n % 10] : base;
  }
  if (n < 1000) {
    const base = hundreds[Math.floor(n / 100)];
    return n % 100 ? base.slice(0, -1) + " " + words(n % 100) : base;
  }
  const base = words(Math.floor(n / 1000)) + " ಸಾವಿರ";
  return n % 1000 ? base + "ದ " + words(n % 1000) : base;
}

export function kannadaSpeech(text: string) {
  return text.replace(
    /(?<![\p{L}\p{M}\p{N}.,])(?:₹\s*)?([0-9೦-೯]{1,2},[0-9೦-೯]{3}|[0-9೦-೯]{1,5})(?![\p{N}]|[.,]\p{N})(\s*ರೂಪಾಯಿ|ಕ್ಕೆ)?/gu,
    (match: string, digits: string, unit?: string) => {
      if ((!unit || unit === "ಕ್ಕೆ") && !match.startsWith("₹")) return match;
      const amount = digits
        .replace(",", "")
        .replace(/[೦-೯]/gu, (d) => String(d.charCodeAt(0) - 0xce6));
      if (amount.length > 1 && amount.startsWith("0")) return match;
      return words(Number(amount)) + (unit === "ಕ್ಕೆ" ? " ರೂಪಾಯಿಗೆ" : " ರೂಪಾಯಿ");
    },
  );
}
