/* The Vishnu Sharma — SMOOTH UI helper (v1.4.7)
   1) Koi bhi full-screen overlay (Batch, Analysis/More, Settings, Admin panel) khulte hi <html> par `sn-ovl` class lagti hai
      -> peeche ka home page scroll/paint band (smooth-ui.css dekhein). Band hote hi class hat jaati hai.
   2) Sirf class/style badalne par chalta hai — koi timer/polling nahi, isliye CPU par bojh nahi.
   3) Exam/Result/Solution screen par kuch nahi karta (unka apna logic hai). */
(function () {
  "use strict";
  var root = document.documentElement, IDS = ["bm-student", "sn-page", "ssp-page", "asp-page", "bm-admin"], watched = {}, raf = 0;

  function isOpen(el) {
    if (!el || !el.isConnected) return false;
    if (el.classList.contains("bm-hidden") || el.classList.contains("hidden")) return false;
    var d = el.style.display; if (d === "none") return false;
    if (el.id === "sn-page" || el.id === "ssp-page" || el.id === "asp-page") return d === "block" || d === "flex";
    return true;                      /* bm-student / bm-admin: bm-hidden na ho to khule hain */
  }
  function update() {
    raf = 0;
    var on = false;
    for (var i = 0; i < IDS.length; i++) { if (isOpen(document.getElementById(IDS[i]))) { on = true; break; } }
    if (on !== root.classList.contains("sn-ovl")) root.classList.toggle("sn-ovl", on);
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(update); }
  var mo = new MutationObserver(function (muts) {
    for (var i = 0; i < muts.length; i++) {
      var m = muts[i];
      if (m.type === "childList") { attach(); break; }
    }
    schedule();
  });
  function attach() {
    for (var i = 0; i < IDS.length; i++) {
      var el = document.getElementById(IDS[i]);
      if (el && !watched[IDS[i]] || (el && watched[IDS[i]] !== el)) {
        watched[IDS[i]] = el;
        mo.observe(el, { attributes: true, attributeFilter: ["class", "style"] });
      }
    }
  }
  function boot() {
    attach();
    /* overlays baad me bante hain (body me append) -> sirf body ke direct children ka add/remove dekho */
    mo.observe(document.body, { childList: true });
    schedule();
  }
  if (document.body) boot(); else document.addEventListener("DOMContentLoaded", boot);
  /* Android back / app resume par state sahi rakhna */
  document.addEventListener("visibilitychange", function () { if (!document.hidden) schedule(); });
  window.addEventListener("pageshow", schedule);
})();

/* ---- v201 INSTANT CLICK LAYER -------------------------------------------------------------
   a) Har "smooth" scroll turant (instant) — scrollIntoView/scrollTo/scrollBy/scroll ka animation 300-600ms leta tha,
      isi se screen badalte waqt page "slide" hota dikhta tha aur click dheema lagta tha.
   b) iOS/Android WebView me :active (tap feedback) turant chale, isliye passive touchstart listener. */
(function () {
  "use strict";
  function fix(a) { try { if (a && typeof a === "object" && a.behavior === "smooth") { var o = {}; for (var k in a) o[k] = a[k]; o.behavior = "auto"; return o; } } catch (e) {} return a; }
  function wrap(proto, name) {
    var f = proto && proto[name]; if (typeof f !== "function" || f.__snFast) return;
    var w = function (a, b) { return arguments.length > 1 ? f.call(this, a, b) : f.call(this, fix(a)); };
    w.__snFast = 1; try { proto[name] = w; } catch (e) {}
  }
  ["scrollIntoView", "scrollTo", "scrollBy", "scroll"].forEach(function (n) { wrap(Element.prototype, n); });
  ["scrollTo", "scrollBy", "scroll"].forEach(function (n) { wrap(window, n); wrap(Window.prototype, n); });
  document.addEventListener("touchstart", function () {}, { passive: true });
})();

/* ---- NAV DOCK (v2): nav dikhe tabhi neeche ki patti (smooth-ui.css #11). --dock-h = nav ke upar 14px se screen ke neeche tak. ---- */
(function () {
  "use strict";
  var de = document.documentElement, raf = 0, last = "";
  function pick() {
    var ids = ["an-nav", "sn-nav"];
    for (var i = 0; i < ids.length; i++) {
      var n = document.getElementById(ids[i]);
      if (n && n.getClientRects().length && getComputedStyle(n).visibility !== "hidden") return n;
    }
    var o = document.querySelector(".oa-tab");           /* doosra floating tab bar (Admin analysis) */
    if (o && o.getClientRects().length && getComputedStyle(o).visibility !== "hidden") return o;
    return null;
  }
  function update() {
    raf = 0;
    var n = pick(), on = false, h = 0;
    if (n) {
      var r = n.getBoundingClientRect();
      if (r.height > 0) {
        var t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        on = !!t && n.contains(t);                       /* koi upar ka overlay (Batch Admin, popup) nav ko dhak raha ho to patti nahi */
        h = Math.max(0, Math.round(window.innerHeight - r.top + 14));
      }
    }
    var key = on + ":" + h; if (key === last) return; last = key;
    if (on) de.style.setProperty("--dock-h", h + "px");
    de.classList.toggle("has-dock", on);
  }
  function sched() { if (!raf) raf = requestAnimationFrame(update); }
  function boot() {
    try { new MutationObserver(sched).observe(de, { attributes: true, attributeFilter: ["class"] }); } catch (e) {}
    try { new MutationObserver(sched).observe(document.body, { childList: true }); } catch (e) {}
    window.addEventListener("resize", sched); window.addEventListener("orientationchange", sched);
    document.addEventListener("click", function () { setTimeout(sched, 60); setTimeout(sched, 400); }, true);
    (window.VSCore ? window.VSCore.every : function (f, ms) { return setInterval(function () { if (!document.hidden) f(); }, ms); })(sched, 2500);   /* sasta safety-net */
    sched();
  }
  document.body ? boot() : document.addEventListener("DOMContentLoaded", boot);
})();


/* ---- v4: SCROLL-IDLE + IMAGE DECODE ------------------------------------------------------------
   a) Scroll ke dauran <html>.vs-scrolling (smooth-ui.css #15): hit-testing aur infinite animations pause -> scroll 60fps.
      Passive + capture listener (scroll bubble nahi karta, isliye capture) — har inner scroll container ke liye ek hi listener.
   b) Naye <img> par decoding=async + (agar viewport ke neeche) loading=lazy -> main thread decode se nahi atakta. */
(function () {
  "use strict";
  var de = document.documentElement, on = false, t = 0;
  function off() { t = 0; on = false; de.classList.remove("vs-scrolling"); }
  function onScroll() {
    if (!on) { on = true; de.classList.add("vs-scrolling"); }
    clearTimeout(t); t = setTimeout(off, 140);
  }
  document.addEventListener("scroll", onScroll, { passive: true, capture: true });
  /* touch ho to tap par scrolling-lock turant hat jaaye (pointer-events:none tap kha na jaye) */
  document.addEventListener("touchstart", function () { if (on) { clearTimeout(t); off(); } }, { passive: true, capture: true });
  document.addEventListener("pointerdown", function () { if (on) { clearTimeout(t); off(); } }, { passive: true, capture: true });

  function imgs() {
    var l = document.images;
    for (var i = 0; i < l.length; i++) {
      var im = l[i];
      if (im.__vsImg) continue; im.__vsImg = 1;
      try {
        if (!im.hasAttribute("decoding")) im.decoding = "async";
        if (!im.hasAttribute("loading") && !im.closest("#app-splash-screen,.sp-box,header,#sn-nav,#an-nav")) {
          var r = im.getBoundingClientRect();
          if (r.top > window.innerHeight * 1.2) im.loading = "lazy";
        }
      } catch (e) {}
    }
  }
  function boot() { if (window.VSCore) window.VSCore.onDom(imgs); else { imgs(); setInterval(imgs, 4000); } }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();
})();


/* ---- v6: HAPTIC TICK — nav / tile / button tap par 8ms halka vibrate (Android WebView; iOS par chupchaap skip). Reduce-motion me band. ---- */
(function () {
  "use strict";
  if (!navigator.vibrate) return;
  try { if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return; } catch (e) {}
  var last = 0;
  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest && e.target.closest("#sn-nav button,#an-nav button,.sn-tile,.cd-card,.btn-primary,.mode-btn");
    if (!t) return;
    var n = Date.now(); if (n - last < 120) return; last = n;
    try { navigator.vibrate(8); } catch (x) {}
  }, { passive: true, capture: true });
})();


/* ---- v7: PERF HUD loader — sirf ?perf=1 par (yaad rakhta hai), normal users ko kuch load nahi hota ---- */
(function () {
  try {
    var q = /[?&]perf=([01])/.exec(location.search);
    if (q) localStorage.setItem("vs_perf", q[1]);
    if (localStorage.getItem("vs_perf") === "1") { var s = document.createElement("script"); s.src = "perf-hud.js?v=1"; document.head.appendChild(s); }
  } catch (e) {}
})();

/* Paper Generator load hote hi loader hatao (8s ke baad har haal mein) */
;(function(){
  var f=document.getElementById("qgen-iframe"),b=document.getElementById("generator-box");
  if(!f||!b)return;
  function done(){b.classList.add("qg-ready")}
  f.addEventListener("load",done);
  try{var d=f.contentDocument;if(d&&d.readyState==="complete"&&d.URL.indexOf("question-generator")>-1)done()}catch(e){}
  new MutationObserver(function(_,o){if(!b.classList.contains("hidden")){o.disconnect();setTimeout(done,8000)}}).observe(b,{attributes:true,attributeFilter:["class"]});
})();

/* Admin ke liye Paper Generator background me pehle se load */
window.addEventListener("load",function(){setTimeout(function(){
  try{var f=document.getElementById("qgen-iframe");if(f&&localStorage.getItem("vishnu_admin_logged_in"))f.loading="eager"}catch(e){}
},3000)});
