// v503 — naye security fixes: rate limit, body cap, error leak, bank publish, account takeover
const assert = require('assert'), fs = require('fs'), path = require('path'), os = require('os'), { pathToFileURL } = require('url');
(async () => {
  const tmp = path.join(os.tmpdir(), 'w503_' + process.pid + '.mjs');
  fs.copyFileSync(path.join(__dirname, '../../push-worker/worker.js'), tmp);
  const w = (await import(pathToFileURL(tmp).href)).default;
  const ctx = { waitUntil() {} };
  const req = (p, init, env) => w.fetch(new Request('https://w.test' + p, init), env || {}, ctx);
  const realLog = console.log; console.log = () => {};
  // 1) rate limit per IP
  const H = { 'CF-Connecting-IP': '1.2.3.4' }; let last;
  for (let i = 0; i < 31; i++) last = await req('/csp-report', { method: 'POST', headers: H, body: '{}' });
  assert.strictEqual(last.status, 429); assert.strictEqual(last.headers.get('Retry-After'), '60');
  assert.strictEqual((await req('/csp-report', { method: 'POST', headers: { 'CF-Connecting-IP': '5.6.7.8' }, body: '{}' })).status, 204);
  // 2) body cap: Content-Length ke saath aur bina (chunked)
  assert.strictEqual((await req('/csp-report', { method: 'POST', headers: { 'Content-Length': '999999' }, body: 'x' })).status, 413);
  const stream = new ReadableStream({ start(c) { c.enqueue(new Uint8Array(40000)); c.close(); } });
  assert.strictEqual((await req('/csp-report', { method: 'POST', body: stream, duplex: 'half' })).status, 413);
  // 3) crash ka andaruni message bahar nahi
  const r = await req('/broadcast', { method: 'POST', body: JSON.stringify({ secret: 's' }) }, { BROADCAST_SECRET: 's', SERVICE_ACCOUNT_JSON: '{bad' });
  assert.strictEqual(r.status, 500); const t = await r.text(); assert.ok(!/JSON|position|Unexpected|token/i.test(t), t);
  // 4) upload jaanch
  const src = fs.readFileSync(tmp, 'utf8'), a = src.indexOf('const FILE_BLOCK_EXT'), b = src.indexOf('const fHeaders', a);
  const fCheck = new Function('HttpErr', src.slice(a, b) + 'return fCheck;')(class extends Error {});
  const buf = (x) => new TextEncoder().encode(x).buffer;
  for (const [n, c] of [['a.apk', 'PK'], ['a.html', 'x'], ['a.exe.', 'x'], ['notes.pdf', '<html><script>'], ['x.pdf', 'MZ\x90\x00'], ['x.txt', '#!/bin/sh']]) assert.throws(() => fCheck(n, buf(c)), n);
  for (const [n, c] of [['notes.pdf', '%PDF-1.7'], ['s.pptx', 'PK\x03\x04'], ['a.txt', 'MZ is a country code'], ['v.mp4', '\x00\x00\x00 ftypisom']]) fCheck(n, buf(c));
  console.log = realLog; fs.unlinkSync(tmp);
  console.log('  PASS v503 rate limit, body cap, error message, upload check');
})().catch((e) => { process.stderr.write(String(e.stack || e)); process.exit(1); });
