/* Admin login voice guide. Clips: voice/1..9.mp3; institute name clip: institutes/{id}.welcomeVoice */
(function () {
  "use strict";
  var KEY = "vs_voice_inst", p = new Audio(), q = [], last = [], waiting = null;
  function get(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function next() {
    var s = q.shift(); if (!s) return;
    p.src = typeof s === "number" ? "voice/" + s + ".mp3" : s;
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
  function init() {
    var form = document.getElementById("admin-login-form"), id = document.getElementById("admin-id"), pw = document.getElementById("admin-password");
    if (!form || !id || !pw) return;
    var shown = !form.classList.contains("hidden"), askedPw = "", t;
    new MutationObserver(function () {
      var now = !form.classList.contains("hidden");
      if (now === shown) return;
      shown = now;
      if (loggedIn()) return;
      if (now) say(2); else stop();
    }).observe(form, { attributes: true, attributeFilter: ["class"] });
    id.addEventListener("change", function () { if (id.value.trim() && !pw.value && askedPw !== id.value) { askedPw = id.value; say(3); } });
    pw.addEventListener("input", function () { clearTimeout(t); t = setTimeout(function () { if (pw.value.length >= 6) say(4); }, 1200); });
    form.addEventListener("submit", function () { clearTimeout(t); stop(); });
    var b = document.createElement("button");
    b.type = "button"; b.textContent = "🔊"; b.setAttribute("aria-label", "आवाज़ दोबारा सुनें");
    b.style.cssText = "background:none;border:0;font-size:1.8rem;cursor:pointer;display:block;margin:8px auto";
    b.onclick = function () { if (last.length) say.apply(null, last); else say(2); };
    form.appendChild(b);
    if (!loggedIn()) nameClip().then(function (n) { if (form.classList.contains("hidden") && !loggedIn()) say.apply(null, n ? [n, 1] : [1]); });
  }
  window.VSVoice = { say: say, stop: stop, remember: function (id) { if (id) { set(KEY, id); nameClip(); } } };
  if (document.readyState === "complete") init(); else window.addEventListener("load", init);
})();
