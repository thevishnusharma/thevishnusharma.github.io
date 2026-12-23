/* v470 — Razorpay: app renewal (owner), batch fee/kist (institute admin, Route), admin/owner payment pages.
   Yahan koi secret nahi hai. Rakam aur signature ki jaanch Cloudflare Worker (/pay/*) karta hai. */
(function () {
  "use strict";
  function W() { return String((window.VS_CONFIG && window.VS_CONFIG.workerUrl) || "").replace(/\/+$/, ""); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function rs(n) { return "₹" + Number(n || 0).toLocaleString("en-IN"); }
  function day(t) { return t ? new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"; }
  function auth() { try { return typeof getAuth === "function" ? getAuth() : window.vishnuFirebase && window.vishnuFirebase.auth; } catch (e) { return null; } }

  async function api(path, body, needLogin) {
    var h = { "Content-Type": "application/json" };
    if (needLogin) { var a = path.indexOf("/pay/owner/") === 0 && typeof ownerGetAuth === "function" ? ownerGetAuth() : auth(), u = a && a.currentUser;   /* Owner Panel ka alag login session hai */ if (!u) throw new Error("Pehle login karein"); h.Authorization = "Bearer " + await u.getIdToken(); }
    var r = await fetch(W() + path, { method: "POST", headers: h, body: JSON.stringify(body || {}), cache: "no-store" });
    var j = await r.json().catch(function () { return {}; });
    if (!r.ok || j.ok === false) throw new Error(j.error || ("Server error " + r.status));
    return j;
  }
  var sdk = null;
  function loadSdk() {
    if (window.Razorpay) return Promise.resolve();
    return sdk || (sdk = new Promise(function (res, rej) {
      var s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.onload = res; s.onerror = function () { sdk = null; s.remove(); rej(new Error("Razorpay load nahi hua — internet check karein")); }; document.head.appendChild(s);
    }));
  }
  /* Checkout kholo. hide = wo overlay jo Razorpay ke upar aa jata (lock screen / modal), checkout ke dauran chhupa do. */
  async function checkout(order, description, hide) {
    await loadSdk();
    return new Promise(function (res, rej) {
      var show = function () { if (hide) hide.style.display = hide.getAttribute("data-disp") || "flex"; };
      var o = { key: order.keyId, name: order.name || "The Vishnu Sharma", description: description,
        handler: function (resp) { show(); api("/pay/verify", resp).then(res, rej); },
        modal: { ondismiss: function () { show(); rej(new Error("Payment band kar di gayi")); } } };
      if (order.subscriptionId) o.subscription_id = order.subscriptionId; else { o.order_id = order.orderId; o.amount = order.amount; o.currency = "INR"; }
      try { var z = new window.Razorpay(o); if (hide) hide.style.display = "none"; z.open(); } catch (e) { show(); rej(e); }
    });
  }

  var BTN = "width:100%;margin-top:8px;padding:11px;border:0;border-radius:10px;background:#2563eb;color:#fff;font:700 .95rem system-ui;cursor:pointer";
  var BTN2 = BTN.replace("#2563eb", "#475569");
  var INP = "width:100%;box-sizing:border-box;padding:9px;margin:3px 0 8px;border:1px solid #cbd5e1;border-radius:8px;font-size:.95rem;background:#fff;color:#0f172a";
  function modal(title) {
    var old = document.getElementById("vs-pay-modal"); if (old) old.remove();
    var m = document.createElement("div"); m.id = "vs-pay-modal"; m.setAttribute("data-disp", "flex");
    m.style.cssText = "position:fixed;inset:0;z-index:2147482500;background:rgba(2,6,23,.6);display:flex;align-items:center;justify-content:center;padding:14px;font-family:system-ui,sans-serif";
    m.innerHTML = '<div style="background:#fff;color:#0f172a;border-radius:16px;width:100%;max-width:440px;max-height:88vh;overflow:auto;padding:16px;text-align:left"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:1.05rem">' + esc(title) + '</b><button type="button" data-x aria-label="Band karein" style="border:0;background:none;font-size:1.4rem;color:#64748b">✕</button></div><div data-body style="font-size:.9rem;margin-top:8px">⏳ Load ho raha hai…</div></div>';
    m.querySelector("[data-x]").onclick = function () { m.remove(); };
    document.body.appendChild(m);
    return { el: m, body: m.querySelector("[data-body]") };
  }

  /* ---------- App renewal (lock screen ya admin) ---------- */
  async function renew(box, instituteId, hide) {
    box.innerHTML = "⏳ Plan load ho rahe hain…";
    var p; try { p = await api("/pay/plans"); } catch (e) { box.textContent = e.message; return; }
    var names = { day: "1 Din", month: "1 Mahina", year: "1 Saal" };
    box.innerHTML = '<div style="margin-top:14px;text-align:left">' + ["day", "month", "year"].filter(function (k) { return p[k] >= 1; }).map(function (k) {
      return '<label style="display:flex;justify-content:space-between;gap:8px;border:1px solid #64748b;border-radius:10px;padding:10px;margin:6px 0"><span><input type="radio" name="vsplan" value="' + k + '"' + (k === "month" ? " checked" : "") + "> " + names[k] + "</span><b>" + rs(p[k]) + "</b></label>"; }).join("") +
      '<label data-auto style="display:block;font-size:.85rem;margin:6px 0"><input type="checkbox" data-au checked> Apne aap renew ho (UPI AutoPay / Card)</label><button type="button" data-pay style="' + BTN + '">Razorpay se pay karein</button><div data-msg style="font-size:.85rem;margin-top:6px"></div></div>';
    var btn = box.querySelector("[data-pay]"), msg = box.querySelector("[data-msg]");
    var sel = function () { var r = box.querySelector("input[name=vsplan]:checked"); return r && r.value; };
    box.onchange = function () { box.querySelector("[data-auto]").style.display = sel() === "day" ? "none" : "block"; };
    btn.onclick = async function () {
      var plan = sel(); if (!plan) return; btn.disabled = true; msg.textContent = "⏳ Razorpay khul raha hai…";
      try {
        var o = await api("/pay/renew/order", { instituteId: instituteId, plan: plan, auto: plan !== "day" && box.querySelector("[data-au]").checked });
        var v = await checkout(o, "App plan: " + names[plan], hide);
        msg.textContent = v.pending ? "⏳ Payment confirm ho rahi hai, 1-2 minute me app khul jayega." : "✅ Payment ho gayi! App khul raha hai…";
        setTimeout(function () { (window.VSBrand ? window.VSBrand.load(instituteId, true) : Promise.resolve()).then(go, go); function go() { location.reload(); } }, v.pending ? 20000 : 1200);
      } catch (e) { msg.textContent = "❌ " + e.message; btn.disabled = false; }
    };
  }
  function openRenew(instituteId) { var m = modal("App plan renew karein"); renew(m.body, instituteId, m.el); }

  /* ---------- Student: batch khareedna / kist ---------- */
  async function buyBatch(batchId, btn) {
    var t = btn && btn.textContent; if (btn) { btn.disabled = true; btn.textContent = "⏳…"; }
    try {
      var o = await api("/pay/batch/order", { batchId: batchId }, true);
      var v = await checkout(o, "Batch fee: " + o.name, document.getElementById("vs-pay-modal"));
      alert(v.pending ? "⏳ Payment confirm ho rahi hai. Thodi der me batch khul jayega." : "✅ Payment ho gayi! Batch khul gaya hai.");
      location.reload();
    } catch (e) { alert("❌ " + e.message); if (btn) { btn.disabled = false; btn.textContent = t; } }
  }
  async function myFees() {
    var m = modal("💳 Meri Fees");
    try {
      var j = await api("/pay/batch/mine", {}, true);
      m.body.innerHTML = j.fees.length ? j.fees.map(function (f) {
        return '<div style="border-top:1px solid #e2e8f0;padding:10px 0"><b>' + esc(f.batchName) + "</b><br>Jama: " + rs(f.paid) + " / " + rs(f.total) + " • Kist " + f.paidCount + "/" + f.count +
          (f.next > 0 ? "<br>" + (f.lockAt <= Date.now() ? "<b style='color:#dc2626'>🔒 Batch lock hai — kist bharein</b>" : "Agli kist " + day(f.lockAt) + " tak, warna batch lock") + '<button type="button" data-b="' + esc(f.batchId) + '" style="' + BTN + '">Agli kist ' + rs(f.next) + " bharein</button>" : " ✅ Poori") + "</div>"; }).join("") : "Abhi koi fee record nahi hai.";
      m.body.querySelectorAll("[data-b]").forEach(function (b) { b.onclick = function () { buyBatch(b.getAttribute("data-b"), b); }; });
    } catch (e) { m.body.textContent = e.message; }
  }

  /* kist baaki wale batch card par 🔒 lagao; dabane par payment khule (asli lock Firestore rules me hai) */
  var feeCache = null;
  async function markLocked(root) {
    try {
      if (!feeCache || Date.now() - feeCache.at > 300000) feeCache = { at: Date.now(), p: api("/pay/batch/mine", {}, true) };
      var j = await feeCache.p;
      j.fees.filter(function (f) { return f.next > 0 && f.lockAt <= Date.now(); }).forEach(function (f) {
        root.querySelectorAll("[data-b]").forEach(function (c) {
          if (c.getAttribute("data-b") !== f.batchId || c.getAttribute("data-locked")) return;
          c.setAttribute("data-locked", "1"); c.insertAdjacentHTML("beforeend", '<div style="margin-top:8px;padding:9px;border-radius:10px;background:#fee2e2;color:#b91c1c;font-weight:700;text-align:center">🔒 Kist baaki — ' + rs(f.next) + " bharkar kholein</div>");
          c.onclick = function () { buyBatch(f.batchId); };
        });
      });
    } catch (e) { feeCache = null; }
  }
  function rowsHtml(rows) {
    return rows.length ? rows.map(function (r) {
      return '<div style="border-top:1px solid #e2e8f0;padding:8px 0;font-size:.82rem"><b>' + rs(r.amount) + "</b> • " + day(r.at) + "<br>" + (r.type === "batch" ? "Batch: " + esc(r.batchName) + " • " + esc(r.name || r.mobile) + " • kist " + esc(r.kist) + " • Admin ko " + rs(r.toAdmin) : "Renewal (" + esc(r.plan) + ") • " + esc(r.instituteName || r.instituteId)) + "</div>"; }).join("") : "Abhi koi payment nahi.";
  }
  /* ---------- Admin ka payment page ---------- */
  async function adminPanel() {
    var m = modal("💳 Payments");
    try {
      var j = await api("/pay/admin/summary", {}, true), iid = typeof getCurrentAdminInstituteId === "function" ? getCurrentAdminInstituteId() : "";
      m.body.innerHTML = "<p>Fee account: " + (j.active ? "<b style='color:#15803d'>✅ Active</b>" : "<b style='color:#b45309'>⏳ Abhi chalu nahi</b> — app owner ko apni KYC details dein") + "</p><p>Batch fees se kamaai: <b>" + rs(j.earned) + "</b><br>App plan: <b>" + day(j.expiresAt) + "</b> tak</p>" +
        (j.expiresAt ? '<button type="button" data-rn style="' + BTN + '">App plan renew karein</button><button type="button" data-ca style="' + BTN2 + '">Auto-renew band karein</button>' : "") + "<h4>Payments</h4>" + rowsHtml(j.rows);
      var rn = m.body.querySelector("[data-rn]"); if (rn) rn.onclick = function () { openRenew(iid); };
      var ca = m.body.querySelector("[data-ca]"); if (ca) ca.onclick = function () { if (confirm("Auto-renew band karein?")) api("/pay/admin/cancel-auto", {}, true).then(function () { alert("✅ Auto-renew band ho gaya"); }, function (e) { alert(e.message); }); };
    } catch (e) { m.body.textContent = e.message; }
  }
  /* ---------- Owner ka payment page ---------- */
  async function ownerPanel() {
    var m = modal("💳 Razorpay (Owner)");
    try {
      var j = await api("/pay/owner/summary", {}, true), P = j.plans;
      var f = function (k, l) { return "<label>" + l + '<input data-p="' + k + '" type="number" min="0" value="' + esc(P[k]) + '" style="' + INP + '"></label>'; };
      m.body.innerHTML = "<h4>Plan ke daam (₹)</h4>" + f("day", "1 Din (0 = band)") + f("month", "1 Mahina") + f("year", "1 Saal") + "<p>Batch fee: Razorpay ki fee (GST aur Route fee samet) kat kar aapko poora apna % bachta hai, baaki institute admin ko.</p>" + f("gw", "Razorpay gateway % (GST apne aap judta hai)") + f("own", "Developer (aapka) saaf %") +
        '<button type="button" data-sp style="' + BTN + '">Daam save karein</button><h4>Institute ka Razorpay Linked Account</h4><select data-i aria-label="Institute" style="' + INP + '">' + j.institutes.map(function (i) { return '<option value="' + esc(i.id) + '" data-a="' + esc(i.accountId) + '">' + esc(i.name) + (i.accountId ? " ✅" : "") + "</option>"; }).join("") +
        '</select><input data-a aria-label="Linked account ID" placeholder="acc_XXXXXXXX (khaali = band)" style="' + INP + '"><button type="button" data-sa style="' + BTN + '">Account save karein</button><h4>Saare payments</h4>' + rowsHtml(j.rows);
      var q = function (s) { return m.body.querySelector(s); }, sel = q("select[data-i]"), acc = q("input[data-a]");
      var fill = function () { var o = sel.options[sel.selectedIndex]; acc.value = o ? o.getAttribute("data-a") : ""; }; sel.onchange = fill; fill();
      q("[data-sp]").onclick = function () { var b = {}; m.body.querySelectorAll("[data-p]").forEach(function (i) { b[i.getAttribute("data-p")] = Number(i.value); }); api("/pay/owner/save-plans", b, true).then(function () { alert("✅ Save ho gaya"); }, function (e) { alert(e.message); }); };
      q("[data-sa]").onclick = function () { api("/pay/owner/save-account", { instituteId: sel.value, accountId: acc.value.trim() }, true).then(function () { alert("✅ Save ho gaya"); ownerPanel(); }, function (e) { alert(e.message); }); };
    } catch (e) { m.body.textContent = e.message; }
  }
  window.VSPay = { renew: renew, openRenew: openRenew, buyBatch: buyBatch, myFees: myFees, markLocked: markLocked, adminPanel: adminPanel, ownerPanel: ownerPanel };
})();
