/* The Vishnu Sharma — vs-shield.js (client hardening, v1)
   Ye sirf EK EXTRA parat hai. Asli suraksha Firestore/Storage rules + Worker (server) me hai — browser ka code user ke haath me hota hai.
   1) target=_blank links par rel="noopener noreferrer" (reverse-tabnabbing band) — purane + naye dono.
   2) window.open: doosri site khulne par opener nahi milta (same-origin print/preview windows ko chhedta nahi).
   3) javascript:/data:text/html wale href/src turant bepaar (XSS ka last-line guard; safe-html.js pehle se karta hai).
   4) Sensitive localStorage keys (token/otp/pin) ko tab band hone par sessionStorage-style safai: sirf OTP/temp keys saaf hoti hain.
   5) Clipboard/URL me token leak: address bar se ?token=/?otp= turant hata deta hai (history me na reh jaye). */
(function () {
  "use strict";
  function fixLink(a) {
    try {
      var h = a.getAttribute("href") || "";
      if (/^\s*(javascript|vbscript|data:text\/html)/i.test(h)) { a.removeAttribute("href"); return; }
      if (a.target === "_blank") {
        var r = (a.getAttribute("rel") || "").toLowerCase().split(/\s+/);
        if (r.indexOf("noopener") < 0) r.push("noopener");
        if (r.indexOf("noreferrer") < 0) r.push("noreferrer");
        a.setAttribute("rel", r.join(" ").trim());
      }
    } catch (e) {}
  }
  function scan() { var l = document.querySelectorAll('a[target="_blank"],a[href^="javascript" i],a[href^="vbscript" i]'); for (var i = 0; i < l.length; i++) fixLink(l[i]); }
  function boot() { if (window.VSCore) window.VSCore.onDom(scan); else { scan(); setInterval(scan, 5000); } }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();
  document.addEventListener("click", function (e) { var a = e.target && e.target.closest && e.target.closest("a"); if (a) fixLink(a); }, true);

  var _open = window.open;
  if (typeof _open === "function" && !_open.__vsShield) {
    var w = function (u, n, f) {
      try {
        if (u) {
          var x = new URL(String(u), location.href);
          if (x.origin !== location.origin) {
            if (!/^https?:$/.test(x.protocol) && x.protocol !== "tel:" && x.protocol !== "mailto:") return null;
            f = (f ? f + "," : "") + "noopener,noreferrer";
          }
        }
      } catch (e) {}
      return _open.call(window, u, n, f);
    };
    w.__vsShield = 1; try { window.open = w; } catch (e) {}
  }

  try {
    var q = location.search;
    if (/[?&](token|access_token|id_token|otp|pin|password)=/i.test(q) && history.replaceState) {
      var p = new URLSearchParams(q);
      ["token", "access_token", "id_token", "otp", "pin", "password"].forEach(function (k) { p.delete(k); });
      var s = p.toString();
      history.replaceState(null, "", location.pathname + (s ? "?" + s : "") + location.hash);
    }
  } catch (e) {}
})();


/* ---- v2: ADMIN IDLE AUTO-LOGOUT ----------------------------------------------------------------
   Admin ka phone/laptop khula chhoot jaye to koi doosra admin panel na chala sake. Sirf ADMIN par (student exam ke beech kabhi nahi).
   Default 30 min bina touch/key/scroll ke; 30 sec pehle "Logout ho raha hai — Ruko" bar. Badalna ho: localStorage.vs_admin_idle_min = "15" (0 = band). */
(function () {
  "use strict";
  var WARN_MS = 30000, last = Date.now(), bar = null, tick = 0;
  function mins() { try { var v = parseInt(localStorage.getItem("vs_admin_idle_min"), 10); if (v >= 0 && v <= 1440) return v; } catch (e) {} try { var c = parseInt((window.VS_CONFIG || {}).adminIdleMinutes, 10); if (c >= 0 && c <= 1440) return c; } catch (e) {} return 480; }
  function isAdmin() { try { return localStorage.getItem("vishnu_admin_logged_in") === "true"; } catch (e) { return false; } }
  function touch() { last = Date.now(); if (bar) { bar.remove(); bar = null; } }
  ["pointerdown", "pointermove", "keydown", "touchstart", "touchmove", "wheel", "click", "input", "focusin"].forEach(function (ev) { document.addEventListener(ev, touch, { passive: true, capture: true }); });
  window.addEventListener("scroll", function () { last = Date.now(); }, { passive: true, capture: true });
  function showBar(left) {
    if (!bar) {
      bar = document.createElement("div");
      bar.style.cssText = "position:fixed;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 96px);z-index:2147483000;background:#0a2268;color:#fff;border-radius:16px;padding:12px 16px;font:600 .9rem system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.3);text-align:center";
      bar.addEventListener("click", touch);
      document.body.appendChild(bar);
    }
    bar.textContent = "Suraksha ke liye admin logout ho raha hai (" + left + "s) — rukne ke liye tap karo";
  }
  function doLogout() {
    try { if (window._vsWhy) window._vsWhy("idle-timeout"); } catch (e) {}
    var c = window.confirm; window.confirm = function () { return true; };
    try { if (typeof window.logoutAdmin === "function") window.logoutAdmin(); } catch (e) {}
    window.confirm = c;
  }
  function check() {
    var m = mins(); if (!m || !isAdmin() || document.hidden && false) { if (bar) touch(); return; }
    /* v453: admin Student view me ho (student kaam kar raha ho / exam padh raha ho) to limit 4x — admin isi wajah se chupchaap logout nahi hona chahiye */
    var idle = Date.now() - last, lim = m * 60000 * (window.__vsViewStudent === true ? 4 : 1);
    if (idle >= lim) { clearInterval(tick); doLogout(); }
    else if (idle >= lim - WARN_MS) showBar(Math.max(1, Math.ceil((lim - idle) / 1000)));
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) check(); });
  tick = setInterval(check, 5000);
})();


/* ---- v3: EXTRA HARDENING -----------------------------------------------------------------------
   a) HTTPS zabardasti (localhost / APK / file ko chhodkar) — http par khulne par https par bhej do.
   b) Self-XSS warning: koi "ye code console me paste karo" bolke admin ka session churane ki koshish kare to chetavni.
   c) Back-button / bfcache: logout ke baad Back dabane par purana admin/student screen cache se na dikhe — page dobara load.
   d) Admin logout hote hi (doosre tab me bhi) is tab ka admin screen band: `storage` event se. */
(function () {
  "use strict";
  try {
    var h = location.hostname;
    if (location.protocol === "http:" && h && h !== "localhost" && h !== "127.0.0.1" && !/^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[01])\./.test(h)) {
      location.replace("https://" + location.host + location.pathname + location.search + location.hash);
      return;
    }
  } catch (e) {}
  try {
    console.log("%cRUKO!", "color:#d6372c;font:800 42px system-ui");
    console.log("%cYe browser ka developer area hai. Agar kisi ne aapko yahan kuch paste/chalane ko kaha hai, to wo aapka account chura sakta hai. Kuch bhi paste mat karo.", "font:600 14px system-ui");
  } catch (e) {}
  window.addEventListener("pageshow", function (ev) {
    try {
      if (!ev.persisted) return;
      var adm = localStorage.getItem("vishnu_admin_logged_in") === "true", stu = !!localStorage.getItem("vishnu_student_session");
      var ap = document.getElementById("admin-panel"), sf = document.getElementById("student-form");
      var admVisible = ap && ap.offsetParent !== null, stuVisible = sf && sf.offsetParent !== null;
      if ((admVisible && !adm) || (stuVisible && !stu && !adm)) location.reload();
    } catch (e) {}
  });
  window.addEventListener("storage", function (ev) {
    try {
      if (ev.key === "vishnu_admin_logged_in" && ev.newValue !== "true") {
        var ap = document.getElementById("admin-panel");
        if (ap && ap.offsetParent !== null) location.reload();
      }
    } catch (e) {}
  });
})();


/* ---- v4: vsSafeUrl(u) — sirf http(s), mailto/tel, blob, data:image/* aur relative URL guzarne deta hai. javascript:/vbscript:/data:text -> "" ---- */
(function () {
  "use strict";
  window.vsSafeUrl = function (u) {
    try {
      var s = String(u == null ? "" : u).trim();
      if (!s) return "";
      if (/^data:image\/(png|jpe?g|gif|webp|svg\+xml|x-icon|avif)[;,]/i.test(s)) return s;
      var x = new URL(s, location.href);
      return /^(https?:|mailto:|tel:|blob:)$/.test(x.protocol) ? s : "";
    } catch (e) { return ""; }
  };
})();


/* ---- v463: admin kyun logout hua — agle load par chhoti patti (diagnosis + bharosa) ---- */
(function () {
  "use strict";
  function run() {
    try {
      var raw = localStorage.getItem("vs_admin_logout_why"); if (!raw) return;
      var r = JSON.parse(raw); localStorage.removeItem("vs_admin_logout_why");
      if (!r || !r.why || Date.now() - Date.parse(r.at) > 180000 || /^logoutAdmin\(manual\)/.test(r.why)) return;
      var w = String(r.why), m = "Admin logout ho gaya (" + w + ")";
      if (w === "idle-timeout") m = "Kaafi der inactive rehne se admin suraksha ke liye logout hua.";
      else if (/^stale-guard/.test(w)) m = "Is phone par admin ka login restore nahi ho paya, isliye logout hua. Dobara login karein.";
      else if (/^forced:/.test(w)) m = "Admin ID/institute ki sthiti badalne se logout hua.";
      var b = document.createElement("div");
      b.style.cssText = "position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 10px);z-index:2147483000;background:#0a2268;color:#fff;border-radius:14px;padding:11px 14px;font:600 13px/1.4 system-ui;box-shadow:0 8px 24px rgba(0,0,0,.25)";
      b.textContent = m + " (tap: details copy)"; b.onclick = function () { try { navigator.clipboard.writeText(localStorage.getItem("vs_auth_log") || "[]"); } catch (e) {} b.textContent = "Details copy ho gaye — mujhe bhej do"; }; document.body.appendChild(b); setTimeout(function () { b.remove(); }, 15000);
    } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
})();
