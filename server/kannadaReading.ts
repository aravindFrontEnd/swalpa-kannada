// Kannada is written as it sounds, so letters map straight to a reading.
const consonants: Record<string, string> = {
  ಕ: "k",
  ಖ: "kh",
  ಗ: "g",
  ಘ: "gh",
  ಙ: "ng",
  ಚ: "ch",
  ಛ: "chh",
  ಜ: "j",
  ಝ: "jh",
  ಞ: "ny",
  ಟ: "t",
  ಠ: "th",
  ಡ: "d",
  ಢ: "dh",
  ಣ: "n",
  ತ: "t",
  ಥ: "th",
  ದ: "d",
  ಧ: "dh",
  ನ: "n",
  ಪ: "p",
  ಫ: "ph",
  ಬ: "b",
  ಭ: "bh",
  ಮ: "m",
  ಯ: "y",
  ರ: "r",
  ಱ: "r",
  ಲ: "l",
  ವ: "v",
  ಶ: "sh",
  ಷ: "sh",
  ಸ: "s",
  ಹ: "h",
  ಳ: "l",
  ೞ: "l",
};
const vowels: Record<string, string> = {
  ಅ: "a",
  ಆ: "aa",
  ಇ: "i",
  ಈ: "ee",
  ಉ: "u",
  ಊ: "oo",
  ಋ: "ru",
  ಎ: "e",
  ಏ: "e",
  ಐ: "ai",
  ಒ: "o",
  ಓ: "o",
  ಔ: "au",
};
const signs: Record<string, string> = {
  "ಾ": "aa",
  "ಿ": "i",
  "ೀ": "ee",
  "ು": "u",
  "ೂ": "oo",
  "ೃ": "ru",
  "ೆ": "e",
  "ೇ": "e",
  "ೈ": "ai",
  "ೊ": "o",
  "ೋ": "o",
  "ೌ": "au",
  "್": "",
};
export function kannadaReading(text: string) {
  const letters = [
    ...text
      .normalize("NFC")
      .replace(/[\u200b-\u200d]/g, "")
      .replace(/[೦-೯]/g, (d) => String(d.charCodeAt(0) - 0xce6)),
  ];
  let out = "";
  for (let i = 0; i < letters.length; i++) {
    const letter = letters[i];
    if (consonants[letter]) {
      let sound = consonants[letter];
      if (letters[i + 1] === "಼") {
        i++;
        sound = letter === "ಫ" ? "f" : letter === "ಜ" ? "z" : sound;
      }
      if (letter === "ಜ" && letters[i + 1] === "್" && letters[i + 2] === "ಞ") {
        sound = "gny";
        i += 2;
      }
      const sign = signs[letters[i + 1]];
      out += sound + (sign ?? "a");
      if (sign !== undefined) i++;
    } else if (letter === "ಂ")
      out +=
        /[ಪ-ಮ]/u.test(letters[i + 1] ?? "") ||
        !/\p{L}/u.test(letters[i + 1] ?? "")
          ? "m"
          : "n";
    else if (letter === "ಃ") out += "h";
    else out += vowels[letter] ?? letter;
  }
  return out.replace(
    /(^|[.!?]\s+)(\p{Ll})/gu,
    (_, gap, first) => gap + first.toUpperCase(),
  );
}
