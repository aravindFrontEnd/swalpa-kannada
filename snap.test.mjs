import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "./server/app.ts";
import { closeJson } from "./server/schemas.ts";

const image = "/9j/" + "A".repeat(200);
const line = (kn, en) => ({ kn, en, te: "తెలుగు" });
const reply = (value) => Response.json({ choices: [{ message: { content: JSON.stringify(value) } }], usage: { prompt_tokens: 1, completion_tokens: 1 } });
async function withServer(answer, use) {
  const calls = [];
  const app = createApp({ key: "TEST-KEY", enabled: true, pollMs: 1, fetcher: async (url, options) => {
    const path = new URL(url).pathname;
    const body = typeof options.body === "string" ? JSON.parse(options.body) : options.body;
    calls.push({ path, body, method: options.method });
    assert.equal(options.headers["api-subscription-key"], "TEST-KEY");
    if (path === "/v2/systemone") return Response.json({ answers: Object.fromEntries(Object.keys(body.questions).map((key) => [key, { noul: 0.93 }])) });
    return answer(path, body, calls);
  } });
  await new Promise((done) => app.listen(0, "127.0.0.1", done));
  const root = `http://127.0.0.1:${app.address().port}/api/`;
  try {
    await use(async (path, body) => {
      const response = await fetch(root + path, { method: "POST", headers: { "Content-Type": "application/json", "X-Swalpa-Client": "1" }, body: JSON.stringify(body) });
      return { status: response.status, value: await response.json() };
    }, calls, async () => (await fetch(root + "status")).json());
  } finally { await new Promise((done) => app.close(done)); }
}

test("A photo of a thing becomes a word and two sentences", async () => {
  await withServer((path, body) => {
    assert.equal(path, "/v2/chat/completions");
    if (body.model === "glm5.3-flash") {
      assert.equal(body.messages[1].content[1].image_url.url, "data:image/jpeg;base64," + image);
      return reply({ found: true, name: "umbrella", detail: "A black umbrella." });
    }
    assert.equal(JSON.parse(body.messages[1].content).object, "umbrella");
    return reply({ word: line("ಛತ್ರಿ", "Umbrella"), first: line("ಛತ್ರಿ ಕೊಡಿ", "Please give me the umbrella"), second: line("ಛತ್ರಿ எங்கே", "Mixed scripts") });
  }, async (post) => {
    const { status, value } = await post("snap/thing", { image, into: "te" });
    assert.equal(status, 200);
    // The line in mixed scripts is left out.
    assert.equal(value.phrases.length, 2);
    assert.equal(value.phrases[0].kn, "ಛತ್ರಿ");
    assert.equal(value.phrases[0].te, "తెలుగు");
    assert.equal(value.phrases[0].score, 0.93);
    assert.match(value.phrases[0].roman, /chatri|chhatri/i);
  });
});
test("A photo with nothing clear in it says so, and only photos are accepted", async () => {
  await withServer(() => reply({ found: false, name: "none", detail: "none" }), async (post, calls) => {
    assert.equal((await post("snap/thing", { image })).status, 422);
    assert.equal(calls.length, 1);
    for (const bad of ["iVBORw0KGgo=", "https://example.com/a.jpg", ""])
      assert.equal((await post("snap/thing", { image: bad })).status, 400);
    assert.equal((await post("snap/other", { image })).status, 404);
    assert.equal(calls.length, 1);
  });
});
const page = (...blocks) => Response.json({ documents: [{ pages: [{ blocks: blocks.map((text, i) => ({ text, reading_order: blocks.length - i })) }] }] });
test("A sign is read as a document job, and only words on the sign are taught", async () => {
  let checks = 0;
  await withServer((path, body) => {
    if (path.endsWith("/job/parse")) {
      assert.equal(body.get("language"), "kn-IN");
      assert.equal(body.get("file").type, "image/jpeg");
      return Response.json({ job_id: "job-1", status: "pending" }, { status: 201 });
    }
    if (path.endsWith("/job-1/status")) return Response.json({ status: ++checks < 3 ? "running" : "completed" });
    if (path.endsWith("/job-1/results")) return page("ವಾಹನ ನಿಲ್ಲಿಸಬೇಡಿ", "<b>ಸೂಚನೆ</b>");
    assert.equal(JSON.parse(body.messages[1].content).text, "ಸೂಚನೆ\nವಾಹನ ನಿಲ್ಲಿಸಬೇಡಿ");
    return reply({ summary: { en: "No parking here.", te: "ఇక్కడ పార్కింగ్ లేదు." }, phrases: [line("ವಾಹನ ನಿಲ್ಲಿಸಬೇಡಿ!", "Do not park"), line("ಧನ್ಯವಾದ", "Invented")] });
  }, async (post, calls, status) => {
    const { value } = await post("snap/sign", { image, into: "te" });
    assert.equal(value.summary, "ఇక్కడ పార్కింగ్ లేదు.");
    assert.deepEqual(value.phrases.map(({ en }) => en), ["Do not park"]);
    assert.deepEqual(calls.filter(({ method }) => method === "GET").length, 4);
    // Status checks are free, so they do not count against the daily limit.
    assert.equal((await status()).usage.requests, 3);
  });
});
test("A sign without Kannada, or one that cannot be read, gives a useful message", async () => {
  for (const [state, text, message] of [["completed", "EXIT", /No Kannada/], ["failed", "", /could not read/]])
    await withServer((path) => path.endsWith("parse") ? Response.json({ job_id: "a" }) : path.endsWith("status") ? Response.json({ status: state }) : page(text), async (post) => {
      const { status, value } = await post("snap/sign", { image });
      assert.equal(status, 422);
      assert.match(value.error, message);
    });
});
test("A story told in any language becomes short lines", async () => {
  await withServer((path, body) => {
    if (path === "/v2/dictate") {
      assert.equal(body.get("language_code"), "auto");
      assert.deepEqual(JSON.parse(body.get("style")), { preset: "clean" });
      return Response.json({ transcript: "um I went to work", text: "I went to work." });
    }
    assert.equal(JSON.parse(body.messages[1].content).story, "I went to work.");
    return reply({ phrases: [{ kn: "ನಾನು ಕೆಲಸಕ್ಕೆ ಹೋದೆ", en: "I went to work" }] });
  }, async (post) => {
    const { value } = await post("snap/story", { audio: "A".repeat(400), mimeType: "audio/webm" });
    assert.equal(value.said, "I went to work.");
    assert.equal(value.phrases[0].te, undefined);
    assert.equal(value.phrases.length, 1);
  });
});
test("JSON that stops early is closed in the right order", () => {
  assert.deepEqual(JSON.parse(closeJson('{"a":[{"b":"]}"')), { a: [{ b: "]}" }] });
});
