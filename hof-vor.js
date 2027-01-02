/* Hof & Holz, zuerst */
/* Hof & Holz \u2013 Grundgerüst: Daten auspacken, Bilder zu Stapeln machen, kleine Helfer für alle Teile. */
(function () {
  'use strict';
  var HH = window.HH = window.HH || {}; HH.DATEN = HH.DATEN || {}; HH.BILD = HH.BILD || {};
  var ART = { i2: Int16Array, u2: Uint16Array, u4: Uint32Array, u1: Uint8Array, i1: Int8Array, f4: Float32Array };
  HH.klemm = function (x, a, b) { return x < a ? a : x > b ? b : x; };
  HH.misch = function (a, b, t) { return a + (b - a) * t; };
  HH.weich = function (a, b, x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
  // Zufall mit fester Saat: gleiches Tal = gleiche Karte
  HH.wuerfel = function (saat) { var s = (saat >>> 0) || 1; var f = function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.stand = function () { return s; }; f.setz = function (n) { s = n; }; f.von = function (a, b) { return a + (b - a) * f(); }; f.ganz = function (n) { return Math.floor(f() * n); }; f.aus = function (l) { return l[Math.floor(f() * l.length)]; }; return f; };
  // weiches Rauschen in der Ebene, 0\u20261
  HH.rausch = function (saat, stufen) {
    var w = HH.wuerfel(saat || 5), n = 64, g = new Float32Array(n * n), i; for (i = 0; i < g.length; i++) g[i] = w(); stufen = stufen || 4;
    function r(x, z) { var i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); var p = (j & 63) * n, q = ((j + 1) & 63) * n, u = i & 63, v = (i + 1) & 63; return (g[p + u] * (1 - a) + g[p + v] * a) * (1 - b) + (g[q + u] * (1 - a) + g[q + v] * a) * b; }
    return function (x, z) { var s = 0, k = .5, m = 0, f = 1; for (var i = 0; i < stufen; i++) { s += r(x * f + i * 9.3, z * f + i * 4.7) * k; m += k; k *= .5; f *= 2.07; } return s / m; };
  };
  function roh(s) { var b = atob(s), n = b.length, a = new Uint8Array(n); for (var i = 0; i < n; i++) a[i] = b.charCodeAt(i); return a; }
  // Nachladen: die fertige Seite stellt HH.holen(name) bereit und legt damit HH.DATEN[name] an
  // Der Erzähler spricht die Sprache der Seite: Auf Englisch und Spanisch kommt ein anderes Paket, im Spiel heißt es trotzdem \u201estimmen_erz\u201c
  var ERZ = { en: 'stimmen_erzen', es: 'stimmen_erzes' }[(window.document && document.documentElement.lang || '').slice(0, 2)];
  var NACH = {}; HH.nach = function (name) { var q = name === 'stimmen_erz' && ERZ || name; if (HH.DATEN[name] || !HH.holen) return Promise.resolve(); if (!NACH[name]) NACH[name] = HH.holen(q).then(function () { if (q !== name) { HH.DATEN[name] = HH.DATEN[q]; delete HH.DATEN[q]; } }).catch(function (e) { NACH[name] = null; throw e; }); return NACH[name]; };
  // Lautstärke von musik, klang, stimme aus den Einstellungen. Am Regler steht 0\u2026100: 70 ist normal, 100 doppelt so laut. An/aus (e.musik) und Regler (e.l_musik) sind getrennt, damit \u201ewieder an\u201c genauso laut ist wie vorher
  HH.regler = function (e, k) { var l = e['l_' + k]; return l > 0 ? l : 70; };
  HH.pegel = function (e, k) { return e[k] === undefined || e[k] ? Math.pow(HH.regler(e, k) / 70, 2) : 0; };
  // Startmusik: läuft schon beim Ladebalken, wenn sie nicht ausgeschaltet ist und sonst nichts spielt
  HH.startmusik = function (key, fremd) { try { var e = (JSON.parse(localStorage.getItem(key)) || {}).einst || {}; if (!HH.pegel(e, 'musik') || !HH.ton || fremd && fremd()) return; HH.ton.laut(HH.pegel(e, 'musik'), HH.pegel(e, 'klang'), HH.pegel(e, 'stimme')); HH.ton.musik('titel'); } catch (x) { } };
  HH.paket = function (name) {
    var d = HH.DATEN[name]; if (!d) return HH.holen && !HH.nach.zu ? HH.nach(name).then(function () { if (!HH.DATEN[name]) throw new Error('Daten fehlen: ' + name); return HH.paket(name); }) : Promise.reject(new Error('Daten fehlen: ' + name));
    if (!d.fertig) d.fertig = new Response(new Blob([roh(d.gz)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().then(function (b) { d.gz = null; return { kopf: d.kopf, buf: b, name: name }; });
    return d.fertig;
  };
  HH.feld = function (p, f) { return new ART[f[2]](p.buf, f[0], f[1]); };
  HH.bildLaden = function (k) { return new Promise(function (ok, nein) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { nein(new Error('Bild kaputt: ' + k)); }; im.src = HH.BILD[k] || k; }); };
  // Bild nur kurz auspacken (danach close). Nicht als <img>: Was als <img> auf eine Malfläche kommt, behält der Browser ausgepackt im Vorrat, auch nach dem Verlassen (gemessen 130 MB je Besuch)
  HH.bitmap = function (k) { var a = HH.BILD[k] || k, m = /^data:([^;,]+);base64,/.exec(a); if (!m || !window.createImageBitmap) return HH.bildLaden(k); return createImageBitmap(new Blob([roh(a.slice(m[0].length))], { type: m[1] }), { colorSpaceConversion: 'none' }).catch(function () { return HH.bildLaden(k); }); };
  // Bilder in einen Stapel (eine Textur mit vielen Lagen), immer vier zugleich. fn(px, i) darf die Bildpunkte vorher umrechnen
  HH.stapel = function (namen, g, farbe, fn, an) {
    var T = window.THREE, n = namen.length, o = new Uint8Array(g * g * 4 * n), c = document.createElement('canvas'), x, nr = 0; c.width = c.height = g; x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high';
    function weiter() { if (nr >= n) return Promise.resolve(); var i = nr++; return HH.bitmap(namen[i]).then(function (im) { x.clearRect(0, 0, g, g); x.drawImage(im, 0, 0, g, g); if (im.close) im.close(); var d = x.getImageData(0, 0, g, g).data; if (fn) d = fn(d, i, g) || d; o.set(d, i * g * g * 4); return weiter(); }); }
    return Promise.all([weiter(), weiter(), weiter(), weiter()]).then(function () { c.width = c.height = 1;
      var t = new T.DataArrayTexture(o, g, g, n); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = an || 4; if (farbe) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t;
    });
  };
  // Höhenbild \u2192 Gefälle (rot, grün) + Höhe (blau). mass = [Höhe in m, Kachelbreite in m]
  HH.gefaelle = function (mass) { return function (d, i, g) { var m = mass(i); if (!m) return d; var o = new Uint8Array(d.length), k = m[0] / 255 / (2 * m[1] / g) * 64, x, y, a = g - 1; for (y = 0; y < g; y++) for (x = 0; x < g; x++) { var p = y * g + x, sx = (d[(y * g + ((x + 1) & a)) * 4] - d[(y * g + ((x - 1) & a)) * 4]) * k, sy = (d[(((y - 1) & a) * g + x) * 4] - d[(((y + 1) & a) * g + x) * 4]) * k; o[p * 4] = sx < -127 ? 0 : sx > 127 ? 255 : 128 + sx; o[p * 4 + 1] = sy < -127 ? 0 : sy > 127 ? 255 : 128 + sy; o[p * 4 + 2] = d[p * 4]; o[p * 4 + 3] = 255; } return o; }; };
  HH.textur = function (adresse, opt) { opt = opt || {}; return HH.bildLaden(adresse).then(function (im) { var T = window.THREE, t = new T.Texture(im); t.colorSpace = opt.farbe ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = opt.an || 4; if (opt.flip === false) t.flipY = false; if (opt.wdh) t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; return t; }); };
})();
;/* Hof & Holz \u2013 Klang: Geräusche und Musik. Alles gerechnet, keine fremden Aufnahmen, keine Stimmen.
   HH.ton.an()                      beim ersten Tippen, danach beliebig oft
   HH.ton.spiel(name, o)            o = { x, z, laut, hoch, nach, zahl } oder leer. Ohne Ort oder nah am Spieler gilt es als sein eigenes: das geht immer vor.
                                    hoch angeben heißt: gehört zu einer Reihe (abladen, bezahlen). Daraus wird ein Lauf nach oben, passend zur Musik; hoch = 1 fängt neu an.
                                    Nur bei 'stapel' ist hoch der Füllstand des Turms (1 = leer, 1,6 = voll).
                                    nach = erst in so vielen Sekunden. Bei 'stapel' sonst 0,2: so lange fliegt ein Stück, bis es oben landet
                                    zahl = so viele Stücke kurz hintereinander. Bei 'geldrauf' die Zahl der Bündel: eine Handvoll klingt kurz, ein Berg lang
                                    art = genau diese Spielart: 'kutsche' 0 kommt, 1 fährt weg · 'ziehen' 0\u20262 immer kräftiger
   HH.ton.kann(name)                gibt es dieses Geräusch schon?
   HH.ton.hof(nr, o)                auf diesem Hof sind wir: holt dessen Geräusche dazu und nimmt für 'hof' seine Musik. Vor musik('hof') aufrufen, gern mehrmals
                                    Ab Hof 5 sind alle Geräusche da, und die Musik ist je Hof ein anderer Dreier-Mix. Wer es genau will: o = { lieder: ['sonn1', 'eich2'], tiere: 3 }   (tiere = wessen Tiere in der Ferne zu hören sind)
   HH.ton.dauer(name, o)            läuft im Kreis, solange man es ruft (jedes Bild oder ein paarmal je Sekunde), danach klingt es von selbst aus. o = { x, z, laut, hoch }
                                    'bach' (nächste Stelle am Bach) · 'wasserrad' · 'motor' (hoch .8 im Stand \u2026 1.2 in voller Fahrt) · 'seilbahn' · 'biene' (nur ganz nah) · 'rolle' (Käserad, hoch .7 langsam \u2026 1.6 schnell) · 'see' (nächste Stelle am Ufer) · 'feuer' (Meiler, Räucherei)
   Was Hof 3 und 4 dazubringen      schuetteln (Baum) · apfelfall · presse · muh · glocke · milch · wuff · heu · kaese, kanne, honig, saft (Reihen wie ablegen) · reif (Käse fertig gereift) · gondel (art 0 dockt an, 1 fährt los) · krach (Finale)
                                    blubb (Marmelade) · zisch (Fritteuse) · schaum (Seife) · mahlstein (Öl) · quetsch (Trauben) · hobel · scheibe (Töpfer) · weben · schere · maeh · hexenring · pflueck (Beeren) · brenner, huelle, luft (Heißluftballon) · glas, korb, tuete, wolle, topf, stuhl, lehm (Reihen). HH.WARENKLANG[ware], HH.ERNTEKLANG[ware] und HH.WERKKLANG[art] sagen, was wozu gehört
                                    platsch (Stamm ins Wasser) · stau · geloest (Stau geht auf) · ruder · netz (kommt hoch) · fisch, kohle (Reihen) · grunz · graben · trueffel (gefunden) · pilz · raeuchern · segel · flossfahrt (Finale) · ente
   HH.ton.ohr(x, z, weite)          jedes Bild: wohin geguckt wird
   HH.ton.musik(n)                  'titel' | 'hof' | ''. Bei 'hof' wechseln sich die Stücke dieses Hofs ab, genau auf den Schlag
   HH.ton.laut(geräusche, musik)    0 = aus, 1 = normal. Mit drei Angaben gilt die Reihenfolge aus HH.startmusik: (musik, klang, stimme)
   HH.ton.pause(ja)                 Pause oder Seite unsichtbar (HH.ton.still ist dasselbe)
   HH.ton.frei()                    Spiel zu: alles weg, kein Zeitschalter bleibt übrig
   Mit ?stumm in der Adresse bleibt alles still. Daten: klang, klang2 \u2026, musik_titel, musik_hof1 \u2026 (siehe LIEDER) \u2013 was fehlt, holt HH.nach(). */
(function () {
  'use strict';
  var HH = window.HH = window.HH || {}, T = HH.ton = {}, D = HH.DATEN = HH.DATEN || {}, K = window.AudioContext || window.webkitAudioContext, AUS = !K || /[?&]stumm\b/.test(location.search);
  // Name: [Lautstärke, höchstens so viele zugleich, Mindestabstand in s, Reichweite (0 = überall gleich laut), Tonhöhe schwankt um]
  var REGEL = { schnitt: [.95, 4, .045, 1, .08], zupf: [.95, 3, .06, 1, .07], hacken: [.85, 4, .06, 1, .06], baumfall: [.75, 2, .25, 1.6, .06], plumps: [.85, 3, .10, 1.5, .07], saege: [.8, 3, .08, 1.3, .05], klotz: [.7, 5, .042, 1, .03], ablegen: [.75, 5, .042, 1, .03], muenze: [.62, 5, .042, 1, .02], schein: [.72, 5, .040, 1, .03], kasse: [.7, 2, .22, 1.2, .02], voll: [.7, 1, .6, 0, 0], tipp: [.8, 2, .04, 0, .03], huhn: [.4, 2, .5, 1, .06], taube: [.4, 1, 2, 1, .04], hahn: [.4, 1, 3, 2, .02], hammer: [.75, 2, .3, 1.4, .05], mahlen: [.45, 2, .5, .8, .07], fertig: [.85, 2, .5, 0, 0], fanfare: [1, 1, 2, 0, 0], stapel: [.66, 14, .040, 1, .02], geldrauf: [.85, 2, .12, 0, .01], feldvoll: [.95, 2, .3, 0, 0], stufe: [.9, 2, .2, 0, 0], zersaegt: [.75, 3, .08, 1.3, .06],
    mais: [.95, 4, .045, 1, .07], ei: [.74, 5, .042, 1, .03], futter: [.8, 3, .10, 1.1, .05], gegacker: [.55, 2, .8, 1.2, .05], brett: [.7, 5, .042, 1, .03], gatter: [.5, 2, .5, 1, .04], ofen: [.7, 2, .4, 1.1, .05], kuchen: [.75, 2, .25, 1, .02], kutsche: [.8, 2, .5, 1.8, .03], auftrag: [.95, 1, .6, 0, 0], ziehen: [.9, 2, .15, 1.5, .03], kuerbis: [1, 1, 1, 0, 0],
    schuetteln: [.85, 3, .15, 1.2, .06], apfelfall: [.8, 5, .05, 1, .10], presse: [.5, 2, .5, .9, .05], muh: [.45, 1, 1.5, 1.4, .05], glocke: [.36, 2, .3, .9, .04], milch: [.8, 3, .12, 1.1, .06], wuff: [.5, 1, .8, 1.4, .05], heu: [.85, 4, .06, 1, .07], kaese: [.74, 5, .042, 1, .03], kanne: [.7, 5, .042, 1, .03], honig: [.72, 5, .042, 1, .03], saft: [.7, 5, .042, 1, .03], reif: [.75, 2, .25, 1, .02], gondel: [.7, 2, .3, 1.4, .04], krach: [1, 1, 1, 0, 0],
    platsch: [.8, 3, .12, 1.5, .06], stau: [.8, 2, .3, 1.5, .05], geloest: [.95, 1, .8, 2, .02], ruder: [.7, 2, .25, 1.1, .05], netz: [.9, 2, .4, 1.5, .04], fisch: [.74, 5, .042, 1, .03], grunz: [.45, 2, .6, 1.1, .07], graben: [.8, 3, .10, 1.1, .07], trueffel: [.85, 2, .2, 1.5, .02], pilz: [.85, 5, .045, 1, .07], raeuchern: [.6, 2, .5, 1.1, .05], kohle: [.72, 5, .042, 1, .03], segel: [.9, 1, .8, 1.8, .03], flossfahrt: [1, 1, 1, 0, 0], ente: [.3, 1, 2, 1, .04],
    blubb: [.62, 2, .5, .9, .05], zisch: [.64, 2, .5, .9, .05], schaum: [.62, 2, .5, .9, .06], mahlstein: [.52, 2, .5, .9, .05], quetsch: [.55, 2, .5, .9, .05], hobel: [.52, 2, .4, .9, .06], scheibe: [.82, 2, .5, .9, .05], weben: [.5, 2, .4, .9, .04], schere: [.8, 3, .10, 1.1, .05], maeh: [.5, 2, .8, 1.2, .07], hexenring: [.85, 1, .6, 1.4, 0], pflueck: [.85, 4, .045, 1, .08],
    glas: [.72, 5, .042, 1, .03], korb: [.74, 5, .042, 1, .03], tuete: [.74, 5, .042, 1, .03], wolle: [.76, 5, .042, 1, .03], topf: [.72, 5, .042, 1, .03], stuhl: [.66, 5, .042, 1, .03], lehm: [.72, 5, .042, 1, .03],
    brenner: [.66, 2, .5, 1.8, .04], huelle: [.60, 2, .3, 1.2, .06], luft: [.62, 1, 3, 0, 0] };
  // Welche Ware klingt wie, wenn sie auf den Stapel fällt (sonst 'ablegen') · welche Pflanze klingt wie beim Ernten (sonst 'schnitt') · welches Haus klingt wie beim Arbeiten
  HH.WARENKLANG = { holz: 'klotz', brett: 'brett', ei: 'ei', kaese: 'kaese', seife: 'kaese', milch: 'kanne', oel: 'kanne', honig: 'honig', saft: 'saft', fisch: 'fisch', raeucherfisch: 'fisch', kohle: 'kohle', heu: 'heu', sonnenblume: 'heu', lavendel: 'heu', apfel: 'korb', kirsche: 'korb', erdbeere: 'korb', traube: 'korb', kartoffel: 'korb', pilz: 'korb', marmelade: 'glas', pommes: 'tuete', wolle: 'wolle', decke: 'wolle', topf: 'topf', moebel: 'stuhl', lehm: 'lehm' };
  HH.ERNTEKLANG = { moehre: 'zupf', mais: 'mais', sonnenblume: 'mais', kartoffel: 'graben', erdbeere: 'pflueck', traube: 'pflueck', heu: 'heu' };
  HH.WERKKLANG = { marmelade: 'blubb', pommes: 'zisch', seifenkueche: 'schaum', oelmuehle: 'mahlstein', kelter: 'quetsch', schreinerei: 'hobel', toepferei: 'scheibe', lehmgrube: 'lehm', webstube: 'weben', presse: 'presse', raeucherei: 'raeuchern', koehler: 'kohle' };
  // Läuft im Kreis: [Lautstärke, Reichweite]
  var DAUER = { bach: [.62, .8], wasserrad: [.62, .8], motor: [.72, 1.5], seilbahn: [.5, .9], biene: [.5, .32], rolle: [.95, 2], see: [.55, .9], feuer: [.55, .45] };
  // Welche Stücke auf welchem Hof laufen
  var LIEDER = { 1: ['hof1', 'hof2'], 2: ['muehl1', 'muehl2'], 3: ['sonn1', 'sonn2'], 4: ['eich1', 'eich2'] }, SAETZE = 5;   // SAETZE = so viele Geräusch-Pakete gibt es
  // Wer ab und zu in der Ferne zu hören ist: Name, wie oft
  var TIERE = { 1: [['huhn', .46], ['taube', .44], ['hahn', .10]], 3: [['glocke', .48], ['taube', .34], ['muh', .18]], 4: [['ente', .55], ['taube', .45]] };
  function mix(n) { var a = n % 4, b = (a + 1 + (n >> 2) % 3) % 4, d = 0; while (d === a || d === b) d++; return [LIEDER[a + 1][n >> 1 & 1], LIEDER[b + 1][n & 1], LIEDER[d + 1][n >> 2 & 1]]; }   // ab Hof 5: drei Stücke von drei verschiedenen Höfen
  var LEITER = [0, 2, 4, 7, 9, 12, 14], OBEN = [12, 12, 14, 14, 12, 12, 9, 9, 7, 7, 9, 9, 12, 12, 9, 9, 7, 7, 4, 4, 7, 7, 9, 9], WACKEL = [0, 0, 1, 0, 1, 1, 0, 1], LAUF = { klotz: 1, ablegen: 1, muenze: 1, schein: 1, ei: 1, brett: 1, kaese: 1, kanne: 1, honig: 1, saft: 1, fisch: 1, kohle: 1, glas: 1, korb: 1, tuete: 1, wolle: 1, topf: 1, stuhl: 1, lehm: 1 }, PLATZ = { fanfare: 2.0, feldvoll: .65, fertig: .8, auftrag: 1.3, kuerbis: 1.1, krach: 1.5, geloest: .9, flossfahrt: 3.0, hexenring: .9 }, LAUT_M = { titel: .74, hof1: .39, hof2: .39, muehl1: .39, muehl2: .39, sonn1: .39, sonn2: .39, eich1: .39, eich2: .39 }, KANAELE = 28, LAUT_K = 1.65;
  var c = null, ende, bm, bd, bk, bl, kl = null, kan = [], letzt, vorig, reihe, laut = { m: 1, k: 1 }, ohr = { x: 0, z: 0, w: 22, d: 0, t: -9 }, wind = null, tierT = 0, tierV = '', takt = 0, weg = false, wunsch = '', spielt = null, kommt = null, da = '', nr = 0, dran = 0, fehlt = 0, spaet, wo = 1, lieder = LIEDER[1], tiere = TIERE[1], da_ = {}, kreise = {};
  function nix() { }
  function klemm(x, a, b) { return x < a ? a : x > b ? b : x; }
  function leer() { letzt = {}; vorig = {}; reihe = {}; spaet = []; }
  leer();
  function roh(n) { return (D[n] ? Promise.resolve() : HH.nach ? HH.nach(n) : Promise.resolve()).then(function () { var d = D[n]; if (!d) throw new Error('kein Ton ' + n); if (d.d) { var b = atob(d.d), i = b.length, a = new Uint8Array(i); while (i--) a[i] = b.charCodeAt(i); d.b = a; d.d = null; } return d; }); }
  function entpack(b) { return new Promise(function (ok, nein) { if (!c) return nein(new Error('zu')); var p = c.decodeAudioData(b.slice().buffer, ok, nein); if (p && p.catch) p.catch(nein); }); }
  function regler(v, wohin) { var g = c.createGain(); g.gain.value = v; g.connect(wohin); return g; }
  function halt(p, j) { if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(j); else { var v = p.value; p.cancelScheduledValues(j); p.setValueAtTime(v, j); } }
  function sacht(p, v, t) { if (!c) return; var j = c.currentTime; halt(p, j); p.setTargetAtTime(v, j, Math.max(.004, t / 3)); }
  // Letzte Stufe: bis 0,8 unverändert, darüber weich abgerundet statt abgeschnitten (davor halbiert, damit doppelt so laute Spitzen noch hineinpassen)
  function rund() { var n = 4097, a = new Float32Array(n), i, x, b; for (i = 0; i < n; i++) { x = (i / (n - 1) * 2 - 1) * 2; b = Math.abs(x); a[i] = b < .8 ? x : (x < 0 ? -1 : 1) * (.8 + .19 * Math.tanh((b - .8) / .19)); } return a; }
  function bereit() {
    if (AUS) return false; if (c) { saetze(); return true; } try { try { c = new K({ sampleRate: 32000, latencyHint: 'interactive' }); } catch (e) { c = new K(); } } catch (e) { AUS = true; c = null; return false; }
    var d = c.createDynamicsCompressor(), vor; d.threshold.value = -14; d.knee.value = 10; d.ratio.value = 4; d.attack.value = .003; d.release.value = .16; ende = c.createWaveShaper(); ende.curve = rund(); ende.connect(c.destination); vor = regler(.45, ende); d.connect(vor);
    bd = regler(1, vor); bm = regler(laut.m, bd); bk = regler(laut.k * LAUT_K, d); bl = regler(1, bk); takt = setInterval(ticken, 400); tierT = 0;   // Musik läuft am Verdichter vorbei, sonst pumpt sie beim Abladen mit
    saetze(); return true;
  }
  // Geräusche auspacken: 'klang' immer, dazu klang2, klang3 \u2026 bis zu dem Hof, auf dem man ist. Jedes Geräusch merkt sich, in welchem Satz es steckt
  function viele() { return wo > 2 ? SAETZE : wo; }   // ab Hof 3 alle, denn die Bausteine stehen überall
  function saetze() { for (var i = 1; i <= viele(); i++) satz(i === 1 ? 'klang' : 'klang' + i); EXTRA.forEach(satz); }
  // Weitere Geräusch-Pakete von außen: name steht in HH.DATEN, regel und kreis wie REGEL und DAUER
  var EXTRA = []; T.dazu = function (name, regel, kreis) { Object.assign(REGEL, regel || {}); Object.assign(DAUER, kreis || {}); if (EXTRA.indexOf(name) < 0) EXTRA.push(name); if (c) satz(name); };
  function satz(name) {
    if (!c || da_[name]) return; da_[name] = 1; var fuer = c;
    roh(name).then(function (q) { return c === fuer ? entpack(q.b).then(function (p) { if (c !== fuer) return; var a = p.getChannelData(0), n = Math.min(a.length, p.sampleRate * .3), i = 1, s = 0, k, l; for (; i < n; i++) if (Math.abs(a[i]) > Math.abs(a[s])) s = i; if (!kl) kl = { v: {} }; for (k in q.v) { l = q.v[k].slice(); l.p = p; l.ab = Math.abs(a[s]) > .4 ? s / p.sampleRate - q.m : 0; kl.v[k] = l; } }) : null; }).catch(function () { fehlt++; if (c === fuer) da_[name] = 0; });   // kam es nicht an, versucht es der nächste Aufruf von hof() wieder
  }
  T.hof = function (n, o) { wo = n || 1; lieder = o && o.lieder || LIEDER[wo] || mix(wo); tiere = TIERE[o && o.tiere || (wo > 4 ? [1, 3, 4][wo % 3] : wo)] || TIERE[1]; if (AUS) return; saetze(); musikStand(); };
  T.an = function () { if (AUS) return; bereit(); if (c && c.state !== 'running' && !weg) { var p = c.resume(); if (p && p.then) p.then(musikStand, nix); } else if (c) musikStand(); };

  // \u2550\u2550\u2550\u2550\u2550 Geräusche: feste Kanäle (Regler + Richtung), die immer wieder benutzt werden. Je Geräusch entsteht nur die eine Tonquelle \u2550\u2550\u2550\u2550\u2550
  function kanal() { for (var i = 0; i < kan.length; i++) if (!kan[i].n) return kan[i]; if (kan.length >= KANAELE) return null; var k = { g: c.createGain(), p: c.createStereoPanner ? c.createStereoPanner() : null, n: '', q: null }; if (k.p) { k.g.connect(k.p); k.p.connect(bk); } else k.g.connect(bk); kan.push(k); return k; }
  function einmal(name, v, seite, hoch, nach, art) {   // nach = erst in so vielen Sekunden, art = genau diese Spielart
    var l = kl.v[name], k = l && kanal(); if (!k) return null; var i = art === undefined ? Math.floor(Math.random() * l.length) : Math.min(art, l.length - 1), q = c.createBufferSource(), j = c.currentTime; if (art === undefined && l.length > 1 && i === vorig[name]) i = (i + 1) % l.length; vorig[name] = i; nach = nach || 0;
    q.buffer = l.p; q.playbackRate.value = hoch; k.g.gain.setValueAtTime(v, j); if (k.p) k.p.pan.setValueAtTime(seite, j); k.n = name; k.t = j + nach; k.q = q; q.connect(k.g); q.onended = function () { q.onended = null; q.disconnect(); if (k.q === q) { k.q = null; k.n = ''; } }; q.start(nach ? j + nach : 0, Math.max(0, l[i][0] + l.ab), l[i][1]); return { k: k, q: q };
  }
  function abbrechen(s) { if (!s || s.k.q !== s.q) return; var j = c.currentTime; if (s.k.t <= j) { s.k.g.gain.setTargetAtTime(0, j, .012); s.q.stop(j + .06); return; } s.q.onended = null; try { s.q.stop(); } catch (e) { nix(); } s.q.disconnect(); s.k.q = null; s.k.n = ''; }
  // Am Stück geht es die Leiter hoch (fünf Töne aus A-Dur, je dreimal). Oben spielt es eine kleine Melodie im Kreis und wird etwas leiser, damit auch ein riesiger Turm beim Abladen nicht nervt
  function lauf(name, j, neu) { var r = reihe[name] || (reihe[name] = { n: 0, t: -9 }); r.n = neu || j - r.t > .5 ? 0 : r.n + 1; r.t = j; return r.n; }
  function stufe(n) { return Math.pow(2, (n < 18 ? LEITER[Math.floor(n / 3)] : OBEN[(n - 18) % OBEN.length]) / 12); }
  // Turm: je voller, desto höher. Landet viel auf einmal, geht es dazwischen einen Schritt auf und ab, sonst rattert es
  function turmTon(h, s) { return Math.pow(2, LEITER[Math.min(6, Math.round(klemm((h - 1) / .6, 0, 1) * 5) + s)] / 12); }
  T.kann = function (n) { if (AUS || !REGEL[n] && !DAUER[n]) return false; var i, d, q = DAUER[n] ? '_' + n : n; if (kl && kl.v[q]) return true; for (i = 1; i <= viele(); i++) { d = D[i === 1 ? 'klang' : 'klang' + i]; if (d && d.v && d.v[q]) return true; } return false; };
  T.spiel = function (name, o) {
    if (AUS || !c || !kl || !laut.k || weg || c.state !== 'running') return; if (LAUF[name] && !kl.v[name]) name = 'ablegen'; var r = REGEL[name]; if (!r || !kl.v[name]) return; o = o || {}; var j = c.currentTime, ort = o.x !== undefined && o.z !== undefined, dx = ort ? o.x - ohr.x : 0, dz = ort ? o.z - ohr.z : 0, d = Math.sqrt(dx * dx + dz * dz), fremd = d > 3.2, n = 0, alle = 0, i; if (j - (letzt[name] || -9) < r[2] * (fremd ? 1.7 : 1)) return;
    for (i = 0; i < kan.length; i++) if (kan[i].n) { if (kan[i].t <= j) alle++; if (kan[i].n === name) n++; } if (n >= r[1] || fremd && alle > 11) return;
    var v = r[0] * (o.laut === undefined ? 1 : o.laut), seite = 0, hoch = o.hoch || 0; if (ort) { if (r[3]) { d /= (ohr.w * .5 + 4) * r[3]; v /= 1 + d * d * 1.3; if (v < .03) return; } seite = klemm(dx / (ohr.w * .75 + 4), -.7, .7); }
    var zahl = o.zahl || 0, nach = o.nach === undefined ? name === 'stapel' ? .2 : 0 : o.nach, mal = name === 'geldrauf' ? 1 : klemm(zahl, 1, 12), art = o.art, h, w; letzt[name] = j; if (name === 'geldrauf') art = zahl > 16 ? 2 : zahl && zahl < 4 ? 0 : 1;
    if (name === 'hammer' && j - (letzt.feldvoll || -9) < .3) { spaet = [einmal(name, v * .5, seite, 1, .95)]; return; }   // erst klingt das volle Feld allein, dann wird einmal leise gehämmert
    if (name === 'fertig') { spaet.forEach(abbrechen); spaet = []; nach = Math.max(nach, .72 - (j - (letzt.feldvoll || -9))); }   // steht es sofort (angeheuerte Leute), klingt eins nach dem anderen
    for (i = 0; i < mal; i++) {
      w = v; if (name === 'stapel') { n = lauf(name, j + i * .05); h = turmTon(hoch, mal > 1 ? i >> 1 : n < 3 ? 0 : WACKEL[n % 8]); w *= Math.max(.72, 1 - n * .012) * (.9 + Math.random() * .2); }
      else if (LAUF[name] && (hoch || mal > 1 || (name === 'muenze' || name === 'ei') && !fremd)) { n = lauf(name, j + i * .05, hoch === 1 && !i); h = stufe(n); if (n > 11) w *= Math.max(.68, 1 - (n - 12) * .02); }
      else h = LAUF[name] ? stufe(Math.floor(Math.random() * 9)) : (hoch || 1) * (1 + (Math.random() * 2 - 1) * r[4]);
      einmal(name, w, seite, h, nach + i * .05, art);
    } if (PLATZ[name]) leiser(PLATZ[name] + nach);
  };
  function leiser(t) { var j = c.currentTime, g = bd.gain; halt(g, j); g.setTargetAtTime(.28, j, .04); g.setTargetAtTime(1, j + t, .45); }   // Musik macht kurz Platz
  // Läuft im Kreis, solange jemand ruft: eine Quelle je Name, Lautstärke und Tonhöhe wandern weich mit
  T.dauer = function (name, o) {
    var r = DAUER[name], l = kl && kl.v['_' + name], k = kreise[name], j; if (AUS || !c || !r || !l || weg) return; j = c.currentTime; if (k) { k.t = j; if (j - k.u < .09) return; } o = o || {};
    var v = r[0] * (o.laut === undefined ? 1 : o.laut), seite = 0, dx, dz, d; if (o.x !== undefined && o.z !== undefined) { dx = o.x - ohr.x; dz = o.z - ohr.z; d = Math.sqrt(dx * dx + dz * dz) / ((ohr.w * .5 + 4) * r[1]); v /= 1 + d * d * 1.6; if (d > 2.4) v = 0; seite = klemm(dx / (ohr.w * .75 + 4), -.7, .7); }
    if (!k) { if (!v) return; var a = Math.max(0, l[0][0] + l.ab), q = c.createBufferSource(), p = c.createStereoPanner ? c.createStereoPanner() : null, g = regler(0, p || bk); if (p) p.connect(bk); q.buffer = l.p; q.loop = true; q.loopStart = a; q.loopEnd = a + l[0][1]; q.playbackRate.value = o.hoch || 1; q.connect(g); q.start(0, a + Math.random() * l[0][1]); k = kreise[name] = { q: q, g: g, p: p, v: 0, s: 0, h: o.hoch || 1, t: j }; }
    k.u = j; if (Math.abs(v - k.v) > .006) { k.v = v; sacht(k.g.gain, v, .5); } if (k.p && Math.abs(seite - k.s) > .02) { k.s = seite; sacht(k.p.pan, seite, .4); } if (o.hoch && Math.abs(o.hoch - k.h) > .01) { k.h = o.hoch; sacht(k.q.playbackRate, o.hoch, .5); }
  };
  function kreisWeg(n) { var k = kreise[n], j = c.currentTime; delete kreise[n]; sacht(k.g.gain, 0, .5); k.q.onended = function () { k.q.onended = null; k.q.disconnect(); k.g.disconnect(); if (k.p) k.p.disconnect(); }; k.q.stop(j + .9); }
  T.ohr = function (x, z, weite, dreh) { ohr.x = x; ohr.z = z; ohr.w = weite || 22; ohr.d = dreh || 0; ohr.t = c ? c.currentTime : 0; };

  // \u2550\u2550\u2550\u2550\u2550 Musik \u2550\u2550\u2550\u2550\u2550
  function quelle(name, p, dauer) { var g = regler(0, bm), q = c.createBufferSource(); q.buffer = p; q.loop = true; q.loopStart = .06; q.loopEnd = Math.min(p.duration, .06 + dauer); q.connect(g); return { n: name, q: q, g: g, dauer: dauer, ab: 0 }; }
  function weg_(s, ab, t) { if (!s || !c) return; var g = s.g.gain, j = c.currentTime; ab = Math.max(j, ab); if (ab <= j + .01) halt(g, j); else g.setValueAtTime(LAUT_M[s.n], ab); g.linearRampToValueAtTime(0, ab + t); s.q.onended = function () { s.q.onended = null; s.q.disconnect(); s.g.disconnect(); s.q.buffer = null; }; s.q.stop(ab + t + .03); }
  function abbestellt() { if (kommt) { var k = kommt; kommt = null; if (k.q) { try { k.q.stop(); } catch (e) { nix(); } k.q.disconnect(); k.g.disconnect(); } } }
  function los(name, ein, ausz) {
    var n = ++nr; da = name; abbestellt(); roh('musik_' + name).then(function (d) { return n === nr && c ? entpack(d.b).then(function (p) { if (n !== nr || !c) return; weg_(spielt, 0, ausz); var s = quelle(name, p, d.dauer), j = c.currentTime + .03, g = s.g.gain; g.setValueAtTime(.0001, j); g.exponentialRampToValueAtTime(LAUT_M[name], j + ein); s.q.start(j, .06); s.ab = j; spielt = s; }) : null; }).catch(function () { if (n === nr) { fehlt++; da = ''; dran = c ? c.currentTime + 6 : 0; } });   // kam nicht an: in 6 Sekunden noch einmal
  }
  function wechseln(name) {   // das andere Hof-Stück beginnt genau, wenn dieses einmal durch ist
    var n = nr, T1 = spielt.ab + spielt.dauer; kommt = { n: name, t: T1, q: null }; var k = kommt;
    roh('musik_' + name).then(function (d) { return n === nr && c && kommt === k ? entpack(d.b).then(function (p) { if (n !== nr || !c || kommt !== k) return; var j = c.currentTime, s = quelle(name, p, d.dauer); while (T1 < j + .08) T1 += spielt.dauer / 8; s.g.gain.setValueAtTime(LAUT_M[name], T1); s.q.start(T1, .06); s.ab = T1; s.t = T1; weg_(spielt, T1 - .025, .05); kommt = s; }) : null; }).catch(function () { if (kommt === k) { kommt = null; fehlt++; if (spielt) spielt.ab += spielt.dauer; } });   // fehlt es, läuft dieses einfach weiter
  }
  function musikStand() {
    if (!c || c.state !== 'running') return; var n = laut.m ? wunsch : '', j = c.currentTime; if (kommt && kommt.q && j >= kommt.t) { spielt = kommt; da = kommt.n; kommt = null; }
    if (!n) { if (da) { nr++; da = ''; abbestellt(); weg_(spielt, 0, 1.0); spielt = null; } return; } if (j < dran) return;
    if (n === 'hof') { var L = lieder, i = L.indexOf(da), v = L.indexOf(vorig.hof); if (i < 0) { los(L[v < 0 ? Math.floor(Math.random() * L.length) : (v + 1) % L.length], da ? 1.1 : .3, 1.5); vorig.hof = da; } else if (L.length > 1 && spielt && spielt.n === da && !kommt && spielt.ab + spielt.dauer - j < 9) { vorig.hof = L[(i + 1) % L.length]; wechseln(vorig.hof); } return; }
    if (da !== n) los(n, .04, 1.2);
  }
  T.musik = function (n) { wunsch = n || ''; if (AUS) return; var u = navigator.userActivation; if (!c && n && (!u || u.hasBeenActive)) T.an(); musikStand(); };

  // \u2550\u2550\u2550\u2550\u2550 Alle 0,4 s: Musikwechsel, Wind, ab und zu ein Tier in der Ferne \u2550\u2550\u2550\u2550\u2550
  function ticken() {
    if (!c || c.state !== 'running') return; musikStand(); if (!kl || !kl.v._luft) return; var j = c.currentTime, q_; for (q_ in kreise) if (j - kreise[q_].t > .45) kreisWeg(q_); var im = laut.k && j - ohr.t < 1.5, v = im ? .30 : 0;
    if (!wind && im) { var l = kl.v._luft[0], a = Math.max(0, l[0] + kl.v._luft.ab), q = c.createBufferSource(), g = regler(0, bl); q.buffer = kl.v._luft.p; q.loop = true; q.loopStart = a; q.loopEnd = a + l[1]; q.connect(g); q.start(0, a + Math.random() * l[1]); wind = { q: q, g: g, v: 0 }; }
    if (wind && wind.v !== v) { wind.v = v; sacht(wind.g.gain, v, 1.6); } if (!im) return; if (!tierT) tierT = j + 7 + Math.random() * 9;
    if (j > tierT) { tierT = j + 16 + Math.random() * 26; var z = Math.random(), i = 0, t; while (i < tiere.length - 1 && (z -= tiere[i][1]) > 0) i++; t = tiere[i][0]; if (t === tierV) t = tiere[i ? 0 : 1][0]; tierV = t; einmal(t, .16 + Math.random() * .12, Math.random() * 1.3 - .65, .95 + Math.random() * .1); }
  }
  T.laut = function (a, b, s) { if (s !== undefined) { laut.m = +a || 0; laut.k = +b || 0; } else { laut.k = +a || 0; if (b !== undefined) laut.m = +b || 0; } if (!c) return; sacht(bm.gain, laut.m, .2); sacht(bk.gain, laut.k * LAUT_K, .1); musikStand(); };
  T.pause = T.still = function (ja) { weg = !!ja; if (!c) return; var p = ja ? c.suspend() : c.resume(); if (p && p.then) p.then(ja ? nix : musikStand, nix); };
  T.frei = function () { nr++; if (takt) clearInterval(takt); takt = 0; wunsch = da = ''; var alt = c; c = null; kl = wind = spielt = kommt = null; kan = []; kreise = {}; da_ = {}; wo = 1; lieder = LIEDER[1]; tiere = TIERE[1]; leer(); tierT = dran = 0; ohr.t = -9; weg = false; ende = bm = bd = bk = bl = null; if (alt) { var p = alt.close(); if (p && p.catch) p.catch(nix); } };
  T._stand = function () { return { c: c, ende: ende, laut: [laut.k, laut.m], zu: c ? c.state : 'aus', klang: !!kl, laeuft: kan.filter(function (k) { return k.n; }).map(function (k) { return k.n; }), kanaele: kan.length, musik: spielt && spielt.n, kommt: kommt && kommt.n, da: da, wunsch: wunsch, wind: wind && wind.v, hof: wo, lieder: lieder.join(), saetze: Object.keys(da_).filter(function (k) { return da_[k]; }).join(), kreise: Object.keys(kreise).map(function (k) { return k + ' ' + kreise[k].v.toFixed(2); }), takt: takt, fehlt: fehlt, rest: c && spielt ? +(spielt.ab + spielt.dauer - c.currentTime).toFixed(2) : 0 }; };
  T._vor = function (s) { if (spielt) spielt.ab -= s; };   // nur zum Prüfen: so tun, als wäre das Stück schon weiter
})();
;