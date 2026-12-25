# v1.4.259 (build 498) — crash / atakne wale fix

## Deploy order
1. Cloudflare me push-worker/worker.js deploy karein (pehle).
2. Phir yeh zip GitHub repo root par upload karein.

## Fix
1. server-grade.js: `busy` variable aur `busy()` function ka naam takraav -> har Saved test submit par server grading crash hoti thi. Ab `overlay()`.
2. server-grade.js: submit/questions par timeout (15s / 30s / queue 20s).
3. server-grade.js: queue bhejte waqt juda naya jawab ab mitta nahi.
4. worker.js + server-grade.js: attemptId se ek attempt = ek hi result (retry par duplicate nahi).
5. server-auth.js: login/register par 30s timeout.

## Test
- 86/86 unit tests pass (naya: tests/unit/test_server_grade_client_v498.js)
- 7 pages headless browser me boot: server band + kharab localStorage, 0 page errors
- Login ke baad ke screens, asli phone, live server aur load test: NAHI hua

## Abhi NAHI badla (approval chahiye)
- exam-manager.js `_omrSidePanel`: `px0` define nahi, jis scan me squares na ho us par side panel nahi banta.
- server-grade queue user se bandhi nahi: ek phone par doosra student login kare to pehle wale ke ruke jawab uske naam ja sakte hain.
- Test: rules (emulator) is baar nahi chale; firestore.rules badla nahi.
