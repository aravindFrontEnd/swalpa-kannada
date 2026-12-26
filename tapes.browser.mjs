import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { scenes } from "./src/worlds.ts";
mkdirSync("artifacts", { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--mute-audio"] });
try {
  for (const width of [1366, 390, 320, 834]) {
    const page = await b.newPage({
      viewport: {
        width,
        height: width === 390 ? 844 : width === 320 ? 680 : 850,
      },
      serviceWorkers: "block",
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    const shot = (screen) =>
      page.screenshot({
        path: "artifacts/" + screen + width + ".png",
        animations: "disabled",
      });
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    await page.goto("http://127.0.0.1:5195/", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await shot("home");
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await click("Flower");
    await page.locator(".spinning").waitFor();
    await page.getByText("Hoovu", { exact: false }).waitFor();
    await shot("word");
    if (width <= 820) {
      await click("All tapes");
      await shot("stack");
      await click("Auto ride · Ravi");
    }
    for (const [i, scene] of scenes.entries()) {
      if (i > 0) await page.locator(".next-world").click();
      if (width === 1366) await shot("level" + i + "-");
      await click("Play & find");
      for (let step = 0; step < 3; step++) {
        const word = await page.locator(".repeat span").innerText();
        const target = scene.items.find((o) => o.row[0] === word.trim());
        assert.ok(target, word);
        if (step === 0 && i === 0) {
          await click(scene.items.find((o) => o !== target).row[2]);
          await page.getByText(/Try again/).waitFor();
          await click("Hint");
          await shot("hint");
        }
        await click(target.row[2]);
        await click(step === 2 ? "Finish" : "Next");
      }
      await page.getByText("Tape complete!").waitFor();
      if (i === 0) await shot("win");
    }
    await page.reload({ waitUntil: "networkidle" });
    await page.locator(".award").click();
    await page.getByText("You found them all!").waitFor();
    await shot("album");
    await click("Close");
    await click("Next tape");
    await click("Words");
    await click("Back");
    await click("Set up my voice");
    await page.keyboard.press("Escape");
    await page.route("**/api/**", (r) =>
      r.fulfill({ json: { enabled: true, configured: true } }),
    );
    await page.locator(".talk").click();
    await page.locator(".chat-bar").waitFor();
    await page.waitForTimeout(800);
    await shot("chat");
    assert.deepEqual(errors, []);
    console.log(width, "passed");
    await page.close();
  }
} finally {
  await b.close();
}
