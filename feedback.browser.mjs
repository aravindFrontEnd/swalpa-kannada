import { chromium } from "playwright";
import assert from "node:assert/strict";
import { preview } from "vite";
const app = await preview({ preview: { host: "127.0.0.1", port: 4496 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 900 },
    serviceWorkers: "block",
  });
  page.setDefaultTimeout(5000);
  await page.route("**/api/**", (r) =>
    r.fulfill({ json: { configured: true, enabled: true } }),
  );
  await page.addInitScript(() => {
    window.sounds = [];
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      window.sounds.push(this.context.state);
      return start.apply(this, args);
    };
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const click = (name) => button(name).click();
  const cursor = (loc) => loc.evaluate((el) => getComputedStyle(el).cursor);
  const sounds = () => page.evaluate(() => window.sounds.length);
  await page.goto(app.resolvedUrls.local[0]);
  await button("Settings").waitFor();
  assert.match(await cursor(page.locator("body")), /arrow/);
  assert.match(await cursor(button("Settings")), /glove/);
  await click("Settings");
  assert.equal(await sounds(), 1);
  const toggle = page.getByRole("switch", { name: "Navigation sounds" });
  await toggle.click();
  await click("Default");
  assert.equal(await sounds(), 1);
  assert.equal(await cursor(button("Back")), "pointer");
  await page.reload();
  await click("Settings");
  assert.equal(await toggle.getAttribute("aria-checked"), "false");
  assert.equal(await sounds(), 0);
  assert.equal(await cursor(button("Back")), "pointer");
  await click("Playful");
  await toggle.click();
  await page.waitForTimeout(250);
  assert.equal(await sounds(), 1);
  await page
    .locator(".nav-settings")
    .screenshot({ path: "artifacts/feedback.png" });
  await click("Mute all sound");
  const muted = await sounds();
  await click("Back");
  assert.equal(await sounds(), muted);
  await click("Unmute");
  await click("Next tape");
  assert.equal(await sounds(), muted + 1);
  await click("Talk to Nisha");
  assert.equal(await cursor(page.locator("textarea")), "text");
  assert.match(await cursor(button("Chat options")), /glove/);
  const before = await sounds();
  await click("Speak your reply");
  assert.equal(await sounds(), before);
  console.log(
    "Cursor, controls, mute, persistence, navigation sounds, microphone and text passed",
    await page.evaluate(() => window.sounds),
  );
  await page.close();
  const mobile = await browser.newPage({
    viewport: { width: 320, height: 780 },
    hasTouch: true,
    isMobile: true,
    serviceWorkers: "block",
  });
  await mobile.goto(app.resolvedUrls.local[0]);
  await mobile.getByRole("button", { name: "Settings", exact: true }).tap();
  await mobile.locator(".nav-settings").waitFor();
  assert.equal(
    await mobile.evaluate(() => document.documentElement.scrollWidth),
    320,
  );
  await mobile.screenshot({ path: "artifacts/feedback-phone.png" });
  console.log("Mobile settings passed");
} finally {
  await browser.close();
  await app.close();
}
