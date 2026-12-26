import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { label, menuNames } from "./src/translations.ts";
mkdirSync("artifacts", { recursive: true });
const app = await preview({ preview: { host: "127.0.0.1", port: 4487 } });
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });
const phrases = [
  { kn: "ಛತ್ರಿ", roman: "Chhatri", en: "Umbrella", te: "గొడుగు", score: 0.96 },
  { kn: "ನನ್ನ ಛತ್ರಿ ಎಲ್ಲಿ?", roman: "Nanna chhatri elli?", en: "Where is my umbrella?", te: "నా గొడుగు ఎక్కడ?", score: 0.94 },
];
async function run(width) {
  const page = await browser.newPage({ viewport: { width, height: 860 }, permissions: ["microphone", "camera"], serviceWorkers: "block" });
  page.setDefaultTimeout(6000);
  const errors = [], sent = [];
  let fail = true;
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/api/**", (route) => {
    const path = new URL(route.request().url()).pathname.replace("/api/", "");
    if (!path.startsWith("snap/") && !path.endsWith("transcribe")) return route.fulfill({ status: 503, json: { error: "No voice in this test" } });
    const body = route.request().postDataJSON();
    sent.push([path, body]);
    if (path.endsWith("transcribe")) return route.fulfill({ json: { text: "ಛತ್ರಿ", language: "kn" } });
    if (fail) { fail = false; return route.fulfill({ status: 422, json: { error: "Move closer and show one thing." } }); }
    return route.fulfill({ json: { phrases, ...(path.endsWith("story") && { said: "I lost my umbrella." }), ...(path.endsWith("sign") && { summary: "Umbrellas are sold here." }) } });
  });
  await page.goto(app.resolvedUrls.local[0]);
  const wide = async (name) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + " is too wide at " + width);
  const shot = (name) => page.screenshot({ path: `artifacts/snap-${name}${width}.png`, animations: "disabled", fullPage: true });
  // Every menu language fits on the first screen, the lesson and this page.
  const menu = page.getByLabel("Menu language");
  assert.equal(await menu.locator("option").count(), 11);
  for (const [i, name] of [...menuNames.entries()].reverse()) {
    await menu.selectOption(String(i));
    await wide(name);
    if ([4, 9, 10].includes(i)) await shot("home-" + i + "-");
    await page.getByRole("button", { name: label("Snap & learn|படம் எடுத்துக் கற்றுக்கொள்|फ़ोटो से सीखें|ഫോട്ടോയിൽ നിന്ന് പഠിക്കൂ", i) }).click();
    await wide(name + " snap");
    assert.equal(await page.locator(".skill-switch button").count(),3);
    if(i===0) await shot("english");
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await page.getByRole("button", { name: label("Words|சொற்கள்|शब्द|വാക്കുകൾ", i), exact: true }).click();
    await page.locator(".lesson .word-pair h3").waitFor();
    await wide(name + " lesson");
    if (i === 4) await shot("lesson-te");
    await page.getByRole("button", { name: "Back", exact: true }).click();
  }
  await menu.selectOption("4");
  const t = (text) => label(text, 4);
  const click = (name) => page.getByRole("button", { name, exact: typeof name === "string" }).click();
  await click(t("Snap & learn"));
  await shot("start");
  await click(t("Open camera"));
  await page.waitForFunction(() => document.querySelector("video")?.videoWidth > 0);
  await click(t("Take photo"));
  await page.getByText("Move closer and show one thing.").waitFor();
  // The camera is off once the photo is taken.
  assert.equal(await page.locator("video").count(), 0);
  await click(t("Open camera"));
  await click(t("Take photo"));
  await page.getByRole("heading", { name: "ಛತ್ರಿ", exact: true }).waitFor();
  assert.ok(sent[0][1].image.startsWith("/9j/"));
  assert.equal(sent[0][1].into, "te");
  await page.getByText("గొడుగు", { exact: true }).waitFor();
  await page.getByRole("button", {name:"Say the line",exact:true}).first().click();
  await page.waitForTimeout(700);
  await click(/^Done · /);
  await page.getByText("You said 1 of 1 words").waitFor();
  await shot("thing");
  await wide("result");
  await click(t("Add to review"));
  await page.getByText(t("Added to your review")).waitFor();
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find((key) => localStorage.getItem(key).includes("ಛತ್ರಿ") && localStorage.getItem(key).startsWith("[["))))?.length), 2);
  await click(t("Try another"));
  await page.locator('input[type="file"]').setInputFiles("package.json");
  await page.getByText("could not be opened").waitFor();
  await page.locator(".skill-switch").getByRole("button", { name: t("A sign") }).click();
  await page.locator(".sample-sign").click();
  await page.getByText("Umbrellas are sold here.").waitFor();
  await wide("sign");
  await page.locator(".skill-switch").getByRole("button", { name: t("My day") }).click();
  await page.locator(".voice-mic").click();
  await page.waitForTimeout(700);
  await click(/^Done · /);
  await page.getByText("I lost my umbrella.").waitFor();
  assert.deepEqual(sent.map(([path]) => path), ["snap/thing", "snap/thing", "speech/transcribe", "snap/sign", "snap/story"]);
  assert.deepEqual(errors, []);
  console.log(width, "11 menus, camera, photo, sign, story, speaking and review passed");
}
try { await Promise.all([run(1366), run(390)]); }
finally { await browser.close(); await app.close(); }
