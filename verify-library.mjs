import { chromium } from "playwright";
import { preview } from "vite";
import { dailyPlan, dailyKey, deck, wordLibrary } from "./src/dailyDeck.ts";
import assert from "node:assert/strict";
const server = await preview({ preview: { host: "127.0.0.1", port: 4410 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 860 },
    reducedMotion: "reduce",
    timezoneId: "Asia/Kolkata",
    serviceWorkers: "block",
  });
  const errors = [],
    calls = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text().slice(0, 125));
  });
  page.setDefaultTimeout(5500);
  await page.route("**/api/**", (route) => {
    calls.push(route.request().url());
    return route.abort();
  });
  const day = 20812;
  await page.clock.setFixedTime(new Date((day + 0.25) * 86400000));
  const daily = JSON.stringify({
    day,
    step: 1,
    attempts: [true],
    solved: false,
  });
  await page.addInitScript(({ key, data }) => localStorage.setItem(key, data), {
    key: dailyKey,
    data: daily,
  });
  const get = (s) => page.locator(s);
  const click = (name) => page.getByText(name, { exact: true }).first().click();
  await page.goto(server.resolvedUrls.local[0]);
  await click("Learn");
  await click("Vocabulary");
  await get("input[type=search]").fill("butterfly");
  assert.equal(await get("section.entry").count(), 1);
  await get("section.entry img").evaluate((i) => i.decode());
  await get("section.entry summary").click();
  await get("section.entry .mini-practice").waitFor();
  await page.screenshot({ path: "artifacts/word-search.png" });
  const match = deck.findIndex((c) => c.row[2] === "Butterfly");
  await get("section.entry .mini-practice").click();
  const plan = dailyPlan(day, match);
  for (let i = 0; i < 3; i++) {
    const right = plan.choices(i).indexOf(plan.card);
    await get(".daily-options button").nth(right).click();
    await get(".daily-lesson [role=status] .cta").click();
  }
  await click("Practice complete");
  assert.equal(
    await page.evaluate((key) => localStorage.getItem(key), dailyKey),
    daily,
  );
  assert.equal(
    await page.evaluate(
      () => Object.keys(JSON.parse(localStorage["swalpa-1"]).days).length,
    ),
    0,
  );
  await get(".daily-lesson .cta").click();
  await get("input[type=search]").waitFor();
  await get("[aria-label=Back]").click();
  await get(".topic-grid button").nth(1).click();
  await get(".topic-word").first().click();
  await get("dialog summary").click();
  await get("dialog .mini-practice").waitFor();
  await page.screenshot({ path: "artifacts/word-lesson.png" });
  await get("dialog .mini-practice").click();
  await get(".daily-options").waitFor();
  await get("[aria-label=Back]").click();
  await get(".topic-word").first().waitFor();
  assert.equal(
    await get(".topic-word strong").first().innerText(),
    deck[0].row[0],
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(calls, []);
  console.log(
    wordLibrary.length,
    "entries, vocabulary and picture practice, no duplicate XP, preserved daily progress, no network calls to AI",
  );
} finally {
  await browser.close();
  await server.close();
}
