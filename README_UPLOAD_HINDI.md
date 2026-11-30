# समेकित सुरक्षा अपडेट: कहाँ क्या रखें

ज़िप का ढाँचा रिपो जैसा ही है। हर फ़ाइल रिपो में उसी जगह रखें (पुरानी बदल दें):

| ज़िप में | रिपो में कहाँ |
|---|---|
| `firestore.rules` | रिपो की जड़ (root) |
| `_headers` | रिपो की जड़ |
| `firebase-config.js` | रिपो की जड़ |
| `server-auth.js` | रिपो की जड़ |
| `app-config.js` | रिपो की जड़ |
| `tests/security-rules.test.js` | `tests/` फ़ोल्डर |

सावधानी: अगर आपने `app-config.js`, `firebase-config.js` या `server-auth.js` में हाल में कुछ बदला है, तो पूरी फ़ाइल बदलने की जगह नीचे वाली छोटी पंक्तियाँ ही हाथ से जोड़ें।
- `app-config.js` में `serverAuth: true,` से ठीक पहले जोड़ें: `anonymousAuth: true,`
- `firebase-config.js` में `signInStarted = true;` के ठीक बाद जोड़ें:
  `if (window.SNAP_CONFIG && window.SNAP_CONFIG.anonymousAuth === false) { unsubscribe(); resolve(null); return; }`
- `server-auth.js` की `afterLogout` में `a.signInAnonymously()` की जगह: `(window.SNAP_CONFIG && window.SNAP_CONFIG.anonymousAuth === false) ? null : a.signInAnonymously()`

## चरण 1: अपलोड और जाँच (इससे ऐप का व्यवहार नहीं बदलता)
1. GitHub पर "Add file" -> "Upload files" से फ़ाइलें डालें। `tests/` वाली फ़ाइल उसी फ़ोल्डर के अंदर।
2. Commit करें, Actions का "rules" जॉब पास होने दें। फेल हो तो स्क्रीनशॉट भेजें।
3. पास होने पर: `npx firebase deploy --only firestore:rules` (या Console -> Firestore -> Rules में चिपकाकर Publish)।
डिफ़ॉल्ट में सब पहले जैसा चलता है, क्योंकि नया बेनामी-ब्लॉक switch बंद है।

## चरण 2: App Check (आपको Console में करना है)
1. Firebase Console -> App Check -> Web app -> reCAPTCHA v3 की site key बनाएँ।
2. `app-config.js` में `appCheck.webSiteKey: ""` में वह key डालें और deploy करें।
3. एक-दो दिन Console में App Check की "verified requests" का प्रतिशत देखें। ज़्यादातर वैध दिखें तो Firestore और Storage पर "Enforce" चालू करें।
Worker में `APPCHECK_MODE` पहले निगरानी वाले मोड में रखें, फिर कड़ा करें।
Android ऐप के लिए अलग से Play Integrity provider चाहिए।

## चरण 3: बेनामी लॉगिन बंद करना (पूरी तरह जाँचकर)
1. Firebase Console -> Firestore -> `config/privacy` में `anonLockdown: true` लिखें। (रूल्स deploy होने के बाद)
2. अपने खाते से जाँचें: student लॉगिन, रजिस्ट्रेशन की institute सूची, admin लॉगिन, result देखना। कुछ टूटे तो `anonLockdown` को `false` कर दें। रूल्स दोबारा deploy नहीं करने पड़ते।
3. सब ठीक चले तो `app-config.js` में `anonymousAuth: false` करें और deploy करें।
4. सबसे आख़िर में Console -> Authentication -> Sign-in method -> Anonymous बंद करें।
ध्यान: ऐप शुरू होते ही anonymous लॉगिन का इस्तेमाल करता है। पहले यह साबित कर लें कि बिना उसके भी लॉगिन स्क्रीन चलती है, फिर ही चरण 3.3 और 3.4।

## क्या-क्या बदला
- `firestore.rules`: `studentRecords` create सस्ता और admin के लिए institute-जाँच। साथ में `anonLockdown` switch (बंद रहता है)।
- `tests/security-rules.test.js`: result और बेनामी-ब्लॉक के टेस्ट।
- `firebase-config.js`, `server-auth.js`, `app-config.js`: `anonymousAuth` flag, जिसका डिफ़ॉल्ट `true` है।
- `_headers`: nosniff, Referrer-Policy, X-Frame-Options, HSTS, COOP, `frame-ancestors`। यह सिर्फ़ Cloudflare Pages पर चलता है।
