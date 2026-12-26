/* global CORE, MEDIA, VERSION — filled in by offline.mjs */
// The app shell is saved at install. Lessons are saved as they are used, or all
// together when the page asks. A new release only fetches lessons that changed.
const shell = "swalpa-core-" + VERSION;
const media = "swalpa-media";
const keyFor = (path) => path + "?v=" + MEDIA[path][0];
const paths = Object.keys(MEDIA);
const total = paths.reduce((sum, path) => sum + MEDIA[path][1], 0);

self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(shell)
      .then((cache) =>
        cache.addAll(CORE.map((path) => new Request(path, { cache: "no-cache" }))),
      )
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith("swalpa-") && name !== shell && name !== media)
          await caches.delete(name);
      const cache = await caches.open(media);
      const wanted = new Set(
        paths.map((path) => new URL(keyFor(path), self.location.origin).href),
      );
      for (const request of await cache.keys())
        if (!wanted.has(request.url)) await cache.delete(request);
      await self.clients.claim();
    })(),
  ),
);

async function download(path) {
  // Ask for the whole file, even when a player wants part of it.
  const response = await fetch(path, { cache: "no-cache" });
  const type = response.headers.get("Content-Type") || "";
  if (response.status !== 200 || type.startsWith("text/html"))
    throw new Error("Missing " + path);
  return response;
}
async function part(response, range) {
  const wanted = /^bytes=(\d+)-(\d*)$/.exec(range || "");
  if (!wanted) return response;
  // Safari only plays audio that answers a range request with a range.
  const body = await response.arrayBuffer();
  const start = +wanted[1],
    end = Math.min(wanted[2] ? +wanted[2] : Infinity, body.byteLength - 1);
  if (start > end)
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": "bytes */" + body.byteLength },
    });
  return new Response(body.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": response.headers.get("Content-Type") || "",
      "Content-Range": `bytes ${start}-${end}/${body.byteLength}`,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
    },
  });
}
async function lesson(event, path) {
  const cache = await caches.open(media),
    range = event.request.headers.get("Range");
  const saved = await cache.match(keyFor(path));
  if (saved) return part(saved, range);
  let response;
  try {
    response = await download(path);
  } catch {
    return fetch(event.request);
  }
  // A full disk must not stop the lesson from showing.
  await cache.put(keyFor(path), response.clone()).catch(() => {});
  return part(response, range);
}
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || event.request.method !== "GET")
    return;
  const path = url.pathname === "/" ? "/index.html" : url.pathname;
  if (CORE.includes(path))
    event.respondWith(
      // Unlike open, match never brings back a cache that an update removed.
      caches
        .match(path, { cacheName: shell })
        .then((saved) => saved || fetch(event.request)),
    );
  else if (Object.hasOwn(MEDIA, path)) event.respondWith(lesson(event, path));
});

async function report(state) {
  for (const client of await self.clients.matchAll())
    client.postMessage({ type: "lessons", total, ...state });
}
async function missing(cache) {
  const have = new Set((await cache.keys()).map((request) => request.url));
  return paths.filter(
    (path) => !have.has(new URL(keyFor(path), self.location.origin).href),
  );
}
const size = (list) => list.reduce((sum, path) => sum + MEDIA[path][1], 0);
let saving;
async function saveAll() {
  const cache = await caches.open(media);
  const queue = await missing(cache);
  let left = size(queue),
    failed = false,
    count = 0;
  await report({ left, saving: true });
  async function work() {
    for (let path; (path = queue.shift()); ) {
      try {
        await cache.put(keyFor(path), await download(path));
        left -= MEDIA[path][1];
      } catch {
        failed = true;
        // Offline or out of space. Stop, and keep what is already saved.
        queue.length = 0;
      }
      if (++count % 20 === 0) await report({ left, saving: true });
    }
  }
  await Promise.all([work(), work(), work(), work()]);
  await report({ left, saving: false, failed });
}
self.addEventListener("message", (event) => {
  if (event.data === "save-lessons")
    event.waitUntil(
      (saving ??= saveAll().finally(() => {
        saving = undefined;
      })),
    );
  if (event.data === "lesson-status")
    event.waitUntil(
      caches
        .open(media)
        .then(missing)
        .then((list) => report({ left: size(list), saving: !!saving })),
    );
});
