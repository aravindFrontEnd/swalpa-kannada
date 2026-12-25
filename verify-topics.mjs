import { chromium } from "playwright";
import { preview } from "vite";
import { topics } from "./src/topics.ts";
import { presetAudio } from "./src/lessonAudio.ts";
import assert from "node:assert/strict";
import { statSync, mkdirSync } from "node:fs";
mkdirSync("artifacts", { recursive: true });
for (const topic of topics)
  for (const { row, art, variants } of topic.cards) {
    assert(row.length === 6 && row.every(Boolean));
    if (art.startsWith("/")) {
      assert.ok(variants?.length);
      for (const path of variants) assert(statSync("dist" + path).size > 100);
    }
    assert(statSync("dist" + presetAudio(row[0])).size > 1000);
    if (art.startsWith("/")) assert(statSync("dist" + art).size > 1000);
  }
const server = await preview({ preview: { host: "127.0.0.1", port: 4392 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1280]) {
    const p = await browser.newPage({
      viewport: { width, height: 844 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(5000);
    const l = (s) => p.locator(s);
    const check = async () =>
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    const state = () => p.evaluate(() => JSON.parse(localStorage["swalpa-1"]));
    await p.goto(server.resolvedUrls.local[0]);
    await p.getByText("Learn", { exact: true }).click();
    await l(".topic-cover img").evaluateAll((a) =>
      Promise.all(a.map((x) => x.decode())),
    );
    await p.screenshot({ path: "artifacts/shelf" + width + ".png" });
    await check();
    for (const [id, topic] of topics.entries()) {
      await l(".topic-grid button").nth(id).click();
      while (await p.getByText(/More shades/).count())
        await p.getByText(/More shades/).click();
      assert.equal(await l(".topic-word").count(), topic.cards.length);
      await l(".topic-word img").evaluateAll((a) =>
        Promise.all(a.map((x) => x.decode())),
      );
      if (id === 1)
        await p.screenshot({ path: "artifacts/veggies" + width + ".png" });
      await check();
      await l(".topic-word").first().click();
      if (topic.cards[0].variants) {
        const main = l("dialog .flash > img"),
          before = await main.getAttribute("src");
        await l("dialog .photo-picker button").nth(1).click();
        await main.evaluate((img) => img.decode());
        assert.notEqual(await main.getAttribute("src"), before);
        if (id === 1)
          await p.screenshot({ path: "artifacts/variants" + width + ".png" });
      }
      await l('dialog [aria-label="Next"]').click();
      assert.equal(await l("dialog strong").innerText(), topic.cards[1].row[0]);
      await l(".close-card").click();
      if (id === 5)
        assert.equal(
          await l(".topic-word").last().locator(".dots i").count(),
          20,
        );
      await l("[aria-label=Back]").click();
    }
    console.log(width, "all lessons passed");
    if (width === 390) {
      await l(".topic-grid button").nth(4).click();
      await l(".topic-page .cta").first().click();
      const playRound = async (miss = false, topicId = 4) => {
        for (let i = 0; i < 8; i++) {
          const meaning = await l(".picture-quiz>p").innerText();
          const row = topics[topicId].cards.find(
            (c) => c.row[2] === meaning,
          ).row;
          if (i === 0 && miss) {
            await l(".word-options .choice")
              .filter({ hasNot: p.getByText(row[0], { exact: true }) })
              .first()
              .click();
            assert("quiz400" in (await state()).errors);
          }
          if (await l(".photo-options").count()) {
            if (i === 1 && topicId === 1)
              await p.screenshot({ path: "artifacts/choose-picture.png" });
            await p.getByRole("button", { name: meaning, exact: true }).click();
          } else
            await l(".word-options .choice")
              .filter({ has: p.getByText(row[0], { exact: true }) })
              .click();
          await l(".picture-quiz .cta").click();
        }
      };
      await playRound(true);
      assert.deepEqual((await state()).errors, {});
      assert.match(await l(".paper").innerText(), /7 \/ 26 correct/i);
      await l(".paper .cta").click();
      await p.reload();
      await p.getByText("Learn", { exact: true }).click();
      const family = l(".topic-grid button").nth(4);
      assert.match(await family.innerText(), /7 \/ 26 correct/i);
      assert.equal(await family.locator(".completed").count(), 0);
      await family.click();
      await l(".topic-page .cta").first().click();
      assert.equal(await l(".picture-quiz>p").innerText(), "Mother");
      for (let r = 0; r < 3; r++) {
        await playRound();
        if (r < 2) await p.getByText("Next round", { exact: true }).click();
      }
      await l(".paper .cta").click();
      await family.locator(".completed").waitFor();
      assert.match(await family.innerText(), /26 \/ 26 correct/i);
      await l(".topic-grid button").nth(1).click();
      await l(".topic-page .cta").first().click();
      await playRound(false, 1);
      await l(".paper .cta").click();
      await p.click(".language");
      await p.getByText("தமிழ்", { exact: true }).click();
      await l(".topic-grid button").nth(4).click();
      assert((await l(".topic-word").nth(4).innerText()).includes("அக்கா"));
      await check();
      console.log("Family quiz, notebook, reload and Tamil passed");
    }
    assert.deepEqual(errors, []);
  }
} finally {
  await browser.close();
  await server.close();
}
