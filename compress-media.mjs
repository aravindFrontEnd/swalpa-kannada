// Make the small files that ship. The WAV originals stay in public as
// masters, and offline.mjs leaves them out of the build.
// Needs ffmpeg, and only when voice clips change.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { existsSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
const run = promisify(execFile);
const clips = [
  ...readdirSync("public/lesson-voice").map((f) => "public/lesson-voice/" + f),
  ...readdirSync("public").map((f) => "public/" + f),
].filter((f) => f.endsWith(".wav"));
const waiting = clips.filter((f) => !existsSync(f.replace(/wav$/, "mp3")));
async function work() {
  for (let file; (file = waiting.pop()); ) {
    const output = file.replace(/wav$/, "mp3");
    // Finish under another name, so an interrupted run leaves no broken clip.
    await run("ffmpeg", ["-loglevel", "error", "-y", "-i", file, "-map_metadata", "-1", "-id3v2_version", "0", "-c:a", "libmp3lame", "-q:a", "3", "-f", "mp3", output + ".part"]);
    renameSync(output + ".part", output);
  }
}
await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, work));
// The lesson index always points at the files that ship.
const index = "src/recordings.json";
writeFileSync(index, readFileSync(index, "utf8").replaceAll('.wav"', '.mp3"'));
const total = (files) => Math.round(files.reduce((n, f) => n + statSync(f).size, 0) / 1024);
console.log(clips.length, "clips:", total(clips), "KB →", total(clips.map((f) => f.replace(/wav$/, "mp3"))), "KB");
