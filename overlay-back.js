/* v266 — Android Back button: Batch (admin + student) aur admin/student pages (Tests, Students, More...) ab Back se band hote hain.
   Pehle ye overlay history me the hi nahi, isliye Back dabane par kuch nahi hota tha / "dobara Back dabayein" aata tha.
   back-button-guard.js se PEHLE load hota hai; sirf tab kaam karta hai jab koi overlay khula ho, warna guard ko hi chhod deta hai. */
(function () {
  "use strict";
  var pushed = false, ignore = 0, raf = 0, watched = {};
  function $(i) { return document.getElementById(i); }
  function vis(el) { return !!el && el.isConnected && !el.classList.contains("bm-hidden") && !el.classList.contains("hidden") && !el.classList.contains("sac-hide") && el.style.display !== "none"; }
  function top() {
    /* v411: Attendance/Classes (sac-ov) aur Question Reports (qra-ov) ab Back se band hote hain */
    if (vis($("qra-ov"))) return "qra-ov";
    if (genOn()) return "generator-box";
    if ($("fm-scr")) return "fm-scr";
    if (vis($("sac-ov"))) return "sac-ov";
    if (vis($("bm-admin"))) return "bm-admin";
    if (vis($("bm-student"))) return "bm-student";
    var p = $("sn-page"); if (p && p.style.display === "block") return "sn-page";
    return "";
  }
  /* Paper Generator (admin ke andar iframe, full screen): Back = pehle panel/sheet band, phir Answer Key se Preview, phir Admin Panel */
  function genOn() { var g = $("generator-box"); return !!g && g.isConnected && !g.classList.contains("hidden") && g.getClientRects().length > 0; }
  function genBack() {
    try {
      var f = $("qgen-iframe"), w = f && f.contentWindow, d = w && w.document;
      if (d) {
        var sb = d.getElementById("sidebar");
        if (sb && sb.classList.contains("mobile-open")) { sb.classList.remove("mobile-open"); d.body.classList.remove("pm-qg-open"); return true; }
        var sh = d.getElementById("qg-sheet");
        if (sh && sh.classList.contains("on")) { sh.classList.remove("on"); return true; }
        if (d.body.classList.contains("qg-akey") && w.switchMainTab) { w.switchMainTab("preview"); return true; }
      }
    } catch (e) {}
    try { if (window.vsAdminHome) window.vsAdminHome(); else if (window.backToAdminDashboard) window.backToAdminDashboard(); } catch (e) {}
    return false;
  }
  function ctx() { try { return window.VSBatch && window.VSBatch.ctx ? window.VSBatch.ctx() : null; } catch (e) { return null; } }
  function push() { try { history.pushState(Object.assign({}, history.state || {}, { ov: 1 }), "", location.href); pushed = true; } catch (e) {} }
  function check() {
    raf = 0; var t = top();
    if (t && !pushed) push();
    else if (!t && pushed) { pushed = false; if (history.state && history.state.ov) { ignore++; try { history.back(); } catch (e) { ignore--; } } }
  }
  function sched() { if (!raf) raf = requestAnimationFrame(check); }
  function attach() {
    ["bm-admin", "bm-student", "sn-page", "sac-ov", "qra-ov", "generator-box"].forEach(function (id) {
      var el = $(id); if (el && watched[id] !== el) { watched[id] = el; new MutationObserver(sched).observe(el, { attributes: true, attributeFilter: ["class", "style"] }); }
    });
    sched();
  }
  new MutationObserver(attach).observe(document.documentElement, { childList: true, subtree: false });
  new MutationObserver(attach).observe(document.body || document.documentElement, { childList: true });
  document.addEventListener("DOMContentLoaded", attach); attach();

  function clickNav(id) { var b = document.querySelector("#" + id + ' [data-k="home"]'); if (b) { b.click(); return true; } return false; }
  function goHome() { if (!clickNav("an-nav")) clickNav("sn-nav"); }

  /* Back dabane par: true = overlay abhi bhi khula (ek level peeche gaye), false = band ho gaya */
  function back(t) {
    if (t === "generator-box") return genBack();
    if (t === "fm-scr") { try { if (window.__fmBack) return window.__fmBack(); } catch (e) {} var o = $("fm-scr"); o && o.remove(); return false; }
    if (t === "qra-ov") { var q = $("qra-ov"); q && (q.style.display = "none"); return false; }
    if (t === "sac-ov") { var a0 = $("sac-ov"); a0 && a0.classList.add("sac-hide"); return false; }
    var c = ctx();
    var modal = document.querySelector(".bm-viewer, .bm-modal");
    if (modal && (t === "bm-admin" || t === "bm-student")) {
      var x = modal.querySelector("[data-x],[data-c]"); if (x) x.click(); else modal.remove();
      return true;
    }
    if (t === "bm-admin") {
      if (c && c.A && c.A.view && c.A.view !== "dash" && c.adminGo) { try { c.A.touched = true; c.adminGo("dash"); return true; } catch (e) {} }
      var a = $("bm-admin"); a && a.remove(); goHome(); return false;
    }
    if (t === "bm-student") {
      if (c && c.S && c.S.cur && c.S.inHome === false && c.sHome) { try { c.sHome(); return true; } catch (e) {} }
      try { c && c.closeStudent && c.closeStudent(); } catch (e) {}
      var o = $("bm-student"); o && o.classList.add("bm-hidden");
      goHome(); return false;
    }
    if (t === "sn-page") {
      var bk = document.querySelector('#sn-page [data-a="back"]');
      if (bk) { bk.click(); return top() === "sn-page"; }
      goHome(); return false;
    }
    return false;
  }

  /* v411: overlay band hote hi koi section (leaderboard, practice...) khule to us section ki history entry
     overlay wali entry ki jagah le leti hai (replace) — warna ek bachi hui purani entry Back ko "atka" deti thi. */
  window.__ovOpen = function () { return !!top(); };
  window.__ovAdopt = function () {
    if (pushed && !top() && history.state && history.state.ov) { pushed = false; return true; }
    return false;
  };

  window.addEventListener("popstate", function (e) {
    if (ignore > 0) { ignore--; e.stopImmediatePropagation(); return; }
    var t = top(); if (!t) return;           /* koi overlay nahi — guard apna kaam kare */
    e.stopImmediatePropagation();
    pushed = false;
    var keep = false; try { keep = back(t); } catch (err) { console.warn(err); }
    if (keep || top()) { if (!pushed) push(); }
    sched();
  }, true);
})();
