import test from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from './server/app.ts';

const base = mkdtempSync(join(tmpdir(), 'swalpa-')), folder = join(base, 'dist');
mkdirSync(join(folder, 'assets'), { recursive: true });
writeFileSync(join(folder, 'index.html'), '<h1>Swalpa</h1>');
writeFileSync(join(folder, 'assets/a.js'), 'let a');
writeFileSync(join(base, 'secret.txt'), 'secret');

async function hosted(t, site = { host: 'swalpa.example', folder }) {
  const app = createApp({ key: 'TEST', enabled: true, site, fetcher: () => { throw Error('No call expected'); } });
  await new Promise(done => app.listen(0, '127.0.0.1', done));
  t.after(() => app.close());
  return (path, headers = {}, method = 'GET') => new Promise((done, fail) => {
    const req = request({ port: app.address().port, host: '127.0.0.1', path, method, headers }, res => {
      let body = ''; res.on('data', part => body += part).on('end', () => done({ status: res.statusCode, headers: res.headers, body }));
    }); req.on('error', fail).end();
  });
}
test('The hosted app sends its pages and never files outside them', async t => {
  const get = await hosted(t);
  const home = await get('/');
  assert.equal(home.status, 200); assert.match(home.headers['content-type'], /text\/html/); assert.match(home.body, /Swalpa/);
  assert.match((await get('/assets/a.js')).headers['cache-control'], /immutable/);
  for (const path of ['/../secret.txt', '/..%2fsecret.txt', '/%2e%2e%2fsecret.txt', '/assets/..%2f..%2fsecret.txt', '/%', '/%00', '/assets', '/missing'])
    assert.equal((await get(path)).status, 404, path);
});
test('The hosted API answers only its own address', async t => {
  const get = await hosted(t), host = 'swalpa.example';
  assert.equal((await get('/api/status', { host })).status, 200);
  assert.equal((await get('/api/status', { host, origin: 'https://' + host })).status, 200);
  assert.equal((await get('/api/status', { host, origin: 'https://other.example' })).status, 403);
  assert.equal((await get('/api/status', { host: 'other.example' })).status, 403);
});
test('Without a public address the server stays local', async t => {
  const local = createApp({ key: 'TEST', enabled: true });
  await new Promise(done => local.listen(0, '127.0.0.1', done)); t.after(() => local.close());
  const port = local.address().port;
  assert.equal((await fetch(`http://127.0.0.1:${port}/`)).status, 405);
  assert.equal((await fetch(`http://127.0.0.1:${port}/api/status`)).status, 200);
});
