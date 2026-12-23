# v470 — Razorpay सेटअप (हिंदी)

## पहले Test Mode में
1. Razorpay Dashboard (Test Mode) → API Keys → Key ID और Key Secret बनाएँ।
2. Cloudflare → Worker `vishnupush` → Settings → Variables and Secrets (तीनों **Secret**):
   `RZP_KEY_ID`, `RZP_KEY_SECRET`, `RZP_WEBHOOK_SECRET` (कोई लंबा पासवर्ड खुद बनाएँ)।
3. `push-worker/worker.js` deploy करें।
4. Razorpay → Webhooks → URL: `https://vishnupush.thevishnusharmaapp.workers.dev/pay/webhook`
   Secret: वही `RZP_WEBHOOK_SECRET`. Events: `payment.captured`, `subscription.charged`.
   साथ में `firestore.rules` भी deploy करें।
5. Payment capture "Automatic" रखें।
6. बाकी ऐप की फ़ाइलें GitHub पर upload करें। APK के लिए नया build बनाएँ।

## Route (बैच का पैसा एडमिन को)
1. Razorpay Support से Route चालू कराएँ।
2. Dashboard → Route → Linked Accounts में हर इंस्टीट्यूट का account बनाएँ (उसकी KYC + बैंक)।
3. Owner App → 💳 Razorpay → institute चुनें → `acc_...` ID डालें → Save.
4. एडमिन: Batch Edit → Batch Fee और Kist भरें।

## कहाँ क्या
- Expired लॉक स्क्रीन पर plan चुनकर payment (1 दिन = एक बार; महीना/साल = auto-renew का विकल्प)।
- Plan के दाम: Owner App → 💳 Razorpay (शुरू के ₹49 / ₹999 / ₹9999 सिर्फ़ उदाहरण हैं — बदलें)।
- Student: Available batch → "Khareedein"; किस्त: बैच स्क्रीन में ऊपर 💳।
- Admin: Batches → 💳 Payments.

## v472 — पैसे का बँटवारा (बैच payment): आपको पूरा 1%
Razorpay gateway 2% + 18% GST और Route 0.25% + GST कटने के बाद developer के पास 1% बचता है; बाकी institute admin को।
₹1000 पर: admin ≈ ₹963.55, आपके खाते में ≈ ₹36.45, उसमें से Razorpay ≈ ₹26.45, आपका ≈ ₹10।
Owner App में gateway % = **2** ही रखें (GST अपने आप जुड़ता है)।
कुछ तरीकों (जैसे EMI, international card, credit card on UPI) की फीस ज़्यादा है, तब आपका हिस्सा 1% से कम रहेगा।

## v471 — किस्त न भरने पर लॉक
- Batch Edit में "Do kist ke beech kitne din" (default 30)। पहली payment से गिनती।
- तारीख निकलते ही batch का content Firestore rules से बंद; किस्त भरते ही खुल जाता है।
- **`firestore.rules` deploy करना ज़रूरी है**, वरना लॉक नहीं लगेगा।
- Admin ने हाथ से enroll किए students (cash) पर लॉक नहीं लगता। लॉक हुए student को cash पर खोलना हो तो batch से हटाकर दोबारा जोड़ें।
- लॉक सिर्फ़ batch के content पर है; पूरे institute के सामान्य tests पर नहीं। फोन में पहले से save हुआ content कुछ देर दिख सकता है।

## अन्य
- Refund Razorpay Dashboard से (Route transfer reverse के साथ); ऐप में access हाथ से हटाएँ।
- असली Razorpay से और rules emulator पर जाँच अभी नहीं हुई — Test Mode में पूरा flow जाँचे बिना Live न करें।
