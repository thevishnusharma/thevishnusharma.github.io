// Public repo guard: asli secret commit hua to CI fail. (Firebase web apiKey "AIza..." public hoti hai, isliye list me nahi.)
const assert = require('assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const BAD = { 'Razorpay key': /rzp_(live|test)_[A-Za-z0-9]{14}/, 'GitHub token': /gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{60,}/,
  'Private key': /-----BEGIN (RSA |EC )?PRIVATE KEY-----(\\n|\s)*[A-Za-z0-9+/]{40}/, 'AI key': /\bsk-(proj-|ant-)?[A-Za-z0-9_-]{40,}|\bgsk_[A-Za-z0-9]{40,}/,
  'Telegram bot token': /\b\d{8,10}:AA[A-Za-z0-9_-]{33}\b/, 'Worker secret value': /\b(RZP_KEY_SECRET|RZP_WEBHOOK_SECRET)\s*=\s*["']?[A-Za-z0-9]{12,}/ };
const found = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', 'tests', 'www', 'android'].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    if (/\.(jks|keystore|p12|pfx|pem)$|^(\.env|\.dev\.vars|google-services\.json|service-?account.*\.json)$/i.test(e.name)) found.push('secret file: ' + path.relative(root, p));
    if (fs.statSync(p).size > 8e6) continue;
    const s = fs.readFileSync(p, 'utf8');
    for (const [name, re] of Object.entries(BAD)) if (re.test(s)) found.push(name + ': ' + path.relative(root, p));
  }
})(root);
// Google "AIza" key: sirf firebase-config.js wali web key allowed; koi doosri key repo me aayi to fail
const appKey = (fs.readFileSync(path.join(root, 'firebase-config.js'), 'utf8').match(/AIza[0-9A-Za-z_-]{35}/) || [''])[0];
(function walk2(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', 'tests', 'www', 'android'].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { walk2(p); continue; }
    if (fs.statSync(p).size > 8e6) continue;
    for (const k of fs.readFileSync(p, 'utf8').match(/AIza[0-9A-Za-z_-]{35}/g) || []) if (k !== appKey) found.push('unknown Google API key: ' + path.relative(root, p));
  }
})(root);
assert.strictEqual(found.length, 0, 'Public repo me secret mila:\n' + found.join('\n'));
console.log('no-secrets check passed.');
