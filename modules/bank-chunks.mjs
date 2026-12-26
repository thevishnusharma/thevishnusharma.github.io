/* Student question-bank loader: fetches class/subject chunks only when practice needs them. */
import { getLegacyAuth, getLegacyStudentSession, setLegacyQuestionBank } from './legacy-bridge.mjs';

  var MANIFEST_URL = "/question-bank/manifest.json", FULL_CACHE = "vishnu_bank_cache", SYNC_TS = "vs_bank_sync_ts";
  var indexPromise = null, groupPromises = new Map(), resetDone = false;
  function workerUrl() { return String((window.VS_CONFIG || {}).workerUrl || "").replace(/\/+$/, ""); }
  function adminUser() {
    var a = getLegacyAuth(), u = a && a.currentUser; return !!(u && !u.isAnonymous && u.email);
  }
  function studentClass() {
    var s = getLegacyStudentSession(); return String(s && s.classId || "");
  }
  /* v422: har fetch par timeout + retry (pehle koi timeout nahi tha: slow/choked net par "Loading question bank..." hamesha ke liye atka rehta tha) */
  /* v503: sirf apne Worker ko login token bhejo; 3 second me na mile to bina token aage badho */
  function authHeaders(url) {
    var base = workerUrl(), a = getLegacyAuth(), u = a && a.currentUser;
    if (!base || url.indexOf(base + "/bank/") !== 0 || !u || u.isAnonymous || typeof u.getIdToken !== "function") return Promise.resolve(null);
    var timer;
    var late = new Promise(function (res) { timer = setTimeout(function () { res(null); }, 3000); });
    return Promise.race([u.getIdToken().then(function (t) { return t ? { Authorization: "Bearer " + t } : null; }, function () { return null; }), late])
      .then(function (h) { clearTimeout(timer); return h; });
  }
  function readJsonOnce(url, ms, headers) {
    var ctl = typeof AbortController === "function" ? new AbortController() : null, timer = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) {} }, ms) : 0;
    var init = { cache: "no-cache" }; if (ctl) init.signal = ctl.signal; if (headers) init.headers = headers;
    return fetch(url, init).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (v) { clearTimeout(timer); return v; }, function (e) { clearTimeout(timer); throw e; });
  }
  function readJson(url, opt) {
    opt = opt || {}; var tries = opt.tries || 3, ms = opt.ms || 15000, n = 0;
    return new Promise(function (res, rej) {
      (function go() {
        var base = workerUrl();
        (base && url.indexOf(base + "/bank/") === 0 ? authHeaders(url).then(function (h) { return readJsonOnce(url, ms, h); }) : readJsonOnce(url, ms)).then(res, function (e) {
          if (++n >= tries || /HTTP 4(0[0-9]|1[0-9]|2[0-8])/.test(String(e && e.message))) return rej(e);   // 4xx (429 chhodkar) par retry bekaar
          setTimeout(go, 500 * n * n + Math.random() * 300);
        });
      })();
    });
  }
  function resetOldFullBank() {
    if (resetDone) return; resetDone = true;
    try { setLegacyQuestionBank([]); } catch (e) { window.questionBank = []; }
    try { localStorage.removeItem(FULL_CACHE); localStorage.removeItem(SYNC_TS); } catch (e) {}
    try { if (window.__bankIdb && window.__bankIdb.delete) window.__bankIdb.delete("bank"); } catch (e) {}
  }
  function getIndex() {
    if (indexPromise) return indexPromise;
    indexPromise = readJson(MANIFEST_URL).then(function (staticIndex) {
      var url = workerUrl(); if (!url) return staticIndex;
      return readJson(url + "/bank/meta", { tries: 1, ms: 4000 }).then(function (meta) {
        if (!Array.isArray(meta.groups) || !meta.groups.length) return staticIndex;
        var local = new Map((staticIndex.groups || []).map(function (g) { return [g.classId + "\n" + g.subject, g]; }));
        return { schemaVersion: 1, count: meta.count || staticIndex.count, updatedAt: meta.updatedAt || 0, groups: meta.groups.map(function (g) { return Object.assign({}, local.get(g.classId + "\n" + g.subject) || {}, g); }) };
      }).catch(function () { return staticIndex; });
    }).then(function (idx) {
      if (!idx || !Array.isArray(idx.groups)) throw new Error("Question bank index galat hai");
      window.__questionBankIndex = idx; window.__bankChunkMode = true; return idx;
    }).catch(function (e) { indexPromise = null; throw e; });
    return indexPromise;
  }
  function groupKey(g, index) { return "chunk:" + String(index.updatedAt || index.sourceSha256 || "static") + ":" + g.classId + ":" + g.subject; }
  function getGroup(g, index) {
    var id = groupKey(g, index); if (groupPromises.has(id)) return groupPromises.get(id);
    var p = Promise.resolve(window.__bankIdb && window.__bankIdb.get ? window.__bankIdb.get(id) : null).then(function (cached) {
      if (Array.isArray(cached)) return cached;
      var url = workerUrl(), remote = url && g.key ? url + "/bank/chunk?classId=" + encodeURIComponent(g.classId) + "&subject=" + encodeURIComponent(g.subject) : "";
      var request = remote ? readJson(remote, { tries: 1, ms: 12000 }).catch(function () { if (!g.url) throw new Error("Question bank chunk offline hai"); return readJson(g.url, { tries: 3, ms: 20000 }); }) : (g.url ? readJson(g.url, { tries: 3, ms: 20000 }) : Promise.reject(new Error("Question bank chunk URL nahi mila")));
      return request.then(function (arr) {
        if (!Array.isArray(arr)) throw new Error("Question bank chunk galat format mein hai");
        try { window.__bankIdb && window.__bankIdb.put && window.__bankIdb.put(arr, id); } catch (e) {}
        return arr;
      });
    });
    groupPromises.set(id, p); p.catch(function () { groupPromises.delete(id); }); return p;
  }
  function applyQuestions(rows, scope) {
    var seen = new Set(), out = [];
    rows.forEach(function (q) { if (!q || q.id == null || seen.has(String(q.id))) return; seen.add(String(q.id)); out.push(q); });
    setLegacyQuestionBank(out); window.__bankChunkScope = scope;
    try { if (window.VishnuExtras && window.VishnuExtras.syncPracticeFilters) window.VishnuExtras.syncPracticeFilters(); } catch (e) {}
    return out;
  }
  async function loadGroups(groups, index, scope) {
    var rows = [];
    for (var i = 0; i < groups.length; i += 4) {
      var page = await Promise.all(groups.slice(i, i + 4).map(function (g) { return getGroup(g, index); }));
      page.forEach(function (arr) { rows = rows.concat(arr); });
    }
    applyQuestions(rows, scope); return rows;
  }
  async function loadSubject(subject) {
    resetOldFullBank();
    var index = await getIndex(), classId = studentClass(), groups = index.groups.filter(function (g) { return g.subject === subject && (!classId || g.classId === classId); });
    if (!groups.length && !classId) groups = index.groups.filter(function (g) { return g.subject === subject; });
    if (!groups.length) throw new Error("Is class ke liye subject bank nahi mila: " + subject);
    return loadGroups(groups, index, "subject:" + subject);
  }
  async function loadAll() {
    resetOldFullBank(); var index = await getIndex(), classId = studentClass(), groups = index.groups.filter(function (g) { return !classId || g.classId === classId; });
    if (!groups.length && !classId) groups = index.groups;
    if (!groups.length) throw new Error("Is class ke liye question bank nahi mila: " + classId);
    return loadGroups(groups, index, "all");
  }
  /* v422 ROOT FIX (Practice): chapter list ke liye 7.5 MB ka poora class-bank download karna zaroori nahi.
     Manifest/Worker meta me har group ka chapter index hota hai => list turant (kuch KB), sawal ke chunk sirf Start dabane par, sirf chune hue subjects ke. */
  async function chapterIndex(labelFn) {
    var index = await getIndex(), classId = studentClass(), data = {}, where = {}, usable = true;
    var groups = index.groups.filter(function (g) { return !classId || g.classId === classId; });
    if (!groups.length && !classId) groups = index.groups;
    groups.forEach(function (g) {
      if (!Array.isArray(g.chapters)) { usable = false; return; }
      g.chapters.forEach(function (row) {
        var c = row[0], n = Number(row[1]) || 0, label = labelFn ? labelFn(g.subject, c) : g.subject; if (!c || !label || n <= 0) return;
        (data[label] = data[label] || {})[c] = (data[label][c] || 0) + n;
        var k = label + "\n" + c; (where[k] = where[k] || []).push(g);
      });
    });
    return { data: data, where: where, usable: usable && Object.keys(data).length > 0, index: index };
  }
  async function loadChosen(pairs, ci) {
    var seen = new Set(), groups = [];
    pairs.forEach(function (p) { (ci.where[p[0] + "\n" + p[1]] || []).forEach(function (g) { var id = g.classId + "\n" + g.subject; if (!seen.has(id)) { seen.add(id); groups.push(g); } }); });
    if (!groups.length) throw new Error("Chune hue chapters ka bank nahi mila");
    return loadGroups(groups, ci.index, "chosen");
  }
  window.VSQuestionBankChunks = { loadSubject: loadSubject, loadAll: loadAll, getIndex: getIndex, chapterIndex: chapterIndex, loadChosen: loadChosen };
  // Weak-topic actions historically sampled the entire questionBank. Load the
  // student's complete class bank before delegating so chunk mode preserves it.
  if (window.VishnuExtras && typeof window.VishnuExtras.startWeakChapterPractice === "function") {
    var originalWeakPractice = window.VishnuExtras.startWeakChapterPractice;
    window.VishnuExtras.startWeakChapterPractice = function () {
      var args = arguments;
      if (adminUser()) return originalWeakPractice.apply(this, args);
      return loadAll().then(function () { return originalWeakPractice.apply(window.VishnuExtras, args); }).catch(function (e) {
        console.warn("[bank-chunks] weak-topic practice load fail:", e && e.message || e);
        alert("Question bank load nahi hua. Internet check karke dobara try karein.");
        return false;
      });
    };
  }
  var originalSync = window.syncBank;
  window.syncBank = function () {
    if (adminUser() && typeof originalSync === "function") return originalSync.apply(this, arguments);
    window.__bankChunkMode = true; resetOldFullBank();
    getIndex().then(function () { try { window.VishnuExtras && window.VishnuExtras.syncPracticeFilters && window.VishnuExtras.syncPracticeFilters(); } catch (e) {} })
      .catch(function (e) { console.warn("[bank-chunks] index load fail:", e && e.message || e); });
    return true;
  };
  document.addEventListener("change", function (ev) {
    var select = ev.target; if (!select || select.id !== "practice-subject-filter" || adminUser()) return;
    var subject = select.value || "all";
    if (subject === "all") { resetOldFullBank(); applyQuestions([], "all"); return; }
    var cards = document.getElementById("practice-mode-card"), status = cards && cards.querySelector(".bank-chunk-status");
    loadSubject(subject).catch(function (e) { console.warn("[bank-chunks] subject load fail:", e && e.message || e); if (status) status.textContent = "Question bank online nahi mila. Internet aane par dobara subject chunein."; });
  }, true);
  document.addEventListener("click", function (ev) {
    var button = ev.target && ev.target.closest ? ev.target.closest("#practice-start-btn") : null;
    if (!button || adminUser() || !getLegacyStudentSession()) return;
    var count = Number(document.getElementById("practice-question-count") && document.getElementById("practice-question-count").value || 10);
    if (!count || count <= 0) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    var subject = document.getElementById("practice-subject-filter") && document.getElementById("practice-subject-filter").value || "all", label = button.textContent;
    button.disabled = true; button.textContent = "⏳ Loading question bank...";
    (subject === "all" ? loadAll() : loadSubject(subject)).then(function () {
      button.disabled = false; button.textContent = label;
      if (typeof button.onclick === "function") button.onclick.call(button, new Event("click"));
    }).catch(function (e) {
      button.disabled = false; button.textContent = label;
      alert("Question bank load nahi hua. Internet check karke subject dobara chunein.");
      console.warn("[bank-chunks] practice load fail:", e && e.message || e);
    });
  }, true);

export { loadSubject, loadAll, getIndex, chapterIndex, loadChosen };
