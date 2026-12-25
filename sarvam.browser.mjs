import {presetAudio} from "./src/lessonAudio.ts";
// All AI requests use fixtures. No real key or provider credits are used.
import { preview } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { MockAIProvider } from './src/ai/MockAIProvider.ts';
mkdirSync('artifacts', { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 4395 } });
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  for (const width of [390, 1366]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block', permissions: ['microphone'] });
    await context.addInitScript(() => {
      window.voicePlayed = [];
      window.overlap = false;
      const realPlay = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () { if (window.previousClip && !window.previousClip.paused) window.overlap = true;
        window.previousClip = this;
        window.voicePlayed.push(this.src); return realPlay.call(this); };
    });
    const page = await context.newPage(), mock = new MockAIProvider(), errors = [];
    const speech = [];
    let session, stt = 0, replies = 0, translations = 0;
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/api/**', async route => {
      const request = route.request(), path = new URL(request.url()).pathname;
      const input = request.method() === 'POST' ? request.postDataJSON() : {};
      let value;
      if (path === '/api/status') value = { configured: true, enabled: true };
      else if (path === '/api/conversation/start') {
        session = await mock.conversation.start(); session.id = 'fixture'; session.liveView = mock.conversation.view(session); value = session;
      } else if (path === '/api/conversation/respond') {
        assert.equal(input.inputLanguage, 'kn');
        assert.equal(input.text, mock.conversation.view(session).expected.text);
        replies++; session = await mock.conversation.respond(session, input.text);
        session.id = 'fixture'; session.liveView = mock.conversation.view(session); session.accepted = true; value = session;
      } else if (path === '/api/conversation/evaluate') value = await mock.conversation.evaluate(session, 'en');
      else if (path === '/api/speech/transcribe') {
        stt++; assert(input.audio.length > 100); assert.equal(input.language, 'ta');
        value = { text: ['மெட்ரோ போகணும்', 'மீட்டர் போடுங்கள்', 'சரி'][session.stage], source: 'recognition', language: 'ta' };
      } else if (path === '/api/translate') { translations++; assert.equal(input.source, 'ta'); value = mock.conversation.view(session).expected; }
      else if (path === '/api/speech/synthesize') { speech.push(input); value = { source: 'sarvam', text: input.text, audioUrl: 'data:audio/wav;base64,' + readFileSync('public'+presetAudio('ಕಾಫಿ')).toString('base64') }; }
      else throw new Error('Unexpected API route: ' + path);
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(value) });
    });
    await page.goto(server.resolvedUrls.local[0]);
    await page.getByText('Scenarios', { exact: true }).click();
    await page.locator('.guided-auto').first().click();
    await page.getByText('Talk to Ravi', { exact: true }).waitFor();
    await page.getByText('Speak in Tamil', { exact: true }).waitFor();
    assert.equal(await page.locator('main input, main textarea').count(), 0);
    assert.equal(await page.getByText('Hint', { exact: true }).count(), 0);
    assert.equal(await page.getByText('Live test usage', { exact: true }).count(), 0);
    assert.equal(await page.locator('.voice-meaning').count(), 0);
    const greeting = session.turns[0].phrase;
    for (const [language, name] of [['kn', 'Kannada'], ['ta', 'Tamil'], ['en', 'English']]) {
      const count = await page.evaluate(() => window.voicePlayed.length);
      await page.getByRole('button', { name: 'Listen to Ravi message 1 in ' + name }).click();
      await page.waitForFunction(n => window.voicePlayed.length > n, count);
      if (language === 'kn') assert.equal(speech.length, 0);
      else assert.deepEqual(speech.at(-1), { language, text: greeting.meanings[language] });
    }
    for (let stage = 0; stage < 3; stage++) {
      const expected = mock.conversation.view(session).expected.text;
      await page.getByRole('button', { name: 'Speak in Tamil', exact: true }).click();
      await page.getByRole('button', { name: /^Done speaking/ }).waitFor();
      assert.equal(await page.getByRole('meter', { name: 'Microphone input level' }).count(), 1);
      await page.waitForTimeout(900);
      await page.getByRole('button', { name: /^Done speaking/ }).click();
      const preview = page.getByRole('region', { name: 'Your Kannada reply' });
      await preview.waitFor();
      assert((await preview.innerText()).includes(expected));
      assert.equal(replies, stage); // Speech and translation NEVER auto-send.
      assert.equal(stt, stage + 1); assert.equal(translations, stage + 1);
      if (stage === 0) {
        await page.waitForFunction(() => window.voicePlayed.length >= 4);
        await page.getByRole('button', { name: 'Show English meaning', exact: true }).click();
        assert((await preview.innerText()).includes('Please go to the metro station.'));
        assert.equal(translations, 1); // English meaning toggle does not call AI.
        await page.screenshot({ path: `artifacts/voice-chat-preview-${width}.png`, fullPage: true });
      }
      const plays = await page.evaluate(() => window.voicePlayed.length);
      await page.getByRole('button', { name: 'Send to Ravi', exact: true }).click();
      await preview.waitFor({ state: 'hidden' });
      await page.waitForFunction(previous => window.voicePlayed.length > previous, plays);
      assert.equal(speech.length, 2); // Only Tamil and English needed synthesis for these bundled lines.
      assert.match(await page.evaluate(() => window.voicePlayed.at(-1)), /\/lesson-voice\/[a-f0-9]+\.wav$/);
      assert.equal(await page.locator('.learner .voice-heard').first().textContent(), 'மெட்ரோ போகணும்');
      assert.equal(await page.locator('.learner [lang="kn"]').last().textContent(), expected);
      if (stage === 0) {
        const count = speech.length;
        await page.getByRole('button', { name: 'Original' }).click();
        await page.waitForFunction(() => window.voicePlayed.at(-1).startsWith('blob:'));
        assert.equal(speech.length, count);
        await page.screenshot({ path: `artifacts/voice-replay-${width}.png`, fullPage: true });
      }
      assert.equal(replies, stage + 1); // Driver audio starts without a Listen click.
    }
    await page.getByText('Ride agreed!', { exact: true }).waitFor();
    await page.locator('.reward').waitFor({ state: 'hidden' });
    await page.screenshot({ path: `artifacts/voice-chat-${width}.png`, fullPage: true });
    const progress = await page.evaluate(() => JSON.parse(localStorage.getItem('swalpa-1')));
    assert.equal(Object.values(progress.days).reduce((sum, day) => sum + day.xp, 0), 20);
    await page.getByRole('button', { name: 'New conversation', exact: true }).click();
    await page.getByRole('button', { name: 'Speak in Tamil', exact: true }).waitFor();
    assert.equal(await page.locator('.learner').count(), 0);
    assert.equal(await page.evaluate(() => window.overlap), false);
    await page.getByRole('button', { name: 'Offline practice', exact: true }).click();
    await page.getByText('Demo mode · offline scripted conversation', { exact: true }).waitFor();
    assert.deepEqual(errors, []);
    console.log(`Voice chat at ${width}px: Tamil recording, automatic Kannada preview/audio, explicit Send, driver auto-play, English toggle, XP, replay and offline fallback passed (fixtures only)`);
    await context.close();
  }
  const context = await browser.newContext({ serviceWorkers: 'block' });
  await context.addInitScript(() => {
    localStorage.setItem('swalpa-ai-provider', 'sarvam');
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Denied', 'NotAllowedError'); };
  });
  const page = await context.newPage(), mock = new MockAIProvider();
  await page.route('**/api/**', async route => {
    assert(new URL(route.request().url()).pathname.endsWith('/conversation/start'));
    const session = await mock.conversation.start(); session.id = 'permission-test'; session.liveView = mock.conversation.view(session);
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify(session) });
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.getByText('Scenarios', { exact: true }).click(); await page.locator('.guided-auto').first().click();
  await page.getByRole('button', { name: 'Speak in Tamil', exact: true }).click();
  await page.getByText('Microphone access is blocked.', { exact: false }).waitFor();
  assert(await page.getByRole('button', { name: 'Speak in Tamil', exact: true }).isEnabled());
  await context.close();
  console.log('Blocked microphone gives an actionable error and allows retry without a provider call');
} finally { await browser?.close(); await server.close(); }
