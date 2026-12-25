import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './app.ts';
import { autoSteps, finalPrompt } from '../src/ai/autoContent.ts';
import { readFileSync } from 'node:fs';
import { presetAudio } from '../src/lessonAudio.ts';
const fixtureAudio = readFileSync('public' + presetAudio('ಕಾಫಿ')).toString('base64');
const noCall = async () => { throw new Error('Unexpected provider request in local test'); };
async function withServer(config, run) {
  const app = createApp({ key: 'TEST-KEY-NEVER-REAL', enabled: true, fetcher: noCall, ...config });
  await new Promise(resolve => app.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${app.address().port}`;
  const post = async (path, data, headers = {}) => {
    const response = await fetch(base + '/api/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Swalpa-Client': '1', ...headers }, body: JSON.stringify(data) });
    return { status: response.status, value: await response.json() };
  };
  try { await run({ post, status: async () => (await fetch(base + '/api/status')).json(), base }); }
  finally { await new Promise(resolve => app.close(resolve)); }
}
function completion(value) { return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(value) } }], usage: { prompt_tokens: 100, completion_tokens: 150 } })); }
test('missing credentials, disabled AI, input validation and CSRF protection fail without provider calls', async () => {
  await withServer({ key: '' }, async ({ post, status }) => {
    assert.equal((await status()).configured, false);
    assert.equal((await post('conversation/start', {})).status, 503);
    assert.equal((await post('speech/synthesize', { text: 'ಹೌದು' })).status, 503);
    assert.equal((await post('conversation/start', {}, { Origin: 'https://untrusted.example' })).status, 403);
    assert.equal((await post('conversation/start', {}, { 'X-Swalpa-Client': '' })).status, 403);
    assert.equal((await post('speech/synthesize', { text: 'a'.repeat(501) })).status, 400);
    assert.equal((await post('speech/transcribe', { audio: '!!', mimeType: 'audio/webm' })).status, 400);
  });
  await withServer({ enabled: false }, async ({ post }) => assert.equal((await post('conversation/start', {})).status, 503));
});
test('live conversation uses validated structured chat, accepts variants and evaluates authoritative state', async () => {
  let calls = 0;
  await withServer({ fetcher: async (url, options) => {
    assert.equal(url, 'https://api.sarvam.ai/v2/chat/completions');
    assert.equal(options.headers['api-subscription-key'], 'TEST-KEY-NEVER-REAL');
    const body = JSON.parse(options.body), context = JSON.parse(body.messages[1].content);
    assert.equal(body.model, 'sarvam-105b-conversations');
    assert.equal(body.response_format.type, 'json_schema');
    calls++;
    return completion({ accepted: true, learner: autoSteps[context.stage].expected, reply: context.stage === 2 ? finalPrompt : autoSteps[context.stage + 1].prompt, advice: 'A helpful Kannada learning tip.' });
  } }, async ({ post, status }) => {
    let { value: session, status: started } = await post('conversation/start', { language: 'ta' });
    assert.equal(started, 200); assert.equal(calls, 0);
    assert.equal((await post('conversation/evaluate', { id: session.id, language: 'ta' })).value.xp, 0);
    assert.equal((await post('conversation/respond', { id: session.id, text: 'a', stage: 99, turnCount: 1 })).status, 409);
    assert.equal(calls, 0);
    for (let stage = 0; stage < 3; stage++) {
      const response = await post('conversation/respond', { id: session.id, stage, turnCount: session.turns.length, text: 'alternate learner text' });
      assert.equal(response.status, 200); session = response.value;
      assert.equal(session.stage, stage + 1);
      assert.equal(session.turns.at(-2).originalText, 'alternate learner text');
      assert.equal(session.turns.at(-2).phrase.text, autoSteps[stage].expected.text);
    }
    assert.equal(session.complete, true);
    assert.equal((await post('conversation/evaluate', { id: session.id, language: 'ta' })).value.xp, 20);
    assert.equal(calls, 3);
    const usage = await status(); assert.equal(usage.usage.promptTokens, 300);
    assert(!JSON.stringify(usage).includes('TEST-KEY'));
  });
});
test('invalid provider schema does not advance a session or leak provider output', async () => {
  await withServer({ fetcher: async () => completion({ accepted: true, reply: 'WRONG SHAPE' }) }, async ({ post }) => {
    const { value: session } = await post('conversation/start', {});
    const response = await post('conversation/respond', { id: session.id, stage: 0, turnCount: 1, text: 'hello' });
    assert.equal(response.status, 502); assert(!JSON.stringify(response.value).includes('WRONG SHAPE'));
    assert.equal((await post('conversation/evaluate', { id: session.id, language: 'en' })).value.xp, 0);
  });
});
test('TTS cache and daily cap stop additional chargeable requests', async () => {
  let calls = 0, saved;
  await withServer({ dailyLimit: 1, saveUsage: value => { saved = value; }, fetcher: async (url, options) => {
    calls++; assert.equal(url, 'https://api.sarvam.ai/text-to-speech');
    const body = JSON.parse(options.body);
    assert.equal(body.language_code, 'kn-IN'); assert.equal(body.speaker, 'shubh');
    return new Response(JSON.stringify({ audios: [fixtureAudio] }));
  } }, async ({ post, status }) => {
    const a = await post('speech/synthesize', { text: 'ಹೌದು' }); assert.equal(a.status, 200);
    assert(a.value.audioUrl.startsWith('data:audio/wav;base64,'));
    assert.deepEqual((await post('speech/synthesize', { text: 'ಹೌದು' })).value, a.value);
    assert.equal((await post('speech/synthesize', { text: 'ನೀರು' })).status, 429);
    assert.equal(calls, 1); assert.equal(saved.requests, 1); assert.equal((await status()).usage.cacheHits, 1);
  });
});
test('default configuration permits testing after 20 requests without clearing usage history', async () => {
  let calls = 0;
  const usage = { day: new Date().toISOString().slice(0, 10), requests: 20, cacheHits: 0, promptTokens: 0, completionTokens: 0, ttsCharacters: 0, sttRequests: 0 };
  await withServer({ usage, fetcher: async () => {
    calls++;
    return new Response(JSON.stringify({ audios: [fixtureAudio] }));
  } }, async ({ post, status }) => {
    assert.equal((await post('speech/synthesize', { text: 'ಹೌದು' })).status, 200);
    const result = await status();
    assert.equal(result.dailyLimit, null); assert.equal(result.remainingRequests, null);
    assert.equal(result.usage.requests, 21); assert.equal(calls, 1);
  });
});
test('STT uploads bounded audio as multipart Kannada transcription', async () => {
  await withServer({ fetcher: async (url, options) => {
    assert.equal(url, 'https://api.sarvam.ai/speech-to-text');
    assert(options.body instanceof FormData);
    assert.equal(options.body.get('model'), 'saaras:v4');
    assert.equal(options.body.get('mode'), 'transcribe');
    assert.equal(options.body.get('language_code'), 'kn-IN');
    assert.equal(options.body.get('file').type, 'audio/webm');
    return new Response(JSON.stringify({ transcript: 'ನನಗೆ ನೀರು ಬೇಕು', language_code: 'kn-IN' }));
  } }, async ({ post }) => {
    const result = await post('speech/transcribe', { audio: Buffer.alloc(200).toString('base64'), mimeType: 'audio/webm;codecs=opus', language: 'kn' });
    assert.equal(result.status, 200); assert.equal(result.value.source, 'recognition');
    assert.equal(result.value.text, 'ನನಗೆ ನೀರು ಬೇಕು');
  });
});
test('Tamil speech and auto detection preserve Tamil rather than forcing Kannada STT', async () => {
  const codes = [];
  await withServer({ fetcher: async (_url, options) => {
    codes.push(options.body.get('language_code'));
    return new Response(JSON.stringify({ transcript: 'மெட்ரோ போகணும்', language_code: 'ta-IN' }));
  } }, async ({ post }) => {
    for (const language of ['ta', 'auto']) {
      const result = await post('speech/transcribe', { audio: Buffer.alloc(200).toString('base64'), mimeType: 'audio/webm', language });
      assert.equal(result.status, 200); assert.equal(result.value.language, 'ta');
      assert.equal(result.value.text, 'மெட்ரோ போகணும்');
    }
    assert.deepEqual(codes, ['ta-IN', 'unknown']);
  });
});
test('Tamil translation displays English and Kannada before Tamil intent continues the mission', async () => {
  let calls = 0;
  const spoken = 'மெட்ரோ போகணும்';
  await withServer({ fetcher: async (url, options) => {
    const body = JSON.parse(options.body), input = JSON.parse(body.messages[1].content);
    calls++;
    assert.equal(url, 'https://api.sarvam.ai/v2/chat/completions');
    if (input.source) {
      assert.equal(input.source, 'ta'); assert.equal(input.text, spoken);
      return completion(autoSteps[0].expected);
    }
    assert.equal(input.inputLanguage, 'ta'); assert.equal(input.learnerText, spoken);
    assert(body.messages[0].content.includes('Never reject a relevant reply merely because it is not Kannada'));
    return completion({ accepted: true, learner: autoSteps[0].expected, reply: autoSteps[1].prompt, advice: 'You can say this in Kannada.' });
  } }, async ({ post }) => {
    const translated = await post('translate', { text: spoken, source: 'ta', target: 'kn' });
    assert.equal(translated.status, 200);
    assert.equal(translated.value.text, autoSteps[0].expected.text);
    assert.equal(translated.value.meanings.en, autoSteps[0].expected.meanings.en);
    await post('translate', { text: spoken, source: 'ta', target: 'kn' });
    assert.equal(calls, 1); // Repeated translation uses the cache.
    const { value: session } = await post('conversation/start', {});
    const result = await post('conversation/respond', { id: session.id, stage: 0, turnCount: 1, text: spoken, inputLanguage: 'ta' });
    assert.equal(result.status, 200); assert.equal(result.value.stage, 1);
    assert.equal(result.value.turns.at(-2).originalText, spoken);
    assert.equal(result.value.turns.at(-2).inputLanguage, 'ta');
  });
});
test('provider failures and timeouts use safe errors and never automatically retry', async () => {
  for (const mode of ['credits', 'timeout']) {
    let calls = 0;
    await withServer({ fetcher: async () => { calls++; if (mode === 'timeout') throw new DOMException('TEST-KEY', 'TimeoutError'); return new Response('TEST-KEY', { status: 402 }); } }, async ({ post }) => {
      const result = await post('speech/synthesize', { text: 'ಹೌದು' });
      assert.equal(result.status, mode === 'timeout' ? 504 : 502);
      assert(!JSON.stringify(result).includes('TEST-KEY'));
      assert.equal(calls, 1);
    });
  }
});
test('a concurrent duplicate cannot spend twice on a single turn', async () => {
  let release, calls = 0;
  const ready = new Promise(resolve => { release = resolve; });
  await withServer({ fetcher: async () => { calls++; await ready; return completion({ accepted: true, learner: autoSteps[0].expected, reply: autoSteps[1].prompt, advice: 'Good reply.' }); } }, async ({ post }) => {
    const { value: session } = await post('conversation/start', {});
    const body = { id: session.id, stage: 0, turnCount: 1, text: 'ಹೌದು' };
    const first = post('conversation/respond', body);
    // Wait for the stubbed provider to be reached, without invoking a real API.
    while (calls === 0) await new Promise(resolve => setTimeout(resolve, 5));
    assert.equal((await post('conversation/respond', body)).status, 409);
    release(); assert.equal((await first).status, 200); assert.equal(calls, 1);
  });
});

test('Ravi playback selects the requested language and caches each separately', async () => {
  const codes = [];
  await withServer({ fetcher: async (_, options) => {
    codes.push(JSON.parse(options.body).language_code);
    return Response.json({ audios: [fixtureAudio] });
  } }, async ({ post }) => {
    for (const language of ['kn', 'ta', 'en', 'ta']) {
      assert.equal((await post('speech/synthesize', { text: '100', language })).status, 200);
    }
    assert.equal((await post('speech/synthesize', { text: '100', language: 'hi' })).status, 400);
    assert.deepEqual(codes, ['kn-IN', 'ta-IN', 'en-IN']);
  });
});

test('overlapping playback and translation requests share one provider call each', async () => {
  let calls = 0;
  await withServer({ fetcher: async url => {
    calls++;
    await new Promise(resolve => setTimeout(resolve, 40));
    return url.endsWith('/text-to-speech') ? Response.json({ audios: [fixtureAudio] }) : completion(autoSteps[0].expected);
  } }, async ({ post, status }) => {
    for (const [path, body] of [
      ['speech/synthesize', { text: 'Metro station', language: 'en' }],
      ['translate', { text: 'மெட்ரோ போகணும்', source: 'ta', target: 'kn' }],
    ]) {
      const [a,b] = await Promise.all([post(path, body), post(path, body)]);
      assert.equal(a.status, 200);
      assert.deepEqual(b, a);
      assert.deepEqual(await post(path, body), a);
    }
    assert.equal(calls, 2);
    assert.equal((await status()).usage.requests, 2);
  });
});

test('Prism allows a contextual follow-up and the driver retains the agreed fare after departure',async()=>{
 const history=[{driver:'Ravi',passenger:'My sister Meena',answer:'ಸರಿ'}];
 const memory='Meeting Meena at Majestic';
 const requests=[];
 await withServer({fetcher:async(_,options)=>{
   const body=JSON.parse(options.body);
   if(body.model==='sarvam-prism'){
     assert.equal(body.questions.intent.type,'choice');
     requests.push(body.state);
     return Response.json({answers:{intent:{choice:'followup'}}});
   }
   if(body.target_language_code==='kn-IN') {
     assert.equal(body.input,'What is her name?');
     assert.equal(body.model,'sarvam-translate:v1');
     assert.ok(!JSON.stringify(body).includes('Meena'));
     return Response.json({translated_text:'ಅವಳ ಹೆಸರೇನು?'});
   }
   if(body.target_language_code==='en-IN'){
     assert.equal(body.input,'ಅವಳ ಹೆಸರೇನು?');
     return Response.json({transliterated_text:'Aval hesarenu?'});
   }
   requests.push(JSON.parse(body.messages[1].content));
   return completion({unclear:false,quotesFare:false,memory,destination:'NONE',travelling:false,meter:false,driverReply:{kn:'ಮೀನಾ',roman:'Meena',en:'Meena',ta:'மீனா'}});
 }},async({post,status})=>{
 for(let n=0;n<2;n++) {
 const result=await post('arcade/interpret',{text:'What is her name?',history,memory,travelling:true,fare:485});
 assert.equal(result.status,200);
 assert.equal(result.value.ride.fare,485);
 assert.equal(result.value.ride.reply.en,'Meena');
 assert.equal(result.value.ride.complete,true);
 assert.equal(result.value.move.roman,'Aval hesarenu?');
 }
 assert.equal((await status()).usage.requests,6);
 assert.equal(requests.length,4);
 for(const req of requests){assert.deepEqual(req.history,history);assert.equal(req.memory,memory);assert.equal(req.passenger,'What is her name?')}
 });
});
test('unclear speech asks for clarification without losing previous facts or translating noise',async()=>{
 let count=0;
 await withServer({fetcher:async()=>{
 count++;
 return Response.json({answers:{intent:{choice:'outside'}}});
 }},async({post})=>{
 const result=await post('arcade/interpret',{text:'xyz?',memory:'meeting Meena',destination:'Majestic',fare:485});
 assert.equal(result.value.unclear,true);
 assert.match(result.value.ride.reply.en,/Sorry/);
 assert.equal(result.value.ride.memory,'meeting Meena');
 assert.equal(result.value.ride.destination,'Majestic');
 assert.equal(result.value.ride.fare,485);
 assert.equal(count,1);
 });
});

test('SQLite reuses Kannada lesson audio across server restarts and isolates speakers', async t => {
  const { lessonStore } = await import('./lessons.ts');
  const { mkdtempSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const dir = mkdtempSync(join(tmpdir(), 'swalpa-speech-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const audio = fixtureAudio;
  let calls = 0;
  for (const [voice,expected] of [['shubh',1],['shubh',1],['other',2]]) {
    const lessons = lessonStore(join(dir, 'test.sqlite'));
    try {
      await withServer({ lessons, voice, fetcher: async () => {
        calls++;
        return Response.json({ audios: [audio] });
      }}, async ({post}) => {
        const result = await post('speech/synthesize', {text:'ಕಾಫಿ'});
        assert.equal(result.status, 200);
        assert.ok(result.value.audioUrl === 'data:audio/wav;base64,' + audio);
        assert.equal(calls,expected);
      });
    } finally { lessons.close(); }
  }
});

test('personal voice needs consent, keeps provider IDs private and disconnects', async () => {
  const links = new Map(), calls = [];
  const voice = 'svc-123e4567-e89b-12d3-a456-426614174000';
  const sample = Buffer.alloc(384044);
  sample.write('RIFF');sample.write('WAVE',8);sample.writeUInt16LE(1,22);sample.writeUInt32LE(16000,24);sample.writeUInt16LE(16,34);
  const input = { language: 'ta-IN', audio: sample.toString('base64') };
  await withServer({
    voiceLinks: { add: (k,v)=>links.set(k,v), lookup:k=>links.get(k), remove:k=>links.delete(k) },
    fetcher: async (url,{body})=>{
      calls.push(url);
      assert.ok(body instanceof FormData);
      if(url.endsWith('/voices/create')){
        assert.equal(body.get('language'),'ta-IN');
        assert.equal(body.get('file').type,'audio/wav');
        return Response.json({data:{voice_id:voice}});
      }
      assert.equal(url,'https://api.sarvam.ai/voices/clone');
      assert.equal(body.get('language_code'),'kn-IN');
      assert.equal(body.get('voice_id'),voice);
      assert.equal(body.get('text'),'ಕಾಫಿ');
      assert.equal(body.has('file'),false);
      return Response.json({audio_b64:fixtureAudio});
    }
  },async({post})=>{
    assert.equal((await post('personal/create',input)).status,400);
    assert.equal(calls.length,0);
    const created=await post('personal/create',{...input,consent:true});
    assert.equal(created.status,200);
    assert.ok(!JSON.stringify(created).includes(voice));
    const {token}=created.value;
    const play=()=>post('personal/speak',{token,text:'ಕಾಫಿ'});
    assert.equal((await play()).status,200);
    assert.equal((await post('personal/unlink',{token})).status,200);
    assert.equal((await play()).status,404);
    assert.equal(calls.length,2);
  });
});

test("Office, market and bus use separate Sarvam voices even for identical Kannada",async()=>{
 const speakers=[]
 await withServer({fetcher:async(url,options)=>{
  assert.ok(url.endsWith("/text-to-speech"))
  speakers.push(JSON.parse(options.body).speaker)
  return Response.json({audios:[fixtureAudio]})
 }},async({post})=>{
  for(const scenario of [1,2,4,1]){
   const response=await post("speech/synthesize",{text:"ನಮಸ್ಕಾರ",scenario})
   assert.equal(response.status,200)
  }
  assert.deepEqual(speakers,["neha","ishita","ratan"])
  assert.equal((await post("speech/synthesize",{text:"ನಮಸ್ಕಾರ",scenario:3})).status,400)
 })
})
