/* Lag fix: (1) kam RAM/CPU wale phone par "lite" (blur band), (2) OMR scan camera khulte hi sab blur/animation band.
   ?lite=1 se zabardasti ON, ?lite=0 se zabardasti OFF (is device par yaad rakhta hai). */
(function () {
  var h = document.documentElement;
  try { var q = /[?&]lite=([01])/.exec(location.search); if (q) localStorage.setItem("vs_lite", q[1]); } catch (e) {}
  try { var sq = /[?&]scanq=(hi|std|low)/.exec(location.search); if (sq) localStorage.setItem("vs_scan_q", sq[1]); } catch (e) {}
  function low() { try { var m = navigator.deviceMemory, c = navigator.hardwareConcurrency; return (m && m <= 4) || (c && c <= 4); } catch (e) { return false; } }
  var pref = null; try { pref = localStorage.getItem("vs_lite"); } catch (e) {}
  if (pref === "1" || (pref !== "0" && low())) h.classList.add("lg-lite");
  function watch() {
    var ov = document.getElementById("examgr-scan-overlay"); if (!ov) return false;
    function upd() { h.classList.toggle("lg-scan", !ov.classList.contains("hidden")); }
    upd(); try { new MutationObserver(upd).observe(ov, { attributes: true, attributeFilter: ["class"] }); } catch (e) {}
    return true;
  }
  if (!watch()) document.addEventListener("DOMContentLoaded", watch);
})();

/* snP(fn): fn ko NEXT paint ke baad chalata hai -> click par screen/section pehle dikhta hai, bhaari render baad me (click turant open lagta hai). */
window.snP = function (f) {
  var raf = window.requestAnimationFrame || function (c) { return setTimeout(c, 0); };
  raf(function () { setTimeout(function () { try { f(); } catch (e) { try { console.error(e); } catch (_) {} } }, 0); });
};

/* ---- BOOT GUARD (v5): logged-in user ko startup par login form ka flash na dikhe ----
   Pehle: page khulte hi Student Login form dikhta tha, 1-3 second baad session restore hone par Admin Home / Student Home aata tha
   (layout 2-3 baar kood-ta tha). Ab: agar localStorage me pehle se admin/student session + last view hai to login form chhupa kar halka shimmer
   dikhate hain, aur asli screen (#admin-panel / #student-form) dikhte hi guard hat jaata hai. Logged-out user par kuch nahi badalta.
   Safety: 6 sec baad ya kisi bhi tap par guard khud hat jaata hai. */
(function () {
  var h = document.documentElement, want = "";
  try {
    var lv = JSON.parse(localStorage.getItem("vishnu_last_view_v1") || "null"), mode = lv && lv.mode;
    if (localStorage.getItem("vishnu_admin_logged_in") === "true" && mode === "admin") want = "admin-panel";
    else if (localStorage.getItem("vishnu_student_session") && mode === "student") want = "student-form";
  } catch (e) {}
  if (!want) return;
  h.classList.add("vs-boot");
  var st = document.createElement("style");
  st.textContent = "html.vs-boot #student-auth-screen,html.vs-boot #admin-login-form{display:none!important}" +
    "html.vs-boot .main-wrap::before{content:'';display:block;height:150px;margin:14px;border-radius:24px;background:linear-gradient(90deg,#e4e8f2 25%,#f3f5fb 50%,#e4e8f2 75%);background-size:200% 100%;animation:vsSk 1.1s linear infinite}" +
    "@keyframes vsSk{to{background-position:-200% 0}}";
  (document.head || h).appendChild(st);
  var done = false;
  function stop() { if (done) return; done = true; h.classList.remove("vs-boot"); try { mo && mo.disconnect(); } catch (e) {} }
  function ready() { var el = document.getElementById(want); return !!el && !el.classList.contains("hidden"); }
  var mo = null;
  function arm() {
    var el = document.getElementById(want);
    if (el && ready()) return stop();
    if (el && window.MutationObserver) { mo = new MutationObserver(function () { if (ready()) stop(); }); mo.observe(el, { attributes: true, attributeFilter: ["class"] }); }
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", arm) : arm();
  setTimeout(stop, 6000);
  document.addEventListener("pointerdown", stop, { once: true, passive: true });
})();
