// v432 — APK me Drive jodna: Worker /drive/handoff (POST rakho, GET se ek baar uthao). Run: node tests/unit/test_drive_handoff_v432.js
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert');
const kvm = new Map(), KV = { async get(k) { return kvm.has(k) ? kvm.get(k) : null; }, async put(k, v) { kvm.set(k, v); }, async delete(k) { kvm.delete(k); } };
(async () => {
  const tmp = path.join(os.tmpdir(), 'w_dh_' + process.pid + '.mjs'); fs.copyFileSync(path.join(__dirname, '../../push-worker/worker.js'), tmp);
  const W = (await import('file://' + tmp)).default, env = { BANK_KV: KV }, S = 'a1'.repeat(24), O = 'https://thevishnusharma.github.io';
  const call = (m, q, body, origin) => W.fetch(new Request('https://w.example/drive/handoff' + q, { method: m, headers: { Origin: origin || O, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }), env, { waitUntil() {} });
  let n = 0; const t = async (name, fn) => { await fn(); n++; console.log('ok -', name); };
  await t('token rakhne se pehle GET pending deta hai', async () => { const j = await (await call('GET', '?state=' + S, null, 'https://localhost')).json(); assert.strictEqual(j.pending, true); });
  await t('POST ke baad GET token deta hai, dobara GET nahi', async () => {
    assert.strictEqual((await call('POST', '', { state: S, access_token: 'ya29.x', expires_in: 3599 })).status, 200);
    const j = await (await call('GET', '?state=' + S, null, 'https://localhost')).json(); assert.strictEqual(j.access_token, 'ya29.x');
    assert.strictEqual((await (await call('GET', '?state=' + S, null, 'https://localhost')).json()).pending, true);
  });
  await t('chhota/galat state mana', async () => { assert.strictEqual((await call('POST', '', { state: 'short', access_token: 'x' })).status, 400); assert.strictEqual((await call('GET', '?state=abc')).status, 400); });
  await t('error (access_denied) bhi app tak pahunchta hai', async () => { await call('POST', '', { state: S, error: 'access_denied' }); const j = await (await call('GET', '?state=' + S)).json(); assert.strictEqual(j.error, 'access_denied'); });
  await t('anjaan website (origin) mana', async () => { assert.strictEqual((await call('POST', '', { state: S, access_token: 'x' }, 'https://evil.example')).status, 403); });
  console.log(n + ' tests passed');
})().catch((e) => { console.error(e); process.exit(1); });
