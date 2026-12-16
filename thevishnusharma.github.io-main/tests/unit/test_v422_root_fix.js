// v422 root fix: chapter index (no 7.5MB download for chapter list), claims-first worker student auth, fetch timeout/retry.
const assert = require('assert'), fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const root = path.join(__dirname, '..', '..');

// 1) real manifest: every group has chapters, and chapter counts never exceed group count
const mf = JSON.parse(fs.readFileSync(path.join(root, 'question-bank', 'manifest.json'), 'utf8'));
let total = 0;
for (const g of mf.groups) {
  assert.ok(Array.isArray(g.chapters) && g.chapters.length, 'chapters missing: ' + g.subject);
  const n = g.chapters.reduce((a, r) => a + r[1], 0); total += n;
  assert.ok(n <= g.count, 'chapter total > group count: ' + g.subject);
}
assert.ok(total > 7000, 'index should cover nearly the whole bank, got ' + total);

// 2) worker: custom-token claims are accepted before studentSessions doc
const w = fs.readFileSync(path.join(root, 'push-worker', 'worker.js'), 'utf8');
const fn = w.slice(w.indexOf('async function aiCallStudent'), w.indexOf('async function aiCallStudent') + 1400);
assert.ok(fn.indexOf("user.role === 'student' && user.mobile") > -1 && fn.indexOf("user.role === 'student' && user.mobile") < fn.indexOf("fsGetFields(env, 'studentSessions/'"), 'claims must be checked before session doc');
assert.ok(w.indexOf('chapters: Array.from(chap.entries())') > -1, 'bank publish must write chapter index');

// 3) loader: chapterIndex makes ZERO chunk requests; loadChosen fetches only the needed chunk; timeout aborts a hung fetch
const requested = [];
const files = { '/question-bank/manifest.json': mf };
const window = { VS_CONFIG: { workerUrl: '' }, __bankIdb: { get: async () => null, put: async () => true, delete: async () => true }, VishnuExtras: { syncPracticeFilters() {} }, getAuth: () => ({ currentUser: null }), getStudentSession: () => ({ classId: 'class_10' }), __setQuestionBankForChunks(r) { window.questionBank = r; return r; } };
global.window = window; global.document = { addEventListener() {} }; global.localStorage = { removeItem() {} }; global.alert = () => {};
global.fetch = async (url) => { requested.push(url); if (files[url]) return { ok: true, status: 200, json: async () => files[url] }; const f = path.join(root, url.replace(/^\//, '')); if (fs.existsSync(f)) return { ok: true, status: 200, json: async () => JSON.parse(fs.readFileSync(f, 'utf8')) }; return { ok: false, status: 404, json: async () => ({}) }; };
(async () => {
  const loader = await import(pathToFileURL(path.join(root, 'modules', 'bank-chunks.mjs')).href + '?v=' + Date.now());
  const ci = await loader.chapterIndex((s) => s);
  assert.ok(ci.usable && Object.keys(ci.data).length >= 10, 'chapter index usable');
  assert.strictEqual(requested.filter((u) => u.indexOf('/chunks/') > -1).length, 0, 'chapter list must not download any chunk');
  const rows = await loader.loadChosen([['Sanskrit', Object.keys(ci.data['Sanskrit'])[0]]], ci);
  const chunkReqs = requested.filter((u) => u.indexOf('/chunks/') > -1);
  assert.strictEqual(chunkReqs.length, 1, 'only the needed chunk is fetched, got ' + chunkReqs.length);
  assert.ok(rows.length > 100 && rows.length < 2000, 'sanskrit chunk only');
  // hung fetch must time out + retry instead of hanging forever
  let calls = 0; global.fetch = (url, opt) => { calls++; return new Promise((_, rej) => { if (opt && opt.signal) opt.signal.addEventListener('abort', () => rej(new Error('aborted'))); }); };
  const t0 = Date.now(); const origSet = global.setTimeout; global.setTimeout = (f, ms, ...a) => origSet(f, Math.min(ms, 30), ...a);
  const fresh = await import(pathToFileURL(path.join(root, 'modules', 'bank-chunks.mjs')).href + '?hung=' + Date.now());
  await assert.rejects(fresh.getIndex(), /abort/); global.setTimeout = origSet;
  assert.ok(calls >= 3, 'retried ' + calls + ' times');
  console.log('PASS v422: chapter index (0 chunk downloads), claims-first worker auth, only-needed chunk, timeout+retry');
})().catch((e) => { console.error(e); process.exitCode = 1; });
