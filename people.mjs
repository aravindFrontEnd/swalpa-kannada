// Photograph each 3D scene for the home cards and chat avatars.
// Run "npm run build" first, then this, then build again.
import { preview } from "vite";
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import sharp from "sharp";
import { initial } from "./src/arcade/ride.ts";
import { character } from "./src/arcade/characters.ts";
mkdirSync("public/people", { recursive: true });
const app = await preview({ preview: { host: "127.0.0.1", port: 4611 } });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
async function shoot(id, driver = 0) {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 750 },
    serviceWorkers: "block",
    reducedMotion: "reduce",
  });
  await page.route("**/api/**", (route) => route.abort());
  if (driver)
    await page.addInitScript(
      (chat) => sessionStorage.setItem("swalpa.arcade.chat.v3", chat),
      JSON.stringify({ ride: { ...initial(), driver }, history: [] }),
    );
  await page.goto(app.resolvedUrls.local[0]);
  await page
    .getByRole("button", {
      name: "Talk to " + (character(id)?.name ?? "Ravi"),
      exact: true,
    })
    .click();
  await page.addStyleTag({
    content: `.arcade{grid-template:"scene" 100% / 100% !important}.chat-head,.chat-panel,.bar{display:none!important}`,
  });
  await page.locator(".stage[data-ready]").waitFor();
  await page.waitForTimeout(2500);
  const image = await page.locator(".stage").screenshot();
  await page.close();
  return image;
}
const save = (image, name, width) =>
  sharp(image)
    .resize(width)
    .webp({ quality: 82 })
    .toFile(`public/people/${name}.webp`);
// Where the head is in each scene: left, top, size.
const heads = { 0: [465, 60, 330], manju: [465, 60, 330] };
try {
  for (const [id, driver] of [[0, 0], [1], [2], [4], [5], [6], [0, 1]]) {
    const image = await shoot(id, driver);
    if (!driver) await save(image, "scene-" + id, 640);
    const [left, top, size] = heads[driver ? "manju" : id] ?? [420, 60, 330];
    await save(
      await sharp(image)
        .extract({ left, top, width: size, height: size })
        .toBuffer(),
      "face-" + (driver ? "manju" : id),
      132,
    );
  }
} finally {
  await browser.close();
  await app.close();
}
