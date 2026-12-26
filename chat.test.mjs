import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { heardWords } from "./src/arcade/heard.ts";
import { arcade } from "./server/arcade.ts";
import { createApp } from "./server/app.ts";
import { restoreChat, freshChat } from "./src/arcade/ride.ts";

const missed = (line, said) =>
  heardWords(line, said)
    .filter((word) => word.heard === false)
    .map((word) => word.word);
test("Missed words are found, in order", () => {
  const line = "ಅರ್ಧ ಕಿಲೋ ಟೊಮೆಟೊ ಕೊಡಿ.";
  assert.deepEqual(missed(line, "ಅರ್ಧ ಕಿಲೋ ಟೊಮೆಟೊ ಕೊಡಿ"), []);
  assert.deepEqual(missed(line, "ಅರ್ಧ ಟೊಮೆಟೊ ಕೊಡಿ"), ["ಕಿಲೋ"]);
  assert.deepEqual(missed(line, "ಕೊಡಿ ಅರ್ಧ ಕಿಲೋ ಟೊಮೆಟೊ"), ["ಕೊಡಿ."]);
  assert.equal(missed(line, "ನಮಸ್ಕಾರ").length, 4);
  assert.equal(missed(line, "").length, 4);
});
test("Spelling, spacing, numbers and loanwords do not count as mistakes", () => {
  assert.deepEqual(missed("ನಾನು ಕೊಡ್ತೀನಿ", "ನಾನು ಕೊಡ್ತಿನಿ"), []);
  assert.deepEqual(missed("ಮೆಜೆಸ್ಟಿಕ್‌ಗೆ ಹೋಗಬೇಕು", "ಮೆಜೆಸ್ಟಿಕ್ ಗೆ ಹೋಗ ಬೇಕು"), []);
  assert.deepEqual(missed("ಹೋಗ ಬೇಕು", "ಹೋಗಬೇಕು"), []);
  assert.deepEqual(missed("2 ಟಿಕೆಟ್ ಕೊಡಿ", "ಎರಡು ticket ಕೊಡಿ"), []);
  assert.deepEqual(missed("120 ರೂಪಾಯಿ", "ನೂರ ಇಪ್ಪತ್ತು ರೂಪಾಯಿ"), []);
  assert.deepEqual(missed("₹120 ಸರಿನಾ?", "ನೂರ ಇಪ್ಪತ್ತು ರೂಪಾಯಿ ಸರಿನಾ"), []);
  assert.deepEqual(missed("120 ರೂಪಾಯಿ", "120 ರೂಪಾಯಿ"), []);
});
test("Different words and amounts are not accepted", () => {
  assert.deepEqual(missed("ನನಗೆ ಬೇಕು", "ನನಗೆ ಬೇಡ"), ["ಬೇಕು"]);
  assert.deepEqual(missed("ಅದು ಸರಿ", "ಇದು ಸರಿ"), ["ಅದು"]);
  assert.deepEqual(missed("ಅಲ್ಲ", "ಅಲ್ಲಿ"), ["ಅಲ್ಲ"]);
  assert.deepEqual(missed("120 ರೂಪಾಯಿ", "ನೂರ ಮೂವತ್ತು ರೂಪಾಯಿ"), ["120"]);
  assert.deepEqual(heardWords("ಸರಿ !", "ಸರಿ"), [{ word: "ಸರಿ", heard: true }, { word: "!" }]);
});

const move = { kannada: "ಕ", roman: "k" };
const line = (n) => ({ kn: "ಸರಿ, ಕೊಡ್ತೀನಿ.", roman: "x", en: "Okay, draft " + "ab"[n - 1] });
const draft = (n) => ({ unclear: false, memory: "m", reply: line(n), driverReply: line(n), destination: "NONE", quotesFare: false, meter: false, travelling: false });
const talk = (scenario, scores, extra = {}) => {
  let count = 0;
  return arcade({ scenario, text: "hello" },
    async () => { count++; if (count > scores.length) throw Error("provider down"); return draft(count); },
    async () => scenario ? "relevant" : "social", async () => move,
    async () => ({ match: { noul: scores[count - 1] }, relevance: { choice: "relevant" }, feeling: { choice: "happy" }, ...extra }));
};
test("A reply whose subtitles score low twice is still shown, with the better score", async () => {
  for (const scenario of [0, 2]) {
    for (const [scores, best, score] of [[[0.79, 0.6], 1, 0.79], [[0.3, 0.7], 2, 0.7], [[0.7], 1, 0.7], [[0.5, 0.95], 2, 0.95]]) {
      const result = await talk(scenario, scores);
      assert.equal(result.unclear, false);
      assert.equal(result.ride.reply.en, "Okay, draft " + "ab"[best - 1]);
      assert.equal(result.replyScore, score);
      assert.ok(!("rank" in result));
      assert.equal(result.move, move);
    }
    // Bad language is still never shown.
    await assert.rejects(talk(scenario, [0.7, 0.7], { foul: { noul: 0.9 } }), /did not come out well/);
  }
});
test("The reply is ready before a slow translation", async () => {
  for (const scenario of [0, 2]) {
    let finish, early;
    const ready = new Promise((resolve) => (early = resolve));
    const answer = arcade({ scenario, text: "hello" }, async () => draft(1),
      async () => scenario ? "relevant" : "social", () => new Promise((resolve) => (finish = resolve)), undefined, early);
    const first = await ready;
    assert.equal(first.ride.reply.en, "Okay, draft a");
    assert.ok(!("move" in first));
    finish(move);
    assert.deepEqual(await answer, { move, ...first });
  }
});

async function serve(fetcher, run) {
  const app = createApp({ key: "TEST", enabled: true, fetcher });
  await new Promise((resolve) => app.listen(0, "127.0.0.1", resolve));
  try {
    await run((path, body) => fetch(`http://127.0.0.1:${app.address().port}/api/${path}`, {
      method: "POST", headers: { "Content-Type": "application/json", "X-Swalpa-Client": "1" }, body: JSON.stringify(body) }));
  } finally { await new Promise((resolve) => app.close(resolve)); }
}
const mp3 = readFileSync("public/ratan-welcome.mp3");
const sound = (body) => new Response(body, { headers: { "Content-Type": "audio/mpeg" } });
test("Speech is passed on while it is being made, then reused", async () => {
  let calls = 0, more;
  await serve(async (url, options) => {
    calls++;
    assert.equal(url, "https://api.sarvam.ai/text-to-speech/stream");
    const body = JSON.parse(options.body);
    assert.deepEqual([body.output_audio_codec, body.speaker, body.language_code], ["mp3", "ratan", "kn-IN"]);
    return sound(new ReadableStream({ start(c) { c.enqueue(mp3.subarray(0, 2000)); more = () => { c.enqueue(mp3.subarray(2000)); c.close(); }; } }));
  }, async (post) => {
    const ask = () => post("speech/stream", { text: "ಸರಿ", scenario: 4 });
    const response = await ask();
    assert.equal(response.headers.get("content-type"), "audio/mpeg");
    const reader = response.body.getReader();
    const got = [Buffer.from((await reader.read()).value)];
    assert.equal(got[0].length, 2000); // Before Sarvam has finished.
    more();
    for (let part; !(part = await reader.read()).done; ) got.push(Buffer.from(part.value));
    assert.ok(Buffer.concat(got).equals(mp3));
    const again = await (await ask()).json();
    assert.equal(again.audioUrl, "data:audio/mpeg;base64," + mp3.toString("base64"));
    assert.equal(calls, 1);
  });
});
test("Broken speech is refused or cut off, and never saved", async () => {
  let calls = 0;
  const replies = [
    () => new Response("{}", { status: 429 }),
    () => new Response("{}", { headers: { "Content-Type": "application/json" } }),
    () => { let sent; return sound(new ReadableStream({ pull(c) { if (sent) c.error(Error("lost")); else c.enqueue(mp3.subarray(0, (sent = 500))); } })); },
    () => sound(mp3),
  ];
  await serve(async () => replies[calls++](), async (post) => {
    const ask = () => post("speech/stream", { text: "ಸರಿ", scenario: 4 });
    assert.equal((await ask()).status, 429);
    assert.equal((await ask()).status, 502);
    await assert.rejects(async () => (await ask()).arrayBuffer());
    assert.equal((await (await ask()).arrayBuffer()).byteLength, mp3.length);
  });
});
test("Practice asks for the exact words, without hints", async () => {
  await serve(async (_, { body }) => {
    assert.deepEqual([body.get("mode"), body.get("language_code"), body.get("keyterms")], ["verbatim", "kn-IN", null]);
    return new Response(JSON.stringify({ transcript: "ಎರಡು", language_code: "kn-IN" }));
  }, async (post) => {
    const audio = Buffer.alloc(200).toString("base64");
    assert.equal((await post("speech/transcribe", { audio, mimeType: "audio/webm", language: "kn", practice: true })).status, 200);
  });
});
test("A translation lost on reload is reported, not left waiting", () => {
  const chat = { ...freshChat(), history: [{ original: "hi", translating: true, move: { kannada: "", roman: "" } }] };
  globalThis.sessionStorage = { getItem: () => JSON.stringify(chat) };
  const [turn] = restoreChat().history;
  delete globalThis.sessionStorage;
  assert.equal(turn.translating, undefined);
  assert.equal(turn.move.failed, true);
});
