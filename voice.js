/* Admin login voice guide. Clips: voice/1..9.mp3; institute name clip: institutes/{id}.welcomeVoice */
(function () {
  "use strict";
  var KEY = "vs_voice_inst", p = new Audio(), q = [], last = [], waiting = null;
  function get(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function next() {
    var s = q.shift(); if (!s) return;
    p.src = /^(data|blob):/.test(s) ? s : "voice/" + s + ".mp3";
    var r = p.play();
    if (r) r.catch(function (e) {
      if (e && e.name === "NotAllowedError") { q.unshift(s); waiting = true; } else if (!e || e.name !== "AbortError") next();
    });
  }
  p.onended = p.onerror = next;
  document.addEventListener("click", function () { if (waiting) { waiting = false; next(); } });
  function say() { last = [].slice.call(arguments); q = last.slice(); waiting = false; p.pause(); next(); return true; }
  function stop() { q = []; waiting = false; p.pause(); }
  function instId() {
    var id = "";
    try { id = (window.VSLock && window.VSLock.id()) || window.VS_LOCK_INSTITUTE || ""; } catch (e) {}
    try { id = id || (typeof getCurrentAdminInstituteId === "function" && getCurrentAdminInstituteId()) || ""; } catch (e) {}
    return id || get(KEY);
  }
  function nameClip() {
    var id = instId(), base = String((window.VS_CONFIG || {}).workerUrl || "").replace(/\/+$/, "");
    if (!id) return Promise.resolve("");
    var saved = get("vs_voice_" + id);
    var fresh = !base ? Promise.resolve(saved) : fetch(base + "/public/institute?id=" + encodeURIComponent(id))
      .then(function (r) { return r.json(); })
      .then(function (j) { var v = (j && j.institute && j.institute.welcomeVoice) || ""; if (j && j.ok !== false) set("vs_voice_" + id, v); return v; })
      .catch(function () { return saved; });
    if (saved) return Promise.resolve(saved);
    return Promise.race([fresh, new Promise(function (ok) { setTimeout(ok, 1500, ""); })]);
  }
  function loggedIn() {
    try { if (isAdminLoggedIn()) return true; } catch (e) {}
    try { if (getStudentSession()) return true; } catch (e) {}
    return false;
  }
  function $(i) { return document.getElementById(i); }
  function val(i) { return (($(i) || {}).value || "").trim(); }
  function seen(e) { return !!(e && e.offsetParent !== null); }
  var FORMS = { "admin-login-form": 2, "student-login-form": "s13", "student-register-form": "s1", "student-forgot-form": "s19" };
  var hold = 0, asked = {}, timer;
  function current() { return Object.keys(FORMS).filter(function (i) { return seen($(i)); })[0] || ""; }
  function once(key, clip) { if (asked[key]) return; asked[key] = 1; say(clip); }
  function later(fn) { clearTimeout(timer); timer = setTimeout(fn, 1200); }
  function inst(i) { return seen($(i)) && !val(i); }
  function step(id, typing) {
    var v = val(id), ten = /^\d{10}$/.test(v.replace(/\D/g, "").slice(-10));
    if (id === "admin-id") { if (!typing && v) once(id, 3); }
    else if (id === "admin-password") { if (typing && v.length >= 6) later(function () { say(4); }); }
    else if (id === "login-mobile") { if (ten) once(id, inst("login-institute") ? "s14" : "s15"); }
    else if (id === "login-institute") { if (!typing && v) say("s15"); }
    else if (id === "login-password") { if (typing && v.length >= 4) later(function () { once(id, "s16"); }); }
    else if (id === "register-name") { if (!typing && v.length >= 2) once(id, "s2"); }
    else if (id === "register-mobile") { if (ten) once(id, "s3"); }
    else if (id === "register-password") { if (typing && v.length >= 4) later(function () { once(id, "s4"); }); }
    else if (id === "register-password-confirm") { if (v && v === val("register-password")) once(id, "s5"); }
    else if (id === "register-pin") { if (v.length === 4) once(id, inst("register-institute") ? "s14" : seen($("register-institute-code")) ? "s6" : "s7"); }
    else if (id === "register-institute") { if (!typing && v) setTimeout(function () { say(seen($("register-institute-code")) ? "s6" : "s7"); }, 100); }
    else if (id === "register-institute-code") { if (!typing && v) say("s7"); }
    else if (id === "register-class") { if (!typing && v) say("s8"); }
    else if (id === "register-age-group") { if (!typing && v === "adult") say("s9"); }
    else if (id === "register-guardian-mobile") { if (ten) once(id, "s9"); }
    else if (id === "register-legal-consent" || id === "register-guardian-consent") { if (!typing && $("register-legal-consent").checked && $("register-guardian-consent").checked) say("s10"); }
    else if (id === "forgot-mobile") { if (ten) once(id, inst("forgot-institute") ? "s14" : "s20"); }
    else if (id === "forgot-institute") { if (!typing && v) say("s20"); }
    else if (id === "forgot-pin") { if (v.length === 4) once(id, "s21"); }
    else if (id === "forgot-new-password") { if (typing && v.length >= 4) later(function () { once(id, "s22"); }); }
    else if (id === "forgot-new-password-confirm") { if (v && v === val("forgot-new-password")) once(id, "s23"); }
  }
  function init() {
    var shown = current(), submitted = false;
    var obs = new MutationObserver(function () {
      var now = current();
      if (now === shown) return;
      shown = now; asked = {}; clearTimeout(timer);
      if (loggedIn()) { if (submitted) say("s18"); submitted = false; return; }
      if (Date.now() < hold) return;
      if (now) say(FORMS[now]); else stop();
    });
    var watched = [];
    Object.keys(FORMS).forEach(function (i) {
      for (var e = $(i); e && e !== document.documentElement; e = e.parentElement)
        if (watched.indexOf(e) < 0) { watched.push(e); obs.observe(e, { attributes: true, attributeFilter: ["class", "style", "hidden"] }); }
    });
    document.addEventListener("input", function (e) { step(e.target.id, true); });
    document.addEventListener("change", function (e) { step(e.target.id, false); });
    document.addEventListener("submit", function (e) {
      if (!FORMS[e.target.id]) return;
      clearTimeout(timer); stop(); submitted = /^student-(login|register)/.test(e.target.id);
    }, true);
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("#student-login-mode-btn");
      if (b && shown === "student-login-form" && !loggedIn()) say("s13");
    });
    var btn = document.createElement("button");
    btn.type = "button"; btn.id = "vs-voice-btn"; btn.textContent = "🔊"; btn.setAttribute("aria-label", "आवाज़ दोबारा सुनें");
    var css = document.createElement("style");
    css.textContent = "#vs-voice-btn{position:fixed!important;top:calc(env(safe-area-inset-top,0px) + 14px)!important;right:12px!important;z-index:99999!important;width:36px!important;height:36px!important;min-width:0!important;min-height:0!important;margin:0!important;padding:0!important;border:0!important;border-radius:50%!important;background:#fff!important;box-shadow:0 2px 8px rgba(0,40,120,.28)!important;font-size:18px!important;line-height:36px!important;text-align:center!important;cursor:pointer}#vs-voice-btn[hidden]{display:none!important}";
    document.head.appendChild(css);
    btn.onclick = function () { var c = current(); if (last.length) say.apply(null, last); else if (c) say(FORMS[c]); };
    document.body.appendChild(btn);
    function place() { btn.hidden = !current() || loggedIn(); }
    place();
    new MutationObserver(place).observe(document.body, { attributes: true, subtree: true, attributeFilter: ["class", "style", "hidden"] });
    if (!loggedIn()) nameClip().then(function (n) { if (!loggedIn()) say.apply(null, n ? [n, 1] : [1]); });
  }
  function resetDone() { hold = Date.now() + 2000; say("s25"); }
  window.VSVoice = { resetDone: resetDone, say: say, stop: stop, remember: function (id) { if (id) { set(KEY, id); nameClip(); } } };
  if (document.readyState === "complete") init(); else window.addEventListener("load", init);
})();
