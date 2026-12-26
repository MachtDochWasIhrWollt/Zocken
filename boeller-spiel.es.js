/* Böller-Brigade – ein eigenes Ballerspiel mit viel Feuerwerk.
   Die Grummel wollen das Fest verderben: Horde um Horde kommt die Straße entlang, am Ende jedes Levels wartet ein Endgegner.
   Man schiebt seine Truppe nur nach links und rechts – geschossen wird von selbst (Pistole bis Mörser, mit bunter Leuchtspur).
   Seit 10.12. abends: Soldaten und Waffen in Blender gebaut (eingebettete Bildblätter), echte Schuss-Klänge, Waffen stehen auf der Straße.
   Blaue Tore machen die Truppe größer, rote kleiner (anschießen macht sie besser), Fässer knallen, Kisten bringen Verstärkung,
   goldene Kisten machen die Waffe eine Stufe besser (11 Waffen), eiserne Kisten und Kanonen-Tore bringen echte Kanonen (bis zu 4).
   Jedes Level hat eine eigene Art (Käfige, Walzen, Mauern, Nacht, Hinterhalt …), alle 5 Level eine neue Welt mit eigenen Toren.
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
function fmt(n) { return Math.round(n).toLocaleString('es-ES'); }
function hexRgb(h) { var v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; }
function mische(a, b, t) { var x = hexRgb(a), y = hexRgb(b); return 'rgb(' + Math.round(x[0] + (y[0] - x[0]) * t) + ',' + Math.round(x[1] + (y[1] - x[1]) * t) + ',' + Math.round(x[2] + (y[2] - x[2]) * t) + ')'; }

/* ================= Welten ================= */
var WELTEN = [
  { n: 'Prado de Fiesta', s: '🌳', h: ['#120c34', '#3e2466', '#b7557c'], b: ['#2f7a3a', '#276a31'], st: ['#6b5a4a', '#615142'], ra: '#f2e2b8', d: ['baum', 'lampion'], g: '#8a76b8', boss: { n: 'Oso Gruñón', e: '🐻' } },
  { n: 'Fiesta del Desierto', s: '🏜️', h: ['#1c1036', '#6e3456', '#ee8a4b'], b: ['#d9a55b', '#cd984f'], st: ['#8a6a48', '#806142'], ra: '#fff0c8', d: ['kaktus', 'fels'], g: '#b0785e', boss: { n: 'Coloso Cactus', e: '🌵' } },
  { n: 'Campo Nevado', s: '❄️', h: ['#05142b', '#123a5c', '#3a7a8f'], b: ['#e8f0f7', '#dbe5ef'], st: ['#9aa9b8', '#909fae'], ra: '#ffffff', d: ['tanne', 'schneemann'], g: '#6a8fbe', boss: { n: 'Retumbón de Hielo', e: '🥶' }, schnee: true },
  { n: 'Senda del Volcán', s: '🌋', h: ['#0c0408', '#330b10', '#8a2a10'], b: ['#3a2a28', '#332523'], st: ['#4a3430', '#422e2b'], ra: '#ff7a2a', d: ['fels', 'lava'], g: '#9a5a48', boss: { n: 'Gruñón de Lava', e: '🔥' } },
  { n: 'Tierra de Dulces', s: '🍭', h: ['#22124a', '#743a88', '#ff9ac8'], b: ['#ffc2e0', '#f9b4d6'], st: ['#b98ad6', '#b081cd'], ra: '#ffffff', d: ['lolli', 'zuckerstange'], g: '#c96aa6', boss: { n: 'Bolón de Chicle', e: '🍬' } },
  { n: 'Ciudad Neón', s: '🌃', h: ['#04051a', '#121840', '#3a2a7a'], b: ['#2a2a38', '#252532'], st: ['#3a3a4c', '#353546'], ra: '#3df0ff', d: ['haus', 'laterne'], g: '#7a7ab0', boss: { n: 'Retumbón de Hojalata', e: '🤖' } },
  { n: 'Bosque Otoñal', s: '🍂', h: ['#160c26', '#552838', '#e07a3a'], b: ['#8a5a2a', '#805226'], st: ['#6a5040', '#62493a'], ra: '#ffcf7a', d: ['herbstbaum', 'kuerbis'], g: '#a8745a', boss: { n: 'Rey Calabaza', e: '🎃' } },
  { n: 'La Feria', s: '🎡', h: ['#100828', '#36185a', '#a03a7a'], b: ['#3a7a4a', '#347044'], st: ['#7a5a6a', '#715364'], ra: '#ffe27a', d: ['bude', 'lampion'], g: '#9a6aae', boss: { n: 'Osito Gigante', e: '🧸' } },
  { n: 'Camino Estelar', s: '🪐', h: ['#000006', '#08082a', '#2a1a5a'], b: ['#24244a', '#1f1f42'], st: ['#4a4a7a', '#434372'], ra: '#c0a0ff', d: ['planet', 'kristall'], g: '#6a96aa', boss: { n: 'Monstruo Lunar', e: '🌝' } },
  { n: 'Cueva de Cristal', s: '💎', h: ['#020814', '#0a2a4a', '#1a5a7a'], b: ['#1a3a4a', '#173544'], st: ['#2a4a5a', '#264454'], ra: '#7af0ff', d: ['kristall', 'fels'], g: '#5a9ab0', boss: { n: 'Calamar de Cristal', e: '🐙' } }
];
/* Level-Arten: jedes Level hat seinen eigenen Aufbau – zwei gleiche hintereinander gibt es nicht */
var ARTEN = [
  { id: 'normal', s: '🎆', n: 'Carrera de Fuegos', t: 'Una carrera colorida con un poco de todo.' },
  { id: 'befreien', s: '🔓', n: 'Carrera de Rescate', t: 'Abre las jaulas a tiros: ¡los tiradores atrapados se unen a ti!' },
  { id: 'tore', s: '🚪', n: 'Locura de Puertas', t: '¡Puerta tras puerta! Haz enorme tu equipo: al final espera una horda gigante.' },
  { id: 'fass', s: '🛢️', n: 'Avenida de Barriles', t: 'Dispara a los barriles cuando haya Gruñones al lado, ¡pero no choques con ellos!' },
  { id: 'walzen', s: '🪵', n: 'Camino de Rodillos', t: 'Rodillos enormes ruedan hacia ti: ¡esquívalos o destrúyelos!' },
  { id: 'festung', s: '🏰', n: 'Fortaleza Gruñona', t: 'Los Gruñones se esconden tras muros: ¡derríbalos a tiros!' },
  { id: 'nacht', s: '🌙', n: 'Carrera Nocturna', t: 'Está oscuro: solo tus fuegos artificiales dan luz.' },
  { id: 'flitz', s: '💨', n: '¡Alerta Bólidos!', t: 'Bólidos veloces corren hacia ti: ¡mucho ojo!' },
  { id: 'kanonen', s: '💥', n: 'Carrera de Cañones', t: 'Empiezas con un cañón… ¡y te esperan hordas enormes!' },
  { id: 'riesen', s: '🦣', n: 'Horda Gigante', t: 'Retumbones y Colosos: cuanto más fuego, mejor.' },
  { id: 'hinterhalt', s: '🌿', n: 'Emboscada', t: '¡Los Gruñones saltan de los arbustos por los lados!' },
  { id: 'glueck', s: '🍀', n: 'Carrera de la Suerte', t: 'Solo puertas buenas y cajas a montones: ¡aprovéchalo todo!' },
  { id: 'zwilling', s: '👯', n: 'Jefe Doble', t: 'Al final te esperan dos jefes.' }
];
var ART = {}; ARTEN.forEach(function (a) { ART[a.id] = a; });
var ART_START = ['normal', 'befreien', 'tore', 'fass', 'walzen', 'festung', 'nacht', 'flitz', 'kanonen', 'riesen', 'hinterhalt', 'glueck'];   /* die ersten 12 Level zeigen jede Art einmal */
var ART_POOL = ['befreien', 'tore', 'fass', 'walzen', 'festung', 'nacht', 'flitz', 'kanonen', 'riesen', 'hinterhalt', 'glueck', 'zwilling', 'normal'];
function artReihe(b) {   /* Block b: alle Arten in gemischter Reihenfolge */
  var r = rng(b * 7717 + 5), a = ART_POOL.slice();
  for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), c = a[i]; a[i] = a[j]; a[j] = c; }
  return a;
}
function artVon(n) {
  if (n <= ART_START.length) return ART_START[n - 1];
  var L = ART_POOL.length, k = n - ART_START.length - 1, b = Math.floor(k / L), i = k % L, a = artReihe(b), vor;
  if (i === 0) vor = b ? artReihe(b - 1)[L - 1] : ART_START[ART_START.length - 1];   /* nie zweimal dieselbe Art hintereinander */
  else if (i === 1) { var a0 = a[0], vb = b ? artReihe(b - 1)[L - 1] : ART_START[ART_START.length - 1]; if (a0 === vb) { a[0] = a[1]; a[1] = a0; } }
  if (i === 0 && a[0] === vor) return a[1];
  var x = a[i];
  if (x === 'zwilling' && n % 10 === 0) x = 'riesen';   /* beim großen Endgegner kein Doppel-Boss */
  return x;
}
function weltNr(n) { return (Math.ceil(n / 5) - 1) % WELTEN.length; }   /* alle 5 Level eine neue Welt */

/* ================= Gegner und Fähigkeiten ================= */
var TYP = {
  g: { n: 'Gruñón', hp: 5, r: 0.085, kill: 1, xp: 1, spd: 0, gr: 1 },
  f: { n: 'Bólido', hp: 3, r: 0.075, kill: 1, xp: 1, spd: 2.2, gr: 0.85 },
  b: { n: 'Retumbón', hp: 30, r: 0.15, kill: 3, xp: 5, spd: -0.5, gr: 1.75 },
  k: { n: 'Coloso', hp: 120, r: 0.23, kill: 6, xp: 18, spd: -0.9, gr: 2.6 },
  m: { n: 'Gigante', hp: 500, r: 0.34, kill: 15, xp: 60, spd: -1.1, gr: 3.6 }
};
var FAEHIG = [
  { r: 1, s: '🎆', n: 'Equipo de Tiradores', t: 'Tus tiradores disparan solos, con estelas de colores.' },
  { r: 2, s: '🎇', n: 'Doble Petardo', t: 'Disparos dobles más a menudo: 20 % más disparos.' },
  { r: 4, s: '💥', n: 'Petardazo', t: 'Cada impacto también alcanza a los Gruñones de al lado.' },
  { r: 6, s: '🛡️', n: 'Escudo', t: 'Los primeros 10 golpes de cada ronda rebotan.' },
  { r: 8, s: '🌠', n: 'Lluvia de Estrellas', t: 'Cada 14 segundos llueven estrellas sobre todos los Gruñones.' },
  { r: 10, s: '➕', n: 'Refuerzos', t: 'Cada 8 segundos se une un tirador más.' },
  { r: 12, s: '🎯', n: 'Disparo Perforante', t: 'Cada disparo atraviesa al primer Gruñón.' },
  { r: 15, s: '🍀', n: 'Puertas de la Suerte', t: 'Las puertas azules dan más y las rojas quitan menos.' },
  { r: 18, s: '🚀', n: 'Megacohete', t: 'Cada 7 segundos, un cohete gigante vuela hacia el más fuerte.' },
  { r: 22, s: '🌈', n: 'Estela Arcoíris', t: '10 % más potencia de fuego, y cada disparo brilla con todos los colores.' },
  { r: 25, s: '👑', n: 'Brigada Dorada', t: 'Cascos dorados y 5 tiradores más al empezar.' },
  { r: 30, s: '🏅', n: 'Maestro Pirotécnico', t: 'Los refuerzos llegan de dos en dos, 15 % más potencia de fuego.' },
  { r: 40, s: '🎖️', n: 'Orden de las Chispas', t: 'A partir de ahora, un 10 % más de potencia de fuego cada 10 rangos.' }
];
/* Waffen: Sie stehen als echte Waffe auf der Straße – abschießen, dann hat die Truppe sie (eine Stufe höher).
   m = mehr Feuerkraft, fair = wie viel stärker die Waffe gegen Horden wirklich ist (für die Fairness-Rechnung).
   kugel = Gewehrkugel mit Leuchtspur (kommt vorn aus dem Lauf), farben = Farbe der Leuchtspur. Die Bilder sind in Blender gebaut. */
var WAFFEN = [
  { id: 'pistole', r: 1, s: '🔫', n: 'Pistola', t: 'Disparos rápidos con estela amarilla al Gruñón más cercano.', m: 1, fair: 1, tempo: 2.3, kugel: 1, farben: ['#ffe27a', '#ffd23f'] },
  { id: 'schrot', r: 1, s: '💥', n: 'Escopeta', t: 'Una ráfaga de perdigones: también alcanza a los Gruñones de al lado.', m: 1.08, fair: 1.2, spritz: 0.09, spritzF: 0.45, tempo: 2.1, kugel: 1, farben: ['#ffb040', '#ff8a2a'] },
  { id: 'mp', r: 1, s: '🔫', n: 'Metralleta', k: 'Metralleta', t: 'Ráfaga: tres disparos a la vez en abanico; alcanza hordas anchas.', m: 1.16, fair: 1.32, anz: 3, tempo: 2.4, kugel: 1, farben: ['#6ad8ff', '#bff0ff'] },
  { id: 'gewehr', r: 3, s: '🎯', n: 'Fusil de asalto', t: 'Disparos potentes con estela verde: atraviesan a dos Gruñones.', m: 1.24, fair: 1.46, durch: 2, anzF: 0.8, tempo: 2.7, kugel: 1, farben: ['#7dff6a', '#c8ff5a'] },
  { id: 'mg', r: 7, s: '🔥', n: 'Ametralladora', k: 'Ametralladora', t: 'Fuego continuo con estela roja: cada disparo alcanza hasta tres Gruñones.', m: 1.32, fair: 1.62, durch: 2, anzF: 1.7, tempo: 2.8, kugel: 1, farben: ['#ff4a3a', '#ff8a5a'] },
  { id: 'granate', r: 11, s: '💣', n: 'Lanzagranadas', t: 'Las granadas vuelan en arco y estallan en medio de la horda: barren grupos enteros.', m: 1.4, fair: 1.8, anzF: 0.4, spritz: 0.16, spritzF: 0.6, bogen: 2, farben: ['#ffd23f'] },
  { id: 'minigun', r: 15, s: '🌀', n: 'Minigun', t: 'Seis cañones giratorios reparten disparos por toda la horda.', m: 1.5, fair: 1.95, anz: 3, streu: 1, anzF: 1.3, tempo: 2.9, kugel: 1, farben: ['#ffb040', '#ffe27a', '#ffffff'] },
  { id: 'salve', r: 19, s: '🎆', n: 'Salva de Cohetes', t: 'Seis cohetes de colores a la vez en un abanico amplio: fuertes contra hordas densas y cercanas.', m: 1.6, fair: 2.1, anz: 6, reich: 0.6, spritz: 0.05, spritzF: 0.4, bunt: 1 },
  { id: 'flammen', r: 24, s: '🔥', n: 'Lanzallamas', t: 'Una ola de fuego recorre la calle y atraviesa a cinco Gruñones.', m: 1.7, fair: 2.25, durch: 5, rollen: 1, tempo: 0.8, anzF: 0.8, farben: ['#ff9a30', '#ffcf50'] },
  { id: 'bazooka', r: 30, s: '🚀', n: 'Bazuca', t: 'Cohetes pesados con estela de humo: rápidos, potentes y con un gran estruendo. Buenos contra jefes.', m: 1.8, fair: 2.4, tempo: 1.9, anzF: 0.5, durch: 1, farben: ['#ff6a3a'] },
  { id: 'moerser', r: 37, s: '💣', n: 'Mortero', t: 'Los proyectiles suben alto al cielo y caen con un estruendo en medio de la horda.', m: 1.9, fair: 2.6, anzF: 0.32, spritz: 0.3, spritzF: 0.7, bogen: 3, farben: ['#ffe27a'] }
];
var KUGEL_H = 0.12, KUGEL_DX = 0.048;   /* da sitzt die Mündung des Gewehrs: rechts neben dem Schützen in Hüfthöhe (aus dem Blender-Modell) */
function waffenMax(rang) { var k = 0; for (var i = 0; i < WAFFEN.length; i++) if (WAFFEN[i].r <= rang) k = i; return k; }
function grundWaffe(rang) { return Math.max(0, waffenMax(rang) - 5); }   /* damit startet jedes Level – sie wird mit dem Rang besser, 5 goldene Kisten führen ganz nach oben */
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
var BAL = { endlosM: 52, fairExp: 0.85, steigG: 1.085, lin: 0.008, bossLin: 0.035, horde: 1.4, boss: 340, plusA: 3, plusB: 1.2, mal: 12, zweiGut: 0.35, lad: 4, fass: 150, waffeM: 230, waffeFair: 1,
  kanF: 0.12, kanD: 60, kanT: 2.4, kanMax: 4, kanM: 300,
  walzeHp: 26, walzeV: 2.4, walzeK: 0.12, mauer: 0.38 };   /* Walzen: Härte, Tempo, Anteil der Truppe beim Zusammenstoß; Mauer: Härte im Verhältnis zu einer Horde */   /* Kanonen: Stärke-Anteil, Schaden je Schuss, Sekunden bis zum nächsten Schuss, höchstens 4, im Endlos-Lauf alle 300 m */   /* Stellschrauben (per Rechen-Spieler abgestimmt) */
function bossHp(n, gross) { return BAL.boss * staerke(n) * (1 + BAL.bossLin * Math.min(n, 100)) * (gross ? 1.6 : 1); }

/* ================= Level bauen (jedes Level ist immer gleich, Level 1 bis unendlich) ================= */
function levelInfo(n) {
  var w = weltNr(n), art = ART[artVon(n)];
  return { n: n, w: w, welt: WELTEN[w], runde: Math.floor((n - 1) / (5 * WELTEN.length)) + 1, mod: art, art: art.id, gross: n % 10 === 0, nacht: art.id === 'nacht' };
}
function welterName(info) { return info.welt.s + ' ' + info.welt.n + (info.runde > 1 ? ' ★' + info.runde : ''); }
function hordeBudget(e, menge) { return (10 + 5 * Math.sqrt(e)) * menge * TYP.g.hp * BAL.horde * clamp(0.6 + 0.08 * e, 0.6, 1); }
function horde(r, e, at, menge, mod) {
  /* jede Horde bekommt eine feste „Stärke“ – egal ob viele kleine oder ein paar große Grummel */
  var budget = hordeBudget(e, menge);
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
  liste.forEach(function (g) { g.dz = r() * (1.6 + Math.sqrt(liste.length) * 0.5); });   /* dicht beieinander – eine richtige Horde */
  return { art: 'horde', at: at, liste: liste };
}
function plusWert(e, f, glueck) { return Math.max(1, Math.round((BAL.plusA + BAL.plusB * Math.sqrt(e)) * f * (glueck ? 1.3 : 1))); }
function torPaar(r, e, at, gutStart, glueck, art) {
  function gut() {
    var a = waehle(r, { plus: 58, mal: BAL.mal, feuer: 15, tempo: 15, wuerfel: e >= 4 ? (art === 'glueck' ? 20 : 8) : 0, kanone: e >= 3 && !BAL.ohneKan ? 5 : 0 });
    if (a === 'plus') return { a: 'plus', v: plusWert(e, 0.7 + r() * 0.8, glueck) };
    if (a === 'wuerfel') return { a: 'wuerfel', v: plusWert(e, 0.8 + r() * 1.1, glueck) };   /* Überraschung – aber immer etwas Gutes */
    if (a === 'kanone') return { a: 'kanone', v: 1 };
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
  else if (r() < (art === 'glueck' ? 1 : BAL.zweiGut)) { a = gut(); b = gut(); }
  else { a = gut(); b = schlecht(); }
  if (r() < 0.5) { var c = a; a = b; b = c; }
  var rb = rng(Math.floor(at * 7919 + e * 131)), x = rb(), beweg = 'still';   /* manche Tore bewegen sich – eigener Zufall, damit der Rest des Levels gleich bleibt */
  if (!gutStart && e >= 5 && x < 0.2) beweg = 'pendel'; else if (!gutStart && e >= 8 && x < 0.36) beweg = 'tausch';
  return { art: 'tore', at: at, l: a, r: b, beweg: beweg, ph: rb() * 6.28 };
}
function kanonenKiste(r, e, at) { return { art: 'kiste', at: at, x: (r() * 2 - 1) * 0.45, inhalt: 'kanone', wert: plusWert(e, 1, false) }; }   /* eiserne Kiste: +1 Kanone (bei 4 Kanonen gibt es Schützen) */
function kiste(r, e, at, glueck) { return { art: 'kiste', at: at, x: (r() * 2 - 1) * 0.7, inhalt: r() < 0.72 ? 'truppe' : 'funken', wert: plusWert(e, 0.9 + r() * 0.5, glueck) }; }
function kaefig(r, e, at, glueck) { return { art: 'kiste', at: at, x: (r() * 2 - 1) * 0.55, inhalt: 'truppe', kaefig: true, wert: plusWert(e, 1.4 + r() * 0.6, glueck) }; }   /* Käfig mit gefangenen Schützen */
function waffenKiste(r, e, at) { return { art: 'kiste', at: at, x: (r() * 2 - 1) * 0.35, inhalt: 'waffe', wert: plusWert(e, 1, false) }; }   /* ist die Waffe schon ganz oben, gibt es stattdessen Schützen */
function hordeVon(r, e, at, menge, mod) {   /* Horde – im Hinterhalt-Level springen viele von der Seite herein, im Kanonen-Lauf sind sie riesig */
  var h = horde(r, e, at, menge * (mod === 'kanonen' ? 1.2 : 1), mod);
  if (mod === 'hinterhalt' && r() < 0.7) h.seite = r() < 0.5 ? -1 : 1;
  return h;
}
function abschnitt(r, e, at, mod, plan, gew, glueck, zwang) {
  var art = zwang || waehle(r, gew), j, k;
  if (art === 'horde') { plan.push(hordeVon(r, e, at, 0.8 + r() * 0.5, mod)); return at + 15 + r() * 6; }
  if (art === 'tore') { plan.push(torPaar(r, e, at, false, glueck, mod)); return at + 12; }
  if (art === 'torallee') { for (j = 0; j < 3; j++) plan.push(torPaar(r, e, at + j * 7, false, glueck, mod)); return at + 25; }   /* drei Tore kurz hintereinander */
  if (art === 'fass') {
    k = 2 + Math.floor(r() * 3);
    for (j = 0; j < k; j++) plan.push({ art: 'fass', at: at + j * 2.2, x: (r() * 2 - 1) * 0.75 });
    plan.push(hordeVon(r, e, at + 5, 0.7, mod)); return at + 18;
  }
  if (art === 'kiste') { plan.push(kiste(r, e, at, glueck)); if (r() < 0.5) plan.push(kiste(r, e, at + 3, glueck)); return at + 9; }
  if (art === 'kaefig') { plan.push(hordeVon(r, e, at, 0.55, mod)); plan.push(kaefig(r, e, at + 5, glueck)); return at + 15; }   /* Wächter vorn, dahinter der Käfig */
  if (art === 'walze') {   /* Walzen rollen auf verschiedenen Spuren heran */
    var spuren = [-0.55, 0, 0.55], sp0 = Math.floor(r() * 3); k = e < 8 ? 2 : 3;
    for (j = 0; j < k; j++) plan.push({ art: 'walze', at: at + j * 5, x: spuren[(sp0 + j * (r() < 0.5 ? 1 : 2)) % 3] + (r() - 0.5) * 0.1 });
    if (r() < 0.6) plan.push(hordeVon(r, e, at + k * 5 + 4, 0.5, mod));
    return at + k * 5 + 12;
  }
  if (art === 'mauer') { plan.push({ art: 'mauer', at: at }); plan.push(hordeVon(r, e, at + 0.8, 0.9, mod)); return at + 20; }   /* Mauer, dahinter die Horde */
  plan.push(hordeVon(r, e, at, 0.6, mod)); plan.push({ art: 'fass', at: at + 1.5, x: (r() * 2 - 1) * 0.7 }); plan.push(torPaar(r, e, at + 11, false, glueck, mod));
  return at + 22;
}
function gewichte(mod, e) {
  e = e || 1;
  var g = { horde: 40, tore: 22, fass: 12, kiste: 10, mix: 16, kaefig: e >= 3 ? 4 : 0, walze: e >= 6 ? 4 : 0, mauer: e >= 8 ? 3 : 0, torallee: e >= 4 ? 3 : 0 };   /* auch normale Level haben mal eine Walze oder Mauer */
  if (mod === 'befreien') { g.kaefig = 34; g.kiste = 6; }
  else if (mod === 'tore') { g.tore = 40; g.torallee = 18; g.horde = 24; g.mix = 8; }
  else if (mod === 'fass') g.fass = 34;
  else if (mod === 'walzen') { g.walze = 34; g.horde = 28; g.fass = 4; }
  else if (mod === 'festung') { g.mauer = 30; g.horde = 26; g.walze = 0; }
  else if (mod === 'kanonen') { g.horde = 52; g.mix = 10; }
  else if (mod === 'glueck') { g.kiste = 30; g.tore = 30; g.kaefig = 8; g.fass = 6; }
  return g;
}
function levelPlan(n, glueck) {
  var info = levelInfo(n), r = rng(n * 7919 + 17), plan = [], at = 12, mod = info.art, gew = gewichte(mod, n);
  if (n <= 3) { gew.fass = n === 1 ? 0 : 6; gew.mix = n === 1 ? 0 : 8; gew.kiste = 16; gew.tore = 28; }   /* zum Reinkommen: erst mal ohne Fass-Wände */
  var teile = 13 + Math.min(10, Math.floor(n / 5)), rw = rng(n * 4211 + 3), wk = waffenKisten(n), wStellen = {}, kk = BAL.ohneKan || n < 2 ? 0 : mod === 'kanonen' ? 3 : n < 10 ? 1 : 2, kStellen = {};
  for (var k = 1; k <= wk; k++) wStellen[Math.max(0, Math.round(k * teile / (wk + 1)) - 1)] = true;   /* goldene Waffen-Kisten, gleichmäßig verteilt */
  for (k = 1; k <= kk; k++) kStellen[Math.max(0, Math.round((k - 0.5) * teile / kk))] = true;   /* eiserne Kanonen-Kisten */
  plan.push(torPaar(r, n, at, true, glueck, mod)); at += 14;
  for (var i = 0, ohne = 0; i < teile; i++) {
    var vorher = plan.length;
    at = abschnitt(r, n, at, mod, plan, gew, glueck, ohne >= 2 ? 'tore' : null);   /* spätestens jeder 3. Abschnitt hat Tore */
    ohne = plan.slice(vorher).some(function (p) { return p.art === 'tore'; }) ? 0 : ohne + 1;
    if (n >= 12 && i === Math.floor(teile / 2) && r() < 0.5) { plan.push({ art: 'riese', at: at, x: (r() * 2 - 1) * 0.4 }); at += 10; }
    if (wStellen[i]) { plan.push(waffenKiste(rw, n, at)); at += 5; }
    if (kStellen[i]) { plan.push(kanonenKiste(rw, n, at)); at += 5; }
  }
  if (mod === 'tore') { plan.push(horde(r, n, at + 2, 2.4, mod)); at += 24; }   /* Tor-Rausch: zum Schluss die Riesen-Horde */
  var boss = { art: 'boss', at: at + 6, zwei: mod === 'zwilling' };
  plan.push(boss);
  fairMachen(plan, n, mod === 'kanonen' && !BAL.ohneKan ? 1 : 0);
  return { info: info, plan: plan, laenge: at + 6 };
}
/* Fairness: Wie stark wäre die Truppe, wenn man immer das bessere Tor nimmt? Danach richten sich Horden und Endgegner –
   so wird kein Level durch Pech mit den Toren zur Wand und keins durch Glück zum Spaziergang. */
function kraftNach(n, t) {
  var n2 = n, m = 1;
  if (t.a === 'plus' || t.a === 'minus' || t.a === 'wuerfel') n2 = n + t.v; else if (t.a === 'mal') n2 = n * t.v; else if (t.a === 'teil') n2 = Math.ceil(n / 2); else if (t.a === 'kanone') return { n: n, m: 1, kan: true }; else m = 1 + t.v / 100;
  return { n: Math.max(1, Math.min(999, n2)), m: m };
}
function kraftErwartet(n) { return 1.06 * (3.2 + 0.5 * Math.log(1 + n / 20) / Math.LN2); }   /* typische Stärke bei bester Tor-Wahl (ausgemessen über Level 1–400) */
function fairMachen(plan, n, kan0) {
  var reihe = plan.slice().sort(function (a, b) { return a.at - b.at; }), nI = werte(n).start, mI = 1, wI = grundWaffe(n), wMax = waffenMax(n), kI = kan0 || 0;
  var mW = (1 + BAL.waffeFair * (WAFFEN[wI].fair - 1)) * Math.pow(1 + BAL.kanF, kI);   /* Waffe und Kanonen zählen extra – so greift die Obergrenze unten nur bei den Toren */
  function kanone() { if (kI < BAL.kanMax) { kI++; mW *= 1 + BAL.kanF; return true; } return false; }
  reihe.forEach(function (p) {
    if (p.art === 'kiste' && p.inhalt === 'waffe') {   /* fast jeder holt sich die goldene Kiste */
      if (wI < wMax) { mW *= 1 + BAL.waffeFair * (WAFFEN[wI + 1].fair / WAFFEN[wI].fair - 1); wI++; } else nI = Math.min(999, nI + p.wert);
      return;
    }
    if (p.art === 'kiste' && p.inhalt === 'kanone') { if (!kanone()) nI = Math.min(999, nI + p.wert); return; }
    if (p.art === 'tore') {
      /* gerechnet wird mit einem Spieler, der meistens (nicht immer) das bessere Tor nimmt */
      var a = kraftNach(nI, p.l), b = kraftNach(nI, p.r), wa = truppFaktor(a.n) * mI * a.m * (a.kan ? 1 + BAL.kanF : 1) + a.n / 60, wb = truppFaktor(b.n) * mI * b.m * (b.kan ? 1 + BAL.kanF : 1) + b.n / 60, c = wa >= wb ? a : b, d = c === a ? b : a;
      nI = Math.max(1, Math.round(0.75 * c.n + 0.25 * d.n)); mI *= 0.75 * c.m + 0.25 * d.m;
      if (c.kan) kanone();
    } else if (p.art === 'kiste' && p.inhalt === 'truppe') nI = Math.min(999, nI + Math.round(p.wert * (p.kaefig ? 0.6 : 1)));   /* Käfige holt nicht jeder */
    else if (p.art === 'horde' || p.art === 'riese' || p.art === 'boss' || p.art === 'mauer' || p.art === 'walze') { p.kraft = truppFaktor(nI) * mI * mW; p.hpM = clamp(Math.pow(truppFaktor(nI) * mI / ((p.art === 'boss' ? 1.75 : 1) * kraftErwartet(n)), BAL.fairExp), 0.6, 1.5) * Math.pow(mW, BAL.fairExp); }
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
var LEER = { boom: function () {}, ton: function () {}, toast: function () {}, aua: function () {}, treffer: function () {}, blitz: function () {}, mehr: function () {}, prall: function () {}, tot: function () {}, kanone: function () {}, einschlag: function () {}, scherben: function () {}, mauer: function () {}, walze: function () {} };
var ANLAUF_MAX = 5;
function neuerLauf(modus, n, rang, tf, zufall, anlauf) {
  var w = werte(rang);
  anlauf = Math.min(ANLAUF_MAX, anlauf || 0);
  if (anlauf) { w.dmg *= 1 + 0.12 * anlauf; w.start += 2 * anlauf; }   /* Anlauf-Bonus: nach jedem verlorenen Versuch etwas stärker */
  var G = { modus: modus, n: n, rang: rang, w: w, tf: tf || 1, t: 0, dist: 0, v: 0, vSoll: 6.2, rand: zufall || Math.random,
    tr: { n: w.start, x: 0, tx: 0, schild: w.schild, max: w.start }, gegner: [], tore: [], dinge: [], raketen: [], boss: [], fx: [],
    anlauf: anlauf, phase: 'lauf', ende: 0, xp: 0, kills: 0, emit: 0, feuerM: 1, tempoM: 1, funken: 0, sternT: 14, verstT: 8, megaT: 7, biss: 0,
    arena: false, bossDa: false, bosseTot: 0, cb: LEER, verlust: 0, toreGut: 0, ws: grundWaffe(rang), wsMax: waffenMax(rang), waffeAt: 60, kan: 0, kanT: [], kanW: [], kanAt: 150 };
  if (modus === 'level') {
    var L = levelPlan(n, w.glueck);
    G.info = L.info; G.plan = L.plan; G.laenge = L.laenge; G.pi = 0; G.xpF = 0.75 * lvXp(n) / planXp(L.plan); G.e = n;
    if (L.info.art === 'kanonen' && !BAL.ohneKan) { G.kan = 1; G.kanT = [2]; }   /* Kanonen-Lauf: eine Kanone ist von Anfang an dabei */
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
    if (G.next >= G.kanAt && !BAL.ohneKan) { G.plan.push(kanonenKiste(r, e, G.next)); G.next += 5; G.kanAt += BAL.kanM; continue; }
    var vorher = G.plan.length;
    G.next = abschnitt(r, e, G.next, null, G.plan, gewichte(null, e), G.w.glueck, (G.ohneTor || 0) >= 2 ? 'tore' : null);
    G.ohneTor = G.plan.slice(vorher).some(function (p) { return p.art === 'tore'; }) ? 0 : (G.ohneTor || 0) + 1;
  }
}
function spawnen(G) {
  if (G.modus === 'endlos') endlosNachschub(G);
  while (G.pi < G.plan.length && G.plan[G.pi].at - G.dist < SICHT) {
    if (G.plan[G.pi].art === 'boss' && (G.tore.some(function (g) { return !g.done; }) || G.dinge.some(function (d) { return !d.weg && d.z > -0.4; }))) break;   /* der Endgegner kommt erst, wenn die Straße frei ist */
    var p = G.plan[G.pi++], z = p.at - G.dist, e = G.modus === 'level' ? G.n : G.e0 + p.at / BAL.endlosM, s = staerke(e) * (p.hpM || 1), i;
    if (G.modus === 'endlos') s *= Math.pow(WAFFEN[G.ws].fair * Math.pow(1 + BAL.kanF, G.kan), BAL.fairExp);   /* im Endlos-Lauf wachsen die Grummel mit deiner Waffe und deinen Kanonen mit */
    if (p.art === 'horde') {
      var gid = G.gid = (G.gid || 0) + 1;   /* jede Horde ist eine Gruppe – über ihr steht, wie viele noch übrig sind */
      for (i = 0; i < p.liste.length; i++) {
        var g = p.liste[i], ty = TYP[g.t], ne = { t: g.t, x: g.x, z: z + g.dz, hp: ty.hp * s, max: ty.hp * s, ph: G.rand() * 6.28, blink: 0, grp: gid };
        if (p.seite) { ne.zx = g.x; ne.x = p.seite * (1.28 + G.rand() * 0.3); ne.lauer = true; }   /* Hinterhalt: sie warten neben der Straße */
        G.gegner.push(ne);
      }
    } else if (p.art === 'walze') G.dinge.push({ art: 'walze', x: p.x, z: z, hp: BAL.walzeHp * s, max: BAL.walzeHp * s, s: s });
    else if (p.art === 'mauer') { var mhp = BAL.mauer * hordeBudget(e, 1) * s; G.dinge.push({ art: 'mauer', x: 0, z: z, hp: mhp, max: mhp, s: s, ph: G.rand() * 100 }); }
    else if (p.art === 'riese') G.gegner.push({ t: 'm', x: p.x, z: z, hp: TYP.m.hp * s, max: TYP.m.hp * s, ph: 0, blink: 0, krone: true });
    else if (p.art === 'tore') {
      var lad = BAL.lad * s;
      G.tore.push({ z: z, l: { a: p.l.a, v: p.l.v, lad: 0, schritt: lad, start: p.l.v }, r: { a: p.r.a, v: p.r.v, lad: 0, schritt: lad, start: p.r.v }, done: false, puls: 0, beweg: p.beweg || 'still', ph: p.ph || 0, mx: 0, tT: 0, flip: 0 });
    } else if (p.art === 'fass') G.dinge.push({ art: 'fass', x: p.x, z: z, hp: 8 * s, max: 8 * s, s: s });
    else if (p.art === 'kiste') { var khp = (p.inhalt === 'waffe' || p.inhalt === 'kanone' ? 14 : p.kaefig ? 26 : 20) * s; G.dinge.push({ art: 'kiste', x: p.x, z: z, hp: khp, max: khp, inhalt: p.inhalt, wert: p.wert, kaefig: !!p.kaefig }); }
    else if (p.art === 'boss') {
      var info = G.info, hp = bossHp(G.n, info.gross) * (p.hpM || 1), zz = clamp(z, 24, 30);
      if (p.zwei) {
        G.boss.push({ x0: -0.42, x: -0.42, z: zz, hp: hp * 0.6, max: hp * 0.6, r: 0.34, zt: 2.4, w: info.w, gross: false, blink: 0 });
        G.boss.push({ x0: 0.42, x: 0.42, z: zz + 1.5, hp: hp * 0.6, max: hp * 0.6, r: 0.34, zt: 3.6, w: (info.w + 3) % WELTEN.length, gross: false, blink: 0 });
      } else G.boss.push({ x0: 0, x: 0, z: zz, hp: hp, max: hp, r: info.gross ? 0.55 : 0.45, zt: 2.6, w: info.w, gross: info.gross, blink: 0 });
      G.arena = true; G.bossDa = true; G.cb.toast(info.gross ? '👑 ¡Atención: el gran jefe!' : '⚠️ ¡Atención: jefe!'); G.cb.ton('boss');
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
  G.cb.ton(e.t === 'g' || e.t === 'f' ? 'knall' : 'bumm'); G.cb.tot(e);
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
  G.dinge.forEach(function (m) { if (!m.weg && (m.art === 'mauer' || m.art === 'walze') && Math.abs(m.z - d.z) < 1.5 && (m.art === 'mauer' || Math.abs(m.x - d.x) < 0.6)) { m.hp -= dmg * 0.5; if (m.hp <= 0) dingKaputt(G, m); } });   /* Fass sprengt auch Mauern */
  G.cb.boom(d.x, d.z, 0.3, '#ffb03a', 46, 3.2, 'fass'); G.cb.boom(d.x, d.z, 0.5, '#ffffff', 18, 2.2, 'funken'); G.cb.ton('fass');
}
function dingKaputt(G, d) {   /* ein Ding hat keine Kraft mehr: Fass explodiert, Kiste geht auf, Mauer stürzt ein, Walze zerbricht */
  if (d.weg) return;
  if (d.art === 'fass') explodiere(G, d);
  else if (d.art === 'mauer') { d.weg = true; G.xp += 2 * G.xpF; G.cb.mauer(d, false); G.cb.ton('mauer'); }
  else if (d.art === 'walze') { d.weg = true; G.xp += 1 * G.xpF; G.cb.walze(d, false); G.cb.ton('walze'); }
  else oeffne(G, d);
}
function oeffne(G, d) {
  d.weg = true;
  if (d.inhalt === 'waffe' && G.ws < G.wsMax) {
    G.ws++; var wf = WAFFEN[G.ws]; G.waffeFx = 1.2;
    G.cb.toast('⬆ ¡Nueva arma: ' + wf.s + ' ' + wf.n + '!'); G.cb.ton('waffe'); G.cb.boom(G.tr.x, 0.3, 0.35, '#ffd23f', 34, 2.2, 'waffe');
  }
  else if (d.inhalt === 'kanone' && kanoneDazu(G)) { /* neue Kanone rollt an */ }
  else if (d.inhalt === 'truppe' || d.inhalt === 'waffe' || d.inhalt === 'kanone') { G.tr.n = Math.min(999, G.tr.n + d.wert); if (G.tr.n > G.tr.max) G.tr.max = G.tr.n; G.cb.toast(d.kaefig ? '🔓 ' + d.wert + ' tiradores liberados' : '📦 +' + d.wert + ' tiradores'); if (d.kaefig) G.cb.ton('befreit'); }
  else { G.funken = 6; G.cb.toast('🎆 Lluvia de chispas: ¡el doble de disparos!'); }
  G.cb.boom(d.x, d.z, 0.3, '#ffd23f', 30, 2, 'kiste'); G.cb.ton('kiste');
}
function kanoneDazu(G) {   /* eine echte Kanone mit Rädern kommt zur Truppe (höchstens 4) */
  if (G.kan >= BAL.kanMax) return false;
  G.kan++; G.kanT.push(1.2); G.cb.toast('💥 ¡Nuevo cañón!'); G.cb.ton('kanoneNeu');
  return true;
}
function kanonePos(G, i) {   /* links und rechts neben der Truppe, die dritte und vierte etwas weiter hinten */
  var R = truppRadius(G.tr.n), seite = i % 2 ? 1 : -1, reihe = i >> 1;
  return { x: G.tr.x + seite * (R + 0.17 + reihe * 0.06), z: reihe ? -0.32 : 0.06 };
}
function kanoneZiel(G) {   /* dahin, wo die Grummel am dichtesten stehen – sonst auf den Endgegner */
  var best = null, bs = 0, i, j, e, o, lim = Math.min(G.w.range, 21);
  for (i = 0; i < G.gegner.length; i++) {
    e = G.gegner[i]; if (e.tot || e.lauer || e.z < 3 || e.z > lim) continue;
    var s = 0; for (j = 0; j < G.gegner.length; j++) { o = G.gegner[j]; if (o.tot) continue; var dx = o.x - e.x, dz = (o.z - e.z) * 0.5; if (dx * dx + dz * dz < 0.3) s += TYP[o.t].hp; }
    if (s > bs) { bs = s; best = e; }
  }
  if (best) return { x: best.x, z: best.z };
  for (i = 0; i < G.boss.length; i++) if (G.boss[i].hp > 0 && G.boss[i].z < lim + 6) return { x: G.boss[i].x, z: G.boss[i].z, boss: true };
  return null;
}
function kanoneSchuss(G, i) {
  var z = kanoneZiel(G); if (!z) return false;
  var p = kanonePos(G, i), tempo = 0.75, zeit = Math.max(0.7, (z.z - p.z) / (VZ * tempo + G.v + (z.boss ? 0 : E_TEMPO)));
  G.raketen.push({ x: p.x, z: p.z + 0.15, vx: (z.x - p.x) / zeit, dmg: BAL.kanD * G.w.dmg * G.feuerM, life: zeit + 0.05, l0: zeit + 0.05, zeit: zeit, tempo: tempo, w: 'kugel', bogen: 3,
    durch: 0, kr: false, mega: false, spritz: 0, spritzF: 0, kette: 0, farbe: '#2a2a30', h: 0.3, zielX: z.x, zielZ: p.z + 0.15 + VZ * tempo * zeit, kan: i, kx0: p.x });
  G.cb.kanone(i, p.x, p.z);
  return true;
}
function einschlag(G, k) {   /* die Kanonenkugel schlägt ein: alles im Umkreis bekommt den vollen Wumms */
  flaeche(G, k.x, k.z, 0.3, k.dmg);
  for (var i = 0; i < G.boss.length; i++) { var b = G.boss[i]; if (b.hp > 0 && Math.abs(b.x - k.x) < b.r + 0.35 && Math.abs(b.z - k.z) < 1.6) { b.hp -= k.dmg * 0.8; b.blink = 0.12; } }
  for (i = 0; i < G.dinge.length; i++) {
    var d = G.dinge[i]; if (d.weg) continue;
    if (d.art === 'fass' && Math.abs(d.x - k.x) < 0.5 && Math.abs(d.z - k.z) < 1) explodiere(G, d);
    else if ((d.art === 'mauer' || d.art === 'walze') && Math.abs(d.z - k.z) < 0.9 && (d.art === 'mauer' || Math.abs(d.x - k.x) < 0.5)) { d.hp -= k.dmg * 0.6; if (d.hp <= 0) dingKaputt(G, d); }
  }
  G.cb.einschlag(k.x, k.z);
}
function torWirkung(G, t, g) {
  var tr = G.tr, gut = true;
  if (t.a === 'plus' || t.a === 'minus' || t.a === 'wuerfel') { tr.n += t.v; gut = t.v > 0; }
  else if (t.a === 'kanone') { if (!kanoneDazu(G)) tr.n += 5; }
  else if (t.a === 'mal') tr.n *= t.v;
  else if (t.a === 'teil') { tr.n = Math.ceil(tr.n / t.v); gut = false; }
  else if (t.a === 'feuer') G.feuerM = Math.min(3, G.feuerM * (1 + t.v / 100));
  else if (t.a === 'tempo') G.tempoM = Math.min(2, G.tempoM * (1 + t.v / 100));
  tr.n = Math.max(1, Math.min(999, Math.round(tr.n)));
  if (tr.n > tr.max) tr.max = tr.n;
  if (gut) G.toreGut++;
  G.cb.ton(gut ? 'tor' : 'torweh'); G.cb.boom(tr.x, 0.6, 0.5, gut ? '#4dc3ff' : '#ff4d4d', 24, 2, 'tor'); G.cb.mehr(t.a === 'wuerfel' ? '🎲 +' + t.v : torText(t), gut);
  if (g) G.cb.scherben(g, g.wahl, t);
}
function torText(t) {
  if (t.a === 'plus') return '+' + t.v;
  if (t.a === 'minus') return '−' + (-t.v);
  if (t.a === 'mal') return '×' + t.v;
  if (t.a === 'teil') return '÷' + t.v;
  if (t.a === 'feuer') return '🔥+' + t.v + '%';
  if (t.a === 'wuerfel') return '🎲 ?';
  if (t.a === 'kanone') return '+1 cañón';
  return '⚡+' + t.v + '%';
}
function torGut(t) { return t.a === 'plus' || t.a === 'mal' || t.a === 'feuer' || t.a === 'tempo' || t.a === 'wuerfel' || t.a === 'kanone'; }
function ziel(G, sx) {   /* nächster Gegner vor dem Schützen (leichtes Zielen) */
  var best = null, bz = G.w.range;
  for (var i = 0; i < G.gegner.length; i++) { var e = G.gegner[i]; if (e.tot || e.lauer || e.z < 0.4 || e.z > bz) continue; if (Math.abs(e.x - sx) < 0.32 + TYP[e.t].r) { best = e; bz = e.z; } }
  for (var j = 0; j < G.boss.length; j++) { var b = G.boss[j]; if (b.hp > 0 && b.z < bz && Math.abs(b.x - sx) < b.r + 0.4) { best = b; bz = b.z; } }
  return best;
}
function rakete(G, dmg, i, m, mega) {   /* ein Schuss der aktuellen Waffe (Dreifach-Raketen: drei im Fächer) */
  var wf = mega ? WAFFEN[0] : WAFFEN[G.ws], n = wf.anz || 1, ok = false;
  for (var j = 0; j < n; j++) ok = einSchuss(G, dmg / n, i, m, mega, wf, n > 1 ? (j - (n - 1) / 2) * 0.3 : 0, j) || ok;
  return ok;
}
function einSchuss(G, dmg, i, m, mega, wf, off, j) {
  var tr = G.tr, k = (i % m) * 2, sx = tr.x + FORM[k] + off * 0.2 + (wf.kugel && !mega ? KUGEL_DX : 0), sz = FORM[k + 1], z = mega ? null : wf.streu ? zielZufall(G, sx) : ziel(G, sx + off), vx = off * 1.4, tempo = wf.tempo || 1, zeit = 0;
  if (mega) { var best = null; G.boss.forEach(function (b) { if (b.hp > 0) best = b; }); if (!best) G.gegner.forEach(function (e) { if (!e.tot && e.z > 0.5 && e.z < G.w.range && (!best || e.hp > best.hp)) best = e; }); if (!best) return false; z = best; }
  if (z) { zeit = Math.max(0.15, (z.z - sz) / (VZ * tempo + G.v + E_TEMPO)); vx = clamp((z.x - sx) / zeit, -2.2, 2.2); }
  var life = G.w.range / (VZ * tempo) * (mega ? 1.6 : wf.reich || 1), fa = wf.farben;
  G.raketen.push({ x: sx, z: sz + 0.1, vx: vx, dmg: dmg, life: life, l0: life, zeit: zeit || life * 0.7, tempo: tempo, w: mega ? 'rakete' : wf.id, bogen: mega ? 0 : wf.bogen || 0,
    durch: G.w.durch + (mega ? 0 : wf.durch || 0), kr: G.w.kracher, mega: !!mega, spritz: mega ? 0 : wf.spritz || 0, spritzF: wf.spritzF || 0, kette: mega ? 0 : wf.kette || 0,
    farbe: (G.w.bunt || wf.bunt) && !mega ? 'hsl(' + Math.floor(G.t * 120 + i * 37) % 360 + ',100%,62%)' : fa && !mega ? fa[Math.floor(G.rand() * fa.length)] : BUNT[Math.floor(G.rand() * 7)],
    h: wf.rollen && !mega ? 0.07 : wf.kugel && !mega ? KUGEL_H : 0.28, h0: wf.kugel && !mega ? KUGEL_H : wf.rollen && !mega ? 0.1 : 0.2, mf: !j, ph: G.rand() * 6.28 });   /* mf: nur der erste Schuss einer Ladung bekommt Mündungsfeuer */
  return true;
}
function zielZufall(G, sx) {   /* Heuler: jede Mini-Rakete sucht sich irgendeinen Grummel in Reichweite */
  var n = 0, gew = null, lim = G.w.range;
  for (var i = 0; i < G.gegner.length; i++) { var e = G.gegner[i]; if (e.tot || e.lauer || e.z < 0.6 || e.z > lim || Math.abs(e.x - sx) > 1.1) continue; n++; if (G.rand() * n < 1) gew = e; }
  return gew || ziel(G, sx);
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
  for (i = 0; i < G.gegner.length; i++) { var e = G.gegner[i]; if (e.tot || e.lauer || e.z < lo || e.z > hi || e.z >= bz || e === k.zuletzt) continue; if (Math.abs(e.x - k.x) < TYP[e.t].r + 0.035) { best = e; bz = e.z; art = 'gegner'; } }
  for (i = 0; i < G.dinge.length; i++) { var d = G.dinge[i]; if (d.weg || d.z < lo || d.z > hi || d.z >= bz) continue; if (Math.abs(d.x - k.x) < (d.art === 'mauer' ? 1.15 : d.art === 'walze' ? 0.3 : d.inhalt === 'waffe' ? 0.19 : 0.13)) { best = d; bz = d.z; art = 'ding'; } }   /* die Waffe auf der Straße ist breiter als eine Kiste */
  if (!k.mega) for (i = 0; i < G.tore.length; i++) {
    var g = G.tore[i]; if (g.done || g.z < lo || g.z > hi || g.z >= bz) continue;
    var seite = k.x < g.mx - 0.03 ? g.l : k.x > g.mx + 0.03 ? g.r : null;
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
    var wNeu = Math.floor(G.dist / 500) % WELTEN.length; if (wNeu !== G.welt) { G.welt = wNeu; G.cb.toast('Nuevo mundo: ' + WELTEN[wNeu].s + ' ' + WELTEN[wNeu].n); }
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
  for (i = 0; i < G.kan; i++) { G.kanT[i] -= dt * G.tempoM; if (G.kanT[i] <= 0 && G.phase === 'lauf') { var fe = kanoneSchuss(G, i); G.kanT[i] = fe ? BAL.kanT * (0.9 + 0.2 * G.rand()) : 0.3; G.kanW[i] = !fe; } }   /* jede Kanone feuert für sich (kanW: wartet auf Grummel) */
  /* Raketen */
  for (i = G.raketen.length - 1; i >= 0; i--) {
    var k = G.raketen[i], z0 = k.z, weg = false;
    k.z += VZ * k.tempo * dt; k.x += k.vx * dt; k.life -= dt;
    if (k.bogen) { var q = Math.min(1, (k.l0 - k.life) / k.zeit); k.h = k.bogen === 1 ? 0.05 + Math.abs(Math.sin(q * Math.PI * 2)) * 0.2 : k.bogen === 3 ? 0.3 * (1 - q) + Math.sin(q * Math.PI) * 1.5 : 0.1 + 0.18 * (1 - q) + Math.sin(q * Math.PI) * 0.75; }   /* Frösche hüpfen, Böller fliegen im Bogen, Kanonenkugeln hoch */
    if (k.w === 'kugel') { if (k.l0 - k.life >= k.zeit) { einschlag(G, k); G.raketen.splice(i, 1); } else if (k.life <= 0) G.raketen.splice(i, 1); continue; }   /* Kanonenkugel trifft erst beim Aufschlag */
    var hit = trefferSuche(G, k, z0);
    if (hit) {
      G.cb.treffer(k.x, k.z, k.h, hit.art === 'ding' ? hit.o.art : hit.art, k.w);
      if (hit.art === 'gegner') {
        var ziel0 = hit.o, tot = treffeGegner(G, ziel0, k.dmg, k.kr || k.mega);
        if (k.spritz) flaeche(G, ziel0.x, ziel0.z, k.spritz, k.dmg * k.spritzF, ziel0);
        if (k.kette) kette(G, ziel0, k.dmg * 0.6, k.kette);
        if (tot && k.durch > 0) { k.durch--; k.zuletzt = ziel0; } else weg = true;
      } else if (hit.art === 'boss') { hit.o.hp -= k.dmg; hit.o.blink = 0.06; weg = true; if (k.spritz) flaeche(G, k.x, k.z, k.spritz, k.dmg * k.spritzF); if (k.mega) G.cb.boom(k.x, k.z, 0.6, '#ffffff', 30, 2.5, 'mega'); }
      else if (hit.art === 'ding') { hit.o.hp -= k.dmg; if (hit.o.hp <= 0) dingKaputt(G, hit.o); weg = true; }
      else if (hit.art === 'tor') {
        var s = hit.o; s.lad += k.dmg; hit.o._g.puls = 0.15;
        var max = s.a === 'kanone' ? s.v : s.start > 0 ? Math.round(s.start * 2) : Math.max(2, Math.round(-s.start * 0.8));   /* Kanonen-Tor bleibt bei einer Kanone */
        while (s.lad >= s.schritt && s.v < max) { s.lad -= s.schritt; s.v += 1; if (s.v === 0) s.v = 1; if (s.v > 0 && s.a !== 'wuerfel') s.a = 'plus'; }
        if (s.v >= max) s.lad = 0;
        weg = true;
      }
    }
    if (weg || k.life <= 0) G.raketen.splice(i, 1);
  }
  /* Gegner */
  var vor = G.v + E_TEMPO * tf, mauern = [], mj;
  for (i = 0; i < G.dinge.length; i++) if (G.dinge[i].art === 'mauer' && !G.dinge[i].weg) mauern.push(G.dinge[i].z);
  for (i = 0; i < G.gegner.length; i++) {
    e = G.gegner[i]; if (e.tot) continue;
    var ty = TYP[e.t];
    e.z -= (vor + ty.spd * tf) * dt; if (e.blink > 0) e.blink -= dt;
    for (mj = 0; mj < mauern.length; mj++) if (e.z > mauern[mj] - 0.1 && e.z < mauern[mj] + 0.3) e.z = mauern[mj] + 0.3 + (e.ph % 1) * 0.35;   /* hinter der Mauer kommen sie nicht durch */
    if (e.lauer) { if (e.z < 12) { e.lauer = false; e.spring = 1; if (!G.hhT || G.t > G.hhT) { G.hhT = G.t + 1.2; G.cb.ton('hinterhalt'); } } }   /* Hinterhalt: raus aus dem Gebüsch! */
    else if (e.spring) { var dxs = e.zx - e.x; e.x += clamp(dxs * 4, -1, 1) * 2.6 * dt; if (Math.abs(dxs) < 0.05) e.spring = 0; }
    else if (e.z < 13) e.x += clamp(tr.x - e.x, -1, 1) * (e.t === 'f' ? 0.9 : 0.5) * dt * tf;
    if (e.z < 0.25 + R * 0.6 && Math.abs(e.x - tr.x) < R + ty.r) { e.tot = true; verlust(G, ty.kill); G.cb.boom(e.x, Math.max(0.1, e.z), 0.15, '#ff5a5a', 10, 1.2, 'aua'); G.cb.prall(e); }
    else if (e.z < -2.5) e.tot = true;
  }
  /* Tore */
  for (i = G.tore.length - 1; i >= 0; i--) {
    var g = G.tore[i]; g.z -= G.v * dt; if (g.puls > 0) g.puls -= dt; if (g.flip > 0) g.flip -= dt;
    if (g.beweg === 'pendel' && g.z > 3.5) g.mx = 0.32 * Math.sin(G.t * 2.1 + g.ph);   /* die Trennlinie wandert – kurz vorm Tor bleibt sie stehen */
    else if (g.beweg === 'tausch' && g.z > 7) { g.tT += dt; if (g.tT > 2) { g.tT = 0; var gc = g.l; g.l = g.r; g.r = gc; g.flip = 0.35; G.cb.ton('tausch'); } }   /* die Seiten tauschen – ab 7 m davor rastet es ein */
    if (!g.done && g.z <= 0.2) { g.done = true; g.wahl = tr.x < g.mx ? 'l' : 'r'; torWirkung(G, g[g.wahl], g); }
    if (g.z < -3) G.tore.splice(i, 1);
  }
  /* Fässer und Kisten */
  for (i = G.dinge.length - 1; i >= 0; i--) {
    var d = G.dinge[i]; d.z -= (G.v + (d.art === 'walze' && !d.weg ? BAL.walzeV * tf : 0)) * dt;   /* Walzen rollen dir entgegen */
    if ((d.inhalt === 'waffe' || d.inhalt === 'kanone') && !d.weg && d.z < 12) d.x += clamp(tr.x - d.x, -1, 1) * 0.9 * dt;   /* goldene und eiserne Kiste schweben zur Truppe */
    if (!d.weg && d.z < 0.35 && d.z > -0.4) {
      if (d.art === 'mauer') { d.weg = true; verlust(G, Math.ceil(2 + tr.n * 0.22 * d.hp / d.max)); G.cb.mauer(d, true); G.cb.ton('mauer'); }   /* gegen die Mauer gerannt */
      else if (d.art === 'walze') { if (Math.abs(d.x - tr.x) < R + 0.26) { d.weg = true; verlust(G, Math.ceil(2 + tr.n * BAL.walzeK)); G.cb.walze(d, true); G.cb.ton('walze'); } }
      else if (Math.abs(d.x - tr.x) < R + 0.12) {
        if (d.art === 'fass') { explodiere(G, d); verlust(G, Math.ceil(1 + tr.n * 0.08)); }
        else oeffne(G, d);
      }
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
  G.cb.ton('stern'); G.cb.toast('🌠 ¡Lluvia de estrellas!'); G.sternFx = 1.2;
}

/* ================= Rechen-Spieler (zum Abstimmen der Schwierigkeit) ================= */
function torWert(n, t) {
  var n2 = n, m = 1;
  if (t.a === 'plus' || t.a === 'minus' || t.a === 'wuerfel') n2 = n + t.v; else if (t.a === 'mal') n2 = n * t.v; else if (t.a === 'teil') n2 = n / 2; else if (t.a === 'kanone') m = 1 + BAL.kanF; else m = 1 + t.v / 100;
  n2 = Math.max(1, n2);
  return truppFaktor(n2) * m + n2 / 60;
}
function bot(G, art, r) {
  var tr = G.tr, z = 0, i;
  var tor = null;
  for (i = 0; i < G.tore.length; i++) { var g = G.tore[i]; if (!g.done && g.z > 0 && g.z < 12 && (!tor || g.z < tor.z)) tor = g; }
  if (tor && art !== 'faul') {
    var l = torWert(tr.n, tor.l), rr = torWert(tr.n, tor.r);
    if (tor.botF === undefined) tor.botF = r() > (art === 'klug' ? 0.08 : 0.25);   /* liegt er richtig oder daneben? (einmal pro Tor) */
    z = clamp(tor.mx + ((l >= rr) === tor.botF ? -0.5 : 0.5), -0.86, 0.86);
  } else {
    var sx = 0, sw = 0;
    for (i = 0; i < G.gegner.length; i++) { var e = G.gegner[i]; if (!e.tot && e.z > 0 && e.z < 15) { var w = TYP[e.t].hp; sx += e.x * w; sw += w; } }
    z = sw ? sx / sw : 0;
    if (art === 'faul') z = Math.sin(G.t * 0.5) * 0.4;
    else for (i = 0; i < G.dinge.length; i++) { var wk = G.dinge[i]; if ((wk.inhalt === 'waffe' || wk.inhalt === 'kanone' || wk.kaefig) && !wk.weg && wk.z > 0.3 && wk.z < 8) z = wk.x; }   /* goldene und eiserne Kiste und Käfige holen */
  }
  if (art !== 'faul') for (i = 0; i < G.dinge.length; i++) {
    var d = G.dinge[i]; if (d.weg) continue;
    if (d.art === 'fass' && d.z > 0 && d.z < 3 && Math.abs(d.x - z) < 0.35) z = d.x > 0 ? d.x - 0.5 : d.x + 0.5;
    if (d.art === 'walze' && d.z > 0 && d.z < (art === 'klug' ? 6 : 4.5) && Math.abs(d.x - z) < 0.5 + truppRadius(tr.n)) z = d.x > 0.15 ? d.x - 0.75 - truppRadius(tr.n) : d.x + 0.75 + truppRadius(tr.n);   /* Walzen ausweichen */
  }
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
'.bb-toast{position:absolute;left:50%;top:178px;width:max-content;transform:translate(-50%,-14px);background:rgba(20,10,40,.88);color:#fff;border-radius:16px;padding:10px 18px;font-size:19px;font-weight:800;opacity:0;transition:opacity .25s,transform .25s;pointer-events:none;z-index:15;max-width:92%;text-align:center;box-shadow:0 6px 20px rgba(0,0,0,.35)}',
'.bb-toast.bb-zeig{opacity:1;transform:translate(-50%,0)}',
'.bb-ansage{position:absolute;left:50%;top:44%;width:min(440px,90%);transform:translate(-50%,-50%);text-align:center;pointer-events:none;z-index:14;animation:bb-ansage 3.4s ease-out forwards}',
'.bb-ansage b{display:block;font-size:64px;line-height:1.1;filter:drop-shadow(0 4px 10px rgba(0,0,0,.5))}',
'.bb-ansage strong{display:block;font-size:32px;font-weight:900;color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.45),0 0 18px rgba(0,0,0,.6);letter-spacing:.5px}',
'.bb-ansage span{display:inline-block;margin-top:8px;font-size:18px;font-weight:800;color:#fff;background:rgba(20,10,40,.78);border-radius:14px;padding:8px 14px;box-shadow:0 6px 18px rgba(0,0,0,.35)}',
'@keyframes bb-ansage{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}10%{opacity:1;transform:translate(-50%,-50%) scale(1.08)}16%{transform:translate(-50%,-50%) scale(1)}82%{opacity:1}100%{opacity:0;transform:translate(-50%,-62%) scale(1)}}',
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
'.bb-zeile > b.bb-wbx{width:84px;height:42px;font-size:26px;line-height:42px}',
'.bb-wb{display:block;width:84px;height:42px;background-image:var(--bb-wbild);background-size:1100% 100%;background-repeat:no-repeat}',
'.bb-zeile.bb-neu{background:#fff3c4;box-shadow:0 0 0 2px #ffc93c inset}',
'.bb-reihe{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 6px}',
'.bb-reihe .bb-k{flex:1 1 28%;min-height:48px;font-size:16px;padding:6px 8px}',
'.bb-reihe .bb-an{background:#2f86e8;color:#fff}',
'.bb-lv{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:4px 0 12px}',
'.bb-lv .bb-k{min-height:56px;padding:4px;font-size:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px}',
'.bb-lvs{display:block;font-style:normal;font-size:18px;line-height:1}',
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
function leinwand(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); c.getContext('2d', { willReadFrequently: true }); return c; }   // im normalen Speicher: geht am Handy im Hintergrund nicht verloren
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
/* Die Soldaten sind in Blender gebaut (3D-Modell, 8 Lauf-Bilder, blau und golden) und als Bildblatt eingebettet. */
/* FIGUREN-DATEN-START (erzeugt aus dem Blender-Modell, nicht von Hand ändern) */
var FIG_DATEN = { n: 8, w: 128, h: 176, kw: 64, kh: 88, fuss: 0.955, mund: [[0.846, 0.304], [0.821, 0.319], [0.812, 0.33], [0.821, 0.319], [0.846, 0.304], [0.87, 0.326], [0.879, 0.341], [0.87, 0.326]],
  gross: 'data:image/webp;base64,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',
  klein: 'data:image/webp;base64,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' };
/* FIGUREN-DATEN-ENDE */
var FIG = { ok: false, lade: false, gross: null, klein: null };
function figurenLaden() {
  if (FIG.lade || !FIG_DATEN || typeof Image === 'undefined') return; FIG.lade = true;
  ['gross', 'klein'].forEach(function (k) {
    var im = new Image();
    im.onload = function () { FIG[k] = im; if (FIG.gross && FIG.klein) { FIG.ok = true; for (var b in bilder) if (b.charAt(0) === 'S' || b === 'kaefig') delete bilder[b]; } };
    im.src = FIG_DATEN[k];
  });
}
/* Die 11 Waffen (in Blender gebaut) als ein Bildblatt, Lauf zeigt nach rechts */
/* WAFFEN-BILD-START */ var WAFFEN_BILD = { ids: ['pistole', 'schrot', 'mp', 'gewehr', 'mg', 'granate', 'minigun', 'salve', 'flammen', 'bazooka', 'moerser'], w: 200, h: 100, bild: 'data:image/webp;base64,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' }; /* WAFFEN-BILD-ENDE */
var WB = { ok: false, lade: false, im: null };
function waffeBild(id) {   /* Bild der Waffe (2:1) – null, solange es noch lädt */
  if (!WAFFEN_BILD || typeof Image === 'undefined') return null;
  if (!WB.ok) { if (!WB.lade) { WB.lade = true; var im = new Image(); im.onload = function () { WB.im = im; WB.ok = true; }; im.src = WAFFEN_BILD.bild; } return null; }
  var key = 'WB:' + id; if (bilder[key]) return bilder[key];
  var i = WAFFEN_BILD.ids.indexOf(id); if (i < 0) return null;
  var c = leinwand(WAFFEN_BILD.w, WAFFEN_BILD.h); c.getContext('2d').drawImage(WB.im, i * WAFFEN_BILD.w, 0, WAFFEN_BILD.w, WAFFEN_BILD.h, 0, 0, WAFFEN_BILD.w, WAFFEN_BILD.h);
  bilder[key] = c; return c;
}
function waffeHtml(i) {   /* kleines Waffenbild für die Listen (Fallback: das Zeichen) */
  return WAFFEN_BILD ? '<b class="bb-wbx"><i class="bb-wb" style="background-position:' + (i / (WAFFEN.length - 1) * 100).toFixed(2) + '% 0"></i></b>' : '<b>' + WAFFEN[i].s + '</b>';
}
/* Schütze von hinten, Bild fr = 0…7 im Laufschritt; klein = für kleine Darstellung (flimmert nicht) */
function schuetzeBild(gold, fr, klein) {
  fr = ((fr | 0) % 8 + 8) % 8;
  if (!FIG.ok) { figurenLaden(); return schuetzeAltBild(gold, fr < 4 ? 1 : 0); }
  var key = 'SF:' + (gold ? 'g' : 'b') + (klein ? 'k' : '') + fr; if (bilder[key]) return bilder[key];
  var w = klein ? FIG_DATEN.kw : FIG_DATEN.w, h = klein ? FIG_DATEN.kh : FIG_DATEN.h, c = leinwand(w, h);
  c.getContext('2d').drawImage(klein ? FIG.klein : FIG.gross, fr * w, gold ? h : 0, w, h, 0, 0, w, h);
  bilder[key] = c; return c;
}
function schuetzeAltBild(gold, fr) {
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
  /* (früher stand hier ein Werfer steil nach oben auf der Schulter – sah aus wie ein erhobener Arm, darum entfernt. Nie wieder etwas Erhobenes!) */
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
function kisteBild(gold) {   /* Holzkiste – oder die goldene Waffen-Kiste bzw. die eiserne Kanonen-Kiste (schweben, deshalb ohne eigenen Schatten) */
  var eisen = gold === 'eisen', key = eisen ? 'kisteE' : gold ? 'kisteG' : 'kiste'; if (bilder[key]) return bilder[key];
  var c = leinwand(140, 140), x = c.getContext('2d'), r = rng(3), i; x.scale(1.4, 1.4);
  var F = eisen ? ['#9aa6b6', '#4a5462', '#262c34', '#c8d2de', '#6e7a8a', 'rgba(10,14,20,.5)', 'rgba(20,24,30,.2)', '#f0f4f8'] :
    gold ? ['#ffe58a', '#c8901a', '#8a5a08', '#fff2b0', '#e0a830', 'rgba(110,60,0,.5)', 'rgba(140,80,0,.25)', '#fff6d0'] : ['#c98c4a', '#8a5626', '#6a3e16', '#e6ae6c', '#b87a3a', 'rgba(70,36,10,.5)', 'rgba(90,50,20,.22)', '#b8b8c0'];
  if (!gold) schatten(x, 50, 94, 50, 8, 0.6);
  var g = x.createLinearGradient(0, 26, 0, 94); g.addColorStop(0, F[0]); g.addColorStop(1, F[1]); x.fillStyle = g; x.fillRect(8, 26, 84, 68);
  x.strokeStyle = F[5]; x.lineWidth = 1.2; x.beginPath(); [43, 60, 77].forEach(function (y) { x.moveTo(8, y); x.lineTo(92, y); }); x.stroke();
  x.strokeStyle = F[6]; x.lineWidth = 0.8; x.beginPath(); for (i = 0; i < 14; i++) { var y = 28 + r() * 64, x0 = 10 + r() * 50; x.moveTo(x0, y); x.quadraticCurveTo(x0 + 12, y + (r() - 0.5) * 4, x0 + 26, y); } x.stroke();
  var rahmen = F[2];
  x.save(); x.beginPath(); x.rect(16, 33, 68, 54); x.clip(); x.strokeStyle = rahmen; x.lineWidth = 9; x.beginPath(); x.moveTo(14, 90); x.lineTo(86, 30); x.stroke(); x.restore();
  x.fillStyle = rahmen; x.fillRect(8, 26, 84, 7); x.fillRect(8, 87, 84, 7); x.fillRect(8, 26, 8, 68); x.fillRect(84, 26, 8, 68);
  x.fillStyle = 'rgba(255,240,200,' + (gold ? 0.6 : 0.25) + ')'; x.fillRect(8, 26, 84, 1.5); x.fillRect(8, 26, 1.5, 68);
  if (eisen) { x.fillStyle = F[7]; for (i = 0; i < 6; i++) { ellipse(x, 22 + i * 11.2, 29.5, 1.3, 1.3); ellipse(x, 22 + i * 11.2, 90.5, 1.3, 1.3); } }   /* Nieten */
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
/* Echte Kanone von der Seite (Mündung zeigt nach rechts oben): Lafette aus Holz, Bronzerohr mit Eisenringen.
   Das Rad kommt extra (radBild), damit es sich drehen kann. Bezugspunkt: Radmitte bei (125,150), Boden bei y=196. */
var KAN_S = { w: 240, h: 200, ax: 125, ay: 196, rx: 125, ry: 150, rr: 46, mx: 216, my: 66, lx: 92, ly: 114 };
function kanoneSeiteBild() {
  if (bilder.kanS) return bilder.kanS;
  var c = leinwand(240, 200), x = c.getContext('2d');
  schatten(x, 112, 194, 108, 7, 0.55);
  /* Lafette: langer Holzbalken vom Boden hinten bis unters Rohr */
  var lg = x.createLinearGradient(0, 110, 0, 196); lg.addColorStop(0, '#9a5e2e'); lg.addColorStop(1, '#5a3214');
  x.fillStyle = lg; x.beginPath(); x.moveTo(6, 184); x.lineTo(18, 196); x.lineTo(150, 160); x.lineTo(160, 128); x.lineTo(142, 102); x.lineTo(110, 110); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(40,20,6,.55)'; x.lineWidth = 2; x.stroke();
  x.strokeStyle = 'rgba(255,220,170,.25)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(12, 184); x.lineTo(112, 113); x.stroke();
  x.fillStyle = '#2e2a28'; [[40, 176], [78, 160], [120, 140]].forEach(function (p) { ellipse(x, p[0], p[1], 3, 3); });   /* Eisenbeschläge */
  x.fillStyle = '#3a3634'; rr(x, 2, 180, 20, 12, 4); x.fill();
  /* Rohr */
  x.save(); x.translate(128, 116); x.rotate(-0.52);
  var rg = x.createLinearGradient(0, -22, 0, 22); rg.addColorStop(0, '#7a5218'); rg.addColorStop(0.22, '#f4d080'); rg.addColorStop(0.5, '#c8963c'); rg.addColorStop(1, '#4a3008');
  x.fillStyle = rg; x.beginPath(); x.moveTo(-40, -21); x.lineTo(96, -14); x.lineTo(96, 14); x.lineTo(-40, 21); x.quadraticCurveTo(-50, 0, -40, -21); x.closePath(); x.fill();
  x.fillStyle = rg; kugelPfad(x, -52, 0, 9); x.fill();   /* Knauf hinten */
  [[-34, 22, 6], [4, 19, 5], [52, 16.5, 5], [90, 18, 12]].forEach(function (b) {   /* Ringe und dicke Mündung */
    var bg = x.createLinearGradient(0, -b[1], 0, b[1]); bg.addColorStop(0, '#5a3a10'); bg.addColorStop(0.25, '#ffe2a0'); bg.addColorStop(0.55, '#b8862e'); bg.addColorStop(1, '#3a2406');
    x.fillStyle = bg; rr(x, b[0], -b[1], b[2], b[1] * 2, 2); x.fill();
  });
  x.fillStyle = '#140c04'; ellipse(x, 102, 0, 3.5, 12);   /* Mündungsloch */
  x.fillStyle = '#3a2a10'; ellipse(x, -30, -19, 3, 2);   /* Zündloch */
  x.restore();
  x.fillStyle = '#d8a840'; ellipse(x, 128, 116, 7, 7); x.fillStyle = '#6a4a14'; ellipse(x, 128, 116, 3, 3);   /* Schildzapfen */
  bilder.kanS = c; return c;
}
function kugelPfad(x, cx0, cy0, r) { x.beginPath(); x.arc(cx0, cy0, r, 0, 6.2832); }
function radBild() {   /* Speichenrad aus Holz mit Eisenreifen */
  if (bilder.rad) return bilder.rad;
  var c = leinwand(100, 100), x = c.getContext('2d'), i;
  x.lineCap = 'round'; x.strokeStyle = '#8a5a2a'; x.lineWidth = 5; x.beginPath();
  for (i = 0; i < 10; i++) { var a = i * 0.6283; x.moveTo(50 + Math.cos(a) * 9, 50 + Math.sin(a) * 9); x.lineTo(50 + Math.cos(a) * 41, 50 + Math.sin(a) * 41); }
  x.stroke(); x.strokeStyle = 'rgba(255,220,170,.35)'; x.lineWidth = 1.5; x.stroke();
  x.strokeStyle = '#7a4a1e'; x.lineWidth = 8; kugelPfad(x, 50, 50, 42); x.stroke();
  x.strokeStyle = '#2a2622'; x.lineWidth = 4.5; kugelPfad(x, 50, 50, 46.5); x.stroke();
  x.strokeStyle = 'rgba(200,200,210,.4)'; x.lineWidth = 1.2; x.beginPath(); x.arc(50, 50, 47.5, 3.6, 5.2); x.stroke();
  var hg = x.createRadialGradient(47, 47, 1, 50, 50, 11); hg.addColorStop(0, '#fff0b0'); hg.addColorStop(0.5, '#d8a840'); hg.addColorStop(1, '#6a4a10');
  x.fillStyle = hg; kugelPfad(x, 50, 50, 11); x.fill(); x.fillStyle = '#2a1a06'; kugelPfad(x, 50, 50, 3.5); x.fill();
  bilder.rad = c; return c;
}
/* Mauern und Walzen sehen in jeder Welt anders aus: [Grundfarbe, dunkel, hell, Art] */
var MAUER_F = [['#9a6a3a', '#5a3a1a', '#c89a60', 'holz'], ['#d8b070', '#9a7440', '#f0d8a0', 'stein'], ['#cfe8f8', '#7aa8c8', '#ffffff', 'eis'], ['#4a3a38', '#241a18', '#ff7a2a', 'lava'], ['#f8c8e0', '#c878a8', '#ffffff', 'zucker'],
  ['#5a6478', '#2a3040', '#3df0ff', 'metall'], ['#8a5a2a', '#4a2a10', '#c08a50', 'holz'], ['#e04848', '#8a1a1a', '#ffffff', 'bude'], ['#5a4a9a', '#2a2050', '#c0a0ff', 'metall'], ['#5ac8e0', '#1a6a8a', '#c8f8ff', 'eis']];
var WALZE_F = [['#9a6a3a', '#5a3a1a', '#d8a868', 'holz'], ['#c8a070', '#7a5a30', '#f0d0a0', 'stein'], ['#f4f8ff', '#a8c0d8', '#ffffff', 'schnee'], ['#4a3028', '#1a0c08', '#ff7a2a', 'lava'], ['#ff8ac8', '#c04a8a', '#ffffff', 'zucker'],
  ['#6a7890', '#2a3040', '#3df0ff', 'metall'], ['#8a5a2a', '#4a2a10', '#c08a50', 'holz'], ['#e04848', '#8a1a1a', '#ffffff', 'zucker'], ['#6a6a8a', '#2a2a40', '#c0a0ff', 'stein'], ['#5ac8e0', '#1a6a8a', '#e0ffff', 'eis']];
function mauerFarben(w) { return MAUER_F[w % MAUER_F.length]; }
function walzeFarben(w) { return WALZE_F[w % WALZE_F.length]; }
function mauerBild(w) {   /* Mauer quer über die Straße (480×110): Holz-Palisade, Steinmauer mit Zinnen, Eisblöcke, Zuckerwand … mit zwei Grummel-Fahnen */
  var key = 'mauer' + w; if (bilder[key]) return bilder[key];
  var c = leinwand(480, 110), x = c.getContext('2d'), F = mauerFarben(w), art = F[3], r = rng(w * 31 + 7), i, X;
  var top = 34, g = x.createLinearGradient(0, top, 0, 110); g.addColorStop(0, mx(F[0], '#ffffff', 0.12)); g.addColorStop(1, mx(F[1], F[0], 0.35));
  if (art === 'holz') {   /* angespitzte Pfähle */
    for (X = 0; X < 480; X += 24) {
      var ph = 8 + r() * 10, pg = x.createLinearGradient(X, 0, X + 24, 0); pg.addColorStop(0, F[1]); pg.addColorStop(0.35, F[2]); pg.addColorStop(1, F[1]);
      x.fillStyle = pg; x.beginPath(); x.moveTo(X + 1, 110); x.lineTo(X + 1, top - ph + 12); x.lineTo(X + 12, top - ph); x.lineTo(X + 23, top - ph + 12); x.lineTo(X + 23, 110); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(40,20,6,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(X + 8, top + 10); x.lineTo(X + 7, 100); x.stroke();
    }
    x.fillStyle = F[1]; x.fillRect(0, 58, 480, 8); x.fillRect(0, 88, 480, 7);   /* Querbalken */
    x.fillStyle = '#2a2622'; for (X = 12; X < 480; X += 48) { ellipse(x, X, 62, 2.2, 2.2); ellipse(x, X, 91.5, 2.2, 2.2); }
  } else {
    x.fillStyle = g; x.fillRect(0, top, 480, 110 - top);
    if (art !== 'metall') for (X = 0; X < 480; X += 48) { x.fillStyle = g; x.fillRect(X + 4, top - 16, 26, 17); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(X + 4, top - 16, 26, 2.5); }   /* Zinnen */
    else { x.fillStyle = F[1]; x.fillRect(0, top - 8, 480, 9); x.fillStyle = F[2]; x.globalAlpha = 0.85; x.fillRect(0, top - 2, 480, 2.5); x.fillRect(0, 76, 480, 2.5); x.globalAlpha = 1; }
    x.strokeStyle = art === 'bude' ? 'rgba(255,255,255,.7)' : 'rgba(0,0,0,.28)'; x.lineWidth = art === 'bude' ? 3 : 1.5;   /* Steinfugen */
    if (art === 'bude') { for (X = -60; X < 480; X += 36) { x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.moveTo(X, 110); x.lineTo(X + 18, 110); x.lineTo(X + 18 + 76, top); x.lineTo(X + 76, top); x.closePath(); x.fill(); } }
    else if (art !== 'metall') { x.beginPath(); for (var row = 0, y = top + 2; y < 110; y += 19, row++) { x.moveTo(0, y); x.lineTo(480, y); for (X = (row % 2) * 24; X < 480; X += 48) { x.moveTo(X, y); x.lineTo(X, Math.min(110, y + 19)); } } x.stroke(); }
    else { x.beginPath(); for (X = 0; X < 480; X += 40) { x.moveTo(X, top); x.lineTo(X, 110); } x.stroke(); x.fillStyle = 'rgba(255,255,255,.5)'; for (X = 6; X < 480; X += 40) { ellipse(x, X, top + 8, 1.6, 1.6); ellipse(x, X, 100, 1.6, 1.6); } }
    if (art === 'eis') { x.fillStyle = 'rgba(255,255,255,.35)'; for (i = 0; i < 14; i++) { var ex = r() * 470, ey = top + 6 + r() * 60; x.beginPath(); x.moveTo(ex, ey); x.lineTo(ex + 14, ey - 3); x.lineTo(ex + 4, ey + 10); x.closePath(); x.fill(); } }
    if (art === 'lava') { x.strokeStyle = 'rgba(255,120,30,.85)'; x.lineWidth = 2; x.beginPath(); for (i = 0; i < 9; i++) { var lx = r() * 470, ly = top + 10 + r() * 50; x.moveTo(lx, ly); x.lineTo(lx + 10 + r() * 12, ly + 6 + r() * 10); x.lineTo(lx + 4 + r() * 20, ly + 18 + r() * 12); } x.stroke(); }
    if (art === 'zucker') { for (i = 0; i < 40; i++) { x.fillStyle = BUNT[i % BUNT.length]; x.fillRect(r() * 470, top + 4 + r() * 68, 5, 2.5); } x.fillStyle = '#ffffff'; for (X = 0; X < 480; X += 20) ellipse(x, X + 10, top + 1, 11, 6); }   /* Streusel und Zuckerguss */
  }
  [110, 370].forEach(function (fx0) {   /* Grummel-Fahnen */
    x.fillStyle = '#3a2e28'; x.fillRect(fx0 - 1.5, 0, 3, top + 4);
    x.fillStyle = '#7a3a9a'; x.beginPath(); x.moveTo(fx0 + 1.5, 2); x.quadraticCurveTo(fx0 + 22, 6, fx0 + 34, 4); x.lineTo(fx0 + 32, 22); x.quadraticCurveTo(fx0 + 20, 24, fx0 + 1.5, 20); x.closePath(); x.fill();
    x.fillStyle = '#ffffff'; ellipse(x, fx0 + 13, 10, 3, 3); ellipse(x, fx0 + 23, 10, 3, 3); x.fillStyle = '#1a1020'; ellipse(x, fx0 + 13.5, 11, 1.5, 1.5); ellipse(x, fx0 + 23.5, 11, 1.5, 1.5);
    x.strokeStyle = '#1a1020'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(fx0 + 12, 17); x.quadraticCurveTo(fx0 + 18, 14, fx0 + 24, 17); x.stroke();
  });
  var sg = x.createLinearGradient(0, 96, 0, 110); sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = sg; x.fillRect(0, 96, 480, 14);
  bilder[key] = c; return c;
}
function kaefigBild() {   /* Käfig mit drei gefangenen Schützen */
  if (bilder.kaefig) return bilder.kaefig;
  var c = leinwand(140, 150), x = c.getContext('2d'), i;
  schatten(x, 70, 142, 62, 7, 0.55);
  x.fillStyle = '#4a4e58'; rr(x, 8, 128, 124, 14, 4); x.fill(); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(10, 129, 120, 2);
  [[52, 74, 0], [20, 80, 3], [84, 80, 5]].forEach(function (p) { x.drawImage(schuetzeBild(false, p[2], true), p[0], p[1], 36, 49.5); });
  x.fillStyle = 'rgba(30,20,40,.18)'; x.fillRect(12, 34, 116, 96);
  for (i = 0; i < 9; i++) { var bx = 14 + i * 14; var bg = x.createLinearGradient(bx - 2.5, 0, bx + 2.5, 0); bg.addColorStop(0, '#3a3e48'); bg.addColorStop(0.4, '#c8ccd8'); bg.addColorStop(1, '#2a2e36'); x.fillStyle = bg; x.fillRect(bx - 2.5, 30, 5, 100); }
  x.fillStyle = '#5a5e6a'; rr(x, 4, 22, 132, 13, 5); x.fill(); x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(8, 23, 124, 2);
  x.strokeStyle = '#8a8e9a'; x.lineWidth = 4; x.beginPath(); x.arc(70, 16, 9, Math.PI, 0); x.stroke();   /* Ring oben */
  x.fillStyle = '#e0b030'; rr(x, 60, 84, 20, 18, 4); x.fill(); x.strokeStyle = '#e0b030'; x.lineWidth = 3.5; x.beginPath(); x.arc(70, 84, 6.5, Math.PI, 0); x.stroke();   /* Vorhängeschloss */
  x.fillStyle = '#5a3a00'; ellipse(x, 70, 91, 2.4, 2.4); x.fillRect(69, 92, 2, 5);
  bilder.kaefig = c; return c;
}
function kugelBild() {   /* eiserne Kanonenkugel */
  if (bilder.kugelE) return bilder.kugelE;
  var c = leinwand(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(24, 22, 2, 32, 32, 28);
  g.addColorStop(0, '#9aa0aa'); g.addColorStop(0.35, '#4a4e58'); g.addColorStop(1, '#121418');
  x.fillStyle = g; kugelPfad(x, 32, 32, 27); x.fill();
  bilder.kugelE = c; return c;
}

function granateBild() {   /* Granate von der Seite: olivgrünes Ei, gelber Ring, heller Glanz */
  if (bilder.granate) return bilder.granate;
  var c = leinwand(48, 34), x = c.getContext('2d'), g = x.createRadialGradient(20, 11, 2, 24, 17, 24);
  g.addColorStop(0, '#a8b878'); g.addColorStop(0.45, '#5a6838'); g.addColorStop(1, '#262c16');
  x.fillStyle = g; x.beginPath(); x.ellipse(24, 17, 21, 14, 0, 0, 6.2832); x.fill();
  x.fillStyle = '#ffd23f'; x.fillRect(29, 5, 5, 24); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(17, 10, 7, 3, -0.3, 0, 6.2832); x.fill();
  x.strokeStyle = 'rgba(10,12,6,.8)'; x.lineWidth = 2; x.beginPath(); x.ellipse(24, 17, 21, 14, 0, 0, 6.2832); x.stroke();
  bilder.granate = c; return c;
}
function muendungBild() {   /* Mündungsfeuer: heller Kern mit kurzen Flammenzacken */
  if (bilder.muendung) return bilder.muendung;
  var c = leinwand(64, 64), x = c.getContext('2d'), i;
  x.globalCompositeOperation = 'lighter'; x.translate(32, 32);
  for (i = 0; i < 6; i++) {
    var a = i / 6 * 6.2832 + 0.26, l = i % 2 ? 20 : 30, g = x.createLinearGradient(0, 0, Math.cos(a) * l, Math.sin(a) * l);
    g.addColorStop(0, 'rgba(255,250,220,.95)'); g.addColorStop(0.5, 'rgba(255,190,80,.6)'); g.addColorStop(1, 'rgba(255,120,30,0)');
    x.fillStyle = g; x.beginPath(); x.moveTo(Math.cos(a + 1.57) * 4, Math.sin(a + 1.57) * 4); x.lineTo(Math.cos(a) * l, Math.sin(a) * l); x.lineTo(Math.cos(a - 1.57) * 4, Math.sin(a - 1.57) * 4); x.fill();
  }
  var k = x.createRadialGradient(0, 0, 0, 0, 0, 10); k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(1, 'rgba(255,220,140,0)'); x.fillStyle = k; x.beginPath(); x.arc(0, 0, 10, 0, 6.2832); x.fill();
  bilder.muendung = c; return c;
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
  function anlaufText(k) { return '💪 Bonus de revancha: +' + (12 * k) + ' % de potencia, +' + (2 * k) + ' tiradores'; }
  function neuerStand() { return { v: 1, rang: 1, xp: 0, xpGes: 0, level: 1, max: 0, rekord: 0, anlauf: null, einst: { ton: true, wackeln: true, tempo: 'normal' }, gesehen: {}, zahlen: { spiele: 0, siege: 0, gegner: 0, bosse: 0 }, kurz: '' }; }
  function ergaenzen(d) { var n = neuerStand(), k; for (k in n) if (d[k] == null) d[k] = n[k]; for (k in n.einst) if (d.einst[k] == null) d.einst[k] = n.einst[k]; for (k in n.zahlen) if (d.zahlen[k] == null) d.zahlen[k] = n.zahlen[k]; return d; }
  function laden() { try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.v) return ergaenzen(d); } catch (e) {} return neuerStand(); }
  var S = laden(), ersterStart = !S.gesehen.willkommen;
  function kurzText() { return '⭐ Rango ' + S.rang + ' · siguiente: nivel ' + S.level + (S.rekord ? ' · ♾️ ' + fmt(S.rekord) + ' m' : ''); }
  function sichern() { S.kurz = kurzText(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function tfVon() { return S.einst.tempo === 'ruhig' ? 0.82 : S.einst.tempo === 'flott' ? 1.18 : 1; }

  /* ---- Aufbau ---- */
  var root = document.createElement('div');
  root.className = 'bb';
  if (WAFFEN_BILD) root.style.setProperty('--bb-wbild', 'url(' + WAFFEN_BILD.bild + ')');   /* Waffenbilder für die Listen */
  root.innerHTML =
    '<div class="bb-kopf"><button type="button" class="bb-k" data-a="pause" hidden>⏸ Pausa</button>' +
    '<div class="bb-titel"><b></b><small></small></div><button type="button" class="bb-k" data-a="mehr">☰ Más</button></div>' +
    '<div class="bb-buehne"><canvas></canvas><div class="bb-menue"><div class="bb-rang"><b>⭐</b><div><strong></strong><small></small><div class="bb-xp"><i></i></div></div></div><div class="bb-mk"></div></div></div>' +
    '<div class="bb-toast"></div><div class="bb-ansage" hidden><b></b><strong></strong><span></span></div><div class="bb-ov" hidden></div>';
  container.appendChild(root);
  function q(s) { return root.querySelector(s); }
  var pauseEl = q('[data-a=pause]'), mehrEl = q('[data-a=mehr]'), titelB = q('.bb-titel b'), titelS = q('.bb-titel small');
  var buehne = q('.bb-buehne'), cv = q('canvas'), cx = cv.getContext('2d'), menueEl = q('.bb-menue'), mkEl = q('.bb-mk');
  var toastEl = q('.bb-toast'), ovEl = q('.bb-ov'), ansageEl = q('.bb-ansage'), ansageT = 0;
  function ansage(emo, name, text) {   /* große Ansage am Anfang des Levels: was hier anders ist */
    ansageEl.hidden = true; void ansageEl.offsetWidth;
    ansageEl.children[0].textContent = emo; ansageEl.children[1].textContent = name; ansageEl.children[2].textContent = text;
    ansageEl.hidden = false; clearTimeout(ansageT); ansageT = setTimeout(function () { ansageEl.hidden = true; }, 3500);
  }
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
        var tief = actx.createBiquadFilter(); tief.type = 'highpass'; tief.frequency.value = 40; tief.connect(komp);   /* kein Brummen unter 40 Hz */
        master = actx.createGain(); master.gain.value = 0.62; master.connect(tief);
        rausch = actx.createBuffer(1, actx.sampleRate * 1.2, actx.sampleRate); var d = rausch.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        try {   /* Nachhall wie draußen zwischen Häusern + kurzes Echo – macht aus einem Knall einen echten Schuss */
          hallIn = actx.createGain(); hallIn.gain.value = 0.2;
          var conv = actx.createConvolver(); conv.buffer = hallImpuls(actx); hallIn.connect(conv); conv.connect(master);
          var echo = actx.createDelay(0.5), echoG = actx.createGain(), echoF = actx.createBiquadFilter(); echo.delayTime.value = 0.14; echoG.gain.value = 0.45; echoF.type = 'lowpass'; echoF.frequency.value = 2400;
          hallIn.connect(echo); echo.connect(echoF); echoF.connect(echoG); echoG.connect(master);
        } catch (e) { hallIn = null; }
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

  /* ---- Echte Schüsse: jeder Klang wird einmal vorberechnet und dann mit kleinen Abweichungen abgespielt (nie zweimal gleich).
     Schichten: k = scharfer Knall (2 ms), b = Körper (Rauschen, wird von b1 zu b2 Hz dumpfer, Länge bt), w = Wumms (tiefer Ton w1→w2 Hz, Länge wt),
     n = Nachrollen (Länge nt), d = Biss (weiche Sättigung, damit es auch aus dem Handy-Lautsprecher kracht), salve = mehrere Schüsse (ms), zisch/fauch = Rakete/Flamme. Keine Pfeiftöne. */
  var SCH = {
    pistole: { k: 0.8, b: 0.8, b1: 5200, b2: 1400, bt: 0.022, w: 0.5, w1: 150, w2: 70, wt: 0.03, n: 0.12, nt: 0.07, d: 2.2 },
    schrot: { k: 1, b: 1, b1: 3800, b2: 800, bt: 0.04, w: 1, w1: 105, w2: 45, wt: 0.06, n: 0.28, nt: 0.1, d: 2.5 },
    mp: { k: 0.7, b: 0.7, b1: 6000, b2: 1700, bt: 0.018, w: 0.35, w1: 160, w2: 75, wt: 0.025, n: 0.1, nt: 0.06, d: 2, salve: [0, 68, 136] },
    gewehr: { k: 1, b: 0.9, b1: 7000, b2: 1500, bt: 0.028, w: 0.6, w1: 115, w2: 50, wt: 0.04, n: 0.22, nt: 0.12, d: 2.6 },
    mg: { k: 0.9, b: 0.9, b1: 5200, b2: 1200, bt: 0.022, w: 0.8, w1: 100, w2: 46, wt: 0.034, n: 0.18, nt: 0.07, d: 2.4, salve: [0, 82, 164, 246] },
    granate: { k: 0.15, b: 0.6, b1: 1600, b2: 450, bt: 0.04, w: 0.9, w1: 190, w2: 85, wt: 0.06, n: 0.1, nt: 0.08, d: 1.6 },
    minigun: { k: 0.5, b: 0.6, b1: 5500, b2: 1600, bt: 0.014, w: 0.3, w1: 130, w2: 70, wt: 0.018, n: 0.15, nt: 0.15, d: 2.2, salve: [0, 22, 44, 66, 88, 110, 132, 154, 176, 198, 220, 242] },
    salve: { k: 0.3, b: 0.5, b1: 2500, b2: 4500, bt: 0.18, w: 0.4, w1: 90, w2: 50, wt: 0.06, n: 0.1, nt: 0.2, d: 1.5, zisch: 1, salve: [0, 55, 120] },
    flammen: { k: 0, b: 0.8, b1: 900, b2: 500, bt: 0.22, w: 0.3, w1: 60, w2: 40, wt: 0.18, n: 0.35, nt: 0.3, d: 1.4, fauch: 1 },
    bazooka: { k: 0.6, b: 0.9, b1: 2600, b2: 600, bt: 0.07, w: 1, w1: 80, w2: 34, wt: 0.12, n: 0.35, nt: 0.35, d: 2.5, zisch: 1 },
    moerser: { k: 0.4, b: 0.8, b1: 1400, b2: 380, bt: 0.06, w: 1, w1: 95, w2: 48, wt: 0.12, n: 0.3, nt: 0.25, d: 2 },
    rakete: { k: 0.2, b: 0.5, b1: 2500, b2: 4500, bt: 0.2, w: 0.4, w1: 90, w2: 50, wt: 0.06, n: 0.1, nt: 0.2, d: 1.5, zisch: 1 }
  };
  var SCH_LAUT = { pistole: 0.55, schrot: 0.75, mp: 0.5, gewehr: 0.62, mg: 0.6, granate: 0.55, minigun: 0.5, salve: 0.42, flammen: 0.48, bazooka: 0.72, moerser: 0.68, rakete: 0.45 };
  var SCH_DICHTE = { pistole: 1, schrot: 0.7, mp: 0.6, gewehr: 0.95, mg: 0.7, granate: 0.45, minigun: 0.32, salve: 0.4, flammen: 0.4, bazooka: 0.4, moerser: 0.32 };   /* wie oft man einen Schuss hört */
  var hallIn = null, stimmen = 0, schussVorrat = {}, schussAkku = 0, schrittUhr = 0;
  function hallImpuls(a) {
    var sr = a.sampleRate, N = Math.floor(sr * 0.9), b = a.createBuffer(2, N, sr);
    for (var c = 0; c < 2; c++) { var d = b.getChannelData(c), lp = 0; for (var i = 0; i < N; i++) { var t = i / sr, al = 0.45 * Math.exp(-t / 0.3) + 0.04; lp += (Math.random() * 2 - 1 - lp) * al; d[i] = t < 0.012 ? 0 : lp * Math.exp(-t / 0.22) * 1.6; } }
    return b;
  }
  function schussMachen(a, p, saat) {
    var sr = a.sampleRate, folge = p.salve || [0], lang = folge[folge.length - 1] / 1000 + Math.max(p.bt * 5, p.wt * 5, p.nt * 4) + 0.03, N = Math.ceil(sr * lang);
    var buf = a.createBuffer(2, N, sr), L = buf.getChannelData(0), Rk = buf.getChannelData(1), mono = new Float32Array(N), r = rng(saat), i, j;
    for (j = 0; j < folge.length; j++) {
      var t0 = Math.max(0, Math.floor((folge[j] + (j ? (r() - 0.5) * 8 : 0)) / 1000 * sr)), vol = j ? 0.82 + r() * 0.25 : 1;
      var lp = 0, lp2 = 0, pink = 0, ph = 0, eK = 1, eB = 1, eW = 1, eN = 1, eF = 1;
      var dK = Math.exp(-1 / (sr * 0.0016)), dB = Math.exp(-1 / (sr * p.bt)), dW = Math.exp(-1 / (sr * p.wt)), dN = Math.exp(-1 / (sr * p.nt)), dF = Math.exp(-1 / (sr * p.bt * 0.6)), dP = Math.exp(-1 / (sr * p.wt * 0.7)), eP = 1;
      for (i = 0; t0 + i < N; i++) {
        var t = i / sr, w = r() * 2 - 1;
        pink = pink * 0.86 + w * 0.14;
        var hp = w - lp2; lp2 += (w - lp2) * 0.25;
        var fc = p.b2 + (p.b1 - p.b2) * eF; lp += (w - lp) * (1 - Math.exp(-6.2832 * fc / sr));
        var an = p.fauch ? Math.min(1, t / 0.07) : Math.min(1, t / 0.0008);
        var s = p.k * hp * eK + p.b * 2.2 * lp * eB * an;
        if (p.zisch) s += 0.55 * (w - lp) * Math.min(1, t / 0.03) * eB;
        ph += 6.2832 * (p.w2 + (p.w1 - p.w2) * eP) / sr;
        s += p.w * (Math.sin(ph) + 0.25 * Math.asin(Math.sin(ph * 2)) * 0.6366) * eW * Math.min(1, t / 0.002);
        s += p.n * 1.6 * pink * eN * (p.fauch ? an : 1);
        mono[t0 + i] += vol * s;
        eK *= dK; eB *= dB; eW *= dW; eN *= dN; eF *= dF; eP *= dP;
        if (eB < 1e-4 && eW < 1e-4 && eN < 1e-4) break;
      }
    }
    var roh = 0; for (i = 0; i < N; i++) { if (mono[i] > roh) roh = mono[i]; else if (-mono[i] > roh) roh = -mono[i]; }
    var vor = 1 / (roh || 1), td = Math.tanh(p.d);
    for (i = 0; i < N; i++) mono[i] = Math.tanh(mono[i] * vor * p.d) / td;   /* erst auf gleiche Höhe, dann weich sättigen: kracht, ohne dass der Nachklang aufgeblasen wird */
    var g = 0.9, aus = Math.floor(sr * 0.01);
    for (i = 0; i < N; i++) { var e = i > N - aus ? (N - i) / aus : 1; L[i] = mono[i] * g * e; Rk[i] = mono[Math.max(0, i - 7)] * g * e; }   /* rechts ein Hauch später: klingt breiter */
    return buf;
  }
  function schussPuffer(a, id) {   /* 4 Varianten je Waffe – nicht alle auf einmal, sondern eine pro Schuss, damit nichts ruckelt */
    var v = schussVorrat[id] || (schussVorrat[id] = []);
    if (v.length < 4) v.push(schussMachen(a, SCH[id] || SCH.pistole, 9173 * (v.length + 1) + id.charCodeAt(0) * 31 + id.length));
    return v;
  }
  function schussSpielen(id, pan, laut, wann) {
    var a = audio(); if (!a || stimmen >= 10) return;   /* höchstens 10 Schüsse gleichzeitig – sonst wird es Brei */
    try {
      var v = schussPuffer(a, id), s = a.createBufferSource(), g = a.createGain(), ziel = g;
      s.buffer = v[Math.floor(Math.random() * v.length)]; s.playbackRate.value = 0.92 + Math.random() * 0.16;
      g.gain.value = laut * Math.pow(10, (Math.random() * 4 - 2) / 20); s.connect(g);
      if (a.createStereoPanner) { var pn = a.createStereoPanner(); pn.pan.value = clamp(pan, -0.8, 0.8); g.connect(pn); ziel = pn; }
      ziel.connect(master); if (hallIn) ziel.connect(hallIn);
      stimmen++; s.onended = function () { stimmen = Math.max(0, stimmen - 1); try { s.disconnect(); ziel.disconnect(); if (ziel !== g) g.disconnect(); } catch (e) {} };
      s.start(a.currentTime + (wann || 0));
    } catch (e) {}
  }
  function schussTon(G, dt) {   /* die Truppe schießt: je mehr Schützen, desto dichter – und Nachbarn schießen fast gleichzeitig */
    var wf = WAFFEN[G.ws], n = G.tr.n; if (n <= 0 || !S.einst.ton) return;
    schussAkku += dt * (2.2 + 1.5 * Math.pow(n, 0.4)) * (SCH_DICHTE[wf.id] || 1) * (G.funken > 0 ? 1.35 : 1);
    var lt = SCH_LAUT[wf.id] || 0.45, breit = Math.min(0.6, truppRadius(n) * 0.8);
    while (schussAkku >= 1) {
      schussAkku -= 1;
      var pan = G.tr.x * 0.7 + (Math.random() - 0.5) * breit, wann = Math.random() * 0.035;
      schussSpielen(wf.id, pan, lt, wann);
      if (n > 15 && Math.random() < 0.3) schussSpielen(wf.id, pan + (Math.random() - 0.5) * 0.3, lt * 0.7, wann + 0.017 + Math.random() * 0.03);
    }
  }
  function stampf(vol, wann) { sinus(74 + Math.random() * 12, 0.11, 'sine', vol, wann, 46); knall(vol * 0.55, 0.06, 600, wann); }
  function schritteTon(G, dt) {   /* leises Stampfen im Gleichschritt – ab 20 Schützen ein Trampeln */
    if (G.phase !== 'lauf' || G.v < 0.3 || G.tr.n <= 0 || !S.einst.ton) return;
    schrittUhr += dt * 3.2 * Math.min(1.3, G.v / (G.vSoll || G.v));
    if (schrittUhr < 1) return;
    schrittUhr -= 1; var n = G.tr.n, v = 0.045 * Math.min(1.6, 0.6 + Math.pow(n, 0.3) * 0.25);
    stampf(v, 0); if (n >= 20) { stampf(v * 0.6, 0.02 + Math.random() * 0.03); stampf(v * 0.45, 0.05 + Math.random() * 0.04); }
  }
  var klang = {
    knall: function () { if (darf('knall', 55)) { knall(0.24, 0.15, 2600 + Math.random() * 1500); sinus(150, 0.09, 'sine', 0.14, 0, 60); } },
    bumm: function () { if (darf('bumm', 90)) { knall(0.48, 0.4, 1000); sinus(115, 0.32, 'sine', 0.34, 0, 42); knister(5, 0.35, 0.07, 0.06); } },
    fass: function () { knall(0.85, 0.75, 1500); knall(0.5, 1.3, 420, 0.04); sinus(85, 0.7, 'sine', 0.55, 0, 28); knister(12, 0.9, 0.09, 0.12); },
    schuss: function (w) { schussSpielen(w, 0, SCH_LAUT[w] || 0.45, 0); },   /* ein einzelner echter Schuss */
    kanone: function () {   /* Kanone: tiefer Wumms, Rumpeln, dann Pfeifen der Kugel */
      knall(0.7, 0.55, 700); sinus(62, 0.5, 'sine', 0.55, 0, 30); knall(0.25, 0.9, 300, 0.05); sinus(1500, 0.55, 'sine', 0.03, 0.25, 500);
    },
    einschlag: function () { if (darf('einschlag', 120)) { knall(0.65, 0.6, 1300); sinus(70, 0.45, 'sine', 0.45, 0, 32); knister(7, 0.5, 0.08, 0.08); } },
    kanoneNeu: function () { [196, 262, 330, 392].forEach(function (f, i) { sinus(f, 0.2, 'square', 0.05, i * 0.08); }); knall(0.3, 0.3, 900, 0.32); sinus(70, 0.4, 'sine', 0.35, 0.32, 40); },
    tausch: function () { if (darf('tausch', 300)) { sinus(700, 0.07, 'triangle', 0.05, 0, 1100); sinus(1100, 0.07, 'triangle', 0.05, 0.06, 700); } },
    glas: function () { knall(0.12, 0.25, 7500); for (var i = 0; i < 5; i++) sinus(2500 + Math.random() * 2500, 0.12, 'sine', 0.025, i * 0.03); },
    mauer: function () { knall(0.8, 1.1, 900); knall(0.4, 0.6, 2400, 0.05); sinus(55, 0.9, 'sine', 0.5, 0, 30); knister(14, 0.9, 0.1, 0.1); },   /* Mauer stürzt ein: Poltern und Bröckeln */
    walze: function () { knall(0.55, 0.6, 700); sinus(70, 0.5, 'sine', 0.4, 0, 35); knister(8, 0.5, 0.08, 0.05); },
    hinterhalt: function () { sinus(520, 0.1, 'square', 0.05, 0, 700); sinus(700, 0.14, 'square', 0.05, 0.1, 900); knall(0.15, 0.2, 3000, 0.02); },
    befreit: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { sinus(f, 0.18, 'triangle', 0.12, i * 0.06); }); knall(0.25, 0.25, 1800); },
    rollen: function () { if (darf('rollen', 900)) { knall(0.12, 0.9, 260); sinus(48, 0.9, 'sine', 0.12, 0, 40); } },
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
  function zeigeOv(art, html) { if (startBild && art !== 'willkommen' && art !== 'pause') { var sb0 = startBild; startBild = null; sb0.zu(true); } ovArt = art; ovEl.innerHTML = '<div class="bb-box">' + html + '</div>'; ovEl.hidden = false; }
  function hideOv() { ovEl.hidden = true; ovEl.innerHTML = ''; ovArt = ''; }
  function toast(t) { toastEl.textContent = t; toastEl.classList.add('bb-zeig'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('bb-zeig'); }, 2200); }

  /* ---- Effekte: Funken, Feuerbälle, Rauch, Druckwellen, Lichter – und Feuerwerk am Himmel ---- */
  var fx = [], himmel = [], himmelLicht = [], sterne = [], flocken = [], baelle = [], rauch = [], ringe = [], lichter = [], flecken = [], truemmer = [], blitzLinien = [];
  var blitz = 0, ruck = 0, mundLicht = 0;
  for (var si = 0; si < 90; si++) sterne.push({ x: Math.random(), y: Math.random(), r: 0.5 + Math.random() * 1.3, p: Math.random() * 6 });
  for (si = 0; si < 70; si++) flocken.push({ x: Math.random(), y: Math.random(), v: 0.04 + Math.random() * 0.08, r: 1 + Math.random() * 2 });
  function jetztDist() { return seite === 'spiel' && G ? G.dist : M ? M.dist : 0; }
  function schuetteln(k) { if (S.einst.wackeln) ruck = Math.max(ruck, k); }
  function effekteLeeren() { fx.length = 0; himmel.length = 0; himmelLicht.length = 0; baelle.length = 0; rauch.length = 0; ringe.length = 0; lichter.length = 0; flecken.length = 0; truemmer.length = 0; blitzLinien.length = 0; blitz = 0; ruck = 0; mundLicht = 0; for (var k in HL) delete HL[k]; geister.length = 0; }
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
    if (art === 'mauer' || art === 'walze') {   /* Steinchen und Staub spritzen ab */
      if (Math.random() < 0.35 && truemmer.length < 50) { var fm = art === 'mauer' ? mauerFarben(G ? weltVon(G) : 0) : walzeFarben(G ? weltVon(G) : 0); truemmerWerfen(x, z - 0.05, Math.max(0.1, h * 0.6), 2, [fm[0], fm[1]], 1.1); }
      if (Math.random() < 0.15 && rauch.length < 90) rauchWolke(x, z - 0.05, Math.max(0.1, h * 0.5), 1, 0.4);
    }
    var wE = G ? WELTEN[weltVon(G)] : WELTEN[0], erde = [wE.b[0], wE.st[0], mx(wE.b[1], '#000000', 0.4)];   /* Erdbrocken in den Farben der Welt */
    if (w === 'granate') { if (baelle.length < 70) boom(x, z, Math.max(0.1, h), '#ffb03a', 12, 1.8, 'kanone'); if (Math.random() < 0.5) truemmerWerfen(x, z, 0.05, 4, erde, 1.4); klang.bumm(); return; }   /* Granate: Feuerball, Rauch, Erdbrocken */
    if (w === 'moerser') {   /* Mörser: schlägt von oben ein – großer Feuerball, Druckwelle, viel Dreck */
      if (baelle.length < 70) boom(x, z, 0.1, '#ffb03a', 16, 2.2, 'kanone');
      truemmerWerfen(x, z, 0.05, 7, erde, 2); if (rauch.length < 120) rauchWolke(x, z, 0.3, 2, 1.6);
      if (flecken.length < 30 && Math.random() < 0.3) flecken.push({ X: x, Z: z + jetztDist(), r: 0.35 });   /* Krater */
      klang.bumm(); return;
    }
    if (w === 'bazooka') { if (baelle.length < 70) boom(x, z, h, '#ff8a3a', 12, 1.6, 'kanone'); klang.bumm(); return; }
    if (w === 'salve') { if (fx.length < 1100) funken(x, z, h, 'hsl(' + Math.floor(Math.random() * 360) + ',100%,62%)', 7, 0.8, '#ffffff'); if (baelle.length < 60) baelle.push({ x: x, z: z, h: h, r: 0.07, life: 0.14, max: 0.14, v: Math.floor(Math.random() * 3) }); if (Math.random() < 0.4) klang.plopp(); return; }
    if (w === 'flammen') { if (fx.length < 1100) funken(x, z, 0.1, '#ff9a30', 5, 0.8, '#ffe070'); if (baelle.length < 60 && Math.random() < 0.4) baelle.push({ x: x, z: z, h: 0.12, r: 0.1, life: 0.2, max: 0.2, v: Math.floor(Math.random() * 3) }); return; }
    if (w === 'schrot') { if (fx.length < 1100) funken(x, z, h, '#ffb040', 4, 0.7, '#ffffff'); return; }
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
    },
    kanone: function (i, x, z) {   /* Kanone feuert: Rückstoß, Mündungsfeuer, Rauch, Staub am Boden */
      if (!G) return;
      var kz = kanZustand(G, i), seite = i % 2 ? 1 : -1, wx = kanX(G, i), wz = kanZ(i), mx0 = wx - seite * 0.155;
      kz.rueck = 1; kz.blitz = 0.12;
      if (rauch.length < 120) { rauchWolke(mx0, wz + 0.1, 0.24, 3, 0.8); rauchWolke(wx, wz, 0.02, 2, 0.6); }
      if (lichter.length < 40) lichter.push({ x: mx0, z: wz + 0.2, r: 0.7, life: 0.2, max: 0.2, f: '#ffb050' });
      if (fx.length < 1000) funken(mx0, wz + 0.15, 0.24, '#ffc060', 8, 0.9, '#ffffff');
      klang.kanone(); schuetteln(0.18);
    },
    einschlag: function (x, z) {   /* Kanonenkugel schlägt ein: Feuerball, Krater, Erdbrocken in den Farben der Welt */
      var w = G ? WELTEN[weltVon(G)] : WELTEN[0];
      baelle.push({ x: x, z: z, h: 0.05, r: 0.24, life: 0.34, max: 0.34, v: Math.floor(Math.random() * 3) });
      rauchWolke(x, z, 0.05, 4, 1.6); funken(x, z, 0.1, '#ffb03a', fx.length > 900 ? 6 : 18, 1.6, '#ffffff');
      lichter.push({ x: x, z: z, r: 0.9, life: 0.32, max: 0.32, f: '#ff9a40' }); ringe.push({ x: x, z: z, r: 0.08, vr: 3.6, life: 0.45, max: 0.45, f: '#ffe2b0' });
      if (flecken.length < 30) flecken.push({ X: x, Z: z + jetztDist(), r: 0.5 });
      truemmerWerfen(x, z, 0.05, 9, [w.b[0], w.st[0], mx(w.b[1], '#000000', 0.4)], 2.2);
      blitz = Math.max(blitz, 0.18); schuetteln(0.3); klang.einschlag();
    },
    mauer: function (d, crash) {   /* Mauer bricht zusammen: Steine fliegen, Staubwolke über die ganze Breite */
      var w = G ? WELTEN[weltVon(G)] : WELTEN[0], st = mauerFarben(G ? weltVon(G) : 0), z = Math.max(0.3, d.z);
      for (var j = -2; j <= 2; j++) { rauchWolke(j * 0.4, z, 0.15, 2, 1.3); }
      if (truemmer.length > 20) truemmer.length = 20;   /* Platz für die Mauersteine */
      for (j = -2; j <= 2; j++) truemmerWerfen(j * 0.4, z, 0.2, 7, [st[0], st[1], st[2]], crash ? 1.6 : 2.4);
      lichter.push({ x: 0, z: z, r: 1.4, life: 0.35, max: 0.35, f: '#ffd0a0' }); ringe.push({ x: 0, z: z, r: 0.2, vr: 4, life: 0.5, max: 0.5, f: '#e8dcc8' });
      blitz = Math.max(blitz, 0.25); schuetteln(crash ? 0.8 : 0.55); wackeln(60);
      if (flecken.length < 30) flecken.push({ X: 0, Z: z + jetztDist(), r: 0.9 });
      if (!crash) toast('🏰 ¡Muro derribado!');
    },
    walze: function (d, crash) {   /* Walze zerbricht in Stücke */
      var f = walzeFarben(G ? weltVon(G) : 0), z = Math.max(0.2, d.z);
      rauchWolke(d.x, z, 0.1, 3, 1); truemmerWerfen(d.x, z, 0.12, 12, [f[0], f[1], f[2]], 2);
      if (!crash) { baelle.push({ x: d.x, z: z, h: 0.12, r: 0.14, life: 0.22, max: 0.22, v: 0 }); funken(d.x, z, 0.15, '#ffd080', 10, 1.2, '#ffffff'); }
      schuetteln(crash ? 0.6 : 0.3); if (crash) wackeln(50);
    },
    scherben: function (g, wahl, t) {   /* durchs Tor: das Glas zerspringt in blaue oder rote Splitter */
      var gut = torGut(t), farben = gut ? ['#8fdcff', '#4dc3ff', '#ffffff'] : ['#ff8a7a', '#ff3a3a', '#ffd0c8'], x0 = wahl === 'l' ? (g.mx - 0.97) / 2 + 0.0 : (g.mx + 0.97) / 2;
      for (var j = 0; j < 14 && truemmer.length < 56; j++) truemmer.push({ x: x0 + (Math.random() - 0.5) * 0.8, z: 0.5 + Math.random() * 0.4, h: 0.1 + Math.random() * 0.5, vx: (Math.random() - 0.5) * 1.6, vz: 0.5 + Math.random() * 1.4, vh: 1 + Math.random() * 2, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 16, life: 0.8 + Math.random() * 0.4, f: farben[j % 3], gr: 0.02 + Math.random() * 0.025 });   /* Splitter fliegen nach vorn weg, nicht in die Kamera */
      if (fx.length < 1000) funken(x0, 0.3, 0.4, farben[0], 16, 1.2, '#ffffff');
      klang.glas();
    },
    tot: function (e) {   /* getroffener Grummel verschwindet nicht einfach: er hüpft hoch, dreht sich und schrumpft weg */
      if (geister.length < 44 && e.z < 40) geister.push({ t: e.t, w: G ? weltVon(G) : 0, x: e.x, z: e.z, life: 0.32, max: 0.32, dir: Math.random() < 0.5 ? -1 : 1 });
    },
    prall: function (e) {   /* Grummel prallt in die Truppe: Gerangel mit Staub – der Grummel fliegt auch davon */
      if (!G) return;
      var gfl = 0; for (var fi = 0; fi < flieger.length; fi++) if (flieger[fi].t) gfl++;
      if (flieger.length < 64 && gfl < 16 && Math.random() < 0.6) { var dir = e.x < G.tr.x ? -1 : 1; flieger.push({ t: e.t, w: weltVon(G), x: e.x, z: Math.max(0.2, e.z), h: 0.05, vx: dir * (0.8 + Math.random() * 1.2), vz: 1.4 + Math.random() * 1.4, vh: 2.2 + Math.random() * 1.2, rot: 0, vr: dir * (7 + Math.random() * 8), life: 0.75 }); }
      if (rauch.length < 110 && Math.random() < 0.7) rauchWolke(e.x, Math.max(0.15, e.z), 0.1, 1, 0.45 + TYP[e.t].gr * 0.15);
      if (lichter.length < 40) lichter.push({ x: e.x, z: Math.max(0.15, e.z), r: 0.3, life: 0.18, max: 0.18, f: '#fff0c0' });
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
    if (e.spring) y -= Math.abs(Math.sin(zeit * 14 + e.ph)) * s * 0.35;   /* springt aus dem Gebüsch */
    cx.drawImage(bild, x - w / 2, y - w * 0.93, w, w);
    if (e.lauer) {   /* versteckt im Busch: nur die Augen leuchten */
      var bf = mx(WELTEN[welt].b[0], '#1a4a1a', 0.55), a1 = cx.globalAlpha; cx.fillStyle = bf;
      ellipse(cx, x - w * 0.3, y - w * 0.25, w * 0.42, w * 0.36); ellipse(cx, x + w * 0.3, y - w * 0.22, w * 0.42, w * 0.34); ellipse(cx, x, y - w * 0.45, w * 0.46, w * 0.4);
      cx.fillStyle = mx(bf, '#ffffff', 0.15); ellipse(cx, x - w * 0.12, y - w * 0.62, w * 0.2, w * 0.12);
      cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a1 * (0.7 + 0.3 * Math.sin(zeit * 3 + e.ph)); var gs = Math.max(3, w * 0.16);
      cx.drawImage(glutBild('#ffe060'), x - w * 0.14 - gs / 2, y - w * 0.5 - gs / 2, gs, gs); cx.drawImage(glutBild('#ffe060'), x + w * 0.1 - gs / 2, y - w * 0.5 - gs / 2, gs, gs);
      cx.globalAlpha = a1; cx.globalCompositeOperation = 'source-over';
      return;
    }
    if (e.spring && w > 14) { var fs0 = clamp(w * 0.5, 10, 34); cx.font = '900 ' + fs0 + 'px ' + SCHRIFT; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#ffd23f'; cx.strokeStyle = 'rgba(0,0,0,.7)'; cx.lineWidth = 3; cx.strokeText('!', x, y - w * 1.1); cx.fillText('!', x, y - w * 1.1); }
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
  /* Torrahmen je Welt: Holz mit Lampions, Sandstein mit Fackeln, Eis mit Zapfen, Lava, Zuckerstangen, Neon, Herbstlaub, Glühbirnen, Schwebe-Ringe, Kristalle */
  var TOR_STIL = ['holz', 'fackel', 'eis', 'lava', 'zucker', 'neon', 'laub', 'birnen', 'ring', 'kristall'];
  function torPfosten(px, y, hoch, pw, fa, stil, k) {
    var a0 = cx.globalAlpha, top = y - hoch - pw * 0.4, gs;
    if (stil === 'zucker') {   /* rot-weiße Zuckerstange */
      cx.fillStyle = '#ffffff'; rundRect(px - pw / 2, top, pw, hoch + pw * 0.4, pw * 0.45); cx.fill();
      cx.save(); cx.beginPath(); cx.rect(px - pw / 2, top, pw, hoch + pw * 0.4); cx.clip(); cx.strokeStyle = '#e8283a'; cx.lineWidth = pw * 0.45; cx.beginPath();
      for (var yy = top - pw * 2; yy < y + pw; yy += pw * 1.4) { cx.moveTo(px - pw, yy + pw); cx.lineTo(px + pw, yy - pw * 0.2); } cx.stroke(); cx.restore();
      cx.strokeStyle = '#ffffff'; cx.lineWidth = pw; cx.lineCap = 'round'; cx.beginPath(); if (k) cx.arc(px - pw * 0.9, top, pw * 0.9, 0, Math.PI, true); else cx.arc(px + pw * 0.9, top, pw * 0.9, Math.PI, Math.PI * 2, false); cx.stroke(); cx.lineCap = 'butt'; return;
    }
    var col = stil === 'holz' || stil === 'laub' ? '#8a5a2a' : stil === 'fackel' ? '#d8b070' : stil === 'eis' ? '#cfe8f8' : stil === 'lava' ? '#3a2a28' : stil === 'neon' ? '#2a2a3a' : stil === 'ring' ? '#4a4a7a' : stil === 'kristall' ? '#5ac8e0' : '#c8d0dc';
    cx.fillStyle = zyl(cx, px - pw / 2, px + pw / 2, col); rundRect(px - pw / 2, top, pw, hoch + pw * 0.4, pw * (stil === 'kristall' ? 0.1 : 0.45)); cx.fill();
    cx.globalCompositeOperation = 'lighter';
    if (stil === 'fackel') {   /* Fackel mit flackernder Flamme */
      gs = pw * (3.4 + Math.sin(zeit * 17 + px) * 0.5 + Math.random() * 0.4); cx.globalAlpha = a0; cx.drawImage(feuerballBild(Math.floor(zeit * 8 + px) % 3), px - gs / 2, top - gs * 0.75, gs, gs);
    } else if (stil === 'lava') {
      cx.strokeStyle = 'rgba(255,110,30,' + (0.6 + 0.3 * Math.sin(zeit * 3 + px)) + ')'; cx.lineWidth = Math.max(1, pw * 0.18); cx.beginPath(); cx.moveTo(px - pw * 0.2, top + hoch * 0.2); cx.lineTo(px + pw * 0.15, top + hoch * 0.45); cx.lineTo(px - pw * 0.1, top + hoch * 0.8); cx.stroke();
      gs = pw * 2.6; cx.globalAlpha = a0 * 0.9; cx.drawImage(glutBild('#ff6a1a'), px - gs / 2, top - gs / 2, gs, gs);
    } else if (stil === 'neon') {
      cx.strokeStyle = k ? '#ff3df0' : '#3df0ff'; cx.globalAlpha = a0 * (0.75 + 0.25 * Math.sin(zeit * 9 + px)); cx.lineWidth = Math.max(1.5, pw * 0.3); cx.beginPath(); cx.moveTo(px, top + pw * 0.3); cx.lineTo(px, y - pw * 0.2); cx.stroke();
      gs = pw * 3; cx.drawImage(glutBild(k ? '#ff3df0' : '#3df0ff'), px - gs / 2, top - gs / 2, gs, gs);
    } else if (stil === 'holz' || stil === 'birnen') {   /* Lampion oben */
      gs = pw * 2.8; cx.globalAlpha = a0 * (0.8 + 0.2 * Math.sin(zeit * 5 + px)); cx.drawImage(glutBild(stil === 'birnen' ? '#fff0a0' : '#ff9a4a'), px - gs / 2, top - gs / 2, gs, gs);
    } else if (stil === 'laub') {
      gs = pw * 2.6; cx.globalAlpha = a0 * 0.85; cx.drawImage(glutBild('#ffa030'), px - gs / 2, top - gs / 2, gs, gs);
    } else { gs = pw * 2.6; cx.globalAlpha = a0 * (0.8 + 0.2 * Math.sin(zeit * 6)); cx.drawImage(glutBild(stil === 'eis' || stil === 'kristall' ? '#bff4ff' : stil === 'ring' ? '#c0a0ff' : fa), px - gs / 2, top - gs / 2, gs, gs); }
    cx.globalAlpha = a0; cx.globalCompositeOperation = 'source-over';
    if (stil === 'holz') { cx.fillStyle = '#e8402a'; ellipse(cx, px, top - pw * 0.2, pw * 0.75, pw * 0.85); cx.fillStyle = '#ffd23f'; cx.fillRect(px - pw * 0.45, top - pw * 1.05, pw * 0.9, pw * 0.2); }   /* roter Lampion */
    if (stil === 'laub') { cx.fillStyle = '#e07a2a'; ellipse(cx, px, top - pw * 0.25, pw * 0.85, pw * 0.7); cx.fillStyle = '#2a1a0a'; cx.fillRect(px - pw * 0.4, top - pw * 0.4, pw * 0.22, pw * 0.2); cx.fillRect(px + pw * 0.18, top - pw * 0.4, pw * 0.22, pw * 0.2); }   /* Kürbis */
    if (stil === 'kristall') { cx.fillStyle = 'rgba(200,250,255,.85)'; cx.beginPath(); cx.moveTo(px - pw * 0.6, top + pw * 0.3); cx.lineTo(px, top - pw * 1.6); cx.lineTo(px + pw * 0.6, top + pw * 0.3); cx.closePath(); cx.fill(); }
    if (stil === 'ring') { cx.strokeStyle = 'rgba(200,170,255,.8)'; cx.lineWidth = Math.max(1, pw * 0.2); cx.beginPath(); cx.ellipse(px, top + Math.sin(zeit * 3 + px) * pw * 0.3, pw * 1.1, pw * 0.4, 0, 0, 6.2832); cx.stroke(); }
  }
  function torZeichnen(g) {
    var z = g.z, f = fz(z), y = yz(z), hoch = 0.62 * P.sc0 * f, pw = Math.max(2, hoch * 0.075), a0 = cx.globalAlpha, stil = TOR_STIL[G ? weltVon(G) % TOR_STIL.length : 0];
    var flipS = g.flip > 0 ? Math.abs(Math.cos(Math.PI * (1 - g.flip / 0.35))) : 1;
    [['l', -0.97, g.mx - 0.03], ['r', g.mx + 0.03, 0.97]].forEach(function (s, k) {
      var t = g[s[0]], x1 = xz(s[1], z), x2 = xz(s[2], z), w = x2 - x1, gut = torGut(t), gew = g.done && g.wahl === s[0];
      cx.globalAlpha = a0 * (g.done ? (gew ? 0.25 : 0.12) : 1);
      var fa = t.a === 'wuerfel' ? '#a050ff' : t.a === 'kanone' ? '#ff8a1a' : gut ? '#2a8cff' : '#ff3a3a', fd = t.a === 'wuerfel' ? '#3a0a8a' : t.a === 'kanone' ? '#8a3a00' : gut ? '#0a3a9a' : '#8a0a14';
      cx.save(); if (flipS < 1) { var mxx = (x1 + x2) / 2; cx.translate(mxx, 0); cx.scale(Math.max(0.05, flipS), 1); cx.translate(-mxx, 0); }   /* Tausch-Tor dreht sich um */
      var gg = cx.createLinearGradient(0, y - hoch, 0, y); gg.addColorStop(0, rgba(mx(fa, '#ffffff', 0.25), 0.72)); gg.addColorStop(0.5, rgba(fa, 0.5)); gg.addColorStop(1, rgba(fd, 0.62));
      cx.fillStyle = gg; cx.fillRect(x1, y - hoch, w, hoch);
      var sp = ((zeit * 0.45 + g.ph * 0.2 + k * 0.3) % 1.8) - 0.4;   /* Lichtschimmer wandert übers Glas */
      cx.save(); cx.beginPath(); cx.rect(x1, y - hoch, w, hoch); cx.clip();
      cx.fillStyle = 'rgba(255,255,255,.15)'; cx.beginPath(); cx.moveTo(x1 + w * 0.1, y - hoch); cx.lineTo(x1 + w * 0.3, y - hoch); cx.lineTo(x1 + w * 0.14, y); cx.lineTo(x1 - w * 0.02 + 1, y); cx.closePath(); cx.fill();
      cx.fillStyle = 'rgba(255,255,255,.22)'; cx.beginPath(); cx.moveTo(x1 + w * sp, y - hoch); cx.lineTo(x1 + w * (sp + 0.08), y - hoch); cx.lineTo(x1 + w * (sp - 0.1), y); cx.lineTo(x1 + w * (sp - 0.18), y); cx.closePath(); cx.fill();
      if (g.puls > 0 && !g.done) { cx.fillStyle = 'rgba(255,255,255,' + g.puls * 1.5 + ')'; cx.fillRect(x1, y - hoch, w, hoch); }   /* blitzt kurz auf, wenn du es triffst */
      cx.restore();
      var bh = Math.max(3, hoch * 0.12), bgr = cx.createLinearGradient(0, y - hoch - bh * 0.5, 0, y - hoch + bh * 0.5);
      bgr.addColorStop(0, mx(fa, '#ffffff', 0.55)); bgr.addColorStop(0.5, fa); bgr.addColorStop(1, fd); cx.fillStyle = bgr; rundRect(x1 - pw * 0.3, y - hoch - bh * 0.5, w + pw * 0.6, bh, bh * 0.3); cx.fill();
      if (stil === 'eis') { cx.fillStyle = 'rgba(220,245,255,.9)'; for (var ic = 0; ic < 7; ic++) { var ixx = x1 + w * (0.08 + ic * 0.14), il = bh * (0.8 + ((ic * 37) % 5) * 0.25); cx.beginPath(); cx.moveTo(ixx - bh * 0.25, y - hoch + bh * 0.45); cx.lineTo(ixx, y - hoch + bh * 0.45 + il); cx.lineTo(ixx + bh * 0.25, y - hoch + bh * 0.45); cx.closePath(); cx.fill(); } }
      if (stil === 'birnen' || stil === 'neon') {   /* Lauflicht-Glühbirnen am oberen Balken */
        cx.globalCompositeOperation = 'lighter';
        for (var lb = 0; lb < 8; lb++) { var an = (Math.floor(zeit * 8) + lb) % 3 === 0, lgs = bh * (an ? 1.5 : 0.8); cx.globalAlpha = a0 * (an ? 1 : 0.4); cx.drawImage(glutBild(stil === 'neon' ? (lb % 2 ? '#ff3df0' : '#3df0ff') : '#fff0a0'), x1 + w * (lb + 0.5) / 8 - lgs / 2, y - hoch - lgs / 2, lgs, lgs); }
        cx.globalAlpha = a0 * (g.done ? (gew ? 0.25 : 0.12) : 1); cx.globalCompositeOperation = 'source-over';
      }
      torPfosten(x1, y, hoch, pw, fa, stil, 0); torPfosten(x2, y, hoch, pw, fa, stil, 1);
      var wack = g.done ? 1 : 1 + 0.035 * Math.sin(zeit * 5 + k * 2 + g.ph);   /* die Zahl wippt leicht */
      var fs = clamp(hoch * 0.36 * (g.puls > 0 ? 1.12 : 1) * wack, 9, 80), txt = t.a === 'kanone' ? '+1' : torText(t), mxp = (x1 + x2) / 2, myp = y - hoch * 0.5;
      if (t.a === 'wuerfel' && !g.done) txt = '🎲 ' + ['?', '!', '?', '★'][Math.floor(zeit * 3 + k) % 4];
      cx.font = '900 ' + fs + 'px ' + SCHRIFT; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round';
      var txo = t.a === 'kanone' ? fs * 0.55 : 0;
      cx.fillStyle = 'rgba(0,0,0,.35)'; cx.fillText(txt, mxp + txo + fs * 0.05, myp + fs * 0.08);
      cx.lineWidth = Math.max(2, fs * 0.12); cx.strokeStyle = fd; cx.strokeText(txt, mxp + txo, myp); cx.fillStyle = '#ffffff'; cx.fillText(txt, mxp + txo, myp);
      if (t.a === 'kanone') { var kk = fs * 1.4; cx.drawImage(kanoneSeiteBild(), mxp - fs * 0.6 - kk * 0.65, myp - kk * 0.62, kk * 1.2, kk); if (fs > 18) { cx.font = '800 ' + Math.max(9, fs * 0.3) + 'px ' + SCHRIFT; cx.fillStyle = 'rgba(255,255,255,.9)'; cx.fillText('Cañón', mxp, y - hoch * 0.16); } }
      if ((t.a === 'plus' || t.a === 'minus') && !g.done && fs > 20) { cx.font = '800 ' + Math.max(9, fs * 0.3) + 'px ' + SCHRIFT; cx.fillStyle = 'rgba(255,255,255,.88)'; cx.fillText('¡dispárale!', mxp, y - hoch * 0.16); }
      if (t.a === 'wuerfel' && !g.done && fs > 20) { cx.font = '800 ' + Math.max(9, fs * 0.3) + 'px ' + SCHRIFT; cx.fillStyle = 'rgba(255,255,255,.9)'; cx.fillText('¡Sorpresa!', mxp, y - hoch * 0.16); }
      cx.restore();
    });
    if (!g.done && (g.beweg === 'pendel' || g.beweg === 'tausch')) {   /* Hinweis oben in der Mitte: ↔ wandert, ⇄ tauscht */
      var hx = xz(g.mx, z), hfs = clamp(hoch * 0.22, 9, 40); cx.globalAlpha = a0;
      cx.fillStyle = 'rgba(20,10,40,.8)'; rundRect(hx - hfs * 0.8, y - hoch - hfs * 1.6, hfs * 1.6, hfs * 1.25, hfs * 0.4); cx.fill();
      cx.font = '900 ' + hfs + 'px ' + SCHRIFT; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#ffd23f'; cx.fillText(g.beweg === 'pendel' ? '↔' : '⇄', hx, y - hoch - hfs * 0.95);
    }
    cx.globalAlpha = a0;
  }
  function dingZeichnen(d) {
    if (d.art === 'mauer') { mauerZeichnen(d); return; }
    if (d.art === 'walze') { walzeZeichnen(d); return; }
    var f = fz(d.z), s = 0.24 * P.sc0 * f, x = xz(d.x, d.z), y = yz(d.z), a0 = cx.globalAlpha;
    if (d.kaefig) {   /* Käfig: die Gefangenen hüpfen und winken */
      var kw = s * 1.5, kh = kw * 150 / 140, hb = Math.abs(Math.sin(zeit * 6 + d.x * 5)) * s * 0.03;
      cx.drawImage(kaefigBild(), x - kw / 2, y - kh * 0.95 - hb, kw, kh);
      var kfs = clamp(s * 0.4, 8, 56), kt = '🔓 +' + d.wert, kly = y - kh * 1.02;
      cx.font = '900 ' + kfs + 'px ' + SCHRIFT; var ktw = cx.measureText(kt).width + kfs * 0.9, kgb = cx.createLinearGradient(0, kly - kfs * 0.65, 0, kly + kfs * 0.65);
      kgb.addColorStop(0, '#7ac0ff'); kgb.addColorStop(1, '#1a4ea8'); cx.fillStyle = kgb; rundRect(x - ktw / 2, kly - kfs * 0.65, ktw, kfs * 1.3, kfs * 0.55); cx.fill();
      cx.strokeStyle = 'rgba(255,255,255,.6)'; cx.lineWidth = Math.max(1, kfs * 0.06); cx.stroke();
      cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(kt, x, kly + kfs * 0.05);
      if (d.z < 22 && kfs > 13 && Math.sin(zeit * 2 + d.x) > 0.2) { cx.font = '800 ' + kfs * 0.62 + 'px ' + SCHRIFT; cx.fillStyle = '#fff'; cx.strokeStyle = 'rgba(0,0,0,.6)'; cx.lineWidth = 3; cx.strokeText('¡Socorro!', x + kw * 0.5, y - kh * 0.75); cx.fillText('¡Socorro!', x + kw * 0.5, y - kh * 0.75); }
      if (d.hp < d.max) { cx.fillStyle = 'rgba(0,0,0,.5)'; cx.fillRect(x - kw * 0.4, y - kh * 0.2, kw * 0.8, Math.max(2, s * 0.07)); cx.fillStyle = '#ffd23f'; cx.fillRect(x - kw * 0.4, y - kh * 0.2, kw * 0.8 * (1 - d.hp / d.max), Math.max(2, s * 0.07)); }
      return;
    }
    if (d.art === 'fass') {
      var h = s * 1.3; cx.drawImage(fassBild(), x - s / 2, y - h * (123 / 130), s, h);
      if (Math.sin(zeit * 7 + d.x * 9) > 0.2) { var gs = s * 0.55; cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a0 * 0.9; cx.drawImage(glutBild('#ff3a2a'), x + s * 0.1 - gs / 2, y - h * 0.86 - gs / 2, gs, gs); cx.globalAlpha = a0; cx.globalCompositeOperation = 'source-over'; }
    } else if (d.inhalt === 'waffe' && G && G.ws < G.wsMax && waffeBild(WAFFEN[G.ws + 1].id)) {   /* echte Waffe steht auf der Straße: abschießen, dann gehört sie dir */
      var nw = WAFFEN[G.ws + 1], gb2 = s * 1.9, gh2 = gb2 / 2, hw = gb2 * (0.12 + 0.04 * Math.sin(zeit * 3.4 + d.x * 7)), my = y - hw - gh2 * 0.55;
      schatten(cx, x, y - s * 0.02, gb2 * 0.4, gb2 * 0.07, 0.5 * a0);
      cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a0 * (0.5 + 0.2 * Math.sin(zeit * 5));
      cx.drawImage(weichBild('#ffc830'), x - gb2 * 0.75, my - gh2 * 0.95, gb2 * 1.5, gh2 * 1.9); cx.globalAlpha = a0; cx.globalCompositeOperation = 'source-over';
      cx.save(); cx.translate(x + (d.hp < d.max ? (Math.random() - 0.5) * s * 0.05 : 0), my); cx.rotate(Math.sin(zeit * 2.2 + d.x * 5) * 0.07);   /* wackelt beim Treffer */
      cx.drawImage(waffeBild(nw.id), -gb2 / 2, -gh2 / 2, gb2, gh2); cx.restore();
      var fs2 = clamp(s * 0.3, 8, 40), txt2 = '⬆ ' + (nw.k || nw.n), ly2 = my - gh2 * 0.62 - fs2 * 0.4;
      cx.font = '900 ' + fs2 + 'px ' + SCHRIFT; var tw2 = cx.measureText(txt2).width + fs2 * 1.1;
      var gg = cx.createLinearGradient(0, ly2 - fs2 * 0.65, 0, ly2 + fs2 * 0.65); gg.addColorStop(0, '#fff0a0'); gg.addColorStop(1, '#c8861a');
      cx.fillStyle = gg; rundRect(x - tw2 / 2, ly2 - fs2 * 0.65, tw2, fs2 * 1.3, fs2 * 0.6); cx.fill(); cx.strokeStyle = 'rgba(255,255,255,.7)'; cx.lineWidth = Math.max(1, fs2 * 0.07); cx.stroke();
      cx.fillStyle = '#3a1e00'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(txt2, x, ly2 + fs2 * 0.05);
      var bw2 = gb2 * 0.62, bh2 = Math.max(3, s * 0.08), by2 = ly2 + fs2 * 0.85;   /* wie viel noch fehlt */
      cx.fillStyle = 'rgba(0,0,0,.55)'; rundRect(x - bw2 / 2, by2, bw2, bh2, bh2 / 2); cx.fill();
      cx.fillStyle = '#ffd23f'; if (d.hp < d.max) { rundRect(x - bw2 / 2, by2, Math.max(bh2, bw2 * (1 - d.hp / d.max)), bh2, bh2 / 2); cx.fill(); }
    } else {
      var w2 = s * 1.05, eisen = d.inhalt === 'kanone', gold = d.inhalt === 'waffe', hoch = 0, neueW = gold && G && G.ws < G.wsMax, neueK = eisen && G && G.kan < BAL.kanMax;
      if (gold || eisen) {   /* goldene Waffen-Kiste / eiserne Kanonen-Kiste: schwebt, leuchtet und zeigt, was drin ist */
        hoch = w2 * (0.22 + 0.06 * Math.sin(zeit * 4 + d.x * 7)); w2 *= 1.1;
        schatten(cx, x, y - w2 * 0.02, w2 * 0.42, w2 * 0.09, 0.45 * a0);
        cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a0 * (0.45 + 0.15 * Math.sin(zeit * 5)); cx.drawImage(weichBild(eisen ? '#ff8a3a' : '#ffc830'), x - w2, y - w2 * 0.5 - hoch - w2 * 0.6, w2 * 2, w2 * 1.6); cx.globalAlpha = a0; cx.globalCompositeOperation = 'source-over';
      }
      cx.drawImage(kisteBild(eisen ? 'eisen' : gold), x - w2 / 2, y - w2 * 0.94 - hoch, w2, w2);
      var tr = d.inhalt === 'truppe' || (gold && !neueW) || (eisen && !neueK), fs = clamp(s * 0.4, 8, 56), txt = tr ? '+' + d.wert : neueK ? '    +1' : neueW ? '⬆' + WAFFEN[G.ws + 1].s : '🎆', ly = y - w2 * 1.1 - hoch;
      cx.font = '900 ' + fs + 'px ' + (tr || neueK ? SCHRIFT : EMO); var tw = cx.measureText(txt).width + fs * 0.9;
      var gb = cx.createLinearGradient(0, ly - fs * 0.65, 0, ly + fs * 0.65);
      if (eisen) { gb.addColorStop(0, '#b8c2d0'); gb.addColorStop(1, '#3a4250'); } else if (gold) { gb.addColorStop(0, '#fff0a0'); gb.addColorStop(1, '#c8861a'); } else { gb.addColorStop(0, tr ? '#7ac0ff' : '#d8a0ff'); gb.addColorStop(1, tr ? '#1a4ea8' : '#5a1a9a'); }
      cx.fillStyle = gb; rundRect(x - tw / 2, ly - fs * 0.65, tw, fs * 1.3, fs * 0.55); cx.fill();
      cx.strokeStyle = 'rgba(255,255,255,.6)'; cx.lineWidth = Math.max(1, fs * 0.06); cx.stroke();
      cx.fillStyle = tr && !gold ? '#ffffff' : gold && tr ? '#5a3000' : eisen ? '#ffffff' : '#000000'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(txt, x, ly + fs * 0.05);
      if (neueK) { var ki = fs * 1.15; cx.drawImage(kanoneSeiteBild(), x - tw / 2 + fs * 0.3, ly - ki * 0.6, ki * 1.2, ki); }   /* kleine Kanone im Schild */
      y -= hoch;
      if (d.hp < d.max) { cx.fillStyle = 'rgba(0,0,0,.5)'; cx.fillRect(x - w2 * 0.42, y - w2 * 0.86, w2 * 0.84, Math.max(2, s * 0.07)); cx.fillStyle = '#ffd23f'; cx.fillRect(x - w2 * 0.42, y - w2 * 0.86, w2 * 0.84 * (1 - d.hp / d.max), Math.max(2, s * 0.07)); }
    }
  }
  function nachtZeichnen(G) {   /* Nachtlauf: alles dunkel, nur rund um die Truppe Licht – Grummel-Augen leuchten im Dunkeln */
    var tx = xz(G.tr.x, 0), ty = yz(0) - P.sc0 * 0.15, r1 = Math.max(W, H) * 0.95, g = cx.createRadialGradient(tx, ty, P.sc0 * 0.2, tx, ty, r1);
    g.addColorStop(0, '#fff4dc'); g.addColorStop(0.16, '#8a90c8'); g.addColorStop(0.42, '#3a4280'); g.addColorStop(1, '#1a1e44');   /* Mondlicht: alles bläulich-dunkel, nur bei der Truppe warm */
    cx.globalCompositeOperation = 'multiply'; cx.fillStyle = g; cx.fillRect(-40, -40, W + 80, H + 80); cx.globalCompositeOperation = 'source-over';
    cx.globalCompositeOperation = 'lighter'; var gl = glutBild('#ffe060');
    for (var i = 0; i < G.gegner.length; i++) {
      var e = G.gegner[i]; if (e.tot || e.z > 40 || e.z < 0) continue;
      var f = fz(e.z), s = TYP[e.t].gr * 0.2 * P.sc0 * f * 1.15, x = xz(e.x, e.z), y = yz(e.z) - s * 0.55, gs = Math.max(3, s * 0.2);
      cx.globalAlpha = 0.65 + 0.35 * Math.sin(zeit * 4 + e.ph); cx.drawImage(gl, x - s * 0.14 - gs / 2, y - gs / 2, gs, gs); cx.drawImage(gl, x + s * 0.12 - gs / 2, y - gs / 2, gs, gs);
    }
    var lw = P.sc0 * (TV.R + 0.6); cx.globalAlpha = 0.22; cx.drawImage(weichBild('#ffd890'), tx - lw, ty - lw * 0.55, lw * 2, lw * 1.1);   /* Laternenschein der Truppe */
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  }
  function mauerZeichnen(d) {   /* Mauer quer über die Straße – bekommt Risse, je mehr du triffst */
    var w = G ? weltVon(G) : 0, z = Math.max(-0.2, d.z), f = fz(z), x1 = xz(-1.08, z), x2 = xz(1.08, z), y = yz(z), bw = x2 - x1, bh = bw * 110 / 480, a0 = cx.globalAlpha;
    schatten(cx, (x1 + x2) / 2, y, bw * 0.52, bh * 0.08, 0.5 * a0);
    cx.drawImage(mauerBild(w), x1, y - bh * 0.97, bw, bh);
    var kaputt = 1 - d.hp / d.max, rr0 = rng(Math.floor(d.ph * 1000)), n = Math.floor(kaputt * 14);
    if (n > 0) {   /* Risse */
      cx.strokeStyle = 'rgba(20,10,5,.75)'; cx.lineWidth = Math.max(1, bw * 0.004); cx.beginPath();
      for (var i = 0; i < n; i++) { var px = x1 + bw * (0.05 + rr0() * 0.9), py = y - bh * (0.15 + rr0() * 0.5); cx.moveTo(px, py); for (var j = 0; j < 3; j++) { px += (rr0() - 0.5) * bw * 0.05; py -= bh * (0.08 + rr0() * 0.1); cx.lineTo(px, py); } }
      cx.stroke();
    }
    if (d.z < 40) {   /* Kraft-Balken der Mauer */
      var lw = bw * 0.32, lh = Math.max(4, bh * 0.07), ly = y - bh * 1.12;
      cx.fillStyle = 'rgba(0,0,0,.55)'; rundRect(x1 + bw / 2 - lw / 2 - 2, ly - 2, lw + 4, lh + 4, lh / 2 + 2); cx.fill();
      cx.fillStyle = '#ff6a3a'; rundRect(x1 + bw / 2 - lw / 2, ly, Math.max(lh, lw * d.hp / d.max), lh, lh / 2); cx.fill();
      var fs = clamp(lh * 2.2, 10, 26); cx.font = fs + 'px ' + EMO; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('🏰', x1 + bw / 2 - lw / 2 - fs * 0.8, ly + lh / 2);
    }
  }
  function walzeZeichnen(d) {   /* Walze rollt auf dich zu: Rundholz, Schneerolle, Lavabrocken … */
    var w = G ? weltVon(G) : 0, F = walzeFarben(w), z = Math.max(-0.3, d.z), f = fz(z), xl = xz(d.x - 0.28, z), xr = xz(d.x + 0.28, z), yb = yz(z), r = 0.11 * P.sc0 * f, cyy = yb - r, a0 = cx.globalAlpha, i;
    if (r < 1) return;
    schatten(cx, (xl + xr) / 2, yb, (xr - xl) * 0.6, r * 0.35, 0.5 * a0);
    var g = cx.createLinearGradient(0, cyy - r, 0, cyy + r); g.addColorStop(0, mx(F[0], '#ffffff', 0.25)); g.addColorStop(0.35, F[0]); g.addColorStop(1, F[1]);
    cx.fillStyle = g; rundRect(xl, cyy - r, xr - xl, r * 2, r * 0.5); cx.fill();
    var dreh = zeit * 7 + d.x * 9;   /* Streifen wandern von oben nach unten – sie rollt auf dich zu */
    for (i = 0; i < 6; i++) {
      var th = (dreh + i * Math.PI / 3) % Math.PI, yy = cyy - Math.cos(th) * r * 0.95, al = Math.sin(th);
      if (F[3] === 'zucker') { cx.fillStyle = rgba(F[2], 0.85 * al); cx.fillRect(xl + r * 0.3, yy - r * 0.12, xr - xl - r * 0.6, r * 0.24 * al + 0.5); }
      else if (F[3] === 'lava') { cx.fillStyle = rgba(F[2], 0.9 * al); cx.fillRect(xl + (xr - xl) * (0.15 + (i * 0.13) % 0.6), yy - 1, (xr - xl) * 0.25, Math.max(1, r * 0.08)); }
      else if (F[3] === 'metall') { cx.fillStyle = rgba(i % 2 ? F[2] : '#000000', 0.6 * al); cx.fillRect(xl + r * 0.2, yy - 1, xr - xl - r * 0.4, Math.max(1, r * 0.1)); }
      else { cx.fillStyle = rgba(F[3] === 'schnee' || F[3] === 'eis' ? '#ffffff' : F[1], 0.55 * al); cx.fillRect(xl + r * 0.25, yy - 0.5, xr - xl - r * 0.5, Math.max(1, r * 0.07)); }
    }
    [xl, xr].forEach(function (ex, k) {   /* Stirnseiten mit Jahresringen */
      cx.fillStyle = mx(F[2], F[0], 0.35); cx.beginPath(); cx.ellipse(ex + (k ? -r * 0.12 : r * 0.12), cyy, r * 0.28, r * 0.98, 0, 0, 6.2832); cx.fill();
      if (F[3] === 'holz') { cx.strokeStyle = rgba(F[1], 0.6); cx.lineWidth = Math.max(0.8, r * 0.04); cx.beginPath(); cx.ellipse(ex + (k ? -r * 0.12 : r * 0.12), cyy, r * 0.15, r * 0.55, 0, 0, 6.2832); cx.stroke(); }
    });
    if (F[3] === 'lava') { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a0 * 0.5; var gl = (xr - xl) * 1.1; cx.drawImage(weichBild('#ff6a1a'), (xl + xr) / 2 - gl / 2, cyy - gl * 0.3, gl, gl * 0.6); cx.globalAlpha = a0; cx.globalCompositeOperation = 'source-over'; }
    if (d.hp < d.max) { var bw = (xr - xl) * 0.6, bh = Math.max(3, r * 0.18); cx.fillStyle = 'rgba(0,0,0,.55)'; cx.fillRect((xl + xr) / 2 - bw / 2, cyy - r * 1.45, bw, bh); cx.fillStyle = '#ffb03a'; cx.fillRect((xl + xr) / 2 - bw / 2, cyy - r * 1.45, bw * d.hp / d.max, bh); }
    if (d.z > 9 && d.z < 40) { var fs = clamp(r * 1.3, 10, 30); cx.font = fs + 'px ' + EMO; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('⚠️', (xl + xr) / 2, cyy - r * 2.1 - Math.abs(Math.sin(zeit * 6)) * fs * 0.3); }
    if (G && !G.pause && d.z < 14 && d.z > 0) { klang.rollen(); if (rauch.length < 100 && Math.random() < 0.08) rauchWolke(d.x + (Math.random() - 0.5) * 0.5, d.z + 0.15, 0.02, 1, 0.5); }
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
  var VMAX = 220, flieger = [], schwebe = [], geister = [],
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
          if (zeit < TV.geb[i] || flieger.length >= 50) continue;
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
      kanonenZeichnen(G, dt || 0, 0);   /* vordere Kanonen hinter der Truppe zeichnen */
      idx.length = 0; for (i = 0; i < m; i++) if (zeit >= TV.geb[i]) idx.push(i);
      idx.sort(function (a, b) { return TV.pz[b] - TV.pz[a]; });
      var funk = [];
      for (j = 0; j < idx.length; j++) {
        var k = idx[j], z = TV.pz[k], f = fz(z), alt = (zeit - TV.geb[k]) / 0.32, g = alt >= 1 ? 1 : Math.max(0, rausHuepf(alt));
        var s = P.sc0 * 0.19 * f * g, ph = zeit * (10 + (k % 5) * 0.22) + k * 1.9, x = xz(tr.x + TV.px[k], z), y = yz(z) - (FIG.ok ? 0 : Math.abs(Math.sin(ph)) * s * 0.05) - (alt < 1 ? Math.sin(alt * Math.PI) * P.sc0 * f * 0.14 : 0);
        if (s > 0.5) cx.drawImage(schuetzeBild(gold, Math.floor(ph / 6.2832 * 8), s * dpr < 80), x - s * 0.365, y - s * 0.955, s * 0.73, s);   /* jeder läuft in seinem eigenen Schritt */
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
    if (m > 0) kanonenZeichnen(G, dt || 0, 1);   /* hintere Kanonen davor */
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
  /* ---- Kanonen neben der Truppe: rollen an, Lunte glimmt, Rückstoß beim Schuss ---- */
  var KZ = { key: null, k: [] };
  function kanX(G, i) { var seite = i % 2 ? 1 : -1, reihe = i >> 1; return clamp(G.tr.x + seite * (TV.R + 0.2 + reihe * 0.1), -1.3, 1.3); }
  function kanZ(i) { return i >> 1 ? -0.16 : 0.1; }
  function kanZustand(G, i) {
    if (KZ.key !== G) { KZ.key = G; KZ.k.length = 0; }
    while (KZ.k.length <= i) KZ.k.push({ rueck: 0, rad: 0, neu: 1, blitz: 0 });
    return KZ.k[i];
  }
  function kanonenZeichnen(G, dt, reihe) {
    if (!G.kan) return;
    var spr = kanoneSeiteBild(), rad = radBild(), S0 = KAN_S;
    for (var i = 0; i < G.kan; i++) {
      if ((i >> 1) !== reihe) continue;
      var kz = kanZustand(G, i), seite = i % 2 ? 1 : -1, blick = -seite;   /* linke Kanone schaut nach rechts zur Mitte, rechte nach links */
      kz.neu = Math.max(0, kz.neu - dt * 1.6); kz.rueck = Math.max(0, kz.rueck - dt * 2.2); kz.blitz = Math.max(0, kz.blitz - dt);
      var ein = kz.neu * kz.neu, wx = kanX(G, i) + seite * ein * 0.7, wz = kanZ(i), f = fz(wz), s = P.sc0 * 0.34 * f, k = s / S0.h;
      var zur = kz.rueck * kz.rueck * s * 0.14;   /* Rückstoß nach hinten */
      kz.rad += dt * ((G.v || 0) * 3.2 + ein * 9) - kz.rueck * dt * 14;
      var x = xz(wx, wz) - blick * zur, y = yz(wz), a0 = 1 - ein;
      cx.globalAlpha = a0;
      cx.save(); cx.translate(x, y); cx.scale(blick * k, k);
      cx.drawImage(spr, -S0.ax, -S0.ay);
      cx.save(); cx.translate(S0.rx - S0.ax, S0.ry - S0.ay); cx.rotate(kz.rad); cx.drawImage(rad, -50, -50, 100, 100); cx.restore();
      cx.restore();
      /* Kanonier hinten an der Lafette */
      var gs = P.sc0 * 0.19 * f, gx = x + blick * (14 - S0.ax) * k - blick * gs * 0.15;
      cx.drawImage(schuetzeBild(G.w.gold, Math.floor(zeit * 9 / 6.2832 * 8 + i * 3), gs * dpr < 80), gx - gs * 0.365, y - gs * 0.955, gs * 0.73, gs);
      var mxs = x + blick * (S0.mx - S0.ax) * k, mys = y + (S0.my - S0.ay) * k;
      cx.globalCompositeOperation = 'lighter';
      if (G.phase === 'lauf' && !G.pause && G.kanT[i] < 0.4 && !G.kanW[i]) {   /* Lunte brennt: Funken am Zündloch */
        var lx = x + blick * (S0.lx - S0.ax) * k, ly = y + (S0.ly - S0.ay) * k, lg = s * (0.16 + Math.random() * 0.1);
        cx.globalAlpha = 0.8 + Math.random() * 0.2; cx.drawImage(glutBild('#ffb030'), lx - lg / 2, ly - lg / 2, lg, lg);
        if (fx.length < 1000 && Math.random() < 0.6) funken(wx + blick * (S0.lx - S0.ax) / S0.h * 0.34, wz, (S0.ay - S0.ly) / S0.h * 0.34, '#ffc040', 1, 0.45, '#ffffff');
      }
      if (kz.blitz > 0) {   /* Mündungsfeuer */
        var mb = s * (0.55 + 0.6 * kz.blitz / 0.12); cx.globalAlpha = Math.min(1, kz.blitz / 0.06);
        cx.drawImage(glutBild('#ff9a30'), mxs - mb / 2, mys - mb / 2, mb, mb); mb *= 0.45; cx.drawImage(glutBild('#ffffff'), mxs - mb / 2, mys - mb / 2, mb, mb);
      }
      cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1;
    }
  }
  function kugelZeichnen(k) {   /* Kanonenkugel im hohen Bogen – mit Schatten am Boden und Zielkreis, wo sie einschlägt */
    var q = Math.min(1, (k.l0 - k.life) / k.zeit), G0 = G, kx = k.x;
    if (G0 && G0.kan > k.kan) kx += (kanX(G0, k.kan) + (k.kan % 2 ? -1 : 1) * 0.155 - k.kx0) * (1 - q);   /* startet sichtbar an der gezeichneten Mündung */
    var zz = k.zielZ, fzz = fz(zz), rz = 0.34 * (1.3 - 0.3 * q), pu = 0.6 + 0.4 * Math.sin(zeit * 14);
    cx.save(); var e = bodenFlaeche(k.zielX, zz, rz); cx.translate(e[0], e[1]); cx.scale(1, e[3] / e[2]);   /* Zielkreis */
    cx.strokeStyle = 'rgba(255,80,40,' + (0.35 + 0.35 * q * pu) + ')'; cx.lineWidth = Math.max(1.5, P.sc0 * fzz * 0.012) * e[2] / e[3];
    cx.beginPath(); cx.arc(0, 0, e[2], 0, 6.2832); cx.stroke(); cx.beginPath(); cx.arc(0, 0, e[2] * 0.45, 0, 6.2832); cx.stroke(); cx.restore();
    var f = fz(k.z), x = xz(kx, k.z), yb = yz(k.z), y = yb - k.h * P.sc0 * f, r = Math.max(3, P.sc0 * f * 0.045);
    schatten(cx, x, yb, r * 1.5, r * 0.5, 0.25 + 0.3 * q);
    cx.fillStyle = 'rgba(190,186,200,.22)';   /* Rauchfahne */
    for (var j = 1; j <= 4; j++) { var al = Math.max(0, k.l0 - k.life - j * 0.04), qj = Math.min(1, al / k.zeit), zj = k.z - VZ * k.tempo * j * 0.04, fj = fz(zj), hj = 0.3 * (1 - qj) + Math.sin(qj * Math.PI) * 1.5; cx.beginPath(); cx.arc(xz(kx - k.vx * j * 0.04, zj), yz(zj) - hj * P.sc0 * fj, r * (0.7 + j * 0.25), 0, 6.2832); cx.fill(); }
    cx.drawImage(kugelBild(), x - r, y - r, r * 2, r * 2);
  }
  function fliegerZeichnen(gold) {   /* weggeschleuderte Schützen drehen sich durch die Luft */
    for (var i = 0; i < flieger.length; i++) {
      var p = flieger[i], z = Math.max(-0.3, p.z), f = fz(z), s = P.sc0 * 0.19 * f, x = xz(p.x, z), y = yz(z) - p.h * P.sc0 * f;
      cx.globalAlpha = Math.min(1, p.life * 2.5); cx.save(); cx.translate(x, y - s * 0.5); cx.rotate(p.rot);
      if (p.t) { var gw = TYP[p.t].gr * 0.2 * P.sc0 * f * 1.15; cx.drawImage(gegnerBild(p.t, WELTEN[p.w].g, 0), -gw / 2, -gw / 2, gw, gw); }   /* ein Grummel */
      else cx.drawImage(schuetzeBild(gold, 2, s * dpr < 80), -s * 0.365, -s * 0.5, s * 0.73, s);
      cx.restore();
    }
    cx.globalAlpha = 1;
  }
  var HL = {};
  function hordenZeichnen(G, dt) {   /* über jeder Horde: wie viele Grummel noch übrig sind – schrumpft sichtbar beim Beschuss */
    var gr = {}, i, e, k;
    for (i = geister.length - 1; i >= 0; i--) {   /* getroffene Grummel hüpfen weg */
      var gs = geister[i]; gs.life -= dt; gs.z -= (G.v || 0) * dt; if (gs.life <= 0) { geister.splice(i, 1); continue; }
      var a = 1 - gs.life / gs.max, ff = fz(gs.z), sw = TYP[gs.t].gr * 0.2 * P.sc0 * ff * 1.15 * (a < 0.25 ? 1 + a * 0.8 : 1.2 * (1 - (a - 0.25) / 0.75)), hx = xz(gs.x + gs.dir * a * 0.12, gs.z), hy = yz(gs.z) - Math.sin(a * Math.PI) * P.sc0 * ff * 0.22;
      if (sw < 1) continue;
      cx.save(); cx.translate(hx, hy - sw * 0.45); cx.rotate(gs.dir * a * 2.2); cx.globalAlpha = a > 0.7 ? (1 - a) / 0.3 : 1;
      cx.drawImage(gegnerBild(gs.t, WELTEN[gs.w].g, 0), -sw / 2, -sw / 2, sw, sw); cx.restore();
    }
    cx.globalAlpha = 1;
    for (i = 0; i < G.gegner.length; i++) { e = G.gegner[i]; if (e.tot || !e.grp || e.z > 42) continue; k = gr[e.grp] || (gr[e.grp] = { n: 0, x: 0, z: 0 }); k.n++; k.x += e.x; k.z += e.z; }
    for (k in HL) if (!gr[k]) delete HL[k];
    for (k in gr) {
      var q = gr[k], h = HL[k] || (HL[k] = { n: q.n, max: q.n, puls: 0 });
      if (q.n < h.n) h.puls = 1; h.n = q.n; h.puls = Math.max(0, h.puls - dt * 4);
      if (h.max < 4) continue;
      var zz = Math.max(0.8, q.z / q.n), f = fz(zz), x = xz(clamp(q.x / q.n, -0.8, 0.8), zz), y = yz(zz) - P.sc0 * f * 0.5;
      var fs = clamp(P.sc0 * f * 0.12, 10, 28) * (1 + 0.3 * h.puls), txt = '' + q.n;
      cx.font = '900 ' + fs + 'px ' + SCHRIFT; var tw = Math.max(cx.measureText(txt).width + fs * 1.1, fs * 2.2), th = fs * 1.25;
      var gb = cx.createLinearGradient(0, y - th / 2, 0, y + th / 2); gb.addColorStop(0, h.puls > 0.1 ? '#ffb0a0' : '#ff7a6a'); gb.addColorStop(0.5, '#d8302a'); gb.addColorStop(1, '#7a0e10');
      cx.fillStyle = 'rgba(0,0,0,.3)'; rundRect(x - tw / 2 + 1.5, y - th / 2 + 2.5, tw, th, th * 0.5); cx.fill();
      cx.fillStyle = gb; rundRect(x - tw / 2, y - th / 2, tw, th, th * 0.5); cx.fill();
      cx.strokeStyle = 'rgba(255,220,210,.6)'; cx.lineWidth = 1.2; cx.stroke();
      cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(txt, x, y + fs * 0.04);
      var bw = tw * 0.8, bh = Math.max(2, fs * 0.16), by = y + th / 2 + bh;   /* Balken: so viel ist von der Horde noch übrig */
      cx.fillStyle = 'rgba(0,0,0,.5)'; cx.fillRect(x - bw / 2, by, bw, bh); cx.fillStyle = '#ff5a4a'; cx.fillRect(x - bw / 2, by, bw * q.n / h.max, bh);
    }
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
    var n = 0, i, k, b, wb = [P.sc0 * 0.045, P.sc0 * 0.026, P.sc0 * 0.014], OHNE = { pistole: 1, schrot: 1, mp: 1, gewehr: 1, mg: 1, minigun: 1, flammen: 1, kugel: 1 },
      SPUR = { granate: 0.5, moerser: 0.8, bazooka: 2.8, salve: 1.3 }, MUND = { pistole: '#ffd890', schrot: '#ffb050', mp: '#ffe2a0', gewehr: '#ffd070', mg: '#ffb050', minigun: '#ffc860', granate: '#ffd890', salve: '#ffffff', flammen: '#ff9a30', bazooka: '#ffb050', moerser: '#ffd890' };
    /* Rauchspuren nur bei Granaten, Raketen und Mörser – Gewehrkugeln ziehen eine Leuchtspur */
    cx.lineCap = 'round'; cx.strokeStyle = 'rgba(200,196,215,.13)';
    for (b = 0; b < 3; b++) {
      cx.lineWidth = Math.max(1.5, wb[b]); cx.beginPath();
      for (i = 0; i < G.raketen.length; i++) {
        k = G.raketen[i]; if (OHNE[k.w]) continue; var fk = fz(k.z); if ((fk > 0.7 ? 0 : fk > 0.4 ? 1 : 2) !== b) continue;
        var zt = Math.max(-P.D * 0.5, k.z - (k.mega ? 2.8 : SPUR[k.w] || 1.7)); cx.moveTo(xz(k.x - k.vx * 0.07, zt), yz(zt) - k.h * P.sc0 * fz(zt)); cx.lineTo(xz(k.x, k.z), yz(k.z) - k.h * P.sc0 * fk);
      }
      cx.stroke();
    }
    for (i = 0; i < G.raketen.length; i++) if (G.raketen[i].w === 'kugel') kugelZeichnen(G.raketen[i]);   /* Kanonenkugeln mit Schatten und Rauchfahne */
    cx.globalCompositeOperation = 'lighter';
    for (i = 0; i < G.raketen.length; i++) {
      k = G.raketen[i]; if (k.w === 'kugel') continue;
      var z1 = k.z, h = k.h, f1 = fz(z1), sc = P.sc0 * f1, x1 = xz(k.x, z1), y1 = yz(z1) - h * sc, gs, z0, x0, y0, al = k.l0 - k.life;
      if (OHNE[k.w] && k.w !== 'flammen' && k.w !== 'kugel') {   /* Gewehrkugel mit Leuchtspur: farbiger Strich, heller Kern, glühender Kopf */
        var lg = 0.3 + k.tempo * 0.22; z0 = Math.max(-P.D * 0.5, z1 - lg); x0 = xz(k.x - k.vx * lg / (VZ * k.tempo), z0); y0 = yz(z0) - h * P.sc0 * fz(z0);
        var lk = Math.max(1, sc * 0.011);
        cx.strokeStyle = k.farbe; cx.lineWidth = lk * 2.6; cx.globalAlpha = 0.4; cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke();
        cx.strokeStyle = '#fffbe8'; cx.lineWidth = lk; cx.globalAlpha = 0.95; cx.beginPath(); cx.moveTo((x0 + x1 * 2) / 3, (y0 + y1 * 2) / 3); cx.lineTo(x1, y1); cx.stroke();
        gs = lk * 7; cx.drawImage(glutBild(k.farbe), x1 - gs / 2, y1 - gs / 2, gs, gs);
        if (k.w === 'schrot') for (var q = 0; q < 4; q++) { var wq = k.ph + q * 1.571, gq = lk * 4.5; cx.drawImage(glutBild(k.farbe), x1 + Math.cos(wq) * sc * 0.035 - gq / 2, y1 + Math.sin(wq) * sc * 0.02 - gq / 2, gq, gq); }   /* die Schrotkugeln fliegen etwas auseinander */
        if (al < 0.03 && !k.hz) { k.hz = 1; if (truemmer.length < 40 && Math.random() < 0.4) truemmer.push({ x: k.x - KUGEL_DX * 0.6, z: k.z - 0.1, h: KUGEL_H + 0.02, vx: 0.5 + Math.random() * 0.4, vz: -0.1, vh: 0.7 + Math.random() * 0.4, rot: Math.random() * 6, vr: 20 + Math.random() * 10, life: 0.55, f: '#e8b84a', gr: 0.009 }); }   /* Patronenhülse fliegt raus */
      } else if (k.w === 'flammen') {   /* Flammenwerfer: Feuerwalze rollt am Boden, flackert und qualmt */
        for (var fl = 2; fl >= 0; fl--) { var zf = Math.max(-P.D * 0.5, z1 - fl * 0.3), ff = fz(zf); gs = Math.max(8, P.sc0 * ff * (0.27 - fl * 0.05)) * (0.85 + Math.random() * 0.3); cx.globalAlpha = 0.85 - fl * 0.22; cx.drawImage(feuerballBild((i + fl) % 3), xz(k.x - k.vx * fl * 0.012, zf) - gs / 2, yz(zf) - gs * 0.72, gs, gs); }
        if (rauch.length < 110 && Math.random() < 0.12) rauchWolke(k.x, k.z - 0.4, 0.2, 1, 0.45);
      } else if (k.w === 'granate' || k.w === 'moerser') {   /* Granate: olivgrünes Ei mit gelbem Ring, im Bogen */
        var ks = Math.max(4, sc * (k.w === 'moerser' ? 0.1 : 0.075)); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1; cx.drawImage(granateBild(), x1 - ks / 2, y1 - ks * 0.36, ks, ks * 0.72);
        cx.globalCompositeOperation = 'lighter';
      } else if (k.w === 'bazooka') {   /* Panzerfaust-Rakete: grüner Körper, rote Spitze, Feuerstrahl hinten */
        z0 = Math.max(-P.D * 0.5, z1 - 0.4); x0 = xz(k.x - k.vx * 0.017, z0); y0 = yz(z0) - h * P.sc0 * fz(z0);
        gs = Math.max(9, sc * 0.2) * (0.8 + Math.random() * 0.4); cx.globalAlpha = 0.9; cx.drawImage(feuerballBild(i % 3), x0 - gs / 2, y0 - gs / 2, gs, gs);
        cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1; cx.lineCap = 'round';
        cx.strokeStyle = '#4e5a34'; cx.lineWidth = Math.max(2.5, sc * 0.04); cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke();
        cx.fillStyle = '#e8352a'; cx.beginPath(); cx.arc(x1, y1, Math.max(1.5, sc * 0.022), 0, 6.2832); cx.fill();
        cx.globalCompositeOperation = 'lighter';
        if (rauch.length < 110 && Math.random() < 0.25) rauchWolke(k.x, k.z - 0.5, h, 1, 0.35);
      } else {   /* Rakete (Raketen-Salve, Mega-Rakete): bunter Schweif und Leuchtkopf */
        z0 = Math.max(-P.D * 0.5, k.z - (k.mega ? 1.6 : 0.9)); x0 = xz(k.x - k.vx * 0.04, z0); y0 = yz(z0) - h * P.sc0 * fz(z0);
        var lw = Math.max(1.6, sc * (k.mega ? 0.06 : 0.024));
        cx.strokeStyle = k.farbe; cx.lineWidth = lw; cx.globalAlpha = 0.85; cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke();
        gs = lw * (k.mega ? 9 : 6); cx.globalAlpha = 0.95; cx.drawImage(glutBild(k.farbe), x1 - gs / 2, y1 - gs / 2, gs, gs);
      }
      var alter = al;
      if (alter < 0.06 && k.mf) {   /* Mündungsfeuer */
        n++; var zm = k.z - VZ * k.tempo * alter, fm = fz(zm), xm = xz(k.x - k.vx * alter, zm), ym = yz(zm) - (k.h0 || 0.28) * P.sc0 * fm, ms = P.sc0 * fm * (k.w === 'granate' || k.w === 'moerser' || k.w === 'bazooka' ? 0.17 : 0.1) * (1 - alter / 0.06) + 2;
        cx.globalAlpha = 1; cx.drawImage(glutBild(MUND[k.w] || '#ffc860'), xm - ms, ym - ms, ms * 2, ms * 2);
        if (OHNE[k.w] && alter < 0.03) { cx.drawImage(muendungBild(), xm - ms * 1.1, ym - ms * 1.1, ms * 2.2, ms * 2.2); }   /* Mündungsfeuer: heller Stern vorn am Lauf */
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
        var b0 = G.boss[0], name = G.boss.length > 1 ? 'Jefe Doble' : WELTEN[b0.w].boss.n;
        cx.fillText((G.info.gross ? '👑 Rey ' : '') + name, W / 2, y + 9);
      }
    } else {
      cx.font = '900 ' + fs * 1.2 + 'px ' + SCHRIFT; cx.textAlign = 'center'; cx.fillStyle = '#fff';
      cx.fillText(fmt(G.dist) + ' m', W / 2, y + 10);
      if (S.rekord) { cx.font = '700 ' + fs * 0.75 + 'px ' + SCHRIFT; cx.fillStyle = G.dist > S.rekord ? '#ffd23f' : 'rgba(255,255,255,.75)'; cx.fillText(G.dist > S.rekord ? '¡Nuevo récord!' : 'Récord: ' + fmt(S.rekord) + ' m', W / 2, y + 10 + fs * 1.05); }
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
    var wf = WAFFEN[G.ws], wbI = waffeBild(wf.id), wt = (wbI ? '' : wf.s + ' ') + (wf.k || wf.n), wy = y + 40 + fs * 1.65, fw = fs * 0.85, bb = wbI ? fw * 3.5 : 0, ph = wbI ? fw * 1.8 : fw * 1.5;
    cx.font = '800 ' + fw + 'px ' + SCHRIFT; var ww = cx.measureText(wt).width + fw * 1.2 + bb, neu = G.waffeFx > 0;
    cx.fillStyle = neu ? 'rgba(255,200,40,' + (0.5 + 0.4 * Math.sin(zeit * 12)) + ')' : 'rgba(0,0,0,.4)'; rundRect(8, wy - ph / 2, ww, ph, ph / 2); cx.fill();
    if (wbI) cx.drawImage(wbI, 8 + fw * 0.3, wy - bb * 0.25, bb, bb / 2);   /* Bild der Waffe aus Blender */
    cx.fillStyle = neu ? '#2a1600' : '#fff'; cx.fillText(wt, 8 + fw * 0.6 + bb, wy + fw * 0.04);
    if (G.kan > 0) {   /* Kanonen: kleines Bild und Anzahl */
      var ky = wy + fw * 1.95, kt = '× ' + G.kan, kb = fw * 1.5, kw2 = cx.measureText(kt).width + kb * 1.3 + fw * 1.2;
      cx.fillStyle = 'rgba(0,0,0,.4)'; rundRect(8, ky - fw * 0.75, kw2, fw * 1.5, fw * 0.75); cx.fill();
      cx.drawImage(kanoneSeiteBild(), 8 + fw * 0.45, ky - kb * 0.55, kb * 1.2, kb); cx.fillStyle = '#fff'; cx.fillText(kt, 8 + fw * 0.6 + kb * 1.3, ky + fw * 0.04);
    }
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
    if (seite === 'menue' && !quer && root.classList.contains('bb-imstart')) { P.gy = Math.round(H * 0.7); P.hy = Math.round(H * 0.4); P.sc0 = W * 0.42; }   /* Startbildschirm: Truppe zwischen Schriftzug und Knöpfen */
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
    titelB.textContent = '🎆 Brigada Petardo';
    titelS.textContent = S.zahlen.spiele ? 'Nivel ' + S.level + ' · ' + weltName(S.level) : '¡Espanta a los Gruñones con todo lo que explota!';
    q('.bb-rang strong').textContent = 'Rango ' + S.rang;
    q('.bb-rang small').textContent = fmt(S.xp) + ' de ' + fmt(noetig(S.rang)) + ' exp. para el rango ' + (S.rang + 1);
    q('.bb-rang .bb-xp i').style.width = Math.round(100 * S.xp / noetig(S.rang)) + '%';
    var info = levelInfo(S.level), ak = anlaufVon(S.level);
    mkEl.innerHTML =
      '<button type="button" class="bb-k bb-gruen bb-breit" data-a="los">▶ Jugar nivel ' + S.level + ' <small>' + (ak ? '💪 Bonus de revancha +' + (12 * ak) + ' %' : welterName(info) + ' · ' + info.mod.s + ' ' + info.mod.n + (info.gross ? ' · 👑' : '')) + '</small></button>' +
      '<button type="button" class="bb-k bb-lila" data-a="endlos">♾️ Carrera sin fin<small>' + (S.rekord ? 'Récord ' + fmt(S.rekord) + ' m' : 'hasta donde llegues') + '</small></button>' +
      '<button type="button" class="bb-k bb-gelb" data-a="faehig">🏅 Habilidades<small>lo que sabe hacer tu brigada</small></button>' +
      '<button type="button" class="bb-k" data-a="wahl">🗺️ Elegir nivel</button>' +
      '<button type="button" class="bb-k" data-a="hilfe">❓ Cómo se juega</button>';
  }
  function zeigeSeite(s) {
    seite = s;
    menueEl.hidden = s !== 'menue';
    pauseEl.hidden = s !== 'spiel';
    mehrEl.hidden = s === 'spiel';
    if (s !== 'spiel') ansageEl.hidden = true;
    groesse();
    if (s === 'menue') { menueZeichnen(); M = { dist: 0, w: weltNr(S.level) }; }
  }

  /* ---- Lauf starten, pausieren, abrechnen ---- */
  function lauf(modus, n) {
    hideOv(); effekteLeeren(); dekoListe = []; dekoAt = 0; dekoWelt = -1;
    var ak = modus === 'level' ? anlaufVon(n) : 0;
    G = neuerLauf(modus, n, S.rang, tfVon(), null, ak);
    G.cb = rueckmeldung; G.abgerechnet = false; G.pause = false;
    zeigeSeite('spiel');
    titelB.textContent = modus === 'level' ? 'Nivel ' + n + ' · ' + welterName(G.info) : '♾️ Carrera sin fin';
    titelS.textContent = modus === 'level' ? (ak ? '💪 Bonus de revancha +' + (12 * ak) + ' %' : G.info.mod.s + ' ' + G.info.mod.n + (G.info.gross ? ' · 👑' : '')) : '⭐ Rango ' + S.rang + ' · hasta donde llegues';
    if (!S.gesehen.steuerung) { toast('👆 ¡Desliza a izquierda y derecha!'); S.gesehen.steuerung = true; sichern(); }
    else if (ak) toast(anlaufText(ak));
    if (modus === 'level') ansage(G.info.mod.s, G.info.mod.n, G.info.gross && G.info.art === 'normal' ? '👑 ¡Al final te espera el gran jefe!' : G.info.mod.t);
    else ansage('♾️', 'Carrera sin fin', 'Corre todo lo que puedas: ¡cada vez es más loco!');
    letzt = 0; weiterlaufen();
  }
  function pausieren() {
    if (!G || G.phase !== 'lauf') return;
    G.pause = true; zieht = null;
    zeigeOv('pause', '<h2>⏸ Pausa</h2><p>Los Gruñones te esperan mientras tanto.</p>' +
      '<button type="button" class="bb-k bb-gruen" data-a="weiter">▶ Continuar</button>' +
      '<button type="button" class="bb-k" data-a="neu">🔁 Reiniciar</button>' +
      '<button type="button" class="bb-k" data-a="aufhoeren">🏁 Terminar <small>(conservas la experiencia)</small></button>' +
      (startDa() ? '<button type="button" class="bb-k" data-a="zumstart">🏠 Pantalla de inicio</button>' : '') +
      '<div class="bb-reihe" style="margin-top:10px"><button type="button" class="bb-k' + (S.einst.ton ? ' bb-an' : '') + '" data-a="ton">' + (S.einst.ton ? '🔊 Con sonido' : '🔇 Sin sonido') + '</button></div>');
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
      WAFFEN.forEach(function (f) { if (f.r === S.rang) erg.neu.push({ s: f.s, n: '⬆ ' + f.n, t: f.t + ' Sale de las cajas doradas ⬆.' }); });
    }
    sichern();
    return erg;
  }
  function ergebnisZeigen(erg) {
    if (!erg) return;
    var h = '';
    if (erg.modus === 'level') h += erg.sieg ? '<div class="bb-gross">🎉🎆🎉</div><h2>¡Nivel ' + erg.n + ' superado!</h2>' :
      erg.aufgehoert ? '<div class="bb-gross">🏠</div><h2>Ronda terminada</h2><p>Tu experiencia de esta ronda está guardada.</p>' :
      '<div class="bb-gross">💥</div><h2>¡Demasiados Gruñones!</h2><p>No pasa nada: conservas tu experiencia y tu brigada se hace más fuerte con cada rango.</p>';
    else h += '<div class="bb-gross">♾️</div><h2>' + fmt(erg.meter) + ' metros recorridos</h2>' + (erg.rekord ? '<p><b>🏆 ¡Nuevo récord!</b></p>' : '<p>Récord: ' + fmt(S.rekord) + ' m</p>');
    h += '<div class="bb-zahlen"><div>Gruñones espantados<b>' + fmt(erg.kills) + '</b></div><div>Equipo más grande<b>👥 ' + fmt(erg.max) + '</b></div></div>';
    h += '<p style="margin-bottom:4px"><b>⭐ +' + fmt(erg.xp) + ' de experiencia</b></p><div class="bb-xp"><i></i></div><p><small>' + fmt(S.xp) + ' de ' + fmt(noetig(S.rang)) + ' para el rango ' + (S.rang + 1) + '</small></p>';
    if (S.rang > erg.rangVor) {
      h += '<h3>⭐ ¡Rango ' + S.rang + '! Tu brigada es más fuerte.</h3><div class="bb-zeilen">';
      erg.neu.forEach(function (f) { h += '<div class="bb-zeile bb-neu"><b>' + f.s + '</b><span><b>Novedad: ' + f.n + '</b><br>' + f.t + '</span></div>'; });
      var a = werte(erg.rangVor), b = werte(S.rang);
      h += '<div class="bb-zeile"><b>💪</b><span>Potencia de fuego +' + Math.round((b.dmg / a.dmg - 1) * 100) + ' %' + (b.start > a.start ? ' · Equipo inicial ' + b.start : '') + '</span></div></div>';
    }
    if (erg.modus === 'level') {
      if (erg.sieg) h += '<button type="button" class="bb-k bb-gruen" data-a="nochlevel" data-n="' + (erg.n + 1) + '">▶ Siguiente: nivel ' + (erg.n + 1) + '</button>';
      else h += (erg.anlauf ? '<div class="bb-zeilen"><div class="bb-zeile bb-neu"><b>💪</b><span><b>Bonus de revancha para el próximo intento</b><br>+' + (12 * erg.anlauf) + ' % de potencia y ' + (2 * erg.anlauf) + ' tiradores más al empezar.' + (erg.anlauf >= ANLAUF_MAX ? '' : ' Crece con cada intento.') + '</span></div></div>' : '') +
        '<button type="button" class="bb-k bb-gruen" data-a="nochlevel" data-n="' + erg.n + '">🔁 Intentar de nuevo</button>';
    } else h += '<button type="button" class="bb-k bb-gruen" data-a="endlos">🔁 Correr otra vez</button>';
    h += '<button type="button" class="bb-k" data-a="menue">🏠 Al menú</button>';
    zeigeOv(erg.sieg ? 'sieg' : 'ende', h);
    if (S.rang > erg.rangVor) klang.rang();
    var bar = ovEl.querySelector('.bb-xp i');
    if (bar) { bar.style.width = (S.rang > erg.rangVor ? 0 : Math.round(100 * Math.max(0, S.xp - erg.xp) / noetig(S.rang))) + '%'; setTimeout(function () { bar.style.width = Math.round(100 * S.xp / noetig(S.rang)) + '%'; }, 60); }
    try { if (opts.onNext) opts.onNext(); } catch (e) {}
  }
  function zumMenue() { G = null; hideOv(); effekteLeeren(); zeigeSeite('menue'); }

  /* ---- Fenster ---- */
  function zeigeWillkommen() {
    zeigeOv('willkommen', '<div class="bb-gross">🎆</div><h2>¡Bienvenido a la Brigada Petardo!</h2><p>Los Gruñones quieren aguar la fiesta: ¡espántalos con todo lo que explota!</p><div class="bb-zeilen">' +
      '<div class="bb-zeile"><b>👆</b><span><b>Desliza a izquierda y derecha.</b> Tu equipo dispara solo.</span></div>' +
      '<div class="bb-zeile">' + waffeHtml(4) + '<span>Dispara a las <b>armas de la calle</b> y tu equipo las tendrá: pistola, ametralladora, lanzagranadas y más.</span></div>' +
      '<div class="bb-zeile"><b>🚪</b><span>Las <b>puertas azules</b> agrandan tu equipo y las <b>rojas</b> lo achican. Dispara a una puerta: ¡mejora!</span></div>' +
      '<div class="bb-zeile"><b>🛢️</b><span>Disparar a los <b>barriles</b> provoca una gran explosión. ¡No choques con ellos!</span></div>' +
      '<div class="bb-zeile"><b>⭐</b><span>Cada ronda da <b>experiencia</b>, aunque pierdas. Con cada rango tu brigada se hace más fuerte.</span></div></div>' +
      '<button type="button" class="bb-k bb-gruen" data-a="willkommenLos">▶ ¡Vamos!</button>');
  }
  function zeigeHilfe() {
    zeigeOv('hilfe', '<h2>❓ Cómo se juega</h2><div class="bb-zeilen">' +
      '<div class="bb-zeile"><b>👆</b><span>Pon el dedo en el campo y deslízalo a <b>izquierda o derecha</b>. Con teclado también sirven las flechas. Se dispara solo.</span></div>' +
      '<div class="bb-zeile"><b>🔵</b><span><b>Puertas azules:</b> +tiradores, ×2, 🔥 más potencia o ⚡ disparo más rápido.</span></div>' +
      '<div class="bb-zeile"><b>🔴</b><span>Las <b>puertas rojas</b> te quitan tiradores. Si disparas a una puerta con número, el número mejora: ¡la roja puede volverse azul!</span></div>' +
      '<div class="bb-zeile"><b>😈</b><span>Si un Gruñón choca con tu equipo, se lleva tiradores. Los Gruñones grandes se llevan más.</span></div>' +
      '<div class="bb-zeile"><b>📦</b><span>Dispara a las cajas: refuerzos o 🎆 lluvia de chispas (el doble de disparos).</span></div>' +
      '<div class="bb-zeile">' + waffeHtml(4) + '<span>Las <b>armas de la calle</b> flotan hacia ti: dispárales y tu equipo tendrá la mejor <b>arma</b>. Hay 11 armas, desde la pistola hasta el mortero, pasando por la ametralladora y el lanzagranadas. Con más rango empiezas con un arma mejor.</span></div>' +
      '<div class="bb-zeile"><b>💥</b><span><b>Cañones:</b> las cajas de hierro y las puertas naranjas te dan un cañón de verdad (hasta 4). Dispara solo balas pesadas al centro de la horda más densa.</span></div>' +
      '<div class="bb-zeile"><b>🎲</b><span>Las <b>puertas lilas con dado</b> son una sorpresa, pero siempre algo bueno. Las puertas con <b>↔</b> van de un lado a otro; las de <b>⇄</b> cambian de lado.</span></div>' +
      '<div class="bb-zeile"><b>🏰</b><span>Cada nivel es distinto: 🔓 abre jaulas a tiros, 🪵 esquiva rodillos, 🏰 derriba muros, 🌙 carrera nocturna, 🌿 emboscadas desde los arbustos y más. Al empezar se anuncia en grande lo que te espera.</span></div>' +
      '<div class="bb-zeile"><b>👑</b><span>Al final de cada nivel llega un jefe y, cada 10 niveles, uno enorme. Cada 5 niveles empieza un mundo nuevo.</span></div>' +
      '<div class="bb-zeile"><b>⭐</b><span>La experiencia te hace más fuerte: con cada rango crece tu potencia de fuego y, de vez en cuando, llega una habilidad nueva. No hay nada que comprar.</span></div>' +
      '<div class="bb-zeile"><b>💪</b><span><b>Bonus de revancha:</b> si un nivel no sale, en el siguiente intento eres un poco más fuerte, hasta que lo logres.</span></div>' +
      '<div class="bb-zeile"><b>♾️</b><span><b>Carrera sin fin:</b> cada vez más lejos y más difícil. ¿Hasta dónde llegarás?</span></div></div>' +
      '<button type="button" class="bb-k bb-gruen" data-a="zu">👍 Entendido</button>');
  }
  function zeigeFaehig() {
    var w = werte(S.rang), h = '<h2>🏅 Lo que sabe hacer tu brigada</h2><p><b>⭐ Rango ' + S.rang + '</b> · Equipo inicial <b>' + w.start + '</b> · Potencia <b>×' + w.dmg.toFixed(1).replace('.', ',') + '</b></p><div class="bb-zeilen">';
    FAEHIG.forEach(function (f) { var da = S.rang >= f.r; h += '<div class="bb-zeile' + (da ? '' : ' bb-zu') + '"><b>' + (da ? f.s : '🔒') + '</b><span><b>' + f.n + '</b>' + (da ? '' : ' · desde el rango ' + f.r) + '<br>' + f.t + '</span></div>'; });
    h += '</div><p><small>Cada rango aumenta tu potencia de fuego un ' + Math.round((STEIG - 1) * 100) + ' %. Ganas experiencia por cada Gruñón espantado, por los jefes y por los niveles superados.</small></p>';
    var gw = grundWaffe(S.rang);
    h += '<h3>⬆ Tus armas</h3><p><small>En la calle hay armas: dispárales y tu equipo tendrá la siguiente mejor. Cada nivel empieza con: ' + WAFFEN[gw].n + '.</small></p><div class="bb-zeilen">';
    WAFFEN.forEach(function (f, i) { var da = S.rang >= f.r; h += '<div class="bb-zeile' + (da ? '' : ' bb-zu') + '">' + waffeHtml(i) + '<span><b>N.º ' + (i + 1) + ': ' + f.n + '</b>' + (da ? (i === gw ? ' · empiezas con esta' : '') : ' · 🔒 desde el rango ' + f.r) + '<br>' + f.t + '</span></div>'; });
    h += '</div><h3>💥 Cañones</h3><div class="bb-zeilen"><div class="bb-zeile"><b>💥</b><span><b>Cañones de verdad</b> de las cajas de hierro o las puertas naranjas, hasta 4. La mecha chisporrotea, suena un estruendo y la bala vuela en un arco alto hasta la horda más densa, dejando un cráter.</span></div></div>';
    zeigeOv('faehig', h + '<button type="button" class="bb-k bb-gruen" data-a="zu">👍 Genial</button>');
  }
  function zeigeWahl() {
    var bis = S.max + 1, welten = Math.ceil(bis / 5), h = '<h2>🗺️ Elegir nivel</h2><p>Puedes repetir cualquier nivel superado. El icono muestra lo que te espera.</p>';
    for (var wn = welten; wn >= 1; wn--) {
      var info = levelInfo(wn * 5 - 4);
      h += '<h3>' + welterName(info) + '</h3><div class="bb-lv">';
      for (var n = wn * 5 - 4; n <= wn * 5; n++) { var li = levelInfo(n); h += '<button type="button" class="bb-k' + (n === S.level ? ' bb-jetzt' : '') + '" data-a="nochlevel" data-n="' + n + '" title="' + li.mod.n + '"' + (n > bis ? ' disabled' : '') + '><i class="bb-lvs">' + li.mod.s + '</i>' + (li.gross ? '👑' : '') + n + '</button>'; }
      h += '</div>';
    }
    zeigeOv('wahl', h + '<button type="button" class="bb-k" data-a="zu">✖ Cerrar</button>');
  }
  function zeigeMehr() {
    var alt = null; try { alt = localStorage.getItem(KEY + '-alt'); } catch (e) {}
    zeigeOv('mehr', '<h2>☰ Más</h2>' +
      '<h3>Sonido y vibración</h3><div class="bb-reihe"><button type="button" class="bb-k' + (S.einst.ton ? ' bb-an' : '') + '" data-a="ton">' + (S.einst.ton ? '🔊 Con sonido' : '🔇 Sin sonido') + '</button>' +
      '<button type="button" class="bb-k' + (S.einst.wackeln ? ' bb-an' : '') + '" data-a="wackeln">' + (S.einst.wackeln ? '📳 Con vibración' : '📴 Sin vibración') + '</button></div>' +
      '<h3>Velocidad</h3><div class="bb-reihe">' +
      [['ruhig', '🐢 Tranquilo'], ['normal', '🚶 Normal'], ['flott', '🐇 Rápido']].map(function (t) { return '<button type="button" class="bb-k' + (S.einst.tempo === t[0] ? ' bb-an' : '') + '" data-a="tempo" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<p><small>Tranquilo: los Gruñones van más despacio, ideal para empezar.</small></p>' +
      (startDa() ? '<button type="button" class="bb-k bb-gelb" data-a="heim">🏠 Pantalla de inicio</button>' : opts.heim ? '<button type="button" class="bb-k bb-gelb" data-a="heim">🏠 Todos los juegos</button>' : '') +
      '<button type="button" class="bb-k" data-a="hilfe">❓ Cómo se juega</button>' +
      '<button type="button" class="bb-k" data-a="vonvorn">🗑️ Empezar desde cero</button>' +
      (alt ? '<button type="button" class="bb-k" data-a="zurueckholen">↩ Recuperar progreso anterior</button>' : '') +
      '<button type="button" class="bb-k bb-gruen" data-a="zu">✖ Cerrar</button>');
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
    if (a === 'zumstart') { zumStart(); return; }
    if (a === 'neu') { if (G) { var m = G.modus, n = G.n; G.phase = 'aus'; G.aufgehoert = true; abrechnen(); lauf(m, n); } return; }
    if (a === 'aufhoeren') { if (G) { G.phase = 'aus'; G.aufgehoert = true; ergebnisZeigen(abrechnen()); } return; }
    if (a === 'menue') { zumMenue(); return; }
    if (a === 'willkommenLos') { S.gesehen.willkommen = true; sichern(); hideOv(); return; }
    if (a === 'zu') { if (ovArt === 'willkommen') { S.gesehen.willkommen = true; sichern(); } hideOv(); if (seite === 'spiel' && G && G.pause) pausieren(); return; }
    if (a === 'ton') { S.einst.ton = !S.einst.ton; sichern(); if (ovArt === 'pause') pausieren(); else zeigeMehr(); return; }
    if (a === 'wackeln') { S.einst.wackeln = !S.einst.wackeln; sichern(); zeigeMehr(); return; }
    if (a === 'tempo') { S.einst.tempo = el.getAttribute('data-t'); sichern(); zeigeMehr(); return; }
    if (a === 'heim') { hideOv(); if (!zumStart() && opts.heim) opts.heim(); return; }
    if (a === 'vonvorn') {
      zeigeOv('frage', '<h2>🗑️ ¿Empezar desde cero?</h2><p>El rango, la experiencia y el nivel vuelven a 1. Después puedes recuperar tu progreso anterior en “☰ Más”.</p>' +
        '<button type="button" class="bb-k bb-rot" data-a="vonvornJa">Sí, empezar de cero</button><button type="button" class="bb-k" data-a="zu">No, mejor no</button>');
      return;
    }
    if (a === 'vonvornJa') { try { localStorage.setItem(KEY + '-alt', JSON.stringify(S)); } catch (e) {} var ein = S.einst; S = neuerStand(); S.einst = ein; S.gesehen.willkommen = true; sichern(); hideOv(); zeigeSeite('menue'); toast('Todo desde cero: ¡que te diviertas!'); return; }
    if (a === 'zurueckholen') { try { var d = JSON.parse(localStorage.getItem(KEY + '-alt') || 'null'); if (d && d.v) { localStorage.setItem(KEY + '-alt', JSON.stringify(S)); S = ergaenzen(d); sichern(); hideOv(); zeigeSeite('menue'); toast('Tu progreso anterior está de vuelta.'); } } catch (e) {} return; }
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
      hordenZeichnen(G, G.pause ? 0 : dt);
      if (G.info && G.info.nacht) nachtZeichnen(G);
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
  /* Akku-Schonung (12.12.2026): volle 60 Bilder pro Sekunde nur, solange wirklich gelaufen und geballert wird;
     in Menüs, Fenstern, Pausen und beim Sieg reichen 30. So bleibt das Handy kühl. */
  var akkuT = 0;
  function akkuRuhe(now) {
    var fps = seite === 'spiel' && G && !G.pause && G.phase === 'lauf' ? 60 : 30;
    if (akkuT && now - akkuT < 1000 / fps - 4) return true;
    akkuT = now; return false;
  }
  function schleife(now) {
    raf = 0; if (dead) return;
    if (!root.isConnected) { warWeg = true; if (G && G.phase === 'lauf') G.pause = true; return; }   /* anderer Bereich in einer App: ruhen, bis resume() kommt */
    if (akkuRuhe(now)) { if (sichtbar) raf = requestAnimationFrame(schleife); return; }
    var dt = letzt ? Math.min(0.05, (now - letzt) / 1000) : 0.016; letzt = now; zeit += dt;
    try {
      if (seite === 'spiel' && G) {
        if (!G.pause) {
          if (tasten.l !== tasten.r) G.tr.tx = clamp(G.tr.tx + (tasten.r ? 1 : -1) * 2.2 * dt, -0.86, 0.86);
          var rest = dt; while (rest > 0) { var st = Math.min(rest, 1 / 60); schritt(G, st); rest -= st; }
          if (G.phase === 'lauf') { schussTon(G, dt); schritteTon(G, dt); }   /* echte Schüsse und Gleichschritt */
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

  /* ---- Startbildschirm (12.12.2026): gemeinsamer Baukasten im Feuerwerks-Look ---- */
  var startBild = null;
  var BOELLER_SVG = '<svg viewBox="0 0 120 142" aria-hidden="true">' +
    '<path d="M60 36c1-12 10-14 14-22" fill="none" stroke="#3a0f0f" stroke-width="7" stroke-linecap="round"/><path d="M60 36c1-12 10-14 14-22" fill="none" stroke="#a87a4a" stroke-width="3.5" stroke-linecap="round"/>' +
    '<g transform="translate(76 11)"><circle r="13" fill="#ffd23f" opacity=".35"/><path d="M0-12 3-3 12 0 3 3 0 12-3 3-12 0-3-3z" fill="#fff6b0" stroke="#ff8a1f" stroke-width="1.6" stroke-linejoin="round"/></g>' +
    '<g fill="#ffd23f"><circle cx="93" cy="8" r="2"/><circle cx="90" cy="24" r="1.6"/><circle cx="62" cy="6" r="1.6"/></g>' +
    '<rect x="32" y="38" width="56" height="94" rx="12" fill="#e0342b" stroke="#3a0f0f" stroke-width="3"/>' +
    '<rect x="40" y="46" width="8" height="74" rx="4" fill="#ff7a6a" opacity=".8"/>' +
    '<rect x="29" y="50" width="62" height="11" rx="4" fill="#ffcf3a" stroke="#3a0f0f" stroke-width="3"/>' +
    '<rect x="29" y="110" width="62" height="11" rx="4" fill="#ffcf3a" stroke="#3a0f0f" stroke-width="3"/>' +
    '<ellipse cx="60" cy="39" rx="28" ry="7" fill="#b52520" stroke="#3a0f0f" stroke-width="3"/>' +
    '<ellipse cx="49" cy="82" rx="7" ry="8.5" fill="#fff" stroke="#3a0f0f" stroke-width="2.4"/><ellipse cx="71" cy="82" rx="7" ry="8.5" fill="#fff" stroke="#3a0f0f" stroke-width="2.4"/>' +
    '<circle cx="51" cy="84" r="3.6" fill="#1a0a0a"/><circle cx="69" cy="84" r="3.6" fill="#1a0a0a"/><circle cx="52.2" cy="82.6" r="1.2" fill="#fff"/><circle cx="70.2" cy="82.6" r="1.2" fill="#fff"/>' +
    '<path d="M40 70l15 5M80 70l-15 5" stroke="#3a0f0f" stroke-width="3.4" stroke-linecap="round"/>' +
    '<path d="M50 96c5 6 15 6 20 0" fill="#7a1010" stroke="#3a0f0f" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';
  function startKacheln() {
    if (!S.gesehen.willkommen) return [];
    return [
      { sym: '♾️', text: 'Carrera sin fin', unter: S.rekord ? 'Récord ' + fmt(S.rekord) + ' m' : 'hasta donde llegues', fn: function () { lauf('endlos', 0); }, farbe: ['#c9a8ff', '#8a5ae0', '#5a32a8'], titel: 'Corre todo lo que puedas' },
      { sym: '🏅', text: 'Habilidades', unter: 'lo que sabe tu equipo', fn: function () { zeigeFaehig(); }, farbe: ['#ffe27a', '#f5b52e', '#b37810'], titel: 'Lo que sabe hacer tu brigada' },
      { sym: '🗺️', text: 'Elegir nivel', unter: 'jugar otra vez', fn: function () { zeigeWahl(); }, farbe: ['#7cd4ff', '#2f8fe0', '#1a5aa0'], titel: 'Elige un nivel' },
      { sym: '❓', text: 'Cómo se juega', unter: 'en pocas palabras', fn: function () { zeigeHilfe(); }, farbe: ['#8fe08a', '#45b04a', '#2a7a2e'], titel: 'Reglas del juego' }
    ];
  }
  function zeigeStartbild() {
    if (!window.SpielStartbild || opts.ohneStartbild || startBild) return;
    root.classList.add('bb-imstart'); groesse();
    var info = levelInfo(S.level);
    startBild = window.SpielStartbild.zeige(root, {
      hintergrund: 'demo', z: 30, klasse: 'sb-boeller', css: START_CSS,
      welt: { a: '#7a4ad6', b: '#120a2a', c: '#ff9a3d', h: '#ffc27a', g: ['#fff27a', '#ff6a1f'], l: ['#ffd23f', '#ff8a1f', '#c0450c'] },
      titel: 'Brigada|Petardo'.split('|'), titelGroesse: [52, 66],
      figurHtml: BOELLER_SVG,
      unter: 'Los Gruñones quieren aguar la fiesta: ¡espántalos con todo lo que explota!',
      pillen: [{ sym: '⭐', wert: 'Rango ' + S.rang, titel: 'Tu rango' }, { sym: '🗺️', wert: 'Nivel ' + S.level, titel: 'Tu nivel' }],
      heim: opts.heim ? function () { sichern(); opts.heim(); } : null,
      haupt: laufWartet() ? { text: 'Seguir jugando', unter: (G.modus === 'endlos' ? 'Carrera sin fin' : 'Nivel ' + G.n) + ' · tu ronda te espera', fn: function () { weiter(); } }
        : { text: 'Jugar', unter: 'Nivel ' + S.level + ' · ' + welterName(info) + ' · ' + info.mod.s + ' ' + info.mod.n,
        fn: function () { if (!S.gesehen.willkommen) return; lauf('level', S.level); } },
      kacheln: startKacheln(),
      beimZu: function () { startBild = null; root.classList.remove('bb-imstart'); groesse(); if (seite === 'menue') menueZeichnen(); if (!S.gesehen.willkommen && ovEl.hidden) zeigeWillkommen(); }
    });
  }
  /* 12.12.: Zurück und 🏠 im Spiel führen zum Startbildschirm – dort weiterspielen oder etwas anderes wählen (sein Wunsch) */
  function startDa() { return !!window.SpielStartbild && !(opts && opts.ohneStartbild); }
  function laufWartet() { return seite === 'spiel' && G && G.phase === 'lauf'; }
  function zumStart() {
    if (dead || startBild || !startDa()) return false;
    if (laufWartet()) { if (!G.pause || ovEl.hidden) pausieren(); }   /* die Runde wartet – „Weiterspielen“ macht genau da weiter */
    else if (seite === 'spiel') zumMenue();
    else if (!ovEl.hidden && ovArt !== 'willkommen') hideOv();
    sichern(); zeigeStartbild(); return !!startBild;
  }
  var START_CSS = '' +
    '.bb-imstart .bb-menue,.bb-imstart .bb-kopf,.bb-imstart .bb-ov,.bb-imstart .bb-ansage{visibility:hidden}' +   /* 12.12.: auch das Pause-Fenster wartet unsichtbar */
    /* Comic-Knallstern hinter dem Schriftzug */
    '.sb-boeller .sb-logo{position:relative;z-index:0;padding:22px 30px 26px}' +
    '.sb-boeller .sb-logo::before{content:"";position:absolute;z-index:-1;inset:-6px -16px;background:radial-gradient(circle,#fff27a 0%,#ffcf3a 40%,#ff8a1f 75%);clip-path:polygon(50.0% 0.0%,55.4% 12.4%,64.1% 2.0%,65.8% 15.4%,77.0% 7.9%,74.9% 21.3%,87.8% 17.3%,82.0% 29.5%,95.5% 29.2%,86.5% 39.3%,99.5% 42.9%,88.0% 50.0%,99.5% 57.1%,86.5% 60.7%,95.5% 70.8%,82.0% 70.5%,87.8% 82.7%,74.9% 78.7%,77.0% 92.1%,65.8% 84.6%,64.1% 98.0%,55.4% 87.6%,50.0% 100.0%,44.6% 87.6%,35.9% 98.0%,34.2% 84.6%,23.0% 92.1%,25.1% 78.7%,12.2% 82.7%,18.0% 70.5%,4.5% 70.8%,13.5% 60.7%,0.5% 57.1%,12.0% 50.0%,0.5% 42.9%,13.5% 39.3%,4.5% 29.2%,18.0% 29.5%,12.2% 17.3%,25.1% 21.3%,23.0% 7.9%,34.2% 15.4%,35.9% 2.0%,44.6% 12.4%);filter:drop-shadow(0 4px 0 #8a2a0a)}' +
    '.sb-boeller .sb-logo::after{content:"";position:absolute;z-index:-2;inset:-12px -22px;background:#3a0f0f;clip-path:polygon(50.0% 0.0%,55.4% 12.4%,64.1% 2.0%,65.8% 15.4%,77.0% 7.9%,74.9% 21.3%,87.8% 17.3%,82.0% 29.5%,95.5% 29.2%,86.5% 39.3%,99.5% 42.9%,88.0% 50.0%,99.5% 57.1%,86.5% 60.7%,95.5% 70.8%,82.0% 70.5%,87.8% 82.7%,74.9% 78.7%,77.0% 92.1%,65.8% 84.6%,64.1% 98.0%,55.4% 87.6%,50.0% 100.0%,44.6% 87.6%,35.9% 98.0%,34.2% 84.6%,23.0% 92.1%,25.1% 78.7%,12.2% 82.7%,18.0% 70.5%,4.5% 70.8%,13.5% 60.7%,0.5% 57.1%,12.0% 50.0%,0.5% 42.9%,13.5% 39.3%,4.5% 29.2%,18.0% 29.5%,12.2% 17.3%,25.1% 21.3%,23.0% 7.9%,34.2% 15.4%,35.9% 2.0%,44.6% 12.4%)}' +
    '.sb-quer.sb-boeller .sb-logo{padding:12px 20px 15px}' +
    '.sb-boeller .sb-unter{margin-top:20px}' +
    /* Kisten mit Warnstreifen */
    '.sb-boeller .sb-kachel{background:repeating-linear-gradient(45deg,#ffcf3a 0 7px,#1c1010 7px 14px) 0 0/13px 100% no-repeat,linear-gradient(#3a1f5e,#24123c);' +
      'box-shadow:inset 0 0 0 2px rgba(255,207,58,.6),0 4px 0 #120a20,0 9px 14px rgba(0,0,0,.4);border-radius:10px;padding-left:20px}' +
    '.sb-boeller .sb-kachel:active{transform:translateY(3px);box-shadow:inset 0 0 0 2px rgba(255,207,58,.8),0 1px 0 #120a20}' +
    '.sb-boeller .sb-kachel::before{content:none}' +
    '.sb-boeller .sb-ks{background:radial-gradient(circle at 40% 35%,var(--k1),var(--k2));border-radius:50%;box-shadow:0 0 12px rgba(var(--scr),.5)}' +
    '.sb-boeller .sb-kt small{color:#ffd9a8}' +
    '.sb-boeller .sb-los{color:#4a1a04;text-shadow:0 1px 0 rgba(255,255,255,.4)}' +
    '.sb-boeller .sb-los b svg path{fill:#4a1a04}' +
    '.sb-boeller .sb-heim,.sb-boeller .sb-pille{background:rgba(18,10,42,.75);border-color:rgba(255,154,61,.5)}' +
    '.sb-boeller .sb-figur svg{width:110px;height:130px}' +
    '.sb-boeller .sb-maskott{height:134px}' +
    '.sb-kurz.sb-boeller .sb-figur svg{width:82px;height:97px}' +
    '.sb-kurz.sb-boeller .sb-maskott{height:100px}' +
    '.sb-quer.sb-boeller .sb-figur svg{width:58px;height:69px}' +
    '.sb-quer.sb-boeller .sb-maskott{height:72px}';

  /* ---- Start ---- */
  zeigeSeite('menue');
  zeigeStartbild();
  if (ersterStart && !startBild) zeigeWillkommen();
  sichern();
  weiterlaufen();

  function back() {
    if (startBild) return false;   /* Startbildschirm: die Seite darf gehen */
    if (!ovEl.hidden) {
      if (ovArt === 'pause') { if (!zumStart()) weiter(); return true; }
      if (ovArt === 'sieg' || ovArt === 'ende') { zumMenue(); return true; }
      if (ovArt === 'willkommen') { S.gesehen.willkommen = true; sichern(); }
      hideOv(); if (seite === 'spiel' && G && G.pause) pausieren(); return true;
    }
    if (seite === 'spiel') { if (G && G.phase === 'lauf') { if (!zumStart()) pausieren(); } else zumMenue(); return true; }
    return zumStart();
  }
  return {
    destroy: function () {
      beimVerlassen(); dead = true; if (raf) cancelAnimationFrame(raf); if (startBild) { var sb1 = startBild; startBild = null; sb1.zu(true); }
      if (ro) ro.disconnect(); document.removeEventListener('visibilitychange', sichtWechsel); window.removeEventListener('pagehide', beimVerlassen);
      window.removeEventListener('keydown', tasteRunter); window.removeEventListener('keyup', tasteHoch);
      if (actx) { var ac0 = actx; actx = null; setTimeout(function () { try { ac0.close(); } catch (e) { /* war schon zu */ } }, 400); }
      if (root.parentNode) root.parentNode.removeChild(root);
    },
    back: back,
    zumStart: zumStart,
    wartet: function () { return !!laufWartet(); },   /* angefangene Runde, die nur hier im Speicher liegt */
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
        ton: function (a, id, saat) { return schussMachen(a, SCH[id], saat || 1); },   /* Schuss-Klang berechnen (zum Vermessen) */
        schuss: function (id) { schussSpielen(id, 0, SCH_LAUT[id] || 0.45, 0); },
        zeichneZeit: function (n) { var t0 = performance.now(); for (var i = 0; i < (n || 30); i++) { if (G && !G.pause) { schritt(G, 1 / 60); fxSchritt(1 / 60, G.v); } bild(1 / 60); } return (performance.now() - t0) / (n || 30); },   /* ms je Bild (rechnen + zeichnen) */
        knall: function (art, x, z, k) { boom(x || 0, z == null ? 8 : z, 0.3, '#ffd23f', 40, k || 2.5, art); }
      };
    }
  };
}

window.BoellerBrigade = { start: start, _kern: { BAL: BAL, sim: sim, simWeg: simWeg, levelPlan: levelPlan, levelInfo: levelInfo, werte: werte, noetig: noetig, WELTEN: WELTEN, WAFFEN: WAFFEN, waffenMax: waffenMax }, _bilder: { gegner: gegnerBild, schuetze: schuetzeBild, boss: bossBild, fass: fassBild, kiste: kisteBild, deko: dekoBild, boden: bodenBild, feuer: feuerballBild, rauch: rauchBild, krone: kronenBild } };
})();
