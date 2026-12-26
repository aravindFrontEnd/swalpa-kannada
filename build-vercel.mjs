// Packs dist and the server the way Vercel expects them.
// See https://vercel.com/docs/build-output-api
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { build } from "vite";
const out = ".vercel/output", api = out + "/functions/api.func";
rmSync(out, { recursive: true, force: true });
mkdirSync(api, { recursive: true });
cpSync("dist", out + "/static", { recursive: true });
await build({
  configFile: false,
  publicDir: false,
  logLevel: "warn",
  ssr: { noExternal: true },
  build: {
    ssr: "server/vercel.ts",
    target: "node24",
    outDir: api,
    emptyOutDir: false,
    rollupOptions: { external: ["pg-native", "cloudflare:sockets"], output: { entryFileNames: "index.mjs", codeSplitting: false } },
  },
});
const write = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2));
write(api + "/.vc-config.json", {
  runtime: "nodejs24.x",
  handler: "index.mjs",
  launcherType: "Nodejs",
  shouldAddHelpers: false,
  supportsResponseStreaming: true,
  maxDuration: 90,
  regions: ["sin1"],
});
write(out + "/config.json", {
  version: 3,
  routes: [
    { src: "/assets/(.*)", headers: { "Cache-Control": "public, max-age=31536000, immutable" }, continue: true },
    { src: "/api/(.*)", dest: "/api" },
    { handle: "filesystem" },
  ],
});
console.log("Ready for Vercel");
