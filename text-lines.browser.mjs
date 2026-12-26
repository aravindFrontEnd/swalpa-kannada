import { chromium } from "playwright";
import assert from "node:assert/strict";
import { preview } from "vite";
const app = await preview({ preview: { host: "127.0.0.1", port: 4497 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1366, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: 860 },
      serviceWorkers: "block",
    });
    page.setDefaultTimeout(6000);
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
    await page.locator(".language-bar select").selectOption("ta");
    const line = (q) => page.locator(".arc-dialogue " + q);
    for (const [label, q] of [
      ["Kannada", ".kn-line"],
      ["Pronunciation", ".reading-line"],
      ["Tamil", ".local-text"],
      ["English", ".english-text"],
    ]) {
      await line(q).waitFor();
      await click("Show " + label);
      assert.equal(await line(q).count(), 0);
      assert.equal(await line(".replay").count(), 3);
      await click("Show " + label);
    }
    await page.screenshot({ path: "artifacts/text-all" + width + ".png" });
    if(width<800){
      await click("Show more of the chat");
      await page.waitForFunction(()=>document.querySelector(".chat-panel").getBoundingClientRect().height>820);
      await click("Show English");
      await click("Show English");
      await click("Show more of the scene");
    }
    await click("Show English");
    await click("Show Pronunciation");
    await page.reload();
    await enter();
    await line(".local-text").waitFor();
    assert.equal(await line(".reading-line,.english-text").count(), 0);
    await page.screenshot({ path: "artifacts/text-two" + width + ".png" });
    await page.locator(".language-bar select").selectOption("en");
    assert.equal(await page.locator(".text-lines button").count(), 3);
    await page.locator(".language-bar select").selectOption("kn");
    assert.equal(await line("[lang=kn]").count(), 1);
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.querySelector(".chat-panel").getBoundingClientRect().right <=
            innerWidth + 1,
      ),
    );
    console.log(
      "Display switches, audio, persistence and layout passed",
      width,
    );
    await page.close();
  }
} finally {
  await browser.close();
  await app.close();
}
