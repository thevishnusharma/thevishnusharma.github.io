/* =====================================================================
   vs-skeleton.js  —  App-wide SKELETON SCREENS (Admin / Student / Owner)
   ---------------------------------------------------------------------
   Kya karta hai:
   1) Jahan bhi "Loading…", "Load ho raha hai…", "Checking…", "Searching…"
      jaisa text kisi container me aata hai (static HTML ho ya JS se), usse
      automatically shimmer skeleton se badal deta hai. Koi purani file
      badalne ki zaroorat nahi — jab asli data aata hai (innerHTML/textContent
      set hota hai) skeleton khud hat jata hai.
   2) window.VSSkel API deta hai, taaki code seedha skeleton maang sake:
        VSSkel.html("list", 4)   -> string (innerHTML me daalo)
        VSSkel.show(el, "cards") -> el ke andar skeleton daal do
        VSSkel.rows(cols, n)     -> <tr> skeleton rows (table ke tbody ke liye)
      kinds: list | cards | stats | dash | table | line | text | page | batch
   3) Kisi element par data-skel="list|cards|stats|dash|line|text|page"
      likhkar kind force kar sakte ho, aur data-no-skel="1" se band.
   Dark mode, reduced-motion aur accessibility (aria-busy) sambhale gaye hain.
   ===================================================================== */
(function () {
  "use strict";
  if (window.VSSkel) return;

  /* ---------- CSS (self-injected, har page/iframe me kaam kare) ---------- */
  var CSS = [
    ".vsk-wrap{display:block;width:100%;box-sizing:border-box;text-align:left;padding:6px 2px;color:transparent;font-size:0;line-height:0;user-select:none;-webkit-user-select:none;pointer-events:none}",
    ".vsk{display:block;background:linear-gradient(90deg,rgba(148,163,184,.22) 25%,rgba(148,163,184,.42) 50%,rgba(148,163,184,.22) 75%);background-size:200% 100%;animation:vskShimmer 1.2s linear infinite;border-radius:8px}",
    "@keyframes vskShimmer{to{background-position:-200% 0}}",
    ".vsk-ln{height:12px;margin:6px 0}.vsk-ln.vsk-sm{height:9px;opacity:.8}.vsk-ln.vsk-lg{height:18px}",
    ".vsk-row{display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid rgba(148,163,184,.18)}",
    ".vsk-row:last-child{border-bottom:0}",
    ".vsk-av{width:42px;height:42px;border-radius:50%;flex:0 0 42px}",
    ".vsk-col{flex:1;min-width:0}",
    ".vsk-pill{width:54px;height:22px;border-radius:999px;flex:0 0 54px}",
    ".vsk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}",
    ".vsk-card{border:1px solid rgba(148,163,184,.22);border-radius:14px;padding:10px;overflow:hidden}",
    ".vsk-img{height:90px;border-radius:10px;margin-bottom:10px}",
    ".vsk-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:10px;margin-bottom:10px}",
    ".vsk-stat{border:1px solid rgba(148,163,184,.22);border-radius:12px;padding:12px}",
    ".vsk-stat .vsk-ln:first-child{height:20px;width:45%}",
    ".vsk-head{display:flex;align-items:center;gap:12px;margin-bottom:14px}",
    ".vsk-inl{display:inline-block;vertical-align:middle;height:.9em;min-height:10px;width:8em;max-width:100%;border-radius:6px}",
    ".vsk-cell{height:11px;margin:4px 0;border-radius:6px}",
    "tr.vsk-tr td{padding:10px 8px}",
    "select.vsk-sel{color:transparent!important;background-image:linear-gradient(90deg,rgba(148,163,184,.22) 25%,rgba(148,163,184,.42) 50%,rgba(148,163,184,.22) 75%)!important;background-size:200% 100%!important;animation:vskShimmer 1.2s linear infinite}",
    "select.vsk-sel option{color:transparent}",
    "@media (prefers-reduced-motion:reduce){.vsk,select.vsk-sel{animation:none}}"
  ].join("\n");

  function injectCSS() {
    if (document.getElementById("vsk-style")) return;
    var s = document.createElement("style");
    s.id = "vsk-style";
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  /* ---------- skeleton markup builders (sab <span>/<i> — kisi bhi HTML context me safe) ---------- */
  var W = ["72%", "58%", "84%", "64%", "76%", "52%"];
  function ln(w, cls) { return '<i class="vsk vsk-ln' + (cls ? " " + cls : "") + '" style="width:' + w + '"></i>'; }

  function list(n) {
    var o = "";
    for (var i = 0; i < (n || 4); i++)
      o += '<span class="vsk-row"><i class="vsk vsk-av"></i><span class="vsk-col">' +
        ln(W[i % W.length]) + ln("40%", "vsk-sm") + '</span><i class="vsk vsk-pill"></i></span>';
    return o;
  }
  function cards(n) {
    var o = '<span class="vsk-grid">';
    for (var i = 0; i < (n || 4); i++)
      o += '<span class="vsk-card"><i class="vsk vsk-img"></i>' + ln(W[i % W.length]) + ln("45%", "vsk-sm") + "</span>";
    return o + "</span>";
  }
  function stats(n) {
    var o = '<span class="vsk-stats">';
    for (var i = 0; i < (n || 3); i++) o += '<span class="vsk-stat">' + ln("45%") + ln("70%", "vsk-sm") + "</span>";
    return o + "</span>";
  }
  function text(n) {
    var o = "";
    for (var i = 0; i < (n || 3); i++) o += ln(i === (n || 3) - 1 ? "55%" : "100%");
    return o;
  }
  function table(n) {
    var o = "";
    for (var i = 0; i < (n || 5); i++)
      o += '<span class="vsk-row"><span class="vsk-col">' + ln("90%", "vsk-sm") + '</span><span class="vsk-col">' +
        ln("70%", "vsk-sm") + '</span><span class="vsk-col">' + ln("80%", "vsk-sm") + '</span><span class="vsk-col">' + ln("50%", "vsk-sm") + "</span></span>";
    return o;
  }
  function page() {
    return '<span class="vsk-head"><i class="vsk vsk-av"></i><span class="vsk-col">' + ln("55%", "vsk-lg") + ln("35%", "vsk-sm") + "</span></span>" +
      stats(3) + cards(4);
  }

  var KINDS = {
    list: list, cards: cards, batch: cards, stats: stats, text: text, table: table, page: page,
    dash: function () { return stats(3) + list(3); },
    line: function () { return ln("60%"); }
  };

  function html(kind, n) {
    var inner = (KINDS[kind] || KINDS.list)(n);
    return '<span class="vsk-wrap" data-vsk="1" role="status" aria-busy="true" aria-label="…">' + inner + "</span>";
  }
  function inlineHtml() {
    return '<span class="vsk vsk-inl" data-vsk="1" role="status" aria-busy="true"></span>';
  }
  function rows(cols, n) {
    cols = cols || 3; n = n || 5;
    var o = "";
    for (var i = 0; i < n; i++) {
      o += '<tr class="vsk-tr" data-vsk="1">';
      for (var c = 0; c < cols; c++) o += '<td><i class="vsk vsk-cell" style="width:' + W[(i + c) % W.length] + '"></i></td>';
      o += "</tr>";
    }
    return o;
  }
  function show(el, kind, n) {
    if (!el) return el;
    injectCSS();
    el.innerHTML = html(kind || "list", n);
    return el;
  }

  /* ---------- AUTO: "Loading…" text ko skeleton se badalna ---------- */
  var LOAD_RE = /^[\s\u23F3\u231B\u{1F504}]*(loading|loading data|load ho raha hai|load ho rha hai|loading\s*list|checking|searching|fetching|लोड हो रहा है|लोड हो रहा)[\s.\u2026]*$/iu;
  var SKIP_TAGS = { BUTTON: 1, OPTION: 1, INPUT: 1, TEXTAREA: 1, SCRIPT: 1, STYLE: 1, TITLE: 1, NOSCRIPT: 1, A: 1, LABEL: 1, SELECT: 1, OPTGROUP: 1 };
  var INLINE_TAGS = { SPAN: 1, B: 1, STRONG: 1, I: 1, EM: 1, SMALL: 1, TD: 1, TH: 1 };
  var SKIP_CLOSEST = 'button,[role="button"],[data-vsk],[data-no-skel],[class*="toast"],[class*="btn"],[contenteditable="true"]';
  var LINE_HINT = /(inst-name|-name\b|joincode|-status|-eta\b|-sum\b|-st\b|-t\b|\bbadge|\bchip)/i;
  var STATS_HINT = /(analytic|stats?\b|summary|overview)/i;
  var CARD_HINT = /(batch|catalog|course|test-?card|test-?list)/i;
  var TABLE_HINT = /(table|records|roster|marks)/i;

  var busy = false;

  function hintOf(el) {
    var s = "", n = el, d = 0;
    while (n && n.nodeType === 1 && d < 3) { s += " " + (n.id || "") + " " + (typeof n.className === "string" ? n.className : ""); n = n.parentElement; d++; }
    return s;
  }

  function pickKind(el, text) {
    var forced = el.getAttribute && el.getAttribute("data-skel");
    if (forced) return forced;
    var own = (el.id || "") + " " + (typeof el.className === "string" ? el.className : "");
    if (/^\s*[\u23F3\u231B]?\s*checking/i.test(text)) return "line";
    if (LINE_HINT.test(own) && !/(empty|load)/i.test(own)) return "line";
    var h = hintOf(el);
    if (STATS_HINT.test(h)) return "stats";
    if (CARD_HINT.test(h)) return "cards";
    if (TABLE_HINT.test(h)) return "table";
    return "list";
  }

  function convert(textNode) {
    var v = textNode.nodeValue;
    if (!v || v.length > 60 || !LOAD_RE.test(v)) return;
    var el = textNode.parentElement;
    if (!el || SKIP_TAGS[el.tagName] && el.tagName !== "OPTION") return;

    /* <option>Load ho raha hai…</option> -> select ko shimmer do */
    if (el.tagName === "OPTION") {
      var sel = el.parentElement && el.parentElement.closest ? el.parentElement.closest("select") : null;
      if (sel) { injectCSS(); sel.classList.add("vsk-sel"); }
      return;
    }
    if (el.closest && el.closest(SKIP_CLOSEST)) return;
    if (el.childElementCount > 0) return;                       // sirf pure text wale containers
    if (el.textContent.trim() !== v.trim()) return;

    injectCSS();

    /* table cell: <tr><td colspan>Loading</td></tr> -> shimmer rows */
    if (el.tagName === "TD" || el.tagName === "TH") {
      var tr = el.parentElement, cols = parseInt(el.getAttribute("colspan"), 10) || (tr ? tr.children.length : 3) || 3;
      if (tr && tr.children.length === 1 && tr.parentElement && tr.parentElement.children.length === 1) {
        tr.insertAdjacentHTML("beforebegin", rows(cols, 5));
        tr.parentElement.removeChild(tr);                       // purani "Loading" row hata do
        return;
      }
      el.innerHTML = '<i class="vsk vsk-cell" style="width:70%"></i>';
      return;
    }

    var kind = pickKind(el, v);
    var inline = INLINE_TAGS[el.tagName] || kind === "line" && /^(SPAN|B|STRONG|I|EM|SMALL)$/.test(el.tagName);
    if (inline) { el.innerHTML = inlineHtml(); return; }
    if (kind === "line") { el.innerHTML = html("line"); return; }

    /* ".bm-empty"/".xx-empty"/".xx-load" jaisa akela placeholder ho to khud ko hi replace karo
       (taaki uska padding/center-alignment skeleton ko na bigaade) */
    var cls = typeof el.className === "string" ? el.className : "";
    var p = el.parentElement;
    if (p && /(empty|load)/i.test(cls) && p.childElementCount === 1 && !el.id) {
      var holder = document.createElement("span");
      holder.innerHTML = html(kind);
      el.replaceWith(holder.firstChild);
      return;
    }
    el.innerHTML = html(kind);
  }

  function scan(root) {
    if (!root) return;
    if (root.nodeType === 3) { convert(root); return; }
    if (root.nodeType !== 1) return;
    if (root.closest && root.closest("[data-vsk]")) return;
    var w = document.createTreeWalker(root, 4 /* SHOW_TEXT */, null), n, list = [];
    while ((n = w.nextNode())) { if (n.nodeValue && n.nodeValue.length <= 60 && n.nodeValue.trim()) list.push(n); }
    for (var i = 0; i < list.length; i++) convert(list[i]);
  }

  function fixSelects(m) {
    /* option text badal gaya (data aa gaya) -> shimmer hata do */
    var t = m.target && m.target.nodeType === 1 ? m.target : m.target && m.target.parentElement;
    var sel = t && t.closest ? t.closest("select.vsk-sel") : null;
    if (!sel) return;
    var o = sel.options && sel.options[0];
    if (!o || !LOAD_RE.test(o.textContent || "")) sel.classList.remove("vsk-sel");
  }

  function onMut(list) {
    if (busy) return;
    busy = true;
    try {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === "characterData") { convert(m.target); fixSelects(m); continue; }
        fixSelects(m);
        for (var j = 0; j < m.addedNodes.length; j++) scan(m.addedNodes[j]);
        /* textContent = "Loading…" kisi existing element par set hua */
        if (m.target && m.target.nodeType === 1 && m.addedNodes.length) scan(m.target);
      }
    } catch (e) { /* skeleton kabhi app ko na tode */ }
    busy = false;
  }

  function start() {
    injectCSS();
    try {
      var mo = new MutationObserver(onMut);
      mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    } catch (e) { return; }
    var go = function () { scan(document.body); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  }

  window.VSSkel = { html: html, show: show, rows: rows, inline: inlineHtml, scan: scan };
  start();
})();
