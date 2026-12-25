// Only synthesized responses enter this browser-local cache. Microphone blobs
// and the text of conversations are never written here.
import { speechProfile, speechText, presetAudio } from "../lessonAudio.ts";
import type { VoiceLanguage } from "./contracts.ts";

type Speech = { source: "sarvam" | "local"; text: string; audioUrl: string };
type Entry = { id: string; audioUrl: string; created: number };
const maxEntries = 128;
const retention = 30 * 86400000;
const active = new Map<string, Promise<Speech>>();
let dbPromise: Promise<IDBDatabase> | undefined;

function database() {
  if (!dbPromise)
    dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open("swalpa-sarvam-voice", 1);
      req.onupgradeneeded = () =>
        req.result
          .createObjectStore("clips", { keyPath: "id" })
          .createIndex("created", "created");
      req.onsuccess = () => {
        req.result.onversionchange = () => {
          req.result.close();
          dbPromise = undefined;
        };
        resolve(req.result);
      };
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(Error("Voice cache blocked"));
    });
  return dbPromise;
}

async function cacheId(key: string) {
  if (typeof indexedDB === "undefined" || !globalThis.crypto?.subtle) return;
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(key),
  );
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

async function read(id: string) {
  const db = await database();
  return new Promise<string | undefined>((resolve, reject) => {
    const req = db.transaction("clips").objectStore("clips").get(id);
    req.onsuccess = () => {
      const entry = req.result as Entry | undefined;
      resolve(
        entry && entry.created > Date.now() - retention
          ? entry.audioUrl
          : undefined,
      );
    };
    req.onerror = () => reject(req.error);
  });
}

async function write(id: string, audioUrl: string) {
  const db = await database();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("clips", "readwrite");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    const clips = tx.objectStore("clips");
    clips.put({ id, audioUrl, created: Date.now() } satisfies Entry);
    // Walk keys only, keeping the most recent audio without loading every blob.
    let kept = 0;
    const cursor = clips.index("created").openKeyCursor(null, "prev");
    cursor.onsuccess = () => {
      const c = cursor.result;
      if (!c) return;
      if (++kept > maxEntries || Number(c.key) <= Date.now() - retention)
        clips.delete(c.primaryKey);
      c.continue();
    };
  });
}

function isAudio(url: string) {
  const prefix = "data:audio/wav;base64,";
  if (!url?.startsWith(prefix)) return false;
  try {
    const bytes = atob(url.slice(prefix.length));
    return (
      bytes.length > 44 &&
      bytes.startsWith("RIFF") &&
      bytes.slice(8, 12) === "WAVE"
    );
  } catch {
    return false;
  }
}

export function resolveSpeech(
  input: string,
  language: VoiceLanguage,
  load: (text: string, lang: VoiceLanguage) => Promise<{ audioUrl: string }>,
  speaker?:string,
): Promise<Speech> {
  const text = speechText(input);
  if (!text) return Promise.reject(Error("Nothing to read."));
  const clip = !speaker && language === "kn" ? presetAudio(text) : undefined;
  if (clip) return Promise.resolve({ text, source: "local", audioUrl: clip });
  const key = JSON.stringify([speaker ? ["bulbul:v3",speaker]:speechProfile, language, text]);
  const pending = active.get(key);
  if (pending) return pending;
  const task = (async (): Promise<Speech> => {
    const id = await cacheId(key).catch(() => undefined);
    const saved = id && (await read(id).catch(() => undefined));
    if (saved && isAudio(saved))
      return { text, source: "local", audioUrl: saved };
    const { audioUrl } = await load(text, language);
    if (!isAudio(audioUrl)) throw Error("No valid Sarvam audio was returned.");
    // A storage failure must not prevent the user from hearing a paid response.
    if (id) await write(id, audioUrl).catch(() => {});
    return { text, source: "sarvam", audioUrl };
  })().finally(() => active.delete(key));
  active.set(key, task);
  return task;
}
