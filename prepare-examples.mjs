// Reproducible, resumable export. No user messages or learner records are sent.
import { readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { lines } from "./src/content.ts";
import { deck } from "./src/dailyDeck.ts";
import { vocabulary } from "./src/learning.ts";
if (existsSync("server/.env")) loadEnvFile("server/.env");
const path = "src/presets.json";
const saved = JSON.parse(readFileSync(path, "utf8"));
const rows = [
  ...new Map(
    [
      ...deck.map((c) => c.row),
      ...vocabulary.filter(
        (r) =>
          r.length === 6 &&
          !lines.some((l) => l[0] === r[0]) &&
          r[2] !== "Puff of breath",
      ),
    ].map((r) => [r[0], r]),
  ).values(),
];
const missing = rows.filter((r) => !saved[r[0]]);
console.log(deck.length, "daily pictures;", missing.length, "examples missing");
if (process.argv[2] !== "--generate") process.exit(0);
const n = Number(process.argv[3]);
if (
  !Number.isInteger(n) ||
  n < 1 ||
  n > missing.length ||
  !process.env.SARVAM_API_KEY ||
  process.env.AI_ENABLED !== "true"
)
  throw Error("Check provider settings and number of examples");
const model = process.env.SARVAM_LLM_MODEL || "sarvam-105b-conversations";
const prompt =
  "Write one short natural example sentence for each vocabulary item in Bengaluru Kannada. Inputs are [Kannada target, English gloss, Tamil, Hindi, Malayalam]. kn = whole Kannada sentence, 3 to 6 words, containing the exact unmodified target once as a separate word. No suffix on that word. roman = transliteration of kn. en,ta,hi,ml are accurate translations of the sentence into English, Tamil, Hindi, Malayalam respectively. All fields are complete sentences. Only one language per field. Do not use placeholders, underscores or separators. Use everyday situations, not definitions. Example for ನಾಯಿ is ನಮ್ಮ ನಾಯಿ ಓಡುತ್ತಿದೆ. For verbs use simple commands.";
let limited = 0;
for (let start = 0; start < n; start += 10) {
  const batch = missing.slice(start, Math.min(n, start + 10));
  const data = Object.fromEntries(
    batch.map(([w, , en, ta, hi, ml], i) => ["item" + i, [w, en, ta, hi, ml]]),
  );
  const keys = ["kn", "roman", "en", "ta", "hi", "ml"];
  const fields = {
    type: "object",
    additionalProperties: false,
    required: keys,
    properties: Object.fromEntries(keys.map((k) => [k, { type: "string" }])),
  };
  const schema = {
    type: "object",
    required: Object.keys(data),
    additionalProperties: false,
    properties: Object.fromEntries(Object.keys(data).map((k) => [k, fields])),
  };
  const response = await fetch("https://api.sarvam.ai/v2/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "api-subscription-key": process.env.SARVAM_API_KEY,
    },
    body: JSON.stringify({
      model,
      max_tokens: 3300,
      temperature: 0.25,
      messages: [
        { role: "system", content: prompt },
        { role: "user", content: JSON.stringify(data) },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "examples", strict: true, schema },
      },
    }),
    signal: AbortSignal.timeout(90000),
  });
  if (response.status === 429 && limited++ < 3) {
    await new Promise((r) => setTimeout(r, 61000));
    start -= 10;
    continue;
  }
  if (!response.ok) throw Error("Sarvam HTTP " + response.status);
  const json = await response.json();
  let result;
  try {
    result = JSON.parse(json.choices[0].message.content);
  } catch {
    throw Error("Incomplete Sarvam response");
  }
  let count = 0;
  batch.forEach(([word], i) => {
    const row = keys.map((k) =>
      (result["item" + i]?.[k] ?? "").split("|")[0].trim().normalize(),
    );
    for (let j = 0; j < 6; j++) row[j] = row[j].replace(/_+/, batch[i][j]);
    if (
      row?.length !== 6 ||
      row.some(
        (s, j) =>
          s.length > 170 ||
          ![/[ಅ-೯]/u, /[a-z]/i, /[a-z]/i, /[அ-௿]/u, /[ऀ-ॿ]/u, /[ഀ-ൿ]/u][j].test(
            s,
          ),
      ) ||
      row[0].split(word).length !== 2 ||
      !new RegExp("(^|\\s)" + word + "(?=[\\s.,!?।]|$)", "u").test(row[0])
    )
      return;
    for (let j = 3; j < 6; j++)
      row[j] = row[j].replaceAll(word, batch[i][j + 1]);
    saved[word] = row;
    count++;
  });
  writeFileSync(path + ".tmp", JSON.stringify(saved, null, 2) + "\n");
  renameSync(path + ".tmp", path);
  console.log(
    count,
    "saved from",
    batch.length,
    "tokens",
    json.usage?.total_tokens,
  );
  if (count < batch.length)
    writeFileSync(
      "server/data/rejected-" + Date.now() + ".json",
      JSON.stringify({ data, result }, null, 2),
    );
}
