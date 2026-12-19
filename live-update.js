/* live-update.js — Settings > App & Data > "Check for updates" ka asli (live) GitHub check.
   Pehle: sirf toast aata tha aur naya APK ka dialog tabhi jab Android app me background check chal jaye.
   Ab: button dabate hi GitHub se latest version padhta hai (app-version.json, fail ho to GitHub Releases API),
   installed version se compare karke result card dikhata hai — naya version ho to "Download APK" button. */
(function () {
  "use strict";
  var OWNER = "thevishnusharma", REPO = "thevishnusharma.github.io";
  var RAW = "https://raw.githubusercontent.com/" + OWNER + "/" + REPO + "/main/";
  var API = "https://api.github.com/repos/" + OWNER + "/" + REPO + "/releases/latest";

  function getCap() {
    var w = [window]; try { if (window.top && window.top !== window) w.unshift(window.top); } catch (e) {}
    for (var i = 0; i < w.length; i++) { try { var c = w[i].Capacitor; if (c && typeof c.nativePromise === "function") return c; } catch (e) {} }
    return null;
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function manifestUrl(id) {
    id = String(id || "");
    if (id === "com.thevishnusharma.owner") return RAW + "owner-version.json";
    var m = /^com\.thevishnusharma\.i([a-z0-9]+)$/.exec(id);
    return m ? RAW + "institute-versions/" + m[1] + ".json" : RAW + "app-version.json";
  }
  function timeoutFetch(url, ms) {
    var ctrl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { try { ctrl && ctrl.abort(); } catch (e) {} }, ms || 9000);
    return fetch(url, { cache: "no-store", signal: ctrl ? ctrl.signal : undefined }).then(function (r) { clearTimeout(t); if (!r.ok) throw new Error("http " + r.status); return r.json(); }, function (e) { clearTimeout(t); throw e; });
  }
  function installed() {
    var cap = getCap(), cfg = window.VS_CONFIG || {};
    var web = { build: parseInt(cfg.build, 10) || 0, name: cfg.version || "", id: "", native: false };
    if (!cap) return Promise.resolve(web);
    return cap.nativePromise("App", "getInfo", {}).then(function (i) {
      return { build: parseInt(i && i.build, 10) || 0, name: (i && i.version) || "", id: (i && i.id) || "", native: true };
    }).catch(function () { return web; });
  }
  function fromManifest(id) {
    return timeoutFetch(manifestUrl(id) + "?t=" + Date.now()).then(function (j) {
      var a = (j && j.apk) || {};
      return { build: parseInt(a.build, 10) || 0, name: String(a.name || ""), url: String(a.url || ""), notes: String(a.notes || ""), src: "app-version.json" };
    });
  }
  function fromReleases() {          /* backup: GitHub Releases (tag jaise app-b91, asset .apk) */
    return timeoutFetch(API + "?t=" + Date.now()).then(function (j) {
      var as = (j && j.assets) || [], apk = null, i;
      for (i = 0; i < as.length; i++) if (/\.apk$/i.test(as[i].name || "")) { apk = as[i]; break; }
      var m = /(\d+)\s*$/.exec(String((j && j.tag_name) || ""));
      return { build: m ? parseInt(m[1], 10) : 0, name: String((j && (j.name || j.tag_name)) || ""), url: apk ? String(apk.browser_download_url || "") : "", notes: String((j && j.body) || "").slice(0, 400), src: "GitHub Releases" };
    });
  }
  function latest(id) { return fromManifest(id).then(function (r) { if (!r.build || !r.url) throw new Error("bad manifest"); return r; }).catch(function () { return fromReleases(); }); }

  function download(url) {
    if (!/^https:\/\/github\.com\//.test(url || "")) return;
    try { if (window.VSAppUpdate && VSAppUpdate.state && VSAppUpdate.state.url === url && VSAppUpdate.open) return VSAppUpdate.open(); } catch (e) {}
    try { window.location.href = url; } catch (e) { window.open(url, "_blank"); }
  }
  function card(box, body) {
    box.innerHTML = '<div style="margin-top:12px;border-radius:16px;padding:13px 14px;background:rgba(19,99,227,.07);border:1.5px solid rgba(19,99,227,.25);font-size:.84rem;line-height:1.55;color:inherit">' + body + "</div>";
  }
  var BTN = "width:100%;margin-top:10px;border:0;border-radius:14px;padding:12px;font-weight:700;font-size:.92rem;color:#fff;cursor:pointer;background:linear-gradient(135deg,#1d6ff2,#1253bc);box-shadow:0 6px 14px rgba(19,99,227,.3)";

  function run(box) {
    if (!box) return Promise.resolve();
    card(box, "⏳ GitHub se latest version check ho raha hai…");
    return installed().then(function (inst) {
      return latest(inst.id).then(function (lt) {
        var newer = lt.build > 0 && (!inst.build || lt.build > inst.build) && /^https:\/\/github\.com\//.test(lt.url);
        var cur = inst.build ? "v" + esc(inst.name || "") + " (build " + inst.build + ")" : "pata nahi (browser / web version)";
        var html = "<div><b>Installed:</b> " + cur + "</div><div><b>Latest (GitHub):</b> v" + esc(lt.name) + " (build " + lt.build + ")</div>";
        if (newer) {
          html += '<div style="margin-top:6px;color:#b45309;font-weight:700">📲 Naya update available hai</div>' + (lt.notes ? '<div style="margin-top:4px;opacity:.8;white-space:pre-line">' + esc(lt.notes) + "</div>" : "");
          html += '<button type="button" data-lu="dl" style="' + BTN + '">⬇️ Download APK</button>';
        } else {
          html += '<div style="margin-top:6px;color:#15803d;font-weight:700">✅ Aap latest version par hain</div>';
          if (!inst.native && /^https:\/\/github\.com\//.test(lt.url)) html += '<button type="button" data-lu="dl" style="' + BTN + ';background:#64748b;box-shadow:none">⬇️ Latest APK download karein</button>';
        }
        html += '<button type="button" data-lu="again" style="' + BTN + ';background:transparent;color:#1d6ff2;box-shadow:none;border:1.5px solid #1d6ff2">🔄 Dobara check</button>';
        card(box, html);
        var d = box.querySelector('[data-lu="dl"]'); if (d) d.onclick = function () { download(lt.url); };
        var a = box.querySelector('[data-lu="again"]'); if (a) a.onclick = function () { run(box); };
        try { if (window.VSAppUpdate && VSAppUpdate.check && inst.native) VSAppUpdate.check({}); } catch (e) {}
      });
    }).catch(function () {
      card(box, "❌ GitHub se connect nahi ho paya. Internet check karke dobara try karein." + '<button type="button" data-lu="again" style="' + BTN + '">🔄 Dobara check</button>');
      var a = box.querySelector('[data-lu="again"]'); if (a) a.onclick = function () { run(box); };
    });
  }
  window.VSLiveUpdate = { run: run };
})();
