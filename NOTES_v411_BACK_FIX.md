# v411 — Android Back button fix
1. Attendance / Classes (sac-ov) aur Question Reports (qra-ov) ab Back se band hote hain (overlay-back.js).
2. Top Performers (leaderboard) aur Solids Lab ab Back history me track hote hain (back-button-guard.js).
3. Students/More/Analysis page se koi section khola to Back wahi page wapas laata hai, seedha Home nahi (app-ui.js: vsAdminHome / vsStudentHome).
4. "Back to Dashboard" button ab phone ke Back jaisa chalta hai (history ek step peeche) — Back ke baad purana content dobara nahi aata.
5. Overlay band hote hi section ki history entry overlay wali entry ki jagah leti hai (replaceState) — bachi hui purani entry se Back atakta tha.
Deploy: sirf web files; APK dobara banane ki zaroorat nahi agar app site se load hota hai, warna nayi APK.
