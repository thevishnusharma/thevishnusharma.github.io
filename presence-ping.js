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
  function ping() {
    if (document.visibilityState === "hidden") return;
    var w = who(); if (!w) return;
    try {
      var db = firebase.firestore(), data = { role: w.role, lastSeen: firebase.firestore.FieldValue.serverTimestamp() };
      if (w.inst) data.instituteId = String(w.inst);
      lastId = w.id;
      db.collection("presence").doc(w.id).set(data).catch(function () {});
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
