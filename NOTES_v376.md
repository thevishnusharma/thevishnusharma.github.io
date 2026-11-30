# v376 — Server-side grading + Answer key hiding (web 1.4.154, build 376)
(v375 + v376 ek hi zip me. Ye zip pichli v375 zip ko replace karta hai.)

## Kya badla
1. **Grading Worker me** (`POST /exam/submit`): student sirf jawab bhejta hai; score/negative/attempt-limit Worker nikalta hai, result `studentRecords` me Worker khud likhta hai. Mobile/institute/naam login session se aate hain.
2. **Answer key chhupi** (`POST /exam/questions`): student ko test ke sawal Worker se milte hain **bina answer aur explanation ke**. `tests/{id}/qchunks` ab sirf Admin/Owner padh sakte hain (rules).
3. Answer key + explanation sirf **submit ke baad**, student ke apne result ke saath wapas aati hai (Solution / Analysis / Re-attempt pehle jaise chalte hain).
4. Worker me test ka Cache API (1 din) + student 60 second memo: Firestore reads kam, submit tez. Exam shuru hote hi `/exam/warm` Worker ko garam kar deta hai.
5. Net na ho: exam phone me bina-key sawalon se chalta hai; submit par jawab queue me, "net aate hi result ban jayega" notice; net aate hi apne aap result banta hai.
6. Phone me purana saved tests-cache (jisme key thi) ek baar saaf hota hai; sawal dobara bina-key aate hain (admin ke liye bhi ek baar reload).

## Files
server-grade.js, script.js, index.html, sw.js, app-config.js (`serverGrading: true`), version.json, firestore.rules, push-worker/worker.js, tests/unit/test_server_grade_v375.js

## DEPLOY ORDER (isi kram me)
1. **push-worker/worker.js** -> Cloudflare me deploy.
2. Baaki saari files GitHub repo root me upload (ek hi zip, auto-extract).
3. App update ho jaane do (kam se kam ek baar ek student phone par khol kar dekhein).
4. **firestore.rules** -> Firebase Console -> Publish. (Worker/app se pehle publish karoge to students ke test load nahi honge.)

## Test checklist
- Student login -> Tests list me test dikhe -> test start ho (sawal dikhein).
- Submit -> 1 second "Result ban raha hai" -> result + rank + Solution (sahi jawab + explanation) dikhe.
- Firestore `studentRecords` me naya doc `serverGraded: true`.
- Student phone par Firestore se seedha `tests/<id>/qchunks` padho -> permission-denied aana chahiye.
- Admin: Tests, Edit, Paper Generator, Exam Manager pehle jaise chalein.
- Airplane mode me test dena: sawal dikhein, submit par notice, net on karte hi record bane.

## Rollback (rules dobara publish kiye bina, Firebase Console me `config/privacy`)
- `answerKeysHidden = false` -> students ko qchunks seedhe padhne ka purana raasta
- `serverGrading = false` -> client se result likhne ka purana raasta
- app-config.js me `serverGrading: false` -> phone par hi grading

## Dhyan do
- **Practice / Re-attempt / Weak Practice** abhi phone par graded hain (unka answer key question bank me hota hai, Worker `/bank` se bina login milta hai) aur wo leaderboard me nahi jaate.
- Purane tests jinke sawal main test doc me hi inline hain (chunks nahi), unki key main doc me rehti hai (rules se nahi chhup sakti). Naye/saved tests chunks me hote hain. Ek baar test edit-save karne se wo chunks me aa jaate hain.
- Submit par ab ~0.5-1 second server ka intezaar hai (result ban raha hai) — key chhupane ki keemat; Worker cache + warm se kam rakha hai.
