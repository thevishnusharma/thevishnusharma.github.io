/* The Vishnu Sharma — Institute Management (v402)
   batch-system.js ke andar plug hota hai (VSBatch.ext), batch-phase2.js / attendance-v2.js ki tarah. Purani file/data nahi chhedta.
   Admin sidebar me 5 naye items:
     mgmt     Aaj ka Summary   (students, attendance, fees baaki, naye enquiries, aaj ki classes)
     fees     Fees             (record only — payment gateway nahi; WhatsApp reminder)
     leads    Enquiries        (naya -> call kiya -> demo -> join / lost)
     timetable Timetable       (batch ke hisaab se hafte ki classes)
     docs     Documents        (Parent monthly report | Certificate | ID card — print/PDF + WhatsApp)
   Data : institutes/{i}/fees/{mobile}   {mobile,name,batchId,total,paid,payments[{a,d,m,n}],updatedAt}
          institutes/{i}/leads/{id}      {name,mobile,cls,src,note,stage,createdAt}
          institutes/{i}/timetable/{batchId}  {slots:[{id,day,start,end,subject,teacher}]}
          institutes/{i}/reports/{mobile_YYYYMM}  {marks:[{t,s,x}],remark}
          (attendance: batches/{b}/attendanceStudents/{mobile_YYYYMM}.days — attendance-v2.js wala hi data, sirf padhta hai)
   Kill-switch : VS_CONFIG.mgmt = false */
(function () {
  "use strict";
  var SB = window.VSBatch;
  if (!SB || !SB.ext) { console.warn("[institute-mgmt] batch-system.js pehle load hona chahiye"); return; }
  if ((window.VS_CONFIG || {}).mgmt === false) return;
  var EXT = SB.ext, X = { fees: null, leads: null, tt: {}, f: {}, d: { tab: "report" } };
  var DAYS = ["", "Somvar", "Mangalvar", "Budhvar", "Guruvar", "Shukravar", "Shanivar", "Ravivar"];
  var STAGES = [["new", "Naya"], ["called", "Call kiya"], ["demo", "Demo aaya"], ["joined", "Join kiya"], ["lost", "Chhoda"]];
  var STAGE_CLS = { new: "b", called: "o", demo: "p", joined: "g", lost: "r" };

  function C() { return SB.ctx(); }
  function col(c, n) { return c.DB().collection("institutes").doc(c.A.inst).collection(n); }
  function e(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (x) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[x]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function inr(n) { return "₹" + Math.round(+n || 0).toLocaleString("en-IN"); }
  function p2(n) { return n < 10 ? "0" + n : "" + n; }
  function today() { var d = new Date(); return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()); }
  function ph(m) { return window.VSKey && VSKey.phone ? VSKey.phone(m) : String(m || ""); }
  function digits(m) { var d = String(m || "").replace(/\D/g, ""); return d.length === 10 ? "91" + d : d; }
  function wa(m, text) { var n = digits(m); if (!n) return false; window.open("https://wa.me/" + n + "?text=" + encodeURIComponent(text), "_blank"); return true; }
  function inst() { return (window.VS_CONFIG || {}).appName || "The Vishnu Sharma"; }
  function parentOf(s) { return (s && (s.parentPhone || s.guardianMobile || s.parentMobile)) || ""; }
  function bname(c, id) { var b = (c.A.batches || []).filter(function (x) { return x.id === id; })[0]; return b ? b.name : "—"; }
  function bopts(c, cur, all) { return (all ? '<option value="all">Sabhi batches</option>' : "") + (c.A.batches || []).map(function (b) { return '<option value="' + e(b.id) + '"' + (cur === b.id ? " selected" : "") + ">" + e(b.name) + "</option>"; }).join(""); }
  function students(c) {
    if (c.A.students) return Promise.resolve(c.A.students);
    return c.authReady().then(function () { return c.DB().collection("students").where("instituteId", "==", c.A.inst).limit(500).get(); })
      .then(function (q) { c.A.students = q.docs.map(function (d) { return Object.assign({ mobile: d.id }, d.data()); }); return c.A.students; });
  }
  function inBatch(s, b) { return !b || b === "all" || (s.batchIds || []).indexOf(b) > -1; }
  function fail(m, x) { console.warn(x); m.innerHTML = '<div class="bm-empty">Load nahi hua: ' + e((x && (x.code || x.message)) || x) + "</div>"; }
  function sel(el, v) { if (el && v != null) el.value = v; }

  /* ---------- styles ---------- */
  (function () {
    var s = document.createElement("style");
    s.textContent = ".im-chips{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}.im-chips button{border:1px solid var(--bm-line,#e2e8f0);background:#fff;border-radius:999px;padding:6px 12px;font-size:.78rem;font-weight:700;cursor:pointer;color:#334155}.im-chips button.on{background:#0f172a;color:#fff;border-color:#0f172a}" +
      ".im-sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:12px}.im-sum>div{background:#fff;border:1px solid var(--bm-line,#e2e8f0);border-radius:12px;padding:10px 12px}.im-sum small{display:block;color:#64748b;font-size:.72rem}.im-sum b{font-size:1.3rem}" +
      ".im-sum .g{background:#dcfce7}.im-sum .r{background:#fee2e2}.im-warn{display:flex;gap:8px;align-items:center;border-radius:10px;padding:9px 12px;font-size:.82rem;margin-bottom:6px;background:#fff7e0;color:#8a5a00}.im-warn.r{background:#fee2e2;color:#b91c1c}" +
      ".im-day{margin-bottom:12px}.im-day h4{margin:0 0 6px;font-size:.86rem}.im-day.now h4{color:#2170ef}.im-row2{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px}.im-row2 .bm-btn{white-space:nowrap}" +
      ".im-pick{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}.im-pick select,.im-pick input{flex:1;min-width:140px}.im-marks input{width:100%;box-sizing:border-box}.im-marks td{padding:3px}" +
      ".im-doc{background:#fff;border:1px solid #d9d6e8;border-radius:10px;padding:18px;font-size:.88rem;color:#0f172a}.im-doc h3{margin:0;font-size:1.1rem;color:#224782}.im-doc .hd{display:flex;justify-content:space-between;border-bottom:2px solid #224782;padding-bottom:8px;margin-bottom:12px}" +
      ".im-doc table{width:100%;border-collapse:collapse;margin:8px 0}.im-doc th,.im-doc td{border:1px solid #d9d6e8;padding:6px;text-align:center}.im-doc th{background:#e9f0fb;color:#224782}.im-kv{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0}.im-kv div{background:#f6f5fb;border-radius:8px;padding:8px;text-align:center}.im-kv small{display:block;color:#64748b;font-size:.7rem}.im-kv b{font-size:1.15rem}" +
      ".im-cert{background:#fffdf5;border:6px double #c8962b;padding:30px 20px;text-align:center;color:#0f172a;min-height:300px}.im-cert .o{color:#c8962b;letter-spacing:.2em;font-size:.75rem;font-weight:700}.im-cert h3{font:600 1.7rem Georgia,serif;color:#224782;margin:8px 0}.im-cert .nm{font:italic 1.9rem Georgia,serif;border-bottom:1px solid #c8962b;display:inline-block;padding:0 16px;margin:10px 0}.im-cert .ft{display:flex;justify-content:space-between;margin-top:34px;font-size:.78rem}" +
      ".im-ids{display:flex;gap:14px;flex-wrap:wrap}.im-id{width:214px;border:1px solid #d9d6e8;border-radius:12px;overflow:hidden;background:#fff;text-align:center;font-size:.76rem;color:#0f172a;page-break-inside:avoid}.im-id .h{background:#224782;color:#fff;padding:8px;font-weight:700}.im-id .ph{width:70px;height:70px;border-radius:50%;background:#e9f0fb;color:#224782;margin:12px auto 6px;display:flex;align-items:center;justify-content:center;font-size:1.5rem;font-weight:700}.im-id .b{padding:0 10px 12px;line-height:1.5}.im-id svg{width:78px;height:78px;margin:8px auto;display:block}" +
      ".im-print{position:fixed;inset:0;background:#f1f0f7;z-index:99999;overflow:auto;padding:12px}.im-pbar{display:flex;gap:8px;margin-bottom:12px;position:sticky;top:0}.im-pbody{max-width:820px;margin:0 auto}.im-pbody .im-doc,.im-pbody .im-cert{margin-bottom:14px}" +
      "@media print{body>*:not(.im-print){display:none!important}.im-print{position:static;background:#fff;padding:0}.im-pbar{display:none}.im-doc,.im-cert{border-radius:0;page-break-after:always}}";
    document.head.appendChild(s);
  })();

  function printOverlay(html) {
    var o = document.createElement("div"); o.className = "im-print";
    o.innerHTML = '<div class="im-pbar"><button class="bm-btn" data-p>📄 PDF / Share</button><button class="bm-btn sec" data-x>Band karein</button></div><div class="im-pbody">' + html + "</div>";
    document.body.appendChild(o);
    $("[data-x]", o).onclick = function () { o.remove(); };
    $("[data-p]", o).onclick = function () { window.vsPdf ? window.vsPdf($(".im-pbody", o), "document") : window.print(); };
  }

  /* =============================================================
     FEES
     ============================================================= */
  function loadFees(c, force) {
    if (X.fees && !force && Date.now() - X.fees.at < 120000) return Promise.resolve(X.fees.map);
    return c.authReady().then(function () { return col(c, "fees").limit(600).get(); }).then(function (q) {
      var map = {}; q.docs.forEach(function (d) { map[d.id] = Object.assign({ mobile: d.id }, d.data()); });
      X.fees = { map: map, at: Date.now() }; return map;
    });
  }
  /* ---- v2: Monthly / One-time, student ke card, split payment ---- */
  function ym(d) { return d.getFullYear() + "-" + p2(d.getMonth() + 1); }
  var MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function monthLbl(k) { var a = String(k).split("-"); return MN[(+a[1] || 1) - 1] + " " + String(a[0]).slice(2); }
  function isMonthly(f) { return !!f && f.mode === "monthly"; }
  function monthsOf(f) {            // start se current mahine tak (aur jis mahine ka payment likha hai)
    var out = [], s = f.startMonth || ym(new Date()), a = s.split("-"), y = +a[0], m = +a[1], now = ym(new Date()), g = 0;
    var cap = +f.months || 0; while (g++ < 120) { var k = y + "-" + p2(m); out.push(k); if (k >= now || (cap && out.length >= cap)) break; m++; if (m > 12) { m = 1; y++; } }
    (f.payments || []).forEach(function (p) { if (p.mo && out.indexOf(p.mo) < 0) out.push(p.mo); });
    return out.sort();
  }
  function paidFor(f, mo) { return (f.payments || []).reduce(function (s, p) { return s + (p.mo === mo ? (+p.a || 0) : 0); }, 0); }
  function totalOf(f) { return !f ? 0 : isMonthly(f) ? monthsOf(f).length * (+f.perMonth || 0) : (+f.total || 0); }
  function dueOf(f) { return !f ? 0 : Math.max(0, totalOf(f) - (+f.paid || 0)); }
  function feeState(f) { if (!f) return "none"; var d = dueOf(f); return d <= 0 ? "paid" : (f.paid || 0) > 0 ? "partial" : "due"; }
  function feeBadge(f) { var s = feeState(f); return s === "paid" ? '<span class="bm-badge g">Paid</span>' : s === "partial" ? '<span class="bm-badge o">Partial</span>' : s === "due" ? '<span class="bm-badge r">Due</span>' : '<span class="bm-badge">Set nahi</span>'; }
  function feeMsg(s, f) { return "Namaste, " + (s.name || "student") + " ki " + inr(dueOf(f)) + " fees baaki hai. Kripya jama karein. Dhanyavaad. — " + inst(); }
  function sheet(html) { var md = document.createElement("div"); md.className = "bm-modal"; md.innerHTML = '<div class="bm-sheet">' + html + "</div>"; document.body.appendChild(md); md.addEventListener("click", function (ev) { if (ev.target === md) md.remove(); }); return md; }

  /* =============================================================
     FEE MANAGEMENT v3 — Neumorphism (blue-violet) UI
     Data model wahi (institutes/{i}/fees/{mobile}); naye optional fields: title, payDay, months, dueDate
     ============================================================= */
  var FMS = { b: "all", st: "all", q: "", fl: false, sr: false };
  var FM_I = {
    back: '<svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    wallet: '<svg viewBox="0 0 24 24"><path d="M20 7H5a2 2 0 0 1 0-4h13v4"/><path d="M3 5v14a2 2 0 0 0 2 2h15V7"/><circle cx="16.5" cy="14" r="1.2"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3a6.5 6.5 0 0 1 3.5 5.7"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    filter: '<svg viewBox="0 0 24 24"><path d="M3 5h18l-7 8v6l-4-2v-4z"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    cal: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18M8 15h.01M12 15h.01"/></svg>',
    layers: '<svg viewBox="0 0 24 24"><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5M3 17.5l9 5 9-5" opacity=".7"/></svg>',
    tick: '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>',
    arrow: '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>'
  };
  (function () {
    var s = document.createElement("style");
    s.textContent = ".fm,.fm-scr{--fb:#e4eeff;--fi:#0a2a80;--fmut:#4568c4;--p1:#46a2ff;--p2:#0a54d8;--fbtn:linear-gradient(180deg,#46a2ff 0%,#1a6cf0 52%,#0a54d8 100%);--fbtnsh:0 12px 24px rgba(10,88,224,.42),inset 0 2px 0 rgba(255,255,255,.5),inset 0 -3px 6px rgba(0,40,150,.30);--fsh:0 12px 26px rgba(40,100,230,.20),-5px -5px 13px rgba(255,255,255,.92),inset 1px 1px 0 rgba(255,255,255,.95);--fish:inset 3px 4px 8px rgba(40,100,230,.20),inset -3px -3px 7px #fff;--fcard:linear-gradient(150deg,rgba(255,255,255,.88),rgba(205,224,255,.6));color:var(--fi);font-family:Inter,system-ui,-apple-system,'Noto Sans Devanagari',sans-serif}" +
      ".fm *,.fm-scr *{box-sizing:border-box}.fm svg,.fm-scr svg{fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}.fm button,.fm-scr button{font:inherit;color:inherit;border:0;cursor:pointer}" +
      ".fm-st{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:2px 0 9px}.fm-s{display:flex;align-items:center;gap:8px;padding:8px 9px;border-radius:16px;box-shadow:var(--fsh)}.fm-s i{flex:none;width:32px;height:32px;border-radius:10px;background:rgba(255,255,255,.85);display:grid;place-items:center;box-shadow:0 3px 8px rgba(0,0,0,.06)}.fm-s i svg{width:17px;height:17px}.fm-s small{display:block;font-size:.62rem;font-weight:600;color:#3a4160}.fm-s b{display:block;font-size:1.05rem;font-weight:800}" +
      ".fm-s.g{background:linear-gradient(145deg,#e4f8ea,#d2f1dc)}.fm-s.g i{color:#16a34a}.fm-s.r{background:linear-gradient(145deg,#fdebeb,#fadada)}.fm-s.r i{color:#e5484d}.fm-s.r b{color:#d6303a}.fm-s.b{background:linear-gradient(145deg,#e7f0ff,#dae7fc)}.fm-s.b i{color:#3b82f4}.fm-s.v{background:linear-gradient(145deg,#eaf2ff,#dbe8fc)}.fm-s.v i{color:#5793f3}" +
      ".fm-srch{width:100%;height:42px;border-radius:15px;background:var(--fbtn);color:#fff!important;font-weight:800;font-size:.86rem;display:flex;align-items:center;justify-content:center;gap:8px;box-shadow:var(--fbtnsh)}.fm-srch svg{width:19px;height:19px}" +
      ".fm-sb{display:none;margin:8px 0 0}.fm-sb.on{display:block}.fm-sb input,.fm-scr .fm-f{width:100%;height:38px;border:0;border-radius:12px;padding:0 12px;background:var(--fb);box-shadow:var(--fish);font:600 .86rem inherit;color:var(--fi);outline:0;appearance:none;-webkit-appearance:none}" +
      ".fm-sec{display:flex;align-items:center;gap:8px;margin:11px 0 8px;padding:5px 5px 5px 9px;border-radius:15px;background:var(--fcard);box-shadow:var(--fsh)}.fm-sec>svg{width:21px;height:21px;color:var(--p1)}.fm-sec b{flex:1;font-size:.84rem;font-weight:800}.fm-sec button{width:32px;height:32px;border-radius:11px;background:var(--fcard);box-shadow:var(--fsh);display:grid;place-items:center}.fm-sec button svg{width:17px;height:17px}" +
      ".fm-fl{display:none;gap:6px;flex-wrap:wrap;margin:-2px 0 8px}.fm-fl.on{display:flex}.fm-fl button{flex:1;min-width:64px;height:28px;border-radius:10px;background:var(--fb);box-shadow:var(--fsh);font-weight:700;font-size:.68rem;color:var(--fmut)}.fm-fl button.on{color:var(--p1);box-shadow:var(--fish)}.fm-fl select{width:100%;height:32px;border:0;border-radius:10px;background:var(--fb);box-shadow:var(--fish);font:600 .74rem inherit;color:var(--fi);padding:0 8px}" +
      ".fm-row{display:flex;align-items:center;gap:10px;padding:8px 10px;margin-bottom:8px;border-radius:16px;background:var(--fcard);box-shadow:var(--fsh);cursor:pointer}.fm-row:active{transform:scale(.99)}.fm-av{flex:none;width:42px;height:42px;border-radius:50%;overflow:hidden;box-shadow:var(--fsh);display:grid;place-items:center;color:#fff;font-weight:800;font-size:1rem}.fm-av img{width:100%;height:100%;object-fit:cover}" +
      ".fm-ri{flex:1;min-width:0}.fm-ri b{display:block;font-size:.88rem;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fm-ri span{display:block;color:var(--fmut);font-size:.72rem}.fm-ri p{margin:3px 0 0;font-size:.66rem;color:#2a3150;font-weight:600}.fm-ri p i{font-style:normal;color:#a9aec8;margin:0 4px}.fm-ri p em{font-style:normal;font-weight:500}" +
      ".fm-pill{padding:3px 11px;border-radius:12px;font-size:.68rem;font-weight:800;box-shadow:inset 0 0 0 1px rgba(255,255,255,.7);white-space:nowrap}.fm-pill.paid{background:#cdf3d8;color:#128a3e}.fm-pill.pend{background:#fcd6d8;color:#d6303a}.fm-pill.part{background:#fdf0c6;color:#946200}.fm-pill.none{background:#e4eaf5;color:#69708f}.fm-ch{color:#2a3150}.fm-ch svg{width:17px;height:17px}.fm-empty{text-align:center;color:var(--fmut);padding:26px 0;font-size:.85rem}" +
      ".fm-fab{position:fixed;right:16px;bottom:calc(76px + env(safe-area-inset-bottom,0px));width:46px;height:46px;border-radius:50%;background:var(--fbtn);color:#fff!important;display:grid;place-items:center;box-shadow:var(--fbtnsh);z-index:30}.fm-fab svg{width:22px;height:22px;stroke-width:2.4}" +
      ".fm-scr{position:fixed;inset:0;z-index:9600;display:flex;align-items:flex-end;justify-content:center;padding:10px 10px max(10px,env(safe-area-inset-bottom,0px));background:rgba(29,35,64,.5);touch-action:none;animation:fmfade .2s}.fm-sh{width:100%;max-width:460px;max-height:88%;display:flex;flex-direction:column;background:linear-gradient(180deg,#f8f9ff,#eef3fa);border-radius:26px;box-shadow:0 -6px 40px rgba(39,67,111,.35);touch-action:auto;animation:fmup .28s cubic-bezier(.2,.8,.2,1)}@keyframes fmfade{from{opacity:0}}@keyframes fmup{from{transform:translateY(60%);opacity:.4}}html.fm-lock,html.fm-lock body{overflow:hidden!important}" +
      ".fm-hd{display:flex;align-items:center;gap:10px;padding:12px 12px 4px}.fm-ib{width:36px;height:36px;flex:none;border-radius:12px;background:var(--fcard);box-shadow:var(--fsh);display:grid;place-items:center}.fm-ib svg{width:19px;height:19px}.fm-hd h1{flex:1;margin:0;text-align:center;font-size:.92rem;font-weight:800}" +
      ".fm-bd{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:6px 14px;-webkit-overflow-scrolling:touch}.fm-stu{display:flex;align-items:center;gap:11px;padding:9px 11px;border-radius:17px;background:var(--fcard);box-shadow:var(--fsh);margin-bottom:10px}.fm-stu .fm-av{width:46px;height:46px}.fm-stu b{display:block;font-size:.92rem;font-weight:800}.fm-stu span{display:block;color:var(--fmut);font-size:.74rem}.fm-stu em{display:block;font-style:normal;font-weight:700;color:var(--p1);font-size:.72rem;margin-top:3px}" +
      ".fm-scr h2{text-align:center;margin:6px 0 9px;font-size:.96rem;font-weight:800}.fm-opt{display:flex;align-items:center;gap:11px;width:100%;text-align:left;padding:11px;margin-bottom:9px;border-radius:16px;background:var(--fcard);box-shadow:var(--fsh);border:2px solid transparent}.fm-opt.on{border-color:var(--p1);box-shadow:var(--fsh),0 0 0 3px rgba(59,130,244,.12)}.fm-oi{flex:none;width:40px;height:40px;border-radius:12px;background:linear-gradient(145deg,#f3f0ff,#e3ecfb);color:var(--p1);display:grid;place-items:center;box-shadow:var(--fish)}.fm-oi svg{width:22px;height:22px}.fm-ot{flex:1}.fm-ot b{display:block;font-size:.88rem;font-weight:800}.fm-ot span{display:block;color:var(--fmut);font-size:.7rem;margin-top:1px;line-height:1.3}" +
      ".fm-rd{flex:none;width:21px;height:21px;border-radius:50%;border:2px solid #c3c8e0;display:grid;place-items:center;color:#fff}.fm-rd svg{width:13px;height:13px;stroke-width:3;opacity:0}.fm-opt.on .fm-rd{background:var(--fbtn);border-color:transparent}.fm-opt.on .fm-rd svg{opacity:1}" +
      ".fm-ft{padding:8px 12px 12px}.fm-cta{width:100%;height:42px;border-radius:14px;background:var(--fbtn);color:#fff!important;font-weight:800;font-size:.9rem;display:flex;align-items:center;justify-content:center;gap:7px;box-shadow:var(--fbtnsh)}.fm-cta svg{width:18px;height:18px}" +
      ".fm-seg{display:flex;gap:5px;padding:4px;border-radius:16px;background:var(--fcard);box-shadow:var(--fsh);margin-bottom:10px}.fm-seg button{flex:1;height:34px;border-radius:12px;background:none;font-weight:700;font-size:.78rem;color:#2a3150}.fm-seg button.on{color:#fff;background:var(--fbtn);box-shadow:var(--fbtnsh)}.fm-scr label{display:block;font-size:.66rem;font-weight:700;color:#2a3150;margin:0 0 4px 3px}" +
      ".fm-scr select.fm-f{background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='%232a3150' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\");background-repeat:no-repeat;background-position:right 10px center;padding-right:32px}.fm-g2{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:9px}.fm-mt{margin-top:9px}" +
      ".fm-info{display:flex;gap:8px;align-items:flex-start;margin-top:12px;padding:10px 11px;border-radius:15px;background:var(--fcard);box-shadow:var(--fsh);font-size:.7rem;line-height:1.4;color:#2a3150}.fm-info svg{flex:none;width:18px;height:18px;color:var(--p1)}" +
      ".fm-pk{position:relative}.fm-pk>svg{position:absolute;left:11px;top:11px;width:18px;height:18px;color:var(--fmut);z-index:1}.fm-pk input{width:100%;height:40px;border:0;border-radius:13px;padding:0 12px 0 36px;background:var(--fb);box-shadow:var(--fish);font:600 .86rem inherit;color:var(--fi);outline:0}.fm-dd{position:absolute;left:0;right:0;top:46px;max-height:230px;overflow:auto;overscroll-behavior:contain;background:linear-gradient(145deg,#fff,#f3f4fc);border-radius:16px;box-shadow:0 14px 30px rgba(90,100,160,.35),0 0 0 1px rgba(150,160,205,.25);padding:6px;z-index:40;display:none}.fm-dd.on{display:block}" +
      ".fm-it{display:flex;align-items:center;gap:10px;padding:7px 8px;border-radius:12px;cursor:pointer}.fm-it:active{background:#eef3fb}.fm-it .fm-av{width:34px;height:34px;box-shadow:none;font-size:.85rem}.fm-it b{display:block;font-size:.8rem;font-weight:800}.fm-it span{display:block;color:var(--fmut);font-size:.68rem}.fm-tg{margin-left:auto;font-size:.62rem;font-weight:800;padding:2px 8px;border-radius:9px;white-space:nowrap}.fm-tg.paid{background:#cdf3d8;color:#128a3e}.fm-tg.pend{background:#fcd6d8;color:#d6303a}.fm-tg.part{background:#fdf0c6;color:#946200}.fm-tg.none{background:#e4eaf5;color:#69708f}.fm-no{padding:14px;text-align:center;color:var(--fmut);font-size:.78rem}.fm-hint{font-size:.72rem;color:var(--fmut);text-align:center;margin:10px 0 2px;line-height:1.4}.fm-cta[disabled]{opacity:.45;box-shadow:none}.fm-sb .fm-pk input{height:40px;padding:0 12px 0 36px}";
    document.head.appendChild(s);
  })();
  function fmHue(n) { var h = 0, t = String(n || "?"); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 90; return 205 + h; }
  function fmAv(s) {
    var u = s.photoDataUrl || s.photo || s.photoURL || s.photoUrl || s.avatar || s.profilePic;
    if (u && /^(https?:|data:image)/.test(u)) return '<div class="fm-av"><img src="' + e(u) + '" alt=""></div>';
    var h = fmHue(s.name || s.mobile), pp = String(s.name || "?").trim().split(/\s+/), ch = ((pp[0] || "?").charAt(0) + (pp[1] ? pp[1].charAt(0) : "")).toUpperCase() || "?";
    return '<div class="fm-av" style="background:linear-gradient(135deg,hsl(' + h + ',72%,66%),hsl(' + (h + 28) + ',70%,58%))">' + e(ch) + "</div>";
  }
  function fmDue(f) {
    if (!f) return "--";
    if (isMonthly(f)) {
      var ms = monthsOf(f), k = ms.filter(function (x) { return paidFor(f, x) < (+f.perMonth || 0); })[0];
      if (!k) { var a = ms[ms.length - 1].split("-"), y = +a[0], mm = +a[1] + 1; if (mm > 12) { mm = 1; y++; } k = y + "-" + p2(mm); }
      return (+f.payDay || 1) + " " + MN[+k.split("-")[1] - 1];
    }
    if (f.dueDate) { var d = String(f.dueDate).split("-"); return (+d[2]) + " " + MN[+d[1] - 1]; }
    return "--";
  }
  function fmPill(f) { var s = feeState(f); return s === "paid" ? '<span class="fm-pill paid">Paid</span>' : s === "partial" ? '<span class="fm-pill part">Partial</span>' : s === "due" ? '<span class="fm-pill pend">Pending</span>' : '<span class="fm-pill none">Not set</span>'; }
  function fmBatch(c, s, f) { var id = (f && f.batchId) || (s.batchIds || [])[0]; var b = (c.A.batches || []).filter(function (x) { return x.id === id; })[0]; return b ? ((b.classLabel ? b.classLabel + " (" : "") + b.name + (b.classLabel ? ")" : "")) : "—"; }

  function fmTag(f) { var s = feeState(f); return '<span class="fm-tg ' + (s === "paid" ? "paid" : s === "partial" ? "part" : s === "due" ? "pend" : "none") + '">' + (s === "paid" ? "Paid" : s === "partial" ? "Partial" : s === "due" ? "Pending" : "Not set") + "</span>"; }
  function fmItems(L) { return L.length ? L.slice(0, 40).map(function (r, k) { return '<div class="fm-it" data-k="' + k + '">' + fmAv(r.s) + "<div><b>" + e(r.s.name || ph(r.s.mobile)) + "</b><span>" + e(ph(r.s.mobile)) + "</span></div>" + fmTag(r.f) + "</div>"; }).join("") : '<div class="fm-no">Koi student nahi mila</div>'; }
  function fmFilter(pool, q) { q = (q || "").trim().toLowerCase(); return pool.filter(function (r) { return !q || String(r.s.name || "").toLowerCase().indexOf(q) > -1 || String(r.s.mobile).indexOf(q) > -1; }); }

  EXT.adminViews.fees = { icon: "₹", label: "Fees", render: function (m, c) {
    m.innerHTML = '<div class="bm-empty">Loading…</div>';
    var again = function () { X.fees = null; EXT.adminViews.fees.render(m, c); };
    Promise.all([students(c), loadFees(c)]).then(function (r) { draw(r[0], r[1]); }).catch(function (x) { fail(m, x); });
    function draw(stu, fm) {
      var seen = {}, rows = [], pool = [];
      stu.forEach(function (s) { seen[s.mobile] = 1; if (!inBatch(s, FMS.b)) return; var f = fm[s.mobile] || null; pool.push({ s: s, f: f }); if (f) rows.push({ s: s, f: f }); });
      Object.keys(fm).forEach(function (k) { if (!seen[k] && (FMS.b === "all" || fm[k].batchId === FMS.b)) rows.push({ s: { mobile: k, name: fm[k].name }, f: fm[k] }); });
      var free = pool.filter(function (r) { return !r.f; }).map(function (r) { return r.s; });
      var got = 0, due = 0, pc = 0, pn = 0;
      rows.forEach(function (r) { got += +r.f.paid || 0; var d = dueOf(r.f); if (d > 0) { due += d; pn++; } else pc++; });
      m.innerHTML = '<div class="fm">' +
        '<div class="fm-st"><div class="fm-s g"><i>' + FM_I.wallet + '</i><div><small>Total Collected</small><b>' + inr(got) + '</b></div></div>' +
        '<div class="fm-s r"><i>' + FM_I.clock + '</i><div><small>Total Pending</small><b>' + inr(due) + '</b></div></div>' +
        '<div class="fm-s b"><i>' + FM_I.users + '</i><div><small>Paid Students</small><b>' + pc + '</b></div></div>' +
        '<div class="fm-s v"><i>' + FM_I.wallet + '</i><div><small>Pending Students</small><b>' + pn + '</b></div></div></div>' +
        '<button class="fm-srch" id="fm-sbtn">' + FM_I.search + 'Search Registered Student</button>' +
        '<div class="fm-sb' + (FMS.sr ? " on" : "") + '" id="fm-sb"><div class="fm-pk" style="margin-top:8px">' + FM_I.search + '<input id="fm-q" placeholder="Naam ya mobile number likhein…" inputmode="search" autocomplete="off"><div class="fm-dd" id="fm-dd"></div></div></div>' +
        '<div class="fm-sec">' + FM_I.users + '<b id="fm-cnt"></b><button id="fm-fbtn" aria-label="Filter">' + FM_I.filter + '</button></div>' +
        '<div class="fm-fl' + (FMS.fl ? " on" : "") + '" id="fm-fl">' + [["all", "All"], ["paid", "Paid"], ["due", "Pending"]].map(function (x) { return '<button data-st="' + x[0] + '" class="' + (FMS.st === x[0] ? "on" : "") + '">' + x[1] + "</button>"; }).join("") +
        ((c.A.batches || []).length ? '<select id="fm-b" style="flex:1 0 100%">' + bopts(c, FMS.b, true) + "</select>" : "") + "</div>" +
        '<div id="fm-list"></div></div><button class="fm-fab fm" id="fm-fab" aria-label="Fee jodein">' + FM_I.plus + "</button>";
      var box = $("#fm-list", m), dd = $("#fm-dd", m), inp = $("#fm-q", m), cur = [];
      function paint() {
        var L = rows.filter(function (r) { var s = feeState(r.f); return FMS.st === "all" || (FMS.st === "paid" ? s === "paid" : (s === "due" || s === "partial")); });
        $("#fm-cnt", m).textContent = (FMS.st === "all" ? "Fee Students" : FMS.st === "paid" ? "Paid Students" : "Pending Students") + " (" + L.length + ")";
        box.innerHTML = L.length ? L.slice(0, 300).map(function (r, i) {
          var f = r.f;
          return '<div class="fm-row" data-i="' + i + '">' + fmAv(r.s) + '<div class="fm-ri"><b>' + e(r.s.name || ph(r.s.mobile)) + "</b><span>" + e(ph(r.s.mobile)) + "</span><p>Fee Plan : <em>" + (isMonthly(f) ? "Monthly" : "One Time") + "</em><i>|</i><em>Due : " + e(fmDue(f)) + "</em></p></div>" + fmPill(f) + '<span class="fm-ch">' + FM_I.next + "</span></div>";
        }).join("") : '<div class="fm-empty">' + (rows.length ? "Is filter me koi student nahi" : "Abhi kisi student ki fee set nahi hai.<br><b>+</b> dabakar student chunein aur fee jodein.") + "</div>";
        $$("[data-i]", box).forEach(function (b) { b.onclick = function () { card(c, L[+b.dataset.i], again); }; });
      }
      function ddShow() {
        cur = fmFilter(pool, inp.value); dd.innerHTML = fmItems(cur); dd.classList.add("on");
        $$("[data-k]", dd).forEach(function (b) { b.onclick = function () { var r = cur[+b.dataset.k]; dd.classList.remove("on"); if (r.f) card(c, r, again); else openFlow(c, r.s, null, again); }; });
      }
      paint();
      $("#fm-sbtn", m).onclick = function () { FMS.sr = !FMS.sr; $("#fm-sb", m).classList.toggle("on", FMS.sr); if (FMS.sr) { inp.focus(); ddShow(); } else { inp.value = ""; dd.classList.remove("on"); } };
      inp.oninput = ddShow; inp.onfocus = ddShow;
      m.onclick = function (ev) { if (!ev.target.closest(".fm-pk")) dd.classList.remove("on"); };
      $("#fm-fab", m).onclick = function () { openFlow(c, null, null, again, free); };
      $("#fm-fbtn", m).onclick = function () { FMS.fl = !FMS.fl; $("#fm-fl", m).classList.toggle("on", FMS.fl); };
      $$("[data-st]", m).forEach(function (b) { b.onclick = function () { FMS.st = b.dataset.st; $$("[data-st]", m).forEach(function (x) { x.classList.toggle("on", x === b); }); paint(); }; });
      var bs = $("#fm-b", m); if (bs) bs.onchange = function () { FMS.b = this.value; draw(stu, fm); };
    }
  } };

  /* ---- Add Fee: floating sheet. Step 1 student chunein (sirf wahi jinki fee set nahi) -> 2 payment type -> 3 configure ---- */
  function openFlow(c, s, f, done, free) {
    var edit = !!f, picker = !s, T = { t: f ? (isMonthly(f) ? "m" : "o") : "m", step: edit ? 3 : (s ? 2 : 1) };
    var old = document.getElementById("fm-scr"); if (old) old.remove();
    var ov = document.createElement("div"); ov.className = "fm-scr"; ov.id = "fm-scr"; document.body.appendChild(ov);
    document.documentElement.classList.add("fm-lock");
    function close() { ov.remove(); document.documentElement.classList.remove("fm-lock"); window.__fmBack = null; }
    window.__fmBack = function () { if (T.step === 3 && !edit) { T.step = 2; render(); return true; } if (T.step === 2 && picker) { T.step = 1; render(); return true; } close(); return false; };
    ov.onclick = function (ev) { if (ev.target === ov) close(); };
    function stuCard() { return '<div class="fm-stu">' + fmAv(s) + "<div><b>" + e(s.name || ph(s.mobile)) + "</b><span>" + e(ph(s.mobile)) + "</span><em>" + e(fmBatch(c, s, f)) + "</em></div></div>"; }
    function hd(t, back) { return '<div class="fm-hd">' + (back ? '<button class="fm-ib" id="fm-bk" aria-label="Wapas">' + FM_I.back + "</button>" : '<span style="width:36px;flex:none"></span>') + "<h1>" + t + '</h1><button class="fm-ib" id="fm-x" aria-label="Band karein"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>'; }
    function wrap(h, b, ft) { ov.innerHTML = '<div class="fm-sh">' + h + '<div class="fm-bd">' + b + '</div><div class="fm-ft">' + ft + "</div></div>"; $("#fm-x", ov).onclick = close; var bk = $("#fm-bk", ov); if (bk) bk.onclick = function () { window.__fmBack && window.__fmBack(); }; }
    function monthOpts(sel) { var out = "", d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 6); for (var i = 0; i < 20; i++) { var k = ym(d); out += '<option value="' + k + '"' + (k === sel ? " selected" : "") + ">" + MN[d.getMonth()] + " " + d.getFullYear() + "</option>"; d.setMonth(d.getMonth() + 1); } return out; }
    function render() {
      if (T.step === 1) {
        var P = (free || []).map(function (x) { return { s: x, f: null }; }), cur = [];
        wrap(hd("Add Fee", false), '<div style="min-height:250px"><label>Student chunein</label><div class="fm-pk">' + FM_I.search + '<input id="fm-pq" placeholder="Naam ya mobile se dhundhein…" autocomplete="off"><div class="fm-dd" id="fm-pdd"></div></div><div id="fm-ch" style="margin-top:12px">' + (s ? stuCard() : '<div class="fm-hint">' + (P.length ? "Sirf wahi students dikhenge jinki fee abhi set nahi hai (" + P.length + ").<br>Fee apne aap kisi ki set nahi hoti — aap khud judte hain." : "Sabhi students ki fee pehle se set hai.") + "</div>") + "</div></div>",
          '<button class="fm-cta" id="fm-go"' + (s ? "" : " disabled") + ">Continue " + FM_I.arrow + "</button>");
        var inp = $("#fm-pq", ov), dd = $("#fm-pdd", ov), go = $("#fm-go", ov);
        function show() { cur = fmFilter(P, inp.value); dd.innerHTML = fmItems(cur); dd.classList.add("on"); $$("[data-k]", dd).forEach(function (b) { b.onclick = function () { s = cur[+b.dataset.k].s; dd.classList.remove("on"); inp.value = s.name || s.mobile; $("#fm-ch", ov).innerHTML = stuCard(); go.disabled = false; }; }); }
        inp.oninput = show; inp.onfocus = show; if (s) inp.value = s.name || s.mobile;
        $(".fm-bd", ov).onclick = function (ev) { if (!ev.target.closest(".fm-pk")) dd.classList.remove("on"); };
        go.onclick = function () { if (s) { T.step = 2; render(); } };
      } else if (T.step === 2) {
        wrap(hd("Add Fee for Student", picker), stuCard() + "<h2>Select Payment Type</h2>" +
          '<button class="fm-opt' + (T.t === "m" ? " on" : "") + '" data-t="m"><span class="fm-oi">' + FM_I.cal + '</span><span class="fm-ot"><b>Monthly Payment</b><span>Recurring payment (e.g. ₹500 per month)</span></span><span class="fm-rd">' + FM_I.tick + "</span></button>" +
          '<button class="fm-opt' + (T.t === "o" ? " on" : "") + '" data-t="o"><span class="fm-oi">' + FM_I.layers + '</span><span class="fm-ot"><b>One Time Payment</b><span>Single payment for a fixed period</span></span><span class="fm-rd">' + FM_I.tick + "</span></button>",
          '<button class="fm-cta" id="fm-go">Continue ' + FM_I.arrow + "</button>");
        $$("[data-t]", ov).forEach(function (b) { b.onclick = function () { T.t = b.dataset.t; render(); }; });
        $("#fm-go", ov).onclick = function () { T.step = 3; render(); };
      } else {
        var mo = T.t === "m", bs = (c.A.batches || []), bsel = (f && f.batchId) || (s.batchIds || [])[0] || "";
        var dur = [1, 2, 3, 4, 6, 9, 12, 18, 24, 36], cur2 = f && +f.months; if (cur2 && dur.indexOf(cur2) < 0) dur.push(cur2);
        dur.sort(function (a, b) { return a - b; });
        var dsel = cur2 || 12, pd = (f && +f.payDay) || 5, pdo = ""; for (var i = 1; i <= 28; i++) pdo += '<option value="' + i + '"' + (i === pd ? " selected" : "") + ">" + i + (i % 10 === 1 && i !== 11 ? "st" : i % 10 === 2 && i !== 12 ? "nd" : i % 10 === 3 && i !== 13 ? "rd" : "th") + "</option>";
        wrap(hd(edit ? "Edit Fee Plan" : "Configure Fee Plan", !edit), stuCard() +
          (edit ? "" : '<div class="fm-seg"><button data-t="m" class="' + (mo ? "on" : "") + '">Monthly Payment</button><button data-t="o" class="' + (!mo ? "on" : "") + '">One Time Payment</button></div>') +
          '<label>Fee Title (e.g. Tuition Fee)</label><input class="fm-f" id="fm-title" value="' + e((f && f.title) || (mo ? "Tuition Fee" : "Admission Fee")) + '">' +
          (mo ? '<div class="fm-g2"><div><label>Amount Per Month (₹)</label><input class="fm-f" id="fm-amt" type="number" inputmode="numeric" value="' + e((f && f.perMonth) || "") + '" placeholder="500"></div><div><label>Start Month</label><select class="fm-f" id="fm-sm">' + monthOpts((f && f.startMonth) || ym(new Date())) + "</select></div></div>" +
            '<div class="fm-g2"><div><label>Payment Day</label><select class="fm-f" id="fm-pd">' + pdo + '</select></div><div><label>Total Duration</label><select class="fm-f" id="fm-du">' + dur.map(function (x) { return '<option value="' + x + '"' + (x === dsel ? " selected" : "") + ">" + x + " Month" + (x > 1 ? "s" : "") + "</option>"; }).join("") + "</select></div></div>"
            : '<div class="fm-g2"><div><label>Total Amount (₹)</label><input class="fm-f" id="fm-amt" type="number" inputmode="numeric" value="' + e((f && f.total) || "") + '" placeholder="3000"></div><div><label>Due Date</label><input class="fm-f" id="fm-dt" type="date" value="' + e((f && f.dueDate) || "") + '"></div></div>') +
          (bs.length ? '<div class="fm-mt"><label>Batch</label><select class="fm-f" id="fm-bt">' + bs.map(function (b) { return '<option value="' + e(b.id) + '"' + (b.id === bsel ? " selected" : "") + ">" + e(b.name) + "</option>"; }).join("") + "</select></div>" : "") +
          '<div class="fm-info">' + FM_I.info + '<span id="fm-sum"></span></div>', '<button class="fm-cta" id="fm-save">Save Fee Plan</button>');
        $$("[data-t]", ov).forEach(function (b) { b.onclick = function () { T.t = b.dataset.t; render(); }; });
        var sum = function () {
          var a = +($("#fm-amt", ov).value) || 0, el = $("#fm-sum", ov);
          if (mo) { var n = +$("#fm-du", ov).value || 1, sm = $("#fm-sm", ov); el.textContent = "This will create a monthly fee of " + inr(a) + " for " + n + " months starting from " + sm.options[sm.selectedIndex].text + " (Total: " + inr(a * n) + ")."; }
          else { var dv = $("#fm-dt", ov).value, ds = dv ? dv.split("-")[2] + " " + MN[+dv.split("-")[1] - 1] + " " + dv.split("-")[0] : "—"; el.textContent = "This will create a one-time fee of " + inr(a) + " due on " + ds + "."; }
        };
        $$("#fm-amt,#fm-sm,#fm-du,#fm-dt", ov).forEach(function (x) { x.oninput = sum; x.onchange = sum; }); sum();
        $("#fm-save", ov).onclick = function () {
          var a = +($("#fm-amt", ov).value); if (!(a > 0)) { c.toast("Sahi amount likhein"); return; }
          var btn = this; btn.disabled = true;
          var data = { mobile: s.mobile, name: s.name || "", batchId: ($("#fm-bt", ov) || {}).value || (f && f.batchId) || "", mode: mo ? "monthly" : "once", title: ($("#fm-title", ov).value || "").trim(), updatedAt: c.FV().serverTimestamp() };
          if (mo) { data.perMonth = a; data.startMonth = $("#fm-sm", ov).value; data.payDay = +$("#fm-pd", ov).value; data.months = +$("#fm-du", ov).value; }
          else { data.total = a; data.dueDate = $("#fm-dt", ov).value || ""; }
          if (!f) { data.paid = 0; data.payments = []; data.createdAt = c.FV().serverTimestamp(); }
          col(c, "fees").doc(s.mobile).set(data, { merge: true }).then(function () { c.audit("fees.set", s.mobile); c.toast("Fee plan save ho gaya ✓"); close(); done(); })
            .catch(function (x) { btn.disabled = false; c.toast("Nahi hua: " + (x.code || x.message)); });
        };
      }
    }
    render();
  }

  /* student ka card: monthly me mahine-wise, one-time me kisht-wise */
  function card(c, r, done) {
    var f = r.f, mo = monthly(f), h = '<div style="display:flex;align-items:center;gap:8px"><h3 style="flex:1;margin:0">' + e(r.s.name || ph(r.s.mobile)) + '</h3><button class="bm-btn sec sm" data-c>✕</button></div><small style="color:#64748b">' + e(ph(r.s.mobile)) + " · " + (mo ? "Monthly " + inr(f.perMonth) + "/mahina" : "One-time " + inr(f.total)) + "</small>" +
      '<div class="im-sum" style="margin-top:10px"><div><small>Kul</small><b>' + inr(totalOf(f)) + '</b></div><div class="g"><small>Jama</small><b>' + inr(f.paid || 0) + '</b></div><div class="r"><small>Baaki</small><b>' + inr(dueOf(f)) + "</b></div></div>";
    function monthly(x) { return isMonthly(x); }
    if (mo) {
      h += '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:6px 0">' + monthsOf(f).map(function (k) {
        var p = paidFor(f, k), ok = p >= f.perMonth, part = p > 0 && !ok;
        return '<button class="bm-btn sm" data-mo="' + k + '" style="background:' + (ok ? "#dcfce7;color:#166534" : part ? "#fff7e0;color:#8a5a00" : "#fee2e2;color:#991b1b") + '">' + monthLbl(k) + "<br>" + (ok ? "✓ " + inr(p) : part ? inr(p) + "/" + inr(f.perMonth) : "Baaki") + "</button>";
      }).join("") + "</div>";
    } else if ((f.payments || []).length) {
      h += "<b style=\"font-size:.8rem\">Payments (kisht)</b>" + f.payments.map(function (p, i) { return '<div class="bm-row"><div class="g"><b>' + inr(p.a) + "</b><small>Kisht " + (i + 1) + " · " + e(p.d) + " · " + e(p.m) + (p.n ? " · " + e(p.n) : "") + "</small></div></div>"; }).join("");
    }
    h += '<div class="acts" style="margin-top:10px"><button class="bm-btn" data-pay>+ Payment</button><button class="bm-btn sec" data-set>Fees badlo</button>' + ((f.payments || []).length ? '<button class="bm-btn sec" data-his>History</button>' : "") + (dueOf(f) > 0 ? '<button class="bm-btn sec" data-rem>WhatsApp</button>' : "") + '<button class="bm-btn red" data-rm>🗑️ Fee hatayein</button></div>';
    var md = sheet(h), close = function () { md.remove(); };
    $("[data-c]", md).onclick = close;
    $("[data-pay]", md).onclick = function () { close(); addPay(c, r, done); };
    $("[data-set]", md).onclick = function () { close(); openFlow(c, r.s, f, done); };
    $("[data-rm]", md).onclick = function () {
      if (!c.sure((r.s.name || ph(r.s.mobile)) + " ki fee (payment history ke saath) list se hata dein?\n\nBaad me + se fresh fee jod sakte hain.")) return;
      col(c, "fees").doc(r.s.mobile).delete().then(function () { c.audit("fees.del", r.s.mobile); close(); c.toast("Fee hata di gayi"); done(); }).catch(function (x) { c.toast("Nahi hua: " + (x.code || x.message)); });
    };
    var hb = $("[data-his]", md); if (hb) hb.onclick = function () { close(); history(c, r, done); };
    var rb = $("[data-rem]", md); if (rb) rb.onclick = function () { var n = parentOf(r.s) || r.s.mobile; if (!wa(n, feeMsg(r.s, f))) c.toast("Number nahi mila"); };
    $$("[data-mo]", md).forEach(function (b) { b.onclick = function () { close(); addPay(c, r, done, b.dataset.mo); }; });
  }
  function addPay(c, r, done, mo0) {
    var f = r.f, monthly = isMonthly(f), flds = [];
    if (monthly) flds.push({ k: "mo", l: "Kis mahine ki fees", t: "select", o: monthsOf(f).map(function (k) { return [k, monthLbl(k) + " (baaki " + inr(Math.max(0, f.perMonth - paidFor(f, k))) + ")"]; }) });
    flds.push({ k: "a", l: "Amount (₹) — poora ya kuch hissa (split)", t: "number", r: 1, h: "Baaki: " + inr(dueOf(f)) },
      { k: "d", l: "Tareekh", t: "date" }, { k: "m", l: "Kaise mila", t: "select", o: ["Cash", "UPI", "Bank", "Cheque"] }, { k: "n", l: "Note (optional)" });
    var init = { d: today() }; if (monthly) { var pm = mo0 || monthsOf(f).filter(function (k) { return paidFor(f, k) < f.perMonth; })[0] || monthsOf(f)[0]; init.mo = pm; init.a = Math.max(0, f.perMonth - paidFor(f, pm)) || ""; }
    c.form("Payment likho — " + (r.s.name || ""), flds, init, function (v) {
      var a = +v.a; if (!(a > 0)) { c.toast("Sahi amount likhein"); return false; }
      var p = { a: a, d: v.d || today(), m: v.m, n: v.n || "" }; if (monthly) p.mo = v.mo;
      return col(c, "fees").doc(r.s.mobile).update({ paid: c.FV().increment(a), payments: c.FV().arrayUnion(p), updatedAt: c.FV().serverTimestamp() })
        .then(function () { c.audit("fees.pay", r.s.mobile + ":" + a); c.toast("Payment likh li"); done(); });
    });
  }
  function history(c, r, done) {
    var list = (r.f.payments || []);
    var md = sheet("<h3>Payment history — " + e(r.s.name || "") + "</h3>" + list.map(function (p, i) { return '<div class="bm-row"><div class="g"><b>' + inr(p.a) + "</b><small>" + e(p.d) + " · " + e(p.m) + (p.mo ? " · " + monthLbl(p.mo) : "") + (p.n ? " · " + e(p.n) : "") + '</small></div><button class="bm-btn red sm" data-del="' + i + '">Hatao</button></div>'; }).join("") + '<div class="acts"><button class="bm-btn sec" data-c>Band</button></div>');
    $("[data-c]", md).onclick = function () { md.remove(); };
    $$("[data-del]", md).forEach(function (b) { b.onclick = function () {
      if (!c.sure("Ye payment entry hata dein?")) return;
      var rest = list.filter(function (x, i) { return i !== +b.dataset.del; }), sum = rest.reduce(function (s, x) { return s + (+x.a || 0); }, 0);
      col(c, "fees").doc(r.s.mobile).update({ payments: rest, paid: sum, updatedAt: c.FV().serverTimestamp() }).then(function () { c.audit("fees.undo", r.s.mobile); md.remove(); c.toast("Hata diya"); done(); }).catch(function (x) { c.toast("Nahi hua: " + (x.code || x.message)); });
    }; });
  }

  /* =============================================================
     ENQUIRIES (leads)
     ============================================================= */
  function loadLeads(c, force) {
    if (X.leads && !force) return Promise.resolve(X.leads);
    return c.authReady().then(function () { return col(c, "leads").limit(400).get(); }).then(function (q) {
      X.leads = q.docs.map(function (d) { var o = Object.assign({ id: d.id }, d.data()); o.ts = c.ms(o.createdAt); return o; }).sort(function (a, b) { return b.ts - a.ts; }); return X.leads;
    });
  }
  EXT.adminViews.leads = { icon: "📞", label: "Enquiries", render: function (m, c) {
    var F = X.f.leads = X.f.leads || { st: "all", q: "" };
    m.innerHTML = '<div class="bm-empty">Loading…</div>';
    loadLeads(c).then(draw).catch(function (x) { fail(m, x); });
    function draw(ls) {
      var cnt = {}; ls.forEach(function (l) { cnt[l.stage || "new"] = (cnt[l.stage || "new"] || 0) + 1; });
      var rows = ls.filter(function (l) { return (F.st === "all" || (l.stage || "new") === F.st) && (!F.q || (l.name + l.mobile).toLowerCase().indexOf(F.q.toLowerCase()) > -1); }).slice(0, 150);
      m.innerHTML = '<div class="bm-tools"><input id="im-lq" placeholder="Naam ya mobile…" value="' + e(F.q) + '"><button class="bm-btn sm" id="im-ladd">+ Naya enquiry</button></div>' +
        '<div class="im-chips"><button data-st="all" class="' + (F.st === "all" ? "on" : "") + '">Sab (' + ls.length + ")</button>" + STAGES.map(function (s) { return '<button data-st="' + s[0] + '" class="' + (F.st === s[0] ? "on" : "") + '">' + s[1] + " (" + (cnt[s[0]] || 0) + ")</button>"; }).join("") + "</div>" +
        '<div class="bm-card">' + (rows.length ? rows.map(function (l, i) {
          return '<div class="bm-row"><div class="g"><b>' + e(l.name) + '</b><small>' + e([l.cls, ph(l.mobile), l.src].filter(Boolean).join(" · ")) + (l.note ? "<br>" + e(l.note) : "") + "</small>" +
            '<div class="im-row2"><select data-sg="' + i + '">' + STAGES.map(function (s) { return '<option value="' + s[0] + '"' + ((l.stage || "new") === s[0] ? " selected" : "") + ">" + s[1] + "</option>"; }).join("") + '</select><a class="bm-btn sec sm" href="tel:' + e(l.mobile) + '">Call</a><button class="bm-btn sec sm" data-wa="' + i + '">WhatsApp</button><button class="bm-btn red sm" data-dl="' + i + '">✕</button></div></div><span class="bm-badge ' + STAGE_CLS[l.stage || "new"] + '">' + e((STAGES.filter(function (s) { return s[0] === (l.stage || "new"); })[0] || [0, "Naya"])[1]) + "</span></div>";
        }).join("") : '<div class="bm-empty">Koi enquiry nahi. "+ Naya enquiry" se jodein.</div>') + "</div>";
      $("#im-lq", m).oninput = function () { F.q = this.value; var p = this.selectionStart; draw(ls); var n = $("#im-lq", m); n.focus(); n.setSelectionRange(p, p); };
      $$("[data-st]", m).forEach(function (b) { b.onclick = function () { F.st = b.dataset.st; draw(ls); }; });
      $("#im-ladd", m).onclick = function () { leadForm(c, function () { X.leads = null; EXT.adminViews.leads.render(m, c); }); };
      $$("[data-sg]", m).forEach(function (s) { s.onchange = function () { var l = rows[+s.dataset.sg]; col(c, "leads").doc(l.id).update({ stage: s.value, updatedAt: c.FV().serverTimestamp() }).then(function () { l.stage = s.value; c.toast("Status badal diya"); draw(ls); }).catch(function (x) { c.toast("Nahi hua: " + (x.code || x.message)); }); }; });
      $$("[data-wa]", m).forEach(function (b) { b.onclick = function () { var l = rows[+b.dataset.wa]; wa(l.mobile, "Namaste " + l.name + ", " + inst() + " me aapke enquiry ke liye dhanyavaad. Demo class ya admission ke liye hum yahan hain."); }; });
      $$("[data-dl]", m).forEach(function (b) { b.onclick = function () { var l = rows[+b.dataset.dl]; if (!c.sure(l.name + " ka enquiry delete karein?")) return; col(c, "leads").doc(l.id).delete().then(function () { X.leads = X.leads.filter(function (x) { return x.id !== l.id; }); c.toast("Delete ho gaya"); draw(X.leads); }); }; });
    }
  } };
  function leadForm(c, done) {
    c.form("Naya enquiry", [
      { k: "name", l: "Naam", r: 1 }, { k: "mobile", l: "Mobile", t: "tel", r: 1 },
      { k: "cls", l: "Class", t: "select", o: ["Class 6", "Class 7", "Class 8", "Class 9", "Class 10", "Class 11", "Class 12", "Other"] },
      { k: "src", l: "Kahan se aaya", t: "select", o: ["Walk-in", "Phone", "Website", "Reference", "Social media"] }, { k: "note", l: "Note (optional)" }
    ], { cls: "Class 10" }, function (v) {
      if (digits(v.mobile).length < 10) { c.toast("Sahi mobile number likhein"); return false; }
      return col(c, "leads").add({ name: v.name, mobile: v.mobile, cls: v.cls, src: v.src, note: v.note, stage: "new", createdAt: c.FV().serverTimestamp(), by: c.adminEmail() }).then(function () { c.toast("Enquiry jud gaya"); done(); });
    });
  }

  /* =============================================================
     TIMETABLE
     ============================================================= */
  function loadTT(c, b) {
    if (X.tt[b]) return Promise.resolve(X.tt[b]);
    return c.authReady().then(function () { return col(c, "timetable").doc(b).get(); }).then(function (d) { X.tt[b] = d.exists ? (d.data().slots || []) : []; return X.tt[b]; });
  }
  function saveTT(c, b, slots) { return col(c, "timetable").doc(b).set({ slots: slots, updatedAt: c.FV().serverTimestamp() }).then(function () { X.tt[b] = slots; }); }
  function byTime(a, b) { return (a.day - b.day) || String(a.start).localeCompare(String(b.start)); }
  function t12(t) { var p = String(t || "").split(":"), h = +p[0]; if (isNaN(h)) return t || ""; return (h % 12 || 12) + ":" + (p[1] || "00") + (h >= 12 ? " PM" : " AM"); }
  EXT.adminViews.timetable = { icon: "🕓", label: "Timetable", render: function (m, c) {
    var F = X.f.tt = X.f.tt || { b: "" }; F.v = F.v || "batch"; if (!F.b || !(c.A.batches || []).some(function (b) { return b.id === F.b; })) F.b = (c.A.batches[0] || {}).id || "";
    if (!F.b) { m.innerHTML = '<div class="bm-empty">Pehle ek batch banayein.</div>'; return; }
    m.innerHTML = '<div class="bm-empty">Loading…</div>';
    if (F.v === "teacher") { drawTeachers(m, c, F); return; }
    loadTT(c, F.b).then(draw).catch(function (x) { fail(m, x); });
    function draw(slots) {
      var td = new Date().getDay() || 7, sl = slots.slice().sort(byTime);
      m.innerHTML = '<div class="bm-tools"><select id="im-tb">' + bopts(c, F.b) + '</select><button class="bm-btn sm" id="im-tadd">+ Class jodein</button><button class="bm-btn sec sm" id="im-tteach"> Teacher-wise</button><button class="bm-btn sec sm" id="im-tprint"> Print</button></div>' +
        (sl.length ? [1, 2, 3, 4, 5, 6, 7].map(function (d) {
          var day = sl.filter(function (s) { return s.day === d; }); if (!day.length) return "";
          return '<div class="im-day' + (d === td ? " now" : "") + '"><h4>' + DAYS[d] + (d === td ? " (aaj)" : "") + '</h4><div class="bm-card">' + day.map(function (s) {
            return '<div class="bm-row"><div class="g"><b>' + e(s.subject) + "</b><small>" + t12(s.start) + " – " + t12(s.end) + (s.teacher ? " · " + e(s.teacher) : "") + modeTxt(s) + '</small></div><button class="bm-btn sec sm" data-ed="' + s.id + '">Badlo</button><button class="bm-btn red sm" data-dl="' + s.id + '">✕</button></div>'; }).join("") + "</div></div>";
        }).join("") : '<div class="bm-empty">Is batch ka timetable abhi khali hai.</div>');
      $("#im-tb", m).onchange = function () { F.b = this.value; EXT.adminViews.timetable.render(m, c); };
      $("#im-tteach", m).onclick = function () { F.v = "teacher"; EXT.adminViews.timetable.render(m, c); };
      $("#im-tadd", m).onclick = function () { slotForm(c, F.b, null, slots, function () { draw(X.tt[F.b]); }); };
      $("#im-tprint", m).onclick = function () { printOverlay(ttHtml(c, F.b, sl)); };
      $$("[data-ed]", m).forEach(function (b) { b.onclick = function () { slotForm(c, F.b, slots.filter(function (s) { return s.id === b.dataset.ed; })[0], slots, function () { draw(X.tt[F.b]); }); }; });
      $$("[data-dl]", m).forEach(function (b) { b.onclick = function () { if (!c.sure("Ye class hata dein?")) return; saveTT(c, F.b, slots.filter(function (s) { return s.id !== b.dataset.dl; })).then(function () { draw(X.tt[F.b]); }); }; });
    }
  } };
  /* v404: har class ka tarika — Offline (classroom, room) ya Online (link). Offline institutes ke liye fixed weekly timing + 7-din ek saath. */
  function modeTxt(s) {
    var lk = s.link && /^https:\/\//.test(s.link) ? ' · <a href="' + e(s.link) + '" target="_blank" rel="noopener">Link</a>' : "";
    if (s.mode === "online") return " · Online" + lk;
    if (s.mode === "both") return " · " + (s.room ? e(s.room) : "Offline") + " + Online" + lk;
    return " · " + (s.room ? e(s.room) : "Offline");
  }
  function allTT(c) {
    return Promise.all((c.A.batches || []).map(function (b) { return loadTT(c, b.id).then(function (s) { return { b: b.id, s: s }; }).catch(function () { return { b: b.id, s: [] }; }); }));
  }
  EXT.sched = { load: loadTT, save: saveTT, slotForm: function (c, b, cur, slots, done) { return slotForm(c, b, cur, slots, done); }, t12: t12, modeTxt: modeTxt, DAYS: DAYS };
  function overlap(a, z) { return a.day === z.day && String(a.start) < String(z.end) && String(z.start) < String(a.end); }
  function findClash(c, all, b, news, editIds) {   /* ek hi teacher / ek hi room do jagah ek samay par na ho */
    for (var i = 0; i < news.length; i++) { var n = news[i];
      for (var j = 0; j < all.length; j++) { var ss = all[j].s || [];
        for (var k = 0; k < ss.length; k++) { var s = ss[k]; if (editIds.indexOf(s.id) > -1 || !overlap(n, s)) continue;
          if (n.teacher && s.teacher && String(n.teacher).trim().toLowerCase() === String(s.teacher).trim().toLowerCase())
            return " " + n.teacher + " ki " + DAYS[n.day] + " ko " + t12(s.start) + "–" + t12(s.end) + " par '" + bname(c, all[j].b) + "' me bhi class hai.";
          if (n.mode !== "online" && s.mode !== "online" && n.room && s.room && String(n.room).trim().toLowerCase() === String(s.room).trim().toLowerCase())
            return " Room '" + n.room + "' " + DAYS[n.day] + " ko " + t12(s.start) + "–" + t12(s.end) + " par '" + bname(c, all[j].b) + "' ke liye bhara hai.";
        } } }
    return "";
  }
  function slotForm(c, b, cur, slots, done) {
    var bt = (c.A.batches || []).filter(function (x) { return x.id === b; })[0] || {}, subj = Array.isArray(bt.subjects) ? bt.subjects : [];
    var dayOpts = [1, 2, 3, 4, 5, 6, 7].map(function (d) { return [d, DAYS[d]]; });
    if (!cur) dayOpts = dayOpts.concat([["all7", " Roz — poore 7 din (Somvar–Ravivar)"], ["mon_sat", " Somvar–Shanivar (6 din)"]]);
    c.form(cur ? "Class badlo" : "Class jodein", [
      { k: "mode", l: "Class ka tarika", t: "select", o: [["offline", "Offline (Classroom)"], ["both", "Offline + Online (YouTube link)"], ["online", "Sirf Online"]] },
      { k: "day", l: "Din", t: "select", o: dayOpts, h: cur ? "" : "'Roz' chunne par ek hi timing poore hafte ke liye lag jaati hai." },
      { k: "start", l: "Shuru", t: "time", r: 1 }, { k: "end", l: "Khatam", t: "time", r: 1 },
      subj.length ? { k: "subject", l: "Subject", t: "select", o: subj } : { k: "subject", l: "Subject", r: 1 }, { k: "teacher", l: "Teacher (optional)" },
      { k: "room", l: "Room / Jagah (offline ke liye)", p: "Room 2 / Hall A" }, { k: "link", l: "YouTube / Online link (online ya Offline + Online ke liye)", p: "https://..." }
    ], cur ? Object.assign({ mode: "offline" }, cur) : { day: (new Date().getDay() || 7), mode: "offline" }, function (v) {
      if (v.end <= v.start) { c.toast("Khatam ka samay shuru se baad ka ho"); return false; }
      if (v.link && !/^https:\/\//.test(v.link)) { c.toast("Link https:// se shuru hona chahiye"); return false; }
      var days = cur ? [+v.day] : v.day === "all7" ? [1, 2, 3, 4, 5, 6, 7] : v.day === "mon_sat" ? [1, 2, 3, 4, 5, 6] : [+v.day], stamp = Date.now().toString(36);
      var news = days.map(function (d, ix) { return { id: cur ? cur.id : "s" + stamp + (days.length > 1 ? d : ""), day: d, start: v.start, end: v.end, subject: v.subject, teacher: v.teacher, mode: v.mode === "online" || v.mode === "both" ? v.mode : "offline", room: v.mode === "online" ? "" : (v.room || ""), link: v.mode === "offline" ? "" : (v.link || "") }; });
      return allTT(c).then(function (all) {
        var msg = findClash(c, all, b, news, cur ? [cur.id] : []);
        if (msg && !c.sure(msg + "\n\nPhir bhi save karein?")) return false;
        var next = cur ? slots.map(function (s) { return s.id === cur.id ? news[0] : s; }) : slots.concat(news);
        return saveTT(c, b, next).then(function () { c.toast("Timetable save ho gaya" + (news.length > 1 ? " (" + news.length + " din)" : "")); done(); });
      });
    });
  }
  /* v404: Teacher-wise — har teacher ki hafte bhar ki fixed timing (sabhi batches milakar) */
  function drawTeachers(m, c, F) {
    allTT(c).then(function (all) {
      var by = {};
      all.forEach(function (r) { (r.s || []).forEach(function (s) { var k = (s.teacher || "").trim() || "(Teacher nahi likha)"; (by[k] = by[k] || []).push({ b: r.b, s: s }); }); });
      var names = Object.keys(by).sort(), tools = '<div class="bm-tools"><button class="bm-btn sec sm" id="im-tback">← Batch-wise</button></div>';
      m.innerHTML = tools + (names.length ? names.map(function (n) {
        var rows = by[n].sort(function (a, z) { return byTime(a.s, z.s); });
        return '<div class="bm-card"><h3> ' + e(n) + "</h3>" + rows.map(function (x) {
          return '<div class="bm-row"><div class="g"><b>' + DAYS[x.s.day] + " · " + t12(x.s.start) + " – " + t12(x.s.end) + "</b><small>" + e(x.s.subject) + " · " + e(bname(c, x.b)) + modeTxt(x.s) + "</small></div></div>"; }).join("") + "</div>";
      }).join("") : '<div class="bm-empty">Abhi kisi batch me timetable nahi hai.</div>');
      $("#im-tback", m).onclick = function () { F.v = "batch"; EXT.adminViews.timetable.render(m, c); };
    }).catch(function (x) { fail(m, x); });
  }
  function ttHtml(c, b, sl) {
    return '<div class="im-doc"><div class="hd"><h3>' + e(inst()) + "</h3><div>Timetable · " + e(bname(c, b)) + "</div></div><table><tr><th>Din</th><th>Samay</th><th>Subject</th><th>Teacher</th><th>Jagah / Mode</th></tr>" +
      sl.map(function (s) { return "<tr><td>" + DAYS[s.day] + "</td><td>" + t12(s.start) + " – " + t12(s.end) + "</td><td>" + e(s.subject) + "</td><td>" + e(s.teacher || "") + "</td><td>" + (s.mode === "online" ? "Online" : s.mode === "both" ? e((s.room || "Offline") + " + Online") : e(s.room || "Offline")) + "</td></tr>"; }).join("") + "</table></div>";
  }

  /* =============================================================
     AAJ KA SUMMARY
     ============================================================= */
  EXT.adminViews.mgmt = { icon: "📋", label: "Aaj ka Summary", render: function (m, c) {
    m.innerHTML = '<div class="bm-empty">Loading…</div>';
    var td = new Date().getDay() || 7, tdate = today(), batches = (c.A.batches || []).slice(0, 12);
    var total = batches.reduce(function (s, b) { return s + (b.enrolledCount || 0); }, 0);
    var attP = Promise.all(batches.map(function (b) { return col(c, "batches").doc(b.id).collection("attendanceRecords").where("date", "==", tdate).get().then(function (q) { return q.docs.map(function (d) { return d.data(); }); }).catch(function () { return []; }); }));
    var ttP = Promise.all(batches.map(function (b) { return loadTT(c, b.id).catch(function () { return []; }); }));
    Promise.all([loadFees(c).catch(function () { return {}; }), loadLeads(c).catch(function () { return []; }), attP, ttP]).then(function (r) {
      var fm = r[0], ls = r[1], at = [].concat.apply([], r[2]), tt = r[3];
      var due = 0, dn = 0; Object.keys(fm).forEach(function (k) { var d = dueOf(fm[k]); if (d > 0) { due += d; dn++; } });
      var pr = at.filter(function (x) { return /present|late/i.test(x.status || ""); }).length, ab = at.filter(function (x) { return /absent/i.test(x.status || ""); }).length;
      var rate = (pr + ab) ? Math.round(100 * pr / (pr + ab)) + "%" : "—", nl = ls.filter(function (l) { return (l.stage || "new") === "new"; }).length;
      var cls = []; batches.forEach(function (b, i) { (tt[i] || []).forEach(function (s) { if (s.day === td) cls.push({ b: b.name, s: s }); }); }); cls.sort(function (a, z) { return String(a.s.start).localeCompare(String(z.s.start)); });
      m.innerHTML = '<div class="im-sum"><div><small>Total students</small><b>' + total + "</b></div><div><small>Aaj ki attendance</small><b>" + rate + '</b></div><div class="r"><small>Fees baaki</small><b>' + inr(due) + "</b></div><div><small>Naye enquiries</small><b>" + nl + "</b></div></div>" +
        '<div class="bm-card"><h3>Aaj ki classes</h3>' + (cls.length ? cls.map(function (x) { return '<div class="bm-row"><div class="g"><b>' + e(x.s.subject) + "</b><small>" + e(x.b) + (x.s.teacher ? " · " + e(x.s.teacher) : "") + modeTxt(x.s) + "</small></div><small>" + t12(x.s.start) + "</small></div>"; }).join("") : '<div class="bm-empty">Aaj ke liye timetable me koi class nahi.</div>') + "</div>" +
        (dn ? '<div class="im-warn" style="margin-top:10px"> ' + dn + " students ki fees baaki hai <button class=\"bm-btn sm\" data-go=\"fees\" style=\"margin-left:auto\">Dekhein</button></div>" : "") +
        (nl ? '<div class="im-warn"> ' + nl + ' naye enquiries ka jawab baaki hai <button class="bm-btn sm" data-go="leads" style="margin-left:auto">Dekhein</button></div>' : "");
      $$("[data-go]", m).forEach(function (b) { b.onclick = function () { c.adminGo(b.dataset.go); }; });
    }).catch(function (x) { fail(m, x); });
  } };

  /* =============================================================
     DOCUMENTS: Parent report | Certificate | ID card
     ============================================================= */
  function attMonth(c, b, mob, ym) {
    return col(c, "batches").doc(b).collection("attendanceStudents").doc(mob + "_" + ym).get().then(function (d) {
      var days = d.exists ? d.data().days || {} : {}, n = { P: 0, A: 0, L: 0, W: 0 }; Object.keys(days).forEach(function (k) { var s = days[k].s; if (n[s] !== undefined) n[s]++; });
      var tot = n.P + n.L + n.A; return { P: n.P, A: n.A, L: n.L, tot: tot, rate: tot ? Math.round(100 * (n.P + n.L) / tot) : null };
    }).catch(function () { return { P: 0, A: 0, L: 0, tot: 0, rate: null }; });
  }
  function monthName(ym) { return new Date(+ym.slice(0, 4), +ym.slice(4) - 1, 1).toLocaleString("en-IN", { month: "long", year: "numeric" }); }
  function reportHtml(c, s, b, ym, att, fee, rep) {
    var marks = (rep.marks || []).filter(function (x) { return x.t; }), due = fee ? dueOf(fee) : null;
    var last = marks.length ? marks[marks.length - 1] : null, first = marks[0];
    var auto = rep.remark || (att.rate != null && att.rate < 75 ? "Attendance badhane ki zaroorat hai." : last && first && marks.length > 1 && (last.s / last.x) > (first.s / first.x) ? "Pichhle test se behtar pradarshan. Isi tarah mehnat jaari rakhein." : "Niyamit padhai aur practice jaari rakhein.");
    return '<div class="im-doc"><div class="hd"><div><h3>' + e(inst()) + "</h3><small>Monthly Progress Report · " + monthName(ym) + '</small></div><div style="text-align:right"><b>' + e(s.name || "") + "</b><br><small>" + e(bname(c, b)) + " · " + e(ph(s.mobile)) + "</small></div></div>" +
      '<div class="im-kv"><div><small>Attendance</small><b>' + (att.rate == null ? "—" : att.rate + "%") + "</b></div><div><small>Present / Absent</small><b>" + att.P + " / " + att.A + "</b></div><div><small>Fees baaki</small><b>" + (due == null ? "—" : inr(Math.max(0, due))) + "</b></div></div>" +
      (marks.length ? "<table><tr><th>Test</th><th>Marks</th><th>%</th></tr>" + marks.map(function (x) { return "<tr><td>" + e(x.t) + "</td><td>" + e(x.s) + " / " + e(x.x) + "</td><td>" + (x.x ? Math.round(100 * x.s / x.x) : 0) + "%</td></tr>"; }).join("") + "</table>" : "") +
      "<p><b>Teacher ki tippani:</b> " + e(auto) + '</p><div style="display:flex;justify-content:space-between;margin-top:26px;font-size:.78rem"><span>Parent signature</span><span>Director</span></div></div>';
  }
  function pickerHtml(c, D, stu, withMonth) {
    var list = stu.filter(function (s) { return inBatch(s, D.b); });
    return '<div class="im-pick"><select id="im-db">' + bopts(c, D.b) + '</select><select id="im-ds">' + list.map(function (s) { return '<option value="' + e(s.mobile) + '"' + (D.mob === s.mobile ? " selected" : "") + ">" + e(s.name || ph(s.mobile)) + "</option>"; }).join("") + "</select>" + (withMonth ? '<input type="month" id="im-dm" value="' + D.ym.slice(0, 4) + "-" + D.ym.slice(4) + '">' : "") + "</div>";
  }
  EXT.adminViews.docs = { icon: "🗂️", label: "Documents", render: function (m, c) {
    var D = X.d; if (!D.b || !(c.A.batches || []).some(function (b) { return b.id === D.b; })) D.b = (c.A.batches[0] || {}).id || "";
    if (!D.ym) { var n = new Date(); D.ym = n.getFullYear() + p2(n.getMonth() + 1); }
    if (!D.b) { m.innerHTML = '<div class="bm-empty">Pehle ek batch banayein.</div>'; return; }
    m.innerHTML = '<div class="bm-empty">Loading…</div>';
    students(c).then(function (stu) {
      var list = stu.filter(function (s) { return inBatch(s, D.b); });
      if (!list.some(function (s) { return s.mobile === D.mob; })) D.mob = (list[0] || {}).mobile || "";
      var tabs = [["report", "Parent report"], ["cert", "Certificate"], ["id", "ID card"]];
      m.innerHTML = '<div class="im-chips">' + tabs.map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (D.tab === t[0] ? "on" : "") + '">' + t[1] + "</button>"; }).join("") + "</div>" + pickerHtml(c, D, stu, D.tab === "report") + '<div id="im-dbody"></div>';
      $$("[data-tab]", m).forEach(function (b) { b.onclick = function () { D.tab = b.dataset.tab; EXT.adminViews.docs.render(m, c); }; });
      $("#im-db", m).onchange = function () { D.b = this.value; D.mob = ""; EXT.adminViews.docs.render(m, c); };
      $("#im-ds", m).onchange = function () { D.mob = this.value; body(); };
      var dm = $("#im-dm", m); if (dm) dm.onchange = function () { D.ym = this.value.replace("-", ""); body(); };
      body();
      function body() {
        var s = list.filter(function (x) { return x.mobile === D.mob; })[0], el = $("#im-dbody", m);
        if (!s) { el.innerHTML = '<div class="bm-empty">Is batch me student nahi hain.</div>'; return; }
        ({ report: bReport, cert: bCert, id: bId })[D.tab](c, el, s, list);
      }
    }).catch(function (x) { fail(m, x); });
  } };

  function bReport(c, el, s, list) {
    var D = X.d; el.innerHTML = '<div class="bm-empty">Loading…</div>';
    Promise.all([attMonth(c, D.b, s.mobile, D.ym), loadFees(c).catch(function () { return {}; }), col(c, "reports").doc(s.mobile + "_" + D.ym).get().then(function (d) { return d.exists ? d.data() : {}; }).catch(function () { return {}; })]).then(function (r) {
      var att = r[0], fee = r[1][s.mobile], rep = r[2], marks = (rep.marks || []).slice(0, 6); while (marks.length < 3) marks.push({ t: "", s: "", x: 100 });
      el.innerHTML = '<div class="bm-card"><h3>Test marks aur tippani (is mahine)</h3><table class="im-marks" style="width:100%"><tr><th>Test</th><th>Mile</th><th>Total</th></tr>' + marks.map(function (x, i) { return '<tr><td><input data-mt="' + i + '" value="' + e(x.t) + '" placeholder="Test 1"></td><td><input data-ms="' + i + '" type="number" value="' + e(x.s) + '"></td><td><input data-mx="' + i + '" type="number" value="' + e(x.x) + '"></td></tr>'; }).join("") + '</table><textarea id="im-rm" rows="2" style="width:100%;box-sizing:border-box;margin-top:8px" placeholder="Teacher ki tippani (khali chhodein to apne aap likh jayegi)">' + e(rep.remark || "") + '</textarea><div class="im-row2"><button class="bm-btn" id="im-rsave">Save + Preview</button></div></div><div id="im-rprev"></div>' +
        '<div class="im-row2" style="margin:10px 0"><button class="bm-btn" id="im-rprint"> Print / PDF</button><button class="bm-btn sec" id="im-rwa">WhatsApp bhejo</button><button class="bm-btn sec" id="im-rall">Poore batch ki reports</button></div>';
      function read() { var mk = []; $$("[data-mt]", el).forEach(function (t, i) { var v = t.value.trim(); if (v) mk.push({ t: v, s: +$("[data-ms=\"" + i + "\"]", el).value || 0, x: +$("[data-mx=\"" + i + "\"]", el).value || 100 }); }); return { marks: mk, remark: $("#im-rm", el).value.trim() }; }
      function prev() { $("#im-rprev", el).innerHTML = reportHtml(c, s, D.b, D.ym, att, fee, read()); }
      prev(); el.oninput = function (ev) { if (ev.target.tagName !== "SELECT") prev(); };
      $("#im-rsave", el).onclick = function () { var d = read(); d.updatedAt = c.FV().serverTimestamp(); col(c, "reports").doc(s.mobile + "_" + D.ym).set(d).then(function () { c.toast("Save ho gaya"); prev(); }).catch(function (x) { c.toast("Nahi hua: " + (x.code || x.message)); }); };
      $("#im-rprint", el).onclick = function () { printOverlay(reportHtml(c, s, D.b, D.ym, att, fee, read())); };
      $("#im-rwa", el).onclick = function () {
        var n = parentOf(s) || prompt("Parent ka mobile number likhein:", ""), d = read(), last = d.marks[d.marks.length - 1];
        if (!n) return; if (!wa(n, "Namaste, " + (s.name || "student") + " ki " + monthName(D.ym) + " ki report — " + inst() + "\nAttendance: " + (att.rate == null ? "—" : att.rate + "%") + " (Present " + att.P + ", Absent " + att.A + ")" + (last ? "\nLast test: " + last.t + " — " + last.s + "/" + last.x : "") + (fee ? "\nFees baaki: " + inr(Math.max(0, (fee.total || 0) - (fee.paid || 0))) : "") + (d.remark ? "\n" + d.remark : ""))) c.toast("Number sahi nahi hai");
      };
      $("#im-rall", el).onclick = function () {
        if (!c.sure("Poore batch ke " + list.length + " students ki report banayein? (marks wahi dikhenge jo save hain)")) return;
        c.toast("Reports ban rahi hain…");
        Promise.all(list.map(function (st) { return Promise.all([attMonth(c, D.b, st.mobile, D.ym), col(c, "reports").doc(st.mobile + "_" + D.ym).get().then(function (d) { return d.exists ? d.data() : {}; }).catch(function () { return {}; })]).then(function (z) { return reportHtml(c, st, D.b, D.ym, z[0], r[1][st.mobile], z[1]); }); })).then(function (h) { printOverlay(h.join("")); });
      };
    }).catch(function (x) { fail(el, x); });
  }

  function bCert(c, el, s) {
    var D = X.d, T = X.f.cert = X.f.cert || { type: "Course Completion", line: "", date: today(), sign: "Director" };
    function html() {
      var body = T.type === "Topper" ? "ne " + e(bname(c, D.b)) + " me shreshth pradarshan karke " + e(T.line || "Topper") + " sthaan prapt kiya." : T.type === "Participation" ? "ne " + e(T.line || "is karyakram") + " me bhaag liya." : T.type === "Achievement" ? e(T.line || "ki vishesh uplabdhi ke liye") + " sammanit kiya jaata hai." : "ne " + e(bname(c, D.b)) + " safaltapoorvak poora kiya.";
      return '<div class="im-cert"><div class="o">' + e(inst().toUpperCase()) + "</div><h3>Certificate of " + e(T.type) + "</h3><div>Yeh pramaanit kiya jaata hai ki</div><div class=\"nm\">" + e(s.name || "") + "</div><div>" + body + '</div><div class="ft"><span>Tarikh: ' + e(T.date.split("-").reverse().join("/")) + "</span><span>" + e(T.sign) + "</span></div></div>";
    }
    el.innerHTML = '<div class="bm-card"><div class="im-pick"><select id="im-ct">' + ["Course Completion", "Topper", "Participation", "Achievement"].map(function (t) { return "<option" + (T.type === t ? " selected" : "") + ">" + t + "</option>"; }).join("") + '</select><input id="im-cl" placeholder="Rank / karyakram / vishesh line (optional)" value="' + e(T.line) + '"></div><div class="im-pick"><input type="date" id="im-cd" value="' + e(T.date) + '"><input id="im-cs" placeholder="Signature naam" value="' + e(T.sign) + '"></div></div><div id="im-cp">' + html() + '</div><div class="im-row2" style="margin:10px 0"><button class="bm-btn" id="im-cprint"> Print / PDF</button><button class="bm-btn sec" id="im-call">Poore batch ke certificate</button></div>';
    function up() { T.type = $("#im-ct", el).value; T.line = $("#im-cl", el).value; T.date = $("#im-cd", el).value || today(); T.sign = $("#im-cs", el).value || "Director"; $("#im-cp", el).innerHTML = html(); }
    $$("#im-ct,#im-cl,#im-cd,#im-cs", el).forEach(function (i) { i.oninput = up; });
    $("#im-cprint", el).onclick = function () { printOverlay(html()); };
    $("#im-call", el).onclick = function () { up(); students(c).then(function (stu) { var l = stu.filter(function (x) { return inBatch(x, D.b); }); if (!l.length) return; var keep = s; printOverlay(l.map(function (x) { s = x; return html(); }).join("")); s = keep; }); };
  }

  function idHtml(c, s, b, till) {
    var qr = ""; try { qr = window.VSQR ? VSQR.svg(String(s.mobile), { ecc: "M", size: 120, margin: 1 }) : ""; } catch (x) {}
    return '<div class="im-ids"><div class="im-id"><div class="h">' + e(inst()) + '</div><div class="ph">' + e((s.name || "?").charAt(0).toUpperCase()) + '</div><div class="b"><b style="font-size:.95rem">' + e(s.name || "") + "</b><br>" + e(bname(c, b)) + "<br>ID: " + e(ph(s.mobile)) + '</div></div><div class="im-id"><div class="h">Student ID</div><div class="b">' + qr + "Mobile: " + e(ph(s.mobile)) + (parentOf(s) ? "<br>Parent: " + e(ph(parentOf(s))) : "") + "<br>Valid till: " + e(till) + "</div></div></div>";
  }
  function bId(c, el, s, list) {
    var D = X.d, T = X.f.id = X.f.id || { till: String(new Date().getFullYear() + 1) + "-03" };
    function up() { T.till = $("#im-it", el).value || T.till; $("#im-ip", el).innerHTML = idHtml(c, s, D.b, T.till); }
    el.innerHTML = '<div class="im-pick"><label style="align-self:center;font-size:.8rem">Valid till</label><input type="month" id="im-it" value="' + e(T.till) + '"></div><div id="im-ip">' + idHtml(c, s, D.b, T.till) + '</div><div class="im-row2" style="margin:10px 0"><button class="bm-btn" id="im-iprint"> Print</button><button class="bm-btn sec" id="im-iall">Poore batch ke ID cards (' + list.length + ")</button></div>";
    $("#im-it", el).oninput = up;
    $("#im-iprint", el).onclick = function () { printOverlay(idHtml(c, s, D.b, T.till)); };
    $("#im-iall", el).onclick = function () { printOverlay('<div class="im-ids">' + list.map(function (x) { return idHtml(c, x, D.b, T.till).replace(/^<div class="im-ids">|<\/div>$/g, ""); }).join("") + "</div>"); };
  }

  window.VSMgmt = { version: "v402" };
})();
