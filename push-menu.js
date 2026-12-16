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
      /* v10: yahan pehle har touch par home-screen par will-change:transform lagta tha. Us se #sn-nav/#an-nav (position:fixed, home-screen ke andar)
         scroll ke saath upar-neeche khisakne lagte the aur gayab ho jaate the. Ab will-change sirf asli horizontal drag (begin) me lagta hai. */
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
    enabled: function () { return false; },   /* v410: Batch ab arc menu se khulta hai (neeche, role "batch") */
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
    scale: 1, radius: 0, edge: 0.4,
    enabled: function () { return !!qs(); },
    isOpen: function () { var s = qs(); return !!s && s.classList.contains("mobile-open"); },
    el: function () { return document.querySelector(".main"); },
    shift: function () { return window.innerWidth; },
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
  function ovlEl() {
    var b = bm(); if (b && shownEl(b)) { var bmn = b.querySelector(".bm-main"); if (bmn) return bmn; }   /* v410: Batch Admin */
    for (var i = 0; i < OVL.length; i++) { var e = byId(OVL[i]); if (shownEl(e)) return e; } return null; }
  function role() {
    /* v10: login/signup page par slide menu kabhi nahi — menu sirf login ke BAAD ke screens me (student/admin dashboard + unke pages) */
    if (shownEl(byId("student-login-form")) || shownEl(byId("admin-login-form"))) return "";
    if (shownEl(bm())) return "batch";                                    /* v410: Batch Admin me arc menu */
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
  /* v412: home-screen ko menu ke dauran screen-size fixed scroller banate hain (CSS), scroll position yahan sambhalte hain */
  var homeLock = null, afterClose = null;
  function lockHome(el) {
    if (homeLock) return;                                   /* closing ke dauran dobara khula: pehle se locked, scrollTop waisa hi rakho */
    var r = el.getBoundingClientRect(), y = window.pageYOffset || 0, st = de.style;
    homeLock = { el: el, top: r.top + y, y: y, fresh: true };
    st.setProperty("--pm-l", r.left.toFixed(1) + "px"); st.setProperty("--pm-w", r.width.toFixed(1) + "px");
  }
  function applyHomeScroll() {
    if (!homeLock || !homeLock.fresh) return;
    homeLock.fresh = false; void homeLock.el.offsetHeight;
    try { homeLock.el.scrollTop = Math.max(0, homeLock.y - homeLock.top); } catch (e) {}
  }
  /* menu poori tarah band: classes hatao, inline styles saaf, page ka scroll wapas (jahan user ne chhoda tha) */
  function finishClose(dropAction) {
    clearTimeout(closeT);
    var h = homeLock, sTop = h ? h.el.scrollTop : 0;        /* class hatane se PEHLE padho (static hote hi scrollTop 0 ho jaata hai) */
    homeLock = null;
    de.classList.remove("pm-open", "pm-closing", "pm-ovl");
    var P = ["--pm-t", "--pm-l", "--pm-w", "--pm-y", "--pm-oy", "--pm-b"]; for (var i = 0; i < P.length; i++) de.style.removeProperty(P[i]);
    var l = [tgtEl, h && h.el, byId("home-screen")];
    for (var k = 0; k < l.length; k++) { var e = l[k]; if (e && e.style) { e.style.transform = ""; e.style.transition = ""; e.style.willChange = ""; e.style.clipPath = ""; } }
    if (h) { void de.offsetHeight; try { window.scrollTo(0, sTop + h.top); } catch (e2) {} }
    var f = afterClose; afterClose = null;
    if (f && !dropAction) setTimeout(function () { try { f(); } catch (e3) { console.warn(e3); } }, 30);
  }
  function closeMenu() {
    if (!de.classList.contains("pm-open")) return;
    cancelAnimationFrame(arc.raf); arc.drag = false;
    de.classList.remove("pm-open"); de.classList.add("pm-closing");            /* menu + page transition khatam hone tak rakho */
    clearTimeout(closeT); closeT = setTimeout(function () { finishClose(false); }, 400);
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
  /* ================= v10: ARC MENU (left se, gol arc par) =================
     Menu ki list ab scroll nahi hoti: items ek gol arc (curvature ka center LEFT me) par ghoomte hain, beech wala bada + orange.
     Slide karte waqt har item par "tak" awaaz + vibration. Ungli chhodte hi hamesha kisi ek item par ruk jaata hai (atakta nahi). */
  var FX = { snd: true, vib: true }, ac = null;
  try { if (localStorage.getItem("vs_menu_fx") === "off") FX.snd = FX.vib = false; } catch (e) {}
  function audio() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
    if (ac && ac.state === "suspended") { try { ac.resume(); } catch (e) {} }
    return ac;
  }
  function nz(a, t, ms, fq, q, g, type) {
    var len = Math.floor(a.sampleRate * ms / 1000), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0), i;
    for (i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
    var n = a.createBufferSource(); n.buffer = buf; var f = a.createBiquadFilter(); f.type = type || "bandpass"; f.frequency.value = fq; f.Q.value = q;
    var gn = a.createGain(); gn.gain.value = g; n.connect(f); f.connect(gn); gn.connect(a.destination); n.start(t);
  }
  function tn(a, t, type, f0, f1, dur, g) {
    var o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    var gn = a.createGain(); gn.gain.setValueAtTime(g, t); gn.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.01);
    o.connect(gn); gn.connect(a.destination); o.start(t); o.stop(t + dur + 0.03);
  }
  /* "Hard click": tez mechanical click + bhaari thud */
  function click(strong) {
    if (!FX.snd) return; var a = audio(); if (!a) return; var t = a.currentTime;
    nz(a, t, 10, 5200, 0.8, strong ? 1.4 : 1.1, "highpass");
    tn(a, t, "square", strong ? 1500 : 1900, 900, 0.018, strong ? 0.35 : 0.26);
    tn(a, t + 0.004, "triangle", strong ? 160 : 210, 55, 0.07, strong ? 0.9 : 0.65);
  }
  /* Hard vibration: har item par lamba jhatka, chunne par 3-jhatke. (Android: VIBRATE permission android-prepare.js se judti hai) */
  function buzz(p) { if (FX.vib && navigator.vibrate) { try { navigator.vibrate(p); } catch (e) {} } }
  function fxTick() { click(false); buzz(38); }
  function fxPick() { click(true); buzz([70, 30, 70, 30, 110]); }

  var AP = {
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14.2c2.6.3 4.5 2.6 4.5 5.3"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/>',
    pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
    scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M8 12h8"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    eye: '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    ruler: '<path d="M3 21V3l18 18z"/><path d="M7 17v-4M11 17v-2"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    pin: '<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    sheet: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    chart: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
    x: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
    user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.9 3.1-7 7-7s7 3.1 7 7"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'
  };
  var AR = [[/teacher/, "user"], [/^fees?$/, "card"], [/enquir/, "phone"], [/time ?table/, "cal"], [/summary/, "sheet"], [/document/, "folder"], [/home|dashboard/, "home"], [/question report|report/, "flag"], [/top perform|rank|topper/, "trophy"], [/record/, "folder"], [/student view/, "eye"],
    [/student/, "users"], [/grade|subjective/, "pen"], [/omr/, "scan"], [/notif/, "bell"], [/batch/, "cap"], [/ai call|\bcall\b/, "phone"], [/solids/, "ruler"],
    [/recycle|\bbin\b|trash/, "trash"], [/setting/, "gear"], [/attendance/, "pin"], [/class/, "cal"], [/admit/, "card"], [/practice/, "target"],
    [/result sheet/, "sheet"], [/result/, "check"], [/progress|analysis|analytic/, "chart"], [/mistake/, "x"], [/test|paper|exam|question/, "doc"]];
  function iconFor(t) {
    t = (t || "").toLowerCase();
    for (var i = 0; i < AR.length; i++) if (AR[i][0].test(t)) return AP[AR[i][1]];
    return AP.grid;
  }
  var arc = { data: [], els: [], pos: 0, last: 0, R: 300, CX: -210, CY: 400, STEP: 0.18, PX: 54, X0: 90, drag: false, raf: 0, vel: 0, y0: 0, p0: 0, ly: 0, lt: 0, moved: 0, down: -1 };
  /* v410: menu khulte waqt window.innerHeight kuch phones par asli screen se bada aata hai (hub neeche chala jata tha).
     Isliye screen / visualViewport ke saath minimum lete hain. */
  function viewH() {
    var h = window.innerHeight || 700;
    try { if (screen && screen.height) h = Math.min(h, screen.height); if (window.visualViewport && visualViewport.height) h = Math.min(h, visualViewport.height); } catch (e) {}
    return Math.max(h, 420);
  }
  function arcMeasure() {
    var W = window.innerWidth, H = viewH(), sh = W * 0.68;
    arc.R = Math.min(H * 0.4, 320); arc.CX = -arc.R * 0.8; arc.X0 = arc.CX + arc.R; arc.CY = H * 0.46;   /* v410: asli dikhne wali height ka beech (thoda upar) */ arc.PX = arc.R * arc.STEP;
    var box = menu && menu.querySelector("#pm-items"); if (!box) return;
    box.style.setProperty("--pm-lab", Math.max(70, Math.floor((sh - arc.X0 - 23 - 12 - 12) / 1.08)) + "px");
    var tr = box.querySelector("svg.pm-track");
    if (tr) {
      var a = 1.25, y = arc.CY, x = arc.CX, R = arc.R;
      function pth(rr) { return "M" + (x + rr * Math.cos(a)) + " " + (y - rr * Math.sin(a)) + " A" + rr + " " + rr + " 0 0 1 " + (x + rr * Math.cos(a)) + " " + (y + rr * Math.sin(a)); }
      tr.setAttribute("viewBox", "0 0 " + sh + " " + H); tr.style.width = sh + "px"; tr.style.height = H + "px";
      tr.innerHTML = '<path d="' + pth(R) + '" fill="none" stroke="rgba(224,86,15,.55)" stroke-width="2.2" stroke-dasharray="1 9" stroke-linecap="round"/>' +
        '<path d="' + pth(R + 34) + '" fill="none" stroke="rgba(93,103,134,.32)" stroke-width="1.5" stroke-dasharray="1 7" stroke-linecap="round"/>';
    }
    var hub = box.querySelector(".pm-hub"); if (hub) { hub.style.left = (arc.X0 - 31) + "px"; hub.style.top = (arc.CY - 31) + "px"; }
    arcRender(arc.pos);
  }
  function arcRender(p) {
    var N = arc.els.length;
    for (var i = 0; i < N; i++) {
      var th = (i - p) * arc.STEP, ad = Math.abs(i - p), x = arc.CX + arc.R * Math.cos(th), y = arc.CY + arc.R * Math.sin(th);
      var sc = Math.max(0.55, 1.08 - ad * 0.14), op = Math.max(0, Math.min(1, 1 - (ad - 2.5) * 0.6)), e = arc.els[i];
      e.style.transform = "translate3d(" + (x - 23).toFixed(1) + "px," + (y - 23).toFixed(1) + "px,0) scale(" + sc.toFixed(3) + ")";
      e.style.opacity = op.toFixed(2); e.style.pointerEvents = op < 0.15 ? "none" : "auto";
      e.classList.toggle("sel", ad < 0.5);
    }
  }
  function arcSet(p) {
    var N = arc.els.length; if (!N) return;
    if (p < 0) p = p * 0.35; if (p > N - 1) p = (N - 1) + (p - (N - 1)) * 0.35;
    arc.pos = p; var idx = Math.max(0, Math.min(N - 1, Math.round(p)));
    if (idx !== arc.last) { arc.last = idx; fxTick(); }
    arcRender(p);
  }
  function arcGlide(t, k) {
    cancelAnimationFrame(arc.raf);
    function st() { var d = t - arc.pos; if (Math.abs(d) < 0.003) { arcSet(t); return; } arcSet(arc.pos + d * (k || 0.2)); arc.raf = requestAnimationFrame(st); }
    st();
  }
  function arcLoop() {
    if (arc.drag) return; var N = arc.els.length;
    if (Math.abs(arc.vel) > 0.0008) {
      arc.pos += arc.vel * 16; arc.vel *= 0.94; if (arc.pos < 0 || arc.pos > N - 1) arc.vel *= 0.7;
      arcSet(arc.pos);
      if (Math.abs(arc.vel) > 0.0008) { arc.raf = requestAnimationFrame(arcLoop); return; }
    }
    arcGlide(Math.max(0, Math.min(N - 1, Math.round(arc.pos))));
  }
  function arcPick(i) {
    var d = arc.data[i]; if (!d) return; fxPick();
    if (!de.classList.contains("pm-open")) { try { d.fn(); } catch (e) { console.warn(e); } return; }
    afterClose = d.fn; closeMenu();           /* v412: kaam menu POORI tarah band hone ke BAAD — beech me page badalne se clip/layer bigadta tha */
  }
  function arcBind(m) {
    if (m.__arc) return; m.__arc = 1;
    m.addEventListener("pointerdown", function (e) {
      if (!de.classList.contains("pm-open") || e.target.closest(".pm-x")) return;
      audio(); arc.drag = true; cancelAnimationFrame(arc.raf); arc.vel = 0; arc.moved = 0;
      arc.y0 = arc.ly = e.clientY; arc.p0 = arc.pos; arc.lt = performance.now();
      var it = e.target.closest(".pm-ai"); arc.down = it ? arc.els.indexOf(it) : -1;
      try { m.setPointerCapture(e.pointerId); } catch (x) {}
    });
    m.addEventListener("pointermove", function (e) {
      if (!arc.drag) return;
      var dy = e.clientY - arc.y0; arc.moved = Math.max(arc.moved, Math.abs(dy));
      arcSet(arc.p0 - dy / arc.PX);
      var now = performance.now(), dt = now - arc.lt || 1;
      arc.vel = arc.vel * 0.6 + (-(e.clientY - arc.ly) / arc.PX / dt) * 0.4; arc.ly = e.clientY; arc.lt = now;
    });
    function up() {
      if (!arc.drag) return; arc.drag = false;
      if (performance.now() - arc.lt > 90) arc.vel = 0;
      if (arc.moved < 8 && arc.down >= 0) { if (Math.round(arc.pos) === arc.down) arcPick(arc.down); else { arc.vel = 0; arcGlide(arc.down, 0.22); } return; }
      arc.raf = requestAnimationFrame(arcLoop);
    }
    m.addEventListener("pointerup", up); m.addEventListener("pointercancel", up);
    window.addEventListener("resize", function () { if (de.classList.contains("pm-open")) arcMeasure(); });
  }
  function batchNav() {
    var out = [];
    document.querySelectorAll("#bm-admin .bm-nav").forEach(function (b) {
      var c = b.cloneNode(true), n = c.querySelectorAll(".bm-badge"), i, sp;
      for (i = 0; i < n.length; i++) n[i].remove();
      sp = c.querySelector("span"); if (sp) sp.remove();
      var t = c.textContent.replace(/\s+/g, " ").trim();
      if (t) out.push({ t: t, v: b.getAttribute("data-v"), on: b.classList.contains("on") });
    });
    return out;
  }
  function fillMenu(r) {
    var box = ensureMenu().querySelector("#pm-items"), list = r === "batch" ? batchNav() : cards(r), sig = r + "|" + list.map(function (k) { return k.t; }).join("|");
    if (box.__sig === sig) return; box.__sig = sig;                                /* cards nahi badle to DOM dobara nahi banta */
    arc.data = [];
    if (r === "batch") {
      /* v410: Batch Admin ke sidebar buttons hi arc ke items hain; click ke samay button dobara dhundhte hain (batch page dobara ban sakta hai) */
      list.forEach(function (k) { arc.data.push({ t: k.t, fn: function () { var b = document.querySelector('#bm-admin .bm-nav[data-v="' + k.v + '"]'); b && b.click(); } }); });
    } else {
    arc.data.push({ t: r === "student" ? "Home" : "Admin Home", fn: function () { goHome(r); } });
    list.forEach(function (k) {
      arc.data.push({ t: k.t, fn: function () {
        /* koi full-screen page (Tests/Analysis/More/Batch) khula ho to pehle Home (wo use band karta hai), phir card */
        if (ovlEl()) { goHome(r); setTimeout(function () { k.c.click(); }, 90); } else k.c.click();
      } });
    });
    }
    box.innerHTML = '<svg class="pm-track" aria-hidden="true"></svg><div class="pm-hub"></div>';
    arc.els = arc.data.map(function (d) {
      var e = document.createElement("div"); e.className = "pm-ai"; e.setAttribute("role", "button");
      e.innerHTML = '<span class="pm-ic"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + iconFor(d.t) + '</svg></span><span class="pm-lb"></span>';
      e.lastChild.textContent = d.t; box.appendChild(e); return e;
    });
    arc.pos = 0; arc.last = 0; arcBind(menu);
    if (de.classList.contains("pm-open")) arcMeasure();
  }
  function openMenu() {
    if (de.classList.contains("pm-open")) return;
    var r = role(); if (!r) return;
    clearTimeout(closeT); de.classList.remove("pm-closing");
    fillMenu(r); menuRole = r;
    cancelAnimationFrame(arc.raf); arc.vel = 0; arc.drag = false; arc.pos = 0; arc.last = 0;
    if (r === "batch") { var bn = batchNav(), si = 0; bn.forEach(function (k, i) { if (k.on) si = i; }); arc.pos = arc.last = si; }   /* abhi khula section selected dikhe */
    var t = ovlEl(); tgtEl = t || byId("home-screen"); if (!tgtEl) return;
    clearTgt(tgtEl); tgtEl.classList.add("pm-tgt");
    afterClose = null;
    var staleH = null, staleS = 0;
    if (t && homeLock) { staleH = homeLock; staleS = homeLock.el.scrollTop; homeLock = null; }   /* closing ke dauran full-screen page aa gaya: home ka scroll yaad rakho */
    if (t) de.classList.add("pm-ovl");                                              /* full-screen page: seedha usi par transform */
    else { de.classList.remove("pm-ovl"); lockHome(tgtEl); }                        /* home-screen: screen-size fixed scroller (v412) */
    de.classList.add("pm-open");
    applyHomeScroll();
    if (staleH) { void de.offsetHeight; try { window.scrollTo(0, staleS + staleH.top); } catch (e) {} }
    arcMeasure();
  }
  /* In jagah menu NAHI khulna chahiye (apna swipe/menu hai ya kaam beech me hai) */
  var MODALS = '[id$="-modal"],#qslShow,#qslDlg,.test-analysis-overlay,.bm-modal,#sn-sheet-bg.on,#sn-sheet.on';
  function busy() {
    if (qs()) return true;                                                          /* Paper Generator ka apna menu */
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
  try { new MutationObserver(function () { if (de.classList.contains("pm-open") && (busy() || !role())) finishClose(true); }).observe(de, { attributes: true, attributeFilter: ["class"] }); } catch (e) {}
  /* v412 WATCHDOG: kisi bhi wajah se menu band hai lekin page par purani transform/clip/fixed halat reh gayi ho to turant saaf (permanent safety net) */
  function watchdog() {
    if (de.classList.contains("pm-open") || de.classList.contains("pm-closing") || de.classList.contains("pm-drag")) return;
    if (homeLock || de.classList.contains("pm-ovl") || de.style.getPropertyValue("--pm-l")) { finishClose(true); return; }
    var l = document.querySelectorAll(".pm-tgt, #home-screen");
    for (var i = 0; i < l.length; i++) { var st = l[i].style; if (st.transform || st.clipPath || st.willChange) { st.transform = ""; st.clipPath = ""; st.willChange = ""; st.transition = ""; } }
  }
  (window.VSCore ? window.VSCore.every : function (f, ms) { return setInterval(function () { if (!document.hidden) f(); }, ms); })(function () { try { watchdog(); } catch (e) {} }, 2000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { try { watchdog(); } catch (e) {} } });
  window.addEventListener("pageshow", function () { try { watchdog(); } catch (e) {} });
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
        '<button type="button" class="qb-clr" data-f="qgClear">\uD83D\uDDD1\uFE0F Clear</button>' +
        '<button type="button" class="qb-pri" data-f="qgSave">\u2601\uFE0F Save Draft</button>';
      sheet = document.createElement("div"); sheet.id = "qg-sheet";
      sheet.innerHTML = '<div class="qs-sh"><div class="qs-grab"></div><h4>Export aur aur options</h4></div>';
      bar.onclick = function (e) {
        var b = e.target.closest("button"); if (!b) return;
        var f0 = b.getAttribute("data-f");
        if (f0 === "qgClear") { window.qgClearAll && window.qgClearAll(); return; }
        if (f0 === "qgSave") { window.savePaperAsDraft && window.savePaperAsDraft(); return; }
        var o = orig(f0); o && o.click();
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
        sheet.querySelector(".qs-sh").appendChild(acts); document.body.appendChild(sheet); (document.querySelector(".main") || aside).appendChild(bar); inSheet = true;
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
