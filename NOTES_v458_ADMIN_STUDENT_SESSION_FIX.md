# v458 (web) — Admin auto-logout + Course change permission-denied ROOT FIX
Root cause: slot (admin/student Firebase app) sirf "admin flag" se chuna jata tha. Admin login + Student view me student ka kaam (course change, profile, session check)
ADMIN identity se jata tha -> Firestore rule (sessMobile()==mobile) ne permission-denied diya; admin/student state ulajh jati thi.
Fix:
1. firebase-config.js: cur() — Student screen + student session => STUDENT slot. Admin screen / __vsForceRole => admin slot.
2. script.js: showMode sets window.__vsViewStudent; admin-only functions (_confirmAdminDenied, watchAdmin*, resolveCurrentAdminInstitute, checkAdminLoginBlock, ...) ab _adminDB()/_adminAuth() (hamesha admin slot).
3. script.js: _guardStaleAdminSession reload par admin user ke liye ~3s wait/retry (cold-start IndexedDB) — jhoothe "session expire" se bachav.
4. vs-shield.js: idle logout Student view me 4x limit; activity events badhe (click/input/pointermove/touchmove/focusin).
5. Debug: har admin logout ka kaaran localStorage "vs_admin_logout_why" me (console: localStorage.vs_admin_logout_why).
Tests: tests/unit/test_slot_view_v453.js. sw cache v458, build 458.

# v460 — Course change via Worker
Console diag: key=<instId>__<mobile>, token/allowedClasses theek, phir bhi Firestore rule permission-denied.
Fix: naya Worker endpoint POST /student/change-class (token verify + allowedClasses check, sirf classId/previousClassId/classChangedAt likhta hai).
Client (student-settings-pro.js) pehle Worker, 404/network par purana direct-write fallback. DEPLOY: cd push-worker && npx wrangler deploy
