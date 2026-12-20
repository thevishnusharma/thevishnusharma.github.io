/* v467 — ASAAN HINDI ERROR: har alert ab "kya hua / kahan (kaun sa function) / kis institute ka / kyun hua / kya karein" ke saath jata hai.
   v168 — Silent Error Reporter (student/admin ko kuch nahi dikhta; owner ko automatic alert jata hai)
   Kya pakadta hai:
     - JS errors, unhandled promise errors, script/css load fail
     - Firestore/Firebase errors (permission-denied, quota/resource-exhausted, unavailable...)
     - Firebase SDK load na hona, bahut slow load (LCP/startup), login/save fail (VSAlert.report se)
   Alert Cloudflare Worker (/alert) par jata hai -> Worker owner ko push (FCM topic "owner_alerts") aur
   (optional) Telegram bhejta hai. Worker down/offline ho to alert phone me queue hota hai, baad me chala jata hai.
   Student ke liye koi toast/popup nahi. Ye file kabhi koi error throw nahi karti. */
(function () {
  "use strict";
  if (window.VSAlert) return;

  var Q_KEY = "vs_alert_q_v1", COOL_KEY = "vs_alert_cool_v1", SLOW_KEY = "vs_alert_slow_v1";
  var SESSION_MAX = 12, COOLDOWN_MS = 30 * 60 * 1000, QUEUE_MAX = 25;
  var sent = 0, booted = Date.now(), seenSession = {}, flushing = false;

  function cfg() { return window.VS_CONFIG || {}; }
  function url() {
    var c = cfg();
    return String(c.alertUrl || ((c.workerUrl || "https://vishnupush.thevishnusharmaapp.workers.dev") + "/alert"));
  }
  function ls(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {}
    return null;
  }
  function jget(k, d) { try { return JSON.parse(ls(k) || "null") || d; } catch (e) { return d; } }

  function platform() {
    try { var C = window.Capacitor; if (C && (C.isNativePlatform ? C.isNativePlatform() : C.platform && C.platform !== "web")) return "apk"; } catch (e) {}
    try { if (window.matchMedia && matchMedia("(display-mode: standalone)").matches) return "pwa"; } catch (e) {}
    return "web";
  }
  function role() {
    try {
      var a = typeof getAuth === "function" ? getAuth() : null, u = a && a.currentUser;
      if (u && !u.isAnonymous && u.email) return /thevishnusharmaapp@gmail\.com/i.test(u.email) ? "owner" : "admin";
    } catch (e) {}
    try { if (typeof getStudentSession === "function" && getStudentSession()) return "student"; } catch (e) {}
    return "guest";
  }
  function instituteId() {
    try { var s = typeof getStudentSession === "function" ? getStudentSession() : null; if (s && s.instituteId) return String(s.instituteId); } catch (e) {}
    try { if (typeof getCurrentAdminInstituteId === "function") { var i = getCurrentAdminInstituteId(); if (i) return String(i); } } catch (e) {}
    return "";
  }
  function screenName() {
    try {
      var ids = ["exam-screen", "solution-screen", "result-screen", "student-dashboard", "admin-dashboard", "login-screen"];
      for (var i = 0; i < ids.length; i++) { var el = document.getElementById(ids[i]); if (el && !el.classList.contains("hidden") && el.offsetParent !== null) return ids[i]; }
    } catch (e) {}
    return (location.hash || location.pathname || "").slice(0, 60);
  }
  function conn() { try { var c = navigator.connection; return c ? (c.effectiveType || "") + (c.downlink ? "/" + c.downlink + "Mbps" : "") : ""; } catch (e) { return ""; } }
  function scrub(v) {
    return String(v == null ? "" : v)
      .replace(/\bBearer\s+[A-Za-z0-9._~+/-]{10,}={0,2}/gi, "Bearer [redacted]")
      .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, "[token]")
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
      .replace(/(?:\+?91[\s().-]?)?[6-9]\d{9}\b/g, "[phone]")
      .replace(/([?&](?:token|access_token|refresh_token|id_token|key|api_key|email|mobile|phone|code|password|secret)=)[^&#\s]*/gi, "$1[redacted]")
      .replace(/\b(studentname|name)\s*[:=]\s*(?:"[^"]*"|'[^']*'|[^,;|]+)/gi, "$1=[redacted]")
      .replace(/\b(password|passcode|pin|token|access[_-]?token|refresh[_-]?token|id[_-]?token|api[_-]?key|authorization|secret|private[_-]?key|email|mobile|phone|answer)\s*[:=]\s*(?:"[^"]*"|'[^']*'|[^\s,;|]+)/gi, "$1=[redacted]");
  }
  function s(v, n) { return scrub(v).replace(/\s+/g, " ").slice(0, n); }

  function fingerprint(type, msg, src) { return s(type, 24) + "|" + s(msg, 100) + "|" + s(src, 80); }


  /* ===================== v467: ASAAN HINDI EXPLAIN LAYER ===================== */
  var ROLES = { student: "स्टूडेंट", admin: "एडमिन", owner: "ओनर", guest: "बिना-लॉगिन विज़िटर", system: "सिस्टम" };
  var PLATS = { apk: "Android ऐप", pwa: "इंस्टॉल की हुई वेब-ऐप", web: "ब्राउज़र (वेबसाइट)", worker: "सर्वर" };
  var SCREENS = { "exam-screen": "परीक्षा (टेस्ट) स्क्रीन", "solution-screen": "सॉल्यूशन स्क्रीन", "result-screen": "रिज़ल्ट स्क्रीन", "student-dashboard": "स्टूडेंट होम स्क्रीन", "admin-dashboard": "एडमिन पैनल", "login-screen": "लॉगिन स्क्रीन" };
  var lastRecaptchaAt = 0;

  function hostName() { try { return String(location.hostname || "").slice(0, 60); } catch (e) { return ""; } }

  /* message ke shuru ka timestamp "[2026-12-20T01:48:26.972Z]" hatao — warna har baar naya message lagta tha aur ek hi error 12 baar aata tha */
  function cleanMsg(m) {
    return String(m == null ? "" : m).replace(/^\s*\[\d{4}-\d\d-\d\dT[\d:.]+Z\]\s*/, "").replace(/\s+/g, " ").trim();
  }

  /* Institute ka NAAM (sirf id nahi) — student session, admin login ya branding se */
  function instituteName() {
    try { var s1 = typeof getStudentSession === "function" ? getStudentSession() : null; var n1 = s1 && (s1.instituteName || s1.instName || s1.institute); if (n1 && typeof n1 === "string") return String(n1); } catch (e) {}
    try { var n2 = ls("vishnu_admin_institute_name"); if (n2) return String(n2); } catch (e) {}
    try { if (window.VSBrand && VSBrand.rsf) { var n3 = VSBrand.rsf("name", ""); if (n3) return String(n3); } } catch (e) {}
    return "";
  }

  /* Stack se "kaun sa function + kaun si file:line" nikalna (app ki apni file ka pehla frame) */
  function fnFromStack(st) {
    try {
      var lines = String(st || "").split("\n");
      for (var i = 0; i < lines.length; i++) {
        var L = lines[i].trim(); if (!L || L.indexOf("error-reporter.js") >= 0 || /gstatic\.com|firebasejs|node_modules|offline-sync\.js/.test(L)) continue;
        var m = L.match(/^at\s+(?:async\s+)?(?:new\s+)?([^\s(]+)\s+\(.*?([^\/\s():]+\.(?:m?js|html))[^\/\s]*?:(\d+):\d+\)?$/) || L.match(/^([^@\s]*)@.*?([^\/\s():]+\.(?:m?js|html))[^\/\s]*?:(\d+):\d+$/) || L.match(/^at\s+.*?([^\/\s():]+\.(?:m?js|html))[^\/\s]*?:(\d+):\d+\)?$/);
        if (!m) continue;
        var nm, file, line;
        if (m.length === 4) { nm = m[1]; file = m[2]; line = m[3]; } else { nm = ""; file = m[1]; line = m[2]; }
        nm = String(nm || "").replace(/^(Object|Window|HTMLDocument|HTMLButtonElement|HTMLElement)\./, "").replace(/^<anonymous>$|^anonymous$/, "");
        return (nm ? nm + "()  " : "नाम-रहित फ़ंक्शन  ") + "· फ़ाइल " + file + " लाइन " + line;
      }
    } catch (e) {}
    return "";
  }
  function callSiteFn() { try { return fnFromStack(new Error().stack); } catch (e) { return ""; } }

  /* Har tarah ke error ko seedhi Hindi me samjhana. Return: {title, what, why, fix, fn, kind} */
  function explain(type, msg, x) {
    x = x || {}; msg = cleanMsg(msg);
    var host = hostName(), fn = x.fn || fnFromStack(x.stack) || "", ctx = String(x.ctx || ""), m, o;

    /* 1) App Check / reCAPTCHA */
    if (/appCheck\/recaptcha|recaptcha/i.test(msg) && /app-?check|recaptcha/i.test(msg)) {
      lastRecaptchaAt = Date.now();
      return { kind: "recaptcha", title: "सुरक्षा जाँच (reCAPTCHA) फेल हुई",
        what: "Google की सुरक्षा जाँच (Firebase App Check → reCAPTCHA) इस फोन/ब्राउज़र पर पास नहीं हो पाई, इसलिए ऐप सर्वर को अपना भरोसेमंद 'टोकन' नहीं दे सका। इस वजह से सेव/लोड कभी-कभी रुक सकता है।",
        why: "आम वजहें: (1) वेबसाइट का पता '" + (host || "?") + "' reCAPTCHA key की Allowed Domains लिस्ट में नहीं है; (2) key का टाइप (Enterprise/v3) ऐप की सेटिंग से मेल नहीं खाता; (3) फोन में ad-blocker/VPN/कमज़ोर नेट ने google.com/recaptcha को रोका; (4) बार-बार कोशिश पर Google ने कुछ देर रोक दिया।",
        fix: "डेवलपर: Google Cloud → Security → reCAPTCHA Enterprise → key में '" + (host || "वेबसाइट का domain") + "' जोड़ें, और Firebase Console → App Check → Web app में वही key देखें। अगर सिर्फ़ 1-2 फोन पर आए तो उनका नेट/ad-blocker कारण है — ऐप की गलती नहीं।",
        fn: fn || "startFirebaseAppCheck()  · फ़ाइल firebase-config.js" };
    }
    if (/appCheck\/(fetch-status-error|throttled|fetch-network-error|initial-throttle)/i.test(msg) || /app-?check/i.test(msg)) {
      return { kind: "appcheck", title: "Firebase App Check में दिक्कत",
        what: "ऐप को Firebase के App Check से सुरक्षा-टोकन नहीं मिला।",
        why: "Firebase Console में App Check का provider/key ठीक से रजिस्टर नहीं है, या Google ने बार-बार माँगने पर कुछ देर रोक लगाई, या फोन का इंटरनेट बीच में कटा।",
        fix: "डेवलपर: Firebase Console → App Check → Apps में इस Web/Android ऐप का provider और key जाँचें। कुछ देर बाद अपने आप ठीक हो सकता है।",
        fn: fn || "startFirebaseAppCheck()  · फ़ाइल firebase-config.js" };
    }

    /* 2) Firestore Write reject */
    if ((m = msg.match(/^Write reject:\s*(.+)$/i))) {
      var code = m[1].trim(), isPerm = /permission|insufficient/i.test(code);
      var op = (ctx.match(/op=(\w+)/) || [])[1] || "", path = (ctx.match(/path=([^\s;]+)/) || [])[1] || "";
      var opHi = { set: "सेव (set)", update: "अपडेट (update)", delete: "डिलीट (delete)", add: "नया डेटा जोड़ना (add)", commit: "एक साथ कई बदलाव सेव (batch)" }[op] || "सेव/अपडेट";
      return { kind: "write", title: isPerm ? "सेव/अपडेट को सर्वर ने रोका (अनुमति नहीं मिली)" : "सेव/अपडेट सर्वर ने स्वीकार नहीं किया",
        what: (ROLES[x.role] || "यूज़र") + " ने " + (path ? "'" + path + "' में " : "डेटाबेस में ") + opHi + " करना चाहा, पर Firebase ने मना कर दिया (कोड: " + code + ")। यह बदलाव सर्वर पर सेव नहीं हुआ।",
        why: isPerm ? "(1) लॉगिन टोकन पुराना/खत्म हो गया था — ऐप ने खुद नया टोकन लेने की कोशिश कर ली है; (2) गलत पहचान से लिखा गया (जैसे एडमिन लॉगिन में स्टूडेंट वाला काम); (3) App Check फेल होने पर सर्वर ने बिना-जाँच वाला अनुरोध रोका; (4) Firebase Rules में यह collection इस रोल के लिए खुली नहीं है।" : "सर्वर ने डेटा गलत/अधूरा या बहुत बड़ा माना, या कोटा खत्म था।",
        fix: isPerm ? "अगर यही 'कहाँ' वाला path बार-बार आए तो firestore.rules में उस path पर " + (ROLES[x.role] || "इस रोल") + " को अनुमति दें। एक-दो बार आए तो खुद ठीक हो जाता है (दोबारा लॉगिन कर लें)।" : "फ़ाइल/डेटा का साइज़ और कोटा (Firebase Console → Usage) देखें।",
        fn: fn || "" };
    }

    /* 3) CSS/JS file load */
    if ((m = msg.match(/^Load fail:\s*(\S+)/i))) {
      var file = String(m[1]).split(/[?#]/)[0].split("/").pop() || m[1];
      return { kind: "load", title: "ऐप की एक फ़ाइल लोड नहीं हुई",
        what: "फ़ाइल '" + file + "' दो बार कोशिश के बाद भी लोड नहीं हुई, इसलिए स्क्रीन का डिज़ाइन/कोई फ़ीचर अधूरा दिख सकता है।",
        why: "(1) ऐप का पुराना वर्शन — नई फ़ाइल का नाम/वर्शन उसके पास नहीं; (2) अपडेट के बीच इंटरनेट कटा या कैश अधूरा रहा; (3) APK बनाते समय यह फ़ाइल पैकेज में नहीं गई।",
        fix: "यूज़र: ऐप को पूरा बंद करके दोबारा खोलें / Play Store-App से अपडेट करें। डेवलपर: अगर नए वर्शन पर भी आए तो scripts/build-www.js में यह फ़ाइल जुड़ी है या नहीं जाँचें।",
        fn: "पेज लोड के समय <link>/<script> टैग" };
    }

    /* 4) Quota */
    if (/resource-exhausted|quota|exceeded/i.test(msg)) {
      return { kind: "quota", title: "Firebase की मुफ़्त सीमा (Quota) पूरी हो गई",
        what: "आज का Firebase का पढ़ने/लिखने का कोटा खत्म हो गया है, इसलिए नया डेटा लोड/सेव नहीं होगा।",
        why: "बहुत ज़्यादा यूज़र/रीड्स, या कोई लूप बार-बार डेटा पढ़ रहा है।",
        fix: "Firebase Console → Usage में देखें कौन सा कोटा भरा है; ज़रूरत हो तो Blaze प्लान लें। कोटा रात को रीसेट होता है।", fn: fn };
    }

    /* 5) Firestore read permission */
    if (/permission-denied|Missing or insufficient permissions/i.test(msg)) {
      return { kind: "read", title: "डेटा पढ़ने की अनुमति नहीं मिली",
        what: (ROLES[x.role] || "यूज़र") + " को कुछ डेटा देखने/सुनने की अनुमति Firebase ने नहीं दी, इसलिए वह स्क्रीन खाली या अधूरी दिख सकती है।",
        why: "लॉगिन खत्म हो गया, या Rules में यह डेटा इस रोल के लिए खुला नहीं, या App Check फेल हुआ।",
        fix: "दोबारा लॉगिन करें। बार-बार आए तो firestore.rules में इस रोल की अनुमति जाँचें।", fn: fn };
    }

    /* 6) Health / slow */
    if (/Firebase SDK load nahi/i.test(msg)) return { kind: "health", title: "Firebase की फ़ाइल लोड नहीं हुई", what: "10 सेकंड बाद भी Firebase नहीं खुला — लॉगिन और डेटा बंद रहेंगे।", why: "इंटरनेट बहुत कमज़ोर, या gstatic.com/Google ब्लॉक है।", fix: "नेट बदलकर दोबारा खोलें। कई यूज़र पर आए तो Google की सेवा या firebase-config देखें।", fn: "Health check  · फ़ाइल error-reporter.js" };
    if (/Firebase initialize/i.test(msg)) return { kind: "health", title: "Firebase शुरू नहीं हो पाया", what: "Firebase की सेटिंग लोड हुई पर वह चालू (enabled) नहीं हुआ।", why: "firebase-config.js में गलती या ऐप फ़ाइलें अधूरी।", fix: "firebase-config.js और app-config.js जाँचें।", fn: "Health check  · फ़ाइल firebase-config.js" };
    if (/^Slow startup/i.test(msg)) return { kind: "slow", title: "ऐप खुलने में बहुत देर लगी", what: "ऐप को पहली स्क्रीन दिखाने में " + ((msg.match(/(\d+)ms/) || [])[1] || "?") + " ms लगे (10 सेकंड से ज़्यादा)।", why: "फोन का नेट धीमा या फोन पुराना/भरा हुआ।", fix: "आमतौर पर ऐप की गलती नहीं। कई यूज़र पर आए तो फ़ाइल साइज़ घटाएँ।", fn: "" };

    /* 7) cancelled */
    if (/^cancell?ed$/i.test(msg)) return { kind: "cancel", title: "एक चलता काम बीच में रद्द हुआ", what: "ब्राउज़र/ऐप ने एक चलता हुआ अनुरोध बीच में रोक दिया।", why: "यूज़र ने स्क्रीन बदल दी / ऐप बैकग्राउंड में गया / reCAPTCHA की जाँच बीच में रुकी।", fix: "अकेले आए तो अनदेखा करें। reCAPTCHA वाले एरर के साथ आए तो उसी का हल करें।", fn: fn };

    /* 8) JS errors */
    if (type === "js" || type === "promise") {
      var simple = "कोड चलते समय एक गलती आई";
      if (/Cannot read propert|undefined|null/i.test(msg)) simple = "कोड ने ऐसी चीज़ पढ़ने की कोशिश की जो उस समय मौजूद नहीं थी";
      else if (/is not a function/i.test(msg)) simple = "कोड ने ऐसा फ़ंक्शन चलाना चाहा जो मौजूद नहीं था";
      else if (/is not defined/i.test(msg)) simple = "कोड को एक ज़रूरी चीज़ (variable/फ़ाइल) मिली ही नहीं";
      return { kind: "bug", title: type === "js" ? "ऐप के कोड में गलती" : "एक बैकग्राउंड काम फेल हुआ",
        what: simple + "। तकनीकी संदेश: " + msg.slice(0, 120),
        why: "कोड में बग, या जो डेटा चाहिए था वह उस समय लोड नहीं हुआ था (धीमा नेट / अधूरी फ़ाइल)।",
        fix: "डेवलपर: नीचे दिए 'कौन सा फ़ंक्शन' वाली फ़ाइल-लाइन खोलकर जाँचें। एक ही एरर कई यूज़र पर आए तो तुरंत ठीक करें।", fn: fn };
    }

    /* 9) baaki type (login/save/security/firebase...) */
    var TT = { save: "डेटा सेव नहीं हुआ", login: "लॉगिन में समस्या", security: "सुरक्षा चेतावनी", firebase: "Firebase से जुड़ी समस्या", health: "ऐप की सेहत जाँच में समस्या", slow: "ऐप धीमा" };
    return { kind: "other", title: TT[type] || "ऐप में एक समस्या",
      what: "ऐप ने यह समस्या दर्ज की: " + msg.slice(0, 160),
      why: "सटीक वजह इस संदेश से साफ़ नहीं है; नीचे 'तकनीकी जानकारी' देखें।",
      fix: "डेवलपर: नीचे की तकनीकी जानकारी और फ़ंक्शन देखें; एक ही संदेश बार-बार आए तो जाँचें।", fn: fn };
  }

  var IGNORE = [
    /ResizeObserver loop/i, /^Script error\.?$/i, /chrome-extension:|moz-extension:|safari-extension:/i,
    /AbortError|The user aborted|The operation was aborted/i, /Non-Error promise rejection/i,
    /Failed to fetch|NetworkError|Load failed|network request failed/i,       // user ka internet — bug nahi
    /ServiceWorker|service worker/i, /play\(\) request was interrupted/i, /Notification permission/i,
    /Could not reach Cloud Firestore backend|Backend didn't respond within|operate in offline mode|client is offline/i,   // v200: user ke slow/toote internet ka SDK message — bug nahi
    /^(unavailable|deadline-exceeded):/i,
    /Failed to obtain primary lease/i, /Backfill Indexes/i                         // v177: Firestore multi-tab offline cache ka harmless warning (app ek se zyada tab/window me khula) — bug nahi
  ];
  function ignored(msg) { for (var i = 0; i < IGNORE.length; i++) if (IGNORE[i].test(msg)) return true; return false; }

  function severity(msg) {
    if (/resource-exhausted|quota|exceeded/i.test(msg)) return "critical";
    if (/permission-denied|Missing or insufficient permissions/i.test(msg)) return "error";
    if (/unavailable|deadline-exceeded/i.test(msg)) return "warn";
    return "error";
  }

  function build(type, msg, extra, sev) {
    var c = cfg(), x = extra || {}, r = role(), scr = screenName();
    var ex = explain(type, msg, { role: r, stack: x.stack, ctx: x.ctx, fn: x.fn });
    return {
      t: Date.now(), type: s(type, 24), sev: sev || (ex.kind === "cancel" ? "warn" : severity(msg)),
      msg: s(ex.title + " — " + ex.what, 300),                       /* purana worker bhi yahi dikhaye: seedhi Hindi line */
      title: s(ex.title, 80), what: s(ex.what, 300), why: s(ex.why, 340), fix: s(ex.fix, 340), fn: s(ex.fn, 160),
      raw: s(msg, 220), iname: s(instituteName(), 60), where: s(SCREENS[scr] || scr, 60),
      src: s(x.src, 160), stack: s(x.stack, 500),
      role: r, inst: s(instituteId(), 60), plat: platform(), screen: s(scr, 60),
      app: s(c.version || "", 12) + "/" + s(c.build || "", 8), net: conn(), online: navigator.onLine !== false,
      ua: s(navigator.userAgent, 140), up: Math.round((Date.now() - booted) / 1000), ctx: s(x.ctx, 160)
    };
  }

  function queue(a) {
    var q = jget(Q_KEY, []); q.push(a); if (q.length > QUEUE_MAX) q = q.slice(-QUEUE_MAX);
    ls(Q_KEY, JSON.stringify(q));
  }
  function post(a) {
    var body = JSON.stringify(a);
    try {
      return fetch(url(), { method: "POST", headers: { "Content-Type": "text/plain" }, body: body, keepalive: true, mode: "cors" })
        .then(function (r) { return r.ok; }).catch(function () { return false; });
    } catch (e) { return Promise.resolve(false); }
  }
  function flush() {
    if (flushing || navigator.onLine === false) return;
    var q = jget(Q_KEY, []); if (!q.length) return;
    flushing = true; ls(Q_KEY, "[]");
    var left = [];
    (function next(i) {
      if (i >= q.length) { flushing = false; if (left.length) { var cur = jget(Q_KEY, []); ls(Q_KEY, JSON.stringify(left.concat(cur).slice(-QUEUE_MAX))); } return; }
      post(q[i]).then(function (ok) { if (!ok) left.push(q[i]); setTimeout(function () { next(i + 1); }, 400); });
    })(0);
  }

  function report(type, msg, extra, sev) {
    try {
      msg = cleanMsg(s(msg, 400)); if (!msg || ignored(msg)) return;
      if (/^cancell?ed$/i.test(msg) && Date.now() - lastRecaptchaAt < 120000) return;   /* v467: reCAPTCHA fail ke saath aaya "cancelled" = wahi ek problem, alag alert nahi */
      var fp = fingerprint(type, msg, (extra && extra.src) || "") + "|" + s(extra && extra.ctx, 60);
      if (seenSession[fp]) { seenSession[fp]++; return; }
      seenSession[fp] = 1;
      if (sent >= SESSION_MAX) return;
      var cool = jget(COOL_KEY, {}), now = Date.now();
      if (cool[fp] && now - cool[fp] < COOLDOWN_MS) return;
      cool[fp] = now;
      var keys = Object.keys(cool); if (keys.length > 60) keys.sort(function (x, y) { return cool[x] - cool[y]; }).slice(0, keys.length - 60).forEach(function (k) { delete cool[k]; });
      ls(COOL_KEY, JSON.stringify(cool));
      sent++;
      var a = build(type, msg, extra, sev);
      if (a.online === false) { queue(a); return; }
      post(a).then(function (ok) { if (!ok) queue(a); });
    } catch (e) {}
  }

  window.VSAlert = { report: function (t, m, x, sv) { report(t, m, x, sv); }, flush: flush, explain: explain, callSiteFn: callSiteFn, instituteName: instituteName };

  /* ---- JS errors + resource load fail ---- */
  window.addEventListener("error", function (e) {
    try {
      if (e && e.target && e.target !== window && (e.target.src || e.target.href)) {            // script/css/img load fail
        var u = e.target.src || e.target.href;
        /* v200: sirf asli .js/.css file ka load fail (page-URL / image wagairah slow internet me fail hote hain — bug nahi) */
        if ((/^(https?:)?\/\/(www\.gstatic\.com|cdnjs\.cloudflare\.com|fonts\.)/.test(u) || u.indexOf(location.origin) === 0) && /\.(m?js|css)$/i.test(String(u).split(/[?#]/)[0])) {
          /* v467: pehle file dobara maango. Agar ab mil rahi hai to wo bas ek pal ka glitch tha (app band/update ke beech) — alert nahi. Sirf tab bhejo jab dobara bhi na mile. */
          var sevL = /firebase|script\.js|index\.html/i.test(u) ? "critical" : "warn", sendL = function () { report("resource", "Load fail: " + String(u).slice(0, 150), { src: u }, sevL); };
          if (navigator.onLine === false || (typeof document !== "undefined" && document.visibilityState === "hidden")) return;
          try { fetch(u, { cache: "no-store" }).then(function (r) { if (!(r && r.ok)) sendL(); }).catch(function () { if (navigator.onLine !== false) sendL(); }); } catch (e2) { sendL(); }
        }
        return;
      }
      var msg = (e && e.message) || "";
      report("js", msg, { src: (e.filename || "").split("/").pop() + ":" + (e.lineno || 0), stack: e.error && e.error.stack });
    } catch (x) {}
  }, true);

  window.addEventListener("unhandledrejection", function (e) {
    try {
      var r = e && e.reason, msg = r && (r.code ? r.code + ": " : "") + (r.message || r) || "";
      report("promise", msg, { stack: r && r.stack });
    } catch (x) {}
  });

  /* ---- Firebase/Firestore SDK console.error (listener errors yahin aate hain) ---- */
  try {
    var oe = console.error;
    console.error = function () {
      try {
        var a = Array.prototype.slice.call(arguments), m = a.map(function (x) { return x && x.message ? (x.code ? x.code + ": " : "") + x.message : typeof x === "string" ? x : ""; }).join(" ");
        if (/firestore|firebase|@firebase/i.test(m)) report("firebase", m);
      } catch (x) {}
      return oe.apply(console, arguments);
    };
  } catch (e) {}

  /* ---- Health: Firebase SDK / app boot ---- */
  window.addEventListener("load", function () {
    setTimeout(function () {
      try {
        if (typeof firebase === "undefined") report("health", "Firebase SDK load nahi hua (10s baad bhi)", {}, "critical");
        else if (!(window.vishnuFirebase && window.vishnuFirebase.enabled)) report("health", "Firebase initialize/enabled nahi hua (firebase-config)", {}, "critical");
      } catch (e) {}
    }, 10000);
    setTimeout(flush, 3000);
  });
  window.addEventListener("online", function () { setTimeout(flush, 1500); });

  /* ---- Slow startup (LCP) — din me ek baar per device, sirf agar 4s se zyada ---- */
  try {
    if (window.PerformanceObserver) {
      var lcp = 0;
      new PerformanceObserver(function (l) { var en = l.getEntries(), x = en[en.length - 1]; if (x) lcp = x.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
      var done = false, check = function () {
        if (done) return; done = true;
        try {
          var day = new Date().toISOString().slice(0, 10);
          if (lcp > 10000 && ls(SLOW_KEY) !== day) { ls(SLOW_KEY, day); report("slow", "Slow startup: LCP " + Math.round(lcp) + "ms", { ctx: "net=" + conn() }, "warn"); }
        } catch (e) {}
      };
      document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") check(); });
      setTimeout(check, 15000);
    }
  } catch (e) {}
})();
