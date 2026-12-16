/* Admin revamp helpers */
(function(){
  var $=function(s){return document.querySelector(s)};
  window.openStudentProofForm=function(){};   // admin se student profile form band

  /* Test Details: draft se questions jodna (optional) */
  function drafts(){
    var out=[],seen={};
    [window.tests,window.remoteTests].forEach(function(src){
      if(!src)return;
      Object.keys(src).forEach(function(id){var t=src[id];if(t&&t.isDraft&&!seen[id]){seen[id]=1;out.push({id:id,t:t})}});
    });
    return out;
  }
  function fillPick(){
    var sel=$("#rv-draft-pick"),box=$("#test-create-box");
    if(!sel||!box||box.classList.contains("hidden"))return;
    var ds=drafts(),key=ds.map(function(d){return d.id}).join("|");
    if(sel.dataset.key===key)return;
    var cur=sel.value;sel.dataset.key=key;
    sel.innerHTML='<option value="">— Abhi koi question nahi (upcoming test) —</option>'+
      ds.map(function(d){return '<option value="'+d.id+'">'+String(d.t.title||"Untitled").replace(/</g,"&lt;")+'</option>'}).join("");
    sel.value=cur;
  }
  setInterval(fillPick,1500);

  async function loadDraftQs(id){
    var d=(window.tests&&window.tests[id])||(window.remoteTests&&window.remoteTests[id]);
    if(!d)return[];
    if(d.questions&&d.questions.length)return d.questions;
    var n=d.chunkCount||0,db=window.vishnuFirebase&&window.vishnuFirebase.db;
    if(!n||!db)return[];
    var snaps=await Promise.all(Array.from({length:n},function(_,i){return db.collection("tests").doc(id).collection("qchunks").doc("c"+i).get()}));
    var o=[];snaps.forEach(function(s){if(s.exists)o=o.concat(s.data().questions||[])});return o;
  }
  var form=$("#test-form"),busy=false;
  form&&form.addEventListener("submit",async function(e){
    var sel=$("#rv-draft-pick");
    if(busy||!sel||!sel.value)return;
    var empty;try{empty=!draftQuestions.length}catch(x){empty=false}
    if(!empty)return;
    e.preventDefault();e.stopImmediatePropagation();busy=true;
    try{
      var qs=await loadDraftQs(sel.value);
      qs.forEach(function(q){draftQuestions.push(cloneQ(q))});
      sel.value="";
    }catch(err){alert("Draft ke questions load nahi ho paye: "+(err.message||err));busy=false;return}
    busy=false;form.requestSubmit();
  },true);
})();
