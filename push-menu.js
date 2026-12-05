/* push-menu.js — slide menu helper (push-menu.css ke saath). Batch Admin, Paper Generator aur Admin Panel me kaam karta hai. */
(function () {
  "use strict";
  var de = document.documentElement;
  function mobile() { return window.matchMedia ? window.matchMedia("(max-width: 820px)").matches : window.innerWidth <= 820; }

  /* ---- 1) Batch Admin (#bm-admin) : X button, tap-to-close, swipe-left-to-close ---- */
  function enhanceBm(root) {
    if (root.__pm) return; root.__pm = 1;
    var side = root.querySelector(".bm-side"), main = root.querySelector(".bm-main"); if (!side || !main) return;
    var x = document.createElement("button"); x.type = "button"; x.className = "pm-x"; x.textContent = "\u2715"; x.setAttribute("aria-label", "Menu band karein");
    x.onclick = function () { root.classList.remove("open"); }; side.insertBefore(x, side.firstChild);
    main.addEventListener("click", function (e) { if (mobile() && root.classList.contains("open")) { e.preventDefault(); e.stopPropagation(); root.classList.remove("open"); } }, true);
    var sx = null;
    root.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    root.addEventListener("touchend", function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (mobile() && root.classList.contains("open") && dx < -60) root.classList.remove("open"); }, { passive: true });
  }

  /* ---- 2) Paper Generator (#sidebar) : body class + tap-to-close ---- */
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

  /* ---- 3) Admin Panel (#admin-panel) : "Admin Menu" bar + push menu (items dashboard cards se bante hain) ---- */
  var menu = null, savedY = 0;
  function cards() {
    return Array.prototype.slice.call(document.querySelectorAll("#admin-dashboard-home .cd-card")).map(function (c) {
      var t = c.querySelector(".cd-card-title"), i = c.querySelector(".cd-icon-circle");
      return t ? { t: t.textContent.trim(), i: i ? i.textContent.trim() : "\u2022", c: c } : null;
    }).filter(Boolean);
  }
  function closeMenu() { if (!de.classList.contains("pm-open")) return; de.classList.remove("pm-open"); setTimeout(function () { window.scrollTo(0, savedY); }, 0); }
  function openMenu() {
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
  function enhanceAdminPanel(p) {
    if (p.__pm || !p.querySelector) return; p.__pm = 1;
    var bar = document.createElement("div"); bar.id = "pm-admin-bar";
    bar.innerHTML = '<button type="button" id="pm-admin-btn" aria-label="Menu kholein">\u2630</button><b>Admin Menu</b>';
    p.insertBefore(bar, p.firstChild);
    bar.querySelector("#pm-admin-btn").onclick = openMenu;
  }

  function scan() {
    var a = document.getElementById("bm-admin"); a && enhanceBm(a);
    var s = document.getElementById("sidebar"); s && document.querySelector(".app > .main, .main") && s.classList.contains("sidebar") && enhanceQg(s);
    var p = document.getElementById("admin-panel"); p && enhanceAdminPanel(p);
  }
  function start() { scan(); try { new MutationObserver(scan).observe(document.body, { childList: true }); } catch (e) {} }
  document.body ? start() : document.addEventListener("DOMContentLoaded", start);
  window.PushMenu = { close: closeMenu, open: openMenu };
})();
