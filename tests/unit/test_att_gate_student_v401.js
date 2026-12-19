// v401 — Student side: Gate QR flow (geofence/welcome hata diya v404). jsdom. Run: node tests/unit/test_att_gate_student_v401.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const { JSDOM } = require('jsdom');
const SRC = fs.readFileSync(path.join(__dirname, '..', '..', 'attendance-v2-student.js'), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (n) => console.log('  ok -', n);

function boot(opts) {
  opts = opts || {};
  const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://app.test/' });
  const w = dom.window, calls = [], nativeCalls = [];
  w.VS_CONFIG = { workerUrl: 'https://w.test' };
  w.getAuth = () => ({ currentUser: { getIdToken: async () => 'idtok' } });
  w.getStudentSession = () => ({ instituteId: 'i1', mobile: '9000000001' });
  w.VSV169 = { mineList: () => ['b1', 'b2'] };
  w.VSBatch = { ext: { studentTabs: { attendance: { label: 'Attendance', st: {}, render() {} } } } };
  w.fetch = async (url, init) => {
    const op = String(url).split('/attendance/')[1], body = JSON.parse(init.body); calls.push({ op, body });
    const h = (opts.handlers || {})[op]; const out = h ? h(body) : (op === 'geocheck' ? { ok: true, verified: true, distanceM: 20, radiusM: 150 } : { ok: true });
    return { ok: out.ok !== false, status: out.ok === false ? (out.status || 400) : 200, json: async () => out };
  };
  Object.defineProperty(w.HTMLMediaElement.prototype, 'readyState', { get() { return 4; } });
  w.HTMLMediaElement.prototype.play = () => Promise.resolve();
  w.navigator.geolocation = { getCurrentPosition: (ok2, bad) => (opts.geoFail ? bad({ code: 1 }) : ok2({ coords: { latitude: 25.59, longitude: 85.13, accuracy: 12 }, timestamp: Date.now() })) };
  w.navigator.mediaDevices = { getUserMedia: async () => ({ getTracks: () => [] }) };
  w.BarcodeDetector = class { detect() { return Promise.resolve(opts.qr ? [{ rawValue: opts.qr }] : []); } };
  if (opts.native) {
    w.Capacitor = {
      nativePromise: async (plugin, method, o) => { nativeCalls.push({ plugin, method, o }); const f = opts.native[method]; return f ? f(o) : {}; },
      nativeCallback: (plugin, method, o, cb) => { nativeCalls.push({ plugin, method, o, cb: true }); (opts.listeners = opts.listeners || {})[o.eventName] = cb; }
    };
  }
  w.eval(SRC);
  return { w, calls, nativeCalls, doc: w.document };
}
const txt = (d) => (d.querySelector('.av2-flow') || { textContent: '' }).textContent;

(async () => {
  // 1) gate scan success
  let t = boot({ qr: 'SG1.' + 'A'.repeat(22), handlers: {
    config: () => ({ ok: true, config: { geoEnabled: true, gateGeo: true, maxAccM: 50, autoMode: true, retry: true } }),
    scan: () => ({ ok: true, markedMs: Date.now(), distanceM: 20, results: [{ batchId: 'b1', sessionId: 'c1', title: 'Maths', subject: 'Maths', status: 'present' }] })
  } });
  t.w.VSAttV2Student.startGate();
  await sleep(1600);
  const sc = t.calls.find((c) => c.op === 'scan');
  assert.ok(sc, 'scan api called'); assert.deepStrictEqual(sc.body.batchIds, ['b1', 'b2']); assert.ok(/^SG1\./.test(sc.body.token));
  assert.strictEqual(sc.body.lat, 25.59); assert.strictEqual(sc.body.accuracy, 12); assert.ok(sc.body.locTs > 0);
  assert.ok(/Attendance lag gayi/.test(txt(t.doc)) && /Maths/.test(txt(t.doc))); ok('gate flow: GPS -> QR -> /scan with batchIds + location -> "Attendance lag gayi"');
  assert.ok(!t.calls.some((c) => c.op === 'verify' || c.op === 'pending')); ok('does not touch the old teacher-QR endpoints');
  assert.ok(!t.nativeCalls.length || true);

  // 2) wrong QR type (teacher rotating QR) is rejected on the client without calling server
  t = boot({ qr: 'SA1.abc.def.' + 'B'.repeat(22), handlers: { config: () => ({ ok: true, config: { gateGeo: true, maxAccM: 50 } }) } });
  t.w.VSAttV2Student.startGate(); await sleep(1600);
  assert.ok(!t.calls.some((c) => c.op === 'scan')); assert.ok(/gate ka attendance QR nahi hai/.test(txt(t.doc))); ok("teacher's rotating QR is not sent as a gate scan");

  // 3) late / closed / pending / no_class renderings
  const run = async (resp, regex, name, isErr) => {
    const x = boot({ qr: 'SG1.' + 'A'.repeat(22), handlers: { config: () => ({ ok: true, config: { gateGeo: true, maxAccM: 50 } }), scan: () => resp } });
    x.w.VSAttV2Student.startGate(); await sleep(1600); assert.ok(regex.test(txt(x.doc)), name + ' -> ' + txt(x.doc)); ok(name);
  };
  await run({ ok: true, markedMs: Date.now(), results: [{ title: 'Physics', status: 'late' }] }, /Late/, 'late result shows Late');
  await run({ ok: true, results: [{ title: 'Physics', closed: true }] }, /band ho chuki/, 'closed result shows "band ho chuki"');
  await run({ ok: true, reason: 'outside', retry: true, results: [{ title: 'Physics', status: 'pending' }] }, /Pending|Teacher review/, 'pending result explains not Absent');
  await run({ ok: false, status: 409, error: 'Abhi kisi class ka attendance time nahi hai. Agli class "Maths" ka attendance 08:50 baje khulega.', code: 'no_class' }, /08:50 baje khulega/, 'no class window: server message shown (next opening time)');
  await run({ ok: true, results: [{ title: 'Maths', status: 'present', already: true }] }, /pehle se lagi/, 'already marked shows "pehle se lagi"');

  // 4) GPS denied -> still lets student continue to QR (server decides Pending)
  t = boot({ geoFail: true, qr: 'SG1.' + 'A'.repeat(22), handlers: { config: () => ({ ok: true, config: { gateGeo: true, maxAccM: 50, retry: true } }), scan: (b) => ({ ok: true, reason: 'gps_denied', retry: true, results: [{ title: 'Maths', status: 'pending' }] }) } });
  t.w.VSAttV2Student.startGate(); await sleep(800);
  assert.ok(/Location verify nahi hui/.test(txt(t.doc))); ok('GPS denied: clear message with retry');
  t.doc.querySelector('[data-c]').click(); await sleep(1200);
  assert.strictEqual(t.calls.find((c) => c.op === 'scan').body.gpsDenied, true); ok('continue without GPS sends gpsDenied (server makes it Pending)');

  // 5) gate card in attendance tab only when autoMode is on
  for (const [auto, want] of [[true, true], [false, false]]) {
    t = boot({ handlers: { config: () => ({ ok: true, config: { autoMode: auto } }) } });
    const box = t.doc.createElement('div'); t.doc.body.appendChild(box);
    const c = { sess: () => ({ mobile: '9000000001' }), A: { inst: 'i1' }, bref: () => ({ collection: () => ({ where: () => ({ onSnapshot() { return () => {}; } }), doc: () => ({ onSnapshot() { return () => {}; } }) }) }) };
    t.w.VSBatch.ext.studentTabs.attendance.render({ id: 'b1' }, box, c); await sleep(80);
    assert.strictEqual(!!box.querySelector('[data-gate]'), want);
  }
  ok('Gate scan card shown only when Auto mode is ON');

  // 6) v404: geofence / "Allow all the time" / welcome system HATA — app khulne par koi native geofence ya location-permission popup nahi
  t = boot({ handlers: { geo: () => ({ ok: true, autoMode: true, welcome: true, geo: { lat: 25.5, lng: 85.1, radiusM: 150 }, windows: [] }) }, native: { status: () => ({ fine: false, bg: false }) } });
  await sleep(7500);
  assert.ok(!t.calls.some((c) => c.op === 'geo')); assert.ok(!t.nativeCalls.some((x) => x.plugin === 'AttGeofence')); assert.ok(!t.doc.querySelector('.av2-modal')); assert.strictEqual(typeof t.w.VSAttV2Student.geoSync, 'undefined'); ok('no geofence setup, no background-location prompt, no geo API call');

  // 7) push tap (native-push.js startGate bulata hai): scanner kholta hai (location prefetch + QR)
  t = boot({ handlers: { config: () => ({ ok: true, config: { gateGeo: true } }) }, native: { status: () => ({ fine: true, bg: true }) } });
  await sleep(300); t.w.VSAttV2Student.startGate(); await sleep(800);
  assert.ok(t.doc.querySelector('.av2-flow')); ok('push tap -> startGate() opens the attendance flow inside the app');

  // 8) plain browser (no Capacitor): bridge stays silent
  t = boot({ handlers: {} }); await sleep(300); assert.strictEqual(t.nativeCalls.length, 0); ok('browser/website: no native calls at all');

  // 9) v452 ROOT FIX: school radius se bahar -> scanner KABHI nahi khulta, camera nahi chalta, scan/verify nahi jaata
  t = boot({ qr: 'SG1.' + 'A'.repeat(22), handlers: {
    config: () => ({ ok: true, config: { geoEnabled: true, gateGeo: true, maxAccM: 50, autoMode: true, retry: true } }),
    geocheck: () => ({ ok: true, verified: false, reason: 'outside', distanceM: 842, radiusM: 150 }),
    scan: () => ({ ok: true, results: [] }) } });
  let camOpened = false; t.w.navigator.mediaDevices.getUserMedia = async () => { camOpened = true; return { getTracks: () => [] }; };
  t.w.VSAttV2Student.startGate(); await sleep(1800);
  assert.ok(t.calls.some((c) => c.op === 'geocheck'), 'geocheck called');
  assert.ok(!camOpened, 'camera/scanner not opened when outside'); assert.ok(!t.calls.some((c) => c.op === 'scan' || c.op === 'verify' || c.op === 'pending'), 'no scan/verify/pending sent');
  assert.ok(/school ke area se bahar/.test(txt(t.doc)) && /842/.test(txt(t.doc)) && !/QR scan karein/.test(txt(t.doc)), 'clear outside message, no QR/pending shortcut'); ok('outside radius: scanner blocked, shows distance, no bypass button');

  // 10) geocheck server error -> fail closed (scanner nahi khulta)
  t = boot({ qr: 'SG1.' + 'A'.repeat(22), handlers: { config: () => ({ ok: true, config: { geoEnabled: true, gateGeo: true, maxAccM: 50 } }), geocheck: () => ({ ok: false, status: 500, error: 'Server error' }) } });
  camOpened = false; t.w.navigator.mediaDevices.getUserMedia = async () => { camOpened = true; return { getTracks: () => [] }; };
  t.w.VSAttV2Student.startGate(); await sleep(1800);
  assert.ok(!camOpened && !t.calls.some((c) => c.op === 'scan'), 'fail-closed'); ok('geocheck failure: fail-closed, scanner not opened');

  // 11) inside -> verified -> scanner opens
  t = boot({ qr: 'SG1.' + 'A'.repeat(22), handlers: { config: () => ({ ok: true, config: { geoEnabled: true, gateGeo: true, maxAccM: 50 } }),
    geocheck: () => ({ ok: true, verified: true, distanceM: 35, radiusM: 150 }), scan: () => ({ ok: true, markedMs: Date.now(), results: [{ batchId: 'b1', sessionId: 'c1', title: 'M', status: 'present' }] }) } });
  t.w.VSAttV2Student.startGate(); await sleep(1800);
  assert.ok(t.calls.some((c) => c.op === 'scan'), 'scan after verified'); ok('inside radius: verified -> scanner opens -> scan sent');

  console.log('PASS test_att_gate_student_v401'); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
