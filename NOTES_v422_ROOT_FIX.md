# v422 — QA bot report (20 bots) ka root fix

## Asli wajah (symptom nahi)
1. **Worker 403 (BUG-001/002/029 → Test me 0 sawal, Start Test fail)**: `aiCallStudent()` hamesha `studentSessions/{uid}` doc maangta tha.
   Worker-verified login (custom token) me ye doc banta hi nahi (client `VSSession.establish` rules se reject + chupchaap fail).
   Token me `role:'student', mobile` Google-signed maujood tha (attendance Worker ye pehle se use karta hai, isliye wahi chalta tha).
   **Fix:** `push-worker/worker.js` — claims pehle, session doc sirf purane anonymous login ke liye.
2. **My Batches 48/48 fail (BUG-023)**: `VSSession.check()` sirf session doc dekhta tha. **Fix:** `student-session.js` — token claim se verified.
3. **Practice "Loading question bank..." 14-20s / blank (BUG-025/026/027/028/038/039)**: chapter list dikhane ke liye poora class-bank (7.5 MB, 7695 sawal) download+parse hota tha, bina timeout.
   **Fix:** manifest/Worker meta me chapter index (`chapters`), list turant; sawal sirf Start par aur sirf chune subjects ke chunk. `modules/bank-chunks.mjs`: fetch timeout + retry, `chapterIndex()`, `loadChosen()`. `practice-multi.js`: index se list, Retry button, Start par busy state.
4. **ai-call/settings 403 x571**: fail par har baar dobara. **Fix:** `ai-calls.js` — fail par 15 min backoff.
5. **Admit card "Loading..." 12s**: Firestore `.get()` unreachable par 10s+ atakta. **Fix:** `admit-card.js` — 5s timeout, cache par laut.
6. **server-grade.js**: 401/403 par fresh token ke saath 1 retry, 429/5xx/network par backoff.

## Deploy (zaroori order)
1. Worker: `push-worker/worker.js` deploy karo (Cloudflare). 2. Admin se question bank ek baar dubara publish/sync karo (Worker meta me `chapters` aa jayenge; tab tak static manifest ka chapters index chalta hai).
3. Web files push karo (build 422 / web 1.4.200).
