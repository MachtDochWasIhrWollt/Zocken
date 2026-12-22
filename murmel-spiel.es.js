// Spiele-Ecke – Murmel-Duell: Schiebe die Kugeln des Gegners vom Sechseck-Brett – klassisch schwarz-weiß in 3D.
// Zehn Gegner, Murmel-Reise mit 40 Missionen, Murmel-Schule mit Gegner-Blick, Tagesduell und Zu zweit. Klänge selbst erzeugt.
// 3D-Bild mit three.js (eigene Datei loch-three.js). Alles bleibt auf dem Gerät (Eintrag „spiele-ecke-murmel“ im Speicher), nichts geht ins Internet.
/* ⚫⚪ Murmel-Duell – Teil 1: Regeln und Computer-Gegner (21.12.2026)
   Sechseck-Brett mit 61 Mulden, je 14 Kugeln. Man schiebt 1 bis 3 eigene Kugeln in einer Reihe – längs (in Linie) oder
   seitlich (breit). In Linie darf man in der Überzahl schieben: 2 gegen 1, 3 gegen 1, 3 gegen 2. Wer zuerst 6 Kugeln
   des Gegners über den Rand schiebt, gewinnt. Für Missionen gibt es Löcher im Brett (wer hineingeschoben wird, ist raus),
   Steine (unbeweglich, sperren), Königskugeln (fällt sie, ist das Spiel verloren) und Zuglimits.
   Felder: 0 leer, 1/2 Kugel von Seite 1/2, 3 Stein, +4 = Königskugel (5/6). Farbe einer Mulde = Wert & 3. */
(function () {
'use strict';
var MD = window.MurmelDuell = window.MurmelDuell || {};

var R = 4, N = 0;
var Q = [], RR = [], IDX = {};
var D = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];   // 0 rechts, 1 rechts oben, 2 links oben, 3 links, 4 links unten, 5 rechts unten
(function () {
  for (var r = -R; r <= R; r++) for (var q = Math.max(-R, -R - r); q <= Math.min(R, R - r); q++) { IDX[q + ',' + r] = N; Q.push(q); RR.push(r); N++; }
})();
function idx(q, r) { var i = IDX[q + ',' + r]; return i === undefined ? -1 : i; }
var NB = new Int8Array(N * 6);
var DIST = new Int8Array(N);
for (var i = 0; i < N; i++) {
  for (var d = 0; d < 6; d++) NB[i * 6 + d] = idx(Q[i] + D[d][0], RR[i] + D[d][1]);
  DIST[i] = Math.max(Math.abs(Q[i]), Math.abs(RR[i]), Math.abs(-Q[i] - RR[i]));
}

/* ───── Aufstellungen: 9 Reihen von oben (Gegner, Seite 2) nach unten (du, Seite 1); A = Seite 1, B = Seite 2 ───── */
var AUFST = {
  klassisch: { name: 'Clásico', reihen: ['BBBBB', 'BBBBBB', '..BBB..', '........', '.........', '........', '..AAA..', 'AAAAAA', 'AAAAA'] },
  belgisch: { name: 'Margarita belga', reihen: ['AA.BB', 'AAABBB', '.AA.BB.', '........', '.........', '........', '.BB.AA.', 'BBBAAA', 'BB.AA'] },
  deutsch: { name: 'Margarita alemana', reihen: ['.....', 'AA..BB', 'AAA.BBB', '.AA..BB.', '.........', '.BB..AA.', 'BBB.AAA', 'BB..AA', '.....'] },
  mauer: { name: 'Dos muros', reihen: ['.....', 'BBBBBB', '.BBBBBB', '..B..B..', '.........', '..A..A..', '.AAAAAA', 'AAAAAA', '.....'] },
  keil: { name: 'La cuña', reihen: ['BBBBB', '.BBBB.', '..BBB..', '...BB...', '.........', '...AA...', '..AAA..', '.AAAA.', 'AAAAA'] },
  ringe: { name: 'Dos anillos', reihen: ['.BBB.', '.B.BB.', 'BB.BBB.', '..BBB...', '.........', '...AAA..', '.AAA.AA', '.AA.A.', '.AAA.'] },
  flanke: { name: 'Flancos', reihen: ['BB.BB', 'BB..BB', 'BB...BB', 'B......B', '.........', 'A......A', 'AA...AA', 'AA..AA', 'AA.AA'] },
  sterne: { name: 'Constelación', reihen: ['..B..', '.BBBB.', 'B.BBB.B', '.BB..BB.', '.........', '.AA..AA.', 'A.AAA.A', '.AAAA.', '..A..'] }
};
/* Brett-Formen für Missionen: Löcher (L) und Steine (S) als Liste [q, r]; immer punktsymmetrisch ergänzt */
function sym(l) { var o = [], s = {}; l.forEach(function (p) { [[p[0], p[1]], [-p[0], -p[1]]].forEach(function (x) { var k = x[0] + ',' + x[1]; if (!s[k]) { s[k] = 1; o.push(x); } }); }); return o; }
var FORMEN = {
  voll: { name: 'Tablero completo', L: [], S: [] },
  mitte: { name: 'Agujero en el centro', L: [[0, 0]], S: [] },
  drei: { name: 'Tres agujeros', L: sym([[0, 0], [2, -1], [-2, 1]]), S: [] },
  inseln: { name: 'Islas de piedra', L: [], S: sym([[0, 0], [2, -2], [-2, 0]]) },
  graben: { name: 'La zanja', L: sym([[-1, 0], [1, 0]]), S: sym([[-3, 0], [3, 0]]) },
  kranz: { name: 'Corona de piedras', L: [], S: sym([[1, 0], [0, 1], [-1, 1]]) },
  pfeiler: { name: 'Pilares', L: sym([[0, 0]]), S: sym([[2, 0], [-2, 2], [0, -2]]) },
  krater: { name: 'Cráter', L: sym([[0, 0], [1, 0], [0, 1], [-1, 1]]), S: [] }
};

/* Startbrett bauen: aufst (Name), form (Name), opt.koenig = true → je eine Königskugel in der Mitte der hinteren Reihen */
function neu(aufst, form, opt) {
  opt = opt || {};
  var b = { f: new Int8Array(N), loch: new Uint8Array(N), aus: [0, 0, 0], kweg: [0, 0, 0], ziel: opt.ziel || 6, dran: 1, zuege: 0, ruhe: 0 };
  var a = AUFST[aufst] || AUFST.klassisch, fo = FORMEN[form] || FORMEN.voll;
  for (var r = -R; r <= R; r++) {
    var zeile = a.reihen[r + R], q0 = Math.max(-R, -R - r);
    for (var k = 0; k < zeile.length; k++) {
      var ch = zeile[k], i = idx(q0 + k, r);
      if (i < 0) continue;
      b.f[i] = ch === 'A' ? 1 : ch === 'B' ? 2 : 0;
    }
  }
  fo.L.forEach(function (p) { var i = idx(p[0], p[1]); if (i >= 0) { b.loch[i] = 1; b.f[i] = 0; } });
  fo.S.forEach(function (p) { var i = idx(p[0], p[1]); if (i >= 0) b.f[i] = 3; });
  /* Vorgabe: Seite s startet mit weniger Kugeln (die vordersten werden weggenommen) */
  [1, 2].forEach(function (s) {
    var weg = (opt.weniger && opt.weniger[s]) || 0;
    while (weg-- > 0) {
      var best = -1, bw = -1e9;
      for (var i = 0; i < N; i++) if ((b.f[i] & 3) === s) { var w = (s === 1 ? -RR[i] : RR[i]) * 10 - Math.abs(Q[i] + RR[i] / 2); if (w > bw) { bw = w; best = i; } }
      if (best >= 0) b.f[best] = 0;
    }
  });
  /* Löcher und Steine können Kugeln verdrängen: beide Seiten bekommen gleich viele (die vordersten gehen weg) */
  var n1 = anzahl(b, 1), n2 = anzahl(b, 2);
  while (n1 !== n2) {
    var sx = n1 > n2 ? 1 : 2, bi = -1, bv = -1e9;
    for (var ii = 0; ii < N; ii++) if ((b.f[ii] & 3) === sx) { var vv = (sx === 1 ? -RR[ii] : RR[ii]) * 10 - Math.abs(Q[ii] + RR[ii] / 2); if (vv > bv) { bv = vv; bi = ii; } }
    b.f[bi] = 0; if (sx === 1) n1--; else n2--;
  }
  if (opt.koenig) [1, 2].forEach(function (s) {
    var best = -1, bw = -1e9;
    for (var i = 0; i < N; i++) if ((b.f[i] & 3) === s) { var w = (s === 1 ? RR[i] : -RR[i]) * 10 - Math.abs(Q[i] + RR[i] / 2) * 3; if (w > bw) { bw = w; best = i; } }
    if (best >= 0) b.f[best] |= 4;
  });
  b.start = [anzahl(b, 1), anzahl(b, 2)];
  return b;
}
function anzahl(b, s) { var n = 0; for (var i = 0; i < N; i++) if ((b.f[i] & 3) === s) n++; return n; }
function kopie(b) {
  return { f: new Int8Array(b.f), loch: b.loch, aus: b.aus.slice(), kweg: b.kweg.slice(), ziel: b.ziel, dran: b.dran, zuege: b.zuege, ruhe: b.ruhe, start: b.start };
}
/* 0 = läuft, sonst Gewinner (1/2) */
function sieger(b) {
  if (b.kweg[1]) return 2; if (b.kweg[2]) return 1;
  if (b.aus[2] >= b.ziel) return 1; if (b.aus[1] >= b.ziel) return 2;
  if (!anzahl(b, 1)) return 2; if (!anzahl(b, 2)) return 1;
  return 0;
}

/* ───── Züge: als Zahl  schwanz | richtung<<6 | anzahl<<9 | achse<<11  (achse 3 = in Linie, 0..2 = breit entlang D[achse]) ───── */
function code(t, d, n, ax) { return t | (d << 6) | (n << 9) | (ax << 11); }
function cT(m) { return m & 63; } function cD(m) { return (m >> 6) & 7; } function cN(m) { return (m >> 9) & 3; } function cA(m) { return (m >> 11) & 3; }

/* alle erlaubten Züge von Seite s in buf (Int32Array) ab Stelle 0; gibt die Anzahl zurück */
function zuege(b, s, buf) {
  var f = b.f, L = b.loch, o = 3 - s, n = 0, i, d, a, j, k, h, c, e, p, ok;
  for (i = 0; i < N; i++) {
    if ((f[i] & 3) !== s) continue;
    /* in Linie: Schwanz i, Richtung d, 1..3 Kugeln */
    for (d = 0; d < 6; d++) {
      h = i;
      for (k = 1; k <= 3; k++) {
        if (k > 1) { h = NB[h * 6 + d]; if (h < 0 || (f[h] & 3) !== s) break; }
        c = NB[h * 6 + d];
        if (c < 0 || L[c]) continue;                       // nie die eigene Kugel hinausschieben
        if (f[c] === 0) { buf[n++] = code(i, d, k, 3); continue; }
        if ((f[c] & 3) !== o || k === 1) continue;        // Stein, eigene Kugel oder allein → geht nicht
        var m = 0; e = c;
        while (e >= 0 && !L[e] && (f[e] & 3) === o && m < k) { m++; e = NB[e * 6 + d]; }
        if (m >= k) continue;                              // keine Überzahl
        if (e < 0 || L[e] || f[e] === 0) buf[n++] = code(i, d, k, 3);
      }
    }
    /* breit: Reihe entlang Achse a (0..2), 2 oder 3 Kugeln, seitlich in Richtung d */
    for (a = 0; a < 3; a++) {
      var p1 = NB[i * 6 + a]; if (p1 < 0 || (f[p1] & 3) !== s) continue;
      var p2 = NB[p1 * 6 + a];
      for (k = 2; k <= 3; k++) {
        if (k === 3 && (p2 < 0 || (f[p2] & 3) !== s)) break;
        for (d = 0; d < 6; d++) {
          if (d === a || d === (a + 3) % 6) continue;
          ok = true; p = i;
          for (j = 0; j < k; j++) { c = NB[p * 6 + d]; if (c < 0 || L[c] || f[c] !== 0) { ok = false; break; } p = NB[p * 6 + a]; }
          if (ok) buf[n++] = code(i, d, k, a);
        }
      }
    }
  }
  return n;
}

/* Zug ausführen; schreibt alles zum Zurücknehmen in u (Int32Array, ab Stelle 0) und gibt ein kleines Ergebnis zurück:
   bit0 = gegnerische Kugel geschoben, bit1 = eine fiel hinaus, bit2 = es war die Königskugel */
var LINIE = new Int8Array(8);
function ziehe(b, m, u) {
  var f = b.f, L = b.loch, t = cT(m), d = cD(m), k = cN(m), ax = cA(m), s = f[t] & 3, o = 3 - s, j, p, res = 0;
  u[0] = m; u[1] = 0; u[2] = -1; u[3] = 0; u[4] = b.ruhe;
  if (ax === 3) {
    var len = 0; p = t;
    for (j = 0; j < k; j++) { LINIE[len++] = p; if (j < k - 1) p = NB[p * 6 + d]; }
    p = NB[p * 6 + d];
    while (p >= 0 && !L[p] && (f[p] & 3) === o) { LINIE[len++] = p; p = NB[p * 6 + d]; res |= 1; }
    var e = p, last = LINIE[len - 1];
    u[1] = len; u[2] = e;
    if (e < 0 || L[e]) {                       // hinaus!
      u[3] = f[last]; res |= 2; b.aus[o]++; if (f[last] & 4) { b.kweg[o] = 1; res |= 4; }
    } else f[e] = f[last];
    for (j = len - 1; j > 0; j--) f[LINIE[j]] = f[LINIE[j - 1]];
    f[t] = 0;
    for (j = 0; j < len; j++) u[5 + j] = LINIE[j];
  } else {
    p = t;
    for (j = 0; j < k; j++) { var c = NB[p * 6 + d]; f[c] = f[p]; f[p] = 0; p = NB[p * 6 + ax]; }
  }
  b.dran = o; b.zuege++; b.ruhe = res & 2 ? 0 : b.ruhe + 1;
  return res;
}
function zurueck(b, u) {
  var f = b.f, m = u[0], t = cT(m), d = cD(m), k = cN(m), ax = cA(m), j, p;
  b.zuege--; b.ruhe = u[4];
  if (ax === 3) {
    var len = u[1], e = u[2];
    for (j = 0; j < len - 1; j++) f[u[5 + j]] = f[u[5 + j + 1]];
    var s = f[u[5]] & 3;
    if (e < 0 || b.loch[e]) { f[u[5 + len - 1]] = u[3]; var o = u[3] & 3; b.aus[o]--; if (u[3] & 4) b.kweg[o] = 0; }
    else { f[u[5 + len - 1]] = f[e]; f[e] = 0; }
    b.dran = s || (3 - b.dran);
    /* Hinweis: f[t] wurde in der Schleife oben schon richtig gesetzt (die Kette rückt ein Feld zurück) */
  } else {
    p = t;
    for (j = 0; j < k; j++) { var c = NB[p * 6 + d]; f[p] = f[c]; f[c] = 0; p = NB[p * 6 + ax]; }
    b.dran = f[t] & 3;
  }
}
/* Felder, die ein Zug bewegt (für die Anzeige): Liste {von, nach, raus} – vor dem Ausführen aufrufen */
function bewegung(b, m) {
  var f = b.f, L = b.loch, t = cT(m), d = cD(m), k = cN(m), ax = cA(m), s = f[t] & 3, o = 3 - s, l = [], p, j;
  if (ax === 3) {
    var kette = []; p = t;
    for (j = 0; j < k; j++) { kette.push(p); if (j < k - 1) p = NB[p * 6 + d]; }
    p = NB[p * 6 + d];
    while (p >= 0 && !L[p] && (f[p] & 3) === o) { kette.push(p); p = NB[p * 6 + d]; }
    for (j = 0; j < kette.length; j++) {
      var nach = j < kette.length - 1 ? kette[j + 1] : p;
      l.push({ von: kette[j], nach: nach >= 0 && !L[nach] ? nach : -1, loch: nach >= 0 && L[nach] ? nach : -1, raus: nach < 0 || !!L[nach], d: d, gegner: (f[kette[j]] & 3) === o });
    }
  } else {
    p = t;
    for (j = 0; j < k; j++) { l.push({ von: p, nach: NB[p * 6 + d], raus: false, d: d }); p = NB[p * 6 + ax]; }
  }
  return l;
}
/* Kugeln eines Zugs (Schwanz zuerst) */
function kugeln(m) {
  var t = cT(m), d = cD(m), k = cN(m), ax = cA(m), l = [t], p = t, j;
  for (j = 1; j < k; j++) { p = NB[p * 6 + (ax === 3 ? d : ax)]; l.push(p); }
  return l;
}

/* ───── Bewertung ───── */
var ZENTRUM = new Float32Array(N), RAND = new Uint8Array(N);
for (i = 0; i < N; i++) { ZENTRUM[i] = [6, 4.5, 3, 1.5, -1.5][DIST[i]]; RAND[i] = DIST[i] === R ? 1 : 0; }
/* Rand-Gefahr gilt auch an Löchern: wer neben einem Loch steht, steht am Abgrund */
function wert(b, s, st) {
  var f = b.f, o = 3 - s, v = 0, i, c, d, n;
  var w = sieger(b);
  if (w) return w === s ? 100000 - b.zuege : -100000 + b.zuege;
  v += (b.aus[o] - b.aus[s]) * st.mat;
  for (i = 0; i < N; i++) {
    c = f[i] & 3; if (c !== 1 && c !== 2) continue;
    var sg = c === s ? 1 : -1, z = ZENTRUM[i] * st.zen, h = 0;
    for (d = 0; d < 3; d++) { n = NB[i * 6 + d]; if (n >= 0 && (f[n] & 3) === c) h++; }
    var rand = RAND[i];
    if (!rand) for (d = 0; d < 6; d++) { n = NB[i * 6 + d]; if (n >= 0 && b.loch[n]) { rand = 1; break; } }
    var kw = f[i] & 4 ? 4 : 1;
    v += sg * (z + h * st.halt - rand * st.rand * kw * (c === ICH ? st.vor : 1));
  }
  return v;
}

/* ───── Suche: Negamax mit Alpha-Beta, iterativ tiefer bis zur Zeitgrenze ───── */
var BUF = [], UND = [], KEY = [];
for (i = 0; i < 12; i++) { BUF.push(new Int32Array(640)); UND.push(new Int32Array(16)); KEY.push(new Float32Array(640)); }
var knoten = 0, ende = 0, abbruch = false, ICH = 1;
function ordne(b, s, buf, n, key, tief) {
  /* grob vorsortieren: Rauswürfe, Schübe, lange Züge zur Mitte zuerst */
  var f = b.f, L = b.loch, j;
  for (j = 0; j < n; j++) {
    var m = buf[j], t = cT(m), d = cD(m), k = cN(m), ax = cA(m), sc = k * 2;
    if (ax === 3) {
      var p = t, q; for (q = 1; q < k; q++) p = NB[p * 6 + d];
      var c = NB[p * 6 + d];
      if (c >= 0 && (f[c] & 3) === 3 - s) {
        sc += 200; var e = c; while (e >= 0 && !L[e] && (f[e] & 3) === 3 - s) e = NB[e * 6 + d];
        if (e < 0 || L[e]) sc += 2000;
      }
      sc += (ZENTRUM[c] - ZENTRUM[t]) * 6;
    } else {
      var p2 = t; for (q = 0; q < k; q++) { sc += (ZENTRUM[NB[p2 * 6 + d]] - ZENTRUM[p2]) * 3; p2 = NB[p2 * 6 + ax]; }
    }
    key[j] = sc;
  }
  /* Einfügesortierung absteigend (n ist klein) */
  for (j = 1; j < n; j++) {
    var km = key[j], mm = buf[j], x = j - 1;
    while (x >= 0 && key[x] < km) { key[x + 1] = key[x]; buf[x + 1] = buf[x]; x--; }
    key[x + 1] = km; buf[x + 1] = mm;
  }
}
function negamax(b, s, tiefe, alpha, beta, ply, st) {
  knoten++;
  if ((knoten & 1023) === 0 && Date.now() > ende) abbruch = true;
  if (abbruch) return 0;
  if (tiefe <= 0 || sieger(b)) return wert(b, s, st);
  var buf = BUF[ply], n = zuege(b, s, buf);
  if (!n) return wert(b, s, st);
  if (tiefe > 1) ordne(b, s, buf, n, KEY[ply], tiefe);
  var best = -1e9, u = UND[ply];
  for (var j = 0; j < n; j++) {
    ziehe(b, buf[j], u);
    var v = -negamax(b, 3 - s, tiefe - 1, -beta, -alpha, ply + 1, st);
    zurueck(b, u);
    if (abbruch) return 0;
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

/* Gegner-Stile: mat = Kugelwert, zen = Mitte, halt = Zusammenhalt, rand = Angst vorm Rand, vor = eigener Rand zählt so viel mehr */
var STILE = {
  ruhig: { mat: 1000, zen: 10, halt: 6, rand: 14, vor: 1.4 },
  mitte: { mat: 1000, zen: 16, halt: 4, rand: 10, vor: 1.2 },
  mauer: { mat: 1000, zen: 8, halt: 11, rand: 16, vor: 1.7 },
  wild: { mat: 1200, zen: 11, halt: 5, rand: 16, vor: 1.0 },
  klug: { mat: 1000, zen: 12, halt: 7, rand: 15, vor: 1.3 }
};
/* Bester Zug für Seite s. g = { tiefe, zeit (ms), patzer (0..1 Chance auf einen schwächeren Zug), rauschen, stil } */
var MBUF = new Int32Array(640), MKEY = new Float32Array(640), MU = new Int32Array(16);
function bester(b0, s, g) {
  g = g || {};
  var b = kopie(b0), st = STILE[g.stil] || STILE.klug, n = zuege(b, s, MBUF), j;
  /* Je länger keiner eine Kugel verliert, desto mutiger: mehr Drang zur Mitte und nach vorn, weniger Angst vorm eigenen Rand */
  var drang = Math.min(1, Math.max(0, ((b0.ruhe || 0) - 16) / 40));
  if (drang > 0) st = { mat: st.mat, zen: st.zen * (1 + drang * 0.8), halt: st.halt, rand: st.rand * (1 + drang * 0.5), vor: st.vor * (1 - drang * 0.55) };
  if (!n) return { zug: -1 };
  ICH = s;
  ordne(b, s, MBUF, n, MKEY, 2);
  var liste = []; for (j = 0; j < n; j++) liste.push({ m: MBUF[j], v: 0 });
  var t0 = Date.now(); ende = t0 + (g.zeit || 600); knoten = 0;
  var maxT = g.tiefe || 2, fertig = liste.slice(), erreicht = 0;
  for (var tf = 1; tf <= maxT; tf++) {
    abbruch = false;
    var alpha = -1e9;
    for (j = 0; j < liste.length; j++) {
      ziehe(b, liste[j].m, MU);
      var v = -negamax(b, 3 - s, tf - 1, -1e9, g.rauschen ? 1e9 : -alpha + 1, 1, st);
      zurueck(b, MU);
      if (abbruch) break;
      liste[j].v = v; if (v > alpha) alpha = v;
    }
    if (abbruch) break;
    liste.sort(function (x, y) { return y.v - x.v; });
    fertig = liste.slice(); erreicht = tf;
    if (Math.abs(fertig[0].v) > 50000) break;          // Sieg oder Niederlage sicher
    if (tf < maxT && Date.now() - t0 > (g.zeit || 600) * 0.45) break;   // die nächste Stufe würde nicht mehr reichen
  }
  /* Schwächere Gegner: Rauschen auf die Bewertung, manchmal ein Patzer */
  var wahl = fertig[0];
  if (g.rauschen) {
    var bestV = -1e9;
    fertig.forEach(function (x) { var v = x.v + (Math.random() * 2 - 1) * g.rauschen; if (Math.abs(x.v) > 50000) v = x.v; if (v > bestV) { bestV = v; wahl = x; } });
  }
  if (g.patzer && Math.random() < g.patzer && fertig.length > 3 && fertig[0].v < 50000) {
    var gute = fertig.filter(function (x) { return x.v > -50000; });
    if (gute.length > 2) wahl = gute[1 + Math.floor(Math.random() * Math.min(gute.length - 1, 6))];
  }
  return { zug: wahl.m, wert: wahl.v, tiefe: erreicht, knoten: knoten, ms: Date.now() - t0 };
}

MD.kern = {
  N: N, R: R, Q: Q, RR: RR, NB: NB, D: D, DIST: DIST, AUFST: AUFST, FORMEN: FORMEN, STILE: STILE,
  idx: idx, neu: neu, kopie: kopie, sieger: sieger, anzahl: anzahl,
  zuege: function (b, s) { var buf = new Int32Array(640), n = zuege(b, s === undefined ? b.dran : s, buf), l = []; for (var j = 0; j < n; j++) l.push(buf[j]); return l; },
  ziehe: function (b, m) { var u = new Int32Array(16); var r = ziehe(b, m, u); return { res: r, undo: u }; },
  zurueck: zurueck, bewegung: bewegung, kugeln: kugeln, bester: bester, wert: wert,
  zug: { t: cT, d: cD, n: cN, a: cA, code: code }
};
})();
/* ⚫⚪ Murmel-Duell – Teil 2: die 3D-Welt (three.js)
   Ein gegossenes Sechseck-Brett (Farbe je Welt) mit echten runden Mulden, rundherum eine Rinne: wer hinausgeschoben wird, rollt
   hinein und sammelt sich auf der Seite dessen, der ihn hinausgeschoben hat. Kugeln klassisch schwarz und weiß, spiegelglatt
   (andere Sätze freispielbar). Je Welt ein eigener Tisch, eigenes Licht, eigene Farben.
   Gemalt wird nur, wenn sich etwas bewegt (Akku). Das Spielfeld bleibt ruhig: nichts kreist, nichts blinkt dauernd. */
(function () {
'use strict';
var MD = window.MurmelDuell = window.MurmelDuell || {};
var T, K;
var S = 1.0;                 /* Abstand zweier Mulden */
var KR = 0.45;               /* Kugel-Radius */
var RP = 4.8, RG = 6.0, RO = 6.62;   /* Spielfläche, Rinne (außen), Brettkante */
var HP = 0.0, HG = -0.2;     /* Höhe der Spielfläche und des Rinnenbodens */
var MR = 0.34, MT = 0.13;    /* Mulde: Radius und Tiefe (runder Napf wie beim gegossenen Brett) */
var LR = 0.455;              /* Radius eines Lochs (eine Kugel passt hindurch) */
function muldeH(r) { if (r >= MR) return 0; var t = 1 - (r / MR) * (r / MR); return -MT * t * t; }
/* Kugelmitte, wenn sie in einer Mulde liegt (berührt den Napf) */
var GT = 0.036, GW = 0.062;    /* Rillen von Mulde zu Mulde (wie beim Original): Tiefe und halbe Breite */
var RICHT = [0, 5, 4, 3, 2, 1];   /* 60°-Abschnitt um einen Platz → Richtung in K.D */
function rinneW(l) { if (l >= GW) return 0; var t = 1 - (l / GW) * (l / GW); return t * t; }
/* Grundform eines Platzes ohne Rillen: Napf mit feiner Lippe – oder Lochkante (im Loch selbst keine Fläche) */
function grundH(r, istLoch) {
  if (istLoch) { if (r < LR) return null; var u = (r - LR) / 0.03; return u >= 1 ? 0 : -0.03 * (1 - u) * (1 - u); }
  if (r <= MR) return muldeH(r);
  var v = (r - MR) / 0.07; return v >= 1 ? 0 : 0.016 * Math.pow(Math.sin(Math.PI * v), 2);
}
/* Höhe der Oberfläche im Platz i (r, a = Abstand und Winkel von seiner Mitte) samt Rille zum Nachbarn, w = wie viel Rille hier ist */
function platzH(i, r, a, loch) {
  var g = grundH(r, !!loch[i]); if (g === null) return null;
  var sek = Math.round(a / (Math.PI / 3)), d = a - sek * (Math.PI / 3), dv = K.D[RICHT[((sek % 6) + 6) % 6]];
  var w = K.idx(K.Q[i] + dv[0], K.RR[i] + dv[1]) >= 0 ? rinneW(r * Math.abs(Math.sin(d))) : 0;
  return { h: g + (Math.min(g, -GT) - g) * w, w: w };
}
var KY = (function () { var h = -9; for (var r = 0; r <= MR; r += 0.004) h = Math.max(h, muldeH(r) + Math.sqrt(KR * KR - r * r)); return h; })();
var SQ3 = Math.sqrt(3);

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function aus(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
function inaus(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function zelleXZ(i) { var q = K.Q[i], r = K.RR[i]; return { x: S * (q + r / 2), z: S * (SQ3 / 2) * r }; }
function hexRund(x, z) {
  var r = z / (S * SQ3 / 2), q = x / S - r / 2, s = -q - r;
  var rq = Math.round(q), rr = Math.round(r), rs = Math.round(s);
  var dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s);
  if (dq > dr && dq > ds) rq = -rr - rs; else if (dr > ds) rr = -rq - rs;
  return K.idx(rq, rr);
}

/* ───── kleine Rausch-Funktion für Holz, Marmor, Filz ───── */
function rauschen(seed) {
  var p = new Uint8Array(512), i, s = seed || 7;
  for (i = 0; i < 256; i++) p[i] = i;
  for (i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; var j = s % (i + 1), t = p[i]; p[i] = p[j]; p[j] = t; }
  for (i = 0; i < 256; i++) p[i + 256] = p[i];
  function g(h, x, y) { var a = (h & 7) * 0.785398; return Math.cos(a) * x + Math.sin(a) * y; }
  function n2(x, y) {
    var X = Math.floor(x) & 255, Y = Math.floor(y) & 255; x -= Math.floor(x); y -= Math.floor(y);
    var u = x * x * (3 - 2 * x), v = y * y * (3 - 2 * y);
    var a = g(p[p[X] + Y], x, y), b = g(p[p[X + 1] + Y], x - 1, y), c = g(p[p[X] + Y + 1], x, y - 1), d = g(p[p[X + 1] + Y + 1], x - 1, y - 1);
    return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
  }
  return function (x, y, okt) { var v = 0, f = 1, a = 0.5; for (var o = 0; o < (okt || 4); o++) { v += n2(x * f, y * f) * a; f *= 2; a *= 0.5; } return v; };
}
function hex2rgb(h) { h = parseInt(h.slice(1), 16); return [(h >> 16) & 255, (h >> 8) & 255, h & 255]; }
function mische(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

/* Oberfläche als Pixel: art holz | marmor | filz | stein | lack; farben [hell, dunkel, (Ader)] */
function muster(art, farben, gr, seed) {
  var N = rauschen(seed || 3), a = hex2rgb(farben[0]), b = hex2rgb(farben[1]), c = farben[2] ? hex2rgb(farben[2]) : b;
  var px = new Uint8ClampedArray(gr * gr * 4), x, y, k = 0, t, col;
  for (y = 0; y < gr; y++) for (x = 0; x < gr; x++, k += 4) {
    var u = x / gr, v = y / gr;
    if (art === 'holz' || art === 'dielen') {
      /* Maserung läuft längs (u); bei Dielen mehrere Bretter mit Fugen, jedes anders versetzt */
      var pl = art === 'dielen' ? 6 : 1, vb = v * pl, bi = Math.floor(vb), fv = vb - bi, uu = u + bi * 0.37;
      var ring = fv * (art === 'dielen' ? 4.5 : 13) + N(uu * 2.2 + bi * 7, fv * 2 + bi * 3, 3) * 1.5 + uu * 0.5;
      var gg = ring - Math.floor(ring);
      t = Math.pow(gg, 3) * 0.5 * Math.min(1, (1 - gg) * 7) + (N(uu * 7, fv * 110 / pl * (art === 'dielen' ? 6 : 1) + bi * 13, 2) * 0.5 + 0.5) * 0.32 + (N(uu * 0.9 + bi * 3, bi * 1.7, 2) * 0.5 + 0.5) * 0.3;
      col = mische(a, b, clamp(t, 0, 1));
      if (art === 'dielen' && (fv < 0.012 || fv > 0.988)) col = [col[0] * 0.45, col[1] * 0.45, col[2] * 0.45];
    } else if (art === 'marmor') {
      var m = Math.abs(Math.sin((u * 3 + v * 2 + N(u * 2.5, v * 2.5, 5) * 2.6) * Math.PI));
      t = Math.pow(1 - m, 7); col = mische(mische(a, b, (N(u * 4, v * 4, 3) * 0.5 + 0.5) * 0.35), c, clamp(t * 0.85, 0, 1));
    } else if (art === 'filz') {
      t = N(u * 90, v * 90, 2) * 0.5 + 0.5; col = mische(a, b, clamp(t * 0.55 + N(u * 6, v * 6, 2) * 0.3, 0, 1));
    } else if (art === 'stein') {
      t = N(u * 8, v * 8, 5) * 0.5 + 0.5; var fl = N(u * 120, v * 120, 1) > 0.42 ? 0.25 : 0;
      col = mische(mische(a, b, clamp(t, 0, 1)), c, fl);
    } else {   /* lack: fast glatt, ganz feine Wolken */
      t = N(u * 3, v * 3, 3) * 0.5 + 0.5; col = mische(a, b, clamp(t * 0.4, 0, 1));
    }
    px[k] = col[0]; px[k + 1] = col[1]; px[k + 2] = col[2]; px[k + 3] = 255;
  }
  return px;
}
function leinwand(gr, px) {
  var c = document.createElement('canvas'); c.width = c.height = gr;
  var g = c.getContext('2d'), im = g.createImageData(gr, gr); im.data.set(px); g.putImageData(im, 0, 0);
  return c;
}

/* ───── Welten: Tisch, Brett, Licht, Farben ───── */
var THEMEN = {
  stube: { name: 'Sala acogedora', himmel: ['#3b2414', '#120904'], tisch: ['dielen', ['#9a6a3e', '#5a361a']], brett: '#626b7b', rinne: '#161a20', licht: 0xffebd0, hemi: [0xfff0dc, 0x3a2414], st: 2.6, env: [[1, 0.93, 0.82], [0.18, 0.12, 0.08]] },
  marmor: { name: 'Salón de mármol', himmel: ['#e9e4dc', '#8f8a84'], tisch: ['marmor', ['#dedad2', '#bdb7ae', '#6f6a64']], brett: '#6a6562', rinne: '#1c1a19', licht: 0xfff6ea, hemi: [0xffffff, 0x6a6560], st: 1.95, env: [[0.82, 0.82, 0.84], [0.3, 0.29, 0.28]] },
  garten: { name: 'Pabellón del jardín', himmel: ['#cfe8c0', '#4d7a3a'], tisch: ['dielen', ['#d2b484', '#a0804f']], brett: '#46705c', rinne: '#10201a', licht: 0xfff3d6, hemi: [0xe8f6ff, 0x4a6a2a], st: 2.2, env: [[0.92, 1, 0.9], [0.3, 0.42, 0.22]] },
  bibliothek: { name: 'Biblioteca', himmel: ['#2a3a2a', '#0b120b'], tisch: ['filz', ['#2f6a3e', '#1b4426']], brett: '#7a3a30', rinne: '#200d09', licht: 0xffd9a0, hemi: [0xffe6c0, 0x1a2a18], st: 2.7, env: [[1, 0.9, 0.72], [0.1, 0.16, 0.1]] },
  strand: { name: 'Terraza de playa', himmel: ['#ffbe7a', '#b8506a'], tisch: ['stein', ['#e8d6b4', '#c9b089', '#8a7660']], brett: '#3d7489', rinne: '#0d2530', licht: 0xffd9b0, hemi: [0xffe2c8, 0x6a3a40], st: 2.3, env: [[1, 0.9, 0.8], [0.26, 0.19, 0.2]] },
  huette: { name: 'Cabaña de invierno', himmel: ['#2b3c5a', '#0b1222'], tisch: ['dielen', ['#7a5434', '#3e2614']], brett: '#53637e', rinne: '#121826', licht: 0xffc98a, hemi: [0xc8dcff, 0x2a1a10], st: 2.7, env: [[1, 0.85, 0.7], [0.12, 0.16, 0.28]] },
  sternwarte: { name: 'Observatorio', himmel: ['#1a2350', '#03050e'], tisch: ['stein', ['#3a3f4c', '#22262f', '#6a7080']], brett: '#4a5480', rinne: '#0a0d1a', licht: 0xdfe8ff, hemi: [0xb8c8ff, 0x10121c], st: 2.5, env: [[0.85, 0.9, 1], [0.06, 0.08, 0.16]] },
  goldsaal: { name: 'Salón dorado', himmel: ['#4a3410', '#120c02'], tisch: ['marmor', ['#2a2a2c', '#151517', '#c9a24a']], brett: '#74221e', rinne: '#1e0705', licht: 0xffe6b0, hemi: [0xfff0d0, 0x2a1e08], st: 2.6, env: [[1, 0.88, 0.62], [0.2, 0.14, 0.05]] }
};

/* ───── Kugel-Sätze: [Seite-1-Kugel, Seite-2-Kugel]; klassisch zuerst ───── */
var SAETZE = {
  klassisch: { name: 'Clásico', farben: ['#0b0b0d', '#f2efe8'], k: [{ c: 0x040405, r: 0.04, cc: 1, env: 0.8 }, { c: 0xbfbebc, r: 0.09, cc: 1, env: 0.95 }] },
  perle: { name: 'Ónix y perla', farben: ['#1a1a24', '#f6efe6'], k: [{ c: 0x15151d, r: 0.05, cc: 1, iri: 0.25 }, { c: 0xb8aea2, r: 0.12, cc: 1, iri: 1, env: 0.9 }] },
  glas: { name: 'Vidrio ahumado y cristal', farben: ['#3a3b40', '#e6f2ff'], k: [{ c: 0x2a2b30, r: 0.03, cc: 1, glas: 1 }, { c: 0xe6f4ff, hc: 0xa6bac9, r: 0.02, cc: 1, glas: 1 }] },
  bernstein: { name: 'Ámbar y jade', farben: ['#c06a12', '#3f9a6a'], k: [{ c: 0xb35d0c, r: 0.08, cc: 1, glas: 0.5 }, { c: 0x2f8a5a, r: 0.1, cc: 1, glas: 0.4 }] },
  metall: { name: 'Oro y plata', farben: ['#d4a63a', '#d8dde4'], k: [{ c: 0xe0b54e, r: 0.16, m: 1 }, { c: 0xdfe4ea, r: 0.12, m: 1 }] },
  rubin: { name: 'Rubí y zafiro', farben: ['#a3122e', '#1c4bb0'], k: [{ c: 0x9a0f28, r: 0.05, cc: 1, glas: 0.6 }, { c: 0x173fa0, r: 0.05, cc: 1, glas: 0.6 }] },
  holz: { name: 'Ébano y arce', farben: ['#2a1a10', '#e8d2a8'], k: [{ c: 0x2a170c, r: 0.32, cc: 0.6 }, { c: 0xbda679, r: 0.3, cc: 0.7 }] },
  lava: { name: 'Lava y hielo', farben: ['#3a1208', '#bfe8ff'], k: [{ c: 0x2a0c06, r: 0.3, em: 0xff4a10, emI: 0.35 }, { c: 0xc8ecff, hc: 0x97c0d5, r: 0.04, cc: 1, glas: 0.8 }] }
};

function kugelStoff(def, handy) {
  /* hc = Farbton fürs Handy: dort ist Glas nicht wirklich durchsichtig und würde sonst überstrahlen */
  var o = { color: handy && def.hc !== undefined ? def.hc : def.c, roughness: def.r, metalness: def.m || 0 };
  if (def.cc) { o.clearcoat = def.cc; o.clearcoatRoughness = 0.04; }
  if (def.iri) { o.iridescence = def.iri; o.iridescenceIOR = 1.6; o.iridescenceThicknessRange = [180, 520]; }
  if (def.env) o.envMapIntensity = def.env;
  if (def.em) { o.emissive = def.em; o.emissiveIntensity = def.emI || 0.3; }
  if (def.glas && !handy) { o.transmission = def.glas; o.thickness = 0.6; o.ior = 1.5; o.attenuationColor = new T.Color(def.c); o.attenuationDistance = 0.9; o.color = new T.Color(def.c).lerp(new T.Color(0xffffff), 0.35); }
  else if (def.glas) { o.roughness = Math.min(o.roughness, 0.05); o.envMapIntensity = 1.4; }
  return new T.MeshPhysicalMaterial(o);
}

/* Pfeil-Bild für Zug- und Gefahren-Pfeile */
function pfeilBild(farbe, rand) {
  var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d');
  g.translate(64, 64);
  g.beginPath(); g.arc(0, 0, 54, 0, Math.PI * 2); g.fillStyle = farbe; g.globalAlpha = 0.9; g.fill();
  g.globalAlpha = 1; g.lineWidth = 6; g.strokeStyle = rand; g.stroke();
  g.beginPath(); g.moveTo(34, 0); g.lineTo(-6, -28); g.lineTo(-6, -12); g.lineTo(-32, -12); g.lineTo(-32, 12); g.lineTo(-6, 12); g.lineTo(-6, 28); g.closePath();
  g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 6; g.fill();
  var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

/* ================= Die Welt ================= */
function Welt(huelle, opt) {
  T = window.THREE; K = MD.kern; opt = opt || {};
  var W = this;
  this.huelle = huelle; this.anims = []; this.halt = 0; this.tot = false;
  this.handy = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || Math.min(screen.width, screen.height) < 600;
  var r = this.r = new T.WebGLRenderer({ antialias: true, powerPreference: this.handy ? 'default' : 'high-performance' });
  if (window.SpielBilder) SpielBilder.drei(T, r, function () { if (!W.tot) { W.texNeu(); W.male(); } });
  r.setPixelRatio(Math.min(this.handy ? 1.75 : 2, window.devicePixelRatio || 1));
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.1;
  r.domElement.className = 'md-3d';
  huelle.appendChild(r.domElement);
  this.raender = { oben: 70, unten: 90, links: 8, rechts: 8 };
  var sz = this.szene = new T.Scene();
  this.cam = new T.PerspectiveCamera(32, 1, 0.5, 300);

  /* Licht */
  this.hemi = new T.HemisphereLight(0xffffff, 0x333333, 0.42); sz.add(this.hemi);
  var sl = this.sonne = new T.DirectionalLight(0xffffff, 2.5);
  sl.position.set(-6, 14, 7); sl.castShadow = true;
  sl.shadow.mapSize.set(this.handy ? 1024 : 2048, this.handy ? 1024 : 2048);
  var sc = sl.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 8; sc.bottom = -8; sc.near = 4; sc.far = 32;
  sl.shadow.bias = -0.0004; sl.shadow.normalBias = 0.02; sl.shadow.radius = 3;
  sz.add(sl);
  var gl = this.gegen = new T.DirectionalLight(0xbfd4ff, 0.45); gl.position.set(7, 6, -8); sz.add(gl);

  /* Gemeinsame Teile */
  this.kugelGeo = new T.SphereGeometry(KR, this.handy ? 36 : 48, this.handy ? 24 : 32);
  this.ringGeo = new T.TorusGeometry(KR * 1.02, 0.035, 10, 48);
  this.wahlGeo = new T.TorusGeometry(KR * 1.19, 0.055, 12, 56);   /* gewählt: kräftiger Goldring, ragt rund um die Kugel heraus */
  this.kroneGeo = new T.TorusGeometry(KR * 1.005, 0.05, 12, 48);
  this.gold = new T.MeshPhysicalMaterial({ color: 0xf2c75a, metalness: 1, roughness: 0.22, emissive: 0x3a2400, emissiveIntensity: 0.25 });
  this.wahlStoff = new T.MeshBasicMaterial({ color: 0xffd25a, transparent: true, opacity: 0.95 });
  this.pfeile = { zug: pfeilBild('#e8a81c', '#fff3c4'), schub: pfeilBild('#e0662a', '#ffe0c4'), gefahr: pfeilBild('#d2253a', '#ffd0d6'), chance: pfeilBild('#2e9d5a', '#d6ffe4'), raus: pfeilBild('#9a0f22', '#ffb0bc') };
  this.markGeo = new T.PlaneGeometry(0.72, 0.72);
  this.steinGeo = (function () {
    var g = new T.IcosahedronGeometry(KR * 0.98, 2), p = g.attributes.position, v = new T.Vector3(), N = rauschen(11);
    for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); var f = 1 + N(v.x * 2.4 + 3, v.y * 2.4 + v.z * 1.7, 3) * 0.32; v.multiplyScalar(f); v.y *= 0.82; p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return g;
  })();
  this.steinStoff = new T.MeshStandardMaterial({ color: 0x4a3c31, roughness: 0.93, flatShading: true });

  this.brettGruppe = new T.Group(); sz.add(this.brettGruppe);
  this.kugelGruppe = new T.Group(); sz.add(this.kugelGruppe);
  this.markGruppe = new T.Group(); sz.add(this.markGruppe);
  this.kugeln = {};        /* Mulde → Mesh */
  this.rinne = { 1: [], 2: [] };   /* rausgeschobene Kugeln je Sammler-Seite */
  this.satz = 'klassisch'; this.farbe1 = 0;   /* farbe1: welcher Kugeltyp gehört Seite 1 (0 = schwarz) */
  this.ray = new T.Raycaster(); this.v2 = new T.Vector2();
  this.ebene = new T.Plane(new T.Vector3(0, 1, 0), -KY);
  this.gr = { w: 1, h: 1 };
  this.zoom = { z: 1, px: 0, py: 0 };
  this.thema(opt.thema || 'stube');
  this.setzeSatz('klassisch', 0);
  this.groesse();
}
MD.Welt = Welt;

Welt.prototype.groesse = function (zwingen) {
  var w = Math.max(1, this.huelle.clientWidth), h = Math.max(1, this.huelle.clientHeight);
  if (!zwingen && w === this.gr.w && h === this.gr.h && !this.randNeu) return false;
  this.randNeu = false;
  this.gr = { w: w, h: h }; this.r.setSize(w, h, false);
  this.r.domElement.style.width = w + 'px'; this.r.domElement.style.height = h + 'px';
  var c = this.cam; c.aspect = w / h;
  /* Blick schräg von deiner Seite; Abstand so, dass das ganze Brett zwischen die Leisten passt */
  var neig = this.neigung || 0.98, ziel = new T.Vector3(0, 0, 0.35);
  var ra = this.raender, frei = { l: ra.links, r: w - ra.rechts, o: ra.oben, u: h - ra.unten };
  var ecken = [], k, a;
  /* hochkant: die spitzen Ecken links und rechts dürfen über den Rand ragen, dann wird das Spielfeld größer */
  for (k = 0; k < 6; k++) { a = k * Math.PI / 3; var rk = (k === 0 || k === 3) && w < h * 0.9 ? 5.45 : RO; ecken.push(new T.Vector3(Math.cos(a) * rk, 0.25, Math.sin(a) * rk)); ecken.push(new T.Vector3(Math.cos(a) * rk, -0.55, Math.sin(a) * rk)); }
  var lo = 6, hi = 80, mx = (frei.l + frei.r) / 2, my = (frei.o + frei.u) / 2, v = new T.Vector3();
  var setze = function (dist, dx, dy) {
    c.position.set(ziel.x, ziel.y + Math.sin(neig) * dist, ziel.z + Math.cos(neig) * dist);
    c.lookAt(ziel); c.updateMatrixWorld();
    /* Bild verschieben, damit die Brettmitte in der Mitte des freien Bereichs liegt */
    c.setViewOffset(w, h, dx || 0, dy || 0, w, h);
  };
  var dx = (w / 2 - mx), dy = (h / 2 - my);
  for (var it = 0; it < 26; it++) {
    var mid = (lo + hi) / 2; setze(mid, dx, dy);
    var ok = true;
    for (k = 0; k < ecken.length && ok; k++) {
      v.copy(ecken[k]).project(c);
      var sx = (v.x + 1) / 2 * w, sy = (1 - v.y) / 2 * h;
      if (sx < frei.l || sx > frei.r || sy < frei.o || sy > frei.u) ok = false;
    }
    if (ok) hi = mid; else lo = mid;
  }
  setze(hi, dx, dy); this.abst = hi; this.nebelStellen();
  /* wo das ganze Brett im normalen Bild liegt – weiter als bis dahin lässt sich im Zoom nicht schieben */
  var box = { l: 1e9, r: -1e9, o: 1e9, u: -1e9 };
  for (k = 0; k < 6; k++) for (var yy = 0; yy < 2; yy++) {
    a = k * Math.PI / 3; v.set(Math.cos(a) * RO, yy ? -0.55 : 0.5, Math.sin(a) * RO).project(c);
    var bx = (v.x + 1) / 2 * w, by = (1 - v.y) / 2 * h;
    box.l = Math.min(box.l, bx - 6); box.r = Math.max(box.r, bx + 6); box.o = Math.min(box.o, by - 6); box.u = Math.max(box.u, by + 6);
  }
  this.basis = { w: w, h: h, dx: dx, dy: dy, box: box };
  this.zoomAnwenden(); return true;
};
/* ───── Zoom: Ausschnitt des normalen Bildes vergrößern (Zwei-Finger-Zoom, Mausrad). Tippen und Pfeile passen automatisch. ─────
   px/py = linke obere Ecke des Ausschnitts im normalen Bild. Man kann nie weiter schieben, als das Brett reicht. */
var ZMAX = 3;
Welt.prototype.zoomAnwenden = function () {
  var b = this.basis; if (!b) return;
  var z = this.zoom, ra = this.raender, bx = b.box;
  /* Der sichtbare Teil (zwischen den Leisten) bleibt im Brett – oder, solange das Brett kleiner ist, bleibt das Brett ganz drin */
  var grenze = function (p, a0, a1, rand0, rand1, voll) {
    var x0 = a0 - rand0 / z.z, x1 = a1 - (voll - rand1) / z.z;
    return clamp(p, Math.min(x0, x1), Math.max(x0, x1));
  };
  if (z.z <= 1.001) { z.z = 1; z.px = 0; z.py = 0; }
  else {
    z.px = grenze(z.px, bx.l, bx.r, ra.links, ra.rechts, b.w);
    z.py = grenze(z.py, bx.o, bx.u, ra.oben, ra.unten, b.h);
  }
  this.cam.setViewOffset(b.w, b.h, b.dx + z.px, b.dy + z.py, b.w / z.z, b.h / z.z);
  this.male();
  var an = z.z > 1.01;
  if (this.beimZoom && an !== this.zoomWar) { this.zoomWar = an; this.beimZoom(an); }
};
Welt.prototype.gezoomt = function () { return this.zoom.z > 1.01; };
/* um einen Bildschirmpunkt (clientX/Y) herum vergrößern – der Punkt unter den Fingern bleibt stehen */
Welt.prototype.zoomUm = function (faktor, sx, sy) {
  var r = this.r.domElement.getBoundingClientRect(), z = this.zoom;
  var x = sx - r.left, y = sy - r.top, bx = z.px + x / z.z, by = z.py + y / z.z;
  z.z = clamp(z.z * faktor, 1, ZMAX); if (z.z < 1.02) z.z = 1;
  z.px = bx - x / z.z; z.py = by - y / z.z;
  this.zoomAnwenden();
};
Welt.prototype.schiebeBlick = function (dx, dy) {
  var z = this.zoom; if (z.z <= 1.001) return;
  z.px -= dx / z.z; z.py -= dy / z.z; this.zoomAnwenden();
};
Welt.prototype.zoomZurueck = function () { this.zoom = { z: 1, px: 0, py: 0 }; this.zoomAnwenden(); };
Welt.prototype.raenderSetzen = function (r) { this.raender = r; this.randNeu = true; this.groesse(); };

/* ───── Welt wechseln: Tisch, Brett, Licht ───── */
Welt.prototype.thema = function (name) {
  var th = THEMEN[name] || THEMEN.stube; this.th = th; this.themaName = name;
  var sz = this.szene, k;
  var h0 = new T.Color(th.himmel[0]), h1 = new T.Color(th.himmel[1]);
  sz.background = h1.clone(); sz.fog = new T.Fog(h1.clone(), 26, 60); this.nebelStellen();
  this.huelle.style.background = 'radial-gradient(120% 90% at 50% 30%,' + th.himmel[0] + ',' + th.himmel[1] + ')';
  this.hemi.color.set(th.hemi[0]); this.hemi.groundColor.set(th.hemi[1]);
  this.sonne.color.set(th.licht); this.sonne.intensity = th.st * 0.88;
  /* Spiegelungen: weiches Studio in den Farben der Welt */
  var es = new T.Scene(), kup = new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true }));
  var kp = kup.geometry.attributes.position, kc = new Float32Array(kp.count * 3), o = th.env[0], u = th.env[1];
  for (k = 0; k < kp.count; k++) { var hy = clamp(kp.getY(k) / 20 * 0.5 + 0.5, 0, 1); kc[k * 3] = u[0] + (o[0] - u[0]) * hy; kc[k * 3 + 1] = u[1] + (o[1] - u[1]) * hy; kc[k * 3 + 2] = u[2] + (o[2] - u[2]) * hy; }
  kup.geometry.setAttribute('color', new T.BufferAttribute(kc, 3)); es.add(kup);
  var lf = function (x, y, z, w, h, st) { var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(st, st, st), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
  lf(-7, 12, 6, 9, 5, 15);   /* helles Fenster: der scharfe Glanzpunkt auf jeder Kugel */ lf(8, 9, -6, 7, 3, 2.2); lf(0, 6, 14, 14, 2, 1.4); lf(-12, 3, -4, 3, 8, 1.2);
  var pm = new T.PMREMGenerator(this.r);
  if (this.umgebung) this.umgebung.dispose();
  this.umgebung = pm.fromScene(es, 0.03).texture; pm.dispose();
  es.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  sz.environment = this.umgebung; sz.environmentIntensity = 0.95;
  this.baueBrett();
  this.male();
};
/* Der Nebel beginnt immer erst HINTER dem Brett. Hochkant steht die Kamera viel weiter weg – mit festen Werten lag das
   ganze Brett samt Kugeln im dunklen Nebel (sein Handy-Bild vom 22.12.). */
Welt.prototype.nebelStellen = function () { var f = this.szene.fog; if (f) { f.near = (this.abst || 26) + 12; f.far = (this.abst || 26) + 60; } };
Welt.prototype.texNeu = function () { this.baueBrett(); };

/* Holz- oder Steintextur als Bild (einmal je Welt) */
Welt.prototype.textur = function (art, farben, gr, seed, wieder) {
  var c = leinwand(gr, muster(art, farben, gr, seed));
  var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  if (wieder) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(wieder, wieder); }
  return t;
};

function hexForm(rad, rund) {
  var s = new T.Shape(), k, a, p = [];
  for (k = 0; k < 6; k++) { a = k * Math.PI / 3; p.push([Math.cos(a) * rad, Math.sin(a) * rad]); }
  /* abgerundete Ecken */
  for (k = 0; k < 6; k++) {
    var A = p[(k + 5) % 6], B = p[k], C = p[(k + 1) % 6];
    var ax = B[0] + (A[0] - B[0]) * rund / rad, ay = B[1] + (A[1] - B[1]) * rund / rad, cx = B[0] + (C[0] - B[0]) * rund / rad, cy = B[1] + (C[1] - B[1]) * rund / rad;
    if (k === 0) s.moveTo(ax, ay); else s.lineTo(ax, ay);
    s.quadraticCurveTo(B[0], B[1], cx, cy);
  }
  s.closePath();
  return s;
}
function hexPfad(rad, rund) { var f = hexForm(rad, rund), p = new T.Path(); p.curves = f.curves; return p; }

Welt.prototype.leereGruppe = function (g) {
  while (g.children.length) {
    var m = g.children.pop();
    m.traverse(function (o) { if (o.geometry && !o.geteilt) o.geometry.dispose(); if (o.material && !o.stoffGeteilt) { [].concat(o.material).forEach(function (x) { if (x.map) x.map.dispose(); if (x.normalMap) x.normalMap.dispose(); if (x.roughnessMap) x.roughnessMap.dispose(); x.dispose(); }); } });
  }
};

/* Brett, Rinne und Tisch neu bauen (Löcher kommen aus dem aktuellen Spiel).
   Das Brett ist wie gegossen: glatter, sanft glänzender Werkstoff in der Farbe der Welt, jede Mulde ein echter runder Napf
   mit heller Lippe – so sieht man jeden Platz, auch wenn er leer ist. */
Welt.prototype.baueBrett = function () {
  var th = this.th, g = this.brettGruppe, loch = this.loecher || {}, i, p;
  this.leereGruppe(g);
  /* Tisch */
  var tt = this.textur(th.tisch[0], th.tisch[1], this.handy ? 512 : 1024, 5, 3);
  var tisch = new T.Mesh(new T.PlaneGeometry(90, 90), new T.MeshStandardMaterial({ map: tt, roughness: th.tisch[0] === 'filz' ? 0.95 : th.tisch[0] === 'marmor' ? 0.22 : th.tisch[0] === 'stein' ? 0.7 : 0.55 }));
  tisch.rotation.x = -Math.PI / 2; tisch.position.y = -0.62; tisch.receiveShadow = true; g.add(tisch);

  /* feine Körnung, damit die Fläche wie echter Guss wirkt und nicht wie glattes Rechner-Plastik */
  var korn = this.textur('stein', ['#ffffff', '#dedede', '#f4f4f4'], 256, 9, 0.42);
  var stoff = new T.MeshPhysicalMaterial({ color: th.brett, map: korn, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.24 });
  /* Spielfläche seidenmatt (Spiegel-Lack würde in jeder Mulde den dunklen Raum spiegeln) */
  var flStoff = new T.MeshStandardMaterial({ color: th.brett, map: korn, roughness: 0.5, envMapIntensity: 0.7 });
  var sockStoff = flStoff.clone(); sockStoff.polygonOffset = true; sockStoff.polygonOffsetFactor = 2; sockStoff.polygonOffsetUnits = 4;
  var muldenStoff = flStoff.clone();   /* Licht und Schatten machen die Mulden sichtbar – ohne Zusatzfärbung wirkt es am natürlichsten */
  var bt = 0.05;
  /* Unterbau bis zum Rinnenboden */
  var unter = new T.Mesh(new T.ExtrudeGeometry(hexForm(RO, 0.55), { depth: HG - 0.005 + 0.62 - 2 * bt, bevelEnabled: true, bevelThickness: bt, bevelSize: 0.05, bevelSegments: 3, curveSegments: 8 }), stoff);
  unter.rotation.x = -Math.PI / 2; unter.position.y = -0.62 + bt; unter.castShadow = true; unter.receiveShadow = true; g.add(unter);
  /* Rinnenboden (dunkler) */
  var rb = new T.Mesh(new T.ShapeGeometry(hexForm(RG + 0.02, 0.5), 8), new T.MeshStandardMaterial({ color: th.rinne, roughness: 0.7 }));
  rb.rotation.x = -Math.PI / 2; rb.position.y = HG; rb.receiveShadow = true; g.add(rb);
  /* Außenrand */
  var rf = hexForm(RO, 0.55); rf.holes.push(hexPfad(RG, 0.5));
  var rand = new T.Mesh(new T.ExtrudeGeometry(rf, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3, curveSegments: 8 }), stoff);
  rand.rotation.x = -Math.PI / 2; rand.position.y = HG; rand.castShadow = true; rand.receiveShadow = true; g.add(rand);
  /* Sockel = Rahmen um die Spielfläche; innen ausgespart (dort liegt das Netz mit den Mulden, sonst würde er sie zudecken) */
  var sf = hexForm(RP - 0.06, 0.35); sf.holes.push(this.spielUmriss());
  var sock = new T.Mesh(new T.ExtrudeGeometry(sf, { depth: Math.abs(HG) - 0.04, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.06, bevelSegments: 3, curveSegments: 12 }), sockStoff);
  sock.rotation.x = -Math.PI / 2; sock.position.y = HG; sock.castShadow = false; sock.receiveShadow = true; g.add(sock);
  /* Spielfläche mit echten Mulden */
  var fl = new T.Mesh(this.muldenGeo(loch), muldenStoff);
  fl.position.y = HP + 0.002; fl.receiveShadow = true; g.add(fl);
  this.oben = fl;
  /* Löcher: dunkler Schacht nach unten */
  var schacht = new T.MeshStandardMaterial({ color: th.rinne, roughness: 0.95, side: T.DoubleSide }), boden = new T.MeshBasicMaterial({ color: 0x020202 });
  var lh = -0.03 - (HG + 0.006);
  for (i in loch) {
    p = zelleXZ(+i);
    var rohr = new T.Mesh(new T.CylinderGeometry(LR, LR, lh, 36, 1, true), schacht); rohr.position.set(p.x, HP - 0.03 - lh / 2, p.z); g.add(rohr);
    var bd = new T.Mesh(new T.CircleGeometry(LR, 36), boden); bd.rotation.x = -Math.PI / 2; bd.position.set(p.x, HG + 0.006, p.z); g.add(bd);
  }
  this.male();
};

/* Spielfläche als Netz: je Platz Ringe um die Mitte – innen der Napf, dann eine feine helle Lippe, außen glatt bis zur Grenze
   zum Nachbarplatz (Sechseck); in alle sechs Richtungen läuft eine flache Rille zum Nachbarn, durch die die Kugel rollt.
   Die Winkel liegen dicht an den Rillen, die Grenzpunkte zweier Nachbarn genau aufeinander – daher keine Ritzen. */
Welt.prototype.muldenGeo = function (loch) {
  var pos = [], col = [], uv = [], idx = [], i, k, j, s;
  var off = this.handy ? [-30, -22, -15, -10, -6, -3, 0, 3, 6, 10, 15, 22] : [-30, -25, -20, -15, -10, -7.5, -5, -2.5, 0, 2.5, 5, 7.5, 10, 15, 20, 25], wink = [];
  for (s = 0; s < 6; s++) off.forEach(function (o) { wink.push((s * 60 + o) * Math.PI / 180); });
  var seg = wink.length;
  var napf = (this.handy ? [0, 0.22, 0.42, 0.6, 0.75, 0.87, 0.95, 1] : [0, 0.16, 0.32, 0.47, 0.6, 0.72, 0.83, 0.92, 1]).map(function (f) { return [f * MR, 0.8 + 0.18 * Math.pow(f, 1.5)]; });
  var normal = napf.concat([[MR + 0.018, 1.04], [MR + 0.035, 1.08], [MR + 0.052, 1.04], [MR + 0.07, 1], [-0.35, 1], [-0.7, 1], [-1, 1]]);
  var lochR = [[LR, 0.45], [LR + 0.012, 0.75], [LR + 0.03, 0.97], [-0.5, 1], [-1, 1]];
  function rand(a) { var d = a - Math.round(a / (Math.PI / 3)) * (Math.PI / 3); return 0.5 / Math.cos(d); }
  function punkt(x, y, z, h) { pos.push(x, y, z); col.push(h, h, h); uv.push(x, -z); return pos.length / 3 - 1; }
  function drei(a, b, c) {
    var ax = pos[a * 3], az = pos[a * 3 + 2], bx = pos[b * 3] - ax, bz = pos[b * 3 + 2] - az, cx = pos[c * 3] - ax, cz = pos[c * 3 + 2] - az;
    if (bz * cx - bx * cz >= 0) idx.push(a, b, c); else idx.push(a, c, b);   /* Fläche zeigt nach oben */
  }
  for (i = 0; i < K.N; i++) {
    var z = zelleXZ(i), ringe = loch[i] ? lochR : normal, vor = null, rc = 0;
    for (j = 0; j < ringe.length; j++) {
      var R = ringe[j], akt = [];
      if (R[0] === 0) { var m = punkt(z.x, muldeH(0), z.z, R[1]); for (k = 0; k < seg; k++) akt.push(m); }
      else {
        if (R[0] > 0) rc = R[0];
        for (k = 0; k < seg; k++) {
          var a = wink[k], r = R[0] > 0 ? R[0] : rc + (rand(a) - rc) * -R[0], ph = platzH(i, r, a, loch);
          akt.push(punkt(z.x + Math.cos(a) * r, ph.h, z.z + Math.sin(a) * r, R[1] + (Math.min(R[1], 0.95) - R[1]) * ph.w));
        }
      }
      if (vor) for (k = 0; k < seg; k++) {
        var k1 = (k + 1) % seg;
        if (vor[k] === vor[k1]) drei(vor[k], akt[k], akt[k1]);
        else { drei(vor[k], akt[k], akt[k1]); drei(vor[k], akt[k1], vor[k1]); }
      }
      vor = akt;
    }
  }
  var geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
};
/* Umriss aller Plätze zusammen (Außenkanten der äußeren Sechseck-Felder) als Pfad in Form-Koordinaten (x, -z) */
Welt.prototype.spielUmriss = function () {
  var R = 1 / SQ3, weiter = {}, start = null, i, s;
  function sch(x, z) { return Math.round(x * 1000) + ',' + Math.round(z * 1000); }
  for (i = 0; i < K.N; i++) for (s = 0; s < 6; s++) {
    var dv = K.D[RICHT[s]]; if (K.idx(K.Q[i] + dv[0], K.RR[i] + dv[1]) >= 0) continue;
    var c = zelleXZ(i), a0 = (s * 60 - 30) * Math.PI / 180, a1 = (s * 60 + 30) * Math.PI / 180;
    var p0 = [c.x + Math.cos(a0) * R, c.z + Math.sin(a0) * R], p1 = [c.x + Math.cos(a1) * R, c.z + Math.sin(a1) * R];
    weiter[sch(p0[0], p0[1])] = p1; if (!start) start = p0;
  }
  var pfad = new T.Path(), p = start, n = 0;
  pfad.moveTo(p[0], -p[1]);
  do { p = weiter[sch(p[0], p[1])]; if (!p) break; pfad.lineTo(p[0], -p[1]); n++; } while (sch(p[0], p[1]) !== sch(start[0], start[1]) && n < 400);
  return pfad;
};
/* Wie hoch liegt die Kugelmitte an Stelle x/z, wenn sie in Richtung dx/dz rollt? (Sie liegt auf der Rille auf.) */
Welt.prototype.auflage = function (x, z, dx, dz) {
  var l = Math.sqrt(dx * dx + dz * dz) || 1, best = -9, loch = this.loecher || {};
  dx /= l; dz /= l;
  for (var s = -0.42; s <= 0.4201; s += 0.06) {
    var px = x + dx * s, pz = z + dz * s, i = hexRund(px, pz);
    if (i < 0) { if (hexAbstand(px, pz) <= PLATTE_IN) best = Math.max(best, HP + Math.sqrt(KR * KR - s * s)); continue; }
    var c = zelleXZ(i), ex = px - c.x, ez = pz - c.z, ph = platzH(i, Math.sqrt(ex * ex + ez * ez), Math.atan2(ez, ex), loch);
    if (ph) best = Math.max(best, HP + ph.h + Math.sqrt(KR * KR - s * s));
  }
  return best;
};

/* ───── Kugeln ───── */
Welt.prototype.setzeSatz = function (name, farbe1) {
  var s = SAETZE[name] || SAETZE.klassisch, W = this;
  this.satz = SAETZE[name] ? name : 'klassisch';
  if (farbe1 !== undefined) this.farbe1 = farbe1;
  if (this.stoffe) this.stoffe.forEach(function (m) { m.dispose(); });
  this.stoffe = [kugelStoff(s.k[0], this.handy), kugelStoff(s.k[1], this.handy)];
  /* vorhandene Kugeln umfärben */
  this.kugelGruppe.children.forEach(function (m) { if (m.userData.seite) m.material = W.stoffFuer(m.userData.seite); });
  this.male();
};
Welt.prototype.stoffFuer = function (seite) { return this.stoffe[(seite === 1 ? this.farbe1 : 1 - this.farbe1)]; };
Welt.prototype.neueKugel = function (wert) {
  var seite = wert & 3, m;
  if (seite === 3) {
    m = new T.Mesh(this.steinGeo, this.steinStoff); m.geteilt = true; m.stoffGeteilt = true;
    m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
  } else {
    m = new T.Mesh(this.kugelGeo, this.stoffFuer(seite)); m.geteilt = true; m.stoffGeteilt = true;
    if (wert & 4) {   /* Königskugel: goldener Gürtel */
      var kr = new T.Mesh(this.kroneGeo, this.gold); kr.geteilt = true; kr.stoffGeteilt = true; kr.rotation.x = Math.PI / 2; kr.castShadow = true; m.add(kr);
      var kr2 = kr.clone(); kr2.rotation.set(0, 0, 0); kr2.scale.setScalar(0.995); m.add(kr2);
    }
  }
  m.castShadow = true; m.receiveShadow = true;
  m.userData.seite = seite; m.userData.wert = wert;
  this.kugelGruppe.add(m);
  return m;
};
/* Ganzes Brett aus einem Spielstand aufstellen (ohne Bewegung) */
Welt.prototype.aufstellen = function (b) {
  var W = this, i;
  var lo = {}; for (i = 0; i < K.N; i++) if (b.loch[i]) lo[i] = 1;
  var lk = Object.keys(lo).join(','), alt = Object.keys(this.loecher || {}).join(',');
  this.loecher = lo;
  if (lk !== alt) this.baueBrett();
  this.leereGruppe(this.kugelGruppe); this.kugeln = {}; this.rinne = { 1: [], 2: [] }; this.rinneK = []; this.gewaehlt = {};
  this.anims.forEach(function (a) { a.vorbei = true; }); this.anims = [];
  for (i = 0; i < K.N; i++) if (b.f[i]) { var m = this.neueKugel(b.f[i]), p = zelleXZ(i); m.position.set(p.x, (b.f[i] & 3) === 3 ? KY - 0.1 : KY, p.z); this.kugeln[i] = m; }
  /* schon hinausgeschobene Kugeln liegen in der Rinne */
  var verl = this.verloren || function () { return []; };
  [1, 2].forEach(function (s) {
    var o = 3 - s, n = b.aus[o];
    for (var j = 0; j < n; j++) { var m = W.neueKugel(o | (j === 0 && b.kweg[o] ? 4 : 0)), u = W.rinnenU(s, W.rinne[s].length), p = ringPunkt(u, 0); m.position.set(p.x, BODEN_Y, p.z); W.rinne[s].push(m); W.inRinne(m, u, 0, 0).ruht = true; }
  });
  this.markieren([]); this.zeigeZiele([]); this.zeigeBlick([]);
  this.male();
};
/* ───── Rinne: Mittellinie als Sechseck mit runden Ecken. Maß u = 0…6 (eine Einheit = eine Kante, Ecke k bei u = k) ───── */
var RM = (RP + RG) / 2;                     /* Eckabstand der Rinnen-Mitte */
var PLATTE_IN = (RP - 0.06) * SQ3 / 2;      /* Innenradius der Spielplatte – über diese Kante kippen die Kugeln */
var WAND_IN = RG * SQ3 / 2 - KR - 0.01;     /* bis hier kommt die Kugelmitte an die Außenwand der Rinne */
var BODEN_Y = HG + KR + 0.005;              /* Kugelmitte auf dem Rinnenboden */
var NORMALE = [0, 1, 2, 3, 4, 5].map(function (k) { var a = Math.PI / 6 + k * Math.PI / 3; return { x: Math.cos(a), z: Math.sin(a) }; });
function hexAbstand(x, z) { var m = -9; for (var k = 0; k < 6; k++) m = Math.max(m, x * NORMALE[k].x + z * NORMALE[k].z); return m; }
function ecke(k) { var a = (((k % 6) + 6) % 6) * Math.PI / 3; return { x: RM * Math.cos(a), z: RM * Math.sin(a) }; }
function ringRoh(u) { var k = Math.floor(u), t = u - k, a = ecke(k), b = ecke(k + 1); return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }; }
var ECKRUND = 0.09;
function ringQ(u) {
  u = ((u % 6) + 6) % 6;
  var k = Math.round(u), d = u - k;
  if (Math.abs(d) >= ECKRUND) return ringRoh(u);
  var p0 = ringRoh(k - ECKRUND), p1 = ecke(k), p2 = ringRoh(k + ECKRUND), s = (d + ECKRUND) / (2 * ECKRUND), r = 1 - s;
  return { x: r * r * p0.x + 2 * r * s * p1.x + s * s * p2.x, z: r * r * p0.z + 2 * r * s * p1.z + s * s * p2.z };
}
function ringU(x, z) {
  var a = Math.atan2(z, x); if (a < 0) a += 2 * Math.PI;
  var k = Math.min(5, Math.floor(a / (Math.PI / 3))), p = ecke(k), q = ecke(k + 1), ex = q.x - p.x, ez = q.z - p.z;
  return k + clamp(((x - p.x) * ex + (z - p.z) * ez) / (ex * ex + ez * ez), 0, 1);
}
function ringTangente(u) { var a = ringQ(u - 0.01), b = ringQ(u + 0.01), dx = b.x - a.x, dz = b.z - a.z, l = Math.sqrt(dx * dx + dz * dz) || 1; return { x: dx / l, z: dz / l }; }
/* Punkt in der Rinne: u entlang, rho = wie weit nach außen (zur Wand, senkrecht zur Kante) */
function ringPunkt(u, rho) { var q = ringQ(u), tg = ringTangente(u); return { x: q.x + rho * tg.z, z: q.z - rho * tg.x }; }
function ringRho(u, x, z) { var q = ringQ(u), tg = ringTangente(u); return (x - q.x) * tg.z - (z - q.z) * tg.x; }
function uAbstand(du) { du = ((du % 6) + 6) % 6; return du >= 3 ? du - 6 : du; }
var ABSTAND = 2 * KR + 0.02;                /* so dicht liegen zwei Kugeln in der Rinne */
var REIBUNG = 1.15;                         /* so schnell bremst eine Kugel in der Rinne ab */
var RHO_MAX = WAND_IN - RM * SQ3 / 2;       /* weiter nach außen geht es nicht (Wand) */

/* Platz in der Rinne beim Aufstellen: Seite 1 vorne (bei dir), Seite 2 hinten – von der Mitte abwechselnd nach außen */
Welt.prototype.rinnenU = function (s, n) {
  var j = n === 0 ? 0 : (n % 2 ? 1 : -1) * Math.ceil(n / 2), du = KR * 2.08 / RM;
  return s === 1 ? 1.5 - j * du : 4.5 + j * du;
};
Welt.prototype.rinnenPlatz = function (s, n) { var p = ringPunkt(this.rinnenU(s, n), 0); return new T.Vector3(p.x, BODEN_Y, p.z); };
/* freier Platz in der Rinne möglichst nah bei u */
Welt.prototype.freiesU = function (u) {
  var belegt = this.rinneK || [];
  for (var k = 0; k < 60; k++) {
    var c = u + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * ABSTAND / RM * 0.5;
    if (belegt.every(function (b) { return Math.abs(uAbstand(b.u - c)) * RM >= ABSTAND; })) return c;
  }
  return u;
};
/* ───── Rinnen-Physik: Kugeln rollen in der Rinne aus, stoßen sich an (Klack), die getroffene rollt weiter ─────
   Jede Kugel in der Rinne: u (wo), v (Tempo entlang der Rinne), rho (Abstand zur Mitte, federt zurück). */
Welt.prototype.rinnenSchritt = function (dt) {
  var L = this.rinneK || [], W = this, aktiv = false, n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n, i, j, k;
  for (k = 0; k < n; k++) {
    for (i = 0; i < L.length; i++) {
      var a = L[i]; if (!a.v && Math.abs(a.rho - a.rhoZiel) < 0.002) continue;
      var bremse = REIBUNG * h; a.v = Math.abs(a.v) <= bremse ? 0 : a.v - (a.v > 0 ? bremse : -bremse);
      if (Math.abs(a.v) < 0.03) a.v = 0;
      a.u = ((a.u + a.v * h / RM) % 6 + 6) % 6;
      if (a.rhoTempo) a.rho += clamp(a.rhoZiel - a.rho, -a.rhoTempo * h, a.rhoTempo * h);
      else a.rho += (a.rhoZiel - a.rho) * Math.min(1, h / 0.07);
    }
    /* Stöße: zwei Kugeln zu dicht und aufeinander zu → Tempo tauschen (fast wie beim Kugelpendel) */
    for (i = 0; i < L.length; i++) for (j = i + 1; j < L.length; j++) {
      var A = L[i], B = L[j], d = uAbstand(B.u - A.u) * RM, ad = Math.abs(d);
      if (ad >= ABSTAND) continue;
      /* räumlich: liegt eine noch höher oder weiter innen (kippt gerade über die Kante), dürfen sie entlang der Rinne näher sein */
      var dr = B.rho - A.rho, dy = B.m.position.y - A.m.position.y, quer = dr * dr + dy * dy;
      if (quer >= ABSTAND * ABSTAND) continue;
      var noetig = Math.sqrt(ABSTAND * ABSTAND - quer);
      if (ad >= noetig) continue;
      var sg = d >= 0 ? 1 : -1, rel = (A.v - B.v) * sg;          /* > 0: sie kommen sich näher */
      if (rel > 0) {
        var mit = (A.v + B.v) / 2, halb = 0.86 * (A.v - B.v) / 2;
        A.v = mit - halb; B.v = mit + halb;
        if (rel > 0.12 && W.tonFn) W.tonFn('stoss', Math.min(1, rel / 2.2));
      }
      /* nie ineinander: beide gleich weit auseinanderschieben */
      var weg = (noetig - ad) / 2 / RM;
      A.u -= sg * weg; B.u += sg * weg; A.ruht = B.ruht = false;
    }
  }
  L.forEach(function (a) {
    var bewegt = a.v || Math.abs(a.rho - a.rhoZiel) > 0.002;
    if (bewegt) aktiv = true;
    if (a.gesteuert || (!bewegt && a.ruht)) return;
    var m = a.m, q = ringPunkt(a.u, a.rho), px = m.position.x, pz = m.position.z;
    m.position.set(q.x, BODEN_Y, q.z);
    var dx = q.x - px, dz = q.z - pz, l = Math.sqrt(dx * dx + dz * dz);
    if (l > 1e-5 && l < 1) m.rotateOnWorldAxis(new T.Vector3(dz / l, 0, -dx / l), l / KR);
    a.ruht = !bewegt;
  });
  return aktiv;
};
Welt.prototype.inRinne = function (m, u, rho, v) {
  var a = { m: m, u: u, rho: rho, rhoZiel: clamp(rho * 0.3, -0.03, 0.04), v: v || 0, gesteuert: false, ruht: false };
  (this.rinneK = this.rinneK || []).push(a);
  return a;
};

/* ───── Auswahl, Ziele, Gegner-Blick ───── */
Welt.prototype.markieren = function (zellen) {
  var W = this, vorher = this.gewaehlt || {};
  (this.wahlRinge || []).forEach(function (r) { W.markGruppe.remove(r); });
  this.wahlRinge = []; this.gewaehlt = {};
  zellen.forEach(function (i) {
    var m = W.kugeln[i]; if (!m) return;
    var p = zelleXZ(i);
    W.gewaehlt[i] = 1;
    /* frisch gewählt: die Kugel wippt einmal kurz in ihrer Mulde (sie schwebt nicht – Kugeln liegen immer auf) */
    if (!vorher[i]) W.bahn(m, { dauer: 0.45, dir: { x: 0, z: 1 }, weg: function (t) { return { x: p.x, z: p.z + 0.055 * Math.exp(-t / 0.1) * Math.sin(2 * Math.PI * t / 0.22) }; }, dann: function () { m.position.set(p.x, KY, p.z); } });
    var ring = new T.Mesh(W.wahlGeo, W.wahlStoff); ring.geteilt = true; ring.stoffGeteilt = true;
    ring.rotation.x = Math.PI / 2; ring.position.set(p.x, 0.045, p.z); W.markGruppe.add(ring); W.wahlRinge.push(ring);
  });
  this.male();
};
/* Ziele: [{x, z, y, winkel, art ('zug'|'schub'|'raus'), zug}] */
Welt.prototype.marke = function (z, gruppe) {
  var mat = new T.MeshBasicMaterial({ map: this.pfeile[z.art] || this.pfeile.zug, transparent: true, depthWrite: false, depthTest: z.y > 0.5 ? false : true });
  var m = new T.Mesh(this.markGeo, mat); m.geteilt = true;
  m.rotation.x = -Math.PI / 2; m.rotation.z = z.winkel;
  m.position.set(z.x, z.y || 0.04, z.z); m.renderOrder = z.y > 0.5 ? 5 : 1;
  if (z.gross) m.scale.setScalar(z.gross);
  m.userData.ziel = z; gruppe.push(m); this.markGruppe.add(m);
  return m;
};
Welt.prototype.zeigeZiele = function (liste) {
  var W = this;
  (this.zielMarken || []).forEach(function (m) { W.markGruppe.remove(m); m.material.dispose(); });
  this.zielMarken = [];
  liste.forEach(function (z) { W.marke(z, W.zielMarken); });
  this.male();
};
/* Gegner-Blick: Schublinie (flach auf dem Brett), Ring um die Kugel, die fallen würde, Pfeil obendrauf */
Welt.prototype.zeigeBlick = function (liste) {
  var W = this;
  (this.blickMarken || []).forEach(function (m) { W.markGruppe.remove(m); m.material.dispose(); if (m.eigenGeo) m.geometry.dispose(); });
  this.blickMarken = [];
  liste.forEach(function (z) {
    z.blick = true;
    var farbe = z.art === 'chance' ? 0x34d872 : z.art === 'raus' ? 0xff2438 : 0xff7a3a;
    if (z.linie) {
      var L = z.linie, dx = L.x2 - L.x1, dz = L.z2 - L.z1, len = Math.sqrt(dx * dx + dz * dz);
      var mm = new T.Mesh(new T.PlaneGeometry(len, z.stark ? 0.2 : 0.13), new T.MeshBasicMaterial({ color: farbe, transparent: true, opacity: z.stark ? 0.55 : 0.36, depthWrite: false }));
      mm.eigenGeo = true; mm.rotation.x = -Math.PI / 2; mm.rotation.z = Math.atan2(-dz, dx);
      mm.position.set((L.x1 + L.x2) / 2, 0.04, (L.z1 + L.z2) / 2); mm.renderOrder = 2;
      W.blickMarken.push(mm); W.markGruppe.add(mm);
    }
    if (z.ring) {
      var r = new T.Mesh(W.ringGeo, new T.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0.95 })); r.geteilt = true;
      r.rotation.x = Math.PI / 2; r.position.set(z.ring.x, 0.035, z.ring.z); r.scale.set(1.12, 1.12, 2.2);
      W.blickMarken.push(r); W.markGruppe.add(r);
    }
    W.marke(z, W.blickMarken);
  });
  this.male();
};
/* Richtung d (0..5) als Drehwinkel einer flach liegenden Marke (Pfeil zeigt im Bild nach +x) */
Welt.prototype.winkel = function (d) { var v = K.D[d], x = S * (v[0] + v[1] / 2), z = S * (SQ3 / 2) * v[1]; return Math.atan2(-z, x); };
Welt.prototype.zelle = zelleXZ;

/* Bildschirmpunkt → Mulde (oder -1); zusätzlich die nächste Zielmarke im Umkreis */
Welt.prototype.treffer = function (cx, cy) {
  var b = this.r.domElement.getBoundingClientRect();
  this.v2.set((cx - b.left) / b.width * 2 - 1, -((cy - b.top) / b.height) * 2 + 1);
  this.ray.setFromCamera(this.v2, this.cam);
  var p = new T.Vector3(), erg = { zelle: -1, ziel: null };
  if (this.ray.ray.intersectPlane(this.ebene, p)) erg.zelle = hexRund(p.x, p.z);
  /* Zielmarken großzügig treffen (Bildschirmabstand) */
  var best = null, bd = 1e9, v = new T.Vector3(), W = this;
  (this.zielMarken || []).forEach(function (m) {
    v.copy(m.position).project(W.cam);
    var sx = (v.x + 1) / 2 * b.width + b.left, sy = (1 - v.y) / 2 * b.height + b.top, d = Math.hypot(sx - cx, sy - cy);
    if (d < bd) { bd = d; best = m; }
  });
  var mulde = this.muldePixel();
  if (best && bd < mulde * 0.62) erg.ziel = best.userData.ziel;
  erg.mulde = mulde;
  return erg;
};
/* ungefähre Größe einer Mulde in Bildpunkten */
Welt.prototype.muldePixel = function () {
  var a = new T.Vector3(0, KY, 0).project(this.cam), c = new T.Vector3(S, KY, 0).project(this.cam);
  return Math.abs(c.x - a.x) / 2 * this.gr.w;
};
/* Bildschirmpunkt einer Mulde (für Sprechblasen, Hand im Training) */
Welt.prototype.aufSchirm = function (i, hoch) {
  var p = zelleXZ(i), v = new T.Vector3(p.x, KY + (hoch || 0), p.z).project(this.cam), b = this.r.domElement.getBoundingClientRect();
  return { x: b.left + (v.x + 1) / 2 * b.width, y: b.top + (1 - v.y) / 2 * b.height };
};

/* ───── Bewegung: kleine echte Physik ─────
   Waagrecht folgt jede Kugel einem Weg (Anlauf, Schwung, Nachwippen), senkrecht liegt sie immer auf der Oberfläche auf:
   sie klettert aus der Mulde, rollt durch die Rille, kippt über Kanten und fällt mit Schwerkraft (Rinne, Loch).
   In einer Kette schiebt die hintere Kugel die vordere – nie ineinander. */
function hermite(u, v1) { u = clamp(u, 0, 1); var b = v1 - 2; return (1 - b) * u * u + b * u * u * u; }
/* rollt in die Mulde am Ziel: v1 = Schwung beim Ankommen (1 = gleichmäßig), danach wippt sie aus */
function rollWeg(start, ziel, verz, T1, v1, wippen) {
  var dx = ziel.x - start.x, dz = ziel.z - start.z;
  return function (t) {
    var u = t - verz, s;
    if (u <= 0) s = 0;
    else if (u < T1) s = hermite(u / T1, v1);
    else { u -= T1; s = wippen === false ? 1 : 1 + (v1 / T1) / 16 * Math.exp(-6.5 * u) * Math.sin(16 * u); }
    return { x: start.x + dx * s, z: start.z + dz * s };
  };
}
Welt.prototype.bahn = function (obj, o) {
  this.anims.forEach(function (a) { if (a.obj === obj) a.vorbei = true; });
  this.anims = this.anims.filter(function (a) { return a.obj !== obj; });
  var a = { obj: obj, t: 0, dauer: o.dauer, weg: o.weg, dir: o.dir || { x: 1, z: 0 }, hinter: o.hinter || null, kette: o.kette || 99,
            ev: (o.ev || []).slice().sort(function (x, y) { return x.t - y.t; }), dann: o.dann, skala: o.skala, landen: o.landen, jeBild: o.jeBild, ende: o.ende,
            y: obj.position.y, vy: 0 };
  this.anims.push(a); this.wecke();
  return a;
};
/* Worauf liegt eine Kugel an dieser Stelle? Spielplatte (Mulden, Rillen, Kanten, Löcher) oder Rinnenboden */
Welt.prototype.stuetze = function (x, z, d) {
  var s = this.auflage(x, z, d.x, d.z);
  if (hexAbstand(x, z) > PLATTE_IN - 0.35) s = Math.max(s, BODEN_Y);
  return s < -1 ? KY - 1.2 : s;
};
/* wann hat eine Kugel (Weg hermite) den Spalt zur nächsten Kugel zugerollt? */
function kontakt(T1, v1, spalt) { var lo = 0, hi = 1; for (var k = 0; k < 24; k++) { var m = (lo + hi) / 2; if (hermite(m, v1) < spalt) lo = m; else hi = m; } return lo * T1; }
function richtung(dIdx) { var v = K.D[dIdx]; return { x: S * (v[0] + v[1] / 2), z: S * (SQ3 / 2) * v[1] }; }

/* Einen Zug zeigen: liste aus kern.bewegung(); fertig() wenn alles liegt. ton(art, stärke, dauer) für Klänge. */
Welt.prototype.zug = function (liste, fertig, ton) {
  var W = this, warte = 0.5, i;
  var gegnerDabei = liste.some(function (l) { return l.gegner; });
  var kette = liste.length > 1 && liste[0].nach === liste[1].von;           /* in Linie (sonst seitwärts) */
  this.tonFn = ton || null;
  if (ton) ton(gegnerDabei ? 'schub' : 'roll', liste.length, gegnerDabei ? 0.4 : 0.36);
  var neu = {}, vorige = null, nGegner = 0, tKontakt = kontakt(0.4, 0.45, S - 2 * KR - 0.004);
  liste.forEach(function (l, j) {
    var m = W.kugeln[l.von]; if (!m) return;
    var d = richtung(l.d), start = { x: m.position.x, z: m.position.z }, a;
    var verz = 0, T1 = 0.36, v1 = 0.6;
    if (!kette && liste.length > 1) { verz = Math.random() * 0.03; T1 = 0.35 + Math.random() * 0.04; v1 = 0.55 + Math.random() * 0.15; }
    else if (kette) v1 = 0.56 + Math.random() * 0.08;
    if (gegnerDabei) {
      /* die eigenen schieben gleichmäßig, die gegnerischen werden angestoßen: später los, mehr Schwung, die vorderste am meisten */
      if (l.gegner) { verz = tKontakt + 0.012 * nGegner; T1 = 0.4 - verz * 0.5; v1 = j === liste.length - 1 ? 1.05 : 0.8; nGegner++; }
      else { T1 = 0.4; v1 = 0.45; }
    }
    if (!l.raus) {
      var z = zelleXZ(l.nach);
      a = W.bahn(m, { dauer: verz + T1 + 0.45, dir: d, hinter: kette ? vorige : null, weg: rollWeg(start, z, verz, T1, v1),
        dann: function () { m.position.set(z.x, KY, z.z); } });
      neu[l.nach] = m;
    } else if (l.loch >= 0) {
      /* ins Loch: rollt hin, kippt über den Lochrand und fällt hinunter – taucht dann in der Rinne auf */
      var lp = zelleXZ(l.loch), Tl = 0.4, sammler = (m.userData.seite === 1 ? 2 : 1);
      a = W.bahn(m, { dauer: verz + Tl + 0.4, dir: d, hinter: kette ? vorige : null, weg: rollWeg(start, lp, verz, Tl, 1.0, false),
        ev: [{ t: verz + Tl * 0.85, fn: function () { if (ton) ton('loch', 1); } }],
        dann: function () {
          var u = W.freiesU(sammler === 1 ? 1.5 : 4.5), q = ringPunkt(u, 0.02), R = W.inRinne(m, u, 0.02, 0); R.gesteuert = true;
          m.position.set(q.x, BODEN_Y + 0.35, q.z); m.scale.setScalar(0.01);
          W.bahn(m, { dauer: 0.6, dir: ringTangente(u), weg: function () { return q; }, skala: function (t) { return aus(t / 0.28); },
            landen: function () { if (ton) ton('abgelegt', 1); }, dann: function () { R.gesteuert = false; } });
        } });
      warte = Math.max(warte, verz + Tl + 0.35);
    } else {
      /* über den Rand: rollt über die Plattenkante, kippt und plumpst in die Rinne, prallt an der Außenwand ab und rollt
         darin aus. Liegt dort schon eine Kugel im Weg, stößt sie sie an (Klack) – die rollt weiter, wie beim Kugelpendel. */
      var GM = RM * SQ3 / 2, LA = 9;
      NORMALE.forEach(function (n) { var dn = d.x * n.x + d.z * n.z; if (dn > 0.2) LA = Math.min(LA, (GM - (start.x * n.x + start.z * n.z)) / dn); });
      var TA = 0.46, vEnd = 1.15, tB = verz + TA, P = null;
      var gerade = function (t) { var s = t <= verz ? 0 : hermite((t - verz) / TA, vEnd) * LA; return { x: start.x + d.x * s, z: start.z + d.z * s }; };
      var tempo = function (t) { var u = clamp((t - verz) / TA, 0, 1), b = vEnd - 2; return (2 * (1 - b) * u + 3 * b * u * u) * LA / TA; };
      a = W.bahn(m, { dauer: 30, dir: d, hinter: kette ? vorige : null, kette: tB, weg: gerade,
        jeBild: function (an, p, tt) {
          if (P) return ringPunkt(P.u, P.rho);
          var u = ringU(p.x, p.z), nah = false;
          /* trifft sie schon beim Hinunterkippen eine Kugel, die in der Rinne liegt? (die ragen über die Platte hinaus) */
          (W.rinneK || []).forEach(function (b) { var q = ringPunkt(b.u, b.rho); if (Math.hypot(q.x - p.x, b.m.position.y - an.y, q.z - p.z) < ABSTAND + 0.01) nah = true; });
          if (tt < tB && !nah) return p;
          /* ab jetzt rollt sie in der Rinne: Tempo entlang der Rinne bleibt, der Rest geht an die Wand */
          var tg = ringTangente(u), v = tempo(tt), vt = (d.x * tg.x + d.z * tg.z) * v;
          if (Math.abs(vt) < 0.3 * v) vt = (Math.random() < 0.5 ? -1 : 1) * 0.3 * v;
          var nrm = { x: tg.z, z: -tg.x };
          P = W.inRinne(m, u, ringRho(u, p.x, p.z), vt); P.gesteuert = true; P.rhoZiel = 0.02;
          P.rhoTempo = Math.max(1.2, v * Math.abs(d.x * nrm.x + d.z * nrm.z));
          an.kette = 0; an.dir = tg;
          if (ton) { if (nah) ton('stoss', Math.min(1, v / 2.5)); else ton('wand', Math.min(1.2, v * 0.866 / 2.5)); }
          return ringPunkt(P.u, P.rho);
        },
        ende: function (an) { return P && !P.v && Math.abs(P.rho - P.rhoZiel) < 0.003 && Math.abs(an.y - BODEN_Y) < 0.004 && !an.vy; },
        dann: function () { if (P) { P.gesteuert = false; P.ruht = false; } },
        landen: function (v, p) { if (hexAbstand(p.x, p.z) < PLATTE_IN) return false; if (ton) ton('raus', clamp(v / 3, 0.75, 1.2), 0.9); } });
      warte = Math.max(warte, tB + 0.2);
    }
    if (a && gegnerDabei && l.gegner && nGegner === 1) { var nk = liste.length - j; a.ev.unshift({ t: verz, fn: function () { if (ton) ton('klack', nk); } }); }
    vorige = a || vorige;
  });
  liste.forEach(function (l) { if (W.kugeln[l.von] && !neu[l.von]) delete W.kugeln[l.von]; });
  for (i in neu) W.kugeln[i] = neu[i];
  setTimeout(function () { if (!W.tot && fertig) fertig(); }, warte * 1000 + 30);
};

Welt.prototype.wecke = function () {
  if (this.laeuft || this.tot) return;
  this.laeuft = true; this.letzt = 0;
  var W = this;
  requestAnimationFrame(function f(t) { W.bild(t, f); });
};
Welt.prototype.bild = function (t, f) {
  if (this.tot) return;
  var dt = this.letzt ? Math.min(0.034, (t - this.letzt) / 1000) : 0.016; this.letzt = t;
  var W = this, fertig = [], rinneAktiv = this.rinnenSchritt(dt);
  this.anims.forEach(function (a) {
    a.t += dt;
    var tt = Math.min(a.t, a.dauer), o = a.obj, px = o.position.x, pz = o.position.z, p = a.weg(tt);
    /* Kette: liegt die vordere Kugel noch zu dicht an der hinteren, schiebt die hintere sie mit */
    var h = a.hinter;
    if (h && !h.vorbei && h.pos && tt < a.kette) {
      var ab = (p.x - h.pos.x) * a.dir.x + (p.z - h.pos.z) * a.dir.z, min = 2 * KR + 0.004;
      if (ab < min) p = { x: p.x + a.dir.x * (min - ab), z: p.z + a.dir.z * (min - ab) };
    }
    if (a.jeBild) p = a.jeBild(a, p, tt);
    a.pos = p;
    /* senkrecht: auf der Oberfläche aufliegen, über Kanten kippen, mit Schwerkraft fallen, kurz aufprallen */
    var st = W.stuetze(p.x, p.z, a.dir);
    if (a.y > st + 0.003) {
      a.vy -= 40 * dt; a.y += a.vy * dt;
      if (a.y <= st) { var v = -a.vy; a.y = st; a.vy = v > 0.8 ? v * 0.28 : 0; if (a.landen && v > 0.4 && a.landen(v, p) !== false) a.landen = null; }
    } else { a.vy = Math.min(0.4, (st - a.y) / Math.max(dt, 0.008)); a.y = st; }
    o.position.set(p.x, a.y, p.z);
    if (a.skala) o.scale.setScalar(Math.max(0.01, Math.min(1, a.skala(tt))));
    /* sichtbar rollen: Drehung passend zum Weg */
    var dx = p.x - px, dz = p.z - pz, l = Math.sqrt(dx * dx + dz * dz);
    if (l > 1e-5 && l < 1 && o.userData.seite !== 3) o.rotateOnWorldAxis(new T.Vector3(dz / l, 0, -dx / l), l / KR);
    while (a.ev.length && a.ev[0].t <= a.t) a.ev.shift().fn();
    if (a.t >= a.dauer || (a.ende && a.t > 0.1 && a.ende(a))) fertig.push(a);
  });
  if (fertig.length) {
    this.anims = this.anims.filter(function (a) { return fertig.indexOf(a) < 0; });
    fertig.forEach(function (a) { a.vorbei = true; if (a.dann) a.dann(); });
  }
  if (this.halt > 0) this.halt -= dt;
  this.r.render(this.szene, this.cam);
  if (this.anims.length || this.halt > 0 || rinneAktiv) requestAnimationFrame(f); else this.laeuft = false;
};
Welt.prototype.halten = function (sek) { this.halt = Math.max(this.halt, sek); this.wecke(); };
Welt.prototype.male = function () { if (!this.laeuft && !this.tot) this.r.render(this.szene, this.cam); };
Welt.prototype.destroy = function () {
  this.tot = true;
  this.leereGruppe(this.brettGruppe); this.leereGruppe(this.kugelGruppe); this.leereGruppe(this.markGruppe);
  [this.kugelGeo, this.ringGeo, this.wahlGeo, this.kroneGeo, this.markGeo, this.steinGeo].forEach(function (g) { g.dispose(); });
  (this.stoffe || []).forEach(function (m) { m.dispose(); });
  var p = this.pfeile; Object.keys(p).forEach(function (k) { p[k].dispose(); });
  if (this.umgebung) this.umgebung.dispose();
  try { this.r.dispose(); this.r.forceContextLoss(); } catch (e) { /* egal */ }
  if (this.r.domElement.parentNode) this.r.domElement.parentNode.removeChild(this.r.domElement);
};
MD.welt = { THEMEN: THEMEN, SAETZE: SAETZE, KR: KR };
})();
/* ⚫⚪ Murmel-Duell – Teil 3: Klänge (alles selbst erzeugt, keine Dateien)
   Rollen auf dem Brett (gefiltertes Rauschen mit leichtem Rumpeln), Klack von Kugel an Kugel (kurzer harter Anschlag mit
   hellen Obertönen), Plumpsen in die Rinne. Menü und Belohnungen bewusst edel und leise: weiches Holz-Klopfen für Knöpfe,
   warme Holz-Klangstäbe (wie ein kleines Marimba) statt Piepsen, beim Sieg kullern Kugeln in die Schale. Keine Stimmen. */
(function () {
'use strict';
var MD = window.MurmelDuell = window.MurmelDuell || {};
var IOS = /iPhone|iPad|iPod/.test(navigator.userAgent);

function Ton(an, vib) { this.an = an !== false; this.vib = vib !== false; this.laut = 0.9; this.A = null; this.beruehrt = false; }
Ton.prototype.ac = function () {
  if (!this.A) {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    var A = this.A = new AC();
    this.komp = A.createDynamicsCompressor(); this.komp.threshold.value = -16; this.komp.ratio.value = 4;
    this.haupt = A.createGain(); this.haupt.gain.value = this.laut;
    this.haupt.connect(this.komp); this.komp.connect(A.destination);
    /* kurzer Raumhall: ein Tisch in einem Zimmer */
    var len = Math.floor(A.sampleRate * 0.5), ir = A.createBuffer(2, len, A.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = ir.getChannelData(c), y = 0;
      for (var i = 0; i < len; i++) { var k = i / len, a = 0.5 - 0.42 * k; y += a * ((Math.random() * 2 - 1) - y); d[i] = y * Math.pow(1 - k, 3) * 0.9; }
    }
    this.hall = A.createConvolver(); this.hall.buffer = ir;
    this.hallG = A.createGain(); this.hallG.gain.value = 0.16;
    this.hall.connect(this.hallG); this.hallG.connect(this.haupt);
    var nb = A.createBuffer(1, A.sampleRate, A.sampleRate), nd = nb.getChannelData(0);
    for (i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.rausch = nb;
  }
  if (this.A.state === 'suspended') this.A.resume();
  return this.A;
};
Ton.prototype.ziel = function (g) { g.connect(this.haupt); g.connect(this.hall); };
/* Rauschen durch einen Filter, mit Hüllkurve */
Ton.prototype.krach = function (t, an, dauer, typ, f0, f1, q, st) {
  var A = this.A, s = A.createBufferSource(), fi = A.createBiquadFilter(), g = A.createGain();
  s.buffer = this.rausch; s.playbackRate.value = 0.8 + Math.random() * 0.4;
  fi.type = typ; fi.frequency.setValueAtTime(f0, t); if (f1) fi.frequency.exponentialRampToValueAtTime(f1, t + dauer); fi.Q.value = q || 1;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(st || 0.5, t + an); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  s.connect(fi); fi.connect(g); this.ziel(g);
  s.start(t, Math.random() * 0.5); s.stop(t + dauer + 0.05);
  return g;
};
Ton.prototype.osz = function (typ, f0, f1, t, dauer, st, an) {
  var A = this.A, o = A.createOscillator(), g = A.createGain();
  o.type = typ; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dauer);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(st, t + (an || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  o.connect(g); this.ziel(g); o.start(t); o.stop(t + dauer + 0.05);
};
/* Kugel an Kugel: harter, kurzer, glasiger Anschlag */
Ton.prototype.klack = function (t, st) {
  st = st || 1;
  this.krach(t, 0.0012, 0.035, 'bandpass', 3600 + Math.random() * 600, 0, 1.6, 0.55 * st);
  var f = 2350 + Math.random() * 180;
  this.osz('sine', f, f * 0.98, t, 0.06, 0.12 * st, 0.001);
  this.osz('sine', f * 1.63, f * 1.6, t, 0.04, 0.06 * st, 0.001);
  this.osz('sine', f * 2.7, f * 2.68, t, 0.025, 0.035 * st, 0.001);
};
/* Rollen über das Brett: tiefes, körniges Rumpeln */
Ton.prototype.rollen = function (t, dauer, st) {
  var A = this.A, s = A.createBufferSource(), lp = A.createBiquadFilter(), bp = A.createBiquadFilter(), g = A.createGain(), am = A.createOscillator(), amG = A.createGain();
  s.buffer = this.rausch; s.loop = true;
  lp.type = 'lowpass'; lp.frequency.value = 900; bp.type = 'peaking'; bp.frequency.value = 260; bp.gain.value = 9; bp.Q.value = 1.2;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22 * st, t + 0.05); g.gain.setValueAtTime(0.2 * st, t + dauer * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  /* Rumpeln: schnelle, unregelmäßige Lautstärke-Wellen wie die Holzmaserung */
  am.type = 'triangle'; am.frequency.setValueAtTime(34, t); am.frequency.linearRampToValueAtTime(22, t + dauer); amG.gain.value = 0.08 * st;
  am.connect(amG); amG.connect(g.gain);
  s.connect(lp); lp.connect(bp); bp.connect(g); this.ziel(g);
  s.start(t, Math.random() * 0.5); s.stop(t + dauer + 0.05); am.start(t); am.stop(t + dauer + 0.05);
};
/* Holz-Klangstab (kleines Marimba): warmer Grundton, zwei leise Obertöne, weicher Filzschlägel */
Ton.prototype.stab = function (f, t, st, lang) {
  lang = lang || 1; st = st || 1;
  this.osz('sine', f, f, t, 0.85 * lang, 0.15 * st, 0.004);
  this.osz('sine', f * 3.93, f * 3.93, t, 0.14 * lang, 0.028 * st, 0.002);
  this.osz('sine', f * 9.2, f * 9.2, t, 0.045, 0.008 * st, 0.001);
  this.krach(t, 0.001, 0.014, 'lowpass', 1500, 0, 0.7, 0.045 * st);
};
/* Holz-Klopfen: kurz, dumpf, gedämpft – wie ein Fingerknöchel auf der Tischkante */
Ton.prototype.holz = function (t, st, f) {
  f = f || 640; st = st || 1;
  this.osz('sine', f, f * 0.93, t, 0.075, 0.2 * st, 0.0015);
  this.osz('sine', f * 2.45, f * 2.3, t, 0.03, 0.05 * st, 0.001);
  this.krach(t, 0.0008, 0.02, 'bandpass', 1500, 0, 0.8, 0.14 * st);
};
/* Glas-Ticken: zwei Kugeln berühren sich ganz leicht */
Ton.prototype.tick = function (t, st) {
  st = st || 1;
  var f = 3100 + Math.random() * 300;
  this.osz('sine', f, f * 0.99, t, 0.045, 0.08 * st, 0.0008);
  this.osz('sine', f * 1.71, f * 1.7, t, 0.028, 0.032 * st, 0.0008);
  this.krach(t, 0.0006, 0.012, 'highpass', 2600, 0, 0.7, 0.1 * st);
};
Ton.prototype.spiel = function (art, n, dauer) {
  if (!this.an) { this.vibriere(art); return; }
  var A = this.ac(); if (!A) return;
  var t = A.currentTime + 0.01, i;
  n = n || 1;
  switch (art) {
    case 'wahl':    /* Kugel antippen: leises Glas-Ticken */
      this.tick(t, 1);
      break;
    case 'ab':      /* Auswahl weg: noch leiser */
      this.tick(t, 0.6);
      break;
    case 'roll':    /* eigene Kugeln rollen in die nächste Mulde, rasten ein und wippen leise nach */
      dauer = dauer || 0.36;
      this.rollen(t, dauer + 0.1, 0.7 + n * 0.15);
      this.krach(t + dauer - 0.02, 0.002, 0.05, 'lowpass', 500, 0, 1, 0.22);
      this.krach(t + dauer + 0.17, 0.002, 0.035, 'lowpass', 450, 0, 1, 0.07);
      break;
    case 'schub':   /* rollen + gegen die Gegner drücken */
      dauer = dauer || 0.4;
      this.rollen(t, dauer + 0.12, 0.95 + n * 0.12);
      this.krach(t + dauer - 0.02, 0.002, 0.06, 'lowpass', 480, 0, 1, 0.3);
      this.krach(t + dauer + 0.18, 0.002, 0.035, 'lowpass', 450, 0, 1, 0.08);
      break;
    case 'stoss':   /* in der Rinne trifft eine rollende Kugel eine liegende */
      this.klack(t, Math.max(0.25, Math.min(1, 0.3 + n * 0.4)));
      break;
    case 'wand':    /* prallt gegen die Außenwand der Rinne */
      this.holz(t, 0.8 * n, 780); this.krach(t, 0.002, 0.05, 'lowpass', 700, 0, 1, 0.18 * n);
      break;
    case 'abgelegt':  /* taucht nach dem Loch in der Rinne auf und setzt auf */
      this.holz(t, 0.5, 820); this.tick(t + 0.01, 0.4);
      break;
    case 'klack':   /* Kugel an Kugel – bei einer Kette mehrere kurz hintereinander */
      for (i = 0; i < Math.min(5, n); i++) this.klack(t + i * 0.012, i === 0 ? 1.1 : 0.55);
      break;
    case 'raus':    /* kippt über die Kante und plumpst in die Rinne (dumpfer Schlag), rollt dann darin aus */
      dauer = dauer || 0.8; n = Math.max(0.4, Math.min(1.2, n));
      this.osz('sine', 150, 90, t, 0.16, 0.34 * n, 0.003);
      this.krach(t, 0.002, 0.1, 'lowpass', 900, 250, 1, 0.3 * n);
      this.holz(t, 0.9 * n, 860);
      this.rollen(t + 0.04, dauer, 0.55);
      break;
    case 'loch':    /* fällt ins Loch: hohler Schlag in der Tiefe, zweimal nachhüpfen, kurz klappern */
      this.osz('sine', 190, 150, t + 0.02, 0.2, 0.3, 0.003);
      this.holz(t + 0.02, 1.1, 700); this.holz(t + 0.13, 0.5, 660); this.holz(t + 0.21, 0.28, 640);
      this.krach(t + 0.02, 0.004, 0.3, 'bandpass', 1100, 500, 1.4, 0.12);
      break;
    case 'nein':    /* geht nicht: ein dumpfes, freundliches Klopfen */
      this.holz(t, 0.9, 460);
      break;
    case 'tipp':    /* Hinweis: ein einzelner, weicher Klangstab */
      this.stab(587, t, 0.7);
      break;
    case 'gefahr':  /* leise Warnung: zweimal sacht anklopfen */
      this.holz(t, 0.85, 520); this.holz(t + 0.13, 0.7, 500);
      break;
    case 'sieg':    /* ruhiger Dur-Lauf auf Klangstäben, dann kullern ein paar Kugeln in die Schale */
      [392, 494, 587, 784].forEach(function (f, k) { this.stab(f, t + k * 0.13, 0.9 - k * 0.05); }, this);
      [392, 494, 587].forEach(function (f, k) { this.stab(f, t + 0.6 + k * 0.012, 0.55, 1.8); }, this);
      this.stab(784, t + 0.62, 0.45, 1.8);
      for (i = 0; i < 7; i++) this.klack(t + 0.95 + i * 0.075 + i * i * 0.012 + Math.random() * 0.02, 0.32 - i * 0.03);
      break;
    case 'verloren':  /* zwei tiefe, sanfte Töne – kein Trauer-Gedudel */
      this.stab(494, t, 0.75, 1.3); this.stab(392, t + 0.32, 0.7, 1.6);
      break;
    case 'stern':   /* Aufgabe geschafft: zwei warme Klangstäbe und ein leises Glas-Ticken */
      this.stab(523, t, 0.75); this.stab(784, t + 0.11, 0.65, 1.3); this.tick(t + 0.3, 0.8);
      break;
    case 'knopf':   /* Knopf: weiches Holz-Klopfen */
      this.holz(t, 0.6, 700);
      break;
  }
  this.vibriere(art);
};
Ton.prototype.vibriere = function (art) {
  if (!this.vib || !this.beruehrt) return;
  var ms = { klack: 14, raus: [20, 40, 30], loch: [10, 30, 40], sieg: [30, 60, 30, 60, 50], nein: [12, 30, 12], wahl: 6 }[art];
  if (!ms) return;
  if (navigator.vibrate && !IOS) { try { navigator.vibrate(ms); } catch (e) { /* egal */ } }
};
Ton.prototype.zu = function () { if (this.A) { try { this.A.close(); } catch (e) { /* egal */ } this.A = null; } };
MD.Ton = Ton;
})();
/* ⚫⚪ Murmel-Duell – Teil 4: Bedienung, Gegner, Murmel-Reise, Murmel-Schule, Spielstand (21.12.2026)
   Antippen wählt 1 bis 3 eigene Kugeln in einer Reihe (die mittlere kommt von selbst dazu), Pfeile zeigen jeden erlaubten Zug.
   Wischen in eine Richtung geht auch. Rückgängig gibt es immer. Der Gegner-Blick zeigt, was der andere als Nächstes schieben
   kann (rot) und wo du selbst schieben kannst (grün). Der Helfer warnt, wenn eine Kugel am Rand in Gefahr ist. */
(function () {
'use strict';
var MD = window.MurmelDuell = window.MurmelDuell || {};
var K;
var EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
var TITEL = '"SpielSchrift",ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif';

/* ───── Gegner: eigene Figuren, von gemütlich bis meisterhaft ───── */
var GEGNER = [
  { id: 'tilda', sym: '🐢', name: 'Tita Tortuga', titel: 'La Tranquila', farbe: '#7ac27a', ki: { tiefe: 1, rauschen: 420, patzer: 0.35, stil: 'ruhig', zeit: 300 }, hallo: 'Despacito, ¿sí?', sieg: '¡Oh! ¿Gané? ¡Qué bonito!', nieder: '¡Bien jugado! ¿Otra ronda?' },
  { id: 'bruno', sym: '🐻', name: 'Gus Gruñón', titel: 'El Constructor de Muros', farbe: '#b0784a', ki: { tiefe: 1, rauschen: 160, patzer: 0.2, stil: 'mauer', zeit: 300 }, hallo: 'Grrr. Mis canicas se quedan juntas.', sieg: '¡Grrr-grrr! ¡Gané!', nieder: 'Grrr … ¡empujas fuerte!' },
  { id: 'fiete', sym: '🦊', name: 'Fausto Fisgón', titel: 'El Astuto', farbe: '#e07a32', ki: { tiefe: 2, rauschen: 130, patzer: 0.15, stil: 'wild', zeit: 450 }, hallo: 'A ver, ¿quién se cae primero del tablero?', sieg: '¡Jeje, te engañé!', nieder: 'Ingenioso, ingenioso …' },
  { id: 'paula', sym: '🐧', name: 'Pili Pingüina', titel: 'La Firme', farbe: '#5a8ad8', ki: { tiefe: 2, rauschen: 70, patzer: 0.1, stil: 'mauer', zeit: 500 }, hallo: 'Yo no me resbalo tan fácil.', sieg: '¡Te resbalaste, pero yo no!', nieder: 'Brrr, qué frío me da.' },
  { id: 'uhu', sym: '🦉', name: 'Profesor Búho Bartolo', titel: 'El Pensador', farbe: '#a08a6a', ki: { tiefe: 2, rauschen: 25, patzer: 0.05, stil: 'klug', zeit: 550 }, hallo: 'El centro, amigo mío. Siempre el centro.', sieg: 'Tal como lo calculé.', nieder: 'Fascinante. ¡Muy instructivo!' },
  { id: 'wolf', sym: '🐺', name: 'Lalo Lobo', titel: 'El Atacante', farbe: '#7a8a9a', ki: { tiefe: 3, rauschen: 40, patzer: 0.04, stil: 'wild', zeit: 700 }, hallo: '¡El ataque lo es todo!', sieg: '¡Auuuu! ¡Gané!', nieder: 'Grr … la próxima vez.' },
  { id: 'elsa', sym: '🐘', name: 'Elena Estoica', titel: 'La Inquebrantable', farbe: '#9a9ab0', ki: { tiefe: 4, rauschen: 14, patzer: 0.02, stil: 'mauer', zeit: 900 }, hallo: 'A mí no me mueve cualquiera.', sieg: 'Gana la calma.', nieder: 'Respeto. Me moviste.' },
  { id: 'adler', sym: '🦅', name: 'Capitán Altair', titel: 'El Vigía', farbe: '#c0904a', ki: { tiefe: 4, rauschen: 5, patzer: 0, stil: 'mitte', zeit: 1000 }, hallo: 'Desde arriba veo cada jugada.', sieg: '¡Directo desde el cielo!', nieder: '¡Buen vuelo!' },
  { id: 'drache', sym: '🐉', name: 'Maestra Draconia', titel: 'La Gran Maestra', farbe: '#c04a5a', ki: { tiefe: 5, rauschen: 0, patzer: 0, stil: 'klug', zeit: 1500 }, hallo: 'Muéstrame tu mirada.', sieg: 'Fuego y piedra.', nieder: '¡Una verdadera jugada maestra!' },
  { id: 'koenig', sym: '👑', name: 'El Rey de las Canicas', titel: 'El Más Grande', farbe: '#e0b44a', ki: { tiefe: 6, rauschen: 0, patzer: 0, stil: 'klug', zeit: 2400 }, hallo: 'Te doy la bienvenida a mi tablero.', sieg: 'La corona se queda conmigo.', nieder: 'La corona … ¡es tuya!' }
];
function gegner(id) { for (var i = 0; i < GEGNER.length; i++) if (GEGNER[i].id === id) return GEGNER[i]; return GEGNER[0]; }

/* ───── Taktik-Tipps (Schule, Ladebild, Tipp-Knopf) ───── */
var TIPPS = [
  'Mantén tus canicas juntas. Las canicas solas se empujan con facilidad.',
  'El centro es el lugar más seguro. Quien domina el centro empuja al otro hacia el borde.',
  'Nunca te quedes solo en el borde: dos canicas rivales bastan para sacar una.',
  'Tres en fila son lo más fuerte. Con tres contra tres, nadie puede empujar.',
  'Mira el Ojo del Rival: si una flecha roja apunta a tu canica, tienes que actuar.',
  'Una cuña ayuda: métete entre dos grupos rivales y ambos serán más débiles.',
  'Los movimientos laterales cierran huecos sin que tu fila se quede débil.',
  'Las filas largas y delgadas son peligrosas. Mejor forma grupos compactos.',
  'A veces esperar es la mejor jugada: mantente compacto y deja que el otro se equivoque.',
  'Empujar presiona: aunque no saques ninguna, acercas al rival al borde.',
  'Cuenta antes de empujar: detrás de la última canica rival tiene que haber espacio, o el borde.',
  'Una canica que separa dos grupos rivales vale más que una canica en el borde.',
  'Canica rey: mantenla en medio de tu grupo, nunca por fuera.',
  'Los agujeros son como un borde en medio del tablero. No te pongas justo al lado.',
  'Las piedras protegen: nadie puede empujarte si tienes una piedra detrás.',
  'Con igual número nunca se empuja: dos contra dos se queda quieto. ¡Suma una tercera canica!'
];

/* ───── Murmel-Reise: 8 Welten, je 5 Missionen; alle paar Missionen etwas Neues ───── */
var WELTEN = [
  { th: 'stube', satz: 'perle', m: [
    { t: 'La primera partida', g: 'tilda', a: 'klassisch', ziel: 3, neu: 'Empuja tres canicas de Tita por el borde. El Ojo del Rival te ayudará.', blick: 1 },
    { t: 'Corta y directa', g: 'tilda', a: 'klassisch', ziel: 4 },
    { t: 'Llega el oso', g: 'bruno', a: 'klassisch', ziel: 4, neu: 'Gus mantiene sus canicas muy juntas. ¡Sácalo de su rincón!' },
    { t: 'La margarita', g: 'bruno', a: 'belgisch', ziel: 4, neu: 'Nueva formación: la margarita. Cada color está una vez delante y otra detrás.' },
    { t: 'El muro de Gus', g: 'bruno', a: 'mauer', ziel: 5, boss: 1 } ] },
  { th: 'marmor', satz: 'glas', m: [
    { t: 'El agujero', g: 'fiete', a: 'klassisch', f: 'mitte', ziel: 4, neu: 'Novedad: ¡un agujero en el centro! Quien cae dentro queda fuera, igual que en el borde.' },
    { t: 'Zorro al borde', g: 'fiete', a: 'belgisch', f: 'mitte', ziel: 4 },
    { t: 'Tres agujeros', g: 'fiete', a: 'klassisch', f: 'drei', ziel: 4, neu: 'Ahora hay tres agujeros. ¡Aquí el centro es peligroso!' },
    { t: 'La cuña', g: 'paula', a: 'keil', f: 'mitte', ziel: 4, neu: 'Nueva formación: la cuña. Ambos lados se enfrentan en punta.' },
    { t: 'El cráter', g: 'paula', a: 'deutsch', f: 'krater', ziel: 5, boss: 1 } ] },
  { th: 'garten', satz: 'bernstein', m: [
    { t: 'La canica rey', g: 'paula', a: 'klassisch', k: 1, ziel: 6, neu: 'Novedad: cada lado tiene una canica rey con un anillo dorado. ¡Si cae, la partida termina al instante!' },
    { t: 'Protege al rey', g: 'uhu', a: 'klassisch', k: 1, ziel: 6 },
    { t: 'Reina entre las flores', g: 'uhu', a: 'belgisch', k: 1, ziel: 6 },
    { t: 'Dos anillos', g: 'uhu', a: 'ringe', ziel: 5, neu: 'Nueva formación: dos anillos con un hueco en el centro.' },
    { t: 'El jardín de la corte', g: 'uhu', a: 'deutsch', k: 1, f: 'mitte', ziel: 6, boss: 1 } ] },
  { th: 'bibliothek', satz: 'holz', m: [
    { t: 'Piedras en el camino', g: 'uhu', a: 'klassisch', f: 'inseln', ziel: 5, neu: 'Novedad: ¡piedras! Nunca se mueven. Si tienes una piedra a tu espalda, no pueden empujarte.' },
    { t: 'La corona de piedras', g: 'wolf', a: 'klassisch', f: 'kranz', ziel: 5 },
    { t: 'Los pilares', g: 'wolf', a: 'belgisch', f: 'pfeiler', ziel: 5 },
    { t: 'Flancos', g: 'wolf', a: 'flanke', f: 'inseln', ziel: 5, neu: 'Nueva formación: flancos. Todo empieza por fuera: ¿quién conquistará el centro?' },
    { t: 'El archivo', g: 'wolf', a: 'mauer', f: 'pfeiler', k: 1, ziel: 6, boss: 1 } ] },
  { th: 'strand', satz: 'rubin', m: [
    { t: 'Contrarreloj', g: 'paula', a: 'klassisch', ziel: 4, limit: 50, neu: 'Novedad: ¡límite de jugadas! Solo tienes 50. ¡Empuja con rapidez!' },
    { t: 'Marea baja', g: 'wolf', a: 'klassisch', ziel: 6, weniger: 2, neu: 'Novedad: ventaja. El rival tiene dos canicas menos, pero tú igual debes sacar seis.' },
    { t: 'Marea alta', g: 'elsa', a: 'belgisch', ziel: 4, limit: 50 },
    { t: 'Constelación junto al mar', g: 'elsa', a: 'sterne', ziel: 5, neu: 'Nueva formación: la constelación, dispersa como las estrellas en el cielo del atardecer.' },
    { t: 'El oleaje', g: 'elsa', a: 'deutsch', f: 'graben', ziel: 5, limit: 60, boss: 1 } ] },
  { th: 'huette', satz: 'metall', m: [
    { t: 'La zanja', g: 'elsa', a: 'klassisch', f: 'graben', ziel: 5, neu: 'Novedad: la zanja, con dos agujeros y dos piedras en línea.' },
    { t: 'Cráter helado', g: 'elsa', a: 'keil', f: 'krater', ziel: 5 },
    { t: 'Chimenea', g: 'adler', a: 'klassisch', k: 1, f: 'inseln', ziel: 6 },
    { t: 'Tormenta de nieve', g: 'adler', a: 'flanke', f: 'drei', ziel: 5 },
    { t: 'La noche larga', g: 'adler', a: 'deutsch', f: 'pfeiler', k: 1, ziel: 6, boss: 1 } ] },
  { th: 'sternwarte', satz: 'lava', m: [
    { t: 'Polvo de estrellas', g: 'adler', a: 'sterne', ziel: 6 },
    { t: 'Estrella doble', g: 'adler', a: 'ringe', f: 'mitte', ziel: 6 },
    { t: 'El telescopio', g: 'drache', a: 'klassisch', ziel: 6, neu: 'La maestra Draconia piensa cuatro jugadas por delante. ¡Fíjate bien!' },
    { t: 'Nebulosa en el espacio', g: 'drache', a: 'belgisch', f: 'kranz', ziel: 6 },
    { t: 'El eclipse', g: 'drache', a: 'deutsch', k: 1, ziel: 6, boss: 1 } ] },
  { th: 'goldsaal', satz: 'klassisch', m: [
    { t: 'Ante el trono', g: 'drache', a: 'mauer', ziel: 6 },
    { t: 'La corte real', g: 'koenig', a: 'belgisch', ziel: 6, neu: 'El Rey de las Canicas juega mejor que nadie. ¡Mantente unido y ten paciencia!' },
    { t: 'Flor dorada', g: 'koenig', a: 'deutsch', ziel: 6 },
    { t: 'La corona tambalea', g: 'koenig', a: 'klassisch', k: 1, ziel: 6 },
    { t: 'El gran duelo', g: 'koenig', a: 'klassisch', ziel: 6, boss: 1 } ] }
];
var MISS = [];
WELTEN.forEach(function (w, wi) { w.m.forEach(function (m, mi) { m.welt = wi; m.nr = MISS.length; MISS.push(m); }); });

/* ───── Murmel-Schule: kleine Aufgaben, dann eine ganze Runde ─────
   A/B = Kugeln von dir / vom Gegner als [q, r] (r = -4 oben beim Gegner, r = 4 unten bei dir) */
var SCHULE = [
  { t: 'Mover una canica', sym: '👆', A: [[0, 1]], B: [], txt: 'Toca tu canica. Aparecerán flechas doradas: toca una y la canica rodará hasta allí. (O desliza el dedo en esa dirección.)', ok: function (i) { return true; }, gut: '¡Así mismo! Cada jugada avanza exactamente un hueco.' },
  { t: 'Una fila entera', sym: '➡️', A: [[0, 1], [0, 2], [0, 3]], B: [], txt: 'Puedes mover hasta tres canicas a la vez si están en fila. Toca la de delante y la de atrás: la del medio se une sola. Luego empuja la fila hacia delante.', ok: function (i) { return i.n === 3 && i.linie; }, nein: '¡Casi! Elige las tres canicas (toca la de delante y la de atrás) y empújalas a lo largo.', gut: '¡Genial! Moverse en línea es la jugada más fuerte: es la única forma de empujar.' },
  { t: 'De lado', sym: '↗️', A: [[-1, 2], [0, 2], [1, 2]], B: [], txt: 'Una fila también puede moverse de lado: todas las canicas avanzan a la vez un hueco en diagonal. Eso se llama movimiento lateral. Elige las tres y muévelas en diagonal hacia arriba.', ok: function (i) { return i.n >= 2 && !i.linie; }, nein: 'Eso fue un movimiento en línea. Prueba una flecha diagonal: la fila se mantiene lado a lado.', gut: '¡Súper! Los movimientos laterales cierran huecos, pero con ellos no se puede empujar.' },
  { t: 'Empujar con superioridad', sym: '💪', A: [[0, 1], [0, 2]], B: [[0, 0]], txt: 'Aquí está el truco: ¡quien tiene más canicas en línea puede empujar! Funciona con 2 contra 1, 3 contra 1 y 3 contra 2. Empuja la canica rival con tus dos canicas.', ok: function (i) { return i.schub; }, nein: 'Elige las dos canicas y toca la flecha naranja sobre la canica clara.', gut: '¡Empujaste! Recuerda: solo en línea, solo en superioridad y como máximo tres pueden empujar.' },
  { t: 'Con igual número no se empuja', sym: '⚖️', A: [[0, 1], [0, 2], [1, 2]], B: [[0, 0], [0, -1]], txt: 'Dos contra dos no funciona: ambos son igual de fuertes. Primero coloca tu tercera canica detrás de la fila y luego empuja con tres contra dos.', ok: function (i) { return i.schub; }, weiter: '¡Sigue así! Cuando tres de tus canicas estén en fila detrás de las dos claras, podrás empujar.', gut: 'Tres contra dos: ¡lo lograste! Antes de cada empujón, cuenta quién tiene más.' },
  { t: '¡Fuera!', sym: '🎯', A: [[0, -2], [0, -1], [0, 0]], B: [[0, -3], [0, -4]], txt: 'Si justo detrás de la última canica rival está el borde, ¡sale volando! Empuja con tres contra dos hacia el borde.', ok: function (i) { return i.raus; }, nein: 'Empuja toda la fila de tres hacia arriba contra las dos canicas claras.', gut: '¡Fuera! Gana quien primero saque seis canicas del otro.' },
  { t: 'El Ojo del Rival', sym: '👁', A: [[-1, 4], [1, 2], [2, 2], [1, 3]], B: [[-1, 3], [-1, 2], [2, -1], [3, -2]], blick: 1, txt: 'Este es el truco más importante de todo el juego: ¡el Ojo! Las flechas rojas muestran lo que el rival podría empujar a continuación. Aquí apunta a tu canica de abajo, en el borde: dos contra una, y detrás está el borde. ¡Sálvala!', ok: function (i) { return !i.gefahrDanach; }, nein: 'La canica sigue en peligro: la flecha roja sigue ahí. Sácala de la línea.', gut: '¡Salvada! Echa un vistazo a las flechas rojas antes de cada jugada. Ese es el Ojo del Rival.' },
  { t: 'Ver las oportunidades', sym: '🟢', A: [[2, 0], [2, 1], [1, 2]], B: [[2, -1], [2, -2], [-2, 1]], blick: 1, txt: 'Las flechas verdes muestran tus propias oportunidades. Todavía es dos contra dos, y así no se empuja. Lleva tu tercera canica a la fila y se encenderá una flecha verde. ¡Empuja hasta que caiga una canica clara!', ok: function (i) { return i.raus; }, weiter: '¡Bien! Busca dónde brilla una flecha verde: ahí puedes empujar.', gut: '¡Estupendo! Primero reúne fuerza y después ataca. Así piensa un maestro.' },
  { t: 'Dominar el centro', sym: '🎯', A: [[-2, 3], [-1, 3], [0, 3], [-1, 2]], B: [[1, -3], [2, -3], [1, -2]], txt: 'En el centro estás seguro; en el borde corres peligro. Lleva una de tus canicas al hueco central, el del medio del tablero.', ok: function (i, b) { return (b.f[K.idx(0, 0)] & 3) === 1; }, weiter: '¡Sigue hacia el centro!', gut: '¡Lo lograste! Quien domina el centro empuja al otro hacia el borde.' },
  { t: 'Juntas somos fuertes', sym: '🤝', A: [[0, 1], [1, 1], [0, 2], [-3, 3]], B: [[0, -2], [1, -2], [1, -3]], txt: 'Una canica solitaria es una presa fácil. Lleva la canica de la izquierda con sus amigas hasta que tenga una vecina.', ok: function (i, b) { return allesBeisammen(b, 1); }, weiter: 'Sigue así, ya va de camino.', gut: '¡Genial! Los grupos compactos son fuertes y las filas largas son débiles.' },
  { t: 'Ronda final', sym: '🏆', partie: { g: 'tilda', a: 'klassisch', ziel: 3 }, blick: 1, txt: '¡Ahora una partida completa contra Tita! El Ojo del Rival sigue activado. Gana quien primero saque tres canicas.' }
];
function allesBeisammen(b, s) {
  for (var i = 0; i < K.N; i++) if ((b.f[i] & 3) === s) {
    var nb = false; for (var d = 0; d < 6; d++) { var n = K.NB[i * 6 + d]; if (n >= 0 && (b.f[n] & 3) === s) { nb = true; break; } }
    if (!nb) return false;
  }
  return true;
}

var CSS = '' +
  '.md{position:absolute;inset:0;overflow:hidden;font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;background:#120904}' +
  '.md *{box-sizing:border-box}' +
  '.md :where(button){font:inherit;color:inherit;cursor:pointer;border:0;margin:0;padding:0;background:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
  '.md-welt{position:absolute;inset:0}.md-3d{position:absolute;left:0;top:0;display:block;touch-action:none}' +
  '.md-vign{position:absolute;inset:0;pointer-events:none;background:radial-gradient(130% 95% at 50% 50%,rgba(0,0,0,0) 66%,rgba(0,0,0,.2) 100%)}' +
  /* oben: Duell-Leiste */
  '.md-oben{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top)) calc(10px + env(safe-area-inset-right)) 8px calc(10px + env(safe-area-inset-left) + var(--eckb,0px));pointer-events:none}' +
  '.md-oben>*{pointer-events:auto}' +
  '.md-kn{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:56px;height:54px;padding:0 9px;border-radius:16px;background:linear-gradient(rgba(52,34,18,.78),rgba(22,14,6,.7));border:1.5px solid rgba(255,230,170,.42);box-shadow:0 4px 14px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.25);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);font-weight:800;font-size:11.5px;letter-spacing:.01em;color:#fff3d6;transition:transform .12s,background .2s}' +
  '.md-kn i{font-style:normal;font-size:21px;line-height:1;font-family:' + EMO + '}' +
  '.md-kn:active{transform:translateY(2px)}.md-kn.an{background:linear-gradient(#ffd36a,#e39a1c);color:#3a2200;border-color:#fff0b8}' +
  '.md-kn[disabled]{opacity:.38;pointer-events:none}' +
  '.md-duell{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:8px}' +
  '.md-sp{display:flex;align-items:center;gap:7px;min-width:0;padding:5px 10px 5px 5px;border-radius:30px;background:linear-gradient(rgba(10,8,6,.62),rgba(10,8,6,.42));border:1.5px solid rgba(255,255,255,.14);box-shadow:0 4px 14px rgba(0,0,0,.35);transition:border-color .25s,box-shadow .25s}' +
  '.md-sp.dran{border-color:#ffd36a;box-shadow:0 0 0 2px rgba(255,211,106,.35),0 4px 16px rgba(0,0,0,.4)}' +
  '.md-sp .av{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-size:23px;font-family:' + EMO + ';background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.55),rgba(255,255,255,0) 55%),var(--f,#777);border:2px solid rgba(255,240,200,.7);box-shadow:inset 0 -3px 6px rgba(0,0,0,.35)}' +
  '.md-sp .nm{min-width:0;display:flex;flex-direction:column;gap:3px}' +
  /* lange Namen („Meisterin Drachenstein“) brechen in zwei Zeilen um statt abgeschnitten zu werden */
  '.md-sp b{font-size:13px;line-height:1.1;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;max-width:104px;overflow-wrap:normal}' +
  '.md-pkt{display:flex;gap:3px}.md-pkt span{width:11px;height:11px;border-radius:50%;background:rgba(255,255,255,.14);box-shadow:inset 0 1px 2px rgba(0,0,0,.6)}' +
  '.md-pkt span.voll{background:radial-gradient(circle at 35% 30%,#fff 0,var(--kf) 45%,#000 120%);box-shadow:0 1px 2px rgba(0,0,0,.6)}' +
  '.md-vs{font-family:' + TITEL + ';font-size:14px;color:#ffe2a0;padding:3px 8px;border-radius:10px;background:rgba(12,8,4,.55);text-shadow:0 2px 0 rgba(0,0,0,.4)}' +
  /* unten */
  '.md-unten{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:center;align-items:flex-end;gap:10px;padding:8px calc(10px + env(safe-area-inset-right)) calc(10px + env(safe-area-inset-bottom)) calc(10px + env(safe-area-inset-left));pointer-events:none}' +
  '.md-unten>*{pointer-events:auto}' +
  '.md-unten .md-kn{min-width:76px;height:58px;font-size:12.5px}.md-unten .md-ganz{min-width:96px;white-space:nowrap}' +
  '.md-info{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(80px + env(safe-area-inset-bottom));max-width:min(92vw,560px);padding:8px 16px;border-radius:18px;background:rgba(12,8,4,.7);border:1px solid rgba(255,230,170,.25);font-weight:800;font-size:14.5px;line-height:1.25;text-align:center;color:#fff3d6;pointer-events:none;transition:opacity .25s;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}' +
  '.md-info:empty{opacity:0}.md-info.warn{background:rgba(120,14,24,.82);border-color:#ff9aa6}' +
  /* Sprechblase des Gegners */
  '.md-blase{position:absolute;top:calc(74px + env(safe-area-inset-top));right:12px;max-width:min(70vw,300px);padding:9px 14px;border-radius:16px 4px 16px 16px;background:#fff8ea;color:#3a2408;font-weight:800;font-size:14px;line-height:1.25;box-shadow:0 6px 18px rgba(0,0,0,.35);opacity:0;transform:translateY(-6px) scale(.96);transition:opacity .25s,transform .25s;pointer-events:none}' +
  '.md-blase.da{opacity:1;transform:none}' +
  /* Schul-Karte */
  '.md-karte{position:absolute;left:50%;transform:translateX(-50%);top:calc(74px + env(safe-area-inset-top));width:min(94vw,560px);padding:12px 14px;border-radius:18px;background:linear-gradient(rgba(30,20,10,.9),rgba(20,12,6,.86));border:1.5px solid rgba(255,214,120,.5);box-shadow:0 10px 30px rgba(0,0,0,.45);font-size:14.5px;line-height:1.35;color:#fff3dc}' +
  '.md-karte h3{margin:0 0 4px;font-family:' + TITEL + ';font-weight:400;font-size:19px;color:#ffd36a;letter-spacing:.02em}' +
  '.md-karte .gut{color:#9ff0b0;font-weight:800}.md-karte .nein{color:#ffb0a0;font-weight:800}' +
  '.md-karte .wk{margin-top:9px}' +
  /* Überlagerung (Menüs) */
  '.md-ov{position:absolute;inset:0;display:none;align-items:center;justify-content:center;padding:calc(12px + env(safe-area-inset-top)) 12px calc(12px + env(safe-area-inset-bottom));background:rgba(8,5,2,.58);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);z-index:40}' +
  '.md-ov.da{display:flex}' +
  '.md-blatt{position:relative;width:min(96vw,620px);max-height:100%;overflow:auto;overscroll-behavior:contain;padding:18px 16px 16px;border-radius:24px;background:linear-gradient(160deg,rgba(58,38,20,.97),rgba(26,16,8,.97));border:1.5px solid rgba(255,214,120,.45);box-shadow:0 20px 60px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.12)}' +
  '.md-blatt.breit{width:min(96vw,900px)}' +
  '.md-blatt h2{margin:0 0 6px 0;font-family:' + TITEL + ';font-weight:400;font-size:26px;line-height:1.1;color:#ffd36a;letter-spacing:.02em;text-shadow:0 2px 0 rgba(0,0,0,.4)}' +
  '.md-blatt h4{margin:14px 0 7px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#e9c98a;opacity:.9}' +
  '.md-blatt p{margin:0 0 10px;font-size:15px;line-height:1.4;color:#f6ead4}' +
  '.md-zu{position:sticky;top:0;float:right;z-index:3;margin:-4px -2px 0 8px;width:42px;height:42px;border-radius:50%;background:rgba(40,26,14,.92);border:1px solid rgba(255,230,170,.35);font-size:18px;box-shadow:0 3px 10px rgba(0,0,0,.4)}' +
  '.md-wk{display:flex;align-items:center;justify-content:center;gap:8px;min-height:54px;padding:8px 18px;border-radius:18px;font-weight:900;font-size:16.5px;color:#3a2200;background:linear-gradient(#ffe08a,#f0a52a);border:1.5px solid #fff0c0;box-shadow:0 5px 0 #a8650e,0 8px 18px rgba(0,0,0,.35);width:100%}' +
  '.md-wk:active{transform:translateY(3px);box-shadow:0 2px 0 #a8650e,0 4px 10px rgba(0,0,0,.35)}' +
  '.md-wk.zwei{color:#fff4dc;background:linear-gradient(rgba(255,255,255,.16),rgba(255,255,255,.06));border-color:rgba(255,230,170,.4);box-shadow:0 4px 0 rgba(0,0,0,.35)}' +
  '.md-wk i{font-style:normal;font-family:' + EMO + ';font-size:20px}' +
  '.md-reihe{display:flex;gap:10px;margin-top:12px}.md-reihe>*{flex:1}' +
  '.md-raster{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}' +
  '.md-kachel{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-height:96px;padding:10px 11px;border-radius:18px;text-align:left;background:linear-gradient(160deg,rgba(255,255,255,.13),rgba(255,255,255,.04));border:1.5px solid rgba(255,230,170,.28);box-shadow:0 4px 12px rgba(0,0,0,.3)}' +
  '.md-kachel.an{border-color:#ffd36a;box-shadow:0 0 0 2px rgba(255,211,106,.45),0 4px 14px rgba(0,0,0,.35)}' +
  '.md-kachel.zu{opacity:.5}.md-kachel.zu::after{content:"🔒";position:absolute;right:9px;top:8px;font-family:' + EMO + ';font-size:16px}' +
  '.md-kachel b{font-size:15px;line-height:1.15}.md-kachel small{font-size:12.5px;line-height:1.25;opacity:.82}' +
  '.md-kachel .gr{font-size:28px;line-height:1;font-family:' + EMO + '}' +
  '.md-sterne{font-family:' + EMO + ';font-size:13px;letter-spacing:1px}' +
  '.md-welt-kopf{display:flex;align-items:center;gap:10px;margin:16px 0 8px;padding:8px 12px;border-radius:14px;background:linear-gradient(90deg,rgba(0,0,0,.5),rgba(0,0,0,.12) 70%),linear-gradient(90deg,var(--w1),var(--w2));border:1px solid rgba(255,255,255,.18);font-weight:900;font-size:16px;text-shadow:0 1px 2px rgba(0,0,0,.5)}' +
  '.md-welt-kopf small{margin-left:auto;font-weight:800;font-size:12.5px;opacity:.9}' +
  '.md-wahl{display:flex;flex-wrap:wrap;gap:7px}' +
  '.md-wahl button{min-height:44px;padding:6px 13px;border-radius:14px;background:rgba(255,255,255,.08);border:1.5px solid rgba(255,255,255,.16);font-weight:800;font-size:14px;color:#f6ead4}' +
  '.md-wahl button.an{background:linear-gradient(#ffe08a,#f0a52a);color:#3a2200;border-color:#fff0c0}' +
  '.md-wahl button.zu{opacity:.45}' +
  '.md-kugelbsp{display:inline-flex;gap:3px;vertical-align:middle;margin-right:6px}.md-kugelbsp span{width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 34% 30%,#fff 0,var(--c) 38%,#000 130%);box-shadow:0 1px 3px rgba(0,0,0,.6)}' +
  '.md-ende{text-align:center}.md-ende .gross{font-size:56px;line-height:1;font-family:' + EMO + '}' +
  '.md-ende .st{font-size:38px;font-family:' + EMO + ';letter-spacing:4px;margin:6px 0}' +
  '.md-ende .st .aus{filter:grayscale(1);opacity:.3}' +
  '.md-hilfe ol{margin:0 0 10px;padding-left:22px}.md-hilfe li{margin:0 0 7px;font-size:15px;line-height:1.4}' +
  '.md-tipp{margin-top:10px;padding:10px 12px;border-radius:14px;background:rgba(255,211,106,.1);border:1px dashed rgba(255,211,106,.45);font-size:14px;line-height:1.35}' +
  '.md-denkt{display:inline-block;margin-left:2px}' +
  '.md-start .md-oben,.md-start .md-unten,.md-start .md-info,.md-start .md-blase{visibility:hidden}' +
  '@media (max-width:520px){.md-sp b{max-width:86px;font-size:12px}.md-sp .av{width:34px;height:34px;font-size:20px}.md-pkt span{width:9px;height:9px}.md-kn{min-width:50px;height:50px;padding:0 6px}.md-unten .md-kn{min-width:66px;height:54px;font-size:11.5px}.md-unten .md-ganz{min-width:84px}.md-vs{display:none}.md-sp{padding:4px 8px 4px 4px;gap:5px}}' +
  '@media (max-width:370px){.md-sp b{display:none}}' +
  '@media (max-height:480px){.md-unten{left:auto;right:0;top:0;flex-direction:column;justify-content:center;padding-top:calc(70px + env(safe-area-inset-top))}' +
  '.md-info{left:calc(10px + env(safe-area-inset-left));transform:none;bottom:calc(10px + env(safe-area-inset-bottom));max-width:34vw;text-align:left;font-size:13px}' +
  '.md-karte{left:calc(10px + env(safe-area-inset-left));transform:none;top:calc(66px + env(safe-area-inset-top));width:min(36vw,330px);max-height:calc(100% - 78px);overflow:auto;font-size:13px;padding:10px 12px}.md-karte h3{font-size:16px}}';

function cssLaden() { if (document.getElementById('md-css')) return; var s = document.createElement('style'); s.id = 'md-css'; s.textContent = CSS; document.head.appendChild(s); }
function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

var FIGUR = '<svg viewBox="0 0 120 120" aria-hidden="true"><defs>' +
  '<radialGradient id="mdS" cx=".34" cy=".3" r=".75"><stop offset="0" stop-color="#8a8a96"/><stop offset=".18" stop-color="#2a2a30"/><stop offset=".7" stop-color="#050506"/><stop offset="1" stop-color="#000"/></radialGradient>' +
  '<radialGradient id="mdW" cx=".34" cy=".3" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#efeae0"/><stop offset=".85" stop-color="#b9b2a4"/><stop offset="1" stop-color="#8a8274"/></radialGradient>' +
  '<radialGradient id="mdG" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>' +
  '<ellipse cx="62" cy="104" rx="46" ry="9" fill="url(#mdG)"/>' +
  '<circle cx="42" cy="66" r="30" fill="url(#mdS)"/><ellipse cx="33" cy="54" rx="10" ry="6" fill="#fff" opacity=".55" transform="rotate(-30 33 54)"/>' +
  '<circle cx="80" cy="70" r="30" fill="url(#mdW)"/><ellipse cx="71" cy="58" rx="10" ry="6" fill="#fff" opacity=".9" transform="rotate(-30 71 58)"/>' +
  '<path d="M60 14l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#ffe7a0"/></svg>';

function heute() { var d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
function zufallAus(seed) { var s = seed % 2147483647; if (s <= 0) s += 2147483646; return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; }; }

/* ================================================================== */
function start(container, opts) {
  K = MD.kern; opts = opts || {};
  var KEY = opts.speicher || 'spiele-ecke-murmel';
  cssLaden(); if (window.SpielStartbild) window.SpielStartbild.schriftLaden();
  var wurzel = document.createElement('div'); wurzel.className = 'md';
  container.appendChild(wurzel);

  /* ───── Spielstand ───── */
  var S = { v: 1, ton: true, vib: true, satz: 'klassisch', farbe: 0, thema: 'stube', blick: false, helfer: true, reise: 0, sterne: {}, schule: {}, siege: {}, nieder: {}, saetze: { klassisch: 1 }, themen: { stube: 1 }, tag: {}, nl: {}, lauf: null, gespielt: 0, frei: { g: 'tilda', a: 'klassisch', f: 'voll', ziel: 6, wer: 1, k: 0 } };
  try { var alt = JSON.parse(localStorage.getItem(KEY) || 'null'); if (alt && alt.v === 1) for (var k in alt) S[k] = alt[k]; } catch (e) { /* frisch */ }
  function speichern() {
    if (G && G.b && !G.vorbei && G.modus !== 'schule') S.lauf = { modus: G.modus, cfg: G.cfg, b: packe(G.b), hist: G.hist.slice(-12).map(packe), undo: G.undo }; else if (!G || G.vorbei) S.lauf = null;
    S.kurz = S.reise || alleSterne() ? 'Misión ' + (Math.min(S.reise, MISS.length - 1) + 1) + ' · ⭐ ' + alleSterne() : (Object.keys(S.schule).length ? '🎓 Escuela de Canicas: ' + Object.keys(S.schule).length + ' lecciones' : '');
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* voll */ }
  }
  function packe(b) { return { f: Array.prototype.slice.call(b.f), loch: Array.prototype.slice.call(b.loch), aus: b.aus, kweg: b.kweg, ziel: b.ziel, dran: b.dran, zuege: b.zuege, ruhe: b.ruhe, start: b.start }; }
  function entpacke(p) { return { f: new Int8Array(p.f), loch: new Uint8Array(p.loch), aus: p.aus.slice(), kweg: p.kweg.slice(), ziel: p.ziel, dran: p.dran, zuege: p.zuege, ruhe: p.ruhe || 0, start: p.start }; }

  /* ───── Bühne ───── */
  wurzel.innerHTML =
    '<div class="md-welt"></div><div class="md-vign"></div>' +
    '<div class="md-oben"><button class="md-kn" data-a="menue" title="Menú"><i>☰</i>Menú</button>' +
      '<div class="md-duell"><div class="md-sp" data-s="1"><span class="av"></span><span class="nm"><b></b><span class="md-pkt"></span></span></div><span class="md-vs">vs</span>' +
      '<div class="md-sp" data-s="2"><span class="av"></span><span class="nm"><b></b><span class="md-pkt"></span></span></div></div></div>' +
    '<div class="md-blase"></div><div class="md-karte" style="display:none"></div>' +
    '<div class="md-info"></div>' +
    '<div class="md-unten"><button class="md-kn" data-a="undo" title="Deshacer tu última jugada"><i>↩️</i>Deshacer</button>' +
      '<button class="md-kn" data-a="tipp" title="Una buena jugada para ti"><i>💡</i>Pista</button>' +
      '<button class="md-kn" data-a="blick" title="Ojo del Rival: las flechas rojas muestran lo que el rival puede empujar y las verdes, tus oportunidades"><i>👁</i>Ojo</button></div>' +
    '<div class="md-ov"></div>';
  var Q = function (s) { return wurzel.querySelector(s); };
  var huelle = Q('.md-welt'), UI = { oben: Q('.md-oben'), unten: Q('.md-unten'), info: Q('.md-info'), blase: Q('.md-blase'), karte: Q('.md-karte'), ov: Q('.md-ov') };
  UI.unten.insertAdjacentHTML('beforeend', '<button class="md-kn md-ganz" data-a="ganz" title="Quitar zoom: ver todo el tablero" style="display:none"><i>🔍</i>Todo el tablero</button>');
  var W = new MD.Welt(huelle, { thema: S.thema });
  W.beimZoom = function (an) { Q('[data-a="ganz"]').style.display = an ? '' : 'none'; };
  W.setzeSatz(S.satz, S.farbe);
  var ton = new MD.Ton(S.ton, S.vib);
  var G = null, dead = false, startBild = null, blaseT = 0;

  function raender() {
    var w = wurzel.clientWidth, h = wurzel.clientHeight, quer = h <= 480 && w > h;
    var ob = UI.oben.getBoundingClientRect(), un = UI.unten.getBoundingClientRect(), wr = wurzel.getBoundingClientRect();
    var kv = UI.karte.style.display !== 'none', kr = kv ? UI.karte.getBoundingClientRect() : null;
    var kartenH = kv && !quer ? kr.height + 8 : 0;
    W.raenderSetzen({ oben: ob.bottom - wr.top + 2 + kartenH, unten: quer ? 10 : wr.bottom - un.top + 30, links: quer && kv ? kr.right - wr.left + 6 : 6, rechts: quer ? wr.right - un.left + 4 : 6 });
  }
  function groesse() { if (dead) return; W.groesse(); raender(); }
  var ro = window.ResizeObserver ? new ResizeObserver(function () { groesse(); }) : null;
  if (ro) ro.observe(wurzel); else window.addEventListener('resize', groesse);

  /* ───── Anzeige ───── */
  function spielerInfo(s) {
    if (!G) return { sym: '🙂', name: 'Tú', farbe: '#ffd36a' };
    if (G.modus === 'zwei') return { sym: s === 1 ? '🙂' : '😃', name: 'Jugador ' + s, farbe: s === 1 ? '#ffd36a' : '#8ad0ff' };
    if (s === 1) return { sym: '🙂', name: 'Tú', farbe: '#ffd36a' };
    var g = gegner(G.cfg.g); return { sym: g.sym, name: g.name, farbe: g.farbe };
  }
  function kugelFarbe(s) { var sz = MD.welt.SAETZE[S.satz] || MD.welt.SAETZE.klassisch; return sz.farben[s === 1 ? S.farbe : 1 - S.farbe]; }
  function hud() {
    if (!G) return;
    [1, 2].forEach(function (s) {
      var el = Q('.md-sp[data-s="' + s + '"]'), inf = spielerInfo(s), o = 3 - s;
      el.querySelector('.av').textContent = inf.sym; el.querySelector('.av').style.setProperty('--f', inf.farbe);
      el.querySelector('b').textContent = inf.name;
      var p = ''; for (var i = 0; i < G.b.ziel; i++) p += '<span class="' + (i < G.b.aus[o] ? 'voll' : '') + '"></span>';
      var pk = el.querySelector('.md-pkt'); pk.innerHTML = p; pk.style.setProperty('--kf', kugelFarbe(o));
      el.title = inf.name + ': ' + G.b.aus[o] + ' de ' + G.b.ziel + ' canicas sacadas';
      el.classList.toggle('dran', !G.vorbei && G.b.dran === s);
    });
    var menschDran = !G.vorbei && G.mensch[G.b.dran] && !G.busy;
    Q('[data-a="undo"]').disabled = !G.hist.length || G.busy;
    Q('[data-a="tipp"]').disabled = !menschDran;
    Q('[data-a="blick"]').classList.toggle('an', blickAn());
    Q('[data-a="blick"]').style.display = G.modus === 'schule' && G.lek && !G.lek.partie ? 'none' : '';
  }
  function info(t, warn) { UI.info.textContent = t || ''; UI.info.classList.toggle('warn', !!warn); }
  function blase(t, ms) {
    clearTimeout(blaseT); if (!t) { UI.blase.classList.remove('da'); return; }
    UI.blase.textContent = t; UI.blase.classList.add('da');
    blaseT = setTimeout(function () { UI.blase.classList.remove('da'); }, ms || 2600);
  }
  function blickAn() { return !!G && (G.modus === 'schule' ? !!(G.lek && G.lek.blick) : (S.blick || !!G.cfg.blick)); }

  /* ───── Spiel beginnen ───── */
  function neuesSpiel(modus, cfg, wiederB) {
    zuOv();
    if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); }
    wurzel.classList.remove('md-start');
    var b = wiederB || K.neu(cfg.a || 'klassisch', cfg.f || 'voll', { ziel: cfg.ziel || 6, koenig: !!cfg.k, weniger: cfg.weniger ? { 2: cfg.weniger } : null });
    if (!wiederB && cfg.wer === 2) b.dran = 2;
    if (!wiederB && cfg.wer === 3) b.dran = Math.random() < 0.5 ? 1 : 2;
    G = { modus: modus, cfg: cfg, b: b, hist: [], sel: [], ziele: [], mensch: { 1: true, 2: modus === 'zwei' }, busy: false, vorbei: false, undo: 0, meineZuege: 0, lek: cfg.lek !== undefined ? SCHULE[cfg.lek] : null };
    var th = cfg.th || (modus === 'reise' ? WELTEN[MISS[cfg.mi].welt].th : S.thema);
    if (W.themaName !== th) W.thema(th);
    W.aufstellen(b);
    UI.karte.style.display = 'none';
    if (G.lek && !G.lek.partie) zeigeLektion();
    else if (G.lek) zeigeNeu({ titel: G.lek.sym + ' ' + G.lek.t, neu: G.lek.txt });
    hud(); info(''); groesse();
    S.gespielt++;
    if (modus !== 'zwei' && modus !== 'schule' && !wiederB) { var g = gegner(cfg.g); setTimeout(function () { blase(g.sym + ' ' + g.hallo, 2800); }, 400); }
    if (cfg.neu && !wiederB) zeigeNeu(cfg);
    speichern();
    setTimeout(weiter, 350);
    if (!S.zoomTipp) setTimeout(function () {
      if (!G || G.vorbei || G.sel.length || !G.mensch[G.b.dran] || (G.lek && !G.lek.partie) || W.gezoomt()) return;
      S.zoomTipp = 1; speichern();
      info(beruehrbar() ? '🔍 Consejo: Separa dos dedos y las canicas se hacen más grandes.' : '🔍 Consejo: Con la rueda del ratón agrandas el tablero.');
    }, 1800);
  }
  function beruehrbar() { return 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0; }
  function weiterSpielen() {
    if (S.lauf) {
      var l = S.lauf;
      try {
        neuesSpiel(l.modus, l.cfg, entpacke(l.b));
        G.hist = (l.hist || []).map(entpacke); G.undo = l.undo || 0; hud();
        return;
      } catch (e) { S.lauf = null; }
    }
    if (!S.schule[SCHULE.length - 1] && !S.reise) { zeigeSchule(); return; }
    starteMission(Math.min(S.reise, MISS.length - 1));
  }
  function starteMission(i) {
    var m = MISS[i];
    neuesSpiel('reise', { mi: i, g: m.g, a: m.a, f: m.f, ziel: m.ziel, k: m.k, weniger: m.weniger, limit: m.limit, blick: m.blick, neu: m.neu, titel: m.t });
  }

  /* ───── Ablauf: wer ist dran? ───── */
  function weiter() {
    if (dead || !G || G.vorbei) return;
    /* Schul-Aufgaben (ohne ganze Partie) enden nur über lektionPruefen – dort fehlen oft die gegnerischen Kugeln, das ist kein Sieg */
    var aufgabe = G.modus === 'schule' && G.lek && !G.lek.partie;
    var w = aufgabe ? 0 : K.sieger(G.b);
    if (!w && G.cfg.limit && G.meineZuege >= G.cfg.limit && G.b.dran === 1) w = 2;
    if (!w && G.b.ruhe >= 150 && G.modus !== 'schule') { ende(0); return; }
    if (w) { ende(w); return; }
    var s = G.b.dran;
    if (!K.zuege(G.b, s).length) { ende(3 - s); return; }
    hud();
    if (G.mensch[s]) {
      G.busy = false; hud();
      waehle([]);
      var txt = G.modus === 'zwei' ? 'Jugador ' + s + ' juega' : 'Tu turno';
      if (G.cfg.limit) txt += ' · ⏳ ' + (G.cfg.limit - G.meineZuege) + ' jugadas';
      info(txt);
      gefahrPruefen();
    } else {
      G.busy = true; hud(); waehle([]);
      var g = gegner(G.cfg.g); info(g.name + ' está pensando …');
      setTimeout(function () {
        if (dead || !G || G.vorbei) return;
        var erg = K.bester(G.b, s, kiFuer(g));
        if (erg.zug < 0) { ende(1); return; }
        setTimeout(function () { ausfuehren(erg.zug, false); }, Math.max(0, 380 - erg.ms));
      }, 60);
    }
  }
  /* Nach Niederlagen in einer Mission spielt der Gegner beim nächsten Versuch etwas lockerer (nie unfair, nie zäh) */
  function kiFuer(g) {
    var ki = g.ki, nl = G.modus === 'reise' ? Math.min(4, S.nl[G.cfg.mi] || 0) : 0;
    if (nl) ki = Object.assign({}, ki, { rauschen: (ki.rauschen || 0) + 30 * nl, patzer: Math.min(0.3, (ki.patzer || 0) + 0.05 * nl), tiefe: Math.max(1, ki.tiefe - (nl >= 3 ? 1 : 0)) });
    return ki;
  }
  /* Einen Zug zeigen und ausführen */
  function ausfuehren(m, vomMensch) {
    var b = G.b, s = b.dran, bew = K.bewegung(b, m);
    G.hist.push(K.kopie(b)); if (G.hist.length > 40) G.hist.shift();
    var vorher = { aus: b.aus.slice() };
    var r = K.ziehe(b, m);
    if (vomMensch && (s === 1 || G.modus === 'zwei')) { if (s === 1) G.meineZuege++; }
    G.busy = true; waehle([]); W.zeigeBlick([]); hud();
    W.zug(bew, function () {
      if (dead || !G) return;
      var raus = r.res & 2;
      if (raus) {
        var gezogen = s;
        if (G.modus !== 'zwei' && G.modus !== 'schule') {
          var g = gegner(G.cfg.g);
          if (gezogen === 1) blase(g.sym + ' ' + ['¡Ay!', '¡Oye, esa es mi canica!', 'Ay, no …', '¡Qué jugada tan buena!'][Math.floor(Math.random() * 4)]);
          else blase(g.sym + ' ' + ['¡Jeje!', '¡Plop!', '¡Adiós, canica!', '¡Y se fue!'][Math.floor(Math.random() * 4)]);
        }
      }
      hud(); speichern();
      if (G.modus === 'schule' && vomMensch && G.lek && !G.lek.partie) { lektionPruefen(m, r); return; }
      weiter();
    }, function (art, n, dauer) { ton.spiel(art, n, dauer); });
  }

  /* ───── Auswahl und Ziele ───── */
  var zugListe = [];
  function waehle(sel) {
    G.sel = sel; G.ziele = [];
    W.markieren(sel);
    if (!sel.length || !G.mensch[G.b.dran] || G.busy) { W.zeigeZiele([]); zeigeBlickJetzt(); return; }
    var key = sel.slice().sort(function (a, b) { return a - b; }).join(',');
    zugListe = K.zuege(G.b, G.b.dran);
    var ziele = [];
    zugListe.forEach(function (m) {
      var kg = K.kugeln(m).sort(function (a, b) { return a - b; }).join(',');
      if (kg !== key) return;
      ziele.push(zielFuer(m));
    });
    G.ziele = ziele; W.zeigeZiele(ziele);
    zeigeBlickJetzt();
  }
  function zielFuer(m) {
    var b = G.b, d = K.zug.d(m), ax = K.zug.a(m), kg = K.kugeln(m), z = { zug: m, winkel: W.winkel(d), art: 'zug' };
    if (ax === 3) {
      var h = kg[kg.length - 1], c = K.NB[h * 6 + d], p = W.zelle(c);
      z.x = p.x; z.z = p.z; z.y = 0.05;
      if ((b.f[c] & 3) === 3 - b.dran) {
        var bew = K.bewegung(b, m), raus = bew.some(function (l) { return l.raus; });
        z.art = raus ? 'raus' : 'schub'; z.y = 1.02; z.gross = 1.05;
      }
    } else {
      var sx = 0, sz = 0; kg.forEach(function (i) { var p = W.zelle(K.NB[i * 6 + d]); sx += p.x; sz += p.z; });
      z.x = sx / kg.length; z.z = sz / kg.length; z.y = 0.05;
    }
    return z;
  }
  /* Linie aus Auswahl + angetippter Kugel bilden (fehlende Mitte wird ergänzt) */
  function linie(sel, i) {
    var s = G.b.dran, f = G.b.f, all = sel.concat([i]);
    if (all.length > 3) return null;
    if (all.length === 1) return all;
    for (var d = 0; d < 3; d++) {
      /* von jeder Kugel aus in Richtung d laufen und sammeln */
      for (var a = 0; a < all.length; a++) {
        var kette = [all[a]], p = all[a];
        for (var j = 0; j < 2; j++) { p = K.NB[p * 6 + d]; if (p < 0 || (f[p] & 3) !== s) break; kette.push(p); }
        var alle = all.every(function (x) { return kette.indexOf(x) >= 0; });
        if (alle) { var ende = 0; kette.forEach(function (x, ix) { if (all.indexOf(x) >= 0) ende = ix; }); return kette.slice(0, ende + 1); }
      }
    }
    return null;
  }
  function tippeKugel(i) {
    var sel = G.sel.slice(), pos = sel.indexOf(i);
    if (pos >= 0) {
      if (sel.length === 1) sel = [];
      else if (pos === 0 || pos === sel.length - 1) { sel = sortiereLinie(sel.filter(function (x) { return x !== i; })); }
      else sel = [i];
      ton.spiel(sel.length ? 'wahl' : 'ab');
    } else {
      var l = sel.length ? linie(sel, i) : [i];
      sel = l ? sortiereLinie(l) : [i];
      ton.spiel('wahl');
    }
    waehle(sel);
    if (sel.length && !G.ziele.length) info('Estas canicas no pueden ir a ningún lado ahora. Elige otras.', false);
    else if (G.modus !== 'schule') info(sel.length ? (sel.length < 3 ? 'Toca una flecha o suma otra canica' : 'Toca una flecha') : (G.modus === 'zwei' ? 'Jugador ' + G.b.dran + ' juega' : 'Tu turno'));
  }
  function sortiereLinie(l) {
    if (l.length < 2) return l;
    for (var d = 0; d < 6; d++) {
      var ok = true; for (var j = 1; j < l.length; j++) if (K.NB[l[j - 1] * 6 + d] !== l[j]) { ok = false; break; }
      if (ok) return l;
    }
    /* sonst neu ordnen: Start = die Kugel, die keinen Vorgänger in der Linie hat */
    for (d = 0; d < 6; d++) for (var a = 0; a < l.length; a++) {
      var k2 = [l[a]], p = l[a];
      while (k2.length < l.length) { p = K.NB[p * 6 + d]; if (p < 0 || l.indexOf(p) < 0) break; k2.push(p); }
      if (k2.length === l.length) return k2;
    }
    return l;
  }

  /* ───── Gegner-Blick und Helfer ───── */
  function drohungen(b, s) {
    /* alle Schiebe-Züge von Seite s: je erste geschobene Kugel + Richtung; raus = fällt eine hinaus */
    var l = [], seen = {};
    K.zuege(b, s).forEach(function (m) {
      if (K.zug.a(m) !== 3 || K.zug.n(m) < 2) return;
      var bew = K.bewegung(b, m), opfer = bew.filter(function (x) { return x.gegner; });
      if (!opfer.length) return;
      var raus = bew.some(function (x) { return x.raus; }), letzt = bew[bew.length - 1], erst = raus ? letzt.von : opfer[0].von, key = erst + ':' + K.zug.d(m);
      if (seen[key] && !(raus && !seen[key].raus)) return;
      seen[key] = { zelle: erst, d: K.zug.d(m), raus: raus, opfer: opfer.map(function (x) { return x.von; }), zug: m, schwanz: K.zug.t(m), letzt: letzt };
    });
    for (var k in seen) l.push(seen[k]);
    return l;
  }
  function zeigeBlickJetzt() {
    if (!G || G.vorbei || G.busy) { W.zeigeBlick([]); return; }
    var s = G.b.dran, o = 3 - s, l = [];
    if (!G.mensch[s]) { W.zeigeBlick([]); return; }
    var an = blickAn(), sel = G.sel.length > 0;
    var gefahr = drohungen(G.b, o), chance = an ? drohungen(G.b, s) : [];
    function eintrag(d, art) {
      var p = W.zelle(d.zelle), a = W.zelle(d.schwanz), v = K.D[d.d], ex = v[0] + v[1] / 2, ez = v[1] * Math.sqrt(3) / 2, e;
      if (d.letzt.raus && d.letzt.loch < 0) { var lp = W.zelle(d.letzt.von); e = { x: lp.x + ex * 1.1, z: lp.z + ez * 1.1 }; }
      else e = W.zelle(d.letzt.loch >= 0 ? d.letzt.loch : d.letzt.nach);
      var z = { x: p.x, z: p.z, y: 1.02, winkel: W.winkel(d.d), art: art, gross: d.raus ? 1.0 : 0.74, stark: d.raus, linie: { x1: a.x, z1: a.z, x2: e.x, z2: e.z } };
      if (d.raus) z.ring = p;
      l.push(z);
    }
    gefahr.forEach(function (d) { if (an || (S.helfer && d.raus)) eintrag(d, d.raus ? 'raus' : 'gefahr'); });
    if (!sel) chance.forEach(function (d) { eintrag(d, 'chance'); });
    /* über ausgewählten Kugeln stören die Blick-Pfeile nur */
    l = l.filter(function (z) { return !G.ziele.some(function (y) { return Math.abs(y.x - z.x) < 0.3 && Math.abs(y.z - z.z) < 0.3 && y.y > 0.5; }); });
    W.zeigeBlick(l);
  }
  function gefahrPruefen() {
    zeigeBlickJetzt();
    if (!S.helfer || !G || G.modus === 'schule') return;
    var g = drohungen(G.b, 3 - G.b.dran).filter(function (d) { return d.raus; });
    if (g.length) { info('⚠️ Cuidado: ¡pueden sacar una de tus canicas! (flecha roja)', true); ton.spiel('gefahr'); }
  }

  /* ───── Tipp: ein guter Zug mit kurzer Begründung ───── */
  function tipp() {
    if (!G || G.busy || !G.mensch[G.b.dran]) return;
    var s = G.b.dran, erg = K.bester(G.b, s, { tiefe: 2, zeit: 500, stil: 'klug' });
    if (erg.zug < 0) return;
    var m = erg.zug, kg = sortiereLinie(K.kugeln(m)), bew = K.bewegung(G.b, m), grund;
    var vor = drohungen(G.b, 3 - s).filter(function (d) { return d.raus; }).length;
    var b2 = K.kopie(G.b); K.ziehe(b2, m);
    var nach = drohungen(b2, 3 - s).filter(function (d) { return d.raus; }).length;
    if (bew.some(function (x) { return x.raus; })) grund = '¡Con esto sacas una canica!';
    else if (vor > nach) grund = 'Salva tu canica del borde: la flecha roja desaparece.';
    else if (bew.some(function (x) { return x.gegner; })) grund = 'Empujar con superioridad lleva al rival hacia el borde.';
    else if (kg.length === 3) grund = 'Una fila de tres es fuerte: avanza unida.';
    else grund = TIPPS[Math.floor(Math.random() * 4)];
    waehle(kg);
    G.ziele = [zielFuer(m)]; W.zeigeZiele(G.ziele);
    info('💡 ' + grund); ton.spiel('tipp');
  }

  /* ───── Bedienung auf dem Brett ─────
     Ein Finger: Kugel antippen, Pfeil antippen oder in eine Richtung wischen.
     Zwei Finger: auseinander-/zusammenziehen = Brett größer/kleiner. Im Zoom verschiebt ein Finger auf freier Fläche das Brett.
     Am PC: Mausrad = Zoom, auf freier Fläche ziehen = verschieben. */
  var druck = null, finger = {}, kneif = null;
  function fingerZahl() { return Object.keys(finger).length; }
  function auf(e) {
    if (UI.ov.classList.contains('da')) return;
    var aktiv = !!(G && !G.vorbei && !G.busy && G.mensch[G.b.dran]);
    var t = W.treffer(e.clientX, e.clientY);
    druck = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: t, mulde: t.mulde, id: e.pointerId, bewegt: false, weg: false, nurSchieben: !aktiv };
    if (!aktiv) return;
    ton.beruehrt = true; ton.ac();
    /* Pfeil: der Zug kommt beim Loslassen – so löst ein Zwei-Finger-Zoom nie aus Versehen einen Zug aus */
    if (t.ziel) { druck.ziel = t.ziel; return; }
    var i = t.zelle;
    if (i >= 0 && (G.b.f[i] & 3) === G.b.dran) { druck.vorher = G.sel.slice(); tippeKugel(i); druck.kugel = i; return; }
    druck.leer = true;
  }
  function zieh(e) {
    if (!druck || e.pointerId !== druck.id) return;
    var dx = e.clientX - druck.x, dy = e.clientY - druck.y, l = Math.hypot(dx, dy);
    if (l > druck.mulde * 0.35) druck.bewegt = true;
    if (l > 10) druck.weg = true;
    if (druck.kugel !== undefined) {
      /* über weitere eigene Kugeln ziehen = Reihe auswählen */
      var t = W.treffer(e.clientX, e.clientY), i = t.zelle;
      if (G && i >= 0 && i !== druck.kugel && (G.b.f[i] & 3) === G.b.dran && G.sel.indexOf(i) < 0) {
        var r = linie(G.sel, i); if (r) { waehle(sortiereLinie(r)); ton.spiel('wahl'); druck.reihe = true; }
      }
    } else if (druck.weg && W.gezoomt()) {
      /* im Zoom: freie Fläche ziehen = Brett verschieben */
      W.schiebeBlick(e.clientX - druck.lx, e.clientY - druck.ly); druck.geschoben = true;
    }
    druck.lx = e.clientX; druck.ly = e.clientY;
  }
  function los(e) {
    if (!druck || e.pointerId !== druck.id) return;
    var d0 = druck; druck = null;
    if (d0.nurSchieben || !G || G.vorbei || G.busy || !G.mensch[G.b.dran]) return;
    if (d0.ziel) { if (!d0.weg) { info(''); ausfuehren(d0.ziel.zug, true); } return; }
    if (d0.leer) {
      if (!d0.weg && G.sel.length) { waehle([]); ton.spiel('ab'); info(G.modus === 'zwei' ? 'Jugador ' + G.b.dran + ' juega' : 'Tu turno'); }
      return;
    }
    if (!d0.bewegt || d0.reihe || !G.sel.length) return;
    var dx = e.clientX - d0.x, dy = e.clientY - d0.y;
    if (Math.hypot(dx, dy) < d0.mulde * 0.7) return;
    /* Wischrichtung mit den Bildschirm-Richtungen vergleichen */
    var a0 = W.aufSchirm(d0.kugel !== undefined ? d0.kugel : G.sel[0]), best = null, bw = -2;
    G.ziele.forEach(function (z) {
      var p = W.aufSchirm(K.zug.t(z.zug)); var d = K.zug.d(z.zug), n = K.NB[K.zug.t(z.zug) * 6 + d]; if (n < 0) n = K.zug.t(z.zug);
      var q = W.aufSchirm(n), vx = q.x - p.x, vy = q.y - p.y, l = Math.hypot(vx, vy) || 1;
      if (n === K.zug.t(z.zug)) { vx = Math.cos(-z.winkel); vy = Math.sin(-z.winkel); l = 1; }
      var c = (vx * dx + vy * dy) / l / Math.hypot(dx, dy);
      if (c > bw) { bw = c; best = z; }
    });
    void a0;
    if (best && bw > 0.82) { info(''); ausfuehren(best.zug, true); }
    else { ton.spiel('nein'); info('Por ahí no se puede. Mira las flechas.'); }
  }
  function fingerWeg(e) { delete finger[e.pointerId]; if (!fingerZahl()) kneif = null; }
  huelle.addEventListener('pointerdown', function (e) {
    if (e.isPrimary) { finger = {}; kneif = null; }      /* neuer Anfang: nichts Altes mitschleppen */
    finger[e.pointerId] = { x: e.clientX, y: e.clientY };
    try { huelle.setPointerCapture(e.pointerId); } catch (x) { /* egal */ }
    var n = fingerZahl();
    if (n === 2) {
      /* zweiter Finger: jetzt wird gezoomt – was der erste Finger gerade gewählt hat, wieder zurück */
      if (druck && druck.vorher && G) waehle(druck.vorher);
      druck = null;
      var p = Object.keys(finger).map(function (k) { return finger[k]; });
      kneif = { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1, mx: (p[0].x + p[1].x) / 2, my: (p[0].y + p[1].y) / 2 };
      return;
    }
    if (n > 2 || kneif) return;
    auf(e);
  });
  huelle.addEventListener('pointermove', function (e) {
    var f = finger[e.pointerId]; if (f) { f.x = e.clientX; f.y = e.clientY; }
    if (kneif) {
      if (fingerZahl() < 2) return;
      var p = Object.keys(finger).map(function (k) { return finger[k]; });
      var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1, mx = (p[0].x + p[1].x) / 2, my = (p[0].y + p[1].y) / 2;
      W.schiebeBlick(mx - kneif.mx, my - kneif.my);
      W.zoomUm(d / kneif.d, mx, my);
      kneif.d = d; kneif.mx = mx; kneif.my = my;
      return;
    }
    zieh(e);
  });
  huelle.addEventListener('pointerup', function (e) {
    var war = !!finger[e.pointerId], zoomte = !!kneif;
    fingerWeg(e);
    if (zoomte) { druck = null; return; }
    if (war) los(e);
  });
  huelle.addEventListener('pointercancel', function (e) { fingerWeg(e); druck = null; });
  /* Mausrad (und Zwei-Finger-Wisch am Laptop-Touchpad) = Zoom */
  huelle.addEventListener('wheel', function (e) {
    if (UI.ov.classList.contains('da')) return;
    e.preventDefault();
    W.zoomUm(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0018)), e.clientX, e.clientY);
  }, { passive: false });

  function rueckgaengig() {
    if (!G || !G.hist.length || G.busy) return;
    var schritte = G.modus === 'zwei' || G.modus === 'schule' ? 1 : 2;
    var b = null;
    while (schritte-- > 0 && G.hist.length) { b = G.hist.pop(); if (b.dran === 1 && G.modus !== 'zwei' && G.modus !== 'schule') break; }
    if (!b) return;
    if (G.modus === 'reise' && G.meineZuege > 0) G.meineZuege--;
    G.b = b; G.undo++; G.vorbei = false;
    W.aufstellen(b); ton.spiel('ab'); hud(); speichern();
    weiter();
  }

  /* ───── Ende einer Partie ───── */
  function ende(w) {
    G.vorbei = true; G.busy = false; waehle([]); W.zeigeBlick([]); W.zeigeZiele([]); hud(); info('');
    var b = G.b, verl = b.aus[1], html = '', st = 0, g = G.modus === 'zwei' || G.modus === 'schule' && !G.lek.partie ? null : gegner(G.cfg.g);
    if (G.modus === 'reise' && w === 1) {
      st = verl <= 1 ? 3 : verl <= 3 ? 2 : 1;
      var mi = G.cfg.mi, altSt = S.sterne[mi] || 0;
      if (st > altSt) S.sterne[mi] = st;
      if (mi + 1 > S.reise) S.reise = Math.min(MISS.length, mi + 1);
      var m = MISS[mi];
      if (m.boss) { var wl = WELTEN[m.welt]; S.saetze[wl.satz] = 1; if (WELTEN[m.welt + 1]) S.themen[WELTEN[m.welt + 1].th] = 1; }
      S.themen[WELTEN[m.welt].th] = 1;
    }
    if (G.modus === 'reise') { if (w === 1) delete S.nl[G.cfg.mi]; else S.nl[G.cfg.mi] = (S.nl[G.cfg.mi] || 0) + 1; }
    if (g && w === 1) S.siege[g.id] = (S.siege[g.id] || 0) + 1;
    if (g && w === 2) S.nieder[g.id] = (S.nieder[g.id] || 0) + 1;
    if (G.modus === 'tag' && w === 1) S.tag[heute()] = 1;
    if (G.modus === 'schule' && G.lek && G.lek.partie && w === 1) { S.schule[G.cfg.lek] = 1; }
    S.lauf = null; speichern();
    if (opts.onNext) { try { opts.onNext(); } catch (e) { /* egal */ } }
    ton.spiel(w === 1 || G.modus === 'zwei' && w ? 'sieg' : 'verloren');
    var titel, gross, unter = '';
    if (w === 0) { titel = 'Empate'; gross = '🤝'; unter = 'Hace mucho que nadie saca una canica.'; }
    else if (G.modus === 'zwei') { titel = 'Jugador ' + w + ' gana'; gross = '🏆'; }
    else if (w === 1) { titel = '¡Has ganado!'; gross = '🏆'; if (g) unter = g.sym + ' ' + g.nieder; }
    else { titel = G.cfg.limit && G.meineZuege >= G.cfg.limit && !K.sieger(b) ? 'Sin jugadas' : 'Has perdido'; gross = '😮'; if (g) unter = g.sym + ' ' + g.sieg; }
    html += '<div class="md-ende"><div class="gross">' + gross + '</div><h2 style="margin:6px 0 4px">' + titel + '</h2>';
    if (G.modus === 'reise' && w === 1) html += '<div class="st">' + [1, 2, 3].map(function (k) { return '<span class="' + (k <= st ? '' : 'aus') + '">⭐</span>'; }).join('') + '</div><p>' + (st === 3 ? '¡Perfecto! Como mucho, una canica perdida.' : st === 2 ? '¡Fuerte! Para tres estrellas: pierde como máximo una canica.' : '¡Lo lograste! Ganas más estrellas si pierdes menos canicas.') + '</p>';
    if (unter) html += '<p>' + esc(unter) + '</p>';
    if (G.modus === 'reise' && w === 1 && MISS[G.cfg.mi].boss) { var sz = MD.welt.SAETZE[WELTEN[MISS[G.cfg.mi].welt].satz]; html += '<div class="md-tipp">🎁 Canicas nuevas desbloqueadas: <b>' + esc(sz.name) + '</b> – búscalas en ⚙️ Ajustes.</div>'; }
    if (w !== 1 && G.modus === 'reise' && g && S.nl[G.cfg.mi] <= 4) html += '<div class="md-tipp">🤝 La próxima vez, ' + esc(g.name) + ' jugará un poco más suave.</div>';
    if (w === 2) html += '<div class="md-tipp">💡 ' + esc(TIPPS[Math.floor(Math.random() * TIPPS.length)]) + '</div>';
    html += '<div class="md-reihe">';
    if (G.modus === 'reise' && w === 1 && G.cfg.mi + 1 < MISS.length) html += '<button class="md-wk" data-a="naechste"><i>▶️</i>Siguiente misión</button>';
    else if (G.modus === 'schule' && w === 1) html += '<button class="md-wk" data-a="reise"><i>🗺️</i>Al Viaje de Canicas</button>';
    html += '<button class="md-wk' + (G.modus === 'reise' && w === 1 ? ' zwei' : '') + '" data-a="nochmal"><i>🔁</i>Otra vez</button></div>';
    html += '<div class="md-reihe"><button class="md-wk zwei" data-a="start"><i>🏠</i>Menú principal</button></div></div>';
    setTimeout(function () { if (!dead && G && G.vorbei) ov(html); }, 900);
  }

  /* ───── Überlagerungen ───── */
  function ov(html, breit) {
    UI.ov.innerHTML = '<div class="md-blatt' + (breit ? ' breit' : '') + '">' + html + '</div>'; UI.ov.classList.add('da');
    var bl = UI.ov.querySelector('.md-blatt'); if (bl) bl.scrollTop = 0;
  }
  function zuOv() { UI.ov.classList.remove('da'); UI.ov.innerHTML = ''; }
  function zu() { return '<button class="md-zu" data-a="zu" title="Cerrar">✕</button>'; }

  function zeigeNeu(cfg) {
    ov(zu() + '<h2>' + esc(cfg.titel || '¡Nuevo!') + '</h2><p>' + esc(cfg.neu) + '</p><div class="md-tipp">💡 ' + esc(TIPPS[(cfg.mi || 0) % TIPPS.length]) + '</div><div class="md-reihe"><button class="md-wk" data-a="zu"><i>👍</i>¡Vamos!</button></div>');
  }
  function zeigeMenue() {
    var html = zu() + '<h2>Menú</h2>';
    if (G && G.modus === 'reise') html += '<p>Misión ' + (G.cfg.mi + 1) + ': ' + esc(MISS[G.cfg.mi].t) + '</p>';
    html += '<div class="md-raster">' +
      kachel('weiterspielen', '▶️', 'Seguir jugando', 'volver al tablero') +
      kachel('nochmal', '🔁', 'Reiniciar', 'esta partida desde cero') +
      kachel('hilfe', '❓', 'Cómo se juega', 'Reglas y consejos') +
      kachel('einstellen', '⚙️', 'Ajustes', 'Canicas, mundo, sonidos') +
      kachel('start', '🏠', 'Menú principal', 'La partida se guarda') + '</div>';
    ov(html);
  }
  function kachel(a, sym, t, u, extra, cls) { return '<button class="md-kachel ' + (cls || '') + '" data-a="' + a + '"' + (extra || '') + '><span class="gr">' + sym + '</span><b>' + esc(t) + '</b><small>' + u + '</small></button>'; }

  function sterneText(n) { return '⭐'.repeat(n) + '<span style="opacity:.25">' + '⭐'.repeat(3 - n) + '</span>'; }
  function alleSterne() { var n = 0; for (var k in S.sterne) n += S.sterne[k]; return n; }
  function zeigeReise() {
    var TH = MD.welt.THEMEN, html = zu() + '<h2>🗺️ Viaje de Canicas</h2><p>40 misiones en 8 mundos. Puedes repetir cualquier misión superada; las estrellas se ganan perdiendo pocas canicas.</p>';
    WELTEN.forEach(function (w, wi) {
      var th = TH[w.th], ws = 0; w.m.forEach(function (m) { ws += S.sterne[m.nr] || 0; });
      html += '<div class="md-welt-kopf" style="--w1:' + th.himmel[0] + ';--w2:' + th.himmel[1] + '">' + (wi + 1) + '. ' + esc(th.name) + '<small>⭐ ' + ws + ' / 15</small></div><div class="md-raster">';
      w.m.forEach(function (m) {
        var offen = m.nr <= S.reise, g = gegner(m.g), extra = [];
        if (m.f && m.f !== 'voll') extra.push(K.FORMEN[m.f].name);
        if (m.k) extra.push('Canica rey'); if (m.limit) extra.push(m.limit + ' jugadas'); if (m.weniger) extra.push('Ventaja');
        html += '<button class="md-kachel' + (offen ? '' : ' zu') + (m.nr === S.reise ? ' an' : '') + '" data-a="mission" data-i="' + m.nr + '"' + (offen ? '' : ' disabled') + '>' +
          '<span class="gr">' + (m.boss ? '👑' : g.sym) + '</span><b>' + (m.nr + 1) + '. ' + esc(m.t) + '</b><small>contra ' + esc(g.name) + ' · ' + m.ziel + ' fuera' + (extra.length ? '<br>' + esc(extra.join(' · ')) : '') + '</small>' +
          '<span class="md-sterne">' + sterneText(S.sterne[m.nr] || 0) + '</span></button>';
      });
      html += '</div>';
    });
    ov(html, true);
    var an = UI.ov.querySelector('.md-kachel.an'); if (an) an.scrollIntoView({ block: 'center' });
  }
  function zeigeSchule() {
    var html = zu() + '<h2>🎓 Escuela de Canicas</h2><p>Aquí aprendes todo en pasos pequeños, desde tu primera jugada hasta el <b>Ojo del Rival</b>. Al final juegas una partida completa.</p><div class="md-raster">';
    SCHULE.forEach(function (l, i) {
      var offen = i === 0 || S.schule[i - 1] || S.schule[i];
      html += '<button class="md-kachel' + (offen ? '' : ' zu') + (S.schule[i] ? '' : (offen ? ' an' : '')) + '" data-a="lektion" data-i="' + i + '"' + (offen ? '' : ' disabled') + '><span class="gr">' + l.sym + '</span><b>' + (i + 1) + '. ' + esc(l.t) + '</b><small>' + (S.schule[i] ? '✔ hecho' : offen ? 'te toca' : 'próximamente') + '</small></button>';
    });
    html += '</div><div class="md-tipp">💡 ' + esc(TIPPS[Math.floor(Math.random() * TIPPS.length)]) + '</div>';
    ov(html, true);
  }
  function starteLektion(i) {
    var l = SCHULE[i];
    if (l.partie) { neuesSpiel('schule', { lek: i, g: l.partie.g, a: l.partie.a, ziel: l.partie.ziel, blick: 1 }); return; }
    var b = K.neu('klassisch', 'voll', { ziel: 6 }), j;
    for (j = 0; j < K.N; j++) b.f[j] = 0;
    l.A.forEach(function (p) { b.f[K.idx(p[0], p[1])] = 1; });
    l.B.forEach(function (p) { b.f[K.idx(p[0], p[1])] = 2; });
    b.start = [K.anzahl(b, 1), K.anzahl(b, 2)];
    neuesSpiel('schule', { lek: i, th: S.thema }, b);
    G.hist = [];
    G.lekStart = K.kopie(b);
  }
  function zeigeLektion(msg, art) {
    var l = G.lek, i = G.cfg.lek;
    var html = '<h3>' + l.sym + ' ' + (i + 1) + '. ' + esc(l.t) + '</h3><div>' + esc(l.txt) + '</div>';
    if (msg) html += '<div class="' + (art || '') + '" style="margin-top:6px">' + esc(msg) + '</div>';
    if (art === 'gut') html += '<div class="md-reihe wk">' + (SCHULE[i + 1] ? '<button class="md-wk" data-a="lektion" data-i="' + (i + 1) + '"><i>▶️</i>Siguiente lección</button>' : '') + '<button class="md-wk zwei" data-a="schule"><i>🎓</i>Todas las lecciones</button></div>';
    else if (!l.partie) html += '<div class="md-reihe wk"><button class="md-wk zwei" data-a="lekneu" style="min-height:42px;font-size:14px"><i>🔁</i>Empezar de nuevo</button></div>';
    UI.karte.innerHTML = html; UI.karte.style.display = '';
    raender();
  }
  function lektionPruefen(m, r) {
    var l = G.lek, b = G.b, bew = K.bewegung(G.hist[G.hist.length - 1], m);
    var inf = { n: K.zug.n(m), linie: K.zug.a(m) === 3, schub: !!(r.res & 1), raus: !!(r.res & 2) };
    inf.gefahrDanach = drohungen(b, 2).some(function (d) { return d.raus; });
    void bew;
    /* in der Schule ist der Gegner still: du bist wieder dran */
    b.dran = 1;
    if (l.ok(inf, b)) {
      S.schule[G.cfg.lek] = 1; speichern(); ton.spiel('stern');
      G.vorbei = true; hud(); zeigeLektion(l.gut, 'gut'); info('');
      return;
    }
    if (l.weiter && !l.nein) { zeigeLektion(l.weiter, 'gut-weiter'); G.busy = false; weiter(); return; }
    if (l.weiter && l.nein && (inf.schub || inf.raus || inf.n > 1)) { zeigeLektion(l.weiter); G.busy = false; weiter(); return; }
    if (l.weiter) { zeigeLektion(l.weiter); G.busy = false; weiter(); return; }
    /* falsch: freundlich zurück */
    ton.spiel('nein'); zeigeLektion(l.nein || 'Inténtalo otra vez.', 'nein');
    setTimeout(function () { if (!G || dead) return; G.b = G.hist.pop(); G.b.dran = 1; W.aufstellen(G.b); G.busy = false; weiter(); }, 900);
  }

  function zeigeFrei(zwei) {
    var f = S.frei, html = zu() + '<h2>' + (zwei ? '👥 Dos jugadores' : '🤖 Contra el PC') + '</h2>';
    if (!zwei) {
      html += '<h4>Rival</h4><div class="md-raster">';
      GEGNER.forEach(function (g, i) {
        var offen = i <= 2 || S.siege[GEGNER[i - 1].id] || S.reise > i * 4 || S.siege[g.id];
        html += '<button class="md-kachel' + (f.g === g.id ? ' an' : '') + (offen ? '' : ' zu') + '" data-a="fg" data-v="' + g.id + '"' + (offen ? '' : ' disabled') + '><span class="gr">' + g.sym + '</span><b>' + esc(g.name) + '</b><small>' + esc(g.titel) + ' · Nivel ' + (i + 1) + '<br>🏆 ' + (S.siege[g.id] || 0) + ' ganadas</small></button>';
      });
      html += '</div>';
    }
    html += '<h4>Formación inicial</h4><div class="md-wahl">' + Object.keys(K.AUFST).map(function (k) { return '<button class="' + (f.a === k ? 'an' : '') + '" data-a="fa" data-v="' + k + '">' + esc(K.AUFST[k].name) + '</button>'; }).join('') + '</div>';
    html += '<h4>Tablero</h4><div class="md-wahl">' + Object.keys(K.FORMEN).map(function (k) { return '<button class="' + (f.f === k ? 'an' : '') + '" data-a="ff" data-v="' + k + '">' + esc(K.FORMEN[k].name) + '</button>'; }).join('') + '</div>';
    html += '<h4>Se gana al sacar</h4><div class="md-wahl">' + [3, 4, 5, 6].map(function (n) { return '<button class="' + (f.ziel === n ? 'an' : '') + '" data-a="fz" data-v="' + n + '">' + n + ' canicas fuera' + (n === 6 ? ' (clásico)' : '') + '</button>'; }).join('') + '</div>';
    html += '<h4>Extras</h4><div class="md-wahl"><button class="' + (f.k ? 'an' : '') + '" data-a="fk">👑 Canicas rey</button></div>';
    if (!zwei) html += '<h4>¿Quién empieza?</h4><div class="md-wahl">' + [[1, 'Yo'], [2, 'El rival'], [3, 'Al azar']].map(function (x) { return '<button class="' + (f.wer === x[0] ? 'an' : '') + '" data-a="fw" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
    html += '<div class="md-reihe"><button class="md-wk" data-a="' + (zwei ? 'zweilos' : 'freilos') + '"><i>▶️</i>¡Vamos!</button></div>';
    UI.ov.dataset.zwei = zwei ? '1' : '';
    ov(html, true);
  }
  function zeigeEinstellen() {
    var SZ = MD.welt.SAETZE, TH = MD.welt.THEMEN;
    var html = zu() + '<h2>⚙️ Ajustes</h2><h4>Canicas</h4><div class="md-wahl">' + Object.keys(SZ).map(function (k) {
      var offen = S.saetze[k], sz = SZ[k];
      return '<button class="' + (S.satz === k ? 'an' : '') + (offen ? '' : ' zu') + '" data-a="satz" data-v="' + k + '"' + (offen ? '' : ' disabled title="Se desbloquea en el Viaje de Canicas"') + '><span class="md-kugelbsp"><span style="--c:' + sz.farben[0] + '"></span><span style="--c:' + sz.farben[1] + '"></span></span>' + esc(sz.name) + (offen ? '' : ' 🔒') + '</button>';
    }).join('') + '</div>';
    html += '<h4>Tu color</h4><div class="md-wahl"><button class="' + (S.farbe === 0 ? 'an' : '') + '" data-a="farbe" data-v="0">Las canicas oscuras</button><button class="' + (S.farbe === 1 ? 'an' : '') + '" data-a="farbe" data-v="1">Las canicas claras</button></div>';
    html += '<h4>Mundo (para partidas libres)</h4><div class="md-wahl">' + Object.keys(TH).map(function (k) { var offen = S.themen[k]; return '<button class="' + (S.thema === k ? 'an' : '') + (offen ? '' : ' zu') + '" data-a="thema" data-v="' + k + '"' + (offen ? '' : ' disabled') + '>' + esc(TH[k].name) + (offen ? '' : ' 🔒') + '</button>'; }).join('') + '</div>';
    html += '<h4>Ayudas</h4><div class="md-wahl"><button class="' + (S.blick ? 'an' : '') + '" data-a="sblick">👁 Ojo del Rival siempre activo</button><button class="' + (S.helfer ? 'an' : '') + '" data-a="shelfer">⚠️ Avisarme si una canica está en peligro</button></div>';
    html += '<h4>Sonido</h4><div class="md-wahl"><button class="' + (S.ton ? 'an' : '') + '" data-a="ston">🔊 Sonidos</button><button class="' + (S.vib ? 'an' : '') + '" data-a="svib">📳 Vibración</button></div>';
    html += '<h4>Progreso</h4><div class="md-stand"></div>';
    ov(html, true);
    if (vonVorn) vonVorn.fuelle(UI.ov.querySelector('.md-stand'), function (sym, titel, unter) { return '<button type="button" class="md-wk zwei" style="justify-content:flex-start;text-align:left"><i>' + sym + '</i><span>' + titel + '<small style="display:block;font-weight:700;font-size:13px;opacity:.85">' + unter + '</small></span></button>'; });
  }
  function zeigeHilfe() {
    ov(zu() + '<div class="md-hilfe"><h2>❓ Cómo se juega</h2><ol>' +
      '<li><b>Objetivo:</b> Empuja seis canicas de tu rival por el borde (en las misiones, a veces menos).</li>' +
      '<li><b>Mover:</b> Toca una, dos o tres canicas propias en fila. Las flechas doradas muestran adónde pueden ir: toca una flecha o desliza en esa dirección.</li>' +
      '<li><b>En línea o de lado:</b> Una fila puede moverse en línea (a lo largo) o de lado (lateral). Cada jugada avanza exactamente un hueco.</li>' +
      '<li><b>Empujar:</b> Solo en línea y solo en superioridad: 2 contra 1, 3 contra 1, 3 contra 2. Como máximo tres canicas propias empujan a la vez.</li>' +
      '<li><b>Fuera:</b> Si detrás de la última canica rival está el borde (o un agujero), cae fuera. Nunca puedes sacar tus propias canicas.</li>' +
      '<li><b>Ojo del Rival 👁:</b> Las flechas rojas muestran lo que el rival podría empujar (rojo oscuro = ¡fuera!) y las verdes, tus oportunidades.</li>' +
      '<li><b>Agrandar 🔍:</b> Separa dos dedos (en el PC: rueda del ratón). Luego mueve el tablero con un dedo. «Todo el tablero» vuelve a mostrarlo todo.</li>' +
      '<li><b>Deshacer ↩️</b> anula tu última jugada y <b>Pista 💡</b> sugiere una buena jugada.</li></ol>' +
      '<h4>Consejos de táctica</h4>' + TIPPS.slice(0, 8).map(function (t) { return '<div class="md-tipp">💡 ' + esc(t) + '</div>'; }).join('') +
      '<div class="md-reihe"><button class="md-wk" data-a="schule"><i>🎓</i>A la Escuela de Canicas</button></div></div>', true);
  }

  /* ───── Tagesduell: jeden Tag eine andere Mischung ───── */
  function tagesDuell() {
    var r = zufallAus(heute() * 7 + 3), ak = Object.keys(K.AUFST), fk = Object.keys(K.FORMEN), offen = GEGNER.filter(function (g, i) { return i <= 2 || S.siege[GEGNER[i - 1].id]; });
    var g = offen[Math.floor(r() * offen.length)] || GEGNER[0];
    neuesSpiel('tag', { g: g.id, a: ak[Math.floor(r() * ak.length)], f: r() < 0.5 ? 'voll' : fk[Math.floor(r() * fk.length)], ziel: 4 + Math.floor(r() * 3), k: r() < 0.3 ? 1 : 0, th: Object.keys(MD.welt.THEMEN)[Math.floor(r() * 8)], titel: 'Duelo del Día', neu: 'Hoy contra ' + g.name + '. Cada día hay una mezcla nueva de rival, formación y tablero.' });
  }

  /* ───── Startbild ───── */
  function besiegt() { var n = 0; GEGNER.forEach(function (g) { if (S.siege[g.id]) n++; }); return n; }
  function zeigeStartbild() {
    if (!window.SpielStartbild) { zeigeMenue(); return; }
    zuOv(); UI.karte.style.display = 'none'; wurzel.classList.add('md-start');
    var lauf = S.lauf, schuleFertig = !!S.schule[SCHULE.length - 1];
    var haupt = lauf ? { text: 'Seguir jugando', unter: lauf.modus === 'reise' ? 'Misión ' + (lauf.cfg.mi + 1) : lauf.modus === 'zwei' ? 'Partida de dos' : 'contra ' + gegner(lauf.cfg.g).name, fn: weiterSpielen }
      : (!schuleFertig && !S.reise) ? { text: 'Aprender a jugar', unter: '🎓 Escuela de Canicas', fn: function () { zeigeSchule(); } }
      : { text: 'Viaje de Canicas', unter: 'Misión ' + (Math.min(S.reise, MISS.length - 1) + 1) + ': ' + MISS[Math.min(S.reise, MISS.length - 1)].t, fn: function () { starteMission(Math.min(S.reise, MISS.length - 1)); } };
    startBild = window.SpielStartbild.zeige(wurzel, {
      hintergrund: 'demo', z: 30, klasse: 'sb-murmel',
      welt: { a: '#6a4424', b: '#1a0f06', c: '#ffd36a', h: '#ffe9b8', g: ['#fff2c0', '#e9a81f'], l: ['#ffd27a', '#e0901c', '#94520a'] },
      titel: 'Duelo de|Canicas'.split('|'), titelGroesse: [48, 72],
      figurHtml: FIGUR, deko: ['⚫', '⚪', '✨', '🏆'],
      unter: 'Saca las canicas del rival del tablero: fácil de aprender y emocionante toda la vida.',
      pillen: [{ sym: '⭐', wert: String(alleSterne()), titel: 'Estrellas del Viaje de Canicas' }, { sym: '🏆', wert: besiegt() + '/' + GEGNER.length, titel: 'Rivales que ya has vencido' }],
      heim: opts.heim ? function () { speichern(); opts.heim(); } : null,
      haupt: haupt,
      kacheln: [
        { sym: '🗺️', text: 'Viaje de Canicas', unter: '⭐ ' + alleSterne() + ' / 120', fn: function () { zeigeReise(); }, farbe: ['#ffd36a', '#e6a21c', '#9a6508'], titel: '40 misiones en 8 mundos', bleiben: true },
        { sym: '🤖', text: 'Contra el PC', unter: '10 rivales', fn: function () { zeigeFrei(false); }, farbe: ['#8ac0ff', '#2e72d0', '#174a8e'], titel: 'Partida libre contra el rival que elijas', bleiben: true },
        { sym: '👥', text: 'Dos jugadores', unter: 'en un solo dispositivo', fn: function () { zeigeFrei(true); }, farbe: ['#9be0a8', '#36ac57', '#1d6e34'], titel: 'Dos personas, un tablero', bleiben: true },
        { sym: '🎓', text: 'Escuela de Canicas', unter: schuleFertig ? '✔ hecho' : 'con Ojo del Rival', punkt: !schuleFertig, fn: function () { zeigeSchule(); }, farbe: ['#e0b0ff', '#9a5ae0', '#5a2aa8'], titel: 'Aprende a jugar paso a paso', bleiben: true },
        { sym: '📅', text: 'Duelo del Día', unter: S.tag[heute()] ? '✔ hecho' : 'nuevo hoy', punkt: !S.tag[heute()], fn: tagesDuell, farbe: ['#ffb08a', '#e0663a', '#9a3a16'], titel: 'Una mezcla nueva cada día' },
        { sym: '⚙️', text: 'Ajustes', unter: 'Canicas, mundo, sonido', fn: function () { zeigeEinstellen(); }, farbe: ['#d8d2c4', '#8a8478', '#4a4640'], titel: 'Canicas, mundo, ayudas, sonidos', bleiben: true }
      ],
      beimZu: function () { startBild = null; wurzel.classList.remove('md-start'); groesse(); }
    });
  }
  function zumStart() { speichern(); if (G && !G.vorbei) { /* Partie bleibt gemerkt */ } zeigeStartbild(); }

  /* Spielstand zurücksetzen (gemeinsamer Baustein) */
  var vonVorn = window.SpielStand ? window.SpielStand.fuer({
    platz: container, opts: opts, key: KEY, welt: { a: '#6a4424', b: '#1a0f06', c: '#ffd36a', g: ['#fff2c0', '#e9a81f'], l: ['#ffd27a', '#e0901c', '#94520a'] },
    frisch: { v: 1 }, behalten: ['ton', 'vib', 'satz', 'farbe', 'thema', 'blick', 'helfer'], bleibt: 'Canicas, mundo, ayudas y sonidos',
    kurz: function () { return 'Misión ' + (S.reise + 1) + ' · ⭐ ' + alleSterne(); },
    weg: function () {
      var l = [['🗺️', 'Viaje de Canicas: misión ' + (S.reise + 1) + ', ⭐ ' + alleSterne()]];
      if (besiegt()) l.push(['🏆', 'Rivales vencidos: ' + besiegt()]);
      var sn = Object.keys(S.schule).length; if (sn) l.push(['🎓', 'Escuela de Canicas: ' + sn + ' lecciones']);
      var fs = Object.keys(S.saetze).length - 1; if (fs) l.push(['⚪', 'Canicas desbloqueadas: ' + fs]);
      return l;
    },
    leer: function () { return !S.reise && !alleSterne() && !besiegt() && !Object.keys(S.schule).length; }
  }) : null;

  /* ───── Knöpfe ───── */
  wurzel.addEventListener('click', function (e) {
    var el = e.target.closest('[data-a]'); if (!el || !wurzel.contains(el) || el.disabled) return;
    var a = el.getAttribute('data-a'), v = el.getAttribute('data-v'), f = S.frei;
    ton.beruehrt = true;
    if (a !== 'tipp') ton.spiel('knopf');
    switch (a) {
      case 'menue': zeigeMenue(); break;
      case 'zu': case 'weiterspielen': zuOv(); if (!G && !startBild) zeigeStartbild(); break;
      case 'undo': rueckgaengig(); break;
      case 'ganz': W.zoomZurueck(); break;
      case 'tipp': tipp(); break;
      case 'blick': S.blick = !S.blick; if (G && G.cfg.blick && !S.blick) G.cfg.blick = 0; speichern(); hud(); zeigeBlickJetzt(); info(blickAn() ? '👁 Ojo del Rival activado: rojo = peligro para ti, verde = tu oportunidad' : 'Ojo del Rival desactivado'); break;
      case 'start': zuOv(); zumStart(); break;
      case 'nochmal':
        if (!G) break;
        if (G.modus === 'schule' && G.lek && !G.lek.partie) { starteLektion(G.cfg.lek); break; }
        neuesSpiel(G.modus, G.cfg); break;
      case 'naechste': starteMission(Math.min(G.cfg.mi + 1, MISS.length - 1)); break;
      case 'reise': zeigeReise(); break;
      case 'mission': starteMission(+el.getAttribute('data-i')); break;
      case 'schule': zeigeSchule(); break;
      case 'lektion': starteLektion(+el.getAttribute('data-i')); break;
      case 'lekneu': starteLektion(G.cfg.lek); break;
      case 'hilfe': zeigeHilfe(); break;
      case 'einstellen': zeigeEinstellen(); break;
      case 'fg': f.g = v; zeigeFrei(false); break;
      case 'fa': f.a = v; zeigeFrei(!!UI.ov.dataset.zwei); break;
      case 'ff': f.f = v; zeigeFrei(!!UI.ov.dataset.zwei); break;
      case 'fz': f.ziel = +v; zeigeFrei(!!UI.ov.dataset.zwei); break;
      case 'fk': f.k = f.k ? 0 : 1; zeigeFrei(!!UI.ov.dataset.zwei); break;
      case 'fw': f.wer = +v; zeigeFrei(false); break;
      case 'freilos': speichern(); neuesSpiel('frei', { g: f.g, a: f.a, f: f.f, ziel: f.ziel, k: f.k, wer: f.wer }); break;
      case 'zweilos': speichern(); neuesSpiel('zwei', { a: f.a, f: f.f, ziel: f.ziel, k: f.k }); break;
      case 'satz': S.satz = v; W.setzeSatz(v, S.farbe); speichern(); hud(); zeigeEinstellen(); break;
      case 'farbe': S.farbe = +v; W.setzeSatz(S.satz, S.farbe); speichern(); hud(); zeigeEinstellen(); break;
      case 'thema': S.thema = v; if (!G || G.modus !== 'reise') W.thema(v); speichern(); zeigeEinstellen(); break;
      case 'sblick': S.blick = !S.blick; speichern(); hud(); zeigeEinstellen(); break;
      case 'shelfer': S.helfer = !S.helfer; speichern(); zeigeEinstellen(); break;
      case 'ston': S.ton = !S.ton; ton.an = S.ton; speichern(); zeigeEinstellen(); break;
      case 'svib': S.vib = !S.vib; ton.vib = S.vib; speichern(); zeigeEinstellen(); break;
    }
  });
  function taste(e) {
    if (e.key === 'Escape') { if (UI.ov.classList.contains('da')) { zuOv(); if (!G && !startBild) zeigeStartbild(); } else if (G && G.sel.length) waehle([]); else zeigeMenue(); }
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') rueckgaengig();
  }
  document.addEventListener('keydown', taste);
  var speicherIv = setInterval(speichern, 15000);
  function zurueck() {
    if (UI.ov.classList.contains('da')) { zuOv(); if (!G && !startBild) zeigeStartbild(); return true; }
    if (startBild) return false;
    zumStart(); return true;
  }

  groesse();
  /* hinter dem Startbild liegt schon ein aufgestelltes Brett */
  W.aufstellen(S.lauf ? entpacke(S.lauf.b) : K.neu('belgisch', 'voll'));
  zeigeStartbild();

  return {
    destroy: function () {
      if (dead) return;
      if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); }
      speichern(); dead = true; clearInterval(speicherIv); clearTimeout(blaseT);
      document.removeEventListener('keydown', taste);
      if (ro) ro.disconnect(); else window.removeEventListener('resize', groesse);
      ton.zu(); W.destroy();
      if (wurzel.parentNode) wurzel.parentNode.removeChild(wurzel);
    },
    zumStart: zumStart,
    weiter: function () { groesse(); },
    back: zurueck,
    _test: {
      S: function () { return S; }, G: function () { return G; }, W: W, K: K, MISS: MISS, SCHULE: SCHULE, GEGNER: GEGNER,
      mission: starteMission, lektion: starteLektion, frei: function (c) { neuesSpiel('frei', c); }, zwei: function (c) { neuesSpiel('zwei', c); },
      ziehe: function (m) { ausfuehren(m, true); }, tippe: tippeKugel, drohungen: drohungen, reise: zeigeReise, schule: zeigeSchule, einstellen: zeigeEinstellen, hilfe: zeigeHilfe, frei2: zeigeFrei, start: zeigeStartbild
    }
  };
}
MD.start = function (platz, opts) { return (window.SpielStand ? window.SpielStand.huelle(start) : start)(platz, opts); };
})();
