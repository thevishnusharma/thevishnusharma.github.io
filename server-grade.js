/* v375 — Server-side grading (student side).
   Student ka score phone par nahi banta: phone sirf jawab bhejta hai, Worker (/exam/submit) marks nikaal kar result khud save karta hai.
   Instant result screen pehle jaisi turant dikhti hai (koi lag nahi); save background me hota hai.
   Net na ho to jawab phone me queue rehte hain aur internet aate hi apne aap jaate hain. */
(function () {
  "use strict";
  var QK = "vs_grade_queue_v1", busy = false, MAX_AGE = 7 * 86400000;
  function cfg() { return window.VS_CONFIG || {}; }
  function worker() { return String(cfg().workerUrl || "").replace(/\/+$/, ""); }
  function auth() { try { return typeof getAuth === "function" ? getAuth() : window.vishnuFirebase && window.vishnuFirebase.auth; } catch (e) { return null; } }
  function isAdminUser() { var a = auth(), u = a && a.currentUser; return !!(u && !u.isAnonymous && u.email); }
  function load() { try { return JSON.parse(localStorage.getItem(QK) || "[]"); } catch (e) { return []; } }
  function save(q) { try { localStorage.setItem(QK, JSON.stringify(q.slice(-100))); } catch (e) {} }
  var done = null;   // gradeNow ne abhi jo result server se liya (dobara submit na ho)
  function hideKeys() { return !!(cfg().serverGrading !== false && worker() && !isAdminUser()); }
  function takes(p) {
    return !!(p && cfg().serverGrading !== false && worker() && !p.isPractice && p.testMode === "Saved" && p.testId && Array.isArray(p.details) && !isAdminUser());
  }
  async function appCheck() { try { if (window.firebase && firebase.appCheck) { var r = await firebase.appCheck().getToken(false); return r && r.token || ""; } } catch (e) {} return ""; }
  function applyResult(item, r) {
    try {
      var list = (typeof records !== "undefined" && Array.isArray(records)) ? records : [];
      list.forEach(function (x) {
        if (x && x.testId === item.body.testId && x.submittedIso === item.iso) {
          x.score = r.score; x.maxScore = r.maxScore; x.percentage = r.percentage; x.correct = r.correct; x.wrong = r.wrong;
          x.unattempted = r.unattempted; x.attempted = r.attempted; x.extraNotCounted = r.extraNotCounted; x.pendingSubjective = r.pendingSubjective; x.details = r.details; x.serverGraded = true;
        }
      });
      try { localStorage.setItem("vishnu_records", JSON.stringify(list.slice(0, 500))); } catch (e) {}
      try { typeof _invalidateMyRecords === "function" && _invalidateMyRecords(); } catch (e) {}
      try { window.VishnuExtras && window.VishnuExtras.invalidateLeaderboard && window.VishnuExtras.invalidateLeaderboard(); } catch (e) {}
      try { typeof renderRecords === "function" && renderRecords(); typeof renderStudentResultPicker === "function" && renderStudentResultPicker(); } catch (e) {}
    } catch (e) {}
  }
  /* v498: slow/atke network par request hamesha ke liye na latke */
  function tfetch(url, opt, ms) {
    if (typeof AbortController === "undefined") return fetch(url, opt);
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms);
    opt.signal = c.signal;
    return fetch(url, opt).then(function (res) {
      return res.text().then(function (s) { clearTimeout(t); return { ok: res.ok, status: res.status, json: async function () { return JSON.parse(s); } }; });
    }).catch(function (e) { clearTimeout(t); throw e; });
  }
  function uid() { var a = auth(), u = a && a.currentUser; return (u && u.uid) || ""; }
  async function sendOne(item) {
    var h = { Authorization: "Bearer " + await token(), "Content-Type": "application/json" }, ac = await appCheck();
    if (ac) h["X-Firebase-AppCheck"] = ac;
    var res = await tfetch(worker() + "/exam/submit", { method: "POST", headers: h, body: JSON.stringify(item.body), cache: "no-store" }, 20000);
    var data = {}; try { data = await res.json(); } catch (e) {}
    if (res.ok && data.ok) { applyResult(item, data); return "done"; }
    if (res.status === 400 || res.status === 404 || res.status === 405) return "drop";
    return "retry";
  }
  function keyOf(x) { return (x.at || 0) + "|" + JSON.stringify(x.body); }
  async function flush() {
    if (busy || navigator.onLine === false) return;
    busy = true;
    try {
      var q = load(), sent = {};
      for (var i = 0; i < q.length; i++) {
        var it = q[i];
        if (Date.now() - (it.at || 0) > MAX_AGE) { sent[keyOf(it)] = 1; continue; }
        var st = "retry";
        if (it.uid && it.uid !== uid()) continue;   /* v500: doosre student ke ruke jawab uske login par hi jayein */
        try { st = await sendOne(it); } catch (e) { st = "retry"; }
        if (st !== "retry") sent[keyOf(it)] = 1;
      }
      /* v498: bhejne ke dauran queue me jude naye jawab na mitein */
      save(load().filter(function (x) { return !sent[keyOf(x)]; }));
    } finally { busy = false; }
  }
  function submit(p) {
    if (done && done.testId === p.testId && Date.now() - done.at < 180000) { var d = done; done = null; applyResult({ body: { testId: p.testId }, iso: p.submittedIso }, d.r); return Promise.resolve(); }
    var q = load();
    q.push({ at: Date.now(), uid: uid(), iso: p.submittedIso, body: { testId: p.testId, answers: p.details.map(function (d) { return d.studentAnswer == null ? null : d.studentAnswer; }), durationSeconds: p.durationSeconds || 0, attemptId: String(Date.parse(p.submittedIso) || Date.now()) } });
    save(q);
    return flush();
  }
  /* ---- Test ke sawal Worker se (bina answer key) — 15ms me aane wali saari requests ek batch me ---- */
  function stampOf(u, cc) { if (!u) return ""; var sec = u.seconds !== undefined ? u.seconds : u._seconds, ns = u.nanoseconds !== undefined ? u.nanoseconds : u._nanoseconds; return sec == null ? "" : (sec + "." + (ns || 0) + "." + (cc || 0)); }
  var qWait = [], qTimer = 0;
  function questions(id, updatedAt, cc) {
    return new Promise(function (res, rej) { qWait.push({ id: id, stamp: stampOf(updatedAt, cc), res: res, rej: rej }); if (!qTimer) qTimer = setTimeout(flushQ, 15); });
  }
  async function flushQ() {
    qTimer = 0; var all = qWait; qWait = [];
    for (var i = 0; i < all.length; i += 30) {
      var part = all.slice(i, i + 30);
      try {
        var r = await post("/exam/questions", { tests: part.map(function (x) { return { id: x.id, stamp: x.stamp }; }) });
        part.forEach(function (x) { var q = r.data && r.data.tests && r.data.tests[x.id]; if (r.ok && Array.isArray(q)) x.res(q); else x.rej(new Error("questions " + r.status)); });
      } catch (e) { part.forEach(function (x) { x.rej(e); }); }
    }
  }
  async function token(force) { var a = auth(), u = a && a.currentUser; if (!u) throw new Error("login"); return await u.getIdToken(!!force); }
  async function post(path, body) {
    /* v422: 401/403 par ek baar naya token le kar retry; 429/5xx/network par chhota backoff (pehle ek hi koshish => 20 users ek saath par sab fail) */
    var res = null, data = {}, force = false;
    for (var attempt = 0; attempt < 3; attempt++) {
      var h = { Authorization: "Bearer " + await token(force), "Content-Type": "application/json" }, ac = await appCheck();
      if (ac) h["X-Firebase-AppCheck"] = ac;
      try { res = await tfetch(worker() + path, { method: "POST", headers: h, body: JSON.stringify(body || {}), cache: "no-store" }, path === "/exam/submit" ? 15000 : 30000); }
      catch (e) { if (attempt === 2) throw e; await new Promise(function (r) { setTimeout(r, 600 * (attempt + 1) + Math.random() * 400); }); continue; }
      data = {}; try { data = await res.json(); } catch (e) {}
      if ((res.status === 401 || res.status === 403) && !force) { force = true; continue; }
      if ((res.status === 429 || res.status >= 500) && attempt < 2) { await new Promise(function (r) { setTimeout(r, 700 * (attempt + 1) + Math.random() * 500); }); continue; }
      break;
    }
    return { ok: res.ok && data.ok !== false, status: res.status, data: data };
  }
  function warm() { if (hideKeys()) { post("/exam/warm").catch(function () {}); } }
  function overlay(on) {
    var el = document.getElementById("vs-grade-busy");
    if (!on) { if (el) el.remove(); return; }
    if (el) return;
    el = document.createElement("div"); el.id = "vs-grade-busy";
    el.style.cssText = "position:fixed;inset:0;z-index:2147483646;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;color:#fff;font:600 1rem system-ui,sans-serif";
    el.textContent = "⏳ Result ban raha hai…"; document.body.appendChild(el);
  }
  function toast(m) { try { var b = document.createElement("div"); b.textContent = m; b.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;background:#111827;color:#fff;padding:12px 16px;border-radius:10px;font:600 .88rem system-ui,sans-serif;max-width:90vw;text-align:center"; document.body.appendChild(b); setTimeout(function () { b.remove(); }, 6000); } catch (e) {} }
  /* Submit ke waqt: server se grade. return "ok" (result normal dikhao, answer key inject ho chuki), "queued" (net nahi: baad me), "stay" (error: exam screen par hi rahe). */
  async function gradeNow(cur) {
    if (!cur || !cur.test || !cur.testId || cur.test.isPractice || cur.test.custom || String(cur.testId).indexOf("reattempt-") === 0 || !hideKeys()) return "ok";
    var body = { testId: cur.testId, stamp: stampOf(cur.test.updatedAt, cur.test.chunkCount), answers: (cur.answers || []).map(function (a) { return a == null ? null : a; }),
      durationSeconds: cur.startedAt ? Math.max(0, Math.round((Date.now() - new Date(cur.startedAt).getTime()) / 1000)) : 0 };
    if (cur.startedAt) body.attemptId = String(new Date(cur.startedAt).getTime());
    overlay(true);
    var r = null;
    try { r = await post("/exam/submit", body); } catch (e) { r = null; }
    overlay(false);
    if (r && r.ok && r.data.details) {
      cur.test = Object.assign({}, cur.test, { questions: (cur.test.questions || []).map(function (q, i) { var d = r.data.details[i] || {}; return Object.assign({}, q, { answer: d.correctAnswer, explanationEN: d.explanationEN, explanationHI: d.explanationHI, explanation: d.explanationEN || d.explanationHI || "" }); }) });
      done = { testId: cur.testId, at: Date.now(), r: r.data };
      return "ok";
    }
    if (r && r.status >= 400 && r.status < 500 && r.status !== 401 && r.status !== 403 && r.status !== 429) { alert((r.data && r.data.error) || "Result nahi ban paya. Dobara submit karein."); return "stay"; }
    var q = load(); q.push({ at: Date.now(), uid: uid(), iso: new Date().toISOString(), body: body }); save(q);
    toast("Internet nahi / server busy: aapke jawab phone me save hain. Net aate hi result apne aap ban jayega.");
    return "queued";
  }
  /* purane phone-cache me jo answer key ho use ek baar hata do (naye sirf bina-key wale sawal aate hain) */
  function purgeOldKeys() {
    try { if (hideKeys() && !localStorage.getItem("vs_keys_purged_v376")) { localStorage.removeItem("vishnu_tests_cache"); localStorage.setItem("vs_keys_purged_v376", "1"); } } catch (e) {}
  }
  window.VSServerGrade = { takes: takes, submit: submit, flush: flush, hideKeys: hideKeys, questions: questions, gradeNow: gradeNow, warm: warm, purge: purgeOldKeys };
  window.addEventListener("online", function () { setTimeout(flush, 1500); });
  setTimeout(flush, 8000);
  setInterval(function () { if (load().length) flush(); }, 60000);
})();
