# ऐप को वापस ठीक करने का पैकेज

इस ज़िप में सिर्फ़ एक फ़ाइल है: `app-config.js`। इसे रिपो की जड़ (root) में पुरानी `app-config.js` की जगह रखें।
इसमें `anonymousAuth: true` है, यानी बेनामी sign-in चालू है।

## करने के चरण
1. GitHub -> "Add file" -> "Upload files" -> `app-config.js` रिपो की जड़ में डालकर Commit करें।
2. Firebase Console -> Firestore Database -> Data -> `config` -> `privacy` खोलें।
   `anonLockdown` को `false` कर दें (या उस field को हटा दें)।
3. ऐप को Ctrl+Shift+R से रीफ्रेश करें। Register पेज पर institute सूची दिखनी चाहिए, और student login चलना चाहिए।

अगर login अब भी "Mobile number ya password galat hai" बताए, तो वह इस बदलाव से नहीं, Worker की जाँच से आ रहा है।
उस student का पासवर्ड रीसेट करें।

बाकी फ़ाइलें (`firestore.rules`, `_headers`, `firebase-config.js`, `server-auth.js`, `tests/...`) जो आप पहले अपलोड कर चुके हैं, वैसी ही रहेंगी।
