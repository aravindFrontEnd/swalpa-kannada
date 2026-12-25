// Dry run by default. Only static catalogue words can be sent.
import { loadEnvFile } from "node:process";
import { existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as wait } from "node:timers/promises";
import { dailyPlan, deck } from "./src/dailyDeck.ts";
import { vocabulary } from "./src/learning.ts";
import { presetAudio, speechProfile } from "./src/lessonAudio.ts";
if (existsSync("server/.env")) loadEnvFile("server/.env");
const path = "server/data/lessons.sqlite";
const db = existsSync(path)
  ? new DatabaseSync(path, { readOnly: true, timeout: 5000 })
  : null;
const lookup = db?.prepare("SELECT 1 FROM speech WHERE id=?");
const model = process.env.SARVAM_TTS_MODEL || "bulbul:v3",
  voice = process.env.SARVAM_TTS_VOICE || "shubh";
const now = new Date();
const today =
  Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
const daily = new Set(
  Array.from(
    { length: deck.length },
    (_, i) => dailyPlan(today + i).card.row[0],
  ),
);
const missing = [
  ...new Set([...daily, ...vocabulary.map((row) => row[0])]),
].filter(
  (word) =>
    (speechProfile !== JSON.stringify([model, voice]) || !presetAudio(word)) &&
    !lookup?.get(JSON.stringify(["tts", model, voice, "kn", word])),
);
db?.close();
console.log(
  missing.length,
  "uncached requests,",
  missing.join("").length,
  "text characters",
);
if (process.argv[2] === "--generate") {
  const count = Number(process.argv[3]);
  if (!Number.isInteger(count) || count < 1 || count > missing.length)
    throw Error("Supply the number of missing clips to generate");
  let limited = 0;
  for (let i = 0; i < count; i++) {
    const text = missing[i];
    const started = Date.now();
    const r = await fetch("http://127.0.0.1:8787/api/speech/synthesize", {
      method: "POST",
      headers: { "X-Swalpa-Client": "1", "Content-Type": "application/json" },
      body: JSON.stringify({ text, language: "kn" }),
    });
    if (r.status === 429 && limited < 10) {
      await r.arrayBuffer();
      limited++;
      i--;
      console.log("Rate limited. Pausing one minute.");
      await wait(61000);
      continue;
    }
    if (!r.ok)
      throw Error(
        "Stopped at HTTP " + r.status + ". Rerun the estimate before resuming.",
      );
    await r.arrayBuffer();
    if ((i + 1) % 10 === 0) console.log(i + 1, "saved");
    if (i + 1 < count) await wait(Math.max(0, 3500 - (Date.now() - started)));
  }
}
