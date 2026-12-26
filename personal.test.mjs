import test from "node:test";
import assert from "node:assert/strict";
import { speakAsMe } from "./server/personal.ts";

const wav = Buffer.alloc(44 + 12 * 32_000);
wav.write("RIFF", 0); wav.write("WAVEfmt ", 8); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(16000, 24); wav.writeUInt16LE(16, 34);
const input = { sample: wav.toString("base64"), text: "ನೀರು ಬೇಕು", consent: true };
test("My voice sends the recording with one line and never saves a voice", async () => {
  const sent = [];
  const { audioUrl } = await speakAsMe(input, async (path, form) => { sent.push([path, form]); return { audio_b64: Buffer.from("ID3-sound").toString("base64") }; });
  assert.match(audioUrl, /^data:audio\/mpeg/);
  assert.deepEqual(sent.map(([path]) => path), ["/voices/clone"]);
  assert.equal(sent[0][1].get("ref_audio").size, wav.length);
  assert.equal(sent[0][1].has("voice_id"), false);
});
test("My voice needs consent, Kannada and a proper recording before Sarvam is called", async () => {
  const never = () => assert.fail("Sarvam was called");
  for (const bad of [{ consent: undefined }, { text: "water" }, { sample: "AAAA" }, { sample: undefined }])
    await assert.rejects(speakAsMe({ ...input, ...bad }, never), { status: 400 });
  await assert.rejects(speakAsMe(input, async () => ({ audio_b64: "bm90IGF1ZGlv" })), { status: 502 });
});
