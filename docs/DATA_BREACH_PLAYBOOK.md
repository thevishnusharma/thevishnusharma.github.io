# Data leak (breach) hone par kya karein — The Vishnu Sharma

**Bhumika:** Institute = Data Fiduciary, The Vishnu Sharma app = Data Processor.
**CERT-In: cyber incident ko noticing ke 6 GHANTE ke andar report karna hai** (incident@cert-in.org.in; phone aur report ka format cert-in.org.in par dekhein). Saath hi prabhavit institute ko bina deri ke batayein — institute apne students/parents aur Data Protection Board ko batata hai.

Ye legal advice nahi hai. Qualified lawyer / CA se check karwayein.
DPDP Rules 2025 (Rule 7): Data Protection Board ko pehle **bina deri ke** batana hai, aur **72 ghante ke andar** detail report dena hai. Prabhavit logon ko bhi batana hai. (Ye niyam 13 May 2027 se poori tarah lagu hote hain, par taiyari abhi se rakhein.)

## Pehle 6 ghante — rokein aur CERT-In ko batayein
0. Incident dikhte hi samay note karein; 6 ghante ki ghadi yahin se shuru. CERT-In ko jitni jankari ho utni bhej dein, baaki baad mein jodein.
1. Jis cheez se leak hua (leaked password, galat rule, khula link, chori hua phone/laptop) use band karein.
2. Firebase Console: Rules ko band/sakht karein (`firestore.rules` ke `config/privacy` switch ON), API key / Worker secrets badlein, Drive/YouTube links hatayein.
3. Admin / owner ka password badlein. Jis account se galat access hua use disable karein.
4. Screenshot / log bacha lein (kya, kab, kaise). Kuch delete na karein.

## Pehle din — jaanchein
- Kaunsa data? (naam, mobile, results, photo, guardian details, fee due)
- Kitne log, kaunse institute?
- Kab shuru hua, kab pata chala, kaun dekh/le sakta tha?

## Batayein
**Prabhavit students / institute** (bina deri ke), saral bhasha mein:
> "Hume pata chala ki [kab] [kya data] [kaise] dikh gaya / chala gaya. Isse [kya asar ho sakta hai]. Humne [kya kadam uthaye]. Aap [ye karein: password badlein, kisi se PIN/OTP share na karein]. Sampark: [naam, phone, email]."

**Data Protection Board:**
1. Pehli soochna (bina deri ke): breach ka byora, kitna, kab, kahan, sambhavit asar.
2. 72 ghante mein detail report: karan, asar, bachav ke kadam, prabhavit logon ko kab/kya bataya.
Board ke portal / process ki taza jankari lawyer se confirm karein.

## Baad mein
- Root cause theek karein, rules/test jodein, aur is playbook mein seekh likhein.
- Is baat ka record rakhein (kab pata chala, kisko kab bataya).
