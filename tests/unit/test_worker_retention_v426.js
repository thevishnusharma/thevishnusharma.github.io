// v426 — 6 mahine inactivity => auto delete (retentionSweep + touchStudent). Mock Firestore + KV. Run: node tests/unit/test_worker_retention_v426.js
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), crypto = require('crypto');
const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const SA = { project_id: 'demo-test', client_email: 'sa@demo-test.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
const DAY = 86400000, NOW = Date.UTC(2027, 5, 15), iso = (ms) => new Date(ms).toISOString();
const store = new Map(), kvm = new Map();
const KV = { async get(k) { return kvm.has(k) ? kvm.get(k) : null; }, async put(k, v) { kvm.set(k, v); }, async delete(k) { kvm.delete(k); } };
const enc = (o) => { const f = {}; for (const k in o) f[k] = typeof o[k] === 'boolean' ? { booleanValue: o[k] } : { stringValue: String(o[k]) }; return f; };
const NAME = 'projects/demo-test/databases/(default)/documents/';
global.fetch = async (url, init = {}) => {
  url = String(url);
  if (url.startsWith('https://oauth2.googleapis.com/token')) return new Response(JSON.stringify({ access_token: 'tok', expires_in: 3600 }));
  if (url.includes(':runQuery')) {
    const q = JSON.parse(init.body).structuredQuery, cid = q.from[0].collectionId, want = q.where.fieldFilter.value.stringValue;
    const docs = [...store].filter(([p, d]) => p.split('/').length === 2 && p.startsWith(cid + '/') && d.mobile === want).map(([p, d]) => ({ document: { name: NAME + p, fields: enc(d) } }));
    return new Response(JSON.stringify(docs));
  }
  if (url.includes(':batchWrite')) { JSON.parse(init.body).writes.forEach((w) => store.delete(w.delete.slice(w.delete.indexOf('/documents/') + 11))); return new Response(JSON.stringify({ status: [{ code: 0 }] })); }
  const m = url.match(/\/documents\/([^?]+)(\?(.*))?$/); if (!m) throw new Error('unexpected fetch ' + url);
  const p = decodeURIComponent(m[1]), method = init.method || 'GET';
  if (method === 'GET' && p === 'students') {
    const docs = [...store].filter(([k]) => k.startsWith('students/')).map(([k, d]) => ({ name: NAME + k, fields: enc(d) }));
    return new Response(JSON.stringify({ documents: docs }));
  }
  if (method === 'GET') { const d = store.get(p); return d ? new Response(JSON.stringify({ fields: enc(d) })) : new Response('{}', { status: 404 }); }
  if (method === 'PATCH') { const cur = store.get(p) || {}, body = JSON.parse(init.body).fields || {}; for (const k in body) cur[k] = body[k].timestampValue || body[k].stringValue; store.set(p, cur); return new Response('{}'); }
  if (method === 'DELETE') { store.delete(p); return new Response('{}'); }
  throw new Error('bad method');
};
(async () => {
  const tmp = path.join(os.tmpdir(), 'w_ret_' + process.pid + '.mjs'); fs.copyFileSync(path.join(__dirname, '../../push-worker/worker.js'), tmp);
  const W = (await import('file://' + tmp)).default;
  const env = { SERVICE_ACCOUNT_JSON: JSON.stringify(SA), BANK_KV: KV };
  const log = console.log; console.log = () => {};
  const reset = () => { store.clear(); kvm.clear(); };
  const seed = () => {
    store.set('students/old1', { name: 'Old1', mobile: 'old1', instituteId: 'i1', createdAt: iso(NOW - 400 * DAY), lastActiveAt: iso(NOW - 200 * DAY) });
    store.set('students/old2', { name: 'Old2', mobile: 'old2', instituteId: 'i1', createdAt: iso(NOW - 300 * DAY) });                       // lastActiveAt kabhi bana hi nahi
    store.set('students/active', { name: 'Act', mobile: 'active', instituteId: 'i1', createdAt: iso(NOW - 400 * DAY), lastActiveAt: iso(NOW - 10 * DAY) });
    store.set('students/newbie', { name: 'New', mobile: 'newbie', instituteId: 'i1', createdAt: iso(NOW - 20 * DAY) });
    store.set('students/testtaker', { name: 'T', mobile: 'testtaker', instituteId: 'i1', createdAt: iso(NOW - 400 * DAY), lastActiveAt: iso(NOW - 250 * DAY) });
    store.set('studentRecords/r1', { mobile: 'testtaker', submittedIso: iso(NOW - 30 * DAY) });                                          // purana stamp, par taaza test
    store.set('studentRecords/r2', { mobile: 'old1', submittedIso: iso(NOW - 300 * DAY) });
    store.set('studentSecrets/old1', { pw: 'x' }); store.set('studentMistakes/old1', { a: 1 });
  };
  let n = 0; const t = async (name, fn) => { try { await fn(); n++; log('  PASS ' + name); } catch (e) { log('  FAIL ' + name + '\n   ' + (e.stack || e)); process.exitCode = 1; } };

  await t('pehli baar chalne par sirf grace shuru hota hai, kuch delete nahi', async () => {
    reset(); seed(); const r = await W.retentionSweep(env, NOW - 1000 * DAY);
    assert.ok(r.grace); assert.ok(store.has('students/old1')); assert.ok(JSON.parse(kvm.get('retention_state')).start);
  });
  await t('rollout ke 180 din pure hone se pehle koi delete nahi (purane inactive bhi)', async () => {
    reset(); seed(); kvm.set('retention_state', JSON.stringify({ start: NOW - 100 * DAY }));
    const r = await W.retentionSweep(env, NOW); assert.ok(r.grace); assert.ok(store.has('students/old1') && store.has('students/old2'));
  });
  await t('180 din baad: inactive (stamp wala + bina stamp wala) delete, active/naya/taaza-test-wala safe', async () => {
    reset(); seed(); kvm.set('retention_state', JSON.stringify({ start: NOW - 190 * DAY }));
    const r = await W.retentionSweep(env, NOW);
    assert.strictEqual(r.deleted, 2, JSON.stringify(r));
    for (const k of ['old1', 'old2']) assert.ok(!store.has('students/' + k), k + ' delete hona chahiye');
    assert.ok(!store.has('studentSecrets/old1') && !store.has('studentMistakes/old1') && !store.has('studentRecords/r2'), 'linked data bhi gaya');
    for (const k of ['active', 'newbie', 'testtaker']) assert.ok(store.has('students/' + k), k + ' bachna chahiye');
    assert.strictEqual(r.rescued, 1); assert.ok(store.get('students/testtaker').lastActiveAt, 'taaza test wale ka stamp theek ho gaya');
  });
  await t('ghante me ek baar (throttle) aur kill-switch', async () => {
    reset(); seed(); kvm.set('retention_state', JSON.stringify({ start: NOW - 190 * DAY, last: NOW - 60000 }));
    assert.ok((await W.retentionSweep(env, NOW)).throttled); assert.ok(store.has('students/old1'));
    kvm.set('retention_state', JSON.stringify({ start: NOW - 190 * DAY }));
    assert.ok((await W.retentionSweep({ ...env, RETENTION_DISABLED: '1' }, NOW)).skipped); assert.ok(store.has('students/old1'));
  });
  await t('ek run me max 5 delete', async () => {
    reset(); for (let i = 0; i < 8; i++) store.set('students/x' + i, { mobile: 'x' + i, instituteId: 'i1', createdAt: iso(NOW - 400 * DAY) });
    kvm.set('retention_state', JSON.stringify({ start: NOW - 190 * DAY })); const r = await W.retentionSweep(env, NOW); assert.strictEqual(r.deleted, 5);
    assert.strictEqual([...store.keys()].filter((k) => k.startsWith('students/')).length, 3);
  });
  console.log = log; fs.unlinkSync(tmp); console.log('retention OK (' + n + ' tests)');
})().catch((e) => { console.error(e); process.exit(1); });
