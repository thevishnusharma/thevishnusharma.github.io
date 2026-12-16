# DPDP 8-point checklist — app ki sthiti (30 Nov 2026)

Ye legal advice nahi hai. Poori DPDP Rules ki zimmedariyan 13 May 2027 se lagu hongi; lawyer/CA se check karwayein.

| # | Point | Sthiti | Kya baaki / aapko karna hai |
|---|---|---|---|
| 1 | Privacy policy (kaunsa data, kyon, kitne din, kisse) | Likhi (privacy.html v2) | Inactive account 180 din baad auto-delete (v426, Worker retentionSweep). Provider backups ki avadhi abhi likhni baaki |
| 2 | Consent (pehle se tick nahi, waapas lena aasaan) | Tick khali hai, version+time record hota hai; waapas lene ka rasta (delete / grievance page) joda | Location/notification alag in-app consent nahi (phone permission par chalta hai) |
| 3 | Grievance officer, tay samay mein jawab | grievance.html + privacy/terms mein contact joda | `app-config.js` > `legal` mein naam, email, din (24 ghante / 15 din) confirm karein — wahi likhein jo nibha sakein |
| 4 | Cookies / tracking | Code mein analytics/ads/tracking nahi mila; policy mein likha | Google Fonts / cdnjs (IP jaata hai) policy mein bata diya; chahein to fonts khud host karein. Kabhi analytics jodein to Accept/Reject banner zaroori |
| 5 | Terms & Conditions | Pehle se tha; business details + fee/refund joda | Refund niti `legal.refundPolicy` mein bharein |
| 6 | Online bechte ho? (legal naam, pata, contact, return/refund) | App mein online payment nahi; sanchalak + contact block joda | `legal.address` (poora pata) abhi khaali hai — bharein |
| 7 | Bachchon ka data (18 se kam) | Policy + Terms mein kadaa niyam: institute (Fiduciary) parent ki verifiable sahmati le, na ho to account delete. Registration mein umar + parent naam/mobile (client + firestore.rules) | App abhi verify NAHI karta aur bina verify account ko rokta bhi nahi (koi 'pending approval' gate nahi). Technical gate banana baaki hai. Location tracking lawyer se poochhein |
| 0 | Bhumika (Fiduciary / Processor) | Privacy aur Terms mein likha: institute = Fiduciary, app = Processor | Institutes ke saath likhit data-processing agreement banwayein |
| 8 | Data security + leak par batana | HTTPS, institute-wise rules, hashed password pehle se; breach playbook: CERT-In 6 ghante, institute ko bina deri ke (docs/DATA_BREACH_PLAYBOOK.md) | NOTES_v403 ke 3 security switch default OFF hain (testsLockdown, requireVerifiedOwner/Admin) — test karke ON karein. App Check `webSiteKey` khaali hai. CSP mein `unsafe-inline`/`unsafe-eval` hai |
| + | Data delete karne ke niyam | delete-account.html + settings mein pehle se | Backups/exports ki avadhi tay karein |
