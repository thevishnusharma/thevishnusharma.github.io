// Manifest me har group ke liye chapter index (valid sawal ke hisaab se) jodta hai. Chunks ko chhedta nahi.
// Usage: node scripts/add-chapter-index.js   (split-question-bank.js ke baad bhi chalta hai)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), mf = path.join(ROOT, 'question-bank', 'manifest.json');
const m = JSON.parse(fs.readFileSync(mf, 'utf8'));
const valid = (q) => { const t = q.text || q.textEN || q.textHI, o = q.options || q.optionsEN || q.optionsHI; return q.qType === 'subjective' ? !!t : !!(t && Array.isArray(o) && o.length >= 4 && o.slice(0, 4).every(Boolean) && Number.isFinite(Number(q.answer))); };
for (const g of m.groups) {
  const arr = JSON.parse(fs.readFileSync(path.join(ROOT, g.url.replace(/^\//, '')), 'utf8')), c = new Map();
  for (const q of arr) { const ch = String(q.chapter || '').trim(); if (ch && valid(q)) c.set(ch, (c.get(ch) || 0) + 1); }
  g.chapters = Array.from(c.entries());
}
fs.writeFileSync(mf, JSON.stringify(m, null, 2) + '\n');
console.log('chapters added:', m.groups.map((g) => g.subject + ':' + g.chapters.length).join(', '));
