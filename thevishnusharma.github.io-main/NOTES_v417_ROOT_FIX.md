# v417 — Root fix: black/blank screen + lag (patch-layers hataye)

## Asli bug (freeze / blank screen)
- `script.js renderStudentTestCards()`: session me `instituteId` na ho (purana session / Firebase late / offline) to `ensureMyInstituteId()`
  session update kiye bina null deta tha aur render apne aap ko turant dobara bulata tha -> microtask ka infinite loop, poora tab freeze.
  Ab: har 4s me sirf ek koshish, baaki waqt render bina institute ke chalta hai.

## Startup (black screen / blank flash)
- Splash dark (#060513) tha aur kam se kam 1.2s (logged-in par 3.5s tak) rukta tha. Ab light (neumorphism bg), aur page ready hote hi hat jaata hai (max 1.8s).
- `html` ka background critical inline CSS se light (dark-mode phone par bhi black flash nahi), `color-scheme: light`.
- `styles.css`, `app-ui.css`, `creative-dashboard.css`, `exam-manager.css`, `id-card.css` ab normal (render-blocking) — "media=print" swap trick + `css-fallback.js` hata diye (unstyled flash / late restyle jhatka).
- Install popup ab page khulte hi screen block nahi karta (25s baad, sirf logged-out + exam nahi chal raha).
- `inline-07.js` (92 KB) ab `defer` (parse block nahi karta), `script.js` se pehle hi chalta hai (order same).

## Lag
- Naya `core.js` (VSCore): ek shared scheduler. `VSCore.every` (sirf visible + idle me) aur `VSCore.onDom` (ek hi observer, har frame me ek baar).
  Pehle batch-system / student-att-classes ke poore-document subtree MutationObserver + vs-ui / push-menu / app-ui / smooth-ui / clip-panel ke alag 1–2.5s polling timers.
- Document par non-passive `touchmove` listeners (zoom-lock `inline-04.js`, pull-to-refresh JS) hata diye: pinch-zoom viewport meta se, pull-to-refresh CSS `overscroll-behavior-y:none` se.

## Update / reload (ek hi system)
- Pehle `inline-08.js` aur `auto-update.js` dono alag reload logic chalate the (auto-update screen dekhte hue bhi reload kar deta tha = blank flash).
  Ab sirf `auto-update.js`, aur wo sirf tab reload karta hai jab app background me ho (exam/solution/camera/upload ke beech kabhi nahi).

## Service Worker
- Install par 160+ file ek saath nahi: boot-files install me, baaki (owner/generator/exam-manager/OMR) page shaant hone ke 8s baad `warm` message se. Offline boot test pass.

## Deploy
- build 417 / web 1.4.195 (`node scripts/stamp-version.js` se sync). Purane `css-fallback.js` aur `inline/index-inline-04.js` delete.
