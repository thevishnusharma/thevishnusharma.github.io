# v408 — anonymous sign-in poori tarah band
- app-config.js: anonymousAuth:false. firestore.rules: anonLockdown DEFAULT ON (sirf explicit `false` par OFF).
- Worker: /student/institutes ab registration ke fields deta hai (name, requiresJoinCode, allowedClasses, plan/limit/count; 30s cache). /student/register `profile` + `joinCode` ke saath poora registration karta hai: join-code jaanch (10 galat guess/ghanta/IP), institute active/plan/limit/class check, student doc (consent fields, minor ke liye guardian), studentCount atomic +1. Pehle se maujood student doc par 409 (account takeover nahi).
- script.js: _fetchRegisterInstitutes, _registerViaWorker (register -> login -> student screen), _guardStaleStudentSession. snap-key.js: login/forgot institute dropdown Worker se. server-auth.js: register(extra), institutes() cache.
- owner-ui.js: Security Center checkbox precedence bug theek (pehle checkbox bante hi nahi the) + anonLockdown switch.
- Tests: tests/unit/test_worker_student_auth.js (+6), test_anon_lockdown_v408.js (naya), security-rules.test.js (+4, Firebase emulator par CI me chalenge).
- Version 1.4.157 / build 379. Deploy ka kram: README_HINDI.md.
