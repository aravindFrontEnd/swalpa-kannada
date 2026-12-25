import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("artifacts", { recursive: true });
import { lines, words, scenes } from "./src/content.ts";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(4500);
  await p.addInitScript(() =>
    localStorage.setItem("swalpa-ai-provider", "mock"),
  );
  await p.route("**/api/**", (route) =>
    route.fulfill({
      status: 503,
      json: { error: "No live provider in smoke tests" },
    }),
  );
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const l = (s) => p.locator(s),
    click = (s) => l(s).first().click(),
    press = (s) => p.getByText(s, { exact: true }).first().click(),
    back = () => click("[aria-label=Back]"),
    save = () => p.evaluate(() => JSON.parse(localStorage["swalpa-1"]));
  await p.goto(process.env.APP_URL || "http://127.0.0.1:5174");
  await click('[title="Unmute"]');
  await click('[title="Mute all sound"]');
  await p.reload();
  await click('[title="Unmute"]');
  await press("Profile");
  await press("Learning preferences");
  await p.fill("input", "Asha");
  for (let i = 0; i < 5; i++) await click("main .cta");
  await press("Home");
  await click(".gold");
  await p.waitForTimeout(500);
  await p.screenshot({ path: "artifacts/stickers.png" });
  for (const w of ["ಕಾಫಿ", "ಒಂದು", "ಕೊಡಿ"])
    await l(".tile").filter({ hasText: w }).click();
  await click(".cta");
  await l(".shake").first().waitFor();
  await l(".tile").filter({ hasText: "ಕಾಫಿ" }).click();
  await l(".tile").filter({ hasText: "ಒಂದು" }).click();
  await l(".tile").filter({ hasText: "ಕೊಡಿ" }).click();
  for (const w of ["ಒಂದು", "ಕಾಫಿ", "ಕೊಡಿ"])
    await l(".tile").filter({ hasText: w }).tap();
  await click(".cta");
  await l(".pop .bird").waitFor();
  assert.deepEqual((await save()).errors, {});
  await p.reload();
  await p.getByText("10 XP", { exact: true }).first().waitFor();
  console.log("Setup, retry, stickers and persistence passed");
  await press("Scenarios");
  for (const [slot, i] of [0, 1, 2, 4].entries()) {
    if (i === 0) await click(".guided-auto");
    else await l(".start-talk").nth(slot).click();
    if (i === 0) {
      for (const text of [
        lines[8][0],
        lines[10][0],
        words.find((row) => row[0] === "ಹೌದು")[0],
      ])
        await l(".auto-demo .choice").filter({ hasText: text }).click();
      await p.getByText("Mission complete", { exact: false }).waitFor();
      await l(".auto-demo button").filter({ hasText: "Scenarios" }).click();
      continue;
    }
    for (const j of [1, 3])
      await l(".choice").filter({ hasText: lines[scenes[i][j]][0] }).click();
    await click("main .cta");
  }
  console.log("4 conversations passed");
  await press("Practice");
  await press("Memory Match");
  for (const w of await l(
    ".pairs>div:first-child button>span:first-child",
  ).allTextContents()) {
    await press(w);
    await press(words.find((x) => x[0] === w)[2]);
  }
  await l("main .cta").waitFor();
  await back();
  await press("Listen & Tap");
  await click("main .cta");
  await press("A little");
  await l(".correct").waitFor();
  await back();
  await press("Trace Master");
  const c = l("main canvas");
  await p.waitForTimeout(500);
  const box = await c.boundingBox();
  const points = await c.evaluate((el) => {
    const pixels = el.getContext("2d").getImageData(0, 0, 360, 360).data;
    const a = [];
    for (let y = 0; y < 360; y += 12)
      for (let x = 0; x < 360; x += 12)
        if (pixels[(y * 360 + x) * 4 + 3]) a.push([x, y]);
    return a;
  });
  assert(points.length > 20);
  for (const [x, y] of points)
    await p.mouse.click(
      box.x + (x * box.width) / 360,
      box.y + (y * box.height) / 360,
    );
  await click(".cta");
  console.log(await l(".paper p").textContent());
  assert((await l(".paper p").innerText()).includes("✓"));
  await click("main .cta");
  await back();
  await press("Home");
  for (const lang of ["தமிழ்", "हिन्दी", "മലയാളം", "English"]) {
    await click(".language");
    await press(lang);
    await click(".gold");
    assert.equal(
      await l(".taped h2").textContent(),
      lines[0][langsIndex(lang) + 2],
    );
    await back();
  }
  function langsIndex(l) {
    return ["English", "தமிழ்", "हिन्दी", "മലയാളം"].indexOf(l);
  }
  console.log("Games & translations passed");
  await click(".goal");
  for (let i = 0; i < 4; i++) await l(".periods button").nth(i).click();
  assert.equal(await l(".garden span").count(), 365);
  await back();
  await press("Profile");
  await press("Share a card");
  for (const h of [1350, 1920]) {
    await press("1080 × " + h);
    const dl = p.waitForEvent("download");
    await click(".cta");
    assert((await dl).suggestedFilename().includes(String(h)));
  }
  await back();
  await press("Home");
  assert.equal(await l(".peach").count(), 0);
  assert.doesNotMatch(
    await l("main").innerText(),
    /My journey|milestones|Darshini|Mini story/i,
  );
  console.log("Scenarios, challenges, downloads passed");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
