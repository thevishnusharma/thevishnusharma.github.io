/* VSCore — ek hi shared scheduler (v417).
   Pehle har feature file apna alag setInterval (1–2.5s) aur poore document par apna MutationObserver chalati thi
   (batch-system, student-att-classes, vs-ui, push-menu, app-ui, smooth-ui, clip-panel ...). Sab milkar scroll/tap ke beech
   baar-baar main thread jagate the = lag. Ab:
     VSCore.every(fn, ms)  -> fn ko sirf tab chalata hai jab page dikh raha ho, browser khaali ho (idle) tab, aur ek hi timer se.
     VSCore.onDom(fn)      -> document me KOI NAYA element judte hi (har frame me ek baar) fn chalata hai. Ek hi observer sabke liye.
   Dono safe hain: fn ke error baaki jobs ko nahi rokte. */
(function (w) {
  "use strict";
  if (w.VSCore) return;
  var doc = document, jobs = [], timer = 0, BASE = 500;
  var idle = w.requestIdleCallback
    ? function (f) { w.requestIdleCallback(f, { timeout: 1200 }); }
    : function (f) { setTimeout(f, 0); };
  function visible() { return doc.visibilityState !== "hidden"; }

  function runDue() {
    var now = Date.now();
    for (var i = 0; i < jobs.length; i++) {
      var j = jobs[i];
      if (j.busy || now - j.last < j.ms) continue;
      j.busy = true; j.last = now;
      (function (job) {
        idle(function () { job.busy = false; try { job.fn(); } catch (e) { try { console.error(e); } catch (_) {} } });
      })(j);
    }
  }
  function arm() {
    if (timer || !jobs.length || !visible()) return;
    timer = setInterval(function () { if (!visible()) { disarm(); return; } runDue(); }, BASE);
  }
  function disarm() { if (timer) { clearInterval(timer); timer = 0; } }
  doc.addEventListener("visibilitychange", function () { if (visible()) { arm(); runDue(); } else disarm(); });

  function every(fn, ms) {
    var j = { fn: fn, ms: Math.max(BASE, ms || 1000), last: Date.now(), busy: false };
    jobs.push(j); arm();
    return function cancel() { var k = jobs.indexOf(j); if (k >= 0) jobs.splice(k, 1); if (!jobs.length) disarm(); };
  }

  var domFns = [], mo = null, queued = false;
  function flush() {
    queued = false;
    for (var i = 0; i < domFns.length; i++) { try { domFns[i](); } catch (e) { try { console.error(e); } catch (_) {} } }
  }
  function sched() { if (queued) return; queued = true; (w.requestAnimationFrame || setTimeout)(flush); }
  function startMo() {
    if (mo || !w.MutationObserver) return;
    mo = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) { if (muts[i].addedNodes && muts[i].addedNodes.length) { sched(); return; } }
    });
    mo.observe(doc.documentElement, { childList: true, subtree: true });
  }
  function onDom(fn) {
    domFns.push(fn);
    if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", startMo, { once: true }); else startMo();
    sched();
    return function off() { var k = domFns.indexOf(fn); if (k >= 0) domFns.splice(k, 1); };
  }

  w.VSCore = { every: every, onDom: onDom, idle: idle };
})(window);
