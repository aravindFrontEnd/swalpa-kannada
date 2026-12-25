import { chromium } from "playwright";
import { preview } from "vite";
import { character } from "./src/arcade/characters.ts";
import { initial } from "./src/arcade/ride.ts";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const app = await preview({ preview: { host: "127.0.0.1", port: 4472 } });
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
  ],
});
try {
  for (const width of [390, 1366]) {
    const page = await browser.newPage({
      viewport: { width, height: 870 },
      serviceWorkers: "block",
      permissions: ["microphone"],
    });
    page.setDefaultTimeout(8500);
    const errors = [],
      turns = [],
      calls = [];
    page.on("pageerror", (e) => errors.push(e.message));
    let scenario = 1;
    await page.route("**/api/**", async (r) => {
      const url = r.request().url();
      if (url.endsWith("status"))
        return r.fulfill({ json: { enabled: true, configured: true } });
      if (url.endsWith("transcribe"))
        return r.fulfill({ json: { text: "ನಮಸ್ಕಾರ" } });
      const data = r.request().postDataJSON();
      if (url.endsWith("interpret")) {
        turns.push(data);
        return r.fulfill({
          json: {
            move: { kannada: "ನಮಸ್ಕಾರ", roman: "Namaskara" },
            unclear: false,
            ride: {
              ...initial(),
              reply: {
                kn: "ಸರಿ, ಹೇಳಿ.",
                en: "Okay, go ahead.",
                ta: "சரி, சொல்லுங்கள்.",
                roman: "Sari, heli.",
              },
              memory: "test " + scenario,
            },
          },
        });
      }
      calls.push(data);
      return r.fulfill({
        json: {
          audioUrl:
            "data:audio/wav;base64," +
            readFileSync(
              "public/" + character(scenario).speaker + "-welcome.wav",
            ).toString("base64"),
        },
      });
    });
    await page.goto(app.resolvedUrls.local[0]);
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    await click("Scenarios");
    for (scenario of [1, 2, 4]) {
      const person = character(scenario);
      await click("Talk to " + person.name);
      await page.getByText("Chat with " + person.name).waitFor();
      await page.getByText(person.greeting.kn, { exact: true }).waitFor();
      await page.getByRole("button", { name: "Speak your reply" }).waitFor();
      await page.waitForTimeout(450);
      await page.screenshot({
        animations:"disabled",
        path: "artifacts/" + person.name + width + ".png",
      });
      assert.equal(await page.locator(".my-chat").count(), 0);
      if (width === 390) {
        await click("Speak your reply");
        await page.waitForTimeout(900);
        await page.getByRole("button", { name: /^Stop & send/ }).click();
        await page.getByText("Original", { exact: true }).waitFor();
      } else {
        await click("Quick replies");
        await click(person.suggestions[0]);
      }
      await page.getByText("Okay, go ahead.").waitFor();
      await page
        .locator(".driver-chat")
        .last()
        .getByText("Tamil", { exact: true })
        .click();
      await page
        .locator(".driver-chat")
        .last()
        .getByText("English", { exact: true })
        .click();
      await page.getByRole("button", { name: "Type instead" }).click();
      await page.locator(".arcade textarea").fill("Could you repeat that?");
      await click("Send");
      await page.locator(".my-chat").nth(1).waitFor();
      assert.equal(turns.at(-1).history.length, 1);
      assert.equal(turns.at(-1).memory, "test " + scenario);
      assert.equal(turns.at(-1).scenario, scenario);
      assert.equal(turns.at(-1).history[0].driver, person.name);
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
      );
      await click("Back");
    }
    await click("Talk to Nisha");
    assert.equal(await page.locator(".my-chat").count(), 2);
    for (const id of [1, 2, 4])
      for (const lang of ["kn", "ta", "en"])
        assert.ok(
          calls.some((c) => c.scenario === id && c.language === lang),
          JSON.stringify(calls),
        );
    assert.deepEqual(errors, []);
    await page.close();
    console.log(
      width,
      "three distinct chat histories, audio languages, speaker cache and controls passed",
    );
  }
} finally {
  await browser.close();
  await app.close();
}
