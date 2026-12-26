/* Owner panel: har institute card ke upar "naam ki awaaz" upload / play / remove */
(function () {
  "use strict";
  function save(id, value) {
    var db = ownerGetDb();
    return ownerRetryOnPermissionDenied(function () { return db.collection("institutes").doc(id).update({ welcomeVoice: value }); })
      .then(function () { if (_ownerInstitutesCache[id]) _ownerInstitutesCache[id].welcomeVoice = value; ownerRenderList(); })
      .catch(function (e) { alert("Awaaz save nahi hui: " + (e.message || e)); });
  }
  window.ownerVoiceUpload = function (id) {
    var i = document.createElement("input"); i.type = "file"; i.accept = "audio/mpeg,.mp3";
    i.onchange = function () {
      var f = i.files[0]; if (!f) return;
      if (!/\.mp3$/i.test(f.name) && f.type !== "audio/mpeg") return alert("Sirf MP3 file chunein.");
      if (f.size > 150 * 1024) return alert("File 150 KB se chhoti honi chahiye (lagbhag 8 second).");
      var r = new FileReader();
      r.onload = function () { save(id, "data:audio/mpeg;base64," + String(r.result).split(",")[1]); };
      r.readAsDataURL(f);
    };
    i.click();
  };
  window.ownerVoicePlay = function (id) { var v = (_ownerInstitutesCache[id] || {}).welcomeVoice; if (v) new Audio(v).play(); };
  window.ownerVoiceRemove = function (id) { if (confirm("Naam ki awaaz hataayein?")) save(id, ""); };
})();
