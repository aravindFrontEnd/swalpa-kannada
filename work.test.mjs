import test from "node:test";
import assert from "node:assert/strict";
import { timeline } from "./src/arcade/work.ts";
import { createApp } from "./server/app.ts";

test("The timeline groups products, and requests side by side count once", () => {
  const { rows, seconds } = timeline([
    { product: "prism", at: 1000, ms: 400 },
    { product: "prism", at: 1200, ms: 400 },
    { product: "saaras", at: 0, ms: 500 },
    { product: "bulbul", at: 1500, ms: 500 },
  ]);
  assert.equal(seconds, 2);
  assert.deepEqual(rows.map(({ product, requests, seconds }) => [product, requests, seconds]), [["saaras", 1, 0.5], ["prism", 2, 0.6], ["bulbul", 1, 0.5]]);
  assert.deepEqual(rows[0].bars, [{ left: 0, width: 25 }]);
});
test("Timings come back only when asked, and never mix between learners", async (t) => {
  const app = createApp({ key: "TEST", enabled: true, fetcher: async () => {
    await new Promise((done) => setTimeout(done, 30));
    return Response.json({ transcript: "hello", language_code: "en-IN" });
  } });
  await new Promise((done) => app.listen(0, "127.0.0.1", done));
  t.after(() => app.close());
  const hear = async (trace) => (await fetch(`http://127.0.0.1:${app.address().port}/api/speech/transcribe`, {
    method: "POST", headers: { "Content-Type": "application/json", "X-Swalpa-Client": "1" }, body: JSON.stringify({ audio: "A".repeat(400), mimeType: "audio/webm", trace }),
  })).json();
  const [one, two, plain] = await Promise.all([hear(true), hear(true), hear()]);
  for (const { steps } of [one, two]) {
    assert.deepEqual(steps.map(({ product }) => product), ["saaras"]);
    assert.ok(steps[0].ms >= 25 && steps[0].ms < 2000);
  }
  assert.equal("steps" in plain, false);
});
