# बेनामी (anonymous) session पूरी तरह बंद: अपलोड और चालू करने के चरण

अब ऐप बिना login के Firebase में कुछ नहीं पढ़ता/लिखता। Register, institute सूची, join-code जाँच और login सब **Worker** से चलते हैं।
`anonLockdown` अब rules में **डिफ़ॉल्ट रूप से ON (true)** है।

## ज़रूरी क्रम (उलटा न करें)
1. **Worker**: `push-worker/worker.js` को Cloudflare Worker में पहले की तरह deploy करें। (यही नया रजिस्ट्रेशन करता है। इसके बिना रजिस्ट्रेशन नहीं चलेगा।)
2. **वेबसाइट**: ज़िप की सारी फ़ाइलें रिपो में उसी जगह रखकर Commit करें। (`app-config.js` में अब `anonymousAuth: false` है।)
3. **जाँच** (नीचे की सूची) अपने खाते और एक नए नंबर से करें।
4. **Rules**: `firestore.rules` Publish करें। (`npx firebase deploy --only firestore:rules` या Console → Rules)
5. **Console → Firestore → `config` → `privacy`**: `anonLockdown` को `true` करें, या उस field को **हटा दें** (हटाने पर भी true माना जाता है)।
   अगर पहले पुरानी README के कहने पर `anonLockdown: false` लिखा था, तो उसे बदलना ज़रूरी है, वरना बंद ही रहेगा।
6. **सबसे आख़िर में**: Console → Authentication → Sign-in method → **Anonymous** को Disable करें।

## जाँच की सूची (चरण 3)
- Register पेज पर institute सूची दिखे।
- Join code वाले institute में गलत code पर "Incorrect Institute Join Code" आए, सही पर रजिस्ट्रेशन हो जाए और सीधे student स्क्रीन खुले।
- नया student login, logout, फिर दोबारा login।
- "Password भूल गए" (PIN से reset)।
- Admin और Owner login, result देखना।

## कुछ टूटे तो (तुरंत वापसी)
- Console → `config/privacy` → `anonLockdown: false`। Rules दोबारा deploy नहीं करने पड़ते।
- `app-config.js` में `anonymousAuth: true` करके Commit करें।

## ध्यान रखें
- **पुराने APK** (जो पुरानी फ़ाइलों के साथ बने थे) में रजिस्ट्रेशन नहीं चलेगा। नया APK बनाकर दें। वेबसाइट वाले users को अपने-आप नया ऐप मिल जाता है।
- Login से पहले institute का logo/ब्रांडिंग अब नहीं दिखेगी (login के बाद दिखेगी)। यह बेनामी बंद करने की क़ीमत है।
- Owner ऐप → Security Center में अब "Anonymous (bina-login) block" का switch भी है। (वहाँ पहले checkbox बनने में एक गलती थी, वह भी ठीक कर दी है।)
