(function () {
  "use strict";
  // Pure decisions (tested in play.test.js).
  function percent(p) { return Math.max(0, Math.min(100, Math.round((+p || 0) * 100))); }
  // Unity reports 0..0.9 while downloading, the rest while it starts.
  function stageWord(p) { return p >= 0.9 ? "Starten" : "Laden"; }
  function progressText(p) { return stageWord(p) + " ... " + percent(p) + " %"; }
  function isWeakDevice(coarse, ua, fine) { return !!coarse || !fine || /Android|iPhone|iPad/i.test(ua || ""); }
  function blocksKey(key) { return [" ", "Spacebar", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].indexOf(key) >= 0; }
  function errorText(e) {
    var s = String((e && e.message) || e || "");
    if (/memory|oom|out of/i.test(s)) return "Dem Browser ist der Speicher ausgegangen. Schließe andere Tabs und Programme und versuche es nochmal.";
    if (/404|not found/i.test(s)) return "Eine Spieldatei fehlt auf dem Server. Bitte später wiederkommen.";
    return "Die Verbindung ist abgebrochen. Prüfe dein Internet und versuche es nochmal.";
  }
  var FILES = [".loader.js", ".data.unityweb", ".framework.js.unityweb", ".wasm.unityweb"];
  if (typeof document === "undefined") { module.exports = { percent: percent, stageWord: stageWord, progressText: progressText, isWeakDevice: isWeakDevice, blocksKey: blocksKey, errorText: errorText }; return; }

  var BASE = "Build/Aschenkrone";
  var $ = function (id) { return document.getElementById(id); };
  var msg = $("msg"), busy = false, instance = null;
  var reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
  var weak = isWeakDevice(matchMedia("(pointer:coarse)").matches, navigator.userAgent, matchMedia("(any-pointer:fine)").matches);
  if (weak) $("phone").hidden = false;

  // Extra button made in JS (retry / load anyway), lives inside #stage.
  var extra = document.createElement("button");
  extra.type = "button"; extra.hidden = true; $("stage").appendChild(extra);
  function offer(label, fn) { extra.textContent = label; extra.hidden = false; extra.onclick = function () { extra.hidden = true; fn(); }; }

  function fail(text, retry) {
    busy = false; instance = null;
    $("stage").hidden = false; $("bar").hidden = true; msg.textContent = text;
    if (retry) offer("Nochmal versuchen", begin);
    else $("play").disabled = false;
  }

  function preflight() {
    return Promise.all(FILES.map(function (f) {
      return fetch(BASE + f, { method: "HEAD", cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error("404"); });
    }));
  }

  function loadLoader() {
    if (window.createUnityInstance) return Promise.resolve();
    return new Promise(function (ok, bad) {
      var s = document.createElement("script");
      s.src = BASE + ".loader.js"; s.onload = ok;
      s.onerror = function () { s.remove(); bad(new Error("network")); };
      document.body.appendChild(s);
    });
  }

  function begin() {
    busy = true; extra.hidden = true;
    $("stage").hidden = false; $("bar").hidden = false; $("fill").style.width = "0%";
    msg.textContent = "Prüfe Spieldateien ...";
    $("stage").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    $("canvas").focus({ preventScroll: true });
    var gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return fail("Dein Browser unterstützt WebGL 2 nicht. Bitte nutze einen aktuellen Browser auf einem Computer.");
    preflight().then(loadLoader).then(start).catch(function (e) {
      if (e && e.message === "404") fail(window.location.protocol === "file:" ? "Bitte öffne die Seite über einen Webserver." : "Die Browser-Version ist noch nicht hochgeladen. Bitte später wiederkommen.");
      else fail(errorText(e), true);
    });
  }

  function start() {
    var cfg = {
      dataUrl: BASE + ".data.unityweb", frameworkUrl: BASE + ".framework.js.unityweb", codeUrl: BASE + ".wasm.unityweb",
      streamingAssetsUrl: "StreamingAssets",
      // Stable names: Unity keys the IndexedDB save store on them. Do not change after release.
      companyName: "Aschenkrone", productName: "Aschenkrone", productVersion: "1.0",
      autoSyncPersistentDataPath: true
    };
    msg.textContent = progressText(0);
    return createUnityInstance($("canvas"), cfg, function (p) {
      $("fill").style.width = percent(p) + "%";
      $("bar").setAttribute("aria-valuenow", percent(p));
      msg.textContent = progressText(p);
    }).then(function (u) {
      instance = u;
      $("bar").hidden = true; msg.textContent = "Klicke ins Spiel, um die Maus zu fangen.";
      var f = $("full"); f.hidden = false; f.onclick = function () { u.SetFullscreen(1); };
      $("canvas").focus({ preventScroll: true });
    }).catch(function (e) { fail(errorText(e), true); });
  }

  $("play").addEventListener("click", function () {
    if (busy || instance) return;
    $("play").disabled = true;
    if (weak) {
      $("stage").hidden = false; $("bar").hidden = true;
      msg.textContent = "Dieses Gerät hat wohl keine Maus. Das Spiel braucht Maus und Tastatur und lädt etwa 90 MB.";
      weak = false; // second decision made by the button below
      offer("Trotzdem laden", begin);
      return;
    }
    begin();
  });

  // Keep the page still while the game has focus; Esc is left alone.
  document.addEventListener("keydown", function (e) {
    if (document.activeElement === $("canvas") && blocksKey(e.key)) e.preventDefault();
  });
})();
