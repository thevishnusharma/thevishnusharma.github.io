# v409 — Password storage: 4-level architecture (diagram) ke hisaab se

| Level | Sthiti |
|---|---|
| 1 Plaintext | Kahin nahi. Password/PIN kabhi plain store/log/response me nahi (test: "never reveal"). |
| 2 Plain hash (MD5/SHA-256) | Sirf purane accounts me bacha tha (unsalted SHA-256). Pehle login par PBKDF2 me badal ke **delete** (DELETE_LEGACY_HASH default ON). Naya switch `LEGACY_HASH_LOGIN=0`: puraana SHA-256 login poori tarah band (sab migrate ho jayen tab). |
| 3 Salted | Har hash ke liye **naya random 16-byte salt** (`pbkdf2$iter$salt$hash`). Same password = alag hash (test). |
| 4 Slow hash | PBKDF2-HMAC-SHA256, iterations `PBKDF2_ITER` (default 30000). **Max 100000**: Cloudflare Workers ka WebCrypto isse upar chalta hi nahi — pehle clamp 600000 tha (agar koi 200000 set karta to sabka login band). Ab 100000 par clamp. Login par iteration / pepper upgrade apne-aap. |
| + Pepper (naya, optional) | Worker secret `PW_PEPPER` => `pbkdf2p$...` : PBKDF2(HMAC(pepper, secret), salt). Firestore akela leak ho to bhi 4-digit PIN offline crack nahi hota (10,000 possibilities par koi bhi hash dhimi nahi hoti — pepper hi asli bachav). |

## Recovery
Password kabhi dikhaya/bheja nahi jata. Student: PIN (+ email OTP agar on) -> **naya** password. Admin: student ka naya password set. Response sirf `{ok:true}`.

## bcrypt / Argon2 kyun nahi
Cloudflare Workers me bcrypt/Argon2 built-in nahi hain (sirf WebCrypto: PBKDF2). Argon2 ke liye WASM + build step + zyada CPU time chahiye (paid plan). PBKDF2-SHA256 + salt + pepper NIST-manya hai. Hash format versioned (`pbkdf2$`, `pbkdf2p$`) hai, isliye baad me `argon2id$...` bina breaking change jod sakte hain.

## Deploy
1. Worker deploy (push-worker/worker.js).
2. (Optional par salah) Cloudflare > Worker > Settings > Variables and Secrets > **Secret** `PW_PEPPER` = lamba random text (32+ akshar). ⚠️ Iski backup rakhein; badalne/hatane par peppered passwords verify nahi honge (tab sab ko PIN/admin reset chahiye).
3. Paid plan ho to `PBKDF2_ITER=100000`. Free plan par 30000 rehne dein (CPU limit).
4. Jab sab active students ek baar login kar chuke hon: `LEGACY_HASH_LOGIN=0`.
Note: pehle se bane PIN hash peppered tab banenge jab PIN dobara set/reset ho (login par PIN maujood nahi hota). Password hash login par turant upgrade.

---
# v409 (part 2) — CSP / App Check / institute isolation / CI
Poori guide: docs/SECURITY_HARDENING_v409.md. Naye scripts: `scripts/gen-pepper.js`, `scripts/verify-headers.js`.

## Legacy proofs (studentSecrets: lastLoginProof / pinProof)
Purane client flow ne `lastLoginProof = sha256(password)` aur `pinProof = sha256(PIN)` secrets doc me chhode the — plaintext ke barabar. Ab Worker inhe login / register / PIN-reset par delete karta hai (`LEGACY_SECRET_FIELDS`). Jin docs me abhi hain unme Firebase Console se dono fields haath se hata sakte hain (ya student ke agle login par apne-aap hatenge).
