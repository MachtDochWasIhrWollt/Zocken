/* Spiele-Ecke – Service Worker: legt alle Dateien auf dem Gerät ab, damit die Spiele auch ohne Internet gehen.
   Eine neue Fassung wartet, bis auf der Seite der Knopf „🔄 Neue Version da – jetzt aktualisieren“ gedrückt wird
   (Nachricht 'jetzt') – sie wird nie von selbst eingespielt. Fassung: 42 */
'use strict';
var CACHE = 'spiele-ecke-42';
var DATEIEN = ["./", "ameisen-spiel.js", "ameisen.html", "bingo-spiel.js", "bingo.html", "boeller-spiel.js", "boeller.html", "fenster-spiel.js", "fenster.html", "flipper-spiel.js", "flipper.html", "flughafen-spiel.js", "flughafen.html", "imbiss-spiel.js", "imbiss.html", "index.html", "kugel-spiel.js", "kugel.html", "loch-spiel.js", "loch.html", "malen-spiel.js", "malen.html", "manifest.webmanifest", "muenzen-spiel.js", "muenzen.html", "naschwerk-spiel.js", "naschwerk.html", "pixel-gemaelde.js", "pixel-spiel.js", "pixel.html", "raetsel-spiel.js", "raetsel.html", "schale.css", "schale.js", "spiele-kiste-180.png", "spiele-kiste-192.png", "spiele-kiste-512.png", "spiele-kiste-maskable-512.png", "stapel-spiel.js", "stapel.html", "startbild.js", "sterne-spiel.js", "sterne.html", "sudoku-spiel.js", "sudoku.html"];
/* Große Bibliotheken (3D + Physik fürs Loch, zusammen gut 6 MB): werden NICHT mit jeder Fassung neu geladen,
   sondern erst, wenn jemand das Spiel öffnet – und bleiben dann in einer eigenen Ablage, solange sie sich nicht ändern. */
var BIB = ["loch-three.js", "loch-rapier.js"];
var BIBCACHE = 'spiele-ecke-bib-0ac317f532';
/* Kleinere Zusatz-Dateien (z. B. die Ansager-Stimme der Bingo-Gala): ebenso erst bei Bedarf, eigene Ablage */
var NB = ["bingo-stimme.js"];
var NBCACHE = 'spiele-ecke-nb-266ad6c004';
function ablageFuer(u) {
  var n = u.pathname.split('/').pop();
  return BIB.indexOf(n) >= 0 ? BIBCACHE : NB.indexOf(n) >= 0 ? NBCACHE : null;
}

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
    return Promise.all(ks.filter(function (k) { return k.indexOf('spiele-ecke-') === 0 && k !== CACHE && k !== BIBCACHE && k !== NBCACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var r = e.request, u;
  if (r.method !== 'GET') return;
  u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  var ablage = ablageFuer(u);
  if (ablage) {
    e.respondWith(caches.open(ablage).then(function (c) {
      return c.match(r, { ignoreSearch: true }).then(function (m) {
        if (m) return m;
        return fetch(r).then(function (antwort) {
          if (antwort.ok) c.put(u.pathname.split('/').pop(), antwort.clone());
          return antwort;
        });
      });
    }));
    return;
  }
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
