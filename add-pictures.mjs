// Turn pictures from new-pictures into the small files the warm-up uses.
// Save each one under its word, such as new-pictures/ticket.png, then run:
//   node add-pictures.mjs
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { parse } from "node:path";
import sharp from "sharp";
import { lessons } from "./src/lessons.ts";
import { scenarios } from "./src/learning.ts";
const from = "new-pictures",
  to = "public/photos/words";
const wanted = new Set(
  scenarios
    .flatMap(({ id }) => lessons(id).flat())
    .map(({ picture }) => picture)
    .filter((path) => path.startsWith("/photos/words/"))
    .map((path) => parse(path).name),
);
mkdirSync(from, { recursive: true });
mkdirSync(to, { recursive: true });
for (const file of readdirSync(from)) {
  const { name, ext } = parse(file);
  if (!/^\.(png|jpe?g|webp)$/i.test(ext)) continue;
  const word = name.trim().toLowerCase().replaceAll(/[\s_]+/g, "-");
  if (!wanted.has(word)) {
    console.log(`Skipped ${file}: no word uses that name.`);
    continue;
  }
  await sharp(`${from}/${file}`).resize(512, 512, { fit: "cover" }).webp({ quality: 82 }).toFile(`${to}/${word}.webp`);
  console.log("Added " + word);
}
const missing = [...wanted].filter((word) => !existsSync(`${to}/${word}.webp`));
console.log(missing.length ? "Still needed: " + missing.join(", ") : "Every word has its picture.");
