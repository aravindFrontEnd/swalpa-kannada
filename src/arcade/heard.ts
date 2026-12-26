import { words } from "../kannadaSpeech.ts";

/** One word of the line, and whether it was heard. Punctuation alone has no answer. */
export type HeardWord = { word: string; heard?: boolean };

/** Numbers become words, and long and short vowels count as the same. */
function plain(word: string) {
  const digits = word
    .normalize("NFC")
    .replace(/[೦-೯]/gu, (d) => String(d.charCodeAt(0) - 0xce6))
    .replace(/(\d),(?=\d)/g, "$1");
  return digits
    .replace(/\d{1,5}/g, (n) => words(Number(n)))
    .concat(/₹/.test(word) ? "ರೂಪಾಯಿ" : "")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "")
    .replace(/ೀ/gu, "ಿ")
    .replace(/ೂ/gu, "ು")
    .replace(/ೇ/gu, "ೆ")
    .replace(/ೋ/gu, "ೊ")
    .replace(/ಈ/gu, "ಇ")
    .replace(/ಊ/gu, "ಉ")
    .replace(/ಏ/gu, "ಎ")
    .replace(/ಓ/gu, "ಒ");
}
function distance(a: string[], b: string[]) {
  let row = b.map((_, i) => i + 1);
  a.forEach((left, i) => {
    let corner = i,
      before = i + 1;
    row = row.map((above, j) => {
      before = Math.min(above + 1, before + 1, corner + +(left !== b[j]));
      corner = above;
      return before;
    });
  });
  return row.at(-1) ?? a.length;
}
const sounds: Record<string, string> = {
  ...Object.fromEntries([..."ಕಖ"].map((c) => [c, "k"])),
  ...Object.fromEntries([..."ಗಘ"].map((c) => [c, "g"])),
  ...Object.fromEntries([..."ಚಛ"].map((c) => [c, "c"])),
  ...Object.fromEntries([..."ಜಝ"].map((c) => [c, "j"])),
  ...Object.fromEntries([..."ಟಠತಥ"].map((c) => [c, "t"])),
  ...Object.fromEntries([..."ಡಢದಧ"].map((c) => [c, "d"])),
  ...Object.fromEntries([..."ಣನಂ"].map((c) => [c, "n"])),
  ...Object.fromEntries([..."ಪಫ"].map((c) => [c, "p"])),
  ...Object.fromEntries([..."ಬಭ"].map((c) => [c, "b"])),
  ...Object.fromEntries([..."ಶಷಸ"].map((c) => [c, "s"])),
  ...Object.fromEntries([..."ಲಳ"].map((c) => [c, "l"])),
  ಮ: "m",
  ರ: "r",
  ವ: "v",
};
/** Sarvam may write a loanword as "ticket" instead of ಟಿಕೆಟ್. Compare the consonants. */
function consonants(word: string) {
  const letters = /[a-z]/.test(word)
    ? word
        .replace(/ch/g, "C")
        .replace(/[ckq]/g, "k")
        .replace(/C/g, "c")
        .replace(/x/g, "ks")
        .replace(/[fp]h?/g, "p")
        .replace(/w/g, "v")
        .replace(/z/g, "j")
        .replace(/[aeiouyh]/g, "")
    : [...word].map((letter) => sounds[letter] ?? "").join("");
  return letters.replace(/(.)\1+/g, "$1");
}
function same(target: string, said: string) {
  if (target === said) return true;
  if (/[a-z]/.test(said) && !/[a-z]/.test(target)) {
    const bones = consonants(target);
    return bones.length > 1 && bones === consonants(said);
  }
  const a = [...target],
    b = [...said];
  // One slip can turn a short word into another: ಅದು and ಇದು, ಬೇಕು and ಬೇಡ.
  if (a.length <= 4 || a[0] !== b[0]) return false;
  return distance(a, b) <= Math.max(a.length, b.length) * 0.25;
}

/** Which words of a Kannada line were heard, in order, when a learner said it. */
export function heardWords(line: string, said: string): HeardWord[] {
  const shown = line.trim().split(/\s+/u);
  const wanted = shown
    .map((word, at) => ({ at, text: plain(word) }))
    .filter((word) => word.text);
  const got = said.split(/\s+/u).map(plain).filter(Boolean);
  // best[i][j]: the most words matched from wanted[i…] and got[j…].
  // Speech recognition may split or join words, so small groups are compared too.
  const best = Array.from({ length: wanted.length + 1 }, () =>
    Array.from({ length: got.length + 1 }, () => ({
      count: 0,
      take: 0,
      use: 0,
      hit: false,
    })),
  );
  const join = (items: string[]) => items.join("");
  for (let i = wanted.length - 1; i >= 0; i--)
    for (let j = got.length - 1; j >= 0; j--) {
      let top = { count: best[i + 1][j].count, take: 1, use: 0, hit: false };
      if (best[i][j + 1].count > top.count)
        top = { count: best[i][j + 1].count, take: 0, use: 1, hit: false };
      for (const [take, use] of [
        [1, 1],
        [1, 2],
        [1, 3],
        [1, 4],
        [2, 1],
        [3, 1],
      ]) {
        if (i + take > wanted.length || j + use > got.length) continue;
        const count = take + best[i + take][j + use].count;
        if (
          count > top.count &&
          same(
            join(wanted.slice(i, i + take).map((word) => word.text)),
            join(got.slice(j, j + use)),
          )
        )
          top = { count, take, use, hit: true };
      }
      best[i][j] = top;
    }
  const heard = new Set<number>();
  for (let i = 0, j = 0; i < wanted.length && j < got.length;) {
    const { take, use, hit } = best[i][j];
    if (hit) wanted.slice(i, i + take).forEach((word) => heard.add(word.at));
    i += take;
    j += use;
  }
  const real = new Set(wanted.map((word) => word.at));
  return shown.map((word, at) =>
    real.has(at) ? { word, heard: heard.has(at) } : { word },
  );
}
