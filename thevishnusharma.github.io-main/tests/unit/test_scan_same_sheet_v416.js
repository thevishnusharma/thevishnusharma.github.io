// v416: after Save the scanner must tell "same sheet still under camera" from "next sheet placed at the same spot".
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'exam-manager.js'), 'utf8');
function grab(name) { const st = src.indexOf('function ' + name + '('); assert.ok(st >= 0, name); let i = src.indexOf('{', st), d = 0, q = null, esc = false;
  for (; i < src.length; i++) { const c = src[i]; if (q) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === q) q = null; continue; } if (c === '"' || c === "'" || c === '`') { q = c; continue; } if (c === '{') d++; else if (c === '}') { d--; if (d === 0) return src.slice(st, i + 1); } } throw new Error(name); }
const s0 = src.indexOf('const O={width:1203'), s1 = src.indexOf(',re=e=>', s0);
const code = ['const Q=["A","B","C","D","E"],q=["A","B","C","D"];', src.slice(s0, s1) + ';', 'const wn=["top-left","top-right","bottom-left","bottom-right"];', 'let _fpKey="",_fpPts=null;',
  ...['Ua', 'Ka', 'Jn', 'Wt', '_fpPoints', '_fpVec', '_fpSim', '_sigOf'].map(grab), 'this.api={O,Wt,_fpVec,_fpSim,_sigOf,et,Ka,Jn};'].join('\n');
const ctx = { Math, Float32Array, Uint8ClampedArray, Array, Object, JSON, String, isFinite }; vm.createContext(ctx); vm.runInContext(code, ctx); const A = ctx.api;
let fail = 0; const T = (n, ok, i) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (i ? '  ' + i : '')); if (!ok) fail++; };
let seed = 1; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296; const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.7;
const exam = { questions: 100, sets: 1, rollDigits: 2, includeRollNumber: true, scanIgnoreSet: false }, map = A.Wt(exam);
function makeSheet(sd, blank) { seed = sd; const marks = []; if (!blank) { map.rollColumns.forEach(c => marks.push(c[Math.floor(rnd() * 10)])); Object.keys(map.questionBubbles).forEach(k => { if (rnd() < .92) marks.push(map.questionBubbles[k][Math.floor(rnd() * 4)]); }); }
  const rings = []; map.setBubbles.forEach(b => rings.push(b)); map.rollColumns.forEach(c => c.forEach(b => rings.push(b))); Object.keys(map.questionBubbles).forEach(k => map.questionBubbles[k].forEach(b => rings.push(b))); return { marks, rings }; }
function frame(sheet, quad, cond, sd) { seed = sd; const W = 720, H = 960, data = new Uint8ClampedArray(W * H * 4); const sp = [A.et['top-left'], A.et['top-right'], A.et['bottom-left'], A.et['bottom-right']]; const Hi = A.Ka(quad, sp);
  const ms = new Set(sheet.marks.map(b => b.x + ',' + b.y)), rm = new Map(); sheet.rings.forEach(b => rm.set(Math.round(b.x / 30) + ',' + Math.round(b.y / 30), b));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = A.Jn(Hi, x, y); let refl = 1; const kx = Math.round(p.x / 30), ky = Math.round(p.y / 30);
    for (let dx = -1; dx <= 1 && refl === 1; dx++) for (let dy = -1; dy <= 1; dy++) { const b = rm.get((kx + dx) + ',' + (ky + dy)); if (!b) continue; const d = Math.hypot(p.x - b.x, p.y - b.y); if (ms.has(b.x + ',' + b.y) && d < 10) { refl = .15; break; } if (Math.abs(d - 11) < 1.4) refl = Math.min(refl, .4); }
    const v = Math.max(0, Math.min(255, cond.black + (cond.white * (1 - cond.grad * (x / W)) - cond.black) * refl + gauss() * cond.noise)), j = (y * W + x) * 4; data[j] = data[j + 1] = data[j + 2] = v; data[j + 3] = 255; } return data; }
const quad = [{ x: 70, y: 100 }, { x: 650, y: 92 }, { x: 80, y: 880 }, { x: 660, y: 872 }], cvOf = q => ({ 'top-left': q[0], 'top-right': q[1], 'bottom-left': q[2], 'bottom-right': q[3] });
const jit = (q, k) => q.map((p, i) => ({ x: p.x + Math.sin(k + i) * 1.8, y: p.y + Math.cos(k * 2 + i) * 1.8 }));
for (const [name, c] of [['bright', { white: 215, black: 6, noise: 3, grad: .1 }], ['dark & noisy', { white: 95, black: 12, noise: 11, grad: .3 }]]) {
  let minSame = 9, maxDiff = -9;
  for (let t = 0; t < 4; t++) { const S1 = makeSheet(100 + t), S2 = makeSheet(500 + t), fp = A._fpVec(cvOf(quad), 1, 720, 960, frame(S1, quad, c, 7 + t), exam);
    const q2 = jit(quad, t + 1); minSame = Math.min(minSame, A._fpSim(fp, A._fpVec(cvOf(q2), 1, 720, 960, frame(S1, q2, c, 70 + t), exam)));
    maxDiff = Math.max(maxDiff, A._fpSim(fp, A._fpVec(cvOf(quad), 1, 720, 960, frame(S2, quad, c, 170 + t), exam))); }
  T(name + ': same sheet (moved ~2px) => similarity >= 0.65', minSame >= .65, minSame.toFixed(2));
  T(name + ': NEW sheet at the same spot => similarity < 0.4', maxDiff < .4, maxDiff.toFixed(2));
}
const B = makeSheet(1, true), db = frame(B, quad, { white: 215, black: 6, noise: 3, grad: .1 }, 3);
T('blank sheet => unknown (null), falls back to timer', A._fpSim(A._fpVec(cvOf(quad), 1, 720, 960, db, exam), A._fpVec(cvOf(quad), 1, 720, 960, db, exam)) === null);
T('_sigOf: needs full roll + answers', A._sigOf({ roll: '12', answers: { 1: 0, 2: 1, 3: 2, 4: 3, 5: 0 } }) !== '' && A._sigOf({ roll: '1?', answers: { 1: 0, 2: 1, 3: 2, 4: 3, 5: 0 } }) === '' && A._sigOf({ roll: '', answers: {} }) === '');
process.exit(fail ? 1 : 0);
