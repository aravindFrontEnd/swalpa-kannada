import photos from "./lessonPhotos.json" with { type: "json" };
import extra from "./extraCards.json" with { type: "json" };
import { palette } from "./colours.ts";
import { additions } from "./gallery.ts";
import { pictures } from "./pictures.ts";
export type Card = { art: string; row: string[]; variants?: string[] };
function topic(title: string, content: string) {
  const cards: Card[] = content.split("\n").map((line) => {
    const [art, ...row] = line.split("|");
    if (!row.length) {
      const p = pictures[art];
      return { art: p.src, row: p.word };
    }
    return { art: /^\d+$/.test(art) ? "/topics/" + art + ".webp" : art, row };
  });
  return { title, cards };
}
export const originalTopics = [
  topic(
    "Colors|நிறங்கள்|रंग|നിറങ്ങൾ",
    `#e83339|ಕೆಂಪು|kem-pu|Red|சிவப்பு|लाल|ചുവപ്പ്
#2671e6|ನೀಲಿ|nee-li|Blue|நீலம்|नीला|നീല
#1caa50|ಹಸಿರು|ha-si-ru|Green|பச்சை|हरा|പച്ച
#ffdb15|ಹಳದಿ|ha-ḷa-di|Yellow|மஞ்சள்|पीला|മഞ്ഞ
#ff8316|ಕಿತ್ತಳೆ|kit-ta-ḷe|Orange|ஆரஞ்சு|नारंगी|ഓറഞ്ച്
#8c44bb|ನೇರಳೆ|nē-ra-ḷe|Purple|ஊதா|बैंगनी|പർപ്പിൾ
#ff86b5|ಗುಲಾಬಿ|gu-laa-bi|Pink|இளஞ்சிவப்பு|गुलाबी|പിങ്ക്
#111111|ಕಪ್ಪು|kap-pu|Black|கருப்பு|काला|കറുപ്പ്
#ffffff|ಬಿಳಿ|bi-ḷi|White|வெள்ளை|सफ़ेद|വെള്ള
#89502e|ಕಂದು|kan-du|Brown|பழுப்பு|भूरा|തവിട്ട്`,
  ),
  topic(
    "Vegetables|காய்கறிகள்|सब्ज़ियाँ|പച്ചക്കറികൾ",
    `0|ಕ್ಯಾರೆಟ್|kyaa-reṭ|Carrot|கேரட்|गाजर|കാരറ്റ്
1|ಬದನೆಕಾಯಿ|ba-da-ne-kaa-yi|Eggplant|கத்தரிக்காய்|बैंगन|വഴുതന
2|ಎಲೆಕೋಸು|e-le-kō-su|Cabbage|முட்டைக்கோஸ்|पत्तागोभी|കാബേജ്
3|ಆಲೂಗಡ್ಡೆ|aa-loo-gaḍ-ḍe|Potato|உருளைக்கிழங்கு|आलू|ഉരുളക്കിഴങ്ങ്
ಟ
ಈ
4|ಸೌತೆಕಾಯಿ|sau-te-kaa-yi|Cucumber|வெள்ளரிக்காய்|खीरा|വെള്ളരിക്ക
5|ಕುಂಬಳಕಾಯಿ|kum-ba-ḷa-kaa-yi|Pumpkin|பூசணிக்காய்|कद्दू|മത്തങ്ങ
6|ಬಟಾಣಿ|ba-ṭaa-ṇi|Peas|பட்டாணி|मटर|പട്ടാണി
7|ಹಸಿಮೆಣಸಿನಕಾಯಿ|ha-si-me-ṇa-si-na-kaa-yi|Green chili|பச்சை மிளகாய்|हरी मिर्च|പച്ചമുളക്`,
  ),
  topic(
    "Animals|விலங்குகள்|जानवर|മൃഗങ്ങൾ",
    `8|ಬೆಕ್ಕು|bek-ku|Cat|பூனை|बिल्ली|പൂച്ച
ನ
ಹ
9|ಮೇಕೆ|mē-ke|Goat|ஆடு|बकरी|ആട്
10|ಕುರಿ|ku-ri|Sheep|செம்மறியாடு|भेड़|ചെമ്മരിയാട്
11|ಕತ್ತೆ|kat-te|Donkey|கழுதை|गधा|കഴുത
12|ಮೊಲ|mo-la|Rabbit|முயல்|खरगोश|മുയൽ
13|ಎಮ್ಮೆ|em-me|Buffalo|எருமை|भैंस|എരുമ
ಕು
ಒ`,
  ),
  topic(
    "Birds|பறவைகள்|पक्षी|പക്ഷികൾ",
    `16|ನವಿಲು|na-vi-lu|Peacock|மயில்|मोर|മയിൽ
17|ಗುಬ್ಬಚ್ಚಿ|gub-bach-chi|Sparrow|சிட்டுக்குருவி|गौरैया|കുരുവി
18|ಗಿಳಿ|gi-ḷi|Parrot|கிளி|तोता|തത്ത
19|ಪಾರಿವಾಳ|paa-ri-vaa-ḷa|Pigeon|புறா|कबूतर|പ്രാവ്
20|ಗೂಬೆ|goo-be|Owl|ஆந்தை|उल्लू|മൂങ്ങ
21|ಬಾತುಕೋಳಿ|baa-tu-kō-ḷi|Duck|வாத்து|बतख|താറാവ്
ಕಾ
ಕೋ`,
  ),
  topic(
    "Family & relatives|உறவினர்கள்|परिवार और रिश्तेदार|ബന്ധുക്കൾ",
    `32|ಅಮ್ಮ|am-ma|Mother|அம்மா|माँ|അമ്മ
33|ಅಪ್ಪ|ap-pa|Father|அப்பா|पिता|അച്ഛൻ
34|ಅಜ್ಜಿ|aj-ji|Grandmother|பாட்டி|दादी या नानी|മുത്തശ്ശി
35|ಅಜ್ಜ|aj-ja|Grandfather|தாத்தா|दादा या नाना|മുത്തശ്ശൻ
36|ಅಕ್ಕ|ak-ka|Older sister|அக்கா|बड़ी बहन|ചേച്ചി
37|ಅಣ್ಣ|aṇ-ṇa|Older brother|அண்ணன்|बड़ा भाई|ചേട്ടൻ
38|ತಂಗಿ|tan-gi|Younger sister|தங்கை|छोटी बहन|അനിയത്തി
39|ತಮ್ಮ|tam-ma|Younger brother|தம்பி|छोटा भाई|അനിയൻ
40|ಮಾವ|maa-va|Mother’s brother|தாய்மாமா|मामा|അമ്മാവൻ
41|ಚಿಕ್ಕಮ್ಮ|chik-kam-ma|Mother’s younger sister|சித்தி|छोटी मौसी|ചിറ്റമ്മ
42|ಮಗಳು|ma-ga-ḷu|Daughter|மகள்|बेटी|മകൾ
43|ಮಗ|ma-ga|Son|மகன்|बेटा|മകൻ`,
  ),
  topic(
    "Numbers|எண்கள்|संख्याएँ|സംഖ്യകൾ",
    `n0|ಸೊನ್ನೆ|son-ne|Zero|பூஜ்ஜியம்|शून्य|പൂജ്യം
n1|ಒಂದು|on-du|One|ஒன்று|एक|ഒന്ന്
n2|ಎರಡು|e-ra-ḍu|Two|இரண்டு|दो|രണ്ട്
n3|ಮೂರು|moo-ru|Three|மூன்று|तीन|മൂന്ന്
n4|ನಾಲ್ಕು|naal-ku|Four|நான்கு|चार|നാല്
n5|ಐದು|ai-du|Five|ஐந்து|पाँच|അഞ്ച്
n6|ಆರು|aa-ru|Six|ஆறு|छह|ആറ്
n7|ಏಳು|ē-ḷu|Seven|ஏழு|सात|ഏഴ്
n8|ಎಂಟು|en-ṭu|Eight|எட்டு|आठ|എട്ട്
n9|ಒಂಬತ್ತು|om-bat-tu|Nine|ஒன்பது|नौ|ഒൻപത്
n10|ಹತ್ತು|hat-tu|Ten|பத்து|दस|പത്ത്`,
  ),
  topic(
    "Wild animals|காட்டு விலங்குகள்|जंगली जानवर|വന്യമൃഗങ്ങൾ",
    `ಸ
14|ಹುಲಿ|hu-li|Tiger|புலி|बाघ|കടുവ
ಆ
15|ಕರಡಿ|ka-ra-ḍi|Bear|கரடி|भालू|കരടി
22|ಕೋತಿ|kō-ti|Monkey|குரங்கு|बंदर|കുരങ്ങ്
23|ಜಿರಾಫೆ|ji-raa-phe|Giraffe|ஒட்டகச்சிவிங்கி|जिराफ़|ജിറാഫ്
ಜ
ಅ`,
  ),
  topic(
    "Common things|அன்றாடப் பொருட்கள்|रोज़ की चीज़ें|നിത്യോപയോഗ വസ്തുക്കൾ",
    `44|ಚೀಲ|chee-la|Bag|பை|थैला|സഞ്ചി
45|ಪೆನ್ಸಿಲ್|pen-sil|Pencil|பென்சில்|पेंसिल|പെൻസിൽ
46|ಬೂಟುಗಳು|boo-ṭu-ga-ḷu|Shoes|காலணிகள்|जूते|ഷൂസ്
47|ಕುರ್ಚಿ|kur-chi|Chair|நாற்காலி|कुर्सी|കസേര
/letters/26.webp|ಪುಸ್ತಕ|pus-ta-ka|Book|புத்தகம்|किताब|പുസ്തകം
ಕೀ
ಗ
ಲ
ಛ
ದ
ಮ
ಡ`,
  ),
  topic(
    "Actions|செயல்கள்|क्रियाएँ|പ്രവൃത്തികൾ",
    `24|ತಿನ್ನು|tin-nu|Eat|சாப்பிடு|खाओ|കഴിക്കൂ
25|ಕುಡಿ|ku-ḍi|Drink|குடி|पियो|കുടിക്കൂ
26|ಮಲಗು|ma-la-gu|Lie down to sleep|படுத்துத் தூங்கு|लेटकर सोओ|കിടന്നുറങ്ങൂ
27|ಓದು|ō-du|Read|படி|पढ़ो|വായിക്കൂ
28|ಬರೆ|ba-re|Write|எழுது|लिखो|എഴുതൂ
29|ಕುಳಿತುಕೋ|ku-ḷi-tu-kō|Sit down|உட்கார்|बैठो|ഇരിക്കൂ
30|ಜಿಗಿ|ji-gi|Jump|குதி|कूदो|ചാടൂ
31|ಕುಣಿ|ku-ṇi|Dance|நடனமாடு|नाचो|നൃത്തം ചെയ്യൂ
/letters/11.webp|ಓಡು|ō-ḍu|Run|ஓடு|दौड़ो|ഓടൂ`,
  ),
];

const base = [...originalTopics, ...additions];
const expanded = extra as Record<number, string[][]>;
export const topics = base.map((topic, id) => {
  const cards: Card[] = id === 0 ? palette(topic.cards) : [...topic.cards];
  const append = (card: Card) => {
    if (!cards.some((c) => c.row[0] === card.row[0])) cards.push(card);
  };
  if (id === 1) base[10].cards.forEach(append);
  const rows = expanded[id === 10 ? 1 : id] ?? [];
  rows.forEach((row, i) =>
    append({ row, art: id === 5 ? "n" + (11 + i) : "" }),
  );
  const title =
    id === 12
      ? "Insects & small creatures|பூச்சிகளும் சிறு உயிரினங்களும்|कीड़े और छोटे जीव|പ്രാണികളും ചെറുജീവികളും"
      : id === 11
        ? "Flowers & plants|பூக்களும் செடிகளும்|फूल और पौधे|പൂക്കളും ചെടികളും"
        : topic.title;

  return {
    title,
    cards: cards.map((c) => {
      if (id === 0 || id === 5) return c;
      const [art, ...variants] = (photos as Record<string, string[]>)[c.row[0]];
      return { row: c.row, art, variants };
    }),
  };
});
