// Pure: address on GitHub Pages -> release download URL, else null.
function zipUrl(hostname, pathname) {
  var m = /^([^.]+)\.github\.io$/i.exec(hostname || "");
  var repo = (pathname || "").split("/")[1];
  if (!m || !repo || repo.indexOf(".") >= 0) return null; // no repo part: user site, not derivable
  return "https://github.com/" + m[1] + "/" + repo + "/releases/latest/download/Aschenkrone-Windows.zip";
}
if (typeof module !== "undefined") module.exports = { zipUrl: zipUrl };
