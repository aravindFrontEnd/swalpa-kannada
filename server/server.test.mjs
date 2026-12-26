import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './app.ts';
import { readFileSync } from 'node:fs';
import { presetAudio } from '../src/lessonAudio.ts';
const fixtureAudio = readFileSync('public' + presetAudio('ಕಾಫಿ').replace(/mp3$/, 'wav')).toString('base64');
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
    assert.equal((await post('arcade/interpret', { text: 'hello' })).status, 503);
    assert.equal((await post('speech/synthesize', { text: 'ಹೌದು' })).status, 503);
    assert.equal((await post('arcade/interpret', { text: 'hello' }, { Origin: 'https://untrusted.example' })).status, 403);
    assert.equal((await post('arcade/interpret', { text: 'hello' }, { 'X-Swalpa-Client': '' })).status, 403);
    assert.equal((await post('speech/synthesize', { text: 'a'.repeat(501) })).status, 400);
    assert.equal((await post('speech/transcribe', { audio: '!!', mimeType: 'audio/webm' })).status, 400);
  });
  await withServer({ enabled: false }, async ({ post }) => assert.equal((await post('arcade/interpret', { text: 'hello' })).status, 503));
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
test('Kannada misheard as Telugu is transcribed again as Kannada', async () => {
  const asked=[];
  await withServer({ fetcher: async (_, options) => {
    asked.push(options.body.get('language_code'));
    return Response.json(asked.length===1 ? { transcript: 'సరి', language_code: 'te-IN' } : { transcript: 'ಸರಿ', language_code: null });
  }}, async ({ post }) => {
    const { value } = await post('speech/transcribe', { audio: Buffer.alloc(200).toString('base64'), mimeType: 'audio/webm', scenario: 0 });
    assert.equal(value.text, 'ಸರಿ'); assert.equal(value.language, 'kn'); assert.deepEqual(asked, ['unknown', 'kn-IN']);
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

test('Ravi playback selects the requested language and caches each separately', async () => {
  const codes = [];
  await withServer({ fetcher: async (_, options) => {
    codes.push(JSON.parse(options.body).language_code);
    return Response.json({ audios: [fixtureAudio] });
  } }, async ({ post }) => {
    for (const language of ['kn', 'ta', 'en', 'ta']) {
      assert.equal((await post('speech/synthesize', { text: '100', language })).status, 200);
    }
    assert.equal((await post('speech/synthesize', { text: '100', language: 'fr' })).status, 400);
    assert.deepEqual(codes, ['kn-IN', 'ta-IN', 'en-IN']);
  });
});

test('overlapping playback requests share one provider call', async () => {
  let calls = 0;
  await withServer({ fetcher: async url => {
    calls++;
    await new Promise(resolve => setTimeout(resolve, 40));
    assert.ok(url.endsWith('/text-to-speech'));
    return Response.json({ audios: [fixtureAudio] });
  } }, async ({ post, status }) => {
    for (const [path, body] of [
      ['speech/synthesize', { text: 'Metro station', language: 'en' }],
    ]) {
      const [a,b] = await Promise.all([post(path, body), post(path, body)]);
      assert.equal(a.status, 200);
      assert.deepEqual(b, a);
      assert.deepEqual(await post(path, body), a);
    }
    assert.equal(calls, 1);
    assert.equal((await status()).usage.requests, 1);
  });
});

test('Prism allows a contextual follow-up and the driver retains the agreed fare after departure',async()=>{
 const history=[{driver:'Ravi',passenger:'My sister Meena',answer:'ಸರಿ'}];
 const memory='Meeting Meena at Majestic';
 const requests=[];
 await withServer({fetcher:async(_,options)=>{
   const body=JSON.parse(options.body);
   if(body.model==='sarvam-prism'){
     if(!body.questions.intent) return Response.json({answers:{match:{noul:.93},feeling:{choice:'smiling'}}});
     assert.equal(body.questions.intent.type,'choice');
     requests.push(body.state);
     return Response.json({answers:{intent:{choice:'followup'}}});
   }
   if(_.endsWith('/text-lid')) return Response.json({language_code:'en-IN'});
   if(body.response_format.json_schema.schema.properties.line){
     // Translation must never see the conversation.
     assert.ok(!JSON.stringify(body).includes('Meena'));
     const {text}=JSON.parse(body.messages[1].content);
     return completion({line:text==='What is her name?'?'ಅವಳ ಹೆಸರೇನು?':'What is her name?'});
   }
   requests.push(JSON.parse(body.messages[1].content));
   return completion({unclear:false,quotesFare:false,memory,destination:'NONE',travelling:false,meter:false,driverReply:{kn:'ಮೀನಾ',roman:'Meena',en:'Meena',ta:'மீனா'},next:{first:'சரி',second:'நன்றி'}});
 }},async({post,status})=>{
 for(let n=0;n<2;n++) {
 const result=await post('arcade/interpret',{text:'What is her name?',into:'ta',history,memory,travelling:true,fare:485});
 assert.equal(result.status,200);
 assert.equal(result.value.ride.fare,485);
 assert.equal(result.value.ride.reply.en,'Meena');
 assert.equal(result.value.ride.complete,true);
 assert.equal(result.value.move.roman,'Avala hesarenu?');
 assert.equal(result.value.move.score,.93);
 assert.equal(result.value.move.meaning,'What is her name?');
 assert.equal(result.value.feeling,'smiling');
 }
 // Detect, translate, check and translate back once. Then intent, reply and face per turn.
 assert.equal((await status()).usage.requests,10);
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
 const result=await post('arcade/interpret',{text:'?!…',memory:'meeting Meena',destination:'Majestic',fare:485});
 assert.equal(result.value.unclear,true);
 assert.match(result.value.ride.reply.en,/Sorry/);
 assert.equal(result.value.ride.memory,'meeting Meena');
 assert.equal(result.value.ride.destination,'Majestic');
 assert.equal(result.value.ride.fare,485);
 assert.equal(count,0);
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
        assert.equal(body.get('language'),input.language);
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
    for (const language of ['fr-IN', 'constructor', ['ta-IN']]) {
      assert.equal((await post('personal/create',{...input,language,consent:true})).status,400);
    }
    for (const id of ['en','kn','hi','te','ml','mr','bn','gu','pa','od']) {
      input.language=id+'-IN';
      assert.equal((await post('personal/create',{...input,consent:true})).status,200);
    }
    assert.equal(calls.length,12);
  });
});

test("All chat partners use their assigned Sarvam voices even for identical Kannada",async()=>{
 const speakers=[]
 await withServer({fetcher:async(url,options)=>{
  assert.ok(url.endsWith("/text-to-speech"))
  speakers.push(JSON.parse(options.body).speaker)
  return Response.json({audios:[fixtureAudio]})
 }},async({post})=>{
  for(const scenario of [1,2,4,5,6,1,0]){
   const response=await post("speech/synthesize",{text:"ನಮಸ್ಕಾರ",scenario})
   assert.equal(response.status,200)
  }
  await post("speech/synthesize",{text:"ನಮಸ್ಕಾರ",scenario:0,driver:1})
  assert.deepEqual(speakers,["neha","ishita","ratan","kavya","aditya","shubh","rohan"])
  assert.equal((await post("speech/synthesize",{text:"ನಮಸ್ಕಾರ",scenario:3})).status,400)
 })
})

test('Kannada fare speech expands amounts without changing chat text or other languages',async()=>{
 const calls=[];
 const line='ಇಲ್ಲ ಅಣ್ಣ, ಮೆಜಸ್ಟಿಕ್ ದೂರ ಇದೆ, 230 ರೂಪಾಯಿ ಆಗುತ್ತೆ.';
 const spoken='ಇಲ್ಲ ಅಣ್ಣ, ಮೆಜಸ್ಟಿಕ್ ದೂರ ಇದೆ, ಇನ್ನೂರ ಮೂವತ್ತು ರೂಪಾಯಿ ಆಗುತ್ತೆ.';
 await withServer({fetcher:async(_,options)=>{
   calls.push(JSON.parse(options.body).text);
   return Response.json({audios:[fixtureAudio]});
 }},async({post})=>{
   for(const [language,text] of [['kn',line],['kn',line],['ta','230 ரூபாய்'],['en','₹230']]){
     const res=await post('speech/synthesize',{language,text});
     assert.equal(res.value.text,text);
   }
   assert.deepEqual(calls,[spoken,'230 ரூபாய்','₹230']);
 });
});

test('Kannada speech recognises whole rupees and preserves unrelated numbers',async()=>{
 const {kannadaSpeech}=await import('../src/kannadaSpeech.ts');
 for(const [input,expected] of [
  ['₹೧೨೦','ನೂರ ಇಪ್ಪತ್ತು ರೂಪಾಯಿ'],
  ['₹230 ರೂಪಾಯಿ','ಇನ್ನೂರ ಮೂವತ್ತು ರೂಪಾಯಿ'],
  ['125 ರೂಪಾಯಿಗೆ','ನೂರ ಇಪ್ಪತ್ತೈದು ರೂಪಾಯಿಗೆ'],
  ['₹1,250','ಒಂದು ಸಾವಿರದ ಇನ್ನೂರ ಐವತ್ತು ರೂಪಾಯಿ'],
  ['2ಕ್ಕೆ','2ಕ್ಕೆ'],['₹230ಕ್ಕೆ','ಇನ್ನೂರ ಮೂವತ್ತು ರೂಪಾಯಿಗೆ'],
  ['ಬಸ್ 230, 2 ಕಿಲೋ, ₹22.50, 230.50 ರೂಪಾಯಿ','ಬಸ್ 230, 2 ಕಿಲೋ, ₹22.50, 230.50 ರೂಪಾಯಿ'],
 ]) assert.equal(kannadaSpeech(input),expected);
});

test('A reply that stalls before its last bracket is kept, a half-written one is not', async () => {
 const { closeJson } = await import('./schemas.ts');
 assert.deepEqual(JSON.parse(closeJson('{"a":{"b":"x } y"},\n  \n  ')), { a: { b: 'x } y' } });
 assert.throws(() => JSON.parse(closeJson('{"a":{"b":"half')));
 assert.equal(closeJson('{"a":{}}'), '{"a":{}}');
 const { validate } = await import('./schemas.ts');
 const line = { type: 'object', required: ['en'], properties: { en: { type: 'string', minLength: 1, maxLength: 9 } } };
 const schema = { type: 'object', required: ['reply', 'punch'], properties: { reply: line, punch: line } };
 const answer = { reply: { en: 'Yes' }, punch: {} };
 validate(answer, schema);
 assert.deepEqual(answer, { reply: { en: 'Yes' } });
 assert.throws(() => validate({ reply: {}, punch: { en: 'Ha' } }, schema));
});
