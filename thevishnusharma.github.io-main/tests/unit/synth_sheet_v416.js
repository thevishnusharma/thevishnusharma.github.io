// v416 test helper: loads the REAL grading functions from exam-manager.js and renders synthetic warped OMR sheets
// (bubbles, noise, shadow, pencil/erasure) so dark-light accuracy can be regression-tested.
// Real exam-manager.js grading functions, run on synthetic warped sheets under different lighting.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const ROOT = path.join(__dirname, '..', '..');
function load(file) {
  const src = fs.readFileSync(path.join(ROOT, file || 'exam-manager.js'), 'utf8');
  function grab(name) {
    const start = src.indexOf('function ' + name + '(');
    assert.ok(start >= 0, 'function not found: ' + name);
    let i = src.indexOf('{', start), d = 0, inStr = null, esc = false;
    for (; i < src.length; i++) {
      const c = src[i];
      if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === inStr) inStr = null; continue; }
      if (c === '"' || c === "'" || c === '`') { inStr = c; continue; }
      if (c === '{') d++; else if (c === '}') { d--; if (d === 0) return src.slice(start, i + 1); }
    }
    throw new Error('unbalanced ' + name);
  }
  const s0 = src.indexOf('const O={width:1203'); const s1 = src.indexOf(',re=e=>', s0);
  const layout = src.slice(s0, s1) + ';';
  const k0 = src.indexOf('const Ya=42,'); const k1 = src.indexOf(';', k0) + 1;
  const consts = src.slice(k0, k1);
  const ctx = { __dbg: [], Math, Float32Array, Float64Array, Uint8Array, Uint8ClampedArray, Int32Array, Array, Object, Number, isFinite, console };
  vm.createContext(ctx);
  const code = ['const Q=["A","B","C","D","E"],q=["A","B","C","D"];', layout, consts,
    ...['bt', 'Xa', 'Qa', 'Wt', 'yn', 'aa', 'sn', 'on', 'ln', 'Xt', 'Ha', '_dnEst', '_dnPlan', '_dnBlur', '_paperAt'].filter(n=>src.indexOf('function '+n+'(')>=0).map(n=>{let t=grab(n); if(n==='ln'&&false){const a=',S=E=>E.broad>E.markThreshold'; if(!t.includes(a)) throw new Error('dbg anchor'); t=t.replace(a,',_dbg=(__dbg.push(b)),S=E=>E.broad>E.markThreshold');} return t;}), 'function Ze(e,s){return e.__key||[]}'].join('\n');
  vm.runInContext(code + '\nthis.__api={ln,Xt,Wt,O,qe,Be,D,we,ne,Q,q,aa,on,dbg:__dbg};', ctx);
  return ctx.__api;
}


// Synthetic WARPED sheet (1203x1536 gray) + ground truth, with lighting / noise / ink variations.
let seed = 1; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.7;
function setSeed(s) { seed = s >>> 0 || 1; }
function render(api, exam, cond) {
  const { O, qe, Be, Wt } = api, W = O.width, H = O.height;
  const g = new Float32Array(W * H).fill(1); // reflectance 0..1, 1 = paper
  const disk = (cx, cy, r, v) => { for (let y = Math.max(0, Math.floor(cy - r - 1)); y <= Math.min(H - 1, Math.ceil(cy + r + 1)); y++) for (let x = Math.max(0, Math.floor(cx - r - 1)); x <= Math.min(W - 1, Math.ceil(cx + r + 1)); x++) { const d = Math.hypot(x - cx, y - cy); if (d <= r) g[y * W + x] = Math.min(g[y * W + x], v); else if (d <= r + 1) g[y * W + x] = Math.min(g[y * W + x], 1 - (1 - v) * (r + 1 - d)); } };
  const ring = (cx, cy, r, th, v) => { for (let y = Math.floor(cy - r - 2); y <= Math.ceil(cy + r + 2); y++) for (let x = Math.floor(cx - r - 2); x <= Math.ceil(cx + r + 2); x++) { if (x < 0 || y < 0 || x >= W || y >= H) continue; const d = Math.abs(Math.hypot(x - cx, y - cy) - r); if (d < th) g[y * W + x] = Math.min(g[y * W + x], 1 - (1 - v) * Math.min(1, th - d)); } };
  const rect = (x, y, w, hh, v) => { for (let j = y; j < y + hh; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < W && j < H) g[j * W + i] = Math.min(g[j * W + i], v); };
  // registration squares
  Be.forEach(y => qe.forEach(x => rect(x, y, 20, 20, 0.04)));
  const map = Wt(exam);
  const truth = { set: null, roll: [], ans: {}, multi: {} };
  const allB = [];
  map.setBubbles.forEach(b => allB.push(b)); map.rollColumns.forEach(c => c.forEach(b => allB.push(b)));
  Object.values(map.questionBubbles).forEach(r => r.forEach(b => allB.push(b)));
  allB.forEach(b => { ring(b.x, b.y, 11, 1.7, 0.2); });
  // text-ish glyphs left of each question row (question numbers) + option letters above groups
  Object.keys(map.questionBubbles).forEach(k => { const r = map.questionBubbles[k]; const x0 = r[0].x - 38, y0 = r[0].y; for (let i = 0; i < 2; i++) rect(x0 + i * 9, y0 - 5, 6, 10, 0.25); });
  // fill marks
  const inkFor = () => { const t = cond.ink; // reflectance of the mark
    if (t === 'mix') { const u = rnd(); return u < .6 ? 0.1 + rnd() * .12 : u < .85 ? 0.22 + rnd() * .12 : 0.34 + rnd() * .14; }
    return t + rnd() * .05; };
  const mark = (b) => { const v = inkFor(); const rr = 8 + rnd() * 3; const full = rnd() < .85; const ox = (rnd() - .5) * 3, oy = (rnd() - .5) * 3;
    if (full) disk(b.x + ox, b.y + oy, rr, v); else { // sloppy partial fill / tick
      disk(b.x + ox, b.y + oy, rr * 0.62, v); for (let k = 0; k < 6; k++) disk(b.x + (rnd() - .5) * 12, b.y + (rnd() - .5) * 12, 2.2, v); } };
  // set
  if (map.setBubbles.length) { const i = Math.floor(rnd() * map.setBubbles.length); truth.set = map.setBubbles[i].letter; mark(map.setBubbles[i]); }
  map.rollColumns.forEach((col, ci) => { const d = Math.floor(rnd() * 10); truth.roll.push(d); mark(col[d]); });
  Object.keys(map.questionBubbles).forEach(k => { const r = map.questionBubbles[k]; const u = rnd();
    if (u < 0.08) { truth.ans[k] = null; } else if (u < 0.105) { const a = Math.floor(rnd() * 4); let b2 = Math.floor(rnd() * 4); if (b2 === a) b2 = (a + 1) % 4; truth.ans[k] = 'multi'; mark(r[a]); mark(r[b2]); }
    else { const a = Math.floor(rnd() * 4); truth.ans[k] = a; mark(r[a]); if (cond.erased && rnd() < .06) { const e = (a + 1 + Math.floor(rnd() * 3)) % 4; disk(r[e].x, r[e].y, 8, 0.78 + rnd() * .1); } } });
  // lighting field (multiplicative) + shadow + vignette
  const out = new Float32Array(W * H);
  const sh = cond.shadow || 0, ang = rnd() * 6.28, sx = rnd() * W, sy = rnd() * H;
  const bl = cond.black || 0; // sensor black level
  const blurR = cond.blur || 0;
  let src = g;
  if (blurR > 0) { const t = new Float32Array(W * H); const k = blurR; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, n = 0; for (let i = -k; i <= k; i++) { const xx = x + i; if (xx >= 0 && xx < W) { s += g[y * W + xx]; n++; } } t[y * W + x] = s / n; } const t2 = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, n = 0; for (let i = -k; i <= k; i++) { const yy = y + i; if (yy >= 0 && yy < H) { s += t[yy * W + x]; n++; } } t2[y * W + x] = s / n; } src = t2; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const grad = 1 - (cond.grad || 0) * ((x * Math.cos(ang) + y * Math.sin(ang)) / Math.hypot(W, H) + .5);
    const shd = sh ? 1 - sh * Math.max(0, 1 - Math.hypot(x - sx, y - sy) / 520) : 1;
    const white = cond.white * grad * shd;
    let v = bl + (white - bl) * src[y * W + x];
    v += gauss() * cond.noise * (0.6 + 0.4 * (v / 255));
    out[y * W + x] = Math.max(0, Math.min(255, v));
  }
  return { gray: out, truth, map };
}
function canvasOf(gray, O) { return { width: O.width, height: O.height, getContext: () => ({ getImageData: (x, y, w, hh) => { const d = new Uint8ClampedArray(w * hh * 4); for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) { const v = gray[(y + j) * O.width + (x + i)], k = (j * w + i) * 4; d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255; } return { data: d }; } }) }; }
function score(api, res, truth) {
  const out = { q: 0, wrongMark: 0, falseBlank: 0, falseMark: 0, multiMiss: 0, multiOk: 0, flagged: 0, flaggedWrong: 0, hardErr: 0, rollOk: 0, setOk: 0, roll: truth.roll.join('') };
  Object.keys(truth.ans).forEach(k => { const t = truth.ans[k], a = res.answers[k], fl = res.answerFlags[k]; out.q++;
    if (fl) out.flagged++;
    let ok;
    if (t === 'multi') { ok = fl === 'multi'; ok ? out.multiOk++ : out.multiMiss++; }
    else if (t === null) { ok = a === null; if (!ok) out.falseMark++; }
    else { ok = a === t && fl !== 'multi'; if (!ok) { if (a === null) out.falseBlank++; else out.wrongMark++; } }
    if (!ok) { out.hardErr++; if (fl) out.flaggedWrong++; } });
  out.rollOk = res.roll === truth.roll.join('') ? 1 : 0; out.setOk = (truth.set === null || res.setLetter === truth.set) ? 1 : 0;
  return out;
}
module.exports = { load, render, canvasOf, score, setSeed };
