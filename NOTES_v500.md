# v1.4.261 (build 500) — v498 + v499 ke saare badlav bhi isi me
Deploy: pehle push-worker/worker.js (Cloudflare), phir yeh zip GitHub root par.

1. Admin login par results (200) load nahi hote; Records / Grade / Leaderboard kholne par hote hain.
2. Paper Generator sirf apne institute ke tests padhta hai. Jis purane test me instituteId nahi, uska "used in" label nahi dikhega.
3. Ek student ke ruke jawab doosre student ke login par nahi jate. (Update se pehle queue me pade jawab pehle jaise.)
4. OMR: squares na milne par bhi result side panel banta hai (sheet ke daayein).
5. deletedTests par limit NAHI lagayi: purane deleted test wapas dikhne lagte.

Test: unit tests, boot test, side panel render. Admin/student login ke saath live test NAHI hua.

Live check: (a) admin login -> Records khol kar results dikhein, Grade me test list aaye (b) student test submit -> sahi score (c) Paper Generator khule (d) ek OMR scan.
