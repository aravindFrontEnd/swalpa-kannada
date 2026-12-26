import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
test("every lesson clip has a small copy to ship", () => {
  const clips = Object.values(JSON.parse(readFileSync("src/recordings.json", "utf8")));
  assert.ok(clips.length > 100);
  for (const clip of [...clips, "/neha-welcome.mp3", "/ishita-welcome.mp3", "/ratan-welcome.mp3", "/kavya-welcome.mp3", "/aditya-welcome.mp3"]) {
    assert.match(clip, /\.mp3$/);
    assert.ok(existsSync("public" + clip), clip + " is missing. Run node compress-media.mjs");
  }
});
