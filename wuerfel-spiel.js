// Spiele-Ecke – Würfel-Wirtshaus: Fünferpasch gegen die Stammgäste, Mäxchen zum Bluffen und die Mäxchen-Runde zum
// Handy-Weitergeben mit Aufgaben-Karten. Becher schütteln, edle 3D-Würfel, eigene Fotos auf den Würfeln, Wirtshaus-Reise.
// 3D-Bild mit three.js (eigene Datei loch-three.js). Alles bleibt auf dem Gerät (Eintrag „spiele-ecke-wuerfel“ im Speicher), nichts geht ins Internet.
/* 🎲 Würfel-Wirtshaus – Teil 1: der Kern
   Regeln, Punkte und Computer-Gegner für „Fünferpasch“ (5 Würfel, 3 Würfe, Punktezettel) und „Mäxchen“
   (2 Würfel unterm Becher, Ansagen, Bluffen, Aufdecken). Ohne Bild und Ton – gut zu prüfen (sim.html).
   Fair: Alle – Mensch wie Computer – würfeln mit demselben Zufall. Die Gegner sind nur durch ihre Entscheidungen
   gut oder schlecht, sie sehen nie fremde Würfel unterm Becher. */
(function () {
'use strict';
var W = window.Wuerfel = window.Wuerfel || {};
var K = W.kern = {};

/* ───── Zufall ───── */
K.zufall = function (seed) {
  var a = (seed >>> 0) || 1;
  return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
};
K.w6 = function (R) { return 1 + Math.floor((R || Math.random)() * 6); };
K.tagSamen = function (d) { d = d || new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

/* ═══════════════ Fünferpasch ═══════════════ */
K.OBEN = ['e1', 'e2', 'e3', 'e4', 'e5', 'e6'];
K.UNTEN = ['drei', 'vier', 'full', 'klein', 'gross', 'fuenf', 'chance'];
K.FELDER = K.OBEN.concat(K.UNTEN);
K.BONUS_AB = 63; K.BONUS = 35; K.EXTRA = 50;

function zaehle(w) { var c = [0, 0, 0, 0, 0, 0, 0]; for (var i = 0; i < w.length; i++) c[w[i]]++; return c; }
function summe(w) { var s = 0; for (var i = 0; i < w.length; i++) s += w[i]; return s; }
function lauf(c) { var b = 0, l = 0; for (var f = 1; f <= 6; f++) { l = c[f] ? l + 1 : 0; if (l > b) b = l; } return b; }
function maxZahl(c) { var m = 0; for (var f = 1; f <= 6; f++) if (c[f] > m) m = c[f]; return m; }
K.zaehle = zaehle; K.summe = summe;

/* Hausregel „Extra-Pasch“: Jeder weitere Fünferpasch bringt +50 und zählt als Joker (Full House, Straßen voll),
   sobald das Fünferpasch-Feld schon mit 50 belegt ist. */
K.istJoker = function (w, z, regeln) {
  if (!regeln || !regeln.extra || !z || z.fuenf !== 50) return false;
  return maxZahl(zaehle(w)) === 5;
};
K.punkte = function (feld, w, z, regeln) {
  var c = zaehle(w), s = summe(w), m = maxZahl(c), j = K.istJoker(w, z, regeln), l;
  switch (feld) {
    case 'e1': return c[1]; case 'e2': return c[2] * 2; case 'e3': return c[3] * 3;
    case 'e4': return c[4] * 4; case 'e5': return c[5] * 5; case 'e6': return c[6] * 6;
    case 'drei': return m >= 3 ? s : 0;
    case 'vier': return m >= 4 ? s : 0;
    case 'full': return (c.indexOf(3) > 0 && c.indexOf(2) > 0) || j ? 25 : 0;
    case 'klein': l = lauf(c); return l >= 4 || j ? 30 : 0;
    case 'gross': l = lauf(c); return l >= 5 || j ? 40 : 0;
    case 'fuenf': return m === 5 ? 50 : 0;
    case 'chance': return s;
  }
  return 0;
};
K.obenSumme = function (z) { var s = 0; for (var i = 0; i < 6; i++) if (z[K.OBEN[i]] != null) s += z[K.OBEN[i]]; return s; };
K.untenSumme = function (z) { var s = 0; for (var i = 0; i < 7; i++) if (z[K.UNTEN[i]] != null) s += z[K.UNTEN[i]]; return s; };
K.bonus = function (z) { return K.obenSumme(z) >= K.BONUS_AB ? K.BONUS : 0; };
K.gesamt = function (z) { return K.obenSumme(z) + K.bonus(z) + K.untenSumme(z) + (z.x || 0) * K.EXTRA; };
K.offen = function (z) { return K.FELDER.filter(function (f) { return z[f] == null; }); };
K.voll = function (z) { return K.offen(z).length === 0; };
/* Feld eintragen (gibt die Punkte zurück); ein Joker-Fünferpasch bringt zusätzlich +50 */
K.eintragen = function (z, feld, w, regeln) {
  var p = K.punkte(feld, w, z, regeln);
  if (K.istJoker(w, z, regeln)) z.x = (z.x || 0) + 1;
  z[feld] = p;
  return p;
};
/* Kann der obere Bonus noch klappen? */
K.bonusMoeglich = function (z) {
  var s = K.obenSumme(z);
  if (s >= K.BONUS_AB) return true;
  for (var i = 0; i < 6; i++) if (z[K.OBEN[i]] == null) s += (i + 1) * 5;
  return s >= K.BONUS_AB;
};

/* ───── Würfel-Mengen: alle sortierten Würfe von k Würfeln mit Wahrscheinlichkeit ───── */
var WURF = [];
(function () {
  for (var k = 0; k <= 5; k++) {
    var tot = Math.pow(6, k), map = {}, liste = [], n, i, key;
    for (n = 0; n < tot; n++) {
      var x = n, a = [];
      for (i = 0; i < k; i++) { a.push(x % 6 + 1); x = Math.floor(x / 6); }
      a.sort(); key = a.join('');
      map[key] = (map[key] || 0) + 1;
    }
    for (key in map) liste.push({ a: key ? key.split('').map(Number) : [], p: map[key] / tot });
    WURF[k] = liste;
  }
})();
function code(a) { var c = 0; for (var i = 0; i < a.length; i++) c = c * 7 + a[i]; return c; }
function mische(a, b) {
  var r = [], i = 0, j = 0;
  while (i < a.length || j < b.length) { if (j >= b.length || (i < a.length && a[i] <= b[j])) r.push(a[i++]); else r.push(b[j++]); }
  return r;
}
function teilmengen(a) {
  var gesehen = {}, out = [];
  for (var m = 0; m < 32; m++) {
    var t = [];
    for (var i = 0; i < 5; i++) if (m & (1 << i)) t.push(a[i]);
    var c = code(t) + t.length * 100000;
    if (!gesehen[c]) { gesehen[c] = 1; out.push(t); }
  }
  return out;
}

/* Was ein Feld im Schnitt bringt, wenn man es offen lässt (bei guter Spielweise) – so viel „kostet“ es, ein Feld jetzt zu belegen */
var PAR = { e1: 2.1, e2: 5.3, e3: 8.6, e4: 12.2, e5: 15.7, e6: 19.2, drei: 21.7, vier: 13.1, full: 22.6, klein: 29.5, gross: 32.7, fuenf: 16.9, chance: 22.0 };

/* Spielweisen der Computer-Gegner.
   tiefe: wie weit sie vorausdenken (2 = beide restlichen Würfe, 1 = nur den nächsten);
   rausch: wie sehr ihr Bauchgefühl die Rechnung verwackelt; fehler: wie oft sie etwas Zweitbestes nehmen;
   par: wie stark sie an später denken; bw: wie wichtig ihnen der obere Bonus ist; plus: Lieblingsfelder (Extra-Lust) */
K.STIL = {
  fuchs: { tiefe: 2, rausch: 0, fehler: 0, par: 1, bw: 0.55 },
  normal: { tiefe: 2, rausch: 2.2, fehler: 0.05, par: 0.9, bw: 0.45 },
  gemuetlich: { tiefe: 1, rausch: 4.5, fehler: 0.14, par: 0.65, bw: 0.3 }
};
K.stil = function (stufe, art) {
  var b = K.STIL[stufe] || K.STIL.normal, s = {};
  for (var k in b) s[k] = b[k];
  s.plus = {};
  if (art === 'zocker') { s.plus = { fuenf: 9, gross: 4 }; s.par *= 0.95; }
  else if (art === 'vorsicht') { s.par *= 0.8; s.plus = { chance: 1.5, drei: 1.5 }; }
  else if (art === 'sammler') { s.bw += 0.2; }
  return s;
};

function Ki(z, regeln, stil, R) {
  this.z = z; this.regeln = regeln || {}; this.st = stil || K.STIL.fuchs; this.R = R || Math.random;
  this.offen = K.offen(z);
  this.oben = K.obenSumme(z);
  this.bonusOffen = this.oben < K.BONUS_AB && K.bonusMoeglich(z);
  this.lam = this.offen.length > 1 ? 1 : 0;
  this.mV = [new Float64Array(16807).fill(NaN), new Float64Array(16807).fill(NaN), new Float64Array(16807).fill(NaN)];
  this.mE = [null, new Float64Array(16807).fill(NaN), new Float64Array(16807).fill(NaN)];
}
/* Wie gut wäre es, diesen (fertigen) Wurf in dieses Feld zu schreiben? */
Ki.prototype.wert = function (feld, w) {
  var st = this.st, s = K.punkte(feld, w, this.z, this.regeln), v = s;
  if (K.istJoker(w, this.z, this.regeln)) v += K.EXTRA;
  v -= PAR[feld] * st.par * this.lam;
  if (s > 0 && st.plus[feld]) v += st.plus[feld];
  if (feld.charAt(0) === 'e' && this.bonusOffen) {
    var f = +feld.charAt(1);
    v += (s - 3 * f) * st.bw;
    if (this.oben + s >= K.BONUS_AB) v += K.BONUS * 0.45;
  }
  return v;
};
Ki.prototype.V = function (r, a) {
  var c = code(a), m = this.mV[r];
  if (m[c] === m[c]) return m[c];
  var best = -1e9, i, v;
  if (r === 0) { for (i = 0; i < this.offen.length; i++) { v = this.wert(this.offen[i], a); if (v > best) best = v; } }
  else { var t = teilmengen(a); for (i = 0; i < t.length; i++) { v = this.E(r, t[i]); if (v > best) best = v; } }
  m[c] = best; return best;
};
/* erwarteter Wert, wenn man „behalten“ liegen lässt und den Rest würfelt (r = Würfe, die noch übrig sind, inklusive diesem) */
Ki.prototype.E = function (r, behalten) {
  var c = code(behalten), m = this.mE[r];
  if (m[c] === m[c]) return m[c];
  var k = 5 - behalten.length, e = 0;
  if (k === 0) e = this.V(r - 1, behalten);
  else { var l = WURF[k]; for (var i = 0; i < l.length; i++) e += l[i].p * this.V(r - 1, mische(behalten, l[i].a)); }
  m[c] = e; return e;
};
/* aus einer Liste von Möglichkeiten mit Werten eine wählen – mit Bauchgefühl (rausch) und kleinen Fehlern */
Ki.prototype.waehle = function (opt) {
  var st = this.st, R = this.R, i;
  opt.forEach(function (o) { o.g = o.v + (st.rausch ? (R() + R() - 1) * st.rausch : 0); });
  opt.sort(function (a, b) { return b.g - a.g; });
  if (st.fehler && opt.length > 1 && R() < st.fehler) { i = 1 + Math.floor(R() * Math.min(3, opt.length - 1)); return opt[i]; }
  return opt[0];
};

/* Welche Würfel behalten? w = 5 Würfel (wie sie liegen), wuerfe = wie viele Würfe noch übrig sind (1 oder 2).
   Gibt { halten: [true/false ×5], alle: true wenn nicht mehr gewürfelt werden soll } */
K.kiBehalten = function (w, wuerfe, z, regeln, stil, R) {
  var ki = new Ki(z, regeln, stil, R), a = w.slice().sort(), r = Math.min(wuerfe, ki.st.tiefe);
  var opt = teilmengen(a).map(function (t) { return { t: t, v: ki.E(r, t) }; });
  var wahl = ki.waehle(opt).t;
  var halten = [false, false, false, false, false], rest = wahl.slice();
  for (var i = 0; i < 5; i++) { var j = rest.indexOf(w[i]); if (j >= 0) { halten[i] = true; rest.splice(j, 1); } }
  return { halten: halten, alle: wahl.length === 5 };
};
/* In welches Feld schreiben? */
K.kiFeld = function (w, z, regeln, stil, R) {
  var ki = new Ki(z, regeln, stil, R);
  var opt = ki.offen.map(function (f) { return { f: f, v: ki.wert(f, w) }; });
  return ki.waehle(opt).f;
};
/* 💡 Tipp für den Menschen: beste Wahl ohne Bauchgefühl */
K.tipp = function (w, wuerfe, z, regeln) {
  var st = K.stil('fuchs');
  if (wuerfe > 0) {
    var b = K.kiBehalten(w, wuerfe, z, regeln, st, Math.random);
    if (!b.alle) return { art: 'halten', halten: b.halten };
  }
  return { art: 'feld', feld: K.kiFeld(w, z, regeln, st, Math.random) };
};

/* Ein ganzer Zug eines Gegners, ohne Bild (für Simulationen). wurf(R) liefert einen Würfel. */
K.simZug = function (z, regeln, stil, R) {
  var w = [], i, wuerfe = (regeln && regeln.wuerfe) || 3;
  for (i = 0; i < 5; i++) w.push(K.w6(R));
  for (var n = 1; n < wuerfe; n++) {
    var b = K.kiBehalten(w, wuerfe - n, z, regeln, stil, R);
    if (b.alle) break;
    for (i = 0; i < 5; i++) if (!b.halten[i]) w[i] = K.w6(R);
  }
  var f = K.kiFeld(w, z, regeln, stil, R);
  K.eintragen(z, f, w, regeln);
  return f;
};
K.simPartie = function (stil, regeln, R) {
  var z = {};
  while (!K.voll(z)) K.simZug(z, regeln, stil, R);
  return K.gesamt(z);
};

/* ═══════════════ Mäxchen ═══════════════ */
/* Rangfolge von klein nach groß: 31 … 65, dann die Päsche 11 … 66, ganz oben 21 = Mäxchen */
K.MX = [31, 32, 41, 42, 43, 51, 52, 53, 54, 61, 62, 63, 64, 65, 11, 22, 33, 44, 55, 66, 21];
K.MX_MAEX = 20;                                   /* Rang des Mäxchens */
K.mxCode = function (a, b) { var h = Math.max(a, b), l = Math.min(a, b); if (h === 2 && l === 1) return 21; if (h === l) return h * 11; return h * 10 + l; };
K.mxRang = function (c) { return K.MX.indexOf(c); };
K.mxPasch = function (c) { return c !== 21 && c % 11 === 0; };
K.mxP = K.MX.map(function (c) { return K.mxPasch(c) ? 1 / 36 : 2 / 36; });
K.mxAb = (function () { var a = [], s = 0; for (var r = K.MX.length - 1; r >= 0; r--) { s += K.mxP[r]; a[r] = s; } a[K.MX.length] = 0; return a; })();
K.mxWurf = function (R) { var a = K.w6(R), b = K.w6(R); return { a: a, b: b, c: K.mxCode(a, b), r: K.mxRang(K.mxCode(a, b)) }; };

/* Figuren-Eigenschaften fürs Mäxchen: mut = wie weit sie beim Lügen springen und wie gern sie bluffen,
   zweifel = wie misstrauisch sie sind, gedaechtnis = wie sehr sie sich merken, wer schon gelogen hat. */
/* Wie wahrscheinlich ein Lügner (der höher als Rang rv ansagen muss) genau Rang rc sagt */
/* Mäxchen wird nie angesagt (es geht sofort auf) – also höchstens bis zum 6er-Pasch (Rang MX_MAEX - 1) */
K.MX_TOP = K.MX_MAEX - 1;
function luegeWahl(rv, rc, mut) {
  var basis = 0.32 + 0.36 * (mut == null ? 0.5 : mut), s = 0, x = 0, r;
  for (r = rv + 1; r <= K.MX_TOP; r++) { var g = Math.pow(basis, r - rv - 1); s += g; if (r === rc) x = g; }
  return s ? x / s : 0;
}
K.mxLuegeRang = function (rv, mut, R) {
  var basis = 0.32 + 0.36 * (mut == null ? 0.5 : mut), s = 0, r, gs = [];
  for (r = rv + 1; r <= K.MX_TOP; r++) { var g = Math.pow(basis, r - rv - 1); gs.push(g); s += g; }
  var x = R() * s;
  for (r = 0; r < gs.length; r++) { x -= gs[r]; if (x <= 0) return rv + 1 + r; }
  return K.MX_TOP;
};
/* Was sagt ein Gegner an? echt = sein Wurf (Rang), rv = Rang der letzten Ansage (-1 = er beginnt).
   Gibt MX_MAEX zurück = Mäxchen, sofort aufdecken; -1 = über den 6er-Pasch kommt er nicht (verloren). */
K.kiAnsage = function (echt, rv, fig, R) {
  fig = fig || {};
  var mut = fig.mut == null ? 0.5 : fig.mut;
  if (echt === K.MX_MAEX) return K.MX_MAEX;
  if (rv >= K.MX_TOP) return -1;
  if (rv < 0) {
    /* Anfang: ein mieser Wurf wird gern etwas aufgehübscht */
    if (echt <= 2 && R() < 0.35 + mut * 0.5) return Math.min(9, 3 + Math.floor(R() * (3 + mut * 5)));
    return echt;
  }
  if (echt > rv) {
    /* ehrlich reicht – selten stapelt ein Mutiger trotzdem höher, um den Nächsten zu ärgern */
    if (echt < K.MX_TOP && R() < mut * 0.08) return echt + 1;
    return echt;
  }
  return K.mxLuegeRang(rv, mut, R);
};
/* Glaubt ein Gegner die Ansage rc (die letzte davor war rv)? ruf = Misstrauen gegen den Ansager (1 = neutral, höher = schon beim Lügen erwischt).
   regeln.doppelt: Wer ein echtes Mäxchen anzweifelt, verliert doppelt. Gibt true = glauben, false = aufdecken. */
K.mxWahrWahrsch = function (rc, rv, ruf) {
  var pEhrlich = K.mxP[rc], pLueg;
  if (rv < 0) pLueg = (1 - K.mxAb[3]) * 0.55 * (rc >= 3 && rc <= 9 ? 1 / 7 : 0);
  /* Flunkerer sagen oft knapp höher an – manche springen aber frech weit (Menschen erst recht): halb/halb gemischt */
  else pLueg = (1 - K.mxAb[rv + 1]) * (0.5 * luegeWahl(rv, rc, 0.5) + 0.5 / Math.max(1, K.MX_TOP - rv));
  pLueg *= (ruf || 1);
  return pEhrlich / (pEhrlich + pLueg);
};
K.kiGlaubt = function (rc, rv, fig, ruf, regeln, R) {
  fig = fig || {};
  var t = K.mxWahrWahrsch(rc, rv, ruf);
  var zweifel = fig.zweifel == null ? 0.5 : fig.zweifel;
  var kostenZweifel = t;
  var kostenGlauben;
  if (rc >= K.MX_TOP) kostenGlauben = 1 - K.mxP[K.MX_MAEX];   /* über den 6er-Pasch rettet nur ein echtes Mäxchen */
  else {
    /* wer glaubt, muss selbst höher kommen – je höher die Ansage schon ist, desto eher fliegt die eigene Flunkerei auf */
    var s = K.mxAb[rc + 1], q = rc / K.MX_MAEX, erwischt = 0.35 + 0.6 * q * q;
    kostenGlauben = (1 - s) * erwischt + s * 0.04;
  }
  kostenZweifel *= 1.15 - 0.3 * zweifel;
  var rausch = (R() + R() - 1) * (fig.rausch == null ? 0.2 : fig.rausch);   /* Bauchgefühl: knappe Fälle gehen mal so, mal so – wer weiß … */
  return kostenZweifel + rausch > kostenGlauben;
};
/* Kneipen-Regel „Wer Mäxchen hat, bestimmt“: ein Gegner zeigt auf den, der am meisten Bierdeckel übrig hat (bei Gleichstand: Zufall) */
K.kiOpfer = function (spieler, ich, R) {
  var beste = [], m = -1;
  spieler.forEach(function (p, i) { if (i === ich || p.raus) return; if (p.leben > m) { m = p.leben; beste = [i]; } else if (p.leben === m) beste.push(i); });
  return beste.length ? beste[Math.floor(R() * beste.length)] : -1;
};
/* Simulation ohne Bild: n Partien Mäxchen nur mit Gegnern – wer wie oft gewinnt (zum Ausbalancieren).
   regeln.alle: bei Mäxchen verlieren alle anderen, sonst bestimmt der Mäxchen-Würfler einen. */
K.mxSim = function (figs, n, leben, regeln, R) {
  R = R || Math.random;
  var siege = figs.map(function () { return 0; }), runden = 0, aufgedeckt = 0, luegen = 0, maex = 0, nichtDrueber = 0;
  function weiter(sp, i) { do { i = (i + 1) % sp.length; } while (sp[i].raus); return i; }
  for (var spiel = 0; spiel < n; spiel++) {
    var sp = figs.map(function (f) { return { f: f, leben: leben || 3, raus: false, ruf: 1 }; });
    var dran = Math.floor(R() * sp.length), lebend = sp.length;
    while (lebend > 1) {
      runden++;
      var rv = -1, echt = -1, ansager = -1, vorRv = -1, guard = 0, verl = null, beginn = -1;
      while (guard++ < 60 && !verl) {
        var p = sp[dran];
        if (ansager >= 0 && !K.kiGlaubt(rv, vorRv, p.f, sp[ansager].ruf, regeln, R)) {
          aufgedeckt++;
          var wahr = echt >= rv;
          if (!wahr) { luegen++; sp[ansager].ruf = Math.min(2.5, sp[ansager].ruf + 0.25); } else sp[ansager].ruf = Math.max(0.6, sp[ansager].ruf - 0.1);
          verl = [wahr ? dran : ansager];
          break;
        }
        var w = K.mxWurf(R), an = K.kiAnsage(w.r, rv, p.f, R);
        if (an === K.MX_MAEX) {
          maex++;
          if (regeln && regeln.alle) { verl = []; sp.forEach(function (q, i) { if (i !== dran && !q.raus) verl.push(i); }); beginn = weiter(sp, dran); }
          else verl = [K.kiOpfer(sp, dran, R)];
        } else if (an < 0) { nichtDrueber++; verl = [dran]; }
        else { vorRv = rv; echt = w.r; rv = an; ansager = dran; dran = weiter(sp, dran); }
      }
      if (!verl) continue;
      verl.forEach(function (i) { sp[i].leben -= 1; if (sp[i].leben <= 0 && !sp[i].raus) { sp[i].raus = true; lebend--; } });
      dran = beginn >= 0 ? beginn : verl[0];
      if (sp[dran].raus && lebend > 0) dran = weiter(sp, dran);
    }
    sp.forEach(function (p, i) { if (!p.raus) siege[i]++; });
  }
  return { siege: siege, quote: siege.map(function (s) { return Math.round(s * 1000 / n) / 10; }), runden: runden, luegenErwischt: luegen, aufgedeckt: aufgedeckt, maexchen: maex, nichtDrueber: nichtDrueber };
};
})();
/* 🎲 Würfel-Wirtshaus – Teil 2: die Wurf-Physik
   Echte Würfel: Sie fliegen aus der Hand, prallen auf den Filz, kullern, stoßen an die Bande und aneinander und
   bleiben liegen, wo die Physik sie hinlegt. Der Wurf wird VOR dem Zeigen in einem Rutsch durchgerechnet (dauert nur
   ein paar Millisekunden) und dann abgespielt. Welche Zahl oben liegt, bestimmt der faire Zufall des Spiels – die
   Physik dreht nur das Würfel-Bild so, dass am Ende genau diese Seite oben ist. So bleibt alles fair und prüfbar,
   und kein Würfel bleibt schief an der Bande hängen (dann wird einfach anders geworfen). */
(function () {
'use strict';
var W = window.Wuerfel = window.Wuerfel || {};
var P = W.physik = {};

/* ───── kleine Rechenhilfen: Vektoren [x,y,z], Drehungen [x,y,z,w] wie in three.js ───── */
function qmul(a, b) {
  return [a[0] * b[3] + a[3] * b[0] + a[1] * b[2] - a[2] * b[1], a[1] * b[3] + a[3] * b[1] + a[2] * b[0] - a[0] * b[2],
          a[2] * b[3] + a[3] * b[2] + a[0] * b[1] - a[1] * b[0], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
}
function qrot(q, v) {
  var x = v[0], y = v[1], z = v[2], qx = q[0], qy = q[1], qz = q[2], qw = q[3];
  var ix = qw * x + qy * z - qz * y, iy = qw * y + qz * x - qx * z, iz = qw * z + qx * y - qy * x, iw = -qx * x - qy * y - qz * z;
  return [ix * qw - iw * qx - iy * qz + iz * qy, iy * qw - iw * qy - iz * qx + ix * qz, iz * qw - iw * qz - ix * qy + iy * qx];
}
function qinv(q) { return [-q[0], -q[1], -q[2], q[3]]; }
function qnorm(q) { var l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]) || 1; q[0] /= l; q[1] /= l; q[2] /= l; q[3] /= l; return q; }
function qachse(ax, w) { var s = Math.sin(w / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(w / 2)]; }
function kreuz(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function punkt(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function laenge(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); }
function qslerp(a, b, t) {
  var c = punkt4(a, b), bb = b;
  if (c < 0) { c = -c; bb = [-b[0], -b[1], -b[2], -b[3]]; }
  if (c > 0.9995) return qnorm([a[0] + (bb[0] - a[0]) * t, a[1] + (bb[1] - a[1]) * t, a[2] + (bb[2] - a[2]) * t, a[3] + (bb[3] - a[3]) * t]);
  var th = Math.acos(c), s = Math.sin(th), wa = Math.sin((1 - t) * th) / s, wb = Math.sin(t * th) / s;
  return [a[0] * wa + bb[0] * wb, a[1] * wa + bb[1] * wb, a[2] * wa + bb[2] * wb, a[3] * wa + bb[3] * wb];
}
function punkt4(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; }
P.qmul = qmul; P.qrot = qrot; P.qinv = qinv; P.qslerp = qslerp; P.qachse = qachse;

/* ───── der Würfel: Kantenlänge 1, Seiten im Würfel-Inneren (wie beim echten Würfel: gegenüber zusammen 7) ───── */
var H = 0.5;
P.SEITEN = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, 0, -1], [-1, 0, 0], [0, -1, 0]];   /* Seite mit 1, 2, 3, 4, 5, 6 */
var ECKEN = [];
(function () { var e = H * 0.96; [-1, 1].forEach(function (x) { [-1, 1].forEach(function (y) { [-1, 1].forEach(function (z) { ECKEN.push([x * e, y * e, z * e]); }); }); }); })();
/* alle 24 Drehungen, die einen Würfel wieder auf einen Würfel legen */
var DREH24 = [];
(function () {
  var basis = [[0, 0, 0, 1]], ax = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], i, j, k, gesehen = [];
  function schon(q) { for (var n = 0; n < gesehen.length; n++) if (Math.abs(punkt4(gesehen[n], q)) > 0.999) return true; return false; }
  var liste = [[0, 0, 0, 1]];
  for (i = 0; i < 3; i++) for (j = 1; j < 4; j++) liste.push(qachse(ax[i], j * Math.PI / 2));
  for (i = 0; i < liste.length; i++) for (j = 0; j < liste.length; j++) for (k = 0; k < liste.length; k++) {
    var q = qnorm(qmul(qmul(liste[i], liste[j]), liste[k]));
    if (!schon(q)) gesehen.push(q);
  }
  DREH24 = gesehen; void basis;
})();
P.DREH24 = DREH24;
function naechsteSeite(v) {   /* welche Würfel-Achse (im Würfel) zeigt am meisten in Richtung v? */
  var best = 0, bw = -2;
  for (var i = 0; i < 6; i++) { var d = punkt(P.SEITEN[i], v); if (d > bw) { bw = d; best = i; } }
  return best;
}
P.obenSeite = function (q) { return naechsteSeite(qrot(qinv(q), [0, 1, 0])); };
/* Bild-Drehung M, damit nach der Wurf-Drehung q die Zahl „wert“ oben liegt (zufällig eine der vier passenden) */
P.bildDrehung = function (q, wert, R) {
  var oben = P.SEITEN[P.obenSeite(q)], soll = P.SEITEN[wert - 1], passt = [];
  for (var i = 0; i < 24; i++) { var v = qrot(DREH24[i], soll); if (punkt(v, oben) > 0.99) passt.push(DREH24[i]); }
  return passt[Math.floor((R || Math.random)() * passt.length)] || [0, 0, 0, 1];
};
/* eine Drehung, bei der „wert“ oben liegt, um die Hochachse gedreht (zum Hinlegen ohne Wurf) */
P.liegend = function (wert, gier) {
  var soll = P.SEITEN[wert - 1], q = [0, 0, 0, 1];
  for (var i = 0; i < 24; i++) if (punkt(qrot(DREH24[i], soll), [0, 1, 0]) > 0.99) { q = DREH24[i]; break; }
  return qnorm(qmul(qachse([0, 1, 0], gier || 0), q));
};

/* ───── die Rechnung ─────
   opt: { n: Zahl der Würfel, rand: Radius der runden Bande, start: [[x,y,z]…] oder null, ziel: [x,z] (wohin geworfen wird),
          von: [x,z] (woher), kraft: 1, R: Zufall }
   Ergebnis: { bilder: Float32Array (je Bild und Würfel x,y,z,qx,qy,qz,qw), zahl: Bilder, dt: Sekunden je Bild, ende: [{p,q}] } */
var G = -42, DT = 1 / 240, AUFNAHME = 4, MAXZEIT = 4.2;
var E_BODEN = 0.32, E_BANDE = 0.5, E_WUERFEL = 0.38, REIB = 0.55, INV_I = 6;
function Koerper(p, v, q, w) { this.p = p; this.v = v; this.q = q; this.w = w; this.ruhe = 0; }
Koerper.prototype.stoss = function (r, j) {   /* Stoß j am Punkt r (relativ zur Mitte) */
  this.v[0] += j[0]; this.v[1] += j[1]; this.v[2] += j[2];
  var t = kreuz(r, j); this.w[0] += t[0] * INV_I; this.w[1] += t[1] * INV_I; this.w[2] += t[2] * INV_I;
};
Koerper.prototype.geschw = function (r) { var x = kreuz(this.w, r); return [this.v[0] + x[0], this.v[1] + x[1], this.v[2] + x[2]]; };
/* Kontakt mit einer festen Fläche (Normale n zeigt in den freien Raum) am Punkt c, Eindringtiefe pen */
function wandKontakt(k, c, n, pen, e) {
  var r = [c[0] - k.p[0], c[1] - k.p[1], c[2] - k.p[2]], vp = k.geschw(r), vn = punkt(vp, n);
  if (vn < 0) {
    var rn = kreuz(r, n), kn = 1 + INV_I * punkt(rn, rn), ee = vn > -1.2 ? 0 : e;
    var j = -(1 + ee) * vn / kn;
    k.stoss(r, [n[0] * j, n[1] * j, n[2] * j]);
    /* Reibung (der Filz bremst Rutschen und bringt die Würfel ins Kullern) */
    vp = k.geschw(r); vn = punkt(vp, n);
    var vt = [vp[0] - n[0] * vn, vp[1] - n[1] * vn, vp[2] - n[2] * vn], lt = laenge(vt);
    if (lt > 1e-6) {
      var t = [vt[0] / lt, vt[1] / lt, vt[2] / lt], rt = kreuz(r, t), kt = 1 + INV_I * punkt(rt, rt);
      var jt = Math.min(lt / kt, REIB * j);
      k.stoss(r, [-t[0] * jt, -t[1] * jt, -t[2] * jt]);
    }
  }
  return pen;
}
function wuerfelKontakt(a, b, c, n, pen) {
  var ra = [c[0] - a.p[0], c[1] - a.p[1], c[2] - a.p[2]], rb = [c[0] - b.p[0], c[1] - b.p[1], c[2] - b.p[2]];
  var va = a.geschw(ra), vb = b.geschw(rb), vr = [va[0] - vb[0], va[1] - vb[1], va[2] - vb[2]], vn = punkt(vr, n);
  if (vn < 0) {
    var x = kreuz(ra, n), y = kreuz(rb, n), kn = 2 + INV_I * (punkt(x, x) + punkt(y, y));
    var j = -(1 + (vn > -1 ? 0 : E_WUERFEL)) * vn / kn, J = [n[0] * j, n[1] * j, n[2] * j];
    a.stoss(ra, J); b.stoss(rb, [-J[0], -J[1], -J[2]]);
    /* etwas Reibung zwischen den Würfeln */
    va = a.geschw(ra); vb = b.geschw(rb); vr = [va[0] - vb[0], va[1] - vb[1], va[2] - vb[2]]; vn = punkt(vr, n);
    var vt = [vr[0] - n[0] * vn, vr[1] - n[1] * vn, vr[2] - n[2] * vn], lt = laenge(vt);
    if (lt > 1e-6) { var jt = Math.min(lt / 6, 0.3 * j), t = [vt[0] / lt * jt, vt[1] / lt * jt, vt[2] / lt * jt]; a.stoss(ra, [-t[0], -t[1], -t[2]]); b.stoss(rb, t); }
  }
  var s = pen * 0.5;
  a.p[0] += n[0] * s; a.p[1] += n[1] * s; a.p[2] += n[2] * s;
  b.p[0] -= n[0] * s; b.p[1] -= n[1] * s; b.p[2] -= n[2] * s;
}
function schritt(ks, rand) {
  var i, j, e, k;
  for (i = 0; i < ks.length; i++) {
    k = ks[i];
    k.v[1] += G * DT;
    k.p[0] += k.v[0] * DT; k.p[1] += k.v[1] * DT; k.p[2] += k.v[2] * DT;
    var w = k.w, dq = qmul([w[0], w[1], w[2], 0], k.q);
    k.q[0] += dq[0] * 0.5 * DT; k.q[1] += dq[1] * 0.5 * DT; k.q[2] += dq[2] * 0.5 * DT; k.q[3] += dq[3] * 0.5 * DT; qnorm(k.q);
    /* Luft und Filz bremsen */
    var lv = 1 - 0.25 * DT, lw = 1 - 0.6 * DT;
    k.v[0] *= lv; k.v[1] *= lv; k.v[2] *= lv; k.w[0] *= lw; k.w[1] *= lw; k.w[2] *= lw;
  }
  for (var it = 0; it < 3; it++) {
    for (i = 0; i < ks.length; i++) {
      k = ks[i];
      var tiefBoden = 0, tiefRand = 0, nRand = null;
      for (e = 0; e < 8; e++) {
        var c = qrot(k.q, ECKEN[e]); c[0] += k.p[0]; c[1] += k.p[1]; c[2] += k.p[2];
        if (c[1] < 0) { wandKontakt(k, c, [0, 1, 0], -c[1], E_BODEN); if (-c[1] > tiefBoden) tiefBoden = -c[1]; }
        var d = Math.sqrt(c[0] * c[0] + c[2] * c[2]);
        if (d > rand) { var n = [-c[0] / d, 0, -c[2] / d]; wandKontakt(k, c, n, d - rand, E_BANDE); if (d - rand > tiefRand) { tiefRand = d - rand; nRand = n; } }
      }
      if (tiefBoden > 0) k.p[1] += tiefBoden * 0.6;
      if (nRand) { k.p[0] += nRand[0] * tiefRand * 0.6; k.p[2] += nRand[2] * tiefRand * 0.6; }
    }
    /* Würfel gegeneinander: Ecken, die in einem anderen Würfel stecken, und als Notbremse die Innenkugeln */
    for (i = 0; i < ks.length; i++) for (j = 0; j < ks.length; j++) {
      if (i === j) continue;
      var A = ks[i], B = ks[j], dx = A.p[0] - B.p[0], dy = A.p[1] - B.p[1], dz = A.p[2] - B.p[2], dd = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dd > 1.75) continue;
      if (i < j && dd < 0.98 && dd > 1e-6) { wuerfelKontakt(A, B, [(A.p[0] + B.p[0]) / 2, (A.p[1] + B.p[1]) / 2, (A.p[2] + B.p[2]) / 2], [dx / dd, dy / dd, dz / dd], (1 - dd) * 0.8); continue; }
      var qi = qinv(B.q);
      for (e = 0; e < 8; e++) {
        var cw = qrot(A.q, ECKEN[e]); cw[0] += A.p[0]; cw[1] += A.p[1]; cw[2] += A.p[2];
        var l = qrot(qi, [cw[0] - B.p[0], cw[1] - B.p[1], cw[2] - B.p[2]]);
        var ax = Math.abs(l[0]), ay = Math.abs(l[1]), az = Math.abs(l[2]);
        if (ax >= H || ay >= H || az >= H) continue;
        var px = H - ax, py = H - ay, pz = H - az, nl;
        if (px <= py && px <= pz) nl = [l[0] > 0 ? 1 : -1, 0, 0]; else if (py <= pz) nl = [0, l[1] > 0 ? 1 : -1, 0]; else nl = [0, 0, l[2] > 0 ? 1 : -1];
        wuerfelKontakt(A, B, cw, qrot(B.q, nl), Math.min(px, py, pz) * 0.7);
      }
    }
  }
  /* fast liegende Würfel kippen sanft auf eine Seite (so bleibt keiner auf einer Kante stehen) */
  for (i = 0; i < ks.length; i++) {
    k = ks[i];
    var sp = laenge(k.v), dr = laenge(k.w);
    if (k.p[1] < 0.75 && sp < 1.6 && dr < 4) {
      var oben = qrot(k.q, P.SEITEN[P.obenSeite(k.q)]), achse = kreuz(oben, [0, 1, 0]), st = 18 * DT;
      k.w[0] += achse[0] * st * 6; k.w[1] += achse[1] * st * 6; k.w[2] += achse[2] * st * 6;
      k.w[0] *= 0.985; k.w[1] *= 0.985; k.w[2] *= 0.985;
      k.v[0] *= 0.993; k.v[2] *= 0.993;
    }
    k.ruhe = sp < 0.12 && dr < 0.25 && k.p[1] < 0.56 ? k.ruhe + DT : 0;
  }
}
function lageOk(ks, rand) {
  for (var i = 0; i < ks.length; i++) {
    var k = ks[i], oben = qrot(k.q, P.SEITEN[P.obenSeite(k.q)]);
    if (oben[1] < 0.96) return false;                                       /* schief */
    if (k.p[1] > 0.58) return false;                                        /* liegt auf einem anderen */
    if (Math.sqrt(k.p[0] * k.p[0] + k.p[2] * k.p[2]) > rand - 0.45) return false;
  }
  return true;
}
P.werfen = function (opt) {
  var R = opt.R || Math.random, n = opt.n, rand = opt.rand || 3.2, versuch, best = null;
  for (versuch = 0; versuch < 14; versuch++) {
    var ks = [], i, von = opt.von || [0, rand * 0.75], ziel = opt.ziel || [0, 0];
    var dx = ziel[0] - von[0], dz = ziel[1] - von[1], dl = Math.sqrt(dx * dx + dz * dz) || 1, quer = [-dz / dl, dx / dl];
    for (i = 0; i < n; i++) {
      var off = (i - (n - 1) / 2) * 0.62 + (R() - 0.5) * 0.3;
      var p = [von[0] + quer[0] * off + (R() - 0.5) * 0.3, 1.6 + R() * 0.9 + (i % 2) * 0.4, von[1] + quer[1] * off + (R() - 0.5) * 0.3];
      var kraft = (opt.kraft || 1) * (5.2 + R() * 2.2);
      var v = [dx / dl * kraft + (R() - 0.5) * 2.2, -1 - R() * 2, dz / dl * kraft + (R() - 0.5) * 2.2];
      var q = qnorm([R() - 0.5, R() - 0.5, R() - 0.5, R() - 0.5]);
      var w = [(R() - 0.5) * 30, (R() - 0.5) * 30, (R() - 0.5) * 30];
      ks.push(new Koerper(p, v, q, w));
    }
    var bilder = [], zeit = 0, s = 0, alleRuhig;
    function aufnehmen() { for (var a = 0; a < ks.length; a++) { var k = ks[a]; bilder.push(k.p[0], k.p[1], k.p[2], k.q[0], k.q[1], k.q[2], k.q[3]); } }
    aufnehmen();
    do {
      schritt(ks, rand); zeit += DT; s++;
      if (s % AUFNAHME === 0) aufnehmen();
      alleRuhig = true;
      for (i = 0; i < ks.length; i++) if (ks[i].ruhe < 0.2) { alleRuhig = false; break; }
    } while (!alleRuhig && zeit < MAXZEIT);
    var ok = lageOk(ks, rand);
    best = { ks: ks, bilder: bilder, ok: ok };
    if (ok) break;
  }
  /* zum Schluss sanft genau plan hinlegen (die letzten Bilder gleiten in die gerade Lage) */
  var ks2 = best.ks, zahl = best.bilder.length / (7 * n), ende = [];
  for (i = 0; i < n; i++) {
    var k = ks2[i], seite = P.obenSeite(k.q), oben = qrot(k.q, P.SEITEN[seite]);
    var achse = kreuz(oben, [0, 1, 0]), la = laenge(achse), korr = [0, 0, 0, 1];
    if (la > 1e-6) korr = qachse([achse[0] / la, achse[1] / la, achse[2] / la], Math.asin(Math.min(1, la)));
    var qe = qnorm(qmul(korr, k.q)), pe = [k.p[0], H * 0.96, k.p[2]];
    var r = Math.sqrt(pe[0] * pe[0] + pe[2] * pe[2]);
    if (r > rand - 0.75) { pe[0] *= (rand - 0.75) / r; pe[2] *= (rand - 0.75) / r; }
    ende.push({ p: pe, q: qe });
  }
  /* Würfel, die zu eng liegen, ein Stück auseinanderschieben */
  for (var it = 0; it < 12; it++) for (i = 0; i < n; i++) for (var j2 = i + 1; j2 < n; j2++) {
    var a = ende[i].p, b = ende[j2].p, ddx = a[0] - b[0], ddz = a[2] - b[2], d2 = Math.sqrt(ddx * ddx + ddz * ddz);
    if (d2 < 1.12 && d2 > 1e-6) { var sh = (1.12 - d2) / 2; a[0] += ddx / d2 * sh; a[2] += ddz / d2 * sh; b[0] -= ddx / d2 * sh; b[2] -= ddz / d2 * sh; }
  }
  var gleit = Math.min(10, zahl - 1), bilder2 = new Float32Array(best.bilder.length + n * 7 * 6);
  bilder2.set(best.bilder);
  for (var f = 0; f < zahl; f++) {
    var t = f >= zahl - gleit ? (f - (zahl - gleit)) / gleit : -1;
    if (t < 0) continue;
    t = t * t * (3 - 2 * t);
    for (i = 0; i < n; i++) {
      var o = (f * n + i) * 7, qa = [bilder2[o + 3], bilder2[o + 4], bilder2[o + 5], bilder2[o + 6]], qq = qslerp(qa, ende[i].q, t);
      bilder2[o] += (ende[i].p[0] - bilder2[o]) * t; bilder2[o + 1] += (ende[i].p[1] - bilder2[o + 1]) * t; bilder2[o + 2] += (ende[i].p[2] - bilder2[o + 2]) * t;
      bilder2[o + 3] = qq[0]; bilder2[o + 4] = qq[1]; bilder2[o + 5] = qq[2]; bilder2[o + 6] = qq[3];
    }
  }
  /* noch ein paar ruhige Bilder in der Endlage dranhängen */
  for (f = zahl; f < zahl + 6; f++) for (i = 0; i < n; i++) {
    var o2 = (f * n + i) * 7;
    bilder2[o2] = ende[i].p[0]; bilder2[o2 + 1] = ende[i].p[1]; bilder2[o2 + 2] = ende[i].p[2];
    bilder2[o2 + 3] = ende[i].q[0]; bilder2[o2 + 4] = ende[i].q[1]; bilder2[o2 + 5] = ende[i].q[2]; bilder2[o2 + 6] = ende[i].q[3];
  }
  return { bilder: bilder2, zahl: zahl + 6, dt: DT * AUFNAHME, ende: ende, n: n, ok: best.ok };
};
/* Aufprall-Momente für den Ton: wann ein Würfel hart auf Boden/Bande/andere trifft (aus den Bildern geschätzt) */
P.klacker = function (wurf) {
  var b = wurf.bilder, n = wurf.n, out = [], f, i;
  for (i = 0; i < n; i++) {
    var vy0 = 0, letzte = -1;
    for (f = 2; f < wurf.zahl; f++) {
      var o = (f * n + i) * 7, o1 = ((f - 1) * n + i) * 7, o2 = ((f - 2) * n + i) * 7;
      var vy = (b[o + 1] - b[o1 + 1]) / wurf.dt, vyAlt = (b[o1 + 1] - b[o2 + 1]) / wurf.dt;
      var vx = (b[o] - b[o1]) / wurf.dt, vxa = (b[o1] - b[o2]) / wurf.dt, vz = (b[o + 2] - b[o1 + 2]) / wurf.dt, vza = (b[o1 + 2] - b[o2 + 2]) / wurf.dt;
      var dv = Math.abs(vy - vyAlt) + Math.abs(vx - vxa) * 0.6 + Math.abs(vz - vza) * 0.6;
      if (dv > 2.2 && f - letzte > 3) { out.push({ t: f * wurf.dt, s: Math.min(1, dv / 14), i: i }); letzte = f; }
      vy0 = vy;
    }
    void vy0;
  }
  out.sort(function (a, c) { return a.t - c.t; });
  return out;
};
})();
/* 🎲 Würfel-Wirtshaus – Teil 3: die Würfel-Looks
   Jeder Würfel-Look malt seine sechs Seiten selbst (Leinwand 256×256): Grund (Farbe, Marmor, Holz, Perlmutt, Galaxie,
   Pixel, Streifen in Vereinsfarben …), Rand und Augen (Punkte, Zahlen, Herzen, Sterne, Pfoten) – dazu eine
   Höhen-Karte, damit die Augen wirklich eingraviert wirken. Eigene Fotos: je Seite ein Bild, die Zahl steht klein in der Ecke.
   Nur Farben, keine Wappen, Namen oder Figuren fremder Vereine oder Spiele. */
(function () {
'use strict';
var W = window.Wuerfel = window.Wuerfel || {};
var L = W.looks = {};
var TAU = Math.PI * 2;
var N = 256;

/* ───── die Looks ─────
   g: Grundfarben [hell, dunkel], muster, a: Augenfarbe, art: Augen-Art, m: Material
   (glanz = glänzender Kunststoff, metall, glas, holz, stein, matt, neon), rand: Randfarbe (optional), eins: Farbe der Eins (optional),
   ab: ab wie vielen Sternen frei (0 = gleich), gr: Gruppe im Laden */
L.LISTE = [
  /* Klassiker */
  { id: 'elfenbein', n: 'Elfenbein', gr: 'klassik', g: ['#fffaf0', '#eadfc6'], muster: 'koernig', a: '#1d1a17', eins: '#c8102e', m: 'glanz', ab: 0 },
  { id: 'schnee', n: 'Schneeweiß', gr: 'klassik', g: ['#ffffff', '#e8edf2'], a: '#16181c', m: 'glanz', ab: 0 },
  { id: 'nacht', n: 'Mitternacht', gr: 'klassik', g: ['#2a2d36', '#0b0c10'], a: '#f4f1ea', m: 'glanz', ab: 0 },
  { id: 'casino', n: 'Casino-Rot', gr: 'klassik', g: ['#ff3b4a', '#9e0a17'], a: '#ffffff', m: 'glas', kante: 0.05, ab: 0 },
  { id: 'smaragdglas', n: 'Casino-Grün', gr: 'klassik', g: ['#38e08a', '#0a7a42'], a: '#ffffff', m: 'glas', kante: 0.05, ab: 0 },
  { id: 'saphirglas', n: 'Casino-Blau', gr: 'klassik', g: ['#4aa8ff', '#0a3a9e'], a: '#ffffff', m: 'glas', kante: 0.05, ab: 3 },
  /* Edel */
  { id: 'perlmutt', n: 'Perlmutt', gr: 'edel', g: ['#fdfaf5', '#dfe4ee'], muster: 'perlmutt', a: '#3a3550', m: 'glanz', ab: 0 },
  { id: 'gold', n: 'Gold', gr: 'edel', g: ['#ffe9a0', '#b9811c'], muster: 'metall', a: '#3a2408', m: 'metall', ab: 6 },
  { id: 'silber', n: 'Silber', gr: 'edel', g: ['#ffffff', '#9aa3ad'], muster: 'metall', a: '#1b2230', m: 'metall', ab: 4 },
  { id: 'kupfer', n: 'Kupfer', gr: 'edel', g: ['#ffc59a', '#9a4a1c'], muster: 'metall', a: '#2a1206', m: 'metall', ab: 8 },
  { id: 'marmor', n: 'Marmor', gr: 'edel', g: ['#ffffff', '#b9b4ab'], muster: 'marmor', a: '#c89a2c', gold: true, m: 'stein', ab: 2 },
  { id: 'onyx', n: 'Onyx', gr: 'edel', g: ['#3a3436', '#09080a'], muster: 'marmor', a: '#e8c25a', gold: true, m: 'stein', ab: 10 },
  { id: 'jade', n: 'Jade', gr: 'edel', g: ['#7ad6a2', '#146a40'], muster: 'wolkig', a: '#f6efd8', m: 'stein', ab: 5 },
  { id: 'bernstein', n: 'Bernstein', gr: 'edel', g: ['#ffc95a', '#a14a04'], muster: 'wolkig', a: '#fff3d6', m: 'glas', ab: 7 },
  { id: 'rubin', n: 'Rubin', gr: 'edel', g: ['#ff5a7a', '#7a0420'], muster: 'edel', a: '#fff0f2', m: 'glas', kante: 0.04, ab: 12 },
  { id: 'saphir', n: 'Saphir', gr: 'edel', g: ['#6aa8ff', '#0a1f7a'], muster: 'edel', a: '#eef4ff', m: 'glas', kante: 0.04, ab: 14 },
  { id: 'nussbaum', n: 'Nussbaum', gr: 'edel', g: ['#a5683a', '#4a2a12'], muster: 'holz', a: '#f3e3c3', m: 'holz', ab: 3 },
  { id: 'ahorn', n: 'Ahorn', gr: 'edel', g: ['#f3d9a8', '#c89a5a'], muster: 'holz', a: '#3a2410', m: 'holz', ab: 0 },
  /* Vereinsfarben (nur Farben – keine Wappen, keine Namen) */
  { id: 'schwarzgelb', n: 'Schwarz-Gelb', gr: 'farben', g: ['#ffe100', '#f2c500'], muster: 'band', b: '#111111', a: '#111111', m: 'glanz', ab: 0 },
  { id: 'blauweiss', n: 'Königsblau-Weiß', gr: 'farben', g: ['#1f5fd6', '#0b3aa0'], muster: 'band', b: '#ffffff', a: '#ffffff', m: 'glanz', ab: 0 },
  { id: 'rotweiss', n: 'Rot-Weiß', gr: 'farben', g: ['#e3192b', '#a80f1c'], muster: 'band', b: '#ffffff', a: '#ffffff', m: 'glanz', ab: 0 },
  { id: 'gruenweiss', n: 'Grün-Weiß', gr: 'farben', g: ['#119a4b', '#0a6a32'], muster: 'band', b: '#ffffff', a: '#ffffff', m: 'glanz', ab: 0 },
  { id: 'rotschwarz', n: 'Rot-Schwarz', gr: 'farben', g: ['#d9121f', '#8a0812'], muster: 'band', b: '#111111', a: '#111111', m: 'glanz', ab: 0 },
  { id: 'weinrot', n: 'Weinrot-Weiß', gr: 'farben', g: ['#8a1538', '#5a0a22'], muster: 'band', b: '#ffffff', a: '#ffffff', m: 'glanz', ab: 0 },
  { id: 'raute', n: 'Weiß-Blau kariert', gr: 'farben', g: ['#ffffff', '#2a8fe0'], muster: 'raute', a: '#0b2a6a', rand: '#0b2a6a', m: 'glanz', ab: 0 },
  { id: 'himmelblau', n: 'Himmelblau-Weiß', gr: 'farben', g: ['#7cc4f2', '#3a92d0'], muster: 'band', b: '#ffffff', a: '#ffffff', m: 'glanz', ab: 0 },
  { id: 'lila', n: 'Lila-Weiß', gr: 'farben', g: ['#6a2a9a', '#3e1260'], muster: 'band', b: '#ffffff', a: '#ffffff', m: 'glanz', ab: 0 },
  { id: 'schwarzrotgold', n: 'Schwarz-Rot-Gold', gr: 'farben', g: ['#111111', '#dd0000', '#ffce00'], muster: 'flagge', a: '#ffffff', rand: '#ffffff', m: 'glanz', ab: 0 },
  { id: 'orange', n: 'Orange', gr: 'farben', g: ['#ff7a12', '#d4540a'], a: '#ffffff', m: 'glanz', ab: 0 },
  /* Spiel & Spaß */
  { id: 'pixel', n: 'Pixel-Klötzchen', gr: 'spass', g: ['#6ac04a', '#3e8a2a', '#8a5a2a'], muster: 'pixel', a: '#1a1a1a', art: 'pixel', m: 'matt', kante: 0.03, ab: 0 },
  { id: 'neon', n: 'Neon-Arcade', gr: 'spass', g: ['#15082a', '#05020c'], muster: 'neon', a: '#2affe4', rand: '#ff3ad8', m: 'neon', ab: 0 },
  { id: 'weltraum', n: 'Weltraum', gr: 'spass', g: ['#3a1a7a', '#05051a'], muster: 'galaxie', a: '#ffffff', m: 'glanz', ab: 2 },
  { id: 'suess', n: 'Zuckerstange', gr: 'spass', g: ['#ffffff', '#ff4a7a'], muster: 'kringel', a: '#d4145a', art: 'herz', m: 'glanz', ab: 4 },
  { id: 'ritter', n: 'Ritterschild', gr: 'spass', g: ['#9aa0a8', '#4a4e56'], muster: 'stein', a: '#c8a040', gold: true, rand: '#c8a040', m: 'stein', ab: 6 },
  { id: 'schleim', n: 'Glibber-Grün', gr: 'spass', g: ['#a8ff4a', '#3aa012'], muster: 'wolkig', a: '#16300a', m: 'glas', ab: 8 },
  { id: 'meer', n: 'Meeresrauschen', gr: 'spass', g: ['#5ad6f0', '#0a5aa0'], muster: 'wellen', a: '#ffffff', m: 'glanz', ab: 3 },
  { id: 'pfote', n: 'Pfötchen', gr: 'spass', g: ['#fff4e2', '#f0d6b0'], a: '#7a4a2a', art: 'pfote', m: 'glanz', ab: 0 },
  { id: 'sterne', n: 'Sternenstaub', gr: 'spass', g: ['#1a2a6a', '#0a1240'], a: '#ffd84a', art: 'stern', m: 'glanz', ab: 5 },
  { id: 'zahlen', n: 'Zahlen-Würfel', gr: 'spass', g: ['#ffffff', '#e6eaf0'], a: '#1a3a8a', art: 'zahl', m: 'glanz', ab: 0 },
  { id: 'weihnacht', n: 'Weihnacht', gr: 'spass', g: ['#d4142a', '#8a0a16'], muster: 'flocken', a: '#ffffff', rand: '#e8c25a', m: 'glanz', ab: 0 },
  { id: 'kuerbis', n: 'Kürbisnacht', gr: 'spass', g: ['#ff8a1a', '#b84a04'], muster: 'kuerbis', a: '#1a0a04', m: 'glanz', ab: 9 },
  { id: 'ostern', n: 'Ostereier', gr: 'spass', g: ['#fff2c2', '#ffd8e8'], muster: 'tupfen', a: '#6a3aa0', m: 'glanz', ab: 11 }
];
L.GRUPPEN = [['klassik', '🎲 Klassiker'], ['edel', '💎 Edel'], ['farben', '⚽ Vereinsfarben'], ['spass', '🎉 Spiel & Spaß'], ['eigen', '🎨 Eigene']];
L.finde = function (id) { for (var i = 0; i < L.LISTE.length; i++) if (L.LISTE[i].id === id) return L.LISTE[i]; return null; };

/* ───── Zufall + Rauschen für Muster ───── */
function zuf(seed) { var a = seed >>> 0 || 1; return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function rauschen(R, n, okt, start) {
  var out = new Float32Array(n * n), amp = 1, sum = 0, o, x, y;
  for (o = 0; o < okt; o++) {
    var g = (start || 4) << o, gv = new Float32Array(g * g);
    for (x = 0; x < g * g; x++) gv[x] = R();
    for (y = 0; y < n; y++) {
      var fy = y / n * g, iy = Math.floor(fy), ty = fy - iy; ty = ty * ty * (3 - 2 * ty);
      var y0 = (iy % g) * g, y1 = ((iy + 1) % g) * g;
      for (x = 0; x < n; x++) {
        var fx = x / n * g, ix = Math.floor(fx), tx = fx - ix; tx = tx * tx * (3 - 2 * tx);
        var x0 = ix % g, x1 = (ix + 1) % g;
        var a = gv[y0 + x0] + (gv[y0 + x1] - gv[y0 + x0]) * tx, b = gv[y1 + x0] + (gv[y1 + x1] - gv[y1 + x0]) * tx;
        out[y * n + x] += (a + (b - a) * ty) * amp;
      }
    }
    sum += amp; amp *= 0.5;
  }
  for (x = 0; x < out.length; x++) out[x] /= sum;
  return out;
}
function rgb(h) { var n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a == null ? 1 : a) + ')'; }
function leinwand(n) { var c = document.createElement('canvas'); c.width = c.height = n || N; c.getContext('2d', { willReadFrequently: true }); return c; }

/* ───── Grund einer Seite ───── */
var RAUSCH = {};
function rausch(seed, okt, start) { var k = seed + ':' + okt + ':' + start; if (!RAUSCH[k]) RAUSCH[k] = rauschen(zuf(seed), N, okt, start); return RAUSCH[k]; }
function malGrund(g, lk, seite) {
  var A = rgb(lk.g[0]), B = rgb(lk.g[1]), m = lk.muster, x, y, i;
  if (!m || m === 'band' || m === 'metall' || m === 'neon' || m === 'flagge' || m === 'raute') {
    var gr = g.createLinearGradient(0, 0, N, N);
    gr.addColorStop(0, css(A)); gr.addColorStop(1, css(B));
    g.fillStyle = gr; g.fillRect(0, 0, N, N);
  }
  if (m === 'metall') {   /* gebürstetes Metall: feine Linien + weicher Glanz */
    var R = zuf(31 + seite);
    for (i = 0; i < 260; i++) { y = R() * N; g.fillStyle = 'rgba(255,255,255,' + (R() * 0.07) + ')'; g.fillRect(0, y, N, 1); g.fillStyle = 'rgba(0,0,0,' + (R() * 0.06) + ')'; g.fillRect(0, R() * N, N, 1); }
    var gl = g.createRadialGradient(N * 0.3, N * 0.25, 4, N * 0.3, N * 0.25, N * 0.8); gl.addColorStop(0, 'rgba(255,255,255,.35)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gl; g.fillRect(0, 0, N, N);
    return;
  }
  if (m === 'band') {   /* Vereinsfarben: Grundfarbe mit breitem Band in der zweiten Farbe ums Eck */
    var b = rgb(lk.b);
    g.save(); g.translate(N / 2, N / 2); g.rotate(seite % 2 ? Math.PI / 4 : -Math.PI / 4);
    g.fillStyle = css(b, 0.95); g.fillRect(-N, N * 0.3, N * 2, N * 0.12); g.fillRect(-N, -N * 0.42, N * 2, N * 0.12);
    g.restore();
    return;
  }
  if (m === 'raute') {   /* weiß-blaue Rauten */
    var s = N / 6;
    for (y = -1; y < 8; y++) for (x = -1; x < 8; x++) {
      g.beginPath(); var cx = x * s + (y % 2 ? s / 2 : 0), cy = y * s * 0.62;
      g.moveTo(cx, cy - s * 0.62); g.lineTo(cx + s / 2, cy); g.lineTo(cx, cy + s * 0.62); g.lineTo(cx - s / 2, cy); g.closePath();
      g.fillStyle = (x + y) % 2 ? css(B) : css(A); g.fill();
    }
    return;
  }
  if (m === 'flagge') {
    var C = rgb(lk.g[2]);
    g.fillStyle = css(A); g.fillRect(0, 0, N, N / 3); g.fillStyle = css(B); g.fillRect(0, N / 3, N, N / 3); g.fillStyle = css(C); g.fillRect(0, N * 2 / 3, N, N / 3 + 1);
    return;
  }
  if (m === 'neon') {
    var r2 = rgb(lk.rand || '#ff3ad8');
    g.strokeStyle = css(r2, 0.25); g.lineWidth = 1;
    for (i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * N / 8, 0); g.lineTo(i * N / 8, N); g.moveTo(0, i * N / 8); g.lineTo(N, i * N / 8); g.stroke(); }
    return;
  }
  var img = g.createImageData(N, N), d = img.data, no, fe;
  var R2 = zuf(7 + seite * 13);
  if (m === 'pixel') {
    var C2 = rgb(lk.g[2]), px = N / 8;
    for (y = 0; y < 8; y++) for (x = 0; x < 8; x++) {
      var t = R2(), c = seite === 0 ? mix(A, B, t * 0.6) : seite === 5 ? mix(C2, [70, 44, 20], t * 0.5) : (y < 2 + (R2() < 0.4 ? 1 : 0) ? mix(A, B, t * 0.6) : mix(C2, [70, 44, 20], t * 0.5));
      g.fillStyle = css(c); g.fillRect(x * px, y * px, px + 1, px + 1);
    }
    return;
  }
  if (m === 'galaxie') {
    no = rausch(91 + seite, 5, 3); fe = rausch(17 + seite, 3, 12);
    for (i = 0; i < N * N; i++) {
      var v = no[i], c3 = mix(B, A, Math.min(1, Math.max(0, (v - 0.35) * 2.4)));
      c3 = mix(c3, [255, 90, 190], Math.max(0, fe[i] - 0.62) * 1.4);
      d[i * 4] = c3[0]; d[i * 4 + 1] = c3[1]; d[i * 4 + 2] = c3[2]; d[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    for (i = 0; i < 90; i++) { var sx = R2() * N, sy = R2() * N, sr = R2() < 0.08 ? 2.2 : 0.9; g.fillStyle = 'rgba(255,255,255,' + (0.5 + R2() * 0.5) + ')'; g.beginPath(); g.arc(sx, sy, sr, 0, TAU); g.fill(); }
    return;
  }
  no = rausch(5 + seite, 5, 3); fe = rausch(55 + seite, 3, 24);
  for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
    i = y * N + x;
    var v2 = no[i], f2 = fe[i], c4;
    if (m === 'marmor') {
      var ad = Math.abs(Math.sin((x / N * 2.2 + y / N * 3) * Math.PI * 2 + v2 * 9));
      var vein = Math.pow(1 - ad, 14) * 0.85 + Math.pow(1 - Math.abs(Math.sin((x / N * 5 - y / N * 2) * Math.PI * 2 + v2 * 13)), 30) * 0.4;
      c4 = mix(A, B, Math.min(1, v2 * 0.2 + vein));
    } else if (m === 'holz') {
      var ring = Math.sin((y / N * 9 + v2 * 4 + f2 * 0.3) * Math.PI * 2) * 0.5 + 0.5;
      c4 = mix(A, B, Math.min(1, 0.2 + ring * 0.45 + (f2 - 0.5) * 0.4));
    } else if (m === 'perlmutt') {
      var w2 = Math.sin((v2 * 6 + x / N) * Math.PI) * 0.5 + 0.5;
      c4 = mix(A, B, v2 * 0.5); c4 = mix(c4, [255, 214, 232], w2 * 0.22); c4 = mix(c4, [200, 236, 255], (1 - w2) * 0.2);
    } else if (m === 'koernig') {
      c4 = mix(A, B, Math.min(1, 0.1 + v2 * 0.4 + (f2 - 0.5) * 0.25));
    } else if (m === 'stein') {
      c4 = mix(A, B, Math.min(1, 0.2 + v2 * 0.6 + (f2 - 0.5) * 0.5)); if (R2() < 0.04) c4 = mix(c4, [30, 30, 34], 0.4);
    } else if (m === 'edel') {
      var fac = Math.abs(Math.sin(x / N * 5 + y / N * 3)) * 0.5 + Math.abs(Math.cos(x / N * 3 - y / N * 6)) * 0.5;
      c4 = mix(B, A, Math.min(1, fac * 0.7 + v2 * 0.4));
    } else if (m === 'wellen') {
      var wl = Math.sin((y / N * 6 + Math.sin(x / N * 7 + v2 * 3) * 0.3) * Math.PI * 2) * 0.5 + 0.5;
      c4 = mix(A, B, Math.min(1, 0.25 + wl * 0.5 + (v2 - 0.5) * 0.3)); if (wl > 0.93) c4 = mix(c4, [255, 255, 255], 0.5);
    } else if (m === 'kringel') {
      var dx = x - N / 2, dy = y - N / 2, an = Math.atan2(dy, dx), rr = Math.sqrt(dx * dx + dy * dy);
      var sp = Math.sin(an * 3 + rr * 0.09) > 0.2 ? 1 : 0;
      c4 = sp ? B : A;
    } else {
      c4 = mix(A, B, Math.min(1, 0.05 + v2 * 0.9 + (f2 - 0.5) * 0.15));
    }
    d[i * 4] = c4[0]; d[i * 4 + 1] = c4[1]; d[i * 4 + 2] = c4[2]; d[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  if (m === 'flocken' || m === 'tupfen' || m === 'kuerbis') {
    var R3 = zuf(400 + seite);
    for (i = 0; i < 14; i++) {
      var fx = R3() * N, fy = R3() * N, fr = 6 + R3() * 8;
      if (m === 'flocken') { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (var k = 0; k < 3; k++) { g.beginPath(); var wk = k * Math.PI / 3; g.moveTo(fx - Math.cos(wk) * fr, fy - Math.sin(wk) * fr); g.lineTo(fx + Math.cos(wk) * fr, fy + Math.sin(wk) * fr); g.stroke(); } }
      else if (m === 'tupfen') { g.fillStyle = ['rgba(120,200,255,.45)', 'rgba(255,150,200,.45)', 'rgba(160,230,140,.45)', 'rgba(255,220,90,.5)'][i % 4]; g.beginPath(); g.ellipse(fx, fy, fr, fr * 1.3, 0, 0, TAU); g.fill(); }
      else { g.fillStyle = 'rgba(80,30,0,.18)'; g.beginPath(); g.ellipse(fx, fy, fr * 0.5, fr * 2.4, 0, 0, TAU); g.fill(); }
    }
  }
}

/* ───── Augen ───── */
var LAGE = { 1: [[0.5, 0.5]], 2: [[0.27, 0.27], [0.73, 0.73]], 3: [[0.27, 0.27], [0.5, 0.5], [0.73, 0.73]], 4: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]], 5: [[0.27, 0.27], [0.73, 0.27], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]], 6: [[0.27, 0.24], [0.73, 0.24], [0.27, 0.5], [0.73, 0.5], [0.27, 0.76], [0.73, 0.76]] };
L.LAGE = LAGE;
function herzPfad(g, x, y, s) { g.beginPath(); g.moveTo(x, y + s * 0.85); g.bezierCurveTo(x - s * 1.25, y + s * 0.05, x - s * 0.9, y - s * 0.95, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.9, y - s * 0.95, x + s * 1.25, y + s * 0.05, x, y + s * 0.85); g.closePath(); }
function sternPfad(g, x, y, s) { g.beginPath(); for (var i = 0; i < 10; i++) { var r = i % 2 ? s * 0.45 : s, w = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(x + Math.cos(w) * r, y + Math.sin(w) * r); } g.closePath(); }
function pfotePfad(g, x, y, s) {
  g.beginPath(); g.ellipse(x, y + s * 0.28, s * 0.52, s * 0.42, 0, 0, TAU);
  [[-0.55, -0.25], [-0.2, -0.58], [0.2, -0.58], [0.55, -0.25]].forEach(function (p) { g.moveTo(x + p[0] * s + s * 0.2, y + p[1] * s); g.ellipse(x + p[0] * s, y + p[1] * s, s * 0.2, s * 0.25, 0, 0, TAU); });
}
function augeForm(g, art, x, y, r) {
  if (art === 'herz') herzPfad(g, x, y, r * 1.15);
  else if (art === 'stern') sternPfad(g, x, y, r * 1.35);
  else if (art === 'pfote') pfotePfad(g, x, y, r * 1.25);
  else if (art === 'pixel') { g.beginPath(); g.rect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8); }
  else { g.beginPath(); g.arc(x, y, r, 0, TAU); }
}
/* farbige Augen malen; hoehe = true malt stattdessen die Höhen-Karte (dunkel = tiefer) */
function malAugen(g, lk, wert, hoehe) {
  var art = lk.art || 'punkt', A = rgb(lk.a), r = N * (wert === 1 && lk.eins ? 0.13 : 0.085);
  if (art === 'zahl') {
    g.font = '900 ' + Math.round(N * 0.6) + 'px "Arial Black","Segoe UI",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (hoehe) { g.fillStyle = '#383838'; g.fillText(String(wert), N / 2, N / 2 + N * 0.03); return; }
    g.fillStyle = css(mix(A, [255, 255, 255], 0.25)); g.fillText(String(wert), N / 2 + 2, N / 2 + N * 0.035);
    g.fillStyle = css(A); g.fillText(String(wert), N / 2, N / 2 + N * 0.03);
    if (wert === 6 || wert === 9) { g.fillRect(N * 0.36, N * 0.8, N * 0.28, N * 0.035); }
    return;
  }
  LAGE[wert].forEach(function (p) {
    var x = p[0] * N, y = p[1] * N;
    if (hoehe) {
      var gr = g.createRadialGradient(x, y, r * 0.1, x, y, r * 1.05);
      gr.addColorStop(0, '#2a2a2a'); gr.addColorStop(0.75, '#4a4a4a'); gr.addColorStop(1, 'rgba(128,128,128,0)');
      g.fillStyle = gr; augeForm(g, art, x, y, r * 1.05); g.fill();
      return;
    }
    var farbe = wert === 1 && lk.eins ? rgb(lk.eins) : A;
    if (lk.gold) {   /* goldene Einlage */
      var gg = g.createLinearGradient(x - r, y - r, x + r, y + r);
      gg.addColorStop(0, '#fff2b0'); gg.addColorStop(0.45, '#e8b83a'); gg.addColorStop(1, '#8a5a08');
      g.fillStyle = gg; augeForm(g, art, x, y, r); g.fill();
      g.strokeStyle = 'rgba(90,50,0,.6)'; g.lineWidth = 1.5; g.stroke();
      return;
    }
    if (lk.m === 'neon') {
      g.save(); g.shadowColor = css(farbe); g.shadowBlur = 16; g.fillStyle = css(farbe); augeForm(g, art, x, y, r); g.fill(); g.restore();
      g.fillStyle = 'rgba(255,255,255,.8)'; augeForm(g, art, x, y, r * 0.45); g.fill();
      return;
    }
    /* eingraviert: dunkler Rand oben links, Farbe, Licht unten rechts in der Mulde */
    g.fillStyle = css(mix(farbe, [0, 0, 0], 0.35)); augeForm(g, art, x, y, r * 1.04); g.fill();
    var gi = g.createRadialGradient(x + r * 0.25, y + r * 0.3, r * 0.1, x, y, r);
    gi.addColorStop(0, css(mix(farbe, [255, 255, 255], 0.18))); gi.addColorStop(1, css(farbe));
    g.fillStyle = gi; augeForm(g, art, x + r * 0.06, y + r * 0.08, r * 0.9); g.fill();
  });
}
function malRand(g, lk) {
  if (!lk.rand) return;
  var c = rgb(lk.rand);
  g.strokeStyle = css(c, lk.m === 'neon' ? 1 : 0.9); g.lineWidth = N * 0.035;
  if (lk.m === 'neon') { g.save(); g.shadowColor = css(c); g.shadowBlur = 14; }
  var m = N * 0.09, rr = N * 0.12;
  g.beginPath(); g.moveTo(m + rr, m); g.arcTo(N - m, m, N - m, N - m, rr); g.arcTo(N - m, N - m, m, N - m, rr); g.arcTo(m, N - m, m, m, rr); g.arcTo(m, m, N - m, m, rr); g.closePath(); g.stroke();
  if (lk.m === 'neon') g.restore();
}
/* Eigenes Foto auf einer Seite: Bild füllt die Seite, die Zahl steht als kleines Abzeichen in der Ecke */
function malFoto(g, bild, wert, lk) {
  var w = bild.naturalWidth || bild.width, h = bild.naturalHeight || bild.height, s = Math.max(N / w, N / h);
  g.drawImage(bild, (N - w * s) / 2, (N - h * s) / 2, w * s, h * s);
  var vg = g.createRadialGradient(N / 2, N / 2, N * 0.35, N / 2, N / 2, N * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.35)');
  g.fillStyle = vg; g.fillRect(0, 0, N, N);
  var bx = N * 0.79, by = N * 0.79, br = N * 0.15;
  g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.arc(bx, by, br, 0, TAU); g.fill();
  g.lineWidth = 3; g.strokeStyle = css(rgb(lk.a || '#1a1a1a')); g.stroke();
  /* kleine Augen im Abzeichen */
  g.fillStyle = css(rgb(lk.a || '#1a1a1a'));
  LAGE[wert].forEach(function (p) { g.beginPath(); g.arc(bx + (p[0] - 0.5) * br * 1.45, by + (p[1] - 0.5) * br * 1.45, br * 0.15, 0, TAU); g.fill(); });
}

/* Eine Seite fertig malen: { farbe: Leinwand, hoehe: Leinwand, leucht: Leinwand|null, glasAlpha: true } */
L.seite = function (lk, wert, foto) {
  var c = leinwand(), g = c.getContext('2d'), h = leinwand(), gh = h.getContext('2d'), e = null;
  if (foto) { malFoto(g, foto, wert, lk); gh.fillStyle = '#808080'; gh.fillRect(0, 0, N, N); return { farbe: c, hoehe: h, leucht: null }; }
  malGrund(g, lk, wert - 1);
  malRand(g, lk);
  malAugen(g, lk, wert, false);
  gh.fillStyle = '#909090'; gh.fillRect(0, 0, N, N);
  if (lk.muster === 'holz' || lk.muster === 'stein' || lk.muster === 'pixel') {   /* raue Oberfläche */
    var no = rausch(5 + wert, 3, 16), img = gh.getImageData(0, 0, N, N), d = img.data;
    for (var i = 0; i < N * N; i++) { var v = 128 + (no[i] - 0.5) * 70; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; }
    gh.putImageData(img, 0, 0);
  }
  if (lk.m !== 'neon') malAugen(gh, lk, wert, true);
  if (lk.m === 'neon') {
    e = leinwand(); var ge = e.getContext('2d'); ge.fillStyle = '#000'; ge.fillRect(0, 0, N, N);
    var lk2 = {}; for (var k in lk) lk2[k] = lk[k];
    malRand(ge, lk2); malAugen(ge, lk2, wert, false);
  }
  return { farbe: c, hoehe: h, leucht: e };
};
/* Eigene Würfel aus der Werkstatt: { id:'eigen…', g:[…], a, m, art, muster, rand, gold } – gleiche Form wie die festen Looks */
L.eigen = function (e) {
  return { id: e.id || 'eigen', n: e.n || 'Eigener Würfel', gr: 'eigen', g: [e.g1 || '#ffffff', e.g2 || e.g1 || '#dddddd'], muster: e.muster || null,
           b: e.b || '#ffffff', a: e.a || '#111111', art: e.art || 'punkt', m: e.m || 'glanz', rand: e.rand || null, gold: !!e.gold, kante: e.kante, fotos: e.fotos || null };
};
/* kleines Vorschaubild (Leinwand) für Knöpfe: Seite 5 */
L.vorschau = function (lk, groesse) {
  var s = L.seite(lk, 5, null).farbe, c = leinwand(groesse || 64), g = c.getContext('2d'), n = groesse || 64;
  g.save(); g.beginPath(); var r = n * 0.2; g.moveTo(r, 0); g.arcTo(n, 0, n, n, r); g.arcTo(n, n, 0, n, r); g.arcTo(0, n, 0, 0, r); g.arcTo(0, 0, n, 0, r); g.closePath(); g.clip();
  g.drawImage(s, 0, 0, n, n); g.restore();
  return c;
};
})();
/* 🎲 Würfel-Wirtshaus – Teil 4: die 3D-Welt (three.js)
   Ein Wirtshaus-Tisch: runder Würfelteller mit Filz und polierter Holzbande, Lederbecher, Bierdeckel, Krüge,
   dahinter die Stammgäste und der Raum (10 Wirtshäuser mit eigenem Look). Gemalt wird nur, wenn sich etwas bewegt –
   steht alles still, steht auch das Bild (Akku). */
(function () {
'use strict';
var W = window.Wuerfel = window.Wuerfel || {};
var T, P, LK;
var TAU = Math.PI * 2;
var RAND = 3.2;                 /* Innen-Radius des Würfeltellers (Würfel = 1) */
var WG = 0.96;                  /* Kantenlänge der sichtbaren Würfel */
var TISCH = 5.9;                /* Radius des runden Tisches */
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function aus(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
function inaus(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function hops(t) { t = clamp(t, 0, 1); var n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; }
function zuf(seed) { var a = seed >>> 0 || 1; return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function rgb(h) { var n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mixC(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function cssC(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a == null ? 1 : a) + ')'; }

/* ═════════ Die zehn Wirtshäuser ═════════ */
W.RAEUME = [
  { id: 'dorfkrug', n: 'Dorfkrug', sym: '🍺', holz: ['#8a5530', '#3e220e'], filz: '#1d6a3c', bande: '#6a3a18', licht: 0xffc27a, gegen: 0xff9a5a, wand: 'balken', nebel: '#2a160a' },
  { id: 'alm', n: 'Almhütte', sym: '🏔️', holz: ['#d2a062', '#7a5228'], filz: '#b8202a', bande: '#8a5a2a', licht: 0xfff0d0, gegen: 0x9ad0ff, wand: 'alm', nebel: '#3a2a1a' },
  { id: 'hafen', n: 'Hafenkneipe', sym: '⚓', holz: ['#6a5444', '#2a1e16'], filz: '#174a6e', bande: '#3a2a1e', licht: 0xffe0a0, gegen: 0x5ab0ff, wand: 'hafen', nebel: '#0a1a2a' },
  { id: 'burg', n: 'Burgkeller', sym: '🏰', holz: ['#5a3a24', '#22140a'], filz: '#6e1a24', bande: '#2e1a0e', licht: 0xff9a4a, gegen: 0xff7a2a, wand: 'stein', nebel: '#1a100a' },
  { id: 'strand', n: 'Strandbar', sym: '🌴', holz: ['#e2c290', '#a07848'], filz: '#1fa8a0', bande: '#b08850', licht: 0xffe0a0, gegen: 0xff8a5a, wand: 'strand', nebel: '#4a2a3a' },
  { id: 'zirkus', n: 'Zirkuswagen', sym: '🎪', holz: ['#9a3020', '#4a1208'], filz: '#26267a', bande: '#e8c25a', licht: 0xfff0c0, gegen: 0xff5a8a, wand: 'zirkus', nebel: '#2a0a10' },
  { id: 'eis', n: 'Eispalast', sym: '❄️', holz: ['#d8ecf8', '#86b0d6'], filz: '#2e5ea0', bande: '#a8d0f0', licht: 0xe4f2ff, gegen: 0x7ad8ff, wand: 'eis', nebel: '#0a1a3a' },
  { id: 'dschungel', n: 'Baumhaus', sym: '🌿', holz: ['#7a5228', '#2e1e0a'], filz: '#3a6a1a', bande: '#5a3a14', licht: 0xfff0a0, gegen: 0xa8ff6a, wand: 'dschungel', nebel: '#0a1a0a' },
  { id: 'spuk', n: 'Spukschloss', sym: '🕯️', holz: ['#4a3448', '#140a14'], filz: '#4a1a6a', bande: '#2a1a2a', licht: 0xd8b0ff, gegen: 0x8a5aff, wand: 'spuk', nebel: '#10061a' },
  { id: 'weltall', n: 'Raumstation', sym: '🚀', holz: ['#6a7280', '#22262e'], filz: '#10284a', bande: '#9aa4b4', licht: 0xcfeeff, gegen: 0x5affe8, wand: 'weltall', nebel: '#02040c' }
];
W.raum = function (id) { for (var i = 0; i < W.RAEUME.length; i++) if (W.RAEUME[i].id === id) return W.RAEUME[i]; return W.RAEUME[0]; };

/* ═════════ gemalte Texturen ═════════ */
function leinwand(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h || w; c.getContext('2d', { willReadFrequently: true }); return c; }
function tex(c, wieder) { var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (wieder) { t.wrapS = t.wrapT = T.RepeatWrapping; } return t; }
function wert2(R, g) { var a = new Float32Array(g * g); for (var i = 0; i < a.length; i++) a[i] = R(); return a; }
function glatt(a, g, x, y) {   /* weiches Rauschen (x, y in Gitter-Einheiten, kachelbar) */
  var ix = Math.floor(x), iy = Math.floor(y), tx = x - ix, ty = y - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  var x0 = ((ix % g) + g) % g, x1 = (x0 + 1) % g, y0 = ((iy % g) + g) % g, y1 = (y0 + 1) % g;
  var p = a[y0 * g + x0] + (a[y0 * g + x1] - a[y0 * g + x0]) * tx, q = a[y1 * g + x0] + (a[y1 * g + x1] - a[y1 * g + x0]) * tx;
  return p + (q - p) * ty;
}
function holzBild(A, B, seed, n) {
  /* Dielen mit ruhiger, langer Maserung (gestreckt), feinen Poren und dunklen Fugen */
  n = n || 512;
  var c = leinwand(n), g = c.getContext('2d'), R = zuf(seed || 3), a = rgb(A), b = rgb(B), img = g.createImageData(n, n), d = img.data;
  var dielen = 4, x, y, G1 = 8, G2 = 32, n1 = wert2(R, G1), n2 = wert2(R, G2), off = [];
  for (var k = 0; k < dielen; k++) off.push([R() * 8, R() * 0.12 - 0.06]);
  for (y = 0; y < n; y++) {
    var diele = Math.floor(y / (n / dielen)), yy = y % (n / dielen) / (n / dielen), o = off[diele];
    for (x = 0; x < n; x++) {
      var u = x / n, v = y / n;
      var warp = glatt(n1, G1, u * G1 * 0.5 + o[0], v * G1 * 2) * 1.6;
      var ring = Math.sin((v * dielen * 5 + warp + o[0]) * Math.PI * 2) * 0.5 + 0.5;
      ring = Math.pow(ring, 2.2);
      var pore = glatt(n2, G2, u * G2 * 0.25 + o[0] * 3, v * G2 * 4);
      var t = 0.28 + ring * 0.32 + (pore - 0.5) * 0.22 + o[1] + glatt(n1, G1, u * G1, v * G1 + o[0]) * 0.12;
      var c3 = mixC(a, b, clamp(t, 0, 1));
      if (yy < 0.008 || yy > 0.992) c3 = mixC(c3, [12, 6, 2], 0.7);
      var i = (y * n + x) * 4; d[i] = c3[0]; d[i + 1] = c3[1]; d[i + 2] = c3[2]; d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}
function filzBild(farbe, seed) {
  var n = 256, c = leinwand(n), g = c.getContext('2d'), R = zuf(seed || 9), a = rgb(farbe), img = g.createImageData(n, n), d = img.data;
  for (var i = 0; i < n * n; i++) { var v = 0.88 + (R() - 0.5) * 0.16 + (R() < 0.02 ? 0.1 : 0); d[i * 4] = a[0] * v; d[i * 4 + 1] = a[1] * v; d[i * 4 + 2] = a[2] * v; d[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
  return c;
}
function lederBild(seed) {
  var n = 256, c = leinwand(n), g = c.getContext('2d'), R = zuf(seed || 21);
  var gr = g.createLinearGradient(0, 0, n, 0); gr.addColorStop(0, '#5a2e14'); gr.addColorStop(0.5, '#7a4220'); gr.addColorStop(1, '#5a2e14');
  g.fillStyle = gr; g.fillRect(0, 0, n, n);
  for (var i = 0; i < 1800; i++) { g.fillStyle = 'rgba(' + (R() < 0.5 ? '0,0,0,' : '255,220,180,') + (R() * 0.08) + ')'; g.fillRect(R() * n, R() * n, 1 + R() * 2, 1 + R() * 2); }
  /* Ziernähte oben und unten */
  g.strokeStyle = '#e8c890'; g.lineWidth = 2.4; g.setLineDash([7, 5]);
  [n * 0.08, n * 0.92].forEach(function (y) { g.beginPath(); g.moveTo(0, y); g.lineTo(n, y); g.stroke(); });
  g.setLineDash([]);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, n * 0.12, n, 3); g.fillRect(0, n * 0.86, n, 3);
  return c;
}
function deckelBild(sym, farbe, seed) {   /* Bierdeckel: Pappe mit Ring und Wirtshaus-Zeichen */
  var n = 256, c = leinwand(n), g = c.getContext('2d'), R = zuf(seed || 5);
  g.fillStyle = '#f4ead6'; g.fillRect(0, 0, n, n);
  for (var i = 0; i < 900; i++) { g.fillStyle = 'rgba(120,90,50,' + (R() * 0.08) + ')'; g.fillRect(R() * n, R() * n, 2, 2); }
  g.strokeStyle = farbe || '#b0302a'; g.lineWidth = 12; g.beginPath(); g.arc(n / 2, n / 2, n * 0.4, 0, TAU); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.arc(n / 2, n / 2, n * 0.33, 0, TAU); g.stroke();
  g.font = '700 ' + Math.round(n * 0.3) + 'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(sym || '🎲', n / 2, n / 2 + 4);
  return c;
}
function glutBild() {
  var n = 128, c = leinwand(n), g = c.getContext('2d'), gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, n, n); return c;
}
function ringBild() {
  var n = 128, c = leinwand(n), g = c.getContext('2d'), gr = g.createRadialGradient(n / 2, n / 2, n * 0.28, n / 2, n / 2, n / 2);
  gr.addColorStop(0, 'rgba(255,220,120,0)'); gr.addColorStop(0.55, 'rgba(255,214,100,.9)'); gr.addColorStop(0.7, 'rgba(255,240,180,.95)'); gr.addColorStop(1, 'rgba(255,200,80,0)');
  g.fillStyle = gr; g.fillRect(0, 0, n, n); return c;
}

/* ───── Rückwand je Wirtshaus (weich gemalt, wie unscharf hinter den Gästen) ───── */
function bokeh(g, R, w, h, farben, anzahl, ymin, ymax) {
  for (var i = 0; i < anzahl; i++) {
    var x = R() * w, y = ymin * h + R() * (ymax - ymin) * h, r = 8 + R() * 26, f = farben[Math.floor(R() * farben.length)];
    var gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, f.replace('A', String(0.55 + R() * 0.35))); gr.addColorStop(0.7, f.replace('A', '0.25')); gr.addColorStop(1, f.replace('A', '0'));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
}
function regal(g, R, x, y, w, holz) {   /* Regalbrett mit Flaschen und Krügen (als weiche Schattenrisse mit Glanz) */
  g.fillStyle = holz; g.fillRect(x, y, w, 10);
  var px = x + 8;
  while (px < x + w - 20) {
    var art = R(), bh = 30 + R() * 34, bw = 14 + R() * 12;
    if (art < 0.55) {
      var hue = Math.floor(R() * 360), gr = g.createLinearGradient(px, 0, px + bw, 0);
      gr.addColorStop(0, 'hsla(' + hue + ',55%,22%,.95)'); gr.addColorStop(0.35, 'hsla(' + hue + ',60%,48%,.95)'); gr.addColorStop(1, 'hsla(' + hue + ',55%,18%,.95)');
      g.fillStyle = gr; g.fillRect(px, y - bh, bw, bh); g.fillRect(px + bw * 0.32, y - bh - 14, bw * 0.36, 16);
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(px + bw * 0.2, y - bh + 4, 2.5, bh - 10);
    } else {
      g.fillStyle = 'rgba(210,200,180,.9)'; g.fillRect(px, y - bh * 0.7, bw * 1.3, bh * 0.7);
      g.strokeStyle = 'rgba(210,200,180,.9)'; g.lineWidth = 4; g.beginPath(); g.arc(px + bw * 1.3, y - bh * 0.38, bh * 0.18, -1.4, 1.4); g.stroke();
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(px, y - bh * 0.7, bw * 1.3, 4);
    }
    px += bw + 6 + R() * 10;
  }
}
function wandBild(raum) {
  var w = 1024, h = 512, c = leinwand(w, h), g = c.getContext('2d'), R = zuf(raum.id.length * 97 + 3), i, x, y;
  var art = raum.wand;
  function verlauf(a, b) { var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  if (art === 'balken' || art === 'alm' || art === 'dschungel') {
    verlauf(art === 'alm' ? '#7a5430' : art === 'dschungel' ? '#2e3a18' : '#4a2a14', art === 'alm' ? '#3a2410' : '#1a0e06');
    for (x = 0; x < w; x += 64 + R() * 20) { g.fillStyle = 'rgba(0,0,0,' + (0.15 + R() * 0.15) + ')'; g.fillRect(x, 0, 4, h); }
    if (art === 'alm') {   /* Fenster mit Bergen und Schnee */
      [[180, 90], [720, 90]].forEach(function (p) {
        var gx = p[0], gy = p[1], fw = 150, fh = 180, gr = g.createLinearGradient(0, gy, 0, gy + fh);
        gr.addColorStop(0, '#8ac4f0'); gr.addColorStop(1, '#e8f4ff'); g.fillStyle = gr; g.fillRect(gx, gy, fw, fh);
        g.fillStyle = '#f4f8ff'; g.beginPath(); g.moveTo(gx, gy + fh * 0.8); g.lineTo(gx + fw * 0.35, gy + fh * 0.35); g.lineTo(gx + fw * 0.55, gy + fh * 0.6); g.lineTo(gx + fw * 0.78, gy + fh * 0.28); g.lineTo(gx + fw, gy + fh * 0.7); g.lineTo(gx + fw, gy + fh); g.lineTo(gx, gy + fh); g.fill();
        g.fillStyle = '#7a9ab8'; g.beginPath(); g.moveTo(gx + fw * 0.35, gy + fh * 0.35); g.lineTo(gx + fw * 0.45, gy + fh * 0.55); g.lineTo(gx + fw * 0.25, gy + fh * 0.55); g.fill();
        g.strokeStyle = '#4a2a12'; g.lineWidth = 12; g.strokeRect(gx, gy, fw, fh); g.lineWidth = 6; g.beginPath(); g.moveTo(gx + fw / 2, gy); g.lineTo(gx + fw / 2, gy + fh); g.moveTo(gx, gy + fh / 2); g.lineTo(gx + fw, gy + fh / 2); g.stroke();
        g.fillStyle = '#c0302a'; for (i = 0; i < 8; i++) { g.fillRect(gx - 20 + (i % 2) * (fw + 20), gy - 10 + Math.floor(i / 2) * 50, 20, 40); }
      });
    }
    if (art === 'dschungel') {
      for (i = 0; i < 70; i++) { x = R() * w; y = R() * h * 0.7; g.fillStyle = 'hsla(' + (90 + R() * 40) + ',55%,' + (18 + R() * 22) + '%,.85)'; g.beginPath(); g.ellipse(x, y, 30 + R() * 40, 10 + R() * 14, R() * 3, 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(60,90,30,.9)'; g.lineWidth = 6; for (i = 0; i < 9; i++) { x = R() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 40, h * 0.3, x - 40, h * 0.5, x + 10, h * 0.75); g.stroke(); }
      bokeh(g, R, w, h, ['rgba(220,255,120,A)', 'rgba(255,240,150,A)'], 26, 0.1, 0.8);
    } else {
      regal(g, R, 60, 250, 360, '#2a160a'); regal(g, R, 600, 250, 360, '#2a160a'); regal(g, R, 80, 400, 320, '#2a160a'); regal(g, R, 620, 400, 330, '#2a160a');
      bokeh(g, R, w, h, ['rgba(255,190,110,A)', 'rgba(255,220,150,A)', 'rgba(255,150,80,A)'], 22, 0.05, 0.5);
    }
  } else if (art === 'hafen') {
    verlauf('#1e3048', '#0a121c');
    for (y = 0; y < h; y += 36) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y, w, 3); }
    [[230, 150], [790, 150]].forEach(function (p) {   /* Bullaugen mit Meer und Mond */
      var r = 78, gr = g.createLinearGradient(0, p[1] - r, 0, p[1] + r); gr.addColorStop(0, '#1a2a5a'); gr.addColorStop(0.55, '#3a5a9a'); gr.addColorStop(0.56, '#0a3a5a'); gr.addColorStop(1, '#06223a');
      g.fillStyle = gr; g.beginPath(); g.arc(p[0], p[1], r, 0, TAU); g.fill();
      g.fillStyle = '#fff4d0'; g.beginPath(); g.arc(p[0] + 26, p[1] - 30, 14, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,240,200,.5)'; g.lineWidth = 2; for (i = 0; i < 5; i++) { g.beginPath(); g.moveTo(p[0] - 40 + i * 6, p[1] + 10 + i * 8); g.lineTo(p[0] + 40 - i * 4, p[1] + 10 + i * 8); g.stroke(); }
      g.strokeStyle = '#c8a040'; g.lineWidth = 16; g.beginPath(); g.arc(p[0], p[1], r, 0, TAU); g.stroke();
      for (i = 0; i < 8; i++) { var wk = i / 8 * TAU; g.fillStyle = '#8a6a20'; g.beginPath(); g.arc(p[0] + Math.cos(wk) * r, p[1] + Math.sin(wk) * r, 4, 0, TAU); g.fill(); }
    });
    /* Steuerrad in der Mitte */
    g.strokeStyle = '#6a3e1a'; g.lineWidth = 12; g.beginPath(); g.arc(512, 170, 70, 0, TAU); g.stroke();
    for (i = 0; i < 8; i++) { var w2 = i / 8 * TAU; g.lineWidth = 8; g.beginPath(); g.moveTo(512, 170); g.lineTo(512 + Math.cos(w2) * 100, 170 + Math.sin(w2) * 100); g.stroke(); }
    g.fillStyle = '#8a5a2a'; g.beginPath(); g.arc(512, 170, 16, 0, TAU); g.fill();
    regal(g, R, 80, 420, 330, '#1a1008'); regal(g, R, 620, 420, 330, '#1a1008');
    bokeh(g, R, w, h, ['rgba(255,210,120,A)', 'rgba(140,200,255,A)'], 18, 0.0, 0.6);
  } else if (art === 'stein') {
    verlauf('#3a3030', '#120c0a');
    for (y = 0; y < h; y += 52) for (x = (y / 52) % 2 ? -50 : 0; x < w; x += 100) {
      var v = 0.6 + R() * 0.4; g.fillStyle = 'rgba(' + Math.round(90 * v) + ',' + Math.round(78 * v) + ',' + Math.round(70 * v) + ',1)'; g.fillRect(x + 3, y + 3, 94, 46);
      g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x + 3, y + 3, 94, 6);
    }
    [180, 840].forEach(function (fx) {   /* Fackeln */
      g.fillStyle = '#3a2414'; g.fillRect(fx - 8, 200, 16, 90);
      var gr = g.createRadialGradient(fx, 170, 4, fx, 170, 120); gr.addColorStop(0, 'rgba(255,240,170,1)'); gr.addColorStop(0.25, 'rgba(255,150,40,.8)'); gr.addColorStop(1, 'rgba(255,90,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(fx, 170, 120, 0, TAU); g.fill();
    });
    /* Wappenbanner (ohne echtes Wappen: nur ein Würfel) */
    g.fillStyle = '#8a1a22'; g.beginPath(); g.moveTo(440, 40); g.lineTo(584, 40); g.lineTo(584, 250); g.lineTo(512, 300); g.lineTo(440, 250); g.closePath(); g.fill();
    g.strokeStyle = '#e8c25a'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#f4ead6'; g.fillRect(482, 120, 60, 60); g.fillStyle = '#8a1a22'; [[497, 135], [527, 165], [512, 150]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 6, 0, TAU); g.fill(); });
  } else if (art === 'strand') {
    var gs = g.createLinearGradient(0, 0, 0, h); gs.addColorStop(0, '#2a1a5a'); gs.addColorStop(0.35, '#c84a6a'); gs.addColorStop(0.6, '#ffb060'); gs.addColorStop(0.62, '#2a6a9a'); gs.addColorStop(1, '#0a2a4a');
    g.fillStyle = gs; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,230,150,.95)'; g.beginPath(); g.arc(512, 300, 60, Math.PI, 0); g.fill();
    g.strokeStyle = 'rgba(255,210,140,.5)'; g.lineWidth = 3; for (i = 0; i < 8; i++) { g.beginPath(); g.moveTo(420 + i * 4, 330 + i * 12); g.lineTo(604 - i * 4, 330 + i * 12); g.stroke(); }
    [[90, 1], [930, -1]].forEach(function (p) {   /* Palmen */
      g.strokeStyle = '#1a0e14'; g.lineWidth = 18; g.beginPath(); g.moveTo(p[0], h); g.quadraticCurveTo(p[0] + p[1] * 40, h * 0.5, p[0] + p[1] * 10, h * 0.2); g.stroke();
      g.fillStyle = '#1a0e14'; for (i = 0; i < 7; i++) { var a = -Math.PI / 2 + (i - 3) * 0.45; g.beginPath(); g.ellipse(p[0] + p[1] * 10 + Math.cos(a) * 70, h * 0.2 + Math.sin(a) * 40 + 30, 80, 14, a, 0, TAU); g.fill(); }
    });
    g.strokeStyle = 'rgba(30,20,20,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 60); g.quadraticCurveTo(w / 2, 150, w, 60); g.stroke();
    for (i = 0; i < 24; i++) { var t2 = i / 23, lx = t2 * w, ly = 60 + Math.sin(t2 * Math.PI) * 45; var gl = g.createRadialGradient(lx, ly + 8, 0, lx, ly + 8, 20); gl.addColorStop(0, ['rgba(255,230,120,1)', 'rgba(255,120,160,1)', 'rgba(120,230,255,1)'][i % 3]); gl.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = gl; g.beginPath(); g.arc(lx, ly + 8, 20, 0, TAU); g.fill(); }
  } else if (art === 'zirkus') {
    for (x = 0; x < w; x += 64) { g.fillStyle = (x / 64) % 2 ? '#f4ead6' : '#c8202a'; g.fillRect(x, 0, 64, h); }
    var gz = g.createLinearGradient(0, 0, 0, h); gz.addColorStop(0, 'rgba(0,0,0,.1)'); gz.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = gz; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8c25a'; g.fillRect(0, 40, w, 14);
    for (i = 0; i < 26; i++) { var bx = 20 + i * 39; var gb = g.createRadialGradient(bx, 47, 0, bx, 47, 16); gb.addColorStop(0, 'rgba(255,250,210,1)'); gb.addColorStop(1, 'rgba(255,220,120,0)'); g.fillStyle = gb; g.beginPath(); g.arc(bx, 47, 16, 0, TAU); g.fill(); }
    bokeh(g, R, w, h, ['rgba(255,240,180,A)', 'rgba(255,120,160,A)'], 16, 0.2, 0.6);
  } else if (art === 'eis') {
    verlauf('#5a9ad0', '#0a2a5a');
    for (y = 0; y < h; y += 60) for (x = (y / 60) % 2 ? -60 : 0; x < w; x += 120) {
      var ge = g.createLinearGradient(x, y, x + 120, y + 60); ge.addColorStop(0, 'rgba(230,248,255,.35)'); ge.addColorStop(1, 'rgba(120,180,230,.15)');
      g.fillStyle = ge; g.fillRect(x + 3, y + 3, 114, 54); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.strokeRect(x + 3, y + 3, 114, 54);
    }
    for (i = 0; i < 9; i++) { x = 60 + i * 115; var kh = 80 + R() * 90; g.fillStyle = 'rgba(200,240,255,.55)'; g.beginPath(); g.moveTo(x - 18, h); g.lineTo(x, h - kh); g.lineTo(x + 18, h); g.fill(); }
    bokeh(g, R, w, h, ['rgba(200,240,255,A)', 'rgba(160,220,255,A)'], 26, 0.0, 0.7);
  } else if (art === 'spuk') {
    verlauf('#2a1440', '#06020c');
    g.fillStyle = '#1a0a24'; g.beginPath(); g.moveTo(420, 380); g.lineTo(420, 140); g.quadraticCurveTo(512, 40, 604, 140); g.lineTo(604, 380); g.fill();
    var gm = g.createRadialGradient(540, 150, 0, 540, 150, 60); gm.addColorStop(0, 'rgba(255,250,220,1)'); gm.addColorStop(0.5, 'rgba(230,220,255,.8)'); gm.addColorStop(1, 'rgba(200,180,255,0)');
    g.fillStyle = gm; g.beginPath(); g.arc(540, 150, 60, 0, TAU); g.fill();
    g.strokeStyle = '#4a3058'; g.lineWidth = 10; g.beginPath(); g.moveTo(512, 70); g.lineTo(512, 380); g.moveTo(420, 230); g.lineTo(604, 230); g.stroke();
    [150, 300, 724, 874].forEach(function (kx, k) {   /* Kerzen */
      var ky = 300 + (k % 2) * 40; g.fillStyle = '#e8dcc8'; g.fillRect(kx - 8, ky, 16, 70);
      var gk = g.createRadialGradient(kx, ky - 12, 0, kx, ky - 12, 50); gk.addColorStop(0, 'rgba(255,240,190,1)'); gk.addColorStop(0.2, 'rgba(255,190,90,.7)'); gk.addColorStop(1, 'rgba(255,150,60,0)');
      g.fillStyle = gk; g.beginPath(); g.arc(kx, ky - 12, 50, 0, TAU); g.fill();
    });
    g.strokeStyle = 'rgba(200,200,220,.25)'; g.lineWidth = 1; for (i = 0; i < 4; i++) { var sx = i < 2 ? 0 : w, sy = i % 2 ? 0 : 0; g.beginPath(); for (var k2 = 0; k2 < 7; k2++) { g.moveTo(sx, sy); g.lineTo(sx + (i < 2 ? 1 : -1) * (40 + k2 * 25), sy + 160 - k2 * 22); } g.stroke(); }
  } else if (art === 'weltall') {
    verlauf('#1a2230', '#06080c');
    g.fillStyle = '#000006'; g.beginPath(); var rx = 180, ry = 60, rw = 664, rh = 300, rr = 60;
    g.moveTo(rx + rr, ry); g.arcTo(rx + rw, ry, rx + rw, ry + rh, rr); g.arcTo(rx + rw, ry + rh, rx, ry + rh, rr); g.arcTo(rx, ry + rh, rx, ry, rr); g.arcTo(rx, ry, rx + rw, ry, rr); g.fill();
    for (i = 0; i < 260; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.3 + R() * 0.7) + ')'; g.fillRect(rx + R() * rw, ry + R() * rh, R() < 0.1 ? 2 : 1, R() < 0.1 ? 2 : 1); }
    var gp = g.createRadialGradient(700, 230, 10, 720, 250, 110); gp.addColorStop(0, '#ffcf8a'); gp.addColorStop(0.6, '#d8602a'); gp.addColorStop(1, '#3a1206');
    g.fillStyle = gp; g.beginPath(); g.arc(720, 250, 100, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,220,170,.6)'; g.lineWidth = 5; g.beginPath(); g.ellipse(720, 250, 160, 30, -0.25, 0, TAU); g.stroke();
    g.strokeStyle = '#8a96a8'; g.lineWidth = 14; g.beginPath(); g.moveTo(rx + rr, ry); g.arcTo(rx + rw, ry, rx + rw, ry + rh, rr); g.arcTo(rx + rw, ry + rh, rx, ry + rh, rr); g.arcTo(rx, ry + rh, rx, ry, rr); g.arcTo(rx, ry, rx + rw, ry, rr); g.stroke();
    for (i = 0; i < 12; i++) { g.fillStyle = ['#5affe8', '#ff5a8a', '#ffd85a'][i % 3]; g.beginPath(); g.arc(40 + (i % 2) * 70, 90 + Math.floor(i / 2) * 60, 7, 0, TAU); g.fill(); g.beginPath(); g.arc(w - 40 - (i % 2) * 70, 90 + Math.floor(i / 2) * 60, 7, 0, TAU); g.fill(); }
  }
  /* weicher Schleier unten (die Wand verschwimmt hinter dem Tisch) */
  var vs = g.createLinearGradient(0, h * 0.55, 0, h); vs.addColorStop(0, 'rgba(0,0,0,0)'); vs.addColorStop(1, cssC(rgb(raum.nebel), 0.85));
  g.fillStyle = vs; g.fillRect(0, 0, w, h);
  return c;
}

/* ───── Hackklotz: Hirnholz mit Jahresringen, Trockenrissen, Kerben vom Beil – außen die Rinde ───── */
function hirnholzBild(hell, dunkel, seed, n) {
  n = n || 768;
  var c = leinwand(n), g = c.getContext('2d'), R = zuf(seed || 13), a = rgb(hell), b = rgb(dunkel), img = g.createImageData(n, n), d = img.data;
  var G = 16, n1 = wert2(R, G), n2 = wert2(R, 64), risse = [], k, x, y;
  for (k = 0; k < 6; k++) risse.push({ w: R() * TAU, l: 0.3 + R() * 0.45, b: 0.006 + R() * 0.008 });
  var ringe = 24 + R() * 8, cx = (R() - 0.5) * 0.06, cy = (R() - 0.5) * 0.06;
  for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
    var u = x / n * 2 - 1, v = y / n * 2 - 1, r0 = Math.sqrt(u * u + v * v), i = (y * n + x) * 4;
    var uu = u - cx * (1 - r0), vv = v - cy * (1 - r0), r = Math.sqrt(uu * uu + vv * vv), w = Math.atan2(vv, uu), wu = (w / TAU + 0.5) * G;
    var rr = r + (glatt(n1, G, wu, r * 3) - 0.5) * 0.05 + (glatt(n2, 64, wu * 4, r * 12) - 0.5) * 0.012;
    var f = rr * ringe; f -= Math.floor(f);
    var spaet = f > 0.74 ? Math.sin((f - 0.74) / 0.26 * Math.PI) : 0;
    var t = 0.16 + spaet * 0.4 + clamp(1 - r * 1.6, 0, 1) * 0.16 + (glatt(n2, 64, wu * 2, r * 20) - 0.5) * 0.14;
    var col = mixC(a, b, clamp(t, 0, 1));
    if (r < 0.022) col = mixC(col, b, 0.7);
    for (k = 0; k < risse.length; k++) {
      var rs = risse[k]; if (r > rs.l || r < 0.03) continue;
      var dw = Math.abs(((w - rs.w + Math.PI * 3) % TAU) - Math.PI);
      if (dw * r < rs.b * (1 - r / rs.l)) col = mixC(col, [22, 11, 4], 0.85);
    }
    if (r0 > 0.92) col = mixC(col, a, 0.2);
    if (r0 > 0.962) { var rt = glatt(n2, 64, (Math.atan2(v, u) / TAU + 0.5) * 64 * 6 % 64, r0 * 40); col = mixC([66, 46, 30], [30, 20, 12], rt); }
    d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  for (k = 0; k < 44; k++) {   /* Kerben vom Holzhacken (nur am Rand, die Mitte deckt der Würfelteller) */
    var hr = 0.58 + R() * 0.32, hw = R() * TAU, px = (Math.cos(hw) * hr + 1) / 2 * n, py = (Math.sin(hw) * hr + 1) / 2 * n, wl = R() * TAU, l = n * (0.015 + R() * 0.035);
    var ax = Math.cos(wl) * l, ay = Math.sin(wl) * l;
    g.strokeStyle = 'rgba(34,18,6,.6)'; g.lineWidth = 1.4 + R() * 1.8; g.beginPath(); g.moveTo(px - ax, py - ay); g.lineTo(px + ax, py + ay); g.stroke();
    g.strokeStyle = 'rgba(255,236,200,.32)'; g.lineWidth = 1; g.beginPath(); g.moveTo(px - ax + 1.5, py - ay + 1.5); g.lineTo(px + ax + 1.5, py + ay + 1.5); g.stroke();
  }
  return c;
}
function rindeBild(seed) {
  var w = 256, h = 256, c = leinwand(w, h), g = c.getContext('2d'), R = zuf(seed || 9), img = g.createImageData(w, h), d = img.data, G = 16, n1 = wert2(R, G), n2 = wert2(R, 64);
  for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
    var fu = Math.abs(Math.sin((x / w * 18 + glatt(n1, G, x / w * G, y / h * 3) * 2.5) * Math.PI));
    var t = clamp(Math.pow(fu, 0.6) * 0.65 + glatt(n1, G, x / w * G, y / h * 4) * 0.25 + (glatt(n2, 64, x / w * 64, y / h * 12) - 0.5) * 0.35, 0, 1);
    var col = mixC([34, 24, 16], [124, 100, 76], t), i = (y * w + x) * 4;
    d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}
/* ───── Theke: Kassetten-Front ───── */
function paneelBild(a, seed) {
  var c = holzBild(a, '#0a0502', seed, 256), g = c.getContext('2d');
  for (var i = 0; i < 2; i++) {
    var x = i * 128 + 14, y = 34, w = 100, h = 188;
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y, w, h);
    g.lineWidth = 4;
    g.strokeStyle = 'rgba(255,230,190,.25)'; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y); g.lineTo(x + w, y); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.moveTo(x + w, y); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.stroke();
    var gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, 'rgba(255,220,170,.12)'); gr.addColorStop(1, 'rgba(0,0,0,.18)');
    g.fillStyle = gr; g.fillRect(x + 12, y + 12, w - 24, h - 24);
  }
  return c;
}

/* ═════════ Formen ═════════ */
function rundWuerfel(r) {   /* Würfel mit runden Kanten (dichte Punkte an den Kanten, Bild-Koordinaten bleiben je Seite 0…1) */
  var seg = 12, g = new T.BoxGeometry(1, 1, 1, seg, seg, seg), p = g.attributes.position, nrm = g.attributes.normal, uv = g.attributes.uv;
  function dicht(c) { var s = c < 0 ? -1 : 1; return s * 0.5 * Math.pow(Math.abs(c) * 2, 0.42); }
  var k, v = new T.Vector3(), inn = new T.Vector3(), d = new T.Vector3(), i = 0.5 - r;
  for (k = 0; k < p.count; k++) {
    v.set(dicht(p.getX(k)), dicht(p.getY(k)), dicht(p.getZ(k)));
    inn.set(clamp(v.x, -i, i), clamp(v.y, -i, i), clamp(v.z, -i, i));
    d.subVectors(v, inn);
    if (d.lengthSq() < 1e-10) d.set(nrm.getX(k), nrm.getY(k), nrm.getZ(k)); else d.normalize();
    p.setXYZ(k, (inn.x + d.x * r) * WG, (inn.y + d.y * r) * WG, (inn.z + d.z * r) * WG);
    nrm.setXYZ(k, d.x, d.y, d.z);
    uv.setXY(k, dicht(uv.getX(k) - 0.5) + 0.5, dicht(uv.getY(k) - 0.5) + 0.5);
  }
  g.computeBoundingSphere();
  return g;
}
/* BoxGeometry-Reihenfolge der Seiten: +x, -x, +y, -y, +z, -z → Zahlen (passend zu physik.SEITEN) */
var SEITE_ZAHL = [2, 5, 1, 6, 3, 4];

/* ═════════ Die Welt ═════════ */
function Welt(huelle, opts) {
  T = window.THREE; P = W.physik; LK = W.looks;
  opts = opts || {};
  this.huelle = huelle;
  this.handy = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || Math.min(screen.width, screen.height) < 600;
  var r = this.r = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: this.handy ? 'default' : 'high-performance' });
  if (window.SpielBilder) SpielBilder.drei(T, r, (function (w) { return function () { w.malen(); }; })(this));   // nach einem Handy-Ausfall: Licht und Spiegelungen neu
  r.setPixelRatio(Math.min(this.handy ? 1.75 : 2, window.devicePixelRatio || 1));
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.08;
  r.domElement.className = 'ww-3d';
  huelle.appendChild(r.domElement);
  this.raender = { oben: 70, unten: 200, seite: 6 };
  this.anims = []; this.wurfe = []; this.tot = false;

  var sz = this.szene = new T.Scene();
  this.cam = new T.PerspectiveCamera(30, 1, 0.1, 200);

  /* Spiegelungen: warmes Studio mit Lichtflächen (so glänzen die Würfel wie echt) */
  var es = new T.Scene(), kup = new T.Mesh(new T.SphereGeometry(10, 32, 16), new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true }));
  var kp = kup.geometry.attributes.position, kc = new Float32Array(kp.count * 3);
  for (var k = 0; k < kp.count; k++) { var hy = kp.getY(k) / 10, c = hy > 0 ? 0.35 + hy * 0.45 : 0.1 + (hy + 1) * 0.15; kc[k * 3] = c * 1.08; kc[k * 3 + 1] = c * 0.98; kc[k * 3 + 2] = c * 0.86; }
  kup.geometry.setAttribute('color', new T.BufferAttribute(kc, 3)); es.add(kup);
  [[4, 7, 5, 6, 3, 2.2], [-6, 5, 3, 4, 3, 1.3], [0, 9, 0, 7, 3, 2.4], [3, 2, -7, 5, 1.5, 0.9], [-4, 3, 7, 4, 1.5, 0.8]].forEach(function (p) {
    var m = new T.Mesh(new T.PlaneGeometry(p[3], p[4]), new T.MeshBasicMaterial({ color: new T.Color(p[5], p[5] * 0.95, p[5] * 0.86), side: T.DoubleSide }));
    m.position.set(p[0], p[1], p[2]); m.lookAt(0, 0, 0); es.add(m);
  });
  var pm = new T.PMREMGenerator(r);
  this.umgebung = pm.fromScene(es, 0.02).texture; pm.dispose();
  sz.environment = this.umgebung; sz.environmentIntensity = 0.85;

  /* Licht: Lampe über dem Teller (Lichtkegel mit weichen Schatten), warmes Grundlicht, farbiges Gegenlicht von hinten */
  this.hemi = new T.HemisphereLight(0xfff0dc, 0x241812, 0.55); sz.add(this.hemi);
  var sp = this.lampe = new T.SpotLight(0xffd6a0, 260, 40, 0.62, 0.55, 1.6);
  sp.position.set(1.2, 15, 3.5); sp.target.position.set(0, 0, -0.6);
  sp.castShadow = true; var sk = this.handy ? 1024 : 2048; sp.shadow.mapSize.set(sk, sk); sp.shadow.bias = -0.0004; sp.shadow.normalBias = 0.02; sp.shadow.radius = 4;
  sp.shadow.camera.near = 6; sp.shadow.camera.far = 30;
  sz.add(sp); sz.add(sp.target);
  this.gegen = new T.DirectionalLight(0xff9a5a, 0.9); this.gegen.position.set(-5, 6, -12); sz.add(this.gegen);
  this.fuell = new T.DirectionalLight(0xfff2e0, 0.35); this.fuell.position.set(0, 8, 14); sz.add(this.fuell);

  /* gemeinsame Formen + Bilder */
  this.glut = tex(glutBild()); this.ringTex = tex(ringBild());
  this.geoWuerfel = { 0.05: rundWuerfel(0.05), 0.12: rundWuerfel(0.12), 0.03: rundWuerfel(0.03), 0.04: rundWuerfel(0.04) };
  this.matCache = {};

  this.tisch = new T.Group(); sz.add(this.tisch);
  this.wuerfelGruppe = new T.Group(); sz.add(this.wuerfelGruppe);
  this.fx = new T.Group(); sz.add(this.fx);
  this.sitze = new T.Group(); sz.add(this.sitze);
  this.wuerfel = [];
  this.funken = new Funken(this);
  this.ray = new T.Raycaster();
  this.becher = null;
  this.fokusArt = 'fuenf';
  this.gegnerZahl = 1;

  this.grundWahl = opts.grund || 'raum';
  this.raumSetzen(opts.raum || 'dorfkrug');
  this.lookSetzen(opts.look || 'elfenbein');
  this.groesse();
}
W.Welt = Welt;

/* ───── Raum + Tisch ───── */
Welt.prototype.raumSetzen = function (id) {
  var raum = W.raum(id), sz = this.szene, self = this;
  this.raumDaten = raum;
  this.leereGruppe(this.tisch);
  var g = this.tisch;
  var grund = this.grundWahl && this.grundWahl !== 'raum' ? this.grundWahl : (GRUND_VON[raum.id] || 'rund');
  this.grund = grund;
  this.tischBauen(raum, grund);
  /* Rückwand */
  var wand = new T.Mesh(new T.PlaneGeometry(44, 22), new T.MeshBasicMaterial({ map: tex(wandBild(raum)), toneMapped: false }));
  wand.position.set(0, 4.5, -14); g.add(wand);
  this.wandMat = wand.material;
  /* Krüge, Kerze und Deckel-Stapel als Deko am Rand */
  this.deko(raum);
  /* Licht je Wirtshaus */
  this.lampe.color.set(raum.licht); this.gegen.color.set(raum.gegen);
  this.szene.background = new T.Color(raum.nebel);
  this.deckelTex = tex(deckelBild(raum.sym, '#b0302a', raum.id.length));
  this.sitzeAufbauen();
  this.malen();
  void sz; void self;
};
/* ───── Untergrund: runder Wirtshaustisch, Hackklotz oder Theke ───── */
W.GRUENDE = [
  { id: 'raum', n: 'Passend zum Wirtshaus', sym: '🏠' },
  { id: 'rund', n: 'Runder Tisch', sym: '🪑' },
  { id: 'hackklotz', n: 'Hackklotz', sym: '🪓' },
  { id: 'theke', n: 'Theke', sym: '🍺' }
];
var GRUND_VON = { alm: 'hackklotz', burg: 'hackklotz', dschungel: 'hackklotz', hafen: 'theke', strand: 'theke', weltall: 'theke' };
Welt.prototype.grundSetzen = function (id) { this.grundWahl = id || 'raum'; this.raumSetzen(this.raumDaten.id); this.groesse(); };
function messing() { return new T.MeshStandardMaterial({ color: 0xe0b860, metalness: 1, roughness: 0.2 }); }
function schatten(o) { o.traverse(function (c) { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; }
Welt.prototype.tischBauen = function (raum, grund) {
  var g = this.tisch, n = this.handy ? 512 : 768, gold = true, bodenMat = null, bandeBild = null, i;
  /* Dielenboden tief unten */
  var dtex = tex(holzBild('#3a2414', '#120a04', 17, 256), true); dtex.repeat.set(6, 6);
  var dielen = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshStandardMaterial({ map: dtex, roughness: 0.8, color: 0x9a8a80 }));
  dielen.rotation.x = -Math.PI / 2; dielen.position.y = -6.5; dielen.receiveShadow = true; g.add(dielen);

  if (grund === 'hackklotz') {
    /* ein dicker Baumstamm: oben Hirnholz mit Jahresringen, an der Seite Rinde und ein Eisenreif mit Nieten */
    var R0 = TISCH + 0.25, htop = tex(hirnholzBild('#e2bb88', '#7a4a22', 5 + raum.id.length, n));
    var oben = new T.Mesh(new T.CircleGeometry(R0, 96), new T.MeshPhysicalMaterial({ map: htop, roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.5 }));
    oben.rotation.x = -Math.PI / 2; oben.position.y = -0.25; oben.receiveShadow = true; g.add(oben);
    var rinde = tex(rindeBild(9), true); rinde.repeat.set(7, 1);
    var stamm = new T.Mesh(new T.CylinderGeometry(R0, R0 + 0.7, 6.3, 96, 1, true), new T.MeshStandardMaterial({ map: rinde, roughness: 0.95 }));
    stamm.position.y = -3.4; stamm.receiveShadow = true; stamm.castShadow = true; g.add(stamm);
    var wulst = new T.Mesh(new T.TorusGeometry(R0 - 0.03, 0.09, 10, 120), new T.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.9 }));
    wulst.rotation.x = Math.PI / 2; wulst.position.y = -0.3; g.add(wulst);
    var eisen = new T.MeshStandardMaterial({ color: 0x404046, metalness: 0.9, roughness: 0.42 });
    var reif = new T.Mesh(new T.CylinderGeometry(R0 + 0.12, R0 + 0.17, 0.42, 96, 1, true), eisen);
    reif.position.y = -1.3; reif.castShadow = true; g.add(reif);
    var nieten = new T.InstancedMesh(new T.SphereGeometry(0.075, 10, 8), eisen, 24), m4 = new T.Matrix4();
    for (i = 0; i < 24; i++) { var wn = i / 24 * TAU; m4.makeTranslation(Math.cos(wn) * (R0 + 0.17), -1.3, Math.sin(wn) * (R0 + 0.17)); nieten.setMatrixAt(i, m4); }
    g.add(nieten);
    /* das Beil steckt im Klotz (Schneide unten im Holz, Stiel zeigt schräg nach außen) */
    var beil = new T.Group(), stahl = new T.MeshStandardMaterial({ color: 0x5a5e66, metalness: 0.95, roughness: 0.35 });
    var kopf = new T.Mesh(new T.BoxGeometry(0.28, 0.66, 0.15), stahl); kopf.position.y = 0.08; beil.add(kopf);
    var blatt = new T.Mesh(new T.BoxGeometry(0.62, 0.24, 0.11), new T.MeshStandardMaterial({ color: 0xc8ccd4, metalness: 1, roughness: 0.18 })); blatt.position.y = 0.04; beil.add(blatt);
    var stiel = new T.Mesh(new T.CylinderGeometry(0.075, 0.095, 2.4, 14), new T.MeshPhysicalMaterial({ color: 0xc8955a, roughness: 0.45, clearcoat: 0.35 }));
    var wi = 22 * Math.PI / 180; stiel.rotation.z = -(Math.PI / 2 - wi); stiel.position.set(Math.cos(wi) * 1.2, 0.34 + Math.sin(wi) * 1.2, 0); beil.add(stiel);
    beil.position.set(4.5, -0.25, -0.7); beil.rotation.y = -0.7; beil.scale.setScalar(1.6); g.add(schatten(beil));
    var span = new T.BoxGeometry(0.28, 0.025, 0.1), spMat = new T.MeshStandardMaterial({ color: 0xe8c898, roughness: 0.8 }), Rs = zuf(77);
    for (i = 0; i < 8; i++) { var sp = new T.Mesh(span, spMat); sp.position.set(3.7 + Rs() * 1.6, -0.235, -1.9 + Rs() * 1.6); sp.rotation.set(0, Rs() * TAU, (Rs() - 0.5) * 0.3); sp.castShadow = true; g.add(sp); }
    /* die Würfelmulde: dunkleres, geöltes Hirnholz (dieselben Ringe, nur innen) */
    var ft = htop.clone(), rp = (RAND + 0.05) / R0; ft.repeat.set(rp, rp); ft.offset.set((1 - rp) / 2, (1 - rp) / 2); ft.needsUpdate = true;
    bodenMat = new T.MeshPhysicalMaterial({ map: ft, roughness: 0.55, color: 0xa88a78, clearcoat: 0.4, clearcoatRoughness: 0.35 });
    bandeBild = holzBild('#d8a870', '#7a4c24', 11, 256);
    gold = false;
  } else if (grund === 'theke') {
    /* lange, lackierte Theke mit Messing-Handlauf, Zapfanlage und Flaschenregal dahinter */
    var tt = tex(holzBild(raum.holz[0], raum.holz[1], 7 + raum.id.length), true); tt.repeat.set(0.085, 0.085);
    var sh = new T.Shape(), x0 = -11, y0 = -5.6, bw = 22, bh = 10.6, rr = 0.9;
    sh.moveTo(x0 + rr, y0); sh.lineTo(x0 + bw - rr, y0); sh.quadraticCurveTo(x0 + bw, y0, x0 + bw, y0 + rr); sh.lineTo(x0 + bw, y0 + bh - rr);
    sh.quadraticCurveTo(x0 + bw, y0 + bh, x0 + bw - rr, y0 + bh); sh.lineTo(x0 + rr, y0 + bh); sh.quadraticCurveTo(x0, y0 + bh, x0, y0 + bh - rr); sh.lineTo(x0, y0 + rr); sh.quadraticCurveTo(x0, y0, x0 + rr, y0);
    var eg = new T.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.14, bevelSegments: 4, curveSegments: 10 });
    eg.rotateX(-Math.PI / 2); eg.translate(0, -0.89, 0);
    var platte = new T.Mesh(eg, new T.MeshPhysicalMaterial({ map: tt, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.07 }));
    platte.receiveShadow = true; platte.castShadow = true; g.add(platte);
    var ptex = tex(paneelBild(raum.holz[1], 8), true); ptex.repeat.set(8, 1);
    var front = new T.Mesh(new T.BoxGeometry(21.4, 6, 0.3), new T.MeshStandardMaterial({ map: ptex, roughness: 0.55 }));
    front.position.set(0, -3.95, 5.3); front.receiveShadow = true; g.add(front);
    var ms = messing();
    var stange = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 20.4, 20), ms); stange.rotation.z = Math.PI / 2; stange.position.set(0, -0.32, 6.08); g.add(stange);
    [-10.2, 10.2].forEach(function (x) { var kn = new T.Mesh(new T.SphereGeometry(0.17, 16, 12), ms); kn.position.set(x, -0.32, 6.08); g.add(kn); });
    for (i = 0; i < 6; i++) { var hal = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.5, 10), ms); hal.rotation.x = Math.PI / 2; hal.position.set(-9 + i * 3.6, -0.32, 5.85); g.add(hal); }
    /* Zapfanlage mit zwei Hähnen */
    var zap = new T.Group(), schwarz = new T.MeshPhysicalMaterial({ color: 0x1a1a1a, roughness: 0.25, clearcoat: 1 }), porz = new T.MeshPhysicalMaterial({ color: 0xf4ecdc, roughness: 0.2, clearcoat: 1 });
    var sa = new T.Mesh(new T.CylinderGeometry(0.2, 0.28, 2.1, 24), ms); sa.position.y = 1.05; zap.add(sa);
    var bal = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 1.9, 20), ms); bal.rotation.z = Math.PI / 2; bal.position.y = 2.1; zap.add(bal);
    [-0.95, 0.95].forEach(function (x) { var k2 = new T.Mesh(new T.SphereGeometry(0.19, 16, 12), ms); k2.position.set(x, 2.1, 0); zap.add(k2); });
    [-0.6, 0.6].forEach(function (x) {
      var hahn = new T.Mesh(new T.CylinderGeometry(0.07, 0.09, 0.5, 12), ms); hahn.position.set(x, 1.85, 0.12); zap.add(hahn);
      var auslauf = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.3, 10), ms); auslauf.rotation.x = Math.PI / 2; auslauf.position.set(x, 1.62, 0.25); zap.add(auslauf);
      var griff = new T.Mesh(new T.CylinderGeometry(0.07, 0.1, 0.7, 14), schwarz); griff.position.set(x, 2.55, 0.05); zap.add(griff);
      var kn = new T.Mesh(new T.SphereGeometry(0.12, 14, 10), porz); kn.position.set(x, 2.93, 0.05); zap.add(kn);
    });
    var tropf = new T.Mesh(new T.BoxGeometry(2.2, 0.1, 0.9), new T.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 1, roughness: 0.35 })); tropf.position.set(0, 0.05, 0.3); zap.add(tropf);
    zap.position.set(7.6, -0.25, -3.0); zap.rotation.y = -0.35; g.add(schatten(zap));
    /* Flaschenregal hinter den Gästen */
    var regalMat = new T.MeshStandardMaterial({ map: tex(holzBild(raum.holz[1], '#0a0502', 19, 256), true), roughness: 0.6 });
    [0.6, 3.0].forEach(function (y) { var br = new T.Mesh(new T.BoxGeometry(26, 0.18, 1.4), regalMat); br.position.set(0, y, -10.6); br.receiveShadow = true; g.add(br); });
    var fprof = [[0.001, 0], [0.32, 0], [0.34, 0.05], [0.34, 1.0], [0.3, 1.15], [0.14, 1.32], [0.12, 1.6], [0.14, 1.64], [0.001, 1.66]].map(function (p) { return new T.Vector2(p[0], p[1]); });
    var fl = new T.InstancedMesh(new T.LatheGeometry(fprof, 16), new T.MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04 }), 32);
    var mm = new T.Matrix4(), farben = [0x2a6a2a, 0x6a3a12, 0x9a1a1a, 0x1a3a7a, 0xd8962a, 0x4a1a5a, 0xc8dce8], Rf = zuf(23), k = 0;
    [0.69, 3.09].forEach(function (y) { for (var x = -12; x <= 12 && k < 32; x += 1.65) { var s = 0.85 + Rf() * 0.35; mm.makeScale(s, s * (0.85 + Rf() * 0.4), s).setPosition(x + Rf() * 0.4, y, -10.6 + (Rf() - 0.5) * 0.5); fl.setMatrixAt(k, mm); fl.setColorAt(k, new T.Color(farben[Math.floor(Rf() * farben.length)])); k++; } });
    fl.count = k; g.add(fl);
  } else {
    /* runder Wirtshaus-Tisch mit dicker, abgerundeter Kante */
    var htex = tex(holzBild(raum.holz[0], raum.holz[1], 3 + raum.id.length), true); htex.repeat.set(1.2, 1.2);
    var rund = new T.Mesh(new T.CylinderGeometry(TISCH, TISCH, 0.5, 96), new T.MeshPhysicalMaterial({ map: htex, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.25 }));
    rund.position.set(0, -0.5, 0); rund.receiveShadow = true; rund.castShadow = true; g.add(rund);
    var kante = new T.Mesh(new T.TorusGeometry(TISCH, 0.27, 16, 120), new T.MeshPhysicalMaterial({ color: new T.Color(raum.holz[1]).lerp(new T.Color(raum.holz[0]), 0.35), roughness: 0.35, clearcoat: 0.7 }));
    kante.rotation.x = Math.PI / 2; kante.position.y = -0.5; kante.receiveShadow = true; g.add(kante);
    var fuss = new T.Mesh(new T.CylinderGeometry(0.9, 1.6, 6, 32), new T.MeshStandardMaterial({ color: new T.Color(raum.holz[1]), roughness: 0.6 }));
    fuss.position.y = -3.7; g.add(fuss);
  }
  /* Würfelteller: Filz (oder geölte Mulde beim Hackklotz) + gedrechselte Bande */
  if (!bodenMat) { var ftex = tex(filzBild(raum.filz, 5), true); ftex.repeat.set(3, 3); bodenMat = new T.MeshStandardMaterial({ map: ftex, roughness: 0.95 }); }
  var boden = new T.Mesh(new T.CircleGeometry(RAND + 0.05, 64), bodenMat);
  boden.rotation.x = -Math.PI / 2; boden.position.y = -0.002; boden.receiveShadow = true; g.add(boden);
  var prof = [[RAND + 0.02, -0.26], [RAND, -0.02], [RAND, 0.32], [RAND + 0.08, 0.52], [RAND + 0.3, 0.62], [RAND + 0.55, 0.55], [RAND + 0.7, 0.3], [RAND + 0.74, -0.26]]
    .map(function (p) { return new T.Vector2(p[0], p[1]); });
  var btex = tex(bandeBild || holzBild(raum.bande, '#1a0c04', 11, 256), true); btex.repeat.set(8, 1);
  var bande = new T.Mesh(new T.LatheGeometry(prof, 96), new T.MeshPhysicalMaterial({ map: btex, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1, side: T.DoubleSide }));
  bande.castShadow = true; bande.receiveShadow = true; g.add(bande);
  var zier = new T.Mesh(new T.TorusGeometry(RAND + 0.31, gold ? 0.025 : 0.04, 8, 120), gold ? new T.MeshStandardMaterial({ color: 0xe8c25a, metalness: 1, roughness: 0.25 }) : new T.MeshStandardMaterial({ color: 0x404046, metalness: 0.9, roughness: 0.42 }));
  zier.rotation.x = Math.PI / 2; zier.position.y = 0.63; g.add(zier);
  this.teller = [boden, bande, zier];
  if (this.mxAn) this.teller.forEach(function (m) { m.visible = false; });
};
Welt.prototype.deko = function (raum) {
  var g = this.tisch;
  /* Bierkrug (Glas mit Schaum) links vorn, Saftglas rechts hinten – Glas als leicht durchsichtiger, glänzender Mantel */
  function krug(x, z, saft) {
    var k = new T.Group();
    var glas = new T.Mesh(new T.CylinderGeometry(0.62, 0.55, 1.7, 32, 1, true), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.32, side: T.DoubleSide, clearcoat: 1, envMapIntensity: 2 }));
    glas.position.y = 0.85; k.add(glas);
    var inhalt = new T.Mesh(new T.CylinderGeometry(0.56, 0.5, 1.3, 32), new T.MeshPhysicalMaterial({ color: saft ? 0xff7a1a : 0xf0a020, roughness: 0.15, transparent: true, opacity: 0.85, clearcoat: 1 }));
    inhalt.position.y = 0.67; k.add(inhalt);
    if (!saft) { var schaum = new T.Mesh(new T.SphereGeometry(0.6, 24, 10, 0, TAU, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.9 })); schaum.scale.y = 0.45; schaum.position.y = 1.3; k.add(schaum); }
    var henkel = new T.Mesh(new T.TorusGeometry(0.38, 0.08, 10, 24, Math.PI), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.4 }));
    henkel.rotation.z = -Math.PI / 2; henkel.position.set(0.66, 0.9, 0); k.add(henkel);
    var deckel = new T.Mesh(new T.CylinderGeometry(0.9, 0.9, 0.04, 40), new T.MeshStandardMaterial({ map: tex(deckelBild(raum.sym, '#2a6ab0', 7)), roughness: 0.8 }));
    deckel.position.y = 0.02; deckel.receiveShadow = true; k.add(deckel);
    k.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    k.position.set(x, -0.25, z); g.add(k);
    return k;
  }
  krug(-4.85, 1.6, false); krug(-4.95, -0.5, true);
  /* Kerze in einem Messing-Halter rechts vorn */
  var kz = new T.Group();
  var halter = new T.Mesh(new T.CylinderGeometry(0.5, 0.6, 0.15, 28), new T.MeshStandardMaterial({ color: 0xc8a050, metalness: 1, roughness: 0.3 })); halter.position.y = 0.07; kz.add(halter);
  var kerze = new T.Mesh(new T.CylinderGeometry(0.26, 0.28, 1.1, 20), new T.MeshStandardMaterial({ color: 0xf6ecd8, roughness: 0.7 })); kerze.position.y = 0.7; kz.add(kerze);
  var flamme = new T.Sprite(new T.SpriteMaterial({ map: this.glut, color: 0xffc060, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
  flamme.scale.set(0.9, 1.3, 1); flamme.position.y = 1.5; kz.add(flamme);
  kz.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
  kz.position.set(4.5, -0.25, 2.7); g.add(kz);
  var kl = new T.PointLight(0xffb060, 6, 7, 1.6); kl.position.set(4.5, 1.6, 2.7); g.add(kl);
};
Welt.prototype.leereGruppe = function (gr) {
  while (gr.children.length) {
    var o = gr.children.pop();
    o.traverse(function (c) {
      if (c.geometry) c.geometry.dispose();
      [].concat(c.material || []).forEach(function (m) { if (m.map && !m.map.userData.bleibt) m.map.dispose(); if (m.dispose) m.dispose(); });
    });
  }
};

/* ───── Sitze: wo die Gegner sitzen, ihre Deckel-Stapel ───── */
Welt.prototype.sitzPos = function (i, n) {
  /* 0 = du (vorn, bei der Kamera); 1…3 = Gegner hinter dem Teller im Bogen */
  if (i === 0) return { x: 0, z: 6.2, w: 0 };
  if (this.grund === 'theke') {   /* an der Theke stehen die Gäste in einer Reihe dahinter */
    var xs = n === 1 ? [0] : n === 2 ? [-2.7, 2.7] : [-4.6, 0, 4.6], tx = xs[i - 1] || 0;
    return { x: tx, z: -6.1, w: Math.atan2(tx, 6.1) * 0.6 };
  }
  var winkel = n === 1 ? [0] : n === 2 ? [-0.5, 0.5] : [-0.85, 0, 0.85], a = winkel[i - 1] || 0, R = 6.6;
  return { x: Math.sin(a) * R, z: -Math.cos(a) * R, w: a };
};
Welt.prototype.sitzeAufbauen = function () {
  this.leereGruppe(this.sitze);
  this.figuren = [];
  var self = this, n = this.gegnerZahl;
  (this.gegnerDaten || []).forEach(function (gd, j) {
    var s = self.sitzPos(j + 1, n);
    var f = W.figuren ? W.figuren.baue(gd.tier, gd) : null;
    if (!f) return;
    f.g.position.set(s.x, -0.25, s.z);
    f.g.rotation.y = -s.w;
    self.sitze.add(f.g);
    self.figuren.push(f);
  });
  this.deckelStapel = [];
  this.malen();
};
Welt.prototype.gegnerSetzen = function (liste) {
  this.gegnerDaten = liste || [];
  this.gegnerZahl = Math.max(1, this.gegnerDaten.length);
  this.sitzeAufbauen();
  this.groesse();
};
Welt.prototype.figur = function (i) { return this.figuren && this.figuren[i] || null; };
/* Reaktion einer Figur (freude, aerger, denken, zwinkern, nicken, staunen, trommeln) */
Welt.prototype.reaktion = function (i, art) {
  var f = this.figur(i); if (!f || !f.reaktion) return;
  var self = this;
  f.reaktion(art, function (dauer, fn, fertig) { self.anim(dauer, fn, fertig); });
};

/* ───── Würfel-Looks (Material je Seite) ───── */
Welt.prototype.materialien = function (lk) {
  var key = lk.id + (lk.fotos ? ':' + lk.fotosStand : ''), c = this.matCache[key];
  if (c) return c;
  var self = this, mats = [];
  for (var s = 0; s < 6; s++) {
    var wert = SEITE_ZAHL[s], foto = lk.fotos && lk.fotos[wert - 1] || null;
    var b = LK.seite(lk, wert, foto), m;
    var map = tex(b.farbe), bump = new T.CanvasTexture(b.hoehe);
    var basis = { map: map, bumpMap: bump, bumpScale: foto ? 0 : 2.2 };
    if (foto) m = new T.MeshPhysicalMaterial({ map: map, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 });
    else if (lk.m === 'metall') m = new T.MeshPhysicalMaterial(Object.assign(basis, { metalness: 1, roughness: 0.26, envMapIntensity: 1.4, clearcoat: 0.4 }));
    else if (lk.m === 'glas') {
      if (self.handy) m = new T.MeshPhysicalMaterial(Object.assign(basis, { roughness: 0.06, transparent: true, opacity: 0.86, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6 }));
      else m = new T.MeshPhysicalMaterial(Object.assign(basis, { roughness: 0.05, transmission: 0.55, thickness: 0.8, ior: 1.5, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.5 }));
    }
    else if (lk.m === 'holz') m = new T.MeshPhysicalMaterial(Object.assign(basis, { roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.3 }));
    else if (lk.m === 'stein') m = new T.MeshPhysicalMaterial(Object.assign(basis, { roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.08 }));
    else if (lk.m === 'matt') m = new T.MeshStandardMaterial(Object.assign(basis, { roughness: 0.85 }));
    else if (lk.m === 'neon') m = new T.MeshPhysicalMaterial(Object.assign(basis, { roughness: 0.25, clearcoat: 1, emissive: 0xffffff, emissiveMap: tex(b.leucht), emissiveIntensity: 1.5 }));
    else m = new T.MeshPhysicalMaterial(Object.assign(basis, { roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 }));
    mats.push(m);
  }
  /* nur wenige Looks im Speicher halten */
  var keys = Object.keys(this.matCache);
  if (keys.length > 5) { var alt = keys[0]; this.matCache[alt].forEach(function (m) { ['map', 'bumpMap', 'emissiveMap'].forEach(function (t) { if (m[t]) m[t].dispose(); }); m.dispose(); }); delete this.matCache[alt]; }
  this.matCache[key] = mats;
  return mats;
};
Welt.prototype.lookSetzen = function (lk) {
  if (typeof lk === 'string') lk = LK.finde(lk) || LK.LISTE[0];
  this.look = lk;
  var mats = this.materialien(lk), geo = this.geoWuerfel[lk.kante || 0.12] || this.geoWuerfel[0.12];
  this.wuerfel.forEach(function (d) { d.bild.material = mats; d.bild.geometry = geo; });
  this.malen();
};
Welt.prototype.vergissLook = function (id) {
  var self = this;
  Object.keys(this.matCache).forEach(function (k) { if (k === id || k.indexOf(id + ':') === 0) { self.matCache[k].forEach(function (m) { ['map', 'bumpMap', 'emissiveMap'].forEach(function (t) { if (m[t]) m[t].dispose(); }); m.dispose(); }); delete self.matCache[k]; } });
};
/* n Würfel anlegen (gleich alle mit dem aktuellen Look) */
Welt.prototype.wuerfelZahl = function (n) {
  var mats = this.materialien(this.look), geo = this.geoWuerfel[this.look.kante || 0.12] || this.geoWuerfel[0.12];
  while (this.wuerfel.length < n) {
    var g = new T.Group(), bild = new T.Mesh(geo, mats);
    bild.castShadow = true; bild.receiveShadow = true; g.add(bild);
    /* goldener Schein unter gehaltenen Würfeln */
    var ring = new T.Mesh(new T.PlaneGeometry(1.9, 1.9), new T.MeshBasicMaterial({ map: this.ringTex, transparent: true, depthWrite: false, opacity: 0 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = -0.47; g.add(ring);
    this.wuerfelGruppe.add(g);
    this.wuerfel.push({ g: g, bild: bild, ring: ring, wert: 1, halt: false, i: this.wuerfel.length });
  }
  for (var i = 0; i < this.wuerfel.length; i++) this.wuerfel[i].g.visible = i < n;
  this.n = n;
};

/* ───── Lagen: Teller, Ablage vorn (du) und hinten (Gegner) ───── */
Welt.prototype.ablagePos = function (slot, sitz) {
  var x = (slot - 2) * 1.25;
  if (!sitz) return [x, -0.25 + WG / 2, 4.75];
  var s = this.sitzPos(sitz, this.gegnerZahl), tx = Math.cos(s.w), tz = Math.sin(s.w);
  var f = this.gegnerZahl > 2 ? 0.8 : this.gegnerZahl > 1 ? 0.85 : 1.1;
  if (this.grund === 'theke') return [s.x * 0.9 + (slot - 2) * (this.gegnerZahl > 2 ? 0.62 : f), -0.25 + WG / 2, -3.95];
  return [s.x * 0.68 + tx * (slot - 2) * f, -0.25 + WG / 2, s.z * 0.68 + tz * (slot - 2) * f];
};
/* Würfel sofort hinlegen (beim Laden eines Spielstands) – werte[5], halten[5] */
Welt.prototype.hinlegen = function (werte, halten, sitz) {
  this.wuerfelZahl(werte.length);
  var R = zuf(werte.join('').length * 31 + 7), self = this;
  var plaetze = [[-1.3, -0.6], [0.2, -1.4], [1.5, -0.2], [-0.2, 0.8], [1.2, 1.2]];
  werte.forEach(function (v, i) {
    var d = self.wuerfel[i]; d.wert = v; d.halt = !!(halten && halten[i]);
    var q = P.liegend(v, R() * TAU), p = d.halt ? self.ablagePos(i, sitz) : [plaetze[i][0], WG / 2, plaetze[i][1]];
    d.g.position.set(p[0], p[1], p[2]); d.g.quaternion.set(0, 0, 0, 1);
    d.bild.quaternion.set(q[0], q[1], q[2], q[3]);
    d.ring.material.opacity = d.halt ? 0.85 : 0;
  });
  this.malen();
};
/* Würfel ins Spiel: ausblenden (z. B. vor dem ersten Wurf) */
Welt.prototype.wuerfelWeg = function () { this.wuerfel.forEach(function (d) { d.g.visible = false; }); this.malen(); };

/* Wurf abspielen: werte = neue Zahlen der geworfenen Würfel, welche = Indizes, die geworfen werden; sitz = wer wirft */
Welt.prototype.werfen = function (werte, welche, sitz, fertig, opts) {
  opts = opts || {};
  var self = this, n = welche.length, R = Math.random;
  this.wuerfelZahl(Math.max(this.n || 0, werte.length));
  var s = this.sitzPos(sitz || 0, this.gegnerZahl);
  var dl = Math.sqrt(s.x * s.x + s.z * s.z) || 1;
  var von = [s.x / dl * RAND * 0.72, s.z / dl * RAND * 0.72], ziel = [-s.x / dl * 0.8 + (R() - 0.5), -s.z / dl * 0.8 + (R() - 0.5)];
  var wurf = P.werfen({ n: n, rand: RAND, von: von, ziel: ziel, R: R, kraft: opts.kraft || 1 });
  var dreh = [];
  welche.forEach(function (idx, j) {
    var d = self.wuerfel[idx], fin = wurf.ende[j].q;
    d.wert = werte[idx]; d.halt = false; d.g.visible = false;   /* erst im Becher, sichtbar sobald sie herausfliegen */
    var M = P.bildDrehung(fin, werte[idx], R);
    d.bild.quaternion.set(M[0], M[1], M[2], M[3]);
    d.ring.material.opacity = 0;
    dreh.push(d);
  });
  var klacker = P.klacker(wurf), kIdx = 0;
  /* der Becher kippt zuerst, dann fliegen die Würfel */
  this.becherKippen(von, ziel, sitz, function () {
    var t0 = 0;
    self.anim(wurf.zahl * wurf.dt, function (p, tSek) {
      var f = Math.min(wurf.zahl - 1, Math.floor(tSek / wurf.dt)), u = clamp(tSek / wurf.dt - f, 0, 1), f2 = Math.min(wurf.zahl - 1, f + 1), b = wurf.bilder;
      for (var j = 0; j < n; j++) {
        var o = (f * n + j) * 7, o2 = (f2 * n + j) * 7, d = dreh[j];
        d.g.visible = true;
        d.g.position.set(b[o] + (b[o2] - b[o]) * u, b[o + 1] + (b[o2 + 1] - b[o + 1]) * u, b[o + 2] + (b[o2 + 2] - b[o + 2]) * u);
        var qa = [b[o + 3], b[o + 4], b[o + 5], b[o + 6]], qb = [b[o2 + 3], b[o2 + 4], b[o2 + 5], b[o2 + 6]], q = P.qslerp(qa, qb, u);
        d.g.quaternion.set(q[0], q[1], q[2], q[3]);
      }
      while (kIdx < klacker.length && klacker[kIdx].t <= tSek) { if (self.onKlacker) self.onKlacker(klacker[kIdx].s); kIdx++; }
      void t0;
    }, function () { if (fertig) fertig(); }, 0, true);
  });
  this.schnell = true;
};
/* Würfel in die Ablage legen oder zurück in den Teller holen */
Welt.prototype.halten = function (i, an, sitz, fertig) {
  var d = this.wuerfel[i]; if (!d) return;
  d.halt = an;
  var start = d.g.position.clone(), qs = d.g.quaternion.clone(), ziel, self = this, qEnd;
  if (an) {
    d.tellerPos = start.clone(); d.tellerQ = qs.clone();
    var a = this.ablagePos(i, sitz); ziel = new T.Vector3(a[0], a[1], a[2]);
    /* in der Ablage gerade ausrichten: nur um die Hochachse drehen (die obere Zahl bleibt oben) */
    var qq = new T.Quaternion().copy(qs).multiply(d.bild.quaternion), seite = null, h = new T.Vector3();
    [[1, 0, 0], [0, 0, 1], [0, 1, 0]].some(function (ax) { h.set(ax[0], ax[1], ax[2]).applyQuaternion(qq); if (Math.abs(h.y) < 0.5) { seite = h.clone(); return true; } return false; });
    var yaw = seite ? Math.atan2(seite.x, seite.z) : 0, ziel90 = Math.round(yaw / (Math.PI / 2)) * (Math.PI / 2);
    qEnd = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), ziel90 - yaw).multiply(qs);
  } else {
    ziel = d.tellerPos ? d.tellerPos.clone() : new T.Vector3((i - 2) * 1.1, WG / 2, 0);
    qEnd = d.tellerQ ? d.tellerQ.clone() : qs.clone();
  }
  void self;
  this.anim(0.32, function (t) {
    var e = inaus(t);
    d.g.position.lerpVectors(start, ziel, e); d.g.position.y += Math.sin(t * Math.PI) * 1.1;
    d.g.quaternion.slerpQuaternions(qs, qEnd, e);
    d.ring.material.opacity = an ? e * 0.85 : (1 - e) * 0.85;
  }, fertig);
};
/* Würfel antippen: welcher Würfel liegt unter dem Finger? */
Welt.prototype.trefferWuerfel = function (x, y) {
  var r = this.r.domElement.getBoundingClientRect(), v = new T.Vector2((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  this.ray.setFromCamera(v, this.cam);
  var ziele = this.wuerfel.filter(function (d) { return d.g.visible; }).map(function (d) { return d.bild; });
  var hit = this.ray.intersectObjects(ziele, false)[0];
  if (hit) { for (var i = 0; i < this.wuerfel.length; i++) if (this.wuerfel[i].bild === hit.object) return i; }
  /* großzügig: nächster Würfel in der Nähe des Fingers (Bildschirm-Abstand) */
  var best = -1, bd = 1e9, self = this;
  this.wuerfel.forEach(function (d, i) {
    if (!d.g.visible) return;
    var p = d.g.position.clone().project(self.cam), px = (p.x + 1) / 2 * r.width + r.left, py = (1 - p.y) / 2 * r.height + r.top, dd = Math.hypot(px - x, py - y);
    if (dd < bd) { bd = dd; best = i; }
  });
  return bd < Math.max(34, r.width * 0.07) ? best : -1;
};
/* Würfel kurz hüpfen lassen (z. B. die, die zum gewählten Feld passen) und leuchten */
Welt.prototype.huepfen = function (liste, farbe) {
  var self = this;
  liste.forEach(function (i, k) {
    var d = self.wuerfel[i]; if (!d) return;
    var y0 = d.g.position.y;
    self.anim(0.5, function (t) { d.g.position.y = y0 + Math.sin(t * Math.PI) * 0.7; }, function () { d.g.position.y = y0; }, k * 0.06);
    self.funken.spruehen(d.g.position, farbe || 0xffd84a, 14, 0.9);
  });
};

/* ───── Becher ───── */
Welt.prototype.becherBauen = function () {
  if (this.becher) return this.becher;
  var g = new T.Group(), prof = [[0.001, 0], [0.92, 0], [0.98, 0.06], [1.14, 2.25], [1.18, 2.34], [1.06, 2.36], [1.02, 2.25], [0.88, 0.14], [0.001, 0.14]].map(function (p) { return new T.Vector2(p[0], p[1]); });
  var leder = tex(lederBild(4), true); leder.repeat.set(3, 1);
  var mantel = new T.Mesh(new T.LatheGeometry(prof, 48), new T.MeshPhysicalMaterial({ map: leder, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.4, side: T.DoubleSide }));
  mantel.castShadow = true; mantel.receiveShadow = true;
  var innen = new T.Mesh(new T.CylinderGeometry(1.0, 0.86, 2.15, 40, 1, true), new T.MeshStandardMaterial({ color: 0x140804, roughness: 1, side: T.BackSide }));
  innen.position.y = 1.2;
  var ring = new T.Mesh(new T.TorusGeometry(1.15, 0.05, 8, 48), new T.MeshStandardMaterial({ color: 0xe8c25a, metalness: 1, roughness: 0.25 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 2.3;
  var k = new T.Group(); k.add(mantel); k.add(innen); k.add(ring);
  g.add(k); g.visible = false; this.szene.add(g);
  this.becher = { g: g, k: k };
  return this.becher;
};
/* Fünferpasch: Becher erscheint am Rand beim Werfer, schüttelt kurz, kippt zum Teller hin – dann fliegen die Würfel */
Welt.prototype.becherKippen = function (von, ziel, sitz, weiter) {
  var b = this.becherBauen(), self = this;
  var dx = ziel[0] - von[0], dz = ziel[1] - von[1], dl = Math.sqrt(dx * dx + dz * dz) || 1;
  var richtung = Math.atan2(dx, dz);
  var px = von[0] - dx / dl * 1.4, pz = von[1] - dz / dl * 1.4;
  b.g.visible = true; b.g.position.set(px, 2.4, pz); b.g.rotation.set(0, richtung, 0); b.k.rotation.set(0, 0, 0); b.k.position.set(0, -1.1, 0);
  var gekippt = false;
  if (this.onSchuettel) this.onSchuettel();
  this.anim(0.62, function (t) {
    var schuett = t < 0.45 ? Math.sin(t * 60) * 0.12 * (1 - t / 0.45) : 0;
    b.g.position.y = 2.4 + Math.sin(t * 50) * (t < 0.45 ? 0.08 : 0);
    var kipp = t < 0.45 ? 0 : inaus((t - 0.45) / 0.55) * 1.95;
    b.k.rotation.set(kipp, 0, schuett);
    if (!gekippt && t > 0.72) { gekippt = true; weiter(); }
  }, function () {
    self.anim(0.5, function (t) { b.k.rotation.x = 1.95 * (1 - aus(t)); b.g.position.y = 2.4 + t * 2.5; b.g.position.x = px - dx / dl * t * 4; b.g.position.z = pz - dz / dl * t * 4; },
      function () { b.g.visible = false; }, 0.15);
  });
};

/* ═════════ Mäxchen: Becher auf dem Bierdeckel, zwei Würfel darunter ═════════
   Wie in echt: Becher und Deckel nimmt man zusammen in die Hand, schüttelt sie und reicht sie verdeckt weiter.
   Deckel, Becher und Würfel bewegen sich deshalb immer als ein Stück (mxSetze). */
var DK_H = 0.08, Q_UM = null, MX_STD = [{ x: -0.52, z: -0.08, y: 0.1 }, { x: 0.52, z: 0.1, y: -0.12 }];
var MX_INNEN = 1.45, MX_Y = -0.25, MX_BECHER = [1.55, 1.1, 1.55];   /* so weit (ab Becher-Mitte) dürfen Würfel-Ecken reichen, ohne durch die Becherwand zu stoßen */
/* Wie in echt: nach dem Knall liegen die zwei Würfel jedes Mal anders – verdreht, mal eng, mal weit auseinander */
function mxEcken(d) {
  var c = Math.cos(d.y), s = Math.sin(d.y), H = WG / 2;
  return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(function (k) { return [d.x + (k[0] * c + k[1] * s) * H, d.z + (-k[0] * s + k[1] * c) * H]; });
}
function mxTrennt(a, b) {   /* trennt eine Kante der beiden Quadrate sie voneinander? (dann berühren sie sich nicht) */
  var ea = mxEcken(a), eb = mxEcken(b), achsen = [[Math.cos(a.y), -Math.sin(a.y)], [Math.sin(a.y), Math.cos(a.y)], [Math.cos(b.y), -Math.sin(b.y)], [Math.sin(b.y), Math.cos(b.y)]];
  return achsen.some(function (ax) {
    var pa = ea.map(function (e) { return e[0] * ax[0] + e[1] * ax[1]; }), pb = eb.map(function (e) { return e[0] * ax[0] + e[1] * ax[1]; });
    return Math.max.apply(null, pa) + 0.05 < Math.min.apply(null, pb) || Math.max.apply(null, pb) + 0.05 < Math.min.apply(null, pa);
  });
}
function mxLageNeu(R) {
  for (var t = 0; t < 400; t++) {
    var L = [0, 1].map(function () { var r = Math.sqrt(R()) * 0.85, w = R() * TAU; return { x: Math.cos(w) * r, z: Math.sin(w) * r, y: R() * TAU }; });
    var drin = L.every(function (d) { return mxEcken(d).every(function (e) { return e[0] * e[0] + e[1] * e[1] <= MX_INNEN * MX_INNEN; }); });
    if (drin && mxTrennt(L[0], L[1])) return L;
  }
  return MX_STD;
}
Welt.prototype.mxPlatz = function (sitz) {
  var s = this.sitzPos(sitz, this.gegnerZahl), dl = Math.sqrt(s.x * s.x + s.z * s.z) || 1;
  var r = sitz ? 1.1 : 3.0;   /* bei den Gästen näher zur Mitte – sonst verdeckt der Becher ihre Pfoten (die verraten Flunkerer!) */
  return [s.x / dl * r, s.z / dl * r];   /* der Deckel liegt auf dem blanken Tisch vor dem, der dran ist */
};
Welt.prototype.mxStart = function () {
  this.wuerfelZahl(2);
  var b = this.becherBauen();
  if (!Q_UM) Q_UM = new T.Quaternion().setFromEuler(new T.Euler(Math.PI, 0, 0));
  if (!this.mxDeckel) {
    /* runder Bierdeckel aus Pappe: Rand weiß, oben das Wirtshaus-Zeichen */
    var pappe = new T.MeshStandardMaterial({ color: 0xf2e8d4, roughness: 0.92 });
    var dk = new T.Mesh(new T.CylinderGeometry(1.95, 1.95, DK_H, 56), [pappe, new T.MeshStandardMaterial({ map: this.deckelTex, roughness: 0.85 }), pappe]);
    dk.receiveShadow = true; dk.castShadow = true;
    this.mxDeckel = dk; this.szene.add(dk);
  } else this.mxDeckel.material[1].map = this.deckelTex;
  this.mxDeckel.visible = true;
  b.g.visible = true; b.g.scale.set(MX_BECHER[0], MX_BECHER[1], MX_BECHER[2]);
  this.mxAn = true; (this.teller || []).forEach(function (m) { m.visible = false; });   /* Mäxchen spielt man auf dem blanken Tisch */ b.k.position.set(0, -2.36, 0); b.k.rotation.set(0, 0, 0);
  this.mxBei(0, true);
};
Welt.prototype.mxEnde = function () {
  if (this.mxDeckel) this.mxDeckel.visible = false;
  this.mxAn = false; (this.teller || []).forEach(function (m) { m.visible = true; });
  if (this.becher) { this.becher.g.visible = false; this.becher.g.scale.setScalar(1); this.becher.k.position.set(0, -1.1, 0); this.becher.k.rotation.set(0, 0, 0); }
  this.malen();
};
/* Deckel-Mitte unten bei (x, y, z), alles zusammen um q geneigt */
Welt.prototype.mxSetze = function (x, y, z, q) {
  var dk = this.mxDeckel, bb = this.becher, v = new T.Vector3(), self = this;
  q = q || new T.Quaternion(); y += MX_Y;
  v.set(0, DK_H / 2, 0).applyQuaternion(q); dk.position.set(x + v.x, y + v.y, z + v.z); dk.quaternion.copy(q);
  v.set(0, DK_H, 0).applyQuaternion(q); bb.g.position.set(x + v.x, y + v.y, z + v.z); bb.g.quaternion.copy(q).multiply(Q_UM);
  (this.mxLage || MX_STD).forEach(function (o, i) {
    var d = self.wuerfel[i]; if (!d) return;
    v.set(o.x, DK_H + WG / 2, o.z).applyQuaternion(q);
    d.g.position.set(x + v.x, y + v.y, z + v.z); d.g.quaternion.copy(q);
  });
  this.mxGrund = [x, z];
};
/* Becher (umgedreht) + Deckel + Würfel an einen Platz stellen */
Welt.prototype.mxBei = function (sitz, sofort) {
  var p = this.mxPlatz(sitz);
  this.mxSitz = sitz; this.mxOffen = 0;
  this.mxSetze(p[0], 0, p[1]);
  if (sofort) this.malen();
};
/* neue Zahlen unterm Becher (nach dem Schütteln) */
Welt.prototype.mxWerte = function (a, b) {
  var self = this, R = Math.random, L = this.mxLage = mxLageNeu(R);
  [a, b].forEach(function (v, i) {
    var d = self.wuerfel[i]; d.wert = v; d.g.visible = true;
    var q = P.liegend(v, L[i].y); d.bild.quaternion.set(q[0], q[1], q[2], q[3]); d.ring.material.opacity = 0;
  });
  this.mxSetze(this.mxGrund[0], 0, this.mxGrund[1]);
};
/* Schütteln: Becher und Deckel zusammen hoch, kräftig rütteln, zurück auf den Tisch – klack! */
Welt.prototype.mxSchuetteln = function (a, b, fertig, dauer) {
  var self = this, p = this.mxGrund.slice(), d = dauer || 0.9, q = new T.Quaternion(), e = new T.Euler();
  this.wuerfel[0].g.visible = this.wuerfel[1].g.visible = false;
  this.mxOffen = 0;
  if (this.onSchuettel) this.onSchuettel();
  this.anim(d, function (t) {
    var hoch = Math.sin(clamp(t / 0.15, 0, 1) * Math.PI / 2) * (1 - clamp((t - 0.8) / 0.2, 0, 1));
    e.set(Math.sin(t * 52) * 0.16 * hoch, 0, Math.cos(t * 47) * 0.13 * hoch); q.setFromEuler(e);
    self.mxSetze(p[0] + Math.sin(t * 46) * 0.24 * hoch, hoch * 1.7 + Math.abs(Math.sin(t * 38)) * 0.28 * hoch, p[1] + Math.cos(t * 41) * 0.18 * hoch, q);
  }, function () {
    self.mxSetze(p[0], 0, p[1]);
    self.mxWerte(a, b);
    if (self.onKnall) self.onKnall();
    self.wackeln(0.12);
    if (fertig) fertig();
  });
};
/* Becher anheben (0 = zu, 1 = ganz offen) – er geht zum Gucker hin auf, der Deckel bleibt liegen */
Welt.prototype.mxHeben = function (t, sitz) {
  var bb = this.becher, p = this.mxGrund;
  var s = this.sitzPos(sitz == null ? this.mxSitz : sitz, this.gegnerZahl), dl = Math.sqrt(s.x * s.x + s.z * s.z) || 1;
  /* der Becher kippt um seine hintere Kante (vom Gucker weg) – vorn geht er auf */
  var nx = s.x / dl, nz = s.z / dl, w = t * 1.15, r = 1.18 * MX_BECHER[0];
  bb.g.position.set(p[0] - nx * r * (1 - Math.cos(w)), MX_Y + DK_H + r * Math.sin(w), p[1] - nz * r * (1 - Math.cos(w)));
  var achse = new T.Vector3(nz, 0, -nx), q = new T.Quaternion().setFromAxisAngle(achse, -w);
  bb.g.quaternion.copy(q.multiply(Q_UM));
  this.malen();
};
Welt.prototype.mxHebenAnim = function (bis, sitz, dauer, fertig) {
  var self = this, von = this.mxOffen || 0;
  this.anim(dauer || 0.35, function (t) { var x = von + (bis - von) * inaus(t); self.mxOffen = x; self.mxHeben(x, sitz); }, fertig);
};
/* Weiterreichen: Deckel samt Becher wird angehoben, rübergetragen und beim Nächsten abgesetzt */
Welt.prototype.mxWeiter = function (zu, fertig) {
  var self = this, p0 = this.mxGrund.slice(), z = this.mxPlatz(zu), q = new T.Quaternion();
  var dx = z[0] - p0[0], dz = z[1] - p0[1], dl = Math.sqrt(dx * dx + dz * dz) || 1, achse = new T.Vector3(dz / dl, 0, -dx / dl);
  if (this.mxOffen) this.mxSetze(p0[0], 0, p0[1]);
  this.mxOffen = 0;
  this.anim(0.9, function (t) {
    var e = inaus(clamp((t - 0.15) / 0.7, 0, 1));
    var y = 2.1 * Math.sin(clamp(t / 0.3, 0, 1) * Math.PI / 2) * (1 - inaus(clamp((t - 0.72) / 0.28, 0, 1)));
    q.setFromAxisAngle(achse, Math.sin(e * Math.PI) * 0.16);
    self.mxSetze(p0[0] + dx * e, y, p0[1] + dz * e, q);
  }, function () { self.mxBei(zu); if (self.onAblegen) self.onAblegen(); if (fertig) fertig(); });
};
/* Aufdecken für alle: Becher fliegt hoch, Würfel liegen offen auf dem Deckel */
Welt.prototype.mxAufdecken = function (fertig) {
  var bb = this.becher, p = this.mxGrund, p0 = bb.g.position.clone(), q0 = bb.g.quaternion.clone();
  var ziel = new T.Vector3(p[0] + 0.4, 3.6, p[1] - 1.4), qz = new T.Quaternion().setFromEuler(new T.Euler(Math.PI - 1.2, 0.8, 0.3));
  this.wuerfel[0].g.visible = this.wuerfel[1].g.visible = true;
  this.anim(0.7, function (t) { var e = aus(t); bb.g.position.lerpVectors(p0, ziel, e); bb.g.quaternion.slerpQuaternions(q0, qz, e); }, function () { if (fertig) fertig(); });
};
Welt.prototype.mxZu = function () { this.mxOffen = 0; if (this.becher) this.mxBei(this.mxSitz); this.malen(); };

/* ═════════ Bierdeckel-Stapel = Leben beim Mäxchen ═════════ */
Welt.prototype.deckelZeigen = function (leben) {
  var self = this;
  (this.deckelStapel || []).forEach(function (s) { s.forEach(function (m) { self.szene.remove(m); }); });
  this.deckelStapel = [];
  if (!leben) { this.malen(); return; }
  var mat = new T.MeshStandardMaterial({ map: this.deckelTex, roughness: 0.85 }), geo = new T.CylinderGeometry(0.62, 0.62, 0.07, 32);
  leben.forEach(function (n, sitz) {
    var s = self.sitzPos(sitz, self.gegnerZahl), stapel = [];
    var x = sitz === 0 ? -3.5 : s.x * 0.7 + Math.cos(s.w) * 2.1, z = sitz === 0 ? 4.1 : s.z * 0.7 + Math.sin(s.w) * 2.1;
    for (var i = 0; i < n; i++) {
      var m = new T.Mesh(geo, mat); m.position.set(x + Math.sin(i * 2.3) * 0.05, -0.22 + i * 0.075, z + Math.cos(i * 1.7) * 0.05); m.rotation.y = i * 0.7;
      m.castShadow = true; m.receiveShadow = true; self.szene.add(m); stapel.push(m);
    }
    self.deckelStapel[sitz] = stapel;
  });
  this.malen();
};
/* ein Deckel fliegt vom Stapel (Leben verloren) */
Welt.prototype.deckelWeg = function (sitz, fertig) {
  var st = this.deckelStapel && this.deckelStapel[sitz]; if (!st || !st.length) { if (fertig) fertig(); return; }
  var m = st.pop(), p0 = m.position.clone(), self = this;
  this.anim(0.8, function (t) { m.position.set(p0.x + t * 2.5, p0.y + Math.sin(t * Math.PI) * 3, p0.z + t * 1.5); m.rotation.x = t * 8; m.rotation.z = t * 5; m.scale.setScalar(1 - t * 0.6); },
    function () { self.szene.remove(m); if (fertig) fertig(); });
};

/* ═════════ Funken + Konfetti ═════════ */
function Funken(welt) {
  this.w = welt; this.max = 260;
  var geo = new T.BufferGeometry();
  this.pos = new Float32Array(this.max * 3); this.col = new Float32Array(this.max * 3);
  geo.setAttribute('position', new T.BufferAttribute(this.pos, 3)); geo.setAttribute('color', new T.BufferAttribute(this.col, 3));
  this.pts = new T.Points(geo, new T.PointsMaterial({ size: 0.42, map: welt.glut, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
  this.pts.frustumCulled = false;
  welt.szene.add(this.pts);
  this.t = [];
  /* Konfetti: kleine Papierschnipsel */
  this.kMax = 160;
  this.konf = new T.InstancedMesh(new T.PlaneGeometry(0.22, 0.13), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.6 }), this.kMax);
  this.konf.instanceMatrix.setUsage(T.DynamicDrawUsage); this.konf.count = 0; this.konf.frustumCulled = false;
  welt.szene.add(this.konf);
  this.k = [];
  this.m4 = new T.Matrix4(); this.q = new T.Quaternion(); this.e = new T.Euler(); this.s = new T.Vector3(1, 1, 1); this.v3 = new T.Vector3();
}
Funken.prototype.spruehen = function (p, farbe, n, kraft) {
  var c = new T.Color(farbe);
  for (var i = 0; i < n; i++) {
    if (this.t.length >= this.max) this.t.shift();
    var a = Math.random() * TAU, h = Math.random();
    this.t.push({ x: p.x, y: p.y + 0.2, z: p.z, vx: Math.cos(a) * (1 + Math.random() * 3) * kraft, vy: (3 + h * 5) * kraft, vz: Math.sin(a) * (1 + Math.random() * 3) * kraft, l: 0.6 + Math.random() * 0.6, l0: 1, c: c });
  }
  this.w.malen();
};
Funken.prototype.konfetti = function (n, mitte) {
  var farben = [0xff4a6a, 0xffd84a, 0x4ad0ff, 0x7aff6a, 0xff9a2a, 0xc87aff, 0xffffff];
  for (var i = 0; i < n; i++) {
    if (this.k.length >= this.kMax) this.k.shift();
    var a = Math.random() * TAU, r = Math.random() * 2;
    this.k.push({ x: (mitte ? mitte.x : 0) + Math.cos(a) * r, y: 2 + Math.random() * 2, z: (mitte ? mitte.z : 0) + Math.sin(a) * r, vx: Math.cos(a) * (2 + Math.random() * 4), vy: 6 + Math.random() * 7, vz: Math.sin(a) * (2 + Math.random() * 4) - 1,
      rx: Math.random() * 6, ry: Math.random() * 6, wr: (Math.random() - 0.5) * 16, l: 2.2 + Math.random() * 1.4, c: new T.Color(farben[i % farben.length]) });
  }
  this.w.malen();
};
Funken.prototype.schritt = function (dt) {
  var t = this.t, i, k = 0;
  for (i = 0; i < t.length; i++) {
    var f = t[i]; f.l -= dt; if (f.l <= 0) continue;
    f.vy -= 14 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
    if (f.y < 0.05) { f.y = 0.05; f.vy *= -0.3; f.vx *= 0.7; f.vz *= 0.7; }
    t[k++] = f;
  }
  t.length = k;
  for (i = 0; i < this.max; i++) {
    if (i < t.length) { var g = t[i], a = Math.min(1, g.l * 2); this.pos[i * 3] = g.x; this.pos[i * 3 + 1] = g.y; this.pos[i * 3 + 2] = g.z; this.col[i * 3] = g.c.r * a; this.col[i * 3 + 1] = g.c.g * a; this.col[i * 3 + 2] = g.c.b * a; }
    else { this.pos[i * 3 + 1] = -99; }
  }
  this.pts.geometry.attributes.position.needsUpdate = true; this.pts.geometry.attributes.color.needsUpdate = true;
  var kk = this.k, n = 0;
  for (i = 0; i < kk.length; i++) {
    var c = kk[i]; c.l -= dt; if (c.l <= 0) continue;
    c.vy -= 9 * dt; c.vx *= 0.985; c.vz *= 0.985; if (c.vy < -2.4) c.vy = -2.4;
    c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.rx += c.wr * dt; c.ry += c.wr * 0.7 * dt;
    if (c.y < -0.2) { c.y = -0.2; c.vx = c.vz = 0; c.wr = 0; }
    kk[n++] = c;
  }
  kk.length = n;
  for (i = 0; i < n; i++) {
    var q = kk[i]; this.e.set(q.rx, q.ry, 0); this.q.setFromEuler(this.e); this.v3.set(q.x, q.y, q.z);
    this.m4.compose(this.v3, this.q, this.s); this.konf.setMatrixAt(i, this.m4); this.konf.setColorAt(i, q.c);
  }
  this.konf.count = n; this.konf.instanceMatrix.needsUpdate = true; if (this.konf.instanceColor) this.konf.instanceColor.needsUpdate = true;
  return t.length > 0 || n > 0;
};

/* ═════════ Kamera, Größe, Malen ═════════ */
Welt.prototype.fokus = function (art) { this.fokusArt = art || 'fuenf'; this.groesse(); };
Welt.prototype.groesse = function () {
  var w = this.huelle.clientWidth || 360, h = this.huelle.clientHeight || 640;
  this.breite = w; this.hoehe = h;
  this.r.setSize(w, h, false);
  this.r.domElement.style.width = w + 'px'; this.r.domElement.style.height = h + 'px';
  var cam = this.cam, o = this.raender.oben, u = this.raender.unten, sr = this.raender.seite;
  var li = sr + (this.raender.links || 0), re = sr + (this.raender.rechts || 0);
  /* Bildmitte = Mitte des freien Bereichs (zwischen Leisten und Spielzettel), ohne Verzerrung */
  var xc = (li + (w - re)) / 2, yc = (o + (h - u)) / 2;
  var fw = 2 * Math.max(xc, w - xc), fh = 2 * Math.max(yc, h - yc);
  cam.aspect = fw / fh;
  cam.setViewOffset(fw, fh, fw / 2 - xc, fh / 2 - yc, w, h);
  sr = 0;
  /* was ins Bild muss */
  var punkte = [], self = this, n = this.gegnerZahl;
  var buehne = this.fokusArt === 'buehne', rr = buehne ? RAND * 0.78 : RAND + 0.75;   /* Bühne = nur die Würfel im Teller, ganz nah */
  for (var a = 0; a < 16; a++) { var ww = a / 16 * TAU; punkte.push(new T.Vector3(Math.cos(ww) * rr, 0.6, Math.sin(ww) * rr)); }
  if (buehne) n = 0;
  else if (this.fokusArt === 'fuenf') { punkte.push(new T.Vector3(-3.1, -0.3, 5.9), new T.Vector3(3.1, -0.3, 5.9)); }
  else { punkte.push(new T.Vector3(-4.8, 0, 4.6), new T.Vector3(0, 0, 3.4)); }
  for (var i = 1; i <= n; i++) { var s = self.sitzPos(i, n); punkte.push(new T.Vector3(s.x, 3.6, s.z), new T.Vector3(s.x - 1.2, 2.4, s.z), new T.Vector3(s.x + 1.2, 2.4, s.z)); }
  var ziel = new T.Vector3(0, 0.6, -0.9), dir = new T.Vector3(0, 0.8, 0.6).normalize();
  if (w > h * 1.15) dir.set(0, 0.72, 0.69).normalize();
  var lo = 6, hi = 80, v = new T.Vector3();
  for (var it = 0; it < 26; it++) {
    var d = (lo + hi) / 2;
    cam.position.copy(ziel).addScaledVector(dir, d); cam.lookAt(ziel); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    var ok = true;
    for (var k = 0; k < punkte.length && ok; k++) {
      v.copy(punkte[k]).project(cam);
      var px = (v.x + 1) / 2 * w, py = (1 - v.y) / 2 * h;
      if (px < li || px > w - re || py < o + 4 || py > h - u - 4) ok = false;
    }
    if (ok) hi = d; else lo = d;
  }
  cam.position.copy(ziel).addScaledVector(dir, hi); cam.lookAt(ziel); cam.updateProjectionMatrix();
  this.camBasis = { pos: cam.position.clone(), ziel: ziel.clone() };
  this.malen();
};
/* Kamera kurz nah an den Becher (fürs heimliche Reinschauen) und zurück */
Welt.prototype.camNah = function (an, dauer) {
  var self = this, cb = this.camBasis; if (!cb) return;
  var p = this.mxDeckel ? this.mxDeckel.position : new T.Vector3();
  var vonP = this.cam.position.clone(), vonZ = this.camZiel ? this.camZiel.clone() : cb.ziel.clone();
  var zuZ = an ? new T.Vector3(p.x, 0.4, p.z - 0.2) : cb.ziel.clone();
  var zuP = an ? new T.Vector3(p.x, 6.4, p.z + 5.2) : cb.pos.clone();
  this.anim(dauer || 0.45, function (t) {
    var e = inaus(t); self.cam.position.lerpVectors(vonP, zuP, e);
    self.camZiel = vonZ.clone().lerp(zuZ, e); self.cam.lookAt(self.camZiel);
  });
};
Welt.prototype.wackeln = function (st) {
  var self = this, cb = this.camBasis; if (!cb) return;
  var p0 = this.cam.position.clone();
  this.anim(0.3, function (t) { var a = (1 - t) * st; self.cam.position.set(p0.x + (Math.random() - 0.5) * a, p0.y + (Math.random() - 0.5) * a, p0.z); }, function () { self.cam.position.copy(p0); });
};
Welt.prototype.anim = function (dauer, fn, fertig, verz, sekunden) {
  this.anims.push({ d: dauer, fn: fn, fertig: fertig, t: -(verz || 0), sek: !!sekunden });
  this.malen();
};
Welt.prototype.malen = function () {
  if (this.laeuft || this.tot) return;
  this.laeuft = true; this.letzt = 0; this.letztGemalt = 0;
  var self = this;
  requestAnimationFrame(function f(t) { self.bild(t, f); });
};
Welt.prototype.bild = function (t, f) {
  if (this.tot) { this.laeuft = false; return; }
  var dt = this.letzt ? Math.min(0.05, (t - this.letzt) / 1000) : 0.016; this.letzt = t;
  var a = this.anims, k = 0, i;
  for (i = 0; i < a.length; i++) {
    var x = a[i]; x.t += dt;
    if (x.t < 0) { a[k++] = x; continue; }
    var p = Math.min(1, x.t / x.d);
    if (x.fn) x.fn(p, x.t);
    if (p >= 1) { if (x.fertig) x.fertig(); continue; }
    a[k++] = x;
  }
  if (a.length > i) for (var j = i; j < a.length; j++) a[k++] = a[j];
  a.length = k;
  var funk = this.funken.schritt(dt);
  if (this.figurenSchritt) this.figurenSchritt(dt);
  /* Akku: ohne rollende Würfel nur 30 Bilder je Sekunde */
  var eilig = this.anims.length > 0 && (this.schnell || funk || (this.fingerZeit && t - this.fingerZeit < 1500));
  if (eilig || !this.letztGemalt || t - this.letztGemalt > 30) { this.r.render(this.szene, this.cam); this.letztGemalt = t; }
  if (this.anims.length || funk || this.halt > 0) { requestAnimationFrame(f); if (this.halt > 0) this.halt -= dt; }
  else { this.laeuft = false; this.schnell = false; this.r.render(this.szene, this.cam); }
};
Welt.prototype.destroy = function () {
  this.tot = true;
  this.leereGruppe(this.tisch); this.leereGruppe(this.sitze);
  try { this.r.dispose(); this.r.forceContextLoss(); } catch (e) {}
  if (this.r.domElement.parentNode) this.r.domElement.parentNode.removeChild(this.r.domElement);
};
})();
/* 🎲 Würfel-Wirtshaus – Teil 5: die Stammgäste
   Tiere, die am runden Tisch sitzen – gebaut aus weichen Formen mit glänzenden Augen. Die Pfoten liegen immer auf
   der Tischkante (nie ein erhobener Arm). Sie blinzeln, freuen sich, ärgern sich, grübeln, staunen – und beim
   Mäxchen trommeln manche mit den Pfoten, wenn sie flunkern (aber nicht immer …). */
(function () {
'use strict';
var W = window.Wuerfel = window.Wuerfel || {};
var F = W.figuren = {};
var T, TAU = Math.PI * 2, PI = Math.PI;

/* Tierarten: fell, hell (Bauch/Schnauze), ohr, schnauze, nase, augen (Iris), extra */
F.TIERE = {
  baer: { n: 'Bär', fell: 0x8a5530, hell: 0xe2b98a, ohr: 'rund', schnauze: 'kurz', nase: 0x2a1810, kopf: [1, 0.95, 0.95] },
  fuchs: { n: 'Fuchs', fell: 0xe2702a, hell: 0xfff4e6, ohr: 'spitz', schnauze: 'spitz', nase: 0x1a1210, kopf: [1.05, 0.92, 0.95], iris: 0x6a4a1a },
  eule: { n: 'Eule', fell: 0x9a7a5a, hell: 0xf0e0c0, ohr: 'buschel', schnauze: 'schnabel', nase: 0xe8a030, kopf: [1.1, 1, 1], augenGross: true, iris: 0xffb020, bauchMuster: true },
  waschbaer: { n: 'Waschbär', fell: 0x8a8a92, hell: 0xeeeeee, ohr: 'rund', schnauze: 'spitz', nase: 0x141414, maske: 0x2a2a30, kopf: [1.05, 0.95, 0.95] },
  katze: { n: 'Katze', fell: 0xf0a060, hell: 0xfff4e6, ohr: 'spitz', schnauze: 'mini', nase: 0xff7a8a, kopf: [1.05, 0.95, 0.95], iris: 0x7ac040, streifen: true },
  hase: { n: 'Häsin', fell: 0xe8ddd0, hell: 0xffffff, ohr: 'lang', schnauze: 'mini', nase: 0xff8a9a, kopf: [1, 1, 0.95], iris: 0x8a5a3a },
  frosch: { n: 'Frosch', fell: 0x5ac04a, hell: 0xd8f0a0, ohr: 'keine', schnauze: 'breit', nase: 0x2a6a1a, kopf: [1.15, 0.85, 0.95], froschAugen: true },
  dachs: { n: 'Dachs', fell: 0x6a6a70, hell: 0xf4f4f4, ohr: 'klein', schnauze: 'spitz', nase: 0x141414, kopf: [1, 0.95, 1], streif: 0xffffff },
  schwein: { n: 'Schwein', fell: 0xffb0b8, hell: 0xffd0d4, ohr: 'klapp', schnauze: 'ruessel', nase: 0xe88a98, kopf: [1.05, 0.95, 0.95] },
  maus: { n: 'Maus', fell: 0xa8a0a0, hell: 0xf4ece8, ohr: 'gross', schnauze: 'mini', nase: 0xff8a9a, kopf: [1, 0.95, 0.95] },
  pinguin: { n: 'Pinguin', fell: 0x1e2230, hell: 0xffffff, ohr: 'keine', schnauze: 'schnabel', nase: 0xffa020, kopf: [1, 1, 1], gesichtHell: true },
  walross: { n: 'Walross', fell: 0x9a6a4a, hell: 0xd8a888, ohr: 'keine', schnauze: 'walross', nase: 0x3a2014, kopf: [1.1, 0.95, 1] },
  eisbaer: { n: 'Eisbär', fell: 0xf4f4f0, hell: 0xfffffa, ohr: 'rund', schnauze: 'kurz', nase: 0x1a1a1a, kopf: [1, 0.95, 0.95] },
  loewe: { n: 'Löwe', fell: 0xe8b050, hell: 0xfff0c8, ohr: 'rund', schnauze: 'kurz', nase: 0x5a2a1a, maehne: 0xa8501a, kopf: [1, 0.95, 0.95], iris: 0x8a6a1a },
  ziege: { n: 'Steinbock', fell: 0xc8a878, hell: 0xf0e0c8, ohr: 'klapp', schnauze: 'kurz', nase: 0x3a2a1a, horn: 0x6a5a48, kopf: [0.95, 1, 1], bart: true },
  schildkroete: { n: 'Schildkröte', fell: 0x8ac060, hell: 0xe8f0b0, ohr: 'keine', schnauze: 'mini', nase: 0x3a5a1a, panzer: 0x6a4a1a, kopf: [1, 0.95, 1] },
  drache: { n: 'Drache', fell: 0x4ab07a, hell: 0xf0e08a, ohr: 'spitz', schnauze: 'drache', nase: 0x1a4a2a, horn: 0xf0e0b0, kopf: [1.05, 0.95, 1.05], iris: 0xffa020 },
  fledermaus: { n: 'Fledermaus', fell: 0x5a4a6a, hell: 0xb8a0c8, ohr: 'riesig', schnauze: 'mini', nase: 0x2a1a2a, kopf: [1, 0.95, 0.95], iris: 0xff5a8a },
  robokatze: { n: 'Robo-Katze', fell: 0xb8c4d4, hell: 0xe8f0ff, ohr: 'spitz', schnauze: 'mini', nase: 0x5affe8, kopf: [1.05, 0.95, 0.95], metall: true, iris: 0x5affe8, antenne: true },
  papagei: { n: 'Papagei', fell: 0xe8302a, hell: 0xffd84a, ohr: 'keine', schnauze: 'krumm', nase: 0xf4ead6, kopf: [1, 1, 1], iris: 0xffffff, schopf: 0x2a8ae8 }
};

function stoff(farbe, rau, mehr) {
  var m = new T.MeshPhysicalMaterial({ color: farbe, roughness: rau == null ? 0.65 : rau, sheen: 0.6, sheenRoughness: 0.6, sheenColor: new T.Color(0xffffff) });
  if (mehr) for (var k in mehr) { if (m[k] && m[k].isColor && typeof mehr[k] === 'number') m[k].set(mehr[k]); else m[k] = mehr[k]; }
  return m;
}
function glanzStoff(farbe, rau) { return new T.MeshPhysicalMaterial({ color: farbe, roughness: rau == null ? 0.15 : rau, clearcoat: 1, clearcoatRoughness: 0.08 }); }
var GEO = null;
function geos() {
  if (GEO) return GEO;
  GEO = { k: new T.SphereGeometry(1, 28, 20), kk: new T.SphereGeometry(1, 16, 12), kegel: new T.ConeGeometry(1, 1, 20), zyl: new T.CylinderGeometry(1, 1, 1, 24), torus: new T.TorusGeometry(1, 0.22, 12, 32) };
  return GEO;
}
function teil(eltern, geo, mat, x, y, z, sx, sy, sz, rx, ry, rz) {
  var m = new T.Mesh(geo, mat);
  m.position.set(x || 0, y || 0, z || 0);
  m.scale.set(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy, sz == null ? (sx == null ? 1 : sx) : sz);
  m.rotation.set(rx || 0, ry || 0, rz || 0);
  m.castShadow = true;
  eltern.add(m);
  return m;
}

/* Hüte und Schmuck */
function zubehoer(kopf, art, farbe, F2) {
  var G = geos(), f = farbe || 0x2a2a3a, mat = stoff(f, 0.5), gold = new T.MeshStandardMaterial({ color: 0xe8c25a, metalness: 1, roughness: 0.25 });
  if (art === 'zylinder') { teil(kopf, G.zyl, mat, 0, 1.0, -0.05, 0.62, 0.9, 0.62); teil(kopf, G.zyl, mat, 0, 0.58, -0.05, 0.98, 0.06, 0.98); teil(kopf, G.zyl, stoff(0xc8302a, 0.5), 0, 0.7, -0.05, 0.64, 0.16, 0.64); }
  else if (art === 'muetze') { teil(kopf, G.k, mat, 0, 0.62, -0.05, 0.95, 0.42, 0.95); teil(kopf, G.zyl, mat, 0, 0.6, 0.62, 0.62, 0.06, 0.4, 0.25); teil(kopf, G.kk, mat, 0, 1.02, -0.05, 0.12); }
  else if (art === 'kapitaen') { teil(kopf, G.zyl, stoff(0xffffff, 0.4), 0, 0.82, -0.05, 0.86, 0.32, 0.86); teil(kopf, G.zyl, stoff(0x1a2240, 0.4), 0, 0.64, -0.05, 0.9, 0.14, 0.9); teil(kopf, G.zyl, stoff(0x111111, 0.2), 0, 0.6, 0.6, 0.56, 0.05, 0.36, 0.3); teil(kopf, G.kk, gold, 0, 0.84, 0.82, 0.13, 0.13, 0.06); }
  else if (art === 'krone') {
    teil(kopf, G.zyl, gold, 0, 0.86, -0.05, 0.6, 0.26, 0.6);
    for (var i = 0; i < 6; i++) { var w = i / 6 * TAU; teil(kopf, G.kegel, gold, Math.sin(w) * 0.55, 1.12, -0.05 + Math.cos(w) * 0.55, 0.13, 0.32, 0.13); teil(kopf, G.kk, glanzStoff([0xe0103a, 0x2458e0, 0x0fa85a][i % 3], 0.05), Math.sin(w) * 0.6, 0.86, -0.05 + Math.cos(w) * 0.6, 0.08); }
  }
  else if (art === 'zipfel') { teil(kopf, G.kegel, stoff(f, 0.6), 0.1, 1.15, -0.1, 0.75, 1.3, 0.75, -0.25, 0, -0.35); teil(kopf, G.torus, stoff(0xffffff, 0.8), 0, 0.6, -0.05, 0.78, 0.78, 0.78, PI / 2); teil(kopf, G.kk, stoff(0xffffff, 0.8), 0.62, 1.55, -0.3, 0.22); }
  else if (art === 'stroh') { var st = stoff(0xe8c878, 0.8); teil(kopf, G.zyl, st, 0, 0.62, -0.05, 1.35, 0.05, 1.35); teil(kopf, G.k, st, 0, 0.66, -0.05, 0.72, 0.42, 0.72); teil(kopf, G.zyl, stoff(0xe8302a, 0.5), 0, 0.72, -0.05, 0.73, 0.1, 0.73); }
  else if (art === 'schleife') { teil(kopf, G.kk, stoff(f, 0.4), -0.35, 0.82, 0.1, 0.26, 0.18, 0.12, 0, 0, 0.5); teil(kopf, G.kk, stoff(f, 0.4), -0.08, 0.88, 0.1, 0.26, 0.18, 0.12, 0, 0, -0.5); teil(kopf, G.kk, stoff(f, 0.4), -0.22, 0.85, 0.14, 0.1); }
  else if (art === 'helm') { var mt = new T.MeshStandardMaterial({ color: 0xb8c0c8, metalness: 1, roughness: 0.3 }); teil(kopf, G.k, mt, 0, 0.3, -0.05, 1.05, 0.9, 1.05); teil(kopf, G.zyl, mt, 0, 0.42, 0.95, 0.08, 0.7, 0.05); }
  else if (art === 'blume') { for (var b = 0; b < 5; b++) { var wb = b / 5 * TAU; teil(kopf, G.kk, stoff(f, 0.5), 0.55 + Math.cos(wb) * 0.14, 0.72 + Math.sin(wb) * 0.14, 0.35, 0.11, 0.11, 0.05); } teil(kopf, G.kk, stoff(0xffd84a, 0.4), 0.55, 0.72, 0.38, 0.08); }
  else if (art === 'hexenhut') { teil(kopf, G.zyl, mat, 0, 0.62, -0.05, 1.3, 0.05, 1.3); teil(kopf, G.kegel, mat, 0.1, 1.35, -0.1, 0.7, 1.5, 0.7, -0.15, 0, -0.2); teil(kopf, G.zyl, stoff(0xe8c25a, 0.4), 0, 0.72, -0.05, 0.72, 0.1, 0.72); }
  void F2;
}

/* ═════════ Figur bauen ═════════
   daten: { tier, hut, hutFarbe, brille, fliege, schal, schuerze, farbe (Akzent) } */
F.baue = function (tierId, daten) {
  T = window.THREE;
  daten = daten || {};
  var t = F.TIERE[tierId] || F.TIERE.baer, G = geos();
  var g = new T.Group(), koerper = new T.Group(), kopf = new T.Group();
  g.add(koerper); koerper.add(kopf);
  var fell = t.metall ? new T.MeshStandardMaterial({ color: t.fell, metalness: 0.85, roughness: 0.3 }) : stoff(t.fell, 0.7);
  var hell = t.metall ? new T.MeshStandardMaterial({ color: t.hell, metalness: 0.6, roughness: 0.35 }) : stoff(t.hell, 0.75);
  var dunkel = glanzStoff(t.nase, 0.2), rosa = stoff(0xff9aa8, 0.6);
  var weiss = glanzStoff(0xffffff, 0.15), pupille = glanzStoff(0x120c08, 0.05), glanz = new T.MeshBasicMaterial({ color: 0xffffff });

  /* Körper (sitzt hinter der Tischkante, der untere Teil verschwindet unter dem Tisch) */
  teil(koerper, G.k, fell, 0, 0.6, 0, 1.3, 1.25, 1.05);
  if (t.panzer) teil(koerper, G.k, stoff(t.panzer, 0.5), 0, 0.75, -0.35, 1.32, 1.2, 1.0);
  teil(koerper, G.k, hell, 0, 0.55, 0.5, 0.95, 1.0, 0.65);
  if (t.bauchMuster) for (var b = 0; b < 7; b++) teil(koerper, G.kk, stoff(t.fell, 0.7), (b % 3 - 1) * 0.32, 0.25 + Math.floor(b / 3) * 0.35, 1.08, 0.1, 0.07, 0.04);
  if (daten.schuerze) { teil(koerper, G.k, stoff(0xffffff, 0.85), 0, 0.45, 0.62, 0.92, 0.95, 0.5); teil(koerper, G.torus, stoff(0xffffff, 0.85), 0, 1.1, 0.1, 0.85, 0.85, 0.85, PI / 2); }
  if (daten.schal) { teil(koerper, G.torus, stoff(daten.schal, 0.8), 0, 1.62, 0, 0.92, 0.92, 1.4, PI / 2); teil(koerper, G.k, stoff(daten.schal, 0.8), 0.45, 1.1, 0.72, 0.2, 0.5, 0.12, 0, 0, 0.2); }
  if (daten.fliege) { var fm = stoff(daten.fliege, 0.4); teil(koerper, G.kegel, fm, -0.2, 1.62, 0.92, 0.18, 0.3, 0.1, 0, 0, PI / 2); teil(koerper, G.kegel, fm, 0.2, 1.62, 0.92, 0.18, 0.3, 0.1, 0, 0, -PI / 2); teil(koerper, G.kk, fm, 0, 1.62, 0.95, 0.09); }
  if (t.maehne) for (var m = 0; m < 14; m++) { var wm = m / 14 * TAU; teil(kopf, G.k, stoff(t.maehne, 0.85), Math.sin(wm) * 0.95, Math.cos(wm) * 0.9 - 0.05, -0.3, 0.42, 0.42, 0.36); }

  /* Kopf */
  kopf.position.set(0, 2.35, 0.15);
  var ks = t.kopf || [1, 1, 1];
  teil(kopf, G.k, fell, 0, 0, 0, 0.95 * ks[0], 0.92 * ks[1], 0.9 * ks[2]);
  if (t.gesichtHell) teil(kopf, G.k, hell, 0, -0.05, 0.3, 0.75, 0.72, 0.65);
  if (t.streifen) for (var s2 = 0; s2 < 3; s2++) teil(kopf, G.kk, stoff(0xc06a2a, 0.7), (s2 - 1) * 0.22, 0.78, 0.12, 0.07, 0.18, 0.12);
  if (t.streif) teil(kopf, G.k, stoff(t.streif, 0.75), 0, 0.35, 0.35, 0.2, 0.55, 0.5);
  if (t.maske) [-1, 1].forEach(function (sd) { teil(kopf, G.k, stoff(t.maske, 0.6), sd * 0.34, 0.12, 0.62, 0.3, 0.2, 0.22, 0, 0, sd * 0.25); });

  /* Ohren */
  [-1, 1].forEach(function (sd) {
    var o = t.ohr;
    if (o === 'rund' || o === 'klein') { var r = o === 'klein' ? 0.22 : 0.3; teil(kopf, G.k, fell, sd * 0.62, 0.68, -0.05, r, r, r * 0.6); teil(kopf, G.kk, hell, sd * 0.62, 0.68, 0.05, r * 0.6, r * 0.6, r * 0.3); }
    else if (o === 'spitz') { teil(kopf, G.kegel, fell, sd * 0.52, 0.85, -0.05, 0.28, 0.6, 0.14, 0, 0, -sd * 0.32); teil(kopf, G.kegel, t.metall ? hell : rosa, sd * 0.5, 0.82, 0.04, 0.16, 0.38, 0.06, 0, 0, -sd * 0.32); }
    else if (o === 'lang') { teil(kopf, G.k, fell, sd * 0.32, 1.25, -0.1, 0.2, 0.75, 0.12, 0, 0, -sd * 0.15); teil(kopf, G.k, rosa, sd * 0.32, 1.25, -0.0, 0.11, 0.6, 0.05, 0, 0, -sd * 0.15); }
    else if (o === 'gross' || o === 'riesig') { var rr = o === 'riesig' ? 0.62 : 0.5; teil(kopf, G.k, fell, sd * 0.72, 0.68, -0.1, rr, rr, 0.08, 0, 0, 0); teil(kopf, G.k, rosa, sd * 0.72, 0.68, -0.04, rr * 0.7, rr * 0.7, 0.05); }
    else if (o === 'klapp') { teil(kopf, G.k, fell, sd * 0.66, 0.55, 0.05, 0.3, 0.16, 0.42, 0.6, 0, -sd * 0.6); }
    else if (o === 'buschel') { teil(kopf, G.kegel, fell, sd * 0.55, 0.88, 0, 0.14, 0.4, 0.1, 0, 0, -sd * 0.45); }
  });
  if (t.horn) [-1, 1].forEach(function (sd) {
    var hm = stoff(t.horn, 0.5);
    if (tierId === 'drache') teil(kopf, G.kegel, hm, sd * 0.32, 0.92, -0.25, 0.12, 0.45, 0.12, -0.5, 0, -sd * 0.2);
    else { var kurve = new T.CatmullRomCurve3([new T.Vector3(sd * 0.25, 0.65, 0), new T.Vector3(sd * 0.35, 1.25, -0.3), new T.Vector3(sd * 0.55, 1.35, -0.85), new T.Vector3(sd * 0.7, 1.0, -1.1)]); var hrn = new T.Mesh(new T.TubeGeometry(kurve, 16, 0.1, 8, false), hm); hrn.castShadow = true; kopf.add(hrn); }
  });
  if (t.schopf) for (var sc = 0; sc < 3; sc++) teil(kopf, G.k, stoff(t.schopf, 0.6), 0, 0.85 + sc * 0.04, -0.2 - sc * 0.22, 0.14, 0.4, 0.14, -0.5 - sc * 0.3);
  if (t.antenne) { teil(kopf, G.zyl, new T.MeshStandardMaterial({ color: 0x8a96a8, metalness: 1, roughness: 0.3 }), 0, 1.15, -0.1, 0.03, 0.55, 0.03); teil(kopf, G.kk, new T.MeshStandardMaterial({ color: 0x5affe8, emissive: 0x5affe8, emissiveIntensity: 1.5 }), 0, 1.45, -0.1, 0.1); }

  /* Schnauze */
  var sz = t.schnauze, mund = null;
  if (sz === 'kurz') { teil(kopf, G.k, hell, 0, -0.2, 0.68, 0.42, 0.32, 0.3); teil(kopf, G.k, dunkel, 0, -0.08, 0.95, 0.13, 0.09, 0.08); }
  else if (sz === 'spitz') { teil(kopf, G.kegel, hell, 0, -0.18, 0.95, 0.3, 0.55, 0.26, PI / 2); teil(kopf, G.k, dunkel, 0, -0.18, 1.24, 0.09, 0.08, 0.08); }
  else if (sz === 'mini') { teil(kopf, G.k, hell, 0, -0.2, 0.72, 0.32, 0.22, 0.2); teil(kopf, G.k, dunkel, 0, -0.1, 0.86, 0.08, 0.06, 0.05); }
  else if (sz === 'schnabel') { teil(kopf, G.kegel, dunkel, 0, -0.12, 0.92, 0.14, 0.38, 0.12, PI / 2 + 0.35); }
  else if (sz === 'krumm') { teil(kopf, G.k, glanzStoff(t.nase, 0.25), 0, -0.1, 0.88, 0.22, 0.32, 0.24, 0.5); teil(kopf, G.kk, glanzStoff(0x1a1a1a, 0.2), 0, -0.36, 0.95, 0.1, 0.12, 0.1); }
  else if (sz === 'ruessel') { teil(kopf, G.zyl, glanzStoff(t.nase, 0.3), 0, -0.15, 0.88, 0.3, 0.2, 0.24, PI / 2); [-1, 1].forEach(function (sd) { teil(kopf, G.kk, glanzStoff(0x8a3a48, 0.2), sd * 0.1, -0.15, 0.99, 0.05, 0.07, 0.03); }); }
  else if (sz === 'breit') { mund = teil(kopf, G.torus, glanzStoff(0x2a4a1a, 0.3), 0, -0.22, 0.78, 0.45, 0.25, 0.25, 0.1, 0, PI); }
  else if (sz === 'walross') { teil(kopf, G.k, hell, -0.24, -0.25, 0.75, 0.34, 0.28, 0.25); teil(kopf, G.k, hell, 0.24, -0.25, 0.75, 0.34, 0.28, 0.25); teil(kopf, G.k, dunkel, 0, -0.05, 0.9, 0.14, 0.1, 0.08); [-1, 1].forEach(function (sd) { teil(kopf, G.kegel, glanzStoff(0xfffaf0, 0.2), sd * 0.18, -0.68, 0.82, 0.07, 0.5, 0.07, PI); }); }
  else if (sz === 'drache') { teil(kopf, G.k, hell, 0, -0.22, 0.72, 0.48, 0.32, 0.4); [-1, 1].forEach(function (sd) { teil(kopf, G.kk, dunkel, sd * 0.14, -0.12, 1.08, 0.05, 0.04, 0.03); }); }
  if (t.bart) teil(kopf, G.kegel, hell, 0, -0.72, 0.55, 0.16, 0.45, 0.12, PI);
  /* Lächeln (kleiner Bogen unter der Schnauze) */
  if (!mund && sz !== 'schnabel' && sz !== 'krumm') mund = teil(kopf, G.torus, glanzStoff(0x2a1410, 0.4), 0, -0.4, 0.78, 0.13, 0.09, 0.09, 0.3, 0, PI);

  /* Augen: weiß, Iris, Pupille, Glanzpunkt – mit Lidern zum Blinzeln */
  var augen = [], brauen = [];
  [-1, 1].forEach(function (sd) {
    var ag = new T.Group(), gross = t.augenGross ? 1.45 : t.froschAugen ? 1.2 : 1;
    if (t.froschAugen) { ag.position.set(sd * 0.42, 0.6, 0.42); teil(kopf, G.k, fell, sd * 0.42, 0.55, 0.38, 0.33, 0.3, 0.3); }
    else ag.position.set(sd * 0.33, 0.14, 0.76);
    kopf.add(ag);
    if (t.augenGross) teil(ag, G.k, stoff(t.hell, 0.7), 0, 0, -0.06, 0.36, 0.36, 0.12);
    teil(ag, G.k, weiss, 0, 0, 0, 0.19 * gross, 0.21 * gross, 0.12);
    if (t.iris != null) teil(ag, G.k, glanzStoff(t.iris, 0.15), 0, -0.01, 0.09, 0.12 * gross, 0.13 * gross, 0.06);
    var pu = teil(ag, G.k, pupille, 0, -0.01, 0.12, 0.08 * gross, 0.09 * gross, 0.04);
    teil(ag, G.kk, glanz, sd * 0.04 - 0.02, 0.05, 0.16, 0.035 * gross);
    augen.push({ g: ag, pu: pu, sy: 1 });
    var br = teil(kopf, G.k, stoff(t.metall ? 0x5a6a7a : 0x2a1a10, 0.6), sd * 0.33, t.froschAugen ? 0.92 : 0.44, t.froschAugen ? 0.5 : 0.8, 0.16, 0.035, 0.04, 0, 0, sd * 0.1);
    brauen.push(br);
  });
  /* Bäckchen (sichtbar bei Freude) */
  var backen = [-1, 1].map(function (sd) { var bk = teil(kopf, G.kk, new T.MeshBasicMaterial({ color: 0xff7a8a, transparent: true, opacity: 0 }), sd * 0.55, -0.15, 0.68, 0.16, 0.1, 0.06); bk.castShadow = false; return bk; });
  if (daten.brille) { var bm = new T.MeshStandardMaterial({ color: daten.brille === true ? 0x2a2a2a : daten.brille, metalness: 0.6, roughness: 0.3 }); [-1, 1].forEach(function (sd) { teil(kopf, G.torus, bm, sd * 0.33, 0.14, 0.92, 0.2, 0.2, 0.2); }); teil(kopf, G.zyl, bm, 0, 0.16, 0.94, 0.02, 0.18, 0.02, 0, 0, PI / 2); }
  if (daten.hut) zubehoer(kopf, daten.hut, daten.hutFarbe);

  /* Pfoten auf der Tischkante */
  var pfoten = [-1, 1].map(function (sd) {
    var pf = new T.Group(); pf.position.set(sd * 0.95, 0.1, 1.05); koerper.add(pf);
    teil(pf, G.k, fell, 0, 0.02, -0.25, 0.3, 0.26, 0.55, 0.3, 0, 0);
    teil(pf, G.k, t.metall ? hell : fell, 0, 0, 0.12, 0.3, 0.2, 0.3);
    for (var z = 0; z < 3; z++) teil(pf, G.kk, hell, (z - 1) * 0.11, 0.02, 0.36, 0.07, 0.06, 0.06);
    return pf;
  });

  var mund0 = mund ? mund.scale.clone() : null;
  /* ───── Mimik + Bewegung ───── */
  var fig = { g: g, koerper: koerper, kopf: kopf, augen: augen, brauen: brauen, backen: backen, pfoten: pfoten, tier: tierId };
  function lid(sy) { augen.forEach(function (a) { a.g.scale.y = sy; }); }
  fig.blinzeln = function (anim) { anim(0.16, function (p) { lid(1 - Math.sin(p * PI) * 0.92); }, function () { lid(1); }); };
  fig.schauen = function (x, y) { augen.forEach(function (a) { a.pu.position.x = x * 0.05; a.pu.position.y = -0.01 + y * 0.05; }); };
  fig.reaktion = function (art, anim) {
    var k0 = kopf.rotation.clone(), y0 = koerper.position.y;
    function zurueck() { kopf.rotation.copy(k0); koerper.position.y = y0; koerper.rotation.set(0, 0, 0); lid(1); backen.forEach(function (b) { b.material.opacity = 0; }); brauen.forEach(function (b, i) { b.rotation.z = (i ? 1 : -1) * 0.1; b.position.y = t.froschAugen ? 0.92 : 0.44; }); pfoten.forEach(function (p) { p.position.y = 0.1; }); fig.schauen(0, 0); }
    if (art === 'freude') anim(1.1, function (p) {
      koerper.position.y = y0 + Math.abs(Math.sin(p * PI * 3)) * 0.35 * (1 - p);
      kopf.rotation.z = Math.sin(p * PI * 4) * 0.12 * (1 - p);
      augen.forEach(function (a) { a.g.scale.y = 0.45; });
      backen.forEach(function (b) { b.material.opacity = 0.6 * Math.sin(p * PI); });
    }, zurueck);
    else if (art === 'aerger') anim(1.0, function (p) {
      kopf.rotation.y = Math.sin(p * PI * 5) * 0.25 * (1 - p);
      brauen.forEach(function (b, i) { b.rotation.z = (i ? -1 : 1) * 0.45; b.position.y = (t.froschAugen ? 0.88 : 0.4); });
      koerper.position.y = y0 - Math.sin(p * PI) * 0.12;
    }, zurueck);
    else if (art === 'denken') anim(1.4, function (p) {
      var e = Math.sin(p * PI);
      kopf.rotation.z = e * 0.22; kopf.rotation.x = -e * 0.12; fig.schauen(0.6 * e, 0.8 * e);
      brauen[0].position.y = (t.froschAugen ? 0.92 : 0.44) + e * 0.06;
    }, zurueck);
    else if (art === 'staunen') anim(0.9, function (p) {
      var e = Math.sin(p * PI);
      augen.forEach(function (a) { a.g.scale.set(1 + e * 0.35, 1 + e * 0.35, 1); });
      koerper.position.y = y0 + e * 0.3; brauen.forEach(function (b) { b.position.y = (t.froschAugen ? 0.92 : 0.44) + e * 0.12; });
    }, function () { augen.forEach(function (a) { a.g.scale.set(1, 1, 1); }); zurueck(); });
    else if (art === 'zwinkern') anim(0.5, function (p) { augen[1].g.scale.y = 1 - Math.sin(p * PI) * 0.9; kopf.rotation.z = Math.sin(p * PI) * 0.1; }, zurueck);
    else if (art === 'nicken') anim(0.6, function (p) { kopf.rotation.x = Math.sin(p * PI * 2) * 0.18; }, zurueck);
    else if (art === 'trommeln') anim(1.3, function (p) {   /* Pfoten tippen abwechselnd auf den Tisch (das „Flunker-Zeichen“) */
      pfoten[0].position.y = 0.1 + Math.max(0, Math.sin(p * PI * 8)) * 0.2;
      pfoten[1].position.y = 0.1 + Math.max(0, -Math.sin(p * PI * 8)) * 0.2;
      fig.schauen(Math.sin(p * PI * 3) * 0.8, 0);
    }, zurueck);
    else if (art === 'lachen') anim(1.5, function (p) {   /* kugelt sich vor Lachen und klopft auf den Tisch */
      var e = Math.sin(p * PI);
      koerper.position.y = y0 + Math.abs(Math.sin(p * PI * 9)) * 0.14 * e;
      koerper.rotation.z = Math.sin(p * PI * 7) * 0.05 * e;
      kopf.rotation.x = -0.3 * e; kopf.rotation.z = Math.sin(p * PI * 6) * 0.09 * e;
      augen.forEach(function (a) { a.g.scale.y = 1 - 0.78 * e; });
      backen.forEach(function (b) { b.material.opacity = 0.7 * e; });
      if (mund) mund.scale.set(mund0.x * (1 + e * 0.7), mund0.y * (1 + e * 1.8), mund0.z);
      pfoten[0].position.y = 0.1 + Math.max(0, Math.sin(p * PI * 10)) * 0.16 * e;
      pfoten[1].position.y = 0.1 + Math.max(0, Math.sin(p * PI * 10 + 1.2)) * 0.16 * e;
    }, function () { if (mund) mund.scale.copy(mund0); zurueck(); });
    else if (art === 'traurig') anim(1.3, function (p) {
      var e = Math.sin(p * PI);
      kopf.rotation.x = e * 0.25; koerper.position.y = y0 - e * 0.15; augen.forEach(function (a) { a.g.scale.y = 1 - e * 0.4; });
      brauen.forEach(function (b, i) { b.rotation.z = (i ? 1 : -1) * (0.1 + e * 0.35); });
    }, zurueck);
  };
  if (mund) fig.mund = mund;
  g.traverse(function (o) { if (o.isMesh && o.material && o.material.opacity !== 0) o.castShadow = true; });
  return fig;
};
})();
/* 🎲 Würfel-Wirtshaus – Teil 6: Geräusche (alles selbst erzeugt, keine Stimme)
   Würfel klackern auf Filz/Holz, Becher rüttelt, Becher knallt auf den Deckel, Jubel, kleines Pech-Geräusch. */
(function () {
'use strict';
var W = window.Wuerfel = window.Wuerfel || {};
var ctx = null, laut = 0.8, aus = false, rausch = null;
function ac() {
  if (aus) return null;
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { aus = true; return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  if (!rausch) { var n = ctx.sampleRate * 0.5, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; rausch = b; }
  return ctx;
}
function knack(t, freq, dauer, staerke, q) {
  var c = ac(); if (!c) return;
  var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = rausch; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 6;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.001, staerke * laut), t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  s.connect(f); f.connect(g); g.connect(c.destination); s.start(t, Math.random() * 0.4); s.stop(t + dauer + 0.02);
}
function ton(t, freq, dauer, staerke, art, bis) {
  var c = ac(); if (!c) return;
  var o = c.createOscillator(), g = c.createGain();
  o.type = art || 'sine'; o.frequency.setValueAtTime(freq, t); if (bis) o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(staerke * laut, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dauer + 0.02);
}
var T = W.ton = {
  an: function (b) { aus = !b; },
  lautstaerke: function (v) { laut = v; },
  /* ein Würfel trifft auf: s = Stärke 0…1 */
  klack: function (s) { var c = ac(); if (!c) return; var t = c.currentTime; s = Math.min(1, s || 0.5); knack(t, 1900 + Math.random() * 1500, 0.05 + s * 0.04, 0.25 + s * 0.45, 5); if (s > 0.5) knack(t + 0.004, 700 + Math.random() * 300, 0.06, s * 0.25, 3); },
  /* Becher rütteln */
  ruetteln: function (dauer) { var c = ac(); if (!c) return; var t = c.currentTime, n = Math.round((dauer || 0.6) * 26); for (var i = 0; i < n; i++) knack(t + i / 26 + Math.random() * 0.02, 1400 + Math.random() * 1800, 0.04, 0.18 + Math.random() * 0.2, 4); },
  /* Becher knallt auf den Tisch */
  knall: function () { var c = ac(); if (!c) return; var t = c.currentTime; ton(t, 140, 0.18, 0.55, 'sine', 60); knack(t, 500, 0.12, 0.5, 1.5); knack(t + 0.02, 2200, 0.05, 0.25, 4); },
  tipp: function () { var c = ac(); if (!c) return; ton(c.currentTime, 880, 0.06, 0.12, 'triangle'); },
  halten: function (an) { var c = ac(); if (!c) return; var t = c.currentTime; ton(t, an ? 660 : 520, 0.08, 0.14, 'triangle', an ? 880 : 400); },
  eintragen: function (gut) { var c = ac(); if (!c) return; var t = c.currentTime; if (gut) { [523, 659, 784].forEach(function (f, i) { ton(t + i * 0.07, f, 0.22, 0.16, 'triangle'); }); } else ton(t, 392, 0.18, 0.13, 'triangle'); },
  jubel: function () { var c = ac(); if (!c) return; var t = c.currentTime; [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { ton(t + i * 0.09, f, 0.3, 0.17, 'triangle'); ton(t + i * 0.09, f * 2, 0.15, 0.04, 'sine'); }); },
  pech: function () { var c = ac(); if (!c) return; var t = c.currentTime; ton(t, 392, 0.22, 0.15, 'triangle', 330); ton(t + 0.2, 330, 0.35, 0.15, 'triangle', 247); },
  deckel: function () { var c = ac(); if (!c) return; var t = c.currentTime; knack(t, 900, 0.08, 0.35, 2); ton(t, 300, 0.12, 0.12, 'sine', 180); },
  /* „Wah-wah-waaah“ – erwischt beim Flunkern */
  troet: function () {
    var c = ac(); if (!c) return; var t = c.currentTime;
    [[311, 0.32], [294, 0.32], [277, 0.32], [262, 1.0]].forEach(function (n, i) {
      var t0 = t + i * 0.36, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(n[0], t0);
      if (i === 3) { var lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 6; lg.gain.value = 9; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t0); lfo.stop(t0 + n[1]); o.frequency.linearRampToValueAtTime(n[0] * 0.94, t0 + n[1]); }
      f.type = 'lowpass'; f.frequency.value = 1100; f.Q.value = 3;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.13 * laut, t0 + 0.04); g.gain.setValueAtTime(0.13 * laut, t0 + n[1] * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1]);
      o.connect(f); f.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + n[1] + 0.05);
    });
  },
  /* Kichern (Comic-Geräusch, keine Stimme) */
  kichern: function () { var c = ac(); if (!c) return; var t = c.currentTime; for (var i = 0; i < 7; i++) { var f = (i % 2 ? 980 : 820) - i * 25; ton(t + i * 0.085, f, 0.07, 0.09, 'triangle', f * 0.82); } },
  /* Ba-dum-tss */
  tusch: function () {
    var c = ac(); if (!c) return; var t = c.currentTime;
    ton(t, 150, 0.18, 0.35, 'sine', 90); ton(t + 0.17, 115, 0.2, 0.35, 'sine', 70);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t2 = t + 0.38;
    s.buffer = rausch; f.type = 'highpass'; f.frequency.value = 6500;
    g.gain.setValueAtTime(0.0001, t2); g.gain.exponentialRampToValueAtTime(0.22 * laut, t2 + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.55);
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t2); s.stop(t2 + 0.6);
  },
  wisch: function () { var c = ac(); if (!c) return; var t = c.currentTime; knack(t, 3000, 0.18, 0.12, 0.8); }
};
})();
/* 🎲 Würfel-Wirtshaus – Teil 7: das Spiel (Startbild, Fünferpasch, Spielzettel, Einstellungen)
   Mäxchen steht in wuerfel-maexchen.js, Reise/Sammlung/Werkstatt in wuerfel-extras.js. */
(function () {
'use strict';
var W = window.Wuerfel = window.Wuerfel || {};
var K, L, TON;

/* ═════════ Stammgäste ═════════
   art = Spielweise beim Fünferpasch (zocker / vorsicht / sammler / normal), mut + zweifel = Charakter beim Mäxchen */
W.GAESTE = [
  { id: 'bruno', tier: 'baer', n: 'Bruno', sym: '🐻', hut: 'muetze', hutFarbe: 0x2a6a3a, schuerze: true, art: 'sammler', mut: 0.35, zweifel: 0.45 },
  { id: 'ferdi', tier: 'fuchs', n: 'Ferdi', sym: '🦊', fliege: 0x1a3a8a, art: 'zocker', mut: 0.75, zweifel: 0.55 },
  { id: 'hilde', tier: 'eule', n: 'Hilde', sym: '🦉', brille: true, art: 'vorsicht', mut: 0.2, zweifel: 0.7 },
  { id: 'willi', tier: 'waschbaer', n: 'Willi', sym: '🦝', hut: 'zylinder', art: 'zocker', mut: 0.85, zweifel: 0.4 },
  { id: 'mimi', tier: 'katze', n: 'Mimi', sym: '🐱', hut: 'schleife', hutFarbe: 0xe83a6a, art: 'normal', mut: 0.55, zweifel: 0.6 },
  { id: 'hanne', tier: 'hase', n: 'Hanne', sym: '🐰', hut: 'blume', hutFarbe: 0xffffff, art: 'vorsicht', mut: 0.3, zweifel: 0.35 },
  { id: 'quentin', tier: 'frosch', n: 'Quentin', sym: '🐸', hut: 'krone', art: 'zocker', mut: 0.7, zweifel: 0.3 },
  { id: 'dieter', tier: 'dachs', n: 'Dieter', sym: '🦡', brille: true, schal: 0xc8302a, art: 'sammler', mut: 0.4, zweifel: 0.65 },
  { id: 'rosi', tier: 'schwein', n: 'Rosi', sym: '🐷', hut: 'stroh', art: 'normal', mut: 0.5, zweifel: 0.45 },
  { id: 'pieps', tier: 'maus', n: 'Pieps', sym: '🐭', schal: 0xffd84a, art: 'vorsicht', mut: 0.25, zweifel: 0.8 },
  { id: 'pingo', tier: 'pinguin', n: 'Pingo', sym: '🐧', fliege: 0xc8302a, art: 'normal', mut: 0.45, zweifel: 0.5 },
  { id: 'walter', tier: 'walross', n: 'Käpt’n Walter', sym: '🦭', hut: 'kapitaen', art: 'sammler', mut: 0.6, zweifel: 0.6 },
  { id: 'frosti', tier: 'eisbaer', n: 'Frosti', sym: '🐻‍❄️', schal: 0x2a8ae8, art: 'vorsicht', mut: 0.3, zweifel: 0.55 },
  { id: 'leo', tier: 'loewe', n: 'Leo', sym: '🦁', hut: 'zylinder', hutFarbe: 0x8a1a22, art: 'zocker', mut: 0.8, zweifel: 0.5 },
  { id: 'sepp', tier: 'ziege', n: 'Sepp', sym: '🐐', hut: 'stroh', art: 'sammler', mut: 0.4, zweifel: 0.6 },
  { id: 'gustav', tier: 'schildkroete', n: 'Gustav', sym: '🐢', brille: true, art: 'vorsicht', mut: 0.15, zweifel: 0.5 },
  { id: 'funki', tier: 'drache', n: 'Funki', sym: '🐲', hut: 'krone', art: 'zocker', mut: 0.9, zweifel: 0.65 },
  { id: 'flatter', tier: 'fledermaus', n: 'Graf Flatter', sym: '🦇', hut: 'hexenhut', hutFarbe: 0x2a1a3a, art: 'normal', mut: 0.65, zweifel: 0.75 },
  { id: 'robo', tier: 'robokatze', n: 'RoboMiez', sym: '🤖', art: 'sammler', mut: 0.5, zweifel: 0.85 },
  { id: 'paco', tier: 'papagei', n: 'Paco', sym: '🦜', hut: 'stroh', art: 'zocker', mut: 0.8, zweifel: 0.35 }
];
W.gast = function (id) { for (var i = 0; i < W.GAESTE.length; i++) if (W.GAESTE[i].id === id) return W.GAESTE[i]; return W.GAESTE[0]; };

/* ═════════ Felder des Spielzettels ═════════ */
var FELD = {
  e1: ['Einser', '⚀', 'Alle Einsen zusammengezählt'], e2: ['Zweier', '⚁', 'Alle Zweien zusammengezählt'], e3: ['Dreier', '⚂', 'Alle Dreien zusammengezählt'],
  e4: ['Vierer', '⚃', 'Alle Vieren zusammengezählt'], e5: ['Fünfer', '⚄', 'Alle Fünfen zusammengezählt'], e6: ['Sechser', '⚅', 'Alle Sechsen zusammengezählt'],
  drei: ['Dreierpasch', '3×', 'Drei gleiche – zählt alle Augen'], vier: ['Viererpasch', '4×', 'Vier gleiche – zählt alle Augen'],
  full: ['Full House', '🏠', 'Drei gleiche + zwei gleiche = 25'], klein: ['Kleine Straße', '↗', 'Vier in einer Reihe (z. B. 2-3-4-5) = 30'],
  gross: ['Große Straße', '⇗', 'Fünf in einer Reihe (1-2-3-4-5 oder 2-3-4-5-6) = 40'], fuenf: ['Fünferpasch', '🎉', 'Fünf gleiche = 50'],
  chance: ['Chance', '🍀', 'Geht immer – zählt alle Augen']
};
W.FELD = FELD;

/* ═════════ Aussehen ═════════ */
var CSS = '' +
'.ww{position:absolute;inset:0;overflow:hidden;background:#120904;font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;color:#fff6e4;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation}' +
'.ww *{box-sizing:border-box}' +
'.ww button{font:inherit;color:inherit;border:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
'.ww .ww-3d{position:absolute;left:0;top:0;display:block}' +
/* oben: Zurück + Spieler */
'.ww-oben{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:6px;padding:calc(6px + env(safe-area-inset-top)) 8px 6px;background:linear-gradient(rgba(18,9,4,.92),rgba(18,9,4,.55) 75%,rgba(18,9,4,0));z-index:5;pointer-events:none}' +
'.ww-oben>*{pointer-events:auto}' +
'.ww-zk{flex:none;height:44px;min-width:44px;padding:0 12px;border-radius:14px;background:linear-gradient(#5a3418,#3a1f0c);box-shadow:inset 0 1px 0 rgba(255,220,160,.35),0 2px 0 #1a0c04;font-weight:800;font-size:15px;display:flex;align-items:center;gap:5px}' +
'.ww-chips{flex:1;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px}' +
'.ww-chips::-webkit-scrollbar{display:none}' +
'.ww-chip{flex:none;display:flex;align-items:center;gap:6px;padding:4px 10px 4px 5px;border-radius:22px;background:rgba(58,31,12,.85);border:2px solid rgba(255,215,122,.22);transition:transform .2s,border-color .2s,box-shadow .2s}' +
'.ww-chip i{font-style:normal;font-size:24px;line-height:1;width:32px;height:32px;display:grid;place-items:center;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3d0,#e8b860);box-shadow:inset 0 -2px 3px rgba(0,0,0,.25)}' +
'.ww-chip span{display:flex;flex-direction:column;line-height:1.05}' +
'.ww-chip small{font-size:12px;opacity:.8;font-weight:700;white-space:nowrap}' +
'.ww-chip b{font-size:17px;font-weight:900;color:#ffd77a}' +
'.ww-chip.dran{border-color:#ffd77a;box-shadow:0 0 0 3px rgba(255,215,122,.25),0 0 18px rgba(255,190,80,.55);transform:scale(1.04)}' +
'.ww-chip.raus{opacity:.38;filter:grayscale(.8)}' +
'.ww-chip .ww-dk{display:flex;gap:2px;margin-top:2px}' +
'.ww-chip .ww-dk em{width:12px;height:12px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff8e8,#e8d6b0);box-shadow:0 0 0 2px #b0302a inset}' +
'.ww-chip .ww-dk em.weg{opacity:.18}' +
'.ww-oben.eng .ww-chip small{display:none}.ww-oben.eng .ww-chip{padding:3px 8px 3px 3px;gap:4px}.ww-oben.eng .ww-chip i{width:28px;height:28px;font-size:20px}.ww-oben.eng .ww-zk span{display:none}.ww-oben.eng .ww-zk{padding:0 10px}' +
/* unten: Bedienfeld */
'.ww-unten{position:absolute;left:0;right:0;bottom:0;z-index:5;padding:8px 8px calc(8px + env(safe-area-inset-bottom));background:linear-gradient(rgba(26,13,5,0),rgba(26,13,5,.88) 18px,#1a0d05 60%);display:flex;flex-direction:column;gap:7px}' +
'.ww.quer .ww-unten{left:auto;top:0;width:min(400px,44%);padding-top:calc(60px + env(safe-area-inset-top));background:linear-gradient(90deg,rgba(26,13,5,0),rgba(26,13,5,.9) 22px,#1a0d05 70px);justify-content:flex-end}' +
'.ww-status{min-height:24px;text-align:center;font-weight:800;font-size:16px;text-shadow:0 2px 3px rgba(0,0,0,.6);padding:0 6px}' +
'.ww-status small{display:block;font-weight:700;font-size:13px;opacity:.78}' +
'.ww-reihe{display:flex;gap:7px}' +
'.ww-k{flex:1;min-height:54px;border-radius:16px;font-weight:900;font-size:17px;display:flex;align-items:center;justify-content:center;gap:7px;padding:6px 10px;text-align:center;line-height:1.1;' +
'background:linear-gradient(#6a3e1c,#4a2810);box-shadow:inset 0 1px 0 rgba(255,220,160,.35),0 4px 0 #24120a,0 6px 10px rgba(0,0,0,.4);transition:transform .08s,filter .2s}' +
'.ww-k:active{transform:translateY(3px);box-shadow:inset 0 1px 0 rgba(255,220,160,.3),0 1px 0 #24120a}' +
'.ww-k.haupt{flex:2;background:linear-gradient(#ffd77a,#e9a81f);color:#3b1d08;box-shadow:inset 0 1px 0 #fff4c8,0 4px 0 #9a6a0a,0 6px 12px rgba(0,0,0,.45)}' +
'.ww-k.gruen{background:linear-gradient(#8fe06a,#3fae2c);color:#0f3a06;box-shadow:inset 0 1px 0 #d8ffc0,0 4px 0 #1f6a14,0 6px 12px rgba(0,0,0,.45)}' +
'.ww-k.rot{background:linear-gradient(#ff8a6a,#d8402a);color:#3a0a04;box-shadow:inset 0 1px 0 #ffd0c0,0 4px 0 #8a1a0a,0 6px 12px rgba(0,0,0,.45)}' +
'.ww-k[disabled]{filter:grayscale(.85) brightness(.7);pointer-events:none}' +
'.ww-k em{font-style:normal;font-size:22px}' +
'.ww-k small{display:block;font-size:12px;font-weight:800;opacity:.75}' +
/* Spielzettel */
'.ww-zettel{display:grid;grid-template-columns:1fr 1fr;gap:4px 8px;padding:8px;border-radius:14px;color:#3a2410;' +
'background:linear-gradient(rgba(255,255,255,.35),rgba(255,255,255,0) 30%),repeating-linear-gradient(#fbf3df 0 27px,#efe2c4 27px 28px);box-shadow:inset 0 0 0 2px #d8c49a,0 4px 12px rgba(0,0,0,.5)}' +
'.ww-f{display:flex;align-items:center;gap:6px;min-height:30px;padding:2px 6px;border-radius:9px;font-weight:800;font-size:14px;background:none;text-align:left;color:#3a2410}' +
'.ww-f i{font-style:normal;width:22px;text-align:center;font-size:16px;flex:none}' +
'.ww-f span{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
'.ww-f b{min-width:30px;text-align:right;font-size:16px;font-weight:900}' +
'.ww-f.voll b{color:#2a5a9a}' +
'.ww-f.voll{opacity:.78}' +
'.ww-f.moeglich b{color:#b8860b}' +
'.ww-f.moeglich{background:rgba(255,215,122,.28);box-shadow:inset 0 0 0 1.5px rgba(184,134,11,.45)}' +
'.ww-f.null b{color:#a08870}' +
'.ww-f.gewaehlt{background:#ffd77a;box-shadow:inset 0 0 0 2px #b8860b,0 0 12px rgba(255,200,80,.8)}' +
'.ww-f.tipp{animation:wwTipp 1s ease-in-out 3}' +
'@keyframes wwTipp{50%{background:#9be86a;box-shadow:0 0 14px rgba(120,230,90,.9)}}' +
'.ww-bonus{grid-column:1/-1;display:flex;justify-content:space-between;font-size:13px;font-weight:800;padding:2px 8px;border-top:1.5px dashed #c8b48a;color:#6a4a20}' +
'.ww-bonus b{color:#2a7a2a}' +
/* Sprechblasen + Meldungen */
'.ww-blase{position:absolute;z-index:6;transform:translate(-50%,-100%);background:#fffaf0;color:#3a2410;font-weight:900;font-size:16px;padding:7px 12px;border-radius:16px;box-shadow:0 4px 10px rgba(0,0,0,.45);white-space:nowrap;pointer-events:none;animation:wwBlase .25s ease-out}' +
'.ww-blase::after{content:"";position:absolute;left:50%;bottom:-8px;margin-left:-8px;border:8px solid transparent;border-bottom:0;border-top-color:#fffaf0}' +
'@keyframes wwBlase{from{opacity:0;transform:translate(-50%,-80%) scale(.7)}}' +
'.ww-toast{position:absolute;left:50%;top:calc(64px + env(safe-area-inset-top));transform:translateX(-50%);z-index:7;background:rgba(40,20,8,.94);border:2px solid #ffd77a;border-radius:16px;padding:9px 16px;font-weight:900;font-size:17px;text-align:center;box-shadow:0 6px 18px rgba(0,0,0,.5);animation:wwBlase .25s ease-out;max-width:92%;pointer-events:none}' +
'.ww-plus{position:absolute;z-index:7;font-family:"SpielSchrift",ui-rounded,sans-serif;font-size:34px;color:#ffd77a;text-shadow:0 3px 0 #8a5a0a,0 6px 12px rgba(0,0,0,.5);pointer-events:none;animation:wwPlus 1.2s ease-out forwards}' +
'@keyframes wwPlus{0%{opacity:0;transform:translate(-50%,0) scale(.5)}15%{opacity:1;transform:translate(-50%,-10px) scale(1.15)}100%{opacity:0;transform:translate(-50%,-70px) scale(1)}}' +
/* Fenster (Einstellungen, Auswahl, Ergebnis …) */
'.ww-fenster{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;padding:calc(10px + env(safe-area-inset-top)) 10px calc(10px + env(safe-area-inset-bottom));background:rgba(10,5,2,.62);animation:wwRein .2s ease-out}' +
'@keyframes wwRein{from{opacity:0}}' +
'.ww-karte{width:min(520px,100%);max-height:100%;overflow-y:auto;border-radius:22px;padding:16px;background:linear-gradient(#4a2a12,#2a1608);box-shadow:inset 0 0 0 2px rgba(255,215,122,.35),0 14px 40px rgba(0,0,0,.6);display:flex;flex-direction:column;gap:12px}' +
'.ww-karte h2{margin:0;font-family:"SpielSchrift",ui-rounded,sans-serif;font-weight:400;font-size:28px;color:#ffd77a;text-align:center;text-shadow:0 3px 0 #6a3a0a}' +
'.ww-karte h3{margin:4px 0 0;font-size:15px;font-weight:900;opacity:.85}' +
'.ww-karte p{margin:0;font-weight:700;line-height:1.35;text-align:center}' +
'.ww-wahl{display:flex;flex-wrap:wrap;gap:7px}' +
'.ww-wahl button{flex:1 1 0;min-width:76px;min-height:50px;border-radius:14px;font-weight:900;font-size:15px;background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 2px rgba(255,215,122,.25);padding:6px 8px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}' +
'.ww-wahl button em{font-style:normal;font-size:24px;line-height:1}' +
'.ww-wahl button small{font-size:11px;opacity:.75;font-weight:800}' +
'.ww-wahl button.an{background:linear-gradient(#ffd77a,#e9a81f);color:#3b1d08;box-shadow:0 3px 0 #9a6a0a}' +
'.ww-gaeste{display:flex;justify-content:center;gap:10px;flex-wrap:wrap}' +
'.ww-gaeste div{display:flex;flex-direction:column;align-items:center;font-weight:900;font-size:14px;gap:3px}' +
'.ww-gaeste i{font-style:normal;font-size:38px;width:62px;height:62px;display:grid;place-items:center;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3d0,#e8b860);box-shadow:0 3px 8px rgba(0,0,0,.4)}' +
'.ww-rang{display:flex;flex-direction:column;gap:6px}' +
'.ww-rang div{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:14px;background:rgba(255,255,255,.07);font-weight:900;font-size:17px}' +
'.ww-rang div.du{background:rgba(255,215,122,.2);box-shadow:inset 0 0 0 2px #ffd77a}' +
'.ww-rang span{flex:1}' +
'.ww-tab{width:100%;border-collapse:collapse;font-weight:800;font-size:14px;color:#3a2410;background:#fbf3df;border-radius:12px;overflow:hidden}' +
'.ww-tab th,.ww-tab td{padding:5px 6px;border-bottom:1px solid #e6d6b0;text-align:center}' +
'.ww-tab td:first-child,.ww-tab th:first-child{text-align:left}' +
'.ww-tab tr.sum td{background:#f0dfb4;font-weight:900}' +
'.ww-schalter{display:flex;align-items:center;justify-content:space-between;gap:10px;font-weight:800;font-size:15px;padding:4px 2px}' +
'.ww-schalter small{display:block;font-size:12px;opacity:.7;font-weight:700}' +
'.ww-sw{flex:none;width:58px;height:32px;border-radius:16px;background:rgba(255,255,255,.18);position:relative;transition:background .2s}' +
'.ww-sw::after{content:"";position:absolute;left:3px;top:3px;width:26px;height:26px;border-radius:50%;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.35);transition:left .2s}' +
'.ww-sw.an{background:#3fae2c}.ww-sw.an::after{left:29px}' +
'.ww-test{background:rgba(0,0,0,.22);border-radius:14px;padding:12px;margin:10px 0;display:flex;flex-direction:column;gap:8px;align-items:stretch;text-align:center}' +
'.ww-test b{font-size:17px}.ww-test small{font-size:13px;opacity:.85;font-weight:700;line-height:1.35}' +
'.ww-pegel{position:relative;height:18px;border-radius:9px;background:rgba(255,255,255,.14);overflow:hidden}' +
'.ww-pegel i{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:9px;background:linear-gradient(90deg,#9bf06a,#ffd77a,#ff7a3a);transition:width .1s}' +
'.ww-pegel s{position:absolute;top:-2px;bottom:-2px;width:3px;margin-left:-1px;background:#fff;opacity:.85}' +
'.ww-fenster.blatt{align-items:flex-end;background:linear-gradient(rgba(10,5,2,0) 30%,rgba(10,5,2,.45))}' +
'.ww-fenster.blatt .ww-karte{max-height:60%;width:min(640px,100%)}' +
'.ww-rand-knoepfe{display:flex;gap:8px}' +
'.ww-rand-knoepfe .ww-k{min-height:50px;font-size:16px}';

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function el(tag, kl, html) { var e = document.createElement(tag); if (kl) e.className = kl; if (html != null) e.innerHTML = html; return e; }
function mische(a, R) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor((R || Math.random)() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
W.esc = esc; W.el = el; W.mische = mische;

/* ═════════ Speicher ═════════ */
function Speicher(key) {
  this.key = key;
  var d = null;
  try { d = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) {}
  this.d = Object.assign({
    sterne: 0, look: 'elfenbein', raum: 'dorfkrug', grund: 'raum', gegner: 2, stufe: 'normal', gaeste: null,
    ton: true, flott: false, extra: true, schuetteln: true, vib: true,
    mx: { gegner: 2, leben: 3, regel: 'bestimmt' }, party: { namen: ['', ''], leben: 3, aufgaben: 'familie', regel: 'bestimmt' },
    reise: { geschafft: {} }, eigene: [], stat: { du: [0, 0, 0, 0, 0, 0], sie: [0, 0, 0, 0, 0, 0] },
    siege: { fuenf: 0, mx: 0 }, partien: 0, bester: 0, fuenfLauf: null, geschenkt: {}
  }, d || {});
}
Speicher.prototype.sichern = function () { try { localStorage.setItem(this.key, JSON.stringify(this.d)); } catch (e) {} };

/* ═════════ Das Spiel ═════════ */
function Spiel(platz, opts) {
  K = W.kern; L = W.looks; TON = W.ton;
  this.platz = platz; this.opts = opts || {};
  this.S = new Speicher(this.opts.speicher || 'spiele-ecke-wuerfel');
  if (!document.getElementById('ww-css')) { var st = document.createElement('style'); st.id = 'ww-css'; st.textContent = CSS; document.head.appendChild(st); }
  var root = this.root = el('div', 'ww');
  if (getComputedStyle(platz).position === 'static') platz.style.position = 'relative';
  platz.appendChild(root);
  /* der Gratis-Würfel von gestern ist heute wieder zu → zurück zum Standard */
  var lk0 = this.lookFuerId(this.S.d.look);
  if (this.lookFrei && !this.lookFrei(lk0)) { this.S.d.look = 'elfenbein'; lk0 = this.lookFuerId('elfenbein'); }
  this.welt = new W.Welt(root, { raum: this.S.d.raum, look: lk0, grund: this.S.d.grund });
  this.welt.raender.oben = 70; this.welt.raender.unten = 60;
  var self = this;
  /* Vibration nur bei den eigenen Würfeln (nicht bei jedem Gast) */
  this.welt.onKlacker = function (s) { TON.klack(s); if (self.eigenerWurf && s > 0.3) self.vibKlack(s); };
  this.welt.onSchuettel = function () { TON.ruetteln(0.6); if (self.eigenerWurf) self.vib([28, 50, 28, 50, 28, 50, 28, 50, 28]); };
  this.welt.onKnall = function () { TON.knall(); if (self.eigenerWurf) self.vib(60); };
  this.welt.onAblegen = function () { TON.deckel(); };
  TON.an(this.S.d.ton);
  this.oben = el('div', 'ww-oben'); root.appendChild(this.oben);
  this.unten = el('div', 'ww-unten'); root.appendChild(this.unten);
  this.unten.style.display = 'none';
  this.welt.r.domElement.addEventListener('pointerdown', function (e) { if (self.beimTippen) self.beimTippen(e); });
  this.beimResize = function () { self.anpassen(); };
  window.addEventListener('resize', this.beimResize);
  if (window.ResizeObserver) { this.ro = new ResizeObserver(function () { self.anpassen(); }); this.ro.observe(this.unten); this.ro.observe(root); }
  this.schuettelLauscher();
  this.modus = null;
  /* 19.12.: ↺ Spielstand zurücksetzen (gemeinsamer Baustein SpielStand; steht in den Einstellungen) */
  var D = this.S.d;
  function geschafft() { return window.SpielStand.zaehle(D.reise && D.reise.geschafft); }
  this.vonVorn = window.SpielStand ? window.SpielStand.fuer({
    platz: platz, opts: this.opts, key: this.S.key, welt: { a: '#a0521e', b: '#2a1206', c: '#ffb347', g: ['#fff1b8', '#ffc94a'], l: ['#9bf06a', '#3fae2c', '#257218'] },
    behalten: ['ton', 'flott', 'extra', 'schuetteln', 'vib', 'gegner', 'stufe', 'mx', 'party', 'eigene'], bleibt: 'Einstellungen, Namen und deine selbst gebauten Würfel',
    kurz: function () { return '⭐ ' + D.sterne + ' · 🗺️ ' + geschafft() + '/10'; },
    weg: function () { return [['⭐', 'Sterne: ' + D.sterne], ['🎲', 'Freigeschaltete Würfel und Wirtshäuser'], ['🗺️', 'Besiegte Wirte auf der Reise: ' + geschafft()], ['🏆', 'Gewonnene Spiele: ' + (D.siege.fuenf + D.siege.mx)]]; },
    leer: function () { return !D.sterne && !D.partien && !D.fuenfLauf && !geschafft() && !D.siege.fuenf && !D.siege.mx; }
  }) : null;
  if (this.opts.ohneStartbild) this.fuenfEinrichten(); else this.zumStart();
}
W.Spiel = Spiel;
Spiel.prototype.$ = function (s) { return this.root.querySelector(s); };
Spiel.prototype.lookFuerId = function (id) {
  var e = (this.S.d.eigene || []).filter(function (x) { return x.id === id; })[0];
  if (e) return this.eigenerLook(e);
  return L.finde(id) || L.LISTE[0];
};
Spiel.prototype.raumAnwenden = function (raum, grund) {
  var welt = this.welt, g = grund || 'raum';
  if (welt.raumDaten && welt.raumDaten.id === raum && welt.grundWahl === g) return;
  welt.grundWahl = g; welt.raumSetzen(raum);
};
Spiel.prototype.tf = function () { return this.S.d.flott ? 0.55 : 1; };
Spiel.prototype.warte = function (sek, fn) { var self = this, t = setTimeout(function () { if (!self.tot) fn(); }, sek * 1000 * this.tf()); (this.timer = this.timer || []).push(t); return t; };
Spiel.prototype.timerWeg = function () { (this.timer || []).forEach(clearTimeout); this.timer = []; };

/* Layout: hoch = Bedienfeld unten, quer = Bedienfeld rechts */
Spiel.prototype.anpassen = function () {
  if (this.tot) return;
  var w = this.root.clientWidth, h = this.root.clientHeight;
  var quer = w > h * 1.12 && w > 640;
  this.root.classList.toggle('quer', quer);
  var sichtbar = this.unten.style.display !== 'none';
  this.welt.raender.oben = (this.oben.offsetHeight || 56) + 4;
  if (quer) { this.welt.raender.unten = 10; this.welt.raender.rechts = sichtbar ? this.unten.offsetWidth - 10 : 0; }
  else { this.welt.raender.rechts = 0; this.welt.raender.unten = sichtbar ? this.unten.offsetHeight - 8 : 20; }
  this.welt.groesse();
};

/* ───── kleine Helfer fürs Bild ───── */
Spiel.prototype.toast = function (text, sek) {
  var t = el('div', 'ww-toast', text); this.root.appendChild(t);
  setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, (sek || 2) * 1000);
};
/* Sprechblase über einem Gast (sitz 1…3) oder über dem Becher (sitz 0) */
Spiel.prototype.blase = function (sitz, text, sek) {
  var welt = this.welt, T = window.THREE, p;
  if (sitz > 0) { var s = welt.sitzPos(sitz, welt.gegnerZahl); p = new T.Vector3(s.x * 0.97, 4.3, s.z * 0.97); }
  else p = new T.Vector3(0, 1.8, 3.2);
  welt.cam.updateMatrixWorld(); p.project(welt.cam);
  var b = el('div', 'ww-blase', text);
  b.style.top = Math.max(this.welt.raender.oben + 46, (1 - p.y) / 2 * this.root.clientHeight) + 'px';
  this.root.appendChild(b);
  /* nie über den Rand hinaus: erst messen, dann einpassen */
  var bw = b.offsetWidth || 140, W = this.root.clientWidth;
  b.style.left = Math.max(bw / 2 + 6, Math.min(W - bw / 2 - 6, (p.x + 1) / 2 * W)) + 'px';
  var weg = function () { if (b.parentNode) b.parentNode.removeChild(b); };
  setTimeout(weg, (sek || 1.8) * 1000 * this.tf());
  return weg;
};
Spiel.prototype.plus = function (text, x, y) {
  var e = el('div', 'ww-plus', text); e.style.left = x + 'px'; e.style.top = y + 'px'; this.root.appendChild(e);
  setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 1300);
};
/* Fenster (Karte in der Mitte). inhalt = HTML, knoepfe über data-a */
Spiel.prototype.fenster = function (html, aktionen, opt) {
  /* war schon ein Fenster offen: ohne Einblenden austauschen (kein Flackern); gleiches Fenster behält seine Scroll-Stelle */
  var alt = this.offenesFenster, altK = alt && alt.querySelector('.ww-karte'), altH = altK && altK.querySelector('h2'), scroll = altK ? altK.scrollTop : 0;
  this.fensterZu();
  var f = el('div', 'ww-fenster'), k = el('div', 'ww-karte', html), self = this;
  if (alt) f.style.animation = 'none';
  f.appendChild(k); this.root.appendChild(f); this.offenesFenster = f; this.fensterAktionen = aktionen || {};
  var neuH = k.querySelector('h2');
  if (altH && neuH && altH.textContent === neuH.textContent) k.scrollTop = scroll;
  f.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]');
    if (!b) { if (e.target === f && opt && opt.zuDurchRand) self.fensterZu(true); return; }
    TON.tipp();
    var a = b.getAttribute('data-a'), fn = self.fensterAktionen[a];
    if (fn) fn(b.getAttribute('data-w'), b);
  });
  this.fensterZurueck = (opt && opt.zurueck) || (opt && opt.zuDurchRand ? function () {} : null);
  return k;
};
Spiel.prototype.fensterZu = function (perZurueck) {
  if (!this.offenesFenster) return false;
  var f = this.offenesFenster, z = this.fensterZurueck;
  this.offenesFenster = null; this.fensterZurueck = null;
  if (f.parentNode) f.parentNode.removeChild(f);
  if (perZurueck && z) z();
  return true;
};

/* ───── Kopfzeile: Zurück + Spieler-Plaketten ───── */
Spiel.prototype.kopf = function (spieler, dran, art) {
  var self = this, h = '<button type="button" class="ww-zk" data-k="zurueck" title="Zurück zum Start">⬅<span>Start</span></button><div class="ww-chips">';
  spieler.forEach(function (p, i) {
    h += '<div class="ww-chip' + (i === dran ? ' dran' : '') + (p.raus ? ' raus' : '') + '" data-i="' + i + '"><i>' + esc(p.sym) + '</i><span><small>' + esc(p.name) + '</small>';
    if (art === 'mx') { h += '<span class="ww-dk">'; for (var d = 0; d < p.leben0; d++) h += '<em' + (d >= p.leben ? ' class="weg"' : '') + '></em>'; h += '</span>'; }
    else h += '<b>' + K.gesamt(p.z) + '</b>';
    h += '</span></div>';
  });
  h += '</div>';
  if (art === 'fuenf') h += '<button type="button" class="ww-zk" data-k="zettel" title="Alle Spielzettel ansehen">📋</button>';
  this.oben.innerHTML = h;
  this.oben.onclick = function (e) {
    var b = e.target.closest('[data-k]'); if (!b) return; TON.tipp();
    if (b.getAttribute('data-k') === 'zurueck') self.zumStart();
    else if (b.getAttribute('data-k') === 'zettel') self.alleZettel();
  };
  /* wenig Platz (Handy, viele Spieler): Namen weg, nur Gesicht + Punkte – so passen alle in eine Reihe */
  var bw = this.root.clientWidth;
  this.oben.classList.toggle('eng', spieler.length * 118 + 150 > bw);
  var c = this.oben.querySelector('.ww-chip.dran'); if (c && c.scrollIntoView) try { c.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } catch (e) {}
};

/* ═════════ Startbildschirm ═════════ */
Spiel.prototype.zumStart = function () {
  this.timerWeg(); this.fensterZu(); this.modus = 'start'; this.beimTippen = null; this.schuettelZiel = null;
  if (this.startbild && this.startbild.offen()) return;
  this.unten.style.display = 'none'; this.oben.innerHTML = '';
  var welt = this.welt, self = this, S = this.S.d;
  welt.mxEnde(); this.raumAnwenden(S.raum, S.grund); welt.gegnerSetzen([W.gast('bruno'), W.gast('ferdi'), W.gast('hilde')]); welt.fokus('fuenf');
  welt.raender.oben = 10; welt.raender.unten = 10; welt.raender.rechts = 0; welt.groesse();
  welt.hinlegen([6, 6, 6, 6, 6], null);
  var lauf = S.fuenfLauf;
  this.startbild = window.SpielStartbild.zeige(this.root, {
    titel: 'Würfel-|Wirtshaus'.split('|'), titelGroesse: [44, 58], maskottchen: '🎲', klasse: 'sb-wuerfel', hintergrund: 'demo', z: 30,
    unter: 'Fünferpasch & Mäxchen mit den Stammgästen',
    welt: { a: '#a0521e', b: '#2a1206', c: '#ffb347', h: '#ffe2b0', g: ['#ffe680', '#ffa41b'], l: ['#9bf06a', '#3fae2c', '#257218'] },
    heim: this.opts.heim ? function () { self.opts.heim(); } : null,
    pillen: [{ sym: '⭐', wert: S.sterne, titel: 'Deine Sterne – damit holst du dir neue Würfel' }],
    haupt: lauf ? { text: 'Weiterspielen', unter: 'Deine Fünferpasch-Runde wartet', fn: function () { self.fuenfLaden(); } }
                : { text: 'Fünferpasch', unter: '5 Würfel · 3 Würfe · gegen die Stammgäste', fn: function () { self.fuenfEinrichten(); } },
    kacheln: [].concat(lauf ? [{ sym: '🎲', text: 'Neue Runde', unter: 'Fünferpasch von vorn', farbe: ['#ffd77a', '#e9a81f', '#9a6a0a'], fn: function () { self.fuenfEinrichten(); } }] : [], [
      { sym: '🍺', text: 'Mäxchen', unter: 'Bluffen gegen die Gäste', farbe: ['#ffb84a', '#e07a1a', '#8a4208'], fn: function () { self.mxEinrichten('npc'); } },
      { sym: '📱', text: 'Mäxchen-Runde', unter: 'Handy weitergeben', farbe: ['#ff8a9a', '#d8405a', '#8a1a2a'], fn: function () { self.mxEinrichten('party'); } },
      { sym: '🗺️', text: 'Wirtshaus-Reise', unter: '10 Wirte fordern dich', farbe: ['#8ad8ff', '#3a8ad8', '#1a4a8a'], fn: function () { self.reise(); } },
      { sym: '🎨', text: 'Meine Würfel', unter: 'Looks & eigene Fotos', farbe: ['#d8a0ff', '#9a4ae0', '#5a1a9a'], fn: function () { self.sammlung(); } },
      { sym: '⚙️', text: 'Einstellungen', unter: 'Ton, Tempo, Regeln', farbe: ['#c8c8c8', '#8a8a8a', '#4a4a4a'], fn: function () { self.einstellungen(); } }
    ])
  });
  return true;
};
Spiel.prototype.startDa = function () { return !!(this.startbild && this.startbild.offen()); };
Spiel.prototype.startZu = function () { if (this.startbild && this.startbild.offen()) this.startbild.zu(true); };

/* ═════════ Fünferpasch: Runde einrichten ═════════ */
Spiel.prototype.gaesteWaehlen = function (n, ausschluss) {
  var alle = W.GAESTE.filter(function (g) { return !ausschluss || ausschluss.indexOf(g.id) < 0; });
  return mische(alle).slice(0, n).map(function (g) { return g.id; });
};
Spiel.prototype.fuenfEinrichten = function () {
  this.startZu(); this.modus = 'setup';
  var S = this.S.d, self = this;
  if (!S.gaeste || S.gaeste.length !== S.gegner) S.gaeste = this.gaesteWaehlen(S.gegner);
  function zeigen() {
    var g = S.gaeste.map(function (id) { var x = W.gast(id); return '<div><i>' + x.sym + '</i>' + esc(x.n) + '</div>'; }).join('');
    self.fenster('<h2>🎲 Fünferpasch</h2>' +
      '<h3>Wie viele Gegner?</h3><div class="ww-wahl">' + [1, 2, 3].map(function (n) { return '<button type="button" data-a="n" data-w="' + n + '" class="' + (S.gegner === n ? 'an' : '') + '"><em>' + ['👤', '👥', '👨‍👩‍👦'][n - 1] + '</em>' + n + '</button>'; }).join('') + '</div>' +
      '<h3>Wie schlau sind sie?</h3><div class="ww-wahl">' +
        [['gemuetlich', '😊', 'Gemütlich', 'zum Reinkommen'], ['normal', '🙂', 'Normal', 'ausgewogen'], ['fuchs', '🦊', 'Schlau', 'rechnen gut']].map(function (s) {
          return '<button type="button" data-a="s" data-w="' + s[0] + '" class="' + (S.stufe === s[0] ? 'an' : '') + '"><em>' + s[1] + '</em>' + s[2] + '<small>' + s[3] + '</small></button>'; }).join('') + '</div>' +
      '<h3>Am Tisch sitzen:</h3><div class="ww-gaeste">' + g + '</div>' +
      '<div class="ww-rand-knoepfe"><button type="button" class="ww-k" data-a="mischen"><em>🔀</em>Andere Gäste</button><button type="button" class="ww-k haupt" data-a="los"><em>▶</em>Los geht’s!</button></div>',
      {
        n: function (w) { S.gegner = +w; S.gaeste = self.gaesteWaehlen(S.gegner); self.S.sichern(); zeigen(); },
        s: function (w) { S.stufe = w; self.S.sichern(); zeigen(); },
        mischen: function () { S.gaeste = self.gaesteWaehlen(S.gegner, S.gaeste); self.S.sichern(); zeigen(); },
        los: function () { self.fensterZu(); self.fuenfStart({ gaeste: S.gaeste, stufe: S.stufe, regeln: { extra: S.extra } }); }
      }, { zurueck: function () { self.zumStart(); } });
    self.welt.gegnerSetzen(S.gaeste.map(W.gast));
  }
  zeigen();
};
/* cfg: { gaeste: [ids], stufe, regeln, reise: Station oder null } */
Spiel.prototype.fuenfStart = function (cfg, gespeichert) {
  this.startZu(); this.fensterZu(); this.timerWeg();
  this.modus = 'fuenf';
  var self = this, stufe = cfg.stufe || 'normal';
  var sp = [{ name: 'Du', sym: '🙂', mensch: true, z: {} }];
  cfg.gaeste.forEach(function (id, j) { var g = W.gast(id), st = cfg.stufen ? cfg.stufen[j] : stufe; sp.push({ name: g.n, sym: g.sym, id: id, mensch: false, stil: K.stil(st, g.art), stufe: st, z: {} }); });
  if (gespeichert) gespeichert.z.forEach(function (z, i) { if (sp[i]) sp[i].z = z; });
  this.F = { cfg: cfg, sp: sp, dran: gespeichert ? gespeichert.dran : 0, regeln: cfg.regeln || { extra: true }, max: (cfg.regeln && cfg.regeln.wuerfe) || 3, wurf: 0, werte: [1, 1, 1, 1, 1], halten: [false, false, false, false, false], wahl: null, rollt: false };
  var welt = this.welt;
  welt.mxEnde();
  this.raumAnwenden(cfg.raum || this.S.d.raum, cfg.raum ? 'raum' : this.S.d.grund);
  welt.gegnerSetzen(cfg.gaeste.map(W.gast));
  welt.fokus('fuenf');
  welt.wuerfelZahl(5); welt.wuerfelWeg();
  this.unten.style.display = '';
  this.beimTippen = function (e) { self.fuenfTippen(e); };
  this.schuettelZiel = function () { var b = self.unten.querySelector('[data-a="wurf"]'); if (b && !b.disabled) self.fuenfWerfen(); };
  this.fuenfSichern();
  this.zugBeginn();
};
Spiel.prototype.fuenfLaden = function () {
  var l = this.S.d.fuenfLauf; if (!l) return this.fuenfEinrichten();
  this.fuenfStart(l.cfg, l);
};
Spiel.prototype.fuenfSichern = function () {
  var F = this.F; if (!F) return;
  this.S.d.fuenfLauf = { cfg: F.cfg, dran: F.dran, z: F.sp.map(function (p) { return p.z; }) };
  this.S.sichern();
};

/* ───── ein Zug ───── */
Spiel.prototype.zugBeginn = function () {
  var F = this.F;
  F.wurf = 0; F.halten = [false, false, false, false, false]; F.wahl = null; F.tipp = null;
  this.kopf(F.sp, F.dran, 'fuenf');
  this.fuenfUnten();
  if (!F.sp[F.dran].mensch) { var self = this; this.warte(0.7, function () { self.kiZug(); }); }
};
Spiel.prototype.fuenfUnten = function () {
  var F = this.F, p = F.sp[F.dran], self = this, du = F.sp[0];
  var status, knopf;
  if (!p.mensch) status = p.sym + ' ' + esc(p.name) + ' ist dran …<small>Unten siehst du ' + esc(p.name) + 's Zettel</small>';
  else if (F.wurf === 0) status = 'Du bist dran!<small>Tippe auf „Würfeln“' + (this.S.d.schuetteln && this.hatBewegung ? ' oder schüttle das Handy' : '') + '</small>';
  else if (F.wurf < F.max) status = 'Wurf ' + F.wurf + ' von ' + F.max + '<small>Tippe Würfel an, die du behalten willst – dann nochmal würfeln oder ein Feld wählen</small>';
  else status = 'Letzter Wurf!<small>Wähle ein Feld auf deinem Zettel</small>';
  var rest = F.max - F.wurf, alleGehalten = F.halten.every(Boolean);
  if (F.wahl) {
    var pk = K.punkte(F.wahl, F.werte, du.z, F.regeln);
    knopf = '<button type="button" class="ww-k gruen" data-a="eintragen"><em>✔</em><span>' + pk + ' bei ' + FELD[F.wahl][0] + '<small>eintragen</small></span></button>';
  } else knopf = '<button type="button" class="ww-k haupt" data-a="wurf"' + (!p.mensch || rest <= 0 || F.rollt || (F.wurf > 0 && alleGehalten) ? ' disabled' : '') + '><em>🎲</em><span>Würfeln<small>' + (rest > 0 ? 'noch ' + rest + '×' : 'keiner mehr') + '</small></span></button>';
  var h = '<div class="ww-status">' + status + '</div>' + this.zettelHtml(p.mensch ? du : p, p.mensch && F.wurf > 0 && !F.rollt) +
    '<div class="ww-reihe"><button type="button" class="ww-k" data-a="tipp"' + (!p.mensch || F.wurf === 0 || F.rollt ? ' disabled' : '') + ' title="Zeigt dir, was ein schlauer Spieler jetzt machen würde"><em>💡</em>Tipp</button>' + knopf + '</div>';
  this.unten.innerHTML = h;
  this.unten.onclick = function (e) {
    var b = e.target.closest('[data-a],[data-f]'); if (!b || b.disabled) return;
    self.bewegungErlauben();
    if (b.hasAttribute('data-f')) return self.feldTippen(b.getAttribute('data-f'));
    var a = b.getAttribute('data-a');
    if (a === 'wurf') self.fuenfWerfen();
    else if (a === 'eintragen') self.fuenfEintragen(F.wahl);
    else if (a === 'tipp') self.fuenfTipp();
  };
  this.anpassen();
};
Spiel.prototype.zettelHtml = function (p, vorschau) {
  var F = this.F, z = p.z, h = '<div class="ww-zettel">';
  var reihen = ['e1', 'drei', 'e2', 'vier', 'e3', 'full', 'e4', 'klein', 'e5', 'gross', 'e6', 'fuenf', null, 'chance'];
  reihen.forEach(function (f) {
    if (!f) { var o = K.obenSumme(z), bon = K.bonus(z); h += '<div class="ww-f" title="Bonus: oben mindestens 63 Punkte = 35 extra"><i>🎁</i><span>Bonus</span><b style="font-size:13px">' + (bon ? '<span style="color:#2a7a2a">+35</span>' : o + '/63') + '</b></div>'; return; }
    var kl = 'ww-f', wert = '';
    if (z[f] != null) { kl += ' voll'; wert = z[f]; }
    else if (vorschau) { var pk = K.punkte(f, F.werte, z, F.regeln); kl += pk > 0 ? ' moeglich' : ' null'; wert = pk; if (F.wahl === f) kl += ' gewaehlt'; if (F.tipp === f) kl += ' tipp'; }
    h += '<button type="button" class="' + kl + '"' + (z[f] == null && vorschau ? ' data-f="' + f + '"' : ' disabled') + ' title="' + esc(FELD[f][2]) + '"><i>' + FELD[f][1] + '</i><span>' + FELD[f][0] + '</span><b>' + wert + '</b></button>';
  });
  return h + '<div class="ww-bonus"><span>Gesamt</span><b>' + K.gesamt(z) + (z.x ? ' (+' + z.x + '× Extra-Pasch)' : '') + '</b></div></div>';
};
Spiel.prototype.feldTippen = function (f) {
  var F = this.F;
  if (F.wahl === f) return this.fuenfEintragen(f);   /* zweimal tippen = eintragen */
  F.wahl = f; TON.tipp();
  this.fuenfUnten();
};
Spiel.prototype.fuenfTipp = function () {
  var F = this.F, t = K.tipp(F.werte, F.max - F.wurf, F.sp[0].z, F.regeln), self = this;
  if (t.art === 'halten') {
    var wechsel = [];
    for (var i = 0; i < 5; i++) if (!!t.halten[i] !== !!F.halten[i]) wechsel.push(i);
    if (!wechsel.length) { this.toast('💡 Passt so – würfle die anderen nochmal!'); return; }
    this.toast('💡 Behalte die leuchtenden Würfel und würfle den Rest');
    wechsel.forEach(function (i, k) { setTimeout(function () { F.halten[i] = t.halten[i]; self.welt.halten(i, t.halten[i], 0); TON.halten(t.halten[i]); if (k === wechsel.length - 1) self.fuenfUnten(); }, k * 180); });
  } else { F.tipp = t.feld; F.wahl = t.feld; this.toast('💡 Am besten: ' + FELD[t.feld][0]); this.fuenfUnten(); }
};
Spiel.prototype.fuenfTippen = function (e) {
  var F = this.F; if (!F || !F.sp[F.dran].mensch || F.wurf === 0 || F.wurf >= F.max || F.rollt) return;
  var i = this.welt.trefferWuerfel(e.clientX, e.clientY); if (i < 0) return;
  F.halten[i] = !F.halten[i]; F.tipp = null;
  this.welt.halten(i, F.halten[i], 0); TON.halten(F.halten[i]);
  this.fuenfUnten();
};
Spiel.prototype.fuenfWerfen = function (fertig) {
  var F = this.F, self = this; if (F.rollt || F.wurf >= F.max) return;
  var welche = [], i, stat = F.sp[F.dran].mensch ? this.S.d.stat.du : this.S.d.stat.sie;
  for (i = 0; i < 5; i++) if (F.wurf === 0 || !F.halten[i]) welche.push(i);
  if (!welche.length) return;
  welche.forEach(function (i) { F.werte[i] = 1 + Math.floor(Math.random() * 6); stat[F.werte[i] - 1]++; });
  if (F.wurf === 0) F.halten = [false, false, false, false, false];
  F.rollt = true; F.wahl = null; F.tipp = null; F.wurf++;
  this.fuenfUnten();
  this.eigenerWurf = !!F.sp[F.dran].mensch;
  this.welt.werfen(F.werte, welche, F.dran, function () {
    F.rollt = false; self.eigenerWurf = false;
    if (F.sp[F.dran].mensch) {
      self.fuenfUnten();
      var c = K.zaehle(F.werte);
      if (c.indexOf(5) > 0) { self.toast('🎉 FÜNFERPASCH!', 2.4); self.welt.funken.konfetti(90); TON.jubel(); self.vib([80, 60, 80, 60, 220]); }
    }
    if (fertig) fertig();
  });
};
Spiel.prototype.fuenfEintragen = function (f) {
  var F = this.F, p = F.sp[F.dran], self = this; if (!f || p.z[f] != null) return;
  var pk = K.eintragen(p.z, f, F.werte, F.regeln);
  F.wahl = null; F.tipp = null;
  /* Freude: welche Würfel zählen? */
  var zaehlt = [0, 1, 2, 3, 4];
  if (f.charAt(0) === 'e') { var n = +f.charAt(1); zaehlt = zaehlt.filter(function (i) { return F.werte[i] === n; }); }
  if (pk > 0) this.welt.huepfen(zaehlt, pk >= 25 ? 0xffd84a : 0xffb070);
  TON.eintragen(pk >= 20);
  if (p.mensch) {
    var r = this.unten.getBoundingClientRect(), rr = this.root.getBoundingClientRect();
    this.plus(pk > 0 ? '+' + pk : '0', r.left - rr.left + r.width / 2, r.top - rr.top + 10);
  }
  this.kopf(F.sp, F.dran, 'fuenf');
  if (p.mensch) this.fuenfUnten();
  this.warte(p.mensch ? 0.9 : 1.1, function () { self.naechster(); });
};
Spiel.prototype.naechster = function () {
  var F = this.F;
  if (F.sp.every(function (p) { return K.voll(p.z); })) return this.fuenfEnde();
  F.dran = (F.dran + 1) % F.sp.length;
  this.fuenfSichern();
  this.zugBeginn();
};

/* ───── Gegner-Zug (sichtbar, mit kleinen Pausen) ───── */
Spiel.prototype.kiZug = function () {
  var F = this.F, p = F.sp[F.dran], self = this, sitz = F.dran, R = Math.random;
  var figur = sitz - 1;
  function wurfFertig() {
    if (F.wurf >= F.max) return feld();
    var b = K.kiBehalten(F.werte, F.max - F.wurf, p.z, F.regeln, p.stil, R);
    if (b.alle) return feld();
    if (R() < 0.35) self.welt.reaktion(figur, 'denken');
    self.warte(0.55, function () {
      var wechsel = []; for (var i = 0; i < 5; i++) if (!!b.halten[i] !== !!F.halten[i]) wechsel.push(i);
      wechsel.forEach(function (i, k) { self.warte(k * 0.22, function () { F.halten[i] = b.halten[i]; self.welt.halten(i, b.halten[i], sitz); TON.halten(b.halten[i]); }); });
      self.warte(0.3 + wechsel.length * 0.22, function () { self.fuenfWerfen(function () { self.warte(0.45, wurfFertig); }); });
    });
  }
  function feld() {
    var f = K.kiFeld(F.werte, p.z, F.regeln, p.stil, R), pk = K.punkte(f, F.werte, p.z, F.regeln);
    self.blase(sitz, (pk > 0 ? '+' + pk + ' ' : '0 ') + FELD[f][0], 1.9);
    self.welt.reaktion(figur, pk >= 25 || (f.charAt(0) === 'e' && pk >= 3 * +f.charAt(1)) ? 'freude' : pk === 0 ? 'traurig' : 'nicken');
    if (pk === 0 && F.sp.length > 2 && R() < 0.6) {   /* eine Null – die anderen Gäste kichern */
      var andere = []; for (var j = 1; j < F.sp.length; j++) if (j !== sitz) andere.push(j);
      var wer = andere[Math.floor(R() * andere.length)];
      self.warte(0.6, function () { self.welt.reaktion(wer - 1, 'lachen'); self.blase(wer, 'Hihihi … 😆', 1.4); TON.kichern(); });
    }
    self.warte(0.35, function () { self.fuenfEintragen(f); });
  }
  this.fuenfWerfen(function () { self.warte(0.5, wurfFertig); });
};

/* ───── Ende der Runde ───── */
Spiel.prototype.fuenfEnde = function () {
  var F = this.F, self = this, S = this.S.d;
  S.fuenfLauf = null;
  var liste = F.sp.map(function (p, i) { return { p: p, i: i, g: K.gesamt(p.z) }; }).sort(function (a, b) { return b.g - a.g; });
  var du = liste.filter(function (x) { return x.i === 0; })[0], platz = liste.indexOf(du) + 1, gewonnen = platz === 1 && (liste.length === 1 || liste[1].g < du.g);
  var sterne = gewonnen ? 1 + (F.sp.length - 1) + (F.cfg.stufe === 'fuchs' ? 2 : F.cfg.stufe === 'normal' ? 1 : 0) : platz < F.sp.length ? 1 : 0;
  S.partien++; if (gewonnen) S.siege.fuenf++; if (du.g > S.bester) S.bester = du.g;
  if (this.opts.onNext) try { this.opts.onNext(); } catch (e) {}   /* neue Fassung da? (nur Knopf, nie von selbst) */
  var reiseText = '';
  if (F.cfg.reise) reiseText = this.reiseErgebnis(F.cfg.reise, gewonnen);
  S.sterne += sterne; this.S.sichern();
  if (gewonnen) { TON.jubel(); this.vib([60, 40, 60, 40, 300]); this.welt.funken.konfetti(140); F.sp.forEach(function (p, i) { if (i) self.welt.reaktion(i - 1, 'staunen'); }); }
  else { TON.pech(); this.welt.reaktion(liste[0].i - 1, 'freude'); }
  var medal = ['🥇', '🥈', '🥉', '4.'];
  this.unten.style.display = 'none'; this.anpassen();
  this.fenster('<h2>' + (gewonnen ? '🏆 Gewonnen!' : platz === 2 ? '🥈 Knapp dran!' : '🍺 Runde vorbei') + '</h2>' +
    '<div class="ww-rang">' + liste.map(function (x, k) { return '<div class="' + (x.i === 0 ? 'du' : '') + '"><b>' + medal[k] + '</b><span>' + x.p.sym + ' ' + esc(x.p.name) + '</span><b>' + x.g + '</b></div>'; }).join('') + '</div>' +
    (sterne ? '<p>⭐ +' + sterne + ' ' + (sterne === 1 ? 'Stern' : 'Sterne') + ' – du hast jetzt ' + S.sterne + '</p>' : '<p>Nächstes Mal klappt’s! 🍀</p>') + reiseText +
    '<div class="ww-rand-knoepfe"><button type="button" class="ww-k" data-a="start"><em>🏠</em>Start</button>' +
    (F.cfg.reise ? '<button type="button" class="ww-k haupt" data-a="reise"><em>🗺️</em>Zur Reise</button>' : '<button type="button" class="ww-k haupt" data-a="nochmal"><em>🔁</em>Nochmal</button>') + '</div>',
    { start: function () { self.zumStart(); }, nochmal: function () { self.fuenfStart(F.cfg); }, reise: function () { self.zumStart(); self.reise(); } },
    { zurueck: function () { self.zumStart(); } });
};
Spiel.prototype.alleZettel = function () {
  var F = this.F, self = this; if (!F) return;
  var h = '<h2>📋 Alle Zettel</h2><table class="ww-tab"><tr><th></th>' + F.sp.map(function (p) { return '<th>' + p.sym + '</th>'; }).join('') + '</tr>';
  K.OBEN.concat(['bonus'], K.UNTEN).forEach(function (f) {
    if (f === 'bonus') { h += '<tr class="sum"><td>🎁 Bonus</td>' + F.sp.map(function (p) { return '<td>' + (K.bonus(p.z) || (K.obenSumme(p.z) + '/63')) + '</td>'; }).join('') + '</tr>'; return; }
    h += '<tr><td>' + FELD[f][1] + ' ' + FELD[f][0] + '</td>' + F.sp.map(function (p) { return '<td>' + (p.z[f] == null ? '·' : p.z[f]) + '</td>'; }).join('') + '</tr>';
  });
  h += '<tr class="sum"><td>Gesamt</td>' + F.sp.map(function (p) { return '<td>' + K.gesamt(p.z) + '</td>'; }).join('') + '</tr></table>' +
    '<button type="button" class="ww-k haupt" data-a="zu"><em>✔</em>Weiter</button>';
  this.fenster(h, { zu: function () { self.fensterZu(); } }, { zuDurchRand: true });
};

/* ═════════ Einstellungen ═════════ */
Spiel.prototype.einstellungen = function () {
  this.startZu(); this.modus = 'menue';
  var S = this.S.d, self = this;
  function sw(k, t, u) { return '<div class="ww-schalter"><span>' + t + '<small>' + u + '</small></span><button type="button" class="ww-sw' + (S[k] ? ' an' : '') + '" data-a="sw" data-w="' + k + '"></button></div>'; }
  function zeigen() {
    var st = S.stat, sd = st.du.reduce(function (a, b) { return a + b; }, 0), ss = st.sie.reduce(function (a, b) { return a + b; }, 0);
    function pz(a, s) { return a.map(function (x, i) { return '⚀⚁⚂⚃⚄⚅'.charAt(i) + ' ' + (s ? Math.round(x * 100 / s) : 0) + '%'; }).join(' · '); }
    self.fenster('<h2>⚙️ Einstellungen</h2>' +
      sw('ton', '🔊 Ton', 'Klackern, Becher, Jubel') +
      sw('flott', '⏩ Flott spielen', 'Die Gäste denken schneller') +
      sw('schuetteln', '📳 Handy schütteln = würfeln', 'Statt auf den Knopf zu tippen') +
      sw('vib', '📳 Vibration', 'Kleiner Ruck, wenn deine Würfel fallen') +
      '<button type="button" class="ww-k" data-a="test"><em>🔧</em>Schütteln & Vibration testen</button>' +
      sw('extra', '🎉 Extra-Fünferpasch', 'Jeder weitere Fünferpasch bringt +50 und zählt als Joker') +
      '<h3>📊 Glücks-Zettel – alle würfeln mit demselben Zufall</h3><p style="font-size:13px;text-align:left">Du (' + sd + ' Würfe): ' + pz(st.du, sd) + '<br>Die Gäste (' + ss + '): ' + pz(st.sie, ss) + '</p>' +
      '<p style="font-size:13px">🏆 Fünferpasch gewonnen: ' + S.siege.fuenf + ' · Mäxchen gewonnen: ' + S.siege.mx + ' · Bestes Ergebnis: ' + S.bester + '</p><div class="ww-stand"></div>' +
      '<button type="button" class="ww-k haupt" data-a="zu"><em>✔</em>Fertig</button>',
      {
        sw: function (k) { S[k] = !S[k]; self.S.sichern(); TON.an(S.ton); if (k === 'schuetteln' && S[k]) self.bewegungErlauben(); if (k === 'vib' && S[k]) self.vib(80); zeigen(); },
        test: function () { self.bewegungErlauben(); self.schuettelTest(); },
        zu: function () { self.fensterZu(); self.zumStart(); }
      }, { zurueck: function () { self.zumStart(); } });
    if (self.vonVorn) self.vonVorn.fuelle(self.$('.ww-stand'), function (sym, titel, unter) {
      return '<button type="button" class="ww-k" style="width:100%;margin:8px 0;justify-content:flex-start;text-align:left;gap:12px;padding:8px 14px"><em>' + sym + '</em><span>' + titel + '<small style="display:block;font-size:13px;font-weight:700;opacity:.8;margin-top:3px">' + unter + '</small></span></button>'; });
  }
  zeigen();
};

/* ═════════ Handy schütteln ═════════ */
var SCHWELLE = 9;   /* m/s² ohne Schwerkraft: normales Becher-Schütteln liegt bei 12–35, Gehen meist unter 6 */
Spiel.prototype.schuettelLauscher = function () {
  var self = this, letzte = 0, stoesse = [], letzterStoss = 0;
  this.hatBewegung = 'DeviceMotionEvent' in window && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  this.bew = { t: 0, st: 0, erkannt: 0 };   /* für den Test: wann zuletzt Daten kamen, wie stark, wann erkannt */
  this.beiBewegung = function (e) {
    if (!self.root.isConnected) return;
    var a = e.acceleration, dyn;
    if (a && a.x != null) dyn = Math.sqrt(a.x * a.x + a.y * a.y + (a.z || 0) * (a.z || 0));
    else { a = e.accelerationIncludingGravity; if (!a || a.x == null) return; dyn = Math.abs(Math.sqrt(a.x * a.x + a.y * a.y + (a.z || 0) * (a.z || 0)) - 9.81); }
    var jetzt = Date.now(), b = self.bew;
    b.t = jetzt; b.st = dyn;
    /* ein Stoß = ein Ausschlag über der Schwelle; hin und her = mehrere Stöße */
    if (dyn > SCHWELLE && jetzt - letzterStoss > 90) { letzterStoss = jetzt; stoesse.push(jetzt); }
    stoesse = stoesse.filter(function (t) { return jetzt - t < 900; });
    if (stoesse.length >= 3 && jetzt - letzte > 1500) {
      letzte = jetzt; stoesse = []; b.erkannt = jetzt;
      if (!self.S.d.schuetteln || !self.schuettelZiel || self.offenesFenster) return;
      var z = self.schuettelZiel; z();
    }
  };
  /* immer gleich zuhören: auch Chrome auf Android kennt inzwischen requestPermission, liefert die Bewegung aber ohne Frage.
     Nur das iPhone braucht zusätzlich die Erlaubnis nach einem Tippen (bewegungErlauben – doppelt anmelden schadet nicht). */
  if (this.hatBewegung) window.addEventListener('devicemotion', this.beiBewegung);
};
/* Vibration (Android; iPhone kann es im Browser nicht). Lautlos gestellte Handys lässt der Browser nicht vibrieren. */
Spiel.prototype.vib = function (muster) {
  if (!this.S.d.vib || !navigator.vibrate) return;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try { navigator.vibrate(muster); } catch (e) {}
};
Spiel.prototype.vibKlack = function (s) {
  var jetzt = Date.now(); if (jetzt - (this.vibZuletzt || 0) < 110) return;
  this.vibZuletzt = jetzt; this.vib(Math.round(12 + 26 * Math.min(1, s)));
};
/* Test-Fenster: kommt Bewegung an? Vibriert es? – damit man sieht, woran es liegt */
Spiel.prototype.schuettelTest = function () {
  var self = this, start = Date.now(), b = this.bew, gemeldet = b.erkannt, spitze = 0, erkanntBis = 0;
  var kannVib = !!navigator.vibrate, frage = !!(window.DeviceMotionEvent && DeviceMotionEvent.requestPermission) &&
    (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
  var k = this.fenster('<h2>📳 Schütteln & Vibration</h2>' +
    '<div class="ww-test"><b class="ww-test-bew">⏳ Ich horche auf dein Handy …</b>' +
    '<div class="ww-pegel"><i></i><s></s></div>' +
    '<small class="ww-test-tipp">Schüttle das Handy wie einen Würfelbecher!</small>' +
    (frage ? '<button type="button" class="ww-k" data-a="erlauben"><em>✋</em>Bewegung erlauben</button>' : '') + '</div>' +
    '<div class="ww-test"><b>' + (kannVib ? 'Spürst du das?' : '📵 Hier kann der Browser nicht vibrieren') + '</b>' +
    (kannVib ? '<button type="button" class="ww-k" data-a="vib"><em>📳</em>Jetzt vibrieren</button><small class="ww-test-vib"></small>'
             : '<small>Das ist zum Beispiel beim iPhone so – gespielt wird trotzdem ganz normal.</small>') + '</div>' +
    '<button type="button" class="ww-k haupt" data-a="zu"><em>✔</em>Fertig</button>',
    {
      vib: function () {
        try { navigator.vibrate([200, 100, 200]); } catch (e) {}
        k.querySelector('.ww-test-vib').innerHTML = 'Nichts gespürt? Steht dein Handy auf <b>„Lautlos“</b>? Dann lässt der Browser es nicht vibrieren – stell auf „Vibrieren“ oder „Ton“. Hilft das nicht: in den Handy-Einstellungen unter „Ton und Vibration“ das Vibrieren einschalten.';
      },
      erlauben: function () { self.bewegungErlauben(); },
      zu: function () { self.einstellungen(); }
    }, { zurueck: function () { self.einstellungen(); } });
  var bewEl = k.querySelector('.ww-test-bew'), pegel = k.querySelector('.ww-pegel i'), tipp = k.querySelector('.ww-test-tipp');
  k.querySelector('.ww-pegel s').style.left = (SCHWELLE / 25 * 100) + '%';
  var uhr = setInterval(function () {
    if (!k.isConnected || self.tot) { clearInterval(uhr); return; }
    var jetzt = Date.now();
    spitze = Math.max(jetzt - b.t < 400 ? b.st : 0, spitze * 0.8);
    pegel.style.width = Math.min(100, spitze / 25 * 100) + '%';
    if (b.erkannt > gemeldet) { gemeldet = b.erkannt; erkanntBis = jetzt + 1600; TON.ruetteln(0.6); self.vib(60); }
    if (!('DeviceMotionEvent' in window)) {
      bewEl.textContent = '❌ Dieses Gerät meldet keine Bewegung';
      tipp.textContent = 'Kein Problem: einfach auf „Würfeln“ bzw. „Becher schütteln“ tippen.';
    } else if (jetzt < erkanntBis) {
      bewEl.textContent = '🎲 Erkannt! Genau so würfelst du im Spiel.';
    } else if (jetzt - b.t < 1000) {
      bewEl.textContent = '✅ Dein Handy meldet Bewegung';
      tipp.textContent = 'Schüttle kräftig hin und her, bis der Balken über den weißen Strich geht.';
    } else if (jetzt - start > 2500) {
      bewEl.textContent = '⚠️ Dein Handy schickt keine Bewegung';
      tipp.innerHTML = frage ? 'Tippe auf „Bewegung erlauben“ und bestätige die Frage.'
        : 'In Chrome: ⋮ → Einstellungen → Website-Einstellungen → <b>Bewegungssensoren</b> → erlauben. Am PC gibt es keine – dort einfach tippen.';
    }
  }, 100);
};
/* iPhone: einmal fragen (nur nach einem Tippen erlaubt) */
Spiel.prototype.bewegungErlauben = function () {
  var self = this;
  if (window.DeviceMotionEvent && DeviceMotionEvent.requestPermission && !this.bewegungGefragt) {
    this.bewegungGefragt = true;
    DeviceMotionEvent.requestPermission().then(function (s) { if (s === 'granted') window.addEventListener('devicemotion', self.beiBewegung); }, function () {});
  }
};

/* ═════════ Zurück-Taste + Aufräumen ═════════ */
Spiel.prototype.zurueck = function () {
  /* Fenster, in denen man etwas wählen MUSS (Bestimmen, Aufgabe, Handy weitergeben), bleiben offen – sonst bliebe das Spiel hängen */
  if (this.offenesFenster) { if (this.fensterZurueck) this.fensterZu(true); return true; }
  if (this.modus && this.modus !== 'start') { this.zumStart(); return true; }
  return false;
};
Spiel.prototype.zerstoeren = function () {
  this.startZu(); this.S.sichern(); this.S.sichern = function () {};
  this.tot = true; this.timerWeg();
  window.removeEventListener('resize', this.beimResize);
  window.removeEventListener('devicemotion', this.beiBewegung);
  if (this.ro) this.ro.disconnect();
  this.welt.destroy();
  if (this.root.parentNode) this.root.parentNode.removeChild(this.root);
};

window.WuerfelWirtshaus = {
  start: function (platz, opts) { return (window.SpielStand ? window.SpielStand.huelle(los) : los)(platz, opts); }
};
function los(platz, opts) {
    var s = new Spiel(platz, opts);
    return { zurueck: function () { return s.zurueck(); }, back: function () { return s.zurueck(); }, destroy: function () { s.zerstoeren(); }, spiel: s };
}
})();
/* 🎲 Würfel-Wirtshaus – Teil 8: Mäxchen
   Zwei Würfel unter dem Becher auf dem Bierdeckel. Wer dran ist, schüttelt, schaut heimlich drunter und sagt eine Zahl an –
   die muss höher sein als die davor (oder er flunkert). Der Nächste glaubt (und muss selbst höher kommen) oder deckt auf.
   Ein Mäxchen wird nie weitergegeben: es geht sofort auf, und wer es hat, bestimmt den Verlierer (oder alle anderen verlieren).
   Wer verliert, gibt einen Bierdeckel ab. Gegen die Stammgäste oder als Runde mit Freunden (Handy weitergeben). */
(function () {
'use strict';
var W = window.Wuerfel, Spiel = W.Spiel, esc = W.esc;
var K, TON;
var PFOTEN_TIPP = '🐾 Kleiner Tipp: Manche Gäste trommeln mit den Pfoten, wenn sie flunkern – aber nicht immer!';

/* Sprüche am Tisch – damit es sich anfühlt wie echtes Würfeln mit Freunden (% = Name) */
var SPR = {
  erwischt: ['Ups … 🙈', 'Das war nur ein Test! 😅', 'Mist, ertappt!', 'Ich hab nur geübt …', 'Wer hat mich verpetzt? 🐾', 'Oh, oh … 😬'],
  erwischtDu: ['Pokerface üben! 😂', 'Gut geblufft ist halb gewonnen … diesmal nicht 😅', 'Die Nase wird länger … 🤥'],
  lacher: ['Hahaha! 😂', 'Pinocchio! 🤥', 'Ertappt! 😆', 'Hihihi …', 'Das roch man doch! 👃', 'Nase wird länger! 🤥'],
  pinocchio: ['Pinocchio-Alarm! % hat geflunkert! 😂', '% wurde beim Flunkern erwischt! 😆', 'Ertappt, %! Die Nase wächst … 🤥'],
  recht: ['Tja! 😎', 'Hab ich doch gesagt!', 'Siehste! 😏', 'Ehrlich währt am längsten!', 'Ich lüge nie … fast nie 😇'],
  mist: ['Och nö … 😩', 'Mist!', 'Hätte ich’s bloß geglaubt …', 'Grrr … 😤'],
  mistDu: ['Hättest du’s mal geglaubt … 😄', 'Das war die Wahrheit! 😎'],
  rechtParty: ['% hat die Wahrheit gesagt! 😎', 'Ehrlich, %! Respekt 😇', 'Kein Flunkern bei %! 😏'],
  denken: ['Hmm …', 'Na warte …', 'Ich riech da was 👃', 'Sicher? 🤨', 'Moment mal …', 'Lass mich überlegen …'],
  glauben: ['Na gut … 😏', 'Ich trau dir mal', 'Glaub ich!', 'Passt schon 👍', 'Wird schon stimmen …'],
  schuetteln: ['Komm schon! 🎲', 'Bitte ein Mäxchen …', 'Klapper, klapper!', 'Jetzt aber!', 'Glück, komm her! 🍀']
};
function zuf(l) { return l[Math.floor(Math.random() * l.length)]; }
function mxName(c) {
  if (c === 21) return 'Mäxchen';
  if (c % 11 === 0) return `${c / 11}er-Pasch`;   /* als Vorlage, damit die Übersetzung die Zahl frei stellen kann */
  return String(c);
}
function mxRuf(c) { return c === 21 ? 'Mäxchen! 🎉' : mxName(c) + '!'; }
W.mxName = mxName;

var REGELN = [
  ['bestimmt', '👉', 'Mäxchen bestimmt', 'Wer es hat, zeigt auf einen, der verliert'],
  ['alle', '🍻', 'Alle anderen', 'Bei Mäxchen verliert jeder andere einen Deckel']
];
function regelOk(r) { return r === 'alle' ? 'alle' : 'bestimmt'; }
var AUFGABEN_STUFE = [['aus', '🚫', 'Keine'], ['familie', '👨‍👩‍👧', 'Familie'], ['party', '🎉', 'Party'], ['kneipe', '🍺', 'Kneipe', 'Erwachsene']];

/* ═════════ Einrichten ═════════ */
Spiel.prototype.mxEinrichten = function (art) {
  K = W.kern; TON = W.ton;
  this.startZu(); this.modus = 'setup';
  var S = this.S.d, self = this, c = art === 'party' ? S.party : S.mx;
  c.regel = regelOk(c.regel);
  if (art === 'npc' && (!c.gaeste || c.gaeste.length !== c.gegner)) c.gaeste = this.gaesteWaehlen(c.gegner);
  function wahl(a, liste, wert) {
    return '<div class="ww-wahl">' + liste.map(function (x) { return '<button type="button" data-a="' + a + '" data-w="' + x[0] + '" class="' + (String(wert) === String(x[0]) ? 'an' : '') + '"><em>' + x[1] + '</em>' + x[2] + (x[3] ? '<small>' + x[3] + '</small>' : '') + '</button>'; }).join('') + '</div>';
  }
  function zeigen() {
    var h = '<h2>' + (art === 'party' ? '📱 Mäxchen-Runde' : '🍺 Mäxchen') + '</h2>';
    if (art === 'party') {
      h += '<p style="font-size:14px">Ihr sitzt zusammen und gebt das Handy reihum weiter. Tragt eure Namen ein (2 bis 10):</p><div style="display:flex;flex-direction:column;gap:6px">';
      c.namen.forEach(function (n, i) {
        h += '<div style="display:flex;gap:6px"><input type="text" maxlength="14" data-n="' + i + '" value="' + esc(n) + '" placeholder="Spieler ' + (i + 1) + '" style="flex:1;min-height:46px;border-radius:12px;border:0;padding:0 12px;font:inherit;font-weight:800;font-size:17px;color:#3a2410;background:#fbf3df">' +
          (c.namen.length > 2 ? '<button type="button" class="ww-k" style="flex:none;min-height:46px;width:50px" data-a="weg" data-w="' + i + '" title="Spieler entfernen">✖</button>' : '') + '</div>';
      });
      h += '</div>' + (c.namen.length < 10 ? '<button type="button" class="ww-k" data-a="dazu"><em>➕</em>Spieler dazu</button>' : '');
      h += '<h3>Aufgaben-Karten für Verlierer</h3>' + wahl('auf', AUFGABEN_STUFE, c.aufgaben);
    } else {
      h += '<h3>Wie viele Gegner?</h3>' + wahl('n', [[1, '👤', '1'], [2, '👥', '2'], [3, '👨‍👩‍👦', '3']], c.gegner);
      h += '<h3>Am Tisch sitzen:</h3><div class="ww-gaeste">' + c.gaeste.map(function (id) { var g = W.gast(id); return '<div><i>' + g.sym + '</i>' + esc(g.n) + '</div>'; }).join('') + '</div>';
    }
    h += '<h3>Bierdeckel pro Spieler (= Leben)</h3>' + wahl('l', [[3, '🍺', '3', 'schnell'], [5, '🍺', '5', 'länger']], c.leben);
    h += '<h3>🎉 Wer ein Mäxchen würfelt, deckt sofort auf – und dann?</h3>' + wahl('r', REGELN, c.regel);
    h += '<div class="ww-rand-knoepfe"><button type="button" class="ww-k" data-a="regeln"><em>❓</em>So geht’s</button>' +
      (art === 'npc' ? '<button type="button" class="ww-k" data-a="mischen"><em>🔀</em>Andere</button>' : '') +
      '<button type="button" class="ww-k haupt" data-a="los"><em>▶</em>Los!</button></div>';
    var k = self.fenster(h, {
      n: function (w) { c.gegner = +w; c.gaeste = self.gaesteWaehlen(c.gegner); merken(); zeigen(); },
      l: function (w) { c.leben = +w; merken(); zeigen(); },
      r: function (w) { c.regel = w; merken(); zeigen(); },
      auf: function (w) { c.aufgaben = w; merken(); zeigen(); },
      dazu: function () { lesen(); c.namen.push(''); merken(); zeigen(); },
      weg: function (w) { lesen(); c.namen.splice(+w, 1); merken(); zeigen(); },
      mischen: function () { c.gaeste = self.gaesteWaehlen(c.gegner, c.gaeste); merken(); zeigen(); },
      regeln: function () { lesen(); self.mxRegeln(function () { zeigen(); }); },
      los: function () {
        lesen(); merken(); self.fensterZu();
        if (art === 'party') self.mxStart({ art: 'party', namen: c.namen.map(function (n, i) { return n.trim() || 'Spieler ' + (i + 1); }), leben: c.leben, regel: c.regel, aufgaben: c.aufgaben });
        else self.mxStart({ art: 'npc', gaeste: c.gaeste, leben: c.leben, regel: c.regel });
      }
    }, { zurueck: function () { self.zumStart(); } });
    [].forEach.call(k.querySelectorAll('input[data-n]'), function (inp) { inp.addEventListener('change', lesen); });
    if (art === 'npc') self.welt.gegnerSetzen(c.gaeste.map(W.gast));
    else self.welt.gegnerSetzen([]);
  }
  function lesen() { if (!self.offenesFenster) return; [].forEach.call(self.offenesFenster.querySelectorAll('input[data-n]'), function (inp) { c.namen[+inp.getAttribute('data-n')] = inp.value; }); }
  function merken() { self.S.sichern(); }
  zeigen();
};
Spiel.prototype.mxRegeln = function (weiter) {
  var self = this;
  this.fenster('<h2>❓ So geht Mäxchen</h2>' +
    '<p style="text-align:left">🎲 Wer dran ist, <b>schüttelt</b> den Becher und <b>schaut heimlich</b> drunter.</p>' +
    '<p style="text-align:left">🗣️ Dann sagt er eine Zahl an – <b>höher als die davor</b>. Ob sie stimmt, weiß nur er … 😏</p>' +
    '<p style="text-align:left">🤔 Der Nächste <b>glaubt</b> es (dann schüttelt er selbst und muss noch höher ansagen) – oder er <b>deckt auf</b>.</p>' +
    '<p style="text-align:left">🔍 Sagt er „Gelogen!“, wird aufgedeckt: Stimmt die Zahl (oder liegt sogar mehr drunter), verliert der Zweifler. Hat einer geflunkert, verliert der Flunkerer.</p>' +
    '<p style="text-align:left">🎉 Ein <b>Mäxchen</b> (2 + 1) wird nie weitergegeben – es geht <b>sofort auf</b>! Dann bestimmt, wer es hat, wer verliert (oder alle anderen verlieren – je nach Regel).</p>' +
    '<p style="text-align:left">🍺 Wer verliert, gibt einen <b>Bierdeckel</b> ab (bei der Handy-Runde gibt’s dazu eine Aufgabe). Danach fängt eine neue Runde an. Ohne Deckel ist man raus – wer zuletzt noch Deckel hat, gewinnt!</p>' +
    '<h3>Reihenfolge (klein → groß)</h3><p style="font-size:14px">31 · 32 · 41 · 42 · 43 · 51 … 65 · dann die Päsche 1er bis 6er · ganz oben <b>Mäxchen</b> (2 + 1)</p>' +
    '<p style="font-size:14px">Wer einen 6er-Pasch glaubt, braucht ein echtes Mäxchen – sonst hat er verloren.</p>' +
    '<p style="font-size:14px">Die größere Zahl steht immer vorn: 3 und 5 sind „53“.</p>' +
    '<button type="button" class="ww-k haupt" data-a="ok"><em>👍</em>Alles klar</button>', { ok: function () { self.fensterZu(); if (weiter) weiter(); } }, { zurueck: weiter });
};

/* ═════════ Spiel starten ═════════ */
Spiel.prototype.mxStart = function (cfg) {
  K = W.kern; TON = W.ton;
  this.startZu(); this.fensterZu(); this.timerWeg();
  this.modus = 'mx';
  var self = this, sp = [];
  if (cfg.art === 'party') cfg.namen.forEach(function (n) { sp.push({ name: n, sym: '🙂', mensch: true, sitz: 0 }); });
  else {
    sp.push({ name: 'Du', sym: '🙂', mensch: true, sitz: 0 });
    cfg.gaeste.forEach(function (id, j) { var g = W.gast(id); sp.push({ name: g.n, sym: g.sym, g: g, mensch: false, sitz: j + 1 }); });
  }
  var symbole = ['😀', '😎', '🤠', '🥳', '😺', '🦄', '🐼', '🐙', '🦊', '🐸'];
  sp.forEach(function (p, i) { p.leben = p.leben0 = cfg.leben || 3; p.raus = false; p.ruf = 1; if (cfg.art === 'party') p.sym = symbole[i % symbole.length]; });
  cfg.regel = regelOk(cfg.regel);
  this.M = { cfg: cfg, sp: sp, party: cfg.art === 'party', regeln: { alle: cfg.regel === 'alle' }, benutzt: {}, tippGezeigt: false };
  var welt = this.welt;
  this.raumAnwenden(cfg.raum || this.S.d.raum, cfg.raum ? 'raum' : this.S.d.grund);
  welt.gegnerSetzen(this.M.party ? [] : cfg.gaeste.map(W.gast));
  welt.fokus('mx');
  welt.mxStart();
  this.mxDeckelZeigen();
  this.unten.style.display = '';
  this.beimTippen = null;
  var beginn = Math.floor(Math.random() * sp.length);
  if (!this.M.party) beginn = 0;   /* gegen die Gäste fängst du an */
  this.mxRunde(beginn);
};
Spiel.prototype.mxDeckelZeigen = function () {
  var M = this.M;
  if (M.party) this.welt.deckelZeigen(null);
  else this.welt.deckelZeigen(M.sp.map(function (p) { return p.raus ? 0 : p.leben; }));
};
Spiel.prototype.mxNaechster = function (i) {
  var sp = this.M.sp, n = sp.length;
  for (var k = 1; k <= n; k++) { var j = (i + k) % n; if (!sp[j].raus) return j; }
  return i;
};

/* ───── eine Runde ───── */
Spiel.prototype.mxRunde = function (beginn) {
  var M = this.M, self = this;
  M.rv = -1; M.vorRv = -1; M.ansager = -1; M.echt = -1; M.dran = beginn; M.geguckt = false;
  var sitz = M.sp[beginn].sitz;
  this.welt.mxZu();
  if (this.welt.mxSitz !== sitz) this.welt.mxWeiter(sitz, function () { self.mxZug(); });
  else this.mxZug();
};
Spiel.prototype.mxZug = function () {
  var M = this.M, p = M.sp[M.dran], self = this;
  this.kopf(M.sp, M.dran, 'mx');
  M.geguckt = false; M.wahl = null;
  if (M.party) { this.mxUebergabe(function () { self.mxZugLos(); }); return; }
  this.mxZugLos();
};
Spiel.prototype.mxZugLos = function () {
  var M = this.M, p = M.sp[M.dran];
  if (M.ansager >= 0) { if (p.mensch) this.mxEntscheidenUI(); else this.mxKiEntscheiden(); }
  else { if (p.mensch) this.mxWuerfelnUI(); else this.mxKiWuerfeln(); }
};
/* Handy weitergeben (Runde mit Freunden): dichter Bildschirm, damit keiner spickt */
Spiel.prototype.mxUebergabe = function (weiter) {
  var M = this.M, p = M.sp[M.dran], self = this;
  this.unten.innerHTML = '';
  var k = this.fenster('<h2>📱 Handy weitergeben</h2><p style="font-size:22px">Gib das Handy an<br><b style="font-size:30px;color:#ffd77a">' + p.sym + ' ' + esc(p.name) + '</b></p>' +
    (M.ansager >= 0 ? '<p>' + esc(M.sp[M.ansager].name) + ' hat etwas angesagt … 🤫</p>' : '<p>Du fängst die Runde an!</p>') +
    '<p style="font-size:14px;opacity:.75">Nicht spicken! 🙈</p>' +
    '<button type="button" class="ww-k haupt" data-a="los"><em>👋</em>Ich bin ' + esc(p.name) + ' – los!</button>', { los: function () { self.fensterZu(); weiter(); } });
  k.parentNode.style.background = '#1a0d05';
};

/* ───── Mensch: schütteln, gucken, ansagen ───── */
Spiel.prototype.mxWuerfelnUI = function () {
  var M = this.M, self = this, vor = M.rv >= 0;
  this.schuettelZiel = function () { self.mxMenschSchuettelt(); };
  this.unten.innerHTML = '<div class="ww-status">' + (vor ? (M.rv >= K.MX_TOP ? 'Jetzt hilft nur noch ein <b>Mäxchen</b>! 🍀' : 'Du musst mehr als <b>' + mxName(K.MX[M.rv]) + '</b> ansagen') : 'Du fängst an!') +
    '<small>Schüttle den Becher' + (this.S.d.schuetteln && this.hatBewegung ? ' – oder das Handy 📳' : '') + '</small></div>' +
    '<div class="ww-reihe"><button type="button" class="ww-k haupt" data-a="schuetteln"><em>🎲</em>Becher schütteln</button></div>';
  this.unten.onclick = function (e) { var b = e.target.closest('[data-a]'); if (!b) return; self.bewegungErlauben(); self.mxMenschSchuettelt(); };
  this.anpassen();
};
Spiel.prototype.mxMenschSchuettelt = function () {
  var M = this.M, self = this; if (M.schuettelt) return;
  M.schuettelt = true; this.schuettelZiel = null;
  var w = K.mxWurf(Math.random); M.echt = w.r; M.wa = w.a; M.wb = w.b;
  this.S.d.stat.du[w.a - 1]++; this.S.d.stat.du[w.b - 1]++;
  this.unten.innerHTML = '<div class="ww-status">Klapper, klapper … 🎲</div>';
  this.eigenerWurf = true;
  this.welt.mxSchuetteln(w.a, w.b, function () { M.schuettelt = false; self.eigenerWurf = false; self.mxGuckenUI(); });
};
Spiel.prototype.mxGuckenUI = function () {
  var M = this.M, self = this, maex = M.echt === K.MX_MAEX, keinWeg = !maex && M.rv >= K.MX_TOP;
  var status = !M.geguckt ? 'Schau heimlich unter den Becher!<small>Knopf gedrückt halten – loslassen deckt wieder zu</small>'
    : maex ? '🎉 Ein Mäxchen! Sofort aufdecken!<small>Ein Mäxchen wird nicht weitergegeben</small>'
    : keinWeg ? 'Kein Mäxchen … 😩<small>Über den 6er-Pasch kommst du nicht drüber</small>'
    : 'Was sagst du an?<small>' + (M.rv >= 0 ? 'Höher als ' + mxName(K.MX[M.rv]) + ' – die Wahrheit ist grün umrandet' : 'Die Wahrheit ist grün umrandet') + '</small>';
  var h = '<div class="ww-status">' + status + '</div>' +
    '<div class="ww-reihe"><button type="button" class="ww-k' + (M.geguckt ? '' : ' haupt') + '" data-a="gucken" style="touch-action:none"><em>👀</em>Gedrückt halten: reinschauen</button></div>';
  if (M.geguckt && maex) h += '<div class="ww-reihe"><button type="button" class="ww-k gruen" data-a="maex"><em>🎉</em><span>Mäxchen – aufdecken!<small>' + (M.regeln.alle ? 'alle anderen verlieren einen Deckel' : 'dann bestimmst du, wer verliert') + '</small></span></button></div>';
  else if (M.geguckt && keinWeg) h += '<div class="ww-reihe"><button type="button" class="ww-k rot" data-a="nicht"><em>😩</em><span>Becher aufdecken<small>du verlierst einen Deckel</small></span></button></div>';
  else if (M.geguckt) {
    h += '<div class="ww-wahl" style="gap:5px">';
    for (var r = M.rv + 1; r <= K.MX_TOP; r++) {
      var c = K.MX[r], echt = r === M.echt;
      h += '<button type="button" data-a="ansage" data-w="' + r + '" class="' + (M.wahl === r ? 'an' : '') + '" style="min-width:54px;min-height:44px;flex:1 1 13%;' + (echt ? 'box-shadow:inset 0 0 0 3px #5ad83a;' : '') + '">' + mxName(c) + '</button>';
    }
    h += '</div>';
    if (M.wahl != null) h += '<div class="ww-reihe"><button type="button" class="ww-k gruen" data-a="weiter"><em>➡</em><span>„' + mxName(K.MX[M.wahl]) + '“ weitergeben<small>an ' + esc(M.sp[this.mxNaechster(M.dran)].name) + (M.wahl === M.echt ? ' – die Wahrheit' : M.wahl < M.echt ? ' – tiefgestapelt' : ' – geflunkert 😏') + '</small></span></button></div>';
  }
  this.unten.innerHTML = h;
  var guck = this.unten.querySelector('[data-a="gucken"]'), offen = false;
  function auf(e) { e.preventDefault(); if (offen) return; offen = true; self.welt.camNah(true, 0.3); self.welt.mxHebenAnim(1, M.sp[M.dran].sitz, 0.25); TON.wisch(); }
  function zu() { if (!offen) return; offen = false; self.welt.camNah(false, 0.3); self.welt.mxHebenAnim(0, M.sp[M.dran].sitz, 0.2); if (!M.geguckt) { M.geguckt = true; self.mxGuckenUI(); } }
  guck.addEventListener('pointerdown', auf); guck.addEventListener('pointerup', zu); guck.addEventListener('pointerleave', zu); guck.addEventListener('pointercancel', zu);
  this.unten.onclick = function (e) {
    var b = e.target.closest('[data-a]'); if (!b) return;
    var a = b.getAttribute('data-a');
    if (a === 'ansage') { M.wahl = +b.getAttribute('data-w'); TON.tipp(); self.mxGuckenUI(); }
    else if (a === 'weiter' && M.wahl != null) self.mxAnsagen(M.wahl);
    else if (a === 'maex') self.mxMaexchen(M.dran);
    else if (a === 'nicht') self.mxNichtDrueber();
  };
  this.anpassen();
};
/* Ansage machen + Becher weiterreichen */
Spiel.prototype.mxAnsagen = function (rang) {
  var M = this.M, self = this, p = M.sp[M.dran];
  M.vorRv = M.rv; M.rv = rang; M.ansager = M.dran;
  if (!M.party) this.blase(p.sitz, mxRuf(K.MX[rang]), 1.6);
  var naechster = this.mxNaechster(M.dran);
  this.unten.innerHTML = '<div class="ww-status">' + p.sym + ' ' + esc(p.name) + ': „' + mxName(K.MX[rang]) + '“<small>Der Becher geht weiter an ' + esc(M.sp[naechster].name) + '</small></div>';
  this.warte(M.party ? 0.2 : 0.5, function () {
    M.dran = naechster;
    var weiter = function () { self.mxZug(); };
    if (M.sp[naechster].sitz !== self.welt.mxSitz) self.welt.mxWeiter(M.sp[naechster].sitz, weiter); else weiter();
  });
};
Spiel.prototype.mxEntscheidenUI = function () {
  var M = this.M, self = this, an = M.sp[M.ansager], top = M.rv >= K.MX_TOP;
  this.unten.innerHTML = '<div class="ww-status" style="font-size:19px">' + an.sym + ' ' + esc(an.name) + ' sagt: <b style="color:#ffd77a">' + mxName(K.MX[M.rv]) + '</b><small>' + (top ? 'Glaubst du das, hilft dir nur noch ein echtes Mäxchen! 🍀' : 'Glaubst du das? Dann musst du selbst höher kommen.') + '</small></div>' +
    '<div class="ww-reihe"><button type="button" class="ww-k gruen" data-a="glauben"><em>👍</em><span>Ok, glaub ich<small>' + (top ? 'ich versuch’s mit Mäxchen' : 'ich würfle selbst weiter') + '</small></span></button>' +
    '<button type="button" class="ww-k rot" data-a="auf"><em>🤥</em><span>Gelogen!<small>Becher aufdecken</small></span></button></div>';
  this.unten.onclick = function (e) {
    var b = e.target.closest('[data-a]'); if (!b) return; TON.tipp();
    if (b.getAttribute('data-a') === 'auf') self.mxAufdecken();
    else self.mxWuerfelnUI();
  };
  if (!M.party && !M.tippGezeigt && M.sp[M.ansager].g) { M.tippGezeigt = true; this.toast(PFOTEN_TIPP, 4.5); }
  this.anpassen();
};

/* ───── Gäste: entscheiden, würfeln, ansagen ───── */
Spiel.prototype.mxKiEntscheiden = function () {
  var M = this.M, p = M.sp[M.dran], self = this, R = Math.random;
  this.unten.innerHTML = '<div class="ww-status">' + p.sym + ' ' + esc(p.name) + ' überlegt … 🤔</div>';
  this.welt.reaktion(p.sitz - 1, 'denken');
  if (R() < 0.55) this.blase(p.sitz, zuf(SPR.denken), 1.1);
  this.warte(1.3, function () {
    var glaubt = K.kiGlaubt(M.rv, M.vorRv, p.g, M.sp[M.ansager].ruf, M.regeln, R);
    if (!glaubt) { self.blase(p.sitz, 'Aufdecken! 🔍', 1.5); self.warte(0.6, function () { self.mxAufdecken(); }); }
    else { self.blase(p.sitz, zuf(SPR.glauben), 1.3); self.welt.reaktion(p.sitz - 1, 'nicken'); self.warte(0.8, function () { self.mxKiWuerfeln(); }); }
  });
};
Spiel.prototype.mxKiWuerfeln = function () {
  var M = this.M, p = M.sp[M.dran], self = this, R = Math.random, welt = this.welt;
  var w = K.mxWurf(R); M.echt = w.r;
  this.S.d.stat.sie[w.a - 1]++; this.S.d.stat.sie[w.b - 1]++;
  this.unten.innerHTML = '<div class="ww-status">' + p.sym + ' ' + esc(p.name) + ' schüttelt …</div>';
  if (R() < 0.4) this.blase(p.sitz, zuf(SPR.schuetteln), 1.1);
  welt.mxSchuetteln(w.a, w.b, function () {
    /* heimlich gucken: der Becher geht zum Gast hin auf – die Würfel bleiben für uns versteckt */
    welt.wuerfel[0].g.visible = welt.wuerfel[1].g.visible = false;
    self.warte(0.3, function () {
      welt.mxHebenAnim(0.5, p.sitz, 0.3, function () {
        self.warte(0.6, function () {
          welt.mxHebenAnim(0, p.sitz, 0.25, function () {
            welt.wuerfel[0].g.visible = welt.wuerfel[1].g.visible = true;
            var ansage = K.kiAnsage(M.echt, M.rv, p.g, R), luegt = ansage !== M.echt;
            if (ansage === K.MX_MAEX) return self.mxMaexchen(M.dran);
            if (ansage < 0) { self.blase(p.sitz, 'Kein Mäxchen … 😩', 1.6); welt.reaktion(p.sitz - 1, 'traurig'); return self.warte(0.9, function () { self.mxNichtDrueber(); }); }
            /* Verräter-Pfoten: beim Flunkern oft, aber manchmal auch ohne Grund */
            if (R() < (luegt ? 0.55 : 0.12)) welt.reaktion(p.sitz - 1, 'trommeln');
            else if (R() < 0.3) welt.reaktion(p.sitz - 1, luegt ? 'zwinkern' : 'nicken');
            self.warte(0.5, function () { self.mxAnsagen(ansage); });
          });
        });
      });
    });
  }, 0.9);
};

/* ───── Aufdecken ───── */
/* Lacher am Tisch nach dem Aufdecken */
Spiel.prototype.mxLacher = function (wahr, an, zw, echtC) {
  var M = this.M, self = this, welt = this.welt;
  if (wahr && echtC === 21) { welt.funken.konfetti(70); }
  if (!wahr) {
    TON.troet(); this.vib([160, 90, 160]); this.warte(1.3, function () { TON.kichern(); });
    if (M.party) { this.toast('🤥 ' + esc(zuf(SPR.pinocchio).replace('%', an.name)), 2.8); return; }
    if (an.sitz) { this.blase(an.sitz, zuf(SPR.erwischt), 2.2); welt.reaktion(an.sitz - 1, 'traurig'); }
    else this.toast('🤥 Erwischt! ' + zuf(SPR.erwischtDu), 2.6);
    M.sp.forEach(function (q) {
      if (q.mensch || q.raus || q === an) return;
      self.warte(0.45 + Math.random() * 0.5, function () { welt.reaktion(q.sitz - 1, 'lachen'); if (q === zw || Math.random() < 0.55) self.blase(q.sitz, zuf(SPR.lacher), 1.9); });
    });
  } else {
    TON.tusch(); this.vib(120);
    if (M.party) { this.toast('😎 ' + esc(zuf(SPR.rechtParty).replace('%', an.name)), 2.6); return; }
    if (an.sitz) { this.blase(an.sitz, zuf(SPR.recht), 1.9); welt.reaktion(an.sitz - 1, 'freude'); }
    if (zw.sitz) this.warte(0.7, function () { self.blase(zw.sitz, zuf(SPR.mist), 1.7); welt.reaktion(zw.sitz - 1, 'aerger'); });
    else this.toast('😅 ' + zuf(SPR.mistDu), 2.4);
    M.sp.forEach(function (q) { if (!q.mensch && !q.raus && q !== an && q !== zw && Math.random() < 0.6) self.warte(0.9, function () { welt.reaktion(q.sitz - 1, 'lachen'); TON.kichern(); }); });
  }
};
Spiel.prototype.mxAufdecken = function () {
  var M = this.M, self = this, an = M.sp[M.ansager], zw = M.sp[M.dran];
  this.unten.innerHTML = '<div class="ww-status">🔍 Aufdecken …</div>';
  TON.wisch();
  this.welt.mxAufdecken(function () {
    var wahr = M.echt >= M.rv, echtC = K.MX[M.echt];
    var text = 'Drunter: <b style="color:#ffd77a">' + mxName(echtC) + '</b> – angesagt war ' + mxName(K.MX[M.rv]);
    if (!wahr) an.ruf = Math.min(2.5, an.ruf + 0.25); else an.ruf = Math.max(0.6, an.ruf - 0.1);
    self.mxLacher(wahr, an, zw, echtC);
    self.unten.innerHTML = '<div class="ww-status" style="font-size:18px">' + text + '<small>' + (wahr ? 'Die Ansage stimmt – ' + esc(zw.name) + ' hat zu Unrecht gezweifelt!' : esc(an.name) + ' hat geflunkert!') + '</small></div>';
    self.warte(1.6, function () { self.mxVerliert(wahr ? M.dran : M.ansager, 1, wahr ? 'gezweifelt' : 'gelogen'); });
  });
};
/* Ein Mäxchen geht sofort auf – dann bestimmt der Würfler (oder alle anderen verlieren) */
Spiel.prototype.mxMaexchen = function (wer) {
  var M = this.M, self = this, p = M.sp[wer], welt = this.welt;
  M.ansager = -1;
  this.unten.innerHTML = '<div class="ww-status" style="font-size:20px">🎉 ' + p.sym + ' ' + esc(p.name) + ' hat ein <b style="color:#ffd77a">Mäxchen</b>!<small>Ein Mäxchen wird sofort aufgedeckt</small></div>';
  if (!M.party && p.sitz) { this.blase(p.sitz, 'MÄXCHEN! 🎉', 2); welt.reaktion(p.sitz - 1, 'freude'); }
  TON.wisch();
  welt.mxAufdecken(function () {
    TON.jubel(); self.vib([90, 60, 90, 60, 260]); welt.funken.konfetti(110);
    if (!M.party) M.sp.forEach(function (q) { if (!q.mensch && !q.raus && q !== p) self.warte(0.3 + Math.random() * 0.4, function () { welt.reaktion(q.sitz - 1, 'staunen'); }); });
    self.toast(M.party ? '🎉 Mäxchen für ' + esc(p.name) + '!' : p.mensch ? '🎉 MÄXCHEN! ' + (M.regeln.alle ? 'Alle anderen verlieren!' : 'Du bestimmst …') : '🎉 ' + esc(p.name) + ' hat ein Mäxchen!', 2.4);
    self.warte(1.7, function () {
      if (M.regeln.alle) {
        var liste = []; M.sp.forEach(function (q, i) { if (i !== wer && !q.raus) liste.push(i); });
        self.mxVerliert(liste, 1, 'maexAlle', self.mxNaechster(wer));
      } else self.mxBestimmt(wer);
    });
  });
};
/* wer einen 6er-Pasch geglaubt hat und kein Mäxchen würfelt, kommt nicht drüber */
Spiel.prototype.mxNichtDrueber = function () {
  var M = this.M, self = this;
  this.unten.innerHTML = '<div class="ww-status">😩 Kein Mäxchen …</div>';
  TON.wisch();
  this.welt.mxAufdecken(function () { self.warte(1.0, function () { self.mxVerliert(M.dran, 1, 'nichtDrueber'); }); });
};
/* Kneipen-Regel: wer ein echtes Mäxchen hatte, zeigt auf den Verlierer */
Spiel.prototype.mxBestimmt = function (wer) {
  var M = this.M, self = this, p = M.sp[wer];
  if (!p.mensch) {
    var opfer = K.kiOpfer(M.sp, wer, Math.random);
    this.blase(p.sitz, '👉 ' + M.sp[opfer].name + '!', 1.8);
    this.warte(1.2, function () { self.mxVerliert(opfer, 1, 'bestimmt'); });
    return;
  }
  var mitAufgabe = M.party && M.cfg.aufgaben && M.cfg.aufgaben !== 'aus';
  var h = '<h2>👉 ' + (M.party ? esc(p.name) + ' bestimmt!' : 'Du bestimmst!') + '</h2><p>🎉 Mäxchen! Wer gibt einen Bierdeckel ab' + (mitAufgabe ? ' und kriegt die Aufgabe' : '') + '?</p><div class="ww-wahl">';
  M.sp.forEach(function (q, i) { if (i !== wer && !q.raus) h += '<button type="button" data-a="w" data-w="' + i + '"><em>' + q.sym + '</em>' + esc(q.name) + '</button>'; });
  this.fenster(h + '</div>', { w: function (i) { self.fensterZu(); self.mxVerliert(+i, 1, 'bestimmt'); } });
};
Spiel.prototype.mxVerliert = function (wer, mal, grund, beginn) {
  var M = this.M, self = this, welt = this.welt, liste = [].concat(wer);
  var ps = liste.map(function (i) { return M.sp[i]; });
  ps.forEach(function (p, n) {
    var vorher = p.leben; p.leben = Math.max(0, p.leben - mal);
    for (var k = 0; k < vorher - p.leben; k++) (function (k) { self.warte(n * 0.3 + k * 0.35, function () { if (!M.party) welt.deckelWeg(p.sitz); TON.deckel(); }); })(k);
    if (!M.party) { if (p.mensch) TON.pech(); else welt.reaktion(p.sitz - 1, 'traurig'); }
    if (p.leben <= 0) p.raus = true;
  });
  var gruende = { gelogen: 'hat geflunkert 🤥', gezweifelt: 'hat zu Unrecht „Gelogen!“ gerufen 🔍', bestimmt: 'wurde ausgesucht 👉', maexAlle: 'Mäxchen! Alle anderen müssen ran 🍻', nichtDrueber: 'kam nicht über den 6er-Pasch 😩' };
  this.kopf(M.sp, liste[0], 'mx');
  var namen = ps.map(function (p) { return p.sym + ' ' + esc(p.name); }).join(', ');
  this.unten.innerHTML = '<div class="ww-status" style="font-size:18px">🍺 ' + namen + (ps.length > 1 ? ' verlieren je einen Bierdeckel' : ' verliert einen Bierdeckel') +
    '<small>' + (ps.length > 1 ? gruende[grund] : esc(ps[0].name) + ' ' + gruende[grund]) + '</small></div>';
  var danach = function () {
    var lebend = M.sp.filter(function (q) { return !q.raus; });
    ps.forEach(function (p) { if (p.raus) self.toast('🚪 ' + esc(p.name) + ' ist raus!', 2); });
    if (lebend.length <= 1) return self.warte(1.2, function () { self.mxEnde(lebend[0]); });
    /* neue Runde: wer verloren hat, fängt an (bei „alle anderen“: der Nächste nach dem Mäxchen-Würfler) */
    var b = beginn != null ? beginn : liste[0];
    if (M.sp[b].raus) b = self.mxNaechster(b);
    self.warte(1.4, function () { self.mxDeckelZeigen(); self.mxRunde(b); });
  };
  if (M.party && M.cfg.aufgaben && M.cfg.aufgaben !== 'aus' && W.AUFGABEN) this.warte(1.0, function () { self.mxAufgabe(ps, grund, danach); });
  else this.warte(0.6, danach);
};

/* ───── Aufgaben-Karten ───── */
Spiel.prototype.mxAufgabeWaehlen = function (grund) {
  var M = this.M, st = M.cfg.aufgaben, arten = st === 'familie' ? ['familie'] : st === 'party' ? ['familie', 'party'] : ['familie', 'party', 'kneipe'];
  var schwer = grund === 'gelogen';
  var pool = W.AUFGABEN.filter(function (a) { return arten.indexOf(a.art) >= 0 && !M.benutzt[a.id] && (schwer ? a.stufe >= 2 : a.stufe <= 2); });
  if (!pool.length) { M.benutzt = {}; pool = W.AUFGABEN.filter(function (a) { return arten.indexOf(a.art) >= 0; }); }
  var a = pool[Math.floor(Math.random() * pool.length)];
  M.benutzt[a.id] = true;
  return a;
};
Spiel.prototype.mxAufgabe = function (ps, grund, weiter) {
  var self = this, a = this.mxAufgabeWaehlen(grund), neu = true, uhr = null;
  var gruende = { gelogen: 'Beim Flunkern erwischt 🤥', gezweifelt: 'Zu Unrecht „Gelogen!“ gerufen 🔍', bestimmt: 'Vom Mäxchen ausgesucht 👉', maexAlle: '🎉 Mäxchen! Alle anderen müssen ran', nichtDrueber: 'Nicht über den 6er-Pasch gekommen 😩' };
  var namen = ps.map(function (p) { return esc(p.name); });
  var fuer = namen.length > 1 ? namen.slice(0, -1).join(', ') + ' & ' + namen[namen.length - 1] : namen[0];
  function zeigen() {
    self.fenster('<h2>🃏 Aufgabe für ' + fuer + '</h2><p style="opacity:.8">' + gruende[grund] + (ps.length > 1 ? ' – einer nach dem anderen!' : '') + '</p>' +
      '<p style="font-size:21px;background:#fbf3df;color:#3a2410;border-radius:16px;padding:16px 14px;box-shadow:inset 0 0 0 2px #d8c49a">' + esc(a.t) + '</p>' +
      (a.zeit ? '<button type="button" class="ww-k" data-a="uhr"><em>⏱</em><span class="ww-uhr">' + a.zeit + ' Sekunden – Uhr starten</span></button>' : '') +
      '<div class="ww-rand-knoepfe">' + (neu ? '<button type="button" class="ww-k" data-a="andere"><em>🔄</em>Andere Karte</button>' : '') +
      '<button type="button" class="ww-k gruen" data-a="ok"><em>✔</em>Geschafft!</button></div>',
      {
        andere: function () { neu = false; clearInterval(uhr); a = self.mxAufgabeWaehlen(grund); zeigen(); },
        uhr: function (w, b) {
          clearInterval(uhr); var rest = a.zeit, s = b.querySelector('.ww-uhr');
          s.textContent = rest + ' …';
          uhr = setInterval(function () { rest--; if (rest <= 0) { clearInterval(uhr); s.textContent = '⏰ Zeit um!'; TON.jubel(); } else { s.textContent = rest + ' …'; if (rest <= 3) TON.tipp(); } }, 1000);
        },
        ok: function () { clearInterval(uhr); self.fensterZu(); TON.eintragen(true); weiter(); }
      });
  }
  zeigen();
};

/* ───── Ende ───── */
Spiel.prototype.mxEnde = function (sieger) {
  var M = this.M, self = this, S = this.S.d, du = !M.party && sieger && sieger.mensch;
  var sterne = 0;
  S.partien++; if (this.opts.onNext) try { this.opts.onNext(); } catch (e) {}
  if (!M.party) {
    if (du) { sterne = 1 + (M.sp.length - 1); S.siege.mx++; TON.jubel(); this.vib([60, 40, 60, 40, 300]); this.welt.funken.konfetti(140); }
    else { TON.pech(); if (sieger && sieger.sitz) this.welt.reaktion(sieger.sitz - 1, 'freude'); }
  } else { TON.jubel(); this.welt.funken.konfetti(140); }
  var reiseText = M.cfg.reise ? this.reiseErgebnis(M.cfg.reise, du) : '';
  S.sterne += sterne; this.S.sichern();
  this.unten.style.display = 'none'; this.anpassen();
  this.fenster('<h2>' + (M.party ? '🏆 ' + esc(sieger.name) + ' gewinnt!' : du ? '🏆 Du gewinnst!' : '🍺 ' + esc(sieger.name) + ' gewinnt') + '</h2>' +
    '<p style="font-size:52px">' + (sieger ? sieger.sym : '🎲') + '</p>' +
    (sterne ? '<p>⭐ +' + sterne + ' Sterne – du hast jetzt ' + S.sterne + '</p>' : (M.party ? '<p>Prost und Glückwunsch! 🎉</p>' : '<p>Revanche? 😉</p>')) + reiseText +
    '<div class="ww-rand-knoepfe"><button type="button" class="ww-k" data-a="start"><em>🏠</em>Start</button>' +
    (M.cfg.reise ? '<button type="button" class="ww-k haupt" data-a="reise"><em>🗺️</em>Zur Reise</button>' : '<button type="button" class="ww-k haupt" data-a="nochmal"><em>🔁</em>Nochmal</button>') + '</div>',
    { start: function () { self.zumStart(); }, nochmal: function () { self.mxStart(M.cfg); }, reise: function () { self.zumStart(); self.reise(); } },
    { zurueck: function () { self.zumStart(); } });
};
})();
/* 🎲 Würfel-Wirtshaus – Teil 9: Wirtshaus-Reise, Würfel-Sammlung, Würfel-Werkstatt (mit eigenen Fotos) */
(function () {
'use strict';
var W = window.Wuerfel, Spiel = W.Spiel, esc = W.esc;
var L = W.looks, TON = W.ton;

/* ═════════ Die Reise: 10 Wirtshäuser, jeder Wirt mit eigener Hausregel ═════════ */
W.REISE = [
  { raum: 'dorfkrug', art: 'fuenf', gaeste: ['bruno'], stufen: ['gemuetlich'], regeln: { extra: true }, regel: 'Normale Regeln – zum Warmwerden', geschenk: 'nussbaum' },
  { raum: 'alm', art: 'mx', gaeste: ['sepp', 'hanne'], leben: 3, mxRegel: 'alle', regel: 'Alm-Regel: Wer Mäxchen hat – da geben alle anderen einen Deckel ab', geschenk: 'jade' },
  { raum: 'hafen', art: 'fuenf', gaeste: ['walter', 'pingo'], stufen: ['normal', 'gemuetlich'], regeln: { extra: true }, regel: 'Extra-Fünferpasch: jeder weitere bringt +50', geschenk: 'meer' },
  { raum: 'burg', art: 'fuenf', gaeste: ['funki'], stufen: ['normal'], regeln: { extra: true, wuerfe: 2 }, regel: 'Ritter-Regel: nur 2 Würfe pro Zug!', geschenk: 'ritter' },
  { raum: 'strand', art: 'mx', gaeste: ['paco', 'quentin', 'gustav'], leben: 3, mxRegel: 'bestimmt', regel: 'Wer Mäxchen hat, bestimmt den Verlierer', geschenk: 'suess' },
  { raum: 'zirkus', art: 'fuenf', gaeste: ['leo', 'pieps', 'rosi'], stufen: ['normal', 'gemuetlich', 'normal'], regeln: { extra: true }, regel: 'Volle Manege: drei Gegner auf einmal', geschenk: 'sterne' },
  { raum: 'eis', art: 'fuenf', gaeste: ['frosti', 'pingo'], stufen: ['fuchs', 'normal'], regeln: { extra: true }, regel: 'Frosti rechnet eiskalt', geschenk: 'silber' },
  { raum: 'dschungel', art: 'mx', gaeste: ['willi', 'ferdi', 'mimi'], leben: 3, mxRegel: 'bestimmt', regel: 'Drei Schlitzohren am Tisch – Vorsicht beim Glauben!', geschenk: 'pfote' },
  { raum: 'spuk', art: 'fuenf', gaeste: ['flatter', 'mimi'], stufen: ['fuchs', 'fuchs'], regeln: { extra: true, wuerfe: 2 }, regel: 'Spuk-Regel: nur 2 Würfe – und schlaue Gegner', geschenk: 'kuerbis' },
  { raum: 'weltall', art: 'fuenf', gaeste: ['robo', 'funki', 'flatter'], stufen: ['fuchs', 'fuchs', 'fuchs'], regeln: { extra: true }, regel: 'Das große Finale gegen die Besten', geschenk: 'weltraum' }
];
function reiseSterne(i) { return 3 + Math.floor(i / 2); }

Spiel.prototype.reise = function () {
  L = W.looks; TON = W.ton;
  this.startZu(); this.modus = 'menue';
  var S = this.S.d, self = this, g = S.reise.geschafft, frei = 0;
  while (g[frei]) frei++;
  var h = '<h2>🗺️ Wirtshaus-Reise</h2><p style="font-size:14px">Besiege die Wirte der Reihe nach – jeder hat seine eigene Hausregel. Belohnung: Sterne und neue Würfel!</p><div class="ww-rang">';
  W.REISE.forEach(function (st, i) {
    var r = W.raum(st.raum), wirt = W.gast(st.gaeste[0]), offen = i <= frei;
    h += '<div' + (offen ? ' data-a="station" data-w="' + i + '" style="cursor:pointer' + (i === frei ? ';box-shadow:inset 0 0 0 2px #ffd77a;background:rgba(255,215,122,.18)' : '') + '"' : ' style="opacity:.45"') + '>' +
      '<b style="font-size:24px">' + r.sym + '</b><span>' + (i + 1) + '. ' + esc(r.n) + '<br><small style="font-weight:700;opacity:.8">' + (st.art === 'mx' ? '🍺 Mäxchen' : '🎲 Fünferpasch') + ' · Wirt ' + wirt.sym + ' ' + esc(wirt.n) + '</small></span>' +
      '<b>' + (g[i] ? '✅' : offen ? '▶' : '🔒') + '</b></div>';
  });
  h += '</div><button type="button" class="ww-k" data-a="zu"><em>⬅</em>Zurück</button>';
  this.fenster(h, {
    station: function (w) { self.reiseStation(+w); },
    zu: function () { self.fensterZu(); self.zumStart(); }
  }, { zurueck: function () { self.zumStart(); } });
  this.raumAnwenden(W.REISE[Math.min(frei, 9)].raum, 'raum');
};
Spiel.prototype.reiseStation = function (i) {
  var st = W.REISE[i], r = W.raum(st.raum), self = this, wirt = W.gast(st.gaeste[0]), lk = L.finde(st.geschenk);
  this.raumAnwenden(st.raum, 'raum');
  this.welt.gegnerSetzen(st.gaeste.map(W.gast));
  this.fenster('<h2>' + r.sym + ' ' + esc(r.n) + '</h2>' +
    '<div class="ww-gaeste">' + st.gaeste.map(function (id) { var x = W.gast(id); return '<div><i>' + x.sym + '</i>' + esc(x.n) + '</div>'; }).join('') + '</div>' +
    '<p>Wirt ' + esc(wirt.n) + ' fordert dich zum <b>' + (st.art === 'mx' ? 'Mäxchen' : 'Fünferpasch') + '</b> heraus!</p>' +
    '<p style="background:rgba(255,215,122,.15);border-radius:12px;padding:8px">📜 Hausregel: ' + esc(st.regel) + '</p>' +
    '<p style="font-size:14px">Gewinnst du, gibt’s ⭐ +' + reiseSterne(i) + (lk ? ' und den Würfel „' + esc(lk.n) + '“ 🎁' : '') + '</p>' +
    '<div class="ww-rand-knoepfe"><button type="button" class="ww-k" data-a="zurueck"><em>⬅</em>Karte</button><button type="button" class="ww-k haupt" data-a="los"><em>▶</em>Antreten!</button></div>',
    {
      zurueck: function () { self.reise(); },
      los: function () {
        self.fensterZu();
        if (st.art === 'mx') self.mxStart({ art: 'npc', gaeste: st.gaeste, leben: st.leben, regel: st.mxRegel, raum: st.raum, reise: i + 1 });
        else self.fuenfStart({ gaeste: st.gaeste, stufen: st.stufen, stufe: st.stufen[0], regeln: st.regeln, raum: st.raum, reise: i + 1 });
      }
    }, { zurueck: function () { self.reise(); } });
};
/* nach einer Partie auf der Reise (reise = Nummer 1…10) – gibt eine Zeile für das Ergebnis-Fenster */
Spiel.prototype.reiseErgebnis = function (nr, gewonnen) {
  var S = this.S.d, i = nr - 1, st = W.REISE[i]; if (!st) return '';
  if (!gewonnen) return '<p>🗺️ Der Wirt war diesmal stärker – versuch’s gleich nochmal!</p>';
  if (S.reise.geschafft[i]) return '<p>🗺️ Schon wieder gewonnen – der Wirt staunt! 💪</p>';
  S.reise.geschafft[i] = true;
  var plus = reiseSterne(i), lk = L.finde(st.geschenk);
  S.sterne += plus; if (lk) S.geschenkt[lk.id] = true;
  this.S.sichern();
  return '<p style="background:rgba(120,220,90,.18);border-radius:12px;padding:8px">🗺️ Wirtshaus geschafft! ⭐ +' + plus + (lk ? ' und neuer Würfel „' + esc(lk.n) + '“ 🎁' : '') + (i < 9 ? '<br>Das nächste Wirtshaus ist offen!' : '<br>🏆 Du hast ALLE Wirte besiegt!') + '</p>';
};

/* ═════════ Würfel des Tages ═════════ */
Spiel.prototype.tagesWuerfel = function () {
  var gesperrt = L.LISTE.filter(function (l) { return l.ab > 0; });
  var R = W.kern.zufall(W.kern.tagSamen(new Date()));
  return gesperrt[Math.floor(R() * gesperrt.length)];
};
Spiel.prototype.lookFrei = function (lk) {
  var S = this.S.d;
  return lk.gr === 'eigen' || (lk.ab || 0) <= S.sterne || !!S.geschenkt[lk.id] || (this.tagesWuerfel() || {}).id === lk.id;
};

/* ═════════ Sammlung: Würfel, Wirtshaus, Werkstatt ═════════ */
Spiel.prototype.vorschauBild = function (lk) {
  this.vbCache = this.vbCache || {};
  var key = lk.id + (lk.fotosStand || '');
  if (!this.vbCache[key]) this.vbCache[key] = L.vorschau(lk, 72).toDataURL();
  return this.vbCache[key];
};
Spiel.prototype.sammlungBuehne = function () {
  /* Bühne: nur der Teller, die Würfel liegen schön da */
  var welt = this.welt;
  welt.mxEnde(); welt.gegnerSetzen([]);
  welt.raender.oben = 10; welt.raender.rechts = 0; welt.raender.links = 0; welt.raender.unten = Math.round(this.root.clientHeight * 0.6); welt.fokus('buehne');
  welt.hinlegen([1, 2, 3, 4, 5], null);
};
Spiel.prototype.sammlung = function (tab) {
  L = W.looks; TON = W.ton;
  this.startZu(); this.modus = 'menue';
  var S = this.S.d, self = this, tag = this.tagesWuerfel();
  tab = tab || 'wuerfel';
  this.raumAnwenden(S.raum, S.grund);
  this.sammlungBuehne();
  var h = '<div class="ww-wahl">' + [['wuerfel', '🎲', 'Würfel'], ['raum', '🏠', 'Wirtshaus'], ['werkstatt', '🛠️', 'Werkstatt']].map(function (t) {
    return '<button type="button" data-a="tab" data-w="' + t[0] + '" class="' + (tab === t[0] ? 'an' : '') + '"><em>' + t[1] + '</em>' + t[2] + '</button>'; }).join('') + '</div>';
  if (tab === 'wuerfel') {
    h += '<p style="font-size:13px">⭐ Du hast ' + S.sterne + ' Sterne. Mit mehr Sternen gehen neue Würfel auf.' + (tag && !self.lookFreiOhneTag(tag) ? ' 🎁 Heute gratis: „' + esc(tag.n) + '“' : '') + '</p>';
    var eigene = (S.eigene || []).map(function (e) { return self.eigenerLook(e); });
    L.GRUPPEN.forEach(function (gr) {
      var liste = gr[0] === 'eigen' ? eigene : L.LISTE.filter(function (l) { return l.gr === gr[0]; });
      if (!liste.length) return;
      h += '<h3>' + gr[1] + '</h3><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:7px">';
      liste.forEach(function (lk) {
        var frei = self.lookFrei(lk), an = S.look === lk.id;
        h += '<button type="button" data-a="look" data-w="' + esc(lk.id) + '" style="display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 3px;border-radius:14px;background:' + (an ? 'rgba(255,215,122,.3)' : 'rgba(255,255,255,.06)') + ';box-shadow:inset 0 0 0 2px ' + (an ? '#ffd77a' : 'rgba(255,215,122,.15)') + ';position:relative' + (frei ? '' : ';opacity:.55') + '">' +
          '<img src="' + self.vorschauBild(lk) + '" alt="" style="width:50px;height:50px;' + (frei ? '' : 'filter:grayscale(.7) brightness(.7)') + '">' +
          '<small style="font-size:11px;font-weight:800;line-height:1.1;text-align:center">' + esc(lk.n) + '</small>' +
          (frei ? (tag && tag.id === lk.id && !self.lookFreiOhneTag(lk) ? '<b style="position:absolute;top:2px;right:4px">🎁</b>' : '') : '<b style="position:absolute;top:4px;right:4px;font-size:11px;background:#2a1608;border-radius:8px;padding:1px 5px">🔒⭐' + lk.ab + '</b>') + '</button>';
      });
      h += '</div>';
    });
  } else if (tab === 'raum') {
    h += '<h3>Wo wird gewürfelt?</h3><div class="ww-wahl">';
    W.RAEUME.forEach(function (r, i) {
      var frei = i === 0 || S.reise.geschafft[i];
      h += '<button type="button" data-a="raum" data-w="' + r.id + '" class="' + (S.raum === r.id ? 'an' : '') + '"' + (frei ? '' : ' disabled style="opacity:.4"') + '><em>' + (frei ? r.sym : '🔒') + '</em>' + esc(r.n) + (frei ? '' : '<small>auf der Reise</small>') + '</button>';
    });
    h += '</div><h3>Auf welchem Untergrund?</h3><div class="ww-wahl">' + W.GRUENDE.map(function (g) {
      return '<button type="button" data-a="grund" data-w="' + g.id + '" class="' + (S.grund === g.id ? 'an' : '') + '"><em>' + g.sym + '</em>' + esc(g.n) + '</button>'; }).join('') + '</div>';
  } else {
    h += '<p style="font-size:14px">Bau dir deinen eigenen Würfel – mit deinen Farben und, wenn du magst, einem eigenen Foto auf jeder Seite!</p>';
    (S.eigene || []).forEach(function (e, i) {
      var lk = self.eigenerLook(e);
      h += '<div style="display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.06);border-radius:14px;padding:8px"><img src="' + self.vorschauBild(lk) + '" style="width:48px;height:48px"><b style="flex:1">' + esc(e.n) + '</b>' +
        '<button type="button" class="ww-k" style="flex:none;min-height:46px" data-a="bearb" data-w="' + i + '"><em>✏️</em>Ändern</button></div>';
    });
    if (this.geloescht) h += '<button type="button" class="ww-k" data-a="zurueckholen"><em>↩</em>„' + esc(this.geloescht.n) + '“ zurückholen</button>';
    if ((S.eigene || []).length < 4) h += '<button type="button" class="ww-k haupt" data-a="neu"><em>➕</em>Neuen Würfel bauen</button>';
    else h += '<p style="font-size:13px">Platz für 4 eigene Würfel – ändere einen, um Neues auszuprobieren.</p>';
  }
  h += '<button type="button" class="ww-k" data-a="zu"><em>✔</em>Fertig</button>';
  var k = this.fenster(h, {
    tab: function (w) { self.sammlung(w); },
    look: function (id) {
      var lk = self.lookFuerId(id);
      if (!self.lookFrei(lk)) { self.toast('🔒 Ab ⭐ ' + lk.ab + ' Sternen – sammle Sterne beim Spielen und auf der Reise!', 2.6); return; }
      S.look = id; self.S.sichern(); self.welt.lookSetzen(lk); self.welt.hinlegen([1, 2, 3, 4, 5], null); self.sammlung('wuerfel');
    },
    raum: function (id) { S.raum = id; self.S.sichern(); self.raumAnwenden(S.raum, S.grund); self.sammlung('raum'); },
    grund: function (id) { S.grund = id; self.S.sichern(); self.raumAnwenden(S.raum, S.grund); self.sammlungBuehne(); self.sammlung('raum'); },
    neu: function () { self.werkstatt(null); },
    bearb: function (i) { self.werkstatt(+i); },
    zurueckholen: function () { if (self.geloescht && S.eigene.length < 4) { S.eigene.push(self.geloescht); self.geloescht = null; self.S.sichern(); } self.sammlung('werkstatt'); },
    zu: function () { self.fensterZu(); self.zumStart(); }
  }, { zurueck: function () { self.zumStart(); } });
  k.parentNode.classList.add('blatt');
};
Spiel.prototype.lookFreiOhneTag = function (lk) { var S = this.S.d; return lk.gr === 'eigen' || (lk.ab || 0) <= S.sterne || !!S.geschenkt[lk.id]; };

/* ═════════ Eigene Würfel ═════════ */
Spiel.prototype.eigenerLook = function (e) {
  L = W.looks;
  var lk = L.eigen(e), self = this;
  this.fotoCache = this.fotoCache || {};
  if (e.fotos && e.fotos.some(Boolean)) {
    var stand = '', fehlt = false;
    lk.fotos = e.fotos.map(function (u, i) {
      if (!u) return null;
      stand += i + ':' + u.length + ',';
      var img = self.fotoCache[u];
      if (!img) {
        img = self.fotoCache[u] = new Image();
        img.onload = function () { /* sobald das Foto da ist, die Würfel neu bemalen */
          if (self.welt.look && self.welt.look.id === e.id) { self.welt.vergissLook(e.id); self.welt.lookSetzen(self.eigenerLook(e)); }
        };
        img.src = u;
      }
      if (!img.complete) fehlt = true;
      return img.complete ? img : null;
    });
    lk.fotosStand = stand + (fehlt ? 'l' : '');
  }
  return lk;
};
var FARBEN = ['#ffffff', '#f4e8d0', '#111111', '#c8102e', '#ff7a1a', '#ffe100', '#2aa84a', '#1f5fd6', '#6a2ab8', '#ff6ab0', '#8a5a2a', '#9aa3ad'];
function verkleinern(datei, fertig) {
  var r = new FileReader();
  r.onload = function () {
    var img = new Image();
    img.onload = function () {
      var n = 320, c = document.createElement('canvas'); c.width = c.height = n;
      var g = c.getContext('2d', { willReadFrequently: true }), w = img.naturalWidth, h = img.naturalHeight, s = Math.max(n / w, n / h);
      g.drawImage(img, (n - w * s) / 2, (n - h * s) / 2, w * s, h * s);
      fertig(c.toDataURL('image/jpeg', 0.84));
    };
    img.onerror = function () { fertig(null); };
    img.src = r.result;
  };
  r.onerror = function () { fertig(null); };
  r.readAsDataURL(datei);
}
Spiel.prototype.werkstatt = function (nr) {
  L = W.looks;
  if (this.modus !== 'menue') { this.startZu(); this.modus = 'menue'; this.sammlungBuehne(); }
  var S = this.S.d, self = this;
  var e = nr == null ? { id: 'eigen' + Date.now().toString(36), n: 'Mein Würfel', g1: '#1f5fd6', g2: '#0b3aa0', a: '#ffffff', b: '#ffffff', art: 'punkt', m: 'glanz', kante: 0.12, muster: null, fotos: [null, null, null, null, null, null] }
                   : JSON.parse(JSON.stringify(S.eigene[nr]));
  if (!e.fotos) e.fotos = [null, null, null, null, null, null];
  function probe() { self.welt.vergissLook(e.id); self.welt.lookSetzen(self.eigenerLook(e)); self.welt.hinlegen([1, 2, 3, 4, 5], null); }
  function farbReihe(feld) {
    return '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">' + FARBEN.map(function (f) {
      return '<button type="button" data-a="farbe" data-w="' + feld + '|' + f + '" title="' + f + '" style="width:34px;height:34px;border-radius:50%;background:' + f + ';box-shadow:0 0 0 ' + (e[feld] === f ? '3px #ffd77a' : '2px rgba(255,255,255,.25)') + '"></button>'; }).join('') +
      '<input type="color" data-feld="' + feld + '" value="' + (e[feld] || '#ffffff') + '" title="Eigene Farbe" style="width:40px;height:34px;border:0;background:none;padding:0"></div>';
  }
  function wahl(a, liste, wert) { return '<div class="ww-wahl">' + liste.map(function (x) { return '<button type="button" data-a="' + a + '" data-w="' + x[0] + '" class="' + (String(wert) === String(x[0]) ? 'an' : '') + '"><em>' + x[1] + '</em>' + x[2] + '</button>'; }).join('') + '</div>'; }
  function zeigen() {
    var h = '<h2>🛠️ Würfel-Werkstatt</h2>' +
      '<input type="text" maxlength="18" data-name value="' + esc(e.n) + '" style="min-height:46px;border-radius:12px;border:0;padding:0 12px;font:inherit;font-weight:800;font-size:17px;color:#3a2410;background:#fbf3df">' +
      '<h3>🎨 Farbe</h3>' + farbReihe('g1') +
      '<h3>🌗 Zweite Farbe (Verlauf / Streifen)</h3>' + farbReihe('g2') +
      '<h3>✨ Muster</h3>' + wahl('muster', [['', '⬜', 'Glatt'], ['band', '🟨', 'Streifen'], ['marmor', '🪨', 'Marmor'], ['holz', '🪵', 'Holz'], ['perlmutt', '🐚', 'Perlmutt'], ['metall', '🔩', 'Metall']], e.muster || '') +
      '<h3>⚫ Farbe der Augen</h3>' + farbReihe('a') +
      '<h3>🔵 Form der Augen</h3>' + wahl('art', [['punkt', '⚫', 'Punkte'], ['zahl', '🔢', 'Zahlen'], ['herz', '❤️', 'Herzen'], ['stern', '⭐', 'Sterne'], ['pfote', '🐾', 'Pfoten'], ['pixel', '👾', 'Pixel']], e.art) +
      '<h3>💎 Material</h3>' + wahl('m', [['glanz', '✨', 'Glänzend'], ['matt', '🧱', 'Matt'], ['metall', '🥈', 'Metall'], ['glas', '🔮', 'Glas'], ['holz', '🪵', 'Holz'], ['stein', '🪨', 'Stein']], e.m) +
      '<h3>📐 Kanten</h3>' + wahl('kante', [[0.12, '🟢', 'Rund'], [0.05, '🟦', 'Scharf']], e.kante) +
      '<h3>📷 Eigene Fotos (freiwillig)</h3><p style="font-size:13px;text-align:left">Tippe auf eine Seite und such ein Foto aus. Die Augenzahl steht dann klein in der Ecke. Die Fotos bleiben nur auf diesem Gerät.</p>' +
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:7px">' + [1, 2, 3, 4, 5, 6].map(function (n) {
        var f = e.fotos[n - 1];
        return '<div style="position:relative"><button type="button" data-a="foto" data-w="' + n + '" style="width:100%;aspect-ratio:1;border-radius:14px;background:' + (f ? 'url(' + f + ') center/cover' : 'rgba(255,255,255,.08)') + ';box-shadow:inset 0 0 0 2px rgba(255,215,122,.3);font-weight:900;font-size:15px">' + (f ? '' : '📷<br>Seite ' + n) + '</button>' +
          (f ? '<button type="button" data-a="fotoweg" data-w="' + n + '" title="Foto entfernen" style="position:absolute;top:4px;right:4px;width:30px;height:30px;border-radius:50%;background:#2a1608;font-size:14px">✖</button><b style="position:absolute;left:6px;bottom:4px;background:#fff;color:#111;border-radius:8px;padding:0 6px">' + n + '</b>' : '') + '</div>';
      }).join('') + '</div>' +
      '<input type="file" accept="image/*" data-datei style="display:none">' +
      '<div class="ww-rand-knoepfe">' + (nr != null ? '<button type="button" class="ww-k rot" data-a="loeschen"><em>🗑️</em>Löschen</button>' : '') +
      '<button type="button" class="ww-k" data-a="abbruch"><em>✖</em>Abbrechen</button><button type="button" class="ww-k gruen" data-a="speichern"><em>💾</em>Speichern</button></div>';
    var k = self.fenster(h, {
      farbe: function (w) { var t = w.split('|'); e[t[0]] = t[1]; if (t[0] === 'g2') e.b = t[1]; probe(); zeigen(); },
      muster: function (w) { e.muster = w || null; probe(); zeigen(); },
      art: function (w) { e.art = w; probe(); zeigen(); },
      m: function (w) { e.m = w; probe(); zeigen(); },
      kante: function (w) { e.kante = +w; probe(); zeigen(); },
      foto: function (n) { var inp = k.querySelector('[data-datei]'); inp.setAttribute('data-seite', n); inp.value = ''; inp.click(); },
      fotoweg: function (n) { e.fotos[+n - 1] = null; probe(); zeigen(); },
      loeschen: function () { self.geloescht = S.eigene.splice(nr, 1)[0]; if (S.look === e.id) S.look = 'elfenbein'; self.S.sichern(); self.welt.lookSetzen(self.lookFuerId(S.look)); self.toast('🗑️ Gelöscht – unter „Werkstatt“ kannst du ihn zurückholen', 2.6); self.sammlung('werkstatt'); },
      abbruch: function () { self.welt.lookSetzen(self.lookFuerId(S.look)); self.sammlung('werkstatt'); },
      speichern: function () {
        if (nr == null) S.eigene.push(e); else S.eigene[nr] = e;
        S.look = e.id; self.vbCache = {};
        try { self.S.sichern(); localStorage.getItem(self.S.key); } catch (x) {}
        self.welt.vergissLook(e.id); self.welt.lookSetzen(self.eigenerLook(e));
        self.toast('💾 Gespeichert – das sind jetzt deine Würfel!', 2.2); TON.jubel();
        self.sammlung('werkstatt');
      }
    }, { zurueck: function () { self.welt.lookSetzen(self.lookFuerId(S.look)); self.sammlung('werkstatt'); } });
    k.parentNode.classList.add('blatt');
    var name = k.querySelector('[data-name]'); name.addEventListener('input', function () { e.n = name.value.trim() || 'Mein Würfel'; });
    [].forEach.call(k.querySelectorAll('input[type=color]'), function (inp) {
      inp.addEventListener('change', function () { var f = inp.getAttribute('data-feld'); e[f] = inp.value; if (f === 'g2') e.b = inp.value; probe(); zeigen(); });
    });
    var datei = k.querySelector('[data-datei]');
    datei.addEventListener('change', function () {
      var d = datei.files && datei.files[0], n = +datei.getAttribute('data-seite'); if (!d) return;
      self.toast('📷 Foto wird eingepasst …', 1.2);
      verkleinern(d, function (url) {
        if (!url) { self.toast('😕 Dieses Bild ging leider nicht – nimm ein anderes Foto.', 2.6); return; }
        e.fotos[n - 1] = url; probe(); zeigen();
      });
    });
  }
  probe(); zeigen();
};
})();
