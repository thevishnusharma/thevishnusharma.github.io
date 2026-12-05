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

# v413 — Scan Sheet: lag, photo turant dikhana, startup (exam-manager.js / .css, index.html)
Kaaran (code se pakde):
 1) Captured photo ek <img> me aata tha jiska src heavy grading ke BAAD, canvas.toBlob (JPEG encode) se aata tha, magar img pehle hi unhide ho jaata tha
    -> beech me broken "Captured OMR scan" alt text dikhta tha aur photo der se aati thi.
 2) Lock hote hi bhaari kaam (warp+grade) usi frame me chalta tha, isliye screen par "photo li gayi" ka koi nishaan paint hi nahi hota tha.
 3) Warp ke do pass (re-fit) har baar poori 2000px photo ka getImageData (~21MB) dobara copy karte the.
 4) Camera start me torch-off (1.5s) aur autofocus (1.5s) ka intezaar video play se PEHLE hota tha; saath me video ka ▶ overlay dikhta tha.
 5) Chhote phone par stage screen se bada tha: neeche ke corner aur status text (kyun lock nahi ho raha) screen ke bahar kat jaate the.
Fix:
 - Lock ke turant baad frame canvas me dikhta hai (<1 frame), video pause, "📸 Photo le li" status; bhaari kaam paint ke BAAD (requestAnimationFrame+setTimeout).
 - Final marked photo bhi canvas se seedha (toBlob/img hata diya) — broken image kabhi nahi.
 - Warp ka pixel data ek baar padhkar dono pass me reuse (result bit-for-bit same, accuracy same).
 - Camera: video turant play, torch/autofocus background me. ▶ overlay CSS se band.
 - Phone par stage screen me fit; lamba description chhupa.
 - Console me "[SCAN-TIMING ms]" breakdown (lock→photo, warp, grade, draw) — agar phir bhi dheema ho to ye numbers bhejna.
 Existing unit tests (scan/omr/warp) sab PASS.
