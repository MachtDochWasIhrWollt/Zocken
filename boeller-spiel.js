/* Böller-Brigade – ein eigenes Ballerspiel mit viel Feuerwerk.
   Die Grummel wollen das Fest verderben: Horde um Horde kommt die Straße entlang, am Ende jedes Levels wartet ein Endgegner.
   Man schiebt seine Truppe nur nach links und rechts – geschossen wird von selbst (bunte Feuerwerks-Raketen).
   Blaue Tore machen die Truppe größer, rote kleiner (anschießen macht sie besser), Fässer knallen, Kisten bringen Verstärkung.
   Stärker wird man nur durch Erfahrung: jede Runde bringt Erfahrung (auch eine verlorene), jeder Rang macht die Brigade stärker
   und schaltet neue Fähigkeiten frei. Kein Laden, kein Geld. Endlos viele Level (zehn Welten, danach Runde 2, 3 …) und ein Endlos-Lauf.
   Alles wird im Spiel gezeichnet, Töne werden live erzeugt, nichts geht ins Internet.
   Start: window.BoellerBrigade.start(platz, { speicher, heim, onNext }) */
(function () {
'use strict';

var SCHRIFT = 'ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif';
var EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';
var BUNT = ['#ff4d4d', '#ffd23f', '#3ddc97', '#4dc3ff', '#b06bff', '#ff7ad9', '#ff9f40', '#ffffff', '#7dff6a'];
var STEIG = 1.075;          /* so viel stärker wird jeder Rang – und so viel zäher jedes Level */
var VZ = 24;                /* Raketen-Tempo (Einheiten pro Sekunde) */
var SICHT = 46;             /* so weit voraus tauchen Dinge auf */
var E_TEMPO = 1.2;          /* so schnell laufen die Grummel auf einen zu */

/* ================= Hilfen ================= */
function rng(a) { a = a >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function waehle(r, gew) { var s = 0, k; for (k in gew) s += gew[k]; var x = r() * s; for (k in gew) { x -= gew[k]; if (x < 0) return k; } return k; }
function fmt(n) { return Math.round(n).toLocaleString('de-DE'); }
function hexRgb(h) { var v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; }
function mische(a, b, t) { var x = hexRgb(a), y = hexRgb(b); return 'rgb(' + Math.round(x[0] + (y[0] - x[0]) * t) + ',' + Math.round(x[1] + (y[1] - x[1]) * t) + ',' + Math.round(x[2] + (y[2] - x[2]) * t) + ')'; }

/* ================= Welten ================= */
var WELTEN = [
  { n: 'Festwiese', s: '🌳', h: ['#120c34', '#3e2466', '#b7557c'], b: ['#2f7a3a', '#276a31'], st: ['#6b5a4a', '#615142'], ra: '#f2e2b8', d: ['baum', 'lampion'], g: '#8a76b8', boss: { n: 'Grummel-Bär', e: '🐻' } },
  { n: 'Wüstenfest', s: '🏜️', h: ['#1c1036', '#6e3456', '#ee8a4b'], b: ['#d9a55b', '#cd984f'], st: ['#8a6a48', '#806142'], ra: '#fff0c8', d: ['kaktus', 'fels'], g: '#b0785e', boss: { n: 'Kaktus-Koloss', e: '🌵' } },
  { n: 'Schneefeld', s: '❄️', h: ['#05142b', '#123a5c', '#3a7a8f'], b: ['#e8f0f7', '#dbe5ef'], st: ['#9aa9b8', '#909fae'], ra: '#ffffff', d: ['tanne', 'schneemann'], g: '#6a8fbe', boss: { n: 'Eis-Brummer', e: '🥶' }, schnee: true },
  { n: 'Vulkanpfad', s: '🌋', h: ['#0c0408', '#330b10', '#8a2a10'], b: ['#3a2a28', '#332523'], st: ['#4a3430', '#422e2b'], ra: '#ff7a2a', d: ['fels', 'lava'], g: '#9a5a48', boss: { n: 'Lava-Grummel', e: '🔥' } },
  { n: 'Zuckerland', s: '🍭', h: ['#22124a', '#743a88', '#ff9ac8'], b: ['#ffc2e0', '#f9b4d6'], st: ['#b98ad6', '#b081cd'], ra: '#ffffff', d: ['lolli', 'zuckerstange'], g: '#c96aa6', boss: { n: 'Kaugummi-Klops', e: '🍬' } },
  { n: 'Neonstadt', s: '🌃', h: ['#04051a', '#121840', '#3a2a7a'], b: ['#2a2a38', '#252532'], st: ['#3a3a4c', '#353546'], ra: '#3df0ff', d: ['haus', 'laterne'], g: '#7a7ab0', boss: { n: 'Blech-Brummer', e: '🤖' } },
  { n: 'Herbstwald', s: '🍂', h: ['#160c26', '#552838', '#e07a3a'], b: ['#8a5a2a', '#805226'], st: ['#6a5040', '#62493a'], ra: '#ffcf7a', d: ['herbstbaum', 'kuerbis'], g: '#a8745a', boss: { n: 'Kürbis-König', e: '🎃' } },
  { n: 'Jahrmarkt', s: '🎡', h: ['#100828', '#36185a', '#a03a7a'], b: ['#3a7a4a', '#347044'], st: ['#7a5a6a', '#715364'], ra: '#ffe27a', d: ['bude', 'lampion'], g: '#9a6aae', boss: { n: 'Riesen-Teddy', e: '🧸' } },
  { n: 'Sternenbahn', s: '🪐', h: ['#000006', '#08082a', '#2a1a5a'], b: ['#24244a', '#1f1f42'], st: ['#4a4a7a', '#434372'], ra: '#c0a0ff', d: ['planet', 'kristall'], g: '#6a96aa', boss: { n: 'Mond-Monster', e: '🌝' } },
  { n: 'Kristallhöhle', s: '💎', h: ['#020814', '#0a2a4a', '#1a5a7a'], b: ['#1a3a4a', '#173544'], st: ['#2a4a5a', '#264454'], ra: '#7af0ff', d: ['kristall', 'fels'], g: '#5a9ab0', boss: { n: 'Kristall-Krake', e: '🐙' } }
];
var MODS = [
  { id: 'fass', n: 'Fass-Allee', s: '🛢️' },
  { id: 'riesen', n: 'Riesen-Horde', s: '🦣' },
  { id: 'flitz', n: 'Flitzer-Alarm', s: '💨' },
  { id: 'tore', n: 'Tor-Party', s: '🚪' },
  { id: 'kisten', n: 'Kisten-Regen', s: '📦' },
  { id: 'zwilling', n: 'Doppel-Boss', s: '👯' }
];

/* ================= Gegner und Fähigkeiten ================= */
var TYP = {
  g: { n: 'Grummel', hp: 5, r: 0.085, kill: 1, xp: 1, spd: 0, gr: 1 },
  f: { n: 'Flitzer', hp: 3, r: 0.075, kill: 1, xp: 1, spd: 2.2, gr: 0.85 },
  b: { n: 'Brummer', hp: 30, r: 0.15, kill: 3, xp: 5, spd: -0.5, gr: 1.75 },
  k: { n: 'Koloss', hp: 120, r: 0.23, kill: 6, xp: 18, spd: -0.9, gr: 2.6 },
  m: { n: 'Riese', hp: 500, r: 0.34, kill: 15, xp: 60, spd: -1.1, gr: 3.6 }
};
var FAEHIG = [
  { r: 1, s: '🎆', n: 'Feuerwerks-Truppe', t: 'Deine Schützen schießen von selbst bunte Raketen.' },
  { r: 2, s: '🎇', n: 'Doppelknaller', t: 'Raketen fliegen öfter im Doppelpack – 20 % mehr Schüsse.' },
  { r: 4, s: '💥', n: 'Kracher', t: 'Jeder Treffer knallt auch auf die Grummel daneben.' },
  { r: 6, s: '🛡️', n: 'Schutzschild', t: 'Die ersten 10 Treffer jeder Runde prallen ab.' },
  { r: 8, s: '🌠', n: 'Sternregen', t: 'Alle 14 Sekunden regnet es Sterne auf alle Grummel.' },
  { r: 10, s: '➕', n: 'Verstärkung', t: 'Alle 8 Sekunden läuft ein Schütze dazu.' },
  { r: 12, s: '🎯', n: 'Durchschlag', t: 'Raketen fliegen durch den ersten Grummel durch.' },
  { r: 15, s: '🍀', n: 'Torglück', t: 'Blaue Tore geben mehr, rote nehmen weniger.' },
  { r: 18, s: '🚀', n: 'Mega-Rakete', t: 'Alle 7 Sekunden fliegt eine Riesen-Rakete auf den Stärksten.' },
  { r: 22, s: '🌈', n: 'Regenbogen-Raketen', t: '10 % mehr Feuerkraft – und es sieht toll aus.' },
  { r: 25, s: '👑', n: 'Goldene Brigade', t: 'Goldene Helme und 5 Schützen mehr zum Start.' },
  { r: 30, s: '🏅', n: 'Feuerwerks-Meister', t: 'Verstärkung kommt doppelt, 15 % mehr Feuerkraft.' },
  { r: 40, s: '🎖️', n: 'Orden der Funken', t: 'Ab jetzt alle 10 Ränge noch einmal 10 % mehr Feuerkraft.' }
];
function werte(r) {
  var w = { r: r };
  w.start = 6 + Math.floor(Math.sqrt(r) * 2.6) + (r >= 25 ? 5 : 0);
  w.dmg = Math.pow(STEIG, r - 1) * (r >= 22 ? 1.1 : 1) * (r >= 30 ? 1.15 : 1) * (r >= 40 ? Math.pow(1.1, Math.floor((r - 30) / 10)) : 1);
  w.rate = 1.6 * (1 + Math.min(0.6, 0.012 * (r - 1))) * (r >= 2 ? 1.2 : 1);
  w.range = Math.min(26, 18 + r * 0.12);
  w.doppel = r >= 2; w.kracher = r >= 4; w.schild = r >= 6 ? 10 : 0; w.stern = r >= 8;
  w.verst = r >= 10 ? (r >= 30 ? 2 : 1) : 0; w.durch = r >= 12 ? 1 : 0; w.glueck = r >= 15; w.mega = r >= 18; w.bunt = r >= 22; w.gold = r >= 25;
  return w;
}
function noetig(r) { return Math.round(105 + 20 * r); }          /* Erfahrung bis zum nächsten Rang */
function lvXp(n) { return 100 + 20 * n; }                       /* so viel Erfahrung bringt ein ganzes Level */
function staerke(n) { return Math.pow(BAL.steigG, n - 1) * clamp(0.45 + 0.055 * n, 0.5, 1) * (1 + BAL.lin * Math.min(n, 60)); }   /* die ersten Level sind sanfter */
var BAL = { endlosM: 52, fairExp: 0.85, steigG: 1.085, lin: 0.008, bossLin: 0.035, horde: 1.4, boss: 340, plusA: 3, plusB: 1.2, mal: 12, zweiGut: 0.35, lad: 4, fass: 150 };   /* Stellschrauben (per Rechen-Spieler abgestimmt) */
function bossHp(n, gross) { return BAL.boss * staerke(n) * (1 + BAL.bossLin * Math.min(n, 100)) * (gross ? 1.6 : 1); }

/* ================= Level bauen (jedes Level ist immer gleich, Level 1 bis unendlich) ================= */
function levelInfo(n) {
  var w = (Math.ceil(n / 10) - 1) % WELTEN.length, r = rng(n * 977 + 31), mod = null;
  if (n >= 4 && n % 10 !== 0 && r() < 0.55) mod = MODS[Math.floor(r() * MODS.length)];
  if (mod && mod.id === 'zwilling' && n < 15) mod = MODS[0];
  return { n: n, w: w, welt: WELTEN[w], runde: Math.floor((n - 1) / 100) + 1, mod: mod, gross: n % 10 === 0 };
}
function welterName(info) { return info.welt.s + ' ' + info.welt.n + (info.runde > 1 ? ' ★' + info.runde : ''); }
function horde(r, e, at, menge, mod) {
  /* jede Horde bekommt eine feste „Stärke“ – egal ob viele kleine oder ein paar große Grummel */
  var budget = (10 + 5 * Math.sqrt(e)) * menge * TYP.g.hp * BAL.horde * clamp(0.6 + 0.08 * e, 0.6, 1);
  var pb = e >= 3 ? 0.06 + Math.min(0.06, e * 0.002) : 0, pk = e >= 8 ? 0.015 + Math.min(0.02, e * 0.0008) : 0, pf = e >= 5 ? 0.15 : 0;
  if (mod === 'riesen') { pb *= 2; pk *= 2.2; }
  if (mod === 'flitz') pf = 0.45;
  var kMax = e >= 8 ? Math.min(3, 1 + Math.floor(e / 40)) + (mod === 'riesen' ? 1 : 0) : 0, nk = 0, summe = 0, liste = [];
  var breite = 0.3 + r() * 0.5, mitte = (r() * 2 - 1) * (0.85 - breite);
  while (summe < budget && liste.length < 70) {
    var t = 'g', x = r();
    if (x < pk && nk < kMax && budget - summe > TYP.k.hp * 0.6) { t = 'k'; nk++; } else if (x < pk + pb && budget - summe > TYP.b.hp * 0.6) t = 'b'; else if (x < pk + pb + pf) t = 'f';
    summe += TYP[t].hp;
    liste.push({ t: t, x: clamp(mitte + (r() * 2 - 1) * breite, -0.92, 0.92), dz: 0 });
  }
  liste.forEach(function (g) { g.dz = r() * (3 + liste.length * 0.07); });
  return { art: 'horde', at: at, liste: liste };
}
function plusWert(e, f, glueck) { return Math.max(1, Math.round((BAL.plusA + BAL.plusB * Math.sqrt(e)) * f * (glueck ? 1.3 : 1))); }
function torPaar(r, e, at, gutStart, glueck) {
  function gut() {
    var a = waehle(r, { plus: 58, mal: BAL.mal, feuer: 15, tempo: 15 });
    if (a === 'plus') return { a: 'plus', v: plusWert(e, 0.7 + r() * 0.8, glueck) };
    if (a === 'mal') return { a: 'mal', v: r() < 0.82 ? 2 : 3 };
    if (a === 'feuer') return { a: 'feuer', v: 25 + 5 * Math.floor(r() * 3) };
    return { a: 'tempo', v: 20 + 5 * Math.floor(r() * 3) };
  }
  function schlecht() {
    if (r() < 0.65) return { a: 'minus', v: -Math.max(1, Math.round((2 + 1.2 * Math.sqrt(e)) * (0.6 + r() * 0.7) * (glueck ? 0.7 : 1))) };
    return { a: 'teil', v: 2 };
  }
  var a, b;
  if (gutStart) { a = { a: 'plus', v: plusWert(e, 1, glueck) }; b = { a: 'mal', v: 2 }; }
  else if (r() < BAL.zweiGut) { a = gut(); b = gut(); }
  else { a = gut(); b = schlecht(); }
  if (r() < 0.5) { var c = a; a = b; b = c; }
  return { art: 'tore', at: at, l: a, r: b };
}
function kiste(r, e, at, glueck) { return { art: 'kiste', at: at, x: (r() * 2 - 1) * 0.7, inhalt: r() < 0.72 ? 'truppe' : 'funken', wert: plusWert(e, 0.9 + r() * 0.5, glueck) }; }
function abschnitt(r, e, at, mod, plan, gew, glueck, zwang) {
  var art = zwang || waehle(r, gew), j;
  if (art === 'horde') { plan.push(horde(r, e, at, 0.8 + r() * 0.5, mod)); return at + 15 + r() * 6; }
  if (art === 'tore') { plan.push(torPaar(r, e, at, false, glueck)); return at + 12; }
  if (art === 'fass') {
    var k = 2 + Math.floor(r() * 3);
    for (j = 0; j < k; j++) plan.push({ art: 'fass', at: at + j * 2.2, x: (r() * 2 - 1) * 0.75 });
    plan.push(horde(r, e, at + 5, 0.7, mod)); return at + 18;
  }
  if (art === 'kiste') { plan.push(kiste(r, e, at, glueck)); if (r() < 0.5) plan.push(kiste(r, e, at + 3, glueck)); return at + 9; }
  plan.push(horde(r, e, at, 0.6, mod)); plan.push({ art: 'fass', at: at + 1.5, x: (r() * 2 - 1) * 0.7 }); plan.push(torPaar(r, e, at + 11, false, glueck));
  return at + 22;
}
function gewichte(mod) {
  var g = { horde: 40, tore: 22, fass: 12, kiste: 10, mix: 16 };
  if (mod === 'fass') g.fass = 34; if (mod === 'tore') g.tore = 44; if (mod === 'kisten') g.kiste = 30;
  return g;
}
function levelPlan(n, glueck) {
  var info = levelInfo(n), r = rng(n * 7919 + 17), plan = [], at = 12, mod = info.mod && info.mod.id, gew = gewichte(mod);
  if (n <= 3) { gew.fass = n === 1 ? 0 : 6; gew.mix = n === 1 ? 0 : 8; gew.kiste = 16; gew.tore = 28; }   /* zum Reinkommen: erst mal ohne Fass-Wände */
  var teile = 13 + Math.min(10, Math.floor(n / 5));
  plan.push(torPaar(r, n, at, true, glueck)); at += 14;
  for (var i = 0, ohne = 0; i < teile; i++) {
    var vorher = plan.length;
    at = abschnitt(r, n, at, mod, plan, gew, glueck, ohne >= 2 ? 'tore' : null);   /* spätestens jeder 3. Abschnitt hat Tore */
    ohne = plan.slice(vorher).some(function (p) { return p.art === 'tore'; }) ? 0 : ohne + 1;
    if (n >= 12 && i === Math.floor(teile / 2) && r() < 0.5) { plan.push({ art: 'riese', at: at, x: (r() * 2 - 1) * 0.4 }); at += 10; }
  }
  var boss = { art: 'boss', at: at + 6, zwei: mod === 'zwilling' };
  plan.push(boss);
  fairMachen(plan, n);
  return { info: info, plan: plan, laenge: at + 6 };
}
/* Fairness: Wie stark wäre die Truppe, wenn man immer das bessere Tor nimmt? Danach richten sich Horden und Endgegner –
   so wird kein Level durch Pech mit den Toren zur Wand und keins durch Glück zum Spaziergang. */
function kraftNach(n, t) {
  var n2 = n, m = 1;
  if (t.a === 'plus' || t.a === 'minus') n2 = n + t.v; else if (t.a === 'mal') n2 = n * t.v; else if (t.a === 'teil') n2 = Math.ceil(n / 2); else m = 1 + t.v / 100;
  return { n: Math.max(1, Math.min(999, n2)), m: m };
}
function kraftErwartet(n) { return 1.06 * (3.2 + 0.5 * Math.log(1 + n / 20) / Math.LN2); }   /* typische Stärke bei bester Tor-Wahl (ausgemessen über Level 1–400) */
function fairMachen(plan, n) {
  var reihe = plan.slice().sort(function (a, b) { return a.at - b.at; }), nI = werte(n).start, mI = 1;
  reihe.forEach(function (p) {
    if (p.art === 'tore') {
      /* gerechnet wird mit einem Spieler, der meistens (nicht immer) das bessere Tor nimmt */
      var a = kraftNach(nI, p.l), b = kraftNach(nI, p.r), wa = truppFaktor(a.n) * mI * a.m + a.n / 60, wb = truppFaktor(b.n) * mI * b.m + b.n / 60, c = wa >= wb ? a : b, d = c === a ? b : a;
      nI = Math.max(1, Math.round(0.75 * c.n + 0.25 * d.n)); mI *= 0.75 * c.m + 0.25 * d.m;
    } else if (p.art === 'kiste' && p.inhalt === 'truppe') nI = Math.min(999, nI + p.wert);
    else if (p.art === 'horde' || p.art === 'riese' || p.art === 'boss') { p.kraft = truppFaktor(nI) * mI; p.hpM = clamp(Math.pow(p.kraft / ((p.art === 'boss' ? 1.75 : 1) * kraftErwartet(n)), BAL.fairExp), 0.6, 1.5); }
  });
}
function planXp(plan) {
  var s = 0;
  plan.forEach(function (p) { if (p.art === 'horde') p.liste.forEach(function (g) { s += TYP[g.t].xp; }); else if (p.art === 'riese') s += TYP.m.xp; });
  return Math.max(1, s);
}
var xpCache = {};
function xpProEinheit(e) {   /* Endlos-Lauf: gleich viel Erfahrung pro Meter wie in einem Level */
  var k = Math.max(1, Math.round(e));
  if (!xpCache[k]) { var L = levelPlan(k); xpCache[k] = { f: 0.75 * lvXp(k) / planXp(L.plan), proM: lvXp(k) / L.laenge }; }
  return xpCache[k];
}

/* ================= Ein Lauf (die ganze Spiel-Logik, ohne Zeichnen – läuft auch im Rechen-Spieler) ================= */
var LEER = { boom: function () {}, ton: function () {}, toast: function () {}, aua: function () {} };
var ANLAUF_MAX = 5;
function neuerLauf(modus, n, rang, tf, zufall, anlauf) {
  var w = werte(rang);
  anlauf = Math.min(ANLAUF_MAX, anlauf || 0);
  if (anlauf) { w.dmg *= 1 + 0.12 * anlauf; w.start += 2 * anlauf; }   /* Anlauf-Bonus: nach jedem verlorenen Versuch etwas stärker */
  var G = { modus: modus, n: n, rang: rang, w: w, tf: tf || 1, t: 0, dist: 0, v: 0, vSoll: 6.2, rand: zufall || Math.random,
    tr: { n: w.start, x: 0, tx: 0, schild: w.schild, max: w.start }, gegner: [], tore: [], dinge: [], raketen: [], boss: [], fx: [],
    anlauf: anlauf, phase: 'lauf', ende: 0, xp: 0, kills: 0, emit: 0, feuerM: 1, tempoM: 1, funken: 0, sternT: 14, verstT: 8, megaT: 7, biss: 0,
    arena: false, bossDa: false, bosseTot: 0, cb: LEER, verlust: 0, toreGut: 0 };
  if (modus === 'level') {
    var L = levelPlan(n, w.glueck);
    G.info = L.info; G.plan = L.plan; G.laenge = L.laenge; G.pi = 0; G.xpF = 0.75 * lvXp(n) / planXp(L.plan); G.e = n;
  } else {
    G.e0 = Math.max(1, rang - 2); G.e = G.e0; G.plan = []; G.pi = 0; G.next = 12; G.planR = rng(Math.floor((zufall || Math.random)() * 1e9));
    G.info = levelInfo(1); G.xpF = xpProEinheit(G.e).f; G.welt = 0; G.rieseAt = 380;
    G.plan.push(torPaar(G.planR, G.e, 12, true, w.glueck)); G.next = 26;
  }
  return G;
}
function weltVon(G) { return G.modus === 'level' ? G.info.w : G.welt; }
function truppFaktor(n) { return 1 + 0.6 * Math.log(1 + n / 10) / Math.LN2; }   /* mehr Schützen = mehr Feuer, aber nicht grenzenlos */
function truppRadius(n) { return 0.055 * Math.sqrt(Math.min(n, 60)) + 0.07; }
function formation(n, out) {
  var m = Math.min(n, 60), R = 0.055 * Math.sqrt(m) + 0.02;
  for (var i = 0; i < m; i++) { var r = R * Math.sqrt((i + 0.5) / m), a = i * 2.39996323; out[i * 2] = Math.cos(a) * r; out[i * 2 + 1] = Math.sin(a) * r * 0.75; }
  return m;
}
var FORM = new Float32Array(120);

function endlosNachschub(G) {
  while (G.next - G.dist < SICHT + 4) {
    var e = G.e0 + G.next / BAL.endlosM, r = G.planR;
    if (G.next >= G.rieseAt) { G.plan.push({ art: 'riese', at: G.next, x: (r() * 2 - 1) * 0.4, krone: true }); G.next += 10; G.rieseAt += 400; continue; }
    var vorher = G.plan.length;
    G.next = abschnitt(r, e, G.next, null, G.plan, gewichte(null), G.w.glueck, (G.ohneTor || 0) >= 2 ? 'tore' : null);
    G.ohneTor = G.plan.slice(vorher).some(function (p) { return p.art === 'tore'; }) ? 0 : (G.ohneTor || 0) + 1;
  }
}
function spawnen(G) {
  if (G.modus === 'endlos') endlosNachschub(G);
  while (G.pi < G.plan.length && G.plan[G.pi].at - G.dist < SICHT) {
    if (G.plan[G.pi].art === 'boss' && (G.tore.some(function (g) { return !g.done; }) || G.dinge.some(function (d) { return !d.weg && d.z > -0.4; }))) break;   /* der Endgegner kommt erst, wenn die Straße frei ist */
    var p = G.plan[G.pi++], z = p.at - G.dist, e = G.modus === 'level' ? G.n : G.e0 + p.at / BAL.endlosM, s = staerke(e) * (p.hpM || 1), i;
    if (p.art === 'horde') {
      for (i = 0; i < p.liste.length; i++) { var g = p.liste[i], ty = TYP[g.t]; G.gegner.push({ t: g.t, x: g.x, z: z + g.dz, hp: ty.hp * s, max: ty.hp * s, ph: G.rand() * 6.28, blink: 0 }); }
    } else if (p.art === 'riese') G.gegner.push({ t: 'm', x: p.x, z: z, hp: TYP.m.hp * s, max: TYP.m.hp * s, ph: 0, blink: 0, krone: true });
    else if (p.art === 'tore') {
      var lad = BAL.lad * s;
      G.tore.push({ z: z, l: { a: p.l.a, v: p.l.v, lad: 0, schritt: lad, start: p.l.v }, r: { a: p.r.a, v: p.r.v, lad: 0, schritt: lad, start: p.r.v }, done: false, puls: 0 });
    } else if (p.art === 'fass') G.dinge.push({ art: 'fass', x: p.x, z: z, hp: 8 * s, max: 8 * s, s: s });
    else if (p.art === 'kiste') G.dinge.push({ art: 'kiste', x: p.x, z: z, hp: 20 * s, max: 20 * s, inhalt: p.inhalt, wert: p.wert });
    else if (p.art === 'boss') {
      var info = G.info, hp = bossHp(G.n, info.gross) * (p.hpM || 1), zz = clamp(z, 24, 30);
      if (p.zwei) {
        G.boss.push({ x0: -0.42, x: -0.42, z: zz, hp: hp * 0.6, max: hp * 0.6, r: 0.34, zt: 2.4, w: info.w, gross: false, blink: 0 });
        G.boss.push({ x0: 0.42, x: 0.42, z: zz + 1.5, hp: hp * 0.6, max: hp * 0.6, r: 0.34, zt: 3.6, w: (info.w + 3) % WELTEN.length, gross: false, blink: 0 });
      } else G.boss.push({ x0: 0, x: 0, z: zz, hp: hp, max: hp, r: info.gross ? 0.55 : 0.45, zt: 2.6, w: info.w, gross: info.gross, blink: 0 });
      G.arena = true; G.bossDa = true; G.cb.toast(info.gross ? '👑 Achtung – der große Endgegner!' : '⚠️ Achtung – Endgegner!'); G.cb.ton('boss');
    }
  }
}
function verlust(G, k) {
  var tr = G.tr;
  if (tr.schild > 0) { var ab = Math.min(tr.schild, k); tr.schild -= ab; k -= ab; }
  if (k <= 0) return;
  tr.n -= k; G.verlust += k; G.cb.aua(k);
  if (tr.n <= 0) { tr.n = 0; if (G.phase === 'lauf') { G.phase = 'aus'; G.ende = 0; G.cb.ton('aus'); G.cb.boom(tr.x, 0, 0.3, '#ff6a3d', 40, 2.2); } }
}
function toeten(G, e) {
  if (e.tot) return;
  e.tot = true; G.kills++;
  var ty = TYP[e.t]; G.xp += ty.xp * G.xpF;
  var gross = e.t === 'm' ? 3 : e.t === 'k' ? 2.2 : e.t === 'b' ? 1.5 : 1;
  G.cb.boom(e.x, e.z, 0.12 * gross, BUNT[Math.floor(G.rand() * BUNT.length)], Math.round(9 * gross + 4), 1.3 * gross);
  G.cb.ton(e.t === 'g' || e.t === 'f' ? 'knall' : 'bumm');
}
function treffeGegner(G, e, dmg, kr) {
  e.hp -= dmg; e.blink = 0.08;
  if (kr) {
    for (var i = 0; i < G.gegner.length; i++) { var o = G.gegner[i]; if (o === e || o.tot) continue; var dx = o.x - e.x, dz = (o.z - e.z) * 0.5; if (dx * dx + dz * dz < 0.05) { o.hp -= dmg * 0.4; if (o.hp <= 0) toeten(G, o); } }
  }
  if (e.hp <= 0) { toeten(G, e); return true; }
  return false;
}
function explodiere(G, d) {
  d.weg = true;
  var dmg = BAL.fass * d.s * Math.max(1, G.w.dmg / staerke(G.e) * 0.6);
  for (var i = 0; i < G.gegner.length; i++) { var o = G.gegner[i]; if (o.tot) continue; var dx = o.x - d.x, dz = (o.z - d.z) * 0.45; if (dx * dx + dz * dz < 0.36) { o.hp -= dmg; o.blink = 0.1; if (o.hp <= 0) toeten(G, o); } }
  G.boss.forEach(function (b) { if (b.hp > 0 && Math.abs(b.z - d.z) < 3 && Math.abs(b.x - d.x) < 0.8) b.hp -= dmg * 0.3; });
  G.cb.boom(d.x, d.z, 0.3, '#ffb03a', 46, 3.2); G.cb.boom(d.x, d.z, 0.5, '#ffffff', 18, 2.2); G.cb.ton('fass');
}
function oeffne(G, d) {
  d.weg = true;
  if (d.inhalt === 'truppe') { G.tr.n = Math.min(999, G.tr.n + d.wert); G.cb.toast('📦 +' + d.wert + ' Schützen!'); }
  else { G.funken = 6; G.cb.toast('🎆 Funkenregen – doppelt so viele Raketen!'); }
  G.cb.boom(d.x, d.z, 0.3, '#ffd23f', 30, 2); G.cb.ton('kiste');
}
function torWirkung(G, t) {
  var tr = G.tr, gut = true;
  if (t.a === 'plus' || t.a === 'minus') { tr.n += t.v; gut = t.v > 0; }
  else if (t.a === 'mal') tr.n *= t.v;
  else if (t.a === 'teil') { tr.n = Math.ceil(tr.n / t.v); gut = false; }
  else if (t.a === 'feuer') G.feuerM = Math.min(3, G.feuerM * (1 + t.v / 100));
  else if (t.a === 'tempo') G.tempoM = Math.min(2, G.tempoM * (1 + t.v / 100));
  tr.n = Math.max(1, Math.min(999, Math.round(tr.n)));
  if (tr.n > tr.max) tr.max = tr.n;
  if (gut) G.toreGut++;
  G.cb.ton(gut ? 'tor' : 'torweh'); G.cb.boom(tr.x, 0.6, 0.5, gut ? '#4dc3ff' : '#ff4d4d', 24, 2);
}
function torText(t) {
  if (t.a === 'plus') return '+' + t.v;
  if (t.a === 'minus') return '−' + (-t.v);
  if (t.a === 'mal') return '×' + t.v;
  if (t.a === 'teil') return '÷' + t.v;
  if (t.a === 'feuer') return '🔥+' + t.v + '%';
  return '⚡+' + t.v + '%';
}
function torGut(t) { return t.a === 'plus' || t.a === 'mal' || t.a === 'feuer' || t.a === 'tempo'; }
function ziel(G, sx) {   /* nächster Gegner vor dem Schützen (leichtes Zielen) */
  var best = null, bz = G.w.range;
  for (var i = 0; i < G.gegner.length; i++) { var e = G.gegner[i]; if (e.tot || e.z < 0.4 || e.z > bz) continue; if (Math.abs(e.x - sx) < 0.32 + TYP[e.t].r) { best = e; bz = e.z; } }
  for (var j = 0; j < G.boss.length; j++) { var b = G.boss[j]; if (b.hp > 0 && b.z < bz && Math.abs(b.x - sx) < b.r + 0.4) { best = b; bz = b.z; } }
  return best;
}
function rakete(G, dmg, i, m, mega) {
  var tr = G.tr, k = (i % m) * 2, sx = tr.x + FORM[k], sz = FORM[k + 1], z = mega ? null : ziel(G, sx), vx = 0;
  if (mega) { var best = null; G.boss.forEach(function (b) { if (b.hp > 0) best = b; }); if (!best) G.gegner.forEach(function (e) { if (!e.tot && e.z > 0.5 && e.z < G.w.range && (!best || e.hp > best.hp)) best = e; }); if (!best) return false; z = best; }
  if (z) vx = clamp((z.x - sx) / Math.max(0.15, (z.z - sz) / (VZ + G.v + E_TEMPO)), -2.2, 2.2);
  G.raketen.push({ x: sx, z: sz + 0.1, vx: vx, dmg: dmg, life: G.w.range / VZ * (mega ? 1.6 : 1), durch: G.w.durch, kr: G.w.kracher, mega: !!mega,
    farbe: G.w.bunt ? 'hsl(' + Math.floor(G.t * 120 + i * 37) % 360 + ',100%,62%)' : BUNT[Math.floor(G.rand() * 7)], h: 0.28 });
  return true;
}
function trefferSuche(G, k, z0) {
  var lo = z0 - 0.35, hi = k.z + 0.35, best = null, bz = 1e9, art = '', i;
  for (i = 0; i < G.boss.length; i++) { var b = G.boss[i]; if (b.hp > 0 && b.z > lo && b.z < hi && Math.abs(b.x - k.x) < b.r && b.z < bz) { best = b; bz = b.z; art = 'boss'; } }
  for (i = 0; i < G.gegner.length; i++) { var e = G.gegner[i]; if (e.tot || e.z < lo || e.z > hi || e.z >= bz || e === k.zuletzt) continue; if (Math.abs(e.x - k.x) < TYP[e.t].r + 0.035) { best = e; bz = e.z; art = 'gegner'; } }
  for (i = 0; i < G.dinge.length; i++) { var d = G.dinge[i]; if (d.weg || d.z < lo || d.z > hi || d.z >= bz) continue; if (Math.abs(d.x - k.x) < 0.13) { best = d; bz = d.z; art = 'ding'; } }
  if (!k.mega) for (i = 0; i < G.tore.length; i++) {
    var g = G.tore[i]; if (g.done || g.z < lo || g.z > hi || g.z >= bz) continue;
    var seite = k.x < -0.03 ? g.l : k.x > 0.03 ? g.r : null;
    if (seite && (seite.a === 'plus' || seite.a === 'minus')) { best = seite; bz = g.z; art = 'tor'; best._g = g; }
  }
  return best ? { o: best, art: art } : null;
}
function schritt(G, dt) {
  G.t += dt;
  var tr = G.tr, tf = G.tf, i, e;
  if (G.phase !== 'lauf') {
    G.ende += dt; G.v *= Math.max(0, 1 - dt * 2);
    for (i = G.raketen.length - 1; i >= 0; i--) { G.raketen[i].z += VZ * dt; G.raketen[i].life -= dt; if (G.raketen[i].life <= 0) G.raketen.splice(i, 1); }
    return;
  }
  G.v += ((G.arena ? 0 : G.vSoll * tf) - G.v) * Math.min(1, dt * 1.5);
  G.dist += G.v * dt;
  if (G.modus === 'endlos') {
    G.e = G.e0 + G.dist / BAL.endlosM; G.xpF = xpProEinheit(G.e).f;
    var wNeu = Math.floor(G.dist / 500) % WELTEN.length; if (wNeu !== G.welt) { G.welt = wNeu; G.cb.toast('Neue Welt: ' + WELTEN[wNeu].s + ' ' + WELTEN[wNeu].n); }
  }
  spawnen(G);
  /* Truppe */
  tr.x += (clamp(tr.tx, -0.86, 0.86) - tr.x) * Math.min(1, dt * 12);
  var R = truppRadius(tr.n), m = formation(tr.n, FORM);
  /* Feuern */
  var rate = G.w.rate * G.tempoM * (G.funken > 0 ? 2 : 1), dmg = G.w.dmg * G.feuerM, tfak = truppFaktor(tr.n), dps = 10 * rate * tfak * dmg;
  var sicht = Math.min(34, 8 + Math.sqrt(tr.n) * 3) * (G.funken > 0 ? 1.5 : 1) * (G.w.doppel ? 1.15 : 1), pro = dps / sicht;
  G.emit += sicht * dt;
  while (G.emit >= 1) { G.emit -= 1; G.si = (G.si || 0) + 1; rakete(G, pro, Math.floor(G.rand() * 997), m); }
  if (G.funken > 0) G.funken -= dt;
  /* Fähigkeiten */
  if (G.w.stern) { G.sternT -= dt; if (G.sternT <= 0) { G.sternT = 14; sternregen(G, dmg * tfak); } }
  if (G.w.verst) { G.verstT -= dt; if (G.verstT <= 0) { G.verstT = 8; tr.n = Math.min(999, tr.n + G.w.verst); } }
  if (G.w.mega) { G.megaT -= dt; if (G.megaT <= 0 && rakete(G, 25 * dmg * tfak, 0, m, true)) { G.megaT = 7; G.cb.ton('mega'); } else if (G.megaT <= 0) G.megaT = 0.5; }
  /* Raketen */
  for (i = G.raketen.length - 1; i >= 0; i--) {
    var k = G.raketen[i], z0 = k.z, weg = false;
    k.z += VZ * dt; k.x += k.vx * dt; k.life -= dt;
    var hit = trefferSuche(G, k, z0);
    if (hit) {
      if (hit.art === 'gegner') {
        var tot = treffeGegner(G, hit.o, k.dmg, k.kr || k.mega);
        if (tot && k.durch > 0) { k.durch--; k.zuletzt = hit.o; } else weg = true;
      } else if (hit.art === 'boss') { hit.o.hp -= k.dmg; hit.o.blink = 0.06; weg = true; if (k.mega) G.cb.boom(k.x, k.z, 0.6, '#ffffff', 30, 2.5); }
      else if (hit.art === 'ding') { hit.o.hp -= k.dmg; if (hit.o.hp <= 0) { if (hit.o.art === 'fass') explodiere(G, hit.o); else oeffne(G, hit.o); } weg = true; }
      else if (hit.art === 'tor') {
        var s = hit.o; s.lad += k.dmg; hit.o._g.puls = 0.15;
        var max = s.start > 0 ? Math.round(s.start * 2) : Math.max(2, Math.round(-s.start * 0.8));
        while (s.lad >= s.schritt && s.v < max) { s.lad -= s.schritt; s.v += 1; if (s.v === 0) s.v = 1; if (s.v > 0) s.a = 'plus'; }
        if (s.v >= max) s.lad = 0;
        weg = true;
      }
    }
    if (weg || k.life <= 0) G.raketen.splice(i, 1);
  }
  /* Gegner */
  var vor = G.v + E_TEMPO * tf;
  for (i = 0; i < G.gegner.length; i++) {
    e = G.gegner[i]; if (e.tot) continue;
    var ty = TYP[e.t];
    e.z -= (vor + ty.spd * tf) * dt; if (e.blink > 0) e.blink -= dt;
    if (e.z < 13) e.x += clamp(tr.x - e.x, -1, 1) * (e.t === 'f' ? 0.9 : 0.5) * dt * tf;
    if (e.z < 0.25 + R * 0.6 && Math.abs(e.x - tr.x) < R + ty.r) { e.tot = true; verlust(G, ty.kill); G.cb.boom(e.x, Math.max(0.1, e.z), 0.15, '#ff5a5a', 10, 1.2); }
    else if (e.z < -2.5) e.tot = true;
  }
  /* Tore */
  for (i = G.tore.length - 1; i >= 0; i--) {
    var g = G.tore[i]; g.z -= G.v * dt; if (g.puls > 0) g.puls -= dt;
    if (!g.done && g.z <= 0.2) { g.done = true; g.wahl = tr.x < 0 ? 'l' : 'r'; torWirkung(G, g[g.wahl]); }
    if (g.z < -3) G.tore.splice(i, 1);
  }
  /* Fässer und Kisten */
  for (i = G.dinge.length - 1; i >= 0; i--) {
    var d = G.dinge[i]; d.z -= G.v * dt;
    if (!d.weg && d.z < 0.35 && d.z > -0.4 && Math.abs(d.x - tr.x) < R + 0.12) {
      if (d.art === 'fass') { explodiere(G, d); verlust(G, Math.ceil(1 + tr.n * 0.08)); }
      else oeffne(G, d);
    }
    if (d.weg || d.z < -2.5) G.dinge.splice(i, 1);
  }
  /* Endgegner */
  var alleTot = G.bossDa;
  for (i = 0; i < G.boss.length; i++) {
    var b = G.boss[i]; if (b.blink > 0) b.blink -= dt;
    if (b.hp <= 0) { if (!b.tot) { b.tot = true; G.bosseTot++; G.xp += lvXp(G.n) * 0.15 / G.boss.length; G.cb.boom(b.x, b.z, 0.7, '#ffd23f', 80, 4); G.cb.boom(b.x, b.z, 0.9, '#ff4d4d', 50, 3); G.cb.ton('bossweg'); } continue; }
    alleTot = false;
    b.x = b.x0 + Math.sin(G.t * 0.8 + b.x0 * 3) * 0.22;
    if (b.z > 1.1) b.z -= (G.v + 2.2 * tf) * dt;
    else { b.z = 1.1; G.biss += (2.2 + tr.n * 0.1) * dt * tf; while (G.biss >= 1) { G.biss -= 1; verlust(G, 1); } }
    b.zt -= dt;
    if (b.zt <= 0 && b.z < 26) {
      b.zt = 2.6 / tf; var anz = 3 + Math.floor(G.rand() * 4), s2 = staerke(G.n) * TYP.g.hp;
      for (var j = 0; j < anz; j++) G.gegner.push({ t: 'g', x: clamp(b.x + (G.rand() * 2 - 1) * 0.35, -0.92, 0.92), z: b.z - 0.4, hp: s2, max: s2, ph: G.rand() * 6, blink: 0 });
      G.cb.ton('wurf');
    }
  }
  if (alleTot && G.phase === 'lauf') {
    G.phase = 'sieg'; G.ende = 0; G.xp += lvXp(G.n) * 0.1;
    G.gegner.forEach(function (o) { if (!o.tot) toeten(G, o); });
    G.cb.ton('sieg');
  }
  /* Aufräumen */
  if (G.gegner.length > 40) { var j2 = 0; for (i = 0; i < G.gegner.length; i++) if (!G.gegner[i].tot) G.gegner[j2++] = G.gegner[i]; G.gegner.length = j2; }
}
function sternregen(G, dmg) {
  var wucht = 12 * dmg;
  G.gegner.forEach(function (e) { if (!e.tot && e.z > 0 && e.z < 18) { e.hp -= wucht; e.blink = 0.15; if (e.hp <= 0) toeten(G, e); } });
  G.boss.forEach(function (b) { if (b.hp > 0 && b.z < 18) b.hp -= wucht * 1.5; });
  G.cb.ton('stern'); G.cb.toast('🌠 Sternregen!'); G.sternFx = 1.2;
}

/* ================= Rechen-Spieler (zum Abstimmen der Schwierigkeit) ================= */
function torWert(n, t) {
  var n2 = n, m = 1;
  if (t.a === 'plus' || t.a === 'minus') n2 = n + t.v; else if (t.a === 'mal') n2 = n * t.v; else if (t.a === 'teil') n2 = n / 2; else m = 1 + t.v / 100;
  n2 = Math.max(1, n2);
  return truppFaktor(n2) * m + n2 / 60;
}
function bot(G, art, r) {
  var tr = G.tr, z = 0, i;
  var tor = null;
  for (i = 0; i < G.tore.length; i++) { var g = G.tore[i]; if (!g.done && g.z > 0 && g.z < 12 && (!tor || g.z < tor.z)) tor = g; }
  if (tor && art !== 'faul') {
    var l = torWert(tr.n, tor.l), rr = torWert(tr.n, tor.r);
    if (!tor.botWahl) tor.botWahl = (l >= rr) === (r() > (art === 'klug' ? 0.08 : 0.25)) ? -0.5 : 0.5;
    z = tor.botWahl;
  } else {
    var sx = 0, sw = 0;
    for (i = 0; i < G.gegner.length; i++) { var e = G.gegner[i]; if (!e.tot && e.z > 0 && e.z < 15) { var w = TYP[e.t].hp; sx += e.x * w; sw += w; } }
    z = sw ? sx / sw : 0;
    if (art === 'faul') z = Math.sin(G.t * 0.5) * 0.4;
  }
  if (art !== 'faul') for (i = 0; i < G.dinge.length; i++) { var d = G.dinge[i]; if (d.art === 'fass' && !d.weg && d.z > 0 && d.z < 3 && Math.abs(d.x - z) < 0.35) z = d.x > 0 ? d.x - 0.5 : d.x + 0.5; }
  if (!G.botT || G.t > G.botT) { G.botT = G.t + (art === 'klug' ? 0.15 : 0.4); tr.tx = z; }
}
function sim(n, rang, opts) {
  opts = opts || {};
  var r = rng(opts.seed || (n * 31 + rang * 7 + 1)), G = neuerLauf(opts.modus || 'level', n, rang, opts.tf || 1, r, opts.anlauf), dt = 1 / 30, t = 0;
  var bossAb = 0, truppeBoss = 0;
  while (G.phase === 'lauf' && t < (opts.maxZeit || 300)) { bot(G, opts.art || 'normal', r); schritt(G, dt); t += dt; if (G.bossDa && !bossAb) { bossAb = t; truppeBoss = G.tr.n; } if (opts.beob) opts.beob(G, t); }
  return { sieg: G.phase === 'sieg', xp: Math.round(G.xp), zeit: Math.round(t), weg: Math.round(G.dist), truppeMax: G.tr.max, rest: G.tr.n, kills: G.kills,
    bossZeit: bossAb ? Math.round(t - bossAb) : -1, truppeBoss: truppeBoss, anteil: G.modus === 'level' ? Math.min(1, G.dist / G.laenge) : 0,
    boss: G.boss.length ? Math.round(100 * G.boss.reduce(function (s, b) { return s + Math.max(0, b.hp); }, 0) / G.boss.reduce(function (s, b) { return s + b.max; }, 0)) : -1 };
}
/* Ein ganzer Weg: wie viele Versuche braucht man bis Level N, welcher Rang kommt dabei heraus? */
function simWeg(bis, art, seed) {
  var rang = 1, xp = 0, versuche = 0, liste = [], r = rng(seed || 5);
  for (var n = 1; n <= bis; n++) {
    var v = 0, erg;
    do {
      v++; versuche++;
      erg = sim(n, rang, { art: art, seed: Math.floor(r() * 1e9), anlauf: v - 1 });
      xp += erg.xp; while (xp >= noetig(rang)) { xp -= noetig(rang); rang++; }
    } while (!erg.sieg && v < 30);
    liste.push({ n: n, versuche: v, rang: rang, zeit: erg.zeit, truppe: erg.truppeMax });
  }
  return { rang: rang, versuche: versuche, liste: liste };
}

/* ================= Aussehen ================= */
var CSS = [
'.bb{position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden;font-family:' + SCHRIFT + ';color:#fff;background:#120a2a;-webkit-user-select:none;user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
'.bb *{box-sizing:border-box}',
'.bb [hidden]{display:none!important}',
'.bb button{font-family:inherit}',
'.bb-kopf{display:flex;align-items:center;gap:8px;padding:6px 10px;background:rgba(0,0,0,.4);flex:none;min-height:52px;position:relative;z-index:3}',
'.bb-titel{flex:1;min-width:0;line-height:1.15}',
'.bb-titel b{display:block;font-size:19px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.bb-titel small{display:block;font-size:14px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.bb-k{border:0;border-radius:14px;padding:8px 14px;min-height:46px;font-size:17px;font-weight:800;background:#fff6e6;color:#2a1640;box-shadow:0 4px 0 rgba(0,0,0,.35);display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;position:relative;line-height:1.15}',
'.bb-k:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.35)}',
'.bb-k[disabled]{opacity:.4;cursor:default;transform:none}',
'.bb .bb-gruen{background:#36b24a;color:#fff}',
'.bb .bb-gelb{background:#ffc93c;color:#2a1640}',
'.bb .bb-blau{background:#2f86e8;color:#fff}',
'.bb .bb-rot{background:#e8453c;color:#fff}',
'.bb .bb-lila{background:#7a4ad6;color:#fff}',
'.bb-buehne{flex:1;min-height:0;position:relative;touch-action:none;overflow:hidden;cursor:grab}',
'.bb-buehne canvas{position:absolute;inset:0;width:100%;height:100%;display:block}',
'.bb-menue{position:absolute;left:0;right:0;bottom:0;padding:34px 12px 14px;display:flex;flex-direction:column;gap:10px;background:linear-gradient(180deg,rgba(14,8,34,0),rgba(14,8,34,.84) 30px,rgba(14,8,34,.94));cursor:default}',
'.bb-rang{display:flex;align-items:center;gap:10px}',
'.bb-rang > b{font-size:36px;line-height:1;flex:none}',
'.bb-rang div{flex:1;min-width:0}',
'.bb-rang strong{display:block;font-size:19px;line-height:1.2}',
'.bb-rang small{display:block;font-size:14px;opacity:.85;margin-top:2px}',
'.bb-xp{height:14px;border-radius:8px;background:rgba(255,255,255,.18);overflow:hidden;margin-top:5px}',
'.bb-xp i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffd23f,#ff8a3d);border-radius:8px;transition:width .9s ease}',
'.bb-mk{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
'.bb-mk .bb-k{min-height:58px;font-size:17px;flex-direction:column;gap:1px}',
'.bb-mk .bb-k small{font-size:13px;font-weight:700;opacity:.9}',
'.bb-mk .bb-breit{grid-column:1/-1;min-height:70px;font-size:22px}',
'.bb-quer .bb-menue{left:auto;top:0;width:min(46%,430px);justify-content:flex-end;padding:12px 14px 14px 30px;background:linear-gradient(90deg,rgba(14,8,34,0),rgba(14,8,34,.86) 26px,rgba(14,8,34,.95))}',
'.bb-toast{position:absolute;left:50%;top:96px;transform:translate(-50%,-14px);background:rgba(20,10,40,.88);color:#fff;border-radius:16px;padding:10px 18px;font-size:19px;font-weight:800;opacity:0;transition:opacity .25s,transform .25s;pointer-events:none;z-index:15;max-width:92%;text-align:center;box-shadow:0 6px 20px rgba(0,0,0,.35)}',
'.bb-toast.bb-zeig{opacity:1;transform:translate(-50%,0)}',
'.bb-ov{position:absolute;inset:0;background:rgba(10,5,25,.6);display:flex;align-items:center;justify-content:center;z-index:20;padding:10px}',
'.bb-box{background:#fff6e6;color:#2a1640;border-radius:20px;padding:18px 18px 16px;width:min(480px,100%);max-height:100%;overflow:auto;box-shadow:0 12px 40px rgba(0,0,0,.45);animation:bbAuf .25s ease}',
'@keyframes bbAuf{from{transform:scale(.92);opacity:0}to{transform:none;opacity:1}}',
'.bb-box h2{margin:0 0 10px;font-size:23px;line-height:1.2}',
'.bb-box h3{margin:10px 0 6px;font-size:17px}',
'.bb-box p{margin:0 0 12px;font-size:17px;line-height:1.4}',
'.bb-box p small{font-size:14px;opacity:.8}',
'.bb-box > .bb-k{width:100%;margin-top:8px;min-height:54px;font-size:18px}',
'.bb-box .bb-xp{background:#e9dcc6;height:18px;border-radius:10px;margin:4px 0 6px}',
'.bb-zeilen{display:flex;flex-direction:column;gap:8px;margin:0 0 10px}',
'.bb-zeile{display:flex;gap:10px;align-items:center;background:#fff;border-radius:12px;padding:8px 10px;font-size:16px;line-height:1.3}',
'.bb-zeile > b{font-size:26px;flex:none;width:36px;text-align:center}',
'.bb-zeile span{flex:1;min-width:0}',
'.bb-zeile.bb-zu{opacity:.5}',
'.bb-zeile.bb-neu{background:#fff3c4;box-shadow:0 0 0 2px #ffc93c inset}',
'.bb-reihe{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 6px}',
'.bb-reihe .bb-k{flex:1 1 28%;min-height:48px;font-size:16px;padding:6px 8px}',
'.bb-reihe .bb-an{background:#2f86e8;color:#fff}',
'.bb-lv{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:4px 0 12px}',
'.bb-lv .bb-k{min-height:44px;padding:4px;font-size:16px}',
'.bb-lv .bb-jetzt{background:#ffc93c}',
'.bb-gross{font-size:40px;text-align:center;line-height:1.1;margin:0 0 6px}',
'.bb-zahlen{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:0 0 10px}',
'.bb-zahlen div{background:#fff;border-radius:12px;padding:7px 9px;font-size:15px;line-height:1.25}',
'.bb-zahlen b{display:block;font-size:20px}',
'.bb-kurz .bb-menue{gap:8px;padding-bottom:10px}',
'.bb-kurz .bb-mk{gap:8px}',
'.bb-kurz .bb-mk .bb-k{min-height:48px}',
'.bb-kurz .bb-mk .bb-breit{min-height:56px;font-size:20px}',
'.bb-kurz .bb-kopf{min-height:46px;padding:4px 8px}',
'.bb-kurz .bb-kopf .bb-k{min-height:40px}',
'.bb-kurz .bb-rang > b{font-size:28px}',
'.bb-schmal .bb-mk .bb-k{font-size:15px;padding:6px 8px}',
'.bb-schmal .bb-titel b{font-size:17px}'
].join('');

/* ---- Bilder (einmal vorgezeichnet, dann nur noch kopiert – das hält das Spiel flüssig) ---- */
var bilder = {};
function leinwand(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function ellipse(x, cx, cy, rx, ry) { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill(); }
function gegnerBild(t, farbe) {
  var key = 'g' + t + farbe; if (bilder[key]) return bilder[key];
  var c = leinwand(128, 128), x = c.getContext('2d');
  var grund = t === 'f' ? mische(farbe, '#ffe066', 0.45) : t === 'b' ? mische(farbe, '#c0392b', 0.35) : t === 'k' ? mische(farbe, '#2a1a3a', 0.4) : t === 'm' ? mische(farbe, '#5a1a2a', 0.45) : farbe;
  x.fillStyle = 'rgba(0,0,0,.28)'; ellipse(x, 64, 120, 38, 7);
  var dunkel = mische(farbe, '#000000', 0.5);
  x.fillStyle = dunkel; ellipse(x, 46, 112, 13, 9); ellipse(x, 82, 112, 13, 9);
  if (t === 'b' || t === 'k' || t === 'm') {   /* Hörner */
    x.fillStyle = '#f3e6c8';
    x.beginPath(); x.moveTo(30, 44); x.lineTo(18, 14); x.lineTo(44, 34); x.fill();
    x.beginPath(); x.moveTo(98, 44); x.lineTo(110, 14); x.lineTo(84, 34); x.fill();
  }
  var g = x.createRadialGradient(50, 50, 6, 64, 72, 52);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.18, grund); g.addColorStop(1, mische(farbe, '#000000', 0.55));
  x.fillStyle = g; ellipse(x, 64, 72, 44, 42);
  if (t === 'k' || t === 'm') { x.fillStyle = 'rgba(0,0,0,.18)'; for (var s = 0; s < 3; s++) ellipse(x, 40 + s * 24, 96, 7, 4); }
  if (t === 'f') { x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 3; x.beginPath(); x.moveTo(8, 60); x.lineTo(22, 60); x.moveTo(4, 74); x.lineTo(20, 74); x.moveTo(10, 88); x.lineTo(22, 88); x.stroke(); }
  /* Augen */
  x.fillStyle = '#fff'; ellipse(x, 48, 62, 12, 13); ellipse(x, 80, 62, 12, 13);
  x.fillStyle = '#1a0f22'; ellipse(x, 51, 66, 5.5, 6.5); ellipse(x, 77, 66, 5.5, 6.5);
  x.strokeStyle = '#1a0f22'; x.lineWidth = 6; x.lineCap = 'round';
  x.beginPath(); x.moveTo(34, 44); x.lineTo(58, 53); x.moveTo(94, 44); x.lineTo(70, 53); x.stroke();
  /* Mund */
  x.lineWidth = 4.5; x.beginPath(); x.moveTo(50, 92); x.quadraticCurveTo(64, 82, 78, 92); x.stroke();
  x.fillStyle = '#fff'; x.fillRect(55, 85, 5, 5); x.fillRect(68, 85, 5, 5);
  if (t === 'm') {   /* Krone */
    x.fillStyle = '#ffcf33'; x.strokeStyle = '#a8761a'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(38, 34); x.lineTo(40, 12); x.lineTo(52, 24); x.lineTo(64, 6); x.lineTo(76, 24); x.lineTo(88, 12); x.lineTo(90, 34); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#e8453c'; ellipse(x, 64, 26, 4, 4);
  }
  bilder[key] = c; return c;
}
function schuetzeBild(gold) {
  var key = 's' + (gold ? 'g' : ''); if (bilder[key]) return bilder[key];
  var c = leinwand(64, 88), x = c.getContext('2d');
  x.fillStyle = 'rgba(0,0,0,.3)'; ellipse(x, 32, 84, 18, 4);
  x.fillStyle = '#1c2c5a'; x.fillRect(20, 60, 10, 22); x.fillRect(34, 60, 10, 22);
  x.fillStyle = '#2b5fd9'; x.beginPath(); x.moveTo(14, 66); x.lineTo(16, 40); x.quadraticCurveTo(32, 30, 48, 40); x.lineTo(50, 66); x.closePath(); x.fill();
  x.fillStyle = '#8a5a2a'; x.fillRect(22, 42, 20, 18);
  x.fillStyle = '#e8453c'; x.fillRect(23, 34, 5, 10); x.fillStyle = '#ffd23f'; x.fillRect(30, 32, 5, 12); x.fillStyle = '#3ddc97'; x.fillRect(37, 34, 5, 10);
  x.save(); x.translate(44, 40); x.rotate(-0.35); x.fillStyle = '#d23a2a'; x.fillRect(-4, -34, 9, 36); x.fillStyle = '#fff'; x.fillRect(-4, -26, 9, 4); x.fillRect(-4, -14, 9, 4); x.fillStyle = '#333'; x.fillRect(-5, -36, 11, 4); x.restore();
  var hg = x.createRadialGradient(28, 18, 2, 32, 24, 16);
  hg.addColorStop(0, '#fff'); hg.addColorStop(0.3, gold ? '#ffd84a' : '#ffcf3a'); hg.addColorStop(1, gold ? '#b8860b' : '#c98a10');
  x.fillStyle = '#f2c29a'; ellipse(x, 32, 30, 10, 9);
  x.fillStyle = hg; x.beginPath(); x.arc(32, 25, 15, Math.PI, 0); x.lineTo(48, 28); x.lineTo(16, 28); x.closePath(); x.fill();
  if (gold) { x.fillStyle = '#fff6c0'; ellipse(x, 32, 13, 3, 3); }
  bilder[key] = c; return c;
}
function emojiBild(e, gr) {
  var key = 'e' + e + gr; if (bilder[key]) return bilder[key];
  var c = leinwand(gr * 1.25, gr * 1.25), x = c.getContext('2d');
  x.font = gr + 'px ' + EMO; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#000';
  x.fillText(e, gr * 0.625, gr * 0.68);
  bilder[key] = c; return c;
}

/* ================= Das Spiel ================= */
function start(container, opts) {
  opts = opts || {};
  var KEY = opts.speicher || 'spiele-ecke-boeller', dead = false;
  if (!document.getElementById('bb-stil')) { var stil = document.createElement('style'); stil.id = 'bb-stil'; stil.textContent = CSS; document.head.appendChild(stil); }

  function anlaufVon(n) { return S.anlauf && S.anlauf.n === n ? Math.min(ANLAUF_MAX, S.anlauf.k) : 0; }
  function anlaufText(k) { return '💪 Anlauf-Bonus: +' + (12 * k) + ' % Feuerkraft, +' + (2 * k) + ' Schützen'; }
  function neuerStand() { return { v: 1, rang: 1, xp: 0, xpGes: 0, level: 1, max: 0, rekord: 0, anlauf: null, einst: { ton: true, wackeln: true, tempo: 'normal' }, gesehen: {}, zahlen: { spiele: 0, siege: 0, gegner: 0, bosse: 0 }, kurz: '' }; }
  function ergaenzen(d) { var n = neuerStand(), k; for (k in n) if (d[k] == null) d[k] = n[k]; for (k in n.einst) if (d.einst[k] == null) d.einst[k] = n.einst[k]; for (k in n.zahlen) if (d.zahlen[k] == null) d.zahlen[k] = n.zahlen[k]; return d; }
  function laden() { try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.v) return ergaenzen(d); } catch (e) {} return neuerStand(); }
  var S = laden(), ersterStart = !S.gesehen.willkommen;
  function kurzText() { return '⭐ Rang ' + S.rang + ' · als Nächstes Level ' + S.level + (S.rekord ? ' · ♾️ ' + fmt(S.rekord) + ' m' : ''); }
  function sichern() { S.kurz = kurzText(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function tfVon() { return S.einst.tempo === 'ruhig' ? 0.82 : S.einst.tempo === 'flott' ? 1.18 : 1; }

  /* ---- Aufbau ---- */
  var root = document.createElement('div');
  root.className = 'bb';
  root.innerHTML =
    '<div class="bb-kopf"><button type="button" class="bb-k" data-a="pause" hidden>⏸ Pause</button>' +
    '<div class="bb-titel"><b></b><small></small></div><button type="button" class="bb-k" data-a="mehr">☰ Mehr</button></div>' +
    '<div class="bb-buehne"><canvas></canvas><div class="bb-menue"><div class="bb-rang"><b>⭐</b><div><strong></strong><small></small><div class="bb-xp"><i></i></div></div></div><div class="bb-mk"></div></div></div>' +
    '<div class="bb-toast"></div><div class="bb-ov" hidden></div>';
  container.appendChild(root);
  function q(s) { return root.querySelector(s); }
  var pauseEl = q('[data-a=pause]'), mehrEl = q('[data-a=mehr]'), titelB = q('.bb-titel b'), titelS = q('.bb-titel small');
  var buehne = q('.bb-buehne'), cv = q('canvas'), cx = cv.getContext('2d'), menueEl = q('.bb-menue'), mkEl = q('.bb-mk');
  var toastEl = q('.bb-toast'), ovEl = q('.bb-ov');
  var seite = 'menue', G = null, M = null, zeit = 0, W = 0, H = 0, dpr = 1, quer = false;
  var P = { cx: 0, hy: 0, gy: 0, sc0: 1, D: 7 };

  /* ---- Ton ---- */
  var actx = null, master = null, rausch = null, getippt = false, tonZeit = {};
  function audio() {
    if (!S.einst.ton) return null;
    try {
      if (!actx) {
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
        actx = new AC(); master = actx.createGain(); master.gain.value = 0.5; master.connect(actx.destination);
        rausch = actx.createBuffer(1, actx.sampleRate * 1.2, actx.sampleRate); var d = rausch.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (actx.state === 'suspended') actx.resume();
      return actx;
    } catch (e) { return null; }
  }
  function sinus(f, d, typ, vol, wann, f2) {
    var a = audio(); if (!a) return;
    try {
      var t = a.currentTime + (wann || 0), o = a.createOscillator(), g = a.createGain();
      o.type = typ || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.03);
    } catch (e) {}
  }
  function knall(vol, dauer, freq, wann) {
    var a = audio(); if (!a) return;
    try {
      var t = a.currentTime + (wann || 0), s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      s.buffer = rausch; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.25), t + dauer);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
      s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dauer + 0.02);
    } catch (e) {}
  }
  function darf(name, abstand) { var t = performance.now(); if (tonZeit[name] && t - tonZeit[name] < abstand) return false; tonZeit[name] = t; return true; }
  var klang = {
    knall: function () { if (darf('knall', 55)) knall(0.22, 0.16, 2600 + Math.random() * 1500); },
    bumm: function () { if (darf('bumm', 90)) { knall(0.4, 0.35, 900); sinus(120, 0.25, 'sine', 0.25, 0, 50); } },
    fass: function () { knall(0.7, 0.6, 1200); sinus(90, 0.5, 'sine', 0.4, 0, 35); },
    schuss: function () { if (darf('schuss', 110)) knall(0.05, 0.08, 5000); },
    tor: function () { sinus(660, 0.12, 'triangle', 0.16); sinus(990, 0.18, 'triangle', 0.13, 0.07); },
    torweh: function () { sinus(330, 0.2, 'sawtooth', 0.08, 0, 200); },
    kiste: function () { [784, 988, 1318].forEach(function (f, i) { sinus(f, 0.15, 'triangle', 0.13, i * 0.06); }); },
    boss: function () { sinus(110, 0.7, 'sawtooth', 0.12, 0, 70); sinus(165, 0.7, 'sawtooth', 0.08, 0.15, 90); },
    wurf: function () { if (darf('wurf', 400)) sinus(220, 0.2, 'square', 0.05, 0, 140); },
    bossweg: function () { knall(0.8, 1.2, 1500); [523, 659, 784, 1047].forEach(function (f, i) { sinus(f, 0.3, 'triangle', 0.14, 0.3 + i * 0.12); }); },
    sieg: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { sinus(f, 0.32, 'triangle', 0.13, i * 0.11); }); },
    aus: function () { [392, 330, 262, 196].forEach(function (f, i) { sinus(f, 0.3, 'triangle', 0.13, i * 0.16); }); },
    mega: function () { sinus(300, 0.4, 'sawtooth', 0.08, 0, 1200); },
    stern: function () { for (var i = 0; i < 6; i++) sinus(1200 + i * 180, 0.2, 'sine', 0.07, i * 0.05); },
    aua: function () { if (darf('aua', 140)) sinus(180, 0.12, 'square', 0.06, 0, 120); },
    rang: function () { [523, 784, 1047, 1568].forEach(function (f, i) { sinus(f, 0.4, 'triangle', 0.13, i * 0.13); }); },
    himmel: function () { if (darf('himmel', 200)) knall(0.12, 0.5, 1800 + Math.random() * 800, 0); },
    klick: function () { sinus(660, 0.05, 'sine', 0.05); }
  };
  function wackeln(ms) { if (!S.einst.wackeln || !getippt) return; try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
  root.addEventListener('pointerdown', function () { getippt = true; audio(); }, true);

  /* ---- Fenster, Meldungen ---- */
  var ovArt = '', toastT = 0;
  function zeigeOv(art, html) { ovArt = art; ovEl.innerHTML = '<div class="bb-box">' + html + '</div>'; ovEl.hidden = false; }
  function hideOv() { ovEl.hidden = true; ovEl.innerHTML = ''; ovArt = ''; }
  function toast(t) { toastEl.textContent = t; toastEl.classList.add('bb-zeig'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('bb-zeig'); }, 2200); }

  /* ---- Effekte (Funken in der Welt und Feuerwerk am Himmel) ---- */
  var fx = [], himmel = [], sterne = [], flocken = [];
  for (var si = 0; si < 90; si++) sterne.push({ x: Math.random(), y: Math.random(), r: 0.5 + Math.random() * 1.3, p: Math.random() * 6 });
  for (si = 0; si < 70; si++) flocken.push({ x: Math.random(), y: Math.random(), v: 0.04 + Math.random() * 0.08, r: 1 + Math.random() * 2 });
  function boom(x, z, h, farbe, anz, kraft) {
    var max = 1400; if (fx.length > max) anz = Math.ceil(anz / 4);
    var f2 = BUNT[Math.floor(Math.random() * BUNT.length)];
    for (var i = 0; i < anz; i++) {
      var a = Math.random() * 6.283, b = Math.random() * 2 - 1, s = kraft * (0.5 + Math.random() * 0.7), c = Math.sqrt(1 - b * b);
      fx.push({ x: x, z: z, h: h, vx: Math.cos(a) * c * s * 0.5, vz: Math.sin(a) * c * s * 0.5, vh: b * s * 0.55 + kraft * 0.25, life: 0.45 + Math.random() * 0.4, max: 0.85, f: i % 3 ? farbe : f2, g: 1 + Math.random() });
    }
    fx.push({ x: x, z: z, h: h, vx: 0, vz: 0, vh: 0, life: 0.12, max: 0.12, f: '#ffffff', g: 6 * kraft, blitz: true });
  }
  function himmelsRakete(xRel, yRel, farbe, art) {
    himmel.push({ r: true, x: xRel * W, y: P.hy + 4, zy: yRel * P.hy, vy: -(260 + Math.random() * 160) * Math.max(0.6, P.hy / 260), f: farbe || BUNT[Math.floor(Math.random() * BUNT.length)], art: art || ['kugel', 'ring', 'weide', 'doppel'][Math.floor(Math.random() * 4)] });
  }
  function platzen(k) {
    var n = k.art === 'weide' ? 70 : k.art === 'ring' ? 46 : 58, sk = Math.max(0.7, Math.min(1.6, P.hy / 230)), f2 = BUNT[Math.floor(Math.random() * BUNT.length)];
    if (himmel.length > 1600) n = Math.ceil(n / 3);
    for (var i = 0; i < n; i++) {
      var a = (i / n) * 6.283 + Math.random() * 0.1, s = (k.art === 'ring' ? 110 : 40 + Math.random() * 90) * sk;
      himmel.push({ x: k.x, y: k.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: k.art === 'weide' ? 2.2 : 1.3 + Math.random() * 0.4, max: k.art === 'weide' ? 2.2 : 1.6, f: k.art === 'weide' ? '#ffd27a' : k.art === 'doppel' && i % 2 ? f2 : k.f, w: k.art === 'weide' });
    }
    if (seite === 'spiel' || ovArt === 'sieg') klang.himmel();
  }
  var himmelT = 0;
  function himmelSchritt(dt, rate) {
    himmelT -= dt;
    if (himmelT <= 0) { himmelT = rate * (0.6 + Math.random() * 0.8); himmelsRakete(0.1 + Math.random() * 0.8, 0.18 + Math.random() * 0.55); }
    for (var i = himmel.length - 1; i >= 0; i--) {
      var p = himmel[i];
      if (p.r) { p.y += p.vy * dt; if (p.y <= p.zy) { platzen(p); himmel.splice(i, 1); } continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 1.2; p.vy = p.vy * (1 - dt * 1.2) + (p.w ? 70 : 45) * dt; p.life -= dt;
      if (p.life <= 0) himmel.splice(i, 1);
    }
  }
  function fxSchritt(dt, v) {
    for (var i = fx.length - 1; i >= 0; i--) {
      var p = fx[i]; p.x += p.vx * dt; p.z += p.vz * dt - v * dt; p.h += p.vh * dt; p.vh -= 3.2 * dt; p.life -= dt;
      if (p.h < 0) { p.h = 0; p.vh *= -0.3; }
      if (p.life <= 0) { fx[i] = fx[fx.length - 1]; fx.pop(); }
    }
  }
  var rueckmeldung = {
    boom: boom,
    ton: function (n) { if (klang[n]) klang[n](); if (n === 'bossweg') { for (var i = 0; i < 8; i++) himmelsRakete(0.1 + Math.random() * 0.8, 0.15 + Math.random() * 0.5); } },
    toast: toast,
    aua: function (k) { klang.aua(); if (k >= 3) wackeln(35); G && (G.rot = 0.25); }
  };

  /* ---- Projektion: Straße mit Tiefe ---- */
  function fz(z) { return P.D / (Math.max(-P.D * 0.7, z) + P.D); }
  function yz(z) { return P.hy + (P.gy - P.hy) * fz(z); }
  function xz(x, z) { return P.cx + x * P.sc0 * fz(z); }

  /* ---- Zeichnen: Himmel, Boden, Straße, Deko ---- */
  function himmelZeichnen(welt) {
    var g = cx.createLinearGradient(0, 0, 0, P.hy);
    g.addColorStop(0, welt.h[0]); g.addColorStop(0.62, welt.h[1]); g.addColorStop(1, welt.h[2]);
    cx.fillStyle = g; cx.fillRect(0, 0, W, P.hy + 2);
    for (var i = 0; i < sterne.length; i++) { var s = sterne[i]; cx.globalAlpha = (0.35 + 0.65 * Math.abs(Math.sin(zeit * 1.3 + s.p))) * (1 - s.y * 0.8); cx.fillStyle = '#fff'; cx.fillRect(s.x * W, s.y * P.hy * 0.9, s.r, s.r); }
    cx.globalAlpha = 1;
    /* Mond */
    var mr = Math.max(9, P.hy * 0.07), my = Math.max(P.hy * 0.5, 66 + mr);
    if (my < P.hy - mr) {
      cx.fillStyle = 'rgba(255,248,220,.9)'; cx.beginPath(); cx.arc(W * 0.86, my, mr, 0, 6.283); cx.fill();
      cx.fillStyle = mische(welt.h[1], welt.h[2], 0.3); cx.beginPath(); cx.arc(W * 0.86 + mr * 0.45, my - mr * 0.15, mr, 0, 6.283); cx.fill();
    }
  }
  function himmelFeuerwerk() {
    cx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < himmel.length; i++) {
      var p = himmel[i];
      if (p.r) { cx.fillStyle = '#fff3c0'; cx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); cx.fillStyle = 'rgba(255,200,120,.5)'; cx.fillRect(p.x - 1, p.y, 2, 12); continue; }
      var a = Math.max(0, p.life / p.max); cx.globalAlpha = a; cx.fillStyle = p.f;
      var s = p.w ? 2 : 2.6; cx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    }
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  }
  function bodenZeichnen(welt, dist) {
    var zFern = 70, fF = fz(zFern), yF = yz(zFern), zNah = -P.D * 0.62;
    cx.fillStyle = welt.b[1]; cx.fillRect(0, P.hy, W, H - P.hy);
    /* Querstreifen für das Tempo-Gefühl */
    var off = dist % 8, z;
    for (z = zFern - off; z > zNah - 8; z -= 8) {
      var a = Math.max(zNah, z - 4), b = Math.max(zNah, z), y1 = yz(b), y2 = yz(a);
      if (y2 > y1) { cx.fillStyle = welt.b[0]; cx.fillRect(0, y1, W, y2 - y1 + 1); }
    }
    /* Straße */
    var fN = fz(zNah), yN = yz(zNah);
    cx.fillStyle = welt.st[0];
    cx.beginPath(); cx.moveTo(P.cx - P.sc0 * fF * 1.02, yF); cx.lineTo(P.cx + P.sc0 * fF * 1.02, yF); cx.lineTo(P.cx + P.sc0 * fN * 1.02, yN); cx.lineTo(P.cx - P.sc0 * fN * 1.02, yN); cx.fill();
    for (z = zFern - (dist % 6); z > zNah - 6; z -= 6) {
      var za = Math.max(zNah, z - 3), zb = Math.max(zNah, z);
      if (zb <= za) continue;
      var fa = fz(za), fb = fz(zb), ya = yz(za), yb = yz(zb);
      cx.fillStyle = welt.st[1];
      cx.beginPath(); cx.moveTo(P.cx - P.sc0 * fb, yb); cx.lineTo(P.cx + P.sc0 * fb, yb); cx.lineTo(P.cx + P.sc0 * fa, ya); cx.lineTo(P.cx - P.sc0 * fa, ya); cx.fill();
      /* Bordsteine */
      cx.fillStyle = welt.ra;
      for (var sd = -1; sd <= 1; sd += 2) { cx.beginPath(); cx.moveTo(P.cx + sd * P.sc0 * fb, yb); cx.lineTo(P.cx + sd * P.sc0 * fb * 1.07, yb); cx.lineTo(P.cx + sd * P.sc0 * fa * 1.07, ya); cx.lineTo(P.cx + sd * P.sc0 * fa, ya); cx.fill(); }
      /* Mittellinie */
      cx.globalAlpha = 0.5; cx.beginPath(); cx.moveTo(P.cx - P.sc0 * fb * 0.02, yb); cx.lineTo(P.cx + P.sc0 * fb * 0.02, yb); cx.lineTo(P.cx + P.sc0 * fa * 0.02, ya); cx.lineTo(P.cx - P.sc0 * fa * 0.02, ya); cx.fill(); cx.globalAlpha = 1;
    }
    /* Dunst am Horizont */
    var hd = (P.gy - P.hy) * 0.2, g = cx.createLinearGradient(0, P.hy, 0, P.hy + hd);
    g.addColorStop(0, welt.h[2]); g.addColorStop(1, 'rgba(0,0,0,0)');
    cx.globalAlpha = 0.85; cx.fillStyle = g; cx.fillRect(0, P.hy, W, hd); cx.globalAlpha = 1;
  }
  var dekoListe = [], dekoAt = 0, dekoWelt = -1;
  function dekoNachschub(dist, w) {
    if (w !== dekoWelt) { dekoWelt = w; dekoListe = dekoListe.filter(function (d) { return d.at - dist < 12; }); dekoAt = Math.max(dekoAt, dist + 12); }
    if (dekoAt < dist - 4) dekoAt = dist - 4;
    var arten = WELTEN[w].d;
    while (dekoAt - dist < 60) {
      for (var s = -1; s <= 1; s += 2) dekoListe.push({ at: dekoAt + Math.random() * 1.5, x: s * (1.35 + Math.random() * 1.6), art: arten[Math.random() < 0.6 ? 0 : 1], gr: 0.8 + Math.random() * 0.5, f: BUNT[Math.floor(Math.random() * BUNT.length)], p: Math.random() * 6 });
      dekoAt += 2 + Math.random() * 1.6;
    }
    for (var i = dekoListe.length - 1; i >= 0; i--) if (dekoListe[i].at - dist < -4) dekoListe.splice(i, 1);
  }
  function dekoZeichnen(dist) {
    dekoListe.sort(function (a, b) { return b.at - a.at; });
    for (var i = 0; i < dekoListe.length; i++) {
      var d = dekoListe[i], z = d.at - dist; if (z > 62 || z < -P.D * 0.6) continue;
      var f = fz(z), s = P.sc0 * f * d.gr, x = xz(d.x, z), y = yz(z);
      if (x < -s * 2 || x > W + s * 2) continue;
      cx.globalAlpha = clamp((64 - z) / 14, 0, 1);
      deko(d, x, y, s);
    }
    cx.globalAlpha = 1;
  }
  function deko(d, x, y, s) {
    var a = d.art, k = cx;
    if (a === 'baum' || a === 'herbstbaum') {
      k.fillStyle = '#5a3a1e'; k.fillRect(x - s * 0.05, y - s * 0.45, s * 0.1, s * 0.45);
      k.fillStyle = a === 'baum' ? '#2e8a3e' : '#d8642a'; ellipse(k, x, y - s * 0.62, s * 0.3, s * 0.28);
      k.fillStyle = a === 'baum' ? '#3fa84f' : '#f0a030'; ellipse(k, x - s * 0.1, y - s * 0.72, s * 0.18, s * 0.16);
    } else if (a === 'lampion' || a === 'laterne') {
      k.fillStyle = '#3a3040'; k.fillRect(x - s * 0.025, y - s * 0.9, s * 0.05, s * 0.9);
      k.globalCompositeOperation = 'lighter'; k.fillStyle = a === 'lampion' ? d.f : '#ffe9a0';
      var alt = k.globalAlpha; k.globalAlpha = alt * (0.35 + 0.15 * Math.sin(zeit * 3 + d.p)); ellipse(k, x, y - s * 0.92, s * 0.22, s * 0.22); k.globalAlpha = alt;
      ellipse(k, x, y - s * 0.92, s * 0.08, s * 0.1); k.globalCompositeOperation = 'source-over';
    } else if (a === 'kaktus') {
      k.fillStyle = '#3c8a3a'; k.fillRect(x - s * 0.07, y - s * 0.7, s * 0.14, s * 0.7); ellipse(k, x, y - s * 0.7, s * 0.07, s * 0.07);
      k.fillRect(x - s * 0.22, y - s * 0.45, s * 0.15, s * 0.07); k.fillRect(x - s * 0.22, y - s * 0.6, s * 0.07, s * 0.2);
      k.fillRect(x + s * 0.07, y - s * 0.35, s * 0.14, s * 0.07); k.fillRect(x + s * 0.14, y - s * 0.5, s * 0.07, s * 0.2);
    } else if (a === 'fels') {
      k.fillStyle = '#6a6070'; k.beginPath(); k.moveTo(x - s * 0.3, y); k.lineTo(x - s * 0.2, y - s * 0.25); k.lineTo(x + s * 0.05, y - s * 0.32); k.lineTo(x + s * 0.28, y - s * 0.12); k.lineTo(x + s * 0.32, y); k.fill();
    } else if (a === 'lava') {
      k.fillStyle = '#2a1a18'; k.beginPath(); k.moveTo(x - s * 0.35, y); k.lineTo(x - s * 0.1, y - s * 0.4); k.lineTo(x + s * 0.12, y - s * 0.3); k.lineTo(x + s * 0.35, y); k.fill();
      k.globalCompositeOperation = 'lighter'; k.fillStyle = 'rgba(255,110,30,' + (0.35 + 0.2 * Math.sin(zeit * 2 + d.p)) + ')'; ellipse(k, x, y - s * 0.15, s * 0.18, s * 0.1); k.globalCompositeOperation = 'source-over';
    } else if (a === 'tanne') {
      k.fillStyle = '#5a3a1e'; k.fillRect(x - s * 0.04, y - s * 0.2, s * 0.08, s * 0.2);
      for (var i = 0; i < 3; i++) { k.fillStyle = '#1f5a3a'; k.beginPath(); k.moveTo(x, y - s * (1 - i * 0.22)); k.lineTo(x + s * (0.18 + i * 0.07), y - s * (0.55 - i * 0.18)); k.lineTo(x - s * (0.18 + i * 0.07), y - s * (0.55 - i * 0.18)); k.fill(); }
      k.fillStyle = '#fff'; k.beginPath(); k.moveTo(x, y - s); k.lineTo(x + s * 0.08, y - s * 0.86); k.lineTo(x - s * 0.08, y - s * 0.86); k.fill();
    } else if (a === 'schneemann') {
      k.fillStyle = '#fff'; ellipse(k, x, y - s * 0.16, s * 0.17, s * 0.16); ellipse(k, x, y - s * 0.42, s * 0.12, s * 0.12);
      k.fillStyle = '#ff8a2a'; k.fillRect(x, y - s * 0.44, s * 0.1, s * 0.03); k.fillStyle = '#222'; k.fillRect(x - s * 0.1, y - s * 0.6, s * 0.2, s * 0.06); k.fillRect(x - s * 0.06, y - s * 0.72, s * 0.12, s * 0.12);
    } else if (a === 'lolli') {
      k.fillStyle = '#fff'; k.fillRect(x - s * 0.02, y - s * 0.7, s * 0.04, s * 0.7);
      k.fillStyle = d.f; ellipse(k, x, y - s * 0.78, s * 0.2, s * 0.2); k.strokeStyle = '#fff'; k.lineWidth = Math.max(1, s * 0.04); k.beginPath(); k.arc(x, y - s * 0.78, s * 0.1, 0, 5); k.stroke();
    } else if (a === 'zuckerstange') {
      for (var j = 0; j < 6; j++) { k.fillStyle = j % 2 ? '#fff' : '#e8323c'; k.fillRect(x - s * 0.04, y - s * (j + 1) * 0.12, s * 0.08, s * 0.12); }
    } else if (a === 'haus') {
      var hw = s * 0.5, hh = s * (1 + (d.p % 1.2));
      k.fillStyle = '#1a1a30'; k.fillRect(x - hw / 2, y - hh, hw, hh);
      k.fillStyle = 'rgba(255,220,120,.85)';
      for (var r = 0; r < 6; r++) for (var c = 0; c < 3; c++) if ((r * 3 + c + Math.floor(d.p * 10)) % 3) k.fillRect(x - hw / 2 + hw * (0.12 + c * 0.3), y - hh + hh * (0.08 + r * 0.15), hw * 0.16, hh * 0.07);
      k.fillStyle = d.f; k.fillRect(x - hw / 2, y - hh, hw, Math.max(1, s * 0.03));
    } else if (a === 'kuerbis') {
      k.fillStyle = '#f07a1a'; ellipse(k, x, y - s * 0.12, s * 0.18, s * 0.13); k.fillStyle = '#3a7a2a'; k.fillRect(x - s * 0.02, y - s * 0.3, s * 0.04, s * 0.06);
      k.fillStyle = 'rgba(255,230,80,.9)'; k.fillRect(x - s * 0.08, y - s * 0.16, s * 0.04, s * 0.04); k.fillRect(x + s * 0.04, y - s * 0.16, s * 0.04, s * 0.04);
    } else if (a === 'bude') {
      k.fillStyle = '#7a4a2a'; k.fillRect(x - s * 0.3, y - s * 0.4, s * 0.6, s * 0.4);
      for (var b = 0; b < 6; b++) { k.fillStyle = b % 2 ? '#fff' : d.f; k.beginPath(); k.moveTo(x - s * 0.36 + b * s * 0.12, y - s * 0.4); k.lineTo(x - s * 0.24 + b * s * 0.12, y - s * 0.4); k.lineTo(x - s * 0.3 + b * s * 0.12, y - s * 0.6); k.fill(); }
      k.fillStyle = '#ffe9a0'; k.fillRect(x - s * 0.22, y - s * 0.32, s * 0.44, s * 0.14);
    } else if (a === 'planet') {
      var py = y - s * (1.2 + (d.p % 1)); k.fillStyle = d.f; ellipse(k, x, py, s * 0.2, s * 0.2);
      k.strokeStyle = 'rgba(255,255,255,.6)'; k.lineWidth = Math.max(1, s * 0.03); k.beginPath(); k.ellipse(x, py, s * 0.34, s * 0.08, -0.3, 0, 6.283); k.stroke();
    } else if (a === 'kristall') {
      k.globalCompositeOperation = 'lighter'; k.fillStyle = 'rgba(110,230,255,.75)';
      k.beginPath(); k.moveTo(x, y - s * 0.7); k.lineTo(x + s * 0.12, y - s * 0.25); k.lineTo(x, y); k.lineTo(x - s * 0.12, y - s * 0.25); k.fill();
      k.fillStyle = 'rgba(200,140,255,.6)'; k.beginPath(); k.moveTo(x + s * 0.15, y - s * 0.4); k.lineTo(x + s * 0.24, y - s * 0.12); k.lineTo(x + s * 0.15, y); k.lineTo(x + s * 0.07, y - s * 0.12); k.fill();
      k.globalCompositeOperation = 'source-over';
    }
  }

  /* ---- Zeichnen: Dinge auf der Straße ---- */
  function gegnerZeichnen(e, welt) {
    var ty = TYP[e.t], f = fz(e.z), s = ty.gr * 0.2 * P.sc0 * f, x = xz(e.x, e.z), y = yz(e.z) + Math.sin(zeit * 9 + e.ph) * s * 0.03;
    var bild = gegnerBild(e.t, WELTEN[welt].g), w = s * 1.15;
    cx.drawImage(bild, x - w / 2, y - w * 0.97, w, w);
    if (e.blink > 0) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.55; cx.drawImage(bild, x - w / 2, y - w * 0.97, w, w); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
    if ((e.t === 'b' || e.t === 'k' || e.t === 'm') && e.hp < e.max) {
      var bw = w * 0.7; cx.fillStyle = 'rgba(0,0,0,.5)'; cx.fillRect(x - bw / 2, y - w * 1.02, bw, Math.max(3, w * 0.06));
      cx.fillStyle = '#ff4d4d'; cx.fillRect(x - bw / 2, y - w * 1.02, bw * Math.max(0, e.hp / e.max), Math.max(3, w * 0.06));
    }
  }
  function torZeichnen(g) {
    var z = g.z, f = fz(z), y = yz(z), hoch = 0.62 * P.sc0 * f;
    [['l', -0.97, -0.03], ['r', 0.03, 0.97]].forEach(function (s) {
      var t = g[s[0]], x1 = xz(s[1], z), x2 = xz(s[2], z), gut = torGut(t), gew = g.done && g.wahl === s[0];
      cx.globalAlpha = g.done ? (gew ? 0.25 : 0.12) : 1;
      cx.fillStyle = gut ? 'rgba(40,150,255,.5)' : 'rgba(255,60,60,.5)';
      cx.fillRect(x1, y - hoch, x2 - x1, hoch);
      cx.fillStyle = gut ? '#bfe3ff' : '#ffc4c4';
      cx.fillRect(x1, y - hoch, x2 - x1, Math.max(2, hoch * 0.06));
      cx.fillRect(x1, y - hoch, Math.max(2, hoch * 0.05), hoch); cx.fillRect(x2 - Math.max(2, hoch * 0.05), y - hoch, Math.max(2, hoch * 0.05), hoch);
      var fs = clamp(hoch * 0.36 * (g.puls > 0 ? 1.12 : 1), 9, 80);
      cx.font = '900 ' + fs + 'px ' + SCHRIFT; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillStyle = '#ffffff'; cx.lineWidth = Math.max(2, fs * 0.12); cx.strokeStyle = gut ? '#0b3a8a' : '#7a0b0b';
      var txt = torText(t); cx.strokeText(txt, (x1 + x2) / 2, y - hoch * 0.5); cx.fillText(txt, (x1 + x2) / 2, y - hoch * 0.5);
      if ((t.a === 'plus' || t.a === 'minus') && !g.done && fs > 14) { cx.font = '800 ' + fs * 0.32 + 'px ' + SCHRIFT; cx.fillStyle = 'rgba(255,255,255,.85)'; cx.fillText('anschießen!', (x1 + x2) / 2, y - hoch * 0.16); }
    });
    cx.globalAlpha = 1;
  }
  function dingZeichnen(d) {
    var f = fz(d.z), s = 0.24 * P.sc0 * f, x = xz(d.x, d.z), y = yz(d.z);
    cx.fillStyle = 'rgba(0,0,0,.28)'; ellipse(cx, x, y, s * 0.45, s * 0.1);
    if (d.art === 'fass') {
      cx.fillStyle = '#c8322a'; cx.fillRect(x - s * 0.35, y - s * 0.95, s * 0.7, s * 0.95);
      cx.fillStyle = '#8a1e18'; cx.fillRect(x - s * 0.35, y - s * 0.75, s * 0.7, s * 0.08); cx.fillRect(x - s * 0.35, y - s * 0.28, s * 0.7, s * 0.08);
      cx.fillStyle = '#ffd23f'; cx.beginPath(); cx.moveTo(x, y - s * 0.66); cx.lineTo(x + s * 0.16, y - s * 0.38); cx.lineTo(x - s * 0.16, y - s * 0.38); cx.fill();
      cx.fillStyle = '#e8533c'; ellipse(cx, x, y - s * 0.95, s * 0.35, s * 0.09);
    } else {
      cx.fillStyle = '#b07a3a'; cx.fillRect(x - s * 0.45, y - s * 0.8, s * 0.9, s * 0.8);
      cx.strokeStyle = '#6a4418'; cx.lineWidth = Math.max(1, s * 0.06); cx.strokeRect(x - s * 0.45, y - s * 0.8, s * 0.9, s * 0.8);
      cx.beginPath(); cx.moveTo(x - s * 0.45, y - s * 0.8); cx.lineTo(x + s * 0.45, y); cx.stroke();
      var fs = clamp(s * 0.42, 8, 60); cx.font = '900 ' + fs + 'px ' + SCHRIFT; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillStyle = '#000'; cx.fillText(d.inhalt === 'truppe' ? '+' + d.wert : '🎆', x, y - s * 1.08);
      if (d.inhalt === 'truppe') { cx.fillStyle = '#fff'; cx.strokeStyle = '#2a1640'; cx.lineWidth = Math.max(2, fs * 0.14); cx.strokeText('+' + d.wert, x, y - s * 1.08); cx.fillText('+' + d.wert, x, y - s * 1.08); }
      if (d.hp < d.max) { cx.fillStyle = 'rgba(0,0,0,.5)'; cx.fillRect(x - s * 0.45, y - s * 0.92, s * 0.9, Math.max(2, s * 0.07)); cx.fillStyle = '#ffd23f'; cx.fillRect(x - s * 0.45, y - s * 0.92, s * 0.9 * (1 - d.hp / d.max), Math.max(2, s * 0.07)); }
    }
  }
  function bossZeichnen(b) {
    if (b.tot) return;
    var f = fz(b.z), s = (b.gross ? 1.25 : 1) * 0.95 * P.sc0 * f, x = xz(b.x, b.z), y = yz(b.z) + Math.sin(zeit * 3) * s * 0.02;
    var welt = WELTEN[b.w], bild = emojiBild(welt.boss.e, 160);
    cx.globalCompositeOperation = 'lighter'; cx.fillStyle = 'rgba(255,60,60,' + (0.18 + 0.08 * Math.sin(zeit * 5)) + ')'; ellipse(cx, x, y - s * 0.5, s * 0.62, s * 0.55); cx.globalCompositeOperation = 'source-over';
    cx.fillStyle = 'rgba(0,0,0,.35)'; ellipse(cx, x, y, s * 0.45, s * 0.08);
    cx.drawImage(bild, x - s * 0.625, y - s * 1.1, s * 1.25, s * 1.25);
    if (b.blink > 0) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.35; cx.drawImage(bild, x - s * 0.625, y - s * 1.1, s * 1.25, s * 1.25); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
    if (b.gross) { var kr = emojiBild('👑', 80); cx.drawImage(kr, x - s * 0.25, y - s * 1.32, s * 0.5, s * 0.5); }
  }
  function truppeZeichnen(G) {
    var tr = G.tr, m = formation(tr.n, FORM), bild = schuetzeBild(G.w.gold), y0 = yz(0), idx = [];
    for (var i = 0; i < m; i++) idx.push(i);
    idx.sort(function (a, b) { return FORM[b * 2 + 1] - FORM[a * 2 + 1]; });
    if (tr.schild > 0) { cx.fillStyle = 'rgba(80,180,255,' + (0.12 + 0.05 * Math.sin(zeit * 4)) + ')'; var R = truppRadius(tr.n); ellipse(cx, xz(tr.x, 0), y0 - P.sc0 * 0.08, P.sc0 * (R + 0.08), P.sc0 * (R * 0.55 + 0.12)); }
    for (var j = 0; j < m; j++) {
      var k = idx[j], z = FORM[k * 2 + 1], f = fz(z), s = P.sc0 * 0.19 * f, x = xz(tr.x + FORM[k * 2], z), y = yz(z) - Math.abs(Math.sin(zeit * 11 + k)) * s * 0.06;
      cx.drawImage(bild, x - s * 0.36, y - s, s * 0.73, s);
    }
    /* Zahl über der Truppe */
    var R2 = truppRadius(tr.n), ty = yz(-R2 * 0.75) - P.sc0 * 0.2 - P.sc0 * R2 * 0.75 * 0.4, fs = clamp(P.sc0 * 0.1, 14, 30), txt = fmt(tr.n);
    if (G.rot > 0) G.rot -= 1 / 60;
    cx.font = '900 ' + fs + 'px ' + SCHRIFT; var tw = cx.measureText(txt).width + fs * 1.3, tx = xz(tr.x, 0);
    ty = yz(0) - P.sc0 * 0.22 - P.sc0 * R2 * 0.5;
    cx.fillStyle = G.rot > 0 ? '#e8453c' : '#2f86e8'; rundRect(tx - tw / 2, ty - fs * 0.7, tw, fs * 1.4, fs * 0.7); cx.fill();
    cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(txt, tx, ty + fs * 0.04);
  }
  function rundRect(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.lineTo(x + w - r, y); cx.arcTo(x + w, y, x + w, y + r, r); cx.lineTo(x + w, y + h - r); cx.arcTo(x + w, y + h, x + w - r, y + h, r); cx.lineTo(x + r, y + h); cx.arcTo(x, y + h, x, y + h - r, r); cx.lineTo(x, y + r); cx.arcTo(x, y, x + r, y, r); cx.closePath(); }
  function raketenZeichnen(G) {
    cx.globalCompositeOperation = 'lighter'; cx.lineCap = 'round';
    for (var i = 0; i < G.raketen.length; i++) {
      var k = G.raketen[i], z1 = k.z, z0 = Math.max(-P.D * 0.5, k.z - (k.mega ? 1.6 : 0.9)), h = k.h;
      var x1 = xz(k.x, z1), y1 = yz(z1) - h * P.sc0 * fz(z1), x0 = xz(k.x - k.vx * 0.04, z0), y0 = yz(z0) - h * P.sc0 * fz(z0);
      var lw = Math.max(1.6, P.sc0 * fz(z1) * (k.mega ? 0.06 : 0.024));
      cx.strokeStyle = k.farbe; cx.lineWidth = lw; cx.globalAlpha = 0.9;
      cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke();
      cx.globalAlpha = 0.35; cx.fillStyle = k.farbe; ellipse(cx, x1, y1, lw * 2.6, lw * 2.6);
      cx.globalAlpha = 1; cx.fillStyle = '#fff'; var r = lw * 0.75; cx.fillRect(x1 - r, y1 - r, r * 2, r * 2);
    }
    cx.globalCompositeOperation = 'source-over';
  }
  function fxZeichnen() {
    cx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < fx.length; i++) {
      var p = fx[i]; if (p.z < -P.D * 0.65) continue;
      var f = fz(p.z), x = xz(p.x, p.z), y = yz(p.z) - p.h * P.sc0 * f, a = Math.max(0, p.life / p.max);
      cx.globalAlpha = p.blitz ? a * 0.7 : a; cx.fillStyle = p.f;
      if (p.blitz) { ellipse(cx, x, y, P.sc0 * f * 0.03 * p.g, P.sc0 * f * 0.03 * p.g); continue; }
      var s = Math.max(1.4, P.sc0 * f * 0.012 * p.g); cx.fillRect(x - s / 2, y - s / 2, s, s);
    }
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  }
  function schneeZeichnen(dt) {
    cx.fillStyle = 'rgba(255,255,255,.8)';
    for (var i = 0; i < flocken.length; i++) { var f = flocken[i]; f.y += f.v * dt; if (f.y > 1) f.y = 0; var x = (f.x + Math.sin(zeit + i) * 0.01) * W; cx.fillRect(x, f.y * H, f.r, f.r); }
  }

  /* ---- Zeichnen: Anzeige oben ---- */
  function hudZeichnen(G) {
    var fs = clamp(Math.min(W, H) * 0.04, 13, 20), y = 10;
    cx.textBaseline = 'middle';
    if (G.modus === 'level') {
      var bw = Math.min(W * 0.62, 380), bx = (W - bw) / 2;
      if (!G.bossDa) {
        var anteil = clamp(G.dist / G.laenge, 0, 1);
        cx.fillStyle = 'rgba(0,0,0,.45)'; rundRect(bx, y, bw, 14, 7); cx.fill();
        cx.fillStyle = '#ffd23f'; rundRect(bx, y, Math.max(14, bw * anteil), 14, 7); cx.fill();
        cx.font = fs + 'px ' + EMO; cx.textAlign = 'center'; cx.fillStyle = '#000'; cx.fillText(G.info.gross ? '👑' : '😈', bx + bw + fs * 0.9, y + 7);
      } else {
        var hp = 0, max = 0; G.boss.forEach(function (b) { hp += Math.max(0, b.hp); max += b.max; });
        cx.fillStyle = 'rgba(0,0,0,.55)'; rundRect(bx, y, bw, 18, 9); cx.fill();
        cx.fillStyle = '#e8453c'; if (hp > 0) { rundRect(bx, y, Math.max(18, bw * hp / max), 18, 9); cx.fill(); }
        cx.font = '800 ' + fs * 0.85 + 'px ' + SCHRIFT; cx.textAlign = 'center'; cx.fillStyle = '#fff';
        var b0 = G.boss[0], name = G.boss.length > 1 ? 'Doppel-Boss' : WELTEN[b0.w].boss.n;
        cx.fillText((G.info.gross ? '👑 König ' : '') + name, W / 2, y + 9);
      }
    } else {
      cx.font = '900 ' + fs * 1.2 + 'px ' + SCHRIFT; cx.textAlign = 'center'; cx.fillStyle = '#fff';
      cx.fillText(fmt(G.dist) + ' m', W / 2, y + 10);
      if (S.rekord) { cx.font = '700 ' + fs * 0.75 + 'px ' + SCHRIFT; cx.fillStyle = G.dist > S.rekord ? '#ffd23f' : 'rgba(255,255,255,.75)'; cx.fillText(G.dist > S.rekord ? 'Neuer Rekord!' : 'Rekord: ' + fmt(S.rekord) + ' m', W / 2, y + 10 + fs * 1.05); }
    }
    /* Erfahrung und Verstärker */
    cx.font = '800 ' + fs + 'px ' + SCHRIFT; cx.textAlign = 'right'; cx.fillStyle = '#ffd23f';
    cx.fillText('⭐ +' + fmt(G.xp), W - 10, y + 40);
    cx.textAlign = 'left'; var zeile = [];
    if (G.feuerM > 1.01) zeile.push('🔥×' + G.feuerM.toFixed(1).replace('.', ','));
    if (G.tempoM > 1.01) zeile.push('⚡×' + G.tempoM.toFixed(1).replace('.', ','));
    if (G.funken > 0) zeile.push('🎆 ' + Math.ceil(G.funken) + ' s');
    if (G.tr.schild > 0) zeile.push('🛡️ ' + G.tr.schild);
    cx.fillStyle = '#fff'; cx.fillText(zeile.join('  '), 10, y + 40);
  }

  /* ---- Größe ---- */
  function groesse() {
    W = buehne.clientWidth; H = buehne.clientHeight; if (!W || !H) return;
    dpr = Math.min(2, window.devicePixelRatio || 1); if (W * H * dpr * dpr > 2.6e6) dpr = Math.max(1, Math.sqrt(2.6e6 / (W * H)));
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    quer = W > H * 1.1;
    root.classList.toggle('bb-quer', quer);
    root.classList.toggle('bb-schmal', root.clientWidth < 400);
    root.classList.toggle('bb-kurz', quer ? root.clientHeight < 460 : root.clientHeight < 700);
    P.cx = W / 2;
    P.hy = Math.round(H * (quer ? 0.3 : 0.27));
    P.gy = Math.round(H * (quer ? 0.84 : 0.79));
    P.sc0 = quer ? Math.min(W * 0.36, H * 0.7) : W * 0.46;
    if (seite === 'menue' && quer) { P.cx = W * 0.3; P.sc0 = Math.min(W * 0.25, H * 0.6); }
    if (seite === 'menue' && !quer) { P.gy = Math.round(H * 0.5); P.hy = Math.round(H * 0.2); P.sc0 = W * 0.36; }
  }

  /* ---- Steuerung: links/rechts wischen (oder Pfeiltasten) ---- */
  var zieht = null;
  buehne.addEventListener('pointerdown', function (ev) {
    if (seite !== 'spiel' || !G || G.pause || !ovEl.hidden) return;
    zieht = { id: ev.pointerId, x: ev.clientX }; try { buehne.setPointerCapture(ev.pointerId); } catch (e) {}
  });
  buehne.addEventListener('pointermove', function (ev) {
    if (!zieht || ev.pointerId !== zieht.id || !G) return;
    var dx = ev.clientX - zieht.x; zieht.x = ev.clientX;
    G.tr.tx = clamp(G.tr.tx + dx / P.sc0 * 1.25, -0.86, 0.86);
  });
  function loslassen(ev) { if (zieht && ev.pointerId === zieht.id) zieht = null; }
  buehne.addEventListener('pointerup', loslassen); buehne.addEventListener('pointercancel', loslassen);
  var tasten = { l: false, r: false };
  function taste(ev, an) {
    if (seite !== 'spiel' || !G) return;
    var k = ev.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { tasten.l = an; ev.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { tasten.r = an; ev.preventDefault(); }
    else if (an && (k === 'Escape' || k === 'p' || k === 'P')) { if (ovEl.hidden) pausieren(); else if (ovArt === 'pause') weiter(); }
  }
  function tasteRunter(ev) { taste(ev, true); } function tasteHoch(ev) { taste(ev, false); }
  window.addEventListener('keydown', tasteRunter); window.addEventListener('keyup', tasteHoch);

  /* ---- Menü ---- */
  function weltName(n) { return welterName(levelInfo(n)); }
  function menueZeichnen() {
    titelB.textContent = '🎆 Böller-Brigade';
    titelS.textContent = S.zahlen.spiele ? 'Level ' + S.level + ' · ' + weltName(S.level) : 'Vertreib die Grummel mit Feuerwerk!';
    q('.bb-rang strong').textContent = 'Rang ' + S.rang;
    q('.bb-rang small').textContent = fmt(S.xp) + ' von ' + fmt(noetig(S.rang)) + ' Erfahrung bis Rang ' + (S.rang + 1);
    q('.bb-rang .bb-xp i').style.width = Math.round(100 * S.xp / noetig(S.rang)) + '%';
    var info = levelInfo(S.level), ak = anlaufVon(S.level);
    mkEl.innerHTML =
      '<button type="button" class="bb-k bb-gruen bb-breit" data-a="los">▶ Level ' + S.level + ' spielen<small>' + (ak ? '💪 Anlauf-Bonus +' + (12 * ak) + ' %' : welterName(info) + (info.mod ? ' · ' + info.mod.s + ' ' + info.mod.n : info.gross ? ' · 👑 großer Endgegner' : '')) + '</small></button>' +
      '<button type="button" class="bb-k bb-lila" data-a="endlos">♾️ Endlos-Lauf<small>' + (S.rekord ? 'Rekord ' + fmt(S.rekord) + ' m' : 'so weit du kommst') + '</small></button>' +
      '<button type="button" class="bb-k bb-gelb" data-a="faehig">🏅 Fähigkeiten<small>was deine Brigade kann</small></button>' +
      '<button type="button" class="bb-k" data-a="wahl">🗺️ Level wählen</button>' +
      '<button type="button" class="bb-k" data-a="hilfe">❓ So geht\'s</button>';
  }
  function zeigeSeite(s) {
    seite = s;
    menueEl.hidden = s !== 'menue';
    pauseEl.hidden = s !== 'spiel';
    mehrEl.hidden = s === 'spiel';
    groesse();
    if (s === 'menue') { menueZeichnen(); M = { dist: 0, w: (Math.ceil(S.level / 10) - 1) % WELTEN.length }; }
  }

  /* ---- Lauf starten, pausieren, abrechnen ---- */
  function lauf(modus, n) {
    hideOv(); fx.length = 0; himmel.length = 0; dekoListe = []; dekoAt = 0; dekoWelt = -1;
    var ak = modus === 'level' ? anlaufVon(n) : 0;
    G = neuerLauf(modus, n, S.rang, tfVon(), null, ak);
    G.cb = rueckmeldung; G.abgerechnet = false; G.pause = false;
    zeigeSeite('spiel');
    titelB.textContent = modus === 'level' ? 'Level ' + n + ' · ' + welterName(G.info) : '♾️ Endlos-Lauf';
    titelS.textContent = modus === 'level' ? (ak ? '💪 Anlauf-Bonus +' + (12 * ak) + ' %' : G.info.mod ? G.info.mod.s + ' ' + G.info.mod.n : G.info.gross ? '👑 Großer Endgegner wartet' : '⭐ Rang ' + S.rang) : '⭐ Rang ' + S.rang + ' · so weit du kommst';
    if (!S.gesehen.steuerung) { toast('👆 Wisch nach links und rechts!'); S.gesehen.steuerung = true; sichern(); }
    else if (ak) toast(anlaufText(ak));
    else if (modus === 'level' && G.info.mod) toast(G.info.mod.s + ' ' + G.info.mod.n);
    letzt = 0; weiterlaufen();
  }
  function pausieren() {
    if (!G || G.phase !== 'lauf') return;
    G.pause = true; zieht = null;
    zeigeOv('pause', '<h2>⏸ Pause</h2><p>Die Grummel warten so lange.</p>' +
      '<button type="button" class="bb-k bb-gruen" data-a="weiter">▶ Weiter</button>' +
      '<button type="button" class="bb-k" data-a="neu">🔁 Neu starten</button>' +
      '<button type="button" class="bb-k" data-a="aufhoeren">🏠 Aufhören <small>(Erfahrung bleibt)</small></button>' +
      '<div class="bb-reihe" style="margin-top:10px"><button type="button" class="bb-k' + (S.einst.ton ? ' bb-an' : '') + '" data-a="ton">' + (S.einst.ton ? '🔊 Ton an' : '🔇 Ton aus') + '</button></div>');
  }
  function weiter() { hideOv(); if (G) G.pause = false; letzt = 0; }
  function abrechnen() {
    if (!G || G.abgerechnet) return null;
    G.abgerechnet = true;
    var sieg = G.phase === 'sieg', xp = Math.round(G.xp), erg = { sieg: sieg, xp: xp, modus: G.modus, n: G.n, neu: [], rangVor: S.rang, meter: Math.floor(G.dist), rekord: false, kills: G.kills, max: G.tr.max };
    S.zahlen.spiele++; if (sieg) { S.zahlen.siege++; S.zahlen.bosse += G.boss.length; } S.zahlen.gegner += G.kills;
    if (G.modus === 'level' && sieg) { if (G.n > S.max) S.max = G.n; if (G.n >= S.level) S.level = G.n + 1; S.anlauf = null; }
    erg.aufgehoert = !!G.aufgehoert;
    if (G.modus === 'level' && !sieg && !G.aufgehoert) { S.anlauf = { n: G.n, k: Math.min(ANLAUF_MAX, anlaufVon(G.n) + 1) }; erg.anlauf = S.anlauf.k; }
    if (G.modus === 'endlos' && erg.meter > S.rekord) { S.rekord = erg.meter; erg.rekord = true; }
    S.xp += xp; S.xpGes += xp;
    while (S.xp >= noetig(S.rang)) { S.xp -= noetig(S.rang); S.rang++; FAEHIG.forEach(function (f) { if (f.r === S.rang) erg.neu.push(f); }); }
    sichern();
    return erg;
  }
  function ergebnisZeigen(erg) {
    if (!erg) return;
    var h = '';
    if (erg.modus === 'level') h += erg.sieg ? '<div class="bb-gross">🎉🎆🎉</div><h2>Level ' + erg.n + ' geschafft!</h2>' :
      erg.aufgehoert ? '<div class="bb-gross">🏠</div><h2>Runde beendet</h2><p>Deine Erfahrung aus dieser Runde ist gespeichert.</p>' :
      '<div class="bb-gross">💥</div><h2>Die Grummel waren zu viele!</h2><p>Kein Problem: Deine Erfahrung bleibt, und mit jedem Rang wird deine Brigade stärker.</p>';
    else h += '<div class="bb-gross">♾️</div><h2>' + fmt(erg.meter) + ' m weit!</h2>' + (erg.rekord ? '<p><b>🏆 Neuer Rekord!</b></p>' : '<p>Rekord: ' + fmt(S.rekord) + ' m</p>');
    h += '<div class="bb-zahlen"><div>Grummel vertrieben<b>' + fmt(erg.kills) + '</b></div><div>Größte Truppe<b>👥 ' + fmt(erg.max) + '</b></div></div>';
    h += '<p style="margin-bottom:4px"><b>⭐ +' + fmt(erg.xp) + ' Erfahrung</b></p><div class="bb-xp"><i></i></div><p><small>' + fmt(S.xp) + ' von ' + fmt(noetig(S.rang)) + ' bis Rang ' + (S.rang + 1) + '</small></p>';
    if (S.rang > erg.rangVor) {
      h += '<h3>⭐ Rang ' + S.rang + '! Deine Brigade ist stärker geworden.</h3><div class="bb-zeilen">';
      erg.neu.forEach(function (f) { h += '<div class="bb-zeile bb-neu"><b>' + f.s + '</b><span><b>Neu: ' + f.n + '</b><br>' + f.t + '</span></div>'; });
      var a = werte(erg.rangVor), b = werte(S.rang);
      h += '<div class="bb-zeile"><b>💪</b><span>Feuerkraft +' + Math.round((b.dmg / a.dmg - 1) * 100) + ' %' + (b.start > a.start ? ' · Start-Truppe ' + b.start : '') + '</span></div></div>';
    }
    if (erg.modus === 'level') {
      if (erg.sieg) h += '<button type="button" class="bb-k bb-gruen" data-a="nochlevel" data-n="' + (erg.n + 1) + '">▶ Weiter: Level ' + (erg.n + 1) + '</button>';
      else h += (erg.anlauf ? '<div class="bb-zeilen"><div class="bb-zeile bb-neu"><b>💪</b><span><b>Anlauf-Bonus für den nächsten Versuch</b><br>+' + (12 * erg.anlauf) + ' % Feuerkraft und ' + (2 * erg.anlauf) + ' Schützen mehr zum Start.' + (erg.anlauf >= ANLAUF_MAX ? '' : ' Wird mit jedem Versuch größer.') + '</span></div></div>' : '') +
        '<button type="button" class="bb-k bb-gruen" data-a="nochlevel" data-n="' + erg.n + '">🔁 Nochmal versuchen</button>';
    } else h += '<button type="button" class="bb-k bb-gruen" data-a="endlos">🔁 Nochmal laufen</button>';
    h += '<button type="button" class="bb-k" data-a="menue">🏠 Zum Menü</button>';
    zeigeOv(erg.sieg ? 'sieg' : 'ende', h);
    if (S.rang > erg.rangVor) klang.rang();
    var bar = ovEl.querySelector('.bb-xp i');
    if (bar) { bar.style.width = (S.rang > erg.rangVor ? 0 : Math.round(100 * Math.max(0, S.xp - erg.xp) / noetig(S.rang))) + '%'; setTimeout(function () { bar.style.width = Math.round(100 * S.xp / noetig(S.rang)) + '%'; }, 60); }
    try { if (opts.onNext) opts.onNext(); } catch (e) {}
  }
  function zumMenue() { G = null; hideOv(); zeigeSeite('menue'); }

  /* ---- Fenster ---- */
  function zeigeWillkommen() {
    zeigeOv('willkommen', '<div class="bb-gross">🎆</div><h2>Willkommen bei der Böller-Brigade!</h2><p>Die Grummel wollen das Fest verderben – vertreib sie mit Feuerwerk!</p><div class="bb-zeilen">' +
      '<div class="bb-zeile"><b>👆</b><span><b>Wisch nach links und rechts.</b> Deine Truppe schießt von selbst.</span></div>' +
      '<div class="bb-zeile"><b>🚪</b><span><b>Blaue Tore</b> machen deine Truppe größer, <b>rote</b> kleiner. Schieß auf ein Tor – dann wird es besser!</span></div>' +
      '<div class="bb-zeile"><b>🛢️</b><span><b>Fässer</b> abschießen gibt einen Riesenknall. Nicht reinlaufen!</span></div>' +
      '<div class="bb-zeile"><b>⭐</b><span>Jede Runde bringt <b>Erfahrung</b> – auch eine verlorene. Mit jedem Rang wird deine Brigade stärker.</span></div></div>' +
      '<button type="button" class="bb-k bb-gruen" data-a="willkommenLos">▶ Los geht\'s!</button>');
  }
  function zeigeHilfe() {
    zeigeOv('hilfe', '<h2>❓ So geht\'s</h2><div class="bb-zeilen">' +
      '<div class="bb-zeile"><b>👆</b><span>Finger auf das Spielfeld und nach <b>links oder rechts</b> schieben. Am PC gehen auch die Pfeiltasten. Geschossen wird von selbst.</span></div>' +
      '<div class="bb-zeile"><b>🔵</b><span><b>Blaue Tore:</b> +Schützen, ×2, 🔥 mehr Feuerkraft oder ⚡ schneller schießen.</span></div>' +
      '<div class="bb-zeile"><b>🔴</b><span><b>Rote Tore</b> nehmen Schützen weg. Wenn du auf ein Tor mit Zahl schießt, wird die Zahl besser – aus Rot kann Blau werden!</span></div>' +
      '<div class="bb-zeile"><b>😈</b><span>Läuft ein Grummel in deine Truppe, nimmt er Schützen mit. Große Grummel nehmen mehr.</span></div>' +
      '<div class="bb-zeile"><b>📦</b><span>Kisten abschießen: Verstärkung oder 🎆 Funkenregen (doppelt so viele Raketen).</span></div>' +
      '<div class="bb-zeile"><b>👑</b><span>Am Ende jedes Levels kommt ein Endgegner, alle 10 Level ein ganz großer. Alle 10 Level beginnt eine neue Welt.</span></div>' +
      '<div class="bb-zeile"><b>⭐</b><span>Erfahrung macht dich stärker: Mit jedem Rang wächst die Feuerkraft, ab und zu kommt eine neue Fähigkeit dazu. Es gibt nichts zu kaufen.</span></div>' +
      '<div class="bb-zeile"><b>💪</b><span><b>Anlauf-Bonus:</b> Klappt ein Level nicht, bist du beim nächsten Versuch etwas stärker – bis es klappt.</span></div>' +
      '<div class="bb-zeile"><b>♾️</b><span><b>Endlos-Lauf:</b> immer weiter, immer schwerer – wie weit kommst du?</span></div></div>' +
      '<button type="button" class="bb-k bb-gruen" data-a="zu">👍 Alles klar</button>');
  }
  function zeigeFaehig() {
    var w = werte(S.rang), h = '<h2>🏅 Was deine Brigade kann</h2><p><b>⭐ Rang ' + S.rang + '</b> · Start-Truppe <b>' + w.start + '</b> · Feuerkraft <b>×' + w.dmg.toFixed(1).replace('.', ',') + '</b></p><div class="bb-zeilen">';
    FAEHIG.forEach(function (f) { var da = S.rang >= f.r; h += '<div class="bb-zeile' + (da ? '' : ' bb-zu') + '"><b>' + (da ? f.s : '🔒') + '</b><span><b>' + f.n + '</b>' + (da ? '' : ' · ab Rang ' + f.r) + '<br>' + f.t + '</span></div>'; });
    h += '</div><p><small>Jeder Rang macht die Feuerkraft um ' + Math.round((STEIG - 1) * 100) + ' % stärker. Erfahrung gibt es für jeden vertriebenen Grummel, für Endgegner und geschaffte Level.</small></p>';
    zeigeOv('faehig', h + '<button type="button" class="bb-k bb-gruen" data-a="zu">👍 Schön</button>');
  }
  function zeigeWahl() {
    var bis = S.max + 1, welten = Math.ceil(bis / 10), h = '<h2>🗺️ Level wählen</h2><p>Jedes geschaffte Level kannst du nochmal spielen.</p>';
    for (var wn = welten; wn >= 1; wn--) {
      var info = levelInfo(wn * 10 - 9);
      h += '<h3>' + welterName(info) + '</h3><div class="bb-lv">';
      for (var n = wn * 10 - 9; n <= wn * 10; n++) h += '<button type="button" class="bb-k' + (n === S.level ? ' bb-jetzt' : '') + '" data-a="nochlevel" data-n="' + n + '"' + (n > bis ? ' disabled' : '') + '>' + (n % 10 === 0 ? '👑' : '') + n + '</button>';
      h += '</div>';
    }
    zeigeOv('wahl', h + '<button type="button" class="bb-k" data-a="zu">✖ Schließen</button>');
  }
  function zeigeMehr() {
    var alt = null; try { alt = localStorage.getItem(KEY + '-alt'); } catch (e) {}
    zeigeOv('mehr', '<h2>☰ Mehr</h2>' +
      '<h3>Ton und Wackeln</h3><div class="bb-reihe"><button type="button" class="bb-k' + (S.einst.ton ? ' bb-an' : '') + '" data-a="ton">' + (S.einst.ton ? '🔊 Ton an' : '🔇 Ton aus') + '</button>' +
      '<button type="button" class="bb-k' + (S.einst.wackeln ? ' bb-an' : '') + '" data-a="wackeln">' + (S.einst.wackeln ? '📳 Wackeln an' : '📴 Wackeln aus') + '</button></div>' +
      '<h3>Tempo</h3><div class="bb-reihe">' +
      [['ruhig', '🐢 Gemütlich'], ['normal', '🚶 Normal'], ['flott', '🐇 Flott']].map(function (t) { return '<button type="button" class="bb-k' + (S.einst.tempo === t[0] ? ' bb-an' : '') + '" data-a="tempo" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<p><small>Gemütlich: Die Grummel laufen langsamer – gut zum Reinkommen.</small></p>' +
      (opts.heim ? '<button type="button" class="bb-k bb-gelb" data-a="heim">🏠 Zu allen Spielen</button>' : '') +
      '<button type="button" class="bb-k" data-a="hilfe">❓ So geht\'s</button>' +
      '<button type="button" class="bb-k" data-a="vonvorn">🗑️ Ganz von vorn anfangen</button>' +
      (alt ? '<button type="button" class="bb-k" data-a="zurueckholen">↩ Alten Stand zurückholen</button>' : '') +
      '<button type="button" class="bb-k bb-gruen" data-a="zu">✖ Schließen</button>');
  }
  function aktion(a, el) {
    klang.klick();
    if (a === 'los') { lauf('level', S.level); return; }
    if (a === 'endlos') { lauf('endlos', 0); return; }
    if (a === 'nochlevel') { lauf('level', +el.getAttribute('data-n')); return; }
    if (a === 'faehig') { zeigeFaehig(); return; }
    if (a === 'wahl') { zeigeWahl(); return; }
    if (a === 'hilfe') { zeigeHilfe(); return; }
    if (a === 'mehr') { if (seite === 'spiel') pausieren(); else zeigeMehr(); return; }
    if (a === 'pause') { if (ovEl.hidden) pausieren(); return; }
    if (a === 'weiter') { weiter(); return; }
    if (a === 'neu') { if (G) { var m = G.modus, n = G.n; G.phase = 'aus'; G.aufgehoert = true; abrechnen(); lauf(m, n); } return; }
    if (a === 'aufhoeren') { if (G) { G.phase = 'aus'; G.aufgehoert = true; ergebnisZeigen(abrechnen()); } return; }
    if (a === 'menue') { zumMenue(); return; }
    if (a === 'willkommenLos') { S.gesehen.willkommen = true; sichern(); hideOv(); return; }
    if (a === 'zu') { if (ovArt === 'willkommen') { S.gesehen.willkommen = true; sichern(); } hideOv(); if (seite === 'spiel' && G && G.pause) pausieren(); return; }
    if (a === 'ton') { S.einst.ton = !S.einst.ton; sichern(); if (ovArt === 'pause') pausieren(); else zeigeMehr(); return; }
    if (a === 'wackeln') { S.einst.wackeln = !S.einst.wackeln; sichern(); zeigeMehr(); return; }
    if (a === 'tempo') { S.einst.tempo = el.getAttribute('data-t'); sichern(); zeigeMehr(); return; }
    if (a === 'heim') { hideOv(); if (opts.heim) opts.heim(); return; }
    if (a === 'vonvorn') {
      zeigeOv('frage', '<h2>🗑️ Ganz von vorn?</h2><p>Rang, Erfahrung und Level fangen wieder bei 1 an. Den alten Stand kannst du danach unter „☰ Mehr“ zurückholen.</p>' +
        '<button type="button" class="bb-k bb-rot" data-a="vonvornJa">Ja, von vorn anfangen</button><button type="button" class="bb-k" data-a="zu">Nein, lieber nicht</button>');
      return;
    }
    if (a === 'vonvornJa') { try { localStorage.setItem(KEY + '-alt', JSON.stringify(S)); } catch (e) {} var ein = S.einst; S = neuerStand(); S.einst = ein; S.gesehen.willkommen = true; sichern(); hideOv(); zeigeSeite('menue'); toast('Alles auf Anfang – viel Spaß!'); return; }
    if (a === 'zurueckholen') { try { var d = JSON.parse(localStorage.getItem(KEY + '-alt') || 'null'); if (d && d.v) { localStorage.setItem(KEY + '-alt', JSON.stringify(S)); S = ergaenzen(d); sichern(); hideOv(); zeigeSeite('menue'); toast('Dein alter Stand ist wieder da.'); } } catch (e) {} return; }
  }
  root.addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('[data-a]') : null;
    if (!b || !root.contains(b) || b.disabled) return;
    aktion(b.getAttribute('data-a'), b);
  });

  /* ---- Schleife ---- */
  var raf = 0, letzt = 0, sichtbar = document.visibilityState !== 'hidden', warWeg = false;
  function bild(dt) {
    var welt;
    if (seite === 'spiel' && G) {
      welt = WELTEN[weltVon(G)];
      dekoNachschub(G.dist, weltVon(G));
      cx.clearRect(0, 0, W, H);
      himmelZeichnen(welt); himmelFeuerwerk();
      bodenZeichnen(welt, G.dist); dekoZeichnen(G.dist);
      /* Dinge auf der Straße: von hinten nach vorn */
      var liste = [], i;
      for (i = 0; i < G.gegner.length; i++) if (!G.gegner[i].tot && G.gegner[i].z < 62) liste.push(G.gegner[i]);
      for (i = 0; i < G.tore.length; i++) liste.push(G.tore[i]);
      for (i = 0; i < G.dinge.length; i++) liste.push(G.dinge[i]);
      for (i = 0; i < G.boss.length; i++) liste.push(G.boss[i]);
      liste.sort(function (a, b) { return b.z - a.z; });
      var tw = weltVon(G), truppeGemalt = false;
      for (i = 0; i < liste.length; i++) {
        var o = liste[i];
        if (!truppeGemalt && o.z < 0.3) { if (G.tr.n > 0) truppeZeichnen(G); truppeGemalt = true; }
        cx.globalAlpha = clamp((60 - o.z) / 14, 0, 1);
        if (o.t) gegnerZeichnen(o, tw); else if (o.l) torZeichnen(o); else if (o.art) dingZeichnen(o); else bossZeichnen(o);
        cx.globalAlpha = 1;
      }
      if (!truppeGemalt && G.tr.n > 0) truppeZeichnen(G);
      raketenZeichnen(G); fxZeichnen();
      if (welt.schnee) schneeZeichnen(dt);
      if (G.sternFx > 0) { G.sternFx -= dt; cx.globalCompositeOperation = 'lighter'; cx.fillStyle = 'rgba(255,240,150,' + G.sternFx * 0.25 + ')'; cx.fillRect(0, 0, W, H); cx.globalCompositeOperation = 'source-over'; }
      hudZeichnen(G);
    } else {
      if (!M) M = { dist: 0, w: 0 };
      M.dist += dt * 2.5; welt = WELTEN[M.w];
      dekoNachschub(M.dist, M.w);
      cx.clearRect(0, 0, W, H);
      himmelZeichnen(welt); himmelFeuerwerk(); bodenZeichnen(welt, M.dist); dekoZeichnen(M.dist);
      var schein = { tr: { n: Math.min(60, werte(S.rang).start + 4), x: 0, schild: 0 }, w: werte(S.rang), rot: 0 };
      truppeZeichnen(schein); fxZeichnen();
      if (welt.schnee) schneeZeichnen(dt);
    }
  }
  function schleife(now) {
    raf = 0; if (dead) return;
    if (!root.isConnected) { warWeg = true; if (G && G.phase === 'lauf') G.pause = true; return; }   /* anderer Bereich in einer App: ruhen, bis resume() kommt */
    var dt = letzt ? Math.min(0.05, (now - letzt) / 1000) : 0.016; letzt = now; zeit += dt;
    try {
      if (seite === 'spiel' && G) {
        if (!G.pause) {
          if (tasten.l !== tasten.r) G.tr.tx = clamp(G.tr.tx + (tasten.r ? 1 : -1) * 2.2 * dt, -0.86, 0.86);
          var rest = dt; while (rest > 0) { var st = Math.min(rest, 1 / 60); schritt(G, st); rest -= st; }
          if (G.phase === 'lauf' && Math.random() < dt * 6) klang.schuss();
          fxSchritt(dt, G.v);
          himmelSchritt(dt, G.phase === 'sieg' ? 0.14 : 1.1);
          if (G.phase === 'sieg' && G.ende > 3.4 && !G.abgerechnet) ergebnisZeigen(abrechnen());
          if (G.phase === 'aus' && G.ende > 1.4 && !G.abgerechnet) ergebnisZeigen(abrechnen());
        } else if (ovArt === 'sieg' || ovArt === 'ende') { himmelSchritt(dt, ovArt === 'sieg' ? 0.35 : 3); fxSchritt(dt, 0); }
        if (G.abgerechnet) { himmelSchritt(dt, ovArt === 'sieg' ? 0.35 : 3); fxSchritt(dt, 0); }
      } else { himmelSchritt(dt, 0.9); fxSchritt(dt, 0); }
      bild(dt);
    } catch (e) { try { console.error(e); } catch (e2) {} }
    if (sichtbar) raf = requestAnimationFrame(schleife);
  }
  function weiterlaufen() { if (!raf && !dead && sichtbar) { letzt = 0; raf = requestAnimationFrame(schleife); } }
  function sichtWechsel() {
    sichtbar = document.visibilityState !== 'hidden';
    if (!sichtbar) { sichern(); if (seite === 'spiel' && G && G.phase === 'lauf' && ovEl.hidden) pausieren(); if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    else weiterlaufen();
  }
  document.addEventListener('visibilitychange', sichtWechsel);
  function beimVerlassen() { if (dead) return; if (G && G.phase === 'lauf' && !G.abgerechnet) { S.xp += Math.round(G.xp); S.xpGes += Math.round(G.xp); G.xp = 0; while (S.xp >= noetig(S.rang)) { S.xp -= noetig(S.rang); S.rang++; } } sichern(); }
  window.addEventListener('pagehide', beimVerlassen);
  var ro = null;
  if (window.ResizeObserver) { ro = new ResizeObserver(function () { groesse(); }); ro.observe(root); } else window.addEventListener('resize', groesse);

  /* ---- Start ---- */
  zeigeSeite('menue');
  if (ersterStart) zeigeWillkommen();
  sichern();
  weiterlaufen();

  function back() {
    if (!ovEl.hidden) {
      if (ovArt === 'pause') { weiter(); return true; }
      if (ovArt === 'sieg' || ovArt === 'ende') { zumMenue(); return true; }
      if (ovArt === 'willkommen') { S.gesehen.willkommen = true; sichern(); }
      hideOv(); if (seite === 'spiel' && G && G.pause) pausieren(); return true;
    }
    if (seite === 'spiel') { if (G && G.phase === 'lauf') pausieren(); else zumMenue(); return true; }
    return false;
  }
  return {
    destroy: function () {
      beimVerlassen(); dead = true; if (raf) cancelAnimationFrame(raf);
      if (ro) ro.disconnect(); document.removeEventListener('visibilitychange', sichtWechsel); window.removeEventListener('pagehide', beimVerlassen);
      window.removeEventListener('keydown', tasteRunter); window.removeEventListener('keyup', tasteHoch);
      if (root.parentNode) root.parentNode.removeChild(root);
    },
    back: back,
    busy: function () { return false; },   /* Spiele bremsen nie ein Update */
    pause: function () { sichern(); if (seite === 'spiel' && G && G.phase === 'lauf' && ovEl.hidden) pausieren(); if (raf) { cancelAnimationFrame(raf); raf = 0; } },
    resume: function () { groesse(); if (seite === 'menue') menueZeichnen(); if (warWeg && seite === 'spiel' && G && G.phase === 'lauf' && ovEl.hidden) pausieren(); warWeg = false; weiterlaufen(); },
    _pruef: function () {   /* nur für die Testseite */
      return {
        S: function () { return S; }, G: function () { return G; }, seite: function () { return seite; }, ov: function () { return ovArt; },
        aktion: function (a, n) { var el = document.createElement('button'); if (n != null) { el.setAttribute('data-n', n); el.setAttribute('data-t', n); } aktion(a, el); },
        rang: function (r) { S.rang = r; S.xp = 0; sichern(); if (seite === 'menue') menueZeichnen(); },
        level: function (n) { S.level = n; S.max = Math.max(S.max, n - 1); sichern(); if (seite === 'menue') menueZeichnen(); },
        lauf: lauf, ergebnis: function (sieg) { if (!G) return; G.phase = sieg ? 'sieg' : 'aus'; G.ende = 9; },
        bossJetzt: function () { if (G && G.modus === 'level') { G.gegner.length = 0; G.tore.length = 0; G.dinge.length = 0; while (G.pi < G.plan.length && G.plan[G.pi].art !== 'boss') G.pi++; if (G.pi < G.plan.length) G.dist = G.plan[G.pi].at - 47; } },
        bot: function (art) { if (G && G.phase === 'lauf') bot(G, art || 'klug', Math.random); }
      };
    }
  };
}

window.BoellerBrigade = { start: start, _kern: { BAL: BAL, sim: sim, simWeg: simWeg, levelPlan: levelPlan, levelInfo: levelInfo, werte: werte, noetig: noetig, WELTEN: WELTEN } };
})();
