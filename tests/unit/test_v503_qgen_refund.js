// v503 — "Save to Bank" ab fail ko fail batata hai; refund webhook signature ke bina band
const assert = require('assert'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, '../..');
(async () => {
  const src = fs.readFileSync(path.join(ROOT, 'qgen-app.js'), 'utf8');
  const a = src.indexOf('async function saveToBank()'), b = src.indexOf('function clearAddForm()', a);
  for (const fail of [false, true]) {
    const toasts = [], saved = [];
    const window = { QUESTION_BANK: [], SubjectResolver: { resolveCanonicalChapterName: (x, c, ch) => ch, nextSerialForGroup: () => 1, buildQuestionDocId: () => 'id1' } };
    const fn = new Function('window', 'document', 'readAddForm', 'editingBankDocId', 'toast', 'qgIsClassAllowed', 'addCustomQuestion', 'buildBankList', 'saveBankQuestionToCloud', 'console',
      src.slice(a, b) + 'return saveToBank;')(window, { getElementById: () => ({ value: 'class_10' }) }, () => ({ text: 'q', opts: ['1', '2', '3', '4'], ans: 1, chapter: 'c', subject: 's', qType: 'mcq', marks: null, modelAnswer: '' }),
      null, (m) => toasts.push(m), () => true, () => {}, () => {}, async (id, q) => { if (fail) throw new Error('permission-denied'); saved.push([id, q]); return true; }, { error() {} });
    await fn();
    const last = toasts[toasts.length - 1];
    if (fail) assert.ok(last.startsWith('❌') && !toasts.some((t) => t.startsWith('✅')), last); else { assert.ok(last.startsWith('✅'), last); assert.strictEqual(saved[0][1].ans, 1); }
  }
  const tmp = path.join(os.tmpdir(), 'w503r_' + process.pid + '.mjs'); fs.copyFileSync(path.join(ROOT, 'push-worker/worker.js'), tmp);
  const w = (await import(pathToFileURL(tmp).href)).default;
  const body = JSON.stringify({ event: 'refund.processed', payload: { payment: { entity: { id: 'pay_1' } } } });
  const hit = (sig) => w.fetch(new Request('https://w.test/pay/webhook', { method: 'POST', headers: { 'X-Razorpay-Signature': sig }, body }), { RZP_WEBHOOK_SECRET: 'k' }, { waitUntil() {} });
  const log = console.log; console.log = () => {};
  assert.strictEqual((await hit('bad')).status, 401);
  assert.strictEqual((await hit(crypto.createHmac('sha256', 'k').update(body).digest('hex'))).status, 200);
  // bank login switch: band ho to pehle jaisa, chalu ho to bina token 401
  const kv = { get: async () => null }, get = (env) => w.fetch(new Request('https://w.test/bank/meta'), env, { waitUntil() {} });
  assert.strictEqual((await get({ BANK_KV: kv })).status, 200);
  assert.strictEqual((await get({ BANK_KV: kv, BANK_REQUIRE_LOGIN: '1', PROJECT_ID: 'p' })).status, 401);
  console.log = log; fs.unlinkSync(tmp);
  console.log('  PASS v503 save-to-bank result, refund webhook');
})().catch((e) => { process.stderr.write(String(e.stack || e)); process.exit(1); });
