// v470: Razorpay — kist/expiry ganit, webhook signature, idempotent renewal, server-side batch rakam + Route share
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm'), nodeCrypto = require('crypto');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'push-worker', 'worker.js'), 'utf8');
const code = src.slice(src.indexOf('const PAY_DEFAULT'), src.indexOf('const worker ='));
const docs = {}, rzpCalls = [];
const res = (status, j) => ({ ok: status < 300, status, json: async () => j });
const key = (n) => n.split('/documents/')[1];
let ctx;
async function fetchMock(url, o = {}) {
  const body = o.body ? JSON.parse(o.body) : null;
  if (url.startsWith('https://api.razorpay.com/v1/')) {
    const p = url.split('/v1/')[1]; rzpCalls.push({ p, body });
    if (p === 'payments/pay_1') return res(200, { id: 'pay_1', status: 'captured', amount: 99900, order_id: 'order_1' });
    if (p === 'orders/order_1') return res(200, { notes: { type: 'renew', instituteId: 'i1', plan: 'month' } });
    if (p === 'orders') return res(200, { id: 'order_9' });
  }
  if (url.endsWith(':commit')) {
    for (const w of body.writes) if (w.update && w.currentDocument && w.currentDocument.exists === false && docs[key(w.update.name)]) return res(409, {});
    for (const w of body.writes) if (w.update) docs[key(w.update.name)] = { ...(docs[key(w.update.name)] || {}), ...w.update.fields };
    return res(200, {});
  }
  const p = url.split('/documents/')[1].split('?')[0];
  return docs[p] ? res(200, { fields: docs[p], updateTime: 't' }) : res(404, {});
}
ctx = { fetch: fetchMock, console, crypto: nodeCrypto.webcrypto, TextEncoder, btoa, Date, Math, JSON, Number, String, Object, Array, encodeURIComponent,
  HttpErr: class extends Error { constructor(s, m) { super(m); this.status = s; } }, googleAccessToken: async () => 't', cacheCount: async () => 1, instIdOk: (x) => /^[A-Za-z0-9_-]{1,100}$/.test(x),
  aiCallStudent: async () => ({ instituteId: 'i1', mobile: '9000000000' }) };
vm.createContext(ctx); vm.runInContext(code + ';this.P={payKist,payNextExpiry,handlePay,payApply,payFields,payObj};', ctx);
const P = ctx.P, env = { SERVICE_ACCOUNT_JSON: '{"project_id":"p"}', RZP_KEY_ID: 'k', RZP_KEY_SECRET: 's', RZP_WEBHOOK_SECRET: 'w' };
const req = (body, headers = {}) => ({ method: 'POST', json: async () => body, text: async () => JSON.stringify(body), headers: { get: (h) => headers[h] || '' } });

(async () => {
  assert.strictEqual([0, 1, 2].map((i) => P.payKist(100, 3, i).amount).reduce((a, b) => a + b), 10000);
  assert.strictEqual(P.payKist(100, 3, 3).amount, 0);
  assert.strictEqual(new Date(P.payNextExpiry(0, 'month', Date.UTC(2027, 0, 31))).toISOString().slice(0, 10), '2027-02-28');

  docs['institutes/i1'] = P.payFields({ name: 'A', planExpiresAt: 1000 });
  const hook = { event: 'payment.captured', payload: { payment: { entity: { id: 'pay_1' } } } };
  await assert.rejects(P.handlePay(req(hook, { 'X-Razorpay-Signature': 'bad' }), env, '/pay/webhook'), /Signature/);
  const sig = nodeCrypto.createHmac('sha256', 'w').update(JSON.stringify(hook)).digest('hex');
  await P.handlePay(req(hook, { 'X-Razorpay-Signature': sig }), env, '/pay/webhook');
  const exp = P.payObj(docs['institutes/i1']).planExpiresAt;
  assert.ok(exp > Date.now() + 27 * 864e5);
  const again = await P.handlePay(req(hook, { 'X-Razorpay-Signature': sig }), env, '/pay/webhook');
  assert.ok(again.already); assert.strictEqual(P.payObj(docs['institutes/i1']).planExpiresAt, exp, 'same payment must not extend twice');

  docs['institutes/i1/batches/b1'] = P.payFields({ name: 'B', fee: 12000, installments: 3 });
  await assert.rejects(P.handlePay(req({ batchId: 'b1' }), env, '/pay/batch/order'), /account/);
  docs['payAccounts/i1'] = P.payFields({ accountId: 'acc_abc123' });
  const o = await P.handlePay(req({ batchId: 'b1', amount: 1 }), env, '/pay/batch/order');
  assert.strictEqual(o.amount, 400000, 'amount comes from server, not client');
  const sent = rzpCalls.filter((c) => c.p === 'orders').pop().body;
  assert.strictEqual(sent.transfers[0].account, 'acc_abc123'); const share = sent.transfers[0].amount;
  const net = 400000 - share - 400000 * 0.02 * 1.18 - share * 0.0025 * 1.18;   // developer ke paas Razorpay fee ke baad
  assert.ok(net >= 4000 && net < 4002, 'developer ko poora 1% bachna chahiye, mila ' + net);
  // kist: pehli kist par lockAt = 30 din; aakhri kist par kabhi lock nahi
  const notes = { ...sent.notes };
  const apply = async (id) => P.payApply(env, { id, amount: 400000 }, notes);
  const lockDays = () => (Date.parse(docs['institutes/i1/batches/b1/members/9000000000'].lockAt.timestampValue) - Date.now()) / 864e5;
  await apply('pay_k1'); assert.ok(lockDays() > 29.9 && lockDays() < 30.1);
  await apply('pay_k2'); assert.ok(lockDays() > 59.9 && lockDays() < 60.1);
  await apply('pay_k3'); assert.ok(lockDays() > 100000);
  // admin ne student ko dobara joda (lockAt nahi) => app bhi lock na dikhaye
  docs['feeLedger/i1_b1_9000000000'] = P.payFields({ instituteId: 'i1', batchId: 'b1', total: 12000, count: 3, paidCount: 1, paid: 4000, lockAt: 1 });
  docs['institutes/i1/batches/b1/members/9000000000'] = P.payFields({ mobile: '9000000000' });
  const inner = ctx.fetch;
  ctx.fetch = async (u, o) => u.endsWith(':runQuery') ? res(200, [{ document: { name: 'x/documents/feeLedger/i1_b1_9000000000', fields: docs['feeLedger/i1_b1_9000000000'] } }]) : inner(u, o);
  const mine = await P.handlePay(req({}), env, '/pay/batch/mine');
  assert.ok(mine.fees[0].lockAt > Date.now(), 'admin unlock must be reflected');
  // auto-renew band: saari chalu subscriptions band hon
  ctx.adminFromRequest = async () => ({ instituteId: 'i1' });
  const prev = ctx.fetch, cancelled = [];
  ctx.fetch = async (u, o) => {
    if (u.endsWith(':runQuery')) return res(200, ['sub_A', 'sub_B', '', 'sub_A', 'sub_C'].map((s, i) => ({ document: { name: 'x/documents/payments/p' + i, fields: P.payFields({ instituteId: 'i1', type: 'renew', subscriptionId: s }) } })));
    const m = u.match(/subscriptions\/(sub_\w)(\/cancel)?$/);
    if (m) { if (m[2]) cancelled.push(m[1]); return res(200, { status: m[1] === 'sub_C' ? 'cancelled' : 'active' }); }
    return prev(u, o);
  };
  const c = await P.handlePay(req({}), env, '/pay/admin/cancel-auto');
  assert.strictEqual(c.cancelled, 2); assert.strictEqual(cancelled.join(), 'sub_A,sub_B');
  // galat secret => saaf Hindi hint, value leak nahi
  ctx.fetch = async (u) => u.startsWith('https://api.razorpay.com') ? res(401, {}) : inner(u, {});
  await assert.rejects(P.handlePay(req({ instituteId: 'i1', plan: 'day' }), { ...env, RZP_KEY_ID: 'rzp_test_abc', RZP_KEY_SECRET: 'w' }, '/pay/renew/order'), /webhook wala password/);
  await assert.rejects(P.handlePay(req({ instituteId: 'i1', plan: 'day' }), { ...env, RZP_KEY_ID: 'rzp_test_abc', RZP_KEY_SECRET: 'zzzz9999' }, '/pay/renew/order'), (e) => /Test key se mel nahi/.test(e.message) && !e.message.includes('zzzz9999'));
  const rules = fs.readFileSync(path.join(__dirname, '..', '..', 'firestore.rules'), 'utf8');
  assert.ok(rules.includes("get('lockAt', timestamp.date(2999, 1, 1)) > request.time"));
  console.log('v470 razorpay checks passed.');
})().catch((e) => { console.error(e); process.exitCode = 1; });
