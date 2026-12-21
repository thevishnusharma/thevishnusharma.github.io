# v469 — Publish se pehle Test Details compulsory

- `publishTest()` (script.js) ab pehle `testDetailsGate()` check karta hai. Agar test ki `detailsDone` flag nahi hai (ya minutes 0 hain), to publish NAHI hota — alert aata hai aur Test Details wala form khul jata hai (peela "zaroori" banner ke saath).
- Test Details form me ab compulsory (*): Title, Duration (min), Marks/Question, MCQ Attempt Limit (ya tick: "Sabhi MCQ attempt karne hain"). Negative Marking ab form me dikhta hai (pehle chhupa tha). Schedule check: end time start ke baad ka.
- `💾 Save Test` aur `📝 Save Details as Draft` dono pehle `validateTestDetails()` chalate hain, phir `detailsDone:true` save karte hain. Draft save ab schedule/syllabus/institute bhi rakhta hai (pehle drafts me ye kho jate the).
- Draft edit karte waqt naya button: `🚀 Save Details & Publish` (details save + publish ek saath).
- Pehle se published tests par koi asar nahi. Purane drafts ko ek baar Edit → Save Details karna hoga.
- Test: tests/unit/test_v469_publish_needs_details.js
