NOTIFICATION FIX v2 — sab files repo ke SAME folder/path me replace karein (zip ka folder-structure wahi hai)

CHANGE
1) push-worker/worker.js   : class ki attendance window khulte hi cron batch ko push bhejta hai ("📍 Attendance shuru ho gayi"), ek hi baar. /attendance/geo ab campus-entry welcome ka text bhi deta hai.
2) AttGeofenceReceiver / AttGeofencePlugin (.tpl) : campus me aate hi welcome KISI BHI SAMAY (3 ghante me ek baar). Window khuli ho to class ke naam wala welcome + tap par scanner.
3) attendance-v2-student.js : permission fix, status card, dashboard par "Attendance chalu hai" bar, geofence baar-baar re-register nahi.
4) attendance-v2.js : teacher Start dabaye to bhi batch ko push.
5) native-push.js : auto-attendance push par tap -> seedha gate QR scanner.
6) sw.js v363, version.json build 363, index.html script ?v bump.

DEPLOY (is order me)
A) Cloudflare: worker.js deploy karein. Triggers -> Cron me */5 * * * * jodein (15 min wale ke saath). Bina iske push 15 min tak late ho sakta hai.
B) GitHub me files upload -> Actions se NAYI APK build (native code badla hai, purani APK me welcome fix nahi aayega).
C) Students: app update + Location "Allow all the time" + Notification Allow.
D) Admin: Settings me Auto Attendance ON, campus location, pre/post minutes, Welcome ON -> Save.
