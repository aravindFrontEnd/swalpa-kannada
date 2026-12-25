import type { Card } from "./topics.ts";
export function rgb(hex: string) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}
const extra = `#858991|ಬೂದು|boodu|Grey|சாம்பல்|स्लेटी|ചാരനിറം
#24bdbe|ನೀಲಿ ಹಸಿರು|neeli hasiru|Teal|நீலப்பச்சை|नीला हरा|നീലപ്പച്ച
#76bcff|ಆಕಾಶ ನೀಲಿ|aakaasha neeli|Sky blue|வான்நீலம்|आसमानी|ആകാശനീല
#7b2038|ಕಡು ಕೆಂಪು|kadu kempu|Maroon|அரக்கு|मैरून|മെറൂൺ
#e1af32|ಚಿನ್ನದ ಬಣ್ಣ|chinnada banna|Gold|தங்கம்|सुनहरा|സ്വർണ്ണനിറം
#bdc4d0|ಬೆಳ್ಳಿಯ ಬಣ್ಣ|belliya banna|Silver|வெள்ளி|चाँदी|വെള്ളിനിറം
#4a4195|ನೇರಳೆ ನೀಲಿ|nerale neeli|Indigo|கருநீலம்|जामुनी नीला|ഇൻഡിഗോ
#b8d445|ನಿಂಬೆ ಹಸಿರು|nimbe hasiru|Lime green|எலுமிச்சை பச்சை|नींबू हरा|നാരങ്ങപ്പച്ച
#be7147|ತಾಮ್ರದ ಬಣ್ಣ|taamrada banna|Copper|செம்பு|तांबई|ചെമ്പുനിറം
#f9da9a|ಮರಳಿನ ಬಣ್ಣ|maralina banna|Sand|மணல்|रेतीला|മണൽനിറം
#22a377|ಪಚ್ಚೆ ಹಸಿರು|pachche hasiru|Emerald|மரகதப் பச்சை|पन्ना हरा|മരതകപ്പച്ച
#384b77|ಕಡು ನೀಲಿ|kadu neeli|Navy|அடர் நீலம்|गहरा नीला|കടുംനീല`
  .split("\n")
  .map((s) => {
    const [art, ...row] = s.split("|");
    return { art, row };
  });
const tones = [
  ["ತಿಳಿ", "tili", "Light", "இளம்", "हल्का", "ഇളം"],
  ["ತುಂಬಾ ತಿಳಿ", "tumbaa tili", "Very light", "மிக இளம்", "बहुत हल्का", "വളരെ ഇളം"],
  ["ಗಾಢ", "gaadha", "Deep", "அடர்", "गाढ़ा", "കടും"],
  [
    "ತುಂಬಾ ಗಾಢ",
    "tumbaa gaadha",
    "Very deep",
    "மிக அடர்",
    "बहुत गाढ़ा",
    "വളരെ കടും",
  ],
];
export function palette(base: Card[]) {
  const colors = [...base, ...extra];
  const tintable = colors.filter((c) => !["Black", "White"].includes(c.row[2]));
  const shades = tones.flatMap((tone, i) =>
    tintable.map((c) => ({
      art:
        "#" +
        rgb(c.art)
          .map((x) =>
            Math.round(x + (i < 2 ? 255 - x : -x) * (i % 2 ? 0.64 : 0.33))
              .toString(16)
              .padStart(2, "0"),
          )
          .join(""),
      row: c.row.map((name, j) => tone[j] + " " + name),
    })),
  );
  return [...colors, ...shades].slice(0, 100);
}
export function nearest(hex: string, cards: Card[]) {
  const input = rgb(hex);
  const distance = (c: Card) =>
    rgb(c.art).reduce((sum, x, i) => sum + (x - input[i]) ** 2, 0);
  return cards.reduce((a, b) => (distance(a) <= distance(b) ? a : b));
}
