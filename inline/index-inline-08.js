
  // ══════════════════════════════════════════════════════════════
  // AUTO-UPDATE PWA — SILENT + EXAM-SAFE (v2)
  // ------------------------------------------------------------------
  // Pehle: naya Service Worker activate hote hi TURANT location.reload()
  // ho jaata tha — chahe student beech exam mein hi kyun na ho. Isse
  // exam ke beech screen achanak reload ho sakti thi (disruptive, aur
  // "reload hua" dikh bhi jaata tha).
  //
  // Ab: update mil jaaye to turant reload NAHI karte. Bas ek flag
  // (pendingAppUpdate) set kar dete hain aur reload ko TAAL dete hain
  // jab tak koi "safe moment" na aaye:
  //   - Exam/Solution screen active ho to reload BILKUL nahi hota
  //     (chahe student app ko background mein bhi bhej de).
  //   - Reload sirf tab hota hai jab app EK SAATH do sharten poori
  //     kare: (a) exam active NAHI hai, aur (b) tab/app abhi
  //     background mein gaya hai (visibilitychange → hidden). Matlab
  //     reload hamesha tabhi hota hai jab student screen dekh hi nahi
  //     raha — wapas aane par unhe seedha updated app dikhega, bina
  //     kisi flicker/reload ke ehsaas ke. Isse update 100% silent
  //     mehsoos hota hai.
  //   - Agar student kabhi background hi nahi karta (app khula rakhta
  //     hai), to update agli baar naya tab/session khulne par apne aap
  //     lag jaata hai (index.html ke top wala "AUTO HARD-REFRESH"
  //     block yahi kaam already karta hai) — is se bhi student ko kuch
  //     dikhta nahi.
  // ══════════════════════════════════════════════════════════════
  function isExamOrSolutionActive() {
    try {
      var examEl = document.getElementById('exam-screen');
      var solEl = document.getElementById('solution-screen');
      function vis(el) {
        if (!el || el.classList.contains('hidden')) return false;
        var cs = window.getComputedStyle(el);
        return cs.display !== 'none' && cs.visibility !== 'hidden';
      }
      if (vis(examEl) && typeof current !== 'undefined' && current && current.test) return true;
      if (vis(solEl)) return true;
      return false;
    } catch (e) {
      // Pata na chal paye to safest maan lo ki exam active hai —
      // matlab reload ko taalna hi behtar hai.
      return true;
    }
  }

  // Service Worker: sirf register + update-check. Naya version lagne (reload) ka kaam SIRF auto-update.js karta hai
  // (app background jaate hi, exam/solution/camera ke beech kabhi nahi) — pehle yahan aur auto-update.js dono alag reload logic chalate the.
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js')
      .then(function (reg) {
        reg.update().catch(function () {});
        // baaki (owner/generator/exam-manager/OMR) files ka offline cache: page shaant hone ke baad, ek-ek karke (pehli visit ko nahi rokta)
        window.addEventListener('load', function () {
          setTimeout(function () {
            (window.requestIdleCallback || function (f) { setTimeout(f, 0); })(function () {
              navigator.serviceWorker.ready.then(function (r) { if (r.active && navigator.onLine) r.active.postMessage({ type: 'warm' }); }).catch(function () {});
            });
          }, 8000);
        });
        document.addEventListener('visibilitychange', function () {
          if (document.visibilityState === 'visible') reg.update().catch(function () {});
        });
        setInterval(function () {
          if (document.visibilityState === 'visible') reg.update().catch(function () {});
        }, 5 * 60 * 1000);
      })
      .catch(function (err) { console.warn('Service worker registration failed:', err); });
  }

  // ══════════════════════════════════════════════════════════════
  // EXAM REFRESH-LOCK — student exam ke beech manually refresh
  // (F5 / Ctrl+R / pull-to-refresh) karke test ko reset/escape na
  // kar paaye, isliye:
  //   1) F5 aur Ctrl/Cmd+R keyboard shortcut ko exam ke dauraan
  //      rok dete hain (jahan browser ijazat de).
  //   2) Mobile par upar se "pull to refresh" gesture exam screen
  //      par disable kar dete hain.
  //   3) Agar phir bhi koi refresh/close/tab-close try kare, browser
  //      ka native "changes may be lost" confirm dialog dikhega
  //      (beforeunload) — poori tarah block karna browser security
  //      ki wajah se possible nahi hai, lekin ye strong warning +
  //      friction de deta hai.
  // ══════════════════════════════════════════════════════════════
  document.addEventListener('keydown', function (e) {
    if (!isExamOrSolutionActive()) return;
    var isRefreshKey = e.key === 'F5' || ((e.ctrlKey || e.metaKey) && (e.key === 'r' || e.key === 'R'));
    if (isRefreshKey) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  // PULL-TO-REFRESH: ab sirf CSS (html,body{overscroll-behavior-y:none} — inline-02.css). Pehle document par non-passive
  // touchmove listener tha jo har swipe par getComputedStyle chalata tha = scroll lag. CSS se browser compositor par hi rok deta hai.

  window.addEventListener('beforeunload', function (e) {
    if (!isExamOrSolutionActive()) return;
    e.preventDefault();
    e.returnValue = '';
    return '';
  });
