(function () {
  "use strict";
  var a = document.getElementById("zip"), note = document.getElementById("zipnote");
  var url = zipUrl(location.hostname, location.pathname);
  if (url) { a.href = url; return; }
  // Elsewhere (local file, localhost): use a ZIP beside the page when present.
  fetch("Aschenkrone-Windows.zip", { method: "HEAD" }).then(function (r) {
    if (!r.ok) throw 0;
    a.href = "Aschenkrone-Windows.zip";
  }).catch(function () {
    a.removeAttribute("href"); a.setAttribute("aria-disabled", "true");
    note.textContent = "Noch nicht veröffentlicht. Bitte später wiederkommen.";
  });
})();
