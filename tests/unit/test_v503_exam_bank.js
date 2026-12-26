// v503 — exam submit (attemptId ke saath/bina) aur shared bank publish/read, signed token ke saath
const assert = require('assert'), crypto = require('crypto'), fs = require('fs'), os = require('os'), path = require('path'), { pathToFileURL } = require('url');
const pem = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' });
const fb = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }), jwk = { ...fb.publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' };
const SA = { project_id: 'demo', client_email: 'sa@demo.iam.gserviceaccount.com', private_key: pem };
const v = (x) => typeof x === 'string' ? { stringValue: x } : typeof x === 'number' ? { integerValue: String(x) } : typeof x === 'boolean' ? { booleanValue: x }
  : Array.isArray(x) ? { arrayValue: { values: x.map(v) } } : { mapValue: { fields: f(x) } };
const f = (o) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, v(x)]));
const docs = { 'students/9000000001': { name: 'S', instituteId: 'inst_A' }, 'tests/t1': { instituteId: 'inst_A', title: 'T', minutes: 10, questions: [{ text: 'q', options: ['a', 'b', 'c', 'd'], ans: 1 }] }, 'admins/other%40x.com': { active: true, instituteId: 'inst_B' } };
const saved = new Set();
global.fetch = async (url, init = {}) => {
  url = String(url);
  if (url.includes('/jwk')) return new Response(JSON.stringify({ keys: [jwk] }));
  if (url.includes('oauth2')) return new Response(JSON.stringify({ access_token: 't', expires_in: 3600 }));
  const m = url.match(/\/documents\/([^?]+)(?:\?(.*))?$/); if (!m) return new Response('{}');
  if (init.method === 'POST') { const id = new URLSearchParams(m[2] || '').get('documentId'); if (saved.has(id)) return new Response('{}', { status: 409 }); saved.add(id); return new Response(JSON.stringify({ name: 'x/' + id })); }
  if (init.method === 'PATCH') return new Response('{}');
  const d = docs[m[1]] || docs[decodeURIComponent(m[1])]; return d ? new Response(JSON.stringify({ fields: f(d) })) : new Response('{}', { status: 404 });
};
const tok = (claims) => { const now = Math.floor(Date.now() / 1000), h = Buffer.from('{"alg":"RS256","kid":"k1"}').toString('base64url'),
  b = Buffer.from(JSON.stringify({ aud: 'demo', iss: 'https://securetoken.google.com/demo', sub: claims.sub || 'u', iat: now, exp: now + 600, ...claims })).toString('base64url');
  return h + '.' + b + '.' + crypto.sign('RSA-SHA256', Buffer.from(h + '.' + b), fb.privateKey).toString('base64url'); };
(async () => {
  const tmp = path.join(os.tmpdir(), 'w503e_' + process.pid + '.mjs'); fs.copyFileSync(path.join(__dirname, '../../push-worker/worker.js'), tmp);
  const W = (await import(pathToFileURL(tmp).href)).default, kv = new Map();
  const env = { SERVICE_ACCOUNT_JSON: JSON.stringify(SA), BANK_KV: { get: async (k) => kv.get(k) ?? null, put: async (k, x) => { kv.set(k, x); }, delete: async () => {}, list: async () => ({ keys: [] }) } };
  const call = (p, method, token, body, e = env) => W.fetch(new Request('https://w.test' + p, { method, headers: { Origin: 'https://thevishnusharma.github.io', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body }), e, { waitUntil() {} });
  const log = console.log; console.log = () => {};
  const stu = tok({ sub: 's1', role: 'student', mobile: '9000000001' });
  const submit = async (extra) => { const r = await call('/exam/submit', 'POST', stu, JSON.stringify({ testId: 't1', answers: [1], durationSeconds: 30, ...extra })); const j = await r.json(); assert.strictEqual(r.status, 200, JSON.stringify(j)); return j; };
  const a = await submit({}), b = await submit({}); assert.strictEqual(a.id, b.id, 'replay = wahi result'); assert.strictEqual(saved.size, 1);
  await submit({ attemptId: 'try-2' }); assert.strictEqual(saved.size, 2, 'naya attempt alag result');
  const put = (email, e) => call('/bank', 'PUT', tok({ sub: email, email }), JSON.stringify([{ id: '1', text: 'q', classId: 'class_10', subject: 'Maths', chapter: 'c' }]), e);
  assert.strictEqual((await put('other@x.com')).status, 403, 'doosra institute admin publish nahi');
  assert.strictEqual((await put('other@x.com', { ...env, BANK_ADMIN_PUBLISH: '1' })).status, 200);
  assert.strictEqual((await put('thevishnusharmaapp@gmail.com')).status, 200);
  const on = { ...env, BANK_REQUIRE_LOGIN: '1' };
  assert.strictEqual((await call('/bank/meta', 'GET', null, undefined, on)).status, 401);
  assert.strictEqual((await call('/bank/meta', 'GET', stu, undefined, on)).status, 200);
  assert.strictEqual((await call('/bank/meta', 'GET', tok({ sub: 'anon', firebase: { sign_in_provider: 'anonymous' } }), undefined, on)).status, 401);
  console.log = log; fs.unlinkSync(tmp);
  console.log('  PASS v503 exam replay, bank publish, bank login switch');
})().catch((e) => { process.stderr.write(String(e.stack || e)); process.exit(1); });
