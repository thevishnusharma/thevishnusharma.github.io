/* push-menu.js — slide menu (push-menu.css ke saath). Koi 3-line button nahi:
   left se right swipe = menu khulta hai, right se left swipe = band hota hai.
   Batch Admin, Paper Generator aur Admin Panel me kaam karta hai. Sirf mobile (<=820px).

   v5 (smooth): menu ab ungli ke SAATH chalta hai (finger-follow drag, requestAnimationFrame par transform),
   chhodne par velocity dekh kar khulta/band hota hai. Pehle sirf ungli uthane ke baad ek jhatke me khulta tha.
   Admin panel me menu pehle se bana rehta hai, aur jab koi full-screen page (Students/Tests/More/Batch/popup) upar ho
   to swipe se menu nahi khulta -> neeche wala nav ab gayab nahi hota. */
(function () {
  "use strict";
  var de = document.documentElement;
  function mobile() { return window.matchMedia ? window.matchMedia("(max-width: 820px)").matches : window.innerWidth <= 820; }
  function vis(el) { return !!el && !el.classList.contains("hidden") && el.style.display !== "none" && el.offsetParent !== null; }

  /* ---- swipe helper: form fields aur horizontally-scroll hone wali jagah par swipe ignore ---- */
  function blocked(t) {
    for (var el = t; el && el !== document.documentElement; el = el.parentElement) {
      var tg = el.tagName;
      if (tg === "INPUT" || tg === "TEXTAREA" || tg === "SELECT" || tg === "CANVAS" || el.isContentEditable) return true;
      if (el.scrollWidth > el.clientWidth + 4) { var ox = getComputedStyle(el).overflowX; if (ox === "auto" || ox === "scroll") return true; }
    }
    return false;
  }

  /* Drag engine. o = { enabled, isOpen, open, close, el(), shift(), scale, radius }
     Open/close class ke saath inline transform ka mel: drag ke dauran inline transform (transition:none) class ko override karta hai,
     chhodte hi inline hata dete hain -> CSS transition wahin se (ungli ki jagah se) final position tak smooth chalta hai. */
  function swipe(o) {
    var wc = null, sx = 0, sy = 0, st = 0, tg = null, state = 0, startOpen = false, el = null, S = 1, p = 0, raf = 0, lastX = 0, lastT = 0, vx = 0, spr = 0, fin = null;
    function draw() {
      el.style.transform = "translate3d(" + (p * S).toFixed(1) + "px,0,0) scale(" + (1 - (1 - o.scale) * p).toFixed(4) + ")";
      if (o.prog) o.prog(p);
    }
    function render() { raf = 0; if (el) draw(); }
    /* v7: ungli chhodne par CSS transition ki jagah SPRING — ungli ki speed se hi aage chalta hai (momentum), phir narm ruk jaata hai.
       Pehle transition 0 speed se shuru hoti thi, isliye tez swipe ke baad ek halka "ruk-ke-chalna" lagta tha. */
    function settle(target, v0) {
      state = 3;
      var pos = p, vel = v0, last = performance.now(), t0 = last, W = 0.0155;
      function done() {
        if (spr) { cancelAnimationFrame(spr); spr = 0; }
        fin = null; p = target; if (el) draw();
        clear();
        if (target) o.open(); else o.close();
      }
      fin = done;
      function step(now) {
        spr = 0; if (state !== 3 || !el) return;
        var dt = Math.min(32, Math.max(0, now - last)); last = now;
        var n = Math.max(1, Math.ceil(dt / 4)), h = dt / n;
        for (var i = 0; i < n; i++) { vel += (-2 * W * vel - W * W * (pos - target)) * h; pos += vel * h; }
        p = Math.max(0, Math.min(1.03, pos)); draw();
        if ((Math.abs(pos - target) < 0.002 && Math.abs(vel) < 0.00006) || now - t0 > 900) done();
        else spr = requestAnimationFrame(step);
      }
      spr = requestAnimationFrame(step);
    }
    function clear() {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (el) { el.style.transition = ""; el.style.transform = ""; el.style.willChange = ""; }
      de.classList.remove("pm-drag"); if (o.prog) o.prog(null); el = null; state = 0;
    }
    function begin(e) {
      el = o.el(); if (!el) { state = 0; return false; }
      S = o.shift();
      de.classList.remove("pm-closing"); de.style.removeProperty("--pm-t");
      el.style.transition = "none"; el.style.willChange = "transform";
      p = startOpen ? 1 : 0;
      if (!startOpen) o.open(true);          /* class lagao (menu visible hota hai), inline transform p=0 pe rokta hai */
      render(); void el.offsetWidth;          /* starting frame commit karo */
      de.classList.add("pm-drag");
      return true;
    }
    document.addEventListener("touchstart", function (e) {
      if (state === 2) return;
      if (state === 3 && fin) fin();                                                  /* spring chal rahi ho to turant pakki karo, phir nayi swipe */
      state = 0; if (e.touches.length !== 1) return;
      if (!mobile() || !o.enabled()) return;
      var t = e.touches[0]; sx = lastX = t.clientX; sy = t.clientY; st = lastT = e.timeStamp; tg = e.target; startOpen = o.isOpen(); vx = 0; state = 1;
      if (!startOpen && o.edge && t.clientX > window.innerWidth * o.edge) { state = 0; return; }   /* generator: list scroll karte waqt galti se menu na khule */
      var w = o.el(); if (w) { w.style.willChange = "transform"; wc = w; }                         /* layer pehle se bana lo -> pehle frame par jhatka nahi */
    }, { passive: true });
    document.addEventListener("touchmove", function (e) {
      if (state !== 1 && state !== 2) return;
      var t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (state === 1) {
        if (Math.abs(dx) < 9 && Math.abs(dy) < 9) return;
        if (Math.abs(dx) < Math.abs(dy) * 2) { state = 0; return; }                /* vertical scroll hai */
        if (startOpen ? dx > 0 : dx < 0) { state = 0; return; }                       /* ulti disha */
        if (!startOpen && (blocked(tg) || (o.gate && !o.gate()))) { state = 0; return; }
        if (!begin(e)) return;
        state = 2; sx = t.clientX; lastX = t.clientX; lastT = e.timeStamp; dx = 0;   /* drag start point = yahin se, 9px ka jhatka nahi */
      }
      var dt = e.timeStamp - lastT; if (dt > 0) { vx = 0.7 * vx + 0.3 * ((t.clientX - lastX) / dt); lastX = t.clientX; lastT = e.timeStamp; }
      p = Math.max(0, Math.min(1, ((startOpen ? S : 0) + dx) / S));
      if (!raf) raf = requestAnimationFrame(render);
    }, { passive: true });
    function end() {
      if (state === 3) return;
      if (wc && state !== 2) { wc.style.willChange = ""; wc = null; }
      if (state !== 2) { state = 0; return; }
      wc = null;
      var openIt = vx > 0.35 ? true : vx < -0.35 ? false : p > 0.5;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      draw();                                                                          /* aakhri ungli position pakki */
      settle(openIt ? 1 : 0, Math.max(-0.004, Math.min(0.004, vx / S)));
    }
    document.addEventListener("touchend", end, { passive: true });
    document.addEventListener("touchcancel", end, { passive: true });
  }

  /* ---- 1) Batch Admin (#bm-admin) ---- */
  function bm() { return document.getElementById("bm-admin"); }
  function enhanceBm(root) {
    if (root.__pm) return; root.__pm = 1;
    var side = root.querySelector(".bm-side"), main = root.querySelector(".bm-main"); if (!side || !main) return;
    var x = document.createElement("button"); x.type = "button"; x.className = "pm-x"; x.textContent = "✕"; x.setAttribute("aria-label", "Menu band karein");
    x.onclick = function () { root.classList.remove("open"); }; side.insertBefore(x, side.firstChild);
    main.addEventListener("click", function (e) { if (mobile() && root.classList.contains("open")) { e.preventDefault(); e.stopPropagation(); root.classList.remove("open"); } }, true);
  }
  swipe({
    scale: 0.8, radius: 28,
    enabled: function () { return !!bm(); },
    isOpen: function () { var r = bm(); return !!r && r.classList.contains("open"); },
    el: function () { var r = bm(); return r && r.querySelector(".bm-main"); },
    shift: function () { return window.innerWidth * 0.68; },
    open: function () { bm().classList.add("open"); },
    close: function () { bm().classList.remove("open"); }
  });

  /* ---- 2) Paper Generator (#sidebar) ---- */
  function qs() { var s = document.getElementById("sidebar"); return s && s.classList.contains("sidebar") ? s : null; }
  function enhanceQg(side) {
    if (side.__pm) return; side.__pm = 1;
    function sync() { document.body.classList.toggle("pm-qg-open", side.classList.contains("mobile-open")); }
    new MutationObserver(sync).observe(side, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("click", function (e) {
      if (!mobile() || !side.classList.contains("mobile-open")) return;
      var m = document.querySelector(".main"); if (m && m.contains(e.target)) { e.preventDefault(); e.stopPropagation(); side.classList.remove("mobile-open"); }
    }, true);
    sync();
  }
  swipe({
    scale: 0.82, radius: 26, edge: 0.4,
    enabled: function () { return !!qs(); },
    isOpen: function () { var s = qs(); return !!s && s.classList.contains("mobile-open"); },
    el: function () { return document.querySelector(".main"); },
    shift: function () { return Math.min(window.innerWidth * 0.86, 360); },
    open: function (silent) { var s = qs(); s.classList.remove("collapsed"); s.classList.add("mobile-open"); if (silent) document.body.classList.add("pm-qg-open"); },
    close: function () { qs().classList.remove("mobile-open"); }
  });

  /* ---- 3) Admin + Student: slide menu AB HAR SECTION me ----
     v6: pehle menu sirf admin ke Home par khulta tha. Ab:
       - Admin login  -> Admin ke saare features (Tests, Students, Batch, Settings ...)
       - Student login -> Student ke saare features (Start Test, Practice, Result, Batch ...)
       - kisi bhi section me (Tests, Question Bank, Records, Analysis, More, Batch(student), Settings pages ...) right-swipe se wahi menu khulta hai.
     Menu kahin nahi khulta: Paper Generator (uska apna menu hai, iframe ke andar), Batch Admin (apna menu), exam / solution screen,
     popup/modal, question slide viewer. Isse galat jagah ka menu (home wala) kabhi nahi aata. */
  var menu = null, closeT = 0, tgtEl = null, menuRole = "";
  var OVL = ["sn-page", "ssp-page", "asp-page", "bm-student"];             /* full-screen pages jo #home-screen ke upar fixed hote hain */
  function byId(i) { return document.getElementById(i); }
  function shownEl(e) {
    if (!e || !e.isConnected || e.classList.contains("hidden") || e.classList.contains("bm-hidden")) return false;
    var cs = getComputedStyle(e);
    return cs.display !== "none" && cs.visibility !== "hidden" && e.getClientRects().length > 0;
  }
  function ovlEl() { for (var i = 0; i < OVL.length; i++) { var e = byId(OVL[i]); if (shownEl(e)) return e; } return null; }
  function role() {
    if (vis(byId("admin-panel"))) return "admin";
    var sf = byId("student-form");
    if (sf && !sf.classList.contains("hidden") && sf.getClientRects().length) return "student";
    return "";
  }
  function cards(r) {
    var sel = r === "student" ? "#student-dashboard-home .cd-card" : "#admin-dashboard-home .cd-card";
    return Array.prototype.slice.call(document.querySelectorAll(sel)).map(function (c) {
      var t = c.querySelector(".cd-card-title"), i = c.querySelector(".cd-icon-circle");
      return t ? { t: t.textContent.trim(), i: i ? i.textContent.trim() : "•", c: c } : null;
    }).filter(Boolean);
  }
  function clearTgt(keep) {
    var l = document.querySelectorAll(".pm-tgt");
    for (var i = 0; i < l.length; i++) if (l[i] !== keep) l[i].classList.remove("pm-tgt");
  }
  function closeMenu() {
    if (!de.classList.contains("pm-open")) return;
    de.classList.remove("pm-open"); de.classList.add("pm-closing");            /* menu + page-clip transition khatam hone tak rakho */
    clearTimeout(closeT); closeT = setTimeout(function () { de.classList.remove("pm-closing", "pm-ovl"); de.style.removeProperty("--pm-t"); }, 440);
  }
  function ensureMenu() {
    if (menu) return menu;
    menu = document.createElement("div"); menu.id = "pm-menu";
    menu.innerHTML = '<div class="pm-who"><img src="vishnu-logo.png" alt="">THE VISHNU SHARMA</div><button type="button" class="pm-x">\u2715</button><div id="pm-items"></div>';
    document.body.insertBefore(menu, document.body.firstChild);
    menu.querySelector(".pm-x").onclick = closeMenu;
    /* shrunk page par tap = menu band (home-screen ho ya koi full-screen page) */
    document.addEventListener("click", function (e) {
      if (de.classList.contains("pm-open") && tgtEl && tgtEl.contains(e.target)) { e.preventDefault(); e.stopPropagation(); closeMenu(); }
    }, true);
    return menu;
  }
  /* Home button: nav ka Home dabane jaisa — page/Batch band, dashboard wapas */
  function goHome(r) {
    var b = document.querySelector((r === "student" ? "#sn-nav" : "#an-nav") + ' [data-k="home"]');
    if (b) { b.click(); return; }
    try { r === "student" ? (typeof window.backToStudentDashboard === "function" && window.backToStudentDashboard()) : (typeof window.backToAdminDashboard === "function" && window.backToAdminDashboard()); } catch (e) {}
  }
  function fillMenu(r) {
    var box = ensureMenu().querySelector("#pm-items"), list = cards(r), sig = r + "|" + list.map(function (k) { return k.t; }).join("|");
    if (box.__sig === sig) return; box.__sig = sig;                                /* cards nahi badle to DOM dobara nahi banta */
    box.innerHTML = "";
    function add(icon, label, fn) {
      var b = document.createElement("button"); b.type = "button"; b.className = "pm-it"; b.innerHTML = "<i></i><span></span>";
      b.firstChild.textContent = icon; b.lastChild.textContent = label;
      b.onclick = function () { closeMenu(); setTimeout(function () { try { fn(); } catch (e) { console.warn(e); } }, 320); };
      box.appendChild(b);
    }
    add("\uD83C\uDFE0", r === "student" ? "Home" : "Admin Home", function () { goHome(r); });
    list.forEach(function (k) {
      add(k.i, k.t, function () {
        /* koi full-screen page (Tests/Analysis/More/Batch) khula ho to pehle Home (wo use band karta hai), phir card */
        if (ovlEl()) { goHome(r); setTimeout(function () { k.c.click(); }, 90); } else k.c.click();
      });
    });
  }
  function openMenu() {
    if (de.classList.contains("pm-open")) return;
    var r = role(); if (!r) return;
    clearTimeout(closeT); de.classList.remove("pm-closing");
    fillMenu(r); menuRole = r;
    var t = ovlEl(); tgtEl = t || byId("home-screen"); if (!tgtEl) return;
    clearTgt(tgtEl); tgtEl.classList.add("pm-tgt");
    if (t) de.classList.add("pm-ovl");                                              /* full-screen page: seedha usi par transform */
    else {
      de.classList.remove("pm-ovl");
      var y = window.pageYOffset || 0, vh = window.innerHeight, st = de.style;       /* home-screen: lamba page hai, viewport tak clip */
      st.setProperty("--pm-y", y + "px"); st.setProperty("--pm-oy", (y + vh / 2) + "px"); st.setProperty("--pm-b", "calc(100% - " + (y + vh) + "px)");
    }
    de.classList.add("pm-open");
  }
  /* In jagah menu NAHI khulna chahiye (apna swipe/menu hai ya kaam beech me hai) */
  var MODALS = '[id$="-modal"],#qslShow,#qslDlg,.test-analysis-overlay,.bm-modal,#sn-sheet-bg.on,#sn-sheet.on';
  function busy() {
    if (shownEl(bm()) || qs()) return true;                                         /* Batch Admin / Paper Generator ka apna menu */
    if (shownEl(byId("generator-box")) || de.classList.contains("gen-open")) return true;   /* admin ke andar Paper Generator (iframe) */
    if (shownEl(byId("exam-screen")) || shownEl(byId("solution-screen"))) return true;      /* test chal raha hai / solution */
    var m = document.querySelectorAll(MODALS);
    for (var i = 0; i < m.length; i++) if (shownEl(m[i])) return true;
    return false;
  }
  swipe({
    scale: 0.8, radius: 28,
    enabled: function () { return !!role() || de.classList.contains("pm-open"); },
    gate: function () { return !busy(); },
    prog: function (p) {
      if (!menu) return;
      if (p === null) { menu.style.transform = ""; menu.style.opacity = ""; return; }
      menu.style.transform = "translate3d(" + ((p - 1) * 9).toFixed(2) + "%,0,0) scale(" + (0.94 + 0.06 * p).toFixed(4) + ")";
      menu.style.opacity = (0.35 + 0.65 * p).toFixed(3);
    },
    isOpen: function () { return de.classList.contains("pm-open"); },
    el: function () { return de.classList.contains("pm-open") && tgtEl ? tgtEl : (ovlEl() || byId("home-screen")); },
    shift: function () { return window.innerWidth * 0.68; },
    open: openMenu, close: closeMenu
  });
  /* Safety: koi popup/exam khul jaye aur menu open reh jaye to turant band (nav wapas aa jaye) */
  try { new MutationObserver(function () { if (de.classList.contains("pm-open") && busy()) { de.classList.remove("pm-open", "pm-closing", "pm-ovl"); } }).observe(de, { attributes: true, attributeFilter: ["class"] }); } catch (e) {}
  /* Menu pehle se bana lo (idle me) taaki pehli swipe par DOM banane ka jhatka na lage */
  (window.requestIdleCallback || function (f) { setTimeout(f, 1800); })(function () { try { var r = role(); if (r) fillMenu(r); } catch (e) {} });


  function scan() { var a = bm(); a && enhanceBm(a); var s = qs(); s && enhanceQg(s); }
  function start() { scan(); try { new MutationObserver(scan).observe(document.body, { childList: true }); } catch (e) {} }
  document.body ? start() : document.addEventListener("DOMContentLoaded", start);

  /* ---- 4) Paper Generator: neeche ke 8-9 buttons ki jagah patli bar + "⋯" sheet (mobile par).
     Purane buttons DOM me hi rehte hain (sheet ke andar), isliye unke IDs aur onclick/hidden logic waise hi kaam karte hain. ---- */
  (function () {
    var mq = window.matchMedia ? window.matchMedia("(max-width: 768px)") : { matches: false };
    var aside, acts, bar, sheet, inSheet = false;
    function orig(fn) { return acts && acts.querySelector('[onclick*="' + fn + '"]'); }
    function build() {
      if (bar) return true;
      aside = document.getElementById("sidebar"); acts = aside && aside.querySelector(".sidebar-actions");
      if (!acts) return false;
      bar = document.createElement("div"); bar.id = "qg-bar";
      bar.innerHTML = '<button type="button" class="qb-ib" data-f="goBackFromGenerator" aria-label="Admin Panel par wapas">\u2190</button>' +
        '<button type="button" class="qb-key" data-f="switchMainTab">\uD83D\uDD11 Answer Key</button>' +
        '<button type="button" class="qb-pri" data-f="savePaperAsDraft">\u2601\uFE0F Save Draft</button>' +
        '<button type="button" class="qb-ib" id="qg-more" aria-label="Aur options">\u22EF</button>';
      sheet = document.createElement("div"); sheet.id = "qg-sheet";
      sheet.innerHTML = '<div class="qs-sh"><div class="qs-grab"></div><h4>Export aur aur options</h4></div>';
      bar.onclick = function (e) {
        var b = e.target.closest("button"); if (!b) return;
        if (b.id === "qg-more") { sheet.classList.add("on"); return; }
        var o = orig(b.getAttribute("data-f")); o && o.click();
        if (b.getAttribute("data-f") === "switchMainTab") aside.classList.remove("mobile-open");
      };
      sheet.addEventListener("click", function (e) {
        if (e.target === sheet) { sheet.classList.remove("on"); return; }
        if (e.target.closest(".btn")) setTimeout(function () { sheet.classList.remove("on"); }, 60);
      });
      return true;
    }
    function layout() {
      if (!build()) return;
      if (mq.matches && !inSheet) {
        sheet.querySelector(".qs-sh").appendChild(acts); document.body.appendChild(sheet); aside.appendChild(bar); inSheet = true;
      } else if (!mq.matches && inSheet) {
        sheet.classList.remove("on"); aside.appendChild(acts); bar.remove(); sheet.remove(); inSheet = false;
      }
    }
    function init() { layout(); mq.addEventListener ? mq.addEventListener("change", layout) : window.addEventListener("resize", layout); }
    document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
  })();

  /* ---- 5) PAPER GENERATOR STABILITY (iframe ke andar) ----
     Bug: scrollIntoView() overflow:hidden containers aur PARENT page (index.html) ko bhi scroll kar deta hai -> question add karte hi
     layout upar khisak jaata tha, bottom bar/buttons chhup jaate the. Ab scrollIntoView sirf us element ke asli scroll-container ko hilata hai. */
  if (document.getElementById("sidebar") && document.querySelector(".app")) {
    var siv = function (a) {
      var el = this, p = el.parentElement;
      while (p && p !== document.body && !((/(auto|scroll)/).test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1)) p = p.parentElement;
      if (!p || p === document.body) return;
      var r = el.getBoundingClientRect(), pr = p.getBoundingClientRect(), blk = (a && a.block) || "start", off;
      if (blk === "center") off = r.top - pr.top - (pr.height - r.height) / 2;
      else if (blk === "end") off = r.bottom - pr.bottom;
      else if (blk === "nearest") off = r.top < pr.top ? r.top - pr.top : (r.bottom > pr.bottom ? r.bottom - pr.bottom : 0);
      else off = r.top - pr.top;
      try { p.scrollBy({ top: off, behavior: a && a.behavior === "smooth" ? "smooth" : "auto" }); } catch (e) { p.scrollTop += off; }
    };
    try { Element.prototype.scrollIntoView = siv; } catch (e) {}
    /* in containers ko kabhi scroll nahi hona chahiye (overflow:hidden) — focus()/browser inhe khiska de to turant 0 */
    function pin(el) { if (!el) return; var f = 0; el.addEventListener("scroll", function () { if (f) return; f = requestAnimationFrame(function () { f = 0; if (el.scrollTop || el.scrollLeft) { el.scrollTop = 0; el.scrollLeft = 0; } }); }, { passive: true }); }
    function pins() { pin(document.querySelector(".app")); pin(document.querySelector(".main")); pin(document.body); pin(document.scrollingElement); }
    document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", pins) : pins();
  }

  /* ---- 6) ADMIN PAGE: Paper Generator iframe ko screen par pakka karo ----
     Pehle iframe normal flow me tha (height: 100vh-90px) aur bahar ka page bhi scroll hota tha: do scroll ek saath -> iframe ke upar-neeche
     khiskne se uska bottom bar floating nav ke peeche chhup jaata tha. Ab generator khulte hi bahar ka scroll lock, iframe 'Back to Dashboard'
     button ke neeche se nav ke upar tak fixed. */
  (function () {
    var raf = 0, mo = null, seen = {};
    function on() { var b = document.getElementById("generator-box"); return !!b && !b.classList.contains("hidden") && b.getClientRects().length > 0; }
    function layout() {
      raf = 0;
      if (!on()) { de.classList.remove("gen-open"); return; }
      if (!de.classList.contains("gen-open")) { try { window.scrollTo(0, 0); } catch (e) {} de.classList.add("gen-open"); }
      var b = document.getElementById("admin-back-btn"), top = b && b.getClientRects().length ? Math.round(b.getBoundingClientRect().bottom + 8) : 56;
      de.style.setProperty("--gen-top", top + "px");
    }
    function sched() { if (!raf) raf = requestAnimationFrame(layout); }
    function attach() {
      ["generator-box", "admin-panel"].forEach(function (id) {
        var el = document.getElementById(id);
        if (el && seen[id] !== el) { seen[id] = el; if (!mo) mo = new MutationObserver(sched); mo.observe(el, { attributes: true, attributeFilter: ["class", "style"] }); }
      });
      sched();
    }
    function init() { attach(); setTimeout(attach, 1500); setTimeout(attach, 4000); window.addEventListener("resize", sched); window.addEventListener("orientationchange", sched); }
    document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
  })();

  window.PushMenu = { close: closeMenu, open: openMenu };
})();
