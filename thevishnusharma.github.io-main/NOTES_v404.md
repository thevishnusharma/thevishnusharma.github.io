# v404
1. firestore.rules: batch header read fix (access-call limit) + Teachers "permission denied" fix
2. Batches Live Classes + Timetable: Online / Offline mode, 7-day fixed weekly timing, Teacher-wise view
3. Auto Attendance: campus-entry geofence / "Allow all the time" / Welcome notification REMOVED.
   Now: class start - preMin pe batch ke students ko push -> tap -> app me gate flow (location prefetch -> QR scan).
   Timetable (offline) slots se bhi attendance window + push chalta hai.
Deploy: Worker (push-worker/worker.js) dobara deploy karein + Firestore rules publish + nayi APK (geofence plugin ab build me nahi judta).
Cloudflare Cron: */5 * * * * jodein taaki push preMin ke 5 min ke andar jaye.

4. Timetable -> roz apne aap: slot ek baar set karo (Roz 7 din ya jo din). Har din window khulte hi class card ban jata hai, push jaata hai
   (attendance shuru), class ke samay par offline class apne aap LIVE hoti hai aur khatam hone par COMPLETED.
   Online slot: card + push + attendance apne aap; YouTube link teacher Go Live par deta hai.
   Worker: attTtClassSync (push-worker/worker.js). Admin ne cancel ki hui class dobara nahi banti.
