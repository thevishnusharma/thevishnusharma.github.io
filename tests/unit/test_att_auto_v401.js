// v401 — Auto attendance + Gate QR (worker). Mock Firestore + fake clock. Run: node tests/unit/test_att_auto_v401.js
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), crypto = require('crypto');
const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const SA = { project_id: 'demo-test', client_email: 'sa@demo-test.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
const ENV = { SERVICE_ACCOUNT_JSON: JSON.stringify(SA), ATT_SECRET: 'x'.repeat(40) };

/* ---------- mock Firestore (typed fields) ---------- */
const store = new Map();
const tv = (v) => v instanceof Date ? { timestampValue: v.toISOString() } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : v === null ? { nullValue: 'NULL_VALUE' } : Array.isArray(v) ? { arrayValue: { values: v.map(tv) } } : (v && typeof v === 'object') ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tv(x)])) } } : { stringValue: String(v) };
const fieldsOf = (o) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, tv(x)]));
const seed = (p, o) => store.set(p, fieldsOf(o));
const cmpVal = (a) => a.timestampValue ? Date.parse(a.timestampValue) : a.integerValue !== undefined ? Number(a.integerValue) : a.booleanValue !== undefined ? a.booleanValue : a.stringValue;
const dp = (u) => decodeURIComponent(u.split('/documents')[1] || '').replace(/^\//, '');
function match(fields, f) {
  const fv = fields[f.field.fieldPath]; if (!fv) return false;
  const a = cmpVal(fv), b = cmpVal(f.value);
  return f.op === 'EQUAL' ? a === b : f.op === 'GREATER_THAN_OR_EQUAL' ? a >= b : f.op === 'LESS_THAN_OR_EQUAL' ? a <= b : false;
}
const R = (o, st = 200) => new Response(JSON.stringify(o), { status: st });
let commits = 0; const fcmSent = [];
global.fetch = async (url, init = {}) => {
  url = String(url);
  if (url.startsWith('https://oauth2.googleapis.com/token')) return R({ access_token: 'tok', expires_in: 3600 });
  const body = init.body ? JSON.parse(init.body) : null;
  if (url.endsWith(':runQuery')) {
    const parent = decodeURIComponent(url.split('/documents')[1].slice(0, -9)).replace(/^\//, ''), q = body.structuredQuery, cid = q.from[0].collectionId;
    const filters = !q.where ? [] : q.where.compositeFilter ? q.where.compositeFilter.filters.map((x) => x.fieldFilter) : [q.where.fieldFilter];
    const rows = [];
    for (const [p, f] of store) {
      const segs = p.split('/'), pre = parent ? parent.split('/') : [];
      if (segs.length !== pre.length + 2 || segs[pre.length] !== cid || pre.some((x, i) => segs[i] !== x)) continue;
      if (filters.every((x) => match(f, x))) rows.push({ document: { name: 'projects/demo-test/databases/(default)/documents/' + p, fields: f } });
    }
    return R(rows.slice(0, q.limit || 1000));
  }
  if (url.endsWith(':batchGet')) return R(body.documents.map((n) => { const p = n.split('/documents/')[1], dpp = decodeURIComponent(p); return store.has(dpp) ? { found: { name: n, fields: store.get(dpp) } } : { missing: n }; }));
  if (url.endsWith(':commit')) {
    commits++;
    for (const w of body.writes) {   // pehle sab jaanch (atomic jaisa)
      if (w.update && w.currentDocument) { const p = decodeURIComponent(w.update.name.split('/documents/')[1]), ex = store.has(p); if (w.currentDocument.exists === false && ex) return R({ error: { status: 'ALREADY_EXISTS' } }, 409); if (w.currentDocument.exists === true && !ex) return R({ error: { status: 'NOT_FOUND' } }, 404); }
    }
    for (const w of body.writes) {
      if (w.delete) { store.delete(decodeURIComponent(w.delete.split('/documents/')[1])); continue; }
      const p = decodeURIComponent(w.update.name.split('/documents/')[1]);
      if (!w.updateMask) { store.set(p, w.update.fields); continue; }
      const cur = store.get(p) || {};
      for (const m of w.updateMask.fieldPaths) {
        const i = m.indexOf('.');
        if (i < 0) { if (w.update.fields[m]) cur[m] = w.update.fields[m]; continue; }
        const top = m.slice(0, i), key = m.slice(i + 1).replace(/`/g, '');
        cur[top] = cur[top] || { mapValue: { fields: {} } }; cur[top].mapValue.fields = cur[top].mapValue.fields || {};
        const src = w.update.fields[top] && w.update.fields[top].mapValue && w.update.fields[top].mapValue.fields[key];
        if (src) cur[top].mapValue.fields[key] = src; else delete cur[top].mapValue.fields[key];
      }
      store.set(p, cur);
    }
    return R({});
  }
  if (url.includes('/notifications?documentId=')) {   // v402: attendance-open push log (duplicate = 409)
    const id = decodeURIComponent(url.split('documentId=')[1]), base = decodeURIComponent(url.split('/documents/')[1].split('?')[0]), p = base + '/' + id;
    if (store.has(p)) return R({ error: { status: 'ALREADY_EXISTS' } }, 409);
    store.set(p, body.fields); return R({});
  }
  if (url.includes('/ver/main')) return R({});
  if (url.startsWith('https://fcm.googleapis.com/')) { fcmSent.push(body.message); return R({ name: 'm' }); }
  if (init.method === undefined || init.method === 'GET') { const p = dp(url); return store.has(p) ? R({ name: p, fields: store.get(p) }) : R({}, 404); }
  throw new Error('unmocked ' + url);
};

/* ---------- load worker with test hooks ---------- */
(async () => {
  let src = fs.readFileSync(path.join(__dirname, '..', '..', 'push-worker', 'worker.js'), 'utf8');
  src = src.replace('async function attStudent(request, env) {', 'async function attStudent(request, env) { if (request.__st) return request.__st;')
           .replace('async function attAdmin(request, env) {', 'async function attAdmin(request, env) { if (request.__admin) return request.__admin;');
  src += '\nexport { attOpScan, attOpGeo, attOpGate, attOpSettings, attAutoTick, attWinOf, attGeoCheck };\n';
  const tmp = path.join(os.tmpdir(), 'worker_att_v401_' + process.pid + '.mjs'); fs.writeFileSync(tmp, src);
  const W = await import('file://' + tmp);

  let NOW = Date.UTC(2026, 11, 1, 3, 30);   // 01-Dec-2026 09:00 IST = class shuru
  const START = NOW, realNow = Date.now; Date.now = () => NOW;
  const min = (m) => m * 60000, I = 'i1', B = 'b1';
  const adm = { __admin: { instituteId: I, email: 'admin@x.com' } };
  const stu = (mobile) => ({ __st: { mobile, instituteId: I, name: 'S' + mobile } });
  seed('institutes/' + I, { name: 'Vishnu Classes' });
  seed(`institutes/${I}/batches/${B}`, { name: 'Batch A' });
  seed(`institutes/${I}/batches/b2`, { name: 'Batch B' });
  ['9000000001', '9000000002', '9000000003', '9000000004'].forEach((m) => seed(`institutes/${I}/batches/${B}/members/${m}`, { name: 'S' + m }));
  seed(`institutes/${I}/batches/${B}/items/c1`, { kind: 'class', title: 'Maths', subject: 'Maths', teacher: 'T', scheduledAt: new Date(START), durationMin: 60, status: 'upcoming' });
  seed(`institutes/${I}/batches/${B}/items/c2`, { kind: 'class', title: 'Cancelled', scheduledAt: new Date(START), status: 'cancelled' });
  seed(`institutes/${I}/batches/${B}/items/t1`, { kind: 'test', title: 'Not a class', scheduledAt: new Date(START) });

  const S = { geoEnabled: true, lat: 25.5941, lng: 85.1376, radiusM: 150, maxAccM: 50, locPolicy: 'pending', retry: true, qrEnabled: true, qrRotateSec: 30, qrValiditySec: 30, qrGraceSec: 10, startTime: '00:00', endTime: '23:59', lateMin: 10, manualEnabled: true, teacherCorrection: true, pendingPolicy: 'review', notify: { enabled: true, present: false, absent: true, late: false } };
  const good = (extra) => ({ lat: S.lat, lng: S.lng, accuracy: 10, locTs: NOW, ...extra });
  const ok = (n) => console.log('  ok -', n);
  const rej = async (p, code, n) => { try { await p; } catch (e) { assert.strictEqual(e.code, code, n + ' (code ' + e.code + ': ' + e.message + ')'); return e; } assert.fail(n + ' should throw'); };

  // 1) settings: auto mode save + defaults + validation
  let r = await W.attOpSettings(adm, ENV, { settings: { ...S, autoMode: true, preMin: 10, postMin: 10 } });
  assert.strictEqual(r.settings.autoMode, true); assert.strictEqual(r.settings.preMin, 10); assert.strictEqual(r.settings.postMin, 10);
  assert.ok(store.has('attAutoInst/' + I)); ok('auto mode saved + attAutoInst flag');
  await assert.rejects(() => W.attOpSettings(adm, ENV, { settings: { ...S, lat: 0, lng: 0, autoMode: true } }), /location set karein/); ok('autoMode needs school location');
  r = await W.attOpSettings(adm, ENV, { settings: { ...S, autoMode: undefined } });
  assert.strictEqual(r.settings.autoMode, true); ok('old client (no autoMode field) does not switch it off');

  // 2) gate token
  const g1 = await W.attOpGate(adm, ENV, {});
  assert.ok(/^SG1\.[A-Za-z0-9_-]{22}$/.test(g1.token)); assert.strictEqual(g1.instName, 'Vishnu Classes'); ok('gate token format + institute name');
  assert.strictEqual((await W.attOpGate(adm, ENV, {})).token, g1.token); ok('gate token is permanent (same every time)');

  // 3) scan windows
  const scan = (m, t, extra) => W.attOpScan(stu(m), ENV, { token: t, batchIds: [B], ...good(extra) });
  NOW = START - min(11);
  const e1 = await rej(scan('9000000001', g1.token), 'no_class', '11 min pehle band'); assert.ok(/baje khulega/.test(e1.message)); ok('11 min before: closed, tells next opening time');
  NOW = START - min(10);
  r = await scan('9000000001', g1.token); assert.strictEqual(r.results[0].status, 'present'); assert.strictEqual(r.results.length, 1); ok('exactly 10 min before: Present (cancelled class + test ignored)');
  const sess = store.get(`institutes/${I}/batches/${B}/attendanceSessions/c1`); assert.ok(sess, 'session auto-created'); ok('session auto-created at first scan');
  r = await scan('9000000001', g1.token); assert.ok(r.results[0].already); ok('second scan -> already, no duplicate');
  NOW = START;
  r = await scan('9000000002', g1.token); assert.strictEqual(r.results[0].status, 'present'); ok('at class start: Present');
  NOW = START + min(1);
  r = await scan('9000000003', g1.token); assert.strictEqual(r.results[0].status, 'late'); ok('1 min after start: Late');
  r = await scan('9000000004', g1.token, { lat: S.lat + 0.01 }); assert.strictEqual(r.results[0].status, 'pending'); assert.strictEqual(r.results[0].reason, 'outside'); ok('outside radius -> Pending (not Absent)');
  r = await W.attOpScan(stu('9000000004'), ENV, { token: g1.token, batchIds: [B], ...good() }); assert.strictEqual(r.results[0].status, 'late'); ok('retry from campus upgrades Pending -> Late');
  await assert.rejects(() => W.attOpScan(stu('9000000009'), ENV, { token: g1.token, batchIds: [B], ...good() }), (e) => e.status === 403 && /enrolled/.test(e.message)); ok('non-member rejected (403)');
  await rej(W.attOpScan(stu('9000000001'), ENV, { token: 'SG1.' + 'A'.repeat(22), batchIds: [B], ...good() }), 'qr_invalid', 'forged token'); ok('forged gate token rejected');
  await rej(W.attOpScan(stu('9000000001'), ENV, { token: 'SA1.abc.def.' + 'A'.repeat(22), batchIds: [B], ...good() }), 'qr_invalid', 'rotating-qr token on gate'); ok('rotating-QR token is not accepted as gate QR');
  NOW = START + min(10);
  r = await scan('9000000002', g1.token); assert.ok(r.results[0].already); ok('at +10 min still inside window');
  NOW = START + min(10) + 1000;
  await rej(scan('9000000003', g1.token), 'no_class', 'after close'); ok('after +10 min: window closed');

  // 4) gate rotation kills old QR
  const g2 = await W.attOpGate(adm, ENV, { rotate: true }); assert.notStrictEqual(g2.token, g1.token);
  NOW = START; await rej(scan('9000000001', g1.token), 'qr_invalid', 'old gate'); ok('rotate: old printed QR dead, new one differs');
  await W.attOpGate(adm, ENV, {});

  // 5) other institute's QR
  const other = { __st: { mobile: '9000000001', instituteId: 'i2', name: 'X' } };
  seed('institutes/i2/batches/bx/members/9000000001', { name: 'X' });
  seed('institutes/i2/batchSettings/attendance', { autoMode: true, lat: S.lat, lng: S.lng, radiusM: 150, maxAccM: 50, geoEnabled: true });
  await rej(W.attOpScan(other, ENV, { token: g1.token, batchIds: ['bx'], ...good() }), 'qr_invalid', 'other institute token');
  ok('QR of institute 1 does NOT work for institute 2 student');

  // 6) v404: campus geofence / welcome system hata diya -> geo endpoint ab sirf "autoMode:false" deta hai (purane APK apna geofence clear kar lete hain)
  NOW = START - min(30);
  const geo = await W.attOpGeo(stu('9000000001'), ENV, { batchIds: [B, 'not-mine'] });
  assert.strictEqual(geo.autoMode, false); assert.ok(!geo.geo && !geo.windows && !geo.title); ok('geo endpoint disabled: no campus/location/windows handed out');

  // 7) cron: only after close, finalizes once, marks absent, idempotent
  NOW = START + min(5);
  let t = await W.attAutoTick(ENV, true); assert.strictEqual(t.finalized, 0); ok('tick inside window: nothing finalized');
  NOW = START + min(11);
  t = await W.attAutoTick(ENV, true); assert.strictEqual(t.finalized, 1);
  const fin = store.get(`institutes/${I}/batches/${B}/attendanceSessions/c1`); assert.strictEqual(fin.status.stringValue, 'auto'); assert.strictEqual(fin.liveStatus.stringValue, 'completed'); ok('tick after close: session finalized (status auto)');
  const recs = [...store].filter(([p]) => p.includes('/attendanceRecords/')).map(([p, f]) => [p.split('_').pop(), f.status.stringValue, f.method.stringValue]);
  assert.strictEqual(recs.length, 4); const by = Object.fromEntries(recs.map((x) => [x[0], x[1]]));
  assert.deepStrictEqual(by, { 9000000001: 'present', 9000000002: 'present', 9000000003: 'late', 9000000004: 'late' }); ok('records match what students scanned');
  const before = commits; t = await W.attAutoTick(ENV, true); assert.strictEqual(t.finalized, 0); assert.strictEqual(commits, before); ok('tick again: idempotent, no new writes');

  // 8) class nobody scanned: cron creates + finalizes with everyone Absent
  seed(`institutes/${I}/batches/${B}/items/c3`, { kind: 'class', title: 'Physics', subject: 'Physics', scheduledAt: new Date(START + min(120)), durationMin: 60, status: 'upcoming' });
  NOW = START + min(120) + min(11);
  t = await W.attAutoTick(ENV, true); assert.strictEqual(t.finalized, 1);
  const ab = [...store].filter(([p, f]) => p.includes('/attendanceRecords/c3_') && f.status.stringValue === 'absent'); assert.strictEqual(ab.length, 4); ok('nobody scanned -> all 4 Absent via auto final');
  const nots = [...store].filter(([p]) => p.includes('/attendanceNotifications/c3_')); assert.strictEqual(nots.length, 4); ok('absent parent-notification log queued');

  // 8b) v402: window khulte hi cron batch ko push bhejta hai (ek hi baar)
  seed(`institutes/${I}/batches/${B}/items/c4`, { kind: 'class', title: 'Chemistry', subject: 'Chem', scheduledAt: new Date(START + min(240)), durationMin: 60, status: 'upcoming' });
  NOW = START + min(240) - min(15); fcmSent.length = 0;
  t = await W.attAutoTick(ENV, true); assert.strictEqual(fcmSent.length, 0); ok('before window opens: no push');
  NOW = START + min(240) - min(5);
  t = await W.attAutoTick(ENV, true); assert.strictEqual(fcmSent.length, 1);
  const pm = fcmSent[0]; assert.ok(/bat_/.test(pm.topic) && pm.data.type === 'attendance' && pm.data.auto === '1' && /Chemistry/.test(pm.notification.body));
  assert.ok(store.has(`institutes/${I}/notifications/attopen_c4_${B}`)); ok('window open: push sent to batch topic + bell notification saved');
  t = await W.attAutoTick(ENV, true); assert.strictEqual(fcmSent.length, 1); ok('next cron run: no duplicate push');

  // 8c) v404: Timetable (hafte ki fixed timing, offline class) se bhi window khulte hi push
  const T0 = START + min(360), hm = (ms) => { const d = new Date(ms + 19800000); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
  seed(`institutes/${I}/timetable/${B}`, { slots: [{ id: 'sx', day: new Date(T0 + 19800000).getUTCDay() || 7, start: hm(T0), end: hm(T0 + min(60)), subject: 'Biology', teacher: 'Rohit', mode: 'offline', room: 'Room 2' }] });
  NOW = T0 - min(15); fcmSent.length = 0;
  t = await W.attAutoTick(ENV, true); assert.strictEqual(fcmSent.length, 0); ok('timetable class: before window -> no push');
  NOW = T0 - min(5);
  t = await W.attAutoTick(ENV, true); assert.strictEqual(fcmSent.length, 1); assert.ok(fcmSent[0].data.type === 'attendance' && /Biology/.test(fcmSent[0].notification.body)); ok('timetable (offline) class: window open -> push to batch');
  t = await W.attAutoTick(ENV, true); assert.strictEqual(fcmSent.length, 1); ok('timetable class: push only once');
  const ttId = `institutes/${I}/batches/${B}/items/tt_sx_` + Math.floor((T0 + 19800000) / 86400000), st = () => (store.get(ttId) || {}).status && store.get(ttId).status.stringValue;
  assert.strictEqual(st(), 'upcoming'); assert.ok(store.get(ttId).delivery.stringValue === 'offline' && store.get(ttId).room.stringValue === 'Room 2'); ok('timetable class: daily class card auto-created (offline, room)');
  NOW = T0 + min(1); t = await W.attAutoTick(ENV, true); assert.strictEqual(st(), 'live'); ok('class time aaya -> class apne aap LIVE (chalu) ho gayi');
  NOW = T0 + min(61); t = await W.attAutoTick(ENV, true); assert.strictEqual(st(), 'completed'); ok('class khatam hone par apne aap COMPLETED');
  const nCommits = commits; t = await W.attAutoTick(ENV, true); assert.strictEqual(commits, nCommits); ok('completed class: dobara koi write nahi');
  seed(`institutes/${I}/batches/${B}/items/c5`, { kind: 'class', title: 'Biology live', subject: 'Biology', scheduledAt: new Date(T0 + min(1)), durationMin: 60, status: 'upcoming' });
  NOW = T0 - min(4); fcmSent.length = 0;
  t = await W.attAutoTick(ENV, true); assert.ok(fcmSent.length <= 1); ok('live class + same-time timetable slot are counted once');

  // 9) night: cron sleeps (05:00-23:00 IST only)
  NOW = Date.UTC(2026, 11, 1, 20, 0); assert.ok((await W.attAutoTick(ENV, true)).skipped); ok('cron skips night hours');

  // 10) auto mode off -> scan refused, cron ignores
  NOW = START; await W.attOpSettings(adm, ENV, { settings: { ...S, autoMode: false } });
  await rej(scan('9000000001', g1.token), 'auto_off', 'off'); ok('auto mode off: gate scan refused');

  Date.now = realNow; fs.unlinkSync(tmp);
  console.log('PASS test_att_auto_v401');
})().catch((e) => { console.error(e); process.exit(1); });
