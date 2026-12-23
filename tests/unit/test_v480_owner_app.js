// v480: Owner APK me owner-app.html ki saari files jayein; version grouping
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), cp = require('child_process');
const root = path.join(__dirname, '..', '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'own-'));
fs.cpSync(root, tmp, { recursive: true, filter: (p) => !/node_modules|\.git$|[\\/]tests[\\/]/.test(p) });
cp.execFileSync(process.execPath, [path.join(tmp, 'scripts', 'build-www.js')], { cwd: tmp, env: { ...process.env, OWNER_APP: '1' }, stdio: 'ignore' });
const html = fs.readFileSync(path.join(root, 'owner-app.html'), 'utf8');
for (const m of html.matchAll(/(?:src|href)="(?!https?:|\/\/|#|data:|mailto:)([^"?#]+\.(?:js|css))[^"]*"/g)) assert.ok(fs.existsSync(path.join(tmp, 'www', m[1].replace(/^\.?\//, ''))), 'Owner APK me nahi gayi: ' + m[1]);
fs.rmSync(tmp, { recursive: true, force: true });
const window = {}; vm.runInNewContext(fs.readFileSync(path.join(root, 'owner-versions.js'), 'utf8'), { window, document: { readyState: 'complete', getElementById: () => null } });
const g = window.VSOwnerVersions.group([{ instituteId: 'a', build: 480, upAt: 50, lastSeen: { toMillis: () => 9 } }, { instituteId: 'a', build: 480, upAt: 20 }, { instituteId: 'a' }, {}]);
assert.strictEqual(g.a[480].n, 2); assert.strictEqual(g.a[480].since, 20); assert.strictEqual(g.a[0].n, 1);
console.log('v480 owner app checks passed.');
