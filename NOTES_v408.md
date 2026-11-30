# v408 — Permanent root fix: anonymous auth band ho tab bhi Institute data + Registration chale

## Asli wajah
Registration dropdown, login institute-picker aur branding `institutes` collection ko seedha Firestore se padhte the, aur wo padhna
`isSignedIn()` (= anonymous sign-in) par tika tha. Anonymous band / anonLockdown ON hote hi list khali, registration ke teeno Firestore steps
(institute check, join-code check, students doc) permission-denied.

## Kya badla
| File | Badlav |
|---|---|
| `push-worker/worker.js` | NAYA `GET /public/institutes` aur `GET /public/institute?id=` (login nahi chahiye, 60 sec edge-cache, sirf safe fields — join code / admin email / lastRegMobile kabhi nahi). `POST /student/register` ab optional `profile` leta hai: institute active/plan/limit/allowedClasses + Join Code (rate-limited) + `students/{key}` doc + `studentCount` — sab Worker me. Response me `profileSaved:true`. |
| `institute-public.js` (naya) | `SnapInstitutes`: list/get + localStorage cache (stale-while-revalidate: Registration kholte hi list turant, peeche se refresh). **Prefetch**: app khulte hi list + locked/pichhle institute ka branding; net wapas aate hi aur Login/Register tab dabate hi refresh. Firestore fallback sirf tab jab koi asli login ho. |
| `script.js` | `loadRegisterInstitutes` ab SnapInstitutes se (purana Firestore code `loadRegisterInstitutesLegacy` fallback). `registerStudent`: `anonymousAuth:false` (ya Firebase user na ho) par `SnapAuth.registerFull` se poora registration Worker par, phir auto-login. |
| `server-auth.js` | `registerFull`, `institutes()` ab public list use karta hai |
| `snap-key.js`, `branding.js` | login/forgot institute picker aur branding public data se (db/auth ke bina) |
| `app-config.js` | `anonymousAuth: false` |
| `firestore.rules` | `anonLockdown` ka **DEFAULT ON** (secretsLockdown jaisa pattern). Rollback: `config/privacy.anonLockdown = false` |
| `sw.js`, `index.html` | naya file cache/load, cache v408 |
| tests | `tests/unit/test_institute_public_v408.js`, rules tests me v408 default-ON cases |

## Deploy ORDER (galat order me registration tootega)
1. **Worker** deploy karein (`push-worker/worker.js`). Check: browser me `<worker-url>/public/institutes` kholne par JSON list aani chahiye.
2. **Frontend** push karein (GitHub Pages) + nayi APK. Purani APK me `anonymousAuth:true` bundled hai — wo Registration/institute list tab tak nahi chalegi jab tak update na kare (login kiye hue students par asar nahi).
3. **Firestore rules** publish karein.
4. **Firestore Console** → `config/privacy` → field `anonLockdown` = `true` set karein (ya field hata dein — default ON hai). Agar doc me `anonLockdown: false` likha hai to wo rollback maana jayega.
5. Test: logout → Register kholen → institute list aaye → naya student register ho → auto-login. Phir Firebase Console → Authentication → Anonymous provider band karein.

## Dhyan
- Join Code ab Worker me jaanchta hai (`instituteJoinCodes/{id}.code`), 8 galat koshish / ghanta / IP.
- Rules tests (emulator) aur Worker live me yahan chalaye nahi ja sake; unit tests chale.

## Security cross-check (v408, doosra round)
Jo theek paya gaya: anonymous sign-in ab sirf `firebase-config.js` me bacha hai aur `anonymousAuth:false` se skip hota hai; `isSignedIn()` par chalne wale sab rules (65 jagah) anonLockdown ke andar hain; Worker public data me join code / admin email / lastRegMobile nahi; branding me logo/rang regex se validate hote hain; institute naam escape hokar dikhte hain.
Jo is round me kasa gaya:
1. `studentSessions` rule `request.auth != null` par tha (lockdown bypass) -> `isSignedIn()`.
2. `storage.rules` batch-file read anonymous provider ko bhi deta tha -> anonymous band. (Storage ko Firestore ka lockdown nahi lagta; asli band = Console me Anonymous provider Disable.)
3. Public list me ab sirf naam / allowedClasses / requiresJoinCode; registration khula hai ya nahi Worker tay karta hai (plan, limit, count public nahi). Storage numbers public endpoint se hata diye; quota jaanch login wale raste par.
4. Public endpoints par cache-miss rate limit (90/ghanta/IP), join code par institute-wide limit (60/ghanta) bhi.
5. `scripts/verify-lockdown.js`: apne computer par `node scripts/verify-lockdown.js` — live Firestore/Auth/Worker bahar se jaanchta hai.
Abhi bhi khula (jaan-boojh kar nahi chhua, bade badlav): institutes doc har signed-in student padh sakta hai (usme lastRegMobile hota hai) — ilaaj: client ke direct reads Worker par le jana; `frontend_repo/` purani copy (v1.4.29) me puraana anonymous code hai — use deploy na karein ya alag se update karein.

## CI fix (test_anon_lockdown_v408.js)
Repo me pehle se `tests/unit/test_anon_lockdown_v408.js` tha jo ek khaas dhaancha maangta hai. Code ab usi dhaanche me hai (68/68 unit tests pass):
- `script.js`: `_fetchRegisterInstitutes(db)` (serverAuth ON => Worker list), `_registerViaWorker(x)` (register -> login -> session; join code + profile Worker ko; lost-response retry par login; OTP cancel / login fail par login panel, kabhi unauthenticated student screen nahi), `_guardStaleStudentSession()` (anonymousAuth:false par bina Firebase user ke purana student session saaf).
- `server-auth.js`: `register(mobile, pw, pin, inst, {joinCode, profile})`.
- `owner-ui.js`: Security Center me `anonLockdown` switch (default ON dikhta hai) + checkbox markup ka purana precedence bug theek (pehle baaki markup kat jata tha).
- `snap-key.js`: login/forgot picker `SnapAuth.institutes()` se.
