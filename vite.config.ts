import { defineConfig, type ProxyOptions } from "vite";
import { parseEnv } from "node:util";
import { existsSync, readFileSync } from "node:fs";
// Publish only the model and speaker, never the API key.
const settings = existsSync("server/.env")
  ? parseEnv(readFileSync("server/.env", "utf8"))
  : {};
const profile = JSON.stringify([
  (process.env.SARVAM_TTS_MODEL ?? settings.SARVAM_TTS_MODEL) || "bulbul:v3",
  (process.env.SARVAM_TTS_VOICE ?? settings.SARVAM_TTS_VOICE) || "shubh",
]);
// The side-by-side preview shares V3's backend. Standalone dev:voice uses its own.
const apiPort =
  Number(process.env.SWALPA_API_PORT) ||
  (process.env.npm_lifecycle_event === "dev" ? 8793 : 8787);
const proxy: Record<string, ProxyOptions> = {
  "/api": {
    target: `http://127.0.0.1:${apiPort}`,
    // A streamed answer that breaks off must break off in the browser too.
    configure: (server) =>
      server.on("proxyRes", (answer, _request, response) =>
        answer.on("close", () => {
          if (!answer.complete) response.destroy();
        }),
      ),
  },
};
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
});
