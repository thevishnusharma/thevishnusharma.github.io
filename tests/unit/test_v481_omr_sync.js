// v481: offline OMR -> student ke test me judna (chunked test bhi), aur na jud paye to wajah
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'exam-manager.js'), 'utf8');
const code = src.slice(src.indexOf('function _omrRecId'), src.indexOf('async function _omrSyncAllLinked'));
const saved = {};
const snap = (d) => ({ exists: !!d, data: () => d });
const db = { collection: (c) => ({ doc: (id) => ({
  get: async () => snap(c === 'tests' && id === 'm3' ? { title: 'Mock 03', chunkCount: 1 } : null),
  set: async (v) => { saved[id] = v; },
  collection: () => ({ doc: () => ({ get: async () => snap({ questions: [{ text: 'q1', answer: 1 }] }) }) }) }) }) };
const ctx = { U: () => db, Ze: () => ['B'], console, Date, JSON, Math, Number, Object, Array, String, firebase: { firestore: { FieldValue: { serverTimestamp: () => 1 } } } };
vm.createContext(ctx); vm.runInContext(code + ';this.S=_omrSyncRecord;', ctx);
(async () => {
  assert.strictEqual(await ctx.S('e1', { linkedTestId: 'm3' }, { id: 'r1', answers: ['B'] }, '9000000000'), true);
  const rec = saved['omr_e1_r1'];
  assert.ok(rec.testId === 'm3' && rec.mobile === '9000000000' && rec.omrReportId === 'r1' && rec.correct === 1);
  await assert.rejects(ctx.S('e1', {}, { id: 'r1' }, '9000000000'), /online test juda nahi/);
  await assert.rejects(ctx.S('e1', { linkedTestId: 'gone' }, { id: 'r1' }, '9000000000'), /nahi mila/);
  console.log('v481 omr sync checks passed.');
})().catch((e) => { console.error(e); process.exitCode = 1; });
