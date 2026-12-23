// v477: test edit/save karne par purane fields nahi mitne chahiye
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'script.js'), 'utf8');
const a = src.indexOf('function keepExistingFields'), b = src.indexOf('async function saveAsDraft');
const ctx = {}; vm.createContext(ctx); vm.runInContext(src.slice(a, b) + ';this.k=keepExistingFields;', ctx);
const old = { title: 'A', instructions: 'x', maxMarks: 100, qSets: { A: 1 }, chunkCount: 2, questions: [{ id: '1', text: 'q' }] };
const same = ctx.k(old, { title: 'B', questions: [{ id: '1', text: 'q' }] });
assert.ok(same.title === 'B' && same.instructions === 'x' && same.maxMarks === 100 && same.qSets && !('chunkCount' in same));
const changed = ctx.k(old, { title: 'B', questions: [{ id: '2', text: 'z' }] });
assert.ok(!changed.qSets && changed.instructions === 'x', 'questions badle to purane sets hatao');
assert.strictEqual(ctx.k(null, old), old);
assert.ok(src.includes('keepExistingFields(editingTestId&&') && src.includes('m.isDraft=!1,m=keepExistingFields'));
assert.ok(/if\(await saveAsDraft\(\)!==!0\)return/.test(src));
console.log('v477 edit-keeps-fields checks passed.');
