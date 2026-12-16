/* Paper Generator revamp helpers: validation, draft-first download, safe clear, download help */
(function(){
  var $=function(i){return document.getElementById(i)};
  window.__qgDirty=false;

  window.qgFillMeta=function(t){
    t=t||{};
    $("subject").value=t.title||"";
    $("maxMarks").value=t.maxMarks||"";
    $("timeMin").value=t.minutes||"";
    $("testDate").value=t.testDate||"";
    $("instructions").value=t.instructions||"";
  };

  window.qgValidateMeta=function(){
    var miss=[];
    if(!$("subject").value.trim())miss.push("Test ka naam");
    if(!(Number($("maxMarks").value)>0))miss.push("Max marks");
    if(!(Number($("timeMin").value)>0))miss.push("Time (min)");
    if(!$("testDate").value)miss.push("Date");
    if(miss.length){
      try{switchSideTab("settings")}catch(e){}
      var sb=$("sidebar");sb&&sb.classList.add("mobile-open");
      alert("Draft save karne ke liye ye bharna zaroori hai:\n\n• "+miss.join("\n• "));
      return false;
    }
    return true;
  };

  window.qgClearAll=function(){
    var n=(typeof getAllQuestionsFlat==="function"?getAllQuestionsFlat().length:0);
    var hasData=n||$("subject").value||$("maxMarks").value||$("timeMin").value||$("instructions").value;
    var ed;try{ed=editingDraftId}catch(e){}
    if(!hasData&&!ed){toast&&toast("ℹ️ Sab kuch pehle se khaali hai");return}
    if(!confirm("Sab kuch clear kar dein? (naam, marks, time, date aur paper ke questions)\n\nSaved draft delete nahi hoga."))return;
    resetPaperBuilder();
    window.qgFillMeta({});
    syncHeader();
    window.__qgDirty=false;
    toast&&toast("🗑️ Clear ho gaya");
  };

  /* Bank se question seedha paper me add na ho — add sirf Clipper/Draft se */
  window.toggleBankCheck=function(){};
  window.addSelectedToPaper=function(){};

  /* Unsaved changes track karo */
  function markDirty(){window.__qgDirty=true}
  document.addEventListener("input",function(e){if(e.target.closest&&e.target.closest("#panel-settings"))markDirty()});
  var pl=$("paperQList");
  if(pl&&window.MutationObserver)new MutationObserver(function(){if(!window.__qgQuiet)markDirty()}).observe(pl,{childList:true,subtree:true});

  var _load=window.loadDraftIntoPaper;
  if(_load)window.loadDraftIntoPaper=async function(id){
    window.__qgQuiet=true;
    try{await _load(id)}finally{setTimeout(function(){window.__qgDirty=false;window.__qgQuiet=false},700)}
  };

  /* Download se pehle draft save zaroori */
  function savedOk(){
    var id;try{id=editingDraftId}catch(e){id=null}
    if(!id||window.__qgDirty){
      alert("Pehle draft save karein, fir download karein.\n\n'Test Details' tab me naam, marks, time, date bharke 'Save as Draft' dabayein.");
      try{switchSideTab("settings")}catch(e){}
      var sb=$("sidebar");sb&&sb.classList.add("mobile-open");
      return false;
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
      b.firstChild.onclick=function(){b.style.display="none"};
      document.body.appendChild(b);
    }
    b.style.display="block";clearTimeout(b._t);b._t=setTimeout(function(){b.style.display="none"},14000);
  }
  function wrap(name){
    var o=window[name];
    if(!o||o.__qgw)return;
    var w=async function(){
      if(!savedOk())return;
      try{await o.apply(this,arguments);help()}catch(e){console.error(e);help();throw e}
    };
    w.__qgw=true;window[name]=w;
  }
  function wrapAll(){wrap("exportPaperFormatWord");wrap("exportPaperFormatPDF")}
  wrapAll();window.addEventListener("load",function(){wrapAll();setTimeout(wrapAll,1500)});
})();
