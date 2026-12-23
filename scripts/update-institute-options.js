// GitHub "Build Institute APK" ke dropdown me registered institutes bharta hai. Worker (/institute-list, BROADCAST_SECRET) se list leta hai.
const fs = require('fs'), path = require('path');
const FILE = path.join(__dirname, '..', '.github', 'workflows', 'build-institute-apk.yml');
const clean = (s) => String(s || '').replace(/[\u0000-\u001f\u007f|${}]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
function render(yml, list) {
  const rows = list.filter((i) => /^[A-Za-z0-9_-]{1,100}$/.test(i.id))
    .map((i) => ({ id: i.id, label: (clean(i.name) || 'Bina naam') + (i.active === false ? ' (band)' : '') }))
    .sort((a, b) => a.label.localeCompare(b.label));
  if (!rows.length) return yml;   // list khaali aayi to purani list mat mitao
  const re = /([ \t]*# INSTITUTES-START\n)[\s\S]*?([ \t]*# INSTITUTES-END)/;
  if (!re.test(yml)) throw new Error('workflow me INSTITUTES marker nahi mila');
  const lines = ['-- institute chunein --'].concat(rows.map((r) => r.label + ' | ' + r.id)).map((v) => '          - ' + JSON.stringify(v) + '\n').join('');
  return yml.replace(re, (m, a, b) => a + lines + b);
}
async function main() {
  const secret = process.env.WORKER_SECRET; if (!secret) throw new Error('BROADCAST_SECRET secret nahi hai');
  const W = (process.env.WORKER_URL || 'https://vishnupush.thevishnusharmaapp.workers.dev').replace(/\/+$/, '');
  const r = await fetch(W + '/institute-list', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ secret }), signal: AbortSignal.timeout(30000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok) throw new Error('Institute list nahi mili (Worker deploy kiya?): ' + (j.error || r.status));
  const old = fs.readFileSync(FILE, 'utf8'), next = render(old, j.institutes);
  if (next !== old) fs.writeFileSync(FILE, next);
  console.log('institutes:', j.institutes.length, next !== old ? '(list update hui)' : '(koi badlav nahi)');
}
module.exports = { render };
if (require.main === module) main().catch((e) => { console.error(e.message); process.exit(1); });
