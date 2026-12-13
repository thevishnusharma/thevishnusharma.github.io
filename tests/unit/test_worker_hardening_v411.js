// v411 — Worker bahari suraksha parat: CORS allowlist (opt-in), body cap, security headers. Run: node tests/unit/test_worker_hardening_v411.js
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert');
(async () => {
  const src = fs.readFileSync(path.join(__dirname, '../../push-worker/worker.js'), 'utf8');
  const tmp = path.join(os.tmpdir(), 'w_harden_' + process.pid + '.mjs'); fs.writeFileSync(tmp, src);
  const { default: worker } = await import('file://' + tmp);
  const ctx = { waitUntil() {} };
  const req = (p, o = {}) => new Request('https://w.example' + p, o);
  const log = console.log; console.log = () => {};
  try {
    // 1) v425: ALLOWED_ORIGINS set nahi => '*' nahi; sirf apni website + app (AUTH_ORIGINS) allowed
    let r = await worker.fetch(req('/', { headers: { Origin: 'https://evil.example' } }), {}, ctx);
    assert.strictEqual(r.headers.get('Access-Control-Allow-Origin'), null, 'default me galat origin ko CORS header nahi (v425)');
    let r0 = await worker.fetch(req('/', { headers: { Origin: 'https://thevishnusharma.github.io' } }), {}, ctx);
    assert.strictEqual(r0.headers.get('Access-Control-Allow-Origin'), 'https://thevishnusharma.github.io', 'default me apni website allowed');
    r0 = await worker.fetch(req('/', { headers: { Origin: 'capacitor://localhost' } }), {}, ctx);
    assert.strictEqual(r0.headers.get('Access-Control-Allow-Origin'), 'capacitor://localhost', 'default me app allowed');
    assert.strictEqual(r.headers.get('X-Content-Type-Options'), 'nosniff');
    assert.strictEqual(r.headers.get('Referrer-Policy'), 'no-referrer');

    // 2) allowlist set: allowed origin mirror, baaki ko header nahi
    const env = { ALLOWED_ORIGINS: 'https://thevishnusharma.github.io, https://localhost/' };
    r = await worker.fetch(req('/', { headers: { Origin: 'https://thevishnusharma.github.io' } }), env, ctx);
    assert.strictEqual(r.headers.get('Access-Control-Allow-Origin'), 'https://thevishnusharma.github.io');
    assert.ok(/Origin/.test(r.headers.get('Vary') || ''));
    r = await worker.fetch(req('/', { headers: { Origin: 'https://localhost' } }), env, ctx);
    assert.strictEqual(r.headers.get('Access-Control-Allow-Origin'), 'https://localhost', 'trailing slash wali entry bhi match');
    r = await worker.fetch(req('/', { headers: { Origin: 'https://evil.example' } }), env, ctx);
    assert.strictEqual(r.headers.get('Access-Control-Allow-Origin'), null, 'galat origin ko CORS header nahi');
    r = await worker.fetch(req('/', { method: 'OPTIONS', headers: { Origin: 'https://evil.example' } }), env, ctx);
    assert.strictEqual(r.status, 204); assert.strictEqual(r.headers.get('Access-Control-Allow-Origin'), null, 'preflight bhi block');
    // Origin ke bina (curl/server) request par kuch nahi toota
    r = await worker.fetch(req('/'), env, ctx); assert.strictEqual(r.status, 200);
    // '*' likha ho to allowlist band (purana behavior)
    r = await worker.fetch(req('/', { headers: { Origin: 'https://x.example' } }), { ALLOWED_ORIGINS: '*' }, ctx);
    assert.strictEqual(r.headers.get('Access-Control-Allow-Origin'), '*');

    // 3) body cap: login/alert par badi body => 413; chhoti => aage chalti hai; bank/files par cap nahi
    r = await worker.fetch(req('/student/login', { method: 'POST', headers: { 'Content-Length': String(9 * 1024 * 1024), 'Content-Type': 'application/json' }, body: '{}' }), {}, ctx);
    assert.strictEqual(r.status, 413);
    r = await worker.fetch(req('/alert', { method: 'POST', headers: { 'Content-Length': String(300 * 1024) }, body: '{}' }), {}, ctx);
    assert.strictEqual(r.status, 413);
    r = await worker.fetch(req('/student/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }), {}, ctx);
    assert.notStrictEqual(r.status, 413, 'chhoti body 413 nahi honi chahiye');
    r = await worker.fetch(req('/bank', { method: 'PUT', headers: { 'Content-Length': String(20 * 1024 * 1024) }, body: 'x' }), {}, ctx);
    assert.notStrictEqual(r.status, 413, '/bank par cap nahi');

    // 4) login/owner paths par no-store
    r = await worker.fetch(req('/student/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }), {}, ctx);
    assert.strictEqual(r.headers.get('Cache-Control'), 'no-store');
  } finally { console.log = log; fs.unlinkSync(tmp); }
  console.log('worker hardening OK');
})().catch((e) => { console.error(e); process.exit(1); });
