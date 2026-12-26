// Checks the 3D scenes, and the 2D scenes that replace them without WebGL.
import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const app = await preview({ preview: { host: "127.0.0.1", port: 4519 } });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
async function open(name, options = {}, webgl = true) {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 900 },
    serviceWorkers: "block",
    ...options,
  });
  page.setDefaultTimeout(15000);
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  if (!webgl)
    await page.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        return kind.startsWith("webgl") ? null : real.call(this, kind, ...rest);
      };
    });
  await page.route("**/api/**", (route) =>
    route.request().url().endsWith("status")
      ? route.fulfill({ json: { enabled: true, configured: true } })
      : route.abort(),
  );
  await page.goto(app.resolvedUrls.local[0]);
  if (page.viewportSize().width <= 820) await page.getByRole("button", {name:"All tapes",exact:true}).click();
  await page.getByRole("button", { name: "Talk to " + name, exact: true }).click();
  return page;
}
const stage = (page) => page.locator(".stage[data-ready] canvas");
async function finish(page) {
  assert.deepEqual(page.errors, []);
  await page.close();
}
async function everyScene() {
  const page = await open("Ravi");
  await stage(page).waitFor();
  for (const name of ["Nisha", "Lakshmi", "Prakash", "Kavya", "Dr. Arun"]) {
    await page.getByRole("button", { name: "Back", exact: true }).click();
    if (page.viewportSize().width <= 820) await page.getByRole("button", {name:"All tapes",exact:true}).click();
    await page.getByRole("button", { name: "Talk to " + name, exact: true }).click();
    await stage(page).waitFor();
    // Leaving a scene must free it.
    assert.equal(await page.locator("canvas").count(), 1);
    assert.equal(await page.locator(".stage").getAttribute("role"), "img");
  }
  await finish(page);
}
async function phone() {
  const page = await open("Ravi", { viewport: { width: 390, height: 844 } });
  await stage(page).waitFor();
  const size = await stage(page).boundingBox();
  assert.ok(size.height > 280 && size.width > 380);
  const panel = await page.locator(".chat-panel").boundingBox();
  assert.ok(panel.y > 240 && panel.height > 500, "The chat has most of the screen");
  const speak = await page.getByRole("button", { name: "Speak your reply" }).boundingBox();
  assert.ok(speak.y + speak.height < 844, "The speak button stays on screen");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.getByRole("button", { name: "Show more of the chat" }).click();
  await page.waitForFunction(() => document.querySelector(".chat-panel").getBoundingClientRect().height > 800);
  assert.ok((await page.locator(".chat-panel").boundingBox()).height > 800);
  await finish(page);
}
async function still() {
  const page = await open("Nisha", { reducedMotion: "reduce" });
  await stage(page).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1200);
  const before = await page.locator(".stage").screenshot();
  await page.waitForTimeout(600);
  assert.ok(before.equals(await page.locator(".stage").screenshot()), "No motion");
  const box = await stage(page).boundingBox();
  await page.mouse.move(box.x + 200, box.y + 100);
  await page.mouse.down();
  await page.mouse.move(box.x + 90, box.y + 100, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(400);
  assert.ok(!before.equals(await page.locator(".stage").screenshot()), "Dragging turns the view");
  await finish(page);
}
async function expressions() {
  const { initial } = await import("./src/arcade/ride.ts");
  const page = await open("Lakshmi", { viewport: { width: 1366, height: 900 } });
  let answer, asked;
  await page.route("**/api/arcade/interpret", (route) => {
    asked = route.request().postDataJSON();
    return route.fulfill({
      json: {
        move: { kannada: "ಸರಿ", roman: "Sari", meaning: "Okay", score: 0.968 },
        unclear: false,
        ride: { ...initial(), reply: { kn: "ಸರಿ!", roman: "Sari!", en: "Fine!", ta: "சரி!" } },
        ideas: ["How much is it?", "Thank you."],
        ...answer,
      },
    });
  });
  await stage(page).waitFor();
  // The character on the left, the conversation down the full height on the right.
  const scene = await page.locator(".stage").boundingBox();
  const panel = await page.locator(".chat-panel").boundingBox();
  assert.ok(scene.height > 890 && scene.x === 0);
  assert.ok(Math.abs(scene.width - panel.x) < 2, "Side by side, no overlap");
  assert.ok(panel.y + panel.height > 890 && panel.height > 700);
  assert.equal(await page.locator(".stage").getAttribute("data-face"), "smiling");
  const tone = page.getByRole("combobox", { name: "Tone" });
  const send = async (next, face) => {
    answer = next;
    const count = await page.locator(".my-chat").count();
    await page.locator(".moves button").first().click();
    await page.locator(`.stage[data-face="${face}"]`).waitFor();
    await page.locator(".moves button").first().waitFor();
    assert.equal(await page.locator(".my-chat").count(), count + 1);
  };
  await send({ feeling: "laughing", replyScore: 0.91 }, "laughing");
  assert.equal(asked.accuracy, true);
  await page.locator(".my-chat .match.good").getByText(/96%/).waitFor();
  await page.locator(".now .match").getByText(/91%/).waitFor();
  // The latest reply is inside the chat card, in full view.
  const bubble = await page.locator(".driver-chat.now").boundingBox();
  assert.ok(bubble.y >= panel.y && bubble.y + bubble.height <= panel.y + panel.height);
  // Tone is part of the same screen: bad words turn the face red and stay hidden.
  await send({ unclear: true, foul: true, move: { kannada: "", roman: "" } }, "angry");
  await page.getByText("Bad words aren’t translated").waitFor();
  await page.getByRole("button", { name: "Chat options" }).click();
  await tone.selectOption("Strict");
  await page.locator('.stage[data-face="angry"]').waitFor();
  await send({ feeling: "neutral" }, "stern");
  await page.getByRole("button", { name: "Chat options" }).click();
  await tone.selectOption("Warm");
  await send({ unclear: true }, "confused");
  await page.getByRole("button", { name: "Chat options" }).click();
  await tone.selectOption("Rude");
  await send({ feeling: "neutral" }, "angry");
  await page.getByRole("button", { name: "Chat options" }).click();
  await tone.selectOption("Cunning");
  await send({ feeling: "smiling" }, "sly");
  await send({ move: { kannada: "ಸರಿ", roman: "Sari", score: 0.3 } }, "sly");
  await page.getByText("This Kannada may not match.").waitFor();
  await page.getByRole("button", { name: "Chat options" }).click();
  await page.getByRole("combobox", { name: /Accuracy/ }).selectOption("no");
  await send({ move: { kannada: "", roman: "", failed: true } }, "sly");
  assert.equal(asked.accuracy, false);
  await page.getByText("no Kannada is shown").waitFor();
  // A long chat scrolls, and one tap returns to the newest message.
  const log = page.locator(".chat-stream");
  const latest = page.getByRole("button", { name: "Latest" });
  assert.equal(await latest.count(), 0);
  await log.hover();
  await page.mouse.wheel(0, -4000);
  await latest.waitFor();
  assert.equal(await log.evaluate((e) => e.scrollTop), 0);
  await latest.click();
  await latest.waitFor({ state: "detached" });
  await finish(page);
}
async function flat() {
  for (const name of ["Ravi", "Nisha"]) {
    const page = await open(name, {}, false);
    await page.locator(".trip svg.street").waitFor();
    assert.equal(await page.locator(".stage").count(), 0);
    await finish(page);
  }
}
try {
  await Promise.all([everyScene(), phone(), still(), flat(), expressions()]);
  console.log("3D scenes, phone layout, reduced motion and 2D fallback, faces and accuracy passed");
} finally {
  await browser.close();
  await app.close();
}
