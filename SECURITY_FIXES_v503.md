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
- ✅ दूसरे institute के admin का question बदलना बंद।
- ✅ Test का instituteId बदलकर दूसरे institute में डालना बंद।
- ✅ app_settings / appSettings अब सिर्फ़ Owner।
- ✅ Website enquiry के text fields पर size सीमा।
- ⚠️ जिन पुराने questions में createdBy नहीं है, उन्हें कोई भी admin अब भी बदल सकता है।

## वीडियो और PDF की पूरी सूची
| चीज़ | स्थिति |
|---|---|
| Rate limiting | ✅ (पहले login/OTP पर था, अब सब पर) |
| Input validation | ☑️ Worker; ✅ enquiry |
| Authentication ≠ Authorization, IDOR, Broken access control | ✅ ऊपर वाले |
| Secrets | ☑️ secret scan पास; git history zip में नहीं थी, जाँच नहीं हुई |
| File upload | ✅ |
| Error / data leakage | ✅ error; ⚠️ /bank बिना login जवाब सहित खुला है |
| XSS | ☑️ safe-html.js + tests; ⚠️ CSP सिर्फ़ Report-Only |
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
| Payment manipulation, webhook | ☑️ रकम server तय करता है, signature जाँच; ⚠️ refund संभालना नहीं है |
| CORS | ☑️ allowlist |
| Security headers | ⚠️ firebase.json / _headers में हैं, पर GitHub Pages इन्हें नहीं भेजता |
| AI / prompt injection | ☑️ AI prompts में निर्देश; पूरी गारंटी संभव नहीं |
| CI/CD | ☑️ inputs env से, मुख्य actions pinned; codeql.yml में version tags |
| Dependency vulnerabilities | ⚠️ lockfile के safe update किए; 18 बाकी (1 critical: tar, build tool), बड़ा upgrade चाहिए |
| N+1, indexes, p95 latency | ⚠️ नापा नहीं; /pay/batch/mine में loop के अंदर read है |
| Logging / alerts | ☑️ error-reporter + owner alerts |
| Backup restore test, billing alerts | 👤 |

## जाँच कितनी हुई
- Unit tests 87/87 पास। Secret scan, version sync, precache पास।
- Firestore rules emulator पर नहीं चले (यहाँ emulator download नहीं हो सकता)। GitHub CI चलाएगा, नतीजा देखें।
- Live site/Worker पर कुछ नहीं चलाया।
- onrender.com वाले backend का code zip में नहीं था, उसकी जाँच नहीं हुई।
- Apps Script (.gs) files और firestore/worker की हर एक line नहीं पढ़ी।
