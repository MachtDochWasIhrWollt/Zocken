/* Spiele-Ecke – Service Worker: legt alle Dateien auf dem Gerät ab, damit die Spiele auch ohne Internet gehen.
   Eine neue Fassung wartet, bis auf der Seite der Knopf „🔄 Neue Version da – jetzt aktualisieren“ gedrückt wird
   (Nachricht 'jetzt') – sie wird nie von selbst eingespielt. Fassung: 120 */
'use strict';
var CACHE = 'spiele-ecke-120';
var DATEIEN = ["./", "adler-spiel.js", "adler.en.html", "adler.es.html", "adler.html", "ameisen-spiel.js", "ameisen.en.html", "ameisen.es.html", "ameisen.html", "bingo-spiel.js", "bingo.en.html", "bingo.es.html", "bingo.html", "boeller-spiel.js", "boeller.en.html", "boeller.es.html", "boeller.html", "boxen-180.png", "boxen-192.png", "boxen-512.png", "boxen-app.js", "boxen-en.webmanifest", "boxen-es.webmanifest", "boxen.en.html", "boxen.es.html", "boxen.html", "boxen.webmanifest", "fenster-spiel.js", "fenster.en.html", "fenster.es.html", "fenster.html", "flipper-spiel.js", "flipper.en.html", "flipper.es.html", "flipper.html", "flughafen-spiel.js", "flughafen.en.html", "flughafen.es.html", "flughafen.html", "gewitter-bild.webp", "gewitter-spiel.js", "gewitter.en.html", "gewitter.es.html", "gewitter.html", "hof-bild.webp", "hof-spiel.js", "hof.en.html", "hof.es.html", "hof.html", "imbiss-spiel.js", "imbiss.en.html", "imbiss.es.html", "imbiss.html", "index.en.html", "index.es.html", "index.html", "kette-bild.webp", "kette-spiel.js", "kette.en.html", "kette.es.html", "kette.html", "knurps-spiel.js", "knurps.en.html", "knurps.es.html", "knurps.html", "kristall-spiel.js", "kristall.en.html", "kristall.es.html", "kristall.html", "kugel-spiel.js", "kugel.en.html", "kugel.es.html", "kugel.html", "loch-spiel.js", "loch.en.html", "loch.es.html", "loch.html", "malen-spiel.js", "malen.en.html", "malen.es.html", "malen.html", "manifest.webmanifest", "muenzen-spiel.js", "muenzen.en.html", "muenzen.es.html", "muenzen.html", "murmel-spiel.js", "murmel.en.html", "murmel.es.html", "murmel.html", "naschwerk-bild.webp", "naschwerk-spiel.js", "naschwerk.en.html", "naschwerk.es.html", "naschwerk.html", "neuigkeiten.en.js", "neuigkeiten.es.js", "neuigkeiten.js", "pixel-gemaelde.js", "pixel-spiel.js", "pixel.en.html", "pixel.es.html", "pixel.html", "ringe-spiel.js", "ringe.en.html", "ringe.es.html", "ringe.html", "schale.css", "schale.en.js", "schale.es.js", "schale.js", "schraube-spiel.js", "schraube.en.html", "schraube.es.html", "schraube.html", "spiele-kennung.json", "spiele-kiste-180.png", "spiele-kiste-192.png", "spiele-kiste-512.png", "spiele-kiste-maskable-512.png", "stapel-spiel.js", "stapel.en.html", "stapel.es.html", "stapel.html", "startbild.js", "sterne-spiel.js", "sterne.en.html", "sterne.es.html", "sterne.html", "sudoku-spiel.js", "sudoku.en.html", "sudoku.es.html", "sudoku.html", "turm-bild.webp", "turm-spiel.js", "turm.en.html", "turm.es.html", "turm.html", "wort-daten.js", "wort-spiel.js", "wort.en.html", "wort.es.html", "wort.html", "wuerfel-aufgaben.en.js", "wuerfel-aufgaben.es.js", "wuerfel-aufgaben.js", "wuerfel-spiel.js", "wuerfel.en.html", "wuerfel.es.html", "wuerfel.html"];
/* Große Bibliotheken (3D + Physik fürs Loch, zusammen gut 6 MB): werden NICHT mit jeder Fassung neu geladen,
   sondern erst, wenn jemand das Spiel öffnet – und bleiben dann in einer eigenen Ablage, solange sie sich nicht ändern. */
var BIB = ["loch-three.js", "loch-rapier.js"];
var BIBCACHE = 'spiele-ecke-bib-0ac317f532';
/* Kleinere Zusatz-Dateien (z. B. die Ansager-Stimme der Bingo-Gala): ebenso erst bei Bedarf, eigene Ablage */
var NB = ["bingo-stimme.js", "bingo-stimme.en.js", "bingo-stimme.es.js", "kette-daten.js", "kette-bilder.js"];
var NBCACHE = 'spiele-ecke-nb-3e819a25ad';
/* Blechgewitter (3D-Modelle, Bilder, Ton, rund 40 MB): jede Datei hat ihre eigene Kennung und liegt in einer eigenen Ablage –
   bei einer neuen Fassung kommt nur das neu, was sich wirklich geändert hat */
var GW = {"gewitter-boden.js": "6b5b789c28", "gewitter-stoffe.js": "f52d8c7fd4", "gewitter-koepfe.js": "dd4161c0be", "gewitter-bilder.js": "a6f06c40c0", "gewitter-modelle.js": "0526df7696", "gewitter-missionsbilder.js": "f3a90f022a", "gewitter-ost.js": "168fc46d23", "gewitter-china.js": "1130324ea3", "gewitter-wueste.js": "b6372bd872", "gewitter-kueste.js": "a1462d28f7", "gewitter-taiga.js": "79ac45608e", "gewitter-flusstal.js": "ce8573e0ad", "gewitter-duenen.js": "cc185a1e93", "gewitter-riese-hagel.js": "e6634e00a2", "gewitter-riese-donner.js": "97cc86a1e5", "gewitter-riese-blitz.js": "b96f30b5c8", "gewitter-riese-flut.js": "e74b4128c7", "gewitter-requisiten.js": "5655187054", "gewitter-titel.js": "4203375e66", "gewitter-klaenge.js": "3cde93944c", "gewitter-musik-west.js": "bbd8c96f1d", "gewitter-musik-ost.js": "54415e539d", "gewitter-musik-china.js": "b163da61f9", "gewitter-musik-wueste.js": "6be64d24f9", "imbiss-musik-0.js": "0a07f4436a", "imbiss-musik-1.js": "71a37819bb", "imbiss-musik-2.js": "5ee6d2c3b4", "imbiss-musik-3.js": "48843d20fb", "imbiss-musik-4.js": "656ea16b73", "imbiss-musik-5.js": "580553e22e", "imbiss-musik-6.js": "9d0f3bfe4e", "turm-startmusik.js": "2ed5afa2d5", "turm-bilder.js": "151c363a6a", "turm-modelle.js": "a69ad5b74b", "turm-lieder.js": "91819d5764", "naschwerk-titel.js": "8af14040d1", "naschwerk-welten.js": "f8a313cd9a", "naschwerk-karte.js": "785a8a4db5", "naschwerk-welten2.js": "beca3b0bc2", "naschwerk-karte2.js": "6bd4257812", "naschwerk-musik-0.js": "9a4da6fa42", "naschwerk-musik-1.js": "a26d7c277d", "naschwerk-musik-2.js": "a6de35cb3f", "naschwerk-musik-3.js": "df678bf7ed", "naschwerk-musik-4.js": "b0af0c423d", "naschwerk-musik-5.js": "6647e84126", "naschwerk-musik-6.js": "c20bea2146", "naschwerk-musik-7.js": "4b58fc5958", "hof-vor.js": "2c9537ad6d", "hof-kacheln.js": "7caf88fe13", "hof-land-boden.js": "d941d10e3d", "hof-land-pflanzen.js": "56715cccd8", "hof-land-netze.js": "f83dc9478d", "hof-land-fremd.js": "64dbfe852b", "hof-bau-stand.js": "263cb9bfb6", "hof-bau-haus.js": "763031121d", "hof-bau-muehle.js": "c935a1ced6", "hof-bau-werk.js": "deaf9743cd", "hof-bau-riese.js": "6103962055", "hof-bau-klein.js": "03d9c88e35", "hof-leute-bild.js": "0c2736bde6", "hof-leute-netze.js": "a3b854acb7", "hof-waren.js": "33d084a22c", "hof-tiere.js": "ededefc31d", "hof-klang.js": "d6f75a17de", "hof-bau2-baecker.js": "0456b3a752", "hof-bau2-fahr.js": "54ffe0997e", "hof-bau2-hof.js": "e62b050078", "hof-bau2-klein.js": "1065fabd34", "hof-bau2-markt.js": "481bacb00f", "hof-bau2-muehle.js": "0bb020c841", "hof-bau2-saege.js": "aab49db873", "hof-bau3-kaese.js": "cfe9655da7", "hof-bau3-klein.js": "e176cc9721", "hof-bau3-laden.js": "901b70e2f6", "hof-bau3-obst.js": "ed26d59e1f", "hof-bau3-seil.js": "d5beffa822", "hof-bau3-stall.js": "d5df4fc3a1", "hof-bau4-floss.js": "dbc9ed62b3", "hof-bau4-kate.js": "c299be5743", "hof-bau4-klein.js": "dd57b68534", "hof-bau4-rauch.js": "8a2ae683fc", "hof-bau4-saege.js": "1bcc8786c3", "hof-bau4-wasser.js": "ec9aba4ede", "hof-bau5-kueche.js": "05b0d3b9f3", "hof-bau5-oel.js": "5cd024e57c", "hof-bau5-werk.js": "1230f4a159", "hof-bau5-wolle.js": "7473f3d499", "hof-bau6-block.js": "3f592736a2", "hof-bau6-reet.js": "c8aeaa57e1", "hof-bau6-stein.js": "2dae9ba85a", "hof-klang2.js": "3f9f02f40a", "hof-klang3.js": "d8236aa156", "hof-klang4.js": "50b0ce27fb", "hof-klang5.js": "43da44def5", "hof-leute2-bild.js": "22bc3e5e83", "hof-leute2-netze.js": "8c8cb32e92", "hof-leute3-bild.js": "1e75da91c1", "hof-leute3-netze.js": "c6fd73b120", "hof-leute4-bild.js": "07e9801941", "hof-leute4-netze.js": "2248561cc8", "hof-musik-eich1.js": "5ec8706fb4", "hof-musik-eich2.js": "5a7da44bf7", "hof-musik-hof1.js": "f9c15a884e", "hof-musik-hof2.js": "26cc4c0b28", "hof-musik-muehl1.js": "0e26dc7a96", "hof-musik-muehl2.js": "ecc42acc90", "hof-musik-sonn1.js": "51c7b52171", "hof-musik-sonn2.js": "f1834fb0c5", "hof-musik-titel.js": "05b6705aab"};
var GWCACHE = 'spiele-ecke-gewitter';
/* Spiele auf Englisch/Spanisch (*.en.js, *.es.js): gehören zur Fassung, werden aber erst beim ersten Öffnen geholt
   (die Startseite der Sprache holt sie still im Hintergrund nach) – deutsche Geräte laden sie nie */
var SP = ["adler-spiel.en.js", "adler-spiel.es.js", "ameisen-spiel.en.js", "ameisen-spiel.es.js", "bingo-spiel.en.js", "bingo-spiel.es.js", "boeller-spiel.en.js", "boeller-spiel.es.js", "boxen-app.en.js", "boxen-app.es.js", "fenster-spiel.en.js", "fenster-spiel.es.js", "flipper-spiel.en.js", "flipper-spiel.es.js", "flughafen-spiel.en.js", "flughafen-spiel.es.js", "gewitter-spiel.en.js", "gewitter-spiel.es.js", "hof-spiel.en.js", "hof-spiel.es.js", "imbiss-spiel.en.js", "imbiss-spiel.es.js", "kette-spiel.en.js", "kette-spiel.es.js", "knurps-spiel.en.js", "knurps-spiel.es.js", "kristall-spiel.en.js", "kristall-spiel.es.js", "kugel-spiel.en.js", "kugel-spiel.es.js", "loch-spiel.en.js", "loch-spiel.es.js", "malen-spiel.en.js", "malen-spiel.es.js", "muenzen-spiel.en.js", "muenzen-spiel.es.js", "murmel-spiel.en.js", "murmel-spiel.es.js", "naschwerk-spiel.en.js", "naschwerk-spiel.es.js", "pixel-gemaelde.en.js", "pixel-gemaelde.es.js", "pixel-spiel.en.js", "pixel-spiel.es.js", "ringe-spiel.en.js", "ringe-spiel.es.js", "schraube-spiel.en.js", "schraube-spiel.es.js", "stapel-spiel.en.js", "stapel-spiel.es.js", "startbild.en.js", "startbild.es.js", "sterne-spiel.en.js", "sterne-spiel.es.js", "sudoku-spiel.en.js", "sudoku-spiel.es.js", "turm-spiel.en.js", "turm-spiel.es.js", "wort-daten.en.js", "wort-daten.es.js", "wort-spiel.en.js", "wort-spiel.es.js", "wuerfel-spiel.en.js", "wuerfel-spiel.es.js"];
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
    return Promise.all(ks.filter(function (k) { return k.indexOf('spiele-ecke-') === 0 && k !== CACHE && k !== BIBCACHE && k !== NBCACHE && k !== GWCACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var r = e.request, u;
  if (r.method !== 'GET') return;
  u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  var gwName = u.pathname.split('/').pop();
  if (GW[gwName]) {
    var gwUrl = gwName + '?v=' + GW[gwName];
    e.respondWith(caches.open(GWCACHE).then(function (c) {
      return c.match(gwUrl).then(function (m) {
        if (m) return m;
        return fetch(gwUrl).then(function (antwort) {
          if (antwort.ok) {
            c.put(gwUrl, antwort.clone()).then(function () { return c.keys(); }).then(function (ks) {
              ks.forEach(function (k) { var x = new URL(k.url); if (x.pathname.split('/').pop() === gwName && x.search !== '?v=' + GW[gwName]) c.delete(k); });
            }).catch(function () { /* Speicher voll: dann eben nächstes Mal wieder aus dem Netz */ });
          }
          return antwort;
        });
      });
    }));
    return;
  }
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
      var name = u.pathname.split('/').pop();
      return fetch(r).then(function (antwort) {
        if (antwort.ok && SP.indexOf(name) >= 0) c.put(name, antwort.clone());
        /* Seite gibt es nicht (mehr), z. B. ein altes Lesezeichen aufs Rätselrad (16.12.2026 entfernt): ab zur Startseite */
        if (antwort.status === 404 && r.mode === 'navigate') return Response.redirect(new URL('./index.html', self.location).href, 302);
        return antwort;
      }, function () {
        /* ohne Internet: Seitenaufrufe landen auf der Startseite */
        if (r.mode === 'navigate') return c.match('./index.html');
        return Response.error();
      });
    });
  }));
});
