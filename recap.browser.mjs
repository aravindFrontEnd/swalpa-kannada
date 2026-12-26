// Finish a chat, read the recap, then practise a saved sentence.
import { preview } from "vite";
import { chromium } from "playwright";
import { initial } from "./src/arcade/ride.ts";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("artifacts", { recursive: true });
const app = await preview({ preview: { host: "127.0.0.1", port: 4527 } });
const browser = await chromium.launch({ channel: "chrome" });
const kannada = {
  "How much for a kilo of tomatoes?": ["ಒಂದು ಕಿಲೋ ಟೊಮೇಟೊ ಎಷ್ಟು?", "Ondu kilo tometo eshtu?"],
  "ನೀರು ಕೊಡಿ": ["ನೀರು ಕೊಡಿ", "Neeru kodi"],
};
async function run(width) {
  const page = await browser.newPage({
    viewport: { width, height: 844 },
    serviceWorkers: "block",
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/api/**", (route) => {
    const url = route.request().url();
    if (url.endsWith("status"))
      return route.fulfill({ json: { enabled: true, configured: true } });
    if (!url.endsWith("interpret")) return route.abort();
    const { text } = route.request().postDataJSON();
    const [kn, roman] = kannada[text] ?? ["", ""];
    return route.fulfill({
      json: {
        move: { kannada: kn, roman },
        unclear: !kn,
        ride: { ...initial(), reply: { kn: "ಸರಿ.", roman: "Sari.", en: "Okay.", ta: "சரி." } },
      },
    });
  });
  await page.goto(app.resolvedUrls.local[0]);
  const click = (name) => page.getByRole("button", { name, exact: typeof name === "string" }).click();
  if (page.viewportSize().width <= 820) await page.getByRole("button", {name:"All tapes",exact:true}).click();
  await click("Talk to Lakshmi");
  await page.getByRole("button", { name: "Speak your reply" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Finish" }).count(), 0);
  let sent = 0;
  for (const text of [...Object.keys(kannada), "blah blah"]) {
    
    await page.locator(".arcade textarea").fill(text);
    await click("Send");
    await page.locator(".my-chat").nth(sent++).waitFor();
    await page.getByRole("button", { name: "Finish" }).waitFor();
  }
  await click("Finish");
  await page.getByRole("heading", { name: "Chat recap" }).waitFor();
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Chat recap");
  const text = await page.locator(".recap").innerText();
  for (const part of ["Try these in Kannada", "ಒಂದು ಕಿಲೋ ಟೊಮೇಟೊ ಎಷ್ಟು?", "You said these", "ನೀರು ಕೊಡಿ", "didn’t catch these", "blah blah"])
    assert.ok(text.includes(part), part);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({ path: `artifacts/recap-${width}.png` });
  await click("Keep talking");
  assert.equal(await page.locator(".my-chat").count(), 3);
  await click("Finish");
  await click(/^Add to review/);
  await page.getByText("Added to your review").waitFor();
  await page.screenshot({ path: `artifacts/recap-added-${width}.png` });
  await click("Review now");
  await page.getByText("Review · 1/", { exact: false }).waitFor();
  await page.locator(".drill h3, .drill h2").first().waitFor();
  assert.ok((await page.locator(".drill").innerText()).includes("How much for a kilo of tomatoes?"));
  await page.screenshot({ path: `artifacts/recap-review-${width}.png` });
  await page.locator(".drill .choice", { hasText: "ಒಂದು ಕಿಲೋ ಟೊಮೇಟೊ ಎಷ್ಟು?" }).click();
  await page.getByText("Correct", { exact: true }).waitFor();
  // Back must return to the same person, not to the auto ride.
  await click("Back");
  await page.locator(".chat-bar").getByText("Lakshmi").waitFor();
  assert.equal(await page.locator(".my-chat").count(), 3);
  await click("Finish");
  await click("Start again");
  assert.equal(await page.locator(".my-chat").count(), 0);
  await page.getByRole("button", { name: "Speak your reply" }).waitFor();
  assert.deepEqual(errors, []);
  await page.close();
}
try {
  await Promise.all([run(1366), run(390)]);
  console.log("Recap, review and return to chat passed");
} finally {
  await browser.close();
  await app.close();
}
