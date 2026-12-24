// Spiele-Ecke – Naschwerk: Naschereien tauschen, Reihen bilden, Knallbonbons und Regenbogen-Kombis krachen lassen –
// Hunderte Level in 16 Welten mit Wahrzeichen, ein Weg über die Karte, Endgegner Sauertopf. Töne und Musik werden live erzeugt.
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

var LEER = -9, PAECK = -2, BUNT = -1, KAR = 10, BOSS = 11, TUETE = 12, GLAS = 13;   /* BOSS: Feld gehört zum Endgegner, TUETE: Wundertüte (gibt ein Sonderteil frei),
   GLAS: Honigglas mit einem Hummelkind drin (seit 17.12.) – geht wie Kandis mit einer Reihe daneben auf, das Hummelkind fliegt zu Summsi */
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
    z: { kandis: 0, karamell: 0, watte: 0, sirup: 0, paeckchen: 0, farbe: [0, 0, 0, 0, 0, 0], sonder: 0, kombis: 0, besteKaskade: 0, boss: 0, tueten: 0, glas: 0 },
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
  if ((p.gespawnt < p.gesamt || paeckFehlt(S)) && p.wartet <= 0 && zaehle(S, PAECK) < p.max) { p.gespawnt++; p.wartet = p.abstand; return PAECK; }
  return farbeNeu(S);
}
/* Sicherheitsnetz (20.12.): verlangt das Ziel mehr Päckchen, als noch auf dem Feld liegen, kommt immer Nachschub –
   ein Level darf nie unlösbar werden. Im normalen Ablauf ändert das nichts. */
function paeckFehlt(S) {
  for (var k = 0; k < S.ziele.length; k++) if (S.ziele[k].a === 'paeckchen') return rest(S, S.ziele[k]) > zaehle(S, PAECK);
  return false;
}
/* Spielstände von vor dem 20.12.: nach „+5 Züge“ stand der Päckchen-Zähler wieder auf 0, es kam aber keins mehr.
   Was erschienen ist und nicht mehr auf dem Feld liegt, wurde geliefert – das zählt jetzt wieder. */
function heile(S) {
  if (S.pk && S.pk.gesamt) S.z.paeckchen = Math.max(S.z.paeckchen || 0, S.pk.gespawnt - zaehle(S, PAECK));
  return S;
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
  /* Endgegner auf dem Feld (24.12.): das mitgebrachte Extra liegt da, wo es ihn auch erreicht –
     Streifen senkrecht über ihm, Knallbonbon höchstens zwei Felder entfernt */
  var b = S.boss && S.boss.hp > 0 ? S.boss : null, nah = [];
  if (b && x === 'streifen') nah = kand.filter(function (q) { var qx = q % S.W; return qx >= b.x && qx < b.x + b.g; });
  if (b && x === KNALL) nah = kand.filter(function (q) { var qx = q % S.W, qy = (q / S.W) | 0; return Math.max(b.x - qx, qx - (b.x + b.g - 1), b.y - qy, qy - (b.y + b.g - 1)) === 1; });
  if (nah.length) { kand = nah; if (x === 'streifen') x = SENK; }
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
  if (S.B[i] === GLAS) {
    /* Honigglas geht auf: das Hummelkind ist frei, die Zelle wird leer und füllt sich von oben */
    S.B[i] = 0; S.F[i] = LEER; S.X[i] = 0; S.ID[i] = 0; S.z.glas = (S.z.glas || 0) + 1; C.p += 120;
    C.eff.push({ a: 'glas', i: i });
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
/* Regenbogen-Lolli (24.12.): er wirkt nicht nur auf die Naschereien. Alles, was direkt neben einem getroffenen Teil steht
   (Kandis, Karamell, Honigglas, Wundertüte, Endgegner), bekommt einen Treffer wie bei einer Reihe – und in den Endgegner
   schlägt zusätzlich ein Blitz ein. Vorher war der Lolli dort schwächer als eine einfache Dreier-Reihe. */
var BLITZ_ALLEIN = 5, BLITZ_SONDER = 6, BLITZ_DOPPELT = 10;
function zauber(S, von, zellen, C, blitz) {
  var W = S.W, H = S.H;
  zellen.forEach(function (c) {
    var x = c % W, y = (c / W) | 0;
    [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].forEach(function (q) {
      if (q[0] < 0 || q[1] < 0 || q[0] >= W || q[1] >= H) return;
      var nb = q[1] * W + q[0];
      if (S.M[nb] && S.B[nb] && !C.getroffen[nb]) { C.getroffen[nb] = 1; schadeBlock(S, nb, C); }
    });
  });
  var b = S.boss; if (!b || b.hp <= 0) return;
  var mitte = (b.y + (b.g >> 1)) * W + b.x + (b.g >> 1);
  C.eff.push({ a: 'bossBlitz', i: von, nach: mitte });
  bossTreffer(S, mitte, C, blitz);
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
    if (S.B[i] && (will.kandis && S.B[i] < KAR || will.karamell && S.B[i] === KAR || will.boss && S.B[i] === BOSS || will.glas && S.B[i] === GLAS)) stufen[0].push(i);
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
  if (a.x === REGEN) zauber(S, a.i, ziele, C, BLITZ_ALLEIN);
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
    case 'glas': for (i = 0; i < S.B.length; i++) if (S.B[i] === GLAS) n++; return n;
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
    zauber(S, b, [], C, BLITZ_DOPPELT);
  } else if (xa === REGEN || xb === REGEN) {
    var lolli = xa === REGEN ? a : b, ander = lolli === a ? b : a, xo = S.X[ander], fo = S.F[ander];
    weg(lolli);
    if (!xo) {
      var z = []; for (j = 0; j < S.F.length; j++) if (S.F[j] === fo) z.push(j);
      C.eff.push({ a: 'bunt', i: lolli, z: z, f: fo });
      z.forEach(function (c) { treffe(S, c, C); });
      zauber(S, lolli, z, C, BLITZ_ALLEIN);
    } else {
      /* alle Teile dieser Farbe werden zu solchen Sonderteilen und zünden */
      var orte = [];
      for (j = 0; j < S.F.length; j++) if (S.F[j] === fo && !S.L[j]) { if (!S.X[j] || j === ander) { S.X[j] = streifen(xo) ? (zz(S, 2) ? WAAG : SENK) : xo; } orte.push(j); }
      C.eff.push({ a: 'bunt', i: lolli, z: orte.slice(), f: fo, wird: xo });
      if (ph) ph.push(schnappschuss(S, 'verwandeln', { eff: C.eff.slice(), k: 1 }));
      C.eff = [];
      mischeListe(S, orte).forEach(function (c) { treffe(S, c, C); });
      zauber(S, lolli, orte, C, BLITZ_SONDER);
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
  LEER: LEER, PAECK: PAECK, BUNT: BUNT, KAR: KAR, BOSS: BOSS, TUETE: TUETE, GLAS: GLAS, WAAG: WAAG, SENK: SENK, KNALL: KNALL, REGEN: REGEN, HUMMEL: HUMMEL,
  neuerZustand: neuerZustand, heile: heile, kopie: kopie, alsDaten: alsDaten, zugArt: zugArt, alleZuege: alleZuege, zug: zug,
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
  { id: 'lakritz', name: 'Mina de Regaliz', sym: '⛏️', a: '#8f7fc8', b: '#2c2252', c: '#e6defa', feld: '#22233a', deko: ['⛏️', '💎', '🔦', '🪨'], text: 'En lo profundo de la montaña brillan los cristales.' },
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
  /* Umbau 17.12. (mehr Abwechslung): zwei neue Level-Arten an festen Plätzen jeder Welt.
     Eigene Rechnung nach dem Würfeln – alle anderen Level bleiben genau so, wie sie waren. */
  var art = neueArt(n);
  if (art === 'glas') {
    var glasMuster = ['unten2', 'punkte', 'ecken', 'seiten', 'ring2', 'rauten', 'streifen'][(n * 3) % 7];
    def = { form: def.form, farben: 5, ziele: [{ a: 'glas' }], glas: glasMuster, neu: 'glas' };
    if (w >= 5 && n % 2) { def.kandis = 'punkte'; def.kandisDick = 1; def.kandisDeko = true; }
  } else if (art === 'glueck') {
    def = { form: def.form, farben: 5, ziele: [{ a: 'punkte', n: 1000 * (14 + Math.min(w, 12) * 2) }], neu: 'glueck', glueck: true,
      start: ['streifen', 'streifen', 3, 3, 5, 4], tueten: 'punkte', tuetenZahl: 8 };
  }
  return def;
}
/* Welche Level eine der neuen Arten sind: Hummelkinder ab Welt 3 (6. und 12. Level), Glücks-Level ab Welt 2 (8. Level) */
function neueArt(n) {
  if (n <= ERSTE.length || istBoss(n)) return '';
  var w = weltVon(n), pos = (n - 1) % JE_WELT;
  if (w >= 2 && (pos === 5 || pos === 11)) return 'glas';
  if (w >= 1 && pos === 7) return 'glueck';
  return '';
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
  if (ziel.glas) stutze(L.block, function (i) { return L.block[i] === K.GLAS; });
  if (ziel.kandis || f > 0.5) stutze(L.block, function (i) { return L.block[i] > 0 && L.block[i] < K.KAR; });
  else for (var i = 0; i < L.block.length; i++) if (L.block[i] !== K.KAR && L.block[i] !== K.TUETE && L.block[i] !== K.GLAS) L.block[i] = 0;
  if (ziel.watte || f > 0.5) stutze(L.watte, function (i) { return L.watte[i] > 0; });
  else L.watte = L.watte.map(function () { return 0; });
}

/* Aus der Beschreibung ein fertiges Level machen */
function fertig(n, def, faktor) {
  var F = maske(def.form), cells = F.w * F.h, i, bo = def.boss ? bossOrt(F) : null;
  if (def.boss && !bo) { F = maske('q9'); bo = bossOrt(F); }
  var L = { nr: n, w: F.w, h: F.h, maske: F.m, farben: def.farben, ziele: def.ziele.map(function (z) { var c = {}; for (var k in z) c[k] = z[k]; return c; }),
    sirup: new Array(cells).fill(0), block: new Array(cells).fill(0), watte: new Array(cells).fill(0), tipp: def.tipp || '', knifflig: !!def.knifflig, start: def.start || null,
    glueck: !!def.glueck, art: def.neu || '' };
  if (def.kandis) muster(F, def.kandis).forEach(function (c) { L.block[c] = def.kandisDick || 1; });
  /* Hummelkinder in Honiggläsern (höchstens 14, nie ganz oben – siehe unten) */
  if (def.glas) {
    var gz = muster(F, def.glas).filter(function (c) { return !L.block[c] && c >= F.w && F.m[c - F.w]; });
    gz.sort(function (a, b) { return ((a * 7919 + n) % 1009) - ((b * 7919 + n) % 1009); });
    gz.slice(0, 14).forEach(function (c) { L.block[c] = K.GLAS; });
  }
  if (def.karamell) {
    var r = wuerfel(n * 31 + 5), frei = zellenMit(F, function (x, y, c) { return !L.block[c] && y >= 2; });
    for (i = 0; i < def.karamell && frei.length; i++) { var k = Math.floor(r() * frei.length); L.block[frei[k]] = K.KAR; frei.splice(k, 1); }
  }
  if (def.tueten) { var tz = muster(F, def.tueten).filter(function (c) { return !L.block[c]; }); tz.sort(function (a, b) { return ((a * 7919 + n) % 1009) - ((b * 7919 + n) % 1009); }); tz.slice(0, def.tuetenZahl || 4).forEach(function (c) { L.block[c] = K.TUETE; }); }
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
    if (z.a === 'glas') return L.block.indexOf(K.GLAS) >= 0;
    if (z.a === 'watte') return L.watte.some(function (v) { return v > 0; });
    return true;
  });
  if (!L.ziele.length) L.ziele.push({ a: 'punkte', n: 10000 });
  /* neue Level-Arten haben eigene, frisch ausgemessene Werte (die große Tabelle kennt sie noch als alte Level) */
  var tab = def.neu ? NT.balNeu && NT.balNeu[n] : NT.balance && NT.balance[n];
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
  if (def.glueck && tab) L.zuege += 4;   /* Glücks-Level: soll sich leicht anfühlen */
  return L;
}
/* Schätzung, wenn die Balance-Probe ein Level (noch) nicht kennt – die Probe hat diese Werte eingestellt */
var SCHAETZ = { basis: 7, farbe: 0.72, sirup: 0.36, sirup2: 0.55, kandis: 0.62, paeckchen: 5.2, watte: 0.42, karamell: 1.6, punkte: 0.0016, farben6: 1.28, glas: 0.75 };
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
      case 'glas': for (i = 0; i < L.block.length; i++) if (L.block[i] === K.GLAS) z += SCHAETZ.glas; break;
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

/* Sterne (20.12.): für viele Punkte ODER für übrige Züge – wer schnell fertig ist, sammelt weniger Punkte und stand sonst mit
   einem Stern da. Ein Viertel der Züge übrig = 2 Sterne, die Hälfte übrig = 3 Sterne. Gekaufte Züge zählen nicht als übrig. */
function zuegeFuer(stern, gesamt) { return Math.max(1, Math.ceil(gesamt * (stern >= 3 ? 0.5 : 0.25))); }
function sterneFuer(L, gesamt, punkte, uebrig) {
  var p = punkte >= L.sterne[1] ? 3 : punkte >= L.sterne[0] ? 2 : 1;
  var z = uebrig >= zuegeFuer(3, gesamt) ? 3 : uebrig >= zuegeFuer(2, gesamt) ? 2 : 1;
  return { n: Math.max(p, z), punkte: p, zuege: z };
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
  if (def.neu) {
    /* neue Level-Arten: kurz selbst ausmessen (gleiches Ergebnis für alle, weil der Autopilot mit festen Zahlen würfelt) */
    NT.balNeu = NT.balNeu || {};
    if (!NT.balNeu[n] && K && K.spieleDurch) try { NT.balNeu[n] = autoBalance(n, def); } catch (e) { /* dann eben die Schätzung */ }
  } else if (!(NT.balance && NT.balance[n]) && K && K.spieleDurch) {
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
  sterneFuer: sterneFuer, zuegeFuer: zuegeFuer, schaetzeZuege: schaetzeZuege, SCHAETZ: SCHAETZ, _cacheLeeren: function () { cache = {}; },
  /* schnell, ohne das Level zu bauen (für die Karte) */
  knifflig: function (n) { return n <= ERSTE.length ? !!ERSTE[n - 1].knifflig : (n - 1) % JE_WELT % 5 === 4; },
  neueArt: neueArt,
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
/* Umbau 17.12.: die neuen Level-Arten (Hummelkinder 🐝 und Glücks-Level 🍀) – ausgemessen mit dem Autopiloten „mittel“ */
NT.balNeu = {"23":[12,22600,27100,100],"36":[18,16800,23200,100],"38":[13,29500,35400,100],"42":[18,14800,27500,100],"51":[12,10000,12000,100],"53":[24,26200,31400,100],"57":[17,8100,18200,100],"66":[19,11500,13900,100],"68":[19,31300,79600,100],"72":[16,10200,13200,100],"81":[22,9300,11600,100],"83":[30,25900,44800,82],"87":[9,5200,12100,100],"96":[9,7100,14100,100],"98":[33,26000,38200,74],"102":[20,7400,16900,100],"111":[14,7200,9900,100],"113":[28,28600,34300,79],"117":[28,15500,18600,100],"126":[23,16500,23800,100],"128":[35,32700,41400,74],"132":[14,9200,12300,100],"141":[20,12800,25300,100],"143":[26,36100,43300,64],"147":[16,10700,17800,100],"156":[14,9100,17300,100],"158":[28,41100,49300,79],"162":[16,13100,18200,100],"171":[17,18000,21600,100],"173":[24,20200,24200,45],"177":[18,11200,13800,100],"186":[17,8200,13400,100],"188":[27,20200,34200,43],"192":[20,10800,18800,100],"201":[25,15400,25900,100],"203":[19,23300,30800,43],"207":[16,9800,16100,100],"216":[10,9000,15000,100],"218":[29,33700,40400,74],"222":[8,7500,9000,100],"231":[21,10500,19200,100],"233":[27,25800,31000,51],"237":[12,6800,12300,100],"246":[14,12300,18100,100],"248":[25,17100,23000,35],"252":[25,12800,17600,100],"261":[17,10100,12100,100],"263":[30,26200,31400,48],"267":[31,15400,21500,100],"276":[13,11100,13300,100],"278":[22,18800,24600,35],"282":[10,7600,18400,100],"291":[18,11500,27400,100],"293":[33,48100,57700,100],"297":[12,8600,10300,100],"306":[8,7100,16200,100],"308":[27,21300,26300,40],"312":[10,11300,14000,100],"321":[12,7000,16400,100],"323":[31,38300,46000,70],"327":[23,15200,18200,100],"336":[26,11100,13300,100],"338":[27,20800,28200,42],"342":[14,6400,9000,100],"351":[20,15900,19100,100],"353":[29,45600,54700,100],"357":[27,19600,23500,100],"366":[13,6500,10600,100],"368":[31,19500,24600,35],"372":[19,11300,15400,100],"381":[24,15700,18800,100],"383":[22,22100,26500,37],"387":[16,10200,16100,100],"396":[12,6600,9900,100],"398":[26,28100,33700,56],"402":[20,19200,27500,100],"411":[28,14800,17800,100],"413":[27,25100,30100,51],"417":[19,8300,13300,100],"426":[16,9000,14300,100],"428":[29,24700,32100,38],"432":[10,8100,19600,100],"441":[20,10600,12700,100],"443":[26,29400,35300,62],"447":[23,10600,14900,100],"456":[13,9500,11400,100],"458":[31,37400,49800,66],"462":[19,11900,22100,100],"471":[14,11000,19000,100],"473":[25,19400,25100,33],"477":[17,11000,20100,100]};
})();
/* Naschwerk – die Naschereien als 3D-Bilder aus Blender (blender\steine.py → blender\blatt.py).
   Nicht von Hand ändern – neu erzeugen. Fehlt diese Datei, malt das Spiel die Teile selbst. */
(function () {
var NT = window.NaschTeile = window.NaschTeile || {};
/* STEINE-START */
NT.steine = {"bild":"data:image/webp;base64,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","z":168,"ortho":2.5,"liste":{"teil_0":[0,0],"waag_0":[168,0],"senk_0":[336,0],"knall_0":[504,0],"teil_1":[672,0],"waag_1":[840,0],"senk_1":[0,168],"knall_1":[168,168],"teil_2":[336,168],"waag_2":[504,168],"senk_2":[672,168],"knall_2":[840,168],"teil_3":[0,336],"waag_3":[168,336],"senk_3":[336,336],"knall_3":[504,336],"teil_4":[672,336],"waag_4":[840,336],"senk_4":[0,504],"knall_4":[168,504],"teil_5":[336,504],"waag_5":[504,504],"senk_5":[672,504],"knall_5":[840,504],"lolli_0":[0,672],"paeck_0":[168,672],"kandis_1":[336,672],"kandis_2":[504,672],"kandis_3":[672,672],"karamell_0":[840,672],"tuete_0":[0,840],"glas_0":[168,840],"sym_stern":[336,840],"sym_muenze":[504,840],"sym_loeffel":[672,840],"sym_besen":[840,840],"sym_tauschen":[0,1008],"sym_schloss":[168,1008],"sym_truhe":[336,1008],"sym_krone":[504,1008],"sym_kompass":[672,1008],"sym_tanne":[840,1008],"sym_tasche":[0,1176],"sym_torte":[168,1176],"sym_frage":[336,1176],"sym_zahnrad":[504,1176],"sym_karte":[672,1176],"sym_ton":[840,1176],"sym_musik":[0,1344],"sym_handy":[168,1344],"sym_pokal":[336,1344],"sym_neu":[504,1344],"sym_los":[672,1344]},"gross":{"boss_0":"data:image/webp;base64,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"}};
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

/* Honigglas mit Hummelkind (seit 17.12.): goldener Deckel, Honig unten, das Hummelkind schaut heraus */
function maleGlas(c, cx, cy, s) {
  c.save();
  var x0 = cx - 0.36 * s, x1 = cx + 0.36 * s, y0 = cy - 0.27 * s, y1 = cy + 0.43 * s, r = 0.15 * s;
  /* Schatten */
  c.fillStyle = 'rgba(40,16,0,.25)'; c.beginPath(); c.ellipse(cx, y1 + 0.01 * s, 0.33 * s, 0.06 * s, 0, 0, Math.PI * 2); c.fill();
  /* Glas: hell und leicht bläulich */
  c.beginPath(); rundeck(c, x0, y0, x1 - x0, y1 - y0, r);
  var gg = c.createLinearGradient(x0, 0, x1, 0); gg.addColorStop(0, 'rgba(225,245,255,.78)'); gg.addColorStop(0.5, 'rgba(255,255,255,.5)'); gg.addColorStop(1, 'rgba(190,225,245,.8)');
  c.fillStyle = gg; c.fill();
  /* Honig unten im Glas */
  c.save(); c.beginPath(); rundeck(c, x0, y0, x1 - x0, y1 - y0, r); c.clip();
  var hy = cy + 0.12 * s, gh = c.createLinearGradient(0, hy, 0, y1);
  gh.addColorStop(0, '#ffd257'); gh.addColorStop(0.5, '#f5a018'); gh.addColorStop(1, '#c66d00');
  c.fillStyle = gh; c.beginPath(); c.moveTo(x0, hy);
  c.quadraticCurveTo(cx - 0.18 * s, hy - 0.05 * s, cx, hy); c.quadraticCurveTo(cx + 0.18 * s, hy + 0.05 * s, x1, hy - 0.01 * s);
  c.lineTo(x1, y1); c.lineTo(x0, y1); c.closePath(); c.fill();
  c.restore();
  /* Hummelkind: Flügel, gelber Körper mit Streifen, Augen und Lächeln */
  var bx = cx, by = cy + 0.02 * s, br = 0.17 * s;
  c.fillStyle = 'rgba(240,252,255,.95)'; c.strokeStyle = 'rgba(80,130,170,.8)'; c.lineWidth = 0.02 * s;
  c.beginPath(); c.ellipse(bx - 0.12 * s, by - 0.16 * s, 0.1 * s, 0.07 * s, -0.5, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(bx + 0.12 * s, by - 0.16 * s, 0.1 * s, 0.07 * s, 0.5, 0, Math.PI * 2); c.fill(); c.stroke();
  var gb = c.createRadialGradient(bx - 0.05 * s, by - 0.06 * s, 0.02 * s, bx, by, br * 1.1);
  gb.addColorStop(0, '#fff3a8'); gb.addColorStop(0.55, '#ffcc1f'); gb.addColorStop(1, '#e08f00');
  c.fillStyle = gb; c.beginPath(); c.arc(bx, by, br, 0, Math.PI * 2); c.fill();
  c.save(); c.beginPath(); c.arc(bx, by, br, 0, Math.PI * 2); c.clip();
  c.fillStyle = 'rgba(74,42,12,.9)'; c.fillRect(bx - br, by + 0.06 * s, 2 * br, 0.045 * s); c.fillRect(bx - br, by + 0.13 * s, 2 * br, 0.04 * s);
  c.restore();
  c.fillStyle = '#2a1a08';
  c.beginPath(); c.arc(bx - 0.055 * s, by - 0.03 * s, 0.026 * s, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(bx + 0.055 * s, by - 0.03 * s, 0.026 * s, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(bx - 0.047 * s, by - 0.04 * s, 0.009 * s, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(bx + 0.063 * s, by - 0.04 * s, 0.009 * s, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#3a2208'; c.lineWidth = 0.018 * s; c.lineCap = 'round';
  c.beginPath(); c.arc(bx, by + 0.005 * s, 0.04 * s, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
  /* Glanz und Rand */
  c.beginPath(); rundeck(c, x0, y0, x1 - x0, y1 - y0, r); c.strokeStyle = 'rgba(110,70,10,.55)'; c.lineWidth = 0.03 * s; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 0.04 * s;
  c.beginPath(); c.moveTo(x0 + 0.08 * s, y0 + 0.14 * s); c.lineTo(x0 + 0.08 * s, y1 - 0.16 * s); c.stroke();
  /* goldener Deckel */
  var dg = c.createLinearGradient(0, y0 - 0.12 * s, 0, y0 + 0.02 * s); dg.addColorStop(0, '#fff1b8'); dg.addColorStop(0.5, '#f2b83c'); dg.addColorStop(1, '#a86a10');
  c.fillStyle = dg; c.beginPath(); rundeck(c, cx - 0.31 * s, y0 - 0.12 * s, 0.62 * s, 0.14 * s, 0.05 * s); c.fill();
  c.strokeStyle = 'rgba(110,60,0,.6)'; c.lineWidth = 0.02 * s; c.stroke();
  c.restore();
}
/* Hummelkind als kleines SVG (fliegt aus dem Glas zu Summsi) */
function hummelkindSvg(px) {
  return '<svg viewBox="0 0 60 60" width="' + px + '" height="' + px + '" aria-hidden="true">' +
    '<ellipse cx="20" cy="17" rx="11" ry="7" fill="#f0fbff" stroke="#6a9cc0" stroke-width="1.6" transform="rotate(-28 20 17)"/>' +
    '<ellipse cx="40" cy="17" rx="11" ry="7" fill="#f0fbff" stroke="#6a9cc0" stroke-width="1.6" transform="rotate(28 40 17)"/>' +
    '<circle cx="30" cy="34" r="18" fill="#ffcc1f" stroke="#a86400" stroke-width="2"/>' +
    '<path d="M13 40 q17 7 34 0" fill="none" stroke="#4a2a0c" stroke-width="5" stroke-linecap="round"/>' +
    '<circle cx="24" cy="30" r="3" fill="#2a1a08"/><circle cx="36" cy="30" r="3" fill="#2a1a08"/>' +
    '<path d="M25 35 q5 5 10 0" fill="none" stroke="#3a2208" stroke-width="2.2" stroke-linecap="round"/></svg>';
}

/* ───────── 3D-Naschereien aus Blender (nw-steine.js) – fehlen sie, wird selbst gemalt ───────── */
var steinBild = null;
function steinName(art, f) {
  if (art === 'teil' || art === 'waag' || art === 'senk' || art === 'knall') return art + '_' + f;
  if (art === 'kandis') return 'kandis_' + Math.max(1, Math.min(3, f));
  if (art === 'lolli' || art === 'paeck' || art === 'karamell' || art === 'tuete' || art === 'glas') return art + '_0';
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
    case 'glas': maleGlas(c, cx, cy, s); break;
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
function vorratLeeren() { vorrat = {}; bossVar = {}; symbolCache = {}; }
/* 19.12.: Handys werfen gemalte Bilder manchmal weg (App im Hintergrund, Grafik-Speicher knapp) – das Bild ist dann noch da,
   aber leer. So verschwanden die Naschereien. Geprüft wird ein kleines Stück aus der Mitte: alles durchsichtig = verloren. */
var probe = null;
function leer(cv) {
  if (!cv || !cv.width || !cv.height) return false;
  try {
    if (!probe) { var pc = leinwand(4, 4); probe = pc.getContext('2d', { willReadFrequently: true }); }
    var g = Math.max(4, Math.round(Math.min(cv.width, cv.height) * 0.2));
    probe.clearRect(0, 0, 4, 4);
    probe.drawImage(cv, (cv.width - g) / 2, (cv.height - g) / 2, g, g, 0, 0, 4, 4);
    var d = probe.getImageData(0, 0, 4, 4).data;
    for (var k = 3; k < d.length; k += 4) if (d[k]) return false;
    return true;
  } catch (e) { return false; }
}
function vorratLeer() {
  var n = 0;
  for (var k in vorrat) { if (k.indexOf('teil:') !== 0) continue; if (leer(vorrat[k])) return true; if (++n >= 3) break; }
  return false;
}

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
    /* staunen: kleiner runder Mund („Oh!“) – bei großen Kombis */
    : stimmung === 'staunen' ? '<ellipse cx="58" cy="69" rx="5.5" ry="7" fill="#7a2a1a" stroke="#3a2208" stroke-width="2.6"/>'
    /* sorge: Wellen-Mund und ein Schweißtropfen – wenn nur noch wenige Züge da sind */
    : stimmung === 'sorge' ? '<path d="M47 69 q5.5 -5 11 0 q5.5 5 11 0" fill="none" stroke="#3a2208" stroke-width="3" stroke-linecap="round"/><path d="M93 44 q6 9 0 12.5 q-6 -3.5 0 -12.5 z" fill="#aee3ff" stroke="#4a8fc0" stroke-width="1.6"/>'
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
  vorratLeeren: vorratLeeren, vorratLeer: vorratLeer, leer: leer, symbolUrl: symbolUrl, sirupUrl: sirupUrl, summsiSvg: summsiSvg, hummelkindSvg: hummelkindSvg, leinwand: leinwand, rundeck: rundeck, stern4: stern4, pfadForm: pfadForm,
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
/* feiner Goldrand (Umbau 17.12., Teil 2): Rahmen als Verlauf, innen dunkles Pflaumen-Glas */
var GOLDVERLAUF = 'linear-gradient(180deg,#fff1c4,#e9c27a 30%,#b9843a 70%,#6e4a1c)';
var GOLDMUENZE = 'conic-gradient(from 200deg,#7c5222,#fff1c4 18%,#d9a85a 34%,#7c5222 52%,#ffe7a6 70%,#b9843a 86%,#7c5222)';
var GOLDRAND = 'border:2px solid transparent;background:linear-gradient(180deg,rgba(74,34,112,.9),rgba(30,10,54,.92)) padding-box,' + GOLDVERLAUF + ' border-box;color:#fff;' +
  '-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)';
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
/* Umbau 17.12. (sein Wunsch „drumherum ist nix los“): gibt es das 3D-Bild der Welt, steht die Welt klar und hell um das Feld.
   Nur auf den Seiten vor und nach dem Level wird sie weich, damit die Karten darauf gut lesbar bleiben. */
'.nw-wurzel.nw-mitbild[data-ort=spiel] .nw-hg canvas{filter:none;opacity:1;transform:none}' +
'.nw-wurzel.nw-mitbild[data-ort=info] .nw-hg canvas,.nw-wurzel.nw-mitbild[data-ort=ende] .nw-hg canvas{filter:blur(3px) brightness(.62) saturate(1.15);opacity:1;transform:scale(1.03)}' +
'.nw-wurzel.nw-mitbild[data-ort=spiel] .nw-hg::before{opacity:0}' +
'.nw-wurzel.nw-mitbild[data-ort=spiel] .nw-hg::after{background:linear-gradient(rgba(10,2,24,.38),rgba(10,2,24,0) 16%,rgba(10,2,24,0) 80%,rgba(10,2,24,.32))}' +
'.nw-wahrz{position:absolute;z-index:0;pointer-events:none;-webkit-user-select:none;user-select:none;filter:drop-shadow(0 6px 10px rgba(20,10,40,.28));transform-origin:50% 92%}' +
/* Wahrzeichen feiert mit: kurz wippen bei großen Kombis, hüpfen und leuchten beim Sieg (nur dann – sonst steht es still) */
'.nw-wahrz.nw-wipp{animation:nwWzWipp .55s cubic-bezier(.3,1.7,.5,1)}' +
'.nw-wahrz.nw-jubel{animation:nwWzJubel 1s cubic-bezier(.3,1.5,.5,1) 3}' +
'@keyframes nwWzWipp{40%{transform:scale(1.05,.95)}70%{transform:scale(.98,1.03)}}' +
'@keyframes nwWzJubel{0%{transform:none}30%{transform:translateY(-7%) scale(1.04);filter:drop-shadow(0 0 14px rgba(255,220,120,.95)) brightness(1.18)}55%{transform:scale(1.07,.93)}75%{transform:translateY(-2%)}100%{transform:none}}' +
/* die ganze Welt leuchtet beim Sieg einmal warm auf */
'.nw-wurzel.nw-weltglanz .nw-hg canvas{animation:nwWeltGlanz 1.8s ease-out}' +
'@keyframes nwWeltGlanz{25%{filter:brightness(1.25) saturate(1.2)}}' +
/* Summsi am Feldrand: steht still; hüpft nur kurz (nw-hops) – beim Sieg mehrmals (nw-feier) */
'.nw-su-rand{position:absolute;z-index:3;padding:0;margin:0;border:0;background:none;line-height:0;cursor:pointer;transform-origin:50% 95%;filter:drop-shadow(0 4px 5px rgba(20,8,40,.4));-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
'.nw-su-rand svg{width:100%;height:100%}' +
/* Hummelkind fliegt aus dem Honigglas zu Summsi */
'.nw-hkind{position:absolute;z-index:6;pointer-events:none;line-height:0;font-style:normal;filter:drop-shadow(0 3px 4px rgba(0,0,0,.35))}' +
'.nw-hkind svg{width:100%;height:100%}' +
'.nw-su-rand.nw-hops{animation:nwSuHops .9s cubic-bezier(.3,1.6,.5,1)}' +
'.nw-su-rand.nw-feier{animation:nwSuHops .8s cubic-bezier(.3,1.6,.5,1) 5}' +
'@keyframes nwSuHops{0%{transform:none}25%{transform:translateY(-26%) scale(1.06,.95) rotate(-6deg)}45%{transform:scale(1.12,.86)}65%{transform:translateY(-9%) rotate(4deg)}100%{transform:none}}' +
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
/* Kartenbild aus Blender (Umbau 17.12., Teil 2): der Pfad ist immer 560 px breit – am Handy schneidet der Rand etwas ab,
   die Knöpfe liegen aber alle im sichtbaren Teil (Ausschlag nur 22 %). Am PC steht daneben dasselbe Bild weich verwischt. */
'.nw-pfad{width:560px;max-width:none;margin:0 0 0 calc(50% - 280px);z-index:2}' +
'.nw-kb{position:absolute;left:0;top:0;width:100%;height:100%;background-size:100% 100%;background-repeat:no-repeat;pointer-events:none;' +
  '-webkit-mask-image:linear-gradient(transparent,#000 46px,#000 calc(100% - 56px),transparent);mask-image:linear-gradient(transparent,#000 46px,#000 calc(100% - 56px),transparent)}' +
'.nw-kb-weit{display:none;position:absolute;inset:0;background-size:cover;background-position:50% 60%;pointer-events:none;filter:blur(16px) brightness(.78) saturate(1.15);transform:scale(1.12)}' +
'@media (min-width:600px){.nw-kb-weit{display:block}' +
  '.nw-kb{-webkit-mask-image:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent),linear-gradient(transparent,#000 46px,#000 calc(100% - 56px),transparent);-webkit-mask-composite:source-in;' +
  'mask-image:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent),linear-gradient(transparent,#000 46px,#000 calc(100% - 56px),transparent);mask-composite:intersect}}' +
'.nw-welt.nw-mitkarte::after{display:none}' +
'.nw-mitkarte>canvas.nw-welt-hg,.nw-mitkarte .nw-weg{display:none}' +
'.nw-mitkarte .nw-knoten .nw-ks{filter:drop-shadow(0 1px 1px rgba(0,0,0,.7)) drop-shadow(0 0 3px rgba(0,0,0,.45))}' +
/* Welt-Tor auf der Karte (Umbau 17.12.): Bild der Welt + Wahrzeichen, darunter das Namensschild */
'.nw-tor{position:relative;z-index:2;width:100%;max-width:560px;aspect-ratio:375/236;max-height:340px;margin:-18px auto -38px}' +
'.nw-tor-bild{position:absolute;inset:0;background-size:100% auto;background-position:50% 7%;background-repeat:no-repeat;' +
  '-webkit-mask-image:linear-gradient(#000 62%,transparent 98%);mask-image:linear-gradient(#000 62%,transparent 98%)}' +
'@media (min-width:561px){.nw-tor-bild{border-radius:0 0 30px 30px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent),linear-gradient(#000 62%,transparent 98%);-webkit-mask-composite:source-in;mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent),linear-gradient(#000 62%,transparent 98%);mask-composite:intersect}}' +
/* mit Kartenbild: das Tor-Bild blendet oben weich ein (die Welt davor läuft farblich hinein) */
'.nw-mitkarte .nw-tor-bild{-webkit-mask-image:linear-gradient(transparent,#000 18%,#000 62%,transparent 98%);mask-image:linear-gradient(transparent,#000 18%,#000 62%,transparent 98%)}' +
'@media (min-width:561px){.nw-mitkarte .nw-tor-bild{border-radius:0;-webkit-mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent),linear-gradient(transparent,#000 18%,#000 62%,transparent 98%);mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent),linear-gradient(transparent,#000 18%,#000 62%,transparent 98%)}}' +
'.nw-tor-wz{position:absolute;left:50%;bottom:17%;height:64%;transform:translateX(-50%);transform-origin:50% 92%;pointer-events:none;filter:drop-shadow(0 8px 10px rgba(10,0,30,.45))}' +
'.nw-tor-gold .nw-tor-wz{filter:drop-shadow(0 0 12px rgba(255,214,110,.95)) drop-shadow(0 8px 10px rgba(10,0,30,.45))}' +
'.nw-tor-krone{position:absolute;left:50%;top:6%;transform:translateX(-50%);font-size:34px;line-height:1;filter:drop-shadow(0 3px 4px rgba(0,0,0,.45))}' +
'.nw-tor-neu .nw-tor-wz{animation:nwWzJubel 1s cubic-bezier(.3,1.5,.5,1) 2}' +
'.nw-weltzu-wz{display:block;height:110px;margin:0 auto 8px;filter:brightness(0) drop-shadow(0 0 2px rgba(255,236,190,.7));opacity:.6}' +
/* Summsis Flug zum nächsten Level */
'.nw-summsi-karte.nw-fliegt{animation:none;z-index:6}' +
'.nw-knoten.nw-pop{animation:nwKnPop .6s cubic-bezier(.3,1.8,.5,1)}' +
'@keyframes nwKnPop{40%{transform:scale(1.28)}}' +
'.nw-toast{' + GLAS + '}' +
'.nw-zurueck.nw-kond-knopf-an{box-shadow:0 0 0 2px #ffd98a,0 0 16px 3px rgba(255,200,90,.7),0 6px 14px rgba(0,0,0,.4);animation:nwKondAn 1.6s ease-in-out infinite}' +
'@keyframes nwKondAn{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}' +

/* ═════ Umbau 17.12., Teil 2 (sein Wunsch „richtig richtig hübsch“): die Anzeige im Level wie ein Konfekt-Tablett –
   alles mit feinem Goldrand, die Züge als runde Gold-Münze, die Punkte-Leiste als Zuckerstange ═════ */
'.nw-brett-schatten{position:absolute;pointer-events:none;z-index:0}' +
'.nw-feld canvas.nw-brett-cv{position:relative;z-index:1}' +
'.nw-kopf{align-items:center;gap:8px}' +
'.nw-karte-k,.nw-ziele,.nw-leiste-punkte>b,.nw-hilf{' + GOLDRAND + ';box-shadow:0 6px 16px rgba(6,0,16,.45),inset 0 1px 0 rgba(255,255,255,.22),inset 0 -3px 0 rgba(0,0,0,.22)}' +
'.nw-karte-k{width:48px;height:56px;border-radius:17px;font-size:21px;color:' + GOLD + '}' +
'.nw-ziele{min-height:64px;border-radius:20px;padding:4px 8px;' +
  'background:radial-gradient(120% 90% at 50% 0%,rgba(255,255,255,.12),rgba(255,255,255,0) 60%) padding-box,linear-gradient(180deg,rgba(74,34,112,.9),rgba(30,10,54,.92)) padding-box,' + GOLDVERLAUF + ' border-box}' +
'.nw-ziel{padding:0 2px}' +
'.nw-ziel::before{content:"";position:absolute;left:50%;top:1px;width:42px;height:42px;margin-left:-21px;border-radius:50%;background:radial-gradient(circle,rgba(255,236,190,.2),rgba(255,236,190,0) 70%);pointer-events:none}' +
'.nw-ziel b{position:relative;margin-top:-1px;padding:1px 8px 2px;border-radius:9px;background:rgba(0,0,0,.32);font-size:16px;box-shadow:inset 0 1px 2px rgba(0,0,0,.4)}' +
'.nw-ziel.nw-ok b{background:rgba(40,170,80,.35)}' +
/* Züge: runde Münze mit Goldrand, Farbe der Welt im Inneren */
'.nw-zuege{width:72px;height:72px;min-width:0;padding:0;border-radius:50%;border:3px solid transparent;' +
  'background:radial-gradient(circle at 50% 26%,rgba(255,255,255,.35),rgba(255,255,255,0) 38%) padding-box,' +
  'radial-gradient(circle at 50% 40%,#8a45c4,#4a1878 58%,#230a3e) padding-box,' + GOLDMUENZE + ' border-box;' +
  'background:radial-gradient(circle at 50% 26%,rgba(255,255,255,.35),rgba(255,255,255,0) 38%) padding-box,' +
  'radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--wa) 45%,#8a45c4),color-mix(in srgb,var(--wb) 30%,#4a1878) 58%,#230a3e) padding-box,' + GOLDMUENZE + ' border-box;' +
  'box-shadow:0 6px 16px rgba(6,0,16,.5),0 0 0 2px rgba(40,14,4,.55),inset 0 -5px 8px rgba(0,0,0,.35),inset 0 3px 3px rgba(255,255,255,.25);margin:-4px 0 -8px}' +
'.nw-zuege small{font-size:9.5px;letter-spacing:.16em;color:rgba(255,236,190,.9);margin-top:2px}' +
'.nw-zuege b{font-size:32px;color:#fff;text-shadow:0 2px 0 rgba(30,6,50,.7),0 0 12px rgba(255,220,140,.35)}' +
'.nw-zuege.nw-knapp{background:radial-gradient(circle at 50% 26%,rgba(255,255,255,.35),rgba(255,255,255,0) 38%) padding-box,radial-gradient(circle at 50% 40%,#e2405f,#8a1434 58%,#45061a) padding-box,' + GOLDMUENZE + ' border-box}' +
'.nw-zuege.nw-knapp b{color:#fff;animation:none}' +
'.nw-zuege.nw-knapp{animation:nwMuenzPuls .6s ease-in-out infinite alternate}' +
'@keyframes nwMuenzPuls{to{transform:scale(1.07)}}' +
/* Punkte-Leiste: Zuckerstange in einer Goldfassung, Sterne als kleine Gold-Plaketten */
'.nw-leiste-punkte{height:30px;margin-top:6px}' +
'.nw-lp{height:16px;border-radius:10px;border:2px solid transparent;background:linear-gradient(rgba(10,2,22,.7),rgba(30,10,50,.6)) padding-box,' + GOLDVERLAUF + ' border-box;box-shadow:0 3px 8px rgba(0,0,0,.4),inset 0 2px 4px rgba(0,0,0,.5)}' +
'.nw-leiste-punkte i{border-radius:8px;background:repeating-linear-gradient(-45deg,rgba(255,255,255,.34) 0 5px,rgba(255,255,255,0) 5px 11px),linear-gradient(#fff3a8,#ffc23a 45%,#f08a14);' +
  'box-shadow:0 0 10px rgba(255,196,80,.7),inset 0 2px 0 rgba(255,255,255,.65),inset 0 -2px 0 rgba(150,60,0,.35)}' +
'.nw-leiste-punkte span{width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:15px;' +
  'background:radial-gradient(circle at 50% 35%,#5a2a80,#2a0c46);box-shadow:0 0 0 2px #b9843a,0 2px 5px rgba(0,0,0,.5)}' +
'.nw-leiste-punkte span.nw-an{background:radial-gradient(circle at 50% 35%,#fff6c8,#ffc94a 60%,#d98a10);box-shadow:0 0 0 2px #fff1c4,0 0 12px 2px rgba(255,200,80,.85)}' +
'.nw-wurzel .nw-leiste-punkte span .nw-sym-em{width:18px!important;height:18px!important;margin:0;vertical-align:0}' +
'.nw-leiste-punkte>b{min-width:66px;height:30px;line-height:24px;border-radius:15px;font-size:17px}' +
/* Hilfen unten: Goldrand, Symbol auf einem leuchtenden runden Teller */
'.nw-hilf{width:76px;height:68px;border-radius:20px}' +
'.nw-hilf::before{content:"";position:absolute;left:50%;top:5px;width:44px;height:44px;margin-left:-22px;border-radius:50%;background:radial-gradient(circle,rgba(255,226,170,.28),rgba(255,226,170,0) 70%);pointer-events:none}' +
'.nw-hilf.nw-aktiv{background:linear-gradient(#ffe9a6,#f0b23e) padding-box,linear-gradient(#fff,#fff1c4) border-box}' +
'.nw-quer .nw-zuege{width:auto;height:auto;min-height:64px;border-radius:20px;margin:0}' +
'.nw-quer .nw-karte-k{height:auto;align-self:stretch}' +
'@media (max-width:380px){.nw-zuege{width:64px;height:64px}.nw-zuege b{font-size:28px}.nw-hilf{width:68px;height:62px}.nw-karte-k{width:42px}}' +
'@media (prefers-reduced-motion:reduce){.nw-zuege.nw-knapp{animation:none}}' +
/* Schatulle: ein Fenster mit Goldrahmen statt loser Karten (Seite vor dem Level, Sieg, Niederlage) */
'.nw-schatulle{position:relative;isolation:isolate;margin-top:34px;padding:40px 14px 14px;border-radius:26px;border:3px solid transparent;text-align:center;color:#fff;' +
  'background:radial-gradient(110% 55% at 50% 0%,rgba(255,214,150,.18),rgba(255,214,150,0) 62%) padding-box,linear-gradient(180deg,#4b2379,#2b0f4c 55%,#1c0834) padding-box,' + GOLDVERLAUF + ' border-box;' +
  'box-shadow:0 18px 40px rgba(6,0,16,.55),0 0 0 2px rgba(40,14,4,.5),inset 0 2px 0 rgba(255,255,255,.18)}' +
'.nw-schatulle::before{content:"";position:absolute;inset:5px;border-radius:21px;border:1px solid rgba(255,217,138,.26);pointer-events:none}' +
'.nw-schatulle h3{margin:0 0 8px;font-family:' + TITEL + ';font-weight:400;font-size:19px;color:' + GOLD + ';text-shadow:0 1px 6px rgba(0,0,0,.35)}' +
'.nw-trenn{height:2px;margin:12px 8px 10px;background:linear-gradient(90deg,rgba(255,217,138,0),rgba(255,217,138,.6),rgba(255,217,138,0))}' +
'.nw-schatulle .nw-zielgross>div{flex:1 1 92px;max-width:150px;border-radius:20px;background:radial-gradient(circle at 50% 30%,rgba(255,255,255,.13),rgba(255,255,255,.03) 70%);' +
  'box-shadow:inset 0 3px 8px rgba(0,0,0,.45),inset 0 -1px 0 rgba(255,255,255,.12),0 0 0 1px rgba(255,217,138,.24)}' +
'.nw-schatulle .nw-tipp-box{padding:8px 10px;border-radius:16px;background:rgba(255,255,255,.06);text-align:left;margin-top:10px}' +
'.nw-schatulle .nw-tipp-box p{margin:0;font-size:14.5px;line-height:1.35;color:rgba(255,255,255,.9)}' +
'.nw-schatulle .nw-hilfe-box{margin-top:10px;text-align:left}' +
'.nw-schatulle .nw-boost{border-radius:18px;box-shadow:inset 0 3px 8px rgba(0,0,0,.4),0 0 0 1px rgba(255,217,138,.24)}' +
/* Banderole: Mittelteil vorn, zwei Enden mit Kerbe dahinter */
'.nw-band{position:absolute;left:50%;top:-31px;transform:translateX(-50%);z-index:2;display:flex;max-width:calc(100% + 16px);--b1:#ff9acb;--b2:#e2408c;--b3:#b0206a;--bs:#6e0f42;--bt1:#c22d78;--bt2:#7e1248;--bk:#7a0f4c}' +
'.nw-band>b{position:relative;display:block;height:56px;line-height:56px;padding:0 28px;border-radius:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' +
  'font-size:min(29px,7.6vw);color:#fff;-webkit-text-stroke:5px var(--bk);paint-order:stroke fill;text-shadow:0 3px 0 var(--bs);' +
  'background:linear-gradient(var(--b1),var(--b2) 55%,var(--b3));box-shadow:0 5px 0 var(--bs),0 10px 18px rgba(0,0,0,.4),inset 0 2px 0 rgba(255,255,255,.5),inset 0 -3px 0 rgba(0,0,0,.18)}' +
'.nw-band>i{position:absolute;top:14px;width:42px;height:46px;background:linear-gradient(var(--bt1),var(--bt2));filter:drop-shadow(0 4px 4px rgba(0,0,0,.35))}' +
'.nw-band-l{left:-24px;clip-path:polygon(0 0,100% 0,100% 100%,0 100%,34% 50%)}' +
'.nw-band-r{right:-24px;clip-path:polygon(0 0,100% 0,66% 50%,100% 100%,0 100%)}' +
'.nw-band-gold{--b1:#fff5c0;--b2:#ffc94a;--b3:#e08a14;--bs:#7a4300;--bt1:#e09a24;--bt2:#94560a;--bk:#6b2c00}' +
'.nw-band-gold>b{color:#fffaf0}' +
'.nw-band-blau{--b1:#a6d6ff;--b2:#4f92e8;--b3:#2c5db2;--bs:#14336e;--bt1:#3c70c4;--bt2:#1d417e;--bk:#173a78}' +
'.nw-schatz-sterne{display:flex;justify-content:center;align-items:flex-end;gap:4px;margin:2px 0 4px}' +
'.nw-schatz-sterne span{font-size:38px;line-height:1;filter:grayscale(1) brightness(.75);opacity:.42}' +
'.nw-schatz-sterne span:nth-child(2){font-size:48px;transform:translateY(-6px)}' +
'.nw-schatz-sterne span.nw-an{filter:drop-shadow(0 0 10px rgba(255,210,80,.85));opacity:1}' +
'.nw-wurzel .nw-schatz-sterne .nw-sym-em{width:1.1em!important;height:1.1em!important}' +
'.nw-schatz-meta{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px 8px;font-size:15px;font-weight:800;color:' + LEISE + '}' +
'.nw-schatz-meta .nw-chip{margin:0}' +
/* Sieg: Lichtstrahlen hinter Summsi – drehen einmal kurz ein und stehen dann still */
'.nw-strahlen{position:absolute;left:50%;top:-30px;width:340px;height:340px;margin-left:-170px;z-index:-1;pointer-events:none;' +
  'background:repeating-conic-gradient(from 0deg,rgba(255,226,140,.26) 0deg 7deg,rgba(255,226,140,0) 7deg 20deg);' +
  '-webkit-mask:radial-gradient(circle,#000 0,#000 16%,transparent 62%);mask:radial-gradient(circle,#000 0,#000 16%,transparent 62%);animation:nwStrahlEin 2.6s cubic-bezier(.2,.8,.3,1) both}' +
'@keyframes nwStrahlEin{from{opacity:0;transform:scale(.5) rotate(-50deg)}to{opacity:1;transform:none}}' +
'.nw-sieg .nw-sterne-gross span.nw-an{animation:nwSternFlug .7s cubic-bezier(.2,1.6,.4,1) both}' +
'@keyframes nwSternFlug{0%{transform:translateY(-120px) scale(2.2) rotate(-40deg);opacity:0}60%{opacity:1}100%{transform:none}}' +
'.nw-sieg .nw-zahlen b{color:' + GOLD + '}' +
/* wofür es die Sterne gab / was zum nächsten fehlt (20.12.) – Teile brechen nur als Ganzes um */
'.nw-sternweg{font-size:15px;font-weight:800;line-height:1.3;color:rgba(255,244,230,.88);text-align:center}.nw-sternweg b{color:' + GOLD + '}.nw-sternweg span,.nw-sternweg b{display:inline-block}' +
/* Ende-Seiten: oben immer Platz für die Banderole (war auf kleinen Handys und quer abgeschnitten), quer alles nebeneinander */
'.nw-ende-seite .nw-spalte{padding-top:26px}' +
'.nw-quer .nw-ende-seite .nw-spalte{max-width:740px;gap:4px}.nw-quer .nw-ende:not(.nw-sieg)>.nw-band+*{display:none!important}' +
'.nw-quer .nw-ende-seite .nw-fuss{flex-direction:row;align-items:stretch;padding:6px 0 calc(6px + env(safe-area-inset-bottom))}.nw-quer .nw-ende-seite .nw-fuss>*{flex:1 1 0;min-width:0;margin:0}.nw-quer .nw-ende-seite .nw-fuss .nw-riesig{font-size:20px;min-height:52px;padding-top:8px;padding-bottom:10px}' +
'.nw-quer .nw-sieg{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);column-gap:16px;align-items:center;justify-items:center}.nw-quer .nw-sieg>*{grid-column:2}.nw-quer .nw-sieg>.nw-band,.nw-quer .nw-sieg>.nw-strahlen{grid-column:auto}' +
'.nw-quer .nw-sieg>:nth-child(3){grid-area:1/1}.nw-quer .nw-sieg>:nth-child(4){grid-area:2/1}.nw-quer .nw-sieg>:nth-child(5){grid-area:3/1}.nw-quer .nw-sieg>.nw-zahlen{grid-row:1}.nw-quer .nw-sieg>.nw-sternweg{grid-row:2}.nw-quer .nw-sieg>.nw-belohnung{grid-row:3}' +
'.nw-sieg .nw-sterne-gross span.nw-an,.nw-schatz-sterne span.nw-an{filter:brightness(1.2) saturate(1.4) drop-shadow(0 0 12px rgba(255,210,80,.95))}' +
'.nw-ende.nw-schatulle{gap:6px}' +
'@media (max-height:760px){.nw-schatulle{margin-top:28px;padding:34px 12px 11px}.nw-band>b{height:48px;line-height:48px;font-size:min(25px,7vw)}.nw-band{top:-26px}.nw-band>i{top:11px;height:40px}' +
  '.nw-schatz-sterne span{font-size:30px}.nw-schatz-sterne span:nth-child(2){font-size:38px}.nw-trenn{margin:8px 8px 7px}}' +
/* kleine Handys (z. B. 360×640): alles in der Schatulle enger, damit es ohne Scrollen passt */
'@media (max-height:700px){.nw-schatulle{margin-top:24px;padding:28px 10px 9px}.nw-band>b{height:44px;line-height:44px;font-size:min(23px,6.6vw)}.nw-band{top:-24px}.nw-band>i{top:10px;height:36px;width:36px}' +
  '.nw-schatz-sterne{margin:0 0 2px}.nw-schatz-sterne span{font-size:24px}.nw-schatz-sterne span:nth-child(2){font-size:30px;transform:translateY(-4px)}' +
  '.nw-schatz-meta{font-size:13.5px;gap:4px 6px}.nw-schatz-meta .nw-chip{padding:2px 8px;font-size:12.5px}' +
  '.nw-trenn{margin:6px 8px 5px}.nw-schatulle h3{font-size:17px;margin-bottom:5px}' +
  '.nw-schatulle .nw-zielgross>div{padding:5px 6px;gap:1px}.nw-schatulle .nw-zielgross img,.nw-schatulle .nw-zielgross .nw-zs{width:38px;height:38px}.nw-schatulle .nw-zielgross b{font-size:22px}.nw-schatulle .nw-zielgross small{font-size:12px}' +
  '.nw-schatulle .nw-zuegegross{margin-top:4px}.nw-schatulle .nw-zuegegross b{font-size:24px}' +
  '.nw-schatulle .nw-boost{padding:5px 4px 4px}.nw-schatulle .nw-boost small{font-size:11.5px}' +
  '.nw-seitenkopf{min-height:40px}.nw-zurueck{height:38px}' +
  '.nw-schatulle .nw-zielgross>.nw-zg-boss img{width:74px!important;height:74px!important;margin:-6px 0 -4px}' +
  '.nw-schatulle:has(.nw-tipp-box) .nw-zg-boss small{display:none}' +   /* steht im Tipp darunter ohnehin */
  '.nw-schatulle .nw-tipp-box,.nw-schatulle .nw-hilfe-box{margin-top:6px;padding:6px 8px;gap:8px}.nw-schatulle .nw-tipp-box svg,.nw-schatulle .nw-hilfe-box svg{width:38px;height:38px}' +
  '.nw-schatulle .nw-tipp-box p,.nw-schatulle .nw-hilfe-box span{font-size:13px;line-height:1.28}}' +
'@media (prefers-reduced-motion:reduce){.nw-strahlen,.nw-sieg .nw-sterne-gross span.nw-an{animation:none}}' +
/* Start-Banderole im Level: fliegt von links herein, zeigt Level und Ziele, fliegt rechts hinaus */
'.nw-startband{position:absolute;left:0;right:0;top:40%;z-index:6;pointer-events:none;display:flex;flex-direction:column;align-items:center;transform:translateY(-50%);animation:nwSbRein .5s cubic-bezier(.2,1.25,.4,1) both}' +
'.nw-startband::before{content:"";position:absolute;left:0;right:0;top:22px;bottom:-8px;z-index:-1;background:linear-gradient(90deg,rgba(20,6,40,0),rgba(20,6,40,.88) 14%,rgba(20,6,40,.88) 86%,rgba(20,6,40,0));' +
  '-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);' +
  'box-shadow:0 -1px 0 rgba(255,217,138,.35),0 1px 0 rgba(255,217,138,.35)}' +
'.nw-startband .nw-band{position:relative;left:auto;top:auto;transform:none}' +
'.nw-startziele{display:flex;justify-content:center;gap:16px;padding:10px 16px 4px}' +
'.nw-startziele span{display:flex;flex-direction:column;align-items:center;gap:2px}' +
'.nw-startziele img,.nw-startziele .nw-zs{width:48px;height:48px;filter:drop-shadow(0 3px 5px rgba(0,0,0,.5))}' +
'.nw-startziele .nw-zs{font-family:' + EMO + ';font-size:34px;line-height:48px;text-align:center}' +
'.nw-startziele b{font-family:' + TITEL + ';font-weight:400;font-size:21px;line-height:1;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.45)}' +
'.nw-startband.nw-weg{animation:nwSbRaus .45s cubic-bezier(.5,0,.8,.4) both}' +
'@keyframes nwSbRein{from{transform:translate(-115%,-50%);opacity:0}to{transform:translate(0,-50%);opacity:1}}' +
'@keyframes nwSbRaus{from{transform:translate(0,-50%);opacity:1}to{transform:translate(115%,-50%);opacity:0}}' +
'@media (prefers-reduced-motion:reduce){.nw-startband,.nw-startband.nw-weg{animation:none}}' +
'.nw-band-lang>b{font-size:min(22px,5.8vw);padding:0 22px}' +
/* ═════ Teil 2, zweite Runde (17.12. abends): die Fenster von unten (Pause, Einstellungen, Naschladen, So geht's,
   Zahlen, Truhe) als Gold-Schatulle mit Banderole – gleiche Familie wie vor und nach dem Level ═════ */
'.nw-schleier{background:rgba(8,2,18,.66)}' +
'.nw-blatt{overflow:visible;max-height:calc(92% - 34px);padding:0;gap:0;border:3px solid transparent;border-bottom:0;border-radius:28px 28px 0 0;' +
  'background:radial-gradient(110% 38% at 50% 0%,rgba(255,214,150,.17),rgba(255,214,150,0) 62%) padding-box,linear-gradient(180deg,#4b2379,#2b0f4c 45%,#1c0834) padding-box,' + GOLDVERLAUF + ' border-box;' +
  'box-shadow:0 -12px 40px rgba(6,0,16,.6),inset 0 2px 0 rgba(255,255,255,.18)}' +
'.nw-blatt::before{content:"";position:absolute;inset:5px 5px 0;border-radius:23px 23px 0 0;border:1px solid rgba(255,217,138,.22);border-bottom:0;pointer-events:none}' +
'.nw-mitte .nw-blatt{border-bottom:3px solid transparent;border-radius:28px;margin:46px 12px 12px}' +
'.nw-mitte .nw-blatt::before{inset:5px;border-radius:23px;border-bottom:1px solid rgba(255,217,138,.22)}' +
'.nw-blatt.nw-mitband{padding-top:28px}' +
'.nw-blatt-innen{position:relative;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:10px;padding:16px 14px calc(16px + env(safe-area-inset-bottom))}' +
'.nw-mitband>.nw-blatt-innen{padding-top:10px}' +
'.nw-mitte .nw-blatt-innen{padding-bottom:16px}' +
'.nw-blatt-innen p{color:rgba(255,248,238,.94)}' +
'.nw-blatt-innen h3{margin:6px 0 0;font-family:' + TITEL + ';font-weight:400;font-size:20px;color:' + GOLD + ';text-align:center;display:flex;align-items:center;gap:10px}' +
'.nw-blatt-innen h3::before,.nw-blatt-innen h3::after{content:"";flex:1;height:2px;background:linear-gradient(90deg,rgba(255,217,138,0),rgba(255,217,138,.55))}' +
'.nw-blatt-innen h3::after{background:linear-gradient(90deg,rgba(255,217,138,.55),rgba(255,217,138,0))}' +
'.nw-mitte-text{text-align:center}' +
'.nw-leise-text{font-size:13.5px!important;color:rgba(255,240,225,.72)!important}' +
'.nw-tipp-zeile{padding:9px 12px;border-radius:16px;background:rgba(255,255,255,.06);box-shadow:0 0 0 1px rgba(255,217,138,.2)}' +
/* Zeilen: erhabene Glas-Kacheln mit feinem Goldschimmer, links das 3D-Symbol, rechts Pfeil oder Schalter */
'.nw-menue-liste{gap:10px}' +
'.nw-zeile{position:relative;min-height:62px;padding:8px 14px 8px 10px;gap:12px;border-radius:18px;font-size:17.5px;color:#fff;' +
  'background:linear-gradient(180deg,rgba(255,255,255,.12),rgba(255,255,255,.04));' +
  'box-shadow:0 0 0 1px rgba(255,217,138,.3),0 4px 10px rgba(6,0,16,.3),inset 0 1px 0 rgba(255,255,255,.18)}' +
'.nw-zeile>div{flex:1;min-width:0}' +
'.nw-zeile small{font-size:13.5px;font-weight:800;color:rgba(255,244,230,.84);margin-top:1px;line-height:1.3}' +
'.nw-zeile-sym{flex:none;width:50px;height:50px;display:flex;align-items:center;justify-content:center;border-radius:50%;background:radial-gradient(circle,rgba(255,226,170,.24),rgba(255,226,170,0) 68%)}' +
'.nw-wurzel .nw-zeile-sym .nw-sym-em{width:46px!important;height:46px!important;margin:0;filter:drop-shadow(0 3px 4px rgba(0,0,0,.45))}' +
'.nw-zeile-sym img:not(.nw-sym-em){filter:drop-shadow(0 3px 4px rgba(0,0,0,.45))}' +
'.nw-zeile-sym .nw-emo{font-size:30px;width:auto}' +
'.nw-zeile.nw-aus .nw-zeile-sym{filter:grayscale(1) brightness(.85);opacity:.55}' +
'.nw-zeile.nw-aus>div{color:rgba(255,255,255,.78)}' +
'.nw-pfeil{flex:none;font-family:' + TITEL + ';font-size:30px;line-height:1;color:' + GOLD + ';opacity:.75;margin:-4px 2px 0 0}' +
'.nw-zeile-haupt{min-height:66px;background:linear-gradient(180deg,rgba(255,226,150,.3),rgba(255,190,80,.1));' +
  'box-shadow:0 0 0 2px rgba(255,217,138,.8),0 0 18px rgba(255,200,90,.28),0 4px 10px rgba(6,0,16,.3),inset 0 1px 0 rgba(255,255,255,.32)}' +
'.nw-zeile-haupt>div{font-family:' + TITEL + ';font-weight:400;font-size:22px;color:#fff6dc;letter-spacing:.2px}' +
'.nw-zeile-haupt .nw-pfeil{opacity:1}' +
'.nw-zeile-leise{box-shadow:0 0 0 1px rgba(255,255,255,.16),0 4px 10px rgba(6,0,16,.25),inset 0 1px 0 rgba(255,255,255,.12)}' +
/* Schalter: grün mit Knopf rechts = an, dunkel mit Knopf links = aus */
'.nw-schalter{flex:none;position:relative;width:58px;height:32px;border-radius:16px;background:linear-gradient(#24103a,#3a1e56);box-shadow:inset 0 2px 5px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.16);transition:background .2s}' +
'.nw-schalter i{position:absolute;left:3px;top:3px;width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 40% 30%,#fff,#d9d2e6);box-shadow:0 2px 4px rgba(0,0,0,.45);transition:transform .22s cubic-bezier(.3,1.4,.5,1)}' +
'.nw-schalter.nw-an{background:linear-gradient(#6ee88a,#1fa64a);box-shadow:inset 0 2px 4px rgba(0,60,20,.45),0 0 0 1px rgba(200,255,210,.55),0 0 12px rgba(80,230,120,.45)}' +
'.nw-schalter.nw-an i{transform:translateX(26px)}' +
/* Naschladen: Geldbeutel oben, Ware mit großem Bild, Preis als Gold-Knopf */
'.nw-geldbeutel{align-self:center;display:inline-flex;align-items:center;gap:7px;padding:6px 16px 6px 12px;border-radius:20px;font-weight:900;font-size:15.5px;' + GOLDRAND + ';box-shadow:0 4px 12px rgba(6,0,16,.4),inset 0 1px 0 rgba(255,255,255,.2)}' +
'.nw-geldbeutel b{font-family:' + TITEL + ';font-weight:400;font-size:21px;color:' + GOLD + '}' +
'.nw-wurzel .nw-geldbeutel .nw-sym-em{width:26px!important;height:26px!important;margin:0}' +
'.nw-ware{padding-right:8px}' +
'.nw-ware.nw-fokus{box-shadow:0 0 0 2px #ffd98a,0 0 18px rgba(255,200,80,.4),inset 0 1px 0 rgba(255,255,255,.2);background:linear-gradient(180deg,rgba(255,217,138,.2),rgba(255,217,138,.06))}' +
'.nw-preis{flex:none;min-width:84px}' +
'.nw-wurzel .nw-k.nw-gelb.nw-preis{font-family:' + TITEL + ';font-weight:400;font-size:19px;color:#4a2a05;text-shadow:0 1px 0 rgba(255,255,255,.55);border:1px solid #fff3c4;' +
  'background:linear-gradient(#ffeeb0,#f5c04a 45%,#d48a1c);box-shadow:0 3px 0 #8a5208,0 6px 12px rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.65)}' +
'.nw-wurzel .nw-k.nw-gelb.nw-preis:active{box-shadow:0 1px 0 #8a5208,0 3px 8px rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.65)}' +
'.nw-wurzel .nw-k.nw-grau.nw-preis{font-family:' + TITEL + ';font-weight:400;font-size:19px}' +
/* Meine Zahlen: Kacheln wie die Ziel-Felder in der Schatulle */
'.nw-blatt .nw-zahlen>div{border-radius:18px;background:radial-gradient(circle at 50% 30%,rgba(255,255,255,.13),rgba(255,255,255,.03) 70%);box-shadow:inset 0 3px 8px rgba(0,0,0,.4),0 0 0 1px rgba(255,217,138,.26);text-align:center;padding:10px 6px}' +
'.nw-blatt .nw-zahlen{grid-template-columns:repeat(2,1fr)}' +
'@media (min-width:500px){.nw-blatt .nw-zahlen{grid-template-columns:repeat(4,1fr)}}' +
'.nw-blatt .nw-zahlen b{color:' + GOLD + ';font-size:26px}' +
'.nw-blatt .nw-zahlen small{color:rgba(255,244,230,.84);font-size:13px}' +
/* So geht's: Bilder etwas größer, Text heller */
'.nw-blatt .nw-erkl{grid-template-columns:64px 1fr;padding:6px 8px;border-radius:16px;background:rgba(255,255,255,.04)}' +
'.nw-blatt .nw-erkl img{width:64px;height:64px;filter:drop-shadow(0 3px 4px rgba(0,0,0,.4))}' +
'.nw-blatt .nw-erkl p{font-size:15px;line-height:1.38}' +
/* Truhe: großes 3D-Bild, das aufspringt */
'.nw-truhe-auf{display:flex;justify-content:center;margin:4px 0 2px;filter:drop-shadow(0 10px 18px rgba(0,0,0,.45)) drop-shadow(0 0 22px rgba(255,210,110,.45))}' +
'.nw-wurzel .nw-truhe-auf .nw-sym-em{width:120px!important;height:120px!important;margin:0}' +
'.nw-truhe-auf .nw-emo{font-size:90px}' +
/* kurze Meldung: so breit wie der Text (nicht nur die halbe Breite), mit feinem Goldrand */
'.nw-toast{width:max-content;max-width:min(92%,440px);padding:11px 18px;border-radius:18px;font-size:15.5px;line-height:1.35;' + GOLDRAND + ';box-shadow:0 10px 26px rgba(6,0,16,.55),inset 0 1px 0 rgba(255,255,255,.2)}' +
/* „5 Züge“-Angebot nach dem Verlieren: ein freundlicher Bonbon-Knopf statt eines dunklen Balkens */
'.nw-wurzel .nw-k.nw-angebot{color:#fff;text-shadow:0 2px 0 rgba(0,70,62,.6);border:1px solid rgba(210,255,248,.75);' +
  'background:linear-gradient(180deg,#7af0e0,#1fb8a6 50%,#0d7f72);box-shadow:0 4px 0 #075a51,0 8px 18px rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.6)}' +
/* Karte, zweite Runde: Kopf als mattes Glas (darunter Durchscrollendes nur weich verwischt, nie halb lesbar) */
/* Anzeige im Level, zweite Runde: Ziel-Bilder und Zahlen größer (am Handy waren sie nur 31 px), Beschriftungen lesbarer */
'.nw-ziel img,.nw-ziel .nw-zs{width:46px;height:46px;margin:-5px 0 -6px}' +
'.nw-ziel .nw-zs{font-size:32px;line-height:46px}' +
'.nw-ziel b{font-size:17.5px}' +
'@media (max-width:380px){.nw-ziel img,.nw-ziel .nw-zs{width:42px;height:42px;margin:-4px 0 -5px}.nw-ziel .nw-zs{font-size:29px;line-height:42px}.nw-ziel b{font-size:16.5px}}' +
'.nw-zuege small{font-size:10.5px}' +
'.nw-hilf small{font-size:12.5px}' +
'.nw-kartenkopf{background:none}' +
'.nw-kartenseite:has(.nw-mitkarte){background:#12061f}' +
'.nw-kartenkopf::before{content:"";position:absolute;left:0;right:0;top:0;bottom:-18px;z-index:-1;pointer-events:none;' +
  'background:linear-gradient(rgba(16,5,30,.8),rgba(16,5,30,.55) 68%,rgba(16,5,30,0));-webkit-backdrop-filter:blur(12px) saturate(1.2);backdrop-filter:blur(12px) saturate(1.2);' +
  '-webkit-mask-image:linear-gradient(#000 60%,transparent);mask-image:linear-gradient(#000 60%,transparent)}' +
/* der geschaffte Weg leuchtet warm (liegt über dem Kartenbild, unter den Knöpfen) */
'.nw-weg-licht{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:1;filter:blur(7px);mix-blend-mode:screen;opacity:.9}' +
/* Truhen auf der Karte frei stehend wie echte Schatzkisten, die fällige leuchtet golden */
'.nw-mitkarte .nw-truhe{background:radial-gradient(circle,rgba(255,226,170,.3),rgba(255,226,170,0) 66%);border:0;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none}' +
'.nw-wurzel .nw-mitkarte .nw-truhe .nw-sym-em{width:58px!important;height:58px!important;filter:drop-shadow(0 6px 5px rgba(20,0,30,.6))}' +
'.nw-mitkarte .nw-truhe.nw-bereit{background:radial-gradient(circle,rgba(255,236,150,.95),rgba(255,200,80,.4) 42%,rgba(255,200,80,0) 70%);box-shadow:none}' +
'.nw-mitkarte .nw-truhe.nw-offen{opacity:.62;filter:grayscale(.6)}' +
/* „Als Nächstes“: Vorgeschmack in den Farben der nächsten Welt, das Wahrzeichen als leuchtender Umriss */
'.nw-weltzu{position:relative;margin:4px 14px 22px;padding:16px 14px 16px;border-radius:22px;border:2px solid transparent;color:#fff;' +
  'background:radial-gradient(90% 70% at 50% 25%,color-mix(in srgb,var(--na,#ff6fb0) 42%,transparent),transparent 72%) padding-box,linear-gradient(180deg,#3a1860,#1c0834) padding-box,' + GOLDVERLAUF + ' border-box;' +
  'box-shadow:0 12px 30px rgba(6,0,16,.55),inset 0 1px 0 rgba(255,255,255,.18)}' +
'.nw-weltzu-wz{height:120px;filter:brightness(.12) drop-shadow(0 0 6px color-mix(in srgb,var(--na,#ff6fb0) 80%,#fff)) drop-shadow(0 0 16px var(--na,#ff6fb0));opacity:.95}' +
'.nw-weltzu-titel{display:block;font-family:' + TITEL + ';font-weight:400;font-size:21px;color:' + GOLD + ';text-shadow:0 2px 0 rgba(0,0,0,.35)}' +
'.nw-wurzel .nw-weltzu-titel .nw-sym-em{width:24px!important;height:24px!important;vertical-align:-3px}' +
'.nw-weltzu small{display:block;margin-top:4px;font-size:14.5px;font-weight:800;color:rgba(255,244,230,.86)}' +
'.nw-wurzel .nw-k.nw-angebot:active{box-shadow:0 1px 0 #075a51,0 4px 10px rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.6)}';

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
var SYM = { '⭐': 'stern', '🪙': 'muenze', '🔒': 'schloss', '🗺️': 'karte', '🏰': 'torte', '❓': 'frage', '🥄': 'loeffel', '🧹': 'besen',
  '🔄': 'tauschen', '🔁': 'neu', '👑': 'krone', '⚙️': 'zahnrad', '🎄': 'tanne', '🛍️': 'tasche', '🎁': 'truhe',
  /* seit Teil 2 (17.12.): eigene Symbole auch für die Zeilen in Pause und Einstellungen; „aus“ zeigt dasselbe Bild, nur blass */
  '🔊': 'ton', '🔇': 'ton', '🎵': 'musik', '🔕': 'musik', '📳': 'handy', '📴': 'handy', '📊': 'pokal', '♻️': 'neu' };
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
    case 'glas': return h('img', { src: B.symbolUrl('glas', 0, px), alt: 'Abejita en un tarro de miel' });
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
    case 'glas': return 'Libera a las abejitas';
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
  /* Schatten unter dem Brett: eigene, ruhende Ebene (einmal gemalt) – so wird er am Rand nicht abgeschnitten */
  var sch = h('canvas', { class: 'nw-brett-schatten', 'aria-hidden': 'true' }); feld.appendChild(sch);
  var cv = h('canvas', { class: 'nw-brett-cv', 'aria-label': 'Tablero' }); feld.appendChild(cv);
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
    var hBrett = H + 2 * RD + extra;
    z = Math.max(18, Math.floor(Math.min((r.width - 4) / (W + 2 * RD), (r.height - 4) / hBrett, 82)));
    /* hochkant mit Wahrzeichen (Tablet): über dem Feld etwas Platz lassen, damit die Welt nicht nur ein Streifen ist –
       das Feld wird dafür höchstens um ein Fünftel kleiner und rückt nach unten (am Handy ist ohnehin genug Platz) */
    cv.style.marginTop = '';
    var wbL = NT.weltBilder && NT.weltBilder[Wt.welt(L.nr).id];
    if (wbL && wbL.wz && !A.wurzel.classList.contains('nw-quer') && r.height > r.width * 0.9) {
      var will = Math.min(160, r.height * 0.18), frei = r.height - 8 - z * hBrett;
      if (frei < will) { var z2 = Math.floor((r.height - 8 - will) / hBrett); if (z2 >= z * 0.8) z = Math.max(18, z2); frei = r.height - 8 - z * hBrett; }
      var mt = Math.max(0, Math.min(frei, 2 * will - frei));
      /* Teil 2, zweite Runde: am Handy hochkant rückt das Feld nach unten (näher am Daumen) – oben steht die Welt mit
         ihrem Wahrzeichen größer, unten bleibt nur ein schmaler Rand statt einer leeren Lücke über den Hilfen */
      if (frei > will) mt = Math.max(mt, frei - 2 * Math.max(22, frei * 0.14));
      if (mt > 1) cv.style.marginTop = Math.round(mt) + 'px';
    }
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
    setzeWahrzeichen();
    setzeSummsi();
    weck();
  }
  /* Summsi sitzt am Feldrand und spielt mit (Umbau 17.12.): steht still, hüpft nur kurz bei schönen Zügen,
     schaut besorgt, wenn die Züge knapp werden, und zeigt einen Zug, wenn man sie antippt. */
  var suEl = h('button', { class: 'nw-su-rand', type: 'button', title: 'Zumbita – tócame y te enseño una buena jugada', 'aria-label': 'Zumbita te enseña una jugada' }), suStimmung = null, suUhr = 0;
  el.appendChild(suEl);
  function grundStimmung() { return S.ende === 'sieg' ? 'jubel' : S.ende === 'aus' ? 'traurig' : S.zuege <= 3 ? 'sorge' : ''; }
  function summsiStimmung(st) { if (st === suStimmung) return; suStimmung = st; suEl.innerHTML = B.summsiSvg(72, st); }
  function summsiHuepf(st, ms, immer) {
    summsiStimmung(st);
    suEl.classList.remove('nw-hops', 'nw-feier'); void suEl.offsetWidth; suEl.classList.add(immer ? 'nw-feier' : 'nw-hops');
    clearTimeout(suUhr);
    if (!immer) suUhr = setTimeout(function () { if (tot) return; suEl.classList.remove('nw-hops'); summsiStimmung(grundStimmung()); }, ms || 1000);
  }
  summsiStimmung(grundStimmung());
  suEl.addEventListener('click', function () {
    klang.entsperren();
    if (busy || S.ende || tot || pausiert || modus) return;
    hinweisZug = K.tipp(S); hinweisAb = performance.now();
    summsiHuepf(hinweisZug ? 'jubel' : 'staunen', 900); weck();
  });
  function setzeSummsi() {
    var re = el.getBoundingClientRect(), rc = cv.getBoundingClientRect(), rk = kopf.getBoundingClientRect(), rp = pBar.getBoundingClientRect();
    var rand = RD * z, quer = A.wurzel.classList.contains('nw-quer'), kopfUnten = Math.max(rk.bottom, rp.bottom) - re.top;
    var g = 0, x = 0, y = 0;
    var platzOben = rc.top - re.top + rand * 0.55 - kopfUnten - 4;
    if (!quer && platzOben >= 46) {
      /* hochkant: oben links auf der Ecke des Rahmens */
      g = Math.min(76, platzOben, Math.max(52, z * 1.6));
      x = rc.left - re.left + rand * 0.4; y = rc.top - re.top + rand * 0.6 - g * 0.94;
    } else {
      /* quer: links neben dem Feld, unten – wenn dort eine Lücke ist */
      var links = quer ? seitenteil.getBoundingClientRect().right - re.left : 0, luecke = rc.left - re.left - links;
      if (luecke >= 44) { g = Math.min(88, luecke * 0.9 + rand); x = rc.left - re.left - g + rand * 0.7; y = rc.bottom - re.top - g - rand * 0.2; }
    }
    if (g < 40) { suEl.style.display = 'none'; return; }
    suEl.style.display = '';
    suEl.style.width = suEl.style.height = Math.round(g) + 'px';
    suEl.style.left = Math.round(x) + 'px'; suEl.style.top = Math.round(y) + 'px';
  }
  /* Hummelkind frei: es fliegt aus dem Glas zu Summsi am Rand (ist Summsi nicht zu sehen, nach oben weg) */
  function hummelkindFliegt(c3) {
    var re = el.getBoundingClientRect(), rc = cv.getBoundingClientRect(), rand = RD * z, g = Math.max(26, Math.round(z * 0.8));
    var sx = rc.left - re.left + rand + (c3 % W + 0.5) * z, sy = rc.top - re.top + rand + (((c3 / W) | 0) + 0.5) * z;
    var su = suEl.style.display !== 'none' ? suEl.getBoundingClientRect() : null;
    var zx = su ? su.left - re.left + su.width / 2 : sx, zy = su ? su.top - re.top + su.height * 0.4 : -g;
    var b = h('i', { class: 'nw-hkind', html: B.hummelkindSvg(g) });
    b.style.left = Math.round(sx - g / 2) + 'px'; b.style.top = Math.round(sy - g / 2) + 'px'; b.style.width = b.style.height = g + 'px';
    el.appendChild(b);
    var dx = zx - sx, dy = zy - sy, dauer = Math.round(Math.min(1300, 650 + Math.hypot(dx, dy) * 0.9));
    requestAnimationFrame(function () {
      b.style.transition = 'transform ' + dauer + 'ms cubic-bezier(.4,-0.25,.4,1), opacity .25s ' + (dauer - 200) + 'ms';
      b.style.transform = 'translate(' + Math.round(dx) + 'px,' + Math.round(dy) + 'px) scale(.75) rotate(-12deg)';
      b.style.opacity = '0';
    });
    setTimeout(function () { b.remove(); if (!tot && su && !S.ende) summsiHuepf('jubel', 800); }, dauer + 60);
  }
  /* die Welt feiert mit: Wahrzeichen hüpft, ein Bonbon-Regen fällt über den ganzen Schirm */
  function weltFeiert(stark) {
    if (wzEl && wzEl.style.display !== 'none') { wzEl.classList.remove('nw-jubel', 'nw-wipp'); void wzEl.offsetWidth; wzEl.classList.add(stark ? 'nw-jubel' : 'nw-wipp'); }
    if (!stark) return;
    var x0 = -fxX, bx = fx.width;
    [0, 380, 760].forEach(function (ms, welle) {
      spaeter(ms, function () {
        for (var k = 0; k < 30; k++) funke(x0 + Math.random() * bx, -fxY - Math.random() * Z * 0.5, B.REGENBOGEN, 1, k % 4 ? 'konfetti' : 'stern', { v: 0.9, winkel: Math.PI / 2, streu: 1.2, l: 3.2 + Math.random() * 1.2, schwer: 0.7 + welle * 0.08, hoch: 0, g: 2.3 });
      });
    });
    if (A.wurzel) { A.wurzel.classList.remove('nw-weltglanz'); void A.wurzel.offsetWidth; A.wurzel.classList.add('nw-weltglanz'); }
  }
  /* Das Wahrzeichen der Welt (3D-Bild aus Blender) steht über dem Spielfeld, sein Fuß verschwindet hinter dem Rahmen.
     Ist dort kein Platz (Handy quer, Tablet), steht es in der freien Lücke der Seitenleiste – oder gar nicht. */
  var wzEl = null;
  function setzeWahrzeichen() {
    var WB = NT.weltBilder && NT.weltBilder[Wt.welt(L.nr).id], im = WB && A.weltBild ? A.weltBild(Wt.welt(L.nr).id, 'wz') : null;
    if (!im) { if (wzEl) wzEl.style.display = 'none'; return; }
    if (!wzEl) { wzEl = h('img', { class: 'nw-wahrz', alt: '', draggable: 'false' }); el.insertBefore(wzEl, el.firstChild); }
    if (wzEl.src !== im.src) wzEl.src = im.src;
    var re = el.getBoundingClientRect(), rc = cv.getBoundingClientRect(), rk = kopf.getBoundingClientRect(), rp = pBar.getBoundingClientRect(), rl = leiste.getBoundingClientRect();
    var fuss = WB.fuss || 1, seite = WB.seite || 1.25, rand = RD * z, einzug = 0.07;
    function passt(unten, oben, breite) {   /* größte Höhe, bei der das Bild zwischen oben und unten (Fuß) passt */
      var hD = (unten - oben) / Math.max(0.3, fuss - einzug);
      return Math.max(0, Math.min(hD, breite * 0.92 / seite, 330));
    }
    var quer = A.wurzel.classList.contains('nw-quer');
    var kopfUnten = Math.max(rk.bottom, rp.bottom) - re.top;
    /* 1) über dem Feld, ganz unter dem Kopf (sonst verschwindet es halb hinter den Anzeigen) */
    var obenFuss = rc.top - re.top + rand * 0.55, hA = passt(obenFuss, kopfUnten + 2, rc.width);
    /* 2) quer: in der Lücke der Seitenleiste über den Knöpfen */
    var hB = 0, seitFuss = 0, seitMitte = 0;
    if (quer) { seitFuss = rl.top - re.top - 4; seitMitte = (rk.left + rk.right) / 2 - re.left; hB = passt(seitFuss, kopfUnten + 8, rk.width); }
    /* 3) breiter Schirm (PC): rechts neben dem Feld, steht auf Höhe der unteren Feldkante */
    var rechtsL = rc.right - re.left, lueckeR = re.width - rechtsL, hC = 0, rechtsFuss = rc.bottom - re.top - rand * 0.4;
    if (lueckeR >= 90) hC = Math.min(passt(rechtsFuss, rc.top - re.top, lueckeR - 16), rc.height * 0.62);
    var hD = Math.max(hA, hB, hC);
    if (hD < 64) { wzEl.style.display = 'none'; return; }
    var mitte = hD === hA ? rc.left - re.left + rc.width / 2 : hD === hB ? seitMitte : rechtsL + Math.min(lueckeR / 2, hD * seite / 2 + 26),
      fussY = hD === hA ? obenFuss : hD === hB ? seitFuss : rechtsFuss;
    var wD = hD * seite;
    wzEl.style.display = '';
    wzEl.style.width = Math.round(wD) + 'px'; wzEl.style.height = Math.round(hD) + 'px';
    wzEl.style.left = Math.round(mitte - wD / 2) + 'px';
    wzEl.style.top = Math.round(fussY + einzug * hD - fuss * hD) + 'px';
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
    /* 1) großer weicher Schatten – die Platte schwebt über der Landschaft (auf eigener Ebene darunter, ragt über den Rand) */
    var P = Math.round(0.9 * z), sg = sch.getContext('2d');
    sch.width = cv.width + 2 * P * dpr; sch.height = cv.height + 2 * P * dpr;
    sch.style.width = (cv.width / dpr + 2 * P) + 'px'; sch.style.height = (cv.height / dpr + 2 * P) + 'px';
    sch.style.left = (cv.offsetLeft - P) + 'px'; sch.style.top = (cv.offsetTop - P) + 'px';
    sg.translate(P * dpr + RZ, P * dpr + RZ);
    sg.shadowColor = 'rgba(8,0,18,.62)'; sg.shadowBlur = 0.75 * Z; sg.shadowOffsetY = 0.24 * Z;
    sg.beginPath();
    for (i = 0; i < W * H; i++) if (S.M[i]) B.rundeck(sg, (i % W - 0.22) * Z, (((i / W) | 0) - 0.22) * Z, 1.44 * Z, 1.44 * Z, 0.36 * Z);
    sg.fillStyle = '#120820'; sg.fill();
    /* warmes Licht der Welt rings um die Platte (ganz zart) */
    sg.shadowColor = B.rgba(welt.c, 0.35); sg.shadowBlur = 0.5 * Z; sg.shadowOffsetY = 0; sg.fill();
    /* 2) feiner Goldrand (oben hell, unten tiefer) */
    var gg = g.createLinearGradient(0, -RZ, 0, H * Z + RZ);
    gg.addColorStop(0, '#fff1c4'); gg.addColorStop(0.18, '#e9c27a'); gg.addColorStop(0.6, '#b9843a'); gg.addColorStop(1, '#7c5222');
    form(0.22, 0.36); g.fillStyle = gg; g.fill();
    /* Doppelrahmen: dunkle Fuge und innen eine zweite, feine Goldlinie (Teil 2: kräftiger, damit der Rahmen zu sehen ist) */
    form(0.172, 0.318); g.fillStyle = '#3a1e08'; g.fill();
    var gi = g.createLinearGradient(0, -RZ, 0, H * Z + RZ);
    gi.addColorStop(0, '#ffe9b0'); gi.addColorStop(1, '#a8742e');
    form(0.162, 0.308); g.fillStyle = gi; g.fill();
    /* 3) dunkle Glasplatte – leicht durchscheinend */
    var gp = g.createLinearGradient(0, -RZ, 0, H * Z + RZ);
    gp.addColorStop(0, KU ? KU.hell(glas, 0.12) : glas); gp.addColorStop(0.5, glas); gp.addColorStop(1, glasTief);
    form(0.15, 0.296); g.globalAlpha = 0.93; g.fillStyle = gp; g.fill(); g.globalAlpha = 1;
    /* Glanz oben auf dem Glas */
    g.save(); form(0.15, 0.296); g.clip();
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
      /* Teil 2: Felder deutlicher im Schachbrett und leicht eingelassen (oben Schatten, unten Lichtkante) */
      var cx = x + 0.04 * Z, cy = y + 0.04 * Z, cs = 0.92 * Z;
      var gk = g.createLinearGradient(0, y, 0, y + Z);
      gk.addColorStop(0, hellK ? 'rgba(255,255,255,.13)' : 'rgba(255,255,255,.065)'); gk.addColorStop(1, hellK ? 'rgba(255,255,255,.085)' : 'rgba(255,255,255,.03)');
      g.fillStyle = gk; g.beginPath(); B.rundeck(g, cx, cy, cs, cs, 0.16 * Z); g.fill();
      g.save(); g.clip();
      var gt = g.createLinearGradient(0, cy, 0, cy + 0.2 * Z);
      gt.addColorStop(0, 'rgba(8,0,22,.34)'); gt.addColorStop(1, 'rgba(8,0,22,0)');
      g.fillStyle = gt; g.fillRect(cx, cy, cs, 0.2 * Z);
      var gu = g.createLinearGradient(0, cy + cs - 0.07 * Z, 0, cy + cs);
      gu.addColorStop(0, 'rgba(255,255,255,0)'); gu.addColorStop(1, 'rgba(255,255,255,.16)');
      g.fillStyle = gu; g.fillRect(cx, cy + cs - 0.07 * Z, cs, 0.07 * Z);
      g.restore();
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
    var verz = {}, maxV = 0, e, k, i, bossWegPlan = false, blitzAb = 0;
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
          blitzAb = Math.max(blitzAb, ende - 100);
          /* der Funke springt über: Kandis, Karamell, Honigglas … direkt daneben knacken kurz nach ihrem Nachbarn */
          e.z.forEach(function (c2, n2) {
            [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (r4) {
              var nx = c2 % W + r4[0], ny = ((c2 / W) | 0) + r4[1], nb = ny * W + nx;
              if (nx < 0 || ny < 0 || nx >= W || ny >= H || !anz.B[nb] || verz[nb] !== undefined) return;
              setze(nb, 160 + n2 * tz + 70);
              if (p.B[nb] === anz.B[nb] && anz.B[nb] !== K.BOSS) return;
              spaeter(160 + n2 * tz + 60, function () { var m4 = mitte(nb); effekt({ art: 'licht', i: nb, r: 1.2, d: 240 }); funke(m4[0], m4[1], [B.REGENBOGEN[n2 % 6], '#ffffff'], 5, 'streif', { hell: true, v: 2, g: 0.7, l: 0.4 }); });
            });
          });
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
          blitzAb = 620;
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
        case 'bossBlitz': {
          /* Lolli gegen Endgegner: ein dicker Regenbogen-Blitz fährt in den Sauertopf */
          var tb = blitzAb + 160;
          verz[e.nach] = tb;
          effekt({ art: 'blitze', i: e.i, z: [e.nach, e.nach, e.nach], tz: 26, d: 620, verz: blitzAb });
          (function (nb2) {
            spaeter(tb, function () {
              var m5 = mitte(nb2);
              effekt({ art: 'licht', i: nb2, r: 3.2, d: 420 }); effekt({ art: 'welle', i: nb2, r: 1.8, d: 560, oben: true, bunt: true });
              funke(m5[0], m5[1], B.REGENBOGEN, 22, 'streif', { hell: true, v: 3.2, g: 0.9, l: 0.55, schwer: 0.4 }); funke(m5[0], m5[1], '#b8ff3a', 14, 'tropfen');
              klang.spiele('knall', { pan: panVon(nb2) }); wackeln(80); trefferStopp(80);
            });
          })(e.nach);
          break;
        }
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
            else if (anz.B[c3] === K.GLAS) { funke(m3[0], m3[1], '#ffffff', 8, 'splitter'); funke(m3[0], m3[1], '#ffc23d', 8, 'tropfen'); funke(m3[0], m3[1], '#fff3a8', 8, 'stern'); klang.spiele('paeckchen'); hummelkindFliegt(c3); }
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
  var flottSterne = 0;   /* beim Sieg: Sterne für übrige Züge (siehe Wt.sterneFuer) – die Sterne oben gehen dann auch ohne volle Leiste an */
  function anzeigeAus(p) {
    zuegeB.textContent = String(p.zuege);
    if (p.zuege === 5 && !fuenfGesagt && !S.ende) { fuenfGesagt = true; spaeter(500, function () { if (!S.ende && !modus) hinweis('⏳ ¡Solo quedan 5 jugadas!', 1800); }); }
    zuegeEl.classList.toggle('nw-knapp', p.zuege <= 3 && !S.ende);
    if (!suEl.classList.contains('nw-hops') && !suEl.classList.contains('nw-feier')) summsiStimmung(grundStimmung());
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
      var an = k === 0 ? K.geschafft(S) || S.ende === 'sieg' : p.punkte >= sterneGrenze[k] || flottSterne > k;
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
        var bb = anz.B[i] === K.KAR ? B.bild('karamell', 0, gr) : anz.B[i] === K.TUETE ? B.bild('tuete', 0, gr) : anz.B[i] === K.GLAS ? B.bild('glas', 0, gr) : B.bild('kandis', anz.B[i], gr), bsc = 1;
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
  var funkelUhr = 0, funkelNr = 0;
  function planeFunkeln() {
    clearTimeout(funkelUhr);
    funkelUhr = setTimeout(function () {
      if (tot) return;
      /* etwa alle neun Sekunden nachsehen, ob das Handy die gemalten Bilder weggeworfen hat */
      if (!busy && !document.hidden && ++funkelNr % 3 === 0 && A.bilderPruefen) A.bilderPruefen();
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
  cv.addEventListener('contextrestored', function () { if (!tot && A.bilderNeu) A.bilderNeu(); });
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
    else { auswahl = -1; if (S.L[i]) hinweis('El algodón de azúcar atrapa esta pieza – ¡haz una combinación al lado!', 2200); else if (S.B[i] === K.TUETE) hinweis('¡Una bolsa sorpresa! Haz una combinación al lado – saldrá una pieza especial.', 2400); else if (S.B[i] === K.GLAS) hinweis('¡Una abejita en un tarro de miel! Haz una combinación al lado y quedará libre.', 2400); else if (S.B[i] === K.BOSS) hinweis('Haz combinaciones justo al lado de Don Agrio – ¡o lánzale rayados y petardos dulces!', 2400); else if (S.B[i]) hinweis(S.B[i] === K.KAR ? 'El caramelo se va cuando desaparece una combinación al lado.' : 'El terrón se rompe cuando desaparece una combinación al lado.', 2200); weck(); }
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
    if (wort) {
      ansage(wort, null, stufe >= 2, 900); klang.spiele('lob', { stufe: stufe }); d.stat.lob = (d.stat.lob || 0) + 1;
      if (!S.ende) { summsiHuepf(stufe >= 2 ? 'staunen' : 'jubel', 1000); if (stufe >= 2) weltFeiert(false); }
    }
    return !!wort;
  }
  function nachDemZug() {
    var gelobt = lobFuer();
    /* Teil 2: einmal pro Level freundlich ansagen, wenn es knapp wird */
    if (!S.ende && S.zuege === 5 && !lauf.fuenfGesagt) {
      lauf.fuenfGesagt = 1;
      setTimeout(function () { if (!tot && !S.ende) ansage('¡Quedan 5 movimientos!', null, false, 1100); }, gelobt ? 1000 : 150);
    }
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
    summsiHuepf('jubel', 0, true); weltFeiert(true);
    pSterne[0].classList.add('nw-an');
    lauf.uebrig = uebrig;
    setTimeout(function () {
      if (tot) return;
      flottSterne = Wt.sterneFuer(L, S.zuegeStart || L.zuege, 0, uebrig - (lauf.gekauft || 0)).zuege;
      var ph = []; K.naschfest(S, ph);
      tempo = 0.62;
      spieleAb(ph, function () { lauf.S = S; setTimeout(function () { if (!tot) cb.ende('sieg', uebrig); }, 500); });
    }, 1350);
  }
  function ausGespielt() {
    clearTimeout(tippUhr);
    klang.spiele('verloren');
    ansage('Sin jugadas', null, false, 1100);
    clearTimeout(suUhr); suEl.classList.remove('nw-hops', 'nw-feier'); summsiStimmung('traurig');
    setTimeout(function () { if (!tot) cb.ende('aus'); }, 1200);
  }
  function tempoNormal() { return 1; }

  /* ───────── Pause-Menü ───────── */
  menueK.addEventListener('click', function () { if (!tot) cb.menue(); });

  /* ───────── Start ───────── */
  hilfAnzeigen();
  /* Größe neu berechnen und gleich malen (nicht erst beim nächsten Bild – sonst blitzt ein leeres Feld auf) */
  function sofortNeu() { if (tot) return; layout(); if (testUhr === null) { jetzt = uhr() - versatz; zeichne(); } }
  var ro = window.ResizeObserver ? new ResizeObserver(function () { layout(); }) : null;
  if (ro) ro.observe(feld); else window.addEventListener('resize', layout);
  setTimeout(layout, 0);
  planeTipp();
  /* Teil 2: Start-Banderole – Level-Nummer und Ziele fliegen einmal quer über das Feld (nur bei einem frischen Level) */
  var startBand = !lauf.angefangen && S.zuege > 0;
  lauf.angefangen = 1;
  if (startBand) {
    var sb = h('div', { class: 'nw-startband', 'aria-hidden': 'true' },
      h('div', { class: 'nw-band' }, h('i', { class: 'nw-band-l' }), h('i', { class: 'nw-band-r' }), h('b', { class: 'nw-titel' }, 'Nivel ' + L.nr)),
      h('div', { class: 'nw-startziele' }, S.ziele.map(function (z2) { return h('span', null, zielBild(z2, 72), h('b', null, zielZahl(z2, K.rest(S, z2)))); })));
    feld.appendChild(sb);
    setTimeout(function () { sb.classList.add('nw-weg'); }, 1650);
    setTimeout(function () { sb.remove(); }, 2150);
  }
  var hw = startBand ? 2100 : 700;   /* Hinweise erst nach der Banderole */
  if (!bossA && S.B.indexOf(K.TUETE) >= 0 && !d.stat.tueteGesehen) { d.stat.tueteGesehen = 1; setTimeout(function () { if (!tot && !S.ende) hinweis('🎁 Novedad: ¡bolsas sorpresa! Haz una combinación al lado – saldrá una pieza especial.', 3200); }, hw); }
  if (bossA) setTimeout(function () { if (!tot && !S.ende) hinweis('👑 ¡Jefe! Haz combinaciones junto a Don Agrio hasta vaciar su barra.', 2800); }, hw);
  else if (S.B.indexOf(K.GLAS) >= 0 && !d.stat.glasGesehen) { d.stat.glasGesehen = 1; setTimeout(function () { if (!tot && !S.ende) hinweis('🍯 Nuevo: ¡abejitas en tarros de miel! Haz combinaciones al lado y volarán hacia Zumbita.', 3400); }, hw); }
  else if (L.glueck) setTimeout(function () { if (!tot && !S.ende) hinweis('🍀 ¡Nivel de la suerte! Piezas especiales por todas partes: ¡haz que todo estalle!', 2600); }, hw);
  anzeigeAus({ zuege: S.zuege, punkte: S.punkte, rest: S.ziele.map(function (z2) { return K.rest(S, z2); }) });

  return {
    el: el,
    layout: layout,
    /* alles neu zeichnen, auch wenn das Feld gerade auf Pause steht (z. B. hinter dem Pause-Fenster) */
    neuMalen: sofortNeu,
    S: function () { return S; },
    busy: function () { return busy; },
    /* nach „Weiterspielen mit 5 Zügen“ */
    plusZuege: function (n) { S.zuege += n; S.ende = ''; lauf.S = S; syncZuZustand(); planeTipp(); A.speichereBald(); summsiStimmung(grundStimmung()); },
    pause: function () { pausiert = true; if (raf) { cancelAnimationFrame(raf); raf = 0; } clearTimeout(tippUhr); },
    weiter: function () { pausiert = false; letzt = 0; sofortNeu(); planeTipp(); weck(); },
    zurueck: function () {
      if (modus) { modus = null; hinweisWeg(); hilfAnzeigen(); return true; }
      if (auswahl >= 0) { auswahl = -1; weck(); return true; }
      return false;
    },
    stop: function () {
      tot = true; if (raf) cancelAnimationFrame(raf); raf = 0; clearTimeout(tippUhr); clearTimeout(hinweisUhr); clearTimeout(funkelUhr); clearTimeout(suUhr);
      if (ro) ro.disconnect(); else window.removeEventListener('resize', layout);
    },
    /* für die Testseite */
    _test: { zug: function (a, b) { versuche(a, b); }, teile: function () { return teile; }, z: function () { return z; }, boss: function () { return bossA; },
      /* Prüfstand: Sonderteile hinlegen (Liste aus [Zelle, Art]) und das Bild neu aufbauen */
      loeffel: function (i) { benutze('loeffel', i); },
      effekte: function () { return effekte.map(function (e) { return e.art + (e.oben ? '^' : '') + ':' + ((jetzt - e.t0) / e.d).toFixed(2); }); },
      fest: function () { var ph = []; K.naschfest(S, ph); tempo = 0.62; spieleAb(ph, function () {}); },
      feier: function () { summsiHuepf('jubel', 0, true); weltFeiert(true); },
      summsi: function (st) { if (st) summsiHuepf(st, 1500); return suStimmung; },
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
function karte(A, opt) {
  var d = A.d, frei = d.level, letzteWelt = Wt.weltVon(frei), knoten = {}, suEl = null;
  var kopf = h('div', { class: 'nw-kartenkopf' },
    A.mitStart ? h('button', { class: 'nw-zurueck', type: 'button', title: 'A la pantalla de inicio', onclick: function () { A.zumStart(); } }, h('span', { class: 'nw-haus', html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.6 11.4 12 3.3l9.4 8.1-1.3 1.5-1.3-1.1v8.6c0 .6-.4 1-1 1h-4.6v-6.2h-6.4v6.2H6.2c-.6 0-1-.4-1-1v-8.6l-1.3 1.1z" fill="currentColor"/></svg>' })) : null,
    h('span', { class: 'nw-luecke' }),
    h('span', { class: 'nw-pille', title: 'Tus estrellas' }, emo('⭐'), h('b', null, zahl(sterneGesamt(d)))),
    h('button', { class: 'nw-pille', type: 'button', title: 'Tienda dulce: gasta monedas', onclick: function () { laden(A); } }, emo('🪙'), h('b', null, zahl(d.muenzen))),
    h('button', { class: 'nw-zurueck', type: 'button', title: 'Ajustes', onclick: function () { einstellungen(A); } }, emo('⚙️')));
  var inhalt = h('div');
  var jetztKnoten = null, bloecke = [];
  for (var w = 0; w <= letzteWelt; w++) {
    var b = weltBlock(A, w, knoten, w === letzteWelt); inhalt.appendChild(b.el); bloecke.push(b.el);
    if (b.jetzt) { jetztKnoten = b.jetzt; suEl = b.su; }
  }
  var naechste = Wt.WELTEN[(letzteWelt + 1) % Wt.WELTEN.length], WBn = NT.weltBilder && NT.weltBilder[naechste.id];
  /* Vorgeschmack: das Wahrzeichen der nächsten Welt als dunkler Umriss */
  inhalt.appendChild(h('div', { class: 'nw-weltzu', style: { '--na': naechste.a, '--nb': naechste.b } }, WBn && WBn.wz ? h('img', { class: 'nw-weltzu-wz', src: WBn.wz, alt: '', decoding: 'async' }) : null,
    h('b', { class: 'nw-weltzu-titel' }, emo('🔒'), ' Lo siguiente: ', naechste.sym + ' ' + naechste.name), h('small', null, 'Supera todos los niveles de este mundo para seguir.')));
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
  function zuMitte(k, sanft) {
    var r = k.getBoundingClientRect(), r2 = el.getBoundingClientRect(), ziel = el.scrollTop + r.top - r2.top - r2.height * 0.55;
    if (sanft && el.scrollTo) el.scrollTo({ top: ziel, behavior: 'smooth' }); else el.scrollTop = ziel;
  }
  /* Nach einem Sieg fliegt Summsi auf dem Weg zum nächsten Level (Umbau 17.12.: „der Weg von Level zu Level“).
     Danach geht es von selbst weiter; ein Tipp irgendwo überspringt den Flug. */
  var von = opt && opt.flugVon ? knoten[opt.flugVon] : null, flug = false;
  function flugFertig() { if (!flug) return; flug = false; if (el.isConnected && opt.danach) opt.danach(); }
  el.addEventListener('click', function (e) { if (flug) { e.stopPropagation(); e.preventDefault(); flugFertig(); } }, true);
  setTimeout(function () {
    if (!el.isConnected) return;
    if (opt && opt.halten != null) { el.scrollTop = opt.halten; return; }   /* neu gemalt (Bilder kamen nach): Stelle halten */
    if (!jetztKnoten) return;
    if (!von || !suEl) { zuMitte(jetztKnoten); if (opt && opt.danach) opt.danach(); return; }
    flug = true;
    zuMitte(von);
    var rv = von.getBoundingClientRect(), rj = jetztKnoten.getBoundingClientRect(), dx = rv.left - rj.left, dy = rv.top - rj.top;
    var neueWelt = Wt.weltVon(opt.flugVon) !== Wt.weltVon(d.level), dauer = Math.round(Math.min(2400, 850 + Math.abs(dy) * 1.1));
    suEl.classList.add('nw-fliegt'); suEl.style.transition = 'none'; suEl.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    void suEl.offsetWidth;
    setTimeout(function () {
      if (!flug) return;
      suEl.style.transition = 'transform ' + dauer + 'ms cubic-bezier(.45,0,.25,1)'; suEl.style.transform = '';
      zuMitte(jetztKnoten, true);
      if (neueWelt) { var tor = bloecke[bloecke.length - 1].querySelector('.nw-tor'); if (tor) tor.classList.add('nw-tor-neu'); }
    }, 380);
    setTimeout(function () {
      if (!el.isConnected) return;
      suEl.classList.remove('nw-fliegt'); suEl.style.transition = '';
      jetztKnoten.classList.add('nw-pop'); A.klang.spiele('klick');
      setTimeout(flugFertig, neueWelt ? 1100 : 650);
    }, 380 + dauer);
  }, 40);
  return el;
}
function weltBlock(A, w, knoten, letzte) {
  var d = A.d, welt = Wt.WELTEN[w % Wt.WELTEN.length], n0 = w * Wt.JE_WELT + 1, runde = Math.floor(w / Wt.WELTEN.length) + 1;
  var sterne = 0; for (var k = 0; k < Wt.JE_WELT; k++) sterne += d.sterne[n0 + k] || 0;
  var kopf = h('div', { class: 'nw-weltname', style: { '--wfarbe': welt.b } }, emo(welt.sym),
    h('div', null, h('b', null, welt.name + (runde > 1 ? ' · Ronda ' + runde : '')), h('small', null, welt.text)),
    h('em', null, '⭐ ' + sterne + '/' + Wt.JE_WELT * 3));
  var abstand = 88, hoehe = Wt.JE_WELT * abstand + 70;
  var pfad = h('div', { class: 'nw-pfad', style: { '--ph': hoehe + 'px' } });
  var hg = h('canvas', { class: 'nw-welt-hg', width: 1, height: 1 });
  /* Welt-Tor: jede Welt beginnt mit ihrem Bild und ihrem Wahrzeichen (3D-Bilder aus Blender, falls schon geladen) */
  var WB = NT.weltBilder && NT.weltBilder[welt.id], tor = null;
  if (WB && WB.hg) {
    var gold = sterne >= Wt.JE_WELT * 3;
    tor = h('div', { class: 'nw-tor' + (gold ? ' nw-tor-gold' : '') }, h('div', { class: 'nw-tor-bild', style: { backgroundImage: 'url(' + WB.hg + ')' } }),
      WB.wz ? h('img', { class: 'nw-tor-wz', src: WB.wz, alt: '', decoding: 'async', draggable: 'false' }) : null,
      gold ? h('span', { class: 'nw-tor-krone', title: '¡Todas las estrellas de este mundo!' }, emo('👑')) : null);
  }
  /* Kartenbild aus Blender (Landschaft von schräg oben mit dem Plätzchen-Weg) – passt genau zu den Knöpfen unten */
  var KB = NT.kartenBilder && NT.kartenBilder[welt.id], kb = null, kbWeit = null;
  if (KB) { kb = h('div', { class: 'nw-kb' }); kbWeit = h('div', { class: 'nw-kb-weit' }); pfad.appendChild(kb); }
  /* oben weich aus der Farbe der Welt davor kommen – keine harte Kante zwischen zwei Welten */
  var KV = KB && w > 0 && NT.kartenBilder[Wt.WELTEN[(w - 1) % Wt.WELTEN.length].id];
  /* die letzte offene Welt läuft unten ins Dunkel aus – dort steht „Als Nächstes“ */
  var unten = letzte && KB ? ',' + KB.f + ' calc(100% - 130px),#12061f' : '';   /* KB fehlt, solange die Kartenbilder noch laden */
  var block = h('div', { class: 'nw-welt' + (tor ? ' nw-mit-tor' : '') + (KB ? ' nw-mitkarte' : ''), style: { background: KB ? 'linear-gradient(' + (KV ? KV.f : KB.f) + ',' + KB.f + ' 170px' + unten + ')' :'linear-gradient(' + welt.c + ',' + welt.a + ' 30%,' + welt.b + ')', '--wa': welt.a, '--wb': welt.b, '--wc': welt.c } }, kbWeit, hg, tor, kopf, pfad);
  block._male = function (an) {
    /* Bild nur anhängen, solange die Welt (fast) zu sehen ist – spart Speicher am Handy */
    if (KB) { var url = an ? 'url(' + KB.b + ')' : ''; if (kb.style.backgroundImage !== url) { kb.style.backgroundImage = url; kbWeit.style.backgroundImage = url; } return; }
    if (!NT.kulisse) return;
    if (!an) { if (hg.width > 1) { hg.width = 1; hg.height = 1; } return; }
    if (hg.width > 1) return;
    var q = Math.min(1.25, window.devicePixelRatio || 1), r2 = block.getBoundingClientRect();
    if (!r2.width) return;
    hg.width = Math.round(r2.width * q); hg.height = Math.round(r2.height * q);
    try { NT.kulisse.maleKarte(hg, welt, w + 1, q); } catch (e) { /* nur Schmuck */ }
  };
  /* Lage der Knöpfe: gleiche Formel wie blender\karte.py (Weg im Kartenbild) – nur zusammen ändern! */
  var punkte = [], jetzt = null, wi = w % Wt.WELTEN.length;
  for (k = 0; k < Wt.JE_WELT; k++) punkte.push([50 + 22 * Math.sin(k * 0.9 + wi * 1.7), 52 + k * abstand]);
  /* Weg als geschwungene Linie */
  var dPfad = 'M' + punkte[0][0] + ' ' + punkte[0][1];
  for (k = 1; k < punkte.length; k++) { var a = punkte[k - 1], b = punkte[k]; dPfad += ' C' + a[0] + ' ' + (a[1] + abstand * 0.5) + ' ' + b[0] + ' ' + (b[1] - abstand * 0.5) + ' ' + b[0] + ' ' + b[1]; }
  var svg = '<svg class="nw-weg" viewBox="0 0 100 ' + hoehe + '" preserveAspectRatio="none" aria-hidden="true"><path d="' + dPfad + '" fill="none" stroke="rgba(20,6,40,.3)" stroke-width="18" vector-effect="non-scaling-stroke" stroke-linecap="round"/>' +
    '<path d="' + dPfad + '" fill="none" stroke="rgba(255,226,160,.85)" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linecap="round"/>' +
    '<path d="' + dPfad + '" fill="none" stroke="#fff6dc" stroke-width="7" stroke-dasharray="0.1 22" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>';
  pfad.insertAdjacentHTML('beforeend', svg);
  /* Teil 2: auf dem Kartenbild leuchtet der schon geschaffte Teil des Weges warm – man sieht, wie weit man ist */
  var bisK = Math.min(Wt.JE_WELT - 1, d.level - n0);
  if (KB && bisK >= 1) {
    var dL = 'M' + punkte[0][0] + ' ' + punkte[0][1];
    for (k = 1; k <= bisK; k++) { var a2 = punkte[k - 1], b2 = punkte[k]; dL += ' C' + a2[0] + ' ' + (a2[1] + abstand * 0.5) + ' ' + b2[0] + ' ' + (b2[1] - abstand * 0.5) + ' ' + b2[0] + ' ' + b2[1]; }
    pfad.insertAdjacentHTML('beforeend', '<svg class="nw-weg-licht" viewBox="0 0 100 ' + hoehe + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="' + dL + '" fill="none" stroke="rgba(255,206,110,.5)" stroke-width="34" vector-effect="non-scaling-stroke" stroke-linecap="round"/>' +
      '<path d="' + dL + '" fill="none" stroke="rgba(255,244,210,.55)" stroke-width="11" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>');
  }
  for (k = 0; k < Wt.JE_WELT; k++) {
    var n = n0 + k, L = { knifflig: Wt.knifflig(n) }, st = d.sterne[n] || 0, offen = n <= d.level;
    var kn = h('button', { type: 'button', class: 'nw-knoten' + (offen ? '' : ' nw-zu') + (L.knifflig ? ' nw-scharf' : '') + (n === d.level ? ' nw-jetzt' : ''), style: { left: punkte[k][0] + '%', top: punkte[k][1] + 'px' }, title: offen ? 'Nivel ' + n + (L.knifflig ? ' (difícil)' : '') : 'Cerrado – supera el nivel ' + d.level + ' primero' },
      offen ? String(n) : emo('🔒'),
      offen && n < d.level ? h('span', { class: 'nw-ks' }, [0, 1, 2].map(function (q) { return h('span', { class: q < st ? 'nw-an' : '' }, emo('⭐')); })) : null,
      Wt.istBoss(n) ? h('img', { class: 'nw-boss-knoten ' + (punkte[k][0] > 50 ? 'nw-bk-l' : 'nw-bk-r'), src: B.bossUrl(62), 'data-boss': 62, alt: 'Jefe', title: 'Jefe: Don Agrio' }) : L.knifflig && offen ? h('span', { class: 'nw-pfeffer', title: 'Difícil' }, '🌶️')
        : Wt.neueArt(n) === 'glueck' ? h('span', { class: 'nw-pfeffer', title: 'Nivel de la suerte: piezas especiales por todas partes' }, '🍀')
        : Wt.neueArt(n) === 'glas' ? h('span', { class: 'nw-pfeffer', title: 'Libera a las abejitas' }, '🐝') : null);
    (function (nn, of) { kn.addEventListener('click', function () { A.klang.spiele('klick'); if (of) A.zeigeInfo(nn); else A.toast('🔒 ¡Supera el nivel ' + d.level + ' primero!'); }); })(n, offen);
    pfad.appendChild(kn);
    if (knoten) knoten[n] = kn;
    if (n === d.level) { jetzt = kn; var su = h('div', { class: 'nw-summsi-karte', style: { left: punkte[k][0] + '%', top: punkte[k][1] + 'px' } }); su.innerHTML = B.summsiSvg(56); pfad.appendChild(su); }
    /* Truhen nach Level 5, 10 und 15 */
    if (k === 4 || k === 9 || k === 14) {
      var id = 'w' + w + '-' + k, geschafft = d.level > n, auf = !!d.truhen[id];
      var y = k === 14 ? punkte[k][1] + 56 : punkte[k][1] + abstand / 2, x = k === 14 ? punkte[k][0] : (punkte[k][0] + punkte[k + 1][0]) / 2 + (punkte[k][0] < 50 ? 15 : -15);
      var tr = h('button', { type: 'button', class: 'nw-truhe' + (auf ? ' nw-offen' : geschafft ? ' nw-bereit' : ''), style: { left: x + '%', top: y + 'px', width: k === 14 ? '64px' : null, height: k === 14 ? '64px' : null, fontSize: k === 14 ? '40px' : null }, title: auf ? 'Ya abierto' : geschafft ? '¡Tócame!' : 'Se abre cuando el nivel ' + n + ' esté superado' }, emo(k === 14 ? '👑' : '🎁'));
      (function (tid, g, a, kk, nn) { tr.addEventListener('click', function () { if (a) A.toast('Ya abriste este cofre.'); else if (!g) A.toast('🎁 Se abre cuando el nivel ' + nn + ' esté superado.'); else A.oeffneTruhe(tid, kk === 14 ? 'welt' : 'klein'); }); })(id, geschafft, auf, k, n);
      pfad.appendChild(tr);
    }
  }
  return { el: block, jetzt: jetzt, su: su || null };
}

/* ═════════ Seite vor dem Level ═════════ */
/* Banderole oben auf einem Fenster (Umbau 17.12., Teil 2) – art: '' rosa, 'gold', 'blau' */
function band(text, art) {
  var lang = String(text).length > 15 ? ' nw-band-lang' : '';   /* lange Titel (auch in anderen Sprachen) etwas kleiner statt abgeschnitten */
  return h('div', { class: 'nw-band' + (art ? ' nw-band-' + art : '') + lang }, h('i', { class: 'nw-band-l' }), h('i', { class: 'nw-band-r' }), h('b', { class: 'nw-titel' }, text));
}
function info(A, n) {
  var d = A.d, L = Wt.level(n), welt = Wt.welt(n), v = d.versuche[n] || 0, LH = Wt.mitHilfe(L, v), st = d.sterne[n] || 0;
  var wahl = {};
  /* Teil 2: alles in einer Schatulle – oben die Banderole mit der Level-Nummer, darunter die Sterne (Rekord) */
  var kopf = [band('Nivel ' + n),
    h('div', { class: 'nw-schatz-sterne', title: st ? 'Tu récord' : 'Aún sin estrellas' }, [0, 1, 2].map(function (k) { return h('span', { class: k < st ? 'nw-an' : '' }, emo('⭐')); })),
    h('div', { class: 'nw-schatz-meta' }, emo(welt.sym), h('span', null, welt.name + (L.runde > 1 ? ' · Ronda ' + L.runde : '')),
      L.boss ? h('span', { class: 'nw-chip nw-scharf' }, emo('👑'), ' Jefe') : L.knifflig ? h('span', { class: 'nw-chip nw-scharf' }, '🌶️ Difícil')
        : L.glueck ? h('span', { class: 'nw-chip' }, '🍀 Nivel de la suerte') : L.art === 'glas' ? h('span', { class: 'nw-chip' }, '🐝 Abejitas') : null,
      /* „Neu!“ nur, wenn kein anderes Schild da ist (die leeren Sterne zeigen es ohnehin) – so bleibt es eine Zeile */
      st || L.boss || L.knifflig || L.glueck || L.art === 'glas' ? null : h('span', { class: 'nw-chip' }, '¡Nuevo!'))];
  var ziele = h('div', { class: 'nw-zielgross' }, LH.ziele.map(function (z) {
    return h('div', { class: z.a === 'boss' ? 'nw-zg-boss' : null }, BH.zielBild(z, z.a === 'boss' ? 132 : 104), h('b', null, z.a === 'punkte' ? zahl(z.n) : String(z.a === 'farbe' || z.a === 'paeckchen' ? z.n : zaehleZiel(LH, z))), h('small', null, z.a === 'boss' ? 'Vida – ¡haz combinaciones a su lado!' : BH.zielName(z)));
  }));
  var zielKarte = [h('div', { class: 'nw-trenn' }), h('h3', null, 'Tu objetivo'), ziele,
    h('div', { class: 'nw-zuegegross' }, 'en', h('b', null, String(LH.zuege)), 'jugadas')];
  var extra = null;
  if (LH.hilfe && LH.hilfe.length) extra = h('div', { class: 'nw-hilfe-box' }, summsi(54), h('span', null, '¡Zumbita te ayuda esta vez: ' + LH.hilfe.join(', ') + '!'));
  else if (L.tipp) extra = h('div', { class: 'nw-tipp-box' }, summsi(54), h('p', null, L.tipp));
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
  var boost = n <= 3 ? null : [h('div', { class: 'nw-trenn' }), h('h3', null, '¿Empezar con un extra?'), h('div', { class: 'nw-boost-reihe' }, boostEls)];
  var los = knopf([emo('▶️'), ' ¡Vamos!'], 'nw-gruen nw-breit nw-riesig nw-glanz nw-atmen', function () { A.klang.entsperren(); A.starteLevel(n, wahl); });
  var zurueck = h('div', { class: 'nw-seitenkopf' }, h('button', { class: 'nw-zurueck', type: 'button', onclick: function () { A.zeigeKarte(); } }, '◀ Mapa'), h('h2', null, ''), h('span', { class: 'nw-platz' }));
  var schatulle = h('div', { class: 'nw-schatulle' }, kopf, zielKarte, extra, boost);
  var el = seite('nw-info', h('div', { class: 'nw-ein', style: { display: 'flex', flexDirection: 'column', gap: '10px' } }, zurueck, schatulle), los);
  weltFarben(el, n);
  return el;
}
function zaehleZiel(L, z) {
  var n = 0, i;
  if (z.a === 'sirup') for (i = 0; i < L.sirup.length; i++) n += L.sirup[i];
  if (z.a === 'kandis') for (i = 0; i < L.block.length; i++) if (L.block[i] > 0 && L.block[i] < K.KAR) n++;
  if (z.a === 'karamell') for (i = 0; i < L.block.length; i++) if (L.block[i] === K.KAR) n++;
  if (z.a === 'glas') for (i = 0; i < L.block.length; i++) if (L.block[i] === K.GLAS) n++;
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
  /* Teil 2: Schatulle mit goldener Banderole, Lichtstrahlen dahinter, Punkte zählen hoch */
  var punkteB = h('b', null, '0');
  var karte = h('div', { class: 'nw-schatulle nw-ende nw-sieg' },
    band(istB ? '¡Don Agrio vencido!' : erg.neuRekord && erg.vorher ? '¡Nuevo récord!' : '¡Lo lograste!', 'gold'),
    h('div', { class: 'nw-strahlen', 'aria-hidden': 'true' }),
    istB ? h('div', { class: 'nw-ende-sieger' }, summsi(78, 'jubel'), h('img', { class: 'nw-ende-boss', src: B.bossUrl(72, 'ko'), alt: '' })) : summsi(78, 'jubel'),
    h('div', { class: 'nw-unter' }, 'Nivel ' + n + ' · ' + Wt.welt(n).name),
    h('div', { class: 'nw-sterne-gross' }, sterneEls),
    h('div', { class: 'nw-zahlen' },
      h('div', null, punkteB, h('small', null, 'Puntos')),
      h('div', null, h('b', null, String(erg.uebrig)), h('small', null, erg.uebrig === 1 ? 'jugada restante' : 'jugadas restantes')),
      erg.besteKaskade >= 3 ? h('div', null, h('b', null, erg.besteKaskade + '×'), h('small', null, 'mejor cadena')) : null),
    /* 20.12.: sagen, wofür es die Sterne gab und was zum nächsten fehlt (Punkte oder übrige Züge) */
    erg.flott && !erg.naechster ? h('div', { class: 'nw-sternweg' }, h('b', null, '⚡ ¡Qué rapidez!'), ' ', h('span', null, 'Las jugadas que te sobran dan estrellas.')) : null,
    erg.naechster ? h('div', { class: 'nw-sternweg' }, h('span', null, `Para ${erg.naechster.stern} estrellas: ${zahl(erg.naechster.punkte)} puntos`), ' ', h('span', null, erg.naechster.gekauft ? `o que te sobren ${erg.naechster.zuege} jugadas, sin contar las extra` : `o que te sobren ${erg.naechster.zuege} jugadas`)) : null,
    belohnung);
  erg.belohnung.forEach(function (b, k) { var s = h('span', { style: { animationDelay: (0.9 + k * 0.15) + 's' } }, b); belohnung.appendChild(s); });
  sterneEls.forEach(function (s, k) { if (k < erg.sterne) setTimeout(function () { s.classList.add('nw-an'); A.klang.spiele('stern', { nr: k }); }, 350 + k * 380); });
  /* Punkte zählen in gut einer Sekunde hoch (danach steht die Zahl still) */
  var pZiel = erg.punkte || 0, pT0 = performance.now();
  (function zaehl() {
    var f = Math.min(1, (performance.now() - pT0) / 1200), e = 1 - Math.pow(1 - f, 3);
    punkteB.textContent = zahl(Math.round(pZiel * e));
    if (f < 1 && (punkteB.isConnected || performance.now() - pT0 < 400)) requestAnimationFrame(zaehl);
  })();
  setTimeout(function () { punkteB.textContent = zahl(pZiel); }, 1300);   /* falls die Seite gerade im Hintergrund war */
  var weiterN = n + 1;
  var weiter = knopf([emo('▶️'), ' Al nivel ' + weiterN], 'nw-gruen nw-breit nw-riesig nw-glanz nw-atmen', function () { A.weiterNach(n); });
  var fuss = [weiter, h('div', { class: 'nw-fuss-reihe' },
    knopf([emo('🗺️'), ' Mapa'], 'nw-grau nw-klein', function () { A.zeigeKarte(); }),
    knopf([emo('🔁'), ' Otra vez'], 'nw-grau nw-klein', function () { A.zeigeInfo(n); }))];
  var el = seite('nw-ende-seite', [karte], fuss);
  /* goldener Konfetti-Regen – läuft einmal und hört dann auf (Akku) */
  var kf = h('div', { class: 'nw-konfetti', 'aria-hidden': 'true' }), FARBEN = ['#ffd98a', '#f5c24c', '#fff1c4', '#e9a53a', '#ff8fc0', '#7fe3ee'];
  for (var q = 0; q < (istB ? 46 : 30); q++) {
    kf.appendChild(h('i', { style: { left: (Math.random() * 100) + '%', background: FARBEN[q % FARBEN.length], animationDelay: (0.25 + Math.random() * 0.9).toFixed(2) + 's', animationDuration: (2.2 + Math.random() * 1.4).toFixed(2) + 's', width: (6 + Math.random() * 6).toFixed(0) + 'px', height: (9 + Math.random() * 8).toFixed(0) + 'px', transform: 'rotate(' + (Math.random() * 360).toFixed(0) + 'deg)' } }));
  }
  el.appendChild(kf);
  setTimeout(function () { kf.remove(); }, 5200);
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
  plus.classList.add('nw-angebot');
  var naechsteHilfe = Wt.mitHilfe(Wt.level(n), v + 1).hilfe, jetzigeHilfe = Wt.mitHilfe(Wt.level(n), v).hilfe;
  var hilfeText = naechsteHilfe.length > jetzigeHilfe.length ? '¡En el próximo intento te ayuda Zumbita: ' + naechsteHilfe.join(', ') + '!' : null;
  var karte = h('div', { class: 'nw-schatulle nw-ende' },
    band(fast ? '¡Por poquito!' : '¡Qué pena!', 'blau'),
    summsi(78, 'traurig'),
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
/* Teil 2 (17.12.): jedes Fenster ist eine Gold-Schatulle mit Banderole oben – wie vor und nach dem Level.
   kopf = { text, art } (art: '' rosa, 'gold', 'blau'). Der Inhalt scrollt innen, die Banderole bleibt stehen. */
function blatt(A, inhalt, mitte, kopf) {
  A.blattZu();
  var innen = h('div', { class: 'nw-blatt-innen' }, inhalt);
  var b = h('div', { class: 'nw-blatt' + (kopf ? ' nw-mitband' : ''), role: 'dialog' }, kopf ? band(kopf.text, kopf.art) : null, innen);
  var s = h('div', { class: 'nw-schleier' + (mitte ? ' nw-mitte' : '') }, b);
  s.addEventListener('click', function (e) { if (e.target === s) A.blattZu(); });
  A.wurzel.appendChild(s);
  return innen;
}
/* Symbol links in einer Zeile: das 3D-Bild (Blender), nur zur Not das Emoji */
function zeilenSym(sym) {
  return h('span', { class: 'nw-zeile-sym' }, sym === '▶️' && B.symDa && B.symDa('los') ? B.sym('los', 64, '', 'nw-sym-em') : emo(sym));
}
function zeile(sym, titel, unter, fn, klasse) {
  var z = h('button', { type: 'button', class: 'nw-zeile' + (klasse ? ' ' + klasse : '') }, zeilenSym(sym), h('div', null, titel, unter ? h('small', null, unter) : null), h('span', { class: 'nw-pfeil', 'aria-hidden': 'true' }, '›'));
  z.addEventListener('click', fn);
  return z;
}
/* An/Aus-Zeile mit echtem Schalter rechts: schaltet an Ort und Stelle um (das Fenster springt nicht neu herein) */
function schalterZeile(symAn, symAus, textAn, textAus, unter, holen, umschalten) {
  var an = !!holen(), titelEl = h('span', null, an ? textAn : textAus);
  var sch = h('span', { class: 'nw-schalter' + (an ? ' nw-an' : ''), 'aria-hidden': 'true' }, h('i'));
  var z = h('button', { type: 'button', class: 'nw-zeile' + (an ? '' : ' nw-aus'), role: 'switch', 'aria-checked': String(an) },
    zeilenSym(an ? symAn : symAus), h('div', null, titelEl, unter ? h('small', null, unter) : null), sch);
  z.addEventListener('click', function () {
    umschalten(); an = !!holen();
    titelEl.textContent = an ? textAn : textAus;
    sch.classList.toggle('nw-an', an); z.classList.toggle('nw-aus', !an); z.setAttribute('aria-checked', String(an));
  });
  return z;
}
function tonZeile(A, unter) {
  var d = A.d;
  return schalterZeile('🔊', '🔇', 'Sonidos activados', 'Sonidos desactivados', unter, function () { return d.einst.ton; }, function () { d.einst.ton = !d.einst.ton; A.klangEinst(); A.speichere(); });
}
function musikZeile(A, unter) {
  var d = A.d;
  return schalterZeile('🎵', '🔕', 'Música activada', 'Música desactivada', unter, function () { return d.einst.musik; }, function () { d.einst.musik = !d.einst.musik; A.klangEinst(); A.speichere(); });
}
function pause(A) {
  blatt(A, [h('div', { class: 'nw-menue-liste' },
      zeile('▶️', 'Seguir jugando', null, function () { A.blattZu(); }, 'nw-zeile-haupt'),
      zeile('🔁', 'Reiniciar nivel', 'Este intento no cuenta', function () { A.blattZu(); A.neuAnfangen(); }),
      zeile('🗺️', 'Al mapa', 'Tu partida queda guardada', function () { A.blattZu(); A.zeigeKarte(); }),
      tonZeile(A, null),
      musikZeile(A, null),
      zeile('❓', 'Cómo se juega', null, function () { soGehts(A); }))], false, { text: 'Pausa' });
}
function einstellungen(A) {
  var d = A.d;
  blatt(A, [h('div', { class: 'nw-menue-liste' },
      tonZeile(A, 'Toca para cambiar'),
      musikZeile(A, 'Suave música de caja musical en los niveles'),
      schalterZeile('📳', '📴', 'Vibración activada', 'Vibración desactivada', 'El teléfono vibra un poco con las grandes explosiones', function () { return d.einst.wackeln; }, function () { d.einst.wackeln = !d.einst.wackeln; A.speichere(); }),
      zeile('📊', 'Mis estadísticas', null, function () { zahlen(A); }),
      zeile('❓', 'Cómo se juega', null, function () { soGehts(A); }),
      zeile('♻️', '↺ Borrar progreso', 'Empezar de cero: pregunta antes y luego puedes usar “↩ Deshacer”', function () { vonVorn(A); }, 'nw-zeile-leise'))], false, { text: 'Ajustes', art: 'blau' });
}
function zahlen(A) {
  var d = A.d, s = d.stat;
  blatt(A, [
    h('div', { class: 'nw-zahlen' },
      h('div', null, h('b', null, String(d.level - 1)), h('small', null, 'Niveles superados')),
      h('div', null, h('b', null, zahl(sterneGesamt(d))), h('small', null, 'Estrellas')),
      h('div', null, h('b', null, zahl(s.zuege || 0)), h('small', null, 'Jugadas hechas')),
      h('div', null, h('b', null, zahl(s.sonder || 0)), h('small', null, 'Especiales creados')),
      h('div', null, h('b', null, zahl(s.kombis || 0)), h('small', null, 'Combos especiales')),
      h('div', null, h('b', null, String(s.besteKaskade || 0) + '×'), h('small', null, 'cadena más larga')),
      h('div', null, h('b', null, zahl(s.paeckchen || 0)), h('small', null, 'Paquetes entregados')),
      h('div', null, h('b', null, zahl(s.besterPunkte || 0)), h('small', null, 'mejor puntuación'))),
    knopf('Cerrar', 'nw-grau nw-breit', function () { A.blattZu(); })], false, { text: 'Mis estadísticas', art: 'gold' });
}
function vonVorn(A) {
  blatt(A, [
    h('p', { class: 'nw-mitte-text' }, 'Volverás a empezar en el nivel 1: se borran todos los niveles, estrellas, monedas y extras. Justo después puedes recuperarlo todo con “↩ Deshacer”.'),
    knopf('Sí, empezar desde cero', 'nw-lila nw-breit', function () { A.blattZu(); A.vonVorn(); }),
    knopf('No, mejor no', 'nw-grau nw-breit', function () { A.blattZu(); })], true, { text: '¿Empezar de nuevo?', art: 'blau' });
}
function soGehts(A) {
  var px = 96;
  function erkl(art, f, titel, text) { return h('div', { class: 'nw-erkl' }, h('img', { src: B.symbolUrl(art, f, px), alt: '' }), h('p', null, h('b', null, titel), ' – ', text)); }
  blatt(A, [
    h('p', { class: 'nw-mitte-text' }, 'Desliza una golosina hacia su vecina. Si quedan 3 iguales en línea, desaparecen y caen nuevas desde arriba. ¡Cumple el objetivo de arriba antes de quedarte sin jugadas!'),
    h('h3', null, 'Piezas especiales'),
    erkl('waag', 0, 'Rayado', '4 en línea. Barre toda una fila – en la dirección de las rayas.'),
    erkl('knall', 3, 'Petardo dulce', 'Combinaciones en forma de L o T. Revienta todo a su alrededor.'),
    erkl('hummel', 2, 'Abejorro', '4 en cuadrado. Vuela justo adonde lo necesitas.'),
    erkl('lolli', 0, 'Pirulí arcoíris', '5 en línea. Cámbialo por una golosina – desaparecen todas las de ese tipo. Lo que esté justo al lado también recibe un golpe, y a Don Agrio le cae un rayo.'),
    h('p', { class: 'nw-tipp-zeile' }, h('b', null, 'Intercambiar dos especiales'), ' da un efecto enorme – ¡prueba todas las mezclas!'),
    h('h3', null, 'Obstáculos'),
    erkl('kandis', 2, 'Terrón de azúcar', 'Se rompe cuando desaparece una combinación justo al lado. Los bloques gruesos necesitan varios golpes.'),
    h('div', { class: 'nw-erkl' }, h('img', { src: B.sirupUrl(px), alt: '' }), h('p', null, h('b', null, 'Almíbar'), ' – se pega debajo de las piezas. Haz combinaciones ahí y desaparece.')),
    erkl('watte', 0, 'Algodón de azúcar', 'Atrapa una golosina. Se deshace cuando esa pieza entra en una combinación o recibe un golpe.'),
    erkl('karamell', 0, 'Caramelo', 'Crece si en una jugada no quitas nada. Las combinaciones al lado lo limpian.'),
    erkl('paeck', 0, 'Paquetes', 'Llévalos hasta abajo, a las flechas verdes.'),
    erkl('glas', 0, 'Abejita en un tarro de miel', 'Haz una combinación justo al lado: la abejita queda libre y vuela hacia Zumbita.'),
    h('h3', null, 'Estrellas'),
    h('p', { class: 'nw-tipp-zeile' }, h('b', null, '⭐ Muchos puntos o mucha rapidez'), ' – ganas estrellas por puntos y por jugadas de sobra: si te sobra un cuarto de las jugadas son 2 estrellas; si te sobra la mitad, 3 estrellas.'),
    h('h3', null, 'Ayudas'),
    h('p', { class: 'nw-tipp-zeile' }, h('b', null, '🍀 Nivel de la suerte'), ' – una vez por mundo: el tablero está lleno de piezas especiales y bolsas sorpresa. ¡Haz que todo estalle!'),
    h('p', { class: 'nw-tipp-zeile' }, h('b', null, 'Ayudas: '), '🥄 La cuchara saca una pieza, 🧹 la escoba barre una fila, 🔄 el cambio funciona aunque no haya combinación. Si un nivel no sale varias veces, Zumbita te ayuda sola con jugadas extra.'),
    h('p', { class: 'nw-mitte-text nw-leise-text' }, 'Sin esperas, sin anuncios, nada que comprar – las monedas solo se ganan jugando.'),
    knopf('¡Entendido!', 'nw-gruen nw-breit', function () { A.blattZu(); })], false, { text: 'Cómo se juega' });
}

/* ═════════ Naschladen ═════════ */
function laden(A, fokus, danach) {
  var d = A.d, innen = null;
  function inhalt() {
    var liste = WAREN.map(function (w) {
      var hat = d.vorrat[w.id] || 0, kann = d.muenzen >= w.preis;
      return h('div', { class: 'nw-zeile nw-ware' + (fokus === w.id ? ' nw-fokus' : '') },
        h('span', { class: 'nw-zeile-sym' }, wareBild(w, 72)),
        h('div', null, w.name, h('small', null, w.text + ' Tienes: ' + hat)),
        knopf([emo('🪙'), ' ' + w.preis], kann ? 'nw-gelb nw-klein nw-preis' : 'nw-grau nw-klein nw-preis', function () {
          if (d.muenzen < w.preis) { A.toast('Aún no tienes monedas suficientes – cada nivel superado te da algunas.'); return; }
          d.muenzen -= w.preis; d.vorrat[w.id] = (d.vorrat[w.id] || 0) + 1; A.klang.spiele('muenze'); A.speichere();
          if (danach) danach();
          male();
        }));
    });
    return [h('div', { class: 'nw-geldbeutel' }, 'Tienes ', emo('🪙'), h('b', null, zahl(d.muenzen)), ' monedas'),
      h('div', { class: 'nw-menue-liste' }, liste),
      h('p', { class: 'nw-mitte-text nw-leise-text' }, 'Aquí solo pagas con monedas del juego – nunca con dinero real.'),
      knopf('Listo', 'nw-grau nw-breit', function () { A.blattZu(); })];
  }
  /* nach einem Kauf nur den Inhalt neu malen – das Fenster bleibt stehen und die Liste an ihrer Stelle */
  function male() {
    if (innen && innen.isConnected) {
      var st = innen.scrollTop; innen.textContent = '';
      inhalt().forEach(function (k) { innen.appendChild(k); });
      innen.scrollTop = st; return;
    }
    innen = blatt(A, inhalt(), false, { text: 'Tienda dulce', art: 'gold' });
  }
  male();
}

/* ═════════ Truhe / Geschenk ═════════ */
function truhe(A, titel, sym, gaben, fertig) {
  var liste = h('div', { class: 'nw-belohnung', style: { minHeight: '40px' } });
  /* auf der Banderole ohne das Emoji vorn (das große 3D-Bild darunter zeigt es ja) */
  var kurz = String(titel).replace(/^[^A-Za-z0-9ÄÖÜäöüÁÉÍÓÚÑáéíóúñ¡¿]+/, '') || titel;
  var b = blatt(A, [h('div', { class: 'nw-truhe-auf' }, emo(sym)), liste,
    knopf('¡Genial, gracias!', 'nw-gruen nw-breit', function () { A.blattZu(); if (fertig) fertig(); })], true, { text: kurz, art: 'gold' });
  A.klang.spiele('neu');
  gaben.forEach(function (g, k) { setTimeout(function () { liste.appendChild(h('span', null, g)); A.klang.spiele(k % 2 ? 'muenze' : 'stern', { nr: k }); }, 600 + k * 260); });
  return b;
}

NT.seiten = { karte: karte, info: info, gewonnen: gewonnen, verloren: verloren, pause: pause, einstellungen: einstellungen, soGehts: soGehts, laden: laden, truhe: truhe, blatt: blatt,
  WAREN: WAREN, ware: ware, sterneGesamt: sterneGesamt, summsi: summsi, knopf: knopf, weltFarben: weltFarben };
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
    A.zeigeKarte = function (opt) { if (d.lauf && d.lauf.S && d.lauf.S.ende) d.lauf = null; A.zeige(Se.karte(A, opt), 'karte'); farben(d.level); };
    A.zeigeInfo = function (n) {
      if (d.lauf && d.lauf.n !== n && d.lauf.S && !d.lauf.S.ende) {
        /* ein anderes Level ist angefangen – es wird beiseitegelegt */
        A.toast('Se cerró tu nivel ' + d.lauf.n + ' sin terminar.');
      }
      d.lauf = null; A.speichereBald();
      A.zeige(Se.info(A, n), 'info'); farben(n);
    };
    function farben(n) { var w = Wt.welt(n); wurzel.style.setProperty('--wa', w.a); wurzel.style.setProperty('--wb', w.b); wurzel.style.setProperty('--wc', w.c); kulisse(n); }
    /* Welt-Bilder aus Blender (Landschaft + Wahrzeichen) – kommen als eigene Datei nach; bis dahin malt das Spiel selbst */
    var bildCache = {};
    function weltBild(id, art) {
      var WB = NT.weltBilder && NT.weltBilder[id];
      if (!WB || !WB[art]) return null;
      var k = id + ':' + art, im = bildCache[k];
      if (!im) {
        im = bildCache[k] = new Image(); im.decoding = 'async';
        im.onload = function () { kulisseSchl = ''; kulisse(); if (A.brett) A.brett.layout(); };
        im.src = WB[art];
      }
      return im.complete && im.naturalWidth ? im : null;
    }
    A.weltBild = weltBild;
    function bilderDa() { if (!wurzel.isConnected) { window.removeEventListener('nw-weltbilder', bilderDa); return; } kulisseSchl = ''; kulisse(); if (A.brett) A.brett.layout(); kartenbilderDa(); if (startBild) startHintergrund(); }
    window.addEventListener('nw-weltbilder', bilderDa);
    /* Kartenbilder (eigene Datei, kommen nach): ist gerade die Karte offen, an derselben Stelle neu malen */
    function kartenbilderDa() {
      if (!wurzel.isConnected) { window.removeEventListener('nw-kartenbilder', kartenbilderDa); return; }
      if (A.ort !== 'karte' || !A.seite || A.seite.querySelector('.nw-fliegt')) return;
      var st = A.seite.scrollTop; A.zeigeKarte({ halten: st });
    }
    window.addEventListener('nw-kartenbilder', kartenbilderDa);
    /* Landschaft der Welt – nur neu malen, wenn Welt oder Größe sich ändern */
    var kulisseSchl = '', kulisseN = 1, kulisseUhr = 0;
    function kulisse(n) {
      if (n) kulisseN = n;
      var r = wurzel.getBoundingClientRect(); if (!r.width || !r.height || !NT.kulisse) return;
      var q = Math.min(1.5, window.devicePixelRatio || 1), w = Math.round(r.width * q), hh = Math.round(r.height * q), wi = Wt.weltVon(kulisseN);
      var welt = Wt.welt(kulisseN), im = weltBild(welt.id, 'hg');
      var schl = wi + ':' + w + 'x' + hh + (im ? ':bild' : '');
      wurzel.classList.toggle('nw-mitbild', !!im);
      if (schl === kulisseSchl) return;
      kulisseSchl = schl;
      kulisseCv.width = w; kulisseCv.height = hh;
      if (im) {
        /* füllend, waagerecht mittig; ist das Bild höher als der Schirm, bleibt der Himmel oben eher sichtbar */
        var s = Math.max(w / im.naturalWidth, hh / im.naturalHeight), dw = im.naturalWidth * s, dh = im.naturalHeight * s;
        var c = kulisseCv.getContext('2d');
        c.drawImage(im, (w - dw) / 2, 0.3 * (hh - dh), dw, dh);
        return;
      }
      try { NT.kulisse.male(kulisseCv, welt, wi % Wt.WELTEN.length + 1); } catch (e) { /* Landschaft ist nur Schmuck */ }
    }
    /* 19.12.: alles Gemerkte frisch malen (Naschereien, Landschaft, Spielfeld) – nach dem Zurückkommen aus dem Hintergrund
       können die alten Bilder leer sein. Kurz danach wird noch dreimal nachgeschaut, weil manche Handys erst verspätet löschen. */
    var heilUhren = [];
    A.bilderNeu = function () {
      if (!wurzel.isConnected) return;
      B.vorratLeeren(); kulisseSchl = ''; kulisse();
      if (A.brett) A.brett.neuMalen();
    };
    A.bilderPruefen = function () {
      if (!wurzel.isConnected || document.hidden || !(B.vorratLeer() || (kulisseSchl && B.leer(kulisseCv)))) return false;
      A.bilderNeu(); return true;
    };
    function bilderAuffrischen() {
      A.bilderNeu();
      heilUhren.forEach(clearTimeout);
      heilUhren = [250, 1000, 3000].map(function (ms) { return setTimeout(A.bilderPruefen, ms); });
    }
    kulisseCv.addEventListener('contextrestored', function () { A.bilderNeu(); });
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
      K.heile(d.lauf.S);
      spielSeite(d.lauf, LH);
    };
    function spielSeite(lauf, LH) {
      if (A.brett) { A.brett.stop(); A.brett = null; }
      B.vorratLeeren(); if (B.leer(kulisseCv)) kulisseSchl = '';   /* jedes Level fängt mit frischen Bildern an */
      farben(lauf.n);
      var br = NT.Brett(A, { S: lauf.S, L: LH, n: lauf.n, get uebrig() { return lauf.uebrig; }, set uebrig(v) { lauf.uebrig = v; }, get gekauft() { return 5 * (lauf.plusGekauft || 0); } }, {
        ende: function (art, uebrig) { levelEnde(lauf, LH, art, uebrig); },
        menue: function () { Se.pause(A); }
      });
      A.zeige(br.el, 'spiel');
      A.brett = br;
      klangEinst();
    }
    A.neuAnfangen = function () { if (!d.lauf) return; var n = d.lauf.n; d.lauf = null; A.zeigeInfo(n); };
    A.plusZuege = function (n) { ueberZu(); A.ort = 'spiel'; wurzel.setAttribute('data-ort', 'spiel'); if (A.brett) { A.brett.weiter(); A.brett.plusZuege(n); } klangEinst(); };   /* weiter(): war die App am Level-Ende im Hintergrund, steht das Feld noch auf Pause */

    /* ───── Ende eines Levels ───── */
    function levelEnde(lauf, LH, art, uebrig) {
      var n = lauf.n, S = lauf.S;
      /* Nicht doppelt zählen, falls mit +5 weitergespielt wird: merken, was schon gutgeschrieben ist. Die Zähler selbst bleiben
         stehen – an S.z.paeckchen hängt das Level-Ziel (bis 20.12. stand es danach auf 0, und das Level war unlösbar). */
      var schon = S.gebucht || { zuege: 0, sonder: 0, kombis: 0, paeckchen: 0 };
      S.gebucht = { zuege: S.gemacht, sonder: S.z.sonder, kombis: S.z.kombis, paeckchen: S.z.paeckchen };
      for (var was in S.gebucht) d.stat[was] += Math.max(0, S.gebucht[was] - schon[was]);
      d.stat.besteKaskade = Math.max(d.stat.besteKaskade, S.z.besteKaskade);
      if (art === 'sieg') {
        var gesamt = S.zuegeStart || LH.zuege, wert = Wt.sterneFuer(LH, gesamt, S.punkte, (uebrig || 0) - 5 * (lauf.plusGekauft || 0));
        var st = wert.n, alt = d.sterne[n] || 0, altPunkte = d.punkte[n] || 0, erst = n >= d.level;
        var belohnung = [], muenzen = erst ? 20 + 10 * st : 5 + 10 * Math.max(0, st - alt);
        d.sterne[n] = Math.max(alt, st); d.punkte[n] = Math.max(d.punkte[n] || 0, S.punkte);
        d.stat.besterPunkte = Math.max(d.stat.besterPunkte, S.punkte); d.stat.siege++;
        if (erst) d.level = n + 1;
        d.versuche[n] = 0;
        d.muenzen += muenzen; belohnung.push('🪙 +' + muenzen + ' monedas');
        if (LH.glueck && erst) { d.muenzen += 50; belohnung.push('🍀 Bonus de la suerte: 🪙 +50'); }
        /* Sterne-Truhe: alle 25 Sterne (seit die Konditorei weg ist, sind die Sterne dafür da) */
        var ges = Se.sterneGesamt(d);
        if (Math.floor(ges / 25) > d.sternTruhen) { d.sternTruhen = Math.floor(ges / 25); var g = gabe('stern' + d.sternTruhen, 1); d.muenzen += 60; belohnung.push('⭐ Cofre de estrellas: 🪙 +60 y ' + GABEN_NAME[g[0]]); }
        else if (st > alt) { var bisTruhe = 25 - ges % 25; belohnung.push('⭐ +' + (st - alt) + ' · quedan ' + bisTruhe + ' para el cofre de estrellas'); }
        d.lauf = null;
        A.speichere();
        A.ueber(Se.gewonnen(A, n, { sterne: st, punkte: S.punkte, uebrig: uebrig || 0, besteKaskade: S.z.besteKaskade, neuRekord: S.punkte > altPunkte && alt, vorher: alt, belohnung: belohnung,
          flott: wert.zuege > wert.punkte, naechster: st < 3 ? { stern: st + 1, punkte: LH.sterne[st - 1], zuege: Wt.zuegeFuer(st + 1, gesamt), gekauft: lauf.plusGekauft > 0 } : null }), 'ende');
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
        /* erst auf der Karte zum nächsten Level fliegen (nur wenn das wirklich das neue Level ist), dann die Seite davor */
        if (n + 1 === d.level) A.zeigeKarte({ flugVon: n, danach: function () { A.zeigeInfo(n + 1); } });
        else A.zeigeInfo(n + 1);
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
      var t = h('div', { class: 'nw-toast' }, 'Todo desde cero. ', h('button', { type: 'button', style: { marginLeft: '8px', padding: '4px 10px', borderRadius: '10px', background: '#fff', color: '#7a2a6a', fontWeight: '900' }, onclick: function () { var a = JSON.parse(alt); for (var k2 in d) delete d[k2]; for (var k3 in a) d[k3] = a[k3]; A.speichere(); t.remove(); A.zeigeKarte(); A.toast('¡Todo ha vuelto!'); } }, '↩ Deshacer'));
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
      else { A.klang.weiter(); bilderAuffrischen(); if (A.brett && A.ort === 'spiel') A.brett.weiter(); klangEinst(); }
    }
    document.addEventListener('visibilitychange', sichtbar);
    function wiederDa(ev) { if (ev.persisted) bilderAuffrischen(); }
    window.addEventListener('pageshow', wiederDa);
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
      var at = adventsTag(), gf = geschenkFaellig(), welt = Wt.welt(d.level), bisTruhe = 25 - Se.sterneGesamt(d) % 25;
      /* eigene 3D-Symbole (sobald das Bildblatt geladen ist – vorher das Emoji) */
      function mitBild(k, name) { if (k) k.bild = B.symUrl(name, 56); return k; }
      return [
        /* Umbau 17.12.: die Konditorei ist weg – die Karte (der Weg durch die Welten) ist jetzt die große Kachel */
        mitBild({ sym: '🗺️', text: 'Mapa', unter: welt.sym + ' ' + welt.name + ' · quedan ' + bisTruhe + ' ⭐ para el cofre', fn: function () { A.zeigeKarte(); }, farbe: ['#5fb8ff', '#2f7de0', '#1a4fa0'], titel: 'Todos los mundos y niveles: repite cualquier nivel superado' }, 'karte'),
        mitBild({ sym: at ? '🎄' : '🎁', text: at ? 'Adviento' : 'Regalo', unter: gf ? '¡te espera!' : 'otra vez mañana', punkt: gf, bleiben: true, fn: function (api2) { A.geschenk(function () { api2.setze({ kacheln: startKacheln(), pillen: startPillen() }); }); }, farbe: ['#ff8a5b', '#f0512a', '#a8300f'], titel: 'Un regalo cada día' }, at ? 'tanne' : 'truhe'),
        mitBild({ sym: '🛍️', text: 'Tienda dulce', unter: 'Gastar monedas', bleiben: true, fn: function (api2) { Se.laden(A, null, function () { api2.setze({ pillen: startPillen() }); }); }, farbe: ['#c58bff', '#8a4ff0', '#5a23a8'], titel: 'Extras por monedas del juego' }, 'tasche'),
        mitBild({ sym: '❓', text: 'Cómo se juega', unter: 'en pocas palabras', bleiben: true, fn: function () { Se.soGehts(A); }, farbe: ['#7fe07a', '#36b54a', '#1f7a2e'], titel: 'Cómo se juega La Dulcería' }, 'frage'),
        mitBild({ sym: '⚙️', text: 'Ajustes', unter: 'Sonido y progreso', bleiben: true, fn: function () { Se.einstellungen(A); }, farbe: ['#c9c2dc', '#8a7fae', '#4e4470'], titel: 'Sonidos, música, borrar progreso' }, 'zahnrad')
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
      startHintergrund();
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
      /* erste Kachel (die Karte): ganze Breite, golden */
      '.sb-nasch .sb-kacheln .sb-kachel:last-child{grid-column:auto}' +
      '.sb-nasch .sb-kacheln .sb-kachel:first-child{grid-column:1/-1;background:linear-gradient(180deg,rgba(120,70,20,.85),rgba(60,28,8,.9));border-color:rgba(255,214,130,.55);box-shadow:0 8px 22px rgba(0,0,0,.42),0 0 18px rgba(255,190,90,.25),inset 0 1px 0 rgba(255,240,200,.35)}' +
      /* Teil 2, zweite Runde: hinter dem Startbild liegt die Landschaft der Welt, in der man gerade ist (weich verwischt,
         abends abgedunkelt) – statt eines flachen Lila-Verlaufs. Fehlt das Bild noch, bleibt der Verlauf. */
      '.sb-nasch.sb-nw-mitbild .sb-grund::before{content:"";position:absolute;inset:-40px;background:var(--sbw) 50% 38%/cover no-repeat;filter:blur(8px) saturate(1.3) brightness(.82);animation:sbNwBild .9s ease-out both}' +
      '.sb-nasch.sb-nw-mitbild .sb-grund::after{background:radial-gradient(85% 50% at 50% 30%,rgba(120,40,150,0),rgba(40,10,70,.32) 60%,rgba(16,4,30,.82) 100%),linear-gradient(rgba(16,4,30,0) 55%,rgba(16,4,30,.6)),' +
        'radial-gradient(circle at 18% 20%,rgba(255,214,140,.2) 0,rgba(255,214,140,0) 9%),radial-gradient(circle at 84% 30%,rgba(255,150,210,.18) 0,rgba(255,150,210,0) 11%)}' +
      '@keyframes sbNwBild{from{opacity:0}}' +
      '@media (prefers-reduced-motion:reduce){.sb-nasch.sb-nw-mitbild .sb-grund::before{animation:none}}';
    /* das Bild der aktuellen Welt hinter das Startbild legen (kommt die Bilder-Datei später, dann eben dann) */
    function startHintergrund() {
      var sb = wurzel.querySelector('.sb-nasch'), gr = sb && sb.querySelector('.sb-grund'), WB = NT.weltBilder && NT.weltBilder[Wt.welt(d.level).id];
      if (!gr || !WB || !WB.hg) return;
      gr.style.setProperty('--sbw', 'url("' + WB.hg + '")'); sb.classList.add('sb-nw-mitbild');
    }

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
      weiter: function () { groesse(); bilderAuffrischen(); if (A.brett && A.ort === 'spiel') A.brett.weiter(); klangEinst(); },
      stop: function () {
        if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); }
        A.speichere();
        if (A.brett) A.brett.stop();
        A.klang.musikStop(); clearInterval(wacht);
        if (ro) ro.disconnect(); else window.removeEventListener('resize', groesse);
        document.removeEventListener('visibilitychange', sichtbar); window.removeEventListener('pageshow', wiederDa); heilUhren.forEach(clearTimeout);
        document.removeEventListener('keydown', taste);
        window.removeEventListener('pagehide', A.speichere);
        window.removeEventListener('nw-weltbilder', bilderDa);
        window.removeEventListener('nw-kartenbilder', kartenbilderDa);
      }
    };
    api.destroy = api.stop;
    api._A = A;   /* nur für die Prüfseite */
    A.mitStart = startDa(); A.zumStart = zumStart;
    A.zeigeKarte();
    zeigeStartbild();
    /* Umbau 17.12.: Summsis Konditorei gibt es nicht mehr. Wer dort gebaut hat, bekommt dafür einmal Münzen –
       30 je gebauter Stufe (ein ganzer Laden hatte 36 Stufen). Die Sterne bleiben alle erhalten. */
    if (!d.kondErsatz) {
      var kk = d.kond || {}, stufen = (kk.nr | 0) * 36;
      for (var sid in (kk.st || {})) stufen += Math.min(3, kk.st[sid] | 0);
      d.kondErsatz = 1;
      if (stufen > 0) {
        var ersatz = stufen * 30;
        d.muenzen += ersatz; A.speichere();
        setTimeout(function () {
          if (!wurzel.isConnected) return;
          Se.truhe(A, '🏰 ¡Gracias por construir!', '🪙', ['La pastelería de Zumbita ha cerrado.', 'Por todo lo que construiste:', '🪙 +' + ersatz + ' monedas', '⭐ Conservas todas tus estrellas: ahora cada 25 estrellas te dan un cofre de estrellas.'],
            function () { if (startBild && startBild.offen()) startBild.setze({ kacheln: startKacheln(), pillen: startPillen() }); });
        }, 700);
      } else A.speichereBald();
    }
    return api;
  }
};
})();
