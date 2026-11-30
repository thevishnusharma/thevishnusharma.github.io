/* v408 — SnapInstitutes: institute ka PUBLIC data (registration dropdown, login picker, branding) bina login / bina anonymous-auth.
   Source: Worker  GET /public/institutes  aur  GET /public/institute?id=  (edge-cache 60 sec).
   Prefetch: app khulte hi list + (locked / pichhla) institute ka branding peeche se aa jata hai; localStorage me rehta hai,
   isliye Registration kholte hi list turant dikhti hai (stale-while-revalidate). Worker na mile to hi (aur sirf login hone par) Firestore fallback. */
(function () {
  "use strict";
  var LIST_KEY = "snap_pub_inst_list_v1", ONE_PFX = "snap_pub_inst_one_v1:", FRESH = 5 * 60 * 1000, STALE_OK = 7 * 24 * 3600 * 1000;
  var inflightList = null, inflightOne = {}, mem = null;
  function cfg() { return window.SNAP_CONFIG || {}; }
  function base() { return String(cfg().workerUrl || "").replace(/\/+$/, ""); }
  function jget(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function timeout(ms) { return typeof AbortController === "function" ? (function () { var c = new AbortController(); setTimeout(function () { try { c.abort(); } catch (e) {} }, ms); return c.signal; })() : undefined; }
  function getJson(path, ms) {
    var b = base(); if (!b) return Promise.reject(new Error("workerUrl missing"));
    return fetch(b + path, { method: "GET", cache: "no-store", signal: timeout(ms || 9000) }).then(function (r) {
      return r.json().then(function (j) { if (!r.ok || !j || j.ok === false) throw new Error((j && j.error) || ("HTTP " + r.status)); return j; });
    });
  }
  function firestoreFallback() {
    /* sirf tab jab koi login (student custom-token / admin / owner) maujood ho — anonymous ke bharose nahi */
    var vf = window.vishnuFirebase || {}, db = vf.db, a = vf.auth;
    if (!db || !a || !a.currentUser) return Promise.reject(new Error("no auth for firestore fallback"));
    return db.collection("institutes").where("active", "==", true).get().then(function (s) {
      return s.docs.map(function (d) { var x = d.data() || {}; x.id = d.id; if (x.logoDataUrl) delete x.logoDataUrl; return x; });
    });
  }
  /* cached list (turant, sync). null = kuch nahi */
  function cachedList() {
    if (mem && mem.list) return mem;
    var c = jget(LIST_KEY);
    if (c && Array.isArray(c.list) && Date.now() - (c.t || 0) < STALE_OK) { mem = c; return c; }
    return null;
  }
  function list(force) {
    var c = cachedList();
    if (c && !force && Date.now() - c.t < FRESH) return Promise.resolve(c.list);
    if (inflightList) return inflightList;
    inflightList = getJson("/public/institutes").then(function (j) { return j.institutes || []; })
      .catch(function () { return firestoreFallback(); })
      .then(function (arr) { mem = { t: Date.now(), list: arr }; jset(LIST_KEY, mem); inflightList = null; return arr; },
        function (err) { inflightList = null; if (c) return c.list; throw err; });
    return inflightList;
  }
  /* cached list turant + peeche se naya: cb(list, fromCache) 1 ya 2 baar chalta hai */
  function listSWR(cb, force) {
    var c = cachedList(); if (c) { try { cb(c.list, true); } catch (e) {} }
    return list(force || !!c).then(function (arr) { try { cb(arr, false); } catch (e) {} return arr; }, function (err) { if (!c) throw err; return c.list; });
  }
  function oneCached(id) { var c = jget(ONE_PFX + id); return c && Date.now() - (c.t || 0) < STALE_OK ? c : null; }
  function get(id, force) {
    id = String(id || ""); if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return Promise.resolve(null);
    var c = oneCached(id);
    if (c && !force && Date.now() - c.t < FRESH) return Promise.resolve(c.data);
    if (inflightOne[id]) return inflightOne[id];
    inflightOne[id] = getJson("/public/institute?id=" + encodeURIComponent(id)).then(function (j) {
      delete inflightOne[id];
      if (!j.exists || !j.institute) return c ? c.data : null;
      jset(ONE_PFX + id, { t: Date.now(), data: j.institute }); return j.institute;
    }, function () { delete inflightOne[id]; return c ? c.data : null; });
    return inflightOne[id];
  }
  function lockedId() {
    try { var k = window.SnapKey && SnapKey.preset && SnapKey.preset(); if (k) return k; } catch (e) {}
    try { return window.SNAP_LOCK_INSTITUTE || localStorage.getItem("snap_last_inst") || ""; } catch (e) { return ""; }
  }
  var started = false;
  function prefetch() {
    if (started) return; started = true;
    var go = function () { list().catch(function () {}); var id = lockedId(); if (id) get(id).catch(function () {}); };
    if (typeof requestIdleCallback === "function") requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 300);
  }
  window.SnapInstitutes = { list: list, listSWR: listSWR, cachedList: function () { var c = cachedList(); return c ? c.list : null; }, get: get, prefetch: prefetch };
  /* app khulte hi + net wapas aate hi + Registration/Login tab dabate hi */
  prefetch();
  window.addEventListener("online", function () { list(true).catch(function () {}); });
  document.addEventListener("click", function (e) { var t = e.target; if (t && t.id && /student-(login|register)-mode-btn/.test(t.id)) list().catch(function () {}); }, true);
})();
