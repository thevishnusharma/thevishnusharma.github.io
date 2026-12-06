/* The Vishnu Sharma \u2014 student quick-action button (+), quick menu, global search, first-run tip.
   Pure add-on: reads the existing #sn-nav, calls the existing navigation (window.snNavGo). Theme untouched (neumorphism.css tokens). */
(function () {
  "use strict";
  if (window.VSUI) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var LS = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  function ic(p, w) { return '<svg viewBox="0 0 24 24" width="' + (w || 22) + '" height="' + (w || 22) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; }
  var I = {
    plus: '<path d="M12 5v14M5 12h14"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
    chart: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>'
  };
  function vis(n) { if (!n) return false; var r = n.getBoundingClientRect(), cs = getComputedStyle(n); return r.height > 20 && cs.display !== "none" && cs.visibility !== "hidden"; }
  function nav() { var a = document.getElementById("an-nav"), s = document.getElementById("sn-nav"); return a && vis(a) ? a : (s && vis(s) ? s : (s || a)); }
  function isAdmin() { var n = nav(); return !!n && n.id === "an-nav"; }
  function navVisible() { var n = nav(); return !!n && vis(n) && !document.documentElement.classList.contains("lg-scan"); }
  function go(k) { closeMenu(); if (!isAdmin() && typeof window.snNavGo === "function") window.snNavGo(k); else { var b = $("#" + nav().id + ' [data-k="' + k + '"]'); b && b.click(); } }
  function card(key) { return $('#admin-dashboard-home .cd-card[data-ak="' + key + '"]'); }
  function clickIf(sel, msg) { var e = $(sel); if (e) e.click(); else window.VSToast && VSToast.info(msg || "Abhi available nahi hai"); }

  /* ---------- quick actions (+) ---------- */
  var ADMIN_ACTIONS = [
    { id: "tests", t: "Tests & Papers", i: I.doc, run: function () { go("tests"); } },
    { id: "bank", t: "Question bank", i: I.target, show: function () { return !!card("bank"); }, run: function () { closeMenu(); card("bank").click(); } },
    { id: "students", t: "Students & Results", i: I.chart, run: function () { go("students"); } },
    { id: "batch", t: "Batch", i: I.clock, run: function () { go("batch"); } },
    { id: "search", t: "Search", i: I.search, run: function () { closeMenu(); openSearch(); } }
  ];
  var ACTIONS_S = [
    { id: "practice", t: "Practice test", i: I.target, run: function () { go("practice"); } },
    { id: "mistakes", t: "My Mistakes", i: I.x, run: function () { go("mistakes"); } },
    { id: "att", t: "Attendance", i: I.pin, show: function () { return !!$('#student-dashboard-home [data-sac="att"]'); }, run: function () { closeMenu(); clickIf('#student-dashboard-home [data-sac="att"]'); } },
    { id: "search", t: "Search", i: I.search, run: function () { closeMenu(); openSearch(); } },
    { id: "custom", t: "Customize bar", i: I.grid, run: function () { closeMenu(); clickIf("#sn-nav .sn-add", "Bar mein jagah khali nahi hai"); } }
  ];
  function actions() { return isAdmin() ? ADMIN_ACTIONS : ACTIONS_S; }
  var fab, menu, scrim, isOpen = false;
  function build() {
    if (fab) return;
    scrim = document.createElement("div"); scrim.id = "vs-scrim"; scrim.onclick = closeMenu;
    menu = document.createElement("div"); menu.id = "vs-qmenu"; menu.setAttribute("role", "menu");
    fab = document.createElement("button"); fab.type = "button"; fab.id = "vs-fab"; fab.setAttribute("aria-label", "Quick actions"); fab.setAttribute("aria-expanded", "false");
    fab.innerHTML = '<span class="vs-fab-i">' + ic(I.plus, 26) + "</span>";
    fab.onclick = function (e) { e.preventDefault(); isOpen ? closeMenu() : openMenu(); };
    document.body.appendChild(scrim); document.body.appendChild(menu); document.body.appendChild(fab);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeMenu(); closeSearch(); } });
  }
  function openMenu() {
    dismissTip(true);
    var list = actions().filter(function (a) { return !a.show || a.show(); });
    menu.innerHTML = list.map(function (a, n) { return '<button type="button" role="menuitem" data-a="' + a.id + '" style="--d:' + ((list.length - 1 - n) * 32) + 'ms"><span class="vs-q-i">' + ic(a.i, 20) + '</span><span class="vs-q-t">' + a.t + "</span></button>"; }).join("");
    menu.onclick = function (e) { var b = e.target.closest("button[data-a]"); if (!b) return; var a = actions().filter(function (x) { return x.id === b.dataset.a; })[0]; a && a.run(); };
    isOpen = true; document.documentElement.classList.add("vs-q-open"); fab.setAttribute("aria-expanded", "true");
    try { navigator.vibrate && navigator.vibrate(8); } catch (e) {}
  }
  function closeMenu() { if (!isOpen) return; isOpen = false; document.documentElement.classList.remove("vs-q-open"); fab && fab.setAttribute("aria-expanded", "false"); }

  /* keep the button glued to the pill: same height, same baseline; hidden whenever the nav is hidden */
  function sync() {
    if (!fab) return; var vis = navVisible(), de = document.documentElement;
    de.classList.toggle("vs-fab-on", vis); fab.style.display = vis ? "" : "none";
    if (!vis) { closeMenu(); dismissTip(true); return; }
    var h = Math.round(nav().getBoundingClientRect().height); if (h > 30) de.style.setProperty("--vs-fab", h + "px");
  }

  /* ---------- first-run tip ---------- */
  var tip = null;
  function tipKey() { return isAdmin() ? "vs_qtip_admin_v1" : "vs_qtip_v1"; }
  function maybeTip() {
    var hm = $(isAdmin() ? "#admin-dashboard-home" : "#student-dashboard-home");
    if (LS.get(tipKey()) || tip || !navVisible() || !hm || hm.classList.contains("hidden") || !vis(hm)) return;
    tip = document.createElement("div"); tip.id = "vs-tip"; tip.setAttribute("role", "dialog");
    tip.innerHTML = '<div class="vs-tip-h">' + ic(I.plus, 16) + '<b>Quick Start</b></div><p>' + (isAdmin() ? 'Tests, Question bank, Students aur Batch \u2014 sab ek tap door. Neeche + dabao.' : 'Practice, My Mistakes ya Attendance \u2014 sab ek tap door. Neeche + dabao.') + '</p><div class="vs-tip-b"><button type="button" data-t="s">Search</button><button type="button" data-t="d" class="p">Got it</button></div>';
    tip.onclick = function (e) { var b = e.target.closest("button[data-t]"); if (!b) return; var s = b.dataset.t === "s"; dismissTip(true); if (s) openSearch(); };
    document.body.appendChild(tip); requestAnimationFrame(function () { tip && tip.classList.add("in"); });
  }
  function dismissTip(save) { if (!tip) return; if (save) LS.set(tipKey(), "1"); var t = tip; tip = null; t.classList.remove("in"); setTimeout(function () { t.remove(); }, 200); }

  /* ---------- search (with "did you mean") ---------- */
  var INDEX = [
    { k: "home", n: "Home", s: "Dashboard", w: "dashboard ghar main" },
    { k: "tests", n: "Tests", s: "Live and past tests", w: "test exam paper pariksha" },
    { k: "practice", n: "Practice", s: "Chapter-wise practice test", w: "abhyas chapter subject mock" },
    { k: "mistakes", n: "My Mistakes", s: "Learn from wrong answers", w: "galti galtiyan error revise wrong notebook" },
    { k: "analysis", n: "Analysis", s: "Result and performance", w: "result performance rank score" },
    { k: "result", n: "My Result", s: "Correct / wrong detail", w: "marks correct wrong answer" },
    { k: "progress", n: "Progress", s: "Track your growth", w: "growth graph improvement" },
    { k: "batch", n: "Batch", s: "Live, recordings, notes", w: "class live recording notes lecture video" },
    { k: "att", n: "Attendance", s: "QR or location", w: "present hazri qr gps", sel: '#student-dashboard-home [data-sac="att"]' },
    { k: "cls", n: "Classes", s: "Today's timetable", w: "timetable schedule time table", sel: '#student-dashboard-home [data-sac="cls"]' },
    { k: "notifs", n: "Notifications", s: "Messages from your institute", w: "bell message alert sandesh", sel: '#sn-top [data-a="b"]' },
    { k: "settings", n: "Settings", s: "App preferences", w: "setting profile theme logout password" },
    { k: "solids", n: "Solids Lab", s: "3D learning zone", w: "3d cube shape geometry" },
    { k: "help", n: "Help", s: "Talk to support", w: "support contact madad problem" },
    { k: "more", n: "More", s: "All other options", w: "menu baaki" }
  ];
  var KI = { home: I.grid, tests: I.doc, practice: I.target, mistakes: I.x, analysis: I.chart, result: I.doc, progress: I.chart, batch: I.clock, att: I.pin, cls: I.clock, notifs: I.bell, settings: I.gear, solids: I.grid, help: I.bell, more: I.grid };
  function lev(a, b) { var m = a.length, n = b.length, d = [], i, j; for (i = 0; i <= m; i++) d[i] = [i]; for (j = 1; j <= n; j++) d[0][j] = j; for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; }
  function adminIndex() {
    var out = [], seen = {};
    [["home", "Home", "Dashboard"], ["batch", "Batch", "Classes, attendance, students"], ["tests", "Tests", "Tests & papers"], ["students", "Students", "Students & results"], ["more", "More", "Settings and other tools"]].forEach(function (x) {
      out.push({ k: "n-" + x[0], n: x[1], s: x[2], w: "", fn: function () { go(x[0]); } }); seen[x[1].toLowerCase()] = 1;
    });
    document.querySelectorAll("#admin-dashboard-home .cd-card").forEach(function (c, i) {
      var t = ((c.querySelector(".cd-card-title") || {}).textContent || "").trim(); if (!t || seen[t.toLowerCase()]) return; seen[t.toLowerCase()] = 1;
      out.push({ k: "c-" + i, n: t, s: ((c.querySelector(".cd-card-sub") || {}).textContent || "").trim(), w: "", fn: function () { c.click(); } });
    });
    return out;
  }
  function idx() { return isAdmin() ? adminIndex() : INDEX; }
  function avail(it) { return !it.sel || !!$(it.sel); }
  function find(q) {
    q = q.toLowerCase().trim(); if (!q) return [];
    return idx().filter(avail).map(function (it) {
      var hay = (it.n + " " + it.s + " " + it.w).toLowerCase(), sc = 0;
      if (it.n.toLowerCase().indexOf(q) === 0) sc = 3; else if (hay.indexOf(q) >= 0) sc = 2;
      else q.split(/\s+/).forEach(function (t) { if (t.length > 1 && hay.indexOf(t) >= 0) sc = Math.max(sc, 1); });
      return { it: it, sc: sc };
    }).filter(function (x) { return x.sc > 0; }).sort(function (a, b) { return b.sc - a.sc; }).map(function (x) { return x.it; });
  }
  function didYouMean(q) {
    q = q.toLowerCase().trim(); var best = null, bd = 99;
    idx().filter(avail).forEach(function (it) { (it.n + " " + it.w).toLowerCase().split(/\s+/).forEach(function (w) { if (w.length < 3) return; var d = lev(q, w); if (d < bd) { bd = d; best = w; } }); });
    return bd <= Math.max(1, Math.floor(q.length / 3)) && best ? best : "";
  }
  function pick(it) {
    var q = $("#vs-s-in"); var saved = q && q.value.trim(); if (saved) { var r = JSON.parse(LS.get("vs_recent_q") || "[]").filter(function (x) { return x !== saved; }); r.unshift(saved); LS.set("vs_recent_q", JSON.stringify(r.slice(0, 5))); }
    closeSearch(); setTimeout(function () { if (it.fn) it.fn(); else if (it.sel) clickIf(it.sel); else go(it.k); }, 60);
  }
  var sov = null;
  function row(it) { return '<button type="button" class="vs-s-r" data-k="' + it.k + '"><span class="vs-s-ic">' + ic(KI[it.k] || I.grid, 20) + '</span><span class="vs-s-tx"><b>' + it.n + "</b><small>" + it.s + "</small></span>" + ic('<path d="M9 5l7 7-7 7"/>', 16) + "</button>"; }
  function draw(q) {
    var box = $("#vs-s-body"); if (!box) return; q = (q || "").trim();
    if (!q) {
      var rec = []; try { rec = JSON.parse(LS.get("vs_recent_q") || "[]"); } catch (e) {}
      var sug = isAdmin() ? idx().slice(0, 5) : INDEX.filter(function (i) { return avail(i) && ["practice", "mistakes", "analysis", "att", "settings"].indexOf(i.k) >= 0; });
      box.innerHTML = (rec.length ? '<div class="vs-s-h">Recent</div><div class="vs-s-chips">' + rec.map(function (r) { return '<button type="button" data-q="' + r.replace(/"/g, "&quot;") + '">' + r.replace(/</g, "&lt;") + "</button>"; }).join("") + "</div>" : "") + '<div class="vs-s-h">Suggested</div>' + sug.map(row).join("");
      return;
    }
    var res = find(q);
    if (res.length) { box.innerHTML = '<div class="vs-s-h">' + res.length + (res.length > 1 ? " results" : " result") + "</div>" + res.map(row).join(""); return; }
    var dm = didYouMean(q);
    box.innerHTML = '<div class="vs-empty"><div class="vs-empty-ic">' + ic(I.search, 34) + "</div><h3>Oops, nothing found</h3><p>Your search didn't turn anything up." + (dm ? ' Did you mean <button type="button" class="vs-dym" data-q="' + dm + '">' + dm + "</button>?" : " Try a shorter word, like \u201cpractice\u201d or \u201cresult\u201d.") + "</p></div>";
  }
  function openSearch() {
    dismissTip(true);
    if (!sov) {
      sov = document.createElement("div"); sov.id = "vs-search"; sov.setAttribute("role", "dialog"); sov.setAttribute("aria-label", "Search");
      sov.innerHTML = '<div class="vs-s-top"><button type="button" class="vs-s-back" aria-label="Close">' + ic(I.back, 22) + '</button><label class="vs-s-box">' + ic(I.search, 18) + '<input id="vs-s-in" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Search for anything\u2026"></label></div><div id="vs-s-body"></div>';
      document.body.appendChild(sov);
      sov.querySelector(".vs-s-back").onclick = closeSearch;
      sov.querySelector("#vs-s-in").addEventListener("input", function (e) { draw(e.target.value); });
      sov.querySelector("#vs-s-in").addEventListener("keydown", function (e) { if (e.key === "Enter") { var r = find(e.target.value)[0]; r && pick(r); } });
      sov.addEventListener("click", function (e) {
        var r = e.target.closest(".vs-s-r"); if (r) { var it = idx().filter(function (x) { return x.k === r.dataset.k; })[0]; it && pick(it); return; }
        var c = e.target.closest("[data-q]"); if (c) { var inp = $("#vs-s-in"); inp.value = c.dataset.q; draw(c.dataset.q); inp.focus(); }
      });
    }
    $("#vs-s-in").value = ""; draw(""); sov.classList.add("on"); document.documentElement.classList.add("vs-search-open");
    setTimeout(function () { var i = $("#vs-s-in"); i && i.focus(); }, 120);
  }
  function closeSearch() { if (!sov) return; sov.classList.remove("on"); document.documentElement.classList.remove("vs-search-open"); var i = $("#vs-s-in"); i && i.blur(); }
  /* Android back button closes search first (does not leave the app) */
  window.addEventListener("popstate", function () { if (sov && sov.classList.contains("on")) closeSearch(); });

  /* Home par ab alag search bar nahi hai (Student + Admin dono) — search sirf neeche + button ke menu me milta hai.
     Purane app se bachi hui bar ho to hata dete hain. */
  function homeBar() {
    var a = document.getElementById("vs-homesearch"), b = document.getElementById("vs-homesearch-a");
    a && a.remove(); b && b.remove();
  }

  /* empty / error states any screen can reuse: VSUI.state({icon,title,text,action:{label,fn}}) -> HTML element */
  function stateEl(o) {
    var d = document.createElement("div"); d.className = "vs-empty";
    d.innerHTML = '<div class="vs-empty-ic">' + ic(o.icon === "error" ? '<path d="M12 8v5M12 16.5v.2"/><circle cx="12" cy="12" r="8.5"/>' : I.search, 34) + "</div><h3></h3><p></p>" + (o.action ? '<button type="button" class="vs-empty-b"></button>' : "");
    d.querySelector("h3").textContent = o.title || "Nothing here yet"; d.querySelector("p").textContent = o.text || "";
    if (o.action) { var b = d.querySelector(".vs-empty-b"); b.textContent = o.action.label; b.onclick = o.action.fn; }
    return d;
  }

  /* ---------- long-press: card lifts, rest dims, context menu (like the video) ---------- */
  var CTX_SEL = "#sn-page .sn-row, #sn-page .sn-tile, #sn-page .cd-card[data-ai], .mm-cc[data-ch]";
  var cx = null;
  function ctxItems(el) {
    var txt = (el.innerText || "").replace(/\n+/g, " \u2014 ").trim();
    return [
      { t: "Open", i: '<path d="M9 5l7 7-7 7"/>', f: function () { el.click(); } },
      { t: "Copy text", i: '<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>', f: function () { copy(txt); } },
      { t: "Share", i: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>', f: function () { if (navigator.share) navigator.share({ text: txt }).catch(function () {}); else copy(txt); } }
    ];
  }
  function copy(t) {
    function ok() { window.VSToast && VSToast.success("Copied"); }
    try { navigator.clipboard.writeText(t).then(ok, function () { window.VSToast && VSToast.error("Could not copy"); }); } catch (e) { window.VSToast && VSToast.error("Could not copy"); }
  }
  function closeCtx() { if (!cx) return; var c = cx; cx = null; c.classList.remove("on"); document.documentElement.classList.remove("vs-ctx-open"); setTimeout(function () { c.remove(); }, 180); }
  function openCtx(el) {
    closeCtx(); closeMenu();
    var r = el.getBoundingClientRect(), vh = window.innerHeight, items = ctxItems(el);
    cx = document.createElement("div"); cx.id = "vs-ctx";
    var clone = el.cloneNode(true); clone.removeAttribute("id"); clone.className += " vs-ctx-card"; clone.setAttribute("aria-hidden", "true");
    clone.style.cssText = "position:fixed;left:" + r.left + "px;top:" + r.top + "px;width:" + r.width + "px;margin:0;";
    var m = document.createElement("div"); m.className = "vs-ctx-menu";
    m.innerHTML = items.map(function (x, n) { return '<button type="button" data-n="' + n + '"><span>' + x.t + "</span>" + ic(x.i, 18) + "</button>"; }).join("");
    cx.appendChild(clone); cx.appendChild(m); document.body.appendChild(cx);
    var mh = items.length * 46 + 12, below = r.bottom + 10 + mh < vh - 12;
    m.style.top = (below ? r.bottom + 10 : Math.max(12, r.top - 10 - mh)) + "px";
    m.style.right = Math.max(12, window.innerWidth - r.right) + "px";
    cx.onclick = function (e) { var b = e.target.closest("button[data-n]"); var n = b ? +b.dataset.n : -1; closeCtx(); if (n >= 0) setTimeout(items[n].f, 120); };
    document.documentElement.classList.add("vs-ctx-open"); requestAnimationFrame(function () { cx && cx.classList.add("on"); });
    try { navigator.vibrate && navigator.vibrate(14); } catch (e) {}
  }
  (function () {
    var t = 0, sx = 0, sy = 0, hit = false;
    document.addEventListener("pointerdown", function (e) {
      var el = e.target.closest && e.target.closest(CTX_SEL); if (!el || e.button > 0) return;
      sx = e.clientX; sy = e.clientY; hit = false; clearTimeout(t);
      t = setTimeout(function () { hit = true; openCtx(el); }, 480);
    }, true);
    document.addEventListener("pointermove", function (e) { if (t && (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10)) { clearTimeout(t); t = 0; } }, true);
    ["pointerup", "pointercancel"].forEach(function (n) { document.addEventListener(n, function () { clearTimeout(t); t = 0; }, true); });
    document.addEventListener("click", function (e) { if (hit) { hit = false; e.preventDefault(); e.stopPropagation(); } }, true);
    document.addEventListener("contextmenu", function (e) { if (e.target.closest && e.target.closest(CTX_SEL)) e.preventDefault(); }, true);
    window.addEventListener("scroll", closeCtx, true);
  })();

  /* ---------- sheet with X / tick (Templates-style): VSUI.sheet({title, html, doneLabel, onDone}) ---------- */
  function sheet(o) {
    var s = document.createElement("div"); s.id = "vs-sheet";
    s.innerHTML = '<div class="vs-sh-bg"></div><div class="vs-sh-top"><button type="button" class="vs-sh-x" aria-label="Close">' + ic(I.x, 20) + "</button>" + (o.onDone ? '<button type="button" class="vs-sh-ok" aria-label="Done">' + ic('<path d="M5 12.5l4.2 4.2L19 7"/>', 22) + "</button>" : "") + '</div><div class="vs-sh-p"><h3></h3><div class="vs-sh-b"></div></div>';
    s.querySelector("h3").textContent = o.title || ""; var b = s.querySelector(".vs-sh-b"); if (o.node) b.appendChild(o.node); else b.innerHTML = o.html || "";
    function close() { s.classList.remove("on"); setTimeout(function () { s.remove(); }, 220); }
    s.querySelector(".vs-sh-x").onclick = s.querySelector(".vs-sh-bg").onclick = close;
    var ok = s.querySelector(".vs-sh-ok"); if (ok) ok.onclick = function () { try { o.onDone && o.onDone(s); } catch (e) {} close(); };
    document.body.appendChild(s); requestAnimationFrame(function () { s.classList.add("on"); }); return { close: close, el: s };
  }

  /* ---------- notifications: friendly empty state ---------- */
  function fixEmpty() {
    var p = document.getElementById("sn-page"); if (!p || p.style.display !== "block") return;
    p.querySelectorAll(".sn-faq").forEach(function (f) {
      var b = f.querySelector("b"); if (b && /^No notifications yet/i.test(b.textContent) && !f.dataset.vs) {
        f.dataset.vs = "1"; f.replaceWith(stateEl({ title: "You're all caught up", text: "New tests and messages from your institute will show up here." }));
      }
    });
  }
  (window.VSCore ? window.VSCore.every : function (f, ms) { return setInterval(function () { if (!document.hidden) f(); }, ms); })(fixEmpty, 1500);

  window.VSUI = { sheet: sheet, openSearch: openSearch, closeSearch: closeSearch, openMenu: function () { build(); openMenu(); }, closeMenu: closeMenu, state: stateEl };

  function tick() { if (document.hidden || !nav()) return; build(); homeBar(); sync(); }
  function start() { tick(); (window.VSCore ? window.VSCore.every : function (f, ms) { return setInterval(function () { if (!document.hidden) f(); }, ms); })(tick, 1500); setTimeout(maybeTip, 2500); (window.VSCore ? window.VSCore.every : function (f, ms) { return setInterval(function () { if (!document.hidden) f(); }, ms); })(maybeTip, 6000); window.addEventListener("resize", sync); window.addEventListener("orientationchange", function () { setTimeout(sync, 250); }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
