# v467 — आसान हिंदी एरर + AI Bulk-Upload गाइड

## 1) Alerts अब आसान हिंदी में (error-reporter.js, offline-sync.js, owner-panel.js, push-worker/worker.js)
हर alert में अब: **क्या हुआ • कहाँ (कौन सा फ़ंक्शन/फ़ाइल:लाइन) • कौन सा इंस्टीट्यूट (नाम + id) • क्यों हुआ • क्या करें** + नीचे "तकनीकी जानकारी"।

### जो असली दिक्कतें ठीक हुईं
- **reCAPTCHA एरर 12 बार क्यों आता था:** message के आगे का timestamp `[2026-12-20T01:48:26Z]` हर बार नया होने से dedupe नहीं चलता था। अब timestamp हटाकर गिनते हैं → एक डिवाइस से 30 मिनट में सिर्फ़ **1 alert**। साथ में आने वाला `cancelled` उसी की वजह से है, इसलिए अलग alert नहीं बनता।
- **Write reject: permission-denied:** अब बताता है कौन सी collection (id छुपाकर, जैसे `students/{id}/progress`), कौन सा काम (set/update/delete/add/batch) और कौन सा function। साथ में ऐप चुपचाप **नया login-token ले लेता है** (5 मिनट में एक बार), जो इसकी सबसे आम वजह (पुराना token) ठीक करता है।
- **Load fail (styles.css / exam-flow-v2.css):** अब पहले फ़ाइल दोबारा माँगी जाती है; मिल गई तो alert नहीं (बस पल भर का glitch)। दोबारा भी न मिले तभी alert।

### आपको खुद करना है (कोड से नहीं हो सकता)
1. **Cloudflare Worker दोबारा deploy करें:** `push-worker/worker.js` (नई Hindi fields के लिए)। बिना deploy के भी alerts आएँगे, बस हिंदी लाइन `msg` में ही मिलेगी।
2. **reCAPTCHA की असली जड़:** Google Cloud → Security → reCAPTCHA Enterprise → आपकी key (`6LeVJzsu…`) → *Allowed domains* में वह वेबसाइट-पता जोड़ें जो alert में "क्यों हुआ" में दिखे। Firebase Console → App Check → Web app में वही key हो।

## 2) Bulk Upload में AI Guide
Admin → Bulk Upload → Format बॉक्स के नीचे: **AI Guide File Download (.txt)** + **AI के लिए Prompt (Copy)**।
Guide में: ऐप का सटीक format, Hindi (क)(ख)(ग)(घ) MCQ, English MCQ, Subjective, Math LaTeX नियम + cheat-sheet, चित्र/टेबल का तरीका, final checklist।

### इसी दौरान मिला और ठीक किया हुआ असली बग
Subject में "Math" हो और एक लाइन में दो सही LaTeX फ़ॉर्मूले के बीच हिंदी शब्द हो (`\(x\) और \(y\)`), तो ऐप उसे "टूटा" मानकर delimiter हटा देता था। अब सिर्फ़ तब सुधारता है जब **एक ही** `\( \)` के अंदर हिंदी हो। (inline/index-inline-07.js)

Test: `tests/unit/test_v467_readable_errors_and_bulk_guide.js`
