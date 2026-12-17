/* Paper Generator revamp v2
   - Save Draft form (naam, marks, time, date) — Test Details tab ki jagah
   - Instruction blocks (kisi bhi question se pehle/baad) — preview, draft aur Word/PDF me
   - Download se pehle draft save zaroori, safe Clear, download help */
(function(){
  "use strict";
  var $=function(i){return document.getElementById(i)};
  var esc=function(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
  window.__qgDirty=false;
  function say(m){try{if(typeof toast==="function")toast(m)}catch(e){}}

  /* ───────── test meta (header) ───────── */
  window.qgFillMeta=function(t){
    t=t||{};
    $("subject").value=t.title||"";
    $("maxMarks").value=t.maxMarks||"";
    $("timeMin").value=t.minutes||"";
    $("testDate").value=t.testDate||"";
    $("instructions").value=t.instructions||"";
  };
  function missing(){
    var m=[];
    if(!$("subject").value.trim())m.push("Test ka naam");
    if(!(Number($("maxMarks").value)>0))m.push("Max marks");
    if(!(Number($("timeMin").value)>0))m.push("Time (min)");
    if(!$("testDate").value)m.push("Date");
    return m;
  }
  window.qgValidateMeta=function(){
    if(missing().length){openSave();return false}
    return true;
  };

  /* ───────── Save Draft form ───────── */
  var _save=window.savePaperAsDraft;
  function buildSave(){
    if($("qgSv"))return;
    var d=document.createElement("div");d.id="qgSv";d.className="qg-ov";
    d.innerHTML='<div class="qg-sheet" role="dialog" aria-label="Draft ki details"><div class="qg-grab"></div>'+
      '<h4>Draft ki details</h4>'+
      '<label for="qsv-n">TEST KA NAAM</label><input id="qsv-n" placeholder="e.g. Weekly Test 1" autocomplete="off">'+
      '<div class="qg-row"><div><label for="qsv-m">MAX MARKS</label><input id="qsv-m" type="number" inputmode="numeric" min="1" placeholder="e.g. 100"></div>'+
      '<div><label for="qsv-t">TIME (MIN)</label><input id="qsv-t" type="number" inputmode="numeric" min="1" placeholder="e.g. 30"></div></div>'+
      '<label for="qsv-d">DATE</label><input id="qsv-d" type="date">'+
      '<div class="qg-err" id="qsv-e"></div>'+
      '<div class="qg-btns"><button type="button" class="qg-b n" data-c="1">Cancel</button><button type="button" class="qg-b g" data-s="1">☁️ Save</button></div></div>';
    document.body.appendChild(d);
    d.addEventListener("click",function(e){
      if(e.target===d||e.target.closest("[data-c]")){close(d);return}
      if(e.target.closest("[data-s]"))doSave();
    });
  }
  function openSave(){
    buildSave();
    $("qsv-n").value=$("subject").value;
    $("qsv-m").value=$("maxMarks").value;
    $("qsv-t").value=$("timeMin").value;
    $("qsv-d").value=$("testDate").value;
    $("qsv-e").style.display="none";
    $("qgSv").classList.add("on");
  }
  window.qgOpenSave=openSave;
  function close(el){el.classList.remove("on")}
  function doSave(){
    var n=$("qsv-n").value.trim(),m=Number($("qsv-m").value),t=Number($("qsv-t").value),d=$("qsv-d").value,miss=[];
    if(!n)miss.push("naam");if(!(m>0))miss.push("marks");if(!(t>0))miss.push("time");if(!d)miss.push("date");
    if(miss.length){var e=$("qsv-e");e.textContent="⚠️ Ye bharna zaroori hai: "+miss.join(", ");e.style.display="block";return}
    $("subject").value=n;$("maxMarks").value=m;$("timeMin").value=t;$("testDate").value=d;
    try{syncHeader()}catch(x){}
    close($("qgSv"));
    if(_save)return _save.call(window);
  }
  /* Draft Edit tab / sidebar ke Save buttons bhi isi form se chalein */
  window.savePaperAsDraft=function(){openSave()};

  /* ───────── Clear ───────── */
  window.qgClearAll=function(){
    var n=0;try{n=(typeof getAllQuestionsFlat==="function"?getAllQuestionsFlat().length:0)}catch(e){}
    var hasData=n||INS.length||$("subject").value||$("maxMarks").value||$("timeMin").value||$("instructions").value;
    var ed;try{ed=editingDraftId}catch(e){}
    if(!hasData&&!ed){say("ℹ️ Sab kuch pehle se khaali hai");return}
    if(!confirm("Sab kuch clear kar dein? (naam, marks, time, date, instructions aur paper ke questions)\n\nSaved draft delete nahi hoga."))return;
    resetPaperBuilder();
    window.qgFillMeta({});
    try{syncHeader()}catch(e){}
    window.__qgDirty=false;
    say("🗑️ Clear ho gaya");
  };

  /* ───────── dirty tracking ───────── */
  function markDirty(){window.__qgDirty=true}
  document.addEventListener("input",function(e){if(e.target.closest&&e.target.closest("#panel-settings"))markDirty()});
  var pl=$("paperQList");
  if(pl&&window.MutationObserver)new MutationObserver(function(){if(!window.__qgQuiet)markDirty()}).observe(pl,{childList:true,subtree:true});

  /* ═════════ INSTRUCTIONS ═════════ */
  var INS=[],uid=0,edId=null;
  function base(){
    try{if(isSectionMode())return getAllQuestionsFlat()}catch(e){}
    try{return paperQuestions||[]}catch(e){return[]}
  }
  function view(){
    try{if(window.QGSets&&QGSets.flat){var v=QGSets.flat();if(v&&v.length)return v}}catch(e){}
    return base();
  }
  function reanchor(){
    var L=base();
    INS.forEach(function(x){
      var i;
      if(x.end)i=L.length;
      else{
        i=x.anchor!=null?L.findIndex(function(q){return q.id===x.anchor}):-1;
        if(i<0)i=Math.min(x.k,L.length);
      }
      x.k=i;x.anchor=i<L.length?L[i].id:null;
    });
  }
  function sorted(){
    return INS.slice().sort(function(a,b){return a.k-b.k||a.id-b.id});
  }
  var obs=null;
  function decorate(){
    var host=$("paperQList");if(!host)return;
    if(obs)obs.disconnect();
    window.__qgQuiet=true;
    try{
      Array.prototype.forEach.call(host.querySelectorAll(".qg-ins,.qg-mn"),function(e){e.remove()});
      reanchor();
      var V=view();
      V.forEach(function(q){
        var el=document.getElementById("pq-"+q.id);
        if(el){var b=document.createElement("button");b.type="button";b.className="qg-mn";b.setAttribute("data-q",q.id);b.setAttribute("aria-label","Question options");b.textContent="⋮";el.appendChild(b)}
      });
      var lastItem=null,all=host.querySelectorAll(".pq-item");if(all.length)lastItem=all[all.length-1];
      sorted().forEach(function(x){
        var card=document.createElement("div");card.className="qg-ins";card.setAttribute("data-i",x.id);
        card.innerHTML='<button type="button" class="qg-mn" data-i="'+x.id+'" aria-label="Instruction options">⋮</button><span class="qg-ins-t">📌 '+esc(x.text)+'</span>';
        var target=x.end?null:V[x.k],el=target?document.getElementById("pq-"+target.id):null;
        if(el&&el.parentNode)el.parentNode.insertBefore(card,el);
        else if(lastItem&&lastItem.parentNode)lastItem.parentNode.insertBefore(card,lastItem.nextSibling);
        else host.appendChild(card);
      });
    }finally{
      Promise.resolve().then(function(){window.__qgQuiet=false});
      if(obs)obs.observe(host,{childList:true,subtree:true});
    }
  }
  if(pl&&window.MutationObserver){
    obs=new MutationObserver(function(){decorate()});
    obs.observe(pl,{childList:true,subtree:true});
  }
  var _rr=window.reRenderPaper;
  if(_rr)window.reRenderPaper=function(){var r=_rr.apply(this,arguments);try{decorate()}catch(e){}return r};

  function sheetEl(){
    var s=$("qgIns");if(s)return s;
    s=document.createElement("div");s.id="qgIns";s.className="qg-ov";
    s.innerHTML='<div class="qg-sheet" role="dialog" aria-label="Instruction"><div class="qg-grab"></div><h4 id="qin-h">Instruction jodein</h4>'+
      '<div id="qin-pw"><label for="qin-p">KAHAN JODNA HAI?</label><select id="qin-p"></select></div>'+
      '<div class="qg-chips"><button type="button" data-t="MCQ">✅ MCQ section</button><button type="button" data-t="SUB">📝 Subjective section</button><button type="button" data-t="HINT">💡 Sirf ek sahi uttar</button><button type="button" data-t="">✏️ Apna likho</button></div>'+
      '<textarea id="qin-x" rows="3" placeholder="Instruction likhein"></textarea>'+
      '<div class="qg-err" id="qin-e"></div>'+
      '<div class="qg-btns"><button type="button" class="qg-b n" data-c="1">Cancel</button><button type="button" class="qg-b o" data-s="1">Add</button></div></div>';
    document.body.appendChild(s);
    var T={MCQ:"नीचे दिए गए प्रश्न बहुविकल्पीय (MCQ) हैं। प्रत्येक के लिए एक ही सही उत्तर चुनें।",SUB:"नीचे दिए गए प्रश्नों के उत्तर विस्तार से लिखिए।",HINT:"सभी प्रश्न अनिवार्य हैं। प्रत्येक प्रश्न के लिए एक ही सही उत्तर है।","":""};
    s.addEventListener("click",function(e){
      if(e.target===s||e.target.closest("[data-c]")){s.classList.remove("on");return}
      var c=e.target.closest(".qg-chips button");
      if(c){var k=c.getAttribute("data-t");$("qin-x").value=T[k]||"";$("qin-x").focus();return}
      if(e.target.closest("[data-s]"))saveIns();
    });
    return s;
  }
  function posOpts(sel){
    var L=base(),n=L.length,h="";
    for(var i=0;i<n;i++)h+='<option value="'+i+'">'+(i===0?"Question 1 se pehle (shuru me)":"Question "+(i+1)+" se pehle")+"</option>";
    h+='<option value="'+n+'">Paper ke end me</option>';
    $("qin-p").innerHTML=h;
    $("qin-p").value=String(Math.max(0,Math.min(sel,n)));
  }
  function openIns(k){
    sheetEl();edId=null;
    $("qin-h").textContent="Instruction jodein";
    $("qin-pw").style.display="";
    $("qin-x").value="";$("qin-e").style.display="none";
    posOpts(k==null?base().length:k);
    $("qgIns").classList.add("on");
  }
  function editIns(id){
    var x=INS.filter(function(y){return y.id===id})[0];if(!x)return;
    sheetEl();edId=id;
    $("qin-h").textContent="Instruction edit karein";
    $("qin-pw").style.display="none";
    $("qin-x").value=x.text;$("qin-e").style.display="none";
    $("qgIns").classList.add("on");
  }
  function saveIns(){
    var v=$("qin-x").value.trim();
    if(!v){var e=$("qin-e");e.textContent="⚠️ Instruction likhein";e.style.display="block";return}
    if(edId!=null){INS.forEach(function(x){if(x.id===edId)x.text=v})}
    else{
      var L=base(),k=Number($("qin-p").value);
      INS.push({id:++uid,text:v,anchor:null,k:k,end:k>=L.length});
    }
    $("qgIns").classList.remove("on");
    markDirty();decorate();
    say(edId!=null?"✅ Instruction update ho gaya":"📌 Instruction jud gaya");
  }
  function rmIns(id){INS=INS.filter(function(x){return x.id!==id});markDirty();decorate()}
  function mvIns(id,d){
    reanchor();
    var n=base().length;
    INS.forEach(function(x){
      if(x.id!==id)return;
      var k=x.end?n:x.k;k+=d;
      if(k<0)k=0;
      if(k>=n){x.end=true;x.k=n;x.anchor=null}else{x.end=false;x.k=k;x.anchor=null}
    });
    markDirty();decorate();
  }

  /* ⋮ menu */
  function menuEl(){
    var m=$("qgMn");if(m)return m;
    m=document.createElement("div");m.id="qgMn";m.className="qg-ov";
    m.innerHTML='<div class="qg-sheet"><div class="qg-grab"></div><div id="qgMb"></div><button type="button" class="qg-mi mut" data-x="close">Band karein</button></div>';
    document.body.appendChild(m);
    m.addEventListener("click",function(e){
      if(e.target===m){m.classList.remove("on");return}
      var b=e.target.closest("[data-x]");if(!b)return;
      var a=b.getAttribute("data-x"),id=Number(b.getAttribute("data-id")),k=Number(b.getAttribute("data-k"));
      m.classList.remove("on");
      if(a==="close")return;
      if(a==="before"||a==="after")openIns(k);
      else if(a==="qedit"){try{editPaperQuestion(id);var sb=$("sidebar");if(sb&&window.matchMedia&&window.matchMedia("(max-width: 820px)").matches){sb.classList.remove("collapsed");sb.classList.add("mobile-open")}}catch(x){}}
      else if(a==="qdel"){try{removeFromPaper(id)}catch(x){}}
      else if(a==="iedit")editIns(id);
      else if(a==="iup")mvIns(id,-1);
      else if(a==="idn")mvIns(id,1);
      else if(a==="idel")rmIns(id);
    });
    return m;
  }
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest(".qg-mn");
    if(!b||!$("paperQList")||!$("paperQList").contains(b))return;
    e.preventDefault();e.stopPropagation();
    var m=menuEl(),h="";
    if(b.hasAttribute("data-q")){
      var qid=b.getAttribute("data-q"),L=base(),idx=-1;
      L.forEach(function(q,i){if(String(q.id)===qid)idx=i});
      if(idx<0)return;
      h='<button type="button" class="qg-mi" data-x="before" data-k="'+idx+'">📌 Isse pehle instruction jodein</button>'+
        '<button type="button" class="qg-mi" data-x="after" data-k="'+(idx+1)+'">📌 Isse baad instruction jodein</button>'+
        '<button type="button" class="qg-mi" data-x="qedit" data-id="'+L[idx].id+'">✏️ Question edit karein</button>'+
        '<button type="button" class="qg-mi red" data-x="qdel" data-id="'+L[idx].id+'">✕ Paper se hatao</button>';
    }else{
      var iid=Number(b.getAttribute("data-i"));
      h='<button type="button" class="qg-mi" data-x="iedit" data-id="'+iid+'">✏️ Instruction edit karein</button>'+
        '<button type="button" class="qg-mi" data-x="iup" data-id="'+iid+'">↑ Upar le jao</button>'+
        '<button type="button" class="qg-mi" data-x="idn" data-id="'+iid+'">↓ Neeche le jao</button>'+
        '<button type="button" class="qg-mi red" data-x="idel" data-id="'+iid+'">✕ Hatao</button>';
    }
    $("qgMb").innerHTML=h;m.classList.add("on");
  },true);

  /* neeche kone ka "📌 Instruction" button */
  (function(){
    var f=document.createElement("button");f.type="button";f.id="qgInsFab";f.textContent="📌 Instruction";
    f.onclick=function(){openIns(null)};
    document.body.appendChild(f);
  })();
  var _smt=window.switchMainTab;
  if(_smt)window.switchMainTab=function(t){document.body.classList.toggle("qg-akey",t==="answerkey");return _smt.apply(this,arguments)};

  /* draft me instructions save / load */
  if(window.QGSets&&QGSets.savePayload){
    var _sp=QGSets.savePayload;
    QGSets.savePayload=function(){
      var o=_sp.apply(this,arguments)||{};
      reanchor();
      o.qInstructions=sorted().map(function(x){return{text:x.text,k:x.end?base().length:x.k}});
      return o;
    };
  }
  function restoreIns(id){
    var d=null;try{d=(draftTestsCache.filter(function(t){return t.id===id})[0]||{}).data}catch(e){}
    INS=[];
    var L=base();
    if(d&&Array.isArray(d.qInstructions)){
      d.qInstructions.forEach(function(x){
        if(!x||!x.text)return;
        var k=Math.max(0,Number(x.k)||0);
        INS.push({id:++uid,text:String(x.text),anchor:null,k:Math.min(k,L.length),end:k>=L.length});
      });
    }
    decorate();
  }
  var _rp=window.resetPaperBuilder;
  if(_rp)window.resetPaperBuilder=function(){INS=[];return _rp.apply(this,arguments)};
  var _load=window.loadDraftIntoPaper;
  if(_load)window.loadDraftIntoPaper=async function(id){
    window.__qgQuiet=true;
    try{await _load(id);restoreIns(id)}finally{setTimeout(function(){window.__qgDirty=false;window.__qgQuiet=false},700)}
  };

  /* Word / PDF ke liye */
  window.QGInsApi={
    withIns:function(all){
      if(!INS.length||!all||!all.length)return all;
      reanchor();
      var out=all.map(function(q){return Object.assign({},q)});
      sorted().forEach(function(x){
        var k=x.end?out.length:Math.min(x.k,out.length);
        if(k>=out.length){var l=out[out.length-1];(l.__insAfter=l.__insAfter||[]).push(x.text)}
        else{var q=out[k];(q.__ins=q.__ins||[]).push(x.text)}
      });
      return out;
    }
  };

  /* ───────── download se pehle draft save zaroori ───────── */
  function savedOk(){
    var id;try{id=editingDraftId}catch(e){id=null}
    if(!id||window.__qgDirty){
      alert("Pehle draft save karein, fir download karein.\n\nNeeche 'Save Draft' dabake naam, marks, time, date bharein.");
      openSave();
      return false;
    }
    return true;
  }
  /* Download-madad sirf tab dikhta hai jab download SACH ME fail ho, aur sirf browser (Chrome) me.
     App (Capacitor) me kabhi nahi: wahan file seedha Documents/TheVishnuSharma me save hoti hai. */
  function isApp(){
    var w=[window];try{if(window.parent&&window.parent!==window)w.push(window.parent)}catch(e){}try{if(window.top&&window.top!==window)w.push(window.top)}catch(e){}
    for(var i=0;i<w.length;i++){try{var c=w[i].Capacitor;if(c&&(typeof c.nativePromise==="function"||(typeof c.isNativePlatform==="function"&&c.isNativePlatform())))return true}catch(e){}}
    return false;
  }
  function help(){
    if(isApp())return;
    var mob=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||"");
    var b=$("qg-dlhelp");
    if(!b){b=document.createElement("div");b.id="qg-dlhelp";document.body.appendChild(b)}
    b.innerHTML='<button type="button" aria-label="Band karein">×</button><b>Download nahi hua?</b><br>'+
      (mob?'• <b>Chrome (mobile):</b> Settings → Site settings → Downloads → Allow; phone Settings → Apps → Chrome → Permissions → <b>Files/Storage → Allow</b>.<br>'
          :'• <b>Chrome (laptop):</b> address bar me 🔒 → Site settings → <b>Automatic downloads → Allow</b>, fir dobara dabayein.<br>')+
      '• Sab sets (A, B, …) ek click me alag-alag file me aate hain; "multiple downloads" puche to <b>Allow</b> karein.';
    b.firstChild.onclick=function(){b.style.display="none"};
    b.style.display="block";clearTimeout(b._t);b._t=setTimeout(function(){b.style.display="none"},14000);
  }
  function wrap(name){
    var o=window[name];
    if(!o||o.__qgw)return;
    var w=async function(){
      if(!savedOk())return;
      try{await o.apply(this,arguments)}catch(e){console.error(e);help();throw e}
    };
    w.__qgw=true;window[name]=w;
  }
  function wrapAll(){wrap("exportPaperFormatWord");wrap("exportPaperFormatPDF")}
  wrapAll();window.addEventListener("load",function(){wrapAll();setTimeout(wrapAll,1500)});

  /* mobile: panel ke andar ☰ ki jagah ✕, upar wale button par sirf ☰ */
  function mobileLabels(){
    var mq=window.matchMedia&&window.matchMedia("(max-width: 820px)").matches;
    var mb=document.querySelector(".sidebar-logo .menu-btn");if(mb){mb.textContent=mq?"✕":"☰";mb.setAttribute("aria-label",mq?"Questions panel band karein":"Sidebar")}
    var ob=document.querySelector(".qgen-options-btn");if(ob){ob.textContent=mq?"☰":"☰ Options";ob.setAttribute("aria-label","Questions panel kholein")}
  }
  mobileLabels();window.addEventListener("resize",mobileLabels);
  var sTab=$("stab-settings");if(sTab)sTab.textContent="⚙️ Sets";
})();
