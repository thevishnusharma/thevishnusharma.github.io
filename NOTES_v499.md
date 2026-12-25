# v1.4.260 (build 499) — v498 ke saare fix + faltu queries band
Deploy: pehle push-worker/worker.js (Cloudflare), phir yeh zip GitHub root par. v498 zip alag se daalne ki zaroorat nahi.

1. Recycle Bin (100 tak) ab login par nahi, Recycle Bin kholne par load hota hai. (Count bhi kholne ke baad dikhega.)
2. PDF/Clip drafts (150 tak) ab login par nahi, Question Bank kholne par. (Clip badge bhi tab dikhega.)
3. Paper Generator: test ke sawal device me yaad (answer key ke bina); qchunks tabhi dobara padhe jate hain jab test badle.

Test: 86/86 unit, 7 pages boot bina error, cache alag browser test me sahi. Admin login ke saath live test NAHI hua.

Approval baaki: records (200) sirf zarurat par; generator me sirf apne institute ke tests; deletedTests par limit; v498 wale 2 point.
