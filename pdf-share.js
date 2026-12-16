/* Print ki jagah PDF: phone app me window.print() nahi chalta.
   vsPdf(element, naam) -> element ko A4 PDF banata hai aur save/share karta hai
   (app me bridge Share sheet kholta hai, browser me download hota hai). */
(function () {
  "use strict";
  function toast(m) { try { if (typeof window.showToast === "function") return window.showToast(m); } catch (e) {} var t = document.createElement("div"); t.textContent = m; t.style.cssText = "position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#222;color:#fff;padding:10px 16px;border-radius:14px;font:600 13px system-ui;z-index:2147483000;max-width:90%;text-align:center"; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600); }
  function loadScript(u) { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = u; s.onload = ok; s.onerror = function () { no(new Error("Library load nahi hui — internet check karein")); }; document.head.appendChild(s); }); }
  async function libs() {
    if (!(window.jspdf && window.jspdf.jsPDF)) { try { if (window.__ensureLib) await window.__ensureLib("jspdf"); } catch (e) {} }
    if (!(window.jspdf && window.jspdf.jsPDF)) await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");
    if (!window.html2canvas) await loadScript("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js");
  }
  window.vsPdf = async function (el, name) {
    if (!el) { toast("PDF banane ke liye kuch nahi mila"); return; }
    toast("⏳ PDF ban rahi hai…");
    try {
      await libs();
      var cv = await window.html2canvas(el, { scale: 2, backgroundColor: "#ffffff", useCORS: true, windowWidth: Math.max(el.scrollWidth, 800) });
      var pdf = new window.jspdf.jsPDF({ unit: "mm", format: "a4", orientation: cv.width > cv.height * 1.1 ? "landscape" : "portrait", compress: true });
      var W = pdf.internal.pageSize.getWidth(), H = pdf.internal.pageSize.getHeight(), m = 8, iw = W - 2 * m, ph = H - 2 * m;
      var sliceH = Math.floor(cv.width * ph / iw), y = 0, first = true;
      while (y < cv.height) {
        var h = Math.min(sliceH, cv.height - y), part = document.createElement("canvas"); part.width = cv.width; part.height = h;
        part.getContext("2d").drawImage(cv, 0, y, cv.width, h, 0, 0, cv.width, h);
        if (!first) pdf.addPage(); first = false;
        pdf.addImage(part.toDataURL("image/jpeg", 0.92), "JPEG", m, m, iw, h * iw / cv.width);
        y += h;
      }
      var fn = String(name || "document").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") + ".pdf";
      var url = URL.createObjectURL(pdf.output("blob")), a = document.createElement("a");
      a.href = url; a.download = fn; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    } catch (e) { console.warn(e); toast("❌ PDF nahi bani: " + (e && e.message || e)); }
  };
  function visible(el) { return el && el.offsetParent !== null; }
  window.print = function () {
    var box = document.getElementById("record-results-box"), list = document.getElementById("records-list"), t;
    if (visible(document.querySelector(".im-print .im-pbody"))) t = [document.querySelector(".im-print .im-pbody"), "document"];
    else if (visible(document.getElementById("av2-print"))) t = [document.getElementById("av2-print"), "attendance"];
    else if (box && !box.classList.contains("hidden") && list) t = [list, "result-sheet"];
    else if (visible(document.getElementById("board-result-sheet"))) t = [document.getElementById("board-result-sheet"), "result-sheet"];
    if (t) window.vsPdf(t[0], t[1]); else toast("📄 Is screen ka PDF abhi available nahi hai");
  };
  /* Admin Result Sheet: poori screen */
  var box = document.getElementById("record-results-box");
  if (box) {
    var sync = function () { box.classList.toggle("rs-full", !box.classList.contains("hidden")); document.body.classList.toggle("rs-open", !box.classList.contains("hidden")); };
    new MutationObserver(sync).observe(box, { attributes: true, attributeFilter: ["class"] }); sync();
  }
  /* Question edit window: background lock (page scroll / move band) */
  var em = document.getElementById("bank-edit-modal");
  if (em) {
    var y = 0, locked = false;
    new MutationObserver(function () {
      var open = !em.classList.contains("hidden");
      if (open && !locked) { y = window.scrollY || 0; document.body.style.top = -y + "px"; document.body.classList.add("vs-lock"); locked = true; }
      else if (!open && locked) { document.body.classList.remove("vs-lock"); document.body.style.top = ""; window.scrollTo(0, y); locked = false; }
    }).observe(em, { attributes: true, attributeFilter: ["class"] });
  }
})();
