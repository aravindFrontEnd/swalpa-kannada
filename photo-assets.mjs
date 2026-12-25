// Split our generated photo sheets into local lesson pictures. Blank sheet cells
// have no word mapping. Keep the Kannada keys stable if a lesson is reordered.
import sharp from "sharp";
import { writeFileSync, existsSync, mkdirSync } from "node:fs";
import layout from "./assets/photos/layout.json" with { type: "json" };
mkdirSync("public/photos", { recursive: true });
const pictures = {};
function boundaries(size, count, across, value) {
  const score = [0];
  for (let i = 1; i < size; i++) {
    let edge = 0;
    for (let j = 0; j < across; j += 2)
      edge += Math.min(100, Math.abs(value(i, j) - value(i - 1, j)));
    score.push(edge);
  }
  return Array.from({ length: count + 1 }, (_, i) => {
    if (i === 0 || i === count) return i ? size : 0;
    const center = Math.round((i * size) / count);
    const radius = Math.round((size / count) * 0.18);
    let best = center;
    for (let idx = center - radius; idx <= center + radius; idx++) {
      if (score[idx] > score[best]) best = idx;
    }
    return best;
  });
}
for (const { sheet, cols, rows, words, indices, xEdges, yEdges } of layout) {
  const file = "assets/photos/" + sheet + ".png";
  if (!existsSync(file) && process.argv.includes("--partial")) continue;
  const {
    data,
    info: { width, height },
  } = await sharp(file).greyscale().raw().toBuffer({ resolveWithObject: true });
  const xs =
    xEdges ?? boundaries(width, cols, height, (x, y) => data[y * width + x]);
  const ys =
    yEdges ?? boundaries(height, rows, width, (y, x) => data[y * width + x]);
  console.log(sheet, width, height, xs.join(","), ys.join(","));
  for (let j = 0; j < words.length; j++) {
    const word = words[j],
      index = indices?.[j] ?? j;
    if (!word || index < 0) continue;
    const col = index % cols,
      row = Math.floor(index / cols);
    const x = xs[col],
      y = ys[row],
      w = xs[col + 1] - x,
      h = ys[row + 1] - y;
    const path = "/photos/" + sheet + "-" + index + ".webp";
    await sharp(file)
      .extract({ left: x + 5, top: y + 5, width: w - 10, height: h - 10 })
      .resize(208, 208, { fit: "cover" })
      .webp({ quality: 89 })
      .toFile("public" + path);
    (pictures[word] ??= []).push(path);
  }
}
if (
  !process.argv.includes("--partial") &&
  Object.values(pictures).some((a) => a.length < 2)
)
  throw Error("Missing second photo");
writeFileSync(
  "src/lessonPhotos.json",
  JSON.stringify(pictures, null, 2) + "\n",
);
console.log(Object.keys(pictures).length, "words with photos");
