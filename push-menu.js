/* push-menu.js — slide menu (push-menu.css ke saath). Koi 3-line button nahi:
   left se right swipe = menu khulta hai, right se left swipe = band hota hai.
   Batch Admin, Paper Generator aur Admin Panel me kaam karta hai. Sirf mobile (<=820px). */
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
  function swipe(o) {
    var sx = 0, sy = 0, ok = false;
    document.addEventListener("touchstart", function (e) {
      ok = false; if (e.touches.length !== 1 || !mobile() || !o.enabled()) return;
      var t = e.touches[0]; sx = t.clientX; sy = t.clientY;
      ok = o.isOpen() ? true : !blocked(e.target);
    }, { passive: true });
    document.addEventListener("touchend", function (e) {
      if (!ok) return; ok = false;
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2) return;
      if (dx > 0 && !o.isOpen()) o.open(); else if (dx < 0 && o.isOpen()) o.close();
    }, { passive: true });
  }

  /* ---- 1) Batch Admin (#bm-admin) ---- */
  function bm() { return document.getElementById("bm-admin"); }
  function enhanceBm(root) {
    if (root.__pm) return; root.__pm = 1;
    var side = root.querySelector(".bm-side"), main = root.querySelector(".bm-main"); if (!side || !main) return;
    var x = document.createElement("button"); x.type = "button"; x.className = "pm-x"; x.textContent = "\u2715"; x.setAttribute("aria-label", "Menu band karein");
    x.onclick = function () { root.classList.remove("open"); }; side.insertBefore(x, side.firstChild);
    main.addEventListener("click", function (e) { if (mobile() && root.classList.contains("open")) { e.preventDefault(); e.stopPropagation(); root.classList.remove("open"); } }, true);
  }
  swipe({
    enabled: function () { return !!bm(); },
    isOpen: function () { var r = bm(); return !!r && r.classList.contains("open"); },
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
    enabled: function () { return !!qs(); },
    isOpen: function () { var s = qs(); return !!s && s.classList.contains("mobile-open"); },
    open: function () { var s = qs(); s.classList.remove("collapsed"); s.classList.add("mobile-open"); },
    close: function () { qs().classList.remove("mobile-open"); }
  });

  /* ---- 3) Admin Panel (#admin-panel): menu dashboard cards se banta hai ---- */
  var menu = null, savedY = 0;
  function cards() {
    return Array.prototype.slice.call(document.querySelectorAll("#admin-dashboard-home .cd-card")).map(function (c) {
      var t = c.querySelector(".cd-card-title"), i = c.querySelector(".cd-icon-circle");
      return t ? { t: t.textContent.trim(), i: i ? i.textContent.trim() : "\u2022", c: c } : null;
    }).filter(Boolean);
  }
  function closeMenu() { if (!de.classList.contains("pm-open")) return; de.classList.remove("pm-open"); setTimeout(function () { window.scrollTo(0, savedY); }, 0); }
  function openMenu() {
    if (de.classList.contains("pm-open")) return;
    if (!menu) {
      menu = document.createElement("div"); menu.id = "pm-menu";
      menu.innerHTML = '<div class="pm-who"><img src="vishnu-logo.png" alt="">THE VISHNU SHARMA</div><button type="button" class="pm-x">\u2715</button><div id="pm-items"></div>';
      document.body.insertBefore(menu, document.body.firstChild);
      menu.querySelector(".pm-x").onclick = closeMenu;
      document.addEventListener("click", function (e) {
        var hs = document.getElementById("home-screen");
        if (de.classList.contains("pm-open") && hs && hs.contains(e.target)) { e.preventDefault(); e.stopPropagation(); closeMenu(); }
      }, true);
    }
    var box = menu.querySelector("#pm-items"); box.innerHTML = "";
    function add(icon, label, fn) {
      var b = document.createElement("button"); b.type = "button"; b.className = "pm-it"; b.innerHTML = "<i></i><span></span>";
      b.firstChild.textContent = icon; b.lastChild.textContent = label;
      b.onclick = function () { closeMenu(); setTimeout(function () { try { fn(); } catch (e) { console.warn(e); } }, 320); };
      box.appendChild(b);
    }
    add("\uD83C\uDFE0", "Admin Home", function () { typeof window.backToAdminDashboard === "function" && window.backToAdminDashboard(); });
    cards().forEach(function (k) { add(k.i, k.t, function () { k.c.click(); }); });
    savedY = window.pageYOffset || 0; window.scrollTo(0, 0);
    requestAnimationFrame(function () { de.classList.add("pm-open"); });
  }
  function adminOn() { return !bm() && !qs() && vis(document.getElementById("admin-panel")); }
  swipe({
    enabled: function () { return adminOn() || de.classList.contains("pm-open"); },
    isOpen: function () { return de.classList.contains("pm-open"); },
    open: openMenu, close: closeMenu
  });

  function scan() { var a = bm(); a && enhanceBm(a); var s = qs(); s && enhanceQg(s); }
  function start() { scan(); try { new MutationObserver(scan).observe(document.body, { childList: true }); } catch (e) {} }
  document.body ? start() : document.addEventListener("DOMContentLoaded", start);
  window.PushMenu = { close: closeMenu, open: openMenu };
})();
