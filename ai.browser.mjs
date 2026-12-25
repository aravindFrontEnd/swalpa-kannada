import { preview } from 'vite';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { lines, words } from './src/content.ts';
mkdirSync('artifacts', { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 4389 } });
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  for (const width of [390, 1366]) {
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 }, reducedMotion: 'reduce' });
    const p = await context.newPage();
    await p.addInitScript(() => localStorage.setItem('swalpa-ai-provider', 'mock'));
    const errors = [], remote = [];
    p.on('pageerror', e => errors.push(e.message));
    p.on('request', r => { const url = new URL(r.url()); if (['http:', 'https:'].includes(url.protocol) && url.origin !== 'http://127.0.0.1:4389') remote.push(r.url()); });
    await p.goto(server.resolvedUrls.local[0]);
    await p.waitForFunction(() => navigator.serviceWorker.controller);
    await context.setOffline(true);
    await p.reload();
    await p.getByText('Scenarios', { exact: true }).click();
    await p.locator('.guided-auto').first().click();
    await p.getByText('Demo mode · offline scripted conversation', { exact: true }).waitFor();
    await p.locator('.auto-demo .choice').filter({ hasText: lines[2][0] }).click();
    await p.getByText('Missing:', { exact: false }).waitFor();
    assert.equal(await p.locator('progress').getAttribute('value'), '0');
    for (const text of [lines[8][0], lines[10][0], words.find(row => row[0] === 'ಹೌದು')[0]])
      await p.locator('.auto-demo .choice').filter({ hasText: text }).click();
    await p.getByText('Mission complete', { exact: false }).waitFor();
    const progress = () => p.evaluate(() => JSON.parse(localStorage.getItem('swalpa-1')));
    const before = await progress();
    assert.equal(Object.values(before.days).reduce((n, d) => n + d.xp, 0), 20);
    await p.locator('.reward').waitFor({ state: 'hidden' });
    await p.screenshot({ path: `artifacts/auto-${width}.png`, fullPage: true });
    await p.getByText('Replay mission', { exact: true }).click();
    for (const text of [lines[8][0], lines[10][0], words.find(row => row[0] === 'ಹೌದು')[0]])
      await p.locator('.auto-demo .choice').filter({ hasText: text }).click();
    await p.getByText('Mission complete', { exact: false }).waitFor();
    assert.deepEqual((await progress()).days, before.days);
    await p.reload();
    assert.deepEqual((await progress()).days, before.days);
    assert.deepEqual(errors, []);
    assert.deepEqual(remote, []);
    console.log(`Auto mission, offline reload, replay XP and persistence passed at ${width}px`);
    await context.close();
  }
} finally { await browser?.close(); await server.close(); }
