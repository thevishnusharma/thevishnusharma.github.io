# v451 — Root fixes
1. Settings > App & Data > Check for updates (admin + student): live GitHub check (live-update.js). app-version.json, fail ho to GitHub Releases. Result card + "Download APK".
2. Batch Admin ☰: push-menu.css ne .bm-burger ko display:none!important kar rakha tha -> hata diya; click = slide menu (PushMenu.open).
3. Tests & Papers (aur baaki admin pages) ☰: pehle "More" page kholta tha -> ab slide menu.
4. OMR card: goAdmin("omr") ab __examgrOpenRegSafe() nahi chalata (Registration & Admit Card) -> seedha "Your exams" (Exam Manager) screen.
5. Admin ID Card section hamesha ke liye hata (Profile page + purana admin card hidden). Hidden DOM handlers ke liye rehta hai.
6. Admin profile photo: Settings header avatar aur Profile page avatar par click -> photo lagao; wahi photo dono jagah dikhti hai. Naam badalne ka button Profile page par.

# v452 — Attendance location (radius) ROOT FIX
Problem: student ke phone me "Location mil gayi ✔" dikhta tha aur scanner khul jata tha, school ke radius ka koi check nahi hota tha
(client ko school ki lat/lng milti hi nahi; server 'pending' policy me bahar waalon ko bhi record bana deta tha).
Fix:
1. push-worker/worker.js: NAYA endpoint /attendance/geocheck — server school ki lat/lng se distance nikalta hai (students ko lat/lng kabhi nahi jaati).
2. attendance-v2-student.js: location milte hi geocheck; verified ho tabhi scanner khulta hai. Bahar ho / server error ho to scanner band (fail-closed). Distance + limit dikhta hai.
3. Server verify aur gate-scan: 'outside' aur 'school location set nahi' ab HAMESHA reject (policy 'pending' ho tab bhi). 'pending' sirf tab jab GPS permission/accuracy ki wajah se location verify hi na ho paye.
4. Bahut door + kharab accuracy ho to bhi 'outside' mana jata hai (accuracy ke bahane Pending nahi).
5. Tests update + naye tests (tests/unit/*).
DEPLOY: push-worker ko redeploy karna ZAROORI hai (cd push-worker && npx wrangler deploy) — warna naya app geocheck na milne par students ko block karega.
