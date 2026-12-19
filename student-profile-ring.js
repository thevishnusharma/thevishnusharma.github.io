/* Student profile: completion %, Home par photo ke chaaron taraf ring, aur "Mere Batch" (roll no. ke saath) */
(function () {
  "use strict";
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var KEY = "vs_profile_pct", last = null;
  function checks(x) {
    return [["Photo lagayein", !!(x.photoDataUrl || x.photoData)], ["Naam", !!(x.name && String(x.name).trim())], ["Course / Class", !!x.classId],
      ["Parent / Guardian ki detail", !!(x.guardianName || x.guardianMobile)], ["Kisi batch se jude", (x.batchIds || []).length > 0]];
  }
  function pct(x) { var c = checks(x); return Math.round(c.filter(function (a) { return a[1]; }).length / c.length * 100); }
  function css() {
    if ($("vs-pr-css")) return;
    var s = document.createElement("style"); s.id = "vs-pr-css";
    s.textContent = ".vs-ring{--p:0;border-radius:50%!important;background:conic-gradient(#1363e3 calc(var(--p)*1%),#d7dde9 0)!important;padding:3px!important;box-shadow:none!important;border:0!important}" +
      ".vs-ring .vs-in{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;overflow:hidden;background:#fff;color:#1253bc;font-weight:800;font-size:.8rem}.vs-ring .vs-in img{width:100%;height:100%;object-fit:cover}" +
      ".vs-big{--p:0;--s:96px;width:var(--s);height:var(--s);border-radius:50%;background:conic-gradient(#1363e3 calc(var(--p)*1%),#d7dde9 0);display:grid;place-items:center;flex:none}.vs-big i{width:calc(100% - 12px);height:calc(100% - 12px);border-radius:50%;background:#fff;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:1.35rem;color:#1253bc}" +
      ".vs-ck{display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid #e5e9f2;font-size:.88rem}.vs-ck b{margin-left:auto;font-size:.72rem;color:#64748b}.vs-bt{display:flex;align-items:center;gap:8px;padding:9px 0;border-top:1px solid #e5e9f2;font-size:.9rem}.vs-bt span{margin-left:auto;background:#d8eefd;color:#1253bc;font-weight:800;font-size:.76rem;border-radius:10px;padding:3px 9px}";
    document.head.appendChild(s);
  }
  function paint(p) {
    css();
    var b = document.querySelector('#sn-top [data-a="u"]'); if (!b) return;
    var im = $("student-dp-preview"), has = im && im.getAttribute("src") && im.style.display !== "none";
    var sig = p + "|" + (has ? im.getAttribute("src").length : 0);
    if (b.classList.contains("vs-ring") && b.getAttribute("data-sig") === sig) return;
    b.classList.add("vs-ring"); b.style.setProperty("--p", p); b.setAttribute("data-sig", sig); b.title = "Profile " + p + "% poora";
    b.innerHTML = '<span class="vs-in">' + (has ? '<img alt="" src="' + esc(im.getAttribute("src")) + '">' : "👤") + "</span>";
  }
  function sess() { try { return (typeof window.getStudentSession === "function" ? window.getStudentSession() : null) || {}; } catch (e) { return {}; } }
  function load() {
    var s = sess(), m = s.mobile ? String(s.mobile) : "", db = typeof window.getDB === "function" ? window.getDB() : null;
    if (!m || !db) return Promise.resolve(null);
    var key = typeof window.normalizeMobile === "function" ? window.normalizeMobile(m) : m;
    return db.collection("students").doc(key).get().then(function (d) { var x = d.exists ? d.data() : {}; x.__mobile = key; last = x; try { localStorage.setItem(KEY, String(pct(x))); } catch (e) {} paint(pct(x)); return x; }).catch(function () { return null; });
  }
  function fill(x, se) {
    css(); if (!x) return; last = x; var p = pct(x), c = $("pf-comp"), bx = $("pf-batches"); paint(p);
    if (c) c.innerHTML = '<div style="display:flex;align-items:center;gap:14px"><div class="vs-big" style="--p:' + p + '"><i>' + p + '%</i></div><div><b>Profile setup</b><div style="font-size:.8rem;color:#64748b;margin-top:3px">' + (p >= 100 ? "Aapka profile poora hai 🎉" : "Poora karne ke liye neeche ki cheezein bharein") + "</div></div></div>" +
      '<div style="margin-top:10px">' + checks(x).map(function (a) { return '<div class="vs-ck"><span>' + (a[1] ? "✅" : "⬜") + "</span>" + esc(a[0]) + (a[1] ? "" : "<b>baaki</b>") + "</div>"; }).join("") + "</div>";
    var ids = x.batchIds || [], iid = x.instituteId || (se && se.instituteId), db = typeof window.getDB === "function" ? window.getDB() : null;
    if (!bx) return;
    var chip = $("pf-roll-chip");
    var ILL = '<svg class="ill" viewBox="0 0 92 60"><ellipse cx="46" cy="55" rx="40" ry="4" fill="#b7cdf5"/><rect x="14" y="14" width="22" height="26" rx="4" fill="#2f6df0"/><rect x="16" y="38" width="3" height="14" fill="#1b4fc4"/><rect x="31" y="38" width="3" height="14" fill="#1b4fc4"/><rect x="34" y="30" width="46" height="6" rx="2" fill="#dfe8f7"/><rect x="38" y="36" width="3" height="18" fill="#9fb3d9"/><rect x="73" y="36" width="3" height="18" fill="#9fb3d9"/><rect x="50" y="18" width="26" height="5" rx="1.5" fill="#e0524d"/><rect x="52" y="23" width="22" height="4" rx="1.5" fill="#f4b740"/><rect x="50" y="27" width="26" height="4" rx="1.5" fill="#3b8bff"/></svg>';
    var none = function () { bx.innerHTML = '<div class="apf-empty">Abhi kisi batch se jude nahi hain.</div>'; if (chip) chip.style.display = "none"; };
    if (!iid || !db) { none(); return; }
    bx.innerHTML = '<div class="apf-empty">Load ho raha hai…</div>';
    var base = db.collection("institutes").doc(iid).collection("batches"), mob = x.__mobile || "";
    /* batch ki list: student ke apne batchIds; agar khaali ho to institute ke batches me se wahi jisme member hai */
    var idsP = ids.length ? Promise.resolve(ids) : base.limit(60).get().then(function (qs) {
      return Promise.all(qs.docs.map(function (d) { return d.ref.collection("members").doc(mob).get().then(function (m) { return m.exists ? d.id : null; }).catch(function () { return null; }); }));
    }).then(function (a) { return a.filter(Boolean); }).catch(function () { return []; });
    idsP.then(function (list) {
      if (!list.length) { none(); return; }
      return Promise.all(list.map(function (id) {
        return Promise.all([base.doc(id).get().catch(function () { return null; }), base.doc(id).collection("members").doc(mob).get().catch(function () { return null; })]).then(function (r) {
          var b = r[0] && r[0].exists ? r[0].data() : null, m = r[1] && r[1].exists ? r[1].data() : {};
          if (!b) return null;
          var rn = Number(m.rollNo) || parseInt(m.roll, 10) || 0; return { name: b.name || "Batch", label: b.classLabel || "", roll: rn ? (rn >= 10000 ? String(rn) : ("0000" + rn).slice(-4)) : "" };
        });
      })).then(function (rows) {
        rows = rows.filter(Boolean);
        var cn = (String(x.classId || (se && se.classId) || "").match(/(\d{1,2})/) || [])[1]; /* sirf apni class ke batch */
        if (cn) rows = rows.filter(function (r) { return ((String(r.label).match(/(\d{1,2})/) || [])[1]) === cn; });
        if (!rows.length) { none(); return; }
        bx.innerHTML = rows.map(function (r) { return '<div class="apf-bitem">' + ILL + "<div><b>" + esc(r.name) + "</b>" + (r.label ? "<span>" + esc(r.label) + "</span>" : "") + (r.roll ? "<em>Roll " + esc(r.roll) + "</em>" : "") + "</div></div>"; }).join("");
        var first = rows.filter(function (r) { return r.roll; })[0];
        if (chip) { chip.style.display = first ? "" : "none"; chip.textContent = first ? "Roll " + first.roll : ""; }
        var rv = $("pf-v-roll"); if (rv && first) rv.textContent = first.roll;
      });
    });
  }
  window.VSProfileRing = { refresh: load, fill: fill };
  /* Home par ring: pehle cached %, phir server se */
  setInterval(function () { if (document.hidden) return; var b = document.querySelector('#sn-top [data-a="u"]'); if (!b) return; var p = 0; try { p = +localStorage.getItem(KEY) || 0; } catch (e) {} if (!b.classList.contains("vs-ring") || b.getAttribute("data-sig").indexOf(p + "|") !== 0) paint(last ? pct(last) : p); }, 3000);
  [1500, 5000, 12000].forEach(function (ms) { setTimeout(load, ms); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) load(); });
  var _r = window.renderStudentDpPhoto; if (typeof _r === "function") window.renderStudentDpPhoto = function () { var r = _r.apply(this, arguments); setTimeout(load, 1500); return r; };
})();
