# v409 — Security hardening: CSP / App Check / Firestore rules / PW pepper

## 1) Web hosting headers + CSP
Do hosting raaste, dono taiyaar:
- **Cloudflare Pages / Workers Assets**: repo root ki `_headers` file apne-aap padhi jaati hai.
- **Firebase Hosting**: `firebase.json` me `"source": "**"` wale headers.
- **GitHub Pages** (abhi ka `thevishnusharma.github.io`): custom headers support nahi karta — wahan sirf `<meta>` CSP chalti hai (reCAPTCHA ke liye `https://www.google.com` jod diya gaya). Asli HSTS/X-Frame-Options/frame-ancestors ke liye Cloudflare Pages par jayein (free): repo connect → build command khaali → output directory `/`.
  Naye domain ke liye Worker me Text var `EXTRA_ORIGINS` = `https://<aapka>.pages.dev` (comma se alag kar ke aur bhi) daalein, warna Worker login/register me "Origin allowed nahi hai" dega.

Headers: HSTS, nosniff, X-Frame-Options SAMEORIGIN + CSP `frame-ancestors 'self'`, Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy (camera/mic/location sirf apni site), COOP same-origin-allow-popups (Google login popup chalta rahe).
**Strict CSP abhi REPORT-ONLY** hai (`Content-Security-Policy-Report-Only`): `unsafe-eval` hata hua, `connect-src` sirf Firebase/Google/Worker/render/GitHub, `form-action` band. Browser kuch todta nahi, violations Worker ke `/csp-report` par aate hain → Cloudflare > Worker > Logs (Live) / `npx wrangler tail` me `[csp-report]` dekhein.
Promote: 1–2 hafte koi zaroori violation na dikhe to header ka naam `Content-Security-Policy-Report-Only` se `Content-Security-Policy` karein.
Baaki: `script-src` me `'unsafe-inline'` abhi rahega — index.html me ~147 inline `onclick=` handlers hain; unhe `addEventListener` me badalne ke baad hi hat sakta hai (alag, bada kaam).

## 2) App Check (web + APK)
APK: Play Integrity pehle se chalu. **Web ke liye** `app-config.js > appCheck.webSiteKey` khaali hai ⇒ web par App Check band.
1. Firebase Console > App Check > Apps > Web app > **reCAPTCHA v3** > site key banayein (public key).
2. `app-config.js` me `webSiteKey: "<site key>"` daalein, push karein.
3. Worker Text var `APPCHECK_MODE=monitor` → Logs me `ok` aane tak (1 hafta) → fir `enforce`.
4. Firebase Console > App Check > Firestore / Storage / Authentication > **Enforce** (jab nayi APK + web dono token bhej rahe hon).
Order: web key → monitor → APK update → enforce. (Pehle enforce karne par purani APK/web users ke requests band ho jayenge.)

## 3) Firestore rules (institute-level isolation)
- `institutes/{id}`: student sirf apne institute ka doc (Worker token claim `instituteId`), admin sirf apna, owner sab.  Switch: `config/privacy.instituteLockdown` (DEFAULT ON; sirf explicit `false` = purana).
- `anonLockdown` DEFAULT ON, `studentSessions` ab isSignedIn() ke peeche, Storage me anonymous read band.
Publish: Firebase Console > Firestore > Rules (aur Storage > Rules).

## 4) PW pepper
`node scripts/gen-pepper.js` → Cloudflare Worker me SECRET `PW_PEPPER` (backup zaroor). Detail: NOTES_v409_PASSWORDS.md.

## 5) CI
`ci.yml`: secret-scan + `npm audit` (production, high+) jod diye; `.github/dependabot.yml`: npm + GitHub Actions weekly updates.

## App Check — reCAPTCHA Enterprise key (Google Cloud > Security > Fraud Defense)
Agar key Google Cloud Console me bani hai (classic reCAPTCHA admin me nahi), to wo **Enterprise** key hai:
- Firebase Console > App Check > Apps > Web app > provider **reCAPTCHA Enterprise** > Key ID daalein (secret key nahi hoti).
- `app-config.js`: `webProvider: "enterprise"` (set hai) aur `webSiteKey: "<Key ID>"`.
- Check: browser console `window.vishnuFirebase.appCheckState` => `initialized:web-recaptcha-enterprise`.
- Key "Incomplete" dikhe to normal hai — jab site pehli baar token maangti hai tab complete hota hai.
- Free: 10,000 assessments / mahina. Zyada ho to billing chahiye; Firebase App Check > web app > token TTL badha kar (jaise 1 din) assessments kam karein. Enforce se pehle usage dekhein.
