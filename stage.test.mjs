import test from "node:test";
import assert from "node:assert/strict";
import { loudness, mouthLevel } from "./src/arcade/voiceShape.ts";

test("Mouth shape follows loud and quiet parts of a clip", () => {
  const rate = 22050;
  const samples = Float32Array.from({ length: rate }, (_, i) =>
    i > rate / 2 ? Math.sin(i / 8) * 0.4 : 0,
  );
  const shape = loudness(samples, rate);
  assert.equal(shape.length, 50);
  assert.ok(shape.slice(0, 24).every((v) => v === 0));
  assert.ok(shape.slice(27).every((v) => v > 0.9 && v <= 1));
});
test("Silence and stopped clips keep the mouth closed", () => {
  assert.ok(loudness(new Float32Array(4000), 22050).every((v) => v === 0));
  assert.equal(loudness(new Float32Array(0), 22050).length, 0);
  assert.equal(mouthLevel(undefined), 0);
  const clip = { paused: true, ended: false, currentTime: 0.1 };
  const shape = new Float32Array(50).fill(1);
  assert.equal(mouthLevel({ clip, shape }), 0);
  assert.equal(mouthLevel({ clip: { ...clip, paused: false }, shape }), 1);
  assert.equal(mouthLevel({ clip: { ...clip, paused: false, currentTime: 9 }, shape }), 0);
});
