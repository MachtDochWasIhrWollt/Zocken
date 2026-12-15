// Spiele-Ecke – Ameisen-Puzzle: Ameisen futtern ein Pixelbild Farbe für Farbe weg; Joker so oft man will.
// Alles bleibt auf dem Gerät (ein Eintrag „spiele-ecke-ameisen“ im Speicher), nichts geht ins Internet.
(function () {
/* ───── stufe3/gemeinsam/bildkern.js ───── */
/* Stufe 3 – gemeinsamer Bild-Baukasten (nur für Vorschau und Prüfung außerhalb des Spiels).
 *
 * Er enthält GENAU dieselben Mal-Werkzeuge wie der Spielkern final\ameisen.js (pBg, pEl, pCi, pRc, pPg, pLn, pDot, cloud, stars)
 * und dieselbe Farb-Verkleinerung wie buildGrid() dort. Nur sind die Werkzeuge hier in einem Objekt P gebündelt.
 *
 * So meldet sich ein Motiv an (eine Datei darf beliebig viele anmelden):
 *
 *   AgBild.motiv({
 *     id: 'leuchtturm',            // eindeutig, klein, ohne Leerzeichen
 *     name: 'Leuchtturm',          // deutsch, so sieht es der Spieler
 *     bg: 'kueste_abend',          // Hintergrund-Thema der Spielseite (Liste: AgBild.THEMEN)
 *     mal: function (P, r) { ... } // malt ins Raster; r() = Zufall 0..1 (je Level immer gleich)
 *   });
 *
 * Werkzeuge in P (Maße immer 0..1 vom Bild, x nach rechts, y nach unten; ch = Farbbuchstabe aus P.KEYS):
 *   P.bg(ch)                       ganzes Bild füllen
 *   P.el(cx, cy, rx, ry, ch)       Ellipse            P.ci(cx, cy, r, ch)  Kreis (r in Bildhöhen)
 *   P.rc(x0, y0, x1, y1, ch)       Rechteck           P.pg([x,y, x,y, ...], ch)  Vieleck
 *   P.ln(x0, y0, x1, y1, ch)       Linie (1 Klötzchen dick)
 *   P.dot(u, v, ch)                ein Klötzchen      P.put(x, y, ch)  ein Klötzchen nach Raster-Nummer
 *   P.set(x, y, k)                 Klötzchen mit Farb-NUMMER k (1..KEYS.length) – für fertig gerechnete Bilder
 *   P.get(x, y)                    Farb-Nummer an der Stelle (0 = nichts)
 *   P.cloud(x, y, s)  P.stars(r, n, ymax)  P.pk(r, liste)
 *   P.W, P.H                       Rastergröße in Klötzchen (20x15 bis 60x45, immer 4:3)
 *   P.KEYS, P.pal                  Farbbuchstaben und ihre Farben (#rrggbb)
 */
(function () {
  'use strict';
  var KEYS = 'cgdntwkpryoBbsv';
  var PAL = { c: '#7cc4ea', g: '#6dbb4c', d: '#3f8f3a', n: '#8a5230', t: '#e9b274', w: '#fffdf7', k: '#43302c', p: '#f58fb0', r: '#e2483d',
    y: '#f7c93a', o: '#f08a2c', B: '#34509a', b: '#3f7fd6', s: '#9aa3ad', v: '#a48be0' };
  var NEUTRAL = '#6b4630';
  /* Hintergrund-Themen der Spielseite (hinter Rahmen und Kacheln). Die ersten 14 gibt es schon, die übrigen kommen dazu. */
  var THEMEN = ['picknick', 'hundewiese', 'himmel', 'kueste_abend', 'sesam', 'kuscheldecke', 'meer', 'gaensebluemchen', 'waldboden',
    'weltall', 'unterwasser', 'wueste', 'eisdiele', 'blaetter', 'pastellhimmel',
    'schnee', 'abendhimmel', 'bauernhof', 'herbst', 'kueche', 'stadt', 'fest', 'kinderzimmer', 'musik', 'strand', 'blumenwiese', 'holztisch'];

  function lrng(sd) { var s = (sd % 2147483646) + 1; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function hex2rgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  /* wie im Spiel: alle 10 Level etwas größer, ab Level 101 volle Größe 60 x 45 */
  function gridSize(n, hard) { var w = 20 + 4 * Math.min(10, Math.floor((n - 1) / 10)); if (hard && w < 60) w += 4; return w; }

  function makeP(W, H, keys, pal) {
    keys = keys || AgBild.KEYS; pal = pal || AgBild.PAL;
    var PG = new Uint8Array(W * H), GW = W, GH = H;
    function pK(ch) { return keys.indexOf(ch) + 1; }
    function pPut(x, y, ch) { if (x >= 0 && y >= 0 && x < GW && y < GH) PG[y * GW + x] = pK(ch); }
    function pBg(ch) { var k = pK(ch), i; for (i = 0; i < PG.length; i++) PG[i] = k; }
    function pEl(cx, cy, rx, ry, ch) {
      var x, y, u, v, k = pK(ch);
      if (rx <= 0 || ry <= 0) return;
      for (y = Math.max(0, Math.floor((cy - ry) * GH)); y <= Math.min(GH - 1, Math.ceil((cy + ry) * GH)); y++)
        for (x = Math.max(0, Math.floor((cx - rx) * GW)); x <= Math.min(GW - 1, Math.ceil((cx + rx) * GW)); x++) {
          u = ((x + 0.5) / GW - cx) / rx; v = ((y + 0.5) / GH - cy) / ry;
          if (u * u + v * v <= 1) PG[y * GW + x] = k;
        }
    }
    function pCi(cx, cy, r, ch) { pEl(cx, cy, r * GH / GW, r, ch); }
    function pRc(x0, y0, x1, y1, ch) {
      var x, y, u, v, k = pK(ch);
      for (y = 0; y < GH; y++) { v = (y + 0.5) / GH; if (v < y0 || v > y1) continue; for (x = 0; x < GW; x++) { u = (x + 0.5) / GW; if (u >= x0 && u <= x1) PG[y * GW + x] = k; } }
    }
    function pPg(p, ch) {
      var x, y, u, v, i, j, n = p.length / 2, ins, k = pK(ch), xi, yi, xj, yj;
      for (y = 0; y < GH; y++) { v = (y + 0.5) / GH;
        for (x = 0; x < GW; x++) { u = (x + 0.5) / GW; ins = false;
          for (i = 0, j = n - 1; i < n; j = i++) {
            xi = p[i * 2]; yi = p[i * 2 + 1]; xj = p[j * 2]; yj = p[j * 2 + 1];
            if (((yi > v) !== (yj > v)) && (u < (xj - xi) * (v - yi) / (yj - yi) + xi)) ins = !ins;
          }
          if (ins) PG[y * GW + x] = k;
        } }
    }
    function pLn(x0, y0, x1, y1, ch) {
      var n = Math.ceil(Math.max(Math.abs(x1 - x0) * GW, Math.abs(y1 - y0) * GH) * 2) + 1, i, f;
      for (i = 0; i <= n; i++) { f = i / n; pPut(Math.floor((x0 + (x1 - x0) * f) * GW), Math.floor((y0 + (y1 - y0) * f) * GH), ch); }
    }
    function pDot(u, v, ch) { pPut(Math.floor(u * GW), Math.floor(v * GH), ch); }
    function pk(r, a) { return a[Math.floor(r() * a.length)]; }
    function cloud(x, y, s) { pEl(x, y, 0.09 * s, 0.045 * s, 'w'); pEl(x + 0.05 * s, y - 0.03 * s, 0.06 * s, 0.045 * s, 'w'); pEl(x - 0.05 * s, y - 0.015 * s, 0.05 * s, 0.035 * s, 'w'); }
    function stars(r, n, ymax) { for (var i = 0; i < n; i++) pDot(r(), r() * ymax, r() < 0.5 ? 'y' : 'w'); }
    return {
      W: GW, H: GH, grid: PG, KEYS: keys, pal: pal, key: pK,
      put: pPut, bg: pBg, el: pEl, ci: pCi, rc: pRc, pg: pPg, ln: pLn, dot: pDot, pk: pk, cloud: cloud, stars: stars,
      set: function (x, y, k) { if (x >= 0 && y >= 0 && x < GW && y < GH) PG[y * GW + x] = k; },
      get: function (x, y) { return (x >= 0 && y >= 0 && x < GW && y < GH) ? PG[y * GW + x] : 0; }
    };
  }

  /* Farb-Verkleinerung wie im Spiel (buildGrid): die häufigsten K Farben bleiben (K = 8 am Anfang, ab Level 25 12),
     seltene Farben (weniger als minCnt Klötzchen) werden zur nächstähnlichen behaltenen Farbe. */
  function reduce(P, n) {
    var i, t, k, used = [], order = [], keep = [], map = [], pal = [NEUTRAL], K, minCnt, a, b, d, bd, best, out = new Uint8Array(P.grid.length);
    for (i = 0; i <= P.KEYS.length; i++) used[i] = 0;
    for (i = 0; i < P.grid.length; i++) used[P.grid[i]]++;
    for (i = 1; i <= P.KEYS.length; i++) if (used[i] > 0) order.push(i);
    order.sort(function (p, q) { return used[q] - used[p]; });
    K = clamp(8 + Math.floor((n - 1) / 6), 8, 12); minCnt = Math.max(3, Math.round(P.W * P.H * 0.004));
    for (i = 0; i < order.length; i++) if (i < 2 || (i < K && used[order[i]] >= minCnt)) keep.push(order[i]);
    for (i = 0; i < keep.length; i++) { map[keep[i]] = pal.length; pal.push(P.pal[P.KEYS.charAt(keep[i] - 1)]); }
    for (i = 0; i < order.length; i++) {
      k = order[i]; if (map[k]) continue;
      a = hex2rgb(P.pal[P.KEYS.charAt(k - 1)]); best = keep[0]; bd = 1e9;
      for (t = 0; t < keep.length; t++) { b = hex2rgb(P.pal[P.KEYS.charAt(keep[t] - 1)]); d = (a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2]); if (d < bd) { bd = d; best = keep[t]; } }
      map[k] = map[best];
    }
    for (i = 0; i < P.grid.length; i++) out[i] = map[P.grid[i]] || 0;
    return { grid: out, pal: pal, farben: pal.length - 1, roh: order.length, K: K };
  }

  function lum(h) { var a = hex2rgb(h); return (0.299 * a[0] + 0.587 * a[1] + 0.114 * a[2]) / 255; }
  function mix(h, to, f) { var a = hex2rgb(h); return 'rgb(' + Math.round(a[0] + (to - a[0]) * f) + ',' + Math.round(a[1] + (to - a[1]) * f) + ',' + Math.round(a[2] + (to - a[2]) * f) + ')'; }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  /* so malt das Spiel ein flaches Bild-Klötzchen (TH.block, Schalter „flach“ = Standard) */
  function blockFlach(ctx, s, hex) {
    var g = s >= 10 ? Math.max(1, Math.round(s * 0.06)) : (s >= 6 ? 1 : 0), L = lum(hex), lt = L > 0.8, o = lt ? Math.max(1, Math.round(s * 0.05)) : 0, w = s - g - o, r = w >= 14 ? w * 0.14 : 0;
    ctx.fillStyle = mix(hex, 0, lt ? 0.24 : 0.16); ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = hex;
    if (r >= 2) { rr(ctx, o, o, w, w, r); ctx.fill(); } else ctx.fillRect(o, o, w, w);
  }

  /* Ein Motiv so ins Raster bringen, wie das Spiel es in Level n tut (gleicher Zufall, gleiche Größe, ggf. gespiegelt) */
  function bauen(m, n, opt) {
    opt = opt || {};
    var W = gridSize(n, !!opt.hard), H = W * 3 / 4, r = lrng(n * 7919 + 17), P = makeP(W, H, opt.keys, opt.pal), x, y, t;
    r(); r(); if (n > 14) r();
    P.bg('c'); m.mal(P, r);
    if (n > 14 && r() < 0.5) for (y = 0; y < H; y++) for (x = 0; x < W / 2; x++) { t = P.grid[y * W + x]; P.grid[y * W + x] = P.grid[y * W + W - 1 - x]; P.grid[y * W + W - 1 - x] = t; }
    return { P: P, red: reduce(P, n) };
  }
  /* Canvas wie im Spiel (flache Klötzchen), Breite in CSS-Pixeln */
  function zeichnen(b, breite) {
    var P = b.P, red = b.red, s = Math.max(2, Math.floor(breite / P.W)), cv = document.createElement('canvas'), c, x, y, k;
    cv.width = P.W * s; cv.height = P.H * s; c = cv.getContext('2d');
    for (y = 0; y < P.H; y++) for (x = 0; x < P.W; x++) {
      k = red.grid[y * P.W + x]; c.save(); c.translate(x * s, y * s);
      if (k) blockFlach(c, s, red.pal[k]); else { c.fillStyle = '#e9dcbf'; c.fillRect(0, 0, s, s); }
      c.restore();
    }
    return cv;
  }

  var AgBild = window.AgBild = {
    KEYS: KEYS, PAL: PAL, NEUTRAL: NEUTRAL, THEMEN: THEMEN,
    lrng: lrng, gridSize: gridSize, makeP: makeP, reduce: reduce, bauen: bauen, zeichnen: zeichnen, blockFlach: blockFlach,
    hex2rgb: hex2rgb,
    motiv: function (m) {
      if (!m || !m.id || typeof m.mal !== 'function') throw new Error('Motiv braucht id und mal()');
      if (THEMEN.indexOf(m.bg) < 0) console.warn('Motiv ' + m.id + ': unbekanntes Hintergrund-Thema ' + m.bg);
      (window.AgMotive = window.AgMotive || []).push(m);
    }
  };
  window.AgMotive = window.AgMotive || [];
})();

/* ───── stufe3/bilder/palette.js ───── */
/* Stufe 3 – Farbpalette für die Pixelbilder des Ameisen-Puzzles.
 *
 * Die ersten 15 Buchstaben sind die alten (gleiche Reihenfolge, gleiche Bedeutung) – nur die Töne sind aufeinander abgestimmt:
 * alles etwas wärmer, ähnlich kräftig, kein Ton sticht mehr heraus.
 * Dahinter 10 neue Töne für Licht und Schatten. Merkhilfe: der GROSSE Buchstabe ist der zweite Ton der kleinen Farbe
 * (C = helles c, N = dunkles n …), nur B/b gab es schon und „a“ ist Türkis.
 *
 * Regel: Jedes Paar hat mindestens ΔE 18 Abstand (CIE76) – geprüft mit pruefen.py. Wer hier einen Ton ändert: danach pruefen.py starten.
 */
(function () {
  'use strict';
  AgBild.KEYS = 'cgdntwkpryoBbsv' + 'CGNTRYSVPa';
  AgBild.PAL = {
    /* --- die 15 alten --- */
    c: '#79c6ec',   /* Himmelblau */
    g: '#72bf4a',   /* Grün */
    d: '#2e7f4a',   /* Dunkelgrün */
    n: '#96592f',   /* Braun */
    t: '#eebd80',   /* Haut / Sand */
    w: '#fffaf0',   /* Weiß (leicht warm) */
    k: '#33262e',   /* Fast-Schwarz (Umrisse, Augen) */
    p: '#f28cb0',   /* Rosa */
    r: '#e04a3e',   /* Rot */
    y: '#fbd03f',   /* Gelb */
    o: '#f28a2a',   /* Orange */
    B: '#2b468f',   /* Dunkelblau */
    b: '#3a84dc',   /* Blau */
    s: '#9ba6b3',   /* Grau */
    v: '#a084dc',   /* Lila */
    /* --- 10 neue für Licht und Schatten --- */
    C: '#c8ecfa',   /* Hellblau: Himmel am Horizont, Glanz auf Wasser und Glas */
    G: '#bfe46c',   /* Hellgrün: Licht auf Wiese und Blättern */
    N: '#5e3722',   /* Dunkelbraun: Schatten auf Holz, Stämme, Erde */
    T: '#fbe6b6',   /* Creme: Licht auf Sand, Fell, Brötchen */
    R: '#a32a3c',   /* Dunkelrot: Schatten auf Rot */
    Y: '#d69a28',   /* Gold / Ocker: Schatten auf Gelb und Orange */
    S: '#5d6b7c',   /* Dunkelgrau: Fels, Metall, Schatten auf Grau */
    V: '#6f3d90',   /* Dunkellila: Abendhimmel, ferne Berge */
    P: '#fbcdd3',   /* Hellrosa: Abendwolken, Licht auf Rosa */
    a: '#35bfae'    /* Türkis: flaches Wasser, Fische */
  };
})();

/* ───── stufe3/bilder/helfer.js ───── */
/* Stufe 3 – Mal-Helfer für die Pixelbilder (AgBild.helfer.*).
 *
 * Alle Helfer benutzen NUR die Werkzeuge von P (P.get, P.set, P.key, P.el, P.rc, P.W, P.H …) – sie lassen sich also
 * 1:1 in den Spielkern übernehmen.
 *
 * Kurz erklärt:
 *   budget(P)                       Farb-Zähler: passt auf, dass ein Bild nie mehr Farben malt, als das Spiel in der Größe behält
 *     F.muss('cgk…')                Pflichtfarben anmelden
 *     F.f('N', 'n')                 „nimm N, wenn noch Platz ist, sonst n“   F.f('y') → 'y' oder null (dann weglassen)
 *     F.st                          Detail-Stufe 0..3 (0 = kleinstes Bild)
 *   figur(P, 'k', function(){…})    malt eine Form und legt außen herum einen 1 Klötzchen breiten Umriss; gibt die Maske zurück
 *   weg(P, x0, y0, x1, y1)          (nur in figur) schneidet ein Rechteck wieder weg – für Halbkreise
 *   schatten(P, maske, von, nach, dicke, nur)   Schattenrand rechts unten (Licht kommt immer von links oben); nur = 'x' / 'y': nur Seite / nur unten
 *   licht(P, maske, von, nach, dicke, nur)      Lichtrand links oben
 *   ersetze(P, von, nach, x0, y0, x1, y1)  im Rechteck eine Farbe umfärben      farbe(P, u, v)  Farbbuchstabe an einer Stelle
 *   kugel(P, cx, cy, rx, ry, ch, schattenCh, lichtCh)   Ellipse mit Schattensichel und Lichtpunkt
 *   rund(P, cx, cy, r, ch)          Kreis, der auch ganz klein gleichmäßig rund wird (Sonne, Mond)
 *   baender(P, 'VvpP', y0, y1)      waagerechte Farbstreifen (Himmel, Wasser)
 *   wolke(P, x, y, s, ch)           Wolke mit flachem Boden
 *   streu(P, r, n, x0, y0, x1, y1, ch, aufCh)   n einzelne Klötzchen verstreuen, nur auf der Farbe aufCh
 *   d(P)                            passende Rand-Dicke zur Bildgröße (1 bis 2 Klötzchen)
 *   blockFlach(ctx, s, hex)         Vorschlag für ein schöneres flaches Klötzchen (siehe unten)
 */
(function () {
  'use strict';
  var h = AgBild.helfer = AgBild.helfer || {};

  /* Detail-Stufe nach Bildbreite. Das Spiel behält je Level 8 bis 12 Farben; im schweren Modus ist das Bild eine Nummer
     größer bei gleicher Farbzahl. Diese Tabelle ist deshalb vorsichtig: bis 24 breit 8, bei 28: 9, bei 32: 11, ab 36: 12. */
  h.stufe = function (P) { return P.W <= 24 ? 0 : (P.W <= 28 ? 1 : (P.W <= 32 ? 2 : 3)); };
  h.d = function (P) { return P.W >= 44 ? 2 : 1; };

  h.budget = function (P) {
    var st = h.stufe(P), F = { st: st, max: [8, 9, 11, 12][st], n: 0, hat: {} };
    F.muss = function (s) { for (var i = 0; i < s.length; i++) if (!F.hat[s.charAt(i)]) { F.hat[s.charAt(i)] = 1; F.n++; } return F; };
    F.f = function (ch, ersatz) {
      if (F.hat[ch]) return ch;
      if (F.n < F.max) { F.hat[ch] = 1; F.n++; return ch; }
      if (ersatz && !F.hat[ersatz]) { F.hat[ersatz] = 1; F.n++; }
      return ersatz || null;
    };
    return F;
  };

  function idx(P, x, y) { return y * P.W + x; }
  function inM(P, m, x, y) { return x >= 0 && y >= 0 && x < P.W && y < P.H && m[y * P.W + x] === 1; }

  /* Form malen + Umriss außen herum. randCh = null: kein Umriss (nur die Maske holen). */
  h.figur = function (P, randCh, fn) {
    var W = P.W, H = P.H, alt = [], m = [], x, y, i, k = randCh ? P.key(randCh) : 0;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) { alt.push(P.get(x, y)); P.set(x, y, 0); }
    fn();
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) m.push(P.get(x, y) ? 1 : 0);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      i = idx(P, x, y); if (m[i]) continue;
      if (k && (inM(P, m, x - 1, y) || inM(P, m, x + 1, y) || inM(P, m, x, y - 1) || inM(P, m, x, y + 1))) P.set(x, y, k);
      else P.set(x, y, alt[i]);
    }
    return m;
  };
  h.weg = function (P, x0, y0, x1, y1) {
    var x, y, u, v;
    for (y = 0; y < P.H; y++) { v = (y + 0.5) / P.H; if (v < y0 || v > y1) continue; for (x = 0; x < P.W; x++) { u = (x + 0.5) / P.W; if (u >= x0 && u <= x1) P.set(x, y, 0); } }
  };

  /* nur = 'x': nur die Seite (rechts bzw. links), nur = 'y': nur unten bzw. oben, sonst beides */
  function rand(P, m, von, nach, dicke, sx, nur) {
    var x, y, i, t, kv = von ? P.key(von) : 0, kn = P.key(nach), treffer, liste = [];
    dicke = dicke || 1;
    for (y = 0; y < P.H; y++) for (x = 0; x < P.W; x++) {
      if (!m[idx(P, x, y)]) continue;
      if (kv && P.get(x, y) !== kv) continue;
      treffer = false;
      for (t = 1; t <= dicke && !treffer; t++) if ((nur !== 'y' && !inM(P, m, x + sx * t, y)) || (nur !== 'x' && !inM(P, m, x, y + sx * t))) treffer = true;
      if (treffer) liste.push(x, y);
    }
    for (i = 0; i < liste.length; i += 2) P.set(liste[i], liste[i + 1], kn);
  }
  h.schatten = function (P, m, von, nach, dicke, nur) { if (nach && nach !== von) rand(P, m, von, nach, dicke, 1, nur); };
  h.licht = function (P, m, von, nach, dicke, nur) { if (nach && nach !== von) rand(P, m, von, nach, dicke, -1, nur); };

  /* im Rechteck alle Klötzchen der Farbe von in die Farbe nach umfärben */
  h.ersetze = function (P, von, nach, x0, y0, x1, y1) {
    var x, y, u, v, kv = P.key(von), kn = P.key(nach);
    for (y = 0; y < P.H; y++) { v = (y + 0.5) / P.H; if (v < y0 || v > y1) continue; for (x = 0; x < P.W; x++) { u = (x + 0.5) / P.W; if (u >= x0 && u <= x1 && P.get(x, y) === kv) P.set(x, y, kn); } }
  };
  /* Farbbuchstabe an einer Stelle (0..1) – z. B. um zu wissen, welcher Himmelston dort gerade liegt */
  h.farbe = function (P, u, v) { var k = P.get(Math.floor(u * P.W), Math.floor(v * P.H)); return k ? P.KEYS.charAt(k - 1) : null; };

  /* Ellipse mit Schattensichel rechts unten und kleinem Lichtpunkt links oben */
  h.kugel = function (P, cx, cy, rx, ry, ch, sch, li) {
    var x, y, u, v, a, b, ks = sch ? P.key(sch) : 0;
    P.el(cx, cy, rx, ry, ch);
    if (ks && sch !== ch) for (y = 0; y < P.H; y++) for (x = 0; x < P.W; x++) {
      u = ((x + 0.5) / P.W - cx) / rx; v = ((y + 0.5) / P.H - cy) / ry;
      if (u * u + v * v > 1) continue;
      a = u + 0.3; b = v + 0.3;
      if (a * a + b * b > 1.02) P.set(x, y, ks);
    }
    if (li && li !== ch) P.el(cx - rx * 0.4, cy - ry * 0.45, rx * 0.2, ry * 0.2, li);
  };

  /* runder Kreis, dessen Mitte auf eine Klötzchen-Kante gerückt wird – so wird er auch ganz klein gleichmäßig rund (Sonne, Mond) */
  h.rund = function (P, cx, cy, r, ch) {
    var R = r * P.H;
    if (R > 2.12 && R < 2.56) R = R < 2.34 ? 2.1 : 2.56;   /* dazwischen käme ein Quadrat heraus */
    P.ci(Math.round(cx * P.W) / P.W, Math.round(cy * P.H) / P.H, R / P.H, ch);
  };

  /* waagerechte Streifen von oben nach unten, z. B. baender(P, 'VvpP', 0, 0.6) */
  h.baender = function (P, chs, y0, y1) {
    var i, n = chs.length, a;
    for (i = 0; i < n; i++) { a = y0 + (y1 - y0) * i / n; P.rc(0, a, 1, i === n - 1 ? y1 : y0 + (y1 - y0) * (i + 1) / n + 0.001, chs.charAt(i)); }
  };

  h.wolke = function (P, x, y, s, ch) {
    ch = ch || 'w';
    P.el(x + 0.035 * s, y - 0.035 * s, 0.06 * s, 0.05 * s, ch); P.el(x - 0.05 * s, y - 0.02 * s, 0.05 * s, 0.035 * s, ch);
    P.rc(x - 0.1 * s, y - 0.025 * s, x + 0.1 * s, y + 0.03 * s, ch);
  };

  /* n einzelne Klötzchen im Rechteck verstreuen – nur dort, wo gerade die Farbe aufCh liegt (aufCh = null: überall) */
  h.streu = function (P, r, n, x0, y0, x1, y1, ch, aufCh) {
    var i, x, y, ka = aufCh ? P.key(aufCh) : 0, k = P.key(ch);
    for (i = 0; i < n; i++) {
      x = Math.floor((x0 + r() * (x1 - x0)) * P.W); y = Math.floor((y0 + r() * (y1 - y0)) * P.H);
      if (!ka || P.get(x, y) === ka) P.set(x, y, k);
    }
  };

  /* dunkler / heller Nachbarton einer Farbe (für Schatten und Licht) */
  h.dunkel = { c: 'b', g: 'd', d: 'B', n: 'N', t: 'Y', w: 's', p: 'v', r: 'R', y: 'Y', o: 'r', B: 'k', b: 'B', s: 'S', v: 'V', C: 'c', G: 'g', T: 't', P: 'p', a: 'd', Y: 'n', S: 'k', V: 'k', R: 'k', N: 'k' };
  h.hell = { c: 'C', g: 'G', d: 'g', n: 't', t: 'T', p: 'P', r: 'o', y: 'T', o: 'y', B: 'b', b: 'c', s: 'w', v: 'P', a: 'C', N: 'n', R: 'r', Y: 'y', S: 's', V: 'v' };

  /* ---- Vorschlag: schöneres flaches Klötzchen (Ersatz für AgBild.blockFlach bzw. TH.block im Spiel) ----
     Weiter ganz flach (eine Farbe, kein Licht, kein Schatten). Unterschiede zum jetzigen:
       - Die Fuge ist nicht „Farbe + Schwarz“, sondern „Farbe + warmes Dunkelbraun“ (die Tintenfarbe des Spiels):
         alle Fugen haben denselben warmen Unterton, das Bild wirkt wie aus einem Guss statt grau gesprenkelt.
       - Die Fuge ist bei allen Farben gleich kräftig zu sehen (helle Farben bekommen etwas mehr, dunkle etwas weniger Abdunklung).
       - Helle Klötzchen (Weiß, Creme) behalten ihren Rand rundum.
       - Ecken werden erst bei großen Klötzchen (ab 12 px) gerundet, dann aber etwas weicher. */
  function hex2rgb(hx) { var n = parseInt(hx.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  h.blockFlach = function (ctx, s, hex) {
    var a = hex2rgb(hex), L = (0.299 * a[0] + 0.587 * a[1] + 0.114 * a[2]) / 255, lt = L > 0.8;
    var g = s >= 10 ? Math.max(1, Math.round(s * 0.06)) : (s >= 6 ? 1 : 0), o = lt ? Math.max(1, Math.round(s * 0.05)) : 0, w = s - g - o;
    var f = 0.14 + 0.14 * L, r = w >= 12 ? w * 0.18 : 0, ink = [74, 44, 26];
    ctx.fillStyle = 'rgb(' + Math.round(a[0] + (ink[0] - a[0]) * f) + ',' + Math.round(a[1] + (ink[1] - a[1]) * f) + ',' + Math.round(a[2] + (ink[2] - a[2]) * f) + ')';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = hex;
    if (r >= 2) {
      ctx.beginPath(); ctx.moveTo(o + r, o); ctx.arcTo(o + w, o, o + w, o + w, r); ctx.arcTo(o + w, o + w, o, o + w, r);
      ctx.arcTo(o, o + w, o, o, r); ctx.arcTo(o, o, o + w, o, r); ctx.closePath(); ctx.fill();
    } else ctx.fillRect(o, o, w, w);
  };

  /* Nur für die Vorschau: mit „&block=neu“ in der Adresse malt die Vorschau mit dem Vorschlag oben (sonst wie im Spiel). */
  if (typeof location !== 'undefined' && /[?&]block=neu/.test(location.search) && typeof document !== 'undefined') {
    AgBild.zeichnen = function (b, breite) {
      var P = b.P, red = b.red, s = Math.max(2, Math.floor(breite / P.W)), cv = document.createElement('canvas'), c, x, y, k;
      cv.width = P.W * s; cv.height = P.H * s; c = cv.getContext('2d');
      for (y = 0; y < P.H; y++) for (x = 0; x < P.W; x++) {
        k = red.grid[y * P.W + x]; c.save(); c.translate(x * s, y * s);
        if (k) h.blockFlach(c, s, red.pal[k]); else { c.fillStyle = '#e9dcbf'; c.fillRect(0, 0, s, s); }
        c.restore();
      }
      return cv;
    };
  }
})();

/* ───── stufe3/bilder/motive-alt.js ───── */
/* Stufe 3 – die 14 bisherigen Motive, neu gemalt (gleiche Reihenfolge, gleiche ids, gleiche Hintergrund-Themen).
 *
 * Was überall gleich ist, damit die Bilder zusammenpassen:
 *   - Das Hauptmotiv hat einen sauberen dunklen Umriss (Farbe k), die Umgebung nicht – so hebt es sich ab.
 *   - Licht kommt von links oben: Sonne/Mond stehen links, Schatten liegen rechts unten.
 *   - Schatten gibt es erst ab 28 Klötzchen Breite; die ganz kleinen Bilder bleiben klar und einfach.
 *   - Der Farb-Zähler F (helfer.js) sorgt dafür, dass kein Bild mehr Farben malt, als das Spiel in der Größe behält
 *     (8 / 9 / 11 / 12). Die wichtigsten Farben werden zuerst angemeldet, Schmuck kommt nur dazu, wenn Platz ist.
 *   - kl = kleines Bild (bis 24 breit): Augen, Nasen und Fenster werden dort als ganze Klötzchen gesetzt, damit sie nicht zerfallen.
 *
 * Braucht: bildkern.js, palette.js, helfer.js
 */
(function () {
  'use strict';
  var h = AgBild.helfer;
  function M(id, name, bg, mal) { AgBild.motiv({ id: id, name: name, bg: bg, mal: mal }); }

  /* ---------- 1 Hund ---------- */
  M('hund', 'Perro', 'hundewiese', function (P, r) {
    var F = h.budget(P), f = F.f, t = h.d(P), kl = P.W <= 24, sh = F.st >= 1, m;
    var art = P.pk(r, [['t', 'n', 'Y'], ['t', 'n', 'Y'], ['o', 'n', 'r'], ['w', 'n', 's']]), fell = art[0], ohr = art[1];
    var band = fell === 'o' ? 'b' : P.pk(r, ['r', 'b', 'r']);
    F.muss('cg' + fell + ohr + 'wk' + band + 'p');
    var sonne = f('y'), fs = f(art[2], fell), os = f('N', ohr), gl = f('G'), gd = f('d'), hz = f('C');
    P.bg('c'); if (hz) P.rc(0, 0.56, 1, 0.82, hz);
    if (sonne) h.rund(P, 0.13, 0.16, 0.11, 'y');
    if (!kl) { h.wolke(P, 0.86, 0.2, 1, 'w'); h.wolke(P, 0.3, 0.1, 0.6, 'w'); }
    if (gd) { P.el(0.1, 0.82, 0.22, 0.09, gd); P.el(0.93, 0.82, 0.2, 0.07, gd); }
    P.rc(0, 0.8, 1, 1, 'g'); if (gl) { P.rc(0, 0.8, 1, 0.8 + 1.1 / P.H, gl); h.streu(P, r, 10, 0, 0.86, 1, 1, gl, 'g'); }
    h.figur(P, 'k', function () { P.el(0.5, 1.02, 0.22, 0.24, fell); P.el(0.5, 1.07, 0.1, 0.22, 'w'); });
    m = h.figur(P, 'k', function () { P.el(0.215, 0.46, 0.09, 0.26, ohr); P.el(0.785, 0.46, 0.09, 0.26, ohr); });
    if (sh) h.schatten(P, m, ohr, os, t);
    m = h.figur(P, 'k', function () {
      P.ci(0.5, 0.45, 0.33, fell); if (!kl) P.ci(0.64, 0.37, 0.105, ohr);
      P.el(0.5, 0.33, 0.035, 0.2, 'w'); P.el(0.5, 0.6, kl ? 0.18 : 0.16, 0.15, 'w');
    });
    if (sh) h.schatten(P, m, fell, fs, t);
    P.rc(0.34, 0.79, 0.66, 0.84, band); if (sonne) P.ci(0.5, 0.88, 0.035, 'y');
    if (kl) {
      /* Nachtschicht 08.12.: kleines Gesicht Klötzchen für Klötzchen – Augen, Nase, Maul-Linien, Zunge.
         Vorher verschmolzen Nase und Maul zu einem schwarzen Klumpen, dazu lose Flecken (erster Eindruck in Level 1!). */
      var m0 = P.W >> 1, ex = Math.round(0.31 * P.W), ey = Math.round(0.32 * P.H), ny = ey + 2, q;
      for (q = 0; q < 4; q++) { P.put(ex + (q & 1), ey + (q >> 1), 'k'); P.put(P.W - ex - 2 + (q & 1), ey + (q >> 1), 'k'); }
      P.put(m0 - 1, ny, 'k'); P.put(m0, ny, 'k');
      P.put(m0 - 2, ny + 1, 'k'); P.put(m0 + 1, ny + 1, 'k');
      P.put(m0 - 1, ny + 2, 'p'); P.put(m0, ny + 2, 'p'); P.put(m0 - 1, ny + 3, 'p'); P.put(m0, ny + 3, 'p');
    } else { P.ci(0.36, 0.38, 0.055, 'k'); P.ci(0.64, 0.38, 0.055, 'k'); if (P.W >= 40) { P.dot(0.345, 0.355, 'w'); P.dot(0.625, 0.355, 'w'); } }
    if (!kl) { P.el(0.5, 0.53, 0.055, 0.045, 'k'); P.ln(0.5, 0.57, 0.5, 0.62, 'k'); P.ln(0.5, 0.63, 0.43, 0.66, 'k'); P.ln(0.5, 0.63, 0.57, 0.66, 'k'); P.el(0.5, 0.71, 0.04, 0.05, 'p'); }
  });

  /* ---------- 2 Heißluftballon ---------- */
  M('ballon', 'Globo aerostático', 'himmel', function (P, r) {
    var F = h.budget(P), f = F.f, t = h.d(P), kl = P.W <= 24, sh = F.st >= 1, m, lu;
    var c = P.pk(r, [['r', 'y'], ['v', 'p'], ['b', 'w'], ['o', 'y'], ['r', 'w'], ['a', 'w']]), c0 = c[0], c1 = c[1];
    F.muss('c' + c0 + c1 + 'ntkwg');
    var sonne = f('y'), s0 = f(h.dunkel[c0], c0), gd = f('d', 'g'), hz = f('C'), gl = f('G');
    P.bg('c'); if (hz) P.rc(0, 0.6, 1, 1, hz);
    if (sonne) h.rund(P, 0.13, 0.16, 0.11, 'y');
    h.wolke(P, 0.85, 0.24, 1, 'w'); h.wolke(P, 0.14, 0.56, 0.8, 'w');
    P.el(0.82, 1.09, 0.5, 0.2, gd); P.el(0.15, 1.08, 0.45, 0.19, 'g');
    if (gl) { P.el(0.15, 1.08, 0.45, 0.19, gl); P.el(0.17, 1.11, 0.45, 0.19, 'g'); }
    if (F.st >= 2) { P.ci(0.86, 0.5, 0.05, c1); P.rc(0.85, 0.56, 0.875, 0.6, 'n'); }
    m = h.figur(P, 'k', function () {
      P.pg([0.31, 0.46, 0.69, 0.46, 0.56, 0.68, 0.44, 0.68], c0);
      P.pg([0.33, 0.46, 0.67, 0.46, 0.545, 0.68, 0.455, 0.68], c1);
      P.pg([0.4, 0.46, 0.6, 0.46, 0.528, 0.68, 0.472, 0.68], c0);
      P.pg([0.46, 0.46, 0.54, 0.46, 0.511, 0.68, 0.489, 0.68], c1);
      P.el(0.5, 0.32, 0.27, 0.3, c0); P.el(0.5, 0.32, 0.19, 0.3, c1); P.el(0.5, 0.32, 0.115, 0.3, c0); P.el(0.5, 0.32, 0.045, 0.3, c1);
      if (!kl) P.rc(0.44, 0.63, 0.56, 0.68, c0);
    });
    if (sh) h.schatten(P, m, c0, s0, t);
    lu = h.farbe(P, 0.3, 0.75) || 'c';
    h.figur(P, 'k', function () { P.rc(0.42, 0.8, 0.58, 0.93, 'n'); P.rc(0.42, 0.8, 0.58, 0.865, 't'); });
    P.rc(0.42 + 1.01 / P.W, 0.7, 0.58 - 1.01 / P.W, 0.795, lu);
    P.rc(0.42, 0.7, 0.42 + 1 / P.W, 0.8, 'k'); P.rc(0.58 - 1 / P.W, 0.7, 0.58, 0.8, 'k');
    if (!kl) { P.ln(0.7, 0.12, 0.73, 0.14, 'k'); P.ln(0.73, 0.14, 0.76, 0.12, 'k'); P.ln(0.08, 0.36, 0.1, 0.38, 'k'); P.ln(0.1, 0.38, 0.12, 0.36, 'k'); }
  });

  /* ---------- 3 Leuchtturm ---------- */
  M('leuchtturm', 'Faro', 'kueste_abend', function (P, r) {
    var F = h.budget(P), f = F.f, kl = P.W <= 24, sh = F.st >= 1, m, i, y0, lu;
    var abend = r() < 0.4, sky = abend ? 'V' : 'B';
    function hw(y) { return 0.055 + (y - 0.3) * 0.08; }
    F.muss(sky + 'ywrkbs');
    var welle = f('c', 'w'), fs = f('S', 's'), hz = f(abend ? 'p' : 'V'), rs = f('R', 'r'), hz2 = abend ? f('v') : null, gl = f('T', 'y');
    P.bg(sky);
    if (hz2) P.rc(0, 0.44, 1, 0.64, hz2);
    if (hz) P.rc(0, 0.64, 1, 0.82, hz);
    P.stars(r, 5 + F.st * 3, 0.09); if (!kl) h.streu(P, r, 6, 0, 0.3, 1, 0.45, 'w', sky);
    P.pg([0.455, 0.215, 0, 0.1, 0, 0.31], 'y'); P.pg([0.545, 0.215, 1, 0.1, 1, 0.31], 'y');
    if (gl !== 'y') { P.pg([0.455, 0.215, 0, 0.17, 0, 0.24], gl); P.pg([0.545, 0.215, 1, 0.17, 1, 0.24], gl); }
    lu = h.farbe(P, 0.2, 0.5);
    h.rund(P, 0.2, 0.5, kl ? 0.1 : 0.075, 'w'); if (P.W >= 52) P.ci(0.23, 0.475, 0.06, lu);
    P.rc(0, 0.82, 1, 1, 'b');
    P.ln(0.05, 0.9, 0.2, 0.9, welle); P.ln(0.72, 0.93, 0.9, 0.93, welle); P.ln(0.3, 0.97, 0.45, 0.97, welle); P.ln(0.8, 0.86, 0.95, 0.86, welle);
    m = h.figur(P, null, function () { P.el(0.5, 0.87, 0.3, 0.09, 's'); P.el(0.36, 0.85, 0.13, 0.08, 's'); });
    if (sh) h.schatten(P, m, 's', fs, 1);
    m = h.figur(P, 'k', function () {
      P.pg([0.5 - hw(0.3), 0.3, 0.5 + hw(0.3), 0.3, 0.5 + hw(0.8), 0.8, 0.5 - hw(0.8), 0.8], 'w');
      for (i = 0; i < 3; i++) { y0 = 0.31 + i * 0.2; h.ersetze(P, 'w', 'r', 0, y0, 1, y0 + 0.1); }
      P.rc(0.4, 0.265, 0.6, 0.305, 'k'); P.rc(0.44, 0.17, 0.56, 0.265, 'k'); P.rc(0.465, 0.17, 0.535, 0.265, 'y');
      P.pg([0.415, 0.172, 0.585, 0.172, 0.5, 0.06], 'r');
    });
    if (sh) { h.schatten(P, m, 'w', 's', 1, 'x'); h.schatten(P, m, 'r', rs, 1, 'x'); }
    P.rc(0.47, 0.69, 0.53, 0.8, 'k'); if (!kl) P.rc(0.48, 0.43, 0.52, 0.49, 'k');
  });

  /* ---------- 4 Burger ---------- */
  M('burger', 'Hamburguesa', 'sesam', function (P, r) {
    var F = h.budget(P), f = F.f, kl = P.W <= 24, sh = F.st >= 1, m, i, bg = P.pk(r, ['v', 'c', 'p']);
    F.muss(bg + 'onyrgwk');
    var tisch = f('t'), ps = f('N', 'n'), bl = f('T');
    P.bg(bg); if (tisch) P.rc(0, 0.86, 1, 1, tisch);
    P.el(0.5, 0.9, 0.45, 0.055, 'w');
    m = h.figur(P, 'k', function () {
      P.el(0.5, 0.44, 0.36, 0.31, 'o'); h.weg(P, 0, 0.4, 1, 1);
      P.rc(0.11, 0.4, 0.89, 0.467, 'g');
      if (!kl) for (i = 0; i < 9; i++) P.ci(0.13 + i * 0.0925, 0.45, 0.036, 'g');
      P.rc(0.16, 0.467, 0.84, 0.533, 'r');
      P.rc(0.12, 0.533, 0.88, 0.6, 'y');
      P.rc(0.14, 0.6, 0.86, 0.733, 'n');
      P.pg([0.2, 0.6, 0.34, 0.6, 0.27, 0.69], 'y'); P.pg([0.6, 0.6, 0.78, 0.6, 0.69, 0.7], 'y');
      P.rc(0.16, 0.733, 0.84, 0.8, 'o'); P.el(0.5, 0.8, 0.34, 0.07, 'o');
    });
    if (sh) {
      h.schatten(P, m, 'n', ps, 1); h.schatten(P, m, 'o', 'n', 1, 'x');
      h.ersetze(P, 'o', 'n', 0.2, 0.8 + 0.5 / P.H, 0.8, 0.9); h.ersetze(P, 'n', ps, 0, 0.733 - 1.3 / P.H, 1, 0.733);
      if (bl) { h.licht(P, m, 'o', bl, 1, 'x'); h.ersetze(P, bl, 'o', 0.5, 0, 1, 1); }
    }
    P.dot(0.36, 0.2, 'w'); P.dot(0.52, 0.17, 'w'); P.dot(0.66, 0.24, 'w'); P.dot(0.28, 0.31, 'w'); P.dot(0.46, 0.3, 'w'); P.dot(0.6, 0.33, 'w'); P.dot(0.76, 0.35, 'w');
    if (!kl) h.streu(P, r, 6, 0.22, 0.16, 0.74, 0.38, 'w', 'o');
  });

  /* ---------- 5 Katze ---------- */
  M('katze', 'Gato', 'kuscheldecke', function (P, r) {
    var F = h.budget(P), f = F.f, t = h.d(P), kl = P.W <= 24, sh = F.st >= 1, m, i;
    var art = P.pk(r, [['o', 'n'], ['s', 'S'], ['n', 'N'], ['o', 'n']]), fe = art[0], fs = art[1], e = P.pk(r, ['g', 'y', 'c']);
    var bg = P.pk(r, ['c', 'v', 'B']), decke = P.pk(r, bg === 'c' ? ['r', 'v'] : (bg === 'v' ? ['b', 'r'] : ['r', 'p']));
    F.muss(bg + fe + fs + e + 'pwk' + decke);
    var garn = f('y'), ds = f(h.dunkel[decke], decke);
    P.bg(bg);
    h.figur(P, 'k', function () { P.el(0.5, 1.08, 0.3, 0.3, fe); P.el(0.5, 1.02, 0.1, 0.16, 'w'); });
    m = h.figur(P, 'k', function () {
      P.pg([0.24, 0.42, 0.27, 0.1, 0.45, 0.28], fe); P.pg([0.76, 0.42, 0.73, 0.1, 0.55, 0.28], fe);
      P.pg([0.29, 0.34, 0.3, 0.18, 0.39, 0.28], 'p'); P.pg([0.71, 0.34, 0.7, 0.18, 0.61, 0.28], 'p');
    });
    m = h.figur(P, 'k', function () {
      P.el(0.5, 0.52, 0.29, 0.3, fe);
      h.ersetze(P, fe, fs, 0.47, 0.2, 0.53, 0.34); h.ersetze(P, fe, fs, 0.36, 0.24, 0.42, 0.32); h.ersetze(P, fe, fs, 0.58, 0.24, 0.64, 0.32);
      h.ersetze(P, fe, fs, 0.2, 0.49, 0.3, 0.535); h.ersetze(P, fe, fs, 0.7, 0.49, 0.8, 0.535);
      if (!kl) { h.ersetze(P, fe, fs, 0.2, 0.6, 0.28, 0.635); h.ersetze(P, fe, fs, 0.72, 0.6, 0.8, 0.635); }
      P.el(0.5, 0.66, 0.13, 0.09, 'w');
    });
    if (sh) h.schatten(P, m, fe, fs, t);
    if (kl) { P.rc(0.31, 0.42, 0.4, 0.54, e); P.rc(0.6, 0.42, 0.69, 0.54, e); P.rc(0.36, 0.42, 0.4, 0.54, 'k'); P.rc(0.6, 0.42, 0.64, 0.54, 'k'); P.rc(0.46, 0.56, 0.54, 0.61, 'p'); P.rc(0.47, 0.62, 0.53, 0.66, 'k'); P.dot(0.31, 0.27, 'p'); P.dot(0.69, 0.27, 'p'); }
    else {
      P.el(0.37, 0.48, 0.055, 0.07, e); P.el(0.63, 0.48, 0.055, 0.07, e); P.rc(0.36, 0.42, 0.385, 0.54, 'k'); P.rc(0.615, 0.42, 0.64, 0.54, 'k');
      P.el(0.5, 0.6, 0.032, 0.028, 'p'); P.ln(0.5, 0.63, 0.5, 0.67, 'k'); P.ln(0.5, 0.67, 0.45, 0.7, 'k'); P.ln(0.5, 0.67, 0.55, 0.7, 'k');
    }
    if (kl) { P.ln(0.1, 0.62, 0.19, 0.62, 'w'); P.ln(0.81, 0.62, 0.9, 0.62, 'w'); }
    else { P.ln(0.36, 0.64, 0.17, 0.61, 'w'); P.ln(0.36, 0.68, 0.18, 0.71, 'w'); P.ln(0.64, 0.64, 0.83, 0.61, 'w'); P.ln(0.64, 0.68, 0.82, 0.71, 'w'); }
    P.rc(0, 0.87, 1, 1, decke); if (ds !== decke) P.rc(0, 0.87, 1, 0.87 + 1.1 / P.H, ds);
    for (i = 0; i < 5; i++) { P.dot(0.07 + i * 0.2, 0.955, 'w'); if (!kl) P.dot(0.17 + i * 0.2, 0.915, 'w'); }
    if (garn) { h.rund(P, 0.88, 0.8, 0.09, garn); if (!kl) { P.ln(0.84, 0.77, 0.92, 0.83, 'w'); P.ln(0.84, 0.82, 0.9, 0.75, 'w'); } }
  });

  /* ---------- 6 Segelboot ---------- */
  M('segelboot', 'Velero', 'meer', function (P, r) {
    var F = h.budget(P), f = F.f, kl = P.W <= 24, sh = F.st >= 1, m;
    var abend = r() < 0.6, hu = P.pk(r, ['n', 'r', 'B']), s2 = P.pk(r, abend ? ['r', 'c', 'v'] : ['r', 'y', 'o']);
    var welle, top, hs, wk, hz, ss;
    if (abend) {
      F.muss('opybw' + s2 + 'k' + hu);
      welle = f('c', 'w'); ss = f('s', 'w'); hs = f(h.dunkel[hu], hu); top = f('V'); wk = f('P', 'w');
      P.bg('o'); P.rc(0, 0, 1, 0.22, 'p'); if (top) P.rc(0, 0, 1, 0.09, top);
      P.ci(0.5, 0.56, 0.2, 'y');
      h.wolke(P, 0.17, 0.2, 0.9, wk); h.wolke(P, 0.85, 0.32, 0.8, wk);
    } else {
      F.muss('cybw' + s2 + 'k' + hu);
      hz = f('C'); welle = hz || 'w'; ss = f('s', 'w'); hs = f(h.dunkel[hu], hu);
      P.bg('c'); if (hz) P.rc(0, 0.44, 1, 0.64, hz);
      h.rund(P, 0.13, 0.16, 0.11, 'y');
      h.wolke(P, 0.84, 0.2, 1, 'w'); h.wolke(P, 0.2, 0.42, 0.7, 'w');
    }
    P.rc(0, 0.64, 1, 1, 'b');
    if (abend) { P.ln(0.4, 0.7, 0.6, 0.7, 'y'); P.ln(0.44, 0.9, 0.56, 0.9, 'y'); if (!kl) P.ln(0.42, 0.84, 0.58, 0.84, 'y'); }
    P.ln(0.05, 0.84, 0.2, 0.84, welle); P.ln(0.7, 0.9, 0.9, 0.9, welle); P.ln(0.22, 0.96, 0.4, 0.96, welle); P.ln(0.8, 0.74, 0.94, 0.74, welle); P.ln(0.06, 0.72, 0.18, 0.72, welle);
    P.rc(0.45, 0.1, 0.5, 0.62, 'k');
    m = h.figur(P, 'k', function () { P.pg([0.5, 0.14, 0.5, 0.56, 0.78, 0.56], 'w'); P.pg([0.45, 0.24, 0.45, 0.56, 0.24, 0.56], s2); });
    if (sh) h.schatten(P, m, 'w', ss, 1, 'y');
    if (!kl) P.pg([0.45, 0.1, 0.45, 0.17, 0.36, 0.135], s2);
    m = h.figur(P, 'k', function () { P.pg([0.2, 0.615, 0.82, 0.615, 0.72, 0.79, 0.3, 0.79], hu); P.rc(0.2, 0.615, 0.82, 0.615 + 1 / P.H, 'w'); h.weg(P, 0, 0.79, 1, 1); });
    if (sh) h.schatten(P, m, hu, hs, 1, 'y');
  });

  /* ---------- 7 Haus ---------- */
  M('haus', 'Casa', 'gaensebluemchen', function (P, r) {
    var F = h.budget(P), f = F.f, kl = P.W <= 24, sh = F.st >= 1, m, i;
    var wand = P.pk(r, ['t', 'w', 'y']), dach = P.pk(r, ['r', 'n', 'B']);
    F.muss('cg' + wand + dach + 'nbdk');
    var sonne = f('y'), ws = f('w'), gl = f('G'), ds = f(h.dunkel[dach], dach), weg = f('T'), apf = f('r');
    var blu = [0.08, 0.9, 0.2, 0.95, 0.6, 0.96, 0.7, 0.9, 0.95, 0.94, 0.3, 0.9];
    P.bg('c'); if (sonne) h.rund(P, 0.13, 0.16, 0.11, 'y'); if (ws) h.wolke(P, 0.66, 0.16, 1, 'w');
    if (gl) P.el(0.5, 1.0, 0.8, 0.2, gl);
    P.el(0.5, 1.02, 0.8, 0.2, 'g');
    if (weg) P.pg([0.34, 1, 0.52, 1, 0.47, 0.86, 0.385, 0.86], weg);
    h.figur(P, 'k', function () { P.rc(0.52, 0.24, 0.6, 0.45, 'n'); });
    m = h.figur(P, 'k', function () { P.rc(0.22, 0.5, 0.63, 0.86, wand); P.pg([0.135, 0.52, 0.715, 0.52, 0.425, 0.2], dach); });
    if (sh) h.schatten(P, m, dach, ds, 1, 'x');
    P.rc(0.385, 0.66, 0.465, 0.86, 'n'); if (!kl && sonne) P.dot(0.45, 0.77, 'y');
    P.rc(0.26, 0.56, 0.35, 0.69, 'b'); P.rc(0.5, 0.56, 0.59, 0.69, 'b'); P.ci(0.425, 0.38, 0.045, 'b');
    if (!kl && ws) { P.ln(0.26, 0.625, 0.35, 0.625, 'w'); P.ln(0.5, 0.625, 0.59, 0.625, 'w'); P.ln(0.305, 0.56, 0.305, 0.69, 'w'); P.ln(0.545, 0.56, 0.545, 0.69, 'w'); }
    P.rc(0.84, 0.6, 0.9, 0.88, 'n');
    m = h.figur(P, 'k', function () { P.ci(0.87, 0.45, 0.17, 'd'); P.ci(0.83, 0.4, 0.085, 'g'); });
    if (apf) { P.ci(0.9, 0.42, kl ? 0.01 : 0.024, apf); P.ci(0.8, 0.52, kl ? 0.01 : 0.024, apf); P.ci(0.93, 0.54, kl ? 0.01 : 0.024, apf); if (kl) { P.dot(0.9, 0.42, apf); P.dot(0.8, 0.52, apf); P.dot(0.93, 0.54, apf); } }
    for (i = 0; i < (kl ? 4 : 6); i++) {
      if (ws) { P.dot(blu[i * 2], blu[i * 2 + 1], 'w'); if (!kl) { P.dot(blu[i * 2] + 1 / P.W, blu[i * 2 + 1], sonne || 'w'); } }
      else if (sonne) P.dot(blu[i * 2], blu[i * 2 + 1], 'y');
    }
  });

  /* ---------- 8 Pilz ---------- */
  M('pilz', 'Hongo', 'waldboden', function (P, r) {
    var F = h.budget(P), f = F.f, t = h.d(P), kl = P.W <= 24, sh = F.st >= 1, m;
    var sky = P.pk(r, ['c', 'B', 'v']), hut = P.pk(r, ['r', 'o', 'p']), nacht = sky === 'B';
    F.muss(sky + hut + 'wtgdk');
    var gelb = f('y'), hs = f(h.dunkel[hut], hut), stamm = f('n'), gl = f('G'), ss = f('T', 'w');
    function klein(cx, cy, hoch) {
      h.figur(P, 'k', function () { P.rc(cx - 0.04, cy, cx + 0.04, cy + hoch, 'w'); });
      var mm = h.figur(P, 'k', function () { P.el(cx, cy, 0.1, 0.1, hut); h.weg(P, 0, cy, 1, 1); });
      if (sh) h.schatten(P, mm, hut, hs, 1, 'x');
    }
    P.bg(sky);
    if (nacht) { if (gelb) P.stars(r, 6 + F.st * 3, 0.42); else h.streu(P, r, 8, 0, 0, 1, 0.42, 'w', sky); h.rund(P, 0.13, 0.16, 0.11, gelb || 'w'); }
    else { if (gelb) h.rund(P, 0.13, 0.16, 0.11, 'y'); h.wolke(P, 0.86, 0.14, 0.9, 'w'); }
    if (stamm) { P.rc(0.03, 0.3, 0.08, 0.86, stamm); P.rc(0.93, 0.2, 0.98, 0.86, stamm); P.el(0.05, 0.3, 0.12, 0.14, 'd'); P.el(0.96, 0.22, 0.12, 0.14, 'd'); }
    P.el(0.25, 0.86, 0.3, 0.07, 'd'); P.el(0.8, 0.86, 0.28, 0.06, 'd');
    P.rc(0, 0.84, 1, 1, 'g');
    if (gl) { P.rc(0, 0.84, 1, 0.84 + 1.1 / P.H, gl); h.streu(P, r, 8, 0, 0.9, 1, 1, gl, 'g'); }
    h.streu(P, r, kl ? 3 : 8, 0, 0.9, 1, 1, 'd', 'g');
    klein(0.15, 0.72, 0.15); klein(0.85, 0.78, 0.1);
    m = h.figur(P, 'k', function () { P.el(0.5, 0.72, 0.1, 0.22, 'w'); P.el(0.5, 0.87, 0.13, 0.08, 'w'); });
    if (sh) h.schatten(P, m, 'w', ss, 1, 'x');
    m = h.figur(P, 'k', function () { P.el(0.5, 0.48, 0.38, 0.36, hut); h.weg(P, 0, 0.47, 1, 1); P.rc(0.16, 0.47, 0.84, 0.535, 't'); });
    if (sh) h.schatten(P, m, hut, hs, t, 'x');
    P.ci(0.5, 0.25, 0.06, 'w'); P.ci(0.3, 0.36, 0.05, 'w'); P.ci(0.7, 0.36, 0.05, 'w');
    if (!kl) { P.ci(0.4, 0.42, 0.03, 'w'); P.ci(0.62, 0.24, 0.03, 'w'); P.ci(0.2, 0.43, 0.025, 'w'); P.ci(0.8, 0.43, 0.025, 'w'); P.ci(0.38, 0.2, 0.025, 'w'); }
  });

  /* ---------- 9 Rakete ---------- */
  M('rakete', 'Cohete', 'weltall', function (P, r) {
    var F = h.budget(P), f = F.f, kl = P.W <= 24, sh = F.st >= 1, m, fin = P.pk(r, ['r', 'o', 'p']);
    F.muss('Bw' + fin + 'scyk');
    var fl = f('o', 'y'), pl = f('v', 'c'), kr = f('S', 'k'), ring = f('p', 'w'), fs = f(h.dunkel[fin], fin), neb = f('V');
    P.bg('B');
    if (neb) { P.el(0.25, 0.3, 0.3, 0.1, neb); P.el(0.7, 0.62, 0.25, 0.08, neb); }
    P.stars(r, 10 + F.st * 5, 0.85); P.dot(0.3, 0.12, 'y'); P.dot(0.72, 0.3, 'y'); P.dot(0.9, 0.08, 'y'); P.dot(0.08, 0.5, 'y');
    h.kugel(P, 0.15, 0.2, 0.09, 0.12, pl, sh ? h.dunkel[pl] && F.hat[h.dunkel[pl]] ? h.dunkel[pl] : null : null, null);
    P.el(0.15, 0.2, 0.15, 0.022, ring);
    P.ci(0.88, 0.62, 0.04, fl);
    m = h.figur(P, null, function () { P.el(0.5, 1.12, 0.8, 0.22, 's'); });
    P.el(0.2, 0.96, 0.07, 0.02, kr); P.el(0.76, 0.97, 0.09, 0.02, kr); if (!kl) P.el(0.5, 0.95, 0.04, 0.012, kr);
    if (kl) { P.rc(0.45, 0.74, 0.55, 0.8, 'y'); P.rc(0.45, 0.8, 0.55, 0.87, fl); }
    else { P.pg([0.43, 0.74, 0.57, 0.74, 0.5, 0.93], fl); P.pg([0.465, 0.74, 0.535, 0.74, 0.5, 0.85], 'y'); }
    m = h.figur(P, 'k', function () {
      P.pg([0.4, 0.54, 0.27, 0.78, 0.4, 0.72], fin); P.pg([0.6, 0.54, 0.73, 0.78, 0.6, 0.72], fin);
      P.el(0.5, 0.44, 0.105, 0.3, 'w'); h.ersetze(P, 'w', fin, 0.3, 0, 0.7, 0.29);
      P.rc(0.4, 0.6, 0.6, 0.65, fin);
    });
    if (sh) { h.schatten(P, m, 'w', 's', 1, 'x'); h.schatten(P, m, fin, fs, 1, 'x'); }
    if (kl) P.rc(0.45, 0.34, 0.55, 0.46, 'c');
    else { P.ci(0.5, 0.42, 0.075, 's'); P.ci(0.5, 0.42, 0.048, 'c'); P.dot(0.485, 0.395, 'w'); }
  });

  /* ---------- 10 Fisch ---------- */
  M('fisch', 'Pez', 'unterwasser', function (P, r) {
    var F = h.budget(P), f = F.f, t = h.d(P), kl = P.W <= 24, sh = F.st >= 1, m, i;
    var kb = P.pk(r, ['o', 'y', 'r', 'p']), fl = kb === 'y' ? 'o' : 'y';
    F.muss('bctg' + kb + fl + 'wk');
    var pd = f('d', 'g'), tief = f('B'), ks = f(h.dunkel[kb], kb), kf = f('a'), mu = f('p', 'w');
    P.bg('b'); P.rc(0, 0, 1, 0.14, 'c');
    if (!kl) { P.ln(0.1, 0.16, 0.22, 0.16, 'c'); P.ln(0.5, 0.17, 0.66, 0.17, 'c'); P.ln(0.8, 0.16, 0.9, 0.16, 'c'); }
    if (tief) P.rc(0, 0.78, 1, 1, tief);
    if (kf) { P.pg([0.86, 0.2, 0.93, 0.15, 0.93, 0.25], kf); P.el(0.8, 0.2, 0.07, 0.04, kf); P.dot(0.76, 0.19, 'k'); }
    P.el(0.5, 1.04, 0.8, 0.16, 't');
    for (i = 0; i < 6; i++) { P.ci(0.09 + (i % 2) * 0.035, 0.92 - i * 0.07, 0.035, 'g'); P.ci(0.91 - (i % 2) * 0.035, 0.93 - i * 0.06, 0.032, pd); }
    if (!kl) for (i = 0; i < 4; i++) P.ci(0.2 + (i % 2) * 0.03, 0.93 - i * 0.055, 0.026, pd);
    P.el(0.63, 0.94, 0.05, 0.032, mu); if (!kl) P.el(0.32, 0.96, 0.04, 0.025, 'w');
    m = h.figur(P, 'k', function () {
      P.pg([0.7, 0.5, 0.9, 0.3, 0.85, 0.5, 0.9, 0.7], fl);
      P.pg([0.38, 0.34, 0.6, 0.34, 0.56, 0.2], fl); P.pg([0.44, 0.66, 0.58, 0.66, 0.56, 0.79], fl);
      P.el(0.48, 0.5, 0.27, 0.2, kb); P.el(0.44, 0.5, 0.03, 0.19, 'w'); P.el(0.6, 0.5, 0.027, 0.15, 'w');
    });
    if (sh) h.schatten(P, m, kb, ks, t, 'y');
    if (kl) { P.rc(0.3, 0.4, 0.35, 0.47, 'k'); P.rc(0.2, 0.54, 0.3, 0.6, 'k'); }
    else { P.ci(0.31, 0.45, 0.05, 'w'); P.ci(0.3, 0.455, 0.026, 'k'); P.ln(0.22, 0.56, 0.29, 0.58, 'k'); P.pg([0.47, 0.5, 0.56, 0.45, 0.56, 0.56], fl); }
    P.ci(0.14, 0.3, 0.027, 'w'); P.dot(0.18, 0.2, 'w'); P.dot(0.12, 0.42, 'w'); if (!kl) { P.ci(0.72, 0.3, 0.02, 'w'); P.dot(0.69, 0.22, 'w'); }
  });

  /* ---------- 11 Kaktus ---------- */
  M('kaktus', 'Cactus', 'wueste', function (P, r) {
    var F = h.budget(P), f = F.f, kl = P.W <= 24, sh = F.st >= 1, m, sky = P.pk(r, ['c', 'o', 'p']), bl = sky === 'p' ? 'r' : 'p';
    F.muss(sky + 'yvtgdk' + bl);
    var sl = f('T'), bs = f('V', 'v'), gl = f('G'), st = f('n');
    P.bg(sky); h.rund(P, 0.3, 0.14, 0.11, 'y');   /* Nachtschicht 08.12.: ganz im Bild (oben angeschnitten sah sie im kleinen Bild wie ein „T“ aus) */
    P.pg([0, 0.76, 0.16, 0.5, 0.34, 0.68, 0.5, 0.48, 0.76, 0.76], 'v'); P.pg([0.58, 0.76, 0.86, 0.54, 1, 0.68, 1, 0.76], bs);
    if (bs !== 'v') { P.pg([0.16, 0.5, 0.34, 0.68, 0.3, 0.76, 0.22, 0.76], bs); P.pg([0.5, 0.48, 0.76, 0.76, 0.56, 0.76], bs); }
    P.rc(0, 0.76, 1, 1, 't');
    if (sl) { P.el(0.22, 0.79, 0.3, 0.03, sl); P.el(0.8, 0.93, 0.3, 0.035, sl); }
    m = h.figur(P, 'k', function () {
      P.rc(0.4, 0.26, 0.6, 0.88, 'g'); P.ci(0.5, 0.27, 0.075, 'g'); if (!kl) P.el(0.5, 0.26, 0.1, 0.07, 'g');
      P.rc(0.15, 0.34, 0.25, 0.6, 'g'); P.ci(0.2, 0.34, 0.066, 'g'); P.rc(0.15, 0.54, 0.41, 0.6, 'g');
      P.rc(0.75, 0.4, 0.85, 0.67, 'g'); P.ci(0.8, 0.4, 0.066, 'g'); P.rc(0.59, 0.6, 0.85, 0.67, 'g');
    });
    h.schatten(P, m, 'g', 'd', 1, 'x');
    if (!kl) { P.ln(0.465, 0.3, 0.465, 0.86, 'd'); P.ln(0.2, 0.36, 0.2, 0.55, 'd'); P.ln(0.8, 0.42, 0.8, 0.62, 'd'); }
    if (sh && gl) h.licht(P, m, 'g', gl, 1, 'x');
    P.ci(0.5, 0.17, 0.045, bl); P.ci(0.2, 0.235, 0.04, bl); P.ci(0.8, 0.3, 0.04, bl);
    if (st) { P.el(0.12, 0.93, 0.05, 0.03, st); P.el(0.9, 0.84, 0.04, 0.025, st); }
  });

  /* ---------- 12 Eis ---------- */
  M('eis', 'Helado', 'eisdiele', function (P, r) {
    /* Nachtschicht 08.12.: neu aufgebaut. Vorher stand ein schmales Eis allein auf der breiten Fläche, drumherum lose weiße Klötzchen.
       Jetzt: rot-weiße Markise oben, ein breiter Eisbecher mit drei Kugeln, Soße, Kirsche und Waffel auf der Theke.
       Füllt das Querformat und bleibt bei den gleichen 8 Pflichtfarben. */
    var F = h.budget(P), f = F.f, t = h.d(P), kl = P.W <= 24, sh = F.st >= 1, m, i, n;
    var a = P.pk(r, ['p', 'v', 'g']), b = P.pk(r, ['w', 'n', 'y']), bg = P.pk(r, ['c', 'y', 'c']);
    if (kl) bg = 'c';   /* klein: immer Himmelblau – auf Gelb verschwamm die Vanille-Kugel */
    if (b === bg) b = 'w';
    var c3 = b === 'n' ? 't' : 'n', so = 'r';   /* Himbeersoße: hebt sich von allen Kugeln ab (braune Soße verschwamm mit der Schoko-Kugel) */
    F.muss(bg + 'tn' + a + b + 'rkw');
    var ws = f('Y', 'n'), as = f(h.dunkel[a], a), wd = f(h.hell[bg]), bs = f(h.dunkel[b], b), cs = f(h.dunkel[c3], c3), gl = f('s');
    var sw = 1 / (kl ? 10 : Math.round(P.W / 2.5)), gz = P.W >= 52 ? 0.032 : (P.W >= 36 ? 0.024 : 0.012);
    P.bg(bg);
    if (wd) for (i = 0; i < 5; i++) P.rc(i * 0.2 + 0.05, 0.15, i * 0.2 + 0.15, 1, wd);
    /* Markise: rot-weiße Streifen, unten kleine Bögen */
    for (i = 0; i * sw < 1; i++) { n = i % 2 ? 'w' : 'r'; P.rc(i * sw, 0, (i + 1) * sw + 0.001, 0.12, n); P.el((i + 0.5) * sw, 0.12, sw * 0.5, 0.06, n); }
    /* Theke */
    P.rc(0, 0.89, 1, 1, 'n'); P.rc(0, 0.89, 1, 0.89 + 1 / P.H, 't');
    /* Kugeln: links, rechts, dann die mittlere obendrauf */
    /* alle drei in EINER Figur: ein gemeinsamer Umriss, die Kugeln trennen sich nur durch die Farbe (sonst frisst der Umriss im kleinen Bild alles auf) */
    m = h.figur(P, 'k', function () { P.ci(0.31, 0.5, 0.165, a); P.ci(0.69, 0.5, 0.165, c3); P.ci(0.5, 0.42, 0.17, b); });
    if (sh) { h.schatten(P, m, a, as, t); h.schatten(P, m, c3, cs, t); h.schatten(P, m, b, bs, t); }
    /* Soße über die mittlere Kugel, mit zwei Tropfnasen */
    P.el(0.5, 0.33, 0.085, 0.055, so); P.rc(0.44, 0.33, 0.47, kl ? 0.43 : 0.45, so); P.rc(0.545, 0.33, 0.575, 0.4, so);
    /* Glas: Schale, Stiel, Fuß */
    m = h.figur(P, 'k', function () {
      P.el(0.5, 0.6, 0.29, 0.2, 'w'); h.weg(P, 0, 0, 1, 0.6);
      P.rc(0.47, 0.76, 0.53, 0.86, 'w'); P.el(0.5, 0.87, 0.15, 0.035, 'w');
    });
    if (sh && gl) h.schatten(P, m, 'w', gl, t);
    if (!kl) { P.rc(0.27, 0.64, 0.73, 0.64 + 1 / P.H, a); P.rc(0.3, 0.7, 0.7, 0.7 + 1 / P.H, c3); }
    P.dot(0.3, 0.64, 'w');
    /* Waffel schräg rechts, Kirsche oben */
    /* klein ohne Waffel und ohne Streusel – dort waren das nur lose Krümel neben den Kugeln */
    if (!kl) m = h.figur(P, 'k', function () { P.ln(0.7, 0.42, 0.78, 0.24, 't'); P.ln(0.71, 0.42, 0.79, 0.24, 't'); });
    m = h.figur(P, 'k', function () { P.ci(0.5, 0.23, 0.05, 'r'); });
    P.dot(0.53, 0.14, 'k');
    /* Glanzpunkte und Streusel */
    P.dot(0.26, 0.47, 'w'); if (b !== 'w') P.dot(0.45, 0.36, 'w'); P.dot(0.64, 0.47, 'w');
    if (!kl) { P.dot(0.36, 0.56, 'r'); P.dot(0.74, 0.55, 'r'); }
    if (!kl) { P.ci(0.26, 0.47, gz, 'w'); P.dot(0.55, 0.47, 'r'); P.dot(0.33, 0.58, 'w'); P.dot(0.62, 0.5, a); P.dot(0.48, 0.23, 'w'); }
  });

  /* ---------- 13 Marienkäfer ---------- */
  M('marienkaefer', 'Mariquita', 'blaetter', function (P, r) {
    var F = h.budget(P), f = F.f, t = h.d(P), kl = P.W <= 24, sh = F.st >= 1, m, i, kf = P.pk(r, ['r', 'r', 'o']);
    var cx = (Math.floor(P.W / 2) + 0.5) / P.W, sp = [0.12, 0.45, 0.17, 0.62, 0.09, 0.78];
    F.muss('dg' + kf + 'kwc');
    var ad = f('G', 'd'), ks = f(h.dunkel[kf], kf), bl = f('y'), tr = 'w';
    P.bg('d');
    P.el(0.5, 0.52, 0.48, 0.47, 'g'); P.pg([0.5, 0.0, 0.62, 0.12, 0.38, 0.12], 'g');
    P.ln(cx, 0.06, cx, 0.98, ad);
    for (i = 0; i < 4; i++) { P.ln(cx, 0.3 + i * 0.2, cx - 0.36, 0.14 + i * 0.2, ad); P.ln(cx, 0.3 + i * 0.2, cx + 0.36, 0.14 + i * 0.2, ad); }
    P.el(0.15, 0.133, 0.04, 0.055, 'c'); P.el(0.85, 0.867, 0.04, 0.055, 'c'); if (!kl) { P.el(0.9, 0.2, 0.03, 0.04, 'c'); P.dot(0.135, 0.11, tr); P.dot(0.835, 0.845, tr); }
    if (bl) { h.rund(P, 0.1, 0.88, 0.07, bl); P.dot(0.085, 0.865, 'w'); }
    P.ln(cx - 0.24, 0.45, cx - 0.32, 0.4, 'k'); P.ln(cx - 0.3, 0.62, cx - 0.37, 0.62, 'k'); P.ln(cx - 0.25, 0.78, cx - 0.32, 0.84, 'k');
    P.ln(cx + 0.24, 0.45, cx + 0.32, 0.4, 'k'); P.ln(cx + 0.3, 0.62, cx + 0.37, 0.62, 'k'); P.ln(cx + 0.25, 0.78, cx + 0.32, 0.84, 'k');
    P.ln(cx - 0.05, 0.2, cx - 0.11, 0.08, 'k'); P.ln(cx + 0.05, 0.2, cx + 0.11, 0.08, 'k');
    P.el(cx, 0.27, 0.13, 0.12, 'k');
    var m0 = Math.floor(P.W / 2);
    if (kl) { P.put(m0 - 2, Math.round(0.24 * P.H) - 1, 'w'); P.put(m0 + 2, Math.round(0.24 * P.H) - 1, 'w'); }   /* Augen als ganze Klötzchen (vorher fehlten sie bei 20 breit, bei 24 waren es lange weiße Balken) */
    else { P.ci(cx - 0.075, 0.24, 0.032, 'w'); P.ci(cx + 0.075, 0.24, 0.032, 'w'); }
    m = h.figur(P, 'k', function () { P.ci(cx, 0.6, 0.31, kf); });
    if (sh) { h.schatten(P, m, kf, ks, t); P.el(cx - 0.13, 0.4, 0.035, 0.03, 'w'); }
    P.ln(cx, 0.3, cx, 0.92, 'k');
    if (kl) {   /* Nachtschicht 08.12.: im kleinen Bild fielen die Punkte ganz weg – jetzt 2×2-Punkte, genau spiegelgleich zur Mittellinie */
      var gr = P.W > 20, pk2 = gr ? [[2, 0.43], [3, 0.6], [2, 0.77]] : [[2, 0.42], [3, 0.6], [2, 0.8]], y2, d2;
      for (i = 0; i < 3; i++) {
        d2 = pk2[i][0]; y2 = Math.round(pk2[i][1] * P.H);
        P.put(m0 + d2, y2, 'k'); P.put(m0 - d2, y2, 'k');
        if (gr) { P.put(m0 + d2 + 1, y2, 'k'); P.put(m0 + d2, y2 - 1, 'k'); P.put(m0 + d2 + 1, y2 - 1, 'k'); P.put(m0 - d2 - 1, y2, 'k'); P.put(m0 - d2, y2 - 1, 'k'); P.put(m0 - d2 - 1, y2 - 1, 'k'); }
      }
      P.put(m0 - 3, Math.round(0.4 * P.H) - 1, 'w');   /* kleiner Glanz links oben */
    } else for (i = 0; i < 3; i++) { P.ci(cx - sp[i * 2], sp[i * 2 + 1], 0.055, 'k'); P.ci(cx + sp[i * 2], sp[i * 2 + 1], 0.055, 'k'); }
  });

  /* ---------- 14 Regenbogen ---------- */
  M('regenbogen', 'Arcoíris', 'pastellhimmel', function (P, r) {
    var F = h.budget(P), f = F.f, kl = P.W <= 24, c = ['r', 'o', 'y', 'g', 'b', 'v'], i, innen;
    F.muss('croygbvw');
    var gd = f('d', 'g'), hz = f('C'), bl = f('p', 'w'), gl = f('G');
    P.bg('c'); if (hz) P.rc(0, 0.5, 1, 0.9, hz);
    h.rund(P, 0.13, 0.16, 0.11, 'y');
    h.wolke(P, 0.84, 0.14, 0.8, 'w'); if (!kl && r() < 0.6) h.wolke(P, 0.4, 0.08, 0.5, 'w');
    innen = hz || 'c';
    for (i = 0; i < 6; i++) P.el(0.5, 0.86, 0.46 - i * 0.05, 0.72 - i * 0.08, c[i]);
    P.el(0.5, 0.86, 0.16, 0.24, innen);
    P.rc(0, 0.86, 1, 1, 'g'); P.el(0.5, 0.9, 0.7, 0.06, 'g');
    if (gl) { P.el(0.5, 0.885, 0.3, 0.03, gl); }
    P.el(0.3, 1.02, 0.4, 0.08, gd);
    h.wolke(P, 0.12, 0.86, 1.5, 'w'); h.wolke(P, 0.88, 0.86, 1.5, 'w');
    P.dot(0.42, 0.93, bl); P.dot(0.6, 0.95, 'w'); P.dot(0.5, 0.91, 'y');
    if (!kl) { h.streu(P, r, P.W, 0.15, 0.9, 0.85, 1, bl, 'g'); h.streu(P, r, 6, 0.2, 0.9, 0.8, 1, 'w', 'g'); h.streu(P, r, 4, 0.2, 0.9, 0.8, 1, 'y', 'g'); }
  });
})();

/* ───── stufe3/szenen/szenen-neu.js ───── */
/* Ameisen-Puzzle, Stufe 3 – 40 neue Bild-Szenen (ganze kleine Gemälde mit Umgebung).
 * Format: AgBild.motiv({id, name, bg, mal(P, r)}) – siehe gemeinsam\bildkern.js.
 * Farben: c Himmelblau, g Grün, d Dunkelgrün, n Braun, t Sand, w Weiß, k Fast-Schwarz, p Rosa, r Rot, y Gelb, o Orange,
 *         B Dunkelblau, b Blau, s Grau, v Lila.
 * Regeln: Licht von links oben, Zufall nur über r(), bei großen Bildern (P.W >= 36) mehr Kleinigkeiten.
 */
(function () {
  'use strict';
  var TAU = Math.PI * 2, PI = Math.PI;

  /* ---------- kleine Mal-Helfer ---------- */
  function S(id, name, bg, mal) { AgBild.motiv({ id: id, name: name, bg: bg, mal: mal }); }
  function M(P) { return P.W / 20; }
  /* dicker Strich (mindestens 1 Klötzchen) */
  function strich(P, x0, y0, x1, y1, rad, ch) {
    var n = Math.ceil(Math.max(Math.abs(x1 - x0) * P.W, Math.abs(y1 - y0) * P.H) * 2) + 1, i, f;
    if (rad > 0) for (i = 0; i <= n; i++) { f = i / n; P.ci(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, rad, ch); }
    P.ln(x0, y0, x1, y1, ch);
  }
  /* Tortenstück: Winkel im Bogenmaß, 0 = rechts, im Uhrzeigersinn (y zeigt nach unten) */
  function sektor(P, cx, cy, rad, a0, a1, ch) {
    var x, y, dx, dy, a, W = P.W, H = P.H;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      dx = ((x + 0.5) / W - cx) * W / H; dy = (y + 0.5) / H - cy;
      if (dx * dx + dy * dy > rad * rad) continue;
      a = Math.atan2(dy, dx); if (a < 0) a += TAU;
      if ((a >= a0 && a <= a1) || (a + TAU >= a0 && a + TAU <= a1) || (a - TAU >= a0 && a - TAU <= a1)) P.put(x, y, ch);
    }
  }
  /* halbe Kuppel (Schirm) mit n gewölbten Streifen in den Farben cols */
  function kuppel(P, cx, cy, rx, ry, n, cols) {
    var x, y, u, v, hw, idx;
    for (y = 0; y < P.H; y++) { v = (cy - (y + 0.5) / P.H) / ry; if (v < 0 || v > 1) continue; hw = rx * Math.sqrt(1 - v * v);
      for (x = 0; x < P.W; x++) { u = ((x + 0.5) / P.W - cx) / hw; if (u < -1 || u > 1) continue; idx = Math.min(n - 1, Math.floor((u + 1) / 2 * n)); P.put(x, y, cols[idx % cols.length]); } }
  }
  /* dünne Kreis-/Bogenlinie */
  function bogen(P, cx, cy, rx, ry, a0, a1, ch) {
    var n = Math.ceil((a1 - a0) * Math.max(rx * P.W, ry * P.H) * 2) + 2, i, a;
    for (i = 0; i <= n; i++) { a = a0 + (a1 - a0) * i / n; P.dot(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, ch); }
  }
  function wellen(P, r, y0, y1, n, ch) {
    var i, x, y;
    for (i = 0; i < n; i++) { x = r() * 0.86; y = y0 + r() * (y1 - y0); P.ln(x, y, x + 0.07 + r() * 0.07, y, ch); }
  }
  function punkte(P, r, n, x0, y0, x1, y1, chs) {
    for (var i = 0; i < n; i++) P.dot(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), chs[Math.floor(r() * chs.length)]);
  }
  function plus(P, u, v, ch) {
    var x = Math.floor(u * P.W), y = Math.floor(v * P.H);
    P.put(x, y, ch); P.put(x - 1, y, ch); P.put(x + 1, y, ch); P.put(x, y - 1, ch); P.put(x, y + 1, ch);
  }
  function tanne(P, x, yb, h, ch, schnee) {
    var w = h * 0.3, i, a, b, hw;
    P.rc(x - 0.02, yb - h * 0.12, x + 0.02, yb, 'n'); P.ln(x, yb - h * 0.12, x, yb - 0.01, 'n');
    for (i = 2; i >= 0; i--) {
      a = yb - h * (1 - 0.25 * i); b = yb - h * (0.52 - 0.22 * i); hw = w * (0.55 + 0.225 * i);
      P.pg([x, a, x - hw, b, x + hw, b], ch);
      if (schnee) P.pg([x, a, x - hw * 0.45, a + (b - a) * 0.45, x + hw * 0.45, a + (b - a) * 0.45], 'w');
    }
    if (schnee) P.dot(x, yb - h + 0.01, 'w');
  }
  function blume(P, x, y, rad, ch, mitte) {
    var i, a;
    for (i = 0; i < 6; i++) { a = i * TAU / 6; P.ci(x + Math.cos(a) * rad * 0.75, y + Math.sin(a) * rad, rad * 0.62, ch); }
    P.ci(x, y, rad * 0.55, mitte); P.dot(x, y, mitte);
  }
  function note(P, x, y, ch) {
    P.el(x, y, 0.03, 0.035, ch); P.dot(x, y, ch);
    P.ln(x + 0.028, y, x + 0.028, y - 0.17, ch); P.ln(x + 0.028, y - 0.17, x + 0.08, y - 0.13, ch);
  }

  /* ================= 1 Schloss mit Fahnen ================= */
  S('schloss', 'Castillo con banderas', 'himmel', function (P, r) {
    var dach = P.pk(r, ['r', 'B', 'v']), fl = P.pk(r, ['y', 'r', 'p']), sky = P.pk(r, ['c', 'c', 'p']), D = P.W >= 36, i;
    if (fl === dach || fl === sky) fl = 'y';
    function fahne(x, y) { P.ln(x, y - 0.11, x, y, 'k'); P.pg([x, y - 0.12, x + 0.1, y - 0.085, x, y - 0.05], fl); P.dot(x + 0.03, y - 0.09, fl); }
    P.bg(sky); P.ci(0.1, 0.5, 0.07, 'y'); P.cloud(0.34, 0.14, 0.7); if (D) P.cloud(0.93, 0.3, 0.6);
    P.el(0.15, 1.02, 0.5, 0.2, 'd'); P.el(0.6, 1.1, 0.9, 0.28, 'g');
    /* Mittelturm */
    P.rc(0.42, 0.32, 0.58, 0.6, 'w'); P.rc(0.545, 0.32, 0.58, 0.6, 's');
    P.pg([0.39, 0.34, 0.61, 0.34, 0.5, 0.14], dach); fahne(0.5, 0.15);
    /* Mauer mit Zinnen */
    P.rc(0.28, 0.54, 0.72, 0.88, 's');
    for (i = 0; i < 5; i++) P.rc(0.3 + i * 0.1 - 0.001, 0.47, 0.35 + i * 0.1, 0.55, 's');
    /* Seitentürme */
    P.rc(0.15, 0.4, 0.31, 0.88, 'w'); P.rc(0.69, 0.4, 0.85, 0.88, 'w');
    P.rc(0.27, 0.4, 0.31, 0.88, 's'); P.rc(0.81, 0.4, 0.85, 0.88, 's');
    P.pg([0.12, 0.41, 0.34, 0.41, 0.23, 0.2], dach); P.pg([0.66, 0.41, 0.88, 0.41, 0.77, 0.2], dach);
    fahne(0.23, 0.21); fahne(0.77, 0.21);
    /* Tor, Fenster, Weg */
    P.rc(0.44, 0.7, 0.56, 0.88, 'n'); P.el(0.5, 0.7, 0.06, 0.07, 'n');
    P.rc(0.2, 0.52, 0.25, 0.64, 'k'); P.rc(0.75, 0.52, 0.8, 0.64, 'k'); P.rc(0.475, 0.39, 0.525, 0.47, 'k');
    if (D) {
      P.rc(0.35, 0.62, 0.38, 0.7, 'k'); P.rc(0.62, 0.62, 0.65, 0.7, 'k'); P.ln(0.5, 0.7, 0.5, 0.87, 'k');
      P.rc(0.2, 0.72, 0.24, 0.8, 'k'); P.rc(0.76, 0.72, 0.8, 0.8, 'k');
      punkte(P, r, 10, 0.02, 0.9, 0.3, 1, ['y', 'w']); punkte(P, r, 8, 0.7, 0.92, 1, 1, ['y', 'w']);
    }
    P.pg([0.44, 0.88, 0.56, 0.88, 0.68, 1.01, 0.32, 1.01], 't');
  });

  /* ================= 2 Windmühle am Tulpenfeld ================= */
  S('windmuehle', 'Molino junto a los tulipanes', 'blumenwiese', function (P, r) {
    var sky = P.pk(r, ['c', 'c', 'p']), a = 0.55 + r() * 0.5, D = P.W >= 36, i, ang, dx, dy, px, py,
      hx = 0.5, hy = 0.34, L = 0.34, wd = 0.06,
      cols = P.pk(r, [['r', 'y', 'p', 'r'], ['p', 'r', 'y', 'p'], ['y', 'p', 'r', 'y']]), y0;
    P.bg(sky); P.ci(0.9, 0.12, 0.07, 'y'); P.cloud(0.13, 0.15, 0.8); if (D) P.cloud(0.76, 0.34, 0.5);
    if (D) P.el(0.8, 0.72, 0.4, 0.1, 'd');
    P.rc(0, 0.68, 1, 1, 'g');
    for (i = 0; i < 4; i++) {
      y0 = 0.7334 + i * 0.0667; P.rc(0, y0, 1, y0 + 0.0667, cols[i]);
      if (D) P.ln(0, y0 + 0.06, 1, y0 + 0.06, 'd');
    }
    if (D) for (i = 0; i < P.W; i += 3) { P.put(i, Math.floor(0.76 * P.H), 'g'); P.put(i + 1, Math.floor(0.9 * P.H), 'g'); }
    /* Mühle */
    P.pg([0.35, 0.8, 0.65, 0.8, 0.59, 0.36, 0.41, 0.36], 'w');
    if (D) P.pg([0.55, 0.36, 0.59, 0.36, 0.65, 0.8, 0.585, 0.8], 's');
    P.pg([0.38, 0.38, 0.62, 0.38, 0.5, 0.2], 'r');
    P.rc(0.47, 0.64, 0.53, 0.8, 'n'); P.dot(0.5, 0.54, 'k');
    if (D) { P.rc(0.475, 0.5, 0.525, 0.57, 'k'); P.rc(0.33, 0.8, 0.67, 0.83, 'n'); }
    /* Flügel */
    for (i = 0; i < 4; i++) {
      ang = a + i * TAU / 4; dx = Math.cos(ang) * 0.75; dy = Math.sin(ang); px = -Math.sin(ang) * 0.75 * wd; py = Math.cos(ang) * wd;
      P.pg([hx + dx * L * 0.35, hy + dy * L * 0.35, hx + dx * L, hy + dy * L, hx + dx * L + px, hy + dy * L + py, hx + dx * L * 0.35 + px, hy + dy * L * 0.35 + py], 'n');
      P.ln(hx, hy, hx + dx * L, hy + dy * L, 'k');
    }
    P.ci(hx, hy, 0.03, 'k');
  });

  /* ================= 3 Palmeninsel im Sonnenuntergang ================= */
  S('palmeninsel', 'Isla de palmeras al atardecer', 'strand', function (P, r) {
    var D = P.W >= 36, top = P.pk(r, ['v', 'p', 'r']), sx = 0.62 + r() * 0.14, hx = 0.44, hy = 0.34, i,
      bl = [[0.3, 0.24, 0.16, 0.4], [0.36, 0.15, 0.24, 0.1], [0.56, 0.17, 0.68, 0.13], [0.6, 0.27, 0.72, 0.44], [0.4, 0.36, 0.3, 0.52]];
    P.bg('o'); P.rc(0, 0, 1, 0.14, top); if (top !== 'p') P.rc(0, 0.14, 1, 0.27, 'p');
    P.ci(sx, 0.6, 0.17, 'y');
    P.rc(0, 0.62, 1, 1, 'b');
    P.ln(sx - 0.09, 0.67, sx + 0.09, 0.67, 'y'); P.ln(sx - 0.05, 0.74, sx + 0.06, 0.74, 'y'); if (D) P.ln(sx - 0.03, 0.8, sx + 0.03, 0.8, 'y');
    wellen(P, r, 0.78, 0.98, Math.round(2 * M(P)), 'c');
    if (D) { P.pg([0.86, 0.6, 0.96, 0.6, 0.94, 0.64, 0.88, 0.64], 'k'); P.pg([0.9, 0.48, 0.9, 0.59, 0.96, 0.59], 'k'); }
    /* Insel */
    P.el(0.36, 0.86, 0.34, 0.1, 't'); if (D) P.el(0.4, 0.9, 0.26, 0.05, 'o');
    /* Stamm */
    strich(P, 0.3, 0.82, 0.35, 0.58, 0.028, 'n'); strich(P, 0.35, 0.58, hx, hy + 0.02, 0.024, 'n');
    /* Wedel */
    for (i = 0; i < bl.length; i++) {
      strich(P, hx, hy, bl[i][0], bl[i][1], 0.036, 'd'); strich(P, bl[i][0], bl[i][1], bl[i][2], bl[i][3], 0.026, 'd');
      if (D && i < 3) P.ln(hx, hy - 0.02, bl[i][0], bl[i][1] - 0.02, 'g');
    }
    P.ci(hx, hy + 0.03, 0.03, 'n'); if (D) P.ci(hx + 0.04, hy + 0.05, 0.025, 'n');
    if (D) { P.ln(0.12, 0.2, 0.15, 0.22, 'k'); P.ln(0.15, 0.22, 0.18, 0.2, 'k'); P.ln(0.84, 0.3, 0.87, 0.32, 'k'); P.ln(0.87, 0.32, 0.9, 0.3, 'k'); }
  });

  /* ================= 4 Berge mit See ================= */
  S('bergsee', 'Montañas con lago', 'himmel', function (P, r) {
    var D = P.W >= 36, sky = P.pk(r, ['c', 'c', 'p']), i, x;
    P.bg(sky); if (P.W > 24) P.ci(0.9, 0.12, 0.07, 'y'); P.cloud(0.13, 0.14, 0.8);
    /* ferner Berg */
    P.pg([0.44, 0.62, 0.76, 0.24, 1.08, 0.62], 'v'); P.pg([0.76, 0.24, 0.7, 0.32, 0.75, 0.31, 0.79, 0.35, 0.83, 0.32], 'w');
    /* Hauptberg: links Licht, rechts Schatten */
    P.pg([-0.06, 0.62, 0.34, 0.1, 0.68, 0.62], 's'); P.pg([0.34, 0.1, 0.68, 0.62, 0.46, 0.62, 0.4, 0.34], 'B');
    P.pg([0.34, 0.1, 0.24, 0.24, 0.29, 0.22, 0.33, 0.29, 0.38, 0.23, 0.44, 0.27], 'w');
    /* Waldufer */
    P.rc(0, 0.58, 1, 0.66, 'd');
    for (i = 0; i < (D ? 9 : 5); i++) { x = (i + 0.3 + r() * 0.4) / (D ? 9 : 5); tanne(P, x, 0.63, 0.13 + r() * 0.06, 'd'); }
    /* See */
    P.rc(0, 0.64, 1, 0.92, 'b');
    P.pg([0.2, 0.65, 0.5, 0.65, 0.34, 0.8], 'c'); if (D) P.pg([0.3, 0.65, 0.38, 0.65, 0.34, 0.71], 'w');
    wellen(P, r, 0.7, 0.86, Math.round(3 * M(P)), 'c');
    if (D) { P.pg([0.68, 0.74, 0.8, 0.74, 0.78, 0.78, 0.7, 0.78], 'r'); P.pg([0.74, 0.64, 0.74, 0.73, 0.79, 0.73], 'w'); }
    /* Wiese vorn */
    P.el(0.25, 1.06, 0.6, 0.17, 'g'); P.el(0.92, 1.07, 0.4, 0.15, 'g');
    if (D) punkte(P, r, 14, 0, 0.94, 1, 1, ['y', 'w', 'y']);
  });

  /* ================= 5 Zug auf der Brücke ================= */
  S('zugbruecke', 'Tren sobre el puente', 'pastellhimmel', function (P, r) {
    var D = P.W >= 36, lok = P.pk(r, ['r', 'B', 'd']), wg = P.pk(r, ['y', 'o', 'p']), sky = P.pk(r, ['c', 'c', 'p']), i, cx;
    var K = P.W <= 24;
    P.bg(sky); if (!K || wg === 'y') P.ci(0.1, 0.13, 0.07, 'y');
    P.el(0.14, 0.68, 0.36, 0.2, K ? 'g' : 'd'); P.el(0.9, 0.7, 0.34, 0.16, 'g');
    /* Rauch */
    P.ci(0.76, 0.22, 0.05, 'w'); P.ci(0.66, 0.15, 0.065, 'w'); P.ci(0.52, 0.1, 0.075, 'w'); if (D) P.ci(0.38, 0.08, 0.06, 'w');
    /* Brücke */
    P.rc(0, 0.64, 1, 0.92, 's');
    for (i = 0; i < 3; i++) { cx = 0.17 + i * 0.33; P.el(cx, 0.94, 0.115, 0.25, 'g'); if (D) P.el(cx, 0.72, 0.03, 0.02, 'w'); }
    P.rc(0, 0.86, 1, 1, 'b'); wellen(P, r, 0.9, 0.98, Math.round(2 * M(P)), 'c');
    P.rc(0, 0.58, 1, 0.645, K ? 'k' : 'n');
    /* Zug */
    P.rc(0.05, 0.4, 0.26, 0.55, wg); P.rc(0.29, 0.4, 0.5, 0.55, wg);
    P.rc(0.09, 0.43, 0.13, 0.49, 'w'); P.rc(0.18, 0.43, 0.22, 0.49, 'w'); P.rc(0.33, 0.43, 0.37, 0.49, 'w'); P.rc(0.42, 0.43, 0.46, 0.49, 'w');
    P.rc(0.53, 0.42, 0.86, 0.55, lok); P.rc(0.53, 0.3, 0.66, 0.55, lok); P.rc(0.51, 0.27, 0.68, 0.32, 'k');
    P.rc(0.56, 0.34, 0.63, 0.41, 'w'); P.rc(0.76, 0.3, 0.81, 0.42, 'k');
    P.pg([0.86, 0.47, 0.93, 0.58, 0.86, 0.58], 'k');
    P.rc(0.05, 0.54, 0.86, 0.585, 'k');
    if (D) {
      for (i = 0; i < 8; i++) P.ci(0.09 + i * 0.105, 0.565, 0.032, 'k');
      P.rc(0.26, 0.5, 0.29, 0.52, 'k'); P.rc(0.5, 0.5, 0.53, 0.52, 'k'); P.rc(0.7, 0.45, 0.84, 0.47, 'y'); P.dot(0.85, 0.44, 'y');
    }
  });

  /* ================= 6 Schneemann im Schneefall ================= */
  S('schneemann', 'Muñeco de nieve bajo la nevada', 'schnee', function (P, r) {
    var D = P.W >= 36, sky = P.pk(r, ['B', 'b', 'v']), schal = P.pk(r, ['r', 'r', 'g', 'y']), i;
    P.bg(sky); if (sky === 'B') P.ci(0.86, 0.14, 0.07, 'y');
    punkte(P, r, Math.round(9 * M(P) * M(P)), 0, 0, 1, 0.8, ['w']);
    P.el(0.5, 1.12, 0.95, 0.32, 'w');
    tanne(P, 0.12, 0.86, 0.5, 'd', true); tanne(P, 0.9, 0.84, 0.36, 'd', true);
    P.el(0.6, 0.91, 0.22, 0.03, 's');
    /* Kugeln */
    P.ci(0.5, 0.73, 0.19, 'w'); P.ci(0.5, 0.5, 0.14, 'w'); P.ci(0.5, 0.31, 0.105, 'w');
    if (D) { bogen(P, 0.5, 0.73, 0.135, 0.18, -0.4, 1.5, 's'); bogen(P, 0.5, 0.5, 0.098, 0.13, -0.4, 1.3, 's'); }
    /* Arme */
    P.ln(0.38, 0.5, 0.2, 0.36, 'n'); P.ln(0.62, 0.5, 0.8, 0.36, 'n');
    if (D) { P.ln(0.25, 0.4, 0.22, 0.32, 'n'); P.ln(0.75, 0.4, 0.8, 0.44, 'n'); }
    /* Schal */
    P.rc(0.4, 0.39, 0.6, 0.45, schal); P.rc(0.55, 0.44, 0.6, 0.56, schal);
    /* Hut */
    P.rc(0.42, 0.08, 0.58, 0.22, 'k'); P.rc(0.36, 0.2, 0.64, 0.25, 'k'); if (D) P.rc(0.42, 0.16, 0.58, 0.195, schal);
    /* Gesicht + Knöpfe */
    P.dot(0.46, 0.3, 'k'); P.dot(0.55, 0.3, 'k');
    P.pg([0.5, 0.33, 0.62, 0.355, 0.5, 0.38], 'o'); P.dot(0.52, 0.35, 'o');
    P.dot(0.5, 0.5, 'k'); P.dot(0.5, 0.58, 'k'); if (D) { P.dot(0.5, 0.7, 'k'); P.ci(0.5, 0.5, 0.02, 'k'); P.ci(0.5, 0.58, 0.02, 'k'); }
  });

  /* ================= 7 Tannenbaum mit Kugeln ================= */
  S('tannenbaum', 'Árbol con bolas de Navidad', 'fest', function (P, r) {
    var D = P.W >= 36, wall = P.pk(r, ['B', 'v', 'b']), i, kc = ['r', 'y', 'p', 'r', 'y', 'w'],
      kg = [[0.47, 0.3], [0.56, 0.36], [0.4, 0.5], [0.52, 0.52], [0.63, 0.56], [0.3, 0.76], [0.44, 0.7], [0.58, 0.78], [0.7, 0.74], [0.5, 0.64]];
    function tier(a, b, hw) { P.pg([0.5, a, 0.5 - hw, b, 0.5 + hw, b], 'd'); P.pg([0.5, a, 0.5 - hw * 0.8, b - 0.055, 0.5 + hw * 0.8, b - 0.055], 'g'); }
    P.bg(wall); P.rc(0, 0.86, 1, 1, 'n');
    if (D) { P.rc(0.04, 0.12, 0.22, 0.4, 'B'); P.rc(0.05, 0.13, 0.21, 0.39, 'k'); punkte(P, r, 6, 0.06, 0.14, 0.2, 0.38, ['w']); P.ln(0.13, 0.13, 0.13, 0.39, 'w'); }
    P.rc(0.46, 0.8, 0.54, 0.9, 'n'); P.rc(0.41, 0.86, 0.59, 0.95, 'r');
    tier(0.4, 0.84, 0.34); tier(0.24, 0.62, 0.27); tier(0.1, 0.4, 0.19);
    /* Stern */
    P.ci(0.5, 0.1, 0.045, 'y'); plus(P, 0.5, 0.1, 'y');
    /* Kugeln */
    for (i = 0; i < kg.length; i++) { if (D) P.ci(kg[i][0], kg[i][1], 0.03, kc[i % kc.length]); else if (i !== 9) P.dot(kg[i][0], kg[i][1], kc[i % kc.length]); }
    if (D) { bogen(P, 0.5, 0.22, 0.2, 0.2, 0.9, 2.2, 'y'); bogen(P, 0.5, 0.42, 0.28, 0.22, 0.8, 2.3, 'y'); }
    /* Geschenke */
    P.rc(0.07, 0.76, 0.25, 0.93, 'r'); P.rc(0.14, 0.76, 0.18, 0.93, 'y'); P.ln(0.07, 0.84, 0.24, 0.84, 'y');
    P.rc(0.76, 0.8, 0.95, 0.93, 'p'); P.rc(0.83, 0.8, 0.87, 0.93, 'w');
    if (D) { P.rc(0.62, 0.86, 0.74, 0.95, 'y'); P.rc(0.67, 0.86, 0.69, 0.95, 'r'); }
  });

  /* ================= 8 Kürbislaterne im Herbst ================= */
  S('kuerbis', 'Calabaza de Halloween en otoño', 'herbst', function (P, r) {
    var D = P.W >= 36, sky = P.pk(r, ['B', 'v', 'B']), i;
    P.bg(sky); P.ci(0.84, 0.16, 0.09, 'w'); P.stars(r, Math.round(4 * M(P)), 0.3);
    P.el(0.14, 0.84, 0.36, 0.12, 'd'); P.el(0.9, 0.84, 0.3, 0.1, 'd');
    P.rc(0, 0.82, 1, 1, 'n');
    if (D) { P.rc(0.07, 0.3, 0.1, 0.8, 'k'); P.ln(0.08, 0.45, 0.02, 0.32, 'k'); P.ln(0.09, 0.4, 0.18, 0.28, 'k'); P.ln(0.09, 0.55, 0.16, 0.46, 'k'); }
    /* Kürbis */
    P.el(0.5, 0.59, 0.36, 0.29, 'o');
    if (D) { bogen(P, 0.5, 0.59, 0.21, 0.29, 0, TAU, 'r'); bogen(P, 0.5, 0.59, 0.07, 0.29, 0, TAU, 'r'); }
    P.pg([0.46, 0.32, 0.55, 0.32, 0.58, 0.19, 0.5, 0.21], 'd'); P.dot(0.51, 0.27, 'd');
    /* Gesicht leuchtet */
    P.pg([0.28, 0.54, 0.44, 0.54, 0.38, 0.4], 'k'); P.pg([0.56, 0.54, 0.72, 0.54, 0.62, 0.4], 'k');
    P.pg([0.46, 0.63, 0.54, 0.63, 0.5, 0.56], 'k');
    P.pg([0.26, 0.64, 0.74, 0.64, 0.64, 0.79, 0.36, 0.79], 'k');
    if (D) {
      P.pg([0.32, 0.53, 0.42, 0.53, 0.38, 0.45], 'y'); P.pg([0.6, 0.53, 0.69, 0.53, 0.63, 0.45], 'y');
      P.pg([0.31, 0.67, 0.69, 0.67, 0.62, 0.77, 0.38, 0.77], 'y');
    }
    P.rc(0.38, 0.64, 0.44, 0.7, 'o'); P.rc(0.55, 0.72, 0.61, 0.79, 'o'); if (D) P.rc(0.6, 0.64, 0.65, 0.69, 'o');
    /* Laub */
    punkte(P, r, Math.round(5 * M(P) * M(P)), 0, 0.86, 1, 1, ['r', 'y', 'o']);
    if (D) punkte(P, r, 6, 0, 0.3, 1, 0.8, ['o', 'y']);
  });

  /* ================= 9 Wal mit Fontäne ================= */
  S('wal', 'Ballena con chorro', 'meer', function (P, r) {
    var D = P.W >= 36, sky = P.pk(r, ['c', 'c', 'p']), col = P.pk(r, ['B', 'B', 's']);
    P.bg(sky); P.ci(0.9, 0.12, 0.07, 'y'); if (D) P.cloud(0.72, 0.16, 0.6);
    /* Schwanzflosse */
    P.pg([0.66, 0.62, 0.8, 0.42, 0.9, 0.48, 0.82, 0.72], col);
    P.pg([0.84, 0.47, 0.72, 0.28, 0.85, 0.35, 0.97, 0.26, 0.93, 0.48], col);
    /* Körper */
    P.el(0.42, 0.63, 0.33, 0.22, col);
    P.el(0.36, 0.72, 0.27, 0.09, 'w');
    /* Meer */
    P.rc(0, 0.72, 1, 1, 'b'); wellen(P, r, 0.78, 0.98, Math.round(3 * M(P)), 'c');
    P.ln(0.06, 0.72, 0.2, 0.72, 'w'); P.ln(0.66, 0.72, 0.8, 0.72, 'w');
    /* Auge, Maul */
    P.dot(0.24, 0.58, 'w'); if (D) { P.ci(0.24, 0.58, 0.028, 'w'); P.dot(0.24, 0.585, 'k'); P.ln(0.1, 0.66, 0.26, 0.67, 'k'); }
    /* Fontäne */
    P.rc(0.38, 0.22, 0.43, 0.42, 'w'); P.ci(0.32, 0.2, 0.045, 'w'); P.ci(0.49, 0.2, 0.045, 'w');
    P.dot(0.26, 0.27, 'w'); P.dot(0.55, 0.27, 'w'); P.dot(0.23, 0.36, 'w'); P.dot(0.58, 0.36, 'w');
    if (D) { P.dot(0.4, 0.12, 'w'); P.dot(0.21, 0.45, 'w'); P.dot(0.6, 0.45, 'w'); P.ln(0.14, 0.3, 0.17, 0.32, 'k'); P.ln(0.17, 0.32, 0.2, 0.3, 'k'); }
  });

  /* ================= 10 Pinguine auf der Eisscholle ================= */
  S('pinguine', 'Pingüinos en un témpano', 'schnee', function (P, r) {
    var D = P.W >= 36, sky = P.pk(r, ['c', 'p', 'v']);
    function peng(x, y, s) {
      P.el(x - 0.075 * s, y, 0.025 * s, 0.1 * s, 'k'); P.el(x + 0.075 * s, y, 0.025 * s, 0.1 * s, 'k');
      P.el(x, y, 0.075 * s, 0.17 * s, 'k'); P.ci(x, y - 0.17 * s, 0.078 * s, 'k');
      P.el(x, y + 0.03 * s, 0.047 * s, 0.13 * s, 'w');
      P.pg([x + 0.02 * s, y - 0.19 * s, x + 0.1 * s, y - 0.155 * s, x + 0.02 * s, y - 0.12 * s], 'o'); P.dot(x + 0.045 * s, y - 0.155 * s, 'o');
      P.rc(x - 0.06 * s, y + 0.155 * s, x - 0.005 * s, y + 0.2 * s, 'o'); P.rc(x + 0.01 * s, y + 0.155 * s, x + 0.065 * s, y + 0.2 * s, 'o');
      if (s * P.W > 30) P.dot(x + 0.005 * s, y - 0.2 * s, 'w');
    }
    P.bg(sky); P.ci(0.12, 0.15, 0.07, 'y');
    /* Eisberg hinten */
    P.pg([0.56, 0.6, 0.74, 0.16, 0.83, 0.32, 0.9, 0.24, 1.02, 0.6], 'w');
    P.pg([0.74, 0.16, 0.83, 0.32, 0.8, 0.6, 0.7, 0.6], 's'); P.pg([0.9, 0.24, 1.02, 0.6, 0.92, 0.6], 's');
    P.rc(0, 0.58, 1, 1, 'b'); wellen(P, r, 0.62, 0.98, Math.round(3 * M(P)), 'c');
    /* Scholle */
    P.el(0.42, 0.86, 0.42, 0.1, 's'); P.el(0.42, 0.83, 0.42, 0.085, 'w');
    peng(0.26, 0.58, 1.25); peng(0.56, 0.63, 0.95);
    if (D) { peng(0.75, 0.7, 0.6); punkte(P, r, 6, 0, 0.05, 1, 0.5, ['w']); }
  });

  /* ================= 11 Eule bei Vollmond ================= */
  S('eule', 'Búho bajo la luna llena', 'abendhimmel', function (P, r) {
    var D = P.W >= 36, bc = P.pk(r, ['n', 'n', 's']), mc = P.pk(r, ['w', 'w', 'y']), i, j;
    P.bg('B'); P.stars(r, Math.round(5 * M(P)), 0.95);
    P.ci(0.63, 0.36, 0.31, mc);
    if (D) { P.ci(0.74, 0.24, 0.04, 's'); P.ci(0.8, 0.44, 0.03, 's'); P.ci(0.7, 0.56, 0.025, 's'); }
    /* Ast */
    strich(P, -0.02, 0.86, 1.02, 0.8, 0.035, 'n'); strich(P, 0.8, 0.8, 0.93, 0.62, 0.012, 'n');
    P.el(0.94, 0.58, 0.05, 0.045, 'd'); P.el(0.86, 0.64, 0.04, 0.035, 'd'); if (D) { strich(P, 0.14, 0.84, 0.06, 0.7, 0.01, 'n'); P.el(0.05, 0.67, 0.045, 0.04, 'd'); }
    /* Eule */
    P.pg([0.35, 0.32, 0.35, 0.15, 0.47, 0.26], bc); P.pg([0.65, 0.32, 0.65, 0.15, 0.53, 0.26], bc);
    P.el(0.5, 0.6, 0.16, 0.23, bc); P.el(0.5, 0.36, 0.175, 0.145, bc);
    P.el(0.35, 0.6, 0.04, 0.17, 'k'); P.el(0.65, 0.6, 0.04, 0.17, 'k');
    P.el(0.5, 0.64, 0.1, 0.16, 't');
    if (D) for (j = 0; j < 3; j++) for (i = 0; i < 3; i++) P.dot(0.455 + i * 0.045 + (j % 2) * 0.02, 0.57 + j * 0.06, bc);
    P.ci(0.425, 0.36, 0.068, 'y'); P.ci(0.575, 0.36, 0.068, 'y');
    if (D) { P.ci(0.43, 0.365, 0.032, 'k'); P.ci(0.57, 0.365, 0.032, 'k'); } else { P.dot(0.43, 0.37, 'k'); P.dot(0.56, 0.37, 'k'); }
    P.pg([0.47, 0.42, 0.53, 0.42, 0.5, 0.5], 'o'); P.dot(0.5, 0.44, 'o');
    P.rc(0.41, 0.8, 0.47, 0.84, 'o'); P.rc(0.53, 0.8, 0.59, 0.84, 'o');
  });

  /* ================= 12 Fuchs im Wald ================= */
  S('fuchs', 'Zorro en el bosque', 'waldboden', function (P, r) {
    var D = P.W >= 36, f = P.pk(r, ['o', 'o', 'r']), i;
    P.bg('g');
    P.el(0.5, 0.0, 0.7, 0.16, 'd'); P.el(0.12, 0.1, 0.26, 0.2, 'd'); P.el(0.88, 0.12, 0.28, 0.22, 'd');
    P.rc(0.07, 0.1, 0.15, 0.84, 'n'); P.rc(0.82, 0.1, 0.91, 0.84, 'n');
    if (D) { P.rc(0.13, 0.1, 0.15, 0.84, 'k'); P.rc(0.89, 0.1, 0.91, 0.84, 'k'); P.rc(0.26, 0.1, 0.29, 0.7, 'n'); P.rc(0.68, 0.1, 0.71, 0.72, 'n'); P.el(0.3, 0.1, 0.1, 0.08, 'd'); P.el(0.7, 0.1, 0.1, 0.09, 'd'); }
    P.el(0.5, 1.08, 0.95, 0.27, 'd');
    punkte(P, r, Math.round(3 * M(P) * M(P)), 0, 0.86, 1, 1, ['y', 'g', 'y']);
    if (D) { P.rc(0.2, 0.86, 0.22, 0.92, 'w'); P.el(0.21, 0.85, 0.035, 0.025, 'r'); P.rc(0.92, 0.9, 0.94, 0.96, 'w'); P.el(0.93, 0.89, 0.03, 0.025, 'r'); }
    /* Schwanz */
    P.el(0.7, 0.82, 0.14, 0.08, f); P.ci(0.82, 0.78, 0.055, 'w');
    /* Körper */
    P.el(0.5, 0.72, 0.15, 0.2, f); P.el(0.5, 0.7, 0.075, 0.14, 'w');
    P.rc(0.43, 0.8, 0.48, 0.92, 'k'); P.rc(0.52, 0.8, 0.57, 0.92, 'k');
    /* Kopf */
    P.pg([0.35, 0.38, 0.36, 0.14, 0.48, 0.3], f); P.pg([0.65, 0.38, 0.64, 0.14, 0.52, 0.3], f);
    P.pg([0.38, 0.3, 0.38, 0.2, 0.43, 0.28], 'k'); P.pg([0.62, 0.3, 0.62, 0.2, 0.57, 0.28], 'k'); P.dot(0.385, 0.25, 'k'); P.dot(0.615, 0.25, 'k');
    P.el(0.5, 0.43, 0.165, 0.14, f);
    P.pg([0.34, 0.46, 0.5, 0.62, 0.66, 0.46, 0.5, 0.5], 'w');
    P.dot(0.43, 0.41, 'k'); P.dot(0.57, 0.41, 'k'); P.ci(0.5, 0.575, 0.027, 'k'); P.dot(0.5, 0.57, 'k');
  });

  /* ================= 13 Igel im Laub ================= */
  S('igel', 'Erizo entre las hojas', 'herbst', function (P, r) {
    var D = P.W >= 36, sky = P.pk(r, ['c', 'c', 'p']), i, a, cx = 0.57, cy = 0.8, rx = 0.29, ry = 0.3, n = D ? 17 : 9;
    P.bg(sky);
    P.rc(0.1, 0.4, 0.15, 0.8, 'n'); P.el(0.12, 0.28, 0.17, 0.2, 'o'); P.el(0.2, 0.18, 0.1, 0.11, 'y');
    P.rc(0.9, 0.4, 0.95, 0.8, 'n'); P.el(0.93, 0.3, 0.13, 0.18, 'r'); if (D) P.el(0.88, 0.22, 0.07, 0.08, 'o');
    /* Stachelkleid */
    P.el(cx, cy, rx, ry, 'n');
    for (i = 0; i < n; i++) {
      a = PI * 1.04 + i * PI * 0.94 / (n - 1);
      P.pg([cx + Math.cos(a - 0.12) * rx, cy + Math.sin(a - 0.12) * ry, cx + Math.cos(a + 0.12) * rx, cy + Math.sin(a + 0.12) * ry,
        cx + Math.cos(a) * (rx + 0.05), cy + Math.sin(a) * (ry + 0.07)], 'n');
      P.dot(cx + Math.cos(a) * (rx + 0.03), cy + Math.sin(a) * (ry + 0.04), 'n');
    }
    for (i = 0; i < (D ? 26 : 6); i++) { a = PI * 1.1 + r() * PI * 0.8; var q = 0.35 + r() * 0.5; if (D) P.ln(cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q, cx + Math.cos(a) * rx * (q + 0.14), cy + Math.sin(a) * ry * (q + 0.14), 'k'); else P.dot(cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q, 'k'); }
    /* Apfel auf dem Rücken */
    P.ci(0.62, 0.44, 0.065, 'r'); P.dot(0.63, 0.36, 'd'); if (D) P.dot(0.6, 0.42, 'w');
    /* Gesicht */
    P.el(0.3, 0.7, 0.11, 0.1, 't'); P.pg([0.24, 0.64, 0.1, 0.75, 0.26, 0.8], 't');
    P.ci(0.34, 0.6, 0.03, 't');
    P.dot(0.11, 0.74, 'k'); if (D) P.ci(0.115, 0.745, 0.022, 'k');
    P.dot(0.25, 0.68, 'k');
    /* Boden + Füße */
    P.rc(0, 0.8, 1, 1, 'g');
    P.rc(0.34, 0.79, 0.42, 0.84, 't'); P.rc(0.68, 0.79, 0.76, 0.84, 't');
    punkte(P, r, Math.round(5 * M(P) * M(P)), 0, 0.84, 1, 1, ['o', 'y', 'r', 'o']);
  });

  /* ================= 14 Schmetterling auf der Blume ================= */
  S('schmetterling', 'Mariposa sobre una flor', 'blumenwiese', function (P, r) {
    var D = P.W >= 36, pr = P.pk(r, [['v', 'p'], ['b', 'y'], ['o', 'y'], ['r', 'o']]), c1 = pr[0], c2 = pr[1];
    P.bg('c'); if (D) P.cloud(0.12, 0.12, 0.6);
    P.el(0.5, 1.02, 0.8, 0.22, 'g');
    if (D) { blume(P, 0.1, 0.84, 0.035, 'p', 'y'); blume(P, 0.9, 0.88, 0.035, 'y', 'o'); blume(P, 0.78, 0.8, 0.025, 'w', 'y'); P.ln(0.1, 0.86, 0.1, 0.98, 'd'); P.ln(0.9, 0.9, 0.9, 1, 'd'); }
    /* Blume */
    P.rc(0.48, 0.84, 0.52, 1, 'd'); P.ln(0.5, 0.84, 0.5, 0.99, 'd');
    P.pg([0.5, 0.96, 0.36, 0.86, 0.34, 0.94], 'd'); P.pg([0.5, 0.96, 0.64, 0.86, 0.66, 0.94], 'd');
    blume(P, 0.5, 0.82, 0.075, 'w', 'y');
    /* Flügel */
    P.el(0.31, 0.34, 0.18, 0.21, c1); P.el(0.69, 0.34, 0.18, 0.21, c1);
    P.el(0.35, 0.6, 0.13, 0.13, c1); P.el(0.65, 0.6, 0.13, 0.13, c1);
    P.el(0.31, 0.35, 0.1, 0.12, c2); P.el(0.69, 0.35, 0.1, 0.12, c2);
    P.el(0.36, 0.61, 0.06, 0.065, c2); P.el(0.64, 0.61, 0.06, 0.065, c2);
    P.dot(0.27, 0.3, 'w'); P.dot(0.72, 0.3, 'w');
    if (D) { P.ci(0.27, 0.3, 0.03, 'w'); P.ci(0.73, 0.3, 0.03, 'w'); P.dot(0.18, 0.24, 'w'); P.dot(0.82, 0.24, 'w'); P.dot(0.3, 0.68, 'w'); P.dot(0.7, 0.68, 'w'); }
    /* Körper */
    P.el(0.5, 0.48, 0.028, 0.2, 'k'); P.ln(0.5, 0.3, 0.5, 0.67, 'k'); P.ci(0.5, 0.27, 0.035, 'k');
    P.ln(0.49, 0.25, 0.42, 0.11, 'k'); P.ln(0.51, 0.25, 0.58, 0.11, 'k');
  });

  /* ================= 15 Biene am Bienenkorb ================= */
  S('bienenkorb', 'Abeja en la colmena', 'gaensebluemchen', function (P, r) {
    var D = P.W >= 36, sky = P.pk(r, ['c', 'c', 'p']), i, f;
    function biene(x, y, s) {
      P.el(x - 0.03 * s, y - 0.075 * s, 0.04 * s, 0.055 * s, 'w'); P.el(x + 0.035 * s, y - 0.085 * s, 0.04 * s, 0.055 * s, 'w');
      P.el(x, y, 0.095 * s, 0.07 * s, 'y');
      P.rc(x - 0.045 * s, y - 0.058 * s, x - 0.012 * s, y + 0.058 * s, 'k'); P.rc(x + 0.025 * s, y - 0.058 * s, x + 0.058 * s, y + 0.058 * s, 'k');
      P.ci(x + 0.095 * s, y, 0.05 * s, 'k'); P.dot(x + 0.1 * s, y, 'k'); P.dot(x - 0.1 * s, y, 'k');
    }
    P.bg(sky); P.ci(0.9, 0.12, 0.07, 'y'); if (D) P.cloud(0.6, 0.12, 0.6);
    P.rc(0, 0.82, 1, 1, 'g'); P.el(0.8, 0.84, 0.3, 0.06, 'd');
    /* Gestell */
    P.rc(0.07, 0.8, 0.69, 0.86, 'n'); P.rc(0.12, 0.86, 0.17, 0.97, 'n'); P.rc(0.59, 0.86, 0.64, 0.97, 'n');
    /* Korb */
    for (i = 0; i < 6; i++) { f = i / 6.2; P.el(0.38, 0.75 - i * 0.097, 0.27 * Math.sqrt(1 - f * f), 0.066, i % 2 ? 'o' : 'y'); }
    P.ci(0.38, 0.2, 0.035, 'o');
    P.el(0.38, 0.74, 0.055, 0.05, 'k');
    biene(0.78, 0.42, 1.25);
    if (D) { biene(0.62, 0.7, 0.5); biene(0.9, 0.24, 0.45); biene(0.12, 0.3, 0.45); P.dot(0.7, 0.5, 'k'); P.dot(0.66, 0.56, 'k'); P.dot(0.6, 0.6, 'k'); }
    /* Blümchen */
    blume(P, 0.86, 0.84, 0.04, 'p', 'y'); P.ln(0.86, 0.88, 0.86, 0.99, 'd');
    if (D) { blume(P, 0.76, 0.92, 0.03, 'w', 'y'); blume(P, 0.95, 0.94, 0.03, 'w', 'y'); blume(P, 0.04, 0.92, 0.03, 'p', 'y'); }
  });

  /* ================= 16 Frosch auf dem Seerosenblatt ================= */
  S('frosch', 'Rana sobre un nenúfar', 'blaetter', function (P, r) {
    var D = P.W >= 36, lil = P.pk(r, ['p', 'w', 'p']);
    P.bg('b');
    wellen(P, r, 0.03, 0.4, Math.round(3 * M(P)), 'c'); wellen(P, r, 0.9, 0.99, Math.round(2 * M(P)), 'c');
    /* kleines Blatt mit Seerose */
    P.el(0.84, 0.27, 0.14, 0.085, 'd'); blume(P, 0.84, 0.22, 0.06, lil, 'y');
    if (D) { P.el(0.1, 0.16, 0.1, 0.06, 'd'); P.pg([0.1, 0.16, 0.2, 0.1, 0.2, 0.17], 'b'); }
    /* großes Blatt */
    P.el(0.48, 0.7, 0.44, 0.25, 'd'); P.pg([0.5, 0.74, 0.98, 0.62, 0.98, 0.8], 'b');
    if (D) { bogen(P, 0.48, 0.7, 0.38, 0.2, 2.6, 4.6, 'g'); }
    /* Frosch */
    P.el(0.3, 0.76, 0.1, 0.07, 'g'); P.el(0.7, 0.76, 0.1, 0.07, 'g');
    P.el(0.5, 0.65, 0.2, 0.17, 'g'); P.el(0.5, 0.47, 0.18, 0.13, 'g');
    P.ci(0.39, 0.36, 0.075, 'g'); P.ci(0.61, 0.36, 0.075, 'g');
    if (D) { P.ci(0.39, 0.36, 0.05, 'w'); P.ci(0.61, 0.36, 0.05, 'w'); P.ci(0.395, 0.365, 0.025, 'k'); P.ci(0.605, 0.365, 0.025, 'k'); }
    else { P.dot(0.36, 0.36, 'w'); P.dot(0.63, 0.36, 'w'); P.dot(0.41, 0.36, 'k'); P.dot(0.58, 0.36, 'k'); }
    P.dot(0.12, 0.42, 'w'); P.dot(0.7, 0.08, 'w'); P.dot(0.3, 0.12, 'w');
    P.el(0.5, 0.69, 0.11, 0.1, 'y');
    P.ln(0.39, 0.52, 0.61, 0.52, 'k'); if (D) { P.dot(0.37, 0.5, 'k'); P.dot(0.63, 0.5, 'k'); P.dot(0.47, 0.44, 'd'); P.dot(0.53, 0.44, 'd'); }
    P.rc(0.2, 0.8, 0.28, 0.84, 'g'); P.rc(0.72, 0.8, 0.8, 0.84, 'g');
    P.rc(0.4, 0.78, 0.45, 0.84, 'g'); P.rc(0.55, 0.78, 0.6, 0.84, 'g');
  });

  /* ================= 17 Ente am Teich ================= */
  S('ente', 'Pato en el estanque', 'bauernhof', function (P, r) {
    var D = P.W >= 36, kind = P.pk(r, ['w', 'y', 'm']), sky = P.pk(r, ['c', 'c', 'p']), i, x,
      B0 = kind === 'm' ? 's' : kind, H0 = kind === 'm' ? 'd' : kind, W0 = kind === 'w' ? 's' : (kind === 'y' ? 'o' : 'n'),
      sch = kind === 'y' ? 'r' : 'o';
    P.bg(sky); P.ci(0.88, 0.12, 0.07, 'y'); if (D) P.cloud(0.5, 0.1, 0.6);
    if (P.W > 24) P.el(0.75, 0.5, 0.4, 0.12, 'd');
    P.rc(0, 0.48, 1, 0.58, 'g');
    P.rc(0, 0.56, 1, 1, 'b'); wellen(P, r, 0.6, 0.98, Math.round(3 * M(P)), 'c');
    /* Ente */
    P.pg([0.32, 0.66, 0.2, 0.5, 0.38, 0.58], B0);
    P.el(0.5, 0.68, 0.23, 0.135, B0);
    P.rc(0.61, 0.46, 0.7, 0.64, H0); P.ci(0.67, 0.42, 0.105, H0);
    if (kind === 'm') P.rc(0.61, 0.54, 0.7, 0.58, 'w');
    P.el(0.46, 0.68, 0.13, 0.07, W0);
    P.pg([0.75, 0.4, 0.9, 0.445, 0.75, 0.49], sch); P.dot(0.78, 0.44, sch);
    P.dot(0.69, 0.4, 'k'); if (D) P.ci(0.695, 0.4, 0.02, 'k');
    P.rc(0.24, 0.77, 0.78, 0.83, 'b'); P.ln(0.2, 0.78, 0.36, 0.78, 'c'); P.ln(0.62, 0.78, 0.82, 0.78, 'c');
    /* Schilf vorn links */
    for (i = 0; i < (D ? 4 : 2); i++) {
      x = D ? 0.05 + i * 0.055 : 0.03 + i * 0.1; P.ln(x, 0.98, x, 0.3 + (i % 2) * 0.1, 'd'); strich(P, x, 0.28 + (i % 2) * 0.1, x, 0.38 + (i % 2) * 0.1, 0.018, 'n');
    }
    if (D) { P.el(0.86, 0.9, 0.08, 0.035, 'd'); blume(P, 0.86, 0.88, 0.03, 'p', 'y'); P.ln(0.95, 0.98, 0.93, 0.5, 'd'); P.ln(0.97, 0.98, 0.99, 0.56, 'd'); }
  });

  /* ================= 18 Kuh auf der Weide ================= */
  S('kuh', 'Vaca en el prado', 'bauernhof', function (P, r) {
    var D = P.W >= 36, fl = P.pk(r, ['k', 'k', 'n']), sky = P.pk(r, ['c', 'c', 'p']), i;
    P.bg(sky); P.ci(0.88, 0.13, 0.08, 'y'); P.cloud(0.5, 0.13, 0.8);
    P.el(0.3, 0.62, 0.5, 0.14, 'd'); P.rc(0, 0.6, 1, 1, 'g');
    /* Zaun */
    if (D) { for (i = 0; i < 6; i++) P.rc(0.04 + i * 0.19, 0.5, 0.06 + i * 0.19, 0.66, 'n'); P.ln(0, 0.55, 1, 0.55, 'n'); P.ln(0, 0.61, 1, 0.61, 'n'); }
    /* Schwanz */
    P.ln(0.76, 0.44, 0.82, 0.62, 'w'); P.dot(0.82, 0.64, fl); P.dot(0.82, 0.62, 'w');
    /* Beine */
    P.rc(0.33, 0.62, 0.38, 0.88, 'w'); P.rc(0.42, 0.62, 0.47, 0.88, 'w'); P.rc(0.6, 0.62, 0.65, 0.88, 'w'); P.rc(0.69, 0.62, 0.74, 0.88, 'w');
    P.rc(0.33, 0.84, 0.38, 0.89, 'k'); P.rc(0.42, 0.84, 0.47, 0.89, 'k'); P.rc(0.6, 0.84, 0.65, 0.89, 'k'); P.rc(0.69, 0.84, 0.74, 0.89, 'k');
    /* Euter */
    P.el(0.56, 0.68, 0.055, 0.045, 'p');
    /* Rumpf */
    P.rc(0.3, 0.4, 0.76, 0.66, 'w'); P.el(0.3, 0.53, 0.04, 0.13, 'w'); P.el(0.76, 0.53, 0.03, 0.13, 'w');
    P.el(0.5, 0.46, 0.09, 0.07, fl); P.el(0.68, 0.56, 0.07, 0.08, fl); P.el(0.36, 0.6, 0.05, 0.05, fl);
    if (D) P.el(0.6, 0.42, 0.04, 0.025, fl);
    /* Kopf */
    P.pg([0.16, 0.3, 0.1, 0.24, 0.13, 0.34], 't'); P.pg([0.3, 0.3, 0.36, 0.24, 0.33, 0.34], 't');
    P.el(0.12, 0.38, 0.045, 0.035, fl); P.el(0.34, 0.38, 0.045, 0.035, fl);
    P.el(0.23, 0.42, 0.1, 0.13, 'w'); P.el(0.23, 0.53, 0.085, 0.06, 'p');
    P.el(0.27, 0.38, 0.045, 0.06, fl);
    P.dot(0.19, 0.4, 'k'); P.dot(0.27, 0.4, 'k');
    if (D) { P.dot(0.2, 0.53, 'k'); P.dot(0.26, 0.53, 'k'); P.ci(0.25, 0.62, 0.025, 'y'); punkte(P, r, 16, 0, 0.7, 1, 1, ['y', 'w', 'd']); }
    else punkte(P, r, 4, 0, 0.9, 1, 1, ['y', 'd']);
  });

  /* ================= 19 Traktor auf dem Feld ================= */
  S('traktor', 'Tractor en el campo', 'bauernhof', function (P, r) {
    var D = P.W >= 36, T = P.pk(r, ['r', 'g', 'b']), sky = P.pk(r, ['c', 'c', 'p']), i, a;
    P.bg(sky); P.ci(0.9, 0.12, 0.07, 'y'); P.cloud(0.78, 0.3, 0.7); if (D) P.cloud(0.1, 0.14, 0.6);
    P.el(0.8, 0.62, 0.5, 0.1, 'd');
    P.rc(0, 0.6, 1, 0.82, 'y');
    if (D) for (i = 0; i < P.W; i += 2) P.put(i, Math.floor(0.6 * P.H) - 1, 'y');
    P.rc(0, 0.8, 1, 1, 'n');
    if (D) { P.ln(0, 0.9, 1, 0.9, 'k'); P.ln(0, 0.97, 1, 0.97, 'k'); punkte(P, r, 12, 0, 0.84, 1, 1, ['y']); } else punkte(P, r, 4, 0, 0.9, 1, 1, ['y', 'k']);
    /* Auspuff + Rauch */
    P.rc(0.66, 0.28, 0.7, 0.48, 'k'); P.ci(0.64, 0.2, 0.04, 's'); P.ci(0.57, 0.13, 0.05, 's'); if (D) P.ci(0.48, 0.08, 0.045, 's');
    /* Aufbau */
    P.rc(0.44, 0.46, 0.84, 0.66, T); P.rc(0.8, 0.5, 0.86, 0.58, 's');
    P.rc(0.24, 0.24, 0.5, 0.64, T); P.rc(0.29, 0.29, 0.46, 0.46, 'w');
    P.rc(0.2, 0.2, 0.54, 0.26, 'k');
    if (D) { P.rc(0.44, 0.29, 0.46, 0.46, 'k'); P.ln(0.5, 0.56, 0.82, 0.56, 'k'); P.dot(0.85, 0.52, 'y'); P.rc(0.36, 0.38, 0.41, 0.46, 't'); P.ci(0.385, 0.35, 0.03, 't'); }
    /* Räder */
    P.ci(0.33, 0.7, 0.18, 'k'); P.ci(0.33, 0.7, 0.085, 'y');
    P.ci(0.75, 0.77, 0.105, 'k'); P.ci(0.75, 0.77, 0.04, 'y'); P.dot(0.75, 0.77, 'y');
    if (D) { P.ci(0.33, 0.7, 0.03, 'k'); for (i = 0; i < 8; i++) { a = i * TAU / 8; P.dot(0.33 + Math.cos(a) * 0.115, 0.7 + Math.sin(a) * 0.155, 's'); } }
  });

  /* ================= 20 Feuerwehrauto ================= */
  S('feuerwehr', 'Camión de bomberos', 'stadt', function (P, r) {
    var D = P.W >= 36, sky = P.pk(r, ['c', 'c', 'p']), i, j, hs = [[0, 0.24, 0.24], [0.24, 0.42, 0.34], [0.42, 0.68, 0.16], [0.68, 0.86, 0.3], [0.86, 1, 0.2]];
    P.bg(sky); if (D) P.cloud(0.3, 0.1, 0.5);
    /* Häuser */
    for (i = 0; i < hs.length; i++) {
      P.rc(hs[i][0], hs[i][2], hs[i][1], 0.8, 't'); if (D) { P.rc(hs[i][1] - 0.025, hs[i][2], hs[i][1], 0.8, 'n'); P.rc(hs[i][0], hs[i][2], hs[i][1], hs[i][2] + 0.025, 'n'); }
      for (j = 0; j < (D ? 3 : 2); j++) {
        P.rc(hs[i][0] + 0.04, hs[i][2] + 0.05 + j * (D ? 0.09 : 0.13), hs[i][0] + 0.09, hs[i][2] + 0.1 + j * (D ? 0.09 : 0.13), 'b');
        if (D) P.rc(hs[i][0] + 0.12, hs[i][2] + 0.05 + j * 0.09, hs[i][0] + 0.16, hs[i][2] + 0.1 + j * 0.09, 'b');
      }
    }
    P.rc(0, 0.8, 1, 1, 's'); P.rc(0, 0.78, 1, 0.82, 'w');
    for (i = 0; i < 4; i++) P.rc(0.04 + i * 0.26, 0.93, 0.16 + i * 0.26, 0.965, 'w');
    /* Leiter */
    P.rc(0.06, 0.36, 0.68, 0.42, 's'); P.rc(0.3, 0.4, 0.42, 0.47, 's');
    if (D) for (i = 0; i < 12; i++) P.rc(0.08 + i * 0.05, 0.37, 0.095 + i * 0.05, 0.41, 'k');
    /* Wagen */
    P.rc(0.08, 0.46, 0.72, 0.8, 'r'); P.rc(0.7, 0.52, 0.92, 0.8, 'r'); P.pg([0.7, 0.52, 0.86, 0.52, 0.92, 0.62, 0.7, 0.62], 'r');
    P.rc(0.74, 0.55, 0.88, 0.65, 'w'); if (D) P.rc(0.76, 0.56, 0.87, 0.64, 'c');
    P.rc(0.08, 0.66, 0.92, 0.7, 'y');
    P.rc(0.76, 0.45, 0.82, 0.52, 'b');
    P.rc(0.9, 0.72, 0.95, 0.8, 's'); P.dot(0.91, 0.69, 'y');
    if (D) { P.rc(0.14, 0.5, 0.3, 0.63, 's'); P.rc(0.34, 0.5, 0.5, 0.63, 's'); P.ci(0.6, 0.56, 0.05, 'y'); P.ci(0.6, 0.56, 0.025, 'k'); P.ln(0.7, 0.52, 0.7, 0.79, 'k'); }
    /* Räder */
    P.ci(0.25, 0.82, 0.09, 'k'); P.ci(0.76, 0.82, 0.09, 'k'); P.dot(0.25, 0.82, 's'); P.dot(0.76, 0.82, 's');
    if (D) { P.ci(0.25, 0.82, 0.04, 's'); P.ci(0.76, 0.82, 0.04, 's'); P.ci(0.4, 0.82, 0.09, 'k'); P.ci(0.4, 0.82, 0.04, 's'); }
  });

  /* ================= 21 U-Boot ================= */
  S('uboot', 'Submarino en inmersión', 'unterwasser', function (P, r) {
    var D = P.W >= 36, col = P.pk(r, ['y', 'r', 'o']), sh = col === 'y' ? 'o' : 'n', i, x;
    function tang(x, ch, h) { strich(P, x, 0.92, x + 0.03, 0.92 - h * 0.33, 0.014, ch); strich(P, x + 0.03, 0.92 - h * 0.33, x - 0.02, 0.92 - h * 0.66, 0.014, ch); strich(P, x - 0.02, 0.92 - h * 0.66, x + 0.02, 0.92 - h, 0.012, ch); }
    function fisch(x, y, s, ch) { P.el(x, y, 0.055 * s, 0.04 * s, ch); P.pg([x + 0.04 * s, y, x + 0.1 * s, y - 0.045 * s, x + 0.1 * s, y + 0.045 * s], ch); P.dot(x, y, ch); }
    P.bg('b'); P.rc(0, 0, 1, 0.08, 'c');
    if (D) { P.pg([0.2, 0.08, 0.3, 0.08, 0.14, 0.5, 0.06, 0.5], 'c'); P.pg([0.7, 0.08, 0.76, 0.08, 0.66, 0.36, 0.61, 0.36], 'c'); }
    P.rc(0, 0.88, 1, 1, 't'); P.el(0.2, 0.9, 0.3, 0.06, 't'); P.el(0.82, 0.92, 0.28, 0.08, 't');
    tang(0.08, 'd', 0.4); tang(0.92, 'd', 0.34); if (D) { tang(0.15, 'g', 0.26); tang(0.84, 'g', 0.22); }
    /* Schraube + Heck */
    P.pg([0.14, 0.46, 0.05, 0.32, 0.09, 0.46], 's'); P.pg([0.14, 0.48, 0.05, 0.62, 0.09, 0.48], 's'); P.rc(0.09, 0.43, 0.16, 0.51, 's');
    /* Rumpf */
    P.pg([0.14, 0.47, 0.26, 0.34, 0.26, 0.6], col);
    P.rc(0.4, 0.2, 0.57, 0.36, col); P.ln(0.5, 0.2, 0.5, 0.08, 'k'); P.ln(0.5, 0.08, 0.58, 0.08, 'k');
    P.el(0.52, 0.47, 0.34, 0.17, col); P.el(0.52, 0.57, 0.28, 0.06, sh);
    for (i = 0; i < 3; i++) { x = 0.36 + i * 0.16; P.ci(x, 0.44, 0.06, 'w'); P.ci(x, 0.44, 0.034, 'c'); P.dot(x, 0.44, 'c'); }
    if (D) { P.rc(0.44, 0.25, 0.53, 0.3, 'c'); P.dot(0.84, 0.46, 'w'); }
    /* Blasen */
    P.dot(0.06, 0.24, 'w'); P.dot(0.1, 0.16, 'w'); P.dot(0.66, 0.16, 'w');
    if (D) { P.ci(0.07, 0.24, 0.025, 'w'); P.ci(0.03, 0.14, 0.018, 'w'); P.ci(0.68, 0.12, 0.02, 'w'); punkte(P, r, 6, 0.6, 0.1, 0.95, 0.3, ['w']); }
    fisch(0.76, 0.76, 1, col === 'o' ? 'r' : 'o');
    if (D) { fisch(0.3, 0.8, 0.7, 'p'); fisch(0.9, 0.3, 0.6, 'y'); plus(P, 0.5, 0.94, 'p'); }
  });

  /* ================= 22 Vulkan ================= */
  S('vulkan', 'Volcán en erupción', 'abendhimmel', function (P, r) {
    var D = P.W >= 36, sky = P.pk(r, ['v', 'B', 'p']);
    P.bg(sky);
    if (sky === 'B') P.stars(r, Math.round(3 * M(P)), 0.3);
    /* Rauch */
    P.ci(0.52, 0.12, 0.1, 's'); P.ci(0.66, 0.08, 0.09, 's'); P.ci(0.4, 0.06, 0.08, 's'); P.ci(0.78, 0.15, 0.07, 's');
    if (D) { P.ci(0.88, 0.1, 0.05, 's'); P.ci(0.5, 0.1, 0.05, 'w'); P.ci(0.64, 0.05, 0.04, 'w'); }
    /* Feuer-Fontäne */
    P.pg([0.42, 0.32, 0.58, 0.32, 0.63, 0.12, 0.54, 0.2, 0.5, 0.08, 0.46, 0.2, 0.38, 0.13], 'o');
    P.pg([0.46, 0.32, 0.54, 0.32, 0.53, 0.2, 0.5, 0.15, 0.47, 0.2], 'y');
    punkte(P, r, Math.round(4 * M(P)), 0.28, 0.05, 0.72, 0.3, ['y', 'o', 'r']);
    /* Kegel */
    P.pg([-0.02, 0.9, 0.4, 0.3, 0.6, 0.3, 1.02, 0.9], 'n');
    P.pg([0.56, 0.3, 0.6, 0.3, 1.02, 0.9, 0.76, 0.9], 'k');
    P.el(0.5, 0.31, 0.1, 0.035, 'r');
    /* Lava */
    P.pg([0.42, 0.32, 0.49, 0.32, 0.43, 0.5, 0.47, 0.66, 0.36, 0.9, 0.26, 0.9, 0.38, 0.66, 0.34, 0.5], 'r');
    P.pg([0.52, 0.32, 0.58, 0.32, 0.68, 0.5, 0.64, 0.62, 0.74, 0.9, 0.66, 0.9, 0.57, 0.62, 0.6, 0.5], 'r');
    P.ln(0.455, 0.34, 0.39, 0.5, 'o'); P.ln(0.39, 0.5, 0.42, 0.66, 'o'); P.ln(0.42, 0.66, 0.32, 0.88, 'o');
    P.ln(0.55, 0.34, 0.64, 0.5, 'o'); P.ln(0.64, 0.5, 0.61, 0.62, 'o'); P.ln(0.61, 0.62, 0.7, 0.88, 'o');
    if (D) { P.ln(0.46, 0.36, 0.4, 0.5, 'y'); P.ln(0.55, 0.36, 0.63, 0.5, 'y'); }
    /* Dschungel vorn */
    P.el(0.08, 0.98, 0.3, 0.15, 'd'); P.el(0.9, 1, 0.34, 0.16, 'd'); P.el(0.5, 1.04, 0.4, 0.1, 'd');
    if (D) { P.el(0.14, 0.9, 0.1, 0.06, 'g'); P.el(0.84, 0.9, 0.1, 0.05, 'g'); P.el(0.5, 0.97, 0.14, 0.03, 'g'); }
  });

  /* ================= 23 Wasserfall ================= */
  S('wasserfall', 'Cascada', 'blaetter', function (P, r) {
    var D = P.W >= 36, i, x, y, n;
    P.bg('c'); P.cloud(0.2, 0.08, 0.7); P.ci(0.9, 0.08, 0.06, 'y');
    /* Felswand */
    P.rc(0, 0.26, 1, 0.82, 's'); P.rc(0, 0.2, 1, 0.28, 'g');
    P.rc(0.3, 0.26, 0.36, 0.82, 'B'); P.pg([0.64, 0.28, 0.72, 0.28, 0.66, 0.5, 0.64, 0.5], 'B');
    P.pg([0, 0.5, 0.2, 0.46, 0.24, 0.52, 0, 0.56], 'B'); P.pg([0.74, 0.62, 1, 0.58, 1, 0.64, 0.78, 0.67], 'B');
    if (D) { P.ln(0.06, 0.34, 0.24, 0.36, 'B'); P.ln(0.76, 0.4, 0.94, 0.38, 'B'); P.ln(0.08, 0.66, 0.26, 0.68, 'B'); P.ln(0.72, 0.76, 0.96, 0.74, 'B'); }
    tanne(P, 0.1, 0.24, 0.2, 'd'); tanne(P, 0.86, 0.24, 0.22, 'd'); if (D) { tanne(P, 0.22, 0.23, 0.14, 'd'); tanne(P, 0.74, 0.23, 0.13, 'd'); }
    /* Wasser */
    P.rc(0.36, 0.2, 0.64, 0.84, 'w');
    if (D) { n = 5; for (i = 0; i < n; i++) { x = 0.36 + (i + 0.5) * 0.28 / n; for (y = 0.22 + r() * 0.1; y < 0.7; y += 0.2 + r() * 0.12) P.ln(x, y, x, y + 0.1 + r() * 0.06, 'c'); } }
    else { P.ln(0.43, 0.3, 0.43, 0.52, 'c'); P.ln(0.57, 0.44, 0.57, 0.7, 'c'); }
    /* Becken */
    P.rc(0, 0.8, 1, 1, 'b'); P.el(0.5, 0.82, 0.24, 0.055, 'w'); wellen(P, r, 0.9, 0.99, Math.round(3 * M(P)), 'c');
    if (D) { P.ci(0.36, 0.8, 0.04, 'w'); P.ci(0.64, 0.8, 0.04, 'w'); }
    P.el(0.14, 0.92, 0.1, 0.06, 's'); P.el(0.86, 0.95, 0.12, 0.07, 's'); if (D) { P.el(0.12, 0.9, 0.06, 0.025, 'w'); P.el(0.84, 0.93, 0.07, 0.025, 'w'); }
    /* Büsche */
    P.el(0.03, 0.74, 0.14, 0.12, 'd'); P.el(0.98, 0.72, 0.12, 0.14, 'd'); P.el(0.1, 0.78, 0.07, 0.05, 'g'); P.el(0.92, 0.78, 0.06, 0.05, 'g');
  });

  /* ================= 24 Regenschirm im Regen ================= */
  S('regenschirm', 'Paraguas bajo la lluvia', 'stadt', function (P, r) {
    var D = P.W >= 36, U = P.pk(r, [['r', 'y'], ['v', 'p'], ['o', 'y'], ['r', 'w'], ['g', 'y']]), i, x, y, n, cx = 0.5, cy = 0.46, R = 0.42, hs = [[0, 0.2, 0.36], [0.2, 0.34, 0.5], [0.66, 0.82, 0.46], [0.82, 1, 0.3]];
    P.bg('s');
    for (i = 0; i < hs.length; i++) { P.rc(hs[i][0], hs[i][2], hs[i][1], 0.9, 'B'); P.rc(hs[i][0] + 0.05, hs[i][2] + 0.06, hs[i][0] + 0.1, hs[i][2] + 0.13, 'y'); if (D) { P.rc(hs[i][0] + 0.05, hs[i][2] + 0.2, hs[i][0] + 0.1, hs[i][2] + 0.27, 'y'); } }
    P.rc(0, 0.86, 1, 1, 'B'); P.el(0.3, 0.94, 0.2, 0.035, 'b'); P.el(0.78, 0.9, 0.12, 0.025, 'b');
    if (D) { P.ln(0.2, 0.94, 0.34, 0.94, 'c'); P.ln(0.72, 0.9, 0.8, 0.9, 'c'); }
    /* Regen */
    n = Math.round(14 * M(P) * M(P));
    for (i = 0; i < n; i++) { x = r(); y = r() * 0.84; if (Math.abs(x - cx) < 0.3 && y > cy - 0.04) continue; P.ln(x, y, x - 0.015, y + 0.06, 'b'); }
    /* Schirm */
    P.ln(cx, 0.02, cx, 0.08, 'B');
    kuppel(P, cx, cy, 0.4, R, D ? 5 : 3, U);
    /* Kind im Regenmantel */
    P.ln(0.56, cy, 0.56, 0.7, 'B'); P.ln(0.57, cy, 0.57, 0.7, 'B');
    P.rc(0.4, 0.82, 0.455, 0.92, U[0]); P.rc(0.48, 0.82, 0.535, 0.92, U[0]);
    P.pg([0.41, 0.62, 0.53, 0.62, 0.57, 0.84, 0.37, 0.84], 'y'); P.rc(0.52, 0.66, 0.58, 0.7, 'y');
    P.ci(0.47, 0.57, 0.065, 't'); P.rc(0.41, 0.5, 0.53, 0.54, 'y');
    if (D) { P.dot(0.455, 0.57, 'k'); P.dot(0.495, 0.57, 'k'); P.ln(0.47, 0.64, 0.47, 0.82, 'o'); }
  });

  /* ================= 25 Vogelhaus im Winter ================= */
  S('vogelhaus', 'Casita de pájaros en invierno', 'schnee', function (P, r) {
    var D = P.W >= 36, sky = P.pk(r, ['c', 'v', 'B']), vog = P.pk(r, ['r', 'o', 'b']);
    P.bg(sky);
    punkte(P, r, Math.round(6 * M(P) * M(P)), 0, 0, 1, 0.84, ['w']);
    tanne(P, 0.09, 0.9, 0.46, 'd', true); tanne(P, 0.93, 0.9, 0.36, 'd', true);
    P.el(0.5, 1.1, 0.95, 0.24, 'w');
    P.rc(0.47, 0.64, 0.53, 0.94, 'n');
    /* Haus */
    P.rc(0.3, 0.36, 0.7, 0.64, 't'); P.rc(0.63, 0.36, 0.7, 0.64, 'n');
    P.rc(0.2, 0.62, 0.88, 0.68, 'n'); P.rc(0.2, 0.6, 0.88, 0.635, 'w');
    P.pg([0.18, 0.4, 0.5, 0.12, 0.82, 0.4], 'r');
    P.pg([0.5, 0.06, 0.18, 0.34, 0.28, 0.36, 0.5, 0.18, 0.72, 0.36, 0.82, 0.34], 'w');
    P.ci(0.48, 0.47, 0.065, 'k'); P.dot(0.48, 0.47, 'k'); P.rc(0.43, 0.555, 0.53, 0.585, 'n');
    /* Vogel */
    P.pg([0.86, 0.5, 0.95, 0.44, 0.88, 0.56], 'k');
    P.el(0.8, 0.51, 0.065, 0.085, vog); P.el(0.83, 0.5, 0.035, 0.06, 's');
    P.ci(0.78, 0.4, 0.058, 'k'); P.dot(0.78, 0.4, 'k');
    P.dot(0.73, 0.41, 'y'); if (D) { P.pg([0.75, 0.39, 0.7, 0.41, 0.75, 0.43], 'y'); P.dot(0.775, 0.39, 'w'); P.ln(0.79, 0.59, 0.79, 0.61, 'k'); }
    if (D) { P.dot(0.3, 0.9, 's'); P.dot(0.33, 0.93, 's'); P.dot(0.66, 0.92, 's'); P.dot(0.7, 0.95, 's'); }
  });

  /* ================= 26 Gießkanne mit Blumen ================= */
  S('giesskanne', 'Regadera con flores', 'blumenwiese', function (P, r) {
    var D = P.W >= 36, K = P.pk(r, ['s', 'b', 'v']), sh = K === 's' ? 'k' : 'B', bl = [['r', 0.3, 0.24], ['y', 0.46, 0.14], ['p', 0.62, 0.25]], i;
    P.bg('c'); P.ci(0.9, 0.12, 0.07, 'y'); P.cloud(0.12, 0.14, 0.7);
    P.rc(0, 0.84, 1, 1, 'g'); if (D) { P.el(0.5, 0.92, 0.36, 0.03, 'd'); punkte(P, r, 10, 0, 0.86, 1, 1, ['d', 'w', 'y']); }
    /* Griff */
    P.el(0.26, 0.67, 0.12, 0.16, K); P.el(0.26, 0.67, 0.07, 0.105, 'c');
    /* Tülle */
    strich(P, 0.6, 0.78, 0.82, 0.53, 0.03, K); P.pg([0.77, 0.5, 0.86, 0.41, 0.93, 0.52, 0.84, 0.6], K);
    if (D) { P.dot(0.9, 0.46, sh); P.dot(0.87, 0.5, sh); P.dot(0.84, 0.46, sh); punkte(P, r, 5, 0.9, 0.56, 0.99, 0.8, ['b']); }
    /* Stiele */
    P.ln(0.38, 0.5, bl[0][1], bl[0][2], 'd'); P.ln(0.47, 0.5, bl[1][1], bl[1][2], 'd'); P.ln(0.56, 0.5, bl[2][1], bl[2][2], 'd');
    P.el(0.39, 0.4, 0.05, 0.03, 'd'); P.el(0.54, 0.38, 0.05, 0.03, 'd');
    /* Blüten */
    for (i = 0; i < 3; i++) {
      P.el(bl[i][1], bl[i][2], 0.065, 0.085, bl[i][0]);
      if (D) { P.pg([bl[i][1] - 0.03, bl[i][2] - 0.1, bl[i][1], bl[i][2] - 0.03, bl[i][1] + 0.03, bl[i][2] - 0.1], 'c'); P.pg([bl[i][1] - 0.065, bl[i][2] - 0.02, bl[i][1] - 0.065, bl[i][2] - 0.11, bl[i][1] - 0.03, bl[i][2] - 0.03], bl[i][0]); P.pg([bl[i][1] + 0.065, bl[i][2] - 0.02, bl[i][1] + 0.065, bl[i][2] - 0.11, bl[i][1] + 0.03, bl[i][2] - 0.03], bl[i][0]); }
    }
    /* Kanne */
    P.pg([0.3, 0.5, 0.66, 0.5, 0.63, 0.9, 0.33, 0.9], K);
    P.pg([0.59, 0.5, 0.66, 0.5, 0.63, 0.9, 0.575, 0.9], sh);
    P.rc(0.28, 0.47, 0.68, 0.535, sh);
    if (D) { P.ln(0.34, 0.6, 0.35, 0.84, 'w'); P.ci(0.47, 0.7, 0.05, 'w'); P.ci(0.47, 0.7, 0.025, 'y'); }
  });

  /* ================= 27 Kaffeetasse mit Dampf ================= */
  S('kaffeetasse', 'Taza de café humeante', 'kueche', function (P, r) {
    var D = P.W >= 36, wall = P.pk(r, ['v', 'p', 'c', 'o']), C = P.pk(r, ['r', 'b', 'g']), sh = C === 'g' ? 'd' : (C === 'r' ? 'n' : 'B'), i, k, sx, y, x0, x1;
    P.bg(wall); P.rc(0, 0.8, 1, 1, 'n'); if (D) { P.ln(0, 0.8, 1, 0.8, 't'); P.ln(0.1, 0.92, 0.4, 0.92, 'k'); P.ln(0.6, 0.96, 0.9, 0.96, 'k'); }
    /* Dampf */
    for (i = 0; i < 3; i++) {
      sx = 0.4 + i * 0.1;
      for (k = 0; k < 4; k++) { y = 0.32 - k * 0.07; x0 = sx + ((k + i) % 2 ? 0.025 : -0.025); x1 = sx + ((k + i) % 2 ? -0.025 : 0.025); if (i === 1 || k < 3) P.ln(x0, y, x1, y - 0.07, 'w'); }
    }
    /* Untertasse */
    P.el(0.5, 0.87, 0.38, 0.055, 's'); P.el(0.5, 0.85, 0.38, 0.05, 'w');
    /* Henkel */
    P.el(0.76, 0.56, 0.13, 0.14, C); P.el(0.76, 0.56, 0.07, 0.08, wall);
    /* Tasse */
    P.rc(0.29, 0.4, 0.71, 0.66, C); P.el(0.5, 0.66, 0.21, 0.17, C);
    P.rc(0.64, 0.42, 0.71, 0.66, sh); P.el(0.6, 0.72, 0.1, 0.1, sh); P.el(0.55, 0.69, 0.11, 0.13, C);
    P.el(0.5, 0.4, 0.21, 0.05, C === 'w' ? 's' : 'w'); P.el(0.5, 0.4, 0.175, 0.035, 'k');
    if (D) { P.el(0.46, 0.395, 0.06, 0.012, 'n'); P.pg([0.38, 0.54, 0.44, 0.5, 0.5, 0.54, 0.44, 0.64], C === 'r' ? 'w' : 'r'); P.ci(0.41, 0.53, 0.03, C === 'r' ? 'w' : 'r'); P.ci(0.47, 0.53, 0.03, C === 'r' ? 'w' : 'r'); }
    /* Keks */
    P.el(0.84, 0.82, 0.06, 0.04, 't'); if (D) { P.dot(0.82, 0.81, 'n'); P.dot(0.86, 0.83, 'n'); }
  });

  /* ================= 28 Geburtstagstorte mit Kerzen ================= */
  S('torte', 'Pastel de cumpleaños con velas', 'fest', function (P, r) {
    var D = P.W >= 36, bgc = P.pk(r, ['c', 'v', 'y']), C1 = P.pk(r, ['p', 'n', 'w']), I = C1 === 'w' ? 'p' : 'w', i, x, kc = ['b', 'g', 'b'], n;
    P.bg(bgc);
    punkte(P, r, Math.round(4 * M(P) * M(P)), 0, 0, 1, 0.8, bgc === 'y' ? ['r', 'b', 'p'] : ['y', 'r', 'w']);
    if (D) { for (i = 0; i < 7; i++) P.pg([0.02 + i * 0.14, 0.02, 0.14 + i * 0.14, 0.02, 0.08 + i * 0.14, 0.12], ['r', 'y', 'b', 'g', 'p'][i % 5]); }
    P.rc(0, 0.88, 1, 1, 't');
    P.el(0.5, 0.88, 0.44, 0.05, 's'); P.el(0.5, 0.865, 0.44, 0.045, 'w');
    /* unten */
    P.rc(0.15, 0.58, 0.85, 0.86, C1); P.rc(0.78, 0.62, 0.85, 0.86, C1 === 'p' ? 'r' : (C1 === 'n' ? 'k' : 's'));
    P.rc(0.15, 0.54, 0.85, 0.62, I);
    for (i = 0; i < 7; i++) { x = 0.15 + i * 0.1; P.rc(x, 0.6, x + 0.05, i % 2 ? 0.66 : 0.7, I); }
    P.rc(0.15, 0.76, 0.85, 0.8, C1 === 'n' ? 'p' : 'r');
    /* oben */
    P.rc(0.28, 0.34, 0.72, 0.54, C1); P.rc(0.67, 0.38, 0.72, 0.54, C1 === 'p' ? 'r' : (C1 === 'n' ? 'k' : 's'));
    P.rc(0.28, 0.3, 0.72, 0.38, I);
    for (i = 0; i < 4; i++) { x = 0.3 + i * 0.11; P.rc(x, 0.36, x + 0.05, i % 2 ? 0.42 : 0.45, I); }
    P.ci(0.2, 0.51, 0.04, 'r'); P.ci(0.8, 0.51, 0.04, 'r'); P.dot(0.2, 0.51, 'r'); P.dot(0.8, 0.51, 'r');
    if (D) { P.ci(0.5, 0.82, 0.02, 'y'); for (i = 0; i < 6; i++) P.dot(0.2 + i * 0.12, 0.72, 'y'); }
    /* Kerzen */
    n = 3;
    for (i = 0; i < n; i++) {
      x = 0.38 + i * 0.12; P.rc(x - 0.02, 0.17, x + 0.02, 0.31, kc[i]); P.ln(x, 0.18, x, 0.3, kc[i]);
      P.dot(x, 0.12, 'y'); if (D) { P.el(x, 0.11, 0.02, 0.04, 'y'); P.dot(x, 0.07, 'o'); P.dot(x, 0.13, 'o'); }
    }
  });

  /* ================= 29 Pizza ================= */
  S('pizza', 'Pizza recién horneada', 'holztisch', function (P, r) {
    var D = P.W >= 36, tb = P.pk(r, ['n', 'B', 'd']), i, a, q, a0 = 5.25, a1 = 5.95, am = (a0 + a1) / 2, ox = Math.cos(am) * 0.1 * 0.75, oy = Math.sin(am) * 0.1,
      sal = [[0.5, 0.18], [1.6, 0.26], [2.7, 0.2], [3.6, 0.28], [4.5, 0.16], [0.2, 0.3], [2.1, 0.08], [5.0, 0.3]];
    P.bg(tb);
    if (D && tb === 'n') { P.ln(0, 0.2, 1, 0.2, 'k'); P.ln(0, 0.5, 1, 0.5, 'k'); P.ln(0, 0.8, 1, 0.8, 'k'); }
    if (tb !== 'n') { P.ci(0.5, 0.5, 0.49, 'n'); }
    P.ci(0.5, 0.5, 0.46, 't'); P.ci(0.5, 0.5, 0.405, 'o'); P.ci(0.5, 0.5, 0.38, 'y');
    if (D) for (i = 0; i < 4; i++) { a = am + i * PI / 4; P.ln(0.5 - Math.cos(a) * 0.3, 0.5 - Math.sin(a) * 0.4, 0.5 + Math.cos(a) * 0.3, 0.5 + Math.sin(a) * 0.4, 'o'); }
    for (i = 0; i < sal.length; i++) { a = sal[i][0]; q = sal[i][1]; P.ci(0.5 + Math.cos(a) * q * 0.75, 0.5 + Math.sin(a) * q, 0.062, 'r'); }
    for (i = 0; i < 7; i++) { a = 0.9 + i * 0.9; q = 0.14 + (i % 3) * 0.08; if (D) P.ci(0.5 + Math.cos(a) * q * 0.75, 0.5 + Math.sin(a) * q, 0.026, 'k'); else if (i < 5) P.dot(0.5 + Math.cos(a) * q * 0.75, 0.5 + Math.sin(a) * q, 'k'); }
    for (i = 0; i < (D ? 6 : 3); i++) { a = 0.3 + i * 1.05; q = 0.2 + (i % 2) * 0.1; P.el(0.5 + Math.cos(a) * q * 0.75, 0.5 + Math.sin(a) * q, 0.035, 0.025, 'g'); P.dot(0.5 + Math.cos(a) * q * 0.75, 0.5 + Math.sin(a) * q, 'g'); }
    if (D) for (i = 0; i < 5; i++) { a = 1.3 + i * 1.2; q = 0.31; P.ci(0.5 + Math.cos(a) * q * 0.75, 0.5 + Math.sin(a) * q, 0.03, 'w'); }
    /* ein Stück ist herausgezogen */
    sektor(P, 0.5, 0.5, 0.5, a0 - 0.06, a1 + 0.06, tb === 'n' ? 'n' : 'n');
    sektor(P, 0.5 + ox, 0.5 + oy, 0.46, a0, a1, 't'); sektor(P, 0.5 + ox, 0.5 + oy, 0.405, a0, a1, 'o'); sektor(P, 0.5 + ox, 0.5 + oy, 0.38, a0, a1, 'y');
    P.ci(0.5 + ox + Math.cos(am) * 0.24 * 0.75, 0.5 + oy + Math.sin(am) * 0.24, 0.055, 'r'); P.dot(0.5 + ox + Math.cos(am) * 0.24 * 0.75, 0.5 + oy + Math.sin(am) * 0.24, 'r');
    if (D) P.dot(0.5 + ox + Math.cos(am) * 0.12 * 0.75, 0.5 + oy + Math.sin(am) * 0.12, 'g');
  });

  /* ================= 30 Erdbeeren im Korb ================= */
  S('erdbeeren', 'Cesta de fresas', 'picknick', function (P, r) {
    var D = P.W >= 36, B0 = P.pk(r, ['c', 'g', 'y']), x, y, bs = P.W / 10, y0 = Math.round(0.84 * P.H), i,
      bp = [[0.3, 0.44, 1], [0.5, 0.34, 1.1], [0.7, 0.44, 1], [0.4, 0.46, 1], [0.6, 0.46, 1]];
    function beere(x, y, s) {
      P.el(x, y - 0.01 * s, 0.075 * s, 0.07 * s, 'r'); P.pg([x - 0.075 * s, y, x + 0.075 * s, y, x, y + 0.14 * s], 'r');
      P.rc(x - 0.045 * s, y - 0.085 * s, x + 0.045 * s, y - 0.05 * s, 'd'); P.dot(x, y - 0.075 * s, 'd');
      if (D) { P.dot(x - 0.03 * s, y, 'y'); P.dot(x + 0.03 * s, y + 0.01 * s, 'y'); P.dot(x, y + 0.06 * s, 'y'); P.dot(x, y - 0.11 * s, 'd'); }
    }
    P.bg(B0);
    if (B0 === 'c') { P.cloud(0.14, 0.14, 0.7); P.rc(0, 0.7, 1, 0.86, 'g'); }
    /* Decke */
    for (y = y0; y < P.H; y++) for (x = 0; x < P.W; x++) P.put(x, y, (Math.floor(x / bs) + Math.floor((y - y0) / bs)) % 2 ? 'p' : 'w');
    /* Henkel */
    P.el(0.5, 0.5, 0.31, 0.4, 'n'); P.el(0.5, 0.52, 0.25, 0.35, B0);
    /* Beeren */
    for (i = 0; i < bp.length; i++) beere(bp[i][0], bp[i][1], bp[i][2] * 1.15);
    /* Korb */
    P.pg([0.18, 0.58, 0.82, 0.58, 0.74, 0.88, 0.26, 0.88], 'n');
    P.rc(0.16, 0.56, 0.84, 0.625, 't');
    P.ln(0.22, 0.7, 0.78, 0.7, 't'); P.ln(0.25, 0.8, 0.75, 0.8, 't');
    if (D) { for (i = 0; i < 9; i++) P.ln(0.24 + i * 0.065, 0.63, 0.27 + i * 0.058, 0.87, 'k'); P.ln(0.23, 0.75, 0.77, 0.75, 't'); }
    P.pg([0.7, 0.625, 0.82, 0.625, 0.74, 0.88, 0.68, 0.88], 'k');
    if (D) { beere(0.1, 0.82, 0.8); beere(0.92, 0.84, 0.9); }
  });

  /* ================= 31 Wassermelone am Strand ================= */
  S('melone', 'Sandía en la playa', 'strand', function (P, r) {
    var D = P.W >= 36, i, a, q, cx = 0.44, cy = 0.5, t = 0.12, ball = P.pk(r, [['r', 'b'], ['o', 'v'], ['p', 'b']]),
      sd = [[0.6, 0.2], [1.2, 0.12], [1.7, 0.24], [2.3, 0.14], [2.8, 0.24], [1.0, 0.28], [2.0, 0.3], [0.4, 0.3], [1.5, 0.06], [2.6, 0.08]];
    P.bg('c'); P.ci(0.88, 0.12, 0.07, 'y'); P.cloud(0.2, 0.12, 0.8);
    P.rc(0, 0.3, 1, 0.46, 'b'); P.rc(0, 0.44, 1, 0.48, 'w'); P.rc(0, 0.47, 1, 1, 't');
    if (D) { wellen(P, r, 0.33, 0.42, 5, 'c'); P.pg([0.7, 0.28, 0.8, 0.28, 0.78, 0.32, 0.72, 0.32], 'r'); P.pg([0.75, 0.16, 0.75, 0.27, 0.8, 0.27], 'w'); punkte(P, r, 12, 0, 0.5, 1, 1, ['w', 'o']); }
    /* Ball */
    P.ci(0.86, 0.7, 0.11, 'w'); sektor(P, 0.86, 0.7, 0.11, 0.2, 2.2, ball[0]); sektor(P, 0.86, 0.7, 0.11, 3.3, 5.3, ball[1]);
    /* Melonenstück */
    if (D) P.el(cx + 0.03, 0.94, 0.28, 0.025, 'o');
    sektor(P, cx, cy, 0.43, t, PI + t, 'd'); sektor(P, cx, cy, 0.375, t, PI + t, 'w'); sektor(P, cx, cy, 0.34, t, PI + t, 'r');
    for (i = 0; i < (D ? 10 : 6); i++) {
      a = sd[i][0] + t; q = sd[i][1];
      if (D) P.el(cx + Math.cos(a) * q * 0.75, cy + Math.sin(a) * q, 0.012, 0.022, 'k'); P.dot(cx + Math.cos(a) * q * 0.75, cy + Math.sin(a) * q, 'k');
    }
    if (D) { plus(P, 0.1, 0.86, 'o'); P.dot(0.9, 0.92, 'p'); }
  });

  /* ================= 32 Gitarre ================= */
  S('gitarre', 'Guitarra con música', 'musik', function (P, r) {
    var D = P.W >= 36, bgc = P.pk(r, ['B', 'v', 'b']), pr = P.pk(r, [['o', 'n'], ['r', 'k'], ['y', 'o']]), top = pr[0], side = pr[1], i;
    P.bg(bgc); P.ci(0.42, 0.56, 0.5, bgc === 'B' ? 'b' : (bgc === 'v' ? 'p' : 'c'));
    /* Hals + Kopf */
    strich(P, 0.52, 0.44, 0.84, 0.14, 0.03, 'k');
    P.pg([0.8, 0.12, 0.88, 0.02, 0.97, 0.08, 0.88, 0.2], side); P.dot(0.88, 0.1, side);
    if (D) { P.dot(0.84, 0.06, 'w'); P.dot(0.88, 0.03, 'w'); P.dot(0.93, 0.14, 'w'); P.dot(0.96, 0.1, 'w'); for (i = 0; i < 5; i++) P.dot(0.57 + i * 0.055, 0.4 - i * 0.052, 's'); }
    /* Korpus */
    P.ci(0.33, 0.68, 0.245, side); P.ci(0.48, 0.5, 0.18, side);
    P.ci(0.33, 0.67, 0.21, top); P.ci(0.475, 0.495, 0.15, top);
    P.ci(0.42, 0.56, 0.065, 'k');
    P.pg([0.22, 0.72, 0.28, 0.8, 0.32, 0.77, 0.26, 0.69], 'k');
    /* Saiten */
    P.ln(0.27, 0.74, 0.88, 0.1, 'w');
    if (D) { P.ln(0.255, 0.725, 0.865, 0.085, 'w'); P.ln(0.285, 0.755, 0.895, 0.115, 'w'); }
    /* Noten */
    note(P, 0.74, 0.62, 'y'); note(P, 0.1, 0.3, 'y');
    if (D) { note(P, 0.86, 0.84, 'w'); note(P, 0.2, 0.2, 'w'); plus(P, 0.62, 0.86, 'y'); plus(P, 0.3, 0.08, 'y'); }
  });

  /* ================= 33 DJ-Pult ================= */
  S('djpult', 'Mesa de DJ con platos', 'musik', function (P, r) {
    var D = P.W >= 36, bgc = P.pk(r, ['v', 'B', 'p']), l2 = P.pk(r, ['y', 'b', 'g']), i, h, kn = ['r', 'y', 'g'];
    P.bg(bgc);
    for (i = 0; i < 10; i++) { h = 0.05 + r() * 0.13; P.rc(0.04 + i * 0.094, 0.2 - h, 0.04 + i * 0.094 + 0.062, 0.2, h > 0.13 ? 'r' : 'y'); }
    P.rc(0.02, 0.22, 0.98, 0.94, 's'); P.rc(0.02, 0.88, 0.98, 0.94, 'k');
    /* Plattenteller */
    P.ci(0.23, 0.55, 0.27, 'k'); P.ci(0.77, 0.55, 0.27, 'k');
    if (D) { bogen(P, 0.23, 0.55, 0.16, 0.213, 0, TAU, 's'); bogen(P, 0.77, 0.55, 0.16, 0.213, 0, TAU, 's'); bogen(P, 0.23, 0.55, 0.115, 0.153, 3.4, 5, 'w'); bogen(P, 0.77, 0.55, 0.115, 0.153, 3.4, 5, 'w'); }
    P.ci(0.23, 0.55, 0.095, 'r'); P.ci(0.77, 0.55, 0.095, l2); P.dot(0.23, 0.55, 'w'); P.dot(0.77, 0.55, 'w');
    /* Mischpult */
    P.rc(0.44, 0.26, 0.56, 0.86, 'B');
    P.ln(0.47, 0.52, 0.47, 0.8, 'w'); P.ln(0.535, 0.52, 0.535, 0.8, 'w');
    P.dot(0.47, 0.6 + r() * 0.16, 'r'); P.dot(0.535, 0.56 + r() * 0.2, 'r');
    P.dot(0.47, 0.32, kn[0]); P.dot(0.535, 0.32, kn[1]); P.dot(0.47, 0.42, kn[1]); P.dot(0.535, 0.42, kn[0]);
    if (D) { P.ci(0.475, 0.32, 0.022, 'r'); P.ci(0.535, 0.32, 0.022, 'y'); P.ci(0.475, 0.42, 0.022, 'y'); P.ci(0.535, 0.42, 0.022, 'g'); }
    /* Tonarme */
    P.ln(0.4, 0.28, 0.31, 0.46, 'w'); P.ln(0.94, 0.28, 0.85, 0.46, 'w'); P.dot(0.4, 0.28, 'k'); P.dot(0.94, 0.28, 'k');
    if (D) { P.ci(0.4, 0.28, 0.03, 'k'); P.ci(0.94, 0.28, 0.03, 'k'); P.rc(0.06, 0.82, 0.14, 0.86, 'g'); P.rc(0.86, 0.82, 0.94, 0.86, 'r'); }
  });

  /* ================= 34 Kopfhörer ================= */
  S('kopfhoerer', 'Auriculares', 'musik', function (P, r) {
    /* Nachtschicht 08.12.: neu gezeichnet – vorher sah der Bügel mit dem quer laufenden Kabel wie ein geschlossener Ring aus
       und die Hörmuscheln waren flache Flecken. Jetzt: Bügel mit Polster, Muscheln mit Umriss und Schatten, Ohrpolster, Glanz,
       das Kabel läuft unten aus dem Bild. */
    var hf = AgBild.helfer, D = P.W >= 36, bgc = P.pk(r, ['y', 'p', 'c', 'v']), C = P.pk(r, ['r', 'b', 'o', 'g']), nc = bgc === 'v' ? 'w' : 'B', i, m;
    var Cd = hf.dunkel[C] || 'k'; if (Cd === nc) Cd = 'k';
    P.bg(bgc);
    if (D) { for (i = 0; i < 3; i++) { bogen(P, 0.02, 0.62, 0.03 + i * 0.03, 0.08 + i * 0.07, -1, 1, 'w'); bogen(P, 0.98, 0.62, 0.03 + i * 0.03, 0.08 + i * 0.07, PI - 1, PI + 1, 'w'); } }
    /* Bügel: dunkler Bogen, oben ein Polster in der Hörerfarbe */
    P.el(0.5, 0.54, 0.36, 0.46, 'k'); P.el(0.5, 0.57, 0.29, 0.4, bgc); P.rc(0, 0.5, 1, 1, bgc);
    m = hf.figur(P, 'k', function () { P.el(0.5, 0.11, 0.15, 0.045, C); });
    P.dot(0.42, 0.09, 'w');
    /* Gelenke zwischen Bügel und Muscheln */
    P.rc(0.15, 0.42, 0.19, 0.5, 'k'); P.rc(0.81, 0.42, 0.85, 0.5, 'k');
    /* Muscheln mit Umriss, Schatten rechts unten, graues Ohrpolster zur Mitte hin, Glanzpunkt links oben */
    m = hf.figur(P, 'k', function () { P.el(0.17, 0.67, 0.1, 0.2, C); P.el(0.83, 0.67, 0.1, 0.2, C); });
    hf.schatten(P, m, C, Cd, 1, 'x');
    P.el(0.27, 0.67, 0.04, 0.15, 's'); P.el(0.73, 0.67, 0.04, 0.15, 's');
    P.dot(0.12, 0.57, 'w'); P.dot(0.78, 0.57, 'w'); if (D) { P.dot(0.12, 0.61, 'w'); P.dot(0.78, 0.61, 'w'); }
    /* Kabel vom linken Hörer nach unten aus dem Bild */
    strich(P, 0.17, 0.87, 0.21, 0.94, 0, 'k'); strich(P, 0.21, 0.94, 0.22, 1, 0, 'k');
    /* Noten */
    note(P, 0.42, 0.62, nc); note(P, 0.57, 0.5, nc);
    if (D) { note(P, 0.5, 0.85, nc); plus(P, 0.62, 0.74, 'w'); plus(P, 0.36, 0.34, 'w'); }
  });

  /* ================= 35 Zelt mit Lagerfeuer ================= */
  S('zelt', 'Tienda de campaña con fogata', 'abendhimmel', function (P, r) {
    var D = P.W >= 36, T = P.pk(r, ['o', 'r', 'y', 'g']), sh = T === 'o' ? 'n' : (T === 'r' ? 'n' : (T === 'y' ? 'o' : 'd')), fx = 0.8;
    P.bg('B'); P.stars(r, Math.round(6 * M(P)), 0.45);
    P.ci(0.84, 0.15, 0.085, 'w'); P.ci(0.88, 0.13, 0.07, 'B');
    tanne(P, 0.06, 0.82, 0.56, 'k'); tanne(P, 0.94, 0.8, 0.46, 'k'); if (D) { tanne(P, 0.2, 0.8, 0.36, 'k'); tanne(P, 0.74, 0.78, 0.3, 'k'); }
    P.el(0.5, 1.1, 0.95, 0.34, 'd');
    /* Zelt */
    P.pg([0.32, 0.34, 0.66, 0.44, 0.72, 0.84, 0.5, 0.86], sh);
    P.pg([0.1, 0.86, 0.32, 0.34, 0.54, 0.86], T);
    P.pg([0.32, 0.5, 0.42, 0.86, 0.22, 0.86], 'k');
    P.ln(0.32, 0.26, 0.32, 0.34, 'k');
    if (D) { P.ln(0.1, 0.86, 0.04, 0.9, 'w'); P.ln(0.72, 0.84, 0.78, 0.9, 'w'); P.pg([0.32, 0.5, 0.36, 0.64, 0.3, 0.86, 0.22, 0.86], T); }
    /* Feuer */
    strich(P, fx - 0.09, 0.92, fx + 0.09, 0.86, 0.016, 'n'); strich(P, fx - 0.09, 0.86, fx + 0.09, 0.92, 0.016, 'n');
    P.pg([fx - 0.075, 0.88, fx - 0.03, 0.62, fx, 0.74, fx + 0.035, 0.58, fx + 0.08, 0.88], 'r');
    P.pg([fx - 0.045, 0.88, fx - 0.015, 0.72, fx + 0.01, 0.78, fx + 0.03, 0.7, fx + 0.05, 0.88], 'o');
    P.pg([fx - 0.02, 0.88, fx + 0.005, 0.79, fx + 0.03, 0.88], 'y'); P.dot(fx, 0.84, 'y');
    P.dot(fx - 0.04, 0.52, 'y'); P.dot(fx + 0.05, 0.46, 'o'); if (D) { P.dot(fx, 0.42, 'y'); P.dot(fx + 0.08, 0.56, 'y'); P.dot(fx - 0.08, 0.6, 'o'); }
  });

  /* ================= 36 Mond mit Sternen ================= */
  S('mond', 'Luna con estrellas', 'weltall', function (P, r) {
    var D = P.W >= 36, mc = P.pk(r, ['y', 'y', 'w']), pl = P.pk(r, ['o', 'r', 'g']), i;
    P.bg('B');
    punkte(P, r, Math.round(5 * M(P) * M(P)), 0, 0, 1, 0.8, ['w', 'y', 'w']);
    plus(P, 0.62, 0.3, 'w'); plus(P, 0.78, 0.6, 'y'); plus(P, 0.08, 0.14, 'w'); if (D) { plus(P, 0.56, 0.62, 'y'); plus(P, 0.92, 0.42, 'w'); plus(P, 0.1, 0.7, 'y'); }
    /* Planet */
    P.ci(0.84, 0.18, 0.075, pl); P.ln(0.73, 0.22, 0.95, 0.14, 'p'); if (D) { P.ln(0.74, 0.235, 0.96, 0.155, 'p'); P.ci(0.84, 0.16, 0.05, pl); }
    /* Sichel */
    P.ci(0.4, 0.44, 0.36, mc); P.ci(0.535, 0.37, 0.3, 'B');
    P.dot(0.25, 0.54, 'p'); if (D) { P.ci(0.25, 0.55, 0.03, 'p'); P.ln(0.26, 0.42, 0.31, 0.43, 'k'); P.dot(0.285, 0.44, 'k'); P.ln(0.3, 0.6, 0.35, 0.63, 'k'); }
    if (D) { P.ln(0.6, 0.06, 0.48, 0.12, 'w'); P.dot(0.6, 0.06, 'y'); }
    /* Wolken */
    P.el(0.36, 0.92, 0.22, 0.08, 'b'); P.el(0.7, 0.9, 0.2, 0.07, 'b');
    P.el(0.16, 0.98, 0.26, 0.1, 'v'); P.el(0.5, 1.02, 0.3, 0.12, 'v'); P.el(0.86, 0.97, 0.24, 0.1, 'v');
    if (D) { P.el(0.12, 0.92, 0.1, 0.03, 'p'); P.el(0.84, 0.91, 0.1, 0.03, 'p'); }
  });

  /* ================= 37 Sonnenblume ================= */
  S('sonnenblume', 'Girasol', 'blumenwiese', function (P, r) {
    var D = P.W >= 36, sky = P.pk(r, ['c', 'c', 'b']), i, a, cx = 0.5, cy = 0.38, x;
    P.bg(sky); P.cloud(0.14, 0.14, 0.8); if (D) P.cloud(0.86, 0.22, 0.6);
    P.el(0.3, 0.84, 0.5, 0.1, 'd'); P.rc(0, 0.82, 1, 1, 'g');
    /* kleine Sonnenblumen hinten */
    for (i = 0; i < (D ? 8 : 4); i++) {
      x = (D ? 0.06 + i * 0.125 : 0.1 + i * 0.26); if (Math.abs(x - 0.5) < 0.1) continue;
      P.ln(x, 0.86, x, 0.98, 'd'); if (D) { P.ci(x, 0.84, 0.045, 'y'); P.ci(x, 0.84, 0.02, 'n'); } else { plus(P, x, 0.86, 'y'); P.dot(x, 0.86, 'n'); }
    }
    /* Stiel + Blätter */
    P.rc(0.47, 0.6, 0.53, 1, 'd');
    P.pg([0.5, 0.82, 0.3, 0.68, 0.24, 0.78, 0.36, 0.84], 'd'); P.pg([0.5, 0.9, 0.7, 0.74, 0.78, 0.84, 0.64, 0.9], 'd');
    if (D) { P.ln(0.48, 0.82, 0.3, 0.74, 'g'); P.ln(0.52, 0.9, 0.72, 0.8, 'g'); }
    /* Blüte */
    for (i = 0; i < 14; i++) { a = i * TAU / 14; P.ci(cx + Math.cos(a) * 0.25 * 0.75, cy + Math.sin(a) * 0.25, 0.075, 'y'); }
    P.ci(cx, cy, 0.25, 'y');
    for (i = 0; i < 12; i++) { a = (i + 0.5) * TAU / 12; P.ci(cx + Math.cos(a) * 0.185 * 0.75, cy + Math.sin(a) * 0.185, 0.045, 'o'); }
    P.ci(cx, cy, 0.165, 'n');
    if (D) { for (i = 0; i < 18; i++) { a = i * 2.4; P.dot(cx + Math.cos(a) * (0.02 + i * 0.007) * 0.75, cy + Math.sin(a) * (0.02 + i * 0.007), 'k'); } }
    else { P.dot(0.47, 0.36, 'k'); P.dot(0.53, 0.4, 'k'); P.dot(0.48, 0.44, 'k'); }
  });

  /* ================= 38 Kirschbaum in Blüte ================= */
  S('kirschbaum', 'Cerezo en flor', 'pastellhimmel', function (P, r) {
    var D = P.W >= 36, sky = P.pk(r, ['c', 'c', 'v']);
    P.bg(sky); P.ci(0.1, 0.13, 0.07, 'y'); if (D) P.cloud(0.86, 0.12, 0.6);
    P.el(0.85, 0.84, 0.4, 0.12, 'd'); P.el(0.4, 1.12, 1, 0.34, 'g');
    /* Stamm */
    P.pg([0.43, 0.9, 0.57, 0.9, 0.54, 0.6, 0.46, 0.6], 'n'); P.pg([0.52, 0.6, 0.54, 0.6, 0.57, 0.9, 0.53, 0.9], 'k');
    strich(P, 0.5, 0.64, 0.3, 0.42, 0.024, 'n'); strich(P, 0.5, 0.64, 0.7, 0.42, 0.024, 'n'); strich(P, 0.5, 0.62, 0.5, 0.36, 0.028, 'n');
    /* Krone */
    P.ci(0.29, 0.38, 0.18, 'p'); P.ci(0.5, 0.26, 0.21, 'p'); P.ci(0.71, 0.38, 0.18, 'p'); P.ci(0.4, 0.46, 0.12, 'p'); P.ci(0.61, 0.47, 0.12, 'p');
    P.ci(0.25, 0.31, 0.075, 'w'); P.ci(0.45, 0.17, 0.085, 'w'); P.ci(0.66, 0.3, 0.06, 'w');
    if (D) {
      P.ci(0.16, 0.44, 0.07, 'p'); P.ci(0.84, 0.44, 0.07, 'p'); P.ci(0.36, 0.14, 0.08, 'p'); P.ci(0.64, 0.16, 0.09, 'p');
      P.ci(0.34, 0.12, 0.04, 'w'); P.ci(0.14, 0.41, 0.035, 'w'); P.ci(0.56, 0.36, 0.04, 'w'); P.ci(0.8, 0.4, 0.03, 'w');
      P.ln(0.5, 0.56, 0.42, 0.46, 'n'); P.ln(0.5, 0.56, 0.58, 0.44, 'n');
      punkte(P, r, 14, 0.14, 0.12, 0.86, 0.54, ['w', 'p']);
      P.rc(0.74, 0.8, 0.94, 0.83, 'n'); P.rc(0.76, 0.83, 0.78, 0.9, 'n'); P.rc(0.9, 0.83, 0.92, 0.9, 'n'); P.rc(0.74, 0.72, 0.94, 0.75, 'n');
    }
    /* Blütenblätter fallen */
    punkte(P, r, Math.round(3 * M(P) * M(P)), 0.05, 0.56, 0.95, 0.99, ['p', 'p', 'w']);
  });

  /* ================= 39 Hund mit Ball am Strand ================= */
  S('hundstrand', 'Perro con pelota en la playa', 'strand', function (P, r) {
    var D = P.W >= 36, dc = P.pk(r, ['n', 'k', 'w', 'o']), ear = dc === 'n' ? 'k' : 'n', ball = P.pk(r, ['r', 'b', 'y']), au = dc === 'k' ? 'w' : 'k';
    P.bg('c'); P.ci(0.12, 0.13, 0.07, 'y'); P.cloud(0.66, 0.12, 0.8);
    P.rc(0, 0.34, 1, 0.52, 'b'); P.rc(0, 0.5, 1, 0.54, 'w'); P.rc(0, 0.535, 1, 1, 't');
    if (D) { wellen(P, r, 0.37, 0.47, 5, 'c'); P.pg([0.2, 0.32, 0.32, 0.32, 0.3, 0.36, 0.22, 0.36], 'n'); P.pg([0.26, 0.18, 0.26, 0.31, 0.33, 0.31], 'w'); punkte(P, r, 10, 0, 0.6, 1, 1, ['w', 'o']); P.el(0.46, 0.9, 0.26, 0.022, 'o'); }
    /* Schwanz */
    strich(P, 0.27, 0.58, 0.17, 0.4, 0.022, dc);
    /* Beine */
    P.rc(0.27, 0.66, 0.325, 0.88, dc); P.rc(0.61, 0.66, 0.665, 0.88, dc);
    if (P.W >= 28) { P.rc(0.36, 0.66, 0.41, 0.86, dc); P.rc(0.52, 0.66, 0.57, 0.86, dc); }
    /* Körper + Kopf */
    P.el(0.46, 0.61, 0.215, 0.125, dc);
    P.pg([0.56, 0.54, 0.64, 0.4, 0.76, 0.5, 0.67, 0.66], dc);
    P.ci(0.7, 0.4, 0.115, dc); P.el(0.81, 0.45, 0.075, 0.06, dc);
    P.el(0.645, 0.42, 0.04, 0.1, ear);
    P.dot(0.87, 0.42, au === 'w' ? 'n' : 'k'); P.dot(0.73, 0.37, au);
    P.dot(0.8, 0.52, 'p'); if (D) { P.rc(0.78, 0.5, 0.82, 0.56, 'p'); P.ci(0.875, 0.425, 0.022, dc === 'k' ? 'n' : 'k'); P.pg([0.6, 0.5, 0.63, 0.47, 0.71, 0.56, 0.68, 0.6], 'r'); P.dot(0.67, 0.6, 'y'); }
    /* Ball */
    P.ci(0.88, 0.82, 0.075, ball); P.dot(0.87, 0.8, 'w'); if (D) { sektor(P, 0.88, 0.82, 0.075, 3.6, 5.2, 'w'); P.el(0.89, 0.9, 0.06, 0.015, 'o'); }
  });

  /* ================= 40 Hase im Gemüsebeet ================= */
  S('hase', 'Conejito en el huerto', 'bauernhof', function (P, r) {
    var D = P.W >= 36, hc = P.pk(r, ['w', 's', 't']), i, x;
    function moehre(x) { P.pg([x - 0.045, 0.74, x, 0.58, x + 0.045, 0.74], 'g'); P.ln(x, 0.62, x, 0.72, 'g'); P.rc(x - 0.028, 0.73, x + 0.028, 0.8, 'o'); }
    P.bg('c'); P.ci(0.9, 0.1, 0.06, 'y');
    /* Hecke */
    P.rc(0, 0.34, 1, 0.66, 'd');
    for (i = 0; i < 6; i++) P.el(0.08 + i * 0.17, 0.34, 0.11, 0.1 + (i % 2) * 0.04, 'd');
    if (D) punkte(P, r, 14, 0, 0.3, 1, 0.6, ['g', 'g', 'p']);
    P.rc(0, 0.62, 1, 0.72, 'g'); P.rc(0, 0.7, 1, 1, 'n');
    if (D) { P.ln(0, 0.8, 1, 0.8, 'k'); P.ln(0, 0.92, 1, 0.92, 'k'); }
    moehre(0.08); moehre(0.2); if (D) moehre(0.32);
    /* Kohl */
    P.ci(0.87, 0.8, 0.1, 'g'); P.ci(0.87, 0.8, 0.055, 'd'); P.dot(0.87, 0.8, 'd');
    if (D) { P.ci(0.72, 0.92, 0.075, 'g'); P.ci(0.72, 0.92, 0.04, 'd'); bogen(P, 0.87, 0.8, 0.055, 0.075, 3, 5.5, 'w'); }
    /* Hase */
    P.el(0.445, 0.22, 0.04, 0.17, hc); P.el(0.555, 0.22, 0.04, 0.17, hc);
    P.ln(0.445, 0.12, 0.445, 0.3, 'p'); P.ln(0.555, 0.12, 0.555, 0.3, 'p');
    P.el(0.4, 0.92, 0.075, 0.04, hc); P.el(0.6, 0.92, 0.075, 0.04, hc);
    P.el(0.5, 0.74, 0.155, 0.19, hc);
    P.ci(0.5, 0.46, 0.14, hc);
    if (hc !== 'w') P.el(0.5, 0.78, 0.08, 0.12, 'w');
    P.dot(0.45, 0.43, 'k'); P.dot(0.55, 0.43, 'k'); P.dot(0.5, 0.5, 'p');
    if (D) { P.ci(0.455, 0.435, 0.022, 'k'); P.ci(0.545, 0.435, 0.022, 'k'); P.ln(0.5, 0.52, 0.5, 0.55, 'k'); P.ln(0.47, 0.56, 0.53, 0.56, 'k'); P.ln(0.36, 0.5, 0.42, 0.51, 's'); P.ln(0.58, 0.51, 0.64, 0.5, 's'); }
    /* Möhre in den Pfoten */
    strich(P, 0.44, 0.72, 0.6, 0.62, 0.024, 'o'); P.ln(0.6, 0.62, 0.66, 0.56, 'g'); P.ln(0.6, 0.62, 0.67, 0.61, 'g');
    P.ci(0.44, 0.7, 0.035, hc); P.ci(0.55, 0.69, 0.035, hc); P.dot(0.44, 0.7, hc);
  });
})();

/* ───── stufe3/emoji/emoji-bilder.js ───── */
/* Stufe 3 – Emoji-Bilder für das Ameisen-Puzzle.
 *
 * Idee: Jedes Handy hat schon Hunderte bunte Bildchen an Bord – die Emoji-Schrift. Wir malen ein Emoji groß auf eine
 * unsichtbare Leinwand, rechnen es in Klötzchen mit der Spielpalette um und setzen es in eine gemalte Umgebung
 * (Wiese, Unterwasser, Weltall, Tisch …). Nichts kommt aus dem Internet.
 *
 * Stellt bereit:  window.AgEmoji = { liste, anzahl, geht(e), motiv(i), verfuegbar(), kategorien(), welten }
 *   liste     alle Einträge {e, name, welt, bg, kat}
 *   geht(e)   true, wenn dieses Gerät das Emoji bunt und als EIN Zeichen malen kann (mit Zwischenspeicher)
 *   motiv(i)  Motiv-Objekt {id:'emoji_'+i, name, bg, mal(P, r)} für AgBild.motiv(...) bzw. das Spiel
 *
 * Braucht nur P (Werkzeuge aus bildkern.js / Spielkern) und r(). Die Palette wird IMMER zur Laufzeit aus P.KEYS / P.pal gelesen.
 * Die Umgebung benutzt nur die 15 Grundbuchstaben cgdntwkpryoBbsv; das Emoji darf alle Farben der Palette benutzen.
 */
(function () {
  'use strict';

  var SCHRIFT = '"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji","Segoe UI Symbol",sans-serif';
  var CV = 240, FS = 150;            /* Leinwand (≤ 256 px) und Schriftgröße fürs große Emoji */
  var GRUND = 'cgdntwkpryoBbsvTPCa';     /* Nachtschicht 08.12.: + zarte Wandfarben (hellcreme, hellrosa, hellblau)     /* nur damit wird die Umgebung gemalt */

  /* ------------------------------------------------------------------ Liste ------------------------------------------------------------------ */
  /* Zeile: [Kategorie, Welt, Seiten-Hintergrund oder null (= passend zur Welt, reihum), 'Emoji Name|Emoji Name|…'] */
  var HG = {
    wiese: ['gaensebluemchen', 'blumenwiese', 'hundewiese', 'picknick'], himmel: ['himmel', 'pastellhimmel'], meer: ['unterwasser', 'meer'],
    strand: ['strand', 'kueste_abend'], weltall: ['weltall'], nacht: ['abendhimmel'], tisch: ['holztisch', 'picknick', 'sesam'],
    kueche: ['kueche'], schnee: ['schnee'], wueste: ['wueste'], wald: ['waldboden', 'blaetter', 'herbst'], stadt: ['stadt'],
    buehne: ['musik', 'fest'], zimmer: ['kinderzimmer', 'kuscheldecke']
  };
  var ROH = [
    /* ---------- Tiere ---------- */
    ['Animales', 'wiese', 'hundewiese', '🐶 Perro|🐕 Perro de paseo|🦮 Perro guía|🐩 Caniche|🐈 Gato explorando'],
    ['Animales', 'zimmer', 'kuscheldecke', '🐱 Gato|🐹 Hámster'],
    ['Animales', 'wiese', 'bauernhof', '🐴 Caballo|🐎 Caballo de carreras|🐮 Vaca|🐄 Vaca en el prado|🐂 Buey|🐃 Búfalo de agua|🐷 Cerdo|🐖 Cerdito|🐏 Carnero|🐑 Oveja|🐐 Cabra|🫏 Burro|🐔 Gallina|🐓 Gallo|🐣 Pollito saliendo del huevo|🐤 Pollito|🐥 Pollito de frente|🦃 Pavo|🦆 Pato|🪿 Ganso|🐭 Ratón|🐁 Ratón de campo|🐰 Conejito|🐇 Conejo saltarín|🦙 Llama'],
    ['Animales', 'wiese', null, '🦄 Unicornio|🐌 Caracol|🦋 Mariposa|🐛 Oruga|🐜 Hormiga|🐝 Abeja|🪲 Escarabajo|🐞 Mariquita|🦗 Saltamontes|🐸 Rana|🐢 Tortuga|🦚 Pavo real|🦢 Cisne|🦬 Bisonte|🦕 Dino de cuello largo|🦖 T-Rex|🐲 Cara de dragón|🐉 Dragón'],
    ['Animales', 'wald', null, '🐺 Lobo|🦊 Zorro|🦝 Mapache|🦌 Ciervo|🫎 Alce|🐗 Jabalí|🐿️ Ardilla|🦫 Castor|🦔 Erizo|🐻 Oso|🦡 Tejón|🦨 Mofeta|🦦 Nutria|🐵 Mono|🐒 Monito|🦍 Gorila|🦧 Orangután|🦥 Perezoso|🐨 Koala|🐼 Panda|🐯 Tigre|🐅 Tigre al acecho|🦜 Loro|🐍 Serpiente|🙈 Mono que no ve|🙉 Mono que no oye|🙊 Mono que no habla'],
    ['Animales', 'wueste', null, '🦁 León|🐆 Leopardo|🦓 Cebra|🦒 Jirafa|🐘 Elefante|🦏 Rinoceronte|🦛 Hipopótamo|🐪 Dromedario|🐫 Camello|🦎 Lagartija|🐊 Cocodrilo|🦘 Canguro'],
    ['Animales', 'schnee', null, '🐧 Pingüino|🐻‍❄️ Oso polar|🦭 Foca|🦣 Mamut'],
    ['Animales', 'himmel', null, '🐦 Pájaro|🕊️ Paloma|🦅 Águila'],
    ['Animales', 'nacht', null, '🦉 Búho|🦇 Murciélago'],
    ['Animales', 'strand', null, '🦩 Flamenco|🦤 Dodo|🦀 Cangrejo|🐚 Caracola'],
    ['Animales', 'meer', null, '🐳 Ballena con chorro|🐋 Ballena|🐬 Delfín|🐟 Pez|🐠 Pez tropical|🐡 Pez globo|🦈 Tiburón|🐙 Pulpo|🪸 Coral|🪼 Medusa|🦞 Langosta|🦐 Camarón|🦑 Calamar'],
    /* ---------- Pflanzen ---------- */
    ['Plantas', 'wiese', 'blumenwiese', '💐 Ramo de flores|🌸 Flor de cerezo|🌹 Rosa|🌺 Hibisco|🌻 Girasol|🌼 Flor|🌷 Tulipán|🪻 Jacinto|🪷 Loto|🌱 Brote|☘️ Trébol|🍀 Trébol de cuatro hojas|🌳 Árbol frondoso'],
    ['Plantas', 'wald', null, '🌲 Abeto|🍄 Hongo|🌰 Castaña|🍁 Hoja de arce|🍂 Hojas de otoño|🍃 Hojas al viento|🪹 Nido|🪺 Nido con huevos|🪵 Leño'],
    ['Plantas', 'strand', null, '🌴 Palmera'],
    ['Plantas', 'wueste', null, '🌵 Cactus'],
    ['Plantas', 'zimmer', null, '🪴 Planta en maceta'],
    /* ---------- Obst ---------- */
    ['Frutas', 'tisch', null, '🍇 Uvas|🍈 Melón|🍉 Sandía|🍊 Mandarina|🍋 Limón|🍌 Plátano|🍍 Piña|🥭 Mango|🍎 Manzana roja|🍏 Manzana verde|🍐 Pera|🍑 Melocotón|🍒 Cerezas|🍓 Fresa|🫐 Arándanos|🥝 Kiwi|🥥 Coco'],
    /* ---------- Gemüse ---------- */
    ['Verduras', 'kueche', null, '🍅 Tomate|🫒 Aceituna|🥑 Aguacate|🍆 Berenjena|🥔 Papa|🥕 Zanahoria|🌽 Maíz|🌶️ Chile picante|🫑 Pimiento|🥒 Pepino|🥬 Lechuga|🥦 Brócoli|🧄 Ajo|🧅 Cebolla|🥜 Maní|🫘 Frijoles|🫛 Guisantes|🍠 Batata'],
    /* ---------- Essen ---------- */
    ['Comida', 'tisch', null, '🍞 Pan|🥐 Cruasán|🥖 Baguette|🫓 Pan plano|🥨 Pretzel|🥯 Bagel|🥞 Panqueques|🧇 Waffle|🧀 Queso|🍖 Carne con hueso|🍗 Muslo de pollo|🥩 Filete|🥓 Tocino|🍔 Hamburguesa|🍟 Papas fritas|🍕 Pizza|🌭 Hot dog|🥪 Sándwich|🌮 Taco|🌯 Burrito|🫔 Tamal|🥙 Pan de pita relleno|🧆 Falafel|🍿 Palomitas|🍱 Caja bento|🍘 Galleta de arroz|🍙 Bola de arroz|🍚 Arroz|🍛 Arroz con curry|🍜 Sopa de fideos|🍝 Espaguetis|🍣 Sushi|🍤 Camarón frito|🍥 Pastelito de pescado|🥮 Pastel de luna|🥟 Empanadilla|🥠 Galleta de la fortuna|🥡 Caja de fideos|🍽️ Plato y cubiertos'],
    ['Comida', 'kueche', null, '🥚 Huevo|🍳 Huevo frito|🥘 Paella|🍲 Guiso|🫕 Fondue|🥣 Tazón de cereales|🥗 Ensaladera|🧈 Mantequilla|🧂 Salero|🥫 Lata de conservas|🫙 Frasco|🏺 Ánfora'],
    /* ---------- Süßes ---------- */
    ['Dulces', 'tisch', 'eisdiele', '🍦 Cono de helado|🍧 Granizado|🍨 Copa de helado|🍩 Dona|🍪 Galleta|🍫 Chocolate|🍬 Caramelo|🍭 Paleta de caramelo'],
    ['Dulces', 'tisch', null, '🎂 Pastel de cumpleaños|🍰 Trozo de pastel|🧁 Cupcake|🥧 Tarta|🍮 Flan|🍯 Tarro de miel'],
    /* ---------- Getränke ---------- */
    ['Bebidas', 'tisch', null, '🥛 Vaso de leche|☕ Café|🫖 Tetera|🍵 Té verde|🧃 Cajita de jugo|🥤 Vaso con pajita|🧋 Té de burbujas|🧉 Mate'],
    ['Bebidas', 'kueche', null, '🍼 Biberón|🧊 Cubito de hielo'],
    /* ---------- Fahrzeuge ---------- */
    ['Vehículos', 'stadt', null, '🚌 Autobús|🚍 Autobús de frente|🚎 Trolebús|🚐 Minibús|🚑 Ambulancia|🚒 Bomberos|🚓 Auto de policía|🚔 Auto de policía de frente|🚕 Taxi|🚖 Taxi de frente|🚗 Auto|🚘 Auto de frente|🚙 Todoterreno|🛻 Camioneta|🚚 Furgoneta de reparto|🚛 Camión|🏎️ Auto de carreras|🏍️ Moto|🛵 Scooter|🛺 Tuk-tuk|🚲 Bicicleta|🚋 Vagón de tranvía|🚊 Tranvía|🚇 Metro|🚈 Tren ligero'],
    ['Vehículos', 'wiese', null, '🚂 Locomotora de vapor|🚃 Vagón de tren|🚄 Tren de alta velocidad|🚅 Tren bala|🚆 Tren|🚝 Monorriel|🚜 Tractor@wiese/bauernhof'],
    ['Vehículos', 'strand', null, '⛵ Velero|🛶 Canoa|🚤 Lancha rápida|🛳️ Crucero|⛴️ Ferri|🛥️ Lancha|🚢 Barco|⚓ Ancla|🛟 Salvavidas'],
    ['Vehículos', 'himmel', null, '✈️ Avión|🛩️ Avioneta|🚁 Helicóptero|🪂 Paracaídas|🚟 Tren colgante|🚠 Teleférico|🚡 Telecabina|🪁 Cometa para volar'],
    ['Vehículos', 'weltall', null, '🚀 Cohete|🛸 OVNI'],
    ['Vehículos', 'schnee', null, '🛷 Trineo|🚞 Tren de montaña'],
    /* ---------- Gebäude & Orte ---------- */
    ['Edificios', 'stadt', null, '🏢 Edificio de oficinas|🏥 Hospital|🏦 Banco|🏨 Hotel|🏪 Tienda|🏫 Escuela|🏬 Centro comercial|🏭 Fábrica|🏛️ Edificio con columnas|🏟️ Estadio|⛲ Fuente|🌉 Puente de noche'],
    ['Edificios', 'wiese', null, '🏠 Casa|🏡 Casa con jardín|🏘️ Casas|🏰 Castillo|🏯 Castillo japonés|🛖 Cabaña|⛺ Tienda de campaña|🏕️ Campamento'],
    ['Edificios', 'buehne', 'fest', '🎠 Caballito de carrusel|🎡 Noria|🎪 Carpa de circo'],
    ['Edificios', 'himmel', null, '🏔️ Montaña nevada|⛰️ Montaña|🌋 Volcán|🗻 Monte Fuji'],
    ['Edificios', 'strand', null, '🏝️ Isla|⛱️ Sombrilla'],
    /* ---------- Wetter & Himmel ---------- */
    ['Clima', 'himmel', null, '☀️ Sol|🌞 Sol con cara|☁️ Nube|⛅ Sol tras una nube|🌤️ Sol con nubecita|🌥️ Sol tras una nube grande|🌦️ Sol y lluvia|🌧️ Nube de lluvia|🌨️ Nube de nieve|🌩️ Nube de tormenta|⛈️ Tormenta con lluvia|🌪️ Tornado|🌈 Arcoíris|☂️ Paraguas|☔ Paraguas bajo la lluvia|⚡ Rayo|💧 Gota'],
    ['Clima', 'nacht', null, '🌝 Luna llena con cara|🌛 Luna mirando a la izquierda|🌜 Luna mirando a la derecha|🌙 Luna creciente|🌕 Luna llena|⭐ Estrella|🌟 Estrella brillante|🌠 Estrella fugaz|🔥 Fogata'],
    ['Clima', 'weltall', null, '🌍 Tierra con Europa|🌎 Tierra con América|🌏 Tierra con Asia|🪐 Saturno|☄️ Cometa'],
    ['Clima', 'schnee', null, '☃️ Muñeco de nieve con copos|⛄ Muñeco de nieve'],
    ['Clima', 'strand', null, '🌊 Ola'],
    /* ---------- Kleidung ---------- */
    ['Ropa', 'zimmer', null, '👑 Corona|🎒 Mochila escolar|👒 Sombrero de verano|🎩 Sombrero de copa|🧢 Gorra|⛑️ Casco|👟 Zapato deportivo|🥾 Bota de montaña|👢 Bota|🧦 Calcetines|🧤 Guantes|🧣 Bufanda|👕 Camiseta|👖 Jeans|👗 Vestido|🧥 Abrigo|👜 Bolso|💼 Maletín|🧳 Maleta|🎓 Birrete|🕶️ Gafas de sol@strand'],
    /* ---------- Feste & Schönes ---------- */
    ['Fiestas', 'buehne', 'fest', '🎁 Regalo|🎈 Globo|🎀 Lazo|🎉 Lanzador de confeti|🎊 Bola de confeti|🪅 Piñata|🪩 Bola de discoteca|🏮 Farol de papel|🏆 Trofeo|🥇 Medalla de oro|🥈 Medalla de plata|🥉 Medalla de bronce|🏅 Medalla|🎬 Claqueta'],
    ['Fiestas', 'schnee', null, '🎄 Árbol de Navidad'],
    ['Fiestas', 'nacht', null, '🎃 Calabaza de Halloween'],
    ['Fiestas', 'zimmer', null, '💎 Piedra preciosa|💍 Anillo|💰 Bolsa de dinero|🪙 Moneda|🔮 Bola de cristal|❤️ Corazón rojo|🧡 Corazón naranja|💛 Corazón amarillo|💚 Corazón verde|💙 Corazón azul|💜 Corazón morado|💖 Corazón brillante|💝 Corazón con lazo|💌 Carta de amor'],
    /* ---------- Spielzeug ---------- */
    ['Juguetes', 'zimmer', 'kinderzimmer', '🧸 Osito de peluche|🪆 Matrioska|🪀 Yoyó|🎮 Control de videojuegos|🕹️ Joystick|🎲 Dado|🧩 Pieza de rompecabezas|🎨 Paleta de pintor|🖼️ Cuadro enmarcado|🧶 Ovillo de lana|🧵 Carrete de hilo|🎯 Diana'],
    /* ---------- Dinge ---------- */
    ['Cosas', 'zimmer', null, '☎️ Teléfono|📱 Celular|💻 Laptop|🖥️ Pantalla|⌨️ Teclado|🖨️ Impresora|📷 Cámara de fotos|📸 Cámara con flash|🎥 Cámara de cine|📹 Videocámara|📺 Televisor|📻 Radio|💡 Bombilla|🕯️ Vela|🔋 Batería|📚 Pila de libros|📖 Libro abierto|📕 Libro rojo|📗 Libro verde|📘 Libro azul|📙 Libro naranja|📓 Cuaderno|📰 Periódico|📦 Paquete|✉️ Carta|🗑️ Papelera|🔒 Candado|🔔 Campana|⏰ Despertador|🕰️ Reloj de chimenea|⌚ Reloj de pulsera|⏳ Reloj de arena|🧭 Brújula|🧲 Imán|⚗️ Matraz|🧮 Ábaco|🔎 Lupa|🗺️ Mapa del mundo|🛎️ Timbre de mesa|🪑 Silla|🛋️ Sofá|🛏️ Cama|🚪 Puerta|🪟 Ventana|🪞 Espejo|🛁 Bañera|🧼 Jabón|🧽 Esponja|🧺 Cesto de la ropa|🪣 Balde|🧴 Frasco con dosificador'],
    ['Cosas', 'stadt', null, '📫 Buzón|📮 Buzón de correos|🧯 Extintor|🧱 Muro de ladrillos'],
    ['Cosas', 'kueche', null, '🧰 Caja de herramientas|⚙️ Engranaje'],
    /* ---------- Musik ---------- */
    ['Música', 'buehne', 'musik', '🎹 Teclas de piano|🎸 Guitarra|🎻 Violín|🎺 Trompeta|🎷 Saxofón|🥁 Tambor|🪘 Tambor de mano|🪗 Acordeón|🪕 Banjo|🪇 Maracas|🎵 Nota musical|🎶 Notas musicales|🎤 Micrófono|🎙️ Micrófono de estudio|🎧 Auriculares|💿 CD|📀 Disco de oro|📢 Megáfono'],
    /* ---------- Sport ---------- */
    ['Deportes', 'wiese', null, '⚽ Balón de fútbol|🏈 Balón de fútbol americano|⚾ Pelota de béisbol|🥎 Pelota de sóftbol|🎾 Pelota de tenis|🏉 Balón de rugby|🥏 Frisbee'],
    ['Deportes', 'strand', null, '🏐 Balón de voleibol'],
    ['Deportes', 'zimmer', null, '🏀 Balón de baloncesto|🎱 Bola de billar|🏓 Ping-pong|🥊 Guante de boxeo|🥋 Kimono de artes marciales|🎽 Camiseta deportiva|🎳 Bolos|🛹 Monopatín|🛼 Patín'],
    ['Deportes', 'schnee', null, '⛸️ Patín de hielo|🥌 Piedra de curling'],
    /* ---------- Smileys ---------- */
    ['Caritas', 'himmel', 'pastellhimmel', '😀 Cara sonriente|😃 Cara feliz|😄 Cara radiante|😁 Gran sonrisa|😆 Risa con ojos cerrados|😊 Sonrisa|😇 Angelito|🙂 Sonrisa leve|🙃 Cara al revés|😉 Guiño|🥰 Enamorado|😍 Ojos de corazón|🤩 Ojos de estrella|😘 Beso'],
    ['Caritas', 'zimmer', 'kinderzimmer', '😅 Risa nerviosa|🤣 Muerto de risa|😂 Lágrimas de alegría|😋 Delicioso|😛 Lengua fuera|😜 Lengua fuera y guiño|🤪 Cara loca|😝 Lengua fuera con ojos cerrados|🤗 Abrazo|🤭 Risita|🤫 Shhh|🤔 Pensando|😐 Cara neutral|😮 Asombro|😲 Sorprendido|🥺 Ojos suplicantes|🤓 Cerebrito|😺 Gato riendo|😸 Gato sonriente|😹 Gato con lágrimas de alegría|😻 Gato con ojos de corazón|😼 Gato pícaro|😽 Gato besando'],
    ['Caritas', 'buehne', 'fest', '🥳 Cara de fiesta|🤠 Vaquero'],
    ['Caritas', 'strand', null, '😎 Genial'],
    ['Caritas', 'nacht', null, '😴 Durmiendo'],
    ['Caritas', 'schnee', null, '🥶 Congelado'],
    ['Caritas', 'wueste', null, '🥵 Acalorado'],
    ['Caritas', 'weltall', null, '🤖 Robot|👾 Monstruo de píxeles']
  ];

  var LISTE = [];
  /* Nachtschicht 08.12.: Beinahe-Doppelte aussortiert (sein Gefühl „schon fünfmal den Leuchtturm gespielt“).
     Als Klötzchen-Bild sehen z. B. fünf einfarbige Herzen, fünf einfarbige Bücher, drei Erdkugeln oder neun Wolken-Varianten
     fast gleich aus. Von jeder Gruppe bleiben nur die unterschiedlichsten. */
  var AUS = {};
  ('Corazón naranja|Corazón amarillo|Corazón verde|Corazón azul|Corazón morado|Libro rojo|Libro verde|Libro azul|Libro naranja|Cuaderno|' +
   'Luna mirando a la derecha|Luna llena|Tierra con América|Tierra con Asia|Nube|Sol con nubecita|Sol tras una nube grande|Nube de lluvia|' +
   'Nube de tormenta|Medalla de plata|Medalla de bronce|Cara feliz|Cara radiante|Sonrisa leve|' +
   'Lengua fuera con ojos cerrados|Sorprendido|Cara neutral|Gato riendo|Trolebús|Vagón de tranvía|Vagón de tren|' +
   'Tren ligero|Tren|Lancha|Ferri|Telecabina|Pelota de sóftbol|Balón de rugby|Hotel|Centro comercial|Banco|Montaña|Mono que no oye|Mono que no habla|' +
   'Cámara con flash|Nota musical|Disco de oro|Puerta|Ventana|Pollito de frente|Perro guía|' +
   /* gibt es schon als handgemaltes Bild (sonst z. B. „Kaktus“ in Level 11 und 56, „Regenbogen“ in 14 und 50) */
   'Ballena con chorro|Vaca en el prado|Arcoíris|Cactus|Auriculares|Girasol|Calabaza de Halloween|Castillo|Velero|Mariquita|Hamburguesa|' +
   'Bomberos|Tractor|Paraguas bajo la lluvia|Volcán|Muñeco de nieve con copos|' +
   /* dasselbe Thema wie ein handgemaltes Bild (sonst z. B. „Pizza“ in Level 152 kurz nach „Pizza frisch aus dem Ofen“ in 132) */
   'Sandía|Pizza|Guitarra|Pastel de cumpleaños|Fresa|Café|Tienda de campaña|Búho|Zorro|Erizo|Abeja|Rana|Pato|Mariposa|Pingüino|Cohete|' +
   'Vaca|Ballena|Paraguas|Flor de cerezo|Hongo|Copa de helado|Locomotora de vapor|Muñeco de nieve|Árbol de Navidad|Isla|Casa|Perro|Gato|Pez|' +
   /* nach Durchsicht aller Level: als Klötzchen-Bild nur eine einfarbige Form bzw. kaum zu erkennen; Dromedar ≈ Kamel */
   'Hojas al viento|Pan plano|Moneda|Galleta de arroz|Pieza de rompecabezas|Dromedario|Leño|Tamal|Gota').split('|').forEach(function (n) { AUS[n] = 1; });
  (function () {
    var zaehl = {}, gesehen = {}, i, j, z, teile, t, p, e, name, welt, bg, at, ws;
    for (i = 0; i < ROH.length; i++) {
      z = ROH[i]; teile = z[3].split('|');
      for (j = 0; j < teile.length; j++) {
        t = teile[j]; welt = z[1]; bg = z[2];
        at = t.indexOf('@'); if (at >= 0) { ws = t.slice(at + 1).split('/'); t = t.slice(0, at); welt = ws[0]; bg = ws[1] || null; }
        p = t.indexOf(' '); e = t.slice(0, p); name = t.slice(p + 1);
        if (gesehen[e]) continue; gesehen[e] = 1;
        if (!bg) { zaehl[welt] = (zaehl[welt] || 0) + 1; bg = HG[welt][zaehl[welt] % HG[welt].length]; }
        /* aussortierte bleiben in der Liste (markiert), damit die Reihenfolge der übrigen Level gleich bleibt – das Spiel überspringt sie */
        LISTE.push(AUS[name] ? { e: e, name: name, welt: welt, bg: bg, kat: z[0], aus: 1 } : { e: e, name: name, welt: welt, bg: bg, kat: z[0] });
      }
    }
  })();

  /* ------------------------------------------------------------------ Farben ------------------------------------------------------------------ */
  function lab(r, g, b) {
    function f(u) { u /= 255; return u > 0.04045 ? Math.pow((u + 0.055) / 1.055, 2.4) : u / 12.92; }
    function h(t) { return t > 0.008856 ? Math.pow(t, 1 / 3) : 7.787 * t + 16 / 116; }
    var R = f(r), G = f(g), B = f(b),
      x = h((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047), y = h(0.2126 * R + 0.7152 * G + 0.0722 * B), z = h((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }
  var PALC = {};
  /* Palette von P aufbereiten (Lab-Werte je Farbe, Schnell-Tabelle Farbe → nächste Palettenfarbe). Wird je Palette nur einmal gebaut. */
  function palInfo(P) {
    /* 14.12.: Emoji nur mit den 25 Grundfarben malen – die Stimmungs- und Musterfarben des Bildwerks dahinter bleiben der Umgebung vorbehalten */
    var keys = window.AgBild && AgBild.BASIS ? P.KEYS.slice(0, AgBild.BASIS) : P.KEYS, pal = P.pal, sig = keys, i, n, c, L = [], info;
    for (i = 0; i < keys.length; i++) sig += pal[keys.charAt(i)];
    if (PALC[sig]) return PALC[sig];
    for (i = 0; i < keys.length; i++) { n = parseInt(String(pal[keys.charAt(i)]).slice(1), 16); c = lab((n >> 16) & 255, (n >> 8) & 255, n & 255); L.push(c); }
    info = { keys: keys, n: keys.length, L: L, map: new Int8Array(32768).fill(-1) };
    PALC = {}; PALC[sig] = info;
    return info;
  }
  function naechste(info, r, g, b) {
    var key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3), v = info.map[key], c, i, d, bd, L, a, bb, q;
    if (v >= 0) return v;
    c = lab((r & 248) | 4, (g & 248) | 4, (b & 248) | 4); bd = 1e9; v = 0;
    for (i = 0; i < info.n; i++) { q = info.L[i]; L = c[0] - q[0]; a = c[1] - q[1]; bb = c[2] - q[2]; d = L * L + a * a + bb * bb; if (d < bd) { bd = d; v = i; } }
    info.map[key] = v;
    return v;
  }
  function dE(info, k1, k2) { /* Abstand zweier Farb-NUMMERN (1..n) */
    var p = info.L[k1 - 1], q = info.L[k2 - 1]; if (!p || !q) return 100;
    return Math.sqrt((p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]) + (p[2] - q[2]) * (p[2] - q[2]));
  }

  /* ------------------------------------------------------------------ Emoji malen ------------------------------------------------------------------ */
  var pcv, pctx, refB = 0, GEHT = {}, FORM = {};
  function probe(e) {
    var d, i, n = 0, mag = 0, w;
    if (typeof document === 'undefined') return false;
    if (!pcv) {
      pcv = document.createElement('canvas'); pcv.width = pcv.height = 48; pctx = pcv.getContext('2d', { willReadFrequently: true });
      pctx.font = '30px ' + SCHRIFT; pctx.textAlign = 'center'; pctx.textBaseline = 'middle';
      refB = pctx.measureText('😀').width || 38;
    }
    w = pctx.measureText(e).width;
    if (w > refB * 1.5 || w < refB * 0.4) return false;            /* zerfällt in mehrere Zeichen bzw. gar nichts */
    pctx.clearRect(0, 0, 48, 48); pctx.fillStyle = '#ff00ff'; pctx.fillText(e, 24, 25);
    d = pctx.getImageData(0, 0, 48, 48).data;
    for (i = 0; i < d.length; i += 4) if (d[i + 3] >= 128) { n++; if (d[i] > 225 && d[i + 1] < 45 && d[i + 2] > 225) mag++; }
    /* Ein leeres Kästchen oder ein einfarbiges Schrift-Zeichen nimmt unsere Mal-Farbe (Magenta) an – ein echtes Farb-Emoji nicht. */
    return n >= 70 && mag < n * 0.4;
  }
  function geht(e) {
    var ok;
    if (GEHT.hasOwnProperty(e)) return GEHT[e];
    ok = probe(e);
    if (!ok && e.indexOf('️') < 0 && e.length <= 2 && probe(e + '️')) { ok = true; FORM[e] = e + '️'; }
    return (GEHT[e] = ok);
  }

  var rcv, rctx, ROHC = {}, ROHK = [];
  /* Emoji groß malen und die echten Grenzen (über Alpha) bestimmen. Kleiner Zwischenspeicher für die letzten paar. */
  function roh(e) {
    var d, x, y, x0 = CV, y0 = CV, x1 = -1, y1 = -1, w, fs = FS, o, row, s = FORM[e] || e;
    if (ROHC[e]) return ROHC[e];
    if (!rcv) { rcv = document.createElement('canvas'); rcv.width = rcv.height = CV; rctx = rcv.getContext('2d', { willReadFrequently: true }); }
    rctx.textAlign = 'center'; rctx.textBaseline = 'middle'; rctx.font = fs + 'px ' + SCHRIFT;
    w = rctx.measureText(s).width;
    if (w > CV * 0.9) { fs = Math.floor(fs * CV * 0.9 / w); rctx.font = fs + 'px ' + SCHRIFT; }
    rctx.clearRect(0, 0, CV, CV); rctx.fillStyle = '#ff00ff'; rctx.fillText(s, CV / 2, CV / 2 + fs * 0.04);
    d = rctx.getImageData(0, 0, CV, CV).data;
    for (y = 0; y < CV; y++) { row = y * CV * 4 + 3; for (x = 0; x < CV; x++) if (d[row + x * 4] >= 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    if (x1 < 0) { x0 = y0 = 0; x1 = y1 = 0; }
    o = { d: d, x0: x0, y0: y0, x1: x1, y1: y1, leer: x1 <= x0 };
    ROHC[e] = o; ROHK.push(e); if (ROHK.length > 6) delete ROHC[ROHK.shift()];
    return o;
  }

  /* Nachtschicht 08.12.: verschiedene Flächen behalten verschiedene Farben.
     Vorher bekam jede Emoji-Farbe einfach die nächste Palettenfarbe. Lagen zwei deutlich verschiedene Flächen (z. B. Affenfell und
     Affengesicht) beide am nächsten an derselben Palettenfarbe, verschwand die Grenze – der Affe wurde zum Klecks.
     Jetzt: die Emoji-Farben zu Flächen zusammenfassen; bekäme eine größere Fläche dieselbe Farbe wie eine schon vergebene, deutlich
     andere Fläche, nimmt sie die zweit- oder drittnächste Palettenfarbe – aber nur, wenn die kaum schlechter passt.
     Ergebnis: Tabelle Farbschlüssel → Palettenfarbe (−1 = wie bisher die nächste). */
  function zuordnung(ras, info) {
    if (ras.zu && ras.zuI === info) return ras.zu;
    var d = ras.d, x, y, i, j, t, key, cnt = {}, keys = [], op = 0, cl = [], c, best, bd, dd, A, B, cand, dn, dp, frei, zu = null, mitglied = {};
    function d2(p, q) { var a = p[0] - q[0], b = p[1] - q[1], e = p[2] - q[2]; return a * a + b * b + e * e; }
    for (y = ras.y0; y <= ras.y1; y += 2) for (x = ras.x0; x <= ras.x1; x += 2) {
      i = (y * CV + x) * 4; if (d[i + 3] < 128) continue;
      key = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3);
      if (!cnt[key]) { cnt[key] = 0; keys.push(key); }
      cnt[key]++; op++;
    }
    if (!op) { ras.zu = null; ras.zuI = info; return null; }
    keys.sort(function (a, b) { return cnt[b] - cnt[a]; });
    /* Flächen bilden: jede Farbe zur ähnlichsten Fläche (Abstand < 12), sonst – wenn nicht ganz selten – eine neue Fläche */
    for (j = 0; j < keys.length; j++) {
      key = keys[j];
      c = lab(((key >> 10) << 3) | 4, (((key >> 5) & 31) << 3) | 4, ((key & 31) << 3) | 4);
      best = -1; bd = 144;
      for (i = 0; i < cl.length; i++) { dd = d2(c, cl[i].L); if (dd < bd) { bd = dd; best = i; } }
      if (best >= 0) { cl[best].n += cnt[key]; mitglied[key] = best; }
      else if (cl.length < 12 && cnt[key] >= op * 0.01) { cl.push({ L: c, n: cnt[key], p: -1, nah: -1 }); mitglied[key] = cl.length - 1; }
    }
    /* Palettenfarben vergeben, große Flächen zuerst */
    var ord = cl.slice().sort(function (a, b) { return b.n - a.n; });
    for (j = 0; j < ord.length; j++) {
      A = ord[j]; cand = [];
      for (i = 0; i < info.n; i++) cand.push(i);
      cand.sort(function (a, b) { return d2(A.L, info.L[a]) - d2(A.L, info.L[b]); });
      A.nah = cand[0]; A.p = cand[0];
      if (A.n < op * 0.05) continue;
      dn = Math.sqrt(d2(A.L, info.L[cand[0]]));
      for (t = 0; t < 3; t++) {
        dp = Math.sqrt(d2(A.L, info.L[cand[t]]));
        if (dp > dn + 12 || dp > 32) break;
        frei = true;
        for (i = 0; i < j; i++) { B = ord[i]; if (B.p === cand[t] && B.n >= op * 0.05 && d2(A.L, B.L) >= 400) { frei = false; break; } }
        if (frei) { A.p = cand[t]; break; }
      }
    }
    for (i = 0; i < cl.length; i++) if (cl[i].p !== cl[i].nah) {
      if (!zu) zu = new Int8Array(32768).fill(-1);
      for (key in mitglied) if (mitglied[key] === i) zu[+key] = cl[i].p;
    }
    ras.zu = zu; ras.zuI = info;
    return zu;
  }

  /* Ins Klötzchen-Raster umrechnen: höchstens maxW x maxH Klötzchen, Seitenverhältnis bleibt.
     Je Klötzchen gewinnt die häufigste Palettenfarbe der Teilpixel (kein Mischen = kein Matsch); unter 50 % Deckung bleibt es leer. */
  function rastern(ras, maxW, maxH, info) {
    var bw = ras.x1 - ras.x0 + 1, bh = ras.y1 - ras.y0 + 1, s = Math.min(maxW / bw, maxH / bh), w = Math.max(1, Math.round(bw * s)), h = Math.max(1, Math.round(bh * s)),
      c = new Uint8Array(w * h), st = new Uint16Array(info.n), d = ras.d, cx, cy, ax, ay, ex, ey, sx, sy, px, py, tot, op, i, k, best, bv, dk, db, dv, zu, zk;
    if (ras.leer) return { w: 1, h: 1, c: new Uint8Array(1) };
    zu = zuordnung(ras, info);
    for (cy = 0; cy < h; cy++) {
      ay = ras.y0 + Math.floor(cy * bh / h); ey = Math.max(ay + 1, ras.y0 + Math.floor((cy + 1) * bh / h)); sy = Math.max(1, Math.floor((ey - ay) / 7));
      for (cx = 0; cx < w; cx++) {
        ax = ras.x0 + Math.floor(cx * bw / w); ex = Math.max(ax + 1, ras.x0 + Math.floor((cx + 1) * bw / w)); sx = Math.max(1, Math.floor((ex - ax) / 7));
        for (i = 0; i < info.n; i++) st[i] = 0;
        tot = 0; op = 0;
        for (py = ay; py < ey; py += sy) for (px = ax; px < ex; px += sx) {
          i = (py * CV + px) * 4; tot++;
          if (d[i + 3] >= 128) {
            op++; zk = zu ? zu[((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3)] : -1;
            st[zk >= 0 ? zk : naechste(info, d[i], d[i + 1], d[i + 2])]++;
          }
        }
        if (op * 2 < tot || !op) continue;
        best = 0; bv = -1; for (k = 0; k < info.n; k++) if (st[k] > bv) { bv = st[k]; best = k; }
        /* Nachtschicht 08.12.: feine dunkle Linien retten (geschlossene Augen, Mund, Pupillen). Liegt in einem hellen Klötzchen
           mindestens ein Viertel Dunkles, gewinnt das Dunkle – sonst gingen z. B. bei der „Küssenden Katze“ die Augen verloren. */
        dk = 0; db = -1; dv = 0;
        for (k = 0; k < info.n; k++) if (st[k] && info.L[k][0] < 36) { dk += st[k]; if (st[k] > dv) { dv = st[k]; db = k; } }
        if (db >= 0 && db !== best && info.L[best][0] > 55 && dk * 4 >= op) best = db;
        c[cy * w + cx] = best + 1;
      }
    }
    return { w: w, h: h, c: c };
  }

  /* Welche Farben hat das Emoji an seinem Rand? (Buchstaben mit mindestens 20 % Anteil) – die Umgebung weicht ihnen aus. */
  function randFarben(z, info) {
    var hist = [], x, y, k, n = 0, s = '', i;
    for (y = 0; y < z.h; y++) for (x = 0; x < z.w; x++) {
      k = z.c[y * z.w + x]; if (!k) continue;
      if (x === 0 || y === 0 || x === z.w - 1 || y === z.h - 1 || !z.c[y * z.w + x - 1] || !z.c[y * z.w + x + 1] || !z.c[(y - 1) * z.w + x] || !z.c[(y + 1) * z.w + x]) { hist[k] = (hist[k] || 0) + 1; n++; }
    }
    for (i = 1; i <= info.n; i++) if (hist[i] && hist[i] >= n * 0.2) s += info.keys.charAt(i - 1);
    return s;
  }

  /* Das Spiel behält nur K Farben (die häufigsten). Damit dabei nichts Wichtiges zufällig verschwindet, begrenzen wir die
     Emoji-Farben selbst: seltene Farben gehen zur ähnlichsten Farbe, die das Emoji behält. */
  function begrenzen(P, info, z, K, minCnt) {
    var fest = [], nFest = 0, hist = [], ord = [], keep = [], map = [], i, k, t, bd, d, best, g = P.grid, used = [];
    for (i = 0; i <= info.n; i++) { used[i] = 0; hist[i] = 0; }
    for (i = 0; i < g.length; i++) used[g[i]]++;
    for (i = 1; i <= info.n; i++) if (used[i] >= minCnt) { fest[i] = 1; nFest++; }
    for (i = 0; i < z.c.length; i++) hist[z.c[i]]++;
    for (i = 1; i <= info.n; i++) if (hist[i]) ord.push(i);
    ord.sort(function (a, b) { return hist[b] - hist[a]; });
    for (i = 0; i < ord.length; i++) {
      k = ord[i];
      if (fest[k]) { if (hist[k] >= 2) keep.push(k); continue; }
      if (hist[k] < minCnt && keep.length) continue;
      if (nFest < K) { keep.push(k); nFest++; }
    }
    if (!keep.length && ord.length) keep.push(ord[0]);
    for (i = 0; i < keep.length; i++) map[keep[i]] = keep[i];
    for (i = 0; i < ord.length; i++) {
      k = ord[i]; if (map[k]) continue;
      bd = 1e9; best = keep[0];
      for (t = 0; t < keep.length; t++) { d = dE(info, k, keep[t]); if (d < bd) { bd = d; best = keep[t]; } }
      map[k] = best;
    }
    for (i = 0; i < z.c.length; i++) if (z.c[i]) z.c[i] = map[z.c[i]];
    return { keep: keep, fest: fest, voll: nFest >= K };
  }

  /* ------------------------------------------------------------------ Umgebungen ------------------------------------------------------------------ */
  /* Nachtschicht 08.12.: auch die 10 neuen Licht-und-Schatten-Farben haben jetzt Verwandte – vorher stand z. B. ein goldenes Kamel
     (Ocker) vor gelbem Himmel und war kaum zu sehen. */
  var VERWANDT = { c: 'bC', b: 'cB', B: 'bkVS', g: 'dG', d: 'g', y: 'oY', o: 'yY', t: 'oT', n: 'kN', k: 'nBNS', s: 'cS', w: 'TPC', p: 'P', r: 'R', v: 'V', T: 'tw', P: 'pw', C: 'cw', a: 'c',
    G: 'g', N: 'nk', R: 'r', Y: 'yo', S: 'sBkV', V: 'vBS' };   /* dunkle Töne untereinander auch (graue Musiknote auf dunkelblauer Bühne) */
  function pick(r, arr, meide) {
    var a = [], i, j, ok, v = r(), weit = meide, p;
    /* erst auch ähnliche Farben meiden (hellblau/blau, grün/dunkelgrün …), dann nur die gleichen */
    for (i = 0; i < meide.length; i++) { p = VERWANDT[meide.charAt(i)]; if (p) weit += p; }
    for (i = 0; i < arr.length; i++) { ok = true; for (j = 0; j < arr[i].length; j++) if (weit.indexOf(arr[i].charAt(j)) >= 0) ok = false; if (ok) a.push(arr[i]); }
    if (!a.length) for (i = 0; i < arr.length; i++) if (weit.indexOf(arr[i].charAt(0)) < 0) a.push(arr[i]);
    if (!a.length) for (i = 0; i < arr.length; i++) { ok = true; for (j = 0; j < arr[i].length; j++) if (meide.indexOf(arr[i].charAt(j)) >= 0) ok = false; if (ok) a.push(arr[i]); }
    if (!a.length) for (i = 0; i < arr.length; i++) if (meide.indexOf(arr[i].charAt(0)) < 0) a.push(arr[i]);
    if (!a.length) a = arr;
    return a[Math.floor(v * a.length)];
  }
  function sx(s, a) { return s ? 1 - a : a; }
  function rand(r) { return r() < 0.5 ? r() * 0.17 : 1 - r() * 0.17; }  /* x-Stelle links oder rechts neben dem Emoji */
  function gestirn(P, r, o, sky) {
    var s = r() < 0.5 ? 0 : 1, x = sx(s, 0.09 + r() * 0.06), y = 0.13 + r() * 0.05, nacht = (sky === 'B' || sky === 'k' || sky === 'v'), sichel = r() < 0.5,
      ch = nacht ? (r() < 0.5 ? 'w' : 'y') : (sky === 'y' || sky === 'o' ? 'w' : 'y');
    if (!o.ok(ch)) return;
    P.ci(x, y, o.klein ? 0.11 : 0.09, ch);
    if (nacht && sichel) P.ci(x + (s ? -0.04 : 0.04), y - 0.025, o.klein ? 0.09 : 0.075, sky);
  }
  function wolken(P, r, o, n, y0, yb) {
    var i; if (!o.ok('w')) return;
    for (i = 0; i < n; i++) P.cloud(sx(i % 2, 0.04 + r() * 0.2), y0 + r() * yb, 0.8 + r() * 0.7);
  }
  function sterne(P, r, o, n, ymax) {
    var i, ch = o.eine(['w', 'y']); if (!ch) return;
    for (i = 0; i < n; i++) P.dot(r(), r() * ymax, ch);
  }
  function tupfen(P, r, o, n, y0, y1, farben) { /* kleine Tupfen links und rechts (Blumen, Muscheln, Steinchen) */
    var i, ch;
    for (i = 0; i < n; i++) { ch = o.eine(farben, i); if (!ch) return; P.dot(rand(r), y0 + r() * (y1 - y0), ch); }
  }

  var WELTEN = {
    wiese: { steht: true, mal: function (P, r, o) {
      var v = pick(r, ['cgd', 'cgd', 'cgd', 'bgd', 'pgd', 'Bdg', 'ogd', 'cdg'], o.meide), sky = v.charAt(0), gras = v.charAt(1), hg = v.charAt(2), hz = 0.58 + r() * 0.12, nacht = sky === 'B';
      o.ok(sky); o.ok(gras); P.bg(sky);
      gestirn(P, r, o, sky);
      if (nacht) sterne(P, r, o, o.klein ? 5 : 14, hz - 0.1); else if (r() < 0.8) wolken(P, r, o, o.klein ? 1 : 2 + (r() < 0.5 ? 1 : 0), 0.1, 0.2);
      if (r() < 0.75 && o.ok(hg)) { P.el(0.1 + r() * 0.25, hz + 0.04, 0.28 + r() * 0.12, 0.09 + r() * 0.07, hg); P.el(0.78 + r() * 0.2, hz + 0.05, 0.3, 0.08 + r() * 0.08, hg); }
      P.rc(0, hz, 1, 1, gras);
      if (o.ok(hg)) tupfen(P, r, { eine: function () { return hg; } }, o.klein ? 3 : 9, hz + 0.05, 0.98, [hg]);
      tupfen(P, r, o, o.klein ? 3 : 8, hz + 0.08, 0.97, ['w', 'y', 'r', 'p']);
    } },

    himmel: { steht: false, mal: function (P, r, o) {
      var sky = pick(r, ['c', 'c', 'b', 'p', 'v'], o.meide), art = r(), i, n;
      o.ok(sky); P.bg(sky);
      gestirn(P, r, o, sky === 'v' ? 'c' : sky);
      n = o.klein ? 2 : 4 + Math.floor(r() * 3);
      if (o.ok('w')) for (i = 0; i < n; i++) P.cloud(sx(i % 2, r() * 0.24), 0.2 + (i / n) * 0.6 + r() * 0.1, 0.8 + r() * 0.8);
      if (art < 0.35) { if (o.ok('w')) for (i = 0; i < 7; i++) P.el(i / 6 + (r() - 0.5) * 0.08, 0.99, 0.12 + r() * 0.05, 0.07 + r() * 0.05, 'w'); }   /* über den Wolken */
      else if (art < 0.7) { var h = pick(r, ['d', 'g', 'b', 'B'], o.meide + sky); if (o.ok(h)) { P.el(0.2 + r() * 0.2, 1.02, 0.4, 0.1 + r() * 0.06, h); P.el(0.85, 1.03, 0.35, 0.09 + r() * 0.07, h); } }   /* Hügel tief unten */
      if (!o.klein && sky !== 'B') { var vch = o.eine(['k', 'B', 'w']); if (vch) for (i = 0; i < 2; i++) { var vx = rand(r), vy = 0.3 + r() * 0.3; P.dot(vx, vy, vch); P.dot(vx + 1.2 / P.W, vy - 1.2 / P.H, vch); P.dot(vx + 2.4 / P.W, vy, vch); } }   /* ferne Vögel */
    } },

    meer: { steht: false, mal: function (P, r, o) {
      var v = pick(r, ['bc', 'bc', 'Bb', 'cb', 'bB', 'aC', 'BC'], o.meide), w = v.charAt(0), h = v.charAt(1), sand = pick(r, ['t', 'y', 's'], o.meide + v), i, x, n;
      o.ok(w); P.bg(w);
      if (o.ok(h)) { for (i = 0; i < 9; i++) P.el(i / 8, 0, 0.08, 0.04 + r() * 0.04, h); if (!o.klein) for (i = 0; i < 3; i++) { x = rand(r); P.ln(x, 0.3 + r() * 0.4, x + 0.06, 0.3 + r() * 0.4, h); } }
      if (o.ok(sand)) { P.rc(0, 0.9, 1, 1, sand); for (i = 0; i < 5; i++) P.el(r(), 0.92, 0.1 + r() * 0.1, 0.04 + r() * 0.03, sand); }
      n = o.klein ? 2 : 4;
      var pf = pick(r, ['d', 'g', 'p', 'o'], o.meide + v + sand);
      if (o.ok(pf)) for (i = 0; i < n; i++) { x = rand(r); P.ln(x, 0.95, x + (r() - 0.5) * 0.04, 0.7 + r() * 0.1, pf); P.ln(x + 1 / P.W, 0.95, x + 1 / P.W + (r() - 0.5) * 0.06, 0.78 + r() * 0.1, pf); }
      var bl = o.eine(['w', 'c']); if (bl) for (i = 0; i < (o.klein ? 3 : 9); i++) P.dot(rand(r), 0.12 + r() * 0.7, bl);
    } },

    strand: { steht: true, mal: function (P, r, o) {
      var v = pick(r, ['cbt', 'cbt', 'pbt', 'oBt', 'cby', 'yBt', 'cBt'], o.meide), sky = v.charAt(0), see = v.charAt(1), sand = v.charAt(2), hz = 0.42 + r() * 0.08, sz = hz + 0.16 + r() * 0.08, i;
      o.ok(sky); o.ok(see); o.ok(sand); P.bg(sky);
      gestirn(P, r, o, sky);
      if (r() < 0.6) wolken(P, r, o, o.klein ? 1 : 2, 0.1, 0.15);
      P.rc(0, hz, 1, 1, see);
      var gl = o.eine(['w', 'c']); if (gl && !o.klein) for (i = 0; i < 4; i++) { var wx = rand(r) - 0.04; P.ln(wx, hz + 0.04 + r() * 0.1, wx + 0.08, hz + 0.04 + r() * 0.1, gl); }
      P.rc(0, sz, 1, 1, sand); for (i = 0; i < 6; i++) P.el(i / 5, sz + 0.01, 0.1 + r() * 0.05, 0.03 + r() * 0.02, sand);
      if (o.stufe >= 2 && r() < 0.5) { var ps = r() < 0.5 ? 0 : 1, pxx = sx(ps, 0.07); if (o.ok('n') && o.ok('d')) { P.ln(pxx, sz + 0.1, sx(ps, 0.1), 0.3, 'n'); P.ln(pxx + 1 / P.W, sz + 0.1, sx(ps, 0.1) + 1 / P.W, 0.3, 'n'); P.el(sx(ps, 0.03), 0.3, 0.09, 0.035, 'd'); P.el(sx(ps, 0.17), 0.3, 0.09, 0.035, 'd'); P.el(sx(ps, 0.1), 0.25, 0.06, 0.04, 'd'); } }
      tupfen(P, r, o, o.klein ? 2 : 7, sz + 0.08, 0.98, ['w', 'p', 'o', 'y']);
    } },

    weltall: { steht: false, mal: function (P, r, o) {
      var bg = pick(r, ['k', 'B', 'k', 'B'], o.meide), i, ch, n = o.klein ? 8 : 12 + Math.floor(P.W * P.H / 60);
      o.ok(bg); P.bg(bg);
      ch = o.eine(['w', 'y']); if (ch) for (i = 0; i < n; i++) P.dot(r(), r(), ch);
      if (!o.klein) { ch = o.eine(['y', 'w'], 1); if (ch) for (i = 0; i < n / 3; i++) P.dot(r(), r(), ch); }
      var pl = pick(r, ['o', 'r', 'v', 'c', 'p', 'g'], o.meide + bg), s = r() < 0.5 ? 0 : 1, px = sx(s, 0.08 + r() * 0.05), py = r() < 0.5 ? 0.14 + r() * 0.06 : 0.84 - r() * 0.06, pr = o.klein ? 0.12 : 0.09 + r() * 0.05;
      if (o.ok(pl)) { P.ci(px, py, pr, pl); if (r() < 0.6) { var rg = o.eine(['s', 'w', 'y', 't']); if (rg) P.ln(px - pr * 1.3, py + 0.02, px + pr * 1.3, py - 0.02, rg); } }
      if (o.stufe >= 1) { var m = o.eine(['s', 'w', 't']); if (m) P.ci(sx(1 - s, 0.07 + r() * 0.06), py > 0.5 ? 0.12 + r() * 0.05 : 0.86 - r() * 0.05, 0.045 + r() * 0.02, m); }
      if (o.stufe >= 2 && r() < 0.5) { var nb = pick(r, ['v', 'B', 'b'], o.meide + bg + pl); if (o.ok(nb)) { P.el(sx(s, 0.85), 0.5 + (r() - 0.5) * 0.3, 0.08, 0.2, nb); for (i = 0; i < 6; i++) P.dot(sx(s, 0.8 + r() * 0.12), 0.35 + r() * 0.3, 'w'); } }
    } },

    nacht: { steht: true, mal: function (P, r, o) {
      var v = pick(r, ['Bd', 'Bk', 'vB', 'kB', 'Bn', 'vk'], o.meide), sky = v.charAt(0), bd = v.charAt(1), hz = 0.66 + r() * 0.1, i;
      o.ok(sky); o.ok(bd); P.bg(sky);
      gestirn(P, r, o, sky);
      sterne(P, r, o, o.klein ? 7 : 10 + Math.floor(P.W / 3), hz - 0.08);
      P.el(0.15 + r() * 0.2, hz + 0.05, 0.4, 0.08 + r() * 0.06, bd); P.el(0.85 - r() * 0.2, hz + 0.06, 0.4, 0.07 + r() * 0.07, bd);
      P.rc(0, hz + 0.05, 1, 1, bd);
      if (o.stufe >= 1 && r() < 0.6) {   /* kleines Haus mit Licht im Fenster */
        var s = r() < 0.5 ? 0 : 1, hx = sx(s, 0.09), hh = o.eine(['k', 'n', 'B']);
        if (hh && hh !== bd) { P.rc(hx - 0.06, hz - 0.1, hx + 0.06, hz + 0.03, hh); P.pg([hx - 0.08, hz - 0.1, hx + 0.08, hz - 0.1, hx, hz - 0.2], hh); var li = o.eine(['y', 'w', 'o']); if (li) P.rc(hx - 0.02, hz - 0.07, hx + 0.02, hz - 0.01, li); }
      }
      if (!o.klein) { var gr = o.eine(['d', 'g', 'k']); if (gr && gr !== bd) tupfen(P, r, { eine: function () { return gr; } }, 8, hz + 0.1, 0.98, [gr]); }
    } },

    tisch: { steht: true, mal: function (P, r, o) {
      var wand = pick(r, ['T', 'P', 'C', 't', 'T', 'p', 'c'], o.meide), art = r(), tz = 0.64 + r() * 0.08, b = o.box, i, j, x, y, n,
        tisch = pick(r, ['n', 't', 'o', 's'], o.meide + wand), tuch;
      o.ok(wand); P.bg(wand);
      if (o.stufe >= 1 && r() < 0.6) { var mu = pick(r, ['w', 'y', 'p', 'c', 't'], o.meide + wand); if (r() < 0.5) { if (o.ok(mu)) for (x = 0.04; x < 1; x += 0.16) P.rc(x, 0, x + 0.035, tz, mu); } else if (o.ok(mu)) for (i = 0; i < 26; i++) P.dot((i % 7) / 7 + ((i / 7 | 0) % 2) * 0.07 + 0.03, (i / 7 | 0) * 0.17 + 0.06, mu); }
      if (art < 0.4) {   /* karierte Decke */
        tuch = pick(r, ['rw', 'bw', 'gw', 'ry', 'pw'], o.meide + wand);
        o.ok(tuch.charAt(0)); o.ok(tuch.charAt(1));
        n = o.klein ? 2 : (o.stufe === 1 ? 3 : 4);
        for (y = Math.floor(tz * P.H); y < P.H; y++) for (x = 0; x < P.W; x++) P.put(x, y, tuch.charAt((((x / n) | 0) + (((y - Math.floor(tz * P.H)) / n) | 0)) % 2));
      } else {
        o.ok(tisch); P.rc(0, tz, 1, 1, tisch);
        var kante = o.eine(['k', 'n', 'o', 's', 'w'].filter(function (c) { return c !== tisch && c !== wand; }));
        if (kante && !o.klein) P.rc(0, tz, 1, tz + 1.2 / P.H, kante);
        if (art > 0.75) { tuch = pick(r, ['w', 'r', 'b', 'y', 'p'], o.meide + wand + tisch); if (o.ok(tuch)) P.pg([0.5 - b.bw * 0.9, 1, 0.5 + b.bw * 0.9, 1, 0.5 + b.bw * 0.75, tz + 0.04, 0.5 - b.bw * 0.75, tz + 0.04], tuch); }
      }
      /* Teller unter dem Essen */
      var te = pick(r, ['w', 's', 'c', 'y'], o.meide + wand + (tuch || tisch));
      if (r() < 0.85 && o.ok(te)) { P.el(b.cx, b.y1 - 0.02, Math.min(0.48, b.bw * 0.68), 0.075, te); }
    } },

    kueche: { steht: true, mal: function (P, r, o) {
      var v = pick(r, ['ws', 'Cw', 'Tw', 'tw', 'Pw', 'cw', 'sw'], o.meide), wand = v.charAt(0), fuge = v.charAt(1), pl = pick(r, ['n', 's', 'k', 't', 'B'], o.meide + v), tz = 0.66 + r() * 0.08, x, y, n, i;
      o.ok(wand); o.ok(pl); P.bg(wand);
      if (!o.klein && o.ok(fuge)) { n = o.stufe === 1 ? 4 : 5; for (y = n - 1; y < tz * P.H; y += n) for (x = 0; x < P.W; x++) P.put(x, y, fuge); for (x = n - 1; x < P.W; x += n) for (y = 0; y < tz * P.H; y++) P.put(x, y, fuge); }
      P.rc(0, tz, 1, 1, pl);
      var ka = o.eine(['w', 's', 'k', 'n'].filter(function (c) { return c !== pl && c !== wand; })); if (ka) P.rc(0, tz, 1, tz + (o.klein ? 1 : 1.6) / P.H, ka);
      if (o.stufe >= 1) {   /* Regal oben mit Töpfen */
        var rg = o.eine(['n', 'k', 's'].filter(function (c) { return c !== wand; }));
        if (rg) { P.rc(0, 0.16, 0.2, 0.16 + 1.3 / P.H, rg); P.rc(0.8, 0.16, 1, 0.16 + 1.3 / P.H, rg); }
        for (i = 0; i < 4; i++) { var tf = o.eine(['r', 'y', 'b', 'o', 'g'], i); if (!tf) break; x = i < 2 ? 0.03 + i * 0.09 : 0.83 + (i - 2) * 0.09; P.rc(x, 0.07 + r() * 0.04, x + 0.055, 0.16, tf); }
      }
      if (r() < 0.6) { var br = o.eine(['t', 'n', 'w', 's'].filter(function (c) { return c !== pl && o.meide.indexOf(c) < 0; })); if (br) P.el(o.box.cx, o.box.y1 - 0.015, Math.min(0.48, o.box.bw * 0.66), 0.06, br); }   /* Brettchen */
    } },

    schnee: { steht: true, mal: function (P, r, o) {
      var sky = pick(r, ['c', 'b', 's', 'B', 'v', 'p'], o.meide), hz = 0.6 + r() * 0.1, i, sch = 'w', sh = pick(r, ['s', 'c'], sky + o.meide);
      if (o.meide.indexOf('w') >= 0 && o.meide.indexOf('c') < 0 && sky !== 'c') { sch = 'w'; }
      o.ok(sky); o.ok(sch); P.bg(sky);
      gestirn(P, r, o, sky === 'v' ? 'B' : sky);
      if (o.stufe >= 1 && o.ok('d')) for (i = 0; i < 4; i++) { var tx = rand(r), th = 0.14 + r() * 0.1; P.pg([tx - 0.045, hz + 0.02, tx + 0.045, hz + 0.02, tx, hz - th], 'd'); P.pg([tx - 0.035, hz - th * 0.4, tx + 0.035, hz - th * 0.4, tx, hz - th - 0.04], 'd'); }
      P.el(0.2 + r() * 0.2, hz + 0.08, 0.45, 0.1 + r() * 0.05, sch); P.el(0.85 - r() * 0.2, hz + 0.09, 0.4, 0.1 + r() * 0.06, sch);
      P.rc(0, hz + 0.08, 1, 1, sch);
      if (!o.klein && o.ok(sh)) { for (i = 0; i < 4; i++) { var lx = rand(r) - 0.05; P.ln(lx, hz + 0.14 + r() * 0.2, lx + 0.1, hz + 0.14 + r() * 0.2, sh); } }
      for (i = 0; i < (o.klein ? 5 : 16); i++) P.dot(r(), r() * hz, sch);
    } },

    wueste: { steht: true, mal: function (P, r, o) {
      var v = pick(r, ['cto', 'cty', 'yto', 'oty', 'pto', 'cyo', 'bty', 'cot'], o.meide), sky = v.charAt(0), sand = v.charAt(1), du = v.charAt(2), hz = 0.56 + r() * 0.12, i;
      o.ok(sky); o.ok(sand); P.bg(sky);
      gestirn(P, r, o, sky);
      if (r() < 0.4 && o.stufe >= 1) { var py = pick(r, ['n', 'o', 'y', 't'], o.meide + sky + sand), ps = r() < 0.5 ? 0 : 1; if (o.ok(py)) { P.pg([sx(ps, -0.04), hz + 0.02, sx(ps, 0.24), hz + 0.02, sx(ps, 0.1), hz - 0.2], py); } }
      P.el(0.2 + r() * 0.3, hz + 0.1, 0.5, 0.12 + r() * 0.04, sand); P.el(0.9 - r() * 0.2, hz + 0.1, 0.4, 0.1 + r() * 0.07, sand);
      P.rc(0, hz + 0.08, 1, 1, sand);
      if (o.ok(du)) { for (i = 0; i < (o.klein ? 2 : 5); i++) { var lx = rand(r) - 0.06, ly = hz + 0.14 + r() * 0.22; P.ln(lx, ly, lx + 0.13, ly + (r() - 0.5) * 0.04, du); } }
      if (o.stufe >= 1 && r() < 0.7 && o.ok('d')) { var ks = r() < 0.5 ? 0 : 1, kx = sx(ks, 0.07 + r() * 0.05), ky = hz + 0.16; P.rc(kx - 1 / P.W, ky - 0.24, kx + 1 / P.W, ky, 'd'); P.rc(kx - 0.05, ky - 0.15, kx, ky - 0.15 + 1.5 / P.H, 'd'); P.rc(kx - 0.05, ky - 0.2, kx - 0.05 + 1.2 / P.W, ky - 0.13, 'd'); P.rc(kx, ky - 0.1, kx + 0.05, ky - 0.1 + 1.5 / P.H, 'd'); P.rc(kx + 0.05 - 1.2 / P.W, ky - 0.17, kx + 0.05, ky - 0.08, 'd'); }
    } },

    wald: { steht: true, mal: function (P, r, o) {
      var v = pick(r, ['dgn', 'dgn', 'gdn', 'noy', 'dgk', 'nyo', 'Bdk'], o.meide), hinten = v.charAt(0), krone = v.charAt(1), stamm = v.charAt(2), boden = pick(r, ['g', 'n', 'd', 't'], o.meide + hinten), hz = 0.68 + r() * 0.08, i, x, w;
      var sky = pick(r, ['c', 'y', 'c', 'p'], o.meide + v);
      o.ok(hinten); o.ok(boden); P.bg(hinten);
      if (o.stufe >= 1 && o.ok(sky)) { P.rc(0, 0, 1, 0.1, sky); for (i = 0; i < 8; i++) P.el(i / 7, 0.11, 0.09, 0.05 + r() * 0.04, hinten); }
      if (!o.klein && o.ok(krone)) for (i = 0; i < 9; i++) P.el(rand(r), 0.15 + r() * 0.4, 0.07 + r() * 0.06, 0.07 + r() * 0.05, krone);
      P.rc(0, hz, 1, 1, boden);
      if (o.ok(stamm) && stamm !== hinten) { w = o.klein ? 0.06 : 0.045; x = 0.02 + r() * 0.04; P.rc(x, 0.3, x + w, hz + 0.08, stamm); x = 0.9 + r() * 0.04; P.rc(x, 0.25, x + w, hz + 0.1, stamm); if (o.ok(krone)) { P.el(0.06, 0.22, 0.13, 0.14, krone); P.el(0.94, 0.18, 0.13, 0.14, krone); } }
      if (!o.klein) { var bl = o.eine([krone, 'o', 'y', 'n'].filter(function (c) { return c !== boden; })); if (bl) tupfen(P, r, { eine: function () { return bl; } }, 8, hz + 0.06, 0.98, [bl]); }
      if (o.stufe >= 2 && r() < 0.6 && o.ok('r')) { x = rand(r); P.rc(x - 0.025, hz + 0.1, x + 0.025, hz + 0.1 + 1.5 / P.H, 'r'); var st = o.eine(['w', 't']); if (st) P.rc(x - 0.006, hz + 0.1 + 1.5 / P.H, x + 0.012, hz + 0.17, st); }
    } },

    stadt: { steht: true, mal: function (P, r, o) {
      var v = pick(r, ['cs', 'cs', 'ps', 'BkY', 'os', 'vB', 'ct', 'bs'], o.meide), sky = v.charAt(0), haus = v.charAt(1), nacht = (sky === 'B' || sky === 'v'), str = pick(r, ['k', 's', 'n'], o.meide + sky + haus), hz = 0.74 + r() * 0.06, x = 0, w, h, i, fy, fx,
        fen, h2;
      o.ok(sky); o.ok(haus); o.ok(str); P.bg(sky);
      gestirn(P, r, o, sky);
      if (!nacht && r() < 0.6) wolken(P, r, o, 1, 0.08, 0.1);
      fen = o.eine(nacht ? ['y', 'w'] : ['w', 'y', 'c', 'k'].filter(function (c) { return c !== sky && c !== haus; }));
      h2 = o.stufe >= 2 ? o.eine(['n', 't', 'B', 'r', 'k'].filter(function (c) { return c !== sky && c !== haus && c !== str && o.meide.indexOf(c) < 0; })) : null;
      i = 0;
      while (x < 1) {
        w = 0.09 + r() * 0.08; h = 0.2 + r() * 0.4;
        P.rc(x, hz - h, x + w, hz, (h2 && i % 3 === 1) ? h2 : haus);
        if (fen && !o.klein) for (fy = hz - h + 0.05; fy < hz - 0.05; fy += 3 / P.H) for (fx = x + 1.2 / P.W; fx < x + w - 1 / P.W; fx += 2 / P.W) if (r() < 0.6) P.dot(fx, fy, fen);
        x += w + (r() < 0.3 ? 0.02 : 0); i++;
      }
      P.rc(0, hz, 1, 1, str);
      var li = o.eine(['w', 'y', 's'].filter(function (c) { return c !== str; })); if (li) for (x = 0.02; x < 1; x += 0.16) P.rc(x, 0.9, x + 0.08, 0.9 + 1.1 / P.H, li);
    } },

    buehne: { steht: true, mal: function (P, r, o) {
      var v = pick(r, ['Br', 'kr', 'vr', 'Bv', 'kb', 'nr', 'Bp', 'ko'], o.meide), hinten = v.charAt(0), vorh = v.charAt(1), boden = pick(r, ['n', 't', 's', 'o'], o.meide + v), hz = 0.72 + r() * 0.06, i, b = o.box, vw = o.klein ? 0.1 : 0.08 + r() * 0.04;
      o.ok(hinten); o.ok(vorh); o.ok(boden); P.bg(hinten);
      if (!o.klein) { var st = o.eine(['y', 'w']); if (st) for (i = 0; i < 10; i++) P.dot(rand(r) * 0.8 + 0.1, 0.18 + r() * 0.45, st); }
      P.rc(0, hz, 1, 1, boden);
      var lt = pick(r, ['y', 'w', 't'], o.meide + boden + hinten); if (r() < 0.8 && o.ok(lt)) P.el(b.cx, Math.min(0.97, b.y1 - 0.01), Math.min(0.46, b.bw * 0.7), 0.07, lt);   /* Lichtkegel am Boden */
      P.rc(0, 0, vw, 1, vorh); P.rc(1 - vw, 0, 1, 1, vorh); P.rc(0, 0, 1, 0.09, vorh);
      for (i = 0; i < 9; i++) P.el(i / 8, 0.09, 0.066, 0.05, vorh);
      var fa = o.eine(['k', 'B', 'n', 'y'].filter(function (c) { return c !== vorh && c !== hinten; })); if (fa && !o.klein) { P.ln(vw / 2, 0.1, vw / 2, 1, fa); P.ln(1 - vw / 2, 0.1, 1 - vw / 2, 1, fa); }
      var la = o.eine(['y', 'w']); if (la) for (i = 0; i < (o.klein ? 3 : 6); i++) P.dot(0.15 + i * (o.klein ? 0.3 : 0.14), 0.03, la);
    } },

    zimmer: { steht: true, mal: function (P, r, o) {
      var wand = pick(r, ['T', 'P', 'C', 't', 'p', 'c', 'T'], o.meide), boden = pick(r, ['n', 't', 's', 'o'], o.meide + wand), hz = 0.66 + r() * 0.08, b = o.box, s = r() < 0.5 ? 0 : 1, x, i,
        tep = pick(r, ['r', 'b', 'v', 'o', 'g', 'p', 'y', 'w'], o.meide + wand + boden);
      o.ok(wand); o.ok(boden); P.bg(wand);
      if (o.stufe >= 2 && r() < 0.5) { var mu = pick(r, ['w', 'y', 'p', 'c', 't'], o.meide + wand); if (o.ok(mu)) for (x = 0.03; x < 1; x += 0.12) P.rc(x, 0, x + 0.03, hz, mu); }
      P.rc(0, hz, 1, 1, boden);
      if (r() < 0.85 && o.ok(tep)) P.el(b.cx, Math.min(0.96, b.y1 - 0.01), Math.min(0.48, b.bw * 0.75), 0.085, tep);   /* Teppich */
      var le = o.eine(['w', 'k', 'n', 's'].filter(function (c) { return c !== wand && c !== boden; })); if (le && !o.klein) P.rc(0, hz - 1.1 / P.H, 1, hz, le);
      /* Fenster in einer oberen Ecke */
      var gl = pick(r, ['c', 'B', 'b'], wand + o.meide), ra = o.eine(['w', 'n', 'k', 's'].filter(function (c) { return c !== wand && c !== gl; }));
      if (ra && o.ok(gl)) { var fx0 = sx(s, 0.02), fx1 = sx(s, 0.2), a = Math.min(fx0, fx1), e = Math.max(fx0, fx1); P.rc(a, 0.08, e, 0.4, ra); P.rc(a + 1.1 / P.W, 0.08 + 1.1 / P.H, e - 1.1 / P.W, 0.4 - 1.1 / P.H, gl); if (!o.klein) { P.ln((a + e) / 2, 0.09, (a + e) / 2, 0.39, ra); } }
      /* Bild an der anderen Seite */
      if (o.stufe >= 1) { var bi = o.eine(['r', 'y', 'g', 'b', 'p', 'o'].filter(function (c) { return c !== wand; }), 2), rr = o.eine(['n', 'k', 'w'].filter(function (c) { return c !== wand; })); if (bi && rr) { var c0 = sx(1 - s, 0.04), c1 = sx(1 - s, 0.17), a2 = Math.min(c0, c1), e2 = Math.max(c0, c1); P.rc(a2, 0.14, e2, 0.32, rr); P.rc(a2 + 1.1 / P.W, 0.14 + 1.1 / P.H, e2 - 1.1 / P.W, 0.32 - 1.1 / P.H, bi); } }
    } }
  };

  /* kleine Begleiter je Umgebung (nur bei großen Bildern) */
  var BEGLEITER = {
    wiese: ['🌼', '🌷', '🍄', '🐞', '🦋', '🐌'], himmel: ['🐦', '🎈', '🦋'], meer: ['🐠', '🐚', '🐟', '🐡'], strand: ['🐚', '🦀', '🏐'],
    weltall: ['⭐', '🪐', '🛸'], nacht: ['⭐', '🦉'], tisch: ['🍒', '🍓', '🧁', '🍋'], kueche: ['🍅', '🧀', '🥕', '🥚'], schnee: ['⛄', '🌲'],
    wueste: ['🌵', '🦎'], wald: ['🍄', '🌰', '🍂', '🐿️'], stadt: [], buehne: ['🎵', '⭐', '🎈'], zimmer: ['🧸', '⚽', '🧩', '🎲']
  };

  /* ------------------------------------------------------------------ Motiv bauen ------------------------------------------------------------------ */
  function waechter(max, meide) {
    var s = '';
    function ok(ch) { if (!ch || GRUND.indexOf(ch) < 0) return false; if (s.indexOf(ch) >= 0) return true; if (s.length >= max) return false; s += ch; return true; }
    /* eine(farben, versatz): nimmt eine der Farben – am liebsten eine, die schon im Bild ist; sonst eine neue, wenn noch Platz ist */
    function eine(arr, v) {
      var i, a = [], c;
      for (i = 0; i < arr.length; i++) if (s.indexOf(arr[i]) >= 0) a.push(arr[i]);
      if (a.length && (v === undefined || s.length >= max)) return a[(v || 0) % a.length];
      if (s.length < max) { for (i = 0; i < arr.length; i++) { c = arr[(i + (v || 0)) % arr.length]; if (meide.indexOf(c) < 0 && ok(c)) return c; } }
      return a.length ? a[(v || 0) % a.length] : null;
    }
    return { ok: ok, eine: eine, alle: function () { return s; } };
  }

  function setzen(P, z, x0, y0) { var x, y, k; for (y = 0; y < z.h; y++) for (x = 0; x < z.w; x++) { k = z.c[y * z.w + x]; if (k) P.set(x0 + x, y0 + y, k); } }

  function malen(P, r, ent) {
    var W = P.W, H = P.H, info = palInfo(P), stufe = W <= 24 ? 0 : (W <= 32 ? 1 : 2), klein = stufe === 0,
      K = W <= 24 ? 8 : (W <= 32 ? 9 : (W <= 36 ? 11 : 12)), minCnt = Math.max(3, Math.round(W * H * 0.004)),
      welt = WELTEN[ent.welt] || WELTEN.wiese, gr = klein ? 0.9 + r() * 0.07 : 0.7 + r() * 0.15, rx = r(), ry = r(), rb = r(), rb2 = r(),
      z = null, x0 = 0, y0 = 0, meide = '', o, lim, i, x, y, k, u, nx, ny, kon = 0, ges = 0, um, uh = [], eh = [], bu, be, cand, sc, bs, bc, D = [1, 0, -1, 0, 0, 1, 0, -1], spiel;
    LETZT.length = 0;

    if (typeof document !== 'undefined' && geht(ent.e)) {
      z = rastern(roh(ent.e), Math.round(W * (klein ? 0.92 : 0.84)), Math.max(3, Math.round(H * gr)), info);
      meide = randFarben(z, info);
      spiel = Math.max(0, Math.floor((W - z.w) / 2) - 1);
      x0 = Math.round((W - z.w) / 2 + (rx - 0.5) * 2 * Math.min(spiel, W * 0.09));
      if (welt.steht) y0 = H - z.h - Math.min(Math.max(0, H - z.h - 1), Math.round(ry * H * 0.06) + (klein ? 0 : 1));
      else y0 = Math.round((H - z.h) / 2 + (ry - 0.5) * Math.min(H - z.h, H * 0.1));
      y0 = Math.max(0, Math.min(H - z.h, y0));
    }
    o = waechter(stufe === 0 ? 3 : (stufe === 1 ? 4 : 5), meide);
    o.meide = meide; o.klein = klein; o.stufe = stufe;
    o.box = z ? { cx: (x0 + z.w / 2) / W, y1: (y0 + z.h) / H, y0: y0 / H, bw: z.w / W } : { cx: 0.5, y1: 0.95, y0: 0.2, bw: 0.5 };
    welt.mal(P, r, o);
    if (!z) return;

    lim = begrenzen(P, info, z, K, minCnt);

    /* kleiner Begleiter hinter dem Emoji (nur große Bilder); er benutzt ausschließlich Farben, die schon im Bild sind */
    if (W >= 40 && rb < 0.55) begleiter(P, info, ent, rb2, lim, x0, y0, z, welt.steht);

    /* Hebt sich der Rand von der Umgebung ab? Sonst einen Umriss setzen. */
    for (y = 0; y < z.h; y++) for (x = 0; x < z.w; x++) {
      k = z.c[y * z.w + x]; if (!k) continue;
      for (i = 0; i < 8; i += 2) {
        nx = x + D[i]; ny = y + D[i + 1];
        if (nx >= 0 && ny >= 0 && nx < z.w && ny < z.h && z.c[ny * z.w + nx]) continue;
        u = P.get(x0 + nx, y0 + ny); if (!u) continue;
        ges++; if (u === k || dE(info, u, k) < 15 || (info.L[u - 1][0] < 42 && info.L[k - 1][0] < 42)) kon++;   /* gleich, sehr ähnlich oder dunkel auf dunkel */
        uh[u] = (uh[u] || 0) + 1; eh[k] = (eh[k] || 0) + 1;
      }
    }
    if (ges && kon > ges * 0.25) {
      bu = 0; be = 0; for (i = 1; i <= info.n; i++) { if ((uh[i] || 0) > (uh[bu] || 0)) bu = i; if ((eh[i] || 0) > (eh[be] || 0)) be = i; }
      cand = [info.keys.indexOf('k') + 1, info.keys.indexOf('w') + 1, info.keys.indexOf('B') + 1]; bs = -1; bc = cand[0];
      for (i = 0; i < cand.length; i++) { if (!cand[i]) continue; sc = Math.min(dE(info, cand[i], bu), dE(info, cand[i], be)) + ((lim.fest[cand[i]] || lim.keep.indexOf(cand[i]) >= 0) ? 8 : 0); if (sc > bs) { bs = sc; bc = cand[i]; } }
      if (!lim.fest[bc] && lim.keep.indexOf(bc) < 0 && lim.voll && lim.keep.length > 2) {   /* Platz für die Umriss-Farbe schaffen */
        um = lim.keep[lim.keep.length - 1]; bs = 1e9; k = lim.keep[0];
        for (i = 0; i < lim.keep.length - 1; i++) { sc = dE(info, um, lim.keep[i]); if (sc < bs) { bs = sc; k = lim.keep[i]; } }
        for (i = 0; i < z.c.length; i++) if (z.c[i] === um) z.c[i] = k;
      }
      for (y = -1; y <= z.h; y++) for (x = -1; x <= z.w; x++) {
        if (x >= 0 && y >= 0 && x < z.w && y < z.h && z.c[y * z.w + x]) continue;
        for (i = 0; i < 8; i += 2) { nx = x + D[i]; ny = y + D[i + 1]; if (nx >= 0 && ny >= 0 && nx < z.w && ny < z.h && z.c[ny * z.w + nx]) { P.set(x0 + x, y0 + y, bc); break; } }
      }
    }
    setzen(P, z, x0, y0);
    LETZT.push({ x0: x0 - 1, y0: y0 - 1, w: z.w + 2, h: z.h + 2, z: z, zx: x0, zy: y0 });
  }
  /* 14.12.: wo stehen Emoji (mit Umriss)? Das Bildwerk färbt dann nur die Umgebung in Stimmung, das Emoji bleibt wie es ist */
  var LETZT = [];
  function maske(W, H) {
    var m = new Uint8Array(W * H), j, b, x, y, X, Y, k;
    for (j = 0; j < LETZT.length; j++) {
      b = LETZT[j];
      for (y = 0; y < b.z.h; y++) for (x = 0; x < b.z.w; x++) {
        if (!b.z.c[y * b.z.w + x]) continue;
        for (Y = -1; Y <= 1; Y++) for (X = -1; X <= 1; X++) { k = b.zx + x + X; var yy = b.zy + y + Y; if (k >= 0 && yy >= 0 && k < W && yy < H) m[yy * W + k] = 1; }
      }
    }
    return m;
  }
  function stempel(P, e, maxW, maxH) {
    if (typeof document === 'undefined' || !geht(e)) return null;
    return rastern(roh(e), maxW, maxH, palInfo(P));
  }

  function begleiter(P, info, ent, rb, lim, x0, y0, z, steht) {
    var pool = BEGLEITER[ent.welt] || [], W = P.W, H = P.H, e, b, i, k, t, bd, d, best, erlaubt = [], links, bx, by, hh;
    if (!pool.length) return;
    e = pool[Math.floor(rb * 997) % pool.length];
    if (e === ent.e || !geht(e)) return;
    for (i = 1; i <= info.n; i++) if (lim.fest[i] || lim.keep.indexOf(i) >= 0) erlaubt.push(i);
    if (erlaubt.length < 3) return;
    hh = Math.round(H * (0.22 + (rb * 31 % 1) * 0.06));
    b = rastern(roh(e), hh + 2, hh, info);
    for (i = 0; i < b.c.length; i++) {
      k = b.c[i]; if (!k || erlaubt.indexOf(k) >= 0) continue;
      bd = 1e9; best = erlaubt[0]; for (t = 0; t < erlaubt.length; t++) { d = dE(info, k, erlaubt[t]); if (d < bd) { bd = d; best = erlaubt[t]; } }
      b.c[i] = best;
    }
    links = (x0 > W - (x0 + z.w)) ? true : (x0 < W - (x0 + z.w) ? false : (rb * 7 % 1) < 0.5);
    if (Math.max(x0, W - x0 - z.w) < b.w * 0.6) return;                       /* kein Platz neben dem Emoji */
    bx = links ? Math.max(0, x0 - b.w - 1) : Math.min(W - b.w, x0 + z.w + 1);
    by = steht ? H - b.h - 1 : (links ? 1 + Math.round(H * 0.05) : H - b.h - 1 - Math.round(H * 0.05));
    /* nur setzen, wenn er sich von seiner Umgebung abhebt (sonst sähe man nur Fetzen) */
    var gleich = 0, n = 0, x, y;
    for (y = 0; y < b.h; y++) for (x = 0; x < b.w; x++) { k = b.c[y * b.w + x]; if (k) { n++; if (P.get(bx + x, by + y) === k) gleich++; } }
    if (!n || gleich > n * 0.3) return;
    setzen(P, b, bx, by);
    LETZT.push({ z: b, zx: bx, zy: by });
  }

  function motiv(i) {
    var n = LISTE.length, idx = ((Math.floor(i) % n) + n) % n, ent = LISTE[idx], k = 0;
    while (typeof document !== 'undefined' && (!geht(ent.e) || ent.aus) && k < 60) { k++; ent = LISTE[(idx + k * 37) % n]; }   /* festgelegter Ersatz */
    return { id: 'emoji_' + i, name: ent.name, bg: ent.bg, emoji: ent.e, welt: ent.welt, kat: ent.kat, mal: function (P, r) { malen(P, r, ent); } };
  }

  /* Wie „füllig“ ist das Emoji? Anteil deckender Pixel in seinem Rahmen (0..1). Dünne, strichartige Dinge liegen unter etwa 0,4. */
  function dichte(e) {
    var ras, x, y, n = 0;
    if (typeof document === 'undefined' || !geht(e)) return 0;
    ras = roh(e); if (ras.leer) return 0;
    for (y = ras.y0; y <= ras.y1; y += 2) for (x = ras.x0; x <= ras.x1; x += 2) if (ras.d[(y * CV + x) * 4 + 3] >= 128) n++;
    return n * 4 / ((ras.x1 - ras.x0 + 1) * (ras.y1 - ras.y0 + 1));
  }

  /* Eignet sich Nummer i für ganz kleine Bilder (20 x 15)? Ja bei fülligen, kompakten Emoji (Gesichter, Obst, Bälle …). */
  var EINF = {};
  function einfach(i) {
    var ent = LISTE[((Math.floor(i) % LISTE.length) + LISTE.length) % LISTE.length];
    if (!EINF.hasOwnProperty(ent.e)) EINF[ent.e] = dichte(ent.e) >= 0.6;
    return EINF[ent.e];
  }

  window.AgEmoji = {
    dichte: dichte, einfach: einfach, stempel: stempel, maske: maske,
    liste: LISTE, anzahl: LISTE.length, geht: geht, motiv: motiv, welten: Object.keys(WELTEN),
    /* Nummern aller Emoji, die dieses Gerät malen kann */
    verfuegbar: function () { var a = [], i; for (i = 0; i < LISTE.length; i++) if (geht(LISTE[i].e)) a.push(i); return a; },
    /* Anzahl je Kategorie, z. B. {Tiere: 110, …} */
    kategorien: function () { var k = {}, i; for (i = 0; i < LISTE.length; i++) k[LISTE[i].kat] = (k[LISTE[i].kat] || 0) + 1; return k; }
  };
})();

/* ───── stufe3/optik/hintergruende.js ───── */
/* ============================================================================
   Ameisen-Puzzle – 12 weitere Seiten-Hintergründe (Stufe 3, Optik)
   ----------------------------------------------------------------------------
   Gleiche Bauart wie der Block „Hintergrund passend zum Bild“ im Spielkern:
     T = Kantenlänge des Muster-Kästchens (wiederholt sich nahtlos)
     g = Farbverlauf(e) als CSS, liegen unter dem Muster (je 100 % x 100 %)
     p = Malfunktion p(r, put, T, BGM):
           r    Zufall 0..1 (fest je Thema, also immer dasselbe Bild)
           put  put(x, y, function (c) {...}) malt an x/y und – am Rand – auch gegenüber
           BGM  die Mal-Helfer aus dem Kern (dot, circ, tuft, flower, leaf, star, cloud, arcs ...)
   WICHTIG wie im Kern: Zufall immer VOR put() ziehen (put malt bis zu 9-mal).
   Alles hell und ruhig, damit Ameisen, Erdloch und Kacheln gut zu sehen bleiben.
   Eigene neue Mal-Helfer stehen in AgHintergruende._helfer.
   ============================================================================ */
(function () {
  'use strict';
  var PI2 = 6.2832;

  var H = {
    /* n x n Felder, in jedem eins, jede zweite Reihe versetzt (wie bgGrid im Kern) */
    raster: function (r, T, n, f) {
      var i, j;
      for (j = 0; j < n; j++) for (i = 0; i < n; i++) f((i + (j % 2) * 0.5 + 0.15 + 0.7 * r()) * T / n, (j + 0.15 + 0.7 * r()) * T / n);
    },
    rund: function (c, x, y, w, h, rd) {
      c.moveTo(x + rd, y); c.lineTo(x + w - rd, y); c.quadraticCurveTo(x + w, y, x + w, y + rd);
      c.lineTo(x + w, y + h - rd); c.quadraticCurveTo(x + w, y + h, x + w - rd, y + h);
      c.lineTo(x + rd, y + h); c.quadraticCurveTo(x, y + h, x, y + h - rd);
      c.lineTo(x, y + rd); c.quadraticCurveTo(x, y, x + rd, y);
    },
    /* Schneeflocke: sechs Arme mit kleinen Zacken */
    flocke: function (c, s, a, col) {
      var k;
      c.rotate(a); c.strokeStyle = col; c.lineWidth = Math.max(1.1, s * 0.16); c.lineCap = 'round'; c.beginPath();
      for (k = 0; k < 6; k++) {
        c.moveTo(0, 0); c.lineTo(0, -s);
        c.moveTo(0, -s * 0.58); c.lineTo(-s * 0.26, -s * 0.84);
        c.moveTo(0, -s * 0.58); c.lineTo(s * 0.26, -s * 0.84);
        c.rotate(PI2 / 6);
      }
      c.stroke();
    },
    /* Getreide-Ähre: Halm und Körner links/rechts */
    aehre: function (c, s, a, col, halm) {
      var k;
      c.rotate(a); c.strokeStyle = halm; c.lineWidth = 1.5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, s * 1.3); c.quadraticCurveTo(s * 0.12, s * 0.4, 0, -s * 0.2); c.stroke();
      c.fillStyle = col; c.beginPath();
      for (k = 0; k < 4; k++) {
        c.moveTo(-s * 0.2, -k * s * 0.3); c.ellipse(-s * 0.2, -k * s * 0.3, s * 0.16, s * 0.27, -0.5, 0, PI2);
        c.moveTo(s * 0.2, -k * s * 0.3); c.ellipse(s * 0.2, -k * s * 0.3, s * 0.16, s * 0.27, 0.5, 0, PI2);
      }
      c.moveTo(0, -s * 1.18); c.ellipse(0, -s * 1.18, s * 0.15, s * 0.27, 0, 0, PI2);
      c.fill();
    },
    /* Eichel: Nuss mit Hütchen */
    eichel: function (c, s, a, nuss, hut) {
      c.rotate(a);
      c.fillStyle = nuss; c.beginPath(); c.ellipse(0, s * 0.25, s * 0.5, s * 0.72, 0, 0, PI2); c.fill();
      c.fillStyle = hut; c.beginPath(); c.ellipse(0, -s * 0.25, s * 0.62, s * 0.42, 0, Math.PI, PI2); c.closePath(); c.fill();
      c.strokeStyle = hut; c.lineWidth = 1.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -s * 0.66); c.lineTo(s * 0.12, -s * 0.95); c.stroke();
    },
    loeffel: function (c, s, a, col) {
      c.rotate(a); c.fillStyle = col; c.strokeStyle = col; c.lineWidth = s * 0.22; c.lineCap = 'round';
      c.beginPath(); c.ellipse(0, -s * 0.72, s * 0.34, s * 0.46, 0, 0, PI2); c.fill();
      c.beginPath(); c.moveTo(0, -s * 0.3); c.lineTo(0, s * 1.1); c.stroke();
    },
    gabel: function (c, s, a, col) {
      c.rotate(a); c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
      c.lineWidth = s * 0.22; c.beginPath(); c.moveTo(0, -s * 0.25); c.lineTo(0, s * 1.1); c.stroke();
      c.lineWidth = s * 0.14; c.beginPath();
      c.moveTo(-s * 0.3, -s * 1.1); c.lineTo(-s * 0.3, -s * 0.55); c.quadraticCurveTo(-s * 0.3, -s * 0.25, 0, -s * 0.25);
      c.quadraticCurveTo(s * 0.3, -s * 0.25, s * 0.3, -s * 0.55); c.lineTo(s * 0.3, -s * 1.1);
      c.moveTo(0, -s * 1.1); c.lineTo(0, -s * 0.3); c.stroke();
    },
    /* Haus-Umriss mit Fenstern (für die Stadt); dach: 0 = flach, 1 = Giebel */
    haus: function (c, w, h, col, fen, dach) {
      var i, j, nx = Math.max(1, Math.round(w / 9)), ny = Math.max(1, Math.round(h / 11)), fw = w / (nx * 2 + 1), fh = h / (ny * 2 + 1);
      c.fillStyle = col; c.beginPath(); H.rund(c, -w / 2, -h, w, h, 2);
      if (dach) { c.moveTo(-w / 2 - 2, -h + 1); c.lineTo(0, -h - w * 0.42); c.lineTo(w / 2 + 2, -h + 1); c.closePath(); }
      c.fill();
      c.fillStyle = fen; c.beginPath();
      for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) c.rect(-w / 2 + fw * (1 + 2 * i), -h + fh * (1 + 2 * j), fw, fh);
      c.fill();
    },
    ballon: function (c, s, col, glanz, schnur) {
      c.strokeStyle = schnur; c.lineWidth = 1.1; c.lineCap = 'round'; c.beginPath();
      c.moveTo(0, s * 1.05); c.bezierCurveTo(s * 0.35, s * 1.5, -s * 0.35, s * 1.9, s * 0.1, s * 2.4); c.stroke();
      c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, s * 0.82, s, 0, 0, PI2);
      c.moveTo(-s * 0.16, s * 1.14); c.lineTo(0, s * 0.94); c.lineTo(s * 0.16, s * 1.14); c.closePath(); c.fill();
      c.fillStyle = glanz; c.beginPath(); c.ellipse(-s * 0.32, -s * 0.38, s * 0.16, s * 0.3, 0.5, 0, PI2); c.fill();
    },
    /* Luftschlange: kleine Wellenlinie */
    schlange: function (c, s, a, col) {
      c.rotate(a); c.strokeStyle = col; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath();
      c.moveTo(-s, 0); c.bezierCurveTo(-s * 0.66, -s * 0.6, -s * 0.33, s * 0.6, 0, 0); c.bezierCurveTo(s * 0.33, -s * 0.6, s * 0.66, s * 0.6, s, 0); c.stroke();
    },
    /* Bauklotz: abgerundetes Quadrat, oben etwas heller (Licht von oben links) */
    klotz: function (c, s, a, col, hell) {
      c.rotate(a);
      c.fillStyle = col; c.beginPath(); H.rund(c, -s, -s, 2 * s, 2 * s, s * 0.34); c.fill();
      c.fillStyle = hell; c.beginPath(); H.rund(c, -s * 0.72, -s * 0.74, s * 1.44, s * 0.6, s * 0.24); c.fill();
    },
    herz: function (c, s, a, col) {
      c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(0, s * 0.9);
      c.bezierCurveTo(-s * 1.5, -s * 0.2, -s * 0.7, -s * 1.2, 0, -s * 0.4);
      c.bezierCurveTo(s * 0.7, -s * 1.2, s * 1.5, -s * 0.2, 0, s * 0.9); c.fill();
    },
    /* Achtelnote */
    note: function (c, s, a, col) {
      c.rotate(a); c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.ellipse(-s * 0.2, s * 0.75, s * 0.42, s * 0.3, -0.4, 0, PI2); c.fill();
      c.lineWidth = s * 0.16; c.beginPath(); c.moveTo(s * 0.17, s * 0.68); c.lineTo(s * 0.17, -s);
      c.quadraticCurveTo(s * 0.3, -s * 0.45, s * 0.8, -s * 0.25); c.stroke();
    },
    /* zwei Achtel mit Balken */
    noten2: function (c, s, a, col) {
      c.rotate(a); c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.ellipse(-s * 0.72, s * 0.78, s * 0.38, s * 0.27, -0.4, 0, PI2);
      c.moveTo(s * 0.9, s * 0.58); c.ellipse(s * 0.52, s * 0.58, s * 0.38, s * 0.27, -0.4, 0, PI2); c.fill();
      c.lineWidth = s * 0.15; c.beginPath(); c.moveTo(-s * 0.38, s * 0.72); c.lineTo(-s * 0.38, -s * 0.72); c.moveTo(s * 0.86, s * 0.52); c.lineTo(s * 0.86, -s * 0.92); c.stroke();
      c.lineWidth = s * 0.3; c.lineCap = 'butt'; c.beginPath(); c.moveTo(-s * 0.45, -s * 0.66); c.lineTo(s * 0.93, -s * 0.86); c.stroke();
    },
    /* Muschel: Fächer mit Rippen */
    muschel: function (c, s, a, col, rippe) {
      var k, w;
      c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(0, s * 0.7);
      c.bezierCurveTo(-s * 1.5, s * 0.3, -s * 1.1, -s * 1.1, 0, -s * 0.9);
      c.bezierCurveTo(s * 1.1, -s * 1.1, s * 1.5, s * 0.3, 0, s * 0.7); c.fill();
      c.strokeStyle = rippe; c.lineWidth = 1.1; c.lineCap = 'round'; c.beginPath();
      for (k = -2; k <= 2; k++) { w = k * 0.42; c.moveTo(0, s * 0.55); c.lineTo(Math.sin(w) * s * 0.85, -Math.cos(w) * s * 0.72); }
      c.stroke();
    },
    seestern: function (c, s, a, col, punkt) {
      var k, w;
      c.rotate(a); c.fillStyle = col; c.beginPath();
      for (k = 0; k < 5; k++) {
        w = k * PI2 / 5 - Math.PI / 2;
        if (!k) c.moveTo(Math.cos(w) * s, Math.sin(w) * s);
        c.quadraticCurveTo(Math.cos(w + 0.3) * s * 0.42, Math.sin(w + 0.3) * s * 0.42, Math.cos(w + PI2 / 10) * s * 0.4, Math.sin(w + PI2 / 10) * s * 0.4);
        c.quadraticCurveTo(Math.cos(w + PI2 / 5 - 0.3) * s * 0.42, Math.sin(w + PI2 / 5 - 0.3) * s * 0.42, Math.cos(w + PI2 / 5) * s, Math.sin(w + PI2 / 5) * s);
      }
      c.fill();
      c.fillStyle = punkt; c.beginPath();
      for (k = 0; k < 5; k++) { w = k * PI2 / 5 - Math.PI / 2; c.moveTo(Math.cos(w) * s * 0.5 + 1, Math.sin(w) * s * 0.5); c.arc(Math.cos(w) * s * 0.5, Math.sin(w) * s * 0.5, 1, 0, PI2); }
      c.moveTo(1.2, 0); c.arc(0, 0, 1.2, 0, PI2); c.fill();
    },
    tulpe: function (c, s, col, stiel) {
      c.strokeStyle = stiel; c.lineWidth = 1.7; c.lineCap = 'round'; c.beginPath();
      c.moveTo(0, 0); c.quadraticCurveTo(s * 0.15, s * 0.8, 0, s * 1.6);
      c.moveTo(0, s * 1.3); c.quadraticCurveTo(s * 0.7, s * 1.1, s * 0.75, s * 0.45); c.stroke();
      c.fillStyle = col; c.beginPath(); c.moveTo(-s * 0.55, -s * 0.9);
      c.lineTo(-s * 0.27, -s * 0.5); c.lineTo(0, -s); c.lineTo(s * 0.27, -s * 0.5); c.lineTo(s * 0.55, -s * 0.9);
      c.quadraticCurveTo(s * 0.75, s * 0.25, 0, s * 0.25); c.quadraticCurveTo(-s * 0.75, s * 0.25, -s * 0.55, -s * 0.9); c.fill();
    },
    /* Holz-Maserung: lange, ganz flache Welle */
    maser: function (c, L, h, col, lw) {
      c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath();
      c.moveTo(-L, 0); c.bezierCurveTo(-L * 0.4, -h, L * 0.3, h, L, 0); c.stroke();
    },
    astloch: function (c, s, col, kern) {
      c.strokeStyle = col; c.lineWidth = 1.2; c.beginPath();
      c.ellipse(0, 0, s * 1.9, s, 0, 0, PI2); c.moveTo(s * 1.25, 0); c.ellipse(0, 0, s * 1.25, s * 0.62, 0, 0, PI2); c.stroke();
      c.fillStyle = kern; c.beginPath(); c.ellipse(0, 0, s * 0.62, s * 0.3, 0, 0, PI2); c.fill();
    },
    huegel: function (c, s, col) {
      c.fillStyle = col; c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * 0.7, s, 0); c.closePath(); c.fill();
    }
  };

  function aus(r, liste) { return liste[Math.floor(r() * liste.length)]; }

  window.AgHintergruende = {
    _helfer: H,
    _namen: { schnee: 'Nieve', abendhimmel: 'Cielo al atardecer', bauernhof: 'Granja', herbst: 'Otoño', kueche: 'Cocina', stadt: 'Ciudad',
      fest: 'Fiesta', kinderzimmer: 'Cuarto infantil', musik: 'Música', strand: 'Playa', blumenwiese: 'Prado florido', holztisch: 'Mesa de madera' },

    /* Schnee: kühles Hellblau, weiße Flocken, ein paar weiche Schneehügel */
    schnee: { T: 220, g: ['linear-gradient(#e9f3fb,#d3e5f3)'], p: function (r, put, T, BGM) {
      H.raster(r, T, 2, function (x, y) { var s = 22 + r() * 10; put(x, y, function (c) { H.huegel(c, s, 'rgba(255,255,255,.5)'); }); });
      H.raster(r, T, 5, function (x, y) { var rd = 1 + r() * 1.5; put(x, y, function (c) { BGM.dot(c, rd, 'rgba(255,255,255,.9)'); }); });
      H.raster(r, T, 3, function (x, y) { var s = 6 + r() * 4, a = r() * 1.05; put(x, y, function (c) { H.flocke(c, s, a, 'rgba(255,255,255,.95)'); }); });
      H.raster(r, T, 2, function (x, y) { var s = 4 + r() * 2, a = r() * 1.05; put(x, y, function (c) { H.flocke(c, s, a, 'rgba(120,165,205,.4)'); }); });
    } },

    /* Abendhimmel: helles Pfirsich bis Flieder, rosa Wölkchen, erste Sterne, Vögel */
    abendhimmel: { T: 260, g: ['linear-gradient(#ffe2b8,#ffd0b5 35%,#f3c6d2 68%,#d9c7ea)'], p: function (r, put, T, BGM) {
      H.raster(r, T, 2, function (x, y) { var s = 19 + r() * 9; put(x, y, function (c) { BGM.cloud(c, s, 'rgba(255,244,236,.8)', 'rgba(214,120,130,.22)'); }); });
      H.raster(r, T, 4, function (x, y) { var s = 2.4 + r() * 2.2; if (r() < 0.55) put(x, y, function (c) { BGM.star(c, s, 'rgba(255,255,255,.9)'); }); });
      H.raster(r, T, 3, function (x, y) { var s = 5 + r() * 3; if (r() < 0.4) put(x, y, function (c) { BGM.arcs(c, s, 0.6, 'rgba(120,70,100,.4)', 1.4); }); });
    } },

    /* Bauernhof: Stoppelfeld in Strohgelb mit Ähren, Grasbüscheln und Gänseblümchen */
    bauernhof: { T: 220, g: ['repeating-linear-gradient(90deg,rgba(190,150,60,.09) 0 3px,rgba(190,150,60,0) 3px 22px)', 'linear-gradient(#f8efc0,#ecdf9c)'], p: function (r, put, T, BGM) {
      H.raster(r, T, 4, function (x, y) { var s = 5 + r() * 3; put(x, y, function (c) { BGM.tuft(c, s, 'rgba(120,150,50,.4)'); }); });
      H.raster(r, T, 3, function (x, y) { var s = 8 + r() * 3, a = (r() - 0.5) * 1.1; put(x, y, function (c) { H.aehre(c, s, a, 'rgba(206,150,40,.55)', 'rgba(170,125,40,.5)'); }); });
      H.raster(r, T, 2, function (x, y) { var s = 5 + r() * 1.5; put(x, y, function (c) { BGM.daisy(c, s); }); });
      H.raster(r, T, 3, function (x, y) { var rx = 2 + r() * 1.5; put(x, y, function (c) { BGM.oval(c, rx, rx * 0.6, 'rgba(160,120,50,.28)'); }); });
    } },

    /* Herbst: warmes Creme-Gold, buntes Laub, Eicheln */
    herbst: { T: 230, g: ['linear-gradient(#fcebc9,#f4d6a2)'], p: function (r, put, T, BGM) {
      var LC = ['rgba(222,96,46,.55)', 'rgba(232,160,40,.58)', 'rgba(190,62,48,.48)', 'rgba(170,150,50,.5)'];
      H.raster(r, T, 4, function (x, y) { var rd = 1.3 + r() * 1.4; put(x, y, function (c) { BGM.dot(c, rd, 'rgba(170,110,50,.28)'); }); });
      H.raster(r, T, 3, function (x, y) { var a = r() * 6.28, s = 10 + r() * 5, col = aus(r, LC); put(x, y, function (c) { BGM.leaf(c, s, a, col, 'rgba(120,60,20,.32)'); }); });
      H.raster(r, T, 2, function (x, y) { var a = r() * 6.28, s = 6 + r() * 2; put(x, y, function (c) { H.eichel(c, s, a, 'rgba(176,120,60,.65)', 'rgba(116,74,36,.65)'); }); });
    } },

    /* Küche: helle Wandfliesen, dazu Löffel, Gabeln und Herzchen */
    kueche: { T: 192, g: ['repeating-linear-gradient(0deg,rgba(255,255,255,.85) 0 3px,rgba(255,255,255,0) 3px 48px)', 'repeating-linear-gradient(90deg,rgba(255,255,255,.85) 0 3px,rgba(255,255,255,0) 3px 48px)', 'linear-gradient(#e3f2ec,#d2e8e2)'], p: function (r, put, T, BGM) {
      H.raster(r, T, 2, function (x, y) { var a = (r() - 0.5) * 1.4, w = r() < 0.5; put(x, y, function (c) { if (w) H.loeffel(c, 12, a, 'rgba(96,150,150,.34)'); else H.gabel(c, 12, a, 'rgba(96,150,150,.34)'); }); });
      H.raster(r, T, 3, function (x, y) { var a = (r() - 0.5) * 0.8, s = 3.5 + r() * 1.5; if (r() < 0.6) put(x, y, function (c) { H.herz(c, s, a, 'rgba(232,110,110,.42)'); }); });
      H.raster(r, T, 4, function (x, y) { var rd = 1.2 + r(); put(x, y, function (c) { BGM.dot(c, rd, 'rgba(255,255,255,.8)'); }); });
    } },

    /* Stadt: heller Morgenhimmel, zarte Häuser, Wölkchen */
    stadt: { T: 240, g: ['linear-gradient(#e7eef6,#d5e0ec 60%,#dfe4e8)'], p: function (r, put, T, BGM) {
      var HC = ['rgba(120,140,170,.26)', 'rgba(150,130,160,.24)', 'rgba(110,150,160,.24)'];
      H.raster(r, T, 2, function (x, y) { var s = 14 + r() * 6; put(x, y, function (c) { BGM.cloud(c, s, 'rgba(255,255,255,.85)', 'rgba(130,150,180,.2)'); }); });
      H.raster(r, T, 3, function (x, y) {
        var w = 16 + r() * 10, h = 22 + r() * 22, col = aus(r, HC), d = r() < 0.35 ? 1 : 0;
        put(x, y + 20, function (c) { H.haus(c, w, h, col, 'rgba(255,246,200,.75)', d); });
      });
      H.raster(r, T, 3, function (x, y) { var s = 4 + r() * 2; if (r() < 0.35) put(x, y, function (c) { BGM.arcs(c, s, 0.6, 'rgba(80,95,120,.35)', 1.3); }); });
    } },

    /* Fest: Konfetti, Luftschlangen und Luftballons auf hellem Creme-Rosa */
    fest: { T: 230, g: ['linear-gradient(160deg,#fff3dc,#ffe6e6 55%,#f3e4fb)'], p: function (r, put, T, BGM) {
      var FC = ['rgba(255,110,150,.6)', 'rgba(90,180,235,.6)', 'rgba(255,196,50,.7)', 'rgba(120,205,120,.6)', 'rgba(180,140,240,.6)', 'rgba(255,150,80,.6)'];
      H.raster(r, T, 6, function (x, y) { var a = r() * 3.14, col = aus(r, FC), k = r() < 0.5, s = 4 + r() * 3; put(x, y, function (c) { if (k) BGM.sprinkle(c, s + 2, a, col); else BGM.dot(c, s * 0.42, col); }); });
      H.raster(r, T, 2, function (x, y) { var a = r() * 3.14, col = aus(r, FC); put(x, y, function (c) { H.schlange(c, 15, a, col); }); });
      H.raster(r, T, 2, function (x, y) { var s = 10 + r() * 3, col = aus(r, FC); if (r() < 0.8) put(x, y, function (c) { H.ballon(c, s, col, 'rgba(255,255,255,.6)', 'rgba(140,110,110,.45)'); }); });
    } },

    /* Kinderzimmer: Pastell-Mint, Bauklötze, Sterne, Herzchen, Pünktchen */
    kinderzimmer: { T: 220, g: ['linear-gradient(#e2f5ee,#fdf3d3)'], p: function (r, put, T, BGM) {
      var KC = ['rgba(255,150,150,.5)', 'rgba(120,185,240,.5)', 'rgba(255,205,90,.6)', 'rgba(150,215,150,.55)', 'rgba(195,160,240,.5)'];
      H.raster(r, T, 5, function (x, y) { var rd = 1.6 + r() * 1.2; put(x, y, function (c) { BGM.dot(c, rd, 'rgba(255,255,255,.85)'); }); });
      H.raster(r, T, 3, function (x, y) { var a = (r() - 0.5) * 0.9, s = 7 + r() * 2.5, col = aus(r, KC); put(x, y, function (c) { H.klotz(c, s, a, col, 'rgba(255,255,255,.4)'); }); });
      H.raster(r, T, 3, function (x, y) { var s = 4 + r() * 2.5, col = aus(r, KC), k = r() < 0.5, a = (r() - 0.5) * 0.8; put(x, y, function (c) { if (k) BGM.star(c, s + 1, col); else H.herz(c, s, a, col); }); });
    } },

    /* Musik: helles Flieder-Creme mit Notenlinien, Noten und kleinen Sternen */
    musik: { T: 240, g: ['repeating-linear-gradient(0deg,rgba(130,110,170,.2) 0 1.5px,rgba(130,110,170,0) 1.5px 10px,rgba(130,110,170,.2) 10px 11.5px,rgba(130,110,170,0) 11.5px 20px,rgba(130,110,170,.2) 20px 21.5px,rgba(130,110,170,0) 21.5px 30px,rgba(130,110,170,.2) 30px 31.5px,rgba(130,110,170,0) 31.5px 40px,rgba(130,110,170,.2) 40px 41.5px,rgba(130,110,170,0) 41.5px 120px)', 'linear-gradient(#f4eefb,#fbf1e2)'], p: function (r, put, T, BGM) {
      var NC = ['rgba(120,90,170,.42)', 'rgba(200,100,140,.4)', 'rgba(90,130,190,.4)'];
      H.raster(r, T, 3, function (x, y) { var a = (r() - 0.5) * 0.5, s = 9 + r() * 3, col = aus(r, NC), k = r() < 0.4; put(x, y, function (c) { if (k) H.noten2(c, s, a, col); else H.note(c, s, a, col); }); });
      H.raster(r, T, 3, function (x, y) { var s = 3 + r() * 2; if (r() < 0.6) put(x, y, function (c) { BGM.star(c, s, 'rgba(255,255,255,.95)'); }); });
    } },

    /* Strand: oben ein Hauch Meer, sonst heller Sand mit Muscheln, Seesternen und Rillen */
    strand: { T: 230, g: ['linear-gradient(#bfe6ef,#dff2ea 16%,#fbefcf 30%,#f5dfae)'], p: function (r, put, T, BGM) {
      H.raster(r, T, 4, function (x, y) { var s = 11 + r() * 6; put(x, y, function (c) { BGM.ripple(c, s, 'rgba(196,150,80,.26)'); }); });
      H.raster(r, T, 5, function (x, y) { var rd = 0.9 + r() * 1.1; put(x, y, function (c) { BGM.dot(c, rd, 'rgba(180,135,80,.3)'); }); });
      H.raster(r, T, 2, function (x, y) { var a = r() * 6.28, s = 7 + r() * 2.5; put(x, y, function (c) { H.muschel(c, s, a, 'rgba(255,250,240,.9)', 'rgba(214,150,120,.55)'); }); });
      H.raster(r, T, 2, function (x, y) { var a = r() * 6.28, s = 9 + r() * 3; if (r() < 0.75) put(x, y, function (c) { H.seestern(c, s, a, 'rgba(240,140,96,.55)', 'rgba(255,236,210,.8)'); }); });
    } },

    /* Blumenwiese: frisches Grün voller bunter Blumen und Tulpen */
    blumenwiese: { T: 230, g: ['linear-gradient(#e6f6cf,#cbe9a8)'], p: function (r, put, T, BGM) {
      var BC = ['#ffffff', '#ffd6e6', '#ffe27a', '#e3d2ff', '#ffc9a8'], TC = ['rgba(240,96,110,.7)', 'rgba(250,170,60,.75)', 'rgba(200,120,220,.65)'];
      H.raster(r, T, 5, function (x, y) { var s = 5 + r() * 3; put(x, y, function (c) { BGM.tuft(c, s, 'rgba(84,146,58,.36)'); }); });
      H.raster(r, T, 4, function (x, y) { var s = 3.2 + r() * 1.6, col = aus(r, BC); put(x, y, function (c) { BGM.flower(c, s, col, '#f2b632'); }); });
      H.raster(r, T, 2, function (x, y) { var s = 6 + r() * 2; put(x, y, function (c) { BGM.daisy(c, s); }); });
      H.raster(r, T, 2, function (x, y) { var s = 6.5 + r() * 2, col = aus(r, TC); put(x, y, function (c) { H.tulpe(c, s, col, 'rgba(70,130,50,.55)'); }); });
    } },

    /* Holztisch: helle Dielen mit feiner Maserung und ein paar Astlöchern */
    holztisch: { T: 216, g: ['repeating-linear-gradient(0deg,rgba(120,74,30,.28) 0 2px,rgba(255,240,210,.3) 2px 4px,rgba(255,240,210,0) 4px 72px)', 'repeating-linear-gradient(0deg,#efd6aa 0 72px,#e9cc9b 72px 144px,#f2dbb3 144px 216px)'], p: function (r, put, T, BGM) {
      var i, y0, x0, L, hh, al;
      for (i = 0; i < 15; i++) {
        y0 = (i + 0.2 + 0.6 * r()) * T / 15; x0 = r() * T; L = 26 + r() * 18; hh = (r() - 0.5) * 6; al = (0.12 + r() * 0.12).toFixed(2);
        (function (x0, y0, L, hh, al) { put(x0, y0, function (c) { H.maser(c, L, hh, 'rgba(140,90,40,' + al + ')', 1.3); }); })(x0, y0, L, hh, al);
      }
      H.raster(r, T, 2, function (x, y) { var s = 3.4 + r() * 2; if (r() < 0.6) put(x, y, function (c) { H.astloch(c, s, 'rgba(130,82,36,.3)', 'rgba(110,66,26,.4)'); }); });
      H.raster(r, T, 3, function (x, y) { var L = 10 + r() * 8; put(x, y, function (c) { H.maser(c, L, 1.5, 'rgba(255,246,222,.45)', 1.2); }); });
    } }
  };
})();

/* ───── stufe3/bildwerk/bildwerk.js ───── */
/* Ameisen-Puzzle – Bildwerk (14.12.2026, sein Wunsch „mehr Abwechslung und edler – man spielt gefühlt in gewissen Runden
 * dieselben Level“). Vorher kam nach Level 14 jedes dritte Level aus nur 54 gemalten Motiven (alle 162 Level wieder dieselben),
 * der Rest war fast immer „ein Emoji in der Mitte vor einer Pastell-Kulisse“.
 *
 * Jetzt wechseln sich neun Bildarten in fester Reihenfolge ab (ZYKLUS) – nie zweimal dieselbe Art hintereinander:
 *   land    gemalte Landschaften (Bergsee, Küste, Hügel, Wüste, Wald, Nordlicht, Stadt am Fluss, Insel, Felder, Weltall, Unterwasser)
 *   muster  Mandala, Buntglas, Fliesen, Flickendecke, Webteppich, Wellenmuster – je in einer eigenen Farbwelt
 *   gruppe  Stillleben, Regal, Weide, Aquarium, Himmel – mehrere Emoji in einer Szene
 *   silh    ein Emoji als Schattenriss vor großer Abendsonne oder Mond
 *   nah     ein Emoji ganz nah (angeschnitten) vor ruhigem Hintergrund
 *   rahmen  ein Emoji im goldenen Medaillon vor edler Tapete
 *   emoji   die bisherigen Emoji-Bilder – jetzt mit Stimmung (Morgen, Abendrot, Nacht, Herbst, Winter …)
 *   hand    die 54 gemalten Motive – ab der zweiten Runde in neuer Stimmung („Leuchtturm bei Nacht“)
 * Dasselbe Level zeigt immer dasselbe Bild (fester Zufall je Level).
 *
 * Farben: Die 25 alten Farbbuchstaben bleiben (Emoji werden nur mit ihnen gemalt, damit sie natürlich aussehen).
 * Neu sind 16 Stimmungs-Buchstaben (Himmel, Ferne, Land, Wasser …) und 8 Muster-Buchstaben. Jedes Bild bringt seine eigene
 * Palette mit (motiv.pal) – so hat jede Stimmung abgestimmte, ruhige Farben statt immer derselben Malkasten-Töne.
 * Zum Schluss legt entwirren() zu ähnliche Farben zusammen, damit man die Kacheln unten immer gut unterscheiden kann.
 *
 * Schnittstelle: AgBildwerk.fuer(n, gw, helfer) → Motiv {id, name, bg, pal, art, mal(P, r)} oder null
 *   helfer.emoji(i, gw) → bisheriges Emoji-Motiv Nr. i, helfer.hand(i) → gemaltes Motiv Nr. i, helfer.handAnzahl
 */
(function () {
  'use strict';
  var AB = window.AgBild;
  if (!AB || AB.BASIS) return;
  var BASIS = AB.KEYS.length;
  var STIMM_KEYS = 'ADEFHIJKLMOQUWXZ', MUSTER_KEYS = 'efhijlmq';
  AB.BASIS = BASIS;
  AB.KEYS = AB.KEYS + STIMM_KEYS + MUSTER_KEYS;

  /* ---------- Stimmungen: A Himmel oben, D Himmel Mitte, E Horizont, F Sonne/Mond, H Wolken, I Ferne, J Mitte,
     K Land dunkel, L Land mittel, M Land hell, O Wasser tief, Q Wasser hell, U Akzent warm, W Akzent 2, X ganz dunkel, Z ganz hell */
  function S(a) { var o = {}, i; for (i = 0; i < STIMM_KEYS.length; i++) o[STIMM_KEYS.charAt(i)] = a[i]; return o; }
  /* Die Schichten (Himmel ↔ ferne Berge ↔ Mitte ↔ Land) sind je Stimmung so gewählt, dass sie sich deutlich abheben (Abstand ≥ 15) */
  var STIMM = {
    morgen: { zu: ' por la mañana', bg: 'pastellhimmel', pal: S(['#7ea6d6', '#b9cfe6', '#f4cfb4', '#fff1c9', '#fbf6f0', '#9a86b4', '#55658e', '#2e4a3f', '#5e8a56', '#a9c97f', '#2f5f86', '#5b94c0', '#e8806a', '#6fb3a6', '#232b33', '#fffdf6']) },
    mittag: { zu: ' en verano', bg: 'himmel', pal: S(['#3f8fd1', '#7db8e8', '#cfe8f5', '#fff3b0', '#ffffff', '#7c9cb8', '#4f7f6a', '#245c3c', '#4f9a4a', '#a4d070', '#1f5f99', '#4aa6d6', '#f0b340', '#e0644c', '#1e2b24', '#fbfcf7']) },
    abend: { zu: ' al atardecer', bg: 'abendhimmel', pal: S(['#2c2852', '#6e4a7e', '#e88a6a', '#ffd88f', '#f2a886', '#9a5a6e', '#5a3346', '#22192b', '#4b3a4a', '#7b5a5c', '#3a3360', '#c47c7e', '#f0a457', '#b9566f', '#140f1c', '#ffe8c8']) },
    nacht: { zu: ' de noche', bg: 'weltall', pal: S(['#101b38', '#1f3566', '#3d5a8c', '#f4f0d0', '#5a6f98', '#2c3f5c', '#20333a', '#0c1418', '#2d4a3a', '#4a6a5a', '#0f2440', '#3e5f8f', '#f2c25a', '#8a9fd0', '#05080d', '#dbe4ef']) },
    herbst: { zu: ' en otoño', bg: 'herbst', pal: S(['#8fb4cc', '#c9d8dc', '#f0dcb8', '#fff0c4', '#fbf7ee', '#a28e7c', '#7a6248', '#4b2e1e', '#b0602c', '#d9a441', '#3f6575', '#8fb0b4', '#c0442f', '#7d8a3a', '#2a1d14', '#fffaf0']) },
    winter: { zu: ' en invierno', bg: 'schnee', pal: S(['#8cb0d4', '#bfd3e6', '#f3e2d2', '#fff3d6', '#f6f8fb', '#7a8aa6', '#4f6378', '#243c3a', '#8aa0b0', '#e4edf5', '#4c6c8c', '#a7c3db', '#c24f4a', '#d9b25a', '#1d2830', '#ffffff']) },
    nordlicht: { zu: '', bg: 'weltall', pal: S(['#0a1830', '#12304a', '#1f5160', '#eafff6', '#43d39b', '#2a9e8f', '#7a52b8', '#0a1422', '#2c3550', '#cfe0ea', '#0f2638', '#86d3c3', '#f2c46a', '#69ddb3', '#03070c', '#f3faff']) },
    pastell: { zu: ' en primavera', bg: 'blumenwiese', pal: S(['#9fcbe8', '#cfe5f0', '#fbe0e6', '#fff2c8', '#ffffff', '#c4b8e0', '#9cc9a8', '#5f9a78', '#8fc58b', '#d6eab0', '#6fa6c8', '#b5dcec', '#f2a0b4', '#f3d070', '#4a5162', '#fffdf8']) },
    wueste: { zu: '', bg: 'wueste', pal: S(['#5aa0d0', '#a6cfe2', '#f6e0b6', '#fff6d8', '#ffffff', '#e0b384', '#b9754a', '#6e3a20', '#d69a5a', '#f0c88a', '#3c7b8a', '#89c2bd', '#b3402c', '#5f8a45', '#3a2016', '#fff8ea']) },
    meer: { zu: '', bg: 'strand', pal: S(['#4fa6d4', '#93cde6', '#dcf1f2', '#fff3c2', '#ffffff', '#7fb7b0', '#3f8a74', '#235a48', '#5aab72', '#f0dba8', '#1b6f94', '#46c4c4', '#ef8866', '#ffd268', '#173840', '#fdfbf2']) }
  };
  /* ---------- Farbwelten für Muster, Tapeten und Innenräume: m Grund, e f h i j l Farben, q Linie ---------- */
  function M(a) { var o = {}, i; for (i = 0; i < MUSTER_KEYS.length; i++) o[MUSTER_KEYS.charAt(i)] = a[i]; return o; }
  /* Reihenfolge der Buchstaben: e f h i j l m q */
  var FARBWELT = {
    kobalt: { zu: ' en azul cobalto', pal: M(['#1f4f8f', '#5d8fcf', '#a8c6e8', '#d9ad3f', '#e98b5e', '#7aa37a', '#f5efe2', '#142c50']) },
    terrakotta: { zu: ' en terracota', pal: M(['#b0522f', '#d98b4b', '#2f5e63', '#e7c169', '#8e9a5a', '#c9726f', '#f2e4cf', '#3a281e']) },
    jade: { zu: ' en verde jade', pal: M(['#2b6c5b', '#6dab8c', '#c69f2a', '#b2433a', '#a9cdb8', '#e3d08a', '#edf2e8', '#1b3a32']) },
    rose: { zu: ' en rosa palo', pal: M(['#c35e78', '#e7a2b0', '#6c7db6', '#efc463', '#a9b9dd', '#8fb59b', '#fbefec', '#4a2a39']) },
    pflaume: { zu: ' en color ciruela', pal: M(['#5a3a7a', '#9970b6', '#df8a79', '#ecc458', '#c9b0dd', '#7fb3a6', '#efe7f1', '#291b38']) },
    salbei: { zu: ' en verde salvia', pal: M(['#5d7d58', '#a2b888', '#c67a54', '#e5c078', '#d9a5a0', '#7c93b0', '#f3f0e6', '#2e392b']) },
    nachtgold: { zu: ' en azul noche', pal: M(['#c7a02a', '#e6cd78', '#4d6da6', '#a23a4a', '#2f3f66', '#e9e2cf', '#1e2943', '#0c1323']) }
  };
  var FW_LISTE = ['kobalt', 'terrakotta', 'jade', 'rose', 'pflaume', 'salbei', 'nachtgold'];
  /* Grundwerte der neuen Buchstaben (falls ein Bild keine eigene Palette mitbringt) */
  (function () { var k; for (k in STIMM.mittag.pal) AB.PAL[k] = STIMM.mittag.pal[k]; for (k in FARBWELT.kobalt.pal) AB.PAL[k] = FARBWELT.kobalt.pal[k]; })();
  function palette(stimm, fw) {
    var p = {}, k;
    for (k in AB.PAL) p[k] = AB.PAL[k];
    if (stimm) for (k in STIMM[stimm].pal) p[k] = STIMM[stimm].pal[k];
    if (fw) for (k in FARBWELT[fw].pal) p[k] = FARBWELT[fw].pal[k];
    return p;
  }

  /* ---------- kleine Helfer ---------- */
  function lrng(sd) { var s = (sd % 2147483646) + 1; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function mischen(n, sd) { var a = [], i, j, t, r = lrng(sd); for (i = 0; i < n; i++) a.push(i); for (i = n - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pk(r, a) { return a[Math.floor(r() * a.length)]; }
  function lab(hex) {
    var n = parseInt(String(hex).slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255], i, v, X, Y, Z;
    for (i = 0; i < 3; i++) { v = c[i] / 255; c[i] = v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92; }
    X = (c[0] * 0.4124 + c[1] * 0.3576 + c[2] * 0.1805) / 0.95047; Y = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722; Z = (c[0] * 0.0193 + c[1] * 0.1192 + c[2] * 0.9505) / 1.08883;
    function f(t) { return t > 0.008856 ? Math.pow(t, 1 / 3) : 7.787 * t + 16 / 116; }
    X = f(X); Y = f(Y); Z = f(Z);
    return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
  }
  function dE(a, b) { var x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return Math.sqrt(x * x + y * y + z * z); }
  /* Zu ähnliche Farben zusammenlegen (die seltenere nimmt die häufigere) – unten bei den Kacheln soll man jede Farbe klar unterscheiden */
  function entwirren(P, grenze) {
    var g = P.grid, n = P.KEYS.length, cnt = new Int32Array(n + 1), ord = [], i, j, L = [], map = [], best, bd, d;
    for (i = 0; i < g.length; i++) cnt[g[i]]++;
    for (i = 1; i <= n; i++) if (cnt[i]) { ord.push(i); L[i] = lab(P.pal[P.KEYS.charAt(i - 1)]); }
    ord.sort(function (a, b) { return cnt[b] - cnt[a]; });
    var keep = [];
    for (i = 0; i < ord.length; i++) {
      best = -1; bd = grenze;
      for (j = 0; j < keep.length; j++) { d = dE(L[ord[i]], L[keep[j]]); if (d < bd) { bd = d; best = keep[j]; } }
      if (best < 0) { keep.push(ord[i]); map[ord[i]] = ord[i]; } else map[ord[i]] = best;
    }
    for (i = 0; i < g.length; i++) if (g[i] && map[g[i]] !== g[i]) g[i] = map[g[i]];
  }
  function cellKreis(P, cx, cy, rad, ch) {   /* Kreis in Klötzchen (rund auf dem Raster) */
    var x, y, k = P.key(ch), r2 = rad * rad;
    for (y = Math.floor(cy - rad); y <= Math.ceil(cy + rad); y++) for (x = Math.floor(cx - rad); x <= Math.ceil(cx + rad); x++)
      if ((x + 0.5 - cx) * (x + 0.5 - cx) + (y + 0.5 - cy) * (y + 0.5 - cy) <= r2) P.set(x, y, k);
  }
  function cellEll(P, cx, cy, rx, ry, ch) {
    var x, y, k = P.key(ch), u, v;
    for (y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      u = (x + 0.5 - cx) / rx; v = (y + 0.5 - cy) / ry; if (u * u + v * v <= 1) P.set(x, y, k);
    }
  }
  function rechteck(P, x0, y0, x1, y1, ch) { var x, y, k = P.key(ch); x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); for (y = Math.max(0, y0); y <= Math.min(P.H - 1, y1); y++) for (x = Math.max(0, x0); x <= Math.min(P.W - 1, x1); x++) P.set(x, y, k); }

  /* ---------- Himmel, Sonne, Mond, Wolken, Sterne ---------- */
  function himmel(P, r, hz, keys) {
    var W = P.W, H = P.H, x, y, t, ph = r() * 6.28, ph2 = r() * 6.28, n = keys.length, ks = [], i, hzY = Math.max(1, hz * H);
    for (i = 0; i < n; i++) ks.push(P.key(keys.charAt(i)));
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      t = (y + 0.5) / hzY;
      t += 0.045 * Math.sin(x / W * 6.5 + ph) + 0.02 * Math.sin(x / W * 17 + ph2);
      i = Math.min(n - 1, Math.max(0, Math.floor(Math.pow(Math.max(0, t), 1.2) * n)));
      P.grid[y * W + x] = ks[i];
    }
  }
  function sonne(P, cx, cy, rad, halo) {
    var H = P.H;
    if (halo) cellKreis(P, cx * P.W, cy * H, rad * H * 1.45, halo);
    cellKreis(P, cx * P.W, cy * H, rad * H, 'F');
  }
  function mond(P, cx, cy, rad) {
    var W = P.W, H = P.H, x, y, X = cx * W, Y = cy * H, R = rad * H, k = P.key('F'), u, v;
    for (y = Math.floor(Y - R); y <= Math.ceil(Y + R); y++) for (x = Math.floor(X - R); x <= Math.ceil(X + R); x++) {
      u = x + 0.5 - X; v = y + 0.5 - Y;
      if (u * u + v * v > R * R) continue;
      u -= R * 0.5; v += R * 0.28;
      if (u * u + v * v > R * R * 0.72) P.set(x, y, k);
    }
  }
  function wolke(P, cx, cy, w, ch) {   /* w = Breite als Anteil der Bildbreite */
    var W = P.W, X = cx * W, Y = cy * P.H, B = w * W;
    cellEll(P, X, Y, B * 0.5, Math.max(1.2, B * 0.13), ch);
    cellEll(P, X - B * 0.16, Y - B * 0.08, B * 0.2, Math.max(1, B * 0.13), ch);
    cellEll(P, X + B * 0.12, Y - B * 0.12, B * 0.24, Math.max(1.2, B * 0.17), ch);
  }
  function sterne(P, r, n, ymax) {
    var i, x, y, A = P.key('A'), D = P.key('D');
    for (i = 0; i < n; i++) { x = Math.floor(r() * P.W); y = Math.floor(r() * P.H * ymax); if (P.get(x, y) === A || P.get(x, y) === D) P.put(x, y, r() < 0.3 ? 'F' : 'Z'); }
  }
  function voegel(P, r, n, ch) {
    var i, x, y;
    for (i = 0; i < n; i++) { x = 2 + Math.floor(r() * (P.W - 6)); y = 1 + Math.floor(r() * P.H * 0.3); P.put(x, y, ch); P.put(x + 1, y + 1, ch); P.put(x + 2, y, ch); }
  }

  /* ---------- Berge, Hügel, Bäume, Häuser ---------- */
  function kamm(r, n, rau) {
    var size = 2, a, step, half, i, amp = 1, mn = 1e9, mx = -1e9, out = [];
    while (size < n) size *= 2;
    a = new Float32Array(size + 1); a[0] = r(); a[size] = r();
    for (step = size; step > 1; step = half) {
      half = step / 2;
      for (i = half; i < size; i += step) a[i] = (a[i - half] + a[i + half]) / 2 + (r() - 0.5) * amp;
      amp *= rau;
    }
    for (i = 0; i <= size; i++) { if (a[i] < mn) mn = a[i]; if (a[i] > mx) mx = a[i]; }
    for (i = 0; i < n; i++) out.push((a[Math.round(i * size / Math.max(1, n - 1))] - mn) / ((mx - mn) || 1));
    return out;
  }
  /* Gebirgszug: base/hoch als Anteil der Bildhöhe; schnee = Buchstabe für Gipfel, schatten = Buchstabe für die Schattenseite */
  function gebirge(P, r, base, hoch, rau, ch, schnee, schatten) {
    var W = P.W, H = P.H, h = kamm(r, W, rau), x, y, top = [], sl = [], sn, sm, k = P.key(ch), ks = schatten ? P.key(schatten) : k, kn = schnee ? P.key(schnee) : 0;
    for (x = 0; x < W; x++) top.push(Math.round((base - hoch * h[x]) * H));
    for (x = 0; x < W; x++) { sm = (h[Math.min(W - 1, x + 2)] - h[Math.max(0, x - 2)]); sl.push(sm < -0.04); }
    for (x = 0; x < W; x++) {
      sn = Math.round((base - hoch * (0.66 + 0.08 * Math.sin(x * 0.9))) * H);
      for (y = Math.max(0, top[x]); y < H; y++) {
        if (kn && y <= sn && h[x] > 0.6) P.grid[y * W + x] = kn;
        else P.grid[y * W + x] = sl[x] && y < top[x] + (base * H - top[x]) * 0.85 ? ks : k;
      }
    }
    return top;
  }
  function huegel(P, r, base, amp, wellen, ch) {
    var W = P.W, H = P.H, ph = r() * 6.28, ph2 = r() * 6.28, x, y, t, top = [], k = P.key(ch);
    for (x = 0; x < W; x++) {
      t = Math.round((base - amp * (0.55 + 0.3 * Math.sin(x / W * wellen * 6.283 + ph) + 0.15 * Math.sin(x / W * wellen * 2.7 * 6.283 + ph2))) * H);
      top.push(t);
      for (y = Math.max(0, t); y < H; y++) P.grid[y * W + x] = k;
    }
    return top;
  }
  function tanne(P, cx, by, hg, ch, stamm) {
    var i, w, x, y, k = P.key(ch), stufe = Math.max(2, Math.round(hg / 3.2));
    cx = Math.round(cx); by = Math.round(by);
    for (i = 0; i < hg; i++) {
      y = by - i; w = (1 - i / hg) * hg * 0.3 + ((i % stufe) === 0 && i > 0 ? 0.7 : 0);
      for (x = Math.round(cx - w); x <= Math.round(cx + w); x++) P.set(x, y, k);
    }
    if (stamm && hg >= 5) P.put(cx, by + 1, stamm);
  }
  function laubbaum(P, cx, by, hg, krone, stamm, licht) {
    var rr = Math.max(1.2, hg * 0.36), cy = by - hg + rr, y;
    for (y = Math.round(cy); y <= by; y++) { P.put(Math.round(cx), y, stamm); if (hg >= 10) P.put(Math.round(cx) - 1, y, stamm); }
    cellKreis(P, cx, cy, rr, krone);
    if (licht && rr >= 2.5) cellKreis(P, cx - rr * 0.3, cy - rr * 0.3, rr * 0.45, licht);
  }
  /* Haus: Wand (by-h+1 … by), darüber das Dach (Dreieck, etwas breiter als die Wand), Tür unten, Fenster oben */
  function haus(P, x0, by, w, h, wand, dach, fen, tuer) {
    var x, y, i, rh = Math.max(2, Math.ceil(w / 2));
    x0 = Math.round(x0); by = Math.round(by);
    rechteck(P, x0, by - h + 1, x0 + w - 1, by, wand);
    for (i = 0; i < rh; i++) { y = by - h - i; for (x = x0 - 1 + i; x <= x0 + w - i; x++) P.put(x, y, dach); }
    if (tuer && w >= 4 && h >= 3) rechteck(P, x0 + Math.floor((w - 1) / 2), by - 1, x0 + Math.floor((w - 1) / 2), by, tuer);
    if (fen && h >= 3) { P.put(x0 + 1, by - h + 2, fen); if (w >= 5) P.put(x0 + w - 2, by - h + 2, fen); }
  }
  function palme(P, cx, by, hg, stamm, blatt) {
    var i, x = cx, y, k = P.key(stamm), kb = P.key(blatt), a, j, L = Math.max(3, Math.round(hg * 0.45));
    for (i = 0; i < hg; i++) { y = Math.round(by - i); x = cx + Math.round(Math.sin(i / hg * 1.4) * hg * 0.18); P.set(x, y, k); }
    y = Math.round(by - hg);
    for (a = 0; a < 6; a++) {
      var ang = -2.9 + a * 0.55 + (a > 2 ? 0.3 : 0);
      for (j = 1; j <= L; j++) P.set(Math.round(x + Math.cos(ang) * j), Math.round(y + Math.sin(ang) * j * 0.8 + (j * j) / (L * 2.2)), kb);
    }
    P.set(x, y, kb);
  }
  /* Spiegelung im Wasser: Zeilen ab y0 zeigen gespiegelt, was darüber ist – Himmel hell, Land dunkel; dazu Wellenlinien */
  function spiegel(P, r, y0, y1, hell, dunkel, sonneX) {
    var W = P.W, H = P.H, x, y, src, k, kh = P.key(hell), kd = P.key(dunkel), kf = P.key('F'), himmelK = {}, i, c;
    var hk = 'ADEHZ'; for (i = 0; i < hk.length; i++) himmelK[P.key(hk.charAt(i))] = 1;
    for (y = y0; y < Math.min(H, y1); y++) {
      src = 2 * y0 - y - 1;
      for (x = 0; x < W; x++) {
        k = src >= 0 ? P.grid[src * W + x] : P.key('A');
        c = k === kf ? kf : (himmelK[k] ? kh : kd);
        P.grid[y * W + x] = c;
      }
    }
    for (y = y0 + 1; y < Math.min(H, y1); y += 2) {
      for (i = 0; i < Math.max(1, Math.round(W / 14)); i++) {
        x = Math.floor(r() * W); var len = 2 + Math.floor(r() * 4), j;
        for (j = 0; j < len; j++) if (x + j < W) { k = P.grid[y * W + x + j]; if (k === kh) P.grid[y * W + x + j] = kd; else if (k === kd) P.grid[y * W + x + j] = kh; }
      }
    }
    if (sonneX !== undefined) for (y = y0; y < Math.min(H, y1); y++) if ((y - y0) % 2 === 0) {
      var w = Math.max(1, Math.round((1 - (y - y0) / Math.max(1, y1 - y0) * 0.5) * W * 0.06));
      for (x = Math.round(sonneX * W - w + (r() - 0.5) * 2); x <= Math.round(sonneX * W + w); x++) if (x >= 0 && x < W) P.grid[y * W + x] = kf;
    }
  }
  function emojiZ(P, e, maxW, maxH) {
    var E = window.AgEmoji;
    if (!E || !E.stempel || !e) return null;
    try { return E.stempel(P, e, Math.max(1, Math.round(maxW)), Math.max(1, Math.round(maxH))); } catch (er) { return null; }
  }
  function setzeZ(P, z, x0, y0, nur) {
    var x, y, k, kn = nur ? P.key(nur) : 0;
    for (y = 0; y < z.h; y++) for (x = 0; x < z.w; x++) { k = z.c[y * z.w + x]; if (k) P.set(x0 + x, y0 + y, kn || k); }
  }
  /* Emoji unten mittig auf (cx, boden) stellen; liefert das Kästchen */
  function stelle(P, e, cx, boden, maxW, maxH, nur) {
    var z = emojiZ(P, e, maxW, maxH);
    if (!z || z.w < 2) return null;
    var x0 = Math.round(cx - z.w / 2), y0 = Math.round(boden - z.h);
    setzeZ(P, z, x0, y0, nur);
    return { x0: x0, y0: y0, w: z.w, h: z.h };
  }

  /* ================= Landschaften ================= */
  var LAND = {
    bergsee: { name: 'Lago de montaña', st: ['morgen', 'mittag', 'abend', 'nacht', 'winter', 'herbst'], mal: function (P, r, st) {
      var W = P.W, H = P.H, hz = 0.56 + r() * 0.06, sx = 0.2 + r() * 0.6, x, y, t;
      himmel(P, r, hz, 'ADE');
      if (st === 'nacht') { sterne(P, r, Math.round(W * H / 70), hz); mond(P, sx, 0.2, 0.09); }
      else { sonne(P, sx, st === 'abend' || st === 'morgen' ? hz - 0.14 : 0.2, 0.085, st === 'abend' ? 'E' : null); for (t = 0; t < 2; t++) wolke(P, 0.15 + r() * 0.7, 0.1 + r() * 0.18, 0.18 + r() * 0.12, 'H'); }
      gebirge(P, r, hz, 0.42, 0.56, 'I', st === 'herbst' || st === 'abend' ? 'H' : 'Z', 'J');
      var tops = huegel(P, r, hz + 0.01, 0.05, 2, 'K');
      for (x = 0; x < W; x += 2 + Math.floor(r() * 2)) tanne(P, x, tops[x] + 1, 2 + Math.floor(r() * Math.max(2, H * 0.06)), 'K');
      spiegel(P, r, Math.round((hz + 0.02) * H), Math.round(0.84 * H), 'Q', 'O', st === 'nacht' ? undefined : (st === 'abend' || st === 'morgen' ? sx : undefined));
      var ufer = huegel(P, r, 0.97, 0.12, 1.2, 'L');
      for (x = 0; x < W; x++) for (y = ufer[x]; y < Math.min(H, ufer[x] + 1); y++) P.put(x, y, 'M');
      var n = Math.max(2, Math.round(W / 16));
      for (t = 0; t < n; t++) { x = r() < 0.5 ? Math.floor(r() * W * 0.25) : Math.floor(W * 0.75 + r() * W * 0.25); tanne(P, x, H - 1, Math.round(H * (0.18 + r() * 0.16)), 'K', 'N'); }
    } },
    kueste: { name: 'Costa', st: ['abend', 'morgen', 'mittag', 'nacht'], mal: function (P, r, st) {
      var W = P.W, H = P.H, hz = 0.52 + r() * 0.06, sx = 0.3 + r() * 0.4, links = r() < 0.5, x, y, t, bx;
      himmel(P, r, hz, 'ADE');
      if (st === 'nacht') { sterne(P, r, Math.round(W * H / 70), hz); mond(P, sx, 0.22, 0.1); }
      else sonne(P, sx, st === 'mittag' ? 0.2 : hz - 0.03, st === 'mittag' ? 0.08 : 0.13, st === 'mittag' ? null : 'E');
      if (st !== 'nacht') { wolke(P, 0.2 + r() * 0.6, 0.12 + r() * 0.12, 0.2 + r() * 0.15, 'H'); voegel(P, r, 2, 'X'); }
      rechteck(P, 0, Math.round(hz * H), W - 1, H - 1, 'O');
      spiegel(P, r, Math.round(hz * H), H, 'Q', 'O', st === 'nacht' ? sx : sx);
      /* Klippe */
      var kl = [];
      for (y = Math.round(hz * H * 0.82); y < H; y++) { t = (y - hz * H * 0.82) / (H - hz * H * 0.82); kl.push(Math.round(W * (0.26 + 0.12 * t + 0.03 * Math.sin(y * 0.7)))); }
      for (y = Math.round(hz * H * 0.82), t = 0; y < H; y++, t++) for (x = 0; x < kl[t]; x++) P.put(links ? x : W - 1 - x, y, x > kl[t] - 3 ? 'J' : 'I');
      var top = Math.round(hz * H * 0.82);
      for (x = 0; x < kl[0] + 1; x++) { P.put(links ? x : W - 1 - x, top, 'L'); P.put(links ? x : W - 1 - x, top - 1, 'L'); }
      bx = links ? Math.round(W * 0.06) : Math.round(W * 0.94 - Math.max(4, W * 0.1));
      haus(P, bx, top - 2, Math.max(4, Math.round(W * 0.1)), Math.max(3, Math.round(H * 0.07)), 'w', 'R', st === 'nacht' || st === 'abend' ? 'y' : 'C', 'N');
      if (W >= 32) stelle(P, '⛵', links ? W * 0.68 : W * 0.32, hz * H + H * 0.16, W * 0.16, H * 0.18);
    } },
    huegel: { name: 'Colinas', st: ['mittag', 'morgen', 'herbst', 'pastell', 'abend'], mal: function (P, r, st) {
      var W = P.W, H = P.H, hz = 0.42 + r() * 0.06, sx = 0.15 + r() * 0.7, x, t, tops, n;
      himmel(P, r, hz + 0.1, 'ADE');
      sonne(P, sx, st === 'abend' ? hz : 0.18, 0.08, st === 'abend' ? 'E' : null);
      for (t = 0; t < 3; t++) wolke(P, 0.1 + r() * 0.8, 0.08 + r() * 0.2, 0.14 + r() * 0.14, 'H');
      huegel(P, r, hz + 0.08, 0.12, 1.3, 'I');
      tops = huegel(P, r, hz + 0.2, 0.12, 1.1, 'J');
      for (t = 0; t < Math.round(W / 10); t++) { x = Math.floor(r() * W); laubbaum(P, x, tops[x], Math.round(H * 0.08), 'K', 'N'); }
      tops = huegel(P, r, hz + 0.36, 0.14, 0.9, 'L');
      n = Math.max(1, Math.round(W / 22));
      for (t = 0; t < n; t++) { x = Math.round(W * (0.15 + 0.7 * r())); haus(P, x, tops[Math.min(W - 1, x + 2)], Math.max(4, Math.round(W * 0.08)), Math.max(3, Math.round(H * 0.07)), 'T', st === 'herbst' ? 'R' : 'r', st === 'abend' ? 'y' : 'C', 'N'); }
      tops = huegel(P, r, 1.02, 0.16, 0.7, 'M');
      /* Weg */
      var ph = r() * 6.28;
      for (var y = Math.round(H * (hz + 0.36)); y < H; y++) { var f = (y - H * (hz + 0.36)) / (H * (0.64 - hz)); var cx = W * (0.5 + 0.18 * Math.sin(f * 3 + ph)), w = 0.5 + f * W * 0.06; for (x = Math.round(cx - w); x <= Math.round(cx + w); x++) if (P.get(x, y) === P.key('M') || P.get(x, y) === P.key('L')) P.put(x, y, 't'); }
      for (t = 0; t < Math.round(W / 6); t++) { x = Math.floor(r() * W); var yy = Math.max(tops[x] + 1, Math.round(H * (0.84 + r() * 0.14))); if (P.get(x, yy) === P.key('M')) P.put(x, yy, st === 'herbst' ? 'U' : pk(r, ['U', 'W', 'Z'])); }
      for (t = 0; t < 2; t++) { x = Math.floor(W * (r() < 0.5 ? 0.06 + r() * 0.15 : 0.8 + r() * 0.14)); laubbaum(P, x, H - 1, Math.round(H * (0.3 + r() * 0.15)), st === 'herbst' ? 'U' : 'K', 'N', st === 'herbst' ? 'M' : 'L'); }
    } },
    wueste: { name: 'Desierto', st: ['wueste', 'abend', 'nacht'], mal: function (P, r, st) {
      var W = P.W, H = P.H, hz = 0.5 + r() * 0.06, sx = 0.2 + r() * 0.6, x, y, i, ph, a, ks, kd;
      himmel(P, r, hz, 'ADE');
      if (st === 'nacht') { sterne(P, r, Math.round(W * H / 60), hz); mond(P, sx, 0.2, 0.09); } else sonne(P, sx, st === 'abend' ? hz - 0.08 : 0.2, 0.11, 'E');
      var lagen = [['I', 'J', hz + 0.06, 0.07], ['L', 'J', hz + 0.2, 0.1], ['M', 'L', hz + 0.38, 0.12]];
      for (i = 0; i < lagen.length; i++) {
        ph = r() * 6.28; ks = P.key(lagen[i][0]); kd = P.key(lagen[i][1]);
        var amp = lagen[i][3], base = lagen[i][2], fr = 1.2 + r() * 0.8, prev = null;
        for (x = 0; x < W; x++) {
          a = Math.sin(x / W * fr * 6.283 + ph); var top = Math.round((base - amp * (a * 0.7 + 0.3 * Math.sin(x / W * fr * 2 * 6.283 + ph * 2))) * H);
          var abw = prev !== null && top > prev;
          for (y = Math.max(0, top); y < H; y++) P.grid[y * W + x] = abw && y < top + H * amp * 1.2 ? kd : ks;
          prev = top;
        }
      }
      var kakt = st === 'nacht' || st === 'abend' ? 'X' : 'W';
      for (i = 0; i < Math.max(1, Math.round(W / 24)); i++) {
        x = Math.round(W * (0.08 + r() * 0.84)); var hg = Math.round(H * (0.12 + r() * 0.1)), by = H - 1 - Math.round(r() * H * 0.08);
        rechteck(P, x, by - hg, x + 1, by, kakt); rechteck(P, x - 2, by - Math.round(hg * 0.6), x - 2, by - Math.round(hg * 0.35), kakt); rechteck(P, x - 2, by - Math.round(hg * 0.35), x - 1, by - Math.round(hg * 0.35), kakt);
        rechteck(P, x + 3, by - Math.round(hg * 0.75), x + 3, by - Math.round(hg * 0.5), kakt); rechteck(P, x + 2, by - Math.round(hg * 0.5), x + 3, by - Math.round(hg * 0.5), kakt);
      }
      if (W >= 36) stelle(P, '🐪', W * (0.55 + r() * 0.25), Math.round(H * (hz + 0.22)), W * 0.2, H * 0.17, st === 'wueste' ? null : 'X');
    } },
    /* Wald: hinten eine dichte Reihe kleiner Tannen, vorne wenige große mit Lücken, durch die man den Boden sieht –
       so liest sich jeder Baum auch bei kleinen Bildern. Im Herbst vorne Laubbäume in Rot und Gold. */
    wald: { name: 'Bosque de abetos', st: ['morgen', 'winter', 'herbst', 'nacht'], mal: function (P, r, st) {
      var W = P.W, H = P.H, hz = 0.46 + r() * 0.06, x, t, i, gross = W >= 40, boden = st === 'winter' ? 'M' : (st === 'herbst' ? 'M' : 'L');
      himmel(P, r, hz, 'ADE');
      if (st === 'nacht') { sterne(P, r, Math.round(W * H / 60), hz * 0.8); mond(P, 0.2 + r() * 0.6, 0.18, 0.08); } else sonne(P, 0.15 + r() * 0.7, 0.18, 0.07, null);
      gebirge(P, r, hz, 0.2, 0.5, 'I', st === 'winter' ? 'Z' : null, null);
      rechteck(P, 0, Math.round(hz * H), W - 1, H - 1, boden);
      var reihen = gross ? [['J', hz + 0.05, 0.15, 0.5], ['K', hz + 0.22, 0.24, 0.95], ['K', 1.0, 0.44, 1.4]] : [['J', hz + 0.08, 0.2, 0.55], ['K', 1.0, 0.5, 1.35]];
      for (i = 0; i < reihen.length; i++) {
        var by = Math.min(H - 1, Math.round(reihen[i][1] * H)), hg = Math.max(3, Math.round(H * reihen[i][2])), vorn = i === reihen.length - 1;
        if (!vorn) rechteck(P, 0, by, W - 1, by + Math.max(1, Math.round(H * 0.02)), reihen[i][0]);
        for (x = Math.round(-hg * 0.2 + r() * hg * 0.4); x < W + 2; x += Math.max(3, Math.round(hg * 0.62 * reihen[i][3] + r() * 2))) {
          var hh = Math.round(hg * (0.75 + r() * 0.35));
          if (vorn && st === 'herbst') laubbaum(P, x, by, hh, r() < 0.5 ? 'U' : 'L', 'N', 'M');
          else { tanne(P, x, by, hh, reihen[i][0], vorn ? 'N' : null); if (st === 'winter' && hh >= 5) { P.put(Math.round(x), by - hh + 1, 'Z'); P.put(Math.round(x), by - hh + 2, 'Z'); } }
        }
      }
      for (t = 0; t < Math.round(W / 6); t++) { x = Math.floor(r() * W); var yy = Math.round(H * (hz + 0.3 + r() * (0.66 - hz))); if (P.get(x, yy) === P.key(boden)) P.put(x, yy, st === 'herbst' ? 'U' : (st === 'winter' ? 'Z' : 'M')); }
      if (W >= 44) stelle(P, '🦌', W * (0.3 + r() * 0.4), H - 1, W * 0.2, H * 0.24, st === 'nacht' ? 'X' : null);
    } },
    nordlicht: { name: 'Aurora boreal', namen: ['Aurora boreal', 'Noche polar', 'Cabaña bajo la aurora'], st: ['nordlicht'], mal: function (P, r) {
      var W = P.W, H = P.H, hz = 0.62, x, y, i, ph = r() * 6.28, ph2 = r() * 6.28;
      himmel(P, r, hz, 'ADE');
      sterne(P, r, Math.round(W * H / 45), hz);
      for (x = 0; x < W; x++) {
        var mitte = (0.22 + 0.1 * Math.sin(x / W * 5 + ph) + 0.05 * Math.sin(x / W * 13 + ph2)) * H;
        var len = (0.12 + 0.1 * Math.abs(Math.sin(x / W * 3.3 + ph2)) + ((x * 7) % 5) * 0.012) * H;
        if (Math.sin(x / W * 9 + ph * 2) < -0.75) continue;
        for (y = Math.round(mitte - len * 0.7); y < Math.round(mitte + len * 0.5); y++) {
          var f = (y - (mitte - len * 0.7)) / (len * 1.2);
          P.put(x, y, f < 0.3 ? 'J' : (f < 0.62 ? 'I' : 'H'));
        }
      }
      huegel(P, r, hz + 0.06, 0.1, 1.2, 'L');
      var tops = huegel(P, r, hz + 0.2, 0.1, 0.9, 'M');
      for (i = 0; i < Math.round(W / 6); i++) { x = Math.floor(r() * W); tanne(P, x, tops[Math.min(W - 1, Math.max(0, x))] + 1, Math.round(H * (0.08 + r() * 0.12)), 'X'); }
      x = Math.round(W * (0.55 + r() * 0.25));
      haus(P, x, Math.min(H - 2, tops[Math.min(W - 1, x + 2)] + 2), Math.max(4, Math.round(W * 0.1)), Math.max(3, Math.round(H * 0.08)), 'K', 'Z', 'U', 'X');
      huegel(P, r, 1.04, 0.1, 0.6, 'Z');
    } },
    stadt: { name: 'Ciudad junto al río', st: ['abend', 'nacht', 'morgen'], mal: function (P, r, st) {
      var W = P.W, H = P.H, hz = 0.64, x, y, i, nacht = st === 'nacht';
      himmel(P, r, hz, 'ADE');
      if (nacht) { sterne(P, r, Math.round(W * H / 80), 0.4); mond(P, 0.15 + r() * 0.7, 0.16, 0.07); } else sonne(P, 0.2 + r() * 0.6, st === 'abend' ? hz - 0.12 : 0.24, 0.1, 'E');
      var yb = Math.round(hz * H);
      for (x = 0; x < W;) { var bw = 2 + Math.floor(r() * Math.max(3, W / 9)), bh = Math.round(H * (0.12 + r() * 0.22)); rechteck(P, x, yb - bh, x + bw - 1, yb, 'I'); x += bw; }
      for (x = -1; x < W;) {
        var w2 = 3 + Math.floor(r() * Math.max(3, W / 7)), h2 = Math.round(H * (0.08 + r() * 0.2));
        rechteck(P, x, yb - h2, x + w2 - 1, yb, 'J');
        for (y = yb - h2 + 1; y < yb - 1; y += 2) for (i = x + 1; i < x + w2 - 1; i += 2) if (r() < (nacht ? 0.55 : 0.35)) P.put(i, y, nacht || st === 'abend' ? 'U' : 'E');
        x += w2 + (r() < 0.3 ? 1 : 0);
      }
      rechteck(P, 0, yb, W - 1, yb, 'K');
      spiegel(P, r, yb + 1, H, 'Q', 'O');
      for (y = yb + 2; y < H; y += 2) for (x = 0; x < W; x++) if (P.get(x, 2 * (yb + 1) - y - 1) === P.key('U') && r() < 0.6) P.put(x, y, 'U');
      /* Brücke */
      var by = yb + Math.round(H * 0.07);
      rechteck(P, 0, by, W - 1, by, 'X');
      for (x = Math.round(W / 6); x < W; x += Math.round(W / 3)) rechteck(P, x, by, x + 1, H - 1, 'X');
    } },
    insel: { name: 'Isla de ensueño', st: ['meer', 'abend', 'nacht'], mal: function (P, r, st) {
      var W = P.W, H = P.H, hz = 0.5 + r() * 0.05, sx = 0.25 + r() * 0.5, ix = 0.3 + r() * 0.4, x, i;
      himmel(P, r, hz, 'ADE');
      if (st === 'nacht') { sterne(P, r, Math.round(W * H / 60), hz); mond(P, sx, 0.2, 0.09); } else { sonne(P, sx, st === 'abend' ? hz - 0.05 : 0.18, 0.1, st === 'abend' ? 'E' : null); wolke(P, 0.2 + r() * 0.6, 0.12, 0.22, 'H'); }
      rechteck(P, 0, Math.round(hz * H), W - 1, H - 1, 'O');
      spiegel(P, r, Math.round(hz * H), H, 'Q', 'O', st === 'nacht' ? undefined : sx);
      cellEll(P, ix * W, H * 0.8, W * 0.22, H * 0.09, 'M');
      cellEll(P, ix * W, H * 0.74, W * 0.17, H * 0.06, 'L');
      palme(P, Math.round(ix * W - W * 0.05), Math.round(H * 0.74), Math.round(H * 0.32), 'N', 'K');
      palme(P, Math.round(ix * W + W * 0.07), Math.round(H * 0.75), Math.round(H * 0.24), 'N', 'K');
      haus(P, Math.round(ix * W + W * 0.1), Math.round(H * 0.77), Math.max(4, Math.round(W * 0.07)), Math.max(3, Math.round(H * 0.06)), 't', 'Y', st === 'nacht' ? 'U' : null, 'N');
      for (i = 0; i < Math.round(W / 8); i++) { x = Math.floor(r() * W); var y = Math.round(H * (0.86 + r() * 0.12)); P.put(x, y, 'Q'); P.put(x + 1, y, 'Q'); }
      if (W >= 40 && st !== 'nacht') stelle(P, '🐬', (ix > 0.5 ? 0.18 : 0.82) * W, H * 0.9, W * 0.14, H * 0.16);
    } },
    felder: { name: 'Campos', st: ['mittag', 'herbst', 'abend', 'pastell'], mal: function (P, r, st) {
      var W = P.W, H = P.H, hz = 0.4 + r() * 0.05, x, y, i, vx = W * (0.3 + r() * 0.4), vy = hz * H - H * 0.3;
      himmel(P, r, hz + 0.1, 'ADE');
      sonne(P, 0.15 + r() * 0.7, st === 'abend' ? hz - 0.06 : 0.16, 0.08, st === 'abend' ? 'E' : null);
      for (i = 0; i < 2; i++) wolke(P, 0.1 + r() * 0.8, 0.1 + r() * 0.15, 0.16 + r() * 0.1, 'H');
      huegel(P, r, hz + 0.04, 0.06, 1.4, 'I');
      var farben = st === 'herbst' ? ['M', 'L', 'U', 'W'] : (st === 'pastell' ? ['L', 'M', 'W', 'U'] : ['L', 'M', 'W', 'K']);
      var grenzen = [hz + 0.05], g = hz + 0.05;
      while (g < 1) { g += 0.06 + (g - hz) * 0.45; grenzen.push(g); }
      for (i = 0; i < grenzen.length - 1; i++) {
        var y0 = Math.round(grenzen[i] * H), y1 = Math.round(grenzen[i + 1] * H), c = farben[i % farben.length], ph = r() * 6.28, cs = c === 'K' ? 'L' : (c === 'L' ? 'K' : (c === 'M' ? 'L' : 'K'));
        for (y = y0; y < Math.min(H, y1 + 1); y++) for (x = 0; x < W; x++) {
          var wy = y + Math.round(0.6 * Math.sin(x * 0.3 + ph));
          if (wy < y0) continue;
          var fur = Math.floor((x - vx) / Math.max(1, (y - vy)) * 9 + 100);
          P.put(x, y, (fur % 2 === 0 && (i % 2 === 1)) ? cs : c);
        }
      }
      var hx = Math.round(W * (0.62 + r() * 0.25)), hy = Math.round((hz + 0.1) * H);
      haus(P, hx, hy, Math.max(5, Math.round(W * 0.1)), Math.max(4, Math.round(H * 0.09)), 'r', 'R', 'w', 'N');
      laubbaum(P, hx - 3, hy, Math.round(H * 0.16), st === 'herbst' ? 'U' : 'K', 'N');
    } },
    weltall: { name: 'En el espacio', namen: ['En el espacio', 'Planeta lejano', 'Viaje a las estrellas'], st: ['nacht'], mal: function (P, r) {
      var W = P.W, H = P.H, x, y, i, px = 0.2 + r() * 0.6, rad = 0.16 + r() * 0.06;
      P.bg('A'); for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (Math.sin(x * 0.09 + y * 0.05 + px * 9) + Math.sin(x * 0.04 - y * 0.11) > 1.25) P.put(x, y, 'D');
      sterne(P, r, Math.round(W * H / 30), 1);
      var cx = px * W, cy = H * 0.34, R = rad * H;
      for (y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++) for (x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
        var u = x + 0.5 - cx, v = y + 0.5 - cy; if (u * u + v * v > R * R) continue;
        P.put(x, y, Math.floor((v + R) / R * 3 + Math.sin(u * 0.4)) % 2 ? 'U' : 'W');
      }
      for (i = -R * 2; i <= R * 2; i += 0.5) { var rx = cx + i, ry = cy + i * 0.22 + Math.sqrt(Math.max(0, 1 - (i / (R * 2)) * (i / (R * 2)))) * R * 0.38; if (!(Math.abs(i) < R * 0.9 && ry < cy + 1)) { P.put(Math.round(rx), Math.round(ry), 'F'); } }
      cellKreis(P, (1 - px) * W, H * 0.16, H * 0.06, 'I');
      var tops = huegel(P, r, 1.0, 0.22, 0.9, 'J');
      for (i = 0; i < Math.round(W / 9); i++) { x = Math.floor(r() * W); y = Math.round(tops[x] + 2 + r() * (H - tops[x] - 3)); var cr = 1 + r() * Math.max(1, W / 30); cellEll(P, x, y, cr * 1.4, cr * 0.6, 'I'); cellEll(P, x, y + 0.3, cr * 1.1, cr * 0.4, 'K'); }
      if (W >= 32) stelle(P, pk(r, ['🚀', '🛸']), W * (px > 0.5 ? 0.22 : 0.78), H * 0.62, W * 0.16, H * 0.22);
    } },
    unterwasser: { name: 'Bajo el mar', namen: ['Bajo el mar', 'Arrecife de coral', 'En el fondo del mar'], st: ['meer'], mal: function (P, r) {
      var W = P.W, H = P.H, x, y, i, ph = r() * 6.28;
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) P.put(x, y, y < H * (0.35 + 0.03 * Math.sin(x * 0.2 + ph)) ? 'D' : (y < H * 0.68 ? 'A' : 'O'));
      for (i = 0; i < 4; i++) { var sx = W * (0.1 + 0.25 * i + r() * 0.1); for (y = 0; y < H * 0.75; y++) { var w = 0.6 + y / H * 2; for (x = Math.round(sx + y * 0.35 - w); x <= Math.round(sx + y * 0.35 + w); x++) if ((y + i) % 3) { var k = P.get(x, y); if (k === P.key('D') || k === P.key('A')) P.put(x, y, k === P.key('D') ? 'E' : 'D'); } } }
      var tops = huegel(P, r, 1.0, 0.16, 1.1, 'M');
      for (i = 0; i < Math.round(W / 4); i++) { x = Math.floor(r() * W); var hg = Math.round(H * (0.12 + r() * 0.22)), wc = r() < 0.5 ? 'K' : 'L'; for (y = 0; y < hg; y++) P.put(Math.round(x + Math.sin(y * 0.5 + i) * 1.2), tops[x] - y, wc); }
      for (i = 0; i < Math.round(W / 10); i++) { x = Math.floor(r() * W); cellKreis(P, x, tops[x] - 1, 1 + r() * Math.max(1, H / 20), pk(r, ['U', 'W'])); }
      for (i = 0; i < Math.round(W / 6); i++) { x = Math.floor(r() * W); y = Math.floor(r() * H * 0.6); P.put(x, y, 'Z'); }
      var fische = ['🐠', '🐟', '🐡', '🐢', '🐙'], f1 = Math.floor(r() * 5);
      if (W >= 28) { stelle(P, fische[f1], W * 0.3, H * 0.48, W * 0.22, H * 0.2); stelle(P, fische[(f1 + 2) % 5], W * 0.7, H * 0.66, W * 0.2, H * 0.18); }
      if (W >= 48) stelle(P, fische[(f1 + 4) % 5], W * 0.55, H * 0.3, W * 0.12, H * 0.12);
    } }
  };
  var LAND_LISTE = ['bergsee', 'huegel', 'kueste', 'wald', 'wueste', 'stadt', 'felder', 'insel', 'nordlicht', 'unterwasser', 'weltall'];
  var LAND_BG = { bergsee: 'himmel', kueste: 'kueste_abend', huegel: 'blumenwiese', wueste: 'wueste', wald: 'waldboden', nordlicht: 'schnee', stadt: 'stadt', insel: 'strand', felder: 'bauernhof', weltall: 'weltall', unterwasser: 'unterwasser' };

  /* ================= Muster ================= */
  var MUSTER = {
    mandala: { name: 'Mandala', mal: function (P, r) {
      var W = P.W, H = P.H, cx = W / 2, cy = H / 2, R = H * 0.49, x, y, dx, dy, rr, th, s, t, c;
      var N1 = pk(r, [6, 8]), N3 = pk(r, [8, 12, 16]), N4 = N3 * 2, dreh = r() < 0.5 ? 0 : Math.PI / N3;
      var c1 = pk(r, ['e', 'f']), c2 = c1 === 'e' ? 'f' : 'e';
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
        dx = (x + 0.5 - cx) / R; dy = (y + 0.5 - cy) / R; rr = Math.sqrt(dx * dx + dy * dy); th = Math.atan2(dy, dx); c = 'm';
        if (rr > 1.0) {
          var ex = Math.min(x + 0.5, W - x - 0.5), ey = Math.min(y + 0.5, H - y - 0.5), d = Math.sqrt(ex * ex + ey * ey) / R;
          c = d < 0.28 ? (Math.floor(d * 14) % 2 ? 'j' : 'h') : (((x + y) % 4 === 0 && (x % 2 === 0)) ? 'j' : 'm');
        } else if (rr < 0.09) c = 'i';
        else if (rr < 0.16) c = c1;
        else if (rr < 0.42) { s = Math.abs(Math.cos(N1 * th / 2)); t = (rr - 0.16) / 0.26; c = t < 0.2 + 0.8 * s ? (t < (0.2 + 0.8 * s) * 0.5 ? 'h' : c2) : 'm'; }
        else if (rr < 0.46) c = 'q';
        else if (rr < 0.78) { s = Math.abs(Math.cos(N3 * (th + dreh) / 2)); t = (rr - 0.46) / 0.32; c = t < 0.15 + 0.85 * s ? (s > 0.93 && t > 0.35 && t < 0.62 ? 'i' : c1) : (t > 0.8 && Math.abs(Math.cos(N3 * (th + dreh) / 2 + Math.PI / 2)) > 0.9 ? 'h' : 'm'); }
        else if (rr < 0.82) c = 'q';
        else { s = Math.abs(Math.cos(N4 * th / 2)); t = (rr - 0.82) / 0.18; c = t < 0.6 * s ? c2 : (t < 0.6 * s + 0.15 ? 'l' : 'm'); }
        P.put(x, y, c);
      }
    } },
    buntglas: { name: 'Vitral', mal: function (P, r) {
      var W = P.W, H = P.H, sp = Math.max(4, Math.round(W / 9)), pts = [], x, y, i, d1, d2, b1, d, cx = W / 2, cy = H / 2, sek = pk(r, [6, 8, 10]);
      for (y = -sp; y < H + sp; y += sp) for (x = -sp; x < W + sp; x += sp) pts.push([x + sp * (0.2 + 0.6 * r()), y + sp * (0.2 + 0.6 * r())]);
      var farben = ['e', 'f', 'h', 'i', 'j', 'l'], off = Math.floor(r() * 6), col = [];
      for (i = 0; i < pts.length; i++) {
        var px = pts[i][0] - cx, py = pts[i][1] - cy, th = Math.atan2(py, px), rr = Math.sqrt(px * px + py * py) / (H * 0.5);
        var ring = Math.min(3, Math.floor(rr * 2.2)), seg = Math.floor((th + Math.PI) / (2 * Math.PI) * sek);
        col.push(rr < 0.18 ? 'i' : farben[(off + ring * 2 + (seg % 2)) % farben.length]);
      }
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
        d1 = 1e9; d2 = 1e9; b1 = 0;
        for (i = 0; i < pts.length; i++) { d = (pts[i][0] - x - 0.5) * (pts[i][0] - x - 0.5) + (pts[i][1] - y - 0.5) * (pts[i][1] - y - 0.5); if (d < d1) { d2 = d1; d1 = d; b1 = i; } else if (d < d2) d2 = d; }
        P.put(x, y, Math.sqrt(d2) - Math.sqrt(d1) < 0.95 ? 'q' : col[b1]);
      }
      rechteck(P, 0, 0, W - 1, 0, 'q'); rechteck(P, 0, H - 1, W - 1, H - 1, 'q'); rechteck(P, 0, 0, 0, H - 1, 'q'); rechteck(P, W - 1, 0, W - 1, H - 1, 'q');
    } },
    fliesen: { name: 'Mosaico de azulejos', mal: function (P, r) {
      var W = P.W, H = P.H, T = W >= 56 ? 12 : (W >= 36 ? 10 : 8), art = Math.floor(r() * 4), x, y, u, v, a, b, du, dv, c, cc = (T - 1) / 2, ox = Math.floor((W % T) / 2), oy = Math.floor((H % T) / 2);
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
        u = ((x - ox) % T + T) % T; v = ((y - oy) % T + T) % T; a = Math.min(u, T - 1 - u); b = Math.min(v, T - 1 - v); du = Math.abs(u - cc); dv = Math.abs(v - cc); c = 'm';
        if (art === 0) c = du + dv < T * 0.2 ? 'i' : (du + dv < T * 0.34 ? 'e' : (a + b < T * 0.2 ? 'f' : (du + dv < T * 0.42 && (u + v) % 2 ? 'h' : 'm')));
        else if (art === 1) { var dc = Math.sqrt(du * du + dv * dv), dk = Math.sqrt(a * a + b * b); c = dc < T * 0.16 ? 'i' : (dc < T * 0.3 ? 'e' : (dk < T * 0.32 ? (dk < T * 0.2 ? 'h' : 'f') : 'm')); }
        else if (art === 2) c = Math.max(du, dv) < T * 0.14 ? 'i' : (Math.min(du, dv) < 0.8 && Math.max(du, dv) < T * 0.46 ? 'e' : (Math.abs(du - dv) < 0.8 && du < T * 0.36 ? 'f' : (a + b < 2 ? 'h' : 'm')));
        else c = (Math.abs(Math.sin(u / T * Math.PI) * T * 0.4 - v + T * 0.3) < 1.1 || Math.abs(Math.sin(v / T * Math.PI) * T * 0.4 - u + T * 0.3) < 1.1) ? 'e' : (du + dv < T * 0.18 ? 'i' : (a < 1 || b < 1 ? 'h' : 'm'));
        if (T >= 10 && (u === 0 || v === 0)) c = 'j';
        P.put(x, y, c);
      }
    } },
    flicken: { name: 'Colcha de retazos', mal: function (P, r) {
      var W = P.W, H = P.H, Q = W >= 56 ? 9 : (W >= 36 ? 7 : 5), nx = Math.ceil(W / Q), ny = Math.ceil(H / Q), bx, by, x, y, u, v, art, c1, c2, f = ['e', 'f', 'h', 'i', 'l'];
      for (by = 0; by < ny; by++) for (bx = 0; bx < nx; bx++) {
        var qx = bx < nx / 2, qy = by < ny / 2; art = (bx + by) % 2 === 0 ? 0 : 1 + Math.floor(r() * 3);
        c1 = f[(bx * 3 + by * 2) % f.length]; c2 = (bx + by) % 3 === 0 ? 'm' : 'j';
        for (v = 0; v < Q; v++) for (u = 0; u < Q; u++) {
          x = bx * Q + u; y = by * Q + v; if (x >= W || y >= H) continue;
          var c;
          if (art === 0) { var uu = qx ? u : Q - 1 - u, vv = qy ? v : Q - 1 - v; c = uu + vv < Q - 1 ? c2 : (uu + vv === Q - 1 ? 'q' : c1); }
          else if (art === 1) c = (Math.floor(u / Math.max(1, Q / 3)) + Math.floor(v / Math.max(1, Q / 3))) % 2 ? c1 : c2;
          else if (art === 2) c = Math.abs(u - (Q - 1) / 2) < Q * 0.22 && Math.abs(v - (Q - 1) / 2) < Q * 0.22 ? 'i' : (u % 2 ? c1 : c2);
          else c = (u - (Q - 1) / 2) * (u - (Q - 1) / 2) + (v - (Q - 1) / 2) * (v - (Q - 1) / 2) < Q * Q * 0.12 ? c1 : c2;
          if (u === 0 || v === 0) c = 'm';
          P.put(x, y, c);
        }
      }
    } },
    teppich: { name: 'Alfombra tejida', mal: function (P, r) {
      var W = P.W, H = P.H, x, y, y0 = 2, i = 0, f = ['e', 'f', 'h', 'i', 'l'], arten = ['zz', 'raute', 'streif', 'punkt'];
      P.bg('m');
      rechteck(P, 0, 0, W - 1, 1, 'q'); rechteck(P, 0, H - 2, W - 1, H - 1, 'q');
      while (y0 < H - 2) {
        var bh = Math.min(H - 2 - y0, Math.max(3, Math.round(H * (0.08 + r() * 0.1)))), art = arten[(i + Math.floor(r() * 2)) % 4], c1 = f[(i * 2) % 5], c2 = f[(i * 2 + 3) % 5], per = Math.max(4, bh * 2);
        for (y = y0; y < y0 + bh; y++) for (x = 0; x < W; x++) {
          var v = y - y0, c = 'm';
          if (art === 'zz') { var tri = Math.abs((x % per) - per / 2) / (per / 2) * (bh - 1); c = v >= tri ? c1 : c2; }
          else if (art === 'raute') { var dx = Math.abs((x % per) - per / 2) / (per / 2), dy = Math.abs(v - (bh - 1) / 2) / Math.max(1, (bh - 1) / 2); c = dx + dy <= 1 ? (dx + dy <= 0.45 ? c2 : c1) : 'm'; }
          else if (art === 'streif') c = v % 3 === 1 ? c1 : (v % 3 === 2 && x % 2 ? c2 : 'm');
          else c = (x % 4 === 1 && v % 3 === 1) ? c1 : 'j';
          P.put(x, y, c);
        }
        y0 += bh; if (y0 < H - 2) { rechteck(P, 0, y0, W - 1, y0, 'q'); y0++; }
        i++;
      }
      rechteck(P, 0, 0, 0, H - 1, 'q'); rechteck(P, W - 1, 0, W - 1, H - 1, 'q');
    } },
    /* japanisches Wellenmuster: Reihen von Halbkreisen mit Ringen, jede Reihe liegt halb über der vorigen */
    wellen: { name: 'Patrón de olas', mal: function (P, r) {
      var W = P.W, H = P.H, R = W >= 56 ? 10 : (W >= 36 ? 8 : 6), x, y, j, i, i0, d, cy, cx, ro, best, bj, off = r() < 0.5 ? R * 0.5 : 0, ph = Math.floor(r() * 3);
      P.bg('m');
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
        best = -1; bj = 0;
        for (j = Math.floor((y + 0.5 + R) / (R * 0.5)); j >= Math.ceil((y + 0.5) / (R * 0.5)); j--) {
          cy = j * R * 0.5; ro = ((j % 2 + 2) % 2 ? R : 0) + off;
          i0 = Math.round((x + 0.5 - ro) / (2 * R));
          for (i = i0 - 1; i <= i0 + 1; i++) {
            cx = i * 2 * R + ro;
            d = Math.sqrt((x + 0.5 - cx) * (x + 0.5 - cx) + (y + 0.5 - cy) * (y + 0.5 - cy));
            if (d <= R && (best < 0 || d < best)) { best = d; bj = j; }
          }
          if (best >= 0) break;
        }
        if (best < 0) continue;
        var ring = Math.floor(best / R * 4), farbe = (bj + ph) % 3 === 0 ? 'h' : ((bj + ph) % 3 === 1 ? 'e' : 'f');
        P.put(x, y, best > R - 0.85 ? 'q' : (best < R * 0.16 ? 'i' : (ring % 2 === 0 ? farbe : 'm')));
      }
    } }
  };
  var MUSTER_LISTE = ['mandala', 'fliesen', 'buntglas', 'flicken', 'wellen', 'teppich'];

  /* ================= Emoji-Sammlungen für Szenen ================= */
  var POOL = null;
  function pools() {
    if (POOL) return POOL;
    var E = window.AgEmoji, L = (E && E.liste) || [], i, x, p = { tisch: [], regal: [], weide: [], meer: [], himmel: [], portraet: [] };
    function ok(x) { return x && !x.aus; }   /* ob das Gerät es malen kann, wird erst beim Auswählen geprüft (aus) – alle auf einmal zu prüfen dauert am Handy Sekunden */
    for (i = 0; i < L.length; i++) {
      x = L[i]; if (!ok(x)) continue;
      if (x.welt === 'tisch' && /Obst|Essen|Süßes|Getränke/.test(x.kat)) p.tisch.push(x);
      if ((x.welt === 'zimmer' && /Spielzeug|Sport|Dinge/.test(x.kat)) || (x.welt === 'buehne' && x.kat === 'Música')) p.regal.push(x);
      if (x.welt === 'wiese' && x.kat === 'Animales') p.weide.push(x);
      if (x.welt === 'meer' && x.kat === 'Animales' && x.e !== '🪸') p.meer.push(x);
      if ((x.welt === 'himmel' && /Fahrzeuge|Tiere/.test(x.kat)) || x.e === '🎈' || x.e === '🪁') p.himmel.push(x);
      if (x.kat === 'Animales' || x.kat === 'Plantas' || x.e === '👑' || x.e === '💎') p.portraet.push(x);
    }
    for (var k in p) { var perm = mischen(p[k].length, 5101 + k.length * 37), a = []; for (i = 0; i < perm.length; i++) a.push(p[k][perm[i]]); p[k] = a; }
    POOL = p;
    return p;
  }
  function aus(pool, i) {
    var E = window.AgEmoji, n = pool.length, k, x;
    if (!n) return null;
    for (k = 0; k < Math.min(n, 25); k++) { x = pool[(((i + k * 7) % n) + n) % n]; if (!E || !E.geht || E.geht(x.e)) return x; }
    return null;
  }

  /* ================= Szenen mit mehreren Emoji ================= */
  var GRUPPE = {
    stillleben: function (P, r, i, fw) {
      var p = pools().tisch, W = P.W, H = P.H, a = aus(p, i * 3), b = aus(p, i * 3 + 1), c = aus(p, i * 3 + 2), ty = Math.round(H * 0.7), x;
      if (!a || !b || !c) return null;
      P.bg('m'); for (x = 0; x < W; x += 4) rechteck(P, x, 0, x, ty - 1, 'j');
      rechteck(P, 0, Math.round(H * 0.5), W - 1, Math.round(H * 0.5), 'q');
      rechteck(P, 0, ty, W - 1, H - 1, 'n'); for (x = 0; x < W; x += Math.max(4, Math.round(W / 6))) rechteck(P, x, ty + 1, x, H - 1, 'N');
      rechteck(P, 0, ty, W - 1, ty, 'T');
      var gross = W < 36 ? 0.5 : 0.46;
      cellEll(P, W * 0.27, ty + 1.5, W * 0.12, Math.max(1, H * 0.03), 'N'); cellEll(P, W * 0.73, ty + 1.5, W * 0.12, Math.max(1, H * 0.03), 'N');
      if (W >= 36) stelle(P, a.e, W * 0.25, ty + 1, W * 0.3, H * 0.3);
      if (W >= 36) stelle(P, c.e, W * 0.75, ty + 1, W * 0.3, H * 0.3);
      cellEll(P, W * 0.5, ty + 2, W * 0.16, Math.max(1, H * 0.035), 'N');
      stelle(P, b.e, W * 0.5, ty + 2, W * 0.45, H * gross);
      return { name: 'Bodegón con ' + b.name, bg: 'holztisch' };
    },
    regal: function (P, r, i, fw) {
      var p = pools().regal, W = P.W, H = P.H, j, x, br = [Math.round(H * 0.45), Math.round(H * 0.9)], n = W >= 48 ? 3 : 2, items = [];
      for (j = 0; j < n * 2; j++) items.push(aus(p, i * 6 + j));
      if (!items[0]) return null;
      P.bg('m'); for (x = 2; x < W; x += 5) rechteck(P, x, 0, x, H - 1, 'j');
      rechteck(P, 0, 0, Math.max(1, Math.round(W * 0.04)), H - 1, 'n'); rechteck(P, W - 1 - Math.max(1, Math.round(W * 0.04)), 0, W - 1, H - 1, 'n');
      for (j = 0; j < 2; j++) { rechteck(P, 0, br[j], W - 1, Math.min(H - 1, br[j] + 1), 'n'); rechteck(P, 0, Math.min(H - 1, br[j] + 2), W - 1, Math.min(H - 1, br[j] + 2), 'N'); }
      for (j = 0; j < n * 2; j++) { if (!items[j]) continue; var row = j < n ? 0 : 1, col = j % n; stelle(P, items[j].e, W * (0.12 + 0.76 * (col + 0.5) / n), br[row], W * 0.76 / n * 0.86, H * 0.34); }
      return { name: 'Estante con ' + items[0].name, bg: 'kinderzimmer' };
    },
    weide: function (P, r, i, fw) {
      var p = pools().weide, W = P.W, H = P.H, a = aus(p, i * 3), b = aus(p, i * 3 + 1), c = aus(p, i * 3 + 2), x, hz = 0.46;
      if (!a) return null;
      himmel(P, r, hz, 'ADE'); sonne(P, 0.15 + r() * 0.7, 0.16, 0.07, null); wolke(P, 0.2 + r() * 0.6, 0.12, 0.2, 'H');
      huegel(P, r, hz + 0.05, 0.08, 1.2, 'I'); var tops = huegel(P, r, hz + 0.16, 0.06, 0.8, 'L');
      rechteck(P, 0, Math.round(H * 0.62), W - 1, H - 1, 'M');
      for (x = 1; x < W; x += Math.max(4, Math.round(W / 9))) rechteck(P, x, Math.round(H * 0.56), x, Math.round(H * 0.66), 'n');
      rechteck(P, 0, Math.round(H * 0.58), W - 1, Math.round(H * 0.58), 'n'); rechteck(P, 0, Math.round(H * 0.63), W - 1, Math.round(H * 0.63), 'n');
      if (b && W >= 36) stelle(P, b.e, W * 0.24, H * 0.7, W * 0.22, H * 0.2);
      if (c && W >= 44) stelle(P, c.e, W * 0.78, H * 0.74, W * 0.24, H * 0.24);
      stelle(P, a.e, W * 0.5, H - 1, W * 0.42, H * 0.38);
      return { name: 'Prado con ' + a.name, bg: 'bauernhof' };
    },
    aquarium: function (P, r, i, fw) {
      var p = pools().meer, W = P.W, H = P.H, a = aus(p, i * 3), b = aus(p, i * 3 + 1), c = aus(p, i * 3 + 2), x, y, x0 = Math.round(W * 0.05), x1 = W - 1 - x0, y0 = Math.round(H * 0.08), y1 = H - 1 - Math.round(H * 0.06);
      if (!a) return null;
      P.bg('m'); rechteck(P, 0, y1 + 1, W - 1, H - 1, 'n');
      rechteck(P, x0, y0, x1, y1, 'q');
      for (y = y0 + 1; y < y1; y++) for (x = x0 + 1; x < x1; x++) P.put(x, y, y < y0 + (y1 - y0) * 0.45 ? 'Q' : 'O');
      rechteck(P, x0 + 1, y0 + 1, x1 - 1, y0 + 1, 'D');
      for (x = x0 + 1; x < x1; x++) { var t = y1 - 1 - Math.round(1 + Math.abs(Math.sin(x * 0.25)) * H * 0.06); rechteck(P, x, t, x, y1 - 1, 'M'); }
      for (var k = 0; k < Math.round(W / 6); k++) { x = x0 + 2 + Math.floor(r() * (x1 - x0 - 4)); var hg = Math.round(H * (0.15 + r() * 0.2)); for (y = 0; y < hg; y++) P.put(Math.round(x + Math.sin(y * 0.6 + k) * 1.1), y1 - 2 - y, k % 2 ? 'K' : 'L'); }
      for (k = 0; k < Math.round(W / 5); k++) P.put(x0 + 2 + Math.floor(r() * (x1 - x0 - 4)), y0 + 2 + Math.floor(r() * (y1 - y0) * 0.7), 'Z');
      if (b && W >= 36) stelle(P, b.e, W * 0.3, H * 0.5, W * 0.24, H * 0.24);
      if (c && W >= 44) stelle(P, c.e, W * 0.72, H * 0.74, W * 0.2, H * 0.2);
      stelle(P, a.e, W * (W >= 36 ? 0.62 : 0.5), H * 0.56, W * 0.34, H * 0.3);
      return { name: 'Acuario con ' + a.name, bg: 'unterwasser' };
    },
    luft: function (P, r, i, fw) {
      var p = pools().himmel, W = P.W, H = P.H, a = aus(p, i * 3), b = aus(p, i * 3 + 1), c = aus(p, i * 3 + 2);
      if (!a) return null;
      himmel(P, r, 0.9, 'ADE'); sonne(P, 0.1 + r() * 0.8, 0.14, 0.07, null);
      for (var k = 0; k < 3; k++) wolke(P, 0.1 + r() * 0.8, 0.2 + r() * 0.45, 0.18 + r() * 0.14, 'H');
      huegel(P, r, 1.0, 0.12, 1.2, 'I'); huegel(P, r, 1.04, 0.1, 0.9, 'L');
      if (b && W >= 36) stelle(P, b.e, W * 0.22, H * 0.4, W * 0.22, H * 0.22);
      if (c && W >= 44) stelle(P, c.e, W * 0.8, H * 0.3, W * 0.2, H * 0.2);
      stelle(P, a.e, W * 0.55, H * 0.72, W * 0.4, H * 0.4);
      return { name: a.name + ' en el cielo', bg: 'himmel' };
    }
  };
  var GRUPPE_LISTE = ['stillleben', 'weide', 'regal', 'aquarium', 'luft'];
  var GRUPPE_ST = { weide: ['mittag', 'morgen', 'herbst', 'pastell'], luft: ['mittag', 'morgen', 'abend', 'pastell'], aquarium: ['meer'] };

  /* ---------- Schattenriss vor Sonne oder Mond ---------- */
  function schattenriss(P, r, ent, st) {
    var W = P.W, H = P.H, hz = 0.8, sx = 0.4 + r() * 0.2, x, sy = st === 'nacht' ? 0.4 : 0.48, sr = 0.34;
    himmel(P, r, hz, 'ADE');
    if (st === 'nacht') { sterne(P, r, Math.round(W * H / 60), hz); cellKreis(P, sx * W, H * sy, H * sr, 'F'); }
    else { cellKreis(P, sx * W, H * sy, H * (sr + 0.06), 'E'); cellKreis(P, sx * W, H * sy, H * sr, 'F'); voegel(P, r, 3, 'X'); }
    var tops = huegel(P, r, hz + 0.06, 0.06, 0.8, 'X');
    /* Schattenriss kleiner als die Scheibe, damit man die Umrisse (Ohren, Beine, Schwanz) vor dem hellen Kreis erkennt */
    var z = emojiZ(P, ent.e, W * 0.42, H * 0.46);
    if (z) setzeZ(P, z, Math.round(sx * W - z.w / 2), tops[Math.min(W - 1, Math.max(0, Math.round(sx * W)))] - z.h + 1, 'X');
    for (x = 0; x < W; x += 2 + Math.floor(r() * 3)) { var t = tops[x]; P.put(x, t - 1, 'X'); if (r() < 0.4) P.put(x, t - 2, 'X'); }
    var bx = sx < 0.5 ? W * (0.82 + r() * 0.1) : W * (0.08 + r() * 0.1);
    laubbaum(P, bx, tops[Math.min(W - 1, Math.round(bx))], Math.round(H * (0.3 + r() * 0.12)), 'X', 'X');
  }
  /* für Schattenrisse nur Tiere mit klarem Umriss (Ohren, Hals, Beine, Schwanz) – runde, dichte Tiere wären nur ein Klecks */
  var SILH = [['🦒', 'Jirafa'], ['🦌', 'Ciervo'], ['🐈', 'Gato'], ['🐎', 'Caballo'], ['🐕', 'Perro'], ['🐘', 'Elefante'], ['🐇', 'Liebre'], ['🦘', 'Canguro'],
    ['🦕', 'Dino de cuello largo'], ['🦖', 'T-Rex'], ['🦩', 'Flamenco'], ['🐫', 'Camello'], ['🐓', 'Gallo'], ['🦢', 'Cisne'], ['🐿️', 'Ardilla'], ['🐺', 'Lobo'],
    ['🦙', 'Llama'], ['🐐', 'Cabra'], ['🐄', 'Vaca'], ['🦬', 'Bisonte'], ['🐊', 'Cocodrilo'], ['🦓', 'Cebra'], ['🦏', 'Rinoceronte'], ['🦚', 'Pavo real'], ['🐒', 'Mono'],
    ['🐆', 'Leopardo'], ['🦤', 'Dodo'], ['🐩', 'Caniche'], ['🦃', 'Pavo'], ['🐖', 'Cerdo']];
  var SILH_OK = null;
  function silhListe() {
    if (SILH_OK) return SILH_OK;
    var a = [], i, p;
    for (i = 0; i < SILH.length; i++) a.push({ e: SILH[i][0], name: SILH[i][1] });
    p = mischen(a.length, 7177); SILH_OK = []; for (i = 0; i < p.length; i++) SILH_OK.push(a[p[i]]);
    return SILH_OK;
  }
  var SILH_ST = ['abend', 'nacht', 'morgen', 'wueste'];
  var SILH_ZU = { abend: ' al atardecer', nacht: ' a la luz de la luna', morgen: ' con la luz del alba', wueste: ' al sol de la tarde' };

  /* ---------- ganz nah ---------- */
  function nah(P, r, ent) {
    var W = P.W, H = P.H, x, y, art = Math.floor(r() * 3), cx = W * (0.42 + r() * 0.16), cy = H * (0.5 + r() * 0.1);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var c = 'm';
      if (art === 0) c = Math.floor((x + y) / Math.max(3, W / 12)) % 2 ? 'j' : 'm';
      else if (art === 1) c = Math.floor((Math.atan2(y + 0.5 - cy, x + 0.5 - cx) + Math.PI) / (2 * Math.PI) * 16) % 2 ? 'j' : 'm';
      else { var d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) / H; c = d < 0.3 ? 'h' : (d < 0.5 ? 'j' : 'm'); }
      P.put(x, y, c);
    }
    var z = emojiZ(P, ent.e, W * 1.02, H * 1.12);
    if (!z) return false;
    setzeZ(P, z, Math.round(cx - z.w / 2), Math.round(cy - z.h * (0.46 + r() * 0.06)));
    return true;
  }
  /* für „ganz nah“: Köpfe und Dinge mit klarer Form (bei Ganzkörper-Tieren sähe man angeschnitten nur Fell) */
  var NAH = [['🦁', 'León'], ['🐯', 'Tigre'], ['🐼', 'Panda'], ['🐨', 'Koala'], ['🐵', 'Monito'], ['🐷', 'Cerdito'], ['🐻', 'Oso'], ['🐶', 'Perro'],
    ['🐱', 'Gato'], ['🦊', 'Zorro'], ['🐸', 'Rana'], ['🐮', 'Vaca'], ['🐰', 'Conejito'], ['🐭', 'Ratón'], ['🐹', 'Hámster'], ['🦄', 'Unicornio'],
    ['🐔', 'Gallina'], ['🐙', 'Pulpo'], ['🍓', 'Fresa'], ['🍉', 'Melón'], ['🍊', 'Naranja'], ['🍎', 'Manzana'], ['🍑', 'Melocotón'], ['🥝', 'Kiwi'],
    ['🍩', 'Rosquilla'], ['🧁', 'Pastelito'], ['🌻', 'Girasol'], ['🌺', 'Hibisco'], ['🌹', 'Rosa'], ['🍄', 'Hongo'], ['🐞', 'Mariquita'],
    ['🦋', 'Mariposa'], ['🐝', 'Abeja'], ['🐢', 'Tortuga'], ['🐠', 'Pez tropical'], ['🦉', 'Búho'], ['🐧', 'Pingüino'], ['🦜', 'Loro'],
    ['🍔', 'Hamburguesa'], ['🍕', 'Pizza'], ['🎃', 'Calabaza'], ['⚽', 'Balón de fútbol'], ['🎸', 'Guitarra'], ['🐲', 'Dragón'], ['🐳', 'Ballena'], ['🦀', 'Cangrejo']];
  var NAH_OK = null;
  function nahListe() {
    if (NAH_OK) return NAH_OK;
    var E = window.AgEmoji, a = [], i, p;
    for (i = 0; i < NAH.length; i++) if (!E || !E.geht || E.geht(NAH[i][0])) a.push({ e: NAH[i][0], name: NAH[i][1] });
    p = mischen(a.length, 9091); NAH_OK = []; for (i = 0; i < p.length; i++) NAH_OK.push(a[p[i]]);
    return NAH_OK;
  }
  /* ---------- im goldenen Medaillon ---------- */
  function medaillon(P, r, ent) {
    var W = P.W, H = P.H, x, y, art = Math.floor(r() * 3), cx = W / 2, cy = H * 0.53, ry = H * 0.42, rx = Math.min(W * 0.33, ry * 0.8);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var c = 'm';
      if (art === 0) c = Math.floor(x / Math.max(2, Math.round(W / 16))) % 2 ? 'e' : 'm';
      else if (art === 1) c = ((x + y) % 6 === 0 || (x - y + 600) % 6 === 0) ? 'f' : 'm';
      else c = (x % 5 === 2 && y % 5 === 2) ? 'e' : ((x % 5 === 2 || y % 5 === 2) && (x + y) % 2 ? 'j' : 'm');
      P.put(x, y, c);
    }
    rechteck(P, Math.round(cx), 0, Math.round(cx), Math.round(cy - ry), 'Y');
    cellEll(P, cx, cy, rx + Math.max(1.5, H * 0.045), ry + Math.max(1.5, H * 0.045), 'Y');
    cellEll(P, cx, cy, rx + Math.max(0.8, H * 0.02), ry + Math.max(0.8, H * 0.02), 'y');
    cellEll(P, cx, cy, rx, ry, 'h');
    cellEll(P, cx, cy - ry * 0.1, rx * 0.8, ry * 0.75, 'T');
    var z = emojiZ(P, ent.e, rx * 1.5, ry * 1.4);
    if (!z) return false;
    setzeZ(P, z, Math.round(cx - z.w / 2), Math.round(cy - z.h / 2 + ry * 0.05));
    return true;
  }

  /* ================= bisherige Emoji-Bilder und gemalte Motive in Stimmung tauchen ================= */
  var DRAUSSEN = { wiese: ['morgen', 'abend', 'herbst', 'pastell', 'mittag'], wald: ['morgen', 'herbst', 'winter', 'mittag'], himmel: ['morgen', 'abend', 'pastell', 'mittag'],
    strand: ['meer', 'abend', 'morgen'], schnee: ['winter'], wueste: ['wueste', 'abend'], stadt: ['abend', 'nacht', 'morgen'], nacht: ['nacht'] };
  var DRINNEN = { tisch: 1, kueche: 1, zimmer: 1, buehne: 1 };
  /* Grundfarbe → Stimmungsfarbe (nur die Umgebung; das Emoji selbst bleibt wie es ist) */
  function stimmungFaerben(P, st, maske, ganz) {
    var W = P.W, H = P.H, x, y, i, k, ch, K = function (c) { return P.key(c); }, m = {};
    var nacht = st === 'nacht';
    m[K('C')] = 'E'; m[K('y')] = 'F'; m[K('P')] = 'H'; m[K('g')] = 'L'; m[K('G')] = 'M'; m[K('d')] = 'K'; m[K('b')] = 'O'; m[K('a')] = 'Q';
    m[K('s')] = 'I'; m[K('S')] = 'J'; m[K('v')] = 'I'; m[K('V')] = 'J'; m[K('k')] = 'X'; m[K('o')] = 'U';
    if (nacht) { m[K('n')] = 'K'; m[K('t')] = 'M'; m[K('T')] = 'M'; }
    var kc = K('c'), kw = K('w'), kB = K('B');
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      i = y * W + x; if (maske && maske[i]) continue;
      k = P.grid[i]; ch = null;
      if (k === kc) ch = y < H * 0.3 ? 'A' : (y < H * 0.56 ? 'D' : 'E');
      else if (k === kw) ch = y < H * 0.55 ? 'H' : 'Z';
      else if (k === kB) ch = y < H * 0.5 ? 'A' : 'O';
      else if (m[k]) ch = m[k];
      if (ch && (ganz || ch)) P.grid[i] = K(ch);
    }
  }
  /* Innenräume: Wand und Tisch auf die ruhigen Töne einer Farbwelt bringen (nächstliegende Farbe) */
  function innenFaerben(P, fw, maske) {
    var W = P.W, H = P.H, i, k, ziel = [], zl = [], c, Lk = {}, best, bd, d, j;
    for (i = 0; i < MUSTER_KEYS.length; i++) { c = MUSTER_KEYS.charAt(i); ziel.push(P.key(c)); zl.push(lab(P.pal[c])); }
    var nk = P.key('n'), Nk = P.key('N');
    for (i = 0; i < W * H; i++) {
      if (maske && maske[i]) continue;
      k = P.grid[i]; if (!k || k === nk || k === Nk) continue;
      if (Lk[k] === undefined) {
        var L = lab(P.pal[P.KEYS.charAt(k - 1)]); best = ziel[0]; bd = 1e9;
        for (j = 0; j < ziel.length; j++) { d = dE(L, zl[j]); if (d < bd) { bd = d; best = ziel[j]; } }
        Lk[k] = best;
      }
      P.grid[i] = Lk[k];
    }
  }

  /* ================= Reihenfolge ================= */
  var ZYKLUS = ['emoji', 'land', 'hand', 'muster', 'emoji', 'gruppe', 'land', 'silh', 'emoji', 'nah', 'hand', 'rahmen'];
  function artVon(n) {
    var a = ZYKLUS[(n - 15) % ZYKLUS.length];
    if (n <= 20) { if (a === 'gruppe' || a === 'nah') a = 'land'; else if (a === 'silh' || a === 'rahmen') a = 'muster'; }
    return a;
  }
  /* wie oft kam diese Art schon vor Level n? (einmal mitgezählt und gemerkt) */
  var NRL = [], NRC = {}, NRN = 14;
  function nummer(n) {
    var a;
    while (NRN < n) { NRN++; a = artVon(NRN); NRL[NRN] = NRC[a] || 0; NRC[a] = NRL[NRN] + 1; }
    return NRL[n];
  }
  var CACHE = {};
  function fuer(n, gw, helfer) {
    if (n < 15) return null;
    var key = n + '|' + gw;
    if (CACHE[key]) return CACHE[key];
    var a = artVon(n), i = nummer(n), m = null, rr = lrng(n * 4241 + 77);
    /* kleine Bilder: Schattenriss und Medaillon wären zu grob – dafür ein Emoji-Bild bzw. ein Muster (eigene Nummern, keine Doppelten in der Nähe) */
    if (gw < 40 && a === 'silh') { a = 'emoji'; i += 3000; }
    else if (gw < 32 && a === 'rahmen') { a = 'muster'; i += 3; }
    try { m = baue(a, i, n, gw, helfer, rr); } catch (e) { if (window.console) console.warn('Bildwerk', n, e); m = null; }
    if (!m && a !== 'emoji') { try { m = helfer.emoji(i + 1000, gw); } catch (e2) { m = null; } }
    if (m) { m.art = m.art || a; CACHE[key] = m; }
    return m;
  }
  function baue(a, i, n, gw, helfer, rr) {
    var m, st, fw, k, ent;
    if (a === 'land') {
      k = LAND_LISTE[i % LAND_LISTE.length]; var L = LAND[k];
      st = L.st[Math.floor(i / LAND_LISTE.length + i * 3) % L.st.length];
      var zu = STIMM[st].zu, nm = L.namen ? L.namen[Math.floor(i / LAND_LISTE.length) % L.namen.length] : L.name;
      return { id: 'land_' + k + '_' + st, name: nm + (L.st.length > 1 ? zu : ''), bg: st === 'winter' ? 'schnee' : (st === 'nacht' && k !== 'weltall' ? 'abendhimmel' : LAND_BG[k]), pal: palette(st, null),
        mal: function (P, r) { L.mal(P, r, st); entwirren(P, 11); } };
    }
    if (a === 'muster') {
      k = MUSTER_LISTE[i % MUSTER_LISTE.length]; fw = FW_LISTE[(i * 3 + Math.floor(i / MUSTER_LISTE.length)) % FW_LISTE.length];
      return { id: 'muster_' + k + '_' + fw, name: MUSTER[k].name + FARBWELT[fw].zu, bg: 'pastellhimmel', pal: palette(null, fw),
        mal: function (P, r) { MUSTER[k].mal(P, r); entwirren(P, 10); } };
    }
    if (a === 'gruppe') {
      k = GRUPPE_LISTE[i % GRUPPE_LISTE.length]; fw = FW_LISTE[(i * 2 + 1) % FW_LISTE.length];
      var gs = GRUPPE_ST[k]; st = gs ? gs[Math.floor(i / GRUPPE_LISTE.length) % gs.length] : null;
      var probe = { name: '', bg: 'holztisch' }, gi = Math.floor(i / GRUPPE_LISTE.length);
      m = { id: 'gruppe_' + k + '_' + gi, name: '', bg: 'holztisch', pal: palette(st || 'mittag', fw),
        mal: function (P, r) { var x = GRUPPE[k](P, r, gi, fw); if (x) { m.name = x.name; m.bg = x.bg; } entwirren(P, 10); } };
      /* Name schon vorher wissen (für Level-Auswahl): die Szene einmal trocken malen */
      try { var P0 = AB.makeP(gw, gw * 3 / 4, AB.KEYS, m.pal); var x0 = GRUPPE[k](P0, lrng(1), gi, fw); if (!x0) return null; m.name = x0.name; m.bg = x0.bg; } catch (e) { return null; }
      return m;
    }
    if (a === 'silh') {
      ent = aus(silhListe(), i); if (!ent) return null;
      st = SILH_ST[i % SILH_ST.length];
      return { id: 'silh_' + i, name: ent.name + SILH_ZU[st], bg: st === 'nacht' ? 'weltall' : 'abendhimmel', pal: palette(st, null),
        mal: function (P, r) { schattenriss(P, r, ent, st); entwirren(P, 10); } };
    }
    if (a === 'nah') {
      ent = aus(nahListe(), i); if (!ent) return null;
      fw = FW_LISTE[(i * 5 + 2) % FW_LISTE.length]; if (fw === 'nachtgold') fw = 'rose';
      return { id: 'nah_' + i, name: ent.name + ' de cerca', bg: 'pastellhimmel', pal: palette(null, fw),
        mal: function (P, r) { nah(P, r, ent); entwirren(P, 10); } };
    }
    if (a === 'rahmen') {
      ent = aus(pools().portraet, i); if (!ent) return null;
      fw = FW_LISTE[(i * 4 + 3) % FW_LISTE.length];
      return { id: 'rahmen_' + i, name: ent.name + ' en marco dorado', bg: 'kuscheldecke', pal: palette(null, fw),
        mal: function (P, r) { medaillon(P, r, ent); entwirren(P, 10); } };
    }
    if (a === 'hand') {
      var hm = helfer.hand(i); if (!hm) return null;
      var runde = Math.floor(i / Math.max(1, helfer.handAnzahl));
      if (runde === 0) return hm;
      var HS = ['abend', 'nacht', 'winter', 'herbst', 'morgen', 'pastell'];
      st = HS[(runde - 1 + i) % HS.length];
      return { id: hm.id + '_' + st, name: hm.name + STIMM[st].zu, bg: STIMM[st].bg, pal: palette(st, null),
        mal: function (P, r) { hm.mal(P, r); stimmungFaerben(P, st, null, true); entwirren(P, 10); } };
    }
    /* emoji: das bisherige Bild, aber mit Stimmung */
    var em = helfer.emoji(i, gw); if (!em) return null;
    var welt = em.welt;
    if (DRAUSSEN[welt]) {
      var opts = DRAUSSEN[welt]; st = opts[(i * 7 + Math.floor(i / 5)) % opts.length];
      return { id: em.id + '_' + st, name: em.name + (/abend|nacht|winter|herbst|morgen/.test(st) ? STIMM[st].zu : ''), bg: em.bg, pal: palette(st, null), emoji: em.emoji, welt: welt, kat: em.kat,
        mal: function (P, r) { em.mal(P, r); stimmungFaerben(P, st, window.AgEmoji && AgEmoji.maske ? AgEmoji.maske(P.W, P.H) : null); entwirren(P, 10); } };
    }
    if (DRINNEN[welt]) {
      fw = FW_LISTE[(i * 3 + 1) % FW_LISTE.length]; if (fw === 'nachtgold') fw = 'salbei';
      return { id: em.id + '_' + fw, name: em.name, bg: em.bg, pal: palette(null, fw), emoji: em.emoji, welt: welt, kat: em.kat,
        mal: function (P, r) { em.mal(P, r); innenFaerben(P, fw, window.AgEmoji && AgEmoji.maske ? AgEmoji.maske(P.W, P.H) : null); entwirren(P, 10); } };
    }
    return em;
  }

  window.AgBildwerk = {
    fuer: fuer, artVon: artVon, STIMM: STIMM, FARBWELT: FARBWELT, LAND: LAND, MUSTER: MUSTER, GRUPPE: GRUPPE,
    palette: palette, entwirren: entwirren, lab: lab, dE: dE,
    /* Prüfhilfe: zeigt für jede Stimmung/Farbwelt die Farbpaare, die sich zu ähnlich sind */
    _pruefe: function (grenze) {
      var aus = [], k, a, b, ks, i, j;
      grenze = grenze || 12;
      function teste(name, pal) { ks = Object.keys(pal); for (i = 0; i < ks.length; i++) for (j = i + 1; j < ks.length; j++) { a = lab(pal[ks[i]]); b = lab(pal[ks[j]]); if (dE(a, b) < grenze) aus.push(name + ': ' + ks[i] + '/' + ks[j] + ' ' + dE(a, b).toFixed(1)); } }
      for (k in STIMM) teste(k, STIMM[k].pal);
      for (k in FARBWELT) teste(k, FARBWELT[k].pal);
      return aus;
    }
  };
})();

/*
 * Picknick-Ameisen - Spiel fuer die Spiele-Ecke.
 * Eine Datei, keine fremden Quellen. Laeuft auch im strengen Modus ("use strict").
 * Beim Laden passiert nichts ausser: window.AmeisenSpiel = { start: function (container, opts) {...} }
 * start(...) liefert { destroy, busy, back, pause, resume }.
 */
/* ===== Grafik-Stufe 2 (fast wie 3D, von Fable, 08.12.2026 nachts) - Quelle: Entwuerfe-Ameisenspiel\stufe2\stufe2.js ===== */
/* Picknick-Ameisen – Grafik-Stufe 2 („fast wie 3D“)
   Alles wird als 2D-Canvas gezeichnet (Verläufe und Pfade, keine Bilddateien, keine Bibliotheken, keine Pixel-Schleifen).
   Gedacht zum einmaligen Vorrendern in kleine Bilder (Sprites); im Spiel selbst wird nur drawImage benutzt.
   Einzige globale Variable: window.AgStufe2 */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var WEISS = [255, 255, 255], SCHWARZ = [0, 0, 0];
  var DUNKEL = [42, 22, 10];      /* warmes Dunkelbraun für Kontur, Beine und tiefe Schatten */
  var WARM = [255, 232, 196];     /* Reflexlicht vom hellen Tischtuch (kommt von unten zurück) */

  /* ---------- kleine Helfer ---------- */
  function hex2rgb(h) {
    var n;
    h = String(h).replace('#', '');
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    n = parseInt(h, 16);
    if (isNaN(n)) return [136, 136, 136];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  /* col ist das Farb-Objekt aus mkCol (m = '#rrggbb', rgb = [r,g,b]); zur Not geht auch nur ein Hex-Text */
  function rgbOf(col) {
    if (col && col.rgb && col.rgb.length === 3) return col.rgb;
    if (col && col.m) return hex2rgb(col.m);
    if (typeof col === 'string') return hex2rgb(col);
    return [136, 136, 136];
  }
  function mx(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
  function css(a, al) {
    var s = Math.round(a[0]) + ',' + Math.round(a[1]) + ',' + Math.round(a[2]);
    return al == null ? 'rgb(' + s + ')' : 'rgba(' + s + ',' + al + ')';
  }
  function lumOf(a) { return (0.299 * a[0] + 0.587 * a[1] + 0.114 * a[2]) / 255; }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function dot(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }

  /* Farbtöne einer Ameise: vom Glanz bis zum tiefen Schatten */
  function shades(col) {
    var c = rgbOf(col), sd = mx(c, DUNKEL, 0.4);
    return {
      hi: css(mx(c, WEISS, 0.6)), li: css(mx(c, WEISS, 0.3)), m: css(c),
      sd: css(sd), dk: css(mx(c, DUNKEL, 0.66)), rf: css(mx(sd, WARM, 0.42)),
      out: mx(c, DUNKEL, 0.8), leg: css(mx(c, DUNKEL, 0.68)), legHi: css(mx(mx(c, DUNKEL, 0.3), WEISS, 0.18))
    };
  }

  /* Eine „Kugel“ (Körperglied): Licht von links oben, Schatten rechts unten, ganz am Rand unten ein Reflexlicht.
     Trick ohne Ausschneiden: Der Verlauf liegt schief – oben links endet er schon bei der Grundfarbe,
     unten rechts läuft er bis in den Schatten und das Reflexlicht. */
  function ball(ctx, x, y, rx, ry, rot, P, lw, outA, gloss) {
    var g, gx, gy, gr;
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(rx, ry);
    g = ctx.createRadialGradient(-0.36, -0.42, 0.04, -0.13, -0.15, 1.2);
    g.addColorStop(0, P.hi); g.addColorStop(0.17, P.li); g.addColorStop(0.42, P.m);
    g.addColorStop(0.68, P.sd); g.addColorStop(0.85, P.dk); g.addColorStop(1, P.rf);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill();
    ctx.restore();
    /* dezente Kontur in der dunklen Spur der eigenen Farbe */
    ctx.strokeStyle = css(P.out, outA); ctx.lineWidth = lw;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU); ctx.stroke();
    if (!gloss) return;
    gx = x - rx * 0.34; gy = y - ry * 0.42;
    if (gloss === 1) {             /* klein: nur ein heller Punkt */
      ctx.fillStyle = 'rgba(255,255,255,.7)'; dot(ctx, gx, gy, Math.max(0.6, rx * 0.2));
      return;
    }
    gr = Math.max(rx, ry) * 0.42;  /* weicher Schein ... */
    g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; dot(ctx, gx, gy, gr);
    ctx.fillStyle = 'rgba(255,255,255,.92)';   /* ... und darin der kleine harte Glanzpunkt */
    ctx.beginPath(); ctx.ellipse(gx, gy - ry * 0.04, Math.max(0.6, rx * 0.2), Math.max(0.5, ry * 0.11), -0.55, 0, TAU); ctx.fill();
  }

  /* Dunkle Fuge zwischen zwei Gliedern (das eine liegt auf dem anderen) */
  function fuge(ctx, x, y, r) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(30,14,4,.42)'); g.addColorStop(1, 'rgba(30,14,4,0)');
    ctx.fillStyle = g; dot(ctx, x, y, r);
  }

  /* ---------- Ameise ----------
     S = Kantenlänge der Fläche in Bildpunkten, col = Farb-Objekt, f = Laufbild 0..N-1, N = 8 oder 12 (Standard 8).
     Lage wie bisher: Mitte = Körpermitte, Kopf zeigt nach +x; hinten bis 0,73 u, Fühlerspitze vorne bei 0,68 u (u = S/2).
     Dreifuß-Gang: vorne-links, Mitte-rechts, hinten-links laufen zusammen, die anderen drei genau versetzt.
     Ein Fuß steht die halbe Zeit am Boden (wandert gleichmäßig nach hinten) und schwingt dann zügig nach vorn. */
  var HIPX = [0.09, -0.02, -0.12];          /* Ansatz der Beine an der Brust */
  var FUSSX = [0.41, -0.04, -0.50], FUSSY = [0.52, 0.66, 0.57];   /* Ruhelage der Füße */
  var HUB = [0.13, 0.13, 0.14];             /* halbe Schrittweite */
  var KNIEX = [0.02, 0.07, 0.03];           /* Knie etwas nach vorn versetzt -> sichtbarer Knick */
  var ZEHX = [0.07, 0.035, -0.05], ZEHY = [0.035, 0.065, 0.055];  /* Fußglied */

  function ant(ctx, S, col, f, N) {
    var u = S / 2, P = shades(col), n = (N > 0 ? N : 8), p = (((f % n) + n) % n) / n,
      mid = S >= 24, big = S >= 36, sway = Math.sin(p * TAU),
      lw = Math.max(1, u * 0.045), outA = big ? 0.62 : (mid ? 0.76 : 0.92), augen = S >= 30,
      pl = mid ? 1 : 1.14,   /* ganz klein: Körper etwas rundlicher, damit er gegen die Beine nicht untergeht */
      femW = Math.max(1, u * 0.085), tibW = Math.max(1, u * 0.062),
      i, side, t, q, e, dx, lift, hx, hy, fx, fy, kx, ky, ga, gx, gy, hyy, wob, xo, b, er, pr;

    ctx.save();
    ctx.translate(u, u); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (!mid) P.leg = css(P.out);   /* ganz klein: Beine und Fühler kräftig dunkel, sonst verschwimmen sie */

    /* --- Beine (liegen unter dem Körper) --- */
    for (i = 0; i < 3; i++) for (side = -1; side <= 1; side += 2) {
      t = p + (((i + (side > 0 ? 1 : 0)) % 2) ? 0.5 : 0); t -= Math.floor(t);
      if (t < 0.5) { dx = HUB[i] * (1 - 4 * t); lift = 0; }
      else { q = (t - 0.5) * 2; e = q * q * (3 - 2 * q); dx = HUB[i] * (2 * e - 1); lift = Math.sin(q * Math.PI); }
      hx = HIPX[i] * u; hy = side * 0.07 * u;
      fx = (FUSSX[i] + dx) * u; fy = side * (FUSSY[i] - 0.06 * lift) * u;   /* angehobener Fuß rückt etwas zum Körper */
      kx = hx + (fx - hx) * 0.38 + KNIEX[i] * u; ky = hy + (fy - hy) * (0.62 + 0.05 * lift);
      ctx.strokeStyle = P.leg; ctx.fillStyle = P.leg;
      ctx.lineWidth = femW; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.stroke();       /* Schenkel */
      ctx.lineWidth = tibW; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(fx, fy);                      /* Schiene */
      if (mid) ctx.lineTo(fx + ZEHX[i] * u, fy + side * ZEHY[i] * u);                                     /* Fuß */
      ctx.stroke();
      if (mid) dot(ctx, kx, ky, femW * 0.62);                                                             /* Knie-Gelenk */
      if (big) {   /* Lichtkante: Bein wirkt wie ein rundes Röhrchen, das Knie steht am höchsten */
        ctx.strokeStyle = P.legHi; ctx.lineWidth = femW * 0.36;
        ctx.beginPath(); ctx.moveTo(hx + (kx - hx) * 0.45 - u * 0.012, hy + (ky - hy) * 0.45 - u * 0.016);
        ctx.lineTo(kx - u * 0.012, ky - u * 0.016); ctx.stroke();
        ctx.fillStyle = P.legHi; dot(ctx, kx - u * 0.014, ky - u * 0.018, femW * 0.3);
      }
    }

    /* --- Kopf-Anhang: Fühler (wippen mit) und Zangen; liegen unter dem Kopf --- */
    hyy = -sway * 0.012 * u;
    ctx.save(); ctx.translate(0.28 * u, hyy); ctx.rotate(-sway * 0.03);
    ctx.strokeStyle = P.leg; ctx.fillStyle = P.leg; ctx.lineWidth = Math.max(1, u * 0.052);
    for (side = -1; side <= 1; side += 2) {
      wob = Math.sin(p * TAU * 2 + (side > 0 ? 1.3 : 0)) * 0.035;
      ctx.beginPath(); ctx.moveTo(0.11 * u, side * 0.08 * u);
      ctx.lineTo((0.19 + wob * 0.3) * u, side * 0.25 * u);                      /* Schaft bis zum Knick */
      ctx.quadraticCurveTo(0.28 * u, side * (0.3 + wob * 0.5) * u, 0.365 * u, side * (0.27 + wob) * u);   /* Geißel nach vorn */
      ctx.stroke();
      dot(ctx, 0.365 * u, side * (0.27 + wob) * u, Math.max(0.7, u * 0.038));
      if (big) {
        ctx.beginPath(); ctx.moveTo(0.12 * u, side * 0.105 * u);
        ctx.quadraticCurveTo(0.25 * u, side * 0.11 * u, 0.245 * u, side * 0.014 * u);
        ctx.lineTo(0.2 * u, side * 0.04 * u);
        ctx.quadraticCurveTo(0.19 * u, side * 0.06 * u, 0.12 * u, side * 0.04 * u);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();

    /* --- Hinterleib: schwingt beim Laufen ganz leicht um die Taille --- */
    ga = sway * 0.07; gx = (-0.15 - 0.29 * Math.cos(ga)) * u; gy = -0.29 * Math.sin(ga) * u;
    ball(ctx, gx, gy, 0.29 * u, 0.235 * u * pl, ga, P, lw, outA, mid ? 2 : 1);
    if (big) {   /* zwei feine Ringe, wie eingeprägt (dunkle Rille + helle Kante) */
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(ga);
      for (i = 0; i < 2; i++) {
        xo = (0.04 - i * 0.14) * u; b = 0.235 * u * Math.sqrt(1 - (xo * xo) / (0.29 * u * 0.29 * u)) * 0.9;
        ctx.strokeStyle = css(P.out, 0.3); ctx.lineWidth = Math.max(1, u * 0.032);
        ctx.beginPath(); ctx.ellipse(xo + 0.05 * u, 0, 0.07 * u, b, 0, Math.PI - 1.2, Math.PI + 1.2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = Math.max(0.75, u * 0.02);
        ctx.beginPath(); ctx.ellipse(xo + 0.022 * u, 0, 0.07 * u, b, 0, Math.PI - 1.05, Math.PI + 0.2); ctx.stroke();
      }
      ctx.restore();
    }

    /* --- Brust --- */
    if (mid) fuge(ctx, -0.165 * u, 0, 0.085 * u);
    ball(ctx, -0.02 * u, 0, 0.16 * u, 0.125 * u * pl, 0, P, lw, outA, big ? 2 : 0);

    /* --- Kopf mit Augen --- */
    if (mid) fuge(ctx, 0.125 * u, hyy, 0.08 * u);
    ctx.save(); ctx.translate(0.28 * u, hyy); ctx.rotate(-sway * 0.03);
    ball(ctx, 0, 0, 0.175 * u, 0.185 * u * pl, 0, P, lw, outA, mid ? 2 : 1);
    er = Math.max(0.9, u * 0.064); pr = Math.max(0.5, u * 0.036);
    for (side = -1; augen && side <= 1; side += 2) {   /* Augen erst, wenn Platz dafür ist – sonst nur grauer Matsch */
      ctx.fillStyle = '#fff'; dot(ctx, 0.06 * u, side * 0.095 * u, er);
      if (mid) { ctx.strokeStyle = css(P.out, 0.55); ctx.lineWidth = Math.max(0.5, u * 0.02); ctx.stroke(); }
      ctx.fillStyle = '#1a0f08'; dot(ctx, 0.06 * u + (er - pr) * 0.7, side * 0.095 * u, pr);
      if (big) { ctx.fillStyle = '#fff'; dot(ctx, 0.06 * u + (er - pr) * 0.7 - pr * 0.35, side * 0.095 * u - pr * 0.35, pr * 0.34); }
    }
    ctx.restore();

    ctx.restore();
  }

  /* ---------- Bodenschatten: folgt der Körperform (drei weiche Flecken) plus blasser Hof für die Beine ---------- */
  function antShadow(ctx, S) {
    var u = S / 2, B = [[-0.44, 0.34], [-0.02, 0.21], [0.28, 0.24]], i, g, x, r;
    ctx.save(); ctx.translate(u, u);
    ctx.save(); ctx.scale(1, 0.74);
    g = ctx.createRadialGradient(-0.08 * u, 0, 0.12 * u, -0.08 * u, 0, 0.86 * u);
    g.addColorStop(0, 'rgba(70,35,10,.17)'); g.addColorStop(0.55, 'rgba(70,35,10,.1)'); g.addColorStop(1, 'rgba(70,35,10,0)');
    ctx.fillStyle = g; dot(ctx, -0.08 * u, 0, 0.86 * u);
    ctx.restore();
    for (i = 0; i < 3; i++) {
      x = B[i][0] * u; r = B[i][1] * u;
      g = ctx.createRadialGradient(x, 0, r * 0.15, x, 0, r);
      g.addColorStop(0, 'rgba(60,28,8,.3)'); g.addColorStop(0.6, 'rgba(60,28,8,.2)'); g.addColorStop(1, 'rgba(60,28,8,0)');
      ctx.fillStyle = g; dot(ctx, x, 0, r);
    }
    ctx.restore();
  }

  /* ---------- Getragenes Klötzchen: kleiner Würfel mit Seitenkante und eigenem Schatten (wirkt angehoben) ----------
     Die Deckfläche liegt oben links (64 % der Fläche), rechts/unten sieht man die Seitenwand, darunter der Schatten. */
  function crumb(ctx, s, col) {
    var c = rgbOf(col), lt = lumOf(c) > 0.8, x0 = s * 0.08, y0 = s * 0.04, w = s * 0.64, dx = s * 0.09, dy = s * 0.13,
      r = w * 0.16, lw = Math.max(0.75, s * 0.035), n = Math.max(1, Math.ceil(Math.max(dx, dy))), k, g;
    ctx.save();
    ctx.fillStyle = 'rgba(60,30,10,.14)'; rr(ctx, x0 + dx + s * 0.03, y0 + dy + s * 0.05, w + s * 0.06, w + s * 0.06, r * 1.5); ctx.fill();
    ctx.fillStyle = 'rgba(60,30,10,.22)'; rr(ctx, x0 + dx + s * 0.05, y0 + dy + s * 0.07, w, w, r); ctx.fill();
    /* Seitenwand: die Deckfläche ein paar Mal schräg nach unten versetzt (oben etwas heller als unten) */
    g = ctx.createLinearGradient(0, y0, 0, y0 + w + dy);
    g.addColorStop(0, css(mx(c, DUNKEL, lt ? 0.3 : 0.36))); g.addColorStop(1, css(mx(c, DUNKEL, lt ? 0.48 : 0.6)));
    ctx.fillStyle = g;
    for (k = n; k >= 1; k--) { rr(ctx, x0 + dx * k / n, y0 + dy * k / n, w, w, r); ctx.fill(); }
    /* Deckfläche */
    g = ctx.createLinearGradient(x0, y0, x0 + w, y0 + w);
    g.addColorStop(0, css(mx(c, WEISS, 0.3))); g.addColorStop(0.5, css(c)); g.addColorStop(1, css(mx(c, DUNKEL, 0.14)));
    ctx.fillStyle = g; rr(ctx, x0, y0, w, w, r); ctx.fill();
    ctx.strokeStyle = css(mx(c, DUNKEL, 0.75), lt ? 0.7 : 0.5); ctx.lineWidth = lw; ctx.stroke();
    if (s >= 12) {   /* schmale Lichtkante oben und links */
      ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = lw; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0 + r, y0 + lw * 1.2); ctx.lineTo(x0 + w - r, y0 + lw * 1.2);
      ctx.moveTo(x0 + lw * 1.2, y0 + r); ctx.lineTo(x0 + lw * 1.2, y0 + w - r); ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------- Bild-Klötzchen, plastisch – aber ruhig ----------
     Gleiche Fuge wie TH.block (rechts/unten, ganze Bildpunkte, dunklere Spur der eigenen Farbe; helle Farben mit Rand rundum).
     Dazu NUR eine sanfte Wölbung: Fläche läuft von oben links (Hauch heller) nach unten rechts (Hauch dunkler),
     und eine schmale Fase am Rand. Kein Glanzfleck, kein Schlagschatten. Alle Kanten liegen auf ganzen Bildpunkten. */
  function blockPlastisch(ctx, s, col) {
    var c = rgbOf(col), lt = lumOf(c) > 0.8,
      g = s >= 10 ? Math.max(1, Math.round(s * 0.06)) : (s >= 6 ? 1 : 0),
      o = lt ? Math.max(1, Math.round(s * 0.05)) : 0, w = s - g - o, r = w >= 14 ? w * 0.14 : 0,
      b = w >= 9 ? Math.max(1, Math.round(w * 0.07)) : 0, x1 = o + w, gr, k, d;
    ctx.fillStyle = css(mx(c, SCHWARZ, lt ? 0.24 : 0.16)); ctx.fillRect(0, 0, s, s);
    gr = ctx.createLinearGradient(o, o, x1, x1);
    if (lt) { gr.addColorStop(0, css(c)); gr.addColorStop(0.45, css(c)); gr.addColorStop(1, css(mx(c, SCHWARZ, 0.07))); }
    else { gr.addColorStop(0, css(mx(c, WEISS, 0.08))); gr.addColorStop(0.5, css(c)); gr.addColorStop(1, css(mx(c, SCHWARZ, 0.07))); }
    ctx.fillStyle = gr;
    if (r >= 2) { rr(ctx, o, o, w, w, r); ctx.fill(); } else ctx.fillRect(o, o, w, w);
    if (!b) return;
    ctx.save();
    if (r >= 2) { rr(ctx, o, o, w, w, r); ctx.clip(); }
    for (k = 1; k <= (w >= 24 ? 2 : 1); k++) {   /* ab mittlerer Größe zweistufig -> wirkt gewölbt statt kantig */
      d = b * k;
      ctx.fillStyle = k === 1 ? 'rgba(255,255,255,.13)' : 'rgba(255,255,255,.07)';
      ctx.beginPath(); ctx.moveTo(o, o); ctx.lineTo(x1, o); ctx.lineTo(x1 - d, o + d); ctx.lineTo(o + d, o + d);
      ctx.lineTo(o + d, x1 - d); ctx.lineTo(o, x1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = k === 1 ? 'rgba(0,0,0,.085)' : 'rgba(0,0,0,.045)';
      ctx.beginPath(); ctx.moveTo(x1, x1); ctx.lineTo(o, x1); ctx.lineTo(o + d, x1 - d); ctx.lineTo(x1 - d, x1 - d);
      ctx.lineTo(x1 - d, o + d); ctx.lineTo(x1, o); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- CSS-Vorschlag: Kacheln unten und Kugeln auf den Plätzen ----------
     Nutzt nur die vorhandenen Variablen --c --cd --cl --cx --ct --cs. Einfach HINTER das bestehende CSS hängen.
     Kachel: dickere Seitenkante in zwei Stufen (--cd, dann --cx), weiches Licht von oben links, Spiegelung oben (::before),
     Aufhellung an der Unterkante. Zahl bleibt dick, groß und liegt über allem (span hat z-index 2). */
  var KACHEL_INNEN = 'inset 0 2px 1px rgba(255,255,255,.78),inset 3px 0 3px rgba(255,255,255,.24),inset -3px 0 3px rgba(0,0,0,.1),inset 0 -6px 6px rgba(0,0,0,.2)';
  var CSS =
    '.ag-picknick .ag-tile{border-radius:14px;font-weight:900;' +
    'background:radial-gradient(120% 85% at 28% 12%,rgba(255,255,255,.4) 0,rgba(255,255,255,0) 62%),' +
    'radial-gradient(75% 30% at 50% 100%,rgba(255,255,255,.22) 0,rgba(255,255,255,0) 100%),' +
    'linear-gradient(172deg,var(--cl) 0,var(--c) 46%,var(--cd) 100%);' +
    'color:var(--ct);text-shadow:0 2px 0 var(--cs),0 0 4px var(--cs);' +
    'box-shadow:' + KACHEL_INNEN + ',0 3px 0 var(--cd),0 7px 0 var(--cx),0 12px 8px rgba(60,30,10,.38)}' +
    '.ag-picknick .ag-tile::before{left:7%;right:7%;top:5%;height:42%;border-radius:10px 10px 70% 70%/10px 10px 100% 100%;' +
    'background:linear-gradient(rgba(255,255,255,.6),rgba(255,255,255,.2) 55%,rgba(255,255,255,.02))}' +
    '.ag-picknick .ag-front{box-shadow:' + KACHEL_INNEN + ',0 0 0 2.5px #fffaf0,0 3px 0 2.5px var(--cd),0 7px 0 2.5px var(--cx),0 13px 9px rgba(60,30,10,.42)}' +
    '.ag-picknick .ag-chip{border-radius:50%;inset:6px;font-weight:900;' +
    'background:radial-gradient(58% 32% at 56% 97%,rgba(255,255,255,.34) 0,rgba(255,255,255,0) 100%),' +
    'radial-gradient(circle at 32% 24%,#fff 0,var(--cl) 13%,var(--c) 50%,var(--cd) 84%,var(--cx) 100%);' +
    'color:var(--ct);text-shadow:0 1.5px 0 var(--cs),0 0 3px var(--cs);' +
    'box-shadow:inset 0 -3px 5px rgba(0,0,0,.2),0 0 0 1.5px var(--cd),0 3px 3px 1px rgba(60,30,10,.4)}';

  window.AgStufe2 = {
    version: 1,
    ant: ant,
    antShadow: antShadow,
    crumb: crumb,
    blockPlastisch: blockPlastisch,
    css: CSS
  };
})();

(function () {
  'use strict';
  var CSS =
    '.ag{position:relative;width:100%;height:100%;overflow:hidden;display:flex;flex-direction:column;box-sizing:border-box;padding:6px 8px calc(6px + env(safe-area-inset-bottom));user-select:none;-webkit-user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent;font-weight:800}' +
    '.ag *{box-sizing:border-box}' +
    '.ag [hidden]{display:none!important}' +
    '.ag button{font:inherit;color:inherit;border:0;background:none;padding:0;margin:0;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
    '.ag button:active{transform:translateY(2px) scale(.96)}' +
    '.ag-top{display:flex;gap:4px;align-items:center;flex:0 0 48px;height:48px}' +
    '.ag-sp{flex:1 1 0}' +
    '.ag-pill{height:42px;min-width:48px;padding:0 7px;display:inline-flex;align-items:center;justify-content:center;gap:4px;font-size:13.5px;white-space:nowrap;flex:0 0 auto}' +
    '.ag-pill svg{width:16px;height:12px}.ag-fav{flex:0 1 auto;overflow:hidden}' +
    '.ag-lvl{font-size:16.5px;padding:0 9px}' +
    '.ag-lvl small{font-size:15px;opacity:.85}' +
    '.ag-boardwrap{flex:0 0 auto;display:flex;justify-content:center;margin-top:6px;position:relative}' +
    '.ag-frame{position:relative;line-height:0}' +
    '.ag-board{display:block;touch-action:none;border-radius:8px}' +
    '.ag-hard{position:absolute;left:-4px;top:-9px;z-index:6;padding:5px 12px;font-size:14px;line-height:1.1;border-radius:12px;transform:rotate(-3deg);display:none;white-space:nowrap}' +
    '.ag-ishard .ag-hard{display:block;animation:agHard .6s cubic-bezier(.2,1.5,.4,1)}' +
    /* Nachtschicht 08.12.: Auftakt beim Levelstart – Schild „Level N / Bildname“ springt ein und schwebt wieder weg (liegt über der Ameisen-Ebene, z-index 9) */
    '.ag-lvban{position:absolute;left:50%;top:50%;z-index:9;pointer-events:none;transform:translate(-50%,-50%);text-align:center;line-height:1.1;padding:9px 22px 10px;border-radius:16px;' +
      'background:linear-gradient(#fffaf0,#f1dfbd);border:2px solid #7a4a2a;box-shadow:inset 0 2px 0 #fff,0 4px 0 #7a4a2a,0 10px 18px rgba(60,30,8,.35);color:#5a3420;white-space:nowrap;opacity:0}' +
    '.ag-lvban b{display:block;font-size:25px;font-weight:900;letter-spacing:.4px;text-shadow:0 1px 0 #fff}' +
    '.ag-lvban span{display:block;font-size:14px;font-weight:700;opacity:.85;margin-top:3px;max-width:62vw;overflow:hidden;text-overflow:ellipsis}' +
    '.ag-lvban.ag-los{animation:agBan 1.75s cubic-bezier(.2,1.2,.4,1) forwards}' +
    /* neues Bild blendet weich ein (nur Deckkraft – keine Verschiebung, damit measure() stimmt) */
    '.ag-board.ag-neu{animation:agNeu .45s ease-out}@keyframes agNeu{from{opacity:0}to{opacity:1}}' +
    '@media (prefers-reduced-motion:reduce){.ag-board.ag-neu{animation:none}}' +
    /* Hochkant-Hinweis: nur auf flachen Querformat-Bildschirmen (Handy quer), Tablets bleiben unberührt */
    '.ag-dreh{display:none;position:absolute;inset:0;z-index:40;align-items:center;justify-content:center;text-align:center;padding:16px;background:rgba(255,250,240,.97);color:#5a3420}' +
    '.ag-dreh b{display:inline-block;font-size:56px;line-height:1;margin-bottom:12px;animation:agDreh 2s ease-in-out infinite}' +
    '.ag-dreh p{margin:0;font-size:18px;font-weight:800;line-height:1.35}' +
    '@keyframes agDreh{0%,25%{transform:rotate(-90deg)}55%,100%{transform:rotate(0)}}' +
    '@media (orientation:landscape) and (max-height:500px) and (pointer:coarse){.ag-dreh{display:flex}}' +
    '@keyframes agBan{0%{opacity:0;transform:translate(-50%,-50%) scale(.55) rotate(-5deg)}14%{opacity:1;transform:translate(-50%,-50%) scale(1.07) rotate(1.5deg)}24%{transform:translate(-50%,-50%) scale(1) rotate(0)}76%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-95%) scale(.9)}}' +
    '.ag-field{flex:0 0 auto;height:var(--fh,56px);position:relative}' +
    /* 09.12.: Knopf „🔍 Lupe“ rechts neben dem Ameisenhügel (nur bei kleinen Klötzchen) */
    '.ag-lupe{position:absolute;right:8px;top:50%;transform:translateY(-50%);z-index:7;height:auto;min-height:40px;padding:4px 12px;font-size:15px;line-height:1.1;text-align:center}' +
    /* 09.12. ✂️ Zange als Würfel, Stacheldraht über Platz 5 */
    '.ag-zsvg{position:relative;z-index:2;width:74%;height:74%;filter:drop-shadow(0 1.5px 0 rgba(255,255,255,.7))}' +
    /* 14.12. Werkzeug-Würfel: Bild groß, vorne steht der Name darunter */
    '.ag-wsvg{position:relative;z-index:2;width:80%;height:80%;filter:drop-shadow(0 2px 1px rgba(0,0,0,.28))}' +
    '.ag-wzn{display:none;position:absolute;left:50%;bottom:-6px;transform:translateX(-50%);z-index:4;font-style:normal;font-size:10px;font-weight:900;line-height:1;padding:2px 6px 3px;border-radius:8px;white-space:nowrap;color:#fff;background:rgba(24,14,48,.84);box-shadow:0 0 0 1px rgba(255,236,170,.85);pointer-events:none}' +
    '.ag-front .ag-wzn{display:block}' +
    '.ag-tipbsp .ag-wzn{display:none}' +
    '.ag-draht{position:absolute;inset:0;border-radius:50%;background:rgba(70,74,80,.22);display:flex;align-items:center;justify-content:center;pointer-events:none}' +
    '.ag-draht svg{position:absolute;inset:-2px;width:calc(100% + 4px);height:calc(100% + 4px)}' +
    '.ag-draht b{position:relative;font-size:15px;line-height:1;filter:drop-shadow(0 1px 1px rgba(0,0,0,.35))}' +
    '.ag-tipbsp .ag-tipslot{width:50px;height:50px;flex:none;margin:0 auto}' +
    /* 09.12. 📷 Foto-Puzzle */
    /* so breit wie möglich (großes Foto, gut für Tablets), aber nie höher als der Bildschirm – auch quer gehalten */
    '.ag-card.ag-fz{max-width:max(300px,min(560px,calc((100vh - 490px) * 4 / 3 + 34px)));max-width:max(300px,min(560px,calc((100dvh - 490px) * 4 / 3 + 34px)))}' +
    '.ag-fzbox{position:relative;margin:6px 0 4px;border:3px solid #7a4a2a;border-radius:12px;overflow:hidden;background:#2b1d12;line-height:0}' +
    '.ag-fzc,.ag-fvor{display:block;width:100%;height:auto;aspect-ratio:4/3;touch-action:none}' +
    '.ag-fzc{cursor:grab}.ag-fvor{image-rendering:pixelated}' +
    '.ag-fchips .ag-lv{display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.05;min-width:70px;height:54px;font-size:17px}' +
    '.ag-fchips .ag-lv small{font-size:12px;font-weight:700;opacity:.8}' +
    '.ag-flist{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;text-align:left}' +
    '.ag-fit{position:relative}' +
    '.ag-ov .ag-fit .ag-fbtn{display:flex;flex-direction:column;gap:4px;width:100%;padding:6px;border:2.5px solid #7a4a2a;border-radius:12px;background:#fff8e8;color:#5a3420;font:inherit;font-weight:800;font-size:14px;cursor:pointer;box-shadow:0 3px 0 #7a4a2a}' +
    '.ag-fbtn:active{transform:translateY(2px);box-shadow:0 1px 0 #7a4a2a}' +
    '.ag-fbtn canvas{width:100%;height:auto;aspect-ratio:4/3;border-radius:6px;image-rendering:pixelated}' +
    '.ag-fbtn small{display:block;font-size:12px;opacity:.75}' +
    '.ag-ov .ag-fit .ag-fdel{position:absolute;right:4px;top:4px;z-index:2;width:40px;height:40px;padding:0;display:flex;align-items:center;justify-content:center;border-radius:50%;border:2px solid #7a4a2a;background:#fffdf6;font-size:19px;line-height:1;cursor:pointer;box-shadow:0 2px 0 #7a4a2a,0 3px 6px rgba(60,30,10,.3)}' +
    '.ag-fhol{margin:10px 0 0;padding:6px 8px;border-radius:12px;background:#fff1bf;font-weight:700;display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap}' +
    '.ag-fhol .ag-btn{height:40px;padding:0 12px}' +
    '.ag-fin{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;left:-9999px}' +
    '.ag-lupe[hidden]{display:none}' +
    '.ag-hole{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}' +
    '.ag-slots{flex:0 0 auto;display:flex;justify-content:center;align-items:center;gap:6px;height:58px}' +
    '.ag-slot{flex:0 1 54px;min-width:0;aspect-ratio:1;position:relative}' +
    '.ag-chip{position:absolute;inset:4px;display:flex;align-items:center;justify-content:center;font-size:22px;line-height:1}' +
    '.ag-many .ag-chip{font-size:18px}' +
    '.ag-many{gap:4px}' +
    '.ag-chip.ag-in{animation:agIn .24s .13s backwards}' +
    '.ag-queues{flex:1 1 0;min-height:0;display:flex;justify-content:center;gap:8px;padding-top:9px;overflow:hidden;-webkit-mask-image:linear-gradient(#000 calc(100% - 26px),transparent);mask-image:linear-gradient(#000 calc(100% - 26px),transparent)}' +   /* Nachtschicht: weicher Ausklang statt harter Kante – auf kleinen Handys wirkte die angeschnittene Reihe wie abgehackt */
    '.ag-col{flex:0 1 58px;min-width:0;display:flex;flex-direction:column;gap:8px}' +
    '.ag-tile{position:relative;flex:0 0 var(--th,46px);height:var(--th,46px);width:100%;display:flex;align-items:center;justify-content:center;font-size:calc(var(--th,46px)*.53);line-height:1;cursor:pointer;scale:calc(1 - var(--i,0)*.02);z-index:calc(10 - var(--i,0));transition:transform .06s}' +
    '.ag-tile span{position:relative;z-index:2}' +
    '.ag-tile::before{content:"";position:absolute;left:9%;right:9%;top:6%;height:38%;border-radius:9px 9px 60% 60%/9px 9px 100% 100%;background:linear-gradient(rgba(255,255,255,.72),rgba(255,255,255,.04));z-index:1;pointer-events:none}' +
    '.ag-tile.ag-front:active{transform:translateY(4px) scale(.94)}' +
    '.ag-tile:not(.ag-front)::after{content:"";position:absolute;inset:0;border-radius:inherit;background:var(--veil);opacity:calc(.08 + var(--i,1)*.06);z-index:3;pointer-events:none}' +
    '.ag-up .ag-tile{animation:agUp .17s ease-out}' +
    /* Nachtschicht 08.12.: Level 1 vor dem ersten Tipp – die vorderen Würfel leuchten sanft: „mich antippen!“ */
    '.ag-zeig .ag-tile.ag-front{animation:agZeig 1.3s ease-in-out infinite}' +
    '@keyframes agZeig{0%,100%{filter:none}50%{filter:brightness(1.1) drop-shadow(0 0 7px rgba(255,214,110,.95))}}' +
    /* rutscht ein Würfel gerade nach vorne, darf er trotzdem erst hochrutschen und dann leuchten */
    '.ag-zeig .ag-up .ag-tile.ag-front{animation:agUp .17s ease-out,agZeig 1.3s ease-in-out .17s infinite}' +
    '@media (prefers-reduced-motion:reduce){.ag-zeig .ag-tile.ag-front{animation:none}.ag-zeig .ag-up .ag-tile.ag-front{animation:agUp .17s ease-out}}' +
    '.ag-rev{animation:agRev .3s ease-out}' +
    '.ag-wig{animation:agWig .28s}' +
    '.ag-gone{animation:agGone .38s forwards}' +
    '.ag-ghost{position:absolute;z-index:8;margin:0;pointer-events:none;transform-origin:0 0;transition:transform .17s cubic-bezier(.3,.7,.4,1)}' +
    /* 08.12.: Würfel im Schacht – zwei graue Schiebetüren; zu = Farbe und Zahl unsichtbar, offen = Türen an der Seite, Würfel auf grauem Sockel */
    '.ag-lidel{position:absolute;z-index:4;inset:-3px;border-radius:inherit;overflow:hidden;pointer-events:none}' +
    '.ag-lidel::before,.ag-lidel::after{content:"";position:absolute;top:0;bottom:0;width:50%;transition:width .2s ease}' +
    '.ag-lidel::before{left:0}.ag-lidel::after{right:0}' +
    '.ag-lido .ag-lidel::before,.ag-lido .ag-lidel::after{width:8%}' +
    '.ag-lidc span{opacity:0}.ag-lidc{cursor:not-allowed}' +
    '.ag-lidzu .ag-lidel::before,.ag-lidzu .ag-lidel::after{animation:agLidZu .26s cubic-bezier(.3,.8,.4,1)}' +
    '.ag-lidauf .ag-lidel::before,.ag-lidauf .ag-lidel::after{animation:agLidAuf .3s cubic-bezier(.3,.8,.4,1)}' +
    '.ag-lidzu span{animation:agLidSpan .26s}' +
    '@keyframes agLidZu{from{width:8%}to{width:50%}}' +
    '@keyframes agLidAuf{from{width:50%}to{width:8%}}' +
    '@keyframes agLidSpan{from{opacity:1}to{opacity:0}}' +
    /* 08.12.: Pärchen deutlich: Rahmen in der Farbe des Paars, großes Ketten-Abzeichen, kräftige Kette dazwischen */
    '.ag-lk{z-index:calc(12 - var(--i,0))}' +
    '.ag-chain{position:absolute;z-index:5;left:-8px;top:-8px;width:25px;height:25px;border-radius:50%;pointer-events:none;display:flex;align-items:center;justify-content:center;font-size:15px;font-style:normal;line-height:1;text-shadow:none}' +
    '.ag-bar{position:absolute;top:50%;width:24px;height:18px;margin-top:-9px;z-index:3;pointer-events:none}' +
    '.ag-barR{right:-15px}' +
    '.ag-barL{left:-15px}' +
    '.ag-jokers{flex:0 0 auto;display:flex;justify-content:space-between;gap:2px}' +
    '.ag-jok{flex:1 1 0;display:flex!important;flex-direction:column;align-items:center;gap:3px;min-height:64px;min-width:48px}' +
    '.ag-jic{position:relative;width:50px;height:50px;display:flex;align-items:center;justify-content:center}' +
    '.ag-jic svg{width:30px;height:30px;display:block}' +
    '.ag-jl{font-size:12.5px;line-height:1.1;white-space:nowrap}' +
    '.ag-inf{position:absolute;right:-6px;top:-6px;min-width:22px;height:18px;border-radius:9px;font-size:15px;line-height:17px;text-align:center;font-style:normal;font-weight:800}' +
    '.ag-fx{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:7}' +
    '.ag-pick{position:absolute;left:8px;right:8px;z-index:9;padding:10px 10px 10px;border-radius:18px;text-align:center;font-size:15px;line-height:1.25;animation:agCard .22s ease-out}' +
    '.ag-dots{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:8px 0 8px}' +
    '.ag-dot{width:48px;height:48px;border-radius:50%;background:radial-gradient(circle at 35% 28%,var(--cl),var(--c) 55%,var(--cd))!important;box-shadow:0 0 0 2px rgba(255,255,255,.85),0 2px 5px rgba(0,0,0,.35)}' +
    '.ag-toast{position:absolute;left:14px;right:14px;top:60px;z-index:15;padding:10px 14px;border-radius:14px;font-size:15px;line-height:1.3;text-align:center;pointer-events:none;opacity:0;transform:translateY(-8px);transition:opacity .2s,transform .2s}' +
    '.ag-toast.ag-on{opacity:1;transform:none}' +
    '.ag-ov{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;padding:16px;background:var(--dim)}' +
    '.ag-ov.ag-ovwin{align-items:flex-end;padding-bottom:calc(14px + env(safe-area-inset-bottom,0px));background:linear-gradient(180deg,rgba(70,40,20,0) 0%,rgba(70,40,20,.06) 36%,var(--dim) 60%)}' +
    /* kleine Handys: Gewinn-Karte kompakter, damit vom fertigen Bild mehr zu sehen bleibt */
    '@media (max-height:760px){.ag-picknick .ag-ov.ag-ovwin .ag-card{padding-top:9px;padding-bottom:11px}.ag-picknick .ag-ov.ag-ovwin .ag-card h2{margin-bottom:5px}' +
      '.ag-ov.ag-ovwin .ag-stars{font-size:34px;margin:0 0 4px}.ag-ov.ag-ovwin .ag-card p{margin:4px 0 6px}.ag-ov.ag-ovwin .ag-medal{margin-bottom:8px;padding:4px 10px}.ag-ov.ag-ovwin .ag-row{margin-top:4px;margin-bottom:8px}}' +
    /* ganz kleine Handys: Karte noch etwas flacher, damit vom fertigen Bild mehr zu sehen bleibt */
    '@media (max-height:680px){.ag-ov.ag-ovwin .ag-card h2{font-size:22px}.ag-ov.ag-ovwin .ag-stars{font-size:27px;margin:0 0 2px}.ag-ov.ag-ovwin .ag-card p{font-size:13.5px;margin:2px 0 4px}' +
      '.ag-ov.ag-ovwin .ag-medal{font-size:13px;margin-bottom:6px;padding:3px 9px}.ag-ov.ag-ovwin .ag-row{margin-bottom:6px}}' +
    '.ag-ov.ag-soft{background:none;pointer-events:none;align-items:flex-end;padding-bottom:calc(98px + env(safe-area-inset-bottom))}' +
    '.ag-card{pointer-events:auto;width:100%;max-width:350px;padding:16px 14px;border-radius:22px;text-align:center;animation:agCard .3s cubic-bezier(.2,1.4,.4,1)}' +
    '.ag-card h2{margin:0 0 4px;font-size:27px;line-height:1.15}' +
    '.ag-card p{margin:0 0 12px;font-size:15px;line-height:1.3;font-weight:700}' +
    '.ag-row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:10px}' +
    '.ag-btn{min-height:52px;padding:0 16px;border-radius:16px;font-size:17px;display:inline-flex!important;align-items:center;gap:8px;justify-content:center;flex:1 1 auto}' +
    '.ag-btn.ag-big{min-height:60px;font-size:23px;width:100%}' +
    '.ag-stars{font-size:44px;line-height:1;letter-spacing:6px;margin:4px 0 8px}' +
    '.ag-stars b{display:inline-block;animation:agIn .4s backwards}' +
    '.ag-stars b:nth-child(2){animation-delay:.15s;transform:translateY(-6px)}' +
    '.ag-stars b:nth-child(3){animation-delay:.3s}' +
    '.ag-medal{display:inline-block;padding:6px 12px;border-radius:12px;font-size:15px;margin:0 0 12px;animation:agIn .45s .62s backwards}' +   /* Nachtschicht: Medaille ploppt nach den Sternen auf */
    '@media (prefers-reduced-motion:reduce){.ag-medal,.ag-stars b{animation:none}}' +
    '.ag-step{display:flex;gap:6px;align-items:center;justify-content:center;margin:8px 0 4px}' +
    '.ag-step .ag-btn{flex:0 0 auto;min-width:52px;padding:0 4px}' +
    '.ag-step b{flex:1 1 auto;font-size:30px;line-height:1;white-space:nowrap}' +
    '.ag-chips{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:0 0 10px}' +
    '.ag-chips .ag-lv{min-width:60px;height:48px;padding:0 8px;font-size:17px}' +
    '.ag-noanim{animation:none!important}' +
    '.ag-card{max-height:100%;overflow-y:auto}' +
    '.ag-lv{position:relative;height:54px;border-radius:14px;font-size:21px}' +
    '.ag-lv i{position:absolute;font-style:normal;font-size:12px;line-height:1}' +
    '.ag-lv .ag-m1{left:3px;top:3px}.ag-lv .ag-m2{right:3px;top:3px}.ag-lv .ag-m3{right:3px;bottom:3px}' +
    '.ag-leg{font-size:12.5px!important;margin:0 0 10px!important;opacity:.85}' +
    /* Nachtschicht: Vorschaubild in der Level-Auswahl, im kleinen Holzrahmen, Text daneben */
    '.ag-vorz{display:flex;align-items:center;justify-content:center;gap:12px;margin:6px 0 12px}' +
    '.ag-vor{width:104px;height:78px;flex:0 0 auto;border-radius:6px;border:3px solid #7a4a2a;box-shadow:0 3px 0 #7a4a2a,0 6px 10px rgba(70,40,20,.25);background:#fff}' +
    '.ag-vorz .ag-leg{margin:0!important;text-align:left;line-height:1.4;opacity:.95}' +
    /* kleine Handys: Level-Auswahl etwas kompakter, damit auch „Schließen“ ohne Scrollen zu sehen ist */
    '@media (max-height:720px){.ag-vor{width:80px;height:60px}.ag-vorz{margin:2px 0 8px}.ag-chips .ag-lv{height:40px}.ag-chips{margin-bottom:6px}' +
      '.ag-leg{margin-bottom:6px!important}.ag-card h2{margin-bottom:6px}.ag-step{margin:4px 0 2px}}' +
    /* „So geht's“: Zeilen mit Symbol links, Text rechts; Joker-Namen in fester Spalte */
    '.ag-hilfe h3{margin:14px 0 8px;font-size:18px;line-height:1.2}' +
    '.ag-card .ag-hz{display:flex;gap:10px;align-items:flex-start;text-align:left;margin:0 0 9px;font-weight:600;font-size:15px;line-height:1.32}' +
    '.ag-hz>span:first-child{flex:0 0 28px;font-size:21px;line-height:1.05;text-align:center}' +
    '.ag-card .ag-hj{align-items:baseline;margin-bottom:6px}.ag-hj>b{flex:0 0 104px;white-space:nowrap}' +
    '.ag-picknick .ag-hilfe h3{color:#7a4a2a}.ag-hfuss{position:sticky;bottom:-15px;z-index:2;margin:6px -14px -15px;padding:14px 14px 13px;background:linear-gradient(rgba(251,236,208,0),#fbecd0 26%)}.ag-hfuss .ag-btn{margin:0}' +
    '.ag-shake{animation:agShake .32s}' +
    '.ag-aim{animation:agAim .8s infinite alternate}' +
    '@keyframes agUp{from{transform:translateY(calc(var(--th,46px) + 8px))}to{transform:none}}' +
    '@keyframes agIn{from{transform:scale(.2);opacity:0}60%{transform:scale(1.18);opacity:1}to{transform:none}}' +
    '@keyframes agRev{from{transform:rotateY(90deg)}to{transform:none}}' +
    '@keyframes agWig{0%,100%{transform:none}20%{transform:translateX(-5px) rotate(-2deg)}50%{transform:translateX(5px) rotate(2deg)}80%{transform:translateX(-3px)}}' +
    '@keyframes agGone{to{transform:translateY(-40px) scale(.1);opacity:0}}' +
    '@keyframes agCard{from{transform:translateY(20px) scale(.9);opacity:0}to{transform:none;opacity:1}}' +
    '@keyframes agShake{0%,100%{transform:none}15%{transform:translate(-5px,3px)}35%{transform:translate(5px,-3px)}55%{transform:translate(-3px,-2px)}75%{transform:translate(3px,2px)}}' +
    '@keyframes agHard{from{transform:scale(.2) rotate(-20deg);opacity:0}to{transform:rotate(-3deg);opacity:1}}' +
    '@keyframes agAim{from{filter:brightness(1)}to{filter:brightness(1.12)}}' +
    '.ag-picknick{--ink:#5a3420;--dim:rgba(70,40,20,.5);--veil:rgba(255,246,228,.36);color:var(--ink);' +
    'font-family:ui-rounded,"Nunito","Baloo 2","Varela Round","Segoe UI","Trebuchet MS",system-ui,sans-serif;' +
    'background-color:#f8ecd6;' +
    'background-image:linear-gradient(90deg,rgba(213,83,60,.17) 50%,transparent 50%),linear-gradient(rgba(213,83,60,.17) 50%,transparent 50%);' +
    'background-size:46px 46px}' +
    '.ag-picknick .ag-pill{background:#fffaf0;border:2px solid #7a4a2a;border-radius:16px;box-shadow:0 3px 0 #7a4a2a;margin-bottom:3px}' +
    '.ag-picknick .ag-lvl{background:#e2483d;color:#fff;border-color:#8f2a22;box-shadow:0 3px 0 #8f2a22}' +
    '.ag-picknick .ag-fav span{color:#e2483d;font-size:17px}' +
    '.ag-picknick .ag-fav.ag-on{background:#ffe1e1}' +
    /* 08.12. abends, Grafik-Stufe 1: Bilderrahmen aus Holz (Maserung, Licht oben, Kante unten), Bild liegt vertieft darin */
    /* 14.12. (sein Wunsch „edler, mehr 3D“): Galerie-Rahmen – dunkles Nussholz mit Glanzkante und Maserung, innen eine feine
       Goldleiste, das Bild liegt vertieft darin (Schatten nach innen) */
    '.ag-picknick .ag-frame{padding:8px;border:1px solid #2a1408;border-radius:15px;' +
      'background:linear-gradient(160deg,rgba(255,236,200,.22),rgba(255,236,200,0) 32%,rgba(0,0,0,0) 62%,rgba(0,0,0,.22)),' +
      'repeating-linear-gradient(93deg,rgba(255,214,160,.06) 0 2px,rgba(0,0,0,.07) 2px 3px,rgba(255,214,160,0) 3px 7px),linear-gradient(#7a4422,#552a12 55%,#43200c);' +
      'box-shadow:inset 0 1px 0 rgba(255,222,170,.55),inset 0 -2px 2px rgba(0,0,0,.45),inset 1px 0 0 rgba(255,222,170,.18),0 5px 0 #2a1408,0 12px 20px rgba(30,14,4,.42)}' +
    '.ag-picknick .ag-board{box-shadow:0 0 0 1px #4a300c,0 0 0 3px #e6c66e,0 0 0 4px #9c7424,0 0 0 5px #3a1c08,0 3px 9px 4px rgba(15,6,0,.5)}' +
    '.ag-picknick .ag-hard{background:#f7c93a;color:#5a3420;border:2px solid #7a4a2a;box-shadow:0 3px 0 #7a4a2a}' +
    /* Loch mit Tiefe: aufgeworfener Erdrand, schräge Innenwand (hinten heller), dunkler Grund vorne */
    /* Hügel passend zum Hintergrund: auf Wiese/Waldboden dunkle Erde, im Schnee ein Schneehügel, im Weltall ein grauer Mondkrater,
       sonst (Strand, Wüste, Tisch, Decke …) heller Sand */
    '.ag-picknick[data-bg=hundewiese] .ag-hole,.ag-picknick[data-bg=gaensebluemchen] .ag-hole,.ag-picknick[data-bg=blumenwiese] .ag-hole,' +
      '.ag-picknick[data-bg=bauernhof] .ag-hole,.ag-picknick[data-bg=waldboden] .ag-hole,.ag-picknick[data-bg=blaetter] .ag-hole,' +
      '.ag-picknick[data-bg=herbst] .ag-hole{filter:saturate(1.05) brightness(.72) contrast(1.05)}' +
    '.ag-picknick[data-bg=schnee] .ag-hole{filter:saturate(.12) brightness(1.38) contrast(.9)}' +
    '.ag-picknick[data-bg=weltall] .ag-hole{filter:saturate(.08) brightness(.9) contrast(1.1)}' +
    /* Ameisenhügel: Sandkegel mit feiner Körnung (SVG-Rauschen), Trichter ins Dunkle, ein paar Steinchen */
    '.ag-picknick .ag-hole{width:72px;height:40px;background:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 72 40%27%3E%3Cdefs%3E%3CradialGradient id=%27s%27 cx=%27.52%27 cy=%27.58%27 r=%27.5%27%3E%3Cstop offset=%27.5%27 stop-color=%27%236b4120%27 stop-opacity=%27.28%27/%3E%3Cstop offset=%271%27 stop-color=%27%236b4120%27 stop-opacity=%270%27/%3E%3C/radialGradient%3E%3CradialGradient id=%27h%27 cx=%27.5%27 cy=%27.52%27 r=%27.5%27%3E%3Cstop offset=%27.3%27 stop-color=%27%239a6433%27/%3E%3Cstop offset=%27.44%27 stop-color=%27%23ebc387%27/%3E%3Cstop offset=%27.62%27 stop-color=%27%23d9a465%27/%3E%3Cstop offset=%27.86%27 stop-color=%27%23c78f52%27/%3E%3Cstop offset=%271%27 stop-color=%27%23cf9c60%27/%3E%3C/radialGradient%3E%3ClinearGradient id=%27t%27 x1=%27.15%27 y1=%270%27 x2=%27.85%27 y2=%271%27%3E%3Cstop offset=%270%27 stop-color=%27%23fff4dc%27 stop-opacity=%27.45%27/%3E%3Cstop offset=%27.5%27 stop-color=%27%23fff4dc%27 stop-opacity=%270%27/%3E%3Cstop offset=%27.55%27 stop-color=%27%234a2810%27 stop-opacity=%270%27/%3E%3Cstop offset=%271%27 stop-color=%27%234a2810%27 stop-opacity=%27.38%27/%3E%3C/linearGradient%3E%3CradialGradient id=%27mf%27 cx=%27.5%27 cy=%27.5%27 r=%27.5%27%3E%3Cstop offset=%27.66%27 stop-color=%27%23fff%27/%3E%3Cstop offset=%271%27 stop-color=%27%23000%27/%3E%3C/radialGradient%3E%3Cmask id=%27m%27%3E%3Crect width=%2772%27 height=%2740%27 fill=%27url(%23mf)%27/%3E%3C/mask%3E%3CradialGradient id=%27k%27 cx=%27.5%27 cy=%27.62%27 r=%27.54%27%3E%3Cstop offset=%270%27 stop-color=%27%23050200%27/%3E%3Cstop offset=%27.26%27 stop-color=%27%23140a04%27/%3E%3Cstop offset=%27.46%27 stop-color=%27%233e2410%27/%3E%3Cstop offset=%27.68%27 stop-color=%27%237a4b24%27/%3E%3Cstop offset=%27.86%27 stop-color=%27%23a86f3a%27 stop-opacity=%27.7%27/%3E%3Cstop offset=%271%27 stop-color=%27%23b67c43%27 stop-opacity=%270%27/%3E%3C/radialGradient%3E%3ClinearGradient id=%27w%27 x1=%270%27 y1=%270%27 x2=%270%27 y2=%271%27%3E%3Cstop offset=%270%27 stop-color=%27%23b47c45%27/%3E%3Cstop offset=%271%27 stop-color=%27%235c3519%27 stop-opacity=%270%27/%3E%3C/linearGradient%3E%3Cfilter id=%27g%27 x=%270%27 y=%270%27 width=%27100%25%27 height=%27100%25%27%3E%3CfeTurbulence type=%27fractalNoise%27 baseFrequency=%271.15%27 numOctaves=%272%27 seed=%277%27 result=%27n%27/%3E%3CfeColorMatrix in=%27n%27 type=%27matrix%27 values=%270 0 0 0 .36 0 0 0 0 .21 0 0 0 0 .09 4.2 0 0 0 -2.35%27 result=%27d%27/%3E%3CfeComposite in=%27d%27 in2=%27SourceGraphic%27 operator=%27in%27 result=%27d2%27/%3E%3CfeColorMatrix in=%27n%27 type=%27matrix%27 values=%270 0 0 0 .96 0 0 0 0 .86 0 0 0 0 .68 0 -3.6 0 0 1.42%27 result=%27l%27/%3E%3CfeComposite in=%27l%27 in2=%27SourceGraphic%27 operator=%27in%27 result=%27l2%27/%3E%3CfeMerge%3E%3CfeMergeNode in=%27SourceGraphic%27/%3E%3CfeMergeNode in=%27d2%27/%3E%3CfeMergeNode in=%27l2%27/%3E%3C/feMerge%3E%3C/filter%3E%3Cfilter id=%27b%27%3E%3CfeGaussianBlur stdDeviation=%27.7%27/%3E%3C/filter%3E%3C/defs%3E%3Cellipse cx=%2736.5%27 cy=%2723%27 rx=%2736%27 ry=%2717%27 fill=%27url(%23s)%27/%3E%3Cg mask=%27url(%23m)%27%3E%3Cpath d=%27M69.5 21.5Q69.5 21.5 68.7 22.8Q67.8 24.0 67.4 25.3Q66.9 26.5 66.4 27.8Q65.9 29.1 64.6 30.3Q63.4 31.4 61.3 32.3Q59.3 33.1 57.0 33.8Q54.8 34.4 52.6 35.0Q50.4 35.6 48.1 36.1Q45.8 36.6 43.3 36.6Q40.8 36.7 38.4 36.5Q36.0 36.4 33.6 36.4Q31.3 36.3 28.6 36.6Q26.0 36.9 23.0 37.0Q20.0 37.1 17.4 36.6Q14.8 36.1 13.1 34.9Q11.4 33.8 10.3 32.5Q9.3 31.2 8.3 30.0Q7.3 28.8 6.4 27.6Q5.4 26.4 5.1 25.2Q4.7 24.0 4.9 22.7Q5.1 21.5 5.3 20.3Q5.6 19.1 5.6 17.8Q5.6 16.6 6.1 15.3Q6.6 14.0 8.0 13.0Q9.5 11.9 11.6 11.2Q13.8 10.4 15.8 9.7Q17.7 9.0 19.5 8.0Q21.2 7.0 23.2 6.0Q25.2 5.0 27.8 4.5Q30.4 3.9 33.2 4.1Q36.0 4.3 38.6 4.8Q41.1 5.3 43.5 5.8Q45.9 6.4 48.1 7.0Q50.2 7.6 52.1 8.4Q53.9 9.2 55.4 10.1Q56.9 11.1 58.6 11.9Q60.3 12.7 62.5 13.5Q64.7 14.2 66.7 15.2Q68.8 16.2 69.6 17.5Q70.4 18.8 70.0 20.1Z%27 fill=%27url(%23h)%27 filter=%27url(%23g)%27/%3E%3Cpath d=%27M69.5 21.5Q69.5 21.5 68.7 22.8Q67.8 24.0 67.4 25.3Q66.9 26.5 66.4 27.8Q65.9 29.1 64.6 30.3Q63.4 31.4 61.3 32.3Q59.3 33.1 57.0 33.8Q54.8 34.4 52.6 35.0Q50.4 35.6 48.1 36.1Q45.8 36.6 43.3 36.6Q40.8 36.7 38.4 36.5Q36.0 36.4 33.6 36.4Q31.3 36.3 28.6 36.6Q26.0 36.9 23.0 37.0Q20.0 37.1 17.4 36.6Q14.8 36.1 13.1 34.9Q11.4 33.8 10.3 32.5Q9.3 31.2 8.3 30.0Q7.3 28.8 6.4 27.6Q5.4 26.4 5.1 25.2Q4.7 24.0 4.9 22.7Q5.1 21.5 5.3 20.3Q5.6 19.1 5.6 17.8Q5.6 16.6 6.1 15.3Q6.6 14.0 8.0 13.0Q9.5 11.9 11.6 11.2Q13.8 10.4 15.8 9.7Q17.7 9.0 19.5 8.0Q21.2 7.0 23.2 6.0Q25.2 5.0 27.8 4.5Q30.4 3.9 33.2 4.1Q36.0 4.3 38.6 4.8Q41.1 5.3 43.5 5.8Q45.9 6.4 48.1 7.0Q50.2 7.6 52.1 8.4Q53.9 9.2 55.4 10.1Q56.9 11.1 58.6 11.9Q60.3 12.7 62.5 13.5Q64.7 14.2 66.7 15.2Q68.8 16.2 69.6 17.5Q70.4 18.8 70.0 20.1Z%27 fill=%27url(%23t)%27/%3E%3C/g%3E%3Cg fill=%27%235c3519%27 opacity=%27.42%27%3E%3Ccircle cx=%2748.7%27 cy=%278.8%27 r=%271.0%27/%3E%3Ccircle cx=%2735.1%27 cy=%279.2%27 r=%271.0%27/%3E%3Ccircle cx=%2733.2%27 cy=%2710.5%27 r=%270.5%27/%3E%3Ccircle cx=%2731.1%27 cy=%2711.8%27 r=%271.0%27/%3E%3Ccircle cx=%2724.9%27 cy=%2712.9%27 r=%271.1%27/%3E%3Ccircle cx=%2716.7%27 cy=%2713.1%27 r=%270.6%27/%3E%3Ccircle cx=%2714.8%27 cy=%2713.3%27 r=%270.7%27/%3E%3Ccircle cx=%2716.8%27 cy=%2716.1%27 r=%271.1%27/%3E%3Ccircle cx=%2758.1%27 cy=%2716.8%27 r=%271.0%27/%3E%3Ccircle cx=%2716.3%27 cy=%2717.1%27 r=%270.6%27/%3E%3Ccircle cx=%276.9%27 cy=%2717.9%27 r=%271.0%27/%3E%3Ccircle cx=%277.3%27 cy=%2718.0%27 r=%270.5%27/%3E%3Ccircle cx=%2718.3%27 cy=%2719.3%27 r=%271.0%27/%3E%3Ccircle cx=%275.7%27 cy=%2719.6%27 r=%270.5%27/%3E%3Ccircle cx=%2718.1%27 cy=%2719.6%27 r=%271.1%27/%3E%3Ccircle cx=%279.8%27 cy=%2722.6%27 r=%271.0%27/%3E%3Ccircle cx=%2713.0%27 cy=%2723.2%27 r=%270.5%27/%3E%3Ccircle cx=%2754.7%27 cy=%2723.7%27 r=%271.1%27/%3E%3Ccircle cx=%2718.0%27 cy=%2723.9%27 r=%270.8%27/%3E%3Ccircle cx=%2713.1%27 cy=%2724.9%27 r=%270.6%27/%3E%3Ccircle cx=%2715.2%27 cy=%2726.1%27 r=%270.9%27/%3E%3Ccircle cx=%2716.6%27 cy=%2726.5%27 r=%271.1%27/%3E%3Ccircle cx=%2765.4%27 cy=%2726.6%27 r=%270.5%27/%3E%3Ccircle cx=%2710.5%27 cy=%2727.7%27 r=%270.6%27/%3E%3Ccircle cx=%2758.4%27 cy=%2727.9%27 r=%270.9%27/%3E%3Ccircle cx=%2719.0%27 cy=%2728.8%27 r=%270.5%27/%3E%3Ccircle cx=%2721.6%27 cy=%2729.8%27 r=%270.5%27/%3E%3Ccircle cx=%2713.0%27 cy=%2730.3%27 r=%270.9%27/%3E%3Ccircle cx=%2712.8%27 cy=%2730.4%27 r=%271.0%27/%3E%3Ccircle cx=%2722.9%27 cy=%2733.5%27 r=%270.8%27/%3E%3Ccircle cx=%2744.9%27 cy=%2734.0%27 r=%271.0%27/%3E%3Ccircle cx=%2727.2%27 cy=%2734.2%27 r=%270.5%27/%3E%3Ccircle cx=%2726.9%27 cy=%2736.4%27 r=%271.0%27/%3E%3Ccircle cx=%2725.9%27 cy=%2736.7%27 r=%271.0%27/%3E%3C/g%3E%3Cg fill=%27%23ecd2a2%27%3E%3Ccircle cx=%2716.6%27 cy=%2715.7%27 r=%271.1%27/%3E%3Ccircle cx=%2717.9%27 cy=%2719.2%27 r=%271.1%27/%3E%3Ccircle cx=%2712.9%27 cy=%2724.5%27 r=%270.6%27/%3E%3Ccircle cx=%2715.0%27 cy=%2725.7%27 r=%270.9%27/%3E%3Ccircle cx=%2716.4%27 cy=%2726.1%27 r=%271.1%27/%3E%3Ccircle cx=%2710.3%27 cy=%2727.3%27 r=%270.6%27/%3E%3Ccircle cx=%2718.8%27 cy=%2728.4%27 r=%270.5%27/%3E%3C/g%3E%3Cg fill=%27%23d8ad78%27%3E%3Ccircle cx=%2748.5%27 cy=%278.4%27 r=%271.0%27/%3E%3Ccircle cx=%2734.9%27 cy=%278.8%27 r=%271.0%27/%3E%3Ccircle cx=%2716.5%27 cy=%2712.7%27 r=%270.6%27/%3E%3Ccircle cx=%277.1%27 cy=%2717.6%27 r=%270.5%27/%3E%3Ccircle cx=%275.5%27 cy=%2719.2%27 r=%270.5%27/%3E%3Ccircle cx=%2758.2%27 cy=%2727.5%27 r=%270.9%27/%3E%3Ccircle cx=%2722.7%27 cy=%2733.1%27 r=%270.8%27/%3E%3C/g%3E%3Cg fill=%27%23b98552%27%3E%3Ccircle cx=%2757.9%27 cy=%2716.4%27 r=%271.0%27/%3E%3Ccircle cx=%2716.1%27 cy=%2716.7%27 r=%270.6%27/%3E%3Ccircle cx=%2712.8%27 cy=%2722.8%27 r=%270.5%27/%3E%3Ccircle cx=%2721.4%27 cy=%2729.4%27 r=%270.5%27/%3E%3Ccircle cx=%2712.6%27 cy=%2730.0%27 r=%271.0%27/%3E%3Ccircle cx=%2744.7%27 cy=%2733.6%27 r=%271.0%27/%3E%3Ccircle cx=%2726.7%27 cy=%2736.0%27 r=%271.0%27/%3E%3C/g%3E%3Cg fill=%27%239a6a3c%27%3E%3Ccircle cx=%2733.0%27 cy=%2710.1%27 r=%270.5%27/%3E%3Ccircle cx=%279.6%27 cy=%2722.2%27 r=%271.0%27/%3E%3Ccircle cx=%2717.8%27 cy=%2723.5%27 r=%270.8%27/%3E%3C/g%3E%3Cg fill=%27%23e3c08c%27%3E%3Ccircle cx=%2730.9%27 cy=%2711.4%27 r=%271.0%27/%3E%3Ccircle cx=%2724.7%27 cy=%2712.5%27 r=%271.1%27/%3E%3Ccircle cx=%2714.6%27 cy=%2712.9%27 r=%270.7%27/%3E%3Ccircle cx=%276.7%27 cy=%2717.5%27 r=%271.0%27/%3E%3Ccircle cx=%2718.1%27 cy=%2718.9%27 r=%271.0%27/%3E%3Ccircle cx=%2754.5%27 cy=%2723.3%27 r=%271.1%27/%3E%3Ccircle cx=%2765.2%27 cy=%2726.2%27 r=%270.5%27/%3E%3Ccircle cx=%2712.8%27 cy=%2729.9%27 r=%270.9%27/%3E%3Ccircle cx=%2727.0%27 cy=%2733.8%27 r=%270.5%27/%3E%3Ccircle cx=%2725.7%27 cy=%2736.3%27 r=%271.0%27/%3E%3C/g%3E%3Cellipse cx=%2736%27 cy=%2721.6%27 rx=%2715.5%27 ry=%279.2%27 fill=%27url(%23k)%27/%3E%3Cpath d=%27M27 19.8q9-6.4 18 0q-9-2.2-18 0z%27 fill=%27url(%23w)%27 opacity=%27.8%27 filter=%27url(%23b)%27/%3E%3Cpath d=%27M25.5 24.4q10.5 7.2 21 0%27 fill=%27none%27 stroke=%27%23f1d8aa%27 stroke-width=%271.1%27 stroke-linecap=%27round%27 opacity=%27.4%27 filter=%27url(%23b)%27/%3E%3C/svg%3E") center/100% 100% no-repeat}' +
    '.ag-picknick .ag-slot{border-radius:50%;background:radial-gradient(circle,#efe4cb 0,#efe4cb 50%,#fffdf6 53%,#fffdf6 74%,#2f5d8a 77%,#2f5d8a 84%,#fffdf6 87%);box-shadow:0 3px 0 rgba(90,50,20,.3)}' +
    '.ag-picknick .ag-chip{border-radius:50%;inset:6px;background:radial-gradient(circle at 34% 26%,#fff 0,var(--cl) 14%,var(--c) 55%,var(--cd));color:var(--ct);text-shadow:0 1.5px 0 var(--cs);box-shadow:inset 0 -3px 0 rgba(0,0,0,.14),0 0 0 2px var(--cd)}' +
    '.ag-picknick{--veil:#fff3df}' +
    '.ag-picknick{--veil:#fff3df}' +
    '.ag-picknick .ag-tile{border-radius:13px;background:radial-gradient(circle at 20% 22%,rgba(255,255,255,.9) 0,rgba(255,255,255,.9) 3.5%,rgba(255,255,255,0) 9%),linear-gradient(var(--cl),var(--c) 50%,var(--cd));color:var(--ct);text-shadow:0 2px 0 var(--cs),0 0 4px var(--cs);' +
    'box-shadow:inset 0 2px 1px rgba(255,255,255,.8),inset 2px 0 1px rgba(255,255,255,.35),inset -2px -3px 2px rgba(0,0,0,.2),0 5px 0 var(--cx),0 9px 7px rgba(60,30,10,.35)}' +
    '.ag-picknick .ag-front{box-shadow:inset 0 2px 1px rgba(255,255,255,.8),inset 2px 0 1px rgba(255,255,255,.35),inset -2px -3px 2px rgba(0,0,0,.2),0 0 0 2.5px #fffaf0,0 5px 0 2.5px var(--cx),0 10px 8px rgba(60,30,10,.4)}' +
    '.ag-picknick .ag-hid{--cx:#8a6638;background:repeating-linear-gradient(45deg,#dcbf91 0,#dcbf91 6px,#cfae7c 6px,#cfae7c 12px);color:#6b4a28;text-shadow:0 1px 0 rgba(255,255,255,.5)}' +
    /* Nachtschicht 08.12.: verdeckte Kachel war fast unsichtbar (die plastische Kachel-Regel hat ihren Hintergrund überschrieben) –
       jetzt eine echte umgedrehte Kachel: Pappe mit feinem Rautenmuster, gleiche Dicke wie die anderen, eingeprägtes „?“ */
    '.ag-picknick .ag-tile.ag-hid{--cl:#ecd8b0;--c:#d7b985;--cd:#ad8853;--cx:#7f5f35;--ct:#8a6438;--cs:rgba(255,248,228,.9);' +
    'background:repeating-linear-gradient(45deg,rgba(255,255,255,.13) 0 4px,rgba(255,255,255,0) 4px 9px),repeating-linear-gradient(-45deg,rgba(120,80,30,.08) 0 4px,rgba(0,0,0,0) 4px 9px),' +
    'radial-gradient(120% 85% at 28% 12%,rgba(255,255,255,.4) 0,rgba(255,255,255,0) 62%),linear-gradient(172deg,var(--cl) 0,var(--c) 46%,var(--cd) 100%);' +
    'color:var(--ct);text-shadow:0 1.5px 0 var(--cs)}' +
    /* Nachtschicht 08.12.: statt eines gestreiften Balkens eine echte Stahlkette aus drei Gliedern (Ring – Glied von der Seite – Ring),
       die über die Lücke greift. Sie hängt am rechten Würfel (der liegt im Bild oben), der linke Balken bleibt unsichtbar. */
    '.ag-picknick .ag-barR{display:none}' +
    '.ag-picknick .ag-barL{left:-23px;top:74%;width:38px;height:14px;margin-top:-7px;filter:drop-shadow(0 1.5px .6px rgba(50,28,10,.55));' +
    'background:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 38 14\'%3E%3Cdefs%3E%3ClinearGradient id=\'m\' x1=\'0\' y1=\'0\' x2=\'0\' y2=\'1\'%3E%3Cstop offset=\'0\' stop-color=\'%23fbfcfd\'/%3E%3Cstop offset=\'.42\' stop-color=\'%23bcc4ce\'/%3E%3Cstop offset=\'.72\' stop-color=\'%237a8490\'/%3E%3Cstop offset=\'1\' stop-color=\'%23d3d9e0\'/%3E%3C/linearGradient%3E%3C/defs%3E' +
    '%3Cg fill=\'none\'%3E%3Crect x=\'1.8\' y=\'1.8\' width=\'13\' height=\'10.4\' rx=\'5.2\' stroke=\'%232c3138\' stroke-width=\'3.6\'/%3E%3Crect x=\'1.8\' y=\'1.8\' width=\'13\' height=\'10.4\' rx=\'5.2\' stroke=\'url(%23m)\' stroke-width=\'2.1\'/%3E%3Cpath d=\'M4.2 3.6q2-1.3 4.6-1.2\' stroke=\'%23fff\' stroke-width=\'.9\' stroke-linecap=\'round\'/%3E%3C/g%3E' +
    '%3Crect x=\'10\' y=\'4.6\' width=\'18\' height=\'4.8\' rx=\'2.4\' fill=\'url(%23m)\' stroke=\'%232c3138\' stroke-width=\'1.1\'/%3E%3Cpath d=\'M12.5 5.9h13\' stroke=\'%23fff\' stroke-width=\'.8\' stroke-linecap=\'round\' opacity=\'.85\'/%3E' +
    '%3Cg fill=\'none\'%3E%3Crect x=\'23.2\' y=\'1.8\' width=\'13\' height=\'10.4\' rx=\'5.2\' stroke=\'%232c3138\' stroke-width=\'3.6\'/%3E%3Crect x=\'23.2\' y=\'1.8\' width=\'13\' height=\'10.4\' rx=\'5.2\' stroke=\'url(%23m)\' stroke-width=\'2.1\'/%3E%3Cpath d=\'M25.6 3.6q2-1.3 4.6-1.2\' stroke=\'%23fff\' stroke-width=\'.9\' stroke-linecap=\'round\'/%3E%3C/g%3E%3C/svg%3E") center/100% 100% no-repeat}' +
    '.ag-picknick .ag-lk{outline:4.5px solid var(--lkc,#ffbf00);outline-offset:1.5px}' +
    '.ag-picknick .ag-chain{background:var(--lkc,#f7c93a);border:2.5px solid #5a3420;box-shadow:0 2px 0 rgba(60,30,10,.35)}' +
    '.ag-picknick .ag-tile.ag-lid,.ag-picknick .ag-tile.ag-lid.ag-front{box-shadow:inset 0 2px 1px rgba(255,255,255,.8),inset -2px -3px 2px rgba(0,0,0,.2),0 0 0 3.5px #a7adb4,0 6px 0 3.5px #5f656c,0 10px 8px rgba(40,40,40,.4)}' +
    /* Nachtschicht 08.12.: Schiebetüren aus gebürstetem Stahl – Nieten in den Ecken, Griffmulde mit Glanz, Licht oben, Schatten unten */
    '.ag-picknick .ag-lidel::before{background:radial-gradient(circle at 7px 7px,#f2f4f6 0,#7b8188 1.7px,rgba(0,0,0,0) 2.6px),radial-gradient(circle at 7px calc(100% - 7px),#f2f4f6 0,#7b8188 1.7px,rgba(0,0,0,0) 2.6px),' +
    'linear-gradient(90deg,#4f555c,#dfe3e7 45%,#4f555c) no-repeat calc(100% - 7px) 50%/4px 40%,repeating-linear-gradient(0deg,rgba(255,255,255,.11) 0 1px,rgba(0,0,0,0) 1px 3px),' +
    'linear-gradient(90deg,#959ba2,#cdd2d7 42%,#aab0b6 70%,#858b92);border-right:2px solid #4b5158;box-shadow:inset 0 2px 0 rgba(255,255,255,.55),inset 0 -4px 4px rgba(0,0,0,.18)}' +
    '.ag-picknick .ag-lidel::after{background:radial-gradient(circle at calc(100% - 7px) 7px,#f2f4f6 0,#7b8188 1.7px,rgba(0,0,0,0) 2.6px),radial-gradient(circle at calc(100% - 7px) calc(100% - 7px),#f2f4f6 0,#7b8188 1.7px,rgba(0,0,0,0) 2.6px),' +
    'linear-gradient(90deg,#4f555c,#dfe3e7 55%,#4f555c) no-repeat 7px 50%/4px 40%,repeating-linear-gradient(0deg,rgba(255,255,255,.11) 0 1px,rgba(0,0,0,0) 1px 3px),' +
    'linear-gradient(90deg,#858b92,#aab0b6 30%,#cdd2d7 58%,#959ba2);border-left:2px solid #4b5158;box-shadow:inset 0 2px 0 rgba(255,255,255,.55),inset 0 -4px 4px rgba(0,0,0,.18)}' +
    '.ag-picknick .ag-lido .ag-lidel::before,.ag-picknick .ag-lido .ag-lidel::after{background:repeating-linear-gradient(0deg,rgba(255,255,255,.11) 0 1px,rgba(0,0,0,0) 1px 3px),linear-gradient(90deg,#8d939a,#c3c8cd 50%,#8d939a)}' +
    '.ag-picknick .ag-jokers{margin:6px -8px calc(-6px - env(safe-area-inset-bottom));padding:9px 8px calc(7px + env(safe-area-inset-bottom));background:#fffaf0;border-top:3px solid #7a4a2a;border-radius:22px 22px 0 0;box-shadow:0 -4px 10px rgba(90,50,20,.15)}' +
    '.ag-picknick .ag-jic{border-radius:50%;border:2.5px solid #7a4a2a;box-shadow:0 3px 0 #7a4a2a;color:#7a3a1e;background:#ffe9c7}' +
    '.ag-picknick .ag-j-undo .ag-jic{background:#ffe08a}' +
    '.ag-picknick .ag-j-slot .ag-jic{background:#bfe6a8}' +
    '.ag-picknick .ag-j-mix .ag-jic{background:#b5dcf5}' +
    '.ag-picknick .ag-j-bomb .ag-jic{background:#ffb9a8;color:#43302c}' +
    '.ag-picknick .ag-j-ufo .ag-jic{background:#d9c8f7;color:#5a3a9a}' +
    '.ag-picknick .ag-act .ag-jic{box-shadow:0 0 0 4px #e2483d,0 3px 0 4px #7a4a2a}' +
    '.ag-picknick .ag-inf{background:#e2483d;color:#fff;border:1.5px solid #7a2a22}' +
    '.ag-picknick .ag-pick,.ag-picknick .ag-card{background:#fffaf0;border:3px solid #7a4a2a;box-shadow:0 6px 0 #7a4a2a,0 14px 24px rgba(70,40,20,.3)}' +
    '.ag-picknick .ag-card h2{color:#c23d2c}' +
    '.ag-picknick .ag-toast{background:#5a3420;color:#fffaf0;box-shadow:0 4px 12px rgba(70,40,20,.35)}' +
    '.ag-picknick .ag-btn{border:2.5px solid #7a4a2a;box-shadow:0 3px 0 #7a4a2a}' +
    '.ag-picknick .ag-b1{background:#6dbb4c;color:#fff;text-shadow:0 1.5px 0 rgba(0,0,0,.25);border-color:#3f7a2a;box-shadow:0 4px 0 #3f7a2a}' +
    '.ag-picknick .ag-b2{background:#ffe9c7}' +
    '.ag-picknick .ag-stars{color:#f7c93a;-webkit-text-stroke:2px #7a4a2a}' +
    '.ag-picknick .ag-medal{background:#fff1bf;border:2px dashed #c79a1e}' +
    /* 14.12. (sein Wunsch „edler“): Gewinn-Karte wie edles Papier mit Goldkante, Sterne aus Gold, Namensschild aus Messing */
    '.ag-picknick .ag-ovwin .ag-card{background:radial-gradient(ellipse 90% 70% at 50% 0%,#fffef8,#fbf1dc 75%);border:2px solid #a9843a;' +
      'box-shadow:inset 0 0 0 3px #fffaf0,inset 0 0 0 4px #dcbd6c,0 6px 0 #6e4a1e,0 18px 30px rgba(40,20,5,.42)}' +
    '.ag-picknick .ag-ovwin .ag-card h2{color:#9a2f1f;text-shadow:0 1px 0 #fff,0 2px 6px rgba(200,140,40,.35)}' +
    '.ag-picknick .ag-ovwin .ag-stars b{color:#ffd23f;-webkit-text-stroke:1.8px #8a5a12;text-shadow:0 -1px 0 #fff3b0,0 2px 0 #c08a12,0 3px 0 #8a5a12,0 0 12px rgba(255,210,80,.75)}' +
    '.ag-schild{display:inline-block;max-width:92%;margin:0 0 4px;padding:5px 18px 6px;border-radius:7px;background:linear-gradient(#f6e3a2,#d8b155 52%,#bb9333);color:#46290a;' +
      'font-weight:800;font-size:16px;line-height:1.2;box-shadow:inset 0 1px 0 rgba(255,252,225,.95),inset 0 -1px 0 rgba(90,60,10,.45),0 2px 0 #7a5a1c,0 5px 10px rgba(60,40,10,.3);' +
      'text-shadow:0 1px 0 rgba(255,246,214,.8);animation:agIn .4s .45s backwards}' +
    '.ag-schild small{display:block;font-weight:700;font-size:11px;opacity:.7;letter-spacing:.3px}' +
    '@media (max-height:680px){.ag-schild{font-size:14px;padding:3px 14px 4px}}' +
    '.ag-picknick .ag-step b{color:#c23d2c}.ag-picknick .ag-lv{background:#ffe9c7;border:2.5px solid #7a4a2a;box-shadow:0 3px 0 #7a4a2a}' +
    '.ag-picknick .ag-lv.ag-cur{background:#e2483d;color:#fff}' +
    '.ag-picknick .ag-m1{color:#e2483d}' +
    '.ag-hint{position:absolute;left:50%;top:50%;z-index:8;transform:translate(-50%,-50%);width:max-content;max-width:92%;padding:8px 14px;border-radius:16px;font-size:15px;line-height:1.2;white-space:normal;text-align:center;pointer-events:none;animation:agBob 1.1s ease-in-out infinite alternate}' +
    '.ag-hint::after{content:"";position:absolute;left:50%;bottom:-9px;margin-left:-9px;border:9px solid transparent;border-bottom:0;border-top-color:inherit}' +
    '.ag-mg{position:absolute;z-index:4;right:4px;top:4px;width:16px;height:11px;border-top:4px solid;border-bottom:4px solid;border-radius:2px;pointer-events:none}' +
    '.ag-mgt span{transform:translateY(3px)}' +
    '.ag-chip.ag-c3{font-size:17px}' +
    '.ag-many .ag-chip.ag-c3{font-size:14px}' +
    '.ag-card .ag-tip{text-align:left;padding:9px 11px;border-radius:14px;margin:8px 0 10px;font-size:15px;line-height:1.3}' +
    '.ag-tip b{font-size:17px}' +
    /* Nachtschicht 08.12.: kleine Beispiel-Würfel in den Erklär-Karten – ein Bild sagt mehr als drei Sätze */
    '.ag-tipbsp{display:flex;gap:24px;justify-content:center;align-items:flex-start;margin:12px 0 4px}' +
    '.ag-tipbsp figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:9px}' +
    '.ag-tipbsp figcaption{font-size:12.5px;font-weight:800;line-height:1.15;text-align:center;opacity:.85}' +
    '.ag-tipbsp .ag-tile{flex:0 0 auto;width:50px;height:44px;font-size:23px;cursor:default;pointer-events:none;scale:1}' +
    '.ag-tipbsp .ag-lk2{display:flex;gap:8px}' +
    '.ag-presets{display:flex;flex-direction:column;gap:7px;margin:0 0 10px}' +
    '.ag-btn.ag-pre{min-height:48px;justify-content:flex-start;font-size:18px;flex:0 0 auto}' +
    '.ag-pre span{font-size:24px;line-height:1;width:34px;text-align:center}' +
    '.ag-sl{display:flex;align-items:center;gap:8px;font-size:13px;line-height:1.1;margin:2px 0 4px}' +
    '.ag .ag-range{flex:1 1 auto;min-width:0;height:44px;margin:0;padding:0;-webkit-appearance:none;appearance:none;background:transparent;touch-action:pan-y;cursor:pointer}' +
    '.ag .ag-range:focus{outline:none}' +
    '.ag .ag-range::-webkit-slider-runnable-track{height:14px;border-radius:7px}' +
    '.ag .ag-range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:36px;height:36px;margin-top:-14px;border-radius:50%}' +
    '.ag .ag-range::-moz-range-track{height:10px;border-radius:7px}' +
    '.ag .ag-range::-moz-range-thumb{width:32px;height:32px;border-radius:50%}' +
    '.ag-card .ag-spl{font-size:20px;margin:0 0 12px}' +
    '@keyframes agBob{from{transform:translate(-50%,-50%)}to{transform:translate(-50%,calc(-50% - 5px))}}' +
    '.ag-picknick .ag-hint{background:#fffaf0;border:2.5px solid #7a4a2a;box-shadow:0 3px 0 #7a4a2a}' +
    '.ag-picknick .ag-mg{color:#fffaf0;border-color:#fffaf0;box-shadow:0 0 0 1.5px #5a3420;background:#5a3420}' +
    '.ag-picknick .ag-mgt{outline:2.5px dashed rgba(255,250,240,.95);outline-offset:-6px}' +
    '.ag-picknick .ag-tip{background:#fff1bf;border:2px dashed #c79a1e}' +
    '.ag-picknick .ag-tip b{color:#c23d2c}' +
    '.ag-picknick .ag-pre.ag-cur{background:#e2483d;color:#fff;border-color:#8f2a22;box-shadow:0 3px 0 #8f2a22}' +
    '.ag-picknick .ag-range::-webkit-slider-runnable-track{background:#f0d9ae;border:2px solid #7a4a2a}' +
    '.ag-picknick .ag-range::-webkit-slider-thumb{background:#e2483d;border:3px solid #7a2a22;box-shadow:0 2px 0 #7a2a22}' +
    '.ag-picknick .ag-range::-moz-range-track{background:#f0d9ae;border:2px solid #7a4a2a}' +
    '.ag-picknick .ag-range::-moz-range-thumb{background:#e2483d;border:3px solid #7a2a22}' +
    '.ag-picknick .ag-spl{color:#c23d2c}';
  /* 12.12.: „🏠 Start“ oben links – Symbol über dem Wort wie „Merken“, „Tempo“ und „Mehr“, damit die Leiste auch bei 360 Punkten passt */
  var CSS_HEIM = '.ag-heim .ag-hi{font-size:17px;line-height:1}' +
    '.ag-heim,.ag-picknick .ag-heim{flex:0 0 auto;flex-direction:column;gap:0;min-width:46px;padding:1px 5px 0;font-size:12px;line-height:1.05}' +
    '@media (max-width:379px){.ag-top,.ag-picknick .ag-top{gap:3px}.ag-heim,.ag-picknick .ag-heim{min-width:42px;padding:1px 3px 0}}';
  /* OPTIK-STUFE3 */ /* schönere Knöpfe, Joker, Plätze, Fenster – aus stufe3/optik/optik.css, per einbauen.py */
  var CSS_OPTIK = '.ag-picknick .ag-top{gap:5px}.ag-picknick .ag-pill{height:44px;margin-bottom:4px;padding:0 8px;gap:5px;border-radius:14px;border:2px solid #7a4a2a;color:#5a3420;background:linear-gradient(rgba(255,255,255,.95),rgba(255,255,255,0) 46%),linear-gradient(#fff6e0,#f1dab0);box-shadow:inset 0 1.5px 0 #fff,inset 0 -3px 0 rgba(176,120,60,.3),0 4px 0 #7a4a2a,0 6px 5px rgba(80,40,10,.3);transition:transform .07s,box-shadow .07s}.ag-picknick .ag-pill:active{transform:translateY(3px);box-shadow:inset 0 1.5px 0 #fff,inset 0 -2px 0 rgba(176,120,60,.3),0 1px 0 #7a4a2a,0 2px 2px rgba(80,40,10,.28)}.ag-picknick .ag-pill svg.ag-ic{width:20px;height:20px;flex:0 0 auto;display:block}.ag-picknick .ag-fav,.ag-picknick .ag-tempo,.ag-picknick .ag-more{flex:0 0 auto;flex-direction:column;gap:0;min-width:58px;padding:1px 7px 0;font-size:12px;line-height:1.15;overflow:visible}.ag-picknick .ag-lvl{padding:0 6px 0 10px;gap:2px;color:#fff;border-color:#8f2a22;text-shadow:0 1.5px 0 rgba(110,25,18,.65);background:linear-gradient(rgba(255,255,255,.4),rgba(255,255,255,0) 46%),linear-gradient(#f4634f,#d3382e);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.65),inset 0 -3px 0 rgba(120,20,15,.32),0 4px 0 #8f2a22,0 6px 5px rgba(80,40,10,.32)}.ag-picknick .ag-lvl:active{box-shadow:inset 0 1.5px 0 rgba(255,255,255,.65),inset 0 -2px 0 rgba(120,20,15,.32),0 1px 0 #8f2a22,0 2px 2px rgba(80,40,10,.3)}.ag-picknick .ag-lvl svg.ag-ic{width:16px;height:16px}.ag-picknick .ag-fav.ag-on{background:linear-gradient(rgba(255,255,255,.9),rgba(255,255,255,0) 46%),linear-gradient(#ffe9e6,#ffcfc8)}.ag-picknick .ag-ih{stroke:rgba(255,255,255,.85)}.ag-picknick .ag-hard{border:2px solid #7a4a2a;background:linear-gradient(rgba(255,255,255,.6),rgba(255,255,255,0) 50%),linear-gradient(#ffd95a,#f2b524);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.8),0 3px 0 #7a4a2a,0 5px 5px rgba(80,40,10,.3)}.ag-picknick .ag-slot{border-radius:50%;background:radial-gradient(circle closest-side,#e6d7b9 0,#eee1c6 55%,#d6c29c 60%,#fffdf6 63%,#fffdf6 80%,#bcd3e6 83%,#bcd3e6 88%,#fffdf6 91%,#f1e5cd 100%);box-shadow:inset 0 2px 1px #fff,inset 0 -3px 3px rgba(120,80,40,.28),0 3px 0 #cdb894,0 4px 0 rgba(122,74,42,.55),0 7px 6px rgba(80,40,10,.3)}.ag-picknick .ag-slot::before{content:"";position:absolute;inset:20%;border-radius:50%;box-shadow:inset 0 3px 4px rgba(90,50,20,.3),0 1px 0 rgba(255,255,255,.9);pointer-events:none}.ag-picknick .ag-jokers{margin:6px -8px calc(-6px - env(safe-area-inset-bottom));padding:9px 8px calc(5px + env(safe-area-inset-bottom));border-top:2px solid #5e3519;border-radius:20px 20px 0 0;background:repeating-linear-gradient(180deg,rgba(255,230,190,.13) 0 2px,transparent 2px 6px,rgba(80,40,12,.12) 6px 7px,transparent 7px 11px),linear-gradient(90deg,rgba(0,0,0,.07),rgba(255,255,255,.09) 50%,rgba(0,0,0,.08)),linear-gradient(#cd9058,#a4653a);box-shadow:inset 0 2px 0 rgba(255,226,184,.7),inset 0 5px 6px rgba(255,220,170,.12),0 -4px 10px rgba(80,40,10,.25)}.ag-picknick .ag-jok{gap:7px;min-height:64px}.ag-picknick .ag-jok:active{transform:none}.ag-picknick .ag-jok .ag-jic{width:50px;height:50px;border-radius:50%;border:2.5px solid #5e3519;color:#5a3420;--j1:#fff3d6;--j2:#ffd98a;--j3:#e9a93c;--j4:#b97d22;background:radial-gradient(60% 34% at 50% 100%,rgba(255,255,255,.5) 0,rgba(255,255,255,0) 100%),radial-gradient(circle at 36% 24%,var(--j1) 0,var(--j2) 55%,var(--j3) 100%);box-shadow:inset 0 2px 1px rgba(255,255,255,.95),inset 0 -4px 5px rgba(80,40,10,.22),0 2.5px 0 var(--j4),0 5px 0 #5e3519,0 9px 7px rgba(40,18,2,.45);transition:transform .07s,box-shadow .07s}.ag-picknick .ag-jic::before{content:"";position:absolute;left:15%;right:15%;top:4%;height:42%;border-radius:50%;background:linear-gradient(rgba(255,255,255,.85),rgba(255,255,255,.06));pointer-events:none}.ag-picknick .ag-jic>svg{position:relative;width:32px;height:32px}.ag-picknick .ag-jok:active .ag-jic{transform:translateY(4px);box-shadow:inset 0 2px 1px rgba(255,255,255,.95),inset 0 -3px 4px rgba(80,40,10,.22),0 1px 0 #5e3519,0 3px 3px rgba(40,18,2,.4)}.ag-picknick .ag-j-undo .ag-jic{background-color:#ffd95e;--j1:#fff8d0;--j2:#ffdb62;--j3:#f1b22c;--j4:#b9801c}.ag-picknick .ag-j-slot .ag-jic{background-color:#a9e07f;--j1:#ecfbd9;--j2:#aee384;--j3:#6fbc4d;--j4:#44852d}.ag-picknick .ag-j-mix .ag-jic{background-color:#9fd2f5;--j1:#e8f6ff;--j2:#a4d5f6;--j3:#62aae0;--j4:#3572a6}.ag-picknick .ag-j-bomb .ag-jic{background-color:#ffa58c;color:#43302c;--j1:#ffe6dc;--j2:#ffab93;--j3:#ea6c51;--j4:#a83f2a}.ag-picknick .ag-j-ufo .ag-jic{background-color:#cdb4f7;color:#4e3390;--j1:#f3eaff;--j2:#d0b8f8;--j3:#9f7ee1;--j4:#6444a8}.ag-picknick .ag-act .ag-jic{box-shadow:inset 0 2px 1px rgba(255,255,255,.95),inset 0 -3px 4px rgba(80,40,10,.22),0 0 0 2.5px #fff6e2,0 0 0 5px #e2483d,0 6px 6px 3px rgba(40,18,2,.4)}.ag-picknick .ag-jokers .ag-jl{color:#fff6e2;text-shadow:0 1.5px 0 rgba(60,28,6,.8),0 0 3px rgba(60,28,6,.45);letter-spacing:.1px}.ag-picknick .ag-inf{right:-8px;top:-7px;z-index:2;min-width:25px;height:19px;padding:0 3px;border-radius:10px;display:flex;align-items:center;justify-content:center;border:2px solid #fffaf0;color:#fff;line-height:1;background:linear-gradient(rgba(255,255,255,.4),rgba(255,255,255,0) 50%),linear-gradient(#f4634f,#cf352b);box-shadow:0 0 0 1.5px #7a2a22,0 2px 0 1.5px #7a2a22,0 4px 3px rgba(40,18,2,.35)}.ag-picknick .ag-jic .ag-inf svg{width:16px;height:9px;display:block}.ag-picknick .ag-pick,.ag-picknick .ag-card{border:3px solid #7a4a2a;background:linear-gradient(#fffdf6,#fbecd0);box-shadow:inset 0 0 0 2px rgba(255,255,255,.8),0 6px 0 #5e3519,0 16px 26px rgba(60,30,10,.4)}.ag-picknick .ag-card{padding:12px 14px 15px}.ag-picknick .ag-card h2{margin:0 0 9px;padding:4px 10px 6px;border-radius:14px;border:2px solid #8f2a22;color:#fff;font-size:22px;text-shadow:0 2px 0 rgba(110,25,18,.6);background:linear-gradient(rgba(255,255,255,.34),rgba(255,255,255,0) 50%),linear-gradient(#f4634f,#d3382e);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.6),0 3px 0 #8f2a22,0 5px 5px rgba(80,40,10,.25)}.ag-picknick .ag-ov.ag-soft .ag-card h2{font-size:20px;margin-bottom:8px}.ag-picknick .ag-card .ag-jl{color:#5a3420}.ag-picknick .ag-card .ag-jok{min-height:74px}.ag-picknick .ag-row{row-gap:10px}.ag-picknick .ag-btn,.ag-picknick .ag-lv{border:2.5px solid #7a4a2a;color:#5a3420;background:linear-gradient(rgba(255,255,255,.9),rgba(255,255,255,0) 48%),linear-gradient(#fff2d6,#f3d7a2);box-shadow:inset 0 1.5px 0 #fff,inset 0 -3px 0 rgba(176,120,60,.3),0 4px 0 #7a4a2a,0 6px 5px rgba(80,40,10,.24);transition:transform .07s,box-shadow .07s}.ag-picknick .ag-btn:active,.ag-picknick .ag-lv:active{transform:translateY(3px);box-shadow:inset 0 1.5px 0 #fff,inset 0 -2px 0 rgba(176,120,60,.3),0 1px 0 #7a4a2a,0 2px 2px rgba(80,40,10,.24)}.ag-picknick .ag-btn svg.ag-ic{width:22px;height:22px;flex:0 0 auto;display:block}.ag-picknick .ag-b1{color:#fff;border-color:#3f7a2a;text-shadow:0 1.5px 0 rgba(30,80,20,.6);background:linear-gradient(rgba(255,255,255,.42),rgba(255,255,255,0) 48%),linear-gradient(#8ad566,#57a639);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.7),inset 0 -3px 0 rgba(30,90,20,.3),0 5px 0 #3f7a2a,0 8px 7px rgba(40,70,20,.3)}.ag-picknick .ag-b1:active{transform:translateY(4px);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.7),inset 0 -2px 0 rgba(30,90,20,.3),0 1px 0 #3f7a2a,0 2px 2px rgba(40,70,20,.3)}.ag-picknick .ag-pre.ag-cur,.ag-picknick .ag-lv.ag-cur{color:#fff;border-color:#8f2a22;text-shadow:0 1.5px 0 rgba(110,25,18,.6);background:linear-gradient(rgba(255,255,255,.38),rgba(255,255,255,0) 48%),linear-gradient(#f4634f,#d3382e);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.6),inset 0 -3px 0 rgba(120,20,15,.3),0 4px 0 #8f2a22,0 6px 5px rgba(80,40,10,.28)}.ag-picknick .ag-presets{gap:10px;margin-bottom:12px}.ag-picknick .ag-chips{gap:8px 6px}.ag-picknick .ag-step b{color:#c23d2c;text-shadow:0 2px 0 #fff}.ag-picknick .ag-stars{color:#ffcf3a;-webkit-text-stroke:2px #7a4a2a;text-shadow:0 3px 0 #7a4a2a,0 6px 5px rgba(80,40,10,.3)}.ag-picknick .ag-medal{border:2px solid #c79a1e;background:linear-gradient(#fff6d0,#ffe9a0);box-shadow:inset 0 1.5px 0 #fff,0 3px 0 #c79a1e}.ag-picknick .ag-tip{border:2px solid #d9b65a;background:linear-gradient(#fff8dc,#ffefb8);box-shadow:inset 0 1.5px 0 #fff,0 2px 0 #d9b65a}.ag-picknick .ag-dot{border:2.5px solid #fffaf0;box-shadow:inset 0 2px 1px rgba(255,255,255,.7),inset 0 -4px 5px rgba(0,0,0,.2),0 0 0 2px #7a4a2a,0 4px 0 2px #7a4a2a,0 7px 5px rgba(60,30,10,.35);transition:transform .07s,box-shadow .07s}.ag-picknick .ag-dot:active{transform:translateY(3px);box-shadow:inset 0 2px 1px rgba(255,255,255,.7),inset 0 -4px 5px rgba(0,0,0,.2),0 0 0 2px #7a4a2a,0 1px 0 2px #7a4a2a,0 2px 2px rgba(60,30,10,.35)}.ag-picknick .ag-dots{gap:9px 8px;margin:10px 0 10px}.ag-picknick .ag-range::-webkit-slider-runnable-track{background:linear-gradient(#e2c690,#f3dfb6);border:2px solid #7a4a2a;box-shadow:inset 0 2px 2px rgba(90,50,20,.3)}.ag-picknick .ag-range::-webkit-slider-thumb{border:2.5px solid #8f2a22;background:radial-gradient(circle at 36% 26%,#ffb3a4 0,#f4634f 45%,#cf352b 100%);box-shadow:inset 0 2px 1px rgba(255,255,255,.6),0 3px 0 #8f2a22,0 5px 4px rgba(80,40,10,.3)}.ag-picknick .ag-range::-moz-range-track{background:linear-gradient(#e2c690,#f3dfb6);border:2px solid #7a4a2a}.ag-picknick .ag-range::-moz-range-thumb{border:2.5px solid #8f2a22;background:radial-gradient(circle at 36% 26%,#ffb3a4 0,#f4634f 45%,#cf352b 100%);box-shadow:0 3px 0 #8f2a22}.ag-picknick .ag-hint{border:2.5px solid #7a4a2a;background:linear-gradient(#fffdf6,#fbe9c6);box-shadow:inset 0 1.5px 0 #fff,0 4px 0 #7a4a2a,0 7px 6px rgba(80,40,10,.28)}.ag-picknick .ag-hint::after{bottom:-13px}.ag-picknick .ag-toast{border:2px solid #3d2212;border-radius:16px;color:#fff6e2;text-shadow:0 1px 0 rgba(30,12,2,.6);background:linear-gradient(rgba(255,220,170,.16),rgba(255,220,170,0) 50%),linear-gradient(#70432a,#55301c);box-shadow:inset 0 1.5px 0 rgba(255,220,170,.4),0 4px 0 #3d2212,0 10px 14px rgba(50,25,5,.4)}';
  /* 14.12. (sein Wunsch „optisch einmal neu, die ganze App runder – Kern und Bedienung bleiben“): Optik „Glas & Gold“.
     Hinter allem leuchtet die Kulisse aus den Farben des Bildes (kulisse()). Darauf: Knöpfe oben aus getöntem Glas,
     das Level als Goldplakette, das Bild in einem schlanken Goldrahmen, Plätze als Glasmulden mit Goldring, Würfel wie
     Glasur-Steine (hintere Reihen versinken ins Dunkle = Tiefe), Joker auf einer Glasleiste, Fenster hell wie Porzellan
     mit königsblauem Titelband. Nur Aussehen – Aufbau, Größen und Bedienung bleiben genau wie vorher. */
  var G_TXT = 'text-shadow:0 1px 2px rgba(0,0,0,.55)';
  var G_GLAS = 'background:linear-gradient(rgba(255,255,255,.26),rgba(255,255,255,.06) 55%,rgba(255,255,255,.1)),rgba(16,10,32,.36);';
  var G_ROYAL = 'background:linear-gradient(rgba(255,255,255,.3),rgba(255,255,255,0) 50%),linear-gradient(135deg,#7f66ff,#5a3fd9 55%,#4529bd);';
  var G_GOLD = 'background:linear-gradient(rgba(255,255,255,.55),rgba(255,255,255,0) 50%),linear-gradient(#ffe27e,#f6b931 60%,#df941a);';
  /* 14.12. abends: Bausteine für die Bonbon-Tasten unten (Deckfläche, Seitenwände, Schatten) */
  /* 14.12. ~17:30 sein Wunsch „Farben unten nicht mehr richtig erkennbar, zu viel Highlights“: die Deckfläche zeigt jetzt fast
     genau die Bildfarbe (var(--c)) – nur ein Hauch Licht oben und Schatten unten, kein Glanzfleck, kein Lichtpunkt */
  var W_DECKE = 'background:linear-gradient(rgba(255,255,255,.07),rgba(255,255,255,0) 35%,rgba(0,0,0,0) 70%,rgba(0,0,0,.04)),var(--c);';
  var W_DECKE_SH = 'box-shadow:inset 0 1.5px 0 rgba(255,255,255,.45),inset 0 -1.5px 2px rgba(0,0,0,.1),0 1.5px 1.5px rgba(0,0,0,.2)';
  var W_WAND = 'background:linear-gradient(90deg,rgba(255,255,255,.26),rgba(255,255,255,0) 14%,rgba(0,0,0,0) 86%,rgba(0,0,0,.26)),linear-gradient(var(--cd) 40%,var(--cx));';
  var W_SH = 'inset 0 -1px 0 rgba(255,255,255,.22),inset 0 0 0 1px rgba(0,0,0,.22),0 1px 2px rgba(0,0,0,.35),0 4px 7px rgba(4,2,12,.36)';   /* flach (hintere Reihen) */
  var W_SH_HOCH = 'inset 0 -1.5px 0 rgba(255,255,255,.35),inset 0 0 0 1px rgba(0,0,0,.22),0 2px 2px rgba(0,0,0,.4),0 7px 6px -1px rgba(4,2,12,.45),0 16px 22px rgba(4,2,12,.5)';   /* hoch (vordere Reihe) */
  var W_ZIFFER = 'text-shadow:1.5px 0 0 var(--cx),-1.5px 0 0 var(--cx),0 1.5px 0 var(--cx),0 -1.5px 0 var(--cx),1.1px 1.1px 0 var(--cx),-1.1px 1.1px 0 var(--cx),1.1px -1.1px 0 var(--cx),-1.1px -1.1px 0 var(--cx),0 2.8px 0 var(--cx),1.1px 2.6px 0 var(--cx),-1.1px 2.6px 0 var(--cx),0 4px 4px rgba(0,0,0,.3)';
  var CSS_GLAS =
    '.ag-glas{--ink:#2a1f3d;--dim:rgba(12,8,28,.56);--veil:#0b0718;color:var(--ink);background-color:#2c2346}' +
    /* Leiste oben */
    '.ag-glas .ag-pill{color:#fff;border:1px solid rgba(255,255,255,.42);border-radius:17px;' + G_GLAS + G_TXT + ';' +
      'box-shadow:inset 0 1px 0 rgba(255,255,255,.55),inset 0 -1px 0 rgba(0,0,0,.2),0 6px 14px rgba(6,3,18,.32)}' +
    '.ag-glas .ag-pill:active{transform:translateY(2px);box-shadow:inset 0 1px 0 rgba(255,255,255,.55),0 2px 5px rgba(6,3,18,.3)}' +
    '.ag-glas .ag-lvl{color:#4a2800;border:1px solid #fff2b8;text-shadow:0 1px 0 rgba(255,246,205,.85);' + G_GOLD +
      'box-shadow:inset 0 1px 0 #fff9dc,inset 0 -2px 0 rgba(150,80,0,.32),0 3px 0 #a5620b,0 8px 16px rgba(40,20,0,.38)}' +
    '.ag-glas .ag-lvl:active{box-shadow:inset 0 1px 0 #fff9dc,0 1px 0 #a5620b,0 3px 6px rgba(40,20,0,.3)}' +
    '.ag-glas .ag-fav span{color:#ff9cbc}' +
    '.ag-glas .ag-fav.ag-on{background:linear-gradient(rgba(255,255,255,.3),rgba(255,255,255,.05)),rgba(226,58,110,.55)}' +
    '.ag-glas .ag-hard{color:#4a2800;border:1px solid #fff2b8;' + G_GOLD + 'box-shadow:inset 0 1px 0 #fff9dc,0 3px 0 #a5620b,0 6px 12px rgba(40,20,0,.35)}' +
    /* Bild im schlanken Goldrahmen, der Rahmen wirft Schatten und einen hellen Schein */
    '.ag-glas .ag-frame{padding:8px;border:1px solid rgba(70,40,0,.7);border-radius:18px;' +
      'background:linear-gradient(150deg,#fff8da 0%,#f1d277 13%,#bb8b2f 33%,#f7de8f 51%,#c9972f 69%,#8c6119 87%,#dcb65a 100%);' +
      'box-shadow:inset 0 1px 1px rgba(255,255,255,.9),inset 0 -2px 2px rgba(80,45,0,.45),0 22px 44px rgba(5,2,15,.52),0 0 70px rgba(255,236,190,.24)}' +
    '.ag-glas .ag-board{border-radius:10px;box-shadow:0 0 0 1.5px rgba(70,42,6,.85),0 0 0 3px rgba(255,244,205,.5),0 2px 8px 2px rgba(20,10,0,.45)}' +
    /* 14.12.: andere Rahmen-Materialien (je Level fest) */
    '.ag-glas[data-rahmen=silber] .ag-frame{border-color:rgba(40,46,56,.7);background:linear-gradient(150deg,#ffffff 0%,#dfe4eb 13%,#8d97a5 33%,#f2f4f7 51%,#a4adb9 69%,#5e6774 87%,#cfd5dd 100%);box-shadow:inset 0 1px 1px #fff,inset 0 -2px 2px rgba(30,36,46,.45),0 22px 44px rgba(5,2,15,.52),0 0 70px rgba(220,232,255,.24)}' +
    '.ag-glas[data-rahmen=silber] .ag-board{box-shadow:0 0 0 1.5px rgba(40,46,56,.85),0 0 0 3px rgba(240,245,255,.55),0 2px 8px 2px rgba(10,10,20,.45)}' +
    '.ag-glas[data-rahmen=rose] .ag-frame{border-color:rgba(90,40,34,.7);background:linear-gradient(150deg,#fff3ee 0%,#f5c8b9 13%,#b8766a 33%,#f9d9ce 51%,#ca8c7d 69%,#8a4f45 87%,#e6b0a1 100%);box-shadow:inset 0 1px 1px #fff,inset 0 -2px 2px rgba(90,40,34,.45),0 22px 44px rgba(5,2,15,.52),0 0 70px rgba(255,210,200,.26)}' +
    '.ag-glas[data-rahmen=rose] .ag-board{box-shadow:0 0 0 1.5px rgba(90,40,34,.85),0 0 0 3px rgba(255,232,224,.55),0 2px 8px 2px rgba(30,10,10,.45)}' +
    '.ag-glas[data-rahmen=bronze] .ag-frame{border-color:rgba(60,32,8,.75);background:linear-gradient(150deg,#ffe9c9 0%,#e0a96a 13%,#8b5623 33%,#ecbd86 51%,#a66a33 69%,#5c3612 87%,#cc9152 100%);box-shadow:inset 0 1px 1px rgba(255,240,215,.95),inset 0 -2px 2px rgba(60,32,8,.5),0 22px 44px rgba(5,2,15,.52),0 0 70px rgba(255,200,140,.22)}' +
    '.ag-glas[data-rahmen=ebenholz] .ag-frame{border-color:#e2bd62;background:repeating-linear-gradient(100deg,rgba(255,255,255,.03) 0 3px,rgba(0,0,0,.08) 3px 5px,rgba(255,255,255,0) 5px 11px),linear-gradient(150deg,#6e5c55 0%,#3b2d28 20%,#1d1411 45%,#4b3933 62%,#201610 85%,#5c4741 100%);box-shadow:inset 0 0 0 2px rgba(226,189,98,.85),inset 0 1px 1px rgba(255,255,255,.35),0 22px 44px rgba(5,2,15,.55),0 0 70px rgba(255,226,170,.2)}' +
    '.ag-glas[data-rahmen=ebenholz] .ag-board{box-shadow:0 0 0 1.5px #1d1411,0 0 0 3px #e2bd62,0 2px 8px 2px rgba(0,0,0,.5)}' +
    '.ag-glas[data-rahmen=jade] .ag-frame{border-color:rgba(16,60,40,.75);background:linear-gradient(150deg,#f0fff7 0%,#a8e2c4 13%,#3c8c67 33%,#c6f1db 51%,#55a481 69%,#1f5a41 87%,#8ed0af 100%);box-shadow:inset 0 1px 1px #fff,inset 0 -2px 2px rgba(16,60,40,.45),0 22px 44px rgba(5,2,15,.52),0 0 70px rgba(190,255,220,.22)}' +
    '.ag-glas[data-rahmen=jade] .ag-board{box-shadow:0 0 0 1.5px rgba(16,60,40,.85),0 0 0 3px rgba(225,255,240,.55),0 2px 8px 2px rgba(0,20,10,.45)}' +
    '.ag-glas[data-bg] .ag-hole{filter:drop-shadow(0 4px 6px rgba(0,0,0,.35))}' +
    /* Plätze: Glasmulden mit Goldring */
    '.ag-glas .ag-slot{border-radius:50%;background:radial-gradient(circle at 50% 38%,rgba(6,3,16,.46),rgba(6,3,16,.24) 64%,rgba(255,255,255,.1) 66%,rgba(255,255,255,.05) 100%);' +
      'box-shadow:inset 0 4px 8px rgba(0,0,0,.5),inset 0 -1px 0 rgba(255,255,255,.28),0 0 0 2px rgba(255,224,140,.8),0 0 0 3.5px rgba(80,50,6,.35),0 6px 12px rgba(0,0,0,.3)}' +
    '.ag-glas .ag-slot::before{display:none}' +
    /* Würfel wie Glasur-Steine: weißer Glanzrand, tiefer Schatten; vorne ein heller Ring, hinten versinken sie ins Dunkle */
    '.ag-glas .ag-tile{border-radius:15px;box-shadow:inset 0 1.5px 0 rgba(255,255,255,.85),inset 0 0 0 1px rgba(255,255,255,.3),inset 0 -3px 4px rgba(0,0,0,.16),' +
      '0 3px 0 var(--cd),0 6px 0 var(--cx),0 11px 14px rgba(4,2,12,.48)}' +
    '.ag-glas .ag-front{box-shadow:inset 0 1.5px 0 rgba(255,255,255,.85),inset 0 0 0 1px rgba(255,255,255,.3),inset 0 -3px 4px rgba(0,0,0,.16),' +
      '0 0 0 2.5px rgba(255,255,255,.96),0 3px 0 2.5px var(--cd),0 6px 0 2.5px var(--cx),0 13px 16px rgba(4,2,12,.52),0 0 20px rgba(255,255,255,.2)}' +
    '.ag-glas .ag-tile:not(.ag-front)::after{opacity:calc(.05 + var(--i,1)*.07)}' +
    /* 14.12. Werkzeug-Würfel tragen einen Goldring – man sieht sofort: das ist etwas Besonderes */
    '.ag-glas .ag-wz{box-shadow:inset 0 1.5px 0 rgba(255,255,255,.85),inset 0 -3px 4px rgba(0,0,0,.16),0 0 0 2px #ffd965,0 3px 0 2px var(--cd),0 6px 0 2px var(--cx),0 11px 14px rgba(4,2,12,.48)}' +
    '.ag-glas .ag-wz.ag-front{box-shadow:inset 0 1.5px 0 rgba(255,255,255,.85),inset 0 -3px 4px rgba(0,0,0,.16),0 0 0 3px #ffe27e,0 3px 0 3px var(--cd),0 6px 0 3px var(--cx),0 13px 16px rgba(4,2,12,.52),0 0 24px rgba(255,222,110,.6)}' +
    /* Joker auf einer Glasleiste, Juwel-Knöpfe mit weißem Rand */
    '.ag-glas .ag-jokers{border-top:1px solid rgba(255,255,255,.42);border-radius:26px 26px 0 0;' +
      'background:linear-gradient(rgba(255,255,255,.17),rgba(255,255,255,.03) 42%),rgba(14,9,30,.52);' +
      'box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 -10px 26px rgba(4,2,12,.35)}' +
    '.ag-glas .ag-jokers .ag-jl{color:#fff;' + G_TXT + '}' +
    '.ag-glas .ag-jok .ag-jic{border:2px solid rgba(255,255,255,.8);box-shadow:inset 0 2px 1px rgba(255,255,255,.95),inset 0 -4px 6px rgba(0,0,0,.22),0 3px 0 var(--j4),0 9px 14px rgba(0,0,0,.42)}' +
    '.ag-glas .ag-jok:active .ag-jic{transform:translateY(3px);box-shadow:inset 0 2px 1px rgba(255,255,255,.95),inset 0 -3px 5px rgba(0,0,0,.22),0 0 0 var(--j4),0 3px 6px rgba(0,0,0,.4)}' +
    '.ag-glas .ag-act .ag-jic{box-shadow:inset 0 2px 1px rgba(255,255,255,.95),inset 0 -3px 5px rgba(0,0,0,.22),0 0 0 3px #fff,0 0 0 6px #ffc93c,0 0 20px 4px rgba(255,205,80,.75)}' +
    '.ag-glas .ag-inf{border-color:#fff}' +
    '.ag-glas .ag-card .ag-jl{color:var(--ink);text-shadow:none}' +
    /* Fenster: hell wie Porzellan, Titel als königsblaues Band */
    '.ag-glas .ag-pick,.ag-glas .ag-card{color:var(--ink);border:1px solid #fff;border-radius:26px;background:linear-gradient(#ffffff,#f5f2fc 70%,#ece8f7);' +
      'box-shadow:inset 0 0 0 2px #fff,inset 0 0 0 3px rgba(226,190,96,.6),0 0 0 1px rgba(40,25,90,.14),0 24px 50px rgba(6,3,20,.52)}' +
    '.ag-glas .ag-card h2{color:#fff;border:1px solid #f1cf74;border-radius:16px;' + G_ROYAL + 'text-shadow:0 1.5px 0 rgba(30,10,90,.55);' +
      'box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 0 0 1px rgba(120,80,10,.25),0 3px 0 #38218f,0 8px 16px rgba(60,40,150,.3)}' +
    '.ag-glas .ag-btn,.ag-glas .ag-lv{color:var(--ink);border:1px solid rgba(60,40,120,.18);border-radius:16px;background:linear-gradient(#ffffff,#eeebf8);' +
      'box-shadow:inset 0 1px 0 #fff,inset 0 -2px 0 rgba(90,70,160,.1),0 3px 0 #cdc6e8,0 7px 12px rgba(30,20,70,.16)}' +
    '.ag-glas .ag-btn:active,.ag-glas .ag-lv:active{transform:translateY(2px);box-shadow:inset 0 1px 0 #fff,0 1px 0 #cdc6e8,0 2px 4px rgba(30,20,70,.16)}' +
    '.ag-glas .ag-b2{background:linear-gradient(#ffffff,#eeebf8)}' +
    '.ag-glas .ag-b1{color:#fff;border:1px solid rgba(255,255,255,.45);text-shadow:0 1.5px 0 rgba(8,70,30,.55);' +
      'background:linear-gradient(rgba(255,255,255,.36),rgba(255,255,255,0) 50%),linear-gradient(#62de82,#2fb45b 55%,#1f9549);' +
      'box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 4px 0 #16723a,0 11px 20px rgba(20,120,60,.35)}' +
    '.ag-glas .ag-b1:active{transform:translateY(3px);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 1px 0 #16723a,0 3px 6px rgba(20,120,60,.3)}' +
    '.ag-glas .ag-lv.ag-cur,.ag-glas .ag-pre.ag-cur{color:#fff;border:1px solid rgba(255,255,255,.4);' + G_ROYAL + 'text-shadow:0 1px 0 rgba(30,10,90,.55);' +
      'box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 3px 0 #38218f,0 7px 12px rgba(60,40,150,.3)}' +
    '.ag-glas .ag-step b{color:#5a3fd9;text-shadow:0 2px 0 #fff}' +
    '.ag-glas .ag-tip{border:1px solid #d9cfff;background:linear-gradient(#f8f6ff,#ede7ff);box-shadow:inset 0 1px 0 #fff}' +
    '.ag-glas .ag-tip b,.ag-glas .ag-spl,.ag-glas .ag-hilfe h3{color:#5a3fd9}' +
    '.ag-glas .ag-hfuss{background:linear-gradient(rgba(240,236,250,0),#efebf8 26%)}' +
    '.ag-glas .ag-medal{color:#5a3300;border:1px solid #f1c95a;background:linear-gradient(#fff7d4,#ffe590);box-shadow:inset 0 1px 0 #fff,0 3px 0 #d9a52a}' +
    '.ag-glas .ag-vor{border:3px solid #e4ba52;border-radius:9px;box-shadow:0 0 0 1px #8c6119,0 8px 16px rgba(20,10,50,.3)}' +
    '.ag-glas .ag-fit .ag-fbtn{border:1px solid rgba(60,40,120,.18);background:#fff;color:var(--ink);box-shadow:0 3px 0 #cdc6e8,0 7px 12px rgba(30,20,70,.14)}' +
    '.ag-glas .ag-fit .ag-fdel{border:1px solid rgba(60,40,120,.2);box-shadow:0 2px 0 #cdc6e8,0 4px 8px rgba(30,20,70,.2)}' +
    '.ag-glas .ag-fzbox{border:3px solid #e4ba52}' +
    '.ag-glas .ag-fhol{background:#f3efff}' +
    '.ag-glas .ag-dot{border:2.5px solid #fff;box-shadow:inset 0 2px 1px rgba(255,255,255,.7),inset 0 -4px 5px rgba(0,0,0,.2),0 3px 0 rgba(40,25,90,.35),0 7px 10px rgba(20,10,50,.3)}' +
    '.ag-glas .ag-range::-webkit-slider-runnable-track{background:linear-gradient(#dcd5f5,#efebfb);border:1px solid rgba(60,40,120,.25);box-shadow:inset 0 2px 2px rgba(40,25,90,.2)}' +
    '.ag-glas .ag-range::-webkit-slider-thumb{border:2px solid #fff;' + G_ROYAL + 'box-shadow:0 3px 0 #38218f,0 5px 8px rgba(40,25,90,.35)}' +
    '.ag-glas .ag-range::-moz-range-track{background:#e3ddf8;border:1px solid rgba(60,40,120,.25)}' +
    '.ag-glas .ag-range::-moz-range-thumb{border:2px solid #fff;background:#5a3fd9}' +
    /* Hinweise, Meldungen, Level-Schild */
    '.ag-glas .ag-hint{color:var(--ink);border:1px solid #fff;background:linear-gradient(#fff,#f1eefb);box-shadow:0 0 0 2px rgba(255,214,110,.9),0 10px 20px rgba(6,3,20,.35)}' +
    '.ag-glas .ag-toast{color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:18px;' + G_TXT + ';' +
      'background:linear-gradient(rgba(255,255,255,.14),rgba(255,255,255,.02)),rgba(16,10,34,.86);box-shadow:0 12px 28px rgba(0,0,0,.42)}' +
    '.ag-glas .ag-lvban{color:var(--ink);border:1px solid #fff;border-radius:20px;background:linear-gradient(#ffffff,#f1edfb);' +
      'box-shadow:0 0 0 2.5px rgba(240,200,90,.95),0 18px 36px rgba(6,3,20,.5)}' +
    '.ag-glas .ag-lvban b{color:#5a3fd9;text-shadow:0 1px 0 #fff}' +
    /* Geschafft-Karte: Porzellan mit Goldlinie, Titel auf Goldband, Messing-Namensschild */
    '.ag-glas .ag-ov.ag-ovwin{background:linear-gradient(180deg,rgba(12,8,28,0) 0%,rgba(12,8,28,.06) 36%,var(--dim) 60%)}' +
    '.ag-glas .ag-ovwin .ag-card{background:radial-gradient(ellipse 90% 70% at 50% 0%,#fffef9,#f6f1fb 75%);border:1px solid #fff;' +
      'box-shadow:inset 0 0 0 3px #fff,inset 0 0 0 4px #e6c467,0 24px 50px rgba(6,3,20,.52)}' +
    '.ag-glas .ag-ovwin .ag-card h2{color:#4a2800;border:1px solid #fff2b8;' + G_GOLD + 'text-shadow:0 1px 0 rgba(255,246,205,.9);' +
      'box-shadow:inset 0 1px 0 #fff9dc,0 3px 0 #a5620b,0 8px 16px rgba(160,100,10,.3)}' +
    /* ===== 14.12. (sein Wunsch „Menü und Knöpfe alles edel, oben zeitgemäßer, Level-Schild in die Mitte, unten die Leiste weg,
       Würfel nicht so dicht“) ===== */
    /* Kopfleiste: links Start, Mitte Level-Plakette, rechts Tempo + Mehr – die Plakette steht genau in der Mitte */
    '.ag-glas .ag-top2{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:6px;flex:0 0 58px;height:58px}' +
    '.ag-glas .ag-tl,.ag-glas .ag-tr{display:flex;align-items:center;gap:6px;min-width:0}' +
    '.ag-glas .ag-tr{justify-content:flex-end}' +
    '.ag-glas .ag-top2 .ag-heim,.ag-glas .ag-top2 .ag-tempo,.ag-glas .ag-top2 .ag-more{flex:0 0 auto;flex-direction:column;gap:3px;width:52px;min-width:0;height:50px;margin:0;padding:4px 2px 0;' +
      'border-radius:17px;font-size:11px;font-weight:800;line-height:1;letter-spacing:.1px;overflow:hidden;' +
      'background:linear-gradient(160deg,rgba(255,255,255,.34),rgba(255,255,255,.08) 48%,rgba(255,255,255,.02) 52%,rgba(255,255,255,.12)),rgba(16,10,32,.42);' +
      'box-shadow:inset 0 1px 0 rgba(255,255,255,.7),inset 0 -2px 0 rgba(0,0,0,.22),0 3px 0 rgba(8,4,22,.45),0 8px 16px rgba(6,3,18,.35)}' +
    '.ag-glas .ag-top2 .ag-heim:active,.ag-glas .ag-top2 .ag-tempo:active,.ag-glas .ag-top2 .ag-more:active{transform:translateY(2px);box-shadow:inset 0 1px 0 rgba(255,255,255,.7),0 1px 0 rgba(8,4,22,.45),0 3px 6px rgba(6,3,18,.3)}' +
    '.ag-glas .ag-top2 .ag-pill svg.ag-ic{width:23px;height:23px;display:block;flex:0 0 auto;filter:drop-shadow(0 1px 1px rgba(0,0,0,.35))}' +
    '.ag-glas .ag-top2 .ag-pill span{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis}' +
    '.ag-glas .ag-hops{animation:agHops .28s cubic-bezier(.2,1.6,.4,1)}' +
    '@keyframes agHops{0%{transform:scale(.9)}60%{transform:scale(1.1)}100%{transform:none}}' +
    /* Level-Plakette: Gold, oben klein „LEVEL“, darunter groß die Zahl, links eine Niete, rechts der Pfeil; Herz = gemerkt */
    '.ag-glas .ag-top2 .ag-lvl{position:relative;flex-direction:column;gap:1px;height:52px;min-width:112px;margin:0;padding:2px 26px 2px 24px;border-radius:19px;line-height:1;overflow:visible;' +
      'border:1px solid #fff4c2;box-shadow:inset 0 1px 0 #fffbe6,inset 0 -3px 0 rgba(150,80,0,.3),inset 0 0 0 3px rgba(255,255,255,.18),0 0 0 2px rgba(120,70,0,.55),0 4px 0 2px #8c520a,0 12px 20px rgba(30,15,0,.45),0 0 26px rgba(255,214,110,.35)}' +
    '.ag-glas .ag-top2 .ag-lvl:active{transform:translateY(3px);box-shadow:inset 0 1px 0 #fffbe6,0 0 0 2px rgba(120,70,0,.55),0 1px 0 2px #8c520a,0 4px 8px rgba(30,15,0,.4)}' +
    '.ag-glas .ag-lvk{font-size:10px;font-weight:900;letter-spacing:1.8px;text-transform:uppercase;opacity:.78}' +
    '.ag-glas .ag-lvl b{font-size:25px;font-weight:900;letter-spacing:.3px;font-variant-numeric:tabular-nums}' +
    '.ag-glas .ag-lvl.ag-lang b{font-size:20px}' +
    '.ag-glas .ag-top2 .ag-lvl svg.ag-ic{position:absolute;right:8px;top:50%;width:15px;height:15px;margin-top:-7px;opacity:.75}' +
    '.ag-glas .ag-top2 .ag-lvl::before{content:"";position:absolute;left:9px;top:50%;width:7px;height:7px;margin-top:-3.5px;border-radius:50%;' +
      'background:radial-gradient(circle at 35% 30%,#fffbe6,#e0a52a 55%,#8c520a);box-shadow:0 0 0 1px rgba(110,60,0,.45),0 1px 0 rgba(255,255,255,.6)}' +
    '.ag-glas .ag-lvh{position:absolute;right:-8px;top:-9px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 2px 5px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center}' +
    '.ag-glas .ag-top2 .ag-lvh svg.ag-ic{position:static;width:17px;height:17px;margin:0;opacity:1}' +
    '@media (max-width:359px){.ag-glas .ag-top2{gap:4px}.ag-glas .ag-tr{gap:4px}.ag-glas .ag-top2 .ag-heim,.ag-glas .ag-top2 .ag-tempo,.ag-glas .ag-top2 .ag-more{width:48px}.ag-glas .ag-top2 .ag-lvl{min-width:100px;padding:2px 22px 2px 20px}}' +
    /* Joker: keine Leiste mehr dahinter – nur die 3D-Kugeln mit ihrem Namen auf einem kleinen Glas-Schildchen */
    '.ag-glas .ag-jokers{margin-top:4px;padding:2px 0 2px;border:0;border-radius:0;background:none;box-shadow:none}' +
    '.ag-glas .ag-jok{gap:6px;min-height:72px}' +
    '.ag-glas .ag-jok .ag-jic{width:54px;height:54px;border-radius:50%;border:2px solid rgba(255,255,255,.9);' +
      'box-shadow:inset 0 3px 2px rgba(255,255,255,.95),inset 0 -6px 8px rgba(0,0,0,.25),0 0 0 1px rgba(0,0,0,.25),0 4px 0 var(--j4),0 12px 18px rgba(0,0,0,.5)}' +
    '.ag-glas .ag-jok:active .ag-jic{transform:translateY(4px);box-shadow:inset 0 3px 2px rgba(255,255,255,.95),inset 0 -4px 6px rgba(0,0,0,.25),0 0 0 1px rgba(0,0,0,.25),0 0 0 var(--j4),0 4px 8px rgba(0,0,0,.45)}' +
    '.ag-glas .ag-act .ag-jic{box-shadow:inset 0 3px 2px rgba(255,255,255,.95),inset 0 -4px 6px rgba(0,0,0,.25),0 0 0 3px #fff,0 0 0 6px #ffc93c,0 0 22px 5px rgba(255,205,80,.75)}' +
    '.ag-glas .ag-jokers .ag-jl{padding:3px 8px 4px;border-radius:10px;font-size:11.5px;color:#fff;background:linear-gradient(rgba(255,255,255,.16),rgba(255,255,255,.02)),rgba(14,9,30,.58);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 0 0 1px rgba(255,255,255,.16)}' +
    /* Würfel: mehr Luft zwischen den Reihen und übereinander */
    '.ag-glas .ag-queues{gap:16px;padding-top:12px}' +
    '.ag-glas .ag-col{flex:0 1 62px;gap:13px}' +
    '.ag-glas .ag-up .ag-tile{animation:agUp2 .17s ease-out}' +
    '@keyframes agUp2{from{transform:translateY(calc(var(--th,46px) + 13px))}to{transform:none}}' +
    /* Level-Fenster */
    '.ag-glas .ag-jetzt{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 10px;padding:8px 8px 8px 14px;border-radius:18px;text-align:left;font-size:13px;line-height:1.25;' +
      'background:linear-gradient(#fbf9ff,#f0ecfa);box-shadow:inset 0 0 0 1px rgba(90,63,217,.16),inset 0 1px 0 #fff}' +
    '.ag-glas .ag-jetzt b{font-size:18px;color:#5a3fd9}' +
    '.ag-glas .ag-jetzt .ag-btn{flex:0 0 auto;height:46px;padding:0 14px;gap:6px}' +
    '.ag-glas .ag-favb.ag-on{color:#fff;border:1px solid rgba(255,255,255,.4);text-shadow:0 1px 0 rgba(120,10,40,.5);background:linear-gradient(rgba(255,255,255,.3),rgba(255,255,255,0) 50%),linear-gradient(#ff7aa2,#e23a6e);box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 3px 0 #9c1f48,0 7px 12px rgba(160,30,70,.3)}' +
    '.ag-glas .ag-lvwahl{flex:1 1 auto;min-width:0;position:relative;display:flex;align-items:center;justify-content:center}' +
    '.ag-glas .ag-lvin{width:100%;min-width:0;height:52px;border:1px solid rgba(90,63,217,.28);border-radius:16px;text-align:center;font:inherit;font-size:28px;font-weight:900;color:#5a3fd9;' +
      'background:linear-gradient(#ffffff,#f4f1fd);box-shadow:inset 0 2px 4px rgba(40,25,90,.12),0 1px 0 #fff;outline:none;padding:0 4px;-webkit-appearance:none;appearance:none}' +
    '.ag-glas .ag-lvin:focus{border-color:#5a3fd9;box-shadow:0 0 0 3px rgba(90,63,217,.25)}' +
    '.ag-glas .ag-lvwahl i{position:absolute;right:6px;top:-6px;font-style:normal;font-size:15px}' +
    '.ag-glas .ag-lvmenu .ag-chips .ag-lv{min-width:66px;height:44px;font-size:16px}' +
    /* „Mehr“-Fenster: Kacheln mit Juwel-Symbol */
    '.ag-glas .ag-mgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:2px 0 10px}' +
    '.ag-glas .ag-mk,.ag-glas .ag-mzeile{position:relative;display:flex;align-items:center;color:var(--ink);border:1px solid rgba(60,40,120,.16);border-radius:20px;background:linear-gradient(#ffffff,#f1eefa);' +
      'box-shadow:inset 0 1px 0 #fff,inset 0 -2px 0 rgba(90,70,160,.08),0 3px 0 #d3cdea,0 8px 14px rgba(30,20,70,.14)}' +
    '.ag-glas .ag-mk{flex-direction:column;justify-content:center;gap:7px;height:98px;font-size:15px;line-height:1.1}' +
    '.ag-glas .ag-mk:active,.ag-glas .ag-mzeile:active{transform:translateY(2px);box-shadow:inset 0 1px 0 #fff,0 1px 0 #d3cdea,0 3px 6px rgba(30,20,70,.14)}' +
    '.ag-glas .ag-mi{flex:0 0 auto;width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:23px;line-height:1;border:2px solid #fff;' +
      'background:radial-gradient(circle at 35% 26%,var(--k1),var(--k2) 58%,var(--k3));box-shadow:inset 0 2px 1px rgba(255,255,255,.75),inset 0 -4px 6px rgba(0,0,0,.2),0 3px 0 var(--k3),0 7px 10px rgba(30,20,70,.22)}' +
    '.ag-glas .ag-sch{position:absolute;right:9px;top:9px;padding:2px 7px 3px;border-radius:9px;font-style:normal;font-size:11px;font-weight:900;line-height:1.1;color:#6b6385;background:#e6e1f3}' +
    '.ag-glas .ag-sch.ag-an{color:#fff;background:linear-gradient(#4fd17a,#22a650);box-shadow:0 1px 0 #157a38}' +
    '.ag-glas .ag-mzeile{width:100%;gap:12px;padding:9px 14px 9px 10px;text-align:left;font-size:15.5px;line-height:1.2}' +
    '.ag-glas .ag-mzeile .ag-mt{flex:1 1 auto;min-width:0}' +
    '.ag-glas .ag-mzeile small{display:block;margin-top:2px;font-size:12px;font-weight:700;opacity:.7}' +
    '.ag-glas .ag-mpf{font-size:28px;line-height:1;color:#a99fd0}' +
    '.ag-glas .ag-lvmenu .ag-lvf{padding:0 12px}' +
    /* ===== 14.12. abends (sein Wunsch „die Blöcke unten schöner, haptisch, mehr 3D – und auf dem Sockel soll es auch geil sein“) =====
       Würfel = dicke Bonbon-Tasten: oben eine gewölbte Deckfläche (::before) mit Glanzkappe, Lichtpunkt und Durchscheinen unten,
       ringsum sichtbar die Seitenwände (links heller, rechts dunkler, unten die dicke Kante mit Reflexlicht).
       Antippen drückt die Taste spürbar ein. Zahl/Bild sitzen mittig auf der Deckfläche. */
    '.ag-glas .ag-tile{border-radius:16px;' + W_WAND + 'box-shadow:' + W_SH + '}' +
    /* fast quadratisch wie echte Klötze (vorher breit und flach), dafür mehr Luft zwischen den Reihen */
    /* 14.12. ~17:30 sein Wunsch „die Blöcke sollen mehr Breite nutzen“: Spalten füllen die Breite (höchstens 96 breit, z. B. am Tablet) */
    '.ag-glas .ag-queues{gap:12px;padding-left:10px;padding-right:10px}' +
    /* … und dann „einen Zahn schmaler, in Relation – auch wenn ein sechster Platz dazukommt“: die 4 Spalten zusammen sind genau so breit
       wie 6 Plätze (6×50 + 5×9 = 345), bei 5 Plätzen stehen sie links und rechts ein Stück über – das wirkt ruhig und passt zu beidem */
    '.ag-glas .ag-col{flex:0 1 77px;max-width:none}' +
    /* sein Wunsch (14.12. ~17 Uhr, Bild aus dem Original): KEIN Lichtrahmen – die vordere Reihe steht als hoher 3D-Klotz da,
       die Reihen dahinter liegen flach und etwas tiefer („leicht drunter“), dunkler, Zahl blasser.
       Grundform = flacher Stein (hintere Reihen); .ag-front = hoher Klotz mit dicker Kante, leicht angehoben (translate, stört die
       Rutsch-Animation auf transform nicht). Antippen drückt den hohen Klotz flach – wie eine Taste. */
    /* Rundungen, Kanten und Zahl wachsen mit der Würfelgröße (--th) mit – feste 16px machten kleine Würfel am Handy zu Pillen */
    '.ag-glas .ag-tile{border-radius:calc(var(--th,46px)*.27);font-size:calc(var(--th,46px)*.56)}' +
    '.ag-glas .ag-tile::before{left:2px;right:2px;top:2px;bottom:calc(var(--th,46px)*.09);height:auto;border-radius:calc(var(--th,46px)*.22);' + W_DECKE + W_DECKE_SH + ';transition:top .07s,bottom .07s}' +
    '.ag-glas .ag-tile>span,.ag-glas .ag-tile>svg{top:calc(var(--th,46px)*-.035)}' +
    /* Zahlen wie Spielzeug-Ziffern: runde, dicke Spielschrift, weiß, mit Kontur in der dunklen Farbe des Würfels und Schatten nach unten */
    '.ag-glas .ag-tile>span,.ag-glas .ag-chip>span{color:#fff;font-family:"SpielSchrift",ui-rounded,"Nunito",system-ui,sans-serif;font-weight:400;letter-spacing:.3px;' + W_ZIFFER + '}' +
    '.ag-glas .ag-tile.ag-front{scale:1.04;translate:0 -3px;box-shadow:' + W_SH_HOCH + '}' +
    '.ag-glas .ag-tile.ag-front::before{left:3px;right:3px;top:1px;bottom:calc(var(--th,46px)*.22);border-radius:calc(var(--th,46px)*.2)}' +
    '.ag-glas .ag-tile.ag-front>span,.ag-glas .ag-tile.ag-front>svg{top:calc(var(--th,46px)*-.105)}' +
    /* hintere Reihen nur leicht abgedunkelt – die Farbe muss erkennbar bleiben */
    /* 14.12. abends: kein Grauschleier mehr hinten – der hat Weiß wie Grau aussehen lassen. Tiefe kommt nur noch über Höhe und Schatten. */
    '.ag-glas .ag-tile:not(.ag-front)::after{opacity:0}' +
    '.ag-glas .ag-tile.ag-front:active{transform:scale(.97);translate:0 4px;box-shadow:' + W_SH + '}' +
    '.ag-glas .ag-tile.ag-front:active::before{top:3px;bottom:3px}' +
    '.ag-glas .ag-tile.ag-front:active>span,.ag-glas .ag-tile.ag-front:active>svg{top:0}' +
    /* verdeckte Würfel: Perlmutt mit feinen Streifen und eingeprägtem „?“ */
    '.ag-glas .ag-tile.ag-hid{--cl:#f6f2ff;--c:#d3c9f1;--cd:#9d91cf;--cx:#5f5396;--ct:#5d4f9c;--cs:rgba(255,255,255,.75);' + W_WAND + 'color:var(--ct)}' +
    '.ag-glas .ag-tile.ag-hid::before{background:repeating-linear-gradient(45deg,rgba(255,255,255,.22) 0 3px,rgba(255,255,255,0) 3px 8px),' +
      'linear-gradient(rgba(255,255,255,.16),rgba(255,255,255,0) 50%,rgba(0,0,0,.06)),var(--c)}' +
    /* Schacht-Würfel: Stahlring statt Weißring */
    '.ag-glas .ag-tile.ag-lid{box-shadow:0 0 0 3px #b9c0c8,0 0 0 4px #5f656c,' + W_SH + '}' +
    '.ag-glas .ag-tile.ag-lid.ag-front{box-shadow:0 0 0 3px #b9c0c8,0 0 0 4px #5f656c,' + W_SH_HOCH + '}' +
    /* Werkzeug-Würfel: schmale Goldkante (kein Leuchten) – man sieht trotzdem: etwas Besonderes */
    '.ag-glas .ag-tile.ag-wz{box-shadow:0 0 0 2px #ffd965,' + W_SH + '}' +
    '.ag-glas .ag-tile.ag-wz.ag-front{box-shadow:0 0 0 2px #ffd965,' + W_SH_HOCH + '}' +
    /* Plätze = Goldsockel: polierter Goldring (Licht läuft rundherum), dunkle Samtmulde, darunter sichtbar der Sockel */
    /* 14.12. ~17:45 sein Wunsch „Sockel kleiner, die goldenen Ringe sind hässlich“: schlichte, kleinere Mulden, ins Glas gedrückt */
    /* … und danach „na so klein und unscheinbar auch nicht“: 50 groß, eine richtige Schale aus Milchglas – heller Rand mit Lichtkante,
       dunkle Mulde mit innerem Ring, darunter eine Lippe und ein Schatten. Ohne Gold. */
    '.ag-glas .ag-slots{height:58px;gap:9px}' +
    '.ag-glas .ag-slot{flex:0 1 50px;border-radius:50%;' +
      'background:radial-gradient(circle,rgba(8,4,20,.62) 0,rgba(8,4,20,.5) 52%,rgba(255,255,255,.3) 56%,rgba(255,255,255,.16) 70%,rgba(255,255,255,.26) 100%);' +
      'box-shadow:inset 0 1.5px 0 rgba(255,255,255,.7),inset 0 -2px 3px rgba(0,0,0,.25),0 0 0 1px rgba(255,255,255,.22),0 3px 0 rgba(255,255,255,.14),0 4px 0 rgba(0,0,0,.22),0 9px 14px rgba(4,2,12,.4)}' +
    '.ag-glas .ag-slot::before{display:block;content:"";position:absolute;inset:22%;border-radius:50%;pointer-events:none;box-shadow:inset 0 3px 5px rgba(0,0,0,.6),0 1px 0 rgba(255,255,255,.3)}' +
    /* der Stein auf dem Sockel: dicke Glanz-Münze mit Kante, Glanzkappe und Licht von unten */
    '.ag-glas .ag-chip{inset:3px 3px 4px;font-size:21px;border-radius:50%;font-weight:900;color:var(--ct);text-shadow:0 1.5px 0 var(--cs),0 0 5px var(--cs);' +
      /* gleiche Farbe wie der Würfel (fast reine Bildfarbe), nur sanft gewölbt – kein Glanzfleck */
      'background:radial-gradient(circle at 50% 35%,rgba(255,255,255,.06),rgba(255,255,255,0) 55%),radial-gradient(circle at 50% 45%,var(--c) 80%,var(--cd) 100%);' +
      'box-shadow:inset 0 1.5px 0 rgba(255,255,255,.5),inset 0 -2px 3px rgba(0,0,0,.18),0 0 0 1px var(--cx),0 3px 0 0 var(--cd),0 3px 0 1px var(--cx),0 7px 8px rgba(0,0,0,.5)}' +
    '.ag-glas .ag-chip>span{position:relative;top:-1px}' +
    '.ag-glas .ag-many .ag-chip{font-size:17px}' +
    '.ag-glas .ag-chip.ag-c3{font-size:15px}' +
    /* Landen: plumpst auf den Sockel, federt, ein Goldring blitzt einmal auf (nur beim Ankommen, keine Dauer-Bewegung) */
    '.ag-glas .ag-chip.ag-in{animation:agPlopp .36s .13s ease-out backwards}' +
    '@keyframes agPlopp{0%{transform:translateY(-18px) scale(.55);opacity:0}45%{transform:translateY(0) scale(1.14,.86);opacity:1}72%{transform:scale(.95,1.06)}100%{transform:none}}' +
    '.ag-glas .ag-chip.ag-in::after{content:"";position:absolute;inset:-6px;border-radius:50%;border:2px solid rgba(255,255,255,.85);box-shadow:0 0 10px rgba(255,255,255,.6);pointer-events:none;opacity:0;animation:agRing .5s .28s ease-out}' +
    '@keyframes agRing{0%{opacity:1;transform:scale(.82)}100%{opacity:0;transform:scale(1.38)}}' +
    '@media (prefers-reduced-motion:reduce){.ag-glas .ag-chip.ag-in{animation:none}.ag-glas .ag-chip.ag-in::after{animation:none}}' +
    /* ===== 14.12. abends: Gewinn-Fenster ganz neu (sein Wunsch „das ist noch im alten Design – komplett neu“) =====
       dunkles Glas mit Goldkante wie die Kopfleiste, oben ein Goldband mit Schwalbenschwänzen, drei facettierte Goldsterne vor
       einem Strahlenkranz, Museums-Schild mit Nieten, Glas-Knöpfe und ein dicker grüner „Weiter“-Knopf. Die Texte bleiben gleich. */
    '.ag-glas .ag-ov.ag-ovwin{background:linear-gradient(180deg,rgba(10,6,24,0) 0%,rgba(10,6,24,.12) 32%,rgba(10,6,24,.74) 62%)}' +
    '.ag-glas .ag-ov.ag-ovwin .ag-card{position:relative;overflow:visible;max-width:360px;margin-top:30px;padding:40px 16px 16px;border:0;border-radius:28px;color:#fff;' +
      'background:radial-gradient(ellipse 85% 48% at 50% 0%,rgba(255,206,110,.3),rgba(255,206,110,0) 72%),linear-gradient(rgba(255,255,255,.15),rgba(255,255,255,.03) 36%,rgba(0,0,0,.14)),#261a47;' +
      'box-shadow:inset 0 0 0 1.5px rgba(255,226,140,.9),inset 0 0 0 3.5px rgba(30,14,0,.35),inset 0 0 0 4.5px rgba(255,226,140,.28),0 0 0 1px rgba(90,55,5,.7),0 28px 54px rgba(4,2,14,.62),0 0 70px rgba(255,206,110,.2)}' +
    '.ag-glas .ag-ov.ag-ovwin .ag-card h2{position:absolute;top:-27px;left:0;right:0;width:fit-content;max-width:calc(100% - 40px);margin:0 auto;padding:9px 30px 12px;border:0;border-radius:14px;' +
      'font-family:"SpielSchrift",ui-rounded,"Nunito",system-ui,sans-serif;font-weight:400;font-size:31px;line-height:1;letter-spacing:.5px;white-space:nowrap;color:#fff;' +
      'text-shadow:2px 0 0 #8a4a00,-2px 0 0 #8a4a00,0 2px 0 #8a4a00,0 -2px 0 #8a4a00,1.4px 1.4px 0 #8a4a00,-1.4px 1.4px 0 #8a4a00,1.4px -1.4px 0 #8a4a00,-1.4px -1.4px 0 #8a4a00,0 4px 0 #6a3600,0 6px 6px rgba(0,0,0,.3);' +
      'background:linear-gradient(rgba(255,255,255,.55),rgba(255,255,255,0) 48%),linear-gradient(#ffe48a,#f8bb2e 58%,#e39417);' +
      'box-shadow:inset 0 2px 0 rgba(255,251,226,.95),inset 0 -3px 0 rgba(150,80,0,.32),0 0 0 1.5px #8a5410,0 5px 0 #8a5410,0 14px 22px rgba(30,15,0,.5);animation:agBand .5s cubic-bezier(.2,1.5,.4,1) backwards}' +
    '.ag-glas .ag-ov.ag-ovwin .ag-card h2::before,.ag-glas .ag-ov.ag-ovwin .ag-card h2::after{content:"";position:absolute;z-index:-1;top:13px;width:34px;height:calc(100% - 4px);' +
      'background:linear-gradient(#e7a428,#b8700e);box-shadow:inset 0 2px 0 rgba(255,236,170,.6)}' +
    '.ag-glas .ag-ov.ag-ovwin .ag-card h2::before{left:-24px;clip-path:polygon(0 0,100% 0,100% 100%,0 100%,30% 50%)}' +
    '.ag-glas .ag-ov.ag-ovwin .ag-card h2::after{right:-24px;clip-path:polygon(0 0,100% 0,70% 50%,100% 100%,0 100%)}' +
    '@keyframes agBand{0%{opacity:0;transform:scale(.4)}100%{opacity:1;transform:none}}' +
    /* Sterne: der mittlere größer und höher, hinter ihnen ein stiller Strahlenkranz */
    '.ag-glas .ag-ov.ag-ovwin .ag-stars{position:relative;display:flex;justify-content:center;align-items:flex-end;gap:2px;height:84px;margin:0 0 6px;font-size:0;letter-spacing:0}' +
    '.ag-glas .ag-ov.ag-ovwin .ag-stars::before{content:"";position:absolute;z-index:-1;left:50%;top:52%;width:300px;height:300px;margin:-150px 0 0 -150px;border-radius:50%;pointer-events:none;' +
      'background:radial-gradient(circle,rgba(255,226,140,.42),rgba(255,226,140,0) 34%),repeating-conic-gradient(rgba(255,228,150,.2) 0 8deg,rgba(255,228,150,0) 8deg 20deg);' +
      '-webkit-mask:radial-gradient(circle,#000 16%,rgba(0,0,0,0) 62%);mask:radial-gradient(circle,#000 16%,rgba(0,0,0,0) 62%);animation:agStrahl 1s .2s ease-out backwards}' +
    '@keyframes agStrahl{0%{opacity:0;transform:scale(.5) rotate(-25deg)}100%{opacity:1;transform:none}}' +
    '.ag-glas .ag-ov.ag-ovwin .ag-stars b{display:block;width:62px;height:62px;color:inherit;-webkit-text-stroke:0;text-shadow:none;transform:rotate(-12deg);' +
      'filter:drop-shadow(0 5px 6px rgba(40,18,0,.45)) drop-shadow(0 0 10px rgba(255,206,90,.45));animation:agStern .55s .3s cubic-bezier(.2,1.6,.4,1) backwards}' +
    '.ag-glas .ag-ov.ag-ovwin .ag-stars b:nth-child(2){width:82px;height:82px;margin-bottom:12px;transform:none;animation-delay:.5s}' +
    '.ag-glas .ag-ov.ag-ovwin .ag-stars b:nth-child(3){transform:rotate(12deg);animation-delay:.7s}' +
    '.ag-glas .ag-ov.ag-ovwin .ag-stars b svg{display:block;width:100%;height:100%}' +
    '@keyframes agStern{0%{opacity:0;scale:.2;rotate:-70deg}70%{opacity:1;scale:1.18;rotate:6deg}100%{scale:1;rotate:0deg}}' +
    /* Museums-Schild mit zwei Nieten */
    '.ag-glas .ag-ov.ag-ovwin .ag-schild{position:relative;margin:0 0 8px;padding:6px 26px 7px;border-radius:9px;color:#43260a;font-size:17px;' +
      'background:linear-gradient(rgba(255,255,255,.5),rgba(255,255,255,0) 46%),linear-gradient(#f7e2a0,#ddb457 55%,#c0943a);' +
      'box-shadow:inset 0 1px 0 #fffbe6,inset 0 -2px 0 rgba(100,60,8,.35),0 0 0 1px #7a5212,0 3px 0 #7a5212,0 8px 14px rgba(0,0,0,.4)}' +
    '.ag-glas .ag-ov.ag-ovwin .ag-schild::before,.ag-glas .ag-ov.ag-ovwin .ag-schild::after{content:"";position:absolute;top:50%;width:7px;height:7px;margin-top:-3.5px;border-radius:50%;' +
      'background:radial-gradient(circle at 35% 30%,#fff8d8,#b88a2c 60%,#6e4a10);box-shadow:0 1px 0 rgba(255,255,255,.5)}' +
    '.ag-glas .ag-ov.ag-ovwin .ag-schild::before{left:9px}.ag-glas .ag-ov.ag-ovwin .ag-schild::after{right:9px}' +
    '.ag-glas .ag-ov.ag-ovwin .ag-card p{margin:2px 0 10px;color:rgba(255,255,255,.94);font-size:15px;' + G_TXT + '}' +
    '.ag-glas .ag-ov.ag-ovwin .ag-medal{margin:0 0 12px;padding:6px 16px;border-radius:999px;color:#ffe7a0;border:1.5px solid #f1cd6a;font-weight:800;' +
      'background:linear-gradient(rgba(255,255,255,.16),rgba(255,255,255,.02)),rgba(255,196,70,.16);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 0 16px rgba(255,200,80,.25);' + G_TXT + '}' +
    /* Knöpfe: Merken/Nochmal aus Glas wie oben, Weiter als dicker grüner Bonbon-Knopf */
    '.ag-glas .ag-ov.ag-ovwin .ag-row{gap:10px;margin-bottom:12px}' +
    '.ag-glas .ag-ov.ag-ovwin .ag-b2{min-height:50px;color:#fff;border:1px solid rgba(255,255,255,.4);border-radius:16px;font-weight:800;' + G_TXT + ';' +
      'background:linear-gradient(160deg,rgba(255,255,255,.3),rgba(255,255,255,.08) 48%,rgba(255,255,255,.02) 52%,rgba(255,255,255,.1)),rgba(255,255,255,.06);' +
      'box-shadow:inset 0 1px 0 rgba(255,255,255,.6),inset 0 -2px 0 rgba(0,0,0,.2),0 3px 0 rgba(6,3,18,.55),0 8px 14px rgba(4,2,12,.35)}' +
    '.ag-glas .ag-ov.ag-ovwin .ag-b2:active{transform:translateY(2px);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 1px 0 rgba(6,3,18,.55),0 3px 6px rgba(4,2,12,.3)}' +
    '.ag-glas .ag-ov.ag-ovwin .ag-b1{position:relative;overflow:hidden;width:100%;min-height:60px;border-radius:20px;font-family:"SpielSchrift",ui-rounded,"Nunito",system-ui,sans-serif;font-weight:400;font-size:27px;letter-spacing:.5px;' +
      'text-shadow:1.6px 0 0 #137036,-1.6px 0 0 #137036,0 1.6px 0 #137036,0 -1.6px 0 #137036,1.1px 1.1px 0 #137036,-1.1px 1.1px 0 #137036,1.1px -1.1px 0 #137036,-1.1px -1.1px 0 #137036,0 3px 0 #0d5528;' +
      'background:linear-gradient(rgba(255,255,255,.42),rgba(255,255,255,0) 50%),linear-gradient(#6fe68d,#30b85d 55%,#1f9549);' +
      'box-shadow:inset 0 2px 0 rgba(255,255,255,.7),inset 0 -3px 0 rgba(0,60,20,.25),0 0 0 1.5px #136a33,0 5px 0 #136a33,0 14px 24px rgba(10,90,40,.42)}' +
    '.ag-glas .ag-ov.ag-ovwin .ag-b1:active{transform:translateY(4px);box-shadow:inset 0 2px 0 rgba(255,255,255,.7),0 0 0 1.5px #136a33,0 1px 0 #136a33,0 4px 8px rgba(10,90,40,.35)}' +
    '.ag-glas .ag-ov.ag-ovwin .ag-b1::after{content:"";position:absolute;top:0;bottom:0;left:-40%;width:30%;pointer-events:none;transform:skewX(-20deg);' +
      'background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.55),rgba(255,255,255,0));animation:agGlanz 1.1s 1.3s ease-in-out backwards}' +
    '@keyframes agGlanz{0%{left:-40%}100%{left:120%}}' +
    '@media (max-height:700px){.ag-glas .ag-ov.ag-ovwin .ag-card{padding-top:34px;padding-bottom:12px}.ag-glas .ag-ov.ag-ovwin .ag-stars{height:66px;margin-bottom:4px}' +
      '.ag-glas .ag-ov.ag-ovwin .ag-stars b{width:50px;height:50px}.ag-glas .ag-ov.ag-ovwin .ag-stars b:nth-child(2){width:64px;height:64px;margin-bottom:8px}' +
      '.ag-glas .ag-ov.ag-ovwin .ag-card h2{font-size:26px;top:-23px}.ag-glas .ag-ov.ag-ovwin .ag-card p{font-size:13.5px;margin-bottom:7px}' +
      '.ag-glas .ag-ov.ag-ovwin .ag-medal{margin-bottom:8px;padding:4px 12px}.ag-glas .ag-ov.ag-ovwin .ag-b1{min-height:54px;font-size:24px}.ag-glas .ag-ov.ag-ovwin .ag-b2{min-height:46px}}' +
    '@media (prefers-reduced-motion:reduce){.ag-glas .ag-ov.ag-ovwin .ag-card h2,.ag-glas .ag-ov.ag-ovwin .ag-stars::before,.ag-glas .ag-ov.ag-ovwin .ag-stars b,.ag-glas .ag-ov.ag-ovwin .ag-b1::after{animation:none}}';
  /* ===== 15.12.2026 seine drei Wünsche ===== */
  var CSS_TURBO =
    /* 1) Vorschau: die Joker liegen um --vor über dem unteren Rand der Würfel – darunter schaut die nächste Reihe halb durchsichtig hervor */
    '.ag-glas .ag-queues{-webkit-mask-image:none;mask-image:none}' +
    /* z-index 9: über den hinteren Würfeln (calc(10 - Reihe), Vorschau-Reihe also höchstens 9 → gleich hoch, die Joker kommen später = obenauf),
       unter dem vordersten Würfel (10) und gleich hoch wie das Auswahl-Kärtchen .ag-pick (das steht im Aufbau weiter hinten = obenauf) */
    '.ag-glas .ag-jokers{position:relative;z-index:9;margin-top:calc(4px - var(--vor,0px))}' +
    '.ag-glas .ag-col{gap:var(--rg,13px)}' +
    '.ag-glas .ag-up .ag-tile{animation:agUp3 .17s ease-out}' +
    '@keyframes agUp3{from{transform:translateY(calc(var(--th,46px) + var(--rg,13px)))}to{transform:none}}' +
    /* die Vorschau-Reihe: halb durchsichtig, läuft nach unten unter den Jokern aus; die Zahl sitzt klein oben im sichtbaren Teil */
    '.ag-glas .ag-tile.ag-vor{opacity:.62;pointer-events:none;-webkit-mask-image:linear-gradient(#000 38%,rgba(0,0,0,.35) 62%,transparent 85%);mask-image:linear-gradient(#000 38%,rgba(0,0,0,.35) 62%,transparent 85%)}' +
    '.ag-glas .ag-tile.ag-vor>span,.ag-glas .ag-tile.ag-vor>svg{top:calc(var(--th,46px)*-.26);font-size:.7em}' +
    '.ag-glas .ag-tile.ag-vor>svg{scale:.7}' +
    /* 2) leere Reihe: Breite weich auf 0, der Abstand daneben verschwindet mit (−6 links und rechts = die 12 Lücke) → der Rest rückt zur Mitte */
    '.ag-glas .ag-col{transition:flex-basis .38s cubic-bezier(.3,.8,.3,1),margin .38s cubic-bezier(.3,.8,.3,1),opacity .2s}' +
    '.ag-glas .ag-col.ag-leer{flex-basis:0;margin:0 -6px;opacity:0}' +
    /* 3) Turbo-Knöpfe wie der Startknopf im Sportwagen: Chrom-Gold-Ring, schwarzes Glas, Symbol und Innenring leuchten in der Joker-Farbe */
    '.ag-glas .ag-j-undo{--ja:#ffc94a;--jg:rgba(255,186,40,.55)}' +
    '.ag-glas .ag-j-slot{--ja:#52f0a2;--jg:rgba(40,226,140,.5)}' +
    '.ag-glas .ag-j-mix{--ja:#55d9ff;--jg:rgba(40,196,255,.55)}' +
    '.ag-glas .ag-j-bomb{--ja:#ff6b47;--jg:rgba(255,78,48,.6)}' +
    '.ag-glas .ag-j-ufo{--ja:#c48fff;--jg:rgba(168,108,255,.6)}' +
    '.ag-glas .ag-jok{gap:5px;min-height:74px}' +
    '.ag-glas .ag-jok .ag-jic{width:56px;height:56px;border:0;border-radius:50%;color:#fff;' +
      'background:conic-gradient(from 200deg,#fff7dc,#d8b25c 12%,#7a5418 25%,#e9cf8c 38%,#fffaf0 50%,#c39a45 63%,#5e3f0c 76%,#dcbb6e 88%,#fff7dc);' +
      'box-shadow:0 0 0 1px rgba(20,12,2,.75),0 4px 0 #2b1d06,0 5px 0 1px rgba(0,0,0,.3),0 12px 18px rgba(0,0,0,.55);transition:transform .08s,box-shadow .08s}' +
    '.ag-glas .ag-jok .ag-jic::before{content:"";position:absolute;left:4px;right:4px;top:4px;bottom:4px;height:auto;border-radius:50%;pointer-events:none;' +
      'background:radial-gradient(70% 42% at 50% 104%,var(--jg),rgba(0,0,0,0) 72%),radial-gradient(circle at 50% 36%,#2e2942,#140f20 60%,#07050c);' +
      'box-shadow:inset 0 0 0 1.5px var(--ja),inset 0 0 11px var(--jg),inset 0 3px 5px rgba(0,0,0,.75)}' +
    /* Glanz: schmale Sichel oben am Glas (kein milchiger Fleck über dem Symbol) */
    '.ag-glas .ag-jok .ag-jic::after{content:"";position:absolute;left:7px;right:7px;top:6px;height:44%;border-radius:50%;pointer-events:none;z-index:2;' +
      'background:radial-gradient(120% 120% at 50% 118%,rgba(255,255,255,0) 66%,rgba(255,255,255,.34) 69%,rgba(255,255,255,.05) 100%)}' +
    '.ag-glas .ag-jok .ag-jic>svg{position:relative;z-index:1;width:28px;height:28px;filter:drop-shadow(0 0 1.5px var(--ja)) drop-shadow(0 0 7px var(--jg))}' +
    '.ag-glas .ag-jok:active .ag-jic{transform:translateY(3px);box-shadow:0 0 0 1px rgba(20,12,2,.75),0 1px 0 #2b1d06,0 4px 8px rgba(0,0,0,.5)}' +
    '.ag-glas .ag-jok:active .ag-jic::before,.ag-glas .ag-act .ag-jic::before{box-shadow:inset 0 0 0 2px var(--ja),inset 0 0 18px var(--jg),inset 0 3px 5px rgba(0,0,0,.75)}' +
    '.ag-glas .ag-act .ag-jic{box-shadow:0 0 0 2px var(--ja),0 0 0 4px rgba(10,6,20,.85),0 0 20px 6px var(--jg),0 4px 0 #2b1d06,0 12px 18px rgba(0,0,0,.55)}' +
    /* ∞ als schmales schwarzes Schildchen mit Goldkante statt rotem Bonbon */
    '.ag-glas .ag-jok .ag-inf{right:-6px;top:-5px;z-index:3;min-width:25px;height:16px;padding:0 4px;border:1px solid #e9c873;border-radius:9px;color:#ffd966;' +
      'background:linear-gradient(#2c2440,#0c0914);box-shadow:0 0 0 1px rgba(0,0,0,.5),0 2px 4px rgba(0,0,0,.55)}' +
    '.ag-glas .ag-jok .ag-inf svg{width:15px;height:8px}' +
    /* Name klein, in Großbuchstaben, auf dunklem Glas mit Goldhauch */
    '.ag-glas .ag-jokers .ag-jl{padding:2px 7px 3px;border-radius:7px;font-size:10.5px;font-weight:800;letter-spacing:.7px;text-transform:uppercase;color:#f6e7bf;' +
      'background:rgba(8,6,16,.7);box-shadow:inset 0 0 0 1px rgba(233,200,115,.35);text-shadow:0 1px 1px rgba(0,0,0,.7)}' +
    '@media (max-width:359px){.ag-glas .ag-jok .ag-jic{width:50px;height:50px}.ag-glas .ag-jok .ag-jic>svg{width:25px;height:25px}.ag-glas .ag-jokers .ag-jl{letter-spacing:.3px;padding:2px 5px 3px}}' +
    '@media (prefers-reduced-motion:reduce){.ag-glas .ag-col{transition:none}}';
  function addStyle() {
    if (document.getElementById('ag-style')) return;
    /* 14.12. abends: die runde Spielschrift (eingebettet im gemeinsamen Startbildschirm) auch für die Zahlen auf den Würfeln */
    if (window.SpielStartbild && SpielStartbild.schriftLaden) try { SpielStartbild.schriftLaden(); } catch (e) {}
    var st = document.createElement('style');
    st.id = 'ag-style';
    st.appendChild(document.createTextNode(CSS + AgStufe2.css + CSS_OPTIK + CSS_HEIM + CSS_GLAS + CSS_TURBO));   /* Stufe 2: Kacheln mit dickerer Kante, Kugeln mit Reflex */
    (document.head || document.documentElement).appendChild(st);
  }
  function start(container, opts) {
    opts = opts || {};
    addStyle();

/* 09.12. abends: Handy/Tablet (hohe Bildschirmdichte) bekommt kräftigere Fugen im Bild – am PC sah es schon gut aus */
function FUGE_HANDY() { return (typeof dpr === 'number' ? dpr : (window.devicePixelRatio || 1)) >= 1.5; }
/* ================= Aussehen: Picknick-Ameisen ================= */
var TH = {
  id: 'picknick', framePad: 10, order: [0, 1, 6, 3, 4, 7, 11, 12, 13, 5, 9, 10, 2, 8], inkDark: '#4a2c1a', neutral: '#6b4630',
  boomRing: '#e2483d', smoke: 'rgba(120,90,70,.8)',
  confetti: ['#e2483d', '#f7c93a', '#6dbb4c', '#3f7fd6', '#f58fb0', '#fffaf0', '#f08a2c'],
  pal: { c: '#7cc4ea', g: '#6dbb4c', d: '#3f8f3a', n: '#8a5230', t: '#e9b274', w: '#fffdf7', k: '#43302c', p: '#f58fb0', r: '#e2483d',
    y: '#f7c93a', o: '#f08a2c', B: '#34509a', b: '#3f7fd6', s: '#9aa3ad', v: '#a48be0' },
  ufo: { dome: 'rgba(150,215,240,.75)', pilot: '#6dbb4c', body1: '#fff3dc', body2: '#e2483d', rim: '#7a2a22', light: '#f7c93a', lightOff: '#a8563f', add: false },
  /* 08.12.: Bild-Klötzchen flach und scharf (sein Wunsch): eine Farbe, keine Lichter und Schatten, nur eine schmale Fuge
     (ganze Bildpunkte rechts/unten, damit nichts verwischt), leicht abgerundete Ecken */
  /* 08.12. abends (sein Wunsch „schöner, helle Klötzchen erkennt man nicht“): die Fuge zeigt nicht mehr den hellen Tisch,
     sondern eine etwas dunklere Spur der eigenen Farbe – so wirkt das Bild ruhig statt gesprenkelt. Helle Farben (Weiß, Creme)
     bekommen rundum einen sichtbaren Rand, damit man sie nicht mit schon weggefressenen Feldern verwechselt. */
  block: function (ctx, s, col) {
    /* Grafik-Stufe 2: auf Wunsch „plastisch“ (Schalter unter ☰ Mehr, von Haus aus aus – flach war sein ausdrücklicher Wunsch) */
    if (S.plast) { AgStufe2.blockPlastisch(ctx, s, col); return; }
    var hd = FUGE_HANDY(), g = s >= 10 ? Math.max(1, Math.round(s * 0.06)) : (s >= 6 ? 1 : 0), L = lum(col.m), lt = L > 0.8, o = lt ? Math.max(1, Math.round(s * 0.05)) : 0, w, r;
    if (hd && s >= 6) g = Math.max(g, Math.min(Math.round(dpr * 0.75), Math.round(s * 0.14)));   /* 09.12. abends: am Handy kräftigere Fuge (siehe blockV) */
    w = s - g - o; r = w >= 14 ? w * 0.14 : 0;
    ctx.fillStyle = mix(col.m, 0, hd ? (lt ? 0.36 : 0.32) : (lt ? 0.24 : 0.16)); ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = col.m;
    if (r >= 2) { rr(ctx, o, o, w, w, r); ctx.fill(); } else ctx.fillRect(o, o, w, w);
  },
  /* 08.12. Nachtschicht (sein Wunsch „realistischer, Pixelverbindungen“): Klötzchen gleicher Farbe wachsen zu einer Fläche
     zusammen – innen nur eine hauchfeine Fuge, außen am Rand der Farbfläche eine dunkle Kante, oben/links ein Lichtsaum,
     unten/rechts ein Schattensaum, freie Ecken abgerundet. m = Nachbarn gleicher Farbe (1 oben, 2 rechts, 4 unten, 8 links). */
  /* rc = welche Ecken rund werden (1 oben links, 2 oben rechts, 4 unten rechts, 8 unten links) – eine Ecke bleibt eckig,
     wenn schräg daneben dieselbe Farbe liegt, damit schräge Linien (Umrisse) zusammenhängend wirken statt wie Perlen */
  blockV: function (ctx, s, col, m, rc) {
    var N = m & 1, E = m & 2, D = m & 4, W = m & 8, L = lum(col.m), lt = L > 0.78, dk = L < 0.25;
    /* 09.12. (sein Wunsch „Pixel etwas erkennbarer, die zarte Linie nur leicht dicker oder dunkler – kein Licht-Schatten-Gedöns“):
       Fuge f von 3,5 % auf 7 % der Klötzchen-Breite und gut doppelt so dunkel (siehe unten) */
    /* 09.12. abends (sein Wunsch „am PC ok, am Handy zwei Stufen dunkler, man sieht die Raster nicht gut“): am Handy/Tablet ist ein
       Klötzchen nur ~15 feine Bildpunkte breit – eine Fuge von 1 Punkt verschwindet dort. Ab 1,5-facher Bildschirmdichte
       ist die Fuge deshalb mindestens 2 Punkte breit (bei winzigen Klötzchen höchstens 14 %) und deutlich dunkler. Der PC bleibt wie er war. */
    var hd = FUGE_HANDY(), f = Math.max(1, Math.round(s * 0.07), hd ? Math.min(Math.round(dpr * 0.75), Math.round(s * 0.14)) : 0);
    var o = Math.max(1, Math.round(s * (lt ? 0.07 : 0.055))), e = Math.max(1, Math.round(s * 0.1)), R = s * 0.27;
    var x0 = W ? 0 : o, y0 = N ? 0 : o, x1 = s - (E ? 0 : o), y1 = s - (D ? 0 : o);
    if (rc === undefined) rc = ((!N && !W) ? 1 : 0) | ((!N && !E) ? 2 : 0) | ((!D && !E) ? 4 : 0) | ((!D && !W) ? 8 : 0);
    function pfad(ax, ay, bx, by, rad) {
      var tl = (rc & 1) ? rad : 0, tr = (rc & 2) ? rad : 0, br = (rc & 4) ? rad : 0, bl = (rc & 8) ? rad : 0;
      ctx.beginPath(); ctx.moveTo(ax + tl, ay);
      ctx.lineTo(bx - tr, ay); if (tr) ctx.arcTo(bx, ay, bx, ay + tr, tr);
      ctx.lineTo(bx, by - br); if (br) ctx.arcTo(bx, by, bx - br, by, br);
      ctx.lineTo(ax + bl, by); if (bl) ctx.arcTo(ax, by, ax, by - bl, bl);
      ctx.lineTo(ax, ay + tl); if (tl) ctx.arcTo(ax, ay, ax + tl, ay, tl);
      ctx.closePath();
    }
    /* Außenkante (dunkel), dann die Fläche */
    pfad(0, 0, s, s, R); ctx.fillStyle = mix(col.m, 0, lt ? 0.42 : (dk ? 0.5 : 0.34)); ctx.fill();
    ctx.save(); pfad(x0, y0, x1, y1, Math.max(0, R - o)); ctx.clip();
    ctx.fillStyle = col.m; ctx.fillRect(0, 0, s, s);
    /* sanfter Glanz von oben über die ganze Fläche ist zu unruhig – nur an den Rändern der Farbfläche: Licht oben/links, Schatten unten/rechts */
    if (!N) { ctx.fillStyle = mix(col.m, 255, dk ? 0.3 : 0.38); ctx.fillRect(0, y0, s, e); }
    if (!W) { ctx.fillStyle = mix(col.m, 255, dk ? 0.16 : 0.2); ctx.fillRect(x0, 0, e, s); }
    if (!D) { ctx.fillStyle = mix(col.m, 0, lt ? 0.16 : 0.2); ctx.fillRect(0, y1 - e, s, e); }
    if (!E) { ctx.fillStyle = mix(col.m, 0, lt ? 0.1 : 0.13); ctx.fillRect(x1 - e, 0, e, s); }
    /* feine Fuge zum Nachbarn gleicher Farbe (nur oben und links, so wird jede Fuge einmal gemalt) */
    ctx.fillStyle = mix(col.m, 0, hd ? (lt ? 0.3 : (dk ? 0.5 : 0.38)) : (lt ? 0.16 : 0.2));
    if (N) ctx.fillRect(0, 0, s, f);
    if (W) ctx.fillRect(0, 0, f, s);
    /* kleiner Glanzpunkt in der Ecke oben links einer Fläche */
    if (!N && !W && s >= 10) { ctx.fillStyle = 'rgba(255,255,255,' + (dk ? 0.35 : 0.55) + ')'; ctx.beginPath(); ctx.arc(x0 + e * 1.6, y0 + e * 1.5, Math.max(0.8, s * 0.055), 0, TAU); ctx.fill(); }
    ctx.restore();
  },
  /* „?“-Felder im verbundenen Stil: eine zusammenhängende Pappdeckel-Fläche, in jedem Feld ein eingeprägtes Fragezeichen */
  qblockV: function (ctx, s, m, rc) {
    TH.blockV(ctx, s, { m: '#d5ba8b' }, m, rc);
    ctx.font = '900 ' + Math.round(s * 0.62) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,250,235,.6)'; ctx.fillText('?', s / 2 + Math.max(1, s * 0.04), s * 0.56 + Math.max(1, s * 0.04));
    ctx.fillStyle = 'rgba(112,78,40,.78)'; ctx.fillText('?', s / 2, s * 0.56);
  },
  /* 14.12. (sein Wunsch „viel mehr 3D und schöner“): „3D-Mosaik“. Die Oberseite bleibt eine ruhige, flache Farbe (das Bild bleibt
     gut lesbar, sein Wunsch vom 08.12.), aber jede Farbfläche ist ein dicker Stein: wo darunter frei ist (Bildrand oder schon
     gefressen), sieht man seine Vorderkante; die Kanten sind weich gerundet. fd = unten frei. In Löchern liegt Schatten (lochSchatten). */
  blockD: function (ctx, s, col, m, rc, fd) {
    var N = m & 1, E = m & 2, D = m & 4, W = m & 8, L = lum(col.m), lt = L > 0.78, dk = L < 0.22, g;
    var hd = FUGE_HANDY(), f = Math.max(1, Math.round(s * 0.06), hd ? Math.min(Math.round(dpr * 0.75), Math.round(s * 0.12)) : 0);
    if (s < 6) fd = 0;
    var o = Math.max(1, Math.round(s * (lt ? 0.06 : 0.05))), h = fd ? Math.max(1, Math.round(s * (s >= 9 ? 0.22 : 0.16))) : 0, e = Math.max(1, Math.round(s * 0.1)), R = s * 0.26;
    var x0 = W ? 0 : o, y0 = N ? 0 : o, x1 = s - (E ? 0 : o), y1 = s - (D ? 0 : (fd ? h : o)), r2 = Math.max(0, R - o);
    if (rc === undefined) rc = ((!N && !W) ? 1 : 0) | ((!N && !E) ? 2 : 0) | ((!D && !E) ? 4 : 0) | ((!D && !W) ? 8 : 0);
    function pfad(ax, ay, bx, by, rad, ec) {
      var tl = (ec & 1) ? rad : 0, tr = (ec & 2) ? rad : 0, br = (ec & 4) ? rad : 0, bl = (ec & 8) ? rad : 0;
      ctx.beginPath(); ctx.moveTo(ax + tl, ay);
      ctx.lineTo(bx - tr, ay); if (tr) ctx.arcTo(bx, ay, bx, ay + tr, tr);
      ctx.lineTo(bx, by - br); if (br) ctx.arcTo(bx, by, bx - br, by, br);
      ctx.lineTo(ax + bl, by); if (bl) ctx.arcTo(ax, by, ax, by - bl, bl);
      ctx.lineTo(ax, ay + tl); if (tl) ctx.arcTo(ax, ay, ax + tl, ay, tl);
      ctx.closePath();
    }
    /* Vorderkante des Steins (zuerst, die Oberseite liegt darüber) */
    if (fd) {
      pfad(0, Math.max(0, y1 - R), s, s, R, rc);
      g = ctx.createLinearGradient(0, y1, 0, s);
      g.addColorStop(0, mix(col.m, 0, dk ? 0.3 : (lt ? 0.3 : 0.26))); g.addColorStop(1, mix(col.m, 0, dk ? 0.55 : 0.5));
      ctx.fillStyle = g; ctx.fill();
    }
    /* Saum zu anderen Farben, dann die Oberseite */
    pfad(0, 0, s, fd ? y1 + 1 : s, R, fd ? rc & 3 : rc); ctx.fillStyle = mix(col.m, 0, lt ? 0.4 : (dk ? 0.55 : 0.34)); ctx.fill();
    ctx.save(); pfad(x0, y0, x1, y1, r2, rc); ctx.clip();
    ctx.fillStyle = col.m; ctx.fillRect(0, 0, s, s);
    if (!N) { ctx.fillStyle = mix(col.m, 255, dk ? 0.3 : 0.4); ctx.fillRect(0, y0, s, e); }
    if (!W) { ctx.fillStyle = mix(col.m, 255, dk ? 0.15 : 0.2); ctx.fillRect(x0, 0, e, s); }
    if (!D) { ctx.fillStyle = mix(col.m, 0, lt ? 0.1 : 0.14); ctx.fillRect(0, y1 - e, s, e); }
    if (!E) { ctx.fillStyle = mix(col.m, 0, lt ? 0.08 : 0.1); ctx.fillRect(x1 - e, 0, e, s); }
    ctx.fillStyle = mix(col.m, 0, hd ? (lt ? 0.3 : (dk ? 0.5 : 0.38)) : (lt ? 0.16 : 0.2));
    if (N) ctx.fillRect(0, 0, s, f);
    if (W) ctx.fillRect(0, 0, f, s);
    if (!N && !W && s >= 10) { ctx.fillStyle = 'rgba(255,255,255,' + (dk ? 0.35 : 0.6) + ')'; ctx.beginPath(); ctx.arc(x0 + e * 1.6, y0 + e * 1.5, Math.max(0.8, s * 0.055), 0, TAU); ctx.fill(); }
    ctx.restore();
  },
  qblockD: function (ctx, s, m, rc, fd) {
    TH.blockD(ctx, s, { m: '#d5ba8b' }, m, rc, fd);
    var dy = fd && s >= 6 ? -s * 0.1 : 0;
    ctx.font = '900 ' + Math.round(s * 0.58) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,250,235,.6)'; ctx.fillText('?', s / 2 + Math.max(1, s * 0.04), s * 0.56 + dy + Math.max(1, s * 0.04));
    ctx.fillStyle = 'rgba(112,78,40,.78)'; ctx.fillText('?', s / 2, s * 0.56 + dy);
  },
  /* Schatten in einem gefressenen Feld: von den Steinen darüber (kräftig) und links (zart) – so wirken die Löcher tief */
  lochSchatten: function (ctx, s, k) {
    var t = s * 0.62, g;
    if (k & 1) { g = ctx.createLinearGradient(0, 0, 0, t); g.addColorStop(0, 'rgba(45,25,8,.42)'); g.addColorStop(1, 'rgba(45,25,8,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, s, t); }
    if (k & 2) { g = ctx.createLinearGradient(0, 0, t * 0.7, 0); g.addColorStop(0, 'rgba(45,25,8,.24)'); g.addColorStop(1, 'rgba(45,25,8,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, t * 0.7, s); }
    if ((k & 4) && !(k & 3)) { g = ctx.createRadialGradient(0, 0, 0, 0, 0, t * 0.8); g.addColorStop(0, 'rgba(45,25,8,.3)'); g.addColorStop(1, 'rgba(45,25,8,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, t, t); }
  },
  qblock: function (ctx, s) {
    var p = s * 0.04, w = s - 2 * p;
    rr(ctx, p, p, w, w, s * 0.26); ctx.fillStyle = '#d9bb8c'; ctx.fill();
    ctx.strokeStyle = '#9a7648'; ctx.lineWidth = Math.max(1, s * 0.07); ctx.stroke();
    ctx.fillStyle = '#6b4a28'; ctx.font = '900 ' + Math.round(s * 0.74) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', s / 2, s * 0.54);
  },
  /* Nachtschicht 08.12.: der Boden unter dem Bild wie festes Leinen-Papier – feine Webstruktur, Fasern, leichter Schatten
     vom Rahmen an den Rändern; die Punkte fürs Raster bleiben, aber zarter (fest gesät, sieht bei jedem Aufbau gleich aus) */
  boardBg: function (ctx, W, H, s) {
    var x, y, i, n, g, sd = 97, e = Math.max(4, s * 1.3);
    function z() { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }
    ctx.fillStyle = '#fbf5e6'; ctx.fillRect(0, 0, W, H);
    rr(ctx, s * 0.8, s * 0.8, W - s * 1.6, H - s * 1.6, s * 0.5); ctx.fillStyle = '#ecdfc2'; ctx.fill();
    ctx.save(); ctx.clip();
    /* Leinen: feine Fäden quer und längs */
    for (y = 0; y < H; y += 3) { ctx.fillStyle = 'rgba(120,90,50,' + (0.025 + z() * 0.03) + ')'; ctx.fillRect(0, y, W, 1); }
    for (x = 0; x < W; x += 3) { ctx.fillStyle = 'rgba(255,255,255,' + (0.03 + z() * 0.04) + ')'; ctx.fillRect(x, 0, 1, H); }
    /* Fasern und Sprenkel */
    n = Math.round(W * H / 900);
    for (i = 0; i < n; i++) {
      x = z() * W; y = z() * H;
      ctx.fillStyle = z() < 0.5 ? 'rgba(110,75,35,.10)' : 'rgba(255,255,255,.22)';
      ctx.fillRect(x, y, 1 + z() * s * 0.25, 1);
    }
    /* Schatten vom Rahmen an allen vier Rändern */
    g = ctx.createLinearGradient(0, 0, 0, e * 1.4); g.addColorStop(0, 'rgba(80,50,20,.22)'); g.addColorStop(1, 'rgba(80,50,20,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, e * 1.4);
    g = ctx.createLinearGradient(0, H, 0, H - e); g.addColorStop(0, 'rgba(80,50,20,.12)'); g.addColorStop(1, 'rgba(80,50,20,0)'); ctx.fillStyle = g; ctx.fillRect(0, H - e, W, e);
    g = ctx.createLinearGradient(0, 0, e * 1.2, 0); g.addColorStop(0, 'rgba(80,50,20,.16)'); g.addColorStop(1, 'rgba(80,50,20,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, e * 1.2, H);
    g = ctx.createLinearGradient(W, 0, W - e, 0); g.addColorStop(0, 'rgba(80,50,20,.12)'); g.addColorStop(1, 'rgba(80,50,20,0)'); ctx.fillStyle = g; ctx.fillRect(W - e, 0, e, H);
    ctx.restore();
    ctx.fillStyle = 'rgba(150,110,60,.15)';
    for (y = 1; y < H / s - 1; y++) for (x = 1; x < W / s - 1; x++) { ctx.beginPath(); ctx.arc((x + 0.5) * s, (y + 0.5) * s, s * 0.06, 0, TAU); ctx.fill(); }
  },
  /* 08.12. nachts, Grafik-Stufe 2 (seine Wahl, gebaut von Fable): Ameise „fast wie 3D“ – drei plastische Körperglieder mit Licht von
     links oben, Reflexlicht vom Tischtuch, Beine mit Knie und echtem Dreifuß-Gang, 12 Laufbilder. Ganz klein werden Details
     weggelassen, damit sie eine Ameise bleibt. Schatten in Körperform. (Stufe 1: Entwuerfe-Ameisenspiel\stufe2\ameisen-stufe1-sicherung.js) */
  ant: function (ctx, S, col, f) { AgStufe2.ant(ctx, S, col, f, 12); },
  antShadow: function (ctx, S) { AgStufe2.antShadow(ctx, S); }
};


/* ================= Bilder: als Formen gemalt, dann aufs Klötzchen-Raster gebracht =================
   Jede Szene malt mit Kreisen, Ellipsen, Rechtecken und Vielecken (Maße 0..1) direkt ins Raster.
   So wachsen dieselben Motive von 20x15 bis 60x45 Klötzchen mit, und jedes Level sieht etwas anders aus. */
var KEYS = 'cgdntwkpryoBbsv', PG = null, GW = 0, GH = 0;
/* Stufe 3: Palette aus dem Bild-Baukasten (stufe3\bilder\palette.js), wenn er dabei ist – die 15 Grundbuchstaben bleiben gleich */
if (window.AgBild && AgBild.KEYS && AgBild.KEYS.indexOf(KEYS) === 0 && AgBild.PAL) { KEYS = AgBild.KEYS; TH.pal = AgBild.PAL; }
function pK(ch) { return KEYS.indexOf(ch) + 1; }
function pPut(x, y, ch) { if (x >= 0 && y >= 0 && x < GW && y < GH) PG[y * GW + x] = pK(ch); }
function pBg(ch) { var k = pK(ch), i; for (i = 0; i < PG.length; i++) PG[i] = k; }
function pEl(cx, cy, rx, ry, ch) {
  var x, y, u, v, k = pK(ch);
  if (rx <= 0 || ry <= 0) return;
  for (y = Math.max(0, Math.floor((cy - ry) * GH)); y <= Math.min(GH - 1, Math.ceil((cy + ry) * GH)); y++)
    for (x = Math.max(0, Math.floor((cx - rx) * GW)); x <= Math.min(GW - 1, Math.ceil((cx + rx) * GW)); x++) {
      u = ((x + 0.5) / GW - cx) / rx; v = ((y + 0.5) / GH - cy) / ry;
      if (u * u + v * v <= 1) PG[y * GW + x] = k;
    }
}
function pCi(cx, cy, r, ch) { pEl(cx, cy, r * GH / GW, r, ch); }
function pRc(x0, y0, x1, y1, ch) {
  var x, y, u, v, k = pK(ch);
  for (y = 0; y < GH; y++) { v = (y + 0.5) / GH; if (v < y0 || v > y1) continue; for (x = 0; x < GW; x++) { u = (x + 0.5) / GW; if (u >= x0 && u <= x1) PG[y * GW + x] = k; } }
}
function pPg(p, ch) {
  var x, y, u, v, i, j, n = p.length / 2, ins, k = pK(ch), xi, yi, xj, yj;
  for (y = 0; y < GH; y++) { v = (y + 0.5) / GH;
    for (x = 0; x < GW; x++) { u = (x + 0.5) / GW; ins = false;
      for (i = 0, j = n - 1; i < n; j = i++) {
        xi = p[i * 2]; yi = p[i * 2 + 1]; xj = p[j * 2]; yj = p[j * 2 + 1];
        if (((yi > v) !== (yj > v)) && (u < (xj - xi) * (v - yi) / (yj - yi) + xi)) ins = !ins;
      }
      if (ins) PG[y * GW + x] = k;
    } }
}
function pLn(x0, y0, x1, y1, ch) {
  var n = Math.ceil(Math.max(Math.abs(x1 - x0) * GW, Math.abs(y1 - y0) * GH) * 2) + 1, i, f;
  for (i = 0; i <= n; i++) { f = i / n; pPut(Math.floor((x0 + (x1 - x0) * f) * GW), Math.floor((y0 + (y1 - y0) * f) * GH), ch); }
}
function pDot(u, v, ch) { pPut(Math.floor(u * GW), Math.floor(v * GH), ch); }
function pk(r, a) { return a[Math.floor(r() * a.length)]; }
function cloud(x, y, s) { pEl(x, y, 0.09 * s, 0.045 * s, 'w'); pEl(x + 0.05 * s, y - 0.03 * s, 0.06 * s, 0.045 * s, 'w'); pEl(x - 0.05 * s, y - 0.015 * s, 0.05 * s, 0.035 * s, 'w'); }
function stars(r, n, ymax) { for (var i = 0; i < n; i++) pDot(r(), r() * ymax, r() < 0.5 ? 'y' : 'w'); }

var SCENES = [
  /* 0 Hund */
  function (r) {
    pBg(pk(r, ['c', 'c', 'v'])); pCi(0.88, 0.13, 0.09, 'y'); cloud(0.15, 0.15, 1); pRc(0, 0.82, 1, 1, 'g');
    pEl(0.5, 1.02, 0.22, 0.26, 't'); pEl(0.5, 1.04, 0.1, 0.22, 'w');
    pEl(0.23, 0.45, 0.095, 0.27, 'n'); pEl(0.77, 0.45, 0.095, 0.27, 'n');
    pCi(0.5, 0.45, 0.34, 't'); pCi(0.635, 0.37, 0.105, 'n');
    pEl(0.5, 0.36, 0.035, 0.2, 'w'); pEl(0.5, 0.6, 0.16, 0.15, 'w');
    pRc(0.34, 0.79, 0.66, 0.835, 'r'); pCi(0.5, 0.86, 0.035, 'y');
    pCi(0.37, 0.37, 0.05, 'k'); pCi(0.635, 0.37, 0.05, 'k'); pDot(0.355, 0.35, 'w'); pDot(0.62, 0.35, 'w');
    pEl(0.5, 0.53, 0.055, 0.045, 'k'); pLn(0.5, 0.57, 0.5, 0.63, 'k'); pLn(0.5, 0.63, 0.43, 0.66, 'k'); pLn(0.5, 0.63, 0.57, 0.66, 'k');
    pEl(0.5, 0.71, 0.04, 0.05, 'p');
  },
  /* 1 Heissluftballon */
  function (r) {
    var c = pk(r, [['r', 'y'], ['v', 'p'], ['b', 'w'], ['o', 'y'], ['r', 'w']]), sky = pk(r, ['c', 'c', 'p']);
    pBg(sky); pCi(0.1, 0.14, 0.08, 'y'); cloud(0.84, 0.2, 1); cloud(0.14, 0.5, 0.8);
    pEl(0.8, 1.06, 0.5, 0.22, 'd'); pEl(0.18, 1.04, 0.45, 0.2, 'g');
    pPg([0.31, 0.5, 0.69, 0.5, 0.56, 0.74, 0.44, 0.74], c[0]);
    pEl(0.5, 0.36, 0.27, 0.32, c[0]); pEl(0.5, 0.36, 0.19, 0.32, c[1]); pEl(0.5, 0.36, 0.115, 0.32, c[0]); pEl(0.5, 0.36, 0.045, 0.32, c[1]);
    pPg([0.44, 0.66, 0.56, 0.66, 0.56, 0.74, 0.44, 0.74], c[0]);
    pLn(0.45, 0.74, 0.46, 0.8, 'k'); pLn(0.55, 0.74, 0.54, 0.8, 'k');
    pRc(0.44, 0.8, 0.56, 0.89, 'n'); pRc(0.44, 0.8, 0.56, 0.82, 't');
  },
  /* 2 Leuchtturm */
  function (r) {
    var sky = pk(r, ['B', 'B', 'v']), y0, y1, i;
    function hw(y) { return 0.045 + (y - 0.3) * 0.07; }
    pBg(sky); stars(r, 5, 0.07);
    pPg([0.455, 0.215, 0, 0.11, 0, 0.3], 'y'); pPg([0.545, 0.215, 1, 0.11, 1, 0.3], 'y');
    pCi(0.83, 0.6, 0.07, 'w');
    pRc(0, 0.82, 1, 1, 'b'); pLn(0.05, 0.9, 0.2, 0.9, 'c'); pLn(0.72, 0.93, 0.9, 0.93, 'c'); pLn(0.3, 0.96, 0.45, 0.96, 'c'); pLn(0.8, 0.86, 0.95, 0.86, 'c');
    pEl(0.5, 0.86, 0.3, 0.09, 's'); pEl(0.38, 0.84, 0.12, 0.07, 's');
    pPg([0.5 - hw(0.3), 0.3, 0.5 + hw(0.3), 0.3, 0.5 + hw(0.8), 0.8, 0.5 - hw(0.8), 0.8], 'w');
    for (i = 0; i < 3; i++) { y0 = 0.3 + i * 0.2; y1 = y0 + 0.1; pPg([0.5 - hw(y0), y0, 0.5 + hw(y0), y0, 0.5 + hw(y1), y1, 0.5 - hw(y1), y1], 'r'); }
    pRc(0.42, 0.265, 0.58, 0.3, 'k'); pRc(0.44, 0.17, 0.56, 0.265, 'k'); pRc(0.47, 0.17, 0.53, 0.265, 'y'); pPg([0.43, 0.17, 0.57, 0.17, 0.5, 0.07], 'r');
    pRc(0.475, 0.7, 0.525, 0.8, 'k'); pRc(0.48, 0.44, 0.52, 0.49, 'k');
  },
  /* 3 Burger */
  function (r) {
    var i;
    pBg(pk(r, ['v', 'c', 'p'])); pEl(0.5, 0.9, 0.44, 0.06, 'w');
    pEl(0.5, 0.46, 0.36, 0.36, 'o');
    pRc(0.16, 0.71, 0.84, 0.8, 'o'); pEl(0.5, 0.8, 0.34, 0.07, 'o');
    pRc(0.13, 0.6, 0.87, 0.71, 'n'); pRc(0.12, 0.55, 0.88, 0.6, 'y');
    pPg([0.2, 0.6, 0.3, 0.6, 0.25, 0.67], 'y'); pPg([0.6, 0.6, 0.74, 0.6, 0.67, 0.68], 'y');
    pRc(0.15, 0.49, 0.85, 0.55, 'r'); pRc(0.11, 0.44, 0.89, 0.49, 'g');
    for (i = 0; i < 9; i++) pCi(0.13 + i * 0.0925, 0.49, 0.035, 'g');
    pDot(0.36, 0.2, 'w'); pDot(0.52, 0.16, 'w'); pDot(0.66, 0.22, 'w'); pDot(0.28, 0.3, 'w'); pDot(0.45, 0.28, 'w'); pDot(0.6, 0.32, 'w'); pDot(0.74, 0.33, 'w');
  },
  /* 4 Katze */
  function (r) {
    var f = pk(r, ['o', 's', 'n']), e = pk(r, ['g', 'y', 'c']);
    pBg(pk(r, ['c', 'v', 'B'])); pEl(0.5, 1.08, 0.3, 0.3, f);
    pPg([0.24, 0.42, 0.27, 0.1, 0.45, 0.28], f); pPg([0.76, 0.42, 0.73, 0.1, 0.55, 0.28], f);
    pPg([0.29, 0.34, 0.3, 0.18, 0.39, 0.28], 'p'); pPg([0.71, 0.34, 0.7, 0.18, 0.61, 0.28], 'p');
    pEl(0.5, 0.52, 0.29, 0.3, f);
    pLn(0.5, 0.23, 0.5, 0.33, 'k'); pLn(0.44, 0.24, 0.45, 0.31, 'k'); pLn(0.56, 0.24, 0.55, 0.31, 'k');
    pEl(0.5, 0.66, 0.13, 0.09, 'w');
    pEl(0.37, 0.48, 0.05, 0.065, e); pEl(0.63, 0.48, 0.05, 0.065, e); pLn(0.37, 0.43, 0.37, 0.53, 'k'); pLn(0.63, 0.43, 0.63, 0.53, 'k');
    pEl(0.5, 0.6, 0.03, 0.025, 'p'); pLn(0.5, 0.63, 0.5, 0.67, 'k'); pLn(0.5, 0.67, 0.45, 0.7, 'k'); pLn(0.5, 0.67, 0.55, 0.7, 'k');
    pLn(0.36, 0.63, 0.16, 0.6, 'w'); pLn(0.36, 0.67, 0.17, 0.7, 'w'); pLn(0.64, 0.63, 0.84, 0.6, 'w'); pLn(0.64, 0.67, 0.83, 0.7, 'w');
  },
  /* 5 Segelboot */
  function (r) {
    var h = pk(r, ['n', 'r', 'B']), s2 = pk(r, ['r', 'y', 'c']);
    pBg('o'); pRc(0, 0, 1, 0.2, 'p'); pCi(0.5, 0.56, 0.2, 'y');
    cloud(0.16, 0.14, 0.9); cloud(0.86, 0.26, 0.8);
    pRc(0, 0.64, 1, 1, 'b'); pLn(0.4, 0.7, 0.6, 0.7, 'y'); pLn(0.44, 0.76, 0.56, 0.76, 'y');
    pLn(0.05, 0.84, 0.2, 0.84, 'c'); pLn(0.7, 0.9, 0.9, 0.9, 'c'); pLn(0.25, 0.94, 0.42, 0.94, 'c'); pLn(0.78, 0.74, 0.92, 0.74, 'c'); pLn(0.06, 0.72, 0.18, 0.72, 'c');
    pPg([0.52, 0.16, 0.52, 0.6, 0.76, 0.6], 'w'); pPg([0.48, 0.24, 0.48, 0.6, 0.28, 0.6], s2);
    pRc(0.49, 0.12, 0.51, 0.66, 'k');
    pPg([0.24, 0.64, 0.78, 0.64, 0.68, 0.78, 0.32, 0.78], h); pRc(0.26, 0.64, 0.76, 0.67, 'w');
  },
  /* 6 Haus mit Baum */
  function (r) {
    var wall = pk(r, ['t', 'w', 'y']), roof = pk(r, ['r', 'n', 'B']);
    pBg(pk(r, ['c', 'c', 'p'])); pCi(0.12, 0.14, 0.09, 'y'); cloud(0.6, 0.13, 1);
    pEl(0.5, 1.02, 0.8, 0.2, 'g'); pPg([0.36, 1, 0.5, 1, 0.45, 0.84, 0.41, 0.84], 's');
    pRc(0.52, 0.22, 0.58, 0.4, 'n');
    pRc(0.22, 0.48, 0.64, 0.86, wall); pPg([0.16, 0.5, 0.7, 0.5, 0.43, 0.2], roof);
    pRc(0.39, 0.64, 0.47, 0.86, 'n'); pDot(0.455, 0.76, 'y');
    pRc(0.26, 0.58, 0.35, 0.7, 'b'); pRc(0.51, 0.58, 0.6, 0.7, 'b'); pCi(0.43, 0.38, 0.045, 'b');
    pRc(0.79, 0.6, 0.84, 0.88, 'n'); pCi(0.82, 0.46, 0.2, 'd'); pCi(0.74, 0.54, 0.11, 'g'); pCi(0.88, 0.4, 0.1, 'g');
    pDot(0.78, 0.4, 'r'); pDot(0.88, 0.52, 'r'); pDot(0.8, 0.56, 'r'); pDot(0.72, 0.5, 'r');
    pCi(0.1, 0.86, 0.03, 'p'); pCi(0.18, 0.92, 0.03, 'y'); pCi(0.62, 0.94, 0.03, 'p'); pCi(0.93, 0.92, 0.03, 'y');
  },
  /* 7 Pilz */
  function (r) {
    var sky = pk(r, ['c', 'B', 'v']), cap = pk(r, ['r', 'o', 'p']), i;
    pBg(sky); if (sky === 'B') { stars(r, 8, 0.4); pCi(0.86, 0.14, 0.07, 'w'); } else { pCi(0.86, 0.14, 0.08, 'y'); cloud(0.16, 0.16, 0.9); }
    pEl(0.5, 0.46, 0.38, 0.34, cap); pRc(0, 0.5, 1, 1, sky);
    pRc(0, 0.84, 1, 1, 'g'); pEl(0.3, 0.86, 0.3, 0.05, 'd'); pEl(0.8, 0.88, 0.25, 0.05, 'd');
    pEl(0.5, 0.5, 0.36, 0.045, 't'); pEl(0.5, 0.72, 0.1, 0.22, 'w'); pEl(0.5, 0.86, 0.13, 0.08, 'w');
    pCi(0.5, 0.25, 0.06, 'w'); pCi(0.3, 0.36, 0.05, 'w'); pCi(0.7, 0.36, 0.05, 'w'); pCi(0.4, 0.42, 0.03, 'w'); pCi(0.62, 0.24, 0.03, 'w'); pCi(0.2, 0.45, 0.025, 'w'); pCi(0.8, 0.45, 0.025, 'w');
    pEl(0.14, 0.7, 0.1, 0.08, cap); pRc(0.04, 0.72, 0.24, 0.8, sky); pRc(0.12, 0.72, 0.16, 0.86, 'w');
    pEl(0.87, 0.74, 0.08, 0.07, cap); pRc(0.78, 0.76, 0.96, 0.82, sky); pRc(0.855, 0.76, 0.885, 0.88, 'w');
  },
  /* 8 Rakete */
  function (r) {
    var fin = pk(r, ['r', 'o', 'p']);
    pBg('B'); stars(r, 14, 0.85); pCi(0.84, 0.22, 0.12, 'v'); pEl(0.84, 0.22, 0.14, 0.025, 'p'); pCi(0.12, 0.7, 0.05, 'o');
    pEl(0.5, 1.12, 0.8, 0.22, 's'); pEl(0.2, 0.96, 0.06, 0.02, 'k'); pEl(0.75, 0.97, 0.08, 0.02, 'k');
    pEl(0.5, 0.46, 0.105, 0.32, 'w'); pRc(0.39, 0.72, 0.61, 0.8, 'B');
    pPg([0.4, 0.56, 0.29, 0.78, 0.4, 0.72], fin); pPg([0.6, 0.56, 0.71, 0.78, 0.6, 0.72], fin);
    pPg([0.44, 0.72, 0.56, 0.72, 0.5, 0.92], 'o'); pPg([0.47, 0.72, 0.53, 0.72, 0.5, 0.83], 'y');
    pEl(0.5, 0.26, 0.075, 0.13, fin); pRc(0.4, 0.3, 0.6, 0.34, 'w');
    pCi(0.5, 0.44, 0.07, 's'); pCi(0.5, 0.44, 0.045, 'c'); pRc(0.4, 0.62, 0.6, 0.65, fin);
  },
  /* 9 Fisch */
  function (r) {
    var b = pk(r, ['o', 'y', 'r', 'p']), i;
    pBg('b'); pRc(0, 0, 1, 0.14, 'c'); pEl(0.5, 1.04, 0.8, 0.16, 't');
    for (i = 0; i < 6; i++) { pCi(0.1 + (i % 2) * 0.03, 0.9 - i * 0.07, 0.035, 'g'); pCi(0.9 - (i % 2) * 0.03, 0.92 - i * 0.06, 0.03, 'd'); }
    pPg([0.72, 0.5, 0.9, 0.32, 0.86, 0.5, 0.9, 0.68], b);
    pPg([0.4, 0.34, 0.6, 0.34, 0.56, 0.2], 'y'); pPg([0.44, 0.66, 0.58, 0.66, 0.56, 0.78], 'y');
    pEl(0.48, 0.5, 0.27, 0.2, b); pEl(0.44, 0.5, 0.03, 0.19, 'w'); pEl(0.6, 0.5, 0.025, 0.15, 'w');
    pCi(0.31, 0.45, 0.045, 'w'); pCi(0.305, 0.45, 0.022, 'k'); pLn(0.24, 0.56, 0.3, 0.58, 'k');
    pCi(0.14, 0.3, 0.025, 'w'); pCi(0.18, 0.2, 0.018, 'w'); pDot(0.12, 0.42, 'w'); pCi(0.8, 0.16, 0.02, 'w');
    pCi(0.62, 0.92, 0.03, 's'); pCi(0.3, 0.95, 0.035, 'p');
  },
  /* 10 Kaktus */
  function (r) {
    var sky = pk(r, ['c', 'o', 'p']);
    pBg(sky); pCi(0.82, 0.18, 0.1, 'y');
    pPg([0, 0.76, 0.2, 0.46, 0.36, 0.66, 0.5, 0.5, 0.74, 0.76], 'v'); pPg([0.6, 0.76, 0.84, 0.52, 1, 0.7, 1, 0.76], 's');
    pRc(0, 0.76, 1, 1, 't'); pEl(0.25, 0.78, 0.3, 0.035, 'y'); pEl(0.8, 0.92, 0.3, 0.04, 'y');
    pRc(0.44, 0.3, 0.56, 0.86, 'g'); pCi(0.5, 0.3, 0.08, 'g');
    pRc(0.27, 0.5, 0.45, 0.58, 'g'); pRc(0.27, 0.36, 0.35, 0.58, 'g'); pCi(0.31, 0.36, 0.053, 'g');
    pRc(0.55, 0.58, 0.73, 0.66, 'g'); pRc(0.65, 0.42, 0.73, 0.66, 'g'); pCi(0.69, 0.42, 0.053, 'g');
    pLn(0.5, 0.26, 0.5, 0.84, 'd'); pLn(0.31, 0.36, 0.31, 0.54, 'd'); pLn(0.69, 0.42, 0.69, 0.62, 'd');
    pCi(0.5, 0.2, 0.04, 'p'); pCi(0.31, 0.29, 0.03, 'p'); pCi(0.69, 0.35, 0.03, 'r');
    pEl(0.14, 0.9, 0.05, 0.03, 's'); pEl(0.9, 0.84, 0.04, 0.025, 'n');
  },
  /* 11 Eis */
  function (r) {
    var a = pk(r, ['p', 'v', 'g']), b = pk(r, ['w', 'n', 'y']), bg = pk(r, ['c', 'y', 'c']), i;
    pBg(bg);
    for (i = 0; i < 7; i++) pCi(0.08 + r() * 0.84, 0.06 + r() * 0.88, 0.022, 'w');
    pPg([0.35, 0.56, 0.65, 0.56, 0.5, 0.98], 't');
    pLn(0.4, 0.62, 0.56, 0.8, 'n'); pLn(0.6, 0.62, 0.45, 0.8, 'n'); pLn(0.47, 0.6, 0.6, 0.72, 'n'); pLn(0.53, 0.6, 0.41, 0.72, 'n');
    pCi(0.5, 0.47, 0.19, a); pEl(0.5, 0.57, 0.17, 0.035, a);
    pCi(0.5, 0.26, 0.155, b); pEl(0.5, 0.35, 0.14, 0.03, b);
    pCi(0.5, 0.1, 0.05, 'r'); pLn(0.5, 0.06, 0.54, 0.02, 'd');
    pDot(0.42, 0.42, 'y'); pDot(0.56, 0.5, 'r'); pDot(0.48, 0.52, 'b'); pDot(0.58, 0.4, 'g'); pDot(0.44, 0.24, 'r'); pDot(0.56, 0.28, 'b');
  },
  /* 12 Marienkaefer */
  function (r) {
    var i, sp = [0.38, 0.45, 0.62, 0.45, 0.33, 0.62, 0.67, 0.62, 0.42, 0.78, 0.58, 0.78];
    pBg('g'); pEl(0.5, 0.5, 0.52, 0.52, 'd'); pLn(0, 0.5, 1, 0.5, 'g'); pLn(0.2, 0.2, 0.5, 0.5, 'g'); pLn(0.8, 0.2, 0.5, 0.5, 'g'); pLn(0.2, 0.8, 0.5, 0.5, 'g'); pLn(0.8, 0.8, 0.5, 0.5, 'g');
    pCi(0.12, 0.14, 0.05, 'c'); pCi(0.9, 0.86, 0.04, 'c'); pCi(0.88, 0.12, 0.03, 'c');
    pLn(0.44, 0.2, 0.38, 0.08, 'k'); pLn(0.56, 0.2, 0.62, 0.08, 'k');
    pEl(0.5, 0.27, 0.13, 0.12, 'k'); pCi(0.44, 0.24, 0.03, 'w'); pCi(0.56, 0.24, 0.03, 'w');
    pCi(0.5, 0.6, 0.31, pk(r, ['r', 'r', 'o'])); pLn(0.5, 0.3, 0.5, 0.92, 'k');
    for (i = 0; i < 6; i++) pCi(sp[i * 2], sp[i * 2 + 1], 0.055, 'k');
  },
  /* 13 Regenbogen */
  function (r) {
    var c = ['r', 'o', 'y', 'g', 'b', 'v'], i;
    pBg('c'); pCi(0.86, 0.14, 0.09, 'y');
    for (i = 0; i < 6; i++) pEl(0.5, 0.86, 0.46 - i * 0.05, 0.74 - i * 0.08, c[i]);
    pEl(0.5, 0.86, 0.16, 0.26, 'c');
    pRc(0, 0.86, 1, 1, 'g'); pEl(0.5, 0.9, 0.7, 0.06, 'g'); pEl(0.3, 1, 0.4, 0.08, 'd');
    cloud(0.12, 0.82, 1.5); cloud(0.88, 0.82, 1.5); cloud(0.2, 0.2, 0.8);
    pCi(0.42, 0.92, 0.025, 'p'); pCi(0.6, 0.95, 0.025, 'w'); pCi(0.5, 0.9, 0.02, 'y');
  }
];


/* ================= Spielkern (für beide Entwürfe gleich) ================= */
var PI = Math.PI, TAU = Math.PI * 2;
var DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
var SPAWN = 0.075;

/* ---- kleine Helfer ---- */
function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function hex2rgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mix(h, to, f) { var a = hex2rgb(h); return 'rgb(' + Math.round(a[0] + (to - a[0]) * f) + ',' + Math.round(a[1] + (to - a[1]) * f) + ',' + Math.round(a[2] + (to - a[2]) * f) + ')'; }
function rgba(a, al) { return 'rgba(' + a[0] + ',' + a[1] + ',' + a[2] + ',' + al + ')'; }
function lum(h) { var a = hex2rgb(h); return (0.299 * a[0] + 0.587 * a[1] + 0.114 * a[2]) / 255; }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function mkCanvas(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; }
var seed = (Date.now() % 2147483646) + 1;
function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
function mkCol(hex) {
  var L = lum(hex);
  return { m: hex, d: mix(hex, 0, 0.3), dd: mix(hex, 0, 0.55), l: mix(hex, 255, 0.4), rgb: hex2rgb(hex),
    txt: L > 0.6 ? TH.inkDark : '#fff', sh: L > 0.6 ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.4)' };
}
function colStyle(K) { return '--c:' + K.m + ';--cd:' + K.d + ';--cl:' + K.l + ';--ct:' + K.txt + ';--cs:' + K.sh + ';--cx:' + K.dd; }

/* ---- Zustand ---- */
var S = { level: 1, hard: false, F: {}, queues: [[], [], [], []], slots: [], undo: [], left: 0, uid: 0, moves: 0, jok: false,
  mode: null, busy: false, won: false, stuckShown: false, speed: 0.47, ton: false, vib: true, s: 0, dpr: 0, tok: 0, ov: '', pick: 0, total: 1, target: 1, avg: 20 };
var SPEEDS = [{ v: 0.2, e: '😴', n: 'Modo siesta', k: 'Siesta' }, { v: 0.35, e: '🐢', n: 'Tranquilo', k: 'Tranquilo' }, { v: 0.47, e: '🚶', n: 'Normal', k: 'Normal' }, { v: 1.2, e: '🏃', n: 'Rápido', k: 'Rápido' }, { v: 2.5, e: '🚀', n: 'Turbo', k: 'Turbo' }];
var crates = [], spiders = [], crate = null, web = null, crateSpr = [], timers = [], paused = false, running = false;
var RW = 0, RH = 0, dirty = [], grid = null, mask = null, res = null, reach = null, dist = null, par = null, Q = null;
var cnt = [], lists = [], rp = [], pal = [], bfsOut = [], bfsDirty = true, boardDirty = true, posDirty = true;
var fence = null, fenceSegs = [], curFence = null;   /* Zaun am Rand (Felder im Rahmen um das Bild); curFence = der, mit dem gerade gerechnet wird */
var cell = 12, dpr = 1, bx = 0, by = 0, hole = { x: 0, y: 0 }, slotPos = [], fieldR = { x: 0, y: 0, w: 1, h: 1 }, Wc = 0, Hc = 0;
var blockSprV = [], qSprV = {}, cellStamp = null, cellTick = 0;
var ants = [], parts = [], idle = [], idleT = 0, ufo = null, blockSpr = [], antSpr = [], crumbSpr = [], antShadow = null, qSpr = null, bgC = null, AS = 20;
var tmp = new Int16Array(4096), raf = 0, last = 0, stuckT = 0, toastT = 0, dead = false;
/* 09.12.: Kamera fürs Zoomen (cam.s = Bildpunkte je Klötzchen, cam.x/y = Verschiebung, alles in Geräte-Punkten).
   S.s0 = Größe, bei der das ganze Bild passt; S.s = Größe, in der gerade scharf gemalt wird.
   CARRY = so viele Klötzchen trägt eine Ameise auf einmal (bei großen Bildern mehr) */
var cam = { s: 0, x: 0, y: 0 }, bx0 = 0, by0 = 0, gest = false, camDirty = false, camAni = null, CARRY = 1;
/* 09.12.: neue Hindernisse – Honig (je Klötzchen), Schlüssel (Klötzchen → Schloss-Kiste), Tunnel (Rahmen-Feld → Partner + 1),
   Pfeile (je Klötzchen: Richtung + 1) */
var honig = null, honigL = [], keys = [], tunAt = null, tunnels = [], pfeil = null, pfeilAny = false, eisSpr = [], schlossSpr = null;

var KEY = 'spiele-ecke-ameisen';
var store = { level: 1, max: 1, fav: {}, pure: {}, tips: {}, speed: 0.47, vib: 1, ton: 0 };
try { var raw = window.localStorage.getItem(KEY); if (raw) { var o0 = JSON.parse(raw), k0; if (o0 && typeof o0 === 'object') for (k0 in o0) if (Object.prototype.hasOwnProperty.call(o0, k0)) store[k0] = o0[k0]; } } catch (e0) {}
if (!store.fav || typeof store.fav !== 'object') store.fav = {};
if (!store.pure || typeof store.pure !== 'object') store.pure = {};
if (!store.tips || typeof store.tips !== 'object') store.tips = {};
if (!Array.isArray(store.fotos)) store.fotos = [];   /* 09.12.: eigene Foto-Puzzles (nur das kleine Klötzchen-Raster, nie das Foto) */
function save() { try { window.localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
/* 08.12.: Normal = Tempo wie bei Food Hunt (0,47 statt 0,6) - wer noch auf dem alten Normal stand, rutscht einmal mit */
if (!store.t47) { if (+store.speed === 0.6) store.speed = 0.47; store.t47 = 1; }
/* 08.12. abends: er möchte Geräusche – Ton ist jetzt von Haus aus an (einmalig; ausschalten geht unter „☰ Mehr“) */
if (!store.ton2) { store.ton = 1; store.ton2 = 1; save(); }
S.speed = store.speed >= 0.15 && store.speed <= 3 ? +store.speed : 0.47;
S.vib = store.vib !== 0;
S.ton = store.ton === 1;
/* Bild-Klötzchen: 'v' verbunden (Nachtschicht 08.12., neuer Standard), 'f' flach, 'p' plastisch (Stufe 2) – unter ☰ Mehr umschaltbar */
/* 14.12. (sein Wunsch „viel mehr 3D“): neuer Standard 'd' = 3D-Mosaik. Wer bisher „verbunden“ hatte, bekommt einmalig 3D –
   „flach“ und „plastisch“ bleiben, wenn man sie selbst gewählt hat. */
if (!store.d3) { store.d3 = 1; if (store.stil === 'v') store.stil = 'd'; }
S.stil = store.stil === 'f' || store.stil === 'p' || store.stil === 'v' || store.stil === 'd' ? store.stil : (store.plast === 1 ? 'p' : 'd');
S.plast = S.stil === 'p';
function later(fn, ms) { var id = setTimeout(function () { if (!dead) fn(); }, ms); timers.push(id); if (timers.length > 60) timers.splice(0, 30); return id; }
function nearSpeed(v) { var i, b = SPEEDS[0], bd = 1e9, d; for (i = 0; i < SPEEDS.length; i++) { d = Math.abs(Math.log(v / SPEEDS[i].v)); if (d < bd) { bd = d; b = SPEEDS[i]; } } return b; }
function isHard(n) { return n % 9 === 4 || n % 9 === 8; }
/* 14.12. (sein Wunsch „mehr Abwechslung“): der Bilderrahmen ist mal Gold, Silber, Rosé, Bronze, Ebenholz oder Jade */
var RAHMEN = ['gold', 'gold', 'silber', 'rose', 'bronze', 'ebenholz', 'jade'];
/* 14.12. (seine Frage „ein Levelgenerator, der unendlich ausspuckt?“): jedes Level baut der Rechner aus seiner Nummer –
   die Grenze liegt jetzt bei 999 999 (bei 100 Level am Tag reicht das über 27 Jahre) */
var LV_MAX = 999999;
/* 08.12. (sein Wunsch): Neues kommt einzeln und mit Abstand (mal nach 6, mal nach 15 Level), nie zwei Neuheiten auf einmal
   und nie in einem schweren Level. Im Einführungs-Level gibt es NUR das Neue. Danach tauchen die bekannten Sonderteile
   zufällig auf – aber nicht in jedem Level (normal: gut jedes dritte ganz ohne, höchstens zwei; schwer: eins bis drei). */
/* 09.12. (sein Wunsch „Wände und lustige Sachen, die das Puzzeln schwer machen“): acht neue Sachen, jede mit eigenem
   Einführungs-Level (nie in einem schweren Level, immer ein normales 60er/56er-Bild) */
var INTRO = [[5, 'hid'], [11, 'lid'], [18, 'mask'], [27, 'link'], [37, 'crate'], [50, 'merge'], [65, 'spider'], [90, 'fence'],
  [97, 'wand'], [108, 'eis'], [117, 'honig'], [128, 'schloss'], [141, 'seil'], [153, 'draht'], [167, 'tunnel'], [181, 'pfeil']];
function featuresFor(n, hard) {
  var F = { hid: false, lid: false, link: false, mask: false, crate: false, merge: false, spider: false, fence: false,
    wand: false, eis: false, honig: false, schloss: false, seil: false, draht: false, tunnel: false, pfeil: false, hard: hard, intro: '' }, r, i, j, t, cnt, known = [], x;
  for (i = 0; i < INTRO.length; i++) {
    if (INTRO[i][0] === n) { F[INTRO[i][1]] = true; F.intro = INTRO[i][1]; return F; }
    if (INTRO[i][0] < n) known.push(INTRO[i][1]);
  }
  if (!known.length) return F;
  r = lrng(n * 131 + 7); r(); r();
  if (hard) cnt = 1 + (r() < 0.6 ? 1 : 0) + (r() < 0.3 ? 1 : 0);
  else { x = r(); cnt = x < 0.35 ? 0 : (x < 0.8 ? 1 : 2); }
  /* 09.12. (sein Wunsch „Sachen, die das Puzzeln schwer machen“): wenn alles eingeführt ist, kommt fast immer etwas vor */
  if (n > 181) { x = r(); cnt = hard ? 2 + (x < 0.5 ? 1 : 0) : (x < 0.12 ? 0 : (x < 0.55 ? 1 : 2)); }
  cnt = Math.min(cnt, known.length);
  for (i = known.length - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = known[i]; known[i] = known[j]; known[j] = t; }
  for (i = 0; i < cnt; i++) F[known[i]] = true;
  return F;
}

/* ---- Oberfläche aufbauen ---- */
var SVGA = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">';
var ICON = {
  undo: SVGA + '<path d="M12 7 5 14l7 7"/><path d="M6 14h12a6.5 6.5 0 0 1 0 13h-6"/></svg>',
  slot: SVGA + '<rect x="5" y="5" width="22" height="22" rx="7" stroke-dasharray="5 4"/><path d="M16 11v10M11 16h10"/></svg>',
  mix: SVGA + '<path d="M4 10h4c8 0 8 12 16 12h3M24 18l4 4-4 4"/><path d="M4 22h4c2.6 0 4.2-1.4 5.6-3.4M18.400 13.400C19.800 11.400 21.400 10 24 10h3M24 6l4 4-4 4"/></svg>',
  bomb: SVGA + '<circle cx="14" cy="19" r="9" fill="currentColor"/><path d="M20 12l4-4"/><path d="M24 8c1-3 4-3 5-1" stroke-width="2.200"/><path d="M9 17a5 5 0 0 1 4-4" stroke="rgba(255,255,255,.75)" stroke-width="2.200"/></svg>',
  ufo: SVGA + '<path d="M10 13a6 6 0 0 1 12 0"/><ellipse cx="16" cy="15.500" rx="13" ry="4.500" fill="currentColor"/><path d="M11 22l-2 6M21 22l2 6M16 23v6" stroke-width="2.400"/></svg>'
};
var LABEL = { undo: 'Deshacer', slot: 'Lugar +1', mix: 'Mezclar', bomb: 'Bomba', ufo: 'OVNI' };
/* Optik Stufe 3: alle Symbole aus einem Guss. Jede Linie liegt doppelt: einmal hell und leicht nach unten versetzt (Klasse ag-ih),
   darüber dunkel – so wirken die Symbole wie in den Knopf eingeprägt. fl = farbige Flächen darunter, top = Tupfer obendrauf. */
var OSV = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
function oIc(fl, ln, top) { return OSV + (fl || '') + '<g class="ag-ih" transform="translate(0 1.5)">' + ln + '</g><g>' + ln + '</g>' + (top || '') + '</svg>'; }
ICON.undo = oIc('', '<path d="M13 6.500 5.500 14l7.500 7.500"/><path d="M6.500 14H18a6.800 6.800 0 0 1 0 13.600h-6"/>');
ICON.slot = oIc('<circle cx="16" cy="16" r="11" fill="rgba(255,255,255,.6)" stroke="none"/>',
  '<circle cx="16" cy="16" r="11" stroke-dasharray="4.640 4"/><path d="M16 11v10M11 16h10"/>');
ICON.mix = oIc('', '<path d="M4 10h4c8 0 8 12 16 12h3"/><path d="M24.500 18.500 28 22l-3.500 3.500"/><path d="M4 22h4c2.600 0 4.300-1.400 5.700-3.400"/><path d="M18.300 13.400C19.700 11.400 21.400 10 24 10h3"/><path d="M24.500 6.500 28 10l-3.500 3.500"/>');
ICON.bomb = oIc('', '<circle cx="17.500" cy="19.500" r="8.800" fill="currentColor"/><path d="M11.300 13.300 8.500 10.500"/>',
  '<path d="M12.600 21.500a5.500 5.500 0 0 1 2.400-6.300" stroke="rgba(255,255,255,.8)" stroke-width="2.200"/><path d="M6.500 2.500l1.200 3 3 1.200-3 1.200-1.200 3-1.200-3-3-1.200 3-1.200z" fill="#ffd23f" stroke="#a8641a" stroke-width="1.300"/>');
ICON.ufo = oIc('<path d="M10 14a6 6 0 0 1 12 0z" fill="#c9eefa" stroke="none"/><ellipse cx="16" cy="16.500" rx="12.500" ry="4.600" fill="#fffaf0" stroke="none"/>',
  '<path d="M10 13.500a6 6 0 0 1 12 0"/><ellipse cx="16" cy="16.500" rx="12.500" ry="4.600"/><path d="M11 23.500 9.500 28M21 23.500l1.500 4.500M16 24.500V29" stroke-width="2.200"/>',
  '<g fill="#e2483d" stroke="none"><circle cx="9.500" cy="17" r="1.400"/><circle cx="16" cy="18.200" r="1.400"/><circle cx="22.500" cy="17" r="1.400"/></g>');
/* 15.12.2026 sein Wunsch „richtig geile Turbo-Knöpfe statt Kindergarten“: klare Leucht-Linien wie beim Startknopf im Sportwagen –
   eine Linie, eine Farbe (weiß), das Leuchten kommt per CSS in der Farbe des Jokers dazu. Nur fürs Knopf-Symbol. */
var JSV = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
ICON.undo = JSV + '<path d="M12.500 7 6 13.500l6.500 6.500"/><path d="M6.800 13.500H18.500a6.500 6.500 0 0 1 0 13H12"/></svg>';
ICON.slot = JSV + '<rect x="5.500" y="5.500" width="21" height="21" rx="6" stroke-dasharray="3.600 2.900" stroke-width="2"/><path d="M16 10.500v11M10.500 16h11" stroke-width="2.800"/></svg>';
ICON.mix = JSV + '<path d="M4.500 10.500h3.500c7.500 0 7.500 11 15 11h3"/><path d="M23.500 18 27 21.500 23.500 25"/><path d="M4.500 21.500h3.500c2.400 0 4-1.300 5.300-3.100"/><path d="M18.700 13.600c1.300-1.800 2.900-3.100 5.300-3.100h3"/><path d="M23.500 7 27 10.500 23.500 14"/></svg>';
ICON.bomb = JSV + '<circle cx="14.500" cy="19" r="8.500"/><path d="M20.600 12.900 23.200 10.300"/><path d="M23.200 10.300c.6-2.300 2.500-3.500 4.300-3" stroke-width="1.900"/>' +
  '<path d="M10.400 17.400a4.600 4.600 0 0 1 2.900-3.300" stroke-width="1.800" opacity=".75"/><path d="M28 2.500l.8 1.900 1.900.8-1.900.8-.8 1.900-.8-1.900-1.900-.8 1.900-.8z" fill="currentColor" stroke="none"/></svg>';
ICON.ufo = JSV + '<path d="M10.500 13.500a5.500 5.500 0 0 1 11 0"/><ellipse cx="16" cy="16.500" rx="12.500" ry="4.300"/><path d="M11 23.500 9.500 28M21 23.500l1.500 4.500M16 24.500V29" stroke-width="2"/>' +
  '<g fill="currentColor" stroke="none"><circle cx="10" cy="16.800" r="1.200"/><circle cx="16" cy="17.800" r="1.200"/><circle cx="22" cy="16.800" r="1.200"/></g></svg>';
var ICO_INF = '<svg viewBox="0 0 24 12" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-label="unbegrenzt"><path d="M12 6C10 3.200 8.500 2 6.500 2a4 4 0 0 0 0 8c2 0 3.500-1.200 5.500-4zm0 0c2 2.800 3.500 4 5.500 4a4 4 0 0 0 0-8c-2 0-3.500 1.200-5.500 4z"/></svg>';
var OSK = '<svg class="ag-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
var HERZ_P = 'M12 20.300C5.200 15.600 3 12.200 3 9c0-2.800 2.100-4.800 4.600-4.800 1.700 0 3.400.9 4.400 2.500 1-1.600 2.700-2.500 4.400-2.500C18.900 4.200 21 6.200 21 9c0 3.200-2.200 6.600-9 11.300z';
function icoHerz(on) {
  return OSK + '<path d="' + HERZ_P + '" fill="' + (on ? '#e2483d' : 'rgba(255,255,255,.75)') + '" stroke="' + (on ? '#8f2a22' : '#c23d2c') + '"/>' +
    (on ? '<path d="M6.300 9.300c.1-1.300.8-2.200 1.900-2.500" stroke="rgba(255,255,255,.85)" stroke-width="1.800"/>' : '') + '</svg>';
}
/* Tacho: die Nadel zeigt das Tempo (0 = ganz links/langsam … 4 = ganz rechts/schnell) */
function icoTacho(i) {
  return OSK + '<path d="M3.500 17.500a9 9 0 1 1 17 0z" fill="rgba(255,255,255,.75)"/><path d="M6.200 12.500l1.300.5M12 7.200v1.400M17.800 12.500l-1.300.5" stroke-width="1.600"/>' +
    '<path d="M12 16V9.800" stroke="#e2483d" stroke-width="2.600" transform="rotate(' + ((i < 0 ? 2 : i) * 32 - 64) + ' 12 16)"/><circle cx="12" cy="16" r="1.900" fill="currentColor" stroke="none"/></svg>';
}
var ICO_MEHR = OSK.replace('2.400', '2.800') + '<path d="M5 7h14M5 12h14M5 17h14"/></svg>';
var ICO_AUF = OSK.replace('2.400', '3') + '<path d="M7 10l5 5 5-5"/></svg>';
var ICO_HAUS = OSK + '<path d="M4 11.200 12 4.500l8 6.700" /><path d="M6.300 9.800V19.500h11.400V9.800" fill="rgba(255,255,255,.75)"/><path d="M10.200 19.500v-5h3.600v5" stroke-width="2"/></svg>';
function jokHtml(k) { return '<button type="button" class="ag-jok ag-j-' + k + '" data-a="' + k + '"><span class="ag-jic">' + ICON[k] + '<i class="ag-inf">' + ICO_INF + '</i></span><span class="ag-jl">' + LABEL[k] + '</span></button>'; }

var root = el('div', 'ag ag-' + TH.id + ' ag-glas');   /* 14.12.: neue Optik „Glas & Gold“ (CSS_GLAS) */
root.innerHTML =
  /* 14.12. (sein Wunsch „das Schild mit dem Level oben in die Mitte, Merken und Levelwahl hinter einen Klick aufs Level,
     Tempo ohne Fenster – je Klick eine Stufe“): links Start, in der Mitte die Level-Plakette, rechts Tempo und Mehr */
  '<div class="ag-top ag-top2">' +
    '<div class="ag-tl">' +
    /* 12.12.: sichtbarer Weg zum Startbildschirm („Zurück“ unten ist ein Turbo) */
    (startDa() ? '<button type="button" class="ag-pill ag-heim" data-a="zumstart" title="A la pantalla de inicio: sigue jugando o elige otra cosa">' + ICO_HAUS + '<span>Inicio</span></button>' : '') +
    '</div>' +
    '<button type="button" class="ag-pill ag-lvl" data-a="levels" title="Elegir y guardar niveles"></button>' +
    '<div class="ag-tr">' +
    '<button type="button" class="ag-pill ag-tempo" data-a="tempo" title="Velocidad: cada toque un paso más rápido; después de Turbo, otra vez muy lento"></button>' +
    '<button type="button" class="ag-pill ag-more" data-a="mehr">' + ICO_MEHR + '<span>Más</span></button>' +
    '</div>' +
  '</div>' +
  '<div class="ag-boardwrap"><div class="ag-frame"><canvas class="ag-board"></canvas><div class="ag-hard">Nivel difícil 💪</div><div class="ag-lvban" aria-hidden="true"><b></b><span></span></div></div></div>' +
  '<div class="ag-field"><div class="ag-hole"></div><div class="ag-hint" hidden>👇 Toca abajo un cubo de delante</div>' +
    '<button type="button" class="ag-pill ag-lupe" data-a="lupe" hidden></button></div>' +
  '<div class="ag-slots"></div>' +
  '<div class="ag-queues"><div class="ag-col"></div><div class="ag-col"></div><div class="ag-col"></div><div class="ag-col"></div></div>' +
  '<div class="ag-jokers">' + jokHtml('undo') + jokHtml('slot') + jokHtml('mix') + jokHtml('bomb') + jokHtml('ufo') + '</div>' +
  '<canvas class="ag-fx"></canvas>' +
  '<div class="ag-pick" hidden></div>' +
  '<div class="ag-toast"></div>' +
  '<div class="ag-ov" hidden></div>' +
  /* Nachtschicht 08.12.: quer gehalten passt das Spiel nicht aufs Handy (die Würfel unten verschwinden) – dann ein freundlicher Hinweis */
  '<div class="ag-dreh"><div><b>📱</b><p>Pon el teléfono en vertical:<br>así cabe todo el juego.</p></div></div>';
container.appendChild(root);
function $(s) { return root.querySelector(s); }
var boardC = $('.ag-board'), bctx = boardC.getContext('2d'), fxC = $('.ag-fx'), fx = fxC.getContext('2d');
var frameEl = $('.ag-frame'), fieldEl = $('.ag-field'), holeEl = $('.ag-hole'), slotsEl = $('.ag-slots'), queuesEl = $('.ag-queues');
var colEls = [].slice.call(root.querySelectorAll('.ag-col')), jokEl = $('.ag-jokers'), pickEl = $('.ag-pick'), toastEl = $('.ag-toast'), ovEl = $('.ag-ov');
var lvlEl = $('.ag-lvl'), tempoEl = $('.ag-tempo'), hintEl = $('.ag-hint'), lupeEl = $('.ag-lupe');

/* ---- Ton + Vibration ---- */
/* 08.12. nachts (sein Wunsch: „Krabbeln zu metallisch, Rest wie C64 – gern cooler, mit ein bissi mehr Trara“):
   Alles bleibt reine WebAudio-Synthese (keine Ton-Dateien). Neu:
   - Krabbeln = weiches, trockenes Rascheln aus 10 vorgefertigten kurzen Tippel-Schnipseln (tief gefiltert, Schwerpunkt um 1 kHz).
     Mehr Ameisen = dichter, aber nicht lauter.
   - Töne = Marimba/Glöckchen/Zupfer/kleiner Bläser statt Pieptöne, weiche Hüllkurven.
   - Ein kleiner Hall (selbst erzeugt, ~0,9 s) für die Belohnungs-Töne, am Ausgang ein Begrenzer gegen Übersteuern.
   Wege: tnOut = trocken, tnWet = trocken + Hall. Alles ist insgesamt eher leise (er hört nebenbei Musik). */
var ac = null, tnOut = null, tnWet = null, tnNoise = null, tnCrawl = [], tnLastTick = 0, tnLastPlop = 0, tnLastKnock = 0, tnLastUi = 0, tnCrawlAcc = 0;
var TN_PENTA = [784, 880, 1047, 1175, 1319, 1568];
function tnStart() {
  var AC0 = window.AudioContext || window.webkitAudioContext; if (!AC0) return false;
  ac = new AC0();
  var sr = ac.sampleRate, i, c, b, k;
  /* Ausgang: Sammelregler -> Begrenzer -> Abgleich -> Lautsprecher */
  var trim = ac.createGain(); trim.gain.value = 0.5; trim.connect(ac.destination);
  var last = trim;
  try {
    var comp = ac.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 8; comp.ratio.value = 12; comp.attack.value = 0.003; comp.release.value = 0.18;
    comp.connect(trim); last = comp;
  } catch (e) { trim.gain.value = 0.8; }
  tnOut = ac.createGain(); tnOut.gain.value = 0.9; tnOut.connect(last);
  /* Rauschen (1 s, wird für Wusch, Becken, Rumms … immer wieder benutzt) */
  var nb = ac.createBuffer(1, sr, sr), nd = nb.getChannelData(0);
  for (i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  tnNoise = nb;
  /* Hall: abklingendes, etwas gedämpftes Rauschen als Raum-Abdruck */
  tnWet = ac.createGain(); tnWet.gain.value = 1; tnWet.connect(tnOut);
  try {
    var hl = Math.floor(sr * 0.9), ir = ac.createBuffer(2, hl, sr), conv = ac.createConvolver(), send = ac.createGain(), ret = ac.createGain();
    for (c = 0; c < 2; c++) {
      var hd = ir.getChannelData(c), lp = 0;
      for (i = 0; i < hl; i++) { lp += 0.35 * ((Math.random() * 2 - 1) - lp); hd[i] = lp * Math.exp(-6.5 * i / hl) * (i < 200 ? i / 200 : 1); }
    }
    conv.buffer = ir; send.gain.value = 0.5; ret.gain.value = 0.5;
    tnWet.connect(send); send.connect(conv); conv.connect(ret); ret.connect(tnOut);
  } catch (e) {}
  /* Krabbel-Schnipsel: je 2–4 winzige, weiche Tipper (Beinchen auf Stoff/Papier), schon fertig gefiltert */
  var len = Math.floor(sr * 0.12);
  for (b = 0; b < 10; b++) {
    var buf = ac.createBuffer(1, len, sr), d = buf.getChannelData(0), taps = 2 + Math.floor(Math.random() * 3), pk = 0;
    for (k = 0; k < taps; k++) {
      var st = Math.floor(sr * (k * 0.024 + Math.random() * 0.018)), tau = sr * (0.003 + Math.random() * 0.006), amp = 0.45 + Math.random() * 0.55, att = sr * 0.0015;
      var w = 2 * Math.PI * (420 + Math.random() * 900) / sr, al = Math.sin(w) / 1.5, a0 = 1 + al, a1 = -2 * Math.cos(w), a2 = 1 - al;
      var x1 = 0, x2 = 0, y1 = 0, y2 = 0, l1 = 0, lk = 1 - Math.exp(-2 * Math.PI * 1500 / sr), j = 0, x, y, end = Math.min(len, st + Math.floor(tau * 7));
      for (i = st; i < end; i++, j++) {
        x = Math.random() * 2 - 1; y = (al * x - al * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y;
        l1 += lk * (y - l1);
        d[i] += l1 * amp * (j < att ? j / att : 1) * Math.exp(-j / tau);
      }
    }
    for (i = 0; i < len; i++) if (Math.abs(d[i]) > pk) pk = Math.abs(d[i]);
    if (pk > 0) for (i = 0; i < len; i++) d[i] /= pk;
    tnCrawl.push(buf);
  }
  return true;
}
/* Hüllkurve: weich an, klingt aus */
function tnEnv(g, t, a, vol, dur) {
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}
/* ein einzelner Ton (auch gleitend f0 -> f1) */
function tnTon(type, f0, f1, t, a, dur, vol, bus) {
  var o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  tnEnv(g, t, a, vol, dur); o.connect(g); g.connect(bus || tnOut); o.start(t); o.stop(t + dur + 0.03);
}
/* Schlag-Klang: art 0 = Marimba (holzig, kurz), art 1 = Glöckchen (mit Obertönen und leichtem Schweben) */
function tnKling(f, t, vol, dur, art, bus) {
  tnTon('sine', f, f, t, 0.004, dur, vol, bus);
  if (art) {
    tnTon('sine', f * 1.005, f * 1.005, t, 0.004, dur, vol * 0.5, bus);
    tnTon('sine', f * 2.76, f * 2.76, t, 0.003, dur * 0.55, vol * 0.28, bus);
    if (f * 5.4 < 9000) tnTon('sine', f * 5.4, f * 5.4, t, 0.003, dur * 0.3, vol * 0.1, bus);
  } else {
    tnTon('sine', f * 4, f * 4, t, 0.003, Math.min(0.06, dur * 0.35), vol * 0.22, bus);
  }
}
/* gefiltertes Rauschen (Wusch, Becken, Rumms, Holz-Anschlag); f0 -> f1 = Filter fährt */
function tnRausch(t, a, dur, vol, ftype, f0, f1, q, bus) {
  var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = tnNoise; s.loop = true;
  f.type = ftype; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  tnEnv(g, t, a, vol, dur); s.connect(f); f.connect(g); g.connect(bus || tnOut);
  s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.03);
  return g;
}
/* Zupfer (Pizzicato): Dreieck durch einen zuklappenden Tiefpass */
function tnZupf(f, t, vol, dur, bus) {
  var o = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(f, t);
  lp.type = 'lowpass'; lp.Q.value = 1; lp.frequency.setValueAtTime(f * 6, t); lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + dur);
  tnEnv(g, t, 0.004, vol, dur); o.connect(lp); lp.connect(g); g.connect(bus || tnOut); o.start(t); o.stop(t + dur + 0.03);
}
/* kleiner Bläser: zwei leicht verstimmte Sägezähne durch einen Tiefpass, der bei jedem Ton kurz aufgeht.
   noten = [[Frequenz, Beginn, Länge], …] – wird als EINE Stimme gespielt (spart Knoten). */
function tnBlaeser(noten, t, vol, bus) {
  var o1 = ac.createOscillator(), o2 = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain(), i, n, s, e = 0;
  o1.type = 'sawtooth'; o2.type = 'sawtooth'; o1.detune.value = -7; o2.detune.value = 7;
  lp.type = 'lowpass'; lp.Q.value = 0.8; lp.frequency.setValueAtTime(700, t);
  g.gain.setValueAtTime(0.0001, t);
  for (i = 0; i < noten.length; i++) {
    n = noten[i]; s = t + n[1]; e = s + n[2];
    o1.frequency.setValueAtTime(n[0], s); o2.frequency.setValueAtTime(n[0], s);
    lp.frequency.setValueAtTime(700, s); lp.frequency.linearRampToValueAtTime(2600, s + 0.03); lp.frequency.exponentialRampToValueAtTime(1300, s + Math.min(0.3, n[2]));
    g.gain.setValueAtTime(vol * 0.15, s); g.gain.linearRampToValueAtTime(vol, s + 0.02);
    g.gain.exponentialRampToValueAtTime(n[2] > 0.3 ? vol * 0.7 : vol * 0.15, e - (n[2] > 0.3 ? n[2] * 0.4 : 0.005));
    if (n[2] > 0.3) g.gain.exponentialRampToValueAtTime(0.0001, e);
  }
  g.gain.exponentialRampToValueAtTime(0.0001, e + 0.02);
  o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(bus || tnOut);
  o1.start(t); o2.start(t); o1.stop(e + 0.05); o2.stop(e + 0.05);
}
function crawlSound(dt) {
  if (!S.ton || !ac || !tnCrawl.length || dead || ac.state !== 'running') { tnCrawlAcc = 0; return; }
  var n = 0, i;
  for (i = 0; i < ants.length; i++) if (!ants[i].dead) n++;
  if (!n) { tnCrawlAcc = 0; return; }
  /* Schnipsel pro Sekunde: wenige Ameisen = vereinzeltes Tippeln, viele = dichtes Rascheln; dafür jeder Schnipsel leiser */
  var rate = Math.min(13, 2.5 + n * 0.3), vol = 0.015 * Math.min(1, Math.sqrt(4.5 / rate));
  tnCrawlAcc += dt * rate * (0.5 + Math.random());
  for (i = 0; tnCrawlAcc >= 1 && i < 3; i++) {
    tnCrawlAcc -= 1;
    try {
      var t = ac.currentTime + Math.random() * 0.05, s = ac.createBufferSource(), g = ac.createGain();
      s.buffer = tnCrawl[Math.floor(Math.random() * tnCrawl.length)]; s.playbackRate.value = 0.75 + Math.random() * 0.5;
      g.gain.value = vol * (0.55 + Math.random() * 0.45);
      s.connect(g); g.connect(tnOut); s.start(t);
    } catch (e) {}
  }
  if (tnCrawlAcc > 1) tnCrawlAcc = 0;
}
function snd(k) {
  if (!S.ton || dead) return;
  try {
    if (!ac) { if (!tnStart()) return; }
    if (ac.state === 'suspended' && ac.resume) ac.resume();
    var t = ac.currentTime + 0.005, i, g;
    if (k === 'tick') {            /* sehr oft: winziges Marimba-Tröpfchen, jedes Mal ein anderer Ton aus einer freundlichen Fünfton-Leiter */
      if (t - tnLastTick < 0.05) return; tnLastTick = t;
      tnTon('sine', TN_PENTA[Math.floor(Math.random() * TN_PENTA.length)], 0, t, 0.004, 0.045, 0.03);
      tnRausch(t, 0.001, 0.016, 0.014, 'bandpass', 2400 + Math.random() * 1400, 2000, 2.2);   /* Nachtschicht: winziges „Knusper“ beim Anbeißen */
      return;
    }
    if (k === 'plop') {            /* sehr oft: weicher Tropfen ins Loch */
      if (t - tnLastPlop < 0.08) return; tnLastPlop = t;
      i = 300 + Math.random() * 90; tnTon('sine', i, i * 0.42, t, 0.005, 0.075, 0.06); return;
    }
    if (k === 'knock') {           /* Kiste: dumpfes Holz-Klopfen */
      if (t - tnLastKnock < 0.04) return; tnLastKnock = t;
      tnTon('sine', 210, 120, t, 0.003, 0.08, 0.13); tnRausch(t, 0.002, 0.03, 0.07, 'bandpass', 900, 900, 1.2); return;
    }
    /* Nachtschicht 08.12.: eigene Geräusche für die Hindernisse (vorher klang alles wie „Ameisen kommen raus“) */
    if (k === 'kiste') {           /* Kiste bricht: Holz kracht, dumpfer Aufprall, Splitter klackern nach, kleines Glöckchen „geschafft“ */
      tnRausch(t, 0.002, 0.11, 0.16, 'bandpass', 2600, 700, 1.4);
      tnTon('sine', 150, 55, t, 0.004, 0.2, 0.22);
      for (i = 0; i < 5; i++) tnKling(380 + Math.random() * 520, t + 0.06 + i * 0.045 + Math.random() * 0.03, 0.05 - i * 0.007, 0.05, 0);
      tnKling(1319, t + 0.2, 0.05, 0.45, 1, tnWet); tnKling(1760, t + 0.28, 0.04, 0.5, 1, tnWet); return;
    }
    if (k === 'spinne') {          /* Spinne flitzt davon: schnelles Trippeln, das leiser wird, und ein kleines „Hui“ nach unten */
      for (i = 0; i < 9; i++) tnRausch(t + i * 0.034, 0.002, 0.016, 0.09 * (1 - i / 11), 'bandpass', 3400, 3400, 3);
      tnTon('sine', 1250, 480, t + 0.05, 0.01, 0.26, 0.065, tnWet); return;
    }
    if (k === 'tuer') {            /* Stahl-Schiebetür: kurzes metallisches Gleiten und ein Klick am Anschlag */
      tnRausch(t, 0.02, 0.16, 0.035, 'bandpass', 2400, 1300, 4);
      tnTon('triangle', 1900, 1900, t + 0.17, 0.002, 0.03, 0.03); tnTon('sine', 600, 420, t + 0.17, 0.002, 0.05, 0.05); return;
    }
    if (k === 'ui') {              /* Nachtschicht 08.12.: Knöpfe oben und in den Fenstern – ganz leises Holz-„Klick“ (vorher stumm) */
      if (t - tnLastUi < 0.06) return; tnLastUi = t;
      tnKling(1047, t, 0.06, 0.05, 0); tnRausch(t, 0.001, 0.012, 0.022, 'bandpass', 3200, 3200, 2); return;
    }
    if (k === 'tap') {             /* holziges „Tock“ */
      tnKling(392, t, 0.12, 0.09, 0); tnRausch(t, 0.002, 0.02, 0.03, 'bandpass', 1500, 1500, 1.5); return;
    }
    if (k === 'pop') {             /* Ameisen kommen raus: blubbernder Doppel-Hüpfer nach oben */
      tnTon('sine', 392, 700, t, 0.008, 0.1, 0.16, tnWet); tnTon('sine', 587, 1047, t + 0.07, 0.008, 0.12, 0.12, tnWet); return;
    }
    if (k === 'fest') {            /* Nachtschicht 08.12.: „Festgefahren“ – drei weiche Holztöne nach unten, wie ein freundliches „Ojemine“ */
      tnKling(784, t, 0.08, 0.22, 0, tnWet); tnKling(659, t + 0.13, 0.08, 0.22, 0, tnWet); tnKling(523, t + 0.26, 0.085, 0.5, 0, tnWet);
      tnZupf(131, t + 0.26, 0.07, 0.35); return;
    }
    if (k === 'no') {              /* sanftes „Mmh-mh“ */
      tnZupf(233, t, 0.13, 0.13); tnZupf(196, t + 0.14, 0.13, 0.2); return;
    }
    if (k === 'merge') {           /* Pärchen: zwei Töne finden sich und klingen zusammen */
      tnKling(659, t, 0.1, 0.18, 0, tnWet); tnKling(784, t + 0.09, 0.1, 0.18, 0, tnWet);
      tnKling(1047, t + 0.19, 0.09, 0.6, 1, tnWet); tnKling(1319, t + 0.19, 0.05, 0.5, 0, tnWet); return;
    }
    if (k === 'farbe') {           /* Farbe geschafft: Glöckchen-Dreiklang nach oben */
      /* Nachtschicht 08.12.: jede weitere fertige Farbe klingt eine Stufe höher – man hört, wie das Bild dem Ende zugeht */
      var dn = 0; for (i = 1; i < cnt.length; i++) if (!cnt[i]) dn++;
      g = Math.pow(2, [0, 0, 2, 4, 5, 7, 7, 9][Math.min(7, dn)] / 12);
      tnKling(784 * g, t, 0.075, 0.45, 1, tnWet); tnKling(1175 * g, t + 0.08, 0.075, 0.5, 1, tnWet); tnKling(1568 * g, t + 0.16, 0.07, 0.7, 1, tnWet); return;
    }
    if (k === 'rush') {            /* Endspurt: kleiner Aufgalopp (da-da-damm, da-da-damm, DING) mit Huf-Tupfern */
      var rf = [523, 523, 659, 659, 659, 784], rt = [0, 0.09, 0.18, 0.32, 0.41, 0.5];
      for (i = 0; i < 6; i++) {
        tnZupf(rf[i], t + rt[i], i % 3 === 2 ? 0.09 : 0.06, i % 3 === 2 ? 0.16 : 0.09, tnWet);
        tnTon('sine', 150, 70, t + rt[i], 0.003, 0.07, i % 3 === 2 ? 0.075 : 0.045);
      }
      tnRausch(t, 0.55, 0.66, 0.035, 'bandpass', 1200, 4000, 0.8);
      tnKling(1047, t + 0.64, 0.075, 0.6, 1, tnWet); tnZupf(523, t + 0.64, 0.075, 0.3, tnWet); return;
    }
    if (k === 'mauer') {           /* Mauer stürzt ein: dumpfes Poltern, Steine klackern nach */
      tnRausch(t, 0.01, 0.38, 0.13, 'lowpass', 700, 110, 0.7);
      tnTon('sine', 120, 48, t, 0.004, 0.3, 0.2);
      for (i = 0; i < 6; i++) { tnRausch(t + 0.05 + i * 0.05 + Math.random() * 0.03, 0.002, 0.025, 0.07 - i * 0.008, 'bandpass', 1500 + Math.random() * 900, 1500, 2.5); }
      return;
    }
    if (k === 'zaun') {            /* Zaun: Stöckchen rattert über die Latten */
      for (i = 0; i < 4; i++) { tnKling(520 - i * 45, t + i * 0.038, 0.1 - i * 0.012, 0.05, 0); }
      tnRausch(t, 0.004, 0.17, 0.04, 'bandpass', 1100, 700, 1); return;
    }
    /* Nachtschicht 08.12.: jeder Joker klingt nach dem, was er tut (vorher derselbe Zauber-Wusch für alle) */
    if (k === 'zurueck') {         /* Zurück: wie ein Band, das schnell zurückspult, dann ein weiches „Klack“ */
      tnTon('sine', 520, 1500, t, 0.01, 0.2, 0.05, tnWet); tnTon('triangle', 260, 760, t, 0.01, 0.2, 0.03);
      tnRausch(t, 0.02, 0.2, 0.03, 'bandpass', 900, 3200, 1.2);
      tnKling(784, t + 0.21, 0.07, 0.25, 0, tnWet); return;
    }
    if (k === 'platz') {           /* Platz +1: ein neuer Teller wird hingestellt – Porzellan-Klirren und ein Glöckchen */
      tnKling(1568, t, 0.05, 0.3, 1, tnWet); tnKling(2093, t + 0.03, 0.035, 0.25, 1, tnWet);
      tnTon('sine', 300, 260, t, 0.003, 0.08, 0.08); tnKling(1047, t + 0.14, 0.06, 0.5, 1, tnWet); return;
    }
    if (k === 'mischen') {         /* Mischen: Karten werden durchgeblättert (ein schnelles Rattern), am Ende ein „Tadaa“-Zupfer */
      for (i = 0; i < 12; i++) tnRausch(t + i * 0.028 + Math.random() * 0.008, 0.001, 0.02, 0.05, 'bandpass', 2600 + Math.random() * 1500, 2600, 1.8);
      tnRausch(t, 0.25, 0.35, 0.03, 'bandpass', 500, 2500, 1);
      tnZupf(659, t + 0.36, 0.08, 0.15, tnWet); tnZupf(988, t + 0.44, 0.08, 0.3, tnWet); return;
    }
    if (k === 'sterne') {          /* Nachtschicht 08.12.: Gewinn-Fenster – jeder Stern macht beim Aufploppen „pling“ (eine Stufe höher),
                                      mit Medaille („ohne Joker“) danach noch ein kleiner Glitzer-Lauf */
      for (i = 0; i < 3; i++) {
        tnKling([1319, 1568, 2093][i], t + 0.2 + i * 0.15, 0.06, 0.55, 1, tnWet);
        tnTon('sine', [2637, 3136, 4186][i], 0, t + 0.21 + i * 0.15, 0.003, 0.12, 0.014, tnWet);
      }
      if (!S.jok) for (i = 0; i < 5; i++) tnKling([2093, 2349, 2637, 3136, 3520][i], t + 0.8 + i * 0.05, 0.032, 0.4, 1, tnWet);
      return;
    }
    if (k === 'kombo') {           /* Lob bei Teller-Serie: Glöckchen, je länger die Serie, desto höher (Fünfton-Leiter) */
      i = Math.min(4, Math.max(0, (S.kN || 2) - 2)); g = [1047, 1175, 1319, 1568, 1760][i];
      tnKling(g, t + 0.06, 0.06, 0.4, 1, tnWet); tnKling(g * 1.5, t + 0.13, 0.045, 0.45, 1, tnWet); return;
    }
    if (k === 'start') {           /* Levelstart: leiser Luftzug und zwei helle Holztöne nach oben – „los geht's“ */
      tnRausch(t, 0.06, 0.26, 0.025, 'bandpass', 600, 2600, 0.9, tnWet);
      tnKling(784, t + 0.09, 0.07, 0.22, 0, tnWet); tnKling(1175, t + 0.2, 0.075, 0.4, 0, tnWet); return;
    }
    if (k === 'zuend') {           /* Bombe fällt: Zündschnur zischt */
      tnRausch(t, 0.01, 0.3, 0.16, 'bandpass', 4200, 6500, 0.9);
      for (i = 0; i < 6; i++) tnRausch(t + 0.02 + i * 0.045 + Math.random() * 0.02, 0.001, 0.008, 0.12, 'bandpass', 2500 + Math.random() * 2500, 3000, 2); return;
    }
    if (k === 'summ') {            /* 14.12. Glückskäfer: leises Flügel-Schwirren, beim Landen ein heller Kling */
      for (i = 0; i < 16; i++) tnRausch(t + i * 0.045, 0.004, 0.03, 0.045, 'bandpass', 900 + i * 30, 1500, 3);
      tnKling(1568, t + 0.76, 0.05, 0.35, 0, tnWet); tnKling(2093, t + 0.84, 0.05, 0.4, 0, tnWet); return;
    }
    if (k === 'joker') {           /* magisches „Wusch“ mit Glitzer am Ende */
      tnRausch(t, 0.26, 0.42, 0.09, 'bandpass', 350, 3800, 1.6, tnWet);
      tnTon('sine', 330, 1320, t, 0.2, 0.36, 0.05, tnWet);
      for (i = 0; i < 4; i++) tnKling([1319, 1568, 2093, 2637][i], t + 0.26 + i * 0.055, 0.05, 0.4, i === 3 ? 1 : 0, tnWet);
      return;
    }
    if (k === 'boom') {            /* satter, weicher Rumms */
      tnTon('sine', 105, 34, t, 0.006, 0.6, 0.45);
      tnTon('triangle', 160, 45, t, 0.004, 0.18, 0.16);
      tnRausch(t, 0.006, 0.55, 0.3, 'lowpass', 900, 90, 0.5, tnWet); return;
    }
    if (k === 'ufo') {             /* freundliches Sci-Fi-Wabern (1,6 s) */
      var o = ac.createOscillator(), o2 = ac.createOscillator(), lfo = ac.createOscillator(), ld = ac.createGain(), g2 = ac.createGain();
      g = ac.createGain();
      o.type = 'sine'; o2.type = 'triangle'; lfo.type = 'sine';
      o.frequency.setValueAtTime(440, t); o.frequency.linearRampToValueAtTime(700, t + 0.7); o.frequency.linearRampToValueAtTime(520, t + 1.6);
      o2.frequency.setValueAtTime(660, t); o2.frequency.linearRampToValueAtTime(1050, t + 0.7); o2.frequency.linearRampToValueAtTime(780, t + 1.6);
      lfo.frequency.setValueAtTime(5, t); lfo.frequency.linearRampToValueAtTime(9, t + 1.6); ld.gain.value = 55;
      lfo.connect(ld); ld.connect(o.frequency); ld.connect(o2.frequency);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.12); g.gain.setValueAtTime(0.05, t + 1.25); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      g2.gain.value = 0.3;
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(tnWet);
      o.start(t); o2.start(t); lfo.start(t); o.stop(t + 1.65); o2.stop(t + 1.65); lfo.stop(t + 1.65);
      return;
    }
    if (k === 'win') {             /* Fanfare: Trommelwirbel -> Bläser-Auftakt -> Akkord mit Becken, Glöckchen-Lauf und Funkeln */
      /* Trommelwirbel (0 … 0,36 s), wird lauter */
      var ws = ac.createBufferSource(), wf = ac.createBiquadFilter(), wt;
      g = ac.createGain(); ws.buffer = tnNoise; ws.loop = true; wf.type = 'bandpass'; wf.frequency.value = 1700; wf.Q.value = 0.7;
      g.gain.setValueAtTime(0.0001, t);
      for (i = 0; i < 9; i++) { wt = t + i * 0.04; g.gain.linearRampToValueAtTime(0.03 + i * 0.008, wt + 0.006); g.gain.linearRampToValueAtTime(0.008 + i * 0.002, wt + 0.038); }
      g.gain.linearRampToValueAtTime(0.0001, t + 0.39);
      ws.connect(wf); wf.connect(g); g.connect(tnOut); ws.start(t); ws.stop(t + 0.42);
      /* Bläser: G – C – E – G(lang), darunter der Akkord */
      tnBlaeser([[392, 0, 0.12], [523, 0.12, 0.12], [659, 0.24, 0.12], [784, 0.36, 1.1]], t, 0.075, tnWet);
      tnBlaeser([[523, 0.36, 1.05]], t, 0.04, tnWet);
      tnBlaeser([[659, 0.36, 1.05]], t, 0.035, tnWet);
      /* Pauke + Bass + Becken auf die Eins */
      tnTon('sine', 170, 62, t + 0.36, 0.004, 0.3, 0.22);
      tnTon('sine', 131, 131, t + 0.36, 0.02, 0.9, 0.12);
      tnRausch(t + 0.36, 0.006, 1.1, 0.055, 'highpass', 5200, 5200, 0.5, tnWet);
      /* Glöckchen-Lauf nach oben */
      for (i = 0; i < 5; i++) tnKling([1047, 1319, 1568, 2093, 2637][i], t + 0.44 + i * 0.085, 0.055, 0.65, i === 4 ? 1 : 0, tnWet);
      /* Funkeln obendrauf */
      for (i = 0; i < 6; i++) tnTon('sine', [2093, 2637, 3136, 3520, 4186][Math.floor(Math.random() * 5)], 0, t + 0.95 + i * 0.12 + Math.random() * 0.05, 0.004, 0.22, 0.02, tnWet);
      return;
    }
  } catch (e) {}
}
function vib(p) { if (!S.vib) return; try { if (window.navigator && window.navigator.vibrate) window.navigator.vibrate(p); } catch (e) {} }
function toast(msg, ms) {
  toastEl.textContent = msg; toastEl.classList.add('ag-on'); clearTimeout(toastT);
  toastT = setTimeout(function () { toastEl.classList.remove('ag-on'); }, ms || 2600);
}
function wig(e) { if (!e) return; e.classList.remove('ag-wig'); void e.offsetWidth; e.classList.add('ag-wig'); }

/* ---- Bild aufbauen ---- */
function lrng(sd) { var s = (sd % 2147483646) + 1; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
/* 08.12. abends (sein Wunsch): am Anfang kleine Bilder mit großen Klötzchen (20 x 15), alle 10 Level etwas größer,
   ab Level 101 volle Größe 60 x 45. Schwere Level eine Stufe größer. */
/* 09.12. (sein Wunsch „tausende Level, Bilder bis 100 × 75“): ab Level 101 wechseln die Größen – jedes 5. Level ein großes
   Bild (80 × 60), ab Level 160 jedes 10. ein Riesen-Bild (100 × 75), dazwischen 60 × 45. Zoomen geht mit zwei Fingern oder 🔍 Lupe. */
function gridSize(n, hard) {
  if (n <= 100) { var w = 20 + 4 * Math.min(10, Math.floor((n - 1) / 10)); if (hard && w < 60) w += 4; return w; }
  if (n >= 160 && n % 10 === 0) return 100;
  return n % 5 === 0 ? 80 : 60;
}
/* ---- Stufe 3: welches Bild in welchem Level (08.12., sein Wunsch „deutlich mehr Motive, nicht fünfmal den Leuchtturm“) ----
   Level 1–14: die vertrauten Motive (überarbeitet) in der gewohnten Reihenfolge.
   Danach im Wechsel: jedes dritte Level eine gemalte Szene, dazwischen Bilder aus den Emoji des Handys – in einer festen,
   gemischten Reihenfolge. So wiederholt sich lange nichts, und dasselbe Level zeigt trotzdem immer dasselbe Bild. */
var ERSTE = ['hund', 'ballon', 'haus', 'burger', 'katze', 'pilz', 'eis', 'marienkaefer', 'regenbogen', 'segelboot', 'fisch', 'kaktus', 'leuchtturm', 'rakete'];
var motivHand = null, motivIds = null, permH = null, permE = null, permK = null;
function mischen(n, sd) { var a = [], i, j, t, r = lrng(sd); for (i = 0; i < n; i++) a.push(i); for (i = n - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function motivFuer(n) {
  var M = window.AgMotive, E = window.AgEmoji, i, k, H;
  if (!M || !M.length || !window.AgBild) return null;
  if (!motivHand) {
    motivHand = M.slice(); motivIds = {};
    for (i = 0; i < M.length; i++) motivIds[M[i].id] = M[i];
    permH = mischen(motivHand.length, 4711);
    /* Nachtschicht 08.12.: die 14 Bilder vom Anfang (Hund, Eis, Segelboot …) erst ans Ende der Runde –
       vorher kam z. B. das Segelboot schon in Level 33 wieder. Jetzt erst alle anderen handgemalten Bilder. */
    var erst = {}; for (i = 0; i < ERSTE.length; i++) erst[ERSTE[i]] = 1;
    permH = permH.filter(function (j) { return !erst[motivHand[j].id]; }).concat(permH.filter(function (j) { return erst[motivHand[j].id]; }));
    permE = E && E.anzahl ? mischen(E.anzahl, 815) : [];
    /* Nachtschicht 08.12.: aussortierte Beinahe-Doppelte (fünf einfarbige Herzen, drei Erdkugeln …) überspringen */
    if (E && E.liste) permE = permE.filter(function (j) { return !(E.liste[j] && E.liste[j].aus); });
    /* Nachtschicht 08.12.: Sorten gut verteilen. Vorher kamen z. B. „Küken“ + „Küken“ direkt hintereinander (Level 202/203)
       und am Anfang 5 Smileys in 20 Leveln. Jetzt: keine zwei Tiere direkt hintereinander, andere Sorten mit mindestens
       2 Bildern Abstand, Smileys (sehen sich alle ähnlich) mit mindestens 12. Passt eins nicht, wird es mit dem nächsten
       passenden weiter hinten getauscht – die Reihenfolge bleibt fest (für alle gleich). */
    if (E && E.liste) {
      var sorte = function (j) { var x = E.liste[permE[j]]; return x ? x.kat : ''; },
        abst = function (s) { return s === 'Caritas' ? 12 : (s === 'Animales' ? 1 : 2); },
        passt = function (j, pos) { var s = sorte(j), q; if (pos <= 7 && s === 'Caritas') return false;   /* die kleinen Level am Anfang haben oft schon einen (bis Level 26 keiner mehr) */
          for (q = Math.max(0, pos - abst(s)); q < pos; q++) if (sorte(q) === s) return false; return true; },
        u, tt;
      for (i = 1; i < permE.length; i++) {
        if (passt(i, i)) continue;
        for (u = i + 1; u < permE.length; u++) if (passt(u, i)) { tt = permE[i]; permE[i] = permE[u]; permE[u] = tt; break; }
      }
    }
  }
  H = motivHand.length;
  if (n <= ERSTE.length) return motivIds[ERSTE[n - 1]] || motivHand[permH[(n - 1) % H]];
  k = n - ERSTE.length - 1;
  if (!permE.length) return motivHand[permH[k % H]];
  /* 14.12.: Bildwerk – neun Bildarten im Wechsel (Landschaften, Muster, Szenen, Schattenrisse, Medaillons …), jede in eigener
     Farbstimmung. Vorher kam nur „gemaltes Motiv“ oder „ein Emoji in der Mitte“ – das fühlte sich nach denselben Leveln an. */
  if (window.AgBildwerk) {
    HELFER.handAnzahl = H;
    try { var mb = AgBildwerk.fuer(n, GW, HELFER); if (mb) return mb; } catch (e) { if (window.console) console.warn('Bildwerk', e); }
  }
  if (k % 3 === 0) return motivHand[permH[Math.floor(k / 3) % H]];
  return emojiMotiv(k - Math.floor(k / 3) - 1);
}
var HELFER = { handAnzahl: 1, hand: function (i) { return motivHand[permH[i % motivHand.length]]; }, emoji: function (i) { return emojiMotiv(i); } };
/* das i-te Emoji-Bild der festen Reihenfolge (kleine Bilder nehmen nur gut erkennbare Emoji) */
function emojiMotiv(i) {
  var E = window.AgEmoji;
  try {
    i = ((i % permE.length) + permE.length) % permE.length;
    /* kleine Bilder (bis 24 Klötzchen breit): nur Emoji, die auch grob noch klar erkennbar sind (Fable-Empfehlung) */
    /* Nachtschicht 08.12.: vorher hieß es „sonst das nächste einfache“ – dabei konnten zwei Level auf demselben Emoji landen,
       und am Handy kamen in Level 19 und 20 zwei Smileys hintereinander. Jetzt eine eigene Reihe einfacher Emoji vom Ende der
       Liste (die brauchen die großen Level bis 600 nie), nie zweimal dieselbe Sorte hintereinander. */
    if (GW <= 24 && E.einfach) {
      if (!permK) {
        permK = []; var lk = '', t, e0;
        for (t = permE.length - 1; t >= 0 && permK.length < 16; t--) {
          e0 = E.liste && E.liste[permE[t]];
          if (e0 && (e0.kat === 'Ropa' || e0.kat === 'Cosas')) continue;   /* klein kaum zu erkennen (Schal, Schwamm …) */
          if (E.einfach(permE[t]) && (!e0 || e0.kat !== lk)) { permK.push(permE[t]); lk = e0 ? e0.kat : ''; }
        }
      }
      if (i < permK.length) return E.motiv(permK[i]);
      for (var t2 = 0; t2 < permE.length && !E.einfach(permE[i]); t2++) i = (i + 1) % permE.length;
    }
    return E.motiv(permE[i]);
  } catch (e) { return motivHand[permH[i % motivHand.length]]; }
}
/* Motiv ins Raster malen. Nur wenn es wirklich ein Bild ergibt (mindestens 3 Farben), sonst false → altes Motiv */
function malMotiv(m, r) {
  var P, i, used = {}, nf = 0;
  if (!m || typeof m.mal !== 'function') return false;
  try {
    P = AgBild.makeP(GW, GH, KEYS, m.pal || TH.pal); P.bg('c'); m.mal(P, r);   /* 14.12.: Bildwerk-Bilder bringen eigene Farben mit */
    for (i = 0; i < P.grid.length; i++) if (!used[P.grid[i]]) { used[P.grid[i]] = 1; nf++; }
    if (nf < 3) return false;
    PG.set(P.grid);
  } catch (e) { if (window.console) console.warn('Motiv ' + m.id + ' ging nicht:', e); return false; }
  S.motiv = m; S.bgThema = m.bg || null;
  return true;
}
function buildGrid(n) {
  var r = lrng(n * 7919 + 17), i, x, y, k, t, used = [], order = [], K, map = [], keep = [], best, bd, d, a, b, si, minCnt;
  GW = S.eigen ? S.eigen.w : gridSize(n, S.hard); GH = GW * 3 / 4; RW = GW + 2; RH = GH + 2;
  CARRY = GW * GH >= 7000 ? 3 : (GW * GH >= 4000 ? 2 : 1);   /* 09.12.: bei großen Bildern trägt eine Ameise 2–3 Klötzchen */
  grid = new Uint8Array(GW * GH); mask = new Uint8Array(GW * GH); res = new Uint8Array(GW * GH); PG = new Uint8Array(GW * GH);
  crate = new Uint8Array(GW * GH); web = new Uint8Array(GW * GH); crates = []; spiders = [];
  reach = new Int16Array(GW * GH); dist = new Int16Array(RW * RH); par = new Int16Array(RW * RH); Q = new Int16Array(RW * RH);
  if (tmp.length < RW * RH) tmp = new Int16Array(RW * RH);
  if (S.eigen) {   /* 09.12. 📷 eigenes Foto: Raster und Farben kommen fertig aus fotoRechnen() */
    S.scene = 0; S.motiv = { name: S.eigen.name }; S.bgThema = null;
    pal = [mkCol(TH.neutral)];
    var ew = []; for (i = 0; i <= S.eigen.pal.length; i++) ew.push(0);
    for (i = 0; i < S.eigen.g.length; i++) ew[S.eigen.g[i]]++;
    var ep = farbenSpreizen(S.eigen.pal, ew.slice(1));
    for (i = 0; i < ep.length; i++) pal.push(mkCol(ep[i]));
    grid.set(S.eigen.g); PG.set(S.eigen.g);
    cnt = []; lists = []; rp = [];
    for (i = 0; i < pal.length; i++) { cnt.push(0); lists.push([]); rp.push(0); }
    recount(); return;
  }
  r(); r();
  si = n <= TH.order.length ? TH.order[n - 1] : Math.floor(r() * SCENES.length);
  S.scene = si; S.motiv = null; S.bgThema = null;
  pBg('c');
  /* Stufe 3: Bild aus der großen Motiv-Sammlung (gemalte Motive + Szenen + Emoji-Bilder). Klappt das nicht, das alte Motiv. */
  if (!malMotiv(motivFuer(n), r)) SCENES[si](r);
  /* gespiegelt wird nur noch bei den alten Ersatz-Motiven – die neuen haben Licht von links oben (und Emoji sollen nicht verdreht sein) */
  if (!S.motiv && n > TH.order.length && r() < 0.5) for (y = 0; y < GH; y++) for (x = 0; x < GW / 2; x++) { t = PG[y * GW + x]; PG[y * GW + x] = PG[y * GW + GW - 1 - x]; PG[y * GW + GW - 1 - x] = t; }
  for (i = 0; i <= KEYS.length; i++) used[i] = 0;
  for (i = 0; i < PG.length; i++) used[PG[i]]++;
  for (i = 1; i <= KEYS.length; i++) if (used[i] > 0) order.push(i);
  order.sort(function (p, q) { return used[q] - used[p]; });
  K = clamp(8 + Math.floor((n - 1) / 6), 8, 12); minCnt = Math.max(3, Math.round(GW * GH * 0.004));
  var FP = (S.motiv && S.motiv.pal) || TH.pal;   /* 14.12.: Farben des Bildes (Bildwerk) oder die normale Palette */
  var fw = farbWahl(order, used, FP, K, minCnt);
  pal = [mkCol(TH.neutral)];
  for (i = 0; i < fw.hx.length; i++) pal.push(mkCol(fw.hx[i]));
  for (i = 0; i < PG.length; i++) grid[i] = fw.map[PG[i]];
  cnt = []; lists = []; rp = [];
  for (i = 0; i < pal.length; i++) { cnt.push(0); lists.push([]); rp.push(0); }
  recount();
}
/* 14.12. abends („Wie soll man die Graustufen auseinanderhalten?“): welche Farben ein Bild als eigene Würfel-Farben bekommt.
   1. Nach Häufigkeit; eine Farbe, die einer schon gewählten fast gleicht (Lab-Abstand < FARB_MISCH), wird keine eigene.
   2. Zu ähnliche Farben auseinanderziehen (farbenSpreizen) – große Flächen wie Himmel und Boden bleiben dabei fast wie gemalt.
   3. Was danach immer noch zu ähnlich ist (< FARB_MIN), geht in der häufigeren auf.
   4. Übrige Farben gehen in der ähnlichsten auf (Lab, nicht RGB – sonst wurde Creme zu Rosa statt zu Weiß).
   Spiel und Vorschaubild rechnen beide hiermit, Bild und Würfel benutzen dieselbe Liste → sehen immer gleich aus. */
var FARB_MISCH = 12, FARB_ZIEL = 20, FARB_MIN = 14, FARB_MAXL = 9;
function labVon(h) { var a = hex2rgb(h); return zuLab(a[0], a[1], a[2]); }
function labAbst(p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }
function farbWahl(order, used, FP, K, minCnt) {
  var keep = [], lab = [], i, t, la, hx = [], w, L2, map = [], fertig, best, bd, d;
  for (i = 0; i < order.length; i++) {
    if (!(i < 2 || (keep.length < K && used[order[i]] >= minCnt))) continue;
    la = labVon(FP[KEYS.charAt(order[i] - 1)]);
    for (t = 0; t < lab.length; t++) if (labAbst(la, lab[t]) < FARB_MISCH) break;
    if (t < lab.length) continue;
    keep.push(order[i]); lab.push(la);
  }
  if (keep.length < 2 && order.length > 1 && keep.indexOf(order[1]) < 0) { keep.push(order[1]); lab.push(labVon(FP[KEYS.charAt(order[1] - 1)])); }
  do {
    hx = []; w = [];
    for (i = 0; i < keep.length; i++) { hx.push(FP[KEYS.charAt(keep[i] - 1)]); w.push(used[keep[i]]); }
    hx = farbenSpreizen(hx, w); L2 = hx.map(labVon); fertig = true;
    for (i = 0; i < keep.length && fertig && keep.length > 2; i++)
      for (t = i + 1; t < keep.length; t++) if (labAbst(L2[i], L2[t]) < FARB_MIN) { keep.splice(t, 1); lab.splice(t, 1); fertig = false; break; }
  } while (!fertig);
  for (i = 0; i < keep.length; i++) map[keep[i]] = i + 1;
  for (i = 0; i < order.length; i++) {
    if (map[order[i]]) continue;
    la = labVon(FP[KEYS.charAt(order[i] - 1)]); best = 0; bd = 1e9;
    for (t = 0; t < keep.length; t++) { d = labAbst(la, lab[t]); if (d < bd) { bd = d; best = t; } }
    map[order[i]] = best + 1;
  }
  return { keep: keep, hx: hx, map: map };
}
/* zieht zu ähnliche Farben auseinander: die hellere wird heller, die dunklere dunkler (Farbton bleibt). Die seltenere Farbe gibt
   mehr nach (w = Anzahl Klötzchen), keine wandert weiter als FARB_MAXL – so behält das Bild seine Stimmung. */
function farbenSpreizen(hx, w) {
  var n = hx.length, L0 = [], L = [], it, i, j, d, p, q, need, wp, np, nq, bewegt, aus = [], cap = [], sum = 0;
  for (i = 0; i < n; i++) { L0.push(labVon(hx[i])); L.push(L0[i].slice()); sum += w ? w[i] : 0; }
  for (i = 0; i < n; i++) cap.push(w && sum > 0 && w[i] / sum >= 0.15 ? 3 : FARB_MAXL);   /* große Flächen (Himmel, Boden) rücken kaum */
  for (it = 0; it < 30; it++) {
    bewegt = false;
    for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
      d = labAbst(L[i], L[j]); if (d >= FARB_ZIEL) continue;
      if (L[i][0] >= L[j][0]) { p = i; q = j; } else { p = j; q = i; }
      wp = w && (w[p] + w[q]) > 0 ? w[q] / (w[p] + w[q]) : 0.5;
      need = Math.min(3, (FARB_ZIEL - d) * 0.5);
      np = clamp(L[p][0] + need * wp * 2, Math.max(6, L0[p][0] - cap[p]), Math.min(97, L0[p][0] + cap[p]));
      nq = clamp(L[q][0] - need * (1 - wp) * 2, Math.max(6, L0[q][0] - cap[q]), Math.min(97, L0[q][0] + cap[q]));
      if (Math.abs(np - L[p][0]) + Math.abs(nq - L[q][0]) > 0.01) bewegt = true;
      L[p][0] = np; L[q][0] = nq;
    }
    if (!bewegt) break;
  }
  for (i = 0; i < n; i++) aus.push(Math.abs(L[i][0] - L0[i][0]) < 0.5 ? hx[i] : ausLab(L[i][0], L[i][1], L[i][2]));
  return aus;
}
function recount() { var i; for (i = 0; i < cnt.length; i++) cnt[i] = 0; S.left = 0; for (i = 0; i < grid.length; i++) if (grid[i]) { cnt[grid[i]]++; S.left++; } }
function makeMask() {
  var b, x, y, k, n, blobs = S.hard ? 4 : 3, len = Math.round(13 * GW * GW / 1024);
  for (k = 0; k < mask.length; k++) mask[k] = 0;
  if (!S.F.mask) return;
  for (b = 0; b < blobs; b++) {
    x = 3 + Math.floor(rnd() * (GW - 6)); y = 3 + Math.floor(rnd() * (GH - 6));
    for (k = 0; k < len; k++) {
      mask[y * GW + x] = 1; mask[y * GW + x + 1] = 1;
      n = Math.floor(rnd() * 4); x = clamp(x + DX[n], 2, GW - 4); y = clamp(y + DY[n], 2, GH - 3);
    }
  }
}

/* ---- Hindernisse im Bild: Holzkisten und Spinnennetze ---- */
function rebuildLocks() {
  var i, k, c, x, y, sp;
  for (i = 0; i < crate.length; i++) { crate[i] = 0; web[i] = 0; }
  for (k = 0; k < crates.length; k++) { c = crates[k]; for (y = 0; y < c.s; y++) for (x = 0; x < c.s; x++) crate[(c.y + y) * GW + c.x + x] = k + 1; }
  for (k = 0; k < spiders.length; k++) { sp = spiders[k]; for (i = 0; i < sp.cells.length; i++) web[sp.cells[i]] = k + 1; }
  bfsDirty = true;
}
function crateSize() { return Math.max(3, Math.round(GW / 11)); }
function makeObstacles(n) {
  var cs = crateSize(), wr = Math.max(2, GW / 16), wc = Math.ceil(wr), m = wc + 3, nc, ns, k, tries, x, y, ok, dx, dy, i, cells, occ = new Uint8Array(GW * GH);
  crates = []; spiders = [];
  nc = S.F.crate ? (S.F.intro === 'crate' ? 1 : 1 + (n > 60 ? 1 : 0) + (n > 150 ? 1 : 0) + (S.hard ? 1 : 0)) : 0;   /* zum Kennenlernen nur eine */
  ns = S.F.spider ? (S.F.intro === 'spider' ? 1 : 1 + (n > 100 ? 1 : 0) + (S.hard ? 1 : 0)) : 0;
  for (k = 0, tries = 0; k < nc && tries < 80; tries++) {
    x = 3 + Math.floor(rnd() * (GW - cs - 6)); y = 3 + Math.floor(rnd() * (GH - cs - 6)); ok = true;
    for (dy = -1; dy <= cs && ok; dy++) for (dx = -1; dx <= cs; dx++) if (occ[(y + dy) * GW + x + dx]) { ok = false; break; }
    if (!ok) continue;
    for (dy = 0; dy < cs; dy++) for (dx = 0; dx < cs; dx++) occ[(y + dy) * GW + x + dx] = 1;
    crates.push({ x: x, y: y, s: cs, n: k === 0 ? 3 : 2 + Math.floor(rnd() * 3), sh: 0, kill: false }); k++;
  }
  for (k = 0, tries = 0; k < ns && tries < 80; tries++) {
    x = m + Math.floor(rnd() * (GW - 2 * m)); y = m + Math.floor(rnd() * (GH - 2 * m)); ok = true; cells = [];
    for (dy = -wc; dy <= wc && ok; dy++) for (dx = -wc; dx <= wc; dx++) {
      if (dx * dx + dy * dy > wr * wr + 0.5) continue;
      i = (y + dy) * GW + x + dx; if (occ[i]) { ok = false; break; }
      cells.push(i);
    }
    if (!ok) continue;
    for (i = 0; i < cells.length; i++) occ[cells[i]] = 1;
    spiders.push({ x: x, y: y, r: wr, cells: cells, ph: rnd() * 6, kill: false }); k++;
  }
  for (i = 0; i < occ.length; i++) if (occ[i]) mask[i] = 0;
  rebuildLocks();
}
/* ---- 08.12.: Zaun (sein Wunsch „Inseln / Rand umpuzzeln“, ab Level 90) ----
   Rund ums Bild steht ein Holzzaun mit ein oder zwei Lücken unten – nur dort kommen die Ameisen hinein. Dazu Zaunstücke
   mitten im Bild: gerade Stücke oder eine „Insel“ (drei Seiten zu, eine offen). Unter einem Zaunstück im Bild liegen ganz
   normale Klötzchen – so ergibt es am Ende immer das ganze Bild. Ist rund um ein Zaunstück alles weggefressen, fällt es um.
   Felder: fence[] im Rahmen-Raster (RW x RH, Bild ab 1,1); fenceSegs = Zaunstücke mit ihren Nachbar-Klötzchen (adj). */
function makeFence() {
  var x, y, k, i, w, gaps = [], run, lists = [], a, b, hx, hy, rim, inner, tries, L, x0, y0, ok, cells, typ, w0, h0, open, sides, sd;
  fence = new Uint8Array(RW * RH); fenceSegs = []; curFence = fence;
  if (!S.F.fence && !S.F.wand && !S.F.seil) return;
  var meta = [];   /* 09.12.: je Zaunstück: { stein } = Mauer im Bild, { seil, knoten } = Seil mit Knoten-Klötzchen */
  rim = !!S.F.fence && (S.F.intro === 'fence' || rnd() < 0.6);
  inner = !!S.F.fence && S.F.intro !== 'fence' && (!rim || rnd() < 0.55);
  function inGap(xx) { for (var q = 0; q < gaps.length; q++) if (xx >= gaps[q] && xx < gaps[q] + w) return true; return false; }
  function free(xx, yy) {   /* frei = im Bild, keine Kiste/kein Netz, und kein anderes Zaunstück direkt daneben (sonst könnte es eine Ecke ganz einsperren) */
    var q, ax, ay;
    if (xx < 3 || yy < 3 || xx > GW - 2 || yy > GH - 2) return false;
    q = (yy - 1) * GW + xx - 1; if (crate[q] || web[q]) return false;
    for (ay = yy - 1; ay <= yy + 1; ay++) for (ax = xx - 1; ax <= xx + 1; ax++) if (fence[ay * RW + ax]) return false;
    return true;
  }
  if (rim) {
    w = S.hard ? 2 : 3;
    if (S.hard || rnd() < 0.4) gaps.push(3 + Math.floor(rnd() * (GW - 4 - w)));
    else { gaps.push(2 + Math.floor(rnd() * (GW / 2 - 3 - w))); gaps.push(Math.floor(GW / 2) + 1 + Math.floor(rnd() * (GW / 2 - 3 - w))); }
    run = [];
    for (x = 0; x < RW; x++) { if (inGap(x)) { if (run.length) { lists.push(run); run = []; } continue; } run.push((RH - 1) * RW + x); }
    if (run.length) lists.push(run);
    hy = Math.floor(RH / 2); hx = Math.floor(RW / 2);
    a = []; b = []; for (y = 1; y < RH - 1; y++) (y < hy ? a : b).push(y * RW); lists.push(a, b);
    a = []; b = []; for (y = 1; y < RH - 1; y++) (y < hy ? a : b).push(y * RW + RW - 1); lists.push(a, b);
    a = []; b = []; for (x = 0; x < RW; x++) (x < hx ? a : b).push(x); lists.push(a, b);
    for (k = 0; k < lists.length; k++) for (i = 0; i < lists[k].length; i++) fence[lists[k][i]] = 1;
  }
  if (inner) {
    for (k = 0, tries = 0; k < (S.hard ? 2 : 1) && tries < 40; tries++) {
      typ = rnd(); cells = []; ok = true; sides = [];
      if (typ < 0.4) {   /* Insel: Rechteck, drei Seiten Zaun, eine offen */
        w0 = Math.max(6, Math.round(GW * (0.28 + rnd() * 0.14))); h0 = Math.max(5, Math.round(GH * (0.3 + rnd() * 0.14)));
        x0 = 3 + Math.floor(rnd() * (GW - w0 - 4)); y0 = 3 + Math.floor(rnd() * (GH - h0 - 4)); open = Math.floor(rnd() * 4);
        sd = [[], [], [], []];
        for (x = x0; x < x0 + w0; x++) { sd[0].push([x, y0]); sd[2].push([x, y0 + h0 - 1]); }
        for (y = y0 + 1; y < y0 + h0 - 1; y++) { sd[3].push([x0, y]); sd[1].push([x0 + w0 - 1, y]); }
        for (i = 0; i < 4; i++) if (i !== open) sides.push(sd[i]);
      } else if (typ < 0.7) {   /* gerades Stück quer */
        L = Math.round(GW * (0.35 + rnd() * 0.25)); x0 = 3 + Math.floor(rnd() * (GW - L - 4)); y0 = 4 + Math.floor(rnd() * (GH - 8));
        a = []; for (x = x0; x < x0 + L; x++) a.push([x, y0]); sides.push(a);
      } else {   /* gerades Stück hochkant */
        L = Math.round(GH * (0.4 + rnd() * 0.25)); y0 = 3 + Math.floor(rnd() * (GH - L - 4)); x0 = 4 + Math.floor(rnd() * (GW - 8));
        a = []; for (y = y0; y < y0 + L; y++) a.push([x0, y]); sides.push(a);
      }
      for (i = 0; i < sides.length && ok; i++) for (x = 0; x < sides[i].length; x++) if (!free(sides[i][x][0], sides[i][x][1])) { ok = false; break; }
      if (!ok) continue;
      for (i = 0; i < sides.length; i++) {
        a = [];
        for (x = 0; x < sides[i].length; x++) { y = sides[i][x][1] * RW + sides[i][x][0]; a.push(y); fence[y] = 1; mask[(sides[i][x][1] - 1) * GW + sides[i][x][0] - 1] = 0; }
        lists.push(a);
      }
      k++;
    }
  }
  /* 09.12. 🧱 Mauern im Bild: mehrere Stücke in Steinoptik – gerade, Winkel, Kamm oder Insel. Jede Seite ist ein eigenes
     Stück und fällt um, sobald rundherum alles weggefressen ist (wie beim Zaun – so bleibt alles lösbar). */
  function setze(sds, m) {
    var q, p, ok2 = true, arr;
    for (q = 0; q < sds.length && ok2; q++) for (p = 0; p < sds[q].length; p++) if (!free(sds[q][p][0], sds[q][p][1])) { ok2 = false; break; }
    if (!ok2) return false;
    for (q = 0; q < sds.length; q++) {
      arr = [];
      for (p = 0; p < sds[q].length; p++) { y = sds[q][p][1] * RW + sds[q][p][0]; arr.push(y); fence[y] = 1; mask[(sds[q][p][1] - 1) * GW + sds[q][p][0] - 1] = 0; }
      lists.push(arr); meta[lists.length - 1] = m;
    }
    return true;
  }
  if (S.F.wand) {
    var nw = S.F.intro === 'wand' ? 2 : 2 + (S.level > 300 ? 1 : 0) + (S.hard ? 1 : 0), form, L1, L2, sx, sy, zz;
    for (k = 0, tries = 0; k < nw && tries < 80; tries++) {
      form = S.F.intro === 'wand' ? (k ? 'L' : 'g') : ['g', 'g', 'L', 'L', 'k', 'u'][Math.floor(rnd() * 6)];
      L1 = Math.max(4, Math.round(GW * (0.18 + rnd() * 0.16))); L2 = Math.max(3, Math.round(GH * (0.18 + rnd() * 0.16)));
      x0 = 3 + Math.floor(rnd() * (GW - L1 - 4)); y0 = 3 + Math.floor(rnd() * (GH - L2 - 4));
      sx = rnd() < 0.5; sy = rnd() < 0.5; sides = [];
      if (form === 'g') {
        a = []; if (rnd() < 0.5) for (x = 0; x < L1; x++) a.push([x0 + x, y0]); else for (y = 0; y < L2 + 2; y++) a.push([x0, y0 + y]);
        sides.push(a);
      } else if (form === 'L') {   /* Winkel: waagrechter Arm + senkrechter Arm an einer Ecke */
        a = []; b = []; zz = sy ? y0 + L2 - 1 : y0;
        for (x = 0; x < L1; x++) a.push([x0 + x, zz]);
        for (y = 1; y < L2; y++) b.push([sx ? x0 + L1 - 1 : x0, sy ? zz - y : zz + y]);
        sides.push(a, b);
      } else if (form === 'k') {   /* Kamm: eine Linie mit drei kurzen Zähnen */
        a = []; for (x = 0; x < L1 + 4; x++) a.push([x0 + x, y0]); sides.push(a);
        for (i = 0; i < 3; i++) { b = []; for (y = 1; y <= 3; y++) b.push([x0 + 1 + Math.round(i * (L1 + 1) / 2), y0 + y]); sides.push(b); }
      } else {   /* U: drei Seiten, eine offen */
        open = Math.floor(rnd() * 4); sd = [[], [], [], []];
        for (x = x0; x < x0 + L1; x++) { sd[0].push([x, y0]); sd[2].push([x, y0 + L2 - 1]); }
        for (y = y0 + 1; y < y0 + L2 - 1; y++) { sd[3].push([x0, y]); sd[1].push([x0 + L1 - 1, y]); }
        for (i = 0; i < 4; i++) if (i !== open) sides.push(sd[i]);
      }
      if (setze(sides, { stein: true })) k++;
    }
  }
  /* 09.12. 🪢 Seil: gerades Stück über dem Bild; am einen Ende liegt das Knoten-Klötzchen (bunter Ring) – ist es gefressen,
     fällt das Seil (egal, was sonst noch drumherum liegt). */
  if (S.F.seil) {
    var ns2 = S.F.intro === 'seil' ? 1 : 1 + (rnd() < 0.4 ? 1 : 0), kn2, quer, ende;
    for (k = 0, tries = 0; k < ns2 && tries < 80; tries++) {
      quer = rnd() < 0.5; a = [];
      if (quer) { L = Math.round(GW * (0.3 + rnd() * 0.2)); x0 = 4 + Math.floor(rnd() * (GW - L - 7)); y0 = 4 + Math.floor(rnd() * (GH - 8)); for (x = 0; x < L; x++) a.push([x0 + x, y0]); }
      else { L = Math.round(GH * (0.35 + rnd() * 0.2)); y0 = 4 + Math.floor(rnd() * (GH - L - 7)); x0 = 4 + Math.floor(rnd() * (GW - 8)); for (y = 0; y < L; y++) a.push([x0, y0 + y]); }
      ende = rnd() < 0.5 ? -1 : L;   /* Knoten vor dem Anfang oder hinter dem Ende */
      kn2 = quer ? [x0 + ende, y0] : [x0, y0 + ende];
      i = (kn2[1] - 1) * GW + kn2[0] - 1;
      if (kn2[0] < 2 || kn2[1] < 2 || kn2[0] > GW - 1 || kn2[1] > GH - 1 || !grid[i] || crate[i] || web[i]) continue;
      if (!free(kn2[0], kn2[1])) continue;
      if (setze([a], { seil: true, knoten: i })) k++;
    }
  }
  /* Zaunstücke nummerieren, dann die Nachbar-Klötzchen jedes Stücks merken (andere Zaunfelder zählen nicht mit) */
  for (k = 0; k < lists.length; k++) for (i = 0; i < lists[k].length; i++) fence[lists[k][i]] = k + 1;
  for (k = 0; k < lists.length; k++) {
    var adj = [], seen = {}, c, cx, cy, d, nx, ny, q;
    for (i = 0; i < lists[k].length; i++) {
      c = lists[k][i]; cx = c % RW; cy = (c / RW) | 0;
      for (d = 0; d < 4; d++) {
        nx = cx + DX[d]; ny = cy + DY[d];
        if (nx < 1 || ny < 1 || nx > GW || ny > GH || fence[ny * RW + nx]) continue;
        q = (ny - 1) * GW + nx - 1; if (!seen[q]) { seen[q] = 1; adj.push(q); }
      }
    }
    fenceSegs.push({ cells: lists[k], adj: adj, stein: !!(meta[k] && meta[k].stein), seil: !!(meta[k] && meta[k].seil), knoten: meta[k] && meta[k].seil ? meta[k].knoten : -1 });
  }
}
/* Zaunstücke umwerfen, um die herum alles weggefressen ist (g = Bild, fz = Zaun, mit dem gerechnet wird). gone: umgefallene Stücke */
function fenceFree(g, fz, gone) {
  var k, s, j, ok, any = false;
  for (k = 0; k < fenceSegs.length; k++) {
    s = fenceSegs[k]; if (!s.cells.length || !fz[s.cells[0]]) continue;
    if (s.knoten >= 0) ok = !g[s.knoten];   /* 09.12. Seil: fällt, sobald das Knoten-Klötzchen weg ist */
    else { ok = true; for (j = 0; j < s.adj.length; j++) if (g[s.adj[j]]) { ok = false; break; } }
    if (!ok) continue;
    for (j = 0; j < s.cells.length; j++) fz[s.cells[j]] = 0;
    any = true; if (gone) gone.push(s);
  }
  return any;
}
function fenceFall(gone) {
  var k, j, s, c, px, py, a, seil = false, stein = istMauer(), st2;
  for (k = 0; k < gone.length; k++) {
    s = gone[k]; st2 = stein || s.stein; if (s.seil) seil = true; if (s.stein) stein = true;
    for (j = 0; j < s.cells.length; j += Math.max(1, Math.floor(s.cells.length / 8))) {
      c = s.cells[j]; px = bx + ((c % RW) + 0.5) * cell; py = by + (((c / RW) | 0) + 0.5) * cell; a = rnd() * TAU;
      parts.push({ k: 'chip', x: px, y: py, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70 - 90, t: 0, life: 0.6 + rnd() * 0.3, s: Math.max(4, cell * 0.8), r: rnd() * 6, vr: (rnd() - 0.5) * 16,
        col: s.seil ? ((j % 2) ? '#e3c387' : '#a87a40') : (st2 ? ((j % 2) ? '#b3aca2' : '#7f786f') : ((j % 2) ? '#c9925a' : '#6b3f1f')) });
    }
  }
  boardDirty = true; snd(stein && !seil ? 'mauer' : 'zaun'); vib(20);
  /* 09.12.: das Seil meldet sich jedes Mal (man soll sehen, dass der Ring es war); Zaun/Mauer einmal je Level */
  if (seil && !S.won) toast('🪢 ¡Bien hecho! La cuerda se soltó: ahora pasan las hormigas.', 2200);
  else if (!S.fenceToast) { S.fenceToast = true; toast(stein ? 'Un trozo de muro se derrumbó: ahora pasan las hormigas.' : 'Un trozo de valla se cayó: ahora pasan las hormigas.', 2200); }
}
/* Nachtschicht 08.12. (sein Wort „die Mauern“): jedes zweite Zaun-Level hat statt Holzzaun eine Steinmauer – spielt sich
   genauso, sieht nur anders aus. Im Einführungs-Level bleibt es der Holzzaun (passt zur Erklärung „Zaun am Rand“). */
function istMauer() { return !!(S.F && S.F.fence) && S.F.intro !== 'fence' && S.level % 2 === 0; }

/* ===== 09.12.: Neue Hindernisse (sein Wunsch „Wände und lustige Sachen, die das Puzzeln schwer machen“) =====
   🧱 wand    Mauerstücke im Bild (gerade, Winkel, Kamm, Insel) – entstehen in makeFence, fallen um wie der Zaun
   🧊 eis     eingefrorene Klötzchen = Mini-Kisten (1 Feld, 2 Treffer) – laufen über die Kisten-Regeln
   🍯 honig   wer das Klötzchen holt, klebt kurz fest (kostet nur Zeit, nie ein echtes Hindernis)
   🔑 schloss Kiste mit Schloss – geht nur auf, wenn das Klötzchen mit dem Schlüssel gefressen ist
   🪢 seil    Seil über dem Bild (wie ein Zaunstück) – fällt, sobald das Klötzchen mit dem bunten Ring am Ende weg ist
   ✂️ draht   Platz 5 mit Stacheldraht gesperrt, unten liegt eine Zange (wie ein Würfel) – antippen = Platz frei
   🕳️ tunnel  zwei Löcher im Bild, unter der Erde verbunden (flood/floodEat springen durch)
   ➡️ pfeil   Klötzchen, das nur in Pfeilrichtung geholt werden kann (flood/floodEat)
   Alles, was Wege ändert, rechnet der Probelauf (genSeq) genauso mit – so bleibt jedes Level ohne Joker lösbar. */
function eisSize() { return GW >= 80 ? 3 : 2; }
function keyAt(i) { for (var k = 0; k < keys.length; k++) if (keys[k].g === i) return true; return false; }
function belegt(i) {   /* Feld schon besetzt (kein Klötzchen, Kiste, Netz, Zaun darüber, Schlüssel, Honig, Pfeil)? */
  var x = i % GW, y = (i / GW) | 0;
  return !grid[i] || !!crate[i] || !!web[i] || !!(fence && fence[(y + 1) * RW + x + 1]) || !!(honig && honig[i]) || !!(pfeil && pfeil[i]) || keyAt(i);
}
function makeNeues(n) {
  var F = S.F, intro = F.intro, A = GW * GH, k, i, x, y, tries, d, cs, ok, dx, dy, a, b, t2, kg, box, fa, fb, ne;
  honig = new Uint8Array(GW * GH); honigL = []; keys = []; tunAt = new Int16Array(RW * RH); tunnels = [];
  pfeil = new Uint8Array(GW * GH); pfeilAny = false; S.draht = false;
  if (!fence) fence = new Uint8Array(RW * RH);
  function zufall() { return Math.floor(rnd() * GW * GH); }
  function innen(q, m) { var qx = q % GW, qy = (q / GW) | 0; return qx >= m && qy >= m && qx < GW - m && qy < GH - m; }
  /* 🧊 Eis: einzelne Klötzchen, nie zwei direkt nebeneinander (sonst bräuchte Eis Eis zum Auftauen) */
  if (F.eis) {   /* Eisblock = 2×2 (ab 80 breit 3×3) Klötzchen, damit man ihn auch im großen Bild gut sieht */
    var es = eisSize();
    ne = intro === 'eis' ? 5 : Math.round(A / 700) + (S.hard ? 2 : 0);
    for (k = 0, tries = 0; k < ne && tries < ne * 40; tries++) {
      i = zufall(); if (!innen(i, 2)) continue;
      x = i % GW; y = (i / GW) | 0; if (x + es > GW - 2 || y + es > GH - 2) continue; ok = true;
      for (dy = -1; dy <= es && ok; dy++) for (dx = -1; dx <= es; dx++) {
        d = (y + dy) * GW + x + dx;
        if (crate[d] || ((dy >= 0 && dx >= 0 && dy < es && dx < es) && (belegt(d) || mask[d]))) { ok = false; break; }
      }
      if (!ok) continue;
      crates.push({ id: ++S.uid, x: x, y: y, s: es, n: 2, sh: 0, kill: false, eis: true });
      for (dy = 0; dy < es; dy++) for (dx = 0; dx < es; dx++) crate[(y + dy) * GW + x + dx] = crates.length;
      k++;
    }
  }
  /* 🔑 Kiste mit Schloss + Schlüssel (weit weg von der Kiste, auf einem ganz normalen Klötzchen) */
  if (F.schloss) {
    cs = crateSize();
    for (k = 0, tries = 0; k < (A >= 4800 && n > 300 ? 2 : 1) && tries < 80; tries++) {
      x = 3 + Math.floor(rnd() * (GW - cs - 6)); y = 3 + Math.floor(rnd() * (GH - cs - 6)); ok = true;
      for (dy = -1; dy <= cs && ok; dy++) for (dx = -1; dx <= cs; dx++) { i = (y + dy) * GW + x + dx; if (crate[i] || web[i] || fence[(y + dy + 1) * RW + x + dx + 1]) { ok = false; break; } }
      if (!ok) continue;
      for (kg = -1, t2 = 0; t2 < 300 && kg < 0; t2++) {
        i = zufall(); if (!innen(i, 2) || belegt(i) || mask[i]) continue;
        dx = i % GW - (x + cs / 2); dy = ((i / GW) | 0) - (y + cs / 2); if (dx * dx + dy * dy < GW * GW / 10) continue;
        kg = i;
      }
      if (kg < 0) continue;
      box = { id: ++S.uid, x: x, y: y, s: cs, n: 1, sh: 0, kill: false, schloss: true };
      crates.push(box); keys.push({ g: kg, box: box.id });
      for (dy = 0; dy < cs; dy++) for (dx = 0; dx < cs; dx++) { crate[(y + dy) * GW + x + dx] = crates.length; mask[(y + dy) * GW + x + dx] = 0; }
      k++;
    }
  }
  rebuildLocks();
  /* 🍯 Honig */
  if (F.honig) {
    ne = intro === 'honig' ? 6 : 5 + Math.floor(rnd() * 4) + (A >= 4800 ? 3 : 0);
    for (k = 0, tries = 0; k < ne && tries < 600; tries++) { i = zufall(); if (!innen(i, 1) || belegt(i)) continue; honig[i] = 1; honigL.push(i); k++; }
  }
  /* 🕳️ Tunnel: zwei Löcher weit auseinander (die zwei Klötzchen dort fallen weg – das fertige Bild zeigt sie wieder) */
  if (F.tunnel) {
    for (k = 0, tries = 0; k < (A >= 4800 ? 2 : 1) && tries < 300; tries++) {
      a = zufall(); b = zufall();
      if (!innen(a, 3) || !innen(b, 3) || belegt(a) || belegt(b)) continue;
      dx = a % GW - b % GW; dy = ((a / GW) | 0) - ((b / GW) | 0); if (dx * dx + dy * dy < GW * GW * 0.16) continue;
      fa = (((a / GW) | 0) + 1) * RW + a % GW + 1; fb = (((b / GW) | 0) + 1) * RW + b % GW + 1;
      if (tunAt[fa - 1] || tunAt[fa + 1] || tunAt[fb - 1] || tunAt[fb + 1]) continue;
      grid[a] = 0; grid[b] = 0; mask[a] = 0; mask[b] = 0;
      tunAt[fa] = fb + 1; tunAt[fb] = fa + 1; tunnels.push({ a: fa, b: fb, ga: a, gb: b }); k++;
    }
    recount();
  }
  /* ➡️ Pfeile: nie zwei nebeneinander; hinter dem Pfeil (wo die Ameise herkommt) keine Mauer und kein Loch */
  if (F.pfeil) {
    ne = intro === 'pfeil' ? 6 : Math.round(A / 420) + (S.hard ? 3 : 0);
    for (k = 0, tries = 0; k < ne && tries < ne * 50; tries++) {
      i = zufall(); if (!innen(i, 1) || belegt(i) || mask[i]) continue;
      x = i % GW; y = (i / GW) | 0; ok = true;
      for (dy = -1; dy <= 1 && ok; dy++) for (dx = -1; dx <= 1; dx++) if (pfeil[(y + dy) * GW + x + dx]) { ok = false; break; }
      if (!ok) continue;
      d = Math.floor(rnd() * 4);
      if (fence[(y - DY[d] + 1) * RW + x - DX[d] + 1] || !grid[(y - DY[d]) * GW + x - DX[d]]) continue;
      pfeil[i] = d + 1; pfeilAny = true; k++;
    }
  }
  /* ✂️ Stacheldraht: Platz 5 gesperrt – die Zange legt genQueues unten zwischen die Würfel */
  S.draht = !!F.draht;
}
/* Schlüssel: ist sein Klötzchen weg, springt das Schloss auf (im Spiel aus bfs() aufgerufen) */
function schloesser() {
  var k, j, c, any = false;
  for (k = keys.length - 1; k >= 0; k--) {
    if (grid[keys[k].g]) continue;
    for (j = 0; j < crates.length; j++) {
      c = crates[j];
      if (c.id === keys[k].box && !c.kill) { c.kill = true; any = true; var p = crateCenter(c); sparkle(p.x, p.y, 16, c.s * cell); }
    }
  }
  if (any) { snd('fest'); vib([20, 40, 20]); toast('🔑 ¡Abierta! La caja ya no tiene candado.', 2000); }
  return any;
}
/* ---- Zeichnen der neuen Sachen ---- */
function drawPfeil(c, x, y, s, d) {   /* weißer Pfeil mit dunklem Rand auf dem Klötzchen (Board-Leinwand) */
  var m = s / 2, L = s * 0.34, W = s * 0.17;
  c.save(); c.translate(x + m, y + m); c.rotate([0, PI, PI / 2, -PI / 2][d]);
  c.beginPath(); c.moveTo(L, 0); c.lineTo(-L * 0.05, -W * 1.75); c.lineTo(-L * 0.05, -W * 0.6); c.lineTo(-L, -W * 0.6); c.lineTo(-L, W * 0.6); c.lineTo(-L * 0.05, W * 0.6); c.lineTo(-L * 0.05, W * 1.75); c.closePath();
  c.lineJoin = 'round'; c.lineWidth = Math.max(1, s * 0.12); c.strokeStyle = 'rgba(35,22,12,.85)'; c.stroke();
  c.fillStyle = '#fffdf5'; c.fill(); c.restore();
}
function drawEis(ctx, s, n) {   /* durchsichtiger Eiswürfel – die Farbe darunter scheint durch; n = 1: mit Sprung */
  var p = Math.max(0.5, s * 0.03), w = s - 2 * p, g = ctx.createLinearGradient(0, 0, s, s);
  g.addColorStop(0, 'rgba(245,253,255,.82)'); g.addColorStop(0.5, 'rgba(195,232,252,.6)'); g.addColorStop(1, 'rgba(140,196,236,.78)');
  rr(ctx, p, p, w, w, s * 0.16); ctx.fillStyle = g; ctx.fill();
  /* kräftiger dunkelblauer Rand + feiner weißer Innenrand: so hebt sich das Eis auch vom hellblauen Himmel ab */
  ctx.lineWidth = Math.max(1.5, s * 0.1); ctx.strokeStyle = '#1f5f9e'; ctx.stroke();
  rr(ctx, p + s * 0.09, p + s * 0.09, w - s * 0.18, w - s * 0.18, s * 0.1); ctx.lineWidth = Math.max(1, s * 0.04); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.fillRect(p + w * 0.18, p + w * 0.15, w * 0.45, Math.max(1, w * 0.1)); ctx.fillRect(p + w * 0.15, p + w * 0.2, Math.max(1, w * 0.1), w * 0.32);
  if (n < 2) {
    ctx.strokeStyle = 'rgba(30,80,130,.95)'; ctx.lineWidth = Math.max(1, s * 0.06); ctx.lineCap = 'round'; ctx.beginPath();
    ctx.moveTo(p + w * 0.55, p + w * 0.08); ctx.lineTo(p + w * 0.44, p + w * 0.42); ctx.lineTo(p + w * 0.66, p + w * 0.6); ctx.lineTo(p + w * 0.52, p + w * 0.93);
    ctx.moveTo(p + w * 0.44, p + w * 0.42); ctx.lineTo(p + w * 0.12, p + w * 0.56); ctx.stroke();
  }
}
function drawSchlossKiste(ctx, s) {   /* Holzkiste mit zwei Ketten über Kreuz und goldenem Vorhängeschloss */
  var i, t, x, y, g, cx = s / 2, cy = s * 0.56, bw = s * 0.36, bh = s * 0.29;
  drawCrate(ctx, s, '');
  ctx.save(); ctx.lineCap = 'round';
  [[0.1, 0.1, 0.9, 0.9], [0.9, 0.1, 0.1, 0.9]].forEach(function (L) {
    var an = Math.atan2(L[3] - L[1], L[2] - L[0]);
    for (i = 0; i <= 9; i++) {
      t = i / 9; x = (L[0] + (L[2] - L[0]) * t) * s; y = (L[1] + (L[3] - L[1]) * t) * s;
      ctx.save(); ctx.translate(x, y); ctx.rotate(an + (i % 2 ? PI / 2 : 0));
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.052, s * 0.03, 0, 0, TAU);
      ctx.lineWidth = Math.max(1, s * 0.024); ctx.strokeStyle = '#43474d'; ctx.stroke();
      ctx.lineWidth = Math.max(0.5, s * 0.01); ctx.strokeStyle = 'rgba(225,230,236,.85)'; ctx.stroke(); ctx.restore();
    }
  });
  ctx.lineWidth = s * 0.065; ctx.strokeStyle = '#4b4f56'; ctx.beginPath(); ctx.arc(cx, cy - bh * 0.5, bw * 0.3, PI, 0); ctx.stroke();
  ctx.lineWidth = s * 0.03; ctx.strokeStyle = '#c9ced6'; ctx.beginPath(); ctx.arc(cx, cy - bh * 0.5, bw * 0.3, PI * 1.1, PI * 1.5); ctx.stroke();
  g = ctx.createLinearGradient(0, cy - bh / 2, 0, cy + bh / 2); g.addColorStop(0, '#ffe58a'); g.addColorStop(0.5, '#f2b632'); g.addColorStop(1, '#b97a10');
  rr(ctx, cx - bw / 2, cy - bh / 2, bw, bh, s * 0.045); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = Math.max(1, s * 0.022); ctx.strokeStyle = '#6b4608'; ctx.stroke();
  ctx.fillStyle = '#3a2608'; ctx.beginPath(); ctx.arc(cx, cy - bh * 0.1, s * 0.036, 0, TAU); ctx.fill(); ctx.fillRect(cx - s * 0.016, cy - bh * 0.1, s * 0.032, bh * 0.36);
  ctx.restore();
}
function drawSchluessel(x, y, z, t) {   /* goldener Schlüssel (fx, CSS-Punkte), wippt leicht */
  fx.save(); fx.translate(x, y); fx.rotate(-0.55 + Math.sin(t * 2.2) * 0.1);
  fx.fillStyle = 'rgba(255,240,170,' + (0.28 + 0.18 * Math.sin(t * 3.1)).toFixed(3) + ')'; fx.beginPath(); fx.arc(0, 0, z * 0.62, 0, TAU); fx.fill();
  fx.lineJoin = 'round'; fx.lineCap = 'round'; fx.strokeStyle = '#7a4d08'; fx.fillStyle = '#f5c542'; fx.lineWidth = Math.max(1.2, z * 0.07);
  fx.beginPath(); fx.arc(-z * 0.27, 0, z * 0.2, 0, TAU); fx.fill(); fx.stroke();
  fx.fillStyle = '#7a4d08'; fx.beginPath(); fx.arc(-z * 0.27, 0, z * 0.08, 0, TAU); fx.fill();
  fx.fillStyle = '#f5c542'; fx.beginPath(); fx.rect(-z * 0.08, -z * 0.055, z * 0.5, z * 0.11); fx.rect(z * 0.24, z * 0.05, z * 0.07, z * 0.13); fx.rect(z * 0.34, z * 0.05, z * 0.07, z * 0.09); fx.fill(); fx.stroke();
  fx.fillStyle = 'rgba(255,255,255,.75)'; fx.beginPath(); fx.arc(-z * 0.33, -z * 0.07, z * 0.045, 0, TAU); fx.fill();
  fx.restore();
}
function drawHonig(x, y, r) {   /* goldener Honigtropfen mit Glanz */
  var g;
  fx.fillStyle = 'rgba(80,40,0,.25)'; fx.beginPath(); fx.ellipse(x + r * 0.15, y + r * 0.95, r * 0.8, r * 0.28, 0, 0, TAU); fx.fill();
  g = fx.createRadialGradient(x - r * 0.3, y - r * 0.1, r * 0.1, x, y + r * 0.2, r * 1.2);
  g.addColorStop(0, '#ffeaa0'); g.addColorStop(0.45, '#f6b21c'); g.addColorStop(1, '#a85a00');
  fx.fillStyle = g; fx.beginPath(); fx.moveTo(x, y - r * 1.35);
  fx.bezierCurveTo(x + r * 0.35, y - r * 0.7, x + r, y - r * 0.15, x + r, y + r * 0.3);
  fx.arc(x, y + r * 0.3, r, 0, PI); fx.bezierCurveTo(x - r, y - r * 0.15, x - r * 0.35, y - r * 0.7, x, y - r * 1.35); fx.fill();
  fx.strokeStyle = 'rgba(120,60,0,.7)'; fx.lineWidth = Math.max(0.8, r * 0.12); fx.stroke();
  fx.fillStyle = 'rgba(255,255,255,.8)'; fx.beginPath(); fx.ellipse(x - r * 0.38, y + r * 0.05, r * 0.16, r * 0.3, 0.3, 0, TAU); fx.fill();
}
var TUNF = ['#9b59d0', '#1aa393'];   /* Ring-Farbe je Tunnel-Paar: so sieht man, welche zwei Löcher zusammengehören */
function drawLoch(x, y, r, col) {
  var g;
  fx.fillStyle = '#8a6440'; fx.beginPath(); fx.ellipse(x, y, r * 1.18, r * 1.0, 0, 0, TAU); fx.fill();
  g = fx.createRadialGradient(x, y - r * 0.25, r * 0.05, x, y, r * 0.95);
  g.addColorStop(0, '#050302'); g.addColorStop(0.7, '#24150b'); g.addColorStop(1, '#5a3c20');
  fx.fillStyle = g; fx.beginPath(); fx.ellipse(x, y + r * 0.05, r * 0.9, r * 0.74, 0, 0, TAU); fx.fill();
  fx.strokeStyle = col; fx.lineWidth = Math.max(1.5, r * 0.22); fx.beginPath(); fx.ellipse(x, y, r * 1.3, r * 1.12, 0, 0, TAU); fx.stroke();
}
function drawNeues(t) {
  var k, i, s, c, x, y, z, sg;
  fx.setTransform(dpr, 0, 0, dpr, 0, 0); fx.globalAlpha = 1;
  for (k = 0; k < tunnels.length; k++) {
    s = tunnels[k]; z = Math.max(6, cell * 0.7);
    drawLoch(bx + (s.a % RW + 0.5) * cell, by + (((s.a / RW) | 0) + 0.5) * cell, z, TUNF[k % 2]);
    drawLoch(bx + (s.b % RW + 0.5) * cell, by + (((s.b / RW) | 0) + 0.5) * cell, z, TUNF[k % 2]);
  }
  for (k = 0; k < honigL.length; k++) {
    i = honigL[k]; if (!honig[i] || !grid[i]) continue;
    drawHonig(bx + (i % GW + 1.5) * cell, by + (((i / GW) | 0) + 1.5) * cell, Math.max(4, cell * 0.4));
  }
  for (k = 0; k < keys.length; k++) {
    i = keys[k].g; if (!grid[i]) continue;
    drawSchluessel(bx + (i % GW + 1.5) * cell, by + (((i / GW) | 0) + 1.5) * cell, Math.max(17, cell * 1.9), t + k);
  }
  /* Seil-Knoten: bunter Ring um das Klötzchen, das das Seil löst (in seiner Farbe) */
  for (k = 0; k < fenceSegs.length; k++) {
    sg = fenceSegs[k]; if (!sg.seil || sg.knoten < 0 || !fence[sg.cells[0]]) continue;
    i = sg.knoten; c = grid[i]; if (!c) continue;
    x = bx + (i % GW + 1.5) * cell; y = by + (((i / GW) | 0) + 1.5) * cell; z = Math.max(8, cell * 0.95) * (1 + 0.08 * Math.sin(t * 4));
    fx.lineWidth = Math.max(3, cell * 0.34); fx.strokeStyle = '#fffaf0'; fx.beginPath(); fx.arc(x, y, z, 0, TAU); fx.stroke();
    fx.lineWidth = Math.max(2, cell * 0.22); fx.strokeStyle = pal[c].m; fx.stroke();
  }
}
function drawFence() {
  if (!fence) return;
  var v = sichtbar(S.s), x, y;   /* 09.12.: nur der sichtbare Teil */
  for (y = v.y0; y <= v.y1; y++) for (x = v.x0; x <= v.x1; x++) if (fence[y * RW + x]) drawFenceCell(y * RW + x);
}
/* Nachtschicht 08.12. (sein Wunsch „die Mauern realistischer“): ein Zaunstück ist ein Holzbrett, das mit den Nachbarstücken
   zu einer durchgehenden Latte verbunden ist – Holzmaserung, Licht oben/links, Schatten unten/rechts, ein Nagel je Stück. */
function drawFenceCell(i) {
  var s = S.s, x = (i % RW) * s, y = ((i / RW) | 0) * s, gx = i % RW, gy = (i / RW) | 0, c = bctx;
  var U = gy > 0 && fence[i - RW], D = gy < RH - 1 && fence[i + RW], L = gx > 0 && fence[i - 1], R = gx < RW - 1 && fence[i + 1];
  var t = Math.max(3, Math.round(s * 0.66)), m = (s - t) / 2, o = Math.max(1, Math.round(s * 0.07)), k, g;
  /* ein Brettstück; a/b = Anfang/Ende ist offen (kein Nachbar) → dort auch dunkle Kante */
  function brett(bx, by, bw, bh, quer, a, b) {
    var ix = bx + (quer ? (a ? o : 0) : o), iy = by + (quer ? o : (a ? o : 0));
    var iw = bw - (quer ? (a ? o : 0) + (b ? o : 0) : 2 * o), ih = bh - (quer ? 2 * o : (a ? o : 0) + (b ? o : 0));
    c.fillStyle = '#5e3519'; c.fillRect(bx, by, bw, bh);
    g = quer ? c.createLinearGradient(0, by, 0, by + bh) : c.createLinearGradient(bx, 0, bx + bw, 0);
    g.addColorStop(0, '#e6b37a'); g.addColorStop(0.35, '#c98f55'); g.addColorStop(1, '#9a6334');
    c.fillStyle = g; c.fillRect(ix, iy, iw, ih);
    /* Maserung: zwei feine dunkle Linien in Brettrichtung */
    c.fillStyle = 'rgba(94,53,25,.28)';
    for (k = 1; k <= 2; k++) {
      if (quer) c.fillRect(bx, by + Math.round(bh * (k === 1 ? 0.38 : 0.66)), bw, Math.max(1, Math.round(s * 0.03)));
      else c.fillRect(bx + Math.round(bw * (k === 1 ? 0.36 : 0.68)), by, Math.max(1, Math.round(s * 0.03)), bh);
    }
  }
  /* Steinmauer-Stück: dunkle Außenkante, heller Mörtel, zwei Reihen versetzter Steine in leicht verschiedenen Grautönen.
     Die Steine richten sich nach der Lage im ganzen Rahmen (nicht nach dem Feld), so läuft die Mauer ohne Bruch durch. */
  var TONE = ['#a1988c', '#8b8379', '#b3aa9d', '#978e83', '#a89c8a', '#8f8a84'];
  function steine(bx2, by2, bw, bh, quer, a, b) {
    var ix = bx2 + (quer ? (a ? o : 0) : o), iy = by2 + (quer ? o : (a ? o : 0));
    var iw = bw - (quer ? (a ? o : 0) + (b ? o : 0) : 2 * o), ih = bh - (quer ? 2 * o : (a ? o : 0) + (b ? o : 0));
    var dick = quer ? ih : iw, lang0 = quer ? ix : iy, lang = quer ? iw : ih, quer0 = quer ? iy : ix, fu = Math.max(1, Math.round(s * 0.06));
    var nR = s >= 12 ? 2 : 1, rh = (dick - (nR + 1) * fu) / nR, Lz = s * (nR > 1 ? 0.64 : 0.9), r2, off, k0, kk, a0, a1, q0, h, hl = Math.max(1, Math.round(s * 0.05));
    c.fillStyle = '#4f4942'; c.fillRect(bx2, by2, bw, bh);
    c.fillStyle = '#ddd3c1'; c.fillRect(ix, iy, iw, ih);
    if (rh < 1) return;
    c.save(); c.beginPath(); c.rect(ix, iy, iw, ih); c.clip();
    for (r2 = 0; r2 < nR; r2++) {
      off = r2 ? Lz / 2 : 0; q0 = quer0 + fu + r2 * (rh + fu); k0 = Math.floor((lang0 - off) / Lz);
      for (kk = k0; kk * Lz + off < lang0 + lang; kk++) {
        a0 = Math.max(lang0, kk * Lz + off + fu / 2); a1 = Math.min(lang0 + lang, (kk + 1) * Lz + off - fu / 2); if (a1 <= a0) continue;
        h = Math.abs((kk * 73856093) ^ (r2 * 19349663) ^ ((quer ? gy : gx) * 83492791)) % TONE.length;
        c.fillStyle = TONE[h];
        if (quer) c.fillRect(a0, q0, a1 - a0, rh); else c.fillRect(q0, a0, rh, a1 - a0);
        c.fillStyle = 'rgba(255,255,255,.3)';
        if (quer) c.fillRect(a0, q0, a1 - a0, hl); else c.fillRect(q0, a0, hl, a1 - a0);
        c.fillStyle = 'rgba(40,30,20,.2)';
        if (quer) c.fillRect(a0, q0 + rh - hl, a1 - a0, hl); else c.fillRect(q0 + rh - hl, a0, hl, a1 - a0);
      }
    }
    c.restore();
  }
  var sgm = fenceSegs[fence[i] - 1];
  /* 09.12. 🪢 Seil: gedrehtes Hanfseil mit Schatten; die Drall-Streifen liegen fest im Rahmen-Raster, so läuft das Seil ohne Bruch durch */
  if (sgm && sgm.seil) {
    var hz = L || R || !(U || D), th = Math.max(3, Math.round(s * 0.44)), m2 = (s - th) / 2, st = s * 0.36, kk, k1, X0, Y0, W2, H2;
    X0 = hz ? (L ? x : x + m2) : x + m2; Y0 = hz ? y + m2 : (U ? y : y + m2);
    W2 = hz ? (R ? x + s : x + s - m2) - X0 : th; H2 = hz ? th : (D ? y + s : y + s - m2) - Y0;
    c.save(); c.beginPath(); c.rect(x, y, s, s); c.clip();
    c.fillStyle = 'rgba(60,35,10,.3)'; c.fillRect(X0 + (hz ? 0 : s * 0.07), Y0 + (hz ? s * 0.08 : 0), W2, H2);
    g = hz ? c.createLinearGradient(0, Y0, 0, Y0 + th) : c.createLinearGradient(X0, 0, X0 + th, 0);
    g.addColorStop(0, '#f2d79e'); g.addColorStop(0.5, '#c99a55'); g.addColorStop(1, '#85592b');
    c.fillStyle = g; c.fillRect(X0, Y0, W2, H2);
    c.beginPath(); c.rect(X0, Y0, W2, H2); c.clip(); c.strokeStyle = 'rgba(95,58,22,.6)'; c.lineWidth = Math.max(1, s * 0.09);
    k1 = Math.floor((hz ? x : y) / st) - 3;
    for (kk = k1; kk < k1 + Math.ceil(s / st) + 6; kk++) {
      c.beginPath();
      if (hz) { c.moveTo(kk * st, Y0 + th); c.lineTo(kk * st + th * 0.8, Y0); } else { c.moveTo(X0, kk * st + th * 0.8); c.lineTo(X0 + th, kk * st); }
      c.stroke();
    }
    c.restore(); return;
  }
  var stein = istMauer() || !!(sgm && sgm.stein), seg = stein ? steine : brett;
  if (stein) { t = Math.max(4, Math.round(s * 0.8)); m = (s - t) / 2; }
  c.save(); c.beginPath(); c.rect(x, y, s, s); c.clip();
  if (L || R) seg(L ? x : x + m, y + m, (R ? x + s : x + s - m) - (L ? x : x + m), t, true, !L, !R);
  if (U || D || !(L || R)) seg(x + m, U ? y : y + m, t, (D ? y + s : y + s - m) - (U ? y : y + m), false, !U, !D);
  /* Nachtschicht 08.12.: jedes zweite Feld ein dicker Zaunpfosten (von oben gesehen, mit Jahresringen) – sieht mehr nach Zaun aus
     als ein langes Brett. Dazwischen bleibt der Nagel. */
  if (!stein && s >= 6 && ((gx + gy) & 1) === 0) {
    var ps = Math.max(4, Math.round(s * 0.9)), qx = x + (s - ps) / 2, qy = y + (s - ps) / 2;
    c.fillStyle = '#4e2b13'; c.fillRect(qx, qy, ps, ps);
    g = c.createLinearGradient(qx, qy, qx + ps, qy + ps); g.addColorStop(0, '#e9bb86'); g.addColorStop(0.5, '#c58b52'); g.addColorStop(1, '#8f5a2e');
    c.fillStyle = g; c.fillRect(qx + o, qy + o, ps - 2 * o, ps - 2 * o);
    if (ps >= 9) {
      c.strokeStyle = 'rgba(94,53,25,.5)'; c.lineWidth = Math.max(1, s * 0.045);
      c.beginPath(); c.arc(qx + ps / 2, qy + ps / 2, ps * 0.27, 0, TAU); c.stroke();
      c.beginPath(); c.arc(qx + ps / 2, qy + ps / 2, ps * 0.12, 0, TAU); c.stroke();
    }
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(qx + o, qy + o, ps - 2 * o, Math.max(1, Math.round(s * 0.06)));
  } else
  /* Nagel in der Mitte (nur beim Holz) */
  if (!stein && s >= 8) { c.fillStyle = '#5b5550'; c.beginPath(); c.arc(x + s / 2, y + s / 2, Math.max(1, s * 0.07), 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(x + s / 2 - s * 0.025, y + s / 2 - s * 0.025, Math.max(0.5, s * 0.025), 0, TAU); c.fill(); }
  c.restore();
}
function crateCenter(c) { return { x: bx + (c.x + 1 + c.s / 2) * cell, y: by + (c.y + 1 + c.s / 2) * cell }; }
function spiderSize(sp) { return Math.max(20, sp.r * cell * 1.1); }
function sweep() {
  var k, c, sp, p, i, a, sz, v;
  for (k = crates.length - 1; k >= 0; k--) {
    c = crates[k]; if (!c.kill) continue;
    p = crateCenter(c); sz = c.s * cell;
    for (i = 0; i < 14; i++) {
      a = rnd() * TAU; v = 60 + rnd() * 140;
      parts.push({ k: 'chip', x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, t: 0, life: 0.6 + rnd() * 0.3, s: Math.max(c.eis ? 3 : 4, sz * (0.12 + rnd() * 0.14) * (c.eis ? 2.2 : 1)), r: rnd() * 6, vr: (rnd() - 0.5) * 18,
        col: c.eis ? ((i % 2) ? '#e8f7ff' : '#8cc8ee') : ((i % 2) ? '#c9925a' : '#8a5230') });
      if (c.eis && i > 7) break;   /* Eis: weniger, aber hellblaue Splitter */
    }
    parts.push({ k: 'ring', x: p.x, y: p.y, t: 0, life: 0.4, s: Math.max(sz * 1.2, c.eis ? 22 : 0), col: c.eis ? '#e8f7ff' : '#fff1bf' });
    crates.splice(k, 1); snd(c.eis ? 'knock' : 'kiste'); vib(25);
  }
  for (k = spiders.length - 1; k >= 0; k--) {
    sp = spiders[k]; if (!sp.kill) continue;
    parts.push({ k: 'spi', x: bx + (sp.x + 1.5) * cell, y: by + (sp.y + 1.5) * cell, t: 0, life: 0.9, s: spiderSize(sp), a: rnd() < 0.5 ? -1 : 1 });
    spiders.splice(k, 1); snd('spinne'); vib(20);
  }
  rebuildLocks();
}
function knock(k, quiet) {
  var c = crates[k], p, sz;
  if (!c || c.n <= 0) return;
  if (c.schloss) {   /* 09.12.: abgeschlossen – Klopfen hilft nicht */
    c.sh = 0.25; snd('no'); if (!quiet) { vib([8, 40, 8]); toast('🔒 ¡Cerrada con candado! Las hormigas deben llevarse antes el bloque con la llave 🔑.', 2600); }
    return;
  }
  c.n--; c.sh = 0.25; p = crateCenter(c); sz = c.s * cell;
  parts.push({ k: 'ham', x: p.x + sz * 0.55, y: p.y + sz * 0.3, t: 0, life: 0.34, s: Math.max(16, sz * 0.75) });
  snd('knock'); if (!quiet) vib(10);
  if (c.n <= 0) { c.kill = true; sweep(); }
}
function knockAround(g) {
  var x = g % GW, y = (g / GW) | 0, d, nx, ny, id;
  for (d = 0; d < 4; d++) {
    nx = x + DX[d]; ny = y + DY[d];
    if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
    id = crate[ny * GW + nx];
    if (id && crates[id - 1] && !crates[id - 1].schloss) { knock(id - 1, true); return; }
  }
}
/* Nachtschicht 08.12. (sein Wunsch „realistischer“): echte Holzkiste – Rahmen aus vier Brettern, innen Bretter mit Fugen
   und Maserung, eine Querstrebe, Metallecken mit Nieten, in der Mitte ein Papier-Schild mit der Zahl (so oft muss man klopfen). */
function drawCrate(ctx, s, n) {
  var p = s * 0.035, w = s - 2 * p, fr = s * 0.14, ix = p + fr, iy = p + fr, iw = w - 2 * fr, ih = w - 2 * fr, np = 4;
  var gap = Math.max(1, s * 0.02), ph = (ih - gap * (np - 1)) / np, lw = Math.max(1, s * 0.012), i, k, y, yy, g, bl, bw, mc, r;
  var TON = [['#dcaa6c', '#b67e47'], ['#d29e60', '#ab7542'], ['#d9a668', '#b37b45'], ['#cd975b', '#a6713e']];
  /* Schatten auf dem Bild, dann dunkler Grund (der in den Fugen durchscheint) */
  rr(ctx, p + s * 0.015, p + s * 0.035, w, w, s * 0.07); ctx.fillStyle = 'rgba(40,20,5,.35)'; ctx.fill();
  ctx.save(); rr(ctx, p, p, w, w, s * 0.07); ctx.clip();
  ctx.fillStyle = '#3f230f'; ctx.fillRect(p, p, w, w);
  for (i = 0; i < np; i++) {
    y = iy + i * (ph + gap);
    g = ctx.createLinearGradient(0, y, 0, y + ph); g.addColorStop(0, TON[i][0]); g.addColorStop(1, TON[i][1]);
    ctx.fillStyle = g; ctx.fillRect(ix, y, iw, ph);
    ctx.strokeStyle = 'rgba(105,55,20,.32)'; ctx.lineWidth = lw;
    for (k = 0; k < 3; k++) {
      yy = y + ph * (0.24 + k * 0.26);
      ctx.beginPath(); ctx.moveTo(ix, yy);
      ctx.bezierCurveTo(ix + iw * 0.3, yy + ph * 0.1 * (k % 2 ? 1 : -1), ix + iw * 0.62, yy - ph * 0.07, ix + iw, yy + ph * 0.04); ctx.stroke();
    }
    if (i === 1) { ctx.fillStyle = 'rgba(90,45,15,.45)'; ctx.beginPath(); ctx.ellipse(ix + iw * 0.22, y + ph * 0.5, ph * 0.16, ph * 0.1, 0, 0, TAU); ctx.fill(); }   /* Astloch */
    ctx.fillStyle = 'rgba(255,238,205,.38)'; ctx.fillRect(ix, y, iw, lw);
  }
  /* Querstrebe von unten links nach oben rechts */
  ctx.save(); ctx.beginPath(); ctx.rect(ix, iy, iw, ih); ctx.clip();
  ctx.translate(ix + iw / 2, iy + ih / 2); ctx.rotate(-Math.atan2(ih, iw)); bl = Math.sqrt(iw * iw + ih * ih); bw = fr * 0.95;
  ctx.fillStyle = 'rgba(40,20,5,.4)'; ctx.fillRect(-bl / 2, -bw / 2 + s * 0.02, bl, bw);
  g = ctx.createLinearGradient(0, -bw / 2, 0, bw / 2); g.addColorStop(0, '#e2ae70'); g.addColorStop(1, '#a36d3a');
  ctx.fillStyle = g; ctx.fillRect(-bl / 2, -bw / 2, bl, bw);
  ctx.strokeStyle = 'rgba(85,45,15,.6)'; ctx.lineWidth = lw; ctx.strokeRect(-bl / 2, -bw / 2, bl, bw);
  ctx.restore();
  /* Rahmenbretter */
  function brett(x, y, bw2, bh, hoch) {
    g = hoch ? ctx.createLinearGradient(x, 0, x + bw2, 0) : ctx.createLinearGradient(0, y, 0, y + bh);
    g.addColorStop(0, '#cf955a'); g.addColorStop(0.5, '#b47a44'); g.addColorStop(1, '#8a5a2e');
    ctx.fillStyle = g; ctx.fillRect(x, y, bw2, bh);
    ctx.strokeStyle = 'rgba(60,30,10,.75)'; ctx.lineWidth = lw; ctx.strokeRect(x + lw / 2, y + lw / 2, bw2 - lw, bh - lw);
    ctx.strokeStyle = 'rgba(105,55,20,.3)'; ctx.beginPath();
    if (hoch) { ctx.moveTo(x + bw2 * 0.4, y); ctx.lineTo(x + bw2 * 0.45, y + bh); } else { ctx.moveTo(x, y + bh * 0.45); ctx.lineTo(x + bw2, y + bh * 0.4); }
    ctx.stroke();
  }
  brett(p, p, w, fr, false); brett(p, p + w - fr, w, fr, false); brett(p, p + fr, fr, w - 2 * fr, true); brett(p + w - fr, p + fr, fr, w - 2 * fr, true);
  /* Metallecken mit Niete */
  mc = fr * 1.7;
  [[p, p, 1, 1], [p + w, p, -1, 1], [p, p + w, 1, -1], [p + w, p + w, -1, -1]].forEach(function (q) {
    var x = q[0], y2 = q[1], dx = q[2], dy = q[3], t = fr * 0.62;
    ctx.beginPath(); ctx.moveTo(x, y2); ctx.lineTo(x + dx * mc, y2); ctx.lineTo(x + dx * mc, y2 + dy * t); ctx.lineTo(x + dx * t, y2 + dy * t);
    ctx.lineTo(x + dx * t, y2 + dy * mc); ctx.lineTo(x, y2 + dy * mc); ctx.closePath();
    g = ctx.createLinearGradient(x, y2, x + dx * mc, y2 + dy * mc); g.addColorStop(0, '#b9bec4'); g.addColorStop(1, '#6c7177');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(40,42,46,.7)'; ctx.lineWidth = lw; ctx.stroke();
    r = Math.max(1, s * 0.022);
    ctx.fillStyle = '#4b4f54'; ctx.beginPath(); ctx.arc(x + dx * t * 0.5, y2 + dy * t * 0.5, r, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(x + dx * t * 0.5 - r * 0.3, y2 + dy * t * 0.5 - r * 0.3, r * 0.45, 0, TAU); ctx.fill();
  });
  /* Nägel in der Mitte der Rahmenbretter */
  r = Math.max(1, s * 0.016);
  [[p + w / 2, p + fr / 2], [p + w / 2, p + w - fr / 2], [p + fr / 2, p + w / 2], [p + w - fr / 2, p + w / 2]].forEach(function (q) {
    ctx.fillStyle = '#3d3a37'; ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(q[0] - r * 0.3, q[1] - r * 0.3, r * 0.45, 0, TAU); ctx.fill();
  });
  ctx.restore();
  /* Kante: Licht oben links, dunkler Umriss */
  rr(ctx, p, p, w, w, s * 0.07); ctx.strokeStyle = '#3a200c'; ctx.lineWidth = Math.max(1, s * 0.02); ctx.stroke();
  /* Papier-Schild mit der Zahl */
  r = s * 0.25;
  ctx.fillStyle = 'rgba(40,20,5,.35)'; ctx.beginPath(); ctx.arc(s / 2 + s * 0.01, s / 2 + s * 0.025, r, 0, TAU); ctx.fill();
  g = ctx.createRadialGradient(s / 2 - r * 0.35, s / 2 - r * 0.4, r * 0.1, s / 2, s / 2, r);
  g.addColorStop(0, '#fffdf6'); g.addColorStop(1, '#ecdfc4');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s / 2, s / 2, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = Math.max(1, s * 0.03); ctx.stroke();
  ctx.strokeStyle = 'rgba(122,74,34,.35)'; ctx.lineWidth = Math.max(1, s * 0.01); ctx.beginPath(); ctx.arc(s / 2, s / 2, r * 0.82, 0, TAU); ctx.stroke();
  ctx.font = '900 ' + Math.round(s * 0.34) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1, s * 0.025); ctx.strokeStyle = '#fff';
  ctx.strokeText(String(n), s / 2, s * 0.525);
  ctx.fillStyle = '#c0392b'; ctx.fillText(String(n), s / 2, s * 0.525);
}
/* Nachtschicht 08.12.: Spinne plastischer – Beine mit Knie (zwei Glieder, zum Ende dünner), Vorder- und Hinterleib mit
   Licht von links oben und Muster, große freundliche Augen (bleibt kindgerecht). */
function drawSpider(x, y, s, ph) {
  var i, side, a, l = s * 0.58, kx, ky, ex, ey, g, w = Math.max(1.2, s * 0.06), hy = y - s * 0.17, ay = y + s * 0.08;
  fx.lineCap = 'round'; fx.lineJoin = 'round';
  /* Schatten unter der Spinne */
  fx.fillStyle = 'rgba(30,20,10,.22)'; fx.beginPath(); fx.ellipse(x + s * 0.05, y + s * 0.14, s * 0.34, s * 0.3, 0, 0, TAU); fx.fill();
  for (i = 0; i < 4; i++) for (side = -1; side <= 1; side += 2) {
    a = -1.05 + i * 0.62 + Math.sin(ph * 2 + i * 1.7 + side) * 0.12;
    kx = x + side * Math.cos(a) * l * 0.62; ky = y - s * 0.05 + Math.sin(a) * l * 0.62 - l * 0.32;
    ex = x + side * Math.cos(a) * l * 1.08; ey = y - s * 0.05 + Math.sin(a) * l * 1.0 + l * 0.16;
    fx.strokeStyle = '#1f1512'; fx.lineWidth = w * 1.25; fx.beginPath(); fx.moveTo(x, y - s * 0.06); fx.lineTo(kx, ky); fx.stroke();
    fx.lineWidth = w * 0.85; fx.beginPath(); fx.moveTo(kx, ky); fx.lineTo(ex, ey); fx.stroke();
    fx.strokeStyle = 'rgba(255,255,255,.18)'; fx.lineWidth = Math.max(0.6, w * 0.35); fx.beginPath(); fx.moveTo(x + side * s * 0.05, y - s * 0.08); fx.lineTo(kx, ky - w * 0.3); fx.stroke();
  }
  /* Hinterleib */
  g = fx.createRadialGradient(x - s * 0.08, ay - s * 0.1, s * 0.03, x, ay, s * 0.27);
  g.addColorStop(0, '#6a4b3f'); g.addColorStop(0.55, '#3a2822'); g.addColorStop(1, '#1d1310');
  fx.fillStyle = g; fx.beginPath(); fx.ellipse(x, ay, s * 0.23, s * 0.26, 0, 0, TAU); fx.fill();
  fx.fillStyle = '#d9473b'; fx.beginPath(); fx.moveTo(x, ay - s * 0.08); fx.lineTo(x + s * 0.06, ay + s * 0.02); fx.lineTo(x, ay + s * 0.12); fx.lineTo(x - s * 0.06, ay + s * 0.02); fx.closePath(); fx.fill();
  fx.fillStyle = 'rgba(255,255,255,.35)'; fx.beginPath(); fx.ellipse(x - s * 0.08, ay - s * 0.11, s * 0.06, s * 0.035, -0.5, 0, TAU); fx.fill();
  /* Vorderleib mit Kopf */
  g = fx.createRadialGradient(x - s * 0.05, hy - s * 0.06, s * 0.02, x, hy, s * 0.18);
  g.addColorStop(0, '#5e4237'); g.addColorStop(1, '#22170f');
  fx.fillStyle = g; fx.beginPath(); fx.ellipse(x, hy, s * 0.16, s * 0.145, 0, 0, TAU); fx.fill();
  /* Kieferchen */
  fx.strokeStyle = '#1a110d'; fx.lineWidth = Math.max(1, s * 0.035);
  fx.beginPath(); fx.moveTo(x - s * 0.04, hy - s * 0.12); fx.lineTo(x - s * 0.055, hy - s * 0.18); fx.moveTo(x + s * 0.04, hy - s * 0.12); fx.lineTo(x + s * 0.055, hy - s * 0.18); fx.stroke();
  /* Augen */
  fx.fillStyle = '#fff'; fx.beginPath(); fx.arc(x - s * 0.065, hy - s * 0.03, s * 0.058, 0, TAU); fx.arc(x + s * 0.065, hy - s * 0.03, s * 0.058, 0, TAU); fx.fill();
  fx.fillStyle = '#111'; fx.beginPath(); fx.arc(x - s * 0.058, hy - s * 0.022, s * 0.03, 0, TAU); fx.arc(x + s * 0.072, hy - s * 0.022, s * 0.03, 0, TAU); fx.fill();
  fx.fillStyle = 'rgba(255,255,255,.9)'; fx.beginPath(); fx.arc(x - s * 0.068, hy - s * 0.036, s * 0.012, 0, TAU); fx.arc(x + s * 0.062, hy - s * 0.036, s * 0.012, 0, TAU); fx.fill();
}
/* Spinnennetz: Speichen leicht unregelmäßig, dazwischen Fäden, die durchhängen (zur Mitte gebogen), Tautropfen glitzern */
function drawWeb(cx, cy, R, seedW, t) {
  var n = 9, i, j, a, a2, q, r1, x1, y1, x2, y2, mx, my, pass, ang = [];
  for (i = 0; i < n; i++) ang.push(i * TAU / n + 0.2 + Math.sin(seedW * 3.1 + i * 2.7) * 0.16);
  fx.lineCap = 'round';
  for (pass = 0; pass < 2; pass++) {
    fx.save();
    if (!pass) { fx.translate(0.8, 1.2); fx.strokeStyle = 'rgba(60,40,25,.32)'; fx.lineWidth = 2.2; }
    else { fx.strokeStyle = 'rgba(255,255,255,.9)'; fx.lineWidth = 1.1; }
    fx.beginPath();
    for (i = 0; i < n; i++) { r1 = R * (0.94 + Math.sin(seedW + i * 1.9) * 0.06); fx.moveTo(cx, cy); fx.lineTo(cx + Math.cos(ang[i]) * r1, cy + Math.sin(ang[i]) * r1); }
    for (j = 1; j <= 4; j++) {
      q = R * (j / 4) * 0.9;
      for (i = 0; i < n; i++) {
        a = ang[i]; a2 = ang[(i + 1) % n];
        x1 = cx + Math.cos(a) * q; y1 = cy + Math.sin(a) * q; x2 = cx + Math.cos(a2) * q; y2 = cy + Math.sin(a2) * q;
        mx = cx + ((x1 + x2) / 2 - cx) * 0.84; my = cy + ((y1 + y2) / 2 - cy) * 0.84;
        if (!i) fx.moveTo(x1, y1);
        fx.quadraticCurveTo(mx, my, x2, y2);
      }
    }
    fx.stroke(); fx.restore();
  }
  /* Tautropfen – funkeln leicht */
  for (i = 0; i < 5; i++) {
    a = ang[(i * 2) % n]; q = R * (((i % 3) + 1) / 4) * 0.9;
    x1 = cx + Math.cos(a) * q; y1 = cy + Math.sin(a) * q;
    fx.fillStyle = 'rgba(200,230,255,' + (0.55 + 0.35 * Math.sin(t * 2.4 + i * 1.3)) + ')';
    fx.beginPath(); fx.arc(x1, y1, 1.6, 0, TAU); fx.fill();
    fx.fillStyle = '#fff'; fx.beginPath(); fx.arc(x1 - 0.5, y1 - 0.5, 0.6, 0, TAU); fx.fill();
  }
}
function drawObstacles() {
  var k, c, sp, cx, cy, R, i, j, a, q, pass, sz;
  fx.setTransform(dpr, 0, 0, dpr, 0, 0); fx.globalAlpha = 1;
  for (k = 0; k < spiders.length; k++) {
    sp = spiders[k]; cx = bx + (sp.x + 1.5) * cell; cy = by + (sp.y + 1.5) * cell; R = (sp.r + 0.7) * cell;
    drawWeb(cx, cy, R, sp.x * 7 + sp.y * 3, sp.ph);
    drawSpider(cx, cy + Math.sin(sp.ph) * 1.5, spiderSize(sp), sp.ph);
  }
  for (k = 0; k < crates.length; k++) {
    c = crates[k]; sz = c.s * cell; cx = bx + (c.x + 1) * cell + (c.sh > 0 ? Math.sin(c.sh * 70) * 2 : 0); cy = by + (c.y + 1) * cell;
    if (c.eis) { if (eisSpr[c.n > 1 ? 2 : 1]) fx.drawImage(eisSpr[c.n > 1 ? 2 : 1], cx, cy, sz, sz); }   /* 09.12. 🧊 */
    else if (c.schloss) { if (schlossSpr) fx.drawImage(schlossSpr, cx, cy, sz, sz); }   /* 09.12. 🔒 */
    else if (crateSpr[c.n]) fx.drawImage(crateSpr[Math.min(9, c.n)], cx, cy, sz, sz);
  }
}

/* ---- Erreichbarkeit: Flutfüllung von außen durch leere Felder ---- */
function blkAt(g, x, y) { var q; if (x < 1 || y < 1 || x > GW || y > GH) return false; q = (y - 1) * GW + x - 1; return g[q] !== 0 || (g === grid && crate[q] !== 0); }
function eatable(g, c) { return grid[g] === c && !res[g] && !crate[g] && !web[g]; }
function flood(g, out) {
  var h = 0, t = 0, i, x, y, k, nx, ny, ni, gi;
  for (i = 0; i < dist.length; i++) dist[i] = -1;
  for (i = 0; i < reach.length; i++) reach[i] = -1;
  for (x = 0; x < RW; x++) { i = (RH - 1) * RW + x; if (curFence && curFence[i]) continue; dist[i] = 0; par[i] = -1; Q[t++] = i; }
  while (h < t) {
    i = Q[h++]; x = i % RW; y = (i / RW) | 0;
    for (k = 0; k < 8; k++) {
      nx = x + DX[k]; ny = y + DY[k];
      if (nx < 0 || ny < 0 || nx >= RW || ny >= RH) continue;
      if (curFence && curFence[ny * RW + nx]) continue;   /* Zaun: da kommt keiner durch */
      if (blkAt(g, nx, ny)) {
        /* 09.12. ➡️ Pfeil-Klötzchen: nur erreichbar, wenn man in Pfeilrichtung darauf zuläuft */
        if (k < 4) { gi = (ny - 1) * GW + nx - 1; if (reach[gi] < 0 && !(pfeil && pfeil[gi] && pfeil[gi] - 1 !== k)) { reach[gi] = i; out.push(gi); } }
        continue;
      }
      ni = ny * RW + nx;
      if (dist[ni] >= 0) continue;
      if (k >= 4 && (blkAt(g, nx, y) || blkAt(g, x, ny) || (curFence && (curFence[y * RW + nx] || curFence[ny * RW + x])))) continue;
      dist[ni] = dist[i] + 1; par[ni] = i; Q[t++] = ni;
    }
    /* 09.12. 🕳️ Tunnel: vom einen Loch direkt zum anderen */
    if (tunAt && tunAt[i]) { ni = tunAt[i] - 1; if (dist[ni] < 0) { dist[ni] = dist[i] + 1; par[ni] = i; Q[t++] = ni; } }
  }
}
function floodEat(g, c, lim, blk, ate) {   /* blk: Felder unter Kisten (Wand); ate: hier landen die gefressenen Felder */
  var h = 0, t = 0, i, x, y, k, nx, ny, ni, gi, n = 0;
  for (i = 0; i < dist.length; i++) dist[i] = -1;
  for (x = 0; x < RW; x++) { i = (RH - 1) * RW + x; if (curFence && curFence[i]) continue; dist[i] = 0; Q[t++] = i; }
  while (h < t) {
    i = Q[h++]; x = i % RW; y = (i / RW) | 0;
    for (k = 0; k < 4; k++) {
      nx = x + DX[k]; ny = y + DY[k];
      if (nx < 0 || ny < 0 || nx >= RW || ny >= RH) continue;
      ni = ny * RW + nx;
      if (dist[ni] >= 0) continue;
      if (curFence && curFence[ni]) continue;
      if (nx >= 1 && ny >= 1 && nx <= GW && ny <= GH) {
        gi = (ny - 1) * GW + nx - 1;
        if (g[gi] !== 0) { if (g[gi] !== c || n >= lim || (blk && blk[gi]) || (pfeil && pfeil[gi] && pfeil[gi] - 1 !== k)) continue; g[gi] = 0; n++; if (ate) ate.push(gi); }
      }
      dist[ni] = 1; Q[t++] = ni;
    }
    if (tunAt && tunAt[i]) { ni = tunAt[i] - 1; if (dist[ni] < 0 && !(curFence && curFence[ni])) { dist[ni] = 1; Q[t++] = ni; } }   /* 🕳️ Tunnel */
  }
  return n;
}
function bfs() {
  var out = bfsOut, i, gi, c, gone = [];
  if (fence && fenceSegs.length && fenceFree(grid, fence, gone)) fenceFall(gone);   /* Zaunstücke, um die alles weg ist, fallen um */
  out.length = 0; flood(grid, out);
  for (c = 0; c < lists.length; c++) { lists[c].length = 0; rp[c] = 0; }
  for (i = 0; i < out.length; i++) { gi = out[i]; lists[grid[gi]].push(gi); if (mask[gi] && !crate[gi] && !web[gi]) { mask[gi] = 0; dirty.push(gi); } }
  bfsDirty = false;
  /* Spinne geht von selbst, wenn rund ums Netz frei ist; leere Kisten zerfallen */
  var k, sp, cr, tot, rc, ch = false, x, y;
  for (k = 0; k < spiders.length; k++) {
    sp = spiders[k]; tot = 0; rc = 0;
    for (i = 0; i < sp.cells.length; i++) { gi = sp.cells[i]; if (grid[gi]) { tot++; if (reach[gi] >= 0) rc++; } }
    if (tot === 0 || rc >= tot * 0.35) { sp.kill = true; ch = true; }
  }
  for (k = 0; k < crates.length; k++) {
    cr = crates[k]; tot = 0;
    for (y = 0; y < cr.s; y++) for (x = 0; x < cr.s; x++) if (grid[(cr.y + y) * GW + cr.x + x]) tot++;
    if (tot === 0) { cr.kill = true; ch = true; }
  }
  if (keys.length && schloesser()) ch = true;   /* 09.12. 🔑 Schlüssel gefressen → Schloss auf */
  if (ch) sweep();
}
function nextTarget(c) {
  if (bfsDirty) bfs();
  var L = lists[c], g;
  while (rp[c] < L.length) { g = L[rp[c]++]; if (eatable(g, c)) return g; }
  return -1;
}
function canEat(c) {
  if (bfsDirty) bfs();
  var L = lists[c], i, g;
  for (i = rp[c]; i < L.length; i++) { g = L[i]; if (eatable(g, c)) return true; }
  return false;
}

/* ---- Level-Erzeuger: baut die Kästchen-Reihen so, dass es aufgeht ---- */
/* Probelauf: die Ameisen fressen das Bild im Voraus von außen nach innen – daraus wird die Reihenfolge der Kästchen.
   08.12.: Holzkisten zählen jetzt mit (vorher rechnete der Probelauf, als wären sie gar nicht da – dann konnte ein Kästchen
   auf seinem Platz festhängen, bis die Kiste aufgeht). Unter einer Kiste wird erst gefressen, wenn rundherum genug
   gefressen wurde, dass der Hammer sie aufgeklopft hat – genau wie im Spiel. So geht jedes Level OHNE Joker auf, wenn man
   in der richtigen Reihenfolge tippt. (Spinnen halten nicht auf: Antippen verscheucht sie, das kostet nichts.) */
function genSeq(g0, cap0, cap1) {
  var g = new Uint8Array(g0), g2 = new Uint8Array(g0.length), left = 0, i, seq = [], out, seen, c, best, bn, n, cands, guard = 0;
  var blk = new Uint8Array(g0.length), kn = [], k, x, y, ate = [], anyBlk = false, fz0 = curFence;
  curFence = fence ? new Uint8Array(fence) : null;   /* Zaun im Probelauf: eigene Kopie, fällt genau wie im Spiel */
  for (k = 0; k < crates.length; k++) {
    kn.push(crates[k].schloss ? 1e9 : crates[k].n);   /* 09.12.: Schloss-Kiste geht nicht durch Klopfen auf, nur mit dem Schlüssel */
    for (y = 0; y < crates[k].s; y++) for (x = 0; x < crates[k].s; x++) { blk[(crates[k].y + y) * GW + crates[k].x + x] = k + 1; anyBlk = true; }
  }
  function open(id) { var q; kn[id - 1] = 0; for (q = 0; q < blk.length; q++) if (blk[q] === id) blk[q] = 0; }
  function knockFrom(gi) {
    var gx = gi % GW, gy = (gi / GW) | 0, d, nx, ny, id;
    for (d = 0; d < 4; d++) {
      nx = gx + DX[d]; ny = gy + DY[d];
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      id = blk[ny * GW + nx];
      if (id && !crates[id - 1].schloss) { if (--kn[id - 1] <= 0) open(id); return; }
    }
  }
  function schluessel() {   /* 09.12.: Schlüssel-Klötzchen gefressen → seine Kiste geht auf (wie im Spiel) */
    var q, j;
    for (q = 0; q < keys.length; q++) if (!g[keys[q].g]) for (j = 0; j < crates.length; j++) if (crates[j].id === keys[q].box && kn[j] > 0) open(j + 1);
  }
  for (i = 0; i < g.length; i++) if (g[i]) left++;
  while (left > 0 && guard++ < 3000) {
    if (curFence) fenceFree(g, curFence, null);
    out = []; flood(g, out); cands = []; seen = {}; best = 0; bn = 0;
    for (i = 0; i < out.length; i++) {
      if (blk[out[i]]) continue;
      c = g[out[i]]; if (seen[c]) continue; seen[c] = 1;
      g2.set(g); n = floodEat(g2, c, 9999, blk); cands.push(c); if (n > bn) { bn = n; best = c; }
    }
    if (!cands.length) {
      if (anyBlk) {
        for (i = 0; i < blk.length; i++) blk[i] = 0;   /* Notfall: alles unter Kisten freigeben, damit nichts übrig bleibt */
        anyBlk = false; continue;
      }
      if (pfeilAny) { pfeil.fill(0); pfeilAny = false; boardDirty = true; continue; }   /* 09.12. Notfall: Pfeile sperren sich gegenseitig → ohne Pfeile (auch im Spiel) */
      if (curFence && fence) {   /* Notfall: Zaun sperrt alles ab -> diesen Level ohne Zaun (auch im echten Spiel) */
        for (i = 0; i < fence.length; i++) { if (fence[i]) boardDirty = true; fence[i] = 0; }
        fenceSegs = []; curFence = null; continue;
      }
      break;
    }
    c = rnd() < 0.5 ? best : cands[Math.floor(rnd() * cands.length)];
    ate.length = 0;
    n = floodEat(g, c, cap0 + Math.floor(rnd() * cap1), blk, ate); if (n <= 0) break;
    for (i = 0; i < ate.length; i++) knockFrom(ate[i]);
    if (keys.length) schluessel();
    seq.push({ c: c, n: n }); left -= n;
  }
  curFence = fz0;
  return seq;
}
function genQueues(g0, deduct, K, target, hidP, F, avg) {
  var mx = Math.min(99, Math.round(avg * 2.1)), seq = genSeq(g0, Math.max(5, Math.round(avg * 0.45)), Math.max(4, Math.round(avg * 0.9))), i, j, k, t, d, a = [], N, alive, cover, end = [], rounds = 0, pairs, any;
  for (i = 0; i < seq.length; i++) { t = seq[i]; d = deduct[t.c] || 0; if (d > 0) { k = Math.min(d, t.n); t.n -= k; deduct[t.c] = d - k; } }
  for (i = 0; i < seq.length; i++) {
    t = seq[i]; if (t.n <= 0) continue;
    if (t.n > mx) { k = Math.floor(t.n * (0.4 + rnd() * 0.2)); a.push({ c: t.c, n: k }); a.push({ c: t.c, n: t.n - k }); } else a.push(t);
  }
  N = a.length; alive = N; cover = new Int16Array(N + 1);
  for (i = 0; i < N; i++) end[i] = i;
  function nextSame(i) { for (var q = i + 1; q < N; q++) if (a[q] && a[q].c === a[i].c) return q; return -1; }
  function prevSame(i) { for (var q = i - 1; q >= 0; q--) if (a[q] && a[q].c === a[i].c) return q; return -1; }
  function merge(i, j) {
    var p;
    for (p = end[i] + 1; p < j; p++) if (cover[p] >= K) return false;
    for (p = end[i] + 1; p < j; p++) cover[p]++;
    a[i].n += a[j].n; end[i] = Math.max(end[j], j); a[j] = null; alive--; return true;
  }
  for (i = 0; i < N; i++) {
    if (!a[i] || a[i].n >= 5) continue;
    j = prevSame(i); if (j >= 0 && merge(j, i)) continue;
    j = nextSame(i); if (j >= 0) merge(i, j);
  }
  while (alive > target && rounds++ < 5) {
    pairs = [];
    for (i = 0; i < N; i++) if (a[i]) { j = nextSame(i); if (j >= 0) pairs.push([i, j - end[i] + rnd() * 4]); }
    pairs.sort(function (p, q) { return p[1] - q[1]; });
    any = false;
    for (k = 0; k < pairs.length && alive > target; k++) {
      i = pairs[k][0]; if (!a[i]) continue; j = nextSame(i); if (j < 0) continue;
      if (a[i].n + a[j].n > mx) continue;
      if (merge(i, j)) any = true;
    }
    if (!any) break;
  }
  var list = [], qs = [[], [], [], []], mn, opts, links = 0, lids = 0, maxLinks = F.link ? (F.hard ? 2 : 1) : 0, maxLids = F.lid ? (F.hard ? 3 : 2) : 0, u, mv = S.moves;
  for (i = 0; i < N; i++) if (a[i]) list.push(a[i]);
  for (i = 0; i < list.length; i++) {
    t = list[i];
    mn = Math.min(qs[0].length, qs[1].length, qs[2].length, qs[3].length);
    if (links < maxLinks && i + 1 < list.length && i > (F.intro === 'link' ? 2 : 5) && rnd() < (F.intro === 'link' ? 0.8 : 0.3)) {
      opts = [];
      for (k = 0; k < 3; k++) if (qs[k].length === qs[k + 1].length && qs[k].length >= 1 && qs[k].length <= mn + 1) opts.push(k);
      if (opts.length) {
        k = opts[Math.floor(rnd() * opts.length)]; links++; u = list[i + 1];
        qs[k].push({ id: ++S.uid, c: t.c, n: t.n, hid: false, lid: false, ph: 0, lk: links, mg: false });
        qs[k + 1].push({ id: ++S.uid, c: u.c, n: u.n, hid: false, lid: false, ph: 0, lk: links, mg: false });
        i++; mv++; continue;   /* ein Pärchen = ein Zug */
      }
    }
    opts = [];
    for (k = 0; k < 4; k++) if (qs[k].length <= mn + 1) opts.push(k);
    k = opts[Math.floor(rnd() * opts.length)];
    u = { id: ++S.uid, c: t.c, n: t.n, hid: false, lid: false, ph: 0, lk: 0, mg: false, mv: mv };
    if (qs[k].length > 0) {
      /* 08.12.: Schacht-Türen so stellen, dass sie offen sind, wenn man in der richtigen Reihenfolge an diesem Würfel ist
         (Zug Nr. mv) – so bleibt jedes Level ohne Joker lösbar */
      if (lids < maxLids && i > 3 && rnd() < 0.2) { u.lid = true; u.ph = mv & 1; lids++; }
      else if (rnd() < hidP) u.hid = true;
    }
    qs[k].push(u); mv++;
  }
  /* Einführungs-Level: das Neue soll auch wirklich vorkommen (sonst hätte der Zufall es weggelassen) */
  if (F.intro === 'lid' && !lids) {
    var lc = [];
    for (k = 0; k < 4; k++) for (i = 1; i < qs[k].length; i++) { u = qs[k][i]; if (!u.lk && !u.hid && u.mv != null) lc.push(u); }
    for (i = 0; i < 2 && lc.length; i++) { k = Math.floor(rnd() * lc.length); lc[k].lid = true; lc[k].ph = lc[k].mv & 1; lc.splice(k, 1); }
  }
  if (F.merge) {
    var cand = [], nm = F.hard ? 4 : 3;
    for (k = 0; k < 4; k++) for (i = 1; i < qs[k].length; i++) { u = qs[k][i]; if (!u.hid && !u.lid && !u.lk) cand.push(u); }
    for (i = 0; i < nm && cand.length; i++) { k = Math.floor(rnd() * cand.length); cand[k].mg = true; cand.splice(k, 1); }
  }
  /* 09.12. ✂️ Stacheldraht: die Zange liegt als zweiter oder dritter Würfel in einer Reihe (nach dem Mischen ganz vorn);
     sie braucht keinen Platz – antippen genügt. Bis dahin hat man 4 statt 5 Plätze, das schafft der Probelauf (K ≤ 3). */
  if (S.draht) {
    opts = []; for (k = 0; k < 4; k++) if (!qs[k][0] || !qs[k][0].lk) opts.push(k);
    k = opts.length ? opts[Math.floor(rnd() * opts.length)] : 0;
    i = Math.min(qs[k].length, deduct && Object.keys(deduct).length ? 0 : 1 + Math.floor(rnd() * 2));
    if (qs[k][i] && qs[k][i].lk) i = 0;   /* nie ein Pärchen auseinanderreißen */
    qs[k].splice(i, 0, { id: ++S.uid, c: 0, n: 0, hid: false, lid: false, ph: 0, lk: 0, mg: false, zange: true });
    for (i = 0; i < qs[k].length; i++) if (qs[k][i].hid && i < 2) qs[k][i].hid = false;
  }
  bfsDirty = true;
  return qs;
}
function lidClosed(t) { return ((S.moves + t.ph) & 1) === 1; }
/* Farben der Pärchen (Rahmen, Abzeichen, Kette): jedes Paar hat seine eigene, so sieht man auch über Abstand, wer zusammengehört */
var LKC = ['#ffb800', '#b13cff', '#00b8a0', '#ff5e00'];
function partnerPos(t) {
  var c, i, q;
  for (c = 0; c < 4; c++) { q = S.queues[c]; for (i = 0; i < q.length; i++) if (q[i] !== t && q[i].lk === t.lk) return { c: c, i: i }; }
  return null;
}
function fixLinks() {
  var c, i, q;
  for (c = 0; c < 4; c++) { q = S.queues[c]; for (i = 0; i < q.length; i++) if (q[i].lk && !partnerPos(q[i])) q[i].lk = 0; }
}

/* ---- Zeichnen der Kästchen-Reihen und Plätze (nur bei Zügen, nie pro Bild) ---- */
function renderQueues(am) {
  var c, i, q, t, h, K, cls, pp, zu, tuer = 0;
  for (c = 0; c < 4; c++) {
    q = S.queues[c]; h = '';
    for (i = 0; i < q.length && i < 9; i++) {
      t = q[i];
      if (t.zange) { h += '<div class="ag-tile ag-zange' + (i === 0 ? ' ag-front' : '') + '" data-c="' + c + '" style="' + colStyle(ZANGE_K) + ';--i:' + i + '" title="Tenazas: tócalas y el lugar 5 queda libre">' + ZANGE_SVG + '</div>'; continue; }
      if (t.wz) { h += wzHtml(t, c, i); continue; }
      if (i === 0 && t.hid) { t.hid = false; t.rev = true; }
      if (t.hid) { h += '<div class="ag-tile ag-hid" data-c="' + c + '" style="--i:' + i + '"><span>?</span></div>'; continue; }
      K = pal[t.c]; cls = 'ag-tile' + (i === 0 ? ' ag-front' : '') + (t.rev ? ' ag-rev' : '');
      if (t.lid) {
        /* Nachtschicht 08.12.: die Stahltüren fahren sichtbar zu bzw. auf (vorher sprangen sie), dazu ein Schiebe-Geräusch */
        zu = lidClosed(t); cls += zu ? ' ag-lid ag-lidc' : ' ag-lid ag-lido';
        if (t.lidWas !== undefined && t.lidWas !== zu) { cls += zu ? ' ag-lidzu' : ' ag-lidauf'; if (i < 6) tuer++; }
        t.lidWas = zu;
      }
      if (t.lk) {
        cls += ' ag-lk'; pp = partnerPos(t);
        if (pp && pp.i === i && pp.c === c + 1) cls += ' ag-lkR';
        if (pp && pp.i === i && pp.c === c - 1) cls += ' ag-lkL';
      }
      t.rev = false;
      if (t.mg) cls += ' ag-mgt';
      h += '<div class="' + cls + '" data-c="' + c + '" style="' + colStyle(K) + ';--i:' + i + (t.lk ? ';--lkc:' + LKC[(t.lk - 1) % LKC.length] : '') + '">' + (t.lid ? '<i class="ag-lidel"></i>' : '') + '<span>' + t.n + '</span>' + (t.lk ? '<i class="ag-chain">🔗</i>' : '') + (t.mg ? '<i class="ag-mg"></i>' : '') + (cls.indexOf('ag-lkR') >= 0 ? '<i class="ag-bar ag-barR"></i>' : '') + (cls.indexOf('ag-lkL') >= 0 ? '<i class="ag-bar ag-barL"></i>' : '') + '</div>';
    }
    /* 15.12.2026 sein Wunsch: leere Reihe → die übrigen rücken weich zur Mitte zusammen (ag-leer, siehe CSS_TURBO) */
    colEls[c].className = 'ag-col' + ((am >> c) & 1 ? ' ag-up' : '') + (q.length ? '' : ' ag-leer');
    colEls[c].innerHTML = h;
    vorschauReihe(colEls[c]);
  }
  if (tuer) snd('tuer');
}
/* 15.12.2026 sein Wunsch: die nächste Reihe schaut halb durchsichtig unter den Joker-Knöpfen hervor (bessere Vorausschau).
   S.vorRow = erste Reihe, die nicht mehr ganz über die Joker passt (rechnet layout()); die bekommt ag-vor, alles dahinter fällt weg. */
function vorschauReihe(col) {
  var n = S.vorRow, k = col.children;
  if (!n) return;
  while (k.length > n + 1) col.removeChild(col.lastElementChild);
  if (k[n]) k[n].classList.add('ag-vor');
}
/* 09.12. ✂️ Zange (Würfel unten) und Stacheldraht (über Platz 5) */
var ZANGE_K = { m: '#cfd6de', d: '#8d96a1', l: '#f4f7fa', txt: '#3b4048', sh: 'rgba(255,255,255,.8)', dd: '#5d646d' };
var ZANGE_SVG = '<svg class="ag-zsvg" viewBox="0 0 64 64" aria-hidden="true"><g stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M27 33 L13 58" stroke="#7d1717" stroke-width="10"/><path d="M37 33 L51 58" stroke="#7d1717" stroke-width="10"/>' +
  '<path d="M27 33 L13 58" stroke="#e33b2e" stroke-width="7"/><path d="M37 33 L51 58" stroke="#e33b2e" stroke-width="7"/>' +
  '<path d="M29 35 L37 8 L41 9 L34 33 Z" fill="#9aa3ad" stroke="#3d434a" stroke-width="2.2"/><path d="M35 35 L27 8 L23 9 L30 33 Z" fill="#c4ccd5" stroke="#3d434a" stroke-width="2.2"/>' +
  '<circle cx="32" cy="32" r="5" fill="#e3e8ee" stroke="#3d434a" stroke-width="2.4"/><circle cx="32" cy="32" r="1.6" fill="#3d434a"/></g></svg>';
var DRAHT_HTML = '<div class="ag-draht" title="Alambre de púas: con las tenazas de los cubos de abajo liberas el lugar 5">' +
  '<svg viewBox="0 0 60 60" aria-hidden="true"><g fill="none" stroke-linecap="round">' +
  '<path d="M4 18 Q16 10 30 18 T56 18 M4 42 Q16 34 30 42 T56 42 M10 6 L50 54 M50 6 L10 54" stroke="#3d434a" stroke-width="4.2"/>' +
  '<path d="M4 18 Q16 10 30 18 T56 18 M4 42 Q16 34 30 42 T56 42 M10 6 L50 54 M50 6 L10 54" stroke="#b9c1ca" stroke-width="1.8"/>' +
  '<path d="M14 9 l6 8 m0 -8 l-6 8 M40 9 l6 8 m0 -8 l-6 8 M14 35 l6 8 m0 -8 l-6 8 M40 35 l6 8 m0 -8 l-6 8 M27 22 l6 8 m0 -8 l-6 8" stroke="#2c3036" stroke-width="2.6"/>' +
  '</g></svg><b>🔒</b></div>';
/* ===== 14.12. (sein Wunsch „die Hämmer für die Kisten in die Blöcke unten einreihen, Spinnen-Klötze für die Netze,
   und einfach mal zufällig was Cooles“): Werkzeug-Würfel. Sie liegen unten zwischen den Würfeln wie die Zange,
   brauchen keinen Platz oben und zählen nicht als Zug (die Schiebetüren bleiben im Takt) – antippen genügt:
   🔨 hammer  haut bis zu drei Holzkisten auf einmal auf (Schloss-Kisten bleiben zu)
   🧹 besen   fegt bis zu drei Spinnennetze weg
   🐞 kaefer  Glückskäfer: fliegt ins Bild und knabbert eine runde Stelle weg (eine kleine, sanfte Bombe)
   🎁 paket   Überraschung: Käfer, Flinke Füße (Ameisen 15 Sekunden doppelt so schnell), Hammer oder Besen
   Weil sie keinen Platz brauchen, bleibt jedes Level genauso lösbar wie vorher – sie helfen nur. */
var WZ_SVG0 = '<svg class="ag-wsvg" viewBox="0 0 64 64" aria-hidden="true"><g stroke-linecap="round" stroke-linejoin="round">';
var WZ = {
  hammer: { K: { m: '#ffd27e', d: '#e29a2c', l: '#fff1cf', txt: '#5a3407', sh: 'rgba(255,255,255,.8)', dd: '#97560e' }, n: 'Martillo',
    tip: 'Martillo: tócalo y las cajas de madera se abren',
    svg: WZ_SVG0 + '<path d="M21 55 L39 23" stroke="#5c3213" stroke-width="10"/><path d="M21 55 L39 23" stroke="#cf9257" stroke-width="6"/><path d="M23 50 L36 27" stroke="rgba(255,236,200,.7)" stroke-width="1.6"/>' +
      '<g transform="rotate(30 40 19)"><rect x="23" y="11" width="34" height="16" rx="3.5" fill="#8f99a6" stroke="#353a41" stroke-width="2.4"/><rect x="25" y="12.5" width="30" height="4.5" rx="2.2" fill="rgba(255,255,255,.65)"/>' +
      '<rect x="52" y="8.5" width="7" height="21" rx="2.5" fill="#6c7581" stroke="#353a41" stroke-width="2.2"/></g></g></svg>' },
  besen: { K: { m: '#a9edd9', d: '#43b796', l: '#e8fff7', txt: '#134a3c', sh: 'rgba(255,255,255,.8)', dd: '#1d7860' }, n: 'Escoba',
    tip: 'Escoba: tócala y las telarañas desaparecen',
    svg: WZ_SVG0 + '<path d="M46 5 L31 36" stroke="#5c3213" stroke-width="8"/><path d="M46 5 L31 36" stroke="#d9a062" stroke-width="4.6"/>' +
      '<path d="M20 36 L39 44 L31 61 Q19 61 10 54 Z" fill="#f6d36a" stroke="#86600f" stroke-width="2.4"/><path d="M23 42 L15 55 M28.5 44 L22 59 M34 46 L28.5 60" stroke="#b88b26" stroke-width="1.8"/>' +
      '<path d="M22 33 L40 41" stroke="#7d1d16" stroke-width="7.5"/><path d="M22 33 L40 41" stroke="#d8443a" stroke-width="4.5"/></g></svg>' },
  kaefer: { K: { m: '#c4ee8a', d: '#74c23a', l: '#f0ffdc', txt: '#2c4d10', sh: 'rgba(255,255,255,.8)', dd: '#3f7a17' }, n: 'Mariquita',
    tip: 'Mariquita: tócala y se come un trozo de la imagen',
    svg: WZ_SVG0 + '<path d="M19 27 L8 22 M18 36 L6 37 M20 45 L10 52 M45 27 L56 22 M46 36 L58 37 M44 45 L54 52" stroke="#231a1c" stroke-width="3.2"/>' +
      '<path d="M28 11 Q24 3 19 5 M36 11 Q40 3 45 5" stroke="#231a1c" stroke-width="2.6" fill="none"/><circle cx="32" cy="17" r="9.5" fill="#2a2326"/>' +
      '<circle cx="28.3" cy="14.6" r="2.3" fill="#fff"/><circle cx="35.7" cy="14.6" r="2.3" fill="#fff"/>' +
      '<ellipse cx="32" cy="38" rx="19.5" ry="20" fill="#e5352b" stroke="#6e120d" stroke-width="2.4"/><path d="M32 19 V57.5" stroke="#3a0f0d" stroke-width="2.4"/>' +
      '<g fill="#221a1c"><circle cx="23" cy="30" r="4.2"/><circle cx="41" cy="30" r="4.2"/><circle cx="21.5" cy="43" r="3.6"/><circle cx="42.5" cy="43" r="3.6"/><circle cx="27.5" cy="52" r="2.7"/><circle cx="36.5" cy="52" r="2.7"/></g>' +
      '<ellipse cx="24" cy="25" rx="5.5" ry="2.8" fill="rgba(255,255,255,.6)" transform="rotate(-32 24 25)"/></g></svg>' },
  paket: { K: { m: '#e6caff', d: '#a874ea', l: '#f8f0ff', txt: '#4a2475', sh: 'rgba(255,255,255,.8)', dd: '#6b3db0' }, n: 'Sorpresa',
    tip: 'Sorpresa: tócala y mira qué hay dentro',
    svg: WZ_SVG0 + '<rect x="12" y="29" width="40" height="28" rx="4" fill="#e8467c" stroke="#741634" stroke-width="2.4"/><rect x="9" y="20" width="46" height="12" rx="3.5" fill="#ff76a2" stroke="#741634" stroke-width="2.4"/>' +
      '<rect x="28" y="20" width="8" height="37" fill="#ffd84d" stroke="#9a6a00" stroke-width="1.8"/><path d="M32 20 C24 7 13 11 19.5 19.5 Z M32 20 C40 7 51 11 44.5 19.5 Z" fill="#ffd84d" stroke="#9a6a00" stroke-width="2.2"/>' +
      '<rect x="14" y="22" width="11" height="3" rx="1.5" fill="rgba(255,255,255,.6)"/><rect x="15" y="33" width="9" height="3" rx="1.5" fill="rgba(255,255,255,.45)"/></g></svg>' }
};
function wzHtml(t, c, i) {
  var w = WZ[t.wz];
  return '<div class="ag-tile ag-wz ag-wz-' + t.wz + (i === 0 ? ' ag-front' : '') + '" data-c="' + c + '" style="' + colStyle(w.K) + ';--i:' + i + '" title="' + w.tip + '">' + w.svg + '<i class="ag-wzn">' + w.n + '</i></div>';
}
function wzBild(k) {   /* dasselbe Bild als Grafik für die Leinwand (fliegender Käfer, schwingender Hammer, fegender Besen) */
  var w = WZ[k];
  if (!w.img) { w.img = new Image(); w.img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(w.svg.replace('<svg class="ag-wsvg"', '<svg xmlns="http://www.w3.org/2000/svg"')); }
  return w.img;
}
function kistenAuf() { var k, n = 0; for (k = 0; k < crates.length; k++) if (!crates[k].schloss && !crates[k].kill) n++; return n; }
/* Welche Werkzeuge in dieses Level kommen – je Level fest (eigener Zufall, damit der Bild-Zufall gleich bleibt) */
function wzPlan(n) {
  var r = lrng(n * 977 + 31), L = [], F = S.F, a = r(), b = r(), c = r(), d = r();
  if (S.eigen || n < 8 || F.intro) return L;
  if (kistenAuf() && n > 37 && a < 0.6) L.push('hammer');
  if (spiders.length && n > 65 && b < 0.6) L.push('besen');
  if (c < (S.hard ? 0.4 : 0.3)) L.push(d < 0.6 ? 'kaefer' : 'paket');
  return L;
}
/* in die Reihen einsortieren: als 2. bis 4. Würfel, jedes Werkzeug in eine andere Reihe */
function wzEinreihen(qs, L, vorn) {
  var cols = [0, 1, 2, 3], j, k, i, t;
  for (j = 3; j > 0; j--) { k = Math.floor(rnd() * (j + 1)); t = cols[j]; cols[j] = cols[k]; cols[k] = t; }
  for (j = 0; j < L.length; j++) {
    k = cols[j % 4];
    i = Math.min(qs[k].length, vorn ? Math.floor(rnd() * 2) : 1 + Math.floor(rnd() * 3));
    if (qs[k][i] && qs[k][i].lk) i = 0;   /* nie zwischen ein Pärchen */
    qs[k].splice(i, 0, { id: ++S.uid, c: 0, n: 0, hid: false, lid: false, ph: 0, lk: 0, mg: false, wz: L[j] });
    wzBild(L[j]);
    if (L[j] === 'paket') { wzBild('kaefer'); wzBild('hammer'); wzBild('besen'); }
  }
}
function wzTap(c, t) {
  var e0 = colEls[c].firstElementChild, r = root.getBoundingClientRect(), b = e0 ? e0.getBoundingClientRect() : null,
    x0 = b ? b.left - r.left + b.width / 2 : (Wc || 360) / 2, y0 = b ? b.top - r.top + b.height / 2 : (Hc || 640) * 0.8, art = t.wz, k, z;
  pushUndo(); stuckOff(); S.queues[c].shift();
  if (!hintEl.hidden) { hintEl.hidden = true; root.classList.remove('ag-zeig'); }
  parts.push({ k: 'ring', x: x0, y: y0, t: 0, life: 0.4, s: 44, col: WZ[art].K.m });
  sparkle(x0, y0, 8, 26);
  if (art === 'paket') {   /* das Geschenk geht auf – drin ist, was gerade am meisten hilft (mit etwas Zufall) */
    var drin = ['kaefer', 'kaefer', 'flink'];
    if (kistenAuf()) drin.push('hammer', 'hammer');
    if (spiders.length) drin.push('besen', 'besen');
    art = drin[Math.floor(Math.random() * drin.length)];
    for (k = 0; k < 14; k++) { z = Math.random() * TAU; parts.push({ k: 'conf', x: x0, y: y0, vx: Math.cos(z) * 110, vy: Math.sin(z) * 110 - 120, t: 0, life: 0.9, s: 7, r: z, vr: 8, col: TH.confetti[k % TH.confetti.length] }); }
    snd('pop');
  }
  renderQueues(1 << c);
  if (art === 'flink') {
    S.flink = 15; snd('rush'); vib([10, 30, 10]);
    toast('⚡ ¡Patas veloces! Durante 15 segundos las hormigas corren el doble de rápido.', 2600);
    return;
  }
  if (art === 'kaefer') {
    var g = kaeferZiel();
    if (g < 0) { toast('🐞 La mariquita ya no encuentra nada que comer.', 1800); return; }
    var gx = (g % GW) + 0.5, gy = ((g / GW) | 0) + 0.5;
    S.busy = true; snd('summ');
    parts.push({ k: 'kaefer', x0: x0, y0: y0, x1: bx + (gx + 1) * cell, y1: by + (gy + 1) * cell, t: 0, life: 0.8, gx: gx, gy: gy, s: 40 });
    toast('🐞 ¡Llega la mariquita y ayuda a comer!', 1800);
    return;
  }
  if (art === 'hammer') {
    var L = wzWahl(crates, function (q) { return !q.schloss && !q.kill; }, function (q) { return { x: q.x, y: q.y, s: q.s }; });
    if (!L.length) { toast('🔨 Ya no quedan cajas de madera: el martillo descansa.', 1800); return; }
    for (k = 0; k < L.length; k++) { z = crateCenter(L[k]); parts.push({ k: 'wzb', img: 'hammer', x: z.x + L[k].s * cell * 0.55, y: z.y + L[k].s * cell * 0.3, t: -0.12 * k, life: 0.48, s: Math.max(50, L[k].s * cell * 0.9), schwung: 1 }); }
    snd('knock'); vib([15, 30, 25]);
    later(function () { for (var j = 0; j < L.length; j++) L[j].kill = true; sweep(); boardDirty = true; }, 200 + 120 * (L.length - 1));
    toast(L.length === 1 ? '🔨 ¡Crac! La caja está abierta.' : '🔨 ¡Crac, crac! Las cajas están abiertas.', 2000);
    return;
  }
  if (art === 'besen') {
    var Ls = wzWahl(spiders, function (q) { return !q.kill; }, function (q) { return { x: q.x - q.r, y: q.y - q.r, s: q.r * 2 }; });
    if (!Ls.length) { toast('🧹 Ya no quedan telarañas: todo limpio.', 1800); return; }
    for (k = 0; k < Ls.length; k++) parts.push({ k: 'wzb', img: 'besen', x: bx + (Ls[k].x + 1.2) * cell, y: by + (Ls[k].y + 1.2) * cell, t: -0.12 * k, life: 0.55, s: Math.max(50, Ls[k].r * cell * 1.4), schwung: 2 });
    snd('spinne'); vib([10, 20, 10]);
    later(function () { for (var j = 0; j < Ls.length; j++) Ls[j].kill = true; sweep(); boardDirty = true; }, 220 + 120 * (Ls.length - 1));
    toast(Ls.length === 1 ? '🧹 ¡Zas! La telaraña ha desaparecido.' : '🧹 ¡Zas, zas! Las telarañas han desaparecido.', 2000);
  }
}
/* bis zu drei Kisten/Netze: zuerst die, an die die Ameisen schon fast herankommen (viel Freiraum drumherum) */
function wzWahl(liste, ok, box) {
  var a = [], k, q, bb, x, y, frei, i;
  for (k = 0; k < liste.length; k++) {
    q = liste[k]; if (!ok(q)) continue; bb = box(q); frei = 0;
    for (y = Math.floor(bb.y) - 1; y <= Math.ceil(bb.y + bb.s); y++) for (x = Math.floor(bb.x) - 1; x <= Math.ceil(bb.x + bb.s); x++) {
      if (x < 0 || y < 0 || x >= GW || y >= GH) { frei++; continue; }
      i = y * GW + x; if (!grid[i]) frei++;
    }
    a.push({ q: q, f: frei });
  }
  a.sort(function (u, v) { return v.f - u.f; });
  return a.slice(0, 3).map(function (u) { return u.q; });
}
function kaeferR() { return Math.max(2.2, GW / 15); }
function kaeferZiel() {   /* eine Stelle mit möglichst viel Bild drumherum – am liebsten dort, wo die Ameisen noch nicht hinkommen */
  var best = -1, bs = -1, t, i, x, y, dx, dy, s, R = kaeferR(), r2 = R * R, ri = Math.ceil(R), j, mitR = reach && reach.length === grid.length;
  for (t = 0; t < 80; t++) {
    i = Math.floor(Math.random() * GW * GH); if (!grid[i]) continue;
    x = i % GW; y = (i / GW) | 0; s = 0;
    for (dy = -ri; dy <= ri; dy++) for (dx = -ri; dx <= ri; dx++) {
      if (dx * dx + dy * dy > r2 || x + dx < 0 || y + dy < 0 || x + dx >= GW || y + dy >= GH) continue;
      j = (y + dy) * GW + x + dx; if (grid[j]) s += mitR && reach[j] < 0 ? 1.5 : 1;
    }
    if (s > bs) { bs = s; best = i; }
  }
  return best;
}
function updateSlot(i, fresh) {
  var e = slotsEl.children[i], s = S.slots[i];
  if (!e) return;
  if (!s) { e.innerHTML = S.draht && i === 4 ? DRAHT_HTML : ''; return; }
  e.innerHTML = '<div class="ag-chip' + (fresh ? ' ag-in' : '') + (s.n > 99 ? ' ag-c3' : '') + '" style="' + colStyle(pal[s.c]) + '"><span>' + s.n + '</span></div>';
  s.numEl = e.firstChild.firstChild;
}
function renderSlots() {
  var i, h = '';
  for (i = 0; i < S.slots.length; i++) h += '<div class="ag-slot"></div>';
  slotsEl.innerHTML = h; slotsEl.className = 'ag-slots' + (S.slots.length > 5 ? ' ag-many' : '');
  for (i = 0; i < S.slots.length; i++) updateSlot(i, false);
  posDirty = true;
}
var RUHIG = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
function setNum(s) {
  if (!s.numEl) return;
  s.numEl.textContent = s.n;
  /* Nachtschicht 08.12.: die Zahl hüpft kurz, wenn eine Ameise loszieht – man sieht, dass sich etwas tut */
  if (!RUHIG && s.numEl.animate) { try { s.numEl.animate([{ transform: 'scale(1.28)' }, { transform: 'scale(1)' }], { duration: 180, easing: 'ease-out' }); } catch (e) {} }
}
function renderTop() {
  /* 14.12.: Plakette in der Mitte – oben klein „Level“, darunter groß die Zahl; ein Herz zeigt „gemerkt“ */
  lvlEl.innerHTML = S.eigen ? '<span class="ag-lvk">Puzle</span><b>📷 Foto</b>' + ICO_AUF :
    '<span class="ag-lvk">' + (S.hard ? 'Nivel 💪' : 'Nivel') + '</span><b>' + S.level + '</b>' + ICO_AUF + (store.fav[S.level] ? '<i class="ag-lvh">' + icoHerz(true) + '</i>' : '');
  lvlEl.classList.toggle('ag-lang', String(S.level).length > 4);
  var sp = nearSpeed(S.speed);
  tempoEl.innerHTML = icoTacho(SPEEDS.indexOf(sp)) + '<span>' + sp.k + '</span>';
  root.classList.toggle('ag-ishard', S.hard);
  hintEl.hidden = !(S.level === 1 && S.moves === 0 && !S.won);
  root.classList.toggle('ag-zeig', !hintEl.hidden);
}

/* ---- Größen ---- */
/* zoom = true: nur nach dem Zoomen – Klötzchen in der neuen Größe; der Untergrund bleibt (er wird beim Zoomen gestreckt),
   die Ameisen werden nur neu gemalt, wenn sich ihre Größe ändert */
function buildSprites(zoom) {
  var s = S.s, i, f, c, x, a, as = Math.ceil(clamp(cell * 1.95, 17, 26)), mitAmeisen = !zoom || as !== AS || antSpr.length !== pal.length;
  blockSpr = [];
  AS = as;   /* bei großen Klötzchen (kleine Bilder) nicht riesig werden */
  var ap = Math.ceil(AS * dpr), cp = Math.max(4, Math.round(ap * 0.5));
  blockSprV = [];
  if (mitAmeisen) { antSpr = []; crumbSpr = []; }
  for (i = 0; i < pal.length; i++) {
    if (S.stil === 'd') {   /* 14.12. 3D-Mosaik: wie verbunden; das einzelne (fliegende) Klötzchen ist ein Stein mit Vorderkante */
      blockSprV.push({}); c = mkCanvas(s, s); TH.blockD(c.getContext('2d'), s, pal[i], 0, undefined, 1); blockSpr.push(c);
    } else if (S.stil === 'v') {   /* verbunden: Formen je nach Nachbarn werden erst bei Bedarf gemalt (cellSpr); einzeln auch für fliegende Klötzchen */
      blockSprV.push({}); c = mkCanvas(s, s); TH.blockV(c.getContext('2d'), s, pal[i], 0); blockSpr.push(c);
    } else { c = mkCanvas(s, s); TH.block(c.getContext('2d'), s, pal[i]); blockSpr.push(c); }
    if (!mitAmeisen) continue;
    a = [];
    for (f = 0; f < 12; f++) { c = mkCanvas(ap, ap); TH.ant(c.getContext('2d'), ap, pal[i], f); a.push(c); }   /* Stufe 2: 12 Laufbilder */
    antSpr.push(a);
    c = mkCanvas(cp, cp); AgStufe2.crumb(c.getContext('2d'), cp, pal[i]); crumbSpr.push(c);   /* getragenes Klötzchen als kleiner Würfel */
  }
  if (mitAmeisen) { antShadow = mkCanvas(ap, ap); TH.antShadow(antShadow.getContext('2d'), ap); }
  qSpr = mkCanvas(s, s); x = qSpr.getContext('2d'); TH.qblock(x, s); qSprV = {}; lochSpr = [];
  crateSpr = [null];
  for (i = 1; i <= 9; i++) { c = mkCanvas(crateSize() * s, crateSize() * s); drawCrate(c.getContext('2d'), crateSize() * s, i); crateSpr.push(c); }
  /* 09.12.: Eiswürfel (heil / mit Sprung) und Schloss-Kiste */
  eisSpr = [null]; for (i = 1; i <= 2; i++) { c = mkCanvas(eisSize() * s, eisSize() * s); drawEis(c.getContext('2d'), eisSize() * s, i); eisSpr.push(c); }
  schlossSpr = mkCanvas(crateSize() * s, crateSize() * s); drawSchlossKiste(schlossSpr.getContext('2d'), crateSize() * s);
  /* Untergrund immer in der Größe „ganzes Bild“ (S.s0) – beim Zoomen wird nur der sichtbare Ausschnitt davon gestreckt */
  if (!zoom || !bgC) { s = S.s0 || s; bgC = mkCanvas(RW * s, RH * s); TH.boardBg(bgC.getContext('2d'), RW * s, RH * s, s); }
}
function layout() {
  var W = root.clientWidth, H = root.clientHeight, s;
  if (!W || !H || !grid) return;
  dpr = Math.min(3, window.devicePixelRatio || 1);   /* volle Handy-Schärfe (vorher höchstens 2x -> leicht verwischt) */
  root.style.setProperty('--fh', clamp(Math.round(H * 0.075), 50, 84) + 'px');
  /* 09.12. (Mamas Tablet, 10–11 Zoll hochkant): auf hohen Bildschirmen darf das Bild knapp die Hälfte der Höhe nehmen –
     unten bleiben trotzdem 6 Reihen Würfel sichtbar. Am Handy bleibt es bei 40 %. */
  s = Math.floor(Math.min((W - 16 - 2 * TH.framePad) / RW, (H * (H >= 900 ? 0.48 : 0.4) - 2 * TH.framePad) / RH) * dpr);
  if (s < 3) s = 3;   /* 09.12.: vorher mindestens 6 – bei Riesen-Bildern ragte das Bild dann über den Rand; jetzt hilft die Lupe */
  if (s !== S.s0 || dpr !== S.dpr || !S.s) {
    /* neue Größe (neues Level, Drehen, anderes Fenster): wieder das ganze Bild zeigen */
    S.s0 = s; S.s = s; S.dpr = dpr; cam.s = s; cam.x = 0; cam.y = 0; gest = false; camAni = null; camPos();
    buildSprites();
    boardC.width = RW * s; boardC.height = RH * s;
    boardC.style.width = (RW * s / dpr) + 'px'; boardC.style.height = (RH * s / dpr) + 'px';
    boardDirty = true; updLupe();
  }
  if (W !== Wc || H !== Hc || fxC.width !== Math.round(W * dpr)) {
    Wc = W; Hc = H; fxC.width = Math.round(W * dpr); fxC.height = Math.round(H * dpr);
  }
  /* 14.12.: Abstand übereinander 13 statt 8 Punkte (sein Wunsch „nicht so dicht“) */
  /* 14.12. abends: am Handy in der App (Kopfzeile oben) blieben nur ~185 Punkte – 4 Reihen ergaben Mini-Würfel (34 hoch, „Pillen“).
     Jetzt lieber 3 große Reihen (die 4. schaut unten angeschnitten raus), Würfel bis 54 hoch. */
  /* 15.12.2026 sein Wunsch: die nächste Reihe schaut zur Hälfte unter den Joker-Knöpfen hervor (bessere Vorausschau).
     Platz von oben: 12 Rand, je Reihe th + Abstand rg, dann die Vorschau-Reihe, von der gut 45 % über den Jokern zu sehen sind –
     der Rest steckt darunter (die Joker liegen um --vor über dem unteren Rand der Würfel).
     Reihen: so viele wie möglich, solange die Würfel mindestens 42 hoch bleiben; wird es eng (in der App am Handy), rücken sie auf 10 zusammen.
     Gerechnet wird mit der Höhe OHNE den Streifen unter den Jokern – sonst schaukelt es sich auf (neue Höhe → neuer Streifen → neue Höhe). */
  var hq = queuesEl.clientHeight - (S.vorPx || 0), rg = hq < 226 ? 10 : 13, PK = 0.45, rows = 3, r, th, vor, fit;
  for (r = 6; r > 3; r--) if ((hq - 12 - r * rg) / (r + PK) >= 42) { rows = r; break; }
  th = clamp(Math.floor((hq - 12 - rows * rg) / (rows + PK)), 34, 54);
  vor = th + rg;
  fit = Math.max(1, Math.min(8, Math.floor((hq - 12 + rg) / (th + rg))));
  root.style.setProperty('--th', th + 'px');
  root.style.setProperty('--rg', rg + 'px');
  if (vor !== S.vorPx) { S.vorPx = vor; root.style.setProperty('--vor', vor + 'px'); }
  if (fit !== S.vorRow) { S.vorRow = fit; if (grid && !S.won) renderQueues(0); }
  posDirty = true;
}
/* 08.12. abends: Bild genau auf die Bildschirm-Punkte legen. Liegt es um einen halben Punkt versetzt (z. B. beim Zentrieren
   oder bei 125 % Windows-Skalierung), rechnet der Browser es um – dann sind die Fugen mal dick, mal dünn. */
function snapBoard() {
  var b = boardC.getBoundingClientRect(), ox = S.snx || 0, oy = S.sny || 0, l = (b.left - ox) * dpr, t = (b.top - oy) * dpr,
    nx = (Math.round(l) - l) / dpr, ny = (Math.round(t) - t) / dpr;
  if (Math.abs(nx - ox) > 0.002 || Math.abs(ny - oy) > 0.002) { S.snx = nx; S.sny = ny; boardC.style.transform = 'translate(' + nx.toFixed(3) + 'px,' + ny.toFixed(3) + 'px)'; }
}
function measure() {
  snapBoard();
  var r = root.getBoundingClientRect(), b = boardC.getBoundingClientRect(), h = holeEl.getBoundingClientRect(), f = fieldEl.getBoundingClientRect(), i, e;
  bx0 = b.left - r.left; by0 = b.top - r.top; camPos();
  hole.x = h.left - r.left + h.width / 2; hole.y = h.top - r.top + h.height * 0.58;   /* Nachtschicht: die dunkle Öffnung im Hügel sitzt etwas unter der Mitte */
  fieldR.x = f.left - r.left; fieldR.y = f.top - r.top; fieldR.w = f.width; fieldR.h = f.height;
  slotPos.length = 0;
  for (i = 0; i < slotsEl.children.length; i++) { e = slotsEl.children[i].getBoundingClientRect(); slotPos.push({ x: e.left - r.left + e.width / 2, y: e.top - r.top + e.height / 2 }); }
  posDirty = false;
}

/* ---- 09.12.: Zoomen und Verschieben (sein Wunsch für die großen Bilder bis 100 × 75, Mamas Tablet) ----
   Zwei Finger: näher ran / weiter weg und dabei verschieben. Ist man näher dran, schiebt auch ein Finger das Bild.
   Kurz antippen bleibt antippen (Spinne verscheuchen, Kiste aufklopfen); mit Bombe/UFO zählt der Finger sofort.
   Am PC: Mausrad. Solange sich etwas bewegt, wird schnell und einfach gemalt – scharf, sobald die Finger ruhen.
   Gemalt wird immer nur der sichtbare Teil, so bleibt es auch auf älteren Tablets flüssig. */
function camPos() {
  /* bx/by/cell = wo das (ganze, gedachte) Bild gerade auf dem Bildschirm liegt. Die Wege der Ameisen sind in Klötzchen
     gespeichert – nur Anfang (Platz) und Ende (Loch) sind Bildschirm-Punkte und werden hier mit umgerechnet. */
  var ob = bx, oy = by, oc = cell, i, a, j;
  cell = cam.s / dpr; bx = bx0 - cam.x / dpr; by = by0 - cam.y / dpr;
  if (oc > 0 && (ob !== bx || oy !== by || oc !== cell)) for (i = 0; i < ants.length; i++) {
    a = ants[i]; j = a.ph === 1 ? (a.n - 1) * 2 : 0;
    a.P[j] = (ob + a.P[j] * oc - bx) / cell; a.P[j + 1] = (oy + a.P[j + 1] * oc - by) / cell;
  }
}
function sMax() { return Math.max(S.s0, Math.round(34 * dpr)); }
function kannZoom() { return sMax() > S.s0 * 1.25; }
function istNah() { return cam.s > S.s0 + 0.01; }
function camClamp() {
  var VW = boardC.width, VH = boardC.height;
  cam.s = clamp(cam.s, S.s0, sMax());
  cam.x = clamp(cam.x, 0, Math.max(0, RW * cam.s - VW)); cam.y = clamp(cam.y, 0, Math.max(0, RH * cam.s - VH));
}
/* auf Größe ns zoomen; der Bildpunkt unter (px, py) (Punkt im Bild-Fenster, Geräte-Punkte) bleibt, wo er ist */
function camZoom(ns, px, py) {
  var cx = (px + cam.x) / cam.s, cy = (py + cam.y) / cam.s;
  cam.s = clamp(ns, S.s0, sMax()); cam.x = cx * cam.s - px; cam.y = cy * cam.s - py; camClamp();
}
function camMoved() { gest = true; camDirty = true; camPos(); startLoop(); }
/* Finger ruhen: auf ganze Bildpunkte runden (sonst verschwimmen die Fugen) und scharf malen */
function camSettle() {
  var ns = Math.round(cam.s);
  if (ns <= S.s0 * 1.04) ns = S.s0;
  camZoom(ns, boardC.width / 2, boardC.height / 2);
  cam.x = Math.round(cam.x); cam.y = Math.round(cam.y); camClamp();
  camAni = null; gest = false; camPos();
  if (S.s !== cam.s) { S.s = cam.s; buildSprites(true); }
  boardDirty = true; updLupe(); startLoop();
}
/* sofort wieder das ganze Bild (vor dem UFO und zum Feiern) */
function camFit() {
  if (!S.s0) return;
  cam.s = S.s0; cam.x = 0; cam.y = 0; camSettle();
}
/* sanft hin-zoomen (Knopf „Lupe“ / „Ganzes Bild“): Größe gleichmäßig, Bildmitte geradlinig */
function camGeh(ns, px, py) {
  var a = { s: cam.s, x: cam.x, y: cam.y }, b;
  camZoom(ns, px, py); b = { s: cam.s, x: cam.x, y: cam.y };
  if (RUHIG) { camSettle(); return; }
  cam.s = a.s; cam.x = a.x; cam.y = a.y;
  camAni = { a: a, b: b, t: 0 }; gest = true; camDirty = true; startLoop();
}
function camStep(dt) {
  var A = camAni.a, B = camAni.b, VW = boardC.width / 2, VH = boardC.height / 2, e, ax, ay, bxm, bym;
  camAni.t = Math.min(1, camAni.t + dt / 0.3); e = camAni.t; e = e < 0.5 ? 2 * e * e : 1 - 2 * (1 - e) * (1 - e);
  ax = (A.x + VW) / A.s; ay = (A.y + VH) / A.s; bxm = (B.x + VW) / B.s; bym = (B.y + VH) / B.s;
  cam.s = A.s * Math.pow(B.s / A.s, e);
  cam.x = (ax + (bxm - ax) * e) * cam.s - VW; cam.y = (ay + (bym - ay) * e) * cam.s - VH; camClamp();
  if (camAni.t >= 1) { cam.s = B.s; cam.x = B.x; cam.y = B.y; camSettle(); } else camMoved();
}
function updLupe() {
  if (!lupeEl) return;
  /* der Knopf erscheint, wenn die Klötzchen klein sind (große Bilder, kleiner Bildschirm) – oder man gerade näher dran ist */
  var zeig = kannZoom() && (S.s0 / dpr < 11 || istNah());
  lupeEl.hidden = !zeig;
  lupeEl.innerHTML = istNah() ? '🖼️ Ver<br>todo' : '🔍 Lupa';
  lupeEl.title = istNah() ? 'Volver a ver toda la imagen' : 'Ampliar la imagen y moverla con el dedo';
}
function lupe() {
  if (istNah()) { camGeh(S.s0, boardC.width / 2, boardC.height / 2); return; }
  camGeh(clamp(Math.round(Math.max(S.s0 * 2.5, 16 * dpr)), S.s0, sMax()), boardC.width / 2, boardC.height / 2);
  if (!store.tips.lupe) { store.tips.lupe = 1; save(); toast('👆 Con un dedo mueves la imagen. Con dos dedos te acercas o te alejas.', 3600); }
}
var ptr = {}, tapC = null, pz = null, settleId = 0;
function ptPos(e) { var r = boardC.getBoundingClientRect(); return { x: (e.clientX - r.left) * dpr, y: (e.clientY - r.top) * dpr }; }
function ptrListe() { var k, a = []; for (k in ptr) if (Object.prototype.hasOwnProperty.call(ptr, k)) a.push(ptr[k]); return a; }
function pzStart() {   /* Ausgangslage für die Geste merken (bei jedem Wechsel zwischen 1 und 2 Fingern neu) */
  var a = ptrListe();
  if (!a.length) { pz = null; return; }
  if (a.length > 1) pz = { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2, d: Math.max(20, Math.sqrt(Math.pow(a[0].x - a[1].x, 2) + Math.pow(a[0].y - a[1].y, 2))), n: 2 };
  else pz = { x: a[0].x, y: a[0].y, d: 0, n: 1 };
  pz.s = cam.s; pz.cx = cam.x; pz.cy = cam.y;
}
function onBoardDown(e) {
  if (S.mode) { boardTap(e); return; }   /* Bombe / UFO zielen: sofort */
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  camAni = null;
  ptr[e.pointerId] = ptPos(e);
  try { boardC.setPointerCapture(e.pointerId); } catch (x) {}
  tapC = ptrListe().length === 1 ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
  pzStart();
}
function onBoardMove(e) {
  if (!ptr[e.pointerId]) return;
  var a, mx, my, d, cx, cy;
  ptr[e.pointerId] = ptPos(e);
  if (tapC && Math.abs(e.clientX - tapC.x) + Math.abs(e.clientY - tapC.y) > 10) tapC = null;
  if (tapC || !pz) return;
  a = ptrListe();
  if (a.length !== pz.n) { pzStart(); return; }
  if (a.length >= 2) {
    if (!kannZoom()) return;
    mx = (a[0].x + a[1].x) / 2; my = (a[0].y + a[1].y) / 2;
    d = Math.max(20, Math.sqrt(Math.pow(a[0].x - a[1].x, 2) + Math.pow(a[0].y - a[1].y, 2)));
    cx = (pz.x + pz.cx) / pz.s; cy = (pz.y + pz.cy) / pz.s;   /* dieser Bildpunkt bleibt zwischen den Fingern */
    cam.s = clamp(pz.s * d / pz.d, S.s0, sMax()); cam.x = cx * cam.s - mx; cam.y = cy * cam.s - my; camClamp();
  } else {
    if (!istNah()) return;   /* ganzes Bild: da gibt es nichts zu verschieben */
    cam.x = pz.cx - (a[0].x - pz.x); cam.y = pz.cy - (a[0].y - pz.y); camClamp();
  }
  camMoved();
}
function onBoardUp(e) {
  if (!ptr[e.pointerId]) return;
  delete ptr[e.pointerId];
  var tap = e.type === 'pointerup' && tapC && tapC.id === e.pointerId && !gest;
  tapC = null;
  if (tap) boardTap(e);
  if (ptrListe().length) pzStart(); else { pz = null; if (gest && !camAni) camSettle(); }
}
function onWheel(e) {
  if (!kannZoom()) return;
  e.preventDefault();
  var p = ptPos(e);
  camAni = null; camZoom(cam.s * Math.exp(-clamp(e.deltaY, -120, 120) * 0.0018), p.x, p.y); camMoved();
  clearTimeout(settleId); settleId = later(camSettle, 170);
}

/* ---- Züge ---- */
function snapshot() {
  /* Klötzchen, zu denen schon eine Ameise unterwegs ist, sind bereits abgezählt – fürs Zurücknehmen gelten sie als gefressen */
  var g = new Uint8Array(grid), i;
  for (i = 0; i < g.length; i++) if (res[i]) g[i] = 0;
  return { grid: g, mask: new Uint8Array(mask), moves: S.moves, draht: S.draht,
    crates: crates.map(function (c) { return { id: c.id, x: c.x, y: c.y, s: c.s, n: c.n, sh: 0, kill: false, eis: c.eis, schloss: c.schloss }; }),
    spiders: spiders.map(function (p) { return { x: p.x, y: p.y, r: p.r, cells: p.cells.slice(0), ph: p.ph, kill: false }; }),
    q: S.queues.map(function (q) { return q.map(function (t) { return { id: t.id, c: t.c, n: t.n, hid: t.hid, lid: t.lid, ph: t.ph, lk: t.lk, mg: t.mg, zange: t.zange, wz: t.wz }; }); }),
    slots: S.slots.map(function (s) { return s ? { id: s.id, c: s.c, n: s.n } : null; }) };
}
function pushUndo() { S.undo.push(snapshot()); if (S.undo.length > 40) S.undo.shift(); }
function stuckOff() { S.stuckShown = false; if (!ovEl.hidden && ovEl.className.indexOf('ag-soft') >= 0) hideOv(); }
function doUndo() {
  var u = S.undo.pop(), i;
  if (!u) { toast('Ahora no hay nada que deshacer.'); snd('no'); return; }
  grid.set(u.grid); mask.set(u.mask); S.moves = u.moves; S.queues = u.q; S.draht = !!u.draht;
  S.slots = u.slots.map(function (s) { return s ? { id: s.id, c: s.c, n: s.n, pend: 0, wait: 0, acc: 0, numEl: null } : null; });
  ants.length = 0; for (i = 0; i < res.length; i++) res[i] = 0;
  crates = u.crates; spiders = u.spiders; rebuildLocks();
  recount(); bfsDirty = true; boardDirty = true; renderSlots(); renderQueues(0); snd('zurueck'); vib(25);
}
function freeSlots() { var a = [], i; for (i = 0; i < S.slots.length; i++) if (!S.slots[i] && !(S.draht && i === 4)) a.push(i); return a; }
function ghost(fromEl, toEl, K, n) {
  if (!fromEl || !toEl) return;
  var r = root.getBoundingClientRect(), a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
  var g = el('div', 'ag-tile ag-front ag-ghost', '<span>' + n + '</span>');
  g.setAttribute('style', colStyle(K) + ';left:' + (a.left - r.left) + 'px;top:' + (a.top - r.top) + 'px;width:' + a.width + 'px;height:' + a.height + 'px');
  root.appendChild(g); void g.offsetWidth;
  var sc = Math.min(b.width / a.width, b.height / a.height) * 0.9;
  g.style.transform = 'translate(' + (b.left + (b.width - a.width * sc) / 2 - a.left) + 'px,' + (b.top + (b.height - a.height * sc) / 2 - a.top) + 'px) scale(' + sc + ')';
  setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 200);
}
function place(c, t, si) {
  ghost(colEls[c].firstElementChild, slotsEl.children[si], pal[t.c], t.n);
  S.queues[c].shift();
  S.slots[si] = { id: t.id, c: t.c, n: t.n, pend: 0, wait: 0.17, acc: SPAWN, numEl: null };
  updateSlot(si, true);
}
function tapTile(c) {
  if (S.busy || S.won) return;
  var q = S.queues[c], t = q[0], fr, pp = null, pt = null, e0 = colEls[c].firstElementChild, k, o, other = false;
  if (!t) return;
  if (t.zange) {   /* 09.12. ✂️ Zange: schneidet den Stacheldraht durch, braucht keinen Platz */
    pushUndo(); S.moves++; stuckOff(); q.shift(); S.draht = false;
    var pz = slotPos[4];
    if (pz) { parts.push({ k: 'ring', x: pz.x, y: pz.y, t: 0, life: 0.45, s: 40, col: '#c9d1da' }); for (k = 0; k < 8; k++) parts.push({ k: 'chip', x: pz.x, y: pz.y, vx: Math.cos(k * 0.8) * 90, vy: Math.sin(k * 0.8) * 90 - 60, t: 0, life: 0.6, s: 5, r: k, vr: 9, col: (k % 2) ? '#b9c1ca' : '#3d434a' }); }
    updateSlot(4, false); renderQueues(1 << c); snd('zaun'); vib([15, 30, 15]);
    toast('✂️ ¡Zas! Adiós al alambre de púas: el lugar 5 está libre.', 2200);
    if (!hintEl.hidden) { hintEl.hidden = true; root.classList.remove('ag-zeig'); }
    return;
  }
  if (t.wz) { wzTap(c, t); return; }   /* 14.12. Werkzeug-Würfel */
  if (t.lid && lidClosed(t)) {
    wig(e0); vib([8, 40, 8]); snd('no');
    for (k = 0; k < 4; k++) if (k !== c && playable(k, false)) other = true;
    if (!other) { S.moves++; renderQueues(0); toast('Las puertas deslizantes se abren: ahora sí.'); }
    else toast('¡Puertas cerradas! Se abrirán tras tu próxima jugada.');
    return;
  }
  if (t.lk) {
    pp = partnerPos(t);
    if (pp) {
      if (pp.i !== 0) { wig(e0); vib([8, 40, 8]); snd('no'); toast('Estos dos van unidos: primero quita el cubo que está delante de su pareja.'); return; }
      pt = S.queues[pp.c][0];
    }
  }
  if (t.mg) {
    var same = sameSlots(t.c);
    if (same.length >= 2) { pushUndo(); S.moves++; stuckOff(); doMerge(c, t, same[0], same[1]); renderQueues(1 << c); renderTop(); return; }
  }
  fr = freeSlots();
  if (fr.length < (pt ? 2 : 1)) {
    wig(slotsEl); wig(e0); vib([8, 40, 8]); snd('no');
    toast(pt ? 'La pareja necesita dos lugares libres.' : 'No hay ningún lugar libre: un comodín te ayuda.');
    return;
  }
  pushUndo(); S.moves++; stuckOff();
  place(c, t, fr[0]);
  if (pt) place(pp.c, pt, fr[1]);
  renderQueues((1 << c) | (pt ? (1 << pp.c) : 0));
  if (!hintEl.hidden) { hintEl.hidden = true; root.classList.remove('ag-zeig'); }
  snd('tap'); vib(12);
}
function sameSlots(c) { var a = [], i; for (i = 0; i < S.slots.length; i++) if (S.slots[i] && S.slots[i].c === c) a.push(i); return a; }
function doMerge(c, t, ia, ib) {
  var A = S.slots[ia], B = S.slots[ib], i, p, k;
  ghost(colEls[c].firstElementChild, slotsEl.children[ia], pal[t.c], t.n);
  ghost(slotsEl.children[ib], slotsEl.children[ia], pal[t.c], B.n);
  S.queues[c].shift();
  A.n += B.n + t.n; A.pend += B.pend; A.wait = Math.max(A.wait, 0.17);
  for (i = 0; i < ants.length; i++) if (ants[i].tid === B.id) ants[i].tid = A.id;
  S.slots[ib] = null; updateSlot(ib, false); updateSlot(ia, true);
  p = slotPos[ia];
  if (p) {
    parts.push({ k: 'ring', x: p.x, y: p.y, t: -0.15, life: 0.45, s: 44, col: pal[t.c].m });
    parts.push({ k: 'ring', x: p.x, y: p.y, t: -0.25, life: 0.5, s: 30, col: '#fffaf0' });
    for (k = 0; k < 10; k++) parts.push({ k: 'puff', x: p.x, y: p.y, vx: Math.cos(k * 0.63) * 90, vy: Math.sin(k * 0.63) * 90, t: -0.15, life: 0.45, s: 5, col: pal[t.c].l });
  }
  snd('merge'); vib([15, 30, 45]); toast('¡Fusionados! Dos lugares vuelven a estar libres ✨', 1800);
}
function playable(c, lidOk) {
  var t = S.queues[c][0], pp, need = 1;
  if (!t) return false;
  if (t.zange || t.wz) return true;
  if (t.lid && lidClosed(t) && !lidOk) return false;
  if (t.mg && sameSlots(t.c).length >= 2) return true;
  if (t.lk) { pp = partnerPos(t); if (pp) { if (pp.i !== 0) return false; need = 2; } }
  return freeSlots().length >= need;
}
function slotById(id) { for (var i = 0; i < S.slots.length; i++) if (S.slots[i] && S.slots[i].id === id) return i; return -1; }
function freeSlot(i, pop) {
  var s = S.slots[i], p = slotPos[i], k;
  S.slots[i] = null; updateSlot(i, false);
  if (pop && s && p) {
    parts.push({ k: 'ring', x: p.x, y: p.y, t: 0, life: 0.35, s: 30, col: pal[s.c].m });
    for (k = 0; k < 7; k++) parts.push({ k: 'puff', x: p.x, y: p.y, vx: Math.cos(k * 0.9) * 70, vy: Math.sin(k * 0.9) * 70, t: 0, life: 0.4, s: 5, col: pal[s.c].l });
    sparkle(p.x, p.y, 5, 24);
    snd('pop'); vib(18);
    kombo(p.x, p.y);
  }
}
/* Nachtschicht 08.12.: werden mehrere Teller kurz nacheinander leer, steigt ein Lob auf und das Plopp klingt höher */
var KOMBO = ['', '', '¡Doble delicia!', '¡Triple delicia!', '¡Racha glotona!'];
function kombo(x, y) {
  var now = performance.now();
  S.kN = now - (S.kT || 0) < 1700 ? (S.kN || 1) + 1 : 1; S.kT = now;
  if (S.kN < 2) return;
  for (var i = parts.length - 1; i >= 0; i--) if (parts[i].k === 'wort') { parts[i] = parts[parts.length - 1]; parts.pop(); }   /* immer nur ein Lob zugleich */
  parts.push({ k: 'wort', x: (Wc || 360) / 2, y: y - 32, t: 0, life: 1.15, txt: KOMBO[Math.min(S.kN, 4)] + (S.kN > 4 ? ' ×' + S.kN : '') });
  snd('kombo');
}
function addSlot() {
  if (S.slots.length >= 7) { toast('No caben más lugares: prueba “Mezclar” o el OVNI.'); snd('no'); return; }
  pushUndo(); S.slots.push(null); renderSlots(); stuckOff(); snd('platz'); vib(25);
  var e = slotsEl.lastChild; if (e) { e.style.animation = 'agIn .3s'; }
}
function doShuffle() {
  pushUndo();
  var g = new Uint8Array(grid), i, s, ded = {};
  for (i = 0; i < g.length; i++) if (res[i]) g[i] = 0;
  for (i = 0; i < S.slots.length; i++) { s = S.slots[i]; if (s) ded[s.c] = (ded[s.c] || 0) + Math.max(0, s.n - s.pend); }
  var rem = 0, wzAlt = []; for (i = 0; i < g.length; i++) if (g[i]) rem++;
  S.queues.forEach(function (q) { q.forEach(function (t) { if (t.wz) wzAlt.push(t.wz); }); });   /* 14.12.: Werkzeuge bleiben beim Mischen erhalten */
  S.queues = genQueues(g, ded, 2, Math.max(4, Math.round(rem / S.avg)), S.F.hid ? (S.hard ? 0.28 : 0.1) : 0, { link: S.F.link, lid: S.F.lid, merge: S.F.merge, hard: S.hard }, S.avg);
  if (wzAlt.length) wzEinreihen(S.queues, wzAlt, true);
  bfsDirty = true; renderQueues(15); stuckOff(); snd('mischen'); vib(25);
}
function deductTiles(c, k) {
  var i, s, d, q, j, t, any;
  for (i = 0; i < S.slots.length && k > 0; i++) {
    s = S.slots[i];
    if (s && s.c === c) { d = Math.min(k, s.n - s.pend); if (d > 0) { s.n -= d; k -= d; if (s.n <= 0) freeSlot(i, true); else setNum(s); } }
  }
  for (j = 0; k > 0; j++) {
    any = false;
    for (q = 0; q < 4 && k > 0; q++) { t = S.queues[q][j]; if (!t) continue; any = true; if (t.c === c) { d = Math.min(k, t.n); t.n -= d; k -= d; } }
    if (!any) break;
  }
  for (q = 0; q < 4; q++) S.queues[q] = S.queues[q].filter(function (t) { return t.n > 0 || t.zange || t.wz; });
}
/* sanft = 14.12. Glückskäfer: kleinerer Kreis, kein Knall – die Klötzchen hüpfen nur weg, dazu goldenes Funkeln */
function explode(gx, gy, sanft) {
  var R = sanft ? kaeferR() : Math.max(2.7, GW / 11), x, y, i, c, dx, dy, removed = {}, px = bx + (gx + 1) * cell, py = by + (gy + 1) * cell, a, v, k;
  for (y = Math.max(0, Math.floor(gy - R)); y <= Math.min(GH - 1, Math.ceil(gy + R)); y++)
    for (x = Math.max(0, Math.floor(gx - R)); x <= Math.min(GW - 1, Math.ceil(gx + R)); x++) {
      dx = x + 0.5 - gx; dy = y + 0.5 - gy;
      if (dx * dx + dy * dy > R * R) continue;
      i = y * GW + x;
      if (crate[i] && crates[crate[i] - 1]) crates[crate[i] - 1].kill = true;
      if (web[i] && spiders[web[i] - 1]) spiders[web[i] - 1].kill = true;
      c = grid[i]; if (!c) continue;
      grid[i] = 0; mask[i] = 0; S.left--; cnt[c]--;
      if (!res[i]) removed[c] = (removed[c] || 0) + 1;
      a = Math.atan2(dy, dx) + (rnd() - 0.5) * 0.6; v = (90 + rnd() * 200) * cell / 12 * (sanft ? 0.45 : 1);
      parts.push({ k: 'deb', x: bx + (x + 1.5) * cell, y: by + (y + 1.5) * cell, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, t: 0, life: 0.65 + rnd() * 0.4, c: c, s: cell, r: rnd() * 6, vr: (rnd() - 0.5) * 16 });
    }
  for (c in removed) deductTiles(+c, removed[c]);
  if (fence && fenceSegs.length) {   /* die Bombe wirft auch Zaunstücke in ihrer Nähe um */
    var gone = [], fz, j2, ex, ey;
    for (k = 0; k < fenceSegs.length; k++) {
      fz = fenceSegs[k]; if (!fz.cells.length || !fence[fz.cells[0]]) continue;
      for (j2 = 0; j2 < fz.cells.length; j2++) { ex = fz.cells[j2] % RW - 0.5 - gx; ey = ((fz.cells[j2] / RW) | 0) - 0.5 - gy; if (ex * ex + ey * ey <= R * R) break; }
      if (j2 < fz.cells.length) { for (j2 = 0; j2 < fz.cells.length; j2++) fence[fz.cells[j2]] = 0; gone.push(fz); }
    }
    if (gone.length) fenceFall(gone);
  }
  fixLinks(); sweep();
  if (sanft) {
    sparkle(px, py, 18, R * cell * 1.2); sparkle(px, py, 8, R * cell * 0.8, '#ffffff');
    parts.push({ k: 'ring', x: px, y: py, t: 0, life: 0.5, s: R * cell * 2.2, col: '#ffe27e' });
    parts.push({ k: 'wzb', img: 'kaefer', x: px, y: py, t: 0, life: 0.9, s: 40, schwung: 3 });
    bfsDirty = true; boardDirty = true; renderQueues(0); S.busy = false; snd('merge'); vib([12, 25, 12]);
    return;
  }
  parts.push({ k: 'flash', x: px, y: py, t: 0, life: 0.24, s: R * cell * 1.3 });
  /* Nachtschicht 08.12.: echter Knall – Feuerball, Funken mit Schweif, Rauch steigt auf (Zufall nur fürs Aussehen) */
  parts.push({ k: 'feuer', x: px, y: py, t: 0, life: 0.42, s: R * cell * 1.15 });
  for (k = 0; k < 16; k++) { a = Math.random() * TAU; v = (170 + Math.random() * 230) * cell / 12; parts.push({ k: 'funke', x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, t: 0, life: 0.32 + Math.random() * 0.3 }); }
  parts.push({ k: 'ring', x: px, y: py, t: 0, life: 0.45, s: R * cell * 2.1, col: TH.boomRing });
  for (k = 0; k < 9; k++) { a = rnd() * TAU; parts.push({ k: 'puff', x: px, y: py, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60 - 38, t: 0.04 * k - 0.1, life: 0.75 + rnd() * 0.35, s: 9 + rnd() * 9, col: TH.smoke }); }
  frameEl.classList.remove('ag-shake'); void frameEl.offsetWidth; frameEl.classList.add('ag-shake');
  bfsDirty = true; boardDirty = true; renderQueues(0); S.busy = false; snd('boom'); vib([40, 30, 70]);
}
function boardTap(e) {
  if (S.busy || S.won) return;
  var r = boardC.getBoundingClientRect(), gx = (e.clientX - r.left + cam.x / dpr) / cell - 1, gy = (e.clientY - r.top + cam.y / dpr) / cell - 1, x, y, i, best = -1, bd = 1e9, dx, dy, d, any = false, RB = Math.max(2.7, GW / 11), W0 = Math.ceil(RB) + 1, k, sp, cr, pad;
  if (!S.mode) {
    for (k = 0; k < spiders.length; k++) {
      sp = spiders[k]; dx = (sp.x + 0.5 - gx) * cell; dy = (sp.y + 0.5 - gy) * cell;
      if (dx * dx + dy * dy < Math.pow(Math.max(26, sp.r * cell), 2)) { e.preventDefault(); pushUndo(); sp.kill = true; sweep(); stuckOff(); toast('¡Fuera! La araña se fue.', 1600); return; }
    }
    pad = 8 / cell;
    for (k = 0; k < crates.length; k++) {
      cr = crates[k];
      if (gx >= cr.x - pad && gx <= cr.x + cr.s + pad && gy >= cr.y - pad && gy <= cr.y + cr.s + pad) { e.preventDefault(); pushUndo(); knock(k, false); stuckOff(); return; }
    }
    return;
  }
  e.preventDefault();
  for (y = Math.max(0, Math.floor(gy - W0)); y <= Math.min(GH - 1, Math.ceil(gy + W0)); y++)
    for (x = Math.max(0, Math.floor(gx - W0)); x <= Math.min(GW - 1, Math.ceil(gx + W0)); x++) {
      i = y * GW + x; if (!grid[i]) continue;
      dx = x + 0.5 - gx; dy = y + 0.5 - gy; d = dx * dx + dy * dy;
      if (d <= RB * RB) any = true;
      if (d < bd && !mask[i]) { bd = d; best = i; }
    }
  if (S.mode === 'bomb') {
    if (!any) { toast('Ahí ya no queda nada: toca los bloques.'); return; }
    S.jok = true; pushUndo(); setMode(null); S.busy = true; stuckOff(); vib(25);
    parts.push({ k: 'bomb', x: bx + (gx + 1) * cell, y: by + (gy + 1) * cell, t: 0, life: 0.34, gx: gx, gy: gy, s: cell * 1.3 }); snd('zuend');
  } else if (S.mode === 'ufo') {
    if (best < 0 || bd > Math.max(2.5, GW * GW / 400)) { toast('Toca un bloque del color que quieres quitar.'); return; }
    if (!S.busy) S.jok = true;
    doUfo(grid[best]);
  }
}
function doUfo(c) {
  if (S.busy || !c || !pal[c]) return;
  pushUndo(); setMode(null); S.busy = true; stuckOff(); snd('ufo'); vib([20, 60, 20, 60, 20]);
  if (posDirty) measure();
  if (istNah() || gest) camFit();   /* 09.12.: das UFO fliegt über das ganze Bild – also wieder alles zeigen */
  ufo = { t: 0, c: c, x: -70, y: by - 30, tilt: 0, beam: 0, done: false, px: -70 };
}
function suck(x, y, c, size, delay) { parts.push({ k: 'suck', x: x, y: y, x0: x, y0: y, t: -delay, life: 0.5, c: c, s: size, r: 0, vr: (rnd() - 0.5) * 14 }); }
function applyUfo(c) {
  var i, x, y, a, s, q, t, e, r = root.getBoundingClientRect(), b, any = false, k;
  for (i = 0; i < grid.length; i++) if (grid[i] === c) {
    x = i % GW; y = (i / GW) | 0; grid[i] = 0; mask[i] = 0; res[i] = 0; S.left--;
    /* 09.12.: bei Riesen-Bildern nicht tausende Flug-Klötzchen auf einmal (höchstens etwa 450) */
    if (cnt[c] <= 450 || rnd() < 450 / cnt[c]) suck(bx + (x + 1.5) * cell, by + (y + 1.5) * cell, c, cell, rnd() * 0.95);
  }
  cnt[c] = 0;
  for (i = ants.length - 1; i >= 0; i--) { a = ants[i]; if (a.c === c) { res[a.g] = 0; if (a.mit) for (k = 0; k < a.mit.length; k++) res[a.mit[k]] = 0; suck(bx + a.x * cell, by + a.y * cell, c, cell * 0.8, rnd() * 0.3); ants[i] = ants[ants.length - 1]; ants.pop(); } }
  for (i = 0; i < S.slots.length; i++) { s = S.slots[i]; if (s && s.c === c) { if (slotPos[i]) suck(slotPos[i].x, slotPos[i].y, c, 26, 0.3 + rnd() * 0.4); S.slots[i] = null; updateSlot(i, false); } }
  for (q = 0; q < 4; q++) {
    for (i = 0; i < S.queues[q].length; i++) {
      t = S.queues[q][i]; if (t.c !== c) continue;
      e = colEls[q].children[i];
      if (e) { b = e.getBoundingClientRect(); e.classList.add('ag-gone'); if (b.top < r.bottom - 60) suck(b.left - r.left + b.width / 2, b.top - r.top + b.height / 2, c, 26, 0.4 + rnd() * 0.5); }
      any = true;
    }
    S.queues[q] = S.queues[q].filter(function (t) { return t.c !== c; });
  }
  fixLinks();
  bfsDirty = true; boardDirty = true;
  var tok = S.tok;
  later(function () { if (tok === S.tok) renderQueues(any ? 15 : 0); }, 400);
}

/* ---- Hilfs-Leiste (Bombe zielen / UFO-Farbe wählen) ---- */
function setMode(m) {
  var i, h;
  S.mode = m;
  frameEl.classList.toggle('ag-aim', !!m);
  $('.ag-j-bomb').classList.toggle('ag-act', m === 'bomb');
  $('.ag-j-ufo').classList.toggle('ag-act', m === 'ufo');
  if (!m) { pickEl.hidden = true; return; }
  if (m === 'bomb') h = '<div>💣 Toca la imagen: ¡ahí explota!</div>';
  else {
    /* Nachtschicht 08.12.: gleich lange Reihen (8 Farben = 4 + 4 statt 7 + 1 einsamer Punkt) */
    var nf = 0; for (i = 1; i < pal.length; i++) if (cnt[i] > 0) nf++;
    var maxPer = Math.min(7, Math.max(3, Math.floor((root.clientWidth - 64 + 8) / 56))), per = Math.ceil(nf / Math.ceil(nf / maxPer));
    h = '<div>🛸 ¿Qué color quieres quitar por completo?<br>Toca la imagen o un punto:</div><div class="ag-dots" style="max-width:' + (per * 56) + 'px;margin-left:auto;margin-right:auto">';
    for (i = 1; i < pal.length; i++) if (cnt[i] > 0) h += '<button type="button" class="ag-dot" data-a="col" data-ci="' + i + '" style="' + colStyle(pal[i]) + '" aria-label="Color ' + i + '"></button>';
    h += '</div>';
  }
  h += '<div class="ag-row" style="margin:8px 0 0"><button type="button" class="ag-btn ag-b2" data-a="cancel">✕ Cancelar</button></div>';
  pickEl.innerHTML = h; pickEl.style.top = (fieldEl.offsetTop - 2) + 'px'; pickEl.hidden = false;
}

/* ---- Karten: Festgefahren / Geschafft / Level-Auswahl ---- */
function hideOv() { ovEl.hidden = true; ovEl.innerHTML = ''; S.ov = ''; }
var TIPS = {
  hid: ['❔ Cubos ocultos', 'Algunos cubos solo muestran su color cuando llegan al frente.'],
  lid: ['🚪 Cubos con puerta deslizante', 'Las puertas grises se abren o se cierran tras cada jugada. Si la puerta está cerrada, no puedes tocar ese cubo: juega antes otro.'],
  link: ['🔗 Parejas encadenadas', 'Dos cubos van unidos. Cuando los dos están delante, suben juntos a dos lugares.'],
  mask: ['❓ Bloques sorpresa', 'Su color solo aparece cuando las hormigas llegan a ellos.'],
  crate: ['🔨 Caja de madera', 'Las hormigas la abren a martillazos. Tú también puedes golpearla: solo tócala.'],
  merge: ['✨ Cubos fusión (dos barras)', 'Si arriba ya hay dos lugares ocupados con su color, se fusiona con ellos en uno solo y quedan libres dos lugares.'],
  spider: ['🕷️ Araña con telaraña', 'Las hormigas no llegan debajo de la telaraña. Toca la araña y saldrá corriendo.'],
  fence: ['🪵 Valla en el borde', 'Las hormigas solo entran por las aberturas de abajo de la valla y desde ahí se abren paso comiendo. Cuando se comen todo lo que hay detrás de un trozo de valla, este se cae. Más adelante también hay muros de piedra: funcionan igual.'],
  /* 09.12.: die neuen Hindernisse */
  wand: ['🧱 Muros en la imagen', 'En medio de la imagen hay trozos de muro. Las hormigas los rodean. Cuando se comen todo lo que hay alrededor de un trozo de muro, se derrumba.'],
  eis: ['🧊 Bloque de hielo', 'Algunos bloques están congelados. Cuando las hormigas comen justo al lado, el hielo se agrieta; la segunda vez, se rompe. También puedes golpearlo tú: tócalo dos veces.'],
  honig: ['🍯 Miel', 'Algunos bloques tienen miel. La hormiga que se lleva uno se queda pegada un momento y luego sigue. Solo cuesta un poquito de tiempo.'],
  schloss: ['🔑 Caja con candado', 'Esta caja no se abre con el martillo. En algún lugar de la imagen hay una llave dorada sobre un bloque. Cuando las hormigas se lo llevan, el candado se abre.'],
  seil: ['🪢 Cuerda con anilla de color', 'Una cuerda bloquea el paso. Al final de la cuerda hay un bloque con una anilla de color. Cuando las hormigas se llevan justo ese bloque, la cuerda se suelta.'],
  draht: ['✂️ Alambre de púas y tenazas', 'El 5.º lugar de arriba está cerrado con alambre de púas. Abajo, entre los cubos, hay unas tenazas: tócalas y ¡zas!, el lugar queda libre.'],
  tunnel: ['🕳️ Túneles', 'Dos agujeros con anillos del mismo color están conectados bajo tierra. Las hormigas entran por uno y salen por el otro: así llegan a zonas que, si no, seguirían cerradas.'],
  pfeil: ['➡️ Bloques con flecha', 'Las hormigas solo pueden llevarse un bloque con flecha si llegan en la dirección de la flecha, es decir, desde el lado del que viene la flecha.'],
  /* 14.12.: Werkzeug-Würfel */
  hammer: ['🔨 Cubo martillo', 'Abajo, entre los cubos, hay un martillo. Tócalo y ¡crac!, hasta tres cajas de madera se abren de golpe. No necesita un lugar arriba.'],
  besen: ['🧹 Cubo escoba', 'Abajo, entre los cubos, hay una escoba. Tócala y ¡zas!, hasta tres telarañas desaparecen. No necesita un lugar arriba.'],
  kaefer: ['🐞 Mariquita', 'A veces hay una mariquita abajo. Tócala: vuela a la imagen y se come un trozo redondo. No necesita un lugar arriba.'],
  paket: ['🎁 Sorpresa', 'A veces hay un regalo abajo. Tócalo y mira qué hay dentro: una mariquita, hormigas veloces, un martillo o una escoba.']
};
var TIP_ORDER = ['hid', 'lid', 'link', 'mask', 'crate', 'merge', 'spider', 'fence', 'wand', 'eis', 'honig', 'schloss', 'seil', 'draht', 'tunnel', 'pfeil', 'hammer', 'besen', 'kaefer', 'paket'];
/* Nachtschicht 08.12.: Beispiel-Würfel zum Tipp (nur für die Würfel unten; die Klötzchen im Bild sieht man ja oben) */
function tipBsp(k) {
  var a = pal[1] || pal[0], b = pal[2] || a;
  function w(K, cls, inner, st) { return '<div class="ag-tile ag-front' + cls + '" style="' + colStyle(K) + (st || '') + '">' + inner + '</div>'; }
  function f(x, cap) { return '<figure>' + x + '<figcaption>' + cap + '</figcaption></figure>'; }
  if (!a || !a.m) return '';
  if (k === 'hid') return '<div class="ag-tipbsp">' + f('<div class="ag-tile ag-hid"><span>?</span></div>', 'atrás:<br>oculto') + f(w(a, '', '<span>12</span>'), 'delante:<br>se ve el color') + '</div>';
  if (k === 'lid') return '<div class="ag-tipbsp">' + f(w(a, ' ag-lid ag-lidc', '<i class="ag-lidel"></i><span>12</span>'), 'puerta cerrada:<br>espera') + f(w(a, ' ag-lid ag-lido', '<i class="ag-lidel"></i><span>12</span>'), 'puerta abierta:<br>tócalo') + '</div>';
  if (k === 'link') return '<div class="ag-tipbsp">' + f('<div class="ag-lk2">' + w(a, ' ag-lk ag-lkR', '<span>8</span><i class="ag-chain">🔗</i><i class="ag-bar ag-barR"></i>', ';--lkc:' + LKC[0]) + w(b, ' ag-lk ag-lkL', '<span>9</span><i class="ag-chain">🔗</i><i class="ag-bar ag-barL"></i>', ';--lkc:' + LKC[0]) + '</div>', 'unidos por cadena =<br>una pareja') + '</div>';
  if (k === 'merge') return '<div class="ag-tipbsp">' + f(w(a, ' ag-mgt', '<span>9</span><i class="ag-mg"></i>'), 'dos barras =<br>se fusiona') + '</div>';
  if (k === 'draht') return '<div class="ag-tipbsp">' + f('<div class="ag-slot ag-tipslot">' + DRAHT_HTML + '</div>', 'lugar 5:<br>bloqueado') + f(w(ZANGE_K, ' ag-zange', ZANGE_SVG), 'tenazas:<br>tócalas') + '</div>';
  if (WZ[k]) return '<div class="ag-tipbsp">' + f(w(WZ[k].K, ' ag-wz ag-wz-' + k, WZ[k].svg), WZ[k].n + ':<br>tócalo') + '</div>';
  return '';
}
function showTips() {
  if (startBild || startSperre) return;   /* 12.12.: solange der Startbildschirm offen ist, kommen die Tipps danach */
  var k, h = '', any = false, order = TIP_ORDER, i;
  for (i = 0; i < order.length; i++) {
    k = order[i];
    if (S.F[k] && !store.tips[k]) { store.tips[k] = 1; any = true; h += '<div class="ag-tip"><b>' + TIPS[k][0] + '</b><br>' + TIPS[k][1] + tipBsp(k) + '</div>'; }
  }
  if (!any) return;
  save(); S.ov = 'tip';
  ovEl.className = 'ag-ov';
  ovEl.innerHTML = '<div class="ag-card"><h2>Novedad en este nivel</h2>' + h + '<button type="button" class="ag-btn ag-big ag-b1" data-a="close">👍 Entendido</button></div>';
  ovEl.hidden = false;
}
function speedToPos(v) { return Math.round(100 * Math.log(v / 0.15) / Math.log(20)); }
function posToSpeed(p) { return Math.round(0.15 * Math.pow(20, p / 100) * 100) / 100; }
function showTempo(keep) {
  var i, s, cur = nearSpeed(S.speed), h = '<div class="ag-card' + (keep ? ' ag-noanim' : '') + '"><h2>Velocidad</h2><p>¿A qué velocidad van las hormigas?</p><div class="ag-presets">';
  for (i = 0; i < SPEEDS.length; i++) { s = SPEEDS[i]; h += '<button type="button" class="ag-btn ag-b2 ag-pre' + (s === cur ? ' ag-cur' : '') + '" data-a="sp" data-v="' + s.v + '"><span>' + s.e + '</span> ' + s.n + '</button>'; }
  h += '</div><div class="ag-sl"><span>más lento</span><input type="range" class="ag-range" min="0" max="100" step="1" value="' + speedToPos(S.speed) + '" aria-label="Velocidad"><span>más rápido</span></div>' +
    '<p class="ag-spl">' + cur.e + ' ' + cur.n + '</p>' +
    '<button type="button" class="ag-btn ag-big ag-b1" data-a="close">✓ Listo</button></div>';
  S.ov = 'tempo'; ovEl.className = 'ag-ov'; ovEl.innerHTML = h; ovEl.hidden = false;
}
function onRange(e) {
  var t = e.target, cur, b, i;
  if (t && t.classList && t.classList.contains('ag-lvin')) {   /* 14.12. Level-Nummer eingetippt */
    if (e.type === 'change') { S.pick = clamp(parseInt(t.value, 10) || S.pick || 1, 1, LV_MAX); showLevels(true); }
    return;
  }
  if (!t || !t.classList || !t.classList.contains('ag-range')) return;
  S.speed = clamp(posToSpeed(+t.value), 0.15, 3); store.speed = S.speed; cur = nearSpeed(S.speed);
  b = root.querySelector('.ag-spl'); if (b) b.textContent = cur.e + ' ' + cur.n;
  b = root.querySelectorAll('.ag-pre');
  for (i = 0; i < b.length; i++) b[i].classList.toggle('ag-cur', +b[i].getAttribute('data-v') === cur.v);
  renderTop();
  if (e.type === 'change') save();
}
function showStuck() {
  S.stuckShown = true; S.ov = 'stuck';
  ovEl.className = 'ag-ov ag-soft';
  ovEl.innerHTML = '<div class="ag-card"><h2>¡Sin salida!</h2><p>No pasa nada: un comodín te ayuda a seguir:</p>' +
    '<div class="ag-row">' + jokHtml('undo') + jokHtml('slot') + jokHtml('mix') + jokHtml('ufo') + '</div>' +
    '<div class="ag-row" style="margin:0"><button type="button" class="ag-btn ag-b2" data-a="again">↻ Otra vez</button><button type="button" class="ag-btn ag-b2" data-a="close">👀 Echar un vistazo</button></div></div>';
  ovEl.hidden = false; vib([15, 50, 15]); snd('fest');
}
/* 14.12. abends: facettierter Goldstern für das Gewinn-Fenster – jede Zacke hat eine helle und eine dunkle Seite (Licht von links oben),
   darunter eine dunkle Kante, oben ein Glanzpunkt. Wird nach dem Aufbau in die ★ gesetzt, damit die Texte (und Übersetzungen) gleich bleiben. */
var STERN_SVG = (function () {
  var p = [], i, a, r, cx = 50, cy = 53, s, q1, q2, mx, my, len, dot, f = function (n) { return n.toFixed(1); };
  for (i = 0; i < 10; i++) { a = -Math.PI / 2 + i * Math.PI / 5; r = i % 2 ? 21 : 47; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  var pts = p.map(function (q) { return f(q[0]) + ',' + f(q[1]); }).join(' ');
  s = '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="agSternV" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#fff3ad"/><stop offset=".42" stop-color="#ffcc2e"/><stop offset="1" stop-color="#f0890c"/></linearGradient></defs>' +
    '<polygon points="' + pts + '" fill="#9a5806" stroke="#9a5806" stroke-width="5" stroke-linejoin="round" transform="translate(0 4.5)"/>' +
    '<polygon points="' + pts + '" fill="url(#agSternV)"/>';
  for (i = 0; i < 10; i++) {
    q1 = p[i]; q2 = p[(i + 1) % 10]; mx = (q1[0] + q2[0]) / 2 - cx; my = (q1[1] + q2[1]) / 2 - cy; len = Math.hypot(mx, my) || 1;
    dot = (-0.55 * mx - 0.83 * my) / len + (i % 2 ? -0.35 : 0.35);
    s += '<polygon points="' + cx + ',' + cy + ' ' + f(q1[0]) + ',' + f(q1[1]) + ' ' + f(q2[0]) + ',' + f(q2[1]) + '" fill="' +
      (dot > 0 ? 'rgba(255,255,235,' + f(Math.min(0.55, dot * 0.38)) + ')' : 'rgba(150,62,0,' + f(Math.min(0.42, -dot * 0.3)) + ')') + '"/>';
  }
  return s + '<polygon points="' + pts + '" fill="none" stroke="#8a4c04" stroke-width="3.2" stroke-linejoin="round"/>' +
    '<ellipse cx="38" cy="32" rx="7" ry="4.5" fill="rgba(255,255,255,.75)" transform="rotate(-35 38 32)"/></svg>';
})();
function winSchmuck() {
  var b = ovEl.querySelectorAll('.ag-stars b'), i;
  for (i = 0; i < b.length; i++) b[i].innerHTML = STERN_SVG;
}
function showWin() {
  var pure = !S.jok;
  if (S.eigen) {   /* 09.12. 📷 Foto-Puzzle geschafft: der Level-Stand bleibt, wie er war */
    S.ov = 'win'; ovEl.className = 'ag-ov ag-ovwin';
    ovEl.innerHTML = '<div class="ag-card"><h2>¡Lo lograste! 🎉</h2><div class="ag-stars"><b>★</b><b>★</b><b>★</b></div>' +
      '<p>¡Tu foto “' + esc(S.eigen.name) + '” quedó sin una miga! 🐜</p>' + (pure ? '<div class="ag-medal">logrado sin comodines 🏅</div>' : '') +
      '<div class="ag-row"><button type="button" class="ag-btn ag-b2" data-a="again">↻ Otra vez</button><button type="button" class="ag-btn ag-b2" data-a="fotos">📷 Rompecabezas</button></div>' +
      '<button type="button" class="ag-btn ag-big ag-b1" data-a="next">Ir al nivel ' + store.level + ' ▶</button></div>';
    winSchmuck(); ovEl.hidden = false; snd('sterne'); return;
  }
  if (pure) store.pure[S.level] = 1;
  store.level = S.level + 1; if (store.level > store.max) store.max = store.level;
  save(); S.ov = 'win';
  ovEl.className = 'ag-ov ag-ovwin';   /* Nachtschicht 08.12.: Karte unten, oben kaum abgedunkelt – das fertige Bild bleibt zu sehen */
  /* 14.12. (sein Wunsch „edler“): das fertige Bild bekommt ein goldenes Namensschild wie im Museum */
  ovEl.innerHTML = '<div class="ag-card"><h2>¡Lo lograste! 🎉</h2><div class="ag-stars"><b>★</b><b>★</b><b>★</b></div>' +
    (S.motiv && S.motiv.name ? '<div class="ag-schild">' + '“' + String(S.motiv.name).replace(/[&<>"]/g, '') + '”<small>Nivel ' + S.level + '</small></div>' +
      '<p>' + '¡Las hormigas no dejaron ni una miga! 🐜' + '</p>' : '<p>' + 'Nivel ' + S.level + ': ¡devorado hasta la última miga! 🐜' + '</p>') +
    (pure ? '<div class="ag-medal">logrado sin comodines 🏅</div>' : '') +
    '<div class="ag-row"><button type="button" class="ag-btn ag-b2 ag-favb" data-a="fav">' + favTxt() + '</button><button type="button" class="ag-btn ag-b2" data-a="again">↻ Otra vez</button></div>' +
    '<button type="button" class="ag-btn ag-big ag-b1" data-a="next">Continuar ▶</button></div>';
  winSchmuck(); ovEl.hidden = false; snd('sterne');
}
function favTxt() { return store.fav[S.level] ? icoHerz(true) + ' Guardado' : icoHerz(false) + ' Guardar'; }
/* Nachtschicht 08.12.: in der Level-Auswahl steht, welches Bild kommt („Hirsch · 48 × 36 Klötzchen“) – hilft beim Wiederfinden
   gemerkter Lieblings-Level. motivFuer schaut bei kleinen Bildern auf GW, deshalb kurz die passende Größe setzen. */
function motivName(n, gw) {
  var alt = GW, m = null, nm;
  try { GW = gw; m = motivFuer(n); } catch (e) { m = null; } finally { GW = alt; }
  nm = m && m.name ? String(m.name) : '';
  if (!nm) return 'Imagen de ';
  return '“' + nm.replace(/[<>&"]/g, '') + '” · ';
}
/* Nachtschicht 08.12.: kleines Vorschaubild in der Level-Auswahl – man sieht beim Blättern sofort, welches Bild kommt.
   Rechnet das Bild genau wie buildGrid (gleicher Zufall, gleiche Farb-Zusammenfassung), aber in eigenen Variablen:
   das laufende Spiel wird nicht angefasst. Ohne Hindernisse (Fragezeichen, Zaun …) – nur das Bild. */
function vorschauMalen(cv, n) {
  var gw = gridSize(n, isHard(n)), gh = gw * 3 / 4, alt = GW, m = null, r = lrng(n * 7919 + 17), P, used = [], order = [], keep = [], map = [],
    i, j, k, K, minCnt, a, b, d, bd, best, x, y, z, ctx, col = [];
  try { GW = gw; m = motivFuer(n); } catch (e) { m = null; } finally { GW = alt; }
  if (!cv || !m || typeof m.mal !== 'function' || !window.AgBild) return false;
  try {
    r(); r(); if (n > TH.order.length) r();   /* derselbe Zufall wie in buildGrid */
    P = AgBild.makeP(gw, gh, KEYS, m.pal || TH.pal); P.bg('c'); m.mal(P, r);
  } catch (e) { return false; }
  var FP = m.pal || TH.pal;
  for (i = 0; i <= KEYS.length; i++) used[i] = 0;
  for (i = 0; i < P.grid.length; i++) used[P.grid[i]]++;
  for (i = 1; i <= KEYS.length; i++) if (used[i] > 0) order.push(i);
  if (order.length < 3) return false;
  order.sort(function (p, q) { return used[q] - used[p]; });
  K = clamp(8 + Math.floor((n - 1) / 6), 8, 12); minCnt = Math.max(3, Math.round(gw * gh * 0.004));
  var fw = farbWahl(order, used, FP, K, minCnt);   /* 14.12. abends: dieselbe Farbwahl wie im Spiel */
  for (i = 1; i <= KEYS.length; i++) if (fw.map[i]) col[i] = fw.hx[fw.map[i] - 1];
  z = Math.max(2, Math.round(104 * Math.min(3, window.devicePixelRatio || 1) / gw));   /* Bildpunkte je Klötzchen */
  cv.width = gw * z; cv.height = gh * z; ctx = cv.getContext('2d');
  for (y = 0; y < gh; y++) for (x = 0; x < gw; x++) { ctx.fillStyle = col[P.grid[y * gw + x]] || '#fff'; ctx.fillRect(x * z, y * z, z, z); }
  if (z >= 4) {   /* feine Fugen wie im Spiel */
    ctx.fillStyle = 'rgba(0,0,0,.09)';
    for (x = 1; x < gw; x++) ctx.fillRect(x * z, 0, 1, gh * z);
    for (y = 1; y < gh; y++) ctx.fillRect(0, y * z, gw * z, 1);
  }
  return true;
}
function showLevels(keep) {
  var i, n = S.pick || S.level, favs = [], k, q = [1, 50, 100, 500, 1000, 5000, 10000], hard = isHard(n), gw = gridSize(n, hard), mn = motivName(n, gw);
  S.pick = n; S.ov = 'menu';
  var h = '<div class="ag-card ag-lvmenu' + (keep ? ' ag-noanim' : '') + '"><h2>Nivel</h2>' +
    /* 14.12. (sein Wunsch „das Merken hinter einen Klick aufs Level“): Merken wohnt jetzt hier, ganz oben */
    (S.eigen ? '' : '<div class="ag-jetzt"><span>Estás jugando<br><b>Nivel ' + S.level + '</b></span>' +
      '<button type="button" class="ag-btn ag-b2 ag-favb' + (store.fav[S.level] ? ' ag-on' : '') + '" data-a="fav">' + favTxt() + '</button></div>') +
    '<div class="ag-step"><button type="button" class="ag-btn ag-b2" data-a="pl" data-d="-10">−10</button><button type="button" class="ag-btn ag-b2" data-a="pl" data-d="-1">−1</button>' +
    /* die Zahl kann man auch direkt eintippen (Level ohne Ende) */
    '<label class="ag-lvwahl"><input class="ag-lvin" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="6" value="' + n + '" style="font-size:' + [28, 28, 28, 28, 28, 23, 19][String(n).length] + 'px" aria-label="Escribe un número de nivel">' + (hard ? '<i>💪</i>' : '') + '</label>' +
    '<button type="button" class="ag-btn ag-b2" data-a="pl" data-d="1">+1</button><button type="button" class="ag-btn ag-b2" data-a="pl" data-d="10">+10</button></div>' +
    '<div class="ag-vorz"><canvas class="ag-vor" width="4" height="3"></canvas><p class="ag-leg">' + (mn === 'Imagen de ' ? mn : mn.replace(/ · $/, '') + '<br>') + gw + ' × ' + (gw * 3 / 4) + ' bloques' + (store.pure[n] ? '<br>🏅 logrado sin comodines' : '') + '</p></div><div class="ag-chips">';
  for (i = 0; i < q.length; i++) h += '<button type="button" class="ag-lv" data-a="jump" data-n="' + q[i] + '">' + q[i] + '</button>';
  h += '</div>';
  if (store.max > 1) h += '<p class="ag-leg">Hasta dónde llegaste:</p><div class="ag-chips"><button type="button" class="ag-lv ag-lvf" data-a="jump" data-n="' + store.max + '">⛳ Nivel ' + store.max + '</button></div>';
  for (k in store.fav) if (store.fav[k]) favs.push(+k);
  favs.sort(function (a, b) { return a - b; });
  if (favs.length) {
    h += '<p class="ag-leg">♥ Niveles guardados:</p><div class="ag-chips">';
    for (i = 0; i < favs.length && i < 10; i++) h += '<button type="button" class="ag-lv ag-lvf" data-a="jump" data-n="' + favs[i] + '">' + favs[i] + (store.pure[favs[i]] ? '<i class="ag-m3">🏅</i>' : '') + '</button>';
    h += '</div>';
  }
  /* Nachtschicht 08.12.: hier nur noch Level wählen – Ton, Vibration, Bild-Art und Neu starten wohnen jetzt hinter „Mehr“
     (vorher öffneten beide Knöpfe dasselbe volle Fenster; Grundregel „eine Sache pro Bildschirm“) */
  h += '<button type="button" class="ag-btn ag-big ag-b1" data-a="go">▶ Jugar el nivel ' + n + ' </button>' +
    '<div class="ag-row" style="margin:10px 0 0"><button type="button" class="ag-btn ag-b2" data-a="fotos">📷 Tu propia foto</button><button type="button" class="ag-btn ag-b2" data-a="close">✕ Cerrar</button></div></div>';
  ovEl.className = 'ag-ov'; ovEl.innerHTML = h; ovEl.hidden = false;
  var vc = ovEl.querySelector('.ag-vor'); if (vc && !vorschauMalen(vc, n)) vc.style.display = 'none';
}
/* „Mehr“: So geht's, Einstellungen, Level neu starten */
function showMehr(keep) {
  /* 14.12. (sein Wunsch „auch das Menü, die Knöpfe – alles edel“): vier Kacheln mit Juwel-Symbol, darunter die Bild-Art
     und die Zeile mit Neu starten / Schließen. Ton und Vibration zeigen ihr „an/aus“ als kleines Schildchen. */
  function kach(a, sym, txt, k, an) {
    return '<button type="button" class="ag-mk" data-a="' + a + '" style="--k1:' + k[0] + ';--k2:' + k[1] + ';--k3:' + k[2] + '"><span class="ag-mi">' + sym + '</span><span class="ag-mt">' + txt + '</span>' +
      (an === undefined ? '' : '<i class="ag-sch' + (an ? ' ag-an' : '') + '">' + (an ? 'sí' : 'no') + '</i>') + '</button>';
  }
  var h = '<div class="ag-card ag-mehr' + (keep ? ' ag-noanim' : '') + '"><h2>Más</h2><div class="ag-mgrid">' +
    kach('hilfe', '❓', 'Cómo se juega', ['#ffd0cc', '#ff6f66', '#c2332b']) +
    kach('fotos', '📷', 'Rompecabezas', ['#fff0b8', '#ffc53d', '#c98a00']) +
    kach('ton', S.ton ? '🔊' : '🔇', 'Sonido', ['#d6f5ff', '#5cc8f0', '#1f86b8'], S.ton) +
    kach('vib', S.vib ? '📳' : '📴', 'Vibración', ['#e8dcff', '#a184f0', '#6545c4'], S.vib) + '</div>' +
    '<button type="button" class="ag-mzeile" data-a="plast"><span class="ag-mi" style="--k1:#ddfff1;--k2:#4fd6a0;--k3:#169768">' + ({ d: '💎', v: '🧩', f: '🟦', p: '🧊' }[S.stil] || '💎') + '</span><span class="ag-mt">' +
      ({ d: 'Imagen: mosaico 3D', v: 'Imagen: unida', f: 'Imagen: plana', p: 'Imagen: en relieve' }[S.stil] || 'Imagen: mosaico 3D') +
      /* Nachtschicht 08.12.: in einfachen Worten dazu, wie es gerade aussieht */
      '<small>' + ({ d: 'piedras gruesas con borde', v: 'colores en zonas', f: 'bloques sueltos', p: 'cubitos' }[S.stil] || 'piedras gruesas con borde') + ' · tocar = cambiar</small></span><b class="ag-mpf">›</b></button>' +
    '<div class="ag-row" style="margin:10px 0 0"><button type="button" class="ag-btn ag-b2" data-a="again">↻ Reiniciar nivel</button><button type="button" class="ag-btn ag-b2" data-a="close">✕ Cerrar</button></div>' +
    (startDa() ? '<button type="button" class="ag-btn ag-big ag-b1" data-a="zumstart" style="margin-top:10px">🏠 Pantalla de inicio</button>' : '') + '</div>';
  S.ov = 'mehr'; ovEl.className = 'ag-ov'; ovEl.innerHTML = h; ovEl.hidden = false;
}
/* ===== 09.12.: 📷 Eigenes Foto als Puzzle (sein Wunsch „inkl. Fotos aus der eigenen Mediathek“) =====
   Ablauf: Foto auswählen → Ausschnitt mit dem Finger schieben/zoomen → Größe + Farben, Vorschau „So wird dein Puzzle“ → spielen.
   Das Foto verlässt nie das Gerät: es wird nur hier im Browser zu einem kleinen Klötzchen-Raster umgerechnet. Gespeichert wird
   nur dieses Raster (bis 20 Stück) im Spielstand. Welches Foto, entscheidet allein der Spieler: in der Spiele-Ecke über die
   normale Foto-Auswahl des Geräts, oder über opts.fotoWaehlen, wenn die einbettende App eine eigene Auswahl mitbringt
   (auch dort nur selbst angetippte Fotos, nie zufällige). */
var FOTO_GR = [{ w: 40, n: 'Pequeño' }, { w: 60, n: 'Mediano' }, { w: 80, n: 'Grande' }, { w: 100, n: 'Gigante' }], FOTO_MAX = 20;
var FZ = null, fotoIn = null, fotoWegL = null;
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function fotoName(n) {
  n = String(n || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_]+/g, ' ').replace(/[<>&"]/g, '').trim();
  /* Kamera-Namen wie „IMG_20261209_1432“ oder „PXL_…“ sagen nichts – dann „Mein Foto 3“ */
  if (!/[a-zäöüß]{3}/i.test(n.replace(/^(img|dsc|dscn|pxl|mvimg|vid|wp|photo|screenshot|bildschirmfoto)\b/i, ''))) n = '';
  if (n.length > 28) n = n.slice(0, 26) + '…';
  return n || 'Mi foto ' + (store.fotos.length + 1);
}
function fotoEncode(g) { var a = [], i; for (i = 0; i < g.length; i++) a.push(String.fromCharCode(96 + g[i])); return a.join(''); }
function fotoAuspacken(f) {
  var g = new Uint8Array(f.g.length), i;
  for (i = 0; i < g.length; i++) g[i] = clamp(f.g.charCodeAt(i) - 96, 1, f.pal.length);
  return { name: f.name, w: f.w, pal: f.pal.slice(), g: g };
}
/* Klötzchen-Raster als kleines Bild (Vorschau und Liste) */
function malRaster(cv, w, g, ph, z) {
  var h = w * 3 / 4, x, y, ctx;
  if (!cv) return;
  cv.width = w * z; cv.height = h * z; ctx = cv.getContext('2d');
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) { ctx.fillStyle = ph[g[y * w + x] - 1] || '#fff'; ctx.fillRect(x * z, y * z, z, z); }
  if (z >= 4) { ctx.fillStyle = 'rgba(0,0,0,.12)'; for (x = 1; x < w; x++) ctx.fillRect(x * z, 0, 1, h * z); for (y = 1; y < h; y++) ctx.fillRect(0, y * z, w * z, 1); }
}
function showFotos(keep) {
  var i, f, h = '<div class="ag-card ag-fz' + (keep ? ' ag-noanim' : '') + '"><h2>📷 Rompecabezas con foto</h2>' +
    '<p class="ag-leg">Convierte una foto tuya en un rompecabezas. ' + (typeof opts.fotoWaehlen === 'function' ? 'Tú eliges la foto entre tus imágenes.' : 'La foto se queda en tu dispositivo: no se sube a ningún sitio.') + '</p>' +
    '<button type="button" class="ag-btn ag-big ag-b1" data-a="fwahl">🖼️ Elegir foto</button>';
  if (fotoWegL) h += '<div class="ag-fhol">🗑️ “' + esc(fotoWegL.f.name) + '” borrado <button type="button" class="ag-btn ag-b2" data-a="fholen">↶ Recuperar</button></div>';
  if (store.fotos.length) {
    h += '<p class="ag-leg" style="margin:12px 0 6px">Tus rompecabezas de fotos: toca uno para jugar:</p><div class="ag-flist">';
    for (i = 0; i < store.fotos.length; i++) {
      f = store.fotos[i];
      h += '<div class="ag-fit"><button type="button" class="ag-fbtn" data-a="fspiel" data-i="' + i + '"><canvas class="ag-fmini" data-i="' + i + '" width="4" height="3"></canvas>' +
        '<span>' + esc(f.name) + '<small>' + f.w + ' × ' + (f.w * 3 / 4) + '</small></span></button>' +
        '<button type="button" class="ag-fdel" data-a="fweg" data-i="' + i + '" title="Borrar este rompecabezas (tu foto se queda)" aria-label="Borrar">🗑️</button></div>';
    }
    h += '</div>';
  }
  h += '<div class="ag-row" style="margin:12px 0 0"><button type="button" class="ag-btn ag-b2" data-a="close">✕ Cerrar</button></div></div>';
  S.ov = 'fotos'; ovEl.className = 'ag-ov'; ovEl.innerHTML = h; ovEl.hidden = false;
  [].forEach.call(ovEl.querySelectorAll('.ag-fmini'), function (cv) {
    var f2 = store.fotos[+cv.getAttribute('data-i')], e2;
    if (f2) { e2 = fotoAuspacken(f2); malRaster(cv, e2.w, e2.g, e2.pal, Math.max(1, Math.round(200 / e2.w))); }
  });
}
function fotoWeg(i) {   /* Löschen ohne Angst-Frage – dafür gibt es „↶ Zurückholen“ */
  var f = store.fotos[i]; if (!f) return;
  store.fotos.splice(i, 1); save(); fotoWegL = { f: f, i: i };
  showFotos(true); toast('Borrado. Tu foto sigue ahí, claro.', 2200);
}
function fotoHolen() {
  if (!fotoWegL) return;
  store.fotos.splice(Math.min(fotoWegL.i, store.fotos.length), 0, fotoWegL.f); fotoWegL = null; save();
  showFotos(true); toast('¡De vuelta! 👍', 1500);
}
function fotoWaehlen() {
  if (typeof opts.fotoWaehlen === 'function') {   /* Auswahl der einbettenden App – der Spieler tippt selbst ein Foto an */
    try { opts.fotoWaehlen(function (src, name) { if (!dead && src) fotoLaden(src, name); }); }
    catch (e) { toast('Las imágenes no se abren ahora mismo. Inténtalo de nuevo en un momento.', 3000); }
    return;
  }
  if (!fotoIn) {
    fotoIn = el('input'); fotoIn.type = 'file'; fotoIn.accept = 'image/*'; fotoIn.className = 'ag-fin';
    fotoIn.setAttribute('aria-hidden', 'true'); fotoIn.tabIndex = -1;
    fotoIn.addEventListener('change', function () { var f = fotoIn.files && fotoIn.files[0]; if (f) fotoLaden(f, f.name); });
    root.appendChild(fotoIn);
  }
  fotoIn.value = ''; fotoIn.click();
}
/* Foto öffnen und gleich verkleinert abmalen (höchstens 1600 Punkte) – das schont alte Tablets; das Original wird nicht verändert */
function fotoLaden(src, name) {
  var img = new Image(), url = typeof src === 'string' ? src : null, own = false;
  if (!url) { try { url = URL.createObjectURL(src); own = true; } catch (e) { toast('Lo siento, no puedo abrir esta foto.', 3000); return; } }
  toast('📷 Abriendo la foto …', 1400);
  function fertig() { if (own) { try { URL.revokeObjectURL(url); } catch (e) {} } }
  img.onload = function () {
    var iw = img.naturalWidth, ih = img.naturalHeight, f, c;
    if (dead) { fertig(); return; }
    if (!iw || !ih) { fertig(); toast('Lo siento, no puedo abrir esta foto. Prueba con otra.', 3000); return; }
    f = Math.min(1, 1600 / Math.max(iw, ih)); c = mkCanvas(Math.round(iw * f), Math.round(ih * f));
    try { var cx = c.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(img, 0, 0, c.width, c.height); cx.getImageData(0, 0, 1, 1); }
    catch (e) { fertig(); toast('Lo siento, no puedo abrir esta foto. Prueba con otra.', 3000); return; }
    fertig();
    FZ = { src: c, name: fotoName(name), w: [40, 60, 80, 100].indexOf(store.fotoW) >= 0 ? store.fotoW : 60, k: [6, 8, 10].indexOf(store.fotoK) >= 0 ? store.fotoK : 8 };
    showZuschnitt();
  };
  img.onerror = function () { fertig(); if (!dead) toast('Lo siento, no puedo abrir esta foto. Prueba con otra.', 3000); };
  img.src = url;
}
function fotoZu() { FZ = null; }
/* ---- Schritt 1: Ausschnitt (4 : 3) mit dem Finger schieben, mit zwei Fingern / ➖ ➕ / Mausrad zoomen ---- */
function showZuschnitt() {
  var h = '<div class="ag-card ag-fz"><h2>✂️ Elige el encuadre</h2>' +
    '<p class="ag-leg">Desliza la foto con el dedo hasta que lo importante quede dentro del marco. Con dos dedos (o con ➖ ➕) te alejas o te acercas.</p>' +
    '<div class="ag-fzbox"><canvas class="ag-fzc" width="4" height="3"></canvas></div>' +
    '<div class="ag-row" style="margin:8px 0 2px"><button type="button" class="ag-btn ag-b2" data-a="fzoom" data-d="-1">➖ Alejar</button><button type="button" class="ag-btn ag-b2" data-a="fzoom" data-d="1">➕ Acercar</button></div>' +
    '<button type="button" class="ag-btn ag-big ag-b1" data-a="fweiter">Continuar ›</button>' +
    '<div class="ag-row" style="margin:10px 0 0"><button type="button" class="ag-btn ag-b2" data-a="fwahl">🖼️ Otra foto</button><button type="button" class="ag-btn ag-b2" data-a="fotos">✕ Cancelar</button></div></div>';
  S.ov = 'foto1'; ovEl.className = 'ag-ov'; ovEl.innerHTML = h; ovEl.hidden = false;
  /* offsetWidth statt getBoundingClientRect: die Karte schwebt gerade herein (kleiner skaliert) – gemessen wird die echte Breite */
  var cv = ovEl.querySelector('.ag-fzc'), d = Math.min(2, window.devicePixelRatio || 1), iw = FZ.src.width, ih = FZ.src.height;
  FZ.cv = cv; FZ.cw = Math.max(240, Math.round((cv.offsetWidth || 320) * d)); FZ.ch = Math.round(FZ.cw * 3 / 4);
  cv.width = FZ.cw; cv.height = FZ.ch;
  FZ.zmin = Math.max(FZ.cw / iw, FZ.ch / ih); FZ.pt = {};
  if (FZ.crop) { FZ.z = FZ.cw / FZ.crop.sw; FZ.x = -FZ.crop.sx * FZ.z; FZ.y = -FZ.crop.sy * FZ.z; }   /* zurück aus Schritt 2: gleicher Ausschnitt */
  else { FZ.z = FZ.zmin; FZ.x = (FZ.cw - iw * FZ.z) / 2; FZ.y = (FZ.ch - ih * FZ.z) / 2; }
  cv.addEventListener('pointerdown', fzDown); cv.addEventListener('pointermove', fzMove);
  cv.addEventListener('pointerup', fzUp); cv.addEventListener('pointercancel', fzUp); cv.addEventListener('wheel', fzWheel, { passive: false });
  fzMal();
}
function fzMal() {
  if (!FZ || !FZ.cv) return;
  var c = FZ.cv.getContext('2d'), iw, ih, x, y, n;
  FZ.z = clamp(FZ.z, FZ.zmin, FZ.zmin * 8); iw = FZ.src.width * FZ.z; ih = FZ.src.height * FZ.z;
  FZ.x = clamp(FZ.x, FZ.cw - iw, 0); FZ.y = clamp(FZ.y, FZ.ch - ih, 0);
  c.fillStyle = '#2b1d12'; c.fillRect(0, 0, FZ.cw, FZ.ch);
  c.imageSmoothingQuality = 'high'; c.drawImage(FZ.src, FZ.x, FZ.y, iw, ih);
  /* zarte Drittel-Linien helfen beim Ausrichten */
  c.fillStyle = 'rgba(255,255,255,.35)';
  for (n = 1; n < 3; n++) { x = Math.round(FZ.cw * n / 3); y = Math.round(FZ.ch * n / 3); c.fillRect(x, 0, 1, FZ.ch); c.fillRect(0, y, FZ.cw, 1); }
}
function fzZoom(f, px, py) {
  if (!FZ || !FZ.cv) return;
  var nz = clamp(FZ.z * f, FZ.zmin, FZ.zmin * 8);
  FZ.x = px - (px - FZ.x) * nz / FZ.z; FZ.y = py - (py - FZ.y) * nz / FZ.z; FZ.z = nz; fzMal();
}
function fzPos(e) { var r = FZ.cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * FZ.cw / (r.width || 1), y: (e.clientY - r.top) * FZ.ch / (r.height || 1) }; }
function fzDown(e) { if (!FZ || !FZ.cv) return; FZ.pt[e.pointerId] = fzPos(e); try { FZ.cv.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); }
function fzMove(e) {
  if (!FZ || !FZ.pt || !FZ.pt[e.pointerId]) return;
  var p = FZ.pt[e.pointerId], q = fzPos(e), ids = Object.keys(FZ.pt), A, B, a0, b0, a1, b1, d0, d1;
  e.preventDefault();
  if (ids.length >= 2) {   /* zwei Finger: schieben und zoomen zugleich */
    A = ids[0]; B = ids[1]; a0 = FZ.pt[A]; b0 = FZ.pt[B];
    FZ.pt[e.pointerId] = q; a1 = FZ.pt[A]; b1 = FZ.pt[B];
    d0 = Math.sqrt((a0.x - b0.x) * (a0.x - b0.x) + (a0.y - b0.y) * (a0.y - b0.y)) || 1;
    d1 = Math.sqrt((a1.x - b1.x) * (a1.x - b1.x) + (a1.y - b1.y) * (a1.y - b1.y)) || 1;
    FZ.x += (a1.x + b1.x - a0.x - b0.x) / 2; FZ.y += (a1.y + b1.y - a0.y - b0.y) / 2;
    fzZoom(d1 / d0, (a1.x + b1.x) / 2, (a1.y + b1.y) / 2);
  } else { FZ.x += q.x - p.x; FZ.y += q.y - p.y; FZ.pt[e.pointerId] = q; fzMal(); }
}
function fzUp(e) { if (FZ && FZ.pt) delete FZ.pt[e.pointerId]; }
function fzWheel(e) { if (!FZ || !FZ.cv) return; e.preventDefault(); var p = fzPos(e); fzZoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, p.x, p.y); }
/* ---- Schritt 2: Größe und Farben, Vorschau „So wird dein Puzzle“ ---- */
function showFotoGroesse(keep) {
  var i, k, h = '<div class="ag-card ag-fz' + (keep ? ' ag-noanim' : '') + '"><h2>🧩 Así quedará tu rompecabezas</h2>' +
    '<div class="ag-fzbox"><canvas class="ag-fvor" width="4" height="3"></canvas></div>' +
    '<p class="ag-leg" style="margin:10px 0 4px"><b>¿Qué tamaño?</b></p><div class="ag-chips ag-fchips">';
  for (i = 0; i < FOTO_GR.length; i++) h += '<button type="button" class="ag-lv' + (FZ.w === FOTO_GR[i].w ? ' ag-cur' : '') + '" data-a="fgr" data-w="' + FOTO_GR[i].w + '">' + FOTO_GR[i].n + '<small>' + FOTO_GR[i].w + ' × ' + (FOTO_GR[i].w * 3 / 4) + '</small></button>';
  h += '</div><p class="ag-leg" style="margin:4px 0 4px"><b>¿Cuántos colores?</b></p><div class="ag-chips ag-fchips">';
  for (k = 6; k <= 10; k += 2) h += '<button type="button" class="ag-lv' + (FZ.k === k ? ' ag-cur' : '') + '" data-a="ffarb" data-k="' + k + '">' + k + '<small>' + (k === 6 ? 'sencillo' : (k === 8 ? 'bueno' : 'detallado')) + '</small></button>';
  h += '</div><p class="ag-leg">Más grande = más bloques y el rompecabezas lleva más tiempo. Más colores = más detalle.</p>' +
    '<button type="button" class="ag-btn ag-big ag-b1" data-a="fstart">▶ Empezar</button>' +
    '<div class="ag-row" style="margin:10px 0 0"><button type="button" class="ag-btn ag-b2" data-a="fzurueck">‹ Cambiar encuadre</button><button type="button" class="ag-btn ag-b2" data-a="fotos">✕ Cancelar</button></div></div>';
  S.ov = 'foto2'; ovEl.className = 'ag-ov'; ovEl.innerHTML = h; ovEl.hidden = false;
  fotoRechnen();
  malRaster(ovEl.querySelector('.ag-fvor'), FZ.w, FZ.g, FZ.pal, Math.max(3, Math.round(600 / FZ.w)));
}
/* Farbraum Lab: dort entspricht der Abstand zweier Farben ungefähr dem, was das Auge als „verschieden“ sieht */
function zuLab(r, g, b) {
  function li(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function f(t) { return t > 0.008856 ? Math.pow(t, 1 / 3) : 7.787 * t + 16 / 116; }
  var R = li(r), G = li(g), B = li(b),
    X = f((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047), Y = f(R * 0.2126 + G * 0.7152 + B * 0.0722), Z = f((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
}
function ausLab(L, A, Bb) {
  var fy = (L + 16) / 116, fx = fy + A / 500, fz = fy - Bb / 200;
  function fi(t) { var t3 = t * t * t; return t3 > 0.008856 ? t3 : (t - 16 / 116) / 7.787; }
  function ga(v) { v = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(Math.max(0, v), 1 / 2.4) - 0.055; return clamp(Math.round(v * 255), 0, 255); }
  var X = fi(fx) * 0.95047, Y = fi(fy), Z = fi(fz) * 1.08883;
  return '#' + ((1 << 24) | (ga(X * 3.2406 - Y * 1.5372 - Z * 0.4986) << 16) | (ga(-X * 0.9689 + Y * 1.8758 + Z * 0.0415) << 8) | ga(X * 0.0557 - Y * 0.2040 + Z * 1.0570)).toString(16).slice(1);
}
/* Foto → Klötzchen: je Klötzchen den Mittelwert der Fotopunkte, dann die K wichtigsten Farben suchen (k-Means in Lab),
   fast gleiche Farben zusammenlegen (sonst sähen zwei Würfel gleich aus), Farben etwas kräftiger („klare Farben“),
   einzelne Ausreißer-Klötzchen glätten und ganz seltene Farben in die nächste ähnliche geben. */
function fotoRechnen() {
  var w = FZ.w, h = w * 3 / 4, n = w * h, K = FZ.k, key = w + '|' + K + '|' + Math.round(FZ.crop.sx) + '|' + Math.round(FZ.crop.sy) + '|' + Math.round(FZ.crop.sw);
  if (FZ.key === key && FZ.g) return;
  var U = 4, c = mkCanvas(w * U, h * U), x = c.getContext('2d'), d, P = new Float32Array(n * 3), i, j, q, o, r, g, b, px, py, lab, rng = lrng(20261209);
  x.imageSmoothingQuality = 'high';
  x.drawImage(FZ.src, FZ.crop.sx, FZ.crop.sy, FZ.crop.sw, FZ.crop.sh, 0, 0, w * U, h * U);
  d = x.getImageData(0, 0, w * U, h * U).data;
  for (py = 0; py < h; py++) for (px = 0; px < w; px++) {
    r = 0; g = 0; b = 0;
    for (j = 0; j < U; j++) for (q = 0; q < U; q++) { o = ((py * U + j) * w * U + px * U + q) * 4; r += d[o]; g += d[o + 1]; b += d[o + 2]; }
    lab = zuLab(r / (U * U), g / (U * U), b / (U * U)); i = (py * w + px) * 3; P[i] = lab[0]; P[i + 1] = lab[1]; P[i + 2] = lab[2];
  }
  /* k-Means++: Startfarben weit auseinander, dann 14 Runden verfeinern */
  var C = [], D = new Float32Array(n), A = new Uint8Array(n), sum, t, best, bd, dd, it, cs, cn;
  function ab(p, cc) { var e0 = P[p * 3] - cc[0], e1 = P[p * 3 + 1] - cc[1], e2 = P[p * 3 + 2] - cc[2]; return e0 * e0 + e1 * e1 + e2 * e2; }
  q = Math.floor(rng() * n); C.push([P[q * 3], P[q * 3 + 1], P[q * 3 + 2]]);
  for (i = 0; i < n; i++) D[i] = ab(i, C[0]);
  while (C.length < K) {
    sum = 0; for (i = 0; i < n; i++) sum += D[i];
    if (sum <= 0) break;
    t = rng() * sum; for (i = 0; i < n - 1; i++) { t -= D[i]; if (t <= 0) break; }
    C.push([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]);
    for (j = 0; j < n; j++) { dd = ab(j, C[C.length - 1]); if (dd < D[j]) D[j] = dd; }
  }
  for (it = 0; it < 14; it++) {
    cs = []; cn = [];
    for (j = 0; j < C.length; j++) { cs.push([0, 0, 0]); cn.push(0); }
    for (i = 0; i < n; i++) {
      best = 0; bd = 1e12; for (j = 0; j < C.length; j++) { dd = ab(i, C[j]); if (dd < bd) { bd = dd; best = j; } }
      A[i] = best; cs[best][0] += P[i * 3]; cs[best][1] += P[i * 3 + 1]; cs[best][2] += P[i * 3 + 2]; cn[best]++;
    }
    for (j = 0; j < C.length; j++) if (cn[j]) C[j] = [cs[j][0] / cn[j], cs[j][1] / cn[j], cs[j][2] / cn[j]];
  }
  /* fast gleiche Farben zusammenlegen (Abstand unter 13) */
  var alias = [], m1, m2, gw2;
  for (j = 0; j < C.length; j++) alias.push(j);
  function wurzel(j2) { while (alias[j2] !== j2) j2 = alias[j2]; return j2; }
  for (m1 = 0; m1 < C.length; m1++) for (m2 = m1 + 1; m2 < C.length; m2++) {
    if (!cn[m1] || !cn[m2] || wurzel(m1) === wurzel(m2)) continue;
    dd = Math.sqrt(ab2(C[m1], C[m2]));
    if (dd < 13) { gw2 = wurzel(m2); alias[gw2] = wurzel(m1); }
  }
  function ab2(a2, b2) { var e0 = a2[0] - b2[0], e1 = a2[1] - b2[1], e2 = a2[2] - b2[2]; return e0 * e0 + e1 * e1 + e2 * e2; }
  for (i = 0; i < n; i++) A[i] = wurzel(A[i]);
  /* einzelne Ausreißer glätten: liegt ein Klötzchen ganz allein und haben 5 seiner 8 Nachbarn dieselbe Farbe, bekommt es die */
  var A2 = new Uint8Array(A), z = [], zx, zy, nb, mx, mc, allein;
  for (py = 0; py < h; py++) for (px = 0; px < w; px++) {
    i = py * w + px; allein = true; z.length = 0;
    for (zy = -1; zy <= 1; zy++) for (zx = -1; zx <= 1; zx++) {
      if ((!zx && !zy) || px + zx < 0 || py + zy < 0 || px + zx >= w || py + zy >= h) continue;
      nb = A[(py + zy) * w + px + zx]; z[nb] = (z[nb] || 0) + 1;
      if (nb === A[i] && (!zx || !zy)) allein = false;
    }
    if (!allein) continue;
    mx = 0; mc = -1; for (j = 0; j < z.length; j++) if ((z[j] || 0) > mx) { mx = z[j]; mc = j; }
    if (mx >= 5) A2[i] = mc;
  }
  A = A2;
  /* seltene Farben (unter 0,4 % der Klötzchen) in die ähnlichste andere geben */
  var zahl = [], minC = Math.max(4, Math.round(n * 0.004)), ok2;
  for (j = 0; j < C.length; j++) zahl[j] = 0;
  for (i = 0; i < n; i++) zahl[A[i]]++;
  for (j = 0; j < C.length; j++) {
    if (!zahl[j] || zahl[j] >= minC) continue;
    best = -1; bd = 1e12;
    for (m2 = 0; m2 < C.length; m2++) if (m2 !== j && zahl[m2] >= minC) { dd = ab2(C[j], C[m2]); if (dd < bd) { bd = dd; best = m2; } }
    if (best < 0) continue;
    for (i = 0; i < n; i++) if (A[i] === j) A[i] = best;
    zahl[best] += zahl[j]; zahl[j] = 0;
  }
  /* Reihenfolge: häufigste Farbe zuerst; Farben etwas kräftiger (Buntheit × 1,2) */
  var ord = [], neu = [], ph = [], G = new Uint8Array(n), L0, a0, b0;
  for (j = 0; j < C.length; j++) if (zahl[j]) ord.push(j);
  ord.sort(function (p1, p2) { return zahl[p2] - zahl[p1]; });
  for (j = 0; j < ord.length; j++) {
    neu[ord[j]] = j + 1; L0 = C[ord[j]][0]; a0 = C[ord[j]][1] * 1.2; b0 = C[ord[j]][2] * 1.2;
    ph.push(ausLab(clamp(L0, 0, 100), a0, b0));
  }
  for (i = 0; i < n; i++) G[i] = neu[A[i]];
  FZ.g = G; FZ.pal = ph; FZ.key = key;
}
function fotoStart() {
  if (!FZ || !FZ.g) return;
  if (FZ.pal.length < 2) { toast('Esta foto es casi de un solo color: mejor elige una más colorida.', 3200); return; }
  var e = { id: Date.now(), name: FZ.name, w: FZ.w, pal: FZ.pal.slice(), g: fotoEncode(FZ.g) }, i;
  for (i = store.fotos.length - 1; i >= 0; i--) if (store.fotos[i].g === e.g && store.fotos[i].w === e.w) store.fotos.splice(i, 1);   /* dasselbe nicht doppelt */
  store.fotos.unshift(e);
  if (store.fotos.length > FOTO_MAX) store.fotos.length = FOTO_MAX;
  fotoWegL = null; save();
  var sp = fotoAuspacken(e); fotoZu();
  startLevel(S.level, sp);
}
/* „So geht's“: die Regeln in Alltagssprache, die Joker und alle besonderen Würfel – zum Nachlesen, wann immer man will */
var HILFE = [
  ['👆', 'Toca abajo un <b>cubo de delante</b>. Sube a un lugar libre.'],
  ['🐜', 'Las hormigas se llevan los bloques de su color: siempre los que alcanzan <b>desde fuera</b>.'],
  ['🔢', 'El número indica cuántos faltan. Al llegar a 0, el lugar queda libre.'],
  ['🏁', 'Cuando se comen toda la imagen, ¡superaste el nivel!'],
  ['💡', 'Consejo: elige colores que estén por fuera y las hormigas empiezan enseguida. Si todos los lugares están llenos, te ayudan los comodines.']
];
var HILFE_J = [
  ['↶ Deshacer', 'Deshace tu última jugada.'],
  ['⊕ Lugar +1', 'Un lugar más (hasta 7).'],
  ['🔀 Mezclar', 'Los cubos de abajo se reparten de nuevo.'],
  ['💣 Bomba', 'Toca la imagen: ahí sale volando un trozo.'],
  ['🛸 OVNI', 'Se lleva un color entero de una vez.']
];
function showHilfe() {
  var h = '<div class="ag-card ag-hilfe"><h2>Cómo se juega</h2>', i, order = TIP_ORDER;
  for (i = 0; i < HILFE.length; i++) h += '<p class="ag-hz"><span>' + HILFE[i][0] + '</span><span>' + HILFE[i][1] + '</span></p>';
  h += '<h3>Los comodines de abajo</h3>';
  for (i = 0; i < HILFE_J.length; i++) h += '<p class="ag-hz ag-hj"><b>' + HILFE_J[i][0] + '</b><span>' + HILFE_J[i][1] + '</span></p>';
  h += '<p class="ag-leg">Los comodines son ilimitados. Si superas un nivel sin usar ninguno, ganas la 🏅 medalla.</p>';
  h += '<h3>Cubos y bloques especiales</h3>';
  for (i = 0; i < order.length; i++) h += '<div class="ag-tip"><b>' + TIPS[order[i]][0] + '</b><br>' + TIPS[order[i]][1] + tipBsp(order[i]) + '</div>';
  h += '<div class="ag-hfuss"><button type="button" class="ag-btn ag-big ag-b1" data-a="close">👍 Entendido</button></div></div>';
  S.ov = 'hilfe'; ovEl.className = 'ag-ov'; ovEl.innerHTML = h; ovEl.hidden = false;
  var c = ovEl.firstChild; if (c) c.scrollTop = 0;
}
function win() {
  var i, tok = S.tok;
  S.won = true; setMode(null); S.queues = [[], [], [], []]; S.draht = false;
  for (i = 0; i < S.slots.length; i++) S.slots[i] = null;
  renderSlots(); renderQueues(0); snd('win'); vib([60, 40, 60, 40, 60, 40, 200]);
  crates = []; spiders = []; rebuildLocks();
  tunnels = []; honigL = []; keys = []; S.draht = false;   /* 09.12.: Löcher, Honig, Schlüssel weg – das fertige Bild soll frei sein */
  if (fence && fenceSegs.length) { var fg = []; S.fenceToast = true; fenceFree(new Uint8Array(grid.length), fence, fg); if (fg.length) fenceFall(fg); }   /* zum Feiern fällt der Rest vom Zaun */
  confetti(110);
  if (posDirty) measure();
  if (istNah() || gest) camFit();   /* 09.12.: zum Feiern das ganze Bild zeigen */
  /* Nachtschicht 08.12.: zur Belohnung taucht das fertige Bild noch einmal auf, ein Glanz-Streifen läuft darüber –
     erst danach kommt das Gewinn-Fenster (etwas später als vorher, damit man das Bild sieht) */
  var bc = bildFertig(); if (bc) parts.unshift({ k: 'bild', x: 0, y: 0, t: 0, life: 600, cv: bc });
  sparkle(bx + RW * cell / 2, by + RH * cell / 2, 28, RW * cell * 0.5);
  later(function () { if (tok === S.tok) { showWin(); confetti(60); } }, bc ? 1500 : 700);
}
function bildFertig() {
  var cv, old = bctx, og, om, of = fence, op = pfeil;
  if (!S.bildGrid || S.bildGrid.length !== grid.length || !boardC.width) return null;
  cv = mkCanvas(boardC.width, boardC.height); og = new grid.constructor(grid); om = new mask.constructor(mask);
  bctx = cv.getContext('2d'); grid.set(S.bildGrid); mask.fill(0); fence = null; pfeil = null;
  try { drawBoard(); } catch (e) { cv = null; } finally { bctx = old; grid.set(og); mask.set(om); fence = of; pfeil = op; }
  return cv;
}
function confetti(n) {
  for (var i = 0; i < n; i++) parts.push({ k: 'conf', x: rnd() * Wc, y: -20 - rnd() * 160, vx: (rnd() - 0.5) * 90, vy: 150 + rnd() * 220, t: 0, life: 3.4, s: 5 + rnd() * 6, r: rnd() * 6, vr: (rnd() - 0.5) * 14, col: TH.confetti[i % TH.confetti.length] });
}
function checkStuck() {
  if (S.won || S.busy || S.mode || S.stuckShown || !ovEl.hidden) return;
  var i, s, can = false, any = false;
  for (i = 0; i < ants.length; i++) if (ants[i].ph === 0) return;
  for (i = 0; i < S.slots.length; i++) {
    s = S.slots[i];
    if (!s) continue;
    if (s.wait > 0) return;
    if (cnt[s.c] <= 0 && s.pend <= 0) { freeSlot(i, true); continue; }
    if (s.n - s.pend > 0 && canEat(s.c)) can = true;
  }
  for (i = 0; i < 4; i++) if (playable(i, true)) any = true;
  if (!can && !any && S.left > 0) {
    /* erst helfen die Ameisen selbst: Kiste knacken oder Spinne verjagen */
    if (crates.length) { crates[0].kill = true; sweep(); toast('¡Las hormigas abrieron la caja! A seguir.', 2200); return; }
    if (spiders.length) { spiders[0].kill = true; sweep(); toast('¡La araña se fue! A seguir.', 2200); return; }
    showStuck();
  }
}
/* ---- Hintergrund passend zum Bild (08.12. abends, sein Wunsch) ----
   Jedes Bildmotiv bekommt seinen eigenen Hintergrund: ein Farbverlauf plus ein gemaltes Muster-Kästchen,
   das sich nahtlos wiederholt (einmal je Motiv gemalt, dann gemerkt). Hell und ruhig, damit Ameisen, Loch
   und Kacheln gut zu sehen bleiben. Ohne passendes Motiv bleibt die Picknickdecke. */
var bgCache = {}, bgNow = -1;
var BGM = {
  dot: function (c, rd, col) { c.fillStyle = col; c.beginPath(); c.arc(0, 0, rd, 0, 6.2832); c.fill(); },
  circ: function (c, x, y, rd) { c.moveTo(x + rd, y); c.arc(x, y, rd, 0, 6.2832); },
  tuft: function (c, s, col) {
    c.strokeStyle = col; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath();
    c.moveTo(-s * 0.55, -s * 0.9); c.quadraticCurveTo(-s * 0.2, -s * 0.3, 0, 0);
    c.moveTo(0, -s * 1.2); c.lineTo(0, 0);
    c.moveTo(s * 0.55, -s * 0.9); c.quadraticCurveTo(s * 0.2, -s * 0.3, 0, 0); c.stroke();
  },
  flower: function (c, s, col, mid) {
    var k; c.fillStyle = col; c.beginPath();
    for (k = 0; k < 5; k++) BGM.circ(c, Math.cos(k * 1.2566) * s * 0.62, Math.sin(k * 1.2566) * s * 0.62, s * 0.46);
    c.fill(); BGM.dot(c, s * 0.38, mid || '#f2b632');
  },
  daisy: function (c, s) {
    var k, a;
    for (k = 0; k < 2; k++) {
      c.fillStyle = k ? '#ffffff' : 'rgba(70,110,40,.25)'; c.beginPath();
      for (a = 0; a < 8; a++) { c.moveTo(0, k ? 0 : 1); c.ellipse(Math.cos(a * 0.7854) * s * 0.55, Math.sin(a * 0.7854) * s * 0.55 + (k ? 0 : 1), s * 0.42, s * 0.18, a * 0.7854, 0, 6.2832); }
      c.fill();
    }
    BGM.dot(c, s * 0.3, '#ffcf3a');
  },
  bone: function (c, s, a, col, sh) {
    var k, oy; c.rotate(a);
    for (k = 0; k < 2; k++) {
      oy = k ? 0 : 1.8; c.fillStyle = k ? col : sh; c.beginPath();
      c.rect(-s, -s * 0.2 + oy, 2 * s, s * 0.4);
      BGM.circ(c, -s, -s * 0.24 + oy, s * 0.28); BGM.circ(c, -s, s * 0.24 + oy, s * 0.28);
      BGM.circ(c, s, -s * 0.24 + oy, s * 0.28); BGM.circ(c, s, s * 0.24 + oy, s * 0.28);
      c.fill();
    }
  },
  paw: function (c, s, a, col) {
    c.rotate(a); c.fillStyle = col; c.beginPath();
    c.moveTo(s * 0.5, s * 0.3); c.ellipse(0, s * 0.3, s * 0.5, s * 0.4, 0, 0, 6.2832);
    BGM.circ(c, -s * 0.55, -s * 0.22, s * 0.19); BGM.circ(c, -s * 0.2, -s * 0.56, s * 0.2);
    BGM.circ(c, s * 0.2, -s * 0.56, s * 0.2); BGM.circ(c, s * 0.55, -s * 0.22, s * 0.19);
    c.fill();
  },
  cloud: function (c, s, col, sh) {
    var k, oy;
    for (k = 0; k < 2; k++) {
      oy = k ? 0 : 2.5; c.fillStyle = k ? col : sh; c.beginPath();
      BGM.circ(c, -s * 0.55, s * 0.1 + oy, s * 0.36); BGM.circ(c, -s * 0.15, -s * 0.16 + oy, s * 0.46);
      BGM.circ(c, s * 0.35, -s * 0.06 + oy, s * 0.4); BGM.circ(c, s * 0.72, s * 0.16 + oy, s * 0.28);
      c.moveTo(-s * 0.6, oy); c.rect(-s * 0.6, oy, s * 1.32, s * 0.44);
      c.fill();
    }
  },
  arcs: function (c, s, h, col, lw) {
    c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
    c.moveTo(-s, 0); c.quadraticCurveTo(-s * 0.5, -s * h, 0, 0); c.quadraticCurveTo(s * 0.5, -s * h, s, 0); c.stroke();
  },
  seed: function (c, s, a) {
    c.rotate(a);
    c.fillStyle = 'rgba(150,88,28,.3)'; c.beginPath(); c.ellipse(0.6, 1.1, s, s * 0.5, 0, 0, 6.2832); c.fill();
    c.fillStyle = '#fff3d2'; c.beginPath(); c.ellipse(0, 0, s, s * 0.5, 0, 0, 6.2832); c.fill();
  },
  leaf: function (c, s, a, col, vein) {
    c.rotate(a); c.fillStyle = col; c.beginPath();
    c.moveTo(0, -s); c.quadraticCurveTo(s * 0.75, -s * 0.1, 0, s); c.quadraticCurveTo(-s * 0.75, -s * 0.1, 0, -s); c.fill();
    c.strokeStyle = vein; c.lineWidth = 1.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -s * 0.8); c.lineTo(0, s * 1.15); c.stroke();
  },
  star: function (c, s, col) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, -s);
    c.quadraticCurveTo(s * 0.12, -s * 0.12, s, 0); c.quadraticCurveTo(s * 0.12, s * 0.12, 0, s);
    c.quadraticCurveTo(-s * 0.12, s * 0.12, -s, 0); c.quadraticCurveTo(-s * 0.12, -s * 0.12, 0, -s); c.fill();
  },
  bubble: function (c, rd) {
    c.fillStyle = 'rgba(255,255,255,.16)'; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.3;
    c.beginPath(); c.arc(0, 0, rd, 0, 6.2832); c.fill(); c.stroke();
    c.translate(-rd * 0.38, -rd * 0.38); BGM.dot(c, Math.max(0.8, rd * 0.22), 'rgba(255,255,255,.85)');
  },
  ripple: function (c, s, col) {
    c.strokeStyle = col; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath();
    c.ellipse(0, 0, s, s * 0.35, 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
  },
  sprinkle: function (c, s, a, col) {
    c.rotate(a); c.strokeStyle = col; c.lineWidth = s * 0.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-s / 2, 0); c.lineTo(s / 2, 0); c.stroke();
  },
  oval: function (c, rx, ry, col) { c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 6.2832); c.fill(); },
  planet: function (c, s) {
    BGM.dot(c, s, '#f4b49a'); c.fillStyle = 'rgba(160,70,60,.35)'; c.beginPath(); c.arc(0, 0, s, 0.3, 2.9); c.fill();
    c.rotate(-0.35); c.strokeStyle = 'rgba(255,232,190,.85)'; c.lineWidth = 1.8; c.beginPath(); c.ellipse(0, 0, s * 1.75, s * 0.42, 0, 0, 6.2832); c.stroke();
  }
};
/* Muster gleichmäßig, aber nicht starr verteilen: n x n Felder, in jedem eins, jede zweite Reihe versetzt */
function bgGrid(r, T, n, f) { var i, j; for (j = 0; j < n; j++) for (i = 0; i < n; i++) f((i + (j % 2) * 0.5 + 0.15 + 0.7 * r()) * T / n, (j + 0.15 + 0.7 * r()) * T / n); }
function bgPaint(b, seed) {
  var T = b.T, k = (window.devicePixelRatio || 1) > 1.3 ? 2 : 1, cv = document.createElement('canvas'), c, r = lrng(seed);
  cv.width = T * k; cv.height = T * k; c = cv.getContext('2d');
  if (!c) return '';
  c.scale(k, k);
  /* Muster am Rand auch gegenüber malen, damit die Kästchen nahtlos aneinanderpassen */
  function put(x, y, d) {
    var dx, dy, X, Y;
    for (dx = -1; dx <= 1; dx++) for (dy = -1; dy <= 1; dy++) {
      X = x + dx * T; Y = y + dy * T;
      if (X < -50 || Y < -50 || X > T + 50 || Y > T + 50) continue;
      c.save(); c.translate(X, Y); d(c); c.restore();
    }
  }
  b.p(r, put, T, BGM);
  /* 14.12. (sein Wunsch „edler, mehr 3D“): das Muster liegt wie mit Tiefenschärfe ganz leicht unscharf und etwas zurückgenommen
     hinter dem Bild – ruhiger, und das Spielfeld wirkt davor. Nahtlos: erst 3×3 nebeneinander weichzeichnen, dann die Mitte nehmen. */
  try {
    var TK = T * k, big = document.createElement('canvas'), bc, out = document.createElement('canvas'), oc, dx, dy;
    big.width = big.height = TK * 3; bc = big.getContext('2d');
    if (bc && 'filter' in bc) {
      bc.filter = 'blur(' + (1.5 * k).toFixed(1) + 'px)';
      for (dx = 0; dx < 3; dx++) for (dy = 0; dy < 3; dy++) bc.drawImage(cv, dx * TK, dy * TK);
      out.width = out.height = TK; oc = out.getContext('2d'); oc.globalAlpha = 0.72;
      oc.drawImage(big, TK, TK, TK, TK, 0, 0, TK, TK);
      return out.toDataURL('image/png');
    }
  } catch (e2) {}
  try { return cv.toDataURL('image/png'); } catch (e) { return ''; }
}
/* Licht und Tiefe über dem Hintergrund: heller Schein hinter dem Bild, Ränder leicht abgedunkelt (Vignette) */
var BG_LICHT = ['radial-gradient(ellipse 85% 42% at 50% 30%,rgba(255,252,240,.34),rgba(255,252,240,0) 72%)',
  'radial-gradient(ellipse 130% 95% at 50% 38%,rgba(20,10,0,0) 58%,rgba(20,10,0,.26))'];
var BG = [
  /* 0 Hund: Hundewiese mit Knochen */
  { T: 210, g: ['linear-gradient(#edf6cf,#d3e8a9)'], p: function (r, put, T) {
    bgGrid(r, T, 5, function (x, y) { var s = 5 + r() * 3; put(x, y, function (c) { BGM.tuft(c, s, 'rgba(96,146,58,.42)'); }); });
    bgGrid(r, T, 3, function (x, y) { var f = r() < 0.5 ? '#ffffff' : '#ffe27a'; put(x, y, function (c) { BGM.flower(c, 3.4, f); }); });
    bgGrid(r, T, 2, function (x, y) { var a = r() * 3.14; put(x, y, function (c) { BGM.bone(c, 11, a, '#fffaf0', 'rgba(90,120,50,.3)'); }); });
  } },
  /* 1 Heißluftballon: blauer Himmel mit Wolken */
  { T: 260, g: ['linear-gradient(#a6d7f3,#d4edfa 60%,#ecf7fc)'], p: function (r, put, T) {
    bgGrid(r, T, 2, function (x, y) { var s = 20 + r() * 10; put(x, y, function (c) { BGM.cloud(c, s, 'rgba(255,255,255,.95)', 'rgba(120,170,210,.3)'); }); });
    bgGrid(r, T, 3, function (x, y) { var s = 5 + r() * 3; if (r() < 0.4) put(x, y, function (c) { BGM.arcs(c, s, 0.55, 'rgba(70,90,120,.35)', 1.4); }); });
  } },
  /* 2 Leuchtturm: Küste am Abend, Lichtkegel, Möwen */
  { T: 230, g: ['repeating-conic-gradient(from 0deg at 50% -6%,rgba(255,250,222,.32) 0deg 6deg,rgba(255,250,222,0) 6deg 19deg)',
               'linear-gradient(#ffd8b4,#fbe3c9 32%,#c2deea 55%,#95c5dc)'], p: function (r, put, T) {
    bgGrid(r, T, 3, function (x, y) { var s = 6 + r() * 4; if (r() < 0.6) put(x, y, function (c) { BGM.arcs(c, s, 0.75, 'rgba(70,80,96,.45)', 1.5); }); });
    bgGrid(r, T, 4, function (x, y) { var s = 6 + r() * 3; put(x, y, function (c) { BGM.arcs(c, s, 0.4, 'rgba(255,255,255,.4)', 1.8); }); });
  } },
  /* 3 Burger: Sesambrötchen */
  { T: 180, g: ['linear-gradient(#f9dda6,#efc17b)'], p: function (r, put, T) {
    bgGrid(r, T, 4, function (x, y) { var a = r() * 3.14; put(x, y, function (c) { BGM.seed(c, 4.4, a); }); });
  } },
  /* 4 Katze: Kuscheldecke mit Pfötchen */
  { T: 200, g: ['linear-gradient(#f8e3ec,#ecd6f0)'], p: function (r, put, T) {
    bgGrid(r, T, 4, function (x, y) { var rd = 1.4 + r(); put(x, y, function (c) { BGM.dot(c, rd, 'rgba(255,255,255,.7)'); }); });
    bgGrid(r, T, 3, function (x, y) { var a = (r() - 0.5) * 1.2; put(x, y, function (c) { BGM.paw(c, 9, a, 'rgba(206,120,162,.38)'); }); });
  } },
  /* 5 Segelboot: Meer mit Wellen */
  { T: 200, g: ['linear-gradient(#c8edf6,#92d1e8)'], p: function (r, put, T) {
    bgGrid(r, T, 5, function (x, y) { var s = 7 + r() * 3; put(x, y, function (c) { BGM.arcs(c, s, 0.5, 'rgba(255,255,255,.6)', 2); }); });
    bgGrid(r, T, 2, function (x, y) { var s = 3 + r() * 1.5; put(x, y, function (c) { BGM.star(c, s, 'rgba(255,255,255,.85)'); }); });
  } },
  /* 6 Haus mit Baum: Gartenwiese mit Gänseblümchen */
  { T: 210, g: ['linear-gradient(#e4f4d2,#c7e6ab)'], p: function (r, put, T) {
    bgGrid(r, T, 5, function (x, y) { var s = 5 + r() * 3; put(x, y, function (c) { BGM.tuft(c, s, 'rgba(80,140,60,.38)'); }); });
    bgGrid(r, T, 3, function (x, y) { var s = 6 + r() * 2; put(x, y, function (c) { BGM.daisy(c, s); }); });
  } },
  /* 7 Pilz: Waldboden mit Laub und Moos */
  { T: 220, g: ['linear-gradient(#ebe6c8,#d6d6a9)'], p: function (r, put, T) {
    var LC = ['rgba(214,120,60,.5)', 'rgba(200,152,58,.5)', 'rgba(150,162,70,.48)'];
    bgGrid(r, T, 5, function (x, y) { var rd = 1.5 + r() * 1.8; put(x, y, function (c) { BGM.dot(c, rd, 'rgba(110,142,60,.3)'); }); });
    bgGrid(r, T, 2, function (x, y) { var rx = 3 + r() * 2; put(x, y, function (c) { BGM.oval(c, rx, rx * 0.7, 'rgba(150,130,100,.3)'); }); });
    bgGrid(r, T, 3, function (x, y) { var a = r() * 6.28, s = 9 + r() * 3, col = LC[Math.floor(r() * 3)]; put(x, y, function (c) { BGM.leaf(c, s, a, col, 'rgba(110,60,20,.3)'); }); });
  } },
  /* 8 Rakete: Weltall mit Sternen und Planet */
  { T: 300, g: ['radial-gradient(ellipse 90% 45% at 50% 72%,rgba(150,120,210,.35),rgba(150,120,210,0))', 'linear-gradient(#3a4387,#524899 60%,#67569f)'], p: function (r, put, T) {
    bgGrid(r, T, 8, function (x, y) { var rd = 0.6 + r() * 1.1, col = r() < 0.3 ? 'rgba(255,240,170,.9)' : 'rgba(255,255,255,' + (0.5 + r() * 0.45).toFixed(2) + ')'; put(x, y, function (c) { BGM.dot(c, rd, col); }); });
    bgGrid(r, T, 3, function (x, y) { var s = 3.5 + r() * 2.5; if (r() < 0.6) put(x, y, function (c) { BGM.star(c, s, 'rgba(255,248,206,.9)'); }); });
    put(T * 0.72, T * 0.3, function (c) { BGM.planet(c, 8); });
  } },
  /* 9 Fisch: unter Wasser mit Luftblasen und Lichtstrahlen */
  { T: 220, g: ['repeating-linear-gradient(105deg,rgba(255,255,255,.13) 0 18px,rgba(255,255,255,0) 18px 64px)',
               'linear-gradient(#b6e7f2,#7fc7df 60%,#62b3d2)'], p: function (r, put, T) {
    bgGrid(r, T, 4, function (x, y) { var rd = 2.5 + r() * 5.5; if (r() < 0.75) put(x, y, function (c) { BGM.bubble(c, rd); }); });
    bgGrid(r, T, 5, function (x, y) { var rd = 0.8 + r() * 0.8; put(x, y, function (c) { BGM.dot(c, rd, 'rgba(255,255,255,.45)'); }); });
  } },
  /* 10 Kaktus: Wüstensand mit Dünen-Rillen */
  { T: 220, g: ['linear-gradient(#fdecc6,#f2d196)'], p: function (r, put, T) {
    bgGrid(r, T, 4, function (x, y) { var s = 12 + r() * 7; put(x, y, function (c) { BGM.ripple(c, s, 'rgba(188,128,58,.3)'); }); });
    bgGrid(r, T, 3, function (x, y) { var rx = 1.6 + r() * 1.8; put(x, y, function (c) { BGM.oval(c, rx, rx * 0.7, 'rgba(160,110,70,.35)'); }); });
  } },
  /* 11 Eis: Eisdielen-Streifen mit bunten Streuseln */
  { T: 170, g: ['repeating-linear-gradient(90deg,#ffe4ee 0 26px,#fff7ea 26px 52px)'], p: function (r, put, T) {
    var SC = ['#ff7aa8', '#6cc8f0', '#ffd24f', '#86d884', '#c39af0', '#ff9f5c'];
    bgGrid(r, T, 5, function (x, y) { var a = r() * 3.14, col = SC[Math.floor(r() * SC.length)]; put(x, y, function (c) { BGM.sprinkle(c, 7, a, col); }); });
  } },
  /* 12 Marienkäfer: frische Blätter mit Tautropfen */
  { T: 230, g: ['linear-gradient(#dcf1c0,#bfe09c)'], p: function (r, put, T) {
    bgGrid(r, T, 3, function (x, y) { var a = r() * 6.28, s = 17 + r() * 6, col = r() < 0.5 ? 'rgba(120,184,70,.34)' : 'rgba(92,152,52,.28)'; put(x, y, function (c) { BGM.leaf(c, s, a, col, 'rgba(60,110,30,.25)'); }); });
    bgGrid(r, T, 3, function (x, y) { var rd = 1.5 + r() * 1.3; put(x, y, function (c) { BGM.dot(c, rd, 'rgba(255,255,255,.6)'); }); });
  } },
  /* 13 Regenbogen: bunter Pastell-Himmel mit Wölkchen und Funkeln */
  { T: 240, g: ['linear-gradient(165deg,#ffe0e8,#fff1cf 25%,#e3f6d6 50%,#d8ebfc 75%,#ecdefa)'], p: function (r, put, T) {
    bgGrid(r, T, 2, function (x, y) { var s = 13 + r() * 5; put(x, y, function (c) { BGM.cloud(c, s, 'rgba(255,255,255,.9)', 'rgba(170,150,200,.22)'); }); });
    bgGrid(r, T, 3, function (x, y) { var s = 3 + r() * 2; put(x, y, function (c) { BGM.star(c, s, 'rgba(255,255,255,.95)'); }); });
  } }
];
/* Stufe 3: Hintergründe heißen jetzt nach Thema (ein Motiv sagt mit „bg“, welches es möchte).
   Die 14 von oben haben feste Namen; weitere kommen aus stufe3\optik\hintergruende.js (window.AgHintergruende). */
var BG_NAMEN = ['hundewiese', 'himmel', 'kueste_abend', 'sesam', 'kuscheldecke', 'meer', 'gaensebluemchen', 'waldboden',
  'weltall', 'unterwasser', 'wueste', 'eisdiele', 'blaetter', 'pastellhimmel'];
var BGT = (function () {
  var m = {}, i, k, X = window.AgHintergruende;
  for (i = 0; i < BG.length; i++) m[BG_NAMEN[i]] = BG[i];
  if (X) for (k in X) if (k.charAt(0) !== '_' && X[k] && X[k].p && X[k].g) m[k] = X[k];
  return m;
})();
function bgSeed(t) { var h = 4243, i; t = String(t); for (i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 1000003; return h; }
function setBg(si) {
  var b = typeof si === 'number' ? BG[si] : BGT[si], url, st = root.style;
  if (si === bgNow) return;
  bgNow = si;
  root.setAttribute('data-bg', typeof si === 'number' ? 'alt' : String(si));   /* Nachtschicht: Ameisenhügel passt sich dem Hintergrund an (CSS) */
  if (!b) { st.backgroundImage = ''; st.backgroundSize = ''; return; }
  url = bgCache[si];
  if (url === undefined) { try { url = bgPaint(b, typeof si === 'number' ? 4243 + si * 97 : bgSeed(si)); } catch (e) { url = ''; } bgCache[si] = url; }
  st.backgroundImage = BG_LICHT.join(',') + ',' + (url ? 'url(' + url + '),' : '') + b.g.join(',');
  st.backgroundSize = '100% 100%,100% 100%,' + (url ? b.T + 'px ' + b.T + 'px,' : '') + b.g.map(function () { return '100% 100%'; }).join(',');
}
/* 14.12. (sein Wunsch „optisch einmal neu – der Hintergrund um alles darf auch wechseln“): Kulisse aus dem Bild selbst.
   Die Farben des Levels verlaufen ganz weich über den Bildschirm – wie Licht, das vom Bild ausgeht –, werden auf eine
   gleiche Helligkeit gebracht (Knöpfe und Würfel leuchten davor immer gut), dazu ein Schein hinter dem Bild, feine
   Lichtstrahlen von oben, ein paar weiche Lichtpunkte und ein dunkler Rand. Einmal je Level gemalt (Akku), stillstehend
   (Spielfeld ruhig) – und weil jedes Bild andere Farben hat, wechselt die Kulisse mit jedem Level. */
var kulCache = {};
function kulisse(src) {
  var cw = root.clientWidth || 375, ch = root.clientHeight || 700, SW = 6, SH = 10, OW, OH, sm, sc, mid, mc, out, oc, img, d,
    x, y, i, j, x0, x1, y0, y1, r, g, b, n, k, p, L, f, sum, rr, key, url, gr, cols = [];
  if (!src || !pal || !GW || !GH || src.length !== GW * GH) return false;
  key = S.level + '|' + (S.eigen ? S.eigen.name : '') + '|' + GW + '|' + Math.round(cw / 60) + 'x' + Math.round(ch / 60);
  url = kulCache[key];
  if (!url) {
    try {
      /* 1) die Hauptfarben des Bildes finden: häufig UND kräftig zählt (Mittelwerte gäben nur Matsch) */
      var hsl = function (c) {
        var R = c[0] / 255, G = c[1] / 255, B = c[2] / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), h = 0, s = 0, l = (mx + mn) / 2, dd = mx - mn;
        if (dd > 0.0001) { s = dd / (1 - Math.abs(2 * l - 1)); h = mx === R ? ((G - B) / dd + 6) % 6 : (mx === G ? (B - R) / dd + 2 : (R - G) / dd + 4); h *= 60; }
        return [h, s, l];
      };
      var farbe = function (h, s, l, a) { return 'hsla(' + Math.round(h) + ',' + Math.round(s * 100) + '%,' + Math.round(l * 100) + '%,' + a + ')'; };
      var cand = [], wahl = [], q, z, ok;
      for (i = 1; i < pal.length; i++) if (pal[i] && cnt[i] > 0) {
        q = hsl(pal[i].rgb); cols.push(pal[i]);
        cand.push({ h: q[0], s: q[1], l: q[2], w: Math.sqrt(cnt[i]) * (0.25 + q[1]) * (q[2] > 0.92 || q[2] < 0.08 ? 0.4 : 1) });
      }
      cand.sort(function (u, v) { return v.w - u.w; });
      for (i = 0; i < cand.length && wahl.length < 4; i++) {
        ok = true;
        for (z = 0; z < wahl.length; z++) if (Math.min(Math.abs(cand[i].h - wahl[z].h), 360 - Math.abs(cand[i].h - wahl[z].h)) < 22 && Math.abs(cand[i].l - wahl[z].l) < 0.2) ok = false;
        if (ok) wahl.push(cand[i]);
      }
      if (!wahl.length) wahl.push({ h: 255, s: 0.4, l: 0.5 });
      while (wahl.length < 4) wahl.push(wahl[wahl.length % Math.max(1, wahl.length)]);
      /* kräftig, aber nicht grell; Grau/Weiß bekommt einen Hauch Farbe von der Hauptfarbe */
      for (z = 0; z < 4; z++) {
        q = wahl[z];
        wahl[z] = { h: q.s < 0.1 ? wahl[0].h : q.h, s: q.s < 0.1 ? Math.max(0.18, wahl[0].s * 0.5) : Math.min(0.82, Math.max(0.42, q.s * 1.15)), l: Math.min(0.58, Math.max(0.36, q.l)) };
      }
      cols.sort(function (u, v) { return lum(v.m) - lum(u.m); });
      OW = Math.max(48, Math.round(cw / 5)); OH = Math.max(80, Math.round(ch / 5));
      out = document.createElement('canvas'); out.width = OW; out.height = OH; oc = out.getContext('2d');
      rr = lrng(S.level * 131 + 7);
      /* 2) tiefer Grund in der Hauptfarbe, darüber große weiche Farbwolken (oben links/rechts, Mitte, unten) */
      oc.fillStyle = farbe(wahl[0].h, wahl[0].s * 0.8, 0.16, 1); oc.fillRect(0, 0, OW, OH);
      var WO = [[0.12, 0.1, 0.95, 0], [0.92, 0.24, 0.85, 1], [0.08, 0.62, 0.8, 2], [0.9, 0.7, 0.8, 3], [0.5, 0.4, 0.7, 0], [0.45, 1.02, 0.85, 1]];
      for (z = 0; z < WO.length; z++) {
        q = wahl[WO[z][3]]; var bx = OW * (WO[z][0] + (rr() - 0.5) * 0.12), by = OH * (WO[z][1] + (rr() - 0.5) * 0.06), br = OW * WO[z][2];
        gr = oc.createRadialGradient(bx, by, 0, bx, by, br);
        gr.addColorStop(0, farbe(q.h, q.s, q.l, 0.92)); gr.addColorStop(0.55, farbe(q.h, q.s, q.l * 0.8, 0.45)); gr.addColorStop(1, farbe(q.h, q.s, q.l * 0.6, 0));
        oc.fillStyle = gr; oc.fillRect(0, 0, OW, OH);
      }
      /* 4) nach unten dunkler (dort liegen Würfel und Joker), Schein hinter dem Bild, Lichtstrahlen */
      gr = oc.createLinearGradient(0, 0, 0, OH);
      gr.addColorStop(0, 'rgba(8,5,22,.08)'); gr.addColorStop(0.42, 'rgba(8,5,22,.16)'); gr.addColorStop(1, 'rgba(8,5,22,.58)');
      oc.fillStyle = gr; oc.fillRect(0, 0, OW, OH);
      oc.globalCompositeOperation = 'screen';
      gr = oc.createRadialGradient(OW * 0.5, OH * 0.27, 0, OW * 0.5, OH * 0.27, OW * 0.78);
      gr.addColorStop(0, 'rgba(255,248,230,.42)'); gr.addColorStop(0.5, 'rgba(255,240,215,.12)'); gr.addColorStop(1, 'rgba(255,240,215,0)');
      oc.fillStyle = gr; oc.fillRect(0, 0, OW, OH);
      for (i = 0; i < 5; i++) {
        var ax = OW * (0.18 + i * 0.16 + (rr() - 0.5) * 0.06), w0 = OW * (0.025 + rr() * 0.03);
        gr = oc.createLinearGradient(0, 0, 0, OH * 0.62);
        gr.addColorStop(0, 'rgba(255,250,235,' + (0.07 + rr() * 0.06).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,250,235,0)');
        oc.fillStyle = gr; oc.beginPath(); oc.moveTo(OW * 0.5 - w0 * 0.3, -2); oc.lineTo(OW * 0.5 + w0 * 0.3, -2);
        oc.lineTo(ax + w0 * 2.2 + (ax - OW * 0.5) * 0.4, OH * 0.62); oc.lineTo(ax - w0 * 2.2 + (ax - OW * 0.5) * 0.4, OH * 0.62); oc.closePath(); oc.fill();
      }
      /* 5) weiche Lichtpunkte in den hellen Farben des Bildes (wie unscharfe Lichter im Hintergrund eines Fotos) */
      for (i = 0; i < 13; i++) {
        var px = rr() * OW, py = OH * (0.05 + rr() * 0.9), pr = OW * (0.02 + rr() * 0.06), pc = cols.length ? cols[Math.floor(rr() * Math.min(4, cols.length))].rgb : [255, 240, 210];
        gr = oc.createRadialGradient(px, py, 0, px, py, pr);
        gr.addColorStop(0, 'rgba(' + Math.min(255, pc[0] + 70) + ',' + Math.min(255, pc[1] + 70) + ',' + Math.min(255, pc[2] + 70) + ',' + (0.22 + rr() * 0.3).toFixed(2) + ')');
        gr.addColorStop(0.7, 'rgba(' + pc[0] + ',' + pc[1] + ',' + pc[2] + ',.08)'); gr.addColorStop(1, 'rgba(' + pc[0] + ',' + pc[1] + ',' + pc[2] + ',0)');
        oc.fillStyle = gr; oc.beginPath(); oc.arc(px, py, pr, 0, 6.2832); oc.fill();
      }
      /* 6) dunkler Rand (Vignette) */
      oc.globalCompositeOperation = 'source-over';
      gr = oc.createRadialGradient(OW * 0.5, OH * 0.4, Math.min(OW, OH) * 0.35, OW * 0.5, OH * 0.45, Math.max(OW, OH) * 0.78);
      gr.addColorStop(0, 'rgba(6,3,16,0)'); gr.addColorStop(1, 'rgba(6,3,16,.5)');
      oc.fillStyle = gr; oc.fillRect(0, 0, OW, OH);
      url = out.toDataURL('image/png');
      kulCache[key] = url;
    } catch (e) { return false; }
  }
  root.style.backgroundImage = 'url(' + url + ')';
  root.style.backgroundSize = '100% 100%';
  root.setAttribute('data-bg', 'kulisse'); bgNow = -1;
  return true;
}

/* ---- Level starten ---- */
function startLevel(n, eigen) {
  var m, i;
  n = clamp(Math.floor(+n) || 1, 1, LV_MAX);
  /* 09.12. 📷 eigen = Foto-Puzzle: ohne Hindernisse, zählt nicht als Level (der Level-Stand bleibt, wie er ist) */
  S.eigen = eigen || null;
  S.tok++; S.level = n; S.hard = eigen ? false : isHard(n);
  S.F = featuresFor(eigen ? 0 : n, S.hard);
  if (!eigen) { store.level = n; if (n > store.max) store.max = n; save(); }
  buildGrid(n); if (!kulisse(grid)) setBg(S.bgThema || S.scene);
  root.setAttribute('data-rahmen', S.eigen ? 'gold' : RAHMEN[Math.floor(lrng(n * 53 + 11)() * RAHMEN.length)]);   /* 14.12. Rahmen wechselt das Material */
  S.total = S.left; S.target = Math.round(Math.min(22 + S.total / 90, 10 + S.total / 30) * (S.hard ? 1.2 : 1) * (n > 200 ? 1.1 : 1)); S.avg = S.total / S.target;
  SPAWN = clamp(0.075 * Math.sqrt(768 / S.total), 0.03, 0.075); dirty.length = 0; boardDirty = true;
  makeMask(); makeObstacles(n); makeFence();
  S.bildGrid = new grid.constructor(grid);   /* das ganze Bild merken – zum Schluss wird es als Belohnung noch einmal gezeigt */
  makeNeues(n);   /* 09.12.: Eis, Schloss, Honig, Tunnel, Pfeile, Stacheldraht (Mauern und Seile kommen aus makeFence) */
  S.slots = [null, null, null, null, null]; S.undo = []; S.moves = 0; S.jok = false; S.won = false; S.busy = false; S.stuckShown = false; S.rush = 0; S.rushShown = false; S.fenceToast = false; S.honigToast = false;
  ants.length = 0; parts.length = 0; ufo = null;
  S.queues = genQueues(grid, {}, S.hard ? 3 : 2, S.target, S.F.hid ? (S.hard ? 0.3 : 0.15) : 0, S.F, S.avg);
  S.flink = 0; S.wzL = wzPlan(n); wzEinreihen(S.queues, S.wzL, false);   /* 14.12. Werkzeug-Würfel */
  for (var wk = 0; wk < S.wzL.length; wk++) S.F[S.wzL[wk]] = true;   /* damit beim ersten Mal der Tipp dazu kommt */
  bfsDirty = true; S.s = 0;
  setMode(null); hideOv(); layout(); renderSlots(); renderQueues(15); renderTop();
  toastEl.classList.remove('ag-on');
  levelBanner();
  showTips();
}
function levelBanner() {   /* Nachtschicht 08.12.: kurzer Auftakt – blockiert nichts, man kann sofort losspielen */
  /* nur das Schild bewegt sich – der Rahmen bleibt stehen, sonst misst measure() die Bildlage im verkleinerten Zustand */
  var b = root.querySelector('.ag-lvban'), nm = S.motiv && S.motiv.name ? String(S.motiv.name) : '';
  if (!b) return;
  b.firstChild.textContent = S.eigen ? '📷 Tu foto' : 'Nivel ' + S.level;
  b.lastChild.textContent = nm; b.lastChild.style.display = nm ? '' : 'none';
  b.classList.remove('ag-los'); void b.offsetWidth; b.classList.add('ag-los');
  boardC.classList.remove('ag-neu'); void boardC.offsetWidth; boardC.classList.add('ag-neu');
  if (ac && ac.state === 'running') snd('start');   /* nicht beim allerersten Öffnen: ohne Tipper darf der Ton noch nicht starten und käme sonst verspätet */
}

/* ---- Eingaben ---- */
function act(a, t) {
  /* 14.12. (sein Wunsch): kein Fenster mehr – jedes Antippen eine Stufe schneller, nach Turbo wieder ganz langsam */
  if (a === 'tempo') {
    var ti = SPEEDS.indexOf(nearSpeed(S.speed)), tn = SPEEDS[(ti + 1) % SPEEDS.length];
    S.speed = tn.v; store.speed = S.speed; save(); renderTop();
    tempoEl.classList.remove('ag-hops'); void tempoEl.offsetWidth; tempoEl.classList.add('ag-hops');
    snd('tap'); vib(8); return;
  }
  if (a === 'sp') { S.speed = +t.getAttribute('data-v') || 0.47; store.speed = S.speed; save(); renderTop(); showTempo(true); vib(10); return; }
  if (a === 'fav') {
    if (store.fav[S.level]) delete store.fav[S.level]; else store.fav[S.level] = 1;
    save(); renderTop(); vib(15);
    if (S.ov === 'menu' && !ovEl.hidden) showLevels(true);   /* 14.12.: Merken sitzt jetzt im Level-Fenster */
    var fb = root.querySelector('.ag-favb'); if (fb) { fb.innerHTML = favTxt(); fb.classList.toggle('ag-on', !!store.fav[S.level]); }
    toast(store.fav[S.level] ? 'Nivel ' + S.level + ' guardado ♥: lo encuentras arriba, en “Nivel”.' : 'Ya no está guardado.');
    return;
  }
  if (a === 'ton') {
    S.ton = !S.ton;
    if (S.ton && !(window.AudioContext || window.webkitAudioContext)) { S.ton = false; toast('Lo siento, el sonido no funciona en este dispositivo.'); }
    store.ton = S.ton ? 1 : 0; save();
    showMehr(true); snd('pop'); return;
  }
  if (a === 'vib') { S.vib = !S.vib; store.vib = S.vib ? 1 : 0; save(); showMehr(true); vib(30); return; }
  if (a === 'mehr') { setMode(null); showMehr(false); vib(8); return; }
  if (a === 'hilfe') { showHilfe(); vib(8); return; }
  if (a === 'zumstart') { if (!zumStart()) hideOv(); vib(8); return; }
  if (a === 'plast') {   /* Bild-Klötzchen: 3D-Mosaik → verbunden → flach → plastisch → 3D-Mosaik … – sofort neu gemalt */
    S.stil = { d: 'v', v: 'f', f: 'p', p: 'd' }[S.stil] || 'd'; S.plast = S.stil === 'p';
    store.stil = S.stil; store.plast = S.plast ? 1 : 0; save();
    toast({ d: 'Imagen: mosaico 3D – piedras gruesas con sombra en los huecos.', v: 'Imagen: unida – los colores iguales se juntan en zonas.', f: 'Imagen: plana – cada bloque por separado.', p: 'Imagen: 3D – cubitos.' }[S.stil], 1800);
    if (S.s) { buildSprites(); boardDirty = true; startLoop(); }
    showMehr(true); vib(10); return;
  }
  if (a === 'lupe') { lupe(); vib(8); return; }
  /* 09.12. 📷 Foto-Puzzle */
  if (a === 'fotos') { fotoZu(); setMode(null); showFotos(false); vib(8); return; }
  if (a === 'fwahl') { fotoWaehlen(); vib(8); return; }
  if (a === 'fzoom') { if (FZ && FZ.cv) fzZoom(+t.getAttribute('data-d') > 0 ? 1.25 : 0.8, FZ.cw / 2, FZ.ch / 2); vib(8); return; }
  if (a === 'fweiter') { if (FZ && FZ.cv) { FZ.crop = { sx: -FZ.x / FZ.z, sy: -FZ.y / FZ.z, sw: FZ.cw / FZ.z, sh: FZ.ch / FZ.z }; showFotoGroesse(false); } vib(8); return; }
  if (a === 'fzurueck') { if (FZ) showZuschnitt(); vib(8); return; }
  if (a === 'fgr') { if (FZ) { FZ.w = +t.getAttribute('data-w') || 60; store.fotoW = FZ.w; save(); showFotoGroesse(true); } vib(8); return; }
  if (a === 'ffarb') { if (FZ) { FZ.k = +t.getAttribute('data-k') || 8; store.fotoK = FZ.k; save(); showFotoGroesse(true); } vib(8); return; }
  if (a === 'fstart') { fotoStart(); return; }
  if (a === 'fspiel') { var fe = store.fotos[+t.getAttribute('data-i')]; if (fe) startLevel(S.level, fotoAuspacken(fe)); return; }
  if (a === 'fweg') { fotoWeg(+t.getAttribute('data-i')); vib(15); return; }
  if (a === 'fholen') { fotoHolen(); vib(15); return; }
  if (a === 'levels') { setMode(null); S.pick = S.level; showLevels(false); return; }
  if (a === 'pl') { S.pick = clamp((S.pick || S.level) + (+t.getAttribute('data-d')), 1, LV_MAX); showLevels(true); vib(8); return; }
  if (a === 'jump') { S.pick = +t.getAttribute('data-n'); showLevels(true); vib(8); return; }
  if (a === 'go') { startLevel(S.pick || S.level); return; }
  if (a === 'close') { hideOv(); return; }
  if (a === 'lvl') { startLevel(+t.getAttribute('data-n')); return; }
  if (a === 'again') { startLevel(S.level, S.eigen); return; }
  if (a === 'next') {
    startLevel(S.eigen ? store.level : S.level + 1);
    /* 08.12. abends: gute Gelegenheit, nach einer neuen Fassung zu schauen (gerade läuft kein Level, der Stand ist gespeichert) */
    if (typeof opts.onNext === 'function') { try { opts.onNext(S.level); } catch (e) {} }
    return;
  }
  if (a === 'cancel') { setMode(null); return; }
  if (S.busy || S.won) return;
  if (a === 'col') { S.jok = true; doUfo(+t.getAttribute('data-ci')); return; }
  if (!ovEl.hidden) hideOv();
  S.stuckShown = false;
  /* Nachtschicht 08.12.: die Medaille „ohne Joker“ geht nur verloren, wenn ein Joker wirklich etwas getan hat –
     Bombe/UFO nur antippen und wieder abwählen zählt nicht mehr (genauso „Zurück“ ohne etwas zum Zurücknehmen, „Platz +1“ bei vollen 7 Plätzen) */
  if (a === 'undo') { if (S.undo.length) S.jok = true; setMode(null); doUndo(); }
  else if (a === 'slot') { if (S.slots.length < 7) S.jok = true; setMode(null); addSlot(); }
  else if (a === 'mix') { S.jok = true; setMode(null); doShuffle(); }
  else if (a === 'bomb') { setMode(S.mode === 'bomb' ? null : 'bomb'); vib(10); }
  else if (a === 'ufo') { setMode(S.mode === 'ufo' ? null : 'ufo'); vib(10); }
}
function onClick(e) {
  var t = e.target && e.target.closest ? e.target.closest('[data-a]') : null;
  if (t && root.contains(t)) {
    var a = t.getAttribute('data-a');
    /* Nachtschicht 08.12.: leises Klicken für die reinen Bedien-Knöpfe (Joker, Ton und Levelstart haben eigene Geräusche) */
    if (UI_KLICK[a]) snd('ui');
    act(a, t);
  }
}
var UI_KLICK = { tempo: 1, sp: 1, fav: 1, mehr: 1, hilfe: 1, plast: 1, levels: 1, pl: 1, jump: 1, close: 1, cancel: 1, vib: 1, lupe: 1,
  fotos: 1, fwahl: 1, fzoom: 1, fweiter: 1, fzurueck: 1, fgr: 1, ffarb: 1, fweg: 1, fholen: 1 };
function onTile(e) {
  var t = e.target && e.target.closest ? e.target.closest('.ag-tile') : null;
  if (!t) return;
  e.preventDefault();
  if (S.busy || S.won) return;
  if (t.parentNode.firstElementChild !== t) { wig(t); vib(8); toast('Solo se puede jugar el primer cubo de cada fila.', 1600); return; }
  tapTile(+t.getAttribute('data-c'));
}
root.addEventListener('click', onClick);
root.addEventListener('input', onRange);
root.addEventListener('change', onRange);
queuesEl.addEventListener('pointerdown', onTile);
boardC.addEventListener('pointerdown', onBoardDown);
boardC.addEventListener('pointermove', onBoardMove);
boardC.addEventListener('pointerup', onBoardUp);
boardC.addEventListener('pointercancel', onBoardUp);
boardC.addEventListener('wheel', onWheel, { passive: false });

/* ---- Ameisen ---- */
function spawnAnt(s, g, si) {
  /* Wege in Klötzchen-Einheiten (nicht in Pixeln): so bleiben die Ameisen auch nach einer Größenänderung auf der Spur.
     08.12. abends (sein Wunsch): Die Ameise krabbelt aus ihrer Kachel unten heraus, holt das Klötzchen und verschwindet
     damit im Loch (vorher kam sie aus dem Loch und lief zur Kachel zurück). */
  var sp0 = slotPos[si], from = reach[g], n = 0, i = from, k, P, ox = (rnd() - 0.5) * 0.55, oy = (rnd() - 0.5) * 0.55, fx0, fy0, gx0, gy0, j,
    hx = ((sp0 ? sp0.x + (rnd() - 0.5) * 16 : hole.x) - bx) / cell, hy = ((sp0 ? sp0.y - 6 : hole.y) - by) / cell;
  /* 08.12. abends (sein Wunsch): gezählt wird, sobald die Ameise losläuft – das Klötzchen ist ihr sicher.
     Der Platz wird frei, wenn die letzte Ameise unterwegs ist (nicht erst, wenn alle zurück sind). */
  res[g] = 1; s.n--;
  /* 09.12. (sein Wunsch „mehr Tempo bei Riesen-Bildern“): bei großen Bildern nimmt sie gleich die Nachbar-Klötzchen
     derselben Farbe mit (bis zu CARRY insgesamt) – sie liegen direkt neben dem Ziel, sind also erreichbar, sobald es weg ist */
  var mit = null, q, d, gq, nx2, ny2;
  if (CARRY > 1) {
    for (q = [g], k = 0; k < q.length && s.n - s.pend > 0 && q.length < CARRY; k++) {
      for (d = 0; d < 4 && s.n - s.pend > 0 && q.length < CARRY; d++) {
        nx2 = q[k] % GW + DX[d]; ny2 = ((q[k] / GW) | 0) + DY[d];
        if (nx2 < 0 || ny2 < 0 || nx2 >= GW || ny2 >= GH) continue;
        gq = ny2 * GW + nx2;
        if (!eatable(gq, s.c) || mask[gq]) continue;
        if (fence && fence[(ny2 + 1) * RW + nx2 + 1]) continue;   /* unter Zaun/Mauer/Seil kommt sie nicht dran */
        if (pfeil && pfeil[gq] && pfeil[gq] - 1 !== d) continue;   /* ➡️ nur in Pfeilrichtung */
        res[gq] = 1; s.n--; q.push(gq); (mit || (mit = [])).push(gq);
      }
    }
  }
  setNum(s);
  while (i >= 0 && n < tmp.length) { tmp[n++] = i; i = par[i]; }
  P = new Float32Array((n + 2) * 2);
  P[0] = hx; P[1] = hy;
  for (k = 0; k < n; k++) { i = tmp[n - 1 - k]; j = (k + 1) * 2; P[j] = (i % RW) + 0.5 + ox; P[j + 1] = ((i / RW) | 0) + 0.5 + oy; }
  fx0 = (from % RW) + 0.5; fy0 = ((from / RW) | 0) + 0.5;
  gx0 = (g % GW) + 1.5; gy0 = ((g / GW) | 0) + 1.5;
  j = (n + 1) * 2; P[j] = fx0 + (gx0 - fx0) * 0.5 + ox * 0.4; P[j + 1] = fy0 + (gy0 - fy0) * 0.5 + oy * 0.4;
  ants.push({ c: s.c, tid: s.id, g: g, mit: mit, P: P, n: n + 2, seg: 0, d: 0, x: hx, y: hy, ang: Math.atan2(P[3] - P[1], P[2] - P[0]), ph: 0, carry: 0, sp: 0.92 + rnd() * 0.22, leg: rnd() * 4, age: 0, dead: false });
}
/* Funkeln, wenn etwas geschafft ist (Platz fertig, Farbe fertig, Level geschafft) */
function sparkle(x, y, n, R, col) {
  var k, an, d;
  for (k = 0; k < n; k++) {
    an = rnd() * TAU; d = R * (0.25 + rnd() * 0.75);
    parts.push({ k: 'spark', x: x + Math.cos(an) * d, y: y + Math.sin(an) * d, t: -rnd() * 0.3, life: 0.45 + rnd() * 0.35, s: 4 + rnd() * 5, r: rnd() * 1.5, col: col || (k % 3 ? '#fff3a6' : '#ffffff') });
  }
}
/* eine Farbe ist ganz weggefressen: kleiner Glückwunsch-Ton und ein Ring an der letzten Stelle */
function colorDone(c, g) {
  var px = bx + ((g % GW) + 1.5) * cell, py = by + (((g / GW) | 0) + 1.5) * cell, k, an;
  snd('farbe'); sparkle(px, py, 10, 34);
  /* Nachtschicht 08.12.: die Ameisen dieser Farbe machen einen kleinen Freudenhüpfer (leicht versetzt, nicht bei „Bewegung reduzieren“) */
  if (!RUHIG) for (k = 0; k < ants.length; k++) if (ants[k].c === c && !ants[k].dead) ants[k].hop = 0.42 + Math.random() * 0.22;
  parts.push({ k: 'ring', x: px, y: py, t: 0, life: 0.5, s: 34, col: pal[c].m });
  parts.push({ k: 'ring', x: px, y: py, t: -0.1, life: 0.5, s: 22, col: '#fffaf0' });
  for (k = 0; k < 8; k++) { an = k * TAU / 8; parts.push({ k: 'puff', x: px, y: py, vx: Math.cos(an) * 80, vy: Math.sin(an) * 80, t: 0, life: 0.45, s: 3.5, col: pal[c].l }); }
}
function arrive(a) {
  var P = a.P, n = a.n, i, j, t, si, s, p;
  if (a.ph === 1) { a.dead = true; return; }
  res[a.g] = 0; si = slotById(a.tid); s = si >= 0 ? S.slots[si] : null;
  /* 09.12.: mitgenommene Nachbar-Klötzchen (große Bilder) zuerst – eine Farbe ist erst fertig, wenn alle weg sind */
  if (a.mit) for (i = 0; i < a.mit.length; i++) {
    j = a.mit[i]; res[j] = 0;
    if (grid[j] === a.c) { grid[j] = 0; mask[j] = 0; S.left--; cnt[a.c]--; bfsDirty = true; dirty.push(j); a.carry++; knockAround(j); }
  }
  if (grid[a.g] === a.c) {
    grid[a.g] = 0; mask[a.g] = 0; S.left--; cnt[a.c]--; bfsDirty = true; dirty.push(a.g); a.carry++; snd('tick'); knockAround(a.g);
    /* Nachtschicht 08.12.: beim Abbeißen springen zwei winzige Krümel in der Farbe des Klötzchens ab */
    if (parts.length < 160) for (j = 0; j < 2; j++) parts.push({ k: 'chip', x: bx + ((a.g % GW) + 1.5) * cell, y: by + (((a.g / GW) | 0) + 1.5) * cell, vx: (rnd() - 0.5) * 70, vy: -45 - rnd() * 55, t: 0, life: 0.32 + rnd() * 0.12, s: Math.max(2.5, cell * 0.3), r: rnd() * 6, vr: (rnd() - 0.5) * 22, col: pal[a.c].m });
    if (cnt[a.c] === 0 && S.left > 0) colorDone(a.c, a.g);
  }
  /* 09.12. 🍯 Honig am geholten Klötzchen: die Ameise klebt kurz fest (zappelt), dann geht es weiter */
  if (honig && a.carry) {
    var hk = honig[a.g] ? 1 : 0;
    if (a.mit) for (i = 0; i < a.mit.length; i++) if (honig[a.mit[i]]) { hk = 1; honig[a.mit[i]] = 0; }
    if (hk) {
      honig[a.g] = 0; a.kleb = 1.2; snd('plop');
      if (!S.honigToast) { S.honigToast = true; toast('🍯 ¡Pegajoso! La hormiga se queda un momento atrapada en la miel.', 1800); }
    }
  }
  for (i = 0, j = n - 1; i < j; i++, j--) {
    t = P[i * 2]; P[i * 2] = P[j * 2]; P[j * 2] = t;
    t = P[i * 2 + 1]; P[i * 2 + 1] = P[j * 2 + 1]; P[j * 2 + 1] = t;
  }
  P[(n - 1) * 2] = (hole.x + (rnd() - 0.5) * 10 - bx) / cell; P[(n - 1) * 2 + 1] = (hole.y - by) / cell;   /* heim ins Loch */
  a.ph = 1; a.seg = 0; a.d = 0;
}
/* 09.12.: ist die Ameise gerade im Tunnel? (ein langer Wegabschnitt mitten im Bild – nur Tunnel machen solche Sprünge;
   der Weg vom Platz ins Bild und der vom Bild ins Loch sind auch lang, die zählen nicht) */
function imTunnel(a) {
  var P = a.P, i = a.seg * 2, dx, dy;
  if (a.seg >= a.n - 1 || (a.ph === 0 && a.seg === 0) || (a.ph === 1 && a.seg === a.n - 2)) return false;
  dx = P[i + 2] - P[i]; dy = P[i + 3] - P[i + 1];
  return dx * dx + dy * dy > 6.25;
}
function moveAnt(a, d, k) {
  var P = a.P, i = 0, dx = 0, dy = 0, L = 0, rem, f, ta, da;
  for (;;) {
    if (a.seg >= a.n - 1) { arrive(a); return; }
    i = a.seg * 2; dx = P[i + 2] - P[i]; dy = P[i + 3] - P[i + 1]; L = Math.sqrt(dx * dx + dy * dy);
    rem = L - a.d;
    if (d < rem) { a.d += d; break; }
    d -= rem; a.seg++; a.d = 0;
  }
  f = L > 0 ? a.d / L : 0; a.x = P[i] + dx * f; a.y = P[i + 1] + dy * f;
  ta = Math.atan2(dy, dx); da = ta - a.ang;
  while (da > PI) da -= TAU;
  while (da < -PI) da += TAU;
  a.ang += da * k;
}

/* ---- Ein Bild weiterrechnen ---- */
function update(dt) {
  /* 08.12.: Endspurt (sein Wunsch) - unten ist alles weggetippt, die letzten Kacheln stehen auf den Plätzen: dann fressen
     die Ameisen mit Vollgas fertig (in einer guten halben Sekunde hochgefahren, egal welches Tempo eingestellt ist) */
  var rush = !S.won && S.left > 0 && !S.queues[0].length && !S.queues[1].length && !S.queues[2].length && !S.queues[3].length;
  S.rush = rush ? Math.min(1, (S.rush || 0) + dt * 1.6) : 0;
  if (rush && !S.rushShown) { S.rushShown = true; toast('🏁 ¡Recta final a toda máquina!', 1800); snd('rush'); }
  crawlSound(dt);
  if (S.flink > 0) { S.flink -= dt; if (S.flink <= 0 && !S.won) toast('⚡ Las hormigas vuelven a su ritmo normal.', 1400); }
  var g = dt * (S.speed * (S.flink > 0 ? 2 : 1) + Math.max(0, 4 - S.speed) * S.rush), i, s, guard, tg, a, v, p, k, u, ts, tt, cx, hy, e, ex, ey;
  if (posDirty) measure();
  if (camAni) camStep(dt);
  S.uhr = (S.uhr || 0) + dt;
  for (i = 0; i < crates.length; i++) if (crates[i].sh > 0) crates[i].sh -= dt;
  for (i = 0; i < spiders.length; i++) spiders[i].ph += dt * 3;
  if (!S.won) {
    for (i = 0; i < S.slots.length; i++) {
      s = S.slots[i]; if (!s) continue;
      if (s.wait > 0) { s.wait -= dt; continue; }
      if (s.n - s.pend <= 0) continue;
      s.acc += g; guard = 0;
      while (s.acc >= SPAWN && guard++ < 8) {
        tg = nextTarget(s.c);
        if (tg < 0) { s.acc = SPAWN; break; }
        s.acc -= SPAWN; spawnAnt(s, tg, i);
        if (s.n <= 0) { freeSlot(i, true); break; }
      }
    }
  }
  v = RW / 1.9 * g; k = Math.min(1, g * 16);
  for (i = ants.length - 1; i >= 0; i--) {
    a = ants[i]; a.age += g; a.leg += v * cell * a.sp / (AS * 0.17);
    if (a.hop > 0) a.hop -= dt;
    if (a.kleb > 0) { a.kleb -= dt; a.leg += dt * 16; continue; }   /* 09.12. 🍯 klebt im Honig und zappelt mit den Beinen */
    moveAnt(a, v * a.sp, k);
    if (a.dead) {
      if (a.carry) { parts.push({ k: 'puff', x: bx + a.x * cell, y: by + a.y * cell, vx: 0, vy: -18, t: 0, life: 0.25, s: 4, col: pal[a.c].l }); snd('plop'); }
      ants[i] = ants[ants.length - 1]; ants.pop();
    }
  }
  for (i = parts.length - 1; i >= 0; i--) {
    p = parts[i]; p.t += dt;
    if (p.t >= p.life) {
      if (p.k === 'bomb') explode(p.gx, p.gy);
      else if (p.k === 'kaefer') explode(p.gx, p.gy, true);
      parts[i] = parts[parts.length - 1]; parts.pop(); continue;
    }
    if (p.t < 0) continue;
    if (p.k === 'deb' || p.k === 'chip') { p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; }
    else if (p.k === 'puff') { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.93; p.vy *= 0.93; }
    else if (p.k === 'funke') { p.vy += 380 * dt; p.vx *= 0.97; p.x += p.vx * dt; p.y += p.vy * dt; }
    else if (p.k === 'conf') { p.x += (p.vx + Math.sin(p.t * 5 + p.r) * 40) * dt; p.y += p.vy * dt; p.r += p.vr * dt; }
    else if (p.k === 'suck') {
      if (ufo) { e = p.t / p.life; e = e * e; p.x = p.x0 + (ufo.x - p.x0) * e + Math.sin(p.t * 22) * 4 * (1 - e); p.y = p.y0 + (ufo.y + 8 - p.y0) * e; p.r += p.vr * dt; }
      else p.t = p.life;
    }
  }
  if (ufo) {
    u = ufo; ts = 1; u.t += dt * ts; tt = u.t; cx = bx + RW * cell / 2; hy = by + cell * 1.5; u.px = u.x;
    var A = RW * cell * 0.3;
    if (tt < 0.7) { e = tt / 0.7; e = 1 - (1 - e) * (1 - e); u.x = -70 + (cx - A + 70) * e; u.y = hy - 50 + 50 * e; u.beam = 0; }
    else if (tt < 2.3) {
      if (!u.done) { u.done = true; applyUfo(u.c); }
      e = (tt - 0.7) / 1.6; u.x = cx - A * Math.cos(e * TAU); u.y = hy + Math.sin(tt * 7) * 2.5; u.beam = Math.min(1, (tt - 0.7) * 6, (2.3 - tt) * 6);
    } else if (tt < 3) {
      if (S.busy) S.busy = false;
      e = (tt - 2.3) / 0.7; e = e * e; u.x = cx - A + (Wc + 90 - cx + A) * e; u.y = hy - 90 * e; u.beam = 0;
    } else { ufo = null; S.busy = false; }
    if (ufo) u.tilt = clamp((u.x - u.px) * 0.02, -0.35, 0.35);
  }
  /* Nachtschicht 08.12.: lebendiger Ameisenhügel – die Ameisen neben dem Hügel kommen nacheinander aus dem Loch gekrabbelt
     (vorher tauchten sie irgendwo aus dem Nichts auf), laufen eine Weile herum und gehen dann wieder hinein */
  idleT += dt;
  if (idle.length < 4 && fieldR.w > 10 && hole.x > 0 && idleT > 0.9) {
    idleT = 0; idle.push({ x: hole.x, y: hole.y, ang: rnd() * TAU, leg: 0, rest: 0, turn: 0, age: 0, life: 7 + rnd() * 12, home: false });
  }
  for (i = idle.length - 1; i >= 0; i--) {
    a = idle[i]; a.age = (a.age || 0) + dt;
    if (!a.home && a.age > (a.life || 9)) { a.home = true; a.rest = 0; }
    if (a.home) {
      ex = hole.x - a.x; ey = hole.y - a.y; e = Math.sqrt(ex * ex + ey * ey);
      if (e < 2.5) { idle[i] = idle[idle.length - 1]; idle.pop(); continue; }
      tt = Math.atan2(ey, ex) - a.ang; while (tt > PI) tt -= TAU; while (tt < -PI) tt += TAU;
      a.ang += tt * Math.min(1, dt * 6); a.turn = 0;
      a.x += Math.cos(a.ang) * 22 * dt; a.y += Math.sin(a.ang) * 22 * dt; a.leg += 22 * dt / (AS * 0.17);
      continue;
    }
    if (a.rest > 0) { a.rest -= dt; continue; }
    a.turn += (rnd() - 0.5) * dt * 20; a.turn *= 0.96; a.ang += a.turn * dt;
    a.x += Math.cos(a.ang) * 22 * dt; a.y += Math.sin(a.ang) * 22 * dt; a.leg += 22 * dt / (AS * 0.17);
    if (a.x < fieldR.x + 8 || a.x > fieldR.x + fieldR.w - 8 || a.y < fieldR.y + 6 || a.y > fieldR.y + fieldR.h - 6) {
      a.ang = Math.atan2(fieldR.y + fieldR.h / 2 - a.y, fieldR.x + fieldR.w / 2 - a.x) + (rnd() - 0.5);
      a.x = clamp(a.x, fieldR.x + 8, fieldR.x + fieldR.w - 8); a.y = clamp(a.y, fieldR.y + 6, fieldR.y + fieldR.h - 6);
    }
    if (rnd() < dt * 0.25) a.rest = 0.5 + rnd() * 2;
  }
  stuckT += dt;
  if (stuckT > 0.35) { stuckT = 0; checkStuck(); }
  if (S.left <= 0 && !S.won && !ufo) win();
}

/* ---- Zeichnen ---- */
/* sichtbarer Ausschnitt in Rahmen-Feldern (0 … RW-1 / RH-1) bei Größe s */
function sichtbar(s) {
  return { x0: Math.max(0, Math.floor(cam.x / s)), x1: Math.min(RW - 1, Math.ceil((cam.x + boardC.width) / s)),
    y0: Math.max(0, Math.floor(cam.y / s)), y1: Math.min(RH - 1, Math.ceil((cam.y + boardC.height) / s)) };
}
/* Untergrund für den Ausschnitt (der Untergrund liegt in der Größe „ganzes Bild“ vor und wird gestreckt) */
function malBg(c, s, X, Y, W, H) {
  var k = S.s0 / s;
  c.drawImage(bgC, Math.max(0, X * k), Math.max(0, Y * k), Math.min(bgC.width, W * k), Math.min(bgC.height, H * k), X, Y, W, H);
}
function drawBoard() {
  /* 09.12.: nur der sichtbare Teil – bei Riesen-Bildern und Lupe spart das viel Arbeit */
  var s = S.s, x, y, i, c, v = sichtbar(s);
  bctx.setTransform(1, 0, 0, 1, 0, 0);
  bctx.clearRect(0, 0, boardC.width, boardC.height);
  bctx.setTransform(1, 0, 0, 1, -cam.x, -cam.y);
  malBg(bctx, s, cam.x, cam.y, boardC.width, boardC.height);
  for (y = Math.max(0, v.y0 - 1); y <= Math.min(GH - 1, v.y1 - 1); y++)
    for (x = Math.max(0, v.x0 - 1), i = y * GW + x; x <= Math.min(GW - 1, v.x1 - 1); x++, i++) {
      c = grid[i]; if (!c) { if (S.stil === 'd') malLoch(bctx, i, (x + 1) * s, (y + 1) * s, s); continue; }
      bctx.drawImage(cellSpr(i), (x + 1) * s, (y + 1) * s);
      if (pfeil && pfeil[i]) drawPfeil(bctx, (x + 1) * s, (y + 1) * s, s, pfeil[i] - 1);   /* 09.12. ➡️ */
    }
  drawFence();
}
/* 09.12.: schnelles Malen, solange gezoomt/verschoben wird – eine einfache Fläche je Farbe mit Fuge, kein Feinschliff */
var fastL = [];
function drawFast() {
  var s = cam.s, x, y, i, j, c, L, v = sichtbar(s), g = Math.max(1, Math.round(s * 0.07)), w = s - g;
  bctx.setTransform(1, 0, 0, 1, 0, 0);
  bctx.clearRect(0, 0, boardC.width, boardC.height);
  bctx.setTransform(1, 0, 0, 1, -cam.x, -cam.y);
  malBg(bctx, s, cam.x, cam.y, boardC.width, boardC.height);
  for (c = 0; c < pal.length; c++) { if (!fastL[c]) fastL[c] = []; fastL[c].length = 0; }
  for (y = Math.max(0, v.y0 - 1); y <= Math.min(GH - 1, v.y1 - 1); y++)
    for (x = Math.max(0, v.x0 - 1), i = y * GW + x; x <= Math.min(GW - 1, v.x1 - 1); x++, i++) { c = grid[i]; if (c) fastL[mask[i] ? 0 : c].push(i); }
  for (c = 0; c < pal.length; c++) {
    L = fastL[c]; if (!L.length) continue;
    bctx.fillStyle = c ? pal[c].m : '#d5ba8b'; bctx.beginPath();
    for (j = 0; j < L.length; j++) { i = L[j]; bctx.rect(((i % GW) + 1) * s, (((i / GW) | 0) + 1) * s, w, w); }
    bctx.fill();
  }
  if (fence) {
    bctx.fillStyle = istMauer() ? '#8b8379' : '#a6683a'; bctx.beginPath();
    for (y = v.y0; y <= v.y1; y++) for (x = v.x0; x <= v.x1; x++) if (fence[y * RW + x]) bctx.rect(x * s, y * s, s, s);
    bctx.fill();
  }
}
/* welches Bild ein Feld bekommt: ?-Feld, oder (verbunden) die Form je nach gleichfarbigen Nachbarn */
function sameAt(i, j) { return grid[j] === grid[i] && !mask[j]; }
function frei(da, j) { return !da || !grid[j]; }
function qAt(i, j) { return !!mask[j] && !!grid[j]; }
function cellSpr(i) {
  var c = grid[i], x, m, rc, up, dn, lf, rt, k, sp, cv, q = !!mask[i], gl = q ? qAt : sameAt;
  if (q && !verbunden()) return qSpr;
  if (!q && (!verbunden() || !blockSprV[c])) return blockSpr[c];
  x = i % GW; m = 0; up = i >= GW; dn = i < GW * (GH - 1); lf = x > 0; rt = x < GW - 1;
  if (up && gl(i, i - GW)) m |= 1;
  if (rt && gl(i, i + 1)) m |= 2;
  if (dn && gl(i, i + GW)) m |= 4;
  if (lf && gl(i, i - 1)) m |= 8;
  /* runde Ecke nur, wo an der Ecke rundherum nichts liegt (leer oder Rand) – grenzt dort eine andere Farbe an,
     bliebe sonst eine kleine helle Kerbe zwischen den Farben stehen */
  rc = 0;
  if (frei(up, i - GW) && frei(lf, i - 1) && frei(up && lf, i - GW - 1)) rc |= 1;
  if (frei(up, i - GW) && frei(rt, i + 1) && frei(up && rt, i - GW + 1)) rc |= 2;
  if (frei(dn, i + GW) && frei(rt, i + 1) && frei(dn && rt, i + GW + 1)) rc |= 4;
  if (frei(dn, i + GW) && frei(lf, i - 1) && frei(dn && lf, i + GW - 1)) rc |= 8;
  /* 14.12. 3D-Mosaik: ist unter dem Stein frei (Bildrand oder gefressen)? Dann sieht man seine Vorderkante */
  var fd = S.stil === 'd' && frei(dn, i + GW) ? 1 : 0;
  k = m | (rc << 4) | (fd << 8); sp = q ? qSprV : blockSprV[c];
  if (!sp[k]) {
    cv = mkCanvas(S.s, S.s);
    if (S.stil === 'd') { if (q) TH.qblockD(cv.getContext('2d'), S.s, m, rc, fd); else TH.blockD(cv.getContext('2d'), S.s, pal[c], m, rc, fd); }
    else if (q) TH.qblockV(cv.getContext('2d'), S.s, m, rc); else TH.blockV(cv.getContext('2d'), S.s, pal[c], m, rc);
    sp[k] = cv;
  }
  return sp[k];
}
/* 14.12. 3D-Mosaik: Schatten in einem leeren Feld (1 = Stein darüber, 2 = links, 4 = schräg links oben) */
var lochSpr = [];
function lochAt(i) {
  var x = i % GW, k = 0;
  if (i >= GW && grid[i - GW]) k |= 1;
  if (x > 0 && grid[i - 1]) k |= 2;
  if (x > 0 && i >= GW && grid[i - GW - 1]) k |= 4;
  return k;
}
function malLoch(c, i, X, Y, s) {
  var k = lochAt(i), cv;
  if (!k || (!(k & 3) && s < 8)) return;
  cv = lochSpr[k];
  if (!cv || cv.width !== s) { cv = mkCanvas(s, s); TH.lochSchatten(cv.getContext('2d'), s, k); lochSpr[k] = cv; }
  c.drawImage(cv, X, Y);
}
function verbunden() { return S.stil === 'v' || S.stil === 'd'; }
function drawAntAt(x, y, ang, c, leg, carry, sc, lift) {
  var co = Math.cos(ang) * dpr * sc, si = Math.sin(ang) * dpr * sc, m;
  /* Nachtschicht 08.12.: lift = Freudenhüpfer (Pixel nach oben). Der Schatten bleibt am Boden und wird blasser, die Ameise
     hebt ab und wirkt dabei ein bisschen größer (näher dran). */
  lift = lift || 0;
  if (antShadow) {
    if (lift) fx.globalAlpha = Math.max(0.35, 1 - lift / 10);
    fx.setTransform(co, si, -si, co, (x + 1.5 * sc) * dpr, (y + 2.6 * sc) * dpr); fx.drawImage(antShadow, -AS / 2, -AS / 2, AS, AS);
    if (carry) { fx.fillStyle = 'rgba(60,35,15,.2)'; fx.fillRect(AS * 0.36, -AS * 0.19, AS * 0.4, AS * 0.38); }   /* Schatten des Klötzchens */
    fx.globalAlpha = 1;
  }
  if (lift) { m = 1 + lift / 45; co *= m; si *= m; }
  fx.setTransform(co, si, -si, co, x * dpr, (y - lift) * dpr);
  fx.drawImage(antSpr[c][((leg * 3) | 0) % 12], -AS / 2, -AS / 2, AS, AS);   /* 12 Laufbilder, gleiches Lauftempo wie vorher */
  /* Nachtschicht 08.12.: das Klötzchen wird vorne mit den Zangen getragen (wie bei echten Ameisen) – vorher lag es auf dem Hinterteil */
  if (carry) {
    m = AS * 0.44;
    /* 09.12.: trägt sie mehrere (große Bilder), liegen die Klötzchen als kleiner Haufen vor den Zangen */
    if (carry > 1) fx.drawImage(crumbSpr[c], AS * 0.33 + m * 0.42, -m * 1.02, m * 0.9, m * 0.9);
    if (carry > 2) fx.drawImage(crumbSpr[c], AS * 0.33 + m * 0.42, -m * 0.02 + m * 0.1, m * 0.9, m * 0.9);
    fx.drawImage(crumbSpr[c], AS * 0.33, -m * 0.5, m, m);
  }
}
function drawUfo() {
  var u = ufo, x = u.x, y = u.y, K = pal[u.c], T = TH.ufo, yb = by + RH * cell, g, i, on;
  fx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (u.beam > 0.01) {
    g = fx.createLinearGradient(0, y, 0, yb);
    g.addColorStop(0, rgba(K.rgb, 0.8 * u.beam)); g.addColorStop(1, rgba(K.rgb, 0.1 * u.beam));
    fx.fillStyle = g; fx.beginPath(); fx.moveTo(x - 13, y + 7); fx.lineTo(x + 13, y + 7); fx.lineTo(x + 80, yb); fx.lineTo(x - 80, yb); fx.closePath();
    if (T.add) fx.globalCompositeOperation = 'lighter';
    fx.fill(); fx.globalCompositeOperation = 'source-over';
    fx.fillStyle = 'rgba(255,255,255,' + (0.35 * u.beam) + ')';
    fx.beginPath(); fx.moveTo(x - 5, y + 7); fx.lineTo(x + 5, y + 7); fx.lineTo(x + 26, yb); fx.lineTo(x - 26, yb); fx.closePath(); fx.fill();
  }
  fx.save(); fx.translate(x, y); fx.rotate(u.tilt);
  /* Nachtschicht 08.12.: UFO plastischer – Glaskuppel mit Spiegelung (Pilot sitzt dahinter), Untertasse mit Metallglanz
     und dunkler Unterseite, leuchtende Lampen mit Lichthof, beim Saugen glüht die Öffnung unten in der Farbe */
  g = fx.createRadialGradient(-5, -10, 1, 0, -2, 16); g.addColorStop(0, 'rgba(235,250,255,.95)'); g.addColorStop(0.55, T.dome); g.addColorStop(1, 'rgba(70,140,185,.85)');
  fx.fillStyle = g; fx.beginPath(); fx.arc(0, -2, 15, PI, 0); fx.closePath(); fx.fill();
  fx.fillStyle = T.pilot; fx.beginPath(); fx.arc(0, -6, 5.5, 0, TAU); fx.fill();
  fx.fillStyle = 'rgba(255,255,255,.35)'; fx.beginPath(); fx.arc(-1.6, -8.4, 2.4, 0, TAU); fx.fill();
  fx.fillStyle = '#fff'; fx.beginPath(); fx.arc(-2.200, -7, 1.6, 0, TAU); fx.arc(2.200, -7, 1.6, 0, TAU); fx.fill();
  fx.fillStyle = '#111'; fx.beginPath(); fx.arc(-2, -7, 0.7, 0, TAU); fx.arc(2.400, -7, 0.7, 0, TAU); fx.fill();
  fx.strokeStyle = 'rgba(255,255,255,.85)'; fx.lineWidth = 1.6; fx.lineCap = 'round'; fx.beginPath(); fx.arc(0, -2, 11.5, PI * 1.12, PI * 1.42); fx.stroke();
  fx.strokeStyle = T.rim; fx.lineWidth = 1.5; fx.beginPath(); fx.arc(0, -2, 15, PI, 0); fx.stroke();
  /* Unterseite (dunkel), darüber die Untertasse */
  fx.fillStyle = '#5a1d17'; fx.beginPath(); fx.ellipse(0, 7, 22, 5, 0, 0, TAU); fx.fill();
  if (u.beam > 0.01) { fx.fillStyle = rgba(K.rgb, 0.9 * u.beam); fx.beginPath(); fx.ellipse(0, 9.5, 9, 2.4, 0, 0, TAU); fx.fill(); fx.fillStyle = 'rgba(255,255,255,' + (0.7 * u.beam) + ')'; fx.beginPath(); fx.ellipse(0, 9.2, 4.5, 1.2, 0, 0, TAU); fx.fill(); }
  g = fx.createLinearGradient(0, -6, 0, 12); g.addColorStop(0, '#fffaf0'); g.addColorStop(0.3, T.body1); g.addColorStop(0.62, T.body2); g.addColorStop(1, '#7a2219');
  fx.fillStyle = g; fx.beginPath(); fx.ellipse(0, 3, 34, 9.5, 0, 0, TAU); fx.fill();
  fx.strokeStyle = T.rim; fx.lineWidth = 2; fx.stroke();
  fx.fillStyle = 'rgba(255,255,255,.6)'; fx.beginPath(); fx.ellipse(-6, -1.6, 20, 1.8, -0.04, 0, TAU); fx.fill();
  for (i = 0; i < 5; i++) {
    on = (Math.floor(u.t * 9) + i) % 5 < 2;
    var lx = -22 + i * 11, ly = 4 + (i === 2 ? 2.5 : (i === 1 || i === 3 ? 1.6 : 0));
    if (on) { fx.fillStyle = 'rgba(255,225,110,.35)'; fx.beginPath(); fx.arc(lx, ly, 5.2, 0, TAU); fx.fill(); }
    fx.fillStyle = on ? T.light : T.lightOff;
    fx.beginPath(); fx.arc(lx, ly, 2.6, 0, TAU); fx.fill();
    if (on) { fx.fillStyle = '#fffbe0'; fx.beginPath(); fx.arc(lx - 0.7, ly - 0.8, 0.9, 0, TAU); fx.fill(); }
  }
  fx.restore();
}
function draw() {
  var i, a, p, f, al, co, si, sz, g;
  if (gest) {   /* 09.12.: es wird gerade gezoomt/verschoben → schnell malen, scharf erst danach (camSettle) */
    if (camDirty || boardDirty || dirty.length) { drawFast(); camDirty = false; boardDirty = false; dirty.length = 0; }
  }
  else if (boardDirty) { drawBoard(); boardDirty = false; dirty.length = 0; }
  else if (dirty.length) {
    var s0 = S.s, gi, gx, gy, nb, q, k0 = S.s0 / s0, VW = boardC.width, VH = boardC.height;
    bctx.setTransform(1, 0, 0, 1, -cam.x, -cam.y);
    /* verbunden: auch die Nachbarn neu malen (ihre Kante zur gefressenen Stelle ändert sich) – jedes Feld nur einmal */
    if (verbunden()) {
      if (!cellStamp || cellStamp.length !== grid.length) { cellStamp = new Uint32Array(grid.length); cellTick = 0; }
      cellTick++; nb = [];
      for (i = 0; i < dirty.length; i++) {
        gi = dirty[i]; gx = gi % GW; gy = (gi / GW) | 0;
        for (var dy2 = -1; dy2 <= 1; dy2++) for (var dx2 = -1; dx2 <= 1; dx2++) {
          if (gx + dx2 < 0 || gx + dx2 >= GW || gy + dy2 < 0 || gy + dy2 >= GH) continue;
          q = gi + dy2 * GW + dx2;
          if (cellStamp[q] !== cellTick) { cellStamp[q] = cellTick; nb.push(q); }
        }
      }
    } else nb = dirty;
    for (i = 0; i < nb.length; i++) {
      gi = nb[i]; gx = (gi % GW + 1) * s0; gy = (((gi / GW) | 0) + 1) * s0;
      if (gx + s0 <= cam.x || gy + s0 <= cam.y || gx >= cam.x + VW || gy >= cam.y + VH) continue;   /* nicht im Bild-Fenster */
      bctx.clearRect(gx, gy, s0, s0); bctx.drawImage(bgC, gx * k0, gy * k0, s0 * k0, s0 * k0, gx, gy, s0, s0);
      if (grid[gi]) { bctx.drawImage(cellSpr(gi), gx, gy); if (pfeil && pfeil[gi]) drawPfeil(bctx, gx, gy, s0, pfeil[gi] - 1); }
      else if (S.stil === 'd') malLoch(bctx, gi, gx, gy, s0);
      if (fence) { q = (((gi / GW) | 0) + 1) * RW + gi % GW + 1; if (fence[q]) drawFenceCell(q); }   /* Zaun liegt über dem Feld */
    }
    dirty.length = 0;
  }
  fx.setTransform(1, 0, 0, 1, 0, 0);
  fx.clearRect(0, 0, fxC.width, fxC.height);
  if (!antSpr.length) return;
  /* 09.12.: näher dran → Ameisen, Kisten und Spinnen nur im Bild-Fenster (und unten auf der Wiese zu den Plätzen) zeigen,
     nicht oben über den Knöpfen, wo der Rest des Bildes gedacht liegt */
  var zu = istNah();
  if (zu) {
    var yb = by0 * dpr + boardC.height;
    fx.save(); fx.beginPath(); fx.rect(bx0 * dpr, by0 * dpr, boardC.width, boardC.height);
    fx.rect(0, yb, fxC.width, Math.max(0, (fieldR.y + fieldR.h) * dpr - yb)); fx.clip();
  }
  if (tunnels.length || honigL.length || keys.length || fenceSegs.length) drawNeues(S.uhr || 0);   /* 09.12. Löcher, Honig, Schlüssel, Seil-Knoten */
  if (crates.length || spiders.length) drawObstacles();
  for (i = 0; i < idle.length; i++) {
    a = idle[i]; sz = 0.9;
    /* kommt klein aus dem Loch heraus bzw. wird beim Hineingehen kleiner */
    if (a.home || (a.age || 9) < 1.5) { co = a.x - hole.x; si = a.y - hole.y; sz = 0.9 * clamp(Math.sqrt(co * co + si * si) / 14, 0.32, 1); }
    drawAntAt(a.x, a.y, a.ang, 0, a.leg, false, sz);
  }
  for (i = 0; i < ants.length; i++) {
    a = ants[i];
    if (tunnels.length && imTunnel(a)) continue;   /* 09.12. 🕳️ gerade unter der Erde */
    /* kommt klein aus der Kachel heraus, wird am Loch kleiner und taucht ab */
    var sc = a.age < 0.13 ? 0.35 + a.age * 5 : 1, ex, ey;
    if (a.ph === 1 && a.seg >= a.n - 2) { ex = (a.P[(a.n - 1) * 2] - a.x) * cell; ey = (a.P[(a.n - 1) * 2 + 1] - a.y) * cell; sc = Math.min(sc, clamp(Math.sqrt(ex * ex + ey * ey) / 16, 0.3, 1)); }
    /* Nachtschicht 08.12.: echte Ameisen laufen nicht wie auf Schienen – leichtes Pendeln quer zur Laufrichtung
       und ein kleines Hin-und-her des Kopfes, im Takt der Beine (je Ameise etwas versetzt) */
    if (a.wp === undefined) a.wp = Math.random() * TAU;
    ex = Math.sin(a.leg * 0.55 + a.wp) * 0.8 * sc; ey = Math.sin(a.leg * 0.55 + a.wp + 1.2) * 0.12;
    drawAntAt(bx + a.x * cell - Math.sin(a.ang) * ex, by + a.y * cell + Math.cos(a.ang) * ex, a.ang + ey, a.c, a.leg, a.carry, sc,
      a.hop > 0 && a.hop <= 0.42 ? Math.sin((1 - a.hop / 0.42) * PI) * 6.5 * sc : 0);
  }
  if (zu) fx.restore();
  for (i = 0; i < parts.length; i++) {
    p = parts[i]; f = p.t / p.life;
    if (p.k === 'suck') {
      if (p.t < 0) { fx.setTransform(dpr, 0, 0, dpr, 0, 0); fx.globalAlpha = 1; fx.drawImage(blockSpr[p.c], p.x0 - p.s / 2, p.y0 - p.s / 2, p.s, p.s); continue; }
      sz = p.s * (1 - f * 0.65); co = Math.cos(p.r) * dpr; si = Math.sin(p.r) * dpr;
      fx.setTransform(co, si, -si, co, p.x * dpr, p.y * dpr); fx.globalAlpha = 1;
      fx.drawImage(blockSpr[p.c], -sz / 2, -sz / 2, sz, sz);
    } else if (p.k === 'deb') {
      co = Math.cos(p.r) * dpr; si = Math.sin(p.r) * dpr;
      fx.setTransform(co, si, -si, co, p.x * dpr, p.y * dpr); fx.globalAlpha = f > 0.7 ? (1 - f) / 0.3 : 1;
      fx.drawImage(blockSpr[p.c], -p.s / 2, -p.s / 2, p.s, p.s);
    } else if (p.k === 'conf' || p.k === 'chip') {
      co = Math.cos(p.r) * dpr; si = Math.sin(p.r) * dpr;
      fx.setTransform(co, si, -si, co, p.x * dpr, p.y * dpr); fx.globalAlpha = f > 0.8 ? (1 - f) / 0.2 : 1;
      fx.fillStyle = p.col; fx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
    } else if (p.k === 'ham') {
      if (p.t < 0) continue;
      al = 0.55 - 1.5 * Math.sin(Math.min(1, f / 0.5) * PI / 2) + (f > 0.5 ? (f - 0.5) * 1.4 : 0);
      co = Math.cos(al) * dpr; si = Math.sin(al) * dpr;
      fx.setTransform(co, si, -si, co, p.x * dpr, p.y * dpr); fx.globalAlpha = f > 0.8 ? (1 - f) / 0.2 : 1;
      fx.fillStyle = '#8a5230'; fx.fillRect(-p.s * 0.07, -p.s, p.s * 0.14, p.s);
      fx.fillStyle = '#6f7a86'; fx.fillRect(-p.s * 0.32, -p.s * 1.14, p.s * 0.64, p.s * 0.32);
      fx.fillStyle = 'rgba(255,255,255,.45)'; fx.fillRect(-p.s * 0.32, -p.s * 1.14, p.s * 0.64, p.s * 0.08);
    } else if (p.k === 'wzb' || p.k === 'kaefer') {   /* 14.12. Werkzeug-Würfel: Käfer fliegt ein, Hammer schwingt, Besen fegt */
      if (p.t < 0) continue;
      var wi = wzBild(p.k === 'kaefer' ? 'kaefer' : p.img), wx, wy, wr, ws = p.s;
      if (!wi.complete || !wi.naturalWidth) continue;
      fx.setTransform(dpr, 0, 0, dpr, 0, 0); fx.save();
      if (p.k === 'kaefer') {
        var e3 = f < 0.5 ? 2 * f * f : 1 - 2 * (1 - f) * (1 - f), hb = Math.min(130, Math.abs(p.y1 - p.y0) * 0.45 + 50), fl = 0.55 + 0.45 * Math.abs(Math.sin(p.t * 60));
        wx = p.x0 + (p.x1 - p.x0) * e3; wy = p.y0 + (p.y1 - p.y0) * e3 - Math.sin(e3 * PI) * hb;
        wr = Math.atan2(p.y1 - p.y0 - Math.cos(e3 * PI) * PI * hb, p.x1 - p.x0) + PI / 2; ws = p.s * (1 - 0.2 * f);
        fx.globalAlpha = 1; fx.translate(wx, wy); fx.rotate(wr);
        fx.fillStyle = 'rgba(40,20,0,.22)'; fx.beginPath(); fx.ellipse(ws * 0.08, ws * 0.42, ws * 0.42, ws * 0.14, 0, 0, TAU); fx.fill();
        fx.fillStyle = 'rgba(235,245,255,.6)'; fx.beginPath(); fx.ellipse(-ws * 0.32, ws * 0.02, ws * 0.34 * fl, ws * 0.15, -0.5, 0, TAU); fx.fill();
        fx.beginPath(); fx.ellipse(ws * 0.32, ws * 0.02, ws * 0.34 * fl, ws * 0.15, 0.5, 0, TAU); fx.fill();
        fx.drawImage(wi, -ws / 2, -ws / 2, ws, ws);
      } else if (p.schwung === 1) {
        var eh = Math.min(1, f / 0.45); wr = 0.5 - 1.7 * (1 - (1 - eh) * (1 - eh)) + (f > 0.45 ? (f - 0.45) * 0.5 : 0);
        fx.globalAlpha = f > 0.75 ? (1 - f) / 0.25 : 1; fx.translate(p.x, p.y); fx.rotate(wr); fx.drawImage(wi, -ws * 0.33, -ws * 0.86, ws, ws);
      } else if (p.schwung === 2) {
        fx.globalAlpha = f > 0.75 ? (1 - f) / 0.25 : 1; fx.translate(p.x + Math.sin(f * PI * 2) * ws * 0.4, p.y); fx.rotate(Math.sin(f * PI * 3) * 0.45);
        fx.drawImage(wi, -ws * 0.5, -ws * 0.75, ws, ws);
      } else {
        fx.globalAlpha = 1 - f; fx.translate(p.x + f * 70, p.y - f * f * 160); fx.rotate(0.5); fx.drawImage(wi, -ws / 2, -ws / 2, ws, ws);
      }
      fx.restore();
    } else if (p.k === 'spi') {
      fx.setTransform(dpr, 0, 0, dpr, 0, 0); fx.globalAlpha = f > 0.6 ? (1 - f) / 0.4 : 1;
      drawSpider(p.x + p.a * f * 150, p.y - f * 70 + Math.sin(p.t * 30) * 2, p.s, p.t * 30);
    } else {
      if (p.t < 0) continue;
      fx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (p.k === 'puff') {   /* weicher Rauch-/Staubwölkchen-Rand statt harter Scheibe */
        sz = p.s * (0.6 + f); g = fx.createRadialGradient(p.x - sz * 0.25, p.y - sz * 0.3, sz * 0.1, p.x, p.y, sz);
        g.addColorStop(0, p.col); g.addColorStop(0.6, p.col); g.addColorStop(1, 'rgba(255,255,255,0)');
        fx.globalAlpha = (1 - f) * 0.85; fx.fillStyle = g; fx.beginPath(); fx.arc(p.x, p.y, sz, 0, TAU); fx.fill();
      }
      else if (p.k === 'bild') {   /* das fertige Bild blendet ein, dann läuft ein Glanz-Streifen schräg darüber */
        var bw2 = RW * cell, bh2 = RH * cell, e2 = (p.t - 0.55) / 0.85, gx0;
        fx.globalAlpha = Math.min(1, p.t / 0.6); fx.drawImage(p.cv, bx, by, bw2, bh2);
        if (e2 > 0 && e2 < 1) {
          fx.save(); fx.beginPath(); fx.rect(bx, by, bw2, bh2); fx.clip();
          gx0 = bx - bw2 * 0.35 + e2 * bw2 * 1.7;
          g = fx.createLinearGradient(gx0 - bw2 * 0.16, by, gx0 + bw2 * 0.16, by + bh2 * 0.35);
          g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
          fx.globalAlpha = 1; fx.fillStyle = g; fx.fillRect(bx, by, bw2, bh2); fx.restore();
        }
      }
      else if (p.k === 'feuer') {   /* Feuerball: innen fast weiß, dann gelb, orange, rot, außen weich */
        sz = p.s * (0.3 + 0.9 * (1 - (1 - f) * (1 - f))); g = fx.createRadialGradient(p.x, p.y, 0, p.x, p.y, sz);
        g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.25, 'rgba(255,214,90,.95)'); g.addColorStop(0.55, 'rgba(255,128,40,.8)'); g.addColorStop(0.8, 'rgba(200,50,30,.45)'); g.addColorStop(1, 'rgba(120,30,20,0)');
        fx.globalAlpha = 1 - f * f; fx.fillStyle = g; fx.beginPath(); fx.arc(p.x, p.y, sz, 0, TAU); fx.fill();
      }
      else if (p.k === 'funke') {   /* Funke mit kurzem Leuchtschweif */
        fx.globalAlpha = 1 - f; fx.lineCap = 'round'; fx.strokeStyle = f < 0.4 ? '#fff3b0' : (f < 0.7 ? '#ffc23a' : '#ff7a2a');
        fx.lineWidth = 2.2 * (1 - f) + 0.6; fx.beginPath(); fx.moveTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); fx.lineTo(p.x, p.y); fx.stroke();
      }
      else if (p.k === 'wort') {   /* Lob-Schriftzug: springt auf, steigt langsam, verblasst */
        sz = f < 0.14 ? 0.55 + f / 0.14 * 0.6 : (f < 0.24 ? 1.15 - (f - 0.14) / 0.1 * 0.15 : 1);
        fx.globalAlpha = f > 0.7 ? (1 - f) / 0.3 : 1;
        fx.save(); fx.translate(p.x, p.y - f * 34); fx.scale(sz, sz); fx.rotate(-0.06);
        fx.font = '900 20px ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif'; fx.textAlign = 'center'; fx.textBaseline = 'middle';
        fx.lineJoin = 'round'; fx.lineWidth = 6; fx.strokeStyle = '#5a3420'; fx.strokeText(p.txt, 0, 1.5);
        g = fx.createLinearGradient(0, -10, 0, 10); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.55, '#ffd84a'); g.addColorStop(1, '#ff9f1c');
        fx.fillStyle = g; fx.fillText(p.txt, 0, 0); fx.restore();
      }
      else if (p.k === 'ring') { fx.globalAlpha = 1 - f; fx.strokeStyle = p.col; fx.lineWidth = 4 * (1 - f) + 1; fx.beginPath(); fx.arc(p.x, p.y, p.s * (0.25 + 0.75 * f), 0, TAU); fx.stroke(); }
      else if (p.k === 'flash') { fx.globalAlpha = 1 - f; fx.fillStyle = '#fff'; fx.beginPath(); fx.arc(p.x, p.y, p.s * (0.5 + 0.5 * f), 0, TAU); fx.fill(); }
      else if (p.k === 'spark') {   /* Funkel-Stern: geht auf, dreht sich ein wenig, geht wieder zu */
        sz = p.s * Math.sin(f * PI); fx.globalAlpha = 1; fx.save(); fx.translate(p.x, p.y); fx.rotate(p.r + f * 1.2);
        fx.fillStyle = 'rgba(255,255,255,' + (0.4 * Math.sin(f * PI)).toFixed(3) + ')'; fx.beginPath(); fx.arc(0, 0, sz * 0.85, 0, TAU); fx.fill();
        fx.fillStyle = p.col; fx.beginPath(); fx.moveTo(0, -sz); fx.quadraticCurveTo(0, 0, sz, 0); fx.quadraticCurveTo(0, 0, 0, sz); fx.quadraticCurveTo(0, 0, -sz, 0); fx.quadraticCurveTo(0, 0, 0, -sz); fx.fill();
        fx.restore();
      }
      else if (p.k === 'bomb') {
        /* Nachtschicht 08.12.: Bombe plastisch – Schatten auf dem Bild (wird beim Herunterfallen dunkler), Eisenkugel mit Glanz,
           Metallkappe, gebogene Zündschnur und ein Funke mit Lichthof (vorher flache schwarze Scheibe mit Strich) */
        sz = p.s * (0.4 + 0.9 * f); fx.globalAlpha = 1;
        fx.fillStyle = 'rgba(40,25,10,' + (0.12 + 0.2 * f).toFixed(3) + ')'; fx.beginPath(); fx.ellipse(p.x + sz * 0.2, p.y + sz * 1.05, sz * 0.85, sz * 0.26, 0, 0, TAU); fx.fill();
        g = fx.createRadialGradient(p.x - sz * 0.35, p.y - sz * 0.4, sz * 0.05, p.x, p.y, sz);
        g.addColorStop(0, '#9097a8'); g.addColorStop(0.28, '#474c5a'); g.addColorStop(0.75, '#1a1b22'); g.addColorStop(1, '#0a0a0e');
        fx.fillStyle = g; fx.beginPath(); fx.arc(p.x, p.y, sz, 0, TAU); fx.fill();
        fx.fillStyle = 'rgba(255,255,255,.55)'; fx.beginPath(); fx.ellipse(p.x - sz * 0.38, p.y - sz * 0.42, sz * 0.2, sz * 0.11, -0.7, 0, TAU); fx.fill();
        fx.save(); fx.translate(p.x + sz * 0.62, p.y - sz * 0.62); fx.rotate(PI / 4);
        g = fx.createLinearGradient(-sz * 0.26, 0, sz * 0.26, 0); g.addColorStop(0, '#555a66'); g.addColorStop(0.45, '#d0d5de'); g.addColorStop(1, '#454954');
        fx.fillStyle = g; fx.fillRect(-sz * 0.26, -sz * 0.22, sz * 0.52, sz * 0.3); fx.restore();
        var zx0 = p.x + sz * 0.74, zy0 = p.y - sz * 0.74, zx1 = p.x + sz * 1.22, zy1 = p.y - sz * 1.32, lw = Math.max(1.2, sz * 0.2);
        fx.lineCap = 'round'; fx.strokeStyle = '#4a3214'; fx.lineWidth = lw * 1.7;
        fx.beginPath(); fx.moveTo(zx0, zy0); fx.quadraticCurveTo(p.x + sz * 1.3, p.y - sz * 0.78, zx1, zy1); fx.stroke();
        fx.strokeStyle = '#d2ad72'; fx.lineWidth = lw; fx.stroke();
        var gr = Math.max(4, sz * 0.55) * (1 + 0.25 * (Math.floor(p.t * 40) % 2));
        g = fx.createRadialGradient(zx1, zy1, 0, zx1, zy1, gr); g.addColorStop(0, 'rgba(255,252,225,1)'); g.addColorStop(0.3, 'rgba(255,212,80,.95)'); g.addColorStop(1, 'rgba(255,110,40,0)');
        fx.fillStyle = g; fx.beginPath(); fx.arc(zx1, zy1, gr, 0, TAU); fx.fill();
      }
    }
  }
  fx.globalAlpha = 1;
  if (ufo) drawUfo();
}
/* ---- Schleife: läuft nur, wenn das Spiel sichtbar und eingehängt ist ---- */
function attached() { return !!(document.documentElement && document.documentElement.contains(root)); }
/* Akku-Schonung (12.12.2026): ruhig 30 Bilder pro Sekunde; flüssige 60 nur, solange der Finger auf dem Spiel ist
   (Ziehen, Verschieben, Zoomen). Man sieht keinen Unterschied, aber das Handy hat nur die halbe Arbeit und bleibt kühl. */
var akkuT = 0, akkuFinger = -1e9;
function akkuTipp() { akkuFinger = window.performance.now(); }
['pointerdown', 'pointermove', 'wheel'].forEach(function (n) { root.addEventListener(n, akkuTipp, { capture: true, passive: true }); });
function akkuRuhe(ts) {
  var fps = ts - akkuFinger < 1500 ? 60 : 30;
  if (akkuT && ts - akkuT < 1000 / fps - 4) return true;
  akkuT = ts; return false;
}
function frame(ts) {
  if (dead || paused || document.hidden || !attached()) { running = false; return; }
  raf = window.requestAnimationFrame(frame);
  if (akkuRuhe(ts)) return;
  var dt = Math.min(0.05, (ts - last) / 1000); last = ts;
  if (!(dt > 0)) return;
  if (!S.s) { layout(); if (!S.s) return; }
  update(dt); draw();
}
function startLoop() {
  if (dead || paused || running || document.hidden || !attached()) return;
  running = true; last = window.performance.now();
  raf = window.requestAnimationFrame(frame);
}
function stopLoop() { if (running) { window.cancelAnimationFrame(raf); running = false; } }
function relayout() { if (dead) return; posDirty = true; layout(); startLoop(); }
function onVis() { if (document.hidden) stopLoop(); else relayout(); }

/* ---- Startbildschirm (12.12.2026): gemeinsamer Baukasten im Wiesen-Look; das Spiel liegt bewegt dahinter ---- */
var startBild = null, startSperre = !!window.SpielStartbild && !(opts && opts.ohneStartbild);
var AMEISE_SVG = '<svg viewBox="0 0 150 140" aria-hidden="true"><defs><radialGradient id="agBauch" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#b8543a"/><stop offset=".55" stop-color="#7a2a16"/><stop offset="1" stop-color="#3e1208"/></radialGradient></defs><ellipse cx="76" cy="121" rx="58" ry="7" fill="rgba(0,0,0,.22)"/><g fill="none" stroke="#2e0e06" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"><path d="M70 92l-12 12-4 14"/><path d="M78 95l-2 12 2 11"/><path d="M86 92l12 11 6 14"/><path d="M66 90l-18 8-8 16" opacity=".55"/><path d="M90 90l18 8 10 16" opacity=".55"/></g><ellipse cx="44" cy="84" rx="28" ry="22" fill="url(#agBauch)" stroke="#2e0e06" stroke-width="2.6"/><path d="M34 64q-6 20 2 40M48 62q-6 22 2 44" fill="none" stroke="#2e0e06" stroke-width="1.8" opacity=".35"/><ellipse cx="78" cy="86" rx="13" ry="11" fill="url(#agBauch)" stroke="#2e0e06" stroke-width="2.4"/><g transform="rotate(-8 46 54)"><rect x="30" y="38" width="32" height="32" rx="4" fill="#fff" stroke="#2e0e06" stroke-width="2.6"/><rect x="33" y="41" width="13" height="13" rx="2" fill="#ff5d8f"/><rect x="46" y="41" width="13" height="13" rx="2" fill="#ffd166"/><rect x="33" y="54" width="13" height="13" rx="2" fill="#4cc9f0"/><rect x="46" y="54" width="13" height="13" rx="2" fill="#06d6a0"/><path d="M36 44h6" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/></g><circle cx="106" cy="68" r="23" fill="url(#agBauch)" stroke="#2e0e06" stroke-width="2.6"/><g fill="none" stroke="#2e0e06" stroke-width="3" stroke-linecap="round"><path d="M96 48q-6-8-14-6"/><path d="M116 48q6-8 14-5"/></g><circle cx="81" cy="42" r="3.6" fill="#ff7a1a" stroke="#2e0e06" stroke-width="1.6"/><circle cx="131" cy="43" r="3.6" fill="#ff7a1a" stroke="#2e0e06" stroke-width="1.6"/><circle cx="97" cy="65" r="7.4" fill="#fff" stroke="#2e0e06" stroke-width="2"/><circle cx="115" cy="65" r="7.4" fill="#fff" stroke="#2e0e06" stroke-width="2"/><circle cx="98.5" cy="66" r="3.8" fill="#1a0602"/><circle cx="116.5" cy="66" r="3.8" fill="#1a0602"/><circle cx="99.8" cy="64.4" r="1.3" fill="#fff"/><circle cx="117.8" cy="64.4" r="1.3" fill="#fff"/><path d="M99 79q7 6 14 0" fill="none" stroke="#1a0602" stroke-width="2.6" stroke-linecap="round"/><circle cx="91" cy="77" r="3.4" fill="#ff8a7a" opacity=".5"/><circle cx="121" cy="77" r="3.4" fill="#ff8a7a" opacity=".5"/></svg>';
function zeigeStartbild() {
  if (!startSperre || startBild || dead) { startSperre = false; return; }
  var cur = nearSpeed(S.speed), nm = S.motiv && S.motiv.name ? String(S.motiv.name) : '';
  root.classList.add('ag-imstart');
  startBild = window.SpielStartbild.zeige(root, {
    hintergrund: 'demo', z: 30, klasse: 'sb-ameisen', css: START_CSS,
    /* 14.12. Optik „Glas & Gold“: tiefes Königsblau statt Wiesengrün, goldener Schein, smaragdgrüner Spielen-Knopf */
    welt: { a: '#4a3596', b: '#1a1236', c: '#ffd36e', h: '#fff1c4', g: ['#ffe680', '#ffae1b'], l: ['#62de82', '#25a654', '#146b33'] },
    titel: 'Festín de|Hormigas'.split('|'), titelGroesse: [56, 60],
    figurHtml: AMEISE_SVG,
    unter: 'Las hormigas se comen la imagen color a color. ¡Ayúdalas!',
    pillen: [{ sym: '⛳', wert: 'Nivel ' + store.max, titel: 'Hasta aquí has llegado' }],
    haupt: { text: S.moves > 0 && !S.won ? 'Seguir jugando' : 'Jugar', unter: 'Nivel ' + S.level + (nm ? ' · ' + nm : '') },
    kacheln: [
      { sym: '🎚️', text: 'Elegir nivel', unter: 'Niveles sin fin', fn: function () { showLevels(false); }, farbe: ['#b39dff', '#6a4de0', '#3a2296'], titel: 'Elige otro nivel' },
      { sym: '📷', text: 'Rompecabezas', unter: 'con tu propia foto', fn: function () { showFotos(false); }, farbe: ['#ffd166', '#f0a81a', '#8a5a00'], titel: 'Haz un rompecabezas con tu propia foto' },
      { sym: cur.e, text: 'Velocidad', unter: cur.n, fn: function () { showTempo(false); }, farbe: ['#7ae6dc', '#1fb3a6', '#0d6b63'], titel: 'La velocidad de las hormigas' },
      { sym: '❓', text: 'Cómo se juega', unter: 'en pocas palabras', fn: function () { showHilfe(); }, farbe: ['#ff9c94', '#e0453d', '#8a1f1a'], titel: 'Cómo se juega a Festín de Hormigas' }
    ],
    beimZu: function () {
      startBild = null; startSperre = false; root.classList.remove('ag-imstart');
      if (dead) return;
      relayout();
      if (ovEl.hidden && !S.moves) { levelBanner(); showTips(); }   /* Auftakt und „Neu in diesem Level“ erst jetzt, damit man sie auch sieht */
    }
  });
  startSperre = false;
}
/* 12.12.: Zurück und 🏠 im Spiel führen zum Startbildschirm – dort weiterspielen oder etwas anderes wählen (sein Wunsch) */
function startDa() { return !!window.SpielStartbild && !(opts && opts.ohneStartbild); }
function zumStart() {
  if (dead || startBild || !startDa()) return false;
  if (S.mode) setMode(null);
  if (!ovEl.hidden && S.ov !== 'win') hideOv();
  startSperre = true; zeigeStartbild(); return !!startBild;
}
var START_CSS = '' +
  /* das Spiel dahinter: nur das Bild bleibt sichtbar, alles Bedienbare wartet */
  '.ag-imstart .ag-top,.ag-imstart .ag-field,.ag-imstart .ag-slots,.ag-imstart .ag-queues,.ag-imstart .ag-jokers,.ag-imstart .ag-lvban,.ag-imstart .ag-ov,.ag-imstart .ag-toast,.ag-imstart .ag-hard{visibility:hidden}' +
  /* 14.12. Optik „Glas & Gold“: Kacheln aus getöntem Glas mit weißem Rand, das Symbol sitzt auf einer farbigen Juwel-Plakette */
  '.sb-ameisen .sb-kachel{border-radius:20px;border:1px solid rgba(255,255,255,.42);background:linear-gradient(rgba(255,255,255,.24),rgba(255,255,255,.05) 55%,rgba(255,255,255,.09)),rgba(18,10,38,.46);' +
    'box-shadow:inset 0 1px 0 rgba(255,255,255,.55),0 3px 0 rgba(10,5,25,.45),0 10px 18px rgba(0,0,0,.32)}' +
  '.sb-ameisen .sb-kachel:active{box-shadow:inset 0 1px 0 rgba(255,255,255,.55),0 1px 0 rgba(10,5,25,.45)}' +
  '.sb-ameisen .sb-kachel::before{left:6px;right:6px;border-radius:16px 16px 40% 40%/16px 16px 10px 10px;background:linear-gradient(rgba(255,255,255,.2),rgba(255,255,255,0))}' +
  '.sb-ameisen .sb-ks{border-radius:50%;background:radial-gradient(circle at 36% 28%,rgba(255,255,255,.75) 0,rgba(255,255,255,0) 38%),linear-gradient(var(--k1),var(--k2));' +
    'border:1.5px solid rgba(255,255,255,.8);box-shadow:inset 0 -3px 4px rgba(0,0,0,.2),0 3px 0 var(--k3),0 5px 8px rgba(0,0,0,.3)}' +
  '.sb-ameisen .sb-los{border:1px solid rgba(255,255,255,.5)}' +
  '.sb-ameisen .sb-figur svg{width:160px;height:149px}' +
  '.sb-ameisen .sb-maskott{width:160px;height:150px}' +
  '.sb-kurz.sb-ameisen .sb-figur svg{width:118px;height:110px}' +
  '.sb-kurz.sb-ameisen .sb-maskott{width:118px;height:112px}' +
  '.sb-quer.sb-ameisen .sb-figur svg{width:80px;height:75px}' +
  '.sb-quer.sb-ameisen .sb-maskott{width:84px;height:78px}';

/* ---- Start ---- */
var ro = null;
if (window.ResizeObserver) { ro = new window.ResizeObserver(relayout); ro.observe(root); }
else window.addEventListener('resize', relayout);
document.addEventListener('visibilitychange', onVis);
startLevel(store.level || 1);
startLoop();
zeigeStartbild();
return {
  destroy: function () {
    var i;
    if (dead) return;
    if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); }
    dead = true; stopLoop(); window.cancelAnimationFrame(raf);
    for (i = 0; i < timers.length; i++) clearTimeout(timers[i]);
    timers.length = 0; clearTimeout(toastT);
    if (ro) { ro.disconnect(); ro = null; } else window.removeEventListener('resize', relayout);
    document.removeEventListener('visibilitychange', onVis);
    root.removeEventListener('click', onClick); root.removeEventListener('input', onRange); root.removeEventListener('change', onRange);
    queuesEl.removeEventListener('pointerdown', onTile); boardC.removeEventListener('pointerdown', onBoardDown);
    boardC.removeEventListener('pointermove', onBoardMove); boardC.removeEventListener('pointerup', onBoardUp);
    boardC.removeEventListener('pointercancel', onBoardUp); boardC.removeEventListener('wheel', onWheel);
    if (ac) { try { if (ac.close) ac.close(); } catch (e) {} ac = null; }
    ants.length = 0; parts.length = 0; idle.length = 0; ufo = null;
    if (root.parentNode) root.parentNode.removeChild(root);
  },
  /* true = gerade nicht ungefragt wegschalten: Karte offen, Joker wird gezielt oder Level ist angefangen */
  busy: function () {
    if (dead) return false;
    if (S.mode) return true;
    if (!ovEl.hidden && S.ov !== 'win') return true;
    return S.moves > 0 && !S.won;
  },
  /* Zurück-Taste: schließt das Oberste und meldet true; sonst false */
  zumStart: zumStart,
  back: function () {
    if (dead) return false;
    if (startBild) return false;   /* Startbildschirm: die Seite darf gehen */
    if (S.mode) { setMode(null); return true; }
    if (!ovEl.hidden && S.ov === 'hilfe') { showMehr(false); return true; }   /* aus „So geht's“ zurück zu „Mehr“ */
    if (!ovEl.hidden && S.ov === 'foto2' && FZ) { showZuschnitt(); return true; }   /* 09.12. 📷 Schritt zurück */
    if (!ovEl.hidden && S.ov === 'foto1') { fotoZu(); showFotos(false); return true; }
    if (!ovEl.hidden && S.ov !== 'win') { hideOv(); return true; }
    return zumStart();
  },
  pause: function () { paused = true; stopLoop(); },
  resume: function () { if (dead) return; paused = false; relayout(); }
};

  }
  window.AmeisenSpiel = { start: start };
})();
})();
