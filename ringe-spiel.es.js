// Spiele-Ecke – Ring-Zauber: verhakte Schmuckringe so drehen, bis jeder durch seine Lücke frei kommt –
// 9999 Level je Schwierigkeit, 10 Welten, Bild-Rosetten und Rätsel des Tages. 3D-Bild mit three.js (eigene Datei loch-three.js).
// Alles bleibt auf dem Gerät (Eintrag „spiele-ecke-ringe“ im Speicher), nichts geht ins Internet.
/* 💍 Ring-Zauber – Teil 1: Regeln, Welten, Level-Erzeuger und Löser (13.12.2026)
   Ringe mit einer Lücke hängen ineinander oder unter goldenen Klammern. Dreht man die Lücke dorthin, wo der Ring festhängt,
   ist er frei und fliegt davon. Eine Verbindung zweier Ringe geht auf, wenn EINER der beiden seine Lücke an der Kreuzung hat.
   Alle Ringe frei = geschafft. Freikommen schadet nie – man kann sich also nie festfahren.
   Jedes Level wird aus seiner Nummer berechnet (gleiche Nummer = gleiches Rätsel), bis Level 9999 und weiter. */
(function () {
'use strict';
var RZ = window.RingZauber = window.RingZauber || {};
var TAU = Math.PI * 2;
var N = 12, STEP = TAU / N;              /* 12 Raststellungen je Ring (30°) */
var HALB = 20 * Math.PI / 180;           /* so weit darf ein Haken neben der Lückenmitte liegen */
var LUECKE = 46 * Math.PI / 180;         /* sichtbare Breite der Lücke */
var ABSTAND = 52 * Math.PI / 180;        /* Mindestabstand zweier Haken auf einem Ring */
var MAX_LEVEL = 9999;

function zufall(seed) {
  var s = (seed >>> 0) || 1;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0; var t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function mische() { var h = 2166136261; for (var i = 0; i < arguments.length; i++) { h ^= arguments[i] | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; } return h >>> 0; }
function wabst(a, b) { var d = ((a - b) % TAU + TAU) % TAU; return d > Math.PI ? TAU - d : d; }
function norm(a) { return ((a % TAU) + TAU) % TAU; }

/* ───── Schwierigkeiten ───── */
var STUFEN = [
  { id: 0, name: 'Fácil', sym: '🌸', text: 'Muy tranquilo: pistas siempre que quieras', start: 2, max: 7, tau: 70, faktor: 1.8 },
  { id: 1, name: 'Normal', sym: '🍀', text: 'Un poco de ingenio', start: 2, max: 9, tau: 50, faktor: 1 },
  { id: 2, name: 'Difícil', sym: '🔥', text: 'Más anillos, gemelos y candados', start: 3, max: 11, tau: 40, faktor: 0.6 },
  { id: 3, name: 'Maestro', sym: '👑', text: 'Para expertos en acertijos', start: 4, max: 13, tau: 30, faktor: 0.4 }
];
/* Neues kommt nach und nach (Level bei „Normal“; Leicht später, Schwer/Meister früher) */
var NEUES = [
  { id: 'klammer', ab: 3, sym: '📎', name: 'Broche dorado', text: 'Un broche sujeta el anillo a la bandeja. Gira su abertura justo debajo del broche y ahí quedará libre.' },
  { id: 'rosette', ab: 10, sym: '🌼', name: 'Roseta de imagen', text: 'Cada décimo nivel es un premio: gira los anillos hasta que la imagen vuelva a estar completa. Sin ninguna prisa.' },
  { id: 'stein', ab: 7, sym: '🪨', name: 'Anillo de piedra', text: 'Los anillos de piedra no se mueven y se quedan en su sitio. Un anillo unido a uno de piedra debe soltarse con su propia abertura.' },
  { id: 'zwilling', ab: 12, sym: '💞', name: 'Anillos gemelos', text: 'Los anillos con el mismo colgante giran siempre juntos. ¡Piensa cuál debe quedar libre primero!' },
  { id: 'schloss', ab: 18, sym: '🔒', name: 'Candado', text: 'Un anillo con candado solo puede girar cuando el anillo con la llave se haya ido volando.' }
];
function neuAb(id, d) {
  var e = NEUES.filter(function (x) { return x.id === id; })[0];
  if (id === 'rosette') return 10;
  return Math.max(2, Math.round(e.ab * STUFEN[d].faktor));
}

/* ───── Welten: alle 20 Level eine neue (danach geht es von vorn los, immer im Kreis) ───── */
var THEMEN = [
  { id: 'samt', name: 'Terciopelo y Oro', sym: '💍', bg: ['#4a1426', '#14050b'], tisch: 'holz', tischF: ['#5a321c', '#2a1308'], tablett: '#7c1631', rahmen: 'gold', ringe: ['gold', 'rose', 'rubin', 'smaragd', 'saphir', 'perle'], deko: 'perlen', funkel: '#ffd77a', hell: false },
  { id: 'marmor', name: 'Salón de Mármol', sym: '🏛️', bg: ['#f4efe6', '#b9b0a2'], tisch: 'marmor', tischF: ['#f2eee8', '#b8b2aa'], tablett: '#1c2d5a', rahmen: 'gold', ringe: ['gold', 'silber', 'saphir', 'smaragd', 'amethyst', 'rubin'], deko: 'steine', funkel: '#fff1c4', hell: true },
  { id: 'rosen', name: 'Jardín de Rosas', sym: '🌹', bg: ['#f8dfe4', '#a35b6c'], tisch: 'leinen', tischF: ['#c9d3bf', '#8e9c84'], tablett: '#b6566f', rahmen: 'rose', ringe: ['rose', 'gold', 'rubin', 'perle', 'smaragd', 'amethyst'], deko: 'blueten', funkel: '#ffd0dc', hell: true },
  { id: 'meer', name: 'Mar de Perlas', sym: '🐚', bg: ['#c4ecf3', '#2a6f8a'], tisch: 'sand', tischF: ['#ecd9b4', '#c4a77a'], tablett: '#136a74', rahmen: 'silber', ringe: ['silber', 'perle', 'saphir', 'tuerkis', 'gold', 'rose'], deko: 'muscheln', funkel: '#e6fbff', hell: true },
  { id: 'nacht', name: 'Noche Estrellada', sym: '🌙', bg: ['#1c2252', '#05061a'], tisch: 'schiefer', tischF: ['#2c3140', '#12151d'], tablett: '#18224f', rahmen: 'silber', ringe: ['silber', 'gold', 'saphir', 'amethyst', 'perle', 'tuerkis'], deko: 'kristalle', funkel: '#cfe0ff', hell: false },
  { id: 'herbst', name: 'Oro de Otoño', sym: '🍂', bg: ['#f5c57e', '#7a3a14'], tisch: 'eiche', tischF: ['#b07a44', '#6a4020'], tablett: '#3f5a2a', rahmen: 'gold', ringe: ['bernstein', 'gold', 'rubin', 'smaragd', 'rose', 'perle'], deko: 'blaetter', funkel: '#ffe0a0', hell: true },
  { id: 'winter', name: 'Brillo de Invierno', sym: '❄️', bg: ['#e9f5ff', '#7fa6c9'], tisch: 'eis', tischF: ['#eef6fc', '#a9c4da'], tablett: '#2c5a8a', rahmen: 'silber', ringe: ['silber', 'platin', 'saphir', 'perle', 'amethyst', 'tuerkis'], deko: 'kristalle', funkel: '#ffffff', hell: true },
  { id: 'orient', name: 'Palacio del Oasis', sym: '🕌', bg: ['#11615f', '#04201f'], tisch: 'gruenmarmor', tischF: ['#1f4a3e', '#0a1f19'], tablett: '#0f7f84', rahmen: 'gold', ringe: ['gold', 'tuerkis', 'rubin', 'smaragd', 'bernstein', 'perle'], deko: 'steine', funkel: '#ffe08a', hell: false },
  { id: 'grotte', name: 'Gruta de Cristal', sym: '💎', bg: ['#3e1d60', '#0e0620'], tisch: 'amethyst', tischF: ['#3a2450', '#160a22'], tablett: '#4d2380', rahmen: 'silber', ringe: ['amethyst', 'perle', 'silber', 'saphir', 'smaragd', 'rose'], deko: 'kristalle', funkel: '#f0d8ff', hell: false },
  { id: 'abend', name: 'Atardecer', sym: '🌅', bg: ['#ffb37c', '#6a1f4a'], tisch: 'terrakotta', tischF: ['#c0704c', '#7a3a26'], tablett: '#5a1d48', rahmen: 'rose', ringe: ['gold', 'rose', 'bernstein', 'rubin', 'perle', 'amethyst'], deko: 'blueten', funkel: '#ffd4a8', hell: false }
];
function themaVon(n) { return THEMEN[Math.floor((Math.max(1, n) - 1) / 20) % THEMEN.length]; }
function themaIndex(n) { return Math.floor((Math.max(1, n) - 1) / 20) % THEMEN.length; }

/* ───── Level-Steckbrief ───── */
function levelInfo(n, d) {
  var art = (n % 10 === 0) ? 'rosette' : 'knoten';
  var gross = art === 'knoten' && n % 25 === 0;
  var neu = null;
  NEUES.forEach(function (e) { if (!neu && neuAb(e.id, d) === n && (e.id === 'rosette') === (art === 'rosette')) neu = e; });
  return { n: n, d: d, art: art, gross: gross, thema: themaVon(n), themaNr: themaIndex(n), neu: neu };
}

/* ───── Spiel-Logik (für Spiel, Tipp und Löser) ───── */
function vorbereiten(L) {
  if (L._p) return L._p;
  var M = L.ringe.length, P = { M: M, fest: [], gruppe: [], cov: [], clip: [], inc: [], movMask: 0, G: L.gruppen, schloesser: [], punkte: [] };
  var i, k;
  for (i = 0; i < M; i++) {
    var R = L.ringe[i];
    P.fest[i] = !!R.fest; P.gruppe[i] = R.fest ? -1 : R.g;
    if (!R.fest) P.movMask |= (1 << i);
    P.punkte[i] = []; P.inc[i] = []; P.clip[i] = 0;
    (R.klammern || []).forEach(function (w) { P.clip[i] |= (1 << P.punkte[i].length); P.punkte[i].push({ w: w, art: 'k' }); });
  }
  L.links.forEach(function (l, li) {
    var ma = 0, mb = 0;
    l.pa.forEach(function (w) { ma |= (1 << P.punkte[l.a].length); P.punkte[l.a].push({ w: w, art: 'l', l: li }); });
    l.pb.forEach(function (w) { mb |= (1 << P.punkte[l.b].length); P.punkte[l.b].push({ w: w, art: 'l', l: li }); });
    P.inc[l.a].push({ l: li, j: l.b, mi: ma, mj: mb });
    P.inc[l.b].push({ l: li, j: l.a, mi: mb, mj: ma });
  });
  for (i = 0; i < M; i++) {
    P.cov[i] = new Int32Array(N);
    if (P.fest[i]) continue;
    for (k = 0; k < N; k++) {
      var g = gapWinkel(L.ringe[i], k), m = 0;
      for (var p = 0; p < P.punkte[i].length; p++) if (wabst(g, P.punkte[i][p].w) <= HALB) m |= (1 << p);
      P.cov[i][k] = m;
    }
  }
  L.ringe.forEach(function (R, i) { if (R.schloss) P.schloesser.push({ ring: i, schluessel: R.schloss.von }); });
  L._p = P;
  return P;
}
function gapWinkel(R, k) { return norm(R.gap0 - k * STEP); }

/* Ist Ring i jetzt frei? (rot = Stellung je Gruppe, weg = Bitmaske der schon weggeflogenen Ringe) */
function frei(P, i, rot, weg) {
  if (P.fest[i] || (weg >> i) & 1) return false;
  var mi = P.cov[i][rot[P.gruppe[i]]];
  if ((mi & P.clip[i]) !== P.clip[i]) return false;
  var inc = P.inc[i];
  for (var q = 0; q < inc.length; q++) {
    var e = inc[q];
    if ((weg >> e.j) & 1) continue;
    if (mi & e.mi) continue;
    if (!P.fest[e.j] && (P.cov[e.j][rot[P.gruppe[e.j]]] & e.mj)) continue;
    return false;
  }
  return true;
}
/* Kettenreaktion: wer frei ist, fliegt weg – danach kann der nächste frei sein. Liefert die Wellen [[i,j],[k]]. */
function kaskade(P, rot, weg) {
  var wellen = [];
  for (;;) {
    var w = [];
    for (var i = 0; i < P.M; i++) if (frei(P, i, rot, weg)) w.push(i);
    if (!w.length) break;
    for (var q = 0; q < w.length; q++) weg |= (1 << w[q]);
    wellen.push(w);
  }
  return { weg: weg, wellen: wellen };
}
function gesperrt(P, g, weg) {
  for (var q = 0; q < P.schloesser.length; q++) {
    var s = P.schloesser[q];
    if (P.gruppe[s.ring] === g && !((weg >> s.ring) & 1) && !((weg >> s.schluessel) & 1)) return true;
  }
  return false;
}
/* Haken, die für Ring i noch zählen (Klammern immer, Kreuzungen nur, solange der andere Ring noch da ist) */
function aktivePunkte(P, i, weg) {
  var m = P.clip[i];
  P.inc[i].forEach(function (e) { if (!((weg >> e.j) & 1)) m |= e.mi; });
  return m;
}
/* sinnvolle Stellungen einer Gruppe: jede, bei der irgendein Ring der Gruppe einen noch zählenden Haken trifft */
function kandidaten(P, g, rot, weg) {
  var c = [], k, i, mit = [];
  for (i = 0; i < P.M; i++) if (P.gruppe[i] === g && !((weg >> i) & 1)) mit.push(i);
  if (!mit.length) return c;
  if (mit.length === 1) {
    i = mit[0]; var am = aktivePunkte(P, i, weg), best = {};
    /* je Haken nur die Stellung, die ihn am mittigsten trifft */
    for (k = 0; k < N; k++) {
      var m = P.cov[i][k] & am; if (!m) continue;
      var key = m, g0 = gapWinkel(L_ring(P, i), k), dd = 0;
      for (var p = 0; p < 31; p++) if ((m >> p) & 1) dd += wabst(g0, P.punkte[i][p].w);
      if (!best[key] || dd < best[key].dd) best[key] = { k: k, dd: dd };
    }
    for (var key2 in best) if (best[key2].k !== rot[g]) c.push(best[key2].k);
    return c;
  }
  for (k = 0; k < N; k++) {
    if (k === rot[g]) continue;
    for (var q = 0; q < mit.length; q++) if (P.cov[mit[q]][k] & aktivePunkte(P, mit[q], weg)) { c.push(k); break; }
  }
  return c;
}
function L_ring(P, i) { return P._ringe[i]; }
/* Mischen mit eigenem Zufall (überall gleich – dasselbe Level sieht am Handy und am PC gleich aus) */
function mischeListe(a, R) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

/* ───── Löser: findet einen kurzen Weg (Zug = eine Gruppe beliebig weit drehen) ───── */
function Heap() { this.a = []; }
Heap.prototype.push = function (x) { var a = this.a; a.push(x); var i = a.length - 1; while (i > 0) { var p = (i - 1) >> 1; if (a[p].f <= x.f) break; a[i] = a[p]; i = p; } a[i] = x; };
Heap.prototype.pop = function () {
  var a = this.a, top = a[0], x = a.pop(); if (!a.length) return top;
  var i = 0, n = a.length;
  for (;;) { var l = 2 * i + 1, r = l + 1, m = i; if (l < n && a[l].f < (m === i ? x.f : a[m].f)) m = l; if (r < n && a[r].f < (m === i ? x.f : a[m].f)) m = r; if (m === i) break; a[i] = a[m]; i = m; }
  a[i] = x; return top;
};
function bits(x) { var c = 0; while (x) { x &= x - 1; c++; } return c; }
function schluessel(rot, weg) { var s = weg.toString(36) + ':'; for (var q = 0; q < rot.length; q++) s += String.fromCharCode(97 + rot[q]); return s; }

/* Wie viele Verbindungen/Klammern sind in dieser Stellung noch zu (zählt nur für Ringe, die noch da sind)? Hilft der gierigen Suche. */
function zuZahl(P, rot, weg) {
  var c = 0;
  for (var i = 0; i < P.M; i++) {
    if (P.fest[i] || (weg >> i) & 1) continue;
    var mi = P.cov[i][rot[P.gruppe[i]]];
    c += bits(P.clip[i] & ~mi);
    var inc = P.inc[i];
    for (var q = 0; q < inc.length; q++) {
      var e = inc[q];
      if ((weg >> e.j) & 1) continue;                 /* Nachbar schon weg: Haken zählt nicht mehr */
      if (!P.fest[e.j] && e.j < i) continue;          /* jede Verbindung nur einmal zählen (zum Steinring von beiden Seiten egal: Stein hat keine Zählung) */
      if (mi & e.mi) continue;
      if (!P.fest[e.j] && (P.cov[e.j][rot[P.gruppe[e.j]]] & e.mj)) continue;
      c++;
    }
  }
  return c;
}
function suche(L, rot0, weg0, opt) {
  opt = opt || {};
  var P = vorbereiten(L); P._ringe = L.ringe;
  var cap = opt.cap || 20000, gew = opt.gewicht || 0.55, hk = opt.hk || 0;
  var start = kaskade(P, rot0, weg0).weg;
  if ((start & P.movMask) === P.movMask) return { zuege: [], laenge: 0, knoten: 0 };
  var h = new Heap(), seen = new Map(), knoten = 0;
  var s0 = { rot: rot0.slice(), weg: start, gz: 0, vor: null, zug: null };
  s0.f = gew * (bits(P.movMask & ~start) + (hk ? hk * zuZahl(P, rot0, start) : 0));
  h.push(s0); seen.set(schluessel(s0.rot, s0.weg), 0);
  while (h.a.length) {
    var s = h.pop();
    if (++knoten > cap) return null;
    for (var g = 0; g < P.G; g++) {
      if (gesperrt(P, g, s.weg)) continue;
      var ks = kandidaten(P, g, s.rot, s.weg);
      for (var q = 0; q < ks.length; q++) {
        var rot = s.rot.slice(); rot[g] = ks[q];
        var w = kaskade(P, rot, s.weg).weg;
        var key = schluessel(rot, w), gz = s.gz + 1;
        if (seen.has(key) && seen.get(key) <= gz) continue;
        seen.set(key, gz);
        var n = { rot: rot, weg: w, gz: gz, vor: s, zug: { g: g, k: ks[q] } };
        if ((w & P.movMask) === P.movMask) {
          var weg = []; for (var t = n; t.zug; t = t.vor) weg.unshift(t.zug);
          return { zuege: weg, laenge: weg.length, knoten: knoten };
        }
        n.f = gz + gew * (bits(P.movMask & ~w) + (hk ? hk * zuZahl(P, rot, w) : 0));
        h.push(n);
      }
    }
  }
  return { unloesbar: true, knoten: knoten };
}
/* erst gründlich, dann (falls zu groß) schnell und gierig */
function loese(L, rot, weg, cap) {
  cap = cap || 4000;
  /* erst schnell und gierig (findet lösbare Rätsel in Dutzenden Schritten; scheitert er, ist das Rätsel praktisch unlösbar → billig verwerfen) */
  var g = suche(L, rot, weg, { cap: Math.max(900, cap >> 1), gewicht: 3 });
  if (!g || g.unloesbar) return g;
  /* dann gründlich nach dem kürzesten Weg; reicht die Rechengrenze nicht, bleibt der gierige Weg */
  var r = suche(L, rot, weg, { cap: cap, gewicht: 1 });
  if (r && !r.unloesbar) { r.knoten = (r.knoten || 0) + (g.knoten || 0); return r; }
  g.knoten = (g.knoten || 0) + cap;
  return g;
}

/* ───── Level bauen: Ringe legen, Klammern, Steinringe, Zwillinge, Schlösser ───── */
function anzahlRinge(n, d, R) {
  var st = STUFEN[d];
  var f = st.max - (st.max - st.start) * Math.exp(-(n - 1) / st.tau);
  var z = Math.round(f + (R() - 0.5) * 1.2);
  if (n % 7 === 0) z -= 1;            /* ab und zu ein Verschnauf-Level */
  if (n % 5 === 4) z += 1;
  return Math.max(2, Math.min(st.max + 1, z));
}

function legeRinge(R, zahl, groesse) {
  var ringe = [], links = [], tries = 0;
  function rad() { return (0.86 + R() * 0.38) * groesse; }
  ringe.push({ x: 0, y: 0, r: rad(), nb: 0, pk: [] });
  function kreuz(C, E) {
    var dx = E.x - C.x, dy = E.y - C.y, dist = Math.hypot(dx, dy);
    var a = Math.acos(Math.max(-1, Math.min(1, (dist * dist + C.r * C.r - E.r * E.r) / (2 * dist * C.r))));
    var phi = Math.atan2(dy, dx);
    var p1 = { x: C.x + Math.cos(phi + a) * C.r, y: C.y + Math.sin(phi + a) * C.r };
    var p2 = { x: C.x + Math.cos(phi - a) * C.r, y: C.y + Math.sin(phi - a) * C.r };
    return { a: a, ca: [norm(phi + a), norm(phi - a)], ce: [norm(Math.atan2(p1.y - E.y, p1.x - E.x)), norm(Math.atan2(p2.y - E.y, p2.x - E.x))], pts: [p1, p2] };
  }
  function weitWeg(pkte, w) { for (var q = 0; q < pkte.length; q++) if (wabst(pkte[q], w) < ABSTAND) return false; return true; }
  function nahAmKreis(p, Q, tol) { return Math.abs(Math.hypot(p.x - Q.x, p.y - Q.y) - Q.r) < tol; }
  while (ringe.length < zahl && tries < 1100) {
    tries++;
    var kand = ringe.filter(function (q) { return q.nb < 3; }); if (!kand.length) break;
    /* kompakt bleiben: lieber nah an der Mitte anbauen (dann wirken die Ringe am Handy groß) */
    var mx = 0, my = 0; ringe.forEach(function (q) { mx += q.x; my += q.y; }); mx /= ringe.length; my /= ringe.length;
    kand.sort(function (a, b) { return Math.hypot(a.x - mx, a.y - my) - Math.hypot(b.x - mx, b.y - my); });
    var A = R() < 0.6 ? kand[Math.floor(R() * Math.min(3, kand.length))] : kand[Math.floor(R() * kand.length)];
    var C = { r: rad(), nb: 0, pk: [] }, dd = (A.r + C.r) * (0.5 + R() * 0.2);
    var zurMitte = Math.atan2(my - A.y, mx - A.x), beta = (ringe.length > 1 && R() < 0.3) ? zurMitte + (R() - 0.5) * 3.4 : R() * TAU;
    C.x = A.x + Math.cos(beta) * dd; C.y = A.y + Math.sin(beta) * dd;
    /* nicht zu lang und schmal werden */
    var spanne = 3 + Math.sqrt(ringe.length + 1) * 1.6 + tries * 0.008;
    var bx0 = C.x - C.r, bx1 = C.x + C.r, by0 = C.y - C.r, by1 = C.y + C.r;
    ringe.forEach(function (q) { bx0 = Math.min(bx0, q.x - q.r); bx1 = Math.max(bx1, q.x + q.r); by0 = Math.min(by0, q.y - q.r); by1 = Math.max(by1, q.y + q.r); });
    if (Math.max(bx1 - bx0, by1 - by0) > spanne * groesse) continue;
    var neu = [], ok = true;
    for (var j = 0; j < ringe.length && ok; j++) {
      var E = ringe[j], dist = Math.hypot(E.x - C.x, E.y - C.y);
      if (dist < 0.6 * groesse) { ok = false; break; }
      if (dist >= C.r + E.r + 0.3 * groesse) continue;
      if (dist >= C.r + E.r - 0.2 * groesse || dist <= Math.abs(C.r - E.r) + 0.32 * groesse) { ok = false; break; }
      var kr = kreuz(C, E);
      if (kr.a < 0.62 || kr.a > 1.3) { ok = false; break; }
      neu.push({ j: j, kr: kr });
    }
    if (!ok || !neu.length || neu.length > 2) continue;
    /* Haken-Abstände auf allen beteiligten Ringen prüfen */
    var cp = [];
    neu.forEach(function (x) { cp.push(x.kr.ca[0], x.kr.ca[1]); });
    for (var a1 = 0; a1 < cp.length && ok; a1++) for (var a2 = a1 + 1; a2 < cp.length; a2++) if (wabst(cp[a1], cp[a2]) < ABSTAND) { ok = false; break; }
    neu.forEach(function (x) { var E = ringe[x.j]; if (E.nb >= 3 || !weitWeg(E.pk, x.kr.ce[0]) || !weitWeg(E.pk, x.kr.ce[1])) ok = false; });
    if (!ok) continue;
    /* keine Dreifach-Kreuzungen: neue Kreuzpunkte weit weg von allen anderen Ringen, alte Kreuzpunkte weit weg vom neuen Ring */
    neu.forEach(function (x) {
      x.kr.pts.forEach(function (p) { ringe.forEach(function (Q, qi) { if (qi !== x.j && nahAmKreis(p, Q, 0.34 * groesse)) ok = false; }); });
    });
    links.forEach(function (l) { l.pts.forEach(function (p) { if (nahAmKreis(p, C, 0.34 * groesse)) ok = false; }); });
    if (!ok) continue;
    var ci = ringe.length; ringe.push(C);
    neu.forEach(function (x) {
      var E = ringe[x.j]; C.nb++; E.nb++;
      C.pk.push(x.kr.ca[0], x.kr.ca[1]); E.pk.push(x.kr.ce[0], x.kr.ce[1]);
      links.push({ a: ci, b: x.j, pa: x.kr.ca.slice(), pb: x.kr.ce.slice(), pts: x.kr.pts });
    });
  }
  return { ringe: ringe, links: links };
}

/* ───── NEUE LAGE (13.12.2026): Ringe auf Gitterplätzen, Nachbarn berühren sich an EINEM Punkt (Spange) ─────
   Alle Ringe haben Radius = groesse. Nachbarn auf dem Gitter haben Mittelpunkt-Abstand 2·r und sind mit einer Spange verbunden.
   Waben-Gitter (6 Nachbarn, je 60°) oder Quadrat-Gitter (4 Nachbarn, je 90°). Formen: kleine Bibliothek + kompaktes Wachsen. */
var NEUE_LAGE = true;
var RICHT_HEX = [[2, 0], [1, 1], [-1, 1], [-2, 0], [-1, -1], [1, -1]];   /* doppelte Koordinaten (c, z): Waben-Nachbarn */
var RICHT_QUAD = [[1, 0], [0, 1], [-1, 0], [0, -1]];
var W3 = Math.sqrt(3);
function zk(c, z) { return c + ',' + z; }
/* Zeilen-Bild in Zellen: 'X' = Ring (bei Waben zählt nur, wo Spalte+Zeile gerade ist) */
function ausBild(zeilen, hex) {
  var o = [];
  zeilen.forEach(function (s, z) { for (var c = 0; c < s.length; c++) if (s.charAt(c) === 'X' && (!hex || (c + z) % 2 === 0)) o.push([c, z]); });
  return o;
}
function hexScheibe(k, nurRand) {
  var o = [];
  for (var z = -k; z <= k; z++) for (var c = -2 * k; c <= 2 * k; c++) {
    if ((c + z) % 2 !== 0) continue;
    var dz = Math.abs(z), dc = Math.abs(c), dist = dz + Math.max(0, (dc - dz) / 2);
    if (nurRand ? dist === k : dist <= k) o.push([c, z]);
  }
  return o;
}
function hexDreieck(k) { var o = []; for (var i = 0; i < k; i++) for (var j = 0; j <= i; j++) o.push([-i + 2 * j, i]); return o; }
function hexRaute(w, h) { var o = []; for (var r = 0; r < h; r++) for (var q = 0; q < w; q++) o.push([2 * q + r, r]); return o; }
/* Formen-Bibliothek: nm = Name, hex = Waben-Gitter?, z = Zellen, dicht = darf bei höheren Leveln öfter drankommen */
var FORMEN = [];
function form(nm, hex, zellen) { FORMEN.push({ nm: nm, hex: hex, z: zellen, n: zellen.length }); }
form('paar', true, [[0, 0], [2, 0]]);
form('paar', false, [[0, 0], [1, 0]]);
form('dreieck2', true, hexDreieck(2));
form('winkel', false, ausBild(['XX', 'X.'], false));
form('raute2x2', true, hexRaute(2, 2));
form('quadrat2', false, ausBild(['XX', 'XX'], false));
form('L', false, ausBild(['X.', 'X.', 'XX'], false));
form('kreuz5', false, ausBild(['.X.', 'XXX', '.X.'], false));
form('T', false, ausBild(['XXX', '.X.', '.X.'], false));
form('zickzack', true, ausBild(['X.X.X', '.X.X.'], true));
form('sechseck6', true, hexScheibe(1, true));
form('dreieck3', true, hexDreieck(3));
form('raute2x3', true, hexRaute(2, 3));
form('treppe', false, ausBild(['X..', 'XX.', 'XXX'], false));
form('rechteck2x3', false, ausBild(['XXX', 'XXX'], false));
form('stufen', false, ausBild(['XX..', '.XX.', '..XX'], false));
form('blume', true, hexScheibe(1));
form('H', true, ausBild(['X...X', '.X.X.', 'X...X'], true));
form('H', false, ausBild(['X.X', 'XXX', 'X.X'], false));
form('Z', true, ausBild(['X.X.X', '...X.', 'X.X.X'], true));
form('Z', false, ausBild(['XXX..', '..X..', '..XXX'], false));
form('S', false, ausBild(['XX.', 'XXX', '.XX'], false));
form('rahmen', false, ausBild(['XXX', 'X.X', 'XXX'], false));
form('H breit', false, ausBild(['X..X', 'XXXX', 'X..X'], false));
form('stern', true, ausBild(['..X..', '.X.X.', 'X.X.X', '.X.X.', '..X..'], true));
form('pfeil', false, ausBild(['..X..', '.XXX.', 'X.X.X', '..X..', '..X..'], false));
form('kreuz9', false, ausBild(['..X..', '..X..', 'XXXXX', '..X..', '..X..'], false));
form('quadrat3', false, ausBild(['XXX', 'XXX', 'XXX'], false));
form('dreieck4', true, hexDreieck(4));
form('raute3x3', true, hexRaute(3, 3));
form('herz', false, ausBild(['XX.XX', 'XXXXX', '.XXX.', '..X..'], false));
form('herz wabe', true, ausBild(['X.X...X.X', '.X.X.X.X.', '..X.X.X..', '...X.X...', '....X....'], true));
form('sechseck-ring', true, hexScheibe(2, true));
form('raute3x4', true, hexRaute(3, 4));
form('quadrat3x4', false, ausBild(['XXX', 'XXX', 'XXX', 'XXX'], false));
form('dreieck5', true, hexDreieck(5));
form('wabe', true, hexScheibe(2));

function hatZelle(S, hex, c, z) { return !!S[zk(c, z)]; }
function gradZelle(S, dirs, c, z) { var g = 0; for (var k = 0; k < dirs.length; k++) if (S[zk(c + dirs[k][0], z + dirs[k][1])]) g++; return g; }
function platzXY(hex, c, z) { return hex ? { x: c, y: z * W3 } : { x: 2 * c, y: 2 * z }; }
function zusammenhaengend(liste, dirs) {
  if (!liste.length) return true;
  var S = {}; liste.forEach(function (p) { S[zk(p[0], p[1])] = 1; });
  var st = [liste[0]], gesehen = {}; gesehen[zk(liste[0][0], liste[0][1])] = 1; var cnt = 1;
  while (st.length) {
    var p = st.pop();
    for (var k = 0; k < dirs.length; k++) {
      var c = p[0] + dirs[k][0], z = p[1] + dirs[k][1], key = zk(c, z);
      if (S[key] && !gesehen[key]) { gesehen[key] = 1; cnt++; st.push([c, z]); }
    }
  }
  return cnt === liste.length;
}
/* Höchstens 3 Ringe in gerader Linie ohne seitlichen Nachbarn, keine Reihe länger als 5 */
function linienOk(S, liste, dirs) {
  var half = dirs.length / 2;
  for (var di = 0; di < half; di++) {
    for (var i = 0; i < liste.length; i++) {
      var s = liste[i];
      if (S[zk(s[0] - dirs[di][0], s[1] - dirs[di][1])]) continue;   /* kein Anfang einer Reihe */
      var cur = s, lauf = 0, lack = 0;
      while (S[zk(cur[0], cur[1])]) {
        var seit = false;
        for (var k = 0; k < dirs.length; k++) {
          if (k === di || k === di + half) continue;
          if (S[zk(cur[0] + dirs[k][0], cur[1] + dirs[k][1])]) { seit = true; break; }
        }
        lauf++; if (seit) lack = 0; else lack++;
        if (lack > 3) return false;
        cur = [cur[0] + dirs[di][0], cur[1] + dirs[di][1]];
      }
      if (lauf > 5) return false;
    }
  }
  return true;
}
function legeGitter(R, zahl, groesse, n, d) {
  var q = Math.min(1, n / [300, 200, 120, 100][d] + d * 0.1);
  var occW = [3, 6, 10, 10][d];           /* wie stark neue Plätze dort bevorzugt werden, wo schon viele Nachbarn sind (Leicht: luftiger) */
  var pOrg = 0.12 + 0.5 * q;             /* je höher Level/Stufe, desto öfter unregelmäßig gewachsen statt Schablone */
  var best = null;
  function bauen(hex, rot, fest, grosz) {
    var dirs = hex ? RICHT_HEX : RICHT_QUAD, liste = fest.map(function (p) { return [p[0], p[1]]; });
    var S = {}; liste.forEach(function (p) { S[zk(p[0], p[1])] = 1; });
    function mitte() { var sx = 0, sy = 0; liste.forEach(function (p) { var o = platzXY(hex, p[0], p[1]); sx += o.x; sy += o.y; }); return { x: sx / liste.length, y: sy / liste.length }; }
    /* zu viele: außen liegende, schwach verbundene Ringe weg (Form bleibt zusammenhängend) */
    while (liste.length > zahl) {
      var m = mitte(), bi = -1, bs = 1e9;
      for (var i = 0; i < liste.length; i++) {
        var p = liste[i], gr = gradZelle(S, dirs, p[0], p[1]);
        var rest = liste.slice(); rest.splice(i, 1);
        if (!zusammenhaengend(rest, dirs)) continue;
        var o = platzXY(hex, p[0], p[1]), sc = gr * 10 - Math.hypot(o.x - m.x, o.y - m.y) * 1.2 + R() * 3;
        if (sc < bs) { bs = sc; bi = i; }
      }
      if (bi < 0) return null;
      var w = liste.splice(bi, 1)[0]; delete S[zk(w[0], w[1])];
    }
    /* zu wenige: dort anbauen, wo schon viele Nachbarn sind (dicht, nah an der Mitte) */
    while (liste.length < zahl) {
      var m2 = mitte(), cand = {}, bk = null, bsc = -1e9;
      liste.forEach(function (p) {
        for (var k = 0; k < dirs.length; k++) {
          var c = p[0] + dirs[k][0], z = p[1] + dirs[k][1], key = zk(c, z);
          if (S[key] || cand[key]) continue;
          cand[key] = 1;
          var o = platzXY(hex, c, z), sc2 = gradZelle(S, dirs, c, z) * occW - Math.hypot(o.x - m2.x, o.y - m2.y) * 0.9 + R() * grosz;
          if (sc2 > bsc) { bsc = sc2; bk = [c, z]; }
        }
      });
      if (!bk) return null;
      liste.push(bk); S[zk(bk[0], bk[1])] = 1;
    }
    return { liste: liste, S: S, hex: hex, dirs: dirs, rot: rot };
  }
  function gueltig(B) {
    if (zahl <= 3) return true;
    if (!linienOk(B.S, B.liste, B.dirs)) return false;
    /* nicht zu dicht verhakt (sonst wird es zu zäh): Spangen pro Ring begrenzt, Leicht luftiger, Meister dichter */
    var kanten = 0; B.liste.forEach(function (p) { kanten += gradZelle(B.S, B.dirs, p[0], p[1]); });
    if (kanten / 2 > zahl * [1.2, 1.35, 1.6, 1.85][d] + 0.01) return false;
    var cs = Math.cos(B.rot), sn = Math.sin(B.rot), x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    B.liste.forEach(function (p) {
      var o = platzXY(B.hex, p[0], p[1]), x = o.x * cs - o.y * sn, y = o.x * sn + o.y * cs;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    });
    var bw = x1 - x0 + 2, bh = y1 - y0 + 2;
    return Math.max(bw, bh) / Math.min(bw, bh) <= 1.7;
  }
  for (var t = 0; t < 70 && !best; t++) {
    /* niedrige Stufen: öfter Quadrat-Gitter (kaum Dreiecke = luftiger, leichter), hohe Stufen: mehr Waben */
    var hex = zahl <= 2 ? true : R() >= [0.6, 0.42, 0.28, 0.2][d];
    var rot = hex ? Math.floor(R() * 12) * Math.PI / 6 : Math.floor(R() * 4) * Math.PI / 2 + (R() < 0.25 ? Math.PI / 4 : 0);
    var feste = null, noise = 3 + 3 * q;
    if (R() >= pOrg || zahl <= 2) {
      /* Schablone passender Größe wählen (dichte Formen bei hohen Leveln etwas bevorzugt) */
      var cands = [], ws = 0;
      FORMEN.forEach(function (f) {
        if (f.hex !== hex) return;
        var diff = f.n - zahl;
        if (diff < -4 || diff > 3) { if (!(f.nm === 'wabe' && zahl >= 9)) return; }
        var dirs = hex ? RICHT_HEX : RICHT_QUAD, S = {}; f.z.forEach(function (p) { S[zk(p[0], p[1])] = 1; });
        var grad = 0; f.z.forEach(function (p) { grad += gradZelle(S, dirs, p[0], p[1]); });
        var w = 1 / (1 + Math.abs(diff)) * (1 + q * (grad / f.n - 2) * [-0.8, 0.4, 1.5, 1.5][d]);   /* Leicht: luftige Formen, Schwer/Meister: dichte */
        if (w < 0.05) w = 0.05;
        cands.push({ f: f, w: w }); ws += w;
      });
      if (cands.length) {
        var pick = R() * ws, c0 = cands[0];
        for (var ci = 0; ci < cands.length; ci++) { pick -= cands[ci].w; if (pick <= 0) { c0 = cands[ci]; break; } }
        feste = c0.f.z;
      }
    }
    if (!feste) feste = [[0, 0]];       /* organisch: von einem Ring aus kompakt wachsen */
    var B = bauen(hex, rot, feste, noise);
    if (B && gueltig(B)) best = B;
  }
  if (!best) { best = bauen(true, 0, [[0, 0]], 4); }   /* Reserve: einfach kompakt wachsen */
  /* Plätze in echte Koordinaten, gedreht und in die Mitte gerückt; Reihenfolge mischen (Farben, Krone, Klammer) */
  var cs = Math.cos(best.rot), sn = Math.sin(best.rot);
  var pos = best.liste.map(function (p) { var o = platzXY(best.hex, p[0], p[1]); return { c: p[0], z: p[1], x: (o.x * cs - o.y * sn) * groesse, y: (o.x * sn + o.y * cs) * groesse }; });
  var bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
  pos.forEach(function (p) { bx0 = Math.min(bx0, p.x); bx1 = Math.max(bx1, p.x); by0 = Math.min(by0, p.y); by1 = Math.max(by1, p.y); });
  var mx = (bx0 + bx1) / 2, my = (by0 + by1) / 2;
  pos.forEach(function (p) { p.x -= mx; p.y -= my; });
  mischeListe(pos, R);
  var idx = {}; pos.forEach(function (p, i) { idx[zk(p.c, p.z)] = i; });
  var ringe = pos.map(function (p) { return { x: p.x, y: p.y, r: groesse, nb: 0, pk: [] }; }), links = [];
  pos.forEach(function (p, i) {
    for (var k = 0; k < best.dirs.length; k++) {
      var j = idx[zk(p.c + best.dirs[k][0], p.z + best.dirs[k][1])];
      if (j == null || j < i) continue;
      var A = ringe[i], E = ringe[j], wa = norm(Math.atan2(E.y - A.y, E.x - A.x)), wb = norm(wa + Math.PI);
      A.nb++; E.nb++; A.pk.push(wa); E.pk.push(wb);
      links.push({ a: i, b: j, pa: [wa], pb: [wb], art: 'spange', p: { x: (A.x + E.x) / 2, y: (A.y + E.y) / 2 } });
    }
  });
  return { ringe: ringe, links: links };
}

function knotenLevel(n, d, versuch, tagSeed) {
  var R = zufall(mische(n, d * 7 + 3, versuch, tagSeed || 0, 0x5eed));
  var info = levelInfo(n, d);
  var zahl = anzahlRinge(n, d, R) + (info.gross ? 2 : 0);
  if (n === 1) zahl = 2;
  if (n === 2) zahl = 2;
  if (info.neu && info.neu.id !== 'klammer') zahl = Math.max(zahl, info.neu.id === 'stein' ? 4 : 3);   /* beim Vorstellen genug Ringe, damit das Neue auch vorkommt */
  var groesse = 1;
  var lage = NEUE_LAGE ? legeGitter(R, zahl, groesse, n, d) : legeRinge(R, zahl, groesse);
  var ringe = lage.ringe, links = lage.links, M = ringe.length, i;
  var hat = function (id) { return n >= neuAb(id, d); };
  /* Klammern */
  var klammerP = hat('klammer') ? (n === neuAb('klammer', d) ? 1 : 0.22 + R() * 0.25) : 0;
  ringe.forEach(function (Q, qi) {
    Q.klammern = [];
    if (R() >= klammerP) return;
    if (n === neuAb('klammer', d) && qi !== M - 1) return;   /* beim ersten Mal genau eine */
    for (var t = 0; t < 40; t++) {
      var w = R() * TAU, ok = true;
      for (var q = 0; q < Q.pk.length; q++) if (wabst(Q.pk[q], w) < (NEUE_LAGE ? ABSTAND : ABSTAND + 0.15)) { ok = false; break; }
      var p = { x: Q.x + Math.cos(w) * Q.r, y: Q.y + Math.sin(w) * Q.r };
      ringe.forEach(function (E, ei) { if (ei !== qi && Math.abs(Math.hypot(p.x - E.x, p.y - E.y) - E.r) < 0.36) ok = false; });
      if (ok) { Q.klammern.push(w); Q.pk.push(w); break; }
    }
  });
  /* Steinringe */
  var nb = []; for (i = 0; i < M; i++) nb.push([]);
  links.forEach(function (l) { nb[l.a].push(l.b); nb[l.b].push(l.a); });
  if (hat('stein') && M >= 3) {
    var maxStein = n === neuAb('stein', d) ? 1 : Math.min(3, Math.floor(M / 3.5) + (R() < 0.4 ? 1 : 0));
    var reihen = []; for (i = 0; i < M; i++) reihen.push(i);
    mischeListe(reihen, R);
    var steine = 0;
    var erstesMal = n === neuAb('stein', d);
    reihen.forEach(function (si) {
      if (steine >= maxStein || (!erstesMal && R() < 0.35)) return;
      var S = ringe[si]; if (S.klammern.length || !nb[si].length) return;
      if (nb[si].some(function (j) { return ringe[j].fest; })) return;
      /* jeder Nachbar darf nur EINEN eigenen Haken brauchen (sonst kommt er nie frei) */
      var gut = nb[si].every(function (j) {
        var Q = ringe[j]; var eig = Q.klammern.length + nb[j].filter(function (x) { return ringe[x].fest; }).length;
        return eig === 0;
      });
      if (!gut) return;
      S.fest = true; steine++;
    });
    if (steine === M || steine >= M - 1) ringe.forEach(function (Q) { Q.fest = false; });
  }
  /* Gruppen: jeder bewegliche Ring hat seine eigene, Zwillinge teilen sich eine */
  var beweglich = []; for (i = 0; i < M; i++) if (!ringe[i].fest) beweglich.push(i);
  var gruppe = {}, G = 0;
  var paare = 0;
  if (hat('zwilling') && beweglich.length >= 3) {
    if (n === neuAb('zwilling', d)) paare = 1;
    else if (R() >= [0.55, 0.35, 0.18, 0.08][d]) {
      paare = 1;
      if (d >= 1 && beweglich.length >= 5 && R() < [0, 0.3, 0.5, 0.7][d]) paare++;
      if (d >= 2 && n > 60 && beweglich.length >= 7 && R() < 0.4) paare++;
    }
  }
  /* Ringe, die an einem Steinring hängen, werden keine Zwillinge (sonst oft unlösbar: sie müssen die Lücke genau am Stein haben) */
  var frei_ = mischeListe(beweglich.filter(function (x) { return !nb[x].some(function (j) { return ringe[j].fest; }); }), R);
  var anh = 0;
  for (var pq = 0; pq < paare && frei_.length >= 2; pq++) {
    var a = frei_.shift();
    /* Partner: bevorzugt ein Nachbar oder einer mit eigenem Haken – dann wird es knifflig */
    var pi = frei_.findIndex(function (x) { return nb[a].indexOf(x) >= 0; });
    if (pi < 0 || R() < 0.4) pi = Math.floor(R() * frei_.length);
    var b = frei_.splice(pi, 1)[0];
    var grp = [a, b];
    if (d === 3 && n > 100 && frei_.length && R() < 0.3) grp.push(frei_.shift());
    grp.forEach(function (x) { gruppe[x] = G; ringe[x].anh = anh; });
    G++; anh++;
  }
  beweglich.forEach(function (x) { if (gruppe[x] == null) { gruppe[x] = G++; ringe[x].anh = -1; } });
  /* Schloss + Schlüssel */
  if (hat('schloss') && beweglich.length >= 3 && (n === neuAb('schloss', d) || R() < [0.2, 0.3, 0.42, 0.55][d])) {
    var zahlS = d === 3 && n > 80 && R() < 0.35 ? 2 : 1, benutzt = {};
    for (var s = 0; s < zahlS; s++) {
      var cand = beweglich.filter(function (x) { return !benutzt[x]; });
      if (cand.length < 2) break;
      var lr = cand[Math.floor(R() * cand.length)];
      var kc = cand.filter(function (x) { return x !== lr && gruppe[x] !== gruppe[lr]; });
      if (!kc.length) break;
      var kr = kc[Math.floor(R() * kc.length)];
      ringe[lr].schloss = { von: kr }; ringe[kr].schluessel = lr;
      benutzt[lr] = benutzt[kr] = 1;
    }
  }
  /* Farben bunt gemischt (Zwillinge erkennt man am gleichen Anhänger); der Kronen-Ring beim großen Knoten in Gold */
  var farbe = 0, start = Math.floor(R() * 6);
  ringe.forEach(function (Q, qi) {
    if (Q.fest) { Q.mat = -1; return; }
    Q.mat = (start + farbe++) % 6;
    Q.g = gruppe[qi];
    Q.gap0 = R() * TAU;
  });
  if (info.gross) { var kronen = beweglich[beweglich.length - 1]; ringe[kronen].krone = true; }
  var L = {
    art: 'knoten', n: n, d: d, seed: versuch,
    ringe: ringe.map(function (Q) { return { x: Q.x, y: Q.y, r: Q.r, fest: !!Q.fest, g: Q.fest ? -1 : Q.g, gap0: Q.gap0 || 0, klammern: Q.klammern, anh: Q.fest ? -1 : Q.anh, mat: Q.mat, schloss: Q.schloss || null, schluessel: Q.schluessel != null ? Q.schluessel : -1, krone: !!Q.krone }; }),
    links: links.map(function (l) { var o = { a: l.a, b: l.b, pa: l.pa, pb: l.pb, art: l.art || 'kreuz' }; if (l.p) o.p = l.p; return o; }),
    gruppen: G
  };
  /* Startstellung: kein Ring darf schon am Anfang frei sein */
  var P = vorbereiten(L); P._ringe = L.ringe;
  var rot = [];
  for (var gi = 0; gi < G; gi++) rot.push(Math.floor(R() * N));
  for (var t2 = 0; t2 < 60; t2++) {
    var kk = kaskade(P, rot, 0);
    if (!kk.wellen.length) break;
    var opfer = kk.wellen[0][0]; rot[P.gruppe[opfer]] = Math.floor(R() * N);
  }
  if (kaskade(P, rot, 0).wellen.length) return null;
  L.start = rot;
  return L;
}

/* ───── Bild-Rosette (Bonus) ───── */
function rosetteLevel(n, d) {
  var R = zufall(mische(n, d, 0xb10e));
  var k = Math.min(6, [3, 3, 4, 5][d] + Math.floor(Math.min(3, n / [120, 80, 60, 40][d])) - (R() < 0.3 ? 1 : 0));
  k = Math.max(3, k);
  var s = d === 0 ? 8 : (d === 1 && n < 200 ? 8 : 12);
  var kopplung = [];
  var kz = d === 0 ? 0 : d === 1 ? (n >= 50 ? 1 : 0) : d === 2 ? 1 + (n > 100 ? 1 : 0) : 2 + (n > 150 ? 1 : 0);
  var moegl = []; for (var i = 0; i < k - 1; i++) moegl.push(i);
  mischeListe(moegl, R);
  for (i = 0; i < kz && i < moegl.length; i++) kopplung.push([moegl[i], moegl[i] + 1]);
  var rot = []; for (i = 0; i < k; i++) rot.push(0);
  var zuege = k + Math.floor(R() * k);
  for (i = 0; i < zuege; i++) {
    var r = Math.floor(R() * k), a = 1 + Math.floor(R() * (s - 1));
    rosetteDreh({ k: k, schritte: s, kopplung: kopplung }, rot, r, a);
  }
  if (rot.every(function (x) { return x === 0; })) rosetteDreh({ k: k, schritte: s, kopplung: kopplung }, rot, 0, 1 + Math.floor(R() * (s - 1)));
  /* mindestens die Hälfte der Ringe verdreht */
  for (i = 0; i < k; i++) if (rot[i] === 0 && R() < 0.6) rosetteDreh({ k: k, schritte: s, kopplung: kopplung }, rot, i, 1 + Math.floor(R() * (s - 1)));
  return { art: 'rosette', n: n, d: d, k: k, schritte: s, kopplung: kopplung, start: rot, bild: mische(n, d, 77) };
}
function rosetteDreh(L, rot, i, a) {
  rot[i] = ((rot[i] + a) % L.schritte + L.schritte) % L.schritte;
  L.kopplung.forEach(function (p) { if (p[0] === i) rot[p[1]] = ((rot[p[1]] + a) % L.schritte + L.schritte) % L.schritte; });
}
function rosetteFertig(rot) { return rot.every(function (x) { return x === 0; }); }

/* ───── Level holen (fertig gebaut + gelöst, im Speicher gemerkt) ───── */
var ablage = {};
function level(n, d, tagSeed) {
  n = Math.max(1, Math.floor(n)); d = Math.max(0, Math.min(3, d | 0));
  var key = n + '/' + d + '/' + (tagSeed || 0);
  if (ablage[key]) return ablage[key];
  var info = levelInfo(n, d), L;
  if (info.art === 'rosette' && !tagSeed) { L = rosetteLevel(n, d); L.par = 0; }
  else {
    /* mehrere Versuche, bis eins knifflig genug ist – mit fester Rechen-Obergrenze (Knoten statt Zeit: so kommt auf jedem Gerät dasselbe Level heraus) */
    var bester = null, mindest = mindestZuege(n, d), budget = 26000;
    /* so viele Ringe sollen es ungefähr sein – ein Versuch mit deutlich weniger zählt nicht als „gut genug“ */
    var st = STUFEN[d], erwartet = Math.round(st.max - (st.max - st.start) * Math.exp(-(n - 1) / st.tau));
    var genug = n <= 2 ? 2 : erwartet - (erwartet >= 7 ? 2 : 1);
    for (var v = 0; v < 12 && budget > 0; v++) {
      var K = knotenLevel(n, d, v, tagSeed);
      if (!K) continue;
      var lo = loese(K, K.start.slice(), 0, 3000);
      budget -= lo ? (lo.knoten || 0) + 200 : 1500;
      if (!lo || lo.unloesbar) continue;
      if (info.neu && !hatNeues(K, info.neu.id)) { budget += 100; continue; }   /* das neu vorgestellte Teil muss drin sein */
      var mov = K.ringe.filter(function (r) { return !r.fest; }).length;
      K.par = lo.laenge; K.loesung = lo.zuege;
      var gross = K.ringe.length >= genug;
      if (!bester || (gross && !bester._gross) || (gross === !!bester._gross && K.par > bester.par)) { bester = K; K._gross = gross; }
      if (gross && K.par >= Math.min(mindest, Math.ceil(mov * [0.45, 0.65, 0.8, 0.9][d]))) break;
    }
    L = bester || einfachesLevel(n, d);
  }
  L.info = info;
  var keys = Object.keys(ablage); if (keys.length > 40) delete ablage[keys[0]];
  ablage[key] = L;
  return L;
}
function hatNeues(L, id) {
  if (id === 'klammer') return L.ringe.some(function (r) { return r.klammern && r.klammern.length; });
  if (id === 'stein') return L.ringe.some(function (r) { return r.fest; });
  if (id === 'zwilling') return L.ringe.some(function (r) { return r.anh >= 0; });
  if (id === 'schloss') return L.ringe.some(function (r) { return r.schloss; });
  return true;
}
function mindestZuege(n, d) {
  if (n <= 2) return 1;
  var M = STUFEN[d].max - (STUFEN[d].max - STUFEN[d].start) * Math.exp(-(n - 1) / STUFEN[d].tau);
  return Math.max(1, Math.round(M * [0.45, 0.65, 0.85, 1][d]));
}
/* Notnagel (sollte nie gebraucht werden): zwei Ringe */
function einfachesLevel(n, d) {
  var L = { art: 'knoten', n: n, d: d, seed: -1, gruppen: 2,
    ringe: [{ x: 0, y: 0, r: 1, fest: false, g: 0, gap0: 0.3, klammern: [], anh: -1, mat: 0, schloss: null, schluessel: -1 },
            { x: 1.2, y: 0, r: 1, fest: false, g: 1, gap0: 2.2, klammern: [], anh: -1, mat: 1, schloss: null, schluessel: -1 }],
    links: [] };
  var C = Math.acos(0.6);
  L.links.push({ a: 0, b: 1, pa: [norm(C), norm(-C)], pb: [norm(Math.PI - C), norm(Math.PI + C)], art: 'kreuz' });
  L.start = [3, 9]; var lo = loese(L, L.start.slice(), 0); L.par = lo && lo.laenge || 2; L.loesung = lo && lo.zuege || [];
  return L;
}

/* ───── Sterne ───── */
function sterne(L, zuege, tipps) {
  if (L.art === 'rosette') return 3;
  var p = L.par || 1, s;
  var luft = [[2, 6], [0, 3], [0, 2], [0, 1]][L.d];
  s = zuege <= p + luft[0] ? 3 : zuege <= p + luft[1] ? 2 : 1;
  if (tipps && L.d >= 1) s = Math.min(s, 2);
  return s;
}
function sternGrenzen(L) {
  if (L.art === 'rosette') return null;
  var p = L.par || 1, luft = [[2, 6], [0, 3], [0, 2], [0, 1]][L.d];
  return [p + luft[0], p + luft[1]];
}

/* ───── Rätsel des Tages ───── */
function tagesNummer(datum) {
  var d = datum || new Date();
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}
function tagesLevel(tag, d) {
  var R = zufall(mische(tag, 0x7a6));
  var n = 25 + Math.floor(R() * 260);
  if (n % 10 === 0) n++;
  var L = level(n, Math.max(1, d), tag);
  L.tag = tag;
  return L;
}

RZ.kern = {
  N: N, STEP: STEP, HALB: HALB, LUECKE: LUECKE, MAX_LEVEL: MAX_LEVEL, TAU: TAU,
  STUFEN: STUFEN, NEUES: NEUES, THEMEN: THEMEN, neuAb: neuAb,
  levelInfo: levelInfo, level: level, themaVon: themaVon, themaIndex: themaIndex,
  vorbereiten: function (L) { var P = vorbereiten(L); P._ringe = L.ringe; return P; },
  frei: frei, kaskade: kaskade, gesperrt: gesperrt, kandidaten: kandidaten, aktivePunkte: aktivePunkte,
  gapWinkel: gapWinkel, wabst: wabst, norm: norm, loese: loese,
  rosetteDreh: rosetteDreh, rosetteFertig: rosetteFertig,
  sterne: sterne, sternGrenzen: sternGrenzen, tagesNummer: tagesNummer, tagesLevel: tagesLevel,
  zufall: zufall, mische: mische,
  _knoten: knotenLevel, _anzahl: anzahlRinge, _formen: FORMEN, _suche: suche,   /* nur zum Prüfen */
  _neueLage: function (an) { NEUE_LAGE = !!an; }   /* Reserve: false = alte Kreuzungs-Lage */
};
})();
/* 💍 Ring-Zauber – Teil 2: die 3D-Welt (three.js)
   Ringe als glänzende Röhren (Gold, Silber, Edelstein-Emaille, Perlmutt) auf einem Samt-Tablett mit Metallrahmen,
   darunter ein Tisch je Welt (Holz, Marmor, Leinen, Sand …) mit Deko drumherum. Meist berühren sich zwei Ringe
   und eine goldene Spange mit Brillant hält sie dort zusammen (springt auf, wenn einer davonfliegt).
   Ältere Kreuzungs-Level: kreuzen sich zwei Ringe, hebt sich einer über den anderen.
   Gemalt wird nur, wenn sich etwas bewegt (Akku). */
(function () {
'use strict';
var RZ = window.RingZauber = window.RingZauber || {};
var T, K, TAU = Math.PI * 2;
var TR = 0.15;               /* Röhren-Radius der Ringe (dick und griffig) */
/* An einer Kreuzung hebt sich der obere Ring etwas, der untere drückt sich ins Samtkissen – zusammen ist genug Platz */
var HUB_O = TR * 1.25, HUB_U = TR * 1.05;
var PLATEAU = TR * 1.6, FALL = TR * 2.6;
var NEIG = 0.36, NEIG_TAN = Math.tan(NEIG);   /* Kamera blickt leicht schräg; Höhen werden ausgeglichen, damit Ringe von vorn rund bleiben */
var SEG = 136, RAD = 12;

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function aus(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
function inaus(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function wabst(a, b) { var d = ((a - b) % TAU + TAU) % TAU; return d > Math.PI ? TAU - d : d; }

/* ───── Metalle und Edelsteine ─────
   Metalle mit echten (linearen) Metallfarben: so bleibt Gold auch im Licht goldig und wird nicht orange.
   Edelstein-Ringe sind wie polierter Stein: kein Metall, spiegelglatt, kräftige Farbe, starke Spiegelung. */
var STOFFE = {
  gold: { c: '#f6c453', lin: [1.0, 0.74, 0.3], m: 1, r: 0.2, env: 1.35 },
  rose: { c: '#f2a385', lin: [1.0, 0.6, 0.48], m: 1, r: 0.22, env: 1.35 },
  silber: { c: '#e6ebf0', lin: [0.93, 0.94, 0.96], m: 1, r: 0.15, env: 1.3 },
  platin: { c: '#cdd5de', lin: [0.78, 0.8, 0.84], m: 1, r: 0.12, env: 1.3 },
  rubin: { c: '#d0123a', m: 0, r: 0.05, cc: 1, ior: 1.77, env: 2.2 },
  smaragd: { c: '#0f9c57', m: 0, r: 0.05, cc: 1, ior: 1.58, env: 2.2 },
  saphir: { c: '#2153d8', m: 0, r: 0.05, cc: 1, ior: 1.77, env: 2.2 },
  amethyst: { c: '#8b3fd8', m: 0, r: 0.05, cc: 1, ior: 1.54, env: 2.2 },
  tuerkis: { c: '#18b4ad', m: 0, r: 0.12, cc: 1, ior: 1.6, env: 1.9 },
  bernstein: { c: '#f2950f', m: 0, r: 0.06, cc: 1, ior: 1.54, env: 2.1 },
  perle: { c: '#f8f1e7', lin: [0.95, 0.92, 0.88], m: 0, r: 0.25, cc: 0.6, ccr: 0.2, iri: 1, env: 1.2 }
};
RZ.STOFFE = STOFFE;
function stoff(name, extra) {
  var s = STOFFE[name] || STOFFE.gold;
  var o = { color: s.lin ? new T.Color(s.lin[0], s.lin[1], s.lin[2]) : new T.Color(s.c), metalness: s.m, roughness: s.r, envMapIntensity: s.env || 1 };
  if (s.cc) { o.clearcoat = s.cc; o.clearcoatRoughness = s.ccr != null ? s.ccr : 0.03; }
  if (s.ior) { o.ior = s.ior; o.specularIntensity = 1; }
  if (s.iri) { o.iridescence = 0.6; o.iridescenceIOR = 1.3; o.iridescenceThicknessRange = [200, 400]; o.sheen = 1; o.sheenColor = new T.Color(0.9, 0.75, 0.8); }
  for (var k in (extra || {})) o[k] = extra[k];
  return new T.MeshPhysicalMaterial(o);
}

/* ───── gemalte Texturen (alles selbst gerechnet, nahtlos kachelbar) ───── */
function fbm(R, n, okt, start) {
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
function hexRgb(h) { var n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function malTextur(n, fn) {
  var c = document.createElement('canvas'); c.width = c.height = n;
  var g = c.getContext('2d', { willReadFrequently: true }), img = g.createImageData(n, n), d = img.data;
  for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var f = fn(x, y), i = (y * n + x) * 4; d[i] = f[0]; d[i + 1] = f[1]; d[i + 2] = f[2]; d[i + 3] = 255; }
  g.putImageData(img, 0, 0);
  var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function tischTextur(art, f, seed) {
  var R = K.zufall(seed || 7), n = 256, A = hexRgb(f[0]), B = hexRgb(f[1]);
  var no = fbm(R, n, 5, 4), fein = fbm(R, n, 3, 32);
  if (art === 'holz' || art === 'eiche') {
    return malTextur(n, function (x, y) {
      var v = no[y * n + x], ring = (y / n * 7 + v * 2.4) % 1, s = Math.pow(Math.abs(Math.sin(ring * Math.PI)), 0.6);
      var c = mix(B, A, 0.35 + s * 0.55 + (fein[y * n + x] - 0.5) * 0.25);
      return c;
    });
  }
  if (art === 'leinen') {
    return malTextur(n, function (x, y) {
      var w = (Math.sin(x * 1.6) * 0.5 + 0.5) * (Math.sin(y * 1.6) * 0.5 + 0.5), v = fein[y * n + x];
      return mix(B, A, 0.55 + w * 0.25 + (v - 0.5) * 0.35 + (no[y * n + x] - 0.5) * 0.2);
    });
  }
  if (art === 'sand' || art === 'schiefer' || art === 'terrakotta') {
    return malTextur(n, function (x, y) {
      var v = no[y * n + x], f2 = fein[y * n + x], k = R() < 0.03 ? 0.25 : 0;
      return mix(B, A, clamp(0.35 + v * 0.5 + (f2 - 0.5) * 0.4 - k, 0, 1));
    });
  }
  /* Marmor (auch Eis, Grünmarmor, Amethyst): weiche Adern */
  return malTextur(n, function (x, y) {
    var v = no[y * n + x], ad = Math.abs(Math.sin((x / n * 2 + y / n * 3) * Math.PI * 2 + v * 9));
    var vein = Math.pow(1 - ad, 14) * 0.85 + Math.pow(1 - Math.abs(Math.sin((x / n * 5 - y / n * 2) * Math.PI * 2 + v * 14)), 30) * 0.4;
    return mix(A, B, clamp(v * 0.35 + vein * 0.7 + (fein[y * n + x] - 0.5) * 0.12, 0, 1));
  });
}
function samtTextur(farbe) {
  var R = K.zufall(31), n = 128, no = fbm(R, n, 4, 8), A = hexRgb(farbe);
  return malTextur(n, function (x, y) { var v = 0.86 + (no[y * n + x] - 0.5) * 0.3 + (R() - 0.5) * 0.06; return [A[0] * v, A[1] * v, A[2] * v]; });
}
/* Steinringe: grauer Granit mit Sprenkeln – deutlich anders als Perlmutt und Metall */
function marmorRingTextur() {
  var R = K.zufall(91), n = 128, no = fbm(R, n, 4, 8);
  return malTextur(n, function (x, y) {
    var v = no[y * n + x], k = R(), g = 112 + v * 46;
    if (k < 0.08) g -= 55; else if (k < 0.13) g += 70;
    return [g - 4, g, g + 6];
  });
}

/* ───── Formen: Anhänger, Klammer, Schloss, Schlüssel, Edelstein ───── */
function herzForm(s) {
  var p = new T.Shape(); p.moveTo(0, -s * 0.9);
  p.bezierCurveTo(s * 1.2, -s * 0.1, s * 0.9, s * 0.95, 0, s * 0.45);
  p.bezierCurveTo(-s * 0.9, s * 0.95, -s * 1.2, -s * 0.1, 0, -s * 0.9); return p;
}
function sternForm(s) {
  var p = new T.Shape(); for (var i = 0; i < 10; i++) { var a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.45 : s; if (!i) p.moveTo(Math.cos(a) * r, Math.sin(a) * r); else p.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  p.closePath(); return p;
}
function mondForm(s) {
  var p = new T.Shape(); p.absarc(0, 0, s, Math.PI * 0.35, Math.PI * 1.65, false);
  p.absarc(s * 0.42, 0, s * 0.78, Math.PI * 1.55, Math.PI * 0.45, true); return p;
}
function kleeForm(s) {
  var p = new T.Shape(), r = s * 0.48;
  p.absarc(0, s * 0.42, r, 0, TAU, false);
  var h1 = new T.Shape(); h1.absarc(-s * 0.42, -s * 0.2, r, 0, TAU, false);
  var h2 = new T.Shape(); h2.absarc(s * 0.42, -s * 0.2, r, 0, TAU, false);
  return [p, h1, h2];
}
var ANH_FORMEN = [herzForm, sternForm, mondForm, kleeForm];
var ANH_FARBEN = ['#ff4f7a', '#ffd23f', '#9fd4ff', '#5fd47a'];

function rundRechteck(w, h, r) {
  var s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}

/* ───── Funkeln (Teilchen) ───── */
function Funken(welt, max) {
  this.max = max; this.n = 0;
  var g = this.geo = new T.BufferGeometry();
  this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3); this.gr = new Float32Array(max); this.al = new Float32Array(max);
  g.setAttribute('position', new T.BufferAttribute(this.pos, 3)); g.setAttribute('farbe', new T.BufferAttribute(this.col, 3));
  g.setAttribute('groesse', new T.BufferAttribute(this.gr, 1)); g.setAttribute('alpha', new T.BufferAttribute(this.al, 1));
  this.mat = new T.ShaderMaterial({
    uniforms: { massstab: { value: 300 } },
    vertexShader: 'attribute vec3 farbe;attribute float groesse;attribute float alpha;varying vec3 vF;varying float vA;uniform float massstab;' +
      'void main(){vF=farbe;vA=alpha;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=groesse*massstab/-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'varying vec3 vF;varying float vA;void main(){vec2 p=gl_PointCoord-0.5;float d=length(p);' +
      'float kern=smoothstep(0.5,0.0,d);float kreuz=max(0.0,1.0-abs(p.x)*9.0)*max(0.0,1.0-abs(p.y)*1.6)+max(0.0,1.0-abs(p.y)*9.0)*max(0.0,1.0-abs(p.x)*1.6);' +
      'float a=(kern*kern*0.9+kreuz*0.55)*vA;if(a<0.01)discard;gl_FragColor=vec4(vF*(0.6+kern*0.8),a);}',
    transparent: true, depthWrite: false, blending: T.AdditiveBlending
  });
  this.pts = new T.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 10;
  this.teile = [];
  welt.szene.add(this.pts);
}
Funken.prototype.dazu = function (x, y, z, vx, vy, vz, farbe, gr, leben, schwer) {
  if (this.teile.length >= this.max) this.teile.shift();
  var c = farbe instanceof T.Color ? farbe : new T.Color(farbe);
  this.teile.push({ x: x, y: y, z: z, vx: vx, vy: vy, vz: vz, r: c.r, g: c.g, b: c.b, gr: gr, t: 0, l: leben, sw: schwer == null ? 2.2 : schwer });
};
Funken.prototype.schritt = function (dt) {
  var a = this.teile, k = 0;
  for (var i = 0; i < a.length; i++) {
    var p = a[i]; p.t += dt; if (p.t >= p.l) continue;
    p.vy -= p.sw * dt; p.vx *= 0.985; p.vz *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (p.y < 0.02 && p.vy < 0) { p.y = 0.02; p.vy *= -0.35; }
    a[k++] = p;
  }
  a.length = k;
  for (i = 0; i < k; i++) {
    p = a[i]; var f = p.t / p.l, j = i * 3;
    this.pos[j] = p.x; this.pos[j + 1] = p.y; this.pos[j + 2] = p.z;
    this.col[j] = p.r; this.col[j + 1] = p.g; this.col[j + 2] = p.b;
    this.gr[i] = p.gr * (f < 0.15 ? f / 0.15 : 1 - (f - 0.15) * 0.6); this.al[i] = f < 0.1 ? f * 10 : 1 - Math.pow((f - 0.1) / 0.9, 1.6);
  }
  this.geo.setDrawRange(0, k);
  ['position', 'farbe', 'groesse', 'alpha'].forEach(function (n) { this.geo.attributes[n].needsUpdate = true; }, this);
  return k > 0;
};

/* ───── ein Ring ───── */
function Ring(welt, def, i, lage) {
  this.w = welt; this.def = def; this.i = i;
  /* Bei Spangen-Leveln berühren sich die Ringe genau: die Röhre liegt darum um ihre Dicke nach innen versetzt */
  this.cx = lage.x; this.cy = lage.y; this.r = def.r - (lage.spange ? TR * 1.04 : 0); this.dreh = lage.dreh;
  this.bumps = [];
  this.gap = 0; this.lift = 0;
  this.weg = false;
  var g = this.gruppe = new T.Group(); g.position.set(this.cx, 0, -this.cy); welt.ringG.add(g);
  var mat;
  if (def.fest) mat = new T.MeshPhysicalMaterial({ color: 0xffffff, map: welt.marmorTex, roughness: 0.62, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.45 });
  else mat = stoff(welt.thema.ringe[(def.mat + 6) % 6], def.krone ? { color: new T.Color('#ffd24a'), roughness: 0.12 } : null);
  mat.emissive = new T.Color(0x000000);
  this.mat = mat;
  /* Röhre: Punkte/Flächen einmal anlegen, danach nur noch verschieben */
  var S = def.fest ? SEG + 8 : SEG, n = (S + 1) * (RAD + 1);
  this.S = S;
  var geo = this.geo = new T.BufferGeometry();
  this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3);
  var idx = [];
  for (var j = 0; j < S; j++) for (var k = 0; k < RAD; k++) {
    var a = j * (RAD + 1) + k, b = (j + 1) * (RAD + 1) + k;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  geo.setIndex(idx);
  geo.setAttribute('position', new T.BufferAttribute(this.pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(this.nor, 3));
  var uv = new Float32Array(n * 2);
  for (j = 0; j <= S; j++) for (k = 0; k <= RAD; k++) { uv[(j * (RAD + 1) + k) * 2] = j / S * 6; uv[(j * (RAD + 1) + k) * 2 + 1] = k / RAD; }
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 0, 0), this.r + 0.6);
  var mesh = this.mesh = new T.Mesh(geo, mat); mesh.castShadow = true; mesh.receiveShadow = true;
  g.add(mesh);
  /* Perlen an den Enden der Lücke */
  if (!def.fest) {
    this.perlen = [0, 1].map(function () {
      var p = new T.Mesh(welt.geoPerle, welt.matPerle); p.castShadow = true; g.add(p); return p;
    });
  }
  /* Klammern (fest am Tablett, drehen nicht mit) */
  this.klammern = (def.klammern || []).map(function (w0) {
    var w = w0 + lage.dreh, k = new T.Group();
    var bogen = new T.Mesh(welt.geoKlammer, welt.matRahmen); bogen.castShadow = true; k.add(bogen);
    [-1, 1].forEach(function (s) { var n = new T.Mesh(welt.geoNiete, welt.matRahmen); n.position.set(s * TR * 2.2, 0.012, 0); k.add(n); });
    k.position.set(this.cx + Math.cos(w) * this.r, 0, -(this.cy + Math.sin(w) * this.r));
    k.rotation.y = w;
    welt.ringG.add(k);
    return { g: k, w: w };
  }, this);
  /* Anhänger (Zwillinge) */
  if (def.anh >= 0) {
    var fo = ANH_FORMEN[def.anh % 4](0.2), geoA = welt.anhGeo[def.anh % 4];
    if (!geoA) {
      geoA = welt.anhGeo[def.anh % 4] = new T.ExtrudeGeometry(fo, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.016, bevelSegments: 3, curveSegments: 12 });
      geoA.rotateX(-Math.PI / 2); geoA.translate(0, 0.02, 0);
    }
    var am = new T.MeshPhysicalMaterial({ color: new T.Color(ANH_FARBEN[def.anh % 4]), metalness: 0.35, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 });
    this.anh = new T.Mesh(geoA, am); this.anh.castShadow = true; g.add(this.anh);
  }
  /* Schlüssel (dreht mit) */
  if (def.schluessel >= 0) { this.schluessel = welt.schluesselMesh(); g.add(this.schluessel); }
  /* Krone: großer Edelstein gegenüber der Lücke */
  if (def.krone) { this.krone = new T.Mesh(welt.geoStein, welt.matDiamant); this.krone.scale.setScalar(1.9); this.krone.castShadow = true; g.add(this.krone); }
}
Ring.prototype.bauen = function () {
  var pos = this.pos, nor = this.nor, S = this.S, r = this.r, cs = this.w.kreisCos, sn = this.w.kreisSin;
  var fest = this.def.fest, luecke = fest ? 0 : K.LUECKE, th0 = this.gap + luecke / 2, arc = TAU - luecke;
  var bumps = this.bumps, lift = this.lift, q = 0;
  for (var j = 0; j <= S; j++) {
    var th = th0 + arc * j / S, c = Math.cos(th), s = Math.sin(th);
    var h = TR + lift;
    for (var b = 0; b < bumps.length; b++) {
      var bu = bumps[b]; if (bu.gew <= 0) continue;
      var sa = wabst(th, bu.w) * r;
      if (sa > PLATEAU + FALL * 3) continue;
      h += (bu.s > 0 ? HUB_O : -HUB_U) * bu.gew * (sa < PLATEAU ? 1 : Math.exp(-((sa - PLATEAU) / FALL) * ((sa - PLATEAU) / FALL)));
    }
    var px = r * c, pz = -r * s + (h - TR) * NEIG_TAN, tr = fest ? TR * 1.12 : TR;
    for (var k = 0; k <= RAD; k++) {
      var nx = cs[k] * c, ny = sn[k], nz = -cs[k] * s;
      pos[q] = px + tr * nx; pos[q + 1] = h + tr * ny; pos[q + 2] = pz + tr * nz;
      nor[q] = nx; nor[q + 1] = ny; nor[q + 2] = nz; q += 3;
    }
    if (!fest && (j === 0 || j === S)) { var pe = this.perlen[j ? 1 : 0]; pe.position.set(px, h, pz); }
  }
  this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true;
  var gg = this.gap + Math.PI;
  /* Anhänger und Schlüssel liegen innen im Ring und drehen mit */
  if (this.anh) { this.anh.position.set(Math.cos(gg) * (r - 0.38), 0.004 + lift, -Math.sin(gg) * (r - 0.38)); this.anh.rotation.y = gg - Math.PI / 2; }
  if (this.schluessel) { var gk = this.gap + Math.PI * 0.6; this.schluessel.position.set(Math.cos(gk) * (r - 0.36), 0.03 + lift, -Math.sin(gk) * (r - 0.36)); this.schluessel.rotation.y = gk + Math.PI / 2; }
  if (this.krone) { this.krone.position.set(Math.cos(gg) * r, TR * 2.2 + lift, -Math.sin(gg) * r); }
};
Ring.prototype.weg_ = function () {
  this.w.ringG.remove(this.gruppe);
  this.klammern.forEach(function (k) { this.w.ringG.remove(k.g); }, this);
  this.geo.dispose(); this.mat.dispose();
  if (this.anh) this.anh.material.dispose();
};

/* ================= Die Welt ================= */
function Welt(huelle, opt) {
  T = window.THREE; K = RZ.kern;
  opt = opt || {};
  var W = this;
  this.huelle = huelle;
  this.handy = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || Math.min(screen.width, screen.height) < 600;
  var r = this.r = new T.WebGLRenderer({ antialias: true, powerPreference: this.handy ? 'default' : 'high-performance' });
  if (window.SpielBilder) SpielBilder.drei(T, r, (function (w) { return function () { if (!w.tot) w.male(); }; })(this));   // nach einem Handy-Ausfall: Licht und Spiegelungen neu
  r.setPixelRatio(Math.min(this.handy ? 1.75 : 2, window.devicePixelRatio || 1));
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.05;
  r.domElement.className = 'rz-3d';
  huelle.appendChild(r.domElement);
  this.raender = { oben: 80, unten: 120, seite: 10 };

  var sz = this.szene = new T.Scene();
  this.cam = new T.PerspectiveCamera(30, 1, 0.1, 200);
  this.kreisCos = []; this.kreisSin = [];
  for (var k = 0; k <= RAD; k++) { this.kreisCos.push(Math.cos(k / RAD * TAU)); this.kreisSin.push(Math.sin(k / RAD * TAU)); }

  /* Spiegelungen: helles Studio mit Lichtflächen – daran glänzt das Gold */
  var es = new T.Scene(), kup = new T.Mesh(new T.SphereGeometry(10, 32, 16), new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true }));
  var kp = kup.geometry.attributes.position, kc = new Float32Array(kp.count * 3);
  for (k = 0; k < kp.count; k++) { var hy = kp.getY(k) / 10, c = hy > 0 ? 0.42 + hy * 0.5 : 0.12 + (hy + 1) * 0.16; kc[k * 3] = c * 1.04; kc[k * 3 + 1] = c; kc[k * 3 + 2] = c * 0.94; }
  kup.geometry.setAttribute('color', new T.BufferAttribute(kc, 3)); es.add(kup);
  [[5, 6, 3, 6, 2.2, 1.6], [-6, 5, 1, 4, 3, 1.2], [0, 9, -2, 8, 2, 2.0], [2, 2, 8, 3, 1.2, 1.0], [-3, 3, -7, 5, 1.5, 0.8]].forEach(function (p) {
    var m = new T.Mesh(new T.PlaneGeometry(p[3], p[4]), new T.MeshBasicMaterial({ color: new T.Color(p[5], p[5] * 0.97, p[5] * 0.92), side: T.DoubleSide }));
    m.position.set(p[0], p[1], p[2]); m.lookAt(0, 0, 0); es.add(m);
  });
  /* ein winziger, sehr heller Punkt: gibt jedem Ring seinen Funkel-Glanzpunkt */
  var glanz = new T.Mesh(new T.SphereGeometry(0.35, 12, 8), new T.MeshBasicMaterial({ color: new T.Color(26, 25, 23) }));
  glanz.position.set(-4, 8, 5); es.add(glanz);
  var pm = new T.PMREMGenerator(r);
  this.umgebung = pm.fromScene(es, 0.025).texture; pm.dispose();
  sz.environment = this.umgebung; sz.environmentIntensity = 0.95;

  /* Licht: warmes Hauptlicht mit weichen Schatten, kühles Gegenlicht */
  this.hemi = new T.HemisphereLight(0xfff4e6, 0x3a2a22, 0.7); sz.add(this.hemi);
  var so = this.sonne = new T.DirectionalLight(0xfff1dc, 2.1);
  so.castShadow = true; var sk = this.handy ? 1024 : 2048; so.shadow.mapSize.set(sk, sk);
  so.shadow.bias = -0.0004; so.shadow.normalBias = 0.02; so.shadow.radius = 4;
  sz.add(so); sz.add(so.target);
  this.gegen = new T.DirectionalLight(0xcfe0ff, 0.55); sz.add(this.gegen);

  /* gemeinsame Teile */
  this.geoPerle = new T.SphereGeometry(TR * 1.32, 20, 14);
  this.matPerle = stoff('perle');
  this.geoKlammer = new T.TorusGeometry(TR * 2.2, TR * 0.55, 12, 24, Math.PI);
  this.geoNiete = new T.SphereGeometry(TR * 0.7, 14, 10);
  this.geoOese = new T.TorusGeometry(0.025, 0.008, 6, 14);
  /* Brillant-Schliff: Tafel oben, Krone, Rundiste, spitzer Unterteil */
  var s0 = TR * 0.9, prof = [[0.001, -0.62], [1, 0], [1, 0.08], [0.64, 0.38], [0.001, 0.38]].map(function (p) { return new T.Vector2(p[0] * s0, p[1] * s0); });
  this.geoStein = new T.LatheGeometry(prof, 10);
  this.geoStein = this.geoStein.toNonIndexed(); this.geoStein.computeVertexNormals();
  this.matDiamant = new T.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.02, ior: 2.4, specularIntensity: 1, envMapIntensity: 2.6, clearcoat: 1, iridescence: 1, iridescenceIOR: 2.0, flatShading: true });
  this.anhGeo = [];
  this.marmorTex = marmorRingTextur(); this.marmorTex.repeat.set(3, 1);

  this.tischG = new T.Group(); sz.add(this.tischG);
  this.ringG = new T.Group(); sz.add(this.ringG);
  this.fxG = new T.Group(); sz.add(this.fxG);
  this.funken = new Funken(this, this.handy ? 500 : 900);
  this.ringe = []; this.anims = []; this.weich = []; this.laeuft = false; this.letzt = 0; this.halt = 0;
  this.ray = new T.Raycaster(); this.ebene = new T.Plane(new T.Vector3(0, 1, 0), -TR); this.tmpV = new T.Vector3(); this.tmpV2 = new T.Vector2();
  this.gr = { w: 1, h: 1 };
  this.groesse();
  void W;
}
RZ.Welt = Welt;

Welt.prototype.groesse = function () {
  var w = Math.max(1, this.huelle.clientWidth), h = Math.max(1, this.huelle.clientHeight);
  if (w === this.gr.w && h === this.gr.h) return false;
  this.gr = { w: w, h: h };
  this.r.setSize(w, h, false);
  this.r.domElement.style.width = w + 'px'; this.r.domElement.style.height = h + 'px';
  this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  this.funken.mat.uniforms.massstab.value = h * Math.min(2, window.devicePixelRatio || 1) * 0.55;
  return true;
};

/* ───── Welt-Aussehen (Tisch, Tablett, Rahmen, Deko) ───── */
Welt.prototype.setzeThema = function (th) {
  if (this.thema && this.thema.id === th.id) return;
  this.thema = th;
  this.dekoWeg();
  var tg = this.tischG; while (tg.children.length) { var o = tg.children.pop(); if (o.geometry) o.geometry.dispose(); }
  if (this.tischMat) { if (this.tischMat.map) this.tischMat.map.dispose(); this.tischMat.dispose(); }
  if (this.samtMat) { if (this.samtMat.map) this.samtMat.map.dispose(); this.samtMat.dispose(); }
  var tex = tischTextur(th.tisch, th.tischF, th.id.length * 13 + 5); tex.repeat.set(7, 7);
  var glanz = /marmor|eis|amethyst/.test(th.tisch);
  this.tischMat = new T.MeshPhysicalMaterial({ map: tex, roughness: glanz ? 0.28 : 0.75, metalness: 0, clearcoat: glanz ? 0.6 : 0.1, clearcoatRoughness: 0.2 });
  var tisch = new T.Mesh(new T.PlaneGeometry(70, 70), this.tischMat); tisch.rotation.x = -Math.PI / 2; tisch.position.y = -0.17; tisch.receiveShadow = true; tg.add(tisch);
  this.samtMat = new T.MeshPhysicalMaterial({ map: samtTextur(th.tablett), roughness: 0.92, metalness: 0, sheen: 1, sheenRoughness: 0.45, sheenColor: new T.Color(th.tablett).lerp(new T.Color('#ffffff'), 0.45) });
  this.samtMat.map.repeat.set(3, 3);
  this.matRahmen = stoff(th.rahmen === 'rose' ? 'rose' : th.rahmen === 'silber' ? 'silber' : 'gold', { roughness: 0.18 });
  this.r.setClearColor(new T.Color(th.bg[1]));
  this.hemi.groundColor = new T.Color(th.tischF[1]);
  this.r.toneMappingExposure = th.hell ? 0.98 : 1.1;
  this.tablettKey = '';
};
/* Tablett passend zum Level */
Welt.prototype.tablett = function (b) {
  var key = b.w.toFixed(2) + 'x' + b.h.toFixed(2) + this.thema.id;
  if (this.tablettKey === key) return;
  this.tablettKey = key;
  var tg = this.tischG;
  if (this.tablettG) { tg.remove(this.tablettG); this.tablettG.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); }
  var g = this.tablettG = new T.Group(); tg.add(g);
  var platte = new T.ExtrudeGeometry(rundRechteck(b.w, b.h, 0.42), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 10 });
  platte.rotateX(-Math.PI / 2); platte.translate(0, -0.15, 0);
  /* Samt-Textur über die ganze Fläche */
  var pu = platte.attributes.uv, pp = platte.attributes.position;
  for (var i = 0; i < pu.count; i++) pu.setXY(i, pp.getX(i) / 2.2, pp.getZ(i) / 2.2);
  var pl = new T.Mesh(platte, this.samtMat); pl.receiveShadow = true; g.add(pl);
  var aussen = rundRechteck(b.w + 0.34, b.h + 0.34, 0.56), loch = rundRechteck(b.w - 0.02, b.h - 0.02, 0.41);
  aussen.holes.push(loch);
  var rahmen = new T.ExtrudeGeometry(aussen, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 4, curveSegments: 12 });
  rahmen.rotateX(-Math.PI / 2); rahmen.translate(0, -0.17, 0);
  var rm = new T.Mesh(rahmen, this.matRahmen); rm.castShadow = true; rm.receiveShadow = true; g.add(rm);
  /* die Deko rund ums Tablett kommt nach dem Einpassen der Kamera (dekoBauen) – dann weiß man, wo Platz ist */
  this.dekoKey = '';
  /* Schatten-Licht passend */
  var so = this.sonne, gr = Math.max(b.w, b.h) / 2 + 1.5;
  so.position.set(-gr * 0.9, gr * 2.6, gr * 1.1); so.target.position.set(0, 0, 0);
  var sc = so.shadow.camera; sc.left = -gr * 1.2; sc.right = gr * 1.2; sc.top = gr * 1.2; sc.bottom = -gr * 1.2; sc.near = 0.5; sc.far = gr * 6; sc.updateProjectionMatrix();
  this.gegen.position.set(gr * 1.5, gr * 1.2, -gr);
};
/* ───── Deko auf dem Tisch: liebevolle Kleinigkeiten je Welt – nur dort, wo man sie auch sieht ───── */
var DEKO_SORTEN = {
  samt: ['schatulle', 'kette', 'perlen', 'herz', 'stein', 'kette', 'perlen'],
  marmor: ['stein', 'muenzen', 'goldkette', 'stein', 'perlen', 'muenzen'],
  rosen: ['rose', 'blueten', 'rose', 'kette', 'blueten', 'rose'],
  meer: ['muschel', 'seestern', 'perlen', 'muschel', 'kette', 'seestern'],
  nacht: ['stern', 'mond', 'stern', 'kristall', 'stern', 'perlen'],
  herbst: ['blatt', 'eichel', 'blatt', 'kastanie', 'blatt', 'eichel'],
  winter: ['flocke', 'kugel', 'flocke', 'kristall', 'kugel', 'flocke'],
  orient: ['muenzen', 'stein', 'goldkette', 'stein', 'muenzen', 'perlen'],
  grotte: ['kristall', 'kristall', 'stein', 'kristall', 'perlen'],
  abend: ['kerze', 'blueten', 'rose', 'kerze', 'blueten', 'herz']
};
/* wie viel Platz ein Stück braucht (Halbmesser in Tisch-Einheiten, ein Ring hat etwa 0,95) */
var DEKO_PLATZ = { schatulle: 0.4, kette: 0.5, goldkette: 0.46, perlen: 0.24, herz: 0.24, stein: 0.26, muenzen: 0.28, rose: 0.3, blueten: 0.32,
  muschel: 0.3, seestern: 0.28, stern: 0.26, mond: 0.26, kristall: 0.28, blatt: 0.3, eichel: 0.2, kastanie: 0.2, flocke: 0.26, kugel: 0.2, kerze: 0.3 };
var DEKO_FARBEN = {
  rosen: { rose: ['#c8102e', '#ff7aa0', '#fff1ea', '#e0577e'], blatt: ['#ff8fae', '#ffb3c6', '#e0577e', '#fff0f4'] },
  abend: { rose: ['#ff8a5a', '#c8102e', '#ffb3a0', '#e0577e'], blatt: ['#ff9a6a', '#ffc29a', '#e0577e', '#ffd8b0'] },
  herbst: { blatt: ['#e8742a', '#c9461e', '#f2b33d', '#a8501a'] },
  nacht: { kristall: ['#9fb8ff', '#c7d4ff'] }, winter: { kristall: ['#d8f0ff', '#a8d8ff'], kugel: ['#2f62d0', '#c4ccd8', '#8b4fd8', '#c8102e'] },
  grotte: { kristall: ['#b57aff', '#e0b8ff', '#8a4ae0'] }
};
function blattForm(l, w) {
  var p = new T.Shape(); p.moveTo(0, -l / 2);
  p.quadraticCurveTo(w, -l * 0.12, 0, l / 2); p.quadraticCurveTo(-w, -l * 0.12, 0, -l / 2); return p;
}
function weichTextur(innen, aussen) {
  var c = document.createElement('canvas'); c.width = c.height = 64;
  var x = c.getContext('2d', { willReadFrequently: true }), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, innen); gr.addColorStop(1, aussen); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
Welt.prototype.dekoWeg = function () {
  if (!this.dekoG) return;
  var bleibt = [this.geoPerle, this.geoStein, this.geoSchatten];
  this.dekoG.traverse(function (o) { if (o.geometry && bleibt.indexOf(o.geometry) < 0) o.geometry.dispose(); });
  if (this.dekoG.parent) this.dekoG.parent.remove(this.dekoG);
  (this.dekoMats || []).forEach(function (m) { m.dispose(); });
  this.dekoG = null; this.dekoMats = []; this.dekoKey = '';
};
Welt.prototype.dekoBauen = function () {
  var b = this.brett, th = this.thema, cam = this.cam; if (!b || !th) return;
  var W = this.gr.w, H = this.gr.h, ra = this.raender, self = this;
  /* sichtbare Tischfläche: die Ecken des Bildschirms (ohne die Knopfleisten) auf den Tisch werfen */
  var oben = 1 - 2 * 6 / H, unten = -1 + 2 * (ra.unten * 0.75) / H, seite = 1 - 2 * 4 / W;
  var ebene = new T.Plane(new T.Vector3(0, 1, 0), 0.17), poly = [];
  [[-seite, oben], [seite, oben], [seite, unten], [-seite, unten]].forEach(function (c) {
    self.ray.setFromCamera(new T.Vector2(c[0], c[1]), cam);
    var p = self.ray.ray.intersectPlane(ebene, new T.Vector3()); if (p) poly.push([p.x, p.z]);
  });
  if (poly.length < 4) return;
  var key = th.id + '|' + b.w.toFixed(2) + 'x' + b.h.toFixed(2) + '|' + poly.map(function (p) { return Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2); }).join(';');
  if (key === this.dekoKey) return;
  this.dekoWeg(); this.dekoKey = key;
  if (!this.geoSchatten) {
    this.geoSchatten = new T.PlaneGeometry(1, 1); this.geoSchatten.rotateX(-Math.PI / 2);
    this.matSchatten = new T.MeshBasicMaterial({ map: weichTextur('rgba(0,0,0,0.55)', 'rgba(0,0,0,0)'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.glanzTex = weichTextur('rgba(255,236,190,1)', 'rgba(255,170,60,0)');
  }
  this.matSchatten.opacity = th.hell ? 0.55 : 0.85;
  var g = this.dekoG = new T.Group(); this.tischG.add(g);
  this.dekoMats = [];
  /* Abstand zum Rand der sichtbaren Fläche (positiv = drin) */
  function rand(x, z) {
    var m = 1e9;
    for (var i = 0; i < 4; i++) {
      var a = poly[i], c = poly[(i + 1) % 4], ex = c[0] - a[0], ez = c[1] - a[1], l = Math.hypot(ex, ez) || 1;
      m = Math.min(m, ((z - a[1]) * ex - (x - a[0]) * ez) / l);
    }
    return m;
  }
  var vz = rand(0, 0) < 0 ? -1 : 1;
  var minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9, flaeche = 0;
  poly.forEach(function (p, i) { var q = poly[(i + 1) % 4]; minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minZ = Math.min(minZ, p[1]); maxZ = Math.max(maxZ, p[1]); flaeche += p[0] * q[1] - q[0] * p[1]; });
  flaeche = Math.abs(flaeche) / 2;
  var sk = Math.max(1, Math.min(1.9, (this.camAbstand || 14) / 15));
  var frei = Math.max(0, flaeche - (b.w + 0.7) * (b.h + 0.7));
  var ziel = Math.max(2, Math.min(16, Math.round(frei / (2.2 * sk * sk))));
  var sorten = DEKO_SORTEN[th.id] || DEKO_SORTEN.samt;
  var R = K.zufall(th.id.length * 97 + Math.round(b.w * 10) * 7 + Math.round(b.h * 10));
  var gesetzt = [];
  for (var v = 0; v < 900 && gesetzt.length < ziel; v++) {
    var art = sorten[(gesetzt.length + Math.floor(v / 70)) % sorten.length], fp = (DEKO_PLATZ[art] || 0.3) * sk;
    var x = minX + R() * (maxX - minX), z = minZ + R() * (maxZ - minZ);
    if (rand(x, z) * vz < fp * 0.85) continue;
    if (Math.abs(x) < b.w / 2 + 0.22 + fp && Math.abs(z) < b.h / 2 + 0.22 + fp) continue;
    /* nicht hinter die Überschrift oben in der Mitte (Level, Welt, Sterne-Ziel) */
    var sp = new T.Vector3(x, -0.17, z).project(cam), sx = (sp.x + 1) / 2 * W, sy = (1 - sp.y) / 2 * H;
    if (sy < ra.oben + 24 && Math.abs(sx - W / 2) < Math.min(W * 0.36, 170)) continue;
    var ok = true;
    for (var j = 0; j < gesetzt.length; j++) { var q = gesetzt[j]; if (Math.hypot(q.x - x, q.z - z) < q.fp + fp + 0.16 * sk) { ok = false; break; } }
    if (ok) gesetzt.push({ x: x, z: z, fp: fp, art: art });
  }
  gesetzt.forEach(function (q, i) {
    var o = self.dekoStueck(q.art, R, th, i); if (!o) return;
    o.scale.multiplyScalar(sk);
    var frei = o.userData.dreh == null ? TAU : o.userData.dreh;
    o.rotation.y = frei >= TAU ? R() * TAU : (R() - 0.5) * 2 * frei;
    o.position.set(q.x, -0.17, q.z); g.add(o);
    /* weicher Schatten darunter, damit nichts schwebt */
    var sh = new T.Mesh(self.geoSchatten, self.matSchatten); sh.scale.setScalar(q.fp * 1.9); sh.position.set(q.x + 0.035 * sk, -0.166, q.z + 0.035 * sk); sh.renderOrder = -1; g.add(sh);
  });
  this.male && this.male();
};
/* baut ein Deko-Stück (Unterkante auf Höhe 0, Mitte im Ursprung) */
Welt.prototype.dekoStueck = function (art, R, th, nr) {
  var self = this, mats = this.dekoMats, grp = new T.Group();
  function M(o) { var m = new T.MeshPhysicalMaterial(o); mats.push(m); return m; }
  function S(name, extra) { var m = stoff(name, extra); mats.push(m); return m; }
  function teil(geo, mat, x, y, z) { var m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); grp.add(m); return m; }
  function farbe(liste) { var f = (DEKO_FARBEN[th.id] || {})[liste]; return f ? f[Math.floor(R() * f.length)] : null; }
  var steinFarben = th.ringe.filter(function (x) { return STOFFE[x] && STOFFE[x].cc; });
  function steinMat() { return S(steinFarben[Math.floor(R() * steinFarben.length)] || 'saphir', { metalness: 0.2, roughness: 0.05, flatShading: true }); }
  var PR = TR * 1.32, i, a, n, m, mt = new T.Matrix4(), qt = new T.Quaternion(), eu = new T.Euler(), vs = new T.Vector3(), vp = new T.Vector3();
  /* Punkte in gleichem Abstand auf einem weichen Bogen (für Ketten) */
  function bogen(rx, rz, offen, abstand, wackel) {
    var roh = [], lang = 0, pts = [], k, s = R() * TAU;
    for (k = 0; k <= 240; k++) { var w = s + (k / 240) * (TAU - offen), f = 1 + Math.sin(w * 3 + s) * wackel; roh.push([Math.cos(w) * rx * f, Math.sin(w) * rz * f]); }
    var weiter = 0; pts.push(roh[0]);
    for (k = 1; k < roh.length; k++) { var d = Math.hypot(roh[k][0] - roh[k - 1][0], roh[k][1] - roh[k - 1][1]); weiter += d; lang += d; if (weiter >= abstand) { pts.push(roh[k]); weiter = 0; } }
    return pts;
  }
  switch (art) {
    case 'perlen': {
      n = 3 + Math.floor(R() * 3);
      for (i = 0; i < n; i++) { var ps = 0.4 + R() * 0.22; a = i / n * TAU + R() * 0.6; var pr = 0.06 + R() * 0.1; m = teil(this.geoPerle, this.matPerle, Math.cos(a) * pr, PR * ps, Math.sin(a) * pr); m.scale.setScalar(ps); }
      break;
    }
    case 'kette': {
      var ks = 0.36, kpts = bogen(0.44, 0.31, 0.5, PR * ks * 2.04, 0.08);
      var im = new T.InstancedMesh(this.geoPerle, this.matPerle, kpts.length);
      kpts.forEach(function (p, k) { vs.setScalar(ks); vp.set(p[0], PR * ks, p[1]); mt.compose(vp, qt.identity(), vs); im.setMatrixAt(k, mt); });
      grp.add(im);
      /* Verschluss aus Gold und ein Anhänger mit Edelstein */
      var p0 = kpts[0], p1 = kpts[kpts.length - 1], gold = S('gold', { roughness: 0.18 });
      var vs1 = teil(new T.TorusGeometry(0.035, 0.011, 8, 16), gold, (p0[0] + p1[0]) / 2, 0.012, (p0[1] + p1[1]) / 2); vs1.rotation.x = Math.PI / 2;
      var mitte = kpts[Math.floor(kpts.length / 2)], hz = Math.hypot(mitte[0], mitte[1]) || 1;
      var anh = teil(this.geoStein, steinMat(), mitte[0] * (1 + 0.16 / hz), 0.05, mitte[1] * (1 + 0.16 / hz)); anh.scale.setScalar(1.7); anh.rotation.set(1.2, Math.atan2(mitte[0], mitte[1]), 0, 'YXZ');
      break;
    }
    case 'goldkette': {
      var gpts = bogen(0.36, 0.25, 0.4, 0.07, 0.1), geoG = new T.TorusGeometry(0.042, 0.012, 8, 18), gm = S('gold', { roughness: 0.16 });
      var gi = new T.InstancedMesh(geoG, gm, gpts.length);
      gpts.forEach(function (p, k) {
        var nx = gpts[Math.min(gpts.length - 1, k + 1)], pv = gpts[Math.max(0, k - 1)], rich = Math.atan2(nx[1] - pv[1], nx[0] - pv[0]);
        if (k % 2) eu.set(0, -rich, 0, 'YXZ'); else eu.set(Math.PI / 2, -rich, 0, 'YXZ');
        qt.setFromEuler(eu); vp.set(p[0], k % 2 ? 0.044 : 0.013, p[1]); vs.setScalar(1); mt.compose(vp, qt, vs); gi.setMatrixAt(k, mt);
      });
      grp.add(gi);
      break;
    }
    case 'schatulle': {
      var samt = M({ color: th.tablett, roughness: 0.9, sheen: 1, sheenRoughness: 0.4, sheenColor: new T.Color(th.tablett).lerp(new T.Color('#ffffff'), 0.5) });
      var seide = M({ color: '#f6ead8', roughness: 0.45, sheen: 1, sheenColor: new T.Color('#ffffff') });
      var kasten = new T.ExtrudeGeometry(rundRechteck(0.5, 0.42, 0.07), { depth: 0.18, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 6 });
      kasten.rotateX(-Math.PI / 2); kasten.translate(0, 0.02, 0); teil(kasten, samt);
      var kissen = teil(new T.SphereGeometry(0.2, 20, 12), seide, 0, 0.215, 0); kissen.scale.set(1.12, 0.2, 0.9);
      teil(new T.BoxGeometry(0.34, 0.012, 0.016), M({ color: '#8a6a50', roughness: 0.8 }), 0, 0.248, 0);
      var ring = teil(new T.TorusGeometry(0.085, 0.02, 12, 30), S('gold', { roughness: 0.15 }), 0, 0.32, 0);
      var dia = teil(this.geoStein, this.matDiamant, 0, 0.425, 0); dia.scale.setScalar(1.35);
      void ring;
      var dreh = new T.Group(); dreh.position.set(0, 0.22, -0.21); grp.add(dreh);
      var deckelG = new T.ExtrudeGeometry(rundRechteck(0.5, 0.42, 0.07), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.02, bevelSegments: 2, curveSegments: 6 });
      deckelG.rotateX(-Math.PI / 2); deckelG.translate(0, 0.015, 0.21);
      dreh.add(new T.Mesh(deckelG, samt));
      var futter = new T.Mesh(new T.ShapeGeometry(rundRechteck(0.42, 0.34, 0.05)), seide); futter.rotation.x = Math.PI / 2; futter.position.set(0, -0.004, 0.21); dreh.add(futter);
      dreh.rotation.x = -(Math.PI / 2 + 0.28);
      grp.userData.dreh = 0.45;
      break;
    }
    case 'herz': {
      n = R() < 0.5 ? 1 : 2;
      for (i = 0; i < n; i++) {
        var hg = new T.ExtrudeGeometry(herzForm(i ? 0.13 : 0.19), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.018, bevelSegments: 3, curveSegments: 14 });
        hg.rotateX(-Math.PI / 2); hg.translate(0, 0.025, 0);
        m = teil(hg, S(i ? 'gold' : (nr % 2 ? 'rose' : 'rubin'), { roughness: 0.16 }), i ? 0.2 : 0, i ? 0.07 : 0, i ? 0.1 : 0); m.rotation.y = i ? 0.45 : 0;
      }
      grp.userData.dreh = 0.4;   /* Herzen bleiben aufrecht, sonst erkennt man sie nicht */
      break;
    }
    case 'stein': {
      n = 1 + Math.floor(R() * 3);
      for (i = 0; i < n; i++) { var gs = (i ? 1.7 : 2.4) + R() * 0.5; m = teil(this.geoStein, steinMat(), i ? Math.cos(i * 2.4) * 0.16 : 0, TR * 0.62 * gs * 0.75, i ? Math.sin(i * 2.4) * 0.16 : 0); m.scale.setScalar(gs); m.rotation.set(1.15 + R() * 0.3, R() * TAU, 0, 'YXZ'); }
      break;
    }
    case 'muenzen': {
      var mg = new T.CylinderGeometry(0.115, 0.115, 0.022, 30), mm = S('gold', { roughness: 0.28 }), rg = new T.TorusGeometry(0.088, 0.008, 6, 26);
      n = 3 + Math.floor(R() * 4);
      for (i = 0; i < n; i++) { m = teil(mg, mm, (R() - 0.5) * 0.025, 0.011 + i * 0.023, (R() - 0.5) * 0.025); }
      var oberR = teil(rg, mm, 0, 0.023 * n, 0); oberR.rotation.x = Math.PI / 2;
      for (i = 0; i < 2; i++) { m = teil(mg, mm, 0.2 + i * 0.05, 0.03, (i ? 0.12 : -0.06)); m.rotation.set(0.25 + i * 0.2, 0, 0.3); }
      break;
    }
    case 'rose': {
      var rf = new T.Color(farbe('rose') || '#e0577e'), bm = M({ color: rf, roughness: 0.55, sheen: 1, sheenColor: rf.clone().lerp(new T.Color('#ffffff'), 0.6), side: T.DoubleSide });
      var bg = new T.SphereGeometry(1, 12, 8);
      var knospe = teil(bg, bm, 0, 0.085, 0); knospe.scale.set(0.045, 0.06, 0.045);
      [[5, 0.035, 0.35, 0.05], [6, 0.07, 0.75, 0.035], [7, 0.105, 1.15, 0.02]].forEach(function (lage, li) {
        for (var k = 0; k < lage[0]; k++) {
          var halter = new T.Group(); halter.rotation.y = k / lage[0] * TAU + li * 0.5; grp.add(halter);
          var bl = new T.Mesh(bg, bm); bl.scale.set(0.075 + li * 0.012, 0.07 + li * 0.008, 0.022);
          bl.position.set(0, 0.075 + lage[3], lage[1]); bl.rotation.x = lage[2]; halter.add(bl);
        }
      });
      var gruen = M({ color: '#3f8a3a', roughness: 0.5, clearcoat: 0.3 });
      for (i = 0; i < 2; i++) { var h2 = new T.Group(); h2.rotation.y = i * 2.6 + 0.4; grp.add(h2); var lb = new T.Mesh(bg, gruen); lb.scale.set(0.05, 0.012, 0.13); lb.position.set(0, 0.012, 0.19); h2.add(lb); }
      break;
    }
    case 'blueten': {
      var pg = new T.SphereGeometry(1, 10, 6), pms = [0, 1, 2].map(function () { var c = new T.Color(farbe('blatt') || '#ff8fae'); return M({ color: c, roughness: 0.55, sheen: 1, sheenColor: c.clone().lerp(new T.Color('#ffffff'), 0.6) }); });
      n = 6 + Math.floor(R() * 3);
      for (i = 0; i < n; i++) { a = R() * TAU; var br2 = R() * 0.22; m = teil(pg, pms[i % 3], Math.cos(a) * br2, 0.012, Math.sin(a) * br2); m.scale.set(0.085, 0.012, 0.065); m.rotation.set((R() - 0.5) * 0.3, R() * TAU, (R() - 0.5) * 0.3); }
      break;
    }
    case 'muschel': {
      var mfarbe = ['#f3d2c1', '#fbe6d4', '#e8b4a0', '#f6dce8'][nr % 4];
      /* gewölbter Fächer mit Rippen und welligem Rand (Gelenk vorn, Fächer nach hinten) */
      var NRm = 10, NPm = 45, Rm = 0.27, mpos = [], midx = [], a0 = Math.PI * 0.1, a1 = Math.PI * 0.9;
      for (i = 0; i <= NRm; i++) for (var jm = 0; jm <= NPm; jm++) {
        var u = i / NRm, tq = jm / NPm, rib = 0.5 + 0.5 * Math.cos(TAU * 9 * tq), ph = a0 + (a1 - a0) * tq, rr = Rm * u * (1 + 0.045 * rib);
        mpos.push(Math.cos(ph) * rr, 0.085 * Math.sin(Math.PI * Math.min(1, u * 0.88 + 0.12)) + 0.016 * rib * u, -Math.sin(ph) * rr + Rm * 0.5);
      }
      for (i = 0; i < NRm; i++) for (var jn = 0; jn < NPm; jn++) { var ia = i * (NPm + 1) + jn, ib = ia + NPm + 1; midx.push(ia, ia + 1, ib, ib, ia + 1, ib + 1); }
      var mgeo = new T.BufferGeometry(); mgeo.setAttribute('position', new T.Float32BufferAttribute(mpos, 3)); mgeo.setIndex(midx); mgeo.computeVertexNormals();
      var mmat = M({ color: mfarbe, roughness: 0.42, sheen: 0.8, sheenColor: new T.Color('#ffffff'), iridescence: 0.35, side: T.DoubleSide });
      teil(mgeo, mmat);
      var ohr = teil(new T.SphereGeometry(0.06, 12, 8), mmat, 0, 0.012, Rm * 0.5); ohr.scale.set(1.3, 0.35, 0.6);
      if (nr % 2 === 0) { m = teil(this.geoPerle, this.matPerle, 0.2, PR * 0.45, 0.16); m.scale.setScalar(0.45); }
      break;
    }
    case 'seestern': {
      var sg = new T.ExtrudeGeometry(sternForm(0.24), { depth: 0.02, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 4, curveSegments: 4 });
      sg.rotateX(-Math.PI / 2); sg.translate(0, 0.035, 0);
      teil(sg, M({ color: nr % 2 ? '#f2783a' : '#e85a4a', roughness: 0.78, sheen: 0.4, sheenColor: new T.Color('#ffd0a0') }));
      break;
    }
    case 'stern': {
      n = R() < 0.6 ? 2 : 1;
      for (i = 0; i < n; i++) {
        var stg = new T.ExtrudeGeometry(sternForm(i ? 0.11 : 0.17), { depth: 0.025, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 2 });
        stg.rotateX(-Math.PI / 2); stg.translate(0, 0.02, 0);
        m = teil(stg, S(i || nr % 2 ? 'silber' : 'gold', { roughness: 0.14 }), i ? 0.2 : 0, i ? 0.03 : 0, i ? 0.1 : 0); m.rotation.set(i ? 0.15 : 0, R() * TAU, 0);
      }
      break;
    }
    case 'mond': {
      var mog = new T.ExtrudeGeometry(mondForm(0.22), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 3, curveSegments: 18 });
      mog.rotateX(-Math.PI / 2); mog.translate(0, 0.02, 0);
      teil(mog, S('gold', { roughness: 0.14 }));
      break;
    }
    case 'kristall': {
      var kf = farbe('kristall') || '#c7d4ff', km = M({ color: kf, metalness: 0.1, roughness: 0.04, clearcoat: 1, iridescence: 0.6, iridescenceIOR: 1.8, flatShading: true });
      var fels = teil(new T.DodecahedronGeometry(0.11, 0), M({ color: '#6a6470', roughness: 0.85, flatShading: true }), 0, 0.03, 0); fels.scale.set(1.4, 0.5, 1.2);
      n = 3 + Math.floor(R() * 3);
      for (i = 0; i < n; i++) {
        var kh = (i ? 0.13 : 0.22) + R() * 0.08, kr = (i ? 0.03 : 0.045) + R() * 0.01, halt = new T.Group(); halt.rotation.set(i ? 0.35 + R() * 0.35 : 0.05, i * 2.1 + R() * 0.5, 0, 'YXZ'); halt.position.y = 0.04; grp.add(halt);
        var prisma = new T.Mesh(new T.CylinderGeometry(kr, kr, kh, 6), km); prisma.position.y = kh / 2; halt.add(prisma);
        var spitze = new T.Mesh(new T.ConeGeometry(kr, kr * 1.8, 6), km); spitze.position.y = kh + kr * 0.9; halt.add(spitze);
      }
      break;
    }
    case 'blatt': {
      n = 2 + Math.floor(R() * 2);
      for (i = 0; i < n; i++) {
        var bf = farbe('blatt') || '#e8742a', lg = new T.ExtrudeGeometry(blattForm(0.34, 0.2), { depth: 0.004, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.006, bevelSegments: 1, curveSegments: 10 });
        lg.rotateX(-Math.PI / 2);
        var lp = lg.attributes.position; for (var k = 0; k < lp.count; k++) { var lx = lp.getX(k); lp.setY(k, lp.getY(k) + 0.012 + lx * lx * 0.9); }
        lg.computeVertexNormals();
        var bm2 = M({ color: bf, roughness: 0.6, sheen: 0.5, sheenColor: new T.Color('#ffe0a0') });
        var halter2 = new T.Group(); halter2.rotation.y = i * 2.3 + R() * 0.6; halter2.position.set((R() - 0.5) * 0.12, i * 0.004, (R() - 0.5) * 0.12); grp.add(halter2);
        halter2.add(new T.Mesh(lg, bm2));
        var ader = new T.Mesh(new T.BoxGeometry(0.008, 0.006, 0.36), M({ color: new T.Color(bf).multiplyScalar(0.6), roughness: 0.7 })); ader.position.set(0, 0.02, 0.02); halter2.add(ader);
      }
      break;
    }
    case 'eichel': {
      var nuss = M({ color: '#b07a3a', roughness: 0.35, clearcoat: 0.6 }), kappe = M({ color: '#6b4a2a', roughness: 0.95 });
      for (i = 0; i < 2; i++) {
        var eg = new T.Group(); eg.position.set(i * 0.15 - 0.07, 0.06, i * 0.06); eg.rotation.set(0, i * 1.9, Math.PI / 2 - 0.1); grp.add(eg);
        var nm = new T.Mesh(new T.SphereGeometry(0.06, 16, 12), nuss); nm.scale.set(1, 1.3, 1); eg.add(nm);
        var km2 = new T.Mesh(new T.SphereGeometry(0.066, 16, 8, 0, TAU, 0, Math.PI / 2), kappe); km2.position.y = 0.035; km2.scale.y = 0.75; eg.add(km2);
        var stiel = new T.Mesh(new T.CylinderGeometry(0.008, 0.01, 0.04, 6), kappe); stiel.position.y = 0.095; eg.add(stiel);
      }
      break;
    }
    case 'kastanie': {
      var kmat = M({ color: '#5e2a12', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1 }), fleck = M({ color: '#d8c29a', roughness: 0.9 });
      for (i = 0; i < 2; i++) {
        m = teil(new T.SphereGeometry(0.085, 18, 12), kmat, i * 0.17 - 0.08, 0.068, i * 0.05); m.scale.set(1, 0.8, 0.92);
        var fl = teil(new T.SphereGeometry(0.05, 12, 8), fleck, i * 0.17 - 0.08, 0.12, i * 0.05 - 0.02); fl.scale.set(1, 0.25, 0.8);
      }
      break;
    }
    case 'flocke': {
      var fm = M({ color: '#ffffff', metalness: 0.35, roughness: 0.12, clearcoat: 1, iridescence: 0.5 }), arm = new T.BoxGeometry(0.21, 0.014, 0.024), ast = new T.BoxGeometry(0.075, 0.014, 0.018);
      var fg = new T.Group(); fg.position.y = 0.012; fg.rotation.x = 0.06; grp.add(fg);
      for (i = 0; i < 6; i++) {
        var hh = new T.Group(); hh.rotation.y = i * Math.PI / 3; fg.add(hh);
        var am = new T.Mesh(arm, fm); am.position.x = 0.105; hh.add(am);
        [-1, 1].forEach(function (sg2) { var as = new T.Mesh(ast, fm); as.position.set(0.15, 0, sg2 * 0.022); as.rotation.y = sg2 * 1.0; hh.add(as); });
      }
      break;
    }
    case 'kugel': {
      var kc = farbe('kugel') || '#2f62d0', kgm = M({ color: kc, metalness: 0.85, roughness: 0.14, clearcoat: 1 });
      var kg = new T.Group(); kg.position.y = 0.12; kg.rotation.z = 1.25; grp.add(kg);
      kg.add(new T.Mesh(new T.SphereGeometry(0.12, 28, 18), kgm));
      var kap = new T.Mesh(new T.CylinderGeometry(0.03, 0.034, 0.04, 14), S('silber')); kap.position.y = 0.125; kg.add(kap);
      var oes = new T.Mesh(new T.TorusGeometry(0.018, 0.005, 6, 14), kap.material); oes.position.y = 0.155; kg.add(oes);
      break;
    }
    case 'kerze': {
      var wachs = M({ color: '#f6ead2', roughness: 0.55, sheen: 0.4, sheenColor: new T.Color('#fff6e0') }), messing = S('gold', { roughness: 0.3 });
      var flamme = new T.MeshBasicMaterial({ color: '#ffcf6a' }); mats.push(flamme);
      var kern = new T.MeshBasicMaterial({ color: '#fff6dc' }); mats.push(kern);
      var glanz = new T.SpriteMaterial({ map: this.glanzTex, color: '#ffb060', transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.85 }); mats.push(glanz);
      n = 2 + Math.floor(R() * 2);
      for (i = 0; i < n; i++) {
        var kx = n === 2 ? (i ? 0.1 : -0.1) : Math.cos(i * 2.1) * 0.13, kz = n === 2 ? (i ? 0.04 : -0.04) : Math.sin(i * 2.1) * 0.13, khh = 0.16 + R() * 0.16, krr = 0.055 + R() * 0.02;
        teil(new T.CylinderGeometry(krr + 0.04, krr + 0.05, 0.02, 20), messing, kx, 0.01, kz);
        teil(new T.CylinderGeometry(krr, krr, khh, 20), wachs, kx, 0.02 + khh / 2, kz);
        teil(new T.CylinderGeometry(0.005, 0.005, 0.025, 5), M({ color: '#2a1a10', roughness: 0.9 }), kx, 0.02 + khh + 0.012, kz);
        var fla = teil(new T.SphereGeometry(0.022, 10, 8), flamme, kx, 0.02 + khh + 0.045, kz); fla.scale.set(1, 2.2, 1);
        var fk = teil(new T.SphereGeometry(0.011, 8, 6), kern, kx, 0.02 + khh + 0.035, kz); fk.scale.set(1, 1.8, 1);
        var sp = new T.Sprite(glanz); sp.scale.set(0.32, 0.32, 1); sp.position.set(kx, 0.02 + khh + 0.05, kz); grp.add(sp);
      }
      break;
    }
    default: return null;
  }
  return grp;
};

/* ───── Level aufbauen ───── */
Welt.prototype.ladeLevel = function (L, rot, weg) {
  this.leeren();
  this.L = L;
  this.setzeThema(L.info.thema);
  if (L.art === 'rosette') return this.ladeRosette(L, rot);
  /* Mitte und Ausrichtung: hochkant am Handy, quer am PC */
  var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  L.ringe.forEach(function (q) { minX = Math.min(minX, q.x - q.r); maxX = Math.max(maxX, q.x + q.r); minY = Math.min(minY, q.y - q.r); maxY = Math.max(maxY, q.y + q.r); });
  var bw = maxX - minX, bh = maxY - minY, hoch = this.gr.h > this.gr.w * 1.05;
  var dreh = (hoch && bw > bh * 1.12) || (!hoch && bh > bw * 1.12) ? Math.PI / 2 : 0;
  this.dreh = dreh;
  var mx = (minX + maxX) / 2, my = (minY + maxY) / 2, cd = Math.cos(dreh), sd = Math.sin(dreh);
  var self = this;
  var b = dreh ? { w: bh, h: bw } : { w: bw, h: bh };
  b.w += 0.9; b.h += 0.9;
  this.brett = b;
  this.tablett(b);
  var spange = L.links.length > 0 && L.links.every(function (l) { return l.pa.length === 1; });
  this.ringe = L.ringe.map(function (q, i) {
    var x = q.x - mx, y = q.y - my;
    return new Ring(self, q, i, { x: x * cd - y * sd, y: x * sd + y * cd, dreh: dreh, spange: spange });
  });
  /* Kreuzungen: wer liegt oben? (an Kreuzung 0 Ring a, an Kreuzung 1 Ring b)
     Spangen: zwei Ringe berühren sich an einem Punkt, eine goldene Spange hält sie dort zusammen */
  this.spangen = [];
  L.links.forEach(function (l, li) {
    if (l.pa.length === 1) {
      var A = self.ringe[l.a], w = l.pa[0] + dreh, rr = L.ringe[l.a].r;
      var sp = self.spangeMesh();
      sp.position.set(A.cx + Math.cos(w) * rr, 0, -(A.cy + Math.sin(w) * rr));
      sp.rotation.y = w;
      self.ringG.add(sp);
      self.spangen[li] = { g: sp, an: !(weg && (((weg >> l.a) & 1) || ((weg >> l.b) & 1))) };
      sp.visible = self.spangen[li].an;
      return;
    }
    self.ringe[l.a].bumps.push({ w: l.pa[0] + dreh, gew: 1, l: li, s: 1 }, { w: l.pa[1] + dreh, gew: 1, l: li, s: -1 });
    self.ringe[l.b].bumps.push({ w: l.pb[1] + dreh, gew: 1, l: li, s: 1 }, { w: l.pb[0] + dreh, gew: 1, l: li, s: -1 });
  });
  this.ringe.forEach(function (R, i) {
    if (weg && (weg >> i) & 1) { R.weg = true; R.gruppe.visible = false; R.klammern.forEach(function (k) { k.g.visible = false; }); return; }
    R.gap = K.gapWinkel(R.def, R.def.fest ? 0 : rot[R.def.g]) + dreh;
    R.bauen();
  });
  if (weg) this.ringe.forEach(function (R) { if (!R.weg) R.bumps.forEach(function (bu) { var l = L.links[bu.l]; var o = l.a === R.i ? l.b : l.a; if ((weg >> o) & 1) { bu.gew = 0; } }); R.weg || R.bauen(); });
  /* Schlösser */
  this.schloesser = [];
  L.ringe.forEach(function (q, i) {
    if (!q.schloss) return;
    var R = self.ringe[i]; if (R.weg) return;
    var offen = weg && ((weg >> q.schloss.von) & 1);
    if (offen) return;
    var w = self.freierWinkel(i), m = self.schlossMesh();
    m.position.set(Math.cos(w) * R.r, TR * 2, -Math.sin(w) * R.r); m.rotation.y = 0;
    R.gruppe.add(m); R.schloss = m; self.schloesser.push({ ring: i, von: q.schloss.von, m: m });
  });
  this.einpassen();
  this.male();
};
Welt.prototype.freierWinkel = function (i) {
  var R = this.ringe[i], L = this.L, besetzt = [R.gap], dreh = this.dreh;
  (R.def.klammern || []).forEach(function (w) { besetzt.push(w + dreh); });
  L.links.forEach(function (l) { (l.a === i ? l.pa : l.b === i ? l.pb : []).forEach(function (w) { besetzt.push(w + dreh); }); });
  var best = Math.PI / 2, bd = -1;
  for (var k = 0; k < 24; k++) {
    var w = Math.PI / 2 - k * TAU / 24, d = 9;
    besetzt.forEach(function (b) { d = Math.min(d, wabst(b, w)); });
    d -= Math.abs(Math.sin(w) - 1) * 0.25;   /* lieber oben (gut zu sehen) */
    if (d > bd) { bd = d; best = w; }
  }
  return best;
};
Welt.prototype.schlossMesh = function () {
  var g = new T.Group(), m = this.matRahmen;
  var koerper = new T.ExtrudeGeometry(rundRechteck(0.2, 0.16, 0.04), { depth: 0.07, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
  koerper.translate(0, 0, -0.035);
  var k = new T.Mesh(koerper, m); k.castShadow = true; g.add(k);
  var bg = new T.Mesh(new T.TorusGeometry(0.06, 0.016, 8, 16, Math.PI), stoff('silber')); bg.position.y = 0.08; g.add(bg);
  g.bugel = bg;
  var loch = new T.Mesh(new T.CircleGeometry(0.022, 14), new T.MeshBasicMaterial({ color: 0x1a0f08 })); loch.position.set(0, 0.0, 0.052); g.add(loch);
  var sp = new T.Mesh(new T.PlaneGeometry(0.012, 0.035), loch.material); sp.position.set(0, -0.025, 0.052); g.add(sp);
  g.scale.setScalar(2.1);
  return g;
};
Welt.prototype.schluesselMesh = function () {
  var g = new T.Group(), m = stoff('gold', { roughness: 0.16 });
  var griff = new T.Mesh(new T.TorusGeometry(0.045, 0.014, 8, 18), m); griff.rotation.x = Math.PI / 2; griff.position.x = -0.08; g.add(griff);
  var schaft = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.15, 8), m); schaft.rotation.z = Math.PI / 2; schaft.position.x = 0.03; g.add(schaft);
  [0.07, 0.1].forEach(function (x) { var b = new T.Mesh(new T.BoxGeometry(0.018, 0.012, 0.04), m); b.position.set(x, 0, 0.02); g.add(b); });
  g.traverse(function (o) { o.castShadow = true; });
  g.position.y = 0.015;
  g.scale.setScalar(1.9);
  return g;
};
/* Spange: ein schmales Schmuckband aus dem Metall des Rahmens, das zwei sich berührende Ringe umschließt,
   oben mit einem kleinen Brillanten. X = quer über beide Ringe, Y = hoch, Z = entlang der Ringe. */
Welt.prototype.spangeMesh = function () {
  if (!this.geoSpange) {
    var t = 0.05, w = TR * 4.08 + 0.03, h = TR * 2 + 0.03;
    var sh = rundRechteck(w + t * 2, h + t * 2, 0.11);
    sh.holes.push(rundRechteck(w, h, 0.07));
    var g = new T.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 3, curveSegments: 8 });
    g.translate(0, TR, -0.08);
    this.geoSpange = g;
  }
  var grp = new T.Group();
  var band = new T.Mesh(this.geoSpange, this.matRahmen); band.castShadow = true; band.receiveShadow = true; grp.add(band);
  var st = new T.Mesh(this.geoStein, this.matDiamant); st.scale.setScalar(0.62); st.position.y = TR * 2 + 0.065; grp.add(st);
  return grp;
};
/* Spange springt auf (wenn einer der beiden Ringe davonfliegt) bzw. kommt zurück (Rückgängig) */
Welt.prototype.spangeAuf = function (li, verz) {
  var s = this.spangen && this.spangen[li]; if (!s || !s.an) return;
  s.an = false; var tk = s.tok = (s.tok || 0) + 1, g = s.g, self = this;
  this.anim(0.32, function (t) {
    if (s.tok !== tk) return;
    var e = t < 0.35 ? 1 + 0.3 * aus(t / 0.35) : 1.3 * (1 - aus((t - 0.35) / 0.65));
    g.scale.setScalar(Math.max(0.001, e)); g.position.y = 0.25 * aus(t);
  }, function () {
    if (s.tok !== tk) return;
    g.visible = false;
    var col = new T.Color(self.thema.funkel);
    for (var q = 0; q < 12; q++) { var a = Math.random() * TAU; self.funken.dazu(g.position.x, 0.3, g.position.z, Math.cos(a) * 0.9, 0.7 + Math.random(), -Math.sin(a) * 0.9, col, 0.07 + Math.random() * 0.06, 0.5 + Math.random() * 0.3); }
  }, verz || 0);
};
Welt.prototype.spangeZu = function (li) {
  var s = this.spangen && this.spangen[li]; if (!s) return;
  s.tok = (s.tok || 0) + 1; s.an = true; s.g.visible = true; s.g.scale.setScalar(1); s.g.position.y = 0;
};
Welt.prototype.leeren = function () {
  this.ringe.forEach(function (R) { R.weg_(); });
  this.ringe = []; this.anims = []; this.schloesser = []; this.spangen = [];
  if (this.rosG) {
    var gp = this.geoPerle, gs = this.geoStein;   /* (traverse kennt kein „this“ – darum hier festhalten) */
    this.ringG.remove(this.rosG);
    this.rosG.traverse(function (o) { if (o.geometry && o.geometry !== gp && o.geometry !== gs) o.geometry.dispose(); });
    this.rosG = null; this.ros = null;
  }
  if (this.rosTex) { this.rosTex.dispose(); this.rosTex = null; }
  while (this.ringG.children.length) this.ringG.remove(this.ringG.children[0]);
  this.tippAus();
};

/* ───── Kamera einpassen (zwischen Kopfzeile oben und Knöpfen unten) ───── */
Welt.prototype.einpassen = function () {
  if (!this.brett) return;
  var W = this.gr.w, H = this.gr.h, ra = this.raender, b = this.brett, cam = this.cam;
  var neig = NEIG;   /* Blick leicht schräg von vorn */
  var yc = (ra.oben + H - ra.unten) / 2;
  cam.setViewOffset(W, H, 0, H / 2 - yc, W, H);
  var ecken = [], hw = b.w / 2 + 0.25, hh = b.h / 2 + 0.25;
  [[-hw, -hh], [hw, -hh], [-hw, hh], [hw, hh]].forEach(function (p) { ecken.push(new T.Vector3(p[0], 0.05, p[1])); ecken.push(new T.Vector3(p[0], -0.17, p[1])); });
  var lo = 2, hi = 80, v = this.tmpV;
  for (var it = 0; it < 26; it++) {
    var d = (lo + hi) / 2;
    cam.position.set(0, Math.cos(neig) * d, Math.sin(neig) * d); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    var ok = true;
    for (var e = 0; e < ecken.length; e++) {
      v.copy(ecken[e]).project(cam);
      var px = (v.x + 1) / 2 * W, py = (1 - v.y) / 2 * H + (H / 2 - yc) * 0;
      /* project() rechnet mit dem verschobenen Ausschnitt: py ist schon die Lage auf dem Bildschirm */
      if (px < ra.seite || px > W - ra.seite || py < ra.oben || py > H - ra.unten) { ok = false; break; }
    }
    if (ok) hi = d; else lo = d;
  }
  var dd = hi;
  cam.position.set(0, Math.cos(neig) * dd, Math.sin(neig) * dd); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  this.camAbstand = dd;
  this.dekoBauen();
};

/* ───── Antippen: welcher Ring liegt unter dem Finger? ───── */
Welt.prototype.brettPunkt = function (cx, cy) {
  var rc = this.r.domElement.getBoundingClientRect();
  this.tmpV2.set((cx - rc.left) / rc.width * 2 - 1, -((cy - rc.top) / rc.height) * 2 + 1);
  this.ray.setFromCamera(this.tmpV2, this.cam);
  var p = this.ray.ray.intersectPlane(this.ebene, this.tmpV);
  return p ? { x: p.x, y: -p.z } : null;
};
Welt.prototype.pick = function (cx, cy) {
  var p = this.brettPunkt(cx, cy); if (!p) return null;
  /* Toleranz: gut 26 Bildpunkte am Bildschirm, mindestens die halbe Ringdicke */
  var tol = Math.max(TR * 2.4, this.pixelZuWelt(30));
  if (this.L && this.L.art === 'rosette') {
    var d = Math.hypot(p.x, p.y), rs = this.ros;
    if (!rs || d > rs.aussen[rs.aussen.length - 1] + 0.15 || d < rs.innen[0] - 0.1) return null;
    for (var i = 0; i < rs.aussen.length; i++) if (d <= rs.aussen[i] + 0.02) return { i: i, x: p.x, y: p.y, w: Math.atan2(p.y, p.x) };
    return null;
  }
  var best = null, bd = 1e9;
  this.ringe.forEach(function (R) {
    if (R.weg) return;
    var dist = Math.abs(Math.hypot(p.x - R.cx, p.y - R.cy) - R.r);
    if (dist < tol && dist < bd) { bd = dist; best = R; }
  });
  return best ? { i: best.i, x: p.x, y: p.y, w: Math.atan2(p.y - best.cy, p.x - best.cx) } : null;
};
Welt.prototype.winkelAm = function (i, cx, cy) {
  var p = this.brettPunkt(cx, cy); if (!p) return null;
  if (this.L && this.L.art === 'rosette') return Math.atan2(p.y, p.x);
  var R = this.ringe[i]; return Math.atan2(p.y - R.cy, p.x - R.cx);
};
Welt.prototype.pixelZuWelt = function (px) {
  var h = 2 * Math.tan(this.cam.fov * Math.PI / 360) * (this.camAbstand || 10);
  return px / this.gr.h * h;
};

/* ───── Bewegungen ───── */
Welt.prototype.ringStellung = function (i, kf) {
  var R = this.ringe[i]; if (!R || R.weg || R.def.fest) return;
  R.gap = K.gapWinkel(R.def, 0) - kf * K.STEP + this.dreh;
  R.bauen();
};
Welt.prototype.anim = function (dauer, fn, fertig, verz) {
  this.anims.push({ t: -(verz || 0), d: dauer, fn: fn, fertig: fertig });
  this.wecke();
};
Welt.prototype.druck = function (i, an) {
  var R = this.ringe[i]; if (!R || R.weg) return;
  var von = R.lift, nach = an ? 0.05 : 0, gv = R.mat.emissiveIntensity || 0, self = this;
  R.mat.emissive.set(R.def.fest ? '#333333' : (STOFFE[this.thema.ringe[(R.def.mat + 6) % 6]] || STOFFE.gold).c);
  this.anim(0.12, function (t) { R.lift = von + (nach - von) * aus(t); R.mat.emissiveIntensity = gv + ((an ? 0.22 : 0) - gv) * aus(t); R.bauen(); });
  void self;
};
Welt.prototype.wackel = function (i) {
  var R = this.ringe[i]; if (!R || R.weg) return;
  var g = R.gruppe;
  this.anim(0.42, function (t) { g.position.x = R.cx + Math.sin(t * Math.PI * 7) * 0.05 * (1 - t); }, function () { g.position.x = R.cx; });
  if (R.schloss) { var s = R.schloss; this.anim(0.42, function (t) { s.rotation.z = Math.sin(t * Math.PI * 6) * 0.35 * (1 - t); }); }
};
/* Ring fliegt davon: anheben, leuchten, drehen, wegfliegen, Glitzer */
Welt.prototype.ringWeg = function (i, verz, farbeFunkel) {
  var R = this.ringe[i]; if (!R || R.weg) return;
  R.weg = true;
  var tk = R.flugTok = (R.flugTok || 0) + 1;
  var self = this, g = R.gruppe, start = { x: R.cx, z: -R.cy };
  /* die Klammern des Rings klappen weg (sie werden nicht mehr gebraucht) */
  R.klammern.forEach(function (k) {
    self.anim(0.3, function (t) { if (R.flugTok === tk) k.g.scale.setScalar(Math.max(0.001, 1 - t)); }, function () { if (R.flugTok === tk) k.g.visible = false; }, (verz || 0) + 0.1);
  });
  var ziel = { x: R.cx * 0.4 + (R.cx >= 0 ? 1 : -1) * (this.brett.w * 0.35 + 1.4), y: 4.5, z: -R.cy * 0.3 - this.brett.h * 0.5 - 1 };
  var col = new T.Color(farbeFunkel || this.thema.funkel), stCol = new T.Color((STOFFE[this.thema.ringe[(R.def.mat + 6) % 6]] || STOFFE.gold).c);
  R.mat.emissive.copy(stCol);
  /* Verbindungen zu den Nachbarn lösen sich: deren Buckel senken sich weich, Spangen springen auf */
  this.L.links.forEach(function (l, li) {
    if (l.a !== i && l.b !== i) return;
    if (l.pa.length === 1) { self.spangeAuf(li, (verz || 0) + 0.05); return; }
    var o = self.ringe[l.a === i ? l.b : l.a]; if (!o || o.weg) return;
    o.bumps.forEach(function (bu) {
      if (bu.l !== li) return;
      var v = bu.gew; self.anim(0.35, function (t) { if (R.flugTok !== tk) return; bu.gew = v * (1 - inaus(t)); if (!o.weg) o.bauen(); }, null, (verz || 0) + 0.18);
    });
  });
  var funkT = 0;
  this.anim(1.05, function (t, dt) {
    if (R.flugTok !== tk) return;
    var p1 = clamp(t / 0.24, 0, 1), p2 = clamp((t - 0.24) / 0.76, 0, 1), e2 = inaus(p2);
    R.lift = 0.38 * aus(p1);
    R.mat.emissiveIntensity = 0.45 * aus(p1) * (1 - p2 * 0.5);
    g.position.set(start.x + (ziel.x - start.x) * e2, Math.sin(p2 * Math.PI) * 0.9 + (ziel.y) * e2 * e2, start.z + (ziel.z - start.z) * e2);
    g.rotation.x = -1.1 * e2; g.rotation.y = 2.2 * e2;
    g.scale.setScalar((1 + 0.08 * aus(p1)) * (1 - 0.82 * e2));
    R.bauen();
    funkT += dt;
    if (p1 >= 1 && funkT > 0.03) {
      funkT = 0;
      for (var q = 0; q < 2; q++) { var a = Math.random() * TAU; self.funken.dazu(g.position.x + Math.cos(a) * R.r * g.scale.x, g.position.y + 0.1, g.position.z - Math.sin(a) * R.r * g.scale.x, (Math.random() - 0.5) * 0.6, 0.3 + Math.random() * 0.4, (Math.random() - 0.5) * 0.6, Math.random() < 0.5 ? col : stCol, 0.09 + Math.random() * 0.07, 0.6 + Math.random() * 0.4, 0.8); }
    }
  }, function () { if (R.flugTok === tk) g.visible = false; }, verz || 0);
  /* Glitzer-Wolke an der alten Stelle */
  this.anim(0.01, function () {}, function () {
    if (R.flugTok !== tk) return;
    for (var q = 0; q < 34; q++) {
      var a = Math.random() * TAU, rr = R.r * (0.85 + Math.random() * 0.3);
      self.funken.dazu(start.x + Math.cos(a) * rr, 0.25, start.z - Math.sin(a) * rr, Math.cos(a) * (0.6 + Math.random()), 1.2 + Math.random() * 1.6, -Math.sin(a) * (0.6 + Math.random()), q % 3 ? col : stCol, 0.1 + Math.random() * 0.12, 0.7 + Math.random() * 0.6);
    }
  }, (verz || 0) + 0.2);
};
/* Rückgängig: Ring kommt zurück */
Welt.prototype.ringZurueck = function (i, rotK) {
  var R = this.ringe[i]; if (!R) return;
  R.flugTok = (R.flugTok || 0) + 1;
  R.weg = false; var g = R.gruppe; g.visible = true; g.position.set(R.cx, 0, -R.cy); g.rotation.set(0, 0, 0); g.scale.setScalar(1);
  R.lift = 0; R.mat.emissiveIntensity = 0;
  R.klammern.forEach(function (k) { k.g.visible = true; k.g.scale.setScalar(1); });
  var self = this;
  this.L.links.forEach(function (l, li) {
    if (l.a !== i && l.b !== i) return;
    var o = self.ringe[l.a === i ? l.b : l.a]; if (!o || o.weg) return;
    if (l.pa.length === 1) { self.spangeZu(li); return; }
    o.bumps.forEach(function (bu) { if (bu.l === li) bu.gew = 1; }); o.bauen();
  });
  R.bumps.forEach(function (bu) { var l = self.L.links[bu.l], o = self.ringe[l.a === i ? l.b : l.a]; bu.gew = o && !o.weg ? 1 : 0; });
  this.ringStellung(i, rotK);
  this.male();
};
/* Schlüssel fliegt zum Schloss, Schloss springt auf */
Welt.prototype.schlossAuf = function (lockRing, keyRing, verz, fertig) {
  var S = this.schloesser.filter(function (s) { return s.ring === lockRing; })[0]; if (!S) { if (fertig) fertig(); return; }
  var KR = this.ringe[keyRing], LR = this.ringe[lockRing], self = this, sm = S.m;
  var key = KR && KR.schluessel ? KR.schluessel : null;
  var start = new T.Vector3(), ziel = new T.Vector3();
  if (key) { key.getWorldPosition(start); KR.gruppe.remove(key); this.fxG.add(key); key.position.copy(start); key.scale.setScalar(1.4); }
  sm.getWorldPosition(ziel);
  this.anim(0.7, function (t) {
    if (!key) return; var e = inaus(t);
    key.position.set(start.x + (ziel.x - start.x) * e, start.y + (ziel.y - start.y) * e + Math.sin(t * Math.PI) * 1.1, start.z + (ziel.z - start.z) * e);
    key.rotation.y = t * TAU;
  }, function () {
    if (key) { self.fxG.remove(key); }
    self.anim(0.55, function (t) {
      sm.bugel.position.y = 0.08 + 0.06 * aus(t); sm.bugel.rotation.y = -1.4 * aus(t);
      if (t > 0.45) { var f = (t - 0.45) / 0.55; sm.scale.setScalar(1.15 * (1 - f)); sm.position.y = TR * 2 + f * 0.4; }
    }, function () { LR.gruppe.remove(sm); LR.schloss = null; if (fertig) fertig(); });
    var p = ziel;
    for (var q = 0; q < 26; q++) { var a = Math.random() * TAU; self.funken.dazu(p.x, p.y, p.z, Math.cos(a) * 1.2, 0.8 + Math.random() * 1.5, Math.sin(a) * 1.2, '#ffe9a8', 0.09 + Math.random() * 0.08, 0.6 + Math.random() * 0.4); }
  }, verz || 0);
  this.schloesser = this.schloesser.filter(function (s) { return s !== S; });
};

/* ───── Tipp: Ring leuchtet, goldener Zielpunkt zeigt, wohin die Lücke soll ───── */
Welt.prototype.tipp = function (i, zielK) {
  this.tippAus();
  var R = this.ringe[i]; if (!R) return;
  var w = K.gapWinkel(R.def, zielK) + this.dreh;
  var m = new T.Mesh(new T.TorusGeometry(TR * 2.6, TR * 0.5, 10, 32), new T.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0.95, depthTest: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 5;
  m.position.set(R.cx + Math.cos(w) * R.r, TR * 3.2, -(R.cy + Math.sin(w) * R.r));
  this.fxG.add(m); this.tippM = m;
  var pfeil = new T.Mesh(new T.ConeGeometry(TR * 1.3, TR * 3.2, 14), m.material); pfeil.rotation.x = Math.PI; pfeil.position.set(m.position.x, TR * 7.5, m.position.z); pfeil.renderOrder = 5;
  this.fxG.add(pfeil); this.tippP = pfeil;
  var self = this, py = pfeil.position.y;
  /* der gemeinte Ring leuchtet pulsierend auf und glitzert */
  R.mat.emissive.set((STOFFE[this.thema.ringe[(R.def.mat + 6) % 6]] || STOFFE.gold).c);
  this.funkenAmRing(i, 30, '#fff3b0');
  this.anim(3.2, function (t) {
    var s = 1 + Math.sin(t * Math.PI * 8) * 0.18; m.scale.setScalar(s); pfeil.position.y = py + Math.abs(Math.sin(t * Math.PI * 8)) * 0.12;
    if (!R.weg) R.mat.emissiveIntensity = (0.12 + Math.abs(Math.sin(t * Math.PI * 4)) * 0.5) * (t < 0.9 ? 1 : (1 - t) * 10);
  }, function () { if (!R.weg) R.mat.emissiveIntensity = 0; });
};
Welt.prototype.tippAus = function () {
  if (this.tippM) { this.fxG.remove(this.tippM); this.tippM.geometry.dispose(); this.tippM.material.dispose(); this.tippM = null; }
  if (this.tippP) { this.fxG.remove(this.tippP); this.tippP.geometry.dispose(); this.tippP = null; }
};
/* Rosette: der Ring, den man drehen soll, leuchtet golden auf */
Welt.prototype.rosetteTipp = function (i) {
  this.tippAus();
  var rs = this.ros; if (!rs) return;
  var mitte = (rs.innen[i] + rs.aussen[i]) / 2, breite = rs.aussen[i] - rs.innen[i];
  var m = new T.Mesh(new T.RingGeometry(mitte - breite * 0.5, mitte + breite * 0.5, 96, 1), new T.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0.5, depthTest: false, blending: T.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.08; m.renderOrder = 5;
  this.fxG.add(m); this.tippM = m;
  var self = this;
  this.anim(2.6, function (t) { if (self.tippM === m) m.material.opacity = 0.18 + Math.abs(Math.sin(t * Math.PI * 4)) * 0.45; }, function () { if (self.tippM === m) self.tippAus(); });
};
/* Rosette: ein Ring sitzt richtig – Glitzer rundherum */
Welt.prototype.rosetteFunkeln = function (i) {
  var rs = this.ros; if (!rs) return;
  var r = (rs.innen[i] + rs.aussen[i]) / 2;
  for (var q = 0; q < 26; q++) { var a = Math.random() * TAU; this.funken.dazu(Math.cos(a) * r, 0.15, -Math.sin(a) * r, Math.cos(a) * 0.4, 0.8 + Math.random() * 0.8, -Math.sin(a) * 0.4, q % 2 ? this.thema.funkel : '#ffffff', 0.08 + Math.random() * 0.06, 0.6 + Math.random() * 0.4); }
  this.wecke();
};
/* Level-Beginn: die Ringe fallen sanft nacheinander aufs Tablett */
Welt.prototype.einblenden = function () {
  var self = this;
  if (this.rosG) {
    var g = this.rosG;
    this.anim(0.6, function (t) { var e = 1 - Math.pow(1 - t, 3); g.scale.setScalar(0.7 + 0.3 * e); g.rotation.y = (1 - e) * 0.8; g.position.y = (1 - e) * 0.6; });
    return;
  }
  this.ringe.forEach(function (R, n) {
    if (R.weg) return;
    var g = R.gruppe, tk = R.flugTok;
    g.position.y = 1.6; g.scale.setScalar(0.85);
    self.anim(0.55, function (t) {
      if (R.flugTok !== tk) return;
      var b = t < 0.7 ? 1 - Math.pow(1 - t / 0.7, 2) : 1 - Math.sin((t - 0.7) / 0.3 * Math.PI) * 0.06;
      g.position.y = 1.6 * (1 - b); g.scale.setScalar(0.85 + 0.15 * Math.min(1, t * 1.6));
    }, function () { if (R.flugTok === tk) { g.position.y = 0; g.scale.setScalar(1); } }, n * 0.07);
    R.klammern.forEach(function (k) {
      k.g.scale.setScalar(0.001);
      self.anim(0.35, function (t) { k.g.scale.setScalar(Math.max(0.001, t < 0.7 ? t / 0.7 * 1.2 : 1.2 - (t - 0.7) / 0.3 * 0.2)); }, null, n * 0.07 + 0.35);
    });
  });
};

/* ───── kleine Freuden ───── */
Welt.prototype.funkenAmRing = function (i, n, farbe) {
  var R = this.ringe[i]; if (!R) return;
  for (var q = 0; q < n; q++) { var a = Math.random() * TAU; this.funken.dazu(R.cx + Math.cos(a) * R.r, 0.22, -(R.cy + Math.sin(a) * R.r), Math.cos(a) * 0.5, 0.7 + Math.random(), -Math.sin(a) * 0.5, farbe || this.thema.funkel, 0.07 + Math.random() * 0.06, 0.5 + Math.random() * 0.4); }
  this.wecke();
};
Welt.prototype.funkeAn = function (i, w, farbe) {
  var R = this.ringe[i]; if (!R) return;
  var x = R.cx + Math.cos(w + this.dreh) * R.r, z = -(R.cy + Math.sin(w + this.dreh) * R.r);
  for (var q = 0; q < 8; q++) { var a = Math.random() * TAU; this.funken.dazu(x, 0.25, z, Math.cos(a) * 0.4, 0.6 + Math.random() * 0.6, Math.sin(a) * 0.4, farbe || '#fff6c8', 0.07, 0.45); }
  this.wecke();
};
/* Sieg: goldener Sternenregen über dem ganzen Tablett */
Welt.prototype.sieg = function () {
  var b = this.brett || { w: 4, h: 4 }, col = this.thema.funkel, self = this, n = this.handy ? 140 : 240;
  for (var q = 0; q < n; q++) {
    (function (q) {
      self.anim(0.01, function () {}, function () {
        var x = (Math.random() - 0.5) * b.w * 1.1, z = (Math.random() - 0.5) * b.h * 1.1;
        self.funken.dazu(x, 0.1, z, (Math.random() - 0.5) * 1.4, 2.4 + Math.random() * 2.6, (Math.random() - 0.5) * 1.4, q % 4 ? col : ['#ff8fb3', '#9fd4ff', '#b8ffb0'][q % 3], 0.1 + Math.random() * 0.14, 1.2 + Math.random() * 0.9, 2.6);
      }, q * 0.006);
    })(q);
  }
  if (this.rosG) { var g = this.rosG; this.anim(1.4, function (t) { g.rotation.y = -inaus(t) * TAU; g.position.y = Math.sin(t * Math.PI) * 0.25; }); }
};

/* ───── Bild-Rosette ───── */
function rosettenBild(seed, th) {
  /* bemalter Porzellanteller: große Blüten-, Stern- oder Herzformen laufen über alle Ringe –
     so sieht man sofort, welcher Ring noch verdreht ist */
  var R = K.zufall(seed), n = 1024, c = document.createElement('canvas'); c.width = c.height = n;
  var g = c.getContext('2d', { willReadFrequently: true }), m = n / 2;
  var LEUCHT = { gold: '#e2a21a', rose: '#e0577e', silber: '#5f7ea8', platin: '#4f6f9a', rubin: '#d0123a', smaragd: '#109c58', saphir: '#2153d8', amethyst: '#8b3fd8', tuerkis: '#15a9a2', bernstein: '#f08a0c', perle: '#c06a96' };
  var farben = th.ringe.map(function (x) { return LEUCHT[x] || '#d0123a'; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
  var ver = Math.floor(R() * farben.length);
  function fa(i) { return farben[(ver + i) % farben.length]; }
  function hell(hex, t) { var a = hexRgb(hex); return 'rgb(' + a.map(function (v) { return Math.round(v + (255 - v) * t); }).join(',') + ')'; }
  function dunkel(hex, t) { var a = hexRgb(hex); return 'rgb(' + a.map(function (v) { return Math.round(v * (1 - t)); }).join(',') + ')'; }
  var bgv = g.createRadialGradient(m, m, 0, m, m, m);
  bgv.addColorStop(0, '#fffdf8'); bgv.addColorStop(0.75, '#fbf3e4'); bgv.addColorStop(1, '#efe0c4');
  g.fillStyle = bgv; g.fillRect(0, 0, n, n);
  /* zarter Spitzenrand (dreht sich nicht sichtbar – nur schön) */
  g.strokeStyle = hell(fa(2), 0.55); g.lineWidth = 3;
  for (var i = 0; i < 72; i++) { var wq = i / 72 * TAU; g.beginPath(); g.arc(m + Math.cos(wq) * m * 0.955, m + Math.sin(wq) * m * 0.955, 14, 0, TAU); g.stroke(); }
  var P = 5 + Math.floor(R() * 4), art = Math.floor(R() * 3), dreh = R() * TAU, r0 = m * 0.2, r1 = m * 0.93;
  function blatt(w, ra, rb, breite, f1, f2) {
    var x0 = m + Math.cos(w) * ra, y0 = m + Math.sin(w) * ra, x1 = m + Math.cos(w) * rb, y1 = m + Math.sin(w) * rb;
    var nx = -Math.sin(w), ny = Math.cos(w), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    g.beginPath(); g.moveTo(x0, y0);
    g.bezierCurveTo(mx + nx * breite - Math.cos(w) * (rb - ra) * 0.1, my + ny * breite - Math.sin(w) * (rb - ra) * 0.1, x1 + nx * breite * 0.5, y1 + ny * breite * 0.5, x1, y1);
    g.bezierCurveTo(x1 - nx * breite * 0.5, y1 - ny * breite * 0.5, mx - nx * breite - Math.cos(w) * (rb - ra) * 0.1, my - ny * breite - Math.sin(w) * (rb - ra) * 0.1, x0, y0);
    var gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, dunkel(f1, 0.25)); gr.addColorStop(0.55, f1); gr.addColorStop(1, hell(f2, 0.35));
    g.fillStyle = gr; g.fill(); g.strokeStyle = '#c99a2e'; g.lineWidth = 5; g.stroke();
    /* Mittelader */
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + (x1 - x0) * 0.85, y0 + (y1 - y0) * 0.85); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; g.stroke();
  }
  function herz(w, rr, s, f1) {
    g.save(); g.translate(m + Math.cos(w) * rr, m + Math.sin(w) * rr); g.rotate(w + Math.PI / 2);
    g.beginPath(); g.moveTo(0, s * 0.9); g.bezierCurveTo(s * 1.3, -s * 0.1, s * 0.9, -s, 0, -s * 0.42); g.bezierCurveTo(-s * 0.9, -s, -s * 1.3, -s * 0.1, 0, s * 0.9);
    var gr = g.createRadialGradient(-s * 0.3, -s * 0.4, 2, 0, 0, s * 1.2); gr.addColorStop(0, hell(f1, 0.6)); gr.addColorStop(0.5, f1); gr.addColorStop(1, dunkel(f1, 0.35));
    g.fillStyle = gr; g.fill(); g.strokeStyle = '#c99a2e'; g.lineWidth = 5; g.stroke(); g.restore();
  }
  if (art === 0) {          /* große Blüte */
    for (i = 0; i < P; i++) { var w = dreh + i * TAU / P; blatt(w, r0, r1, m * 0.2, fa(i % 2), fa(2)); }
    for (i = 0; i < P; i++) { var w2 = dreh + (i + 0.5) * TAU / P; blatt(w2, m * 0.38, m * 0.74, m * 0.09, LEUCHT.smaragd, LEUCHT.tuerkis); }
  } else if (art === 1) {   /* Stern mit Innenstern */
    [[r1, m * 0.42, fa(0)], [m * 0.66, m * 0.3, fa(1)]].forEach(function (sx, k) {
      g.beginPath();
      for (var q = 0; q < P * 2; q++) { var ww = dreh + q * Math.PI / P + k * Math.PI / P, rr = q % 2 ? sx[1] : sx[0]; if (!q) g.moveTo(m + Math.cos(ww) * rr, m + Math.sin(ww) * rr); else g.lineTo(m + Math.cos(ww) * rr, m + Math.sin(ww) * rr); }
      g.closePath();
      var gr = g.createRadialGradient(m, m, r0, m, m, sx[0]); gr.addColorStop(0, hell(sx[2], 0.5)); gr.addColorStop(0.6, sx[2]); gr.addColorStop(1, dunkel(sx[2], 0.25));
      g.fillStyle = gr; g.fill(); g.strokeStyle = '#c99a2e'; g.lineWidth = 6; g.stroke();
    });
  } else {                  /* Herzkranz in zwei Reihen */
    for (i = 0; i < P; i++) { herz(dreh + i * TAU / P, m * 0.72, m * 0.2, fa(i % 2)); }
    for (i = 0; i < P; i++) { herz(dreh + (i + 0.5) * TAU / P, m * 0.38, m * 0.13, fa(2)); }
  }
  /* goldene Perlenspirale von innen nach außen – sie zeigt beim Drehen besonders deutlich, ob alles passt */
  for (var t = 0; t < 1; t += 0.018) {
    var rr2 = r0 + (r1 - r0) * t, ws = dreh + 0.6 + t * TAU * 1.15;
    var x = m + Math.cos(ws) * rr2, y = m + Math.sin(ws) * rr2, s = 6 + t * 9;
    var pg = g.createRadialGradient(x - s * 0.3, y - s * 0.3, 1, x, y, s);
    pg.addColorStop(0, '#fffbe6'); pg.addColorStop(0.5, '#f2c14a'); pg.addColorStop(1, '#9a6a12');
    g.fillStyle = pg; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
  }
  var tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}
Welt.prototype.ladeRosette = function (L, rot) {
  var k = L.k, innen0 = 0.5, aussen = 2.35, breite = (aussen - innen0) / k, self = this;
  this.dreh = 0;
  var b = { w: aussen * 2 + 0.9, h: aussen * 2 + 0.9 };
  this.brett = b; this.tablett(b);
  var g = this.rosG = new T.Group(); this.ringG.add(g);
  this.rosTex = rosettenBild(L.bild, this.thema);
  this.ros = { innen: [], aussen: [], teile: [] };
  for (var i = 0; i < k; i++) {
    var ri = innen0 + i * breite, ra = ri + breite;
    var geo = new T.RingGeometry(ri + 0.012, ra - 0.012, 128, 2);
    var uv = geo.attributes.uv, pp = geo.attributes.position;
    for (var q = 0; q < uv.count; q++) uv.setXY(q, (pp.getX(q) / aussen + 1) / 2, (pp.getY(q) / aussen + 1) / 2);
    geo.rotateX(-Math.PI / 2);
    var mat = new T.MeshPhysicalMaterial({ map: this.rosTex, roughness: 0.32, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 });
    var t = new T.Group(); t.position.y = 0.03 + i * 0.002;
    var flaeche = new T.Mesh(geo, mat); flaeche.receiveShadow = true; t.add(flaeche);
    var rand = new T.Mesh(new T.TorusGeometry(ra, 0.03, 10, 160), this.matRahmen); rand.rotation.x = -Math.PI / 2; rand.position.y = 0.01; rand.castShadow = true; t.add(rand);
    /* kleine Goldmarke: auf „Leicht“ zeigt sie die richtige Stellung (oben) */
    if (L.d === 0) { var mk = new T.Mesh(this.geoPerle, this.matRahmen); mk.scale.setScalar(0.55); mk.position.set(0, 0.04, -(ri + breite / 2)); t.add(mk); }
    g.add(t);
    this.ros.innen.push(ri); this.ros.aussen.push(ra); this.ros.teile.push(t);
  }
  var innenRand = new T.Mesh(new T.TorusGeometry(innen0, 0.035, 10, 80), this.matRahmen); innenRand.rotation.x = -Math.PI / 2; innenRand.position.y = 0.04; g.add(innenRand);
  var mitte = new T.Mesh(new T.CylinderGeometry(innen0 - 0.02, innen0 - 0.02, 0.05, 48), new T.MeshPhysicalMaterial({ color: this.thema.funkel, metalness: 1, roughness: 0.2 })); mitte.position.y = 0.025; g.add(mitte);
  var stein = new T.Mesh(this.geoStein, this.matDiamant); stein.scale.setScalar(3.2); stein.position.y = 0.2; stein.castShadow = true; g.add(stein);
  if (L.d === 0) { var marke = new T.Mesh(new T.ConeGeometry(0.07, 0.16, 12), this.matRahmen); marke.rotation.x = -Math.PI / 2; marke.position.set(0, 0.06, -(aussen + 0.2)); g.add(marke); }
  /* Kopplungen: kleine Goldbrücken zwischen gekoppelten Ringen (drehen mit dem treibenden Ring) */
  (L.kopplung || []).forEach(function (pq, qi) {
    var t = self.ros.teile[pq[0]], ra = self.ros.aussen[pq[0]];
    var br = new T.Mesh(new T.BoxGeometry(0.06, 0.035, breite * 0.9), self.matRahmen); br.position.set(Math.cos(qi * 2.1) * (ra + breite * 0.05), 0.05, -Math.sin(qi * 2.1) * (ra + breite * 0.05)); br.rotation.y = qi * 2.1 + Math.PI / 2;
    t.add(br);
    var kg = new T.Mesh(self.geoPerle, new T.MeshPhysicalMaterial({ color: ANH_FARBEN[qi % 4], metalness: 0.3, roughness: 0.2, clearcoat: 1 })); kg.scale.setScalar(0.9);
    kg.position.set(Math.cos(qi * 2.1) * (ra + breite * 0.5), 0.06, -Math.sin(qi * 2.1) * (ra + breite * 0.5)); self.ros.teile[pq[1]].add(kg);
    var kg2 = kg.clone(); kg2.position.set(Math.cos(qi * 2.1) * (ra - breite * 0.5), 0.06, -Math.sin(qi * 2.1) * (ra - breite * 0.5)); t.add(kg2);
  });
  for (i = 0; i < k; i++) this.rosetteStellung(i, rot[i]);
  this.einpassen(); this.male();
};
Welt.prototype.rosetteStellung = function (i, kf) {
  var t = this.ros && this.ros.teile[i]; if (!t) return;
  t.rotation.y = -kf * TAU / this.L.schritte;   /* positive Stellung = im Uhrzeigersinn (von oben gesehen) */
};

/* ───── Malen nur bei Bedarf ───── */
Welt.prototype.wecke = function () {
  if (this.laeuft || this.tot) return;
  this.laeuft = true; this.letzt = 0;
  var self = this;
  requestAnimationFrame(function f(t) { self.bild(t, f); });
};
Welt.prototype.halten = function (sek) { this.halt = Math.max(this.halt, sek); this.wecke(); };
Welt.prototype.bild = function (t, f) {
  if (this.tot) return;
  var dt = this.letzt ? Math.min(0.05, (t - this.letzt) / 1000) : 0.016; this.letzt = t;
  var a = this.anims, rest = [];
  for (var i = 0; i < a.length; i++) {
    var x = a[i]; x.t += dt;
    if (x.t < 0) { rest.push(x); continue; }
    var p = Math.min(1, x.t / x.d);
    x.fn(p, dt);
    if (p >= 1) { if (x.fertig) x.fertig(); } else rest.push(x);
  }
  /* während der Schleife neu dazugekommene Bewegungen behalten */
  for (i = a.length; i < this.anims.length; i++) rest.push(this.anims[i]);
  this.anims = rest;
  var funk = this.funken.schritt(dt);
  this.halt = Math.max(0, this.halt - dt);
  this.r.render(this.szene, this.cam);
  if (this.anims.length || funk || this.halt > 0 || this.ziehen) requestAnimationFrame(f);
  else this.laeuft = false;
};
Welt.prototype.male = function () { if (!this.laeuft) { this.r.render(this.szene, this.cam); } };
Welt.prototype.destroy = function () {
  this.tot = true; if (this.ro) this.ro.disconnect();
  this.leeren();
  try { this.r.dispose(); this.r.forceContextLoss(); } catch (e) {}
  if (this.r.domElement.parentNode) this.r.domElement.parentNode.removeChild(this.r.domElement);
};
RZ.welt = { TR: TR, ANH_FARBEN: ANH_FARBEN, STOFFE: STOFFE };
})();
/* 💍 Ring-Zauber – Teil 3: Klänge und Vibration (alles selbst erzeugt, keine Dateien, keine Stimme)
   Feines Rasten beim Drehen wie bei einer Uhrenkrone, helle Glöckchen beim Freikommen (bei Ketten immer eine Stufe höher),
   Klacken der Klammern, Schloss-Klimpern, Fanfare beim Schaffen. Dazu auf Wunsch eine leise Spieluhr-Melodie.
   Vibration: Android über navigator.vibrate, iPhone (ab iOS 18) über einen unsichtbaren Schalter. */
(function () {
'use strict';
var RZ = window.RingZauber = window.RingZauber || {};
/* Glöckchen-Tonleiter (Dur-Pentatonik) – Kettenreaktionen klettern sie hinauf */
var LEITER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31];
function hz(halbton) { return 523.25 * Math.pow(2, halbton / 12); }

function Ton() { this.an = true; this.musik = false; this.vib = true; this.A = null; this.zeit = {}; this.laut = 0.85; this.mT = 0; }
Ton.prototype.ac = function () {
  if (!this.A) {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    var A = this.A = new AC();
    this.komp = A.createDynamicsCompressor(); this.komp.threshold.value = -14; this.komp.ratio.value = 5;
    this.haupt = A.createGain(); this.haupt.gain.value = this.laut;
    /* etwas Raum: kurzer, weicher Nachhall (selbst gerechnet) */
    var n = Math.floor(A.sampleRate * 1.4), ib = A.createBuffer(2, n, A.sampleRate);
    for (var k = 0; k < 2; k++) { var d = ib.getChannelData(k); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    this.hall = A.createConvolver(); this.hall.buffer = ib;
    this.hallG = A.createGain(); this.hallG.gain.value = 0.22;
    this.haupt.connect(this.komp); this.haupt.connect(this.hall); this.hall.connect(this.hallG); this.hallG.connect(this.komp);
    this.komp.connect(A.destination);
    var m = A.sampleRate, b = A.createBuffer(1, m, m), dd = b.getChannelData(0);
    for (i = 0; i < m; i++) dd[i] = Math.random() * 2 - 1;
    this.rausch = b;
  }
  if (this.A.state === 'suspended') try { this.A.resume(); } catch (e) {}
  return this.A;
};
Ton.prototype.darf = function (k, ab) { var t = this.A.currentTime; if (this.zeit[k] && t - this.zeit[k] < ab) return false; this.zeit[k] = t; return true; };
Ton.prototype.osz = function (typ, f0, f1, t0, dauer, laut, ziel) {
  var A = this.A, o = A.createOscillator(), g = A.createGain();
  o.type = typ; o.frequency.setValueAtTime(f0, t0); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dauer);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut, t0 + Math.min(0.006, dauer * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
  o.connect(g); g.connect(ziel || this.haupt); o.start(t0); o.stop(t0 + dauer + 0.02);
};
Ton.prototype.krach = function (t0, dauer, laut, typ, f0, f1, q) {
  var A = this.A, s = A.createBufferSource(), fl = A.createBiquadFilter(), g = A.createGain();
  s.buffer = this.rausch; s.loop = true;
  fl.type = typ || 'bandpass'; fl.frequency.setValueAtTime(f0, t0); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t0 + dauer); fl.Q.value = q || 1;
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut, t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
  s.connect(fl); fl.connect(g); g.connect(this.haupt); s.start(t0, Math.random() * 0.5); s.stop(t0 + dauer + 0.02);
};
/* Glocke: Grundton + unharmonische Obertöne wie bei einer echten kleinen Glocke */
Ton.prototype.glocke = function (f, t0, laut, lang) {
  lang = lang || 1.2;
  this.osz('sine', f, f, t0, lang, laut);
  this.osz('sine', f * 2.76, f * 2.76, t0, lang * 0.45, laut * 0.32);
  this.osz('sine', f * 5.4, f * 5.4, t0, lang * 0.22, laut * 0.16);
  this.osz('triangle', f * 2, f * 2, t0, lang * 0.3, laut * 0.12);
};
Ton.prototype.spiel = function (art, x) {
  if (!this.an) return;
  var A = this.ac(); if (!A) return;
  var t = A.currentTime, i, f;
  try {
    switch (art) {
      case 'raste':   /* Klick beim Drehen – fein wie eine Uhrenkrone */
        if (!this.darf('raste', 0.025)) return;
        this.krach(t, 0.025, 0.12, 'bandpass', 4200 + Math.random() * 600, 0, 6);
        this.osz('square', 2400, 1800, t, 0.012, 0.018);
        break;
      case 'dreh':    /* Antippen: kurzes Sirren beim Drehen */
        this.krach(t, 0.18, 0.035, 'bandpass', 1800, 5200, 3);
        for (i = 0; i < (x || 2); i++) { this.krach(t + 0.03 + i * 0.05, 0.022, 0.09, 'bandpass', 4300, 0, 6); }
        break;
      case 'klack':   /* ein Haken öffnet sich (Lücke trifft genau) */
        this.krach(t, 0.05, 0.2, 'bandpass', 2600, 1400, 3); this.osz('triangle', 1250, 900, t, 0.06, 0.06);
        break;
      case 'frei':    /* Ring kommt frei – Glöckchen, mit jeder Kette eine Stufe höher */
        f = hz(LEITER[Math.min(LEITER.length - 1, x || 0)]);
        this.glocke(f, t, 0.13, 1.3);
        this.krach(t, 0.35, 0.03, 'highpass', 6000);
        this.krach(t + 0.05, 0.5, 0.035, 'bandpass', 1200, 5000, 1.5);   /* Davonfliegen */
        break;
      case 'kette':   /* glitzernder Lauf bei einer Kettenreaktion */
        for (i = 0; i < 6; i++) this.osz('sine', hz(LEITER[i + (x || 0)] + 12), 0, t + i * 0.045, 0.3, 0.04);
        break;
      case 'stein':   /* auf den Steinring getippt */
        this.osz('sine', 190, 120, t, 0.18, 0.18); this.krach(t, 0.09, 0.12, 'lowpass', 900, 300, 1);
        break;
      case 'zu':      /* Schloss noch zu */
        this.krach(t, 0.05, 0.16, 'bandpass', 1800, 900, 4); this.krach(t + 0.09, 0.05, 0.14, 'bandpass', 1500, 800, 4); this.osz('triangle', 300, 220, t, 0.12, 0.07);
        break;
      case 'schluessel':
        for (i = 0; i < 5; i++) this.krach(t + i * 0.06, 0.04, 0.08, 'bandpass', 5000 + i * 300, 0, 8);
        break;
      case 'auf':     /* Schloss springt auf */
        this.krach(t, 0.06, 0.22, 'bandpass', 2200, 1200, 3);
        this.glocke(hz(12), t + 0.08, 0.09, 0.9); this.glocke(hz(19), t + 0.18, 0.08, 1.1);
        break;
      case 'tipp':
        this.glocke(hz(16), t, 0.06, 0.7); this.glocke(hz(21), t + 0.1, 0.05, 0.8);
        break;
      case 'zurueck':
        this.krach(t, 0.16, 0.04, 'bandpass', 4500, 1400, 2); this.osz('sine', 700, 520, t, 0.12, 0.05);
        break;
      case 'rosette':  /* Bild-Ring rastet ein */
        this.krach(t, 0.03, 0.12, 'bandpass', 2600, 0, 5); this.osz('sine', 880, 880, t, 0.08, 0.03);
        break;
      case 'passt':    /* ein Bild-Ring sitzt richtig */
        this.glocke(hz(LEITER[Math.min(10, x || 0) + 2]), t, 0.08, 1);
        break;
      case 'knopf':
        this.osz('sine', 660, 990, t, 0.06, 0.05);
        break;
      case 'sieg':     /* kleine Fanfare + Glockenregen */
        var fan = [[0, 0], [4, 0.13], [7, 0.26], [12, 0.39], [16, 0.62]];
        fan.forEach(function (n, k) { this.glocke(hz(n[0]), t + n[1], k === 4 ? 0.14 : 0.1, k === 4 ? 2.2 : 1); this.osz('triangle', hz(n[0] - 12), 0, t + n[1], 0.35, 0.05); }, this);
        for (i = 0; i < 12; i++) this.osz('sine', hz(LEITER[(i * 3) % LEITER.length] + 12), 0, t + 0.8 + i * 0.07, 0.4, 0.03);
        break;
      case 'stern':
        this.glocke(hz([12, 16, 19][x || 0]), t, 0.1, 1.2);
        this.krach(t, 0.3, 0.03, 'highpass', 7000);
        break;
      case 'neu':      /* neues Element vorgestellt */
        [0, 7, 12, 16].forEach(function (n, k) { this.glocke(hz(n + 7), t + k * 0.09, 0.06, 0.9); }, this);
        break;
    }
  } catch (e) {}
};

/* ───── Vibration (nur kurz und fein) ───── */
var iosSchalter = null;
function iosTick() {
  try {
    if (!iosSchalter) {
      var l = document.createElement('label'); l.setAttribute('aria-hidden', 'true');
      l.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
      var c = document.createElement('input'); c.type = 'checkbox'; c.setAttribute('switch', ''); c.tabIndex = -1;
      l.appendChild(c); document.body.appendChild(l); iosSchalter = l;
    }
    iosSchalter.click();
  } catch (e) {}
}
var IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
Ton.prototype.ruck = function (art) {
  /* erst nach dem ersten echten Fingertipp (vorher lassen die Browser es eh nicht zu) */
  if (!this.vib || !this.beruehrt) return;
  var ms = { raste: 6, klack: 12, frei: 22, sieg: [30, 60, 30, 60, 50], zu: [14, 40, 14], tipp: 8, knopf: 8 }[art] || 8;
  if (navigator.vibrate && !IOS) { try { navigator.vibrate(ms); } catch (e) {} return; }
  if (IOS) {
    var n = Array.isArray(ms) ? Math.ceil(ms.length / 2) : 1;
    for (var i = 0; i < n; i++) setTimeout(iosTick, i * 90);
  }
};

/* ───── leise Spieluhr (auf Wunsch) ───── */
var LIED = [[12, 1], [16, 1], [19, 1], [24, 2], [21, 1], [19, 1], [16, 2], [14, 1], [16, 1], [19, 1], [12, 2], [14, 1], [16, 1], [14, 1], [9, 1], [12, 3],
  [19, 1], [21, 1], [24, 1], [26, 2], [24, 1], [21, 1], [19, 2], [16, 1], [19, 1], [21, 1], [16, 2], [14, 1], [12, 1], [14, 1], [7, 1], [12, 3]];
Ton.prototype.musikAn = function (an) {
  this.musik = !!an;
  clearInterval(this.mT); this.mT = 0;
  if (!this.musik || !this.an) return;
  var A = this.ac(); if (!A) return;
  var self = this, schlag = 0.36, pos = 0, naechst = A.currentTime + 0.3;
  if (!this.musikG) { this.musikG = A.createGain(); this.musikG.gain.value = 0.38; this.musikG.connect(this.haupt); }
  this.mT = setInterval(function () {
    if (!self.musik || !self.an || !self.A || document.hidden) return;
    var jetzt = self.A.currentTime;
    if (naechst < jetzt) naechst = jetzt + 0.05;
    while (naechst < jetzt + 0.6) {
      var n = LIED[pos % LIED.length];
      var f = hz(n[0] - 5);
      self.osz('sine', f, f, naechst, 1.6, 0.05, self.musikG);
      self.osz('sine', f * 3.01, f * 3.01, naechst, 0.5, 0.012, self.musikG);
      if (pos % 4 === 0) self.osz('sine', f / 2, f / 2, naechst, 1.8, 0.025, self.musikG);
      naechst += n[1] * schlag;
      pos++;
      if (pos % LIED.length === 0) naechst += schlag * 6;   /* Atempause nach jedem Durchgang */
    }
  }, 200);
};
Ton.prototype.schlafen = function () { if (this.A && this.A.state === 'running') try { this.A.suspend(); } catch (e) {} };
Ton.prototype.wach = function () { if (this.A && this.A.state === 'suspended') try { this.A.resume(); } catch (e) {} };
Ton.prototype.zu = function () { clearInterval(this.mT); if (this.A) try { this.A.close(); } catch (e) {} this.A = null; };
RZ.Ton = Ton;
})();
/* 💍 Ring-Zauber – Teil 4: Bedienung, Menüs, Spielstand (13.12.2026)
   Antippen dreht einen Ring bis zur nächsten Stelle, an der er festhängt; Festhalten und Ziehen dreht ihn frei
   (rastet fein ein, mit Klick und Vibration). Zurück, Tipp und Neu gibt es immer – nichts kann schiefgehen.
   Vier Schwierigkeiten mit eigenem Fortschritt, 9999 Level (und weiter), Rätsel des Tages, Bild-Rosetten als Bonus. */
(function () {
'use strict';
var RZ = window.RingZauber = window.RingZauber || {};
var K, TAU = Math.PI * 2;
var EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
var TITEL = '"SpielSchrift",ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif';

var CSS = '' +
  '.rz{position:absolute;inset:0;overflow:hidden;font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;background:#14050b}' +
  '.rz *{box-sizing:border-box}' +
  '.rz :where(button){font:inherit;color:inherit;cursor:pointer;border:0;margin:0;padding:0;background:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
  '.rz-3d{position:absolute;left:0;top:0;display:block;touch-action:none}' +
  '.rz-vign{position:absolute;inset:0;pointer-events:none;background:radial-gradient(120% 90% at 50% 48%,rgba(0,0,0,0) 55%,rgba(0,0,0,.42) 100%)}' +
  /* oben */
  '.rz-oben{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top)) 10px 8px;background:linear-gradient(rgba(20,6,12,.72),rgba(20,6,12,.38) 70%,rgba(20,6,12,0));pointer-events:none}' +
  '.rz-oben>*{pointer-events:auto}' +
  '.rz-kn{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;min-width:58px;height:54px;padding:0 8px;border-radius:16px;background:linear-gradient(rgba(255,255,255,.2),rgba(255,255,255,.06));border:1.5px solid rgba(255,226,150,.55);box-shadow:0 3px 10px rgba(0,0,0,.3),inset 0 1px 0 rgba(255,255,255,.35);font-size:12px;font-weight:800;line-height:1.1}' +
  '.rz-kn i{font-style:normal;font-size:21px;line-height:1;font-family:' + EMO + '}' +
  '.rz-kn:active{transform:translateY(2px)}' +
  '.rz-mitte{flex:1;min-width:0;text-align:center}' +
  '.rz-lv{display:block;font-family:' + TITEL + ';font-weight:400;font-size:26px;line-height:1.05;letter-spacing:.02em;color:#ffe9a8;text-shadow:0 2px 0 rgba(0,0,0,.45),0 0 14px rgba(255,200,90,.35);white-space:nowrap}' +
  '.rz-un{display:block;font-size:12.5px;font-weight:800;opacity:.92;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 2px rgba(0,0,0,.6)}' +
  '.rz-zug{min-width:64px;height:54px;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(0,0,0,.32);border:1.5px solid rgba(255,226,150,.4)}' +
  '.rz-zug b{font-family:' + TITEL + ';font-weight:400;font-size:24px;line-height:1;color:#fff}' +
  '.rz-zug small{font-size:11px;font-weight:800;opacity:.85}' +
  '.rz-ziel{position:absolute;left:50%;top:calc(70px + env(safe-area-inset-top));transform:translateX(-50%);padding:4px 13px;border-radius:14px;background:rgba(0,0,0,.36);border:1px solid rgba(255,226,150,.35);font-size:13px;font-weight:800;white-space:nowrap;pointer-events:none;text-shadow:0 1px 2px rgba(0,0,0,.5)}' +
  '.rz-ziel:empty{display:none}' +
  /* unten */
  '.rz-unten{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:center;gap:12px;padding:10px 12px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(rgba(20,6,12,0),rgba(20,6,12,.45) 35%,rgba(20,6,12,.75));pointer-events:none}' +
  '.rz-unten>*{pointer-events:auto}' +
  '.rz-gk{position:relative;flex:1 1 0;max-width:150px;height:70px;border-radius:22px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:linear-gradient(var(--k1,#c9365c),var(--k2,#8a1636));box-shadow:0 5px 0 var(--k3,#5a0a20),0 10px 18px rgba(0,0,0,.35),inset 0 1.5px 0 rgba(255,255,255,.45);border:1.5px solid rgba(255,226,150,.6);font-size:14.5px;font-weight:800;text-shadow:0 1px 0 rgba(0,0,0,.35)}' +
  '.rz-gk::before{content:"";position:absolute;left:6px;right:6px;top:3px;height:42%;border-radius:18px 18px 40% 40%/18px 18px 10px 10px;background:linear-gradient(rgba(255,255,255,.38),rgba(255,255,255,0));pointer-events:none}' +
  '.rz-gk i{font-style:normal;font-size:25px;line-height:1;font-family:' + EMO + '}' +
  '.rz-gk:active{transform:translateY(4px);box-shadow:0 1px 0 var(--k3,#5a0a20),inset 0 1.5px 0 rgba(255,255,255,.45)}' +
  '.rz-gk[disabled]{filter:grayscale(.7) brightness(.8);opacity:.6}' +
  '.rz-gk.rz-tippk{--k1:#ffcf4a;--k2:#e09a12;--k3:#9a5f06;color:#3a1c00;text-shadow:0 1px 0 rgba(255,255,255,.45)}' +
  '.rz-gk.rz-neuk{--k1:#5aa6e8;--k2:#2b6cb8;--k3:#173f78}' +
  '.rz-gk .rz-z{font-style:normal;position:absolute;top:-7px;right:-5px;min-width:24px;height:24px;padding:0 6px;border-radius:12px;background:#fff;color:#8a1636;font-size:13px;font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 5px rgba(0,0,0,.3);text-shadow:none}' +
  '.rz-gk .rz-z:empty{display:none}' +
  /* Hinweis, Banner, Lob */
  '.rz-hinw{position:absolute;left:50%;bottom:calc(98px + env(safe-area-inset-bottom));transform:translateX(-50%);max-width:92%;padding:9px 16px;border-radius:16px;background:rgba(30,10,18,.88);border:1.5px solid rgba(255,226,150,.55);font-size:15px;font-weight:800;text-align:center;box-shadow:0 6px 18px rgba(0,0,0,.35);pointer-events:none;opacity:0;transition:opacity .25s,transform .25s}' +
  '.rz-hinw.an{opacity:1;transform:translateX(-50%) translateY(-6px)}' +
  '.rz-banner{position:absolute;left:0;right:0;top:34%;text-align:center;pointer-events:none;opacity:0}' +
  '.rz-banner.an{animation:rzBanner 2.1s ease-out both}' +
  '.rz-banner b{display:block;font-family:' + TITEL + ';font-weight:400;font-size:52px;line-height:1;color:#ffe9a8;text-shadow:0 3px 0 #6a3b05,0 6px 18px rgba(0,0,0,.55)}' +
  '.rz-banner small{display:inline-block;margin-top:8px;padding:5px 14px;border-radius:14px;background:rgba(0,0,0,.42);font-size:16px;font-weight:800}' +
  '@keyframes rzBanner{0%{opacity:0;transform:scale(.6)}14%{opacity:1;transform:scale(1.06)}22%{transform:scale(1)}78%{opacity:1}100%{opacity:0;transform:translateY(-20px)}}' +
  '.rz-lob{position:absolute;left:50%;top:40%;pointer-events:none;font-family:' + TITEL + ';font-weight:400;font-size:46px;white-space:nowrap;background:linear-gradient(#fff 15%,#ffe07a 55%,#f2a51e);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 #7a3c06) drop-shadow(0 6px 10px rgba(0,0,0,.45));animation:rzLob 1.3s cubic-bezier(.2,1.4,.4,1) both}' +
  '@keyframes rzLob{0%{opacity:0;transform:translate(-50%,-50%) scale(.3) rotate(-8deg)}22%{opacity:1;transform:translate(-50%,-50%) scale(1.12) rotate(-3deg)}35%{transform:translate(-50%,-50%) scale(1) rotate(-3deg)}75%{opacity:1}100%{opacity:0;transform:translate(-50%,-90%) scale(.95) rotate(-3deg)}}' +
  /* Fenster */
  '.rz-ov{position:absolute;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(18,4,10,.5);animation:rzRein .25s ease-out both}' +
  '.rz-ov[hidden]{display:none}' +
  '@keyframes rzRein{from{opacity:0}}' +
  '.rz-blatt{position:relative;width:100%;max-width:440px;max-height:100%;overflow-y:auto;border-radius:26px;padding:20px 18px 18px;color:#3a1020;background:linear-gradient(#fffaf0,#f6e7cf);border:3px solid #d9b25c;box-shadow:0 0 0 2px #fff6dd inset,0 18px 40px rgba(0,0,0,.45);animation:rzBlatt .38s cubic-bezier(.2,1.4,.4,1) both;text-align:center}' +
  '@keyframes rzBlatt{from{transform:scale(.7) translateY(30px);opacity:0}}' +
  '.rz-blatt h2{margin:0 0 4px;font-family:' + TITEL + ';font-weight:400;font-size:32px;line-height:1.05;color:#8a1636;letter-spacing:.02em}' +
  '.rz-blatt p{margin:6px 0;font-size:15.5px;font-weight:700;line-height:1.35}' +
  '.rz-blatt .rz-gross{font-size:58px;line-height:1;font-family:' + EMO + ';margin:4px 0}' +
  '.rz-reihe{display:flex;flex-direction:column;gap:10px;margin-top:14px}' +
  '.rz-wk{position:relative;min-height:58px;border-radius:19px;display:flex;align-items:center;justify-content:center;gap:10px;padding:8px 14px;font-family:' + TITEL + ';font-weight:400;font-size:23px;letter-spacing:.02em;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.28);background:linear-gradient(var(--k1,#59d17a),var(--k2,#249a4a));box-shadow:0 5px 0 var(--k3,#146a30),0 8px 14px rgba(0,0,0,.22),inset 0 1.5px 0 rgba(255,255,255,.5)}' +
  '.rz-wk i{font-style:normal;font-family:' + EMO + ';font-size:24px}' +
  '.rz-wk:active{transform:translateY(4px);box-shadow:0 1px 0 var(--k3,#146a30),inset 0 1.5px 0 rgba(255,255,255,.5)}' +
  '.rz-wk.rz-2{--k1:#e2557a;--k2:#a61e45;--k3:#6a0e2a}' +
  '.rz-wk.rz-3{--k1:#6aaef0;--k2:#2e6cc0;--k3:#18427e}' +
  '.rz-wk.rz-4{--k1:#c9a3ee;--k2:#8a56c8;--k3:#56308a}' +
  '.rz-wk.rz-klein{min-height:48px;font-size:19px}' +
  '.rz-zwei{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
  /* Sterne */
  '.rz-sterne{display:flex;justify-content:center;gap:4px;margin:6px 0 4px}' +
  '.rz-sterne i{font-style:normal;font-family:' + EMO + ';font-size:52px;line-height:1;filter:grayscale(1) opacity(.28)}' +
  '.rz-sterne i:nth-child(2){font-size:64px;transform:translateY(-8px)}' +
  '.rz-sterne i.an{filter:drop-shadow(0 4px 6px rgba(200,120,0,.45));animation:rzStern .55s cubic-bezier(.2,1.7,.4,1) both}' +
  '@keyframes rzStern{from{transform:scale(0) rotate(-40deg)}}' +
  '.rz-sterne i:nth-child(2).an{animation-name:rzStern2}' +
  '@keyframes rzStern2{from{transform:translateY(-8px) scale(0) rotate(-40deg)}to{transform:translateY(-8px)}}' +
  '.rz-info{display:inline-block;margin:2px 0 4px;padding:5px 12px;border-radius:12px;background:rgba(138,22,54,.09);font-size:14.5px;font-weight:800}' +
  /* Level-Karte */
  '.rz-kopf{display:flex;align-items:center;gap:8px;margin:4px 0 10px}' +
  '.rz-kopf .rz-pf{flex:none;width:48px;height:48px;border-radius:15px;background:linear-gradient(#fff,#f1dcb8);border:2px solid #d9b25c;font-size:22px;font-weight:900;color:#8a1636}' +
  '.rz-kopf .rz-pf[disabled]{opacity:.3}' +
  '.rz-kopf div{flex:1;min-width:0}' +
  '.rz-kopf b{display:block;font-family:' + TITEL + ';font-weight:400;font-size:21px;color:#8a1636;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.rz-kopf small{font-size:12.5px;font-weight:800;opacity:.75}' +
  '.rz-gitter{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}' +
  '.rz-lk{position:relative;aspect-ratio:1/1.08;border-radius:15px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(var(--t1),var(--t2));color:#fff;box-shadow:0 3px 0 rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.4);border:1.5px solid rgba(255,226,150,.7)}' +
  '.rz-lk b{font-family:' + TITEL + ';font-weight:400;font-size:19px;line-height:1;text-shadow:0 1.5px 0 rgba(0,0,0,.35)}' +
  '.rz-lk small{font-size:10px;letter-spacing:-1px;line-height:1;margin-top:3px;font-family:' + EMO + '}' +
  '.rz-lk.rz-zu{filter:grayscale(.85);opacity:.45}' +
  '.rz-lk.rz-jetzt{outline:3px solid #ffcf4a;outline-offset:1px;animation:rzJetzt 1.2s ease-in-out 3 alternate}' +
  '@keyframes rzJetzt{to{transform:scale(1.07)}}' +
  '.rz-lk .rz-bon{position:absolute;top:-6px;right:-5px;font-size:15px;font-family:' + EMO + '}' +
  /* Schwierigkeit */
  '.rz-stufe{display:flex;align-items:center;gap:12px;width:100%;padding:10px 14px;border-radius:18px;background:linear-gradient(#fff,#f3e2c4);border:2px solid #e2c98e;text-align:left;color:#3a1020;box-shadow:0 3px 0 #d6b878}' +
  '.rz-stufe i{font-style:normal;font-family:' + EMO + ';font-size:32px}' +
  '.rz-stufe b{display:block;font-family:' + TITEL + ';font-weight:400;font-size:21px;color:#8a1636}' +
  '.rz-stufe small{display:block;font-size:12.5px;font-weight:800;opacity:.8}' +
  '.rz-stufe.rz-gew{border-color:#c41e4f;box-shadow:0 0 0 3px rgba(196,30,79,.25),0 3px 0 #b0164a;background:linear-gradient(#fff4f6,#ffd9e2)}' +
  /* Schalter */
  '.rz-sch{display:flex;align-items:center;gap:12px;width:100%;padding:11px 12px;border-radius:16px;background:#fff;border:1.5px solid #ead7b0;text-align:left;font-size:16px;font-weight:800;color:#3a1020}' +
  '.rz-sch i{font-style:normal;font-family:' + EMO + ';font-size:24px}' +
  '.rz-sch span{flex:1}' +
  '.rz-sch u{position:relative;flex:none;width:58px;height:32px;border-radius:16px;background:#cdbfae;transition:background .2s;text-decoration:none}' +
  '.rz-sch u::after{content:"";position:absolute;left:3px;top:3px;width:26px;height:26px;border-radius:50%;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.25);transition:transform .2s}' +
  '.rz-sch.an u{background:#3fb45f}.rz-sch.an u::after{transform:translateX(26px)}' +
  /* Hilfe */
  '.rz-hilfe{display:flex;flex-direction:column;gap:9px;margin-top:8px;text-align:left}' +
  '.rz-hilfe div{display:flex;gap:11px;align-items:flex-start;padding:9px 11px;border-radius:15px;background:#fff;border:1.5px solid #ead7b0}' +
  '.rz-hilfe i{font-style:normal;font-family:' + EMO + ';font-size:28px;line-height:1.1;flex:none}' +
  '.rz-hilfe p{margin:0;font-size:14.5px}' +
  '.rz-hilfe b{color:#8a1636}' +
  '.rz-x{position:absolute;top:10px;right:10px;width:42px;height:42px;border-radius:50%;background:#f1dcb8;color:#8a1636;font-size:22px;font-weight:900;display:flex;align-items:center;justify-content:center}' +
  '.rz-tag{display:inline-block;padding:3px 10px;border-radius:10px;background:#3fb45f;color:#fff;font-size:12px;font-weight:900;margin-left:6px}' +
  /* schmal und quer */
  '.rz-eng .rz-kn{min-width:50px;padding:0 6px}' +
  '.rz-eng .rz-lv{font-size:22px}' +
  '.rz-eng .rz-gk{height:64px;font-size:13.5px}' +
  '@media (max-height:560px){.rz-gk{height:56px}.rz-gk i{font-size:21px}.rz-kn{height:46px}.rz-zug{height:46px}.rz-ziel{top:calc(58px + env(safe-area-inset-top))}}';

function cssLaden() {
  if (document.getElementById('rz-stil')) return;
  var s = document.createElement('style'); s.id = 'rz-stil'; s.textContent = CSS; document.head.appendChild(s);
}
function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function heller(hex, t) {
  var n = parseInt(String(hex).replace('#', ''), 16), a = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 'rgb(' + a.map(function (v) { return Math.round(v + (255 - v) * t); }).join(',') + ')';
}

/* Ring im Startbild (SVG): drei verschlungene Ringe mit Lücke */
var FIGUR = '<svg viewBox="0 0 120 120" aria-hidden="true"><defs>' +
  '<linearGradient id="rzG1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6c8"/><stop offset=".45" stop-color="#f6c453"/><stop offset="1" stop-color="#a8690f"/></linearGradient>' +
  '<linearGradient id="rzG2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd0dc"/><stop offset=".5" stop-color="#e0577e"/><stop offset="1" stop-color="#7a1030"/></linearGradient>' +
  '<linearGradient id="rzG3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d6e8ff"/><stop offset=".5" stop-color="#3f7be0"/><stop offset="1" stop-color="#173a8a"/></linearGradient></defs>' +
  '<g fill="none" stroke-linecap="round" stroke-width="11">' +
  '<path d="M40 30 A27 27 0 1 0 64 34" stroke="url(#rzG2)"/>' +
  '<path d="M84 52 A27 27 0 1 0 74 86" stroke="url(#rzG3)"/>' +
  '<path d="M38 86 A27 27 0 1 1 72 68" stroke="url(#rzG1)"/></g>' +
  '<circle cx="64" cy="34" r="6.5" fill="#fff8ec"/><circle cx="40" cy="30" r="6.5" fill="#fff8ec"/>' +
  '<path d="M60 14l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#fff"/></svg>';

function start(container, opts) {
  K = RZ.kern; opts = opts || {};
  var KEY = opts.speicher || 'spiele-ecke-ringe';
  cssLaden(); if (window.SpielStartbild) window.SpielStartbild.schriftLaden();
  var wurzel = document.createElement('div'); wurzel.className = 'rz';
  container.appendChild(wurzel);

  /* ===== Spielstand ===== */
  function leer() { return { v: 1, d: 1, lv: [1, 1, 1, 1], st: ['', '', '', ''], tag: {}, kennt: {}, ton: true, musik: false, vib: true, lauf: null, gespielt: 0, tipps: 0 }; }
  function laden() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!s || typeof s !== 'object' || s.v !== 1) s = leer();
    var l = leer(); for (var k in l) if (s[k] === undefined || (s[k] === null && l[k] !== null) || (l[k] !== null && typeof s[k] !== typeof l[k])) s[k] = l[k];
    if (!(s.d >= 0 && s.d <= 3)) s.d = 1;
    for (var i = 0; i < 4; i++) { if (!(s.lv[i] >= 1)) s.lv[i] = 1; if (typeof s.st[i] !== 'string') s.st[i] = ''; }
    return s;
  }
  var S = laden();
  function sternVon(d, n) { var c = S.st[d].charCodeAt(n - 1); return c >= 48 && c <= 51 ? c - 48 : 0; }
  function sternSetzen(d, n, s) {
    var t = S.st[d]; while (t.length < n) t += '0';
    if (s > sternVon(d, n)) S.st[d] = t.slice(0, n - 1) + s + t.slice(n);
    else S.st[d] = t;
  }
  function sterneGesamt(d) { var t = S.st[d], s = 0; for (var i = 0; i < t.length; i++) s += (t.charCodeAt(i) - 48) || 0; return s; }
  function alleSterne() { return sterneGesamt(0) + sterneGesamt(1) + sterneGesamt(2) + sterneGesamt(3); }
  function kurzText() { return '💍 Nivel ' + S.lv[S.d] + ' · ' + K.STUFEN[S.d].name; }
  var speicherT = 0;
  function speichern() {
    if (dead) return;
    try {
      S.lauf = (modus === 'spiel' && L && !fertig && (zuege > 0 || weg)) ? { n: L.n, d: L.d, tag: L.tag || 0, rot: rot.slice(), weg: weg, z: zuege, t: tipps } : (modus === 'spiel' ? null : S.lauf);
      S.kurz = kurzText();
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {}
  }

  /* ===== Welt, Ton ===== */
  var W = new RZ.Welt(wurzel), ton = new RZ.Ton();
  ton.an = !!S.ton; ton.vib = !!S.vib;
  wurzel.insertAdjacentHTML('beforeend',
    '<div class="rz-vign"></div>' +
    '<div class="rz-oben"><button type="button" class="rz-kn" data-a="menue" title="Menú: elegir nivel, dificultad, ajustes"><i>☰</i><span>Menú</span></button>' +
      '<div class="rz-mitte"><b class="rz-lv"></b><span class="rz-un"></span></div>' +
      '<div class="rz-zug" title="Cuántas veces has girado hasta ahora"><b>0</b><small>Jugadas</small></div></div>' +
    '<div class="rz-ziel"></div>' +
    '<div class="rz-unten">' +
      '<button type="button" class="rz-gk" data-a="zurueck" title="Deshacer la última jugada"><i>↩️</i><span>Deshacer</span></button>' +
      '<button type="button" class="rz-gk rz-tippk" data-a="tipp" title="Te muestra una buena jugada"><i>💡</i><span>Pista</span><em class="rz-z"></em></button>' +
      '<button type="button" class="rz-gk rz-neuk" data-a="neu" title="Empezar el nivel de nuevo"><i>🔄</i><span>Reiniciar</span></button></div>' +
    '<div class="rz-hinw"></div><div class="rz-banner"><b></b><small></small></div><div class="rz-ov" hidden></div>');
  function q(s) { return wurzel.querySelector(s); }
  var UI = { oben: q('.rz-oben'), unten: q('.rz-unten'), lv: q('.rz-lv'), un: q('.rz-un'), zug: q('.rz-zug b'), ziel: q('.rz-ziel'), hinw: q('.rz-hinw'),
    banner: q('.rz-banner'), ov: q('.rz-ov'), zur: q('[data-a=zurueck]'), tipp: q('[data-a=tipp]'), neu: q('[data-a=neu]'), tippZ: q('.rz-z') };

  /* ===== Größe ===== */
  function groesse() {
    var b = wurzel.getBoundingClientRect(); if (!b.width) return;
    wurzel.classList.toggle('rz-eng', b.width < 400);
    var ob = UI.oben.getBoundingClientRect(), un = UI.unten.getBoundingClientRect();
    W.raender = { oben: Math.round(ob.bottom - b.top) + (UI.ziel.textContent ? 30 : 6), unten: Math.round(b.bottom - un.top) + 4, seite: b.width < 500 ? 6 : 20 };
    W.groesse(); W.einpassen(); W.male();
  }

  /* ===== Spiel-Zustand ===== */
  var modus = 'start', L = null, P = null, rot = [], weg = 0, zuege = 0, tipps = 0, fertig = false, verlauf = [], dead = false;
  var vis = [];          /* sichtbare (gleitende) Stellung je Gruppe */
  var tok = [];          /* laufende Dreh-Bewegung je Gruppe */
  var startBild = null, ovArt = '';

  var spielNr = 0;   /* zählt jeden Levelstart – verspätete Sieg-Meldungen eines alten Levels werden so ignoriert */
  function levelLaden(n, d, tag, lauf) {
    spielNr++;
    ovZu(); W.tippAus();
    L = tag ? K.tagesLevel(tag, d) : K.level(n, d);
    fertig = false; verlauf = []; zuege = 0; tipps = 0; weg = 0;
    if (L.art === 'rosette') { rot = L.start.slice(); P = null; }
    else { P = K.vorbereiten(L); rot = L.start.slice(); }
    if (lauf && lauf.rot && lauf.rot.length === rot.length) { rot = lauf.rot.slice(); weg = lauf.weg | 0; zuege = lauf.z | 0; tipps = lauf.t | 0; }
    vis = rot.slice(); tok = rot.map(function () { return 0; });
    modus = 'spiel';
    W.ladeLevel(L, rot, weg);
    W.einblenden && W.einblenden();
    ui(); groesse();
    S.gespielt++;
    speichern();
  }
  function levelStarten(n, d, lauf) {
    var info = K.levelInfo(n, d), alteWelt = L && L.info ? L.info.themaNr : -1;
    levelLaden(n, d, 0, lauf);
    var neu = info.neu && !S.kennt[info.neu.id] ? info.neu : null;
    if (neu) { S.kennt[neu.id] = 1; speichern(); zeigeNeu(neu); }
    else if (!lauf) banner(info.art === 'rosette' ? '🌼 Roseta extra' : 'Nivel ' + n, alteWelt !== info.themaNr ? info.thema.sym + ' ' + info.thema.name : (info.gross ? '👑 Gran nudo' : K.STUFEN[d].sym + ' ' + K.STUFEN[d].name));
  }
  function ui() {
    if (!L) return;
    var th = L.info.thema;
    UI.lv.textContent = L.tag ? '📅 Reto diario' : (L.art === 'rosette' ? '🌼 Nivel ' + L.n : 'Nivel ' + L.n);
    UI.un.textContent = th.sym + ' ' + th.name + ' · ' + K.STUFEN[L.d].sym + ' ' + K.STUFEN[L.d].name;
    UI.zug.textContent = zuege;
    var g = K.sternGrenzen(L), alt = UI.ziel.textContent;
    UI.ziel.textContent = L.art === 'rosette' ? 'Gira los anillos hasta que la imagen encaje' : (g ? (g[0] === 1 ? '⭐⭐⭐ con 1 jugada' : '⭐⭐⭐ con hasta ' + g[0] + ' jugadas') : '');
    if (alt !== UI.ziel.textContent && !!alt !== !!UI.ziel.textContent) groesse();
    UI.zur.disabled = !verlauf.length || fertig;
    UI.tippZ.textContent = tipps ? String(tipps) : '';
  }
  var hinwT = 0;
  function hinweis(t, ms) {
    UI.hinw.textContent = t; UI.hinw.classList.add('an');
    clearTimeout(hinwT); hinwT = setTimeout(function () { UI.hinw.classList.remove('an'); }, ms || 2600);
  }
  function banner(gross, klein) {
    var b = UI.banner; b.querySelector('b').textContent = gross; b.querySelector('small').textContent = klein || '';
    b.querySelector('small').style.display = klein ? '' : 'none';
    b.classList.remove('an'); void b.offsetWidth; b.classList.add('an');
  }
  function lob(text) {
    var e = document.createElement('div'); e.className = 'rz-lob'; e.textContent = text;
    wurzel.appendChild(e); setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 1400);
  }

  /* ===== Drehen ===== */
  function gruppeRinge(g) { var a = []; for (var i = 0; i < L.ringe.length; i++) if (L.ringe[i].g === g && !L.ringe[i].fest) a.push(i); return a; }
  function zeigeGruppe(g, kf) {
    vis[g] = kf;
    if (L.art === 'rosette') {
      W.rosetteStellung(g, kf);
      L.kopplung.forEach(function (p) { if (p[0] === g) W.rosetteStellung(p[1], vis[p[1]] = rot[p[1]] + (kf - rot[g])); });
      return;
    }
    gruppeRinge(g).forEach(function (i) { W.ringStellung(i, kf); });   /* die Welt weiß selbst, welcher Ring schon davonfliegt */
  }
  /* weich von der jetzigen sichtbaren Stellung zur Ziel-Stellung gleiten */
  function gleite(g, von, nach, dauer, fertigFn) {
    var t0 = ++tok[g];
    W.anim(dauer, function (t) {
      if (tok[g] !== t0) return;
      var e = t < 1 ? 1 - Math.pow(1 - t, 3) : 1;
      zeigeGruppe(g, von + (nach - von) * e);
    }, function () { if (tok[g] === t0 && fertigFn) fertigFn(); });
  }
  function naechsteStellung(g) {
    var mit = gruppeRinge(g).filter(function (i) { return !((weg >> i) & 1); });
    for (var s = 1; s < K.N; s++) {
      var k = (rot[g] + s) % K.N;
      for (var q2 = 0; q2 < mit.length; q2++) {
        var i = mit[q2], neu = P.cov[i][k] & K.aktivePunkte(P, i, weg), alt = P.cov[i][rot[g]] & K.aktivePunkte(P, i, weg);
        if (neu & ~alt) return { k: k, s: s };
      }
    }
    return { k: (rot[g] + 1) % K.N, s: 1 };
  }
  function tippen(g) {
    if (L.art === 'rosette') { zugMachen(g, (rot[g] + 1) % L.schritte, 1); return; }
    var z = naechsteStellung(g);
    zugMachen(g, z.k, z.s);
  }
  /* einen Zug ausführen: Gruppe g auf Stellung k (schritte = so weit dreht sie sichtbar im Uhrzeigersinn; negativ = andersrum) */
  function zugMachen(g, k, schritte, schonGedreht) {
    if (fertig) return;
    var alt = rot[g], vonVis = vis[g];
    if (k === alt && !schritte) { gleite(g, vonVis, Math.round(vonVis), 0.15); return; }
    verlauf.push({ rot: rot.slice(), weg: weg, z: zuege });
    zuege++;
    W.tippAus();
    var nachVis = schonGedreht ? Math.round(vonVis) : vonVis + (schritte || 0);
    if (!schonGedreht) ton.spiel('dreh', Math.min(4, Math.abs(schritte || 1)));
    if (L.art === 'rosette') {
      var diff = ((k - alt) % L.schritte + L.schritte) % L.schritte;
      K.rosetteDreh(L, rot, g, diff);
      gleite(g, vonVis, nachVis, schonGedreht ? 0.12 : 0.26, function () {
        vis[g] = rot[g]; W.rosetteStellung(g, rot[g]);
        L.kopplung.forEach(function (p) { if (p[0] === g) { vis[p[1]] = rot[p[1]]; W.rosetteStellung(p[1], rot[p[1]]); } });
        rosettePruefen(g);
      });
      ui(); speicherT = 1; return;
    }
    rot[g] = k;
    var vorher = weg;
    var res = K.kaskade(P, rot, weg);
    weg = res.weg;
    /* die frisch gelösten Haken klacken */
    var mit = gruppeRinge(g);
    var klack = [];
    mit.forEach(function (i) {
      if ((vorher >> i) & 1) return;
      var akt = K.aktivePunkte(P, i, vorher), neu = P.cov[i][k] & akt & ~P.cov[i][alt];
      for (var p = 0; p < P.punkte[i].length; p++) if ((neu >> p) & 1) klack.push({ i: i, w: P.punkte[i][p].w });
    });
    var dauer = schonGedreht ? 0.12 : Math.min(0.42, 0.16 + Math.abs(schritte || 1) * 0.05);
    gleite(g, vonVis, nachVis, dauer, function () {
      vis[g] = k; zeigeGruppe(g, k);
      if (klack.length) { ton.spiel('klack'); ton.ruck('klack'); klack.forEach(function (c) { W.funkeAn(c.i, c.w); }); }
      wellenZeigen(res.wellen, vorher);
    });
    ui(); speicherT = 1;
  }
  function wellenZeigen(wellen, vorher) {
    var zahl = 0, gesamt = 0;
    wellen.forEach(function (w) { gesamt += w.length; });
    if (!gesamt) return;
    var bisWeg = 0; for (var i = 0; i < L.ringe.length; i++) if ((vorher >> i) & 1) bisWeg++;
    wellen.forEach(function (w, wi) {
      w.forEach(function (i, j) {
        var verz = wi * 0.32 + j * 0.08, stufe = Math.min(13, bisWeg + zahl);
        zahl++;
        W.ringWeg(i, verz);
        setTimeout(function () { if (dead) return; ton.spiel('frei', stufe); ton.ruck('frei'); }, verz * 1000 + 30);
      });
    });
    /* Schlüssel → Schloss */
    var spaet = wellen.length * 0.32;
    L.ringe.forEach(function (R, li) {
      if (!R.schloss) return;
      var key = R.schloss.von;
      if (((weg >> key) & 1) && !((vorher >> key) & 1) && !((weg >> li) & 1)) {
        setTimeout(function () { if (!dead) ton.spiel('schluessel'); }, 300);
        W.schlossAuf(li, key, 0.25, function () { if (!dead) { ton.spiel('auf'); ton.ruck('klack'); } });
      }
    });
    var alleWeg = (weg & P.movMask) === P.movMask;
    if (gesamt >= 2 && !alleWeg) setTimeout(function () { if (!dead) { lob(gesamt >= 5 ? '¡Mágico!' : gesamt >= 4 ? '¡Maravilloso!' : gesamt >= 3 ? '¡Genial!' : '¡Bien!'); if (wellen.length >= 2) ton.spiel('kette', 2); } }, spaet * 1000 + 120);
    if (alleWeg) { fertig = true; var nrK = spielNr; setTimeout(function () { if (nrK === spielNr) gewonnen(); }, spaet * 1000 + 700); }
  }
  function rosettePruefen(g) {
    var betroffen = [g]; L.kopplung.forEach(function (p) { if (p[0] === g) betroffen.push(p[1]); });
    var richtig = 0; rot.forEach(function (x) { if (x === 0) richtig++; });
    betroffen.forEach(function (i) { if (rot[i] === 0) { W.rosetteFunkeln && W.rosetteFunkeln(i); } });
    if (betroffen.some(function (i) { return rot[i] === 0; })) { ton.spiel('passt', richtig); ton.ruck('klack'); }
    else ton.spiel('rosette');
    if (K.rosetteFertig(rot)) { fertig = true; var nrR = spielNr; setTimeout(function () { if (nrR === spielNr) gewonnen(); }, 350); }
    ui();
  }

  /* ===== Gewonnen ===== */
  function gewonnen() {
    if (dead) return;
    W.sieg(); ton.spiel('sieg'); ton.ruck('sieg');
    var s = K.sterne(L, zuege, tipps), d = L.d, n = L.n, tag = L.tag;
    if (tag) { S.tag[tag] = Math.max(S.tag[tag] || 0, s); }
    else { sternSetzen(d, n, s); if (S.lv[d] <= n) S.lv[d] = n + 1; }
    S.lauf = null; speichern();
    /* nach jedem geschafften Level darf die Seite kurz nach einer neuen Fassung schauen (eingespielt wird nur auf Knopfdruck) */
    try { if (opts.onNext) opts.onNext(); } catch (e) {}
    var nrS = spielNr;   /* nur zeigen, wenn inzwischen kein anderes Level gestartet wurde */
    setTimeout(function () { if (!dead && nrS === spielNr) zeigeSieg(s); }, 1100);
    /* das nächste Level schon mal im Hintergrund bauen (nach dem Sterne-Regen), dann geht „Weiter“ sofort */
    if (!tag) setTimeout(function () {
      if (dead) return;
      var f = function () { try { K.level(n + 1, d); } catch (e) {} };
      if (window.requestIdleCallback) window.requestIdleCallback(f, { timeout: 3000 }); else f();
    }, 2600);
  }
  function zeigeSieg(s) {
    var g = K.sternGrenzen(L), wort = s === 3 ? ['¡Maravilloso!', '¡Magistral!', '¡Mágico!', '¡Bravo!'][L.n % 4] : s === 2 ? '¡Muy bien!' : '¡Lo lograste!';
    var info = L.art === 'rosette' ? '¡La imagen vuelve a estar completa! 🌼' : (zuege === 1 ? 'Con solo 1 jugada' : 'Con ' + zuege + ' jugadas') + (s < 3 && g ? ' · para ⭐⭐⭐ como máximo ' + g[0] : '');
    var naechst = L.tag ? null : K.levelInfo(L.n + 1, L.d);
    ov('sieg', '<h2>' + esc(wort) + '</h2><div class="rz-sterne"><i>⭐</i><i>⭐</i><i>⭐</i></div>' +
      '<div class="rz-info">' + esc(info) + '</div>' +
      (naechst && naechst.themaNr !== L.info.themaNr ? '<p>A continuación: nuevo mundo ' + esc(naechst.thema.sym + ' ' + naechst.thema.name) + '!</p>' : '') +
      '<div class="rz-reihe">' + (L.tag ? '<button type="button" class="rz-wk" data-k="start"><i>🏠</i>Al inicio</button>' : '<button type="button" class="rz-wk" data-k="weiter"><i>▶️</i>Continuar</button>') +
      '<div class="rz-zwei"><button type="button" class="rz-wk rz-3 rz-klein" data-k="nochmal"><i>🔄</i>Otra vez</button><button type="button" class="rz-wk rz-4 rz-klein" data-k="menue"><i>☰</i>Menú</button></div></div>', {
      weiter: function () { ton.spiel('knopf'); levelStarten(L.n + 1, L.d); },
      nochmal: function () { ton.spiel('knopf'); if (L.tag) levelLaden(0, L.d, L.tag); else levelStarten(L.n, L.d); },
      menue: function () { zeigeMenue(); },
      start: function () { zumStart(); }
    }, true);
    var st = UI.ov.querySelectorAll('.rz-sterne i');
    for (var i = 0; i < s; i++) (function (i) { setTimeout(function () { if (!st[i]) return; st[i].classList.add('an'); ton.spiel('stern', i); }, 250 + i * 330); })(i);
  }

  /* ===== Tipp ===== */
  function tipp() {
    if (!L || fertig) return;
    ton.spiel('tipp'); ton.ruck('tipp');
    if (L.art === 'rosette') {
      var i = -1; for (var r = 0; r < rot.length; r++) if (rot[r] !== 0) { i = r; break; }
      if (i < 0) return;
      tipps++; W.rosetteTipp(i);
      hinweis('Gira el anillo que brilla hasta que la imagen encaje.');
      ui(); return;
    }
    var lo = K.loese(L, rot.slice(), weg, 6000);
    if (!lo || !lo.zuege || !lo.zuege.length) { hinweis('Aquí solo queda seguir intentándolo.'); return; }
    var z = lo.zuege[0], mit = gruppeRinge(z.g).filter(function (i) { return !((weg >> i) & 1); });
    /* den Ring der Gruppe zeigen, dessen Lücke dabei einen Haken trifft */
    var ziel = mit[0];
    mit.forEach(function (i) { if (P.cov[i][z.k] & K.aktivePunkte(P, i, weg)) ziel = i; });
    tipps++; S.tipps++;
    W.tipp(ziel, z.k);
    hinweis(mit.length > 1 ? 'Gira los gemelos hasta que una abertura quede en el punto brillante.' : 'Gira este anillo hasta que su abertura quede en el punto brillante.');
    ui();
  }
  function zurueckZug() {
    if (!verlauf.length || fertig) return;
    var v = verlauf.pop();
    ton.spiel('zurueck');
    W.tippAus();
    var alteWeg = weg;
    if (L.art === 'rosette') {
      for (var r = 0; r < rot.length; r++) if (rot[r] !== v.rot[r]) { var vv = vis[r]; rot[r] = v.rot[r]; gleite(r, vv, vv - (((vv - rot[r]) % L.schritte) + L.schritte) % L.schritte, 0.25); }
      zuege = v.z; ui(); speicherT = 1; return;
    }
    rot = v.rot.slice(); weg = v.weg; zuege = v.z;
    /* zurückgekommene Ringe wieder hinlegen */
    for (var i = 0; i < L.ringe.length; i++) if (((alteWeg >> i) & 1) && !((weg >> i) & 1)) W.ringZurueck(i, rot[L.ringe[i].g]);
    /* Schlösser wiederherstellen ist zu aufwendig für die Bühne – dann einfach neu aufbauen */
    var schlossZurueck = L.ringe.some(function (R, li) { return R.schloss && ((alteWeg >> R.schloss.von) & 1) && !((weg >> R.schloss.von) & 1); });
    if (schlossZurueck) { W.ladeLevel(L, rot, weg); vis = rot.slice(); }
    else for (var g = 0; g < rot.length; g++) if (Math.round(vis[g]) % K.N !== rot[g] || Math.abs(vis[g] - Math.round(vis[g])) > 0.01) {
      var a = vis[g], b = rot[g], d = ((b - a) % K.N + K.N) % K.N; if (d > K.N / 2) d -= K.N;
      gleite(g, a, a + d, 0.25);
    }
    ui(); speicherT = 1;
  }
  function neuBeginnen() {
    if (!L) return;
    ton.spiel('knopf');
    if (!zuege || fertig) { levelLaden(L.n, L.d, L.tag); return; }
    ov('neu', '<div class="rz-gross">🔄</div><h2>¿Empezar de nuevo?</h2><p>Todos los anillos vuelven a su posición inicial.</p><div class="rz-reihe"><button type="button" class="rz-wk rz-3" data-k="ja"><i>🔄</i>Sí, de nuevo</button><button type="button" class="rz-wk" data-k="nein"><i>▶️</i>Seguir jugando</button></div>', {
      ja: function () { levelLaden(L.n, L.d, L.tag); }, nein: function () { ovZu(); }
    });
  }

  /* ===== Fingertippen und Ziehen ===== */
  var druck = null;
  function aufFenster(e) { return e.target.closest && e.target.closest('.rz-oben,.rz-unten,.rz-ov,.sb'); }
  function runter(e) {
    if (dead || modus !== 'spiel' || !L || ovArt || startBild || aufFenster(e)) return;
    if (e.button != null && e.button > 0) return;
    ton.ac(); ton.wach();
    var p = W.pick(e.clientX, e.clientY); if (!p) return;
    if (fertig) return;
    if (L.art !== 'rosette') {
      var R = L.ringe[p.i];
      if (R.fest) { W.wackel(p.i); ton.spiel('stein'); ton.ruck('zu'); hinweis('🪨 Los anillos de piedra no se mueven: gira los demás.'); return; }
      if (K.gesperrt(P, R.g, weg)) { W.wackel(p.i); ton.spiel('zu'); ton.ruck('zu'); hinweis('🔒 Primero tiene que quedar libre el anillo con la llave 🔑.'); return; }
    }
    var g = L.art === 'rosette' ? p.i : L.ringe[p.i].g;
    tok[g]++;   /* laufendes Gleiten anhalten – der Finger hat jetzt das Sagen */
    druck = { id: e.pointerId, g: g, i: p.i, x: e.clientX, y: e.clientY, w0: W.winkelAm(p.i, e.clientX, e.clientY), k0: vis[g], zieh: false, letzte: Math.round(vis[g]), dw: 0, wAlt: null };
    if (L.art !== 'rosette') W.druck(p.i, true);
    W.ziehen = true; W.wecke();
    try { wurzel.setPointerCapture(e.pointerId); } catch (er) {}
    e.preventDefault();
  }
  function bewegt(e) {
    if (!druck || e.pointerId !== druck.id) return;
    if (!druck.zieh && Math.hypot(e.clientX - druck.x, e.clientY - druck.y) < 9) return;
    var w = W.winkelAm(druck.i, e.clientX, e.clientY); if (w == null) return;
    if (!druck.zieh) { druck.zieh = true; druck.wAlt = druck.w0 != null ? druck.w0 : w; }
    var dw = w - druck.wAlt; if (dw > Math.PI) dw -= TAU; if (dw < -Math.PI) dw += TAU;
    druck.wAlt = w; druck.dw += dw;
    var schritt = L.art === 'rosette' ? TAU / L.schritte : K.STEP;
    var kf = druck.k0 - druck.dw / schritt;
    zeigeGruppe(druck.g, kf);
    var r = Math.round(kf);
    if (r !== druck.letzte) { druck.letzte = r; ton.spiel('raste'); ton.ruck('raste'); }
    W.wecke();
  }
  function hoch(e) {
    if (!druck || (e && e.pointerId !== druck.id)) return;
    var d = druck; druck = null; W.ziehen = false;
    if (L && L.art !== 'rosette') W.druck(d.i, false);
    if (!L || fertig) return;
    if (!d.zieh) { tippen(d.g); return; }
    var mod = L.art === 'rosette' ? L.schritte : K.N;
    var r = Math.round(vis[d.g]), k = ((r % mod) + mod) % mod;
    if (k === rot[d.g]) { gleite(d.g, vis[d.g], r, 0.15); return; }
    zugMachen(d.g, k, r - vis[d.g], true);
  }
  wurzel.addEventListener('pointerdown', runter);
  wurzel.addEventListener('pointermove', bewegt);
  wurzel.addEventListener('pointerup', hoch);
  wurzel.addEventListener('pointercancel', hoch);
  wurzel.addEventListener('contextmenu', function (e) { if (!aufFenster(e)) e.preventDefault(); });

  /* ===== Knöpfe ===== */
  wurzel.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-a]'); if (!b || dead) return;
    ton.ac();
    var a = b.getAttribute('data-a');
    if (a === 'menue') { ton.spiel('knopf'); zeigeMenue(); }
    else if (a === 'zurueck') zurueckZug();
    else if (a === 'tipp') tipp();
    else if (a === 'neu') neuBeginnen();
  });

  /* ===== Fenster ===== */
  var ovFn = null;
  function ov(art, html, fns, ohneX) {
    ovArt = art; ovFn = fns || {};
    UI.ov.innerHTML = '<div class="rz-blatt">' + (ohneX ? '' : '<button type="button" class="rz-x" data-k="zu" title="Cerrar">✕</button>') + html + '</div>';
    UI.ov.hidden = false;
  }
  function ovZu() { ovArt = ''; ovFn = null; UI.ov.hidden = true; UI.ov.innerHTML = ''; }
  UI.ov.addEventListener('click', function (e) {
    var b = e.target.closest('[data-k]');
    if (!b) { if (e.target === UI.ov && ovArt !== 'sieg' && ovArt !== 'neuheit') schliessen(); return; }
    var k = b.getAttribute('data-k');
    if (k === 'zu') { schliessen(); return; }
    if (ovFn && ovFn[k]) ovFn[k](b);
  });
  function schliessen() { ton.spiel('knopf'); if (modus === 'spiel' && L) ovZu(); else zumStart(); }

  function zeigeMenue() {
    var d = L ? L.d : S.d;
    ov('menue', '<div class="rz-gross">💍</div><h2>Pausa</h2><p>' + esc(L ? (L.tag ? 'Reto diario' : 'Nivel ' + L.n) + ' · ' + K.STUFEN[d].sym + ' ' + K.STUFEN[d].name : '') + '</p>' +
      '<div class="rz-reihe"><button type="button" class="rz-wk" data-k="weiter"><i>▶️</i>Seguir jugando</button>' +
      '<div class="rz-zwei"><button type="button" class="rz-wk rz-2 rz-klein" data-k="level"><i>🗺️</i>Niveles</button><button type="button" class="rz-wk rz-3 rz-klein" data-k="stufe"><i>🎚️</i>Dificultad</button>' +
      '<button type="button" class="rz-wk rz-4 rz-klein" data-k="hilfe"><i>❓</i>Cómo jugar</button><button type="button" class="rz-wk rz-4 rz-klein" data-k="mehr"><i>⚙️</i>Ajustes</button></div>' +
      (startDa() ? '<button type="button" class="rz-wk rz-3 rz-klein" data-k="start"><i>🏠</i>Pantalla de inicio</button>' : '') + '</div>', {
      weiter: function () { ton.spiel('knopf'); if (modus === 'spiel' && L && !fertig) ovZu(); else if (L && fertig && !L.tag) levelStarten(L.n + 1, L.d); else weiterSpielen(); },
      level: function () { ton.spiel('knopf'); zeigeLevel(d); }, stufe: function () { ton.spiel('knopf'); zeigeStufen(); },
      hilfe: function () { ton.spiel('knopf'); zeigeHilfe(); }, mehr: function () { ton.spiel('knopf'); zeigeMehr(); },
      start: function () { ton.spiel('knopf'); zumStart(); }
    });
  }
  /* Level-Karte: je Seite eine Welt (20 Level) */
  var kartenSeite = -1;
  function zeigeLevel(d, seite) {
    d = d == null ? S.d : d;
    var hoechstes = S.lv[d], maxSeite = Math.floor((hoechstes - 1) / 20);
    if (seite == null) seite = kartenSeite >= 0 && kartenSeite <= maxSeite && ovArt === 'level' ? kartenSeite : maxSeite;
    kartenSeite = seite;
    var von = seite * 20 + 1, th = K.themaVon(von), html = '', jetzt = L && !L.tag && L.d === d ? L.n : hoechstes;
    for (var n = von; n < von + 20; n++) {
      var st = sternVon(d, n), zu = n > hoechstes, bonus = n % 10 === 0;
      html += '<button type="button" class="rz-lk' + (zu ? ' rz-zu' : '') + (n === jetzt ? ' rz-jetzt' : '') + '" data-k="lv" data-n="' + n + '" style="--t1:' + heller(th.tablett, 0.28) + ';--t2:' + th.tablett + '"' + (zu ? ' disabled' : '') + '>' +
        (bonus ? '<span class="rz-bon">🌼</span>' : '') + '<b>' + n + '</b><small>' + (zu ? '🔒' : st ? '⭐'.repeat(st) : '') + '</small></button>';
    }
    ov('level', '<h2>Elige un nivel</h2><div class="rz-kopf"><button type="button" class="rz-pf" data-k="zurueckS"' + (seite <= 0 ? ' disabled' : '') + ' title="Mundo anterior">◀</button>' +
      '<div><b>' + esc(th.sym + ' ' + th.name) + '</b><small>Niveles ' + von + '–' + (von + 19) + ' · ' + esc(K.STUFEN[d].sym + ' ' + K.STUFEN[d].name) + '</small></div>' +
      '<button type="button" class="rz-pf" data-k="vorS"' + (seite >= maxSeite ? ' disabled' : '') + ' title="Mundo siguiente">▶</button></div>' +
      '<div class="rz-gitter">' + html + '</div>' +
      '<p style="font-size:13px;opacity:.8">⭐ ' + sterneGesamt(d) + ' estrellas · 🌼 = roseta extra · juega para desbloquear niveles nuevos</p>' +
      (maxSeite > 0 ? '<div class="rz-zwei" style="margin-top:8px"><button type="button" class="rz-wk rz-3 rz-klein" data-k="ersteS"' + (seite === 0 ? ' disabled' : '') + '>⏮ Inicio</button><button type="button" class="rz-wk rz-klein" data-k="letzteS"' + (seite === maxSeite ? ' disabled' : '') + '>Últimos ⏭</button></div>' : ''), {
      zurueckS: function () { ton.spiel('knopf'); zeigeLevel(d, seite - 1); }, vorS: function () { ton.spiel('knopf'); zeigeLevel(d, seite + 1); },
      ersteS: function () { ton.spiel('knopf'); zeigeLevel(d, 0); }, letzteS: function () { ton.spiel('knopf'); zeigeLevel(d, maxSeite); },
      lv: function (b) { ton.spiel('knopf'); var n2 = +b.getAttribute('data-n'); S.d = d; spielZu(); levelStarten(n2, d, S.lauf && S.lauf.n === n2 && S.lauf.d === d && !S.lauf.tag ? S.lauf : null); }
    });
  }
  function zeigeStufen() {
    var html = K.STUFEN.map(function (st) {
      return '<button type="button" class="rz-stufe' + (st.id === S.d ? ' rz-gew' : '') + '" data-k="st" data-d="' + st.id + '"><i>' + st.sym + '</i><span><b>' + esc(st.name) + '</b><small>' + esc(st.text) + '</small>' +
        '<small>Nivel ' + S.lv[st.id] + ' · ⭐ ' + sterneGesamt(st.id) + '</small></span></button>';
    }).join('');
    ov('stufe', '<h2>Dificultad</h2><p>Cada dificultad tiene sus propios 9999 niveles; puedes cambiar cuando quieras.</p><div class="rz-reihe">' + html + '</div>', {
      st: function (b) { ton.spiel('knopf'); S.d = +b.getAttribute('data-d'); speichern(); spielZu(); weiterSpielen(); }
    });
  }
  function zeigeHilfe() {
    var bek = K.NEUES.filter(function (x) { return S.kennt[x.id]; });
    ov('hilfe', '<h2>Cómo jugar</h2><div class="rz-hilfe">' +
      '<div><i>👆</i><p><b>Toca un anillo</b>: gira hasta el siguiente punto donde se engancha.</p></div>' +
      '<div><i>✋</i><p><b>O mantenlo pulsado</b> y gíralo con el dedo. Encaja suavemente en su sitio.</p></div>' +
      '<div><i>✨</i><p>Cada anillo tiene una <b>abertura</b>. Donde un <b>broche</b> dorado une dos anillos, basta con que <b>uno</b> de los dos tenga ahí su abertura. Cuando un anillo queda libre por todas partes, <b>sale volando</b>.</p></div>' +
      '<div><i>⭐</i><p>¡Sin anillos, nivel superado! Con pocas jugadas ganas 3 estrellas. Siempre puedes usar <b>Deshacer</b> y <b>Pista</b>: aquí nada puede salir mal.</p></div>' +
      bek.map(function (x) { return '<div><i>' + x.sym + '</i><p><b>' + esc(x.name) + ':</b> ' + esc(x.text) + '</p></div>'; }).join('') +
      '</div><div class="rz-reihe"><button type="button" class="rz-wk" data-k="ok"><i>👍</i>Entendido</button></div>', {
      ok: function () { ton.spiel('knopf'); if (modus === 'spiel' && L) ovZu(); else zumStart(); }
    });
  }
  function schalter(k, sym, text, an) { return '<button type="button" class="rz-sch' + (an ? ' an' : '') + '" data-k="' + k + '"><i>' + sym + '</i><span>' + esc(text) + '</span><u></u></button>'; }
  function zeigeMehr() {
    ov('mehr', '<h2>Ajustes</h2><div class="rz-reihe">' +
      schalter('ton', '🔔', 'Sonidos', S.ton) + schalter('musik', '🎶', 'Música de cajita', S.musik) + schalter('vib', '📳', 'Vibrar al girar', S.vib) +
      '<button type="button" class="rz-wk rz-3 rz-klein" data-k="stufe"><i>🎚️</i>Cambiar dificultad</button></div><div class="rz-reihe rz-stand"></div>', {
      ton: function (b) { S.ton = !S.ton; ton.an = S.ton; b.classList.toggle('an', S.ton); if (S.ton) { ton.spiel('knopf'); ton.musikAn(S.musik); } else ton.musikAn(false); speichern(); },
      musik: function (b) { S.musik = !S.musik; b.classList.toggle('an', S.musik); ton.musikAn(S.musik); speichern(); },
      vib: function (b) { S.vib = !S.vib; ton.vib = S.vib; b.classList.toggle('an', S.vib); if (S.vib) ton.ruck('frei'); speichern(); },
      stufe: function () { ton.spiel('knopf'); zeigeStufen(); }
    });
    if (vonVorn) vonVorn.fuelle(UI.ov.querySelector('.rz-stand'), function (sym, titel, unter) {
      return '<button type="button" class="rz-wk rz-3 rz-klein" style="justify-content:flex-start;text-align:left"><i>' + sym + '</i><span>' + titel + '<small style="display:block;font:700 13px/1.25 ui-rounded,system-ui,sans-serif;letter-spacing:0;opacity:.9">' + unter + '</small></span></button>'; });
  }
  function zeigeNeu(e) {
    ton.spiel('neu');
    ov('neuheit', '<p style="font-weight:900;color:#c41e4f;letter-spacing:.06em">¡NUEVO!</p><div class="rz-gross">' + e.sym + '</div><h2>' + esc(e.name) + '</h2><p>' + esc(e.text) + '</p>' +
      '<div class="rz-reihe"><button type="button" class="rz-wk" data-k="ok"><i>👍</i>¡Vamos!</button></div>', {
      ok: function () { ton.spiel('knopf'); ovZu(); banner(L.art === 'rosette' ? '🌼 Roseta extra' : 'Nivel ' + L.n, e.sym + ' ' + e.name); }
    }, true);
  }

  /* ===== Startbildschirm ===== */
  function startDa() { return !!window.SpielStartbild && !opts.ohneStartbild; }
  function spielZu() { if (startBild) { var sb = startBild; startBild = null; sb.zu(); } }
  function weiterSpielen() {
    ovZu(); spielZu();
    var d = S.d, n = S.lv[d], lauf = S.lauf && !S.lauf.tag && S.lauf.d === d ? S.lauf : null;
    if (lauf) n = lauf.n;
    levelStarten(n, d, lauf);
  }
  function tagesRaetsel() {
    ovZu(); spielZu();
    var tag = K.tagesNummer(), lauf = S.lauf && S.lauf.tag === tag ? S.lauf : null;
    levelLaden(0, Math.max(1, S.d), tag, lauf);
    banner('📅 Reto diario', S.tag[tag] ? 'Ya resuelto: otra vez por diversión' : 'Uno nuevo cada día');
  }
  function hintergrund() {
    /* hinter dem Startbild liegt schon das nächste Level bereit */
    var d = S.d, n = S.lauf && !S.lauf.tag && S.lauf.d === d ? S.lauf.n : S.lv[d];
    L = K.level(n, d); P = L.art === 'rosette' ? null : K.vorbereiten(L);
    rot = L.start.slice(); weg = 0; vis = rot.slice(); tok = rot.map(function () { return 0; });
    modus = 'start'; fertig = false;
    W.raender = { oben: 70, unten: Math.round(wurzel.clientHeight * 0.5), seite: 10 };
    W.ladeLevel(L, rot, 0);
  }
  function zeigeStartbild() {
    if (!startDa() || startBild) return;
    ovZu(); speichern();
    hintergrund();
    var tag = K.tagesNummer(), lauf = S.lauf && !S.lauf.tag && S.lauf.d === S.d;
    var st = K.STUFEN[S.d];
    startBild = window.SpielStartbild.zeige(wurzel, {
      hintergrund: 'demo', z: 30, klasse: 'sb-ringe',
      welt: { a: '#8a1636', b: '#2a0612', c: '#ffcf6a', h: '#ffe9b0', g: ['#fff2b8', '#e9a81f'], l: ['#ff8fb0', '#d62f62', '#8a0f36'] },
      titel: 'Magia de|Anillos'.split('|'), titelGroesse: [48, 72],
      figurHtml: FIGUR, deko: ['💍', '💎', '✨', '🔑'],
      unter: 'Gira los anillos hasta liberarlos: elegante, tranquilo y sin prisas.',
      pillen: [{ sym: '⭐', wert: String(alleSterne()), titel: 'Todas tus estrellas' }, { sym: st.sym, wert: 'Nivel ' + S.lv[S.d], titel: 'Hasta dónde has llegado en ' + st.name }],
      heim: opts.heim ? function () { speichern(); opts.heim(); } : null,
      haupt: { text: lauf || S.gespielt ? 'Seguir jugando' : 'Jugar', unter: (lauf ? 'Nivel ' + S.lauf.n : 'Nivel ' + S.lv[S.d]) + ' · ' + st.sym + ' ' + st.name, fn: weiterSpielen },
      kacheln: [
        { sym: '🗺️', text: 'Niveles', unter: '⭐ ' + sterneGesamt(S.d) + ' estrellas', fn: function () { zeigeLevel(S.d); }, farbe: ['#ffd36a', '#e6a21c', '#9a6508'], titel: 'Elige un nivel', bleiben: true },
        { sym: '🎚️', text: 'Dificultad', unter: st.sym + ' ' + st.name, fn: function () { zeigeStufen(); }, farbe: ['#7ab8ff', '#2e72d0', '#174a8e'], titel: 'Fácil, Normal, Difícil o Maestro', bleiben: true },
        { sym: '📅', text: 'Reto diario', unter: S.tag[tag] ? '✔ resuelto' : 'nuevo hoy', punkt: !S.tag[tag], fn: tagesRaetsel, farbe: ['#8fe0a0', '#36ac57', '#1d6e34'], titel: 'Un acertijo nuevo cada día' },
        { sym: '❓', text: 'Cómo jugar', unter: 'en pocas palabras', fn: function () { zeigeHilfe(); }, farbe: ['#e0b0ff', '#9a5ae0', '#5a2aa8'], titel: 'Reglas', bleiben: true },
        { sym: '⚙️', text: 'Ajustes', unter: 'Sonidos, música', fn: function () { zeigeMehr(); }, farbe: ['#ffb08a', '#e0663a', '#9a3a16'], titel: 'Sonidos, cajita de música, vibración', bleiben: true }
      ],
      beimZu: function () { startBild = null; groesse(); }
    });
    /* Fenster aus dem Startbild liegen über ihm */
    UI.ov.style.zIndex = 60;
  }
  function zumStart() {
    if (dead || !startDa()) { ovZu(); return false; }
    if (startBild) { ovZu(); return true; }
    speichern(); zeigeStartbild(); return !!startBild;
  }

  /* ===== Zurück-Taste, Hintergrund, Speichern ===== */
  function zurueck() {
    if (ovArt) { if (ovArt === 'sieg') { zeigeMenue(); return true; } if (ovArt === 'neuheit') { ovZu(); return true; } schliessen(); return true; }
    if (startBild) return false;
    if (modus === 'spiel') { zeigeMenue(); return true; }
    return zumStart();
  }
  function taste(e) {
    if (dead || !wurzel.isConnected || e.defaultPrevented) return;
    var tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable)) return;
    if (e.key === 'Escape') { if (zurueck()) e.preventDefault(); }
    else if (modus === 'spiel' && !ovArt && !startBild && (e.key === 'z' || e.key === 'Z') && (e.ctrlKey || e.metaKey)) { zurueckZug(); e.preventDefault(); }
  }
  function sichtbar() { if (document.hidden) { speichern(); ton.schlafen(); } else if (S.ton) ton.wach(); }
  document.addEventListener('keydown', taste);
  document.addEventListener('visibilitychange', sichtbar);
  window.addEventListener('pagehide', speichern);
  var speicherIv = setInterval(function () { if (speicherT > 0) { speicherT = 0; speichern(); } }, 1500);
  var ro = window.ResizeObserver ? new ResizeObserver(function () { groesse(); }) : null;
  if (ro) ro.observe(wurzel); else window.addEventListener('resize', groesse);
  /* Musik startet erst nach dem ersten Fingertipp (so wollen es die Browser) */
  wurzel.addEventListener('pointerdown', function einmal() { wurzel.removeEventListener('pointerdown', einmal); ton.beruehrt = true; if (S.musik && S.ton) ton.musikAn(true); }, true);

  /* 19.12.: ↺ Spielstand zurücksetzen (gemeinsamer Baustein SpielStand; steht unter „Einstellen“) */
  var vonVorn = window.SpielStand ? window.SpielStand.fuer({
    platz: container, opts: opts, key: KEY, welt: { a: '#8a1636', b: '#2a0612', c: '#ffcf6a', g: ['#fff2b8', '#e9a81f'], l: ['#ff8fb0', '#d62f62', '#8a0f36'] },
    frisch: { v: 1 }, behalten: ['d', 'ton', 'musik', 'vib'], bleibt: 'dificultad, sonidos y vibración',
    kurz: function () { return 'Nivel ' + S.lv[S.d] + ' · ⭐ ' + alleSterne(); },
    weg: function () {
      var l = []; K.STUFEN.forEach(function (st, i) { if (S.lv[i] > 1) l.push([st.sym, st.name + ': nivel ' + S.lv[i]]); });
      l.push(['⭐', 'Estrellas: ' + alleSterne()]);
      if (window.SpielStand.zaehle(S.tag)) l.push(['📅', 'Retos diarios resueltos: ' + window.SpielStand.zaehle(S.tag)]);
      return l;
    },
    leer: function () { return !alleSterne() && !window.SpielStand.zaehle(S.tag) && S.lv.every(function (n) { return n <= 1; }); }
  }) : null;

  /* ===== Los ===== */
  groesse();
  if (startDa()) zeigeStartbild(); else weiterSpielen();

  return {
    destroy: function () {
      if (dead) return;
      if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); }
      speichern(); dead = true; clearInterval(speicherIv);
      document.removeEventListener('keydown', taste); document.removeEventListener('visibilitychange', sichtbar); window.removeEventListener('pagehide', speichern);
      if (ro) ro.disconnect(); else window.removeEventListener('resize', groesse);
      ton.zu(); W.destroy();
      if (wurzel.parentNode) wurzel.parentNode.removeChild(wurzel);
    },
    zumStart: zumStart,
    weiter: function () { groesse(); },
    back: zurueck,
    _test: {
      S: function () { return S; }, L: function () { return L; }, W: W, ov: function () { return ovArt; },
      rot: function () { return rot.slice(); }, weg: function () { return weg; }, zuege: function () { return zuege; },
      spiel: function (n, d) { spielZu(); ovZu(); levelStarten(n || 1, d == null ? S.d : d); },
      tag: tagesRaetsel, start: zumStart, menue: zeigeMenue, level: zeigeLevel, stufen: zeigeStufen, hilfe: zeigeHilfe, mehr: zeigeMehr,
      zug: function (g, k) { zugMachen(g, k, ((k - rot[g]) % K.N + K.N) % K.N || K.N); },
      tippe: tippen, tipp: tipp, zurueck: zurueckZug,
      /* löst das laufende Level mit dem Löser (zum Prüfen) */
      loesen: function (pause) {
        if (!L || fertig) return 0;
        if (L.art === 'rosette') { var z = 0; for (var r = 0; r < rot.length; r++) while (rot[r] !== 0 && z < 99) { zugMachen(r, (rot[r] + 1) % L.schritte, 1); z++; } return z; }
        var lo = K.loese(L, rot.slice(), weg, 8000); if (!lo || !lo.zuege) return -1;
        lo.zuege.forEach(function (m, j) { setTimeout(function () { if (!fertig) zugMachen(m.g, m.k, ((m.k - rot[m.g]) % K.N + K.N) % K.N || K.N); }, j * (pause || 0)); });
        return lo.zuege.length;
      },
      schirmPunkt: function (i, w) {   /* wo liegt Ring i (Winkel w) auf dem Bildschirm? */
        var R = W.ringe[i], T = window.THREE, v = new T.Vector3(R.cx + Math.cos(w) * R.r, 0.09, -(R.cy + Math.sin(w) * R.r)).project(W.cam), b = W.r.domElement.getBoundingClientRect();
        return { x: b.left + (v.x + 1) / 2 * b.width, y: b.top + (1 - v.y) / 2 * b.height };
      }
    }
  };
}
RZ.start = function (platz, opts) { return (window.SpielStand ? window.SpielStand.huelle(start) : start)(platz, opts); };
})();
