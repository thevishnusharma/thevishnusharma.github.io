# v405 — DPDP compliance (reel ke 8 points)
- privacy.html v2: kaunsa data / kyon / kitne din / kisse share, consent waapas, cookies-tracking, bachche, adhikar, security+leak, shikayat adhikari.
- Naya grievance.html: officer ka contact, 6 request buttons (copy, sudhaar, delete, consent waapas, shikayat, leak) — email/WhatsApp pehle se likha.
- terms.html: sanchalak ki jankari + fee/refund. Registration par consent waapas lene ka link; Settings > Privacy me Shikayat button.
- app-config.js: `legal` block (naam, email, phone, din, address, refundPolicy) — pages yahin se bharte hain. privacyVersion/termsVersion = 2026-11-30-v2.
- sw.js cache + sitemap + check-precache me grievance.html. version 1.4.149 / build 371.
- Docs: docs/DPDP_CHECKLIST.md, docs/DATA_BREACH_PLAYBOOK.md.
- firestore.rules / registration schema NAHI badle.
Deploy: GitHub push (website). APK users ko ye pages nayi APK build ke baad milenge (bundled mode).

## v405b — umar + parent details
- Registration: Umar select (18+ / 18 se chhota). Chhota ho to Parent/Guardian naam + mobile zaroori. Student doc me `ageGroup`, `guardianName`, `guardianMobile`.
- firestore.rules badla (validRegistrationConsent). **Pehle rules publish karein, phir website/APK push** — warna nayi registration permission-denied degi. Puraane client chalte rahenge.
- version 1.4.150 / build 372.

## v405c — roles, kadaa bachche niyam, CERT-In, 24 ghante
- Privacy/Terms: institute = Data Fiduciary, app = Data Processor. Bachchon ke liye parent ki verifiable sahmati ka kadaa niyam (policy level).
- Breach: CERT-In ko 6 ghante, institute ko bina deri ke. Shikayat ki pushti 24 ghante (`legal.grievanceAckHours`).
- Version policy 2026-11-30-v3, app 1.4.151 / build 373. Technical 'pending approval' gate abhi nahi bana.

## v405d — Terms/Privacy Hindi + English
- Terms: dono bhashaon me Fiduciary/Processor, institute ki zimmedari, user ki zimmedari, tech kharabi me seemit zimmedari. Privacy me dono bhashaon ka saar. Policy 2026-11-30-v4, app 1.4.152 / build 374.
