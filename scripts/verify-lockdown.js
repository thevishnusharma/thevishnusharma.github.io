/* v408 — LIVE lockdown check (apne computer par): node scripts/verify-lockdown.js
   Bina login ke bahar se dekhta hai ki kya band hai aur public Worker kya dikha raha hai. Kuch likhta nahi (anonymous signUp ki koshish ko chhodkar — wo band hona chahiye). */
const fs = require("fs");
const cfg = fs.readFileSync("firebase-config.js", "utf8"), app = fs.readFileSync("app-config.js", "utf8");
const pick = (src, k) => (new RegExp(k + '\\s*:\\s*"([^"]+)"').exec(src) || [])[1];
const KEY = pick(cfg, "apiKey"), PID = pick(cfg, "projectId"), W = String(pick(app, "workerUrl") || "").replace(/\/+$/, "");
let bad = 0; const ok = (m) => console.log("  ✅", m), no = (m) => { bad++; console.log("  ❌", m); };
(async () => {
  console.log("Project:", PID, "| Worker:", W);
  console.log("\n1) Anonymous sign-in (Console me band hona chahiye)");
  let r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${KEY}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ returnSecureToken: true }) });
  let j = await r.json().catch(() => ({}));
  j.idToken ? no("Anonymous sign-in ABHI CHALU hai — Firebase Console > Authentication > Sign-in method > Anonymous > Disable") : ok("Anonymous sign-in band (" + ((j.error && j.error.message) || r.status) + ")");
  const anonToken = j.idToken || "";
  console.log("\n2) Firestore bina login (REST) — sab 403 aana chahiye");
  for (const path of ["institutes", "config/privacy", "students", "studentRecords", "tests"]) {
    r = await fetch(`https://firestore.googleapis.com/v1/projects/${PID}/databases/(default)/documents/${path}?pageSize=1`);
    r.status === 403 || r.status === 401 ? ok(path + " -> " + r.status) : no(path + " -> " + r.status + " (khula hai!)");
  }
  if (anonToken) {
    console.log("\n3) Anonymous token ke saath (jab tak provider chalu hai) — anonLockdown ON ho to 403");
    for (const path of ["institutes", "config/privacy", "studentSessions/x"]) {
      r = await fetch(`https://firestore.googleapis.com/v1/projects/${PID}/databases/(default)/documents/${path}?pageSize=1`, { headers: { Authorization: "Bearer " + anonToken } });
      r.status === 403 ? ok("anon " + path + " -> 403") : no("anon " + path + " -> " + r.status + " (anonLockdown OFF? config/privacy.anonLockdown dekhein)");
    }
  }
  console.log("\n4) Public Worker data — sirf safe fields");
  r = await fetch(W + "/public/institutes"); j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok) no("/public/institutes -> " + r.status); else {
    ok("/public/institutes -> " + (j.institutes || []).length + " institute");
    const banned = ["joinCode", "code", "lastRegMobile", "adminEmail", "email", "logoDataUrl", "storageUsedBytes", "storageLimitMB", "studentCount", "studentLimit", "planExpiresAt"];
    const leaks = new Set(); (j.institutes || []).forEach((i) => Object.keys(i).forEach((k) => banned.includes(k) && leaks.add(k)));
    leaks.size ? no("list me ye fields nahi hone chahiye: " + [...leaks].join(", ")) : ok("list me koi sensitive/fazool field nahi");
    const first = (j.institutes || [])[0];
    if (first) { const r2 = await fetch(W + "/public/institute?id=" + encodeURIComponent(first.id)), j2 = await r2.json().catch(() => ({})); const k2 = Object.keys((j2 && j2.institute) || {}); ["lastRegMobile", "storageUsedBytes", "storageLimitMB", "code"].some((x) => k2.includes(x)) ? no("single institute me storage/lastRegMobile/code dikh raha hai") : ok("single institute safe (" + k2.join(", ") + ")"); }
  }
  r = await fetch(W + "/public/institute?id=" + encodeURIComponent("../x")); r.status === 400 ? ok("galat id -> 400") : no("galat id -> " + r.status);
  console.log(bad ? `\n❌ ${bad} jagah dhyan chahiye` : "\n✅ Sab theek"); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
