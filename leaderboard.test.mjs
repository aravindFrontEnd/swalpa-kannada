import test from "node:test";
import assert from "node:assert/strict";
import { cleanProgress, fingerprint, newCode } from "./src/progress.ts";
import { readName, score } from "./src/score.ts";
import { createApp } from "./server/app.ts";

test("Stars and spoken words make the score, and it cannot be inflated without end", () => {
  assert.deepEqual(score(cleanProgress({ stars: ["0-Flower", "0-House"], spoken: { a1: 4, b2: 3 } })), { stars: 2, words: 7, total: 27 });
  assert.equal(score(cleanProgress({ stars: Array.from({ length: 200 }, (_, i) => "s" + i), spoken: { a: 1e9, b: -4, "bad key": 9 } })).total, 220);
  assert.equal(fingerprint("ನೀರು ಬೇಕು."), fingerprint("ನೀರು  ಬೇಕು"));
  assert.notEqual(fingerprint("ನೀರು ಬೇಕು"), fingerprint("ನೀರು ಬೇಡ"));
});
test("Names work in any script, and markup is refused", () => {
  for (const name of ["Asha", "ಅನು", "प्रिया 2", "தமிழ்"]) assert.equal(readName("  " + name + " "), name);
  for (const bad of ["", "a", "<b>hi</b>", "a@b.com", "x".repeat(21), 5, "\u202Eabc"]) assert.equal(readName(bad), undefined);
});
async function serve(t, manners, database) {
  const asked = [];
  const app = createApp({ key: "TEST", enabled: true, database, fetcher: async (url, { body }) => {
    asked.push(JSON.parse(body));
    return Response.json({ answers: { manners: { choice: manners } } });
  } });
  await new Promise((done) => app.listen(0, "127.0.0.1", done));
  t.after(() => app.close());
  return { asked, post: async (path, body) => {
    const response = await fetch(`http://127.0.0.1:${app.address().port}/api/leaderboard/${path}`, { method: "POST", headers: { "Content-Type": "application/json", "X-Swalpa-Client": "1" }, body: JSON.stringify(body) });
    return { status: response.status, ...(await response.json()) };
  } };
}
const code = "ABCD-EFGH-JKLM";
test("Prism reads a name before anyone else sees it", async (t) => {
  const names = [];
  const database = { rename: async (_, name) => !!names.push(name), board: async () => [] };
  const kind = await serve(t, "clean", database), rude = await serve(t, "abusive", database);
  assert.equal((await kind.post("join", { code, name: "Asha" })).status, 200);
  assert.equal(kind.asked[0].model, "sarvam-prism");
  assert.equal((await rude.post("join", { code, name: "Badword" })).status, 422);
  assert.equal((await kind.post("join", { code, name: "<x>" })).status, 400);
  assert.equal((await kind.post("join", { name: "Asha" })).status, 400);
  assert.equal((await kind.post("leave", { code })).status, 200);
  assert.deepEqual(names, ["Asha", null]);
  assert.equal(kind.asked.length, 1);
});
test("Without a database the leaderboard says so", async (t) => {
  assert.equal((await (await serve(t, "clean")).post("top", {})).status, 501);
});
test("Postgres ranks learners who joined and hides the rest", { skip: !process.env.TEST_DATABASE_URL }, async () => {
  const { openDatabase } = await import("./server/database.ts");
  const db = openDatabase(process.env.TEST_DATABASE_URL);
  try {
    const people = Array.from({ length: 23 }, newCode), quiet = newCode();
    for (const [i, one] of people.entries()) {
      await db.sync(one, cleanProgress({ spoken: { a: 1 + i } }), false);
      assert.equal(await db.rename(one, "Learner " + i), true);
    }
    await db.sync(quiet, cleanProgress({ spoken: { a: 40 } }), false);
    assert.equal(await db.rename(newCode(), "Nobody"), false);
    const top = await db.board(people[0]);
    assert.equal(top.length, 21);
    assert.deepEqual(top[0], { name: "Learner 22", score: 23, rank: 1, me: false });
    assert.deepEqual(top.at(-1), { name: "Learner 0", score: 1, rank: 23, me: true });
    await db.rename(people[22], null);
    assert.equal((await db.board())[0].name, "Learner 21");
    assert.doesNotMatch(JSON.stringify(top), new RegExp(people[0]));
    for (const one of people) await db.rename(one, null);
  } finally {
    await db.close();
  }
});
