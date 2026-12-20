// v467: asaan Hindi error alerts (dedupe + function/institute) + Bulk "AI guide" examples + math-latex fix
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..', '..');

async function errorReporter() {
  const posts = [], st = new Map();
  const window = { VS_CONFIG: { version: 't', build: '1' }, addEventListener() {} };
  const ctx = { window, document: { getElementById() { return null; }, addEventListener() {} }, navigator: { onLine: true, userAgent: 'ua' },
    location: { hash: '', pathname: '/', hostname: 'example.test' },
    localStorage: { getItem: k => st.has(k) ? st.get(k) : null, setItem: (k, v) => st.set(k, v), removeItem: k => st.delete(k) },
    fetch: (u, o) => { posts.push(JSON.parse(o.body)); return Promise.resolve({ ok: true }); },
    console: { warn() {}, log() {}, error() {} }, setTimeout() { return 1; }, clearTimeout() {}, Date, Promise, Map, Object, Array, String, Math, JSON,
    getStudentSession: () => ({ instituteId: 'i1', instituteName: 'Sunrise Classes' }) };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'error-reporter.js'), 'utf8'), ctx);
  const A = window.VSAlert;
  for (const ts of ['01:48:26.972', '01:48:22.057', '01:48:18.074'])   // same error, only timestamp differs -> ONE alert
    A.report('firebase', '[2026-12-20T' + ts + 'Z] @firebase/app-check: appCheck/recaptcha-error: AppCheck: ReCAPTCHA error. (appCheck/recaptcha-error).');
  A.report('promise', 'cancelled');                                   // same cause as recaptcha -> suppressed
  A.report('save', 'Write reject: permission-denied', { ctx: 'op=set path=students/{id}/progress', stack: 'Error\n    at saveProgress (https://h/script.js?v=5:55:3)' }, 'error');
  await Promise.resolve(); await Promise.resolve();
  assert.strictEqual(posts.length, 2, 'recaptcha flood must collapse to 1 + 1 write alert, got ' + posts.length);
  const rc = posts[0], wr = posts[1];
  assert.ok(/reCAPTCHA/.test(rc.title) && rc.why.includes('example.test') && rc.fn.includes('firebase-config.js') && rc.iname === 'Sunrise Classes');
  assert.ok(!/2026-12-20T/.test(rc.raw), 'timestamp must be stripped');
  assert.ok(wr.what.includes('students/{id}/progress') && wr.fn.includes('saveProgress()') && wr.fn.includes('script.js'));
}

function bulkGuide() {
  const src = fs.readFileSync(path.join(root, 'inline', 'index-inline-07.js'), 'utf8');
  const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
  const code = cut('function isMathSubjectName', 'function renderMathIn') + cut('function parseBulkQuestions', 'function bulkLog') + cut('function csvEscapeBulk', 'let bulkSelectedImages') +
    ';this.P=parseBulkQuestions;this.C=tryParseAsCSV;this.F=autoFormatMathFields;this.T=autoFormatMathText;this.G=BULK_AI_GUIDE_TEXT;';
  const ctx = { window: {} }; vm.createContext(ctx);
  vm.runInContext(code + '\nvar BULK_AI_GUIDE_TEXT=' + JSON.stringify(src.match(/var BULK_AI_GUIDE_TEXT = (".*");/)[1] ? JSON.parse(src.match(/var BULK_AI_GUIDE_TEXT = (".*");/)[1]) : '') + ';this.G=BULK_AI_GUIDE_TEXT;', ctx);
  const block = ctx.G.split('```')[1];
  const qs = ctx.C(block) || ctx.P(block);
  assert.strictEqual(qs.length, 3); assert.strictEqual(qs.map(q => q.qType).join(), 'mcq,mcq,subjective');
  assert.strictEqual(qs[0].answer, 1); assert.strictEqual(qs[2].marks, 3);
  // clean LaTeX with Hindi BETWEEN two formulas must survive the Math auto-formatter
  const t = 'यदि \\(x + \\frac{1}{x} = 3\\) है, तो \\(x^{2}\\) का मान क्या होगा?';
  assert.strictEqual(ctx.T(t), t);
  assert.strictEqual(ctx.T('x² + 3x = 5 का मान'), '\\(x^{2} + 3x = 5\\) का मान');
}

errorReporter().then(() => { bulkGuide(); console.log('v467 readable errors + bulk guide checks passed.'); }).catch(e => { console.error(e); process.exitCode = 1; });
