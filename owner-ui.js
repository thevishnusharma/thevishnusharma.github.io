/* Owner App UI v181 — Design A (Fresh Light + bottom tabs).
   owner-panel.js ka saara kaam (Firestore, Worker, modals) jyon ka tyon; ye file sirf dikhne wali cheezein badalti hai.
   Fast rakha hai: sirf chhota innerHTML, koi timer/animation/extra network nahi (sirf login ke baad 1 baar alerts). */
(function () {
  "use strict";
  var IC = {"home": "<path d=\"M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\"/><polyline points=\"9 22 9 12 15 12 15 22\"/>", "bld": "<rect x=\"4\" y=\"3\" width=\"16\" height=\"18\" rx=\"2\"/><path d=\"M9 21v-4h6v4M8 7h2M14 7h2M8 11h2M14 11h2\"/>", "bell": "<path d=\"M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9\"/><path d=\"M13.7 21a2 2 0 0 1-3.4 0\"/>", "cog": "<circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z\"/>", "user": "<path d=\"M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2\"/><circle cx=\"12\" cy=\"7\" r=\"4\"/>", "plus": "<line x1=\"12\" y1=\"5\" x2=\"12\" y2=\"19\"/><line x1=\"5\" y1=\"12\" x2=\"19\" y2=\"12\"/>", "ref": "<polyline points=\"23 4 23 10 17 10\"/><path d=\"M20.5 15a9 9 0 1 1-2.1-9.4L23 10\"/>", "dl": "<path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/><polyline points=\"7 10 12 15 17 10\"/><line x1=\"12\" y1=\"15\" x2=\"12\" y2=\"3\"/>", "phone": "<rect x=\"6\" y=\"2\" width=\"12\" height=\"20\" rx=\"2\"/><line x1=\"12\" y1=\"18\" x2=\"12\" y2=\"18\"/>", "chk": "<path d=\"M22 11.1V12a10 10 0 1 1-5.9-9.1\"/><polyline points=\"22 4 12 14 9 11\"/>", "clock": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><polyline points=\"12 6 12 12 16 14\"/>", "warn": "<path d=\"M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z\"/><line x1=\"12\" y1=\"9\" x2=\"12\" y2=\"13\"/>", "users": "<path d=\"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8\"/>", "db": "<ellipse cx=\"12\" cy=\"5\" rx=\"9\" ry=\"3\"/><path d=\"M21 12c0 1.7-4 3-9 3s-9-1.3-9-3M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5\"/>", "srch": "<circle cx=\"11\" cy=\"11\" r=\"8\"/><line x1=\"21\" y1=\"21\" x2=\"16.7\" y2=\"16.7\"/>", "edit": "<path d=\"M12 20h9\"/><path d=\"M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z\"/>", "drop": "<path d=\"M12 2.7l5.7 5.7a8 8 0 1 1-11.4 0z\"/>", "pause": "<rect x=\"6\" y=\"4\" width=\"4\" height=\"16\"/><rect x=\"14\" y=\"4\" width=\"4\" height=\"16\"/>", "trash": "<polyline points=\"3 6 5 6 21 6\"/><path d=\"M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m5 0V4h4v2\"/>", "out": "<path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\"/><polyline points=\"16 17 21 12 16 7\"/><line x1=\"21\" y1=\"12\" x2=\"9\" y2=\"12\"/>", "x": "<line x1=\"18\" y1=\"6\" x2=\"6\" y2=\"18\"/><line x1=\"6\" y1=\"6\" x2=\"18\" y2=\"18\"/>", "link": "<path d=\"M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7\"/><path d=\"M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7\"/>", "key": "<circle cx=\"8\" cy=\"15\" r=\"4\"/><line x1=\"10.8\" y1=\"12.2\" x2=\"21\" y2=\"2\"/><line x1=\"17\" y1=\"6\" x2=\"20\" y2=\"9\"/>"};
  function ic(n, s, c) { return '<svg width="' + (s || 20) + '" height="' + (s || 20) + '" viewBox="0 0 24 24" fill="none" stroke="' + (c || "currentColor") + '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + (IC[n] || "") + "</svg>"; }
  function $(i) { return document.getElementById(i); }
  function esc(x) { return ownerEsc(x); }
  function fmtMB(mb) { return mb >= 1024 ? (mb / 1024).toFixed(2) + " GB" : mb + " MB"; }
  function toast(m) {
    var o = document.querySelector(".oa-toast"); if (o) o.remove();
    var t = document.createElement("div"); t.className = "oa-toast"; t.textContent = m; document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }

  /* ---------- tabs ---------- */
  var cur = "home";
  window.ouiTab = function (t) {
    cur = t;
    ["home", "inst", "alerts", "set"].forEach(function (k) { var v = $("oa-v-" + k); if (v) v.classList.toggle("hidden", k !== t); });
    document.querySelectorAll(".oa-tab button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-t") === t); });
    var f = $("oa-fab"); if (f) f.classList.toggle("hidden", !(t === "home" || t === "inst"));
    if (t === "set") { var e = $("oa-set-email"), em = $("owner-logged-in-as"); if (e && em) e.textContent = em.textContent; }
    window.scrollTo(0, 0);
  };
  window.ouiShowFilter = function (f) { _ownerDashFilter = f; window.ouiTab("inst"); markFilters(); ownerDashApplyFilter(); };

  /* ---------- naya institute sheet ---------- */
  window.ouiOpenSheet = function () { if ((window.VS_CONFIG || {}).onboarding !== false && window.ownerWizardOpen) { window.ownerWizardOpen(); return; } try { ownerRenderNewInstituteClassCheckboxes(); } catch (e) {} var s = $("oa-sheet"); if (s) s.classList.remove("hidden"); };
  window.ouiCloseSheet = function () { var s = $("oa-sheet"); if (s) s.classList.add("hidden"); };
  window.ouiAddInst = function (e) {
    e.preventDefault();
    Promise.resolve(ownerAddInstituteSubmit(e)).then(function () {
      var n = $("owner-new-institute-name");
      if (n && !n.value) { window.ouiCloseSheet(); window.ouiTab("inst"); toast("Institute add ho gaya"); }
    });
    return false;
  };

  /* ---------- APK picker (v406: list se institutes chuno + Owner app + "Zaroori update") ---------- */
  window.ouiApkPick = function () {
    var L = Object.values(_ownerInstitutesCache).filter(function (a) { return !a.isDemo; }).sort(function (a, b) { return (a.name || "").localeCompare(b.name || ""); });
    var old = $("oa-pick"); if (old) old.remove();
    var m = document.createElement("div"); m.id = "oa-pick"; m.className = "oa-sheet";
    var row = function (id, name, sub, attrs) {
      return '<label class="oa-pk" style="display:flex;gap:10px;align-items:center;cursor:pointer"><input type="checkbox" class="oa-pkc" ' + attrs + ' style="width:auto;flex:none"><span class="oa-lg" style="width:34px;height:34px;font-size:.8rem;flex:none">' + esc((name || "?").charAt(0).toUpperCase()) + '</span><span style="flex:1;min-width:0;text-align:left">' + esc(name) + (sub ? '<br><small style="color:#64748b">' + esc(sub) + "</small>" : "") + "</span>" +
        (id ? '<button type="button" data-info="' + esc(id) + '" class="owner-mini-btn" style="flex:none">Status</button>' : "") + "</label>";
    };
    m.innerHTML = '<div class="oa-sheet-box" style="max-height:88vh;overflow:auto"><div class="oa-grab"></div><h3>📲 App update bhejo</h3>' +
      '<div style="font-size:.78rem;color:#64748b;margin:-4px 0 8px;line-height:1.5">Jin apps ko update dena hai unhe chuno. Naya APK banega (10-15 min) aur students/admin ke app me update dialog aayega.</div>' +
      '<textarea id="oa-pk-notes" rows="2" maxlength="300" placeholder="Kya naya hai (dialog me dikhega) — khaali = default" style="width:100%;padding:8px;border-radius:10px;border:1px solid #cbd5e1;font:inherit;font-size:.84rem;box-sizing:border-box"></textarea>' +
      '<label style="display:flex;gap:8px;align-items:center;margin:8px 0;font-size:.84rem;font-weight:700"><input type="checkbox" id="oa-pk-force" style="width:auto"> Zaroori update (Later button nahi aayega)</label>' +
      '<label style="display:flex;gap:8px;align-items:center;margin:4px 0 6px;font-size:.8rem;color:#475569"><input type="checkbox" id="oa-pk-all" style="width:auto"> Sab select karo</label>' +
      row("", "Owner App", "The Vishnu Sharma Owner", 'data-owner="1"') +
      (L.length ? L.map(function (a) { return row(a.id, a.name || a.id, a.active === false ? "DEACTIVE" : "", 'data-id="' + esc(a.id) + '"'); }).join("") : '<div class="oa-empty" style="padding:10px;font-size:.84rem;color:#64748b">Abhi koi institute nahi hai.</div>') +
      '<div id="oa-pk-msg" style="font-size:.8rem;margin:8px 0;line-height:1.5"></div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="owner-mini-btn" id="oa-pk-x">Band karo</button><button type="button" class="owner-mini-btn" id="oa-pk-go" style="background:#243b5a;color:#fff">🚀 Build + update bhejo</button></div></div>';
    document.body.appendChild(m);
    var boxes = function () { return Array.prototype.slice.call(m.querySelectorAll(".oa-pkc")); };
    var go = m.querySelector("#oa-pk-go"), msg = m.querySelector("#oa-pk-msg");
    var count = function () { var n = boxes().filter(function (c) { return c.checked; }).length; go.textContent = "🚀 Build + update bhejo" + (n ? " (" + n + ")" : ""); };
    m.onclick = function (e) {
      if (e.target === m || e.target.id === "oa-pk-x") { m.remove(); return; }
      var inf = e.target.closest("[data-info]"); if (inf) { e.preventDefault(); var id = inf.getAttribute("data-info"); m.remove(); ownerApkInfo(id); return; }
    };
    m.addEventListener("change", function (e) {
      if (e.target.id === "oa-pk-all") boxes().forEach(function (c) { c.checked = e.target.checked; });
      count();
    });
    go.onclick = async function () {
      var sel = boxes().filter(function (c) { return c.checked; });
      var ids = sel.filter(function (c) { return c.getAttribute("data-id"); }).map(function (c) { return c.getAttribute("data-id"); });
      var owner = sel.some(function (c) { return c.getAttribute("data-owner"); });
      if (!ids.length && !owner) { msg.innerHTML = "⚠️ Kam se kam ek app chuno."; return; }
      if (ids.length > 20) { msg.innerHTML = "⚠️ Ek baar me max 20 institutes chuno."; return; }
      var notes = m.querySelector("#oa-pk-notes").value.trim(), force = m.querySelector("#oa-pk-force").checked;
      var names = ids.map(function (id) { var a = _ownerInstitutesCache[id] || {}; return a.name || id; }).concat(owner ? ["Owner App"] : []);
      if (!confirm("Ye " + names.length + " app(s) ka naya APK banega" + (force ? " (ZAROORI update)" : "") + ":\n\n" + names.join("\n") + "\n\nShuru karein?")) return;
      go.disabled = true; msg.innerHTML = "🚀 Build shuru kar raha hu…";
      var out = [];
      try {
        if (ids.length) { var r = await ownerWorkerCall("/owner/apk", "POST", { instituteIds: ids, notes: notes, force: force, live: true }); out.push("✅ " + r.ids.length + " institute ka build shuru" + ((r.failed || []).length ? "<br>❌ " + r.failed.map(function (f) { return esc(f.id) + ": " + esc(f.error); }).join("<br>❌ ") : "")); }
        if (owner) { await ownerWorkerCall("/owner/apk", "POST", { target: "owner", notes: notes, force: force }); out.push("✅ Owner app ka build shuru"); }
        msg.innerHTML = out.join("<br>") + '<br><span style="color:#64748b">10-15 min baad apps me update dialog aayega. Status ke liye institute ke "Status" button se dekho.</span>';
      } catch (e) {
        msg.innerHTML = out.join("<br>") + (out.length ? "<br>" : "") + "❌ " + esc(e.message || e) + (/GITHUB_TOKEN/.test(e.message || "") ? "<br>Guide ka 'Worker me GITHUB_TOKEN' step karein." : "");
      }
      go.disabled = false;
    };
    count();
  };

  /* ---------- v410: Notification bhejo (kisko: Admin / Student / Dono / Owner; kis institute ko; web ya APK update) ---------- */
  window.ouiNotifyPick = function () {
    var L = Object.values(_ownerInstitutesCache).filter(function (a) { return !a.isDemo; }).sort(function (a, b) { return (a.name || "").localeCompare(b.name || ""); });
    var old = $("oa-nt"); if (old) old.remove();
    var m = document.createElement("div"); m.id = "oa-nt"; m.className = "oa-sheet";
    var inp = "width:100%;padding:8px;border-radius:10px;border:1px solid #cbd5e1;font:inherit;font-size:.84rem;box-sizing:border-box";
    var rad = function (name, val, label, chk) { return '<label style="display:flex;gap:8px;align-items:center;margin:5px 0;font-size:.84rem;font-weight:700"><input type="radio" name="' + name + '" value="' + val + '"' + (chk ? " checked" : "") + ' style="width:auto"> ' + label + "</label>"; };
    m.innerHTML = '<div class="oa-sheet-box" style="max-height:88vh;overflow:auto"><div class="oa-grab"></div><h3>📣 Notification bhejo</h3>' +
      '<div style="font-size:.78rem;color:#64748b;margin:-4px 0 8px;line-height:1.5">Kisko bhejna hai chuno. Jinko nahi chuna unhe nahi jayega.</div>' +
      '<div style="font-size:.8rem;font-weight:800;margin-top:6px">Kisko?</div>' +
      rad("nt-aud", "both", "👥 Admin + Student dono", true) + rad("nt-aud", "admin", "🧑‍🏫 Sirf Admin") + rad("nt-aud", "student", "🎓 Sirf Student") + rad("nt-aud", "owner", "👑 Sirf Owner app") +
      '<div style="font-size:.8rem;font-weight:800;margin-top:10px">Kaun se institutes?</div>' +
      rad("nt-scope", "all", "🌐 Sab institutes", true) + rad("nt-scope", "pick", "☑️ Sirf chune hue (neeche se chuno)") +
      '<div id="nt-list" style="display:none;max-height:180px;overflow:auto;border:1px solid #e5e7eb;border-radius:10px;padding:6px;margin:4px 0">' +
      (L.length ? L.map(function (a) { return '<label style="display:flex;gap:8px;align-items:center;margin:4px 0;font-size:.82rem"><input type="checkbox" class="nt-inst" value="' + esc(a.id) + '" style="width:auto">' + esc(a.name || a.id) + (a.active === false ? ' <span style="color:#dc2626;font-size:.7rem">DEACTIVE</span>' : "") + "</label>"; }).join("") : '<div style="font-size:.82rem;color:#64748b">Abhi koi institute nahi hai.</div>') + "</div>" +
      '<div style="font-size:.8rem;font-weight:800;margin-top:10px">Kis type ka?</div>' +
      rad("nt-kind", "msg", "💬 Sirf message (notification)", true) + rad("nt-kind", "web", "🔄 Web update (app khulte hi naya version)") + rad("nt-kind", "apk", "📲 APK update (update dialog khulega)") +
      '<input id="nt-title" maxlength="100" placeholder="Title (khaali = The Vishnu Sharma update)" style="' + inp + ';margin-top:10px">' +
      '<textarea id="nt-body" rows="3" maxlength="300" placeholder="Message likho…" style="' + inp + ';margin-top:8px"></textarea>' +
      '<div id="nt-msg" style="font-size:.8rem;margin:8px 0;line-height:1.5"></div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="owner-mini-btn" id="nt-x">Band karo</button><button type="button" class="owner-mini-btn" id="nt-go" style="background:#243b5a;color:#fff">📣 Bhejo</button></div></div>';
    document.body.appendChild(m);
    var val = function (n) { var r = m.querySelector('input[name="' + n + '"]:checked'); return r ? r.value : ""; };
    var list = m.querySelector("#nt-list"), msg = m.querySelector("#nt-msg"), go = m.querySelector("#nt-go");
    var sync = function () { var owner = val("nt-aud") === "owner"; list.style.display = (val("nt-scope") === "pick" && !owner) ? "block" : "none"; };
    m.onclick = function (e) { if (e.target === m || e.target.id === "nt-x") m.remove(); };
    m.addEventListener("change", sync);
    go.onclick = async function () {
      var aud = val("nt-aud"), scope = val("nt-scope"), kind = val("nt-kind");
      var ids = scope === "pick" && aud !== "owner" ? Array.prototype.slice.call(m.querySelectorAll(".nt-inst:checked")).map(function (c) { return c.value; }) : [];
      if (scope === "pick" && aud !== "owner" && !ids.length) { msg.innerHTML = "⚠️ Kam se kam ek institute chuno."; return; }
      if (ids.length > 20) { msg.innerHTML = "⚠️ Ek baar me max 20 institutes chuno."; return; }
      var title = m.querySelector("#nt-title").value.trim(), body = m.querySelector("#nt-body").value.trim();
      if (!body && kind === "msg") { msg.innerHTML = "⚠️ Message likho."; return; }
      var who = { both: "Admin + Student", admin: "sirf Admin", student: "sirf Student", owner: "sirf Owner app" }[aud];
      var where = aud === "owner" ? "" : (ids.length ? ids.length + " institute(s)" : "SAB institutes");
      if (!confirm("Notification jayega: " + who + (where ? " — " + where : "") + "\n\nBhejein?")) return;
      go.disabled = true; msg.innerHTML = "⏳ Bhej raha hu…";
      try {
        var r = await ownerWorkerCall("/owner/notify", "POST", { audience: aud, instituteIds: ids, kind: kind === "apk" ? "apk" : "web", title: title, body: body });
        msg.innerHTML = "✅ Bhej diya (" + r.count + " group). Kuch second me phone par aayega.";
      } catch (e) { msg.innerHTML = "❌ " + esc(e.message || e); }
      go.disabled = false;
    };
    sync();
  };

  /* ---------- helpers ---------- */
  function expTxt(a) {
    var s = ownerExpState(a); if (s.k === "none") return { t: "Bina expiry", c: "#64748b" };
    var d = Math.ceil((+a.planExpiresAt - Date.now()) / 864e5);
    if (s.k === "expired") return { t: "Expired (" + (-d) + " din pehle)", c: "#dc2626" };
    if (s.k === "soon") return { t: d + " din bache", c: "#d97706" };
    return { t: "Expiry " + ownerFmtDate(+a.planExpiresAt), c: "#16a34a" };
  }
  function sorted() { return Object.values(_ownerInstitutesCache).sort(function (a, b) { return (a.name || "").localeCompare(b.name || ""); }); }

  /* v219: Branding / Drive / YouTube status (institute doc me jo pehle se hai wahi; koi naya read nahi) */
  function statusChips(a) {
    var chip = function (ok, t) { return '<span style="display:inline-block;font-size:.72rem;margin:0 6px 4px 0;padding:2px 8px;border-radius:99px;background:' + (ok ? "#dcfce7;color:#166534" : "#fee2e2;color:#991b1b") + '">' + (ok ? "✅ " : "❌ ") + t + "</span>"; };
    var br = !!(a.logoDataUrl || a.tagline || a.brandColor);
    return '<div class="oa-chips" style="margin:2px 0 6px">' + chip(br, "Branding") + chip(a.driveConnected === true, "Drive") + chip(!!a.youtubeChannelUrl, "YouTube") + chip(!!a.driveVerifiedEmail, "Drive email verified") + "</div>" +
      (a.driveVerifiedEmail ? '<div style="font-size:.74rem;color:#166534;margin:-2px 0 6px;word-break:break-all">📧 Data save hoga: <b>' + esc(a.driveVerifiedEmail) + "</b></div>" : '<div style="font-size:.74rem;color:#b45309;margin:-2px 0 6px">📧 Drive email abhi verify nahi hua' + (a.driveRequestEmail ? " — admin ka likha: <b>" + esc(a.driveRequestEmail) + "</b>" : "") + '</div>');
  }


  /* ---------- v324: Drive email verify (Owner, ek click) ----------
     Email likho -> Google popup (email pehle se bhara) -> wahi account chunte hi verified. Us institute ka data sirf usi Google Drive me jayega. */
  /* v342: Owner ab admin ka Gmail/password ya Google login KIYE BINA ek click me Drive email "approve" karta hai.
     Sirf institutes/{id}.driveVerifiedEmail likha jaata hai (sirf Owner likh sakta hai, rules me). Asli suraksha admin ke connect par hoti hai:
     admin sirf wahi Google account jod sakta hai (drive-upload.js connect/acctGuard + firestore rules driveEmail == driveVerifiedEmail). */
  window.ouiDriveVerify = function (id) {
    var a = _ownerInstitutesCache[id] || {}, db = ownerGetDb(), FV = firebase.firestore.FieldValue;
    var cur = String(a.driveVerifiedEmail || "");
    var v = prompt("Is institute ke admin ka Google/Gmail likhein. Sirf wahi account apna Drive jod payega (aapko unka password/login nahi chahiye).\n" + (cur ? "Abhi approved: " + cur + "\nHatane ke liye khaali chhodkar OK dabayein." : ""), cur || a.driveEmail || "");
    if (v === null) return;
    v = v.trim().toLowerCase();
    var upd = function (patch, ok) { db.collection("institutes").doc(id).update(patch).then(function () { toast(ok); }, function (e) { alert("Nahi hua: " + (e && (e.code || e.message) || e)); }); };
    if (!v) { if (cur && confirm("Approved Drive email hata dein? Phir admin koi bhi Google account jod payega.")) upd({ driveVerifiedEmail: "", driveVerifiedAt: FV.delete() }, "Approved email hata diya"); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) || v.length > 100) { toast("Sahi Gmail/Google email likhein"); return; }
    var patch = { driveVerifiedEmail: v, driveVerifiedAt: FV.serverTimestamp() };
    if (a.driveConnected === true && String(a.driveEmail || "").toLowerCase() !== v) { patch.driveConnected = false; patch.driveEmail = ""; }
    upd(patch, "✅ Approved: " + v + " — ab admin isi account se Drive jodega");
  };


  /* ---------- v324: Security Center — config/privacy ke lockdown switches ek jagah (sirf Owner likh sakta hai, rules me) ----------
     Har switch ka rollback = OFF (rules dobara deploy nahi karne). Do hi read/write, koi lag nahi. */
  var SEC = [
    ["recordsLockdown", "Results privacy", "Student ke result sirf wahi student / uske institute ka admin padh sake"],
    ["studentDataLockdown", "Student data lock", "Mistakes, OMR reports, admit card, PIN, DP sirf apne session se (doosre ke mobile se nahi)"],
    ["secretsLockdown", "Secrets Worker-only", "Password/PIN hash ab client se kabhi nahi — sirf Worker. ⚠️ serverAuth ON ke BAAD"],
    ["profileLockdown", "Profile lock", "Student ka naam/mobile/photo sirf apna session/admin padh sake. ⚠️ serverAuth ON ke BAAD"],
    ["studentOtp", "Student email OTP", "Naye device / pehle login / password reset par email code (device 30 din yaad). Email service Worker me set ho tabhi chalta hai"],
    ["adminOtp", "Admin & Owner email OTP", "Har admin/owner login par email code. Email service Worker me set ho tabhi chalta hai"],
    ["anonLockdown", "Anonymous lockdown", "Bina-login (anonymous) visitor Firestore se kuch nahi padh/likh sakta. Institute list + registration Worker se chalte hain. ⚠️ Worker + nayi app deploy ke BAAD; purani APK me registration tab tak nahi chalegi jab tak update na ho"],
    ["testsLockdown", "Tests privacy", "Test aur answers sirf usi institute ke student/admin padh sake (bahari aur doosre institute ke nahi). ⚠️ ON karke ek student phone par test khulna check karein; na khule to OFF", false],
    ["requireVerifiedOwner", "Owner: verified email", "Owner sirf verified email se. ⚠️ Pehle Owner Google se login karke check kare; lockout ho to Firebase Console me ye field false karein", false],
    ["requireVerifiedAdmin", "Admin: verified email", "Admin ka email-wala raasta sirf verified email par. ⚠️ Pehle sab admins ki email verify karwayein, warna unka login band", false]
  ];
  window.ouiSecurity = function () {
    var db = ownerGetDb(), ref = db.collection("config").doc("privacy"), old = document.getElementById("oa-sec");
    if (old) old.remove();
    var w = document.createElement("div"); w.id = "oa-sec";
    w.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.55);display:flex;align-items:flex-end;justify-content:center";
    w.onclick = function (e) { if (e.target === w) w.remove(); };
    w.innerHTML = '<div style="background:#fff;width:100%;max-width:520px;max-height:88vh;overflow:auto;border-radius:18px 18px 0 0;padding:16px 16px 22px"><div style="font-weight:800;font-size:1rem;margin-bottom:4px">🔒 Security Center</div><div id="oa-sec-b" style="font-size:.8rem;color:#64748b">Load ho raha hai…</div></div>';
    document.body.appendChild(w);
    ref.get().then(function (d) {
      var cur = d.exists ? d.data() : {}, serverAuth = !!(window.VS_CONFIG && window.VS_CONFIG.serverAuth), h = "";
      h += '<div style="font-size:.76rem;margin:6px 0 10px;color:' + (serverAuth ? "#166534" : "#b45309") + '">Worker login (serverAuth): <b>' + (serverAuth ? "ON ✅" : "OFF ⚠️ — password/PIN brute-force rok nahi, app-config.js me ON karein") + "</b></div>";
      SEC.forEach(function (s) {
        h += '<label style="display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-bottom:1px solid #f1f5f9"><input type="checkbox" data-k="' + s[0] + '" ' + ((cur[s[0]] === undefined ? (s[3] !== false) : cur[s[0]] === true) ? "checked" : "") + ' style=""margin-top:3px;width:18px;height:18px"><span><b style="font-size:.84rem">' + s[1] + '</b><br><span style="font-size:.74rem;color:#64748b">' + s[2] + "</span></span></label>";
      });
      h += '<div id="oa-sec-otp" style="margin-top:12px;padding:10px;border:1px solid #e2e8f0;border-radius:12px;font-size:.78rem;color:#334155"><b>Admin OTP zabardasti (rules me)</b><br><span id="oa-sec-otp-st">Check ho raha hai…</span><div style="display:flex;gap:8px;margin-top:8px"><button type="button" id="oa-otp-on" style="flex:1;padding:9px;border:0;border-radius:10px;background:#0f766e;color:#fff;font-weight:700">Sabhi admins par lagu</button><button type="button" id="oa-otp-off" style="flex:1;padding:9px;border:0;border-radius:10px;background:#e2e8f0;font-weight:700">Hatayein</button></div><div style="color:#64748b;margin-top:6px">Lagu hone ke baad har admin ko ek baar logout/login karke email code daalna hoga; tab tak password se akela koi kaam nahi karega. Owner par ye zabardasti nahi (OFF karne ka raasta bana rehta hai).</div></div>';
      h += '<div style="display:flex;gap:8px;margin-top:14px"><button type="button" id="oa-sec-max" style="flex:1;padding:12px;border:0;border-radius:12px;background:#0f766e;color:#fff;font-weight:700">Max Security (safe 2)</button><button type="button" id="oa-sec-save" style="flex:1;padding:12px;border:0;border-radius:12px;background:#243b5a;color:#fff;font-weight:700">Save</button></div><div style="font-size:.7rem;color:#64748b;margin-top:8px">Ab sab switch default ON hain. Kuch atke to yahin se wo switch OFF karke Save — turant purana behaviour.</div>';
      document.getElementById("oa-sec-b").innerHTML = h;
      (function otpPanel() {
        var st = document.getElementById("oa-sec-otp-st");
        var admins = db.collection("admins");
        function count() { return admins.get().then(function (q) { var n = 0, on = 0; q.forEach(function (d) { n++; if ((d.data() || {}).otpRequired === true) on++; }); return { n: n, on: on, q: q }; }); }
        function paint() {
          count().then(function (c) { st.textContent = "Abhi " + c.on + " / " + c.n + " admins par zabardasti lagu hai."; }, function () { st.textContent = "Padh nahi paaye."; });
          try { var u = ownerGetAuth().currentUser; if (u && window.VSAuth && VSAuth.post) u.getIdToken().then(function (t) { return VSAuth.post("/admin/otp-config", { idToken: t }); }).then(function (c) { st.textContent += c.required ? "  ✅ Email OTP chalu (Worker)" : "  ⚠️ Email OTP band: Worker me email service set nahi, ya switch OFF"; }, function () {}); } catch (e) {}
        }
        function setAll(v) {
          if (v && !confirm("Sabhi admins par email OTP zabardasti lagu karein? Unhe ek baar logout/login karke code daalna hoga.")) return;
          count().then(function (c) {
            var docs = c.q.docs, i = 0;
            (function next() {
              if (i >= docs.length) { toast(v ? "Admin OTP zabardasti lagu" : "Admin OTP zabardasti hata"); paint(); return; }
              var b = db.batch(); docs.slice(i, i + 400).forEach(function (d) { b.update(d.ref, { otpRequired: v }); }); i += 400;
              b.commit().then(next, function (e) { toast("Nahi hua: " + (e && (e.code || e.message))); });
            })();
          });
        }
        document.getElementById("oa-otp-on").onclick = function () { setAll(true); };
        document.getElementById("oa-otp-off").onclick = function () { setAll(false); };
        paint();
      })();
      var save = function () {
        var p = { updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
        w.querySelectorAll("input[data-k]").forEach(function (i) { p[i.getAttribute("data-k")] = i.checked; });
        ref.set(p, { merge: true }).then(function () { toast("Security settings save ho gayi"); w.remove(); }, function (e) { toast("Nahi hua: " + (e && (e.code || e.message))); });
      };
      document.getElementById("oa-sec-save").onclick = save;
      document.getElementById("oa-sec-max").onclick = function () {
        w.querySelectorAll("input[data-k]").forEach(function (i) { var k = i.getAttribute("data-k"); i.checked = (k === "recordsLockdown" || k === "studentDataLockdown") ? true : i.checked; });
        save();
      };
    }, function (e) { document.getElementById("oa-sec-b").textContent = "Padh nahi paaye: " + (e && (e.code || e.message)); });
  };

  /* ---------- institute card ---------- */
  function card(a, adm) {
    var id = a.id, nm = a.name || "(naam nahi)", sc = +a.studentCount || 0, sl = +a.studentLimit || 0;
    var used = Math.round((a.storageUsedBytes || 0) / 1048576), lim = +a.storageLimitMB || 0, ex = expTxt(a);
    var full = sl && sc >= sl, over = lim && used >= lim, off = a.active === false;
    var col = /^#[0-9a-f]{6}$/i.test(a.brandColor || "") ? ' style="background:' + a.brandColor + '"' : "";
    var A = function (fn, icn, label, cls) { return '<button type="button"' + (cls ? ' class="' + cls + '"' : "") + ' onclick="' + fn + '">' + ic(icn, 16) + label + "</button>"; };
    var an = ownerEscAttr(nm), on = ownerEscAttr(a.ownerName || "");
    return '<div class="owner-inst-card oa-card" data-iid="' + id + '" data-name="' + esc(nm.toLowerCase()) + '">' +
      '<div class="oa-ac" style="margin:0 0 10px">' + A("ownerVoiceUpload('" + id + "')", "drop", a.welcomeVoice ? "Naam ki awaaz badlein" : "Naam ki awaaz daalein") +
      (a.welcomeVoice ? A("ownerVoicePlay('" + id + "')", "chk", "Sunein") + A("ownerVoiceRemove('" + id + "')", "trash", "Hatayein", "d") : "") + "</div>" +
      '<div class="oa-ib"><div class="oa-lg"' + col + ">" + esc(nm.charAt(0).toUpperCase()) + "</div><div><h4>" + esc(nm) + (a.isDemo ? ' <span style="font-size:.62rem;background:#fef3c7;color:#92400e;border-radius:6px;padding:1px 6px;vertical-align:middle">DEMO</span>' : "") + "</h4><p>" +
      (a.ownerName ? "Owner: " + esc(a.ownerName) : '<span style="color:#1253bc">Owner ka naam set nahi hai</span>') + "</p></div>" +
      '<span class="owner-badge ' + (off ? "owner-badge-off" : "owner-badge-on") + '">' + (off ? "Inactive" : "Active") + "</span></div>" +
      '<div class="oa-bars"><div class="oa-rw"><span>Students</span><b' + (full ? ' style="color:#dc2626"' : "") + ">" + sc + (sl ? " / " + sl : "") + (full ? " (limit poori)" : "") + "</b></div>" +
      (sl ? '<div class="oa-bar"><i class="' + (full ? "r" : "") + '" style="width:' + Math.min(100, sc / sl * 100) + '%"></i></div>' : '<div style="height:8px"></div>') +
      '<div class="oa-rw"><span>Storage</span><b' + (over ? ' style="color:#dc2626"' : "") + ">" + fmtMB(used) + (lim ? " / " + fmtMB(lim) : "") + "</b></div>" +
      (lim ? '<div class="oa-bar"><i class="' + (over ? "r" : "") + '" style="width:' + Math.min(100, used / lim * 100) + '%"></i></div>' : '<div style="height:8px"></div>') +
      '<div class="oa-rw"><span>' + esc(a.plan || "Free") + ' plan</span><b style="color:' + ex.c + '">' + ex.t + "</b></div></div>" +
      statusChips(a) +
      '<div class="owner-inst-classes">' + ownerClassChipsHtml(a) + "</div>" +
      '<div class="oa-ac">' +
      A("ownerRenameInstitute('" + id + "','" + an + "')", "edit", "Rename") +
      A("ownerBrandingEdit('" + id + "')", "drop", "Branding &amp; Plan") +
      A("ownerApkInfo('" + id + "')", "phone", "APK Link") +
      A("ouiDriveVerify('" + id + "')", "chk", a.driveVerifiedEmail && (!a.driveRequestEmail || String(a.driveRequestEmail).toLowerCase() === String(a.driveVerifiedEmail).toLowerCase()) ? "Drive Email" : "Verify Drive Email") +
      A("ownerSetInstituteOwnerName('" + id + "','" + on + "')", "user", "Owner Naam") +
      A("ownerToggleInstitute('" + id + "'," + off + ")", off ? "chk" : "pause", off ? "Activate" : "Deactivate") +
      A("ownerDeleteInstitute('" + id + "')", "trash", "Remove", "d") + "</div>" +
      '<details class="oa-adm" data-iid="' + id + '"><summary><span>' + (adm.length ? "Admin: " + esc(adm[0].email) : "Abhi koi admin nahi") + "</span><b>" + (adm.length ? adm.length + " admin" : "+ Add") + "</b></summary>" +
      '<div class="oa-adm-body">' + adm.map(ownerAdminRowHtml).join("") +
      '<form class="owner-add-admin-form" onsubmit="return ownerAddAdminSubmit(event, \'' + id + "', '" + an + '\')"><input type="email" placeholder="Naye admin ka email" required><button type="submit" class="owner-mini-btn owner-mini-primary">+ Admin Add Karein</button></form></div></details></div>';
  }

  window.ownerRenderList = function () {
    var el = $("owner-institutes-list"); if (!el) return;
    var open = {}; el.querySelectorAll("details[open][data-iid]").forEach(function (d) { open[d.getAttribute("data-iid")] = 1; });
    var L = sorted(), byI = {}, orphan = [];
    Object.values(_ownerAdminsCache).forEach(function (a) {
      if (a.instituteId && _ownerInstitutesCache[a.instituteId]) (byI[a.instituteId] = byI[a.instituteId] || []).push(a); else orphan.push(a);
    });
    var h = "";
    if (!L.length && !orphan.length) h = '<div class="oa-card" style="color:#64748b;font-size:.82rem">Abhi koi institute add nahi hua. Neeche + button se pehla institute banayein.</div>';
    L.forEach(function (a) { h += card(a, byI[a.id] || []); });
    if (orphan.length) h += '<div class="owner-inst-card owner-inst-card-orphan oa-card"><h3>' + ic("warn", 18, "#b45309") + ' Bina institute ke admins</h3><div style="margin-top:8px">' + orphan.map(ownerOrphanAdminBlockHtml).join("") + "</div></div>";
    el.innerHTML = h;
    Object.keys(open).forEach(function (k) { var d = el.querySelector('details[data-iid="' + k + '"]'); if (d) d.open = true; });
    try { ownerRenderDashboard(); } catch (e) { console.warn("[owner ui]", e); }
  };

  /* ---------- dashboard (Home) + filters ---------- */
  var FILTERS = [["all", "Sab"], ["soon", "Jaldi expire"], ["expired", "Expired"], ["off", "Inactive"], ["full", "Limit poori"]];
  function markFilters() { var f = $("oa-filters"); if (f) f.querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-f") === _ownerDashFilter); }); }
  window.ownerDashApplyFilter = function () {
    var q = (($("oa-search") || {}).value || "").trim().toLowerCase();
    document.querySelectorAll("#owner-institutes-list .owner-inst-card[data-iid]").forEach(function (c) {
      var a = _ownerInstitutesCache[c.getAttribute("data-iid")] || {}, e = ownerExpState(a), f = _ownerDashFilter;
      var ok = f === "all" || (f === "soon" && e.k === "soon") || (f === "expired" && e.k === "expired") || (f === "off" && a.active === false) || (f === "full" && +a.studentLimit > 0 && (+a.studentCount || 0) >= +a.studentLimit);
      if (ok && q) ok = (c.getAttribute("data-name") || "").indexOf(q) >= 0;
      c.style.display = ok ? "" : "none";
    });
  };
  window.ownerRenderDashboard = function () {
    var L = Object.values(_ownerInstitutesCache).filter(function (a) { return !a.isDemo; }), act = 0, off = 0, soon = 0, exp = 0, stu = 0, bytes = 0, full = 0, soonL = [];   /* v220: demo stats me nahi */
    L.forEach(function (a) {
      a.active === false ? off++ : act++;
      var e = ownerExpState(a); if (e.k === "soon") { soon++; soonL.push(a); } if (e.k === "expired") { exp++; soonL.push(a); }
      stu += +a.studentCount || 0; bytes += +a.storageUsedBytes || 0;
      if (+a.studentLimit > 0 && (+a.studentCount || 0) >= +a.studentLimit) full++;
    });
    var admins = Object.keys(_ownerAdminsCache).length, pct = L.length ? Math.round(act / L.length * 100) : 0, hero = $("oa-hero");
    if (hero) hero.innerHTML = "<div><small>Total Institutes</small><b>" + L.length + "</b><small>" + (L.length && !off ? (L.length === 1 ? "Active" : "Sab active") : act + " active, " + off + " inactive") + " • " + stu + " students</small></div>" +
      '<div class="oa-ring" style="background:conic-gradient(#fff 0 ' + pct + "%,rgba(255,255,255,.25) 0)\"><i>" + pct + "%</i></div>";
    var k = function (v, l, c) { return '<div class="oa-k"><b' + (c ? ' style="color:' + c + '"' : "") + ">" + v + "</b><span>" + l + "</span></div>"; };
    var g = $("oa-kpis");
    if (g) g.innerHTML = k(act, "Active", "#16a34a") + k(off, "Inactive", off ? "#dc2626" : "") + k(soon, "7 din me expire", soon ? "#d97706" : "") + k(exp, "Expired", exp ? "#dc2626" : "") +
      k(stu, "Total Students") + k(full, "Limit poori", full ? "#dc2626" : "") + k((bytes / 1073741824).toFixed(2) + " GB", "Drive use") + k(admins, "Admins");
    var s = $("oa-soon");
    if (s) s.innerHTML = soonL.length ? soonL.map(function (a) { var e = expTxt(a); return '<div style="padding:4px 0">' + esc(a.name || a.id) + ' — <b style="color:' + e.c + '">' + e.t + "</b> (" + esc(a.plan || "Free") + ")</div>"; }).join("") : "Koi institute jaldi expire nahi ho raha.";
    var f = $("oa-filters");
    if (f && !f.firstChild) { f.innerHTML = FILTERS.map(function (x) { return '<button type="button" data-f="' + x[0] + '">' + x[1] + "</button>"; }).join(""); }
    var c = $("oa-inst-count"); if (c) c.textContent = L.length + " total • " + act + " active";
    markFilters(); ownerDashApplyFilter();
  };
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("#oa-filters [data-f]");
    if (b) { _ownerDashFilter = b.getAttribute("data-f"); markFilters(); ownerDashApplyFilter(); }
  });

  /* ---------- alerts summary (Home card + tab dot) ---------- */
  function alertSummary() {
    var box = $("owner-alerts-list"), s = $("oa-alert-sum"), dot = $("oa-dot"); if (!box || !s) return;
    var t = box.textContent || "", n = box.children.length;
    if (/Alerts nahi mile/.test(t)) { s.className = "oa-sum bad"; s.innerHTML = ic("warn", 16) + "<span>" + esc(t.slice(0, 200)) + "</span>"; if (dot) dot.classList.add("hidden"); }
    else if (/Koi alert nahi/.test(t)) { s.className = "oa-sum ok"; s.innerHTML = ic("chk", 16) + "<span>Koi alert nahi — sab theek chal raha hai</span>"; if (dot) dot.classList.add("hidden"); }
    else if (n) { s.className = "oa-sum warn"; s.innerHTML = ic("warn", 16) + "<span>" + n + ' alert aaye hain — <a href="#" onclick="ouiTab(\'alerts\');return false" style="color:inherit;font-weight:700">dekhein</a></span>'; if (dot) dot.classList.remove("hidden"); }
  }
  var _la = window.ownerLoadAlerts;
  if (_la) window.ownerLoadAlerts = async function () {
    var s = $("oa-alert-sum"); if (s) { s.className = "oa-sum idle"; s.textContent = "Load ho raha hai..."; }
    try { await _la.apply(this, arguments); } catch (e) {}
    alertSummary();
  };

  /* ---------- panel show: email text, ek baar alerts auto-load ---------- */
  var _sp = window.ownerShowPanel, loaded = false;
  window.ownerShowPanel = function () {
    var r = _sp.apply(this, arguments);
    try {
      var u = ownerGetAuth().currentUser, n = $("owner-logged-in-as"); if (n && u && u.email) n.textContent = u.email;
      window.ouiTab(cur);
      if (!loaded) { loaded = true; setTimeout(function () { try { window.ownerLoadAlerts(); } catch (e) {} }, 700); }
    } catch (e) { console.warn("[owner ui]", e); }
    return r;
  };
})();
