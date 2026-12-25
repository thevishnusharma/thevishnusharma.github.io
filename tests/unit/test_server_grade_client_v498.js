// v498 — server-grade.js client: submit crash, queue race, hung network. Run: node tests/unit/test_server_grade_client_v498.js
const fs = require('fs'), assert = require('assert');
const store = {};
global.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
Object.defineProperty(global, 'navigator', { value: { onLine: true }, configurable: true });
global.window = { VS_CONFIG: { serverGrading: true, workerUrl: 'https://w' }, addEventListener() {}, vishnuFirebase: { auth: { currentUser: { isAnonymous: false, getIdToken: async () => 't' } } } };
global.document = { getElementById: () => null, createElement: () => ({ style: {}, remove() {} }), body: { appendChild() {} } };
const real = setTimeout;
global.setTimeout = (f, ms) => (ms === 8000 || ms === 6000 ? 0 : real(f, ms >= 500 ? 5 : ms));   // timers tez
global.setInterval = () => 0; global.alert = () => {};
const ok = () => ({ ok: true, status: 200, text: async () => JSON.stringify({ ok: true, score: 4, details: [{ correctAnswer: 1 }] }) });
eval(fs.readFileSync(__dirname + '/../../server-grade.js', 'utf8'));
const G = window.VSServerGrade, cur = () => ({ testId: 't1', test: { questions: [{}] }, answers: [1], startedAt: '2026-12-25T10:00:00.000Z' });
const queue = () => JSON.parse(store.vs_grade_queue_v1 || '[]');
(async () => {
  let bodies = [];
  global.fetch = async (u, o) => { bodies.push(JSON.parse(o.body)); return ok(); };
  const c = cur();
  assert.strictEqual(await G.gradeNow(c), 'ok'); assert.strictEqual(c.test.questions[0].answer, 1);
  assert(bodies[0].attemptId, 'attemptId bheja jaye');
  // atka hua network: hamesha latakne ke bajay queue
  global.fetch = (u, o) => new Promise((_, no) => o.signal.addEventListener('abort', () => no(new Error('abort'))));
  assert.strictEqual(await G.gradeNow(cur()), 'queued'); assert.strictEqual(queue().length, 1);
  // flush ke beech me naya jawab queue me aaye to mite nahi
  global.fetch = async () => { const q = queue(); if (q.length === 1) { q.push({ at: Date.now() + 1, body: { testId: 't2', answers: [0] } }); store.vs_grade_queue_v1 = JSON.stringify(q); } return ok(); };
  await G.flush();
  assert.deepStrictEqual(queue().map((x) => x.body.testId), ['t2']);
  // v500: doosre user ka ruka jawab is user ke naam na jaye
  store.vs_grade_queue_v1 = JSON.stringify([{ at: Date.now(), uid: 'other', body: { testId: 't9', answers: [0] } }]);
  let sends = 0; global.fetch = async () => { sends++; return ok(); };
  window.vishnuFirebase.auth.currentUser.uid = 'me';
  await G.flush(); assert.strictEqual(sends, 0); assert.strictEqual(queue().length, 1);
  window.vishnuFirebase.auth.currentUser.uid = 'other';
  await G.flush(); assert.strictEqual(sends, 1); assert.strictEqual(queue().length, 0);
  console.log('server grade client v498: OK');
})().catch((e) => { console.error(e); process.exit(1); });
