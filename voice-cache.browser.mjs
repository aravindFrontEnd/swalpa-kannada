import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { presetAudio } from "./src/lessonAudio.ts";

const browser = await chromium.launch({ channel: "chrome" });
const fixture =
  "data:audio/wav;base64," +
  readFileSync("public" + presetAudio("ಕಾಫಿ")).toString("base64");
try {
  const page = await browser.newPage({ serviceWorkers: "block" });
  const calls = [];
  await page.route("**/api/**", async (route) => {
    if (!route.request().url().endsWith("/speech/synthesize"))
      return route.fulfill({ json: { configured: false } });
    calls.push(route.request().postDataJSON());
    await route.fulfill({
      json: {
        audioUrl: calls.length === 3 ? "data:audio/wav;base64,AA==" : fixture,
      },
    });
  });
  await page.goto("http://127.0.0.1:5174");
  async function speak(inputs) {
    return page.evaluate(async (items) => {
      const { SarvamAIProvider } = await import("/src/ai/SarvamAIProvider.ts");
      return Promise.all(
        items.map(async ([text, lang]) => {
          const result = await new SarvamAIProvider().textToSpeech.synthesize(
            text,
            lang,
          );
          return result.source;
        }),
      );
    }, inputs);
  }
  assert.deepEqual(await speak([["ಕಾಫಿ", "kn"]]), ["local"]);
  assert.equal(calls.length, 0);
  const first = ["Next stop please", "en"];
  await speak([first, [" Next  stop please ", "en"]]);
  assert.deepEqual(calls, [{ text: first[0], language: "en" }]);
  await speak([[first[0], "ta"]]);
  assert.equal(calls.length, 2);
  const other = ["Which stop?", "en"];
  await assert.rejects(speak([other]), /valid Sarvam audio/);
  await speak([other]);
  assert.equal(calls.length, 4);
  await page.reload();
  await page.evaluate(() => import("/src/ai/SarvamAIProvider.ts"));
  await page.context().setOffline(true);
  assert.deepEqual(await speak([first, other]), ["local", "local"]);
  assert.equal(calls.length, 4);
  console.log(
    "Bundled Kannada, concurrent replay, language separation, invalid audio retry and offline reuse across reload passed",
  );
} finally {
  await browser.close();
}
