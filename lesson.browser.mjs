import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { lessons } from "./src/lessons.ts";
mkdirSync("artifacts", { recursive: true });
const app = await preview({ preview: { host: "127.0.0.1", port: 4483 } });
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });
async function run(width) {
  const page = await browser.newPage({ viewport: { width, height: 860 }, permissions: ["microphone"], serviceWorkers: "block" });
  page.setDefaultTimeout(6000);
  const errors = [], heard = [];
  let fail = false;
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/api/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    if (!path.endsWith("transcribe")) return route.fulfill({ status: 503, json: { error: "No voice in this test" } });
    assert.equal(route.request().postDataJSON().practice, true);
    if (fail) { fail = false; return route.fulfill({ status: 503, json: { error: "Sarvam is resting" } }); }
    return route.fulfill({ json: { text: heard.shift(), language: "kn" } });
  });
  await page.goto(app.resolvedUrls.local[0]);
  const click = (name) => page.getByRole("button", { name, exact: typeof name === "string" }).click();
  if (width < 800) {
    await click("All tapes");
    await click("City bus · Prakash");
  } else for (let i = 0; i < 3; i++) // The fourth tape.
    await click("Next tape");
  await click("Words");
  const steps = lessons(4)[0];
  const speak = async (label) => { await click(label); await page.waitForTimeout(700); await click(/^Done · /); };
  const shot = (name) => page.screenshot({ path: `artifacts/lesson-${name}${width}.png`, animations: "disabled", fullPage: true });
  for (const [i, { word, sentence }] of steps.entries()) {
    // The word is taught first. Nothing is asked yet.
    await page.getByRole("heading", { name: word[0], exact: true }).waitFor();
    await page.getByRole("heading", { name: word[2], exact: true }).waitFor();
    if (i === 0) await page.waitForFunction(() => document.querySelector(".lesson-picture img").naturalWidth > 0);
    if (i < 2) await shot("word" + i + "-");
    
    await page.getByRole("heading", { name: sentence[2], exact: true }).waitFor();
    if (i === 0) await shot("sentence");
    
    if (i === 4) { await click("Skip speaking"); break; }
    if (i === 0) {
      fail = true;
      await speak("Say it in Kannada");
      await page.getByText("Sarvam is resting").waitFor();
      heard.push("ಎಲ್ಲಿ", sentence[0]);
      await speak("Say it in Kannada");
      await page.getByText(/^Almost!/).waitFor();
      assert.equal((await page.locator(".missed").innerText()).trim(), "ಬಸ್");
      await shot("almost");
      await speak("Say it again");
    } else { heard.push(sentence[0]); await speak("Say it in Kannada"); }
    await page.getByText("Passed!").waitFor();
    if (i === 0) await shot("passed");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await click("Next");
  }
  await page.getByText("4/5").waitFor();
  await shot("done");
  await click("Quick quiz on these words");
  for (let i = 0; i < 5; i++) {
    await page.getByText("Which one is this in Kannada?").waitFor();
    if (i === 0) { assert.equal(await page.locator(".skill-switch").count(), 0); await shot("quiz"); }
    await page.locator(".choice", { hasText: steps[i].word[0] }).click();
    await page.getByText("Correct", { exact: true }).waitFor();
    await click("Next");
  }
  await page.locator(".drill").getByRole("button", { name: "Back" }).click();
  await click(/^Conversation · City bus/);
  await page.locator(".chat-bar").getByText("Prakash").waitFor();
  assert.deepEqual(errors, []);
  console.log(width, "word, sentence, speaking, retry, skip, quiz and chat passed");
}
try { await Promise.all([run(1366), run(390)]); }
finally { await browser.close(); await app.close(); }
