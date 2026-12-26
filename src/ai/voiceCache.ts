import { kannadaSpeech } from "../kannadaSpeech.ts";
// Only synthesized responses enter this browser-local cache. Microphone blobs
// and the text of conversations are never written here.
import { speechProfile, speechText, presetAudio } from "../lessonAudio.ts";
import type { Tongue } from "../languages.ts";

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
  const mp3 = "data:audio/mpeg;base64,";
  if (url?.startsWith(mp3)) {
    const start = url.slice(mp3.length, mp3.length + 4);
    // Either an ID3 tag, or the 11 set bits that begin an MP3 frame.
    return (
      url.length > 200 && (start.startsWith("SUQz") || /^\/[\/+]/.test(start))
    );
  }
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

const speechKey = (text: string, language: Tongue, speaker?: string) =>
  JSON.stringify([
    speaker ? ["bulbul:v3", speaker] : speechProfile,
    language,
    language === "kn" ? kannadaSpeech(text) : text,
  ]);

export function resolveSpeech(
  input: string,
  language: Tongue,
  load: (text: string, lang: Tongue) => Promise<{ audioUrl: string }>,
  speaker?: string,
): Promise<Speech> {
  const text = speechText(input);
  if (!text) return Promise.reject(Error("Nothing to read."));
  const clip = !speaker && language === "kn" ? presetAudio(text) : undefined;
  if (clip) return Promise.resolve({ text, source: "local", audioUrl: clip });
  const key = speechKey(text, language, speaker);
  const pending = active.get(key);
  if (pending) return pending;
  const task = (async (): Promise<Speech> => {
    const { id, saved } = await lookup(key);
    if (saved) return { text, source: "local", audioUrl: saved };
    return keep(id, text, (await load(text, language)).audioUrl);
  })().finally(() => active.delete(key));
  active.set(key, task);
  return task;
}

async function lookup(key: string) {
  const id = await cacheId(key).catch(() => undefined);
  const saved = id && (await read(id).catch(() => undefined));
  return { id, saved: saved && isAudio(saved) ? saved : undefined };
}
async function keep(id: string | undefined, text: string, audioUrl: string) {
  if (!isAudio(audioUrl)) throw Error("No valid Sarvam audio was returned.");
  // A storage failure must not prevent the user from hearing a paid response.
  if (id) await write(id, audioUrl).catch(() => {});
  return { text, source: "sarvam", audioUrl } satisfies Speech;
}

const mp3 = "audio/mpeg";
const canStream = () =>
  typeof MediaSource !== "undefined" && MediaSource.isTypeSupported(mp3);

/** Turn an MP3 that is still arriving into something an audio player can start on. */
async function arriving(response: Response) {
  const reader = response.body!.getReader();
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let next = 0,
    done = false,
    buffer: SourceBuffer | undefined;
  const source = new MediaSource();
  const audioUrl = URL.createObjectURL(source);
  function feed() {
    if (!buffer || buffer.updating || source.readyState !== "open") return;
    try {
      if (next < parts.length) buffer.appendBuffer(parts[next++]);
      else if (done) source.endOfStream();
    } catch {
      /* The player was closed. The clip is still collected for next time. */
    }
  }
  source.addEventListener(
    "sourceopen",
    () => {
      URL.revokeObjectURL(audioUrl);
      buffer = source.addSourceBuffer(mp3);
      buffer.addEventListener("updateend", feed);
      feed();
    },
    { once: true },
  );
  async function pull() {
    const part = await reader.read();
    if (part.value) parts.push(part.value);
    done = part.done;
    feed();
  }
  // Wait for some sound, so an early failure is reported like any other.
  while (!done && !parts.length) await pull();
  const whole = (async () => {
    try {
      while (!done) await pull();
    } catch {
      // Let the player finish what did arrive.
      done = true;
      feed();
      throw Error("The voice was cut off.");
    }
    const file = new FileReader();
    return new Promise<string>((resolve, reject) => {
      file.onload = () => resolve(file.result as string);
      file.onerror = () => reject(file.error);
      file.readAsDataURL(new Blob(parts, { type: mp3 }));
    });
  })();
  return { audioUrl, whole };
}

export type Opened = {
  audioUrl: string;
  /** The complete clip, when audioUrl started playing before it had arrived. */
  whole?: Promise<string>;
};
/** Like resolveSpeech, but a new line can start playing before it is complete. */
export async function openSpeech(
  input: string,
  language: Tongue,
  load: (text: string, lang: Tongue) => Promise<{ audioUrl: string }>,
  stream: (text: string, lang: Tongue) => Promise<Response | undefined>,
  speaker?: string,
): Promise<Opened> {
  const text = speechText(input);
  const key = speechKey(text, language, speaker);
  if (
    !canStream() ||
    active.has(key) ||
    (!speaker && language === "kn" && presetAudio(text))
  )
    return resolveSpeech(input, language, load, speaker);
  let finish!: (speech: Speech) => void, fail!: (error: unknown) => void;
  const task = new Promise<Speech>((resolve, reject) => {
    finish = resolve;
    fail = reject;
  });
  active.set(key, task);
  const over = () => void active.delete(key);
  task.then(over, over);
  try {
    const { id, saved } = await lookup(key);
    if (saved) {
      finish({ text, source: "local", audioUrl: saved });
      return { audioUrl: saved };
    }
    const response = await stream(text, language);
    if (response?.headers.get("Content-Type")?.startsWith(mp3)) {
      const { audioUrl, whole } = await arriving(response);
      whole.then((url) => keep(id, text, url)).then(finish, fail);
      return { audioUrl, whole };
    }
    // Already saved on the server, or streaming is not available there.
    const { audioUrl } = response
      ? await response.json()
      : await load(text, language);
    const speech = await keep(id, text, audioUrl);
    finish(speech);
    return speech;
  } catch (error) {
    fail(error);
    throw error;
  }
}
