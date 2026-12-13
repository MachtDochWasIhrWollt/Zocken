// Spiele-Ecke – Naschwerk: Naschereien tauschen, Reihen bilden, Knallbonbons und Regenbogen-Kombis krachen lassen –
// Hunderte Level in 16 Welten, Endgegner Sauertopf, Summsis Konditorei zum Ausbauen. Töne und Musik werden live erzeugt.
// Alles bleibt auf dem Gerät (Eintrag „spiele-ecke-naschwerk“ im Speicher), nichts geht ins Internet.
/* Naschwerk – Rechenkern (ohne Bild und Ton, läuft auch in der Simulation).
   Spielfeld, Tauschen, Dreier-Reihen, Sonderteile und ihre Mischungen, Nachfallen (auch schräg an Hindernissen vorbei),
   Ziele, Mischen ohne Zug, Naschfest am Ende und ein Autopilot zum Ausbalancieren der Level.
   Zellen: i = y * W + x.  F = Farbe (0…5), BUNT = Regenbogen-Lolli, PAECK = Päckchen, LEER = nichts.
   X = Sonderteil (0 keins, 1 Streifen waagerecht, 2 Streifen senkrecht, 3 Knallbonbon, 4 Regenbogen-Lolli, 5 Hummel).
   B = Block auf der Zelle (1–3 = Kandis-Schichten, 10 = Karamell, das wächst).  G = Sirup-Schichten unter dem Teil.
   L = Zuckerwatte um das Teil (es bleibt liegen, bis die Watte geplatzt ist).  M = Zelle gehört zum Feld. */
(function () {
'use strict';
var NT = window.NaschTeile = window.NaschTeile || {};

var LEER = -9, PAECK = -2, BUNT = -1, KAR = 10, BOSS = 11, TUETE = 12;   /* BOSS: Feld gehört zum Endgegner, TUETE: Wundertüte (gibt ein Sonderteil frei) */
var WAAG = 1, SENK = 2, KNALL = 3, REGEN = 4, HUMMEL = 5;
var PUNKTE_TEIL = 20, PUNKTE_SONDER = { 1: 60, 2: 60, 3: 100, 4: 200, 5: 80 };

/* ───────── Zufall (Zustand steckt in S.zs, damit sich ein angefangenes Level speichern lässt) ───────── */
function zufall(S) {
  S.zs = (S.zs + 0x6D2B79F5) >>> 0;
  var t = S.zs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function zz(S, n) { return Math.floor(zufall(S) * n); }
function mischeListe(S, a) { for (var i = a.length - 1; i > 0; i--) { var j = zz(S, i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function voll(n, w) { var a = new Array(n); for (var i = 0; i < n; i++) a[i] = w; return a; }

/* ───────── Zustand ───────── */
function neuerZustand(L, seed) {
  var W = L.w, H = L.h, n = W * H;
  var S = {
    W: W, H: H, M: L.maske.slice(), F: voll(n, LEER), X: voll(n, 0), ID: voll(n, 0),
    B: (L.block || voll(n, 0)).slice(), G: (L.sirup || voll(n, 0)).slice(), L: (L.watte || voll(n, 0)).slice(),
    farben: L.farben, zs: (seed >>> 0) || 1, nid: 1, zuege: L.zuege, zuegeStart: L.zuege, punkte: 0, gemacht: 0,
    ziele: L.ziele.map(function (z) { var k = {}; for (var q in z) k[q] = z[q]; return k; }),
    z: { kandis: 0, karamell: 0, watte: 0, sirup: 0, paeckchen: 0, farbe: [0, 0, 0, 0, 0, 0], sonder: 0, kombis: 0, besteKaskade: 0, boss: 0, tueten: 0 },
    pk: { gesamt: (L.paeck && L.paeck.n) || 0, gespawnt: 0, max: (L.paeck && L.paeck.max) || 2, abstand: (L.paeck && L.paeck.abstand) || 3, wartet: 0 },
    ende: '', kurzHilfe: 0
  };
  for (var i = 0; i < n; i++) if (!S.M[i]) { S.B[i] = 0; S.G[i] = 0; S.L[i] = 0; }
  /* Endgegner: belegt ein Quadrat (meist 3×3) unten auf dem Feld und hat Lebenspunkte */
  if (L.boss) {
    var bg = L.boss.g || 3, bz = [];
    for (var by = L.boss.y; by < L.boss.y + bg; by++) for (var bx = L.boss.x; bx < L.boss.x + bg; bx++) { var bc = by * W + bx; S.B[bc] = BOSS; S.G[bc] = 0; S.L[bc] = 0; bz.push(bc); }
    S.boss = { x: L.boss.x, y: L.boss.y, g: bg, zellen: bz, hp: L.boss.hp, max: L.boss.hp, ruhe: 0, stand: 0, wuerfe: 0 };
  }
  /* Päckchen, die das Level schon auf dem Feld vorgibt */
  var vor = L.paeckOrte || [];
  for (var k = 0; k < vor.length; k++) {
    var pi = vor[k]; if (!S.M[pi] || S.B[pi]) continue;
    S.F[pi] = PAECK; S.ID[pi] = S.nid++; S.pk.gespawnt++;
  }
  fuelleOhneTreffer(S);
  if (L.start) for (var s = 0; s < L.start.length; s++) setzeSonder(S, L.start[s]);
  /* Ziele mit fester Anzahl: Startmenge merken (für die Anzeige „noch 12“) */
  S.ziele.forEach(function (z) { z.start = rest(S, z); });
  return S;
}
function kopie(S) {
  var K = {}, k;
  for (k in S) K[k] = S[k];
  K.M = S.M.slice(); K.F = S.F.slice(); K.X = S.X.slice(); K.ID = S.ID.slice(); K.B = S.B.slice(); K.G = S.G.slice(); K.L = S.L.slice();
  K.ziele = S.ziele.map(function (z) { var c = {}; for (var q in z) c[q] = z[q]; return c; });
  K.z = {}; for (k in S.z) K.z[k] = S.z[k]; K.z.farbe = S.z.farbe.slice();
  K.pk = {}; for (k in S.pk) K.pk[k] = S.pk[k];
  if (S.boss) { K.boss = {}; for (k in S.boss) K.boss[k] = S.boss[k]; }
  return K;
}
/* Für den Speicher: alles ist schon schlichtes JSON */
function alsDaten(S) { return JSON.parse(JSON.stringify(S)); }

function farbeNeu(S) { return zz(S, S.farben); }
function teilNeu(S) {
  var p = S.pk;
  if (p.gespawnt < p.gesamt && p.wartet <= 0 && zaehle(S, PAECK) < p.max) { p.gespawnt++; p.wartet = p.abstand; return PAECK; }
  return farbeNeu(S);
}
function zaehle(S, f) { var n = 0; for (var i = 0; i < S.F.length; i++) if (S.F[i] === f) n++; return n; }

/* Erstbefüllung: keine Dreier, keine 2×2-Quadrate, mindestens ein Zug */
function fuelleOhneTreffer(S) {
  var W = S.W, H = S.H;
  for (var versuch = 0; versuch < 60; versuch++) {
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var i = y * W + x;
      if (!S.M[i] || S.B[i] || S.F[i] === PAECK) continue;
      var verboten = {};
      if (x >= 2 && S.F[i - 1] >= 0 && S.F[i - 1] === S.F[i - 2]) verboten[S.F[i - 1]] = 1;
      if (y >= 2 && S.F[i - W] >= 0 && S.F[i - W] === S.F[i - 2 * W]) verboten[S.F[i - W]] = 1;
      if (x >= 1 && y >= 1 && S.F[i - 1] >= 0 && S.F[i - 1] === S.F[i - W] && S.F[i - 1] === S.F[i - W - 1]) verboten[S.F[i - 1]] = 1;
      var moegl = []; for (var f = 0; f < S.farben; f++) if (!verboten[f]) moegl.push(f);
      S.F[i] = moegl.length ? moegl[zz(S, moegl.length)] : farbeNeu(S);
      S.X[i] = 0; S.ID[i] = S.nid++;
    }
    if (alleZuege(S).length >= 2) return;
  }
}
function setzeSonder(S, x) {
  var kand = [];
  for (var i = 0; i < S.F.length; i++) if (S.F[i] >= 0 && !S.X[i] && !S.L[i]) kand.push(i);
  if (!kand.length) return -1;
  var c = kand[zz(S, kand.length)];
  if (x === 'streifen') x = zz(S, 2) ? WAAG : SENK;
  S.X[c] = x; if (x === REGEN) S.F[c] = BUNT;
  return c;
}

/* ───────── Nachbarn, Treffer-Suche ───────── */
function nachbarn(S, a, b) {
  var W = S.W, ax = a % W, ay = (a / W) | 0, bx = b % W, by = (b / W) | 0;
  return Math.abs(ax - bx) + Math.abs(ay - by) === 1;
}
function beweglich(S, i) { return S.M[i] && !S.B[i] && !S.L[i] && S.F[i] !== LEER; }

function trefferAn(S, i) {
  var f = S.F[i]; if (f < 0) return false;
  var W = S.W, H = S.H, x = i % W, y = (i / W) | 0, n, k;
  n = 1; for (k = x - 1; k >= 0 && S.F[y * W + k] === f; k--) n++; for (k = x + 1; k < W && S.F[y * W + k] === f; k++) n++;
  if (n >= 3) return true;
  n = 1; for (k = y - 1; k >= 0 && S.F[k * W + x] === f; k--) n++; for (k = y + 1; k < H && S.F[k * W + x] === f; k++) n++;
  if (n >= 3) return true;
  for (var dy = -1; dy <= 0; dy++) for (var dx = -1; dx <= 0; dx++) {
    var x0 = x + dx, y0 = y + dy;
    if (x0 < 0 || y0 < 0 || x0 + 1 >= W || y0 + 1 >= H) continue;
    var j = y0 * W + x0;
    if (S.F[j] === f && S.F[j + 1] === f && S.F[j + W] === f && S.F[j + W + 1] === f) return true;
  }
  return false;
}
function tausche(S, a, b) {
  var t;
  t = S.F[a]; S.F[a] = S.F[b]; S.F[b] = t;
  t = S.X[a]; S.X[a] = S.X[b]; S.X[b] = t;
  t = S.ID[a]; S.ID[a] = S.ID[b]; S.ID[b] = t;
}
/* 0 = geht nicht, 'treffer' = bildet eine Reihe, 'kombi' = zwei Sonderteile bzw. Regenbogen-Lolli */
function zugArt(S, a, b) {
  if (a === b || !nachbarn(S, a, b) || !beweglich(S, a) || !beweglich(S, b)) return 0;
  var xa = S.X[a], xb = S.X[b];
  if (xa === REGEN || xb === REGEN) { var anderes = xa === REGEN ? b : a; return S.F[anderes] === PAECK ? 0 : 'kombi'; }
  if (xa && xb) return 'kombi';
  tausche(S, a, b);
  var ok = trefferAn(S, a) || trefferAn(S, b);
  tausche(S, a, b);
  return ok ? 'treffer' : 0;
}
function alleZuege(S) {
  var W = S.W, H = S.H, out = [];
  for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
    var i = y * W + x;
    if (x + 1 < W && zugArt(S, i, i + 1)) out.push([i, i + 1]);
    if (y + 1 < H && zugArt(S, i, i + W)) out.push([i, i + W]);
  }
  return out;
}

/* Gruppen gleicher Farbe: Reihen ab 3 und 2×2-Quadrate, zusammenhängend */
function findeGruppen(S) {
  var W = S.W, H = S.H, F = S.F, n = W * H, x, y, i, k;
  var laeufe = [], quadrate = [];
  for (y = 0; y < H; y++) { x = 0; while (x < W) { i = y * W + x; var f = F[i]; if (f < 0) { x++; continue; } var x2 = x + 1; while (x2 < W && F[y * W + x2] === f) x2++; if (x2 - x >= 3) { var z = []; for (k = x; k < x2; k++) z.push(y * W + k); laeufe.push({ f: f, z: z, d: 'h' }); } x = x2; } }
  for (x = 0; x < W; x++) { y = 0; while (y < H) { i = y * W + x; var g = F[i]; if (g < 0) { y++; continue; } var y2 = y + 1; while (y2 < H && F[y2 * W + x] === g) y2++; if (y2 - y >= 3) { var z2 = []; for (k = y; k < y2; k++) z2.push(k * W + x); laeufe.push({ f: g, z: z2, d: 'v' }); } y = y2; } }
  for (y = 0; y + 1 < H; y++) for (x = 0; x + 1 < W; x++) {
    i = y * W + x; var q = F[i];
    if (q >= 0 && F[i + 1] === q && F[i + W] === q && F[i + W + 1] === q) quadrate.push({ f: q, z: [i, i + 1, i + W, i + W + 1] });
  }
  if (!laeufe.length && !quadrate.length) return [];
  /* zusammenfassen (Union-Find über Zellen) */
  var eltern = {};
  function wurzel(a) { while (eltern[a] !== a) { eltern[a] = eltern[eltern[a]]; a = eltern[a]; } return a; }
  function verbinde(a, b) { var ra = wurzel(a), rb = wurzel(b); if (ra !== rb) eltern[ra] = rb; }
  var alle = laeufe.concat(quadrate);
  alle.forEach(function (t) { t.z.forEach(function (c) { if (eltern[c] === undefined) eltern[c] = c; }); for (var j = 1; j < t.z.length; j++) verbinde(t.z[0], t.z[j]); });
  var gr = {};
  laeufe.forEach(function (t) { var r = wurzel(t.z[0]); (gr[r] = gr[r] || { f: t.f, laeufe: [], quadrate: [], zellen: {} }).laeufe.push(t); t.z.forEach(function (c) { gr[r].zellen[c] = 1; }); });
  quadrate.forEach(function (t) { var r = wurzel(t.z[0]); (gr[r] = gr[r] || { f: t.f, laeufe: [], quadrate: [], zellen: {} }).quadrate.push(t); t.z.forEach(function (c) { gr[r].zellen[c] = 1; }); });
  var out = [];
  for (var r in gr) {
    var G = gr[r]; G.zellen = Object.keys(G.zellen).map(Number);
    var maxLauf = 0, hatH = false, hatV = false;
    G.laeufe.forEach(function (t) { maxLauf = Math.max(maxLauf, t.z.length); if (t.d === 'h') hatH = true; else hatV = true; });
    G.maxLauf = maxLauf;
    G.sonder = maxLauf >= 5 ? REGEN : (hatH && hatV) ? KNALL : maxLauf === 4 ? (G.laeufe.filter(function (t) { return t.z.length === 4; })[0].d === 'h' ? WAAG : SENK) : G.quadrate.length ? HUMMEL : 0;
    out.push(G);
  }
  return out;
}
/* Wo entsteht das neue Sonderteil? Am getauschten Teil, sonst an der Kreuzung bzw. in der Mitte */
function sonderOrt(S, G, bevorzugt) {
  function frei(c) { return !S.L[c] && !S.X[c] && S.F[c] >= 0; }
  var i;
  for (i = 0; i < (bevorzugt || []).length; i++) if (G.zellen.indexOf(bevorzugt[i]) >= 0 && frei(bevorzugt[i])) return bevorzugt[i];
  if (G.sonder === KNALL) {
    var h = {}, v = {};
    G.laeufe.forEach(function (t) { t.z.forEach(function (c) { if (t.d === 'h') h[c] = 1; else v[c] = 1; }); });
    for (var c in h) if (v[c] && frei(+c)) return +c;
  }
  var lang = G.laeufe.slice().sort(function (a, b) { return b.z.length - a.z.length; })[0];
  var liste = lang ? lang.z : G.quadrate[0].z;
  var mitte = liste[(liste.length - 1) >> 1];
  if (frei(mitte)) return mitte;
  for (i = 0; i < G.zellen.length; i++) if (frei(G.zellen[i])) return G.zellen[i];
  return -1;
}

/* ───────── Treffer auf eine Zelle ───────── */
function schnappschuss(S, art, extra) {
  var p = { t: art, F: S.F.slice(), X: S.X.slice(), ID: S.ID.slice(), B: S.B.slice(), G: S.G.slice(), L: S.L.slice(),
    punkte: S.punkte, zuege: S.zuege, rest: S.ziele.map(function (z) { return rest(S, z); }), boss: S.boss ? S.boss.hp : -1 };
  if (extra) for (var k in extra) p[k] = extra[k];
  return p;
}
function treffe(S, i, C) {
  if (i < 0 || !S.M[i] || C.getroffen[i]) return;
  C.getroffen[i] = 1;
  if (S.B[i]) { schadeBlock(S, i, C); return; }
  if (S.L[i] && S.F[i] !== LEER) { S.L[i] = 0; S.z.watte++; C.p += 40; return; }
  var f = S.F[i];
  if (f === LEER || f === PAECK) return;
  var x = S.X[i];
  if (f >= 0) S.z.farbe[f]++;
  if (S.G[i]) { S.G[i]--; S.z.sirup++; C.p += 100; }
  C.p += (x ? PUNKTE_SONDER[x] : PUNKTE_TEIL) * C.k;
  S.F[i] = LEER; S.X[i] = 0; S.ID[i] = 0;
  if (x) C.akt.push({ i: i, x: x, f: f });
}
function schadeBlock(S, i, C) {
  if (S.B[i] === BOSS) { bossTreffer(S, i, C, 1); return; }
  if (S.B[i] === TUETE) {
    /* Wundertüte platzt auf: heraus kommt ein Sonderteil, das dann ganz normal mitspielt */
    var x = [WAAG, SENK, KNALL, KNALL, HUMMEL][zz(S, 5)];
    S.B[i] = 0; S.F[i] = farbeNeu(S); S.X[i] = x; S.ID[i] = S.nid++; S.z.tueten++; C.p += 150;
    C.eff.push({ a: 'tuete', i: i, x: x });
    return;
  }
  if (S.B[i] === KAR) { S.B[i] = 0; S.z.karamell++; C.karamellWeg = true; C.p += 60; }
  else { S.B[i]--; C.p += 40; if (!S.B[i]) { S.z.kandis++; if (S.G[i]) { S.G[i]--; S.z.sirup++; C.p += 100; } } }
}
/* Endgegner getroffen: Lebenspunkte runter – bei 0 ist er besiegt und macht Platz */
function bossTreffer(S, i, C, n) {
  var b = S.boss; if (!b || b.hp <= 0) return;
  n = Math.min(n, b.hp); b.hp -= n; C.p += 80 * n;
  C.eff.push({ a: 'boss', i: i, n: n });
  if (b.hp > 0) return;
  b.zellen.forEach(function (c) { S.B[c] = 0; S.F[c] = LEER; S.X[c] = 0; S.ID[c] = 0; C.getroffen[c] = 1; });
  C.p += 3000; S.z.boss++;
  C.eff.push({ a: 'bossWeg', i: (b.y + (b.g >> 1)) * S.W + b.x + (b.g >> 1) });
}
/* Nach jedem echten Zug: alle 3 Züge (wütend: alle 2) wirft der Sauertopf saure Kruste aufs Feld */
function bossWirft(S, ph) {
  var b = S.boss;
  if (b.stand === S.gemacht) return;   /* Hilfsmittel zählen nicht */
  b.stand = S.gemacht;
  var wut = b.hp * 2 <= b.max;
  if (++b.ruhe < (wut ? 2 : 3)) return;
  b.ruhe = 0;
  var W = S.W, n = 0, kand = [], i;
  for (i = 0; i < S.B.length; i++) if (S.B[i] > 0 && S.B[i] < KAR) n++;
  var zahl = Math.min(wut ? 3 : 2, 8 - n);
  if (zahl <= 0) return;
  for (i = W; i < S.F.length; i++) {
    if (!S.M[i] || !S.M[i - W] || S.B[i] || S.B[i - W] || S.L[i] || S.F[i] < 0 || S.X[i]) continue;
    kand.push(i);
  }
  if (!kand.length) return;
  mischeListe(S, kand);
  var ziele = kand.slice(0, zahl);
  ziele.forEach(function (c) { S.F[c] = LEER; S.X[c] = 0; S.ID[c] = 0; S.B[c] = 1; });
  b.wuerfe++;
  if (ph) ph.push(schnappschuss(S, 'bosswurf', { nach: ziele, wut: wut }));
}
function neuerKontext(k) { return { k: k || 1, p: 0, akt: [], flug: [], eff: [], getroffen: {}, karamellWeg: false, sonderNeu: 0 }; }

/* Eine Welle: Gruppen auflösen (mit neuen Sonderteilen), Nachbar-Hindernisse ankratzen */
function loeseGruppen(S, gruppen, C, bevorzugt) {
  var W = S.W, H = S.H;
  gruppen.forEach(function (G) {
    var ort = G.sonder ? sonderOrt(S, G, bevorzugt) : -1;
    var geschadet = {};
    G.zellen.forEach(function (c) {
      var x = c % W, y = (c / W) | 0;
      [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].forEach(function (q) {
        if (q[0] < 0 || q[1] < 0 || q[0] >= W || q[1] >= H) return;
        var nb = q[1] * W + q[0];
        if (S.M[nb] && S.B[nb] && !geschadet[nb] && !C.getroffen[nb]) { geschadet[nb] = 1; C.getroffen[nb] = 1; schadeBlock(S, nb, C); }
      });
    });
    var neuId = 0;
    G.zellen.forEach(function (c) {
      if (c === ort) {   /* das Teil hier wird zum Sonderteil */
        if (S.G[c]) { S.G[c]--; S.z.sirup++; C.p += 100; }
        S.z.farbe[G.f]++; C.p += PUNKTE_TEIL * C.k; C.getroffen[c] = 1;
        neuId = S.ID[c];
        return;
      }
      treffe(S, c, C);
    });
    if (ort >= 0) {
      S.X[ort] = G.sonder; if (G.sonder === REGEN) S.F[ort] = BUNT;
      S.z.sonder++; C.sonderNeu++; C.p += PUNKTE_SONDER[G.sonder];
      C.eff.push({ a: 'neu', i: ort, x: G.sonder, id: neuId });
    }
    C.eff.push({ a: 'reihe', f: G.f, z: G.zellen, n: G.zellen.length });
  });
}

/* Was ein Sonderteil trifft */
function bereich(S, i, r, plus) {
  var W = S.W, H = S.H, x0 = i % W, y0 = (i / W) | 0, out = [];
  for (var dy = -r - plus; dy <= r + plus; dy++) for (var dx = -r - plus; dx <= r + plus; dx++) {
    var x = x0 + dx, y = y0 + dy;
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    var drin = (Math.abs(dx) <= r && Math.abs(dy) <= r) || (plus && ((dx === 0 && Math.abs(dy) <= r + plus) || (dy === 0 && Math.abs(dx) <= r + plus)));
    if (drin) out.push(y * W + x);
  }
  return out;
}
function zeile(S, y) { var out = []; for (var x = 0; x < S.W; x++) out.push(y * S.W + x); return out; }
function spalte(S, x) { var out = []; for (var y = 0; y < S.H; y++) out.push(y * S.W + x); return out; }
function haeufigsteFarbe(S) {
  var n = [0, 0, 0, 0, 0, 0], best = -1, bn = 0;
  for (var i = 0; i < S.F.length; i++) if (S.F[i] >= 0) n[S.F[i]]++;
  for (var f = 0; f < 6; f++) if (n[f] > bn) { bn = n[f]; best = f; }
  return best;
}
/* Ziel für die Hummel: was dem Level-Ziel am meisten hilft */
function hummelZiel(S, von, C) {
  var W = S.W, stufen = [[], [], [], [], []], i;
  var will = {}; S.ziele.forEach(function (z) { if (rest(S, z) > 0) will[z.a === 'farbe' ? 'f' + z.f : z.a] = 1; });
  for (i = 0; i < S.F.length; i++) {
    if (!S.M[i] || i === von || (C && C.getroffen[i])) continue;
    if (S.B[i] && (will.kandis && S.B[i] < KAR || will.karamell && S.B[i] === KAR || will.boss && S.B[i] === BOSS)) stufen[0].push(i);
    else if (S.L[i] && will.watte) stufen[0].push(i);
    else if (S.G[i] && will.sirup && S.F[i] >= 0) stufen[1].push(i);
    else if (will.paeckchen && S.F[i] >= 0 && i - W >= 0 && S.F[i - W] === PAECK) stufen[1].push(i);
    else if (S.F[i] >= 0 && will['f' + S.F[i]]) stufen[2].push(i);
    else if (S.B[i]) stufen[3].push(i);
    else if (S.F[i] >= 0) stufen[4].push(i);
  }
  for (var s = 0; s < stufen.length; s++) if (stufen[s].length) return stufen[s][zz(S, stufen[s].length)];
  return -1;
}
/* Sonderteil auslösen → Zellen dieser Welle treffen; neue Auslöser landen in C.akt (nächste Welle) */
function loseAus(S, a, C) {
  var W = S.W, x0 = a.i % W, y0 = (a.i / W) | 0, ziele = [], j;
  switch (a.x) {
    case WAAG: ziele = zeile(S, y0); C.eff.push({ a: 'zeile', i: a.i }); break;
    case SENK: ziele = spalte(S, x0); C.eff.push({ a: 'spalte', i: a.i }); break;
    case KNALL: ziele = bereich(S, a.i, 1, 1); C.eff.push({ a: 'knall', i: a.i, r: 1 }); break;
    case REGEN: {
      var f = a.farbe !== undefined ? a.farbe : haeufigsteFarbe(S);
      if (f >= 0) for (j = 0; j < S.F.length; j++) if (S.F[j] === f) ziele.push(j);
      C.eff.push({ a: 'bunt', i: a.i, z: ziele.slice(), f: f });
      break;
    }
    case HUMMEL: {
      ziele = [];
      [[x0 - 1, y0], [x0 + 1, y0], [x0, y0 - 1], [x0, y0 + 1]].forEach(function (q) { if (q[0] >= 0 && q[1] >= 0 && q[0] < W && q[1] < S.H) ziele.push(q[1] * W + q[0]); });
      C.eff.push({ a: 'summ', i: a.i });
      C.flug.push({ von: a.i, traegt: a.traegt || 0, f: a.f });
      break;
    }
  }
  for (j = 0; j < ziele.length; j++) treffe(S, ziele[j], C);
}
function fliege(S, fl, C) {
  var ziel = hummelZiel(S, fl.von, C);
  C.eff.push({ a: 'flug', von: fl.von, nach: ziel, traegt: fl.traegt });
  if (ziel < 0) return;
  treffe(S, ziel, C);
  /* bringt die Hummel ein Sonderteil mit, zündet es dort, wo sie landet */
  if (fl.traegt) C.akt.push({ i: ziel, x: fl.traegt, f: fl.f });
}

/* Wellen abarbeiten, bis keine Sonderteile mehr zünden */
function wellen(S, C, ph) {
  var sicher = 0;
  while ((C.akt.length || C.flug.length) && sicher++ < 200) {
    var akt = C.akt, flug = C.flug;
    C.akt = []; C.flug = []; C.eff = []; C.getroffen = {};
    flug.forEach(function (fl) { fliege(S, fl, C); });
    akt.forEach(function (a) { loseAus(S, a, C); });
    S.punkte += C.p; C.p = 0;
    if (ph) ph.push(schnappschuss(S, 'klar', { eff: C.eff, k: C.k }));
  }
}

/* ───────── Nachfallen ───────── */
function fallen(S, ph) {
  var W = S.W, H = S.H, wege = ph ? {} : null, neu = ph ? {} : null;
  function fest(i) { return !S.M[i] || S.B[i] || (S.L[i] && S.F[i] !== LEER); }
  function weg(id, x1, y1, x2, y2) {
    if (!wege) return;
    var w = wege[id];
    if (!w) { wege[id] = [[x1, y1], [x2, y2]]; return; }
    var a = w[w.length - 2], b = w[w.length - 1];
    if (a[0] === b[0] && b[0] === x2 && x1 === x2) b[1] = y2; else w.push([x2, y2]);
  }
  function bewege(von, nach) {
    S.F[nach] = S.F[von]; S.X[nach] = S.X[von]; S.ID[nach] = S.ID[von];
    weg(S.ID[von], von % W, (von / W) | 0, nach % W, (nach / W) | 0);
    S.F[von] = LEER; S.X[von] = 0; S.ID[von] = 0;
  }
  function senkrecht() {
    var etwas = false;
    for (var x = 0; x < W; x++) {
      var y = H - 1;
      while (y >= 0) {
        if (fest(y * W + x)) { y--; continue; }
        var unten = y, oben = y;
        while (oben - 1 >= 0 && !fest((oben - 1) * W + x)) oben--;
        var schreib = unten;
        for (var yy = unten; yy >= oben; yy--) {
          var i = yy * W + x;
          if (S.F[i] !== LEER) { if (yy !== schreib) { bewege(i, schreib * W + x); etwas = true; } schreib--; }
        }
        var quelle = oben - 1 < 0 || !S.M[(oben - 1) * W + x];
        if (quelle && schreib >= oben) {
          var k = 0;
          for (var y3 = schreib; y3 >= oben; y3--) {
            k++;
            var c = y3 * W + x, t = teilNeu(S);
            S.F[c] = t; S.X[c] = 0; S.ID[c] = S.nid++;
            if (wege) { wege[S.ID[c]] = [[x, oben - k], [x, y3]]; neu[S.ID[c]] = 1; }
            etwas = true;
          }
        }
        y = oben - 1;
      }
    }
    return etwas;
  }
  var links = true;
  function schraeg() {
    for (var y = H - 1; y >= 1; y--) for (var x = 0; x < W; x++) {
      var i = y * W + x;
      if (!S.M[i] || S.B[i] || S.F[i] !== LEER) continue;
      var seiten = links ? [-1, 1] : [1, -1];
      for (var s = 0; s < 2; s++) {
        var nx = x + seiten[s]; if (nx < 0 || nx >= W) continue;
        var q = (y - 1) * W + nx, unter = y * W + nx;
        if (!S.M[q] || S.B[q] || S.L[q] || S.F[q] === LEER) continue;
        if (S.M[unter] && !S.B[unter] && S.F[unter] === LEER) continue;   /* das Teil fällt lieber gerade */
        bewege(q, i); links = !links; return true;
      }
    }
    return false;
  }
  var irgendwas = false, sicher = 0;
  while (sicher++ < 400) {
    if (senkrecht()) irgendwas = true;
    if (!schraeg()) break;
    irgendwas = true;
  }
  if (ph && irgendwas) ph.push(schnappschuss(S, 'fall', { wege: wege, neu: neu }));
  return irgendwas;
}
/* Päckchen, die unten angekommen sind, fahren raus */
function paeckchenRaus(S, ph) {
  var W = S.W, H = S.H, raus = [];
  for (var i = 0; i < S.F.length; i++) {
    if (S.F[i] !== PAECK) continue;
    var y = (i / W) | 0;
    if (y === H - 1 || !S.M[i + W]) raus.push({ i: i, id: S.ID[i] });
  }
  if (!raus.length) return false;
  raus.forEach(function (r) { S.F[r.i] = LEER; S.X[r.i] = 0; S.ID[r.i] = 0; S.z.paeckchen++; S.punkte += 1000; });
  if (ph) ph.push(schnappschuss(S, 'raus', { raus: raus }));
  return true;
}

/* Nach einem Zug: Kaskaden, bis nichts mehr passiert */
function kaskaden(S, C, ph, bevorzugt) {
  var sicher = 0;
  while (sicher++ < 80) {
    wellen(S, C, ph);
    var bewegt = fallen(S, ph);
    if (paeckchenRaus(S, ph)) { fallen(S, ph); continue; }
    var gr = findeGruppen(S);
    if (!gr.length) { if (!bewegt) break; else continue; }
    C.k++; C.getroffen = {}; C.eff = [];
    S.z.besteKaskade = Math.max(S.z.besteKaskade, C.k);
    loeseGruppen(S, gr, C, bevorzugt); bevorzugt = null;
    S.punkte += C.p; C.p = 0;
    if (ph) ph.push(schnappschuss(S, 'klar', { eff: C.eff, k: C.k }));
  }
}
/* Karamell wächst, wenn zwei Züge hintereinander keins weggeputzt wurde – und nie mehr als 4 über dem Anfang
   (sonst wird es zäh statt spannend) */
function karamellWaechst(S, C, ph) {
  if (C.karamellWeg) { S.karRuhe = 0; return; }
  S.karRuhe = (S.karRuhe || 0) + 1;
  if (S.karRuhe < 2) return;
  var W = S.W, H = S.H, kand = [], zahl = 0, i;
  for (i = 0; i < S.B.length; i++) if (S.B[i] === KAR) zahl++;
  if (!zahl) return;
  if (S.karStart === undefined) S.karStart = zahl;
  if (zahl >= S.karStart + 4) return;
  S.karRuhe = 0;
  for (i = 0; i < S.B.length; i++) {
    if (S.B[i] !== KAR) continue;
    var x = i % W, y = (i / W) | 0;
    [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].forEach(function (q) {
      if (q[0] < 0 || q[1] < 0 || q[0] >= W || q[1] >= H) return;
      var j = q[1] * W + q[0];
      if (S.M[j] && !S.B[j] && !S.L[j] && S.F[j] >= 0 && !S.X[j]) kand.push([i, j]);
    });
  }
  if (!kand.length) return;
  var w = kand[zz(S, kand.length)], j2 = w[1];
  S.F[j2] = LEER; S.X[j2] = 0; S.ID[j2] = 0; S.B[j2] = KAR;
  if (ph) ph.push(schnappschuss(S, 'karamell', { von: w[0], nach: j2 }));
}

/* Mischen, wenn kein Zug mehr geht (Sonderteile, Watte und Päckchen bleiben liegen) */
function mischen(S, ph) {
  var orte = [], paare = [], i, v;
  for (i = 0; i < S.F.length; i++) if (S.F[i] >= 0 && !S.X[i] && !S.L[i]) { orte.push(i); paare.push([S.F[i], S.ID[i]]); }
  /* Farbe und Bild wandern zusammen – so sieht man die Teile über das Feld fliegen */
  for (v = 0; v < 120; v++) {
    if (v < 60) mischeListe(S, paare); else for (i = 0; i < paare.length; i++) paare[i][0] = farbeNeu(S);
    for (i = 0; i < orte.length; i++) { S.F[orte[i]] = paare[i][0]; S.ID[orte[i]] = paare[i][1]; }
    if (!findeGruppen(S).length && alleZuege(S).length) break;
  }
  if (ph) ph.push(schnappschuss(S, 'mischen', {}));
  if (findeGruppen(S).length) kaskaden(S, neuerKontext(1), ph, null);
}

/* ───────── Ziele ───────── */
function rest(S, z) {
  var i, n = 0;
  switch (z.a) {
    case 'punkte': return Math.max(0, z.n - S.punkte);
    case 'sirup': for (i = 0; i < S.G.length; i++) n += S.G[i]; return n;
    case 'kandis': for (i = 0; i < S.B.length; i++) if (S.B[i] > 0 && S.B[i] < KAR) n++; return n;
    case 'karamell': for (i = 0; i < S.B.length; i++) if (S.B[i] === KAR) n++; return n;
    case 'watte': for (i = 0; i < S.L.length; i++) if (S.L[i]) n++; return n;
    case 'paeckchen': return Math.max(0, z.n - S.z.paeckchen);
    case 'farbe': return Math.max(0, z.n - S.z.farbe[z.f]);
    case 'boss': return S.boss ? S.boss.hp : 0;
  }
  return 0;
}
function geschafft(S) { for (var k = 0; k < S.ziele.length; k++) if (rest(S, S.ziele[k]) > 0) return false; return true; }
/* 0…1: wie weit das Level geschafft ist (für Autopilot, „fast geschafft!“ und die Hilfe) */
function fortschritt(S) {
  var s = 0;
  S.ziele.forEach(function (z) { var st = z.a === 'punkte' ? z.n : Math.max(1, z.start || 1); s += Math.max(0, Math.min(1, 1 - rest(S, z) / st)); });
  return S.ziele.length ? s / S.ziele.length : 1;
}
function nachZug(S, C, ph) {
  if (geschafft(S)) { S.ende = 'sieg'; return; }
  if (S.B.indexOf(KAR) >= 0) karamellWaechst(S, C, ph);
  if (S.boss && S.boss.hp > 0) bossWirft(S, ph);
  if (S.zuege <= 0) { S.ende = 'aus'; return; }
  if (!alleZuege(S).length) mischen(S, ph);
  if (geschafft(S)) S.ende = 'sieg';
}

/* ───────── Der Zug ───────── */
function zug(S, a, b, ph, ohneZug) {
  if (S.ende) return false;
  var art = zugArt(S, a, b);
  if (!art) { if (ph) ph.push({ t: 'zurueck', a: a, b: b }); return false; }
  tausche(S, a, b);
  if (ph) ph.push(schnappschuss(S, 'tausch', { a: a, b: b }));
  if (!ohneZug) { S.zuege--; S.gemacht++; }
  if (S.pk.wartet > 0) S.pk.wartet--;
  var C = neuerKontext(1); C.flug = [];
  if (art === 'kombi') kombi(S, a, b, C, ph);
  else {
    var gr = findeGruppen(S);
    loeseGruppen(S, gr, C, [b, a]);
    S.punkte += C.p; C.p = 0;
    if (ph) ph.push(schnappschuss(S, 'klar', { eff: C.eff, k: 1 }));
  }
  kaskaden(S, C, ph, null);
  S.z.besteKaskade = Math.max(S.z.besteKaskade, C.k);
  nachZug(S, C, ph);
  return true;
}
/* Zwei Sonderteile (oder Regenbogen-Lolli) getauscht: b = wohin der Finger geschoben hat */
function kombi(S, a, b, C, ph) {
  var xa = S.X[a], xb = S.X[b], fa = S.F[a], fb = S.F[b], j;
  S.z.kombis++;
  function weg(i) { if (S.G[i]) { S.G[i]--; S.z.sirup++; C.p += 100; } S.F[i] = LEER; S.X[i] = 0; S.ID[i] = 0; C.getroffen[i] = 1; }
  var streifen = function (x) { return x === WAAG || x === SENK; };
  if (xa === REGEN && xb === REGEN) {
    weg(a); weg(b);
    C.eff.push({ a: 'alles', i: b });
    for (j = 0; j < S.F.length; j++) treffe(S, j, C);
  } else if (xa === REGEN || xb === REGEN) {
    var lolli = xa === REGEN ? a : b, ander = lolli === a ? b : a, xo = S.X[ander], fo = S.F[ander];
    weg(lolli);
    if (!xo) {
      var z = []; for (j = 0; j < S.F.length; j++) if (S.F[j] === fo) z.push(j);
      C.eff.push({ a: 'bunt', i: lolli, z: z, f: fo });
      z.forEach(function (c) { treffe(S, c, C); });
    } else {
      /* alle Teile dieser Farbe werden zu solchen Sonderteilen und zünden */
      var orte = [];
      for (j = 0; j < S.F.length; j++) if (S.F[j] === fo && !S.L[j]) { if (!S.X[j] || j === ander) { S.X[j] = streifen(xo) ? (zz(S, 2) ? WAAG : SENK) : xo; } orte.push(j); }
      C.eff.push({ a: 'bunt', i: lolli, z: orte.slice(), f: fo, wird: xo });
      if (ph) ph.push(schnappschuss(S, 'verwandeln', { eff: C.eff.slice(), k: 1 }));
      C.eff = [];
      mischeListe(S, orte).forEach(function (c) { treffe(S, c, C); });
    }
  } else if (streifen(xa) && streifen(xb)) {
    weg(a); weg(b);
    C.eff.push({ a: 'zeile', i: b }, { a: 'spalte', i: b });
    zeile(S, (b / S.W) | 0).concat(spalte(S, b % S.W)).forEach(function (c) { treffe(S, c, C); });
  } else if ((streifen(xa) && xb === KNALL) || (xa === KNALL && streifen(xb))) {
    weg(a); weg(b);
    var bx = b % S.W, by = (b / S.W) | 0, d;
    for (d = -1; d <= 1; d++) {
      if (by + d >= 0 && by + d < S.H) { C.eff.push({ a: 'zeile', i: (by + d) * S.W + bx }); zeile(S, by + d).forEach(function (c) { treffe(S, c, C); }); }
      if (bx + d >= 0 && bx + d < S.W) { C.eff.push({ a: 'spalte', i: by * S.W + bx + d }); spalte(S, bx + d).forEach(function (c) { treffe(S, c, C); }); }
    }
  } else if (xa === KNALL && xb === KNALL) {
    weg(a); weg(b);
    C.eff.push({ a: 'knall', i: b, r: 2 });
    bereich(S, b, 2, 1).forEach(function (c) { treffe(S, c, C); });
  } else if (xa === HUMMEL && xb === HUMMEL) {
    weg(a); weg(b);
    C.eff.push({ a: 'summ', i: b });
    C.flug.push({ von: b, traegt: 0, f: fb }, { von: b, traegt: 0, f: fb }, { von: b, traegt: 0, f: fb });
  } else {
    /* Hummel + Streifen/Knallbonbon: die Hummel trägt das andere Sonderteil zu ihrem Ziel */
    var mit = xa === HUMMEL ? xb : xa;
    weg(a); weg(b);
    C.eff.push({ a: 'summ', i: b });
    C.flug.push({ von: b, traegt: mit, f: xa === HUMMEL ? fb : fa });
  }
  S.punkte += C.p; C.p = 0;
  if (ph) ph.push(schnappschuss(S, 'klar', { eff: C.eff, k: 1, kombi: true }));
}

/* ───────── Hilfsmittel (kosten keinen Zug) ───────── */
function loeffel(S, i, ph) {
  if (S.ende || !S.M[i]) return false;
  if (S.F[i] === PAECK || (S.F[i] === LEER && !S.B[i])) return false;
  var C = neuerKontext(1); C.flug = [];
  C.eff.push({ a: 'loeffel', i: i });
  if (S.B[i] === BOSS) { C.getroffen[i] = 1; bossTreffer(S, i, C, 4); } else treffe(S, i, C);   /* der Löffel haut beim Endgegner richtig rein */
  S.punkte += C.p; C.p = 0;
  if (ph) ph.push(schnappschuss(S, 'klar', { eff: C.eff, k: 1 }));
  kaskaden(S, C, ph, null); nachZug(S, C, ph); return true;
}
function besen(S, i, ph) {
  if (S.ende || !S.M[i]) return false;
  var C = neuerKontext(1); C.flug = [];
  C.eff.push({ a: 'besen', i: i });
  zeile(S, (i / S.W) | 0).forEach(function (c) { treffe(S, c, C); });
  S.punkte += C.p; C.p = 0;
  if (ph) ph.push(schnappschuss(S, 'klar', { eff: C.eff, k: 1 }));
  kaskaden(S, C, ph, null); nachZug(S, C, ph); return true;
}
function freiTausch(S, a, b, ph) {
  if (S.ende || !nachbarn(S, a, b) || !beweglich(S, a) || !beweglich(S, b)) return false;
  if (zugArt(S, a, b)) return zug(S, a, b, ph, true);
  tausche(S, a, b);
  if (ph) ph.push(schnappschuss(S, 'tausch', { a: a, b: b }));
  var C = neuerKontext(1); C.flug = [];
  nachZug(S, C, ph); return true;
}
/* Naschfest: übrige Züge werden zu Streifen, alle Sonderteile zünden – gibt Extra-Punkte */
function naschfest(S, ph) {
  var C = neuerKontext(1); C.flug = [];
  var runde = 0;
  while (runde++ < 12) {
    if (S.zuege > 0) {
      var kand = []; for (var i = 0; i < S.F.length; i++) if (S.F[i] >= 0 && !S.X[i] && !S.L[i]) kand.push(i);
      mischeListe(S, kand);
      var n = Math.min(S.zuege, kand.length, 10), neu = kand.slice(0, n);
      neu.forEach(function (c) { S.X[c] = zz(S, 2) ? WAAG : SENK; });
      S.zuege -= n; S.punkte += 150 * n;
      if (ph && n) ph.push(schnappschuss(S, 'verwandeln', { eff: neu.map(function (c) { return { a: 'fest', i: c }; }), fest: true }));
      if (!n) S.zuege = 0;
    }
    var sonder = []; for (var j = 0; j < S.F.length; j++) if (S.X[j]) sonder.push(j);
    if (!sonder.length && S.zuege <= 0) break;
    C.getroffen = {}; C.eff = []; C.k = 1;
    mischeListe(S, sonder).forEach(function (c) { treffe(S, c, C); });
    S.punkte += C.p; C.p = 0;
    if (ph) ph.push(schnappschuss(S, 'klar', { eff: C.eff, k: C.k, fest: true }));
    kaskaden(S, C, ph, null);
  }
}
/* Tipp: ein guter Zug (für das Wackeln nach ein paar Sekunden) */
function tipp(S) {
  var z = alleZuege(S); if (!z.length) return null;
  var best = null, bw = -1;
  z.forEach(function (m) {
    var w = (S.X[m[0]] ? 3 : 0) + (S.X[m[1]] ? 3 : 0);
    var K = kopie(S); tausche(K, m[0], m[1]);
    var gr = findeGruppen(K); gr.forEach(function (G) { w += G.zellen.length + (G.sonder ? 4 : 0); });
    if (w > bw) { bw = w; best = m; }
  });
  return best;
}

/* ───────── Autopilot (für die Balance-Probe) ───────── */
function paeckTiefe(S) { var s = 0; for (var i = 0; i < S.F.length; i++) if (S.F[i] === PAECK) s += (i / S.W) | 0; return s; }
function bewerte(S, m) {
  var K = kopie(S); K.zs = (S.zs ^ 0x9E3779B9) >>> 0;
  var vorher = fortschritt(K), pv = K.punkte, tv = paeckTiefe(K), sv = K.z.sonder;
  zug(K, m[0], m[1], null);
  var w = (fortschritt(K) - vorher) * 1000 + (K.punkte - pv) * 0.004 + (K.z.sonder - sv) * 6 + (paeckTiefe(K) - tv) * 4;
  if (K.ende === 'sieg') w += 5000;
  return w;
}
/* art: 'gut' = immer der beste Zug, 'mittel' = oft der beste, 'kind' = meist irgendeiner */
function botZug(S, art) {
  var z = alleZuege(S); if (!z.length) return null;
  var p = art === 'gut' ? 1 : art === 'mittel' ? 0.55 : art === 'kind' ? 0.22 : 0;
  if (zufall(S) >= p) return z[zz(S, z.length)];
  var best = z[0], bw = -Infinity;
  for (var k = 0; k < z.length; k++) { var w = bewerte(S, z[k]); if (w > bw) { bw = w; best = z[k]; } }
  return best;
}
function spieleDurch(L, seed, art) {
  var S = neuerZustand(L, seed), sicher = 0;
  while (!S.ende && sicher++ < 400) {
    var m = botZug(S, art);
    if (!m) { mischen(S, null); continue; }
    zug(S, m[0], m[1], null);
  }
  var sieg = S.ende === 'sieg', uebrig = S.zuege;
  if (sieg) naschfest(S, null);
  return { sieg: sieg, uebrig: uebrig, punkte: S.punkte, fortschritt: fortschritt(S), zuege: S.gemacht };
}

NT.kern = {
  LEER: LEER, PAECK: PAECK, BUNT: BUNT, KAR: KAR, BOSS: BOSS, TUETE: TUETE, WAAG: WAAG, SENK: SENK, KNALL: KNALL, REGEN: REGEN, HUMMEL: HUMMEL,
  neuerZustand: neuerZustand, kopie: kopie, alsDaten: alsDaten, zugArt: zugArt, alleZuege: alleZuege, zug: zug,
  loeffel: loeffel, besen: besen, freiTausch: freiTausch, naschfest: naschfest, mischen: mischen, tipp: tipp,
  rest: rest, geschafft: geschafft, fortschritt: fortschritt, setzeSonder: setzeSonder, findeGruppen: findeGruppen,
  botZug: botZug, spieleDurch: spieleDurch, schnappschuss: schnappschuss, zufall: zufall, nachbarn: nachbarn, beweglich: beweglich
};
})();
/* Naschwerk – Welten, Formen und Level.
   Die ersten Level sind von Hand gebaut (sie erklären nach und nach alles), danach baut der Level-Bauer jedes Level
   aus seiner Nummer – immer gleich, also hat jeder dieselben Level. Es gibt kein letztes Level.
   Züge und Stern-Grenzen kommen aus der Balance-Probe (Autopilot, siehe test.html → __balance). */
(function () {
'use strict';
var NT = window.NaschTeile = window.NaschTeile || {};
var K = NT.kern;

/* ───────── Naschereien (eigene Formen, damit man sie auch ohne Farben auseinanderhält) ───────── */
var SORTEN = [
  { name: 'Corazón de fresa', viele: 'Corazones de fresa', form: 'herz', farbe: '#ff3d5a', hell: '#ff9aa8', dunkel: '#b3122f' },
  { name: 'Rodajas de naranja', viele: 'Rodajas de naranja', form: 'taler', farbe: '#ff8a1f', hell: '#ffc27a', dunkel: '#b85300' },
  { name: 'Estrella de limón', viele: 'Estrellas de limón', form: 'stern', farbe: '#ffd21f', hell: '#fff09a', dunkel: '#b88a00' },
  { name: 'Cubos de manzana', viele: 'Cubos de manzana', form: 'wuerfel', farbe: '#3ccf5e', hell: '#a6f0a0', dunkel: '#16813a' },
  { name: 'Gotas de arándano', viele: 'Gotas de arándano', form: 'tropfen', farbe: '#2f8dff', hell: '#9ccbff', dunkel: '#1150b8' },
  { name: 'Cristal de uva', viele: 'Cristales de uva', form: 'kristall', farbe: '#a35cff', hell: '#d6b3ff', dunkel: '#6420c2' }
];

/* ───────── Welten ───────── */
var WELTEN = [
  { id: 'wiese', name: 'Prado de Caramelos', sym: '🌼', a: '#7fd36b', b: '#2f8a3e', c: '#d8f7a8', feld: '#2e6b2f', deko: ['🌼', '🌷', '🍬', '🦋'], text: 'Zumbita te enseña cómo se juega La Dulcería.' },
  { id: 'backstube', name: 'Horno de Galletas', sym: '🍪', a: '#f0b76a', b: '#8a5223', c: '#ffe7bd', feld: '#6b3d17', deko: ['🍪', '🥨', '🧁', '🥛'], text: 'Hay terrones de azúcar en el horno – ¡rómpelos con combinaciones al lado!' },
  { id: 'schoko', name: 'Río de Chocolate', sym: '🍫', a: '#b57a4f', b: '#4a2814', c: '#f2c79c', feld: '#3e2010', deko: ['🍫', '🛶', '🌰', '🍩'], text: 'Los paquetes bajan flotando por el río – ¡llévalos hasta abajo!' },
  { id: 'eiscafe', name: 'Heladería', sym: '🍦', a: '#8fd8f0', b: '#2a6f9c', c: '#e8fbff', feld: '#24577a', deko: ['🍦', '🍨', '❄️', '🍧'], text: 'Terrones gruesos y almíbar doble – ¡ahora hace fresco!' },
  { id: 'lebkuchen', name: 'Pueblo de Jengibre', sym: '🎄', a: '#e86a5a', b: '#7a1f1f', c: '#ffd9c2', feld: '#5c1717', deko: ['🎄', '⭐', '🎁', '🔔'], text: 'El algodón de azúcar atrapa las golosinas – ¡libéralas!' },
  { id: 'wolken', name: 'Nubes de Algodón', sym: '☁️', a: '#f6a8d8', b: '#8e3f8c', c: '#fff0fb', feld: '#6c2a6a', deko: ['☁️', '🌈', '🎈', '✨'], text: 'Muy por encima de las nubes, el tablero tiene huecos.' },
  { id: 'kirmes', name: 'Feria del Chicle', sym: '🎡', a: '#ff8ac0', b: '#a02866', c: '#ffe0f0', feld: '#7a1d4e', deko: ['🎡', '🎠', '🎪', '🍭'], text: 'El caramelo se pega y crece – ¡límpialo antes de que se extienda!' },
  { id: 'marmelade', name: 'Jardín de Mermelada', sym: '🍓', a: '#ff6b81', b: '#8f1d33', c: '#ffd3da', feld: '#6e1426', deko: ['🍓', '🍒', '🫐', '🌿'], text: 'Todo a la vez – ¡demuestra lo que sabes!' },
  { id: 'honig', name: 'Bosque de Miel', sym: '🍯', a: '#ffc23d', b: '#8a5a00', c: '#fff0bf', feld: '#6a4200', deko: ['🍯', '🌲', '🍄', '🌻'], text: 'El hogar de Zumbita – aquí todo zumba.' },
  { id: 'karamell', name: 'Desierto de Caramelo', sym: '🏜️', a: '#e8b06a', b: '#7a4a17', c: '#fff0d4', feld: '#5c3610', deko: ['🏜️', '🌵', '☀️', '🪨'], text: 'Arena caliente y caramelo pegajoso.' },
  { id: 'pudding', name: 'Playa de Flan', sym: '🏖️', a: '#5fd0d8', b: '#1d6e8a', c: '#dafaff', feld: '#155468', deko: ['🏖️', '🐚', '⛱️', '🌴'], text: 'Gelatina temblorosa y castillos de arena junto al mar.' },
  { id: 'lakritz', name: 'Mina de Regaliz', sym: '⛏️', a: '#7d7f9c', b: '#2a2b40', c: '#dfe0f2', feld: '#22233a', deko: ['⛏️', '💎', '🔦', '🪨'], text: 'En lo profundo de la montaña brillan los cristales.' },
  { id: 'brause', name: 'Volcán Efervescente', sym: '🌋', a: '#ff7b3d', b: '#8a2200', c: '#ffdcc2', feld: '#651a00', deko: ['🌋', '🔥', '💥', '⚡'], text: 'Todo burbujea y chisporrotea – ¡petardos dulces por todas partes!' },
  { id: 'popcorn', name: 'Cine de Palomitas', sym: '🍿', a: '#ff5d6c', b: '#5c1620', c: '#ffe6c2', feld: '#40101a', deko: ['🍿', '🎬', '🎟️', '🥤'], text: 'Se apagan las luces – ¡que empiece el festín!' },
  { id: 'torte', name: 'Castillo de Pasteles', sym: '🏰', a: '#c49bff', b: '#4d2a8a', c: '#f2e6ff', feld: '#3b1f6b', deko: ['🏰', '🎂', '👑', '🕯️'], text: 'En el castillo espera el pastel más grande del mundo.' },
  { id: 'sternen', name: 'Dulces Estelares', sym: '🌙', a: '#5a6bd8', b: '#141a4a', c: '#d6dcff', feld: '#10153a', deko: ['🌙', '⭐', '🪐', '✨'], text: 'De noche bajo las estrellas – la dulcería soñada de Zumbita.' }
];
var JE_WELT = 15;
function weltVon(n) { return Math.floor((n - 1) / JE_WELT); }
function welt(n) { var w = weltVon(n); return WELTEN[w % WELTEN.length]; }
function weltRunde(n) { return Math.floor(weltVon(n) / WELTEN.length) + 1; }

/* ───────── Formen ('#' = Feld, '.' = Lücke) ───────── */
var FORMEN = {
  q7: ['#######', '#######', '#######', '#######', '#######', '#######', '#######'],
  q8: ['########', '########', '########', '########', '########', '########', '########', '########'],
  q9: ['#########', '#########', '#########', '#########', '#########', '#########', '#########', '#########', '#########'],
  hoch: ['########', '########', '########', '########', '########', '########', '########', '########', '########'],
  ecken: ['.#######.', '#########', '#########', '#########', '#########', '#########', '#########', '#########', '.#######.'],
  raute: ['...###...', '..#####..', '.#######.', '#########', '#########', '#########', '.#######.', '..#####..', '...###...'],
  herz: ['.###.###.', '#########', '#########', '#########', '#########', '.#######.', '..#####..', '...###...'],
  kreuz: ['..#####..', '..#####..', '#########', '#########', '#########', '#########', '#########', '..#####..', '..#####..'],
  tuerme: ['####.####', '####.####', '####.####', '#########', '#########', '#########', '#########', '#########', '#########'],
  ring: ['#########', '#########', '###...###', '###...###', '###...###', '#########', '#########', '#########', '#########'],
  torte: ['..#####..', '..#####..', '.#######.', '.#######.', '#########', '#########', '#########', '#########', '#########'],
  treppe: ['#####....', '######...', '#######..', '########.', '#########', '#########', '#########', '#########', '#########'],
  sanduhr: ['#########', '#########', '.#######.', '..#####..', '..#####..', '.#######.', '#########', '#########', '#########'],
  bruecke: ['###...###', '###...###', '###...###', '#########', '#########', '#########', '#########', '#########'],
  bonbon: ['##.....##', '###...###', '#########', '#########', '#########', '#########', '#########', '###...###', '##.....##'],
  becher: ['#########', '#########', '#########', '#########', '#########', '.#######.', '.#######.', '..#####..', '..#####..'],
  pilz: ['..#####..', '.#######.', '#########', '#########', '#########', '...###...', '..#####..', '..#####..', '..#####..'],
  welle: ['###....##', '####..###', '#########', '#########', '#########', '#########', '#########', '###..####', '##....###']
};
function maske(name) {
  var f = FORMEN[name], h = f.length, w = f[0].length, m = [];
  for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) m.push(f[y].charAt(x) === '#' ? 1 : 0);
  return { w: w, h: h, m: m };
}

/* eigener kleiner Zufall für den Level-Bauer (gleiche Nummer = gleiches Level) */
function wuerfel(seed) {
  var a = seed >>> 0;
  return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ───────── Muster für Sirup, Kandis, Watte ───────── */
function zellenMit(F, pruef) { var out = []; for (var y = 0; y < F.h; y++) for (var x = 0; x < F.w; x++) { var i = y * F.w + x; if (F.m[i] && pruef(x, y, i)) out.push(i); } return out; }
var MUSTER = {
  alles: function () { return true; },
  mitte: function (x, y, i, F) { return Math.abs(x - (F.w - 1) / 2) <= F.w / 4 + 0.6 && Math.abs(y - (F.h - 1) / 2) <= F.h / 4 + 0.6; },
  rand: function (x, y, i, F) { return x === 0 || y === 0 || x === F.w - 1 || y === F.h - 1 || !F.m[i - 1] || !F.m[i + 1] || (i - F.w >= 0 && !F.m[i - F.w]) || (i + F.w < F.m.length && !F.m[i + F.w]); },
  unten: function (x, y, i, F) { return y >= F.h - 3; },
  unten2: function (x, y, i, F) { return y >= F.h - 2; },
  oben: function (x, y, i, F) { return y <= 2; },
  kreuz: function (x, y, i, F) { return Math.abs(x - (F.w - 1) / 2) < 1 || Math.abs(y - (F.h - 1) / 2) < 1; },
  diagonal: function (x, y, i, F) { return x === y || x === F.w - 1 - y; },
  streifen: function (x, y) { return y % 2 === 0; },
  spalten: function (x) { return x % 2 === 1; },
  schach: function (x, y) { return (x + y) % 2 === 0; },
  ecken: function (x, y, i, F) { return (x < 3 || x > F.w - 4) && (y < 3 || y > F.h - 4); },
  seiten: function (x, y, i, F) { return x < 2 || x > F.w - 3; },
  ring2: function (x, y, i, F) { var d = Math.max(Math.abs(x - (F.w - 1) / 2), Math.abs(y - (F.h - 1) / 2)); return d >= 1.5 && d <= 2.5; },
  punkte: function (x, y) { return x % 3 === 1 && y % 3 === 1; },
  rauten: function (x, y, i, F) { var d = Math.abs(x - (F.w - 1) / 2) + Math.abs(y - (F.h - 1) / 2); return d <= 2.5; }
};
function muster(F, name) { var fn = MUSTER[name]; return zellenMit(F, function (x, y, i) { return fn(x, y, i, F); }); }

/* ───────── Von Hand gebaute erste Level (sie erklären alles nach und nach) ───────── */
function L0(def) { return def; }
var ERSTE = [
  L0({ form: 'q7', farben: 4, zuege: 14, ziele: [{ a: 'punkte', n: 4500 }], tipp: 'Desliza una pieza hacia su vecina – si quedan 3 iguales en línea, desaparecen.' }),
  L0({ form: 'q7', farben: 4, zuege: 16, ziele: [{ a: 'farbe', f: 0, n: 28 }], tipp: 'Reúne los corazones de fresa: cuenta cada corazón que desaparece.' }),
  L0({ form: 'q8', farben: 5, zuege: 18, ziele: [{ a: 'farbe', f: 4, n: 20 }, { a: 'farbe', f: 2, n: 20 }], tipp: '4 en línea forman un rayado. ¡Barre toda una fila!', start: ['streifen'] }),
  L0({ form: 'q8', farben: 5, zuege: 20, ziele: [{ a: 'sirup' }], sirup: 'mitte', tipp: 'Debajo de algunas piezas hay almíbar rosa. Haz combinaciones ahí y desaparece.' }),
  L0({ form: 'ecken', farben: 5, zuege: 22, ziele: [{ a: 'sirup' }], sirup: 'kreuz', tipp: 'Las combinaciones en forma de L o T forman un petardo dulce – ¡revienta todo lo que tiene alrededor!', start: [3] }),
  L0({ form: 'q8', farben: 5, zuege: 20, ziele: [{ a: 'farbe', f: 3, n: 24 }, { a: 'farbe', f: 1, n: 24 }], tipp: 'Cuatro en cuadrado llaman a un abejorro. Vuela justo adonde lo necesitas.', start: [5] }),
  L0({ form: 'q9', farben: 5, zuege: 22, ziele: [{ a: 'sirup' }], sirup: 'alles', tipp: '5 en línea forman un pirulí arcoíris. Cámbialo por una pieza – ¡desaparecen todas las de ese tipo!', start: [4] }),
  L0({ form: 'herz', farben: 5, zuege: 22, ziele: [{ a: 'sirup' }], sirup: 'alles', tipp: 'Intercambia dos piezas especiales – ¡vaya espectáculo!', start: ['streifen', 3] }),
  L0({ form: 'q9', farben: 5, zuege: 24, ziele: [{ a: 'punkte', n: 9000 }], tipp: 'Si las piezas nuevas que caen forman combinaciones solas, ganas más puntos.' }),
  L0({ form: 'raute', farben: 5, zuege: 24, ziele: [{ a: 'sirup' }, { a: 'farbe', f: 1, n: 20 }], sirup: 'rauten', tipp: 'Dos objetivos a la vez – arriba siempre ves lo que falta.' }),
  L0({ form: 'tuerme', farben: 5, zuege: 24, ziele: [{ a: 'farbe', f: 0, n: 30 }, { a: 'farbe', f: 4, n: 30 }] }),
  L0({ form: 'q9', farben: 5, zuege: 24, ziele: [{ a: 'sirup' }], sirup: 'ring2', sirupDick: 'mitte' }),
  L0({ form: 'kreuz', farben: 5, zuege: 26, ziele: [{ a: 'sirup' }], sirup: 'alles' }),
  L0({ form: 'torte', farben: 5, zuege: 26, ziele: [{ a: 'farbe', f: 2, n: 35 }, { a: 'sirup' }], sirup: 'unten' }),
  L0({ form: 'bonbon', farben: 5, zuege: 28, ziele: [{ a: 'sirup' }], sirup: 'alles', knifflig: true }),
  /* Welt 2: Kandis */
  L0({ form: 'q8', farben: 5, zuege: 20, ziele: [{ a: 'kandis' }], kandis: 'unten2', kandisDick: 1, tipp: 'Los terrones se rompen cuando desaparece una combinación justo al lado.' })
];

/* ───────── Level-Bauer ───────── */
/* Welche Ziele eine Welt mag (später kommt alles zusammen) */
var ZIEL_ARTEN = [
  ['sirup', 'farbe', 'sirup', 'punkte'],
  ['kandis', 'sirup', 'kandis', 'farbe'],
  ['paeckchen', 'kandis', 'sirup', 'paeckchen'],
  ['kandis', 'sirup', 'paeckchen', 'farbe'],
  ['watte', 'sirup', 'kandis', 'paeckchen'],
  ['watte', 'sirup', 'paeckchen', 'kandis', 'farbe'],
  ['karamell', 'sirup', 'kandis', 'watte', 'paeckchen'],
  ['sirup', 'kandis', 'paeckchen', 'watte', 'karamell', 'farbe']
];
var FORM_ARTEN = [
  ['q8', 'q9', 'ecken', 'raute', 'herz', 'kreuz', 'tuerme', 'torte'],
  ['q8', 'q9', 'ecken', 'torte', 'becher', 'kreuz', 'tuerme', 'hoch'],
  ['q9', 'hoch', 'tuerme', 'becher', 'torte', 'ecken', 'pilz'],
  ['q9', 'ecken', 'raute', 'ring', 'sanduhr', 'kreuz', 'hoch'],
  ['q9', 'herz', 'torte', 'tuerme', 'bonbon', 'ecken', 'kreuz'],
  ['ring', 'bruecke', 'sanduhr', 'bonbon', 'welle', 'raute', 'treppe'],
  ['q9', 'ecken', 'kreuz', 'ring', 'torte', 'herz', 'pilz', 'welle'],
  ['q9', 'ecken', 'raute', 'herz', 'kreuz', 'tuerme', 'ring', 'torte', 'treppe', 'sanduhr', 'bruecke', 'bonbon', 'becher', 'pilz', 'welle']
];
function waehle(r, liste) { return liste[Math.floor(r() * liste.length)]; }

function baueAusNummer(n) {
  var r = wuerfel(n * 7919 + 17), w = weltVon(n), stufe = Math.min(w, ZIEL_ARTEN.length - 1), pos = (n - 1) % JE_WELT;
  var runde = weltRunde(n);
  var def = { form: waehle(r, FORM_ARTEN[stufe]), farben: 5, ziele: [] };
  /* ab Welt 6 manchmal 6 Sorten (schwerer), aber nie zwei Mal hintereinander */
  if (w >= 5 && pos % 4 === 2) def.farben = 6;
  if (runde > 1 && pos % 3 === 2) def.farben = 6;
  var dick = Math.min(3, 1 + Math.floor(w / 3) + (pos >= 10 ? 1 : 0));
  /* erstes Level einer Welt: das neue Ding der Welt in Ruhe kennenlernen */
  var haupt = pos === 0 ? ZIEL_ARTEN[stufe][0] : waehle(r, ZIEL_ARTEN[stufe]);
  function fuege(art) {
    switch (art) {
      case 'sirup': def.ziele.push({ a: 'sirup' }); def.sirup = waehle(r, ['alles', 'mitte', 'rand', 'unten', 'kreuz', 'diagonal', 'streifen', 'schach', 'ecken', 'ring2', 'rauten', 'seiten']); if (w >= 3 && r() < 0.45) def.sirupDick = waehle(r, ['mitte', 'ecken', 'unten2', 'punkte']); break;
      case 'kandis': def.ziele.push({ a: 'kandis' }); def.kandis = waehle(r, ['unten2', 'punkte', 'ecken', 'seiten', 'ring2', 'streifen', 'rauten']); def.kandisDick = 1 + Math.floor(r() * dick); break;
      case 'paeckchen': def.ziele.push({ a: 'paeckchen', n: 2 + Math.floor(r() * Math.min(3, 1 + Math.floor(w / 2))) }); def.paeck = { max: r() < 0.35 ? 1 : 2, abstand: 3 }; break;
      case 'watte': def.ziele.push({ a: 'watte' }); def.watte = waehle(r, ['kreuz', 'diagonal', 'punkte', 'ring2', 'seiten', 'streifen', 'mitte']); break;
      case 'karamell': def.ziele.push({ a: 'karamell' }); def.karamell = 3 + Math.floor(r() * 5); break;
      case 'farbe': {
        var zahl = r() < 0.5 ? 2 : (r() < 0.6 ? 1 : 3), genommen = {};
        for (var k = 0; k < zahl; k++) { var f; do { f = Math.floor(r() * 5); } while (genommen[f]); genommen[f] = 1; def.ziele.push({ a: 'farbe', f: f, n: 5 * Math.round((18 + r() * 22 + w * 1.5) / 5) }); }
        break;
      }
      case 'punkte': def.ziele.push({ a: 'punkte', n: 1000 * Math.round(8 + r() * 10 + w * 2) }); break;
    }
  }
  fuege(haupt);
  /* zweites Ziel: ab Welt 3 öfter, nie gleich dem ersten */
  if (haupt !== 'punkte' && r() < Math.min(0.75, 0.25 + w * 0.08) && pos !== 0) {
    var zweit; var sicher = 0;
    do { zweit = waehle(r, ZIEL_ARTEN[stufe]); } while ((zweit === haupt || zweit === 'punkte' || (zweit === 'karamell' && haupt === 'kandis')) && sicher++ < 20);
    if (zweit !== haupt && zweit !== 'punkte') fuege(zweit);
  }
  /* Hindernisse ohne eigenes Ziel (machen es abwechslungsreich) */
  if (!def.kandis && w >= 1 && r() < 0.35) { def.kandis = waehle(r, ['punkte', 'ecken', 'seiten']); def.kandisDick = 1 + Math.floor(r() * Math.min(2, dick)); def.kandisDeko = true; }
  if (!def.watte && w >= 4 && r() < 0.25) { def.watte = waehle(r, ['punkte', 'diagonal']); def.watteDeko = true; }
  def.knifflig = pos % 5 === 4;
  /* Wundertüten (ab Welt 2, nicht in kniffligen Leveln): kleine Überraschung, die hilft */
  if (w >= 1 && !def.knifflig && r() < 0.32) def.tueten = waehle(r, ['punkte', 'ecken', 'diagonal', 'seiten']);
  return def;
}

/* Endgegner am Ende jeder Welt: der Sauertopf sitzt unten in der Mitte und wirft saure Kruste */
var BOSS_FORMEN = ['q9', 'q9', 'ecken', 'torte', 'tuerme', 'becher', 'q9', 'kreuz'];
function istBoss(n) { return n % JE_WELT === 0; }
function bossDef(n) {
  var w = weltVon(n), runde = weltRunde(n), r = wuerfel(n * 4513 + 7);
  var def = { form: n === 15 ? 'q9' : waehle(r, BOSS_FORMEN), farben: 5, ziele: [{ a: 'boss' }], boss: { hp: 24 + Math.round(w * 1.2) + (runde - 1) * 4 } };
  if (n === 15) def.tipp = '¡Es Don Agrio! Haz combinaciones justo a su lado – cada una lo golpea. Los rayados y los petardos dulces pegan muy fuerte.';
  if (w >= 2 && r() < 0.6) { def.kandis = waehle(r, ['punkte', 'ecken', 'seiten']); def.kandisDick = 1 + (w >= 6 ? 1 : 0); def.kandisDeko = true; }
  if (w >= 4 && r() < 0.4) { def.watte = waehle(r, ['punkte', 'diagonal']); def.watteDeko = true; }
  if (runde > 1 && r() < 0.3) def.farben = 6;
  return def;
}
/* Wo der Endgegner sitzt: so weit unten wie möglich, mittig, auf lauter Feldern */
function bossOrt(F) {
  var x0 = Math.floor((F.w - 3) / 2);
  for (var y = F.h - 3; y >= 2; y--) {
    var ok = true;
    for (var dy = 0; dy < 3 && ok; dy++) for (var dx = 0; dx < 3; dx++) if (!F.m[(y + dy) * F.w + x0 + dx]) { ok = false; break; }
    if (ok) return { x: x0, y: y };
  }
  return null;
}

/* Ziele kleiner oder größer machen, damit ein Level eine schöne Länge hat (f kommt aus der Balance-Probe) */
function trimme(L, f) {
  if (!f || f === 1) return;
  if (L.boss) L.boss.hp = Math.max(10, Math.round(L.boss.hp * f));
  L.ziele.forEach(function (z) {
    if (!z.n) return;
    var neu = z.n * f;
    if (z.a === 'paeckchen') z.n = f > 1 ? z.n : Math.max(1, Math.round(neu));
    else if (z.a === 'punkte') z.n = Math.max(2000, Math.round(neu / 500) * 500);
    else z.n = Math.max(8, Math.round(neu / 2) * 2);
  });
  if (f >= 1) return;
  function stutze(arr, pruef) {
    var zellen = [];
    for (var i = 0; i < arr.length; i++) if (pruef(i)) zellen.push(i);
    zellen.sort(function (a, b) { return ((a * 7919) % 1009) - ((b * 7919) % 1009); });
    var weg = Math.min(zellen.length - 1, Math.round(zellen.length * (1 - f)));
    for (var k = 0; k < weg; k++) arr[zellen[k]] = 0;
  }
  var ziel = {};
  L.ziele.forEach(function (z) { ziel[z.a] = 1; });
  /* sehr zähe Level: erst eine Sorte weniger, dann Schmuck-Hindernisse weg */
  if (f <= 0.6 && L.farben > 5) L.farben = 5;
  if (ziel.sirup) stutze(L.sirup, function (i) { return L.sirup[i] > 0; });
  if (ziel.karamell) stutze(L.block, function (i) { return L.block[i] === K.KAR; });
  if (ziel.kandis || f > 0.5) stutze(L.block, function (i) { return L.block[i] > 0 && L.block[i] < K.KAR; });
  else for (var i = 0; i < L.block.length; i++) if (L.block[i] !== K.KAR && L.block[i] !== K.TUETE) L.block[i] = 0;
  if (ziel.watte || f > 0.5) stutze(L.watte, function (i) { return L.watte[i] > 0; });
  else L.watte = L.watte.map(function () { return 0; });
}

/* Aus der Beschreibung ein fertiges Level machen */
function fertig(n, def, faktor) {
  var F = maske(def.form), cells = F.w * F.h, i, bo = def.boss ? bossOrt(F) : null;
  if (def.boss && !bo) { F = maske('q9'); bo = bossOrt(F); }
  var L = { nr: n, w: F.w, h: F.h, maske: F.m, farben: def.farben, ziele: def.ziele.map(function (z) { var c = {}; for (var k in z) c[k] = z[k]; return c; }),
    sirup: new Array(cells).fill(0), block: new Array(cells).fill(0), watte: new Array(cells).fill(0), tipp: def.tipp || '', knifflig: !!def.knifflig, start: def.start || null };
  if (def.kandis) muster(F, def.kandis).forEach(function (c) { L.block[c] = def.kandisDick || 1; });
  if (def.karamell) {
    var r = wuerfel(n * 31 + 5), frei = zellenMit(F, function (x, y, c) { return !L.block[c] && y >= 2; });
    for (i = 0; i < def.karamell && frei.length; i++) { var k = Math.floor(r() * frei.length); L.block[frei[k]] = K.KAR; frei.splice(k, 1); }
  }
  if (def.tueten) { var tz = muster(F, def.tueten).filter(function (c) { return !L.block[c]; }); tz.sort(function (a, b) { return ((a * 7919 + n) % 1009) - ((b * 7919 + n) % 1009); }); tz.slice(0, 4).forEach(function (c) { L.block[c] = K.TUETE; }); }
  if (def.sirup) muster(F, def.sirup).forEach(function (c) { L.sirup[c] = 1; });
  if (def.sirupDick) muster(F, def.sirupDick).forEach(function (c) { if (L.sirup[c]) L.sirup[c] = 2; });
  if (def.watte) muster(F, def.watte).forEach(function (c) { if (!L.block[c]) L.watte[c] = 1; });
  /* Watte nie in der obersten Reihe einer Spalte (sonst staut sich alles darunter) – und nicht zu viel */
  for (i = 0; i < cells; i++) if (L.watte[i] && (i < F.w || !F.m[i - F.w])) L.watte[i] = 0;
  /* Kandis nie ganz oben (Teile müssen nachkommen können) */
  for (i = 0; i < cells; i++) if (L.block[i] && (i < F.w || !F.m[i - F.w])) L.block[i] = 0;
  /* Endgegner: sein Platz bleibt frei von allem anderen */
  if (bo) {
    L.boss = { x: bo.x, y: bo.y, g: 3, hp: def.boss.hp };
    for (var by = bo.y; by < bo.y + 3; by++) for (var bx = bo.x; bx < bo.x + 3; bx++) { var bc = by * F.w + bx; L.block[bc] = 0; L.sirup[bc] = 0; L.watte[bc] = 0; }
  }
  /* Ziele ohne Hindernis auf dem Feld streichen (z. B. Muster passt nicht zur Form) */
  L.ziele = L.ziele.filter(function (z) {
    if (z.a === 'sirup') return L.sirup.some(function (v) { return v > 0; });
    if (z.a === 'kandis') return L.block.some(function (v) { return v > 0 && v < K.KAR; });
    if (z.a === 'karamell') return L.block.indexOf(K.KAR) >= 0;
    if (z.a === 'watte') return L.watte.some(function (v) { return v > 0; });
    return true;
  });
  if (!L.ziele.length) L.ziele.push({ a: 'punkte', n: 10000 });
  var tab = NT.balance && NT.balance[n];
  if (faktor === undefined) faktor = tab && tab[3] ? tab[3] / 100 : 1;
  trimme(L, faktor);
  if (def.paeck) {
    var pz = L.ziele.filter(function (z) { return z.a === 'paeckchen'; })[0];
    L.paeck = { n: pz ? pz.n : 0, max: def.paeck.max, abstand: def.paeck.abstand };
    /* ein Päckchen liegt schon oben bereit */
    var oben = zellenMit(F, function (x, y, c) { return y <= 1 && !L.block[c] && !L.watte[c]; });
    var rp = wuerfel(n * 13 + 3);
    L.paeckOrte = [oben[Math.floor(rp() * oben.length)]];
  }
  L.zuege = def.zuege || schaetzeZuege(L);
  if (tab) { L.zuege = tab[0]; L.sterne = [tab[1], tab[2]]; }
  if (!L.sterne) L.sterne = schaetzeSterne(L);
  return L;
}
/* Schätzung, wenn die Balance-Probe ein Level (noch) nicht kennt – die Probe hat diese Werte eingestellt */
var SCHAETZ = { basis: 7, farbe: 0.72, sirup: 0.36, sirup2: 0.55, kandis: 0.62, paeckchen: 5.2, watte: 0.42, karamell: 1.6, punkte: 0.0016, farben6: 1.28 };
function schaetzeZuege(L) {
  var z = SCHAETZ.basis, i;
  L.ziele.forEach(function (Z) {
    switch (Z.a) {
      case 'farbe': z += Z.n * SCHAETZ.farbe * (L.farben / 5); break;
      case 'sirup': for (i = 0; i < L.sirup.length; i++) z += L.sirup[i] === 2 ? SCHAETZ.sirup2 : L.sirup[i] ? SCHAETZ.sirup : 0; break;
      case 'kandis': for (i = 0; i < L.block.length; i++) if (L.block[i] && L.block[i] < K.KAR) z += L.block[i] * SCHAETZ.kandis; break;
      case 'paeckchen': z += Z.n * SCHAETZ.paeckchen; break;
      case 'watte': for (i = 0; i < L.watte.length; i++) z += L.watte[i] * SCHAETZ.watte; break;
      case 'karamell': for (i = 0; i < L.block.length; i++) if (L.block[i] === K.KAR) z += SCHAETZ.karamell; z += 6; break;
      case 'punkte': z += Z.n * SCHAETZ.punkte; break;
    }
  });
  if (L.farben >= 6) z *= SCHAETZ.farben6;
  if (L.knifflig) z *= 0.92;
  return Math.max(10, Math.min(60, Math.round(z)));
}
function schaetzeSterne(L) {
  var basis = L.zuege * 520;
  L.ziele.forEach(function (Z) { if (Z.a === 'punkte') basis = Math.max(basis, Z.n * 1.2); });
  return [Math.round(basis / 500) * 500, Math.round(basis * 1.5 / 500) * 500];
}

/* Für Level hinter der Tabelle: kurz selbst ausmessen (Autopilot spielt ein paar Runden, dauert unter einer Sekunde) */
function autoBalance(n, def) {
  var knifflig = !!def.knifflig, hi = knifflig ? 30 : 27, f = 1, spiele = 8;
  function mess(f2) {
    var L = fertig(n, def, f2); L.zuege = 150;
    var r = [];
    for (var s = 0; s < spiele; s++) { var e = K.spieleDurch(L, n * 7777 + s * 131 + 1, 'mittel'); r.push(e.sieg ? e.zuege : 999); }
    return r.sort(function (a, b) { return a - b; });
  }
  var r = mess(1);
  function q(p) { return r[Math.min(r.length - 1, Math.floor(p * r.length))]; }
  for (var v = 0; v < 2 && q(0.5) > hi; v++) { f = Math.round(Math.max(0.3, f * Math.min(0.9, hi * 0.85 / Math.min(q(0.5), 200))) * 100) / 100; r = mess(f); }
  var z = knifflig ? q(0.6) + 1 : Math.round(q(0.8) * 1.05) + 1;
  if (z > 150) z = Math.min(60, q(0.5) + 4);
  z = Math.max(8, Math.min(50, z));
  var L = fertig(n, def, f), pk = [];
  L.zuege = z;
  for (var s = 0; s < 6; s++) { var e = K.spieleDurch(L, n * 3331 + s * 17 + 5, 'mittel'); if (e.sieg) pk.push(e.punkte); }
  pk.sort(function (a, b) { return a - b; });
  function p(x) { return pk.length ? pk[Math.min(pk.length - 1, Math.floor(x * pk.length))] : 0; }
  var s2 = Math.round(p(0.4) / 100) * 100 || z * 600, s3 = Math.round(p(0.85) / 100) * 100;
  var pz = L.ziele.filter(function (zz) { return zz.a === 'punkte'; })[0];
  if (pz) s2 = Math.max(s2, Math.round(pz.n * 1.2 / 100) * 100);
  s3 = Math.max(s3, Math.round(s2 * 1.2 / 100) * 100);
  if (pk.length < 3) z += 3;
  return [z, s2, s3, Math.round(f * 100)];
}

/* ausgemessene Endgegner-Level: [Züge, 2 Sterne, 3 Sterne, Faktor] (aus der Probe im Testfenster) */
var BOSS_BAL = {"15":[24,21900,29000,100],"30":[28,24300,29200,100],"45":[28,19800,23800,100],"60":[34,23500,28200,100],"75":[29,21700,33900,100],"90":[31,23000,28500,77],"105":[35,32100,53500,100],"120":[33,25500,35700,100],"135":[28,24900,29900,100],"150":[34,30300,36400,100],"165":[26,27800,34500,100],"180":[29,23300,28000,59],"195":[30,19100,29000,82],"210":[37,23800,29100,100],"225":[35,29700,37700,77],"240":[28,25100,32000,70],"255":[19,14000,22300,32],"270":[26,31300,37600,66],"285":[16,12000,14800,30],"300":[28,26800,33000,64],"315":[26,28700,54900,70],"330":[30,22300,30000,39],"345":[16,19300,27400,30],"360":[23,18700,29600,44],"375":[34,30600,43500,68],"390":[37,23100,30900,38],"405":[35,37400,46900,55],"420":[34,19200,43200,42],"435":[24,16000,19200,30],"450":[30,20500,30300,43],"465":[20,18200,22000,30],"480":[31,20700,28800,38]};
var cache = {};
function level(n) {
  if (cache[n]) return cache[n];
  var def = istBoss(n) ? bossDef(n) : n <= ERSTE.length ? ERSTE[n - 1] : baueAusNummer(n);
  /* Endgegner-Level haben eigene, ausgemessene Werte (die große Tabelle kennt sie noch als normale Level) */
  if (def.boss) { NT.balance = NT.balance || {}; if (BOSS_BAL[n]) NT.balance[n] = BOSS_BAL[n]; else if (NT.balance[n] && !NT.balance[n].boss) delete NT.balance[n]; }
  if (!(NT.balance && NT.balance[n]) && K && K.spieleDurch) {
    try { NT.balance = NT.balance || {}; NT.balance[n] = autoBalance(n, def); if (def.boss) NT.balance[n].boss = 1; } catch (e) { /* dann eben die Schätzung */ }
  }
  var L = fertig(n, def);
  L.welt = weltVon(n); L.runde = weltRunde(n);
  cache[n] = L;
  return L;
}
/* Hilfe, wenn ein Level ein paar Mal nicht geklappt hat (sein Wunsch: niemand bleibt hängen) */
function mitHilfe(L, versuche) {
  var K2 = JSON.parse(JSON.stringify(L)), hilfe = [];
  if (versuche >= 2) { var plus = versuche >= 4 ? 5 : 3; K2.zuege += plus; hilfe.push('+' + plus + ' jugadas'); }
  if (versuche >= 3) { K2.start = (K2.start || []).concat(['streifen', 3]); hilfe.push('rayado y petardo dulce al empezar'); }
  if (versuche >= 5) { K2.start = K2.start.concat([4]); hilfe.push('un pirulí arcoíris'); }
  if (versuche >= 7) {
    K2.ziele.forEach(function (z) { if (z.n) z.n = Math.max(1, Math.round(z.n * 0.75)); });
    if (K2.boss) K2.boss.hp = Math.max(8, Math.round(K2.boss.hp * 0.75));
    hilfe.push('menos que reunir');
  }
  K2.hilfe = hilfe;
  return K2;
}

NT.welten = { istBoss: istBoss, SORTEN: SORTEN, WELTEN: WELTEN, JE_WELT: JE_WELT, FORMEN: FORMEN, level: level, mitHilfe: mitHilfe, weltVon: weltVon, welt: welt, weltRunde: weltRunde,
  schaetzeZuege: schaetzeZuege, SCHAETZ: SCHAETZ, _cacheLeeren: function () { cache = {}; },
  /* schnell, ohne das Level zu bauen (für die Karte) */
  knifflig: function (n) { return n <= ERSTE.length ? !!ERSTE[n - 1].knifflig : (n - 1) % JE_WELT % 5 === 4; },
  /* nur für die Balance-Probe: Level mit eigenem Faktor, ohne Zwischenspeicher */
  _levelMitFaktor: function (n, f) { var L = fertig(n, n <= ERSTE.length ? ERSTE[n - 1] : baueAusNummer(n), f); L.welt = weltVon(n); L.runde = weltRunde(n); return L; } };
})();
/* Naschwerk – Balance-Tabelle (vom Autopiloten ausgemessen, 12.12.2026; neu bauen mit __balance() in test.html)
   Level: [Züge, Punkte für 2 Sterne, Punkte für 3 Sterne, Ziel-Größe in % (fehlt = 100)]
   Züge = so viele, dass der Autopilot „mittel“ das Level meistens schafft; ab Level 481 schätzt nw-welten.js. */
(function () {
'use strict';
var NT = window.NaschTeile = window.NaschTeile || {};
NT.balance = {
  1:[11,11600,34300,144], 2:[10,12700,21900], 3:[15,10100,21800], 4:[16,12700,15800], 5:[19,17600,32000], 6:[15,11200,17100], 7:[21,29300,35200], 8:[28,18300,22000,59], 9:[18,16900,23800], 10:[13,8700,14200],
  11:[19,13100,20500], 12:[20,20600,37000], 13:[28,23000,30000,76], 14:[22,19800,30900], 15:[28,15400,19700,33], 16:[16,10200,15800], 17:[26,22400,28600], 18:[13,15500,26100], 19:[26,25600,33100], 20:[17,17000,25000],
  21:[17,16300,28000], 22:[9,10000,13300], 23:[15,15300,22700], 24:[17,14800,17800], 25:[21,16800,22100], 26:[26,18400,28300], 27:[10,9200,14100], 28:[8,7000,9200], 29:[9,5600,10800], 30:[12,9100,14200],
  31:[18,17400,26800], 32:[23,21600,26000], 33:[19,20000,24000,82], 34:[20,16500,23400,42], 35:[25,23000,34400], 36:[24,18300,22000], 37:[26,21700,26300], 38:[25,22800,35200], 39:[27,23300,30600], 40:[21,14300,22600],
  41:[16,10900,19900], 42:[17,14700,22600], 43:[27,13900,23800,73], 44:[23,17800,28200,82], 45:[34,25700,33300], 46:[28,15100,19800,60], 47:[19,17000,20400], 48:[22,17400,20900,48], 49:[28,23100,29000], 50:[15,20000,40200,160],
  51:[29,18500,31100], 52:[21,12200,21500], 53:[35,37300,44900], 54:[22,13500,18700], 55:[27,15900,19100], 56:[31,21800,28200,73], 57:[19,11600,15800], 58:[30,14400,20400], 59:[42,32300,44000,61], 60:[17,13300,22500],
  61:[23,12700,16700], 62:[41,26700,45200], 63:[33,29700,39100,40], 64:[33,24100,29400], 65:[20,18900,26700], 66:[25,15900,23600], 67:[36,15600,22000,40], 68:[24,17900,27400], 69:[38,18400,22800,58], 70:[26,14100,18100],
  71:[27,26100,31300], 72:[28,19600,34600], 73:[12,5700,11300], 74:[19,13100,15700], 75:[25,13200,17200,57], 76:[29,13800,18500], 77:[25,15100,19500], 78:[22,10900,13700,34], 79:[14,8400,16900], 80:[21,18500,22200],
  81:[26,12000,14800,42], 82:[17,13900,19100,56], 83:[37,23900,29600], 84:[20,17100,24400], 85:[26,14200,17300], 86:[24,16600,20300,30], 87:[34,17300,22600], 88:[41,17900,21700,55], 89:[26,12700,15200,41], 90:[18,9300,14600,50],
  91:[8,4300,9800], 92:[14,10000,15200], 93:[27,16500,22700,55], 94:[33,19800,23800,79], 95:[26,20800,25000], 96:[34,25800,36400,79], 97:[25,11900,24400,40], 98:[8,4600,8500], 99:[34,21000,26300,37], 100:[13,7000,9400],
  101:[33,11900,14300], 102:[35,15700,18900,82], 103:[37,19400,26000], 104:[28,13900,19600], 105:[38,20500,24800], 106:[36,20600,24700], 107:[27,20700,30600], 108:[26,16700,24800,40], 109:[39,18100,21700,47], 110:[31,18700,40200],
  111:[28,11100,21900], 112:[16,10200,15500,47], 113:[23,16000,19200], 114:[31,19500,27000], 115:[32,15400,22500], 116:[34,16400,21400], 117:[38,15500,21700,30], 118:[10,6200,7900], 119:[29,18900,24400], 120:[26,11600,18200],
  121:[13,12600,15100], 122:[17,18100,26000], 123:[27,16700,23600,30], 124:[27,25300,30400], 125:[38,21900,27100,80], 126:[22,14900,23200], 127:[23,7600,10900], 128:[33,20200,29900], 129:[30,17300,20900,47], 130:[24,13900,16700],
  131:[22,10000,12900,41], 132:[22,28400,36500], 133:[24,21000,28200], 134:[16,13200,15800], 135:[20,12300,14800,53], 136:[28,22600,30700], 137:[25,10400,15400,49], 138:[17,11700,16600,30], 139:[18,13900,23500], 140:[27,17800,21600],
  141:[24,23400,39900], 142:[30,14600,21900,50], 143:[23,12400,18100,56], 144:[18,15300,22600], 145:[6,5200,10200], 146:[36,14900,18100], 147:[19,15700,18800], 148:[34,20100,28100,44], 149:[38,27200,37000,68], 150:[11,3900,6900],
  151:[24,13800,18000], 152:[30,14900,17900], 153:[28,22300,31200,59], 154:[23,12800,16900], 155:[25,20100,31200,82], 156:[33,29300,39200], 157:[15,12000,16800,57], 158:[38,31300,44500], 159:[28,14600,17500,66], 160:[34,25400,30500,55],
  161:[34,11300,14600], 162:[39,22900,32300], 163:[31,22800,28200,60], 164:[40,16200,24500,30], 165:[27,22900,28600,48], 166:[20,17800,21700], 167:[26,14500,18400,49], 168:[22,19400,24600,52], 169:[31,17300,22900], 170:[28,17700,21800],
  171:[29,27000,33200], 172:[20,10300,13000,42], 173:[27,14600,17500], 174:[33,16500,25400,70], 175:[26,14500,17400], 176:[30,11400,16300], 177:[31,15700,22800], 178:[29,21800,29100,60], 179:[31,15300,21100], 180:[23,9300,20700,57],
  181:[20,18200,27600], 182:[30,15800,24500,59], 183:[35,14800,17800,30], 184:[24,20200,27100], 185:[30,14100,18100], 186:[22,14300,20500], 187:[23,11300,13800], 188:[26,14800,17800], 189:[21,21600,31000], 190:[31,20300,35200,82],
  191:[22,14000,22900,45], 192:[25,17800,25900,70], 193:[38,42700,51200], 194:[30,12500,15900,30], 195:[20,10500,14500,60], 196:[34,38700,46400], 197:[34,24600,34700,55], 198:[23,10300,14300,30], 199:[16,13800,16600], 200:[7,7900,12600],
  201:[19,15500,24900], 202:[25,23000,30600,38], 203:[35,15800,24600], 204:[34,27900,35200], 205:[31,19200,28000,44], 206:[19,11600,15600,57], 207:[33,18400,22100], 208:[26,16700,21900], 209:[30,20700,28500], 210:[21,10700,12800,51],
  211:[25,23200,40700], 212:[30,11400,18300,77], 213:[22,10200,16800], 214:[25,10900,13600], 215:[28,18200,25300], 216:[6,6100,10900], 217:[21,17400,25700,47], 218:[26,20100,30600], 219:[21,15500,21200], 220:[28,12400,16500,62],
  221:[21,11300,13800,32], 222:[17,8600,12400], 223:[30,30800,49900], 224:[30,15200,22100], 225:[17,15200,18500,51], 226:[14,12000,18700], 227:[22,21200,33200], 228:[29,20300,25100,30], 229:[22,13000,17100], 230:[11,5100,9700],
  231:[9,4900,7200], 232:[38,14800,23600,30], 233:[29,17200,21900], 234:[36,16300,20300], 235:[29,14900,24200,71], 236:[35,15500,18600,62], 237:[31,19900,23900,74], 238:[36,19700,23600,64], 239:[26,17300,20800], 240:[19,10800,16900,34],
  241:[36,16500,23100], 242:[21,10100,13000], 243:[31,14100,18300], 244:[33,30700,42200,72], 245:[35,23000,28500,69], 246:[21,18200,23800,50], 247:[24,12100,15300,32], 248:[25,21000,27700], 249:[12,5400,7300], 250:[15,10100,13700],
  251:[12,3400,5900,65], 252:[19,8800,11700,60], 253:[37,32700,43800], 254:[21,11600,17700], 255:[16,7200,14500,49], 256:[27,19700,23600,68], 257:[34,22000,28800], 258:[25,14900,24800,57], 259:[33,16300,24700,41], 260:[13,10200,13200],
  261:[17,13000,16000,49], 262:[25,18500,27000,55], 263:[41,24700,31600,55], 264:[26,15500,18600,43], 265:[24,14300,17200,58], 266:[6,4700,5900,30], 267:[43,21500,27300,30], 268:[36,29300,38000], 269:[29,19700,28700,66], 270:[21,20700,28200,41],
  271:[24,14800,20900,82], 272:[31,28300,41000], 273:[26,12700,19900,56], 274:[17,14600,17500], 275:[30,14700,18000,30], 276:[18,11000,13200,47], 277:[12,10300,23000,42], 278:[29,15000,27600,68], 279:[18,8000,17900,33], 280:[31,23600,29000],
  281:[23,6700,9700], 282:[17,10400,13800,47], 283:[27,17100,20500,72], 284:[18,21100,29800], 285:[20,25500,36100,44], 286:[35,22500,27000,65], 287:[28,14600,17500], 288:[20,12600,16600,56], 289:[28,21000,33400,82], 290:[15,10900,14000],
  291:[29,21200,28800,55], 292:[19,12700,15200,38], 293:[17,18200,26000], 294:[16,10500,15700,32], 295:[6,5400,11700], 296:[25,8600,11600,77], 297:[36,11700,14600], 298:[30,14400,21300], 299:[31,22100,29200,79], 300:[32,13800,18000],
  301:[31,14900,20700,60], 302:[30,15500,22400,55], 303:[20,17500,21000,55], 304:[20,12100,18300], 305:[32,14100,20300,77], 306:[27,17300,25800,50], 307:[33,12600,15400], 308:[37,18100,23700,56], 309:[15,13700,20900,52], 310:[27,17100,26100],
  311:[19,15000,24000,49], 312:[18,19300,28900,45], 313:[21,18100,26500], 314:[26,15400,20700,49], 315:[40,16600,20000,76], 316:[21,9100,15000], 317:[42,26000,42900], 318:[25,13300,20700,32], 319:[33,15400,27100], 320:[27,29100,38200],
  321:[21,9400,11500], 322:[29,12800,18200,43], 323:[31,27600,35600], 324:[22,18500,24600,38], 325:[23,16100,22700], 326:[27,16200,19400,30], 327:[33,10200,14900], 328:[30,20300,28500,47], 329:[39,19300,26900,60], 330:[18,16300,26200,57],
  331:[30,24100,31400], 332:[29,21400,33200], 333:[24,14400,20900,43], 334:[30,17600,22100], 335:[29,21700,26000], 336:[30,16700,20900,30], 337:[12,5100,8100,30], 338:[25,15100,20400], 339:[18,12600,19400,50], 340:[29,31800,43300],
  341:[22,11600,19100,45], 342:[28,15200,21400,56], 343:[35,16300,20600,55], 344:[33,16800,24100,49], 345:[30,13700,16400,71], 346:[14,9400,15600], 347:[33,15700,20400,30], 348:[33,24500,32300,40], 349:[27,20800,31500,61], 350:[20,14200,17100],
  351:[17,13800,18400,43], 352:[35,12000,15400], 353:[21,12900,19700], 354:[33,16000,19500,62], 355:[30,24900,29900], 356:[15,13400,19000,52], 357:[17,11400,16800,43], 358:[20,13700,16400], 359:[30,17300,24800,30], 360:[32,20400,24500,30],
  361:[20,18400,23100], 362:[16,15100,18100], 363:[18,10100,15500,57], 364:[24,24200,38700], 365:[7,6300,13100], 366:[19,6300,8900], 367:[30,13300,20300,70], 368:[29,16500,21800,64], 369:[14,11500,15300,59], 370:[27,22900,32000],
  371:[20,11500,14600,39], 372:[20,11800,14200,44], 373:[28,20400,26200,77], 374:[35,29100,43200], 375:[16,13000,16800,54], 376:[23,18200,23500], 377:[12,9900,13900], 378:[29,17100,20900,32], 379:[27,13000,20100,57], 380:[16,13100,16600],
  381:[46,24300,29200,30], 382:[15,6000,8000], 383:[35,17300,23100,41], 384:[25,14200,17000,31], 385:[26,17400,21600], 386:[23,17800,27200,57], 387:[19,9300,18400,57], 388:[36,21300,27100,66], 389:[25,13800,16600], 390:[24,12000,19200,30],
  391:[40,29500,47800], 392:[24,14100,20700], 393:[24,19900,31300,30], 394:[30,29700,38700,77], 395:[34,17100,21300], 396:[19,17200,24600,36], 397:[24,15100,18100,33], 398:[7,3500,6100], 399:[29,13000,20200,31], 400:[22,17200,29400],
  401:[28,14600,18200,47], 402:[21,16700,21900,51], 403:[31,13500,19500,66], 404:[39,22600,27100], 405:[23,15200,21400,46], 406:[21,19700,35900], 407:[16,12000,16900], 408:[24,19200,28500,38], 409:[28,21300,25600,70], 410:[33,17600,21100],
  411:[43,20400,25000,30], 412:[19,18300,30300,46], 413:[30,19000,26500,82], 414:[13,11300,20600,36], 415:[31,24900,31700], 416:[21,12000,17500,46], 417:[31,10200,14600,64], 418:[30,21000,25200,72], 419:[36,17400,24700], 420:[34,7200,9200],
  421:[27,20300,24400,57], 422:[36,20600,28400,47], 423:[19,11700,15700,42], 424:[17,16300,28100], 425:[26,17200,23000], 426:[37,11600,14700,68], 427:[24,9300,11200], 428:[27,15700,18800,63], 429:[18,10900,19200,30], 430:[27,23400,29200],
  431:[22,17400,20900,40], 432:[18,7600,10300], 433:[10,6600,12100], 434:[33,16800,28300,68], 435:[14,18900,34700,50], 436:[15,8300,12100], 437:[18,15500,20200], 438:[17,9600,11600,38], 439:[35,19400,23900,66], 440:[33,16700,23200,51],
  441:[35,10800,14600,70], 442:[20,12200,17000,35], 443:[22,13600,17500,79], 444:[19,10600,17500,38], 445:[13,15500,22500], 446:[40,15100,18500,64], 447:[31,9900,11900,64], 448:[30,19300,27300,51], 449:[34,30000,36000,77], 450:[17,9200,12400,31],
  451:[30,17900,31100], 452:[8,7300,13700], 453:[19,11100,13400,44], 454:[25,15900,27800,72], 455:[9,8500,12100], 456:[20,10900,14300,36], 457:[19,8600,10700,30], 458:[35,17300,27900], 459:[18,8000,17900,31], 460:[24,22800,32600],
  461:[40,13400,18200], 462:[25,17000,24800,60], 463:[18,13400,18800], 464:[24,13500,18500], 465:[13,15300,24200,39], 466:[24,22800,29400], 467:[34,21600,40500], 468:[22,11000,13200,30], 469:[20,9000,17300,47], 470:[28,25300,30400],
  471:[37,15100,18700,64], 472:[21,12100,14700,30], 473:[35,16300,20100], 474:[22,15800,19500,43], 475:[25,18700,24400], 476:[36,23400,28100,30], 477:[12,3800,5900], 478:[28,13100,19000], 479:[41,28300,34000], 480:[26,14600,17500,53]
};
})();
/* Naschwerk – die Naschereien als 3D-Bilder aus Blender (blender\steine.py → blender\blatt.py).
   Nicht von Hand ändern – neu erzeugen. Fehlt diese Datei, malt das Spiel die Teile selbst. */
(function () {
var NT = window.NaschTeile = window.NaschTeile || {};
/* STEINE-START */
NT.steine = {"bild":"data:image/webp;base64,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","z":168,"ortho":2.5,"liste":{"teil_0":[0,0],"waag_0":[168,0],"senk_0":[336,0],"knall_0":[504,0],"teil_1":[672,0],"waag_1":[840,0],"senk_1":[0,168],"knall_1":[168,168],"teil_2":[336,168],"waag_2":[504,168],"senk_2":[672,168],"knall_2":[840,168],"teil_3":[0,336],"waag_3":[168,336],"senk_3":[336,336],"knall_3":[504,336],"teil_4":[672,336],"waag_4":[840,336],"senk_4":[0,504],"knall_4":[168,504],"teil_5":[336,504],"waag_5":[504,504],"senk_5":[672,504],"knall_5":[840,504],"lolli_0":[0,672],"paeck_0":[168,672],"kandis_1":[336,672],"kandis_2":[504,672],"kandis_3":[672,672],"karamell_0":[840,672],"tuete_0":[0,840],"sym_stern":[168,840],"sym_muenze":[336,840],"sym_loeffel":[504,840],"sym_besen":[672,840],"sym_tauschen":[840,840],"sym_schloss":[0,1008],"sym_truhe":[168,1008],"sym_krone":[336,1008],"sym_kompass":[504,1008],"sym_tanne":[672,1008],"sym_tasche":[840,1008],"sym_torte":[0,1176],"sym_frage":[168,1176],"sym_zahnrad":[336,1176]},"gross":{"boss_0":"data:image/webp;base64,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"}};
/* STEINE-ENDE */
})();
/* Naschwerk – alles wird selbst gezeichnet: sechs Naschereien mit eigener Form, Sonderteile, Kandis, Karamell,
   Sirup, Zuckerwatte, Päckchen und Summsi, die Naschwerk-Hummel.  Bilder werden einmal je Größe vorgemalt (schnell). */
(function () {
'use strict';
var NT = window.NaschTeile = window.NaschTeile || {};
var SORTEN = NT.welten.SORTEN;
var REGENBOGEN = ['#ff3d5a', '#ff8a1f', '#ffd21f', '#3ccf5e', '#2f8dff', '#a35cff'];

function leinwand(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }

/* ───────── Formen (Mitte cx, cy; Größe s) ───────── */
function pfadForm(c, form, cx, cy, s) {
  c.beginPath();
  switch (form) {
    case 'herz':
      c.moveTo(cx, cy + 0.37 * s);
      c.bezierCurveTo(cx - 0.56 * s, cy + 0.02 * s, cx - 0.44 * s, cy - 0.47 * s, cx, cy - 0.2 * s);
      c.bezierCurveTo(cx + 0.44 * s, cy - 0.47 * s, cx + 0.56 * s, cy + 0.02 * s, cx, cy + 0.37 * s);
      break;
    case 'taler': c.arc(cx, cy, 0.4 * s, 0, Math.PI * 2); break;
    case 'stern': {
      for (var k = 0; k < 10; k++) {
        var r = k % 2 ? 0.215 * s : 0.46 * s, a = -Math.PI / 2 + k * Math.PI / 5;
        var x = cx + Math.cos(a) * r, y = cy + 0.03 * s + Math.sin(a) * r;
        if (k) c.lineTo(x, y); else c.moveTo(x, y);
      }
      c.closePath(); break;
    }
    case 'wuerfel': rundeck(c, cx - 0.36 * s, cy - 0.36 * s, 0.72 * s, 0.72 * s, 0.17 * s); break;
    case 'tropfen':
      c.moveTo(cx, cy - 0.45 * s);
      c.bezierCurveTo(cx + 0.1 * s, cy - 0.3 * s, cx + 0.36 * s, cy - 0.06 * s, cx + 0.34 * s, cy + 0.12 * s);
      c.arc(cx, cy + 0.11 * s, 0.34 * s, 0, Math.PI, false);
      c.bezierCurveTo(cx - 0.36 * s, cy - 0.06 * s, cx - 0.1 * s, cy - 0.3 * s, cx, cy - 0.45 * s);
      break;
    case 'kristall':
      for (var j = 0; j < 6; j++) { var b = -Math.PI / 2 + j * Math.PI / 3, px = cx + Math.cos(b) * 0.43 * s, py = cy + Math.sin(b) * 0.43 * s; if (j) c.lineTo(px, py); else c.moveTo(px, py); }
      c.closePath(); break;
  }
}
function rundeck(c, x, y, w, h, r) {
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}

/* ───────── Farb-Helfer ───────── */
function hexRgb(h) { h = String(h).replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mische(a, b, t) { var A = hexRgb(a), B = hexRgb(b); return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * t) + ',' + Math.round(A[1] + (B[1] - A[1]) * t) + ',' + Math.round(A[2] + (B[2] - A[2]) * t) + ')'; }
function rgba(h, a) { var A = hexRgb(h); return 'rgba(' + A[0] + ',' + A[1] + ',' + A[2] + ',' + a + ')'; }
/* Licht kommt von oben links */
var LX = -0.45, LY = -0.89;
/* Helligkeit einer Fläche, die in Richtung (nx, ny) zeigt: Licht-Seite heller, Schatten-Seite dunkler */
function ton(S, nx, ny) {
  var l = Math.sqrt(nx * nx + ny * ny) || 1, t = (nx * LX + ny * LY) / l;
  return t > 0 ? mische(S.farbe, S.hell, Math.min(1, t * 0.95)) : mische(S.farbe, S.dunkel, Math.min(1, -t * 0.8));
}
function vieleck(c, pts) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); }
/* Facette: Fläche aus Punkten, Farbe nach ihrer Richtung (Mitte der Außenkante minus Mittelpunkt) */
function facette(c, S, pts, mx, my, ax, ay) { vieleck(c, pts); c.fillStyle = ton(S, ax - mx, ay - my); c.fill(); }

/* eine Nascherei: geschliffen oder weich wie Fruchtgummi, mit Licht, Tiefe und Glanz – ohne dicke Comic-Ränder */
function maleNascherei(c, f, cx, cy, s, ohneSchatten) {
  var S = SORTEN[f], R = 2 * s, k, a, i;
  /* weicher Schatten unter dem Teil */
  if (!ohneSchatten) {
    c.save(); c.shadowColor = 'rgba(25,0,35,.5)'; c.shadowBlur = 0.13 * s; c.shadowOffsetY = 0.07 * s;
    pfadForm(c, S.form, cx, cy, s); c.fillStyle = S.dunkel; c.fill(); c.restore();
  }
  c.save();
  pfadForm(c, S.form, cx, cy, s); c.clip();
  /* Grundkörper: oben hell, unten satt */
  var g = c.createLinearGradient(cx, cy - 0.48 * s, cx, cy + 0.48 * s);
  g.addColorStop(0, S.hell); g.addColorStop(0.42, S.farbe); g.addColorStop(1, S.dunkel);
  c.fillStyle = g; c.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  var geschliffen = S.form === 'stern' || S.form === 'kristall' || S.form === 'wuerfel';
  if (S.form === 'stern') {
    /* Zitronen-Stern: zehn Facetten, Grat zu jeder Spitze */
    var P = [], Q = [], my = cy + 0.03 * s;
    for (k = 0; k < 5; k++) {
      a = -Math.PI / 2 + k * Math.PI * 2 / 5;
      P.push([cx + Math.cos(a) * 0.46 * s, my + Math.sin(a) * 0.46 * s]);
      Q.push([cx + Math.cos(a + Math.PI / 5) * 0.215 * s, my + Math.sin(a + Math.PI / 5) * 0.215 * s]);
    }
    for (k = 0; k < 5; k++) {
      var q0 = Q[(k + 4) % 5], q1 = Q[k];
      facette(c, S, [[cx, my], q0, P[k]], cx, my, (q0[0] + P[k][0]) / 2, (q0[1] + P[k][1]) / 2);
      facette(c, S, [[cx, my], P[k], q1], cx, my, (q1[0] + P[k][0]) / 2, (q1[1] + P[k][1]) / 2);
    }
    /* feine Grate */
    c.strokeStyle = rgba(S.hell, 0.55); c.lineWidth = 0.014 * s;
    for (k = 0; k < 5; k++) { c.beginPath(); c.moveTo(cx, my); c.lineTo(P[k][0], P[k][1]); c.stroke(); }
  } else if (S.form === 'kristall') {
    /* Trauben-Kristall: sechs Schliff-Flächen um eine flache Tafel */
    var V = [], I = [], ty = cy - 0.025 * s;
    for (k = 0; k < 6; k++) {
      a = -Math.PI / 2 + k * Math.PI / 3;
      V.push([cx + Math.cos(a) * 0.43 * s, cy + Math.sin(a) * 0.43 * s]);
      I.push([cx + Math.cos(a) * 0.235 * s, ty + Math.sin(a) * 0.235 * s]);
    }
    for (k = 0; k < 6; k++) {
      var k2 = (k + 1) % 6;
      facette(c, S, [V[k], V[k2], I[k2], I[k]], cx, cy, (V[k][0] + V[k2][0]) / 2, (V[k][1] + V[k2][1]) / 2);
    }
    vieleck(c, I);
    var gt = c.createLinearGradient(cx - 0.2 * s, ty - 0.22 * s, cx + 0.2 * s, ty + 0.22 * s);
    gt.addColorStop(0, S.hell); gt.addColorStop(0.55, S.farbe); gt.addColorStop(1, mische(S.farbe, S.dunkel, 0.35));
    c.fillStyle = gt; c.fill();
    c.strokeStyle = rgba(S.hell, 0.5); c.lineWidth = 0.014 * s; c.stroke();
    /* Lichtbrechung in der Tafel */
    c.fillStyle = 'rgba(255,255,255,.22)'; vieleck(c, [I[5], I[0], [cx, ty]]); c.fill();
  } else if (S.form === 'wuerfel') {
    /* Apfel-Würfel: Fruchtgummi-Würfel mit abgeschrägten Kanten */
    var o = 0.36 * s, n = 0.2 * s;
    facette(c, S, [[cx - o, cy - o], [cx + o, cy - o], [cx + n, cy - n], [cx - n, cy - n]], cx, cy, cx, cy - o);
    facette(c, S, [[cx + o, cy - o], [cx + o, cy + o], [cx + n, cy + n], [cx + n, cy - n]], cx, cy, cx + o, cy);
    facette(c, S, [[cx + o, cy + o], [cx - o, cy + o], [cx - n, cy + n], [cx + n, cy + n]], cx, cy, cx, cy + o);
    facette(c, S, [[cx - o, cy + o], [cx - o, cy - o], [cx - n, cy - n], [cx - n, cy + n]], cx, cy, cx - o, cy);
    var gw = c.createLinearGradient(cx - n, cy - n, cx + n, cy + n);
    gw.addColorStop(0, S.hell); gw.addColorStop(0.6, S.farbe); gw.addColorStop(1, mische(S.farbe, S.dunkel, 0.3));
    c.beginPath(); rundeck(c, cx - n, cy - n, 2 * n, 2 * n, 0.05 * s); c.fillStyle = gw; c.fill();
    /* Zucker-Kristalle auf der Oberseite */
    c.fillStyle = 'rgba(255,255,255,.55)';
    [[-0.1, -0.08], [0.06, -0.12], [0.12, 0.04], [-0.04, 0.1], [-0.13, 0.06], [0.02, -0.01]].forEach(function (p) { c.fillRect(cx + p[0] * s, cy + p[1] * s, 0.025 * s, 0.025 * s); });
  } else if (S.form === 'taler') {
    /* Orangen-Taler: gläsernes Bonbon mit Wirbel */
    for (k = 0; k < 7; k++) {
      a = k * Math.PI * 2 / 7;
      c.beginPath(); c.moveTo(cx, cy);
      c.quadraticCurveTo(cx + Math.cos(a + 0.9) * 0.3 * s, cy + Math.sin(a + 0.9) * 0.3 * s, cx + Math.cos(a) * 0.42 * s, cy + Math.sin(a) * 0.42 * s);
      c.arc(cx, cy, 0.42 * s, a, a + 0.38);
      c.quadraticCurveTo(cx + Math.cos(a + 1.2) * 0.26 * s, cy + Math.sin(a + 1.2) * 0.26 * s, cx, cy);
      c.fillStyle = k % 2 ? 'rgba(255,248,230,.55)' : rgba(S.hell, 0.45); c.fill();
    }
    /* gewölbte Kuppel */
    var gk = c.createRadialGradient(cx - 0.08 * s, cy - 0.1 * s, 0.02 * s, cx, cy, 0.3 * s);
    gk.addColorStop(0, 'rgba(255,255,255,.35)'); gk.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gk; c.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 0.03 * s; c.beginPath(); c.arc(cx, cy, 0.355 * s, 0, Math.PI * 2); c.stroke();
  } else if (S.form === 'tropfen') {
    /* Blaubeer-Tropfen: Lichtspiegelung an der rechten Seite */
    c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 0.04 * s; c.lineCap = 'round';
    c.beginPath(); c.arc(cx, cy + 0.11 * s, 0.25 * s, -0.2, 1.1); c.stroke();
  } else if (S.form === 'herz') {
    /* Erdbeer-Herz: Fruchtgummi mit Zucker-Glitzer */
    c.fillStyle = 'rgba(255,255,255,.7)';
    [[0.14, 0.02], [0.22, -0.12], [-0.05, 0.16], [0.08, 0.2], [-0.2, 0.0], [0.02, -0.05]].forEach(function (p, j) { c.beginPath(); c.arc(cx + p[0] * s, cy + p[1] * s, (j % 2 ? 0.012 : 0.017) * s, 0, Math.PI * 2); c.fill(); });
  }
  /* Tiefe: Rand innen dunkler */
  var v = c.createRadialGradient(cx - 0.06 * s, cy - 0.1 * s, 0.12 * s, cx, cy, 0.6 * s);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.62, 'rgba(0,0,0,0)'); v.addColorStop(1, rgba(S.dunkel, geschliffen ? 0.35 : 0.65));
  c.fillStyle = v; c.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  /* durchscheinendes Leuchten unten (wie Licht, das durch Fruchtgummi fällt) */
  var u = c.createRadialGradient(cx + 0.06 * s, cy + 0.3 * s, 0, cx + 0.06 * s, cy + 0.3 * s, 0.3 * s);
  u.addColorStop(0, rgba(S.hell, geschliffen ? 0.3 : 0.6)); u.addColorStop(1, rgba(S.hell, 0));
  c.fillStyle = u; c.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  /* großer weicher Glanz oben */
  var gl = { herz: [[-0.18, -0.16, 0.14, 0.08, -0.7], [0.2, -0.19, 0.07, 0.04, 0.6]], taler: [[-0.12, -0.2, 0.2, 0.08, -0.35]], stern: [[-0.03, -0.17, 0.1, 0.05, -0.2]],
    wuerfel: [[-0.1, -0.29, 0.2, 0.035, 0]], tropfen: [[-0.12, -0.04, 0.09, 0.16, 0.35]], kristall: [[-0.08, -0.14, 0.12, 0.05, -0.5]] }[S.form] || [];
  gl.forEach(function (e) {
    var ex = cx + e[0] * s, ey = cy + e[1] * s, gg = c.createLinearGradient(ex, ey - e[3] * s, ex, ey + e[3] * s);
    gg.addColorStop(0, 'rgba(255,255,255,.95)'); gg.addColorStop(1, 'rgba(255,255,255,.08)');
    c.fillStyle = gg; c.beginPath(); c.ellipse(ex, ey, e[2] * s, e[3] * s, e[4], 0, Math.PI * 2); c.fill();
  });
  c.restore();
  /* feine Kante statt dickem Strich */
  c.save(); pfadForm(c, S.form, cx, cy, s); c.lineJoin = 'round'; c.lineWidth = Math.max(1, 0.022 * s); c.strokeStyle = rgba(S.dunkel, 0.75); c.stroke(); c.restore();
  /* kleiner scharfer Lichtpunkt */
  var lp = { herz: [-0.24, -0.2], taler: [-0.22, -0.17], stern: [-0.08, -0.22], wuerfel: [-0.27, -0.27], tropfen: [-0.14, 0.1], kristall: [-0.2, -0.22] }[S.form] || [-0.2, -0.2];
  c.save(); c.fillStyle = '#fff'; c.shadowColor = 'rgba(255,255,255,.9)'; c.shadowBlur = 0.05 * s;
  stern4(c, cx + lp[0] * s, cy + lp[1] * s, 0.045 * s); c.restore();
}
function glanz(c, cx, cy, s) {
  c.save();
  c.fillStyle = 'rgba(255,255,255,.62)';
  c.beginPath(); c.ellipse(cx - 0.13 * s, cy - 0.17 * s, 0.13 * s, 0.07 * s, -0.6, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,.85)';
  c.beginPath(); c.arc(cx - 0.2 * s, cy - 0.06 * s, 0.03 * s, 0, Math.PI * 2); c.fill();
  c.restore();
}

/* Streifen: weiße Bänder in Richtung der Wirkung */
function maleStreifen(c, f, cx, cy, s, senk) {
  maleNascherei(c, f, cx, cy, s);
  var S = SORTEN[f];
  c.save();
  pfadForm(c, S.form, cx, cy, s); c.clip();
  c.fillStyle = 'rgba(255,255,255,.8)';
  for (var k = -1; k <= 1; k++) {
    if (senk) c.fillRect(cx + k * 0.19 * s - 0.045 * s, cy - 0.5 * s, 0.09 * s, s);
    else c.fillRect(cx - 0.5 * s, cy + k * 0.19 * s - 0.045 * s, s, 0.09 * s);
  }
  c.restore();
  /* kleine Pfeile außen zeigen die Richtung */
  c.save(); c.fillStyle = '#fff'; c.strokeStyle = S.dunkel; c.lineWidth = 0.025 * s;
  [-1, 1].forEach(function (d) {
    c.beginPath();
    if (senk) { var y = cy + d * 0.47 * s; c.moveTo(cx, y + d * 0.05 * s); c.lineTo(cx - 0.07 * s, y - d * 0.04 * s); c.lineTo(cx + 0.07 * s, y - d * 0.04 * s); }
    else { var x = cx + d * 0.47 * s; c.moveTo(x + d * 0.05 * s, cy); c.lineTo(x - d * 0.04 * s, cy - 0.07 * s); c.lineTo(x - d * 0.04 * s, cy + 0.07 * s); }
    c.closePath(); c.fill(); c.stroke();
  });
  c.restore();
}
/* Knallbonbon: eingewickelt, mit zwei Zipfeln */
function maleKnall(c, f, cx, cy, s) {
  var S = SORTEN[f];
  c.save(); c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(cx, cy + 0.4 * s, 0.34 * s, 0.07 * s, 0, 0, Math.PI * 2); c.fill(); c.restore();
  c.save();
  c.lineJoin = 'round'; c.lineWidth = Math.max(1, 0.04 * s); c.strokeStyle = S.dunkel;
  [-1, 1].forEach(function (d) {
    c.beginPath();
    c.moveTo(cx + d * 0.22 * s, cy - 0.06 * s);
    c.lineTo(cx + d * 0.48 * s, cy - 0.26 * s);
    c.quadraticCurveTo(cx + d * 0.4 * s, cy, cx + d * 0.48 * s, cy + 0.26 * s);
    c.lineTo(cx + d * 0.22 * s, cy + 0.06 * s); c.closePath();
    c.fillStyle = S.hell; c.fill(); c.stroke();
  });
  c.beginPath(); c.arc(cx, cy, 0.29 * s, 0, Math.PI * 2);
  var g = c.createRadialGradient(cx - 0.1 * s, cy - 0.12 * s, 0.02 * s, cx, cy, 0.32 * s);
  g.addColorStop(0, S.hell); g.addColorStop(0.5, S.farbe); g.addColorStop(1, S.dunkel);
  c.fillStyle = g; c.fill(); c.stroke();
  c.clip();
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.05 * s;
  for (var k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(cx + k * 0.13 * s - 0.2 * s, cy - 0.35 * s); c.lineTo(cx + k * 0.13 * s + 0.2 * s, cy + 0.35 * s); c.stroke(); }
  c.restore();
  glanz(c, cx + 0.04 * s, cy + 0.04 * s, s * 0.85);
  /* Funken */
  c.save(); c.fillStyle = '#fff6b0';
  [[-0.32, -0.36], [0.34, -0.34], [0.02, -0.44]].forEach(function (p) { stern4(c, cx + p[0] * s, cy + p[1] * s, 0.06 * s); });
  c.restore();
}
function stern4(c, x, y, r) {
  c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
}
/* Regenbogen-Lolli: bunte Spirale am Stiel */
function maleLolli(c, cx, cy, s) {
  c.save(); c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(cx, cy + 0.42 * s, 0.28 * s, 0.06 * s, 0, 0, Math.PI * 2); c.fill(); c.restore();
  c.save();
  c.fillStyle = '#fff8ec'; c.strokeStyle = '#b9a58a'; c.lineWidth = 0.025 * s;
  c.beginPath(); rundeck(c, cx - 0.04 * s, cy + 0.1 * s, 0.08 * s, 0.36 * s, 0.03 * s); c.fill(); c.stroke();
  var r = 0.36 * s, my = cy - 0.06 * s;
  c.beginPath(); c.arc(cx, my, r, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill();
  c.save(); c.beginPath(); c.arc(cx, my, r, 0, Math.PI * 2); c.clip();
  for (var k = 0; k < 12; k++) {
    c.beginPath(); c.moveTo(cx, my);
    var a0 = k * Math.PI / 6, a1 = a0 + Math.PI / 6;
    for (var t = 0; t <= 1.001; t += 0.1) { var a = a0 + t * (a1 - a0) + (1 - t) * 0; c.lineTo(cx + Math.cos(a + 1.2) * r * 1.05, my + Math.sin(a + 1.2) * r * 1.05); }
    c.closePath(); c.fillStyle = REGENBOGEN[k % 6]; c.fill();
  }
  /* Spirale */
  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 0.05 * s; c.beginPath();
  for (var u = 0; u < 3.4 * Math.PI; u += 0.15) { var rr = 0.02 * s + u * 0.033 * s; var x = cx + Math.cos(u) * rr, y = my + Math.sin(u) * rr; if (u) c.lineTo(x, y); else c.moveTo(x, y); }
  c.stroke();
  c.restore();
  c.lineWidth = Math.max(1, 0.04 * s); c.strokeStyle = '#7a3fa8'; c.beginPath(); c.arc(cx, my, r, 0, Math.PI * 2); c.stroke();
  c.restore();
  glanz(c, cx, my, s * 0.95);
}
/* Hummel in der Farbe ihrer Sorte (sie hat 4 im Quadrat gebraucht) */
function maleHummel(c, f, cx, cy, s) {
  var S = f >= 0 ? SORTEN[f] : { farbe: '#ffd21f', hell: '#fff09a', dunkel: '#b88a00' };
  c.save(); c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(cx, cy + 0.4 * s, 0.28 * s, 0.06 * s, 0, 0, Math.PI * 2); c.fill(); c.restore();
  c.save();
  /* Flügel */
  c.fillStyle = 'rgba(230,248,255,.92)'; c.strokeStyle = 'rgba(90,140,180,.8)'; c.lineWidth = 0.025 * s;
  c.beginPath(); c.ellipse(cx - 0.15 * s, cy - 0.3 * s, 0.16 * s, 0.11 * s, -0.5, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(cx + 0.12 * s, cy - 0.32 * s, 0.14 * s, 0.1 * s, 0.4, 0, Math.PI * 2); c.fill(); c.stroke();
  /* Körper in der Sorten-Farbe mit dunklen Streifen */
  c.beginPath(); c.ellipse(cx, cy + 0.04 * s, 0.37 * s, 0.29 * s, 0, 0, Math.PI * 2);
  var g = c.createRadialGradient(cx - 0.1 * s, cy - 0.06 * s, 0.03 * s, cx, cy + 0.04 * s, 0.4 * s);
  g.addColorStop(0, S.hell); g.addColorStop(0.55, S.farbe); g.addColorStop(1, S.dunkel);
  c.fillStyle = g; c.fill();
  c.save(); c.clip();
  c.fillStyle = 'rgba(40,24,10,.82)';
  [-0.06, 0.12].forEach(function (d) { c.fillRect(cx + d * s, cy - 0.3 * s, 0.08 * s, 0.7 * s); });
  c.restore();
  c.lineWidth = Math.max(1, 0.04 * s); c.strokeStyle = S.dunkel; c.stroke();
  /* Gesicht links */
  c.fillStyle = '#2a1a0a';
  c.beginPath(); c.arc(cx - 0.22 * s, cy - 0.01 * s, 0.045 * s, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(cx - 0.235 * s, cy - 0.025 * s, 0.016 * s, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#2a1a0a'; c.lineWidth = 0.025 * s; c.beginPath(); c.arc(cx - 0.24 * s, cy + 0.06 * s, 0.05 * s, 0.2, 1.6); c.stroke();
  c.fillStyle = 'rgba(255,120,120,.55)'; c.beginPath(); c.arc(cx - 0.15 * s, cy + 0.08 * s, 0.035 * s, 0, Math.PI * 2); c.fill();
  /* Fühler */
  c.strokeStyle = '#2a1a0a'; c.lineWidth = 0.025 * s; c.beginPath(); c.moveTo(cx - 0.27 * s, cy - 0.2 * s); c.quadraticCurveTo(cx - 0.34 * s, cy - 0.34 * s, cx - 0.4 * s, cy - 0.36 * s); c.stroke();
  c.fillStyle = '#2a1a0a'; c.beginPath(); c.arc(cx - 0.4 * s, cy - 0.36 * s, 0.025 * s, 0, Math.PI * 2); c.fill();
  /* Stachel rechts (rund, harmlos) */
  c.fillStyle = S.dunkel; c.beginPath(); c.moveTo(cx + 0.36 * s, cy + 0.02 * s); c.lineTo(cx + 0.46 * s, cy + 0.05 * s); c.lineTo(cx + 0.36 * s, cy + 0.1 * s); c.closePath(); c.fill();
  c.restore();
  glanz(c, cx + 0.02 * s, cy + 0.06 * s, s * 0.8);
}
/* Päckchen: Pappkarton mit Schleife */
function malePaeckchen(c, cx, cy, s) {
  c.save(); c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(cx, cy + 0.42 * s, 0.32 * s, 0.07 * s, 0, 0, Math.PI * 2); c.fill(); c.restore();
  c.save();
  c.beginPath(); rundeck(c, cx - 0.34 * s, cy - 0.2 * s, 0.68 * s, 0.6 * s, 0.07 * s);
  var g = c.createLinearGradient(0, cy - 0.2 * s, 0, cy + 0.4 * s); g.addColorStop(0, '#ff6fae'); g.addColorStop(1, '#d42a7c');
  c.fillStyle = g; c.fill(); c.lineWidth = Math.max(1, 0.035 * s); c.strokeStyle = '#8f1050'; c.stroke();
  c.beginPath(); rundeck(c, cx - 0.4 * s, cy - 0.3 * s, 0.8 * s, 0.18 * s, 0.05 * s);
  c.fillStyle = '#ff8cc0'; c.fill(); c.stroke();
  c.fillStyle = '#ffe14d'; c.strokeStyle = '#b48a00'; c.lineWidth = 0.025 * s;
  c.fillRect(cx - 0.06 * s, cy - 0.3 * s, 0.12 * s, 0.7 * s); c.strokeRect(cx - 0.06 * s, cy - 0.3 * s, 0.12 * s, 0.7 * s);
  [-1, 1].forEach(function (d) { c.beginPath(); c.ellipse(cx + d * 0.13 * s, cy - 0.37 * s, 0.13 * s, 0.07 * s, d * 0.5, 0, Math.PI * 2); c.fill(); c.stroke(); });
  c.beginPath(); c.arc(cx, cy - 0.35 * s, 0.05 * s, 0, Math.PI * 2); c.fill(); c.stroke();
  c.restore();
}
/* Kandis: Zuckerkristall-Brocken, mehr Schichten = mehr Kanten und goldener */
var KANDIS_F = [null, ['#e9f6ff', '#b4d8f0', '#7aa7c8'], ['#fff4d6', '#f1cf86', '#b98a2e'], ['#ffe0b8', '#e8a35a', '#9c5a1a']];
function maleKandis(c, l, cx, cy, s) {
  var F = KANDIS_F[Math.max(1, Math.min(3, l))];
  c.save();
  var r = 0.46 * s;
  c.beginPath(); rundeck(c, cx - r, cy - r, 2 * r, 2 * r, 0.12 * s);
  var g = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r); g.addColorStop(0, F[0]); g.addColorStop(0.6, F[1]); g.addColorStop(1, F[2]);
  c.fillStyle = g; c.fill(); c.lineWidth = Math.max(1, 0.04 * s); c.strokeStyle = F[2]; c.stroke();
  c.clip();
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 0.035 * s;
  c.beginPath(); c.moveTo(cx - r, cy - 0.1 * s); c.lineTo(cx - 0.1 * s, cy - 0.05 * s); c.lineTo(cx + 0.05 * s, cy - r); c.stroke();
  c.beginPath(); c.moveTo(cx - 0.1 * s, cy - 0.05 * s); c.lineTo(cx + 0.12 * s, cy + 0.2 * s); c.lineTo(cx + r, cy + 0.1 * s); c.stroke();
  c.beginPath(); c.moveTo(cx + 0.12 * s, cy + 0.2 * s); c.lineTo(cx - 0.05 * s, cy + r); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(cx - r, cy - r); c.lineTo(cx + 0.05 * s, cy - r); c.lineTo(cx - 0.1 * s, cy - 0.05 * s); c.lineTo(cx - r, cy - 0.1 * s); c.closePath(); c.fill();
  c.restore();
  /* Schichten als Punkte unten rechts */
  c.save();
  for (var k = 0; k < l; k++) { c.fillStyle = '#fff'; c.strokeStyle = F[2]; c.lineWidth = 0.02 * s; c.beginPath(); c.arc(cx + 0.3 * s - k * 0.13 * s, cy + 0.3 * s, 0.05 * s, 0, Math.PI * 2); c.fill(); c.stroke(); }
  c.restore();
}
/* Karamell: glänzender, tropfender Klecks */
function maleKaramell(c, cx, cy, s) {
  c.save();
  c.beginPath();
  c.moveTo(cx - 0.44 * s, cy - 0.3 * s);
  c.quadraticCurveTo(cx - 0.46 * s, cy - 0.46 * s, cx - 0.28 * s, cy - 0.45 * s);
  c.lineTo(cx + 0.3 * s, cy - 0.46 * s);
  c.quadraticCurveTo(cx + 0.47 * s, cy - 0.46 * s, cx + 0.46 * s, cy - 0.28 * s);
  c.lineTo(cx + 0.45 * s, cy + 0.2 * s);
  c.quadraticCurveTo(cx + 0.45 * s, cy + 0.44 * s, cx + 0.3 * s, cy + 0.4 * s);
  c.quadraticCurveTo(cx + 0.2 * s, cy + 0.36 * s, cx + 0.14 * s, cy + 0.46 * s);
  c.quadraticCurveTo(cx + 0.06 * s, cy + 0.52 * s, cx, cy + 0.42 * s);
  c.quadraticCurveTo(cx - 0.12 * s, cy + 0.36 * s, cx - 0.22 * s, cy + 0.44 * s);
  c.quadraticCurveTo(cx - 0.46 * s, cy + 0.48 * s, cx - 0.45 * s, cy + 0.2 * s);
  c.closePath();
  var g = c.createRadialGradient(cx - 0.15 * s, cy - 0.2 * s, 0.05 * s, cx, cy, 0.6 * s);
  g.addColorStop(0, '#f6c27a'); g.addColorStop(0.5, '#c8782c'); g.addColorStop(1, '#7a3d0c');
  c.fillStyle = g; c.fill(); c.lineWidth = Math.max(1, 0.035 * s); c.strokeStyle = '#5e2c06'; c.stroke();
  c.fillStyle = 'rgba(255,240,210,.7)'; c.beginPath(); c.ellipse(cx - 0.18 * s, cy - 0.24 * s, 0.16 * s, 0.06 * s, -0.3, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,240,210,.5)'; c.beginPath(); c.arc(cx + 0.2 * s, cy + 0.05 * s, 0.05 * s, 0, Math.PI * 2); c.fill();
  c.restore();
}
/* Zuckerwatte: rosa Wölkchen über dem Teil */
function maleWatte(c, cx, cy, s) {
  /* zarter Schleier, Fäden quer drüber und dicke Wölkchen am Rand – das Teil darunter bleibt gut zu erkennen */
  c.save();
  c.fillStyle = 'rgba(255,214,238,.38)';
  c.beginPath(); c.arc(cx, cy, 0.44 * s, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(255,240,250,.85)'; c.lineWidth = 0.035 * s; c.lineCap = 'round';
  [[-0.36, -0.1, 0.36, 0.14], [-0.3, 0.22, 0.32, -0.24], [-0.12, -0.38, 0.1, 0.38]].forEach(function (l) {
    c.beginPath(); c.moveTo(cx + l[0] * s, cy + l[1] * s); c.quadraticCurveTo(cx + 0.08 * s, cy - 0.06 * s, cx + l[2] * s, cy + l[3] * s); c.stroke();
  });
  var n = 10;
  for (var k = 0; k < n; k++) {
    var a = k * Math.PI * 2 / n + 0.2, r = 0.4 * s, pr = (k % 2 ? 0.13 : 0.16) * s;
    var x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    c.fillStyle = '#ffc9e6'; c.beginPath(); c.arc(x, y, pr, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff3fa'; c.beginPath(); c.arc(x - 0.03 * s, y - 0.035 * s, pr * 0.55, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}
/* Sirup unter dem Teil (wird auf das Feld gemalt) */
function maleSirup(c, l, x, y, z) {
  /* glänzende Himbeer-Sirup-Pfütze; dicker Sirup ist kräftiger und hat einen zweiten Ring */
  /* edel: halb durchsichtige Glasur statt deckendem Kästchen – die Naschereien liegen darin, nicht dahinter eingesperrt */
  c.save();
  c.beginPath(); rundeck(c, x + 0.04 * z, y + 0.04 * z, 0.92 * z, 0.92 * z, 0.3 * z);
  var g = c.createRadialGradient(x + 0.4 * z, y + 0.35 * z, 0.05 * z, x + 0.5 * z, y + 0.5 * z, 0.72 * z);
  if (l >= 2) { g.addColorStop(0, 'rgba(255,120,190,.7)'); g.addColorStop(0.7, 'rgba(214,30,120,.72)'); g.addColorStop(1, 'rgba(150,8,80,.8)'); }
  else { g.addColorStop(0, 'rgba(255,150,205,.36)'); g.addColorStop(0.7, 'rgba(230,60,145,.42)'); g.addColorStop(1, 'rgba(190,24,110,.55)'); }
  c.fillStyle = g; c.fill();
  c.lineWidth = Math.max(1, 0.022 * z); c.strokeStyle = l >= 2 ? 'rgba(255,200,230,.6)' : 'rgba(255,200,230,.3)'; c.stroke();
  if (l >= 2) { c.beginPath(); rundeck(c, x + 0.14 * z, y + 0.14 * z, 0.72 * z, 0.72 * z, 0.22 * z); c.strokeStyle = 'rgba(255,215,238,.32)'; c.lineWidth = Math.max(1, 0.02 * z); c.stroke(); }
  /* Glanz-Welle oben und zwei Bläschen */
  c.strokeStyle = 'rgba(255,255,255,' + (l >= 2 ? 0.5 : 0.36) + ')'; c.lineWidth = Math.max(1, 0.035 * z); c.lineCap = 'round';
  c.beginPath(); c.moveTo(x + 0.18 * z, y + 0.2 * z); c.quadraticCurveTo(x + 0.32 * z, y + 0.12 * z, x + 0.46 * z, y + 0.17 * z); c.quadraticCurveTo(x + 0.56 * z, y + 0.2 * z, x + 0.64 * z, y + 0.14 * z); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.45)';
  c.beginPath(); c.arc(x + 0.8 * z, y + 0.78 * z, 0.035 * z, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x + 0.72 * z, y + 0.84 * z, 0.02 * z, 0, Math.PI * 2); c.fill();
  c.restore();
}

/* Wundertüte selbst gemalt (nur falls das Blender-Bild fehlt) */
function maleTuete(c, cx, cy, s) {
  c.save();
  c.beginPath(); c.moveTo(cx - s * 0.3, cy - s * 0.12); c.lineTo(cx + s * 0.3, cy - s * 0.12); c.lineTo(cx, cy + s * 0.44); c.closePath();
  var g = c.createLinearGradient(cx - s * 0.3, 0, cx + s * 0.3, 0); g.addColorStop(0, '#5fe0ee'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#0aa0b8');
  c.fillStyle = g; c.fill();
  [['#e8102a', -0.13], ['#ffc400', 0.12], ['#1a5cff', 0]].forEach(function (k) { c.fillStyle = k[0]; c.beginPath(); c.arc(cx + k[1] * s, cy - s * (k[1] ? 0.17 : 0.24), s * 0.1, 0, Math.PI * 2); c.fill(); });
  c.strokeStyle = '#e9b44c'; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(cx - s * 0.31, cy - s * 0.12); c.lineTo(cx + s * 0.31, cy - s * 0.12); c.stroke();
  c.fillStyle = '#ffd24a'; stern4(c, cx, cy - s * 0.36, s * 0.14);
  c.restore();
}

/* ───────── 3D-Naschereien aus Blender (nw-steine.js) – fehlen sie, wird selbst gemalt ───────── */
var steinBild = null;
function steinName(art, f) {
  if (art === 'teil' || art === 'waag' || art === 'senk' || art === 'knall') return art + '_' + f;
  if (art === 'kandis') return 'kandis_' + Math.max(1, Math.min(3, f));
  if (art === 'lolli' || art === 'paeck' || art === 'karamell' || art === 'tuete') return art + '_0';
  return null;
}
function steineLaden() {
  var ST = NT.steine; if (!ST || !ST.bild || typeof Image === 'undefined') return;
  var im = new Image();
  im.onload = function () {
    steinBild = im; vorrat = {};
    /* schon gezeigte kleine Bilder (Ziele, Startbild) gegen die neuen tauschen */
    var alt = urlSchluessel; symbolCache = {}; urlSchluessel = {};
    try { document.querySelectorAll('img').forEach(function (x) { var k = alt[x.getAttribute('src')]; if (k) x.src = k[0] === 'sirup' ? sirupUrl(k[2]) : symbolUrl(k[0], k[1], k[2]); }); } catch (e) { /* nur Schmuck */ }
    try { document.querySelectorAll('img[data-sym]').forEach(function (x) { x.src = symUrl(x.getAttribute('data-sym'), +x.getAttribute('data-px') || 48); }); } catch (e) { /* nur Schmuck */ }
    try { window.dispatchEvent(new Event('nw-steine')); } catch (e) { /* alte Browser */ }
  };
  im.src = ST.bild;
}

/* ───────── 3D-Symbole (Stern, Münze, Löffel …) statt Emojis – sehen auf jedem Handy gleich aus ───────── */
var symVorrat = {};
function symDa(name) { return !!(NT.steine && NT.steine.liste && NT.steine.liste['sym_' + name]); }
function symUrl(name, px) {
  var key = name + ':' + px; if (symVorrat[key]) return symVorrat[key];
  var pos = steinBild && NT.steine.liste['sym_' + name]; if (!pos) return '';
  var dpr = Math.min(3, window.devicePixelRatio || 1), g = Math.round(px * dpr), cv = leinwand(g, g), c = cv.getContext('2d'), z = NT.steine.z;
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.drawImage(steinBild, pos[0], pos[1], z, z, 0, 0, g, g);
  return (symVorrat[key] = cv.toDataURL());
}
/* ein Symbol als <img>; fehlt das Bildblatt ganz, bleibt es beim Emoji (ersatz) */
function sym(name, px, ersatz, klasse) {
  if (!symDa(name)) { var s = document.createElement('span'); s.className = 'nw-emo' + (klasse ? ' ' + klasse : ''); s.textContent = ersatz || ''; return s; }
  var im = document.createElement('img'); im.className = 'nw-sym' + (klasse ? ' ' + klasse : ''); im.alt = ''; im.draggable = false;
  im.setAttribute('data-sym', name); im.setAttribute('data-px', px);
  im.style.width = im.style.height = px + 'px';
  var u = symUrl(name, px); if (u) im.src = u;
  return im;
}

/* ───────── Vorgemalte Bilder ───────── */
var vorrat = {};
function bild(art, f, groesse) {
  var key = art + ':' + f + ':' + groesse;
  if (vorrat[key]) return vorrat[key];
  var sn = steinBild && steinName(art, f), pos = sn && NT.steine.liste[sn];
  if (pos) {
    /* Blender-Bild: das Teil füllt wie die gemalten etwa 95 % des Feldes */
    var r2 = Math.ceil(groesse * 0.13), cv2 = leinwand(groesse + 2 * r2, groesse + 2 * r2), c2 = cv2.getContext('2d'), dz = groesse * 1.25, z = NT.steine.z;
    c2.imageSmoothingEnabled = true; c2.imageSmoothingQuality = 'high';
    c2.shadowColor = 'rgba(20,0,34,.42)'; c2.shadowBlur = Math.max(2, groesse * 0.09); c2.shadowOffsetY = groesse * 0.05;
    c2.drawImage(steinBild, pos[0], pos[1], z, z, r2 + groesse / 2 - dz / 2, r2 + groesse / 2 - dz / 2, dz, dz);
    cv2.rand = r2; vorrat[key] = cv2;
    return cv2;
  }
  var rand = Math.ceil(groesse * 0.12), cv = leinwand(groesse + 2 * rand, groesse + 2 * rand), c = cv.getContext('2d');
  var cx = rand + groesse / 2, cy = rand + groesse / 2, s = groesse;
  switch (art) {
    case 'teil': maleNascherei(c, f, cx, cy, s); break;
    case 'waag': maleStreifen(c, f, cx, cy, s, false); break;
    case 'senk': maleStreifen(c, f, cx, cy, s, true); break;
    case 'knall': maleKnall(c, f, cx, cy, s); break;
    case 'hummel': maleHummel(c, f, cx, cy, s); break;
    case 'lolli': maleLolli(c, cx, cy, s); break;
    case 'paeck': malePaeckchen(c, cx, cy, s); break;
    case 'kandis': maleKandis(c, f, cx, cy, s); break;
    case 'karamell': maleKaramell(c, cx, cy, s); break;
    case 'watte': maleWatte(c, cx, cy, s); break;
    case 'tuete': maleTuete(c, cx, cy, s); break;
  }
  cv.rand = rand;
  vorrat[key] = cv;
  return cv;
}
function teilBild(f, x, groesse) {
  var K = NT.kern;
  if (f === K.PAECK) return bild('paeck', 0, groesse);
  if (x === K.REGEN || f === K.BUNT) return bild('lolli', 0, groesse);
  if (x === K.WAAG) return bild('waag', f, groesse);
  if (x === K.SENK) return bild('senk', f, groesse);
  if (x === K.KNALL) return bild('knall', f, groesse);
  if (x === K.HUMMEL) return bild('hummel', f, groesse);
  return bild('teil', f, groesse);
}
function vorratLeeren() { vorrat = {}; }

/* kleines Bild als Daten-Adresse (für Ziel-Anzeigen in HTML) */
var symbolCache = {}, urlSchluessel = {};
function symbolUrl(art, f, px) {
  var key = art + ':' + f + ':' + px;
  if (symbolCache[key]) return symbolCache[key];
  var g = Math.round(px * 0.82), b = bild(art, f, g), cv = leinwand(px, px), c = cv.getContext('2d');
  c.drawImage(b, (px - b.width) / 2, (px - b.height) / 2);
  var u = cv.toDataURL(); urlSchluessel[u] = [art, f, px];
  return (symbolCache[key] = u);
}
function sirupUrl(px) {
  var key = 'sirup:' + px; if (symbolCache[key]) return symbolCache[key];
  var cv = leinwand(px, px), c = cv.getContext('2d'); maleSirup(c, 2, 0, 0, px);
  return (symbolCache[key] = cv.toDataURL());
}

/* ───────── Der Sauertopf (Endgegner): Topf aus Blender, das Gesicht wird lebendig dazugemalt ───────── */
var bossImg = null, bossVar = {}, bossUrlVorrat = {};
function bossLaden() {
  var g = NT.steine && NT.steine.gross; if (!g || !g.boss_0 || typeof Image === 'undefined') return;
  var im = new Image();
  im.onload = function () {
    bossImg = im; bossVar = {}; bossUrlVorrat = {};
    try { document.querySelectorAll('img[data-boss]').forEach(function (x) { x.src = bossUrl(+x.getAttribute('data-boss') || 48); }); } catch (e) { /* nur Schmuck */ }
    try { window.dispatchEvent(new Event('nw-steine')); } catch (e) { /* alte Browser */ }
  };
  im.src = g.boss_0;
}
/* fertig eingefärbte Fassungen: normal, rot (wütend), weiß (Treffer-Blitz) */
function bossVariante(art) {
  if (!bossImg) return null;
  if (bossVar[art]) return bossVar[art];
  var cv = leinwand(bossImg.width, bossImg.height), g = cv.getContext('2d');
  g.drawImage(bossImg, 0, 0);
  if (art !== 'normal') { g.globalCompositeOperation = 'source-atop'; g.fillStyle = art === 'rot' ? 'rgba(255,24,40,.42)' : 'rgba(255,255,255,.8)'; g.fillRect(0, 0, cv.width, cv.height); }
  return (bossVar[art] = cv);
}
/* Ersatz ohne Blender-Bild: einfacher Topf */
function maleTopfSelbst(c, x0, y0, gr) {
  var cx = x0 + gr / 2, g = c.createRadialGradient(cx - gr * 0.15, y0 + gr * 0.45, gr * 0.05, cx, y0 + gr * 0.58, gr * 0.45);
  g.addColorStop(0, '#b04bd8'); g.addColorStop(0.7, '#5e1580'); g.addColorStop(1, '#2c0640');
  c.fillStyle = g; c.beginPath(); c.ellipse(cx, y0 + gr * 0.58, gr * 0.42, gr * 0.34, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#9ef01a'; c.beginPath(); c.ellipse(cx, y0 + gr * 0.24, gr * 0.3, gr * 0.1, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#f2c14e'; c.lineWidth = gr * 0.035; c.beginPath(); c.ellipse(cx, y0 + gr * 0.27, gr * 0.31, gr * 0.06, 0, 0, Math.PI * 2); c.stroke();
}
/* z: { blick:[-1…1,-1…1], autsch:0…1, wut:0…1, zu:0…1 (Blinzeln) } – gr = Kantenlänge des Bildes */
function maleBoss(c, cx, cy, gr, z) {
  z = z || {};
  var x0 = cx - gr / 2, y0 = cy - gr / 2, bn = bossVariante('normal');
  c.save();
  if (bn) {
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(bn, x0, y0, gr, gr);
    if (z.wut > 0.01) { c.globalAlpha = Math.min(1, z.wut); c.drawImage(bossVariante('rot'), x0, y0, gr, gr); c.globalAlpha = 1; }
    if (z.autsch > 0.01 && !z.ko) { c.globalAlpha = Math.min(1, z.autsch) * 0.75; c.drawImage(bossVariante('weiss'), x0, y0, gr, gr); c.globalAlpha = 1; }
  } else maleTopfSelbst(c, x0, y0, gr);
  /* Gesicht (Koordinaten in Anteilen der Bildgröße) */
  function P(u, v) { return [x0 + u * gr, y0 + v * gr]; }
  var dunkel = '#1c0420', lw = gr * 0.016, wut = z.wut || 0, au = z.ko ? 1 : z.autsch || 0;
  c.lineCap = 'round'; c.lineJoin = 'round';
  [[0.385, -1], [0.615, 1]].forEach(function (a) {
    var u = a[0], s = a[1], m = P(u, 0.525), rx = gr * 0.062, ry = gr * 0.07 * (1 - 0.88 * Math.max(z.zu || 0, au > 0.4 ? 1 : 0));
    if (au > 0.4) {
      /* Treffer: Augen zugekniffen  > < */
      c.strokeStyle = dunkel; c.lineWidth = lw * 1.25;
      var hh = gr * 0.042; c.beginPath(); c.moveTo(m[0] - s * rx * 0.9, m[1] - hh); c.lineTo(m[0] + s * rx * 0.6, m[1]); c.lineTo(m[0] - s * rx * 0.9, m[1] + hh); c.stroke();
    } else {
      var g = c.createRadialGradient(m[0] - rx * 0.3, m[1] - ry * 0.4, rx * 0.1, m[0], m[1], rx * 1.1);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.75, '#f3ecf7'); g.addColorStop(1, '#cdbbd8');
      c.fillStyle = g; c.strokeStyle = dunkel; c.lineWidth = lw;
      c.beginPath(); c.ellipse(m[0], m[1], rx, Math.max(0.5, ry), 0, 0, Math.PI * 2); c.fill(); c.stroke();
      if (ry > gr * 0.02) {
        var b = z.blick || [0, 0], px = m[0] + b[0] * rx * 0.42, py = m[1] + b[1] * ry * 0.38;
        c.save(); c.beginPath(); c.ellipse(m[0], m[1], rx, ry, 0, 0, Math.PI * 2); c.clip();
        c.fillStyle = wut > 0.5 ? '#5a0010' : dunkel; c.beginPath(); c.arc(px, py, rx * 0.52, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.arc(px - rx * 0.18, py - rx * 0.2, rx * 0.17, 0, Math.PI * 2); c.fill();
        c.restore();
      }
    }
    /* grimmige Augenbraue: innen tief, außen hoch – je wütender, desto schräger */
    var neig = 0.05 + wut * 0.035, bi = P(u + s * -0.055, 0.45 + neig * 0.25), ba = P(u + s * 0.07, 0.45 - neig * 0.9);
    c.strokeStyle = dunkel; c.lineWidth = gr * 0.03;
    c.beginPath(); c.moveTo(bi[0], bi[1]); c.quadraticCurveTo((bi[0] + ba[0]) / 2, Math.min(bi[1], ba[1]) - gr * 0.012, ba[0], ba[1]); c.stroke();
  });
  /* Mund: grimmig nach unten – bei Treffer weit offen */
  var mu = P(0.5, 0.665);
  if (au > 0.4) {
    c.fillStyle = '#3a0414'; c.beginPath(); c.ellipse(mu[0], mu[1], gr * 0.05, gr * 0.045, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#e0405a'; c.beginPath(); c.ellipse(mu[0], mu[1] + gr * 0.022, gr * 0.03, gr * 0.016, 0, 0, Math.PI * 2); c.fill();
  } else {
    c.strokeStyle = dunkel; c.lineWidth = gr * 0.022;
    c.beginPath(); c.moveTo(mu[0] - gr * 0.075, mu[1] + gr * 0.022); c.quadraticCurveTo(mu[0], mu[1] - gr * (0.035 + wut * 0.015), mu[0] + gr * 0.075, mu[1] + gr * 0.022); c.stroke();
    /* kleiner Zahn – macht ihn frech statt böse */
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(mu[0] + gr * 0.02, mu[1] - gr * 0.008); c.lineTo(mu[0] + gr * 0.045, mu[1] - gr * 0.0); c.lineTo(mu[0] + gr * 0.034, mu[1] + gr * 0.024); c.closePath(); c.fill();
  }
  c.restore();
}
/* kleines Bild für Ziel-Anzeige und Level-Seite */
function bossUrl(px, art) {
  var key = 'b' + px + (art || ''); if (bossUrlVorrat[key]) return bossUrlVorrat[key];
  var dpr = Math.min(3, window.devicePixelRatio || 1), g = Math.round(px * dpr), cv = leinwand(g, g);
  maleBoss(cv.getContext('2d'), g / 2, g / 2, g * 1.05, art === 'ko' ? { ko: true } : { blick: [0, 0.2] });
  var u = cv.toDataURL(); if (bossImg) bossUrlVorrat[key] = u;
  return u;
}
function bossDa() { return !!bossImg; }

/* ───────── Summsi, die Naschwerk-Hummel (SVG für Startbild, Tipps und Karte) ───────── */
function summsiSvg(groesse, stimmung) {
  var mund = stimmung === 'traurig' ? '<path d="M50 70 q8 -6 16 0" fill="none" stroke="#3a2208" stroke-width="3.2" stroke-linecap="round"/>'
    : stimmung === 'jubel' ? '<path d="M48 64 q10 14 20 0 z" fill="#7a2a1a" stroke="#3a2208" stroke-width="2.6" stroke-linejoin="round"/>'
    : '<path d="M49 65 q9 9 18 0" fill="none" stroke="#3a2208" stroke-width="3.2" stroke-linecap="round"/>';
  return '<svg viewBox="0 0 120 120" width="' + (groesse || 112) + '" height="' + (groesse || 112) + '" aria-hidden="true">' +
    '<defs><radialGradient id="nwSuK" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff3a8"/><stop offset=".55" stop-color="#ffcc1f"/><stop offset="1" stop-color="#e59400"/></radialGradient>' +
    '<linearGradient id="nwSuF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset="1" stop-color="#bfe8ff" stop-opacity=".8"/></linearGradient></defs>' +
    '<ellipse cx="60" cy="112" rx="28" ry="5" fill="#000" opacity=".18"/>' +
    '<ellipse cx="38" cy="30" rx="22" ry="14" fill="url(#nwSuF)" stroke="#7fb3d6" stroke-width="2.5" transform="rotate(-28 38 30)"/>' +
    '<ellipse cx="84" cy="30" rx="22" ry="14" fill="url(#nwSuF)" stroke="#7fb3d6" stroke-width="2.5" transform="rotate(28 84 30)"/>' +
    '<ellipse cx="60" cy="66" rx="40" ry="36" fill="url(#nwSuK)" stroke="#a86400" stroke-width="3"/>' +
    '<path d="M24 78 q36 14 72 0" fill="none" stroke="#4a2a0c" stroke-width="9" stroke-linecap="round" opacity=".88"/>' +
    '<path d="M30 93 q30 10 60 0" fill="none" stroke="#4a2a0c" stroke-width="8" stroke-linecap="round" opacity=".88"/>' +
    /* Bäckermütze */
    '<path d="M38 34 q-6 -16 10 -18 q4 -12 16 -6 q12 -6 16 6 q14 2 8 18 z" fill="#fff" stroke="#c9c2b8" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<rect x="38" y="30" width="44" height="9" rx="3" fill="#fff" stroke="#c9c2b8" stroke-width="2.4"/>' +
    '<rect x="38" y="31.5" width="44" height="3.5" fill="#ff7fb0"/>' +
    /* Gesicht */
    '<ellipse cx="46" cy="54" rx="8.5" ry="10" fill="#fff"/><ellipse cx="74" cy="54" rx="8.5" ry="10" fill="#fff"/>' +
    '<circle cx="48" cy="56" r="5.5" fill="#2a1a08"/><circle cx="72" cy="56" r="5.5" fill="#2a1a08"/>' +
    '<circle cx="49.8" cy="53.6" r="2" fill="#fff"/><circle cx="73.8" cy="53.6" r="2" fill="#fff"/>' +
    '<ellipse cx="36" cy="66" rx="6" ry="4" fill="#ff8a7a" opacity=".65"/><ellipse cx="84" cy="66" rx="6" ry="4" fill="#ff8a7a" opacity=".65"/>' + mund +
    /* kleine Füße unten (keine Arme) */
    '<ellipse cx="48" cy="101" rx="6" ry="3.5" fill="#4a2a0c"/><ellipse cx="72" cy="101" rx="6" ry="3.5" fill="#4a2a0c"/>' +
    '<ellipse cx="46" cy="46" rx="14" ry="7" fill="#fff" opacity=".28" transform="rotate(-20 46 46)"/>' +
    '</svg>';
}

steineLaden(); bossLaden();
NT.bild = { maleBoss: maleBoss, bossUrl: bossUrl, bossDa: bossDa, SORTEN: SORTEN, REGENBOGEN: REGENBOGEN, bild: bild, steineDa: function () { return !!steinBild; }, sym: sym, symUrl: symUrl, symDa: symDa, teilBild: teilBild, maleSirup: maleSirup, maleNascherei: maleNascherei,
  vorratLeeren: vorratLeeren, symbolUrl: symbolUrl, sirupUrl: sirupUrl, summsiSvg: summsiSvg, leinwand: leinwand, rundeck: rundeck, stern4: stern4, pfadForm: pfadForm,
  rgba: rgba, mische: mische };
})();
/* Naschwerk – die Landschaft hinter dem Spielfeld: jede Welt hat ihren eigenen Himmel, Hügel und Dinge darauf
   (Lollibäume, Lebkuchenhäuser, Eistüten, Vulkan …).  Wird nur neu gemalt, wenn sich Welt oder Größe ändert (Akku). */
(function () {
'use strict';
var NT = window.NaschTeile = window.NaschTeile || {};
var B = NT.bild, rundeck = B.rundeck, stern4 = B.stern4;
var PI2 = Math.PI * 2;

/* ───── Farben ───── */
function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function mix(a, b, t) {
  var x = rgb(a), y = rgb(b), r = Math.round(x[0] + (y[0] - x[0]) * t), g = Math.round(x[1] + (y[1] - x[1]) * t), bl = Math.round(x[2] + (y[2] - x[2]) * t);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}
function hell(h, t) { return mix(h, '#ffffff', t); }
function dunkel(h, t) { return mix(h, '#000000', t); }
function zufallAus(s) { return function () { s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function kreis(c, x, y, r, f) { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); }
function glanz(c, x, y, r, a) {
  var g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x - r * 0.35, y - r * 0.4, r * 0.85);
  g.addColorStop(0, 'rgba(255,255,255,' + (a || 0.65) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill();
}
function kugel(c, x, y, r, f) {
  var g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, hell(f, 0.35)); g.addColorStop(0.7, f); g.addColorStop(1, dunkel(f, 0.22));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill();
  glanz(c, x, y, r, 0.5);
}

/* ───── Dinge, die auf den Hügeln stehen (Fußpunkt x, y; Größe s) ───── */
var DINGE = {
  lolli: function (c, x, y, s, P, r) {
    c.fillStyle = '#fff'; c.beginPath(); rundeck(c, x - s * 0.035, y - s, s * 0.07, s, s * 0.03); c.fill();
    var r0 = s * 0.34, cy = y - s - r0 * 0.6, f1 = P.bunt[(r() * 6) | 0], f2 = '#ffffff';
    kreis(c, x, cy, r0, f1);
    c.strokeStyle = f2; c.globalAlpha = 0.85; c.lineWidth = r0 * 0.2; c.lineCap = 'round'; c.beginPath();
    for (var a = 0; a < 15; a += 0.25) { var rr = r0 * 0.88 * a / 15, px = x + Math.cos(a) * rr, py = cy + Math.sin(a) * rr; if (!a) c.moveTo(px, py); else c.lineTo(px, py); }
    c.stroke(); c.globalAlpha = 1;
    glanz(c, x, cy, r0);
  },
  gummi: function (c, x, y, s, P, r) {
    var f = P.bunt[(r() * 6) | 0];
    var g = c.createLinearGradient(0, y - s * 0.5, 0, y); g.addColorStop(0, hell(f, 0.25)); g.addColorStop(1, dunkel(f, 0.15));
    c.fillStyle = g; c.beginPath(); c.moveTo(x - s * 0.42, y); c.bezierCurveTo(x - s * 0.44, y - s * 0.66, x + s * 0.44, y - s * 0.66, x + s * 0.42, y); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)';
    for (var k = 0; k < 9; k++) { c.beginPath(); c.arc(x + (r() - 0.5) * s * 0.6, y - s * (0.08 + r() * 0.36), s * 0.022, 0, PI2); c.fill(); }
    glanz(c, x - s * 0.08, y - s * 0.3, s * 0.24);
  },
  blume: function (c, x, y, s, P, r) {
    c.strokeStyle = '#3f9a3a'; c.lineWidth = s * 0.06; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * 0.1, y - s * 0.4, x, y - s * 0.75); c.stroke();
    c.fillStyle = '#5cc04f'; c.beginPath(); c.ellipse(x + s * 0.12, y - s * 0.32, s * 0.14, s * 0.06, -0.5, 0, PI2); c.fill();
    var f = P.bunt[(r() * 6) | 0], cy = y - s * 0.8;
    for (var k = 0; k < 6; k++) { var a = k / 6 * PI2; kreis(c, x + Math.cos(a) * s * 0.15, cy + Math.sin(a) * s * 0.15, s * 0.12, f); }
    kreis(c, x, cy, s * 0.1, '#ffe14d');
  },
  keks: function (c, x, y, s) {
    var r0 = s * 0.42, cy = y - r0 * 0.9;
    kreis(c, x, cy + s * 0.04, r0, '#9a5a22');
    kreis(c, x, cy, r0, '#e0a050'); glanz(c, x, cy, r0, 0.35);
    c.strokeStyle = 'rgba(150,90,30,.35)'; c.lineWidth = s * 0.03; c.beginPath(); c.arc(x, cy, r0 * 0.82, 0, PI2); c.stroke();
    [[-0.4, -0.3], [0.3, -0.35], [0.05, 0.1], [-0.25, 0.4], [0.4, 0.3], [-0.05, -0.55]].forEach(function (p) { kreis(c, x + p[0] * r0, cy + p[1] * r0, s * 0.055, '#4a2410'); });
  },
  cupcake: function (c, x, y, s, P, r) {
    c.fillStyle = '#ff9ec7'; c.beginPath(); c.moveTo(x - s * 0.3, y - s * 0.42); c.lineTo(x + s * 0.3, y - s * 0.42); c.lineTo(x + s * 0.22, y); c.lineTo(x - s * 0.22, y); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(160,40,100,.35)'; c.lineWidth = s * 0.025;
    for (var k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(x + k * s * 0.11, y - s * 0.42); c.lineTo(x + k * s * 0.085, y); c.stroke(); }
    var f = P.bunt[(r() * 6) | 0], cr = hell(f, 0.55);
    [[-0.2, -0.5, 0.17], [0.2, -0.5, 0.17], [0, -0.55, 0.2], [0, -0.72, 0.15], [0, -0.86, 0.09]].forEach(function (p) { kreis(c, x + p[0] * s, y + p[1] * s, p[2] * s, cr); });
    kreis(c, x, y - s * 0.97, s * 0.07, '#e8183a'); glanz(c, x, y - s * 0.65, s * 0.25, 0.5);
  },
  eis: function (c, x, y, s, P, r) {
    c.save();
    c.beginPath(); c.moveTo(x - s * 0.22, y - s * 0.62); c.lineTo(x + s * 0.22, y - s * 0.62); c.lineTo(x, y); c.closePath();
    c.fillStyle = '#e8a75a'; c.fill(); c.clip();
    c.strokeStyle = 'rgba(150,85,25,.55)'; c.lineWidth = s * 0.025;
    for (var k = -4; k <= 4; k++) { c.beginPath(); c.moveTo(x + k * s * 0.1, y - s * 0.7); c.lineTo(x + k * s * 0.1 + s * 0.4, y); c.stroke(); c.beginPath(); c.moveTo(x + k * s * 0.1, y - s * 0.7); c.lineTo(x + k * s * 0.1 - s * 0.4, y); c.stroke(); }
    c.restore();
    var f1 = P.bunt[(r() * 6) | 0], f2 = P.bunt[(r() * 6) | 0];
    kugel(c, x, y - s * 0.72, s * 0.22, hell(f1, 0.3)); kugel(c, x, y - s * 0.98, s * 0.2, hell(f2, 0.3));
    kreis(c, x + s * 0.04, y - s * 1.18, s * 0.055, '#e8183a');
  },
  haus: function (c, x, y, s) {
    var w = s * 0.72, hh = s * 0.48, dy = y - hh;
    c.fillStyle = '#b8682a'; c.fillRect(x - w / 2, dy, w, hh);
    c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x + w * 0.2, dy, w * 0.3, hh);
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - w * 0.66, dy + s * 0.04); c.lineTo(x, dy - s * 0.44); c.lineTo(x + w * 0.66, dy + s * 0.04); c.closePath(); c.fill();
    c.fillStyle = '#8a4517'; c.beginPath(); c.moveTo(x - w * 0.52, dy + s * 0.01); c.lineTo(x, dy - s * 0.34); c.lineTo(x + w * 0.52, dy + s * 0.01); c.closePath(); c.fill();
    c.fillStyle = '#ff5f8f'; c.beginPath(); rundeck(c, x - s * 0.08, y - s * 0.26, s * 0.16, s * 0.26, s * 0.07); c.fill();
    c.fillStyle = '#ffe27a'; c.fillRect(x - w * 0.4, dy + hh * 0.18, s * 0.13, s * 0.12); c.fillRect(x + w * 0.4 - s * 0.13, dy + hh * 0.18, s * 0.13, s * 0.12);
    c.strokeStyle = '#fff'; c.lineWidth = s * 0.03; c.beginPath();
    for (var k = 0; k <= 8; k++) { var px = x - w / 2 + k * w / 8, py = dy + (k % 2 ? s * 0.05 : 0); if (!k) c.moveTo(px, py); else c.lineTo(px, py); }
    c.stroke();
    ['#ff3d5a', '#3ccf5e', '#2f8dff', '#ffd21f'].forEach(function (f, k) { kreis(c, x + (k - 1.5) * w * 0.26, dy - s * 0.02, s * 0.035, f); });
  },
  tanne: function (c, x, y, s, P) {
    c.fillStyle = '#6a3a14'; c.fillRect(x - s * 0.05, y - s * 0.18, s * 0.1, s * 0.18);
    var f = P.tanne || '#2f8a3e';
    for (var k = 0; k < 3; k++) {
      var b = s * (0.4 - k * 0.09), ty = y - s * (0.15 + k * 0.25);
      c.fillStyle = k % 2 ? hell(f, 0.12) : f;
      c.beginPath(); c.moveTo(x - b, ty); c.lineTo(x, ty - s * 0.42); c.lineTo(x + b, ty); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.moveTo(x - b, ty); c.quadraticCurveTo(x, ty - s * 0.08, x + b, ty); c.lineTo(x + b * 0.8, ty - s * 0.04); c.quadraticCurveTo(x, ty - s * 0.12, x - b * 0.8, ty - s * 0.04); c.closePath(); c.fill();
    }
    c.fillStyle = '#ffe14d'; stern4(c, x, y - s * 0.95, s * 0.09);
  },
  stange: function (c, x, y, s) {
    c.lineCap = 'round'; c.lineWidth = s * 0.11;
    function pfad() { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - s * 0.75); c.arc(x + s * 0.17, y - s * 0.75, s * 0.17, Math.PI, 0); c.lineTo(x + s * 0.34, y - s * 0.66); }
    c.strokeStyle = '#fff'; pfad(); c.stroke();
    c.strokeStyle = '#e8183a'; c.setLineDash([s * 0.07, s * 0.09]); pfad(); c.stroke(); c.setLineDash([]);
  },
  ballon: function (c, x, y, s, P, r) {
    var f = P.bunt[(r() * 6) | 0], by = y - s * 1.05;
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = s * 0.015; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - s * 0.08, y - s * 0.4, x, by + s * 0.3); c.stroke();
    var g = c.createRadialGradient(x - s * 0.08, by - s * 0.1, s * 0.03, x, by, s * 0.3); g.addColorStop(0, hell(f, 0.45)); g.addColorStop(1, f);
    c.fillStyle = g; c.beginPath(); c.ellipse(x, by, s * 0.24, s * 0.3, 0, 0, PI2); c.fill();
    c.beginPath(); c.moveTo(x - s * 0.04, by + s * 0.33); c.lineTo(x + s * 0.04, by + s * 0.33); c.lineTo(x, by + s * 0.28); c.fill();
  },
  zelt: function (c, x, y, s, P) {
    var w = s * 0.8, hh = s * 0.42, dy = y - hh, f = P.bunt[0];
    for (var k = 0; k < 6; k++) { c.fillStyle = k % 2 ? '#fff' : f; c.fillRect(x - w / 2 + k * w / 6, dy, w / 6 + 1, hh); }
    for (k = 0; k < 6; k++) { c.fillStyle = k % 2 ? '#fff' : f; c.beginPath(); c.moveTo(x, dy - s * 0.42); c.lineTo(x - w * 0.6 + k * w * 1.2 / 6, dy); c.lineTo(x - w * 0.6 + (k + 1) * w * 1.2 / 6, dy); c.closePath(); c.fill(); }
    c.fillStyle = '#5a1630'; c.beginPath(); c.moveTo(x - s * 0.1, y); c.lineTo(x, dy + s * 0.08); c.lineTo(x + s * 0.1, y); c.fill();
    c.strokeStyle = '#7a4a1a'; c.lineWidth = s * 0.03; c.beginPath(); c.moveTo(x, dy - s * 0.42); c.lineTo(x, dy - s * 0.62); c.stroke();
    c.fillStyle = '#ffd21f'; c.beginPath(); c.moveTo(x, dy - s * 0.62); c.lineTo(x + s * 0.16, dy - s * 0.56); c.lineTo(x, dy - s * 0.5); c.fill();
  },
  erdbeere: function (c, x, y, s) {
    var cy = y - s * 0.4;
    var g = c.createRadialGradient(x - s * 0.1, cy - s * 0.1, s * 0.05, x, cy, s * 0.45); g.addColorStop(0, '#ff7a8a'); g.addColorStop(1, '#c8102e');
    c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - s * 0.45, cy + s * 0.1, x - s * 0.4, cy - s * 0.35, x, cy - s * 0.3); c.bezierCurveTo(x + s * 0.4, cy - s * 0.35, x + s * 0.45, cy + s * 0.1, x, y); c.fill();
    c.fillStyle = '#ffe9a8';
    for (var k = 0; k < 10; k++) { var a = k * 2.4, rr = s * 0.08 + (k % 4) * s * 0.05; c.beginPath(); c.ellipse(x + Math.cos(a) * rr * 1.1, cy + Math.sin(a) * rr * 0.8 + s * 0.05, s * 0.018, s * 0.03, 0, 0, PI2); c.fill(); }
    c.fillStyle = '#3fae3a';
    for (k = 0; k < 5; k++) { var b = -Math.PI / 2 + (k - 2) * 0.55; c.beginPath(); c.ellipse(x + Math.cos(b) * s * 0.12, cy - s * 0.3 + Math.sin(b) * s * 0.05, s * 0.12, s * 0.045, b, 0, PI2); c.fill(); }
    glanz(c, x - s * 0.08, cy - s * 0.05, s * 0.22, 0.45);
  },
  glas: function (c, x, y, s, P, r) {
    var f = ['#c8102e', '#ff8a1f', '#7a2ab8'][(r() * 3) | 0], w = s * 0.5, hh = s * 0.55;
    c.fillStyle = f; c.beginPath(); rundeck(c, x - w / 2, y - hh, w, hh, s * 0.08); c.fill();
    c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x - w * 0.36, y - hh * 0.85, w * 0.12, hh * 0.65);
    c.fillStyle = '#fff'; c.beginPath(); rundeck(c, x - w * 0.3, y - hh * 0.62, w * 0.6, hh * 0.32, s * 0.03); c.fill();
    c.fillStyle = f; c.font = 'bold ' + Math.round(s * 0.14) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('♥', x, y - hh * 0.46);
    for (var k = 0; k < 6; k++) { c.fillStyle = k % 2 ? '#fff' : '#e8183a'; c.fillRect(x - w * 0.56 + k * w * 1.12 / 6, y - hh - s * 0.12, w * 1.12 / 6 + 1, s * 0.12); }
  },
  pilz: function (c, x, y, s) {
    c.fillStyle = '#fff4dc'; c.beginPath(); rundeck(c, x - s * 0.1, y - s * 0.42, s * 0.2, s * 0.42, s * 0.06); c.fill();
    var g = c.createLinearGradient(0, y - s * 0.75, 0, y - s * 0.4); g.addColorStop(0, '#ff5a4a'); g.addColorStop(1, '#c8241a');
    c.fillStyle = g; c.beginPath(); c.moveTo(x - s * 0.4, y - s * 0.38); c.bezierCurveTo(x - s * 0.4, y - s * 0.85, x + s * 0.4, y - s * 0.85, x + s * 0.4, y - s * 0.38); c.closePath(); c.fill();
    [[-0.2, -0.55, 0.06], [0.12, -0.66, 0.07], [0.22, -0.46, 0.05], [-0.04, -0.47, 0.04]].forEach(function (p) { kreis(c, x + p[0] * s, y + p[1] * s, p[2] * s, '#fff'); });
  },
  waben: function (c, x, y, s) {
    var r0 = s * 0.15;
    [[0, -1], [-1.5, -0.5], [1.5, -0.5], [0, 0], [-1.5, 0.5], [1.5, 0.5], [0, 1]].forEach(function (p, k) {
      var cx = x + p[0] * r0 * 1.0, cy = y - s * 0.45 + p[1] * r0 * 1.75;
      c.fillStyle = k % 3 ? '#ffc21f' : '#ffd96a'; c.strokeStyle = '#b37400'; c.lineWidth = s * 0.025; c.beginPath();
      for (var q = 0; q < 6; q++) { var a = q / 6 * PI2; c.lineTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); }
      c.closePath(); c.fill(); c.stroke();
    });
    c.fillStyle = '#ffb000'; c.beginPath(); c.ellipse(x + s * 0.05, y - s * 0.08, s * 0.1, s * 0.05, 0, 0, PI2); c.fill();
  },
  kaktus: function (c, x, y, s) {
    var f = '#4fb84a';
    function arm(x0, y0, w, hh) { c.beginPath(); rundeck(c, x0, y0, w, hh, w / 2); c.fill(); }
    c.fillStyle = f; arm(x - s * 0.1, y - s * 0.85, s * 0.2, s * 0.85);
    arm(x - s * 0.32, y - s * 0.6, s * 0.14, s * 0.32); arm(x - s * 0.32, y - s * 0.38, s * 0.3, s * 0.12);
    arm(x + s * 0.18, y - s * 0.72, s * 0.14, s * 0.3); arm(x + s * 0.02, y - s * 0.5, s * 0.3, s * 0.12);
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = s * 0.02; c.beginPath(); c.moveTo(x - s * 0.03, y - s * 0.78); c.lineTo(x - s * 0.03, y - s * 0.06); c.stroke();
    kreis(c, x, y - s * 0.88, s * 0.07, '#ff5fa2');
  },
  palme: function (c, x, y, s) {
    c.strokeStyle = '#a0682a'; c.lineWidth = s * 0.09; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * 0.2, y - s * 0.5, x + s * 0.08, y - s * 1.0); c.stroke();
    var tx = x + s * 0.08, ty = y - s * 1.0;
    c.fillStyle = '#3fae3a';
    [-2.6, -2.0, -1.2, -0.5, 0.1].forEach(function (a) { c.save(); c.translate(tx, ty); c.rotate(a); c.beginPath(); c.ellipse(s * 0.28, 0, s * 0.3, s * 0.07, 0.25, 0, PI2); c.fill(); c.restore(); });
    kreis(c, tx - s * 0.04, ty + s * 0.05, s * 0.06, '#7a4a1a'); kreis(c, tx + s * 0.06, ty + s * 0.06, s * 0.06, '#7a4a1a');
  },
  kristall: function (c, x, y, s, P, r) {
    var f = P.bunt[(r() * 6) | 0];
    [[-0.18, 0.55, -0.3], [0, 0.85, 0], [0.2, 0.6, 0.3]].forEach(function (p) {
      c.save(); c.translate(x + p[0] * s, y); c.rotate(p[2]);
      var w = s * 0.13, hh = s * p[1];
      c.fillStyle = hell(f, 0.2); c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w, -hh * 0.8); c.lineTo(0, -hh); c.lineTo(w, -hh * 0.8); c.lineTo(w, 0); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w, -hh * 0.8); c.lineTo(0, -hh); c.lineTo(0, 0); c.closePath(); c.fill();
      c.restore();
    });
  },
  popcorn: function (c, x, y, s) {
    var w = s * 0.5, hh = s * 0.6;
    for (var k = 0; k < 5; k++) { c.fillStyle = k % 2 ? '#fff' : '#e8183a'; c.beginPath(); c.moveTo(x - w / 2 + k * w / 5, y - hh); c.lineTo(x - w / 2 + (k + 1) * w / 5, y - hh); c.lineTo(x - w * 0.38 + (k + 1) * w * 0.76 / 5, y); c.lineTo(x - w * 0.38 + k * w * 0.76 / 5, y); c.closePath(); c.fill(); }
    [[-0.18, -0.66], [0, -0.7], [0.18, -0.66], [-0.09, -0.8], [0.1, -0.82], [0, -0.92]].forEach(function (p) { kreis(c, x + p[0] * s, y + p[1] * s, s * 0.1, '#fff6d6'); kreis(c, x + p[0] * s + s * 0.03, y + p[1] * s + s * 0.03, s * 0.04, '#ffd36a'); });
  },
  turm: function (c, x, y, s, P, r) {
    var f = P.bunt[(r() * 6) | 0], w = s * 0.42;
    [0, 1, 2].forEach(function (k) {
      var ww = w * (1 - k * 0.22), yy = y - s * (0.28 * k), hh = s * 0.28;
      c.fillStyle = k % 2 ? '#fff4e6' : hell(f, 0.45); c.fillRect(x - ww / 2, yy - hh, ww, hh);
      c.fillStyle = hell(f, 0.1); c.beginPath(); c.moveTo(x - ww / 2, yy - hh);
      for (var q = 0; q <= 6; q++) c.quadraticCurveTo(x - ww / 2 + (q - 0.5) * ww / 6, yy - hh + s * 0.09, x - ww / 2 + q * ww / 6, yy - hh);
      c.closePath(); c.fill();
    });
    c.fillStyle = '#ffd21f'; c.beginPath(); c.moveTo(x - w * 0.18, y - s * 0.84); c.lineTo(x, y - s * 1.08); c.lineTo(x + w * 0.18, y - s * 0.84); c.closePath(); c.fill();
    c.fillStyle = '#e8183a'; c.beginPath(); c.moveTo(x, y - s * 1.08); c.lineTo(x + s * 0.16, y - s * 1.02); c.lineTo(x, y - s * 0.97); c.fill();
  },
  pudding: function (c, x, y, s, P, r) {
    var f = P.bunt[(r() * 6) | 0];
    var g = c.createLinearGradient(0, y - s * 0.55, 0, y); g.addColorStop(0, hell(f, 0.35)); g.addColorStop(1, f);
    c.fillStyle = g; c.beginPath(); c.moveTo(x - s * 0.36, y); c.lineTo(x - s * 0.26, y - s * 0.5); c.quadraticCurveTo(x, y - s * 0.62, x + s * 0.26, y - s * 0.5); c.lineTo(x + s * 0.36, y); c.closePath(); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - s * 0.27, y - s * 0.47); c.quadraticCurveTo(x, y - s * 0.66, x + s * 0.27, y - s * 0.47); c.quadraticCurveTo(x + s * 0.2, y - s * 0.38, x + s * 0.12, y - s * 0.44); c.quadraticCurveTo(x, y - s * 0.36, x - s * 0.1, y - s * 0.44); c.quadraticCurveTo(x - s * 0.2, y - s * 0.36, x - s * 0.27, y - s * 0.47); c.fill();
    kreis(c, x, y - s * 0.62, s * 0.06, '#e8183a');
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - s * 0.2, y - s * 0.4, s * 0.05, s * 0.32);
  },
  wolke: function (c, x, y, s) {
    c.fillStyle = 'rgba(255,255,255,.92)';
    [[0, -0.35, 0.3], [0.3, -0.25, 0.24], [-0.3, -0.24, 0.22], [0.14, -0.5, 0.22], [-0.14, -0.46, 0.2]].forEach(function (p) { c.beginPath(); c.arc(x + p[0] * s, y + p[1] * s, p[2] * s, 0, PI2); c.fill(); });
  },
  schoko: function (c, x, y, s) {
    c.save(); c.translate(x, y); c.rotate(-0.15);
    var w = s * 0.42, hh = s * 0.7;
    c.fillStyle = '#5a2e14'; c.beginPath(); rundeck(c, -w / 2, -hh, w, hh, s * 0.04); c.fill();
    c.fillStyle = '#7a4220';
    for (var q = 0; q < 2; q++) for (var k = 0; k < 3; k++) { c.beginPath(); rundeck(c, -w / 2 + s * 0.03 + q * w / 2, -hh + s * 0.03 + k * hh / 3, w / 2 - s * 0.06, hh / 3 - s * 0.06, s * 0.03); c.fill(); }
    c.fillStyle = '#2f8dff'; c.fillRect(-w / 2 - s * 0.02, -hh * 0.42, w + s * 0.04, hh * 0.45);
    c.fillStyle = '#ffd21f'; c.fillRect(-w / 2 - s * 0.02, -hh * 0.42, w + s * 0.04, s * 0.04);
    c.restore();
  },
  vulkan: function (c, x, y, s) {
    var g = c.createLinearGradient(0, y - s, 0, y); g.addColorStop(0, '#8a3a1a'); g.addColorStop(1, '#4a1a0a');
    c.fillStyle = g; c.beginPath(); c.moveTo(x - s * 0.9, y); c.lineTo(x - s * 0.22, y - s); c.lineTo(x + s * 0.22, y - s); c.lineTo(x + s * 0.9, y); c.closePath(); c.fill();
    c.fillStyle = '#ff7b1f'; c.beginPath(); c.moveTo(x - s * 0.22, y - s); c.quadraticCurveTo(x - s * 0.2, y - s * 0.7, x - s * 0.1, y - s * 0.78); c.quadraticCurveTo(x, y - s * 0.6, x + s * 0.08, y - s * 0.82); c.quadraticCurveTo(x + s * 0.2, y - s * 0.72, x + s * 0.22, y - s); c.closePath(); c.fill();
    [[0, -1.2, 0.14], [-0.15, -1.38, 0.1], [0.18, -1.45, 0.12], [0.02, -1.6, 0.08]].forEach(function (p) { kreis(c, x + p[0] * s, y + p[1] * s, p[2] * s, 'rgba(255,240,200,.7)'); });
  },
  stern: function (c, x, y, s) { c.fillStyle = '#ffe680'; stern4(c, x, y - s * 0.5, s * 0.22); }
};

/* ───── welche Welt wie aussieht ───── */
var ART = {
  wiese:     { himmel: 'sonne', dinge: [['wolke'], ['gummi', 'lolli', 'blume'], ['lolli', 'blume', 'gummi']] },
  backstube: { himmel: 'sonne', dinge: [['wolke'], ['keks', 'cupcake'], ['cupcake', 'keks', 'lolli']] },
  schoko:    { himmel: 'sonne', fluss: '#6a3416', dinge: [['tanne'], ['schoko', 'gummi'], ['schoko', 'lolli', 'pilz']], tanne: '#5a8a2e' },
  eiscafe:   { himmel: 'flocken', dinge: [['tanne'], ['eis', 'gummi'], ['eis', 'eis', 'lolli']], tanne: '#3f8a8a' },
  lebkuchen: { himmel: 'nacht', dinge: [['tanne'], ['haus', 'tanne', 'stange'], ['haus', 'stange', 'tanne']], schnee: true },
  wolken:    { himmel: 'regenbogen', wolkenboden: true, dinge: [['ballon'], ['ballon', 'lolli'], ['ballon', 'gummi']] },
  kirmes:    { himmel: 'sonne', dinge: [['ballon'], ['zelt', 'ballon'], ['zelt', 'lolli', 'ballon']] },
  marmelade: { himmel: 'sonne', dinge: [['blume'], ['erdbeere', 'blume'], ['glas', 'erdbeere', 'blume']] },
  honig:     { himmel: 'sonne', dinge: [['tanne'], ['tanne', 'pilz'], ['waben', 'pilz', 'blume']], tanne: '#2f7a2e' },
  karamell:  { himmel: 'sonne', duenen: true, dinge: [['kaktus'], ['kaktus', 'gummi'], ['kaktus', 'gummi']] },
  pudding:   { himmel: 'sonne', meer: '#2fb6d8', dinge: [['palme'], ['palme', 'pudding'], ['pudding', 'palme']] },
  lakritz:   { himmel: 'hoehle', berge: true, dinge: [['kristall'], ['kristall'], ['kristall', 'kristall']] },
  brause:    { himmel: 'glut', dinge: [['vulkan'], ['kristall', 'gummi'], ['gummi', 'kristall']] },
  popcorn:   { himmel: 'kino', dinge: [['popcorn'], ['popcorn', 'lolli'], ['popcorn', 'ballon']] },
  torte:     { himmel: 'sonne', dinge: [['turm'], ['turm', 'cupcake'], ['cupcake', 'turm', 'lolli']] },
  sternen:   { himmel: 'nacht', planeten: true, dinge: [['stern'], ['kristall', 'stern'], ['lolli', 'kristall']] }
};
var BUNT = ['#ff3d5a', '#ff8a1f', '#ffd21f', '#3ccf5e', '#2f8dff', '#a35cff'];

function himmel(c, w, h, welt, A, r, E) {
  var g = c.createLinearGradient(0, 0, 0, h);
  if (A.himmel === 'nacht') { g.addColorStop(0, dunkel(welt.b, 0.45)); g.addColorStop(0.6, welt.b); g.addColorStop(1, welt.a); }
  else if (A.himmel === 'hoehle') { g.addColorStop(0, '#141526'); g.addColorStop(0.6, welt.b); g.addColorStop(1, welt.a); }
  else if (A.himmel === 'kino') { g.addColorStop(0, '#2a0810'); g.addColorStop(0.55, welt.b); g.addColorStop(1, dunkel(welt.b, 0.3)); }
  else if (A.himmel === 'glut') { g.addColorStop(0, '#3a0a00'); g.addColorStop(0.5, welt.b); g.addColorStop(1, welt.a); }
  else { g.addColorStop(0, mix('#6cc4ff', welt.c, 0.3)); g.addColorStop(0.45, mix('#cdeeff', welt.c, 0.45)); g.addColorStop(1, hell(welt.a, 0.25)); }
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  var k;
  if (A.himmel === 'sonne' || A.himmel === 'flocken' || A.himmel === 'regenbogen') {
    var sx = w * (0.78 + r() * 0.1), sy = h * 0.11, sr = E * 0.9;
    var gl = c.createRadialGradient(sx, sy, 0, sx, sy, sr * 4); gl.addColorStop(0, 'rgba(255,255,230,.85)'); gl.addColorStop(0.3, 'rgba(255,250,200,.35)'); gl.addColorStop(1, 'rgba(255,250,200,0)');
    c.fillStyle = gl; c.fillRect(0, 0, w, h * 0.6);
    if (A.himmel === 'sonne') { kreis(c, sx, sy, sr, '#fff3a0'); kreis(c, sx, sy, sr * 0.82, '#ffe45a'); }
    for (k = 0; k < 4; k++) DINGE.wolke(c, w * (0.08 + k * 0.27 + r() * 0.08), h * (0.14 + r() * 0.16), E * (1.4 + r() * 1.2));
  }
  if (A.himmel === 'regenbogen') {
    var rx = w * 0.3, ry = h * 0.62, rr = Math.max(w, h) * 0.55;
    c.globalAlpha = 0.45;
    BUNT.forEach(function (f, q) { c.strokeStyle = f; c.lineWidth = E * 0.35; c.beginPath(); c.arc(rx, ry, rr - q * E * 0.33, Math.PI, PI2); c.stroke(); });
    c.globalAlpha = 1;
  }
  if (A.himmel === 'nacht' || A.himmel === 'hoehle' || A.himmel === 'kino' || A.himmel === 'glut') {
    for (k = 0; k < 70; k++) { c.fillStyle = 'rgba(255,255,255,' + (0.25 + r() * 0.6) + ')'; var px = r() * w, py = r() * h * 0.6, pr = E * (0.02 + r() * 0.05); if (r() < 0.2) stern4(c, px, py, pr * 3); else { c.beginPath(); c.arc(px, py, pr, 0, PI2); c.fill(); } }
  }
  if (A.himmel === 'nacht') {
    var mx = w * 0.8, my = h * 0.12, mr = E * 0.9;
    var gm = c.createRadialGradient(mx, my, 0, mx, my, mr * 3.5); gm.addColorStop(0, 'rgba(255,250,220,.4)'); gm.addColorStop(1, 'rgba(255,250,220,0)');
    c.fillStyle = gm; c.fillRect(0, 0, w, h * 0.5);
    kreis(c, mx, my, mr, '#fff6cf'); kreis(c, mx + mr * 0.4, my - mr * 0.2, mr * 0.85, dunkel(welt.b, 0.35));
  }
  if (A.planeten) { kugel(c, w * 0.15, h * 0.2, E * 0.7, '#ff8ac0'); c.strokeStyle = 'rgba(255,230,160,.8)'; c.lineWidth = E * 0.08; c.beginPath(); c.ellipse(w * 0.15, h * 0.2, E * 1.15, E * 0.3, -0.3, 0, PI2); c.stroke(); kugel(c, w * 0.62, h * 0.08, E * 0.35, '#7fd0ff'); }
  if (A.himmel === 'kino') {
    for (var s2 = 0; s2 < 2; s2++) {
      var x0 = s2 ? w : 0, d = s2 ? -1 : 1;
      var gv = c.createLinearGradient(x0, 0, x0 + d * w * 0.16, 0); gv.addColorStop(0, '#a0102a'); gv.addColorStop(1, '#5a0816');
      c.fillStyle = gv; c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + d * w * 0.2, 0); c.quadraticCurveTo(x0 + d * w * 0.08, h * 0.4, x0 + d * w * 0.12, h); c.lineTo(x0, h); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = E * 0.1;
      for (k = 1; k < 4; k++) { c.beginPath(); c.moveTo(x0 + d * w * 0.05 * k, 0); c.quadraticCurveTo(x0 + d * w * 0.02 * k, h * 0.4, x0 + d * w * 0.03 * k, h); c.stroke(); }
    }
    c.fillStyle = '#7a0f20'; c.fillRect(0, 0, w, E * 0.6);
    for (k = 0; k < w / (E * 0.6); k++) kreis(c, k * E * 0.6 + E * 0.3, E * 0.6, E * 0.3, '#7a0f20');
  }
  if (A.himmel === 'flocken') for (k = 0; k < 60; k++) kreis(c, r() * w, r() * h, E * (0.03 + r() * 0.06), 'rgba(255,255,255,.8)');
  if (A.himmel === 'glut') for (k = 0; k < 40; k++) kreis(c, r() * w, r() * h * 0.7, E * (0.02 + r() * 0.05), 'rgba(255,' + (120 + (r() * 100) | 0) + ',40,.7)');
}

function huegel(c, w, h, y0, amp, farbe, rand, r, wellen) {
  var p1 = r() * 6, p2 = r() * 6, f1 = (wellen || 1.2) * PI2 / w, f2 = f1 * 2.6;
  function hy(x) { return y0 + Math.sin(x * f1 + p1) * amp + Math.sin(x * f2 + p2) * amp * 0.35; }
  c.beginPath(); c.moveTo(0, h);
  for (var x = 0; x <= w + 10; x += 10) c.lineTo(x, hy(x));
  c.lineTo(w, h); c.closePath();
  var g = c.createLinearGradient(0, y0 - amp, 0, h); g.addColorStop(0, rand); g.addColorStop(0.25, farbe); g.addColorStop(1, dunkel(farbe, 0.25));
  c.fillStyle = g; c.fill();
  c.beginPath(); for (x = 0; x <= w + 10; x += 10) { if (!x) c.moveTo(x, hy(x) + 3); else c.lineTo(x, hy(x) + 3); }
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = Math.max(2, amp * 0.12); c.stroke();
  return hy;
}

/* die ganze Landschaft auf eine Leinwand malen */
function maleKulisse(cv, welt, nr) {
  var c = cv.getContext('2d'), w = cv.width, h = cv.height, A = ART[welt.id] || ART.wiese;
  var r = zufallAus(nr * 7919 + 17), E = Math.min(w / 9, h / 11);
  var P = { bunt: BUNT, tanne: A.tanne }, hoch = h > w * 1.25;
  c.save();
  himmel(c, w, h, welt, A, r, E);
  /* drei Hügel-Reihen hintereinander, auf jeder stehen Dinge */
  var reihen = [
    { y: h * 0.6, amp: E * 0.7, farbe: mix(welt.a, welt.c, 0.35), n: Math.max(3, Math.round(w / (E * 2.6))), gr: 0.85 },
    { y: h * 0.74, amp: E * 0.55, farbe: welt.a, n: Math.max(3, Math.round(w / (E * 3.2))), gr: 1.2 },
    { y: h * 0.87, amp: E * 0.45, farbe: mix(welt.a, welt.b, 0.45), n: Math.max(2, Math.round(w / (E * 3.8))), gr: 1.6 }
  ];
  if (A.himmel === 'hoehle' || A.himmel === 'glut' || A.berge) {
    /* Berge im Hintergrund */
    c.fillStyle = mix(welt.b, welt.a, 0.25);
    c.beginPath(); c.moveTo(0, h * 0.7);
    for (var q = 0; q <= 6; q++) { c.lineTo(w * (q / 6 - 0.08), h * (0.38 + r() * 0.12)); c.lineTo(w * (q / 6 + 0.04), h * 0.62); }
    c.lineTo(w, h * 0.7); c.lineTo(w, h); c.lineTo(0, h); c.closePath(); c.fill();
  }
  if (A.dinge[0][0] === 'vulkan') DINGE.vulkan(c, w * 0.5, h * 0.64, E * 3.2);
  reihen.forEach(function (R, k) {
    var farbe = R.farbe, rand = hell(R.farbe, 0.3);
    if (A.wolkenboden) { farbe = mix('#ffffff', welt.a, 0.18 + k * 0.12); rand = '#ffffff'; }
    if (A.schnee) rand = '#ffffff';
    if (A.duenen) { farbe = mix('#f0c27a', welt.b, k * 0.18); rand = hell(farbe, 0.4); }
    var hy = huegel(c, w, h, R.y, R.amp, farbe, rand, r, A.duenen ? 0.8 : 1.2);
    if (A.wolkenboden) for (var b = 0; b < R.n * 2; b++) DINGE.wolke(c, (b + r()) * w / (R.n * 2), R.y + R.amp * 0.6, E * (1.2 + k * 0.4));
    if (k === 0 && A.fluss) {
      c.fillStyle = A.fluss; c.beginPath(); c.moveTo(-10, h * 0.78);
      c.bezierCurveTo(w * 0.3, h * 0.7, w * 0.6, h * 0.86, w + 10, h * 0.76); c.lineTo(w + 10, h * 0.84); c.bezierCurveTo(w * 0.6, h * 0.94, w * 0.3, h * 0.78, -10, h * 0.86); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = E * 0.08; c.stroke();
    }
    if (k === 0 && A.meer) {
      var gm = c.createLinearGradient(0, h * 0.62, 0, h * 0.8); gm.addColorStop(0, hell(A.meer, 0.3)); gm.addColorStop(1, A.meer);
      c.fillStyle = gm; c.fillRect(0, h * 0.64, w, h * 0.2);
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = E * 0.06;
      for (var wv = 0; wv < 12; wv++) { var wx = r() * w, wy = h * (0.66 + r() * 0.12); c.beginPath(); c.arc(wx, wy, E * 0.25, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    }
    var liste = A.dinge[k] || A.dinge[1];
    for (var i = 0; i < R.n; i++) {
      var x = (i + 0.5 + (r() - 0.5) * 0.7) * w / R.n, art = liste[(i + k) % liste.length], s = E * R.gr * (0.8 + r() * 0.4);
      if (art === 'vulkan') continue;
      /* hochkant steht das Spielfeld in der Mitte – dahinter nichts hinstellen, sonst gucken nur Stiele heraus */
      if (hoch && x > w * 0.2 && x < w * 0.8 && (k < 2 || /lolli|stange|palme|tanne|turm|ballon|kaktus|eis/.test(art))) continue;
      var y = hy(x) + R.amp * 0.25 + (art === 'wolke' || art === 'ballon' || art === 'stern' ? -R.amp * 2 - r() * E * 2 : 0);
      c.save(); c.globalAlpha = k === 0 ? 0.75 : 1;
      /* weicher Schatten am Fuß */
      if (art !== 'wolke' && art !== 'stern' && art !== 'ballon') { c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.ellipse(x, y, s * 0.38, s * 0.07, 0, 0, PI2); c.fill(); }
      DINGE[art](c, x, y, s, P, r);
      c.restore();
    }
  });
  /* Glitzer-Punkte (Bokeh) */
  for (var k2 = 0; k2 < 18; k2++) { var bx = r() * w, by = r() * h, br = E * (0.15 + r() * 0.35); var gb = c.createRadialGradient(bx, by, 0, bx, by, br); gb.addColorStop(0, 'rgba(255,255,255,.35)'); gb.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gb; c.beginPath(); c.arc(bx, by, br, 0, PI2); c.fill(); }
  c.restore();
}

/* Landschaft für einen Abschnitt der Karte (hoch und schmal): Hügel-Terrassen übereinander, Dinge am Rand.
   q = Bildpunkte je CSS-Pixel */
function maleKarte(cv, welt, nr, q) {
  var c = cv.getContext('2d'), w = cv.width, h = cv.height, A = ART[welt.id] || ART.wiese, r = zufallAus(nr * 104729 + 3), E = 54 * q;
  var nacht = /nacht|hoehle|kino|glut/.test(A.himmel), k;
  var g = c.createLinearGradient(0, 0, 0, h);
  if (nacht) { g.addColorStop(0, dunkel(welt.b, 0.4)); g.addColorStop(1, mix(welt.b, welt.a, 0.3)); }
  else { g.addColorStop(0, mix('#7fcbff', welt.c, 0.45)); g.addColorStop(Math.min(0.2, 500 * q / h), welt.c); g.addColorStop(1, mix(welt.a, welt.b, 0.25)); }
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  if (nacht) for (k = 0; k < h / (14 * q); k++) { c.fillStyle = 'rgba(255,255,255,' + (0.25 + r() * 0.6) + ')'; var px = r() * w, py = r() * h, pr = q * (0.8 + r() * 1.6); if (r() < 0.18) stern4(c, px, py, pr * 3); else { c.beginPath(); c.arc(px, py, pr, 0, PI2); c.fill(); } }
  else for (k = 0; k < 3 + h / (500 * q); k++) DINGE.wolke(c, r() * w, 60 * q + r() * Math.min(h * 0.3, 260 * q), E * (1.3 + r()));
  if (A.himmel === 'regenbogen') { c.globalAlpha = 0.4; BUNT.forEach(function (f, q2) { c.strokeStyle = f; c.lineWidth = E * 0.3; c.beginPath(); c.arc(w * 0.5, 420 * q, w * 0.55 - q2 * E * 0.3, Math.PI, PI2); c.stroke(); }); c.globalAlpha = 1; }
  if (A.planeten) { kugel(c, w * 0.85, 120 * q, E * 0.8, '#ff8ac0'); kugel(c, w * 0.12, 300 * q, E * 0.4, '#7fd0ff'); }
  var P = { bunt: BUNT, tanne: A.tanne }, liste = A.dinge[1].concat(A.dinge[2]).filter(function (a) { return a !== 'vulkan'; });
  var schmal = w / q < 600, spalten = schmal ? [0.05, 0.95] : [0.05, 0.15, 0.85, 0.95], band = 0;
  for (var y = 300 * q; y < h + 120 * q; y += 300 * q, band++) {
    var farbe = mix(welt.a, welt.b, [0.04, 0.2, 0.1][band % 3]), rand = hell(farbe, 0.3);
    if (A.wolkenboden) { farbe = mix('#ffffff', welt.a, 0.18 + (band % 2) * 0.12); rand = '#ffffff'; }
    if (A.schnee) rand = '#ffffff';
    if (A.duenen) { farbe = mix('#f0c27a', welt.b, (band % 3) * 0.12); rand = hell(farbe, 0.4); }
    if (nacht) { farbe = mix(welt.b, welt.a, 0.2 + (band % 3) * 0.1); rand = hell(farbe, 0.2); }
    var hy = huegel(c, w, h, y, 26 * q, farbe, rand, r, w / q < 600 ? 1 : 1.6);
    /* schwebende Lichtpunkte über der Terrasse (statt bunter Streusel – edler) */
    for (var st = 0; st < w / (70 * q); st++) {
      var sx = r() * w, sy = hy(sx) + (20 + r() * 240) * q, sr = (4 + r() * 9) * q;
      var gl = c.createRadialGradient(sx, sy, 0, sx, sy, sr); gl.addColorStop(0, 'rgba(255,246,214,.55)'); gl.addColorStop(0.35, 'rgba(255,230,170,.22)'); gl.addColorStop(1, 'rgba(255,230,170,0)');
      c.save(); c.fillStyle = gl; c.beginPath(); c.arc(sx, sy, sr, 0, PI2); c.fill(); c.restore();
    }
    spalten.forEach(function (fx, s2) {
      if (r() < 0.2) return;
      var x = w * (fx + (r() - 0.5) * 0.04), art = liste[(band * 2 + s2) % liste.length], s = E * (1 + r() * 0.5);
      var fliegt = art === 'wolke' || art === 'ballon' || art === 'stern', yy = hy(x) + 8 * q - (fliegt ? 70 * q : 0);
      if (!fliegt) { c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.ellipse(x, yy, s * 0.38, s * 0.07, 0, 0, PI2); c.fill(); }
      c.save(); DINGE[art](c, x, yy, s, P, r); c.restore();
    });
  }
}

NT.kulisse = { male: maleKulisse, maleKarte: maleKarte, mix: mix, hell: hell, dunkel: dunkel, ART: ART };
})();
/* Naschwerk – Töne und Musik, alles live erzeugt (keine Tondateien).
   Plopp-Töne steigen mit jeder Kaskade, Sonderteile haben eigene Klänge, dazu eine leise Spieluhr-Musik je Welt. */
(function () {
'use strict';
var NT = window.NaschTeile = window.NaschTeile || {};

/* Tonleiter (Dur-Pentatonik) – klingt immer freundlich */
var PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
function hz(halb) { return 440 * Math.pow(2, (halb - 9) / 12) * 0.5; }   /* 0 = C4 */

function Klang() {
  var A = null, haupt = null, hall = null, rausch = null, zerr = null, saal = null, aus = null, saalMenge = 0, T = { an: true, musikAn: true };
  /* Ausgang eines Tons: normal in die Hauptleitung (oder nach links/rechts verschoben), bei Explosionen zusätzlich in den Saal-Hall */
  function nach(g, ziel) {
    g.connect(ziel || aus || haupt);
    if (saalMenge && saal) { var s = A.createGain(); s.gain.value = saalMenge; g.connect(s); s.connect(saal); }
  }
  function ctx() {
    if (A) return A;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    try { A = new AC(); } catch (e) { return null; }
    /* Begrenzer am Ausgang: große Knalle dürfen richtig laut werden, ohne zu kratzen (und die Musik duckt sich kurz weg) */
    var komp = A.createDynamicsCompressor();
    komp.threshold.value = -16; komp.knee.value = 12; komp.ratio.value = 5; komp.attack.value = 0.004; komp.release.value = 0.22;
    haupt = A.createGain(); haupt.gain.value = 0.62; haupt.connect(komp); komp.connect(A.destination);
    /* Zerr-Weg für Explosionen: gibt dem Wumms Biss */
    zerr = A.createWaveShaper(); var kv = new Float32Array(1024);
    for (var q = 0; q < 1024; q++) { var x = q * 2 / 1024 - 1; kv[q] = (1 + 6) * x / (1 + 6 * Math.abs(x)); }
    zerr.curve = kv; zerr.oversample = '2x'; var zg = A.createGain(); zg.gain.value = 0.5; zerr.connect(zg); zg.connect(haupt);
    /* kleiner Raumklang (zwei Echos), macht die Plopps weicher */
    hall = A.createGain(); hall.gain.value = 0.18;
    var d1 = A.createDelay(); d1.delayTime.value = 0.09; var d2 = A.createDelay(); d2.delayTime.value = 0.17;
    var fb = A.createGain(); fb.gain.value = 0.3; var lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    hall.connect(d1); d1.connect(lp); lp.connect(haupt); d1.connect(d2); d2.connect(fb); fb.connect(d1);
    /* großer Saal-Hall (1,8 s Nachhall, links und rechts verschieden): damit Explosionen „im Raum“ nachdröhnen */
    try {
      saal = A.createConvolver();
      var sr = A.sampleRate, ln = Math.floor(sr * 1.8), ir = A.createBuffer(2, ln, sr);
      for (var ch = 0; ch < 2; ch++) { var di = ir.getChannelData(ch); for (var j = 0; j < ln; j++) { var tt = j / sr; di[j] = (Math.random() * 2 - 1) * Math.exp(-tt * 3.2) * (tt < 0.015 ? tt / 0.015 : 1); } }
      saal.buffer = ir;
      var slp = A.createBiquadFilter(); slp.type = 'lowpass'; slp.frequency.value = 3600;
      var sg = A.createGain(); sg.gain.value = 0.5; saal.connect(slp); slp.connect(sg); sg.connect(haupt);
    } catch (e) { saal = null; }
    var n = A.sampleRate, b = A.createBuffer(1, n, A.sampleRate), dd = b.getChannelData(0);
    for (var i = 0; i < n; i++) dd[i] = Math.random() * 2 - 1;
    rausch = b;
    return A;
  }
  T.entsperren = function () { var a = ctx(); if (a && a.state === 'suspended') try { a.resume(); } catch (e) {} };
  function ton(freq, t0, dauer, art, laut, ziel, gleit) {
    var a = A, o = a.createOscillator(), g = a.createGain();
    o.type = art || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (gleit) o.frequency.exponentialRampToValueAtTime(Math.max(20, gleit), t0 + dauer);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut || 0.2, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
    o.connect(g); nach(g, ziel); if (!ziel) g.connect(hall);
    o.start(t0); o.stop(t0 + dauer + 0.05);
  }
  function geraeusch(t0, dauer, filterArt, f0, f1, laut, q, ziel) {
    var a = A, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = rausch; f.type = filterArt || 'bandpass'; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t0); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t0 + dauer);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut || 0.2, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
    s.connect(f); f.connect(g); nach(g, ziel);
    s.start(t0, Math.random() * 0.5); s.stop(t0 + dauer + 0.05);
  }
  /* tiefer Wumms: Sinus, der schnell nach unten fällt – sauber plus angezerrt */
  function wumms(t0, f0, f1, dauer, laut) {
    var o = A.createOscillator(), g = A.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dauer * 0.5);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(laut * 0.45, t0 + dauer * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
    o.connect(g); nach(g); g.connect(zerr);
    o.start(t0); o.stop(t0 + dauer + 0.05);
  }
  /* anschwellender Ton (Aufladen) */
  function schwell(t0, f0, f1, dauer, laut, art) {
    var o = A.createOscillator(), g = A.createGain(); o.type = art || 'sine';
    o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dauer);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut, t0 + dauer * 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer + 0.07);
    o.connect(g); nach(g); g.connect(hall);
    o.start(t0); o.stop(t0 + dauer + 0.12);
  }
  /* Splitter, die nach einem Knall herumprasseln */
  function prasseln(t0, n, laut) { for (var i = 0; i < n; i++) geraeusch(t0 + 0.06 + Math.random() * 0.34, 0.03 + Math.random() * 0.03, 'bandpass', 1600 + Math.random() * 4200, 0, laut * (0.5 + Math.random() * 0.5), 5); }
  /* Bonbon-Knuspern: viele kurze, harte Knackser wie zerspringendes Zuckerglas, dazu feines Klirren */
  function knusper(t0, n, laut, breite) {
    for (var i = 0; i < n; i++) {
      var ti = t0 + Math.random() * (breite || 0.18);
      geraeusch(ti, 0.018 + Math.random() * 0.03, 'bandpass', 900 + Math.random() * 2800, 0, laut * (0.5 + Math.random() * 0.5), 1.6, Math.random() < 0.4 ? zerr : null);
      if (Math.random() < 0.3) ton(2600 + Math.random() * 3200, ti, 0.05, 'sine', laut * 0.22, null, 1300);
    }
  }
  /* Anlauf: Rauschen und Brummen steigen an – Spannung kurz vor dem großen Knall */
  function anlauf(t0, dauer, laut) {
    var s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain();
    s.buffer = rausch; s.loop = true; f.type = 'bandpass'; f.Q.value = 2.2;
    f.frequency.setValueAtTime(260, t0); f.frequency.exponentialRampToValueAtTime(7500, t0 + dauer);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut, t0 + dauer * 0.95); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer + 0.04);
    s.connect(f); f.connect(g); nach(g);
    s.start(t0); s.stop(t0 + dauer + 0.08);
    schwell(t0, 60, 380, dauer, laut * 0.7, 'sawtooth');
  }
  /* Glitzer-Nachklang: helle Glöckchen rieseln nach dem Knall */
  function glitzer(t0, n, laut) { for (var i = 0; i < n; i++) ton(hz(36 + PENTA[(Math.random() * 8) | 0]), t0 + i * 0.045 + Math.random() * 0.03, 0.4, 'sine', laut * (1 - i / (n + 2))); }
  /* Tiefbass, der im Bauch drückt (am Handy-Lautsprecher kaum, mit Kopfhörer deutlich) */
  function tiefbass(t0, dauer, laut) {
    var o = A.createOscillator(), g = A.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(64, t0); o.frequency.exponentialRampToValueAtTime(30, t0 + dauer);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
    o.connect(g); g.connect(haupt); o.start(t0); o.stop(t0 + dauer + 0.05);
  }
  var zuletzt = {};
  T.spiele = function (was, o) {
    if (!T.an) return;
    var a = ctx(); if (!a) return;
    if (a.state === 'suspended') try { a.resume(); } catch (e) {}
    var t = a.currentTime + 0.01; o = o || {};
    /* nicht 20 gleiche Töne auf einmal */
    if (zuletzt[was] && t - zuletzt[was] < 0.035 && was !== 'stern') return;
    zuletzt[was] = t;
    /* links/rechts: Knalle kommen von dort, wo sie auf dem Feld passieren */
    if (o.pan && a.createStereoPanner) { var pn = a.createStereoPanner(); pn.pan.value = Math.max(-0.7, Math.min(0.7, o.pan)); pn.connect(haupt); aus = pn; }
    try { spieleJetzt(was, o, t); } finally { aus = null; saalMenge = 0; }
  };
  function spieleJetzt(was, o, t) {
    var k = Math.max(0, Math.min(9, (o.k || 1) - 1));
    switch (was) {
      case 'tausch': geraeusch(t, 0.09, 'bandpass', 900, 2200, 0.07, 2); break;
      case 'falsch': ton(220, t, 0.12, 'triangle', 0.12, null, 160); ton(200, t + 0.11, 0.14, 'triangle', 0.1, null, 150); break;
      case 'plopp': {
        var f = hz(12 + PENTA[Math.min(PENTA.length - 1, k + 2)]);
        ton(f * 1.5, t, 0.11, 'sine', 0.2, null, f * 0.9); ton(f * 3, t, 0.05, 'sine', 0.05);
        geraeusch(t, 0.03, 'highpass', 3000, 0, 0.05, 0.7); knusper(t, 2 + Math.min(4, k), 0.045, 0.05);
        break;
      }
      case 'neu': geraeusch(t, 0.17, 'bandpass', 3200, 500, 0.12, 2); ton(hz(24), t + 0.12, 0.15, 'sine', 0.14); ton(hz(28), t + 0.17, 0.15, 'sine', 0.13); ton(hz(31), t + 0.22, 0.3, 'sine', 0.13); break;
      case 'streifen': geraeusch(t, 0.32, 'bandpass', 600, 5000, 0.2, 3); ton(300, t, 0.28, 'sawtooth', 0.05, null, 1400); break;
      case 'laser':
        saalMenge = 0.35; tiefbass(t, 0.35, 0.4); knusper(t + 0.05, 6, 0.07, 0.35);
        wumms(t, 130, 55, 0.22, 0.5);
        ton(2300, t, 0.34, 'sawtooth', 0.075, null, 130); ton(1150, t, 0.3, 'square', 0.035, null, 80);
        geraeusch(t, 0.44, 'bandpass', 5200, 600, 0.32, 2.5); geraeusch(t, 0.12, 'highpass', 5000, 0, 0.16, 0.7);
        break;
      case 'knall':
        saalMenge = 0.45; tiefbass(t, 0.6, 0.55); knusper(t + 0.01, 12, 0.17, 0.22); glitzer(t + 0.28, 5, 0.035);
        wumms(t, 185, 36, 0.62, 0.95);
        geraeusch(t, 0.5, 'lowpass', 5200, 150, 0.55, 0.7, zerr); geraeusch(t, 0.09, 'highpass', 1800, 0, 0.36, 0.8);
        geraeusch(t + 0.04, 0.95, 'lowpass', 280, 80, 0.32, 0.7); prasseln(t, 8, 0.1);
        break;
      case 'knallGross':
        saalMenge = 0.55; tiefbass(t, 1.0, 0.75); knusper(t, 20, 0.2, 0.32); glitzer(t + 0.38, 8, 0.045);
        wumms(t, 210, 30, 0.85, 1); wumms(t + 0.13, 160, 28, 0.75, 0.85);
        geraeusch(t, 0.75, 'lowpass', 6500, 130, 0.65, 0.7, zerr); geraeusch(t + 0.13, 0.6, 'lowpass', 4200, 110, 0.45, 0.7, zerr);
        geraeusch(t, 0.1, 'highpass', 1600, 0, 0.4, 0.8); geraeusch(t + 0.05, 1.5, 'lowpass', 300, 60, 0.4, 0.7); prasseln(t, 14, 0.12);
        break;
      case 'aufladen':
        anlauf(t, 0.34, 0.16);
        schwell(t, 180, 1500, 0.32, 0.12, 'sine'); schwell(t, 90, 760, 0.32, 0.045, 'sawtooth');
        geraeusch(t, 0.34, 'bandpass', 400, 6000, 0.12, 4);
        break;
      case 'zap': {
        var nz = o.nr || 0;
        saalMenge = 0.15; ton(1900 + (nz % 5) * 220, t, 0.07, 'square', 0.035, null, 280); knusper(t, 2, 0.06, 0.03); geraeusch(t, 0.06, 'highpass', 4200, 0, 0.13, 0.8);
        ton(hz(24 + PENTA[nz % 8]), t, 0.2, 'sine', 0.06);
        break;
      }
      case 'sturm':
        saalMenge = 0.6; tiefbass(t, 1.5, 0.85); knusper(t, 26, 0.2, 0.55); glitzer(t + 0.45, 12, 0.05);
        wumms(t, 220, 26, 1.1, 1); wumms(t + 0.16, 170, 26, 0.9, 0.85);
        geraeusch(t, 1.0, 'lowpass', 7000, 120, 0.6, 0.7, zerr); geraeusch(t + 0.05, 1.8, 'lowpass', 320, 50, 0.45, 0.7); prasseln(t, 18, 0.12);
        for (var ms2 = 0; ms2 < 11; ms2++) ton(hz(12 + PENTA[ms2]), t + 0.1 + ms2 * 0.05, 0.6, 'triangle', 0.09);
        geraeusch(t + 0.1, 1.2, 'highpass', 6000, 0, 0.07, 0.5);
        break;
      case 'bunt': saalMenge = 0.3; schwell(t, 300, 2400, 0.16, 0.08, 'sine'); wumms(t, 100, 40, 0.4, 0.4); for (var j = 0; j < 7; j++) ton(hz(12 + PENTA[j + 2]), t + 0.1 + j * 0.045, 0.3, 'sine', 0.1); geraeusch(t, 0.6, 'highpass', 5000, 0, 0.07, 0.5); break;
      case 'alles': for (var m = 0; m < 10; m++) ton(hz(PENTA[m]), t + m * 0.04, 0.5, 'triangle', 0.1); ton(80, t, 0.6, 'sine', 0.4, null, 30); geraeusch(t, 0.8, 'lowpass', 3000, 150, 0.3, 0.6); break;
      case 'summ': {
        var o1 = A.createOscillator(), g1 = A.createGain(), lfo = A.createOscillator(), lg = A.createGain();
        o1.type = 'sawtooth'; o1.frequency.value = 210; lfo.frequency.value = 28; lg.gain.value = 18;
        lfo.connect(lg); lg.connect(o1.frequency);
        var bp = A.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 1.2;
        g1.gain.setValueAtTime(0.0001, t); g1.gain.exponentialRampToValueAtTime(0.09, t + 0.05); g1.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
        o1.connect(bp); bp.connect(g1); g1.connect(haupt);
        o1.start(t); lfo.start(t); o1.stop(t + 0.55); lfo.stop(t + 0.55);
        break;
      }
      case 'kandis': geraeusch(t, 0.08, 'highpass', 2500, 0, 0.18, 0.7); ton(1800, t, 0.06, 'square', 0.03, null, 900); break;
      case 'karamell': ton(260, t, 0.16, 'sine', 0.16, null, 120); geraeusch(t, 0.12, 'lowpass', 900, 300, 0.12); break;
      case 'watte': geraeusch(t, 0.22, 'lowpass', 1800, 400, 0.14, 0.5); break;
      case 'sirup': ton(520, t, 0.09, 'sine', 0.08, null, 260); break;
      case 'paeckchen': ton(hz(24), t, 0.18, 'triangle', 0.15); ton(hz(31), t + 0.1, 0.3, 'triangle', 0.15); ton(hz(36), t + 0.2, 0.4, 'sine', 0.1); break;
      case 'mischen': geraeusch(t, 0.5, 'bandpass', 400, 3000, 0.12, 1.5); break;
      case 'loeffel': ton(1200, t, 0.08, 'sine', 0.1, null, 1600); geraeusch(t + 0.05, 0.12, 'highpass', 2000, 0, 0.1); break;
      case 'lob': { var b = hz(12 + (o.stufe || 0) * 2); [0, 4, 7, 12].forEach(function (s2, q) { ton(b * Math.pow(2, s2 / 12), t + q * 0.07, 0.35, 'triangle', 0.1); }); break; }
      case 'stern': ton(hz(24 + (o.nr || 0) * 5), t, 0.5, 'sine', 0.18); ton(hz(36 + (o.nr || 0) * 5), t, 0.3, 'sine', 0.05); break;
      case 'sieg': [0, 4, 7, 12, 16, 19, 24].forEach(function (s3, q) { ton(hz(12 + s3), t + q * 0.09, 0.4, 'triangle', 0.14); }); ton(hz(0), t, 0.9, 'sine', 0.2); break;
      case 'verloren': [7, 4, 0, -5].forEach(function (s4, q) { ton(hz(12 + s4), t + q * 0.16, 0.35, 'triangle', 0.12); }); break;
      case 'muenze': ton(hz(31), t, 0.08, 'square', 0.04); ton(hz(36), t + 0.06, 0.18, 'square', 0.04); break;
      case 'klick': ton(800, t, 0.04, 'sine', 0.06); break;
      case 'fest': ton(hz(12 + PENTA[(o.nr || 0) % PENTA.length]), t, 0.18, 'sine', 0.1); break;
      /* Konditorei: drei Holz-Klopfer, dann ein helles Glitzern nach oben */
      case 'bauen':
        for (var kq = 0; kq < 3; kq++) { geraeusch(t + kq * 0.13, 0.06, 'bandpass', 700, 1200, 0.22, 4); ton(170, t + kq * 0.13, 0.07, 'sine', 0.16, null, 90); }
        [0, 4, 7, 12, 16].forEach(function (s5, q) { ton(hz(24 + s5), t + 0.42 + q * 0.06, 0.45, 'sine', 0.09); });
        geraeusch(t + 0.42, 0.6, 'highpass', 6000, 0, 0.04, 0.6); break;
    }
  }

  /* ───────── Spieluhr-Musik: Akkorde + Melodie aus der Pentatonik, je Welt eine eigene Tonart ───────── */
  var musik = null;
  var FOLGEN = [[0, 7, 9, 5], [0, 5, 7, 7], [9, 5, 0, 7], [0, 9, 5, 7]];
  T.musikStart = function (welt) {
    T.musikStop();
    if (!T.an || !T.musikAn) return;
    var a = ctx(); if (!a) return;
    var bus = a.createGain(); bus.gain.value = 0; bus.connect(haupt);
    bus.gain.setValueAtTime(0, a.currentTime); bus.gain.linearRampToValueAtTime(0.32, a.currentTime + 1.5);
    var tonart = [0, 5, 2, 7, 3, 9, 4, 10][welt % 8] - 2, folge = FOLGEN[welt % FOLGEN.length], tempo = 0.27 - (welt % 3) * 0.015;
    var s = (welt + 1) * 977, takt = 0, schritt = 0, naechste = a.currentTime + 0.2;
    function zz() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    var melodie = [];
    for (var i = 0; i < 64; i++) melodie.push(zz() < 0.32 ? null : PENTA[Math.floor(zz() * 7)]);
    function plane() {
      if (!musik) return;
      while (naechste < a.currentTime + 0.35) {
        var akk = folge[Math.floor(schritt / 8) % 4];
        if (schritt % 8 === 0) { ton(hz(tonart + akk - 12), naechste, tempo * 7, 'triangle', 0.16, bus); ton(hz(tonart + akk - 5), naechste, tempo * 6, 'sine', 0.05, bus); }
        if (schritt % 4 === 2) ton(hz(tonart + akk + 4 - 12), naechste, tempo * 2.5, 'sine', 0.06, bus);
        var m = melodie[schritt % 64];
        if (m !== null) { var f = hz(tonart + 12 + m); ton(f, naechste, tempo * 2.2, 'sine', 0.09, bus); ton(f * 2, naechste, tempo * 0.8, 'sine', 0.018, bus); }
        naechste += tempo; schritt++;
      }
    }
    musik = { bus: bus, uhr: setInterval(plane, 110) };
    plane();
  };
  T.musikStop = function () {
    if (!musik) return;
    var m = musik; musik = null; clearInterval(m.uhr);
    try { m.bus.gain.cancelScheduledValues(A.currentTime); m.bus.gain.setValueAtTime(m.bus.gain.value, A.currentTime); m.bus.gain.linearRampToValueAtTime(0, A.currentTime + 0.4); } catch (e) {}
    setTimeout(function () { try { m.bus.disconnect(); } catch (e) {} }, 600);
  };
  T.musikLaeuft = function () { return !!musik; };
  T.pause = function () { if (A && A.state === 'running') try { A.suspend(); } catch (e) {} };
  T.weiter = function () { if (A && A.state === 'suspended') try { A.resume(); } catch (e) {} };
  return T;
}
NT.Klang = Klang;
})();
/* Naschwerk – Aussehen (eine Stil-Datei für Spielfeld, Karte, Seiten und Fenster) */
(function () {
'use strict';
var NT = window.NaschTeile = window.NaschTeile || {};
var SCHRIFT = 'ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif';
var TITEL = '"SpielSchrift",' + SCHRIFT;
var EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';

var CSS = '' +
'.nw-wurzel{position:absolute;inset:0;overflow:hidden;font-family:' + SCHRIFT + ';font-size:16px;line-height:1.25;color:#fff;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;' +
  'background:radial-gradient(130% 90% at 50% 20%,var(--wc,#ffe7f4) 0%,var(--wa,#f6a8d8) 38%,var(--wb,#8e3f8c) 100%);--wa:#f6a8d8;--wb:#8e3f8c;--wc:#fff0fb}' +
'.nw-wurzel *{box-sizing:border-box}' +
':where(.nw-wurzel) button{font:inherit;color:inherit;border:0;margin:0;padding:0;background:none;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
'.nw-hg{position:absolute;inset:0;pointer-events:none;z-index:0}' +
'.nw-hg canvas{position:absolute;inset:0;width:100%;height:100%;display:block;transition:opacity .5s}' +
'.nw-deko{position:absolute;inset:0;pointer-events:none;overflow:hidden}' +
'.nw-deko i{position:absolute;font-style:normal;font-family:' + EMO + ';opacity:.22;line-height:1}' +
'.nw-emo{font-family:' + EMO + ';font-style:normal}' +
'.nw-sym{display:inline-block;object-fit:contain;vertical-align:middle;pointer-events:none;-webkit-user-drag:none}' +
'.nw-wurzel .nw-sym-em{width:1.3em!important;height:1.3em!important;vertical-align:-.28em;margin:-.1em 0;filter:drop-shadow(0 2px 2px rgba(0,0,0,.35))}' +
'.nw-wurzel .nw-hilf .nw-sym-em{width:38px!important;height:38px!important;margin:-4px 0 -2px}' +
'.nw-wurzel .nw-sterne-gross .nw-sym-em{width:1.12em!important;height:1.12em!important}' +
'.nw-wurzel .nw-truhe .nw-sym-em{width:44px!important;height:44px!important}' +
'.nw-wurzel .nw-pille .nw-sym-em{width:24px!important;height:24px!important}' +
'.nw-play{display:inline-flex;width:.8em;height:.8em;vertical-align:-.04em}.nw-play svg{width:100%;height:100%}' +
'.nw-titel{font-family:' + TITEL + ';font-weight:400;letter-spacing:.02em}' +

/* ───── große Knöpfe ───── */
'.nw-wurzel .nw-k{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:52px;padding:8px 18px;border-radius:20px;font-family:' + TITEL + ';font-size:21px;letter-spacing:.02em;color:#fff;' +
  'background:linear-gradient(var(--k1,#ff7ab8),var(--k2,#e83f8a));box-shadow:0 5px 0 var(--k3,#a5185a),0 10px 18px rgba(0,0,0,.25),inset 0 2px 0 rgba(255,255,255,.5);text-shadow:0 2px 0 rgba(0,0,0,.22)}' +
'.nw-wurzel .nw-k:active{transform:translateY(4px);box-shadow:0 1px 0 var(--k3,#a5185a),0 4px 8px rgba(0,0,0,.2),inset 0 2px 0 rgba(255,255,255,.5)}' +
'.nw-k::before{content:"";position:absolute;left:7px;right:7px;top:3px;height:42%;border-radius:16px 16px 40% 40%/16px 16px 10px 10px;background:linear-gradient(rgba(255,255,255,.45),rgba(255,255,255,0));pointer-events:none}' +
'.nw-k .nw-emo{font-size:1.15em;text-shadow:none}' +
'.nw-k.nw-gruen{--k1:#8bf06a;--k2:#3fbf3c;--k3:#23821f}' +
'.nw-k.nw-gelb{--k1:#ffe46b;--k2:#ffb41f;--k3:#b36f00;color:#5a3300;text-shadow:0 1px 0 rgba(255,255,255,.5)}' +
'.nw-k.nw-blau{--k1:#7fc8ff;--k2:#3c86f0;--k3:#1e4fa6}' +
'.nw-k.nw-lila{--k1:#c9a0ff;--k2:#8a4ff0;--k3:#5a23a8}' +
'.nw-k.nw-grau{--k1:#f4f0f8;--k2:#d8d0e2;--k3:#9d92ab;color:#4a3a5c;text-shadow:none}' +
'.nw-k.nw-klein{min-height:44px;font-size:17px;padding:6px 13px;border-radius:16px}' +
'.nw-k.nw-breit{width:100%}' +
'.nw-k.nw-riesig{min-height:70px;font-size:min(31px,7.4vw);white-space:nowrap;border-radius:24px}' +
'.nw-k[disabled]{filter:grayscale(.8);opacity:.6;pointer-events:none}' +
'.nw-glanz{overflow:hidden}' +
'.nw-glanz::after{content:"";position:absolute;top:0;bottom:0;left:-45%;width:35%;background:linear-gradient(100deg,rgba(255,255,255,0),rgba(255,255,255,.5),rgba(255,255,255,0));transform:skewX(-20deg);animation:nwGlanz 3.2s ease-in-out 1s 5;pointer-events:none}' +
'@keyframes nwGlanz{0%,55%{left:-45%}100%{left:125%}}' +
'.nw-atmen{animation:nwAtmen 2.2s ease-in-out .8s 8}' +
'@keyframes nwAtmen{0%,100%{transform:scale(1)}50%{transform:scale(1.035)}}' +

/* ───── Spielfeld ───── */
'.nw-spiel{position:absolute;inset:0;display:flex;flex-direction:column}' +
'.nw-kopf{position:relative;flex:none;display:flex;align-items:stretch;gap:7px;padding:calc(8px + env(safe-area-inset-top)) 9px 4px;z-index:2;width:100%;max-width:640px;margin:0 auto}' +
'.nw-karte-k{flex:none;width:46px;border-radius:15px;background:rgba(255,255,255,.92);color:#7a2a6a;font-size:22px;box-shadow:0 3px 0 rgba(0,0,0,.18);display:flex;align-items:center;justify-content:center}' +
'.nw-karte-k:active{transform:translateY(2px)}' +
'.nw-zuege{flex:none;min-width:70px;border-radius:15px;background:linear-gradient(#fff,#ffe9f5);color:#8a2a6c;box-shadow:0 3px 0 rgba(0,0,0,.18);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:3px 8px}' +
'.nw-zuege small{font-size:11.5px;font-weight:800;opacity:.8;line-height:1}' +
'.nw-zuege b{font-family:' + TITEL + ';font-weight:400;font-size:32px;line-height:1}' +
'.nw-zuege.nw-knapp b{color:#e2183a;animation:nwPuls .6s ease-in-out infinite alternate}' +
'@keyframes nwPuls{to{transform:scale(1.15)}}' +
'.nw-ziele{flex:1 1 auto;min-width:0;display:flex;align-items:center;justify-content:space-evenly;gap:4px;border-radius:15px;background:rgba(255,255,255,.92);box-shadow:0 3px 0 rgba(0,0,0,.18);padding:4px 6px;color:#5a2a55}' +
'.nw-ziel{position:relative;display:flex;flex-direction:column;align-items:center;min-width:0}' +
'.nw-ziel img,.nw-ziel .nw-zs{width:36px;height:36px;display:block}' +
'.nw-ziel .nw-zs{font-family:' + EMO + ';font-size:26px;line-height:36px;text-align:center}' +
'.nw-ziel b{font-family:' + TITEL + ';font-weight:400;font-size:18px;line-height:1;margin-top:-2px}' +
'.nw-ziel.nw-ok b{color:#1fa34a}' +
'.nw-ziel.nw-ok::after{content:"✓";position:absolute;right:-6px;top:-4px;width:20px;height:20px;border-radius:50%;background:#2fc256;color:#fff;font-size:13px;font-weight:900;line-height:20px;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.3)}' +
'.nw-ziel.nw-tick{animation:nwTick .3s ease-out}' +
'@keyframes nwTick{40%{transform:scale(1.25)}}' +
'.nw-leiste-punkte{position:relative;flex:none;display:flex;align-items:center;gap:8px;height:24px;margin:3px auto 0;width:calc(100% - 24px);max-width:616px}' +
'.nw-lp{position:relative;flex:1;height:18px;border-radius:9px;background:rgba(40,10,50,.35);box-shadow:inset 0 2px 3px rgba(0,0,0,.25),0 1px 0 rgba(255,255,255,.4)}' +
'.nw-leiste-punkte i{position:absolute;left:0;top:0;bottom:0;border-radius:9px;background:linear-gradient(#fff58a,#ffb01f);box-shadow:inset 0 2px 0 rgba(255,255,255,.6);transition:width .35s ease-out;width:0}' +
'.nw-leiste-punkte span{position:absolute;top:50%;transform:translate(-50%,-50%);font-size:17px;line-height:1;font-family:' + EMO + ';filter:grayscale(1) brightness(1.4);opacity:.75;transition:filter .3s}' +
'.nw-leiste-punkte span.nw-an{filter:none;opacity:1;animation:nwTick .4s ease-out}' +
'.nw-leiste-punkte>b{flex:none;min-width:58px;padding:2px 9px;border-radius:12px;background:rgba(255,255,255,.92);box-shadow:0 2px 0 rgba(0,0,0,.15);text-align:center;font-family:' + TITEL + ';font-weight:400;font-size:15px;line-height:18px;color:#a3237a}' +
'.nw-feld{position:relative;flex:1 1 auto;min-height:0;display:flex;align-items:center;justify-content:center;padding:4px}' +
'.nw-feld canvas{display:block;touch-action:none}' +
'.nw-feld canvas.nw-fx{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:3}' +
'.nw-kracher{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);z-index:6;pointer-events:none;width:max-content;max-width:96%;text-align:center}' +
'.nw-kracher b{display:block;font-family:' + TITEL + ';font-weight:400;font-size:clamp(38px,10.5vmin,76px);line-height:1;color:#ffe7a0;-webkit-text-stroke:7px #5a2400;paint-order:stroke fill;text-shadow:0 6px 0 #2e1000,0 12px 30px rgba(0,0,0,.6),0 0 60px rgba(255,200,80,.75);animation:nwKracher .62s cubic-bezier(.2,1.5,.35,1) both}' +
'.nw-kracher.nw-weg{transition:opacity .4s,transform .4s;opacity:0;transform:translate(-50%,-90%) scale(1.08)}' +
'@keyframes nwKracher{0%{transform:scale(2.8) rotate(-9deg);opacity:0;filter:blur(6px)}45%{transform:scale(.9) rotate(2deg);opacity:1;filter:none}70%{transform:scale(1.06) rotate(-4deg)}100%{transform:scale(1) rotate(-3deg)}}' +
'.nw-kracher::before{content:"";position:absolute;left:50%;top:50%;width:170%;aspect-ratio:1;z-index:-1;pointer-events:none;background:repeating-conic-gradient(from 0deg,rgba(255,226,140,.6) 0deg 6deg,rgba(255,226,140,0) 6deg 18deg);-webkit-mask:radial-gradient(circle,#000 0,#000 18%,transparent 66%);mask:radial-gradient(circle,#000 0,#000 18%,transparent 66%);animation:nwKStrahl 1.5s ease-out both}' +
'@keyframes nwKStrahl{0%{opacity:0;transform:translate(-50%,-50%) scale(.3) rotate(0deg)}22%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) scale(1.15) rotate(50deg)}}' +
/* ganzer Bildschirm: Farbblitz und Beben bei großen Wirkungen */
'.nw-schirm{position:absolute;inset:0;z-index:40;pointer-events:none;mix-blend-mode:screen;animation:nwSchirm .62s ease-out both}' +
'@keyframes nwSchirm{0%{opacity:0}10%{opacity:1}100%{opacity:0}}' +
'.nw-beben{animation:nwBeben .42s linear}.nw-beben2{animation:nwBeben2 .6s linear}' +
'@keyframes nwBeben{0%,100%{transform:none}12%{transform:translate(-5px,3px) rotate(-.35deg)}24%{transform:translate(6px,-4px) rotate(.4deg)}38%{transform:translate(-5px,-2px)}52%{transform:translate(4px,3px) rotate(-.25deg)}68%{transform:translate(-2px,1px)}84%{transform:translate(1px,-1px)}}' +
'@keyframes nwBeben2{0%{transform:scale(1.025)}8%{transform:translate(-9px,5px) rotate(-.7deg) scale(1.02)}18%{transform:translate(10px,-6px) rotate(.8deg)}30%{transform:translate(-8px,-4px) rotate(-.4deg)}42%{transform:translate(7px,5px) rotate(.4deg)}56%{transform:translate(-4px,2px)}72%{transform:translate(3px,-2px)}88%{transform:translate(-1px,1px)}100%{transform:none}}' +
'@media (prefers-reduced-motion:reduce){.nw-kracher b,.nw-beben,.nw-beben2{animation:none}.nw-kracher::before,.nw-schirm{display:none}}' +
'.nw-leiste{position:relative;flex:none;display:flex;justify-content:center;gap:9px;padding:4px 10px calc(8px + env(safe-area-inset-bottom))}' +
'.nw-hilf{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;width:72px;height:62px;border-radius:17px;background:linear-gradient(#fff,#ffe6f3);color:#7a2a6a;box-shadow:0 4px 0 rgba(0,0,0,.2),inset 0 1.5px 0 #fff}' +
'.nw-hilf:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.2)}' +
'.nw-hilf .nw-emo{font-size:27px;line-height:1}' +
'.nw-hilf small{font-size:11.5px;font-weight:900;line-height:1.1;margin-top:2px}' +
'.nw-hilf em{position:absolute;right:-4px;top:-5px;min-width:22px;height:22px;padding:0 5px;border-radius:11px;background:#ff3d7a;color:#fff;font-style:normal;font-size:13px;font-weight:900;line-height:22px;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.3)}' +
'.nw-hilf em.nw-plus{background:#3fbf3c}' +
'.nw-hilf.nw-aktiv{background:linear-gradient(#fff6a8,#ffd23c);box-shadow:0 0 0 3px #fff,0 0 16px 4px rgba(255,230,80,.9)}' +
'.nw-ansage{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none;text-align:center;z-index:5;width:max-content;max-width:92%}' +
'.nw-ansage b{display:block;font-family:' + TITEL + ';font-weight:400;font-size:44px;color:#fff;-webkit-text-stroke:6px #c2187a;paint-order:stroke fill;text-shadow:0 5px 0 #7a0f4c,0 8px 18px rgba(0,0,0,.4);animation:nwLob .9s cubic-bezier(.2,1.6,.4,1) both}' +
'.nw-ansage.nw-gold b{-webkit-text-stroke-color:#d98a00;text-shadow:0 5px 0 #8a5300,0 8px 18px rgba(0,0,0,.4)}' +
'.nw-ansage small{display:block;margin-top:6px;font-size:17px;font-weight:900;text-shadow:0 2px 3px rgba(0,0,0,.5);animation:nwLob .9s cubic-bezier(.2,1.6,.4,1) .1s both}' +
'@keyframes nwLob{0%{transform:scale(.2) rotate(-8deg);opacity:0}60%{transform:scale(1.1) rotate(2deg);opacity:1}100%{transform:scale(1) rotate(-3deg)}}' +
'.nw-ansage-su{display:block;font-style:normal;line-height:0;margin-bottom:-8px;animation:nwLob .9s cubic-bezier(.2,1.6,.4,1) both}' +
'.nw-ansage.nw-weg{transition:opacity .35s,transform .35s;opacity:0;transform:translate(-50%,-80%)}' +
'.nw-hinweis{position:absolute;left:50%;top:0;transform:translateX(-50%);z-index:4;width:max-content;max-width:94%;padding:7px 12px;border-radius:16px;background:rgba(40,10,50,.82);font-size:14.5px;font-weight:800;text-align:center;box-shadow:0 4px 14px rgba(0,0,0,.35);display:flex;align-items:center;gap:10px;pointer-events:none;animation:nwRein .3s both}' +
'.nw-hinweis button{flex:none;padding:5px 10px;border-radius:11px;background:#fff;color:#7a2a6a;font-weight:900;pointer-events:auto}' +
'.nw-summsi-tipp{position:absolute;left:8px;right:8px;bottom:8px;z-index:4;display:flex;align-items:center;gap:8px;padding:8px 12px 8px 6px;border-radius:18px;background:rgba(255,255,255,.95);color:#5a2a55;font-size:15px;font-weight:800;box-shadow:0 6px 18px rgba(0,0,0,.3);animation:nwRein .4s cubic-bezier(.2,1.5,.4,1) both}' +
'.nw-summsi-tipp svg{flex:none}' +
'.nw-summsi-tipp button{flex:none;margin-left:auto;padding:6px 12px;border-radius:12px;background:#ff5fa2;color:#fff;font-weight:900}' +
'@keyframes nwRein{from{transform:translateY(30px);opacity:0}}' +
/* quer: Anzeige links, Feld rechts */
'.nw-quer .nw-spiel{flex-direction:row}' +
'.nw-quer .nw-seitenteil{flex:none;width:min(300px,38%);display:flex;flex-direction:column;padding:calc(8px + env(safe-area-inset-top)) 0 calc(8px + env(safe-area-inset-bottom)) calc(8px + env(safe-area-inset-left))}' +
'.nw-quer .nw-kopf{flex-wrap:wrap;padding:0 4px 4px}' +
'.nw-quer .nw-ziele{flex-basis:100%;order:3;min-height:62px}' +
'.nw-quer .nw-zuege{flex:1}' +
'.nw-quer .nw-leiste-punkte{margin:6px 4px;width:auto}' +
'.nw-quer .nw-kopf{max-width:none;margin:0}' +
'.nw-quer .nw-leiste{margin-top:auto;padding:4px;flex-wrap:wrap}' +
'.nw-seitenteil{display:contents}' +
'.nw-spiel>.nw-feld{order:2}.nw-seitenteil>.nw-leiste{order:3}' +

/* ───── Seiten (Karte, Level-Info, Ende …) ───── */
'.nw-seite{background:linear-gradient(rgba(40,10,50,0),rgba(40,10,50,.18))}' +
'.nw-seite.nw-kartenseite{background:radial-gradient(130% 90% at 50% 20%,var(--wc) 0%,var(--wa) 38%,var(--wb) 100%)}' +
'.nw-seite.nw-ende-seite{background:rgba(40,8,50,.5);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}' +
'.nw-seite{position:absolute;inset:0;z-index:10;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.45) transparent;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;display:flex;flex-direction:column;padding:calc(10px + env(safe-area-inset-top)) 12px 0}' +
'.nw-spalte{width:100%;max-width:520px;margin:0 auto;display:flex;flex-direction:column;gap:10px;min-height:100%}' +
'.nw-fuss{position:sticky;bottom:0;margin-top:auto;display:flex;flex-direction:column;gap:9px;padding:12px 0 calc(12px + env(safe-area-inset-bottom));z-index:3}' +
'.nw-fuss::before{content:"";position:absolute;left:-12px;right:-12px;top:-14px;bottom:0;background:linear-gradient(rgba(30,5,40,0),rgba(30,5,40,.28) 45%);z-index:-1;pointer-events:none}' +
'.nw-fuss-reihe{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:9px}' +
'.nw-seitenkopf{display:flex;align-items:center;gap:8px;min-height:46px}' +
'.nw-seitenkopf h2{flex:1;margin:0;font-family:' + TITEL + ';font-weight:400;font-size:26px;text-align:center;text-shadow:0 3px 0 rgba(0,0,0,.25)}' +
'.nw-zurueck{flex:none;height:44px;padding:0 13px;border-radius:15px;background:rgba(0,0,0,.25);border:1.5px solid rgba(255,255,255,.35);font-weight:900;font-size:15px;display:flex;align-items:center;gap:6px}' +
'.nw-zurueck:active{transform:translateY(2px)}' +
'.nw-platz{flex:none;width:44px}' +
'.nw-karte{border-radius:22px;background:rgba(255,255,255,.95);color:#4a2147;padding:14px;box-shadow:0 6px 0 rgba(0,0,0,.12),0 12px 24px rgba(0,0,0,.18)}' +
'.nw-karte h3{margin:0 0 8px;font-family:' + TITEL + ';font-weight:400;font-size:20px;color:#a3237a}' +
'.nw-karte p{margin:0;font-size:15.5px;line-height:1.4}' +
'.nw-ein>*{animation:nwRein .4s cubic-bezier(.2,1.4,.4,1) both}' +
'.nw-ein>*:nth-child(2){animation-delay:.05s}.nw-ein>*:nth-child(3){animation-delay:.1s}.nw-ein>*:nth-child(4){animation-delay:.15s}.nw-ein>*:nth-child(5){animation-delay:.2s}' +
/* Level-Info */
'.nw-info-kopf{display:flex;align-items:center;gap:12px}' +
'.nw-info-kopf .nw-kreis{flex:none;width:64px;height:64px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff,var(--wc) 50%,var(--wa));display:flex;align-items:center;justify-content:center;font-size:36px;box-shadow:inset 0 -4px 0 rgba(0,0,0,.12),0 3px 8px rgba(0,0,0,.2)}' +
'.nw-info-kopf h3{margin:0;font-size:24px}' +
'.nw-info-kopf small{display:block;font-size:14px;font-weight:800;color:#8a5a86}' +
'.nw-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}' +
'.nw-chip{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:12px;background:#ffe9f5;color:#8a2a6c;font-size:14px;font-weight:900}' +
'.nw-chip.nw-scharf{background:#ffe0c8;color:#b4400c}' +
'.nw-zielgross{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}' +
'.nw-zielgross>div{flex:1 1 110px;max-width:170px;display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 8px;border-radius:18px;background:#fff4fa;box-shadow:inset 0 0 0 2px #ffd3ea}' +
'.nw-zielgross img,.nw-zielgross .nw-zs{width:52px;height:52px}' +
'.nw-zielgross .nw-zs{font-family:' + EMO + ';font-size:40px;line-height:52px;text-align:center}' +
'.nw-zielgross b{font-family:' + TITEL + ';font-weight:400;font-size:26px;line-height:1;color:#a3237a}' +
'.nw-zielgross small{font-size:13.5px;font-weight:800;text-align:center;line-height:1.2;color:#6a3a66}' +
'.nw-zuegegross{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:10px;font-size:16px;font-weight:900;color:#6a3a66}' +
'.nw-zuegegross b{font-family:' + TITEL + ';font-weight:400;font-size:30px;color:#a3237a}' +
'.nw-boost-reihe{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}' +
/* kleine Handys: Level-Seite enger, damit alles ohne Scrollen passt */
'@media (max-height:760px){.nw-spalte{gap:8px}.nw-karte{padding:11px 13px}.nw-karte h3{margin-bottom:5px;font-size:18px}' +
'.nw-info-kopf .nw-kreis{width:52px;height:52px;font-size:30px}.nw-info-kopf h3{font-size:22px}' +
'.nw-zielgross>div{padding:7px 8px;gap:2px}.nw-zielgross img,.nw-zielgross .nw-zs{width:44px;height:44px}.nw-zuegegross{margin-top:5px}.nw-zuegegross b{font-size:26px}' +
'.nw-boost{padding:6px 4px 5px}.nw-boost .nw-emo{font-size:24px}.nw-fuss{padding:8px 0 calc(8px + env(safe-area-inset-bottom))}}' +
'.nw-boost{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px 7px;border-radius:16px;background:#fff4fa;box-shadow:inset 0 0 0 2px #ffd3ea;color:#6a2a66}' +
'.nw-boost .nw-emo{font-size:28px;line-height:1.1}' +
'.nw-boost small{font-size:12.5px;font-weight:900;line-height:1.15;text-align:center}' +
'.nw-boost em{position:absolute;right:4px;top:4px;min-width:21px;height:21px;padding:0 5px;border-radius:11px;background:#ff3d7a;color:#fff;font-style:normal;font-size:12.5px;font-weight:900;line-height:21px;text-align:center}' +
'.nw-boost.nw-an{background:linear-gradient(#fff6a8,#ffd23c);box-shadow:inset 0 0 0 3px #ffb01f,0 0 12px rgba(255,200,40,.8)}' +
'.nw-boost.nw-an::after{content:"✓";position:absolute;left:5px;top:4px;width:21px;height:21px;border-radius:50%;background:#2fc256;color:#fff;font-weight:900;font-size:13px;line-height:21px;text-align:center}' +
'.nw-boost.nw-leer{opacity:.5}' +
'.nw-hilfe-box{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:18px;background:#fff8d6;color:#6a4a00;font-size:15px;font-weight:800;box-shadow:inset 0 0 0 2px #ffe27a}' +
'.nw-hilfe-box svg{flex:none}' +
'.nw-tipp-box{display:flex;align-items:center;gap:10px}' +
'.nw-tipp-box svg{flex:none}' +
'.nw-rekord{display:flex;align-items:center;gap:4px;font-size:22px;font-family:' + EMO + '}' +
/* Ende */
'.nw-ende{text-align:center;align-items:center;display:flex;flex-direction:column;gap:6px}' +
'.nw-ende h2{margin:0;font-family:' + TITEL + ';font-weight:400;font-size:38px;color:#a3237a;line-height:1.05}' +
'.nw-ende .nw-unter{font-size:16px;font-weight:800;color:#6a3a66}' +
'.nw-sterne-gross{display:flex;justify-content:center;align-items:flex-end;gap:4px;margin:4px 0}' +
'.nw-sterne-gross span{font-size:54px;line-height:1;font-family:' + EMO + ';filter:grayscale(1) brightness(1.5);opacity:.35}' +
'.nw-sterne-gross span:nth-child(2){font-size:66px}' +
'.nw-sterne-gross span.nw-an{filter:none;opacity:1;animation:nwStern .6s cubic-bezier(.2,1.8,.4,1) both}' +
'@keyframes nwStern{from{transform:scale(2.4) rotate(-30deg);opacity:0}}' +
'.nw-zahlen{display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:8px;width:100%}' +
'.nw-zahlen>div{padding:8px 6px;border-radius:16px;background:#fff4fa;box-shadow:inset 0 0 0 2px #ffd3ea}' +
'.nw-zahlen b{display:block;font-family:' + TITEL + ';font-weight:400;font-size:24px;color:#a3237a;line-height:1.1}' +
'.nw-zahlen small{font-size:12.5px;font-weight:800;color:#6a3a66}' +
'.nw-fehlt{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}' +
'.nw-fehlt>div{display:flex;align-items:center;gap:6px;padding:6px 12px;border-radius:14px;background:#fff0f0;color:#b3122f;font-weight:900;font-size:17px}' +
'.nw-fehlt img{width:30px;height:30px}' +
'.nw-belohnung{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}' +
'.nw-belohnung>span{display:inline-flex;align-items:center;gap:5px;padding:6px 12px;border-radius:14px;background:#fff6d6;color:#7a5200;font-weight:900;font-size:16px;box-shadow:inset 0 0 0 2px #ffe27a;animation:nwRein .5s cubic-bezier(.2,1.5,.4,1) both}' +
/* ───── Karte ───── */
'.nw-kartenseite{padding:0}' +
'.nw-kartenkopf{position:sticky;top:0;z-index:4;display:flex;align-items:center;gap:7px;padding:calc(8px + env(safe-area-inset-top)) 10px 8px;background:linear-gradient(var(--wb) 55%,rgba(0,0,0,0))}' +
'.nw-kartenkopf .nw-luecke{flex:1}' +
'.nw-pille{display:inline-flex;align-items:center;gap:5px;height:40px;padding:0 12px 0 9px;border-radius:20px;background:rgba(0,0,0,.3);border:1.5px solid rgba(255,255,255,.3);font-weight:900;font-size:15px;white-space:nowrap}' +
'.nw-pille .nw-emo{font-size:19px}' +
'.nw-pille b{font-family:' + TITEL + ';font-weight:400;font-size:18px;color:#ffe27f}' +
'.nw-welt{position:relative;width:100%;padding:18px 0 22px;overflow:hidden}' +
'.nw-welt>canvas.nw-welt-hg{position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none}' +
'.nw-weltname{position:relative;z-index:2;margin:0 auto;width:calc(100% - 24px);max-width:500px;padding:10px 14px;border-radius:20px;background:rgba(255,255,255,.93);color:#4a2147;display:flex;align-items:center;gap:10px;box-shadow:0 5px 0 rgba(0,0,0,.12)}' +
'.nw-weltname .nw-emo{font-size:34px}' +
'.nw-weltname b{display:block;font-family:' + TITEL + ';font-weight:400;font-size:21px;color:var(--wfarbe,#a3237a)}' +
'.nw-weltname small{display:block;font-size:13.5px;font-weight:800;color:#7a5a76;line-height:1.25}' +
'.nw-weltname em{margin-left:auto;font-style:normal;font-weight:900;font-size:14px;color:#a3237a;white-space:nowrap}' +
'.nw-pfad{position:relative;height:var(--ph,1200px);max-width:520px;margin:0 auto}' +
'.nw-pfad svg.nw-weg{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}' +
'.nw-knoten{position:absolute;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:' + TITEL + ';font-size:24px;color:#fff;' +
  'background:radial-gradient(circle at 40% 30%,#ffb6de,#ff5fa2 55%,#c2187a);box-shadow:0 5px 0 #7a0f4c,0 8px 14px rgba(0,0,0,.3),inset 0 2px 0 rgba(255,255,255,.6);text-shadow:0 2px 0 rgba(0,0,0,.25);z-index:2}' +
'.nw-knoten:active{transform:translateY(3px)}' +
'.nw-knoten.nw-zu{background:radial-gradient(circle at 40% 30%,#e8e2ee,#b8aec4 60%,#8a7f98);box-shadow:0 5px 0 #5f566c,0 8px 14px rgba(0,0,0,.2);color:#f4f0f8}' +
'.nw-knoten.nw-scharf{background:radial-gradient(circle at 40% 30%,#ffd0a8,#ff7a2e 55%,#c2410c);box-shadow:0 5px 0 #7a2600,0 8px 14px rgba(0,0,0,.3),inset 0 2px 0 rgba(255,255,255,.6)}' +
'.nw-knoten.nw-jetzt{width:76px;height:76px;margin:-38px 0 0 -38px;font-size:28px;animation:nwHuepf 1.4s ease-in-out infinite}' +
'@keyframes nwHuepf{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}' +
'.nw-knoten .nw-ks{position:absolute;bottom:-17px;left:50%;transform:translateX(-50%);display:flex;gap:0;font-size:15px;font-family:' + EMO + ';white-space:nowrap;text-shadow:none}' +
'.nw-knoten .nw-ks span{filter:grayscale(1) brightness(1.6);opacity:.55}' +
'.nw-knoten .nw-ks span.nw-an{filter:none;opacity:1}' +
'.nw-knoten .nw-pfeffer{position:absolute;right:-6px;top:-6px;font-size:18px;font-family:' + EMO + ';text-shadow:none}' +
'.nw-truhe{position:absolute;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:32px;font-family:' + EMO + ';background:rgba(255,255,255,.85);box-shadow:0 4px 0 rgba(0,0,0,.15);z-index:2}' +
'.nw-truhe.nw-bereit{background:linear-gradient(#fff6a8,#ffd23c);animation:nwWackel 1.6s ease-in-out infinite;box-shadow:0 0 0 3px #fff,0 0 18px 5px rgba(255,220,60,.85)}' +
'.nw-truhe.nw-offen{opacity:.55;filter:grayscale(.5)}' +
'@keyframes nwWackel{0%,100%{transform:rotate(0)}20%{transform:rotate(-9deg)}40%{transform:rotate(8deg)}60%{transform:rotate(-4deg)}}' +
'.nw-summsi-karte{position:absolute;width:56px;height:56px;margin:-86px 0 0 -14px;z-index:3;pointer-events:none;animation:nwSchweb 2.4s ease-in-out infinite alternate}' +
'@keyframes nwSchweb{to{transform:translateY(-8px) rotate(4deg)}}' +
'.nw-wdeko{position:absolute;font-family:' + EMO + ';opacity:.5;pointer-events:none;line-height:1}' +
'.nw-weltzu{margin:14px 12px;padding:14px;border-radius:20px;background:rgba(0,0,0,.25);text-align:center;font-weight:900}' +
/* ───── Fenster (Blatt von unten, Schleier) ───── */
'.nw-schleier{position:absolute;inset:0;z-index:40;background:rgba(30,6,40,.55);display:flex;align-items:flex-end;justify-content:center;animation:nwSchleier .25s both}' +
'@keyframes nwSchleier{from{opacity:0}}' +
'.nw-blatt{position:relative;width:100%;max-width:520px;max-height:92%;overflow-y:auto;border-radius:26px 26px 0 0;background:#fff;color:#4a2147;padding:16px 16px calc(16px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px;animation:nwBlatt .32s cubic-bezier(.2,1.2,.4,1) both;box-shadow:0 -8px 30px rgba(0,0,0,.3)}' +
'@keyframes nwBlatt{from{transform:translateY(60%)}}' +
'.nw-blatt h2{margin:0;font-family:' + TITEL + ';font-weight:400;font-size:26px;color:#a3237a;text-align:center}' +
'.nw-blatt p{margin:0;font-size:15.5px;line-height:1.45}' +
'.nw-mitte{align-items:center}' +
'.nw-mitte .nw-blatt{border-radius:26px;margin:12px;max-width:440px}' +
'.nw-menue-liste{display:flex;flex-direction:column;gap:9px}' +
'.nw-zeile{display:flex;align-items:center;gap:12px;min-height:54px;padding:8px 14px;border-radius:17px;background:#fff4fa;box-shadow:inset 0 0 0 2px #ffd3ea;color:#5a2a55;font-weight:900;font-size:17px;text-align:left}' +
'.nw-zeile .nw-emo{font-size:26px;width:32px;text-align:center}' +
'.nw-zeile small{display:block;font-size:13px;font-weight:800;color:#8a6a86}' +
'.nw-zeile:active{transform:translateY(2px)}' +
'.nw-zeile .nw-rechts{margin-left:auto;font-family:' + TITEL + ';font-weight:400;font-size:19px;color:#a3237a;white-space:nowrap}' +
'.nw-erkl{display:grid;grid-template-columns:58px 1fr;gap:10px;align-items:center}' +
'.nw-erkl img{width:58px;height:58px}' +
'.nw-erkl b{color:#a3237a}' +
'.nw-erkl p{font-size:14.5px}' +
'.nw-toast{position:absolute;left:50%;top:calc(70px + env(safe-area-inset-top));transform:translateX(-50%);z-index:60;max-width:92%;padding:10px 16px;border-radius:16px;background:rgba(40,10,50,.92);font-weight:800;font-size:15px;text-align:center;box-shadow:0 6px 18px rgba(0,0,0,.35);animation:nwRein .35s both}' +
'.nw-truhe-auf{font-size:90px;line-height:1;font-family:' + EMO + ';text-align:center;animation:nwTruhe 1s cubic-bezier(.2,1.6,.4,1) both}' +
'@keyframes nwTruhe{0%{transform:scale(.3)}50%{transform:scale(1.2) rotate(-8deg)}70%{transform:scale(.95) rotate(5deg)}100%{transform:scale(1)}}' +
/* klein und niedrig */
'@media (max-height:700px){.nw-ende h2{font-size:32px}.nw-sterne-gross span{font-size:44px}.nw-sterne-gross span:nth-child(2){font-size:54px}.nw-zielgross img,.nw-zielgross .nw-zs{width:42px;height:42px}.nw-zielgross .nw-zs{font-size:32px;line-height:42px}.nw-karte{padding:11px}.nw-spalte{gap:8px}}' +
'@media (max-width:380px){.nw-hilf{width:64px;height:58px}.nw-zuege{min-width:60px}.nw-zuege b{font-size:28px}.nw-ziel img,.nw-ziel .nw-zs{width:31px;height:31px}.nw-ziel b{font-size:16px}}' +
'@media (max-height:520px) and (min-width:600px){.nw-ende-quer{display:grid!important;grid-template-columns:1fr 1fr;gap:10px;text-align:center;align-items:center}.nw-sterne-gross span{font-size:40px}.nw-sterne-gross span:nth-child(2){font-size:48px}}';

/* ═════ Edle Schicht (12.12. abends, sein Wunsch „richtig nice, nicht so Spielplatz“):
   dunkles Glas, Gold-Akzente, weiße Schrift – die bunten Naschereien sollen leuchten ═════ */
var GLAS = 'background:linear-gradient(180deg,rgba(62,30,98,.74),rgba(24,9,44,.8));border:1px solid rgba(255,255,255,.14);' +
  'box-shadow:0 10px 28px rgba(6,0,16,.42),inset 0 1px 0 rgba(255,255,255,.16);-webkit-backdrop-filter:blur(12px) saturate(1.3);backdrop-filter:blur(12px) saturate(1.3);color:#fff';
var FLAECHE = 'background:rgba(255,255,255,.065);box-shadow:inset 0 0 0 1px rgba(255,255,255,.11);color:#fff';
var GOLD = '#ffd98a', LEISE = 'rgba(255,255,255,.7)';
CSS += '' +
/* Hintergrund: im Spiel weich und gedämpft (Tiefenschärfe), mit Vignette und warmen Lichtpunkten */
'.nw-hg canvas{transition:filter .7s ease,transform .7s ease}' +
/* im Spiel: tiefe Juwelen-Nacht in der Farbe der Welt, die Landschaft nur noch als zarter Schatten dahinter */
'.nw-wurzel[data-ort=spiel],.nw-wurzel[data-ort=ende],.nw-wurzel[data-ort=info],.nw-wurzel[data-ort=kond]{background:radial-gradient(120% 85% at 50% 8%,#3b1f5e 0%,#1c0f33 55%,#0c0618 100%);' +
  'background:radial-gradient(120% 85% at 50% 8%,color-mix(in srgb,var(--wb) 16%,#41206a) 0%,color-mix(in srgb,var(--wb) 8%,#1c0f33) 55%,#0b0516 100%)}' +
'.nw-wurzel[data-ort=spiel] .nw-hg canvas,.nw-wurzel[data-ort=ende] .nw-hg canvas,.nw-wurzel[data-ort=info] .nw-hg canvas{filter:blur(6px) brightness(.85) saturate(1.3);opacity:.2;transform:scale(1.07)}' +
/* im Spiel: Abendstimmung in der Farbe der Welt + warmes Bühnenlicht hinter dem Feld */
'.nw-hg::before{content:"";position:absolute;inset:0;z-index:1;opacity:0;transition:opacity .7s;pointer-events:none;' +
  'background:radial-gradient(ellipse 66% 42% at 50% 52%,rgba(255,200,150,.2),rgba(255,200,150,0) 100%)}' +
'.nw-wurzel[data-ort=spiel] .nw-hg::before,.nw-wurzel[data-ort=ende] .nw-hg::before{opacity:1}' +
'.nw-hg::after{z-index:2}' +
'.nw-wurzel[data-ort=kond] .nw-hg canvas{filter:blur(8px) brightness(.8);opacity:.14;transform:scale(1.08)}' +
'.nw-hg::after{content:"";position:absolute;inset:0;opacity:0;transition:opacity .7s;pointer-events:none;' +
  'background:radial-gradient(circle at 14% 24%,rgba(255,214,140,.2) 0,rgba(255,214,140,0) 7%),radial-gradient(circle at 86% 16%,rgba(255,170,220,.16) 0,rgba(255,170,220,0) 9%),' +
  'radial-gradient(circle at 80% 78%,rgba(160,200,255,.14) 0,rgba(160,200,255,0) 8%),radial-gradient(circle at 20% 84%,rgba(255,200,120,.14) 0,rgba(255,200,120,0) 6%),' +
  'radial-gradient(ellipse 125% 95% at 50% 42%,rgba(0,0,0,0) 42%,rgba(8,0,20,.62) 100%)}' +
'.nw-wurzel[data-ort=spiel] .nw-hg::after,.nw-wurzel[data-ort=ende] .nw-hg::after,.nw-wurzel[data-ort=info] .nw-hg::after,.nw-wurzel[data-ort=kond] .nw-hg::after{opacity:1}' +
/* Anzeigen oben */
'.nw-karte-k,.nw-zuege,.nw-ziele,.nw-leiste-punkte>b{' + GLAS + '}' +
'.nw-karte-k{font-size:20px}' +
'.nw-zuege small{font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:' + LEISE + '}' +
'.nw-zuege b{color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.45)}' +
'.nw-zuege.nw-knapp b{color:#ff8098}' +
'.nw-ziele{color:#fff}.nw-ziel b{color:#fff;text-shadow:0 1px 4px rgba(0,0,0,.5)}.nw-ziel.nw-ok b{color:#8dffb0}' +
'.nw-ziel img,.nw-ziel .nw-zs{filter:drop-shadow(0 2px 4px rgba(0,0,0,.45))}' +
'.nw-lp{height:10px;background:rgba(0,0,0,.42);box-shadow:inset 0 1px 3px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.12)}' +
'.nw-leiste-punkte i{background:linear-gradient(90deg,#ff9f1c,#ffd45a 70%,#fff5c4);box-shadow:0 0 10px rgba(255,196,80,.75),inset 0 1px 0 rgba(255,255,255,.7)}' +
'.nw-leiste-punkte span{font-size:19px;filter:grayscale(1) brightness(.9);opacity:.6;text-shadow:0 1px 3px rgba(0,0,0,.6)}' +
'.nw-leiste-punkte span.nw-an{filter:drop-shadow(0 0 6px rgba(255,210,80,.95));opacity:1}' +
'.nw-leiste-punkte>b{color:' + GOLD + ';font-size:16px;padding:3px 11px}' +
/* Hilfen unten: Glas, Zähler als Gold-Münze */
'.nw-hilf{' + GLAS + ';border-radius:19px}' +
'.nw-hilf small{color:rgba(255,255,255,.88);letter-spacing:.02em}' +
'.nw-hilf .nw-emo{filter:drop-shadow(0 2px 3px rgba(0,0,0,.45))}' +
'.nw-hilf em{background:linear-gradient(#fff0bf,#f0b23e);color:#4a2400;box-shadow:0 2px 4px rgba(0,0,0,.4),inset 0 1px 0 #fff;border:1px solid #ffe7a6}' +
'.nw-hilf em.nw-plus{background:linear-gradient(#a6f590,#35b94a);color:#fff;border-color:#c9ffbc}' +
'.nw-hilf.nw-aktiv{background:linear-gradient(#ffe9a6,#f0b23e);color:#4a2400;box-shadow:0 0 0 2px #fff6d8,0 0 22px 6px rgba(255,200,80,.75)}' +
'.nw-hilf.nw-aktiv small{color:#4a2400}' +
'.nw-summsi-tipp{' + GLAS + '}' +
'.nw-summsi-tipp button{background:linear-gradient(#ffe9a6,#f0b23e);color:#4a2400}' +
/* große Ansagen: weiß mit tiefem Pflaumen-Rand, Gold für die besonderen */
'.nw-ansage b{-webkit-text-stroke:6px #4c0f5e;text-shadow:0 5px 0 #24062f,0 10px 26px rgba(0,0,0,.55),0 0 40px rgba(255,160,230,.35)}' +
'.nw-ansage.nw-gold b{color:#ffe7a0;-webkit-text-stroke-color:#6b2c00;text-shadow:0 5px 0 #3a1600,0 10px 26px rgba(0,0,0,.55),0 0 46px rgba(255,200,80,.6)}' +
/* Seiten und Karten */
'.nw-seite{background:linear-gradient(rgba(14,4,26,.12),rgba(14,4,26,.4))}' +
'.nw-karte{' + GLAS + ';border-radius:22px}' +
'.nw-karte h3{color:' + GOLD + ';text-shadow:0 1px 6px rgba(0,0,0,.35)}' +
'.nw-karte p{color:rgba(255,255,255,.92)}' +
'.nw-info-kopf h3{color:#fff}.nw-info-kopf small{color:' + LEISE + '}' +
'.nw-info-kopf .nw-kreis{box-shadow:0 0 0 2px rgba(255,217,138,.8),0 6px 16px rgba(0,0,0,.4),inset 0 -4px 0 rgba(0,0,0,.15)}' +
'.nw-chip{background:rgba(255,217,138,.14);color:#ffe7b0;box-shadow:inset 0 0 0 1px rgba(255,217,138,.3)}' +
'.nw-chip.nw-scharf{background:rgba(255,120,40,.2);color:#ffc49a;box-shadow:inset 0 0 0 1px rgba(255,140,60,.4)}' +
'.nw-zielgross>div{' + FLAECHE + '}' +
'.nw-zielgross b{color:#fff}.nw-zielgross small{color:' + LEISE + '}' +
'.nw-zielgross img{filter:drop-shadow(0 4px 8px rgba(0,0,0,.5))}' +
/* Endgegner: größer, mit rotem Glühen dahinter, Lebenspunkte in Rot-Gold */
'.nw-zielgross>.nw-zg-boss{max-width:240px;background:radial-gradient(circle at 50% 38%,rgba(255,70,90,.28),rgba(255,70,90,0) 62%),rgba(255,255,255,.06)}' +
'.nw-zielgross>.nw-zg-boss img{width:118px!important;height:118px!important;margin:-14px 0 -8px;animation:nwBossWipp 2.4s ease-in-out infinite}' +
'.nw-zielgross>.nw-zg-boss b{color:#ff9aab;text-shadow:0 2px 0 #4a0418}' +
'@keyframes nwBossWipp{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-4px) rotate(2deg)}}' +
'.nw-konfetti{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:5}' +
'.nw-konfetti i{position:absolute;top:-24px;border-radius:2px;opacity:0;box-shadow:inset 0 -2px 0 rgba(0,0,0,.18);animation:nwKonfetti 3s cubic-bezier(.3,.6,.5,1) forwards}' +
'@keyframes nwKonfetti{0%{opacity:0;translate:0 0;rotate:0deg}8%{opacity:1}100%{opacity:.9;translate:30px 110vh;rotate:540deg}}' +
'@media (prefers-reduced-motion:reduce){.nw-konfetti{display:none}}' +
'.nw-ende-sieger{display:flex;align-items:flex-end;justify-content:center;gap:2px}' +
'.nw-ende-boss{width:72px;height:72px;transform:rotate(-16deg) translateY(8px);filter:drop-shadow(0 4px 6px rgba(0,0,0,.5));animation:nwBossKo 1.6s ease-in-out infinite}' +
'@keyframes nwBossKo{0%,100%{transform:rotate(-16deg) translateY(8px)}50%{transform:rotate(-10deg) translateY(6px)}}' +
'.nw-knoten .nw-boss-knoten{position:absolute;top:50%;width:62px;height:62px;margin-top:-34px;pointer-events:none;filter:drop-shadow(0 4px 6px rgba(0,0,0,.55));animation:nwBossWipp 2.4s ease-in-out infinite}' +
'.nw-knoten .nw-bk-l{left:-60px}.nw-knoten .nw-bk-r{right:-60px}' +
'.nw-knoten.nw-zu .nw-boss-knoten{filter:grayscale(.6) brightness(.7) drop-shadow(0 3px 5px rgba(0,0,0,.55))}' +
'.nw-zuegegross{color:' + LEISE + '}.nw-zuegegross b{color:' + GOLD + '}' +
'.nw-boost{' + FLAECHE + '}' +
'.nw-boost em{background:linear-gradient(#fff0bf,#f0b23e);color:#4a2400;box-shadow:0 2px 4px rgba(0,0,0,.4),inset 0 1px 0 #fff}' +
'@media (max-height:760px){.nw-karte{padding:9px 12px}.nw-spalte{gap:7px}.nw-zielgross>div{padding:6px 8px}.nw-hilfe-box,.nw-tipp-box{font-size:14px}.nw-karte p{font-size:14.5px;line-height:1.35}.nw-info-kopf .nw-kreis{width:46px;height:46px;font-size:26px}}' +
'.nw-boost.nw-an{background:linear-gradient(#ffe9a6,#f0b23e);color:#4a2400;box-shadow:0 0 0 2px #fff6d8,0 0 16px rgba(255,200,80,.7)}' +
'.nw-hilfe-box{background:rgba(255,214,110,.13);color:#ffe7b0;box-shadow:inset 0 0 0 1px rgba(255,214,110,.35)}' +
'.nw-ende h2{color:' + GOLD + ';text-shadow:0 3px 0 rgba(0,0,0,.3),0 0 30px rgba(255,200,90,.35)}' +
'.nw-ende .nw-unter{color:' + LEISE + '}' +
'.nw-sterne-gross span{filter:grayscale(1) brightness(.8);opacity:.35}' +
'.nw-sterne-gross span.nw-an{filter:drop-shadow(0 0 12px rgba(255,210,80,.9))}' +
'.nw-zahlen>div{' + FLAECHE + '}.nw-zahlen b{color:#fff}.nw-zahlen small{color:' + LEISE + '}' +
'.nw-fehlt>div{background:rgba(255,80,110,.16);color:#ffb7c4;box-shadow:inset 0 0 0 1px rgba(255,100,130,.35)}' +
'.nw-belohnung>span{background:rgba(255,214,110,.14);color:#ffe7a6;box-shadow:inset 0 0 0 1px rgba(255,214,110,.4)}' +
'.nw-k.nw-grau{--k1:rgba(255,255,255,.16);--k2:rgba(255,255,255,.08);--k3:rgba(0,0,0,.4);color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.18);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}' +
'.nw-zurueck{' + GLAS + '}' +
/* eine Knopf-Familie: Gold = das Wichtigste (Spielen, Weiter), Glas mit Goldrand = Nebensachen mit Wert */
'.nw-wurzel .nw-k.nw-gruen{--k1:#ffefb4;--k2:#f3b941;--k3:#94540a;color:#4a2a05;text-shadow:0 1px 0 rgba(255,255,255,.55);border:1px solid #fff3c4;' +
  'background:linear-gradient(#ffefb4,#f5c24c 46%,#d88d1e);box-shadow:0 5px 0 #94540a,0 12px 24px rgba(0,0,0,.4),0 0 24px rgba(255,190,80,.28),inset 0 2px 0 rgba(255,255,255,.7)}' +
'.nw-wurzel .nw-k.nw-gruen:active{box-shadow:0 1px 0 #94540a,0 4px 10px rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.7)}' +
'.nw-wurzel .nw-k.nw-gelb{--k3:rgba(0,0,0,.45);color:' + GOLD + ';text-shadow:0 1px 3px rgba(0,0,0,.5);background:linear-gradient(rgba(96,56,24,.82),rgba(44,20,10,.88));border:1px solid rgba(255,217,138,.6);' +
  'box-shadow:0 4px 0 rgba(0,0,0,.45),0 8px 18px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,236,190,.3)}' +
'.nw-wurzel .nw-k.nw-gelb::before{opacity:.35}' +
/* Fenster von unten */
'.nw-schleier{background:rgba(10,2,22,.6);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}' +
'.nw-blatt{background:linear-gradient(180deg,#341a52,#1d0c33);color:#fff;box-shadow:0 -10px 36px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.14)}' +
'.nw-blatt h2{color:' + GOLD + '}' +
'.nw-zeile{' + FLAECHE + '}.nw-zeile small{color:rgba(255,255,255,.62)}.nw-zeile .nw-rechts{color:' + GOLD + '}' +
'.nw-erkl b{color:' + GOLD + '}' +
/* Karte */
'.nw-kartenkopf{background:linear-gradient(rgba(16,5,30,.82) 50%,rgba(16,5,30,0))}' +
'.nw-pille{' + GLAS + ';border-radius:20px}' +
'.nw-pille b{color:' + GOLD + '}' +
'.nw-weltname{' + GLAS + '}' +
'.nw-weltname b{color:' + GOLD + '}.nw-weltname small{color:' + LEISE + '}.nw-weltname em{color:' + GOLD + '}' +
'.nw-weltzu{' + GLAS + '}' +
'.nw-truhe{' + GLAS + ';border-radius:16px}' +
/* Level-Knöpfe als geschliffene Naschwerk-Juwelen mit Goldfassung */
'.nw-knoten{background:radial-gradient(circle at 36% 28%,#fff 0,var(--wc,#ffd6ec) 14%,var(--wa,#ff6fb0) 48%,var(--wb,#8a1a5c) 100%);' +
  'box-shadow:0 0 0 3px #f2cc7c,0 0 0 5px rgba(60,20,0,.35),0 7px 0 4px rgba(40,10,30,.45),0 12px 22px rgba(0,0,0,.45),inset 0 -6px 10px rgba(0,0,0,.25),inset 0 3px 4px rgba(255,255,255,.55);' +
  'text-shadow:0 2px 0 rgba(0,0,0,.35),0 0 8px rgba(0,0,0,.35)}' +
'.nw-knoten.nw-scharf{box-shadow:0 0 0 3px #ff9a4a,0 0 0 5px rgba(90,20,0,.4),0 7px 0 4px rgba(60,10,0,.45),0 12px 22px rgba(0,0,0,.45),inset 0 -6px 10px rgba(0,0,0,.25),inset 0 3px 4px rgba(255,255,255,.55)}' +
'.nw-knoten.nw-zu{background:radial-gradient(circle at 36% 28%,rgba(255,255,255,.5),rgba(150,140,180,.45) 50%,rgba(60,50,90,.55));color:rgba(255,255,255,.75);' +
  'box-shadow:0 0 0 2px rgba(255,255,255,.25),0 6px 14px rgba(0,0,0,.3);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}' +
'.nw-knoten.nw-jetzt{box-shadow:0 0 0 3px #fff3cf,0 0 0 6px #f2b84a,0 8px 0 5px rgba(40,10,30,.45),0 0 34px 10px rgba(255,210,110,.7),inset 0 -6px 10px rgba(0,0,0,.25),inset 0 3px 4px rgba(255,255,255,.6)}' +
'.nw-knoten .nw-ks{filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))}' +
/* Karte als Abendlandschaft: die Welt bleibt erkennbar, aber gedämpft – Gold-Weg und Juwelen-Knöpfe leuchten davor */
'.nw-welt>canvas.nw-welt-hg{filter:saturate(1.2) brightness(.5) contrast(1.05)}' +
'.nw-kartenseite{background:#12061f}' +
'.nw-kartenkopf .nw-zurueck{min-width:46px;justify-content:center;padding:0 10px}' +
'.nw-wurzel .nw-kartenkopf .nw-zurueck .nw-sym-em{width:30px!important;height:30px!important;margin:-4px -2px}' +
'.nw-haus{display:inline-flex;width:24px;height:24px;color:' + GOLD + ';filter:drop-shadow(0 1px 2px rgba(0,0,0,.5))}.nw-haus svg{width:100%;height:100%}' +
'.nw-welt::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:1;' +
  'background:linear-gradient(90deg,rgba(14,4,30,.38),rgba(14,4,30,0) 22%,rgba(14,4,30,0) 78%,rgba(14,4,30,.38)),linear-gradient(rgba(14,4,30,.46),rgba(20,6,44,.22) 14%,rgba(20,6,44,.22) 86%,rgba(14,4,30,.5))}' +
'.nw-pfad svg.nw-weg{z-index:2;filter:drop-shadow(0 0 3px rgba(255,214,130,.75))}' +
'.nw-weltname{z-index:3}' +
'.nw-toast{' + GLAS + '}' +
'.nw-zurueck.nw-kond-knopf-an{box-shadow:0 0 0 2px #ffd98a,0 0 16px 3px rgba(255,200,90,.7),0 6px 14px rgba(0,0,0,.4);animation:nwKondAn 1.6s ease-in-out infinite}' +
'@keyframes nwKondAn{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}';

var drin = false;
function stilEinbauen() {
  if (drin && document.getElementById('nw-stil')) return;
  if (window.SpielStartbild && window.SpielStartbild.schriftLaden) window.SpielStartbild.schriftLaden();
  var s = document.getElementById('nw-stil');
  if (!s) { s = document.createElement('style'); s.id = 'nw-stil'; document.head.appendChild(s); }
  s.textContent = CSS; drin = true;
}

/* kleiner Baukasten für HTML-Teile */
function h(tag, att) {
  var el = document.createElement(tag);
  if (att) for (var k in att) {
    var v = att[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') for (var q in v) { if (v[q] == null) continue; if (q.slice(0, 2) === '--') el.style.setProperty(q, v[q]); else el.style[q] = v[q]; }
    else if (k === 'html') el.innerHTML = v;
    else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (var i = 2; i < arguments.length; i++) haenge(el, arguments[i]);
  return el;
}
function haenge(el, k) {
  if (k == null || k === false) return;
  if (Array.isArray(k)) { k.forEach(function (x) { haenge(el, x); }); return; }
  el.appendChild(typeof k === 'string' || typeof k === 'number' ? document.createTextNode(String(k)) : k);
}
/* Emojis, für die es ein eigenes 3D-Symbol aus Blender gibt (sieht auf jedem Handy gleich und edler aus) */
var SYM = { '⭐': 'stern', '🪙': 'muenze', '🔒': 'schloss', '🗺️': 'kompass', '🏰': 'torte', '❓': 'frage', '🥄': 'loeffel', '🧹': 'besen',
  '🔄': 'tauschen', '🔁': 'tauschen', '👑': 'krone', '⚙️': 'zahnrad', '🎄': 'tanne', '🛍️': 'tasche', '🎁': 'truhe' };
var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5c0-1.2 1.3-1.9 2.3-1.3l11 7.5c.9.6.9 2 0 2.6l-11 7.5C8.3 21.4 7 20.7 7 19.5z" fill="currentColor"/></svg>';
function emo(z) {
  var B = NT.bild, n = SYM[z];
  if (n && B && B.symDa && B.symDa(n)) return B.sym(n, 64, z, 'nw-sym-em');
  if (z === '▶️') return h('span', { class: 'nw-play', html: PLAY });
  return h('span', { class: 'nw-emo' }, z);
}
function zahl(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

NT.stil = { stilEinbauen: stilEinbauen, h: h, emo: emo, zahl: zahl, TITEL: TITEL, SCHRIFT: SCHRIFT, EMO: EMO };
})();
/* Naschwerk – das Spielfeld: Anzeige oben (Züge, Ziele, Punkte), Feld zum Wischen, Hilfsmittel unten.
   Der Rechenkern liefert für jeden Zug eine Folge von Bildern (Phasen); hier werden sie mit Bewegung, Funken und Tönen abgespielt. */
(function () {
'use strict';
var NT = window.NaschTeile, K = NT.kern, B = NT.bild, St = NT.stil, Wt = NT.welten, h = St.h, emo = St.emo;
var SORTEN = Wt.SORTEN;

var LOB = [
  [3, '¡Delicioso!'], [4, '¡Qué dulce!'], [5, '¡Dulcetástico!'], [6, '¡Divino!'], [8, '¡Magia de azúcar!']
];
var HILFSMITTEL = [
  { id: 'loeffel', sym: '🥄', name: 'Cuchara', text: 'Toca una pieza o un bloque – la cuchara lo saca.' },
  { id: 'besen', sym: '🧹', name: 'Escoba', text: 'Toca una fila – la escoba la barre entera.' },
  { id: 'tausch', sym: '🔄', name: 'Cambio', text: 'Desliza dos vecinas – se cambian aunque no formen combinación.' }
];

function zielBild(z, px) {
  switch (z.a) {
    case 'farbe': return h('img', { src: B.symbolUrl('teil', z.f, px), alt: SORTEN[z.f].viele });
    case 'sirup': return h('img', { src: B.sirupUrl(px), alt: 'Almíbar' });
    case 'kandis': return h('img', { src: B.symbolUrl('kandis', 1, px), alt: 'Terrón de azúcar' });
    case 'karamell': return h('img', { src: B.symbolUrl('karamell', 0, px), alt: 'Caramelo' });
    case 'watte': return h('img', { src: B.symbolUrl('watte', 0, px), alt: 'Algodón de azúcar' });
    case 'paeckchen': return h('img', { src: B.symbolUrl('paeck', 0, px), alt: 'Paquetes' });
    case 'boss': return h('img', { src: B.bossUrl(px), alt: 'Don Agrio', 'data-boss': px });
    default: return B.symDa('stern') ? B.sym('stern', px, '⭐') : h('span', { class: 'nw-zs' }, '⭐');
  }
}
function zielName(z) {
  switch (z.a) {
    case 'farbe': return SORTEN[z.f].viele + ' por reunir';
    case 'sirup': return 'Limpiar el almíbar';
    case 'kandis': return 'Romper los terrones';
    case 'karamell': return 'Limpiar el caramelo';
    case 'watte': return 'Deshacer el algodón de azúcar';
    case 'paeckchen': return 'Llevar los paquetes abajo';
    case 'boss': return 'Vencer a Don Agrio';
    default: return 'Conseguir puntos';
  }
}
function zielZahl(z, rest) { return z.a === 'punkte' ? St.zahl(z.n) : String(rest); }

function Brett(A, lauf, cb) {
  var S = lauf.S, L = lauf.L, W = S.W, H = S.H, d = A.d, klang = A.klang;
  var tot = false, raf = 0;

  /* ───────── Gerüst ───────── */
  var el = h('div', { class: 'nw-spiel' });
  var zuegeB = h('b', null, String(S.zuege));
  var zuegeEl = h('div', { class: 'nw-zuege', title: 'Jugadas que te quedan' }, h('small', null, 'Jugadas'), zuegeB);
  var menueK = h('button', { class: 'nw-karte-k', type: 'button', title: 'Pausa y menú', 'aria-label': 'Pausa y menú' }, '⏸');
  var zieleEl = h('div', { class: 'nw-ziele' });
  var kopf = h('div', { class: 'nw-kopf' }, menueK, zuegeEl, zieleEl);
  var pFuell = h('i'), pText = h('b', null, '0'), pSterne = [h('span', null, emo('⭐')), h('span', null, emo('⭐')), h('span', null, emo('⭐'))];
  var pBar = h('div', { class: 'nw-leiste-punkte', title: 'Puntos – cuantos más, más estrellas' }, h('div', { class: 'nw-lp' }, pFuell, pSterne), pText);
  var feld = h('div', { class: 'nw-feld' });
  var cv = h('canvas', { 'aria-label': 'Tablero' }); feld.appendChild(cv);
  /* Effekt-Ebene über dem ganzen Feld: Splitter, Druckwellen und Lichtblitze dürfen über den Rand hinaus fliegen */
  var fx = h('canvas', { class: 'nw-fx', 'aria-hidden': 'true' }); feld.appendChild(fx);
  var fc = fx.getContext('2d'), fxX = 0, fxY = 0, fxDreckig = false;
  var leiste = h('div', { class: 'nw-leiste' });
  var seitenteil = h('div', { class: 'nw-seitenteil' }, kopf, pBar, leiste);
  el.appendChild(seitenteil); el.appendChild(feld);
  var c = cv.getContext('2d');

  /* Ziele oben */
  var zielEls = S.ziele.map(function (z, k) {
    var b = h('b', null, zielZahl(z, K.rest(S, z)));
    var e = h('div', { class: 'nw-ziel', title: zielName(z) }, zielBild(z, 72), b);
    zieleEl.appendChild(e);
    return { el: e, b: b, alt: -1 };
  });
  /* Punkte-Leiste: Sterne an ihren Grenzen */
  var sterneGrenze = [0, L.sterne[0], L.sterne[1]];
  var pMax = Math.max(1, L.sterne[1] * 1.08);
  function sternPos(k) { return k === 0 ? Math.min(0.45, Math.max(0.1, (S.ziele[0] && S.ziele[0].a === 'punkte' ? S.ziele[0].n : 0) / pMax)) : Math.min(0.94, sterneGrenze[k] / pMax); }
  pSterne.forEach(function (s, k) { s.style.left = (sternPos(k) * 100) + '%'; });

  /* Hilfsmittel unten */
  var hilfEls = {};
  HILFSMITTEL.forEach(function (H2) {
    var em = h('em'), b = h('button', { class: 'nw-hilf', type: 'button', title: H2.text }, emo(H2.sym), h('small', null, H2.name), em);
    b.addEventListener('click', function () { hilfsmittelWahl(H2.id); });
    leiste.appendChild(b);
    hilfEls[H2.id] = { el: b, em: em };
  });
  function hilfAnzeigen() {
    HILFSMITTEL.forEach(function (H2) {
      var n = d.vorrat[H2.id] || 0, x = hilfEls[H2.id];
      x.em.textContent = n ? String(n) : '+'; x.em.className = n ? '' : 'nw-plus';
      x.el.classList.toggle('nw-aktiv', modus === H2.id);
    });
  }

  /* ───────── Größe ───────── */
  var z = 40, dpr = 1, Z = 40, gr = 36, hg = null, clip = null, ausgaenge = [], RD = 0.34, RZ = 12;   /* RD: Rand um das Feld (in Zellen) für den Bonbon-Rahmen */
  for (var i0 = 0; i0 < W * H; i0++) {
    if (!S.M[i0]) continue;
    var y0 = (i0 / W) | 0;
    if (y0 === H - 1 || !S.M[i0 + W]) ausgaenge.push(i0);
  }
  var mitAusgang = S.pk.gesamt > 0;
  function layout() {
    if (tot) return;
    var r = feld.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var extra = mitAusgang ? 0.2 : 0;
    z = Math.max(18, Math.floor(Math.min((r.width - 4) / (W + 2 * RD), (r.height - 4) / (H + 2 * RD + extra), 82)));
    dpr = Math.min(3, window.devicePixelRatio || 1);
    Z = z * dpr; RZ = RD * Z;
    cv.style.width = Math.round(z * (W + 2 * RD)) + 'px'; cv.style.height = Math.round(z * (H + 2 * RD + extra)) + 'px';
    cv.width = Math.round(z * (W + 2 * RD) * dpr); cv.height = Math.round(z * (H + 2 * RD + extra) * dpr);
    var neuGr = Math.round(Z * 0.9);
    if (neuGr !== gr) { gr = neuGr; }
    var rf = feld.getBoundingClientRect(), rc = cv.getBoundingClientRect();
    fx.width = Math.round(rf.width * dpr); fx.height = Math.round(rf.height * dpr);
    fxX = (rc.left - rf.left) * dpr + RZ; fxY = (rc.top - rf.top) * dpr + RZ; fxDreckig = true;
    baueHintergrund();
    weck();
  }
  function baueHintergrund() {
    hg = B.leinwand(cv.width, cv.height);
    var g = hg.getContext('2d'), welt = Wt.welt(L.nr), x, y, i, KU = NT.kulisse;
    var rahmenDunkel = KU ? KU.dunkel(welt.b, 0.1) : welt.b, rahmenHell = KU ? KU.hell(welt.a, 0.25) : welt.a;
    g.translate(RZ, RZ);
    function form(rand, rad) {
      g.beginPath();
      for (var q = 0; q < W * H; q++) if (S.M[q]) B.rundeck(g, (q % W - rand) * Z, (((q / W) | 0) - rand) * Z, (1 + 2 * rand) * Z, (1 + 2 * rand) * Z, rad * Z);
    }
    var MX = KU ? KU.mix : function (a) { return a; }, DK = KU ? KU.dunkel : function (a) { return a; };
    /* edles, tiefes Pflaumen-Glas – die Welt färbt es nur leicht (sonst wirkt es wie ein Loch in der Wiese) */
    var glas = MX(DK(welt.b, 0.3), '#2c0f52', 0.8), glasTief = MX(glas, '#0d0420', 0.55);
    /* 1) großer weicher Schatten – die Platte schwebt über der Landschaft */
    g.save(); g.shadowColor = 'rgba(8,0,18,.6)'; g.shadowBlur = 0.7 * Z; g.shadowOffsetY = 0.22 * Z;
    form(0.22, 0.36); g.fillStyle = '#120820'; g.fill(); g.restore();
    /* 2) feiner Goldrand (oben hell, unten tiefer) */
    var gg = g.createLinearGradient(0, -RZ, 0, H * Z + RZ);
    gg.addColorStop(0, '#fff1c4'); gg.addColorStop(0.18, '#e9c27a'); gg.addColorStop(0.6, '#b9843a'); gg.addColorStop(1, '#7c5222');
    form(0.22, 0.36); g.fillStyle = gg; g.fill();
    /* Doppelrahmen: feine dunkle Fuge und innen eine zweite, hauchdünne Goldlinie */
    form(0.2, 0.345); g.fillStyle = '#3a1e08'; g.fill();
    var gi = g.createLinearGradient(0, -RZ, 0, H * Z + RZ);
    gi.addColorStop(0, '#ffe9b0'); gi.addColorStop(1, '#a8742e');
    form(0.193, 0.338); g.fillStyle = gi; g.fill();
    /* 3) dunkle Glasplatte – leicht durchscheinend */
    var gp = g.createLinearGradient(0, -RZ, 0, H * Z + RZ);
    gp.addColorStop(0, KU ? KU.hell(glas, 0.1) : glas); gp.addColorStop(0.5, glas); gp.addColorStop(1, glasTief);
    form(0.185, 0.33); g.globalAlpha = 0.95; g.fillStyle = gp; g.fill(); g.globalAlpha = 1;
    /* Glanz oben auf dem Glas */
    g.save(); form(0.185, 0.33); g.clip();
    var gs = g.createLinearGradient(0, -RZ, 0, H * Z * 0.45);
    gs.addColorStop(0, 'rgba(255,255,255,.16)'); gs.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gs; g.fillRect(-RZ, -RZ, W * Z + 2 * RZ, H * Z * 0.45 + RZ);
    /* sanftes Licht in der Mitte, Ränder tiefer */
    var gm = g.createRadialGradient(W * Z / 2, H * Z * 0.42, 0, W * Z / 2, H * Z * 0.42, Math.max(W, H) * Z * 0.7);
    gm.addColorStop(0, B.rgba(welt.c, 0.16)); gm.addColorStop(1, 'rgba(0,0,0,.18)');
    g.fillStyle = gm; g.fillRect(-RZ, -RZ, W * Z + 2 * RZ, H * Z + 2 * RZ);
    g.restore();
    /* 4) Felder: nur ganz leicht abgesetzt, im Schachbrett */
    var bossPlatz = bossA && !bossA.wegT;
    for (i = 0; i < W * H; i++) {
      if (!S.M[i]) continue;
      x = (i % W) * Z; y = ((i / W) | 0) * Z;
      if (bossPlatz && (i % W) >= bossA.x && (i % W) < bossA.x + bossA.g && ((i / W) | 0) >= bossA.y && ((i / W) | 0) < bossA.y + bossA.g) continue;
      var hellK = ((i % W) + ((i / W) | 0)) % 2;
      var gk = g.createLinearGradient(0, y, 0, y + Z);
      gk.addColorStop(0, hellK ? 'rgba(255,255,255,.075)' : 'rgba(255,255,255,.035)'); gk.addColorStop(1, hellK ? 'rgba(255,255,255,.045)' : 'rgba(255,255,255,.012)');
      g.fillStyle = gk; g.beginPath(); B.rundeck(g, x + 0.035 * Z, y + 0.035 * Z, 0.93 * Z, 0.93 * Z, 0.14 * Z); g.fill();
      /* feine Lichtkante oben am Feld */
      g.fillStyle = 'rgba(255,255,255,.06)'; g.beginPath(); B.rundeck(g, x + 0.12 * Z, y + 0.045 * Z, 0.76 * Z, 0.025 * Z, 0.012 * Z); g.fill();
    }
    /* Bühne für den Endgegner: samtrote Platte mit Goldkante und Lichtkegel von oben */
    if (bossPlatz) {
      var bx0 = bossA.x * Z + 0.05 * Z, by0 = bossA.y * Z + 0.05 * Z, bs = bossA.g * Z - 0.1 * Z;
      g.save();
      var bpg = g.createLinearGradient(0, by0, 0, by0 + bs);
      bpg.addColorStop(0, '#4a1240'); bpg.addColorStop(0.6, '#2e0a2a'); bpg.addColorStop(1, '#1a0418');
      g.fillStyle = bpg; g.beginPath(); B.rundeck(g, bx0, by0, bs, bs, 0.3 * Z); g.fill();
      var bpl = g.createRadialGradient(bx0 + bs / 2, by0, 0, bx0 + bs / 2, by0 + bs * 0.3, bs * 0.8);
      bpl.addColorStop(0, 'rgba(255,214,150,.26)'); bpl.addColorStop(1, 'rgba(255,214,150,0)');
      g.fillStyle = bpl; g.fill();
      var bpr = g.createLinearGradient(0, by0, 0, by0 + bs);
      bpr.addColorStop(0, '#fff1c4'); bpr.addColorStop(0.5, '#d9a85a'); bpr.addColorStop(1, '#7c5222');
      g.lineWidth = 0.045 * Z; g.strokeStyle = bpr; g.stroke();
      g.restore();
    }
    /* Ausgänge für Päckchen: goldene Pfeile */
    if (mitAusgang) ausgaenge.forEach(function (a) {
      var ax = (a % W + 0.5) * Z, ay = (((a / W) | 0) + 1) * Z + 0.1 * Z;
      g.save(); g.shadowColor = 'rgba(255,210,120,.9)'; g.shadowBlur = 0.15 * Z;
      g.strokeStyle = '#ffe3a0'; g.lineWidth = 0.06 * Z; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(ax - 0.13 * Z, ay); g.lineTo(ax, ay + 0.12 * Z); g.lineTo(ax + 0.13 * Z, ay); g.stroke();
      g.restore();
    });
    clip = new Path2D();
    for (i = 0; i < W * H; i++) if (S.M[i]) clip.rect((i % W) * Z - 1, ((i / W) | 0) * Z - 1, Z + 2, Z + 2);
  }

  /* ───────── Was gerade zu sehen ist ───────── */
  var teile = {};            /* id → Bild-Teil */
  var anz = { B: S.B.slice(), G: S.G.slice(), L: S.L.slice() };
  function neuesTeil(id, f, x, cx, cy) { var t = { id: id, f: f, x: x, cx: cx, cy: cy, sc: 1, al: 1, rot: 0, weg: null, puls: 0 }; teile[id] = t; return t; }
  function alleAusZustand() {
    teile = {};
    for (var i = 0; i < W * H; i++) if (S.ID[i]) neuesTeil(S.ID[i], S.F[i], S.X[i], i % W, (i / W) | 0);
    anz = { B: S.B.slice(), G: S.G.slice(), L: S.L.slice() };
  }
  alleAusZustand();
  /* Uhr: normal die echte Zeit – auf dem Prüfstand kann sie von Hand vorgestellt werden (Zeitlupe für Effekt-Proben) */
  var testUhr = null;
  function uhr() { return testUhr !== null ? testUhr : performance.now(); }
  /* ───────── Endgegner (Sauertopf): Anzeige-Zustand ───────── */
  var bossA = S.boss && S.boss.hp > 0 ? { hp: S.boss.hp, max: S.boss.max, x: S.boss.x, y: S.boss.y, g: S.boss.g, spur: S.boss.hp, autschT: -9999, wurfT: -9999, wegT: 0, introT: uhr(), blick: [0, 0.2], sammel: 0 } : null;
  var letzterZugOrt = -1, letzterZugT = -9999, wachsKruste = {};
  function bossMitte() { return [(bossA.x + bossA.g / 2) * Z, (bossA.y + bossA.g / 2) * Z]; }
  function bossZelle() { return (bossA.y + (bossA.g >> 1)) * W + bossA.x + (bossA.g >> 1); }

  /* ───────── Zeit, Bewegungen, Funken ───────── */
  var jetzt = uhr(), plan = [], bewegungen = [], effekte = [], funken = [], texte = [];
  var tempo = 1;
  /* Treffer-Stopp: bei großen Wirkungen läuft die Zeit kurz fast still (wirkt wie ein harter Aufprall).
     „versatz“ ist die angehaltene Zeit – alle Bewegungen rechnen mit jetzt = Uhr − versatz. */
  var versatz = 0, stoppBis = 0;
  function trefferStopp(ms) { frisch(); stoppBis = Math.max(stoppBis, uhr() + ms); }
  /* läuft die Schleife gerade nicht, ist „jetzt“ veraltet – dann frisch holen */
  function frisch() { if (!raf) jetzt = uhr() - versatz; }
  function spaeter(ms, fn) { frisch(); plan.push({ t: jetzt + ms * tempo, fn: fn }); weck(); }
  function bewegung(dauer, fn, fertig) { frisch(); bewegungen.push({ t0: jetzt, d: Math.max(1, dauer * tempo), fn: fn, fertig: fertig }); weck(); }
  function effekt(e) {
    frisch(); e.t0 = jetzt + (e.verz || 0) * tempo; e.d = (e.d || 400) * tempo;
    /* nie mehrere Weißblitze übereinander – sonst wird bei Ketten alles milchig */
    if (e.art === 'blitz' && effekte.some(function (x) { return x.art === 'blitz' && jetzt - x.t0 < x.d; })) return;
    effekte.push(e); weck();
  }
  /* Funken: o.v = Tempo, o.g = Größe, o.l = Lebensdauer, o.schwer = Schwerkraft, o.hell = leuchtet (addiert Licht),
     o.winkel/o.streu = Richtung; farbe darf eine Liste sein (dann bunt gemischt) */
  function funke(x, y, farbe, n, art, o) {
    o = o || {};
    for (var k = 0; k < n && funken.length < 560; k++) {
      var a = o.winkel !== undefined ? o.winkel + (Math.random() - 0.5) * (o.streu || 0.7) : Math.random() * Math.PI * 2, v = (0.6 + Math.random() * 1.6) * Z * (o.v || 1);
      var fa = Array.isArray(farbe) ? farbe[(Math.random() * farbe.length) | 0] : farbe;
      funken.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - Z * 0.8 * (o.hoch === undefined ? 1 : o.hoch), leben: (0.5 + Math.random() * 0.45) * (o.l || 1), alt: 0, farbe: fa, gr: (0.05 + Math.random() * 0.07) * Z * (o.g || 1), art: art || (Math.random() < 0.35 ? 'stern' : 'punkt'), sw: o.schwer === undefined ? 1 : o.schwer, dreh: (Math.random() - 0.5) * 16, hell: !!o.hell });
    }
    weck();
  }
  /* Druck einer Explosion: Teile ringsum werden kurz weggeschubst und federn zurück */
  var stoesse = [];
  function stoss(i, r, kraft) { stoesse.push([i, r, kraft]); }
  function stoesseAus() {
    stoesse.forEach(function (s) {
      var ox0 = s[0] % W, oy0 = (s[0] / W) | 0;
      for (var id in teile) {
        var t = teile[id]; if (t.stirbt) continue;
        var dx = t.cx - ox0, dy = t.cy - oy0, dd = Math.hypot(dx, dy); if (!dd || dd > s[1]) continue;
        (function (tt, nx, ny, st) {
          bewegung(380, function (u) { var w = Math.sin(Math.min(1, u * 2.4) * Math.PI) * (1 - u * 0.6); tt.ox = nx * st * w; tt.oy = ny * st * w; }, function () { tt.ox = 0; tt.oy = 0; });
        })(t, dx / dd, dy / dd, s[2] * (1 - dd / (s[1] + 0.6)));
      }
    });
    stoesse = [];
  }
  /* das ganze Brett macht bei großen Explosionen einen kleinen Satz nach vorn */
  var punchT = 0, punchS = 0;
  function punch(s) { frisch(); punchT = jetzt; punchS = Math.max(s, jetzt - punchT < 200 ? punchS : 0); weck(); }
  /* Druckwelle läuft durchs ganze Feld: jedes Teil hüpft kurz auf, wenn die Welle bei ihm ankommt */
  var wellen = [];
  function welleDurch(i, kraft, msZelle, verz) {
    frisch(); var ms = (msZelle || 38) * tempo, t0 = jetzt + (verz || 0) * tempo;
    /* mehrere Strahlen gleichzeitig (Kombi): nur eine Welle, sonst schaukelt es sich auf */
    for (var k = 0; k < wellen.length; k++) if (Math.abs(wellen[k].t0 - t0) < 90 * tempo) { wellen[k].k = Math.max(wellen[k].k, kraft); return; }
    wellen.push({ x: i % W, y: (i / W) | 0, t0: t0, ms: ms, k: kraft, bis: t0 + ms * (W + H) + 300 * tempo }); weck();
  }
  /* Sog: Funken werden von außen ins Zentrum gezogen (Ansaugen vor dem großen Knall) */
  function sog(x, y, farbe, n, r) {
    for (var k = 0; k < n && funken.length < 560; k++) {
      var a = Math.random() * Math.PI * 2, rr = Z * (r || 1.8) * (0.7 + Math.random() * 0.5), l = 0.26 + Math.random() * 0.08;
      funken.push({ x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr, vx: -Math.cos(a) * rr / l, vy: -Math.sin(a) * rr / l, leben: l, alt: 0, farbe: Array.isArray(farbe) ? farbe[k % farbe.length] : farbe, gr: Z * 0.07, art: 'streif', sw: 0, dreh: 0, hell: true, sog: true });
    }
    weck();
  }
  /* links/rechts-Lage eines Knalls für den Ton */
  function panVon(i) { return ((i % W + 0.5) / W * 2 - 1) * 0.8; }
  /* große Wirkungen: der ganze Bildschirm leuchtet in der Farbe auf und bebt mit (beben 1 = kräftig, 2 = sehr kräftig) */
  var schirmT = 0, bebenUhr = 0;
  function schirm(farbe, staerke, beben) {
    /* höchstens drei Blitze pro Sekunde – schont die Augen */
    var nun = performance.now();
    if (nun - schirmT > 330 && A.wurzel) {
      schirmT = nun;
      var r = cv.getBoundingClientRect(), rw = A.wurzel.getBoundingClientRect();
      var px = rw.width ? ((r.left + r.width / 2 - rw.left) / rw.width * 100).toFixed(1) : 50, py = rw.height ? ((r.top + r.height / 2 - rw.top) / rw.height * 100).toFixed(1) : 50;
      var bg = farbe === 'bunt'
        ? 'radial-gradient(circle at ' + px + '% ' + py + '%,rgba(255,255,255,' + staerke + ') 0%,rgba(255,110,200,' + (staerke * 0.7).toFixed(2) + ') 22%,rgba(110,200,255,' + (staerke * 0.55).toFixed(2) + ') 45%,rgba(255,220,90,' + (staerke * 0.4).toFixed(2) + ') 68%,rgba(0,0,0,0) 92%)'
        : 'radial-gradient(circle at ' + px + '% ' + py + '%,' + B.rgba(farbe, staerke) + ' 0%,' + B.rgba(farbe, staerke * 0.45) + ' 38%,rgba(0,0,0,0) 78%)';
      var s = h('div', { class: 'nw-schirm' }); s.style.background = bg;
      A.wurzel.appendChild(s); setTimeout(function () { s.remove(); }, 700);
    }
    if (beben) {
      el.classList.remove('nw-beben', 'nw-beben2'); void el.offsetWidth; el.classList.add(beben > 1 ? 'nw-beben2' : 'nw-beben');
      clearTimeout(bebenUhr); bebenUhr = setTimeout(function () { el.classList.remove('nw-beben', 'nw-beben2'); }, 650);
      if (d.einst.wackeln && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) try { navigator.vibrate(beben > 1 ? [70, 40, 120] : [45, 30, 60]); } catch (e) {}
    }
  }
  /* Farben der Naschereien rund um eine Zelle (für bunte Splitter) */
  function farbenUm(i, r) {
    var x0 = i % W, y0 = (i / W) | 0, out = [];
    for (var id in teile) { var t = teile[id]; if (t.f >= 0 && SORTEN[t.f] && Math.abs(t.cx - x0) <= r && Math.abs(t.cy - y0) <= r) out.push(SORTEN[t.f].farbe); }
    return out.length ? out : ['#ffd98a', '#ff8fc0'];
  }
  function farbeAn(i) { var t = idAn(i); return t && t.f >= 0 && SORTEN[t.f] ? SORTEN[t.f].farbe : '#ffd75a'; }
  function zufall(s) { s = Math.sin(s * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  /* gezackter Blitz von a nach b (flackert, weil der Zufall alle paar Bilder neu würfelt) */
  function blitzWeg(a, b, s) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, pts = [a], n = Math.max(3, Math.round(l / (Z * 0.55)));
    for (var k = 1; k < n; k++) { var q = k / n, o = (zufall(s * 31 + k) - 0.5) * Z * 0.55; pts.push([a[0] + dx * q + nx * o, a[1] + dy * q + ny * o]); }
    pts.push(b); return pts;
  }
  function linie(g, pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (var k = 1; k < pts.length; k++) g.lineTo(pts[k][0], pts[k][1]); g.stroke(); }
  /* großer goldener Schriftzug für Kombis („Kreuzfeuer!“) */
  var zugKracher = false;
  function kracher(t) {
    zugKracher = true;
    var a = h('div', { class: 'nw-kracher' }, h('b', null, t));
    feld.appendChild(a);
    /* Sternen-Explosion hinter dem Schriftzug */
    var kx = fx.width / 2 - fxX, ky = fx.height * 0.44 - fxY;
    funke(kx, ky, ['#fff1c4', '#ffd75a', '#ffffff'], 16, 'stern', { v: 2.4, l: 1, hell: true, hoch: 0.3 });
    funke(kx, ky, ['#ffd75a', '#fff6c8', '#ffb070'], 16, 'streif', { hell: true, v: 3.6, g: 0.8, l: 0.5, schwer: 0.2 });
    setTimeout(function () { a.classList.add('nw-weg'); setTimeout(function () { a.remove(); }, 450); }, 1100);
  }
  function text(x, y, t, farbe, gross) { frisch(); texte.push({ x: x, y: y, t: t, farbe: farbe || '#fff', gr: gross || 0.42, t0: jetzt, d: 900 }); weck(); }
  function mitte(i) { return [(i % W + 0.5) * Z, (((i / W) | 0) + 0.5) * Z]; }

  /* ───────── Phasen abspielen ───────── */
  var schlange = [], phaseBis = 0, busy = false, letzteK = 1, zugKombi = false, nachAllem = null, vorige = '', letzterTausch = null;
  function spieleAb(ph, fertig) {
    frisch();
    schlange = schlange.concat(ph);
    nachAllem = fertig; busy = true; letzteK = 1; zugKombi = false; zugKracher = false; vorige = '';
    phaseBis = jetzt; weck();
  }
  function naechstePhase() {
    if (!schlange.length) {
      busy = false; tempo = tempoNormal();
      syncZuZustand();
      var f = nachAllem; nachAllem = null; if (f) f();
      return;
    }
    var p = schlange.shift(), dauer = 0;
    /* zwei Sonderteile getauscht: erst verschmelzen sie (Aufladen), dann kracht es */
    var kombiStart = vorige === 'tausch' && !p.fusioniert && ((p.t === 'klar' && p.kombi) || (p.t === 'verwandeln' && (p.eff || []).some(function (x) { return x.a === 'bunt' && x.wird; })));
    if (kombiStart && zweiSonder()) { p.fusioniert = true; schlange.unshift(p); dauer = phFusion(p); vorige = 'fusion'; phaseBis = jetzt + dauer * tempo; return; }
    vorige = p.t;
    switch (p.t) {
      case 'zurueck': dauer = phZurueck(p); break;
      case 'tausch': letzterTausch = [p.a, p.b]; dauer = phBewegen(p, 175, true); klang.spiele('tausch'); break;
      case 'klar': dauer = phKlar(p); break;
      case 'fall': dauer = phFall(p); break;
      case 'raus': dauer = phRaus(p); break;
      case 'karamell': dauer = phKaramell(p); break;
      case 'mischen': dauer = phBewegen(p, 480); klang.spiele('mischen'); hinweis('No quedan jugadas posibles – ¡voy a mezclar!', 1600); break;
      case 'verwandeln': dauer = phVerwandeln(p); break;
      case 'bosswurf': dauer = phBossWurf(p); break;
      default: dauer = 0;
    }
    /* Teile, die es im Bild gibt, aber noch nicht auf dem Feld (z. B. ein neues Sonderteil): sanft erscheinen lassen */
    if (p.ID) for (var i = 0; i < W * H; i++) {
      var id = p.ID[i];
      if (id && !teile[id]) (function (t) { t.sc = 0; spaeter(80, function () { bewegung(220, function (u) { t.sc = u < 0.7 ? u / 0.7 * 1.15 : 1.15 - (u - 0.7) / 0.3 * 0.15; }); }); })(neuesTeil(id, p.F[i], p.X[i], i % W, (i / W) | 0));
    }
    if (p.rest) spaeter(Math.min(dauer, 200) / tempo, function () { anzeigeAus(p); });
    phaseBis = jetzt + dauer * tempo;
  }
  function zweiSonder() {
    if (!letzterTausch) return false;
    var ta = idAn(letzterTausch[0]), tb = idAn(letzterTausch[1]);
    return !!(ta && tb && ta.x && tb.x);
  }
  /* Verschmelzen: das eine Sonderteil gleitet ins andere, beide drehen sich, leuchten auf – Spannung vor dem Knall */
  function phFusion(p) {
    var a = letzterTausch[0], b = letzterTausch[1], ta = idAn(a), tb = idAn(b), mb = mitte(b);
    klang.spiele('aufladen');
    effekt({ art: 'aufladen', i: b, d: 380, gold: true });
    effekt({ art: 'dunkel', d: 1100, st: 0.34 });
    if (ta) { var x0 = ta.cx, y0 = ta.cy, x1 = b % W, y1 = (b / W) | 0; bewegung(300, function (u) { var e2 = u * u; ta.cx = x0 + (x1 - x0) * e2; ta.cy = y0 + (y1 - y0) * e2; ta.sc = 1 + u * 0.3; ta.rot = u * 5; }); }
    if (tb) bewegung(320, function (u) { tb.sc = 1 + u * 0.4 + Math.sin(u * 34) * 0.05 * u; tb.rot = -u * 2.5; });
    sog(mb[0], mb[1], ['#fff1c4', '#ffd75a', '#ffffff', '#ffb070'], 20, 2.3);
    spaeter(120, function () { funke(mb[0], mb[1], '#fff3c0', 10, 'punkt', { hell: true, v: 0.6, l: 0.7 }); sog(mb[0], mb[1], ['#fff1c4', '#ffd75a'], 12, 1.6); });
    var kn = kombiName(ta ? ta.x : 0, tb ? tb.x : 0);
    spaeter(300, function () { kracher(kn); });
    return 330;
  }
  function kombiName(xa, xb) {
    function hat(x) { return xa === x || xb === x; }
    function streifen(x) { return x === K.WAAG || x === K.SENK; }
    if (xa === K.REGEN && xb === K.REGEN) return '¡Tormenta de azúcar!';
    if (hat(K.REGEN)) return '¡Magia arcoíris!';
    if (xa === K.HUMMEL && xb === K.HUMMEL) return '¡Enjambre!';
    if (hat(K.HUMMEL)) return '¡Abejorro exprés!';
    if (xa === K.KNALL && xb === K.KNALL) return '¡Doble estallido!';
    if (hat(K.KNALL)) return '¡Cruz gigante!';
    if (streifen(xa) && streifen(xb)) return '¡Fuego cruzado!';
    return '¡Supercombo!';
  }
  /* zwei Teile hin und wieder zurück (kein Treffer) */
  function phZurueck(p) {
    var ia = S.ID[p.a] ? p.a : p.a, ta = idAn(p.a), tb = idAn(p.b);
    klang.spiele('falsch');
    [[ta, p.a, p.b], [tb, p.b, p.a]].forEach(function (q) {
      var t = q[0]; if (!t) return;
      var x0 = q[1] % W, y0 = (q[1] / W) | 0, x1 = q[2] % W, y1 = (q[2] / W) | 0;
      bewegung(260, function (u) { var w = u < 0.5 ? u * 2 : 2 - u * 2; w = w * (2 - w) * 0.55; t.cx = x0 + (x1 - x0) * w; t.cy = y0 + (y1 - y0) * w; }, function () { t.cx = x0; t.cy = y0; });
    });
    if (ia < 0) return 0;
    return 270;
  }
  function idAn(i) { for (var k in teile) { var t = teile[k]; if (Math.round(t.cx) === i % W && Math.round(t.cy) === ((i / W) | 0) && !t.stirbt) return t; } return null; }
  /* alle Teile gleiten zu ihren Zellen laut Bild */
  function phBewegen(p, dauer, schwung) {
    var gesehen = {};
    /* Tauschen mit Schwung: kurz zusammenziehen, dann rüber und leicht über das Ziel hinaus federn */
    function weg(u) {
      if (!schwung) return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      var c1 = 1.3, c3 = c1 + 1, v = u - 1; return 1 + c3 * v * v * v + c1 * v * v;
    }
    for (var i = 0; i < W * H; i++) {
      var id = p.ID[i]; if (!id) continue; gesehen[id] = 1;
      var t = teile[id];
      if (!t) { t = neuesTeil(id, p.F[i], p.X[i], i % W, (i / W) | 0); t.sc = 0; bewegung(dauer, (function (tt) { return function (u) { tt.sc = u; }; })(t)); continue; }
      t.f = p.F[i]; t.x = p.X[i];
      var x0 = t.cx, y0 = t.cy, x1 = i % W, y1 = (i / W) | 0;
      if (x0 !== x1 || y0 !== y1) (function (tt, ax, ay, bx, by) {
        bewegung(dauer, function (u) {
          var e = weg(u); tt.cx = ax + (bx - ax) * e; tt.cy = ay + (by - ay) * e - Math.sin(u * Math.PI) * (dauer > 300 ? 0.6 : 0);
          if (schwung) tt.sc = 1 - 0.09 * Math.sin(Math.min(1, u * 1.6) * Math.PI);
        }, function () { tt.cx = bx; tt.cy = by; if (schwung) tt.sc = 1; });
      })(t, x0, y0, x1, y1);
    }
    return dauer + 20;
  }
  /* Treffer: Teile platzen (mit Verzögerung je nach Wirkung), Hindernisse knacken */
  function phKlar(p) {
    var verz = {}, maxV = 0, e, k, i, bossWegPlan = false;
    function setze(c, v) { if (verz[c] === undefined || v < verz[c]) verz[c] = v; }
    var effs = p.eff || [];
    letzteK = Math.max(letzteK, p.k || 1); if (p.kombi) zugKombi = true;
    /* Kombi aus zwei Sonderteilen: der ganze Bildschirm leuchtet golden und bebt */
    if (p.kombi && !p.schirmZu) { p.schirmZu = true; schirm('#ffd75a', 0.32, 2); }
    /* lange Ketten: das Feld bebt mit */
    if ((p.k || 1) >= 4) wackeln(p.k >= 6 ? 60 : 35);
    for (k = 0; k < effs.length; k++) {
      e = effs[k];
      var ex = e.i % W, ey = (e.i / W) | 0, q;
      switch (e.a) {
        case 'zeile': case 'spalte': {
          /* Streifen: ein Laser schießt in beide Richtungen, Zelle für Zelle platzt mit */
          var waag = e.a === 'zeile', lf = farbeAn(e.i);
          if (waag) for (q = 0; q < W; q++) setze(ey * W + q, 30 * Math.abs(q - ex)); else for (q = 0; q < H; q++) setze(q * W + ex, 30 * Math.abs(q - ey));
          effekt({ art: 'laser', i: e.i, waag: waag, farbe: lf, d: 560 });
          effekt({ art: 'licht', i: e.i, r: 1.3, d: 220 });
          (function (ox, oy, wg) {
            var nn = wg ? W : H;
            for (var s = 0; s < nn; s++) (function (s2) {
              var cx2 = wg ? s2 : ox, cy2 = wg ? oy : s2, mm = mitte(cy2 * W + cx2);
              spaeter(30 * Math.abs(s2 - (wg ? ox : oy)), function () {
                funke(mm[0], mm[1], '#fff6c8', 2, 'punkt', { hell: true, v: 1.1, winkel: wg ? -Math.PI / 2 : 0, streu: 0.9, hoch: 0, l: 0.6 }); funke(mm[0], mm[1], '#fff6c8', 2, 'punkt', { hell: true, v: 1.1, winkel: wg ? Math.PI / 2 : Math.PI, streu: 0.9, hoch: 0, l: 0.6 });
                /* Funkenschweife quer zum Strahl */
                funke(mm[0], mm[1], [lf, '#ffffff'], 2, 'streif', { hell: true, v: 2.6, g: 0.8, winkel: wg ? -Math.PI / 2 : 0, streu: 1.1, hoch: 0, schwer: 0.3, l: 0.45 });
                funke(mm[0], mm[1], [lf, '#ffffff'], 2, 'streif', { hell: true, v: 2.6, g: 0.8, winkel: wg ? Math.PI / 2 : Math.PI, streu: 1.1, hoch: 0, schwer: 0.3, l: 0.45 });
              });
            })(s);
            /* wo der Strahl auf den Rand trifft, blitzt es auf */
            [0, nn - 1].forEach(function (rd) { var rc = wg ? oy * W + rd : rd * W + ox; spaeter(30 * Math.abs(rd - (wg ? ox : oy)) + 20, function () { var mr = mitte(rc); effekt({ art: 'licht', i: rc, r: 1.5, d: 260 }); funke(mr[0], mr[1], [lf, '#fff6c8'], 6, 'streif', { hell: true, v: 2.2, g: 0.8, l: 0.45 }); }); });
          })(ex, ey, waag);
          welleDurch(e.i, 0.75, 30);
          schirm(lf, 0.16, 0);
          klang.spiele('laser', { pan: panVon(e.i) }); trefferStopp(50); wackeln(40);
          break;
        }
        case 'knall': {
          /* Knallbonbon: Feuerball, Druckwelle, Lichtstrahlen, bunte Splitter, Rauch – und die Nachbarn werden weggeschubst */
          var gross = e.r > 1, mk = mitte(e.i), fb = farbenUm(e.i, e.r + 1);
          for (q = 0; q < W * H; q++) { var dd = Math.max(Math.abs(q % W - ex), Math.abs(((q / W) | 0) - ey)); if (dd <= e.r + 1) setze(q, 40 * dd); }
          effekt({ art: 'feuerball', i: e.i, r: e.r, d: gross ? 640 : 480, oben: true });
          effekt({ art: 'welle', i: e.i, r: e.r, d: gross ? 720 : 520, oben: true });
          effekt({ art: 'welle', i: e.i, r: e.r * 0.6, d: gross ? 600 : 440, verz: 90, oben: true, duenn: true });
          effekt({ art: 'strahlen', i: e.i, r: e.r, d: gross ? 820 : 600, oben: true, dreh: Math.random() * 6 });
          effekt({ art: 'blitz', d: gross ? 240 : 150, staerke: gross ? 0.5 : 0.28, oben: true });
          funke(mk[0], mk[1], fb, gross ? 34 : 22, 'scherbe', { v: gross ? 2.6 : 2, g: 1.7, l: 1.3 });
          funke(mk[0], mk[1], '#fff2c0', gross ? 26 : 16, 'punkt', { v: 2.4, hell: true, l: 0.8 });
          funke(mk[0], mk[1], '#ffd9ec', gross ? 10 : 6, 'rauch', { v: 0.45, g: 3, l: 1.7, schwer: -0.06, hoch: 0.2 });
          /* Funkenregen mit Leuchtschweif und aufsteigende Glut */
          funke(mk[0], mk[1], ['#fff6c8', '#ffd75a', '#ffb070', '#ff8fc0'], gross ? 30 : 18, 'streif', { hell: true, v: gross ? 3.6 : 3, g: 0.9, l: 0.6, schwer: 0.45 });
          funke(mk[0], mk[1], ['#ffb347', '#ff7ab8', '#ffe08a'], gross ? 16 : 9, 'glut', { v: 0.9, g: 0.8, l: 1.7, schwer: -0.12, hoch: 0.5 });
          stoss(e.i, e.r + 2.3, gross ? 0.34 : 0.24);
          welleDurch(e.i, gross ? 1.35 : 0.95, 40, 40);
          schirm(gross ? '#ffb070' : '#ffcf8a', gross ? 0.42 : 0.24, gross ? 2 : 1);
          punch(gross ? 0.05 : 0.03);
          klang.spiele(gross ? 'knallGross' : 'knall', { pan: panVon(e.i) }); wackeln(gross ? 120 : 75); trefferStopp(gross ? 140 : 90);
          break;
        }
        case 'bunt': {
          /* Regenbogen: lädt sich auf, das Feld wird dunkler, dann schlagen Blitze in jedes Teil dieser Farbe */
          var tz = 26, ende = 160 + e.z.length * tz;
          e.z.forEach(function (c2, n2) { setze(c2, 160 + n2 * tz); });
          effekt({ art: 'aufladen', i: e.i, d: ende + 120 });
          effekt({ art: 'dunkel', d: ende + 420, st: 0.36 });
          effekt({ art: 'blitze', i: e.i, z: e.z, tz: tz, d: ende + 380 });
          effekt({ art: 'licht', i: e.i, r: 3.5, d: 380 });
          e.z.forEach(function (c2, n2) { spaeter(160 + n2 * tz, function () { var m2 = mitte(c2); funke(m2[0], m2[1], B.REGENBOGEN[n2 % 6], 5, 'punkt', { hell: true, v: 1.2, l: 0.7 }); funke(m2[0], m2[1], [B.REGENBOGEN[n2 % 6], '#ffffff'], 3, 'streif', { hell: true, v: 2.2, g: 0.7, l: 0.4 }); klang.spiele('zap', { nr: n2, pan: panVon(c2) }); }); });
          sog(mitte(e.i)[0], mitte(e.i)[1], B.REGENBOGEN, 14, 1.9);
          (function (ib) { spaeter(ende + 40, function () { var m3 = mitte(ib); effekt({ art: 'welle', i: ib, r: 3, d: 620, oben: true, bunt: true }); effekt({ art: 'blitz', d: 150, staerke: 0.26, oben: true }); funke(m3[0], m3[1], B.REGENBOGEN, 24, 'konfetti', { v: 2, l: 1.4 }); funke(m3[0], m3[1], B.REGENBOGEN, 18, 'streif', { hell: true, v: 3.2, g: 0.9, l: 0.55, schwer: 0.4 }); welleDurch(ib, 1.0, 34); schirm('bunt', 0.36, 1); wackeln(60); punch(0.025); }); })(e.i);
          klang.spiele('bunt'); trefferStopp(90);
          break;
        }
        case 'alles': {
          /* zwei Regenbögen: Wirbel, dann fegt eine Regenbogen-Welle über das ganze Feld */
          var ma = mitte(e.i);
          for (q = 0; q < W * H; q++) { var d2 = Math.abs(q % W - ex) + Math.abs(((q / W) | 0) - ey); setze(q, 380 + 30 * d2); }
          effekt({ art: 'dunkel', d: 1500, st: 0.5 });
          effekt({ art: 'aufladen', i: e.i, d: 420, gross: true });
          klang.spiele('bunt');
          (function (ia) {
            spaeter(380, function () {
              effekt({ art: 'blitz', d: 240, staerke: 0.34, oben: true });
              [0, 110, 220].forEach(function (v, k2) { effekt({ art: 'welle', i: ia, r: 7, d: 950, verz: v, oben: true, farbe: B.REGENBOGEN[k2 * 2] }); });
              effekt({ art: 'strahlen', i: ia, r: 6, d: 1150, oben: true, dreh: 0 });
              effekt({ art: 'feuerball', i: ia, r: 3, d: 720, oben: true });
              funke(ma[0], ma[1], B.REGENBOGEN, 60, 'konfetti', { v: 3.2, l: 1.8 });
              funke(ma[0], ma[1], '#ffffff', 30, 'punkt', { hell: true, v: 3, l: 0.9 });
              funke(ma[0], ma[1], B.REGENBOGEN, 40, 'streif', { hell: true, v: 4.2, g: 1, l: 0.7, schwer: 0.35 });
              funke(ma[0], ma[1], ['#ffb347', '#ff7ab8', '#9be8ff', '#ffe08a'], 18, 'glut', { v: 1.2, g: 0.9, l: 2, schwer: -0.1, hoch: 0.5 });
              welleDurch(ia, 1.7, 34); welleDurch(ia, 1.1, 34, 230);
              schirm('bunt', 0.62, 2);
              punch(0.07); wackeln(170); trefferStopp(180); klang.spiele('sturm');
            });
            /* zum Schluss rieselt Konfetti von oben über das ganze Feld */
            spaeter(720, function () { for (var kq = 0; kq < 46; kq++) funke((Math.random() * W) * Z, -Z * (0.2 + Math.random() * 0.8), B.REGENBOGEN, 1, 'konfetti', { v: 0.25, l: 2.4, schwer: 0.22, hoch: 0 }); });
          })(e.i);
          break;
        }
        case 'summ': klang.spiele('summ'); effekt({ art: 'summkreis', i: e.i, d: 300 }); break;
        case 'flug': if (e.nach >= 0) { setze(e.nach, 420); effekt({ art: 'flug', von: e.von, nach: e.nach, traegt: e.traegt, d: 430 }); } break;
        case 'loeffel': setze(e.i, 160); effekt({ art: 'emoji', i: e.i, z: '🥄', d: 420 }); klang.spiele('loeffel'); break;
        case 'besen': for (q = 0; q < W; q++) setze(ey * W + q, 40 * q); effekt({ art: 'besen', i: e.i, d: 40 * W + 300 }); klang.spiele('streifen'); break;
        case 'neu': klang.spiele('neu'); break;
        case 'boss': (function (eb) { var vb = verz[eb.i] !== undefined ? verz[eb.i] : 80; maxV = Math.max(maxV, vb); spaeter(vb, function () { bossGetroffen(eb.i, eb.n); }); })(e); break;
        case 'bossWeg': bossWegPlan = true; break;
      }
    }
    /* Teile, die nicht mehr da sind, platzen */
    var weg = [], neuIds = {};
    for (i = 0; i < W * H; i++) if (p.ID[i]) neuIds[p.ID[i]] = i;
    for (var id in teile) if (neuIds[id] === undefined && !teile[id].stirbt) weg.push(teile[id]);
    var summeX = 0, summeY = 0, n = 0;
    /* entsteht ein Sonderteil, fliegen die anderen Teile der Reihe zu ihm hin (werden „eingesaugt“) */
    var saug = {}, geburt = {};
    effs.forEach(function (x) { if (x.a !== 'neu') return; geburt[x.i] = x.x; effs.forEach(function (r2) { if (r2.a === 'reihe' && r2.z.indexOf(x.i) >= 0) r2.z.forEach(function (zc) { if (zc !== x.i) saug[zc] = x.i; }); }); });
    weg.forEach(function (t) {
      var c2 = Math.round(t.cy) * W + Math.round(t.cx), v = verz[c2] !== undefined ? verz[c2] : 0;
      maxV = Math.max(maxV, v);
      t.stirbt = true; summeX += t.cx; summeY += t.cy; n++;
      if (saug[c2] !== undefined && !v && !t.x) {
        (function (zc) {
          var zx = zc % W, zy = (zc / W) | 0, x0 = t.cx, y0 = t.cy;
          bewegung(170, function (u) { var e2 = u * u; t.cx = x0 + (zx - x0) * e2; t.cy = y0 + (zy - y0) * e2; t.sc = 1 - u * 0.5; t.al = u < 0.7 ? 1 : (1 - u) / 0.3; }, function () { delete teile[t.id]; });
        })(saug[c2]);
        return;
      }
      spaeter(v, function () {
        var m = mitte(c2), farbe = t.f >= 0 && SORTEN[t.f] ? SORTEN[t.f].farbe : '#ffffff';
        /* von einer Explosion erwischt: mehr und größere Splitter */
        if (v) { funke(m[0], m[1], farbe, 5, 'scherbe', { v: 1.4, g: 1.3 }); funke(m[0], m[1], '#fff6d8', 2, 'punkt', { hell: true, v: 1.2, l: 0.6 }); }
        else { funke(m[0], m[1], farbe, 5); funke(m[0], m[1], farbe, 4, 'scherbe', { g: 1.05 }); }
        if (t.f === K.BUNT) funke(m[0], m[1], '#ffffff', 10, 'stern');
        effekt({ art: 'plopp', i: c2, farbe: farbe, d: 240 });
        /* saftig: erst kurz aufpumpen, dann zerplatzen */
        bewegung(220, function (u) {
          if (u < 0.28) { t.sc = 1 + u / 0.28 * 0.2; t.al = 1; }
          else { var q = (u - 0.28) / 0.72; t.sc = 1.2 * (1 - q * q * 0.85); t.al = 1 - q; }
        }, function () { delete teile[t.id]; });
      });
    });
    if (weg.length) klang.spiele('plopp', { k: p.k || 1 });
    stoesseAus();
    /* Sonderteile, die neu entstanden sind: nach dem Einsaugen leuchtet es auf */
    for (i = 0; i < W * H; i++) {
      var id2 = p.ID[i]; if (!id2) continue;
      var t2 = teile[id2];
      if (t2 && (t2.x !== p.X[i] || t2.f !== p.F[i])) {
        (function (tt, ff, xx, cc) {
          var v2 = verz[cc] || 0, gb = geburt[cc] !== undefined && !v2;
          spaeter(gb ? 175 : v2 + 60, function () {
            tt.f = ff; tt.x = xx; tt.puls = jetzt; var m2 = mitte(cc);
            funke(m2[0], m2[1], '#fff6b0', gb ? 14 : 10, 'stern', gb ? { v: 1.3 } : null);
            if (gb) { effekt({ art: 'welle', i: cc, r: 0.2, d: 420, oben: true, duenn: true }); effekt({ art: 'licht', i: cc, r: 2.2, d: 360 }); effekt({ art: 'strahlen', i: cc, r: 0.1, d: 520, oben: true, dreh: Math.random() * 6, klein: true }); }
          });
        })(t2, p.F[i], p.X[i], i);
      }
    }
    /* Hindernisse und Sirup */
    for (i = 0; i < W * H; i++) {
      if (p.B[i] !== anz.B[i] || p.L[i] !== anz.L[i] || p.G[i] !== anz.G[i]) (function (c3) {
        var v3 = verz[c3] !== undefined ? verz[c3] : 0;
        maxV = Math.max(maxV, v3);
        spaeter(v3, function () {
          var m3 = mitte(c3);
          if (p.B[c3] !== anz.B[c3]) {
            if (anz.B[c3] === K.BOSS) { /* der Topf platzt für sich (bossBesiegt) */ }
            else if (anz.B[c3] === K.TUETE) { funke(m3[0], m3[1], '#ffd98a', 10, 'stern'); funke(m3[0], m3[1], '#5fe0ee', 6, 'splitter'); funke(m3[0], m3[1], '#ff5a8a', 6, 'splitter'); effekt({ art: 'licht', i: c3, r: 1.6, d: 320 }); klang.spiele('paeckchen'); }
            else if (anz.B[c3] === K.KAR) { funke(m3[0], m3[1], '#c8782c', 10); klang.spiele('karamell'); }
            else { funke(m3[0], m3[1], '#e9f6ff', 9, 'splitter'); funke(m3[0], m3[1], '#b4d8f0', 5, 'splitter'); klang.spiele('kandis'); }
            anz.B[c3] = p.B[c3];
          }
          if (p.L[c3] !== anz.L[c3]) { funke(m3[0], m3[1], '#ffd6ee', 12, 'puff'); klang.spiele('watte'); anz.L[c3] = p.L[c3]; }
          if (p.G[c3] !== anz.G[c3]) { funke(m3[0], m3[1], '#ff6eb4', 6, 'tropfen'); klang.spiele('sirup'); anz.G[c3] = p.G[c3]; }
        });
      })(i);
    }
    /* Punkte schweben hoch */
    var punkte = p.punkte - (letztePunkte || 0); letztePunkte = p.punkte;
    if (punkte > 0 && n) { var px = (summeX / n + 0.5) * Z, py = (summeY / n + 0.5) * Z + (zugKracher ? Z * 1.5 : 0); spaeter(maxV > 400 ? maxV * 0.75 : Math.min(maxV, 250), function () { text(px, py, '+' + St.zahl(punkte), (p.k || 1) > 2 || punkte >= 500 ? 'gold' : '#ffffff', punkte >= 2000 ? 0.72 : punkte >= 500 ? 0.56 : 0.44); }); }
    var extra = effs.some(function (x) { return x.a === 'flug'; }) ? 450 : 0;
    var dauerK = Math.max(maxV + 230, extra + 120, effs.some(function (x) { return x.a === 'bunt' || x.a === 'alles'; }) ? maxV + 330 : 0);
    if (bossWegPlan) { spaeter(maxV + 140, bossBesiegt); dauerK = Math.max(dauerK, maxV + 950); }
    return dauerK;
  }
  var letztePunkte = S.punkte;
  /* Nachfallen: auf vorgegebenen Wegen, mit Schwung, am Ende kurz federn */
  function phFall(p) {
    var maxD = 0;
    for (var id in p.wege) {
      var w = p.wege[id], t = teiles(id, p, w);
      if (!t) continue;
      var laenge = 0; for (var k = 1; k < w.length; k++) laenge += Math.hypot(w[k][0] - w[k - 1][0], w[k][1] - w[k - 1][1]);
      var dauer = 1000 * Math.sqrt(2 * laenge / 70) + 30;
      maxD = Math.max(maxD, dauer + 90);
      (function (tt, ww, gesamt, dd) {
        tt.cx = ww[0][0]; tt.cy = ww[0][1];
        bewegung(dd, function (u) {
          var s = u * u * gesamt, k2 = 1;
          while (k2 < ww.length - 1) { var seg = Math.hypot(ww[k2][0] - ww[k2 - 1][0], ww[k2][1] - ww[k2 - 1][1]); if (s <= seg) break; s -= seg; k2++; }
          var a = ww[k2 - 1], b = ww[k2], segL = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q = Math.min(1, s / segL);
          tt.cx = a[0] + (b[0] - a[0]) * q; tt.cy = a[1] + (b[1] - a[1]) * q;
        }, function () {
          var e = ww[ww.length - 1]; tt.cx = e[0]; tt.cy = e[1];
          /* federnd aufsetzen: erst quetschen, dann kurz strecken, ausschwingen – je tiefer der Fall, desto mehr */
          var hart = Math.min(0.25, 0.1 + gesamt * 0.03);
          bewegung(240, function (u) { tt.squash = Math.sin(u * Math.PI * 2.2) * hart * (1 - u); }, function () { tt.squash = 0; });
        });
      })(t, w, laenge, dauer);
    }
    return maxD;
  }
  function teiles(id, p, w) {
    var t = teile[id];
    if (t) return t;
    var end = w[w.length - 1], c3 = end[1] * W + end[0];
    return neuesTeil(+id, p.F[c3], p.X[c3], w[0][0], w[0][1]);
  }
  function phRaus(p) {
    klang.spiele('paeckchen');
    p.raus.forEach(function (r) {
      var t = teile[r.id]; if (!t) return;
      t.stirbt = true;
      var m = mitte(r.i); funke(m[0], m[1], '#ffe14d', 14, 'stern');
      var y0 = t.cy;
      bewegung(420, function (u) { t.cy = y0 + u * 0.8; t.al = 1 - u; t.sc = 1 + u * 0.2; }, function () { delete teile[t.id]; });
    });
    return 440;
  }
  function phKaramell(p) {
    klang.spiele('karamell');
    var t = null; for (var id in teile) { var tt = teile[id]; if (Math.round(tt.cy) * W + Math.round(tt.cx) === p.nach && !tt.stirbt) t = tt; }
    if (t) { t.stirbt = true; bewegung(250, function (u) { t.al = 1 - u; }, function () { delete teile[t.id]; }); }
    spaeter(120, function () { anz.B[p.nach] = K.KAR; var m = mitte(p.nach); funke(m[0], m[1], '#c8782c', 8); wachsKaramell = { i: p.nach, t0: jetzt }; });
    return 420;
  }
  var wachsKaramell = null;
  /* ───────── Endgegner: getroffen, besiegt, wirft Kandis ───────── */
  function bossGetroffen(i, n) {
    if (!bossA || bossA.wegT) return;
    bossA.hp = Math.max(0, bossA.hp - n); bossA.autschT = jetzt;
    var m = mitte(i); funke(m[0], m[1], '#b8ff3a', 5, 'tropfen'); funke(m[0], m[1], '#ffd98a', 3, 'stern');
    klang.spiele('kandis'); klang.spiele('karamell');
    /* mehrere Treffer kurz hintereinander: eine gemeinsame Zahl */
    bossA.sammel += n;
    if (!bossA.sammelPlan) {
      bossA.sammelPlan = true;
      spaeter(150, function () { if (!bossA) return; var bm = bossMitte(); text(bm[0] + (Math.random() - 0.5) * Z * 0.9, bm[1] - Z * 1.1, '−' + bossA.sammel, '#ff7a94', bossA.sammel >= 5 ? 0.7 : 0.52); bossA.sammel = 0; bossA.sammelPlan = false; });
    }
    if (!bossA.wutGesagt && bossA.hp > 0 && bossA.hp * 2 <= bossA.max) { bossA.wutGesagt = true; spaeter(350, function () { if (!S.ende) hinweis('😠 Don Agrio se pone furioso – ¡ahora lanza más seguido!', 2200); }); }
  }
  function bossBesiegt() {
    if (!bossA || bossA.wegT) return;
    bossA.wegT = jetzt; bossA.hp = 0;
    var bm = bossMitte(), bz = bossZelle();
    funke(bm[0], bm[1], '#b8ff3a', 36, 'tropfen'); funke(bm[0], bm[1], '#ffd98a', 28, 'stern'); funke(bm[0], bm[1], ['#c070ff', '#8a2be2', '#b8ff3a', '#ffd75a'], 30, 'scherbe', { v: 2.8, g: 2.2, l: 1.5 });
    effekt({ art: 'feuerball', i: bz, r: 3, d: 760, oben: true }); effekt({ art: 'welle', i: bz, r: 4, d: 900, oben: true }); effekt({ art: 'strahlen', i: bz, r: 4, d: 1100, oben: true, dreh: 0 }); effekt({ art: 'licht', i: bz, r: 5.5, d: 620 }); effekt({ art: 'blitz', d: 320, staerke: 0.6, oben: true }); punch(0.06);
    wackeln(150); trefferStopp(220); klang.spiele('alles');
    spaeter(260, function () { text(bm[0], bm[1] - Z * 0.3, '¡Vencido!', 'gold', 0.95); });
    /* die Bühne verschwindet – darunter liegen wieder normale Felder */
    spaeter(420, function () { if (!tot) { baueHintergrund(); weck(); } });
  }
  function phBossWurf(p) {
    if (!bossA || bossA.wegT) return 0;
    bossA.wurfT = jetzt; klang.spiele('summ');
    var bm = bossMitte(), oben = [bm[0], bm[1] - Z * 1.05];
    p.nach.forEach(function (c2, k2) {
      var ziel = mitte(c2), v = 140 + k2 * 80;
      effekt({ art: 'tropfenflug', von: oben, nach: ziel, d: 440, verz: v });
      spaeter(v + 440, function () {
        var t = null; for (var id in teile) { var tt = teile[id]; if (Math.round(tt.cy) * W + Math.round(tt.cx) === c2 && !tt.stirbt) t = tt; }
        if (t) { t.stirbt = true; bewegung(200, function (u) { t.al = 1 - u; t.sc = 1 - u * 0.4; }, function () { delete teile[t.id]; }); }
        anz.B[c2] = 1; wachsKruste[c2] = jetzt; funke(ziel[0], ziel[1], '#b8ff3a', 9, 'tropfen'); klang.spiele('kandis');
      });
    });
    if (!bossA.wurfGesagt) { bossA.wurfGesagt = true; spaeter(300, function () { if (!S.ende) hinweis('¡Don Agrio lanza terrones de azúcar! Haz combinaciones al lado y se rompen.', 2600); }); }
    return 140 + p.nach.length * 80 + 560;
  }
  /* wohin der Sauertopf schaut: zum Finger, zum letzten Zug – sonst gemütlich umher */
  function blickZiel() {
    var ziel = auswahl >= 0 ? auswahl : (jetzt - letzterZugT < 2600 ? letzterZugOrt : -1);
    if (ziel >= 0) { var m = mitte(ziel), bm = bossMitte(), dx = m[0] - bm[0], dy = m[1] - bm[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; }
    return [Math.sin(jetzt / 1700) * 0.75, 0.1 + Math.sin(jetzt / 2300) * 0.35];
  }
  function zeichneBoss() {
    var b = bossA, cx = (b.x + b.g / 2) * Z, cy = (b.y + b.g / 2) * Z, gr = b.g * Z * 1.04, t = jetzt;
    var sc = 1 + Math.sin(t / 520) * 0.016, dy = 0, rot = 0, al = 1;
    var wut = b.hp * 2 <= b.max ? 0.32 + 0.18 * Math.sin(t / 150) : 0;
    var au = Math.max(0, 1 - (t - b.autschT) / 300);
    if (au > 0) { sc *= 1 + au * 0.06; rot = Math.sin(t / 22) * 0.05 * au; }
    /* Auftritt: plumpst von oben herein und federt */
    var iu = (uhr() - b.introT) / 560;
    if (iu < 1) { var e1 = 1 - Math.pow(1 - Math.min(1, iu / 0.7), 3); dy = -(1 - e1) * Z * 4; if (iu > 0.7) { var e2 = (iu - 0.7) / 0.3; sc *= 1 + Math.sin(e2 * Math.PI) * 0.07; } }
    if (!b.gelandet && iu >= 0.7) { b.gelandet = true; wackeln(70); klang.spiele('knall'); funke(cx, (b.y + b.g) * Z - Z * 0.2, '#ffd98a', 14, 'stern'); }
    var wu = (t - b.wurfT) / 440; if (wu >= 0 && wu < 1) { dy -= Math.sin(wu * Math.PI) * Z * 0.35; sc *= 1 + Math.sin(wu * Math.PI) * 0.07; }
    if (b.wegT) { var q = Math.min(1, (t - b.wegT) / 650); sc *= 1 + q * 0.55; al = 1 - q * q; rot = Math.sin(q * 34) * 0.12 * (1 - q); }
    var ziel = blickZiel(); b.blick[0] += (ziel[0] - b.blick[0]) * 0.14; b.blick[1] += (ziel[1] - b.blick[1]) * 0.14;
    var zu = 0, bz = (uhr() + b.x * 977) % 3900; if (bz < 150) zu = Math.sin(bz / 150 * Math.PI);
    c.save();
    /* weicher Schatten am Boden */
    c.globalAlpha = 0.5 * al * (iu < 1 ? Math.min(1, iu) : 1); c.fillStyle = 'rgba(10,0,22,.85)';
    c.beginPath(); c.ellipse(cx, (b.y + b.g) * Z - Z * 0.14, gr * 0.34, Z * 0.15, 0, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 1;
    /* wütend: rotes Glühen dahinter */
    if (wut && !b.wegT) { var gg = c.createRadialGradient(cx, cy, Z * 0.3, cx, cy, gr * 0.62); gg.addColorStop(0, 'rgba(255,50,60,' + (0.4 * wut) + ')'); gg.addColorStop(1, 'rgba(255,50,60,0)'); c.fillStyle = gg; c.fillRect(cx - gr, cy - gr, gr * 2, gr * 2); }
    c.globalAlpha = al; c.translate(cx, cy + dy); c.rotate(rot); c.scale(sc, sc);
    B.maleBoss(c, 0, -Z * 0.06, gr, { blick: b.blick, autsch: au, wut: b.wegT ? 0 : wut, zu: zu });
    c.restore();
    if (!b.wegT) zeichneBossLeiste(b);
  }
  /* Lebensleiste: goldgefasst auf dem Topf-Fuß, rot wenn wütend; ein heller Rest zeigt, was gerade abging */
  function zeichneBossLeiste(b) {
    var x0 = (b.x + 0.3) * Z, w = (b.g - 0.6) * Z, hh = Z * 0.26, y0 = (b.y + b.g) * Z - hh - Z * 0.05, q = b.hp / b.max;
    b.spur += (b.hp - b.spur) * 0.06; if (Math.abs(b.spur - b.hp) < 0.02) b.spur = b.hp;
    c.save();
    c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = Z * 0.12; c.shadowOffsetY = Z * 0.03;
    c.fillStyle = 'rgba(22,6,34,.92)'; c.beginPath(); B.rundeck(c, x0, y0, w, hh, hh / 2); c.fill();
    c.shadowColor = 'transparent';
    var rg = c.createLinearGradient(0, y0, 0, y0 + hh); rg.addColorStop(0, '#fff1c4'); rg.addColorStop(0.5, '#e2b465'); rg.addColorStop(1, '#8a5a24');
    c.lineWidth = Math.max(1.2, Z * 0.035); c.strokeStyle = rg; c.stroke();
    var iw = w - hh * 0.24, ix = x0 + hh * 0.12, iy = y0 + hh * 0.14, ih = hh * 0.72;
    if (b.spur > b.hp) { c.fillStyle = 'rgba(255,240,220,.85)'; c.beginPath(); B.rundeck(c, ix, iy, Math.max(ih, iw * b.spur / b.max), ih, ih / 2); c.fill(); }
    if (q > 0) {
      var fg = c.createLinearGradient(0, iy, 0, iy + ih);
      if (q > 0.5) { fg.addColorStop(0, '#efff9a'); fg.addColorStop(0.5, '#8fd81c'); fg.addColorStop(1, '#3e8a00'); }
      else { fg.addColorStop(0, '#ffc09a'); fg.addColorStop(0.5, '#ff4a4a'); fg.addColorStop(1, '#a8101c'); }
      c.fillStyle = fg; c.beginPath(); B.rundeck(c, ix, iy, Math.max(ih, iw * q), ih, ih / 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); B.rundeck(c, ix + ih * 0.3, iy + ih * 0.12, Math.max(ih * 0.4, iw * q - ih * 0.6), ih * 0.28, ih * 0.14); c.fill();
    }
    c.font = Math.round(hh * 0.86) + 'px ' + St.TITEL; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = Z * 0.06; c.strokeStyle = 'rgba(30,4,30,.9)'; c.lineJoin = 'round';
    c.strokeText(String(b.hp), x0 + w / 2, y0 + hh * 0.54); c.fillStyle = '#fff'; c.fillText(String(b.hp), x0 + w / 2, y0 + hh * 0.54);
    c.restore();
  }
  /* Teile verwandeln sich: beim Regenbogen-Kombi trifft jedes ein Blitz, beim Naschfest fliegt eine Sternschnuppe
     von der Züge-Anzeige hinein */
  var festGesagt = false;
  function phVerwandeln(p) {
    var liste = [], bunt = null, i;
    (p.eff || []).forEach(function (x) { if (x.a === 'bunt' && x.wird) bunt = x; });
    for (i = 0; i < W * H; i++) {
      var t = teile[p.ID[i]]; if (!t) continue;
      if (t.x !== p.X[i] || t.f !== p.F[i]) liste.push([t, p.F[i], p.X[i], i]);
    }
    if (bunt) liste.sort(function (a, b) { return bunt.z.indexOf(a[3]) - bunt.z.indexOf(b[3]); });
    var schritt = p.fest ? 85 : bunt ? 40 : 25, start = bunt ? 160 : p.fest ? 420 : 0;
    if (bunt) {
      var ende = start + liste.length * schritt;
      effekt({ art: 'aufladen', i: bunt.i, d: ende + 160 });
      effekt({ art: 'dunkel', d: ende + 700, st: 0.4 });
      effekt({ art: 'blitze', i: bunt.i, z: liste.map(function (x) { return x[3]; }), tz: schritt, d: ende + 420 });
      klang.spiele('bunt');
    }
    var von = null;
    if (p.fest) {
      if (!festGesagt) { festGesagt = true; kracher('¡Fiesta dulce!'); }
      var rz = zuegeEl.getBoundingClientRect(), rf = feld.getBoundingClientRect();
      von = [(rz.left + rz.width / 2 - rf.left) * dpr - fxX, (rz.top + rz.height / 2 - rf.top) * dpr - fxY];
    }
    liste.forEach(function (x, n) {
      var v = start + n * schritt;
      if (p.fest) effekt({ art: 'sternflug', von: von, nach: mitte(x[3]), d: 420, verz: n * schritt, oben: true });
      (function (tt, ff, xx, cc) {
        spaeter(v, function () {
          tt.f = ff; tt.x = xx; tt.puls = jetzt; var m = mitte(cc);
          funke(m[0], m[1], '#fff6b0', p.fest ? 9 : 6, 'stern');
          if (bunt) { funke(m[0], m[1], B.REGENBOGEN[n % 6], 4, 'punkt', { hell: true, l: 0.6 }); klang.spiele('zap', { nr: n }); }
          else klang.spiele(p.fest ? 'fest' : 'neu', { nr: n });
          if (p.fest) effekt({ art: 'licht', i: cc, r: 1.4, d: 260 });
        });
      })(x[0], x[1], x[2], x[3]);
    });
    return start + liste.length * schritt + (bunt ? 260 : 200);
  }
  function syncZuZustand() {
    var neu = {};
    for (var i = 0; i < W * H; i++) {
      var id = S.ID[i]; if (!id) continue;
      var t = teile[id] || neuesTeil(id, S.F[i], S.X[i], i % W, (i / W) | 0);
      t.f = S.F[i]; t.x = S.X[i]; t.cx = i % W; t.cy = (i / W) | 0; t.sc = 1; t.al = 1; t.stirbt = false; t.squash = 0; t.ox = 0; t.oy = 0; t.rot = 0;
      neu[id] = t;
    }
    teile = neu;
    anz = { B: S.B.slice(), G: S.G.slice(), L: S.L.slice() };
    letztePunkte = S.punkte;
    anzeigeAus({ zuege: S.zuege, punkte: S.punkte, rest: S.ziele.map(function (z2) { return K.rest(S, z2); }) });
  }

  /* ───────── Anzeige oben ───────── */
  var fuenfGesagt = S.zuege <= 5;
  function anzeigeAus(p) {
    zuegeB.textContent = String(p.zuege);
    if (p.zuege === 5 && !fuenfGesagt && !S.ende) { fuenfGesagt = true; spaeter(500, function () { if (!S.ende && !modus) hinweis('⏳ ¡Solo quedan 5 jugadas!', 1800); }); }
    zuegeEl.classList.toggle('nw-knapp', p.zuege <= 3 && !S.ende);
    S.ziele.forEach(function (zl, k) {
      var r = p.rest[k], Z2 = zielEls[k];
      if (Z2.alt !== r) {
        Z2.b.textContent = zielZahl(zl, r);
        Z2.el.classList.toggle('nw-ok', r <= 0);
        if (Z2.alt >= 0) { Z2.el.classList.remove('nw-tick'); void Z2.el.offsetWidth; Z2.el.classList.add('nw-tick'); }
        Z2.alt = r;
      }
    });
    pFuell.style.width = Math.min(100, p.punkte / pMax * 100) + '%';
    pText.textContent = St.zahl(p.punkte);
    pSterne.forEach(function (s, k) {
      var an = k === 0 ? K.geschafft(S) || S.ende === 'sieg' : p.punkte >= sterneGrenze[k];
      if (an && !s.classList.contains('nw-an')) { s.classList.add('nw-an'); if (k) klang.spiele('stern', { nr: k }); }
    });
  }

  /* ───────── Zeichnen ───────── */
  var hinweisZug = null, hinweisAb = 0, auswahl = -1, wackelBis = 0, wackelStaerke = 0;
  function wackeln(ms) { frisch(); wackelBis = jetzt + ms * 3; wackelStaerke = Math.min(1, ms / 80); if (d.einst.wackeln && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) try { navigator.vibrate(Math.min(60, ms)); } catch (e) {} }
  function zeichne() {
    if (!hg) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height);
    var sx = 0, sy = 0, ps = 1;
    if (jetzt < wackelBis) { var st = (wackelBis - jetzt) / 300 * wackelStaerke * Z * 0.11; sx = (Math.random() - 0.5) * st; sy = (Math.random() - 0.5) * st; }
    if (punchS) { var pu0 = (jetzt - punchT) / 340; if (pu0 < 1) ps = 1 + punchS * Math.sin(Math.min(1, pu0 * 1.6) * Math.PI) * (1 - pu0 * 0.5); else punchS = 0; }
    c.setTransform(ps, 0, 0, ps, sx + (1 - ps) * cv.width / 2, sy + (1 - ps) * cv.height / 2);
    c.drawImage(hg, 0, 0);
    c.translate(RZ, RZ);
    var i, x, y;
    /* Sirup */
    for (i = 0; i < W * H; i++) if (anz.G[i]) B.maleSirup(c, anz.G[i], (i % W) * Z, ((i / W) | 0) * Z, Z);
    /* Auswahl */
    if (auswahl >= 0) {
      x = (auswahl % W) * Z; y = ((auswahl / W) | 0) * Z;
      c.save(); c.fillStyle = 'rgba(255,255,255,' + (0.45 + 0.2 * Math.sin(jetzt / 160)) + ')'; c.beginPath(); B.rundeck(c, x + 0.03 * Z, y + 0.03 * Z, 0.94 * Z, 0.94 * Z, 0.2 * Z); c.fill(); c.restore();
    }
    /* Teile (nur innerhalb des Felds sichtbar – so tauchen neue oben aus dem Rand auf) */
    c.save(); c.clip(clip);
    var liste = [];
    for (var id in teile) liste.push(teile[id]);
    liste.sort(function (a, b) { return (a.stirbt ? 1 : 0) - (b.stirbt ? 1 : 0); });
    var hz = hinweisZug && !busy && jetzt > hinweisAb ? hinweisZug : null;
    for (var k = 0; k < liste.length; k++) {
      var t = liste[k];
      if (t.al <= 0.01 || t.sc <= 0.01) continue;
      var bild = B.teilBild(t.f, t.x, gr), cx = (t.cx + 0.5 + (t.ox || 0)) * Z, cy = (t.cy + 0.5 + (t.oy || 0)) * Z, sc = t.sc, rot = t.rot || 0;
      if (t.puls) { var pu = (jetzt - t.puls) / 380; if (pu < 1) sc *= 1 + Math.sin(pu * Math.PI) * 0.3; else t.puls = 0; }
      /* Druckwellen: das Teil hüpft kurz nach außen und wird dabei größer */
      var wsum = 0, wox = 0, woy = 0;
      for (var wk = 0; wk < wellen.length; wk++) {
        var wv = wellen[wk], wdx = t.cx - wv.x, wdy = t.cy - wv.y, wdd = Math.hypot(wdx, wdy), wlt = jetzt - wv.t0 - wdd * wv.ms, wln = 280 * tempo;
        if (wlt > 0 && wlt < wln) {
          var wst = Math.sin(wlt / wln * Math.PI) * wv.k / (1 + wdd * 0.07);
          wsum += wst; if (wdd) { wox += wdx / wdd * wst; woy += wdy / wdd * wst; }
        }
      }
      if (wsum > 0) {
        var wkap = Math.min(1, 1.2 / wsum);   /* nie mehr als ein kräftiger Hüpfer, auch wenn Wellen sich überlagern */
        sc *= 1 + wsum * wkap * 0.24; cx += wox * wkap * 0.14 * Z; cy += (woy * wkap * 0.14 - wsum * wkap * 0.08) * Z;
      }
      var cell = Math.round(t.cy) * W + Math.round(t.cx);
      if (hz && (cell === hz[0] || cell === hz[1]) && !t.stirbt) { rot = Math.sin(jetzt / 90) * 0.16; sc *= 1.06 + Math.sin(jetzt / 180) * 0.04; }
      if (cell === auswahl && !busy) sc *= 1.08 + Math.sin(jetzt / 140) * 0.03;
      if (t.x === K.REGEN && !t.stirbt) rot += Math.sin(jetzt / 500) * 0.08;
      if (t.x === K.HUMMEL && !t.stirbt) cy += Math.sin(jetzt / 220 + t.id) * Z * 0.03;
      /* beim Quetschen bleibt die Unterkante stehen – so sieht es nach echtem Aufsetzen aus */
      c.save(); c.globalAlpha = t.al; c.translate(cx, cy + (t.squash || 0) * 0.42 * Z);
      if (rot) c.rotate(rot);
      var sqy = 1 - (t.squash || 0), sqx = 1 + (t.squash || 0) * 0.6;
      c.scale(sc * sqx, sc * sqy);
      c.drawImage(bild, -bild.width / 2, -bild.height / 2);
      c.restore();
    }
    c.restore();
    /* Blöcke und Watte */
    for (i = 0; i < W * H; i++) {
      x = (i % W + 0.5) * Z; y = (((i / W) | 0) + 0.5) * Z;
      if (anz.B[i] && anz.B[i] !== K.BOSS) {
        var bb = anz.B[i] === K.KAR ? B.bild('karamell', 0, gr) : anz.B[i] === K.TUETE ? B.bild('tuete', 0, gr) : B.bild('kandis', anz.B[i], gr), bsc = 1;
        if (wachsKaramell && wachsKaramell.i === i) { var wu = (jetzt - wachsKaramell.t0) / 300; if (wu < 1) bsc = 0.3 + 0.7 * wu + Math.sin(wu * Math.PI) * 0.15; else wachsKaramell = null; }
        if (wachsKruste[i]) { var ku = (jetzt - wachsKruste[i]) / 320; if (ku < 1) bsc = 0.2 + 0.8 * ku + Math.sin(ku * Math.PI) * 0.22; else delete wachsKruste[i]; }
        c.save(); c.translate(x, y); c.scale(bsc, bsc); c.drawImage(bb, -bb.width / 2, -bb.height / 2); c.restore();
      }
      if (anz.L[i]) { var wb = B.bild('watte', 0, gr); c.drawImage(wb, x - wb.width / 2, y - wb.height / 2); }
    }
    if (bossA && (!bossA.wegT || jetzt - bossA.wegT < 700)) zeichneBoss();
    /* bei großen Wirkungen wird das Feld kurz dunkler – das Licht der Effekte strahlt dann umso mehr */
    var dim = 0;
    for (var kd = 0; kd < effekte.length; kd++) { var ed = effekte[kd]; if (ed.art !== 'dunkel') continue; var ud = (jetzt - ed.t0) / ed.d; if (ud >= 0 && ud < 1) dim = Math.max(dim, ed.st * Math.min(1, ud * 6, (1 - ud) * 3.5)); }
    if (dim > 0.005) { c.save(); c.fillStyle = 'rgba(10,2,24,' + dim.toFixed(3) + ')'; c.fill(clip); c.restore(); }
    zeichneEffekte(c, false);
    zeichneFx(sx, sy);
  }
  /* obere Effekt-Ebene: nur zeichnen, wenn dort etwas los ist (Akku) */
  function zeichneFx(sx, sy) {
    var was = funken.length || texte.length || effekte.some(function (e) { return e.oben; });
    if (!was && !fxDreckig) return;
    fc.setTransform(1, 0, 0, 1, 0, 0); fc.clearRect(0, 0, fx.width, fx.height);
    fxDreckig = !!was;
    if (!was) return;
    fc.setTransform(1, 0, 0, 1, fxX + sx, fxY + sy);
    zeichneEffekte(fc, true); zeichneFunken(fc); zeichneTexte(fc);
  }
  function zeichneEffekte(c, oben) {
    for (var k = effekte.length - 1; k >= 0; k--) {
      var e = effekte[k];
      if (!!e.oben !== oben) continue;
      var u = (jetzt - e.t0) / e.d;
      if (u < 0) continue;
      if (u >= 1) { effekte.splice(k, 1); continue; }
      var m = e.i !== undefined ? mitte(e.i) : null;
      c.save();
      switch (e.art) {
        case 'dunkel': break;
        case 'laser': {
          /* Laserstrahl: zwei glühende Köpfe rasen nach außen, dahinter ein heller Kern mit farbigem Schein */
          var lms = (jetzt - e.t0) / tempo, kopf = lms / 30 + 0.5, weite = (e.waag ? W : H) + 0.6, lang = Math.min(kopf, weite) * Z;
          var la = u < 0.5 ? 1 : Math.max(0, (1 - u) / 0.5), dick = Z * (0.6 - u * 0.32);
          c.globalCompositeOperation = 'lighter';
          c.translate(m[0], m[1]); if (!e.waag) c.rotate(Math.PI / 2);
          var lg1 = c.createLinearGradient(0, -dick, 0, dick);
          lg1.addColorStop(0, B.rgba(e.farbe, 0)); lg1.addColorStop(0.5, B.rgba(e.farbe, 0.6 * la)); lg1.addColorStop(1, B.rgba(e.farbe, 0));
          c.fillStyle = lg1; c.fillRect(-lang, -dick, 2 * lang, 2 * dick);
          var kd2 = dick * 0.32, lg2 = c.createLinearGradient(0, -kd2, 0, kd2);
          lg2.addColorStop(0, 'rgba(255,255,255,0)'); lg2.addColorStop(0.5, 'rgba(255,255,236,' + la.toFixed(3) + ')'); lg2.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = lg2; c.fillRect(-lang, -kd2, 2 * lang, 2 * kd2);
          if (kopf < weite) [-1, 1].forEach(function (s) {
            var hx = s * lang, hr = Z * 0.75, hg2 = c.createRadialGradient(hx, 0, 0, hx, 0, hr);
            hg2.addColorStop(0, 'rgba(255,255,255,1)'); hg2.addColorStop(0.3, B.rgba(e.farbe, 0.85)); hg2.addColorStop(1, B.rgba(e.farbe, 0));
            c.fillStyle = hg2; c.fillRect(hx - hr, -hr, 2 * hr, 2 * hr);
            c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(hx - s * Z * 0.3, 0, Z * 0.55, Z * 0.07, 0, 0, Math.PI * 2); c.fill();
          });
          break;
        }
        case 'feuerball': {
          var fw = 1 - Math.pow(1 - Math.min(1, u * 3.2), 3), fr = Z * (0.45 + (e.r + 1.25) * fw), fa = u < 0.15 ? 1 : Math.max(0, 1 - (u - 0.15) / 0.85);
          var fg = c.createRadialGradient(m[0], m[1], 0, m[0], m[1], fr);
          fg.addColorStop(0, 'rgba(255,255,255,' + fa.toFixed(3) + ')'); fg.addColorStop(0.22, 'rgba(255,244,196,' + (0.92 * fa).toFixed(3) + ')');
          fg.addColorStop(0.5, 'rgba(255,176,120,' + (0.6 * fa).toFixed(3) + ')'); fg.addColorStop(0.78, 'rgba(255,96,160,' + (0.25 * fa).toFixed(3) + ')'); fg.addColorStop(1, 'rgba(255,80,160,0)');
          c.globalCompositeOperation = 'lighter'; c.fillStyle = fg; c.beginPath(); c.arc(m[0], m[1], fr, 0, Math.PI * 2); c.fill();
          break;
        }
        case 'welle': {
          /* Druckwelle: heller Ring, der schnell wächst und dabei dünner wird */
          var ww = 1 - Math.pow(1 - u, 2.2), wr = Z * (0.4 + (e.r + 2.6) * ww), wa = 1 - u;
          c.globalCompositeOperation = 'lighter';
          var wf = e.farbe || (e.bunt ? B.REGENBOGEN[Math.floor(u * 12) % 6] : '#fff6dc');
          if (!e.duenn) { c.lineWidth = Z * 0.75 * (1 - u) + 1; c.strokeStyle = B.rgba(wf, 0.2 * wa); c.beginPath(); c.arc(m[0], m[1], wr, 0, Math.PI * 2); c.stroke(); }
          c.lineWidth = Z * (e.duenn ? 0.08 : 0.3) * (1 - u) + 1; c.strokeStyle = B.rgba(wf, 0.9 * wa);
          c.beginPath(); c.arc(m[0], m[1], wr, 0, Math.PI * 2); c.stroke();
          break;
        }
        case 'strahlen': {
          /* Lichtstrahlen, die sich langsam drehen */
          var sn = e.klein ? 8 : 12, rr = Z * (e.r + (e.klein ? 1.1 : 2.2)) * (0.6 + u * 0.6), sa = Math.sin(Math.min(1, u * 1.4) * Math.PI) * (e.klein ? 0.55 : 0.5);
          c.globalCompositeOperation = 'lighter'; c.translate(m[0], m[1]); c.rotate(e.dreh + u * 0.7);
          var sg = c.createRadialGradient(0, 0, 0, 0, 0, rr); sg.addColorStop(0, 'rgba(255,240,196,' + sa.toFixed(3) + ')'); sg.addColorStop(1, 'rgba(255,240,196,0)');
          c.fillStyle = sg; c.beginPath();
          for (var s3 = 0; s3 < sn; s3++) { var a0 = s3 / sn * Math.PI * 2, bw = 0.07 + (s3 % 3) * 0.035; c.moveTo(0, 0); c.arc(0, 0, rr * (s3 % 2 ? 0.72 : 1), a0 - bw, a0 + bw); c.closePath(); }
          c.fill();
          break;
        }
        case 'aufladen': {
          /* Regenbogen-Ring dreht sich und pulsiert um das Sonderteil (gold: zwei Sonderteile verschmelzen) */
          var ar = Z * (e.gross ? 0.9 : 0.62) * (1 + Math.sin(jetzt / 45) * 0.06) * Math.min(1, u * 5), aa = Math.min(1, (1 - u) * 4);
          c.globalCompositeOperation = 'lighter'; c.translate(m[0], m[1]); c.rotate(jetzt / 120);
          c.lineWidth = Z * 0.13; c.lineCap = 'round';
          for (var s4 = 0; s4 < 6; s4++) { c.strokeStyle = B.rgba(e.gold ? ['#fff1c4', '#ffd75a', '#f5a524'][s4 % 3] : B.REGENBOGEN[s4], 0.85 * aa); c.beginPath(); c.arc(0, 0, ar, s4 * Math.PI / 3 + 0.12, (s4 + 1) * Math.PI / 3 - 0.12); c.stroke(); }
          var ag = c.createRadialGradient(0, 0, 0, 0, 0, ar * 1.3); ag.addColorStop(0, 'rgba(255,255,255,' + (0.55 * aa).toFixed(3) + ')'); ag.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = ag; c.beginPath(); c.arc(0, 0, ar * 1.3, 0, Math.PI * 2); c.fill();
          break;
        }
        case 'sternflug': {
          /* Sternschnuppe beim Naschfest: von der Züge-Anzeige im Bogen zum Teil, mit Schweif */
          var sq = u * u * (3 - 2 * u), sx2 = e.von[0] + (e.nach[0] - e.von[0]) * sq, sy2 = e.von[1] + (e.nach[1] - e.von[1]) * sq - Math.sin(sq * Math.PI) * Z * 1.6;
          c.globalCompositeOperation = 'lighter';
          for (var s5 = 1; s5 <= 6; s5++) { var q5 = Math.max(0, sq - s5 * 0.035), tx5 = e.von[0] + (e.nach[0] - e.von[0]) * q5, ty5 = e.von[1] + (e.nach[1] - e.von[1]) * q5 - Math.sin(q5 * Math.PI) * Z * 1.6; c.fillStyle = 'rgba(255,214,110,' + (0.5 - s5 * 0.07).toFixed(3) + ')'; c.beginPath(); c.arc(tx5, ty5, Z * (0.16 - s5 * 0.018), 0, Math.PI * 2); c.fill(); }
          c.fillStyle = '#fffbe8'; c.translate(sx2, sy2); c.rotate(u * 8); B.stern4(c, 0, 0, Z * 0.24);
          break;
        }
        case 'ring': {
          var r = Z * (0.5 + (e.r + 1.2) * u * 1.1);
          c.globalAlpha = (1 - u) * 0.9; c.strokeStyle = '#fff6b0'; c.lineWidth = Z * 0.3 * (1 - u) + 2;
          c.beginPath(); c.arc(m[0], m[1], r, 0, Math.PI * 2); c.stroke();
          c.globalAlpha = (1 - u) * 0.5; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(m[0], m[1], r * 0.7, 0, Math.PI * 2); c.fill();
          break;
        }
        case 'blitze': {
          /* gezackte Blitze vom Regenbogen zu jedem Ziel – sie bleiben stehen und flackern, bis alles platzt */
          var tz2 = e.tz || 22, bms = (jetzt - e.t0) / tempo, bis = Math.min(e.z.length, Math.floor((bms - 160) / tz2) + 1);
          var baus = u < 0.78 ? 1 : Math.max(0, (1 - u) / 0.22), seed = Math.floor(jetzt / 50);
          c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
          for (var j = 0; j < bis; j++) {
            var zm = mitte(e.z[j]), alt = bms - (160 + j * tz2), frisch2 = Math.max(0, 1 - alt / 160), ba = baus * (0.55 + 0.45 * frisch2);
            var pts = blitzWeg(m, zm, seed + j * 7), fj = B.REGENBOGEN[j % 6];
            c.strokeStyle = B.rgba(fj, 0.45 * ba); c.lineWidth = Z * (0.2 + 0.12 * frisch2); linie(c, pts);
            c.strokeStyle = 'rgba(255,255,255,' + ba.toFixed(3) + ')'; c.lineWidth = Z * 0.055; linie(c, pts);
            var ir = Z * (0.45 + 0.35 * frisch2), ig = c.createRadialGradient(zm[0], zm[1], 0, zm[0], zm[1], ir);
            ig.addColorStop(0, 'rgba(255,255,255,' + (0.8 * ba).toFixed(3) + ')'); ig.addColorStop(1, B.rgba(fj, 0));
            c.fillStyle = ig; c.fillRect(zm[0] - ir, zm[1] - ir, 2 * ir, 2 * ir);
          }
          var cr = Z * 0.55 * (1 + Math.sin(jetzt / 40) * 0.12), cg = c.createRadialGradient(m[0], m[1], 0, m[0], m[1], cr * 1.6);
          cg.addColorStop(0, 'rgba(255,255,255,' + baus.toFixed(3) + ')'); cg.addColorStop(0.5, 'rgba(255,240,255,' + (0.5 * baus).toFixed(3) + ')'); cg.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = cg; c.beginPath(); c.arc(m[0], m[1], cr * 1.6, 0, Math.PI * 2); c.fill();
          break;
        }
        case 'flug': {
          var a = mitte(e.von), b = mitte(e.nach), q = u * u * (3 - 2 * u);
          var hfx = a[0] + (b[0] - a[0]) * q, hfy = a[1] + (b[1] - a[1]) * q - Math.sin(q * Math.PI) * Z * 1.4;
          var hb = B.bild('hummel', 2, gr);
          c.translate(hfx, hfy); c.scale(b[0] < a[0] ? 1 : -1, 1); c.rotate(Math.sin(jetzt / 40) * 0.08);
          c.drawImage(hb, -hb.width / 2, -hb.height / 2);
          if (e.traegt) { c.scale(0.55, 0.55); var tb = B.teilBild(0, e.traegt, gr); c.drawImage(tb, -tb.width / 2, tb.height * 0.2); }
          break;
        }
        case 'plopp': {
          /* kleiner Ring in der Farbe des Teils, der beim Platzen auseinanderläuft */
          var pr = Z * (0.22 + u * 0.48);
          c.globalAlpha = (1 - u) * 0.8; c.strokeStyle = e.farbe; c.lineWidth = Z * 0.09 * (1 - u) + 1;
          c.beginPath(); c.arc(m[0], m[1], pr, 0, Math.PI * 2); c.stroke();
          c.globalAlpha = (1 - u) * 0.4; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(m[0], m[1], pr * 0.55 * (1 - u), 0, Math.PI * 2); c.fill();
          break;
        }
        case 'licht': {
          /* heller Lichtfleck bei großen Wirkungen (Knall, Regenbogen) */
          var lr = Z * e.r * (0.55 + u * 0.45), lg = c.createRadialGradient(m[0], m[1], 0, m[0], m[1], lr);
          lg.addColorStop(0, 'rgba(255,248,215,' + (0.6 * (1 - u)).toFixed(3) + ')'); lg.addColorStop(0.45, 'rgba(255,220,150,' + (0.25 * (1 - u)).toFixed(3) + ')'); lg.addColorStop(1, 'rgba(255,220,150,0)');
          c.globalCompositeOperation = 'lighter'; c.fillStyle = lg; c.fillRect(m[0] - lr, m[1] - lr, 2 * lr, 2 * lr);
          break;
        }
        case 'tropfenflug': {
          /* saurer Kandis-Tropfen fliegt im Bogen vom Topf aufs Feld */
          var ta = e.von, tb = e.nach, tq = u * u * (3 - 2 * u), tx = ta[0] + (tb[0] - ta[0]) * tq, ty = ta[1] + (tb[1] - ta[1]) * tq - Math.sin(tq * Math.PI) * Z * 1.7, tr = Z * (0.15 + Math.sin(u * Math.PI) * 0.05);
          var tg2 = c.createRadialGradient(tx - tr * 0.35, ty - tr * 0.35, tr * 0.1, tx, ty, tr);
          tg2.addColorStop(0, '#f6ffc0'); tg2.addColorStop(0.5, '#9be01a'); tg2.addColorStop(1, '#3a8000');
          c.shadowColor = 'rgba(170,255,40,.8)'; c.shadowBlur = Z * 0.35; c.fillStyle = tg2;
          c.beginPath(); c.arc(tx, ty, tr, 0, Math.PI * 2); c.fill();
          break;
        }
        case 'summkreis': c.globalAlpha = 1 - u; c.strokeStyle = '#ffd21f'; c.lineWidth = Z * 0.12; c.beginPath(); c.arc(m[0], m[1], Z * (0.4 + u), 0, Math.PI * 2); c.stroke(); break;
        case 'emoji': c.globalAlpha = 1 - u * u; c.font = Math.round(Z * 0.9) + 'px ' + St.EMO; c.textAlign = 'center'; c.textBaseline = 'middle'; c.translate(m[0] + Z * 0.3 * (1 - u), m[1] - Z * 0.4 * (1 - u)); c.rotate(-0.6 + u * 0.8); c.fillText(e.z, 0, 0); break;
        case 'besen': c.font = Math.round(Z * 1.1) + 'px ' + St.EMO; c.textAlign = 'center'; c.textBaseline = 'middle'; c.globalAlpha = u > 0.85 ? (1 - u) / 0.15 : 1; c.fillText('🧹', (-0.3 + u * (W + 0.6)) * Z, m[1]); break;
        case 'blitz': {
          var ba2 = (1 - u) * (1 - u) * (e.staerke || 0.6);
          if (oben) {
            /* runder Lichtblitz aus der Feldmitte, der zum Rand hin ausläuft – kein heller Kasten */
            var bmx = cv.width / 2 - RZ, bmy = cv.height / 2 - RZ, bR = Math.max(fx.width, fx.height) * 0.62, bg2 = c.createRadialGradient(bmx, bmy, 0, bmx, bmy, bR);
            bg2.addColorStop(0, 'rgba(255,250,236,' + ba2.toFixed(3) + ')'); bg2.addColorStop(0.45, 'rgba(255,236,214,' + (ba2 * 0.6).toFixed(3) + ')'); bg2.addColorStop(1, 'rgba(255,236,214,0)');
            c.fillStyle = bg2; c.fillRect(-fxX - Z, -fxY - Z, fx.width + 2 * Z, fx.height + 2 * Z);
          } else { c.globalAlpha = ba2; c.fillStyle = '#fff8ec'; c.fillRect(-RZ, -RZ, cv.width, cv.height); }
          break;
        }
        case 'glanz': {
          /* Glanzlicht huscht schräg über ein Sonderteil */
          c.beginPath(); c.arc(m[0], m[1], Z * 0.42, 0, Math.PI * 2); c.clip();
          var gx = m[0] + (u * 2 - 1) * Z * 0.9, gl = c.createLinearGradient(gx - Z * 0.3, m[1] - Z * 0.3, gx + Z * 0.3, m[1] + Z * 0.3);
          gl.addColorStop(0, 'rgba(255,255,255,0)'); gl.addColorStop(0.5, 'rgba(255,255,255,' + (0.55 * Math.sin(u * Math.PI)).toFixed(3) + ')'); gl.addColorStop(1, 'rgba(255,255,255,0)');
          c.globalCompositeOperation = 'lighter'; c.fillStyle = gl; c.fillRect(m[0] - Z * 0.5, m[1] - Z * 0.5, Z, Z);
          break;
        }
        case 'funkel': {
          var fr = Math.sin(u * Math.PI) * Z * 0.17;
          c.globalAlpha = Math.sin(u * Math.PI); c.fillStyle = '#ffffff'; c.shadowColor = '#fff6b0'; c.shadowBlur = Z * 0.2;
          c.translate(m[0] - Z * 0.2, m[1] - Z * 0.2); c.rotate(u * 1.2); B.stern4(c, 0, 0, fr);
          break;
        }
      }
      c.restore();
    }
  }
  function zeichneFunken(c) {
    for (var k = funken.length - 1; k >= 0; k--) {
      var f = funken[k];
      if (f.alt >= f.leben) { funken.splice(k, 1); continue; }
      var u = f.alt / f.leben;
      c.globalAlpha = f.art === 'scherbe' || f.art === 'konfetti' ? (u < 0.6 ? 1 : (1 - u) / 0.4) : 1 - u;
      c.globalCompositeOperation = f.hell ? 'lighter' : 'source-over';
      c.fillStyle = f.farbe;
      if (f.art === 'stern') { B.stern4(c, f.x, f.y, f.gr * 1.8); }
      else if (f.art === 'scherbe') {
        /* Bonbon-Splitter: kippt beim Fliegen (wirkt räumlich), mit hellem Glanz auf einer Seite */
        var gg = f.gr; c.save(); c.translate(f.x, f.y); c.rotate(f.alt * f.dreh); c.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(f.alt * f.dreh * 0.6)));
        c.beginPath(); c.moveTo(-gg, -gg * 0.7); c.lineTo(gg, -gg * 0.25); c.lineTo(-gg * 0.15, gg * 0.95); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(-gg * 0.8, -gg * 0.55); c.lineTo(gg * 0.5, -gg * 0.28); c.lineTo(-gg * 0.35, gg * 0.1); c.closePath(); c.fill();
        c.restore();
      }
      else if (f.art === 'konfetti') { c.save(); c.translate(f.x, f.y); c.rotate(f.alt * f.dreh * 0.5); c.scale(1, Math.cos(f.alt * f.dreh)); c.fillRect(-f.gr * 0.9, -f.gr * 0.5, f.gr * 1.8, f.gr); c.restore(); }
      else if (f.art === 'rauch') { c.globalAlpha = (1 - u) * 0.28; c.beginPath(); c.arc(f.x, f.y, f.gr * (1 + u * 2.4), 0, Math.PI * 2); c.fill(); }
      else if (f.art === 'splitter') { c.save(); c.translate(f.x, f.y); c.rotate(f.alt * 9); c.fillRect(-f.gr, -f.gr * 0.5, f.gr * 2, f.gr); c.restore(); }
      else if (f.art === 'streif') {
        /* schnelle Funken mit Leuchtschweif */
        var sp = Math.hypot(f.vx, f.vy) || 1, sl = Math.min(Z * 1.3, sp * (f.sog ? 0.07 : 0.05));
        c.strokeStyle = f.farbe; c.lineWidth = f.gr * (f.sog ? 0.9 : 1.15 - u * 0.6); c.lineCap = 'round';
        c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x - f.vx / sp * sl, f.y - f.vy / sp * sl); c.stroke();
      }
      else if (f.art === 'glut') {
        /* glühende Glutstückchen, die flackernd aufsteigen */
        var fl = 0.6 + 0.4 * Math.sin(f.alt * 38 + f.dreh * 3), gr2 = f.gr * 2.8;
        c.globalAlpha = (1 - u) * fl; c.globalCompositeOperation = 'lighter';
        var rg = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, gr2); rg.addColorStop(0, '#fffbe6'); rg.addColorStop(0.3, f.farbe); rg.addColorStop(1, B.rgba(f.farbe, 0));
        c.fillStyle = rg; c.fillRect(f.x - gr2, f.y - gr2, 2 * gr2, 2 * gr2);
      }
      else if (f.art === 'puff') { c.beginPath(); c.arc(f.x, f.y, f.gr * (1.5 + u * 2), 0, Math.PI * 2); c.fill(); }
      else { c.beginPath(); c.arc(f.x, f.y, f.gr * (f.hell ? 1.15 - u * 0.5 : 1), 0, Math.PI * 2); c.fill(); }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  function zeichneTexte(c) {
    for (var k = texte.length - 1; k >= 0; k--) {
      var t = texte[k], u = (jetzt - t.t0) / t.d;
      if (u >= 1) { texte.splice(k, 1); continue; }
      c.save();
      c.globalAlpha = u > 0.72 ? (1 - u) / 0.28 : 1;
      /* aufpoppen (0 → 1,3 → 1), dann sanft hochschweben */
      var pop = u < 0.12 ? 0.25 + u / 0.12 * 1.05 : u < 0.22 ? 1.3 - (u - 0.12) / 0.1 * 0.3 : 1;
      var fs = Math.round(Z * t.gr * pop);
      c.font = fs + 'px ' + St.TITEL;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = Z * 0.1; c.strokeStyle = 'rgba(48,8,46,.92)'; c.lineJoin = 'round';
      var y = t.y - Math.max(0, u - 0.18) * Z * 1.1;
      c.strokeText(t.t, t.x, y);
      if (t.farbe === 'gold') { var tg = c.createLinearGradient(0, y - fs / 2, 0, y + fs / 2); tg.addColorStop(0, '#fffbe0'); tg.addColorStop(0.45, '#ffd75a'); tg.addColorStop(1, '#f09a1c'); c.fillStyle = tg; }
      else c.fillStyle = t.farbe;
      c.fillText(t.t, t.x, y);
      c.restore();
    }
  }

  /* ───────── Schleife (mit Akku-Schonung) ───────── */
  var letzt = 0, akkuT = 0;
  function aktiv() { return uhr() < stoppBis || busy || plan.length || bewegungen.length || effekte.length || funken.length || texte.length || wellen.length || auswahl >= 0 || (hinweisZug && !busy) || jetzt < wackelBis || wachsKaramell || punchS || fxDreckig || bossLebt(); }
  /* der Sauertopf atmet, blinzelt und schaut umher – solange er da ist, läuft die Schleife (gedrosselt) */
  function bossLebt() { return !!bossA && (!bossA.wegT || jetzt - bossA.wegT < 700) && !document.hidden; }
  function akkuRuhe(now) {
    var schnell = busy || bewegungen.length || funken.length || effekte.length || texte.length;
    var fps = schnell ? 60 : bossLebt() && auswahl < 0 && !hinweisZug ? 24 : 30;
    if (akkuT && now - akkuT < 1000 / fps - 4) return true;
    akkuT = now; return false;
  }
  function weck() { if (!raf && !tot && !pausiert && testUhr === null) raf = requestAnimationFrame(schleife); }
  /* die Blender-Naschereien sind fertig geladen: einmal neu zeichnen */
  function steineDa() { if (tot) { window.removeEventListener('nw-steine', steineDa); return; } weck(); }
  window.addEventListener('nw-steine', steineDa);
  var pausiert = false;
  function schleife(now) {
    raf = 0; if (tot) return;
    if (!el.isConnected) return;
    if (testUhr === null && akkuRuhe(now)) { raf = requestAnimationFrame(schleife); return; }
    var dt = letzt ? Math.min(0.05, (now - letzt) / 1000) : 0.016; letzt = now;
    if (now < stoppBis) { versatz += dt * 1000 * 0.9; dt *= 0.1; }
    jetzt = now - versatz;
    var k;
    /* geplante Dinge */
    if (plan.length) { var faellig = plan.filter(function (p) { return p.t <= jetzt; }); plan = plan.filter(function (p) { return p.t > jetzt; }); faellig.forEach(function (p) { p.fn(); }); }
    for (k = bewegungen.length - 1; k >= 0; k--) {
      var b = bewegungen[k], u = (jetzt - b.t0) / b.d;
      if (u >= 1) { bewegungen.splice(k, 1); b.fn(1); if (b.fertig) b.fertig(); } else b.fn(Math.max(0, u));
    }
    for (k = 0; k < funken.length; k++) {
      var f = funken[k]; f.alt += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += Z * 5 * dt * f.sw;
      if (f.art === 'rauch') { f.vx *= 0.93; f.vy *= 0.93; } else if (f.art === 'streif' && !f.sog) { f.vx *= 0.94; f.vy *= 0.94; } else if (f.art === 'glut') { f.vx *= 0.95; f.vy *= 0.97; } else f.vx *= 0.98;
    }
    for (k = wellen.length - 1; k >= 0; k--) if (jetzt > wellen[k].bis) wellen.splice(k, 1);
    if (busy && jetzt >= phaseBis && !bewegungen.length) naechstePhase();
    else if (busy && jetzt >= phaseBis + 600) naechstePhase();   /* Sicherheit: nie hängen bleiben */
    zeichne();
    if (aktiv() && testUhr === null) raf = requestAnimationFrame(schleife);
    else if (testUhr === null) letzt = 0;
  }

  /* ───────── Bedienung ───────── */
  var modus = null, tauschErst = -1, ruheSeit = performance.now(), druck = null;
  function zelleAus(ev) {
    var r = cv.getBoundingClientRect();
    var x = Math.floor((ev.clientX - r.left) / z - RD), y = Math.floor((ev.clientY - r.top) / z - RD);
    if (x < 0 || y < 0 || x >= W || y >= H) return -1;
    return y * W + x;
  }
  function ruhig() { ruheSeit = performance.now(); hinweisZug = null; planeTipp(); }
  /* ab und zu blitzt ein Teil kurz auf – das Feld wirkt lebendig, kostet kaum Akku */
  var funkelUhr = 0;
  function planeFunkeln() {
    clearTimeout(funkelUhr);
    funkelUhr = setTimeout(function () {
      if (tot) return;
      if (!busy && !pausiert && !S.ende && !document.hidden) {
        var ids = Object.keys(teile), t = teile[ids[(Math.random() * ids.length) | 0]];
        /* Sonderteile bekommen öfter ein Glanzlicht – sie sollen kostbar aussehen */
        var sonderIds = ids.filter(function (k2) { return teile[k2].x && !teile[k2].stirbt; });
        if (sonderIds.length && Math.random() < 0.7) { var ts = teile[sonderIds[(Math.random() * sonderIds.length) | 0]]; effekt({ art: 'glanz', i: Math.round(ts.cy) * W + Math.round(ts.cx), d: 560 }); }
        else if (t && !t.stirbt) effekt({ art: 'funkel', i: Math.round(t.cy) * W + Math.round(t.cx), d: 650 });
      }
      planeFunkeln();
    }, 1800 + Math.random() * 2200);
  }
  planeFunkeln();
  var tippUhr = 0;
  function planeTipp() {
    clearTimeout(tippUhr);
    if (S.ende || tot) return;
    var warte = L.nr <= 3 ? 3500 : L.nr <= 15 ? 6000 : 9000;
    tippUhr = setTimeout(function () { if (busy || S.ende || tot || modus) return planeTipp(); hinweisZug = K.tipp(S); hinweisAb = performance.now(); weck(); }, warte);
  }
  cv.addEventListener('pointerdown', function (ev) {
    klang.entsperren();
    if (busy || S.ende || pausiert) return;
    var i = zelleAus(ev); if (i < 0 || !S.M[i]) return;
    ruhig();
    try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
    druck = { i: i, x: ev.clientX, y: ev.clientY, gewischt: false };
    ev.preventDefault();
  });
  cv.addEventListener('pointermove', function (ev) {
    if (!druck || druck.gewischt || busy) return;
    var dx = ev.clientX - druck.x, dy = ev.clientY - druck.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < z * 0.38) return;
    var a = druck.i, x = a % W, y = (a / W) | 0, b;
    if (Math.abs(dx) > Math.abs(dy)) b = dx > 0 ? (x + 1 < W ? a + 1 : -1) : (x > 0 ? a - 1 : -1);
    else b = dy > 0 ? (y + 1 < H ? a + W : -1) : (y > 0 ? a - W : -1);
    druck.gewischt = true;
    if (b < 0 || !S.M[b]) return;
    if (modus && modus !== 'tausch') return;
    auswahl = -1;
    versuche(a, b);
  });
  function loslassen(ev) {
    if (!druck) return;
    var p = druck; druck = null;
    if (p.gewischt || busy) return;
    var i = p.i;
    if (modus === 'loeffel' || modus === 'besen') { benutze(modus, i); return; }
    if (auswahl >= 0 && auswahl !== i && K.nachbarn(S, auswahl, i)) { var a = auswahl; auswahl = -1; versuche(a, i); return; }
    if (auswahl === i) { auswahl = -1; weck(); return; }
    if (K.beweglich(S, i)) { auswahl = i; klang.spiele('klick'); weck(); }
    else { auswahl = -1; if (S.L[i]) hinweis('El algodón de azúcar atrapa esta pieza – ¡haz una combinación al lado!', 2200); else if (S.B[i] === K.TUETE) hinweis('¡Una bolsa sorpresa! Haz una combinación al lado – saldrá una pieza especial.', 2400); else if (S.B[i] === K.BOSS) hinweis('Haz combinaciones justo al lado de Don Agrio – ¡o lánzale rayados y petardos dulces!', 2400); else if (S.B[i]) hinweis(S.B[i] === K.KAR ? 'El caramelo se va cuando desaparece una combinación al lado.' : 'El terrón se rompe cuando desaparece una combinación al lado.', 2200); weck(); }
  }
  cv.addEventListener('pointerup', loslassen);
  cv.addEventListener('pointercancel', function () { druck = null; });

  function versuche(a, b) {
    if (busy || S.ende || tot) return;
    var ph = [];
    if (modus === 'tausch') {
      if (!K.freiTausch(S, a, b, ph)) { klang.spiele('falsch'); return; }
      verbrauche('tausch');
    } else {
      K.zug(S, a, b, ph);
    }
    letzterZugOrt = b; letzterZugT = jetzt;
    hinweisZug = null; clearTimeout(tippUhr);
    if (ph.length === 1 && ph[0].t === 'zurueck') { busy = true; spieleAb(ph, function () { planeTipp(); }); return; }
    spieleAb(ph, nachDemZug);
  }
  function benutze(art, i) {
    var ph = [], ok = art === 'loeffel' ? K.loeffel(S, i, ph) : K.besen(S, i, ph);
    if (!ok) { hinweis(art === 'loeffel' ? 'Aquí la cuchara no puede sacar nada – toca una pieza o un bloque.' : 'Toca una fila del tablero.', 2200); return; }
    verbrauche(art);
    hinweisZug = null; clearTimeout(tippUhr);
    spieleAb(ph, nachDemZug);
  }
  function verbrauche(art) {
    d.vorrat[art] = Math.max(0, (d.vorrat[art] || 0) - 1);
    d.stat.hilfsmittel = (d.stat.hilfsmittel || 0) + 1;
    modus = null; hinweisWeg(); hilfAnzeigen(); A.speichereBald();
  }
  function hilfsmittelWahl(id) {
    if (busy || S.ende) return;
    klang.entsperren();
    if (modus === id) { modus = null; hinweisWeg(); hilfAnzeigen(); return; }
    if (!(d.vorrat[id] > 0)) { A.ladenFuer(id, function () { hilfAnzeigen(); }); return; }
    modus = id; auswahl = -1;
    var H2 = HILFSMITTEL.filter(function (x) { return x.id === id; })[0];
    hinweis(H2.sym + ' ' + H2.text, 0, true);
    hilfAnzeigen(); weck();
  }
  var hinweisEl = null, hinweisUhr = 0;
  function hinweis(t, ms, mitAbbrechen) {
    hinweisWeg();
    hinweisEl = h('div', { class: 'nw-hinweis' }, h('span', null, t), mitAbbrechen ? h('button', { type: 'button', onclick: function () { modus = null; hinweisWeg(); hilfAnzeigen(); } }, 'Cancelar') : null);
    feld.appendChild(hinweisEl);
    if (ms) hinweisUhr = setTimeout(hinweisWeg, ms);
  }
  function hinweisWeg() { clearTimeout(hinweisUhr); if (hinweisEl) { hinweisEl.remove(); hinweisEl = null; } }

  /* ───────── Nach jedem Zug ───────── */
  function ansage(t, unter, gold, ms) {
    var a = h('div', { class: 'nw-ansage' + (gold ? ' nw-gold' : '') }, gold ? h('i', { class: 'nw-ansage-su', html: B.summsiSvg(Math.max(60, Math.min(96, z * 1.4)), 'jubel') }) : null, h('b', null, t), unter ? h('small', null, unter) : null);
    feld.appendChild(a);
    setTimeout(function () { a.classList.add('nw-weg'); setTimeout(function () { a.remove(); }, 400); }, ms || 1000);
  }
  function lobFuer() {
    var wort = null, stufe = 0;
    LOB.forEach(function (l, k) { if (letzteK >= l[0]) { wort = l[1]; stufe = k; } });
    if (zugKombi && !wort && !zugKracher) { wort = '¡Increíble!'; stufe = 2; }
    if (wort) { ansage(wort, null, stufe >= 2, 900); klang.spiele('lob', { stufe: stufe }); d.stat.lob = (d.stat.lob || 0) + 1; }
  }
  function nachDemZug() {
    lobFuer();
    lauf.S = S; A.speichereBald();
    if (S.ende === 'sieg') return sieg();
    if (S.ende === 'aus') return ausGespielt();
    planeTipp();
  }
  function sieg() {
    clearTimeout(tippUhr);
    var uebrig = S.zuege;
    klang.spiele('sieg');
    ansage('¡Lo lograste!', uebrig > 0 ? '¡Fiesta dulce: ' + uebrig + (uebrig === 1 ? ' jugada se convierte' : ' jugadas se convierten') + ' en rayados!' : null, true, 1300);
    pSterne[0].classList.add('nw-an');
    lauf.uebrig = uebrig;
    setTimeout(function () {
      if (tot) return;
      var ph = []; K.naschfest(S, ph);
      tempo = 0.62;
      spieleAb(ph, function () { lauf.S = S; setTimeout(function () { if (!tot) cb.ende('sieg', uebrig); }, 500); });
    }, 1350);
  }
  function ausGespielt() {
    clearTimeout(tippUhr);
    klang.spiele('verloren');
    ansage('Sin jugadas', null, false, 1100);
    setTimeout(function () { if (!tot) cb.ende('aus'); }, 1200);
  }
  function tempoNormal() { return 1; }

  /* ───────── Pause-Menü ───────── */
  menueK.addEventListener('click', function () { if (!tot) cb.menue(); });

  /* ───────── Start ───────── */
  hilfAnzeigen();
  var ro = window.ResizeObserver ? new ResizeObserver(function () { layout(); }) : null;
  if (ro) ro.observe(feld); else window.addEventListener('resize', layout);
  setTimeout(layout, 0);
  planeTipp();
  if (!bossA && S.B.indexOf(K.TUETE) >= 0 && !d.stat.tueteGesehen) { d.stat.tueteGesehen = 1; setTimeout(function () { if (!tot && !S.ende) hinweis('🎁 Novedad: ¡bolsas sorpresa! Haz una combinación al lado – saldrá una pieza especial.', 3200); }, 700); }
  if (bossA) setTimeout(function () { if (!tot && !S.ende) hinweis('👑 ¡Jefe! Haz combinaciones junto a Don Agrio hasta vaciar su barra.', 2800); }, 700);
  anzeigeAus({ zuege: S.zuege, punkte: S.punkte, rest: S.ziele.map(function (z2) { return K.rest(S, z2); }) });

  return {
    el: el,
    layout: layout,
    S: function () { return S; },
    busy: function () { return busy; },
    /* nach „Weiterspielen mit 5 Zügen“ */
    plusZuege: function (n) { S.zuege += n; S.ende = ''; lauf.S = S; syncZuZustand(); planeTipp(); A.speichereBald(); },
    pause: function () { pausiert = true; if (raf) { cancelAnimationFrame(raf); raf = 0; } clearTimeout(tippUhr); },
    weiter: function () { pausiert = false; letzt = 0; layout(); planeTipp(); weck(); },
    zurueck: function () {
      if (modus) { modus = null; hinweisWeg(); hilfAnzeigen(); return true; }
      if (auswahl >= 0) { auswahl = -1; weck(); return true; }
      return false;
    },
    stop: function () {
      tot = true; if (raf) cancelAnimationFrame(raf); raf = 0; clearTimeout(tippUhr); clearTimeout(hinweisUhr); clearTimeout(funkelUhr);
      if (ro) ro.disconnect(); else window.removeEventListener('resize', layout);
    },
    /* für die Testseite */
    _test: { zug: function (a, b) { versuche(a, b); }, teile: function () { return teile; }, z: function () { return z; }, boss: function () { return bossA; },
      /* Prüfstand: Sonderteile hinlegen (Liste aus [Zelle, Art]) und das Bild neu aufbauen */
      loeffel: function (i) { benutze('loeffel', i); },
      effekte: function () { return effekte.map(function (e) { return e.art + (e.oben ? '^' : '') + ':' + ((jetzt - e.t0) / e.d).toFixed(2); }); },
      fest: function () { var ph = []; K.naschfest(S, ph); tempo = 0.62; spieleAb(ph, function () {}); },
      uhr: function (ms) { if (raf) { cancelAnimationFrame(raf); raf = 0; } if (testUhr === null) { testUhr = performance.now(); letzt = testUhr; } var bis = testUhr + ms; while (testUhr < bis - 0.1) { testUhr += 16.67; schleife(testUhr); } },
      uhrAus: function () { var j = jetzt; testUhr = null; versatz = performance.now() - j; letzt = 0; weck(); },
      lege: function (liste) { liste.forEach(function (q) { S.X[q[0]] = q[1]; if (q[1] === K.REGEN) S.F[q[0]] = K.BUNT; }); syncZuZustand(); weck(); } }
  };
}

NT.Brett = Brett;
NT.brettHilfe = { HILFSMITTEL: HILFSMITTEL, zielBild: zielBild, zielName: zielName, zielZahl: zielZahl };
})();
/* Naschwerk – Seiten und Fenster: Karte mit Welten, Seite vor dem Level, Ende-Seite (gewonnen / Züge alle),
   Pause, Naschladen, Truhen, Tagesgeschenk, So geht's, Einstellungen.
   Seiten vor und nach dem Level passen auf einen Bildschirm, der große Knopf steht fest unten (Lehre aus dem Loch). */
(function () {
'use strict';
var NT = window.NaschTeile, K = NT.kern, B = NT.bild, St = NT.stil, Wt = NT.welten, BH = NT.brettHilfe, h = St.h, emo = St.emo, zahl = St.zahl;
var SORTEN = Wt.SORTEN;

/* Was es im Naschladen gibt (bezahlt wird nur mit Münzen aus dem Spiel) */
var WAREN = [
  { id: 'loeffel', sym: '🥄', name: 'Cuchara', text: 'Saca una pieza o un bloque durante el juego.', preis: 50 },
  { id: 'besen', sym: '🧹', name: 'Escoba', text: 'Barre una fila entera durante el juego.', preis: 80 },
  { id: 'tausch', sym: '🔄', name: 'Cambio', text: 'Cambia dos vecinas durante el juego, aunque no formen combinación.', preis: 60 },
  { id: 'sStreifen', bild: ['waag', 0], name: 'Rayado al inicio', text: 'Ya está en el tablero al empezar.', preis: 40 },
  { id: 'sKnall', bild: ['knall', 1], name: 'Petardo dulce al inicio', text: 'Ya está en el tablero al empezar.', preis: 60 },
  { id: 'sLolli', bild: ['lolli', 0], name: 'Arcoíris al inicio', text: 'Un pirulí arcoíris te espera al empezar.', preis: 110 }
];
function ware(id) { return WAREN.filter(function (w) { return w.id === id; })[0]; }
function wareBild(w, px) { return w.bild ? h('img', { src: B.symbolUrl(w.bild[0], w.bild[1], px), alt: '', style: { width: px * 0.62 + 'px', height: px * 0.62 + 'px' } }) : emo(w.sym); }

function summsi(px, stimmung) { var s = h('span', { style: { display: 'inline-flex', flex: 'none' } }); s.innerHTML = B.summsiSvg(px, stimmung); return s; }
function sterneZeile(n, gross) { return h('span', { class: 'nw-rekord' }, [0, 1, 2].map(function (k) { return h('span', { style: { opacity: k < n ? 1 : 0.28, filter: k < n ? 'none' : 'grayscale(1)', fontSize: gross ? '26px' : '20px' } }, emo('⭐')); })); }
function sterneGesamt(d) { var s = 0; for (var n in d.sterne) s += d.sterne[n]; return s; }
function seitenKopf(titel, zurueck, rechts) {
  return h('div', { class: 'nw-seitenkopf' },
    zurueck ? h('button', { class: 'nw-zurueck', type: 'button', onclick: zurueck }, '◀ ', zurueck.text || 'Atrás') : h('span', { class: 'nw-platz' }),
    h('h2', null, titel), rechts || h('span', { class: 'nw-platz' }));
}
function knopf(inhalt, klasse, fn, titel) {
  var b = h('button', { class: 'nw-k ' + (klasse || ''), type: 'button', title: titel || null }, inhalt);
  b.addEventListener('click', function (e) { e.stopPropagation(); fn(e); });
  return b;
}
function seite(klasse, inhalt, fuss) {
  var sp = h('div', { class: 'nw-spalte' }, inhalt, fuss ? h('div', { class: 'nw-fuss' }, fuss) : null);
  return h('div', { class: 'nw-seite ' + (klasse || '') }, sp);
}
function weltFarben(el, n) { var w = Wt.welt(n); el.style.setProperty('--wa', w.a); el.style.setProperty('--wb', w.b); el.style.setProperty('--wc', w.c); }

/* ═════════ Karte ═════════ */
function karte(A) {
  var d = A.d, frei = d.level, letzteWelt = Wt.weltVon(frei);
  var kopf = h('div', { class: 'nw-kartenkopf' },
    A.mitStart ? h('button', { class: 'nw-zurueck', type: 'button', title: 'A la pantalla de inicio', onclick: function () { A.zumStart(); } }, h('span', { class: 'nw-haus', html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.6 11.4 12 3.3l9.4 8.1-1.3 1.5-1.3-1.1v8.6c0 .6-.4 1-1 1h-4.6v-6.2h-6.4v6.2H6.2c-.6 0-1-.4-1-1v-8.6l-1.3 1.1z" fill="currentColor"/></svg>' })) : null,
    NT.konditorei ? h('button', { class: 'nw-zurueck' + (NT.konditorei.kannBauen(d) ? ' nw-kond-knopf-an' : ''), type: 'button', title: 'La pastelería de Zumbita – amplíala con tus estrellas', onclick: function () { A.zeigeKonditorei(); } }, emo('🏰')) : null,
    h('span', { class: 'nw-luecke' }),
    h('span', { class: 'nw-pille', title: 'Tus estrellas' }, emo('⭐'), h('b', null, zahl(sterneGesamt(d)))),
    h('button', { class: 'nw-pille', type: 'button', title: 'Tienda dulce: gasta monedas', onclick: function () { laden(A); } }, emo('🪙'), h('b', null, zahl(d.muenzen))),
    h('button', { class: 'nw-zurueck', type: 'button', title: 'Ajustes', onclick: function () { einstellungen(A); } }, emo('⚙️')));
  var inhalt = h('div');
  var jetztKnoten = null, bloecke = [];
  for (var w = 0; w <= letzteWelt; w++) {
    var b = weltBlock(A, w); inhalt.appendChild(b.el); bloecke.push(b.el);
    if (b.jetzt) jetztKnoten = b.jetzt;
  }
  var naechste = Wt.WELTEN[(letzteWelt + 1) % Wt.WELTEN.length];
  inhalt.appendChild(h('div', { class: 'nw-weltzu' }, emo('🔒'), ' Lo siguiente: ', naechste.sym + ' ' + naechste.name, h('br'), h('small', null, 'Supera todos los niveles de este mundo para seguir.')));
  var el = h('div', { class: 'nw-seite nw-kartenseite' }, kopf, inhalt);
  weltFarben(el, frei);
  /* Landschaften nur malen, solange sie (fast) zu sehen sind – spart Speicher und Akku */
  if (window.IntersectionObserver) {
    var io = new IntersectionObserver(function (eintraege) {
      eintraege.forEach(function (e) { e.target._male(e.isIntersecting); });
      if (!el.isConnected) io.disconnect();
    }, { root: el, rootMargin: '900px 0px' });
    setTimeout(function () { bloecke.forEach(function (b) { io.observe(b); }); }, 0);
  } else setTimeout(function () { bloecke.forEach(function (b) { b._male(true); }); }, 0);
  setTimeout(function () { if (jetztKnoten && el.isConnected) { var r = jetztKnoten.getBoundingClientRect(), r2 = el.getBoundingClientRect(); el.scrollTop += r.top - r2.top - r2.height * 0.55; } }, 30);
  return el;
}
function weltBlock(A, w) {
  var d = A.d, welt = Wt.WELTEN[w % Wt.WELTEN.length], n0 = w * Wt.JE_WELT + 1, runde = Math.floor(w / Wt.WELTEN.length) + 1;
  var sterne = 0; for (var k = 0; k < Wt.JE_WELT; k++) sterne += d.sterne[n0 + k] || 0;
  var kopf = h('div', { class: 'nw-weltname', style: { '--wfarbe': welt.b } }, emo(welt.sym),
    h('div', null, h('b', null, welt.name + (runde > 1 ? ' · Ronda ' + runde : '')), h('small', null, welt.text)),
    h('em', null, '⭐ ' + sterne + '/' + Wt.JE_WELT * 3));
  var abstand = 88, hoehe = Wt.JE_WELT * abstand + 70;
  var pfad = h('div', { class: 'nw-pfad', style: { '--ph': hoehe + 'px' } });
  var hg = h('canvas', { class: 'nw-welt-hg', width: 1, height: 1 });
  var block = h('div', { class: 'nw-welt', style: { background: 'linear-gradient(' + welt.c + ',' + welt.a + ' 30%,' + welt.b + ')', '--wa': welt.a, '--wb': welt.b, '--wc': welt.c } }, hg, kopf, pfad);
  block._male = function (an) {
    if (!NT.kulisse) return;
    if (!an) { if (hg.width > 1) { hg.width = 1; hg.height = 1; } return; }
    if (hg.width > 1) return;
    var q = Math.min(1.25, window.devicePixelRatio || 1), r2 = block.getBoundingClientRect();
    if (!r2.width) return;
    hg.width = Math.round(r2.width * q); hg.height = Math.round(r2.height * q);
    try { NT.kulisse.maleKarte(hg, welt, w + 1, q); } catch (e) { /* nur Schmuck */ }
  };
  var punkte = [], jetzt = null;
  for (k = 0; k < Wt.JE_WELT; k++) punkte.push([50 + 30 * Math.sin(k * 0.9 + w * 1.7), 52 + k * abstand]);
  /* Weg als geschwungene Linie */
  var dPfad = 'M' + punkte[0][0] + ' ' + punkte[0][1];
  for (k = 1; k < punkte.length; k++) { var a = punkte[k - 1], b = punkte[k]; dPfad += ' C' + a[0] + ' ' + (a[1] + abstand * 0.5) + ' ' + b[0] + ' ' + (b[1] - abstand * 0.5) + ' ' + b[0] + ' ' + b[1]; }
  var svg = '<svg class="nw-weg" viewBox="0 0 100 ' + hoehe + '" preserveAspectRatio="none" aria-hidden="true"><path d="' + dPfad + '" fill="none" stroke="rgba(20,6,40,.3)" stroke-width="18" vector-effect="non-scaling-stroke" stroke-linecap="round"/>' +
    '<path d="' + dPfad + '" fill="none" stroke="rgba(255,226,160,.85)" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linecap="round"/>' +
    '<path d="' + dPfad + '" fill="none" stroke="#fff6dc" stroke-width="7" stroke-dasharray="0.1 22" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>';
  pfad.insertAdjacentHTML('beforeend', svg);
  for (k = 0; k < Wt.JE_WELT; k++) {
    var n = n0 + k, L = { knifflig: Wt.knifflig(n) }, st = d.sterne[n] || 0, offen = n <= d.level;
    var kn = h('button', { type: 'button', class: 'nw-knoten' + (offen ? '' : ' nw-zu') + (L.knifflig ? ' nw-scharf' : '') + (n === d.level ? ' nw-jetzt' : ''), style: { left: punkte[k][0] + '%', top: punkte[k][1] + 'px' }, title: offen ? 'Nivel ' + n + (L.knifflig ? ' (difícil)' : '') : 'Cerrado – supera el nivel ' + d.level + ' primero' },
      offen ? String(n) : emo('🔒'),
      offen && n < d.level ? h('span', { class: 'nw-ks' }, [0, 1, 2].map(function (q) { return h('span', { class: q < st ? 'nw-an' : '' }, emo('⭐')); })) : null,
      Wt.istBoss(n) ? h('img', { class: 'nw-boss-knoten ' + (punkte[k][0] > 50 ? 'nw-bk-l' : 'nw-bk-r'), src: B.bossUrl(62), 'data-boss': 62, alt: 'Jefe', title: 'Jefe: Don Agrio' }) : L.knifflig && offen ? h('span', { class: 'nw-pfeffer', title: 'Difícil' }, '🌶️') : null);
    (function (nn, of) { kn.addEventListener('click', function () { A.klang.spiele('klick'); if (of) A.zeigeInfo(nn); else A.toast('🔒 ¡Supera el nivel ' + d.level + ' primero!'); }); })(n, offen);
    pfad.appendChild(kn);
    if (n === d.level) { jetzt = kn; var su = h('div', { class: 'nw-summsi-karte', style: { left: punkte[k][0] + '%', top: punkte[k][1] + 'px' } }); su.innerHTML = B.summsiSvg(56); pfad.appendChild(su); }
    /* Truhen nach Level 5, 10 und 15 */
    if (k === 4 || k === 9 || k === 14) {
      var id = 'w' + w + '-' + k, geschafft = d.level > n, auf = !!d.truhen[id];
      var y = k === 14 ? punkte[k][1] + 56 : punkte[k][1] + abstand / 2, x = k === 14 ? punkte[k][0] : (punkte[k][0] + punkte[k + 1][0]) / 2 + (punkte[k][0] < 50 ? 22 : -22);
      var tr = h('button', { type: 'button', class: 'nw-truhe' + (auf ? ' nw-offen' : geschafft ? ' nw-bereit' : ''), style: { left: x + '%', top: y + 'px', width: k === 14 ? '64px' : null, height: k === 14 ? '64px' : null, fontSize: k === 14 ? '40px' : null }, title: auf ? 'Ya abierto' : geschafft ? '¡Tócame!' : 'Se abre cuando el nivel ' + n + ' esté superado' }, emo(k === 14 ? '👑' : '🎁'));
      (function (tid, g, a, kk, nn) { tr.addEventListener('click', function () { if (a) A.toast('Ya abriste este cofre.'); else if (!g) A.toast('🎁 Se abre cuando el nivel ' + nn + ' esté superado.'); else A.oeffneTruhe(tid, kk === 14 ? 'welt' : 'klein'); }); })(id, geschafft, auf, k, n);
      pfad.appendChild(tr);
    }
  }
  return { el: block, jetzt: jetzt };
}

/* ═════════ Seite vor dem Level ═════════ */
function info(A, n) {
  var d = A.d, L = Wt.level(n), welt = Wt.welt(n), v = d.versuche[n] || 0, LH = Wt.mitHilfe(L, v), st = d.sterne[n] || 0;
  var wahl = {};
  var kopf = h('div', { class: 'nw-karte nw-info-kopf' },
    h('div', { class: 'nw-kreis' }, emo(welt.sym)),
    h('div', { style: { flex: '1', minWidth: '0' } },
      h('h3', { class: 'nw-titel' }, 'Nivel ' + n),
      h('small', null, welt.name + (L.runde > 1 ? ' · Ronda ' + L.runde : '')),
      h('div', { class: 'nw-chips' }, L.boss ? h('span', { class: 'nw-chip nw-scharf' }, emo('👑'), ' Jefe') : L.knifflig ? h('span', { class: 'nw-chip nw-scharf' }, '🌶️ Difícil') : null, st ? h('span', { class: 'nw-chip' }, 'Récord ', [0, 1, 2].slice(0, st).map(function () { return emo('⭐'); })) : h('span', { class: 'nw-chip' }, '¡Nuevo!'))));
  var ziele = h('div', { class: 'nw-zielgross' }, LH.ziele.map(function (z) {
    return h('div', { class: z.a === 'boss' ? 'nw-zg-boss' : null }, BH.zielBild(z, z.a === 'boss' ? 132 : 104), h('b', null, z.a === 'punkte' ? zahl(z.n) : String(z.a === 'farbe' || z.a === 'paeckchen' ? z.n : zaehleZiel(LH, z))), h('small', null, z.a === 'boss' ? 'Vida – ¡haz combinaciones a su lado!' : BH.zielName(z)));
  }));
  var zielKarte = h('div', { class: 'nw-karte' }, h('h3', null, 'Tu objetivo'), ziele,
    h('div', { class: 'nw-zuegegross' }, 'en', h('b', null, String(LH.zuege)), 'jugadas'));
  var extra = null;
  if (LH.hilfe && LH.hilfe.length) extra = h('div', { class: 'nw-hilfe-box' }, summsi(54), h('span', null, '¡Zumbita te ayuda esta vez: ' + LH.hilfe.join(', ') + '!'));
  else if (L.tipp) extra = h('div', { class: 'nw-karte nw-tipp-box' }, summsi(54), h('p', null, L.tipp));
  /* Extras für den Start */
  var boostEls = ['sStreifen', 'sKnall', 'sLolli'].map(function (id) {
    var w = ware(id), em = h('em'), b = h('button', { type: 'button', class: 'nw-boost', title: w.text }, wareBild(w, 64), h('small', null, w.name.replace('al inicio', '')), em);
    function male() { var anz = d.vorrat[id] || 0; em.textContent = anz ? String(anz) : '+'; em.style.background = anz ? '' : '#3fbf3c'; b.classList.toggle('nw-an', !!wahl[id]); b.classList.toggle('nw-leer', !anz && !wahl[id]); }
    b.addEventListener('click', function () {
      A.klang.spiele('klick');
      if (wahl[id]) { wahl[id] = false; male(); return; }
      if (!(d.vorrat[id] > 0)) { A.ladenFuer(id, male); return; }
      wahl[id] = true; male();
    });
    male();
    return b;
  });
  /* in den ersten Leveln noch nicht – erst mal in Ruhe ankommen */
  var boost = n <= 3 ? null : h('div', { class: 'nw-karte' }, h('h3', null, '¿Empezar con un extra?'), h('div', { class: 'nw-boost-reihe' }, boostEls));
  var los = knopf([emo('▶️'), ' ¡Vamos!'], 'nw-gruen nw-breit nw-riesig nw-glanz nw-atmen', function () { A.klang.entsperren(); A.starteLevel(n, wahl); });
  var zurueck = h('div', { class: 'nw-seitenkopf' }, h('button', { class: 'nw-zurueck', type: 'button', onclick: function () { A.zeigeKarte(); } }, '◀ Mapa'), h('h2', null, ''), h('span', { class: 'nw-platz' }));
  var el = seite('nw-info', h('div', { class: 'nw-ein', style: { display: 'flex', flexDirection: 'column', gap: '10px' } }, zurueck, kopf, zielKarte, extra, boost), los);
  weltFarben(el, n);
  return el;
}
function zaehleZiel(L, z) {
  var n = 0, i;
  if (z.a === 'sirup') for (i = 0; i < L.sirup.length; i++) n += L.sirup[i];
  if (z.a === 'kandis') for (i = 0; i < L.block.length; i++) if (L.block[i] > 0 && L.block[i] < K.KAR) n++;
  if (z.a === 'karamell') for (i = 0; i < L.block.length; i++) if (L.block[i] === K.KAR) n++;
  if (z.a === 'watte') for (i = 0; i < L.watte.length; i++) n += L.watte[i];
  if (z.a === 'boss') n = L.boss ? L.boss.hp : 0;
  return n;
}

/* ═════════ Ende: gewonnen ═════════ */
function gewonnen(A, n, erg) {
  var d = A.d;
  var sterneEls = [0, 1, 2].map(function () { return h('span', null, emo('⭐')); });
  var belohnung = h('div', { class: 'nw-belohnung' });
  var istB = Wt.istBoss(n);
  var karte = h('div', { class: 'nw-karte nw-ende' },
    istB ? h('div', { class: 'nw-ende-sieger' }, summsi(78, 'jubel'), h('img', { class: 'nw-ende-boss', src: B.bossUrl(72, 'ko'), alt: '' })) : summsi(78, 'jubel'),
    h('h2', null, istB ? '¡Don Agrio vencido!' : erg.neuRekord && erg.vorher ? '¡Nuevo récord!' : '¡Lo lograste!'),
    h('div', { class: 'nw-unter' }, 'Nivel ' + n + ' · ' + Wt.welt(n).name),
    h('div', { class: 'nw-sterne-gross' }, sterneEls),
    h('div', { class: 'nw-zahlen' },
      h('div', null, h('b', null, zahl(erg.punkte)), h('small', null, 'Puntos')),
      h('div', null, h('b', null, String(erg.uebrig)), h('small', null, erg.uebrig === 1 ? 'jugada restante' : 'jugadas restantes')),
      erg.besteKaskade >= 3 ? h('div', null, h('b', null, erg.besteKaskade + '×'), h('small', null, 'mejor cadena')) : null),
    belohnung);
  erg.belohnung.forEach(function (b, k) { var s = h('span', { style: { animationDelay: (0.9 + k * 0.15) + 's' } }, b); belohnung.appendChild(s); });
  sterneEls.forEach(function (s, k) { if (k < erg.sterne) setTimeout(function () { s.classList.add('nw-an'); A.klang.spiele('stern', { nr: k }); }, 350 + k * 380); });
  var weiterN = n + 1;
  var weiter = knopf([emo('▶️'), ' Al nivel ' + weiterN], 'nw-gruen nw-breit nw-riesig nw-glanz nw-atmen', function () { A.weiterNach(n); });
  var fuss = [weiter, h('div', { class: 'nw-fuss-reihe' },
    knopf([emo('🗺️'), ' Mapa'], 'nw-grau nw-klein', function () { A.zeigeKarte(); }),
    knopf([emo('🔁'), ' Otra vez'], 'nw-grau nw-klein', function () { A.zeigeInfo(n); }),
    NT.konditorei && NT.konditorei.kannBauen(d) ? knopf([emo('🏰'), ' Construir'], 'nw-gelb nw-klein', function () { A.zeigeKonditorei(); }, 'Amplía la pastelería con tus estrellas') : null)];
  var el = seite('nw-ende-seite', [karte], fuss);
  /* goldener Konfetti-Regen – läuft einmal und hört dann auf (Akku) */
  var kf = h('div', { class: 'nw-konfetti', 'aria-hidden': 'true' }), FARBEN = ['#ffd98a', '#f5c24c', '#fff1c4', '#e9a53a', '#ff8fc0', '#7fe3ee'];
  for (var q = 0; q < (istB ? 46 : 30); q++) {
    kf.appendChild(h('i', { style: { left: (Math.random() * 100) + '%', background: FARBEN[q % FARBEN.length], animationDelay: (0.25 + Math.random() * 0.9).toFixed(2) + 's', animationDuration: (2.2 + Math.random() * 1.4).toFixed(2) + 's', width: (6 + Math.random() * 6).toFixed(0) + 'px', height: (9 + Math.random() * 8).toFixed(0) + 'px', transform: 'rotate(' + (Math.random() * 360).toFixed(0) + 'deg)' } }));
  }
  el.appendChild(kf);
  setTimeout(function () { kf.remove(); }, 5200);
  el.firstChild.style.justifyContent = 'center';
  karte.style.marginTop = 'auto';
  weltFarben(el, n);
  return el;
}

/* ═════════ Ende: Züge alle ═════════ */
function verloren(A, n, S, lauf) {
  var d = A.d, v = d.versuche[n] || 0, fast = K.fortschritt(S) >= 0.8;
  var fehlt = h('div', { class: 'nw-fehlt' }, S.ziele.map(function (z) {
    var r = K.rest(S, z); if (r <= 0) return null;
    return h('div', null, BH.zielBild(z, 60), z.a === 'punkte' ? 'faltan ' + zahl(r) : 'faltan ' + r);
  }));
  var preis = 60 + 30 * (lauf.plusGekauft || 0);
  var plus = knopf([emo('➕'), ' 5 jugadas por ', emo('🪙'), ' ' + preis], 'nw-gelb nw-breit', function () {
    if (d.muenzen < preis) { A.toast('No tienes monedas suficientes. Ganas monedas con cada nivel superado.'); return; }
    d.muenzen -= preis; lauf.plusGekauft = (lauf.plusGekauft || 0) + 1; A.klang.spiele('muenze'); A.speichere();
    A.plusZuege(5);
  }, 'Seguir con 5 jugadas extra');
  var naechsteHilfe = Wt.mitHilfe(Wt.level(n), v + 1).hilfe, jetzigeHilfe = Wt.mitHilfe(Wt.level(n), v).hilfe;
  var hilfeText = naechsteHilfe.length > jetzigeHilfe.length ? '¡En el próximo intento te ayuda Zumbita: ' + naechsteHilfe.join(', ') + '!' : null;
  var karte = h('div', { class: 'nw-karte nw-ende' },
    summsi(78, 'traurig'),
    h('h2', null, fast ? '¡Por poquito!' : '¡Qué pena!'),
    h('div', { class: 'nw-unter' }, 'Se acabaron las jugadas. Aún falta:'),
    fehlt,
    hilfeText ? h('div', { class: 'nw-hilfe-box', style: { marginTop: '6px' } }, summsi(44), h('span', null, hilfeText)) : null,
    d.muenzen >= preis ? plus : h('div', { class: 'nw-unter', style: { fontSize: '14px' } }, '🪙 Te faltan monedas para 5 jugadas extra – las ganas con cada nivel superado.'));
  var fuss = [knopf([emo('🔁'), ' Intentar de nuevo'], 'nw-gruen nw-breit nw-riesig nw-glanz', function () { A.zeigeInfo(n); }),
    h('div', { class: 'nw-fuss-reihe' }, knopf([emo('🗺️'), ' Mapa'], 'nw-grau nw-klein', function () { A.zeigeKarte(); }))];
  var el = seite('nw-ende-seite', [karte], fuss);
  karte.style.marginTop = 'auto';
  weltFarben(el, n);
  return el;
}

/* ═════════ Fenster ═════════ */
function blatt(A, inhalt, mitte) {
  A.blattZu();
  var b = h('div', { class: 'nw-blatt', role: 'dialog' }, inhalt);
  var s = h('div', { class: 'nw-schleier' + (mitte ? ' nw-mitte' : '') }, b);
  s.addEventListener('click', function (e) { if (e.target === s) A.blattZu(); });
  A.wurzel.appendChild(s);
  return b;
}
function zeile(sym, titel, unter, fn, rechts) {
  var z = h('button', { type: 'button', class: 'nw-zeile' }, emo(sym), h('div', null, titel, unter ? h('small', null, unter) : null), rechts ? h('span', { class: 'nw-rechts' }, rechts) : null);
  z.addEventListener('click', fn);
  return z;
}
function pause(A) {
  var d = A.d;
  blatt(A, [h('h2', null, '⏸ Pausa'),
    h('div', { class: 'nw-menue-liste' },
      zeile('▶️', 'Seguir jugando', null, function () { A.blattZu(); }),
      zeile('🔁', 'Reiniciar nivel', 'Este intento no cuenta', function () { A.blattZu(); A.neuAnfangen(); }),
      zeile('🗺️', 'Al mapa', 'Tu partida queda guardada', function () { A.blattZu(); A.zeigeKarte(); }),
      zeile(d.einst.ton ? '🔊' : '🔇', d.einst.ton ? 'Sonidos activados' : 'Sonidos desactivados', null, function () { d.einst.ton = !d.einst.ton; A.klangEinst(); A.speichere(); pause(A); }),
      zeile(d.einst.musik ? '🎵' : '🔕', d.einst.musik ? 'Música activada' : 'Música desactivada', null, function () { d.einst.musik = !d.einst.musik; A.klangEinst(); A.speichere(); pause(A); }),
      zeile('❓', 'Cómo se juega', null, function () { soGehts(A); }))]);
}
function einstellungen(A) {
  var d = A.d;
  blatt(A, [h('h2', null, '⚙️ Ajustes'),
    h('div', { class: 'nw-menue-liste' },
      zeile(d.einst.ton ? '🔊' : '🔇', d.einst.ton ? 'Sonidos activados' : 'Sonidos desactivados', 'Toca para cambiar', function () { d.einst.ton = !d.einst.ton; A.klangEinst(); A.speichere(); einstellungen(A); }),
      zeile(d.einst.musik ? '🎵' : '🔕', d.einst.musik ? 'Música activada' : 'Música desactivada', 'Suave música de caja musical en los niveles', function () { d.einst.musik = !d.einst.musik; A.klangEinst(); A.speichere(); einstellungen(A); }),
      zeile(d.einst.wackeln ? '📳' : '📴', d.einst.wackeln ? 'Vibración activada' : 'Vibración desactivada', 'El teléfono vibra un poco con las grandes explosiones', function () { d.einst.wackeln = !d.einst.wackeln; A.speichere(); einstellungen(A); }),
      zeile('📊', 'Mis estadísticas', null, function () { zahlen(A); }),
      zeile('❓', 'Cómo se juega', null, function () { soGehts(A); }),
      zeile('♻️', 'Empezar desde cero', 'Pregunta antes – y se puede deshacer', function () { vonVorn(A); }))]);
}
function zahlen(A) {
  var d = A.d, s = d.stat;
  blatt(A, [h('h2', null, '📊 Mis estadísticas'),
    h('div', { class: 'nw-zahlen' },
      h('div', null, h('b', null, String(d.level - 1)), h('small', null, 'Niveles superados')),
      h('div', null, h('b', null, zahl(sterneGesamt(d))), h('small', null, 'Estrellas')),
      h('div', null, h('b', null, zahl(s.zuege || 0)), h('small', null, 'Jugadas hechas')),
      h('div', null, h('b', null, zahl(s.sonder || 0)), h('small', null, 'Especiales creados')),
      h('div', null, h('b', null, zahl(s.kombis || 0)), h('small', null, 'Combos especiales')),
      h('div', null, h('b', null, String(s.besteKaskade || 0) + '×'), h('small', null, 'cadena más larga')),
      h('div', null, h('b', null, zahl(s.paeckchen || 0)), h('small', null, 'Paquetes entregados')),
      h('div', null, h('b', null, zahl(s.besterPunkte || 0)), h('small', null, 'mejor puntuación'))),
    knopf('Cerrar', 'nw-grau nw-breit', function () { A.blattZu(); })]);
}
function vonVorn(A) {
  blatt(A, [h('h2', null, '♻️ ¿Empezar desde cero?'),
    h('p', null, 'Volverás a empezar en el nivel 1 – se pierden estrellas, monedas y extras. Justo después todavía puedes deshacerlo.'),
    knopf('Sí, empezar desde cero', 'nw-lila nw-breit', function () { A.blattZu(); A.vonVorn(); }),
    knopf('No, mejor no', 'nw-grau nw-breit', function () { A.blattZu(); })], true);
}
function soGehts(A) {
  var px = 96;
  function erkl(art, f, titel, text) { return h('div', { class: 'nw-erkl' }, h('img', { src: B.symbolUrl(art, f, px), alt: '' }), h('p', null, h('b', null, titel), ' – ', text)); }
  blatt(A, [h('h2', null, '❓ Cómo se juega'),
    h('p', null, 'Desliza una golosina hacia su vecina. Si quedan 3 iguales en línea, desaparecen y caen nuevas desde arriba. ¡Cumple el objetivo de arriba antes de quedarte sin jugadas!'),
    erkl('waag', 0, 'Rayado', '4 en línea. Barre toda una fila – en la dirección de las rayas.'),
    erkl('knall', 3, 'Petardo dulce', 'Combinaciones en forma de L o T. Revienta todo a su alrededor.'),
    erkl('hummel', 2, 'Abejorro', '4 en cuadrado. Vuela justo adonde lo necesitas.'),
    erkl('lolli', 0, 'Pirulí arcoíris', '5 en línea. Cámbialo por una golosina – desaparecen todas las de ese tipo.'),
    h('p', null, h('b', null, 'Intercambiar dos especiales'), ' da un efecto enorme – ¡prueba todas las mezclas!'),
    erkl('kandis', 2, 'Terrón de azúcar', 'Se rompe cuando desaparece una combinación justo al lado. Los bloques gruesos necesitan varios golpes.'),
    h('div', { class: 'nw-erkl' }, h('img', { src: B.sirupUrl(px), alt: '' }), h('p', null, h('b', null, 'Almíbar'), ' – se pega debajo de las piezas. Haz combinaciones ahí y desaparece.')),
    erkl('watte', 0, 'Algodón de azúcar', 'Atrapa una golosina. Se deshace cuando esa pieza entra en una combinación o recibe un golpe.'),
    erkl('karamell', 0, 'Caramelo', 'Crece si en una jugada no quitas nada. Las combinaciones al lado lo limpian.'),
    erkl('paeck', 0, 'Paquetes', 'Llévalos hasta abajo, a las flechas verdes.'),
    h('p', null, h('b', null, 'Ayudas: '), '🥄 La cuchara saca una pieza, 🧹 la escoba barre una fila, 🔄 el cambio funciona aunque no haya combinación. Si un nivel no sale varias veces, Zumbita te ayuda sola con jugadas extra.'),
    h('p', null, 'Sin esperas, sin anuncios, nada que comprar – las monedas solo se ganan jugando.'),
    knopf('¡Entendido!', 'nw-gruen nw-breit', function () { A.blattZu(); })]);
}

/* ═════════ Naschladen ═════════ */
function laden(A, fokus, danach) {
  var d = A.d;
  function male() {
    var liste = WAREN.map(function (w) {
      var hat = d.vorrat[w.id] || 0, kann = d.muenzen >= w.preis;
      var z = h('div', { class: 'nw-zeile', style: fokus === w.id ? { boxShadow: 'inset 0 0 0 2px #ffd98a, 0 0 16px rgba(255,200,80,.35)', background: 'rgba(255,217,138,.14)' } : null },
        h('span', { class: 'nw-emo', style: { width: '40px', display: 'flex', justifyContent: 'center' } }, wareBild(w, 64)),
        h('div', { style: { flex: '1' } }, w.name, h('small', null, w.text + ' Tienes: ' + hat)),
        knopf([emo('🪙'), ' ' + w.preis], kann ? 'nw-gelb nw-klein' : 'nw-grau nw-klein', function () {
          if (d.muenzen < w.preis) { A.toast('Aún no tienes monedas suficientes – cada nivel superado te da algunas.'); return; }
          d.muenzen -= w.preis; d.vorrat[w.id] = (d.vorrat[w.id] || 0) + 1; A.klang.spiele('muenze'); A.speichere();
          if (danach) danach();
          male();
        }));
      return z;
    });
    blatt(A, [h('h2', null, '🛍️ Tienda dulce'),
      h('p', { style: { textAlign: 'center', fontWeight: '900' } }, 'Tienes ', emo('🪙'), ' ' + zahl(d.muenzen) + ' monedas'),
      h('div', { class: 'nw-menue-liste' }, liste),
      h('p', { style: { fontSize: '13.5px', textAlign: 'center', color: 'rgba(255,255,255,.62)' } }, 'Aquí solo pagas con monedas del juego – nunca con dinero real.'),
      knopf('Listo', 'nw-grau nw-breit', function () { A.blattZu(); })]);
  }
  male();
}

/* ═════════ Truhe / Geschenk ═════════ */
function truhe(A, titel, sym, gaben, fertig) {
  var liste = h('div', { class: 'nw-belohnung', style: { minHeight: '40px' } });
  var b = blatt(A, [h('h2', null, titel), h('div', { class: 'nw-truhe-auf' }, sym), liste,
    knopf('¡Genial, gracias!', 'nw-gruen nw-breit', function () { A.blattZu(); if (fertig) fertig(); })], true);
  A.klang.spiele('neu');
  gaben.forEach(function (g, k) { setTimeout(function () { liste.appendChild(h('span', null, g)); A.klang.spiele(k % 2 ? 'muenze' : 'stern', { nr: k }); }, 600 + k * 260); });
  return b;
}

NT.seiten = { karte: karte, info: info, gewonnen: gewonnen, verloren: verloren, pause: pause, einstellungen: einstellungen, soGehts: soGehts, laden: laden, truhe: truhe, blatt: blatt,
  WAREN: WAREN, ware: ware, sterneGesamt: sterneGesamt, summsi: summsi, knopf: knopf, weltFarben: weltFarben };
})();
/* Naschwerk – Summsis Konditorei: das Ziel für lange Zeit.
   Mit den Sternen aus den Leveln baut man Summsis Laden Stück für Stück aus (12 Stücke mit je 3 Stufen).
   Am Anfang ist der Raum leer und dunkel, mit jedem Stück wird er heller und gemütlicher.
   Ist ein Laden fertig: große Belohnung, dauerhaft mehr Münzen pro Sieg, und der nächste Laden öffnet –
   ohne Ende, jeder Laden mit eigener Farbwelt und eigenem Prunkstück, jeder etwas teurer.
   Der Raum wird als „Puppenhaus“ mit Goldrahmen gemalt (feste Bühne 1000 × 1100, passt sich ein). */
(function () {
'use strict';
var NT = window.NaschTeile, B = NT.bild, St = NT.stil, h = St.h, emo = St.emo, zahl = St.zahl;
var rgba = B.rgba, mische = B.mische;
var W = 1000, H = 1100, VX = 500, VY = 420;

var LAEDEN = [
  { name: 'Panadería de Zumbita', kurz: 'Panadería', sym: '🧁', wand: '#f3c6d2', muster: '#e3a0b5', sockel: '#7c3a52', holz: '#a8673c', boden: '#b98352', boden2: '#ecd6b8', akzent: '#ff5f9e', akzent2: '#ffd1e4', prunk: 'torte', prunkName: 'Torre de pastel' },
  { name: 'Heladería Estrella Polar', kurz: 'Heladería', sym: '🍨', wand: '#c4ece8', muster: '#97d8d0', sockel: '#2d6b86', holz: '#e9dfcf', boden: '#7fbccc', boden2: '#f4fbff', akzent: '#36b6ff', akzent2: '#d7f3ff', prunk: 'eis', prunkName: 'Carrito de helados' },
  { name: 'Fábrica de Chocolate', kurz: 'Chocolatería', sym: '🍫', wand: '#b07a52', muster: '#946140', sockel: '#45220f', holz: '#6d3b1f', boden: '#5a3420', boden2: '#d6b088', akzent: '#f0b24a', akzent2: '#ffe2a8', prunk: 'brunnen', prunkName: 'Fuente de chocolate' },
  { name: 'Casita de Jengibre', kurz: 'Casita de Jengibre', sym: '🎄', wand: '#f2e1c0', muster: '#dfbf88', sockel: '#8c2626', holz: '#9a5a2a', boden: '#a8683a', boden2: '#f6ecd8', akzent: '#e03a3a', akzent2: '#ffd7d0', prunk: 'baum', prunkName: 'Árbol de jengibre' },
  { name: 'Confitería Real', kurz: 'Confitería Real', sym: '🍬', wand: '#cfaef0', muster: '#b38be0', sockel: '#47207a', holz: '#efe0ff', boden: '#7a52b0', boden2: '#fff4d6', akzent: '#ffc933', akzent2: '#fff0b8', prunk: 'karussell', prunkName: 'Carrusel de caramelos' },
  { name: 'Cafetería de las Nubes', kurz: 'Cafetería de las Nubes', sym: '☁️', wand: '#dbe8ff', muster: '#bdd0f8', sockel: '#53679f', holz: '#ffffff', boden: '#9fb4e6', boden2: '#ffffff', akzent: '#ff7fca', akzent2: '#ffe0f3', prunk: 'watte', prunkName: 'Nube de algodón de azúcar' }
];
/* die 12 Stücke – x/y = wo das Bau-Bläschen sitzt (Bühnen-Maß) */
var STUECKE = [
  { id: 'boden', name: 'Suelo', sym: '🪵', x: 500, y: 1045, s: ['Tablas de madera', 'Baldosas', 'Mármol con oro'] },
  { id: 'tapete', name: 'Paredes', sym: '🎨', x: 250, y: 140, s: ['Pintura fresca', 'Papel decorado', 'Cuadros dorados'] },
  { id: 'lampen', name: 'Lámparas', sym: '💡', x: 750, y: 140, s: ['Dos lámparas', 'Pantallas bonitas', 'Guirnalda de luces'] },
  { id: 'theke', name: 'Mostrador', sym: '🛎️', x: 590, y: 735, s: ['Mostrador de madera', 'Mostrador glaseado', 'Caja dorada'] },
  { id: 'fenster', name: 'Ventana', sym: '🪟', x: 260, y: 350, s: ['Ventana grande', 'Cortinas', 'Flores y luces'] },
  { id: 'ofen', name: 'Horno', sym: '🔥', x: 500, y: 430, s: ['Horno de piedra', 'Campana de cobre', 'Azulejos y brasas'] },
  { id: 'vitrine', name: 'Vitrina de pasteles', sym: '🍰', x: 365, y: 585, s: ['Vitrina de cristal', 'Más pasteles', 'Oro y brillo'] },
  { id: 'regal', name: 'Estante', sym: '🫙', x: 745, y: 380, s: ['Estante de madera', 'Frascos llenos', 'Corona y luz'] },
  { id: 'tisch', name: 'Mesa de café', sym: '☕', x: 270, y: 965, s: ['Mesa y sillas', 'Mantel', 'Pastel y té'] },
  { id: 'pflanze', name: 'Planta', sym: '🪴', x: 75, y: 880, s: ['Planta pequeña', 'Planta grande', 'En flor'] },
  { id: 'schild', name: 'Letrero', sym: '🪧', x: 500, y: 128, s: ['Letrero de madera', 'Letrero de colores', 'Letrero luminoso'] },
  { id: 'prunk', name: 'Pieza estrella', sym: '🏆', x: 775, y: 860, s: ['Montar', 'Más grande', 'Espléndido'], prunk: true }
];
var RAENGE = [[0, 'Aprendiz'], [8, 'Ayudante de horno'], [24, 'Oficial de horno'], [48, 'Chef de repostería'], [80, 'Chef maestro'], [120, 'Gran chef'], [170, 'Artista del azúcar'], [230, 'Leyenda pastelera']];

/* ───────── Spielstand ───────── */
function stand(d) {
  if (!d.kond || typeof d.kond !== 'object') d.kond = {};
  var k = d.kond;
  if (!k.st || typeof k.st !== 'object') k.st = {};
  k.nr = k.nr | 0; k.aus = k.aus | 0; k.bau = k.bau | 0; k.fertig = k.fertig | 0;
  return k;
}
function laden(nr) {
  var L = LAEDEN[nr % LAEDEN.length], runde = Math.floor(nr / LAEDEN.length);
  var o = {}; for (var q in L) o[q] = L[q];
  o.nr = nr; o.runde = runde;
  if (runde) o.name = L.name + ' ' + ['', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][Math.min(7, runde)] + (runde > 7 ? ' ' + (runde + 1) : '');
  return o;
}
function sterneGesamt(d) { var s = 0; for (var n in d.sterne) s += d.sterne[n]; return s; }
function sterneFrei(d) { return Math.max(0, sterneGesamt(d) - stand(d).aus); }
function preis(nr, st, stufe) { return stufe + nr + (st.prunk ? 1 : 0); }
function stufeVon(d, id) { return stand(d).st[id] | 0; }
function gebaut(d) { var k = stand(d), n = 0; STUECKE.forEach(function (s) { n += Math.min(3, k.st[s.id] | 0); }); return n; }
function ladenFertig(d) { return gebaut(d) >= STUECKE.length * 3; }
/* was als Nächstes dran ist: das günstigste Stück (bei Gleichstand in der Listen-Reihenfolge) */
function naechstes(d) {
  var k = stand(d), best = null;
  STUECKE.forEach(function (s) {
    var st = k.st[s.id] | 0; if (st >= 3) return;
    var p = preis(k.nr, s, st + 1);
    if (!best || p < best.p) best = { s: s, stufe: st + 1, p: p };
  });
  return best;
}
function kannBauen(d) { var n = naechstes(d); return !!n && sterneFrei(d) >= n.p; }
function rang(d) {
  var b = stand(d).bau, r = RAENGE[0], naechst = null;
  for (var i = 0; i < RAENGE.length; i++) { if (b >= RAENGE[i][0]) r = RAENGE[i]; else { naechst = RAENGE[i]; break; } }
  return { name: r[1], bau: b, naechst: naechst, nr: RAENGE.indexOf(r) };
}
/* dauerhafter Bonus: +5 Münzen je Sieg für jeden fertigen Laden (höchstens +30) */
function muenzBonus(d) { return Math.min(30, 5 * stand(d).fertig); }

/* ───────── Mal-Helfer ───────── */
function pfad(c, p) { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.closePath(); }
function lg(c, x0, y0, x1, y1, s) { var g = c.createLinearGradient(x0, y0, x1, y1); for (var i = 0; i < s.length; i += 2) g.addColorStop(s[i], s[i + 1]); return g; }
function rg(c, x, y, r0, r1, s) { var g = c.createRadialGradient(x, y, r0, x, y, r1); for (var i = 0; i < s.length; i += 2) g.addColorStop(s[i], s[i + 1]); return g; }
function rr(c, x, y, w, hh, r) { c.beginPath(); B.rundeck(c, x, y, w, hh, r); }
function DK(f, t) { return mische(f, '#120818', t); }
function HL(f, t) { return mische(f, '#ffffff', t); }
function schatten(c, blur, oy, a) { c.shadowColor = 'rgba(20,6,20,' + (a == null ? 0.35 : a) + ')'; c.shadowBlur = blur; c.shadowOffsetY = oy || 0; c.shadowOffsetX = 0; }
function ohneSchatten(c) { c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0; }
function kreis(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); }
function ellipse(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); }
function zufall(seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
/* x-Lage einer Bodenlinie, die hinten bei xb beginnt, in der Höhe y */
function tief(xb, y) { return VX + (xb - VX) * ((y - VY) / 280); }
function goldVerlauf(c, x0, y0, x1, y1) { return lg(c, x0, y0, x1, y1, [0, '#fff3c8', 0.35, '#f2c86a', 0.7, '#c08a34', 1, '#8a5a1e']); }
function funkel(c, x, y, r, a) {
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a == null ? 0.9 : a;
  c.fillStyle = rg(c, x, y, 0, r * 2.2, [0, 'rgba(255,250,220,.9)', 1, 'rgba(255,220,140,0)']); kreis(c, x, y, r * 2.2); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); B.stern4(c, x, y, r); c.fill();
  c.restore();
}
function licht(c, x, y, r, farbe, a) {
  c.save(); c.globalCompositeOperation = 'lighter';
  c.fillStyle = rg(c, x, y, 0, r, [0, rgba(farbe, a), 0.45, rgba(farbe, a * 0.35), 1, rgba(farbe, 0)]);
  c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}

/* kleiner Kuchen (für Vitrine, Theke, Tisch) */
function kuchen(c, x, y, w, farbe, art) {
  var hh = w * 0.62;
  c.save();
  schatten(c, w * 0.15, w * 0.05, 0.3);
  /* Teig */
  c.fillStyle = lg(c, x - w / 2, 0, x + w / 2, 0, [0, '#c98a52', 0.5, '#f2c98a', 1, '#a86a36']);
  rr(c, x - w / 2, y - hh, w, hh, w * 0.12); c.fill(); ohneSchatten(c);
  /* Creme-Schicht */
  c.fillStyle = HL(farbe, 0.55); c.fillRect(x - w / 2, y - hh * 0.55, w, hh * 0.12);
  /* Guss mit Tropfen */
  c.fillStyle = lg(c, 0, y - hh, 0, y - hh * 0.5, [0, HL(farbe, 0.35), 1, farbe]);
  c.beginPath(); c.moveTo(x - w / 2, y - hh + w * 0.1);
  for (var i = 0; i <= 6; i++) { var px = x - w / 2 + (w * i) / 6, tr = i % 2 ? hh * 0.42 : hh * 0.26; c.lineTo(px, y - hh + tr); }
  c.lineTo(x + w / 2, y - hh + w * 0.1); c.quadraticCurveTo(x + w / 2, y - hh - w * 0.04, x + w / 2 - w * 0.12, y - hh - w * 0.04);
  c.lineTo(x - w / 2 + w * 0.12, y - hh - w * 0.04); c.quadraticCurveTo(x - w / 2, y - hh - w * 0.04, x - w / 2, y - hh + w * 0.1); c.fill();
  /* Glanz */
  c.fillStyle = 'rgba(255,255,255,.45)'; ellipse(c, x - w * 0.18, y - hh + w * 0.02, w * 0.18, w * 0.04); c.fill();
  /* oben drauf */
  if (art === 1) { c.fillStyle = rg(c, x - w * 0.05, y - hh - w * 0.16, 1, w * 0.14, [0, '#ff8a8a', 1, '#c4102a']); kreis(c, x, y - hh - w * 0.1, w * 0.11); c.fill(); }
  else if (art === 2) { c.fillStyle = '#fff'; for (var k = 0; k < 3; k++) { kreis(c, x - w * 0.25 + k * w * 0.25, y - hh - w * 0.04, w * 0.08); c.fill(); } c.fillStyle = '#e8364f'; kreis(c, x, y - hh - w * 0.13, w * 0.07); c.fill(); }
  else { c.fillStyle = '#4a2410'; for (var m = 0; m < 4; m++) { c.fillRect(x - w * 0.3 + m * w * 0.18, y - hh - w * 0.07, w * 0.08, w * 0.08); } }
  c.restore();
}
function glas(c, x, y, w, hh, farbe) {
  c.save();
  c.fillStyle = lg(c, x, 0, x + w, 0, [0, 'rgba(255,255,255,.35)', 0.5, 'rgba(255,255,255,.12)', 1, 'rgba(255,255,255,.3)']);
  rr(c, x, y, w, hh, w * 0.18); c.fill();
  c.fillStyle = lg(c, 0, y + hh * 0.35, 0, y + hh, [0, HL(farbe, 0.2), 1, DK(farbe, 0.2)]);
  rr(c, x + w * 0.1, y + hh * 0.35, w * 0.8, hh * 0.58, w * 0.12); c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)';
  for (var i = 0; i < 4; i++) { kreis(c, x + w * (0.25 + (i % 2) * 0.4), y + hh * (0.48 + Math.floor(i / 2) * 0.22), w * 0.08); c.fill(); }
  c.fillStyle = DK(farbe, 0.35); rr(c, x + w * 0.05, y - hh * 0.12, w * 0.9, hh * 0.16, w * 0.06); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = Math.max(1.5, w * 0.05);
  c.beginPath(); c.moveTo(x + w * 0.18, y + hh * 0.15); c.lineTo(x + w * 0.18, y + hh * 0.8); c.stroke();
  c.restore();
}

/* ───────── Der Raum ───────── */
function raum(c, T, st, r) {
  var wandStufe = st.tapete | 0;
  var wand = wandStufe ? T.wand : mische(T.wand, '#8e8790', 0.62);
  var muster = wandStufe ? T.muster : mische(T.muster, '#837c86', 0.62);
  /* Decke */
  pfad(c, [[0, 0], [W, 0], [870, 70], [130, 70]]);
  c.fillStyle = lg(c, 0, 0, 0, 70, [0, DK(wand, 0.72), 1, DK(wand, 0.5)]); c.fill();
  /* Seitenwände */
  pfad(c, [[0, 0], [130, 70], [130, 700], [0, 798]]);
  c.fillStyle = lg(c, 0, 0, 130, 0, [0, DK(wand, 0.6), 1, DK(wand, 0.3)]); c.fill();
  pfad(c, [[W, 0], [870, 70], [870, 700], [W, 798]]);
  c.fillStyle = lg(c, W, 0, 870, 0, [0, DK(wand, 0.6), 1, DK(wand, 0.3)]); c.fill();
  /* Rückwand */
  c.fillStyle = lg(c, 0, 70, 0, 700, [0, HL(wand, 0.08), 1, DK(wand, 0.12)]); c.fillRect(130, 70, 740, 630);
  c.save(); c.beginPath(); c.rect(130, 70, 740, 490); c.clip();
  if (wandStufe === 1) {
    for (var x = 130; x < 870; x += 46) { c.fillStyle = rgba(muster, 0.55); c.fillRect(x, 70, 22, 490); }
  } else if (wandStufe >= 2) {
    /* Rauten-Muster mit kleinen Blüten */
    c.strokeStyle = rgba(muster, 0.9); c.lineWidth = 3;
    for (var a = -600; a < 900; a += 70) { c.beginPath(); c.moveTo(130 + a, 70); c.lineTo(130 + a + 490, 560); c.stroke(); c.beginPath(); c.moveTo(870 - a, 70); c.lineTo(870 - a - 490, 560); c.stroke(); }
    c.fillStyle = rgba(HL(muster, 0.4), 0.9);
    for (var yy = 105; yy < 560; yy += 70) for (var xx = 130 + ((yy - 105) / 70 % 2 ? 35 : 0); xx < 880; xx += 70) { kreis(c, xx, yy, 6); c.fill(); }
  } else {
    /* rauer Putz: ein paar Flecken */
    var z = zufall(7);
    for (var f = 0; f < 26; f++) { c.fillStyle = 'rgba(0,0,0,' + (0.03 + z() * 0.05) + ')'; ellipse(c, 130 + z() * 740, 70 + z() * 490, 20 + z() * 40, 12 + z() * 20); c.fill(); }
  }
  c.restore();
  /* Sockel unten an der Wand */
  var sockel = wandStufe ? T.sockel : mische(T.sockel, '#5a5458', 0.6);
  c.fillStyle = lg(c, 0, 560, 0, 700, [0, HL(sockel, 0.12), 1, DK(sockel, 0.25)]); c.fillRect(130, 560, 740, 140);
  c.fillStyle = rgba(HL(sockel, 0.35), 0.9); c.fillRect(130, 556, 740, 8);
  if (wandStufe >= 1) {
    c.strokeStyle = rgba(HL(sockel, 0.3), 0.7); c.lineWidth = 3;
    for (var p = 0; p < 7; p++) { rr(c, 148 + p * 104, 580, 86, 100, 8); c.stroke(); }
  }
  if (wandStufe >= 3) {
    /* goldene Zierleiste oben + Bilderrahmen */
    c.fillStyle = goldVerlauf(c, 0, 70, 0, 92); c.fillRect(130, 70, 740, 20);
    c.fillStyle = goldVerlauf(c, 0, 550, 0, 566); c.fillRect(130, 552, 740, 12);
    [[160, 195, 'herz'], [600, 200, 'stern']].forEach(function (b, i) {
      if (i === 0 && (st.fenster | 0)) return; /* das Fenster hängt da */
      if (i === 1 && (st.regal | 0)) return;
      bild(c, b[0], b[1], T, b[2]);
    });
    bild(c, 372, 215, T, 'torte', 0.7); bild(c, 572, 215, T, 'herz', 0.7);
  }
  /* Boden */
  boden(c, T, st.boden | 0);
  /* Kante zwischen Wand und Boden */
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(130, 698, 740, 6);
}
function bild(c, x, y, T, motiv, sk) {
  sk = sk || 1; var w = 90 * sk, hh = 110 * sk;
  c.save(); schatten(c, 10, 5, 0.35);
  c.fillStyle = goldVerlauf(c, x, y, x + w, y + hh); rr(c, x, y, w, hh, 8 * sk); c.fill(); ohneSchatten(c);
  c.fillStyle = lg(c, 0, y, 0, y + hh, [0, HL(T.akzent2, 0.4), 1, T.akzent2]); rr(c, x + 9 * sk, y + 9 * sk, w - 18 * sk, hh - 18 * sk, 4 * sk); c.fill();
  var cx = x + w / 2, cy = y + hh / 2;
  c.fillStyle = T.akzent;
  if (motiv === 'herz') { c.beginPath(); c.moveTo(cx, cy + 18 * sk); c.bezierCurveTo(cx - 34 * sk, cy - 4 * sk, cx - 14 * sk, cy - 30 * sk, cx, cy - 12 * sk); c.bezierCurveTo(cx + 14 * sk, cy - 30 * sk, cx + 34 * sk, cy - 4 * sk, cx, cy + 18 * sk); c.fill(); }
  else if (motiv === 'stern') { c.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr2 = (i % 2 ? 11 : 26) * sk; c.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2); } c.closePath(); c.fill(); }
  else kuchen(c, cx, cy + 22 * sk, 46 * sk, T.akzent, 1);
  c.restore();
}
function boden(c, T, stufe) {
  var zeilen = [1, 1.12, 1.27, 1.45, 1.67, 1.93, 2.24, 2.6], i, j;
  var b1 = stufe ? T.boden : mische(T.boden, '#6f6a6c', 0.65), b2 = stufe >= 2 ? T.boden2 : mische(b1, '#ffffff', 0.08);
  /* Grundfläche */
  pfad(c, [[130, 700], [870, 700], [W, 798], [W, H], [0, H], [0, 798]]);
  c.fillStyle = lg(c, 0, 700, 0, H, [0, DK(b1, 0.25), 1, b1]); c.fill();
  c.save(); pfad(c, [[130, 700], [870, 700], [W, 798], [W, H], [0, H], [0, 798]]); c.clip();
  var xs = []; for (i = -9; i <= 18; i++) xs.push(130 + i * (740 / 9));
  if (stufe === 0) {
    var z = zufall(3);
    for (i = 0; i < 40; i++) { c.fillStyle = 'rgba(0,0,0,' + (0.03 + z() * 0.05) + ')'; ellipse(c, z() * W, 710 + z() * 380, 30 + z() * 60, 6 + z() * 12); c.fill(); }
  } else if (stufe === 1) {
    /* Dielen: Linien zum Fluchtpunkt, versetzte Stöße */
    for (i = 0; i < xs.length - 1; i++) {
      c.fillStyle = i % 2 ? rgba(DK(b1, 0.12), 0.6) : rgba(HL(b1, 0.1), 0.5);
      pfad(c, [[xs[i], 700], [xs[i + 1], 700], [tief(xs[i + 1], H), H], [tief(xs[i], H), H]]); c.fill();
    }
    c.strokeStyle = rgba(DK(b1, 0.5), 0.6); c.lineWidth = 2;
    for (i = 0; i < xs.length; i++) { c.beginPath(); c.moveTo(xs[i], 700); c.lineTo(tief(xs[i], H), H); c.stroke(); }
  } else {
    /* Fliesen / Marmor im Schachbrett */
    for (j = 0; j < zeilen.length - 1; j++) {
      var y0 = VY + 280 * zeilen[j], y1 = VY + 280 * zeilen[j + 1];
      for (i = 0; i < xs.length - 1; i++) {
        c.fillStyle = (i + j) % 2 ? b1 : b2;
        pfad(c, [[tief(xs[i], y0), y0], [tief(xs[i + 1], y0), y0], [tief(xs[i + 1], y1), y1], [tief(xs[i], y1), y1]]); c.fill();
      }
    }
    if (stufe >= 3) {
      /* Marmor-Adern + Goldfugen */
      var z2 = zufall(11); c.strokeStyle = 'rgba(120,100,120,.22)'; c.lineWidth = 2;
      for (i = 0; i < 18; i++) { var sx = z2() * W, sy = 720 + z2() * 360; c.beginPath(); c.moveTo(sx, sy); c.bezierCurveTo(sx + 40, sy + 10, sx + 60, sy - 14, sx + 110, sy + 6); c.stroke(); }
      c.strokeStyle = 'rgba(230,190,110,.75)'; c.lineWidth = 2.5;
      for (j = 0; j < zeilen.length; j++) { var yz = VY + 280 * zeilen[j]; c.beginPath(); c.moveTo(0, yz); c.lineTo(W, yz); c.stroke(); }
    }
    c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 1.5;
    for (i = 0; i < xs.length; i++) { c.beginPath(); c.moveTo(xs[i], 700); c.lineTo(tief(xs[i], H), H); c.stroke(); }
  }
  /* Spiegelung / Glanz vorn */
  if (stufe >= 2) { c.fillStyle = lg(c, 0, 700, 0, H, [0, 'rgba(255,255,255,0)', 0.6, 'rgba(255,255,255,.08)', 1, 'rgba(255,255,255,.16)']); c.fillRect(0, 700, W, 400); }
  c.restore();
}

/* ───────── Die Stücke ───────── */
function fenster(c, T, s, zeit) {
  var x = 160, y = 190, w = 200, hh = 310, bogen = w / 2;
  c.save();
  /* Rahmen-Schatten */
  schatten(c, 18, 8, 0.4);
  c.fillStyle = T.holz; c.beginPath(); c.moveTo(x - 14, y + hh + 14); c.lineTo(x - 14, y + bogen); c.arc(x + w / 2, y + bogen, bogen + 14, Math.PI, 0); c.lineTo(x + w + 14, y + hh + 14); c.closePath(); c.fill();
  ohneSchatten(c);
  /* Blick nach draußen: Abendhimmel, Mond, Dächer mit Lichtern */
  c.save(); c.beginPath(); c.moveTo(x, y + hh); c.lineTo(x, y + bogen); c.arc(x + w / 2, y + bogen, bogen, Math.PI, 0); c.lineTo(x + w, y + hh); c.closePath(); c.clip();
  c.fillStyle = lg(c, 0, y, 0, y + hh, [0, '#151a44', 0.6, '#3a3a86', 1, '#7a5aa8']); c.fillRect(x, y, w, hh);
  var z = zufall(21); c.fillStyle = '#fff';
  for (var i = 0; i < 18; i++) { c.globalAlpha = 0.4 + z() * 0.6; kreis(c, x + z() * w, y + z() * hh * 0.55, 1 + z() * 1.8); c.fill(); }
  c.globalAlpha = 1;
  c.fillStyle = rg(c, x + w * 0.7, y + 70, 0, 60, [0, 'rgba(255,245,200,.55)', 1, 'rgba(255,245,200,0)']); c.fillRect(x, y, w, 160);
  c.fillStyle = '#fff6d8'; kreis(c, x + w * 0.7, y + 70, 20); c.fill();
  c.fillStyle = '#3a3a86'; kreis(c, x + w * 0.7 + 9, y + 64, 17); c.fill();
  var dach = DK('#3a2a5a', 0.2);
  [[0, 230, 70], [55, 205, 60], [105, 240, 55], [150, 215, 60]].forEach(function (d) {
    c.fillStyle = dach; c.fillRect(x + d[0], y + d[1], d[2], hh - d[1]);
    c.beginPath(); c.moveTo(x + d[0] - 6, y + d[1]); c.lineTo(x + d[0] + d[2] / 2, y + d[1] - 30); c.lineTo(x + d[0] + d[2] + 6, y + d[1]); c.fill();
    c.fillStyle = 'rgba(255,214,120,.95)'; c.fillRect(x + d[0] + 12, y + d[1] + 18, 10, 13); c.fillRect(x + d[0] + d[2] - 24, y + d[1] + 40, 10, 13);
  });
  c.restore();
  /* Sprossen + Glanz */
  c.fillStyle = T.holz; c.fillRect(x + w / 2 - 5, y + 10, 10, hh - 10); c.fillRect(x, y + hh * 0.55, w, 10);
  c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.moveTo(x + 20, y + hh); c.lineTo(x + 70, y + 60); c.lineTo(x + 100, y + 60); c.lineTo(x + 50, y + hh); c.fill();
  /* Fensterbank */
  c.fillStyle = lg(c, 0, y + hh + 8, 0, y + hh + 30, [0, HL(T.holz, 0.25), 1, DK(T.holz, 0.2)]); rr(c, x - 26, y + hh + 8, w + 52, 22, 6); c.fill();
  if (s >= 2) {
    /* Vorhänge mit Raffband */
    [-1, 1].forEach(function (seite) {
      var ax = seite < 0 ? x - 30 : x + w + 30;
      c.fillStyle = lg(c, ax - 40 * seite, 0, ax + 20 * seite, 0, [0, DK(T.akzent, 0.15), 0.5, T.akzent, 1, HL(T.akzent, 0.3)]);
      c.beginPath(); c.moveTo(ax, y - 30); c.lineTo(ax + 70 * seite * -1, y - 30);
      c.quadraticCurveTo(ax + 20 * -seite, y + 160, ax + 50 * -seite, y + 200);
      c.quadraticCurveTo(ax + 30 * -seite, y + 260, ax + 8 * -seite, y + hh + 6); c.lineTo(ax, y + hh + 6); c.closePath(); c.fill();
      c.strokeStyle = rgba(DK(T.akzent, 0.35), 0.5); c.lineWidth = 3;
      for (var f = 1; f < 4; f++) { c.beginPath(); c.moveTo(ax + f * 14 * -seite, y - 26); c.quadraticCurveTo(ax + (f * 10 + 10) * -seite, y + 160, ax + f * 6 * -seite, y + hh); c.stroke(); }
      c.fillStyle = goldVerlauf(c, 0, y + 190, 0, y + 210); rr(c, ax + 58 * -seite - 14, y + 192, 28, 16, 6); c.fill();
    });
    c.fillStyle = goldVerlauf(c, 0, y - 40, 0, y - 26); rr(c, x - 50, y - 40, w + 100, 12, 6); c.fill();
  }
  if (s >= 3) {
    /* Blumenkasten */
    c.fillStyle = lg(c, 0, y + hh - 10, 0, y + hh + 14, [0, HL(T.sockel, 0.2), 1, DK(T.sockel, 0.2)]); rr(c, x - 10, y + hh - 16, w + 20, 26, 6); c.fill();
    var bz = zufall(5);
    for (var b = 0; b < 9; b++) {
      var bx = x + 4 + b * 24, by = y + hh - 26 - bz() * 14;
      c.fillStyle = '#3f9a4a'; ellipse(c, bx, by + 10, 9, 5); c.fill();
      c.fillStyle = b % 2 ? T.akzent : '#fff3a8'; for (var k = 0; k < 5; k++) { var a = k * 1.256; kreis(c, bx + Math.cos(a) * 6, by + Math.sin(a) * 6, 5); c.fill(); }
      c.fillStyle = '#ffd34a'; kreis(c, bx, by, 3.5); c.fill();
    }
    lichterkette(c, x - 40, y - 46, x + w + 40, y - 46, 60, 9, zeit, 0.9);
  }
  c.restore();
}
function lichterkette(c, x0, y0, x1, y1, durch, n, zeit, a) {
  var FARBEN = ['#ffd85a', '#ff7aa8', '#7ad8ff', '#a6ff8a', '#ffb35a'];
  c.save(); c.strokeStyle = 'rgba(40,30,40,.7)'; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, y0 + durch * 2, x1, y1); c.stroke();
  for (var i = 0; i <= n; i++) {
    var t = i / n, px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * (x0 + x1) / 2 + t * t * x1, py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + durch * 2) + t * t * y1;
    var f = FARBEN[i % FARBEN.length], bl = 0.65 + 0.35 * Math.sin((zeit || 0) / 400 + i * 1.7);
    licht(c, px, py + 6, 26, f, 0.55 * bl * (a || 1));
    c.fillStyle = HL(f, 0.3); ellipse(c, px, py + 7, 5, 7); c.fill();
  }
  c.restore();
}
function ofen(c, T, s, zeit) {
  var x = 405, y = 290, w = 190, hh = 360;
  c.save();
  if (s >= 2) {
    /* Kupferhaube + Rohr bis zur Decke */
    c.fillStyle = lg(c, x, 0, x + w, 0, [0, '#8a4a22', 0.35, '#f0a76a', 0.6, '#c06a32', 1, '#6a3412']);
    c.fillRect(x + w / 2 - 22, 70, 44, 120);
    c.beginPath(); c.moveTo(x + 10, y + 10); c.lineTo(x + w / 2 - 34, 185); c.lineTo(x + w / 2 + 34, 185); c.lineTo(x + w - 10, y + 10); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x + w / 2 - 14, 70, 6, 120);
  }
  /* Steinkörper */
  schatten(c, 20, 8, 0.4);
  c.fillStyle = lg(c, x, 0, x + w, 0, [0, '#9a5040', 0.5, '#c4705a', 1, '#843e30']);
  c.beginPath(); c.moveTo(x, y + hh); c.lineTo(x, y + 80); c.quadraticCurveTo(x + w / 2, y - 40, x + w, y + 80); c.lineTo(x + w, y + hh); c.closePath(); c.fill(); ohneSchatten(c);
  /* Ziegel-Fugen */
  c.save(); c.clip(); c.strokeStyle = 'rgba(60,20,10,.35)'; c.lineWidth = 3;
  for (var r = 0; r < 12; r++) { var yy = y + 10 + r * 30; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke(); for (var q = (r % 2 ? 20 : 45); q < w; q += 50) { c.beginPath(); c.moveTo(x + q, yy); c.lineTo(x + q, yy + 30); c.stroke(); } }
  c.restore();
  /* Öffnung mit Glut */
  var ox = x + 40, oy = y + 120, ow = w - 80, oh = 110;
  c.fillStyle = '#1e0a06'; c.beginPath(); c.moveTo(ox, oy + oh); c.lineTo(ox, oy + 40); c.quadraticCurveTo(ox + ow / 2, oy - 18, ox + ow, oy + 40); c.lineTo(ox + ow, oy + oh); c.closePath(); c.fill();
  var flacker = 0.8 + 0.2 * Math.sin((zeit || 0) / 130) * Math.sin((zeit || 0) / 71);
  c.save(); c.clip();
  c.fillStyle = rg(c, ox + ow / 2, oy + oh, 4, ow * 0.8, [0, 'rgba(255,230,120,' + (0.95 * flacker) + ')', 0.4, 'rgba(255,120,30,.8)', 1, 'rgba(120,20,0,0)']); c.fillRect(ox, oy - 20, ow, oh + 20);
  for (var fl = 0; fl < 5; fl++) {
    var fx = ox + 16 + fl * (ow - 32) / 4, fh = (30 + 16 * Math.sin((zeit || 0) / 160 + fl * 2)) * (s >= 3 ? 1.3 : 1);
    c.fillStyle = 'rgba(255,190,60,.9)'; c.beginPath(); c.moveTo(fx - 10, oy + oh); c.quadraticCurveTo(fx - 8, oy + oh - fh * 0.6, fx, oy + oh - fh); c.quadraticCurveTo(fx + 8, oy + oh - fh * 0.6, fx + 10, oy + oh); c.fill();
  }
  c.restore();
  /* Bogen-Steine */
  c.strokeStyle = s >= 3 ? goldVerlauf(c, ox, oy, ox + ow, oy) : '#e2b098'; c.lineWidth = 10;
  c.beginPath(); c.moveTo(ox - 4, oy + oh); c.lineTo(ox - 4, oy + 40); c.quadraticCurveTo(ox + ow / 2, oy - 24, ox + ow + 4, oy + 40); c.lineTo(ox + ow + 4, oy + oh); c.stroke();
  if (s >= 2) {
    /* Brote oben drauf */
    [[x + 55, y + 72], [x + 95, y + 58], [x + 135, y + 72]].forEach(function (b) {
      c.fillStyle = lg(c, 0, b[1] - 16, 0, b[1] + 10, [0, '#f6c27a', 1, '#a8642a']); ellipse(c, b[0], b[1], 24, 14); c.fill();
      c.strokeStyle = 'rgba(90,40,10,.5)'; c.lineWidth = 2.5; for (var k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(b[0] + k * 9 - 4, b[1] - 8); c.lineTo(b[0] + k * 9 + 4, b[1] + 2); c.stroke(); }
    });
  }
  if (s >= 3) {
    /* Kachel-Band */
    for (var t2 = 0; t2 < 6; t2++) { c.fillStyle = t2 % 2 ? T.akzent : '#fff8ee'; c.fillRect(x + 6 + t2 * (w - 12) / 6, y + 260, (w - 12) / 6, 26); }
    c.fillStyle = goldVerlauf(c, 0, y + 256, 0, y + 292); c.fillRect(x + 6, y + 256, w - 12, 5); c.fillRect(x + 6, y + 286, w - 12, 5);
  }
  c.restore();
  return { glut: [ox + ow / 2, oy + oh * 0.7, s >= 3 ? 260 : s >= 2 ? 210 : 170, flacker] };
}
function regal(c, T, s) {
  var x = 640, y = 190, w = 210, hh = 370, i;
  c.save();
  schatten(c, 18, 8, 0.35);
  c.fillStyle = lg(c, x, 0, x + w, 0, [0, DK(T.holz, 0.15), 0.5, T.holz, 1, DK(T.holz, 0.25)]); c.fillRect(x, y, w, hh); ohneSchatten(c);
  c.fillStyle = DK(T.holz, 0.45); c.fillRect(x + 12, y + 12, w - 24, hh - 24);
  var boeden = [y + 120, y + 240, y + hh - 12];
  boeden.forEach(function (by) { c.fillStyle = lg(c, 0, by - 8, 0, by + 8, [0, HL(T.holz, 0.25), 1, DK(T.holz, 0.2)]); c.fillRect(x + 6, by - 8, w - 12, 16); });
  var farben = [T.akzent, '#ffd34a', '#6ad4ff', '#7ae07a', '#c58bff', '#ff9a5a'];
  var anzahl = s >= 2 ? 4 : 2;
  boeden.forEach(function (by, r) {
    for (i = 0; i < anzahl; i++) {
      var gx = x + 22 + i * ((w - 44) / anzahl), gw = (w - 44) / anzahl - 8;
      if ((r + i) % 3 === 2 && s >= 2) {
        /* Keksdose */
        c.fillStyle = lg(c, gx, 0, gx + gw, 0, [0, DK(farben[(r + i) % 6], 0.2), 0.5, HL(farben[(r + i) % 6], 0.2), 1, DK(farben[(r + i) % 6], 0.3)]);
        rr(c, gx, by - 8 - 62, gw, 62, 8); c.fill();
        c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(gx + 4, by - 8 - 40, gw - 8, 14);
      } else glas(c, gx, by - 8 - 82, gw, 82, farben[(r * 2 + i) % 6]);
    }
  });
  if (s >= 3) {
    /* Krone oben + Licht unter den Böden */
    c.fillStyle = goldVerlauf(c, x, y - 40, x + w, y);
    c.beginPath(); c.moveTo(x - 12, y + 4); c.lineTo(x - 12, y - 16);
    for (i = 0; i <= 6; i++) c.quadraticCurveTo(x - 12 + (i - 0.5) * ((w + 24) / 6), y - 46, x - 12 + i * ((w + 24) / 6), y - 16);
    c.lineTo(x + w + 12, y + 4); c.closePath(); c.fill();
    boeden.slice(0, 2).forEach(function (by) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = lg(c, 0, by + 8, 0, by + 70, [0, 'rgba(255,220,140,.45)', 1, 'rgba(255,220,140,0)']); c.fillRect(x + 14, by + 8, w - 28, 62); c.restore(); });
  }
  c.restore();
}
function schild(c, T, s, zeit, name) {
  var x = 330, y = 92, w = 340, hh = 72;
  c.save();
  c.strokeStyle = s >= 2 ? '#c9a24a' : '#6a4a3a'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(x + 40, 70); c.lineTo(x + 40, y + 8); c.moveTo(x + w - 40, 70); c.lineTo(x + w - 40, y + 8); c.stroke();
  schatten(c, 14, 6, 0.4);
  c.fillStyle = s >= 2 ? lg(c, 0, y, 0, y + hh, [0, HL(T.akzent, 0.2), 1, DK(T.akzent, 0.2)]) : lg(c, 0, y, 0, y + hh, [0, HL(T.holz, 0.15), 1, DK(T.holz, 0.2)]);
  rr(c, x, y, w, hh, 18); c.fill(); ohneSchatten(c);
  if (s >= 2) { c.strokeStyle = goldVerlauf(c, x, y, x + w, y + hh); c.lineWidth = 6; rr(c, x + 5, y + 5, w - 10, hh - 10, 14); c.stroke(); }
  c.font = '400 ' + (name.length > 15 ? 30 : 36) + 'px ' + St.TITEL; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (s >= 3) { c.shadowColor = 'rgba(255,240,180,.95)'; c.shadowBlur = 18; }
  c.fillStyle = s >= 2 ? '#fff' : '#ffeedd'; c.fillText(name, x + w / 2, y + hh / 2 + 2);
  ohneSchatten(c);
  if (s >= 3) {
    for (var i = 0; i < 14; i++) {
      var px = i < 7 ? x + 14 + i * ((w - 28) / 6) : x + 14 + (i - 7) * ((w - 28) / 6), py = i < 7 ? y - 2 : y + hh + 2;
      var an = 0.6 + 0.4 * Math.sin((zeit || 0) / 300 + i);
      licht(c, px, py, 20, '#ffe7a0', 0.6 * an); c.fillStyle = '#fff6d8'; kreis(c, px, py, 4.5); c.fill();
    }
  }
  c.restore();
}
function lampen(c, T, s, zeit) {
  var orte = [[250, 200], [750, 200]];
  c.save();
  orte.forEach(function (o) {
    c.strokeStyle = 'rgba(40,24,30,.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(o[0], 70); c.lineTo(o[0], o[1] - 30); c.stroke();
    if (s >= 2) {
      c.fillStyle = lg(c, o[0] - 50, 0, o[0] + 50, 0, [0, DK(T.akzent, 0.25), 0.45, HL(T.akzent, 0.25), 1, DK(T.akzent, 0.3)]);
      c.beginPath(); c.moveTo(o[0] - 14, o[1] - 34); c.quadraticCurveTo(o[0] - 52, o[1] - 20, o[0] - 56, o[1] + 6); c.lineTo(o[0] + 56, o[1] + 6); c.quadraticCurveTo(o[0] + 52, o[1] - 20, o[0] + 14, o[1] - 34); c.closePath(); c.fill();
      c.fillStyle = goldVerlauf(c, 0, o[1] + 2, 0, o[1] + 10); c.fillRect(o[0] - 56, o[1] + 2, 112, 7);
    } else { c.fillStyle = '#3a2a30'; rr(c, o[0] - 12, o[1] - 34, 24, 18, 4); c.fill(); }
    c.fillStyle = '#fff8d8'; ellipse(c, o[0], o[1] + 12, 16, 18); c.fill();
  });
  if (s >= 3) lichterkette(c, 0, 40, W, 40, 34, 16, zeit, 1);
  c.restore();
  return orte;
}
function theke(c, T, s) {
  var x = 230, y = 640, w = 540, oben = 34, front = 150;
  c.save();
  /* Schatten auf dem Boden */
  c.fillStyle = 'rgba(20,6,20,.28)'; ellipse(c, x + w / 2, y + oben + front + 6, w * 0.56, 24); c.fill();
  /* Front */
  var fr = s >= 2 ? T.akzent : T.holz;
  c.fillStyle = lg(c, x, 0, x + w, 0, [0, DK(fr, 0.2), 0.5, HL(fr, 0.08), 1, DK(fr, 0.3)]); c.fillRect(x, y + oben, w, front);
  /* Füllungen */
  c.strokeStyle = rgba(HL(fr, 0.35), 0.75); c.lineWidth = 4;
  for (var i = 0; i < 4; i++) { rr(c, x + 18 + i * (w - 36) / 4 + 6, y + oben + 20, (w - 36) / 4 - 12, front - 40, 10); c.stroke(); }
  if (s >= 2) {
    /* Zuckerguss-Rand oben an der Front */
    c.fillStyle = '#fffaf4'; c.beginPath(); c.moveTo(x, y + oben);
    for (var g = 0; g <= 18; g++) { var gx = x + g * w / 18; c.quadraticCurveTo(gx - w / 36, y + oben + (g % 2 ? 30 : 18), gx, y + oben + 6); }
    c.lineTo(x + w, y + oben); c.closePath(); c.fill();
  }
  /* Platte (von leicht oben gesehen) */
  var pl = s >= 2 ? '#f4eef0' : HL(T.holz, 0.15);
  pfad(c, [[x + 14, y], [x + w - 14, y], [x + w + 8, y + oben], [x - 8, y + oben]]);
  c.fillStyle = lg(c, 0, y, 0, y + oben, [0, HL(pl, 0.2), 1, DK(pl, 0.08)]); c.fill();
  c.fillStyle = DK(pl, 0.25); c.fillRect(x - 8, y + oben, w + 16, 8);
  if (s >= 3) {
    c.fillStyle = goldVerlauf(c, 0, y + oben, 0, y + oben + 8); c.fillRect(x - 8, y + oben, w + 16, 8);
    c.fillStyle = goldVerlauf(c, 0, y + oben + front - 10, 0, y + oben + front); c.fillRect(x, y + oben + front - 10, w, 10);
    /* goldene Kasse */
    var kx = 600, ky = y - 74;
    schatten(c, 10, 4, 0.35);
    c.fillStyle = goldVerlauf(c, kx, ky, kx + 100, ky + 80);
    c.beginPath(); c.moveTo(kx, ky + 80); c.lineTo(kx + 8, ky + 26); c.lineTo(kx + 92, ky + 26); c.lineTo(kx + 100, ky + 80); c.closePath(); c.fill(); ohneSchatten(c);
    c.fillStyle = '#3a2a10'; rr(c, kx + 22, ky, 56, 30, 6); c.fill();
    c.fillStyle = '#7dffb0'; c.font = '700 18px ' + St.SCHRIFT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('★★★', kx + 50, ky + 15);
    c.fillStyle = '#fff2c4'; for (var t = 0; t < 6; t++) { kreis(c, kx + 24 + (t % 3) * 26, ky + 44 + Math.floor(t / 3) * 16, 6); c.fill(); }
    /* Tortenplatte mit Glocke */
    kuchen(c, 720, y + 4, 52, T.akzent, 2);
  } else if (s >= 1) {
    /* Klingel */
    c.fillStyle = goldVerlauf(c, 690, y - 30, 730, y); c.beginPath(); c.arc(710, y + 4, 22, Math.PI, 0); c.fill();
    c.fillStyle = '#8a6a2a'; c.fillRect(686, y + 2, 48, 6); kreis(c, 710, y - 20, 5); c.fill();
  }
  c.restore();
}
function vitrine(c, T, s, zeit) {
  var x = 252, y = 506, w = 226, hh = 138;
  c.save();
  schatten(c, 12, 4, 0.3);
  c.fillStyle = s >= 3 ? goldVerlauf(c, x, y + hh - 18, x + w, y + hh) : DK(T.holz, 0.1); rr(c, x - 6, y + hh - 16, w + 12, 20, 6); c.fill(); ohneSchatten(c);
  /* Rückseite des Glaskastens leicht getönt */
  c.fillStyle = 'rgba(255,255,255,.1)'; rr(c, x, y, w, hh - 14, 10); c.fill();
  var farben = [T.akzent, '#7a3a1a', '#ffd34a', '#8ad46a', '#c58bff', '#ff8a5a'];
  var reihen = s >= 2 ? 2 : 1, je = s >= 3 ? 3 : 2;
  for (var r = 0; r < reihen; r++) {
    var by = reihen === 2 ? (r === 0 ? y + 60 : y + hh - 18) : y + hh - 18;
    if (reihen === 2 && r === 0) { c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + 6, by, w - 12, 4); }
    for (var i = 0; i < je; i++) kuchen(c, x + (i + 0.5) * w / je, by, Math.min(58, w / je - 14) * (reihen === 2 ? 0.78 : 1), farben[(r * 3 + i) % 6], (r + i) % 3);
  }
  /* Glas mit Spiegelung */
  c.fillStyle = 'rgba(220,240,255,.16)'; rr(c, x, y, w, hh - 14, 10); c.fill();
  c.strokeStyle = s >= 3 ? goldVerlauf(c, x, y, x + w, y + hh) : 'rgba(255,255,255,.55)'; c.lineWidth = s >= 3 ? 6 : 3; rr(c, x, y, w, hh - 14, 10); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(x + 20, y + hh - 16); c.lineTo(x + 70, y + 2); c.lineTo(x + 96, y + 2); c.lineTo(x + 46, y + hh - 16); c.fill();
  if (s >= 3) { funkel(c, x + w - 30, y + 20, 9, 0.6 + 0.4 * Math.sin((zeit || 0) / 500)); funkel(c, x + 40, y + 40, 6, 0.5 + 0.5 * Math.sin((zeit || 0) / 420 + 2)); }
  c.restore();
}
function tisch(c, T, s) {
  var cx = 270, ty = 900;
  c.save();
  c.fillStyle = 'rgba(20,6,20,.3)'; ellipse(c, cx, 1070, 150, 22); c.fill();
  /* Stühle */
  [-1, 1].forEach(function (sd) {
    var sx = cx + sd * 118;
    c.fillStyle = DK(T.holz, 0.1);
    c.fillRect(sx - 4 + sd * 30, 880, 9, 160); c.fillRect(sx - 4 - sd * 30, 960, 9, 90);
    c.fillStyle = lg(c, sx - 40, 0, sx + 40, 0, [0, DK(T.holz, 0.2), 0.5, HL(T.holz, 0.1), 1, DK(T.holz, 0.3)]);
    rr(c, sx - 8 + sd * 24, 860, 24, 110, 10); c.fill();
    c.fillStyle = s >= 2 ? lg(c, 0, 950, 0, 980, [0, HL(T.akzent, 0.25), 1, DK(T.akzent, 0.15)]) : HL(T.holz, 0.1);
    ellipse(c, sx, 962, 44, 14); c.fill();
  });
  /* Tisch-Bein + Fuß */
  c.fillStyle = s >= 3 ? goldVerlauf(c, cx - 10, 0, cx + 10, 0) : DK(T.holz, 0.3); c.fillRect(cx - 8, ty, 16, 160);
  ellipse(c, cx, 1060, 50, 12); c.fill();
  /* Platte */
  schatten(c, 12, 6, 0.3);
  c.fillStyle = s >= 2 ? '#fffaf6' : lg(c, 0, ty - 20, 0, ty + 20, [0, HL(T.holz, 0.2), 1, T.holz]); ellipse(c, cx, ty, 108, 28); c.fill(); ohneSchatten(c);
  if (s >= 2) {
    /* Tischdecke mit Bogenkante */
    c.fillStyle = T.akzent2; c.beginPath(); c.moveTo(cx - 108, ty);
    for (var b = 0; b <= 10; b++) { var bx = cx - 108 + b * 21.6; c.quadraticCurveTo(bx - 10.8, ty + 52, bx, ty + 38); }
    c.lineTo(cx + 108, ty); c.closePath(); c.fill();
    c.fillStyle = '#fffaf6'; ellipse(c, cx, ty, 108, 28); c.fill();
    c.strokeStyle = rgba(T.akzent, 0.5); c.lineWidth = 3; ellipse(c, cx, ty, 92, 22); c.stroke();
  }
  if (s >= 3) {
    /* Tortenstück + Tasse + Blume */
    c.fillStyle = '#ffffff'; ellipse(c, cx - 40, ty - 4, 30, 9); c.fill();
    kuchen(c, cx - 40, ty - 4, 36, T.akzent, 1);
    c.fillStyle = '#fff'; rr(c, cx + 26, ty - 34, 30, 30, 6); c.fill(); ellipse(c, cx + 41, ty - 4, 24, 7); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(cx + 60, ty - 20, 8, -1.3, 1.3); c.stroke();
    c.fillStyle = '#6a3a1a'; ellipse(c, cx + 41, ty - 34, 13, 4); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2.5; for (var d = 0; d < 2; d++) { c.beginPath(); c.moveTo(cx + 36 + d * 10, ty - 42); c.quadraticCurveTo(cx + 30 + d * 10, ty - 56, cx + 38 + d * 10, ty - 66); c.stroke(); }
    c.fillStyle = 'rgba(200,230,255,.6)'; rr(c, cx + 2, ty - 40, 16, 34, 6); c.fill();
    c.strokeStyle = '#3f9a4a'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx + 10, ty - 36); c.lineTo(cx + 10, ty - 66); c.stroke();
    c.fillStyle = T.akzent; for (var k = 0; k < 5; k++) { var a = k * 1.256; kreis(c, cx + 10 + Math.cos(a) * 7, ty - 70 + Math.sin(a) * 7, 6); c.fill(); }
    c.fillStyle = '#ffd34a'; kreis(c, cx + 10, ty - 70, 4); c.fill();
  }
  c.restore();
}
function pflanze(c, T, s) {
  var cx = 75, by = 1065, gross = s >= 2 ? 1.35 : 1;
  c.save();
  c.fillStyle = 'rgba(20,6,20,.3)'; ellipse(c, cx, by + 4, 62, 14); c.fill();
  /* Blätter */
  var z = zufall(9), n = s >= 2 ? 11 : 6;
  for (var i = 0; i < n; i++) {
    var a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 2.4, len = (110 + z() * 70) * gross, bx = cx + Math.cos(a) * len, byy = by - 70 + Math.sin(a) * len;
    c.strokeStyle = '#2f7a3a'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx, by - 70); c.quadraticCurveTo(cx + Math.cos(a) * len * 0.4, by - 70 + Math.sin(a) * len * 0.6, bx, byy); c.stroke();
    c.save(); c.translate(bx, byy); c.rotate(a + Math.PI / 2);
    c.fillStyle = lg(c, -20, 0, 20, 0, [0, '#2f8a3e', 0.5, '#6ad46a', 1, '#2a7a36']);
    c.beginPath(); c.moveTo(0, 30); c.quadraticCurveTo(-24 * gross, 0, 0, -36 * gross); c.quadraticCurveTo(24 * gross, 0, 0, 30); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 26); c.lineTo(0, -30 * gross); c.stroke();
    c.restore();
    if (s >= 3 && i % 2 === 0) {
      c.fillStyle = HL(T.akzent, 0.15); for (var k = 0; k < 5; k++) { var ka = k * 1.256; kreis(c, bx + Math.cos(ka) * 9, byy + Math.sin(ka) * 9, 8); c.fill(); }
      c.fillStyle = '#ffe36a'; kreis(c, bx, byy, 5.5); c.fill();
    }
  }
  /* Topf */
  schatten(c, 12, 6, 0.3);
  c.fillStyle = s >= 3 ? lg(c, cx - 50, 0, cx + 50, 0, [0, DK(T.akzent2, 0.25), 0.5, '#ffffff', 1, DK(T.akzent2, 0.3)]) : lg(c, cx - 50, 0, cx + 50, 0, [0, '#a4522e', 0.5, '#e08a5a', 1, '#8a3e22']);
  c.beginPath(); c.moveTo(cx - 48, by - 80); c.lineTo(cx + 48, by - 80); c.lineTo(cx + 36, by); c.lineTo(cx - 36, by); c.closePath(); c.fill(); ohneSchatten(c);
  c.fillStyle = s >= 3 ? goldVerlauf(c, 0, by - 86, 0, by - 70) : '#c06a3e'; rr(c, cx - 54, by - 90, 108, 18, 6); c.fill();
  c.restore();
}

/* Prunkstücke – je Laden ein anderes */
function prunk(c, T, s, zeit) {
  var cx = 775, by = 1060;
  c.save();
  c.fillStyle = 'rgba(20,6,20,.32)'; ellipse(c, cx, by + 4, 130, 22); c.fill();
  ({ torte: torte, eis: eiswagen, brunnen: brunnen, baum: baum, karussell: karussell, watte: watte })[T.prunk](c, T, s, cx, by, zeit || 0);
  c.restore();
}
function torte(c, T, s, cx, by, zeit) {
  /* Tortenständer */
  c.fillStyle = goldVerlauf(c, cx - 20, 0, cx + 20, 0); c.fillRect(cx - 12, by - 80, 24, 80); ellipse(c, cx, by, 60, 12); c.fill();
  c.fillStyle = '#fffaf4'; ellipse(c, cx, by - 82, 130, 22); c.fill();
  var stufen = [[118, 120], [88, 100], [60, 84]], y = by - 92;
  for (var i = 0; i < s; i++) {
    var w = stufen[i][0], hh = stufen[i][1];
    c.fillStyle = lg(c, cx - w, 0, cx + w, 0, [0, DK(T.akzent2, 0.12), 0.45, '#ffffff', 1, DK(T.akzent2, 0.2)]);
    c.fillRect(cx - w, y - hh, w * 2, hh); ellipse(c, cx, y, w, 18); c.fill();
    c.fillStyle = T.akzent; c.fillRect(cx - w, y - hh * 0.45, w * 2, 12);
    c.fillStyle = HL(T.akzent, 0.35); c.beginPath(); c.moveTo(cx - w, y - hh);
    for (var g = 0; g <= 12; g++) { var gx = cx - w + g * (w * 2) / 12; c.lineTo(gx, y - hh + (g % 2 ? 26 : 12)); }
    c.lineTo(cx + w, y - hh); c.closePath(); c.fill();
    c.fillStyle = HL(T.akzent2, 0.4); ellipse(c, cx, y - hh, w, 16); c.fill();
    c.fillStyle = '#ffffff'; for (var p = 0; p < 9; p++) { kreis(c, cx - w + 8 + p * (w * 2 - 16) / 8, y - 6, 7); c.fill(); }
    y -= hh;
  }
  if (s >= 3) {
    /* Erdbeeren + Kerzen */
    [[-34, 1], [0, 0], [34, 1]].forEach(function (k, i) {
      var kx = cx + k[0], ky = y - 10;
      c.fillStyle = ['#ff7aa8', '#7ad8ff', '#ffd34a'][i]; rr(c, kx - 5, ky - 54, 10, 50, 3); c.fill();
      var fl = 1 + 0.12 * Math.sin(zeit / 90 + i * 2);
      licht(c, kx, ky - 66, 40, '#ffc860', 0.6);
      c.fillStyle = '#ffd66a'; c.beginPath(); c.moveTo(kx, ky - 80 * fl); c.quadraticCurveTo(kx + 9, ky - 62, kx, ky - 56); c.quadraticCurveTo(kx - 9, ky - 62, kx, ky - 80 * fl); c.fill();
    });
    funkel(c, cx - 70, by - 300, 10, 0.7); funkel(c, cx + 80, by - 220, 8, 0.6);
  } else {
    c.fillStyle = rg(c, cx - 5, y - 20, 2, 18, [0, '#ff8a8a', 1, '#c4102a']); kreis(c, cx, y - 14, 16); c.fill();
  }
}
function eiswagen(c, T, s, cx, by, zeit) {
  /* Wagen */
  c.fillStyle = '#4a4a5a'; [-80, 80].forEach(function (dx) { kreis(c, cx + dx, by - 26, 26); c.fill(); c.fillStyle = '#c8c8d8'; kreis(c, cx + dx, by - 26, 10); c.fill(); c.fillStyle = '#4a4a5a'; });
  c.fillStyle = lg(c, cx - 120, 0, cx + 120, 0, [0, DK(T.akzent, 0.2), 0.5, HL(T.akzent, 0.2), 1, DK(T.akzent, 0.3)]); rr(c, cx - 120, by - 190, 240, 150, 20); c.fill();
  c.fillStyle = '#ffffff'; for (var i = 0; i < 6; i++) c.fillRect(cx - 120 + i * 40, by - 190, 20, 150);
  c.fillStyle = 'rgba(255,255,255,.75)'; rr(c, cx - 120, by - 200, 240, 20, 8); c.fill();
  /* Eis-Kübel */
  var farben = ['#ff9ac8', '#fff3c8', '#8fe0a8', '#a07050'];
  for (var k = 0; k < 4; k++) { c.fillStyle = farben[k]; ellipse(c, cx - 84 + k * 56, by - 208, 26, 18); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; ellipse(c, cx - 90 + k * 56, by - 214, 10, 5); c.fill(); }
  if (s >= 2) {
    /* gestreifter Schirm */
    c.strokeStyle = '#8a8a9a'; c.lineWidth = 6; c.beginPath(); c.moveTo(cx, by - 200); c.lineTo(cx, by - 420); c.stroke();
    for (var st = 0; st < 8; st++) {
      c.fillStyle = st % 2 ? '#ffffff' : T.akzent;
      c.beginPath(); c.moveTo(cx, by - 440); c.lineTo(cx - 140 + st * 35, by - 370); c.quadraticCurveTo(cx - 122 + st * 35, by - 384, cx - 105 + st * 35, by - 370); c.closePath(); c.fill();
    }
  }
  if (s >= 3) {
    /* Riesen-Waffel oben + Lichter */
    var wy = by - 460;
    c.fillStyle = lg(c, cx - 30, 0, cx + 30, 0, [0, '#c8843e', 0.5, '#f2c278', 1, '#a8642a']); c.beginPath(); c.moveTo(cx - 34, wy); c.lineTo(cx + 34, wy); c.lineTo(cx, wy + 80); c.closePath(); c.fill();
    c.fillStyle = '#ffc6e0'; kreis(c, cx, wy - 14, 34); c.fill(); c.fillStyle = '#fff4c8'; kreis(c, cx - 14, wy - 40, 24); c.fill(); c.fillStyle = '#e8364f'; kreis(c, cx + 4, wy - 64, 10); c.fill();
    lichterkette(c, cx - 140, by - 372, cx + 140, by - 372, 14, 8, zeit, 0.8);
  }
}
function brunnen(c, T, s, cx, by, zeit) {
  var schalen = [[120, by - 60], [86, by - 200], [56, by - 320]];
  c.fillStyle = goldVerlauf(c, cx - 14, 0, cx + 14, 0); c.fillRect(cx - 10, by - 330 + (3 - s) * 120, 20, 300 - (3 - s) * 120);
  for (var i = 0; i < s; i++) {
    var w = schalen[i][0], y = schalen[i][1];
    /* Schoko-Vorhang */
    var welle = Math.sin(zeit / 260 + i) * 3;
    c.fillStyle = lg(c, cx - w, 0, cx + w, 0, [0, '#4a2010', 0.35, '#8a4a22', 0.55, '#b86a32', 1, '#4a2010']);
    c.beginPath(); c.moveTo(cx - w + 4, y); c.quadraticCurveTo(cx - w - 6 + welle, y + 60, cx - w * 0.92, i === 0 ? by - 10 : schalen[i - 1][1] - 6);
    c.lineTo(cx + w * 0.92, i === 0 ? by - 10 : schalen[i - 1][1] - 6); c.quadraticCurveTo(cx + w + 6 - welle, y + 60, cx + w - 4, y); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,220,180,.25)'; c.fillRect(cx - w * 0.5, y + 6, 6, 60); c.fillRect(cx + w * 0.3, y + 10, 5, 50);
    /* Schale */
    c.fillStyle = goldVerlauf(c, cx - w, y - 10, cx + w, y + 14); ellipse(c, cx, y, w + 8, 18); c.fill();
    c.fillStyle = '#5a2a12'; ellipse(c, cx, y - 4, w, 12); c.fill();
  }
  if (s >= 3) {
    c.fillStyle = '#5a2a12'; kreis(c, cx, by - 360, 18); c.fill();
    [[-150, 8], [-120, 30], [130, 14], [160, 34], [-170, 40]].forEach(function (e) {
      c.fillStyle = rg(c, cx + e[0] - 4, by - e[1] - 6, 2, 18, [0, '#ff8a8a', 1, '#c4102a']);
      c.beginPath(); c.moveTo(cx + e[0], by - e[1] + 14); c.quadraticCurveTo(cx + e[0] - 18, by - e[1] - 8, cx + e[0], by - e[1] - 14); c.quadraticCurveTo(cx + e[0] + 18, by - e[1] - 8, cx + e[0], by - e[1] + 14); c.fill();
      c.fillStyle = '#3f9a4a'; ellipse(c, cx + e[0], by - e[1] - 14, 9, 4); c.fill();
    });
    funkel(c, cx - 40, by - 380, 9, 0.6);
  }
}
function baum(c, T, s, cx, by, zeit) {
  var stufen = s === 1 ? 3 : s === 2 ? 4 : 5, unten = by - 40;
  c.fillStyle = '#6a3a1a'; c.fillRect(cx - 14, unten - 10, 28, 50);
  c.fillStyle = T.akzent; rr(c, cx - 44, by - 34, 88, 34, 8); c.fill();
  for (var i = 0; i < stufen; i++) {
    var w = 150 - i * 26, y = unten - i * 72;
    /* Lebkuchen-Stern-Ebene */
    c.fillStyle = lg(c, 0, y - 60, 0, y, [0, '#e8a868', 1, '#a8602a']);
    c.beginPath(); c.moveTo(cx - w, y); for (var z = 0; z <= 8; z++) { c.lineTo(cx - w + z * w / 4, y - (z % 2 ? 34 : 0) - 30); } c.lineTo(cx + w, y); c.closePath(); c.fill();
    c.strokeStyle = '#fffaf4'; c.lineWidth = 5; c.beginPath(); for (var q = 0; q <= 16; q++) { var gx = cx - w + 8 + q * (w * 2 - 16) / 16; c.lineTo(gx, y - 6 - (q % 2 ? 8 : 0)); } c.stroke();
    if (s >= 2) { var kf = ['#e8364f', '#ffd34a', '#4ab8ff']; for (var k = 0; k < 3; k++) { c.fillStyle = kf[(i + k) % 3]; kreis(c, cx - w * 0.6 + k * w * 0.6, y - 26, 10); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; kreis(c, cx - w * 0.6 + k * w * 0.6 - 3, y - 29, 3); c.fill(); } }
    if (s >= 3) for (var l = 0; l < 5; l++) { var lx = cx - w * 0.8 + l * w * 0.4, ly = y - 48 + (l % 2) * 10; licht(c, lx, ly, 22, '#ffe090', 0.55 * (0.6 + 0.4 * Math.sin(zeit / 300 + l + i))); c.fillStyle = '#fff6d0'; kreis(c, lx, ly, 4); c.fill(); }
  }
  var top = unten - stufen * 72 - 20;
  c.fillStyle = goldVerlauf(c, cx - 30, top - 30, cx + 30, top + 30);
  c.beginPath(); for (var p = 0; p < 10; p++) { var a = -Math.PI / 2 + p * Math.PI / 5, r = p % 2 ? 13 : 30; c.lineTo(cx + Math.cos(a) * r, top + Math.sin(a) * r); } c.closePath(); c.fill();
  if (s >= 3) licht(c, cx, top, 90, '#ffe08a', 0.6);
}
function karussell(c, T, s, cx, by, zeit) {
  var dreh = zeit / 1400;
  c.fillStyle = lg(c, cx - 140, 0, cx + 140, 0, [0, DK(T.sockel, 0.2), 0.5, HL(T.sockel, 0.2), 1, DK(T.sockel, 0.3)]); ellipse(c, cx, by - 30, 140, 30); c.fill();
  c.fillStyle = goldVerlauf(c, 0, by - 70, 0, by - 40); ellipse(c, cx, by - 54, 140, 30); c.fill();
  c.fillStyle = HL(T.akzent2, 0.3); ellipse(c, cx, by - 60, 132, 26); c.fill();
  c.fillStyle = goldVerlauf(c, cx - 10, 0, cx + 10, 0); c.fillRect(cx - 9, by - 400, 18, 345);
  /* Bonbon-Sitze an Stangen (drehen sich langsam) */
  var sitze = [];
  for (var i = 0; i < 4; i++) { var a = dreh + i * Math.PI / 2; sitze.push({ x: cx + Math.cos(a) * 100, z: Math.sin(a), i: i }); }
  sitze.sort(function (p, q) { return p.z - q.z; });
  var farben = [T.akzent, '#4ab8ff', '#7ae07a', '#ff8a5a'];
  sitze.forEach(function (p) {
    var y = by - 150 - Math.sin(zeit / 400 + p.i * 1.6) * 16, sk = 0.8 + 0.2 * (p.z + 1) / 2;
    c.strokeStyle = '#e6c27a'; c.lineWidth = 4; c.beginPath(); c.moveTo(p.x, by - 360); c.lineTo(p.x, by - 66); c.stroke();
    c.save(); c.translate(p.x, y); c.scale(sk, sk);
    c.fillStyle = farben[p.i]; ellipse(c, 0, 0, 40, 26); c.fill();
    c.beginPath(); c.moveTo(-38, 0); c.lineTo(-62, -18); c.lineTo(-62, 18); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(38, 0); c.lineTo(62, -18); c.lineTo(62, 18); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 5; c.beginPath(); c.moveTo(-18, -22); c.quadraticCurveTo(-6, 0, -18, 22); c.moveTo(10, -24); c.quadraticCurveTo(22, 0, 10, 24); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.5)'; ellipse(c, -10, -12, 14, 6); c.fill();
    c.restore();
  });
  if (s >= 2) {
    /* gestreiftes Dach */
    for (var st = 0; st < 10; st++) {
      c.fillStyle = st % 2 ? '#ffffff' : T.akzent;
      c.beginPath(); c.moveTo(cx, by - 470); c.lineTo(cx - 150 + st * 30, by - 370); c.lineTo(cx - 120 + st * 30, by - 370); c.closePath(); c.fill();
    }
    c.fillStyle = goldVerlauf(c, 0, by - 380, 0, by - 356); c.fillRect(cx - 150, by - 374, 300, 16);
    for (var z = 0; z < 10; z++) { c.fillStyle = z % 2 ? T.akzent : '#ffffff'; c.beginPath(); c.arc(cx - 135 + z * 30, by - 358, 15, 0, Math.PI); c.fill(); }
  }
  if (s >= 3) {
    c.fillStyle = T.akzent; c.beginPath(); c.moveTo(cx, by - 470); c.lineTo(cx, by - 520); c.lineTo(cx + 40, by - 506); c.lineTo(cx, by - 492); c.fill();
    for (var l = 0; l < 9; l++) { var lx = cx - 140 + l * 35; licht(c, lx, by - 366, 22, '#ffe7a0', 0.6 * (0.6 + 0.4 * Math.sin(zeit / 250 + l))); c.fillStyle = '#fff6d8'; kreis(c, lx, by - 366, 4.5); c.fill(); }
  }
}
function watte(c, T, s, cx, by, zeit) {
  /* Maschine: Kessel auf Wagen */
  c.fillStyle = lg(c, cx - 100, 0, cx + 100, 0, [0, DK(T.sockel, 0.2), 0.5, HL(T.sockel, 0.3), 1, DK(T.sockel, 0.3)]); rr(c, cx - 90, by - 170, 180, 140, 18); c.fill();
  c.fillStyle = '#4a4a5a'; [-60, 60].forEach(function (dx) { kreis(c, cx + dx, by - 26, 22); c.fill(); });
  c.fillStyle = 'rgba(230,240,255,.85)'; ellipse(c, cx, by - 186, 110, 30); c.fill();
  c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.moveTo(cx - 110, by - 186); c.quadraticCurveTo(cx - 100, by - 260, cx, by - 270); c.quadraticCurveTo(cx + 100, by - 260, cx + 110, by - 186); c.fill();
  c.fillStyle = 'rgba(255,255,255,.6)'; c.font = '400 28px ' + St.TITEL; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Algodón de azúcar', cx, by - 100);
  var wolken = s >= 2 ? [[0, -320, 80, T.akzent2], [-60, -290, 56, '#ffffff'], [62, -296, 60, HL(T.akzent, 0.55)]] : [[0, -250, 48, T.akzent2]];
  if (s >= 3) wolken.push([-30, -420, 70, '#c9e6ff'], [50, -440, 60, '#fff2b0'], [0, -500, 54, '#d6c4ff']);
  wolken.forEach(function (w, i) {
    var sch = Math.sin(zeit / 700 + i) * 6;
    c.fillStyle = rg(c, cx + w[0] - w[2] * 0.3, by + w[1] - w[2] * 0.3 + sch, 4, w[2] * 1.3, [0, '#ffffff', 0.5, w[3], 1, rgba(DK(w[3], 0.1), 0.9)]);
    for (var k = 0; k < 5; k++) { var a = k * 1.256; kreis(c, cx + w[0] + Math.cos(a) * w[2] * 0.5, by + w[1] + Math.sin(a) * w[2] * 0.35 + sch, w[2] * 0.62); c.fill(); }
  });
  if (s >= 3) { funkel(c, cx - 90, by - 470, 10, 0.7); funkel(c, cx + 100, by - 380, 8, 0.6); funkel(c, cx + 20, by - 560, 9, 0.7); }
}

/* ───────── Alles zusammen malen ───────── */
var REIHE = ['fenster', 'regal', 'ofen', 'schild', 'lampen', 'theke', 'vitrine', 'prunk', 'tisch', 'pflanze'];
function maleRaum(c, T, st, zeit, name) {
  c.save();
  raum(c, T, st);
  var gl = null, lam = null;
  REIHE.forEach(function (id) {
    var s = st[id] | 0; if (!s) return;
    if (id === 'fenster') fenster(c, T, s, zeit);
    else if (id === 'regal') regal(c, T, s);
    else if (id === 'ofen') gl = ofen(c, T, s, zeit);
    else if (id === 'schild') schild(c, T, s, zeit, name);
    else if (id === 'lampen') lam = lampen(c, T, s, zeit);
    else if (id === 'theke') theke(c, T, s);
    else if (id === 'vitrine') vitrine(c, T, s, zeit);
    else if (id === 'prunk') prunk(c, T, s, zeit);
    else if (id === 'tisch') tisch(c, T, s);
    else if (id === 'pflanze') pflanze(c, T, s);
  });
  /* Licht-Stimmung: leer = dämmrig, je mehr gebaut, desto heller und wärmer */
  var anteil = 0; STUECKE.forEach(function (s) { anteil += Math.min(3, st[s.id] | 0); }); anteil /= STUECKE.length * 3;
  var lamp = st.lampen | 0;
  c.fillStyle = 'rgba(16,6,30,' + Math.max(0.03, 0.26 - 0.18 * anteil - 0.03 * lamp) + ')'; c.fillRect(0, 0, W, H);
  /* ohne Lampen: ein warmer Lichtkegel von oben, damit der leere Raum einladend wirkt */
  if (!lamp) licht(c, 500, 380, 520, '#ffd6a0', 0.16);
  if (gl) licht(c, gl.glut[0], gl.glut[1], gl.glut[2], '#ff9a3a', 0.4 * gl.glut[3]);
  if (lam) lam.forEach(function (o) { licht(c, o[0], o[1] + 20, 200 + lamp * 60, '#ffd89a', 0.22 + lamp * 0.08); licht(c, o[0], o[1] + 12, 40, '#fff6d8', 0.8); });
  if (st.fenster) licht(c, 260, 350, 220, '#8aa0ff', 0.12);
  /* Vignette */
  c.fillStyle = rg(c, W / 2, H * 0.48, H * 0.35, H * 0.85, [0, 'rgba(10,2,20,0)', 1, 'rgba(10,2,20,.42)']); c.fillRect(0, 0, W, H);
  c.restore();
}
/* bewegt sich gerade etwas im Raum (Feuer, Lichter, Karussell)? */
function lebt(st) { return (st.ofen | 0) > 0 || (st.lampen | 0) >= 3 || (st.fenster | 0) >= 3 || (st.prunk | 0) > 0 || (st.schild | 0) >= 3 || (st.vitrine | 0) >= 3; }

/* ═════════ Die Seite ═════════ */
function seite(A, zurueck) {
  var d = A.d, k = stand(d), T = laden(k.nr);
  var cv = h('canvas', { class: 'nw-kond-cv', 'aria-label': 'Tu pastelería' });
  var fx = h('canvas', { class: 'nw-kond-fx', 'aria-hidden': 'true' });
  var blasen = h('div', { class: 'nw-kond-blasen' });
  var su = h('div', { class: 'nw-kond-su', html: B.summsiSvg(64, 'jubel') });
  var sprech = h('div', { class: 'nw-kond-sprech' });
  var rahmen = h('div', { class: 'nw-kond-rahmen' }, cv, fx, blasen, su, sprech);
  var buehne = h('div', { class: 'nw-kond-buehne' }, rahmen);
  var sternPille = h('b');
  var kopf = h('div', { class: 'nw-seitenkopf' },
    h('button', { class: 'nw-zurueck', type: 'button', onclick: zurueck }, '◀ ', 'Atrás'),
    h('h2', { class: 'nw-kond-titel' }, T.name),
    h('span', { class: 'nw-pille', title: 'Estrellas para construir' }, emo('⭐'), sternPille));
  var rangZeile = h('div', { class: 'nw-kond-rang' });
  var balken = h('i');
  var lohnZeile = h('div', { class: 'nw-kond-lohn' });
  var info = h('div', { class: 'nw-kond-info' }, rangZeile, h('div', { class: 'nw-kond-balken' }, balken), lohnZeile);
  var fuss = h('div', { class: 'nw-fuss nw-kond-fuss' });
  var spalte = h('div', { class: 'nw-spalte nw-kond-spalte' }, kopf, buehne, info, fuss);
  var el = h('div', { class: 'nw-seite nw-kond-seite' }, spalte);
  var massstab = 1, uhr = 0, laeuft = false, teilchen = [], bild = null, altBild = null, blende = 0, blendeStart = 0, zeitLetzt = 0;
  var startZeit = performance.now();

  function groesse() {
    var r = buehne.getBoundingClientRect(); if (!r.width || !r.height) return;
    var sk = Math.min(r.width / W, r.height / H), w = Math.floor(W * sk), hh = Math.floor(H * sk);
    rahmen.style.width = w + 'px'; rahmen.style.height = hh + 'px';
    var q = Math.min(2, window.devicePixelRatio || 1);
    [cv, fx].forEach(function (x) { x.width = Math.round(w * q); x.height = Math.round(hh * q); x.style.width = w + 'px'; x.style.height = hh + 'px'; });
    massstab = sk;
    bild = null; male(true); blaesschen();
  }
  function maleIn(ziel, zeit) {
    var c = ziel.getContext('2d'); c.setTransform(ziel.width / W, 0, 0, ziel.height / H, 0, 0);
    c.clearRect(0, 0, W, H);
    maleRaum(c, T, k.st, zeit, T.kurz);
  }
  function male(neu) {
    var jetzt = performance.now() - startZeit;
    if (blende > 0 && altBild) {
      /* weiches Überblenden vom alten zum neuen Raum */
      var u = Math.min(1, (performance.now() - blendeStart) / 650);
      var c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0);
      maleIn(cv, jetzt);
      c.globalAlpha = 1 - u; c.drawImage(altBild, 0, 0); c.globalAlpha = 1;
      if (u >= 1) { blende = 0; altBild = null; }
      return;
    }
    if (neu || lebt(k.st)) maleIn(cv, jetzt);
  }
  /* Bau-Bläschen über dem Raum (echte Knöpfe – gut zu tippen, gut vorlesbar) */
  function blaesschen() {
    blasen.replaceChildren();
    var frei = sterneFrei(d), nx = naechstes(d);
    /* nur die nächsten 4 Stücke zeigen (die günstigsten) – so bleibt der Raum schön zu sehen */
    var offen = STUECKE.filter(function (s) { return (k.st[s.id] | 0) < 3; }).map(function (s, i) { return { s: s, p: preis(k.nr, s, (k.st[s.id] | 0) + 1), i: i }; });
    offen.sort(function (a, b) { return a.p - b.p || a.i - b.i; });
    offen.slice(0, 4).forEach(function (o) {
      var s = o.s, stufe = k.st[s.id] | 0;
      var p = o.p, kann = frei >= p;
      var name = s.prunk ? T.prunkName : s.name;
      var b = h('button', { type: 'button', class: 'nw-kond-blase' + (kann ? ' nw-kann' : '') + (nx && nx.s === s ? ' nw-tipp' : '') + (stufe ? ' nw-auf' : ''), title: name + ': ' + s.s[stufe] + ' – cuesta ' + p + (p === 1 ? ' estrella' : ' estrellas'),
        style: { left: (s.x * massstab) + 'px', top: (s.y * massstab) + 'px' } },
        h('span', { class: 'nw-emo' }, s.prunk ? T.sym : s.sym), h('small', null, '⭐' + p));
      b.addEventListener('click', function (e) { e.stopPropagation(); bauen(s); });
      blasen.appendChild(b);
    });
  }
  function bauen(s) {
    var stufe = k.st[s.id] | 0; if (stufe >= 3) return;
    var p = preis(k.nr, s, stufe + 1), frei = sterneFrei(d), name = s.prunk ? T.prunkName : s.name;
    if (frei < p) {
      A.klang.spiele('falsch');
      sag('Para ' + (stufe ? name + ' (nivel ' + (stufe + 1) + ')' : name) + ' te faltan ' + (p - frei) + (p - frei === 1 ? ' estrella' : ' estrellas') + ' – ¡juega un nivel!');
      return;
    }
    /* Altes Bild merken, dann umbauen und weich überblenden */
    altBild = document.createElement('canvas'); altBild.width = cv.width; altBild.height = cv.height; altBild.getContext('2d').drawImage(cv, 0, 0);
    k.st[s.id] = stufe + 1; k.aus += p; k.bau++;
    var muenzen = 10 + 5 * (stufe + 1) + 5 * k.nr; d.muenzen += muenzen;
    blende = 1; blendeStart = performance.now();
    A.klang.spiele('bauen');
    puff(s.x, s.y);
    flieg(s.x, s.y);
    var fertig = ladenFertig(d);
    sag(fertig ? '¡Lo lograste! La ' + T.kurz + ' ya está lista.' : ['¡Qué bonito!', '¡Muy bien construido!', '¡Oh, genial!', '¡Me encanta!', '¡Delicioso!', '¡Maravilloso!'][k.bau % 6] + '  🪙 +' + muenzen);
    A.speichere();
    los();
    aktualisiere();
    if (fertig) setTimeout(ladenGeschafft, 1500);
  }
  function ladenGeschafft() {
    if (!el.isConnected) return;
    k.fertig++;
    var gaben = ['🪙 +' + (250 + 50 * k.nr)];
    d.muenzen += 250 + 50 * k.nr;
    ['besen', 'sLolli', 'sKnall'].forEach(function (a) { d.vorrat[a] = (d.vorrat[a] || 0) + 1; });
    gaben.push('🧹 Escoba', '🍭 Arcoíris al inicio', '🎉 Petardo dulce al inicio');
    if (k.fertig <= 6) gaben.push('🏰 Para siempre: +' + muenzBonus(d) + ' monedas por cada victoria');
    A.speichere();
    A.klang.spiele('sieg');
    NT.seiten.truhe(A, '🏆 ' + T.name + ' ya está lista.', T.sym, gaben, function () { aktualisiere(); });
  }
  function naechsterLaden() {
    k.nr++; k.st = {}; T = laden(k.nr);
    el.querySelector('.nw-kond-titel').textContent = T.name;
    altBild = document.createElement('canvas'); altBild.width = cv.width; altBild.height = cv.height; altBild.getContext('2d').drawImage(cv, 0, 0);
    blende = 1; blendeStart = performance.now();
    A.klang.spiele('neu');
    sag('¡Bienvenidos a la ' + T.kurz + '! Aquí empezamos desde cero.');
    A.speichere(); los(); aktualisiere();
  }
  /* Summsi fliegt zum gebauten Stück */
  function flieg(x, y) {
    su.style.left = Math.max(30, Math.min(W - 30, x + 70)) * massstab + 'px';
    su.style.top = Math.max(40, y - 40) * massstab + 'px';
    su.classList.remove('nw-hops'); void su.offsetWidth; su.classList.add('nw-hops');
  }
  var sprechUhr = 0;
  function sag(t) {
    sprech.textContent = t; sprech.classList.add('nw-an');
    clearTimeout(sprechUhr); sprechUhr = setTimeout(function () { sprech.classList.remove('nw-an'); }, 2600);
  }
  /* Glitzer-Wolke beim Bauen */
  function puff(x, y) {
    var z = zufall(k.bau * 7 + 1);
    for (var i = 0; i < 46; i++) {
      var a = z() * Math.PI * 2, v = 120 + z() * 380;
      teilchen.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, t: 0, d: 0.7 + z() * 0.7, r: 5 + z() * 9, f: ['#fff6c8', '#ffd86a', T.akzent, '#ffffff', T.akzent2][i % 5], stern: i % 3 === 0 });
    }
    teilchen.push({ ring: true, x: x, y: y, t: 0, d: 0.55 });
  }
  function maleFx(dt) {
    var c = fx.getContext('2d'); c.setTransform(fx.width / W, 0, 0, fx.height / H, 0, 0); c.clearRect(0, 0, W, H);
    teilchen = teilchen.filter(function (p) {
      p.t += dt; if (p.t >= p.d) return false;
      var u = p.t / p.d;
      if (p.ring) {
        c.strokeStyle = 'rgba(255,240,190,' + (1 - u) + ')'; c.lineWidth = 14 * (1 - u) + 2; kreis(c, p.x, p.y, 30 + u * 190); c.stroke();
        return true;
      }
      p.vy += 520 * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt;
      c.globalAlpha = 1 - u * u;
      if (p.stern) funkel(c, p.x, p.y, p.r * (1 - u * 0.5), 1); else { c.fillStyle = p.f; kreis(c, p.x, p.y, p.r * (1 - u * 0.6)); c.fill(); }
      c.globalAlpha = 1;
      return true;
    });
  }
  /* Schleife nur, solange sich etwas bewegt – sonst schläft die Seite (Akku) */
  function los() { if (!laeuft) { laeuft = true; zeitLetzt = performance.now(); uhr = requestAnimationFrame(takt); } }
  var tick = 0;
  function takt(t) {
    if (!el.isConnected) { laeuft = false; return; }
    var dt = Math.min(0.05, (t - zeitLetzt) / 1000); zeitLetzt = t; tick++;
    var aktiv = blende > 0 || teilchen.length > 0;
    /* ruhig: nur jedes 3. Bild malen (Feuer flackert trotzdem weich) */
    if (aktiv || tick % 3 === 0) male(false);
    if (teilchen.length || aktiv) maleFx(dt); else if (tick % 3 === 0) fx.getContext('2d').clearRect(0, 0, fx.width, fx.height);
    if (aktiv || lebt(k.st)) uhr = requestAnimationFrame(takt); else laeuft = false;
  }
  function aktualisiere() {
    var frei = sterneFrei(d), n = gebaut(d), r = rang(d), nx = naechstes(d), fertig = ladenFertig(d);
    sternPille.textContent = zahl(frei);
    balken.style.width = Math.round(100 * n / (STUECKE.length * 3)) + '%';
    var teile = [h('span', null, emo('👑'), ' ', h('b', null, r.name)), h('span', null, n + ' de ' + STUECKE.length * 3 + ' construidos')];
    if (muenzBonus(d)) teile.push(h('span', { title: 'Cada tienda terminada te da para siempre más monedas por nivel superado' }, '🪙 +' + muenzBonus(d) + ' por victoria'));
    rangZeile.replaceChildren.apply(rangZeile, teile);
    var bonusNeu = Math.min(30, 5 * (k.fertig + 1)) - muenzBonus(d), lohn = [];
    if (fertig) lohn.push(h('span', null, '🏆 ¡Terminado! Toca abajo para seguir en la siguiente tienda.'));
    else lohn.push(h('span', null, '🎁 Tienda terminada: ', h('b', null, '🪙 ' + (250 + 50 * k.nr)), ' + 3 extras' + (bonusNeu > 0 ? ' + para siempre ' : ''), bonusNeu > 0 ? h('b', null, '+' + bonusNeu + ' 🪙 por victoria') : ''));
    if (r.naechst) lohn.push(h('span', { class: 'nw-kond-klein' }, '👑 Faltan ' + (r.naechst[0] - r.bau) + ' piezas para «' + r.naechst[1] + '»'));
    lohnZeile.replaceChildren.apply(lohnZeile, lohn);
    fuss.replaceChildren();
    if (fertig) {
      var nl = laden(k.nr + 1);
      fuss.appendChild(h('button', { type: 'button', class: 'nw-k nw-gruen nw-breit nw-riesig nw-glanz nw-atmen nw-kond-k', onclick: naechsterLaden }, h('span', null, emo('✨'), ' Siguiente tienda'), h('small', { class: 'nw-kond-preis' }, nl.sym + ' ' + nl.name)));
    } else if (nx && frei >= nx.p) {
      var nm = nx.s.prunk ? T.prunkName : nx.s.name;
      fuss.appendChild(h('button', { type: 'button', class: 'nw-k nw-gruen nw-breit nw-riesig nw-glanz nw-atmen nw-kond-k', title: nm + ': ' + nx.s.s[nx.stufe - 1], onclick: function () { bauen(nx.s); } },
        h('span', null, emo('🔨'), ' Construir: ' + nm), h('small', { class: 'nw-kond-preis' }, nx.s.s[nx.stufe - 1] + ' · ⭐ ' + nx.p)));
    } else {
      var fehlt = nx ? nx.p - frei : 0;
      fuss.appendChild(h('button', { type: 'button', class: 'nw-k nw-gruen nw-breit nw-riesig nw-glanz nw-kond-k', onclick: function () { A.zeigeInfo(d.level); } },
        h('span', null, emo('▶️'), ' Jugar: nivel ' + d.level), h('small', { class: 'nw-kond-preis' }, 'Te faltan ' + fehlt + (fehlt === 1 ? ' estrella' : ' estrellas') + ' para construir')));
    }
    blaesschen();
  }
  el._groesse = groesse;
  aktualisiere();
  setTimeout(function () {
    groesse(); los();
    var leer = gebaut(d) === 0 && k.nr === 0;
    sag(leer ? '¡Aquí va mi pastelería! ¿Me ayudas? Cada estrella construye una pieza.' : sterneFrei(d) >= ((naechstes(d) || {}).p || 99) ? 'Tienes estrellas – ¡a construir!' : '¡Juega niveles y seguimos construyendo!');
    flieg(500, 760);
  }, 0);
  if (window.ResizeObserver) { var ro = new ResizeObserver(function () { if (!el.isConnected) { ro.disconnect(); return; } groesse(); }); setTimeout(function () { ro.observe(buehne); }, 0); }
  return el;
}

var CSS = '' +
'.nw-kond-seite{padding-bottom:0}' +
'.nw-kond-spalte{max-width:760px;height:100%;min-height:0}' +
'.nw-kond-titel{font-size:clamp(19px,5.4vw,26px)!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
'.nw-kond-buehne{flex:1;min-height:200px;position:relative;display:flex;align-items:center;justify-content:center}' +
'.nw-kond-rahmen{position:relative;border-radius:18px;padding:0;box-shadow:0 0 0 3px #f2cc7c,0 0 0 6px rgba(60,20,0,.45),0 0 0 7px rgba(255,230,170,.35),0 18px 40px rgba(0,0,0,.55),0 0 60px rgba(255,190,110,.18)}' +
'.nw-kond-rahmen canvas{position:absolute;left:0;top:0;border-radius:16px;display:block}' +
'.nw-kond-fx{pointer-events:none}' +
'.nw-kond-blasen{position:absolute;inset:0}' +
'.nw-kond-blase{position:absolute;transform:translate(-50%,-50%);width:46px;height:46px;border-radius:50%;padding:0;border:0;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;' +
  'background:radial-gradient(circle at 35% 28%,rgba(255,255,255,.55),rgba(120,80,170,.55) 45%,rgba(40,16,70,.75));box-shadow:0 0 0 2px rgba(255,255,255,.4),0 6px 14px rgba(0,0,0,.45);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);color:#fff;font:inherit;opacity:.82}' +
'.nw-kond-blase .nw-emo{font-size:18px;line-height:1;filter:drop-shadow(0 1px 2px rgba(0,0,0,.5))}' +
'.nw-kond-blase small{font-size:11.5px;font-weight:900;line-height:1.1;text-shadow:0 1px 2px rgba(0,0,0,.6)}' +
'.nw-kond-blase.nw-kann{opacity:1;box-shadow:0 0 0 2.5px #ffd98a,0 0 12px 2px rgba(255,210,110,.55),0 6px 14px rgba(0,0,0,.45)}' +
'.nw-kond-blase.nw-kann.nw-tipp{background:radial-gradient(circle at 35% 28%,#fffbe6,#ffd56a 40%,#e0962a 80%,#9a5a10);box-shadow:0 0 0 3px #fff3cf,0 0 20px 5px rgba(255,210,110,.8),0 6px 14px rgba(0,0,0,.45);color:#4a2400;animation:nwKondPuls 1.6s ease-in-out infinite;z-index:1}' +
'.nw-kond-blase.nw-tipp.nw-kann small{text-shadow:none}' +
'.nw-kond-blase.nw-auf::after{content:"▲";position:absolute;right:-3px;top:-3px;width:19px;height:19px;border-radius:50%;background:#3fbf5a;color:#fff;font-size:10px;line-height:19px;text-align:center;box-shadow:0 0 0 2px #fff,0 2px 4px rgba(0,0,0,.4)}' +
'.nw-kond-lohn{display:flex;flex-direction:column;gap:3px;font-size:14px;font-weight:800;color:rgba(255,255,255,.78);text-align:center}' +
'.nw-kond-lohn b{color:#ffd98a}.nw-kond-klein{font-size:13px;opacity:.85}' +
'@media (max-height:720px){.nw-kond-klein{display:none}}' +
'@media (max-height:640px){.nw-kond-lohn{display:none}}' +
'.nw-kond-blase.nw-tipp.nw-kann{width:62px;height:62px}' +
'@keyframes nwKondPuls{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.1)}}' +
'.nw-kond-su{position:absolute;left:50%;top:70%;width:64px;height:64px;transform:translate(-50%,-50%);transition:left .9s cubic-bezier(.3,.8,.3,1),top .9s cubic-bezier(.3,.8,.3,1);pointer-events:none;filter:drop-shadow(0 8px 10px rgba(0,0,0,.45));z-index:2}' +
'.nw-kond-su svg{width:64px;height:64px;animation:nwKondSchweb 2.4s ease-in-out infinite alternate}' +
'.nw-kond-su.nw-hops svg{animation:nwKondHops .7s ease-out,nwKondSchweb 2.4s ease-in-out .7s infinite alternate}' +
'@keyframes nwKondSchweb{from{transform:translateY(-4px)}to{transform:translateY(6px)}}' +
'@keyframes nwKondHops{0%{transform:scale(.6) rotate(-14deg)}50%{transform:scale(1.25) rotate(8deg)}100%{transform:scale(1)}}' +
'.nw-kond-sprech{position:absolute;left:50%;bottom:10px;transform:translate(-50%,8px);max-width:86%;padding:8px 14px;border-radius:16px;background:rgba(255,250,240,.96);color:#4a1a3a;font-weight:900;font-size:15px;text-align:center;box-shadow:0 8px 20px rgba(0,0,0,.35);opacity:0;transition:opacity .25s,transform .25s;pointer-events:none;z-index:3}' +
'.nw-kond-sprech.nw-an{opacity:1;transform:translate(-50%,0)}' +
'.nw-kond-info{display:flex;flex-direction:column;gap:6px;padding:10px 12px 2px}' +
'.nw-kond-rang{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;font-weight:800;font-size:14.5px;color:rgba(255,255,255,.8)}' +
'.nw-kond-rang b{color:#ffd98a}' +
'.nw-kond-balken{height:12px;border-radius:8px;background:rgba(0,0,0,.35);box-shadow:inset 0 1px 3px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.12);overflow:hidden}' +
'.nw-kond-balken i{display:block;height:100%;border-radius:8px;background:linear-gradient(90deg,#c9892a,#ffd86a,#fff3c8);box-shadow:0 0 10px rgba(255,210,110,.7);transition:width .6s cubic-bezier(.2,.8,.2,1)}' +
'.nw-kond-fuss{padding-top:8px}' +
'.nw-kond-k{flex-direction:column;gap:0!important;line-height:1.1}.nw-kond-k>span{white-space:nowrap}' +
'.nw-kond-preis{display:block;width:100%;font-size:14px;opacity:.9;font-family:inherit;letter-spacing:0}' +
'@media (max-height:700px){.nw-kond-blase{width:40px;height:40px}.nw-kond-blase .nw-emo{font-size:16px}.nw-kond-blase small{font-size:10.5px}.nw-kond-blase.nw-tipp.nw-kann{width:52px;height:52px}.nw-kond-info{padding-top:6px}.nw-kond-sprech{font-size:13.5px}}' +
/* quer (Handy liegt): Raum links, Anzeigen rechts */
'.nw-quer .nw-kond-spalte{display:grid;grid-template-columns:minmax(0,1fr) minmax(250px,38%);grid-template-rows:auto 1fr auto;max-width:none;column-gap:14px}' +
'.nw-quer .nw-kond-spalte>.nw-seitenkopf{grid-column:1/-1}' +
'.nw-quer .nw-kond-buehne{grid-row:2/4;grid-column:1}' +
'.nw-quer .nw-kond-info{grid-column:2;grid-row:2;align-self:end}' +
'.nw-quer .nw-kond-fuss{grid-column:2;grid-row:3}';

function stilEinbauen() {
  if (document.getElementById('nw-kond-stil')) return;
  var s = document.createElement('style'); s.id = 'nw-kond-stil'; s.textContent = CSS; document.head.appendChild(s);
}

NT.konditorei = {
  LAEDEN: LAEDEN, STUECKE: STUECKE, stand: stand, laden: laden, sterneFrei: sterneFrei, naechstes: naechstes, kannBauen: kannBauen,
  rang: rang, muenzBonus: muenzBonus, gebaut: gebaut, ladenFertig: ladenFertig, maleRaum: maleRaum, W: W, H: H,
  seite: function (A, zurueck) { stilEinbauen(); return seite(A, zurueck); }
};
})();
/* Naschwerk – Start: Speicher, Seitenwechsel, Belohnungen, Startbildschirm, Zurück-Taste.
   window.Naschwerk.start(platz, { speicher, heim, onNext }) → { zumStart(), back(), stand(), weiter(), stop() } */
(function () {
'use strict';
var NT = window.NaschTeile, K = NT.kern, B = NT.bild, St = NT.stil, Wt = NT.welten, Se = NT.seiten, h = St.h;

function leer() {
  return {
    v: 1, level: 1, sterne: {}, punkte: {}, versuche: {}, muenzen: 100,
    vorrat: { loeffel: 2, besen: 1, tausch: 1, sStreifen: 1, sKnall: 1, sLolli: 0 },
    truhen: {}, sternTruhen: 0, geschenk: { tag: '', serie: 0, advent: {} },
    einst: { ton: true, musik: true, wackeln: true },
    kond: { nr: 0, st: {}, aus: 0, bau: 0, fertig: 0 },
    lauf: null, stat: { zuege: 0, sonder: 0, kombis: 0, besteKaskade: 0, paeckchen: 0, besterPunkte: 0, siege: 0, spiele: 0 }, kurz: ''
  };
}
function mische(ziel, q) {
  if (!q || typeof q !== 'object') return ziel;
  for (var k in q) {
    if (!(k in ziel)) { ziel[k] = q[k]; continue; }
    var z = ziel[k], v = q[k];
    if (z && typeof z === 'object' && !Array.isArray(z) && v && typeof v === 'object' && !Array.isArray(v) && Object.keys(z).length) mische(z, v);
    else ziel[k] = v;
  }
  return ziel;
}
function heute() { var t = new Date(); return t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate(); }
function adventsTag() { var t = new Date(); return t.getMonth() === 11 && t.getDate() <= 24 ? t.getDate() : 0; }
var GABEN_NAME = { loeffel: '🥄 Cuchara', besen: '🧹 Escoba', tausch: '🔄 Cambio', sStreifen: '🍬 Rayado al inicio', sKnall: '🎉 Petardo dulce al inicio', sLolli: '🍭 Arcoíris al inicio' };

window.Naschwerk = {
  start: function (platz, opts) {
    opts = opts || {};
    var KEY = opts.speicher || 'spiele-ecke-naschwerk';
    St.stilEinbauen();
    var d = leer();
    try { mische(d, JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { /* kaputter Stand: frisch anfangen */ }
    if (d.lauf && (!d.lauf.S || !d.lauf.S.F || d.lauf.S.ende)) d.lauf = null;
    var kulisseCv = h('canvas'), wurzel = h('div', { class: 'nw-wurzel' }, h('div', { class: 'nw-hg' }, kulisseCv));
    platz.replaceChildren(wurzel);
    var A = { wurzel: wurzel, d: d, opts: opts, klang: NT.Klang(), ort: '', seite: null, brett: null, oben: null };
    NT.__app = A;
    function klangEinst() {
      A.klang.an = d.einst.ton; A.klang.musikAn = d.einst.musik;
      if (A.ort === 'spiel' && d.einst.ton && d.einst.musik) { if (!A.klang.musikLaeuft()) A.klang.musikStart(Wt.weltVon(d.lauf ? d.lauf.n : d.level)); }
      else A.klang.musikStop();
    }
    A.klangEinst = klangEinst; klangEinst();

    /* ───── Speichern ───── */
    var bald = null;
    function kurzText() {
      if (d.lauf && d.lauf.S && !d.lauf.S.ende) return 'Nivel ' + d.lauf.n + ' en curso · ⭐ ' + Se.sterneGesamt(d);
      return 'Nivel ' + d.level + ' · ⭐ ' + Se.sterneGesamt(d);
    }
    A.speichere = function () {
      clearTimeout(bald); bald = null;
      d.kurz = kurzText();
      try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* Speicher voll: nichts zu machen */ }
    };
    A.speichereBald = function () { if (!bald) bald = setTimeout(A.speichere, 500); };

    /* ───── Seiten ───── */
    function ueberZu() { if (A.oben) { A.oben.remove(); A.oben = null; } }
    A.blattZu = function () { wurzel.querySelectorAll('.nw-schleier').forEach(function (e) { e.remove(); }); };
    A.toast = function (t) {
      wurzel.querySelectorAll('.nw-toast').forEach(function (e) { e.remove(); });
      var el = h('div', { class: 'nw-toast' }, t); wurzel.appendChild(el);
      setTimeout(function () { el.remove(); }, 2800);
    };
    A.zeige = function (el, ort) {
      A.blattZu(); ueberZu();
      if (A.brett && ort !== 'spiel') { A.brett.stop(); A.brett = null; }
      if (A.seite) A.seite.remove();
      A.seite = el; A.ort = ort; wurzel.setAttribute('data-ort', ort);
      wurzel.insertBefore(el, wurzel.querySelector('.sb'));
      klangEinst();
      groesse();
    };
    /* Seite über dem Spielfeld (Ende) – das Feld bleibt darunter liegen */
    A.ueber = function (el, ort) {
      A.blattZu(); ueberZu();
      A.oben = el; A.ort = ort; wurzel.setAttribute('data-ort', ort);
      wurzel.insertBefore(el, wurzel.querySelector('.sb'));
      klangEinst();
    };
    A.zeigeKonditorei = function () {
      if (!NT.konditorei) return;
      A.zeige(NT.konditorei.seite(A, function () { if (!zumStart()) A.zeigeKarte(); }), 'kond');
    };
    A.zeigeKarte = function () { if (d.lauf && d.lauf.S && d.lauf.S.ende) d.lauf = null; A.zeige(Se.karte(A), 'karte'); farben(d.level); };
    A.zeigeInfo = function (n) {
      if (d.lauf && d.lauf.n !== n && d.lauf.S && !d.lauf.S.ende) {
        /* ein anderes Level ist angefangen – es wird beiseitegelegt */
        A.toast('Se cerró tu nivel ' + d.lauf.n + ' sin terminar.');
      }
      d.lauf = null; A.speichereBald();
      A.zeige(Se.info(A, n), 'info'); farben(n);
    };
    function farben(n) { var w = Wt.welt(n); wurzel.style.setProperty('--wa', w.a); wurzel.style.setProperty('--wb', w.b); wurzel.style.setProperty('--wc', w.c); kulisse(n); }
    /* Landschaft der Welt – nur neu malen, wenn Welt oder Größe sich ändern */
    var kulisseSchl = '', kulisseN = 1, kulisseUhr = 0;
    function kulisse(n) {
      if (n) kulisseN = n;
      var r = wurzel.getBoundingClientRect(); if (!r.width || !r.height || !NT.kulisse) return;
      var q = Math.min(1.5, window.devicePixelRatio || 1), w = Math.round(r.width * q), hh = Math.round(r.height * q), wi = Wt.weltVon(kulisseN);
      var schl = wi + ':' + w + 'x' + hh;
      if (schl === kulisseSchl) return;
      kulisseSchl = schl;
      kulisseCv.width = w; kulisseCv.height = hh;
      try { NT.kulisse.male(kulisseCv, Wt.welt(kulisseN), wi % Wt.WELTEN.length + 1); } catch (e) { /* Landschaft ist nur Schmuck */ }
    }
    function zufallsSeed() { return (Math.random() * 4294967296) >>> 0; }

    A.starteLevel = function (n, wahl) {
      var L = Wt.level(n), v = d.versuche[n] || 0, LH = Wt.mitHilfe(L, v);
      LH.start = (LH.start || []).slice();
      var benutzt = [];
      [['sStreifen', 'streifen'], ['sKnall', K.KNALL], ['sLolli', K.REGEN]].forEach(function (p) {
        if (wahl && wahl[p[0]] && d.vorrat[p[0]] > 0) { d.vorrat[p[0]]--; LH.start.push(p[1]); benutzt.push(p[0]); }
      });
      var S = K.neuerZustand(LH, zufallsSeed());
      d.lauf = { n: n, hilfe: v, S: S, plusGekauft: 0 };
      d.stat.spiele++;
      A.speichere();
      spielSeite(d.lauf, LH);
    };
    A.weiterspielen = function () {
      if (!d.lauf) return A.zeigeInfo(d.level);
      var LH = Wt.mitHilfe(Wt.level(d.lauf.n), d.lauf.hilfe || 0);
      spielSeite(d.lauf, LH);
    };
    function spielSeite(lauf, LH) {
      if (A.brett) { A.brett.stop(); A.brett = null; }
      farben(lauf.n);
      var br = NT.Brett(A, { S: lauf.S, L: LH, n: lauf.n, get uebrig() { return lauf.uebrig; }, set uebrig(v) { lauf.uebrig = v; } }, {
        ende: function (art, uebrig) { levelEnde(lauf, LH, art, uebrig); },
        menue: function () { Se.pause(A); }
      });
      A.zeige(br.el, 'spiel');
      A.brett = br;
      klangEinst();
    }
    A.neuAnfangen = function () { if (!d.lauf) return; var n = d.lauf.n; d.lauf = null; A.zeigeInfo(n); };
    A.plusZuege = function (n) { ueberZu(); A.ort = 'spiel'; wurzel.setAttribute('data-ort', 'spiel'); if (A.brett) A.brett.plusZuege(n); klangEinst(); };

    /* ───── Ende eines Levels ───── */
    function levelEnde(lauf, LH, art, uebrig) {
      var n = lauf.n, S = lauf.S;
      d.stat.zuege += S.gemacht; d.stat.sonder += S.z.sonder; d.stat.kombis += S.z.kombis; d.stat.paeckchen += S.z.paeckchen;
      d.stat.besteKaskade = Math.max(d.stat.besteKaskade, S.z.besteKaskade);
      S.gemacht = 0; S.z.sonder = 0; S.z.kombis = 0; S.z.paeckchen = 0;   /* nicht doppelt zählen, falls mit +5 weitergespielt wird */
      if (art === 'sieg') {
        var st = S.punkte >= LH.sterne[1] ? 3 : S.punkte >= LH.sterne[0] ? 2 : 1, alt = d.sterne[n] || 0, erst = n >= d.level;
        var belohnung = [], muenzen = erst ? 20 + 10 * st : 5 + 10 * Math.max(0, st - alt);
        d.sterne[n] = Math.max(alt, st); d.punkte[n] = Math.max(d.punkte[n] || 0, S.punkte);
        d.stat.besterPunkte = Math.max(d.stat.besterPunkte, S.punkte); d.stat.siege++;
        if (erst) d.level = n + 1;
        d.versuche[n] = 0;
        var bonus = NT.konditorei ? NT.konditorei.muenzBonus(d) : 0;
        d.muenzen += muenzen + bonus; belohnung.push('🪙 +' + (muenzen + bonus) + ' monedas');
        if (st > alt) belohnung.push('⭐ +' + (st - alt) + ' para construir');
        /* Sterne-Truhe: alle 25 Sterne */
        var ges = Se.sterneGesamt(d);
        if (Math.floor(ges / 25) > d.sternTruhen) { d.sternTruhen = Math.floor(ges / 25); var g = gabe('stern' + d.sternTruhen, 1); d.muenzen += 60; belohnung.push('⭐ Cofre de estrellas: 🪙 +60 y ' + GABEN_NAME[g[0]]); }
        d.lauf = null;
        A.speichere();
        A.ueber(Se.gewonnen(A, n, { sterne: st, punkte: S.punkte, uebrig: uebrig || 0, besteKaskade: S.z.besteKaskade, neuRekord: S.punkte > (d.punkte[n] || 0) && alt, vorher: alt, belohnung: belohnung }), 'ende');
        if (opts.onNext) try { opts.onNext(); } catch (e) {}
      } else {
        d.versuche[n] = (d.versuche[n] || 0) + 1;
        A.speichere();
        A.ueber(Se.verloren(A, n, S, lauf), 'ende');
      }
    }
    /* Gaben für Truhen: gleiche Truhe = gleicher Inhalt */
    function gabe(id, anzahl) {
      var arten = ['loeffel', 'besen', 'tausch', 'sStreifen', 'sKnall', 'sLolli'], s = 0, out = [];
      for (var i = 0; i < id.length; i++) s = (s * 31 + id.charCodeAt(i)) >>> 0;
      for (var k = 0; k < anzahl; k++) { s = (s * 1103515245 + 12345) >>> 0; var a = arten[(s >>> 8) % (k === 0 ? 4 : arten.length)]; d.vorrat[a] = (d.vorrat[a] || 0) + 1; out.push(a); }
      return out;
    }
    A.oeffneTruhe = function (id, art, danach) {
      if (d.truhen[id]) { if (danach) danach(); return; }
      d.truhen[id] = 1;
      var welt = art === 'welt', muenzen = welt ? 150 : 40, g = gabe(id, welt ? 3 : 2);
      if (welt) { d.vorrat.sLolli = (d.vorrat.sLolli || 0) + 1; g.push('sLolli'); }
      d.muenzen += muenzen; A.speichere();
      Se.truhe(A, welt ? '🏆 ¡Mundo superado!' : '🎁 ¡Cofre abierto!', welt ? '🏆' : '🎁', ['🪙 +' + muenzen].concat(g.map(function (a) { return GABEN_NAME[a]; })), function () {
        if (danach) danach(); else if (A.ort === 'karte') A.zeigeKarte();
      });
    };
    A.weiterNach = function (n) {
      var w = Wt.weltVon(n), k = (n - 1) % Wt.JE_WELT, id = 'w' + w + '-' + k;
      var weiter = function () {
        if (k === Wt.JE_WELT - 1) { var nw = Wt.welt(n + 1); A.toast('¡Nuevo mundo: ' + nw.sym + ' ' + nw.name + '!'); }
        A.zeigeInfo(n + 1);
      };
      if ((k === 4 || k === 9 || k === 14) && !d.truhen[id]) A.oeffneTruhe(id, k === 14 ? 'welt' : 'klein', weiter);
      else weiter();
    };
    A.ladenFuer = function (id, danach) { Se.laden(A, id, danach); };
    A.vonVorn = function () {
      var alt = JSON.stringify(d), neu = leer();
      neu.einst = d.einst;
      for (var k in d) delete d[k];
      mische(d, neu); for (var q in neu) d[q] = neu[q];
      A.speichere(); A.zeigeKarte();
      var t = h('div', { class: 'nw-toast' }, 'Todo desde cero. ', h('button', { type: 'button', style: { marginLeft: '8px', padding: '4px 10px', borderRadius: '10px', background: '#fff', color: '#7a2a6a', fontWeight: '900' }, onclick: function () { var a = JSON.parse(alt); for (var k2 in d) delete d[k2]; for (var k3 in a) d[k3] = a[k3]; A.speichere(); t.remove(); A.zeigeKarte(); A.toast('¡Todo ha vuelto!'); } }, '↩ Recuperar'));
      wurzel.appendChild(t); setTimeout(function () { t.remove(); }, 9000);
    };
    /* Tagesgeschenk (im Dezember: Adventskalender) */
    function geschenkFaellig() { return d.geschenk.tag !== heute(); }
    A.geschenk = function (danach) {
      if (!geschenkFaellig()) { A.toast('Ya tienes el regalo de hoy – ¡mañana habrá uno nuevo!'); return; }
      var gestern = new Date(); gestern.setDate(gestern.getDate() - 1);
      var gt = gestern.getFullYear() + '-' + (gestern.getMonth() + 1) + '-' + gestern.getDate();
      d.geschenk.serie = d.geschenk.tag === gt ? Math.min(7, d.geschenk.serie + 1) : 1;
      d.geschenk.tag = heute();
      var at = adventsTag(), s = d.geschenk.serie, muenzen = (30 + 10 * s) * (at ? 2 : 1);
      var arten = ['loeffel', 'sStreifen', 'besen', 'sKnall', 'tausch', 'sLolli', 'loeffel'], a = arten[s - 1];
      d.vorrat[a] = (d.vorrat[a] || 0) + 1; d.muenzen += muenzen;
      var gaben = ['🪙 +' + muenzen, GABEN_NAME[a]];
      if (at) { var b = ['sKnall', 'besen', 'sLolli'][at % 3]; d.vorrat[b] = (d.vorrat[b] || 0) + 1; gaben.push(GABEN_NAME[b]); d.geschenk.advent[at] = 1; }
      A.speichere();
      Se.truhe(A, at ? '🎄 Ventanita ' + at : '🎁 Regalo – día ' + s + (s >= 2 ? ' seguido' : ''), at ? '🎄' : '🎁', gaben, danach);
    };

    /* ───── Größe ───── */
    function groesse() {
      var r = wurzel.getBoundingClientRect();
      wurzel.classList.toggle('nw-quer', r.width >= r.height * 1.15 && r.height < 620 && r.width >= 560);
      if (A.brett) A.brett.layout();
      clearTimeout(kulisseUhr); kulisseUhr = setTimeout(function () { kulisse(); }, kulisseSchl ? 250 : 0);
    }
    var ro = window.ResizeObserver ? new ResizeObserver(function () { groesse(); }) : null;
    if (ro) ro.observe(wurzel); else window.addEventListener('resize', groesse);
    function sichtbar() {
      if (document.hidden) { A.speichere(); if (A.brett) A.brett.pause(); A.klang.musikStop(); A.klang.pause(); }
      else { A.klang.weiter(); if (A.brett && A.ort === 'spiel') A.brett.weiter(); klangEinst(); }
    }
    document.addEventListener('visibilitychange', sichtbar);
    window.addEventListener('pagehide', A.speichere);
    /* eingebettet in eine App mit mehreren Bereichen: ist das Spiel nicht mehr zu sehen, schweigt die Musik */
    var wacht = setInterval(function () { if (!wurzel.isConnected && A.klang.musikLaeuft()) { A.speichere(); A.klang.musikStop(); } }, 1500);
    function taste(ev) { if (!wurzel.isConnected || ev.key !== 'Escape') return; if (api.back()) ev.preventDefault(); }
    document.addEventListener('keydown', taste);

    /* ───── Startbildschirm (gemeinsamer Baukasten, eigener Look: Bonbonstreifen) ───── */
    var startBild = null;
    function startDa() { return !!window.SpielStartbild && !opts.ohneStartbild; }
    function startPillen() { return [{ sym: '⭐', bild: B.symUrl('stern', 26), wert: String(Se.sterneGesamt(d)), titel: 'Tus estrellas' }, { sym: '🪙', bild: B.symUrl('muenze', 26), wert: String(d.muenzen), titel: 'Tus monedas' }]; }
    function startKacheln() {
      var at = adventsTag(), gf = geschenkFaellig();
      var KD = NT.konditorei, kb = KD && KD.kannBauen(d), kn = KD ? KD.laden(KD.stand(d).nr) : null;
      /* eigene 3D-Symbole (sobald das Bildblatt geladen ist – vorher das Emoji) */
      function mitBild(k, name) { if (k) k.bild = B.symUrl(name, 56); return k; }
      return [
        mitBild(KD ? { sym: '🏰', text: 'Pastelería', unter: kb ? '¡Puedes construir! ⭐ ' + KD.sterneFrei(d) : kn.kurz + ' · ' + KD.gebaut(d) + ' de 36', punkt: kb, fn: function () { A.zeigeKonditorei(); }, farbe: ['#ffe08a', '#f0a830', '#a8620e'], titel: 'La pastelería de Zumbita – amplíala con tus estrellas' } : null, 'torte'),
        mitBild({ sym: '🗺️', text: 'Mapa', unter: 'todos los mundos', fn: function () { A.zeigeKarte(); }, farbe: ['#5fb8ff', '#2f7de0', '#1a4fa0'], titel: 'Todos los mundos y niveles' }, 'kompass'),
        mitBild({ sym: at ? '🎄' : '🎁', text: at ? 'Adviento' : 'Regalo', unter: gf ? '¡te espera!' : 'otra vez mañana', punkt: gf, bleiben: true, fn: function (api2) { A.geschenk(function () { api2.setze({ kacheln: startKacheln(), pillen: startPillen() }); }); }, farbe: ['#ff8a5b', '#f0512a', '#a8300f'], titel: 'Un regalo cada día' }, at ? 'tanne' : 'truhe'),
        mitBild({ sym: '🛍️', text: 'Tienda dulce', unter: 'Gastar monedas', bleiben: true, fn: function (api2) { Se.laden(A, null, function () { api2.setze({ pillen: startPillen() }); }); }, farbe: ['#c58bff', '#8a4ff0', '#5a23a8'], titel: 'Extras por monedas del juego' }, 'tasche'),
        mitBild({ sym: '❓', text: 'Cómo se juega', unter: 'en pocas palabras', bleiben: true, fn: function () { Se.soGehts(A); }, farbe: ['#7fe07a', '#36b54a', '#1f7a2e'], titel: 'Cómo se juega La Dulcería' }, 'frage')
      ].filter(Boolean);
    }
    function zeigeStartbild() {
      if (!startDa() || startBild) return;
      var laeuft = d.lauf && d.lauf.S && !d.lauf.S.ende, welt = Wt.welt(d.level);
      startBild = window.SpielStartbild.zeige(wurzel, {
        hintergrund: 'voll', z: 30, klasse: 'sb-nasch', css: START_CSS,
        welt: { a: '#ff6fb5', b: '#5c1466', c: '#ffd1ec', h: '#ffe9f6', g: ['#fff27a', '#ffb01f'], l: ['#ffe9a0', '#f2b53a', '#9a5a0c'] },
        titel: 'La|Dulcería'.split('|'), titelGroesse: [64, 74],
        figurHtml: B.summsiSvg(112),
        deko: [],
        unter: '¡Cambia golosinas, haz combinaciones y ayuda a Zumbita en la fábrica de dulces!',
        pillen: startPillen(),
        heim: opts.heim ? function () { A.speichere(); opts.heim(); } : null,
        haupt: laeuft ? { text: 'Seguir jugando', unter: 'Nivel ' + d.lauf.n + ' · quedan ' + d.lauf.S.zuege + ' jugadas', fn: function () { A.weiterspielen(); } }
                      : { text: 'Jugar', unter: 'Nivel ' + d.level + ' · ' + welt.sym + ' ' + welt.name, fn: function () { A.zeigeInfo(d.level); } },
        kacheln: startKacheln(),
        beimZu: function () { startBild = null; }
      });
      juwelenStreuen();
    }
    /* das Bildblatt mit den 3D-Symbolen ist da: Startbild-Kacheln und Pillen damit neu malen */
    function symboleDa() {
      if (!wurzel.isConnected) { window.removeEventListener('nw-steine', symboleDa); return; }
      if (startBild && startBild.offen()) startBild.setze({ kacheln: startKacheln(), pillen: startPillen() });
    }
    window.addEventListener('nw-steine', symboleDa);
    /* schwebende Juwelen-Naschereien am Rand des Startbilds (selbst gemalt, kein Emoji) */
    function juwelenStreuen() {
      var deko = wurzel.querySelector('.sb-nasch .sb-deko'); if (!deko) return;
      var plaetze = [[5, 9, 72, 0, 0], [78, 6, 60, 4, 1], [2, 44, 52, 2, 1], [82, 40, 68, 5, 0], [24, 26, 34, 3, 1], [66, 22, 38, 1, 1], [46, 4, 30, 2, 1]];
      plaetze.forEach(function (p, i) {
        var px = Math.round(p[2] * 1.6), img = new Image();
        img.src = B.symbolUrl('teil', p[3], px); img.alt = '';
        img.className = 'sb-nw-juwel' + (p[4] && i > 5 ? ' sb-nw-fern' : '');
        img.style.cssText = 'left:' + p[0] + '%;top:' + p[1] + '%;width:' + p[2] + 'px;height:' + p[2] + 'px;--r:' + ((i % 3 - 1) * 10) + 'deg;--d:' + (5 + (i % 4)) + 's;--v:' + (-i * 0.7) + 's';
        deko.appendChild(img);
      });
    }
    function zumStart() {
      if (startBild || !startDa()) return false;
      A.blattZu();
      if (A.brett) { A.brett.stop(); A.brett = null; }
      ueberZu();
      A.zeigeKarte();
      A.speichere(); zeigeStartbild(); return !!startBild;
    }
    var START_CSS = '' +
      /* edel: Abendhimmel über der Bonbon-Fabrik, warmes Licht in der Mitte, Juwelen-Naschereien schweben am Rand */
      '.sb-nasch.sb-voll .sb-grund{background:radial-gradient(90% 55% at 50% 30%,#8a3a9e 0%,#4a1668 38%,#22083c 72%,#12041f 100%)}' +
      '.sb-nasch.sb-voll .sb-grund::after{background:radial-gradient(circle at 18% 20%,rgba(255,214,140,.22) 0,rgba(255,214,140,0) 9%),radial-gradient(circle at 84% 30%,rgba(255,150,210,.2) 0,rgba(255,150,210,0) 11%),radial-gradient(circle at 72% 82%,rgba(140,190,255,.16) 0,rgba(140,190,255,0) 10%),radial-gradient(circle at 10% 70%,rgba(255,190,120,.14) 0,rgba(255,190,120,0) 8%)}' +
      '.sb-nasch .sb-strahl{opacity:.22;filter:hue-rotate(-20deg) blur(1px)}' +
      /* Hauptknopf aus Gold (ein Farbsystem für alles Wichtige), dunkelbraune Schrift */
      '.sb-nasch .sb-los{color:#4a2a05;text-shadow:0 1px 0 rgba(255,255,255,.55);border:1px solid #fff3c4;background:linear-gradient(#ffeeb0,#f5c04a 45%,#d48a1c)}' +
      '.sb-nasch .sb-los b svg path{fill:#5a3208}' +
      '.sb-nasch .sb-los small{text-shadow:none;color:#6a3a08}' +
      '.sb-nasch .sb-los::before{background:linear-gradient(rgba(255,255,255,.7),rgba(255,255,255,.05))}' +
      /* Kachel-Symbole: 3D-Bild frei schwebend, ohne bunten Kreis */
      '.sb-nasch .sb-ks:has(.sb-bild){background:radial-gradient(circle,rgba(255,220,150,.22),rgba(255,220,150,0) 70%);box-shadow:none;width:48px;height:48px}' +
      '.sb-nasch .sb-ks .sb-bild{width:100%;height:100%}' +
      '.sb-nasch .sb-kachel.sb-punkt::after{background:radial-gradient(circle at 35% 30%,#ffd0c8,#ff4d3d 55%,#b3140a);border:2px solid #ffe6a8;box-shadow:0 0 8px rgba(255,90,60,.7)}' +
      '.sb-nasch .sb-zl .sb-r{color:#3a0a4c;-webkit-text-stroke-color:#3a0a4c;text-shadow:0 .1em 0 #1c0428,0 .2em .4em rgba(0,0,0,.6),0 0 .6em rgba(255,170,230,.35)}' +
      '.sb-nasch .sb-zl.sb-z1 .sb-f{background-image:linear-gradient(#ffffff 25%,#ffc6ea 100%)}' +
      '.sb-nasch .sb-zl.sb-z2 .sb-f{background-image:linear-gradient(#fff6cf 15%,#ffd36a 55%,#f0a23a 100%)}' +
      '.sb-nasch .sb-kachel{border-radius:20px;background:linear-gradient(180deg,rgba(74,36,112,.82),rgba(30,12,54,.88));border:1px solid rgba(255,255,255,.14);box-shadow:0 8px 22px rgba(0,0,0,.42),inset 0 1px 0 rgba(255,255,255,.16);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}' +
      '.sb-nasch .sb-ks{border-radius:50%;background:linear-gradient(var(--k1),var(--k2));box-shadow:0 3px 8px rgba(0,0,0,.4),inset 0 1.5px 0 rgba(255,255,255,.5)}' +
      '.sb-nasch .sb-unter{background:rgba(20,6,36,.45);border:1px solid rgba(255,255,255,.1);color:rgba(255,255,255,.86)}' +
      '.sb-nasch .sb-oben button,.sb-nasch .sb-pille{background:rgba(24,8,44,.55)!important;border:1px solid rgba(255,255,255,.14)!important}' +
      '.sb-nw-juwel{position:absolute;pointer-events:none;filter:drop-shadow(0 8px 14px rgba(0,0,0,.45));animation:sbNwSchweb var(--d,6s) ease-in-out var(--v,0s) infinite alternate}' +
      '.sb-nw-juwel.sb-nw-fern{filter:blur(2.5px) brightness(.8);opacity:.55}' +
      '@keyframes sbNwSchweb{from{transform:translateY(0) rotate(var(--r,0deg))}to{transform:translateY(-14px) rotate(calc(var(--r,0deg) * -1))}}' +
      '@media (prefers-reduced-motion:reduce){.sb-nw-juwel{animation:none}}' +
      '.sb-nasch .sb-figur svg{width:124px;height:124px}' +
      '.sb-kurz.sb-nasch .sb-figur svg{width:92px;height:92px}' +
      '.sb-quer.sb-nasch .sb-figur svg{width:74px;height:74px}' +
      /* Konditorei-Kachel: ganze Breite, golden */
      '.sb-nasch .sb-kacheln .sb-kachel:last-child{grid-column:auto}' +
      '.sb-nasch .sb-kacheln .sb-kachel:first-child{grid-column:1/-1;background:linear-gradient(180deg,rgba(120,70,20,.85),rgba(60,28,8,.9));border-color:rgba(255,214,130,.55);box-shadow:0 8px 22px rgba(0,0,0,.42),0 0 18px rgba(255,190,90,.25),inset 0 1px 0 rgba(255,240,200,.35)}';

    var api = {
      zumStart: zumStart,
      back: function () {
        if (startBild) return false;   /* Startbildschirm: die Seite darf gehen */
        if (wurzel.querySelector('.nw-schleier')) { A.blattZu(); return true; }
        if (A.ort === 'spiel') { if (A.brett && A.brett.zurueck()) return true; Se.pause(A); return true; }
        if (A.ort === 'ende' || A.ort === 'info') { A.zeigeKarte(); return true; }
        if (A.ort === 'karte' || A.ort === 'kond') { if (zumStart()) return true; if (A.ort === 'kond') { A.zeigeKarte(); return true; } return false; }
        return zumStart();
      },
      stand: function () { return d.kurz || kurzText(); },
      weiter: function () { groesse(); if (A.brett && A.ort === 'spiel') A.brett.weiter(); klangEinst(); },
      stop: function () {
        if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); }
        A.speichere();
        if (A.brett) A.brett.stop();
        A.klang.musikStop(); clearInterval(wacht);
        if (ro) ro.disconnect(); else window.removeEventListener('resize', groesse);
        document.removeEventListener('visibilitychange', sichtbar);
        document.removeEventListener('keydown', taste);
        window.removeEventListener('pagehide', A.speichere);
      }
    };
    api.destroy = api.stop;
    api._A = A;   /* nur für die Prüfseite */
    A.mitStart = startDa(); A.zumStart = zumStart;
    A.zeigeKarte();
    zeigeStartbild();
    return api;
  }
};
})();
