import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lessons } from "./src/lessons.ts";
import { presetAudio } from "./src/lessonAudio.ts";

const app = await preview({ preview: { host: "127.0.0.1", port: 4495 } });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--mute-audio"],
});
try {
  for (const width of [390, 1366]) {
    const p = await browser.newPage({
      viewport: { width, height: 850 },
      serviceWorkers: "block",
    });
    p.setDefaultTimeout(5000);
    const requested = [];
    const fixture =
      "data:audio/wav;base64," +
      readFileSync("public/neha-welcome.wav").toString("base64");
    await p.route("**/api/**", (r) => {
      if (r.request().url().endsWith("/speech/synthesize")) {
        const { text, language } = r.request().postDataJSON();
        requested.push({ text, language });
        return r.fulfill({ json: { audioUrl: fixture } });
      }
      return r.abort();
    });
    await p.addInitScript(() => {
      window.plays = [];
      window.taps = 0;
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        window.plays.push([
          this.src.startsWith("data:") ? "tts" : new URL(this.src).pathname,
          this.playbackRate,
        ]);
        return play.call(this);
      };
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...args) {
        window.taps++;
        return start.apply(this, args);
      };
    });
    await p.goto(app.resolvedUrls.local[0]);
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    const check = async (n, line, rate = 1) => {
      await p.waitForFunction((n) => window.plays.length >= n, n);
      const plays = await p.evaluate(() => window.plays);
      assert.equal(plays.length, n);
      assert.deepEqual(plays.at(-1), [presetAudio(line) ?? "tts", rate]);
      if (!presetAudio(line))
        assert.deepEqual(requested.at(-1), { text: line, language: "kn" });
    };
    await click("Words");
    const steps = lessons(0)[0];
    for (const [i, step] of steps.entries()) {
      if (i) await click("Skip speaking");
      await check(i + 1, step.sentence[0]);
    }
    await p.locator(".word-pair button").click();
    await check(6, "ಎಷ್ಟು");
    await click("Listen");
    await check(7, "ಎಷ್ಟು ಆಗುತ್ತೆ?");
    await click("Slowly");
    await check(8, "ಎಷ್ಟು ಆಗುತ್ತೆ?", 0.7);
    assert.equal(await p.evaluate(() => window.taps), 0);
    await p.close();
    console.log(
      width,
      "Auto ride autoplay, isolated word, sentence, slow replay and no tap overlay passed",
    );
  }
} finally {
  await browser.close();
  await app.close();
}
