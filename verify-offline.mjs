import photos from "./src/lessonPhotos.json" with { type: "json" };
import { vocabulary } from "./src/learning.ts";
import { presetAudio } from "./src/lessonAudio.ts";
import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const app = await preview({ preview: { host: "127.0.0.1", port: 4288 } });
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const p = await browser.newPage({ reducedMotion: "reduce" });
  p.setDefaultTimeout(6000);
  await p.addInitScript(() => {
    window.playCount = 0;
    const orig = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      window.playCount++;
      window.lastVoice = this.src;
      return orig.call(this);
    };
    speechSynthesis.speak = () => {
      window.deviceVoice = true;
    };
  });
  await p.goto(app.resolvedUrls.local[0]);
  await p.waitForFunction(
    () => navigator.serviceWorker.controller !== null,
    undefined,
    { timeout: 25000 },
  );
  await p.click('[title="Unmute"]');
  await p.click('[title="Mute all sound"]');
  await p.context().setOffline(true);
  await p.reload();
  await p.click(".lavender .round");
  await p.click(".mascot");
  assert.equal(await p.evaluate(() => window.playCount), 0);
  await p.click('[title="Unmute"]');
  await p.click(".lavender .round");
  assert(await p.evaluate(() => window.playCount > 0));
  assert.match(
    await p.evaluate(() => window.lastVoice),
    /\/lesson-voice\/[a-f0-9]+\.wav$/,
  );
  assert.equal(await p.evaluate(() => !!window.deviceVoice), false);
  const pictures = Object.values(photos).flat();
  await p.evaluate(async (files) => {
    for (let i = 0; i < files.length; i += 12)
      await Promise.all(
        files.slice(i, i + 12).map(async (url) => {
          const img = new Image();
          img.src = url;
          await img.decode();
        }),
      );
  }, pictures);
  console.log(pictures.length, "pictures decoded offline");
  const urls = vocabulary.map((row) => presetAudio(row[0]));
  assert.ok(urls.every(Boolean));
  const results = await p.evaluate(async (files) => {
    const decoder = new OfflineAudioContext(1, 1, 22050);
    const bad = [];
    for (let i = 0; i < files.length; i += 8) {
      await Promise.all(
        files.slice(i, i + 8).map(async (url) => {
          try {
            const response = await fetch(url);
            if (!response.ok) throw Error();
            const audio = await decoder.decodeAudioData(
              await response.arrayBuffer(),
            );
            if (
              audio.duration < 0.05 ||
              !audio.getChannelData(0).some((v) => Math.abs(v) > 0.001)
            )
              bad.push(url);
          } catch {
            bad.push(url);
          }
        }),
      );
    }
    return bad;
  }, urls);
  assert.deepEqual(results, []);
  console.log(urls.length, "lesson clips decoded offline");
  console.log("Offline reload, mute, unmute and cached Kannada audio passed");
} finally {
  await browser.close();
  await app.close();
}
