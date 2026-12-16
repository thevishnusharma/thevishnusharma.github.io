/* v409 — PW_PEPPER banane ke liye: node scripts/gen-pepper.js
   Ek lamba random secret chhapta hai (kahin save nahi karta). Isse Cloudflare > Worker > Settings > Variables and Secrets > "Secret" me
   naam PW_PEPPER se daalein, aur ek password-manager / offline backup me bhi rakhein. ⚠️ Baad me badalna/hatana = peppered passwords verify nahi honge. */
const crypto = require("crypto");
console.log("\nPW_PEPPER =", crypto.randomBytes(36).toString("base64url"), "\n");
console.log("1) Cloudflare > Workers & Pages > (aapka worker) > Settings > Variables and Secrets > Add > Type: SECRET > Name: PW_PEPPER");
console.log("2) Value upar wali line (poora). Deploy dabayein.");
console.log("3) Backup alag jagah rakhein. Isse kabhi GitHub/chat me na bhejein.\n");
