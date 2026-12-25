import sharp from "sharp";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { topics } from "./src/topics.ts";
import { pictures } from "./src/pictures.ts";
// Sprite cell boundaries in the two original illustration sheets.
mkdirSync("public/gallery", { recursive: true });
for (const [name, edges] of [
  ["nature", [0, 211, 436, 642, 848, 1064, 1254]],
  ["city", [0, 241, 469, 684, 891, 1073, 1254]],
]) {
  const offset = name === "city" ? 36 : 0;
  for (let i = 0; i < 36; i++) {
    const r = Math.floor(i / 6);
    await sharp("assets/" + name + ".png")
      .extract({
        left: 209 * (i % 6),
        top: edges[r],
        width: 209,
        height: edges[r + 1] - edges[r],
      })
      .webp({ quality: 90 })
      .toFile("public/gallery/" + (offset + i) + ".webp");
  }
}
const files = [
  ...new Set([
    ...Object.values(pictures).map((p) => p.src),
    ...topics
      .flatMap((t) => t.cards.flatMap((c) => [c.art, ...(c.variants ?? [])]))
      .filter((a) => a.startsWith("/") && !a.startsWith("/photos/")),
    ...Array.from({ length: 72 }, (_, i) => "/gallery/" + i + ".webp"),
  ]),
];
const manifest = [];
for (const file of files) {
  const bytes = readFileSync("public" + file);
  await sharp(bytes).raw().toBuffer();
  manifest.push({ file, bytes: bytes.length });
}
writeFileSync("lesson-assets.json", JSON.stringify(manifest, null, 2) + "\n");
console.log(manifest.length, "illustrations decoded");
