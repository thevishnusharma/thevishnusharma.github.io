# v401 — Auto Attendance + Gate QR + Welcome notification

## Kya badla
- push-worker/worker.js : `/attendance/gate`, `/attendance/scan`, `/attendance/geo`, cron `attAutoTick`
- attendance-v2.js (admin) : Settings me "Auto Attendance + Gate QR" card, Gate QR dekhna/print/naya banana
- attendance-v2-student.js : Gate QR scan flow, Attendance tab me scan card, notification tap -> scanner, geofence bridge
- scripts/android-prepare.js + scripts/android-native/* : campus geofence plugin (Android app)
- tests/unit/test_att_auto_v401.js, test_att_gate_student_v401.js

## Setup (ek baar)
1. Worker deploy karein (push-worker/worker.js). Cloudflare > Worker > Triggers > Cron me `*/5 * * * *` bhi jodein (optional, final submit jaldi hota hai; 15-min wale par bhi chalta hai).
2. Admin > Attendance > Settings: school location set -> "Auto Attendance" ON -> pehle/baad ke minute -> Save.
3. "Gate QR dekhein / Print karein" -> print karke gate par lagayein.
4. Nayi APK build karein (GitHub Actions). Students ko app update + location "Allow all the time".

## Niyam
Window = class shuru - preMin ... class shuru + postMin. Shuru tak Present, uske baad Late, window ke baad band. Window ke baad cron session band karke Final Submit (jinhone scan nahi kiya = Absent; Pending Pending hi rahta hai).
Gate QR permanent hai (institute-wise). Leak ho to "Naya QR banayein".
Suraksha: GPS radius + login + ek class me ek baar + window. GPS spoof ka 100% ilaaj nahi.
Firestore naya top-level collection: `attAutoInst` (sirf worker likhta hai).
