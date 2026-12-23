/* presence-ping.js — "abhi kaun login/online hai" ka signal.
   Student ya Admin app khula (aur visible) ho to har 60 sec me presence/{id} doc update hota hai.
   Owner dashboard 3 minute se purane pings ko "offline" maanta hai.
   Koi personal data nahi: sirf role, instituteId aur lastSeen. */
(function () {
  "use strict";
  var OWNER_EMAIL = "thevishnusharmaapp@gmail.com", KEY = "vishnu_student_session", EVERY_ADMIN = 60000, EVERY_STUDENT = 300000, timer = null, lastId = null;
  /* v414 SCALE: 50k+ students ek saath => har 60s ping = ~830 writes/sec sirf presence par. Ab student har ~5 min (+ random jitter taaki sab ek saath na likhein);
     admin 60s. Kill-switch: VS_CONFIG.presence = false. Owner dashboard me student ko "online" ginne ki seema 3 min se badha kar ~8 min karein. */
  function who() {
    try {
      var a = firebase.auth().currentUser;
      if (a && a.email && !a.isAnonymous) {
        if (a.email.toLowerCase() === OWNER_EMAIL) return null;
        return { id: "a_" + a.uid, role: "admin" };
      }
    } catch (e) {}
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || "null");
      if (s && s.mobile) return { id: "s_" + String(s.mobile).replace(/\D/g, ""), role: "student", inst: s.instituteId || null };
    } catch (e) {}
    return null;
  }
  /* v426 DATA RETENTION: student 6 mahine app use na kare to uska data auto-delete hota hai. App khulne par din me ek baar Worker ko batate hain
     ki student "use" kar raha hai (lastActiveAt). Fail ho to chup-chaap, kal dobara koshish. */
  function touch(w) {
    if (!w || w.role !== "student") return;
    try {
      var day = new Date().toISOString().slice(0, 10);
      if (localStorage.getItem("vs_touch_day") === day) return;
      var vp = window.vishnuFirebase && window.vishnuFirebase.apps, sa = vp && vp.student && vp.student.auth, u = (sa || firebase.auth()).currentUser, base = String((window.VS_CONFIG || {}).workerUrl || "").replace(/\/+$/, "");
      if (!u || u.isAnonymous || !base) return;
      u.getIdToken().then(function (t) {
        return fetch(base + "/student/touch", { method: "POST", headers: { Authorization: "Bearer " + t, "Content-Type": "application/json" }, body: "{}", cache: "no-store" });
      }).then(function (r) { if (r && r.ok) { try { localStorage.setItem("vs_touch_day", day); } catch (e) {} } }).catch(function () {});
    } catch (e) {}
  }
  function ping() {
    if (document.visibilityState === "hidden") return;
    var w = who(); if (!w) return;
    touch(w);
    try {
      var db = firebase.firestore(), data = { role: w.role, lastSeen: firebase.firestore.FieldValue.serverTimestamp() };
      var inst = w.inst; if (!inst && w.role === "admin") try { inst = localStorage.getItem("vishnu_admin_institute_id"); } catch (e2) {}
      if (inst) data.instituteId = String(inst);
      lastId = w.id;
      var ref = db.collection("presence").doc(w.id), build = parseInt((window.VS_CONFIG || {}).build, 10) || 0, full = {};
      for (var k in data) full[k] = data[k];
      if (build) {   // v480: owner ko dikhane ke liye kaunsa version chal raha hai aur is phone par kab aaya
        var upAt = 0; try { var saved = String(localStorage.getItem("vs_build_since") || "").split(":"); if (+saved[0] === build) upAt = +saved[1]; else { upAt = Date.now(); localStorage.setItem("vs_build_since", build + ":" + upAt); } } catch (e3) {}
        full.build = build; full.plat = window.Capacitor ? "apk" : "web"; if (upAt) full.upAt = upAt;
      }
      ref.set(full).catch(function () { return ref.set(data); }).catch(function () {});   // rules abhi purane hon to bina version ke
    } catch (e) {}
  }
  function start() {
    if (timer) return;
    if ((window.VS_CONFIG || {}).presence === false) return;
    function nextDelay() { var w = who(); var base = w && w.role === "admin" ? EVERY_ADMIN : EVERY_STUDENT; return base + Math.floor(Math.random() * base * 0.4); }
    function loop() { timer = setTimeout(function () { ping(); loop(); }, nextDelay()); }
    setTimeout(ping, Math.floor(Math.random() * 20000)); loop();
    var lastVis = 0;
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && Date.now() - lastVis > 120000) { lastVis = Date.now(); ping(); } });
  }
  // Firebase ready hone ka intezaar
  var tries = 0, w8 = setInterval(function () {
    if (window.firebase && firebase.apps && firebase.apps.length && firebase.firestore) { clearInterval(w8); start(); }
    else if (++tries > 60) clearInterval(w8);
  }, 1000);
})();
