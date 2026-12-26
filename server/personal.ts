import { passages } from "../src/voicePassages.ts";
import { kannadaSpeech } from "../src/kannadaSpeech.ts";
import { randomUUID } from "node:crypto";
import { ApiError, text } from "./schemas.ts";
export type VoiceLinks = {
  add: (token: string, id: string) => void;
  lookup: (token: string) => string | undefined;
  remove: (token: string) => void;
};
const idPattern = /^svc-[a-f0-9-]{36}$/i;
export function personalRoutes(
  links: VoiceLinks,
  send: (path: string, body: FormData) => Promise<any>,
) {
  const pending = new Map<string, Promise<{ audioUrl: string }>>();
  return async (path: string, input: Record<string, unknown>) => {
    if (path === "/api/personal/create") {
      if (input.consent !== true)
        throw new ApiError(400, "Confirm permission to save your own voice.");
      if (typeof input.language !== "string" || !Object.hasOwn(passages, input.language))
        throw new ApiError(400, "Choose your recording language.");
      const wav = Buffer.from(text(input.audio, 660000), "base64");
      if (
        wav.length < 320044 ||
        wav.length > 480044 ||
        wav.toString("ascii", 0, 4) !== "RIFF" ||
        wav.toString("ascii", 8, 12) !== "WAVE" ||
        wav.readUInt32LE(24) !== 16000 ||
        wav.readUInt16LE(22) !== 1 ||
        wav.readUInt16LE(34) !== 16
      )
        throw new ApiError(400, "Record a clear 12-second sample.");
      const token = randomUUID();
      const form = new FormData();
      form.set("language", String(input.language));
      form.set("name", "Swalpa-" + token.slice(0, 8));
      form.set("file", new Blob([wav], { type: "audio/wav" }), "sample.wav");
      const result = await send("/voices/create", form);
      const id = result.data?.voice_id;
      if (typeof id !== "string" || !idPattern.test(id))
        throw new ApiError(
          502,
          "No voice ID returned. Check Sarvam My voices before retrying.",
        );
      links.add(token, id);
      return { token, name: form.get("name") };
    }
    const token = text(input.token, 36);
    if (!/^[a-f0-9-]{36}$/.test(token))
      throw new ApiError(400, "Invalid voice link.");
    if (path === "/api/personal/unlink") {
      links.remove(token);
      return { ok: true };
    }
    const id = links.lookup(token);
    if (!id || path !== "/api/personal/speak")
      throw new ApiError(
        404,
        "This voice is no longer linked. Open your profile.",
      );
    const value = text(input.text, 500);
    if (!/[ಅ-೯]/u.test(value))
      throw new ApiError(400, "Choose a Kannada translation.");
    const key = JSON.stringify([token, value]);
    const already = pending.get(key);
    if (already) return already;
    const form = new FormData();
    form.set("voice_id", id);
    form.set("text", kannadaSpeech(value));
    form.set("language_code", "kn-IN");
    form.set("output_audio_codec", "wav");
    const job = send("/voices/clone", form)
      .then((result) => {
        const b64 = result.audio_b64;
        if (
          typeof b64 !== "string" ||
          b64.length > 4000000 ||
          b64.length < 64 ||
          !b64.startsWith("UklGR") ||
          Buffer.from(b64.slice(0, 20), "base64").toString("ascii", 8, 12) !==
            "WAVE"
        )
          throw new ApiError(502, "No playable Kannada audio was returned.");
        return { audioUrl: "data:audio/wav;base64," + b64 };
      })
      .finally(() => pending.delete(key));
    pending.set(key, job);
    return job;
  };
}
