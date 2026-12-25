import recordings from "./recordings.json" with { type: "json" };
import profile from "./recording-profile.json" with { type: "json" };

declare const __SWALPA_SPEECH_PROFILE__: string;
export const speechProfile =
  typeof __SWALPA_SPEECH_PROFILE__ === "undefined"
    ? JSON.stringify([profile.model, profile.voice])
    : __SWALPA_SPEECH_PROFILE__;

export function speechText(text: string) {
  return text.normalize().trim().replace(/\s+/gu, " ");
}

export function presetAudio(word: string) {
  if (speechProfile !== JSON.stringify([profile.model, profile.voice]))
    return undefined;
  const saved = (recordings as Record<string, string>)[speechText(word)];
  return typeof saved === "string" &&
    /^\/lesson-voice\/[a-f0-9]+\.wav$/.test(saved)
    ? saved
    : undefined;
}
