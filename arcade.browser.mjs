import {presetAudio} from "./src/lessonAudio.ts";
import { initial } from "./src/arcade/ride.ts";
import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync,readFileSync } from "node:fs";
mkdirSync("artifacts", { recursive: true });
const app = await preview({ preview: { host: "127.0.0.1", port: 4397 } });
let browser;
try {
  browser = await chromium.launch({
    channel: "chrome",
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
    ],
  });
  for (const width of [1366, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      permissions: ["microphone"],
      serviceWorkers: "block",
    });
    page.setDefaultTimeout(6000);
    let connected = width === 1366;
    const requests = [];
    const errors = [],
      calls = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/api/**", async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === "/api/status")
        return route.fulfill({
          json: { enabled: true, configured: connected },
        });
      calls.push(path);
      if (path === "/api/speech/transcribe")
        return route.fulfill({
          json: { text: "அண்ணா, மெஜஸ்டிக் போகணும்", source: "recognition" },
        });
      if (path === "/api/arcade/interpret") {
        const input = route.request().postDataJSON();
        requests.push(input);
        const unclear = input.text === "???";
        const move = {
          kannada: "ಅಣ್ಣಾ, ಮೆಜೆಸ್ಟಿಕ್‌ಗೆ ಹೋಗಬೇಕು.",
          roman: "Anna, Majestic hogbeku.",
        };
        const reply = {
          kn: "ಹೌದು, ಇಂದಿರಾನಗರಕ್ಕೆ ಹೋಗೋಣ.",
          en: unclear
            ? "Sorry, that wasn’t clear."
            : "Meeting Meena at Majestic.",
          ta: "ஆம்",
          roman: "Haudu",
        };
        return route.fulfill({
          json: {
            move,
            unclear,
            ride: {
              ...initial(),
              driver: input.changeDriver ? 1 : 0,
              destination: "Majestic",
              memory: "Meena at Majestic",
              complete: true,
              reply,
            },
          },
        });
      }
      if (path === "/api/speech/synthesize")
        return route.fulfill({ json: { audioUrl: 'data:audio/wav;base64,' + readFileSync('public' + presetAudio('ಕಾಫಿ').replace(/mp3$/, 'wav')).toString('base64') } });
      return route.abort();
    });
    await page.goto(app.resolvedUrls.local[0]);
    const click = (name) =>
      page
        .getByRole("button", { name, exact: typeof name === "string" })
        .click();
    if (page.viewportSize().width <= 820) await page.getByRole("button", {name:"All tapes",exact:true}).click();
    await click("Talk to Ravi");
    await click("Chat options");
    const style=page.getByRole("combobox",{name:"Tone"});
    await style.selectOption("Rude");
    await page.getByText("Where to? Make it quick.").waitFor();
    await style.selectOption("Cunning");
    await page.getByText("Where to? Let’s talk price.").waitFor();
    const quick = async (name) => {
      await click(name);
    };
    if (width === 1366) {
      await click("Speak your reply");
      await click("Cancel recording");
      assert.equal(calls.length, 0);
      await click("Speak your reply");
      await page.waitForTimeout(950);
      await click(/^Stop & send/);
      await page.getByText("அண்ணா, மெஜஸ்டிக் போகணும்", { exact: true }).waitFor();
      await page
        .locator(".chat-bar")
        .getByText(/Majestic/)
        .waitFor();
      await page.getByText("Original", { exact: true }).first().waitFor();
      await page.waitForFunction(() => document.querySelector('.wave, .stage[data-talking="true"]'));
      await page.getByRole("button",{name:/Original$/}).click();
    } else {
      await page.getByText(/Live Sarvam unavailable/).waitFor();
      assert.equal(await page.locator(".moves button").count(), 0);
      connected = true;
      await click("Reconnect");
      
      await page.locator(".arcade textarea").fill("அண்ணா, மெஜஸ்டிக் போகணும்");
      await click("Send");
      await page.waitForFunction(() => document.querySelector('.wave, .stage[data-talking="true"]'));
    }
    const type = async (value) => {
      
      await page.locator(".arcade textarea").fill(value);
      await click("Send");
      await page.getByRole("button", { name: "Speak your reply" }).waitFor();
    };
    assert.equal(requests[0].style,"Cunning");
    await type("???");
    await page.getByText(/Sorry, that wasn/).waitFor();
    await page.reload();
    if (page.viewportSize().width <= 820) await page.getByRole("button", {name:"All tapes",exact:true}).click();
    await click("Talk to Ravi");
    await click("Chat options");
    assert.equal(await style.inputValue(),"Cunning");
    assert.equal(await page.locator(".my-chat").count(), 2);
    assert.equal(await page.getByText("Original", { exact: true }).count(), 0);
    await type("What was her name?");
    assert.equal(requests[2].history.length, 1);
    assert.equal(requests[2].memory, "Meena at Majestic");
    assert.equal(requests[2].history[0].passenger, "அண்ணா, மெஜஸ்டிக் போகணும்");
    await quick("Call another auto");
    await page.locator(".chat-bar").getByText("Manju").waitFor();
    assert.equal(requests[3].history.length, 2);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await click("Chat options");
    await click("New chat");
    await type("Hello");
    assert.equal(requests.at(-1).memory, "");
    assert.deepEqual(requests.at(-1).history, []);
    assert(calls.includes("/api/speech/synthesize"));
    assert.deepEqual(errors, []);
    console.log(width, "arcade passed", calls);
    await page.close();
  }
} finally {
  await browser?.close();
  await app.close();
}
