# Skeleton screens (v453)
- Nayi file: `vs-skeleton.js` (index, owner-app, question-generator, admin-viewer me joda gaya; sw.js me precache, cache v453).
- "Loading… / Load ho raha hai… / Checking… / Searching…" jahan bhi aaye (Admin, Student, Owner) wahan shimmer skeleton apne aap dikhta hai; data aate hi hat jata hai.
- Manual use: `VSSkel.html("list|cards|stats|dash|table|line|text|page", n)`, `VSSkel.show(el, kind)`, `VSSkel.rows(cols, n)`.
- Kind force: `data-skel="cards"`; band karne ke liye `data-no-skel="1"`.

# v410 — Owner panel: notification + 401 fix
- Naya "Notify" button (Owner dashboard): Admin / Student / Dono / Owner chuno, sab institutes ya chune hue, message / web update / APK update.
- Worker: naya route `/owner/notify` (owner login se). `push-worker/worker.js` Cloudflare me dobara Deploy karo.
- Bug jo tha: Admin/Student kisi `app_admin` / `app_student` topic par subscribe hi nahi the, isliye sirf Owner ko jata tha. native-push.js ab dono topics + institute-wise role topics subscribe karta hai.
- "GitHub runs padh nahi paaye (401)" = Worker ka GITHUB_TOKEN galat/expire. Naya fine-grained token banao (Actions: Read and write, Contents: Read-only) aur Cloudflare > Worker > Settings > Variables and Secrets > GITHUB_TOKEN me daalo.
