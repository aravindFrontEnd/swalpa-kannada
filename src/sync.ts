import { useEffect, useSyncExternalStore } from "react";
import { bookKey, phraseKey, policyKey, spokenKey } from "./learning";
import { progressKey } from "./worlds";
import { cleanProgress, mergeProgress, newCode, readCode, type Progress } from "./progress";

const codeKey = "swalpa-progress-code";
const keys = { stars: progressKey, book: bookKey, rewards: policyKey, phrases: phraseKey, spoken: spokenKey };
/** Off means this server has no database, so progress stays in the browser. */
type State = "waiting" | "saving" | "saved" | "failed" | "off";
let state: State = "waiting";
let timer = 0;
let running: Promise<void> | undefined;
const listeners = new Set<() => void>();
function show(next: State) {
  state = next;
  for (const listener of listeners) listener();
}
export function local(): Progress {
  const read = (key: string) => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "null");
    } catch {
      return null;
    }
  };
  return cleanProgress(Object.fromEntries(Object.entries(keys).map(([name, key]) => [name, read(key)])));
}
function keep(progress: Progress) {
  let changed = false;
  for (const [name, key] of Object.entries(keys)) {
    const next = JSON.stringify(progress[name as keyof Progress]);
    if (next === localStorage.getItem(key)) continue;
    localStorage.setItem(key, next);
    changed = true;
  }
  if (changed) window.dispatchEvent(new Event("swalpa-synced"));
}
const empty = (progress: Progress) => Object.values(progress).every((part) => !Object.keys(part).length);

async function send(code: string, join: boolean) {
  const response = await fetch("/api/progress/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Swalpa-Client": "1" },
    body: JSON.stringify({ code, join, progress: local() }),
    signal: AbortSignal.timeout(20_000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.progress)
    throw Object.assign(new Error(result?.error || "Could not save your progress."), { status: response.status });
  // Something may have been learned while this was on its way.
  keep(mergeProgress(cleanProgress(result.progress), local()));
}
/** Saves this browser's progress, and brings in anything new from other devices. */
function sync() {
  if (state === "off") return;
  clearTimeout(timer);
  // One at a time. Anything learned meanwhile goes in the next one.
  if (running) return later();
  let code = readCode(localStorage.getItem(codeKey));
  if (!code) {
    if (empty(local())) return;
    localStorage.setItem(codeKey, (code = newCode()));
  }
  show("saving");
  running = send(code, false)
    .then(() => show("saved"))
    .catch((error) => show(error.status === 501 ? "off" : "failed"))
    .finally(() => (running = undefined));
}
function later() {
  clearTimeout(timer);
  timer = window.setTimeout(sync, 2000);
}
export function startSync() {
  addEventListener("swalpa-progress", later);
  addEventListener("online", sync);
  addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") sync();
  });
  sync();
}
/** Saves everything now, for the leaderboard. Gives this learner's code. */
export async function saveNow() {
  await running;
  const code = readCode(localStorage.getItem(codeKey)) ?? newCode();
  await send(code, false);
  localStorage.setItem(codeKey, code);
  show("saved");
  return code;
}
/** Continue with the progress saved under another device's code. */
export async function continueFrom(typed: string) {
  const code = readCode(typed);
  if (!code) throw Error("That code does not look right. It has 12 letters and numbers.");
  await running;
  await send(code, true);
  localStorage.setItem(codeKey, code);
  show("saved");
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export function useSync() {
  const now = useSyncExternalStore(subscribe, () => state);
  return { state: now, code: readCode(localStorage.getItem(codeKey)) };
}
/** Runs when progress from another device arrives. */
export function useSynced(refresh: () => void) {
  useEffect(() => {
    addEventListener("swalpa-synced", refresh);
    return () => removeEventListener("swalpa-synced", refresh);
  }, []);
}
