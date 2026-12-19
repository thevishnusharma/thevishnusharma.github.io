# v451 — Root fixes
1. Settings > App & Data > Check for updates (admin + student): live GitHub check (live-update.js). app-version.json, fail ho to GitHub Releases. Result card + "Download APK".
2. Batch Admin ☰: push-menu.css ne .bm-burger ko display:none!important kar rakha tha -> hata diya; click = slide menu (PushMenu.open).
3. Tests & Papers (aur baaki admin pages) ☰: pehle "More" page kholta tha -> ab slide menu.
4. OMR card: goAdmin("omr") ab __examgrOpenRegSafe() nahi chalata (Registration & Admit Card) -> seedha "Your exams" (Exam Manager) screen.
5. Admin ID Card section hamesha ke liye hata (Profile page + purana admin card hidden). Hidden DOM handlers ke liye rehta hai.
6. Admin profile photo: Settings header avatar aur Profile page avatar par click -> photo lagao; wahi photo dono jagah dikhti hai. Naam badalne ka button Profile page par.
