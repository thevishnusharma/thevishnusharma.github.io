/* The Vishnu Sharma — unified notification system (toasts).
   - window.VSToast.show(msg, {type, ms, action:{label,fn}})  + .success/.error/.warn/.info
   - Every old toast() helper and window.alert() now land here (one look, one place).
   - Swipe a toast sideways or up to dismiss; touch-and-hold pauses the timer; max 3 on screen.
   Loaded early (before other scripts) so alert() override is in place from the start. */
(function () {
  "use strict";
  if (window.VSToast) return;
  var MAX = 3, host = null, list = [];
  var EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{2190}-\u{21FF}\u{2300}-\u{23FF}]+/gu;
  var ICON = {
    success: '<path d="M5 12.5l4.2 4.2L19 7" />',
    error: '<path d="M7 7l10 10M17 7L7 17" />',
    warn: '<path d="M12 7.5v5.6M12 16.6v.2" />',
    info: '<path d="M12 11v5.6M12 7.4v.2" />'
  };
  function kind(m) {
    var s = String(m).toLowerCase();
    if (/(✅|✔|success|saved|done|ho gaya|ho gayi|copied|updated|submitted|sent|deleted|added|latest version)/.test(s)) return "success";
    if (/(❌|⛔|error|fail|failed|nahi|nhi|invalid|galat|wrong|denied|not found|could not|can't|cannot|unable|please try again)/.test(s)) return "error";
    if (/(⚠|warning|dhyan|pehle|zaroori|required|select|enter|fill|please)/.test(s)) return "warn";
    return "info";
  }
  function ensure() {
    if (host && host.isConnected) return host;
    host = document.createElement("div"); host.id = "vs-toasts"; host.setAttribute("role", "status"); host.setAttribute("aria-live", "polite");
    (document.body || document.documentElement).appendChild(host); return host;
  }
  function kill(t, fast) {
    if (t.dead) return; t.dead = true; clearTimeout(t.timer);
    list = list.filter(function (x) { return x !== t; });
    t.el.classList.add("out"); setTimeout(function () { t.el.remove(); }, fast ? 80 : 220);
  }
  function show(msg, o) {
    o = o || {}; if (typeof o === "number") o = { ms: o };
    var text = String(msg == null ? "" : msg).replace(EMOJI, "").replace(/\s+/g, " ").trim();
    if (!text) return null;
    if (!document.body) { document.addEventListener("DOMContentLoaded", function () { show(msg, o); }); return null; }
    var type = o.type || kind(msg);
    for (var i = 0; i < list.length; i++) if (list[i].text === text) { kill(list[i], true); }
    var ms = o.ms != null ? o.ms : Math.min(7500, Math.max(2600, 1800 + text.length * 55)) + (type === "error" ? 1200 : 0);
    var el = document.createElement("div"); el.className = "vs-t vs-t-" + type;
    el.innerHTML = '<span class="vs-t-i"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[type] + '</svg></span><span class="vs-t-m"></span>' +
      (o.action ? '<button type="button" class="vs-t-a"></button>' : "") + '<span class="vs-t-bar"><i></i></span>';
    el.querySelector(".vs-t-m").textContent = text;
    var t = { el: el, text: text, dead: false, timer: 0 };
    if (o.action) { var ab = el.querySelector(".vs-t-a"); ab.textContent = o.action.label || "OK"; ab.onclick = function (e) { e.stopPropagation(); try { o.action.fn && o.action.fn(); } catch (x) {} kill(t); }; }
    var bar = el.querySelector(".vs-t-bar i"); bar.style.animationDuration = ms + "ms";
    function arm(rest) { clearTimeout(t.timer); t.timer = setTimeout(function () { kill(t); }, rest); t.end = Date.now() + rest; el.classList.remove("hold"); }
    function hold() { clearTimeout(t.timer); t.left = Math.max(900, (t.end || 0) - Date.now()); el.classList.add("hold"); }
    var sx = 0, sy = 0, dx = 0, dy = 0, down = false;
    el.addEventListener("pointerdown", function (e) { down = true; sx = e.clientX; sy = e.clientY; dx = dy = 0; hold(); try { el.setPointerCapture(e.pointerId); } catch (x) {} });
    el.addEventListener("pointermove", function (e) { if (!down) return; dx = e.clientX - sx; dy = Math.min(0, e.clientY - sy); el.style.transform = "translate(" + dx + "px," + dy + "px)"; el.style.opacity = String(Math.max(.2, 1 - Math.max(Math.abs(dx) / 220, Math.abs(dy) / 90))); });
    function up() { if (!down) return; down = false; if (Math.abs(dx) > 70 || dy < -30) { kill(t); } else { el.style.transform = ""; el.style.opacity = ""; arm(t.left || 1600); } }
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    ensure().appendChild(el); list.push(t);
    while (list.length > MAX) kill(list[0], true);
    requestAnimationFrame(function () { el.classList.add("in"); });
    arm(ms);
    return { close: function () { kill(t); } };
  }
  var api = { show: show, success: function (m, o) { return show(m, Object.assign({ type: "success" }, o)); }, error: function (m, o) { return show(m, Object.assign({ type: "error" }, o)); },
    warn: function (m, o) { return show(m, Object.assign({ type: "warn" }, o)); }, info: function (m, o) { return show(m, Object.assign({ type: "info" }, o)); }, clear: function () { list.slice().forEach(function (t) { kill(t, true); }); } };
  window.VSToast = api;
  /* alert() ab blocking popup nahi — toast. (confirm/prompt jaise the waise.) */
  var nativeAlert = window.alert;
  window.alert = function (m) { try { show(m); } catch (e) { try { nativeAlert.call(window, m); } catch (x) {} } };
  window.__nativeAlert = nativeAlert;
})();
