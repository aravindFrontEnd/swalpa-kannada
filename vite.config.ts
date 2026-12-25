import { defineConfig } from "vite";
import { parseEnv } from "node:util";
import { existsSync, readFileSync } from "node:fs";
// Publish only the model and speaker, never the API key.
const settings = existsSync("server/.env") ? parseEnv(readFileSync("server/.env", "utf8")) : {};
const profile = JSON.stringify([
  (process.env.SARVAM_TTS_MODEL ?? settings.SARVAM_TTS_MODEL) || "bulbul:v3",
  (process.env.SARVAM_TTS_VOICE ?? settings.SARVAM_TTS_VOICE) || "shubh",
]);
const proxy = { "/api": { target: "http://127.0.0.1:8787" } };
// Include a fallback independent of the static /letters and /topics routes.
export default defineConfig({
  define: { __SWALPA_SPEECH_PROFILE__: JSON.stringify(profile) },
  server: {
    proxy,
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem}",
        "**/.git/**",
        "**/server/data/**",
      ],
    },
  },
  preview: { proxy },
  plugins: [
    {
      name: "swalpa-illustrations",
      resolveId(id) {
        if (id === "virtual:illustrations") return "\0" + id;
      },
      load(id) {
        if (id !== "\0virtual:illustrations") return;
        const files = JSON.parse(readFileSync("lesson-assets.json", "utf8"));
        const images = Object.fromEntries(
          files.map(({ file }: { file: string }) => {
            if (!/^\/(gallery|topics|letters)\/\d+\.webp$/.test(file))
              throw Error("Invalid lesson asset");
            return [
              file,
              "data:image/webp;base64," +
                readFileSync("public" + file).toString("base64"),
            ];
          }),
        );
        return "export default " + JSON.stringify(images);
      },
    },
  ],
});
