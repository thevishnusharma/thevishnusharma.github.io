/* ============================================================
   The Vishnu Sharma — APP CONFIG (Owner/Developer ek hi jagah se badle)
   Yahan jo likhoge wahi Student app aur Admin app dono ke
   Help & Support / About me dikhega. Khaali ("") chhodne par wo
   option apne aap chhup jata hai.
   ============================================================ */
window.VS_CONFIG = {
  appName: "The Vishnu Sharma",
  // HYBRID MODE: kuch collections free apne backend par. enabled:false = sab kuch Firebase par (kill-switch). enabled:true = chalu.
  ownBackend: {
    enabled: true,
    url: "https://thevishnusharma-backend.onrender.com",
    collections: ["questionBank", "deletedQuestions", "seedExclusions", "draftQuestions", "pdfDrafts"],
    persistCache: ["questionBank"]   // v250: in collections ki list device (IndexedDB) me save rehti hai; app khulne par sirf badle hue docs aate hain. [] = band (purana: har baar poora load)
  },
  bankAutoFix: false,  // v226 READS FIX: true karne par admin login par question-bank ki auto class-tag / chapter-merge / ID-migration chalti hai (har question par 2 reads+write+delete — bahut mehngi). Default false. Ek baar chalane ke liye console me: runBankAutoFixNow()
  adminIdleMinutes: 480,  // v463: admin idle auto-logout (minute). 0 = band. Pehle 30 min tha => "kuch der baad logout".
  anonymousAuth: false,  // v408: बेनामी (anonymous) sign-in बंद. Institute सूची/branding Worker के /public/institutes से और registration Worker के /student/register (profile) से चलते हैं. पुराना तरीका चाहिए तो true (और Firestore config/privacy.anonLockdown=false).
  serverAuth: true,    // Phase 4 (v326: ON): login/register/PIN Worker se (salted hash + rate limit). Worker + secrets deploy hone zaroori — docs/PHASE4_AUTH.md
  appCheck: {
    enabled: true,
    webProvider: "enterprise",   // v409: key Google Cloud > Security > Fraud Defense (reCAPTCHA Enterprise) se bani hai => "enterprise". Purani classic v3 key ho to "v3".
    webSiteKey: "6LeVJzsuAAAAAEIxFXrErBrUl2tcEwWCV6CiLlaJ",           // Firebase/Cloud me bani key ki ID (public site key) yahan daalein. Secret key kabhi nahi.
    nativeEnabled: true,
    tokenAutoRefresh: true
  },
  tagline: "Smart Practice • Better Result",
  version: "1.4.265",
  serverGrading: true,                                                // v375: score Worker me banta hai (false = purana phone-grading)
  workerUrl: "https://vishnupush.thevishnusharmaapp.workers.dev",   // Cloudflare Worker (bank + push + owner alerts)
  ownFiles: false,                                                    // DEPRECATED (v216): Cloudflare R2 "VSFiles" band hai aur rahega — file upload ab Google Drive se. Code abhi rakha hai, aage hatega.
  googleClientId: "664674204531-7in3b6378nludpsjoomt429ql22hl3ms.apps.googleusercontent.com",                                                 // <-- yahan Google OAuth Web Client ID daalein (DRIVE_SETUP_HINDI.md dekhein). Khaali = Drive upload band
  branding2: true,                                                    // v221: gehri branding — splash, login card, result sheet, print header, "Powered by". false = purana look (kill-switch)
  demo: true,                                                         // v220: Owner Panel "Demo Institute" (seed/reset). false = buttons chhup jate hain (kill-switch)
  onboarding: true,                                                   // v219: Owner Panel "Naya Institute" wizard + Drive status/banner. false = purana single form (kill-switch)
  multiInstitute: true,                                               // v325: true karne par ek hi mobile alag-alag institute me alag identity se register/login kar sakta hai (false = bilkul purana behaviour)
  instituteId: "",                                                    // v325: institute ka apna app/build ho to uska id yahan (login me institute auto); web par ?inst=<id> link se bhi
  driveVerifyRequired: true,                                          // v324: true karne par jab tak Owner Drive email verify na kare, us institute ka FILE upload/connect band (links/YouTube chalte rahenge). false = verify ho to enforce, na ho to purana behaviour
  driveRequired: false,                                               // v219: true karne par (aur googleClientId set hone par) Drive na jure institute ka FILE upload band; links/YouTube chalte rahenge
  catalog: true,                                                      // v218: batch ki list chhote catalog se (reads kam). false = purana tareeka (poore items padhna)
  youtubeLive: true,                                                  // v217: live class = YouTube embed (ytId). false = Phase 0 wala purana link-prompt (kill-switch)
  driveUpload: true,
  brandMark: true,                                                    // v233: har output (admit card, result sheet, paper print) par "Powered by The Vishnu Sharma" tag. Institute-wise chhupana: Owner Panel hidePoweredBy. false = sab jagah band
  registration: true,                                                 // v231: Test se pehle "Registration" (students + shuffled roll + admit card). false = band
  roster: true,                                                       // v230: Exam Manager me "Admit Card & Roster" + scan par roll-match/anomaly check. false = purana scan flow (kill-switch)
  admitCard: true,                                                    // v230: student dashboard par "Admit Card" card. false = card nahi dikhta (kill-switch)
  topperCard: true,                                                   // v223 Phase 5A: topper image card (Result Tools). false = tab chhup jata hai
  parentReport: true,                                                 // v223 Phase 5A: parent WhatsApp report (Result Tools). false = tab chhup jata hai
  antiCheat: true,                                                    // v223 Phase 5B: timed test me tab/app switch ginti (sirf record). false = band
  analytics: true,                                                    // v223 Phase 5B: admin analytics tab (Result Tools). false = tab chhup jata hai
  resultTools: true,                                                  // v223 Phase 5: Records hub ka "Result Tools" card. false = card nahi banta
  feeDue: true,                                                       // v223 Phase 5C: Batch Admin me "Fee Due" section. false = section nahi jurta
  dailyChallenge: true,                                               // v223 Phase 5D: student ka "Aaj ka Challenge" + revision card. false = card nahi dikhta
  githubRepo: "thevishnusharma/thevishnusharma.github.io",                   // Owner Panel ke "📱 APK" button ke liye
  webUrl: "https://thevishnusharma.github.io/",
  graceDays: 3,                                                       // plan expire ke baad itne din app chalta rehta hai (rules me bhi 3 din)
  plans: {                                                            // Owner Panel ke "Branding & Plan" ke preset — number aap badal sakte ho
    Free:    { studentLimit: 30,   storageLimitMB: 500 },
    Basic:   { studentLimit: 150,  storageLimitMB: 3000 },
    Pro:     { studentLimit: 500,  storageLimitMB: 10000 },
    Premium: { studentLimit: 2000, storageLimitMB: 30000 },
    Custom:  {}
  },
  appLock: true,                                                      // institute-APK / ?inst= link lock + "app band hai" screen (kill-switch)
  ownerAlertEmail: "thevishnusharmaapp@gmail.com",                         // is email se login par owner app me alerts ka push aata hai
  build: "504",
  ownerName: "Vishnu Sharma",
  supportPhone: "9525208263",
  supportWhatsapp: "9525208263",          // WhatsApp number (khaali = phone wala use hoga)
  supportEmail: "thevishnusharmaapp@gmail.com",
  supportHours: "Roz 10:00 AM – 7:00 PM",
  website: "https://thevishnusharma.github.io",
  // v405 DPDP: privacy / terms / grievance pages yahin se contact bharte hain. Khaali ("") = wo line page par nahi dikhti.
  legal: {
    businessName: "The Vishnu Sharma",
    address: "Vishnu Kumar Sharma, Station Road, Riga, Sitamarhi, Bihar - 843327",
    grievanceOfficer: "Vishnu Kumar Sharma",        // Shikayat adhikari ka naam
    grievanceEmail: "thevishnusharmaapp@gmail.com",
    grievancePhone: "9525208263",
    grievanceHours: "Roz 10:00 AM – 7:00 PM",
    grievanceAckHours: 24,                    // itne GHANTE mein shikayat mili ki pushti
    grievanceReplyDays: 15,                   // itne din mein jawab (sirf wahi likhein jo nibha sakein)
    refundPolicy: "Plan ka refund bache hue dino ke hisaab se (pro-rata) milta hai. Request thevishnusharmaapp@gmail.com par bhejein."
  },
  grievanceUrl: "/grievance.html",
  privacyUrl: "/privacy.html",            // Privacy Policy
  termsUrl: "/terms.html",                // Terms & Conditions
  privacyVersion: "2026-12-13-v5",
  termsVersion: "2026-12-13-v5",
  adminFaqs: [
    ["Naya test kaise banayein?", "Admin Dashboard → Tests → Naya Test. Questions Question Bank se chunein, time/marks set karein aur Publish karein."],
    ["Students ko notification kaise bhejein?", "Dashboard → 🔔 Notification. Title aur message likhkar 'Students ko bhejein' dabayein. App band hone par bhi students ko mil jata hai."],
    ["Student ka password bhool gaya?", "Records / Students list me us student ko chunkar Password Reset karein."],
    ["Nayi class ya subject kaise jodein?", "Owner se contact karein — class list institute ke hisaab se Owner Panel se set hoti hai."],
    ["Data ya result nahi dikh raha?", "Settings → App & Data → 'Clear cache and refresh' dabayein. Login bana rahega."]
  ]
};
