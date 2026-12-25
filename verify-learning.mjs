import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { bookKey } from "./src/learning.ts";
import { topics } from "./src/topics.ts";
const server = await preview({ preview: { host: "127.0.0.1", port: 4399 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1280]) {
    const p = await browser.newPage({
      viewport: { width, height: 850 },
      serviceWorkers: "block",
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (err) => errors.push(err.message));
    let voice = 0;
    await p.addInitScript(() => {
      window.played = [];
      HTMLMediaElement.prototype.play = async function () {
        window.played.push(this.src);
      };
    });
    await p.route("**/api/**", (route) => {
      if (
        route.request().url().endsWith("/speech/synthesize") &&
        route.request().headers()["x-swalpa-client"] === "1"
      )
        voice++;
      return route.fulfill({
        json: { source: "sarvam", audioUrl: "data:audio/wav;base64,AA==" },
      });
    });

    await p.route(/\/(gallery|letters|topics)\/\d+\.webp$/, (route) =>
      route.abort(),
    );
    const l = (s) => p.locator(s),
      click = (selector) => l(selector).first().click(),
      press = (t) => p.getByText(t, { exact: true }).first().click();
    const fits = async () =>
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    await p.addInitScript(() => {
      if (!localStorage.getItem("swalpa-1"))
        localStorage.setItem(
          "swalpa-1",
          JSON.stringify({
            days: { 123: { xp: 20, events: ["story0"] } },
            errors: { story0: 123, talk3: 123, talk1: 124 },
          }),
        );
    });
    await p.goto(server.resolvedUrls.local[0]);
    const saved = await p.evaluate(() =>
      JSON.parse(localStorage.getItem("swalpa-1")),
    );
    assert.deepEqual(saved.errors, { talk1: 124 });
    assert.equal(saved.days[123].xp, 20);

    await l(".splash").waitFor({ state: "hidden" });
    await p.screenshot({ path: "artifacts/home-new" + width + ".png" });
    await click(".welcome .cta");
    assert.equal(await l(".scenario").count(), 4);
    assert.doesNotMatch(
      await l("main").innerText(),
      /milestone|journey|darshini|mini story/i,
    );
    await p.mouse.move(1, 1);
    await p.screenshot({
      path: "artifacts/scenarios" + width + ".png",
      fullPage: true,
    });
    await fits();
    await press("Learn");
    await press("Aa · Large print");
    await press("Scenarios");
    await fits();
    await l(".learn-words").nth(1).click();
    for (let i = 0; i < 5; i++) {
      await click(".drill .choice");
      await press("Next");
    }
    await press("Practise again");

    await press("Recall");
    await press("Show answer");
    await fits();
    await p.reload();
    assert.equal(
      await p.evaluate(
        (k) => Object.keys(JSON.parse(localStorage[k])).length,
        bookKey,
      ),
      5,
    );
    await press("Scenarios");
    await l(".learn-words").nth(2).click();
    for (let i = 0; i < 5; i++) {
      await press("Choose");
      await click(".drill .choice");
      await press("Next");
    }
    await click(".drill .cta");
    assert.match(await l(".bar").innerText(), /Market/);
    await click("[aria-label=Back]");
    await click("[aria-label=Back]");
    await press("Learn");
    await l(".topic-cover img").evaluateAll((a) =>
      Promise.all(a.map((x) => x.decode())),
    );
    await click(".topic-grid button");
    await l("input[type=color]").fill(topics[0].cards[77].art);
    assert.equal(
      await l(".palette strong").innerText(),
      topics[0].cards[77].row[0],
    );
    await fits();
    await click("[title=Unmute]");
    await click(".palette button");
    await click(".palette button");
    const clips = await p.evaluate(() => window.played);
    assert.equal(clips.length, 2);
    assert.equal(clips[0], clips[1]);
    assert.match(clips[0], /lesson-voice.*wav$/);
    assert.equal(voice, 0);
    await click('[title="Mute all sound"]');
    await click("[aria-label=Back]");
    await press("Kannada alphabet");
    await click(".letter-lab summary");
    await press("Joined letters");
    assert.equal(await l(".letter-tiles button").count(), 34);
    await click(".letter-tiles button");
    await l("canvas").waitFor();
    await click("[aria-label=Back]");
    await l(".letters").waitFor();
    await fits();
    assert.deepEqual(errors, []);
    console.log(
      width,
      "scenarios, review, colour, audio reuse, alphabet passed",
    );
    await p.close();
  }
} finally {
  await browser.close();
  await server.close();
}
