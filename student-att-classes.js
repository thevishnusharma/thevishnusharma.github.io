/* The Vishnu Sharma — Student: Attendance + Classes screens (home cards + full pages).
   Data: batch-system (VSBatch.state.items = classes) + batches/{b}/attendanceStudents/{mobile}_{YYYYMM}.days
   Live QR/GPS attendance: purani attendance-v2-student tab ko hi andar use karta hai (logic same). */
(function () {
  "use strict";
  var V = window.VSBatch; if (!V || !V.state) return;
  var S = V.state, EXT = V.ext, ST = { b: 0, off: 0, day: null }, DATA = { inst: "", batches: [], items: {} }, AC = {}, SCH = { tt: {}, hol: [], at: 0 };
  function mob() { var s = sess(); return s && s.mobile ? String(s.mobile) : ""; }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  /* Data hamesha turant: pehle memory/phone ka saved snapshot, background me fresh load */
  function sync() {
    var m = mob(); if (!m) return false;
    if ((S.batches || []).length) { DATA = { inst: S.inst, batches: S.batches, items: S.items || {} }; return true; }
    if (!DATA.batches.length) { var sn = lsGet("vs_sac_snap_" + m); if (sn && sn.batches) { DATA = sn; AC = lsGet("vs_sac_att_" + m) || AC; return true; } }
    return DATA.batches.length > 0;
  }
  function snap() {
    var m = mob(); if (!m || !DATA.batches.length) return;
    var it = {}; DATA.batches.forEach(function (b) { it[b.id] = (DATA.items[b.id] || []).filter(function (i) { return i.kind === "class"; }).map(function (i) { return { kind: "class", title: i.title, subject: i.subject, chapter: i.chapter, teacher: i.teacher, status: i.status, durationMin: i.durationMin, duration: i.duration, liveUrl: i.liveUrl, ytId: i.ytId, scheduledAt: ms(i.scheduledAt) }; }); });
    lsSet("vs_sac_snap_" + m, { inst: DATA.inst, batches: DATA.batches.map(function (b) { return { id: b.id, name: b.name }; }), items: it });
  }
  function sig() { return JSON.stringify([SCH.at, DATA.batches.map(function (b) { return b.id + b.name; }), Object.keys(DATA.items).map(function (k) { return (DATA.items[k] || []).filter(function (i) { return i.kind === "class"; }).map(function (i) { return i.id + i.status + ms(i.scheduledAt) + i.title; }); })]); }
  function warm() {
    if (!mob() || document.hidden) return Promise.resolve();
    var before = sync() ? sig() : "";
    return V.load().then(function () { sync(); snap(); return Promise.all([fetchAtt(true), fetchSched()]); }).then(function () {
      var o = document.getElementById("sac-ov");
      if (o && !o.classList.contains("sac-hide") && sig() !== before) draw();
    }).catch(function () {});
  }
  function fetchAtt(all) {
    var m = mob(), now = new Date(), key = now.getFullYear() + p2(now.getMonth() + 1), c = ctx();
    return Promise.all(DATA.batches.map(function (b) {
      return c.bref(DATA.inst, b.id).collection("attendanceStudents").doc(m + "_" + key).get().then(function (d) { AC[b.id + "_" + key] = d.exists ? d.data().days || {} : {}; }).catch(function () {});
    })).then(function () { lsSet("vs_sac_att_" + m, AC); });
  }
  /* v427: weekly timetable + chhutti (admin ne jo schedule kiya) — students ko bhi dikhta hai */
  function fetchSched() {
    var m = mob(); if (!m || !DATA.inst || !DATA.batches.length) return Promise.resolve();
    if (Date.now() - SCH.at < 120000) return Promise.resolve();
    var c = ctx(), col = c.DB().collection("institutes").doc(DATA.inst).collection("timetable");
    return Promise.all(DATA.batches.map(function (b) { return col.doc(b.id).get().then(function (d) { SCH.tt[b.id] = d.exists ? (d.data().slots || []) : []; }).catch(function () {}); }).concat([col.doc("_holidays").get().then(function (d) { SCH.hol = d.exists ? (d.data().list || []) : []; }).catch(function () {})])).then(function () { SCH.at = Date.now(); lsSet("vs_sac_sch_" + m, { tt: SCH.tt, hol: SCH.hol }); });
  }
  (function () { var m0 = null; try { m0 = JSON.parse(localStorage.getItem("vs_sac_sch_" + mob()) || "null"); } catch (e) {} if (m0) { SCH.tt = m0.tt || {}; SCH.hol = m0.hol || []; } })();
  var wt = setInterval(function () { if (mob()) { clearInterval(wt); warm(); setInterval(warm, 600000); } }, 1500);
  var ICON = {
    att: '<svg viewBox="0 0 24 24"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    cls: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 11h18"/></svg>'
  };
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (x) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[x]; }); }
  function p2(n) { return n < 10 ? "0" + n : "" + n; }
  function ymd(d) { return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()); }
  function ms(v) { if (!v) return 0; if (typeof v === "number") return v; if (v.toMillis) return v.toMillis(); if (v.seconds) return v.seconds * 1000; var t = new Date(v).getTime(); return isNaN(t) ? 0 : t; }
  function tm(t) { return new Date(t).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }); }
  function ctx() { return V.ctx(); }
  function sess() { try { return getStudentSession(); } catch (e) { return null; } }

  /* ---------- home cards ---------- */
  function addCards() {
    var g = document.querySelector("#student-dashboard-home .cd-grid"); if (!g || g.querySelector("[data-sac]")) return;
    [["att", "Attendance", "QR ya location se", "GPS", "cd-green"], ["cls", "Classes", "Aaj ki timetable", "Plan", "cd-blue"]].forEach(function (x) {
      var b = document.createElement("button"); b.type = "button"; b.className = "cd-card " + x[4]; b.setAttribute("data-sac", x[0]);
      b.innerHTML = '<div class="cd-card-top"><div class="cd-icon-circle sac-card-ic">' + ICON[x[0]] + '</div><span class="cd-badge">' + x[3] + '</span></div><div class="cd-card-title">' + x[1] + '</div><div class="cd-card-sub">' + x[2] + '</div><div class="cd-card-bottom"><span class="cd-arrow-btn">→</span></div>';
      b.onclick = function (e) { e.preventDefault(); open(x[0]); }; g.appendChild(b);
    });
  }
  if (window.VSCore) window.VSCore.onDom(addCards); else { try { new MutationObserver(function () { addCards(); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {} }
  addCards();

  /* ---------- overlay ---------- */
  function ov() {
    var o = document.getElementById("sac-ov");
    if (!o) { o = document.createElement("div"); o.id = "sac-ov"; o.className = "sac-ov sac-hide"; document.body.appendChild(o); }
    return o;
  }
  function close() { ov().classList.add("sac-hide"); }
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("#sn-nav button")) close(); }, true);
  function shell(kind, title, sub, inner) {
    var bs = DATA.batches || [];
    var sel = bs.length > 1 ? '<select class="sac-sel" id="sac-b">' + bs.map(function (b, i) { return '<option value="' + i + '"' + (i === ST.b ? " selected" : "") + ">" + esc(b.name) + "</option>"; }).join("") + "</select>" : (bs[0] ? '<span class="sac-chip">' + esc(bs[0].name) + "</span>" : "");
    return '<div class="sac-in"><div class="sac-top"><button class="sac-back" id="sac-x" aria-label="Back">←</button><div style="flex:1"><h1>' + title + '</h1><div class="sac-sub">' + sub + "</div></div>" + sel + "</div>" + inner + "</div>";
  }
  function open(kind) {
    var s = sess(); if (!s) return;
    var o = ov(); o.classList.remove("sac-hide"); o.scrollTop = 0; ST.kind = kind;
    var have = sync();
    if (have) draw(); else { o.innerHTML = shell(kind, kind === "att" ? "Attendance" : "Classes", "", '<div class="sac-card"><div class="sac-empty">&nbsp;</div></div>'); o.querySelector("#sac-x").onclick = close; }
    var before = have ? sig() : "";
    V.load().then(function () { sync(); snap(); return fetchSched(); }).then(function () { if (o.classList.contains("sac-hide")) return; if (!have || sig() !== before || ST.kind === "cls") draw(); }).catch(function () { if (!have) { o.innerHTML = shell(kind, kind === "att" ? "Attendance" : "Classes", "", '<div class="sac-card"><div class="sac-empty">Load nahi hua. Internet check karein.</div></div>'); o.querySelector("#sac-x").onclick = close; } });
  }
  function draw() { if (ST.kind === "att") drawAtt(); else drawCls(); }
  function wire() {
    var o = ov(); o.querySelector("#sac-x").onclick = close;
    var sel = o.querySelector("#sac-b"); if (sel) sel.onchange = function () { ST.b = +sel.value; ST.off = 0; draw(); };
  }
  function noBatch(title) { var o = ov(); o.innerHTML = shell(ST.kind, title, "", '<div class="sac-card"><div class="sac-empty">Aap abhi kisi batch me nahi hain. Batch join karne ke baad yahan dikhega.</div></div>'); wire(); }

  /* ---------- Attendance ---------- */
  function drawAtt() {
    var o = ov(), bs = DATA.batches || []; if (!bs.length) return noBatch("Attendance");
    if (ST.b >= bs.length) ST.b = 0;
    var b = bs[ST.b], s = sess(), c = ctx(), now = new Date(), md = new Date(now.getFullYear(), now.getMonth() + ST.off, 1);
    var key = md.getFullYear() + p2(md.getMonth() + 1);
    var title = md.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    o.innerHTML = shell("att", "Attendance", "Aapka batch ka record", '<div class="sac-card sac-livebox" id="sac-live"></div><div id="sac-data"><div class="sac-empty">Loading…</div></div>'); wire();
    if (ST.off === 0 && EXT.studentTabs.attendance) { try { EXT.studentTabs.attendance.render(b, document.getElementById("sac-live"), c); } catch (e) { document.getElementById("sac-live").remove(); } } else document.getElementById("sac-live").remove();
    var ck = b.id + "_" + key, cached = AC[ck];
    function paint(days) {
      var box = document.getElementById("sac-data"); if (!box) return;
      if (days === null) { box.innerHTML = '<div class="sac-card"><div class="sac-empty">Attendance abhi available nahi hai — admin se sampark karein.</div></div>'; return; }
      var list = Object.keys(days).map(function (k) { var v = days[k]; return { s: v.s, d: v.d, st: v.st, t: v.t, k: v.k }; }), by = {}, P = 0, A = 0, L = 0;
      list.forEach(function (x) { x.s === "P" ? P++ : x.s === "A" ? A++ : x.s === "L" ? L++ : 0; var cur = by[x.d]; if (!cur || x.s === "A" || (x.s === "L" && cur !== "A")) by[x.d] = x.s; });
      var tot = P + A + L, pc = tot ? Math.round(100 * (P + L) / tot) : 0, first = md.getDay(), dim = new Date(md.getFullYear(), md.getMonth() + 1, 0).getDate(), cells = "";
      ["S", "M", "T", "W", "T", "F", "S"].forEach(function (x) { cells += '<div class="h">' + x + "</div>"; });
      for (var i = 0; i < first; i++) cells += "<div></div>";
      for (var d = 1; d <= dim; d++) { var ds = ymd(new Date(md.getFullYear(), md.getMonth(), d)); cells += '<div class="sac-d ' + (by[ds] || "N") + (ds === ymd(now) ? " T" : "") + '">' + d + "</div>"; }
      var rec = list.sort(function (a, z) { return (z.st || 0) - (a.st || 0) || String(z.d).localeCompare(String(a.d)); }).slice(0, 12);
      var nm = { P: "Present", A: "Absent", L: "Late" };
      box.innerHTML =
        '<div class="sac-card"><div class="sac-row"><span class="sac-lbl">Is mahine ka summary</span><span class="sac-chip"><button id="sac-pv">‹</button>' + esc(title) + '<button id="sac-nx"' + (ST.off >= 0 ? " disabled" : "") + ">›</button></span></div>" +
        '<div class="sac-row" style="margin-top:14px;gap:18px"><div class="sac-ring" style="background:conic-gradient(#155ed3 ' + pc + '%,#e4e8f2 0)"><i>' + pc + '%</i></div><div class="sac-stats"><div class="sac-stat"><b style="color:#1f9d63">' + P + '</b>Present</div><div class="sac-stat"><b style="color:#d64545">' + A + '</b>Absent</div><div class="sac-stat"><b style="color:#c27a08">' + L + '</b>Late</div><div class="sac-stat"><b>' + tot + '</b>Total class</div></div></div>' +
        '<div class="sac-sub" style="margin-top:14px">' + (!tot ? "Is mahine ka koi record nahi." : pc >= 75 ? "Minimum 75% chahiye. Aap safe zone me ho." : "Minimum 75% chahiye. Attendance thodi kam hai, regular aayein.") + "</div></div>" +
        '<div class="sac-card"><span class="sac-lbl">Calendar</span><div class="sac-cal">' + cells + '</div><div class="sac-leg"><span><i style="background:#1f9d63"></i>Present</span><span><i style="background:#d64545"></i>Absent</span><span><i style="background:#c27a08"></i>Late</span></div></div>' +
        '<div class="sac-card"><span class="sac-lbl">Recent record</span><div style="margin-top:6px">' + (rec.length ? rec.map(function (x) { return '<div class="sac-li"><div><b>' + esc(x.t || "Class") + "</b><small>" + esc(x.d) + (x.st ? " · " + tm(x.st) : "") + (x.k ? " · " + esc(x.k) : "") + '</small></div><span class="sac-tag ' + esc(x.s || "") + '">' + (nm[x.s] || "—") + "</span></div>"; }).join("") : '<div class="sac-empty">Abhi koi record nahi.</div>') + "</div></div>";
      var pv = document.getElementById("sac-pv"), nx = document.getElementById("sac-nx");
      pv.onclick = function () { ST.off--; drawAtt(); }; nx.onclick = function () { if (ST.off < 0) { ST.off++; drawAtt(); } };
    }
    if (cached) paint(cached);
    c.bref(DATA.inst, b.id).collection("attendanceStudents").doc(String(s.mobile) + "_" + key).get().then(function (d) { return d.exists ? d.data().days || {} : {}; }).catch(function () { return null; }).then(function (days) {
      if (days === null) { if (!cached) paint(null); return; }
      if (cached && JSON.stringify(cached) === JSON.stringify(days)) return;
      AC[ck] = days; lsSet("vs_sac_att_" + String(s.mobile), AC); paint(days);
    });
  }

  /* ---------- Classes ---------- */
  var SUBC = ["#226ce2", "#0e9f8e", "#3875d7", "#d1456b", "#c98a12", "#7a5c3e", "#2c7a9b"];
  function subC(n) { var h = 0; String(n || "").toLowerCase().split("").forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); return SUBC[h % SUBC.length]; }
  /* v428: mahine ka calendar — class wale din (hara), sirf offline (orange), chhutti (peela) */
  function drawMonth(b, today) {
    var o = ov(), SC = window.VSSched, hols = SCH.hol || [], base = new Date(ST.day + "T00:00:00"), y = base.getFullYear(), mo = base.getMonth();
    var first = new Date(y, mo, 1), lead = (first.getDay() + 6) % 7, n = new Date(y, mo + 1, 0).getDate(), cells = "";
    var dated = (DATA.items[b.id] || []).filter(function (i) { return i.kind === "class" && ms(i.scheduledAt); });
    for (var k = 0; k < lead; k++) cells += "<i></i>";
    for (var d = 1; d <= n; d++) {
      var ds = y + "-" + p2(mo + 1) + "-" + p2(d), h = SC && SC.holidayOf(hols, ds), occ = SC && !h ? SC.occurrences(SCH.tt[b.id] || [], hols, ds) : [];
      var has = occ.length || dated.some(function (i) { return ymd(new Date(ms(i.scheduledAt))) === ds; });
      var online = occ.some(function (s) { return s.mode !== "offline"; });
      cells += '<button class="sac-mc' + (h ? " h" : has ? (online ? " on" : " of") : "") + (ds === ymd(today) ? " td" : "") + (ds === ST.day ? " sl" : "") + '" data-md="' + ds + '">' + d + "</button>";
    }
    var up = hols.filter(function (h) { return h.d >= ymd(today); }).sort(function (a, z) { return a.d < z.d ? -1 : 1; }).slice(0, 4);
    var mn = base.toLocaleString("en-IN", { month: "long", year: "numeric" });
    o.innerHTML = shell("cls", "Classes", mn, viewTog() + '<div class="sac-card"><div class="sac-mg"><b>Som</b><b>Mang</b><b>Budh</b><b>Guru</b><b>Shuk</b><b>Shan</b><b>Ravi</b>' + cells + '</div><div class="sac-lg"><span><i class="on"></i>Class hai</span><span><i class="of"></i>Sirf offline</span><span><i class="h"></i>Chhutti</span></div></div>' +
      (up.length ? '<div class="sac-lbl" style="margin:14px 0 10px">Aane wali chhuttiyan</div>' + up.map(function (h) { return '<div class="sac-card sac-hol"><b>' + esc(h.d.split("-").reverse().slice(0, 2).join("/")) + '</b><div class="sac-empty">' + esc(h.t || "Chhutti") + "</div></div>"; }).join("") : ""));
    wire(); wireTog();
    o.querySelectorAll("[data-md]").forEach(function (x) { x.onclick = function () { ST.day = x.dataset.md; ST.view = "d"; drawCls(); }; });
  }
  function viewTog() { return '<div class="sac-tog"><button data-v="d" class="' + (ST.view === "m" ? "" : "on") + '">Din</button><button data-v="m" class="' + (ST.view === "m" ? "on" : "") + '">Mahina</button></div>'; }
  function wireTog() { ov().querySelectorAll("[data-v]").forEach(function (x) { x.onclick = function () { ST.view = x.dataset.v; drawCls(); }; }); }
  function drawCls() {
    var o = ov(), bs = DATA.batches || []; if (!bs.length) return noBatch("Classes");
    if (ST.b >= bs.length) ST.b = 0;
    var b = bs[ST.b], now = Date.now(), today = new Date(), mon = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
    var items = (DATA.items[b.id] || []).filter(function (i) { return i.kind === "class" && ms(i.scheduledAt); }).map(function (i) { return { i: i, t: ms(i.scheduledAt) }; });
    var week = []; for (var k = 0; k < 7; k++) week.push(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + k));
    /* v427: admin ka weekly schedule (har hafte apne aap) — chhutti wale din nahi; aaj ka record ban chuka ho to wahi dikhta hai */
    var SC = window.VSSched, hols = SCH.hol || [], holWeek = [];
    if (SC) week.forEach(function (d) {
      var ds = ymd(d), h = SC.holidayOf(hols, ds); if (h) { holWeek.push({ d: ds, t: h.t, dt: d }); return; }
      SC.occurrences(SCH.tt[b.id] || [], hols, ds).forEach(function (sl) {
        var id = SC.itemId(sl, ds);
        if (items.some(function (x) { return x.i.id === id || (x.i.slotId === sl.id && x.i.slotDate === ds); })) return;
        var yl = sl.mode !== "offline" && /^https:\/\//.test(sl.link || "") ? sl.link : "";
        items.push({ t: SC.atTime(ds, sl.start), i: { id: id, kind: "class", title: sl.subject, subject: sl.subject, teacher: sl.teacher, room: sl.room, delivery: sl.mode, durationMin: SC.mins(sl), liveUrl: yl, status: "", virtual: true } });
      });
    });
    if (!ST.day || ST.day < ymd(week[0]) || ST.day > ymd(week[6])) ST.day = ymd(today);
    var DN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    var strip = week.map(function (d) { var k2 = ymd(d); return '<button class="sac-day' + (k2 === ST.day ? " on" : "") + '" data-d="' + k2 + '">' + DN[d.getDay()] + "<b>" + d.getDate() + "</b></button>"; }).join("");
    if (ST.view === "m") return drawMonth(b, today);
    var holToday = holWeek.filter(function (h) { return h.d === ST.day; })[0];
    var day = items.filter(function (x) { return ymd(new Date(x.t)) === ST.day; }).sort(function (a, z) { return a.t - z.t; });
    function dur(i) { var m = +(i.durationMin || i.duration || 0); return m > 0 ? m * 6e4 : 0; }
    function state(x) { if (x.i.status === "live") return "now"; if (x.i.status === "ended" || x.i.status === "completed") return "done"; if (x.t > now) return "up"; return dur(x.i) && now < x.t + dur(x.i) ? "now" : "done"; }
    var live = day.filter(function (x) { return state(x) === "now"; })[0], hero = "";
    if (live) {
      var d0 = dur(live.i), pr = d0 ? Math.max(0, Math.min(100, Math.round(100 * (now - live.t) / d0))) : 0, link = live.i.liveUrl || (live.i.ytId ? "https://www.youtube.com/watch?v=" + live.i.ytId : "");
      hero = '<div class="sac-now"><span class="sac-pill">LIVE ABHI</span><h2>' + esc(live.i.title || live.i.subject || "Class") + "</h2><p>" + esc([live.i.teacher, live.i.subject].filter(Boolean).join(" · ")) + " · " + tm(live.t) + (d0 ? " – " + tm(live.t + d0) : "") + "</p>" + (d0 ? '<div class="sac-bar"><i style="width:' + pr + '%"></i></div>' : "") + (link || live.i.delivery === "online" || live.i.delivery === "both" ? '<button class="sac-btn" id="sac-join">Online join karein</button>' : '<p>' + esc(live.i.room ? "Room: " + live.i.room : "Classroom me aayein") + "</p>") + "</div>";
      ST.link = (window.vsSafeUrl ? window.vsSafeUrl(link) : link);
    }
    var tl = day.length ? '<div class="sac-tl">' + day.map(function (x) { var st = state(x), i = x.i; return '<div class="sac-ev ' + (st === "now" ? "now" : st === "done" ? "done" : "") + '" style="border-left:5px solid ' + subC(i.subject || i.title) + '"><div class="sac-row"><span class="t">' + tm(x.t) + (dur(i) ? " – " + tm(x.t + dur(i)) : "") + '</span><span class="sac-tag ' + (st === "now" ? "N" : st === "done" ? "P" : "U") + '">' + (st === "now" ? "Chal rahi hai" : st === "done" ? "Done" : "Aane wali") + "</span></div><h3>" + esc(i.title || i.subject || "Class") + '</h3><div class="m">' + esc([i.subject, i.chapter, i.teacher].filter(Boolean).join(" · ")) + '</div><div class="m">' + esc([i.delivery === "both" ? "Offline + Online" : i.delivery === "online" ? "Online" : "Offline", i.room].filter(Boolean).join(" · ")) + "</div></div>"; }).join("") + "</div>" : holToday ? '<div class="sac-card sac-hol"><b>Chhutti</b><div class="sac-empty">' + esc(holToday.t || "Holiday") + "</div></div>" : '<div class="sac-card"><div class="sac-empty">Is din koi class schedule nahi hai.</div></div>';
    var wk = week.map(function (d) { var k2 = ymd(d), subs = {}; items.forEach(function (x) { if (ymd(new Date(x.t)) === k2) subs[x.i.subject || x.i.title || "Class"] = 1; }); var l = Object.keys(subs), hh = SC && SC.holidayOf(hols, k2); return '<div class="h">' + DN[d.getDay()] + "</div><div>" + (hh ? '<span class="sac-holt">Chhutti — ' + esc(hh.t || "") + "</span>" : l.length ? esc(l.join(", ")) : "—") + "</div>"; }).join("");
    o.innerHTML = shell("cls", "Classes", ST.day === ymd(today) ? "Aaj ki timetable" : "Timetable", viewTog() + '<div class="sac-days">' + strip + "</div>" + hero + '<div class="sac-lbl" style="margin:4px 0 12px">Saare classes</div>' + tl + '<div class="sac-card" style="margin-top:20px"><span class="sac-lbl">Is hafte ki timetable</span><div class="sac-wk">' + wk + "</div></div>"); wire();
    wireTog(); o.querySelectorAll("[data-d]").forEach(function (x) { x.onclick = function () { ST.day = x.dataset.d; drawCls(); }; });
    var j = document.getElementById("sac-join"); if (j) j.onclick = function () { if (ST.link && (!window.vsSafeUrl || window.vsSafeUrl(ST.link))) window.open(ST.link, "_blank", "noopener"); else { close(); V.openStudent(); } };
  }
})();
