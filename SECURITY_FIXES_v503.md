# Security fixes v503

निशान: ✅ इस बार ठीक किया | ☑️ कोड में पहले से मिला | ⚠️ अधूरा | 👤 आपको करना है

## लगाने का क्रम
1. 👤 Cloudflare > vishnupush Worker > Edit code > `push-worker/worker.js` पूरा paste करें > Deploy.
2. 👤 Firebase Console > Firestore > Rules > `firestore.rules` पूरा paste करें > Publish.
3. 👤 Zip repo के root में upload करें (commit message में [quiet] लिखें)।
4. 👤 जाँचें: student login, नया registration, test submit, file upload, admin password reset, question edit.
पुराने worker.js और rules की copy पहले रख लें, ताकि वापस जा सकें।

## इस बार के फिक्स (Worker)
- ✅ पुराने account (password students doc में, या सिर्फ़ PIN) पर दोबारा register करके कब्ज़ा करना बंद।
- ✅ बिना institute वाला admin किसी भी student का password reset कर सकता था: बंद।
- ✅ OTP-ज़रूरी admin बिना OTP के reset/delete कर सकता था: बंद।
- ✅ कोई भी institute admin सबका shared question bank बदल सकता था: अब सिर्फ़ Owner।
  (पुराना तरीका: variable BANK_ADMIN_PUBLISH=1)
- ✅ हर IP पर प्रति मिनट सीमा (memory में, Cloudflare के हर server पर अलग गिनती)।
- ✅ Request body की सीमा, बिना Content-Length वाली पर भी।
- ✅ एक account पर एक साथ कई password/PIN कोशिश बंद; PIN पर 15 गलत कोशिश/दिन।
- ✅ अंदरूनी error message बाहर जाना बंद।
- ✅ File upload: exe/apk/html/js/svg आदि नाम और अंदर के signature से बंद; KV में हर टुकड़े पर जगह की जाँच।
- ✅ Test submit दोबारा भेजने पर duplicate result नहीं (attemptId न हो तब भी, 10 मिनट की खिड़की)।
- ✅ Google, Razorpay, email, Telegram calls पर timeout।

## Firestore rules
- ✅ दूसरे institute के admin का question बदलना बंद; अपने institute के admins पहले की तरह edit कर सकते हैं।
- ✅ Test का instituteId बदलकर दूसरे institute में डालना बंद।
- ✅ app_settings / appSettings अब सिर्फ़ Owner।
- ✅ Website enquiry के text fields पर size सीमा।
- ⚠️ जिन पुराने questions में createdBy नहीं है, उन्हें कोई भी admin अब भी बदल सकता है।

## और बदलाव
- ✅ question-generator का "Save to Bank" अब fail होने पर "Saved" नहीं दिखाता (login वाले रास्ते से लिखता है)।
- ✅ Packages: tar, grpc, undici, ws, basic-ftp, sharp, jsdom। Capacitor और Firebase के major version वही हैं।
- `scripts/patch-capacitor-tar.js` npm ci के बाद अपने आप चलता है; इसे और package.json, package-lock.json को साथ upload करें।

## बाद में जोड़ा
- Question bank पर login: नया app login token भेजता है। कुछ दिन बाद Cloudflare में variable `BANK_REQUIRE_LOGIN` = `1` लगाएँ। पुराने app static bank पर चलेंगे।
  repo की `question-bank/` फ़ाइलें फिर भी सबके लिए खुली रहेंगी।
- Batch की seat सीमा payment से पार हो तो Owner को alert।

## 5 बार की जाँच में मिली और ठीक की गई कमियाँ
- script.js और recover-bank.html bank पढ़ते समय login token नहीं भेजते थे।
- गैर-Owner admin का publish 403 के बाद बार-बार कोशिश करता।
- FCM errors में Google का अंदरूनी जवाब बाहर जाता था।
- 413 जवाब में गलत request object इस्तेमाल होता था।
ध्यान दें: admin अब .html, .js, .svg, .apk, .exe, .sh जैसी फ़ाइलें upload नहीं कर पाएंगे (PDF, photo, video, Office, zip चलेंगी)।

## वीडियो और PDF की पूरी सूची
| चीज़ | स्थिति |
|---|---|
| Rate limiting | ✅ (पहले login/OTP पर था, अब सब पर) |
| Input validation | ☑️ Worker; ✅ enquiry |
| Authentication ≠ Authorization, IDOR, Broken access control | ✅ ऊपर वाले |
| Secrets | ☑️ secret scan पास; git history zip में नहीं थी, जाँच नहीं हुई |
| File upload | ✅ |
| Error / data leakage | ✅ error; ⚠️ /bank बिना login जवाब सहित खुला है |
| XSS | ☑️ safe-html.js + tests; CSP meta tag पहले से लागू (inline script की छूट के साथ) |
| Duplicate / replay, race | ✅ test submit; ☑️ payment apply; ⚠️ batch की seat सीमा एक साथ payment में पार हो सकती है |
| Long password | ☑️ लंबाई सीमा, PBKDF2 |
| DoS | ✅ ऊपर |
| DDoS | 👤 Cloudflare WAF / rate-limit rule; GitHub Pages का अपना बचाव |
| Access / refresh token | ☑️ Firebase (1 घंटा, अपने आप refresh)। 15 मिनट और httpOnly cookie इस ढाँचे में नहीं हो सकता |
| Caching | ☑️ |
| Load balancing, replication | ☑️ Cloudflare/Firestore खुद करते हैं |
| Database / backend architecture | ☑️ कोई बदलाव नहीं |
| अलग environments | 👤 दूसरा Firebase project + दूसरा Worker चाहिए। नहीं बना |
| SQL / NoSQL injection | ☑️ D1 में bind (जो हिस्सा देखा), ids पर regex |
| CSRF | लागू नहीं (cookie नहीं, Bearer token) |
| SSRF | ☑️ देखे गए code में user का URL fetch नहीं होता |
| Payment manipulation, webhook | ☑️ रकम server तय करता है, signature जाँच; ✅ refund पर Owner को alert (Razorpay में refund.processed event चालू करें); access अपने आप बंद नहीं होता |
| CORS | ☑️ allowlist |
| Security headers | ☑️ CSP meta tag से लागू; ⚠️ बाकी headers GitHub Pages नहीं भेजता |
| AI / prompt injection | ☑️ AI prompts में निर्देश; पूरी गारंटी संभव नहीं |
| CI/CD | ✅ codeql.yml के actions commit पर pinned (यह फ़ाइल हाथ से बदलें) |
| Dependency vulnerabilities | ✅ critical/high शून्य। बाकी moderate: app के 4 (build tool में), dev के साथ कुल 19 |
| N+1, indexes, p95 latency | ✅ /pay/batch/mine के reads अब एक साथ; बाकी नापा नहीं |
| Logging / alerts | ☑️ error-reporter + owner alerts |
| Backup restore test, billing alerts | 👤 |

## जाँच कितनी हुई
- Unit tests Node 22 पर 90/90 पास; CI का unit job वाले commands पूरे पास।
- Node 20 पर npm ci, build-www, cap add, android-prepare, cap sync पास। नया android project पुराने से सिर्फ़ icon PNG में अलग (अधिकतम रंग फ़र्क 2/255)।
- Gradle APK compile यहाँ नहीं हो सकता (Android SDK download बंद)।
- Node 20 पर test_worker_reads_v236 पहले से fail है (node:sqlite), CI unit tests Node 22 पर चलते हैं।
- build-www की "SW registration block not found" चेतावनी पहले से है, बदली नहीं गई।
- Firestore rules emulator पर नहीं चले (यहाँ emulator download नहीं हो सकता)। GitHub CI चलाएगा, नतीजा देखें।
- Live site/Worker पर कुछ नहीं चलाया।
- onrender.com वाले backend का code zip में नहीं था, उसकी जाँच नहीं हुई।
- Apps Script (.gs) files और firestore/worker की हर एक line नहीं पढ़ी।
