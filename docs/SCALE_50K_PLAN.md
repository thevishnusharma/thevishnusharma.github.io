# Scale plan — 50,000 students per institute, 2–5 lakh total users

Static review of the repo (rules, client code, push-worker). Live Firebase/Cloudflare/Render settings were NOT visible; items marked CHECK must be verified in the consoles. Nothing here replaces a real load test.

## 1. What already scales well (keep)
- Firestore is a managed, horizontally scaled DB: 2–5 lakh registered users is fine per se; only per-document and per-index hot spots matter.
- Client already caches heavily (IndexedDB question bank, leaderboard delta fetch with limit, catalog, VSDiet version docs, attempts cache). This is the main reason reads stay low.
- Login + grading run in the Worker (serverAuth, serverGrading). Anonymous auth is off, App Check is on.

## 2. Change made in this build
- `presence-ping.js`: students ping every ~5 min (+0–40% random jitter, random start delay), admins every 60 s, kill-switch `VS_CONFIG.presence=false`. Before: 50k online students = ~830 writes/sec just for presence (~3M writes/hour). Now ~170/sec peak, spread out (~600k writes/hour).
- If the Owner dashboard counts "online" as seen within 3 min, raise that window to ~8 min for students (that UI is not in this repo).

## 3. Bottlenecks, in order of risk (all CHECK / TODO)
1. **Cloudflare Worker plan.** Free plan = 100k requests/day; 50k students exceed it in one session. Use Workers Paid. Per-isolate in-memory rate limits (e.g. `aiCallRateLimit`) are not global: use KV/Durable Object/Rate Limiting binding for login brute-force limits at scale.
2. **Render backend (questionBank).** Free tier sleeps and is single-instance. Upgrade to a paid always-on instance, or serve the bank as versioned static JSON from Cloudflare cache/R2 (client already caches in IndexedDB).
3. **Exam start stampede.** 50k students opening the same test = 50k × (test doc + qchunks) reads in seconds. Make test + qchunks immutable and versioned, serve them via Worker/CDN with `Cache-Control: public, max-age=…`; prefetch before the start time (download window opens 5–10 min early, start is only a flag).
4. **Exam end write burst.** 50k result writes in 1–2 min ≈ 400–800 writes/sec into `studentRecords`, which has a monotonic `savedAt` index (Firestore guidance: >500 writes/sec on sequential index values hot-spots). Add client submit jitter (random 0–30 s), exponential backoff on retry, keep the local save so nothing is lost, and let the Worker queue grading if it lags.
5. **reCAPTCHA Enterprise (App Check, web).** Free tier is limited (≈10k assessments/month; verify current pricing). Set App Check token TTL to the maximum (up to 7 days) so each device asks rarely; prefer Play Integrity for the Android app (native provider already enabled).
6. **Hot documents.** Firestore sustains ~1 write/sec per document. Never use a single counter/status doc that every student updates (attendance totals, attempt counters, "submitted" counts). Use sharded counters, per-student docs, or `count()` aggregation queries. Reads of one shared doc by 50k clients are fine (cached), but updating it fans out to every listener — update such docs rarely.
7. **Admin panel with 50k students.** Any `collection("students").get()` / `allStudentsCache` style full load = 50k reads and heavy phone memory per open. Convert to paginated (50/page, `startAfter`), search by mobile/roll via indexed queries, and `count()` for totals. (Not changed in this build — needs per-screen work.)
8. **Notifications fan-out.** Never loop tokens from the client. Send via the Worker using FCM topics (per institute/class/batch) or batches of 500 tokens, from a queue/cron.
9. **Live listeners.** `onSnapshot` is fine (1M concurrent connections/db) but limit to small docs/queries (`attendanceLive` where status==active is OK). No listeners on whole `studentRecords`/`students` for students; admin listeners must be `where(instituteId)` + `limit`.
10. **Storage growth / cost.** Add Firestore TTL policies for `presence`, expired `studentSessions`, old `notifications`. Keep `studentRecords` heavy fields (answers) in a subdoc or compact form.

## 4. Rough cost model (Firestore, verify prices for your region)
Reads ≈ $0.06 per 100k, writes ≈ $0.18 per 100k.
- Normal day, 50k active × ~50 reads = 2.5M reads ≈ $1.5.
- Exam day, 50k × ~15 reads + 2 writes ≈ 750k reads + 100k writes ≈ $0.65.
- Presence (new): 50k online × 12/hour = 600k writes/hour ≈ $1.1/hour.
Firestore itself is cheap; the real money risks are App Check assessments, Worker requests, and an accidental unbounded query. Set Blaze budget alerts (e.g. 50% / 90% / 100%).

## 5. Load-test before launch (staged)
1. Create 1k synthetic students in a TEST project (never production data).
2. Scripts (k6/Artillery) hitting Worker login, test fetch, result submit with realistic jitter: 1k → 10k → 50k virtual users. Targets: p95 < 800 ms, error rate < 1%, no Firestore `RESOURCE_EXHAUSTED`.
3. Watch: Firestore usage + latency, Worker CPU/errors, Render CPU/memory, FCM quota.
4. Test the real failure mode: 50k submits within 60 s, and a Worker outage (does the client keep the result locally and retry?).

## 6. Targets
- 50k concurrent in one institute: realistic after items 1–5 and a passing staged load test.
- 2–3 lakh concurrent across all institutes: Firestore can take it; plan for it by making items 1–4 + 8 cache/queue based. Do not promise it until the load test passes.
