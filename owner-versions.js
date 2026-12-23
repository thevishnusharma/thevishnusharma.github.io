/* v480 — Owner Settings: ye app GitHub ke latest version par hai ya nahi + har institute me kaunsa version chal raha hai. */
(function () {
  "use strict";
  var RAW = "https://raw.githubusercontent.com/thevishnusharma/thevishnusharma.github.io/main/";
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function when(ms) { return ms ? new Date(ms).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "—"; }
  function mine() { return parseInt((window.VS_CONFIG || {}).build, 10) || 0; }
  function native() { try { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); } catch (e) { return false; } }
  async function getJson(p) { var r = await fetch(RAW + p + "?t=" + Date.now(), { cache: "no-store" }); if (r.status === 404) return null; if (!r.ok) throw new Error("GitHub " + r.status); return r.json(); }
  function btn(id, label) { return '<button type="button" class="oa-pill" id="' + id + '" style="margin-top:8px;width:100%">' + label + "</button>"; }

  async function webUpdate() {
    try { if (window.caches) { var ks = await caches.keys(); await Promise.all(ks.map(function (k) { return caches.delete(k); })); } } catch (e) {}
    try { if (navigator.serviceWorker) { var rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map(function (r) { return r.unregister(); })); } } catch (e) {}
    location.reload();
  }
  async function checkSelf() {
    var box = $("oa-ver-self"); box.textContent = "⏳ GitHub se pooch raha hai…";
    try {
      var gh = await getJson("version.json"), latest = (gh && gh.build) || 0, html = "Ye app: <b>v" + mine() + "</b> • GitHub par: <b>v" + latest + "</b><br>";
      if (native()) {
        var st = window.VSAppUpdate ? await window.VSAppUpdate.check({ manual: false }) : null;
        if (st && st.available) html += "🆕 Naya Owner APK taiyar hai" + btn("oa-ver-apk", "⬇️ Download karke install karein");
        else if (latest > mine()) html += "⚠️ Is APK me purana code hai. Naya Owner APK banayein" + btn("oa-ver-build", "🚀 APK banayein (Owner App chunein)");
        else html += "✅ Latest version par hai";
      } else html += latest > mine() ? "⚠️ Purana version khula hai" + btn("oa-ver-web", "🔄 Abhi update karein") : "✅ Latest version par hai";
      box.innerHTML = html;
      if ($("oa-ver-apk")) $("oa-ver-apk").onclick = function () { window.VSAppUpdate.show(); };
      if ($("oa-ver-build")) $("oa-ver-build").onclick = function () { window.ouiApkPick && window.ouiApkPick(); };
      if ($("oa-ver-web")) $("oa-ver-web").onclick = webUpdate;
    } catch (e) { box.textContent = "❌ Check nahi hua: " + (e.message || e); }
  }
  /* presence docs -> {instituteId: {build: {n, last, since}}} */
  function group(rows) {
    var out = {};
    rows.forEach(function (d) {
      if (!d.instituteId) return;
      var g = out[d.instituteId] || (out[d.instituteId] = {}), k = d.build || 0, x = g[k] || (g[k] = { n: 0, last: 0, since: 0 });
      var seen = d.lastSeen && d.lastSeen.toMillis ? d.lastSeen.toMillis() : 0;
      x.n++; if (seen > x.last) x.last = seen; if (d.upAt && (!x.since || d.upAt < x.since)) x.since = d.upAt;
    });
    return out;
  }
  async function institutes() {
    var box = $("oa-ver-inst"); box.textContent = "⏳ Load ho raha hai…";
    try {
      var list = Object.values(typeof _ownerInstitutesCache !== "undefined" ? _ownerInstitutesCache : {}).filter(function (a) { return !a.isDemo; }).sort(function (a, b) { return (a.name || "").localeCompare(b.name || ""); });
      var rows = []; (await ownerGetDb().collection("presence").orderBy("lastSeen", "desc").limit(2000).get()).forEach(function (d) { rows.push(d.data() || {}); });
      var use = group(rows);
      var apks = await Promise.all(list.map(function (a) { return getJson("institute-versions/" + String(a.id).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 40) + ".json").catch(function () { return null; }); }));
      box.innerHTML = list.length ? list.map(function (a, i) {
        var apk = apks[i] && apks[i].apk, u = use[a.id] || {};
        var lines = Object.keys(u).map(Number).sort(function (x, y) { return y - x; }).slice(0, 4).map(function (k) {
          return (k ? "<b>v" + k + "</b>" : "Purana app (version pata nahi)") + " — " + u[k].n + " user • aakhri baar " + when(u[k].last) + (u[k].since ? "<br><small>pehli baar mila: " + when(u[k].since) + "</small>" : ""); });
        return '<div style="border-top:1px solid #e2e8f0;padding:8px 0;font-size:.8rem;line-height:1.6"><b style="font-size:.86rem">' + esc(a.name || a.id) + "</b><br>APK bana: " + (apk ? when(apk.build * 60000) : "abhi nahi bana") + "<br>" + (lines.join("<br>") || "Abhi kisi ne app nahi khola") + "</div>";
      }).join("") : "Koi institute nahi.";
    } catch (e) { box.textContent = "❌ Load nahi hua: " + (e.message || e); }
  }
  function init() {
    var a = $("oa-ver-check"), b = $("oa-ver-load"), m = $("oa-ver-mine");
    if (m) m.textContent = "Owner App v" + mine();
    if (a) a.onclick = checkSelf; if (b) b.onclick = institutes;
  }
  window.VSOwnerVersions = { group: group };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
