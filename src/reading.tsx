import { useApp } from "./core";

// Curated breaks for the lesson readings. Never divide Kannada graphemes.
const chunks = `swal-pa na-mas-kaa-ra kaa-fi nee-ru on-du e-ra-du moo-ru ko-di be-ku be-da hau-du il-la haa-lu sak-ka-re do-se oo-ta ma-ne ke-la-sa ban-ni ho-gi naa-nu nee-vu na-na-ge il-li al-li el-li esh-tu e-nu in-du naa-le nin-ne hoo-vu han-nu ta-ra-ka-ri to-me-to ee-rul-li ar-dha chee-la ras-te e-da ba-la nil-li-si bas ti-ket sa-haa-ya sa-ma-ya ma-le sne-hi-ta am-ma ap-pa dhan-ya-vaa-da got-til-la ksha-mi-si ni-dhaa-na-vaa-gi ak-ka
a-ḷi-lu aa-ne i-li ee-ruḷ-ḷi uy-yaa-le ri-shi e-le ē-ḍi ai-du on-te ō-ṭa au-sha-dha an-ga-ḍi a-ha kap-pe khaḍ-ga ga-ḍi-yaa-ra gha-ṭa an-gi chan-dra chha-tri jin-ke jha-ri man-ju paa-ṭha ḍab-ba ḍhō-lu ha-ṇa taa-re ra-tha dee-pa dhva-ja naa-yi pa-ṭa pha-la baa-ḷe-haṇ-ṇu bhoo-mi yan-tra ra-vi lō-ṭa vaj-ra shan-kha shaṭ-kō-na sim-ha ha-su ba-ḷe kaa-ge ki-vi kee-li ku-du-re koo-da-lu kri-shi ke-re kēk kai ko-ḍe kō-ḷi kau-di kan-ka-ṇa ka-ha kshee-ra jñaa-na
el-li-ge ho-ga-be-ku me-tro sta-tion-ge noo-ru roo-paa-yi aa-gut-te me-ter haa-ki da-ya-vit-tu sa-ri he-gi-de sa-ma-sye code om-me nod-tee-ra ee-ga nod-tee-ni ki-lo na-la-vat-tu i-go ta-gol-li be-kaa saa-ku tum-baa chen-naa-gi-de ma-jes-tic-ge ip-pat-tu u-p-i maa-da-ba-hu-daa maa-da-ba-hu-du nim-ma dhan-ya-vaa-da-ga-lu`;
const readings = new Map(
  chunks.split(/\s+/).map((s) => [s.replaceAll("-", ""), s]),
);
export function syllables(roman: string) {
  if (roman.includes("-")) return roman;
  return roman
    .toLowerCase()
    .replace(/\p{L}+/gu, (word) => readings.get(word) ?? word);
}
export function Reading({
  row,
  meaning = false,
}: {
  row: string[];
  meaning?: boolean;
}) {
  const { d, tr } = useApp();
  return (
    <>
      {meaning && (
        <span className="translation">
          {tr(row)}
          {d.englishHelp && d.lang !== 0 && <span lang="en"> · {row[2]}</span>}
        </span>
      )}
      {d.englishHelp && (
        <span lang="kn-Latn" className="reading">
          {syllables(row[1])}
        </span>
      )}
    </>
  );
}
export function EnglishHelp({
  example = ["ಅಕ್ಕ", "ak-ka", "Older sister"],
}: {
  example?: string[];
}) {
  const { d, update, t } = useApp();
  return (
    <button
      type="button"
      className="english-help"
      role="switch"
      aria-checked={d.englishHelp}
      onClick={() => update({ englishHelp: !d.englishHelp })}
    >
      <span>
        {t("English help|ஆங்கில உதவி|अंग्रेज़ी सहायता|ഇംഗ്ലീഷ് സഹായം")}
        <span lang="en">
          {example[0]} → {syllables(example[1])} · {example[2]}
        </span>
      </span>
      <i aria-hidden="true" />
    </button>
  );
}
