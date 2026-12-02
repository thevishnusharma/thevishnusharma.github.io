# DEPLOY GUIDE — v376 (web 1.4.154, build 376)
Ye ek hi zip hai: grading server-side (v375) + answer key hiding (v376). Pehle wali v375 zip mat use karein.

## Zip me kya hai
| File | Kahan jati hai |
|---|---|
| push-worker/worker.js | Cloudflare Worker (vishnupush) |
| firestore.rules | Firebase Console -> Firestore -> Rules |
| server-grade.js (naya), script.js, index.html, sw.js, app-config.js, version.json | GitHub repo root |
| tests/unit/test_server_grade_v375.js | GitHub repo (tests folder) |

## Pehle (2 min)
1. Firebase Console -> Firestore -> Rules me abhi ki rules ka **backup** copy kar lein (kisi notepad me).
2. Cloudflare -> Workers -> vishnupush -> Code ka purana worker.js bhi copy kar lein.

## STEP 1 — Worker deploy (sabse pehle)
1. Cloudflare dashboard -> Workers & Pages -> **vishnupush** -> Edit code.
2. Zip ke `push-worker/worker.js` ka poora text purane code ki jagah paste karein.
3. **Deploy** dabayein.
4. Check: browser me `https://vishnupush.thevishnusharmaapp.workers.dev` kholein -> `{"ok":true,"service":"thevishnusharma-push"}` aana chahiye.
(Naya secret/variable/binding nahi chahiye. Purane SERVICE_ACCOUNT_JSON, PROJECT_ID waise hi rahenge.)

## STEP 2 — Site files GitHub par
1. Zip repo ke root me upload karein (Auto Extract Zip workflow chalega).
2. GitHub -> Actions me workflow green hone do.
3. Check: `https://thevishnusharma.github.io/version.json` me `"build":376` dikhe.

## STEP 3 — App update hone do
1. Ek student phone par app kholein (auto-update chalega). Tests list dikhe.
2. Is waqt tak rules purane hain, isliye sab kuch chalna chahiye. Agar tests list nahi dikhi to Step 4 mat karein, mujhe batayein.

## STEP 4 — Firestore rules publish
1. Firebase Console -> Firestore Database -> Rules.
2. Poora purana text hata kar zip ki `firestore.rules` paste karein.
3. **Publish**.

## STEP 5 — Test (10 min)
Student phone:
- Login -> test list -> test start (sawal dikhein).
- Submit -> 1 second "Result ban raha hai" -> result, rank, Solution (sahi jawab + explanation).
Firebase Console -> Firestore -> `studentRecords` -> naya doc, `serverGraded: true`.
Admin:
- Tests list, Edit, Paper Generator, Exam Manager, Grade Subjective pehle jaise chalein.
Airplane mode: test do -> submit par notice -> net on -> record apne aap bane.

## Gadbad ho to (rules dobara publish kiye bina)
Firebase Console -> Firestore -> `config` -> `privacy` doc me:
- `answerKeysHidden` = false (students phir seedhe qchunks padh sakte hain)
- `serverGrading` = false (client se result likhna phir se allowed)
Phir bhi na chale: Step 4 me rakha hua purana rules backup wapas paste karein, aur Cloudflare me purana worker.js.

## Abhi bhi khula (jaan-boojh kar)
- Practice / Re-attempt / Weak Practice phone par graded; unka key question bank me hai.
- Jin purane tests ke sawal main test doc me inline hain, unki key rules se nahi chhupti. Ek baar edit-save karein to chunks me chali jaati hai.
