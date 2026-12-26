import { chromium } from "playwright";
import assert from "node:assert/strict";
import { preview } from "vite";
const app = await preview({ preview: { host: "127.0.0.1", port: 4499 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1366, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: 860 },
      serviceWorkers: "block",
    });
    page.setDefaultTimeout(5500);
    await page.route("**/api/**", (r) =>
      r.fulfill({ json: { configured: true, enabled: true } }),
    );
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const enter = async () => {
      if (width < 800) await click("All tapes");
      await click("Talk to Ravi");
      await page.locator("textarea").waitFor();
    };
    await page.goto(app.resolvedUrls.local[0]);
    await enter();
    await click("Chat background");
    const walls = new Set();
    for (const color of ["Honey", "Sky", "Rose", "Pearl", "Lilac", "Mint"]) {
      await click(color);
      walls.add(
        await page
          .locator(".chat-panel")
          .evaluate((el) => getComputedStyle(el).backgroundColor),
      );
    }
    assert.equal(walls.size, 6);
    for (const type of ["City", "Garden", "Plain", "Stars"]) {
      await click(type);
      const url = await page
        .locator(".chat-stream")
        .evaluate((el) => getComputedStyle(el).backgroundImage);
      assert.equal(url === "none", type === "Plain");
    }
    await page.screenshot({ path: "artifacts/palette" + width + ".png" });
    await page.keyboard.press("Escape");
    await click("English");
    await page.reload();
    await enter();
    await page.locator("[data-paper=Mint][data-pattern=Stars]").waitFor();
    await page.locator('.bubble-tools [data-preferred="true"]').filter({hasText:"English"}).waitFor();
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.querySelector(".chat-panel").getBoundingClientRect().right <=
            innerWidth + 1,
      ),
    );
    await page.screenshot({ path: "artifacts/mint" + width + ".png" });
    console.log("Wallpaper, language, persistence and layout passed", width);
    await page.close();
  }
} finally {
  await browser.close();
  await app.close();
}
