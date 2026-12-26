import { DatabaseSync } from "node:sqlite";
import { vocabulary } from "../src/learning.ts";

/** Kannada audio for warm-up words, kept across restarts. Never chat lines. */
export function lessonStore(path: string) {
  const db = new DatabaseSync(path, { timeout: 5000 });
  db.exec(
    "CREATE TABLE IF NOT EXISTS speech (id TEXT PRIMARY KEY, audio TEXT NOT NULL)",
  );
  const words = new Set(vocabulary.map((row) => row[0]));
  const get = db.prepare("SELECT audio FROM speech WHERE id=?");
  const put = db.prepare("INSERT OR REPLACE INTO speech VALUES (?,?)");
  return {
    get(key: string) {
      return get.get(key)?.audio as string | undefined;
    },
    put(key: string, value: string, audio: string) {
      if (words.has(value)) put.run(key, audio);
    },
    close() {
      db.close();
    },
  };
}
