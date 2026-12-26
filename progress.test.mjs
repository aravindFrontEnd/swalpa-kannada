import test from "node:test";
import assert from "node:assert/strict";
import { cleanProgress, mergeProgress, newCode, readCode } from "./src/progress.ts";
import { createApp } from "./server/app.ts";

const word = (last, more = {}) => ({ right: 1, wrong: 0, due: last + 1, last, interval: 1, skills: { recall: 1 }, retained: false, ...more });
const make = (parts) => cleanProgress(parts);

test("Codes are easy to type and never guessed from a bad one", () => {
  const code = newCode();
  assert.match(code, /^[2-9A-HJ-NP-Z]{4}(-[2-9A-HJ-NP-Z]{4}){2}$/);
  assert.equal(readCode(code.toLowerCase().replaceAll("-", " ")), code);
  for (const bad of ["", "ABCD", "ABCD-EFGH-JKL0", 5, null, "A".repeat(50)]) assert.equal(readCode(bad), undefined);
});
test("Joining two devices keeps everything learned on both", () => {
  const phone = make({ stars: ["0-Flower"], book: { a: word(5), b: word(9) }, rewards: { recall: { trials: 2, hits: 1 } }, phrases: [["ಅ", "a", "one"]], spoken: { a1: 4, b2: 1 } });
  const laptop = make({ stars: ["1-Clock"], book: { a: word(8, { right: 4 }), c: word(1) }, rewards: { recall: { trials: 5, hits: 3 } }, phrases: [["ಆ", "aa", "two"]], spoken: { a1: 2, c3: 5 } });
  for (const both of [mergeProgress(phone, laptop), mergeProgress(laptop, phone)]) {
    assert.deepEqual(both.stars.toSorted(), ["0-Flower", "1-Clock"]);
    assert.deepEqual(Object.keys(both.book).toSorted(), ["a", "b", "c"]);
    assert.equal(both.book.a.right, 4);
    assert.equal(both.rewards.recall.trials, 5);
    assert.equal(both.phrases.length, 2);
    assert.deepEqual(both.spoken, { a1: 4, b2: 1, c3: 5 });
    assert.deepEqual(mergeProgress(both, both), both);
  }
});
test("Damaged or hostile progress is cleaned", () => {
  for (const bad of [null, 1, "x", [], { stars: 4, book: [], rewards: null, phrases: {} }])
    assert.deepEqual(make(bad), { stars: [], book: {}, rewards: {}, phrases: [], spoken: {} });
  const odd = make(JSON.parse('{"stars":["ok",3,"ok"],"book":{"__proto__":{"right":1},"a":{"right":-1,"last":"x","skills":{"hack":1}},"b":7},"rewards":{"hack":{"trials":1}},"phrases":[["a"],["a","b","c"],["\\u0000","b","c"]]}'));
  assert.deepEqual(odd.stars, ["ok"]);
  assert.deepEqual(Object.keys(odd.book), ["a"]);
  assert.deepEqual(odd.book.a, { right: 0, wrong: 0, due: 0, last: 0, interval: 0, skills: {}, retained: false });
  assert.deepEqual([odd.rewards, odd.phrases.length], [{}, 1]);
});
async function serve(t, config) {
  const app = createApp({ key: "TEST", enabled: true, ...config });
  await new Promise((done) => app.listen(0, "127.0.0.1", done));
  t.after(() => app.close());
  return async (path, body) => {
    const response = await fetch(`http://127.0.0.1:${app.address().port}/api/${path}`, {
      method: "POST", headers: { "Content-Type": "application/json", "X-Swalpa-Client": "1" }, body: JSON.stringify(body),
    });
    return { status: response.status, ...(await response.json()) };
  };
}
const code = "ABCD-EFGH-JKLM";
test("Without a database the server says so and progress stays in the browser", async (t) => {
  const post = await serve(t, {});
  assert.equal((await post("progress/sync", { code, progress: {} })).status, 501);
});
test("The server checks codes and hides database errors", async (t) => {
  const post = await serve(t, { database: { reserve: async () => true, sync: async (_, progress, join) => { if (progress.stars[0] === "fail") throw Error("password=secret"); return join ? undefined : progress; } } });
  assert.equal((await post("progress/sync", { code: "nope", progress: {} })).status, 400);
  assert.equal((await post("progress/sync", { code, join: true, progress: {} })).status, 404);
  assert.deepEqual((await post("progress/sync", { code, progress: { stars: ["1-Clock"] } })).progress.stars, ["1-Clock"]);
  const failed = await post("progress/sync", { code, progress: { stars: ["fail"] } });
  assert.equal(failed.status, 503);
  assert.doesNotMatch(failed.error, /secret/);
});
test("A sleeping or broken database never delays a chat request", async (t) => {
  for (const reserve of [() => new Promise(() => {}), async () => { throw Error("down"); }]) {
    let calls = 0;
    const post = await serve(t, { dailyLimit: 5, fetcher: async () => { calls++; throw Error("offline"); }, database: { reserve } });
    const reply = await Promise.race([post("speech/synthesize", { text: "ನಮಸ್ಕಾರ" }), new Promise((done) => setTimeout(done, 1500, "waited"))]);
    assert.notEqual(reply, "waited");
    assert.equal(calls, 1);
  }
});
test("Once the shared daily limit is used up, requests stop before they reach Sarvam", async (t) => {
  let calls = 0;
  const post = await serve(t, { dailyLimit: 5, fetcher: async () => { calls++; throw Error("offline"); }, database: { reserve: async () => false } });
  // The first request finds out, and later ones are refused.
  await post("speech/synthesize", { text: "ನಮಸ್ಕಾರ" });
  const refused = await post("speech/synthesize", { text: "ನಮಸ್ಕಾರ" });
  assert.deepEqual([refused.status, calls], [429, 1]);
});
// Runs when TEST_DATABASE_URL points at an empty Postgres database.
test("Postgres keeps progress and counts requests once each", { skip: !process.env.TEST_DATABASE_URL }, async () => {
  const { openDatabase } = await import("./server/database.ts");
  const one = openDatabase(process.env.TEST_DATABASE_URL), two = openDatabase(process.env.TEST_DATABASE_URL);
  try {
    const mine = newCode();
    assert.equal(await one.sync(mine, make({ stars: ["0-Flower"] }), true), undefined);
    const stars = Array.from({ length: 12 }, (_, i) => "s" + i);
    await Promise.all(stars.map((star, i) => (i % 2 ? one : two).sync(mine, make({ stars: [star] }), false)));
    assert.deepEqual((await two.sync(mine, make({}), true)).stars.toSorted(), stars.toSorted());
    const allowed = await Promise.all(Array.from({ length: 20 }, (_, i) => (i % 2 ? one : two).reserve(7)));
    assert.equal(allowed.filter(Boolean).length, 7);
  } finally {
    await one.close();
    await two.close();
  }
});
