/* Spiele-Ecke – gemeinsamer Teil für alle Seiten.
   - Merkt sich die Dateien auf dem Gerät (Service Worker) → nach dem ersten Öffnen geht alles auch ohne Internet.
   - Grundregel: eine neue Fassung wird NIE still eingespielt. Es erscheint oben der Knopf
     „🔄 Neue Version da – jetzt aktualisieren“; erst ein Tipp darauf holt sie. */
(function () {
  'use strict';
  var FASSUNG = '1 (09.12.2026)';
  var reg = null, gewollt = false, knopf = null;

  function zeigeKnopf() {
    if (knopf || !document.body) return;
    knopf = document.createElement('button');
    knopf.type = 'button'; knopf.className = 'se-update';
    knopf.textContent = '🔄 Neue Version da – jetzt aktualisieren';
    knopf.addEventListener('click', function () {
      knopf.disabled = true; knopf.textContent = '⏳ Einen Moment …';
      gewollt = true;
      if (reg && reg.waiting) reg.waiting.postMessage('jetzt');
      else location.reload();
      setTimeout(function () { location.reload(); }, 5000);   /* falls der Browser trödelt */
    });
    /* Als eigene Leiste, die nichts verdeckt: in den Spielen unter der Kopfzeile (das Spielfeld rückt ein Stück nach unten),
       auf der Startseite ganz oben über der Begrüßung. */
    var kopf = document.querySelector('.se-rahmen .se-kopf'), inhalt = document.querySelector('.se-inhalt');
    if (kopf) { knopf.className += ' se-update-fluss'; kopf.parentNode.insertBefore(knopf, kopf.nextSibling); }
    else if (inhalt) { knopf.className += ' se-update-fluss se-update-start'; inhalt.insertBefore(knopf, inhalt.firstChild); }
    else document.body.appendChild(knopf);
  }
  function beobachte(w) {
    if (!w) return;
    w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) zeigeKnopf(); });
  }
  function pruefe() { if (reg && reg.update) { try { reg.update().catch(function () {}); } catch (e) {} } }

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (r) {
        reg = r;
        if (r.waiting && navigator.serviceWorker.controller) zeigeKnopf();
        beobachte(r.installing);
        r.addEventListener('updatefound', function () { beobachte(r.installing); });
      }).catch(function () {});
    });
    /* nur neu laden, wenn der Knopf gedrückt wurde – nie von selbst */
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (gewollt) location.reload(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) pruefe(); });
    setInterval(pruefe, 30 * 60 * 1000);
  }

  window.SpieleEcke = { fassung: FASSUNG, pruefeUpdate: pruefe };
})();
