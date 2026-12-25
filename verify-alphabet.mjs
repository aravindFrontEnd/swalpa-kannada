import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { presetAudio } from "./src/lessonAudio.ts";
import { alphabet } from "./src/content.ts";
import { pictures } from "./src/pictures.ts";
import { statSync, mkdirSync } from "node:fs";
mkdirSync('artifacts', { recursive: true });
for (const [letter] of alphabet.flat()) {
  const { word, src } = pictures[letter];
  assert(word.length === 6 && word.every(Boolean));
  assert(statSync("dist" + src).size > 1000);
  assert(
    statSync("dist" + presetAudio(word[0])).size > 1000,
  );
}
const server = await preview({ preview: { host: "127.0.0.1", port: 4390 } });
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1280]) {
    const p = await b.newPage({
      viewport: { width, height: 840 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(4500);
    await p.goto(server.resolvedUrls.local[0]);
    await p.getByText("Learn", { exact: true }).click();
    await p.getByText("Kannada alphabet", { exact: true }).click();
    assert.equal(
      await p.locator(".letters .reading").nth(1).textContent(),
      "aa-ne",
    );
    await p.click("main .english-help");
    assert.equal(await p.locator(".letters .reading").count(), 0);
    await p.reload();
    await p.getByText("Learn", { exact: true }).click();
    await p.getByText("Vocabulary", { exact: true }).click();
    assert.equal(
      await p.locator("main .english-help").getAttribute("aria-checked"),
      "false",
    );
    await p.click(".language");
    await p.getByText("தமிழ்", { exact: true }).click();
    await p.click("main .english-help");
    const akka = p.locator("section.paper").filter({ hasText: "ಅಕ್ಕ" });
    assert.equal(await akka.locator(".reading").textContent(), "ak-ka");
    assert.equal(
      await akka.locator(".translation").textContent(),
      "அக்கா · Older sister",
    );
    await p.click(".language");
    await p.getByText("English", { exact: true }).click();
    await p.click("[aria-label=Back]");
    await p.getByText("Kannada alphabet", { exact: true }).click();
    for (let i = 0; i < 3; i++) {
      await p.locator(".periods button").nth(i).click();
      const images = p.locator(".letters img");
      assert.equal(await images.count(), alphabet[i].length);
      await images.evaluateAll((a) => Promise.all(a.map((x) => x.decode())));
      if (i === 0)
        await p.screenshot({ path: "artifacts/letters" + width + ".png" });
      await p.locator(".letters button").nth(1).click();
      await p.locator(".picture-hint img").evaluate((x) => x.decode());
      assert.equal(
        await p.locator(".picture-hint strong").textContent(),
        pictures[alphabet[i][1][0]].word[0],
      );
      if (i === 0 && width === 390)
        await p.screenshot({ path: "artifacts/hint.png" });
      await p.click("[aria-label=Back]");
      assert.equal(
        await p.locator(".periods button").nth(i).getAttribute("aria-pressed"),
        "true",
      );
    }
    for (const [i, name] of ["தமிழ்", "हिन्दी", "മലയാളം"].entries()) {
      await p.click(".language");
      await p.getByText(name, { exact: true }).click();
      assert(
        (await p.locator(".letters .meaning").first().textContent()).includes(
          pictures["ಕ"].word[i + 3],
        ),
      );
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    assert(await p.locator("[title=Unmute]").count());
    console.log(width, "passed", alphabet.flat().length);
  }
} finally {
  await b.close();
  await server.close();
}
