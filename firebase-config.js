/* Firebase client bootstrap. Firebase API configuration is public client
   metadata; access control belongs in Security Rules and App Check. */
var firebaseConfig = {
  apiKey: "AIzaSyDVRrxUJspk9-q3R_N5gQwTQf1uyzqu8K0",
  authDomain: "the-vishnu-sharma.firebaseapp.com",
  projectId: "the-vishnu-sharma",
  storageBucket: "the-vishnu-sharma.firebasestorage.app",
  messagingSenderId: "664674204531",
  appId: "1:664674204531:web:145e70cf59e49649156306",
  measurementId: "G-0K5JDMQ8NC"
};

window.vishnuFirebase = {
  db: null,
  storage: null,
  auth: null,
  enabled: false,
  authReady: null,
  appCheckReady: null,
  appCheckState: "off"
};

function startFirebaseAppCheck(appInst) {
  var config = (window.VS_CONFIG || {}).appCheck || {};
  if (!config.enabled) return Promise.resolve("disabled");

  var C = window.Capacitor;
  var native = false;
  try { native = !!(C && (C.isNativePlatform ? C.isNativePlatform() : C.platform && C.platform !== "web")); } catch (e) {}
  if (native && config.nativeEnabled && C && typeof C.nativePromise === "function") {
    if (window.__vsNativeAc) return window.__vsNativeAc;
    return window.__vsNativeAc = C.nativePromise("FirebaseAppCheck", "initialize", {
      isTokenAutoRefreshEnabled: config.tokenAutoRefresh !== false
    }).then(function () {
      window.vishnuFirebase.appCheckState = "initialized:android-play-integrity";
      return window.vishnuFirebase.appCheckState;
    }).catch(function (error) {
      window.vishnuFirebase.appCheckState = "native-init-failed";
      console.warn("Firebase App Check native initialization failed", error && error.message || error);
      return window.vishnuFirebase.appCheckState;
    });
  }

  var siteKey = String(config.webSiteKey || "").trim();
  if (siteKey && typeof firebase.appCheck === "function") {
    try {
      /* v409: key Google Cloud (reCAPTCHA Enterprise / "Fraud Defense") se bani ho to appCheck.webProvider = "enterprise"; purani classic v3 key ho to "v3" (default). */
      var enterprise = String(config.webProvider || "v3").toLowerCase() === "enterprise", arg = siteKey;
      if (enterprise) {
        if (typeof firebase.appCheck.ReCaptchaEnterpriseProvider !== "function") {
          window.vishnuFirebase.appCheckState = "web-enterprise-provider-missing";
          console.warn("Firebase App Check: ReCaptchaEnterpriseProvider is missing in this SDK build");
          return Promise.resolve(window.vishnuFirebase.appCheckState);
        }
        arg = new firebase.appCheck.ReCaptchaEnterpriseProvider(siteKey);
      }
      var activation = firebase.appCheck(appInst).activate(arg, config.tokenAutoRefresh !== false);
      return Promise.resolve(activation).then(function () {
        window.vishnuFirebase.appCheckState = enterprise ? "initialized:web-recaptcha-enterprise" : "initialized:web-recaptcha-v3";
        return window.vishnuFirebase.appCheckState;
      }).catch(function (error) {
        window.vishnuFirebase.appCheckState = "web-init-failed";
        console.warn("Firebase App Check web initialization failed", error && error.message || error);
        return window.vishnuFirebase.appCheckState;
      });
    } catch (error) {
      window.vishnuFirebase.appCheckState = "web-init-failed";
      console.warn("Firebase App Check web initialization failed", error && error.message || error);
      return Promise.resolve(window.vishnuFirebase.appCheckState);
    }
  }

  window.vishnuFirebase.appCheckState = native ? "native-plugin-unavailable" : "web-site-key-missing";
  console.warn("Firebase App Check is not activated:", window.vishnuFirebase.appCheckState);
  return Promise.resolve(window.vishnuFirebase.appCheckState);
}

/* v430 ROOT FIX (login/logout random problem):
   Pehle Admin (email) aur Student (custom token) DONO ek hi Firebase Auth user-slot me baithte the. Ek ka login doosre ko hata deta tha,
   isliye app band/khulne par kabhi admin, kabhi student, kabhi dono logout dikhte the.
   Ab DUAL AUTH: Admin = [DEFAULT] app (purane admin login, owner, question-generator sab waise hi chalte hain),
   Student = alag named app "student" (apni alag auth + Firestore + persistence). Dono ek saath login rehte hain, ek ka logout doosre ko nahi chhuta.
   Kill-switch: VS_CONFIG.dualAuth = false => bilkul purana single-app behaviour.
   Sirf main app (index.html) par dual hota hai; baaki pages (question-generator, owner-app, ...) pehle jaise default app par. */
try {
  if (typeof firebase !== "undefined") {
    if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
    var vf = window.vishnuFirebase;
    vf.appCheckReady = startFirebaseAppCheck();

    var dual = (function () {
      try {
        if ((window.VS_CONFIG || {}).dualAuth === false) return false;
        var last = (location.pathname.match(/\/([^\/]*)$/) || [0, ""])[1];
        return last === "" || last === "index.html" || !/\.html?$/i.test(last);
      } catch (e) { return false; }
    })();

    /* Auth user ka backup copy: Firebase khud IndexedDB me rakhta hai; kabhi WebView me IndexedDB cold-start par na khule to
       Firebase apne aap localStorage wali is copy se user restore kar leta hai (Firebase ka apna fallback format). */
    function mirrorAuth(auth, app) {
      var key = "firebase:authUser:" + firebaseConfig.apiKey + ":" + app.name;
      try {
        auth.onIdTokenChanged(function (u) {
          try {
            if (u && !u.isAnonymous) localStorage.setItem(key, JSON.stringify(u.toJSON()));
            else localStorage.removeItem(key);
          } catch (e) {}
        });
      } catch (e) {}
    }

    function makeAuthReady(auth, appCheckReady) {
      return new Promise(function (resolve) {
        var signInStarted = false, unsubscribe = function () {};
        unsubscribe = auth.onAuthStateChanged(function (user) {
          if (user) { unsubscribe(); resolve(user); return; }
          if (signInStarted) return;
          signInStarted = true;
          /* v406: VS_CONFIG.anonymousAuth === false => anonymous sign-in NAHI */
          if (window.VS_CONFIG && window.VS_CONFIG.anonymousAuth === false) { unsubscribe(); resolve(null); return; }
          Promise.resolve(appCheckReady).then(function () {
            return auth.signInAnonymously();
          }).catch(function (error) {
            console.warn("Anonymous sign-in failed (enable it in Firebase Console > Authentication)", error);
            unsubscribe(); resolve(null);
          });
        }, function (error) {
          console.warn("Firebase Auth state listener failed", error);
          unsubscribe(); resolve(null);
        });
      });
    }

    function firstState(auth) {
      return new Promise(function (resolve) {
        var un = function () {};
        try { un = auth.onAuthStateChanged(function (u) { try { un(); } catch (e) {} resolve(u || null); }, function () { resolve(null); }); }
        catch (e) { resolve(null); }
      });
    }

    function buildSlot(app, role, appCheckReady) {
      var slot = { app: app, role: role, db: null, storage: null, auth: null, authReady: null, appCheckReady: appCheckReady };
      slot.db = app.firestore();
      /* HYBRID MODE (own-backend.js) */
      try { if (window.VSOwnBackend) slot.db = window.VSOwnBackend.wrap(slot.db); } catch (e) { console.warn("own-backend wrap fail:", e); }
      /* v200: long-polling auto-detect */
      try { slot.db.settings({ experimentalAutoDetectLongPolling: true, merge: true }); } catch (error) { console.warn("Firestore long-polling setting skip", error && error.message); }
      try { slot.storage = app.storage(); } catch (error) { console.warn("Firebase Storage unavailable", error); }
      try {
        slot.db.enablePersistence({ synchronizeTabs: true }).catch(function (error) {
          console.warn("Firestore offline persistence enable nahi ho payi:", error && error.code);
        });
      } catch (error) { console.warn("Firestore offline persistence setup error", error); }
      try { slot.auth = app.auth(); mirrorAuth(slot.auth, app); } catch (error) { console.warn("Firebase Auth unavailable", error); }
      return slot;
    }

    var slots = {};
    slots.admin = buildSlot(firebase.app(), "admin", vf.appCheckReady);
    slots.admin.authReady = slots.admin.auth ? makeAuthReady(slots.admin.auth, vf.appCheckReady) : null;

    if (dual) {
      var sApp;
      try { sApp = firebase.app("student"); } catch (e) { sApp = firebase.initializeApp(firebaseConfig, "student"); }
      var sAc = startFirebaseAppCheck(sApp);
      slots.student = buildSlot(sApp, "student", sAc);
      if (slots.student.auth) {
        /* Ek-baar migration: purane version me student ka login default app me tha. Use student app me le jao taaki koi student dobara login na kare. */
        var MIG = "vs_dualauth_migrated_v1";
        var migrate = function () {
          var done = false; try { done = localStorage.getItem(MIG) === "1"; } catch (e) {}
          if (done) return Promise.resolve();
          return Promise.all([firstState(slots.admin.auth), firstState(slots.student.auth)]).then(function (r) {
            var du = r[0], su = r[1];
            try { localStorage.setItem(MIG, "1"); } catch (e) {}
            if (su || !du || du.isAnonymous || du.email) return;
            return slots.student.auth.updateCurrentUser(du).then(function () { return slots.admin.auth.signOut(); });
          }).catch(function (e) { console.warn("dual-auth migration skip", e && e.message || e); });
        };
        slots.student.authReady = migrate().then(function () { return makeAuthReady(slots.student.auth, sAc); });
      }
    } else {
      slots.student = slots.admin;
    }

    /* Role: admin flag ON => admin slot, warna student slot. Cached (hot path getDB() tez rahe). Login ke dauran __vsForceRole = "admin". */
    var role = "student";
    function syncRole() { try { role = localStorage.getItem("vishnu_admin_logged_in") === "true" ? "admin" : "student"; } catch (e) {} return role; }
    syncRole();
    try { window.addEventListener("storage", function (ev) { if (!ev || ev.key === null || ev.key === "vishnu_admin_logged_in") syncRole(); }); } catch (e) {}
    /* v453 ROOT FIX: pehle slot sirf "admin flag" se chunta tha. Admin login ke saath Student view kholne par student ka kaam
       (course change, profile, tests) bhi ADMIN identity se jata tha => rules ne permission-denied diya aur admin/student session ulajhte the.
       Ab: Student screen dikh rahi ho AUR student session maujood ho to STUDENT slot. Admin ke andar ke kaam (__vsForceRole / admin screen) pehle jaise admin slot. */
    function stuSess() { try { return !!localStorage.getItem("vishnu_student_session"); } catch (e) { return false; } }
    function cur() {
      var f = window.__vsForceRole;
      if (f) return slots[f] || slots.admin;
      var r = role;
      if (r === "admin" && dual && window.__vsViewStudent === true && stuSess()) r = "student";
      return slots[r] || slots.admin;
    }

    vf.apps = slots;
    vf.dual = dual;
    vf.syncRole = syncRole;
    vf.currentRole = function () { var c = cur(); return (c && c.role) || window.__vsForceRole || role; };
    ["db", "storage", "auth", "authReady"].forEach(function (k) {
      Object.defineProperty(vf, k, { configurable: true, enumerable: true, get: function () { var c = cur(); return (c && c[k]) || null; }, set: function () {} });
    });

    vf.enabled = true;
  }
} catch (error) { console.warn("Firebase unavailable", error); }

/* v239: App Check token Worker ko bhejna. Sirf apne Worker URL par, sirf POST/PUT/DELETE; pending har fetch bina chhede nikalti hai.
   Token 1.5 sec me na mile (ya App Check band ho) to request bina header ke chali jaati hai — app kabhi atakta nahi.
   Worker ka APPCHECK_MODE (off/monitor/enforce) decide karta hai ki header na hone par kya ho. Docs: docs/APP_CHECK.md */
(function () {
  var W = String((window.VS_CONFIG || {}).workerUrl || "").replace(/\/+$/, "");
  if (!W || typeof window.fetch !== "function" || window.__vsAcFetch) return;
  window.__vsAcFetch = true;
  var origFetch = window.fetch.bind(window), cached = "", cachedUntil = 0;

  function getAppCheckToken() {
    var vf = window.vishnuFirebase || {}, st = String(vf.appCheckState || "");
    if (st.indexOf("initialized:") !== 0) return Promise.resolve("");
    if (cached && Date.now() < cachedUntil) return Promise.resolve(cached);
    var p;
    try {
      if (st.indexOf("android") >= 0) {
        p = window.Capacitor.nativePromise("FirebaseAppCheck", "getToken", { forceRefresh: false }).then(function (r) { return r && r.token || ""; });
      } else {
        p = Promise.resolve(firebase.appCheck().getToken(false)).then(function (r) { return r && r.token || ""; });
      }
    } catch (e) { return Promise.resolve(""); }
    var timeout = new Promise(function (res) { setTimeout(function () { res(""); }, 1500); });
    return Promise.race([p.catch(function () { return ""; }), timeout]).then(function (t) {
      if (t) { cached = t; cachedUntil = Date.now() + 5 * 60 * 1000; }
      return t;
    });
  }

  window.fetch = function (input, init) {
    try {
      var url = typeof input === "string" ? input : (input && input.url) || "";
      var method = String((init && init.method) || (input && input.method) || "GET").toUpperCase();
      if (url.indexOf(W) === 0 && method !== "GET" && method !== "HEAD" && !(typeof input === "object" && input && input.url)) {
        return getAppCheckToken().then(function (t) {
          if (!t) return origFetch(input, init);
          var h = new Headers((init && init.headers) || {});
          h.set("X-Firebase-AppCheck", t);
          return origFetch(input, Object.assign({}, init, { headers: h }));
        });
      }
    } catch (e) {}
    return origFetch(input, init);
  };
})();
