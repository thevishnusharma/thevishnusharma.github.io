# v405 — Question Bank "pehle 7695, baad me 8607" fix
Karan: localStorage ki limit ~5M characters hai. 7695 questions = 4.46M chars (aa jata tha), 8607 = ~5.2M+ (nahi aata).
Save chupke se fail hota tha (try/catch) aur purani 7695 wali list localStorage me padi rehti thi -> app kholte hi wahi pehle dikhti thi,
phir backend se poori list aane par 8607.
Fix (script.js): bank localStorage me sirf tab save hota hai jab chhota ho; fail/bada ho to purani key hata di jati hai;
app kholte hi list IndexedDB (poori) se aati hai; ek baar purani localStorage key saaf hoti hai.
Deploy: zip GitHub par upload karo. Ek baar app kholkar band/dobara kholo.
