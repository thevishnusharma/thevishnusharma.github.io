/* v270: CSS "print->all" trick kabhi atak jaye (slow font/network) to page load par ya 4s baad zabardasti lagao, taaki page bina style ke na rahe */
(function () {
  function f() {
    var l = document.querySelectorAll("link[rel=stylesheet][media=print]");
    for (var i = 0; i < l.length; i++) l[i].media = "all";
    window.__stylesReady = 1;
  }
  window.addEventListener("load", f);
  setTimeout(f, 4000);
})();
