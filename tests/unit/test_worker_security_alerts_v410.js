// v410 — Security events (login lockout, galat broadcast secret, App Check spike, owner-API par non-owner) maujooda alert pipeline me jaate hain
// (Owner panel list + Telegram). Run: node tests/unit/test_worker_security_alerts_v410.js
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert');
(async () => {
  const src = fs.readFileSync(path.join(__dirname, '../../push-worker/worker.js'), 'utf8').replace('export default worker;', 'export default worker; export { rlFail, secLockoutLabel };');
  const tmp = path.join(os.tmpdir(), 'w_secalert_' + process.pid + '.mjs'); fs.writeFileSync(tmp, src);
  const { default: worker, rlFail, secLockoutLabel } = await import('file://' + tmp);

  const store = new Map();
  global.caches = { default: { match: async (r) => { const v = store.get(r.url); return v ? new Response(v) : undefined; }, put: async (r, res) => { store.set(r.url, await res.text()); } } };
  const sent = [];
  global.fetch = async (u, o) => { sent.push({ u: String(u), body: o && o.body }); return new Response('{}', { status: 200 }); };
  const kvm = new Map();
  const BANK_KV = { get: async (k, t) => { const v = kvm.get(k); return v == null ? null : (t === 'json' ? JSON.parse(v) : v); }, put: async (k, v) => { kvm.set(k, v); }, delete: async (k) => { kvm.delete(k); } };
  const env = { BANK_KV, BROADCAST_SECRET: 'right', SERVICE_ACCOUNT_JSON: JSON.stringify({ project_id: 'p' }), TELEGRAM_BOT_TOKEN: 'tg', TELEGRAM_CHAT_ID: '1' };
  const alerts = () => JSON.parse(kvm.get('alerts') || '[]');
  const log = console.log; console.log = () => {};
  try {
    // 1) galat broadcast secret => 403 + security alert + Telegram
    const r = await worker.fetch(new Request('https://w.example/broadcast', { method: 'POST', headers: { 'CF-Connecting-IP': '1.2.3.4' }, body: JSON.stringify({ secret: 'wrong' }) }), env, {});
    assert.strictEqual(r.status, 403);
    assert.ok(alerts().some((a) => a.type === 'security' && a.msg.indexOf('Broadcast') >= 0), 'broadcast alert list me aana chahiye');
    assert.ok(sent.some((c) => c.u.indexOf('api.telegram.org') >= 0 && String(c.body).indexOf('Broadcast') >= 0), 'Telegram par jaana chahiye');
    // sahi secret par koi security alert nahi
    const n0 = alerts().length;
    await worker.fetch(new Request('https://w.example/broadcast', { method: 'POST', body: JSON.stringify({ secret: 'right', audience: 'student' }) }), env, {});
    assert.strictEqual(alerts().length, n0, 'sahi secret par alert nahi');

    // 2) login lockout: limit par hi alert, mobile mask hota hai
    await rlFail(env, [['rl:m:9876543210', 3, 900]]); await rlFail(env, [['rl:m:9876543210', 3, 900]]);
    assert.ok(!alerts().some((a) => a.msg.indexOf('Login lockout') >= 0), 'limit se pehle alert nahi');
    await rlFail(env, [['rl:m:9876543210', 3, 900]]);
    const lk = alerts().find((a) => a.msg.indexOf('Login lockout') >= 0);
    assert.ok(lk, 'limit par alert');
    assert.ok(lk.msg.indexOf('3210') >= 0 && JSON.stringify(lk).indexOf('9876543210') < 0, 'pura mobile number alert me nahi hona chahiye');
    assert.ok(secLockoutLabel('rl:ip:1.2.3.4').indexOf('IP') >= 0);

    // 3) alert system toota ho (KV/caches nahi) to bhi request fail nahi hoti
    delete global.caches;
    const r2 = await worker.fetch(new Request('https://w.example/broadcast', { method: 'POST', body: JSON.stringify({ secret: 'wrong' }) }), { ...env, BANK_KV: undefined }, {});
    assert.strictEqual(r2.status, 403, 'alert fail hone par bhi sahi 403 milna chahiye');
  } finally { console.log = log; fs.unlinkSync(tmp); }
  console.log('worker security alerts OK');
})().catch((e) => { console.error(e); process.exit(1); });
