# v416 — OMR: save ke baad instant agla scan + dark-light accuracy

## Problem 1: save ke baad 4 corner green nahi hote / agla scan shuru nahi hota
Root cause (`exam-manager.js`, `Ct()` loop): save ke baad `_needClear=true` lagta tha. Us guard me
1. har frame `is-detected` (green) class hata di jaati thi, aur
2. naya scan tab tak band tha jab tak purani sheet frame se hat na jaye (6 ticks me <=1 corner) ya quad 8% se zyada na khiske.
Agli sheet usi jagah (stack/slide) rakhne par ye kabhi release nahi hota tha => green box kabhi nahi.

Fix:
- Green boxes ab hamesha dikhte hain (guard sirf capture rokta hai).
- "Same sheet vs nayi sheet" ab CONTENT se pehchana jaata hai (`_fpVec/_fpSim`): bubble-darkness fingerprint, Pearson similarity.
  Same sheet ~1.0, nayi sheet ~0.05-0.10 (bright, dark, noisy sab me). Nayi sheet (usi jagah bhi) 2 frames me turant release.
- Fingerprint na bane (blank/faint sheet) => 0.9s timer se release (deadlock nahi).
- Safety net: grade ke baad roll+answers same nikle (`_sigOf`) to wo duplicate skip hota hai, review nahi dikhta, guard timer band (`_dupHold`).
- `ta()` me getBoundingClientRect cache reset (overlay dubara dikhne par purani zero rect nahi).
- Save ke baad restart delay 60ms -> 30ms.

## Problem 2: dark me kabhi kabhi galat check
Root cause: warped gray me sensor noise ke saath `broad = white(85th pct, coarse grid) - 40th pct(disc)`
noise ko dono taraf badhata tha (blank bubble ka baseline threshold ke barabar, pencil marks miss/galat).
Fix (`ln()`):
- `_dnPlan`: noise sigma (MAD) naapta hai; zyada noise par measurement se pehle box-blur (k=1..3). Saaf photo me k=0 => behaviour wahi.
- `_paperAt`: har bubble ka apna local paper level (bubble ke bahar ring r=13..17 ka median) — shadow/gradient ka asar nahi.
- Threshold noise floor ke upar (`5*sigma`), scale floor dark par 0.2.
- Dark me clear winner mark par silent "blank" ki jagah blue "faint" flag.
- Quality warning ab noise (`noiseSigma>=6`) par bhi aati hai.

## Speed
- `_warp2`: agar pehle warp ke baad registration offset <1px ho to doosra full warp + registration skip (~100-200ms bachat).

## Tests
- `test_scan_same_sheet_v416.js`, `test_dark_accuracy_v416.js` (+ helper `synth_sheet_v416.js`), `test_scan_stable_hold.js` updated.
- Benchmark (synthetic, 200 Q x N sheets): pencil/erasure dark photos 3-5 wrong -> 0; bright/dim/dark mix 0 -> 0.
