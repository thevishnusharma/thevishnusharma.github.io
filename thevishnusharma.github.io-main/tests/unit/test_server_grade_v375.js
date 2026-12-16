// v375 — Worker server-side grading. Run: node tests/unit/test_server_grade_v375.js
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(__dirname + '/../../push-worker/worker.js', 'utf8');
const m = src.match(/const EX_MAX_Q[\s\S]*?\nasync function exLoadQuestions/);
assert(m, 'grade block not found');
const gradeExam = new Function(m[0].replace(/\nasync function exLoadQuestions$/, '') + '\nreturn gradeExam;')();
const T = { marksPerQuestion: 4, negativeEnabled: true, negativeMarks: 1 };
const Q = [{ answer: 1 }, { answer: 2 }, { answer: 0 }, { qType: 'subjective' }];
let r = gradeExam(T, Q, [1, 0, null, 'abc']);
assert.strictEqual(r.score, 3); assert.strictEqual(r.correct, 1); assert.strictEqual(r.wrong, 1); assert.strictEqual(r.pendingSubjective, 1);
r = gradeExam(T, Q, [1, 99, '9', null]);               // 99 aur 7 galat range -> unattempted
assert.strictEqual(r.score, 4); assert.strictEqual(r.wrong, 0);
r = gradeExam({ marksPerQuestion: 2, attemptLimit: 1 }, [{ answer: 0 }, { answer: 0 }], [0, 0]);
assert.strictEqual(r.score, 2); assert.strictEqual(r.extraNotCounted, 1); assert.strictEqual(r.maxScore, 2);
r = gradeExam({ marksPerQuestion: 2, sections: [{ title: 'S', marksPerQuestion: 5 }] }, [{ answer: 0, section: 'S' }], [0]);
assert.strictEqual(r.score, 5);
r = gradeExam(T, Q, [1, 2, 0, 'x']); r.score = 999;     // tamper: client ka score bheja bhi ho to Worker ignore karta hai (sirf answers lete hain)
assert(r.details.every((d) => d.marksAwarded <= 4));
console.log('server grade v375: OK');

// v376 — answer key hiding helpers
const m2 = src.match(/const EX_HIDE[\s\S]*?function exStrip[^\n]*\n/);
const exStrip = new Function(m2[0] + '\nreturn exStrip;')();
const stripped = exStrip({ textEN: 'q', optionsEN: ['a'], answer: 1, explanationEN: 'x', explanationHI: 'y', explanation: 'z', section: 'S' });
assert(!('answer' in stripped) && !('explanationEN' in stripped) && !('explanationHI' in stripped) && !('explanation' in stripped));
assert.strictEqual(stripped.textEN, 'q'); assert.strictEqual(stripped.section, 'S');
const m3 = src.match(/function exTsStamp[\s\S]*?\n}\n/);
const exTsStamp = new Function(m3[0] + '\nreturn exTsStamp;')();
// client stamp = seconds.nanos.chunk ; Firestore REST timestamp "2026-11-30T03:01:02.005000Z" -> seconds 1796007662, nanos 5000000
const secs = Math.floor(Date.parse('2026-11-30T03:01:02Z') / 1000);
assert.strictEqual(exTsStamp('2026-11-30T03:01:02.005000Z'), secs + '.5000000');
assert.strictEqual(exTsStamp('2026-11-30T03:01:02Z'), secs + '.0');
assert.strictEqual(exTsStamp('2026-11-30T03:01:02.123456789Z'), secs + '.123456789');
console.log('answer key hiding v376: OK');
