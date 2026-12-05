# v411 — Android Back button fix
1. Attendance / Classes (sac-ov) aur Question Reports (qra-ov) ab Back se band hote hain (overlay-back.js).
2. Top Performers (leaderboard) aur Solids Lab ab Back history me track hote hain (back-button-guard.js).
3. Students/More/Analysis page se koi section khola to Back wahi page wapas laata hai, seedha Home nahi (app-ui.js: vsAdminHome / vsStudentHome).
4. "Back to Dashboard" button ab phone ke Back jaisa chalta hai (history ek step peeche) — Back ke baad purana content dobara nahi aata.
5. Overlay band hote hi section ki history entry overlay wali entry ki jagah leti hai (replaceState) — bachi hui purani entry se Back atakta tha.
Deploy: sirf web files; APK dobara banane ki zaroorat nahi agar app site se load hota hai, warna nayi APK.

# v412 — Slide menu "aadhi screen white/blank" ROOT FIX (push-menu.js / push-menu.css)
Kaaran: menu khulte waqt poora lamba #home-screen (Tests/Records/Top Performers jaise lambe pages) transform+clip-path+will-change se scale hota tha.
 1) Itni badi GPU layer Android WebView kabhi-kabhi rasterize nahi karta -> aadhi screen white.
 2) clip-path ka --pm-y/--pm-b menu khulte waqt ek baar nikalta tha; scroll ya page ki height badalte hi galat -> page clip hokar blank.
 3) Menu item chunne par kaam 320ms baad chalta tha jabki clip 440ms tak laga rehta tha -> beech me page badalne par blank.
Fix:
 - Menu ke dauran #home-screen screen-size fixed scroller ban jaata hai (scroll position scrollTop me), clip ab fixed inset(0) — scroll/height par nirbhar nahi.
 - Menu band hone par scroll wahin wapas (finishClose).
 - Menu item ka kaam ab menu poora band hone ke BAAD chalta hai.
 - Watchdog: koi bhi bachi hui transform/clip/fixed halat 1.2s me khud saaf.
