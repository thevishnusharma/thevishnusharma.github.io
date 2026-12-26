// v503 — naye fixes ke asli raaste: chunked body, bank publish, seat/refund alert ke bina crash, upstream error
const assert = require('assert'), fs = require('fs'), path = require('path'), os = require('os'), { pathToFileURL } = require('url');
(async () => {
  const tmp = path.join(os.tmpdir(), 'w503f_' + process.pid + '.mjs'), src = fs.readFileSync(path.join(__dirname, '../../push-worker/worker.js'), 'utf8');
  fs.writeFileSync(tmp, src + '\nexport { capBody, ipLimited, upstreamErr };\n');
  const m = await import(pathToFileURL(tmp).href);
  const log = console.log; console.log = () => {};
  // had ke andar wali chunked body poori pahunchti hai
  const stream = new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('{"a":')); c.enqueue(new TextEncoder().encode('1}')); c.close(); } });
  const r = await m.capBody(new Request('https://w.test/readlog', { method: 'POST', body: stream, duplex: 'half', headers: { Origin: 'https://thevishnusharma.github.io' } }), '/readlog');
  assert.deepStrictEqual(await r.json(), { a: 1 }); assert.strictEqual(r.headers.get('Origin'), 'https://thevishnusharma.github.io');
  // coaching Wi-Fi: 1 minute me 1500 aam requests chalti hain
  const req = new Request('https://w.test/student/login', { headers: { 'CF-Connecting-IP': '9.9.9.9' } });
  for (let i = 0; i < 1500; i++) assert.strictEqual(m.ipLimited(req, '/student/login'), false);
  assert.strictEqual(m.ipLimited(req, '/student/login'), true);
  // bahari service ka jawab bahar nahi jata
  const e = await m.upstreamErr('FCM fail', new Response('secret internal detail', { status: 403 }));
  assert.strictEqual(e.message, 'FCM fail 403'); assert.strictEqual(e.status, 502);
  console.log = log; fs.unlinkSync(tmp);
  console.log('  PASS v503 chunked body, shared Wi-Fi limit, upstream error');
})().catch((e) => { process.stderr.write(String(e.stack || e)); process.exit(1); });
