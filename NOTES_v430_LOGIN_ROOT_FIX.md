# v430 / build 446 — LOGIN ROOT FIX (dual auth)
Problem: Admin + Student ek hi Firebase Auth user-slot share karte the -> random logout.
Fix: Admin = [DEFAULT] app, Student = named app "student" (alag auth/persistence/Firestore).
- firebase-config.js: dual slots, role getters (vishnuFirebase.db/auth/authReady/storage), auth backup mirror, one-time student migration. Kill-switch: VS_CONFIG.dualAuth=false
- server-auth.js: student custom-token login student slot me (admin ke saath bhi), adminReset/adminDelete admin token se
- script.js: loginAdmin forces admin slot; forced-logout/logout admin slot hi sign-out karte hain; permission-denied par pehle token refresh + server check + 3 try (tab hi logout);
  _guardStaleStudentSession student slot par; naya _guardStaleAdminSession; role sync on flag change
- presence-ping.js: student touch student slot token
- sw.js cache v446, version.json build 446
