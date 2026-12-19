// v408 — bina-anonymous (no anonymous sign-in) registration/login wiring. Run: node tests/unit/test_anon_lockdown_v408.js
const fs = require('fs'), path = require('path'), assert = require('assert'), vm = require('vm');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
let n = 0; const t = async (name, fn) => { try { await fn(); n++; console.log('  PASS ' + name); } catch (e) { console.log('  FAIL ' + name + '\n   ' + (e.stack || e)); process.exitCode = 1; } };
const script = R('script.js');
function extract(name) { const i = script.indexOf('async function ' + name); assert.ok(i >= 0, name + ' missing'); let d = 0, j = script.indexOf('{', i); for (let k = j; k < script.length; k++) { if (script[k] === '{') d++; else if (script[k] === '}' && --d === 0) return script.slice(i, k + 1); } throw new Error('unbalanced'); }
function harness(over = {}) {
  const log = { alerts: [], panels: [], sessions: [], modes: [], registered: [], logins: [], remembered: [], serials: [] };
  const g = {
    window: { VS_CONFIG: { termsVersion: 'tv1' }, VSKey: { on: () => true, compose: (i, p) => i + '__' + p, remember: (i) => log.remembered.push(i) }, VishnuIdCard: { getOrAssignStudentSerial: (db, i, k) => { log.serials.push([i, k]); return Promise.resolve(); } } },
    alert: (m) => log.alerts.push(String(m)), showStudentAuthPanel: (p) => log.panels.push(p), setStudentSession: (s) => log.sessions.push(s), showMode: (m) => log.modes.push(m), watchStudentAccountStatus: () => {}, getDB: () => ({}),
    VSAuth: { register: async (...a) => { log.registered.push(a); if (over.register) return over.register(...a); return { ok: true }; }, login: async (...a) => { log.logins.push(a); if (over.login) return over.login(...a); return { mobile: a[2] + '__' + a[0], name: 'X' }; } },
  };
  g.VSKey = g.window.VSKey; vm.createContext(g); vm.runInContext(extract('_registerViaWorker') + '\nthis.f=_registerViaWorker;', g);
  return { run: (x) => g.f(Object.assign({ name: 'Ravi', phone: '9876543210', password: 'Secret#77', pin: '4321', inst: 'inst_A', classId: 'class_10', ageGroup: 'adult', guardianName: '', guardianMobile: '', joinCode: 'ABC123' }, x)), log };
}
(async () => {
  await t('config: anonymousAuth is false and serverAuth stays true', () => { const c = R('app-config.js'); assert.ok(/anonymousAuth:\s*false/.test(c)); assert.ok(/serverAuth:\s*true/.test(c)); });
  await t('rules: anonLockdown is DEFAULT ON (missing config/privacy or missing field => locked); only explicit false opens it', () => {
    const r = R('firestore.rules'); assert.ok(/function anonLockdownOn\(\)\s*\{\s*return !exists\([\s\S]*?config\/privacy\) \|\|[\s\S]*?get\('anonLockdown', true\) != false/.test(r)); assert.ok(r.includes("!anonLockdownOn()"));
  });
  await t('register page + login dropdown load institutes from the Worker (not Firestore) when serverAuth is ON', () => {
    assert.ok(/async function _fetchRegisterInstitutes\(db\)\{if\(window\.VSAuth&&VSAuth\.enabled\(\)\)return await VSAuth\.institutes\(\)/.test(script));
    assert.ok(!/\(await t\.collection\("institutes"\)\.where\("active","==",!0\)\.get\(\)\)/.test(script), 'direct Firestore institutes query removed from register');
    const sk = R('vs-key.js'); assert.ok(sk.includes('window.VSAuth.institutes()'));
  });
  await t('registerStudent: serverAuth branch runs BEFORE any Firestore read/write and does not touch instituteJoinCodeChecks', () => {
    const rs = extract('registerStudent'), a = rs.indexOf('_registerViaWorker('), b = rs.indexOf('VSKey.registerKey'), c = rs.indexOf('instituteJoinCodeChecks');
    assert.ok(a > 0 && a < b && a < c, 'worker branch must come first');
  });
  await t('register -> login -> student session (key = inst__mobile), join code + profile go to the Worker', async () => {
    const h = harness(); await h.run({});
    const [key, pw, pin, inst, extra] = h.log.registered[0]; assert.strictEqual(key, 'inst_A__9876543210'); assert.strictEqual(inst, 'inst_A'); assert.strictEqual(extra.joinCode, 'ABC123');
    assert.deepStrictEqual({ name: extra.profile.name, classId: extra.profile.classId, ageGroup: extra.profile.ageGroup, termsAccepted: extra.profile.termsAccepted, guardianConsent: extra.profile.guardianConsent, consentVersion: extra.profile.consentVersion }, { name: 'Ravi', classId: 'class_10', ageGroup: 'adult', termsAccepted: true, guardianConsent: true, consentVersion: 'tv1' });
    assert.deepStrictEqual(h.log.logins[0], ['9876543210', 'Secret#77', 'inst_A']);
    assert.strictEqual(h.log.sessions[0].mobile, 'inst_A__9876543210'); assert.strictEqual(h.log.sessions[0].phone, '9876543210'); assert.deepStrictEqual(h.log.modes, ['student']); assert.deepStrictEqual(h.log.serials, [['inst_A', 'inst_A__9876543210']]);
  });
  await t('minor: guardian details are sent', async () => { const h = harness(); await h.run({ ageGroup: 'minor', guardianName: 'Papa', guardianMobile: '9811111111' }); const p = h.log.registered[0][4].profile; assert.strictEqual(p.guardianName, 'Papa'); assert.strictEqual(p.guardianMobile, '9811111111'); });
  await t('Worker refuses (wrong join code / full institute): message shown, NO login, NO session', async () => {
    const h = harness({ register: async () => { throw new Error('Incorrect Institute Join Code.'); } }); await h.run({});
    assert.ok(h.log.alerts[0].includes('Incorrect Institute Join Code.')); assert.strictEqual(h.log.logins.length, 0); assert.strictEqual(h.log.sessions.length, 0);
  });
  await t('already registered + same password (retry after a lost response): signs in instead of failing', async () => {
    const h = harness({ register: async () => { throw new Error('Is mobile number par account pehle se bana hua hai. Login karein.'); } }); await h.run({});
    assert.strictEqual(h.log.sessions.length, 1); assert.strictEqual(h.log.alerts.length, 0);
  });
  await t('already registered + different password: tells the user to log in, opens the login panel, no session', async () => {
    const h = harness({ register: async () => { throw new Error('account pehle se bana hua hai'); }, login: async () => { throw new Error('bad'); } }); await h.run({});
    assert.deepStrictEqual(h.log.panels, ['login']); assert.strictEqual(h.log.sessions.length, 0);
  });
  await t('registered but login step fails (e.g. OTP cancelled): user is told and sent to login — never dropped into the student screen unauthenticated', async () => {
    const h = harness({ login: async () => { throw new Error('Email verification poori nahi hui'); } }); await h.run({});
    assert.deepStrictEqual(h.log.panels, ['login']); assert.strictEqual(h.log.sessions.length, 0); assert.deepStrictEqual(h.log.modes, []);
  });
  await t('stale student session guard: only active when anonymousAuth === false and serverAuth ON', () => {
    assert.ok(/function _guardStaleStudentSession\(\)\{try\{const v=window\.vishnuFirebase,st=v&&\(v\.apps&&v\.apps\.student\|\|v\);if\(!st\|\|!st\.authReady\|\|\(window\.VS_CONFIG\|\|\{\}\)\.anonymousAuth!==!1\|\|!\(window\.VSAuth&&VSAuth\.enabled\(\)\)\)return;/.test(script));
    assert.ok(script.includes('function init(){_guardStaleStudentSession(),_guardStaleAdminSession(),'));
  });
  await t('owner Security Center: checkbox markup is built with correct precedence and lists anonLockdown', () => {
    const o = R('owner-ui.js'); assert.ok(o.includes('["anonLockdown"')); assert.ok(o.includes(`+ ((cur[s[0]] === undefined ? (s[3] !== false) : cur[s[0]] === true) ? "checked" : "") +`));
  });
  console.log('\n' + n + ' passed');
})();
