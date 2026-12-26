// Finish a release: drop the originals that have a smaller copy, then list what
// the service worker keeps. Only touches dist.
import { existsSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const list = () =>
  readdirSync("dist", { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && f.name !== "sw.js")
    .map((f) => (f.parentPath + "/" + f.name).replaceAll("\\", "/").slice(4))
    .sort();
for (const file of list()) {
  const smaller = file.endsWith(".wav") ? file.replace(/wav$/, "mp3") : "";
  if (!smaller) continue;
  if (existsSync("dist" + smaller)) unlinkSync("dist" + file);
  else throw Error(`${smaller} is missing. Run node compress-media.mjs, then build again.`);
}
const files = list();
const hash = (file) =>
  createHash("sha256").update(readFileSync("dist" + file)).digest("hex").slice(0, 12);
const page = readFileSync("dist/index.html", "utf8");
// What the first screen needs, and what must be there to open offline.
const core = files.filter(
  (f) =>
    ["/index.html", "/swalpa.svg", "/worlds.webp", "/pico.webp", "/cassette.webp", "/afternoon.webp"].includes(f) ||
    f.startsWith("/people/") || f.startsWith("/cursors/") ||
    (f.startsWith("/assets/") && page.includes(f)) ||
    /^\/assets\/(noto-sans-kannada-kannada-700|baloo-2-latin-800|nunito-latin-wght|kalam-latin-700)-.*\.woff2$/.test(f),
);
// Skip old font formats and unused alphabets.
const media = files.filter(
  (f) =>
    !core.includes(f) &&
    !/\.woff$|\/nunito-(cyrillic|vietnamese)/.test(f),
);
const version = createHash("sha256").update(readFileSync("sw.template.js"));
for (const file of core) version.update(file + hash(file));
const script = readFileSync("sw.template.js", "utf8").replace(/^\/\* global.*\n/, "");
writeFileSync(
  "dist/sw.js",
  `const VERSION=${JSON.stringify(version.digest("hex").slice(0, 16))};
const CORE=${JSON.stringify(core)};
const MEDIA=${JSON.stringify(Object.fromEntries(media.map((f) => [f, [hash(f), statSync("dist" + f).size]])))};
${script}`,
);
const mb = (items) => (items.reduce((n, f) => n + statSync("dist" + f).size, 0) / 1048576).toFixed(1) + " MB";
console.log(`First load ${mb(core)} · lessons ${mb(media)}`);
