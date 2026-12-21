// v469: test publish hone se pehle Test Details (duration/marks/attempt limit) bharna zaroori
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'script.js'), 'utf8');
const a = src.indexOf('function testDetailsGate'), b = src.indexOf('async function saveDetailsAndPublish');
assert.ok(a > 0 && b > a, 'helpers present');
const alerts = [];
const els = {};
const mk = (id, v, extra) => (els[id] = Object.assign({ value: v, style: {}, scrollIntoView() {}, focus() {} }, extra || {}));
const ctx = { alert: m => alerts.push(m), setTimeout() {}, console, Number, String, Date };
ctx.$ = sel => els[sel.slice(1)] || null;
vm.createContext(ctx); vm.runInContext(src.slice(a, b), ctx);

// gate
assert.ok(ctx.testDetailsGate({ isDraft: true, minutes: 30 }).includes('Test Details'), 'draft without detailsDone is blocked');
assert.strictEqual(ctx.testDetailsGate({ isDraft: true, minutes: 30, detailsDone: true }), '');
assert.ok(ctx.testDetailsGate({ isDraft: true, minutes: 0, detailsDone: true }), 'zero minutes blocked');

// validation
const set = (o) => { mk('test-title', o.title); mk('test-minutes', o.mins); mk('test-marks', o.marks); mk('test-attempt-limit', o.lim); mk('test-attempt-all', '', { checked: !!o.all }); mk('test-start-time', ''); mk('test-end-time', ''); };
set({ title: 'T', mins: '', marks: '1', lim: '90' }); assert.strictEqual(ctx.validateTestDetails(), false); assert.ok(/Duration/.test(alerts.pop()));
set({ title: 'T', mins: '30', marks: '1', lim: '' }); assert.strictEqual(ctx.validateTestDetails(), false); assert.ok(/Attempt Limit/.test(alerts.pop()));
set({ title: 'T', mins: '30', marks: '1', lim: '', all: true }); assert.strictEqual(ctx.validateTestDetails(), true);
set({ title: 'T', mins: '30', marks: '1', lim: '90' }); assert.strictEqual(ctx.validateTestDetails(), true);
set({ title: 'T', mins: '30', marks: '0', lim: '90' }); assert.strictEqual(ctx.validateTestDetails(), false);
// publishTest really starts with the gate, and both save paths stamp detailsDone
assert.ok(/async function publishTest\(e\)\{const t=tests\[e\];if\(t\)\{const _g=testDetailsGate\(t\)/.test(src));
assert.strictEqual((src.match(/detailsDone:!0,detailsAt:Date\.now\(\)/g) || []).length, 2);
console.log('v469 publish-needs-details checks passed.');
