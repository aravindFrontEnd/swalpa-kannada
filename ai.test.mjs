import test from 'node:test';
import assert from 'node:assert/strict';
import { MockAIProvider } from './src/ai/MockAIProvider.ts';
import { SarvamAIProvider } from './src/ai/SarvamAIProvider.ts';
import { createAIProvider } from './src/ai/provider.ts';
test('provider switching defaults to mock and rejects invalid settings', () => {
  assert.equal(createAIProvider().mode, 'demo');
  assert.equal(createAIProvider('sarvam').mode, 'sarvam');
  assert.throws(() => createAIProvider('typo'), /Unknown AI provider/);
});
test('auto mission rejects wrong replies, completes and keeps previous sessions immutable', async () => {
  const ai = new MockAIProvider();
  const original = await ai.conversation.start();
  let session = await ai.conversation.respond(original, 'ಕಾಫಿ');
  assert.equal(session.stage, 0);
  assert.equal(session.mistakes, 1);
  assert.equal(original.mistakes, 0);
  assert.equal((await ai.conversation.evaluate(session, 'en')).xp, 0);
  for (let i = 0; i < 3; i++) {
    const view = ai.conversation.view(session);
    session = await ai.conversation.respond(session, ` ${view.expected.text} `);
  }
  assert.equal(session.complete, true);
  assert.equal(session.turns.length, 7);
  assert.equal((await ai.conversation.evaluate(session, 'ta')).xp, 20);
  assert.deepEqual(await ai.conversation.respond(session, 'again'), session);
  assert.equal((await ai.conversation.start()).stage, 0);
});
test('mock services are bounded and explicitly synthetic', async () => {
  const ai = new MockAIProvider();
  await assert.rejects(ai.speechToText.transcribe({ audio: new Blob() }), /Demo mode/);
  assert.equal((await ai.speechToText.transcribe({ demoTranscript: 'ಹೌದು' })).source, 'demo');
  const feedback = await ai.pronunciationFeedback.assess('ನನಗೆ ನೀರು ಬೇಕು', 'ನನಗೆ ನೀರು', 'ta');
  assert.deepEqual(feedback.missing, ['ಬೇಕು']);
  assert.equal(feedback.assessment, 'transcript-only');
  assert(feedback.explanation.includes('உரை'));
  const duplicate = await ai.pronunciationFeedback.assess('ನೀರು ನೀರು', 'ನೀರು', 'en');
  assert.deepEqual(duplicate.missing, ['ನೀರು']);
  assert((await ai.textToSpeech.synthesize('ಹೌದು')).audioUrl.startsWith('/lesson-voice/'));
  assert.equal((await ai.textToSpeech.synthesize('unknown')).audioUrl, undefined);
  for (const language of ['en', 'ta', 'hi', 'ml', 'kn']) {
    const phrase = await ai.translation.translate('ಹೌದು', 'kn', language);
    assert(phrase.meanings[language]);
    assert.equal((await ai.translation.translate(phrase.meanings[language], language, 'kn')).text, 'ಹೌದು');
    assert(await ai.tutor.explain('ಹೌದು', language));
  }
  await assert.rejects(ai.translation.translate('not in dictionary', 'en', 'kn'));
});
test('Sarvam adapter reports backend errors and keeps typed input and feedback local', async () => {
  const ai = new SarvamAIProvider();
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options) => {
    assert(url.startsWith('/api/'));
    assert.equal(options.headers['X-Swalpa-Client'], '1');
    assert(!JSON.stringify(options.headers).includes('api-subscription-key'));
    calls.push(url);
    return new Response(JSON.stringify({ error: 'No test credentials configured' }), { status: 503 });
  };
  try {
    for (const call of [() => ai.conversation.start(), () => ai.conversation.respond({ turns: [], stage: 0, id: 'test' }, 'hello'), () => ai.conversation.evaluate({}, 'en'),
      () => ai.textToSpeech.synthesize('hello'), () => ai.translation.translate('hello', 'en', 'kn'), () => ai.tutor.explain('hello', 'en')]) {
      await assert.rejects(call(), /No test credentials/);
    }
    assert.equal(calls.length, 6);
    assert.equal((await ai.speechToText.transcribe({ demoTranscript: 'ಹೌದು' })).source, 'typed');
    assert.equal((await ai.pronunciationFeedback.assess('ಹೌದು', 'ಹೌದು', 'en')).exact, true);
    assert.equal(calls.length, 6);
    await assert.rejects(ai.speechToText.transcribe({}), /Record a short/);
    assert.throws(() => ai.conversation.view({}), /missing its view/);
  } finally { globalThis.fetch = original; }
});
test('Sarvam audio adapter sends recording only to the same-origin backend', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, '/api/speech/transcribe');
    assert.equal(JSON.parse(options.body).mimeType, 'audio/webm');
    return new Response(JSON.stringify({ text: 'ಹೌದು', source: 'recognition' }));
  };
  try {
    const result = await new SarvamAIProvider().speechToText.transcribe({ audio: new Blob(['test'], { type: 'audio/webm' }) });
    assert.equal(result.source, 'recognition');
  } finally { globalThis.fetch = original; }
});
