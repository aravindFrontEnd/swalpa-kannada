import {presetAudio} from "./src/lessonAudio.ts";
import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { dailyPlan, dailyKey } from "./src/dailyDeck.ts";
import { bookKey } from "./src/learning.ts";
import { mkdirSync } from "node:fs";
mkdirSync("artifacts", { recursive: true });
const app = await preview({ preview: { host: "127.0.0.1", port: 4402 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [width, day, lang] of [
    [390, 20811, 0],
    [1280, 20812, 0],
    [360, 20813, 1],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      timezoneId: "Asia/Kolkata",
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    page.setDefaultTimeout(6500);
    const errors = [],
      calls = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/api/**", (r) => {
      calls.push(r.request().url());
      return r.abort();
    });
    await page.clock.setFixedTime(new Date((day + 0.25) * 86400000));
    await page.addInitScript((lang) => {
      window.played = [];
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        window.played.push(new URL(this.src).pathname);
        return play.call(this);
      };
      if (!localStorage["swalpa-1"])
        localStorage.setItem("swalpa-1", JSON.stringify({ lang }));
    }, lang);
    await page.goto(app.resolvedUrls.local[0]);
    const l = (s) => page.locator(s);
    const shot = async (name) =>
      page.screenshot({
        path: "artifacts/daily-" + name + "-" + width + ".png",
      });
    const { card, tasks, choices } = dailyPlan(day);
    const read = (key) =>
      page.evaluate((k) => JSON.parse(localStorage[k]), key);
    const fit = async () =>
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    const open = async () => {
      await l(".daily-card .cover").click();
      await l(".daily-lesson").waitFor();
    };
    await l(".daily-card img").evaluate((x) => x.decode());
    assert.equal(await l(".daily-card h3").textContent(), card.row[0]);
    await l(".daily-card").evaluate((el) =>
      el.scrollIntoView({ block: "center" }),
    );
    await l(".splash").waitFor({ state: "hidden" });
    await page.evaluate(() => scrollTo(0, 0));
    await shot("home");
    await l(".daily-card").evaluate((el) =>
      el.scrollIntoView({ block: "center" }),
    );
    await l(".daily-card").screenshot({
      path: "artifacts/daily-card-" + width + ".png",
    });
    await page.click('[title="Unmute"]');
    await l(".daily-card .round").click();
    await l(".daily-card .round").click();
    const clip = presetAudio(card.row[0]);
    assert.deepEqual(await page.evaluate(()=>window.played),[clip,clip]);
    await page.click('[title="Mute all sound"]');
    await open();
    for (const [step, task] of tasks.entries()) {
      const correct = choices(step).indexOf(card);
      await fit();
      if (task === "picture")
        await l(".daily-options img").evaluateAll((imgs) =>
          Promise.all(imgs.map((x) => x.decode())),
        );
      if (task === "sentence")
        assert.match(await l(".daily-line h2").innerText(), /_____/);
      if (task === "listen") {
        assert.ok(await l(".daily-options button").first().isDisabled());
        await l(".daily-lesson .cta").click();
        await page.waitForSelector(".daily-options button:enabled");
      }
      await shot(task);
      if (step === 0) {
        await l(".daily-options button")
          .nth((correct + 1) % 3)
          .click();
        assert.equal((await read(bookKey))[card.row[0]].wrong, 1);
        await page.reload();
        await open();
      }
      if (task === "recall") {
        await l(".daily-lesson input").fill(card.row[1]);
        await l(".daily-lesson .cta").click();
      } else await l(".daily-options button").nth(correct).click();
      await l(".daily-lesson [role=status] .cta").waitFor();
      if (step === 1) {
        await page.reload();
        await open();
        assert.ok((await read(dailyKey)).solved);
      }
      await l(".daily-lesson [role=status] .cta").click();
    }
    assert.equal((await read("swalpa-1")).days[day].xp, 15);
    assert.equal((await read(dailyKey)).step, 3);
    await fit();
    await shot("complete");
    await l(".daily-lesson .choice").last().click();
    assert.equal(
      await l("select[aria-label=Word] option:checked").innerText(),
      card.row[0],
    );
    await l("[aria-label=Back]").click();
    await l(".daily-lesson .choice").first().click();
    for (const [i, task] of tasks.entries()) {
      if (task === "listen") await l(".read-instead").click();
      if (task === "recall") {
        await l(".daily-lesson input").fill(card.row[0]);
        await l(".daily-lesson .cta").click();
      } else
        await l(".daily-options button").nth(choices(i).indexOf(card)).click();
      await l(".daily-lesson [role=status] .cta").click();
    }
    assert.equal((await read("swalpa-1")).days[day].xp, 15);
    assert.equal((await read(bookKey))[card.row[0]].wrong, 1);
    assert.deepEqual(errors, []);
    assert.deepEqual(calls, []);
    console.log("passed", width, card.row[2], tasks);
    await page.close();
  }
} finally {
  await browser.close();
  await app.close();
}
