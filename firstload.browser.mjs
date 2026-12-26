// First visit, saving lessons, offline use and moving to a new release.
import { chromium } from "playwright";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { extname } from "node:path";
import assert from "node:assert/strict";
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".mp3": "audio/mpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg", ".webmanifest": "application/manifest+json" };
let sent = [],
  blocked = /^$/,
  worker = readFileSync("dist/sw.js", "utf8");
const server = createServer((req, res) => {
  const path = new URL(req.url, "http://x").pathname.replace(/^\/$/, "/index.html");
  const file = "dist" + path;
  if (path.startsWith("/api/") || blocked.test(path) || !existsSync(file) || !statSync(file).isFile())
    return res.writeHead(404).end();
  const body = path === "/sw.js" ? worker : readFileSync(file);
  sent.push([path, body.length]);
  res.writeHead(200, { "Content-Type": types[extname(path)], "Cache-Control": "no-store" }).end(body);
});
await new Promise((ok) => server.listen(4533, "127.0.0.1", ok));
mkdirSync("artifacts", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const size = () => sent.reduce((sum, [, bytes]) => sum + bytes, 0) / 1048576;
const url = "http://127.0.0.1:4533/";
try {
  // A phone on an unknown connection must not download everything by itself.
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });
  const page = await phone.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.waitForTimeout(10000);
  const first = size();
  console.log("First visit:", first.toFixed(2), "MB,", sent.length, "files");
  // Without HTTP caching the shell counts twice: once for the page, once to keep.
  assert.ok(first < 3, "First visit stays small");
  assert.ok(!sent.some(([p]) => p.startsWith("/lesson-voice/") || p.startsWith("/photos/")));

  // One lesson is kept after one use, and a player can ask for part of it.
  const clip = Object.values(JSON.parse(readFileSync("src/recordings.json", "utf8")))[0];
  const range = () => page.evaluate(async (path) => {
    const r = await fetch(path, { headers: { Range: "bytes=10-19" } });
    return [r.status, r.headers.get("Content-Range"), (await r.arrayBuffer()).byteLength];
  }, clip);
  const bytes = statSync("public" + clip).size;
  sent = [];
  assert.deepEqual(await range(), [206, `bytes 10-19/${bytes}`, 10]);
  assert.deepEqual(await range(), [206, `bytes 10-19/${bytes}`, 10]);
  assert.equal(sent.length, 1, "The second play comes from the device");

  // Save everything, then go offline.
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  const save = page.getByRole("button", { name: /^Save words for offline/ });
  await save.waitFor();
  await page.screenshot({ path: "artifacts/offline-button.png" });
  blocked = /^\/photos\//;
  await save.click();
  await page.getByRole("alert").getByText("Some words were not saved").waitFor();
  blocked = /^$/;
  await save.click();
  await page.getByText("Words saved for offline").waitFor({ timeout: 30000 });
  await phone.setOffline(true);
  await page.reload();
  await page.getByRole("button", {name:"Flower",exact:true}).click();
  await page.locator(".repeat").waitFor();
  await page.waitForFunction(() => document.querySelector(".welcome img").naturalWidth > 0);
  await phone.setOffline(false);

  // A new release with one changed photo fetches the shell and nothing else.
  const photo = /"(\/photos\/[^"]+)":\["([0-9a-f]+)"/.exec(worker);
  worker = worker.replace(photo[0], `"${photo[1]}":["changed00000"`).replace(/const VERSION="/, '$&next');
  sent = [];
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    const changed = new Promise((ok) => navigator.serviceWorker.addEventListener("controllerchange", ok, { once: true }));
    await registration.update();
    await changed;
  });
  assert.ok(!sent.some(([p]) => /^\/(photos|lesson-voice)\//.test(p)));
  sent = [];
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await save.click();
  await page.getByText("Words saved for offline").waitFor();
  assert.deepEqual(sent.map(([p]) => p), [photo[1]], "Only the changed photo");
  // The new worker clears the old shell once it has finished activating.
  await page.waitForFunction(async () => (await caches.keys()).length === 2);
  assert.deepEqual(errors, []);
  await phone.close();

  // A desktop saves lessons quietly in the background.
  const desktop = await browser.newContext();
  const wide = await desktop.newPage();
  await wide.goto(url);
  await wide.waitForFunction(() => navigator.serviceWorker.controller);
  await wide.getByRole("button", { name: "Settings", exact: true }).click();
  const quiet = await wide.evaluate(() => navigator.connection?.type ?? "unknown");
  await wide.getByText("Words saved for offline").waitFor({ timeout: 30000 });
  console.log("Lessons on demand, offline use, retry, update and background saving passed ·", quiet);
} finally {
  await browser.close();
  server.close();
}
