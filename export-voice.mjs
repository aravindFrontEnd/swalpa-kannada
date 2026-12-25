// Package only reusable lesson words, never user utterances or conversations.
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { vocabulary } from "./src/learning.ts";

if (existsSync("server/.env")) loadEnvFile("server/.env");
const model = process.env.SARVAM_TTS_MODEL || "bulbul:v3",
  voice = process.env.SARVAM_TTS_VOICE || "shubh";
const db = new DatabaseSync("server/data/lessons.sqlite", {
  readOnly: true,
  timeout: 5000,
});
const query = db.prepare("SELECT audio FROM speech WHERE id=?");
mkdirSync("public/lesson-voice", { recursive: true });
const output = "src/recordings.json";
const profilePath = "src/recording-profile.json";
const profile = JSON.parse(readFileSync(profilePath, "utf8"));
const recordings =
  profile.model === model && profile.voice === voice && existsSync(output)
    ? JSON.parse(readFileSync(output, "utf8"))
    : {};
for (const [word] of vocabulary) {
  const id = JSON.stringify(["tts", model, voice, "kn", word]);
  const url = query.get(id)?.audio;
  if (!url) continue;
  if (!url.startsWith("data:audio/wav;base64,"))
    throw Error("Invalid recording");
  const buffer = Buffer.from(url.split(",")[1], "base64");
  if (
    buffer.length < 1000 ||
    buffer.toString("ascii", 0, 4) !== "RIFF" ||
    buffer.toString("ascii", 8, 12) !== "WAVE"
  )
    throw Error("Incomplete recording for " + word);
  const file =
    "/lesson-voice/" +
    createHash("sha256").update(buffer).digest("hex").slice(0, 20) +
    ".wav";
  writeFileSync("public" + file, buffer);
  recordings[word] = file;
}
db.close();
if (!Object.keys(recordings).length)
  throw Error(
    "No saved clips for this speaker. Generate audio before exporting.",
  );
writeFileSync(profilePath, JSON.stringify({ model, voice }) + "\n");
writeFileSync(output, JSON.stringify(recordings, null, 2) + "\n");
console.log(Object.keys(recordings).length, "Sarvam recordings packaged");
