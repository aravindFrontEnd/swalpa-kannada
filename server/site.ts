import { createReadStream, statSync } from 'node:fs';
import type { ServerResponse } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.woff': 'font/woff',
};
/** Sends one file of the built app. Only used when the app is hosted. */
export function sendFile(folder: string, path: string, method: string, res: ServerResponse) {
  const root = resolve(folder);
  let file = '', size = -1;
  try {
    file = resolve(root, '.' + decodeURIComponent(path === '/' ? '/index.html' : path));
    const info = file.startsWith(root + sep) ? statSync(file) : undefined;
    if (info?.isFile()) size = info.size;
  } catch { /* A bad address is a missing file. */ }
  if (size < 0) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
    return;
  }
  res.writeHead(200, {
    'Content-Type': types[extname(file)] || 'application/octet-stream', 'Content-Length': size,
    // Names in assets change with their content. The rest is checked again.
    'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  if (method === 'HEAD') { res.end(); return; }
  createReadStream(file).on('error', () => res.destroy()).pipe(res);
}
