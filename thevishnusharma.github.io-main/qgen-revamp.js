/* Paper Generator — final revamp helpers */
(function(){
  var $=function(i){return document.getElementById(i)};
  window.__qgDirty=false;
  function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  function flat(){try{return isSectionMode()?getAllQuestionsFlat():paperQuestions}catch(e){return[]}}
  function say(m){try{toast(m)}catch(e){}}
  function dirty(){window.__qgDirty=true}

  /* ---------- meta fields (hidden; Save Draft form se bharte hain) ---------- */
  window.qgFillMeta=function(t){t=t||{};$("subject").value=t.title||"";$("maxMarks").value=t.maxMarks||"";$("timeMin").value=t.minutes||"";$("testDate").value=t.testDate||"";$("instructions").value=t.instructions||""};
  window.qgValidateMeta=function(){
    var ok=$("subject").value.trim()&&Number($("maxMarks").value)>0&&Number($("timeMin").value)>0&&$("testDate").value;
    if(!ok){openSave();return false}return true;
  };

  /* ---------- sets tab: sirf orange sets box ---------- */
  function setsOnly(){
    var p=$("panel-settings"),s=$("setCountSel");if(!p||!s)return;
    var keep=s;while(keep&&keep.parentElement!==p)keep=keep.parentElement;
    Array.prototype.forEach.call(p.children,function(c){if(c!==keep)c.style.display="none"});
  }

  /* ---------- generic bottom sheet ---------- */
  function sheet(id,html){
    var o=$(id);
    if(!o){o=document.createElement("div");o.id=id;o.className="qgv-ov";o.addEventListener("click",function(e){if(e.target===o)o.classList.remove("on")});document.body.appendChild(o)}
    if(html!=null)o.innerHTML='<div class="qgv-card">'+html+'</div>';
    return o;
  }

  /* ---------- Save Draft form ---------- */
  var origSave=window.savePaperAsDraft;
  function openSave(){
    var editing;try{editing=!!editingDraftId}catch(e){editing=false}
    var o=sheet("qgv-save",'<h3>'+(editing?'Draft update karein':'Draft ki details')+'</h3>'+
      '<label>Test ka naam</label><input id="qgv-n" placeholder="e.g. Weekly Test 1">'+
      '<div class="qgv-r"><div><label>Max marks</label><input id="qgv-m" type="number" min="1" placeholder="e.g. 100"></div><div><label>Time (min)</label><input id="qgv-t" type="number" min="1" placeholder="e.g. 30"></div></div>'+
      '<label>Date</label><input id="qgv-d" type="date"><div class="qgv-err" id="qgv-e">⚠️ Naam, marks, time aur date bharna zaroori hai.</div>'+
      '<div class="qgv-b"><button class="qgv-g" id="qgv-c">Cancel</button><button class="qgv-p" id="qgv-s">☁️ Save Draft</button></div>');
    $("qgv-n").value=$("subject").value;$("qgv-m").value=$("maxMarks").value;$("qgv-t").value=$("timeMin").value;$("qgv-d").value=$("testDate").value;
    $("qgv-c").onclick=function(){o.classList.remove("on")};
    $("qgv-s").onclick=function(){
      var n=$("qgv-n").value.trim(),m=$("qgv-m").value,t=$("qgv-t").value,d=$("qgv-d").value;
      if(!n||!(Number(m)>0)||!(Number(t)>0)||!d){$("qgv-e").style.display="block";return}
      $("subject").value=n;$("maxMarks").value=m;$("timeMin").value=t;$("testDate").value=d;
      try{syncHeader()}catch(e){}
      o.classList.remove("on");origSave&&origSave();
    };
    o.classList.add("on");
  }
  window.savePaperAsDraft=function(){openSave()};

  /* ---------- Clear ---------- */
  window.qgClearAll=function(){
    var n=flat().length,ed;try{ed=editingDraftId}catch(e){}
    if(!n&&!ed&&!$("subject").value){say("ℹ️ Sab kuch pehle se khaali hai");return}
    if(!confirm("Paper ke saare questions aur details clear kar dein?\n\nSaved draft delete nahi hoga."))return;
    resetPaperBuilder();window.qgFillMeta({});try{syncHeader()}catch(e){}
    window.__qgDirty=false;say("🗑️ Clear ho gaya");
  };
  window.clearPaper=window.qgClearAll;

  /* ---------- Instruction blocks ---------- */
  var TPL={MCQ:"नीचे दिए गए प्रश्न बहुविकल्पीय (MCQ) हैं। प्रत्येक के लिए एक ही सही उत्तर चुनें।",SUB:"नीचे दिए गए प्रश्नों के उत्तर विस्तार से लिखिए।",ONE:"सभी प्रश्न अनिवार्य हैं। प्रत्येक प्रश्न के लिए एक ही सही उत्तर है।"};
  function idxOf(id){var L=flat();for(var i=0;i<L.length;i++)if(String(L[i].id)===String(id))return i;return-1}
  function openIns(id){
    var L=flat();if(!L.length){say("Pehle paper me question jodein");return}
    var start=id!=null&&idxOf(id)>-1?id:L[0].id;
    var opts=L.map(function(q,i){return '<option value="'+q.id+'">Question '+(i+1)+' se pehle'+(q.insBefore?' ✓':'')+'</option>'}).join("");
    var o=sheet("qgv-ins",'<h3>Instruction</h3><label>Kahan dikhana hai?</label><select id="qgv-p">'+opts+'</select>'+
      '<div class="qgv-chips"><button data-t="MCQ">✅ MCQ section</button><button data-t="SUB">📝 Subjective section</button><button data-t="ONE">💡 Ek sahi uttar</button></div>'+
      '<label>Instruction</label><textarea id="qgv-x" rows="3" placeholder="Instruction likhein"></textarea>'+
      '<div class="qgv-b"><button class="qgv-g" id="qgv-ic">Cancel</button><button class="qgv-o" id="qgv-is">Save</button></div>');
    var sel=$("qgv-p"),tx=$("qgv-x");
    function load(){var i=idxOf(sel.value);tx.value=i>-1?(flat()[i].insBefore||""):""}
    sel.value=start;load();sel.onchange=load;
    Array.prototype.forEach.call(o.querySelectorAll(".qgv-chips button"),function(b){b.onclick=function(){tx.value=TPL[b.getAttribute("data-t")];tx.focus()}});
    $("qgv-ic").onclick=function(){o.classList.remove("on")};
    $("qgv-is").onclick=function(){var i=idxOf(sel.value);if(i<0)return;flat()[i].insBefore=tx.value.trim();o.classList.remove("on");redraw()};
    o.classList.add("on");
  }
  function redraw(){dirty();try{reRenderPaper()}catch(e){}}
  function shift(id,d){
    var L=flat(),i=idxOf(id),j=i+d;if(i<0||j<0||j>=L.length){say("Aur aage nahi ja sakta");return}
    var t=L[i].insBefore;L[i].insBefore="";L[j].insBefore=L[j].insBefore?(d<0?L[j].insBefore+"\n"+t:t+"\n"+L[j].insBefore):t;
    redraw();
  }
  function menu(id){
    var o=sheet("qgv-menu",'<h3>Instruction</h3><button class="qgv-mi" data-a="e">✏️ Edit karein</button><button class="qgv-mi" data-a="u">↑ Pichhle question par le jao</button><button class="qgv-mi" data-a="d">↓ Agle question par le jao</button><button class="qgv-mi" data-a="x" style="color:#c62828">✕ Hatao</button><button class="qgv-mi" data-a="c" style="text-align:center">Band karein</button>');
    o.onclick=function(e){
      var b=e.target.closest("button");if(e.target===o){o.classList.remove("on");return}if(!b)return;
      var a=b.getAttribute("data-a");o.classList.remove("on");
      if(a=="e")openIns(id);else if(a=="u")shift(id,-1);else if(a=="d")shift(id,1);
      else if(a=="x"){var i=idxOf(id);if(i>-1){flat()[i].insBefore="";redraw()}}
    };
    o.classList.add("on");
  }
  /* exports (Word/PDF) — instruction position ke hisaab se, har set me wahi jagah */
  window.qgInsMap=function(all,secMap){
    var C=flat();if(!C.some(function(q){return q.insBefore}))return secMap;
    var out=[];for(var i=0;i<all.length;i++){var t=C[i]&&C[i].insBefore;out.push(t?"📌 "+t:(secMap?secMap[i]:""))}
    return out;
  };

  var pl=$("paperQList"),busy=false;
  function decorate(){
    if(!pl||busy)return;busy=true;
    try{
      var L=flat(),by={};L.forEach(function(q,i){by[String(q.id)]=i});
      Array.prototype.forEach.call(pl.querySelectorAll(".qgi"),function(n){n.remove()});
      Array.prototype.forEach.call(pl.querySelectorAll(".pq-item"),function(el){
        var id=el.id.replace(/^pq-/,""),i=by[id];if(i==null)return;
        var act=el.querySelector(".pq-actions");
        if(act&&!act.querySelector(".qgi-add")){var b=document.createElement("button");b.type="button";b.className="qgi-add";b.title="Instruction";b.textContent="📌";b.onclick=function(ev){ev.stopPropagation();openIns(id)};act.insertBefore(b,act.firstChild)}
        var t=L[i].insBefore;
        if(t){var d=document.createElement("div");d.className="qgi";d.innerHTML='<span>📌 '+esc(t).replace(/\n/g,"<br>")+'</span><button type="button" class="qgi-m" aria-label="Options">⋮</button>';d.querySelector(".qgi-m").onclick=function(ev){ev.stopPropagation();menu(id)};el.parentNode.insertBefore(d,el)}
      });
    }finally{setTimeout(function(){busy=false},0)}
  }
  if(pl&&window.MutationObserver)new MutationObserver(function(){if(busy)return;if(!window.__qgQuiet)dirty();decorate()}).observe(pl,{childList:true,subtree:true});
  document.addEventListener("input",function(e){if(e.target.closest&&e.target.closest("#panel-settings"))dirty()});

  var fab=document.createElement("button");fab.id="qgv-fab";fab.type="button";fab.textContent="📌 Instruction";fab.onclick=function(){openIns(null)};document.body.appendChild(fab);
  var mb=document.querySelector("#sidebar .sidebar-logo .menu-btn");if(mb)mb.textContent="✕";

  /* ---------- draft load ---------- */
  var _load=window.loadDraftIntoPaper;
  if(_load)window.loadDraftIntoPaper=async function(id){
    window.__qgQuiet=true;
    try{await _load(id)}finally{setTimeout(function(){window.__qgDirty=false;window.__qgQuiet=false;decorate()},700)}
  };

  /* ---------- download: pehle draft save ---------- */
  function savedOk(){
    var id;try{id=editingDraftId}catch(e){id=null}
    if(!id||window.__qgDirty){
      alert("Pehle draft save karein, fir download karein.\n\nNeeche 'Save Draft' dabake naam, marks, time, date bharein.");
      var sb=$("sidebar");sb&&sb.classList.add("mobile-open");return false;
    }
    return true;
  }
  function help(){
    var b=$("qg-dlhelp");
    if(!b){
      b=document.createElement("div");b.id="qg-dlhelp";
      b.innerHTML='<button type="button" aria-label="Band karein">×</button><b>Download nahi hua?</b><br>'+
        '• <b>Chrome (laptop):</b> address bar me 🔒 → Site settings → <b>Automatic downloads → Allow</b>, fir dobara dabayein.<br>'+
        '• <b>Chrome (mobile):</b> Settings → Site settings → Downloads → Allow; phone Settings → Apps → Chrome → Permissions → <b>Files/Storage → Allow</b>.<br>'+
        '• Sab sets (A, B, …) ek click me alag-alag file me aate hain; "multiple downloads" puche to <b>Allow</b> karein.';
      b.firstChild.onclick=function(){b.style.display="none"};document.body.appendChild(b);
    }
    b.style.display="block";clearTimeout(b._t);b._t=setTimeout(function(){b.style.display="none"},14000);
  }
  function wrap(name){
    var o=window[name];if(!o||o.__qgw)return;
    var w=async function(){if(!savedOk())return;try{await o.apply(this,arguments);help()}catch(e){console.error(e);help();throw e}};
    w.__qgw=true;window[name]=w;
  }
  function wrapAll(){wrap("exportPaperFormatWord");wrap("exportPaperFormatPDF")}
  wrapAll();setsOnly();
  window.addEventListener("load",function(){wrapAll();setsOnly();setTimeout(function(){wrapAll();decorate()},1500)});
})();
