/* Spiele-Ecke – Service Worker: legt alle Dateien auf dem Gerät ab, damit die Spiele auch ohne Internet gehen.
   Eine neue Fassung wartet, bis auf der Seite der Knopf „🔄 Neue Version da – jetzt aktualisieren“ gedrückt wird
   (Nachricht 'jetzt') – sie wird nie von selbst eingespielt. Fassung: 28 */
'use strict';
var CACHE = 'spiele-ecke-28';
var DATEIEN = ["./", "ameisen-spiel.js", "ameisen.html", "apple-touch-icon.png", "boeller-spiel.js", "boeller.html", "fenster-spiel.js", "fenster.html", "flipper-spiel.js", "flipper.html", "flughafen-spiel.js", "flughafen.html", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "imbiss-spiel.js", "imbiss.html", "index.html", "malen-spiel.js", "malen.html", "manifest.webmanifest", "muenzen-spiel.js", "muenzen.html", "pixel-gemaelde.js", "pixel-spiel.js", "pixel.html", "raetsel-spiel.js", "raetsel.html", "schale.css", "schale.js", "stapel-spiel.js", "stapel.html", "sterne-spiel.js", "sterne.html", "sudoku-spiel.js", "sudoku.html"];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(DATEIEN.map(function (f) {
      return fetch(new Request(f, { cache: 'reload' })).then(function (r) {
        if (!r.ok) throw new Error('fehlt: ' + f);
        return c.put(f, r);
      });
    }));
  }));
});

self.addEventListener('message', function (e) {
  if (e.data === 'jetzt') self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('spiele-ecke-') === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var r = e.request, u;
  if (r.method !== 'GET') return;
  u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(r, { ignoreSearch: true }).then(function (m) {
      if (m) return m;
      return fetch(r).catch(function () {
        /* ohne Internet: Seitenaufrufe landen auf der Startseite */
        if (r.mode === 'navigate') return c.match('./index.html');
        return Response.error();
      });
    });
  }));
});
