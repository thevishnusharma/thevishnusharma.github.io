/* perf-hud.js — lag ki asli wajah pakadne ka tool. App ko  ?perf=1  ke saath kholo (band: ?perf=0).
   Dikhata hai: live FPS, sabse bhaari "long tasks / long animation frames" (kaun si script kitne ms ruki).
   HUD par tap karo = report copy ho jaati hai — wahi mujhe bhej do, main exact jagah fix kar dunga. */
(function () {
  "use strict";
  if (window.__vsHud) return; window.__vsHud = 1;
  var log = [], fps = 0, frames = 0, t0 = performance.now(), worst = 0;
  var box = document.createElement("div");
  box.style.cssText = "position:fixed;top:env(safe-area-inset-top,0);left:0;z-index:2147483647;background:rgba(0,0,0,.78);color:#0f0;font:11px/1.35 monospace;padding:4px 7px;border-radius:0 0 8px 0;max-width:70vw;white-space:pre-wrap";
  function add(o) { log.push(o); if (o.ms > worst) worst = o.ms; if (log.length > 40) log.shift(); }
  try {
    new PerformanceObserver(function (l) {
      l.getEntries().forEach(function (e) {
        var src = "";
        if (e.scripts && e.scripts.length) { var s = e.scripts.sort(function (a, b) { return b.duration - a.duration; })[0]; src = (s.sourceURL || "").split("/").pop() + ":" + (s.sourceFunctionName || s.invoker || ""); }
        add({ t: Math.round(e.startTime), ms: Math.round(e.duration), type: e.entryType === "long-animation-frame" ? "LoAF" : "task", src: src });
      });
    }).observe({ type: "long-animation-frame", buffered: true });
  } catch (e) {
    try { new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { add({ t: Math.round(e.startTime), ms: Math.round(e.duration), type: "task", src: "" }); }); }).observe({ entryTypes: ["longtask"] }); } catch (e2) {}
  }
  function loop(n) {
    frames++;
    if (n - t0 >= 1000) { fps = frames; frames = 0; t0 = n; render(); }
    requestAnimationFrame(loop);
  }
  function render() {
    var top = log.slice().sort(function (a, b) { return b.ms - a.ms; }).slice(0, 3).map(function (o) { return o.ms + "ms " + o.src; }).join("\n");
    box.textContent = "FPS " + fps + "  worst " + worst + "ms\n" + top;
    box.style.color = fps >= 55 ? "#0f0" : fps >= 40 ? "#ff0" : "#f55";
  }
  function report() {
    var txt = "FPS " + fps + " | worst " + worst + "ms | " + navigator.userAgent + " | mem " + (navigator.deviceMemory || "?") + "GB cores " + (navigator.hardwareConcurrency || "?") + "\n" +
      log.slice().sort(function (a, b) { return b.ms - a.ms; }).slice(0, 15).map(function (o) { return "t=" + o.t + " " + o.type + " " + o.ms + "ms " + o.src; }).join("\n");
    try { navigator.clipboard.writeText(txt); box.textContent = "report copy ho gayi"; } catch (e) { prompt("Report:", txt); }
  }
  box.addEventListener("click", report);
  function boot() { document.body.appendChild(box); requestAnimationFrame(loop); }
  document.body ? boot() : document.addEventListener("DOMContentLoaded", boot);
})();
