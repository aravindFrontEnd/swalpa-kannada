import { kannadaSpeech } from "../src/kannadaSpeech.ts";
import { ApiError, text } from "./schemas.ts";

/**
 * Speaks one Kannada line in the learner's own voice. Their recording comes from
 * the browser with each request, so no voice is saved here or in the Sarvam workspace.
 */
export async function speakAsMe(
  input: Record<string, unknown>,
  send: (path: string, body: FormData) => Promise<any>,
) {
  if (input.consent !== true)
    throw new ApiError(400, "Confirm that this is your own voice.");
  const value = text(input.text, 500);
  if (!/[ಅ-೯]/u.test(value))
    throw new ApiError(400, "Choose a Kannada translation.");
  const wav = Buffer.from(text(input.sample, 660_000), "base64");
  // 10 to 15 seconds of 16 kHz mono sound.
  if (
    wav.length < 320_044 ||
    wav.length > 480_044 ||
    wav.toString("ascii", 0, 4) !== "RIFF" ||
    wav.toString("ascii", 8, 12) !== "WAVE" ||
    wav.readUInt32LE(24) !== 16000 ||
    wav.readUInt16LE(22) !== 1 ||
    wav.readUInt16LE(34) !== 16
  )
    throw new ApiError(400, "Record a clear 12-second sample.");
  const form = new FormData();
  form.set("ref_audio", new Blob([wav], { type: "audio/wav" }), "sample.wav");
  form.set("text", kannadaSpeech(value));
  form.set("language_code", "kn-IN");
  form.set("output_audio_codec", "mp3");
  const { audio_b64: audio } = await send("/voices/clone", form);
  const start = typeof audio === "string" ? Buffer.from(audio.slice(0, 8), "base64") : Buffer.alloc(0);
  const mp3 = start.toString("ascii", 0, 3) === "ID3" || (start[0] === 0xff && (start[1] & 0xe0) === 0xe0);
  if (!mp3 || audio.length > 4_000_000)
    throw new ApiError(502, "No playable Kannada audio was returned.");
  return { audioUrl: "data:audio/mpeg;base64," + audio };
}
