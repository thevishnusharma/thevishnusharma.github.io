/* Phase 4 — Server-verified student login (Cloudflare Worker). Default OFF: VS_CONFIG.serverAuth = false.
   ON hone par: login/register/PIN/reset Worker se hote hain (salted PBKDF2 + rate limit), Firebase custom token se sign-in. */
(function () {
  "use strict";
  function cfg() { return window.VS_CONFIG || {}; }
  try { var q = /[?&]serverauth=([01])/.exec(location.search); if (q) { q[1] === "1" ? localStorage.setItem("vs_server_auth", "1") : localStorage.removeItem("vs_server_auth"); } } catch (e) {}
  /* Test ke liye sirf apne phone par: app URL ke end me ?serverauth=1 lagayein (band karne ke liye ?serverauth=0). */
  function enabled() { var on = cfg().serverAuth === true; try { on = on || localStorage.getItem("vs_server_auth") === "1"; } catch (e) {} return on && !!cfg().workerUrl; }
  async function post(path, body) {
    var r, c = typeof AbortController !== "undefined" ? new AbortController() : null, t = c && setTimeout(function () { c.abort(); }, 30000);
    try { r = await fetch(String(cfg().workerUrl).replace(/\/+$/, "") + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: c ? c.signal : undefined }); }
    catch (e) { throw new Error("Internet/connection check karein."); }
    var j = {}; try { j = await r.json(); } catch (e) {}
    if (t) clearTimeout(t);
    if (!r.ok || !j.ok) { var er = new Error(j.error || ("Request fail (" + r.status + ")")); er.status = r.status; er.retryAfter = j.retryAfter; throw er; }
    return j;
  }
  async function postDelete(body) {
    for (var i = 0; i < 20; i++) {
      try { return await post("/student/delete-account", body); }
      catch (e) { if (e.status !== 503 || i === 19) throw e; await new Promise(function (resolve) { setTimeout(resolve, 250); }); }
    }
  }
  /* v330: bharosemand device ka token (email OTP 30 din tak dobara nahi). Key = institute + asli 10-digit mobile, taaki register (composite key) aur login (mobile) dono same device ko pehchanein. */
  function tdKey(inst, mobile) { return "vs_td:" + (inst || "") + ":" + String(mobile || "").slice(-10); }
  function getTd(inst, mobile) { try { return localStorage.getItem(tdKey(inst, mobile)) || ""; } catch (e) { return ""; } }
  function setTd(inst, mobile, v) { try { if (v) localStorage.setItem(tdKey(inst, mobile), v); } catch (e) {} }
  function needOtpUi() { if (!window.VSOtp) throw new Error("Email verification load nahi hui — page refresh karke dobara try karein."); }
  /* v430: student ka apna alag auth slot (dual auth). Admin ka alag: adminReset/adminDelete admin token se. */
  function apps() { var v = window.vishnuFirebase; return v && v.apps; }
  function auth() { var p = apps(); if (p && p.student && p.student.auth) return p.student.auth; return window.firebase && firebase.auth && firebase.auth(); }
  function adminAuth() { var p = apps(); if (p && p.admin && p.admin.auth) return p.admin.auth; return auth(); }
  async function idToken(asAdmin) { var a = asAdmin ? adminAuth() : auth(), u = a && a.currentUser; if (!u) throw new Error("Pehle login karein."); return u.getIdToken(); }
  window.VSAuth = {
    enabled: enabled,
    post: post,
    login: async function (mobile, password, instituteId) {
      var j = await post("/student/login", { mobile: mobile, password: password, instituteId: instituteId || undefined, deviceToken: getTd(instituteId, mobile) || undefined });
      if (j.otpRequired) {                         /* v330: email OTP (naya device / pehla login) */
        needOtpUi();
        j = await window.VSOtp.student(j, { post: post, purpose: "login" });
        if (j.deviceToken) setTd(instituteId, mobile, j.deviceToken);
      }
      /* Agar isi browser me Admin (email) login hai to usko replace NA karein (warna admin logout + "admin account nahi" alert aata hai). */
      var sa = auth(), p = apps(), separate = !!(p && p.student && p.admin && p.student !== p.admin), cu = sa && sa.currentUser;
      if (separate || !(cu && cu.email)) await sa.signInWithCustomToken(j.token);
      return j.student;
    },
    /* v408: extra = { joinCode, profile } => poora registration Worker par (institute/join-code/student doc/count). Key client ne pehle hi tay ki (composite ya mobile). */
    register: function (mobile, password, pin, instituteId, extra) { var b = { mobile: mobile, password: password, pin: pin, instituteId: instituteId || undefined }; if (extra && extra.profile) { b.profile = extra.profile; b.joinCode = extra.joinCode || undefined; b.composite = false; } return post("/student/register", b); },
    changeClass: async function (mobile, classId) { return post("/student/change-class", { idToken: await idToken(), mobile: mobile, classId: classId }); },
    setPin: async function (mobile, pin) { return post("/student/set-pin", { idToken: await idToken(), mobile: mobile, pin: pin }); },
    resetWithPin: async function (mobile, pin, newPassword, instituteId) {
      var body = { mobile: mobile, pin: pin, newPassword: newPassword, instituteId: instituteId || undefined };
      var j = await post("/student/reset-with-pin", body);
      if (j.otpRequired) {                         /* v330: email jura ho to password reset par bhi OTP */
        needOtpUi();
        var v = await window.VSOtp.student(j, { post: post, purpose: "reset" });
        j = await post("/student/reset-with-pin", Object.assign({}, body, { proof: v.proof }));
      }
      return j;
    },
    adminReset: async function (mobile, newPassword, resetPin) { return post("/student/admin-reset", { idToken: await idToken(true), mobile: mobile, newPassword: newPassword || "", resetPin: !!resetPin }); },
    institutes: async function () { if (window.VSInstitutes) { try { return await window.VSInstitutes.list(); } catch (e) {} } var j = await post("/student/institutes", {}); return j.institutes || []; },
    deleteMyAccount: function (mobile, confirmMobile, password, instituteId) { return postDelete({ mobile: mobile, confirmMobile: confirmMobile, password: password, instituteId: instituteId || undefined }); },
    adminDelete: async function (mobile, confirmMobile) { return postDelete({ idToken: await idToken(true), mobile: mobile, confirmMobile: confirmMobile }); },
    afterLogout: function () {
      try {
        var a = auth(), u = a && a.currentUser;
        if (u && !u.isAnonymous && !u.email) a.signOut().then(function () { return (window.VS_CONFIG && window.VS_CONFIG.anonymousAuth === false) ? null : a.signInAnonymously(); }).catch(function () {});
      } catch (e) {}
    }
  };
})();
