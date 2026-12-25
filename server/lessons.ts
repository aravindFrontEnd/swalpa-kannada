import examples from "../src/presets.json" with { type: "json" };
import { DatabaseSync } from "node:sqlite";
import { vocabulary, extraLetters } from "../src/learning.ts";

export function lessonStore(path: string) {
  const db = new DatabaseSync(path, { timeout: 5000 });
  db.exec(
    "CREATE TABLE IF NOT EXISTS lessons (word TEXT PRIMARY KEY, card TEXT NOT NULL); CREATE TABLE IF NOT EXISTS speech (id TEXT PRIMARY KEY, audio TEXT NOT NULL)",
  );
  const save = db.prepare("INSERT OR REPLACE INTO lessons VALUES (?,?)");
  const cards = new Map(
    [...extraLetters, ...vocabulary].map((row) => [row[0], row]),
  );
  db.exec(
    "CREATE TABLE IF NOT EXISTS examples (word TEXT PRIMARY KEY, sentence TEXT NOT NULL)",
  );
  const sentences = new Set(Object.values(examples).map(row => row[0]));
  const saveExample = db.prepare(
    "INSERT OR REPLACE INTO examples VALUES (?,?)",
  );
  db.exec("BEGIN");
  for (const [word, row] of Object.entries(examples))
    saveExample.run(word, JSON.stringify(row));
  for (const [key, row] of cards) save.run(key, JSON.stringify(row));
  db.exec("COMMIT");
  const get = db.prepare("SELECT audio FROM speech WHERE id=?");
  const put = db.prepare("INSERT OR REPLACE INTO speech VALUES (?,?)");
  return {
    get(key: string) {
      return get.get(key)?.audio as string | undefined;
    },
    put(key: string, value: string, audio: string) {
      if (cards.has(value) || sentences.has(value)) put.run(key, audio);
    },
    close() {
      db.close();
    },
  };
}
