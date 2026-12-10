/* Böller-Brigade – ein eigenes Ballerspiel mit viel Feuerwerk.
   Die Grummel wollen das Fest verderben: Horde um Horde kommt die Straße entlang, am Ende jedes Levels wartet ein Endgegner.
   Man schiebt seine Truppe nur nach links und rechts – geschossen wird von selbst (bunte Feuerwerks-Raketen).
   Blaue Tore machen die Truppe größer, rote kleiner (anschießen macht sie besser), Fässer knallen, Kisten bringen Verstärkung,
   goldene Kisten machen die Waffe eine Stufe besser (Raketen, Knallfrösche, Dreifach-Raketen, Feuerkugeln, Blitz-Funken, Kanonenschläge).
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
/* Waffen: Jede goldene Kiste hebt die Waffe eine Stufe höher – dann kommt vorne etwas anderes raus.
   m = mehr Feuerkraft, fair = wie viel stärker die Waffe gegen Horden wirklich ist (für die Fairness-Rechnung). */
var WAFFEN = [
  { id: 'rakete', r: 1, s: '🚀', n: 'Raketen', t: 'Bunte Raketen fliegen auf den nächsten Grummel.', m: 1, fair: 1 },
  { id: 'frosch', r: 1, s: '🐸', n: 'Knallfrösche', t: 'Hüpfen über die Straße und knallen auch auf die Grummel daneben.', m: 1.08, fair: 1.2, spritz: 0.09, spritzF: 0.45, bogen: 1, farben: ['#7dff6a', '#3ddc97', '#c8ff5a'] },
  { id: 'dreifach', r: 1, s: '🔱', n: 'Dreifach-Raketen', t: 'Drei Raketen auf einmal im Fächer – trifft breite Horden.', m: 1.16, fair: 1.32, anz: 3 },
  { id: 'feuer', r: 3, s: '☄️', n: 'Feuerkugeln', t: 'Dicke Feuerkugeln fliegen durch zwei Grummel hindurch.', m: 1.24, fair: 1.46, durch: 2, anzF: 0.6, farben: ['#ff9f40'] },
  { id: 'blitz', r: 7, s: '🌩️', n: 'Blitz-Funken', t: 'Superschnelle Funken – der Blitz springt auf zwei Grummel weiter.', m: 1.32, fair: 1.62, kette: 2, tempo: 1.6, farben: ['#9ae6ff', '#e0f8ff'] },
  { id: 'kanone', r: 11, s: '🧨', n: 'Kanonenschläge', t: 'Schwere Böller mit Riesenknall – räumen ganze Horden weg.', m: 1.4, fair: 1.8, anzF: 0.4, spritz: 0.16, spritzF: 0.6, bogen: 2, farben: ['#ffd23f'] }
];
function waffenMax(rang) { var k = 0; for (var i = 0; i < WAFFEN.length; i++) if (WAFFEN[i].r <= rang) k = i; return k; }
function waffenKisten(n) { return BAL.ohneWaffen ? 0 : n <= 2 ? 2 : n <= 8 ? 3 : n <= 16 ? 4 : 5; }   /* so viele goldene Kisten liegen in Level n */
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
var BAL = { endlosM: 52, fairExp: 0.85, steigG: 1.085, lin: 0.008, bossLin: 0.035, horde: 1.4, boss: 340, plusA: 3, plusB: 1.2, mal: 12, zweiGut: 0.35, lad: 4, fass: 150, waffeM: 230, waffeFair: 1 };   /* Stellschrauben (per Rechen-Spieler abgestimmt) */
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
function waffenKiste(r, e, at) { return { art: 'kiste', at: at, x: (r() * 2 - 1) * 0.35, inhalt: 'waffe', wert: plusWert(e, 1, false) }; }   /* ist die Waffe schon ganz oben, gibt es stattdessen Schützen */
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
  var teile = 13 + Math.min(10, Math.floor(n / 5)), rw = rng(n * 4211 + 3), wk = waffenKisten(n), wStellen = {};
  for (var k = 1; k <= wk; k++) wStellen[Math.max(0, Math.round(k * teile / (wk + 1)) - 1)] = true;   /* goldene Waffen-Kisten, gleichmäßig verteilt */
  plan.push(torPaar(r, n, at, true, glueck)); at += 14;
  for (var i = 0, ohne = 0; i < teile; i++) {
    var vorher = plan.length;
    at = abschnitt(r, n, at, mod, plan, gew, glueck, ohne >= 2 ? 'tore' : null);   /* spätestens jeder 3. Abschnitt hat Tore */
    ohne = plan.slice(vorher).some(function (p) { return p.art === 'tore'; }) ? 0 : ohne + 1;
    if (n >= 12 && i === Math.floor(teile / 2) && r() < 0.5) { plan.push({ art: 'riese', at: at, x: (r() * 2 - 1) * 0.4 }); at += 10; }
    if (wStellen[i]) { plan.push(waffenKiste(rw, n, at)); at += 5; }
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
  var reihe = plan.slice().sort(function (a, b) { return a.at - b.at; }), nI = werte(n).start, mI = 1, wI = 0, wMax = waffenMax(n);
  reihe.forEach(function (p) {
    if (p.art === 'kiste' && p.inhalt === 'waffe') {   /* fast jeder holt sich die goldene Kiste */
      if (wI < wMax) { mI *= 1 + BAL.waffeFair * (WAFFEN[wI + 1].fair / WAFFEN[wI].fair - 1); wI++; } else nI = Math.min(999, nI + p.wert);
      return;
    }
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
var LEER = { boom: function () {}, ton: function () {}, toast: function () {}, aua: function () {}, treffer: function () {}, blitz: function () {}, mehr: function () {} };
var ANLAUF_MAX = 5;
function neuerLauf(modus, n, rang, tf, zufall, anlauf) {
  var w = werte(rang);
  anlauf = Math.min(ANLAUF_MAX, anlauf || 0);
  if (anlauf) { w.dmg *= 1 + 0.12 * anlauf; w.start += 2 * anlauf; }   /* Anlauf-Bonus: nach jedem verlorenen Versuch etwas stärker */
  var G = { modus: modus, n: n, rang: rang, w: w, tf: tf || 1, t: 0, dist: 0, v: 0, vSoll: 6.2, rand: zufall || Math.random,
    tr: { n: w.start, x: 0, tx: 0, schild: w.schild, max: w.start }, gegner: [], tore: [], dinge: [], raketen: [], boss: [], fx: [],
    anlauf: anlauf, phase: 'lauf', ende: 0, xp: 0, kills: 0, emit: 0, feuerM: 1, tempoM: 1, funken: 0, sternT: 14, verstT: 8, megaT: 7, biss: 0,
    arena: false, bossDa: false, bosseTot: 0, cb: LEER, verlust: 0, toreGut: 0, ws: 0, wsMax: waffenMax(rang), waffeAt: 60 };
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
    if (G.next >= G.waffeAt && !BAL.ohneWaffen) { G.plan.push(waffenKiste(r, e, G.next)); G.next += 5; G.waffeAt += BAL.waffeM; continue; }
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
    if (G.modus === 'endlos') s *= Math.pow(WAFFEN[G.ws].fair, BAL.fairExp);   /* im Endlos-Lauf wachsen die Grummel mit deiner Waffe mit */
    if (p.art === 'horde') {
      for (i = 0; i < p.liste.length; i++) { var g = p.liste[i], ty = TYP[g.t]; G.gegner.push({ t: g.t, x: g.x, z: z + g.dz, hp: ty.hp * s, max: ty.hp * s, ph: G.rand() * 6.28, blink: 0 }); }
    } else if (p.art === 'riese') G.gegner.push({ t: 'm', x: p.x, z: z, hp: TYP.m.hp * s, max: TYP.m.hp * s, ph: 0, blink: 0, krone: true });
    else if (p.art === 'tore') {
      var lad = BAL.lad * s;
      G.tore.push({ z: z, l: { a: p.l.a, v: p.l.v, lad: 0, schritt: lad, start: p.l.v }, r: { a: p.r.a, v: p.r.v, lad: 0, schritt: lad, start: p.r.v }, done: false, puls: 0 });
    } else if (p.art === 'fass') G.dinge.push({ art: 'fass', x: p.x, z: z, hp: 8 * s, max: 8 * s, s: s });
    else if (p.art === 'kiste') { var khp = (p.inhalt === 'waffe' ? 14 : 20) * s; G.dinge.push({ art: 'kiste', x: p.x, z: z, hp: khp, max: khp, inhalt: p.inhalt, wert: p.wert }); }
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
  if (tr.n <= 0) { tr.n = 0; if (G.phase === 'lauf') { G.phase = 'aus'; G.ende = 0; G.cb.ton('aus'); G.cb.boom(tr.x, 0, 0.3, '#ff6a3d', 40, 2.2, 'aus'); } }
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
  G.cb.boom(d.x, d.z, 0.3, '#ffb03a', 46, 3.2, 'fass'); G.cb.boom(d.x, d.z, 0.5, '#ffffff', 18, 2.2, 'funken'); G.cb.ton('fass');
}
function oeffne(G, d) {
  d.weg = true;
  if (d.inhalt === 'waffe' && G.ws < G.wsMax) {
    G.ws++; var wf = WAFFEN[G.ws]; G.waffeFx = 1.2;
    G.cb.toast('⬆ Neue Waffe: ' + wf.s + ' ' + wf.n + '!'); G.cb.ton('waffe'); G.cb.boom(G.tr.x, 0.3, 0.35, '#ffd23f', 34, 2.2, 'waffe');
  }
  else if (d.inhalt === 'truppe' || d.inhalt === 'waffe') { G.tr.n = Math.min(999, G.tr.n + d.wert); if (G.tr.n > G.tr.max) G.tr.max = G.tr.n; G.cb.toast('📦 +' + d.wert + ' Schützen!'); }
  else { G.funken = 6; G.cb.toast('🎆 Funkenregen – doppelt so viele Raketen!'); }
  G.cb.boom(d.x, d.z, 0.3, '#ffd23f', 30, 2, 'kiste'); G.cb.ton('kiste');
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
  G.cb.ton(gut ? 'tor' : 'torweh'); G.cb.boom(tr.x, 0.6, 0.5, gut ? '#4dc3ff' : '#ff4d4d', 24, 2, 'tor'); G.cb.mehr(torText(t), gut);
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
function rakete(G, dmg, i, m, mega) {   /* ein Schuss der aktuellen Waffe (Dreifach-Raketen: drei im Fächer) */
  var wf = mega ? WAFFEN[0] : WAFFEN[G.ws], n = wf.anz || 1, ok = false;
  for (var j = 0; j < n; j++) ok = einSchuss(G, dmg / n, i, m, mega, wf, n > 1 ? (j - (n - 1) / 2) * 0.3 : 0) || ok;
  return ok;
}
function einSchuss(G, dmg, i, m, mega, wf, off) {
  var tr = G.tr, k = (i % m) * 2, sx = tr.x + FORM[k] + off * 0.2, sz = FORM[k + 1], z = mega ? null : ziel(G, sx + off), vx = off * 1.4, tempo = wf.tempo || 1, zeit = 0;
  if (mega) { var best = null; G.boss.forEach(function (b) { if (b.hp > 0) best = b; }); if (!best) G.gegner.forEach(function (e) { if (!e.tot && e.z > 0.5 && e.z < G.w.range && (!best || e.hp > best.hp)) best = e; }); if (!best) return false; z = best; }
  if (z) { zeit = Math.max(0.15, (z.z - sz) / (VZ * tempo + G.v + E_TEMPO)); vx = clamp((z.x - sx) / zeit, -2.2, 2.2); }
  var life = G.w.range / (VZ * tempo) * (mega ? 1.6 : 1), fa = wf.farben;
  G.raketen.push({ x: sx, z: sz + 0.1, vx: vx, dmg: dmg, life: life, l0: life, zeit: zeit || life * 0.7, tempo: tempo, w: mega ? 0 : WAFFEN.indexOf(wf), bogen: mega ? 0 : wf.bogen || 0,
    durch: G.w.durch + (mega ? 0 : wf.durch || 0), kr: G.w.kracher, mega: !!mega, spritz: mega ? 0 : wf.spritz || 0, spritzF: wf.spritzF || 0, kette: mega ? 0 : wf.kette || 0,
    farbe: fa ? fa[Math.floor(G.rand() * fa.length)] : G.w.bunt ? 'hsl(' + Math.floor(G.t * 120 + i * 37) % 360 + ',100%,62%)' : BUNT[Math.floor(G.rand() * 7)], h: 0.28 });
  return true;
}
function flaeche(G, x, z, r2, dmg, ausser) {   /* Knall trifft auch die Grummel rundherum */
  for (var i = 0; i < G.gegner.length; i++) { var o = G.gegner[i]; if (o === ausser || o.tot) continue; var dx = o.x - x, dz = (o.z - z) * 0.5; if (dx * dx + dz * dz < r2) { o.hp -= dmg; o.blink = 0.08; if (o.hp <= 0) toeten(G, o); } }
}
function kette(G, e, dmg, n) {   /* der Blitz springt weiter zum nächsten Grummel */
  var von = e, schon = [e];
  for (var j = 0; j < n; j++) {
    var best = null, bd = 0.5;
    for (var i = 0; i < G.gegner.length; i++) { var o = G.gegner[i]; if (o.tot || o.z < 0.3 || schon.indexOf(o) >= 0) continue; var dx = o.x - von.x, dz = (o.z - von.z) * 0.5, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = o; } }
    if (!best) return;
    G.cb.blitz(von.x, von.z, best.x, best.z);
    best.hp -= dmg; best.blink = 0.08; if (best.hp <= 0) toeten(G, best);
    schon.push(best); von = best;
  }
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
    for (i = G.raketen.length - 1; i >= 0; i--) { G.raketen[i].z += VZ * G.raketen[i].tempo * dt; G.raketen[i].life -= dt; if (G.raketen[i].life <= 0) G.raketen.splice(i, 1); }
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
  var wf = WAFFEN[G.ws], rate = G.w.rate * G.tempoM * (G.funken > 0 ? 2 : 1), dmg = G.w.dmg * G.feuerM, tfak = truppFaktor(tr.n), dps = 10 * rate * tfak * dmg * wf.m;
  var sicht = Math.min(34, 8 + Math.sqrt(tr.n) * 3) * (G.funken > 0 ? 1.5 : 1) * (G.w.doppel ? 1.15 : 1) * (wf.anzF || 1), pro = dps / sicht;
  if (G.waffeFx > 0) G.waffeFx -= dt;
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
    k.z += VZ * k.tempo * dt; k.x += k.vx * dt; k.life -= dt;
    if (k.bogen) { var q = Math.min(1, (k.l0 - k.life) / k.zeit); k.h = k.bogen === 1 ? 0.05 + Math.abs(Math.sin(q * Math.PI * 2)) * 0.2 : 0.1 + 0.18 * (1 - q) + Math.sin(q * Math.PI) * 0.75; }   /* Frösche hüpfen, Kanonenschläge fliegen im Bogen */
    var hit = trefferSuche(G, k, z0);
    if (hit) {
      G.cb.treffer(k.x, k.z, k.h, hit.art, k.w);
      if (hit.art === 'gegner') {
        var ziel0 = hit.o, tot = treffeGegner(G, ziel0, k.dmg, k.kr || k.mega);
        if (k.spritz) flaeche(G, ziel0.x, ziel0.z, k.spritz, k.dmg * k.spritzF, ziel0);
        if (k.kette) kette(G, ziel0, k.dmg * 0.6, k.kette);
        if (tot && k.durch > 0) { k.durch--; k.zuletzt = ziel0; } else weg = true;
      } else if (hit.art === 'boss') { hit.o.hp -= k.dmg; hit.o.blink = 0.06; weg = true; if (k.spritz) flaeche(G, k.x, k.z, k.spritz, k.dmg * k.spritzF); if (k.mega) G.cb.boom(k.x, k.z, 0.6, '#ffffff', 30, 2.5, 'mega'); }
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
    if (e.z < 0.25 + R * 0.6 && Math.abs(e.x - tr.x) < R + ty.r) { e.tot = true; verlust(G, ty.kill); G.cb.boom(e.x, Math.max(0.1, e.z), 0.15, '#ff5a5a', 10, 1.2, 'aua'); }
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
    if (d.inhalt === 'waffe' && !d.weg && d.z < 12) d.x += clamp(tr.x - d.x, -1, 1) * 0.9 * dt;   /* die goldene Kiste schwebt zur Truppe */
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
    if (b.hp <= 0) { if (!b.tot) { b.tot = true; G.bosseTot++; G.xp += lvXp(G.n) * 0.15 / G.boss.length; G.cb.boom(b.x, b.z, 0.7, '#ffd23f', 80, 4, 'boss'); G.cb.boom(b.x, b.z, 0.9, '#ff4d4d', 50, 3, 'funken'); G.cb.ton('bossweg'); } continue; }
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
    else for (i = 0; i < G.dinge.length; i++) { var wk = G.dinge[i]; if (wk.inhalt === 'waffe' && !wk.weg && wk.z > 0.3 && wk.z < 8) z = wk.x; }   /* goldene Kiste holen */
  }
  if (art !== 'faul') for (i = 0; i < G.dinge.length; i++) { var d = G.dinge[i]; if (d.art === 'fass' && !d.weg && d.z > 0 && d.z < 3 && Math.abs(d.x - z) < 0.35) z = d.x > 0 ? d.x - 0.5 : d.x + 0.5; }
  if (!G.botT || G.t > G.botT) { G.botT = G.t + (art === 'klug' ? 0.15 : 0.4); tr.tx = z; }
}
function sim(n, rang, opts) {
  opts = opts || {};
  var r = rng(opts.seed || (n * 31 + rang * 7 + 1)), G = neuerLauf(opts.modus || 'level', n, rang, opts.tf || 1, r, opts.anlauf), dt = 1 / 30, t = 0;
  var bossAb = 0, truppeBoss = 0;
  while (G.phase === 'lauf' && t < (opts.maxZeit || 300)) { bot(G, opts.art || 'normal', r); schritt(G, dt); t += dt; if (G.bossDa && !bossAb) { bossAb = t; truppeBoss = G.tr.n; } if (opts.beob) opts.beob(G, t); }
  return { sieg: G.phase === 'sieg', xp: Math.round(G.xp), zeit: Math.round(t), weg: Math.round(G.dist), truppeMax: G.tr.max, rest: G.tr.n, kills: G.kills, waffe: G.ws,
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
'.bb-toast{position:absolute;left:50%;top:162px;transform:translate(-50%,-14px);background:rgba(20,10,40,.88);color:#fff;border-radius:16px;padding:10px 18px;font-size:19px;font-weight:800;opacity:0;transition:opacity .25s,transform .25s;pointer-events:none;z-index:15;max-width:92%;text-align:center;box-shadow:0 6px 20px rgba(0,0,0,.35)}',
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

/* ---- Bilder (einmal vorgezeichnet, dann nur noch kopiert – das hält das Spiel flüssig) ----
   Alles mit Licht und Schatten: Das Licht kommt von oben links, das Feuerwerk gibt einen warmen Schein von unten rechts. */
var bilder = {}, gegnerFarbe = '';
function leinwand(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
function ellipse(x, cx, cy, rx, ry) { x.beginPath(); x.ellipse(cx, cy, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, 6.2832); x.fill(); }
function h2(v) { v = Math.round(clamp(v, 0, 255)); return (v < 16 ? '0' : '') + v.toString(16); }
function mx(a, b, t) { var p = hexRgb(a), q = hexRgb(b); return '#' + h2(p[0] + (q[0] - p[0]) * t) + h2(p[1] + (q[1] - p[1]) * t) + h2(p[2] + (q[2] - p[2]) * t); }
function rgba(h, a) { var p = hexRgb(h); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')'; }
function hslHex(h) { var l = 0.62, a = Math.min(l, 1 - l), f = function (n) { var k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return '#' + h2(f(0) * 255) + h2(f(8) * 255) + h2(f(4) * 255); }
function alsHex(f) { if (f.charAt(0) === '#') return f; var m = /hsl\((\d+)/.exec(f); return hslHex(m ? Math.round(+m[1] / 20) * 20 % 360 : 0); }
function rr(x, a, b, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
/* eine runde, glänzende Form mit Licht und Schatten */
function kugel(x, cx, cy, rx, ry, f, glanz, ohneRand) {
  x.save(); x.translate(cx, cy); x.scale(1, ry / rx);
  var g = x.createRadialGradient(-rx * 0.36, -rx * 0.42, rx * 0.05, 0, 0, rx);
  g.addColorStop(0, mx(f, '#ffffff', 0.5)); g.addColorStop(0.32, f); g.addColorStop(0.8, mx(f, '#000000', 0.4)); g.addColorStop(1, mx(f, '#000000', 0.62));
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, rx, 0, 6.2832); x.fill();
  if (!ohneRand) { x.globalCompositeOperation = 'lighter'; x.strokeStyle = 'rgba(255,160,110,.26)'; x.lineWidth = rx * 0.08; x.beginPath(); x.arc(0, 0, rx * 0.94, 0.2, 1.7); x.stroke(); x.globalCompositeOperation = 'source-over'; }
  if (glanz) { var gx = -rx * 0.34, gy = -rx * 0.48, gr = rx * 0.4, h = x.createRadialGradient(gx, gy, 0, gx, gy, gr); h.addColorStop(0, 'rgba(255,255,255,' + glanz + ')'); h.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = h; x.beginPath(); x.arc(gx, gy, gr, 0, 6.2832); x.fill(); }
  x.restore();
}
function schatten(x, cx, cy, rx, ry, a) { x.save(); x.translate(cx, cy); x.scale(1, ry / rx); var g = x.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(0.55, 'rgba(0,0,0,' + (a * 0.55) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, rx, 0, 6.2832); x.fill(); x.restore(); }
function zyl(x, x0, x1, f) { var g = x.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, mx(f, '#000000', 0.5)); g.addColorStop(0.28, mx(f, '#ffffff', 0.32)); g.addColorStop(0.55, f); g.addColorStop(1, mx(f, '#000000', 0.58)); return g; }
function auge(x, cx, cy, r, iris, glueht) {
  kugel(x, cx, cy, r, r * 1.08, '#f2ede6', 0, true);
  if (glueht) { x.globalCompositeOperation = 'lighter'; var gg = x.createRadialGradient(cx, cy + r * 0.2, 0, cx, cy + r * 0.2, r * 1.5); gg.addColorStop(0, rgba(iris, 0.85)); gg.addColorStop(1, rgba(iris, 0)); x.fillStyle = gg; ellipse(x, cx, cy + r * 0.2, r * 1.5, r * 1.5); x.globalCompositeOperation = 'source-over'; }
  var ig = x.createRadialGradient(cx, cy + r * 0.3, 0, cx, cy + r * 0.25, r * 0.56); ig.addColorStop(0, mx(iris, '#ffffff', 0.4)); ig.addColorStop(1, mx(iris, '#000000', 0.35));
  x.fillStyle = ig; ellipse(x, cx, cy + r * 0.25, r * 0.52, r * 0.56);
  x.fillStyle = '#0c0610'; ellipse(x, cx, cy + r * 0.28, r * 0.25, r * 0.3);
  x.fillStyle = 'rgba(255,255,255,.95)'; ellipse(x, cx - r * 0.16, cy + r * 0.08, r * 0.14, r * 0.13);
}
function braue(x, cx, cy, w, dir, f) {   /* böse Augenbraue; dir zeigt zur Gesichtsmitte */
  x.fillStyle = f; x.beginPath();
  x.moveTo(cx - dir * w * 0.55, cy - w * 0.28); x.lineTo(cx + dir * w * 0.5, cy + w * 0.05); x.lineTo(cx + dir * w * 0.45, cy + w * 0.25); x.lineTo(cx - dir * w * 0.55, cy - w * 0.05); x.closePath(); x.fill();
}
function maul(x, cx, cy, w, tief) {   /* offenes, grimmiges Maul mit Zähnen */
  x.fillStyle = '#2a0812'; x.beginPath(); x.moveTo(cx - w / 2, cy + w * 0.08); x.quadraticCurveTo(cx, cy - w * 0.3, cx + w / 2, cy + w * 0.08); x.quadraticCurveTo(cx, cy + w * (0.2 + tief), cx - w / 2, cy + w * 0.08); x.fill();
  x.fillStyle = '#c23a4a'; ellipse(x, cx, cy + w * (0.06 + tief * 0.6), w * 0.2, w * 0.07);
  x.fillStyle = '#fffaf0';
  [[-0.27, 1], [0.27, 1], [-0.1, 0.7], [0.1, 0.7]].forEach(function (z) { var zx = cx + z[0] * w, top = cy - w * 0.12 + Math.abs(z[0]) * w * 0.35; x.beginPath(); x.moveTo(zx - w * 0.06, top - w * 0.02); x.lineTo(zx + w * 0.06, top - w * 0.02); x.lineTo(zx, top + w * 0.13 * z[1]); x.closePath(); x.fill(); });
}
function horn(x, bx, by, dir, s) {
  var g = x.createLinearGradient(bx, by, bx + dir * 26 * s, by - 44 * s); g.addColorStop(0, '#b8a27a'); g.addColorStop(0.55, '#fff4d8'); g.addColorStop(1, '#6a5a3a');
  x.fillStyle = g; x.beginPath(); x.moveTo(bx - 10 * dir * s, by + 6); x.quadraticCurveTo(bx + dir * 2 * s, by - 30 * s, bx + dir * 26 * s, by - 46 * s); x.quadraticCurveTo(bx + dir * 14 * s, by - 16 * s, bx + 12 * dir * s, by + 4); x.closePath(); x.fill();
}
function krone(x, cx, cy, w) {   /* cy = Unterkante */
  var g = x.createLinearGradient(0, cy - w * 0.5, 0, cy); g.addColorStop(0, '#fff6b0'); g.addColorStop(0.45, '#ffc928'); g.addColorStop(1, '#9a5a08');
  x.fillStyle = g; x.strokeStyle = '#6a3a04'; x.lineWidth = w * 0.025; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(cx - w / 2, cy); x.lineTo(cx - w / 2, cy - w * 0.34); x.lineTo(cx - w * 0.25, cy - w * 0.16); x.lineTo(cx, cy - w * 0.5); x.lineTo(cx + w * 0.25, cy - w * 0.16); x.lineTo(cx + w / 2, cy - w * 0.34); x.lineTo(cx + w / 2, cy); x.closePath(); x.fill(); x.stroke();
  var bg = x.createLinearGradient(0, cy - w * 0.12, 0, cy); bg.addColorStop(0, '#ffe066'); bg.addColorStop(1, '#a86a0a'); x.fillStyle = bg; x.fillRect(cx - w / 2, cy - w * 0.12, w, w * 0.12);
  kugel(x, cx, cy - w * 0.06, w * 0.07, w * 0.06, '#e8233c', 0.9, true); kugel(x, cx - w * 0.3, cy - w * 0.06, w * 0.05, w * 0.045, '#2a7ae8', 0.9, true); kugel(x, cx + w * 0.3, cy - w * 0.06, w * 0.05, w * 0.045, '#2a7ae8', 0.9, true);
  [[-0.5, -0.34], [0, -0.5], [0.5, -0.34]].forEach(function (p) { kugel(x, cx + p[0] * w, cy + p[1] * w, w * 0.05, w * 0.05, '#ffd84a', 0.9, true); });
}
function kronenBild() { if (bilder.krone) return bilder.krone; var c = leinwand(200, 130), x = c.getContext('2d'); krone(x, 100, 118, 180); bilder.krone = c; return c; }

/* Grummel: fünf Sorten, je zwei Laufbilder */
function gegnerBild(t, farbe, fr) {
  if (gegnerFarbe !== farbe) { for (var k0 in bilder) if (k0.indexOf('G:') === 0) delete bilder[k0]; gegnerFarbe = farbe; }
  var key = 'G:' + t + farbe + fr; if (bilder[key]) return bilder[key];
  var px = t === 'm' ? 400 : t === 'k' ? 320 : t === 'b' ? 224 : 144, c = leinwand(px, px), x = c.getContext('2d');
  x.scale(px / 160, px / 160);
  var f = t === 'f' ? mx(farbe, '#ffd23f', 0.45) : t === 'b' ? mx(farbe, '#c0392b', 0.4) : t === 'k' ? mx(farbe, '#3a2050', 0.4) : t === 'm' ? mx(farbe, '#7a1a2a', 0.5) : farbe;
  var dk = mx(f, '#000000', 0.45), sw = fr ? 1 : -1, gross = t === 'b' || t === 'k' || t === 'm';
  schatten(x, 80, 147, 52, 10, 0.55);
  kugel(x, 56, 139 - (sw > 0 ? 6 : 0), 16, 10, dk, 0.35, true);
  kugel(x, 104, 139 - (sw < 0 ? 6 : 0), 16, 10, dk, 0.35, true);
  if (gross) { horn(x, 50, 56, -1, t === 'b' ? 0.9 : 1.1); horn(x, 110, 56, 1, t === 'b' ? 0.9 : 1.1); }
  kugel(x, 25, 96 + sw * 6, 13, 16, mx(f, '#000000', 0.15), 0.4, true);
  kugel(x, 135, 96 - sw * 6, 13, 16, mx(f, '#000000', 0.15), 0.4, true);
  kugel(x, 80, 88, 55, 53, f, 0.75);
  x.fillStyle = rgba(mx(f, '#ffffff', 0.5), 0.26); ellipse(x, 80, 114, 30, 19);   /* Bauch */
  if (t === 'k' || t === 'm') {   /* Panzer */
    kugel(x, 34, 66, 24, 17, '#8d96a8', 0.85); kugel(x, 126, 66, 24, 17, '#8d96a8', 0.85);
    x.fillStyle = '#3e4454'; [[26, 62], [38, 57], [122, 57], [134, 62]].forEach(function (p) { ellipse(x, p[0], p[1], 2.4, 2.4); });
    var bg = x.createLinearGradient(0, 118, 0, 130); bg.addColorStop(0, '#6a4a2a'); bg.addColorStop(1, '#2a1a0a'); x.fillStyle = bg;
    x.save(); x.beginPath(); x.ellipse(80, 88, 55, 53, 0, 0, 6.2832); x.clip(); x.fillRect(20, 120, 120, 11); x.restore();
    var gg = x.createLinearGradient(0, 117, 0, 133); gg.addColorStop(0, '#fff0a0'); gg.addColorStop(1, '#a8700a'); x.fillStyle = gg; rr(x, 72, 117, 16, 16, 3); x.fill();
  }
  if (t === 'f') {   /* Stirnband und Tempo-Striche */
    var sb = x.createLinearGradient(0, 40, 0, 52); sb.addColorStop(0, '#ff6a5a'); sb.addColorStop(1, '#a8121e');
    x.save(); x.beginPath(); x.ellipse(80, 88, 55, 53, 0, 0, 6.2832); x.clip(); x.fillStyle = sb; x.fillRect(20, 40, 120, 11); x.restore();
    x.fillStyle = sb; x.beginPath(); x.moveTo(122, 44); x.lineTo(150, 32); x.lineTo(145, 45); x.lineTo(152, 56); x.lineTo(120, 51); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.moveTo(4, 70); x.lineTo(18, 70); x.moveTo(1, 86); x.lineTo(14, 86); x.moveTo(6, 102); x.lineTo(16, 102); x.stroke();
  }
  var bf = mx(f, '#000000', 0.72), ir = t === 'm' ? '#ff3a2a' : t === 'k' ? '#ff7a1a' : '#ffc21a';
  auge(x, 61, 80, 14, ir, t === 'm' || t === 'k'); auge(x, 99, 80, 14, ir, t === 'm' || t === 'k');
  braue(x, 60, 63, 34, 1, bf); braue(x, 100, 63, 34, -1, bf);
  maul(x, 80, 118, 46, gross ? 0.12 : 0.05);
  if (t === 'k') { x.strokeStyle = rgba(mx(f, '#ffffff', 0.5), 0.6); x.lineWidth = 2.4; x.beginPath(); x.moveTo(108, 92); x.lineTo(122, 110); x.moveTo(110, 104); x.lineTo(119, 99); x.stroke(); }
  if (t === 'm') krone(x, 80, 42, 62);
  bilder[key] = c; return c;
}

/* Schütze von hinten: Helm, Raketen-Rucksack, Werfer auf der Schulter */
function raketchen(x, cx, top, f) {
  x.fillStyle = zyl(x, cx - 2.7, cx + 2.7, f); x.fillRect(cx - 2.7, top, 5.4, 11);
  x.fillStyle = '#e8e8ee'; x.beginPath(); x.moveTo(cx - 2.7, top); x.lineTo(cx, top - 5.5); x.lineTo(cx + 2.7, top); x.closePath(); x.fill();
}
function schuetzeBild(gold, fr) {
  var key = 'S:' + (gold ? 'g' : '') + fr; if (bilder[key]) return bilder[key];
  var c = leinwand(96, 132), x = c.getContext('2d'), sw = fr ? 1 : -1; x.scale(1.5, 1.5);
  schatten(x, 32, 84, 21, 5, 0.6);
  x.fillStyle = zyl(x, 20, 31, '#22336e'); rr(x, 20, 57, 11, sw > 0 ? 21 : 25, 4); x.fill();
  x.fillStyle = zyl(x, 33, 44, '#22336e'); rr(x, 33, 57, 11, sw < 0 ? 21 : 25, 4); x.fill();
  kugel(x, 25.5, sw > 0 ? 78 : 82, 7, 3.6, '#2a2018', 0.5, true); kugel(x, 38.5, sw < 0 ? 78 : 82, 7, 3.6, '#2a2018', 0.5, true);
  var jf = gold ? '#3a5fd0' : '#2f6fe0';
  x.fillStyle = zyl(x, 8, 16, mx(jf, '#000000', 0.1)); rr(x, 8.5, 38, 7.5, 20, 3.5); x.fill();
  x.fillStyle = zyl(x, 48, 56, mx(jf, '#000000', 0.1)); rr(x, 48, 38, 7.5, 18, 3.5); x.fill();
  kugel(x, 12, 58, 4, 3.6, '#e0a880', 0.3, true); kugel(x, 52, 56, 4, 3.6, '#e0a880', 0.3, true);
  x.fillStyle = zyl(x, 13, 51, jf); x.beginPath(); x.moveTo(15, 63); x.lineTo(13.5, 42); x.quadraticCurveTo(14, 30, 32, 29); x.quadraticCurveTo(50, 30, 50.5, 42); x.lineTo(49, 63); x.quadraticCurveTo(32, 67, 15, 63); x.fill();
  x.fillStyle = '#20160e'; x.fillRect(14.5, 57, 35, 4);
  raketchen(x, 24.5, 31, '#e8453c'); raketchen(x, 32, 28.5, '#ffd23f'); raketchen(x, 39.5, 31, '#3ddc97');
  var rg = x.createLinearGradient(20, 36, 44, 58); rg.addColorStop(0, '#a8763c'); rg.addColorStop(1, '#5a3814'); x.fillStyle = rg; rr(x, 20, 36, 24, 21, 4); x.fill();
  x.fillStyle = 'rgba(0,0,0,.25)'; rr(x, 20, 36, 24, 6, 3); x.fill();
  x.fillStyle = gold ? '#ffe066' : '#d8b04a'; x.fillRect(30.5, 40, 3, 4);
  x.save(); x.translate(46, 36); x.rotate(0.2);
  x.fillStyle = zyl(x, -4.5, 4.5, gold ? '#d8a020' : '#c8322a'); rr(x, -4.5, -28, 9, 30, 3); x.fill();
  x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(-4.5, -20, 9, 2.5); x.fillRect(-4.5, -11, 9, 2.5);
  x.fillStyle = '#3a3a40'; rr(x, -5.5, -30, 11, 4, 1.5); x.fill(); x.fillStyle = '#0a0a0a'; ellipse(x, 0, -30, 4, 1.6);
  x.restore();
  x.fillStyle = '#d9a27a'; ellipse(x, 32, 30, 6.5, 4.5);
  kugel(x, 32, 21, 13.5, 12.5, gold ? '#ffd23a' : '#f0b030', gold ? 0.95 : 0.8);
  x.fillStyle = gold ? '#a8700a' : '#8a5a10'; ellipse(x, 32, 29.5, 14, 2.6);
  if (gold) { x.fillStyle = '#fff6c0'; ellipse(x, 32, 9.5, 2.5, 2.5); }
  bilder[key] = c; return c;
}

/* Endgegner: jede Welt hat ihren eigenen */
var BOSS_F = ['#8a5a32', '#3f9a4a', '#86ccf0', '#3a2624', '#ff7ab8', '#9aa4b6', '#f08a1e', '#c89458', '#e6dca4', '#8a4ac8'];
function flamme(x, cx, by, w, h) {
  var g = x.createLinearGradient(0, by, 0, by - h); g.addColorStop(0, 'rgba(255,250,210,.95)'); g.addColorStop(0.35, 'rgba(255,180,40,.85)'); g.addColorStop(0.75, 'rgba(240,70,20,.6)'); g.addColorStop(1, 'rgba(160,20,0,0)');
  x.fillStyle = g; x.beginPath(); x.moveTo(cx - w, by); x.quadraticCurveTo(cx - w * 1.1, by - h * 0.55, cx, by - h); x.quadraticCurveTo(cx + w * 1.1, by - h * 0.55, cx + w, by); x.quadraticCurveTo(cx, by + w * 0.4, cx - w, by); x.fill();
}
function splitter(x, bx, by, rot, h, w, f) {
  x.save(); x.translate(bx, by); x.rotate(rot);
  var g = x.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, rgba(mx(f, '#ffffff', 0.55), 0.95)); g.addColorStop(0.5, rgba(f, 0.8)); g.addColorStop(1, rgba(mx(f, '#000000', 0.35), 0.9));
  x.fillStyle = g; x.beginPath(); x.moveTo(-w, 0); x.lineTo(-w, -h * 0.72); x.lineTo(0, -h); x.lineTo(w, -h * 0.72); x.lineTo(w, 0); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = Math.max(0.006, w * 0.12); x.stroke();
  x.strokeStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(0, -h); x.lineTo(0, 0); x.stroke();
  x.restore();
}
function bossBild(w) {
  var key = 'B:' + w; if (bilder[key]) return bilder[key];
  var alt = Object.keys(bilder).filter(function (k) { return k.indexOf('B:') === 0; }); if (alt.length > 2) delete bilder[alt[0]];
  var c = leinwand(480, 480), x = c.getContext('2d'), r = rng(w * 41 + 9), i;
  x.scale(2.4, 2.4);
  var f = BOSS_F[w], dk = mx(f, '#000000', 0.5), bf = mx(f, '#000000', 0.78), arm = mx(f, '#000000', 0.15);
  var ey = 94, ex = 26, er = 17, ir = '#ffc21a', glueht = false, gesicht = true, mundY = 148;
  schatten(x, 100, 190, 78, 13, 0.6);
  kugel(x, 68, 181, 21, 12, dk, 0.35, true); kugel(x, 132, 181, 21, 12, dk, 0.35, true);
  /* hinter dem Körper */
  if (w === 0 || w === 7) { kugel(x, 46, 52, 23, 23, f, 0.45); kugel(x, 154, 52, 23, 23, f, 0.45); x.fillStyle = w === 0 ? '#d89a88' : '#f0d8b0'; ellipse(x, 46, 55, 11, 11); ellipse(x, 154, 55, 11, 11); }
  if (w === 4) [-1, 1].forEach(function (s) {   /* Bonbon-Papier */
    var bx = 100 + s * 64; x.fillStyle = '#ffd0e6'; x.beginPath(); x.moveTo(bx, 112); x.lineTo(bx + s * 34, 80); x.lineTo(bx + s * 27, 112); x.lineTo(bx + s * 34, 144); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(255,90,160,.6)'; x.lineWidth = 3; x.beginPath(); x.moveTo(bx + s * 8, 104); x.lineTo(bx + s * 30, 88); x.moveTo(bx + s * 8, 120); x.lineTo(bx + s * 30, 136); x.stroke();
  });
  if (w === 9) for (i = 0; i < 6; i++) {   /* Fangarme */
    var tx = 46 + i * 21.6, dir = i < 3 ? -1 : 1;
    x.lineCap = 'round'; x.strokeStyle = mx(f, '#000000', 0.12 + (i % 2) * 0.12); x.lineWidth = 15;
    x.beginPath(); x.moveTo(tx, 130); x.quadraticCurveTo(tx + dir * 6, 170, tx + dir * 20, 178); x.quadraticCurveTo(tx + dir * 30, 182, tx + dir * 26, 168); x.stroke();
    x.fillStyle = 'rgba(255,220,240,.55)'; for (var j = 0; j < 3; j++) ellipse(x, tx + dir * (2 + j * 5), 150 + j * 9, 2.6, 2);
  }
  if (w === 1) {   /* Kaktus-Arme */
    x.fillStyle = zyl(x, 12, 38, f); rr(x, 12, 50, 26, 78, 13); x.fill(); x.fillStyle = zyl(x, 162, 188, f); rr(x, 162, 50, 26, 78, 13); x.fill();
    x.fillStyle = arm; rr(x, 24, 104, 30, 24, 12); x.fill(); rr(x, 146, 104, 30, 24, 12); x.fill();
  } else if (w !== 9) { kugel(x, 24, 122, 18, 24, arm, 0.4, true); kugel(x, 176, 122, 18, 24, arm, 0.4, true); }
  /* Körper */
  if (w === 1) kugel(x, 100, 106, 62, 80, f, 0.5);
  else if (w === 6) kugel(x, 100, 118, 82, 64, f, 0.55);
  else if (w === 9) kugel(x, 100, 94, 70, 68, f, 0.7);
  else kugel(x, 100, 112, 74, 70, f, w === 4 || w === 5 ? 0.95 : 0.7);
  /* was jede Welt besonders macht */
  if (w === 0) {   /* Grummel-Bär */
    kugel(x, 100, 136, 32, 24, '#d8b088', 0.4, true); kugel(x, 100, 122, 11, 8, '#1a1010', 0.9, true); mundY = 150; ey = 90;
    x.fillStyle = '#f4ecd8'; [14, 22, 30, 170, 178, 186].forEach(function (k) { x.beginPath(); x.moveTo(k - 3, 140); x.lineTo(k + 3, 140); x.lineTo(k, 151); x.fill(); });
  } else if (w === 1) {   /* Kaktus-Koloss */
    x.save(); x.beginPath(); x.ellipse(100, 106, 62, 80, 0, 0, 6.2832); x.clip();
    x.strokeStyle = 'rgba(0,50,10,.32)'; x.lineWidth = 3; [-2, -1, 1, 2].forEach(function (k) { x.beginPath(); x.moveTo(100 + k * 20, 26); x.quadraticCurveTo(100 + k * 30, 106, 100 + k * 20, 186); x.stroke(); });
    x.restore();
    x.strokeStyle = 'rgba(255,255,225,.9)'; x.lineWidth = 1.3; x.beginPath();
    for (i = 0; i < 46; i++) { var a = r() * 6.283, d = Math.sqrt(r()), sx = 100 + Math.cos(a) * d * 56, sy = 106 + Math.sin(a) * d * 74, b = r() * 6.283; x.moveTo(sx, sy); x.lineTo(sx + Math.cos(b) * 4, sy + Math.sin(b) * 4); }
    x.stroke();
    for (i = 0; i < 5; i++) { var pa = i * 1.2566 - 1.57; kugel(x, 100 + Math.cos(pa) * 9, 28 + Math.sin(pa) * 7, 8, 6, '#ff6aa8', 0.6, true); }
    kugel(x, 100, 28, 5, 4, '#ffd23f', 0.8, true); ey = 88; mundY = 140;
  } else if (w === 2) {   /* Eis-Brummer */
    ir = '#3ad8ff'; glueht = true;
    [[56, 54, -0.5, 22], [100, 44, 0, 30], [144, 54, 0.5, 22], [78, 46, -0.25, 18], [122, 46, 0.25, 18]].forEach(function (k) { splitter(x, k[0], k[1], k[2], k[3], 6, '#bfe8ff'); });
    x.fillStyle = 'rgba(255,255,255,.7)'; for (i = 0; i < 60; i++) { var a2 = r() * 6.283, d2 = Math.sqrt(r()) * 0.95; ellipse(x, 100 + Math.cos(a2) * d2 * 70, 112 + Math.sin(a2) * d2 * 66, 1 + r() * 1.4, 1 + r() * 1.4); }
  } else if (w === 3) {   /* Lava-Grummel */
    ir = '#ffe040'; glueht = true;
    x.save(); x.beginPath(); x.ellipse(100, 112, 74, 70, 0, 0, 6.2832); x.clip(); x.globalCompositeOperation = 'lighter'; x.lineJoin = 'round';
    for (var pass = 0; pass < 2; pass++) {
      x.strokeStyle = pass ? 'rgba(255,190,60,.95)' : 'rgba(255,90,20,.35)'; x.lineWidth = pass ? 2.2 : 8; var r2 = rng(77); x.beginPath();
      for (i = 0; i < 9; i++) { var lx = 40 + r2() * 120, ly = 60 + r2() * 110; x.moveTo(lx, ly); for (var j2 = 0; j2 < 4; j2++) { lx += (r2() - 0.5) * 30; ly += (r2() - 0.3) * 18; x.lineTo(lx, ly); } }
      x.stroke();
    }
    x.restore();
    x.globalCompositeOperation = 'lighter'; flamme(x, 100, 50, 18, 46); flamme(x, 72, 56, 12, 30); flamme(x, 128, 56, 12, 30); x.globalCompositeOperation = 'source-over';
  } else if (w === 4) {   /* Kaugummi-Klops */
    x.fillStyle = 'rgba(255,255,255,.5)'; x.save(); x.translate(70, 72); x.rotate(-0.6); ellipse(x, 0, 0, 22, 8); x.restore();
    var spr = ['#ffd23f', '#4dc3ff', '#3ddc97', '#ffffff', '#b06bff'];
    for (i = 0; i < 30; i++) { var a3 = r() * 6.283, d3 = 0.3 + r() * 0.62, sx3 = 100 + Math.cos(a3) * d3 * 66, sy3 = 100 + Math.sin(a3) * d3 * 52; if (sy3 > 126 || (sy3 > 76 && sy3 < 112 && Math.abs(sx3 - 100) < 48)) continue; x.save(); x.translate(sx3, sy3); x.rotate(r() * 3); x.fillStyle = spr[i % 5]; rr(x, -4, -1.4, 8, 2.8, 1.4); x.fill(); x.restore(); }
  } else if (w === 5) {   /* Blech-Brummer */
    gesicht = false;
    x.strokeStyle = 'rgba(30,36,50,.45)'; x.lineWidth = 2; x.beginPath(); x.ellipse(100, 116, 73, 18, 0, 0.08, Math.PI - 0.08); x.stroke();
    for (i = 0; i < 9; i++) { var a4 = 0.3 + i * 0.32; kugel(x, 100 + Math.cos(a4) * 71, 116 + Math.sin(a4) * 17, 2.6, 2.6, '#6a7286', 0.9, true); }
    x.strokeStyle = '#3a4050'; x.lineWidth = 3; x.beginPath(); x.moveTo(100, 44); x.lineTo(100, 18); x.stroke();
    x.globalCompositeOperation = 'lighter'; var ag = x.createRadialGradient(100, 14, 0, 100, 14, 16); ag.addColorStop(0, 'rgba(255,90,60,.9)'); ag.addColorStop(1, 'rgba(255,40,20,0)'); x.fillStyle = ag; ellipse(x, 100, 14, 16, 16); x.globalCompositeOperation = 'source-over';
    kugel(x, 100, 14, 6, 6, '#ff3a2a', 0.9, true);
    var vg = x.createLinearGradient(0, 78, 0, 112); vg.addColorStop(0, '#2a3242'); vg.addColorStop(1, '#0a0e16'); x.fillStyle = vg; rr(x, 48, 78, 104, 34, 16); x.fill(); x.strokeStyle = '#5a6478'; x.lineWidth = 2; x.stroke();
    x.globalCompositeOperation = 'lighter';
    [76, 124].forEach(function (k) { var g = x.createRadialGradient(k, 96, 0, k, 96, 22); g.addColorStop(0, 'rgba(170,255,255,1)'); g.addColorStop(0.3, 'rgba(40,220,255,.8)'); g.addColorStop(1, 'rgba(0,120,255,0)'); x.fillStyle = g; ellipse(x, k, 96, 22, 13); });
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#0a0e16'; x.beginPath(); x.moveTo(52, 80); x.lineTo(98, 93); x.lineTo(98, 80); x.closePath(); x.fill(); x.beginPath(); x.moveTo(148, 80); x.lineTo(102, 93); x.lineTo(102, 80); x.closePath(); x.fill();
    x.fillStyle = '#141820'; rr(x, 66, 132, 68, 24, 6); x.fill();
    x.strokeStyle = '#7a8498'; x.lineWidth = 2.2; x.beginPath(); for (i = 0; i < 6; i++) { x.moveTo(74 + i * 10.4, 135); x.lineTo(74 + i * 10.4, 153); } x.stroke();
  } else if (w === 6) {   /* Kürbis-König */
    gesicht = false;
    x.save(); x.beginPath(); x.ellipse(100, 118, 82, 64, 0, 0, 6.2832); x.clip(); x.strokeStyle = 'rgba(110,40,0,.38)'; x.lineWidth = 3.2;
    [26, 54].forEach(function (k) { x.beginPath(); x.ellipse(100, 118, k, 64, 0, 0, 6.2832); x.stroke(); }); x.beginPath(); x.moveTo(100, 54); x.lineTo(100, 182); x.stroke(); x.restore();
    x.save(); x.translate(100, 58); x.rotate(0.15); x.fillStyle = zyl(x, -8, 8, '#5a6a24'); rr(x, -8, -22, 16, 24, 5); x.fill(); x.restore();
    x.fillStyle = '#3a8a2a'; x.save(); x.translate(120, 50); x.rotate(-0.4); ellipse(x, 0, 0, 16, 6); x.restore();
    var lg0 = x.createRadialGradient(100, 120, 4, 100, 120, 70); lg0.addColorStop(0, '#fff6b0'); lg0.addColorStop(0.5, '#ffc030'); lg0.addColorStop(1, '#e06010'); x.fillStyle = lg0;
    [[58, 80, 94, 100, 62, 108], [142, 80, 106, 100, 138, 108], [90, 114, 100, 100, 110, 114], [50, 130, 64, 144, 74, 134, 86, 150, 100, 138, 114, 150, 126, 134, 136, 144, 150, 130, 140, 164, 60, 164]].forEach(function (p) { x.beginPath(); x.moveTo(p[0], p[1]); for (var k = 2; k < p.length; k += 2) x.lineTo(p[k], p[k + 1]); x.closePath(); x.fill(); });
    x.globalCompositeOperation = 'lighter'; var lg1 = x.createRadialGradient(100, 120, 0, 100, 120, 80); lg1.addColorStop(0, 'rgba(255,200,80,.32)'); lg1.addColorStop(1, 'rgba(255,120,20,0)'); x.fillStyle = lg1; ellipse(x, 100, 120, 80, 60); x.globalCompositeOperation = 'source-over';
  } else if (w === 7) {   /* Riesen-Teddy */
    kugel(x, 100, 138, 30, 22, '#ecd0a8', 0.4, true); kugel(x, 100, 125, 10, 7, '#2a1a12', 0.9, true); mundY = 152;
    x.setLineDash([4, 3]); x.strokeStyle = 'rgba(90,50,20,.6)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(100, 162); x.lineTo(100, 182); x.stroke();
    x.fillStyle = '#7aa8d8'; rr(x, 128, 142, 28, 24, 4); x.fill(); x.strokeStyle = '#ffffff'; rr(x, 130, 144, 24, 20, 3); x.stroke(); x.setLineDash([]);
  } else if (w === 8) {   /* Mond-Monster */
    ir = '#ff5a3a'; glueht = true;
    [[64, 66, 12], [134, 62, 9], [150, 122, 14], [54, 136, 10], [120, 170, 8], [88, 50, 6], [162, 152, 7]].forEach(function (k) { var g = x.createRadialGradient(k[0] + k[2] * 0.3, k[1] + k[2] * 0.3, 0, k[0], k[1], k[2]); g.addColorStop(0, mx(f, '#000000', 0.12)); g.addColorStop(0.75, mx(f, '#000000', 0.3)); g.addColorStop(1, mx(f, '#ffffff', 0.35)); x.fillStyle = g; ellipse(x, k[0], k[1], k[2], k[2] * 0.85); });
  } else if (w === 9) {   /* Kristall-Krake */
    ir = '#ffe14a'; glueht = true; ey = 86; mundY = 128;
    splitter(x, 72, 44, -0.4, 20, 5, '#6ae0ff'); splitter(x, 128, 44, 0.4, 20, 5, '#6ae0ff'); splitter(x, 100, 36, 0, 28, 7, '#b48cff');
    x.fillStyle = rgba(mx(f, '#ffffff', 0.35), 0.35); [[58, 108, 7], [142, 104, 6], [70, 64, 5], [136, 70, 5]].forEach(function (k) { ellipse(x, k[0], k[1], k[2], k[2] * 0.8); });
  }
  if (gesicht) {
    if (w === 7) [100 - ex, 100 + ex].forEach(function (k) { kugel(x, k, ey, 14, 14, '#141414', 0.85, true); x.fillStyle = 'rgba(255,255,255,.35)'; [[-3, -3], [3, -3], [-3, 3], [3, 3]].forEach(function (p) { ellipse(x, k + p[0], ey + p[1], 1.6, 1.6); }); });
    else { auge(x, 100 - ex, ey, er, ir, glueht); auge(x, 100 + ex, ey, er, ir, glueht); }
    braue(x, 100 - ex, ey - 19, 42, 1, bf); braue(x, 100 + ex, ey - 19, 42, -1, bf);
    maul(x, 100, mundY, 52, 0.12);
  }
  if (w === 4) { var bx2 = 130, by2 = mundY + 8; x.fillStyle = 'rgba(255,140,200,.45)'; ellipse(x, bx2, by2, 16, 15); x.fillStyle = 'rgba(255,255,255,.7)'; ellipse(x, bx2 - 5, by2 - 6, 4, 3); x.strokeStyle = 'rgba(255,90,170,.6)'; x.lineWidth = 1.5; x.beginPath(); x.arc(bx2, by2, 15.5, 0, 6.2832); x.stroke(); }
  bilder[key] = c; return c;
}

/* Fass und Kiste */
function fassBild() {
  if (bilder.fass) return bilder.fass;
  var c = leinwand(120, 156), x = c.getContext('2d'), i; x.scale(1.2, 1.2);
  schatten(x, 50, 123, 46, 8, 0.6);
  function hw(y) { var t = (y - 20) / 100; return 32 + 16 * t * (1 - t); }
  x.fillStyle = zyl(x, 14, 86, '#c4261c');
  x.beginPath(); x.moveTo(18, 20); x.quadraticCurveTo(10, 70, 18, 120); x.ellipse(50, 120, 32, 6, 0, Math.PI, 0, true); x.lineTo(82, 120); x.quadraticCurveTo(90, 70, 82, 20); x.closePath(); x.fill();
  [32, 70, 108].forEach(function (y) { var w2 = hw(y); x.fillStyle = zyl(x, 50 - w2, 50 + w2, '#8a92a2'); x.beginPath(); x.ellipse(50, y - 3, w2, 5.5, 0, 0, Math.PI); x.ellipse(50, y + 3, w2, 5.5, 0, Math.PI, 0, true); x.closePath(); x.fill(); });
  x.fillStyle = '#7a1612'; ellipse(x, 50, 20, 32, 7); x.strokeStyle = '#e0503c'; x.lineWidth = 2; x.beginPath(); x.ellipse(50, 20, 31, 6.5, 0, 0, 6.2832); x.stroke();
  kugel(x, 62, 19, 4.5, 2.2, '#6a6a72', 0.7, true);
  x.fillStyle = '#ffd23f'; x.strokeStyle = '#1a1a1a'; x.lineWidth = 2.6; x.lineJoin = 'round'; x.beginPath(); x.moveTo(50, 50); x.lineTo(68, 84); x.lineTo(32, 84); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#1a1a1a'; x.beginPath(); for (i = 0; i < 16; i++) { var a = i * 0.3927, rad = i % 2 ? 3.6 : 8.5; x.lineTo(50 + Math.cos(a) * rad, 73 + Math.sin(a) * rad); } x.closePath(); x.fill();
  x.fillStyle = 'rgba(255,255,255,.2)'; rr(x, 26, 24, 6, 92, 3); x.fill();
  bilder.fass = c; return c;
}
function kisteBild(gold) {   /* Holzkiste – oder die goldene Waffen-Kiste (schwebt, deshalb ohne eigenen Schatten) */
  var key = gold ? 'kisteG' : 'kiste'; if (bilder[key]) return bilder[key];
  var c = leinwand(140, 140), x = c.getContext('2d'), r = rng(3), i; x.scale(1.4, 1.4);
  var F = gold ? ['#ffe58a', '#c8901a', '#8a5a08', '#fff2b0', '#e0a830', 'rgba(110,60,0,.5)', 'rgba(140,80,0,.25)', '#fff6d0'] : ['#c98c4a', '#8a5626', '#6a3e16', '#e6ae6c', '#b87a3a', 'rgba(70,36,10,.5)', 'rgba(90,50,20,.22)', '#b8b8c0'];
  if (!gold) schatten(x, 50, 94, 50, 8, 0.6);
  var g = x.createLinearGradient(0, 26, 0, 94); g.addColorStop(0, F[0]); g.addColorStop(1, F[1]); x.fillStyle = g; x.fillRect(8, 26, 84, 68);
  x.strokeStyle = F[5]; x.lineWidth = 1.2; x.beginPath(); [43, 60, 77].forEach(function (y) { x.moveTo(8, y); x.lineTo(92, y); }); x.stroke();
  x.strokeStyle = F[6]; x.lineWidth = 0.8; x.beginPath(); for (i = 0; i < 14; i++) { var y = 28 + r() * 64, x0 = 10 + r() * 50; x.moveTo(x0, y); x.quadraticCurveTo(x0 + 12, y + (r() - 0.5) * 4, x0 + 26, y); } x.stroke();
  var rahmen = F[2];
  x.save(); x.beginPath(); x.rect(16, 33, 68, 54); x.clip(); x.strokeStyle = rahmen; x.lineWidth = 9; x.beginPath(); x.moveTo(14, 90); x.lineTo(86, 30); x.stroke(); x.restore();
  x.fillStyle = rahmen; x.fillRect(8, 26, 84, 7); x.fillRect(8, 87, 84, 7); x.fillRect(8, 26, 8, 68); x.fillRect(84, 26, 8, 68);
  x.fillStyle = 'rgba(255,240,200,' + (gold ? 0.6 : 0.25) + ')'; x.fillRect(8, 26, 84, 1.5); x.fillRect(8, 26, 1.5, 68);
  var t = x.createLinearGradient(0, 12, 0, 26); t.addColorStop(0, F[3]); t.addColorStop(1, F[4]); x.fillStyle = t; x.beginPath(); x.moveTo(8, 26); x.lineTo(92, 26); x.lineTo(84, 12); x.lineTo(16, 12); x.closePath(); x.fill();
  x.strokeStyle = F[5]; x.lineWidth = 1; x.beginPath(); x.moveTo(36, 26); x.lineTo(38.5, 12); x.moveTo(64, 26); x.lineTo(61.5, 12); x.stroke();
  x.fillStyle = F[7]; [[12, 29], [88, 29], [12, 90], [88, 90]].forEach(function (p) { ellipse(x, p[0], p[1], 1.6, 1.6); });
  if (gold) { x.fillStyle = 'rgba(255,255,255,.5)'; x.save(); x.translate(30, 50); x.rotate(-0.7); ellipse(x, 0, 0, 16, 3); x.restore(); }
  bilder[key] = c; return c;
}
function kanonenBild() {   /* Kanonenschlag: schwere dunkle Kugel mit Lunte */
  if (bilder.kanone) return bilder.kanone;
  var c = leinwand(64, 64), x = c.getContext('2d');
  kugel(x, 30, 36, 22, 22, '#3c3c48', 0.8);
  x.strokeStyle = '#8a6a3a'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.moveTo(42, 18); x.quadraticCurveTo(48, 8, 56, 8); x.stroke();
  x.fillStyle = '#d8b04a'; rr(x, 37, 13, 10, 7, 2); x.fill();
  bilder.kanone = c; return c;
}

/* Licht, Feuer, Rauch */
function glutBild(f) {
  f = alsHex(f); var key = 'L:' + f; if (bilder[key]) return bilder[key];
  var c = leinwand(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.16, rgba(mx(f, '#ffffff', 0.4), 0.85)); g.addColorStop(0.45, rgba(f, 0.32)); g.addColorStop(1, rgba(f, 0));
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); bilder[key] = c; return c;
}
function weichBild(f) {
  var key = 'W:' + f; if (bilder[key]) return bilder[key];
  var c = leinwand(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, rgba(f, 0.9)); g.addColorStop(0.5, rgba(f, 0.35)); g.addColorStop(1, rgba(f, 0));
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); bilder[key] = c; return c;
}
function feuerballBild(v) {
  var key = 'F:' + v; if (bilder[key]) return bilder[key];
  var c = leinwand(128, 128), x = c.getContext('2d'), r = rng(v * 71 + 5), i;
  x.globalCompositeOperation = 'lighter';
  for (i = 0; i < 16; i++) {
    var a = r() * 6.283, d = r() * 24, px = 64 + Math.cos(a) * d, py = 64 + Math.sin(a) * d * 0.9, rad = 16 + r() * 22, g = x.createRadialGradient(px, py, 0, px, py, rad);
    g.addColorStop(0, 'rgba(255,236,190,.5)'); g.addColorStop(0.4, 'rgba(255,150,50,.36)'); g.addColorStop(0.75, 'rgba(200,50,15,.14)'); g.addColorStop(1, 'rgba(100,20,0,0)');
    x.fillStyle = g; x.beginPath(); x.arc(px, py, rad, 0, 6.2832); x.fill();
  }
  var k = x.createRadialGradient(64, 64, 0, 64, 64, 30); k.addColorStop(0, 'rgba(255,255,240,.95)'); k.addColorStop(0.5, 'rgba(255,220,140,.5)'); k.addColorStop(1, 'rgba(255,160,60,0)');
  x.fillStyle = k; x.beginPath(); x.arc(64, 64, 30, 0, 6.2832); x.fill();
  bilder[key] = c; return c;
}
function rauchBild(v) {
  var key = 'R:' + v; if (bilder[key]) return bilder[key];
  var c = leinwand(128, 128), x = c.getContext('2d'), r = rng(v * 53 + 11), i;
  for (i = 0; i < 18; i++) {
    var hell = i >= 13, px = 64 + (r() - 0.5) * 46 - (hell ? 9 : 0), py = 64 + (r() - 0.5) * 40 - (hell ? 11 : 0), rad = (hell ? 12 : 18) + r() * 20, g = x.createRadialGradient(px, py, 0, px, py, rad);
    g.addColorStop(0, hell ? 'rgba(175,165,175,.16)' : 'rgba(88,82,92,.34)'); g.addColorStop(0.6, hell ? 'rgba(160,150,160,.08)' : 'rgba(70,66,76,.2)'); g.addColorStop(1, 'rgba(60,56,66,0)');
    x.fillStyle = g; x.beginPath(); x.arc(px, py, rad, 0, 6.2832); x.fill();
  }
  bilder[key] = c; return c;
}
function fleckBild() {
  if (bilder.fleck) return bilder.fleck;
  var c = leinwand(128, 64), x = c.getContext('2d'), r = rng(19), i, g = x.createRadialGradient(64, 32, 0, 64, 32, 32);
  g.addColorStop(0, 'rgba(12,8,6,.85)'); g.addColorStop(0.6, 'rgba(20,12,8,.5)'); g.addColorStop(1, 'rgba(20,12,8,0)');
  x.save(); x.scale(2, 1); x.fillStyle = g; x.beginPath(); x.arc(32, 32, 32, 0, 6.2832); x.fill(); x.restore();
  x.fillStyle = 'rgba(10,6,4,.5)'; for (i = 0; i < 40; i++) { var a = r() * 6.283, d = 0.5 + r() * 0.5; ellipse(x, 64 + Math.cos(a) * d * 60, 32 + Math.sin(a) * d * 28, 1 + r() * 3, 1 + r() * 2); }
  bilder.fleck = c; return c;
}

/* Dinge am Straßenrand (Maße in Straßen-Einheiten: Breite, Höhe; Fußpunkt unten in der Mitte) */
var DEKO_MASS = { baum: [0.9, 1.1], herbstbaum: [0.9, 1.1], lampion: [0.5, 1.25], laterne: [0.5, 1.2], kaktus: [0.62, 0.85], fels: [0.75, 0.42], lava: [0.85, 0.5], tanne: [0.62, 1.1], schneemann: [0.5, 0.85], lolli: [0.5, 1.06], zuckerstange: [0.46, 0.86], kuerbis: [0.5, 0.42], bude: [0.85, 0.82], planet: [0.8, 0.5], kristall: [0.7, 0.82] };
var DEKO_LICHT = { lampion: [0, -0.95, 0.34], laterne: [0, -0.97, 0.36], lava: [0, -0.1, 0.32], kristall: [0, -0.35, 0.36], kuerbis: [0, -0.14, 0.22] };
function dekoBild(art, f, v) {
  var key = 'D:' + art + (f || '') + (v || 0); if (bilder[key]) return bilder[key];
  var m = art === 'haus' ? [0.62, 0.95 + (v || 0) * 0.35] : DEKO_MASS[art] || [0.5, 0.5], K = 150, B = 0.03;
  var c = leinwand(m[0] * K, m[1] * K), x = c.getContext('2d'), r = rng(art.length * 97 + (v || 0) * 13 + 1), i, g;
  x.translate(c.width / 2, art === 'planet' ? c.height / 2 : c.height - B * K); x.scale(K, K);
  if (art === 'baum' || art === 'herbstbaum') {
    schatten(x, 0, 0, 0.36, 0.07, 0.5);
    x.fillStyle = zyl(x, -0.06, 0.06, '#6a4424'); x.fillRect(-0.055, -0.52, 0.11, 0.52);
    var gf = art === 'baum' ? ['#246a30', '#32904a', '#4cb65a'] : ['#b8421a', '#dc6e22', '#f2a83a'];
    kugel(x, -0.2, -0.56, 0.2, 0.17, gf[0], 0.2, true); kugel(x, 0.2, -0.58, 0.2, 0.17, gf[0], 0.2, true);
    kugel(x, 0, -0.7, 0.3, 0.27, gf[1], 0.3); kugel(x, -0.12, -0.86, 0.19, 0.17, gf[2], 0.45, true); kugel(x, 0.13, -0.84, 0.16, 0.15, gf[2], 0.4, true);
  } else if (art === 'lampion') {
    schatten(x, 0, 0, 0.12, 0.03, 0.5);
    x.fillStyle = zyl(x, -0.025, 0.025, '#4a4450'); x.fillRect(-0.022, -1.0, 0.044, 1.0);
    kugel(x, 0, -0.95, 0.17, 0.2, f, 0.5, true);
    x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 0.008; [0.07, 0.14].forEach(function (k) { x.beginPath(); x.ellipse(0, -0.95, k, 0.2, 0, 0, 6.2832); x.stroke(); });
    x.globalCompositeOperation = 'lighter'; g = x.createRadialGradient(0, -0.95, 0, 0, -0.95, 0.17); g.addColorStop(0, 'rgba(255,240,200,.7)'); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; ellipse(x, 0, -0.95, 0.17, 0.2); x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#2a2430'; rr(x, -0.06, -1.17, 0.12, 0.035, 0.012); x.fill(); rr(x, -0.05, -0.765, 0.1, 0.03, 0.01); x.fill();
  } else if (art === 'laterne') {
    schatten(x, 0, 0, 0.12, 0.03, 0.5);
    x.fillStyle = zyl(x, -0.05, 0.05, '#2c2c38'); rr(x, -0.05, -0.08, 0.1, 0.08, 0.02); x.fill();
    x.fillStyle = zyl(x, -0.022, 0.022, '#34343f'); x.fillRect(-0.02, -0.9, 0.04, 0.84);
    x.fillStyle = '#22222c'; x.beginPath(); x.moveTo(-0.1, -1.04); x.lineTo(0.1, -1.04); x.lineTo(0.05, -1.1); x.lineTo(-0.05, -1.1); x.closePath(); x.fill();
    g = x.createLinearGradient(0, -1.04, 0, -0.9); g.addColorStop(0, '#fff6d0'); g.addColorStop(1, '#ffc860'); x.fillStyle = g;
    x.beginPath(); x.moveTo(-0.085, -1.04); x.lineTo(0.085, -1.04); x.lineTo(0.06, -0.9); x.lineTo(-0.06, -0.9); x.closePath(); x.fill(); x.strokeStyle = '#22222c'; x.lineWidth = 0.012; x.stroke();
    x.fillStyle = '#22222c'; x.fillRect(-0.065, -0.905, 0.13, 0.02);
  } else if (art === 'kaktus') {
    schatten(x, 0, 0, 0.22, 0.05, 0.5);
    var kf = '#3c8a3a';
    x.fillStyle = zyl(x, -0.24, -0.165, kf); rr(x, -0.24, -0.62, 0.075, 0.22, 0.037); x.fill();
    x.fillStyle = zyl(x, -0.24, -0.06, kf); rr(x, -0.24, -0.47, 0.18, 0.075, 0.037); x.fill();
    x.fillStyle = zyl(x, 0.155, 0.23, kf); rr(x, 0.155, -0.54, 0.075, 0.22, 0.037); x.fill();
    x.fillStyle = zyl(x, 0.06, 0.23, kf); rr(x, 0.06, -0.37, 0.17, 0.075, 0.037); x.fill();
    x.fillStyle = zyl(x, -0.085, 0.085, kf); rr(x, -0.085, -0.76, 0.17, 0.76, 0.085); x.fill();
    x.strokeStyle = 'rgba(0,40,10,.35)'; x.lineWidth = 0.01; x.beginPath(); x.moveTo(-0.035, -0.72); x.lineTo(-0.035, -0.02); x.moveTo(0.035, -0.72); x.lineTo(0.035, -0.02); x.stroke();
    x.fillStyle = 'rgba(255,255,230,.85)'; for (i = 0; i < 40; i++) ellipse(x, (r() - 0.5) * 0.15, -0.05 - r() * 0.68, 0.008, 0.008);
    kugel(x, 0, -0.77, 0.045, 0.035, '#ff5a9a', 0.6, true);
  } else if (art === 'fels') {
    schatten(x, 0, 0, 0.34, 0.06, 0.55);
    x.fillStyle = mx(f, '#000000', 0.25); x.beginPath(); x.moveTo(-0.32, 0); x.lineTo(-0.22, -0.24); x.lineTo(0.04, -0.34); x.lineTo(0.28, -0.14); x.lineTo(0.34, 0); x.closePath(); x.fill();
    x.fillStyle = mx(f, '#ffffff', 0.2); x.beginPath(); x.moveTo(-0.22, -0.24); x.lineTo(0.04, -0.34); x.lineTo(0.02, -0.12); x.lineTo(-0.27, -0.06); x.closePath(); x.fill();
    x.fillStyle = f; x.beginPath(); x.moveTo(0.04, -0.34); x.lineTo(0.28, -0.14); x.lineTo(0.12, -0.08); x.lineTo(0.02, -0.12); x.closePath(); x.fill();
    x.fillStyle = mx(f, '#000000', 0.45); x.beginPath(); x.moveTo(0.28, -0.14); x.lineTo(0.34, 0); x.lineTo(0.06, 0); x.lineTo(0.12, -0.08); x.closePath(); x.fill();
    x.fillStyle = 'rgba(0,0,0,.18)'; for (i = 0; i < 30; i++) ellipse(x, (r() - 0.5) * 0.5, -r() * 0.22, 0.006, 0.006);
  } else if (art === 'lava') {
    schatten(x, 0, 0, 0.38, 0.07, 0.55);
    x.fillStyle = '#2a1a18'; x.beginPath(); x.moveTo(-0.38, 0); x.lineTo(-0.14, -0.42); x.lineTo(0, -0.36); x.lineTo(0.14, -0.44); x.lineTo(0.38, 0); x.closePath(); x.fill();
    x.fillStyle = '#4a302a'; x.beginPath(); x.moveTo(-0.38, 0); x.lineTo(-0.14, -0.42); x.lineTo(-0.06, -0.2); x.lineTo(-0.16, 0); x.closePath(); x.fill();
    g = x.createRadialGradient(0, -0.1, 0, 0, -0.1, 0.22); g.addColorStop(0, '#fff2a0'); g.addColorStop(0.4, '#ff9a20'); g.addColorStop(1, 'rgba(180,30,0,0)'); x.fillStyle = g; ellipse(x, 0, -0.1, 0.22, 0.09);
    x.strokeStyle = '#ff8a20'; x.lineWidth = 0.012; x.beginPath(); x.moveTo(-0.04, -0.14); x.lineTo(-0.09, -0.26); x.lineTo(-0.06, -0.33); x.moveTo(0.05, -0.14); x.lineTo(0.1, -0.3); x.stroke();
  } else if (art === 'tanne') {
    schatten(x, 0, 0, 0.26, 0.06, 0.5);
    x.fillStyle = zyl(x, -0.04, 0.04, '#5a3a1e'); x.fillRect(-0.04, -0.2, 0.08, 0.2);
    for (i = 2; i >= 0; i--) {
      var top = -1.02 + i * 0.22, bot = -0.52 + i * 0.18, bw = 0.2 + i * 0.07;
      g = x.createLinearGradient(-bw, 0, bw, 0); g.addColorStop(0, '#2e7a4c'); g.addColorStop(0.45, '#1f5a3a'); g.addColorStop(1, '#0e2e1e'); x.fillStyle = g;
      x.beginPath(); x.moveTo(0, top); x.lineTo(bw, bot); x.quadraticCurveTo(0, bot + 0.05, -bw, bot); x.closePath(); x.fill();
      x.fillStyle = 'rgba(245,250,255,.92)'; x.beginPath(); x.moveTo(0, top); x.lineTo(bw * 0.38, top + (bot - top) * 0.38); x.quadraticCurveTo(0, top + (bot - top) * 0.46, -bw * 0.38, top + (bot - top) * 0.38); x.closePath(); x.fill();
    }
  } else if (art === 'schneemann') {
    schatten(x, 0, 0, 0.2, 0.05, 0.45);
    kugel(x, 0, -0.17, 0.18, 0.17, '#eef4ff', 0.6, true); kugel(x, 0, -0.45, 0.13, 0.125, '#eef4ff', 0.6, true);
    x.fillStyle = '#c8282e'; rr(x, -0.12, -0.36, 0.24, 0.05, 0.02); x.fill(); x.fillRect(0.04, -0.36, 0.05, 0.14);
    x.fillStyle = '#ff8a2a'; x.beginPath(); x.moveTo(0, -0.47); x.lineTo(0.12, -0.45); x.lineTo(0, -0.43); x.fill();
    x.fillStyle = '#151515'; ellipse(x, -0.045, -0.5, 0.015, 0.015); ellipse(x, 0.045, -0.5, 0.015, 0.015); ellipse(x, 0, -0.22, 0.015, 0.015); ellipse(x, 0, -0.13, 0.015, 0.015);
    x.fillStyle = zyl(x, -0.08, 0.08, '#202024'); x.fillRect(-0.075, -0.73, 0.15, 0.15); x.fillRect(-0.12, -0.6, 0.24, 0.03);
  } else if (art === 'lolli') {
    schatten(x, 0, 0, 0.12, 0.03, 0.4);
    x.fillStyle = zyl(x, -0.02, 0.02, '#f4f4f8'); x.fillRect(-0.018, -0.66, 0.036, 0.66);
    kugel(x, 0, -0.8, 0.2, 0.2, f, 0.8, true);
    x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 0.028; x.beginPath(); for (i = 0; i <= 40; i++) { var a = i * 0.42, rad = 0.012 + i * 0.0045; x.lineTo(Math.cos(a) * rad, -0.8 + Math.sin(a) * rad); } x.stroke();
  } else if (art === 'zuckerstange') {
    schatten(x, 0, 0, 0.1, 0.03, 0.4);
    x.lineCap = 'butt'; x.lineWidth = 0.075; x.beginPath(); x.moveTo(-0.04, 0); x.lineTo(-0.04, -0.66); x.arc(0.04, -0.66, 0.08, Math.PI, 0); x.lineTo(0.12, -0.58);
    x.strokeStyle = '#f6f6fa'; x.stroke(); x.setLineDash([0.05, 0.05]); x.strokeStyle = '#e0283a'; x.stroke(); x.setLineDash([]);
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 0.015; x.beginPath(); x.moveTo(-0.06, -0.02); x.lineTo(-0.06, -0.66); x.stroke();
  } else if (art === 'haus') {
    var hh = 0.9 + (v || 0) * 0.35, hw = 0.5;
    schatten(x, 0, 0, 0.3, 0.05, 0.5);
    g = x.createLinearGradient(-hw / 2, 0, hw / 2, 0); g.addColorStop(0, '#2a2a48'); g.addColorStop(0.6, '#1a1a30'); g.addColorStop(1, '#0c0c18'); x.fillStyle = g; x.fillRect(-hw / 2, -hh, hw, hh);
    var reihen = Math.floor((hh - 0.1) / 0.14);
    for (var rz = 0; rz < reihen; rz++) for (var sp = 0; sp < 3; sp++) {
      var an = r() < 0.6, wx = -hw / 2 + hw * (0.12 + sp * 0.3), wy = -hh + 0.06 + rz * 0.14;
      x.fillStyle = an ? (r() < 0.15 ? '#9ae6ff' : '#ffd98a') : '#10101c'; x.fillRect(wx, wy, hw * 0.16, 0.07);
      if (an) { x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,200,120,.12)'; x.fillRect(wx - 0.015, wy - 0.015, hw * 0.16 + 0.03, 0.1); x.globalCompositeOperation = 'source-over'; }
    }
    x.fillStyle = f; x.fillRect(-hw / 2, -hh, hw, 0.02);
    x.globalCompositeOperation = 'lighter'; x.fillStyle = rgba(f, 0.3); x.fillRect(-hw / 2, -hh - 0.02, hw, 0.06); x.globalCompositeOperation = 'source-over';
  } else if (art === 'kuerbis') {
    schatten(x, 0, 0, 0.2, 0.04, 0.5);
    kugel(x, 0, -0.14, 0.2, 0.14, '#f07a1a', 0.5);
    x.strokeStyle = 'rgba(120,40,0,.4)'; x.lineWidth = 0.01; [0.07, 0.14].forEach(function (k) { x.beginPath(); x.ellipse(0, -0.14, k, 0.14, 0, 0, 6.2832); x.stroke(); });
    x.fillStyle = '#4a6a24'; rr(x, -0.02, -0.33, 0.04, 0.07, 0.015); x.fill();
    x.fillStyle = '#ffd84a'; x.beginPath(); x.moveTo(-0.11, -0.2); x.lineTo(-0.04, -0.17); x.lineTo(-0.1, -0.14); x.closePath(); x.moveTo(0.11, -0.2); x.lineTo(0.04, -0.17); x.lineTo(0.1, -0.14); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(-0.1, -0.1); x.lineTo(-0.05, -0.07); x.lineTo(0, -0.1); x.lineTo(0.05, -0.07); x.lineTo(0.1, -0.1); x.lineTo(0.06, -0.04); x.lineTo(-0.06, -0.04); x.closePath(); x.fill();
  } else if (art === 'bude') {
    schatten(x, 0, 0, 0.42, 0.06, 0.5);
    g = x.createLinearGradient(0, -0.38, 0, 0); g.addColorStop(0, '#9a6a3a'); g.addColorStop(1, '#5a3a1a'); x.fillStyle = g; x.fillRect(-0.32, -0.38, 0.64, 0.38);
    x.strokeStyle = 'rgba(40,20,5,.35)'; x.lineWidth = 0.008; x.beginPath(); for (i = 1; i < 4; i++) { x.moveTo(-0.32, -0.38 + i * 0.095); x.lineTo(0.32, -0.38 + i * 0.095); } x.stroke();
    x.fillStyle = '#ffe9a0'; x.fillRect(-0.26, -0.34, 0.52, 0.1);
    ['#e8453c', '#3ddc97', '#4dc3ff', '#ffd23f', '#b06bff'].forEach(function (k, j) { kugel(x, -0.2 + j * 0.1, -0.27, 0.03, 0.03, k, 0.7, true); });
    x.fillStyle = '#4a2a12'; x.fillRect(-0.32, -0.62, 0.03, 0.26); x.fillRect(0.29, -0.62, 0.03, 0.26);
    for (i = 0; i < 8; i++) { var a0 = -0.4 + i * 0.1, a1 = a0 + 0.1, t0 = -0.34 + i * 0.085, t1 = t0 + 0.085; x.fillStyle = i % 2 ? '#f6f2ea' : f; x.beginPath(); x.moveTo(t0, -0.76); x.lineTo(t1, -0.76); x.lineTo(a1, -0.6); x.lineTo(a0, -0.6); x.closePath(); x.fill(); x.beginPath(); x.arc((a0 + a1) / 2, -0.6, 0.05, 0, Math.PI); x.fill(); }
    g = x.createLinearGradient(0, -0.76, 0, -0.55); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(0,0,0,.22)'); x.fillStyle = g; x.fillRect(-0.4, -0.76, 0.8, 0.21);
    x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,240,180,.9)'; for (i = 0; i < 9; i++) ellipse(x, -0.38 + i * 0.095, -0.53, 0.012, 0.012); x.globalCompositeOperation = 'source-over';
  } else if (art === 'planet') {
    x.strokeStyle = rgba(mx(f, '#ffffff', 0.5), 0.55); x.lineWidth = 0.03;
    x.beginPath(); x.ellipse(0, 0, 0.36, 0.08, -0.3, Math.PI, 2 * Math.PI); x.stroke();
    kugel(x, 0, 0, 0.19, 0.19, f, 0.6);
    x.beginPath(); x.ellipse(0, 0, 0.36, 0.08, -0.3, 0, Math.PI); x.stroke();
  } else if (art === 'kristall') {
    schatten(x, 0, 0, 0.24, 0.05, 0.5);
    splitter(x, -0.12, 0, -0.3, 0.45, 0.06, '#b48cff'); splitter(x, 0.13, 0, 0.32, 0.38, 0.055, '#7af0ff'); splitter(x, 0, 0, 0, 0.72, 0.08, '#6ae0ff');
  }
  var o = { c: c, w: m[0], h: m[1], b: art === 'planet' ? m[1] / 2 : B }; bilder[key] = o; return o;
}

/* Boden-Bild: 8 Einheiten breit (Gelände, Bordstein, Straße), 12 Einheiten lang; wird in Tiefe gekippt gezeichnet */
var TEXB = 1024, TEXH = 768, TEXL = 12, TEXV = TEXH / TEXL;
var BODEN = ['gras', 'sand', 'schnee', 'asche', 'zucker', 'pflaster', 'laub', 'gras', 'metall', 'fels'];
function bodenBild(wi) {
  var key = 'T:' + wi; if (bilder[key]) return bilder[key];
  for (var k0 in bilder) if (k0.indexOf('T:') === 0) delete bilder[k0];
  var welt = WELTEN[wi], art = BODEN[wi], c = leinwand(TEXB, TEXH), x = c.getContext('2d'), r = rng(wi * 131 + 7), U = TEXB / 8, i, j, px, py, g;
  function X(u) { return (u + 4) * U; }
  var L = X(-1.08), R0 = X(1.08);
  function neben() { return r() < 0.5 ? r() * L : R0 + r() * (TEXB - R0); }
  function punkte(n, farben, gr, hoch) { for (j = 0; j < farben.length; j++) { x.fillStyle = farben[j]; for (i = 0; i < n; i++) { var s = gr * (0.5 + r()); x.fillRect(neben(), r() * TEXH, s, s * (hoch || 0.6)); } } }
  x.fillStyle = welt.b[0]; x.fillRect(0, 0, TEXB, TEXH / 2); x.fillStyle = welt.b[1]; x.fillRect(0, TEXH / 2, TEXB, TEXH / 2);
  /* weiche Flecken, damit der Boden lebendig aussieht */
  for (i = 0; i < 80; i++) {
    px = neben(); py = r() * TEXH; var rad = 20 + r() * 50, hl = r() < 0.45;
    for (var w = -1; w <= 1; w++) { var yy = py + w * TEXH; if (yy + rad < 0 || yy - rad > TEXH) continue; g = x.createRadialGradient(px, yy, 0, px, yy, rad); g.addColorStop(0, hl ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - rad, yy - rad, rad * 2, rad * 2); }
  }
  var dunkelF = rgba(mx(welt.b[0], '#000000', 0.35), 0.5), hellF = rgba(mx(welt.b[0], '#ffffff', 0.3), 0.45);
  if (art === 'gras') {
    x.lineWidth = 1.4; x.lineCap = 'round';
    [mx(welt.b[0], '#000000', 0.28), mx(welt.b[0], '#ffffff', 0.15), mx(welt.b[1], '#000000', 0.15), mx(welt.b[0], '#ffffff', 0.3)].forEach(function (k) {
      x.strokeStyle = k; x.beginPath(); for (i = 0; i < 1700; i++) { px = neben(); py = r() * TEXH; var ln = 4 + r() * 8; x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 3, py - ln); } x.stroke();
    });
    if (wi === 0) punkte(60, ['#ffd23f', '#ffffff', '#ff7ad9', '#b06bff'], 3, 0.8);
    if (wi === 7) punkte(90, ['#ff4d4d', '#ffd23f', '#4dc3ff', '#3ddc97', '#ff7ad9'], 3, 0.6);
  } else if (art === 'sand') {
    punkte(3500, [dunkelF, hellF], 1.6);
    x.strokeStyle = 'rgba(255,240,210,.14)'; x.lineWidth = 2; x.beginPath();
    for (i = 0; i < 60; i++) { px = neben(); py = r() * TEXH; x.moveTo(px, py); for (j = 1; j < 14; j++) x.lineTo(px + j * 5, py + Math.sin(j * 0.6) * 3); }
    x.stroke();
  } else if (art === 'schnee') {
    punkte(3000, ['rgba(120,150,190,.14)', 'rgba(255,255,255,.4)'], 2);
    punkte(500, ['rgba(255,255,255,.95)'], 1.2, 1);
  } else if (art === 'asche') {
    punkte(4000, [dunkelF, 'rgba(110,90,80,.3)'], 1.8);
    punkte(160, ['#ff7a20', '#ffb040'], 2, 0.8);
    x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 1.4; x.beginPath(); for (i = 0; i < 40; i++) { px = neben(); py = r() * TEXH; x.moveTo(px, py); for (j = 0; j < 4; j++) { px += (r() - 0.5) * 20; py += (r() - 0.5) * 12; x.lineTo(px, py); } } x.stroke();
  } else if (art === 'zucker') {
    punkte(1500, [hellF], 2);
    var sf = ['#ff4d4d', '#ffd23f', '#4dc3ff', '#3ddc97', '#ffffff', '#b06bff'];
    for (i = 0; i < 1000; i++) { x.save(); x.translate(neben(), r() * TEXH); x.rotate(r() * 3.14); x.fillStyle = sf[i % sf.length]; x.fillRect(-3, -1, 6, 2); x.restore(); }
  } else if (art === 'pflaster') {
    for (px = 0; px < TEXB; px += U / 2) for (py = 0; py < TEXH; py += TEXV / 2) { if (px + U / 2 > L && px < R0) continue; x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,' + (r() * 0.06) + ')' : 'rgba(0,0,0,' + (r() * 0.12) + ')'; x.fillRect(px, py, U / 2, TEXV / 2); }
    x.strokeStyle = 'rgba(0,0,0,.32)'; x.lineWidth = 2; x.beginPath(); for (px = 0; px <= TEXB; px += U / 2) { x.moveTo(px, 0); x.lineTo(px, TEXH); } for (py = 0; py <= TEXH; py += TEXV / 2) { x.moveTo(0, py); x.lineTo(TEXB, py); } x.stroke();
    punkte(40, ['rgba(61,240,255,.6)', 'rgba(255,90,200,.5)'], 2.5, 1);
  } else if (art === 'laub') {
    punkte(1500, [dunkelF], 2);
    var lf = ['#c8501e', '#e07a26', '#f2a83a', '#8a3a14', '#a8742a'];
    for (i = 0; i < 2200; i++) { x.save(); x.translate(neben(), r() * TEXH); x.rotate(r() * 6.28); x.fillStyle = lf[i % lf.length]; ellipse(x, 0, 0, 4, 1.8); x.restore(); }
  } else if (art === 'metall') {
    punkte(1500, ['rgba(255,255,255,.05)', 'rgba(0,0,0,.12)'], 2);
    x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 2; x.beginPath(); for (px = 0; px <= TEXB; px += U) { x.moveTo(px, 0); x.lineTo(px, TEXH); } for (py = 0; py <= TEXH; py += TEXV) { x.moveTo(0, py); x.lineTo(TEXB, py); } x.stroke();
    x.strokeStyle = 'rgba(160,160,255,.14)'; x.beginPath(); for (px = 2; px <= TEXB; px += U) { x.moveTo(px, 0); x.lineTo(px, TEXH); } x.stroke();
    x.fillStyle = 'rgba(200,200,255,.35)'; for (px = 8; px < TEXB; px += U) for (py = 6; py < TEXH; py += TEXV) { x.fillRect(px, py, 3, 2); x.fillRect(px + U - 19, py, 3, 2); }
  } else {
    punkte(3800, [dunkelF, hellF], 1.8);
    punkte(160, ['rgba(122,240,255,.9)', 'rgba(190,140,255,.9)'], 2.4, 1);
  }
  /* Schatten der Bordsteine aufs Gelände */
  [-1, 1].forEach(function (s) { var a0 = X(s * 1.08), a1 = X(s * 1.42); g = x.createLinearGradient(a0, 0, a1, 0); g.addColorStop(0, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(Math.min(a0, a1), 0, Math.abs(a1 - a0), TEXH); });
  /* Straße: Asphalt mit Körnung, Flicken, Rissen und Fahrspuren */
  var S0 = X(-1), SW = 2 * U;
  x.fillStyle = welt.st[0]; x.fillRect(S0, 0, SW, TEXH);
  [['rgba(0,0,0,.16)', 5000, 2.4], ['rgba(255,255,255,.07)', 4000, 2.2], ['rgba(0,0,0,.28)', 1200, 1.2], ['rgba(255,255,255,.14)', 700, 1.3]].forEach(function (k) { x.fillStyle = k[0]; for (i = 0; i < k[1]; i++) { var s = k[2] * (0.5 + r()); x.fillRect(S0 + r() * SW, r() * TEXH, s, s * 0.7); } });
  for (i = 0; i < 6; i++) { x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.035)'; x.fillRect(S0 + 10 + r() * (SW - 110), 10 + r() * (TEXH - 80), 30 + r() * 80, 20 + r() * 60); }
  x.strokeStyle = 'rgba(0,0,0,.32)'; x.lineWidth = 1.2; x.beginPath();
  for (i = 0; i < 14; i++) { px = S0 + 12 + r() * (SW - 24); py = 12 + r() * (TEXH - 60); x.moveTo(px, py); for (j = 0; j < 5; j++) { px += (r() - 0.5) * 14; py += 3 + r() * 7; x.lineTo(px, py); } }
  x.stroke();
  [-0.5, 0.5].forEach(function (s) { g = x.createLinearGradient(X(s - 0.17), 0, X(s + 0.17), 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,.14)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X(s - 0.17), 0, 0.34 * U, TEXH); });
  [-1, 1].forEach(function (s) { var a0 = X(s), a1 = X(s * 0.8); g = x.createLinearGradient(a0, 0, a1, 0); g.addColorStop(0, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(Math.min(a0, a1), 0, Math.abs(a1 - a0), TEXH); });
  /* Mittellinie (gleich wie die fernen Striche: von 1 bis 4 und von 7 bis 10) */
  x.fillStyle = 'rgba(250,246,230,.82)'; [1, 7].forEach(function (z0) { x.fillRect(X(-0.028), z0 * TEXV, 0.056 * U, 3 * TEXV); });
  x.fillStyle = rgba(welt.st[0], 0.55); for (i = 0; i < 260; i++) { var dz = r() < 0.5 ? 1 : 7; x.fillRect(X(-0.028) + r() * 0.056 * U, (dz + r() * 3) * TEXV, 1.6, 1.2); }
  /* Bordsteine */
  var bunt = wi === 4 || wi === 7;
  [-1, 1].forEach(function (s) {
    var b0 = s < 0 ? X(-1.08) : X(1), bw = 0.08 * U;
    for (j = 0; j < TEXL; j++) { x.fillStyle = bunt && j % 2 ? '#e8323c' : welt.ra; x.fillRect(b0, j * TEXV, bw, TEXV); }
    g = x.createLinearGradient(b0, 0, b0 + bw, 0);
    if (s < 0) { g.addColorStop(0, 'rgba(0,0,0,.28)'); g.addColorStop(0.7, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(0,0,0,.22)'); }
    else { g.addColorStop(0, 'rgba(0,0,0,.22)'); g.addColorStop(0.3, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(0,0,0,.28)'); }
    x.fillStyle = g; x.fillRect(b0, 0, bw, TEXH);
    x.fillStyle = 'rgba(0,0,0,.35)'; for (j = 0; j < TEXL; j++) x.fillRect(b0, j * TEXV, bw, 2);
  });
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
        actx = new AC();
        var komp = actx.createDynamicsCompressor();   /* hält laute Explosionen im Zaum, damit alles kräftig krachen darf, ohne zu kratzen */
        komp.threshold.value = -16; komp.knee.value = 10; komp.ratio.value = 5; komp.attack.value = 0.003; komp.release.value = 0.2; komp.connect(actx.destination);
        master = actx.createGain(); master.gain.value = 0.62; master.connect(komp);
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
  function knister(n, dauer, vol, wann) { for (var i = 0; i < n; i++) knall(vol * (0.4 + Math.random() * 0.6), 0.025 + Math.random() * 0.02, 5000 + Math.random() * 3000, (wann || 0) + Math.random() * dauer); }   /* Nachknistern wie bei echtem Feuerwerk */
  function darf(name, abstand) { var t = performance.now(); if (tonZeit[name] && t - tonZeit[name] < abstand) return false; tonZeit[name] = t; return true; }
  var klang = {
    knall: function () { if (darf('knall', 55)) { knall(0.24, 0.15, 2600 + Math.random() * 1500); sinus(150, 0.09, 'sine', 0.14, 0, 60); } },
    bumm: function () { if (darf('bumm', 90)) { knall(0.48, 0.4, 1000); sinus(115, 0.32, 'sine', 0.34, 0, 42); knister(5, 0.35, 0.07, 0.06); } },
    fass: function () { knall(0.85, 0.75, 1500); knall(0.5, 1.3, 420, 0.04); sinus(85, 0.7, 'sine', 0.55, 0, 28); knister(12, 0.9, 0.09, 0.12); },
    schuss: function (w) {   /* jede Waffe klingt anders */
      if (!darf('schuss', 110)) return;
      if (w === 1) sinus(420, 0.07, 'sine', 0.06, 0, 160);
      else if (w === 2) { knall(0.04, 0.06, 5200); knall(0.035, 0.06, 4600, 0.035); knall(0.03, 0.06, 4000, 0.07); }
      else if (w === 3) knall(0.08, 0.22, 1400);
      else if (w === 4) sinus(2200, 0.08, 'sawtooth', 0.025, 0, 700);
      else if (w === 5) { sinus(110, 0.16, 'sine', 0.16, 0, 45); knall(0.07, 0.12, 900); }
      else knall(0.05, 0.08, 5000);
    },
    plopp: function () { if (darf('plopp', 70)) { sinus(260 + Math.random() * 80, 0.09, 'sine', 0.09, 0, 90); knall(0.06, 0.05, 3000); } },
    waffe: function () { knall(0.2, 0.5, 2500); [392, 523, 659, 784, 1047].forEach(function (f, i) { sinus(f, 0.22, 'triangle', 0.13, i * 0.07); sinus(f / 2, 0.22, 'square', 0.03, i * 0.07); }); sinus(80, 0.5, 'sine', 0.3, 0.32, 40); },
    tor: function () {   /* blaues Tor: fröhlicher Lauf nach oben mit Schwung */
      [523, 659, 784, 1047].forEach(function (f, i) { sinus(f, 0.16, 'triangle', 0.15, i * 0.05); sinus(f * 2, 0.1, 'sine', 0.04, i * 0.05); });
      sinus(1568, 0.3, 'sine', 0.07, 0.2); sinus(200, 0.25, 'sine', 0.12, 0, 520); knall(0.05, 0.22, 7000);
    },
    torweh: function () {   /* rotes Tor: „wah-wah“ nach unten und ein dumpfer Plumps */
      sinus(392, 0.18, 'sawtooth', 0.08, 0, 330); sinus(311, 0.34, 'sawtooth', 0.08, 0.16, 160); sinus(90, 0.3, 'sine', 0.22, 0, 40);
    },
    kiste: function () { knall(0.3, 0.2, 1800); [784, 988, 1318].forEach(function (f, i) { sinus(f, 0.15, 'triangle', 0.13, i * 0.06); }); },
    boss: function () { sinus(110, 0.7, 'sawtooth', 0.12, 0, 70); sinus(165, 0.7, 'sawtooth', 0.08, 0.15, 90); },
    wurf: function () { if (darf('wurf', 400)) sinus(220, 0.2, 'square', 0.05, 0, 140); },
    bossweg: function () { knall(0.95, 1.4, 1700); knall(0.6, 1.8, 380, 0.05); sinus(64, 1.1, 'sine', 0.6, 0, 22); knister(16, 1.4, 0.1, 0.2); [523, 659, 784, 1047].forEach(function (f, i) { sinus(f, 0.3, 'triangle', 0.14, 0.4 + i * 0.12); }); },
    sieg: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { sinus(f, 0.32, 'triangle', 0.13, i * 0.11); }); },
    aus: function () { [392, 330, 262, 196].forEach(function (f, i) { sinus(f, 0.3, 'triangle', 0.13, i * 0.16); }); },
    mega: function () { sinus(300, 0.4, 'sawtooth', 0.08, 0, 1200); },
    stern: function () { for (var i = 0; i < 6; i++) sinus(1200 + i * 180, 0.2, 'sine', 0.07, i * 0.05); },
    aua: function () { if (darf('aua', 140)) sinus(180, 0.12, 'square', 0.06, 0, 120); },
    rang: function () { [523, 784, 1047, 1568].forEach(function (f, i) { sinus(f, 0.4, 'triangle', 0.13, i * 0.13); }); },
    himmel: function () { if (darf('himmel', 200)) { knall(0.12, 0.5, 1800 + Math.random() * 800, 0); knister(4, 0.5, 0.035, 0.12); } },
    klick: function () { sinus(660, 0.05, 'sine', 0.05); }
  };
  function wackeln(ms) { if (!S.einst.wackeln || !getippt) return; try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
  root.addEventListener('pointerdown', function () { getippt = true; audio(); }, true);

  /* ---- Fenster, Meldungen ---- */
  var ovArt = '', toastT = 0;
  function zeigeOv(art, html) { ovArt = art; ovEl.innerHTML = '<div class="bb-box">' + html + '</div>'; ovEl.hidden = false; }
  function hideOv() { ovEl.hidden = true; ovEl.innerHTML = ''; ovArt = ''; }
  function toast(t) { toastEl.textContent = t; toastEl.classList.add('bb-zeig'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('bb-zeig'); }, 2200); }

  /* ---- Effekte: Funken, Feuerbälle, Rauch, Druckwellen, Lichter – und Feuerwerk am Himmel ---- */
  var fx = [], himmel = [], himmelLicht = [], sterne = [], flocken = [], baelle = [], rauch = [], ringe = [], lichter = [], flecken = [], truemmer = [], blitzLinien = [];
  var blitz = 0, ruck = 0, mundLicht = 0;
  for (var si = 0; si < 90; si++) sterne.push({ x: Math.random(), y: Math.random(), r: 0.5 + Math.random() * 1.3, p: Math.random() * 6 });
  for (si = 0; si < 70; si++) flocken.push({ x: Math.random(), y: Math.random(), v: 0.04 + Math.random() * 0.08, r: 1 + Math.random() * 2 });
  function jetztDist() { return seite === 'spiel' && G ? G.dist : M ? M.dist : 0; }
  function schuetteln(k) { if (S.einst.wackeln) ruck = Math.max(ruck, k); }
  function effekteLeeren() { fx.length = 0; himmel.length = 0; himmelLicht.length = 0; baelle.length = 0; rauch.length = 0; ringe.length = 0; lichter.length = 0; flecken.length = 0; truemmer.length = 0; blitzLinien.length = 0; blitz = 0; ruck = 0; mundLicht = 0; }
  function funken(x, z, h, farbe, anz, kraft, f2) {
    for (var i = 0; i < anz; i++) {
      var a = Math.random() * 6.283, b = Math.random() * 2 - 1, s = kraft * (0.55 + Math.random() * 0.8), c = Math.sqrt(1 - b * b);
      fx.push({ x: x, z: z, h: h, vx: Math.cos(a) * c * s * 0.5, vz: Math.sin(a) * c * s * 0.5, vh: b * s * 0.55 + kraft * 0.25, life: 0.4 + Math.random() * 0.45, max: 0.85, f: i % 3 ? farbe : f2, g: 1 + Math.random() });
    }
  }
  function rauchWolke(x, z, h, n, g) {
    if (rauch.length > 150) n = Math.min(n, 1);
    for (var i = 0; i < n; i++) {
      var life = 1 + Math.random() * 0.8 + g * 0.2;
      rauch.push({ x: x + (Math.random() - 0.5) * 0.14 * g, z: z + (Math.random() - 0.5) * 0.14 * g, h: h + 0.04 + Math.random() * 0.06 * g, vx: (Math.random() - 0.5) * 0.12, vh: 0.22 + Math.random() * 0.25, r: 0.07 * g * (0.7 + Math.random() * 0.6), wachs: 0.12 * g, life: life, max: life, v: Math.floor(Math.random() * 3) });
    }
  }
  function truemmerWerfen(x, z, h, n, farben, kraft) {
    if (truemmer.length > 60) return;
    for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, s = kraft * (0.4 + Math.random() * 0.6); truemmer.push({ x: x, z: z, h: h + 0.1, vx: Math.cos(a) * s * 0.4, vz: Math.sin(a) * s * 0.4, vh: 1 + Math.random() * kraft * 0.7, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 18, life: 1.4 + Math.random() * 0.6, f: farben[i % farben.length], gr: 0.025 + Math.random() * 0.035 }); }
  }
  /* Ein Knall in der Welt. art: kill, aua, fass, kiste, tor, boss, mega, aus, funken */
  function boom(x, z, h, farbe, anz, kraft, art) {
    art = art || 'kill';
    var f2 = BUNT[Math.floor(Math.random() * BUNT.length)], i;
    funken(x, z, h, farbe, fx.length > 1100 ? Math.ceil(anz / 4) : anz, kraft * (art === 'tor' ? 0.8 : 1.15), f2);
    if (art === 'funken') return;
    if (art === 'waffe') {   /* neue Waffe: goldener Ring und Licht um die Truppe */
      lichter.push({ x: x, z: z, r: 1.1, life: 0.8, max: 0.8, f: '#ffd23f' }); ringe.push({ x: x, z: z, r: 0.1, vr: 5, life: 0.6, max: 0.6, f: '#ffe27a' }); ringe.push({ x: x, z: z, r: 0.05, vr: 3, life: 0.5, max: 0.5, f: '#ffffff' });
      blitz = Math.max(blitz, 0.3); return;
    }
    if (art === 'frosch') {   /* Knallfrosch platzt: grüner Plopp */
      baelle.push({ x: x, z: z, h: h, r: 0.06, life: 0.16, max: 0.16, v: Math.floor(Math.random() * 3) }); lichter.push({ x: x, z: z, r: 0.3, life: 0.25, max: 0.25, f: '#7dff6a' });
      ringe.push({ x: x, z: z, r: 0.04, vr: 1.8, life: 0.25, max: 0.25, f: '#c8ff5a' }); return;
    }
    if (art === 'kanone') {   /* Kanonenschlag schlägt ein: Feuerball, Rauch, Druckwelle */
      baelle.push({ x: x, z: z, h: h, r: 0.17, life: 0.3, max: 0.3, v: Math.floor(Math.random() * 3) }); rauchWolke(x, z, h, 1, 1.4);
      lichter.push({ x: x, z: z, r: 0.6, life: 0.3, max: 0.3, f: '#ff9a40' }); ringe.push({ x: x, z: z, r: 0.06, vr: 2.6, life: 0.4, max: 0.4, f: '#ffe2b0' });
      if (Math.random() < 0.12 && flecken.length < 30) flecken.push({ X: x, Z: z + jetztDist(), r: 0.3 });
      return;
    }
    if (art === 'tor') { lichter.push({ x: x, z: z, r: 0.9, life: 0.5, max: 0.5, f: farbe }); ringe.push({ x: x, z: z, r: 0.1, vr: 4, life: 0.4, max: 0.4, f: farbe }); return; }
    if (art === 'kiste') { lichter.push({ x: x, z: z, r: 0.6, life: 0.4, max: 0.4, f: '#ffd23f' }); truemmerWerfen(x, z, h, 10, ['#b07a3a', '#8a5626', '#d8a060'], 1.6); rauchWolke(x, z, h, 2, 0.9); baelle.push({ x: x, z: z, h: h, r: 0.16, life: 0.22, max: 0.22, v: 0 }); return; }
    var g = kraft, nb = g >= 2.4 ? 3 : 1;
    for (i = 0; i < nb; i++) { var bl = 0.28 + 0.06 * g; baelle.push({ x: x + (Math.random() - 0.5) * 0.12 * g * (i ? 1 : 0), z: z + (Math.random() - 0.5) * 0.12 * g * (i ? 1 : 0), h: h + 0.04 + (i ? Math.random() * 0.1 * g : 0), r: 0.11 * g * (i ? 0.7 : 1), life: bl, max: bl, v: Math.floor(Math.random() * 3) }); }
    rauchWolke(x, z, h, art === 'fass' || art === 'boss' ? 8 : g >= 2.4 ? 5 : g >= 1.8 ? 2 : (Math.random() < 0.6 ? 1 : 0), g);
    var ll = 0.22 + 0.07 * g; lichter.push({ x: x, z: z, r: 0.32 * g, life: ll, max: ll, f: art === 'aua' ? '#ff4040' : '#ff9a40' });
    if (g >= 2.4 || art === 'fass' || art === 'boss' || art === 'mega' || art === 'aus') {
      ringe.push({ x: x, z: z, r: 0.06, vr: 1.6 * g, life: 0.5, max: 0.5, f: '#ffe2b0' });
      blitz = Math.max(blitz, art === 'boss' ? 0.85 : art === 'fass' ? 0.6 : art === 'mega' ? 0.45 : 0.3);
      schuetteln(art === 'boss' ? 1 : art === 'fass' ? 0.75 : art === 'aus' ? 0.6 : 0.45);
      if (art === 'fass' || art === 'boss' || art === 'mega') flecken.push({ X: x, Z: z + jetztDist(), r: art === 'boss' ? 0.9 : 0.5 });
      if (art === 'fass') truemmerWerfen(x, z, h, 12, ['#c8281e', '#8a1a14', '#7a8290'], 2.4);
      if (art === 'boss' || art === 'fass') wackeln(art === 'boss' ? 120 : 50);
    }
  }
  function treffer(x, z, h, art, w) {
    if (w === 1) { if (baelle.length < 70) boom(x, z, h, '#7dff6a', 6, 0.9, 'frosch'); klang.plopp(); return; }
    if (w === 5) { if (baelle.length < 70) boom(x, z, h, '#ffb03a', 12, 1.8, 'kanone'); klang.bumm(); return; }
    if (w === 4) { if (fx.length < 1100) funken(x, z, h, '#9ae6ff', 5, 0.9, '#ffffff'); if (lichter.length < 40) lichter.push({ x: x, z: z, r: 0.25, life: 0.15, max: 0.15, f: '#6ae0ff' }); return; }
    if (w === 3) { if (baelle.length < 70) baelle.push({ x: x, z: z, h: h, r: 0.09, life: 0.18, max: 0.18, v: Math.floor(Math.random() * 3) }); if (fx.length < 1100) funken(x, z, h, '#ff9f40', 4, 0.9, '#ffd23f'); return; }
    if (fx.length < 1100) for (var i = 0; i < 3; i++) { var a = Math.random() * 6.283; fx.push({ x: x, z: z, h: h, vx: Math.cos(a) * 0.5, vz: -0.4 - Math.random() * 0.6, vh: Math.sin(a) * 0.6 + 0.3, life: 0.18 + Math.random() * 0.12, max: 0.3, f: '#fff1c0', g: 0.8 }); }
    if (baelle.length < 70) baelle.push({ x: x, z: z, h: h, r: art === 'boss' ? 0.07 : 0.05, life: 0.1, max: 0.1, v: Math.floor(Math.random() * 3) });
  }
  function himmelsRakete(xRel, yRel, farbe, art) {
    himmel.push({ r: true, x: xRel * W, y: P.hy + 4, zy: yRel * P.hy, vy: -(260 + Math.random() * 160) * Math.max(0.6, P.hy / 260), f: farbe || BUNT[Math.floor(Math.random() * BUNT.length)], art: art || ['kugel', 'ring', 'weide', 'doppel'][Math.floor(Math.random() * 4)] });
  }
  function platzen(k) {
    var n = k.art === 'weide' ? 70 : k.art === 'ring' ? 46 : 58, sk = Math.max(0.7, Math.min(1.6, P.hy / 230)), f2 = BUNT[Math.floor(Math.random() * BUNT.length)];
    if (himmel.length > 1100) n = Math.ceil(n / 3);
    for (var i = 0; i < n; i++) {
      var a = (i / n) * 6.283 + Math.random() * 0.1, s = (k.art === 'ring' ? 110 : 40 + Math.random() * 90) * sk;
      himmel.push({ x: k.x, y: k.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: k.art === 'weide' ? 2.2 : 1.3 + Math.random() * 0.4, max: k.art === 'weide' ? 2.2 : 1.6, f: k.art === 'weide' ? '#ffd27a' : k.art === 'doppel' && i % 2 ? f2 : k.f, w: k.art === 'weide' });
    }
    if (himmelLicht.length < 8) himmelLicht.push({ x: k.x, y: k.y, f: k.art === 'weide' ? '#ffd27a' : k.f, life: 0.45, max: 0.45 });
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
    for (i = himmelLicht.length - 1; i >= 0; i--) { himmelLicht[i].life -= dt; if (himmelLicht[i].life <= 0) himmelLicht.splice(i, 1); }
  }
  function fxSchritt(dt, v) {
    var i, p;
    for (i = fx.length - 1; i >= 0; i--) {
      p = fx[i]; p.x += p.vx * dt; p.z += p.vz * dt - v * dt; p.h += p.vh * dt; p.vh -= 3.2 * dt; p.vx *= 1 - dt * 0.8; p.vz *= 1 - dt * 0.8; p.life -= dt;
      if (p.h < 0) { p.h = 0; p.vh *= -0.3; }
      if (p.life <= 0) { fx[i] = fx[fx.length - 1]; fx.pop(); }
    }
    for (i = baelle.length - 1; i >= 0; i--) { p = baelle[i]; p.life -= dt; p.z -= v * dt; p.h += 0.15 * dt; if (p.life <= 0) baelle.splice(i, 1); }
    for (i = rauch.length - 1; i >= 0; i--) { p = rauch[i]; p.life -= dt; p.z -= v * dt; p.x += p.vx * dt; p.h += p.vh * dt; p.vh *= 1 - dt * 0.5; p.r += p.wachs * dt; p.wachs *= 1 - dt * 0.6; if (p.life <= 0) rauch.splice(i, 1); }
    for (i = ringe.length - 1; i >= 0; i--) { p = ringe[i]; p.life -= dt; p.z -= v * dt; p.r += p.vr * dt; p.vr *= 1 - dt * 2.5; if (p.life <= 0) ringe.splice(i, 1); }
    for (i = lichter.length - 1; i >= 0; i--) { p = lichter[i]; p.life -= dt; p.z -= v * dt; if (p.life <= 0) lichter.splice(i, 1); }
    for (i = truemmer.length - 1; i >= 0; i--) {
      p = truemmer[i]; p.life -= dt; p.x += p.vx * dt; p.z += p.vz * dt - v * dt; p.h += p.vh * dt; p.vh -= 4.5 * dt; p.rot += p.vr * dt;
      if (p.h < 0) { p.h = 0; p.vh *= -0.35; p.vx *= 0.6; p.vz *= 0.6; p.vr *= 0.6; }
      if (p.life <= 0) truemmer.splice(i, 1);
    }
    for (i = blitzLinien.length - 1; i >= 0; i--) { p = blitzLinien[i]; p.life -= dt; p.z1 -= v * dt; p.z2 -= v * dt; if (p.life <= 0) blitzLinien.splice(i, 1); }
    var d0 = jetztDist(); for (i = flecken.length - 1; i >= 0; i--) if (flecken[i].Z - d0 < -6) flecken.splice(i, 1);
    blitz = Math.max(0, blitz - dt * 3.2); ruck *= Math.exp(-dt * 7); if (ruck < 0.02) ruck = 0;
  }
  var rueckmeldung = {
    boom: boom, treffer: treffer,
    blitz: function (x1, z1, x2, z2) { if (blitzLinien.length < 30) blitzLinien.push({ x1: x1, z1: z1, x2: x2, z2: z2, life: 0.16, max: 0.16 }); },
    ton: function (n) { if (klang[n]) klang[n](); if (n === 'bossweg') { for (var i = 0; i < 8; i++) himmelsRakete(0.1 + Math.random() * 0.8, 0.15 + Math.random() * 0.5); } },
    toast: toast,
    aua: function (k) { klang.aua(); if (k >= 3) wackeln(35); G && (G.rot = 0.25); },
    mehr: function (txt, gut) {   /* durchs Tor gelaufen: große Zahl, Ring so groß wie die Truppe */
      schwebe.forEach(function (s) { s.life = Math.min(s.life, 0.2); });   /* die alte Zahl macht schnell Platz */
      schwebe.push({ txt: txt, gut: gut, life: 1.15, max: 1.15 });
      if (G) { ringe.push({ x: G.tr.x, z: 0.1, r: TV.R * 0.6, vr: 2.6, life: 0.45, max: 0.45, f: gut ? '#8fdcff' : '#ff5a4a' }); lichter.push({ x: G.tr.x, z: 0.1, r: TV.R + 0.5, life: 0.45, max: 0.45, f: gut ? '#40b8ff' : '#ff3a2a' }); }
      if (!gut) wackeln(60);
    }
  };

  /* ---- Projektion: Straße mit Tiefe ---- */
  function fz(z) { return P.D / (Math.max(-P.D * 0.7, z) + P.D); }
  function yz(z) { return P.hy + (P.gy - P.hy) * fz(z); }
  function xz(x, z) { return P.cx + x * P.sc0 * fz(z); }
  function bodenFlaeche(x, z, r) { var ya = yz(z - r), yb = yz(z + r); return [xz(x, z), (ya + yb) / 2, r * P.sc0 * fz(z), Math.max(0.5, (ya - yb) / 2)]; }   /* Ellipse auf dem Boden */
  function bodenBlit(bild, e) { cx.drawImage(bild, e[0] - e[2], e[1] - e[3], e[2] * 2, e[3] * 2); }

  /* ---- Himmel: Verlauf, Schleier, Mond (vorgezeichnet), Sterne, Berge am Horizont ---- */
  var himmelC = { key: '' }, BERGE = ['huegel', 'duene', 'gipfel', 'vulkan', 'zucker', 'stadt', 'wald', 'rummel', 'weltall', 'hoehle'];
  function bergeMalen(x, art, bw, bh, welt, r) {
    var fern = mx(mx(welt.h[2], welt.h[1], 0.45), '#000000', 0.15), nah = mx(mx(welt.b[0], welt.h[1], 0.5), '#000000', 0.55), i, X;
    function welle(f, hMax, a1, a2, p) { x.fillStyle = f; x.beginPath(); x.moveTo(0, bh); for (X = 0; X <= bw; X += 4) { var s = Math.sin(X * a1 + p) * 0.5 + Math.sin(X * a2 + p * 2.3) * 0.35 + Math.sin(X * a1 * 3.1 + p * 0.7) * 0.15; x.lineTo(X, bh - hMax * (0.55 + 0.45 * s)); } x.lineTo(bw, bh); x.closePath(); x.fill(); }
    function zacken(f, hMax, n, schnee) {
      var pts = [0, bh]; for (i = 0; i <= n; i++) pts.push(i / n * bw, bh - hMax * (i % 2 ? 0.35 + r() * 0.25 : 0.7 + r() * 0.3)); pts.push(bw, bh);
      x.fillStyle = f; x.beginPath(); x.moveTo(pts[0], pts[1]); for (i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]); x.closePath(); x.fill();
      if (schnee) { x.save(); x.clip(); var sg = x.createLinearGradient(0, bh - hMax, 0, bh - hMax * 0.5); sg.addColorStop(0, 'rgba(240,248,255,.85)'); sg.addColorStop(1, 'rgba(240,248,255,0)'); x.fillStyle = sg; x.fillRect(0, bh - hMax, bw, hMax * 0.5); x.restore(); }
    }
    function baeume(f, hMin, hVar, breite, schritt) { x.fillStyle = f; x.beginPath(); for (X = -breite; X < bw + breite; X += schritt * (0.6 + r() * 0.8)) { var hh = bh * (hMin + r() * hVar); x.moveTo(X - breite, bh); x.lineTo(X, bh - hh); x.lineTo(X + breite, bh); } x.fill(); }
    if (art === 'huegel') { welle(fern, bh * 0.75, 0.011, 0.023, r() * 6); welle(nah, bh * 0.42, 0.017, 0.031, r() * 6); }
    else if (art === 'duene') { welle(fern, bh * 0.6, 0.008, 0.015, r() * 6); welle(nah, bh * 0.36, 0.012, 0.021, r() * 6); }
    else if (art === 'gipfel') { zacken(fern, bh * 0.95, 14, true); zacken(nah, bh * 0.5, 22, false); }
    else if (art === 'vulkan') {
      welle(fern, bh * 0.45, 0.01, 0.02, r() * 6);
      var vx = bw * 0.32; x.fillStyle = mx(fern, '#000000', 0.25); x.beginPath(); x.moveTo(vx - bh * 1.3, bh); x.lineTo(vx - bh * 0.16, bh * 0.1); x.lineTo(vx + bh * 0.16, bh * 0.1); x.lineTo(vx + bh * 1.3, bh); x.closePath(); x.fill();
      x.globalCompositeOperation = 'lighter'; var vg = x.createRadialGradient(vx, bh * 0.1, 0, vx, bh * 0.1, bh * 0.45); vg.addColorStop(0, 'rgba(255,150,40,.75)'); vg.addColorStop(1, 'rgba(255,60,0,0)'); x.fillStyle = vg; x.fillRect(vx - bh * 0.5, 0, bh, bh * 0.6);
      x.strokeStyle = 'rgba(255,110,30,.7)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(vx - 3, bh * 0.12); x.lineTo(vx - bh * 0.3, bh * 0.6); x.moveTo(vx + 4, bh * 0.12); x.lineTo(vx + bh * 0.2, bh * 0.5); x.stroke(); x.globalCompositeOperation = 'source-over';
      welle(nah, bh * 0.32, 0.015, 0.03, r() * 6);
    } else if (art === 'zucker') {
      x.fillStyle = fern; for (i = 0; i < 10; i++) ellipse(x, i / 9 * bw + (r() - 0.5) * 40, bh, bh * (0.5 + r() * 0.5), bh * (0.45 + r() * 0.4));
      x.fillStyle = nah; for (i = 0; i < 14; i++) ellipse(x, i / 13 * bw + (r() - 0.5) * 30, bh, bh * (0.3 + r() * 0.3), bh * (0.22 + r() * 0.2));
      for (i = 0; i < 5; i++) { var lx = r() * bw, lh = bh * (0.45 + r() * 0.3); x.fillRect(lx - 1, bh - lh, 2, lh); ellipse(x, lx, bh - lh, bh * 0.12, bh * 0.12); }
    } else if (art === 'stadt') {
      [[fern, 0.45, 0.5, 0.55], [nah, 0.2, 0.35, 0.3]].forEach(function (s, k) {
        for (X = -10; X < bw; X += 16 + r() * 26) {
          var bwd = 14 + r() * 26, hh = bh * (s[1] + r() * s[2]); x.fillStyle = s[0]; x.fillRect(X, bh - hh, bwd, hh);
          if (r() < 0.3) { x.fillRect(X + bwd / 2 - 0.75, bh - hh - 8, 1.5, 8); }
          for (var wy = bh - hh + 4; wy < bh - 2; wy += 5) for (var wx = X + 3; wx < X + bwd - 3; wx += 5) if (r() < s[3] * 0.5) { x.fillStyle = r() < 0.2 ? 'rgba(120,230,255,.7)' : 'rgba(255,210,120,' + (k ? 0.75 : 0.45) + ')'; x.fillRect(wx, wy, 2, 2); }
        }
      });
    } else if (art === 'wald') { baeume(fern, 0.45, 0.35, 7, 9); baeume(nah, 0.22, 0.25, 9, 11); }
    else if (art === 'rummel') {
      welle(fern, bh * 0.4, 0.01, 0.02, r() * 6);
      var rx0 = bw * 0.68, ry0 = bh * 0.48, rad = bh * 0.42; x.strokeStyle = mx(fern, '#000000', 0.3); x.lineWidth = 2; x.beginPath(); x.arc(rx0, ry0, rad, 0, 6.2832); x.stroke();
      x.beginPath(); for (i = 0; i < 12; i++) { var a = i * 0.5236; x.moveTo(rx0, ry0); x.lineTo(rx0 + Math.cos(a) * rad, ry0 + Math.sin(a) * rad); } x.moveTo(rx0, ry0); x.lineTo(rx0 - rad * 0.4, bh); x.moveTo(rx0, ry0); x.lineTo(rx0 + rad * 0.4, bh); x.stroke();
      x.globalCompositeOperation = 'lighter'; for (i = 0; i < 24; i++) { var a2 = i * 0.2618; x.fillStyle = BUNT[i % 7]; x.fillRect(rx0 + Math.cos(a2) * rad - 1, ry0 + Math.sin(a2) * rad - 1, 2.4, 2.4); } x.globalCompositeOperation = 'source-over';
      x.fillStyle = nah; var zx = bw * 0.25; x.beginPath(); x.moveTo(zx - bh * 0.5, bh); x.lineTo(zx, bh * 0.4); x.lineTo(zx + bh * 0.5, bh); x.fill(); x.fillRect(zx - 0.75, bh * 0.28, 1.5, bh * 0.12);
      welle(nah, bh * 0.26, 0.02, 0.035, r() * 6);
    } else if (art === 'weltall') {
      var pr = bw * 0.9, pcx = bw * 0.4, pcy = bh + pr * 0.93; x.fillStyle = mx(fern, '#2a1a5a', 0.5); x.beginPath(); x.arc(pcx, pcy, pr, 0, 6.2832); x.fill();
      x.globalCompositeOperation = 'lighter'; x.strokeStyle = 'rgba(140,170,255,.45)'; x.lineWidth = 3; x.beginPath(); x.arc(pcx, pcy, pr, Math.PI * 1.2, Math.PI * 1.8); x.stroke(); x.globalCompositeOperation = 'source-over';
      kugel(x, bw * 0.82, bh * 0.35, bh * 0.12, bh * 0.12, '#c0a0ff', 0.4, true);
    } else {
      [[fern, 0.5, 0.45], [nah, 0.25, 0.3]].forEach(function (s) {
        x.fillStyle = s[0]; for (X = 0; X < bw; X += 8 + r() * 14) { var hh = bh * (s[1] + r() * s[2]), w2 = 4 + r() * 7; x.beginPath(); x.moveTo(X - w2, bh); x.lineTo(X - w2 * 0.6, bh - hh * 0.8); x.lineTo(X, bh - hh); x.lineTo(X + w2 * 0.6, bh - hh * 0.8); x.lineTo(X + w2, bh); x.fill(); }
      });
      x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(122,240,255,.25)'; for (i = 0; i < 40; i++) x.fillRect(r() * bw, bh * (0.3 + r() * 0.7), 1.5, 1.5); x.globalCompositeOperation = 'source-over';
    }
  }
  function himmelBauen(wi) {
    var key = wi + '|' + W + '|' + P.hy + '|' + dpr; if (himmelC.key === key) return; himmelC.key = key;
    var welt = WELTEN[wi], hh = P.hy + 2, d = Math.min(dpr, 1.5), bw = W + 60, c = leinwand(bw * d, hh * d), x = c.getContext('2d'), r = rng(wi * 17 + 3), i;
    x.scale(d, d);
    var g = x.createLinearGradient(0, 0, 0, hh); g.addColorStop(0, welt.h[0]); g.addColorStop(0.58, welt.h[1]); g.addColorStop(1, welt.h[2]); x.fillStyle = g; x.fillRect(0, 0, bw, hh);
    x.globalCompositeOperation = 'lighter';
    for (i = 0; i < 9; i++) { var px = r() * bw, py = r() * hh * 0.85, rad = (0.18 + r() * 0.32) * Math.max(bw, hh), nf = i % 2 ? welt.h[2] : mx(welt.h[1], '#ffffff', 0.2), ng = x.createRadialGradient(px, py, 0, px, py, rad); ng.addColorStop(0, rgba(nf, 0.1 + r() * 0.08)); ng.addColorStop(1, rgba(nf, 0)); x.fillStyle = ng; x.fillRect(px - rad, py - rad, rad * 2, rad * 2); }
    var mr = Math.max(9, P.hy * 0.07), my = Math.max(P.hy * 0.5, 66 + mr), mxp = W * 0.86 + 30;
    if (my < P.hy - mr) {
      var hg = x.createRadialGradient(mxp, my, mr, mxp, my, mr * 5); hg.addColorStop(0, 'rgba(255,245,210,.28)'); hg.addColorStop(1, 'rgba(255,245,210,0)'); x.fillStyle = hg; x.fillRect(mxp - mr * 5, my - mr * 5, mr * 10, mr * 10);
      x.globalCompositeOperation = 'source-over';
      kugel(x, mxp, my, mr, mr, '#f4ecd0', 0.3, true);
      x.fillStyle = 'rgba(150,140,120,.28)'; [[-0.3, -0.2, 0.22], [0.25, 0.1, 0.16], [-0.05, 0.35, 0.12], [0.35, -0.35, 0.1]].forEach(function (k) { ellipse(x, mxp + k[0] * mr, my + k[1] * mr, k[2] * mr, k[2] * mr); });
    }
    x.globalCompositeOperation = 'source-over';
    himmelC.bg = c;
    var bh = Math.max(24, P.hy * 0.42), bw2 = W + 140, b = leinwand(bw2 * d, bh * d), y = b.getContext('2d'); y.scale(d, d);
    bergeMalen(y, BERGE[wi], bw2, bh, welt, rng(wi * 29 + 1));
    himmelC.berg = b; himmelC.bh = bh; himmelC.bw = bw2;
  }
  function himmelZeichnen(trX) {
    cx.drawImage(himmelC.bg, -30 - trX * 6, 0, W + 60, P.hy + 2);
    for (var i = 0; i < sterne.length; i++) { var s = sterne[i]; cx.globalAlpha = (0.35 + 0.65 * Math.abs(Math.sin(zeit * 1.3 + s.p))) * (1 - s.y * 0.8); cx.fillStyle = '#fff'; cx.fillRect(s.x * W, s.y * P.hy * 0.9, s.r, s.r); }
    cx.globalAlpha = 1;
  }
  function himmelFeuerwerk() {
    cx.globalCompositeOperation = 'lighter';
    var sk = Math.max(0.7, Math.min(1.5, P.hy / 240)), i, p;
    for (i = 0; i < himmelLicht.length; i++) { p = himmelLicht[i]; var lr = P.hy * 0.55 * sk; cx.globalAlpha = 0.3 * p.life / p.max; cx.drawImage(weichBild(alsHex(p.f)), p.x - lr, p.y - lr, lr * 2, lr * 2); }
    for (i = 0; i < himmel.length; i++) {
      p = himmel[i];
      if (p.r) { cx.globalAlpha = 1; var gs = 10 * sk; cx.drawImage(glutBild('#ffd89a'), p.x - gs / 2, p.y - gs / 2, gs, gs); cx.fillStyle = 'rgba(255,200,120,.45)'; cx.fillRect(p.x - 1, p.y, 2, 14 * sk); continue; }
      var a = Math.max(0, p.life / p.max); cx.globalAlpha = a;
      if (a > 0.3 && (i & 1) === 0) { var g2 = (p.w ? 7 : 9) * sk; cx.drawImage(glutBild(p.f), p.x - g2 / 2, p.y - g2 / 2, g2, g2); }
      cx.fillStyle = p.f; var s = p.w ? 2 : 2.6; cx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    }
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  }

  /* ---- Boden: fern als einfache Flächen, nah als gekipptes Boden-Bild (Asphalt, Gras, Bordsteine) ---- */
  var TEX_NAH = 15, TEX_FERN = 24;
  function bodenZeichnen(welt, dist, wi) {
    var zFern = 70, zNah = -P.D * 0.62, fF = fz(zFern), yF = yz(zFern), fN = fz(zNah), yN = yz(zNah), z, UE = 30;
    cx.fillStyle = welt.b[0]; cx.fillRect(-UE, P.hy, W + 2 * UE, H - P.hy + UE);
    var off = ((dist % 12) + 12) % 12;
    cx.fillStyle = welt.b[1];
    for (z = 6 - off; z < zFern; z += 12) { var a = Math.max(TEX_NAH - 1, z), b = Math.min(zFern, z + 6); if (b > a) { var y1 = yz(b), y2 = yz(a); cx.fillRect(-UE, y1, W + 2 * UE, y2 - y1 + 1); } }
    function streifen(w) { cx.beginPath(); cx.moveTo(P.cx - P.sc0 * fF * w, yF); cx.lineTo(P.cx + P.sc0 * fF * w, yF); cx.lineTo(P.cx + P.sc0 * fN * w, yN); cx.lineTo(P.cx - P.sc0 * fN * w, yN); cx.fill(); }
    cx.fillStyle = welt.ra; streifen(1.08); cx.fillStyle = welt.st[0]; streifen(1);
    var o6 = ((dist % 6) + 6) % 6; cx.fillStyle = 'rgba(250,246,230,.7)';
    for (z = 1 - o6; z < zFern; z += 6) {
      var za = Math.max(TEX_NAH - 1, z), zb = Math.min(zFern, z + 3); if (zb <= za) continue;
      var fa = fz(za), fb = fz(zb), ya = yz(za), yb = yz(zb);
      cx.beginPath(); cx.moveTo(P.cx - P.sc0 * fb * 0.028, yb); cx.lineTo(P.cx + P.sc0 * fb * 0.028, yb); cx.lineTo(P.cx + P.sc0 * fa * 0.028, ya); cx.lineTo(P.cx - P.sc0 * fa * 0.028, ya); cx.fill();
    }
    /* nah: das Boden-Bild Zeile für Zeile in die Tiefe gekippt */
    var tex = bodenBild(wi), yTop = yz(TEX_FERN), y = yTop, yEnd = H + UE, span = yEnd - yTop, hk = P.gy - P.hy;
    while (y < yEnd) {
      var hb = 2 + 2.5 * (y - yTop) / span, f = (y + hb * 0.5 - P.hy) / hk;
      if (f > 0.01) {
        var zz = P.D / f - P.D, v = ((((zz + dist) % TEXL) + TEXL) % TEXL) * TEXV, half = 4 * P.sc0 * f;
        cx.globalAlpha = clamp((TEX_FERN - zz) / (TEX_FERN - TEX_NAH), 0, 1);
        cx.drawImage(tex, 0, Math.min(TEXH - 1, v), TEXB, 1, P.cx - half, y, half * 2, hb + 0.7);
      }
      y += hb;
    }
    cx.globalAlpha = 1;
    /* Dunst am Horizont */
    var hd = (P.gy - P.hy) * 0.2, g = cx.createLinearGradient(0, P.hy, 0, P.hy + hd);
    g.addColorStop(0, welt.h[2]); g.addColorStop(1, 'rgba(0,0,0,0)');
    cx.globalAlpha = 0.85; cx.fillStyle = g; cx.fillRect(-UE, P.hy, W + 2 * UE, hd); cx.globalAlpha = 1;
  }
  /* Brandflecken, Lichtschein von Explosionen, Toren und Mündungsfeuer, Druckwellen */
  function bodenEffekte(dist, imSpiel) {
    var i, p, e, a;
    if (flecken.length) { var fb = fleckBild(); cx.globalAlpha = 0.75; for (i = 0; i < flecken.length; i++) { p = flecken[i]; var z = p.Z - dist; if (z > 40) continue; bodenBlit(fb, bodenFlaeche(p.X, z, p.r)); } cx.globalAlpha = 1; }
    cx.globalCompositeOperation = 'lighter';
    if (imSpiel) for (i = 0; i < G.tore.length; i++) {
      var tg = G.tore[i]; if (tg.done || tg.z > 40) continue; var fa = clamp((40 - tg.z) / 10, 0, 1);
      cx.globalAlpha = 0.45 * fa; bodenBlit(weichBild(torGut(tg.l) ? '#2a8cff' : '#ff3030'), bodenFlaeche(-0.5, tg.z - 0.15, 0.5)); bodenBlit(weichBild(torGut(tg.r) ? '#2a8cff' : '#ff3030'), bodenFlaeche(0.5, tg.z - 0.15, 0.5));
    }
    for (i = 0; i < lichter.length; i++) { p = lichter[i]; cx.globalAlpha = 0.8 * p.life / p.max; bodenBlit(weichBild(p.f), bodenFlaeche(p.x, p.z, p.r * (1.2 - 0.4 * p.life / p.max))); }
    if (imSpiel && mundLicht > 0.01 && G.tr.n > 0) { cx.globalAlpha = Math.min(0.55, mundLicht) * (0.8 + Math.random() * 0.2); bodenBlit(weichBild('#ffb060'), bodenFlaeche(G.tr.x, 0.35, 0.5 + TV.R)); }
    for (i = 0; i < ringe.length; i++) { p = ringe[i]; e = bodenFlaeche(p.x, p.z, p.r); a = p.life / p.max; cx.globalAlpha = a; cx.strokeStyle = p.f; cx.lineWidth = Math.max(1, e[2] * 0.09 * a); cx.beginPath(); cx.ellipse(e[0], e[1], e[2], e[3], 0, 0, 6.2832); cx.stroke(); }
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  }

  /* ---- Dinge am Straßenrand ---- */
  var dekoListe = [], dekoAt = 0, dekoWelt = -1, FELS_F = { 1: '#a8805a', 3: '#4a3a38', 9: '#3a5a6a' };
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
  function dekoZeichnen(dist, wi) {
    dekoListe.sort(function (a, b) { return b.at - a.at; });
    for (var i = 0; i < dekoListe.length; i++) {
      var d = dekoListe[i], z = d.at - dist; if (z > 62 || z < -P.D * 0.6) continue;
      var f = fz(z), s = P.sc0 * f * d.gr, x = xz(d.x, z), y = yz(z);
      if (x < -s * 2 || x > W + s * 2) continue;
      var fade = clamp((64 - z) / 14, 0, 1), art = d.art, farbig = art === 'lampion' || art === 'lolli' || art === 'haus' || art === 'bude' || art === 'planet';
      var o = dekoBild(art, art === 'fels' ? (FELS_F[wi] || '#6a6276') : farbig ? d.f : '', art === 'haus' ? Math.floor(d.p) % 3 : 0);
      var yy = art === 'planet' ? y - s * (1.2 + (d.p % 1)) : y;
      cx.globalAlpha = fade; cx.drawImage(o.c, x - o.w * s / 2, yy - (o.h - o.b) * s, o.w * s, o.h * s);
      var L = DEKO_LICHT[art];
      if (L) {
        var gl = art === 'lampion' ? d.f : art === 'lava' ? '#ff7a20' : art === 'kristall' ? '#7af0ff' : art === 'kuerbis' ? '#ffb030' : '#ffe9a0';
        var puls = art === 'lava' || art === 'kuerbis' ? 0.75 + 0.25 * Math.sin(zeit * 2.5 + d.p) : 0.9 + 0.1 * Math.sin(zeit * 3 + d.p), rad = L[2] * s * 1.6;
        cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = fade * 0.42 * puls; cx.drawImage(weichBild(alsHex(gl)), x + L[0] * s - rad, y + L[1] * s - rad, rad * 2, rad * 2);
        if (art === 'lampion' || art === 'laterne') { cx.globalAlpha = fade * 0.3 * puls; bodenBlit(weichBild(alsHex(gl)), bodenFlaeche(d.x, z, 0.5 * d.gr)); }
        cx.globalCompositeOperation = 'source-over';
      }
    }
    cx.globalAlpha = 1;
  }

  /* ---- Dinge auf der Straße ---- */
  function gegnerZeichnen(e, welt) {
    var ty = TYP[e.t], f = fz(e.z), s = ty.gr * 0.2 * P.sc0 * f, x = xz(e.x, e.z), y = yz(e.z) + Math.sin(zeit * 9 + e.ph) * s * 0.025;
    var fr = Math.sin(zeit * (e.t === 'f' ? 15 : 9) + e.ph) > 0 ? 1 : 0, bild = gegnerBild(e.t, WELTEN[welt].g, fr), w = s * 1.15;
    cx.drawImage(bild, x - w / 2, y - w * 0.93, w, w);
    if (e.blink > 0) { var a0 = cx.globalAlpha; cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a0 * 0.6; cx.drawImage(bild, x - w / 2, y - w * 0.93, w, w); cx.globalAlpha = a0; cx.globalCompositeOperation = 'source-over'; }
    if ((e.t === 'b' || e.t === 'k' || e.t === 'm') && e.hp < e.max) {
      var bw = w * 0.7, bh = Math.max(3, w * 0.06); cx.fillStyle = 'rgba(0,0,0,.55)'; cx.fillRect(x - bw / 2, y - w * 1.0, bw, bh);
      cx.fillStyle = '#ff4d4d'; cx.fillRect(x - bw / 2, y - w * 1.0, bw * Math.max(0, e.hp / e.max), bh);
    }
  }
  function pfosten(px, y, hoch, pw, f) {
    cx.fillStyle = zyl(cx, px - pw / 2, px + pw / 2, '#c8d0dc'); rundRect(px - pw / 2, y - hoch - pw * 0.4, pw, hoch + pw * 0.4, pw * 0.45); cx.fill();
    var a0 = cx.globalAlpha, gs = pw * 2.6; cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a0 * (0.8 + 0.2 * Math.sin(zeit * 6)); cx.drawImage(glutBild(f), px - gs / 2, y - hoch - pw * 0.4 - gs / 2, gs, gs); cx.globalAlpha = a0; cx.globalCompositeOperation = 'source-over';
  }
  function torZeichnen(g) {
    var z = g.z, f = fz(z), y = yz(z), hoch = 0.62 * P.sc0 * f, pw = Math.max(2, hoch * 0.075), a0 = cx.globalAlpha;
    [['l', -0.97, -0.03], ['r', 0.03, 0.97]].forEach(function (s) {
      var t = g[s[0]], x1 = xz(s[1], z), x2 = xz(s[2], z), w = x2 - x1, gut = torGut(t), gew = g.done && g.wahl === s[0];
      cx.globalAlpha = a0 * (g.done ? (gew ? 0.25 : 0.12) : 1);
      var fa = gut ? '#2a8cff' : '#ff3a3a', fd = gut ? '#0a3a9a' : '#8a0a14';
      var gg = cx.createLinearGradient(0, y - hoch, 0, y); gg.addColorStop(0, rgba(mx(fa, '#ffffff', 0.25), 0.72)); gg.addColorStop(0.5, rgba(fa, 0.5)); gg.addColorStop(1, rgba(fd, 0.62));
      cx.fillStyle = gg; cx.fillRect(x1, y - hoch, w, hoch);
      cx.fillStyle = 'rgba(255,255,255,.15)'; cx.beginPath(); cx.moveTo(x1 + w * 0.1, y - hoch); cx.lineTo(x1 + w * 0.3, y - hoch); cx.lineTo(x1 + w * 0.14, y); cx.lineTo(x1 - w * 0.02 + 1, y); cx.closePath(); cx.fill();
      var bh = Math.max(3, hoch * 0.12), bgr = cx.createLinearGradient(0, y - hoch - bh * 0.5, 0, y - hoch + bh * 0.5);
      bgr.addColorStop(0, mx(fa, '#ffffff', 0.55)); bgr.addColorStop(0.5, fa); bgr.addColorStop(1, fd); cx.fillStyle = bgr; rundRect(x1 - pw * 0.3, y - hoch - bh * 0.5, w + pw * 0.6, bh, bh * 0.3); cx.fill();
      pfosten(x1, y, hoch, pw, fa); pfosten(x2, y, hoch, pw, fa);
      var fs = clamp(hoch * 0.36 * (g.puls > 0 ? 1.12 : 1), 9, 80), txt = torText(t), mxp = (x1 + x2) / 2, myp = y - hoch * 0.5;
      cx.font = '900 ' + fs + 'px ' + SCHRIFT; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round';
      cx.fillStyle = 'rgba(0,0,0,.35)'; cx.fillText(txt, mxp + fs * 0.05, myp + fs * 0.08);
      cx.lineWidth = Math.max(2, fs * 0.12); cx.strokeStyle = fd; cx.strokeText(txt, mxp, myp); cx.fillStyle = '#ffffff'; cx.fillText(txt, mxp, myp);
      if ((t.a === 'plus' || t.a === 'minus') && !g.done && fs > 20) { cx.font = '800 ' + Math.max(9, fs * 0.3) + 'px ' + SCHRIFT; cx.fillStyle = 'rgba(255,255,255,.88)'; cx.fillText('anschießen!', mxp, y - hoch * 0.16); }
    });
    cx.globalAlpha = a0;
  }
  function dingZeichnen(d) {
    var f = fz(d.z), s = 0.24 * P.sc0 * f, x = xz(d.x, d.z), y = yz(d.z), a0 = cx.globalAlpha;
    if (d.art === 'fass') {
      var h = s * 1.3; cx.drawImage(fassBild(), x - s / 2, y - h * (123 / 130), s, h);
      if (Math.sin(zeit * 7 + d.x * 9) > 0.2) { var gs = s * 0.55; cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a0 * 0.9; cx.drawImage(glutBild('#ff3a2a'), x + s * 0.1 - gs / 2, y - h * 0.86 - gs / 2, gs, gs); cx.globalAlpha = a0; cx.globalCompositeOperation = 'source-over'; }
    } else {
      var w2 = s * 1.05, gold = d.inhalt === 'waffe', hoch = 0, neueW = gold && G && G.ws < G.wsMax;
      if (gold) {   /* goldene Waffen-Kiste: schwebt, leuchtet und zeigt die nächste Waffe */
        hoch = w2 * (0.22 + 0.06 * Math.sin(zeit * 4 + d.x * 7)); w2 *= 1.1;
        schatten(cx, x, y - w2 * 0.02, w2 * 0.42, w2 * 0.09, 0.45 * a0);
        cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a0 * (0.45 + 0.15 * Math.sin(zeit * 5)); cx.drawImage(weichBild('#ffc830'), x - w2, y - w2 * 0.5 - hoch - w2 * 0.6, w2 * 2, w2 * 1.6); cx.globalAlpha = a0; cx.globalCompositeOperation = 'source-over';
      }
      cx.drawImage(kisteBild(gold), x - w2 / 2, y - w2 * 0.94 - hoch, w2, w2);
      var tr = d.inhalt === 'truppe' || (gold && !neueW), fs = clamp(s * 0.4, 8, 56), txt = tr ? '+' + d.wert : neueW ? '⬆' + WAFFEN[G.ws + 1].s : '🎆', ly = y - w2 * 1.1 - hoch;
      cx.font = '900 ' + fs + 'px ' + (tr ? SCHRIFT : EMO); var tw = cx.measureText(txt).width + fs * 0.9;
      var gb = cx.createLinearGradient(0, ly - fs * 0.65, 0, ly + fs * 0.65);
      if (gold) { gb.addColorStop(0, '#fff0a0'); gb.addColorStop(1, '#c8861a'); } else { gb.addColorStop(0, tr ? '#7ac0ff' : '#d8a0ff'); gb.addColorStop(1, tr ? '#1a4ea8' : '#5a1a9a'); }
      cx.fillStyle = gb; rundRect(x - tw / 2, ly - fs * 0.65, tw, fs * 1.3, fs * 0.55); cx.fill();
      cx.strokeStyle = 'rgba(255,255,255,.6)'; cx.lineWidth = Math.max(1, fs * 0.06); cx.stroke();
      cx.fillStyle = tr && !gold ? '#ffffff' : gold && tr ? '#5a3000' : '#000000'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(txt, x, ly + fs * 0.05);
      y -= hoch;
      if (d.hp < d.max) { cx.fillStyle = 'rgba(0,0,0,.5)'; cx.fillRect(x - w2 * 0.42, y - w2 * 0.86, w2 * 0.84, Math.max(2, s * 0.07)); cx.fillStyle = '#ffd23f'; cx.fillRect(x - w2 * 0.42, y - w2 * 0.86, w2 * 0.84 * (1 - d.hp / d.max), Math.max(2, s * 0.07)); }
    }
  }
  function bossZeichnen(b) {
    if (b.tot) return;
    var f = fz(b.z), s = (b.gross ? 1.25 : 1) * 0.95 * P.sc0 * f, x = xz(b.x, b.z), y = yz(b.z), at = Math.sin(zeit * 3) * 0.015, a0 = cx.globalAlpha;
    var bild = bossBild(b.w), w = s * 1.25 * (1 + at), h = s * 1.25 * (1 - at), top = y - h * 0.95;
    cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a0 * (0.35 + 0.12 * Math.sin(zeit * 5)); cx.drawImage(weichBild('#ff2a2a'), x - s * 0.9, y - s * 1.3, s * 1.8, s * 1.4); cx.globalAlpha = a0; cx.globalCompositeOperation = 'source-over';
    cx.drawImage(bild, x - w / 2, top, w, h);
    if (b.blink > 0) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a0 * 0.4; cx.drawImage(bild, x - w / 2, top, w, h); cx.globalAlpha = a0; cx.globalCompositeOperation = 'source-over'; }
    if (b.gross) { var kw = s * 0.62, kh = kw * 0.65; cx.drawImage(kronenBild(), x - kw / 2, top + h * 0.22 - kh * (118 / 130), kw, kh); }
  }
  /* ---- Die Truppe: wächst und schrumpft sichtbar (nur fürs Bild – die Spielregeln rechnen weiter mit formation()) ---- */
  var VMAX = 220, flieger = [], schwebe = [],
    TV = { key: null, n: 0, vm: 0, R: 0.1, zm: -1, zahl: 0, puls: 0, gut: true, px: new Float32Array(VMAX), pz: new Float32Array(VMAX), geb: new Float32Array(VMAX), ziel: new Float32Array(VMAX * 2), idx: [] };
  function sichtAnz(n) { return n <= 80 ? n : Math.min(VMAX, Math.round(80 + (n - 80) * 0.45)); }   /* bis 80 jeder einzeln, danach dichter, höchstens 220 Figuren */
  function sichtRadius(m) { return 0.046 * Math.sqrt(Math.max(1, m)) + 0.065; }
  function zielForm(m) {
    if (TV.zm === m) return; TV.zm = m; var R = sichtRadius(m) - 0.05;
    for (var i = 0; i < m; i++) { var r = R * Math.sqrt((i + 0.5) / m), a = i * 2.39996323; TV.ziel[i * 2] = Math.cos(a) * r; TV.ziel[i * 2 + 1] = Math.sin(a) * r * 0.75; }
  }
  function rausHuepf(a) { a -= 1; return 1 + 2.7 * a * a * a + 1.7 * a * a; }   /* schnell groß, kurz drüber, dann ruhig */
  function truppeLeben(G, dt) {
    var tr = G.tr, n = Math.max(0, Math.round(tr.n)), vm = n > 0 ? sichtAnz(n) : 0, key = G.plan ? G : 'menue', i;
    if (TV.key !== key) {   /* neue Runde: alle sofort an ihren Platz */
      TV.key = key; TV.n = n; TV.zahl = n; TV.vm = vm; TV.puls = 0; zielForm(vm); TV.R = sichtRadius(vm);
      for (i = 0; i < vm; i++) { TV.px[i] = TV.ziel[i * 2]; TV.pz[i] = TV.ziel[i * 2 + 1]; TV.geb[i] = -9; }
      flieger.length = 0; schwebe.length = 0;
    }
    if (n !== TV.n) {
      TV.gut = n > TV.n; TV.puls = Math.min(1, 0.4 + Math.abs(n - TV.n) / Math.max(3, TV.n * 0.4)); TV.n = n; zielForm(vm);
      if (vm > TV.vm) {   /* Neue laufen von vorn ein und hüpfen in die Truppe */
        var takt = Math.min(0.03, 0.6 / (vm - TV.vm));
        for (i = TV.vm; i < vm; i++) { TV.geb[i] = zeit + (i - TV.vm) * takt; TV.px[i] = TV.ziel[i * 2] * 0.5; TV.pz[i] = TV.ziel[i * 2 + 1] + 0.55; }
      } else {   /* Verlorene fliegen in hohem Bogen weg */
        for (i = vm; i < TV.vm; i++) {
          if (zeit < TV.geb[i] || flieger.length >= 36) continue;
          var ex = TV.px[i], ez = TV.pz[i], dir = ex < 0 ? -1 : 1;
          flieger.push({ x: tr.x + ex, z: ez, h: 0, vx: ex * 2 + dir * (1 + Math.random() * 1.4), vz: 0.3 + Math.random() * 0.8, vh: 2 + Math.random() * 1.2, rot: 0, vr: dir * (6 + Math.random() * 8), life: 0.65 + Math.random() * 0.25 });
        }
      }
      TV.vm = vm;
    }
    var k = Math.min(1, dt * 6);
    for (i = 0; i < TV.vm; i++) { TV.px[i] += (TV.ziel[i * 2] - TV.px[i]) * k; TV.pz[i] += (TV.ziel[i * 2 + 1] - TV.pz[i]) * k; }
    TV.R += (sichtRadius(vm) - TV.R) * k;
    TV.zahl += (n - TV.zahl) * Math.min(1, dt * 7); if (Math.abs(n - TV.zahl) < 0.6) TV.zahl = n;
    TV.puls = Math.max(0, TV.puls - dt * 1.5);
    for (i = flieger.length - 1; i >= 0; i--) {   /* sie wirbeln seitlich weg und bleiben dabei neben der Truppe */
      var p = flieger[i]; p.life -= dt; p.x += p.vx * dt; p.z += p.vz * dt; p.vh -= 7 * dt; p.h += p.vh * dt; p.rot += p.vr * dt;
      if (p.h < 0) { p.h = 0; p.vh *= -0.3; p.vx *= 0.5; p.vz *= 0.5; p.vr *= 0.5; }
      if (p.life <= 0) flieger.splice(i, 1);
    }
    for (i = schwebe.length - 1; i >= 0; i--) { schwebe[i].life -= dt; if (schwebe[i].life <= 0) schwebe.splice(i, 1); }
  }
  function truppeZeichnen(G, dt) {
    truppeLeben(G, dt || 0);
    var tr = G.tr, gold = G.w.gold, y0 = yz(0), R = TV.R, tx = xz(tr.x, 0), m = TV.vm, idx = TV.idx, i, j;
    if (m > 0) {
      schatten(cx, tx, y0 - P.sc0 * 0.03, P.sc0 * (R + 0.12), P.sc0 * (R * 0.42 + 0.06), 0.35);
      if (G.waffeFx > 0) {   /* gerade eine neue Waffe bekommen: goldener Schein */
        var gr = P.sc0 * (R + 0.35); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = Math.min(1, G.waffeFx) * 0.7;
        cx.drawImage(weichBild('#ffd23f'), tx - gr, y0 - P.sc0 * 0.15 - gr * 0.8, gr * 2, gr * 1.6); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
      }
      idx.length = 0; for (i = 0; i < m; i++) if (zeit >= TV.geb[i]) idx.push(i);
      idx.sort(function (a, b) { return TV.pz[b] - TV.pz[a]; });
      var funk = [];
      for (j = 0; j < idx.length; j++) {
        var k = idx[j], z = TV.pz[k], f = fz(z), alt = (zeit - TV.geb[k]) / 0.32, g = alt >= 1 ? 1 : Math.max(0, rausHuepf(alt));
        var s = P.sc0 * 0.19 * f * g, ph = zeit * 11 + k, x = xz(tr.x + TV.px[k], z), y = yz(z) - Math.abs(Math.sin(ph)) * s * 0.05 - (alt < 1 ? Math.sin(alt * Math.PI) * P.sc0 * f * 0.14 : 0);
        if (s > 0.5) cx.drawImage(schuetzeBild(gold, Math.sin(ph) > 0 ? 1 : 0), x - s * 0.365, y - s * 0.955, s * 0.73, s);
        if (alt < 1 && funk.length < 120) funk.push(x, y - P.sc0 * f * 0.1, (1 - alt) * P.sc0 * f * 0.15);
      }
      if (funk.length) {   /* kurzes blaues Funkeln, wo Neue dazukommen */
        cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.55; var gl = glutBild('#8fdcff');
        for (j = 0; j < funk.length; j += 3) { var fr = funk[j + 2]; cx.drawImage(gl, funk[j] - fr, funk[j + 1] - fr, fr * 2, fr * 2); }
        cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
      }
      if (tr.schild > 0) {
        var rx = P.sc0 * (R + 0.1), ry = P.sc0 * (R * 0.55 + 0.16), cyy = y0 - P.sc0 * 0.1;
        cx.save(); cx.translate(tx, cyy); cx.scale(1, ry / rx); cx.globalCompositeOperation = 'lighter';
        var sg = cx.createRadialGradient(0, 0, rx * 0.55, 0, 0, rx); sg.addColorStop(0, 'rgba(80,180,255,0)'); sg.addColorStop(0.85, 'rgba(110,200,255,' + (0.22 + 0.08 * Math.sin(zeit * 4)) + ')'); sg.addColorStop(1, 'rgba(200,240,255,.5)');
        cx.fillStyle = sg; cx.beginPath(); cx.arc(0, 0, rx, 0, 6.2832); cx.fill(); cx.restore();
      }
    }
    fliegerZeichnen(gold);
    if (m > 0) {   /* Zahl über der Truppe: zählt hoch oder runter und pumpt bei jeder Änderung */
      var pu = TV.puls, fs = clamp(P.sc0 * 0.1, 14, 30) * (1 + 0.6 * pu * pu), txt = fmt(TV.zahl), rot = G.rot > 0 || (!TV.gut && pu > 0.05), hell = TV.gut && pu > 0.05;
      if (G.rot > 0) G.rot -= 1 / 60;
      cx.font = '900 ' + fs + 'px ' + SCHRIFT; var tw = cx.measureText(txt).width + fs * 1.3, ty = y0 - P.sc0 * 0.22 - P.sc0 * R * 0.5 - fs * 0.3 * pu;
      if (pu > 0.05) { var gw = tw * 1.4; cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = pu * 0.8; cx.drawImage(weichBild(rot ? '#ff4a3a' : '#40c8ff'), tx - gw / 2, ty - gw * 0.4, gw, gw * 0.8); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
      var gb = cx.createLinearGradient(0, ty - fs * 0.7, 0, ty + fs * 0.7);
      gb.addColorStop(0, rot ? '#ff8a7a' : hell ? '#b8f4ff' : '#7ac0ff'); gb.addColorStop(0.5, rot ? '#e8453c' : hell ? '#22b4ff' : '#2f86e8'); gb.addColorStop(1, rot ? '#9a1a14' : '#1a4ea8');
      cx.fillStyle = 'rgba(0,0,0,.3)'; rundRect(tx - tw / 2 + 2, ty - fs * 0.7 + 3, tw, fs * 1.4, fs * 0.7); cx.fill();
      cx.fillStyle = gb; rundRect(tx - tw / 2, ty - fs * 0.7, tw, fs * 1.4, fs * 0.7); cx.fill();
      cx.strokeStyle = 'rgba(255,255,255,.55)'; cx.lineWidth = 1.5; cx.stroke();
      cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(txt, tx, ty + fs * 0.04);
    }
  }
  function fliegerZeichnen(gold) {   /* weggeschleuderte Schützen drehen sich durch die Luft */
    for (var i = 0; i < flieger.length; i++) {
      var p = flieger[i], z = Math.max(-0.3, p.z), f = fz(z), s = P.sc0 * 0.19 * f, x = xz(p.x, z), y = yz(z) - p.h * P.sc0 * f;
      cx.globalAlpha = Math.min(1, p.life * 2.5); cx.save(); cx.translate(x, y - s * 0.5); cx.rotate(p.rot);
      cx.drawImage(schuetzeBild(gold, 0), -s * 0.365, -s * 0.5, s * 0.73, s); cx.restore();
    }
    cx.globalAlpha = 1;
  }
  function schwebeZeichnen(G) {   /* große Zahl vom Tor („+12“, „×2“, „÷2“) steigt über der Truppe auf */
    for (var i = 0; i < schwebe.length; i++) {
      var s = schwebe[i], a = 1 - s.life / s.max, gr = Math.max(2, clamp(P.sc0 * 0.28, 42, 110) * (a < 0.18 ? rausHuepf(a / 0.18) : 1));
      var x = xz(G.tr.x, 0), y = yz(0) - P.sc0 * (0.5 + TV.R * 0.5) - a * P.sc0 * 0.5;
      cx.globalAlpha = s.life < 0.35 ? s.life / 0.35 : 1;
      cx.font = '900 ' + gr + 'px ' + SCHRIFT; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round';
      cx.lineWidth = Math.max(3, gr * 0.16); cx.strokeStyle = s.gut ? '#062a60' : '#560606'; cx.strokeText(s.txt, x, y);
      var g = cx.createLinearGradient(0, y - gr * 0.5, 0, y + gr * 0.5); g.addColorStop(0, s.gut ? '#d0f6ff' : '#ffc8c0'); g.addColorStop(1, s.gut ? '#22a4ff' : '#ff3424');
      cx.fillStyle = g; cx.fillText(s.txt, x, y);
    }
    cx.globalAlpha = 1;
  }
  function rundRect(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.lineTo(x + w - r, y); cx.arcTo(x + w, y, x + w, y + r, r); cx.lineTo(x + w, y + h - r); cx.arcTo(x + w, y + h, x + w - r, y + h, r); cx.lineTo(x + r, y + h); cx.arcTo(x, y + h, x, y + h - r, r); cx.lineTo(x, y + r); cx.arcTo(x, y, x + r, y, r); cx.closePath(); }

  /* ---- Raketen mit Rauchspur, Leuchtkopf und Mündungsfeuer ---- */
  function raketenZeichnen(G) {
    var n = 0, i, k, b, wb = [P.sc0 * 0.045, P.sc0 * 0.026, P.sc0 * 0.014], MUND = ['#ffc860', '#b8ff8a', '#ffc860', '#ffb050', '#bff4ff', '#ffd890'];
    /* Rauchspuren (nicht bei Knallfröschen und Blitz-Funken) */
    cx.lineCap = 'round'; cx.strokeStyle = 'rgba(200,196,215,.13)';
    for (b = 0; b < 3; b++) {
      cx.lineWidth = Math.max(1.5, wb[b]); cx.beginPath();
      for (i = 0; i < G.raketen.length; i++) {
        k = G.raketen[i]; if (k.w === 1 || k.w === 4) continue; var fk = fz(k.z); if ((fk > 0.7 ? 0 : fk > 0.4 ? 1 : 2) !== b) continue;
        var zt = Math.max(-P.D * 0.5, k.z - (k.mega ? 2.8 : k.w === 5 ? 0.9 : k.w === 3 ? 2.2 : 1.7)); cx.moveTo(xz(k.x - k.vx * 0.07, zt), yz(zt) - k.h * P.sc0 * fz(zt)); cx.lineTo(xz(k.x, k.z), yz(k.z) - k.h * P.sc0 * fk);
      }
      cx.stroke();
    }
    cx.globalCompositeOperation = 'lighter';
    for (i = 0; i < G.raketen.length; i++) {
      k = G.raketen[i];
      var z1 = k.z, h = k.h, f1 = fz(z1), sc = P.sc0 * f1, x1 = xz(k.x, z1), y1 = yz(z1) - h * sc, gs, z0, x0, y0;
      if (k.w === 1) {   /* Knallfrosch: hüpfende grüne Leuchtkugel mit kurzem Schweif */
        z0 = Math.max(-P.D * 0.5, z1 - 0.35); x0 = xz(k.x - k.vx * 0.015, z0); y0 = yz(z0) - Math.max(0.04, h * 0.6) * P.sc0 * fz(z0);
        cx.strokeStyle = k.farbe; cx.lineWidth = Math.max(1.5, sc * 0.02); cx.globalAlpha = 0.45; cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke();
        gs = Math.max(7, sc * 0.16); cx.globalAlpha = 1; cx.drawImage(glutBild(k.farbe), x1 - gs / 2, y1 - gs / 2, gs, gs);
      } else if (k.w === 3) {   /* Feuerkugel mit Flammenschweif */
        z0 = Math.max(-P.D * 0.5, z1 - 1.2); x0 = xz(k.x - k.vx * 0.05, z0); y0 = yz(z0) - h * P.sc0 * fz(z0);
        cx.strokeStyle = '#ff6a20'; cx.lineWidth = Math.max(2, sc * 0.05); cx.globalAlpha = 0.4; cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke();
        gs = Math.max(10, sc * 0.36); cx.globalAlpha = 0.95; cx.drawImage(feuerballBild(i % 3), x1 - gs / 2, y1 - gs / 2, gs, gs);
        gs *= 0.45; cx.globalAlpha = 1; cx.drawImage(glutBild('#ffb050'), x1 - gs / 2, y1 - gs / 2, gs, gs);
      } else if (k.w === 4) {   /* Blitz-Funken: zackiger Strahl */
        z0 = Math.max(-P.D * 0.5, z1 - 1.4); x0 = xz(k.x - k.vx * 0.05, z0); y0 = yz(z0) - h * P.sc0 * fz(z0);
        zacke(x0, y0, x1, y1, Math.max(2, sc * 0.02), k.farbe, 4);
        gs = Math.max(6, sc * 0.07); cx.globalAlpha = 1; cx.drawImage(glutBild('#bff4ff'), x1 - gs / 2, y1 - gs / 2, gs, gs);
      } else if (k.w === 5) {   /* Kanonenschlag: dunkle Kugel mit glühender Lunte */
        var ks = Math.max(4, sc * 0.08); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1; cx.drawImage(kanonenBild(), x1 - ks / 2, y1 - ks / 2, ks, ks);
        cx.globalCompositeOperation = 'lighter'; gs = ks * 1.2; cx.globalAlpha = 0.6 + 0.4 * Math.random(); cx.drawImage(glutBild('#ffd23f'), x1 + ks * 0.38 - gs / 2, y1 - ks * 0.4 - gs / 2, gs, gs);
      } else {   /* Rakete (auch Dreifach- und Mega-Rakete) */
        z0 = Math.max(-P.D * 0.5, k.z - (k.mega ? 1.6 : 0.9)); x0 = xz(k.x - k.vx * 0.04, z0); y0 = yz(z0) - h * P.sc0 * fz(z0);
        var lw = Math.max(1.6, sc * (k.mega ? 0.06 : 0.024));
        cx.strokeStyle = k.farbe; cx.lineWidth = lw; cx.globalAlpha = 0.85; cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke();
        gs = lw * (k.mega ? 9 : 6); cx.globalAlpha = 0.95; cx.drawImage(glutBild(k.farbe), x1 - gs / 2, y1 - gs / 2, gs, gs);
      }
      var alter = k.l0 - k.life;
      if (alter < 0.06) {   /* Mündungsfeuer */
        n++; var zm = k.z - VZ * k.tempo * alter, fm = fz(zm), xm = xz(k.x - k.vx * alter, zm), ym = yz(zm) - 0.28 * P.sc0 * fm, ms = P.sc0 * fm * (k.w === 5 ? 0.24 : 0.16) * (1 - alter / 0.06) + 2;
        cx.globalAlpha = 1; cx.drawImage(glutBild(MUND[k.w] || MUND[0]), xm - ms, ym - ms, ms * 2, ms * 2);
      }
    }
    /* Blitze, die von Grummel zu Grummel springen */
    for (i = 0; i < blitzLinien.length; i++) {
      var bl = blitzLinien[i], fa = fz(bl.z1), fb = fz(bl.z2), a = bl.life / bl.max;
      cx.globalAlpha = a; zacke(xz(bl.x1, bl.z1), yz(bl.z1) - 0.22 * P.sc0 * fa, xz(bl.x2, bl.z2), yz(bl.z2) - 0.22 * P.sc0 * fb, Math.max(2, P.sc0 * fb * 0.025), '#9ae6ff', 6);
    }
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    mundLicht += (n * 0.07 - mundLicht) * 0.3;
  }
  function zacke(x0, y0, x1, y1, w, f, teile) {   /* Blitz-Linie mit Zacken, flackert jedes Bild neu */
    var dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / L, ny = dx / L, j, a0 = cx.globalAlpha;
    cx.beginPath(); cx.moveTo(x0, y0);
    for (j = 1; j < teile; j++) { var t = j / teile, o = (Math.random() * 2 - 1) * Math.min(L * 0.12, w * 5); cx.lineTo(x0 + dx * t + nx * o, y0 + dy * t + ny * o); }
    cx.lineTo(x1, y1);
    cx.strokeStyle = f; cx.lineWidth = w * 2.2; cx.globalAlpha = a0 * 0.35; cx.stroke();
    cx.strokeStyle = '#ffffff'; cx.lineWidth = Math.max(1, w * 0.6); cx.globalAlpha = a0; cx.stroke();
  }
  /* ---- Funken als leuchtende Striche (nach Farbe gebündelt, damit es flüssig bleibt) ---- */
  function fxZeichnen() {
    if (!fx.length) return;
    var gr = {}, keys = [], i, p, t = 0.03;
    for (i = 0; i < fx.length; i++) {
      p = fx[i]; if (p.z < -P.D * 0.65) continue;
      var f = fz(p.z), x = xz(p.x, p.z), y = yz(p.z) - p.h * P.sc0 * f, z2 = p.z - p.vz * t, f2 = fz(z2), x2 = xz(p.x - p.vx * t, z2), y2 = yz(z2) - (p.h - p.vh * t) * P.sc0 * f2;
      var a = p.life / p.max, ab = a > 0.6 ? 2 : a > 0.3 ? 1 : 0, wb = clamp(Math.round(P.sc0 * f * 0.011 * p.g), 1, 4), key = p.f + ab + wb, L = gr[key];
      if (!L) { L = gr[key] = [p.f, ab, wb]; keys.push(key); }
      L.push(x, y, x2, y2);
    }
    cx.globalCompositeOperation = 'lighter'; cx.lineCap = 'round';
    for (i = 0; i < keys.length; i++) {
      var L2 = gr[keys[i]]; cx.strokeStyle = L2[0]; cx.globalAlpha = [0.35, 0.7, 1][L2[1]]; cx.lineWidth = L2[2]; cx.beginPath();
      for (var j = 3; j < L2.length; j += 4) { cx.moveTo(L2[j], L2[j + 1]); cx.lineTo(L2[j + 2], L2[j + 3]); }
      cx.stroke();
    }
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  }
  function rauchZeichnen() {
    for (var i = 0; i < rauch.length; i++) {
      var p = rauch[i], f = fz(p.z), x = xz(p.x, p.z), y = yz(p.z) - p.h * P.sc0 * f, rad = p.r * P.sc0 * f, t = 1 - p.life / p.max;
      cx.globalAlpha = 0.55 * Math.min(1, t * 7) * (1 - t) * clamp((60 - p.z) / 14, 0, 1); cx.drawImage(rauchBild(p.v), x - rad, y - rad, rad * 2, rad * 2);
      if (t < 0.22) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = (0.22 - t) * 2.2; cx.drawImage(weichBild('#ff7a2a'), x - rad * 0.8, y - rad * 0.8, rad * 1.6, rad * 1.6); cx.globalCompositeOperation = 'source-over'; }
    }
    cx.globalAlpha = 1;
  }
  function feuerZeichnen() {
    cx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < baelle.length; i++) {
      var b = baelle[i], f = fz(b.z), x = xz(b.x, b.z), y = yz(b.z) - b.h * P.sc0 * f, t = 1 - b.life / b.max, rad = b.r * P.sc0 * f * (0.6 + 0.9 * Math.sqrt(t)) * 2;
      cx.globalAlpha = Math.pow(1 - t, 1.2); cx.drawImage(feuerballBild(b.v), x - rad, y - rad, rad * 2, rad * 2);
    }
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  }
  function truemmerZeichnen() {
    for (var i = 0; i < truemmer.length; i++) {
      var p = truemmer[i], f = fz(p.z), x = xz(p.x, p.z), y = yz(p.z) - p.h * P.sc0 * f, s = Math.max(1.5, p.gr * P.sc0 * f);
      cx.save(); cx.translate(x, y); cx.rotate(p.rot); cx.globalAlpha = Math.min(1, p.life * 2);
      cx.fillStyle = p.f; cx.fillRect(-s, -s * 0.5, s * 2, s); cx.fillStyle = 'rgba(255,255,255,.25)'; cx.fillRect(-s, -s * 0.5, s * 2, s * 0.3); cx.restore();
    }
    cx.globalAlpha = 1;
  }
  function schneeZeichnen(dt) {
    cx.fillStyle = 'rgba(255,255,255,.8)';
    for (var i = 0; i < flocken.length; i++) { var f = flocken[i]; f.y += f.v * dt; if (f.y > 1) f.y = 0; var x = (f.x + Math.sin(zeit + i) * 0.01) * W; cx.fillRect(x, f.y * H, f.r, f.r); }
  }
  var vign = { key: '' };
  function vignette() {
    var key = W + 'x' + H;
    if (vign.key !== key) { vign.key = key; var c = leinwand(W / 2, H / 2), x = c.getContext('2d'), g = x.createRadialGradient(W / 4, H / 4 * 1.05, Math.min(W, H) * 0.16, W / 4, H / 4, Math.max(W, H) * 0.42); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.42)'); x.fillStyle = g; x.fillRect(0, 0, W / 2, H / 2); vign.c = c; }
    cx.drawImage(vign.c, 0, 0, W, H);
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
    /* aktuelle Waffe */
    var wf = WAFFEN[G.ws], wt = wf.s + ' ' + wf.n, wy = y + 40 + fs * 1.55, fw = fs * 0.85;
    cx.font = '800 ' + fw + 'px ' + SCHRIFT; var ww = cx.measureText(wt).width + fw * 1.2, neu = G.waffeFx > 0;
    cx.fillStyle = neu ? 'rgba(255,200,40,' + (0.5 + 0.4 * Math.sin(zeit * 12)) + ')' : 'rgba(0,0,0,.4)'; rundRect(8, wy - fw * 0.75, ww, fw * 1.5, fw * 0.75); cx.fill();
    cx.fillStyle = neu ? '#2a1600' : '#fff'; cx.fillText(wt, 8 + fw * 0.6, wy + fw * 0.04);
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
    hideOv(); effekteLeeren(); dekoListe = []; dekoAt = 0; dekoWelt = -1;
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
    while (S.xp >= noetig(S.rang)) {
      S.xp -= noetig(S.rang); S.rang++; FAEHIG.forEach(function (f) { if (f.r === S.rang) erg.neu.push(f); });
      WAFFEN.forEach(function (f) { if (f.r === S.rang) erg.neu.push({ s: f.s, n: 'Waffe ' + f.n, t: f.t + ' Kommt aus den goldenen ⬆ Kisten.' }); });
    }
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
  function zumMenue() { G = null; hideOv(); effekteLeeren(); zeigeSeite('menue'); }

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
      '<div class="bb-zeile"><b>⬆</b><span><b>Goldene Kisten</b> schweben zu dir und machen deine <b>Waffe</b> besser: 🚀 Raketen → 🐸 Knallfrösche → 🔱 Dreifach-Raketen → ☄️ Feuerkugeln → 🌩️ Blitz-Funken → 🧨 Kanonenschläge. Jedes Level beginnt wieder mit Raketen.</span></div>' +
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
    h += '<h3>⬆ Deine Waffen</h3><p><small>Jede goldene Kiste macht die Waffe eine Stufe besser. Jedes Level beginnt wieder mit Raketen.</small></p><div class="bb-zeilen">';
    WAFFEN.forEach(function (f, i) { var da = S.rang >= f.r; h += '<div class="bb-zeile' + (da ? '' : ' bb-zu') + '"><b>' + (da ? f.s : '🔒') + '</b><span><b>Stufe ' + (i + 1) + ': ' + f.n + '</b>' + (da ? '' : ' · ab Rang ' + f.r) + '<br>' + f.t + '</span></div>'; });
    h += '</div>';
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
    var imSpiel = seite === 'spiel' && !!G, wi, dist, i;
    if (imSpiel) { wi = weltVon(G); dist = G.dist; } else { if (!M) M = { dist: 0, w: 0 }; M.dist += dt * 2.5; wi = M.w; dist = M.dist; }
    var welt = WELTEN[wi], trX = imSpiel ? G.tr.x : 0;
    dekoNachschub(dist, wi); himmelBauen(wi);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    if (ruck > 0 && !(imSpiel && G.pause)) { var m2 = ruck * Math.min(W, H) * 0.016; cx.translate((Math.random() * 2 - 1) * m2, (Math.random() * 2 - 1) * m2); }   /* das Bild wackelt bei großen Explosionen */
    himmelZeichnen(trX); himmelFeuerwerk();
    cx.drawImage(himmelC.berg, -70 - trX * 16, P.hy - himmelC.bh + 1, himmelC.bw, himmelC.bh);
    bodenZeichnen(welt, dist, wi); bodenEffekte(dist, imSpiel);
    dekoZeichnen(dist, wi);
    if (imSpiel) {
      /* Dinge auf der Straße: von hinten nach vorn */
      var liste = [];
      for (i = 0; i < G.gegner.length; i++) if (!G.gegner[i].tot && G.gegner[i].z < 62) liste.push(G.gegner[i]);
      for (i = 0; i < G.tore.length; i++) liste.push(G.tore[i]);
      for (i = 0; i < G.dinge.length; i++) liste.push(G.dinge[i]);
      for (i = 0; i < G.boss.length; i++) liste.push(G.boss[i]);
      liste.sort(function (a, b) { return b.z - a.z; });
      var truppeGemalt = false;
      for (i = 0; i < liste.length; i++) {
        var o = liste[i];
        if (!truppeGemalt && o.z < 0.3) { truppeZeichnen(G, G.pause ? 0 : dt); truppeGemalt = true; }
        cx.globalAlpha = clamp((60 - o.z) / 14, 0, 1);
        if (o.t) gegnerZeichnen(o, wi); else if (o.l) torZeichnen(o); else if (o.art) dingZeichnen(o); else bossZeichnen(o);
        cx.globalAlpha = 1;
      }
      if (!truppeGemalt) truppeZeichnen(G, G.pause ? 0 : dt);
    } else {
      truppeZeichnen({ tr: { n: Math.min(60, werte(S.rang).start + 4), x: 0, schild: 0 }, w: werte(S.rang), rot: 0 }, dt);
    }
    rauchZeichnen(); feuerZeichnen(); fxZeichnen(); truemmerZeichnen();
    if (imSpiel) { raketenZeichnen(G); schwebeZeichnen(G); }
    if (welt.schnee) schneeZeichnen(dt);
    if (imSpiel && G.sternFx > 0) { G.sternFx -= dt; cx.globalCompositeOperation = 'lighter'; cx.fillStyle = 'rgba(255,240,150,' + G.sternFx * 0.25 + ')'; cx.fillRect(-40, -40, W + 80, H + 80); cx.globalCompositeOperation = 'source-over'; }
    if (blitz > 0) { cx.globalCompositeOperation = 'lighter'; cx.fillStyle = 'rgba(255,225,170,' + Math.min(0.6, blitz * 0.55) + ')'; cx.fillRect(-40, -40, W + 80, H + 80); cx.globalCompositeOperation = 'source-over'; }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    vignette();
    if (imSpiel) hudZeichnen(G);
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
          if (G.phase === 'lauf' && Math.random() < dt * 6) klang.schuss(G.ws);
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
        bot: function (art) { if (G && G.phase === 'lauf') bot(G, art || 'klug', Math.random); },
        waffe: function (n) { if (G) { G.ws = n; G.wsMax = Math.max(G.wsMax, n); G.waffeFx = 1.2; } },
        knall: function (art, x, z, k) { boom(x || 0, z == null ? 8 : z, 0.3, '#ffd23f', 40, k || 2.5, art); }
      };
    }
  };
}

window.BoellerBrigade = { start: start, _kern: { BAL: BAL, sim: sim, simWeg: simWeg, levelPlan: levelPlan, levelInfo: levelInfo, werte: werte, noetig: noetig, WELTEN: WELTEN, WAFFEN: WAFFEN, waffenMax: waffenMax }, _bilder: { gegner: gegnerBild, schuetze: schuetzeBild, boss: bossBild, fass: fassBild, kiste: kisteBild, deko: dekoBild, boden: bodenBild, feuer: feuerballBild, rauch: rauchBild, krone: kronenBild } };
})();
