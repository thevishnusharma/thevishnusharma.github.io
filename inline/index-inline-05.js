/* v221 Phase 4A: pichli baar ka institute (cache me) ho to splash uska logo/naam/tagline/rang dikhaye. Cache na ho ya
   VS_CONFIG.branding2=false ho (branding.js flag likhta hai) to purana splash image chalta hai. Text sirf textContent se. */
(function () {
  try {
    if (localStorage.getItem("vs_brand2_off") === "1") return;
    var id = localStorage.getItem("vs_brand_last"); if (!id) return;
    var b = JSON.parse(localStorage.getItem("vs_brand_" + id) || "null"); if (!b || !b.name) return;
    var el = document.getElementById("app-splash-screen"); if (!el) return;
    function sh(hex, f) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, k = n & 255; function c(x) { return Math.max(0, Math.min(255, Math.round(x * f))); } return "rgb(" + c(r) + "," + c(g) + "," + c(k) + ")"; }
    var col = /^#[0-9a-f]{6}$/i.test(b.brandColor || "") ? b.brandColor : "";
    el.style.background = col ? "linear-gradient(160deg," + sh(col, 0.55) + "," + sh(col, 0.2) + ")" : "#060513";
    el.style.flexDirection = "column"; el.style.gap = "14px"; el.style.textAlign = "center"; el.style.padding = "24px";
    var im = el.querySelector("#sp-default") || el.querySelector("img"); if (im) im.style.display = "none";
    if (/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(b.logoDataUrl || "")) {
      var lg = document.createElement("img"); lg.src = (window.vsSafeUrl ? window.vsSafeUrl(b.logoDataUrl) : b.logoDataUrl); lg.alt = ""; lg.className = "sp-logo"; lg.style.cssText = "width:112px;height:112px;object-fit:contain;border-radius:24px;background:#fff;padding:8px;box-shadow:0 8px 30px rgba(0,0,0,.35);"; el.appendChild(lg);
    }
    var nm = document.createElement("div"); nm.textContent = b.name; nm.className = "sp-name"; nm.style.cssText = "color:#fff;font:800 1.5rem/1.25 system-ui,sans-serif;"; el.appendChild(nm);
    if (b.tagline) { var tg = document.createElement("div"); tg.textContent = b.tagline; tg.className = "sp-tag"; tg.style.cssText = "color:rgba(255,255,255,.8);font:500 .95rem/1.3 system-ui,sans-serif;"; el.appendChild(tg); }
  } catch (e) {}
})();

/* Splash: pehle 1.2s ka zabardasti wait + dark screen tha. Ab CSS render-blocking hai (unstyled flash nahi), isliye splash tab hatta hai
   jab page parse ho gaya ho (login screen) ya logged-in user ka dashboard ready ho — max 1.8s (tab skeleton/shimmer sambhal leta hai). */
(function () {
  var t0 = Date.now(), MAX = 5000, gone = false;
  function hide() {
    if (gone) return; gone = true;
    var el = document.getElementById("app-splash-screen"); if (!el) return;
    el.style.opacity = "0"; el.style.pointerEvents = "none";
    setTimeout(function () { try { el.remove(); } catch (e) {} }, 260);
  }
  function vis(id) { var d = document.getElementById(id); return !!(d && d.offsetParent !== null); }
  function ready() {
    var sess = false;
    try { sess = !!(localStorage.getItem("vishnu_student_session") || localStorage.getItem("vishnu_admin_logged_in")); } catch (e) {}
    if (document.readyState !== "complete") return false;
    if (!sess) return true;
    return (vis("student-dashboard-home") || vis("admin-dashboard-home")) && !!document.getElementById("vs-fab");
  }
  var since = 0;
  function tick() {
    var now = Date.now(); since = ready() ? (since || now) : 0;
    if (now - t0 >= MAX || (since && now - since >= 350)) hide(); else setTimeout(tick, 40);
  }
  setTimeout(tick, 0);
  window.addEventListener("pageshow", function (e) { if (e.persisted) hide(); });
})();
