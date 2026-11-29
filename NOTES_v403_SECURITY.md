# v403 — Security switches (data-leak band karne ke liye)

## Kya jooda
`firestore.rules` me 3 naye switch (config/privacy). **Default OFF = deploy karne se app me kuch nahi badalta.**
Owner app -> Security Center me dikhte hain.

| Switch | ON karne par |
|---|---|
| `testsLockdown` | Tests + unke sawal/answers sirf Owner, Admin, aur *usi institute ke* student padh sakte hain. Anonymous visitor aur doosre institute ke log nahi. |
| `requireVerifiedOwner` | Owner ka email-wala raasta sirf verified email par (`email_verified`). |
| `requireVerifiedAdmin` | Admin ka email/doc-wala raasta sirf verified email par. |

## Order (har switch ke baad turant test)
1. `firestore.rules` Firebase Console -> Firestore -> Rules me paste karke **Publish**. (Is waqt kuch nahi badalta.)
2. **testsLockdown** ON karein. Test phone par: kisi student se login -> Tests list khule -> ek test start ho sake. Admin/owner se bhi test list dikhe.
   Na khule to turant OFF (Security Center ya Console me `config/privacy.testsLockdown = false`).
3. **requireVerifiedOwner**: pehle Owner Google se login kare (Google email hamesha verified). Phir ON. Lockout ho to Firebase Console me field false (Console par rules lagu nahi hote).
4. **requireVerifiedAdmin**: pehle har admin ki email verify karwayein, phir ON.

## Ye abhi BHI khula hai (jaan-boojh kar nahi badla — bade badlav chahiye)
- Apne hi institute ka student answer key padh sakta hai (grading phone me hoti hai). Poora ilaaj = grading Worker me.
- Institute ke students ek doosre ke result dekh sakte hain (leaderboard ke liye). Ilaaj = alag `leaderboard` collection.
- Question bank (`/bank*`) aur batch files (`/files/f/*`) bina login Worker se milte hain.
- Join code ka brute-force (rules me), App Check OFF.
