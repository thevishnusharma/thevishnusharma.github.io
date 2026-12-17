/* The Vishnu Sharma — v427 Classes: ek hi class offline bhi, online bhi (YouTube link jodo to online).
   Weekly schedule (timetable slots) + chhutti (holidays) + aaj ki classes ek jagah.
   Store: institutes/{i}/timetable/{batchId}  = {slots:[...]}   (purana, institute-mgmt.js)
          institutes/{i}/timetable/_holidays  = {list:[{d:'YYYY-MM-DD', t:'Diwali'}]}
          institutes/{i}/batches/{b}/items/sl_{slotId}_{YYYYMMDD} = aaj ki class ka record (live/end/recording ke liye) */
(function () {
  "use strict";
  var V = window.VSBatch; if (!V || !V.ext) return;
  var EXT = V.ext;
  var DN = ["", "Somvar", "Mangalvar", "Budhvar", "Guruvar", "Shukravar", "Shanivar", "Ravivar"];
  function p2(n) { return n < 10 ? "0" + n : "" + n; }
  function ymd(d) { return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()); }
  function dow(d) { return d.getDay() || 7; }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (x) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[x]; }); }
  function t12(t) { var p = String(t || "").split(":"), h = +p[0]; if (isNaN(h)) return t || ""; return (h % 12 || 12) + ":" + (p[1] || "00") + (h >= 12 ? " PM" : " AM"); }
  function atTime(dateStr, hhmm) { var d = dateStr.split("-"), t = String(hhmm || "00:00").split(":"); return new Date(+d[0], +d[1] - 1, +d[2], +t[0] || 0, +t[1] || 0).getTime(); }
  function mins(s) { var a = String(s.start || "").split(":"), b = String(s.end || "").split(":"); return Math.max(0, ((+b[0] || 0) * 60 + (+b[1] || 0)) - ((+a[0] || 0) * 60 + (+a[1] || 0))); }
  function holidayOf(list, dateStr) { for (var i = 0; i < (list || []).length; i++) if (list[i].d === dateStr) return list[i]; return null; }
  /* ek din ki classes: slots (weekday match) — chhutti ho to khali */
  function occurrences(slots, holidays, dateStr) {
    if (holidayOf(holidays, dateStr)) return [];
    var p = dateStr.split("-"), w = dow(new Date(+p[0], +p[1] - 1, +p[2]));
    return (slots || []).filter(function (s) { return +s.day === w; }).sort(function (a, z) { return String(a.start).localeCompare(String(z.start)); });
  }
  function itemId(slot, dateStr) { return "sl_" + String(slot.id).replace(/[^A-Za-z0-9_-]/g, "") + "_" + dateStr.replace(/-/g, ""); }
  window.VSSched = { occurrences: occurrences, holidayOf: holidayOf, itemId: itemId, atTime: atTime, mins: mins, ymd: ymd, DN: DN };

  function holDoc(c) { return c.DB().collection("institutes").doc(c.A.inst).collection("timetable").doc("_holidays"); }
  function loadHol(c) { return c.authReady().then(function () { return holDoc(c).get(); }).then(function (d) { return d.exists ? (d.data().list || []) : []; }); }
  function saveHol(c, list) { return holDoc(c).set({ list: list, updatedAt: c.FV().serverTimestamp() }); }

  var SUBC = ["#2645de", "#0e9f8e", "#3b6fd4", "#d1456b", "#c98a12", "#7a5c3e", "#2c7a9b"];
  function subC(n) { var h = 0; String(n || "").toLowerCase().split("").forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); return SUBC[h % SUBC.length]; }
  function modeChip(s) { return s.mode === "both" ? "Offline + Online" : s.mode === "online" ? "Online" : "Offline"; }

  EXT.adminViews.clsws = { hidden: true, icon: "", label: "Classes", render: function (m, c) {
    var bid = c.A.f.batch, S = EXT.sched;
    if (!S) { m.innerHTML = '<div class="bm-empty">Timetable module load nahi hua.</div>'; return; }
    m.innerHTML = '<div class="bm-empty">Loading…</div>';
    Promise.all([S.load(c, bid), loadHol(c).catch(function () { return []; })]).then(function (r) { draw(r[0], r[1]); }).catch(function (x) { m.innerHTML = '<div class="bm-empty">Load nahi hua: ' + esc(x && x.message || x) + "</div>"; });

    function draw(slots, hol) {
      var today = ymd(new Date()), hd = holidayOf(hol, today), occ = occurrences(slots, hol, today);
      var items = (c.A.items[bid] || []).filter(function (i) { return i.kind === "class"; });
      var byId = {}; items.forEach(function (i) { byId[i.id] = i; });
      var sorted = slots.slice().sort(function (a, z) { return (a.day - z.day) || String(a.start).localeCompare(String(z.start)); });
      var upH = hol.filter(function (h) { return h.d >= today; }).sort(function (a, z) { return a.d < z.d ? -1 : 1; });

      var todayHtml = hd ? '<div class="cw-hol">Aaj chhutti hai — ' + esc(hd.t || "Holiday") + "</div>" :
        occ.length ? occ.map(function (s) {
          var it = byId[S_id(s, today)], st = it ? it.status : "", has = it ? (it.ytLink || it.ytId) : (s.link && s.mode !== "offline");
          var tag = st === "live" ? '<span class="cw-t live">LIVE</span>' : (st === "completed" || st === "ended") ? '<span class="cw-t">Ho gayi</span>' : '<span class="cw-t up">Aane wali</span>';
          var btn = "";
          if (st === "live") btn = '<button class="cw-b red" data-end="' + s.id + '">Class khatam</button>';
          else if (st !== "completed" && st !== "ended") btn = '<button class="cw-b" data-go="' + s.id + '">' + (s.mode === "offline" && !has ? "Class shuru" : "Live shuru") + "</button>";
          var lk = (st !== "completed" && st !== "ended") ? '<button class="cw-b g" data-lk="' + s.id + '">' + (has ? "Link badlein" : "YouTube link jodein") + "</button>" : "";
          var mt = it && it.delivery ? { mode: it.delivery } : s;
          return '<div class="cw-it" style="border-left-color:' + subC(s.subject) + '"><div class="cw-top"><span>' + t12(s.start) + " – " + t12(s.end) + "</span>" + tag + '</div><b class="cw-sub">' + esc(s.subject) + '</b><small>' + esc([s.teacher, s.room].filter(Boolean).join(" · ")) + '</small><span class="cw-chip ' + (mt.mode === "both" ? "bo" : mt.mode === "online" ? "on" : "of") + '">' + modeChip(mt) + '</span><div class="cw-act">' + lk + btn + "</div></div>";
        }).join("") : '<div class="cw-empty">Aaj is batch ki koi class nahi. "+ Weekly class" se schedule lagayein.</div>';

      m.innerHTML = '<div class="cw-tools"><button class="cw-b" id="cw-add">+ Weekly class</button><button class="cw-b g" id="cw-one">Ek din ki class</button><button class="cw-b g" id="cw-hol">Chhutti</button></div>' +
        '<div class="cw-card"><h3>Aaj — ' + DN[dow(new Date())] + "</h3>" + todayHtml + "</div>" +
        '<div class="cw-card"><h3>Hafte ka schedule</h3>' + (sorted.length ? sorted.map(function (s) {
          return '<div class="cw-it" style="border-left-color:' + subC(s.subject) + '"><div class="cw-top"><span>' + DN[s.day] + "</span><span>" + t12(s.start) + " – " + t12(s.end) + '</span></div><b class="cw-sub">' + esc(s.subject) + "</b><small>" + esc([s.teacher, s.room].filter(Boolean).join(" · ")) + '</small><span class="cw-chip ' + (s.mode === "both" ? "bo" : s.mode === "online" ? "on" : "of") + '">' + modeChip(s) + '</span><div class="cw-act"><button class="cw-b g" data-ed="' + s.id + '">Badlo</button><button class="cw-b g" data-dl="' + s.id + '">Hatao</button></div></div>';
        }).join("") : '<div class="bm-empty">Abhi koi weekly class nahi. Ek baar lagayein — students ko har hafte apne aap dikhegi.</div>') + "</div>" +
        '<div class="cw-card"><h3>Chhutti</h3>' + (upH.length ? upH.map(function (h) { return '<div class="cw-hol"><div><b>' + esc(h.t || "Holiday") + "</b><small>" + esc(h.d.split("-").reverse().join("/")) + '</small></div><button class="cw-b g" data-hd="' + esc(h.d) + '">Hatao</button></div>'; }).join("") : '<div class="bm-empty">Aane wali koi chhutti nahi.</div>') + "</div>" +
        '<div class="cw-card"><h3>Ek din ki / purani classes</h3><div id="cw-items"></div></div>';

      function again() { S.load(c, bid).then(function (sl) { return loadHol(c).then(function (h) { draw(sl, h); }); }); }
      m.querySelector("#cw-add").onclick = function () { S.slotForm(c, bid, null, slots, function () { again(); }); };
      m.querySelector("#cw-one").onclick = function () { c.itemForm("class"); };
      m.querySelector("#cw-hol").onclick = function () {
        c.form("Chhutti lagayein", [{ k: "d", l: "Tareekh", t: "date", r: 1 }, { k: "d2", l: "Kab tak (optional — kai din ki chhutti)", t: "date" }, { k: "t", l: "Wajah (Diwali, Sunday…)", r: 1 }], { d: today }, function (v) {
          var a = new Date(v.d + "T00:00:00"), z = new Date((v.d2 || v.d) + "T00:00:00");
          if (isNaN(a) || isNaN(z) || z < a) { c.toast("Tareekh sahi nahi hai"); return false; }
          if ((z - a) / 864e5 > 60) { c.toast("Ek baar me 60 din se zyada ki chhutti nahi"); return false; }
          var next = hol.filter(function (h) { return h.d < v.d || h.d > ymd(z); });
          for (var d = new Date(a); d <= z; d.setDate(d.getDate() + 1)) next.push({ d: ymd(d), t: String(v.t).slice(0, 60) });
          return saveHol(c, next).then(function () { c.toast("Chhutti save ho gayi"); again(); });
        });
      };
      m.querySelectorAll("[data-hd]").forEach(function (b) { b.onclick = function () { saveHol(c, hol.filter(function (h) { return h.d !== b.dataset.hd; })).then(again); }; });
      m.querySelectorAll("[data-ed]").forEach(function (b) { b.onclick = function () { S.slotForm(c, bid, slots.filter(function (s) { return s.id === b.dataset.ed; })[0], slots, function () { again(); }); }; });
      m.querySelectorAll("[data-dl]").forEach(function (b) { b.onclick = function () { if (!c.sure("Ye weekly class hata dein?")) return; S.save(c, bid, slots.filter(function (s) { return s.id !== b.dataset.dl; })).then(again); }; });
      var slotBy = function (id) { return slots.filter(function (s) { return s.id === id; })[0]; };
      m.querySelectorAll("[data-go]").forEach(function (b) { b.onclick = function () { b.disabled = true; var s = slotBy(b.dataset.go); ensure(s, today).then(function (id) { return c.itemAct("golive", bid, id, "class"); }).catch(fail).then(function () { b.disabled = false; }); }; });
      m.querySelectorAll("[data-end]").forEach(function (b) { b.onclick = function () { b.disabled = true; c.itemAct("end", bid, S_id(slotBy(b.dataset.end), today), "class"); }; });
      m.querySelectorAll("[data-lk]").forEach(function (b) { b.onclick = function () {
        var s = slotBy(b.dataset.lk);
        c.form("Aaj ki class — YouTube link", [{ k: "u", l: "YouTube link", p: "https://youtube.com/live/xxxxxxxxxxx", r: 1, h: "Link dene par ye class Offline + Online ho jaati hai (classroom bhi, YouTube par bhi)." }], { u: (byId[S_id(s, today)] || {}).ytLink || s.link || "" }, function (v) {
          var id11 = c.ytId(v.u); if (!id11) { c.toast("YouTube link sahi nahi hai"); return false; }
          return ensure(s, today, { delivery: "both", ytLink: c.ytWatch(id11) }).then(function () { return c.loadAll(); }).then(again).catch(fail);
        });
      }; });
      var box = m.querySelector("#cw-items"); try { c.vItems(box, "class"); } catch (e) { box.innerHTML = '<div class="bm-empty">Load nahi hua.</div>'; }
      /* purane/one-off list me weekly se bane records bhi dikhte hain — wahi actions (edit/del/recording) kaam karte hain */
    }
    function S_id(s, d) { return itemId(s, d); }
    function fail(e) { c.toast("Nahi ho paya: " + (e && e.message || e)); }
    /* aaj ki slot ka dated item banao (ya update) taaki live/end/recording wahi purane raste se chalein */
    function ensure(s, dateStr, extra) {
      var id = itemId(s, dateStr), ref = c.bref(c.A.inst, bid).collection("items").doc(id), exist = (c.A.items[bid] || []).filter(function (i) { return i.id === id; })[0];
      var yl = s.link && s.mode !== "offline" ? c.ytId(s.link) : "";
      var data = Object.assign({ instituteId: c.A.inst, batchId: bid, kind: "class", title: s.subject, subject: s.subject || "", chapter: "", desc: "", teacher: s.teacher || "", room: s.room || "", delivery: s.mode === "online" || s.mode === "both" ? s.mode : "offline", ytLink: yl ? c.ytWatch(yl) : "", durationMin: mins(s) || 60, mode: "external", published: true, slotId: s.id, slotDate: dateStr, scheduledAt: firebase.firestore.Timestamp.fromDate(new Date(atTime(dateStr, s.start))), updatedAt: c.FV().serverTimestamp() }, extra || {});
      if (exist) { var up = { updatedAt: data.updatedAt }; Object.keys(extra || {}).forEach(function (k) { up[k] = extra[k]; }); return ref.update(up).then(function () { return c.loadAll(); }).then(function () { return id; }); }
      data.status = "upcoming"; data.createdAt = c.FV().serverTimestamp(); data.createdBy = c.adminEmail();
      return ref.set(data).then(function () { return c.loadAll(); }).then(function () { return id; });
    }
  } };
})();
