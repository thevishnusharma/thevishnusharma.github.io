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
    var sx = 0, sy = 0, st = 0, tg = null, state = 0, startOpen = false, el = null, S = 1, p = 0, raf = 0, lastX = 0, lastT = 0, vx = 0;
    function render() {
      raf = 0; if (!el) return;
      el.style.transform = "translate3d(" + (p * S).toFixed(1) + "px,0,0) scale(" + (1 - (1 - o.scale) * p).toFixed(4) + ")";
      el.style.setProperty("--pm-r", (p * o.radius).toFixed(1) + "px");
    }
    function clear() {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (el) { el.style.transition = ""; el.style.transform = ""; el.style.willChange = ""; el.style.removeProperty("--pm-r"); }
      de.classList.remove("pm-drag"); el = null; state = 0;
    }
    function begin(e) {
      el = o.el(); if (!el) { state = 0; return false; }
      S = o.shift();
      de.classList.remove("pm-closing");
      el.style.transition = "none"; el.style.willChange = "transform";
      p = startOpen ? 1 : 0;
      if (!startOpen) o.open(true);          /* class lagao (menu visible hota hai), inline transform p=0 pe rokta hai */
      render(); void el.offsetWidth;          /* starting frame commit karo */
      de.classList.add("pm-drag");
      return true;
    }
    document.addEventListener("touchstart", function (e) {
      if (state === 2) return;
      state = 0; if (e.touches.length !== 1) return;
      if (!mobile() || !o.enabled()) return;
      var t = e.touches[0]; sx = lastX = t.clientX; sy = t.clientY; st = lastT = e.timeStamp; tg = e.target; startOpen = o.isOpen(); vx = 0; state = 1;
    }, { passive: true });
    document.addEventListener("touchmove", function (e) {
      if (!state) return;
      var t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (state === 1) {
        if (Math.abs(dx) < 9 && Math.abs(dy) < 9) return;
        if (Math.abs(dx) < Math.abs(dy) * 1.6) { state = 0; return; }              /* vertical scroll hai */
        if (startOpen ? dx > 0 : dx < 0) { state = 0; return; }                       /* ulti disha */
        if (!startOpen && blocked(tg)) { state = 0; return; }
        if (!begin(e)) return;
        state = 2; sx = t.clientX; lastX = t.clientX; lastT = e.timeStamp; dx = 0;   /* drag start point = yahin se, 9px ka jhatka nahi */
      }
      var dt = e.timeStamp - lastT; if (dt > 0) { vx = 0.7 * vx + 0.3 * ((t.clientX - lastX) / dt); lastX = t.clientX; lastT = e.timeStamp; }
      p = Math.max(0, Math.min(1, ((startOpen ? S : 0) + dx) / S));
      if (!raf) raf = requestAnimationFrame(render);
    }, { passive: true });
    function end() {
      if (state !== 2) { state = 0; return; }
      var openIt = vx > 0.35 ? true : vx < -0.35 ? false : p > 0.5;
      var wasOpen = startOpen;
      clear();
      if (openIt) o.open(); else o.close();
      if (openIt === wasOpen && openIt) o.open();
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
    scale: 0.82, radius: 26,
    enabled: function () { return !!qs(); },
    isOpen: function () { var s = qs(); return !!s && s.classList.contains("mobile-open"); },
    el: function () { return document.querySelector(".main"); },
    shift: function () { return Math.min(window.innerWidth * 0.86, 360); },
    open: function (silent) { var s = qs(); s.classList.remove("collapsed"); s.classList.add("mobile-open"); if (silent) document.body.classList.add("pm-qg-open"); },
    close: function () { qs().classList.remove("mobile-open"); }
  });

  /* ---- 3) Admin Panel (#admin-panel): menu dashboard cards se banta hai ---- */
  var menu = null, closeT = 0;
  function cards() {
    return Array.prototype.slice.call(document.querySelectorAll("#admin-dashboard-home .cd-card")).map(function (c) {
      var t = c.querySelector(".cd-card-title"), i = c.querySelector(".cd-icon-circle");
      return t ? { t: t.textContent.trim(), i: i ? i.textContent.trim() : "•", c: c } : null;
    }).filter(Boolean);
  }
  function closeMenu() {
    if (!de.classList.contains("pm-open")) return;
    de.classList.remove("pm-open"); de.classList.add("pm-closing");            /* menu + page-clip transition khatam hone tak rakho */
    clearTimeout(closeT); closeT = setTimeout(function () { de.classList.remove("pm-closing"); }, 360);
  }
  function ensureMenu() {
    if (menu) return menu;
    menu = document.createElement("div"); menu.id = "pm-menu";
    menu.innerHTML = '<div class="pm-who"><img src="vishnu-logo.png" alt="">THE VISHNU SHARMA</div><button type="button" class="pm-x">✕</button><div id="pm-items"></div>';
    document.body.insertBefore(menu, document.body.firstChild);
    menu.querySelector(".pm-x").onclick = closeMenu;
    document.addEventListener("click", function (e) {
      var hs = document.getElementById("home-screen");
      if (de.classList.contains("pm-open") && hs && hs.contains(e.target)) { e.preventDefault(); e.stopPropagation(); closeMenu(); }
    }, true);
    return menu;
  }
  function fillMenu() {
    var box = ensureMenu().querySelector("#pm-items"), list = cards(), sig = list.map(function (k) { return k.t; }).join("|");
    if (box.__sig === sig) return; box.__sig = sig;                                /* cards nahi badle to DOM dobara nahi banta */
    box.innerHTML = "";
    function add(icon, label, fn) {
      var b = document.createElement("button"); b.type = "button"; b.className = "pm-it"; b.innerHTML = "<i></i><span></span>";
      b.firstChild.textContent = icon; b.lastChild.textContent = label;
      b.onclick = function () { closeMenu(); setTimeout(function () { try { fn(); } catch (e) { console.warn(e); } }, 320); };
      box.appendChild(b);
    }
    add("🏠", "Admin Home", function () { typeof window.backToAdminDashboard === "function" && window.backToAdminDashboard(); });
    list.forEach(function (k) { add(k.i, k.t, function () { k.c.click(); }); });
  }
  function openMenu() {
    if (de.classList.contains("pm-open")) return;
    clearTimeout(closeT); de.classList.remove("pm-closing");
    fillMenu();
    var y = window.pageYOffset || 0, vh = window.innerHeight, st = de.style;
    st.setProperty("--pm-y", y + "px"); st.setProperty("--pm-oy", (y + vh / 2) + "px"); st.setProperty("--pm-b", "calc(100% - " + (y + vh) + "px)");
    de.classList.add("pm-open");
  }
  /* Menu sirf tab jab admin ka home-screen sach me upar dikh raha ho. Full-screen page (#sn-page Tests/Students/More, Batch,
     Settings) ya popup upar ho to menu nahi khulta — pehle wo chupchap khul jaata tha aur #an-nav (jo #home-screen ke andar hai
     aur transform ke karan apni jagah chhod deta hai) gayab ho jaata tha. */
  function topLayerBusy() {
    var p = document.getElementById("sn-page");
    return de.classList.contains("sn-ovl") || !!(p && p.style.display === "block") || !!document.querySelector(".test-analysis-overlay:not(.hidden)");
  }
  function adminOn() { return !bm() && !qs() && vis(document.getElementById("admin-panel")) && !topLayerBusy(); }
  swipe({
    scale: 0.8, radius: 28,
    enabled: function () { return adminOn() || de.classList.contains("pm-open"); },
    isOpen: function () { return de.classList.contains("pm-open"); },
    el: function () { return document.getElementById("home-screen"); },
    shift: function () { return window.innerWidth * 0.68; },
    open: openMenu, close: closeMenu
  });
  /* Safety: koi overlay khul jaye aur menu open reh jaye to turant band (nav wapas aa jaye) */
  try { new MutationObserver(function () { if (de.classList.contains("pm-open") && topLayerBusy()) { de.classList.remove("pm-open", "pm-closing"); } }).observe(de, { attributes: true, attributeFilter: ["class"] }); } catch (e) {}
  /* Menu pehle se bana lo (idle me) taaki pehli swipe par DOM banane ka jhatka na lage */
  (window.requestIdleCallback || function (f) { setTimeout(f, 1800); })(function () { try { if (document.getElementById("admin-dashboard-home")) fillMenu(); } catch (e) {} });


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
  window.PushMenu = { close: closeMenu, open: openMenu };
})();
