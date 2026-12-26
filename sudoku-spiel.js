// Spiele-Ecke – Sudoku: 6×6 bis 25×25 in vier Stufen, jedes Rätsel mit genau einer Lösung, Sudoku des Tages,
// Tipps mit Erklärung, Notizen, Farbwelten und eigenes Bild als Hintergrund.
// Alles bleibt auf dem Gerät (Eintrag „spiele-ecke-sudoku“ im Speicher, Bild in der Browser-Ablage), nichts geht ins Internet.
/* Spiele-Ecke – Sudoku, Teil 1: der Rechenkern (ohne Bildschirm).
   Gitter in fünf Größen (6×6, 9×9, 12×12, 16×16, 25×25), Zufall mit Startwert, ein Löser, der wie ein Mensch
   Schritt für Schritt vorgeht (daran misst sich die Stufe), der Rätsel-Bauer, der Tipp-Finder und ein Prüfer
   für abgetippte Zeitungs-Rätsel. Stellt window.SudokuKern bereit; sudoku.js baut darauf das Spiel. */
(function () {
'use strict';

/* ───────── Zufall mit Startwert: gleicher Startwert → gleiches Rätsel (z. B. das Sudoku des Tages) ───────── */
function zufall(seed) {
  var a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    var t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashText(s) {
  var h = 2166136261 >>> 0;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}
function mische(arr, rnd) {
  for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
  return arr;
}
function reihe(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }
function bitsZahl(x) {
  x = x - ((x >>> 1) & 0x55555555);
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return (((x + (x >>> 4)) & 0x0F0F0F0F) * 0x01010101) >>> 24;
}
function ersteBit(x) { return 31 - Math.clz32(x & -x); }

/* ───────── Formen: Seitenlänge n, Kästchen bh Reihen hoch und bw Spalten breit ───────── */
var FORMEN = {
  6: { n: 6, bh: 2, bw: 3 }, 9: { n: 9, bh: 3, bw: 3 }, 12: { n: 12, bh: 3, bw: 4 },
  16: { n: 16, bh: 4, bw: 4 }, 25: { n: 25, bh: 5, bw: 5 }
};
var formSpeicher = {};
/* Einheiten: 0…n-1 = Reihen, n…2n-1 = Spalten, 2n…3n-1 = Kästchen. */
function form(n) {
  if (formSpeicher[n]) return formSpeicher[n];
  var f = FORMEN[n];
  if (!f) throw new Error('Diese Größe gibt es nicht: ' + n);
  var NN = n * n, units = [], unitsOf = [], peers = [], stapel = n / f.bw, i, r, c, u;
  for (r = 0; r < n; r++) { u = []; for (c = 0; c < n; c++) u.push(r * n + c); units.push(u); }
  for (c = 0; c < n; c++) { u = []; for (r = 0; r < n; r++) u.push(r * n + c); units.push(u); }
  for (var b = 0; b < n; b++) {
    var br = Math.floor(b / stapel) * f.bh, bc = (b % stapel) * f.bw;
    u = [];
    for (r = 0; r < f.bh; r++) for (c = 0; c < f.bw; c++) u.push((br + r) * n + bc + c);
    units.push(u);
  }
  for (i = 0; i < NN; i++) {
    r = Math.floor(i / n); c = i % n;
    unitsOf.push([r, n + c, 2 * n + Math.floor(r / f.bh) * stapel + Math.floor(c / f.bw)]);
  }
  for (i = 0; i < NN; i++) {
    var da = {}, liste = [];
    for (var k = 0; k < 3; k++) units[unitsOf[i][k]].forEach(function (p) { if (p !== i && !da[p]) { da[p] = 1; liste.push(p); } });
    peers.push(Int16Array.from(liste));
  }
  var F = { n: n, bh: f.bh, bw: f.bw, NN: NN, voll: (1 << n) - 1,
            units: units.map(function (x) { return Int16Array.from(x); }), unitsOf: unitsOf, peers: peers };
  formSpeicher[n] = F;
  return F;
}

/* ───────── Der Löser wie ein Mensch ─────────
   stufe 1 = nur „Einzelne“ (in ein Feld passt nur eine Zahl / eine Zahl passt nur an eine Stelle)
   stufe 2 = dazu Paare (offen und versteckt) und „zeigende“ Zahlen (Kästchen ↔ Reihe/Spalte)
   stufe 3 = dazu Dreier (offen und versteckt) und der X-Flügel
   Ergebnis: { geloest, kaputt, hoechste (höchster gebrauchter Trick), zaehl[1..3] (wie oft), val } */
function logik(F, gitter, maxStufe) {
  var n = F.n, NN = F.NN, units = F.units, unitsOf = F.unitsOf, peers = F.peers, NU = 3 * n;
  var val = new Int8Array(NN), cand = new Int32Array(NN), anz = new Int8Array(NN);
  var cnt = new Int16Array(NU * n), fest = new Uint8Array(NU * n);
  var qn = [], qh = [], kaputt = false, leer = NN, hoechste = 0, zaehl = [0, 0, 0, 0], i, k;
  for (i = 0; i < NN; i++) { cand[i] = F.voll; anz[i] = n; }
  for (i = 0; i < NU * n; i++) cnt[i] = n;

  function weg(p, d) {   // Kandidat d (0-basiert) fällt in Feld p weg
    var b = 1 << d;
    if (val[p] || !(cand[p] & b)) return;
    cand[p] &= ~b; anz[p]--;
    if (anz[p] === 0) { kaputt = true; return; }
    if (anz[p] === 1) qn.push(p);
    var us = unitsOf[p];
    for (var j = 0; j < 3; j++) {
      var x = us[j] * n + d;
      cnt[x]--;
      if (!fest[x]) { if (cnt[x] === 0) kaputt = true; else if (cnt[x] === 1) qh.push(x); }
    }
  }
  function setze(c, d) {
    if (val[c]) { if (val[c] !== d + 1) kaputt = true; return; }
    if (!(cand[c] & (1 << d))) { kaputt = true; return; }
    val[c] = d + 1; leer--;
    var us = unitsOf[c], j, x, rest = cand[c] & ~(1 << d);
    for (j = 0; j < 3; j++) { x = us[j] * n + d; if (fest[x]) kaputt = true; fest[x] = 1; }
    cand[c] = 0; anz[c] = 0;
    while (rest) {
      var e = ersteBit(rest); rest &= rest - 1;
      for (j = 0; j < 3; j++) {
        x = us[j] * n + e; cnt[x]--;
        if (!fest[x]) { if (cnt[x] === 0) kaputt = true; else if (cnt[x] === 1) qh.push(x); }
      }
    }
    var ps = peers[c];
    for (j = 0; j < ps.length; j++) if (!val[ps[j]]) weg(ps[j], d);
  }
  function einzelne() {
    var tat = false;
    while (!kaputt && (qn.length || qh.length)) {
      if (qn.length) {
        var p = qn.pop();
        if (!val[p] && anz[p] === 1) { setze(p, ersteBit(cand[p])); zaehl[1]++; tat = true; }
        continue;
      }
      var x = qh.pop();
      if (fest[x] || cnt[x] !== 1) continue;
      var u = Math.floor(x / n), dd = x % n, cells = units[u], b = 1 << dd;
      for (var j = 0; j < cells.length; j++) if (!val[cells[j]] && (cand[cells[j]] & b)) { setze(cells[j], dd); zaehl[1]++; tat = true; break; }
    }
    return tat;
  }
  function nimmWeg(c, maske) { var tat = false, m = cand[c] & maske; while (m) { var e = ersteBit(m); m &= m - 1; weg(c, e); tat = true; } return tat; }
  function zeigende() {
    for (var u = 0; u < NU; u++) {
      var cells = units[u];
      for (var d = 0; d < n; d++) {
        var x = u * n + d;
        if (fest[x] || cnt[x] < 2 || cnt[x] > Math.max(F.bh, F.bw)) continue;
        var b = 1 << d, r0 = -1, c0 = -1, b0 = -1, gr = true, gc = true, gb = true;
        for (var j = 0; j < cells.length; j++) {
          var c = cells[j];
          if (val[c] || !(cand[c] & b)) continue;
          var us = unitsOf[c];
          if (r0 < 0) { r0 = us[0]; c0 = us[1]; b0 = us[2]; }
          else { if (us[0] !== r0) gr = false; if (us[1] !== c0) gc = false; if (us[2] !== b0) gb = false; }
        }
        var ziele = [], art = u < n ? 0 : u < 2 * n ? 1 : 2;
        if (art === 2) { if (gr) ziele.push(r0); if (gc) ziele.push(c0); } else if (gb) ziele.push(b0);
        var tat = false;
        for (var z = 0; z < ziele.length; z++) {
          var zc = units[ziele[z]];
          for (j = 0; j < zc.length; j++) {
            var p = zc[j];
            if (val[p] || !(cand[p] & b) || unitsOf[p][art] === u) continue;
            weg(p, d); tat = true;
          }
        }
        if (tat) return true;
      }
    }
    return false;
  }
  function paare() {
    for (var u = 0; u < NU; u++) {
      var cells = units[u], zw = [], j, c, a, bb;
      for (j = 0; j < cells.length; j++) { c = cells[j]; if (!val[c] && anz[c] === 2) zw.push(c); }
      for (a = 0; a < zw.length; a++) for (bb = a + 1; bb < zw.length; bb++) {
        if (cand[zw[a]] !== cand[zw[bb]]) continue;
        var m = cand[zw[a]], tat = false;
        for (j = 0; j < cells.length; j++) { c = cells[j]; if (!val[c] && c !== zw[a] && c !== zw[bb] && nimmWeg(c, m)) tat = true; }
        if (tat) return true;
      }
      var dz = [], pos = [];
      for (var d = 0; d < n; d++) {
        var x = u * n + d;
        if (fest[x] || cnt[x] !== 2) continue;
        var pm = 0;
        for (j = 0; j < cells.length; j++) if (!val[cells[j]] && (cand[cells[j]] & (1 << d))) pm |= 1 << j;
        dz.push(d); pos.push(pm);
      }
      for (a = 0; a < dz.length; a++) for (bb = a + 1; bb < dz.length; bb++) {
        if (pos[a] !== pos[bb]) continue;
        var keep = (1 << dz[a]) | (1 << dz[bb]), q = pos[a], tat2 = false;
        while (q) { var kk = ersteBit(q); q &= q - 1; if (nimmWeg(cells[kk], ~keep)) tat2 = true; }
        if (tat2) return true;
      }
    }
    return false;
  }
  function dreier() {
    for (var u = 0; u < NU; u++) {
      var cells = units[u], kl = [], j, c, a, b, e;
      for (j = 0; j < cells.length; j++) { c = cells[j]; if (!val[c] && anz[c] >= 2 && anz[c] <= 3) kl.push(c); }
      if (kl.length >= 3 && kl.length <= 14) {
        for (a = 0; a < kl.length; a++) for (b = a + 1; b < kl.length; b++) for (e = b + 1; e < kl.length; e++) {
          var m = cand[kl[a]] | cand[kl[b]] | cand[kl[e]];
          if (bitsZahl(m) !== 3) continue;
          var tat = false;
          for (j = 0; j < cells.length; j++) { c = cells[j]; if (!val[c] && c !== kl[a] && c !== kl[b] && c !== kl[e] && nimmWeg(c, m)) tat = true; }
          if (tat) return true;
        }
      }
      var dz = [], pos = [];
      for (var d = 0; d < n; d++) {
        var x = u * n + d;
        if (fest[x] || cnt[x] < 2 || cnt[x] > 3) continue;
        var pm = 0;
        for (j = 0; j < cells.length; j++) if (!val[cells[j]] && (cand[cells[j]] & (1 << d))) pm |= 1 << j;
        dz.push(d); pos.push(pm);
      }
      if (dz.length >= 3 && dz.length <= 14) {
        for (a = 0; a < dz.length; a++) for (b = a + 1; b < dz.length; b++) for (e = b + 1; e < dz.length; e++) {
          var pmm = pos[a] | pos[b] | pos[e];
          if (bitsZahl(pmm) !== 3) continue;
          var keep = (1 << dz[a]) | (1 << dz[b]) | (1 << dz[e]), q = pmm, tat2 = false;
          while (q) { var kk = ersteBit(q); q &= q - 1; if (nimmWeg(cells[kk], ~keep)) tat2 = true; }
          if (tat2) return true;
        }
      }
    }
    return false;
  }
  function xFluegel() {
    for (var d = 0; d < n; d++) {
      var b = 1 << d;
      for (var art = 0; art < 2; art++) {
        var basis = [], masken = [], i2, j;
        for (i2 = 0; i2 < n; i2++) {
          var u = art * n + i2, x = u * n + d;
          if (fest[x] || cnt[x] !== 2) continue;
          var cells = units[u], pm = 0;
          for (j = 0; j < n; j++) if (!val[cells[j]] && (cand[cells[j]] & b)) pm |= 1 << j;
          basis.push(i2); masken.push(pm);
        }
        for (var a = 0; a < basis.length; a++) for (var bb = a + 1; bb < basis.length; bb++) {
          if (masken[a] !== masken[bb]) continue;
          var q = masken[a], tat = false;
          while (q) {
            var k2 = ersteBit(q); q &= q - 1;
            var zc = units[(1 - art) * n + k2];
            for (j = 0; j < n; j++) {
              var p = zc[j], linie = art === 0 ? Math.floor(p / n) : p % n;
              if (linie === basis[a] || linie === basis[bb] || val[p] || !(cand[p] & b)) continue;
              weg(p, d); tat = true;
            }
          }
          if (tat) return true;
        }
      }
    }
    return false;
  }

  for (i = 0; i < NN; i++) if (gitter[i]) { setze(i, gitter[i] - 1); if (kaputt) return { geloest: false, kaputt: true, hoechste: 0, zaehl: zaehl, val: val }; }
  while (!kaputt && leer > 0) {
    if (einzelne()) { if (hoechste < 1) hoechste = 1; continue; }
    if (kaputt || leer === 0) break;
    if (maxStufe >= 2 && (zeigende() || paare())) { if (hoechste < 2) hoechste = 2; zaehl[2]++; continue; }
    if (maxStufe >= 3 && (dreier() || xFluegel())) { hoechste = 3; zaehl[3]++; continue; }
    break;
  }
  return { geloest: !kaputt && leer === 0, kaputt: kaputt, hoechste: hoechste, zaehl: zaehl, val: val };
}

/* ───────── Eine fertige Lösung ─────────
   Bis 9×9: echter Zufall (Feld für Feld mit Zurückgehen). Größer: ein gültiges Grundmuster, dann Reihen innerhalb der
   Bänder, die Bänder, Spalten innerhalb der Stapel, die Stapel und die Zahlen selbst durchmischen (und ggf. spiegeln). */
function loesung(F, rnd) {
  var n = F.n, NN = F.NN;
  if (n <= 9) {
    var g = new Int8Array(NN), schritte = 0;
    var fuell = function (c) {
      if (c === NN) return true;
      if (++schritte > 200000) return false;
      var m = F.voll, ps = F.peers[c];
      for (var j = 0; j < ps.length; j++) if (g[ps[j]]) m &= ~(1 << (g[ps[j]] - 1));
      var ds = [];
      while (m) { var e = ersteBit(m); m &= m - 1; ds.push(e + 1); }
      mische(ds, rnd);
      for (j = 0; j < ds.length; j++) { g[c] = ds[j]; if (fuell(c + 1)) return true; }
      g[c] = 0;
      return false;
    };
    if (fuell(0)) return g;
  }
  var bh = F.bh, bw = F.bw, grund = new Int8Array(NN), r, c;
  for (r = 0; r < n; r++) for (c = 0; c < n; c++) grund[r * n + c] = ((bw * (r % bh) + Math.floor(r / bh) + c) % n) + 1;
  var rows = [], cols = [];
  mische(reihe(n / bh), rnd).forEach(function (b) { mische(reihe(bh), rnd).forEach(function (x) { rows.push(b * bh + x); }); });
  mische(reihe(n / bw), rnd).forEach(function (s) { mische(reihe(bw), rnd).forEach(function (x) { cols.push(s * bw + x); }); });
  var dig = [0].concat(mische(reihe(n).map(function (x) { return x + 1; }), rnd));
  var dreh = bh === bw && rnd() < 0.5, aus = new Int8Array(NN);
  for (r = 0; r < n; r++) for (c = 0; c < n; c++) {
    var v = dig[grund[rows[r] * n + cols[c]]];
    if (dreh) aus[c * n + r] = v; else aus[r * n + c] = v;
  }
  return aus;
}

/* ───────── Stufen ─────────
   max = höchster Trick, den der Löser benutzen darf · brauche = so ein Trick muss auch wirklich nötig sein
   anteil = so viele Felder (Anteil) bleiben mindestens vorgegeben – macht „Gemütlich“ wirklich gemütlich */
var STUFEN = {
  gemuetlich: { max: 1, anteil: 0.5 },
  leicht: { max: 1, anteil: 0 },
  mittel: { max: 2, brauche: 2, anteil: 0 },
  knifflig: { max: 3, brauche: 3, anteil: 0 }
};

/* ───────── Der Rätsel-Bauer ─────────
   Als „Generator“: Er gibt zwischendurch den Fortschritt (0…1) ab, damit das Handy dabei nicht hängt.
   Am Ende steht das Rätsel im Rückgabewert: { n, stufe, raetsel, loesung, hoechste, zaehl, vorgaben }.
   fest = true: ohne Zeitgrenze (immer dasselbe Ergebnis – für das Sudoku des Tages). */
function* bauer(n, stufe, seed, fest) {
  var F = form(n), rnd = zufall(seed), S = STUFEN[stufe] || STUFEN.leicht;
  // Bei 9×9 kommt ein Profi-Trick seltener vor (dafür ist ein Versuch blitzschnell) – also öfter würfeln
  var maxVersuche = S.brauche ? (n <= 9 ? 90 : n <= 12 ? 6 : n <= 16 ? 3 : 2) : 1;
  var zeitGrenze = fest ? Infinity : (n <= 9 ? 4000 : n <= 16 ? 9000 : 16000), t0 = Date.now(), best = null;
  // 6×6 braucht nie Profi-Tricks – dort unterscheiden sich die Stufen über die Zahl der Vorgaben
  var anteil = n === 6 ? ({ gemuetlich: 0.5, leicht: 0.42, mittel: 0.36 }[stufe] || 0) : S.anteil;
  // „Knifflig“: viele Profi-Schritte, am liebsten auch ein Dreier oder X-Flügel – der beste Versuch gewinnt
  var wert = function (k) { return k.zaehl[3] * 6 + k.zaehl[2]; };
  for (var versuch = 1; ; versuch++) {
    var lsg = loesung(F, rnd), g = Int8Array.from(lsg), gruppen = [], gesehen = new Uint8Array(F.NN), i;
    for (i = 0; i < F.NN; i++) {
      if (gesehen[i]) continue;
      var j = F.NN - 1 - i;
      gesehen[i] = gesehen[j] = 1;
      gruppen.push(i === j ? [i] : [i, j]);
    }
    mische(gruppen, rnd);
    var ziel = Math.round(F.NN * anteil), vorg = F.NN, idx = 0, block = Math.max(1, Math.floor(gruppen.length / 8));
    while (idx < gruppen.length) {
      if (ziel && vorg <= ziel) break;
      var teil = gruppen.slice(idx, idx + block), weg = 0;
      teil.forEach(function (gr) { gr.forEach(function (c) { g[c] = 0; weg++; }); });
      var ok = (!ziel || vorg - weg >= ziel - 1) && logik(F, g, S.max).geloest;
      if (ok) { vorg -= weg; idx += teil.length; }
      else {
        teil.forEach(function (gr) { gr.forEach(function (c) { g[c] = lsg[c]; }); });
        if (block > 1) block = Math.max(1, Math.floor(block / 2)); else idx++;
      }
      yield Math.min(0.99, ((versuch - 1) + idx / gruppen.length) / maxVersuche);
    }
    var erg = logik(F, g, S.max);
    var kand = { n: n, stufe: stufe, raetsel: g, loesung: lsg, hoechste: erg.hoechste, zaehl: erg.zaehl.slice(), vorgaben: vorg };
    var gut = erg.geloest && (!S.brauche || erg.hoechste >= S.brauche);
    if (stufe === 'knifflig') gut = gut && kand.zaehl[2] >= 3;
    if (gut) return kand;
    if (erg.geloest && (!best || wert(kand) > wert(best))) best = kand;
    if (versuch >= maxVersuche || Date.now() - t0 > zeitGrenze) return best || kand;
  }
}
/* Dasselbe in einem Rutsch (für Tests und kleine Rätsel). */
function baueSofort(n, stufe, seed, fest) {
  var it = bauer(n, stufe, seed, fest), r;
  do { r = it.next(); } while (!r.done);
  return r.value;
}

/* ───────── Was passt noch? (aus den eingetragenen Zahlen, ohne Notizen) ───────── */
function kandidaten(F, werte) {
  var NN = F.NN, cand = new Int32Array(NN);
  for (var c = 0; c < NN; c++) {
    if (werte[c]) continue;
    var m = F.voll, ps = F.peers[c];
    for (var j = 0; j < ps.length; j++) if (werte[ps[j]]) m &= ~(1 << (werte[ps[j]] - 1));
    cand[c] = m;
  }
  return cand;
}

/* ───────── Tipp-Finder: der nächste Schritt, den ein Mensch sehen kann ─────────
   { art: 'nackt', zelle, zahl }                → in dieses Feld passt nur noch eine Zahl
   { art: 'versteckt', zelle, zahl, einheit }   → die Zahl passt in Reihe/Spalte/Kästchen nur hierhin
   null                                          → dafür bräuchte man einen Profi-Trick */
function tipp(F, werte, rnd) {
  var n = F.n, NN = F.NN, cand = kandidaten(F, werte), c, u, d, j;
  var start = rnd ? Math.floor(rnd() * NN) : 0;
  // Erst die Kästchen (am leichtesten zu sehen), dann Reihen und Spalten
  var reihenfolge = [];
  for (u = 2 * n; u < 3 * n; u++) reihenfolge.push(u);
  for (u = 0; u < 2 * n; u++) reihenfolge.push(u);
  for (var k = 0; k < NN; k++) {
    c = (start + k) % NN;
    if (!werte[c] && bitsZahl(cand[c]) === 1) return { art: 'nackt', zelle: c, zahl: ersteBit(cand[c]) + 1 };
  }
  for (var r = 0; r < reihenfolge.length; r++) {
    u = reihenfolge[r];
    var cells = F.units[u], da = 0;
    for (j = 0; j < cells.length; j++) if (werte[cells[j]]) da |= 1 << (werte[cells[j]] - 1);
    for (d = 0; d < n; d++) {
      if (da & (1 << d)) continue;
      var wo = -1, anzahl = 0;
      for (j = 0; j < cells.length; j++) if (!werte[cells[j]] && (cand[cells[j]] & (1 << d))) { wo = cells[j]; anzahl++; }
      if (anzahl === 1) return { art: 'versteckt', zelle: wo, zahl: d + 1, einheit: u };
    }
  }
  return null;
}

/* ───────── Zeitungs-Rätsel prüfen: Widersprüche? Wie viele Lösungen (höchstens bis „grenze“)? ───────── */
function pruefeEingabe(F, gitter, grenze) {
  var NN = F.NN, g = Int8Array.from(gitter), dop = [], c, j;
  for (c = 0; c < NN; c++) {
    if (!g[c]) continue;
    var ps = F.peers[c];
    for (j = 0; j < ps.length; j++) if (g[ps[j]] === g[c]) { dop.push(c); break; }
  }
  if (dop.length) return { anzahl: 0, doppelt: dop };
  var anzahl = 0, erste = null, schritte = 0, abbruch = false;
  function suche() {
    if (++schritte > 3000000) { abbruch = true; return true; }
    var best = -1, bm = 0, bz = 99;
    for (var z = 0; z < NN; z++) {
      if (g[z]) continue;
      var m = F.voll, pz = F.peers[z];
      for (var k = 0; k < pz.length; k++) if (g[pz[k]]) m &= ~(1 << (g[pz[k]] - 1));
      var b = bitsZahl(m);
      if (b === 0) return false;
      if (b < bz) { bz = b; best = z; bm = m; if (b === 1) break; }
    }
    if (best < 0) { anzahl++; if (!erste) erste = Int8Array.from(g); return anzahl >= (grenze || 2); }
    while (bm) { var e = ersteBit(bm); bm &= bm - 1; g[best] = e + 1; if (suche()) return true; }
    g[best] = 0;
    return false;
  }
  suche();
  return { anzahl: anzahl, loesung: erste, abbruch: abbruch, doppelt: [] };
}

/* ───────── Gitter als kurzer Text (zum Speichern): 0 = leer, 1…9, dann A…P für 10…25 ───────── */
var ZEICHEN = '0123456789ABCDEFGHIJKLMNOP';
function alsText(g) { var s = ''; for (var i = 0; i < g.length; i++) s += ZEICHEN.charAt(g[i]); return s; }
function ausText(s, NN) {
  var g = new Int8Array(NN);
  for (var i = 0; i < NN && i < s.length; i++) { var v = ZEICHEN.indexOf(s.charAt(i)); g[i] = v > 0 ? v : 0; }
  return g;
}

window.SudokuKern = {
  FORMEN: FORMEN, STUFEN: STUFEN, form: form, logik: logik, loesung: loesung, bauer: bauer, baueSofort: baueSofort,
  kandidaten: kandidaten, tipp: tipp, pruefeEingabe: pruefeEingabe, zufall: zufall, hashText: hashText,
  alsText: alsText, ausText: ausText, bitsZahl: bitsZahl, ersteBit: ersteBit
};
})();
/* Spiele-Ecke – Sudoku, Teil 2: Aussehen (Stilvorlage), kleine Bau-Helfer und Hinweis-Zettel. */
(function (T) {
'use strict';

/* Element bauen: T.h('button', {class:'x', text:'Hallo', onclick: fn}, kind1, kind2 …) – null/false-Kinder fallen weg */
T.h = function (tag, props) {
  var el = document.createElement(tag), k, i;
  if (props) for (k in props) {
    var v = props[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'style' && typeof v === 'object') { for (var s in v) el.style.setProperty(s, v[s]); }
    else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (i = 2; i < arguments.length; i++) T.dazu(el, arguments[i]);
  return el;
};
T.dazu = function (el, x) {
  if (x == null || x === false) return;
  if (Array.isArray(x)) { for (var i = 0; i < x.length; i++) T.dazu(el, x[i]); return; }
  el.appendChild(typeof x === 'string' || typeof x === 'number' ? document.createTextNode(String(x)) : x);
};
/* Großer Knopf mit Symbol und Wort */
T.knopf = function (symbol, wort, klick, extra) {
  return T.h('button', { class: 'sd-k' + (extra ? ' ' + extra : ''), type: 'button', onclick: klick },
    symbol ? T.h('b', { class: 'sd-sym', text: symbol }) : null, wort ? T.h('span', { text: wort }) : null);
};

/* Hinweis-Zettel unten (verschwindet von selbst), optional mit Knopf, z. B. „↩ Rückgängig“ */
T.toast = function (wurzel, text, knopf, aktion, dauer) {
  var alt = wurzel.querySelector('.sd-toast');
  if (alt) alt.remove();
  var t = T.h('div', { class: 'sd-toast', role: 'status' }, T.h('span', { text: text }),
    knopf ? T.h('button', { class: 'sd-toast-k', type: 'button', text: knopf, onclick: function (e) { e.stopPropagation(); t.remove(); aktion(); } }) : null);
  wurzel.appendChild(t);
  setTimeout(function () { t.classList.add('sd-weg'); setTimeout(function () { t.remove(); }, 450); }, dauer || (knopf ? 6500 : 3200));
  return t;
};

var CSS = [
'.sd-wurzel{position:relative;width:100%;height:100%;overflow:hidden;color:var(--sd-text);font-family:"Segoe UI",system-ui,-apple-system,Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;touch-action:manipulation;background:#cfd9ea;font-size:17px}',
'.sd-wurzel *{box-sizing:border-box}',
'.sd-hg{position:absolute;inset:-2px;background:var(--sd-hg);background-size:cover;background-position:center;z-index:0}',
'.sd-hg.sd-fliess,.sd-fliess .sd-brett,.sd-fliess .sd-logo{animation:sd-farbe 75s steps(150) infinite}',
'@keyframes sd-farbe{from{filter:hue-rotate(0deg)}to{filter:hue-rotate(360deg)}}',
'.sd-schleier{position:absolute;inset:0;z-index:0;pointer-events:none;background:var(--sd-schleier,none)}',
'.sd-seite{position:absolute;inset:0;z-index:1;display:flex;flex-direction:column;overflow:hidden}',
'.sd-scroll{flex:1;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;padding:10px 14px 30px}',
'.sd-innen{max-width:760px;margin:0 auto}',
/* Knöpfe */
'button.sd-k{font:inherit;font-weight:700;font-size:17px;border:0;border-radius:15px;padding:10px 16px;min-height:52px;cursor:pointer;background:var(--sd-knopf);color:var(--sd-knopf-text);box-shadow:0 4px 0 var(--sd-knopf-tief),0 7px 14px rgba(0,0,0,.16);display:inline-flex;align-items:center;justify-content:center;gap:8px;transition:transform .08s,box-shadow .08s;line-height:1.15;text-align:center}',
'button.sd-k:active{transform:translateY(3px);box-shadow:0 1px 0 var(--sd-knopf-tief),0 2px 6px rgba(0,0,0,.2)}',
'button.sd-k .sd-sym{font-size:1.25em;line-height:1}',
'button.sd-k.sd-haupt{background:var(--sd-akzent);color:var(--sd-akzent-text);box-shadow:0 4px 0 var(--sd-akzent-tief),0 8px 18px rgba(0,0,0,.24)}',
'button.sd-k.sd-breit{width:100%}',
'button.sd-k:disabled{opacity:.4;cursor:default;transform:none}',
/* Kopfzeile */
'.sd-kopf{flex:none;display:flex;align-items:center;gap:8px;padding:8px 10px;min-height:58px;position:relative;z-index:3}',
'.sd-kopf button.sd-k{min-height:44px;padding:6px 12px;font-size:15px;border-radius:13px}',
'.sd-titel{flex:1;min-width:0;text-align:center;font-weight:800;font-size:18px;line-height:1.15;color:var(--sd-text);text-shadow:0 1px 3px var(--sd-text-schatten,rgba(0,0,0,.15));overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}',
'.sd-schmal .sd-titel{font-size:15px}',
'.sd-ohne-rest button.sd-taste small{display:none}',
'.sd-uhr{font-variant-numeric:tabular-nums;font-weight:600;opacity:.85;margin-left:8px}',
/* Karten */
'.sd-karte{background:var(--sd-karte);color:var(--sd-karte-text);border-radius:22px;padding:16px;box-shadow:0 10px 26px rgba(0,0,0,.16);margin:0 0 14px;position:relative}',
'.sd-glas .sd-karte,.sd-glas .sd-blatt{backdrop-filter:blur(14px) saturate(1.2);-webkit-backdrop-filter:blur(14px) saturate(1.2)}',
'.sd-karte h2{margin:0 0 8px;font-size:21px;line-height:1.2}',
'.sd-karte p{margin:4px 0 12px;line-height:1.4}',
'.sd-klein{font-size:14px;opacity:.75}',
'.sd-reihe{display:flex;gap:10px;flex-wrap:wrap;align-items:center}',
'.sd-reihe>.sd-k{flex:1 1 150px}',
/* Schriftzug aus Würfeln */
'.sd-logo{display:flex;justify-content:center;gap:5px;margin:6px 0 14px;flex-wrap:wrap}',
'.sd-logo span{display:grid;place-items:center;width:46px;height:50px;border-radius:12px;background:var(--sd-feld);color:var(--sd-vorgabe);font-weight:900;font-size:31px;box-shadow:0 6px 0 var(--sd-brett),0 12px 20px rgba(0,0,0,.25);transform:rotate(var(--r,0deg)) translateY(var(--y,0px));text-shadow:0 2px 0 var(--sd-vorgabe-tief)}',
'.sd-logo span:nth-child(even){color:var(--sd-zahl);text-shadow:0 2px 0 var(--sd-zahl-tief)}',
/* Start: Weiterspielen, Tag, Neu */
'.sd-weiter{display:flex;gap:12px;align-items:center}',
'.sd-weiter .sd-k{flex:1}',
'.sd-fort{height:10px;border-radius:5px;background:rgba(127,127,127,.25);overflow:hidden;margin:8px 0 12px}',
'.sd-fort i{display:block;height:100%;background:var(--sd-akzent);border-radius:5px}',
'.sd-stempel{position:absolute;right:14px;top:12px;width:64px;height:64px;border-radius:50%;display:grid;place-items:center;font-size:30px;border:3px dashed var(--sd-akzent);transform:rotate(-14deg);color:var(--sd-akzent)}',
'.sd-stempel.sd-leer{opacity:.3;border-style:dotted}',
'.sd-groessen{display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:10px;margin-bottom:12px}',
'button.sd-gr{flex-direction:column;gap:2px;padding:10px 6px;min-height:118px}',
'button.sd-gr b{font-size:19px}',
'button.sd-gr span{font-size:13px;font-weight:600;opacity:.8}',
'.sd-mini{display:grid;gap:2px;width:46px;height:46px;padding:3px;border-radius:7px;background:var(--sd-brett);margin-bottom:6px}',
'.sd-mini i{background:var(--sd-feld);border-radius:2px}',
'button.sd-an{background:var(--sd-akzent)!important;color:var(--sd-akzent-text)!important;box-shadow:0 4px 0 var(--sd-akzent-tief),0 6px 14px rgba(0,0,0,.2)!important}',
'.sd-stufen{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;margin-bottom:14px}',
'.sd-kacheln{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}',
'.sd-kacheln .sd-k{min-height:64px;justify-content:flex-start;text-align:left}',
/* Spiel-Bildschirm */
'.sd-spiel{position:absolute;inset:0;z-index:1;display:grid;grid-template-rows:auto minmax(0,1fr) auto;grid-template-columns:minmax(0,1fr)}',
'.sd-spiel.sd-quer{grid-template-rows:auto minmax(0,1fr);grid-template-columns:minmax(0,1fr) auto}',
'.sd-spiel.sd-quer .sd-kopf{grid-column:1 / span 2}',
'.sd-mitte{position:relative;min-height:0;min-width:0;display:flex;align-items:center;justify-content:center;padding:4px 8px}',
'.sd-rahmen{max-width:100%;max-height:100%;overflow:auto;-webkit-overflow-scrolling:touch;padding:6px 6px 14px;scrollbar-width:thin}',
'.sd-brett{display:grid;background:var(--sd-brett);padding:var(--sd-dick);gap:var(--sd-dick);border-radius:14px;box-shadow:0 7px 0 var(--sd-brett-tief),0 16px 34px rgba(0,0,0,.3);margin:auto;width:max-content}',
'.sd-box{display:grid;gap:1px;background:var(--sd-duenn);border-radius:4px;overflow:hidden}',
'.sd-z{width:var(--sd-z);height:var(--sd-z);background:var(--sd-feld);display:grid;place-items:center;position:relative;cursor:pointer;font-weight:800;font-size:var(--sd-schrift);line-height:1;color:var(--sd-zahl);text-shadow:0 .035em 0 var(--sd-zahl-tief),0 .07em 0 var(--sd-zahl-tief),0 .11em .07em rgba(0,0,0,.22)}',
'.sd-z.sd-v{background:var(--sd-feld-v);color:var(--sd-vorgabe);text-shadow:0 .035em 0 var(--sd-vorgabe-tief),0 .07em 0 var(--sd-vorgabe-tief),0 .11em .07em rgba(0,0,0,.25)}',
'.sd-z.sd-zwei{font-size:var(--sd-schrift2);letter-spacing:-.04em}',
'.sd-z.sd-linie{background:var(--sd-linie)}',
'.sd-z.sd-gleich{background:var(--sd-gleich)}',
'.sd-z.sd-wahl{background:var(--sd-wahl);box-shadow:inset 0 0 0 3px var(--sd-akzent);z-index:1}',
'.sd-z.sd-f{color:var(--sd-fehler);background:var(--sd-fehler-hg);text-shadow:none}',
'.sd-z.sd-zeig{box-shadow:inset 0 0 0 3px var(--sd-akzent);animation:sd-puls 1.1s ease-in-out infinite}',
'.sd-z.sd-bereich{background:var(--sd-gleich)}',
'@keyframes sd-puls{50%{filter:brightness(1.12)}}',
'.sd-z.sd-neu{animation:sd-plopp .3s ease-out}',
'@keyframes sd-plopp{0%{transform:scale(.55)}70%{transform:scale(1.14)}100%{transform:scale(1)}}',
'.sd-z.sd-glanz::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.9) 50%,transparent 70%);background-size:260% 100%;animation:sd-glanz 1s ease-out both;animation-delay:var(--d,0s);pointer-events:none}',
'@keyframes sd-glanz{from{background-position:130% 0;opacity:1}to{background-position:-70% 0;opacity:0}}',
'.sd-no{position:absolute;inset:1px;display:grid;font-size:var(--sd-nschrift);font-weight:700;color:var(--sd-notiz);text-shadow:none;line-height:1;letter-spacing:-.03em}',
'.sd-no span{display:grid;place-items:center;border-radius:3px}',
'.sd-no span.sd-hl{background:var(--sd-akzent);color:var(--sd-akzent-text)}',
/* Steuerung */
'.sd-steuer{display:flex;flex-direction:column;gap:9px;padding:6px 10px calc(10px + env(safe-area-inset-bottom));position:relative;min-width:0}',
'.sd-quer .sd-steuer{justify-content:center;padding:6px 14px 12px 6px;width:var(--sd-panel)}',
'.sd-werkzeuge{display:grid;grid-template-columns:repeat(var(--sd-wz,4),minmax(0,1fr));gap:8px}',
'button.sd-wk{flex-direction:column;gap:3px;min-height:60px;padding:5px 2px;font-size:13px;border-radius:14px}',
'button.sd-wk .sd-sym{font-size:23px}',
'.sd-eng button.sd-wk{font-size:12px;padding:5px 0;letter-spacing:-.01em}',
'.sd-tasten{display:grid;grid-template-columns:repeat(var(--sd-tc),minmax(0,1fr));gap:7px}',
'button.sd-taste{font:inherit;font-weight:900;font-size:var(--sd-tschrift);height:var(--sd-th);border:0;border-radius:13px;background:var(--sd-knopf);color:var(--sd-zahl);box-shadow:0 4px 0 var(--sd-knopf-tief),0 6px 10px rgba(0,0,0,.12);position:relative;cursor:pointer;padding:0;text-shadow:0 .04em 0 var(--sd-zahl-tief),0 .08em 0 var(--sd-zahl-tief);transition:transform .08s,opacity .3s}',
'button.sd-taste:active{transform:translateY(3px);box-shadow:0 1px 0 var(--sd-knopf-tief)}',
'button.sd-taste small{position:absolute;right:6px;bottom:3px;font-size:11px;font-weight:700;opacity:.65;text-shadow:none;color:var(--sd-knopf-text)}',
'button.sd-taste.sd-voll{opacity:.22;box-shadow:none;transform:translateY(3px)}',
'button.sd-taste.sd-scharf{background:var(--sd-akzent);color:var(--sd-akzent-text);text-shadow:none}',
'.sd-notizen button.sd-taste{font-size:calc(var(--sd-tschrift)*.62);font-weight:700;text-shadow:none;color:var(--sd-notiz);border:2px dashed var(--sd-notiz)}',
'.sd-modus{font-size:14px;text-align:center;font-weight:700;color:var(--sd-text);min-height:18px;text-shadow:0 1px 3px var(--sd-text-schatten,rgba(0,0,0,.15))}',
/* Tipp-Blase */
'.sd-blase{position:absolute;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));z-index:6;background:var(--sd-karte);color:var(--sd-karte-text);border-radius:18px;padding:12px 14px;box-shadow:0 10px 26px rgba(0,0,0,.3);font-size:17px;line-height:1.38;display:flex;flex-direction:column;gap:10px;border:3px solid var(--sd-akzent);max-height:calc(100% - 8px);overflow:auto;animation:sd-ein .2s}',
'.sd-blase .sd-reihe .sd-k{min-height:48px}',
/* Blätter (Fenster von unten) */
'.sd-blatt-hg{position:absolute;inset:0;z-index:20;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center;animation:sd-ein .2s}',
'.sd-blatt{background:var(--sd-karte);color:var(--sd-karte-text);width:100%;max-width:600px;max-height:94%;overflow:auto;border-radius:24px 24px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -10px 30px rgba(0,0,0,.3)}',
'.sd-breit-genug .sd-blatt-hg{align-items:center}.sd-breit-genug .sd-blatt{border-radius:24px}',
'.sd-blatt h2{margin:0 0 12px;font-size:21px;display:flex;align-items:center;gap:8px}',
'.sd-blatt h3{margin:16px 0 8px;font-size:17px}',
'.sd-liste{display:flex;flex-direction:column;gap:10px}',
'.sd-liste .sd-k{justify-content:flex-start;width:100%;text-align:left}',
'.sd-stand{margin-top:10px}',
'.sd-stand .sd-k small{display:block;margin-top:2px;font-size:13.5px;font-weight:600;opacity:.78}',
'.sd-schalter{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 2px;border-bottom:1px solid rgba(127,127,127,.22);font-size:17px;line-height:1.3}',
'.sd-schalter small{display:block;font-size:13px;opacity:.7}',
'button.sd-kipp{min-width:86px;min-height:46px;font-size:15px}',
/* Zettel, Bau-Anzeige, Sieg */
'.sd-toast{position:absolute;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:40;background:rgba(20,24,36,.95);color:#fff;border-radius:16px;padding:12px 14px;display:flex;align-items:center;gap:12px;font-size:16px;line-height:1.3;width:max-content;max-width:calc(100% - 24px);box-shadow:0 10px 30px rgba(0,0,0,.35);animation:sd-ein .2s}',
'.sd-toast.sd-weg{opacity:0;transition:opacity .45s}',
'.sd-toast-k{font:inherit;font-weight:800;border:0;border-radius:11px;padding:10px 12px;background:#ffd34d;color:#222;cursor:pointer;white-space:nowrap;min-height:44px}',
'@keyframes sd-ein{from{opacity:0}to{opacity:1}}',
'.sd-bau{position:absolute;inset:0;display:grid;place-items:center;z-index:5;padding:20px}',
'.sd-bau .sd-karte{text-align:center;width:min(320px,100%)}',
'.sd-balken{height:14px;border-radius:7px;background:rgba(127,127,127,.25);overflow:hidden;margin-top:12px}',
'.sd-balken i{display:block;height:100%;width:0;background:var(--sd-akzent);border-radius:7px;transition:width .15s}',
'.sd-sieg{position:absolute;inset:0;z-index:18;display:grid;place-items:center;padding:16px;background:rgba(0,0,0,.25);animation:sd-ein .4s}',
'.sd-sieg .sd-karte{width:min(440px,100%);text-align:center;max-height:100%;overflow:auto}',
'.sd-sieg .sd-gross-emoji{font-size:60px;line-height:1;margin:4px 0 6px}',
'.sd-werte{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}',
'.sd-werte div{background:rgba(127,127,127,.12);border-radius:14px;padding:8px 4px}',
'.sd-werte b{display:block;font-size:21px}',
'.sd-feuer{position:absolute;inset:0;z-index:16;pointer-events:none;width:100%;height:100%}',
/* Kalender, Abzeichen, Statistik */
'.sd-monat{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}',
'.sd-monat b{font-size:19px;text-align:center;flex:1}',
'.sd-kal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}',
'.sd-kal .sd-wt{text-align:center;font-size:13px;font-weight:700;opacity:.6}',
'button.sd-tag{aspect-ratio:1;border-radius:12px;display:grid;place-items:center;font:inherit;font-weight:700;font-size:15px;background:rgba(127,127,127,.12);border:0;color:inherit;position:relative;cursor:pointer;padding:0}',
'button.sd-tag.sd-hat{background:var(--sd-akzent);color:var(--sd-akzent-text)}',
'button.sd-tag.sd-hat::after{content:"★";position:absolute;top:1px;right:4px;font-size:12px}',
'button.sd-tag.sd-heute{box-shadow:inset 0 0 0 3px var(--sd-akzent)}',
'button.sd-tag:disabled{opacity:.3;cursor:default}',
'.sd-pokale{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}',
'.sd-pokale span{background:rgba(127,127,127,.12);border-radius:12px;padding:6px 10px;font-weight:700}',
'.sd-abz{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:10px}',
'.sd-ab{border-radius:16px;padding:10px 8px;text-align:center;background:rgba(127,127,127,.1);line-height:1.25}',
'.sd-ab b{font-size:36px;display:block;margin-bottom:4px}',
'.sd-ab strong{display:block;font-size:15px}',
'.sd-ab small{font-size:12px;opacity:.75}',
'.sd-ab.sd-zu b{filter:grayscale(1);opacity:.35}',
'.sd-tab{width:100%;border-collapse:collapse;font-size:15px}',
'.sd-tab th,.sd-tab td{padding:8px 6px;text-align:left;border-bottom:1px solid rgba(127,127,127,.2)}',
'.sd-tab td{font-variant-numeric:tabular-nums}',
/* Farben */
'.sd-welten{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:10px}',
'button.sd-welt{border:0;border-radius:18px;padding:8px 6px 10px;cursor:pointer;font:inherit;font-weight:700;font-size:14px;color:#222;background:#fff;box-shadow:0 3px 0 rgba(0,0,0,.18),0 6px 14px rgba(0,0,0,.12);display:flex;flex-direction:column;gap:6px;align-items:center}',
'button.sd-welt.sd-gewaehlt{box-shadow:0 0 0 4px var(--sd-akzent),0 6px 14px rgba(0,0,0,.2)}',
'.sd-vorschau{width:88px;height:70px;border-radius:12px;display:grid;place-items:center;background-size:cover;background-position:center}',
'.sd-vorschau i{display:grid;grid-template-columns:repeat(3,16px);gap:2px;padding:3px;border-radius:5px;font-style:normal}',
'.sd-vorschau i u{width:16px;height:16px;display:grid;place-items:center;font-size:11px;font-weight:900;text-decoration:none;border-radius:2px}',
'.sd-farben{display:flex;flex-wrap:wrap;gap:10px;margin:4px 0 12px}',
'button.sd-farbe{width:46px;height:46px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 7px rgba(0,0,0,.3);cursor:pointer;padding:0}',
'button.sd-farbe.sd-gewaehlt{outline:4px solid var(--sd-akzent);outline-offset:2px}',
'.sd-gross{font-size:19px}',
'.sd-gross .sd-titel{font-size:20px}'
].join('\n');

T.stilEinbauen = function () {
  if (document.getElementById('sd-stil')) return;
  var st = document.createElement('style');
  st.id = 'sd-stil';
  st.textContent = CSS;
  document.head.appendChild(st);
};
})(window.SudokuTeile = window.SudokuTeile || {});
/* Spiele-Ecke – Sudoku, Teil 3: Farbwelten, eigenes Foto (mit passenden Farben davor), Töne und Feuerwerk. */
(function (T) {
'use strict';

/* ───────── Farben rechnen ───────── */
function rgb(hex) {
  hex = hex.replace('#', '');
  if (hex.length === 3) hex = hex.charAt(0) + hex.charAt(0) + hex.charAt(1) + hex.charAt(1) + hex.charAt(2) + hex.charAt(2);
  var n = parseInt(hex, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function txt(a, alpha) {
  var r = a.map(function (x) { return Math.max(0, Math.min(255, Math.round(x))); });
  if (alpha != null && alpha < 1) return 'rgba(' + r[0] + ',' + r[1] + ',' + r[2] + ',' + alpha + ')';
  return '#' + r.map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
}
function mischA(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function misch(a, b, t) { return txt(mischA(rgb(a), rgb(b), t)); }
function lum(a) {
  if (typeof a === 'string') a = rgb(a);
  var c = a.map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function kontrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
function hslA(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  if (!s) return [l * 255, l * 255, l * 255];
  var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  function f(t) { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; }
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}
T.farbe = { rgb: rgb, misch: misch, lum: lum, kontrast: kontrast };

/* ───────── Die fertigen Welten ─────────
   Reihenfolge der Farben: Text, Textschatten, Karte, Kartentext, Brett (dicke Linien), dünne Linien, Feld, Feld mit Vorgabe,
   Vorgabe-Zahl, eigene Zahl, Notiz, gewähltes Feld, Reihe/Spalte, gleiche Zahl, Fehler, Fehler-Feld, Knopf, Knopftext, Akzent, Akzenttext */
var SCHLUESSEL = ['text', 'text-schatten', 'karte', 'karte-text', 'brett', 'duenn', 'feld', 'feld-v', 'vorgabe', 'zahl', 'notiz',
  'wahl', 'linie', 'gleich', 'fehler', 'fehler-hg', 'knopf', 'knopf-text', 'akzent', 'akzent-text'];
function W(id, name, emoji, hg, f) { var v = { hg: hg }; SCHLUESSEL.forEach(function (k, i) { v[k] = f[i]; }); return { id: id, name: name, emoji: emoji, vars: v }; }
T.WELTEN = [
  W('standard', 'Klassisch', '📘', 'linear-gradient(160deg,#eef2fa 0%,#d3dcec 100%)',
    ['#1d2b44', 'rgba(255,255,255,.6)', '#ffffff', '#1d2b44', '#2d4373', '#c3cde0', '#ffffff', '#eef2f9', '#2a3f66', '#2f72e0', '#5d6b85',
     '#ffe48a', '#e7eefb', '#cddfff', '#d42f2f', '#ffdcdc', '#ffffff', '#1d2b44', '#2f72e0', '#ffffff']),
  W('holz', 'Holz', '🪵', 'linear-gradient(180deg,rgba(255,255,255,.10),rgba(0,0,0,.22)),repeating-linear-gradient(96deg,#8a5a34 0px,#9b6941 14px,#83542f 27px,#a2704a 41px,#8a5a34 58px)',
    ['#fff7ea', 'rgba(0,0,0,.5)', '#fff6e6', '#4a2c12', '#5a381c', '#dcc29c', '#fdf4e3', '#f3e3c7', '#5a3416', '#1d6fa3', '#7a5532',
     '#ffd77f', '#f7e9cf', '#f2d39f', '#d42f2f', '#ffd6cf', '#fff3dd', '#4a2c12', '#b8562b', '#ffffff']),
  W('nacht', 'Nacht', '🌙', 'radial-gradient(circle at 30% 18%,#2c3c70 0%,#121a36 55%,#070b18 100%)',
    ['#e9efff', 'rgba(0,0,0,.6)', '#1a2444', '#e9efff', '#05080f', '#2b385f', '#152040', '#1d2a52', '#e6ecff', '#ffd34d', '#a8b6dc',
     '#3a4f94', '#24356c', '#3a4f9a', '#ff7676', '#4c1f33', '#253463', '#e9efff', '#ffd34d', '#1b1500']),
  W('meer', 'Meer', '🌊', 'linear-gradient(180deg,#86d9ee 0%,#2b86c0 60%,#155a8a 100%)',
    ['#ffffff', 'rgba(0,30,60,.55)', '#f3fbff', '#0b3c5d', '#0d4a73', '#b3dcec', '#ffffff', '#e9f6fb', '#0d4a73', '#0f9a94', '#4f7d93',
     '#fff0a0', '#e2f3fa', '#bfe7f1', '#d6332e', '#ffdcd8', '#ffffff', '#0b3c5d', '#0f8f8a', '#ffffff']),
  W('garten', 'Garten', '🌿', 'linear-gradient(165deg,#d8f1bd 0%,#8cc56f 55%,#4d8a3d 100%)',
    ['#1f3d18', 'rgba(255,255,255,.5)', '#fbfff3', '#22401b', '#2e5e26', '#cfe3bf', '#fdfff7', '#eef7e2', '#2e5124', '#3466c2', '#5c7a50',
     '#ffe37a', '#eef8e3', '#d8efc2', '#d42f2f', '#ffdcd6', '#ffffff', '#22401b', '#4f9a3a', '#ffffff']),
  W('bonbon', 'Bonbon', '🍬', 'linear-gradient(135deg,#ffd0e8 0%,#e3c8ff 50%,#c5d8ff 100%)',
    ['#4b2364', 'rgba(255,255,255,.6)', '#fffaff', '#4b2364', '#8a49b5', '#ead5f5', '#ffffff', '#faf0ff', '#5b2a7c', '#d6338a', '#8a6aa0',
     '#fff09a', '#f8ecff', '#f3d3ff', '#c81e1e', '#ffdada', '#ffffff', '#4b2364', '#d6338a', '#ffffff']),
  W('abendrot', 'Abendrot', '🌅', 'linear-gradient(175deg,#ffc06e 0%,#f07a5a 40%,#b8487a 70%,#4b2463 100%)',
    ['#ffffff', 'rgba(60,10,40,.6)', '#fff7f0', '#3d1a4a', '#4b2463', '#f0d4cf', '#fffaf6', '#fbeae2', '#3a2a5a', '#d9601c', '#8a5a6e',
     '#ffe08a', '#fdeee6', '#fbd6c6', '#c81e3a', '#ffd9de', '#fffaf6', '#3d1a4a', '#d9601c', '#ffffff']),
  W('tafel', 'Schultafel', '🖍️', 'radial-gradient(circle at 50% 28%,#3f6853 0%,#2a4a3a 60%,#1c3327 100%)',
    ['#f3f0e3', 'rgba(0,0,0,.5)', '#2f5040', '#f3f0e3', '#6b4423', '#4b6f5a', '#2f5242', '#365c4a', '#f4f1e4', '#ffe36b', '#c7d9cc',
     '#527f66', '#3a5f4d', '#4d7a62', '#ff9a9a', '#5a3434', '#3a5f4d', '#f3f0e3', '#ffe36b', '#2a2200']),
  W('winter', 'Winter', '❄️', 'linear-gradient(180deg,#eef4fb 0%,#bdd0e8 60%,#8eaacf 100%)',
    ['#20344f', 'rgba(255,255,255,.6)', '#ffffff', '#20344f', '#34506e', '#cbd8e8', '#ffffff', '#eef4fb', '#22405f', '#1d8a5a', '#5d7290',
     '#ffe9a0', '#edf3fb', '#d3e3f6', '#c81e3a', '#ffdbe0', '#ffffff', '#20344f', '#c62f48', '#ffffff'])
];
T.welt = function (id) { for (var i = 0; i < T.WELTEN.length; i++) if (T.WELTEN[i].id === id) return T.WELTEN[i]; return T.WELTEN[0]; };

/* Fehlende Schatten-Töne ergänzen (für die 3D-Zahlen und die Knöpfe) */
function vervollstaendige(v) {
  var dunkel = lum(v.feld.charAt(0) === '#' ? v.feld : '#888888') < 0.2;
  if (!v['vorgabe-tief']) v['vorgabe-tief'] = misch(v.vorgabe, '#000000', dunkel ? 0.6 : 0.45);
  if (!v['zahl-tief']) v['zahl-tief'] = misch(v.zahl, '#000000', 0.5);
  if (!v['brett-tief']) v['brett-tief'] = v.brett.charAt(0) === '#' ? misch(v.brett, '#000000', 0.4) : 'rgba(0,0,0,.35)';
  if (!v['knopf-tief']) v['knopf-tief'] = v.knopf.charAt(0) === '#' ? misch(v.knopf, '#000000', dunkel ? 0.45 : 0.24) : 'rgba(0,0,0,.28)';
  if (!v['akzent-tief']) v['akzent-tief'] = misch(v.akzent, '#000000', 0.35);
  return v;
}

/* ───────── Selbst gemischt: drei Farben aussuchen, der Rest passt sich an ───────── */
T.EIGEN_HG = ['#e9eef7', '#f6e7c8', '#ffd0e8', '#d4efb8', '#bfe6f2', '#ffe08a', '#ffb38a', '#c9b6ff', '#2a3a6b', '#3c6450', '#5a3a2a', '#222222'];
T.EIGEN_FELD = ['#ffffff', '#fdf4e3', '#f1f7ff', '#f4fff0', '#fff0f6', '#1b2444', '#2f5242', '#2a2a2a'];
T.EIGEN_ZAHL = ['#2f72e0', '#1d8a5a', '#d6338a', '#7a3fd0', '#e0701c', '#0f9a94', '#ffd34d', '#ffffff'];
T.eigenVars = function (e) {
  var hg = e.hg || '#e9eef7', feld = e.feld || '#ffffff', zahl = e.zahl || '#2f72e0';
  var dunkel = lum(feld) < 0.3, schritt = 0;
  while (kontrast(zahl, feld) < 3 && schritt++ < 10) zahl = misch(zahl, dunkel ? '#ffffff' : '#000000', 0.18);
  var vorgabe = dunkel ? misch('#ffffff', zahl, 0.08) : misch('#1a1f2b', zahl, 0.15);
  var brett = dunkel ? misch(feld, '#000000', 0.55) : misch(zahl, '#1a1f2b', 0.55);
  var hgDunkel = lum(hg) < 0.3, karte = dunkel ? misch(feld, '#ffffff', 0.06) : '#ffffff', karteText = dunkel ? '#eef1f7' : '#1d2433';
  var akzent = zahl;
  return vervollstaendige({
    hg: 'linear-gradient(160deg,' + misch(hg, '#ffffff', 0.18) + ' 0%,' + misch(hg, '#000000', 0.14) + ' 100%)',
    text: hgDunkel ? '#ffffff' : '#1d2433', 'text-schatten': hgDunkel ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.6)',
    karte: karte, 'karte-text': karteText, brett: brett, duenn: misch(feld, brett, 0.28), feld: feld, 'feld-v': misch(feld, brett, 0.08),
    vorgabe: vorgabe, zahl: zahl, notiz: misch(vorgabe, feld, 0.35), wahl: dunkel ? misch(feld, '#ffd34d', 0.4) : '#ffe48a',
    linie: misch(feld, zahl, 0.09), gleich: misch(feld, zahl, 0.22), fehler: dunkel ? '#ff7b7b' : '#d42f2f', 'fehler-hg': dunkel ? '#4a2030' : '#ffdcdc',
    knopf: karte, 'knopf-text': karteText, akzent: akzent, 'akzent-text': lum(akzent) > 0.45 ? '#1a1a1a' : '#ffffff'
  });
};

/* ───────── Eigenes Foto: Hauptfarbe und Helligkeit herausfinden, Vordergrund passend dazu ───────── */
T.fotoPalette = function (bild) {
  var c = document.createElement('canvas'), g = c.getContext('2d'), N = 40;
  c.width = N; c.height = N;
  var ton = new Float64Array(36), summeL = 0, gewicht = 0, d;
  try { g.drawImage(bild, 0, 0, N, N); d = g.getImageData(0, 0, N, N).data; } catch (e) { return { h: 215, s: 0.2, l: 0.5 }; }
  for (var i = 0; i < d.length; i += 4) {
    var r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 2, s = 0, h = 0;
    summeL += 0.2126 * r + 0.7152 * gg + 0.0722 * b;
    if (mx !== mn) {
      var dd = mx - mn;
      s = l > 0.5 ? dd / (2 - mx - mn) : dd / (mx + mn);
      h = mx === r ? (gg - b) / dd + (gg < b ? 6 : 0) : mx === gg ? (b - r) / dd + 2 : (r - gg) / dd + 4;
      h *= 60;
      var w = s * (1 - Math.abs(2 * l - 1));
      ton[Math.floor(h / 10) % 36] += w; gewicht += w;
    }
  }
  var best = 0;
  for (var k = 1; k < 36; k++) if (ton[k] + ton[(k + 35) % 36] * 0.5 > ton[best] + ton[(best + 35) % 36] * 0.5) best = k;
  var bunt = gewicht / (d.length / 4);
  return { h: gewicht > 0 ? best * 10 + 5 : 215, s: Math.min(1, bunt * 3), l: summeL / (d.length / 4) };
};
T.fotoVars = function (p) {
  var h = p.h, h2 = (h + 150) % 360, hell = p.l > 0.5, satt = 0.45 + 0.35 * p.s;
  var v;
  if (hell) {
    v = { text: '#ffffff', 'text-schatten': 'rgba(0,0,0,.7)', karte: 'rgba(255,255,255,.82)', 'karte-text': txt(hslA(h, 0.4, 0.15)),
      brett: txt(hslA(h, satt, 0.22), 0.85), duenn: txt(hslA(h, 0.25, 0.72), 0.7), feld: 'rgba(255,255,255,.84)', 'feld-v': txt(hslA(h, 0.35, 0.93), 0.9),
      vorgabe: txt(hslA(h, 0.45, 0.2)), zahl: txt(hslA(h2, 0.75, 0.36)), notiz: txt(hslA(h, 0.2, 0.38)), wahl: 'rgba(255,226,120,.96)',
      linie: txt(hslA(h, 0.6, 0.92), 0.92), gleich: txt(hslA(h2, 0.7, 0.84), 0.95), fehler: '#d42f2f', 'fehler-hg': 'rgba(255,214,214,.95)',
      knopf: 'rgba(255,255,255,.88)', 'knopf-text': txt(hslA(h, 0.4, 0.15)), 'knopf-tief': 'rgba(0,0,0,.25)',
      akzent: txt(hslA(h2, 0.72, 0.38)), 'akzent-text': '#ffffff', 'brett-tief': 'rgba(0,0,0,.3)' };
  } else {
    v = { text: '#ffffff', 'text-schatten': 'rgba(0,0,0,.75)', karte: 'rgba(16,20,34,.8)', 'karte-text': '#eef1f8',
      brett: txt(hslA(h, 0.4, 0.07), 0.86), duenn: txt(hslA(h, 0.25, 0.32), 0.7), feld: 'rgba(14,18,30,.76)', 'feld-v': txt(hslA(h, 0.3, 0.16), 0.86),
      vorgabe: txt(hslA(h, 0.3, 0.93)), zahl: txt(hslA(h2, 0.85, 0.72)), notiz: txt(hslA(h, 0.2, 0.76)), wahl: txt(hslA(h2, 0.55, 0.34), 0.96),
      linie: txt(hslA(h, 0.4, 0.2), 0.88), gleich: txt(hslA(h2, 0.5, 0.28), 0.92), fehler: '#ff8080', 'fehler-hg': 'rgba(90,30,48,.92)',
      knopf: 'rgba(32,38,60,.88)', 'knopf-text': '#eef1f8', 'knopf-tief': 'rgba(0,0,0,.45)',
      akzent: txt(hslA(h2, 0.8, 0.62)), 'akzent-text': '#111111', 'brett-tief': 'rgba(0,0,0,.4)' };
  }
  v.hg = '#333';
  v['vorgabe-tief'] = hell ? txt(hslA(h, 0.45, 0.55)) : txt(hslA(h, 0.3, 0.45));
  v['zahl-tief'] = hell ? txt(hslA(h2, 0.75, 0.2)) : txt(hslA(h2, 0.7, 0.35));
  v.schleier = hell ? 'linear-gradient(180deg,rgba(0,0,0,.18),rgba(0,0,0,0) 30%,rgba(0,0,0,.12))' : 'linear-gradient(180deg,rgba(0,0,0,.25),rgba(0,0,0,.05) 40%,rgba(0,0,0,.2))';
  return vervollstaendige(v);
};
T.regenbogenVars = function () {
  var v = Object.assign({}, T.welt('bonbon').vars);
  v.hg = 'linear-gradient(125deg,#ff9a9e 0%,#fecfef 25%,#a1c4fd 50%,#c2f0c2 75%,#ffe29a 100%)';
  v.brett = '#7a3fd0'; v.akzent = '#7a3fd0';
  return vervollstaendige(v);
};

/* ───────── Welt anwenden ─────────
   wahl: { id: 'standard' … | 'eigen' | 'foto' | 'fliessend', eigen: {…}, foto: dataUrl, palette: {…} } */
T.weltVars = function (wahl) {
  if (wahl.id === 'eigen') return T.eigenVars(wahl.eigen || {});
  if (wahl.id === 'foto' && wahl.foto) return T.fotoVars(wahl.palette || { h: 215, s: 0.3, l: 0.5 });
  if (wahl.id === 'fliessend') return T.regenbogenVars();
  return vervollstaendige(Object.assign({}, T.welt(wahl.id).vars));
};
T.setzeWelt = function (wurzel, hgEl, wahl) {
  var v = T.weltVars(wahl), foto = wahl.id === 'foto' && wahl.foto;
  for (var k in v) wurzel.style.setProperty('--sd-' + k, v[k]);
  if (!v.schleier) wurzel.style.setProperty('--sd-schleier', 'none');
  hgEl.style.backgroundImage = foto ? 'url("' + wahl.foto + '")' : '';
  wurzel.classList.toggle('sd-glas', !!foto);
  wurzel.classList.toggle('sd-fliess', wahl.id === 'fliessend');
  hgEl.classList.toggle('sd-fliess', wahl.id === 'fliessend');
  return v;
};
/* Kleines Vorschau-Bild einer Welt (für die Farb-Auswahl) */
T.vorschau = function (v, foto) {
  var box = T.h('i', { style: { background: v.brett } });
  ['3', '', '7', '', '5', '', '1', '', '9'].forEach(function (z, i) {
    box.appendChild(T.h('u', { text: z, style: { background: i % 4 === 0 ? v['feld-v'] : v.feld, color: i % 4 === 0 ? v.vorgabe : v.zahl } }));
  });
  var st = { background: v.hg };
  if (foto) st = { 'background-image': 'url("' + foto + '")' };
  return T.h('span', { class: 'sd-vorschau', style: st }, box);
};

/* ───────── Bild verkleinern (spart Platz und rechnet schneller) ───────── */
T.verkleinere = function (src, max, fertig) {
  var img = new Image();
  img.onload = function () {
    var f = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * f)); c.height = Math.max(1, Math.round(img.naturalHeight * f));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    var url;
    try { url = c.toDataURL('image/jpeg', 0.86); } catch (e) { fertig(null); return; }
    fertig(url, c);
  };
  img.onerror = function () { fertig(null); };
  img.src = src;
};

/* ───────── Foto-Ablage im Browser (IndexedDB – größer als der normale Speicher) ───────── */
T.FotoLager = function (name) {
  var db = null, wartend = [], kaputt = false;
  try {
    var anf = indexedDB.open(name, 1);
    anf.onupgradeneeded = function () { anf.result.createObjectStore('bild'); };
    anf.onsuccess = function () { db = anf.result; wartend.forEach(function (f) { f(); }); wartend = []; };
    anf.onerror = function () { kaputt = true; wartend.forEach(function (f) { f(); }); wartend = []; };
  } catch (e) { kaputt = true; }
  function bereit(f) { if (db || kaputt) f(); else wartend.push(f); }
  function tx(modus) { return db.transaction('bild', modus).objectStore('bild'); }
  return {
    lade: function (cb) { bereit(function () { if (!db) return cb(null); try { var r = tx('readonly').get('foto'); r.onsuccess = function () { cb(r.result || null); }; r.onerror = function () { cb(null); }; } catch (e) { cb(null); } }); },
    speichere: function (wert, cb) { bereit(function () { if (!db) return cb && cb(false); try { var r = tx('readwrite').put(wert, 'foto'); r.onsuccess = function () { cb && cb(true); }; r.onerror = function () { cb && cb(false); }; } catch (e) { cb && cb(false); } }); },
    loesche: function (cb) { bereit(function () { if (!db) return cb && cb(); try { tx('readwrite').delete('foto').onsuccess = function () { cb && cb(); }; } catch (e) { cb && cb(); } }); }
  };
};

/* ───────── Sanfte Töne (abschaltbar) ───────── */
var ctx = null;
function ton(freq, dauer, typ, laut, start) {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    var t = ctx.currentTime + (start || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = typ || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(laut || 0.08, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + dauer + 0.05);
  } catch (e) { /* ohne Ton geht es auch */ }
}
T.Klang = {
  an: true,
  setzen: function () { if (this.an) { ton(740, 0.16, 'sine', 0.07); ton(1480, 0.08, 'sine', 0.015); } },
  notiz: function () { if (this.an) ton(1200, 0.06, 'sine', 0.03); },
  weg: function () { if (this.an) ton(420, 0.1, 'triangle', 0.05); },
  fehler: function () { if (this.an) { ton(230, 0.2, 'triangle', 0.07); ton(196, 0.26, 'triangle', 0.06, 0.1); } },
  einheit: function () { if (this.an) [880, 1109, 1319].forEach(function (f, i) { ton(f, 0.28, 'sine', 0.05, i * 0.07); }); },
  zahlFertig: function () { if (this.an) [988, 1319].forEach(function (f, i) { ton(f, 0.3, 'sine', 0.05, i * 0.09); }); },
  tipp: function () { if (this.an) { ton(660, 0.14, 'sine', 0.05); ton(880, 0.18, 'sine', 0.05, 0.1); } },
  sieg: function () { if (this.an) [523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) { ton(f, 0.45, 'sine', 0.06, i * 0.11); ton(f * 2, 0.2, 'sine', 0.012, i * 0.11); }); },
  knall: function () { if (this.an) ton(90 + Math.random() * 60, 0.25, 'sine', 0.05); }
};

/* ───────── Feuerwerk über dem ganzen Spiel ───────── */
T.feuerwerk = function (wurzel, dauer) {
  var c = T.h('canvas', { class: 'sd-feuer' }), g = c.getContext('2d');
  wurzel.appendChild(c);
  var W0 = wurzel.clientWidth, H0 = wurzel.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = W0 * dpr; c.height = H0 * dpr; g.scale(dpr, dpr);
  var teile = [], farben = ['#ffd34d', '#ff6b8b', '#6bd3ff', '#8dff8a', '#c98bff', '#ffffff', '#ff9a4d'];
  var ende = performance.now() + (dauer || 3600), naechster = 0, aus = false;
  function knall() {
    var x = W0 * (0.15 + Math.random() * 0.7), y = H0 * (0.12 + Math.random() * 0.4), f = farben[Math.floor(Math.random() * farben.length)];
    var anz = 46 + Math.floor(Math.random() * 30);
    for (var i = 0; i < anz; i++) {
      var w = Math.PI * 2 * i / anz, v = 1.6 + Math.random() * 2.6;
      teile.push({ x: x, y: y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, l: 1, f: Math.random() < 0.2 ? '#ffffff' : f });
    }
    T.Klang.knall();
  }
  function bild(t) {
    if (aus) return;
    if (t < ende && t > naechster) { knall(); naechster = t + 380 + Math.random() * 420; }
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = 'rgba(0,0,0,.22)';
    g.fillRect(0, 0, W0, H0);
    g.globalCompositeOperation = 'lighter';
    for (var i = teile.length - 1; i >= 0; i--) {
      var p = teile[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.045; p.vx *= 0.985; p.vy *= 0.985; p.l -= 0.012;
      if (p.l <= 0) { teile.splice(i, 1); continue; }
      g.globalAlpha = Math.max(0, p.l);
      g.fillStyle = p.f;
      g.beginPath(); g.arc(p.x, p.y, 2.4, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    if (t < ende || teile.length) requestAnimationFrame(bild); else c.remove();
  }
  requestAnimationFrame(bild);
  return { stop: function () { aus = true; c.remove(); } };
};
})(window.SudokuTeile = window.SudokuTeile || {});
/* Spiele-Ecke – Sudoku, Teil 4: das Spielfeld (Zeichnen, Markieren, Größe, Lupe) und der Spiel-Bildschirm drumherum. */
(function (T) {
'use strict';
var h = T.h;

/* ───────── Das Brett ─────────
   Z = { n, F, vorgabe, werte, notizen, loesung, fehlerZeigen, falsch } – wird nur gelesen. */
T.Brett = function (Z, onZelle) {
  var n = Z.n, F = Z.F, bh = F.bh, bw = F.bw, NN = n * n;
  var brett = h('div', { class: 'sd-brett' }), rahmen = h('div', { class: 'sd-rahmen' }, brett);
  var zellen = new Array(NN), grund = new Array(NN), hl = new Array(NN), extra = new Array(NN), i;
  brett.style.gridTemplateColumns = 'repeat(' + (n / bw) + ',auto)';
  for (var br = 0; br < n / bh; br++) for (var bc = 0; bc < n / bw; bc++) {
    var box = h('div', { class: 'sd-box', style: { 'grid-template-columns': 'repeat(' + bw + ',auto)' } });
    for (var r = 0; r < bh; r++) for (var c = 0; c < bw; c++) {
      var idx = (br * bh + r) * n + bc * bw + c;
      var z = h('div', { class: 'sd-z', 'data-i': idx });
      zellen[idx] = z; box.appendChild(z);
    }
    brett.appendChild(box);
  }
  for (i = 0; i < NN; i++) { grund[i] = 'sd-z'; hl[i] = ''; extra[i] = ''; }
  brett.addEventListener('click', function (e) {
    var z = e.target.closest ? e.target.closest('.sd-z') : null;
    if (z) onZelle(+z.getAttribute('data-i'));
  });
  var hlZahl = 0, notizKopf = '<div class="sd-no" style="grid-template-columns:repeat(' + bw + ',1fr);grid-template-rows:repeat(' + bh + ',1fr)">';

  function klasse(i) { zellen[i].className = grund[i] + hl[i] + extra[i]; }
  function zeichne(i) {
    var w = Z.werte[i], k = 'sd-z';
    if (Z.vorgabe[i]) k += ' sd-v';
    if (w > 9) k += ' sd-zwei';
    if (w && !Z.vorgabe[i] && w !== Z.loesung[i] && (Z.fehlerZeigen || Z.falsch[i])) k += ' sd-f';
    grund[i] = k;
    if (w) zellen[i].textContent = String(w);
    else if (Z.notizen[i]) {
      var s = notizKopf, m = Z.notizen[i];
      for (var d = 1; d <= n; d++) s += (m & (1 << (d - 1))) ? '<span' + (d === hlZahl ? ' class="sd-hl"' : '') + '>' + d + '</span>' : '<span></span>';
      zellen[i].innerHTML = s + '</div>';
    } else zellen[i].textContent = '';
    klasse(i);
  }
  function alle() { for (var i = 0; i < NN; i++) zeichne(i); }

  /* Markieren: gewähltes Feld, seine Reihe/Spalte/Kästchen, gleiche Zahlen; bereich = Hinweis-Felder */
  function markiere(sel, zahl, bereich, zeigZelle) {
    var neu = new Array(NN), j;
    for (j = 0; j < NN; j++) neu[j] = '';
    if (sel >= 0) {
      F.peers[sel].forEach(function (p) { neu[p] = ' sd-linie'; });
    }
    if (zahl) for (j = 0; j < NN; j++) if (Z.werte[j] === zahl) neu[j] = ' sd-gleich';
    if (bereich) bereich.forEach(function (p) { neu[p] = ' sd-bereich'; });
    if (sel >= 0) neu[sel] = ' sd-wahl';
    if (zeigZelle >= 0) neu[zeigZelle] += ' sd-zeig';
    var alteZahl = hlZahl;
    hlZahl = zahl || 0;
    for (j = 0; j < NN; j++) {
      if (alteZahl !== hlZahl && !Z.werte[j] && Z.notizen[j]) { hl[j] = neu[j]; zeichne(j); continue; }
      if (neu[j] !== hl[j]) { hl[j] = neu[j]; klasse(j); }
    }
  }
  function kurz(liste, art, dauer) {
    var welle = liste.length > 3 * n;   // ganzes Brett: als Welle von links oben nach rechts unten
    if (welle) dauer += 1500;
    liste.forEach(function (p, k) {
      var verz = welle ? (Math.floor(p / n) + p % n) * (1.5 / (2 * n)) : k * 0.035;
      extra[p] = ' ' + art; zellen[p].style.setProperty('--d', verz.toFixed(3) + 's'); klasse(p);
    });
    setTimeout(function () { liste.forEach(function (p) { if (extra[p] === ' ' + art) { extra[p] = ''; klasse(p); } }); }, dauer);
  }

  var zelle = 30, basis = 30, zoom = 1;
  function groesse(platzB, platzH, z) {
    if (z) zoom = z;
    var dick = n >= 16 ? 2 : 3, bx = n / bw, by = n / bh;
    var extraX = 2 * dick + (bx - 1) * dick + bx * (bw - 1), extraY = 2 * dick + (by - 1) * dick + by * (bh - 1);
    basis = Math.max(9, Math.floor(Math.min((platzB - 14 - extraX) / n, (platzH - 22 - extraY) / n)));
    zelle = Math.max(9, Math.round(basis * zoom));
    var gross = Z.gross ? 1.1 : 1;
    brett.style.setProperty('--sd-z', zelle + 'px');
    brett.style.setProperty('--sd-dick', dick + 'px');
    brett.style.setProperty('--sd-schrift', Math.round(zelle * 0.7 * gross) + 'px');
    brett.style.setProperty('--sd-schrift2', Math.round(zelle * 0.52 * gross) + 'px');
    brett.style.setProperty('--sd-nschrift', Math.max(6, Math.floor(zelle / (bw + 0.35) * (n > 9 ? 0.92 : 1))) + 'px');
    brett.style.borderRadius = (zelle < 20 ? 8 : 14) + 'px';
    return { zelle: zelle, basis: basis };
  }
  function zeige(i) {
    if (i < 0 || zoom <= 1) return;
    var a = rahmen.getBoundingClientRect(), b = zellen[i].getBoundingClientRect(), rand = zelle * 1.5;
    if (b.left < a.left + rand) rahmen.scrollLeft -= (a.left + rand - b.left);
    else if (b.right > a.right - rand) rahmen.scrollLeft += (b.right - a.right + rand);
    if (b.top < a.top + rand) rahmen.scrollTop -= (a.top + rand - b.top);
    else if (b.bottom > a.bottom - rand) rahmen.scrollTop += (b.bottom - a.bottom + rand);
  }
  return {
    el: rahmen, brett: brett, zellen: zellen, zeichne: zeichne, alle: alle, markiere: markiere, groesse: groesse, zeige: zeige,
    glanz: function (liste) { kurz(liste, 'sd-glanz', 1500); },
    plopp: function (i) { kurz([i], 'sd-neu', 350); },
    zoom: function () { return zoom; }, basis: function () { return basis; }
  };
};

/* ───────── Der Spiel-Bildschirm: Kopfzeile, Brett, Werkzeuge, Zahlen-Tasten ─────────
   o = { Z, titel, onZelle, onZahl, onZurueck, onMehr, werkzeuge: [{id, sym, wort, klick}] } */
T.SpielSeite = function (o) {
  var Z = o.Z, n = Z.n, brett = T.Brett(Z, o.onZelle);
  var titelText = h('span', { text: o.titel }), uhr = h('span', { class: 'sd-uhr' });
  var kopf = h('div', { class: 'sd-kopf' },
    T.knopf('←', 'Übersicht', o.onZurueck),
    h('div', { class: 'sd-titel' }, titelText, uhr),
    T.knopf('☰', 'Mehr', o.onMehr));
  var mitte = h('div', { class: 'sd-mitte' }, brett.el);
  var modus = h('div', { class: 'sd-modus' });
  var wk = {}, werkzeuge = h('div', { class: 'sd-werkzeuge' });
  o.werkzeuge.forEach(function (w) {
    var b = T.knopf(w.sym, w.wort, w.klick, 'sd-wk');
    b.setAttribute('data-wk', w.id);
    if (w.versteckt) b.style.display = 'none';
    wk[w.id] = b; werkzeuge.appendChild(b);
  });
  var tasten = [], tastenEl = h('div', { class: 'sd-tasten' });
  for (var d = 1; d <= n; d++) {
    var t = h('button', { class: 'sd-taste', type: 'button', 'data-d': d, 'aria-label': 'Zahl ' + d }, String(d), h('small'));
    tasten.push(t); tastenEl.appendChild(t);
  }
  tastenEl.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('.sd-taste') : null;
    if (t) o.onZahl(+t.getAttribute('data-d'));
  });
  var steuer = h('div', { class: 'sd-steuer' }, modus, werkzeuge, tastenEl);
  var seite = h('div', { class: 'sd-spiel' }, kopf, mitte, steuer);

  function layout(W, H) {
    if (!W || !H) return;
    var quer = W >= H * 1.2 && W >= 560;
    seite.classList.toggle('sd-quer', quer);
    var sichtbar = 0;
    for (var k in wk) if (wk[k].style.display !== 'none') sichtbar++;
    seite.style.setProperty('--sd-wz', sichtbar);
    var tc, th, gross = Z.gross ? 8 : 0, rows;
    if (quer) {
      var panel = Math.max(sichtbar > 4 ? 360 : 250, Math.min(410, Math.round(W * 0.36)));
      tc = n <= 9 ? 3 : n <= 16 ? 4 : 5;
      rows = Math.ceil(n / tc);
      var frei = H - 58 - 18 - 60 - 40;
      th = Math.max(34, Math.min(80, Math.floor((frei - (rows - 1) * 7) / rows)));
      th = Math.min(th, Math.floor((panel - 20 - (tc - 1) * 7) / tc) + 6);
      seite.style.setProperty('--sd-panel', panel + 'px');
    } else {
      tc = n <= 6 ? n : n === 9 ? (W >= 560 ? 9 : 5) : n === 12 ? 6 : n === 16 ? 8 : (W >= 560 ? 13 : W >= 400 ? 9 : 7);
      rows = Math.ceil(n / tc);
      var basisH = (n <= 9 ? 54 : n <= 16 ? 46 : 42) + gross;
      var rest = H - 58 - Math.min(W - 16, H * 0.62) - (18 + 60 + 40) - (rows - 1) * 7;
      // Große Felder: Tasten flach halten – das Brett braucht den Platz
      th = Math.max(basisH, Math.min(n <= 9 ? 76 : n <= 12 ? 62 : 48 + gross, Math.floor(rest / rows)));
    }
    var breiteT = quer ? (parseInt(seite.style.getPropertyValue('--sd-panel'), 10) - 20) : (W - 20);
    var tb = (breiteT - (tc - 1) * 7) / tc;
    werkzeuge.classList.toggle('sd-eng', (breiteT - (sichtbar - 1) * 8) / sichtbar < 72);
    tastenEl.classList.toggle('sd-ohne-rest', n > 9 && tb < 52);
    seite.classList.toggle('sd-schmal', W < 400);
    seite.style.setProperty('--sd-tc', tc);
    seite.style.setProperty('--sd-th', th + 'px');
    seite.style.setProperty('--sd-tschrift', Math.round(Math.min(th * 0.52, tb * (n > 9 ? 0.42 : 0.6))) + 'px');
    // Platz fürs Brett messen (die Zeilen/Spalten verteilen sich selbst)
    var mb = mitte.clientWidth - 16, mh = mitte.clientHeight - 8;
    return brett.groesse(mb, mh);
  }
  function zaehle() {
    var anz = new Int16Array(n + 1);
    for (var i = 0; i < Z.werte.length; i++) if (Z.werte[i]) anz[Z.werte[i]]++;
    tasten.forEach(function (t, k) {
      var rest = n - anz[k + 1];
      t.classList.toggle('sd-voll', rest <= 0);
      t.lastChild.textContent = rest > 0 ? String(rest) : '✓';
    });
    return anz;
  }
  return {
    el: seite, brett: brett, kopf: kopf, titel: titelText, uhr: uhr, modus: modus, wk: wk, tasten: tasten, steuer: steuer, mitte: mitte,
    layout: layout, zaehle: zaehle,
    neuLayout: function () { var r = seite.parentNode; if (r) layout(r.clientWidth, r.clientHeight); }
  };
};
})(window.SudokuTeile = window.SudokuTeile || {});
/* Spiele-Ecke – Sudoku, Teil 5: das laufende Spiel (Eintragen, Notizen, Rückgängig, Tipps, Prüfen, Gewinnen, Rätsel bauen). */
(function (T) {
'use strict';
var h = T.h, K = window.SudokuKern;

T.STUFEN = [
  { id: 'gemuetlich', name: 'Gemütlich', emoji: '😊', text: 'Ganz entspannt – viele Zahlen sind schon da.' },
  { id: 'leicht', name: 'Leicht', emoji: '🙂', text: 'Für jeden Tag – ohne Kopfzerbrechen.' },
  { id: 'mittel', name: 'Mittel', emoji: '🤔', text: 'Hier muss man schon mal um die Ecke denken.' },
  { id: 'knifflig', name: 'Knifflig', emoji: '🧠', text: 'Für Profis – mit Notizen geht es leichter.' }
];
T.GROESSEN = [
  { n: 6, name: 'Klein' }, { n: 9, name: 'Klassisch' }, { n: 12, name: 'Groß' }, { n: 16, name: 'Riesig' }, { n: 25, name: 'Gigant' }
];
T.stufe = function (id) { for (var i = 0; i < T.STUFEN.length; i++) if (T.STUFEN[i].id === id) return T.STUFEN[i]; return { id: id, name: 'Eigenes', emoji: '📰', text: '' }; };
function zwei(x) { return ('0' + x).slice(-2); }
T.zeitText = function (ms) {
  var s = Math.round((ms || 0) / 1000), m = Math.floor(s / 60), st = Math.floor(m / 60);
  return st ? st + ':' + zwei(m % 60) + ':' + zwei(s % 60) + ' h' : m + ':' + zwei(s % 60) + ' min';
};
T.titelVon = function (L) {
  if (L.art === 'tag') return '📅 Sudoku des Tages';
  if (L.art === 'zeitung') return '📰 Zeitungs-Rätsel';
  return L.n + '×' + L.n + ' · ' + T.stufe(L.stufe).name;
};

T.Spiel = function (S) {
  var G = { lauf: null, Z: null, seite: null, sel: -1, notiz: false, scharf: 0, undo: [], fertig: false, blase: null, uhr: 0, tLetzt: 0, bau: null,
            rnd: K.zufall((Date.now() ^ 0x5bd1e995) >>> 0) };
  var slice = Array.prototype.slice;

  function zustand(L) {
    var F = K.form(L.n), NN = F.NN;
    var Z = { n: L.n, F: F, vorgabe: K.ausText(L.r, NN), loesung: K.ausText(L.l, NN), werte: K.ausText(L.w || L.r, NN),
              notizen: new Int32Array(NN), falsch: new Uint8Array(NN), fehlerZeigen: !!S.daten.set.fehler, gross: !!S.daten.set.gross };
    if (L.no) for (var i = 0; i < NN && i < L.no.length; i++) Z.notizen[i] = L.no[i] | 0;
    return Z;
  }
  function sichern() {
    if (!G.lauf || !G.Z) return;
    G.lauf.w = K.alsText(G.Z.werte);
    var hat = false;
    for (var i = 0; i < G.Z.notizen.length; i++) if (G.Z.notizen[i]) { hat = true; break; }
    G.lauf.no = hat ? slice.call(G.Z.notizen) : null;
    S.daten.lauf = G.fertig ? null : G.lauf;
  }
  var bald = 0;
  function speichereBald() { clearTimeout(bald); bald = setTimeout(function () { sichern(); S.speichere(); }, 400); }

  /* ───────── Spiel aufbauen ───────── */
  function starte(L) {
    stopp(); schliesseBlase();
    G.lauf = L; G.Z = zustand(L); G.sel = -1; G.notiz = false; G.scharf = 0; G.undo = []; G.fertig = false;
    S.daten.lauf = L;
    G.seite = T.SpielSeite({
      Z: G.Z, titel: T.titelVon(L), onZelle: zelle, onZahl: zahl, onZurueck: function () { S.startseite(); }, onMehr: mehr,
      werkzeuge: [
        { id: 'rueck', sym: '↩', wort: 'Zurück', klick: rueckgaengig },
        { id: 'radier', sym: '🧽', wort: 'Radieren', klick: radieren },
        { id: 'notiz', sym: '✏️', wort: 'Notizen', klick: notizUm },
        { id: 'tipp', sym: '💡', wort: 'Tipp', klick: tipp },
        { id: 'lupe', sym: '🔍', wort: 'Lupe', klick: lupe, versteckt: L.n < 12 }
      ]
    });
    S.zeige(G.seite.el, 'spiel');
    S.layoutFn = layout; S.tasteFn = taste; S.zurueckFn = function () { if (G.blase) { schliesseBlase(); return true; } return false; };
    layout();
    // Mit Maus reichen kleinere Felder, mit dem Finger braucht es ~30 Pixel
    var maus = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
    var b = G.seite.brett.basis(), z = L.zoom || 1, grenze = maus ? 21 : 30;
    if (!L.zoom && b < grenze) z = Math.min(3, Math.ceil((grenze + 2) / b * 2) / 2);
    if (L.n < 12) z = 1;
    setzeZoom(z);
    G.seite.brett.alle(); G.seite.zaehle(); markiere(); modusText(); zeigeUhr();
    G.tLetzt = performance.now(); G.uhr = setInterval(tick, 1000);
  }
  function layout() {
    if (!G.seite) return;
    G.seite.layout(S.wurzel.clientWidth, S.wurzel.clientHeight);
    if (G.seite.brett.zoom() > 1) G.seite.brett.zeige(G.sel);
  }
  function setzeZoom(z) {
    var s = G.seite;
    s.brett.groesse(s.mitte.clientWidth - 16, s.mitte.clientHeight - 8, z);
    G.lauf.zoom = z;
    var l = s.wk.lupe;
    l.lastChild.textContent = z > 1 ? 'Lupe ' + String(z).replace('.', ',') + '×' : 'Lupe';
    l.classList.toggle('sd-an', z > 1);
  }
  function lupe() {
    var stufen = [1, 1.5, 2, 2.5, 3], i = stufen.indexOf(G.seite.brett.zoom());
    setzeZoom(stufen[(i + 1) % stufen.length]);
    G.seite.brett.zeige(G.sel >= 0 ? G.sel : 0);
    speichereBald();
  }
  function stopp() { if (G.uhr) clearInterval(G.uhr); G.uhr = 0; G.bau = null; }
  function tick() {
    var jetzt = performance.now(), d = jetzt - G.tLetzt;
    G.tLetzt = jetzt;
    if (G.fertig || !G.lauf || S.ort !== 'spiel' || document.hidden || !S.wurzel.isConnected) return;
    G.lauf.zeit = (G.lauf.zeit || 0) + Math.min(d, 2000);
    zeigeUhr();
  }
  function zeigeUhr() { if (G.seite) G.seite.uhr.textContent = S.daten.set.uhr && G.lauf ? '⏱ ' + T.zeitText(G.lauf.zeit).replace(' min', '').replace(' h', '') : ''; }

  /* ───────── Markieren und Hinweiszeile ───────── */
  function markiere(bereich, zeig) {
    var zahlNr = G.scharf || (G.sel >= 0 ? G.Z.werte[G.sel] : 0);
    G.seite.brett.markiere(G.sel, zahlNr, bereich || null, zeig == null ? -1 : zeig);
    G.seite.tasten.forEach(function (t, k) { t.classList.toggle('sd-scharf', G.scharf === k + 1); });
  }
  function modusText() {
    var m = '';
    if (G.scharf) m = G.notiz ? '👆✏️ Tippe auf die Felder, wo du die ' + G.scharf + ' notieren willst' : '👆 Tippe auf die Felder, wo die ' + G.scharf + ' hin soll';
    else if (G.notiz) m = '✏️ Notizen sind an: Zahlen werden klein notiert';
    G.seite.modus.textContent = m;
    G.seite.steuer.classList.toggle('sd-notizen', G.notiz);
    var nb = G.seite.wk.notiz;
    nb.classList.toggle('sd-an', G.notiz);
    nb.lastChild.textContent = G.notiz ? 'Notizen an' : 'Notizen';
  }

  /* ───────── Antippen ───────── */
  function zelle(i) {
    if (G.fertig) return;
    schliesseBlase();
    G.sel = i;
    if (G.scharf && !G.Z.vorgabe[i]) { eingabe(i, G.scharf); return; }
    markiere();
  }
  function zahl(d) {
    if (G.fertig) return;
    schliesseBlase();
    if (G.scharf || G.sel < 0 || G.Z.vorgabe[G.sel]) {   // Zahl zuerst: danach Felder antippen
      G.scharf = G.scharf === d ? 0 : d;
      if (G.scharf) G.sel = -1;
      modusText(); markiere();
      return;
    }
    eingabe(G.sel, d);
  }
  function eingabe(i, d) {
    var Z = G.Z, bit = 1 << (d - 1), br = G.seite.brett;
    if (Z.vorgabe[i]) { S.toast('Diese Zahl gehört zum Rätsel – die bleibt stehen.'); return; }
    if (G.notiz) {
      if (Z.werte[i]) { S.toast('Hier steht schon eine Zahl. Erst wegradieren, dann notieren.'); return; }
      G.undo.push([{ i: i, w: 0, no: Z.notizen[i] }]);
      Z.notizen[i] ^= bit; br.zeichne(i); T.Klang.notiz(); markiere(); speichereBald();
      return;
    }
    if (Z.werte[i] === d) {   // gleiche Zahl nochmal = wieder weg
      G.undo.push([{ i: i, w: d, no: Z.notizen[i] }]);
      Z.werte[i] = 0; Z.falsch[i] = 0; br.zeichne(i); G.seite.zaehle(); T.Klang.weg(); markiere(); speichereBald();
      return;
    }
    var rec = [{ i: i, w: Z.werte[i], no: Z.notizen[i] }];
    Z.werte[i] = d; Z.notizen[i] = 0; Z.falsch[i] = 0;
    var ps = Z.F.peers[i];
    for (var k = 0; k < ps.length; k++) {
      var p = ps[k];
      if (!Z.werte[p] && (Z.notizen[p] & bit)) { rec.push({ i: p, w: 0, no: Z.notizen[p] }); Z.notizen[p] &= ~bit; br.zeichne(p); }
    }
    G.undo.push(rec);
    if (G.undo.length > 5000) G.undo.shift();
    br.zeichne(i); br.plopp(i);
    var richtig = d === Z.loesung[i];
    if (!richtig) {
      if (Z.fehlerZeigen) { G.lauf.fehler = (G.lauf.fehler || 0) + 1; T.Klang.fehler(); } else T.Klang.setzen();
    } else {
      T.Klang.setzen();
      var liste = [], fertig = 0;
      Z.F.unitsOf[i].forEach(function (u) {
        var zs = Z.F.units[u];
        for (var j = 0; j < zs.length; j++) if (Z.werte[zs[j]] !== Z.loesung[zs[j]]) return;
        fertig++;
        for (j = 0; j < zs.length; j++) if (liste.indexOf(zs[j]) < 0) liste.push(zs[j]);
      });
      if (fertig) { if (S.daten.set.glanz) br.glanz(liste); setTimeout(function () { T.Klang.einheit(); }, 130); }
    }
    var anz = G.seite.zaehle();
    if (anz[d] >= Z.n) {
      if (richtig) setTimeout(function () { T.Klang.zahlFertig(); }, 320);
      if (G.scharf === d) { G.scharf = 0; modusText(); }
    }
    markiere(); speichereBald(); pruefeEnde();
  }

  /* ───────── Werkzeuge ───────── */
  function rueckgaengig() {
    if (G.fertig) return;
    schliesseBlase();
    var rec = G.undo.pop();
    if (!rec) { S.toast('Es gibt nichts mehr zurückzunehmen.'); return; }
    for (var k = rec.length - 1; k >= 0; k--) {
      var e = rec[k];
      G.Z.werte[e.i] = e.w; G.Z.notizen[e.i] = e.no; G.Z.falsch[e.i] = 0; G.seite.brett.zeichne(e.i);
    }
    if (rec.length < 40) { G.sel = rec[0].i; G.seite.brett.zeige(G.sel); }
    G.seite.zaehle(); markiere(); T.Klang.weg(); speichereBald();
  }
  function radieren() {
    if (G.fertig) return;
    schliesseBlase();
    var Z = G.Z, i = G.sel;
    if (i < 0) { S.toast('Tippe erst auf das Feld, das wieder leer werden soll.'); return; }
    if (Z.vorgabe[i]) { S.toast('Diese Zahl gehört zum Rätsel – die bleibt stehen.'); return; }
    if (!Z.werte[i] && !Z.notizen[i]) return;
    G.undo.push([{ i: i, w: Z.werte[i], no: Z.notizen[i] }]);
    Z.werte[i] = 0; Z.notizen[i] = 0; Z.falsch[i] = 0;
    G.seite.brett.zeichne(i); G.seite.zaehle(); markiere(); T.Klang.weg(); speichereBald();
  }
  function notizUm() { G.notiz = !G.notiz; modusText(); markiere(); }

  /* ───────── Tipp-Blase ───────── */
  function blase(text, knoepfe, bereich, zeig) {
    schliesseBlase();
    var reihe = h('div', { class: 'sd-reihe' });
    knoepfe.forEach(function (k) { reihe.appendChild(T.knopf(k.sym, k.wort, k.klick, k.haupt ? 'sd-haupt' : '')); });
    G.blase = h('div', { class: 'sd-blase', role: 'dialog' }, h('div', { text: text }), reihe);
    G.seite.steuer.appendChild(G.blase);
    if (bereich || zeig != null) markiere(bereich, zeig);
  }
  function schliesseBlase() {
    if (!G.blase) return;
    G.blase.remove(); G.blase = null;
    if (G.seite && G.Z) markiere();
  }
  function eintragenAus(i, z) {
    return function () {
      schliesseBlase();
      var alt = G.notiz; G.notiz = false; G.sel = i;
      eingabe(i, z);
      G.notiz = alt; if (G.seite) modusText();
    };
  }
  function tipp() {
    if (G.fertig) return;
    var Z = G.Z, i;
    G.lauf.tipps = (G.lauf.tipps || 0) + 1;
    T.Klang.tipp();
    for (i = 0; i < Z.werte.length; i++) if (Z.werte[i] && !Z.vorgabe[i] && Z.werte[i] !== Z.loesung[i]) {
      var fi = i;
      G.sel = -1; G.seite.brett.zeige(fi);
      blase('🔎 Hier hat sich ein Fehler eingeschlichen: Die ' + Z.werte[fi] + ' passt nicht ins blinkende Feld.', [
        { sym: '🧽', wort: 'Wegmachen', haupt: true, klick: function () { schliesseBlase(); G.sel = fi; radieren(); } },
        { sym: '✖', wort: 'Schließen', klick: schliesseBlase }], null, fi);
      return;
    }
    var t = K.tipp(Z.F, Z.werte, G.rnd);
    if (t) {
      var bereich, text;
      if (t.art === 'nackt') {
        bereich = slice.call(Z.F.peers[t.zelle]);
        text = '💡 Schau aufs blinkende Feld: Da passt nur noch die ' + t.zahl + '. Alle anderen Zahlen stehen schon in seiner Reihe, Spalte oder seinem Kästchen.';
      } else {
        bereich = slice.call(Z.F.units[t.einheit]);
        var wo = t.einheit < Z.n ? 'dieser Reihe' : t.einheit < 2 * Z.n ? 'dieser Spalte' : 'diesem Kästchen';
        text = '💡 In ' + wo + ' kann die ' + t.zahl + ' nur noch an eine Stelle – ins blinkende Feld.';
      }
      G.sel = -1; G.seite.brett.zeige(t.zelle);
      blase(text, [
        { sym: '✔', wort: t.zahl + ' eintragen', haupt: true, klick: eintragenAus(t.zelle, t.zahl) },
        { sym: '✖', wort: 'Selbst machen', klick: schliesseBlase }], bereich, t.zelle);
      return;
    }
    var cand = K.kandidaten(Z.F, Z.werte), best = -1, bz = 99;
    for (i = 0; i < Z.werte.length; i++) if (!Z.werte[i]) { var b = K.bitsZahl(cand[i]); if (b < bz) { bz = b; best = i; } }
    if (best < 0) return;
    var z = Z.loesung[best];
    G.sel = -1; G.seite.brett.zeige(best);
    blase('🧠 Jetzt wird es knifflig – hier braucht man einen Profi-Trick. Ich verrate dir eine Zahl: Ins blinkende Feld gehört die ' + z + '.', [
      { sym: '✔', wort: z + ' eintragen', haupt: true, klick: eintragenAus(best, z) },
      { sym: '✖', wort: 'Schließen', klick: schliesseBlase }], null, best);
  }

  /* ───────── Prüfen und Ende ───────── */
  function zeigeFalsche() {
    var Z = G.Z, erste = -1, anz = 0;
    for (var i = 0; i < Z.werte.length; i++) if (Z.werte[i] && Z.werte[i] !== Z.loesung[i]) {
      Z.falsch[i] = 1; G.seite.brett.zeichne(i); anz++;
      if (erste < 0) erste = i;
    }
    if (erste >= 0) { G.sel = erste; markiere(); G.seite.brett.zeige(erste); }
    return anz;
  }
  function pruefeEnde() {
    var Z = G.Z, leer = 0, falsch = 0;
    for (var i = 0; i < Z.werte.length; i++) { if (!Z.werte[i]) leer++; else if (Z.werte[i] !== Z.loesung[i]) falsch++; }
    if (!leer && !falsch) { sieg(); return; }
    if (!leer) blase(falsch === 1 ? '🤔 Alles ausgefüllt – aber eine Zahl stimmt noch nicht.' : '🤔 Alles ausgefüllt – aber ' + falsch + ' Zahlen stimmen noch nicht.', [
      { sym: '🔍', wort: 'Zeig sie mir', haupt: true, klick: function () { schliesseBlase(); zeigeFalsche(); } },
      { sym: '✖', wort: 'Selbst suchen', klick: schliesseBlase }]);
  }
  function pruefen() {
    var anz = zeigeFalsche();
    if (!anz) S.toast('✔ Alles richtig bis jetzt – weiter so!');
    else S.toast(anz === 1 ? 'Eine Zahl stimmt nicht – sie ist jetzt rot.' : anz + ' Zahlen stimmen nicht – sie sind jetzt rot.');
  }
  function sammel(bedingung, aendern) {
    var Z = G.Z, rec = [];
    for (var i = 0; i < Z.werte.length; i++) if (bedingung(i)) { rec.push({ i: i, w: Z.werte[i], no: Z.notizen[i] }); aendern(i); }
    if (rec.length) { G.undo.push(rec); G.seite.brett.alle(); G.seite.zaehle(); markiere(); speichereBald(); }
    return rec.length;
  }
  function alleNotizen(still) {
    var Z = G.Z, cand = K.kandidaten(Z.F, Z.werte);
    var anz = sammel(function (i) { return !Z.werte[i] && Z.notizen[i] !== cand[i]; }, function (i) { Z.notizen[i] = cand[i]; });
    if (still) { if (anz) G.undo = []; return; }
    if (!anz) S.toast('Die Notizen sind schon vollständig.');
    else S.toast('✏️ In jedem leeren Feld stehen jetzt klein die Zahlen, die noch passen.', '↩ Rückgängig', rueckgaengig);
  }
  function notizenWeg() {
    var Z = G.Z;
    if (!sammel(function (i) { return !!Z.notizen[i]; }, function (i) { Z.notizen[i] = 0; })) S.toast('Es gibt keine Notizen.');
    else S.toast('🧹 Alle Notizen sind weg.', '↩ Rückgängig', rueckgaengig);
  }
  function vonVorn() {
    var Z = G.Z;
    if (!sammel(function (i) { return !Z.vorgabe[i] && (Z.werte[i] || Z.notizen[i]); }, function (i) { Z.werte[i] = 0; Z.notizen[i] = 0; Z.falsch[i] = 0; }))
      S.toast('Das Rätsel ist noch ganz leer.');
    else S.toast('🔄 Alles wieder wie am Anfang.', '↩ Rückgängig', rueckgaengig);
  }
  function loesungZeigen() {
    var Z = G.Z;
    sammel(function (i) { return Z.werte[i] !== Z.loesung[i]; }, function (i) { Z.werte[i] = Z.loesung[i]; Z.notizen[i] = 0; Z.falsch[i] = 0; });
    G.fertig = true; G.sel = -1; markiere(); sichern(); S.speichere();
    var L = G.lauf;
    blase('👀 So sieht die Lösung aus. Nicht schlimm – beim nächsten klappt es bestimmt!', [
      { sym: '▶', wort: 'Neues Rätsel', haupt: true, klick: function () { neu(L.n, L.art === 'frei' ? L.stufe : (S.daten.wahl.stufe || 'leicht'), 'frei'); } },
      { sym: '↩', wort: 'Doch weiterknobeln', klick: function () { G.fertig = false; schliesseBlase(); rueckgaengig(); sichern(); S.speichere(); } }]);
  }
  function mehr() {
    var liste = h('div', { class: 'sd-liste' });
    function k(sym, wort, f) { liste.appendChild(T.knopf(sym, wort, function () { S.blattZu(); f(); })); }
    if (!G.fertig) {
      k('✏️', 'Alle Notizen eintragen', function () { alleNotizen(false); });
      k('🧹', 'Alle Notizen löschen', notizenWeg);
      k('✔', 'Jetzt prüfen', pruefen);
      k('🔄', 'Nochmal von vorn', vonVorn);
      k('👀', 'Lösung zeigen', loesungZeigen);
    }
    k('🎨', 'Farben & eigenes Bild', function () { T.zeigeFarben(S); });
    k('⚙', 'Einstellungen', function () { T.zeigeEinstellungen(S); });
    k('📖', 'So geht Sudoku', function () { T.zeigeRegeln(S); });
    S.blatt('☰ Mehr', liste);
  }

  /* ───────── Gewonnen ───────── */
  function sieg() {
    G.fertig = true; stopp(); G.sel = -1; G.scharf = 0; markiere();
    var L = G.lauf, d = S.daten;
    var erg = { n: L.n, stufe: L.stufe, art: L.art, tag: L.tag, zeit: L.zeit || 0, tipps: L.tipps || 0, fehler: L.fehler || 0, foto: d.set.welt === 'foto' };
    var key = L.n + '-' + L.stufe, st = null, best = false;
    if (L.art !== 'zeitung') {
      st = d.stat[key] || (d.stat[key] = { anz: 0, summe: 0, best: 0 });
      best = st.anz > 0 && erg.zeit < st.best;
      st.anz++; st.summe += erg.zeit;
      if (!st.best || erg.zeit < st.best) st.best = erg.zeit;
    }
    if (L.art === 'tag' && L.tag && !(d.tage[L.tag] && d.tage[L.tag].zeit <= erg.zeit)) d.tage[L.tag] = { zeit: erg.zeit, tipps: erg.tipps };   /* nochmal gespielt: die bessere Zeit zählt */
    d.zahlen.spiele++; d.zahlen.tipps += erg.tipps;
    if (!erg.fehler && d.set.fehler) d.zahlen.ohneFehler++;
    if (L.art === 'zeitung') d.zahlen.zeitung++;
    d.serie.beste = Math.max(d.serie.beste || 0, S.serie());
    var neue = T.pruefeAbzeichen(S, erg);
    d.lauf = null; d.vorher = null;
    S.speichere();
    var alle = [];
    for (var i = 0; i < G.Z.werte.length; i++) alle.push(i);
    if (d.set.glanz) { G.seite.brett.glanz(alle); T.feuerwerk(S.wurzel, 3800); }
    T.Klang.sieg();
    setTimeout(function () { if (S.ort === 'spiel' && G.lauf === L) siegKarte(L, erg, best, neue); }, d.set.glanz ? 1500 : 300);
    if (S.opts.onNext) { try { S.opts.onNext(); } catch (e) { /* egal */ } }
  }
  function siegKarte(L, erg, best, neue) {
    var tagHeute = L.art === 'tag' && L.tag === T.heute();
    var stufeNeu = L.art === 'frei' ? L.stufe : (S.daten.wahl.stufe || 'leicht'), nNeu = L.art === 'tag' ? (S.daten.wahl.n || 9) : L.n;
    var ov = h('div', { class: 'sd-sieg' });
    var karte = h('div', { class: 'sd-karte' },
      h('div', { class: 'sd-gross-emoji', text: L.art === 'tag' ? '⭐' : '🎉' }),
      h('h2', { text: L.art === 'tag' ? (tagHeute ? 'Sudoku des Tages geschafft!' : 'Nachgeholt – geschafft!') : 'Geschafft – super!' }),
      L.art === 'tag' ? h('p', { text: 'Dein Stempel ist im Kalender. 📅' }) : null,
      h('div', { class: 'sd-werte' },
        h('div', null, h('b', { text: T.zeitText(erg.zeit) }), 'Zeit'),
        h('div', null, h('b', { text: String(erg.tipps) }), erg.tipps === 1 ? 'Tipp' : 'Tipps'),
        h('div', null, h('b', { text: S.daten.set.fehler ? String(erg.fehler) : '–' }), 'Fehler')),
      best ? h('p', { text: '🏆 Neue Bestzeit für ' + L.n + '×' + L.n + ' ' + T.stufe(L.stufe).name + '!' }) : null,
      neue.length ? h('p', { text: neue.length === 1 ? 'Neues Abzeichen:' : 'Neue Abzeichen:' }) : null,
      neue.length ? h('div', { class: 'sd-abz', style: { 'margin-bottom': '14px' } }, neue.map(function (a) { return T.abzeichenEl(a, true); })) : null,
      h('div', { class: 'sd-reihe' },
        T.knopf('▶', 'Nächstes Rätsel', function () { ov.remove(); neu(nNeu, stufeNeu, 'frei'); }, 'sd-haupt'),
        T.knopf('🏠', 'Übersicht', function () { ov.remove(); S.startseite(); })));
    ov.appendChild(karte);
    S.wurzel.appendChild(ov);
  }

  /* ───────── Neues Rätsel bauen (mit Fortschritt, damit nichts hängt) ───────── */
  function neu(n, stufe, art, tag) {
    if (G.lauf && !G.fertig) sichern();
    stopp(); schliesseBlase();
    var d = S.daten, alt = d.lauf;
    d.vorher = alt && alt.w && alt.w !== alt.r ? alt : null;
    var balken = h('i'), info = h('p', { text: 'Einen Moment …' });
    var titel = art === 'tag' ? '📅 Sudoku des Tages' : n + '×' + n + ' · ' + T.stufe(stufe).name;
    var seite = h('div', { class: 'sd-seite' },
      h('div', { class: 'sd-kopf' }, T.knopf('←', 'Übersicht', function () { S.startseite(); }), h('div', { class: 'sd-titel', text: titel })),
      h('div', { class: 'sd-bau' }, h('div', { class: 'sd-karte' },
        h('div', { class: 'sd-gross-emoji', text: '🧩' }), h('h2', { text: 'Dein Rätsel wird gebaut' }), info, h('div', { class: 'sd-balken' }, balken))));
    S.zeige(seite, 'bau');
    var seed = art === 'tag' ? K.hashText('sudoku-tag-' + tag) : ((Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0);
    var it = K.bauer(n, stufe, seed, art === 'tag'), mein = {};
    G.bau = mein;
    function schritt() {
      if (G.bau !== mein) return;
      var t0 = performance.now(), r;
      do { r = it.next(); } while (!r.done && performance.now() - t0 < 30);
      if (!r.done) {
        var p = Math.round(r.value * 100);
        balken.style.width = p + '%';
        info.textContent = 'Ich prüfe, dass es genau eine Lösung gibt … ' + p + ' %';
        setTimeout(schritt, 0);
        return;
      }
      G.bau = null;
      var R = r.value;
      var L = { n: n, stufe: stufe, art: art, tag: tag || null, r: K.alsText(R.raetsel), l: K.alsText(R.loesung), w: null, no: null, zeit: 0, tipps: 0, fehler: 0, start: Date.now() };
      if (d.set.welt === 'wechselnd') { d.wechsel = ((d.wechsel || 0) + 1) % T.WELTEN.length; L.welt = T.WELTEN[d.wechsel].id; }
      starte(L);
      if (d.set.autoNotiz) alleNotizen(true);
      sichern(); S.speichere();
      if (d.vorher) S.toast('Dein angefangenes Rätsel liegt beiseite.', '↩ Zurückholen', function () {
        var v = d.vorher; d.vorher = null;
        if (v) { starte(v); sichern(); S.speichere(); }
      });
    }
    setTimeout(schritt, 40);
  }

  /* ───────── Tastatur am PC ───────── */
  var puffer = '', pufferZeit = 0;
  function taste(e) {
    if (G.fertig || !G.seite) return false;
    var k = e.key, n = G.Z.n;
    if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'Z')) { rueckgaengig(); return true; }
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    if (k.indexOf('Arrow') === 0) {
      var i = G.sel < 0 ? 0 : G.sel, r = Math.floor(i / n), c = i % n;
      if (k === 'ArrowUp') r = (r + n - 1) % n; else if (k === 'ArrowDown') r = (r + 1) % n;
      else if (k === 'ArrowLeft') c = (c + n - 1) % n; else c = (c + 1) % n;
      G.sel = r * n + c; G.scharf = 0; schliesseBlase(); modusText(); markiere(); G.seite.brett.zeige(G.sel);
      return true;
    }
    if (k === 'Backspace' || k === 'Delete' || (k === '0' && n <= 9 && !puffer)) { radieren(); return true; }
    if (k === 'n' || k === 'N' || k === ' ') { notizUm(); return true; }
    if (/^[0-9]$/.test(k)) {
      clearTimeout(pufferZeit);
      puffer += k;
      var wert = parseInt(puffer, 10);
      if (n <= 9 || puffer.length >= 2 || wert * 10 > n) { puffer = ''; if (wert >= 1 && wert <= n) zahl(wert); }
      else pufferZeit = setTimeout(function () { var w = parseInt(puffer, 10); puffer = ''; if (w >= 1 && w <= n) zahl(w); }, 700);
      return true;
    }
    return false;
  }

  return {
    neu: neu, starte: starte, sichern: sichern, stopp: stopp,
    lauf: function () { return G.lauf; },
    neuZeichnen: function () {
      if (!G.seite || !G.Z) return;
      G.Z.fehlerZeigen = !!S.daten.set.fehler; G.Z.gross = !!S.daten.set.gross;
      G.seite.brett.alle(); layout(); zeigeUhr();
    }
  };
};
})(window.SudokuTeile = window.SudokuTeile || {});
/* Spiele-Ecke – Sudoku, Teil 6: Startseite und Menüs (Kalender, Abzeichen, Statistik, Farben, Einstellungen, Regeln, Zeitung). */
(function (T) {
'use strict';
var h = T.h, K = window.SudokuKern;

/* ───────── Startseite ───────── */
T.Startseite = function (S) {
  var d = S.daten, L = d.lauf, tag = T.heute(), innen = h('div', { class: 'sd-innen' });
  var kopf = h('div', { class: 'sd-kopf' },
    S.mitStart ? T.knopf('🏠', 'Start', function () { if (!S.zumStart() && S.opts.heim) S.opts.heim(); }) : S.opts.heim ? T.knopf('←', 'Alle Spiele', function () { S.opts.heim(); }) : null,
    h('div', { class: 'sd-titel' }),
    T.knopf('⚙', 'Einstellungen', function () { T.zeigeEinstellungen(S); }));
  var logo = h('div', { class: 'sd-logo', role: 'img', 'aria-label': 'Sudoku' });
  'SUDOKU'.split('').forEach(function (b, i) {
    logo.appendChild(h('span', { text: b, style: { '--r': [-6, 4, -3, 5, -4, 3][i] + 'deg', '--y': [0, -3, 2, -2, 1, -1][i] + 'px' } }));
  });
  innen.appendChild(logo);

  if (L) {
    var vorg = 0, voll = 0, w = L.w || L.r;
    for (var i = 0; i < L.r.length; i++) { if (L.r.charAt(i) !== '0') vorg++; if (w.charAt(i) !== '0') voll++; }
    var anteil = Math.max(0, Math.round(100 * (voll - vorg) / Math.max(1, L.r.length - vorg)));
    innen.appendChild(h('div', { class: 'sd-karte' },
      h('h2', { text: '▶ Weiterspielen' }),
      h('p', { text: T.titelVon(L) + ' – ' + anteil + ' % geschafft' }),
      h('div', { class: 'sd-fort' }, h('i', { style: { width: anteil + '%' } })),
      T.knopf('▶', 'Weiterspielen', function () { S.spiel.starte(L); }, 'sd-haupt sd-breit')));
  }

  var tagStufe = T.stufe(T.tagesStufe(tag)), geschafft = d.tage[tag];
  var datumText = T.datumAus(tag).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  var laeuftTag = L && L.art === 'tag' && L.tag === tag;
  innen.appendChild(h('div', { class: 'sd-karte' },
    h('div', { class: 'sd-stempel' + (geschafft ? '' : ' sd-leer'), text: geschafft ? '⭐' : '📅' }),
    h('h2', { text: '📅 Sudoku des Tages' }),
    h('p', { style: { 'padding-right': '74px' } }, datumText + ' · ' + tagStufe.emoji + ' ' + tagStufe.name, h('br'),
      h('span', { class: 'sd-klein', text: geschafft ? 'Heute schon geschafft in ' + T.zeitText(geschafft.zeit) + ' – morgen gibt es ein neues!' : 'Jeden Tag ein neues – für alle das gleiche.' })),
    h('div', { class: 'sd-reihe' },
      geschafft ? null : T.knopf('▶', laeuftTag ? 'Weiter' : 'Los geht’s', function () { S.tagSpielen(tag); }, 'sd-haupt'),
      T.knopf('🗓️', 'Kalender', function () { T.zeigeKalender(S); }))));

  var wahl = { n: d.wahl.n || 9, stufe: d.wahl.stufe || 'leicht' };
  var grEl = h('div', { class: 'sd-groessen' }), stEl = h('div', { class: 'sd-stufen' }), hinweis = h('p', { class: 'sd-klein' });
  function male() {
    grEl.innerHTML = ''; stEl.innerHTML = '';
    T.GROESSEN.forEach(function (g) {
      var F = K.form(g.n), mini = h('span', { class: 'sd-mini', style: { 'grid-template-columns': 'repeat(' + (g.n / F.bw) + ',1fr)' } });
      for (var b = 0; b < g.n; b++) mini.appendChild(h('i'));
      grEl.appendChild(h('button', { class: 'sd-k sd-gr' + (wahl.n === g.n ? ' sd-an' : ''), type: 'button', onclick: function () { wahl.n = g.n; male(); } },
        mini, h('b', { text: g.n + '×' + g.n }), h('span', { text: g.name })));
    });
    T.STUFEN.forEach(function (s) {
      stEl.appendChild(T.knopf(s.emoji, s.name, function () { wahl.stufe = s.id; male(); }, wahl.stufe === s.id ? 'sd-an' : ''));
    });
    hinweis.textContent = T.stufe(wahl.stufe).text + (wahl.n >= 16 ? ' Großes Feld: Mit der 🔍 Lupe kommst du näher ran.' : '');
  }
  male();
  innen.appendChild(h('div', { class: 'sd-karte' },
    h('h2', { text: '🧩 Neues Rätsel' }),
    h('p', { class: 'sd-klein', text: 'Wie groß?' }), grEl,
    h('p', { class: 'sd-klein', text: 'Wie schwer?' }), stEl, hinweis,
    T.knopf('▶', 'Neues Rätsel starten', function () { d.wahl = { n: wahl.n, stufe: wahl.stufe }; S.speichere(); S.spiel.neu(wahl.n, wahl.stufe, 'frei'); }, 'sd-haupt sd-breit')));

  var hat = 0;
  T.ABZEICHEN.forEach(function (a) { if (d.abz[a.id]) hat++; });
  innen.appendChild(h('div', { class: 'sd-kacheln' },
    T.knopf('🏅', 'Abzeichen ' + hat + '/' + T.ABZEICHEN.length, function () { T.zeigeAbzeichen(S); }),
    T.knopf('📊', 'Statistik', function () { T.zeigeStatistik(S); }),
    T.knopf('🎨', 'Farben & Bild', function () { T.zeigeFarben(S); }),
    T.knopf('📰', 'Aus der Zeitung', function () { T.zeigeZeitung(S); }),
    T.knopf('📖', 'So geht Sudoku', function () { T.zeigeRegeln(S); })));
  S.zeige(h('div', { class: 'sd-seite' }, kopf, h('div', { class: 'sd-scroll' }, innen)), 'start');
};

/* ───────── Abzeichen ───────── */
function groesseGeloest(d, n) { for (var k in d.stat) if (k.indexOf(n + '-') === 0 && d.stat[k].anz > 0) return true; return false; }
function monatsBest(d) {
  var m = {}, best = 0;
  for (var t in d.tage) { var k = t.slice(0, 7); m[k] = (m[k] || 0) + 1; if (m[k] > best) best = m[k]; }
  return best;
}
T.ABZEICHEN = [
  { id: 'erstes', e: '🌱', name: 'Erstes Rätsel', text: 'Dein erstes Sudoku gelöst', ok: function (d) { return d.zahlen.spiele >= 1; } },
  { id: 'zehn', e: '🔟', name: 'Zehn Stück', text: '10 Sudokus gelöst', ok: function (d) { return d.zahlen.spiele >= 10; } },
  { id: 'fuenfzig', e: '⭐', name: 'Fünfzig', text: '50 Sudokus gelöst', ok: function (d) { return d.zahlen.spiele >= 50; } },
  { id: 'hundert', e: '💯', name: 'Hundert', text: '100 Sudokus gelöst', ok: function (d) { return d.zahlen.spiele >= 100; } },
  { id: 'legende', e: '🏛️', name: 'Sudoku-Legende', text: '500 Sudokus gelöst', ok: function (d) { return d.zahlen.spiele >= 500; } },
  { id: 'allein', e: '🦉', name: 'Ganz allein', text: 'Ein 9×9 oder größer ohne Tipp', erg: function (e) { return e.n >= 9 && !e.tipps; } },
  { id: 'fehlerfrei', e: '🎯', name: 'Fehlerfrei', text: 'Ein 9×9 oder größer ohne Fehler', erg: function (e, S) { return e.n >= 9 && !e.fehler && S.daten.set.fehler; } },
  { id: 'blitz', e: '⚡', name: 'Blitz', text: 'Ein 9×9 in unter 10 Minuten', erg: function (e) { return e.n === 9 && e.zeit < 600000; } },
  { id: 'knobel', e: '🧠', name: 'Knobel-Meister', text: 'Ein kniffliges 9×9 gelöst', erg: function (e) { return e.n === 9 && e.stufe === 'knifflig'; } },
  { id: 'klein', e: '🐣', name: 'Kleiner Anfang', text: 'Ein 6×6 gelöst', erg: function (e) { return e.n === 6; } },
  { id: 'gross', e: '🧩', name: 'Groß', text: 'Ein 12×12 gelöst', erg: function (e) { return e.n === 12; } },
  { id: 'riesig', e: '🏔️', name: 'Riesig', text: 'Ein 16×16 gelöst', erg: function (e) { return e.n === 16; } },
  { id: 'gigant', e: '🐘', name: 'Gigant', text: 'Ein 25×25 gelöst – Wahnsinn!', erg: function (e) { return e.n === 25; } },
  { id: 'alle', e: '🎓', name: 'Alle Größen', text: 'Jede Größe einmal gelöst', ok: function (d) { return [6, 9, 12, 16, 25].every(function (n) { return groesseGeloest(d, n); }); } },
  { id: 'tag', e: '📅', name: 'Tages-Rätsler', text: 'Das erste Sudoku des Tages', ok: function (d) { return Object.keys(d.tage).length >= 1; } },
  { id: 'woche', e: '🔥', name: 'Eine Woche', text: '7 Tage am Stück das Tages-Sudoku', ok: function (d, S) { return Math.max(d.serie.beste || 0, S.serie()) >= 7; } },
  { id: 'monat', e: '🌈', name: 'Ein ganzer Monat', text: '30 Tage am Stück', ok: function (d, S) { return Math.max(d.serie.beste || 0, S.serie()) >= 30; } },
  { id: 'pokal', e: '🏆', name: 'Monats-Pokal', text: '20 Tages-Sudokus in einem Monat', ok: function (d) { return monatsBest(d) >= 20; } },
  { id: 'zeitung', e: '📰', name: 'Zeitungsleser', text: 'Ein abgetipptes Rätsel gelöst', ok: function (d) { return d.zahlen.zeitung >= 1; } },
  { id: 'eule', e: '🌙', name: 'Nachteule', text: 'Nach 22 Uhr gelöst', erg: function () { return new Date().getHours() >= 22; } },
  { id: 'frueh', e: '🐓', name: 'Frühaufsteher', text: 'Vor 7 Uhr gelöst', erg: function () { return new Date().getHours() < 7; } },
  { id: 'bild', e: '🖼️', name: 'Mein Bild', text: 'Mit eigenem Hintergrund-Bild gelöst', erg: function (e) { return e.foto; } }
];
T.pruefeAbzeichen = function (S, erg) {
  var d = S.daten, neue = [];
  T.ABZEICHEN.forEach(function (a) {
    if (d.abz[a.id]) return;
    if ((a.erg && a.erg(erg, S)) || (a.ok && a.ok(d, S))) { d.abz[a.id] = T.heute(); neue.push(a); }
  });
  return neue;
};
T.abzeichenEl = function (a, hat) {
  return h('div', { class: 'sd-ab' + (hat ? '' : ' sd-zu') }, h('b', { text: a.e }), h('strong', { text: a.name }), h('small', { text: a.text }));
};
T.zeigeAbzeichen = function (S) {
  var d = S.daten, gitter = h('div', { class: 'sd-abz' }), hat = 0;
  T.ABZEICHEN.forEach(function (a) { if (d.abz[a.id]) hat++; gitter.appendChild(T.abzeichenEl(a, !!d.abz[a.id])); });
  S.blatt('🏅 Abzeichen', h('div', null, h('p', { text: 'Du hast ' + hat + ' von ' + T.ABZEICHEN.length + ' Abzeichen. Die grauen kannst du noch holen.' }), gitter));
};

/* ───────── Statistik ───────── */
T.zeigeStatistik = function (S) {
  var d = S.daten, box = h('div'), tab = h('table', { class: 'sd-tab' }), zeilen = 0;
  tab.appendChild(h('tr', null, h('th', { text: 'Rätsel' }), h('th', { text: 'Gelöst' }), h('th', { text: 'Bestzeit' }), h('th', { text: 'Schnitt' })));
  T.GROESSEN.forEach(function (g) {
    T.STUFEN.forEach(function (s) {
      var st = d.stat[g.n + '-' + s.id];
      if (!st || !st.anz) return;
      zeilen++;
      tab.appendChild(h('tr', null, h('td', { text: g.n + '×' + g.n + ' ' + s.emoji + ' ' + s.name }), h('td', { text: String(st.anz) }),
        h('td', { text: T.zeitText(st.best) }), h('td', { text: T.zeitText(st.summe / st.anz) })));
    });
  });
  box.appendChild(h('div', { class: 'sd-werte' },
    h('div', null, h('b', { text: String(d.zahlen.spiele) }), 'gelöst'),
    h('div', null, h('b', { text: String(Object.keys(d.tage).length) }), 'Tages-Sudokus'),
    h('div', null, h('b', { text: S.serie() + ' / ' + Math.max(d.serie.beste || 0, S.serie()) }), 'Serie / beste')));
  box.appendChild(zeilen ? tab : h('p', { text: 'Noch nichts gelöst – leg einfach los! 🙂' }));
  box.appendChild(h('p', { class: 'sd-klein', text: 'Tipps genutzt: ' + d.zahlen.tipps + ' · Ohne Fehler gelöst: ' + d.zahlen.ohneFehler + ' · Aus der Zeitung: ' + d.zahlen.zeitung }));
  S.blatt('📊 Statistik', box);
};

/* ───────── Kalender fürs Sudoku des Tages ───────── */
T.zeigeKalender = function (S, jahr, monat) {
  var jetzt = new Date();
  if (jahr == null) { jahr = jetzt.getFullYear(); monat = jetzt.getMonth(); }
  var d = S.daten, heute = T.heute(), box = h('div');
  var ersterTag = new Date(jahr, monat, 1, 12), tage = new Date(jahr, monat + 1, 0, 12).getDate();
  var istJetzt = jahr === jetzt.getFullYear() && monat === jetzt.getMonth();
  var naechsterGeht = jahr < jetzt.getFullYear() || (jahr === jetzt.getFullYear() && monat < jetzt.getMonth());
  var vor = T.knopf('‹', 'Früher', function () { var m = monat - 1, j = jahr; if (m < 0) { m = 11; j--; } T.zeigeKalender(S, j, m); });
  var nach = T.knopf('›', 'Später', function () { var m = monat + 1, j = jahr; if (m > 11) { m = 0; j++; } T.zeigeKalender(S, j, m); });
  nach.disabled = !naechsterGeht;
  box.appendChild(h('div', { class: 'sd-monat' }, vor, h('b', { text: ersterTag.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }) }), nach));
  var kal = h('div', { class: 'sd-kal' }), anz = 0;
  ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].forEach(function (w) { kal.appendChild(h('div', { class: 'sd-wt', text: w })); });
  for (var b = 0; b < (ersterTag.getDay() + 6) % 7; b++) kal.appendChild(h('div'));
  for (var t = 1; t <= tage; t++) {
    (function (t) {
      var key = jahr + '-' + ('0' + (monat + 1)).slice(-2) + '-' + ('0' + t).slice(-2), hat = d.tage[key];
      if (hat) anz++;
      var k = h('button', { class: 'sd-tag' + (hat ? ' sd-hat' : '') + (key === heute ? ' sd-heute' : ''), type: 'button', text: String(t),
        'aria-label': t + '. ' + (hat ? 'geschafft' : 'offen'),
        onclick: function () {
          if (hat) { S.toast('⭐ Am ' + t + '. geschafft – in ' + T.zeitText(hat.zeit) + '.', '🔁 Nochmal', function () { S.blattZu(); S.tagSpielen(key); }); return; }
          S.blattZu(); S.tagSpielen(key);
        } });
      if (key > heute) k.disabled = true;
      kal.appendChild(k);
    })(t);
  }
  box.appendChild(kal);
  var text;
  if (anz >= tage) text = '👑 Goldener Monat – jeden Tag geschafft!';
  else if (anz >= 20) text = '🏆 Monats-Pokal geholt – ' + anz + ' Tage!';
  else text = anz + (anz === 1 ? ' Tag' : ' Tage') + ' geschafft' + (istJetzt || naechsterGeht ? ' · noch ' + (20 - anz) + ' bis zum Monats-Pokal 🏆' : '');
  box.appendChild(h('p', { style: { 'margin-top': '12px', 'font-weight': '700' }, text: text }));
  box.appendChild(h('p', { class: 'sd-klein', text: '🔥 Serie: ' + S.serie() + (S.serie() === 1 ? ' Tag' : ' Tage') + ' am Stück (beste: ' + Math.max(d.serie.beste || 0, S.serie()) + '). Tippe auf einen Tag: Verpasste kannst du nachholen, geschaffte nochmal spielen.' }));
  var m = {}, pokale = h('div', { class: 'sd-pokale' }), hatPokal = false;
  for (var k2 in d.tage) { var mm = k2.slice(0, 7); m[mm] = (m[mm] || 0) + 1; }
  Object.keys(m).sort().forEach(function (mm) {
    if (m[mm] < 20) return;
    hatPokal = true;
    var p = mm.split('-');
    pokale.appendChild(h('span', { text: '🏆 ' + new Date(+p[0], +p[1] - 1, 1, 12).toLocaleDateString('de-DE', { month: 'short', year: 'numeric' }) }));
  });
  if (hatPokal) box.appendChild(pokale);
  S.blatt('🗓️ Kalender', box);
};

/* ───────── Farben & eigenes Bild ───────── */
T.zeigeFarben = function (S) {
  var set = S.daten.set, gitter = h('div', { class: 'sd-welten' }), unten = h('div');
  function waehle(id) { set.welt = id; S.speichere(); S.welt(); male(); }
  function kachel(id, name, vars, foto) {
    return h('button', { class: 'sd-welt' + (set.welt === id ? ' sd-gewaehlt' : ''), type: 'button',
      onclick: function () { if (id === 'foto' && !S.foto) { S.waehleFoto(male); return; } waehle(id); } }, T.vorschau(vars, foto), h('span', { text: name }));
  }
  function farbReihe(titel, liste, feld) {
    var r = h('div', { class: 'sd-farben' });
    liste.forEach(function (f) {
      r.appendChild(h('button', { class: 'sd-farbe' + (set.eigen[feld] === f ? ' sd-gewaehlt' : ''), type: 'button', style: { background: f }, 'aria-label': titel,
        onclick: function () { set.eigen[feld] = f; set.welt = 'eigen'; S.speichere(); S.welt(); male(); } }));
    });
    return [h('h3', { text: titel }), r];
  }
  function male() {
    gitter.innerHTML = ''; unten.innerHTML = '';
    T.WELTEN.forEach(function (w) { gitter.appendChild(kachel(w.id, w.emoji + ' ' + w.name, T.weltVars({ id: w.id }))); });
    gitter.appendChild(kachel('wechselnd', '🔀 Jedes Mal anders', T.weltVars({ id: T.WELTEN[((S.daten.wechsel || 0) + 1) % T.WELTEN.length].id })));
    gitter.appendChild(kachel('fliessend', '🌈 Regenbogen', T.weltVars({ id: 'fliessend' })));
    gitter.appendChild(kachel('eigen', '🎨 Selbst gemischt', T.eigenVars(set.eigen)));
    gitter.appendChild(kachel('foto', '🖼️ Eigenes Bild', S.foto ? T.fotoVars(S.palette || { h: 215, s: 0.3, l: 0.5 }) : T.weltVars({ id: 'standard' }), S.foto));
    if (set.welt === 'eigen') T.dazu(unten, [h('h3', { text: '🎨 Selbst mischen' })].concat(
      farbReihe('Hintergrund', T.EIGEN_HG, 'hg'), farbReihe('Spielfeld', T.EIGEN_FELD, 'feld'), farbReihe('Deine Zahlen', T.EIGEN_ZAHL, 'zahl')));
    if (S.foto) unten.appendChild(h('div', { class: 'sd-reihe', style: { 'margin-top': '14px' } },
      T.knopf('🖼️', 'Anderes Bild', function () { S.waehleFoto(male); }),
      T.knopf('🗑️', 'Bild entfernen', function () {
        var f = S.foto, p = S.palette, w = set.welt;
        S.fotoWeg(); male();
        S.toast('Bild entfernt.', '↩ Rückgängig', function () { S.fotoZurueck(f, p, w); male(); });
      })));
  }
  male();
  S.blatt('🎨 Farben & Bild', h('div', null,
    h('p', { class: 'sd-klein', text: 'Tippe an, was dir gefällt – es gilt sofort. 🔀 „Jedes Mal anders“ gibt jedem neuen Rätsel eine andere Farbwelt, beim 🌈 Regenbogen wandern die Farben ganz langsam weiter. Beim eigenen Bild passen sich die Farben davor von selbst an.' }),
    gitter, unten));
};

/* ───────── Einstellungen ───────── */
T.zeigeEinstellungen = function (S) {
  var set = S.daten.set, box = h('div');
  function schalter(feld, titel, text) {
    var k = h('button', { class: 'sd-k sd-kipp', type: 'button' });
    function male() { k.textContent = set[feld] ? 'An' : 'Aus'; k.classList.toggle('sd-an', !!set[feld]); }
    k.addEventListener('click', function () { set[feld] = !set[feld]; S.speichere(); male(); S.welt(); S.spiel.neuZeichnen(); });
    male();
    box.appendChild(h('div', { class: 'sd-schalter' }, h('div', null, titel, text ? h('small', { text: text }) : null), k));
  }
  schalter('fehler', '🔴 Fehler gleich zeigen', 'Aus = erst am Ende nachsehen');
  schalter('uhr', '⏱ Uhr zeigen', 'Gemessen wird immer – sichtbar nur, wenn du willst');
  schalter('ton', '🔊 Töne', 'Leise Klänge beim Eintragen');
  schalter('glanz', '✨ Glitzer & Feuerwerk', 'Funkeln bei vollen Reihen, Feuerwerk am Schluss');
  schalter('gross', '🔠 Extra große Zahlen', null);
  schalter('autoNotiz', '✏️ Notizen gleich am Anfang', 'Für Profis: In jedem leeren Feld stehen dann klein die Zahlen, die noch passen');
  box.appendChild(h('div', { class: 'sd-reihe', style: { 'margin-top': '14px' } }, T.knopf('🎨', 'Farben & Bild', function () { T.zeigeFarben(S); })));
  if (S.stand) {
    var st = h('div', { class: 'sd-liste sd-stand' });
    S.stand.fuelle(st, function (sym, titel, unter) { return h('button', { class: 'sd-k', type: 'button' }, h('b', { class: 'sd-sym', text: sym }), h('span', null, titel, h('small', { text: unter }))); });
    box.appendChild(st);
  }
  S.blatt('⚙ Einstellungen', box);
};

/* ───────── So geht Sudoku ───────── */
T.zeigeRegeln = function (S) {
  var zeilen = [
    ['🧩', 'In jede Reihe, jede Spalte und jedes dick umrandete Kästchen gehört jede Zahl genau einmal.'],
    ['👆', 'Tippe auf ein leeres Feld und dann unten auf die Zahl. Oder umgekehrt: erst die Zahl, dann alle Felder, wo sie hin soll.'],
    ['🔁', 'Gleiche Zahl nochmal antippen = Zahl wieder weg.'],
    ['✏️', 'Notizen: kleine Merk-Zahlen, wenn du dir noch nicht sicher bist. Sie verschwinden von selbst, wenn die Zahl woanders eingetragen wird.'],
    ['💡', 'Tipp zeigt dir den nächsten Schritt und erklärt ihn – so oft du willst.'],
    ['↩', 'Zurück nimmt jeden Schritt zurück. Es kann nichts kaputtgehen, und alles wird von selbst gespeichert.'],
    ['🔍', 'Bei den großen Feldern (16×16, 25×25) holt dich die Lupe näher ran – dann mit dem Finger schieben.'],
    ['⌨️', 'Am PC: Pfeiltasten zum Wandern, Zahlen tippen, Entf zum Löschen, N für Notizen, Strg+Z zum Zurücknehmen.']
  ];
  var box = h('div', { class: 'sd-liste' });
  zeilen.forEach(function (z) { box.appendChild(h('div', { class: 'sd-schalter', style: { 'justify-content': 'flex-start' } }, h('b', { text: z[0], style: { 'font-size': '24px' } }), h('div', { text: z[1] }))); });
  S.blatt('📖 So geht Sudoku', box);
};

/* ───────── Rätsel aus der Zeitung abtippen ───────── */
T.zeigeZeitung = function (S) {
  var d = S.daten;
  if (d.entwurf) { abtippen(S, d.entwurf.n, d.entwurf.w); return; }
  S.blatt('📰 Aus der Zeitung', h('div', null,
    h('p', { text: 'Tipp dein Rätsel aus der Zeitung ab – dann hilft dir das Spiel mit Tipps und zeigt Fehler. Welche Größe hat es?' }),
    h('div', { class: 'sd-reihe' },
      T.knopf('9️⃣', '9×9 (normal)', function () { S.blattZu(); abtippen(S, 9, null); }, 'sd-haupt'),
      T.knopf('6️⃣', '6×6 (klein)', function () { S.blattZu(); abtippen(S, 6, null); }))));
};
function abtippen(S, n, text) {
  var F = K.form(n), NN = F.NN, d = S.daten;
  var Z = { n: n, F: F, vorgabe: new Int8Array(NN), loesung: new Int8Array(NN), werte: text ? K.ausText(text, NN) : new Int8Array(NN),
            notizen: new Int32Array(NN), falsch: new Uint8Array(NN), fehlerZeigen: false, gross: !!d.set.gross };
  var sel = 0, undo = [], seite;
  function merken() { d.entwurf = { n: n, w: K.alsText(Z.werte) }; S.speichere(); }
  function markiere() { seite.brett.markiere(sel, sel >= 0 ? Z.werte[sel] : 0, null, -1); }
  function doppelte() {
    var r = K.pruefeEingabe(F, Z.werte, 1), j;
    for (j = 0; j < NN; j++) Z.falsch[j] = 0;
    r.doppelt.forEach(function (c) { Z.falsch[c] = 1; });
    seite.brett.alle();
    return r.doppelt.length;
  }
  function setze(i, w) {
    undo.push({ i: i, w: Z.werte[i] });
    Z.werte[i] = w; seite.brett.zeichne(i); seite.zaehle(); doppelte(); merken();
  }
  function fertig() {
    var anz = 0, j;
    for (j = 0; j < NN; j++) if (Z.werte[j]) anz++;
    if (doppelte()) { S.toast('Da steht eine Zahl doppelt – sie ist rot markiert. Vergleich nochmal mit der Zeitung.'); return; }
    if (anz < (n === 9 ? 17 : 8)) { S.toast('Das sind erst ' + anz + ' Zahlen – ein Sudoku braucht mehr. Hast du alle abgetippt?'); return; }
    S.toast('🔎 Ich prüfe dein Rätsel …');
    setTimeout(function () {
      var r = K.pruefeEingabe(F, Z.werte, 2);
      if (r.anzahl === 0) { S.toast(r.abbruch ? 'Das Rätsel ist mir zu schwer zum Prüfen. Stimmt alles?' : 'Dieses Rätsel geht nicht auf – vielleicht ein Tippfehler? Vergleich nochmal mit der Zeitung.', null, null, 6000); return; }
      if (r.anzahl > 1) { S.toast('Dieses Rätsel hat mehr als eine Lösung – fehlt vielleicht noch eine Zahl?', null, null, 6000); return; }
      d.entwurf = null;
      var L = { n: n, stufe: 'zeitung', art: 'zeitung', tag: null, r: K.alsText(Z.werte), l: K.alsText(r.loesung), w: null, no: null, zeit: 0, tipps: 0, fehler: 0, start: Date.now() };
      if (d.set.welt === 'wechselnd') { d.wechsel = ((d.wechsel || 0) + 1) % T.WELTEN.length; L.welt = T.WELTEN[d.wechsel].id; }
      S.spiel.starte(L); S.spiel.sichern(); S.speichere();
      S.toast('✔ Passt! Jetzt kannst du dein Zeitungs-Rätsel hier lösen.');
    }, 60);
  }
  seite = T.SpielSeite({
    Z: Z, titel: '📰 Rätsel abtippen',
    onZelle: function (i) { sel = i; markiere(); },
    onZahl: function (w) {
      if (sel < 0) { S.toast('Tippe erst auf das Feld.'); return; }
      setze(sel, Z.werte[sel] === w ? 0 : w);
      if (Z.werte[sel] && sel < NN - 1) sel++;
      markiere();
    },
    onZurueck: function () { S.startseite(); },
    onMehr: function () {
      S.blatt('☰ Mehr', h('div', { class: 'sd-liste' },
        T.knopf('🗑️', 'Alles leeren', function () {
          S.blattZu();
          var alt = K.alsText(Z.werte);
          Z.werte = new Int8Array(NN); seite.brett.alle(); seite.zaehle(); doppelte(); merken();
          S.toast('Alles leer.', '↩ Rückgängig', function () { abtippen(S, n, alt); d.entwurf = { n: n, w: alt }; S.speichere(); });
        }),
        T.knopf('❌', 'Abtippen beenden', function () {
          S.blattZu();
          var alt = d.entwurf; d.entwurf = null; S.speichere(); S.startseite();
          if (alt) S.toast('Abgetipptes Rätsel weggelegt.', '↩ Rückgängig', function () { d.entwurf = alt; S.speichere(); T.zeigeZeitung(S); });
        })));
    },
    werkzeuge: [
      { id: 'rueck', sym: '↩', wort: 'Zurück', klick: function () { var u = undo.pop(); if (!u) return; Z.werte[u.i] = u.w; sel = u.i; seite.brett.zeichne(u.i); seite.zaehle(); doppelte(); markiere(); merken(); } },
      { id: 'radier', sym: '🧽', wort: 'Radieren', klick: function () { if (sel >= 0 && Z.werte[sel]) { setze(sel, 0); markiere(); } } },
      { id: 'fertig', sym: '✔', wort: 'Fertig', klick: fertig }
    ]
  });
  seite.wk.fertig.classList.add('sd-haupt');
  S.zeige(seite.el, 'zeitung');
  S.layoutFn = function () { seite.layout(S.wurzel.clientWidth, S.wurzel.clientHeight); };
  S.layoutFn();
  seite.modus.textContent = '📰 Feld antippen, Zahl antippen – es geht von selbst zum nächsten Feld';
  seite.brett.alle(); seite.zaehle(); doppelte(); markiere();
  if (text) S.toast('Dein angefangenes Abtippen ist wieder da.');
  merken();
}
})(window.SudokuTeile = window.SudokuTeile || {});
/* Spiele-Ecke – Sudoku, Teil 7: alles zusammenstecken.
   window.SudokuSpiel.start(platz, { speicher, heim, onNext, fotoWaehlen }) → { back(), stand(), weiter(), stop() } */
(function (T) {
'use strict';
var h = T.h;

function zwei(x) { return ('0' + x).slice(-2); }
T.heute = function (d) { d = d || new Date(); return d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate()); };
T.datumAus = function (s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); };
/* Sudoku des Tages: So gemütlich, Mo/Di/Do leicht, Mi/Fr mittel, Sa knifflig – immer 9×9 */
var STUFE_TAG = ['gemuetlich', 'leicht', 'leicht', 'mittel', 'leicht', 'mittel', 'knifflig'];
T.tagesStufe = function (tag) { return STUFE_TAG[T.datumAus(tag).getDay()]; };

function leer() {
  return {
    v: 1,
    set: { welt: 'standard', fehler: true, uhr: false, ton: true, gross: false, glanz: true, autoNotiz: false,
           eigen: { hg: '#e9eef7', feld: '#ffffff', zahl: '#2f72e0' } },
    wahl: { n: 9, stufe: 'leicht' }, lauf: null, vorher: null, entwurf: null,
    stat: {}, tage: {}, abz: {}, zahlen: { spiele: 0, tipps: 0, ohneFehler: 0, zeitung: 0 }, serie: { beste: 0 }, wechsel: 0, kurz: ''
  };
}
function mische(basis, d) {
  for (var k in d) {
    var v = d[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && basis[k] && typeof basis[k] === 'object' && k !== 'lauf' && k !== 'vorher' && k !== 'entwurf') mische(basis[k], v);
    else basis[k] = v;
  }
  return basis;
}
function laden(key) {
  try { var s = localStorage.getItem(key); if (s) return mische(leer(), JSON.parse(s)); } catch (e) { /* neu anfangen */ }
  return leer();
}

window.SudokuSpiel = {
  start: function (platz, opts) {
    opts = opts || {};
    T.stilEinbauen();
    var key = opts.speicher || 'spiele-ecke-sudoku';
    var S = { opts: opts, daten: laden(key), ort: '', foto: null, palette: null, blattEl: null, layoutFn: null, tasteFn: null, zurueckFn: null };
    var hg = h('div', { class: 'sd-hg' });
    var wurzel = h('div', { class: 'sd-wurzel' }, hg, h('div', { class: 'sd-schleier' }));
    S.wurzel = wurzel;
    platz.innerHTML = '';
    platz.appendChild(wurzel);

    function kurzText() {
      var d = S.daten, L = d.lauf;
      if (L) return 'Angefangen: ' + (L.art === 'tag' ? 'Sudoku des Tages' : L.art === 'zeitung' ? 'Zeitungs-Rätsel' : L.n + '×' + L.n + ' ' + T.stufe(L.stufe).name);
      if (d.zahlen.spiele) return d.zahlen.spiele + ' gelöst' + (d.tage[T.heute()] ? ' · Heute ✓' : '');
      return '';
    }
    var tot = false;   /* nach stop(): nichts mehr speichern – sonst käme ein zurückgesetzter Stand wieder */
    S.speichere = function () {
      if (tot) return;
      S.daten.kurz = kurzText();
      try { localStorage.setItem(key, JSON.stringify(S.daten)); } catch (e) { /* voll – dann eben nicht */ }
    };
    S.toast = function (t, k, a, dauer) { return T.toast(wurzel, t, k, a, dauer); };
    S.zeige = function (el, ort) {
      var alt = wurzel.querySelectorAll('.sd-seite,.sd-spiel,.sd-sieg,.sd-blatt-hg,.sd-feuer');
      for (var i = 0; i < alt.length; i++) alt[i].remove();
      S.blattEl = null; S.layoutFn = null; S.tasteFn = null; S.zurueckFn = null;
      wurzel.appendChild(el);
      S.ort = ort;
      S.welt();
    };
    S.blatt = function (titel, inhalt) {
      S.blattZu();
      var box = h('div', { class: 'sd-blatt', role: 'dialog', 'aria-label': titel }, h('h2', { text: titel }), inhalt,
        h('div', { style: { 'margin-top': '16px' } }, T.knopf('✖', 'Schließen', function () { S.blattZu(); }, 'sd-breit')));
      var hgEl = h('div', { class: 'sd-blatt-hg' }, box);
      hgEl.addEventListener('click', function (e) { if (e.target === hgEl) S.blattZu(); });
      wurzel.appendChild(hgEl);
      S.blattEl = hgEl;
      return box;
    };
    S.blattZu = function () { if (S.blattEl) { S.blattEl.remove(); S.blattEl = null; } };
    S.welt = function () {
      var set = S.daten.set, id = set.welt, L = S.spiel ? S.spiel.lauf() : null;
      if (id === 'wechselnd') id = (L && L.welt) || T.WELTEN[(S.daten.wechsel || 0) % T.WELTEN.length].id;
      if (id === 'foto' && !S.foto) id = 'standard';
      T.setzeWelt(wurzel, hg, { id: id, eigen: set.eigen, foto: S.foto, palette: S.palette });
      wurzel.classList.toggle('sd-gross', !!set.gross);
      T.Klang.an = !!set.ton;
    };
    S.serie = function () {
      var tage = S.daten.tage, t = new Date(), n = 0;
      t.setHours(12, 0, 0, 0);
      if (!tage[T.heute(t)]) t.setDate(t.getDate() - 1);
      while (tage[T.heute(t)]) { n++; t.setDate(t.getDate() - 1); }
      return n;
    };
    S.tagSpielen = function (tag) {
      var L = S.daten.lauf;
      if (L && L.art === 'tag' && L.tag === tag) S.spiel.starte(L);
      else S.spiel.neu(9, T.tagesStufe(tag), 'tag', tag);
    };
    S.startseite = function () {
      if (S.spiel) { S.spiel.sichern(); S.spiel.stopp(); }
      S.speichere();
      T.Startseite(S);
    };

    /* Eigenes Foto: liegt in einer eigenen kleinen Ablage im Browser */
    var lager = T.FotoLager(key + '-bild');
    lager.lade(function (w) { if (w && w.bild) { S.foto = w.bild; S.palette = w.palette; S.welt(); } });
    S.waehleFoto = function (fertig) {
      function nimm(src) {
        if (!src) return;
        S.toast('🖼️ Bild wird geladen …');
        T.verkleinere(src, 1600, function (url, c) {
          if (!url) { S.toast('Das Bild ließ sich leider nicht öffnen. Probier ein anderes.'); return; }
          S.foto = url; S.palette = T.fotoPalette(c);
          lager.speichere({ bild: url, palette: S.palette });
          S.daten.set.welt = 'foto'; S.speichere(); S.welt();
          S.toast('🖼️ Dein Bild ist jetzt der Hintergrund – die Farben davor passen sich an.');
          if (fertig) fertig();
        });
      }
      if (opts.fotoWaehlen) {
        var r;
        try { r = opts.fotoWaehlen(function (src) { nimm(src); }); } catch (e) { r = false; }
        if (r !== false) return;
      }
      var inp = h('input', { type: 'file', accept: 'image/*', style: { display: 'none' } });
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0];
        inp.remove();
        if (!f) return;
        var u = URL.createObjectURL(f);
        nimm(u);
        setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
      });
      wurzel.appendChild(inp);
      inp.click();
    };
    S.fotoWeg = function () {
      lager.loesche();
      S.foto = null; S.palette = null;
      if (S.daten.set.welt === 'foto') S.daten.set.welt = 'standard';
      S.speichere(); S.welt();
    };
    S.fotoZurueck = function (f, p, w) {
      S.foto = f; S.palette = p;
      lager.speichere({ bild: f, palette: p });
      S.daten.set.welt = w; S.speichere(); S.welt();
    };

    S.spiel = T.Spiel(S);

    /* ↺ Spielstand zurücksetzen (gemeinsamer Baustein in startbild.js) */
    S.stand = window.SpielStand ? window.SpielStand.fuer({
      platz: wurzel, opts: opts, key: key,
      welt: { a: '#3f6fd8', b: '#1d2f66', c: '#cfe0ff', g: ['#ffffff', '#d7e4ff'], l: ['#6fb3ff', '#2a6fe0', '#173f8f'] },
      behalten: ['set', 'wahl', 'wechsel'], bleibt: 'deine Farben, dein eigenes Bild und alle Einstellungen',
      kurz: function () { return 'Gelöste Rätsel: ' + (S.daten.zahlen.spiele || 0); },
      weg: function () {
        var d = S.daten, SP = window.SpielStand, r = [], beste = Math.max(d.serie.beste || 0, S.serie());
        if (d.zahlen.spiele) r.push(['✅', 'Gelöste Rätsel: ' + d.zahlen.spiele]);
        if (SP.zaehle(d.tage)) r.push(['📅', 'Stempel im Kalender: ' + SP.zaehle(d.tage)]);
        if (beste > 1) r.push(['🔥', 'Tage am Stück: ' + beste]);
        if (SP.zaehle(d.abz)) r.push(['🏅', 'Abzeichen: ' + SP.zaehle(d.abz)]);
        if (d.zahlen.spiele) r.push(['⏱', 'Deine Bestzeiten']);
        if (angefangen()) r.push(['🧩', 'Dein angefangenes Rätsel']);
        return r;
      },
      leer: function () { var d = S.daten; return !d.zahlen.spiele && !window.SpielStand.zaehle(d.tage) && !angefangen(); }
    }) : null;
    function angefangen() {
      S.spiel.sichern();
      var d = S.daten, L = d.lauf;
      return !!(d.vorher || d.entwurf || (L && L.w && L.w !== L.r));
    }

    // ── Startbildschirm (12.12.2026): gemeinsamer Baukasten im Rechenpapier-Look
    var startBild = null;
    var BLOCK_SVG = '<svg viewBox="0 0 150 140" aria-hidden="true"><g transform="rotate(-5 75 62)"><rect x="27" y="17" width="96" height="94" rx="13" fill="#1d2f66"/><rect x="30" y="14" width="90" height="90" rx="11" fill="#fff" stroke="#1d2f66" stroke-width="3"/><path d="M60 16v86M90 16v86M32 44h86M32 74h86" stroke="#9fb6e6" stroke-width="2"/><text x="75" y="42" text-anchor="middle" font-family="SpielSchrift,Arial Black,sans-serif" font-size="19" fill="#2a5bd7">3</text><text x="46" y="71" text-anchor="middle" font-family="SpielSchrift,Arial Black,sans-serif" font-size="19" fill="#2a5bd7">7</text><text x="104" y="71" text-anchor="middle" font-family="SpielSchrift,Arial Black,sans-serif" font-size="19" fill="#2a5bd7">1</text><text x="46" y="100" text-anchor="middle" font-family="SpielSchrift,Arial Black,sans-serif" font-size="19" fill="#1d2f66">9</text><text x="104" y="100" text-anchor="middle" font-family="SpielSchrift,Arial Black,sans-serif" font-size="19" fill="#1d2f66">4</text><circle cx="46" cy="32" r="7.5" fill="#fff" stroke="#1d2f66" stroke-width="2.2"/><circle cx="47.5" cy="33" r="3.6" fill="#1d2f66"/><circle cx="48.6" cy="31.6" r="1.2" fill="#fff"/><circle cx="104" cy="32" r="7.5" fill="#fff" stroke="#1d2f66" stroke-width="2.2"/><circle cx="105.5" cy="33" r="3.6" fill="#1d2f66"/><circle cx="106.6" cy="31.6" r="1.2" fill="#fff"/><circle cx="66" cy="62" r="4" fill="#ff9db0" opacity=".75"/><circle cx="84" cy="62" r="4" fill="#ff9db0" opacity=".75"/><path d="M66 54q9 9 18 0" fill="#e2475d" stroke="#1d2f66" stroke-width="2.4" stroke-linejoin="round"/></g><g transform="translate(14 116)"><rect x="12" y="0" width="94" height="13" rx="2" fill="#ffc83a" stroke="#6b4a06" stroke-width="2"/><path d="M12 4.3h94M12 8.7h94" stroke="#e8a414" stroke-width="1.4"/><rect x="0" y="0" width="14" height="13" rx="3" fill="#ff8fa3" stroke="#6b4a06" stroke-width="2"/><rect x="10" y="-1" width="6" height="15" fill="#c9ced8" stroke="#6b4a06" stroke-width="1.6"/><path d="M106 0l16 6.5-16 6.5z" fill="#f3d6a8" stroke="#6b4a06" stroke-width="2" stroke-linejoin="round"/><path d="M117 4.4l5 2.1-5 2.1z" fill="#2b2b2b"/></g></svg>';
    function zeigeStartbild() {
      if (!window.SpielStartbild || opts.ohneStartbild || startBild) return;
      var d = S.daten, L = d.lauf, tag = T.heute(), geschafft = d.tage[tag], tagSt = T.stufe(T.tagesStufe(tag));
      var wahl = { n: d.wahl.n || 9, stufe: d.wahl.stufe || 'leicht' }, serie = S.serie();
      var pillen = [];
      if (serie) pillen.push({ sym: '🔥', wert: serie + (serie === 1 ? ' Tag' : ' Tage'), titel: 'So viele Tage hintereinander hast du das Sudoku des Tages gelöst' });
      pillen.push({ sym: '✅', wert: String(d.zahlen.spiele || 0), titel: 'Gelöste Rätsel' });
      var haupt;
      if (L) {
        var vorg = 0, voll = 0, w = L.w || L.r;
        for (var i = 0; i < L.r.length; i++) { if (L.r.charAt(i) !== '0') vorg++; if (w.charAt(i) !== '0') voll++; }
        var anteil = Math.max(0, Math.round(100 * (voll - vorg) / Math.max(1, L.r.length - vorg)));
        haupt = { text: 'Weiterspielen', unter: T.titelVon(L) + ' · ' + anteil + ' % geschafft', fn: function () { S.spiel.starte(L); } };
      } else if (!geschafft) {
        haupt = { text: 'Sudoku des Tages', unter: tagSt.emoji + ' ' + tagSt.name + ' · jeden Tag ein neues', fn: function () { S.tagSpielen(tag); } };
      } else {
        haupt = { text: 'Neues Rätsel', unter: wahl.n + '×' + wahl.n + ' · ' + T.stufe(wahl.stufe).emoji + ' ' + T.stufe(wahl.stufe).name, fn: function () { S.spiel.neu(wahl.n, wahl.stufe, 'frei'); } };
      }
      var kacheln = [];
      if (L && !geschafft) kacheln.push({ sym: '📅', text: 'Des Tages', unter: tagSt.emoji + ' ' + tagSt.name, fn: function () { S.tagSpielen(tag); }, farbe: ['#ffe97a', '#ffe97a', '#8a6a00'], titel: 'Das Sudoku des Tages – für alle das gleiche' });
      else kacheln.push({ sym: '🗓️', text: 'Kalender', unter: geschafft ? 'heute geschafft ⭐' : 'alle Tage', fn: function () { T.zeigeKalender(S); }, farbe: ['#ffe97a', '#ffe97a', '#8a6a00'], titel: 'Frühere Tages-Rätsel nachholen' });
      kacheln.push({ sym: '✳️', text: 'Neues Rätsel', unter: 'Größe & Stufe', fn: function () { var b = [].filter.call(wurzel.querySelectorAll('.sd-karte h2'), function (x) { return x.textContent.indexOf('🧩') >= 0; })[0];   /* am Zeichen erkennen – klappt in jeder Sprache */ if (b) b.scrollIntoView({ block: 'start' }); }, farbe: ['#ffb8c8', '#ffb8c8', '#a0213e'], titel: 'Größe und Schwierigkeit selbst aussuchen' });
      kacheln.push({ sym: '🎨', text: 'Farben', unter: 'oder eigenes Foto', fn: function () { T.zeigeFarben(S); }, farbe: ['#b2e2ff', '#b2e2ff', '#1d5a8f'], titel: 'Farbwelt oder eigenes Bild aussuchen' });
      kacheln.push({ sym: '📖', text: 'So geht\'s', unter: 'die Regeln', fn: function () { T.zeigeRegeln(S); }, farbe: ['#c4f0a8', '#c4f0a8', '#2f6b14'], titel: 'So spielt man Sudoku' });
      kacheln.push({ sym: '⚙️', text: 'Einstellungen', unter: 'Töne, Uhr, große Zahlen', fn: function () { T.zeigeEinstellungen(S); }, farbe: ['#e0d2ff', '#e0d2ff', '#4a2f8f'], titel: 'Töne, Uhr, große Zahlen – und ganz von vorn anfangen' });
      startBild = window.SpielStartbild.zeige(wurzel, {
        hintergrund: 'voll', z: 30, klasse: 'sb-sudoku', css: START_CSS,
        welt: { a: '#f6f1e3', b: '#1d2f66', c: '#cfe0ff', h: '#d7e4ff', g: ['#ffffff', '#d7e4ff'], l: ['#6fb3ff', '#2a6fe0', '#173f8f'] },
        titel: ['Sudoku'], titelGroesse: [76],
        figurHtml: BLOCK_SVG,
        unter: 'Jede Zahl nur einmal – in jeder Reihe, Spalte und jedem Kasten.',
        pillen: pillen,
        heim: opts.heim ? function () { S.speichere(); opts.heim(); } : null,
        haupt: haupt, kacheln: kacheln,
        beimZu: function () { startBild = null; }
      });
    }
    /* 12.12.: Zurück und 🏠 im Spiel führen zum Startbildschirm – dort weiterspielen oder etwas anderes wählen (sein Wunsch) */
    function startDa() { return !!window.SpielStartbild && !(opts && opts.ohneStartbild); }
    function zumStart() {
      if (startBild || !startDa()) return false;
      S.blattZu();
      if (S.ort !== 'start') S.startseite();   /* das Rätsel bleibt gespeichert – „Weiterspielen“ holt es zurück */
      S.speichere(); zeigeStartbild(); return !!startBild;
    }
    var START_CSS = '' +
      '@media (max-height:610px) and (orientation:portrait){.sb-sudoku .sb-unter{display:none}}' +   /* ganz kleine Handys: Platz für die Knöpfe */
      /* Rechenpapier mit rotem Rand */
      '.sb-sudoku.sb-voll .sb-grund{background:linear-gradient(90deg,rgba(0,0,0,0) 30px,rgba(226,71,93,.55) 30px,rgba(226,71,93,.55) 32px,rgba(0,0,0,0) 32px),' +
        'linear-gradient(rgba(70,110,200,.16) 1px,rgba(0,0,0,0) 1px) 0 0/22px 22px,linear-gradient(90deg,rgba(70,110,200,.16) 1px,rgba(0,0,0,0) 1px) 0 0/22px 22px,' +
        'radial-gradient(130% 80% at 50% 30%,#fffdf6 0%,#f6f0df 70%,#e9e0c8 100%)}' +
      '.sb-sudoku.sb-voll .sb-grund::after{content:none}' +
      '.sb-sudoku .sb-strahl{background:repeating-conic-gradient(rgba(60,110,220,.1) 0deg 9deg,rgba(60,110,220,0) 9deg 22.5deg)}' +
      '.sb-sudoku .sb-maskott::before{background:radial-gradient(circle at 50% 45%,rgba(255,255,255,.9),rgba(200,220,255,.5) 45%,rgba(200,220,255,0) 70%)}' +
      '.sb-sudoku .sb-logo{transform:rotate(-2deg)}' +
      '.sb-sudoku .sb-zl .sb-f{background-image:linear-gradient(#ffffff 35%,#d7e4ff)}' +
      '.sb-sudoku .sb-unter{color:#24345f;background:rgba(255,255,255,.78);border:1.5px dashed #9fb6e6;box-shadow:0 2px 6px rgba(29,47,102,.12)}' +
      '.sb-sudoku .sb-heim,.sb-sudoku .sb-pille{background:#1d2f66;border-color:#1d2f66;color:#fff}' +
      /* Klebezettel mit Klebestreifen */
      '.sb-sudoku .sb-kachel{background:linear-gradient(170deg,var(--k1) 0%,var(--k1) 82%,rgba(0,0,0,.06) 100%);border-radius:3px;color:var(--k3);box-shadow:2px 5px 10px rgba(60,50,20,.25),0 1px 0 rgba(0,0,0,.08);padding-top:12px}' +
      '.sb-sudoku .sb-kachel:active{box-shadow:1px 2px 4px rgba(60,50,20,.25)}' +
      '.sb-sudoku .sb-kachel::before{left:50%;right:auto;top:-5px;width:58px;height:15px;margin-left:-29px;border-radius:2px;background:rgba(255,255,255,.55);box-shadow:0 1px 2px rgba(0,0,0,.08);transform:rotate(-3deg)}' +
      '.sb-sudoku .sb-kachel:nth-child(1){transform:rotate(-1.6deg)}' +
      '.sb-sudoku .sb-kachel:nth-child(2){transform:rotate(1.3deg)}' +
      '.sb-sudoku .sb-kachel:nth-child(3){transform:rotate(.9deg)}' +
      '.sb-sudoku .sb-kachel:nth-child(4){transform:rotate(-1.1deg)}' +
      '.sb-sudoku .sb-kachel:nth-child(5){transform:rotate(.3deg)}' +
      '.sb-sudoku .sb-ks{background:rgba(255,255,255,.6);border-radius:50%}' +
      '.sb-sudoku .sb-kt b{color:var(--k3);text-shadow:none}' +
      '.sb-sudoku .sb-kt small{color:#4a4436;text-shadow:none;opacity:1}' +
      '.sb-sudoku .sb-figur svg{width:160px;height:149px}' +
      '.sb-sudoku .sb-maskott{width:160px;height:150px}' +
      '.sb-kurz.sb-sudoku .sb-figur svg{width:118px;height:110px}' +
      '.sb-kurz.sb-sudoku .sb-maskott{width:118px;height:112px}' +
      '.sb-quer.sb-sudoku .sb-figur svg{width:80px;height:75px}' +
      '.sb-quer.sb-sudoku .sb-maskott{width:84px;height:78px}';

    function back() {
      if (startBild) return false;   // Startbildschirm: die Seite darf gehen
      var tz = wurzel.querySelector('.sd-toast');
      if (S.blattEl) { S.blattZu(); return true; }
      if (S.zurueckFn && S.zurueckFn()) return true;
      if (S.ort !== 'start') { if (!zumStart()) S.startseite(); return true; }
      if (tz) tz.remove();
      return zumStart();
    }
    function groesse() {
      wurzel.classList.toggle('sd-breit-genug', wurzel.clientWidth >= 700);
      if (S.layoutFn) S.layoutFn();
    }
    function wegSpeichern() { if (S.spiel) S.spiel.sichern(); S.speichere(); }

    var lauscht = new AbortController();   // Lauscher an der Seite verschwinden mit dem Spiel
    document.addEventListener('keydown', function (e) {
      if (!wurzel.isConnected) return;
      var ziel = e.target && e.target.tagName;
      if (ziel === 'INPUT' || ziel === 'TEXTAREA') return;
      if (e.key === 'Escape') { if (back()) e.preventDefault(); return; }
      if (S.blattEl) return;
      if (S.tasteFn && S.tasteFn(e)) e.preventDefault();
    }, { signal: lauscht.signal });
    if (window.ResizeObserver) new ResizeObserver(function () { groesse(); }).observe(wurzel);
    else window.addEventListener('resize', groesse);
    document.addEventListener('visibilitychange', function () { if (document.hidden) wegSpeichern(); }, { signal: lauscht.signal });
    window.addEventListener('pagehide', wegSpeichern, { signal: lauscht.signal });

    S.mitStart = startDa(); S.zumStart = zumStart;
    T.Startseite(S);
    groesse();
    zeigeStartbild();

    return {
      back: back,
      zumStart: zumStart,
      stand: function () { return kurzText(); },
      weiter: function () { groesse(); },
      stop: function () { if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); } wegSpeichern(); tot = true; lauscht.abort(); if (S.spiel) S.spiel.stopp(); }
    };
  }
};
if (window.SpielStand) window.SudokuSpiel.start = window.SpielStand.huelle(window.SudokuSpiel.start);   /* kann an Ort und Stelle neu anfangen */
})(window.SudokuTeile = window.SudokuTeile || {});
