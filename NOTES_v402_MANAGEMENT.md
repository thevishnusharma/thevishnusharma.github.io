# v402 — Institute Management (Fees, Enquiries, Timetable, Summary, Documents)

## Admin sidebar (7 purane + 5 naye)
Aaj ka Summary · Fees · Enquiries · Timetable · Documents (Parent report | Certificate | ID card)
Purani files/views waise hi hain. Sab kuch `institute-mgmt.js` me hai (SnapBatch.ext plugin).
Band karna ho: `SNAP_CONFIG.mgmt = false` (app-config.js).

## 3 files me chhota badlaav (poori file replace karni ho to attached files le lo)
1. index.html — `attendance-v2-student.js` ke neeche: `<script defer src="institute-mgmt.js?v=1"></script>`
2. sw.js — urlsToCache me `"/institute-mgmt.js"` jodo. (CACHE_NAME haath se mat badlo: zip upload par auto-extract build +1 aur stamp khud karta hai.)
3. firestore.rules — `match /batchSettings/{docId}` se pehle fees, leads, reports, timetable ke 4 match blocks.
   **Rules dobara Publish karein**, warna naye screens "permission denied" denge.

## Data (institutes/{id}/…)
fees/{mobile} · leads/{id} · timetable/{batchId} · reports/{mobile_YYYYMM}
Attendance sirf padhi jaati hai (attendanceStudents — attendance-v2.js ka data).

## Dhyan rakhein
- Fees sirf record hai (payment gateway nahi) — v401 ke faisle ke mutabik.
- WhatsApp: app message ke saath chat kholta hai, apne aap nahi bhejta.
- Parent ka number student doc ke `parentPhone` / `guardianMobile` se aata hai; na ho to poochta hai.
- Print/PDF: browser ka Print -> "Save as PDF".
