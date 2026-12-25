import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome", headless: true });
for (const [width, height] of [
  [1366, 768],
  [390, 844],
]) {
  const p = await b.newPage({ viewport: { width, height } });
  p.on("pageerror", console.log);
  await p.goto(process.env.APP_URL || "http://127.0.0.1:5174");
  await p.waitForTimeout(1700);
  await p.screenshot({ path: "/tmp/sw" + width + ".png", fullPage: true });
}
await b.close();
