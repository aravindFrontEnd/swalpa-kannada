// The real server and app, with a slow stand-in for Sarvam.
import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { createApp } from "./server/app.ts";
mkdirSync("artifacts", { recursive: true });
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const mp3 = readFileSync("public/ratan-welcome.mp3");
const kannada = "ಎರಡು ಟಿಕೆಟ್ ಕೊಡಿ.";
const heard = ["ಎರಡು ಕೊಡಿ", "ಎರಡು ticket ಕೊಡಿ"];
let speechDone = 0, cut = false;
const json = (value) => new Response(JSON.stringify(value));
async function sarvam(url, { body }) {
  const path = new URL(url).pathname;
  if (path === "/speech-to-text") return json({ transcript: heard.shift(), language_code: "kn-IN" });
  if (path === "/text-to-speech/stream") {
    speechDone = 0;
    return new Response(new ReadableStream({ async start(c) {
      const step = Math.ceil(mp3.length / 4);
      for (let at = 0; at < mp3.length; at += step) {
        c.enqueue(mp3.subarray(at, at + step));
        await wait(500);
        if (cut) return c.error(Error("lost"));
      }
      c.close(); speechDone = Date.now();
    } }), { headers: { "Content-Type": "audio/mpeg" } });
  }
  const data = JSON.parse(body);
  if (path === "/v2/systemone") return json({ answers: {
    intent: { choice: "relevant" }, manners: { choice: "clean" }, relevance: { choice: "relevant" },
    // Reply subtitles score low. A translation scores well.
    match: { noul: data.state.original ? 0.97 : 0.72 } } });
  assert.equal(path, "/v2/chat/completions");
  const { schema } = data.response_format.json_schema;
  const user = JSON.parse(data.messages[1].content);
  let value;
  if (schema.properties.reply) value = { unclear: false, memory: "m", reply: { kn: "ಸರಿ, ತಗೊಳ್ಳಿ.", roman: "x", en: "Okay, here you go." }, next: { first: "Thanks", second: "How much is it?" } };
  else { await wait(1500); value = { line: user.kannada ? "Give two tickets." : kannada }; }
  return json({ choices: [{ message: { content: JSON.stringify(value) } }] });
}
const server = createApp({ key: "TEST", enabled: true, fetcher: sarvam });
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
process.env.SWALPA_API_PORT = String(server.address().port);
const app = await preview({ preview: { host: "127.0.0.1", port: 4481 } });
const browser = await chromium.launch({ channel: "chrome", args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
try {
  for (const width of [1366, 390]) {
    heard.splice(0, 9, "ಎರಡು ಕೊಡಿ", "ಎರಡು ticket ಕೊಡಿ"); cut = false;
    const page = await browser.newPage({ viewport: { width, height: 870 }, permissions: ["microphone"], serviceWorkers: "block" });
    page.setDefaultTimeout(9000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      window.clips = [];
      HTMLMediaElement.prototype.play = function () { window.clips.push(this); return play.call(this); };
    });
    await page.goto(app.resolvedUrls.local[0]);
    const click = (name) => page.getByRole("button", { name, exact: typeof name === "string" }).click();
    if (width === 390) await click("All tapes");
    await click("Talk to Prakash");
    const say = async (text) => {  await page.locator(".arcade textarea").fill(text); await click("Send"); };
    // A new sentence each time, because the server remembers translations.
    await say(width === 390 ? "Two tickets please" : "Give me two tickets");
    await page.getByText("Okay, here you go.").waitFor();
    // The reply is on screen while the translation is still being made.
    await page.getByText("Putting your line into Kannada…").waitFor();
    assert.equal(await page.locator(".say-it").count(), 0);
    assert.match(await page.locator(".driver-chat.now .match").innerText(), /72%/);
    assert.equal(await page.getByText(/wasn.t clear/).count(), 0);
    if (width === 1366) {
      // …and it is being spoken before Bulbul has finished.
      await page.waitForFunction(() => { const clip = window.clips.at(-1); return clip?.src.startsWith("blob:") && clip.currentTime > 0.1; });
      assert.equal(speechDone, 0, "speech was still arriving");
      await page.waitForFunction(() => window.clips.at(-1).ended, undefined, { timeout: 15000 });
      const played = await page.evaluate(() => window.clips.at(-1).currentTime);
      assert.ok(played > 1.5, "the whole clip played: " + played);
    }
    await page.locator(".say-it").getByText(kannada, { exact: true }).waitFor();
    
    await page.locator(".say-again").scrollIntoViewIfNeeded();
    const attempt = async (label) => {
      await click(label);
      assert.ok(await page.locator(".composer textarea").isDisabled());
      await wait(900);
      await click(/^Done · /);
    };
    await attempt("Say the line");
    await page.locator(".heard-line .missed").waitFor();
    assert.equal((await page.locator(".heard-line .missed").innerText()).trim(), "ಟಿಕೆಟ್");
    await page.getByText("You said 2 of 3 words").waitFor();
    await page.screenshot({ path: `artifacts/practice${width}.png`, animations: "disabled" });
    await attempt("Say it again");
    await page.getByText("You said 3 of 3 words · up from 2").waitFor();
    await page.screenshot({ path: `artifacts/practice-done${width}.png`, animations: "disabled" });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    // A second message can be sent, and the practice result stays with the first.
    await say("How much is it?");
    await page.locator(".my-chat").nth(1).waitFor();
    await page.getByText("You said 3 of 3 words · up from 2").waitFor();
    // The same reply is replayed from the saved copy.
    await page.waitForFunction(() => window.clips.at(-1).src.startsWith("data:audio/mpeg"));
    // A voice that breaks off is reported, and the chat goes on.
    if (width === 1366) {
      cut = true;
      await page.locator(".driver-chat").last().getByText("English", { exact: true }).click();
      await page.getByText(/The voice was cut off/).waitFor();
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log(width, "reply before translation, streamed voice, low score and speaking practice passed");
  }
} finally {
  await browser.close();
  await app.close();
  server.close();
}
