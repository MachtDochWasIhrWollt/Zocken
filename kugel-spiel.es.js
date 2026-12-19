// Spiele-Ecke – Kugel-Sturm: zielen, schießen, abprallen – Steine zerbröseln, Schacht für Schacht in die Tiefe,
// mit Endgegnern, Truhen, Labor und eigenem Dorf. 3D-Bild mit three.js (eigene Datei loch-three.js, teilt sie mit Loch Nimmersatt).
// Alles bleibt auf dem Gerät (Eintrag „spiele-ecke-kugel“ im Speicher), nichts geht ins Internet.
/* 🔮 Kugel-Sturm – Teil 1: Kern (Regeln, Kugel-Physik, Steine, Truhen, Dorf-Zahlen, Balance-Simulation)
   Kein Bild, kein Ton – nur die Spielregeln. Das Bild macht kugel-welt.js, die Oberfläche kugel-spiel.es.js.
   Feld: 9 Spalten × 12 Reihen Steine, darunter die Kanone. Einheiten: 1 Feld = 100. Oben ist y = 0. */
(function () {
'use strict';

/* ================= Feld & Grundzahlen ================= */
var SP = 9, ZE = 12, Z = 100, FB = SP * Z;
var MAUER = ZE * Z;                 /* rote Linie: Steine, die hier ankommen, kosten ein Leben */
var KX = FB / 2, KY = MAUER + 100;  /* Kanone */
var BODEN = MAUER + 118;            /* hier landen die Kugeln wieder */
var FH = MAUER + 160;
var FV = 4;                       /* Feld-Fassung: Läufe vom alten, kleineren Feld / mit alten Zahlen passen nicht mehr */
var KR = 13, TEMPO = 1250, WELLEN = 15;
/* Stellschrauben für die Balance (per _sim geprüft) */
var BAL = { hp0: 3, hpW: 0.8, hpWS: 0.05, hpWMax: 2.2, sG: 1.45, bossF: 5, dichte0: 0.34, dichteW: 0.01, muenz: 0.16, kugeln0: 7, ring: 0.5, schmiede: 1.1, baecker: 0.1, hpX: 1.0,
  rw: 0.3, rwMax: 5, meister: 1.06 };
var STF = [0, 1, 1.35, 1.75];       /* Schaden je Kugel-Stufe */

var zufall = Math.random;
function rnd() { return zufall(); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function mische(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function roem(n) { return ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] || String(n); }

/* ================= Schächte (Welten) ================= */
var SCH = [
  { n: 'Cantera', boss: 'Gólem de Piedra', tat: 'brocken', mix: {} },
  { n: 'Cueva de Musgo', boss: 'Pedrusco Musgoso', tat: 'heilen', mix: { moos: 0.3 } },
  { n: 'Gruta Helada', boss: 'Coloso de Escarcha', tat: 'frieren', mix: { eis: 0.3 } },
  { n: 'Fauces de Brasa', boss: 'Bloque Ardiente', tat: 'glut', mix: { lava: 0.22 } },
  { n: 'Mina de Cristal', boss: 'Rey de Cristal', tat: 'schild', mix: { krist: 0.07, eis: 0.08, teiler: 0.16 } },
  { n: 'Veta de Oro', boss: 'Tragaoro', tat: 'fressen', mix: { gold: 0.07, lava: 0.08, panzer: 0.16 } },
  { n: 'Grieta del Trueno', boss: 'Pedrusco Tronante', tat: 'laden', mix: { moos: 0.08, eis: 0.08, bombe: 0.03, wander: 0.16 } },
  { n: 'Abismo Primordial', boss: 'Gólem Ancestral', tat: 'alles', mix: { moos: 0.06, eis: 0.06, lava: 0.06, geist: 0.16 } }
];
/* Neu in diesem Schacht (beim ersten Durchgang) */
var NEU_ART = [null, 'moos', 'eis', 'lava', 'teiler', 'panzer', 'wander', 'geist'];
/* Ab Schacht 9 hat jeder Schacht eine Besonderheit */
var BES = [
  { id: 'gold', n: '💰 Fiebre del Oro', txt: '¡Aquí todo brilla: muchas piedras de oro!', mix: { gold: 0.12 } },
  { id: 'riesen', n: '🗿 Piedras Gigantes', txt: 'Menos piedras, pero enormes.', anz: -2, hp: 1.5 },
  { id: 'geister', n: '👻 Hora Fantasma', txt: 'Piedras fantasma por todas partes.', mix: { geist: 0.2 } },
  { id: 'ringe', n: '💍 Lluvia de Anillos', txt: 'Muchos anillos verdes para ganar más bolas.', ring: 0.85 },
  { id: 'bomben', n: '💣 Polvorín', txt: '¡Bombas, bombas y más bombas!', mix: { bombe: 0.1 } },
  { id: 'panzer', n: '🛡️ Desfile Blindado', txt: 'Muchas piedras blindadas: ¡el acero ayuda!', mix: { panzer: 0.2 } },
  { id: 'schwarm', n: '🐜 Enjambre de Piedras', txt: 'Muchas piedras pequeñas.', anz: 1, hp: 0.7 },
  { id: 'teiler', n: '➗ Parte y Reparte', txt: 'Muchas piedras se parten en dos.', mix: { teiler: 0.22 } },
  { id: 'geschenke', n: '🎁 Llueven Regalos', txt: 'Muchas piedras regalo con cofres extra.', mix: { geschenk: 0.07 } },
  { id: 'wander', n: '👣 Día de Excursión', txt: 'Muchas piedras saltan de un lado a otro.', mix: { wander: 0.2 } }
];
function schacht(nr) {
  var i = (nr - 1) % SCH.length, r = Math.floor((nr - 1) / SCH.length), mix = {}, k, bes = null;
  for (k in SCH[i].mix) mix[k] = SCH[i].mix[k];
  if (r > 0) {
    bes = BES[(nr * 3 + r) % BES.length];
    ['teiler', 'panzer', 'wander', 'geist'].forEach(function (a) { mix[a] = (mix[a] || 0) + 0.03; });
    for (k in (bes.mix || {})) mix[k] = (mix[k] || 0) + bes.mix[k];
  }
  return { nr: nr, i: i, n: SCH[i].n + (r ? ' ' + roem(r + 1) : ''), boss: SCH[i].boss, tat: SCH[i].tat, mix: mix, bes: bes, neuArt: r ? null : NEU_ART[i] };
}
function G(nr) { return Math.pow(BAL.sG, nr - 1); }
/* Leben der Steine: Schacht 1 ist sanft, später wachsen die Steine innerhalb eines Laufs schneller (gedeckelt) */
function hpWelle(nr) { return Math.min(BAL.hpWMax, BAL.hpW + BAL.hpWS * (nr - 1)); }
function hpFuer(nr, w) { return 10 * BAL.hpX * (BAL.hp0 + hpWelle(nr) * (w - 1)) * G(nr); }

/* ================= Steine ================= */
var ART = {
  stein: { n: 'Piedra', sym: '🧱', ab: 1, txt: 'Una piedra de lo más normal.' },
  krist: { n: 'Cristal', sym: '💎', ab: 1, txt: 'Te da un 💎 cristal.' },
  gold:  { n: 'Oro', sym: '🪙', ab: 1, txt: 'Te da muchas monedas.' },
  bombe: { n: 'Bomba', sym: '💣', ab: 1, txt: 'Explota y golpea todo a su alrededor.' },
  geschenk: { n: 'Regalo', sym: '🎁', ab: 2, txt: '¡Rómpelo y tendrás un cofre extra al instante!' },
  moos:  { n: 'Musgo', sym: '🌿', ab: 2, txt: 'El musgo vuelve a crecer un poco tras cada oleada.' },
  eis:   { n: 'Hielo', sym: '🧊', ab: 3, txt: 'El hielo aguanta mucho, pero el fuego lo derrite el doble de rápido.' },
  lava:  { n: 'Lava', sym: '🌋', ab: 4, txt: 'La lava estalla al romperse y golpea a sus vecinas.' },
  teiler: { n: 'Divisora', sym: '➗', ab: 5, txt: 'Al romperse, se parte en dos piedras pequeñas.' },
  panzer: { n: 'Blindada', sym: '🛡️', ab: 6, txt: 'Blindada: casi todas las bolas hacen solo la mitad de daño. ⚙️ Acero, ☄️ Meteoro y 🧊 Granizo la rompen el doble.' },
  wander: { n: 'Saltarina', sym: '👣', ab: 7, txt: 'Salta una casilla hacia un lado tras cada oleada.' },
  geist: { n: 'Fantasma', sym: '👻', ab: 8, txt: 'Es transparente cada dos oleadas: entonces las bolas la atraviesan.' },
  boss:  { n: 'Jefe', sym: '💀', ab: 1, txt: 'Grande y duro, y cada uno tiene su truco. Si lo vences, te da 💎.' }
};
var KNACKT = { stahl: 1, meteor: 1, hagel: 1 };
/* Was die Endgegner nach jeder Welle tun */
var TATEN = {
  brocken: 'lanza piedras al campo',
  heilen: 'cura todas las piedras',
  frieren: 'convierte piedras en hielo',
  glut: 'escupe piedras de lava',
  schild: 'se pone un escudo que frena los golpes',
  fressen: 'se come las piedras de al lado y se hace más fuerte',
  laden: 'carga piedras con rayos',
  alles: 'sabe todos los trucos de los demás jefes'
};

/* ================= Kugeln ================= */
var KT = {
  normal: { n: 'Normal', sym: '⚪', f: 0xf4f7ff, txt: 'Confiable: daño completo en cada golpe.' },
  feuer:  { n: 'Fuego', sym: '🔥', f: 0xff7a1a, txt: 'También quema las piedras de la izquierda y la derecha.' },
  eis:    { n: 'Hielo', sym: '❄️', f: 0x5cd0ff, txt: 'Congela: la piedra recibe un 50 % más de daño.' },
  blitz:  { n: 'Rayo', sym: '⚡', f: 0xffd21a, txt: 'Salta a las piedras cercanas.' },
  gift:   { n: 'Veneno', sym: '☠️', f: 0x56e03a, txt: 'Envenena: la piedra pierde vida tras cada oleada.' },
  stahl:  { n: 'Acero', sym: '⚙️', f: 0x9fb2c6, txt: 'Pesada: casi el doble de daño.' },
  plasma: { n: 'Plasma', sym: '🟣', f: 0xc04bff, aus: ['feuer', 'blitz'], txt: 'Atraviesa 3 piedras.' },
  dampf:  { n: 'Vapor', sym: '💨', f: 0x9ff4ec, aus: ['feuer', 'eis'], txt: 'Estalla: golpea todas las piedras de alrededor y las congela.' },
  sturm:  { n: 'Tormenta', sym: '🌀', f: 0x3aa8ff, aus: ['blitz', 'eis'], txt: 'Rayo en cadena a 4 piedras, todas congeladas.' },
  saeure: { n: 'Ácido', sym: '🧪', f: 0xc6ff2a, aus: ['gift', 'feuer'], txt: 'Envenena la piedra y todas las de alrededor.' },
  meteor: { n: 'Meteoro', sym: '☄️', f: 0xff5a2a, aus: ['stahl', 'feuer'], txt: 'Triple daño y quema a las vecinas.' },
  hagel:  { n: 'Granizo', sym: '🧊', f: 0xd6f2ff, aus: ['stahl', 'eis'], txt: 'Doble daño y congela.' }
};
var GRUND = ['normal', 'feuer', 'eis', 'blitz', 'gift', 'stahl'];
var FUSION = ['plasma', 'dampf', 'sturm', 'saeure', 'meteor', 'hagel'];
var FEUERIG = { feuer: 1, dampf: 1, meteor: 1, saeure: 1, plasma: 1, lava: 1, bombe: 1 };
var LABOR = [{ t: 'eis', k: 3 }, { t: 'blitz', k: 6 }, { t: 'gift', k: 10 }, { t: 'stahl', k: 15 }];
var PLATZ5 = 25;
/* Labor-Erfindungen für 💎 – damit Kristalle auch später noch etwas wert sind */
var EXTRAS = [
  { id: 'glueck', sym: '🍀', n: 'Trébol de la Suerte', txt: '+5 % de golpes críticos en cada partida.', k: 20 },
  { id: 'karte4', sym: '🃏', n: 'Cuarta Carta', txt: 'Los cofres muestran 4 premios en vez de 3.', k: 40 },
  { id: 'mischen', sym: '🎲', n: 'Barajar de Nuevo', txt: 'Saca cartas nuevas una vez en cada cofre.', k: 60 },
  { id: 'fusion2', sym: '⚗️', n: 'Fusión Rápida', txt: 'Ya puedes fusionar desde el nivel 2.', k: 90 },
  { id: 'herz2', sym: '💖', n: 'Piel Dura', txt: 'Cada partida empieza con 2 vidas más.', k: 150 }
];
/* Kugel-Training für 🪙: jede Stufe macht eine Kugel-Sorte 6 % stärker (BAL.meister; Super-Kugeln zählen ihre beiden Zutaten) */
var MEISTER = { k0: 300, kf: 1.2 };
function meisterLv(S, t) { return (S.meister && S.meister[t]) || 0; }
function meisterMult(S, t) {
  var a = KT[t] && KT[t].aus, l = a ? (meisterLv(S, a[0]) + meisterLv(S, a[1])) / 2 : meisterLv(S, t);
  return Math.pow(BAL.meister, l);
}
function rundeK(k) { return k < 1000 ? Math.round(k / 5) * 5 : k < 100000 ? Math.round(k / 50) * 50 : Math.round(k / 1000) * 1000; }
function meisterKosten(S, t) { return rundeK(MEISTER.k0 * Math.pow(MEISTER.kf, meisterLv(S, t))); }
function meisterKaufen(S, t) {
  if (!S.frei[t] || KT[t].aus) return false;
  var k = meisterKosten(S, t); if (S.muenzen < k) return false;
  S.muenzen -= k; S.meister[t] = meisterLv(S, t) + 1; return true;
}

/* ================= Dorf ================= */
var DORF = [
  { id: 'schmiede', sym: '⚒️', n: 'Herrería', txt: 'Todas las bolas hacen un 10 % más de daño', max: 999, k0: 40, kf: 1.16, w: 1.0 },
  { id: 'werkstatt', sym: '🔧', n: 'Taller de Cañones', txt: '+1 bola en cada ráfaga', max: 14, k0: 90, kf: 1.65, w: 1.3 },
  { id: 'wachturm', sym: '🏰', n: 'Atalaya', txt: '+1 vida en cada partida', max: 5, k0: 140, kf: 2.3, w: 1.0 },
  { id: 'baeckerei', sym: '🥨', n: 'Panadería', txt: '10 % más de monedas', max: 40, k0: 60, kf: 1.3, w: 0.7 },
  { id: 'sternwarte', sym: '🔭', n: 'Observatorio', txt: 'La línea de mira muestra un rebote más', max: 2, k0: 200, kf: 3.2, w: 0.7 },
  { id: 'schatz', sym: '💰', n: 'Cámara del Tesoro', txt: 'Junta monedas mientras no estás', max: 25, k0: 160, kf: 1.6, w: 0.45 },
  { id: 'brunnen', sym: '⛲', n: 'Pozo de los Deseos', txt: 'Cada partida empieza con un cofre', max: 3, k0: 320, kf: 2.6, w: 0.8 }
];
function dorfDef(id) { for (var i = 0; i < DORF.length; i++) if (DORF[i].id === id) return DORF[i]; return null; }
function lv(S, id) { return (S.dorf && S.dorf[id]) || 0; }
function kosten(d, l) { return rundeK(d.k0 * Math.pow(d.kf, l)); }
function muenzMult(S) { return 1 + BAL.baecker * lv(S, 'baeckerei'); }
function maxSlots(S) { return 4 + (S.platz5 ? 1 : 0); }
function schatzRate(S) { return lv(S, 'schatz') * 14 * (1 + 0.7 * ((S.offen || 1) - 1)); }   /* Münzen pro Stunde */
/* „💡 Bester Kauf“: was am meisten bringt für sein Geld */
function besterKauf(S) {
  var best = null, bw = -1;
  DORF.forEach(function (d) {
    var l = lv(S, d.id); if (l >= d.max) return;
    var v = d.w / kosten(d, l); if (v > bw) { bw = v; best = d.id; }
  });
  return best;
}
function ausbauMoeglich(S) { var n = 0; DORF.forEach(function (d) { var l = lv(S, d.id); if (l < d.max && S.muenzen >= kosten(d, l)) n++; }); return n; }

/* ================= Spielstand ================= */
function neuS() {
  return { v: 1, muenzen: 0, krist: 0, dorf: {}, frei: { normal: 1, feuer: 1 }, platz5: 0, offen: 1, wahl: 1, rekord: {}, geschafft: {},
    lauf: null, ton: 1, vib: 1, tempo2: 0, willkommen: 0, tipps: {}, zuletzt: Date.now(), laeufe: 0, siege: 0, besiegt: 0, zerlegt: 0,
    sterne: {}, pech: {}, meister: {}, extras: {}, entdeckt: { stein: 1 } };
}
function ergaenze(S) {
  var N = neuS(), k; if (!S || S.v !== 1) return N;
  for (k in N) if (S[k] === undefined) S[k] = N[k];
  /* ältere Spielstände: alles schon Gesehene gilt als entdeckt */
  if (!S.entdeckt.krist && S.laeufe) { for (var i = 1; i <= Math.min(8, S.offen); i++) { var na = NEU_ART[i - 1]; if (na) S.entdeckt[na] = 1; } ['krist', 'gold', 'bombe'].forEach(function (a) { S.entdeckt[a] = 1; }); }
  if (!S.frei.normal) S.frei.normal = 1; if (!S.frei.feuer) S.frei.feuer = 1;
  return S;
}

/* ================= Lauf ================= */
function dmgBasis(S, L) { return 10 * Math.pow(BAL.schmiede, lv(S, 'schmiede')) * (1 + L.bonus); }
function neuerLauf(S, nr) {
  var ex = S.extras || {}, h = 3 + lv(S, 'wachturm') + (ex.herz2 ? 2 : 0);
  /* 🍀 Rückenwind: nach jeder Niederlage im selben Schacht wird der nächste Versuch leichter */
  var rw = Math.min(BAL.rwMax, (S.pech && S.pech[nr]) || 0);
  var L = { nr: nr, welle: 1, herz: h, herzMax: h, kz: BAL.kugeln0 + lv(S, 'werkstatt'), plus: 0, slots: [{ t: 'normal', st: 1 }],
    bonus: BAL.rw * rw, rw: rw, krit: 0.05 + (ex.glueck ? 0.05 : 0), bl: [], di: [], id: 1, phase: 'ziel', muenzen: 0, krist: 0, mNeu: 0, kNeu: 0, bossTot: 0, zerlegt: 0,
    startKarten: lv(S, 'brunnen'), truheBoss: 0, truheAnz: 0, herzWeg: 0, zielW: -Math.PI / 2, g: null, flug: null, fv: FV };
  if (S.frei.feuer) L.slots.push({ t: 'feuer', st: 1 });
  spawnReihe(L, 1); spawnReihe(L, 0);
  gitterBauen(L);
  return L;
}
function waehleArt(mix, nr) {
  var x = rnd(), alle = { krist: 0.05, gold: 0.04, bombe: 0.03, geschenk: nr >= 2 ? 0.014 : 0 }, k;
  for (k in mix) alle[k] = (alle[k] || 0) + mix[k];
  for (k in alle) { if (x < alle[k]) return k; x -= alle[k]; }
  return 'stein';
}
var HPF = { eis: 1.3, gold: 0.8, bombe: 0.6, krist: 0.9, panzer: 0.85, wander: 0.9, geist: 0.9, geschenk: 0.7 };
function spawnReihe(L, r) {
  var w = L.welle, sh = schacht(L.nr), bes = sh.bes || {}, hpB = hpFuer(L.nr, w), i, hp;
  if (r === 0 && w === WELLEN && !bossVon(L)) {
    /* Endgegner: nur einer pro Schacht, ganz am Ende – 3 Felder breit, 2 hoch, in der Mitte */
    hp = Math.round(hpB * BAL.bossF * 1.35);
    L.bl.push({ id: L.id++, c: (SP - 3) / 2, r: 0, w: 3, h: 2, art: 'boss', hp: hp, max: hp, fin: w >= WELLEN ? 1 : 0, name: sh.boss, neu: 1 });
    var seiten = mische([0, 1, 2, SP - 3, SP - 2, SP - 1]);
    for (i = 0; i < 3; i++) { hp = Math.max(10, Math.round(hpB * (0.75 + rnd() * 0.5))); L.bl.push({ id: L.id++, c: seiten[i], r: 1, w: 1, h: 1, art: waehleArt(sh.mix, L.nr), hp: hp, max: hp, neu: 1 }); }
    L.di.push({ id: L.id++, c: seiten[3], r: 0, art: 'ring' });
    return;
  }
  var spalten = []; for (i = 0; i < SP; i++) spalten.push(i); mische(spalten);
  var anz = clamp(Math.round(SP * (BAL.dichte0 + w * BAL.dichteW) + (rnd() * 2 - 1)) + (bes.anz || 0), 2, SP - 2);
  for (i = 0; i < anz; i++) {
    var art = waehleArt(sh.mix, L.nr), f = (HPF[art] || 1) * (bes.hp || 1);
    hp = Math.max(10, Math.round(hpB * f * (0.75 + rnd() * 0.5)));
    L.bl.push({ id: L.id++, c: spalten[i], r: r, w: 1, h: 1, art: art, hp: hp, max: hp, neu: 1 });
  }
  var frei = spalten.slice(anz);
  if (frei.length && rnd() < (bes.ring || BAL.ring)) L.di.push({ id: L.id++, c: frei.shift(), r: r, art: 'ring' });
  if (frei.length && rnd() < 0.22) L.di.push({ id: L.id++, c: frei.shift(), r: r, art: 'muenze' });
}
/* freie Felder (ohne Stein und ohne Ring/Münze) in den Reihen r0..r1 */
/* Feld direkt hinter dem Endgegner? Dort verdeckt sein dicker Körper alles – da darf nie etwas hin */
function hinterBoss(L, c, r) {
  var B = bossVon(L);
  return !!B && c >= B.c && c < B.c + B.w && r < B.r + B.h;
}
function freieFelder(L, r0, r1) {
  var out = [], r, c, belegt = {};
  L.di.forEach(function (d) { if (!d.weg) belegt[d.c + ',' + d.r] = 1; });
  for (r = r0; r <= r1; r++) for (c = 0; c < SP; c++) if (!L.g[r][c] && !belegt[c + ',' + r]) out.push([c, r]);
  return mische(out);
}
function gitterBauen(L) {
  var g = [], r, c;
  for (r = 0; r < ZE + 3; r++) { var zl = []; for (c = 0; c < SP; c++) zl.push(null); g.push(zl); }
  L.bl.forEach(function (b) {
    if (b.tot) return;
    for (r = b.r; r < b.r + b.h; r++) for (c = b.c; c < b.c + b.w; c++) if (r >= 0 && r < g.length && c >= 0 && c < SP) g[r][c] = b;
  });
  L.g = g;
}
function bossVon(L) { for (var i = 0; i < L.bl.length; i++) if (L.bl[i].art === 'boss' && !L.bl[i].tot) return L.bl[i]; return null; }

/* ================= Feuern & Physik ================= */
function feuern(L, w) {
  L.zielW = w; L.phase = 'flug';
  L.flug = { w: w, rest: L.kz, nr: 0, t: 0, k: [], zur: 0, zeit: 0, abst: Math.min(0.075, 1.7 / Math.max(1, L.kz)) };
  L.wert = 0; L.tiefe = 0;
}
function durMax(t, st) { return t === 'plasma' ? 2 + st : 0; }
function abschuss(L, F, ev) {
  var s = L.slots[F.nr % L.slots.length]; F.nr++;
  var k = { x: KX, y: KY, vx: Math.cos(F.w) * TEMPO, vy: Math.sin(F.w) * TEMPO, t: s.t, st: s.st, dur: durMax(s.t, s.st), ign: 0, zeit: 0, weg: 0, heim: 0, n: F.nr };
  F.k.push(k);
  if (ev) ev.push({ a: 'schuss', t: s.t, n: F.nr });
}
function flachFix(k) {
  var mn = 0.16 * TEMPO;
  if (Math.abs(k.vy) < mn) { k.vy = (k.vy > 0 ? 1 : -1) * mn; k.vx = (k.vx < 0 ? -1 : 1) * Math.sqrt(TEMPO * TEMPO - mn * mn); }
}
/* Stoß gegen Steine: prallt ab (oder schlägt durch) – gibt den getroffenen Stein zurück */
function stoss(L, k) {
  var cx = Math.floor(k.x / Z), cy = Math.floor(k.y / Z), g = L.g;
  for (var r = cy - 1; r <= cy + 1; r++) {
    if (r < 0 || r >= g.length) continue;
    var reihe = g[r];
    for (var c = cx - 1; c <= cx + 1; c++) {
      if (c < 0 || c >= SP) continue;
      var b = reihe[c]; if (!b || b.tot || k.ign === b.id) continue;
      if (b.art === 'geist' && geistWeg(L)) continue;   /* Geist gerade durchsichtig */
      var x0 = b.c * Z + 4, y0 = b.r * Z + 4, x1 = (b.c + b.w) * Z - 4, y1 = (b.r + b.h) * Z - 4;
      var px = k.x < x0 ? x0 : k.x > x1 ? x1 : k.x, py = k.y < y0 ? y0 : k.y > y1 ? y1 : k.y;
      var dx = k.x - px, dy = k.y - py, d2 = dx * dx + dy * dy;
      if (d2 >= KR * KR) continue;
      var nx, ny, d = Math.sqrt(d2);
      if (d < 0.001) {
        var l = k.x - x0, rr = x1 - k.x, o = k.y - y0, u = y1 - k.y, m = Math.min(l, rr, o, u);
        if (m === l) { nx = -1; ny = 0; px = x0; } else if (m === rr) { nx = 1; ny = 0; px = x1; } else if (m === o) { nx = 0; ny = -1; py = y0; } else { nx = 0; ny = 1; py = y1; }
      } else { nx = dx / d; ny = dy / d; }
      if (k.dur > 0 && b.art !== 'boss') { k.dur--; k.ign = b.id; return b; }   /* Plasma: schlägt durch */
      var vn = k.vx * nx + k.vy * ny;
      if (vn < 0) { k.vx -= 2 * vn * nx; k.vy -= 2 * vn * ny; }
      k.x = px + nx * (KR + 0.01); k.y = py + ny * (KR + 0.01);
      k.ign = 0; flachFix(k);
      return b;
    }
  }
  return null;
}
function bewege(S, L, F, k, h, ev) {
  if (k.weg) return;
  k.zeit += h;
  if (k.heim) { k.y += TEMPO * 1.7 * h; k.x += (KX - k.x) * Math.min(1, h * 3); if (k.y >= BODEN) { k.weg = 1; F.zur++; } return; }
  k.x += k.vx * h; k.y += k.vy * h;
  var wand = false;
  if (k.x < KR) { k.x = KR; k.vx = Math.abs(k.vx); wand = true; }
  else if (k.x > FB - KR) { k.x = FB - KR; k.vx = -Math.abs(k.vx); wand = true; }
  if (k.y < KR) { k.y = KR; k.vy = Math.abs(k.vy); wand = true; }
  if (wand) { k.dur = durMax(k.t, k.st); k.ign = 0; flachFix(k); if (ev) ev.push({ a: 'wand', x: k.x, y: k.y, t: k.t }); }
  if (k.y >= BODEN && k.vy > 0) { k.weg = 1; F.zur++; if (ev) ev.push({ a: 'landen', x: k.x, t: k.t }); return; }
  if (k.zeit > 28) { k.heim = 1; return; }
  var b = stoss(L, k);
  if (b) treffer(S, L, b, k, ev);
  for (var i = 0; i < L.di.length; i++) {
    var d = L.di[i]; if (d.weg) continue;
    var dx = k.x - (d.c + 0.5) * Z, dy = k.y - (d.r + 0.5) * Z;
    if (dx * dx + dy * dy < (KR + 26) * (KR + 26)) aufheben(S, L, d, ev);
  }
}
function schritt(S, L, h, ev) {
  var F = L.flug; if (!F) return;
  F.zeit += h; F.t -= h;
  while (F.rest > 0 && F.t <= 0) { abschuss(L, F, ev); F.rest--; F.t += F.abst; }
  for (var i = 0; i < F.k.length; i++) bewege(S, L, F, F.k[i], h, ev);
  if (F.rest === 0 && F.zur >= F.k.length) L.phase = 'ende';
}
function zurueckholen(L) { if (L.flug) { L.flug.rest = 0; L.flug.k.forEach(function (k) { if (!k.weg) k.heim = 1; }); } }
/* Ziellinie: dieselbe Physik ohne Schaden, gibt die Bahn als Punkte zurück */
function bahn(L, w, maxAbpr) {
  var k = { x: KX, y: KY, vx: Math.cos(w) * TEMPO, vy: Math.sin(w) * TEMPO, dur: 0, ign: 0 }, pts = [[k.x, k.y]], abpr = 0, h = 5 / TEMPO, nach = -1;
  for (var i = 0; i < 4000; i++) {
    k.x += k.vx * h; k.y += k.vy * h;
    var tr = false;
    if (k.x < KR) { k.x = KR; k.vx = Math.abs(k.vx); tr = true; }
    else if (k.x > FB - KR) { k.x = FB - KR; k.vx = -Math.abs(k.vx); tr = true; }
    if (k.y < KR) { k.y = KR; k.vy = Math.abs(k.vy); tr = true; }
    if (tr) flachFix(k);
    if (stoss(L, k)) tr = true;
    if (tr) { abpr++; pts.push([k.x, k.y, 1]); if (abpr > maxAbpr && nach < 0) nach = 0; }
    if (nach >= 0) { nach += 5; if (nach > 90) { pts.push([k.x, k.y]); break; } }
    if (k.y >= BODEN && k.vy > 0) { pts.push([k.x, k.y]); break; }
    if (i % 6 === 0) pts.push([k.x, k.y]);
  }
  return pts;
}

/* ================= Treffer & Schaden ================= */
function geistWeg(L) { return L.welle % 2 === 0; }
function zentrum(b) { return [(b.c + b.w / 2) * Z, (b.r + b.h / 2) * Z]; }
function nachbarn(L, b, art) {
  var out = [], seen = {}; seen[b.id] = 1;
  for (var r = b.r - 1; r <= b.r + b.h; r++) for (var c = b.c - 1; c <= b.c + b.w; c++) {
    if (r < 0 || r >= L.g.length || c < 0 || c >= SP) continue;
    var innenR = r >= b.r && r < b.r + b.h, innenC = c >= b.c && c < b.c + b.w;
    if (innenR && innenC) continue;
    if (art === 'lr' && !innenR) continue;
    if (art === 'kreuz' && !innenR && !innenC) continue;
    var n = L.g[r][c]; if (n && !n.tot && !seen[n.id]) { seen[n.id] = 1; out.push(n); }
  }
  return out;
}
function kette(S, L, b, n, D, t, ev, frost) {
  var z = zentrum(b), kand = [];
  L.bl.forEach(function (x) { if (x.tot || x === b) return; var q = zentrum(x), d = Math.hypot(q[0] - z[0], q[1] - z[1]); if (d < 360) kand.push({ x: x, d: d, q: q }); });
  kand.sort(function (a, c) { return a.d - c.d; });
  kand = kand.slice(0, n);
  if (!kand.length) return;
  if (ev) ev.push({ a: 'blitz', von: z, zu: kand.map(function (o) { return o.q; }), t: t });
  kand.forEach(function (o) { if (frost) o.x.frost = 1; schaden(S, L, o.x, D, t, ev); });
}
function treffer(S, L, b, k, ev) {
  var D = dmgBasis(S, L) * STF[k.st] * meisterMult(S, k.t), t = k.t, krit = rnd() < L.krit;
  if (krit) D *= 2;
  if (ev) ev.push({ a: 'tock', t: t, x: k.x, y: k.y, id: b.id, boss: b.art === 'boss' });
  /* Schild des Kristall-Königs schluckt Treffer */
  if (b.schild > 0) { b.schild--; b.wk = 1; if (ev) ev.push({ a: 'schild', z: zentrum(b), rest: b.schild, id: b.id }); return; }
  var nb;
  switch (t) {
    case 'feuer': schaden(S, L, b, D, t, ev, krit); nb = nachbarn(L, b, 'lr'); nb.forEach(function (n) { schaden(S, L, n, D * (0.3 + 0.1 * k.st), t, ev); }); if (ev && nb.length) ev.push({ a: 'flamme', z: zentrum(b), zu: nb.map(zentrum) }); break;
    case 'eis': b.frost = 1; schaden(S, L, b, D, t, ev, krit); break;
    case 'blitz': schaden(S, L, b, D, t, ev, krit); kette(S, L, b, 1 + k.st, D * 0.6, t, ev, false); break;
    case 'gift': schaden(S, L, b, D * 0.6, t, ev, krit); if (!b.tot) b.gift = (b.gift || 0) + D * (0.35 + 0.2 * k.st); break;
    case 'stahl': schaden(S, L, b, D * (1.5 + 0.15 * k.st), t, ev, krit); break;
    case 'plasma': schaden(S, L, b, D * 1.25, t, ev, krit); break;
    case 'dampf': b.frost = 1; schaden(S, L, b, D, t, ev, krit); nb = nachbarn(L, b, 'rund'); nb.forEach(function (n) { n.frost = 1; schaden(S, L, n, D * 0.5, t, ev); }); if (ev) ev.push({ a: 'ring', z: zentrum(b), t: t, r: 160 }); break;
    case 'sturm': b.frost = 1; schaden(S, L, b, D, t, ev, krit); kette(S, L, b, 3 + k.st, D * 0.7, t, ev, true); break;
    case 'saeure': schaden(S, L, b, D * 0.8, t, ev, krit); nb = nachbarn(L, b, 'rund'); [b].concat(nb).forEach(function (n) { if (!n.tot) n.gift = (n.gift || 0) + D * (0.3 + 0.15 * k.st); }); if (ev) ev.push({ a: 'ring', z: zentrum(b), t: t, r: 160 }); break;
    case 'meteor': schaden(S, L, b, D * (2.5 + 0.5 * k.st), t, ev, krit); nb = nachbarn(L, b, 'kreuz'); nb.forEach(function (n) { schaden(S, L, n, D * 0.7, t, ev); }); if (ev) ev.push({ a: 'ring', z: zentrum(b), t: t, r: 130 }); break;
    case 'hagel': b.frost = 1; schaden(S, L, b, D * (1.8 + 0.2 * k.st), t, ev, krit); break;
    default: schaden(S, L, b, D, t, ev, krit);
  }
}
function schaden(S, L, b, D, t, ev, krit) {
  if (b.tot || D <= 0) return;
  var f = 1;
  if (b.frost) f *= 1.5;
  if (b.art === 'eis') f *= FEUERIG[t] ? 2 : 0.75;
  if (b.art === 'panzer') f *= KNACKT[t] ? 2 : 0.5;
  var d = D * f, echt = Math.min(d, b.hp);
  b.hp -= d; b.wk = 1;
  L.wert = (L.wert || 0) + echt * (1 + b.r / 6);
  if (ev) { var z = zentrum(b); ev.push({ a: 'zahl', x: z[0], y: z[1], v: d, krit: !!krit, t: t, id: b.id, boss: b.art === 'boss' }); }
  if (b.hp < 1) zerstoere(S, L, b, ev, t);
}
function zerstoere(S, L, b, ev, t) {
  if (b.tot) return;
  b.tot = true; b.hp = 0;
  for (var r = b.r; r < b.r + b.h; r++) for (var c = b.c; c < b.c + b.w; c++) if (L.g[r] && L.g[r][c] === b) L.g[r][c] = null;
  var mm = muenzMult(S), g = G(L.nr), m = Math.max(1, Math.round(b.max * BAL.muenz / 10 * mm)), kr = 0;
  if (b.art === 'gold') m *= 5;
  if (b.art === 'krist') kr = 1;
  if (b.art === 'boss') {
    /* der einzige Endgegner des Schachts bringt so viel wie früher alle drei zusammen */
    m = Math.round(90 * g * mm * (1 + L.welle / 8)); kr = 3 * (1 + Math.floor(L.nr / 2));
    L.bossTot++; L.truheBoss = 1;
    if (b.fin) L.sieg = true;
  }
  L.mNeu += m; L.muenzen += m; L.kNeu += kr; L.krist += kr; L.zerlegt++;
  L.tiefe = (L.tiefe || 0) + (b.r + b.h) * (b.r + b.h) * 4;
  if (ev) ev.push({ a: 'bruch', id: b.id, c: b.c, r: b.r, w: b.w, h: b.h, art: b.art, m: m, kr: kr, t: t, fin: b.fin });
  if (b.art === 'geschenk') { L.extraTruhe = (L.extraTruhe || 0) + 1; if (ev) ev.push({ a: 'geschenk', z: zentrum(b) }); }
  if (b.art === 'teiler') {
    /* zerfällt in zwei kleine Steine daneben oder darüber */
    var plaetze = [[b.c - 1, b.r], [b.c + 1, b.r], [b.c, b.r - 1], [b.c - 1, b.r - 1], [b.c + 1, b.r - 1]], neu = 0;
    for (var p = 0; p < plaetze.length && neu < 2; p++) {
      var pc = plaetze[p][0], pr = plaetze[p][1];
      if (pc < 0 || pc >= SP || pr < 0 || pr >= ZE || L.g[pr][pc] || hinterBoss(L, pc, pr)) continue;
      var hk = Math.max(10, Math.round(b.max * 0.35)), kind = { id: L.id++, c: pc, r: pr, w: 1, h: 1, art: 'stein', hp: hk, max: hk, kl: 1, von: b.id };
      L.bl.push(kind); L.g[pr][pc] = kind; neu++;
    }
    if (ev && neu) ev.push({ a: 'teilt', z: zentrum(b) });
  }
  if (b.art === 'lava') { if (ev) ev.push({ a: 'knall', z: zentrum(b), r: 150, klein: 1 }); nachbarn(L, b, 'kreuz').forEach(function (n) { schaden(S, L, n, b.max * 0.35 + dmgBasis(S, L), 'lava', ev); }); }
  if (b.art === 'bombe') { if (ev) ev.push({ a: 'knall', z: zentrum(b), r: 230 }); nachbarn(L, b, 'rund').forEach(function (n) { schaden(S, L, n, dmgBasis(S, L) * 5 + b.max * 0.5, 'bombe', ev); }); }
}
function aufheben(S, L, d, ev) {
  d.weg = 1;
  if (d.art === 'ring') { L.plus++; if (ev) ev.push({ a: 'ring+', c: d.c, r: d.r, id: d.id }); }
  else { var m = Math.max(1, Math.round(4 * G(L.nr) * muenzMult(S))); L.mNeu += m; L.muenzen += m; if (ev) ev.push({ a: 'muenze', c: d.c, r: d.r, m: m, id: d.id }); }
}

/* ================= Welle zu Ende ================= */
function verschieben(L, ev) {
  var dmg = 0, normal = false;
  L.bl.forEach(function (b) {
    if (b.tot) return;
    b.r++;
    if (b.r + b.h > ZE) {
      if (b.art === 'boss') {
        dmg += 2; if (ev) ev.push({ a: 'crash', boss: 1, c: b.c, w: b.w, id: b.id });
        if (b.fin) { b.r = 0; L.bl.forEach(function (x) { if (x !== b && !x.tot && x.r <= 1 && x.c + x.w > b.c && x.c < b.c + b.w) x.tot = true; }); }
        else b.tot = true;
      } else { normal = true; b.tot = true; if (ev) ev.push({ a: 'crash', c: b.c, w: 1, id: b.id }); }
    }
  });
  L.di.forEach(function (d) { d.r++; });
  L.di = L.di.filter(function (d) { return d.r < ZE && !d.weg; });
  L.bl = L.bl.filter(function (b) { return !b.tot; });
  if (normal) dmg += 1;
  return dmg;
}
/* gibt zurück: 'weiter' | 'truhe' | 'sieg' | 'aus' */
function welleEnde(S, L, ev) {
  gitterBauen(L);
  L.bl.forEach(function (b) {
    if (!b.tot && b.gift > 0.5) { var d = b.gift; b.gift *= 0.5; if (b.gift < 1) b.gift = 0; schaden(S, L, b, d, 'gift', ev); }
  });
  L.bl.forEach(function (b) { b.frost = 0; b.neu = 0; if (!b.tot && b.art === 'moos' && b.hp < b.max) b.hp = Math.min(b.max, b.hp + b.max * 0.08); });
  L.bl = L.bl.filter(function (b) { return !b.tot; });
  L.di = L.di.filter(function (d) { return !d.weg; });
  S.muenzen += L.mNeu; S.krist += L.kNeu; L.mNeu = 0; L.kNeu = 0;
  L.kz += L.plus; if (L.plus && ev) ev.push({ a: 'mehrKugeln', n: L.plus }); L.plus = 0;
  var bossWeg = L.truheBoss; L.truheBoss = 0;
  if (L.sieg) return 'sieg';
  /* Feld leer geräumt? Belohnung! */
  if (bossVon(L)) L.bossSalven = (L.bossSalven || 0) + 1;
  if (!L.bl.length && L.welle < WELLEN) { L.leer = (L.leer || 0) + 1; var bon =Math.round(10 * G(L.nr) * muenzMult(S) * (1 + L.welle / 5)); S.muenzen += bon; L.muenzen += bon; if (ev) ev.push({ a: 'leer', m: bon }); }
  huepfen(L, ev);
  var neu = L.welle + 1, n = neu === WELLEN ? 2 : 1, crash = 0;
  for (var i = 0; i < n; i++) crash += verschieben(L, ev);
  if (crash) { L.herz -= crash; L.herzWeg = (L.herzWeg || 0) + crash; if (ev) ev.push({ a: 'aua', n: crash }); }
  L.welle = neu;
  if (neu <= WELLEN) { spawnReihe(L, 0); if (neu === WELLEN && ev) { var shb = schacht(L.nr); ev.push({ a: 'bossKommt', name: shb.boss, fin: neu >= WELLEN, tat: TATEN[shb.tat] }); } }
  gitterBauen(L);
  bossTat(S, L, ev);
  entdecke(S, L, ev);
  if (L.herz <= 0) { L.herz = 0; return 'aus'; }
  var extra = L.extraTruhe || 0; L.extraTruhe = 0;
  var regel = bossWeg || (neu - 1) % 2 === 0;
  L.truheAnz = (regel ? 1 : 0) + extra;
  if (L.truheAnz) { L.truheMitBoss = bossWeg ? 1 : 0; L.truheGeschenk = extra; return 'truhe'; }
  return 'weiter';
}
/* 👣 Hüpfer springen vor dem Nachrücken ein Feld zur Seite */
function huepfen(L, ev) {
  gitterBauen(L);
  L.bl.forEach(function (b) {
    if (b.tot || b.art !== 'wander') return;
    if (!b.dir) b.dir = rnd() < 0.5 ? -1 : 1;
    for (var v = 0; v < 2; v++) {
      var c = b.c + b.dir;
      if (c >= 0 && c < SP && !L.g[b.r][c] && !hinterBoss(L, c, b.r)) { L.g[b.r][b.c] = null; b.c = c; L.g[b.r][c] = b; b.hupf = 1; if (ev) ev.push({ a: 'hupf', id: b.id }); return; }
      b.dir = -b.dir;
    }
  });
}
/* Endgegner-Tricks: jede zweite Welle, solange er lebt (jede Welle wäre zäh) */
function bossTat(S, L, ev) {
  var B = bossVon(L); if (!B || B.neu || (L.bossSalven || 0) % 2 === 0) return;
  var sh = schacht(L.nr), tat = sh.tat, hpB = hpFuer(L.nr, Math.min(L.welle, WELLEN)) * ((sh.bes && sh.bes.hp) || 1), ziele = [], txt = null;
  if (tat === 'alles') tat = ['brocken', 'heilen', 'frieren', 'glut', 'schild', 'fressen', 'laden'][Math.floor(rnd() * 7)];
  var steine = L.bl.filter(function (b) { return !b.tot && b.art !== 'boss'; });
  switch (tat) {
    case 'brocken': case 'glut':
      /* nie direkt hinter den Endgegner werfen – dort verdeckt sein dicker Körper den Stein */
      freieFelder(L, 0, 2).filter(function (p) { return !hinterBoss(L, p[0], p[1]); }).slice(0, L.nr === 1 ? 1 : 2).forEach(function (p) {
        var hp = Math.max(10, Math.round(hpB * 0.6)), nb = { id: L.id++, c: p[0], r: p[1], w: 1, h: 1, art: tat === 'glut' ? 'lava' : 'stein', hp: hp, max: hp, wurf: B.id };
        L.bl.push(nb); ziele.push(zentrum(nb));
      });
      if (ziele.length) txt = tat === 'glut' ? '🌋 ¡Lluvia de lava!' : '🪨 ¡Pedrada!';
      break;
    case 'heilen':
      steine.forEach(function (b) { if (b.hp < b.max) { b.hp = Math.min(b.max, b.hp + b.max * 0.12); ziele.push(zentrum(b)); } });
      if (B.hp < B.max) B.hp = Math.min(B.max, B.hp + B.max * 0.025);
      txt = '🌿 ¡Curación total!';
      break;
    case 'frieren':
      mische(steine.filter(function (b) { return b.art === 'stein'; })).slice(0, 2).forEach(function (b) { b.art = 'eis'; b.hp *= 1.2; b.max *= 1.2; ziele.push(zentrum(b)); });
      if (ziele.length) txt = '❄️ ¡Hechizo de hielo!';
      break;
    case 'schild':
      if (!(B.schild > 0)) { B.schild = 3 + Math.floor(L.nr / 8); txt = '💠 ¡Escudo de cristal!'; }
      break;
    case 'fressen':
      nachbarn(L, B, 'rund').filter(function (n) { return n.art !== 'boss'; }).slice(0, 2).forEach(function (n) {
        B.hp += n.hp * 0.5; B.max += n.hp * 0.5; n.tot = true; ziele.push(zentrum(n));
        if (ev) ev.push({ a: 'gefressen', id: n.id, c: n.c, r: n.r, art: n.art });
      });
      if (ziele.length) txt = '🍽️ ¡Ñam!';
      break;
    case 'laden':
      mische(steine.slice()).slice(0, 3).forEach(function (b) { b.hp *= 1.4; b.max *= 1.4; ziele.push(zentrum(b)); });
      if (ziele.length) txt = '⚡ ¡Supercarga!';
      break;
  }
  L.bl = L.bl.filter(function (b) { return !b.tot; });
  gitterBauen(L);
  if (txt && ev) ev.push({ a: 'bossTat', tat: tat, txt: txt, name: sh.boss, von: zentrum(B), zu: ziele, id: B.id });
}
/* Neue Steinsorte zum ersten Mal gesehen? */
function entdecke(S, L, ev) {
  if (!S.entdeckt) return;
  L.bl.forEach(function (b) {
    if (b.tot || S.entdeckt[b.art]) return;
    S.entdeckt[b.art] = 1;
    if (ev && b.art !== 'boss') ev.push({ a: 'neuStein', art: b.art, id: b.id });
  });
}

/* ================= Truhen-Karten ================= */
function slotVon(L, t) { for (var i = 0; i < L.slots.length; i++) if (L.slots[i].t === t) return L.slots[i]; return null; }
function fusionAb(S) { return S.extras && S.extras.fusion2 ? 2 : 3; }
function karten(S, L) {
  var alle = [], ab = fusionAb(S), anzahl = S.extras && S.extras.karte4 ? 4 : 3;
  FUSION.forEach(function (f) {
    var R = KT[f].aus, a = slotVon(L, R[0]), b = slotVon(L, R[1]);
    if (a && b && a.st >= ab && b.st >= ab && !slotVon(L, f)) alle.push({ art: 'fusion', t: f, a: R[0], b: R[1], prio: 100 + rnd() });
  });
  var steine = L.bl.filter(function (b) { return !b.tot && b.art !== 'boss'; });
  if (steine.filter(function (b) { return b.art === 'stein'; }).length >= 3) alle.push({ art: 'bomben', prio: 9 + rnd() * 16 });
  if (steine.length >= 5) alle.push({ art: 'blitzschlag', prio: 8 + rnd() * 16 });
  if (L.slots.length < maxSlots(S)) GRUND.forEach(function (t) { if (S.frei[t] && !slotVon(L, t)) alle.push({ art: 'neu', t: t, prio: 32 + rnd() * 22 }); });
  L.slots.forEach(function (s) { if (s.st < 3) alle.push({ art: 'stufe', t: s.t, prio: 26 + rnd() * 26 + (KT[s.t].aus ? 8 : 0) }); });
  alle.push({ art: 'kugeln', n: 2 + (L.nr >= 4 ? 1 : 0), prio: 22 + rnd() * 24 });
  alle.push({ art: 'schaden', prio: 16 + rnd() * 20 });
  if (L.herz < L.herzMax + 2) alle.push({ art: 'herz', prio: L.herz <= 1 ? 70 : 8 + rnd() * 16 });
  alle.push({ art: 'krit', prio: 6 + rnd() * 14 });
  alle.push({ art: 'geld', m: Math.round(18 * G(L.nr) * muenzMult(S) * (1 + L.welle / 6)), prio: 5 + rnd() * 12 });
  if (L.truheMitBoss) alle.forEach(function (k) { if (k.art === 'fusion' || k.art === 'neu') k.prio += 15; });
  alle.sort(function (a, b) { return b.prio - a.prio; });
  var out = [], stufen = 0;
  for (var i = 0; i < alle.length && out.length < anzahl; i++) {
    var k = alle[i];
    if (k.art === 'stufe' && stufen >= 2) continue;
    if (k.art === 'stufe') stufen++;
    out.push(k);
  }
  return out;
}
function waehle(S, L, k, ev) {
  var s, steine = L.bl.filter(function (b) { return !b.tot && b.art !== 'boss'; });
  switch (k.art) {
    case 'bomben':
      mische(steine.filter(function (b) { return b.art === 'stein'; })).slice(0, 3).forEach(function (b) { b.art = 'bombe'; b.wk = 1; if (ev) ev.push({ a: 'verwandelt', z: zentrum(b), art: 'bombe' }); });
      break;
    case 'blitzschlag':
      if (ev) ev.push({ a: 'blitz', von: [KX, -150], zu: steine.map(zentrum), t: 'blitz' });
      gitterBauen(L);
      steine.forEach(function (b) { schaden(S, L, b, b.hp * 0.35, 'blitz', ev); });
      var B = bossVon(L); if (B) schaden(S, L, B, B.hp * 0.1, 'blitz', ev);
      break;
    case 'fusion':
      var ia = L.slots.indexOf(slotVon(L, k.a));
      L.slots = L.slots.filter(function (x) { return x.t !== k.a && x.t !== k.b; });
      L.slots.splice(Math.min(ia, L.slots.length), 0, { t: k.t, st: 1 });
      break;
    case 'neu': L.slots.push({ t: k.t, st: 1 }); break;
    case 'stufe': s = slotVon(L, k.t); if (s && s.st < 3) s.st++; break;
    case 'kugeln': L.kz += k.n; break;
    case 'schaden': L.bonus += 0.2; break;
    case 'herz': L.herz++; if (L.herz > L.herzMax) L.herzMax = L.herz; break;
    case 'krit': L.krit += 0.05; break;
    case 'geld': S.muenzen += k.m; L.muenzen += k.m; break;
  }
  L.truheMitBoss = 0; L.gemischt = 0;
}

/* ================= Lauf zu Ende ================= */
function laufEnde(S, L, sieg) {
  var mm = muenzMult(S), g = G(L.nr), bonusM = 0, bonusK = 0, alt = S.rekord[L.nr] || 0, welle = sieg ? WELLEN : Math.min(WELLEN, L.welle);
  S.muenzen += L.mNeu; S.krist += L.kNeu; L.mNeu = 0; L.kNeu = 0;
  /* ⭐ Sterne: 1 = geschafft, 2 = Endgegner mit höchstens 5 Würfen besiegt, 4 = kein Leben verloren */
  var st = sieg ? 1 | ((L.bossSalven || 0) < 5 ? 2 : 0) | (!L.herzWeg ? 4 : 0) : 0;
  if (!S.sterne) S.sterne = {}; if (!S.pech) S.pech = {};
  var stAlt = S.sterne[L.nr] || 0, stNeu = st & ~stAlt;
  if (sieg) {
    bonusM = Math.round(60 * g * mm); bonusK = 2 + L.nr;
    var erstmals = !S.geschafft[L.nr]; S.geschafft[L.nr] = 1;
    if (erstmals) { bonusM *= 2; bonusK += 2; }
    S.offen = Math.max(S.offen, L.nr + 1); S.wahl = L.nr + 1; S.siege++;
    delete S.pech[L.nr];
  } else S.pech[L.nr] = (S.pech[L.nr] || 0) + 1;
  for (var b = 1; b <= 4; b <<= 1) if (stNeu & b) bonusK += 3;
  S.sterne[L.nr] = stAlt | st;
  S.muenzen += bonusM; S.krist += bonusK;
  if (welle > alt) S.rekord[L.nr] = welle;
  S.laeufe++; S.besiegt += L.bossTot; S.zerlegt += L.zerlegt;
  S.lauf = null;
  return { sieg: sieg, nr: L.nr, welle: welle, neuRekord: welle > alt && alt > 0, muenzen: L.muenzen + bonusM, krist: L.krist + bonusK, bonusM: bonusM, bonusK: bonusK, erstmals: sieg && erstmals,
    sterne: st, sterneAlt: stAlt, sterneNeu: stNeu, rwNaechst: sieg ? 0 : Math.min(BAL.rwMax, S.pech[L.nr]) };
}
function sterneGesamt(S) { var n = 0, k; for (k in (S.sterne || {})) { var v = S.sterne[k]; n += (v & 1 ? 1 : 0) + (v & 2 ? 1 : 0) + (v & 4 ? 1 : 0); } return n; }
function dorfKaufen(S, id) {
  var d = dorfDef(id); if (!d) return false;
  var l = lv(S, id); if (l >= d.max) return false;
  var k = kosten(d, l); if (S.muenzen < k) return false;
  S.muenzen -= k; S.dorf[id] = l + 1; return true;
}
function laborKaufen(S, t) {
  if (t === 'platz5') { if (S.platz5 || S.krist < PLATZ5) return false; S.krist -= PLATZ5; S.platz5 = 1; return true; }
  for (var j = 0; j < EXTRAS.length; j++) if (EXTRAS[j].id === t) { if (S.extras[t] || S.krist < EXTRAS[j].k) return false; S.krist -= EXTRAS[j].k; S.extras[t] = 1; return true; }
  for (var i = 0; i < LABOR.length; i++) if (LABOR[i].t === t) { if (S.frei[t] || S.krist < LABOR[i].k) return false; S.krist -= LABOR[i].k; S.frei[t] = 1; return true; }
  return false;
}

/* ================= Speichern ================= */
function zumSpeicher(L) {
  var o = {}, k;
  for (k in L) if (k !== 'g' && k !== 'flug') o[k] = L[k];
  o.bl = L.bl.filter(function (b) { return !b.tot; }).map(function (b) { var x = {}, q; for (q in b) if (q !== 'wk') x[q] = b[q]; return x; });
  o.di = L.di.filter(function (d) { return !d.weg; });
  o.phase = L.phase === 'karte' ? 'karte' : 'ziel';
  return JSON.parse(JSON.stringify(o));
}
function ausSpeicher(o) {
  var L = JSON.parse(JSON.stringify(o));
  L.flug = null; if (L.phase !== 'karte') L.phase = 'ziel';
  gitterBauen(L);
  return L;
}

/* ================= Balance-Simulation (ohne Bild) ================= */
function klonen(L) {
  var C = {}, k;
  for (k in L) if (k !== 'g' && k !== 'flug') C[k] = L[k];
  C.bl = L.bl.map(function (b) { var x = {}, q; for (q in b) x[q] = b[q]; return x; });
  C.di = L.di.map(function (d) { return { id: d.id, c: d.c, r: d.r, art: d.art, weg: d.weg }; });
  C.slots = L.slots.map(function (s) { return { t: s.t, st: s.st }; });
  C.flug = null; gitterBauen(C);
  return C;
}
function laufSalve(S, L, ev) { var t = 0; while (L.phase === 'flug' && t < 60) { schritt(S, L, 1 / 150, ev); t += 1 / 150; if (ev && ev.length > 400) ev.length = 0; } }
function botZiel(S, L, kand) {
  var best = -Math.PI / 2, bw = -1, Sd = { dorf: S.dorf, frei: S.frei, muenzen: 0, krist: 0 };
  for (var i = 0; i < kand; i++) {
    var w = -Math.PI * (0.07 + 0.86 * (i + rnd()) / kand), C = klonen(L);
    feuern(C, w); laufSalve(Sd, C, null);
    var sc = C.wert + C.tiefe * 3;
    if (sc > bw) { bw = sc; best = w; }
  }
  return best;
}
function simLauf(S, nr, kand) {
  var L = neuerLauf(S, nr), e;
  while (L.startKarten > 0) { waehle(S, L, karten(S, L)[0]); L.startKarten--; }
  for (var guard = 0; guard < 120; guard++) {
    feuern(L, botZiel(S, L, kand || 6)); laufSalve(S, L, null);
    e = welleEnde(S, L, null);
    if (e === 'sieg' || e === 'aus') return { L: L, info: laufEnde(S, L, e === 'sieg') };
    while (L.truheAnz > 0) { waehle(S, L, karten(S, L)[0]); L.truheAnz--; }
  }
  return { L: L, info: laufEnde(S, L, false) };
}
/* Bot im Dorf: kauft abwechselnd das Günstigste aus „Bester Kauf“ und Kugel-Training */
function botDorf(S) {
  var n = 0;
  for (var g = 0; g < 400; g++) {
    var id = besterKauf(S), kd = id ? kosten(dorfDef(id), lv(S, id)) : Infinity, mt = null, km = Infinity;
    ['normal', 'feuer', 'eis', 'blitz', 'stahl'].forEach(function (t) { if (S.frei[t]) { var k = meisterKosten(S, t) * 1.6; if (k < km) { km = k; mt = t; } } });
    if (kd <= km) { if (!id || !dorfKaufen(S, id)) break; } else if (!meisterKaufen(S, mt)) break;
    n++;
  }
  LABOR.forEach(function (l) { laborKaufen(S, l.t); });
  if (S.frei.stahl) laborKaufen(S, 'platz5');
  EXTRAS.forEach(function (x) { laborKaufen(S, x.id); });
  return n;
}
/* simKarriere(30): spielt 30 Läufe hintereinander (immer im höchsten offenen Schacht) und kauft dazwischen im Dorf */
function simKarriere(laeufe, kand) {
  var S = neuS(), log = [];
  for (var i = 0; i < laeufe; i++) {
    var nr = S.offen, r = simLauf(S, nr, kand), gekauft = botDorf(S);
    log.push({ lauf: i + 1, schacht: nr, sieg: r.info.sieg, welle: r.info.welle, herz: r.L.herz, muenzen: r.info.muenzen, krist: r.info.krist, kugeln: r.L.kz, slots: r.L.slots.map(function (s) { return s.t + s.st; }).join(' '), schmiede: lv(S, 'schmiede'), werkstatt: lv(S, 'werkstatt'), gekauft: gekauft });
  }
  return log;
}

window.KugelKern = {
  SP: SP, ZE: ZE, Z: Z, FB: FB, FH: FH, FV: FV, MAUER: MAUER, KX: KX, KY: KY, BODEN: BODEN, KR: KR, TEMPO: TEMPO, WELLEN: WELLEN,
  BAL: BAL, STF: STF, SCH: SCH, ART: ART, KT: KT, GRUND: GRUND, FUSION: FUSION, LABOR: LABOR, PLATZ5: PLATZ5, DORF: DORF,
  BES: BES, TATEN: TATEN, EXTRAS: EXTRAS, MEISTER: MEISTER, KNACKT: KNACKT, geistWeg: geistWeg, fusionAb: fusionAb, sterneGesamt: sterneGesamt,
  meisterLv: meisterLv, meisterMult: meisterMult, meisterKosten: meisterKosten, meisterKaufen: meisterKaufen, entdecke: entdecke,
  schacht: schacht, G: G, lv: lv, kosten: kosten, dorfDef: dorfDef, muenzMult: muenzMult, maxSlots: maxSlots, schatzRate: schatzRate,
  besterKauf: besterKauf, ausbauMoeglich: ausbauMoeglich, neuS: neuS, ergaenze: ergaenze, neuerLauf: neuerLauf, gitterBauen: gitterBauen,
  bossVon: bossVon, feuern: feuern, schritt: schritt, zurueckholen: zurueckholen, bahn: bahn, welleEnde: welleEnde, karten: karten,
  waehle: waehle, slotVon: slotVon, laufEnde: laufEnde, dorfKaufen: dorfKaufen, laborKaufen: laborKaufen, zumSpeicher: zumSpeicher,
  ausSpeicher: ausSpeicher, dmgBasis: dmgBasis, klonen: klonen, laufSalve: laufSalve, simLauf: simLauf, simKarriere: simKarriere, botDorf: botDorf, botZiel: botZiel,
  setzeZufall: function (f) { zufall = f || Math.random; }
};
})();
/* 🔮 Kugel-Sturm – Teil 2: Welt (3D-Bild mit three.js)
   Eine Höhle je Schacht: Felsen, Licht und Nebel, Fackeln, Pilze, Eiszapfen, Lava, Kristalle …
   Steine mit runden Kanten und Schatten, leuchtende Kugeln, die die Steine anstrahlen,
   Splitter, Funken, Druckwellen, Blitze. Zahlen und Schilder malt eine 2D-Ebene obendrauf. */
(function () {
'use strict';
var T, K, PI = Math.PI;
var SCHRIFT = '"SpielSchrift", ui-rounded, "Nunito", "Segoe UI", system-ui, sans-serif';
var EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

/* Feld → 3D: die Feldmitte liegt im Ursprung (FB/2, FH/2) */
function wx(x) { return (x - K.FB / 2) / 100; }
function wz(y) { return (y - K.FH / 2) / 100; }
/* halbe Feldbreite in 3D (Innenkante der Seitenwände) */
function hb() { return K.FB / 200; }
function zufallsQuelle(s) { s = s >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function hash(n) { n = Math.imul(n ^ 0x9e3779b9, 2654435761) >>> 0; n ^= n >>> 15; return (n % 10000) / 10000; }
function hex(c) { return '#' + ('000000' + c.toString(16)).slice(-6); }

/* ================= Farbwelten je Schacht ================= */
var THEMEN = [
  { boden: ['#ead6ae', '#c4a67c'], fels: 0x9a7656, stein: 0xd8c4a4, nebel: 0x2e1e14, hemi: [0xfff2dc, 0x6a4a30], sonne: 0xfff4e0, deko: 'fackeln', luft: 'staub', boss: 0xb08a62, glut: 0xffa040, linie: 0xff4a4a },
  { boden: ['#58775a', '#3a5640'], fels: 0x41604a, stein: 0x9db897, nebel: 0x0d1a12, hemi: [0xc8ffd8, 0x1e3020], sonne: 0xeaffe4, deko: 'pilze', luft: 'gluehwuermchen', boss: 0x5a8a50, glut: 0x6fffb0, linie: 0xff5a4a },
  { boden: ['#93b6d8', '#6286b0'], fels: 0x6a90b8, stein: 0xc4d8ec, nebel: 0x182a40, hemi: [0xe4f4ff, 0x2a3a58], sonne: 0xeef8ff, deko: 'zapfen', luft: 'schnee', boss: 0x86aed4, glut: 0x8fe8ff, linie: 0xff4a6a },
  { boden: ['#6a463a', '#432a24'], fels: 0x51322a, stein: 0xa47e72, nebel: 0x220c08, hemi: [0xffcbb0, 0x40180a], sonne: 0xffdcb8, deko: 'lava', luft: 'glut', boss: 0x7a4232, glut: 0xff7a2a, linie: 0xffd04a },
  { boden: ['#56467a', '#372a5c'], fels: 0x433468, stein: 0xab9bd2, nebel: 0x140c2a, hemi: [0xe6d2ff, 0x2a1a44], sonne: 0xf4e8ff, deko: 'kristalle', luft: 'funkeln', boss: 0x7258aa, glut: 0xd08cff, linie: 0xff4a8a },
  { boden: ['#7a6842', '#544428'], fels: 0x5e4c2a, stein: 0xc8b27e, nebel: 0x1c1506, hemi: [0xfff2c8, 0x3a2a10], sonne: 0xfff2d8, deko: 'gold', luft: 'goldstaub', boss: 0x957432, glut: 0xffd24a, linie: 0xff4a4a },
  { boden: ['#46587a', '#2c3a56'], fels: 0x2e3b58, stein: 0x9aaac8, nebel: 0x0b1120, hemi: [0xcfe0ff, 0x1a2234], sonne: 0xdeebff, deko: 'saeulen', luft: 'regen', boss: 0x52648a, glut: 0x7ab8ff, linie: 0xff4a4a },
  { boden: ['#575260', '#36323e'], fels: 0x3a3642, stein: 0x9a94a6, nebel: 0x0c0a10, hemi: [0xe6daff, 0x201828], sonne: 0xf2eaff, deko: 'ruinen', luft: 'runen', boss: 0x564a62, glut: 0xb08cff, linie: 0xff4a4a }
];
/* Steinfarben je Welt: kühl = schwach, warm = stark (man sieht sofort, welcher Stein zäh ist) */
var STEINFARBEN = [
  ['#3fc2ff', '#4fdc7a', '#b07aff', '#ff8a3a', '#ff4a6a'],
  ['#a6f27a', '#5fe0b0', '#ffe066', '#ffa64d', '#ff6b6b'],
  ['#1f8cff', '#4a5cff', '#8a4cff', '#cc46d8', '#ff3a82'],
  ['#ffd36b', '#ffab4a', '#ff7a3a', '#ff4a4a', '#d43a8a'],
  ['#8fe8ff', '#a8a0ff', '#d08cff', '#ff7ad8', '#ff5a8a'],
  ['#fff08a', '#ffd24a', '#ffaa3a', '#ff7a4a', '#e04a6a'],
  ['#8ff8ff', '#6ac8ff', '#7a8aff', '#b07aff', '#ff6ac8'],
  ['#7affc8', '#6ac8ff', '#ffd66a', '#ff8a5a', '#e05aa0']
];
var ARTFARBE = { moos: 0x8fbf6a, eis: 0x8fd8ff, lava: 0x4a2e28, krist: 0xc08cff, gold: 0xffcf40, bombe: 0xe03a3a, teiler: 0xff8ad8, panzer: 0xb8c4d6, wander: 0x5ee0b0, geist: 0xd8d0ff, geschenk: 0xe8344a };
/* feste Farbe je Sorte (normale Steine bekommen die Farbstufen der Welt) */
var FESTFARBE = { moos: 0xa8b89a, bombe: 0xe03a3a, teiler: 0xff8ad8, panzer: 0x9ea9c0, wander: 0x5ee0b0, geist: 0xb8a2ff, geschenk: 0xe8344a };
var ICON = { krist: '💎', gold: '🪙', bombe: '💣', teiler: '➗', panzer: '🛡️', wander: '👣', geist: '👻', geschenk: '🎁' };

/* ================= Texturen (gemalt, nichts geladen) ================= */
function leinwand(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { willReadFrequently: true }); return c; }
function texAus(c, rep, srgb) {
  var t = new T.CanvasTexture(c);
  if (srgb !== false) t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]);
  t.anisotropy = 4; return t;
}
function flecken(x, w, h, n, R, farben, a0, a1) {
  for (var i = 0; i < n; i++) {
    var px = R() * w, py = R() * h, r = (0.3 + R()) * (w / 18);
    x.globalAlpha = a0 + R() * (a1 - a0); x.fillStyle = farben[Math.floor(R() * farben.length)];
    x.beginPath(); x.arc(px, py, r, 0, PI * 2); x.fill();
    if (px < r) { x.beginPath(); x.arc(px + w, py, r, 0, PI * 2); x.fill(); }
    if (py < r) { x.beginPath(); x.arc(px, py + h, r, 0, PI * 2); x.fill(); }
  }
  x.globalAlpha = 1;
}
function steinTex() {
  var c = leinwand(256, 256), x = c.getContext('2d'), R = zufallsQuelle(11);
  x.fillStyle = '#d9d6de'; x.fillRect(0, 0, 256, 256);
  flecken(x, 256, 256, 90, R, ['#ffffff', '#b9b4c2', '#a7a1b2'], 0.08, 0.22);
  for (var i = 0; i < 1600; i++) { x.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(60,50,70,.22)'; x.fillRect(R() * 256, R() * 256, 1.5, 1.5); }
  x.strokeStyle = 'rgba(90,80,100,.18)'; x.lineWidth = 2;
  for (i = 0; i < 5; i++) { x.beginPath(); var y = R() * 256; x.moveTo(0, y); for (var k = 1; k <= 8; k++) x.lineTo(k * 32, y + (R() - 0.5) * 14); x.stroke(); }
  return texAus(c, [1, 1]);
}
function bodenTex(th) {
  var c = leinwand(512, 512), x = c.getContext('2d'), R = zufallsQuelle(23), n = 4, s = 512 / n;
  x.fillStyle = th.boden[1]; x.fillRect(0, 0, 512, 512);
  var a = new T.Color(th.boden[0]), b = new T.Color(th.boden[1]);
  for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) {
    var f = a.clone().lerp(b, R() * 0.7), hell = 0.85 + R() * 0.3; f.multiplyScalar(hell);
    var q = 7, x0 = i * s + 4 + R() * q, y0 = j * s + 4 + R() * q, x1 = (i + 1) * s - 4 - R() * q, y1 = (j + 1) * s - 4 - R() * q;
    x.fillStyle = '#' + f.getHexString();
    x.beginPath(); x.moveTo(x0 + 10, y0); x.lineTo(x1 - 8, y0 + R() * 4); x.quadraticCurveTo(x1, y0, x1, y0 + 10); x.lineTo(x1 - R() * 4, y1 - 9); x.quadraticCurveTo(x1, y1, x1 - 10, y1); x.lineTo(x0 + 9, y1 - R() * 4); x.quadraticCurveTo(x0, y1, x0, y1 - 10); x.lineTo(x0 + R() * 4, y0 + 9); x.quadraticCurveTo(x0, y0, x0 + 10, y0); x.fill();
    x.save(); x.clip(); flecken(x, 512, 512, 6, R, ['#ffffff', '#000000'], 0.03, 0.08); x.restore();
    x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 2; x.beginPath(); x.moveTo(x0 + 10, y0 + 2); x.lineTo(x1 - 10, y0 + 2); x.stroke();
  }
  for (i = 0; i < 2500; i++) { x.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.14)'; x.fillRect(R() * 512, R() * 512, 2, 2); }
  return texAus(c, [3, 3.5]);
}
function felsTex() {
  var c = leinwand(256, 256), x = c.getContext('2d'), R = zufallsQuelle(5);
  x.fillStyle = '#bdbac4'; x.fillRect(0, 0, 256, 256);
  flecken(x, 256, 256, 140, R, ['#ffffff', '#8f8a99', '#6f6a79'], 0.1, 0.3);
  for (var i = 0; i < 1500; i++) { x.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.25)'; x.fillRect(R() * 256, R() * 256, 2, 2); }
  return texAus(c, [1, 1]);
}
function rissTex(stufe) {
  var c = leinwand(256, 256), x = c.getContext('2d'), R = zufallsQuelle(stufe * 31 + 7);
  x.strokeStyle = 'rgba(20,12,24,.9)'; x.lineCap = 'round'; x.lineJoin = 'round';
  var n = stufe === 1 ? 3 : 7;
  for (var i = 0; i < n; i++) {
    var px = 128 + (R() - 0.5) * 60, py = 128 + (R() - 0.5) * 60, ang = R() * PI * 2;
    x.lineWidth = stufe === 1 ? 3 : 4;
    x.beginPath(); x.moveTo(px, py);
    for (var k = 0; k < 6; k++) { ang += (R() - 0.5) * 1.1; px += Math.cos(ang) * 22; py += Math.sin(ang) * 22; x.lineTo(px, py); x.lineWidth *= 0.85; }
    x.stroke();
  }
  return texAus(c, [1, 1]);
}
function lavaTex() {
  var c = leinwand(256, 256), x = c.getContext('2d'), R = zufallsQuelle(77);
  x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256);
  x.shadowColor = '#ff8a1a'; x.shadowBlur = 10; x.lineCap = 'round';
  for (var i = 0; i < 9; i++) {
    var px = R() * 256, py = R() * 256, ang = R() * PI * 2;
    x.strokeStyle = R() < 0.5 ? '#ffb040' : '#ff6a10'; x.lineWidth = 3 + R() * 3;
    x.beginPath(); x.moveTo(px, py);
    for (var k = 0; k < 7; k++) { ang += (R() - 0.5) * 1.3; px += Math.cos(ang) * 20; py += Math.sin(ang) * 20; x.lineTo(px, py); }
    x.stroke();
  }
  return texAus(c, [1, 1]);
}
function runenTex() {
  var c = leinwand(512, 256), x = c.getContext('2d'), R = zufallsQuelle(99);
  x.fillStyle = '#000'; x.fillRect(0, 0, 512, 256);
  x.strokeStyle = '#fff'; x.lineWidth = 5; x.lineCap = 'round'; x.shadowColor = '#fff'; x.shadowBlur = 8;
  for (var i = 0; i < 14; i++) {
    var px = 30 + R() * 452, py = 30 + R() * 196;
    x.beginPath(); x.moveTo(px, py);
    for (var k = 0; k < 3; k++) { if (R() < 0.5) px += (R() - 0.5) * 50; else py += (R() - 0.5) * 50; x.lineTo(px, py); }
    x.stroke();
  }
  return texAus(c, [1, 1]);
}
function glanzTex() {
  var c = leinwand(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.75)'); g.addColorStop(0.6, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  var t = new T.CanvasTexture(c); return t;
}

/* ================= Formen ================= */
function boxUV(g, s) {
  var p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (var i = 0; i < p.count; i++) {
    var ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), u, v;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); } else if (ax >= az) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u * s + 0.5; uv[i * 2 + 1] = v * s + 0.5;
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
}
function rundKiste(w, d, h, r, b) {
  var s = new T.Shape(), x = -w / 2 + b, y = -d / 2 + b, W = w - 2 * b, D = d - 2 * b, rr = Math.max(0.01, r - b);
  s.moveTo(x + rr, y); s.lineTo(x + W - rr, y); s.quadraticCurveTo(x + W, y, x + W, y + rr); s.lineTo(x + W, y + D - rr);
  s.quadraticCurveTo(x + W, y + D, x + W - rr, y + D); s.lineTo(x + rr, y + D); s.quadraticCurveTo(x, y + D, x, y + D - rr);
  s.lineTo(x, y + rr); s.quadraticCurveTo(x, y, x + rr, y);
  var g = new T.ExtrudeGeometry(s, { depth: Math.max(0.01, h - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 4 });
  g.rotateX(-PI / 2); g.translate(0, b, 0);
  boxUV(g, 1 / Math.max(w, d));
  return g;
}
function zusammen(geos) {
  var teile = geos.map(function (g) { return g.index ? g.toNonIndexed() : g; }), n = 0;
  teile.forEach(function (g) { n += g.attributes.position.count; });
  var mitUV = teile.every(function (g) { return g.attributes.uv; });
  var pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = mitUV ? new Float32Array(n * 2) : null, o = 0;
  teile.forEach(function (g) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (uv) uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; });
  var e = new T.BufferGeometry(); e.setAttribute('position', new T.BufferAttribute(pos, 3)); e.setAttribute('normal', new T.BufferAttribute(nor, 3));
  if (uv) e.setAttribute('uv', new T.BufferAttribute(uv, 2));
  return e;
}
function felsForm(seed) {
  var g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position, R = zufallsQuelle(seed), off = {};
  for (var i = 0; i < p.count; i++) {
    var key = Math.round(p.getX(i) * 100) + ',' + Math.round(p.getY(i) * 100) + ',' + Math.round(p.getZ(i) * 100);
    if (off[key] === undefined) off[key] = 0.78 + R() * 0.4;
    var f = off[key]; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.85, p.getZ(i) * f);
  }
  g.computeVertexNormals(); boxUV(g, 0.5);
  return g;
}

/* ================= Glimmer: leuchtende Punkte (Funken, Spuren, Staub) ================= */
function Glimmer(szene, tex, max) {
  this.max = max; this.n = 0;
  var A = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'r', 'g', 'b', 's', 'l', 'm', 'gr', 'dr', 'wa'];
  for (var i = 0; i < A.length; i++) this[A[i]] = new Float32Array(max);
  var geo = new T.BufferGeometry();
  this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3); this.siz = new Float32Array(max);
  geo.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('aCol', new T.BufferAttribute(this.col, 3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('aSize', new T.BufferAttribute(this.siz, 1).setUsage(T.DynamicDrawUsage));
  this.mat = new T.ShaderMaterial({
    uniforms: { uTex: { value: tex }, uPx: { value: 500 } },
    vertexShader: 'attribute float aSize; attribute vec3 aCol; varying vec3 vCol; uniform float uPx;' +
      'void main(){ vCol = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uPx / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D uTex; varying vec3 vCol; void main(){ float a = texture2D(uTex, gl_PointCoord).a; gl_FragColor = vec4(vCol * a, a); }',
    transparent: true, depthWrite: false, blending: T.AdditiveBlending
  });
  this.geo = geo;
  this.pts = new T.Points(geo, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 5;
  szene.add(this.pts);
  this.tmp = new T.Color();
}
/* l = Lebensdauer, gr = Schwerkraft, dr = Bremsen, wa = 1: wächst statt schrumpft */
Glimmer.prototype.neu = function (x, y, z, vx, vy, vz, farbe, s, l, gr, dr, wa) {
  if (this.n >= this.max) return;
  var i = this.n++, c = typeof farbe === 'number' ? this.tmp.setHex(farbe) : farbe;
  this.x[i] = x; this.y[i] = y; this.z[i] = z; this.vx[i] = vx; this.vy[i] = vy; this.vz[i] = vz;
  this.r[i] = c.r; this.g[i] = c.g; this.b[i] = c.b; this.s[i] = s; this.l[i] = l; this.m[i] = l; this.gr[i] = gr || 0; this.dr[i] = dr || 0; this.wa[i] = wa || 0;
};
Glimmer.prototype.schritt = function (dt) {
  var j = 0, A = this;
  for (var i = 0; i < this.n; i++) {
    A.l[i] -= dt; if (A.l[i] <= 0) continue;
    var d = 1 - A.dr[i] * dt; if (d < 0) d = 0;
    A.vx[i] *= d; A.vy[i] = A.vy[i] * d - A.gr[i] * dt; A.vz[i] *= d;
    A.x[i] += A.vx[i] * dt; A.y[i] += A.vy[i] * dt; A.z[i] += A.vz[i] * dt;
    if (A.y[i] < 0.02 && A.gr[i] > 0) { A.y[i] = 0.02; A.vy[i] *= -0.35; A.vx[i] *= 0.7; A.vz[i] *= 0.7; }
    if (j !== i) { A.x[j] = A.x[i]; A.y[j] = A.y[i]; A.z[j] = A.z[i]; A.vx[j] = A.vx[i]; A.vy[j] = A.vy[i]; A.vz[j] = A.vz[i]; A.r[j] = A.r[i]; A.g[j] = A.g[i]; A.b[j] = A.b[i]; A.s[j] = A.s[i]; A.l[j] = A.l[i]; A.m[j] = A.m[i]; A.gr[j] = A.gr[i]; A.dr[j] = A.dr[i]; A.wa[j] = A.wa[i]; }
    j++;
  }
  this.n = j;
};
Glimmer.prototype.schreiben = function (extra) {
  var k = 0, A = this, P = this.pos, C = this.col, Sz = this.siz, i;
  for (i = 0; i < this.n; i++) {
    var f = A.l[i] / A.m[i], a = f < 0.5 ? f * 2 : 1;
    P[k * 3] = A.x[i]; P[k * 3 + 1] = A.y[i]; P[k * 3 + 2] = A.z[i];
    C[k * 3] = A.r[i] * a; C[k * 3 + 1] = A.g[i] * a; C[k * 3 + 2] = A.b[i] * a;
    Sz[k] = A.wa[i] ? A.s[i] * (1.6 - f * 0.6) : A.s[i] * (0.35 + 0.65 * f);
    k++;
  }
  if (extra) for (i = 0; i < extra.length && k < this.max; i++) {
    var e = extra[i]; P[k * 3] = e[0]; P[k * 3 + 1] = e[1]; P[k * 3 + 2] = e[2]; C[k * 3] = e[3]; C[k * 3 + 1] = e[4]; C[k * 3 + 2] = e[5]; Sz[k] = e[6]; k++;
  }
  this.geo.setDrawRange(0, k);
  this.geo.attributes.position.needsUpdate = true; this.geo.attributes.aCol.needsUpdate = true; this.geo.attributes.aSize.needsUpdate = true;
};

/* ================= Die Welt ================= */
function Welt(huelle) {
  T = window.THREE; K = window.KugelKern;
  var W = this;
  this.huelle = huelle;
  this.handy = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || Math.min(screen.width, screen.height) < 600;
  var r = this.r = new T.WebGLRenderer({ antialias: true, powerPreference: this.handy ? 'default' : 'high-performance' });
  if (window.SpielBilder) SpielBilder.drei(T, r, null);   // nach einem Handy-Ausfall: Licht und Spiegelungen neu
  r.setPixelRatio(Math.min(this.handy ? 1.75 : 2, window.devicePixelRatio || 1));
  r.shadowMap.enabled = true; r.shadowMap.type = this.handy ? T.PCFShadowMap : T.PCFSoftShadowMap;
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.25;
  this.buehne = document.createElement('div'); this.buehne.className = 'ks-buehne';
  r.domElement.className = 'ks-3d'; this.buehne.appendChild(r.domElement);
  this.ov = document.createElement('canvas'); this.ov.className = 'ks-2d'; this.buehne.appendChild(this.ov);
  this.oc = this.ov.getContext('2d');
  huelle.appendChild(this.buehne);

  var sz = this.szene = new T.Scene();
  this.cam = new T.PerspectiveCamera(32, 1, 0.1, 80);
  this.raender = { oben: 90, unten: 96 };

  /* Spiegelungen für Gold, Eis und Kristall: eine kleine helle Kuppel als Umgebung */
  var es = new T.Scene(), kup = new T.Mesh(new T.SphereGeometry(10, 24, 12), new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true }));
  var kp = kup.geometry.attributes.position, kc = new Float32Array(kp.count * 3);
  for (var i = 0; i < kp.count; i++) { var hy = kp.getY(i) / 10, c = hy > 0 ? 0.55 + hy * 0.6 : 0.18 + (hy + 1) * 0.15; kc[i * 3] = c; kc[i * 3 + 1] = c * 0.97; kc[i * 3 + 2] = c * 1.05; }
  kup.geometry.setAttribute('color', new T.BufferAttribute(kc, 3)); es.add(kup);
  [[4, 6, 2], [-5, 4, -3], [0, 8, -6]].forEach(function (p) { var m = new T.Mesh(new T.PlaneGeometry(4, 2), new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide })); m.position.set(p[0], p[1], p[2]); m.lookAt(0, 0, 0); es.add(m); });
  var pm = new T.PMREMGenerator(r);
  this.umgebung = pm.fromScene(es, 0.03).texture; pm.dispose();
  sz.environment = this.umgebung; sz.environmentIntensity = 0.55;

  /* Licht */
  this.hemi = new T.HemisphereLight(0xffffff, 0x333333, 1.6); sz.add(this.hemi);
  var so = this.sonne = new T.DirectionalLight(0xffffff, 2.1);
  so.position.set(-3.5, 11, 6); so.target.position.set(0, 0, -0.4);
  so.castShadow = true; var sk = this.handy ? 1024 : 2048; so.shadow.mapSize.set(sk, sk);
  var sc = so.shadow.camera; sc.left = -(hb() + 3); sc.right = hb() + 3; sc.top = K.FH / 200 + 1.8; sc.bottom = -(K.FH / 200 + 1.8); sc.near = 2; sc.far = 26;
  so.shadow.bias = -0.0008; so.shadow.normalBias = 0.02;
  sz.add(so); sz.add(so.target);
  this.kugelLicht = [];
  for (i = 0; i < 3; i++) { var pl = new T.PointLight(0xffffff, 0, 2.6, 1.6); pl.position.set(0, 0.35, 0); sz.add(pl); this.kugelLicht.push(pl); }
  this.dekoLicht = [];
  for (i = 0; i < 2; i++) { var dl = new T.PointLight(0xffa040, 0, 6, 1.4); sz.add(dl); this.dekoLicht.push(dl); }
  this.blitzLicht = new T.PointLight(0xffffff, 0, 7, 1.3); this.blitzLicht.position.set(0, 1.2, 0); sz.add(this.blitzLicht);
  this.blitzStaerke = 0;

  /* Texturen */
  this.tex = { stein: steinTex(), fels: felsTex(), riss1: rissTex(1), riss2: rissTex(2), lava: lavaTex(), runen: runenTex(), glanz: glanzTex() };

  /* Boden */
  this.bodenMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0 });
  var boden = this.boden = new T.Mesh(new T.PlaneGeometry(30, 34), this.bodenMat);
  boden.rotation.x = -PI / 2; boden.position.set(0, 0, 0); boden.receiveShadow = true; sz.add(boden);
  /* Feld-Rand: Seiten- und Rückwand aus Stein */
  this.wandMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, map: this.tex.fels });
  var wl = wz(K.BODEN + 30) - wz(-14), wg = rundKiste(0.36, wl, 0.62, 0.08, 0.05);
  var wL = new T.Mesh(wg, this.wandMat), wR = new T.Mesh(wg, this.wandMat);
  wL.position.set(-(hb() + 0.18), 0, (wz(-14) + wz(K.BODEN + 30)) / 2); wR.position.set(hb() + 0.18, 0, wL.position.z);
  var wO = new T.Mesh(rundKiste(2 * hb() + 0.72, 0.36, 0.62, 0.08, 0.05), this.wandMat); wO.position.set(0, 0, wz(-18));
  [wL, wR, wO].forEach(function (m) { m.castShadow = true; m.receiveShadow = true; sz.add(m); });
  /* rote Linie */
  this.linieMat = new T.MeshBasicMaterial({ color: 0xff4a4a, transparent: true, opacity: 0.85 });
  var lin = this.linie = new T.Mesh(new T.PlaneGeometry(2 * hb(), 0.07), this.linieMat);
  lin.rotation.x = -PI / 2; lin.position.set(0, 0.012, wz(K.MAUER)); sz.add(lin);
  this.linieGlow = new T.Mesh(new T.PlaneGeometry(2 * hb(), 0.5), new T.MeshBasicMaterial({ color: 0xff3a3a, transparent: true, opacity: 0.22, blending: T.AdditiveBlending, depthWrite: false, map: (function () { var c = leinwand(4, 64), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 4, 64); return new T.CanvasTexture(c); })() }));
  this.linieGlow.rotation.x = -PI / 2; this.linieGlow.position.set(0, 0.014, wz(K.MAUER)); sz.add(this.linieGlow);
  /* Plattform der Kanone */
  var platt = new T.Mesh(new T.CylinderGeometry(0.95, 1.05, 0.08, 40), new T.MeshStandardMaterial({ color: 0x3a3048, roughness: 0.6, metalness: 0.3 }));
  platt.position.set(0, 0.04, wz(K.KY)); platt.receiveShadow = true; sz.add(platt);
  this.plattRing = new T.Mesh(new T.TorusGeometry(0.98, 0.03, 8, 48), new T.MeshBasicMaterial({ color: 0xffc04a }));
  this.plattRing.rotation.x = PI / 2; this.plattRing.position.set(0, 0.085, wz(K.KY)); sz.add(this.plattRing);

  /* Steine: je Sorte eine Sammel-Form (schnell auch mit vielen Steinen) */
  var MAXB = 80;
  this.formStein = rundKiste(0.92, 0.92, 0.6, 0.14, 0.07);
  this.mats = {
    stein: new T.MeshPhysicalMaterial({ color: 0xffffff, map: this.tex.stein, roughness: 0.5, metalness: 0, clearcoat: 0.75, clearcoatRoughness: 0.28 }),
    moos: new T.MeshStandardMaterial({ color: 0xffffff, map: this.tex.stein, roughness: 0.85 }),
    eis: new T.MeshStandardMaterial({ color: 0xffffff, map: this.tex.stein, roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.94, emissive: 0x1a64b0, emissiveIntensity: 0.45, envMapIntensity: 1.6 }),
    lava: new T.MeshStandardMaterial({ color: 0xffffff, map: this.tex.stein, roughness: 0.9, emissive: 0xff7a1a, emissiveMap: this.tex.lava, emissiveIntensity: 1.6 }),
    krist: new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0.25, emissive: 0x7a2adf, emissiveIntensity: 0.35, envMapIntensity: 1.8 }),
    gold: new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28, metalness: 1, envMapIntensity: 1.6, emissive: 0x4a3000, emissiveIntensity: 0.4 }),
    bombe: new T.MeshPhysicalMaterial({ color: 0xffffff, map: this.tex.stein, roughness: 0.4, metalness: 0.1, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
    teiler: new T.MeshPhysicalMaterial({ color: 0xffffff, map: this.tex.stein, roughness: 0.45, clearcoat: 0.7, clearcoatRoughness: 0.3 }),
    panzer: new T.MeshStandardMaterial({ color: 0xffffff, map: this.tex.stein, roughness: 0.3, metalness: 0.85, envMapIntensity: 1.8 }),
    wander: new T.MeshPhysicalMaterial({ color: 0xffffff, map: this.tex.stein, roughness: 0.45, clearcoat: 0.7, clearcoatRoughness: 0.3 }),
    geist: new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, transparent: true, opacity: 0.85, emissive: 0x6a3aff, emissiveIntensity: 0.75, envMapIntensity: 1.5 }),
    geschenk: new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.15 })
  };
  this.mats.eis.color.setHex(0x6cc4ff); this.mats.lava.color.setHex(0xb0482a); this.mats.krist.color.setHex(0xc896ff); this.mats.gold.color.setHex(0xffcf40);
  this.steine = {};
  for (var art in this.mats) {
    var im = new T.InstancedMesh(this.formStein, this.mats[art], MAXB);
    im.castShadow = true; im.receiveShadow = true; im.count = 0; im.frustumCulled = false;
    for (i = 0; i < MAXB; i++) im.setColorAt(i, new T.Color(1, 1, 1));
    sz.add(im); this.steine[art] = im;
  }
  /* Zusätze: Moos-Kappe, Kristall-Spitzen, Bomben-Lunte, Eis-Panzer, Risse */
  var moosForm = rundKiste(0.98, 0.98, 0.16, 0.17, 0.06);
  this.moos = this.zusatz(moosForm, new T.MeshStandardMaterial({ color: 0x5fae3c, roughness: 0.95, map: this.tex.stein }), MAXB, true);
  var sp = [], s1 = new T.OctahedronGeometry(0.16, 0); s1.scale(0.8, 1.9, 0.8); s1.translate(0, 0.28, 0); sp.push(s1);
  var s2 = new T.OctahedronGeometry(0.11, 0); s2.scale(0.8, 1.7, 0.8); s2.rotateZ(0.5); s2.translate(0.18, 0.2, 0.08); sp.push(s2);
  var s3 = new T.OctahedronGeometry(0.1, 0); s3.scale(0.8, 1.6, 0.8); s3.rotateZ(-0.45); s3.rotateX(0.3); s3.translate(-0.16, 0.18, -0.1); sp.push(s3);
  this.spitzen = this.zusatz(zusammen(sp), new T.MeshStandardMaterial({ color: 0xe6c2ff, roughness: 0.05, metalness: 0.1, emissive: 0xa050ff, emissiveIntensity: 0.9, envMapIntensity: 2 }), MAXB, true);
  var lunte = new T.CylinderGeometry(0.035, 0.035, 0.22, 8); lunte.rotateZ(0.35); lunte.translate(0.05, 0.1, 0);
  this.lunte = this.zusatz(lunte, new T.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.9 }), MAXB, false);
  this.panzer = this.zusatz(rundKiste(1.0, 1.0, 0.68, 0.18, 0.08), new T.MeshStandardMaterial({ color: 0xbfefff, roughness: 0.05, transparent: true, opacity: 0.42, emissive: 0x4ab8ff, emissiveIntensity: 0.35, depthWrite: false }), MAXB, false);
  /* Teiler: zwei Hälften mit Spalt */
  var th1 = rundKiste(0.43, 0.92, 0.6, 0.12, 0.06), th2 = rundKiste(0.43, 0.92, 0.6, 0.12, 0.06); th1.translate(-0.245, 0, 0); th2.translate(0.245, 0, 0);
  this.steine.teiler.geometry = zusammen([th1, th2]);
  /* Panzer: Nieten */
  var nie = []; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { var s = new T.SphereGeometry(0.065, 10, 8); s.translate(p[0] * 0.31, 0.6, p[1] * 0.31); nie.push(s); });
  this.nieten = this.zusatz(zusammen(nie), new T.MeshStandardMaterial({ color: 0x5a6478, metalness: 0.9, roughness: 0.25, envMapIntensity: 1.6 }), MAXB, false);
  /* Hüpfer: Kulleraugen, die in Hüpf-Richtung schauen */
  var au = []; [-1, 1].forEach(function (s) { var g = new T.SphereGeometry(0.12, 14, 10); g.scale(1, 1.15, 0.6); g.translate(s * 0.18, 0.4, 0.43); au.push(g); });
  this.augen = this.zusatz(zusammen(au), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }), MAXB, false);
  var pu = []; [-1, 1].forEach(function (s) { var g = new T.SphereGeometry(0.06, 10, 8); g.translate(s * 0.18, 0.4, 0.5); pu.push(g); });
  this.pupillen = this.zusatz(zusammen(pu), new T.MeshBasicMaterial({ color: 0x140c1c }), MAXB, false);
  /* Geschenk: goldene Bänder und Schleife */
  var sl = [new T.BoxGeometry(0.17, 0.63, 0.95), new T.BoxGeometry(0.95, 0.63, 0.17)]; sl[0].translate(0, 0.3, 0); sl[1].translate(0, 0.3, 0);
  [-1, 1].forEach(function (s) { var t = new T.TorusGeometry(0.11, 0.04, 8, 16); t.rotateY(PI / 2); t.rotateX(s * 0.5); t.translate(s * 0.12, 0.7, 0); sl.push(t); });
  this.schleife = this.zusatz(zusammen(sl), new T.MeshStandardMaterial({ color: 0xffd04a, metalness: 0.6, roughness: 0.3, emissive: 0x5a3a00, emissiveIntensity: 0.4 }), MAXB, true);
  var rissForm = rundKiste(0.935, 0.935, 0.615, 0.145, 0.07);
  this.riss1 = this.zusatz(rissForm, new T.MeshBasicMaterial({ color: 0xffffff, map: this.tex.riss1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), MAXB, false);
  this.riss2 = this.zusatz(rissForm, new T.MeshBasicMaterial({ color: 0xffffff, map: this.tex.riss2, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), MAXB, false);

  /* Endgegner */
  this.boss = this.baueBoss(); sz.add(this.boss.g); this.boss.g.visible = false;

  /* Ringe (+1 Kugel) und Münzen */
  this.ringe = this.zusatz(new T.TorusGeometry(0.2, 0.055, 10, 28), new T.MeshStandardMaterial({ color: 0x6dff9a, emissive: 0x2aff7a, emissiveIntensity: 0.9, roughness: 0.3, metalness: 0.2 }), 30, true);
  var muenzForm = new T.CylinderGeometry(0.2, 0.2, 0.06, 24); muenzForm.rotateX(PI / 2);
  this.muenzen = this.zusatz(muenzForm, new T.MeshStandardMaterial({ color: 0xffd04a, metalness: 1, roughness: 0.25, emissive: 0x5a3a00, emissiveIntensity: 0.5, envMapIntensity: 1.6 }), 30, true);

  /* Kugeln: leuchten in ihrer Farbe und werden vom Licht trotzdem schön rund */
  var kMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18, metalness: 0.1 });
  kMat.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_INSTANCING_COLOR\n totalEmissiveRadiance += vColor * 0.85;\n#endif'); };
  this.kugeln = new T.InstancedMesh(new T.SphereGeometry(0.13, 18, 12), kMat, 160);
  this.kugeln.castShadow = true; this.kugeln.count = 0; this.kugeln.frustumCulled = false;
  for (i = 0; i < 160; i++) this.kugeln.setColorAt(i, new T.Color(1, 1, 1));
  sz.add(this.kugeln);

  /* Ziellinie */
  this.punkte = new T.InstancedMesh(new T.SphereGeometry(0.045, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: T.AdditiveBlending, depthWrite: false }), 220);
  this.punkte.count = 0; this.punkte.frustumCulled = false;
  for (i = 0; i < 220; i++) this.punkte.setColorAt(i, new T.Color(1, 1, 1));
  sz.add(this.punkte);
  this.zielRing = new T.Mesh(new T.RingGeometry(0.13, 0.19, 28), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
  this.zielRing.rotation.x = -PI / 2; this.zielRing.visible = false; sz.add(this.zielRing);

  /* Kanone */
  this.kanone = this.baueKanone(); sz.add(this.kanone.g);

  /* Splitter */
  this.splMax = 420; this.splN = 0;
  this.splitter = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, map: this.tex.stein }), this.splMax);
  this.splitter.castShadow = true; this.splitter.count = 0; this.splitter.frustumCulled = false;
  for (i = 0; i < this.splMax; i++) this.splitter.setColorAt(i, new T.Color(1, 1, 1));
  this.spl = []; for (i = 0; i < this.splMax; i++) this.spl.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, wx: 0, wy: 0, wz: 0, s: 0.1, l: 0, c: new T.Color() });
  sz.add(this.splitter);

  /* Druckwellen-Ringe und Blitze */
  this.wellen = [];
  for (i = 0; i < 10; i++) {
    var rm = new T.Mesh(new T.RingGeometry(0.8, 1, 48), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
    rm.rotation.x = -PI / 2; rm.visible = false; sz.add(rm); this.wellen.push({ m: rm, t: 0, d: 0.4, r: 1 });
  }
  this.blitze = [];
  for (i = 0; i < 8; i++) {
    var lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(40 * 3), 3));
    var ln = new T.Line(lg, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
    ln.frustumCulled = false; ln.visible = false; sz.add(ln); this.blitze.push({ l: ln, t: 0 });
  }

  /* Glimmer (Funken, Spuren, Staub) */
  this.gl = new Glimmer(sz, this.tex.glanz, 2400);

  /* Zustand der Anzeige je Stein (gleitet weich nach unten, fällt beim Erscheinen herein) */
  this.anz = {}; this.zahlen = []; this.schilder = [];
  this.wackel = 0; this.uhr = 0; this.themaNr = -1; this.deko = null; this.luft = 'staub';
  this.tmpM = new T.Matrix4(); this.tmpQ = new T.Quaternion(); this.tmpE = new T.Euler(); this.tmpV = new T.Vector3(); this.tmpS = new T.Vector3(); this.tmpC = new T.Color();
  this.ray = new T.Raycaster(); this.ebene = new T.Plane(new T.Vector3(0, 1, 0), -0.3);
  this.groesse();
}

Welt.prototype.zusatz = function (geo, mat, max, schatten) {
  var im = new T.InstancedMesh(geo, mat, max);
  im.castShadow = !!schatten; im.receiveShadow = !!schatten; im.count = 0; im.frustumCulled = false;
  for (var i = 0; i < max; i++) im.setColorAt(i, new T.Color(1, 1, 1));
  this.szene.add(im); return im;
};

Welt.prototype.baueKanone = function () {
  var g = new T.Group(), z = wz(K.KY);
  g.position.set(0, 0, z);
  var metall = new T.MeshStandardMaterial({ color: 0x4a3a78, metalness: 0.55, roughness: 0.32 });
  var messing = new T.MeshStandardMaterial({ color: 0xe8b84a, metalness: 0.9, roughness: 0.28 });
  var dunkel = new T.MeshStandardMaterial({ color: 0x241a38, metalness: 0.4, roughness: 0.5 });
  var sockel = new T.Mesh(new T.CylinderGeometry(0.56, 0.66, 0.24, 36), metall); sockel.position.y = 0.2; g.add(sockel);
  var kuppel = new T.Mesh(new T.SphereGeometry(0.46, 32, 16, 0, PI * 2, 0, PI / 2), metall); kuppel.position.y = 0.32; g.add(kuppel);
  var gurt = new T.Mesh(new T.TorusGeometry(0.58, 0.05, 10, 40), messing); gurt.rotation.x = PI / 2; gurt.position.y = 0.32; g.add(gurt);
  /* Nieten */
  for (var i = 0; i < 10; i++) { var n = new T.Mesh(new T.SphereGeometry(0.035, 8, 6), messing), a = i / 10 * PI * 2; n.position.set(Math.cos(a) * 0.6, 0.2, Math.sin(a) * 0.6); g.add(n); }
  /* Leucht-Ring zeigt die Farbe der nächsten Kugel */
  var ringMat = new T.MeshBasicMaterial({ color: 0xffffff });
  var ring = new T.Mesh(new T.TorusGeometry(0.47, 0.025, 8, 40), ringMat); ring.rotation.x = PI / 2; ring.position.y = 0.34; g.add(ring);
  var dreh = new T.Group(); dreh.position.y = 0.55; g.add(dreh);
  var rohr = new T.Mesh(new T.CylinderGeometry(0.15, 0.19, 0.95, 24), messing); rohr.rotation.x = PI / 2; rohr.position.z = -0.42; rohr.castShadow = true;
  var r1 = new T.Mesh(new T.TorusGeometry(0.19, 0.04, 8, 24), dunkel); r1.position.z = -0.12;
  var r2 = new T.Mesh(new T.TorusGeometry(0.165, 0.045, 8, 24), dunkel); r2.position.z = -0.86;
  var muendung = new T.Mesh(new T.CircleGeometry(0.12, 20), new T.MeshBasicMaterial({ color: 0x120a1c })); muendung.position.z = -0.9; muendung.rotation.y = PI;
  var halter = new T.Mesh(new T.SphereGeometry(0.22, 20, 14), metall);
  var rohrG = new T.Group(); rohrG.add(rohr); rohrG.add(r1); rohrG.add(r2); rohrG.add(muendung); dreh.add(rohrG); dreh.add(halter);
  [sockel, kuppel, gurt, halter].forEach(function (m) { m.castShadow = true; m.receiveShadow = true; });
  return { g: g, dreh: dreh, rohr: rohrG, ring: ringMat, rueck: 0 };
};

Welt.prototype.baueBoss = function () {
  var g = new T.Group();
  var koerperMat = new T.MeshStandardMaterial({ color: 0xffffff, map: this.tex.stein, roughness: 0.7, emissive: 0xffa040, emissiveMap: this.tex.runen, emissiveIntensity: 0.9 });
  var koerper = new T.Mesh(rundKiste(2.86, 1.86, 1.0, 0.36, 0.14), koerperMat); koerper.castShadow = true; koerper.receiveShadow = true; g.add(koerper);
  var augMat = new T.MeshBasicMaterial({ color: 0xffd84a });
  var hoehle = new T.MeshStandardMaterial({ color: 0x140c1c, roughness: 0.9 });
  var augen = [], hoehlen = [];
  [-1, 1].forEach(function (s) {
    var ho = new T.Mesh(new T.SphereGeometry(0.26, 20, 12), hoehle); ho.scale.set(1, 0.75, 0.55); ho.position.set(s * 0.52, 0.86, 0.38); g.add(ho); hoehlen.push(ho);
    var au = new T.Mesh(new T.SphereGeometry(0.15, 18, 12), augMat); au.position.set(s * 0.52, 0.9, 0.48); g.add(au); augen.push(au);
  });
  var braueMat = new T.MeshStandardMaterial({ color: 0x241a30, roughness: 0.8 });
  var brauen = [-1, 1].map(function (s) { var b = new T.Mesh(rundKiste(0.56, 0.16, 0.14, 0.06, 0.03), braueMat); b.position.set(s * 0.52, 1.05, 0.5); b.rotation.z = s * -0.3; b.rotation.x = -0.4; g.add(b); return b; });
  var mund = new T.Mesh(new T.TorusGeometry(0.34, 0.06, 8, 24, PI), braueMat); mund.position.set(0, 0.55, 0.62); mund.rotation.x = -0.35; g.add(mund);
  /* Krone je Welt */
  var krone = new T.Group(); g.add(krone);
  /* Kristall-Schild (Trick des Kristall-Königs) */
  var schildMat = new T.MeshStandardMaterial({ color: 0xbff4ff, transparent: true, opacity: 0.32, emissive: 0x4ad8ff, emissiveIntensity: 0.7, roughness: 0.05, depthWrite: false });
  var schild = new T.Mesh(rundKiste(3.25, 2.25, 1.45, 0.5, 0.2), schildMat); schild.position.y = -0.05; schild.visible = false; g.add(schild);
  return { g: g, mat: koerperMat, augen: augen, augMat: augMat, brauen: brauen, mund: mund, krone: krone, schild: schild, schildMat: schildMat, id: 0, schlag: 0 };
};
Welt.prototype.bossKrone = function (i, th) {
  var kr = this.boss.krone; while (kr.children.length) { var c = kr.children.pop(); if (c.geometry) c.geometry.dispose(); }
  var R = zufallsQuelle(400 + i), j, m;
  var mat = i === 1 ? new T.MeshStandardMaterial({ color: 0x5fae3c, roughness: 0.95 })
    : i === 2 ? new T.MeshStandardMaterial({ color: 0xd8f4ff, roughness: 0.05, transparent: true, opacity: 0.85, emissive: 0x4ab8ff, emissiveIntensity: 0.4 })
    : i === 3 ? new T.MeshStandardMaterial({ color: 0x3a1a10, emissive: 0xff6a1a, emissiveIntensity: 1.4, roughness: 0.8 })
    : i === 4 ? new T.MeshStandardMaterial({ color: 0xe6c2ff, emissive: 0xa050ff, emissiveIntensity: 0.9, roughness: 0.05 })
    : i === 5 ? new T.MeshStandardMaterial({ color: 0xffd04a, metalness: 1, roughness: 0.25 })
    : i === 6 ? new T.MeshStandardMaterial({ color: 0xc8d8ff, metalness: 0.8, roughness: 0.3, emissive: 0x3a7aff, emissiveIntensity: 0.5 })
    : new T.MeshStandardMaterial({ color: hex(th.fels) === '#000000' ? 0x555555 : th.fels, roughness: 0.8 });
  if (i === 1) { for (j = 0; j < 9; j++) { m = new T.Mesh(new T.SphereGeometry(0.22 + R() * 0.12, 10, 8), mat); m.scale.y = 0.5; m.position.set(-1.1 + j * 0.28, 1.0, -0.5 + R() * 0.9); kr.add(m); } }
  else if (i === 2 || i === 4) { for (j = 0; j < 7; j++) { m = new T.Mesh(new T.OctahedronGeometry(0.16 + R() * 0.12, 0), mat); m.scale.y = 2.2; m.position.set(-1.0 + j * 0.33, 1.25, -0.3 + R() * 0.3); m.rotation.z = (R() - 0.5) * 0.5; kr.add(m); } }
  else if (i === 5) { var band = new T.Mesh(new T.CylinderGeometry(0.85, 0.85, 0.22, 24, 1, true), mat); band.position.set(0, 1.08, 0); band.scale.z = 0.6; kr.add(band); for (j = 0; j < 6; j++) { m = new T.Mesh(new T.ConeGeometry(0.11, 0.3, 8), mat); var a = j / 6 * PI * 2; m.position.set(Math.cos(a) * 0.85, 1.32, Math.sin(a) * 0.51); kr.add(m); } }
  else if (i === 6) { [-0.8, 0.8].forEach(function (x) { var st = new T.Mesh(new T.CylinderGeometry(0.04, 0.06, 0.8, 8), mat); st.position.set(x, 1.4, -0.2); kr.add(st); var ku = new T.Mesh(new T.SphereGeometry(0.1, 10, 8), mat); ku.position.set(x, 1.82, -0.2); kr.add(ku); }); }
  else if (i === 3) { for (j = 0; j < 6; j++) { m = new T.Mesh(new T.ConeGeometry(0.16, 0.42, 7), mat); m.position.set(-1.0 + j * 0.4, 1.18, -0.3 + R() * 0.4); kr.add(m); } }
  else { [-1, 1].forEach(function (s) { var h = new T.Mesh(new T.ConeGeometry(0.16, 0.7, 10), mat); h.position.set(s * 1.0, 1.3, -0.2); h.rotation.z = s * -0.5; kr.add(h); }); }
  kr.children.forEach(function (c) { c.castShadow = true; });
};

/* ================= Welt je Schacht ================= */
Welt.prototype.thema = function (nr) {
  var i = (nr - 1) % THEMEN.length, th = THEMEN[i], sz = this.szene, W = this;
  if (this.themaNr === i) return;
  this.themaNr = i; this.th = th;
  this.steinFarben = STEINFARBEN[i].map(function (f) { return new T.Color(f); });
  sz.background = new T.Color(th.nebel);
  sz.fog = new T.Fog(th.nebel, 13, 27); this.nebelSetzen();
  this.hemi.color.setHex(th.hemi[0]); this.hemi.groundColor.setHex(th.hemi[1]);
  this.sonne.color.setHex(th.sonne);
  if (this.bodenMat.map) this.bodenMat.map.dispose();
  this.bodenMat.map = bodenTex(th); this.bodenMat.needsUpdate = true;
  /* Bodenfliesen genau unter die Felder legen: 1 Fliese = 1 Feld (Textur hat 4 × 4 Fliesen, Boden 30 × 34) */
  var bm = this.bodenMat.map, fx = hb() % 1, fy = (K.FH / 200) % 1;
  bm.repeat.set(30 / 4, 34 / 4); bm.offset.set(fx / 4, (fy ? 1 - fy : 0) / 4);
  this.wandMat.color.setHex(th.fels).multiplyScalar(1.6);
  this.mats.stein.color.setHex(0xffffff);
  this.boss.mat.color.setHex(th.boss); this.boss.mat.emissive.setHex(th.glut);
  this.linieMat.color.setHex(th.linie);
  this.bossKrone(i, th);
  this.luft = th.luft;
  /* Kulisse: Felsen rund ums Feld + Deko je Welt */
  if (this.deko) { sz.remove(this.deko); this.deko.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); }); }
  var d = this.deko = new T.Group(); sz.add(d);
  var R = zufallsQuelle(1000 + i * 17), felsMat = new T.MeshStandardMaterial({ color: th.fels, roughness: 0.9, map: this.tex.fels, flatShading: true });
  /* Felsen als Sammel-Formen (3 Zeichen-Aufrufe statt 80 – schont den Akku) */
  var formen = [felsForm(1), felsForm(2), felsForm(3)], lagen = [[], [], []], n = 0, m, j, fm = new T.Object3D();
  /* Die Kulisse ist für ein Feld von 7 × 9 entworfen: seitlich um die Mehrbreite nach außen, in der Länge gestreckt */
  var dxK = hb() - 3.5, fzK = K.FH / 1040;
  function rueck(p) { if (Math.abs(p.x) > 1) p.x += (p.x > 0 ? 1 : -1) * dxK; p.z *= fzK; }
  function fels(x, z, s, y) {
    if (Math.abs(x) > 1) x += (x > 0 ? 1 : -1) * dxK; z *= fzK;
    fm.position.set(x, y == null ? s * 0.25 : y, z); fm.scale.set(s * (0.8 + R() * 0.5), s * (0.7 + R() * 0.6), s * (0.8 + R() * 0.5));
    fm.rotation.set(R() * 0.5, R() * PI * 2, R() * 0.5); fm.updateMatrix(); lagen[n++ % 3].push(fm.matrix.clone());
  }
  /* kleines Geröll am Rand, dahinter ein freier Streifen für die Deko, ganz außen die großen Höhlenwände */
  for (j = 0; j < 34; j++) { var zz = (-6.6 + j * 0.39 + R() * 0.25); fels(-4.15 - R() * 0.5, zz, 0.22 + R() * 0.3); fels(4.15 + R() * 0.5, zz, 0.22 + R() * 0.3); }
  for (j = 0; j < 14; j++) fels(-5.2 + j * 0.8 + R() * 0.3, -6.35 - R() * 1.6, 0.5 + R() * 0.8);
  for (j = 0; j < 9; j++) { fels(-7.0 - R() * 1.6, -7 + j * 1.6, 0.6 + R() * 0.7, 0.2); fels(7.0 + R() * 1.6, -7 + j * 1.6, 0.6 + R() * 0.7, 0.2); }
  for (j = 0; j < 12; j++) { fels(-5.6 - R() * 0.8, -6.5 + j * 1.05, 0.18 + R() * 0.2); fels(5.6 + R() * 0.8, -6.5 + j * 1.05, 0.18 + R() * 0.2); }
  lagen.forEach(function (l, k) {
    var im = new T.InstancedMesh(formen[k], felsMat, l.length);
    l.forEach(function (mt, q) { im.setMatrixAt(q, mt); im.setColorAt(q, new T.Color().setHSL(0, 0, 0.8 + R() * 0.35)); });
    im.castShadow = true; im.receiveShadow = true; d.add(im);
  });
  this.dekoLicht.forEach(function (l) { l.intensity = 0; l.userData.basis = 0; });
  this.lavaMat = null;
  this.dekoPunkte = [];
  var gl = th.glut, self = this;
  function lichtAn(k, x, y, z, farbe, st) { var l = self.dekoLicht[k]; l.color.setHex(farbe); l.position.set(x, y, z); rueck(l.position); l.intensity = st; l.userData.basis = st; }
  if (th.deko === 'fackeln') {
    var holz = new T.MeshStandardMaterial({ color: 0x6a4428, roughness: 0.9 }), eisen = new T.MeshStandardMaterial({ color: 0x3a3440, metalness: 0.7, roughness: 0.4 });
    [[-4.95, -3.2], [4.95, -3.2], [-4.95, 1.4], [4.95, 1.4]].forEach(function (p) {
      var st = new T.Mesh(new T.CylinderGeometry(0.05, 0.07, 0.9, 8), holz); st.position.set(p[0], 0.45, p[1]); st.castShadow = true; d.add(st);
      var ko = new T.Mesh(new T.CylinderGeometry(0.12, 0.08, 0.14, 10), eisen); ko.position.set(p[0], 0.95, p[1]); d.add(ko);
      self.dekoPunkte.push({ x: p[0], y: 1.08, z: p[1], art: 'flamme' });
    });
    /* Holzbalken des Bergwerks hinten */
    [-2.4, 2.4].forEach(function (x) { var b = new T.Mesh(new T.BoxGeometry(0.22, 1.6, 0.22), holz); b.position.set(x, 0.8, -6.0); b.castShadow = true; d.add(b); });
    var q = new T.Mesh(new T.BoxGeometry(5.2, 0.22, 0.26), holz); q.position.set(0, 1.6, -6.0); q.castShadow = true; d.add(q);
    lichtAn(0, -4.7, 1.3, -0.9, 0xffa040, 2.6); lichtAn(1, 4.7, 1.3, -0.9, 0xffa040, 2.6);
  } else if (th.deko === 'pilze') {
    var stiel = new T.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.8 });
    var hut = [new T.MeshStandardMaterial({ color: 0x5ae0ff, emissive: 0x2ab8ff, emissiveIntensity: 0.9, roughness: 0.5 }), new T.MeshStandardMaterial({ color: 0xff7ad0, emissive: 0xff3ab0, emissiveIntensity: 0.8, roughness: 0.5 })];
    for (j = 0; j < 16; j++) {
      var s = j % 2 ? -1 : 1, x = s * (4.75 + R() * 1.4), z = -6 + R() * 11, h = 0.25 + R() * 0.45;
      var st2 = new T.Mesh(new T.CylinderGeometry(0.05, 0.08, h, 8), stiel); st2.position.set(x, h / 2, z); d.add(st2);
      var hu = new T.Mesh(new T.SphereGeometry(0.16 + R() * 0.14, 16, 8, 0, PI * 2, 0, PI / 2), hut[j % 2]); hu.position.set(x, h, z); hu.castShadow = true; d.add(hu);
    }
    lichtAn(0, -4.2, 1, -2, 0x4ad8ff, 2.4); lichtAn(1, 4.2, 1, 1, 0xff5ad0, 2.2);
  } else if (th.deko === 'zapfen') {
    var eisM = new T.MeshStandardMaterial({ color: 0xd8f4ff, roughness: 0.05, transparent: true, opacity: 0.85, emissive: 0x4ab8ff, emissiveIntensity: 0.35, envMapIntensity: 2 });
    for (j = 0; j < 26; j++) {
      var s3 = j % 2 ? -1 : 1, x3 = s3 * (4.75 + R() * 1.6), z3 = -6.4 + R() * 11.5, h3 = 0.5 + R() * 1.3;
      m = new T.Mesh(new T.ConeGeometry(0.1 + R() * 0.16, h3, 6), eisM); m.position.set(x3, h3 / 2, z3); m.rotation.z = (R() - 0.5) * 0.4; m.castShadow = true; d.add(m);
    }
    lichtAn(0, -4, 1.2, -2, 0x8fe0ff, 1.8); lichtAn(1, 4, 1.2, 1.5, 0x8fe0ff, 1.8);
  } else if (th.deko === 'lava') {
    var lavaM = new T.MeshStandardMaterial({ color: 0x220a04, emissive: 0xff5a10, emissiveMap: this.tex.lava, emissiveIntensity: 2.2, roughness: 1 });
    [-1, 1].forEach(function (s) { var p = new T.Mesh(new T.CircleGeometry(1.1, 28), lavaM); p.rotation.x = -PI / 2; p.position.set(s * 5.5, 0.02, -1.5); p.scale.set(0.8, 2.8, 1); d.add(p); self.dekoPunkte.push({ x: s * 5.5, y: 0.1, z: -1.5, art: 'glutsee' }); });
    lichtAn(0, -4.6, 0.8, -1.5, 0xff6a1a, 3); lichtAn(1, 4.6, 0.8, -1.5, 0xff6a1a, 3);
    this.lavaMat = lavaM;
  } else if (th.deko === 'kristalle') {
    var km = [new T.MeshStandardMaterial({ color: 0xe6c2ff, emissive: 0xa050ff, emissiveIntensity: 1, roughness: 0.05 }), new T.MeshStandardMaterial({ color: 0xc2f4ff, emissive: 0x3ad0ff, emissiveIntensity: 1, roughness: 0.05 })];
    for (j = 0; j < 14; j++) {
      var s5 = j % 2 ? -1 : 1, x5 = s5 * (4.8 + R() * 1.3), z5 = -6 + R() * 11;
      for (var q5 = 0; q5 < 3; q5++) { m = new T.Mesh(new T.OctahedronGeometry(0.15 + R() * 0.15, 0), km[j % 2]); m.scale.y = 2.4; m.position.set(x5 + (R() - 0.5) * 0.4, 0.3, z5 + (R() - 0.5) * 0.4); m.rotation.set((R() - 0.5) * 0.7, R() * 3, (R() - 0.5) * 0.7); d.add(m); }
    }
    lichtAn(0, -4.2, 1, -2, 0xb070ff, 2.6); lichtAn(1, 4.2, 1, 1.5, 0x4ad0ff, 2.4);
  } else if (th.deko === 'gold') {
    var gm = new T.MeshStandardMaterial({ color: 0xffd04a, metalness: 1, roughness: 0.22, envMapIntensity: 1.8 });
    for (j = 0; j < 24; j++) { m = new T.Mesh(new T.IcosahedronGeometry(0.08 + R() * 0.14, 0), gm); var s6 = j % 2 ? -1 : 1; m.position.set(s6 * (4.75 + R() * 1.5), 0.1 + R() * 0.5, -6 + R() * 11); m.castShadow = true; d.add(m); }
    var kiste = new T.Mesh(rundKiste(0.9, 0.6, 0.5, 0.05, 0.03), new T.MeshStandardMaterial({ color: 0x7a4a22, roughness: 0.8 })); kiste.position.set(-5.3, 0, 2.6); kiste.rotation.y = 0.4; kiste.castShadow = true; d.add(kiste);
    lichtAn(0, -4.2, 1.2, -1, 0xffc040, 2.2); lichtAn(1, 4.2, 1.2, 1.5, 0xffc040, 2.2);
  } else if (th.deko === 'saeulen') {
    var sm = new T.MeshStandardMaterial({ color: 0x6a7a9a, roughness: 0.7, map: this.tex.fels });
    [[-5.1, -4.6], [5.1, -4.6], [-5.1, -0.5], [5.1, -0.5], [-5.1, 3.2], [5.1, 3.2]].forEach(function (p) { var s = new T.Mesh(new T.CylinderGeometry(0.28, 0.34, 2.4, 14), sm); s.position.set(p[0], 1.2, p[1]); s.castShadow = true; d.add(s); });
    lichtAn(0, -4, 1.5, -2, 0x6aa8ff, 1.8); lichtAn(1, 4, 1.5, 1.5, 0x6aa8ff, 1.8);
  } else {
    var rm2 = new T.MeshStandardMaterial({ color: 0x8a8296, roughness: 0.75, map: this.tex.fels });
    [[-5.0, -5], [5.2, -3.6], [-5.3, 0.8], [5.0, 2.4]].forEach(function (p, k) { var h = 0.8 + (k % 2) * 1.0; var s = new T.Mesh(new T.CylinderGeometry(0.3, 0.32, h, 12), rm2); s.position.set(p[0], h / 2, p[1]); s.castShadow = true; d.add(s); self.dekoPunkte.push({ x: p[0], y: h + 0.2, z: p[1], art: 'rune' }); });
    lichtAn(0, -4.3, 1.4, -2, 0xb08cff, 2); lichtAn(1, 4.3, 1.4, 2, 0xb08cff, 2);
  }
  /* Deko-Teile ans größere Feld anpassen (Felsen sind schon gerückt) */
  d.children.forEach(function (o) { if (!o.isInstancedMesh) rueck(o.position); });
  this.dekoPunkte.forEach(rueck);
};

/* ================= Größe & Kamera ================= */
Welt.prototype.groesse = function () {
  var b = this.buehne.getBoundingClientRect(), w = Math.max(1, Math.round(b.width)), h = Math.max(1, Math.round(b.height));
  this.w = w; this.h = h;
  this.r.setSize(w, h, false);
  var dpr = this.r.getPixelRatio();
  this.ov.width = Math.round(w * dpr); this.ov.height = Math.round(h * dpr); this.dpr = dpr;
  this.gl.mat.uniforms.uPx.value = (h * dpr) / (2 * Math.tan(this.cam.fov * PI / 360));
  this.passeKamera();
};
/* Kamera so stellen, dass das ganze Feld samt Kanone zwischen die Leisten oben und unten passt */
Welt.prototype.passeKamera = function () {
  var cam = this.cam, w = this.w, h = this.h; if (!w || !h) return;
  cam.aspect = w / h; cam.fov = cam.aspect < 0.8 ? 34 : 30; cam.updateProjectionMatrix();
  this.gl.mat.uniforms.uPx.value = (h * this.dpr) / (2 * Math.tan(cam.fov * PI / 360));
  var oben = 1 - 2 * Math.min(0.3, this.raender.oben / h), unten = -1 + 2 * Math.min(0.3, this.raender.unten / h);
  /* Querformat (PC): flacher draufschauen – das Feld wird größer und wirkt räumlicher */
  var tilt = (cam.aspect < 0.8 ? 64 : cam.aspect < 1.2 ? 56 : 47) * PI / 180, ziel = new T.Vector3(0, 0, 0.1), d = 14, v = this.tmpV;
  /* Feld-Ecken, Endgegner oben samt Zahl, Kanone samt Plattform unten: alles muss ins Bild */
  var rx = hb() + 0.4, ecken = [[-rx, 0.62, wz(-20)], [rx, 0.62, wz(-20)], [-rx, 0, wz(K.FH - 20)], [rx, 0, wz(K.FH - 20)], [0, 1.05, wz(K.KY + 40)],
    [0, 2.1, wz(60)], [-1, 0, wz(K.KY + 100)], [1, 0, wz(K.KY + 100)]];
  for (var it = 0; it < 30; it++) {
    cam.position.set(ziel.x, ziel.y + Math.sin(tilt) * d, ziel.z + Math.cos(tilt) * d); cam.lookAt(ziel); cam.updateMatrixWorld();
    var mx = 0, my0 = 9, my1 = -9;
    for (var i = 0; i < ecken.length; i++) { v.set(ecken[i][0], ecken[i][1], ecken[i][2]).project(cam); mx = Math.max(mx, Math.abs(v.x)); my0 = Math.min(my0, v.y); my1 = Math.max(my1, v.y); }
    var fx = mx / 0.97, fy = (my1 - my0) / (oben - unten), f = Math.max(fx, fy);
    d *= 1 + (f - 1) * 0.8;
    var mitte = (my1 + my0) / 2, soll = (oben + unten) / 2;
    ziel.z -= (mitte - soll) * d * 0.18;
  }
  this.kamBasis = cam.position.clone(); this.kamZiel = ziel.clone();
  this.kamAbstand = d; this.nebelSetzen();
};
/* Nebel richtet sich nach dem Kamera-Abstand: das Feld bleibt klar, die Höhle verschwimmt nach hinten */
Welt.prototype.nebelSetzen = function () {
  var f = this.szene.fog; if (!f || !this.kamAbstand) return;
  f.near = this.kamAbstand - 2; f.far = this.kamAbstand + 16;
  this.cam.far = this.kamAbstand + 30; this.cam.updateProjectionMatrix();
};

/* freier Platz links neben dem Feld in Pixeln (unten, wo das Feld am breitesten wirkt) */
Welt.prototype.feldRandPx = function () { return this.aufSchirm(-(hb() + 0.45), 0, wz(K.FH - 20))[0]; };
/* Bildschirm → Feld (für das Zielen) */
Welt.prototype.feldPunkt = function (cx, cy) {
  var b = this.r.domElement.getBoundingClientRect();
  var v = new T.Vector2(((cx - b.left) / b.width) * 2 - 1, -((cy - b.top) / b.height) * 2 + 1);
  this.ray.setFromCamera(v, this.cam);
  var p = new T.Vector3(); if (!this.ray.ray.intersectPlane(this.ebene, p)) return null;
  return { x: p.x * 100 + K.FB / 2, y: p.z * 100 + K.FH / 2 };
};
Welt.prototype.aufSchirm = function (x, y, z) {
  var v = this.tmpV.set(x, y, z).project(this.cam);
  return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h, v.z];
};

/* ================= Ereignisse aus dem Spiel → Effekte ================= */
var KFARBE = {};
Welt.prototype.kFarbe = function (t) { if (!KFARBE[t]) KFARBE[t] = new T.Color(K.KT[t] ? K.KT[t].f : 0xffffff); return KFARBE[t]; };
Welt.prototype.artFarbe = function (art) {
  if (art === 'stein' || art === 'boss') return new T.Color(art === 'boss' ? this.th.boss : this.th.stein);
  return new T.Color(ARTFARBE[art] || 0xaaaaaa);
};
Welt.prototype.splitterWurf = function (x, y, z, farbe, n, kraft, gross) {
  for (var i = 0; i < n; i++) {
    var s = this.spl[this.splN % this.splMax]; this.splN++;
    var a = Math.random() * PI * 2, v = kraft * (0.4 + Math.random() * 0.8);
    s.x = x + (Math.random() - 0.5) * 0.5 * gross; s.y = y; s.z = z + (Math.random() - 0.5) * 0.5 * gross;
    s.vx = Math.cos(a) * v; s.vz = Math.sin(a) * v; s.vy = 1.5 + Math.random() * 3.2 * kraft / 2;
    s.rx = Math.random() * 6; s.ry = Math.random() * 6; s.rz = Math.random() * 6; s.wx = (Math.random() - 0.5) * 16; s.wy = (Math.random() - 0.5) * 16; s.wz = (Math.random() - 0.5) * 16;
    s.s = (0.06 + Math.random() * 0.1) * (gross > 1 ? 1.4 : 1); s.l = 1.4 + Math.random() * 0.9; s.c.copy(farbe).multiplyScalar(0.75 + Math.random() * 0.45);
  }
};
Welt.prototype.funken = function (x, y, z, farbe, n, v, s, l, gr) {
  for (var i = 0; i < n; i++) {
    var a = Math.random() * PI * 2, b = Math.random() * PI, sp = v * (0.3 + Math.random() * 0.9);
    this.gl.neu(x, y, z, Math.cos(a) * Math.sin(b) * sp, Math.abs(Math.cos(b)) * sp * 0.9 + 0.3, Math.sin(a) * Math.sin(b) * sp, farbe, s * (0.6 + Math.random() * 0.8), l * (0.6 + Math.random() * 0.7), gr == null ? 5 : gr, 1.5);
  }
};
Welt.prototype.welle = function (x, z, r, farbe, d) {
  for (var i = 0; i < this.wellen.length; i++) {
    var w = this.wellen[i]; if (w.t > 0) continue;
    w.t = d || 0.45; w.d = w.t; w.r = r; w.m.position.set(x, 0.06, z); w.m.material.color.setHex(farbe); w.m.visible = true; return;
  }
};
Welt.prototype.blitzZeichnen = function (a, b, farbe) {
  for (var i = 0; i < this.blitze.length; i++) {
    var B = this.blitze[i]; if (B.t > 0) continue;
    var p = B.l.geometry.attributes.position, n = 14;
    for (var k = 0; k < n; k++) {
      var f = k / (n - 1), j = k === 0 || k === n - 1 ? 0 : 0.14;
      var x = a[0] + (b[0] - a[0]) * f + (Math.random() - 0.5) * j, y = 0.42 + (Math.random() - 0.5) * j * 0.6, z = a[1] + (b[1] - a[1]) * f + (Math.random() - 0.5) * j;
      p.setXYZ(k, x, y, z);
      if (k % 2) this.gl.neu(x, y, z, 0, 0, 0, farbe, 0.32, 0.16, 0, 0);
    }
    B.l.geometry.setDrawRange(0, n); p.needsUpdate = true;
    B.l.material.color.setHex(farbe); B.l.material.opacity = 1; B.l.visible = true; B.t = 0.16; return;
  }
};
Welt.prototype.ereignis = function (e, L) {
  var th = this.th || THEMEN[0], c, x, z, i;
  switch (e.a) {
    case 'tock':
      c = this.kFarbe(e.t); x = wx(e.x); z = wz(e.y);
      this.funken(x, 0.32, z, c, e.boss ? 6 : 4, 2.2, 0.16, 0.3, 3);
      if (e.t === 'eis' || e.t === 'hagel' || e.t === 'sturm' || e.t === 'dampf') this.funken(x, 0.4, z, 0xdff6ff, 4, 1.2, 0.14, 0.5, -0.3);
      break;
    case 'zahl':
      /* Treffer auf denselben Stein kurz hintereinander werden zu einer Zahl zusammengezählt */
      for (i = 0; i < this.zahlen.length; i++) { var zz = this.zahlen[i]; if (zz.id === e.id && zz.t < 0.3 && zz.krit === !!e.krit) { zz.v += e.v; zz.t = Math.min(zz.t, 0.06); zz.pop = 1; e = null; break; } }
      if (!e || (this.zahlen.length > 30 && !e.krit)) break;
      this.zahlen.push({ id: e.id, x: wx(e.x) + (e.boss ? 1.0 : 0.32), y: e.boss ? 1.3 : 0.85, z: wz(e.y) - (e.boss ? 0.6 : 0.3), v: e.v, krit: !!e.krit, t: 0, pop: 0, farbe: e.t === 'gift' ? '#9dff6a' : e.krit ? '#ffb03a' : '#ffe9f0' });
      break;
    case 'flamme':
      for (i = 0; i < e.zu.length; i++) { var q = e.zu[i]; for (var k = 0; k < 6; k++) { var f = Math.random(); this.gl.neu(wx(e.z[0] + (q[0] - e.z[0]) * f), 0.4, wz(e.z[1] + (q[1] - e.z[1]) * f), (Math.random() - 0.5) * 0.4, 0.8 + Math.random(), (Math.random() - 0.5) * 0.4, k % 2 ? 0xffc040 : 0xff5a10, 0.34, 0.45, -0.5, 1, 1); } }
      break;
    case 'blitz':
      c = K.KT[e.t] ? K.KT[e.t].f : 0xffe04a;
      for (i = 0; i < e.zu.length; i++) this.blitzZeichnen([wx(e.von[0]), wz(e.von[1])], [wx(e.zu[i][0]), wz(e.zu[i][1])], c);
      this.blitzStaerke = Math.max(this.blitzStaerke, 1.2); this.blitzLicht.color.setHex(c); this.blitzLicht.position.set(wx(e.von[0]), 1, wz(e.von[1]));
      break;
    case 'ring':
      c = K.KT[e.t] ? K.KT[e.t].f : 0xffffff;
      this.welle(wx(e.z[0]), wz(e.z[1]), e.r / 100 * 1.2, c, 0.4);
      this.funken(wx(e.z[0]), 0.4, wz(e.z[1]), c, 14, 3, 0.22, 0.5, 2);
      break;
    case 'knall':
      x = wx(e.z[0]); z = wz(e.z[1]);
      this.welle(x, z, e.r / 100 * 1.3, 0xffa040, 0.5); this.welle(x, z, e.r / 100 * 0.8, 0xffffff, 0.3);
      this.funken(x, 0.4, z, 0xffb040, e.klein ? 18 : 36, 4.5, 0.36, 0.7, 4);
      this.funken(x, 0.4, z, 0xff4a10, e.klein ? 8 : 18, 2.5, 0.5, 0.9, -0.4);
      this.wackel = Math.max(this.wackel, e.klein ? 0.12 : 0.3);
      this.blitzStaerke = Math.max(this.blitzStaerke, e.klein ? 1.5 : 3); this.blitzLicht.color.setHex(0xffa040); this.blitzLicht.position.set(x, 1, z);
      break;
    case 'bruch':
      var gross = e.art === 'boss' ? 3 : 1, cx = wx((e.c + e.w / 2) * 100), cz = wz((e.r + e.h / 2) * 100);
      c = this.artFarbe(e.art);
      this.splitterWurf(cx, 0.35 * gross, cz, c, e.art === 'boss' ? 60 : 12, e.art === 'boss' ? 4 : 2.6, gross);
      this.funken(cx, 0.4, cz, e.art === 'krist' ? 0xd08cff : e.art === 'gold' ? 0xffd04a : this.kFarbe(e.t || 'normal'), e.art === 'boss' ? 50 : 12, e.art === 'boss' ? 5 : 2.8, 0.26, 0.6, 3);
      this.gl.neu(cx, 0.3, cz, 0, 0.5, 0, 0xffffff, e.art === 'boss' ? 3.4 : 1.3, 0.18, 0, 0, 1);
      if (e.art === 'krist') this.schilder.push({ x: cx, y: 0.9, z: cz, txt: '+1 💎', t: 0, farbe: '#e6b8ff' });
      if (e.m) this.schilder.push({ x: cx + 0.15, y: 0.7, z: cz, txt: '+' + e.m + ' 🪙', t: 0, farbe: '#ffe27a', klein: e.art !== 'gold' && e.art !== 'boss' });
      if (e.art === 'boss') { this.wackel = 0.55; this.blitzStaerke = 4; this.blitzLicht.color.setHex(th.glut); this.blitzLicht.position.set(cx, 1.4, cz); this.welle(cx, cz, 3.5, th.glut, 0.7); this.welle(cx, cz, 2.2, 0xffffff, 0.45); }
      else this.wackel = Math.max(this.wackel, 0.05);
      break;
    case 'ring+':
      x = wx((e.c + 0.5) * 100); z = wz((e.r + 0.5) * 100);
      this.funken(x, 0.35, z, 0x6dff9a, 16, 2.4, 0.24, 0.5, 2); this.welle(x, z, 0.6, 0x6dff9a, 0.35);
      this.schilder.push({ x: x, y: 0.8, z: z, txt: '+1 bola', t: 0, farbe: '#8dffb0' });
      break;
    case 'muenze':
      x = wx((e.c + 0.5) * 100); z = wz((e.r + 0.5) * 100);
      this.funken(x, 0.35, z, 0xffd04a, 14, 2.4, 0.22, 0.5, 3);
      this.schilder.push({ x: x, y: 0.8, z: z, txt: '+' + e.m + ' 🪙', t: 0, farbe: '#ffe27a' });
      break;
    case 'crash':
      x = wx((e.c + e.w / 2) * 100); z = wz(K.MAUER);
      this.funken(x, 0.3, z, th.linie, e.boss ? 40 : 18, 3.4, 0.3, 0.6, 3);
      this.welle(x, z, e.boss ? 2.5 : 1.2, th.linie, 0.45);
      this.wackel = Math.max(this.wackel, e.boss ? 0.5 : 0.25);
      this.blitzStaerke = Math.max(this.blitzStaerke, 2.5); this.blitzLicht.color.setHex(th.linie); this.blitzLicht.position.set(x, 1, z);
      break;
    case 'bossTat':
      var tf = e.tat === 'heilen' ? 0x7aff6a : e.tat === 'frieren' ? 0x9ae8ff : e.tat === 'laden' ? 0xffe04a : e.tat === 'schild' ? 0x8af0ff : e.tat === 'fressen' ? 0xffc04a : th.glut;
      var von = [wx(e.von[0]), wz(e.von[1])];
      for (i = 0; i < e.zu.length; i++) {
        var zx = wx(e.zu[i][0]), zz2 = wz(e.zu[i][1]);
        if (i < 8 && e.tat !== 'brocken' && e.tat !== 'glut') this.blitzZeichnen(von, [zx, zz2], tf);
        this.funken(zx, 0.5, zz2, tf, 10, 2.2, 0.24, 0.5, 2);
      }
      this.welle(von[0], von[1], 3.2, tf, 0.6); this.funken(von[0], 1.1, von[1], tf, 26, 3.5, 0.3, 0.6, 2);
      this.wackel = Math.max(this.wackel, 0.18);
      this.blitzStaerke = Math.max(this.blitzStaerke, 2); this.blitzLicht.color.setHex(tf); this.blitzLicht.position.set(von[0], 1.5, von[1]);
      break;
    case 'schild':
      x = wx(e.z[0]); z = wz(e.z[1]);
      this.funken(x, 0.9, z, 0x9af0ff, 12, 2.8, 0.24, 0.45, 2);
      if (e.rest === 0) { this.welle(x, z, 2.6, 0x9af0ff, 0.5); this.splitterWurf(x, 0.8, z, new T.Color(0xbff4ff), 24, 3, 2); this.schilder.push({ x: x, y: 1.6, z: z, txt: '¡Escudo roto!', t: 0, farbe: '#bff4ff' }); }
      break;
    case 'gefressen':
      x = wx((e.c + 0.5) * 100); z = wz((e.r + 0.5) * 100);
      var bp = this.boss.g.position;
      for (i = 0; i < 14; i++) this.gl.neu(x, 0.4, z, (bp.x - x) * (1.6 + Math.random()), 0.6 + Math.random(), (bp.z - z) * (1.6 + Math.random()), this.artFarbe(e.art), 0.3, 0.5, 0, 1.5, 1);
      this.splitterWurf(x, 0.3, z, this.artFarbe(e.art), 8, 1.5, 1);
      break;
    case 'teilt':
      x = wx(e.z[0]); z = wz(e.z[1]);
      this.funken(x, 0.4, z, 0xff8ad8, 16, 3, 0.24, 0.5, 3); this.welle(x, z, 1.2, 0xff8ad8, 0.35);
      break;
    case 'geschenk':
      x = wx(e.z[0]); z = wz(e.z[1]);
      this.funken(x, 0.5, z, 0xffd04a, 24, 3.4, 0.28, 0.7, 2); this.funken(x, 0.5, z, 0xff4a6a, 14, 2.6, 0.3, 0.6, 2);
      this.welle(x, z, 1.6, 0xffd04a, 0.45);
      this.schilder.push({ x: x, y: 1.0, z: z, txt: '+🎁 ¡Cofre!', t: 0, farbe: '#ffe27a' });
      break;
    case 'verwandelt':
      x = wx(e.z[0]); z = wz(e.z[1]);
      this.funken(x, 0.5, z, 0xff5a3a, 14, 2.4, 0.26, 0.5, 2); this.welle(x, z, 1, 0xff8a4a, 0.35);
      break;
    case 'schuss':
      this.kanone.rueck = 1;
      var w = L ? L.zielW : -PI / 2, mx = Math.cos(w) * 0.95, mz = Math.sin(w) * 0.95, kp = this.kanone.g.position;
      c = this.kFarbe(e.t);
      for (i = 0; i < 3; i++) this.gl.neu(kp.x + mx, 0.55, kp.z + mz, mx * (1 + Math.random()), 0.3, mz * (1 + Math.random()), c, 0.3, 0.16, 0, 3);
      break;
    case 'landen':
      this.gl.neu(wx(e.x), 0.05, wz(K.BODEN), 0, 0.3, 0, 0x8a7aa0, 0.25, 0.3, 0, 2, 1);
      break;
    case 'wand':
      this.funken(wx(e.x), 0.3, wz(e.y), this.kFarbe(e.t), 2, 1.2, 0.12, 0.2, 2);
      break;
  }
};

/* ================= Jedes Bild ================= */
Welt.prototype.bild = function (dt, L, ziel) {
  var self = this, th = this.th || THEMEN[0], uhr = (this.uhr += dt), i, k, c;
  var M = this.tmpM, Q = this.tmpQ, E = this.tmpE, V = this.tmpV, S3 = this.tmpS, C = this.tmpC;
  var zaehler = { stein: 0, moos: 0, eis: 0, lava: 0, krist: 0, gold: 0, bombe: 0, teiler: 0, panzer: 0, wander: 0, geist: 0, geschenk: 0 }, zM = 0, zSp = 0, zLu = 0, zPa = 0, zR1 = 0, zR2 = 0, zNi = 0, zAu = 0, zSl = 0;
  var geistWeg = L ? K.geistWeg(L) : false;
  var gesehen = {}, gefahr = false, bossDa = null, extra = [], hpMax = 1;
  if (L) for (i = 0; i < L.bl.length; i++) if (!L.bl[i].tot && L.bl[i].art !== 'boss') hpMax = Math.max(hpMax, L.bl[i].max);
  /* --- Steine --- */
  if (L) for (i = 0; i < L.bl.length; i++) {
    var b = L.bl[i]; if (b.tot) continue;
    gesehen[b.id] = 1;
    var a = this.anz[b.id], tx = wx((b.c + b.w / 2) * 100), tz = wz((b.r + b.h / 2) * 100);
    if (!a) {
      a = this.anz[b.id] = { x: tx, z: tz, y: b.neu ? 1.6 + Math.random() * 0.8 : 0, vy: 0, wk: 0, hp: b.hp, sp: hash(b.id) };
      /* geworfen vom Endgegner oder aus einem Teiler gesprungen: startet dort und fliegt im Bogen */
      var q0 = (b.wurf && this.anz[b.wurf]) || (b.von && this.anz[b.von]);
      if (q0) { a.x = q0.x; a.z = q0.z; a.y = b.wurf ? 1.3 : 0.3; a.vy = b.wurf ? 6.5 : 4.5; }
    }
    if (b.hupf) { b.hupf = 0; if (a.y <= 0.01) a.vy = 4.6; }
    a.x += (tx - a.x) * Math.min(1, dt * 9); a.z += (tz - a.z) * Math.min(1, dt * 9);
    if (a.y > 0 || a.vy !== 0) { a.vy -= 22 * dt; a.y += a.vy * dt; if (a.y <= 0) { a.y = 0; a.vy = a.vy < -2.5 ? -a.vy * 0.28 : 0; } }
    if (b.wk) { a.wk = 1; b.wk = 0; }
    a.wk = Math.max(0, a.wk - dt * 5);
    a.hp += (b.hp - a.hp) * Math.min(1, dt * 14);
    if (b.r + b.h >= K.ZE - 1) gefahr = true;
    if (b.art === 'boss') { bossDa = b; a.b = b; continue; }
    var im = this.steine[b.art] || this.steine.stein, n = zaehler[b.art in zaehler ? b.art : 'stein']++;
    var quetsch = a.wk * 0.12, h = 1 - quetsch, br = 1 + quetsch * 0.5, kl = b.kl ? 0.74 : 1;
    if (a.y > 0.02 && b.art === 'wander') { h *= 1.08; br *= 0.95; }
    h *= kl; br *= kl;
    E.set(0, b.art === 'wander' || b.art === 'geschenk' ? 0 : (a.sp - 0.5) * 0.12, 0); Q.setFromEuler(E);
    V.set(a.x, a.y, a.z); S3.set(br, h, br);
    M.compose(V, Q, S3); im.setMatrixAt(n, M);
    /* Farbe: je Stein leicht anders, beim Treffer kurz hell, Gift grünlich */
    if (b.art === 'stein' && this.steinFarben) {
      /* klare Farbstufen statt Mischfarben: schwach = kühl, stark = warm */
      var fa = this.steinFarben, s0 = Math.min(fa.length - 1, Math.floor(Math.max(0, a.hp / hpMax) * fa.length * 0.999));
      C.copy(fa[s0]); C.offsetHSL((a.sp - 0.5) * 0.02, 0, (a.sp - 0.5) * 0.05);
    } else if (FESTFARBE[b.art]) C.setHex(FESTFARBE[b.art]); else C.setHex(0xffffff);
    if (b.gift > 0) C.lerp(this.tmpV2 || (this.tmpV2 = new T.Color(0x7aff4a)), 0.35);
    if (a.wk > 0) C.lerp(this.weiss || (this.weiss = new T.Color(1, 1, 1)), a.wk * 0.7);
    im.setColorAt(n, C);
    if (b.art === 'moos') { M.compose(V.set(a.x, a.y + 0.5 * h, a.z), Q, S3); this.moos.setMatrixAt(zM++, M); }
    if (b.art === 'krist') { M.compose(V.set(a.x, a.y + 0.6 * h, a.z), Q, S3); this.spitzen.setMatrixAt(zSp++, M); }
    if (b.art === 'bombe') { M.compose(V.set(a.x, a.y + 0.6 * h, a.z), Q, S3); this.lunte.setMatrixAt(zLu++, M); if (Math.random() < dt * 14) this.gl.neu(a.x + 0.09, a.y + 0.83, a.z, (Math.random() - 0.5) * 0.6, 0.8, (Math.random() - 0.5) * 0.6, 0xffc040, 0.2, 0.3, 2, 1); extra.push([a.x + 0.09, a.y + 0.82, a.z, 1, 0.7, 0.2, 0.35 + Math.sin(uhr * 30) * 0.08]); }
    if (b.art === 'panzer') { M.compose(V.set(a.x, a.y, a.z), Q, S3); this.nieten.setMatrixAt(zNi++, M); }
    if (b.art === 'geschenk') { M.compose(V.set(a.x, a.y, a.z), Q, S3); this.schleife.setMatrixAt(zSl, M); zSl++; }
    if (b.art === 'wander') {
      var blick = (b.dir || 0) * 0.035, blinz2 = ((uhr + a.sp * 5) % 4.1) < 0.12;
      S3.y = blinz2 ? h * 0.2 : h;
      M.compose(V.set(a.x, a.y + (blinz2 ? 0.32 : 0), a.z), Q, S3); this.augen.setMatrixAt(zAu, M);
      M.compose(V.set(a.x + blick, a.y + (blinz2 ? 0.32 : 0), a.z), Q, S3); this.pupillen.setMatrixAt(zAu, M); zAu++;
      S3.y = h;
    }
    if (b.frost) { M.compose(V.set(a.x, a.y - 0.03, a.z), Q, S3); this.panzer.setMatrixAt(zPa++, M); }
    var anteil = b.hp / b.max;
    if (anteil < 0.62) { M.compose(V.set(a.x, a.y, a.z), Q, S3); if (anteil < 0.3) this.riss2.setMatrixAt(zR2++, M); else this.riss1.setMatrixAt(zR1++, M); }
    if (b.gift > 0 && Math.random() < dt * 5) this.gl.neu(a.x + (Math.random() - 0.5) * 0.6, a.y + 0.62, a.z + (Math.random() - 0.5) * 0.6, 0, 0.7, 0, 0x7aff4a, 0.16, 0.6, 0, 0.5, 1);
  }
  for (k in this.steine) { var sm = this.steine[k]; sm.count = zaehler[k]; sm.instanceMatrix.needsUpdate = true; if (sm.instanceColor) sm.instanceColor.needsUpdate = true; }
  [[this.moos, zM], [this.spitzen, zSp], [this.lunte, zLu], [this.panzer, zPa], [this.riss1, zR1], [this.riss2, zR2], [this.nieten, zNi], [this.augen, zAu], [this.pupillen, zAu], [this.schleife, zSl]].forEach(function (p) { p[0].count = p[1]; p[0].instanceMatrix.needsUpdate = true; });
  if (this.mats.lava) this.mats.lava.emissiveIntensity = 1.3 + Math.sin(uhr * 3) * 0.4;
  /* Geister: in jeder zweiten Welle fast unsichtbar */
  var gm = this.mats.geist, gSoll = geistWeg ? 0.2 : 0.86;
  gm.opacity += (gSoll - gm.opacity) * Math.min(1, dt * 5); gm.depthWrite = gm.opacity > 0.5;
  gm.emissiveIntensity = 0.4 + Math.sin(uhr * 2.4) * 0.15;
  this.geistAlpha = gm.opacity;
  /* --- Endgegner --- */
  var B = this.boss;
  if (bossDa) {
    var ab = this.anz[bossDa.id];
    if (!B.g.visible || B.id !== bossDa.id) { B.id = bossDa.id; }
    B.g.visible = true;
    var atem = 1 + Math.sin(uhr * 2.2) * 0.015, qq = ab.wk * 0.08;
    B.g.position.set(ab.x + (ab.wk > 0 ? (Math.random() - 0.5) * 0.06 : 0), ab.y, ab.z);
    B.g.scale.set(1 + qq, atem - qq, 1 + qq);
    var wut = bossDa.hp / bossDa.max < 0.35, blinz = (uhr % 3.7) < 0.12;
    B.augMat.color.setHex(wut ? 0xff4a2a : 0xffd84a);
    B.augen.forEach(function (au) { au.scale.y = blinz ? 0.15 : 1; });
    B.mund.scale.set(1, ab.wk > 0.3 ? -1.2 : 1, 1); B.mund.position.y = ab.wk > 0.3 ? 0.42 : 0.55;
    B.mat.emissiveIntensity = 0.7 + Math.sin(uhr * 2.5) * 0.3 + ab.wk * 1.5;
    extra.push([ab.x - 0.52, ab.y + 0.9, ab.z + 0.5, wut ? 1 : 1, wut ? 0.3 : 0.85, wut ? 0.15 : 0.3, blinz ? 0 : 0.9]);
    extra.push([ab.x + 0.52, ab.y + 0.9, ab.z + 0.5, wut ? 1 : 1, wut ? 0.3 : 0.85, wut ? 0.15 : 0.3, blinz ? 0 : 0.9]);
    if (bossDa.frost) this.funken(ab.x + (Math.random() - 0.5) * 2.6, 1.0, ab.z, 0xdff6ff, 1, 0.5, 0.15, 0.6, -0.2);
    B.schild.visible = bossDa.schild > 0;
    if (B.schild.visible) { B.schildMat.opacity = 0.26 + Math.sin(uhr * 4) * 0.08 + ab.wk * 0.3; B.schildMat.emissiveIntensity = 0.6 + ab.wk * 1.2; }
  } else B.g.visible = false;
  /* --- Ringe und Münzen --- */
  var zRi = 0, zMu = 0;
  if (L) for (i = 0; i < L.di.length; i++) {
    var dd = L.di[i]; if (dd.weg) continue;
    var key = 'd' + dd.id, ad = this.anz[key], dx = wx((dd.c + 0.5) * 100), dz = wz((dd.r + 0.5) * 100);
    if (!ad) ad = this.anz[key] = { x: dx, z: dz, y: 2.5 };
    gesehen[key] = 1;
    ad.x += (dx - ad.x) * Math.min(1, dt * 9); ad.z += (dz - ad.z) * Math.min(1, dt * 9); ad.y += (0 - ad.y) * Math.min(1, dt * 6);
    var hy = 0.34 + Math.sin(uhr * 3 + dd.id) * 0.06 + ad.y;
    if (dd.art === 'ring') {
      E.set(PI / 2 - 0.5, uhr * 1.8 + dd.id, 0); Q.setFromEuler(E); M.compose(V.set(ad.x, hy, ad.z), Q, S3.set(1, 1, 1)); this.ringe.setMatrixAt(zRi++, M);
      extra.push([ad.x, hy, ad.z, 0.2, 0.8, 0.4, 0.75]);
    } else {
      E.set(0, uhr * 2.6 + dd.id, 0); Q.setFromEuler(E); M.compose(V.set(ad.x, hy, ad.z), Q, S3.set(1, 1, 1)); this.muenzen.setMatrixAt(zMu++, M);
      extra.push([ad.x, hy, ad.z, 0.7, 0.55, 0.1, 0.5]);
    }
  }
  for (k in this.anz) if (!gesehen[k]) delete this.anz[k];
  this.ringe.count = zRi; this.ringe.instanceMatrix.needsUpdate = true;
  this.muenzen.count = zMu; this.muenzen.instanceMatrix.needsUpdate = true;
  /* --- Kugeln --- */
  var zK = 0, F = L && L.flug, licht = 0;
  if (F) for (i = 0; i < F.k.length; i++) {
    var kg = F.k[i]; if (kg.weg) continue;
    var kx = wx(kg.x), kz = wz(kg.y), ky = kg.heim ? 0.3 - Math.min(0.2, (kg.y - K.MAUER) / 500) : 0.3;
    c = this.kFarbe(kg.t);
    M.compose(V.set(kx, ky, kz), Q.identity(), S3.set(1, 1, 1)); this.kugeln.setMatrixAt(zK, M); this.kugeln.setColorAt(zK, c); zK++;
    extra.push([kx, ky, kz, c.r * 0.8, c.g * 0.8, c.b * 0.8, 0.62]);
    if (Math.random() < 0.85) this.gl.neu(kx, ky, kz, 0, 0, 0, c, 0.26, 0.22, 0, 0);
    if (licht < this.kugelLicht.length && (kg.n % 3 === 1 || F.k.length < 4)) { var pl = this.kugelLicht[licht++]; pl.position.set(kx, 0.45, kz); pl.color.copy(c); pl.intensity = 2.2; }
  }
  for (i = licht; i < this.kugelLicht.length; i++) this.kugelLicht[i].intensity = 0;
  this.kugeln.count = zK; this.kugeln.instanceMatrix.needsUpdate = true; if (this.kugeln.instanceColor) this.kugeln.instanceColor.needsUpdate = true;
  /* --- Kanone --- */
  var kan = this.kanone, zw = L ? L.zielW : -PI / 2;
  kan.dreh.rotation.y = -(zw + PI / 2) * 1;
  kan.rueck = Math.max(0, kan.rueck - dt * 7);
  kan.rohr.position.z = kan.rueck * 0.12;
  var naechste = L && L.slots.length ? L.slots[(F ? F.nr : 0) % L.slots.length].t : 'normal';
  kan.ring.color.copy(this.kFarbe(naechste));
  this.plattRing.material.color.copy(this.kFarbe(naechste)).multiplyScalar(0.8 + Math.sin(uhr * 3) * 0.2);
  /* --- Ziellinie --- */
  var zP = 0;
  this.zielRing.visible = false;
  if (ziel && ziel.length > 1) {
    var weg = 0, schr = 0.24, rest = 0;
    for (i = 1; i < ziel.length && zP < 210; i++) {
      var p0 = ziel[i - 1], p1 = ziel[i], ax = wx(p0[0]), az = wz(p0[1]), bx = wx(p1[0]), bz = wz(p1[1]), seg = Math.hypot(bx - ax, bz - az);
      var t0 = rest; while (t0 <= seg && zP < 210) {
        var f2 = seg ? t0 / seg : 0, px = ax + (bx - ax) * f2, pz = az + (bz - az) * f2, wl = weg + t0;
        var welle = 0.55 + 0.45 * Math.sin(wl * 4 - uhr * 9), fade = Math.max(0.15, 1 - wl / 16);
        M.compose(V.set(px, 0.3, pz), Q.identity(), S3.setScalar(0.8 + welle * 0.5)); this.punkte.setMatrixAt(zP, M);
        C.setRGB(fade * welle, fade * welle, fade * welle); this.punkte.setColorAt(zP, C); zP++;
        t0 += schr;
      }
      rest = t0 - seg; weg += seg;
      if (p1[2] && !this.zielRing.visible) { this.zielRing.visible = true; this.zielRing.position.set(bx, 0.31, bz); this.zielRing.scale.setScalar(1 + Math.sin(uhr * 8) * 0.15); }
    }
  }
  this.punkte.count = zP; this.punkte.instanceMatrix.needsUpdate = true; if (this.punkte.instanceColor) this.punkte.instanceColor.needsUpdate = true;
  /* --- rote Linie: pulsiert, wenn Steine nah dran sind --- */
  var puls = gefahr ? 0.55 + Math.sin(uhr * 7) * 0.45 : 0.25;
  this.linieGlow.material.opacity = puls * 0.7; this.linieMat.opacity = 0.5 + puls * 0.5;
  /* --- Splitter --- */
  var nS = 0;
  for (i = 0; i < this.splMax; i++) {
    var s = this.spl[i]; if (s.l <= 0) continue;
    s.l -= dt; s.vy -= 14 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.rx += s.wx * dt; s.ry += s.wy * dt; s.rz += s.wz * dt;
    if (s.y < s.s / 2) { s.y = s.s / 2; s.vy *= -0.3; s.vx *= 0.6; s.vz *= 0.6; s.wx *= 0.6; s.wy *= 0.6; s.wz *= 0.6; }
    var sc2 = s.l < 0.4 ? s.s * s.l / 0.4 : s.s;
    E.set(s.rx, s.ry, s.rz); Q.setFromEuler(E); M.compose(V.set(s.x, s.y, s.z), Q, S3.set(sc2, sc2, sc2)); this.splitter.setMatrixAt(nS, M); this.splitter.setColorAt(nS, s.c); nS++;
  }
  this.splitter.count = nS; this.splitter.instanceMatrix.needsUpdate = true; if (this.splitter.instanceColor) this.splitter.instanceColor.needsUpdate = true;
  /* --- Druckwellen & Blitze --- */
  this.wellen.forEach(function (w) {
    if (w.t <= 0) return; w.t -= dt; var f = 1 - Math.max(0, w.t) / w.d;
    w.m.scale.setScalar(0.2 + f * w.r); w.m.material.opacity = (1 - f) * 0.85; if (w.t <= 0) w.m.visible = false;
  });
  this.blitze.forEach(function (B2) { if (B2.t <= 0) return; B2.t -= dt; B2.l.material.opacity = Math.max(0, B2.t / 0.16); if (B2.t <= 0) B2.l.visible = false; });
  this.blitzStaerke = Math.max(0, this.blitzStaerke - dt * 9); this.blitzLicht.intensity = this.blitzStaerke * 2.2;
  /* --- Deko: Flammen, Glutseen, Runen; Luft: Staub, Schnee, Glut … --- */
  this.dekoLicht.forEach(function (l) { if (l.userData.basis) l.intensity = l.userData.basis * (0.85 + Math.sin(uhr * 9 + l.position.x) * 0.08 + Math.sin(uhr * 23) * 0.06); });
  (this.dekoPunkte || []).forEach(function (p) {
    if (p.art === 'flamme') { extra.push([p.x, p.y, p.z, 1, 0.55, 0.15, 0.7 + Math.sin(uhr * 20 + p.x) * 0.1]); if (Math.random() < dt * 24) self.gl.neu(p.x + (Math.random() - 0.5) * 0.08, p.y, p.z + (Math.random() - 0.5) * 0.08, 0, 0.9 + Math.random() * 0.6, 0, Math.random() < 0.5 ? 0xffb040 : 0xff6a10, 0.28, 0.4, 0, 0.5, 0); }
    else if (p.art === 'glutsee') { if (Math.random() < dt * 8) self.gl.neu(p.x + (Math.random() - 0.5) * 1.6, 0.1, p.z + (Math.random() - 0.5) * 5, 0, 0.6 + Math.random(), 0, 0xff7a1a, 0.18, 1.6, 0, 0.2, 0); }
    else if (p.art === 'rune') { extra.push([p.x, p.y + Math.sin(uhr * 2 + p.x) * 0.1, p.z, 0.6, 0.4, 1, 0.7]); }
  });
  if (this.lavaMat) this.lavaMat.emissiveIntensity = 1.8 + Math.sin(uhr * 1.7) * 0.5;
  var lu = this.luft, rate = dt * (this.handy ? 6 : 10);
  if (Math.random() < rate) {
    var lx = (Math.random() - 0.5) * 11, lz = -7 + Math.random() * 12;
    if (lu === 'schnee') this.gl.neu(lx, 3.5, lz, 0.1, -0.5, 0, 0xffffff, 0.12, 6, 0, 0);
    else if (lu === 'glut') this.gl.neu(lx, 0.1, lz, 0, 0.5 + Math.random() * 0.5, 0, 0xff7a2a, 0.12, 3.5, 0, 0);
    else if (lu === 'gluehwuermchen') this.gl.neu(lx * 1.1, 0.4 + Math.random(), lz, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.3, 0xb8ff6a, 0.14, 4, 0, 0);
    else if (lu === 'funkeln') this.gl.neu(lx, 0.3 + Math.random() * 1.5, lz, 0, 0, 0, Math.random() < 0.5 ? 0xd08cff : 0x6ad8ff, 0.16, 1.2, 0, 0);
    else if (lu === 'goldstaub') this.gl.neu(lx, 0.3 + Math.random() * 1.5, lz, 0, -0.05, 0, 0xffd24a, 0.1, 3, 0, 0);
    else if (lu === 'regen') this.gl.neu(lx, 3.5, lz, 0, -4, 0, 0x8ab8ff, 0.08, 1, 0, 0);
    else if (lu === 'runen') this.gl.neu(lx, 0.2, lz, 0, 0.3, 0, 0x9a7aff, 0.14, 3, 0, 0);
    else this.gl.neu(lx, 0.3 + Math.random() * 2, lz, 0.05, 0.02, 0, 0x9a8aa8, 0.07, 5, 0, 0);
  }
  this.gl.schritt(dt); this.gl.schreiben(extra);
  /* --- Kamera wackelt bei großen Knallen --- */
  this.wackel = Math.max(0, this.wackel - dt * 1.6);
  if (this.kamBasis) {
    var wk = this.wackel * this.wackel * 0.5;
    this.cam.position.set(this.kamBasis.x + (Math.random() - 0.5) * wk, this.kamBasis.y + (Math.random() - 0.5) * wk, this.kamBasis.z + (Math.random() - 0.5) * wk);
    this.cam.lookAt(this.kamZiel);
  }
  this.r.render(this.szene, this.cam);
  this.malen2D(dt, L, bossDa);
};

/* ================= 2D-Ebene: Zahlen auf den Steinen, Schaden, Schilder ================= */
Welt.prototype.malen2D = function (dt, L, bossDa) {
  var x = this.oc, d = this.dpr, self = this, i;
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, this.ov.width, this.ov.height);
  x.setTransform(d, 0, 0, d, 0, 0);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  var zellePx = Math.abs(this.aufSchirm(0.5, 0.6, 0)[0] - this.aufSchirm(-0.5, 0.6, 0)[0]);
  var fs = Math.max(11, Math.min(30, zellePx * 0.36));
  if (L) {
    x.font = fs + 'px ' + SCHRIFT;
    for (i = 0; i < L.bl.length; i++) {
      var b = L.bl[i]; if (b.tot) continue;
      var a = this.anz[b.id]; if (!a) continue;
      var boss = b.art === 'boss', p = this.aufSchirm(a.x, a.y + (boss ? 1.02 : 0.62), a.z + (boss ? -0.5 : 0.05));
      var wert = Math.max(1, Math.ceil(a.hp)), txt = fmtKurz(wert);
      var sc = (1 + (a.wk || 0) * 0.35) * (b.kl ? 0.8 : 1);
      x.globalAlpha = b.art === 'geist' ? Math.max(0.35, this.geistAlpha || 1) : 1;
      x.save(); x.translate(p[0], p[1]); x.scale(sc, sc);
      x.font = (boss ? fs * 1.35 : (txt.length > 4 ? fs * 0.82 : fs)) + 'px ' + SCHRIFT;
      x.lineWidth = boss ? 6 : 4.5; x.strokeStyle = 'rgba(25,12,40,.9)'; x.strokeText(txt, 0, 0);
      x.fillStyle = b.frost ? '#d8f6ff' : b.gift > 0 ? '#d4ffb0' : '#ffffff'; x.fillText(txt, 0, 0);
      x.restore();
      if (ICON[b.art]) {
        var q = this.aufSchirm(a.x - 0.3, a.y + 0.62, a.z - 0.3);
        x.font = (fs * 0.62) + 'px ' + EMO; x.fillText(ICON[b.art], q[0], q[1]);
      }
      x.globalAlpha = 1;
      if (boss && b.schild > 0) {
        var qs = this.aufSchirm(a.x, a.y + 1.02, a.z + 0.25);
        x.font = (fs * 0.8) + 'px ' + SCHRIFT; var ts = '🛡️ ' + b.schild;
        x.lineWidth = 4; x.strokeStyle = 'rgba(0,30,50,.9)'; x.strokeText(ts, qs[0], qs[1]); x.fillStyle = '#bff4ff'; x.fillText(ts, qs[0], qs[1]);
      }
    }
    /* Ringe: „+1“ */
    x.font = (fs * 0.72) + 'px ' + SCHRIFT;
    for (i = 0; i < L.di.length; i++) {
      var dd = L.di[i]; if (dd.weg || dd.art !== 'ring') continue;
      var ad = this.anz['d' + dd.id]; if (!ad) continue;
      var pr = this.aufSchirm(ad.x, 0.36 + ad.y, ad.z);
      x.lineWidth = 3.5; x.strokeStyle = 'rgba(0,40,20,.85)'; x.strokeText('+1', pr[0], pr[1]); x.fillStyle = '#c8ffd8'; x.fillText('+1', pr[0], pr[1]);
    }
    /* Kugeln auf der Kanone */
    var F = L.flug, rest = F ? F.rest : L.kz;
    if (rest > 0) {
      var pk = this.aufSchirm(0, 0.15, wz(K.KY) + 0.75);
      x.font = (fs * 0.78) + 'px ' + SCHRIFT;
      var t2 = '×' + rest + (L.plus ? '  +' + L.plus : '');
      x.lineWidth = 4; x.strokeStyle = 'rgba(25,12,40,.9)'; x.strokeText(t2, pk[0], pk[1]); x.fillStyle = '#ffe9a8'; x.fillText(t2, pk[0], pk[1]);
    }
  }
  /* Schaden-Zahlen */
  var neu = [];
  for (i = 0; i < this.zahlen.length; i++) {
    var z = this.zahlen[i]; z.t += dt; if (z.t > 0.75) continue; neu.push(z);
    var pz = this.aufSchirm(z.x, z.y + z.t * 1.1, z.z), al = z.t < 0.5 ? 1 : 1 - (z.t - 0.5) / 0.25;
    z.pop = Math.max(0, (z.pop || 0) - dt * 6);
    var groesse = (z.krit ? fs * 0.95 : fs * 0.56) * (z.t < 0.08 ? 0.6 + z.t * 5 : 1) * (1 + z.pop * 0.25);
    x.globalAlpha = al; x.font = groesse + 'px ' + SCHRIFT;
    var tz = (z.krit ? 'CRÍTICO ' : '') + '−' + fmtKurz(Math.max(1, Math.round(z.v)));
    x.lineWidth = 3.5; x.strokeStyle = 'rgba(30,10,30,.85)'; x.strokeText(tz, pz[0], pz[1]); x.fillStyle = z.farbe; x.fillText(tz, pz[0], pz[1]);
  }
  this.zahlen = neu; x.globalAlpha = 1;
  /* Schilder (+1 Kugel, +Münzen, +💎) */
  var neu2 = [];
  for (i = 0; i < this.schilder.length; i++) {
    var s = this.schilder[i]; s.t += dt; if (s.t > 1.1) continue; neu2.push(s);
    var ps = this.aufSchirm(s.x, s.y + s.t * 0.9, s.z), al2 = s.t < 0.8 ? 1 : 1 - (s.t - 0.8) / 0.3;
    x.globalAlpha = al2; x.font = (s.klein ? fs * 0.55 : fs * 0.8) + 'px ' + SCHRIFT;
    x.lineWidth = 3.5; x.strokeStyle = 'rgba(30,10,30,.85)'; x.strokeText(s.txt, ps[0], ps[1]); x.fillStyle = s.farbe; x.fillText(s.txt, ps[0], ps[1]);
  }
  this.schilder = neu2; x.globalAlpha = 1;
};
function fmtKurz(n) {
  if (n < 10000) return String(n);
  if (n < 1e6) return (Math.round(n / 100) / 10).toString().replace('.', ',') + 'k';
  if (n < 1e9) return (Math.round(n / 1e5) / 10).toString().replace('.', ',') + ' M';
  return (Math.round(n / 1e8) / 10).toString().replace('.', ',') + ' mil M';
}

Welt.prototype.leeren = function () { this.anz = {}; this.zahlen = []; this.schilder = []; for (var i = 0; i < this.spl.length; i++) this.spl[i].l = 0; this.gl.n = 0; };
Welt.prototype.weg = function () {
  try { this.r.dispose(); this.r.forceContextLoss(); } catch (e) {}
  if (this.buehne.parentNode) this.buehne.parentNode.removeChild(this.buehne);
};

window.KugelWelt = { Welt: Welt, THEMEN: THEMEN, fmtKurz: fmtKurz, rundKiste: function () { return rundKiste.apply(null, arguments); }, zufallsQuelle: zufallsQuelle, felsForm: function (s) { return felsForm(s); }, glanzTex: function () { return glanzTex(); }, Glimmer: function (a, b, c) { return new Glimmer(a, b, c); } };
})();
/* 🔮 Kugel-Sturm – Teil 3: Töne (alles selbst erzeugt, keine Dateien)
   Klacken je Kugelsorte, Splittern, Knall, Blitz-Zischen, Frost-Klirren, Münzen, Fanfaren.
   Viele Treffer gleichzeitig werden gebündelt, damit es nicht kracht und der Akku geschont wird. */
(function () {
'use strict';
function Ton() { this.an = true; this.A = null; this.zeit = {}; this.rausch = null; }
Ton.prototype.ac = function () {
  if (!this.A) {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    var A = this.A = new AC();
    this.komp = A.createDynamicsCompressor(); this.komp.threshold.value = -14; this.komp.ratio.value = 6;
    this.haupt = A.createGain(); this.haupt.gain.value = 0.9;
    this.haupt.connect(this.komp); this.komp.connect(A.destination);
    var n = A.sampleRate, b = A.createBuffer(1, n, n), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.rausch = b;
  }
  if (this.A.state === 'suspended') try { var p = this.A.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  return this.A;
};
/* höchstens alle „ab“ Sekunden derselbe Ton */
Ton.prototype.darf = function (k, ab) { var A = this.A, t = A.currentTime; if (this.zeit[k] && t - this.zeit[k] < ab) return false; this.zeit[k] = t; return true; };
Ton.prototype.osz = function (typ, f0, f1, t0, dauer, laut, ziel) {
  var A = this.A, o = A.createOscillator(), g = A.createGain();
  o.type = typ; o.frequency.setValueAtTime(f0, t0); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dauer);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut, t0 + Math.min(0.012, dauer * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
  o.connect(g); g.connect(ziel || this.haupt); o.start(t0); o.stop(t0 + dauer + 0.02);
  return o;
};
Ton.prototype.krach = function (t0, dauer, laut, typ, f0, f1, q) {
  var A = this.A, s = A.createBufferSource(), fl = A.createBiquadFilter(), g = A.createGain();
  s.buffer = this.rausch; s.loop = true;
  fl.type = typ || 'bandpass'; fl.frequency.setValueAtTime(f0, t0); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t0 + dauer); fl.Q.value = q || 1;
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
  s.connect(fl); fl.connect(g); g.connect(this.haupt); s.start(t0, Math.random() * 0.5); s.stop(t0 + dauer + 0.02);
};
Ton.prototype.noten = function (N, typ, laut, t0) {
  var self = this; t0 = t0 || this.A.currentTime;
  N.forEach(function (n) { self.osz(typ || 'triangle', n[0], n[0], t0 + n[1], n[2], laut || 0.08); self.osz('sine', n[0] * 2, n[0] * 2, t0 + n[1], n[2] * 0.7, (laut || 0.08) * 0.25); });
};
var TOCK = { normal: 880, feuer: 620, eis: 1320, blitz: 990, gift: 520, stahl: 380, plasma: 760, dampf: 1100, sturm: 1180, saeure: 560, meteor: 300, hagel: 1240 };
Ton.prototype.spiel = function (art, x) {
  if (!this.an) return;
  var A = this.ac(); if (!A) return;
  var t = A.currentTime, f;
  try {
    switch (art) {
      case 'tock':
        if (!this.darf('tock', 0.028)) return;
        f = (TOCK[x] || 880) * (0.92 + Math.random() * 0.16);
        this.osz('triangle', f, f * 0.6, t, 0.07, 0.11); this.osz('sine', f * 2.01, f * 1.5, t, 0.04, 0.03);
        if (x === 'eis' || x === 'hagel' || x === 'sturm' || x === 'dampf') this.osz('sine', 2600 + Math.random() * 600, 3400, t, 0.09, 0.025);
        if (x === 'stahl' || x === 'meteor') this.osz('square', 160, 90, t, 0.06, 0.03);
        break;
      case 'schuss':
        if (!this.darf('schuss', 0.05)) return;
        this.osz('sine', 340, 120, t, 0.08, 0.07); this.krach(t, 0.05, 0.03, 'highpass', 2500);
        break;
      case 'wand': if (!this.darf('wand', 0.06)) return; this.osz('sine', 240, 180, t, 0.04, 0.025); break;
      case 'bruch':
        if (!this.darf('bruch', 0.035)) return;
        this.krach(t, 0.22, 0.2, 'bandpass', 1800 + Math.random() * 900, 500, 1.2);
        this.osz('sine', 170, 60, t, 0.16, 0.16);
        for (var i = 0; i < 3; i++) { f = 1800 + Math.random() * 2200; this.osz('triangle', f, f * 0.8, t + 0.02 + i * 0.03, 0.05, 0.03); }
        break;
      case 'krist': this.noten([[1568, 0, 0.12], [2093, 0.07, 0.12], [2637, 0.14, 0.3]], 'sine', 0.06); break;
      case 'gold': if (!this.darf('gold', 0.1)) return; this.noten([[1319, 0, 0.08], [1760, 0.05, 0.08], [2349, 0.1, 0.22]], 'triangle', 0.05); break;
      case 'knall':
        this.krach(t, 0.6, 0.45, 'lowpass', 1600, 120, 0.7); this.osz('sine', 110, 35, t, 0.5, 0.35); this.osz('triangle', 60, 30, t, 0.35, 0.2);
        break;
      case 'kleinKnall': if (!this.darf('kk', 0.08)) return; this.krach(t, 0.3, 0.25, 'lowpass', 1300, 200, 0.8); this.osz('sine', 140, 50, t, 0.25, 0.2); break;
      case 'blitz':
        if (!this.darf('blitz', 0.07)) return;
        var o = this.osz('sawtooth', 1800, 300, t, 0.16, 0.05);
        this.krach(t, 0.14, 0.09, 'highpass', 3000);
        break;
      case 'flamme': if (!this.darf('flamme', 0.08)) return; this.krach(t, 0.25, 0.09, 'bandpass', 500, 1600, 0.8); break;
      case 'frost': if (!this.darf('frost', 0.12)) return; this.osz('sine', 2400, 3600, t, 0.18, 0.03); this.osz('sine', 3100, 4200, t + 0.03, 0.15, 0.02); break;
      case 'ring': if (!this.darf('ringw', 0.06)) return; this.krach(t, 0.3, 0.12, 'bandpass', 900, 3000, 2); this.osz('sine', 600, 1200, t, 0.2, 0.05); break;
      case 'kugel+': if (!this.darf('kp', 0.06)) return; this.noten([[784, 0, 0.07], [1175, 0.05, 0.14]], 'sine', 0.07); break;
      case 'muenze': if (!this.darf('mu', 0.06)) return; this.noten([[1976, 0, 0.06], [2637, 0.05, 0.18]], 'square', 0.025); break;
      case 'landen': if (!this.darf('landen', 0.09)) return; this.osz('sine', 300, 220, t, 0.05, 0.02); break;
      case 'aua': this.osz('sawtooth', 160, 70, t, 0.4, 0.12); this.krach(t, 0.3, 0.2, 'lowpass', 600, 100); break;
      case 'bossKommt':
        this.osz('sawtooth', 55, 48, t, 1.4, 0.12); this.osz('sawtooth', 82, 70, t + 0.05, 1.3, 0.07);
        this.krach(t, 1.2, 0.18, 'lowpass', 300, 80, 1); this.osz('sine', 40, 30, t, 1.4, 0.25);
        break;
      case 'bossWeg':
        this.knallKurz(t);
        this.noten([[523, 0.25, 0.14], [659, 0.38, 0.14], [784, 0.51, 0.14], [1047, 0.64, 0.5]], 'triangle', 0.1);
        break;
      case 'sieg':
        this.noten([[523, 0, 0.16], [659, 0.15, 0.16], [784, 0.3, 0.16], [1047, 0.45, 0.3], [784, 0.75, 0.14], [1047, 0.9, 0.7]], 'triangle', 0.11);
        this.noten([[262, 0, 0.5], [392, 0.45, 0.5], [523, 0.9, 0.8]], 'sine', 0.08);
        break;
      case 'aus': this.noten([[392, 0, 0.25], [330, 0.22, 0.25], [262, 0.44, 0.6]], 'triangle', 0.09); break;
      case 'welle': this.noten([[659, 0, 0.1], [988, 0.08, 0.2]], 'sine', 0.05); break;
      case 'leer': this.noten([[784, 0, 0.1], [988, 0.08, 0.1], [1175, 0.16, 0.1], [1568, 0.24, 0.35]], 'triangle', 0.08); break;
      case 'truhe': this.krach(t, 0.25, 0.08, 'bandpass', 1200, 4000, 1.5); this.noten([[880, 0.1, 0.1], [1319, 0.2, 0.1], [1760, 0.3, 0.3]], 'sine', 0.07); break;
      case 'karte': this.noten([[1175, 0, 0.08], [1568, 0.06, 0.08], [2349, 0.12, 0.25]], 'triangle', 0.07); break;
      case 'kauf': this.noten([[587, 0, 0.07], [880, 0.05, 0.14]], 'triangle', 0.08); break;
      case 'bau': this.noten([[392, 0, 0.1], [523, 0.08, 0.1], [659, 0.16, 0.1], [784, 0.24, 0.3]], 'triangle', 0.08); this.osz('square', 120, 90, t, 0.06, 0.04); this.osz('square', 120, 90, t + 0.12, 0.06, 0.04); break;
      case 'nein': this.osz('triangle', 200, 170, t, 0.14, 0.08); break;
      case 'klick': this.osz('sine', 900, 700, t, 0.04, 0.04); break;
      case 'holen': this.osz('sine', 500, 900, t, 0.2, 0.05); break;
    }
  } catch (e) {}
};
Ton.prototype.knallKurz = function (t) { this.krach(t, 0.5, 0.4, 'lowpass', 1400, 120, 0.7); this.osz('sine', 100, 35, t, 0.45, 0.3); };
Ton.prototype.zu = function () { try { if (this.A) this.A.close(); } catch (e) {} this.A = null; };

window.KugelTon = Ton;
})();
/* 🔮 Kugel-Sturm – Teil 4: das Dorf (3D-Insel im See)
   Sieben Gebäude rund um den Minen-Eingang. Jedes wächst mit seiner Stufe:
   Bauplatz → Häuschen → mit Fahne (ab 5) → goldenes Dach (ab 10) → leuchtet (ab 25).
   Antippen eines Gebäudes wählt es aus; Antippen der Mine startet den nächsten Lauf. */
(function () {
'use strict';
var T, K, KW, PI = Math.PI;
var SCHRIFT = '"SpielSchrift", ui-rounded, "Nunito", "Segoe UI", system-ui, sans-serif';

function mat(c, o) { o = o || {}; o.color = c; if (o.roughness == null) o.roughness = 0.8; return new T.MeshStandardMaterial(o); }
function giebel(w, d, h) {
  var s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0);
  var g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g;
}
function stufeVon(l) { return l <= 0 ? 0 : l < 5 ? 1 : l < 10 ? 2 : l < 25 ? 3 : 4; }

var PLATZ = { schmiede: 0, werkstatt: 1, wachturm: 2, baeckerei: 3, sternwarte: 4, schatz: 5, brunnen: 6 };

function Dorf(W) {
  T = window.THREE; K = window.KugelKern; KW = window.KugelWelt;
  this.W = W; this.uhr = 0; this.wahl = null; this.feier = {};
  var sz = this.szene = new T.Scene();
  /* Himmel: weicher Verlauf */
  var c = document.createElement('canvas'); c.width = 4; c.height = 256;
  var x = c.getContext('2d', { willReadFrequently: true }), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#5aa8f0'); g.addColorStop(0.55, '#a8dcff'); g.addColorStop(1, '#fff0d6');
  x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  var bt = new T.CanvasTexture(c); bt.colorSpace = T.SRGBColorSpace; sz.background = bt;
  sz.fog = new T.Fog(0xcfeaff, 26, 60);
  sz.environment = W.umgebung; sz.environmentIntensity = 0.7;
  sz.add(new T.HemisphereLight(0xdff2ff, 0x6a8a4a, 1.5));
  var so = this.sonne = new T.DirectionalLight(0xfff2dc, 2.4);
  so.position.set(-6, 12, 7); so.castShadow = true; var sk = W.handy ? 1024 : 2048; so.shadow.mapSize.set(sk, sk);
  var sc = so.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 8; sc.bottom = -8; sc.near = 2; sc.far = 30; so.shadow.bias = -0.0008; so.shadow.normalBias = 0.02;
  sz.add(so);
  this.cam = new T.PerspectiveCamera(34, 1, 0.1, 120);

  /* See */
  var see = new T.Mesh(new T.CircleGeometry(40, 64), mat(0x3ab4e6, { roughness: 0.08, metalness: 0.1, envMapIntensity: 1.4 }));
  see.rotation.x = -PI / 2; see.position.y = -0.12; see.receiveShadow = true; sz.add(see);
  this.seeMat = see.material;
  /* Insel: Gras oben, Erde und Fels an der Seite, Sandstrand */
  var strand = new T.Mesh(new T.CylinderGeometry(7.0, 7.4, 0.2, 56), mat(0xf2d79a, { roughness: 1 })); strand.position.y = -0.08; strand.receiveShadow = true; sz.add(strand);
  var gras = new T.Mesh(new T.CylinderGeometry(6.5, 6.8, 0.36, 56), mat(0x7ccf5a, { roughness: 0.95, map: this.grasTex() })); gras.position.y = 0.08; gras.receiveShadow = true; sz.add(gras);
  /* Wege: Ring und Speichen */
  var wegMat = mat(0xe8cf9a, { roughness: 1 });
  var ring = new T.Mesh(new T.RingGeometry(2.05, 2.65, 48), wegMat); ring.rotation.x = -PI / 2; ring.position.y = 0.265; ring.receiveShadow = true; sz.add(ring);
  this.gebaeude = {}; this.huellen = []; var self = this;
  K.DORF.forEach(function (d, i) {
    var a = -PI / 2 + (i - 3) * (PI * 2 / 7.6) + PI, r = 4.3;
    var px = Math.cos(a) * r, pz = Math.sin(a) * r + 0.3;
    var sp = new T.Mesh(new T.PlaneGeometry(0.55, r - 2.4), wegMat); sp.rotation.x = -PI / 2; sp.rotation.z = -a + PI / 2;
    sp.position.set(Math.cos(a) * (2.35 + (r - 2.4) / 2), 0.263, Math.sin(a) * (2.35 + (r - 2.4) / 2) + 0.3); sz.add(sp);
    var grp = new T.Group(); grp.position.set(px, 0.26, pz); grp.rotation.y = -a - PI / 2; sz.add(grp);
    /* unsichtbare Tipp-Fläche, damit man das Gebäude leicht trifft */
    var hit = new T.Mesh(new T.CylinderGeometry(1.05, 1.05, 2.4, 12), new T.MeshBasicMaterial({ visible: false })); hit.position.y = 1.2; hit.userData.id = d.id; grp.add(hit); self.huellen.push(hit);
    var inhalt = new T.Group(); grp.add(inhalt);
    self.gebaeude[d.id] = { grp: grp, inhalt: inhalt, lv: -1, stufe: -1, punkte: [], pop: 0 };
  });
  /* Mine in der Mitte */
  this.mine = this.baueMine(); sz.add(this.mine);
  /* Bäume und Büsche am Rand (Sammel-Formen) */
  var stamm = new T.CylinderGeometry(0.07, 0.1, 0.5, 6); stamm.translate(0, 0.25, 0);
  var krone = new T.ConeGeometry(0.42, 1.0, 7); krone.translate(0, 0.95, 0);
  var kugelK = new T.IcosahedronGeometry(0.42, 1); kugelK.translate(0, 0.8, 0);
  var R = KW.zufallsQuelle(77), n = 30, im1 = new T.InstancedMesh(stamm, mat(0x7a5232), n * 2), im2 = new T.InstancedMesh(krone, mat(0x3e9a4a, { flatShading: true }), n), im3 = new T.InstancedMesh(kugelK, mat(0x5ab84a, { flatShading: true }), n);
  var o = new T.Object3D(), i1 = 0;
  for (var i = 0; i < n * 2; i++) {
    var aa = R() * PI * 2, rr = 5.5 + R() * 0.9;
    if (Math.abs(Math.sin(aa) * rr - 0.3) > 5 && Math.cos(aa) * rr > -2 && Math.cos(aa) * rr < 2 && Math.sin(aa) > 0) continue;
    o.position.set(Math.cos(aa) * rr, 0.26, Math.sin(aa) * rr); o.rotation.y = R() * 6; o.scale.setScalar(0.7 + R() * 0.6); o.updateMatrix();
    im1.setMatrixAt(i1, o.matrix);
    if (i1 % 2) { im2.setMatrixAt(Math.floor(i1 / 2), o.matrix); im2.setColorAt(Math.floor(i1 / 2), new T.Color().setHSL(0.3 + R() * 0.06, 0.5, 0.35 + R() * 0.12)); }
    else { im3.setMatrixAt(Math.floor(i1 / 2), o.matrix); im3.setColorAt(Math.floor(i1 / 2), new T.Color().setHSL(0.26 + R() * 0.08, 0.55, 0.4 + R() * 0.12)); }
    i1++;
  }
  im1.count = i1; im2.count = Math.floor(i1 / 2); im3.count = Math.ceil(i1 / 2);
  [im1, im2, im3].forEach(function (m) { m.castShadow = true; m.receiveShadow = true; sz.add(m); });
  /* Blumen-Tupfer */
  var blume = new T.InstancedMesh(new T.SphereGeometry(0.05, 6, 4), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), 90);
  for (i = 0; i < 90; i++) { var ab = R() * PI * 2, rb = 2.9 + R() * 3.2; o.position.set(Math.cos(ab) * rb, 0.29, Math.sin(ab) * rb + 0.3); o.scale.setScalar(1); o.updateMatrix(); blume.setMatrixAt(i, o.matrix); blume.setColorAt(i, new T.Color(['#ff6a8a', '#ffd84a', '#ffffff', '#b88aff', '#ff9a4a'][i % 5])); }
  sz.add(blume);
  /* Wolken */
  this.wolken = [];
  var wm = mat(0xffffff, { roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25 });
  for (i = 0; i < 6; i++) {
    var w = new T.Group();
    for (var j = 0; j < 4; j++) { var k = new T.Mesh(new T.IcosahedronGeometry(0.6 + R() * 0.5, 1), wm); k.position.set(j * 0.7 - 1, R() * 0.3, R() * 0.4); k.scale.y = 0.6; w.add(k); }
    w.position.set(-14 + i * 6, 6 + R() * 2, -14 - R() * 6); sz.add(w); this.wolken.push(w);
  }
  this.gl = KW.Glimmer(sz, W.tex.glanz, 600);
  this.ray = new T.Raycaster();
}

Dorf.prototype.grasTex = function () {
  var c = document.createElement('canvas'); c.width = c.height = 256;
  var x = c.getContext('2d', { willReadFrequently: true }), R = KW.zufallsQuelle(3);
  x.fillStyle = '#d6f0c4'; x.fillRect(0, 0, 256, 256);
  for (var i = 0; i < 2600; i++) { x.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.25)' : 'rgba(40,90,20,.18)'; x.fillRect(R() * 256, R() * 256, 2, 3); }
  var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 5); return t;
};

Dorf.prototype.baueMine = function () {
  var g = new T.Group(), fels = mat(0x8a8296, { roughness: 0.9, flatShading: true, map: this.W.tex.fels });
  var berg = new T.Mesh(KW.felsForm(9), fels); berg.scale.set(1.7, 1.25, 1.3); berg.position.set(0, 0.6, -0.5); berg.castShadow = true; berg.receiveShadow = true; g.add(berg);
  var b2 = new T.Mesh(KW.felsForm(4), fels); b2.scale.set(0.8, 0.7, 0.8); b2.position.set(1.2, 0.4, -0.1); b2.castShadow = true; g.add(b2);
  var b3 = new T.Mesh(KW.felsForm(5), fels); b3.scale.set(0.7, 0.6, 0.7); b3.position.set(-1.25, 0.35, 0); b3.castShadow = true; g.add(b3);
  var holz = mat(0x8a5a32);
  [-0.5, 0.5].forEach(function (x) { var p = new T.Mesh(new T.BoxGeometry(0.16, 1.1, 0.16), holz); p.position.set(x, 0.8, 0.55); p.castShadow = true; g.add(p); });
  var q = new T.Mesh(new T.BoxGeometry(1.3, 0.18, 0.2), holz); q.position.set(0, 1.38, 0.55); q.castShadow = true; g.add(q);
  var loch = new T.Mesh(new T.PlaneGeometry(0.84, 1.05), new T.MeshBasicMaterial({ color: 0x0c0612 })); loch.position.set(0, 0.8, 0.5); g.add(loch);
  /* Leuchten aus der Tiefe */
  this.mineGlut = new T.Mesh(new T.PlaneGeometry(0.84, 0.5), new T.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.35, blending: T.AdditiveBlending, depthWrite: false }));
  this.mineGlut.position.set(0, 0.55, 0.51); g.add(this.mineGlut);
  /* Schienen + Lore */
  var eisen = mat(0x5a5a66, { metalness: 0.7, roughness: 0.4 });
  [-0.22, 0.22].forEach(function (x) { var s = new T.Mesh(new T.BoxGeometry(0.05, 0.05, 1.7), eisen); s.position.set(x, 0.3, 1.3); g.add(s); });
  for (var i = 0; i < 6; i++) { var sw = new T.Mesh(new T.BoxGeometry(0.62, 0.04, 0.1), holz); sw.position.set(0, 0.28, 0.6 + i * 0.28); g.add(sw); }
  var lore = new T.Group(), lk = new T.Mesh(new T.BoxGeometry(0.6, 0.3, 0.5), mat(0x7a4a2a)); lk.position.y = 0.2; lore.add(lk);
  var gold = new T.Mesh(new T.IcosahedronGeometry(0.22, 0), mat(0xffd04a, { metalness: 1, roughness: 0.25 })); gold.position.y = 0.36; gold.scale.y = 0.6; lore.add(gold);
  [-0.18, 0.18].forEach(function (z) { [-0.26, 0.26].forEach(function (x) { var r = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 0.05, 10), eisen); r.rotation.z = PI / 2; r.position.set(x, 0.07, z); lore.add(r); }); });
  lore.position.set(0, 0.26, 1.75); lore.traverse(function (m) { m.castShadow = true; }); g.add(lore); this.lore = lore;
  var hit = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 2, 12), new T.MeshBasicMaterial({ visible: false })); hit.position.y = 1; hit.userData.id = 'mine'; g.add(hit); this.huellen.push(hit);
  g.position.set(0, 0.26, -0.3);
  return g;
};

/* ===== Gebäude bauen (je nach Stufe) ===== */
Dorf.prototype.baue = function (id, lv) {
  var G = this.gebaeude[id], st = stufeVon(lv); G.lv = lv;
  if (G.stufe === st && G.lvGebaut === lv) return;
  G.stufe = st; G.lvGebaut = lv;
  var g = G.inhalt; while (g.children.length) { var c = g.children.pop(); c.traverse(function (m) { if (m.geometry) m.geometry.dispose(); }); }
  G.punkte = [];
  var stein = mat(0xb8b0c0, { map: this.W.tex.stein }), holz = mat(0x9a6a3a), dunkel = mat(0x4a3a30);
  var gold = mat(0xffcf40, { metalness: 1, roughness: 0.25, envMapIntensity: 1.6 });
  var dachF = st >= 3 ? gold : null;
  function add(m, x, y, z) { m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; }
  var sockel = add(new T.Mesh(KW.rundKiste(1.7, 1.5, 0.16, 0.2, 0.05), stein), 0, 0, 0);
  if (st === 0) {
    /* Bauplatz: Pfosten, Seil, Kiste, Schild */
    [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]].forEach(function (p) { add(new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.5, 6), holz), p[0], 0.4, p[1]); });
    var seil = mat(0xff6a3a);
    [[0, -0.5, 1.2, 0], [0, 0.5, 1.2, 0], [-0.6, 0, 1.0, PI / 2], [0.6, 0, 1.0, PI / 2]].forEach(function (s) { var m = add(new T.Mesh(new T.BoxGeometry(s[2], 0.03, 0.03), seil), s[0], 0.55, s[1]); m.rotation.y = s[3]; });
    add(new T.Mesh(KW.rundKiste(0.4, 0.4, 0.34, 0.04, 0.02), holz), -0.15, 0.16, 0.05).rotation.y = 0.4;
    add(new T.Mesh(KW.rundKiste(0.3, 0.3, 0.26, 0.04, 0.02), holz), 0.2, 0.16, -0.1).rotation.y = -0.3;
    return;
  }
  var s = 0.86 + Math.min(0.3, lv * 0.012);
  var haus = new T.Group(); g.add(haus); haus.scale.setScalar(s); haus.position.y = 0.16;
  function h(m, x, y, z) { m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = true; haus.add(m); return m; }
  var fenster = mat(0xffe08a, { emissive: 0xffb040, emissiveIntensity: st >= 4 ? 1.6 : 0.6 });
  function fensterAn(x, y, z, ry) { var f = h(new T.Mesh(new T.PlaneGeometry(0.2, 0.24), fenster), x, y, z); f.rotation.y = ry || 0; f.castShadow = false; }
  switch (id) {
    case 'schmiede':
      h(new T.Mesh(KW.rundKiste(1.2, 1.0, 0.8, 0.08, 0.04), stein), 0, 0, -0.05);
      h(new T.Mesh(new T.ConeGeometry(0.92, 0.6, 4), dachF || mat(0x4a4a5a)), 0, 1.1, -0.05).rotation.y = PI / 4;
      h(new T.Mesh(new T.BoxGeometry(0.24, 0.6, 0.24), stein), 0.35, 1.25, -0.3);
      h(new T.Mesh(new T.BoxGeometry(0.34, 0.16, 0.2), dunkel), 0, 0.3, 0.62);
      h(new T.Mesh(new T.BoxGeometry(0.16, 0.2, 0.14), dunkel), 0, 0.12, 0.62);
      var glut = h(new T.Mesh(new T.PlaneGeometry(0.36, 0.3), new T.MeshBasicMaterial({ color: 0xff7a2a })), 0, 0.3, 0.456); glut.castShadow = false;
      G.punkte.push({ x: 0.35, y: 1.62, z: -0.3, art: 'rauch' }, { x: 0, y: 0.45, z: 0.62, art: 'funken' });
      break;
    case 'werkstatt':
      h(new T.Mesh(KW.rundKiste(1.3, 1.0, 0.7, 0.06, 0.03), holz), 0, 0, -0.1);
      h(new T.Mesh(giebel(1.45, 1.15, 0.55), dachF || mat(0x5a7ab8)), 0, 0.7, -0.1);
      var rohr = h(new T.Mesh(new T.CylinderGeometry(0.1, 0.13, 0.6, 14), mat(0xe8b84a, { metalness: 0.9, roughness: 0.3 })), 0, 0.3, 0.75); rohr.rotation.x = PI / 2 - 0.4;
      h(new T.Mesh(new T.SphereGeometry(0.17, 14, 10), mat(0x4a3a78, { metalness: 0.5, roughness: 0.4 })), 0, 0.17, 0.62);
      fensterAn(-0.35, 0.4, 0.411); fensterAn(0.35, 0.4, 0.411);
      break;
    case 'wachturm':
      h(new T.Mesh(new T.CylinderGeometry(0.46, 0.55, 1.7, 16), stein), 0, 0.85, 0);
      for (var i = 0; i < 8; i++) { var a = i / 8 * PI * 2; h(new T.Mesh(new T.BoxGeometry(0.16, 0.2, 0.16), stein), Math.cos(a) * 0.46, 1.8, Math.sin(a) * 0.46); }
      h(new T.Mesh(new T.ConeGeometry(0.42, 0.7, 16), dachF || mat(0xd84a4a)), 0, 2.15, 0);
      fensterAn(0, 1.2, 0.47); fensterAn(0, 0.6, 0.53);
      break;
    case 'baeckerei':
      h(new T.Mesh(KW.rundKiste(1.25, 1.0, 0.75, 0.08, 0.04), mat(0xfff0d8)), 0, 0, -0.05);
      h(new T.Mesh(giebel(1.45, 1.15, 0.6), dachF || mat(0xe8703a)), 0, 0.75, -0.05);
      h(new T.Mesh(new T.BoxGeometry(0.2, 0.45, 0.2), mat(0xc87a5a)), -0.35, 1.2, -0.3);
      var brezel = h(new T.Mesh(new T.TorusGeometry(0.13, 0.045, 8, 20), mat(0xc8843a)), 0.45, 0.65, 0.56);
      h(new T.Mesh(new T.BoxGeometry(0.04, 0.04, 0.2), dunkel), 0.45, 0.82, 0.48);
      fensterAn(-0.3, 0.38, 0.456); h(new T.Mesh(new T.PlaneGeometry(0.26, 0.42), dunkel), 0.12, 0.21, 0.456).castShadow = false;
      G.punkte.push({ x: -0.35, y: 1.48, z: -0.3, art: 'rauch' });
      break;
    case 'sternwarte':
      h(new T.Mesh(new T.CylinderGeometry(0.58, 0.62, 0.8, 20), mat(0xe8e2f2)), 0, 0.4, 0);
      h(new T.Mesh(new T.SphereGeometry(0.58, 24, 12, 0, PI * 2, 0, PI / 2), dachF || mat(0x7ab0e8, { metalness: 0.6, roughness: 0.3 })), 0, 0.8, 0);
      var tele = h(new T.Mesh(new T.CylinderGeometry(0.08, 0.12, 0.8, 12), mat(0x4a4a6a, { metalness: 0.6, roughness: 0.4 })), 0.1, 1.3, 0.15); tele.rotation.x = 0.7; tele.rotation.z = -0.3;
      fensterAn(0, 0.45, 0.62);
      G.punkte.push({ x: 0.3, y: 1.6, z: 0.4, art: 'stern' });
      break;
    case 'schatz':
      h(new T.Mesh(KW.rundKiste(1.2, 1.0, 0.75, 0.12, 0.05), mat(0x8a8aa0, { map: this.W.tex.stein })), 0, 0, -0.05);
      h(new T.Mesh(new T.SphereGeometry(0.5, 20, 10, 0, PI * 2, 0, PI / 2), gold), 0, 0.75, -0.05);
      h(new T.Mesh(new T.CircleGeometry(0.24, 18, 0, PI), mat(0x5a4a3a, { metalness: 0.4 })), 0, 0.1, 0.456).castShadow = false;
      for (var m2 = 0; m2 < 3 + Math.min(6, lv); m2++) { h(new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.035, 14), gold), 0.45 + (m2 % 3) * 0.05 - 0.05, 0.03 + Math.floor(m2 / 3) * 0.04 + 0.02, 0.62 + (m2 % 2) * 0.06); }
      G.punkte.push({ x: 0, y: 1.1, z: 0, art: 'glitzer' });
      break;
    case 'brunnen':
      h(new T.Mesh(new T.CylinderGeometry(0.55, 0.6, 0.4, 20), stein), 0, 0.2, 0);
      h(new T.Mesh(new T.CircleGeometry(0.46, 20), mat(0x4ac8ff, { roughness: 0.05, emissive: 0x2a8aff, emissiveIntensity: 0.4 })), 0, 0.38, 0).rotation.x = -PI / 2;
      [-0.5, 0.5].forEach(function (x) { h(new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.9, 6), holz), x, 0.75, 0); });
      h(new T.Mesh(giebel(1.25, 0.6, 0.35), dachF || mat(0x6a5ab8)), 0, 1.15, 0);
      G.punkte.push({ x: 0, y: 0.45, z: 0, art: 'wasser' });
      break;
  }
  if (st >= 2) {
    var mast = h(new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 0.8, 6), dunkel), 0.62, 0.4, -0.5);
    var fahne = new T.Mesh(new T.PlaneGeometry(0.34, 0.22, 6, 1), mat(st >= 3 ? 0xffcf40 : 0xff4a6a, { side: T.DoubleSide, roughness: 0.7 }));
    fahne.position.set(0.79, 0.69, -0.5); haus.add(fahne); G.fahne = fahne;
  } else G.fahne = null;
  if (st >= 4) G.punkte.push({ x: 0, y: 1.0, z: 0, art: 'aura' });
};
Dorf.prototype.aktualisiere = function (S, feiern) {
  for (var id in this.gebaeude) {
    var l = K.lv(S, id), G = this.gebaeude[id];
    if (l !== G.lv) { var war = G.lv; this.baue(id, l); if (war >= 0 && feiern) this.feiere(id); }
  }
};
Dorf.prototype.feiere = function (id) {
  var G = this.gebaeude[id]; G.pop = 1;
  var p = G.grp.position;
  for (var i = 0; i < 40; i++) { var a = Math.random() * PI * 2, v = 1 + Math.random() * 2.5; this.gl.neu(p.x, 0.6, p.z, Math.cos(a) * v, 2 + Math.random() * 3, Math.sin(a) * v, [0xffd04a, 0xff6a8a, 0x6ad8ff, 0x8aff6a][i % 4], 0.22, 1.2, 6, 1); }
  for (i = 0; i < 16; i++) { var b = i / 16 * PI * 2; this.gl.neu(p.x + Math.cos(b) * 0.8, 0.35, p.z + Math.sin(b) * 0.8, Math.cos(b) * 1.2, 0.3, Math.sin(b) * 1.2, 0xe8d8b8, 0.45, 0.8, 0, 2, 1); }
};

Dorf.prototype.groesse = function (w, h, untenPx, obenPx) {
  this.w = w; this.h = h; this.unten = untenPx || 0; this.oben = obenPx || 0;
  var cam = this.cam; cam.aspect = w / h; cam.fov = cam.aspect < 0.8 ? 38 : 32; cam.updateProjectionMatrix();
  this.gl.mat.uniforms.uPx.value = (h * this.W.dpr) / (2 * Math.tan(cam.fov * PI / 360));
  var oben = 1 - 2 * Math.min(0.4, this.oben / h), unten = -1 + 2 * Math.min(0.62, this.unten / h);
  var tilt = 42 * PI / 180, ziel = new T.Vector3(0, 0, 0.3), d = 18, v = new T.Vector3(), pts = [];
  for (var i = 0; i < 16; i++) { var a = i / 16 * PI * 2; pts.push([Math.cos(a) * 7.3, 0, Math.sin(a) * 7.3]); }
  pts.push([0, 2.6, -1], [-4, 2.4, -2], [4, 2.4, -2]);
  for (var it = 0; it < 30; it++) {
    cam.position.set(ziel.x, ziel.y + Math.sin(tilt) * d, ziel.z + Math.cos(tilt) * d); cam.lookAt(ziel); cam.updateMatrixWorld();
    var mx = 0, y0 = 9, y1 = -9;
    pts.forEach(function (p) { v.set(p[0], p[1], p[2]).project(cam); mx = Math.max(mx, Math.abs(v.x)); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); });
    var f = Math.max(mx / 0.93, (y1 - y0) / (oben - unten));
    d *= 1 + (f - 1) * 0.8;
    ziel.z -= ((y1 + y0) / 2 - (oben + unten) / 2) * d * 0.2;
  }
  this.basis = { d: d, ziel: ziel.clone(), tilt: tilt };
};
Dorf.prototype.tippe = function (cx, cy, rect) {
  var v = new T.Vector2(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
  this.ray.setFromCamera(v, this.cam);
  var hit = this.ray.intersectObjects(this.huellen, false);
  return hit.length ? hit[0].object.userData.id : null;
};
Dorf.prototype.aufSchirm = function (p) { var v = p.clone().project(this.cam); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h, v.z]; };

Dorf.prototype.bild = function (dt, S) {
  var W = this.W, self = this, uhr = (this.uhr += dt), i;
  if (!this.basis) return;
  /* Kamera schwebt sanft hin und her */
  var b = this.basis, sw = Math.sin(uhr * 0.18) * 0.07;
  this.cam.position.set(b.ziel.x + Math.sin(sw) * Math.cos(b.tilt) * b.d, b.ziel.y + Math.sin(b.tilt) * b.d, b.ziel.z + Math.cos(sw) * Math.cos(b.tilt) * b.d);
  this.cam.lookAt(b.ziel);
  this.wolken.forEach(function (w, k) { w.position.x += dt * (0.2 + k * 0.05); if (w.position.x > 20) w.position.x = -20; });
  this.mineGlut.material.opacity = 0.3 + Math.sin(uhr * 2.4) * 0.12;
  this.lore.position.z = 1.75 + Math.sin(uhr * 0.7) * 0.1;
  var extra = [], wahl = this.wahl;
  for (var id in this.gebaeude) {
    var G = this.gebaeude[id];
    G.pop = Math.max(0, G.pop - dt * 1.6);
    var sp = 1 + Math.sin(G.pop * PI) * 0.25 * G.pop, aus = wahl === id ? 1.06 + Math.sin(uhr * 5) * 0.02 : 1;
    G.inhalt.scale.set(sp * aus, (1 + (G.pop > 0 ? Math.sin(G.pop * PI * 2) * 0.1 : 0)) * aus, sp * aus);
    if (G.fahne) { var p = G.fahne.geometry.attributes.position; for (i = 0; i < p.count; i++) { var x = p.getX(i) + 0.17; p.setZ(i, Math.sin(uhr * 6 + x * 12) * 0.05 * x * 3); } p.needsUpdate = true; }
    var wp = new T.Vector3();
    G.punkte.forEach(function (q) {
      wp.set(q.x, q.y, q.z); G.inhalt.localToWorld(wp);
      if (q.art === 'rauch' && Math.random() < dt * 5) self.gl.neu(wp.x, wp.y, wp.z, 0.15, 0.5, 0, 0xd8d0e0, 0.3, 2.2, -0.05, 0.3, 1);
      else if (q.art === 'funken' && Math.random() < dt * 8) self.gl.neu(wp.x, wp.y, wp.z, (Math.random() - 0.5) * 1.5, 1.5, (Math.random() - 0.5) * 1.5, 0xffa040, 0.1, 0.5, 5, 0);
      else if (q.art === 'wasser' && Math.random() < dt * 14) self.gl.neu(wp.x + (Math.random() - 0.5) * 0.1, wp.y, wp.z + (Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.6, 1.4 + Math.random() * 0.5, (Math.random() - 0.5) * 0.6, 0x9ae0ff, 0.1, 0.7, 4, 0);
      else if (q.art === 'glitzer' && Math.random() < dt * 4) self.gl.neu(wp.x + (Math.random() - 0.5) * 0.9, wp.y - Math.random() * 0.5, wp.z + (Math.random() - 0.5) * 0.9, 0, 0, 0, 0xffe08a, 0.2, 0.5, 0, 0);
      else if (q.art === 'stern') extra.push([wp.x, wp.y + Math.sin(uhr * 3) * 0.1, wp.z, 0.6, 0.8, 1, 0.35]);
      else if (q.art === 'aura') extra.push([wp.x, wp.y, wp.z, 0.4, 0.3, 0.05, 1.6 + Math.sin(uhr * 2) * 0.2]);
    });
  }
  this.gl.schritt(dt); this.gl.schreiben(extra);
  W.r.render(this.szene, this.cam);
  /* Schilder über den Gebäuden */
  var x = W.oc, d = W.dpr; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W.ov.width, W.ov.height); x.setTransform(d, 0, 0, d, 0, 0);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  var best = K.besterKauf(S), fs = Math.max(10.5, Math.min(15, this.w / 34));
  K.DORF.forEach(function (def) {
    var G = self.gebaeude[def.id], l = K.lv(S, def.id), p = new T.Vector3(0, 2.25, 0);
    if (def.id === 'wachturm') p.y = 3.0;
    G.inhalt.localToWorld(p);
    var q = self.aufSchirm(p); if (q[2] > 1) return;
    var kurz = { schatz: 'Tesoro', brunnen: 'Pozo', werkstatt: 'Taller' }[def.id] || def.n;
    var txt = def.sym + ' ' + kurz + (l ? ' ' + l : ''), kann = l < def.max && S.muenzen >= K.kosten(def, l);
    x.font = fs + 'px ' + SCHRIFT;
    var w = x.measureText(txt).width + 16, hh = fs + 10;
    x.fillStyle = self.wahl === def.id ? 'rgba(255,214,90,.95)' : 'rgba(30,20,50,.72)';
    rund(x, q[0] - w / 2, q[1] - hh / 2, w, hh, hh / 2); x.fill();
    x.fillStyle = self.wahl === def.id ? '#3a2400' : '#fff'; x.fillText(txt, q[0], q[1] + 1);
    if (kann) {
      var by = q[1] - hh / 2 - 9 + Math.sin(uhr * 4 + PLATZ[def.id]) * 2.5;
      x.fillStyle = def.id === best ? '#ffcf40' : '#4ad66a';
      x.beginPath(); x.arc(q[0] + w / 2 - 2, by, 10, 0, PI * 2); x.fill();
      x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2; x.stroke();
      x.fillStyle = '#fff'; x.font = '13px ' + SCHRIFT; x.fillText(def.id === best ? '💡' : '⬆', q[0] + w / 2 - 2, by + 1);
    }
  });
  var mp = new T.Vector3(0, 2.3, -0.4), mq = this.aufSchirm(mp);
  x.font = (fs * 1.05) + 'px ' + SCHRIFT;
  var mt = '⛏️ A la mina', mw = x.measureText(mt).width + 20, mh = fs + 14;
  x.fillStyle = 'rgba(30,20,50,.78)'; rund(x, mq[0] - mw / 2, mq[1] - mh / 2 + Math.sin(uhr * 2) * 2, mw, mh, mh / 2); x.fill();
  x.fillStyle = '#ffe08a'; x.fillText(mt, mq[0], mq[1] + 1 + Math.sin(uhr * 2) * 2);
};
function rund(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }

window.KugelDorf = Dorf;
})();
/* 🔮 Kugel-Sturm – Teil 5: das Spiel (Bedienung, Ablauf, Fenster, Dorf-Liste, Startbildschirm)
   Aufruf: KugelSturm.start(container, { heim, onNext }) → { destroy, zumStart, back, _test } */
(function () {
'use strict';
var K, KW, PI = Math.PI, KEY = '';

function fmt(n) {
  n = Math.floor(n || 0);
  if (n < 100000) return n.toLocaleString('es-ES');
  if (n < 1e6) return (Math.round(n / 100) / 10).toLocaleString('es-ES') + ' mil';
  if (n < 1e9) return (Math.round(n / 1e5) / 10).toLocaleString('es-ES') + ' M';
  if (n < 1e12) return (Math.round(n / 1e8) / 10).toLocaleString('es-ES') + ' mil M';
  return (Math.round(n / 1e11) / 10).toLocaleString('es-ES') + ' bill.';
}
function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function hexCss(n) { return '#' + ('000000' + n.toString(16)).slice(-6); }

var CSS = '' +
'.ks{position:absolute;inset:0;overflow:hidden;background:#0d0818;color:#fff;font-family:"SpielSchrift",ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}' +
'.ks *{box-sizing:border-box}' +
':where(.ks) button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
'.ks-buehne{position:absolute;inset:0;touch-action:none}' +
'.ks-3d,.ks-2d{position:absolute;inset:0;width:100%;height:100%;display:block}' +
'.ks-2d{pointer-events:none}' +
'.ks.ks-dorfquer .ks-buehne{right:var(--ks-blatt,360px)}' +
/* Leisten oben und unten */
'.ks-oben{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top,0px)) 10px 8px;background:linear-gradient(rgba(12,6,24,.78),rgba(12,6,24,0));pointer-events:none}' +
'.ks-oben>*{pointer-events:auto}' +
'.ks-kn{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 13px;border:0;border-radius:14px;background:linear-gradient(#5a3aa8,#3a2276);box-shadow:inset 0 2px 0 rgba(255,255,255,.25),0 3px 0 #1c0f3e,0 4px 10px rgba(0,0,0,.35);font-size:15px;white-space:nowrap}' +
'.ks-kn:active{transform:translateY(2px);box-shadow:inset 0 2px 0 rgba(255,255,255,.2),0 1px 0 #1c0f3e}' +
'.ks-kn i{font-style:normal;font-size:18px}' +
'.ks-info{flex:1;min-width:0;text-align:center;text-shadow:0 2px 0 rgba(0,0,0,.45)}' +
'.ks-schacht{font-size:13px;opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
'.ks-welle{font-size:19px;line-height:1.1;white-space:nowrap}' +
'.ks-balken{position:relative;height:9px;margin:4px auto 0;max-width:210px;border-radius:6px;background:rgba(255,255,255,.16);box-shadow:inset 0 1px 2px rgba(0,0,0,.5)}' +
'.ks-balken>i{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:linear-gradient(90deg,#6af0ff,#b07aff);transition:width .4s}' +
'.ks-balken>b{position:absolute;top:50%;width:16px;height:16px;margin:-8px 0 0 -8px;font-size:12px;line-height:16px;text-align:center;filter:drop-shadow(0 1px 1px #000)}' +
'.ks-werte{display:flex;flex-direction:column;align-items:flex-end;gap:3px;font-size:15px;text-shadow:0 2px 0 rgba(0,0,0,.5)}' +
'.ks-werte span{display:inline-flex;align-items:center;gap:4px;padding:2px 9px;border-radius:11px;background:rgba(20,10,40,.6);white-space:nowrap}' +
'.ks-herz.ks-wackel{animation:ksWack .5s}' +
'@keyframes ksWack{20%{transform:translateX(-5px) scale(1.15)}40%{transform:translateX(5px)}60%{transform:translateX(-3px)}80%{transform:translateX(2px)}}' +
'.ks-unten{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:flex-end;gap:8px;padding:8px 10px calc(10px + env(safe-area-inset-bottom,0px));background:linear-gradient(rgba(12,6,24,0),rgba(12,6,24,.8));pointer-events:none}' +
'.ks-unten>*{pointer-events:auto}' +
'.ks-slots{display:flex;gap:6px;flex:1;min-width:0}' +
'.ks-slot{position:relative;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-size:21px;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.75),var(--f) 40%,rgba(0,0,0,.35) 100%);box-shadow:0 0 14px var(--f),inset 0 -3px 6px rgba(0,0,0,.35)}' +
'.ks-slot small{position:absolute;bottom:-7px;left:50%;transform:translateX(-50%);font-size:10px;letter-spacing:-1px;color:#ffe27a;text-shadow:0 1px 0 #000,0 0 3px #000;white-space:nowrap}' +
'.ks-slot.ks-neu{animation:ksPlopp .6s cubic-bezier(.2,1.6,.4,1)}' +
'@keyframes ksPlopp{from{transform:scale(.2)}}' +
'.ks-knr{display:flex;flex-direction:column;gap:6px}' +
'.ks-kn.ks-an{background:linear-gradient(#ffb84a,#e0701a);box-shadow:inset 0 2px 0 rgba(255,255,255,.35),0 3px 0 #7a3a08}' +
'.ks-kn.ks-leucht{animation:ksLeucht 1s infinite alternate}' +
'@keyframes ksLeucht{to{box-shadow:inset 0 2px 0 rgba(255,255,255,.25),0 3px 0 #1c0f3e,0 0 18px #ffd04a}}' +
/* Hinweis zum Zielen */
'.ks-tipp{position:absolute;left:50%;bottom:42%;transform:translateX(-50%);padding:10px 16px;border-radius:16px;background:rgba(20,10,40,.78);font-size:16px;text-align:center;pointer-events:none;white-space:nowrap;animation:ksSchweb 1.6s ease-in-out infinite alternate}' +
'.ks-tipp i{display:block;font-style:normal;font-size:30px;animation:ksHand 1.6s ease-in-out infinite}' +
'@keyframes ksSchweb{to{transform:translateX(-50%) translateY(-6px)}}' +
'@keyframes ksHand{0%,100%{transform:translateX(-26px)}50%{transform:translateX(26px)}}' +
/* große Meldungen */
'.ks-banner{position:absolute;left:0;right:0;top:34%;text-align:center;pointer-events:none}' +
'.ks-banner div{display:inline-block;max-width:92%;padding:12px 22px;border-radius:20px;background:linear-gradient(#ffd25a,#ff9a2a);color:#4a1e00;font-size:24px;box-shadow:0 6px 0 #a8500a,0 10px 30px rgba(0,0,0,.5);animation:ksBanner 1.9s cubic-bezier(.2,1.4,.4,1) both}' +
'.ks-banner div.ks-rot{background:linear-gradient(#ff6a6a,#c8202a);color:#fff;box-shadow:0 6px 0 #6a0a12,0 0 40px rgba(255,60,60,.6);font-size:27px}' +
'.ks-banner div.ks-gruen{background:linear-gradient(#8aff9a,#2ab85a);color:#043a14;box-shadow:0 6px 0 #0a5a26}' +
'.ks-banner small{display:block;font-size:15px;opacity:.85}' +
'@keyframes ksBanner{0%{transform:scale(.3);opacity:0}12%{transform:scale(1);opacity:1}80%{transform:scale(1);opacity:1}100%{transform:scale(.9) translateY(-20px);opacity:0}}' +
'.ks-blitz{position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 120px 30px rgba(255,30,40,.75);opacity:0;transition:opacity .5s}' +
'.ks-blitz.ks-zeig{opacity:1;transition:none}' +
/* Fenster (Truhe, Ende, Pause, Labor, Hilfe, Einstellen) */
'.ks-ov{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(8,4,20,.62);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);z-index:20;animation:ksAuf .25s}' +
'@keyframes ksAuf{from{opacity:0}}' +
'.ks-box{position:relative;width:100%;max-width:470px;max-height:100%;overflow-y:auto;padding:18px 16px 16px;border-radius:24px;background:linear-gradient(#3e2780,#221248);box-shadow:inset 0 2px 0 rgba(255,255,255,.2),0 0 0 3px rgba(255,210,120,.35),0 20px 50px rgba(0,0,0,.6);text-align:center;animation:ksBox .4s cubic-bezier(.2,1.5,.4,1)}' +
'@keyframes ksBox{from{transform:scale(.7)}}' +
'.ks-box h2{margin:0 0 4px;font-size:27px;font-weight:400;color:#ffe27a;text-shadow:0 3px 0 #6a3a08}' +
'.ks-box p{margin:6px 0;font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:15px;line-height:1.4;color:#e8defa}' +
'.ks-gross{font-size:64px;line-height:1.1;filter:drop-shadow(0 6px 10px rgba(0,0,0,.45));animation:ksHuepf 1.2s ease-in-out infinite alternate}' +
'@keyframes ksHuepf{to{transform:translateY(-6px) rotate(-4deg)}}' +
'.ks-karten{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin-top:12px}' +
'.ks-karte{display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 6px 10px;border:0;border-radius:18px;background:linear-gradient(#fff8e8,#ffe2b0);color:#4a2a08;box-shadow:0 5px 0 #b07a2a,0 8px 16px rgba(0,0,0,.35);animation:ksKarte .5s cubic-bezier(.2,1.5,.4,1) both}' +
'.ks-karte:nth-child(2){animation-delay:.08s}.ks-karte:nth-child(3){animation-delay:.16s}' +
'@keyframes ksKarte{from{transform:translateY(40px) rotateY(80deg);opacity:0}}' +
'.ks-karte:active{transform:translateY(3px);box-shadow:0 2px 0 #b07a2a}' +
'.ks-karte .ks-ksym{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;font-size:28px;background:radial-gradient(circle at 35% 30%,#fff,var(--f,#ffd04a) 45%,rgba(0,0,0,.25));box-shadow:0 0 16px var(--f,#ffd04a)}' +
'.ks-karte b{font-size:16px;font-weight:400;line-height:1.1}' +
'.ks-karte em{font-style:normal;font-size:12px;color:#a8601a}' +
'.ks-karte small{font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:12px;line-height:1.25;color:#6a4a2a}' +
'.ks-karte.ks-fusion{background:linear-gradient(#f4e2ff,#d6a8ff);box-shadow:0 5px 0 #7a3ab8,0 0 26px rgba(200,120,255,.8)}' +
'.ks-karte.ks-fusion em{color:#7a2ab8}' +
'.ks-reihe{display:flex;gap:9px;justify-content:center;flex-wrap:wrap;margin-top:14px}' +
'.ks-gk{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:54px;padding:0 20px;border:0;border-radius:17px;font-size:19px;background:linear-gradient(#9bf06a,#3fae2c);color:#0e3a06;box-shadow:inset 0 2px 0 rgba(255,255,255,.45),0 5px 0 #257218,0 8px 16px rgba(0,0,0,.3)}' +
'.ks-gk:active{transform:translateY(3px);box-shadow:0 2px 0 #257218}' +
'.ks-gk.ks-blau{background:linear-gradient(#7ad0ff,#2a7ae0);color:#fff;box-shadow:inset 0 2px 0 rgba(255,255,255,.4),0 5px 0 #154a9a,0 8px 16px rgba(0,0,0,.3)}' +
'.ks-gk.ks-grau{background:linear-gradient(#8a7aa8,#5a4a78);color:#fff;box-shadow:inset 0 2px 0 rgba(255,255,255,.3),0 5px 0 #2a1e48}' +
'.ks-beute{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin:10px 0 2px}' +
'.ks-beute span{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:14px;background:rgba(255,255,255,.12);font-size:21px}' +
'.ks-liste2{display:flex;flex-direction:column;gap:8px;margin-top:10px;text-align:left}' +
'.ks-z2{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:15px;background:rgba(255,255,255,.09)}' +
'.ks-z2>i{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:23px;background:radial-gradient(circle at 35% 30%,#fff,var(--f,#8a6aff) 45%,rgba(0,0,0,.3));box-shadow:0 0 12px var(--f,#8a6aff)}' +
'.ks-z2>span{flex:1;min-width:0}' +
'.ks-z2 b{display:block;font-weight:400;font-size:16px}' +
'.ks-z2 small{display:block;font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:13px;line-height:1.3;color:#d8ccf2}' +
'.ks-z2 button{flex:none;min-height:44px;min-width:86px;padding:0 12px;border:0;border-radius:13px;font-size:15px;background:linear-gradient(#ffd25a,#f0a01a);color:#4a2600;box-shadow:0 3px 0 #9a5a08}' +
'.ks-z2 button:disabled{background:rgba(255,255,255,.14);color:rgba(255,255,255,.55);box-shadow:none}' +
'.ks-schalter{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.09);margin-top:8px;font-size:17px}' +
'.ks-schalter button{min-width:92px;min-height:42px;border:0;border-radius:12px;font-size:15px;background:rgba(255,255,255,.15)}' +
'.ks-schalter button.ks-an{background:linear-gradient(#9bf06a,#3fae2c);color:#0e3a06}' +
'.ks-zu{position:absolute;right:8px;top:8px;min-height:40px;padding:0 12px;border:0;border-radius:12px;background:rgba(255,255,255,.14);font-size:14px}' +
/* Dorf */
'.ks-dorf{position:absolute;inset:0;pointer-events:none;display:none}' +
'.ks.ks-imdorf .ks-dorf{display:block}' +
'.ks.ks-imdorf .ks-oben,.ks.ks-imdorf .ks-unten,.ks.ks-imdorf .ks-tipp,.ks.ks-demo .ks-oben,.ks.ks-demo .ks-unten,.ks.ks-demo .ks-tipp{display:none}' +
'.ks-doben{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top,0px)) 10px 8px;pointer-events:auto}' +
'.ks.ks-dorfquer .ks-doben{right:var(--ks-blatt,360px)}' +
'.ks-dtitel{flex:1;min-width:0;font-size:22px;color:#fff;text-shadow:0 2px 0 rgba(30,60,120,.6),0 0 10px rgba(0,40,100,.4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
'@media (max-width:430px){.ks-dtitel{visibility:hidden}}' +   /* schmales Handy: lieber keine abgeschnittene Überschrift */
'.ks-pillen{display:flex;gap:6px}' +
'.ks-pillen span{display:inline-flex;align-items:center;gap:4px;padding:5px 11px;border-radius:13px;background:rgba(20,10,50,.66);font-size:16px;white-space:nowrap}' +
'.ks-blatt{position:absolute;left:0;right:0;bottom:0;max-height:54%;display:flex;flex-direction:column;padding:12px 12px calc(10px + env(safe-area-inset-bottom,0px));border-radius:24px 24px 0 0;background:linear-gradient(rgba(46,28,96,.96),rgba(26,14,56,.98));box-shadow:0 -6px 24px rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.18);pointer-events:auto}' +
'.ks.ks-dorfquer .ks-blatt{left:auto;top:0;width:var(--ks-blatt,360px);max-height:none;border-radius:0;padding-top:calc(12px + env(safe-area-inset-top,0px))}' +
'.ks-losr{display:flex;gap:8px;align-items:stretch}' +
'.ks-pfeil{flex:none;width:48px;border:0;border-radius:15px;background:rgba(255,255,255,.14);font-size:20px}' +
'.ks-pfeil:disabled{opacity:.3}' +
'.ks-los{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:62px;border:0;border-radius:18px;background:linear-gradient(#9bf06a,#3fae2c);color:#0e3a06;box-shadow:inset 0 2px 0 rgba(255,255,255,.45),0 5px 0 #257218}' +
'.ks-los:active{transform:translateY(3px);box-shadow:0 2px 0 #257218}' +
'.ks-los b{font-weight:400;font-size:23px;line-height:1.1}' +
'.ks-los small{font-size:13px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}' +
'.ks-dliste{flex:1;min-height:0;overflow-y:auto;margin-top:4px;display:flex;flex-direction:column;gap:7px;padding:10px 0 4px}' +
'.ks-dz{position:relative;display:flex;align-items:center;gap:10px;padding:8px 9px;border-radius:15px;background:rgba(255,255,255,.08);transition:background .2s}' +
'.ks-dz.ks-wahl{background:rgba(255,214,90,.22);box-shadow:inset 0 0 0 2px #ffd25a}' +
'.ks-dz>i{flex:none;width:42px;height:42px;border-radius:12px;display:grid;place-items:center;font-style:normal;font-size:23px;background:rgba(255,255,255,.12)}' +
'.ks-dz>span{flex:1;min-width:0}' +
'.ks-dz b{display:block;font-weight:400;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
'.ks-dz b em{font-style:normal;font-size:13px;color:#ffd25a}' +
'.ks-dz small{display:block;font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:12.5px;line-height:1.25;color:#cfc2ee}' +
'.ks-dz button{flex:none;min-height:46px;min-width:92px;padding:0 10px;border:0;border-radius:13px;font-size:15px;background:linear-gradient(#ffd25a,#f0a01a);color:#4a2600;box-shadow:0 3px 0 #9a5a08;white-space:nowrap}' +
'.ks-dz button:active{transform:translateY(2px);box-shadow:0 1px 0 #9a5a08}' +
'.ks-dz button:disabled{background:rgba(255,255,255,.12);color:rgba(255,255,255,.5);box-shadow:none}' +
'.ks-dz.ks-best::before{content:"💡 Mejor compra";position:absolute;right:8px;top:-8px;padding:1px 8px;border-radius:9px;background:#ffd25a;color:#4a2600;font-size:11px;box-shadow:0 2px 0 #9a5a08}' +
'.ks-labor{margin-top:8px;min-height:48px;border:0;border-radius:15px;background:linear-gradient(#c08aff,#7a3ad6);font-size:17px;box-shadow:inset 0 2px 0 rgba(255,255,255,.3),0 4px 0 #3e1a7a}' +
'.ks-labor small{font-size:13px;opacity:.85}' +
'.ks-punkt{display:inline-block;width:10px;height:10px;border-radius:50%;background:#ff4a5a;box-shadow:0 0 0 2px #fff;vertical-align:middle;margin-left:4px}' +
'.ks-toast{position:absolute;left:0;right:0;width:fit-content;margin:0 auto;top:calc(70px + env(safe-area-inset-top,0px));z-index:40;padding:10px 16px;border-radius:16px;background:linear-gradient(#ffe27a,#ffb83a);color:#4a2600;font-size:16px;box-shadow:0 5px 0 #9a5a08,0 10px 24px rgba(0,0,0,.4);text-align:center;max-width:92%;animation:ksBanner 4s both;pointer-events:none}' +
/* Querformat (PC): Anzeigen an die Seiten, damit das Spielfeld die ganze Höhe bekommt */
'.ks.ks-spielquer .ks-oben{right:auto;width:clamp(170px,19vw,250px);flex-direction:column;align-items:flex-start;gap:12px;background:none;padding-left:14px}' +
'.ks.ks-spielquer .ks-info{flex:none;width:100%;text-align:left}' +
'.ks.ks-spielquer .ks-schacht{white-space:normal}' +
'.ks.ks-spielquer .ks-balken{margin-left:0}' +
'.ks.ks-spielquer .ks-werte{align-items:flex-start}' +
'.ks.ks-spielquer .ks-unten{background:none;padding-left:14px;padding-right:14px}' +
'.ks.ks-spielquer .ks-slots{flex:none;flex-direction:column-reverse;gap:12px}' +
'.ks.ks-spielquer .ks-knr{margin-left:auto}' +
'.ks.ks-spielquer .ks-banner{top:28%}' +
'.ks-rw{color:#b8ff9a}' +
/* Truhe mit 4 Karten, Neu mischen, Sterne */
'.ks-karten.ks-k4{grid-template-columns:repeat(2,1fr)}' +
'@media (min-width:700px){.ks-karten.ks-k4{grid-template-columns:repeat(4,1fr)}.ks-box.ks-breit{max-width:640px}}' +
'.ks-karte.ks-spass{background:linear-gradient(#e8f6ff,#b8e0ff);box-shadow:0 5px 0 #3a7ac0,0 8px 16px rgba(0,0,0,.35)}' +
'.ks-karte.ks-spass em{color:#1a5aa8}' +
'.ks-sterne{display:flex;justify-content:center;gap:6px;margin:8px 0 2px}' +
'.ks-stern{display:flex;flex-direction:column;align-items:center;gap:2px;flex:1 1 0;min-width:0;max-width:104px;padding:6px 4px;border-radius:14px;background:rgba(255,255,255,.08);font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:12px;line-height:1.2;color:#d8ccf2}' +
'.ks-stern b{font-size:30px;line-height:1;font-weight:400;filter:grayscale(1) brightness(.6)}' +
'.ks-stern.ks-an b{filter:drop-shadow(0 0 8px #ffd04a)}' +
'.ks-stern.ks-frisch{background:rgba(255,214,90,.22);box-shadow:inset 0 0 0 2px #ffd25a;animation:ksPlopp .7s cubic-bezier(.2,1.6,.4,1) both}' +
'.ks-tipp2{margin-top:8px;padding:9px 12px;border-radius:14px;background:rgba(150,255,120,.12);font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:14px;color:#d8ffcc}' +
'.ks-z2.ks-zu2{opacity:.55}' +
'.ks-z2 .ks-lv{font-style:normal;color:#ffd25a}' +
/* Schacht-Übersicht */
'.ks-box.ks-weit{max-width:760px}.ks-box.ks-weit .ks-zu{position:sticky;float:right;top:-8px;right:auto;z-index:3;margin:-6px -4px 0 8px;background:#5a3fa8;box-shadow:0 3px 8px rgba(0,0,0,.4)}' +
'.ks-skg{clear:both;display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:10px;margin-top:12px}' +
'@media (min-width:700px){.ks-skg{grid-template-columns:repeat(auto-fill,minmax(138px,1fr))}}' +
'.ks-sk{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0;padding:5px 5px 8px;border:0;border-radius:18px;background:linear-gradient(#fff8e8,#ffe2b0);color:#4a2a08;box-shadow:0 4px 0 #b07a2a,0 8px 14px rgba(0,0,0,.35)}' +
'.ks-sk:active{transform:translateY(3px);box-shadow:0 1px 0 #b07a2a}' +
'.ks-skb{position:relative;display:block;width:100%;aspect-ratio:100/62;border-radius:14px;overflow:hidden;box-shadow:inset 0 0 0 2px rgba(0,0,0,.15)}' +
'.ks-skb svg{display:block;width:100%;height:100%}.ks-skb .ks-grau2{filter:grayscale(.85) brightness(.62)}' +
'.ks-skb i{position:absolute;left:5px;top:5px;min-width:26px;padding:2px 6px;border-radius:10px;background:rgba(28,15,62,.82);color:#fff;font-style:normal;font-size:14px;line-height:1.3;text-align:center}' +
'.ks-skb em{position:absolute;inset:0;display:grid;place-items:center;font-style:normal;font-size:26px;filter:drop-shadow(0 2px 4px rgba(0,0,0,.6))}' +
'.ks-sk b{max-width:100%;margin-top:3px;font-size:15px;font-weight:400;line-height:1.1;overflow-wrap:anywhere}' +
'.ks-sk small{font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:12px;font-weight:700;line-height:1.2;color:#7a5220}' +
'.ks-sks{margin-top:auto;padding-top:2px;font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:12.5px;font-weight:800;line-height:1.25;color:#8a4a08}' +
'.ks-sks u{text-decoration:none;filter:grayscale(1);opacity:.35}' +
'.ks-skhier{background:linear-gradient(#f2ffd8,#b8f08a);box-shadow:0 4px 0 #3f8a2a,0 0 0 3px #ffd25a,0 8px 16px rgba(0,0,0,.35)}' +
'.ks-skzu{background:linear-gradient(#8f82ac,#6a5c8a);color:#f2ecff;box-shadow:0 4px 0 #3a2e5a}.ks-skzu small,.ks-skzu .ks-sks{color:#ddd2f2}' +
/* unterste Reihe im Dorf: Labor + Schächte */
'.ks-dunten{flex:none;display:flex;gap:8px;margin-top:8px}.ks-dunten .ks-labor{flex:1 1 0;min-width:0;margin-top:0;padding:0 8px}' +
'.ks-dunten .ks-alle{background:linear-gradient(#ffb35a,#e0762a);box-shadow:inset 0 2px 0 rgba(255,255,255,.35),0 4px 0 #8a3e0e}' +
/* Spielstand zurücksetzen */
'.ks-stand button{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:8px 14px;border:0;border-radius:14px;background:rgba(255,255,255,.12);box-shadow:inset 0 1px 0 rgba(255,255,255,.16);text-align:left;font-size:17px;line-height:1.2}' +
'.ks-stand i{flex:none;width:26px;font-style:normal;font-size:23px;text-align:center}' +
'.ks-stand small{display:block;margin-top:2px;font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:13px;color:#d8ccf2}' +
'@media (max-width:370px){.ks-kn{padding:0 9px;font-size:13px;gap:4px}.ks-kn i{font-size:16px}.ks-slot{width:40px;height:40px;font-size:18px}.ks-karte b{font-size:14px}.ks-karte .ks-ksym{width:46px;height:46px;font-size:24px}}';

function cssLaden() { if (document.getElementById('ks-css')) return; var s = document.createElement('style'); s.id = 'ks-css'; s.textContent = CSS; document.head.appendChild(s); }

function start(container, opts) {
  K = window.KugelKern; KW = window.KugelWelt; opts = opts || {};
  KEY = opts.speicher || 'spiele-ecke-kugel';
  cssLaden(); if (window.SpielStartbild) window.SpielStartbild.schriftLaden();
  var wurzel = document.createElement('div'); wurzel.className = 'ks';
  container.appendChild(wurzel);

  /* ===== Spielstand ===== */
  var schatzNeu = 0;
  function laden() {
    var S = null;
    try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    S = K.ergaenze(S);
    var h = Math.min(12, Math.max(0, (Date.now() - (S.zuletzt || Date.now())) / 3600000));
    schatzNeu = Math.floor(K.schatzRate(S) * h);
    if (schatzNeu > 0) S.muenzen += schatzNeu;
    S.zuletzt = Date.now();
    return S;
  }
  var S = laden(), L = null, dead = false;
  function speichern() {
    if (dead) return;   /* Spiel ist zu: nichts mehr speichern – sonst käme ein zurückgesetzter Stand wieder */
    try {
      S.zuletzt = Date.now();
      S.lauf = L && L.phase !== 'aus' ? K.zumSpeicher(L) : null;
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {}
  }
  /* Läufe vom alten, kleineren Feld passen nicht mehr: Beute gutschreiben, frisch anfangen */
  var altLaufWeg = false;
  if (S.lauf && S.lauf.fv !== K.FV) { S.muenzen += S.lauf.mNeu || 0; S.krist += S.lauf.kNeu || 0; S.lauf = null; altLaufWeg = true; }
  if (S.lauf) { try { L = K.ausSpeicher(S.lauf); } catch (e) { L = null; S.lauf = null; } }

  /* ===== Welt, Ton, Dorf ===== */
  var W = new KW.Welt(wurzel), D = null, ton = new window.KugelTon(); ton.an = !!S.ton;
  var modus = 'demo', demoL = null, demoT = 1, zielBahn = null, zielt = false, ev = [];

  wurzel.insertAdjacentHTML('beforeend',
    '<div class="ks-oben"><button type="button" class="ks-kn" data-a="pause" title="Pausa y menú"><i>⏸</i><span>Pausa</span></button>' +
      '<div class="ks-info"><div class="ks-schacht"></div><div class="ks-welle"></div><div class="ks-balken"><i></i></div></div>' +
      '<div class="ks-werte"><span class="ks-herz"></span><span class="ks-geld"></span><span class="ks-rw" hidden title="Viento a favor: tras una derrota, el juego te ayuda en el siguiente intento."></span></div></div>' +
    '<div class="ks-unten"><div class="ks-slots"></div><div class="ks-knr">' +
      '<button type="button" class="ks-kn" data-a="holen" title="Recoger todas las bolas ya"><i>⤵️</i><span>Recoger</span></button>' +
      '<button type="button" class="ks-kn" data-a="tempo" title="Las bolas vuelan el doble de rápido"><i>⏩</i><span>Acelerar</span></button></div></div>' +
    '<div class="ks-tipp" hidden><i>👆</i>Arrastra para apuntar y suelta para disparar</div>' +
    '<div class="ks-blitz"></div><div class="ks-banner"></div>' +
    '<div class="ks-dorf"><div class="ks-doben"><button type="button" class="ks-kn" data-a="start" title="A la pantalla de inicio"><i>🏠</i><span>Inicio</span></button>' +
      '<div class="ks-dtitel">🏘️ Tu aldea</div><div class="ks-pillen"></div></div>' +
      '<div class="ks-blatt"><div class="ks-losr"><button type="button" class="ks-pfeil" data-a="sch-" title="Mina anterior">◀</button>' +
        '<button type="button" class="ks-los" data-a="los"><b>▶ ¡Vamos!</b><small></small></button>' +
        '<button type="button" class="ks-pfeil" data-a="sch+" title="Mina siguiente">▶</button></div>' +
        '<div class="ks-dliste"></div><div class="ks-dunten"><button type="button" class="ks-labor" data-a="labor" title="Inventa bolas nuevas y entrena las tuyas">🧪 Labo <small></small></button>' +
         '<button type="button" class="ks-labor ks-alle" data-a="schaechte" title="Todas las minas: elige la que quieras">⛏️ Minas</button></div></div></div>');
  function q(s) { return wurzel.querySelector(s); }
  var R = { oben: q('.ks-oben'), unten: q('.ks-unten'), schacht: q('.ks-schacht'), welle: q('.ks-welle'), balken: q('.ks-balken'), herz: q('.ks-herz'), geld: q('.ks-geld'), rw: q('.ks-rw'),
    slots: q('.ks-slots'), holen: q('[data-a=holen]'), tempo: q('[data-a=tempo]'), tipp: q('.ks-tipp'), blitz: q('.ks-blitz'), banner: q('.ks-banner'),
    pillen: q('.ks-pillen'), los: q('.ks-los small'), dliste: q('.ks-dliste'), blatt: q('.ks-blatt'), labor: q('[data-a=labor] small'), schM: q('[data-a="sch-"]'), schP: q('[data-a="sch+"]') };

  /* ===== Größe ===== */
  var quer = false;
  function groesse() {
    var b = wurzel.getBoundingClientRect(); if (!b.width) return;
    quer = b.width > b.height * 1.15 && b.width >= 640;
    var blattB = Math.min(380, Math.max(320, b.width * 0.34));
    wurzel.style.setProperty('--ks-blatt', blattB + 'px');
    wurzel.classList.toggle('ks-dorfquer', modus === 'dorf' && quer);
    /* PC / Querformat: Anzeigen an die Seite, Spielfeld bekommt die volle Höhe – nur wenn links genug Platz ist */
    var sq = modus === 'spiel' && b.width >= 760 && b.width > b.height * 1.2;
    wurzel.classList.toggle('ks-spielquer', sq);
    if (sq) { W.raender.oben = 6; W.raender.unten = 6; W.groesse(); if (W.feldRandPx() < 175) { sq = false; wurzel.classList.remove('ks-spielquer'); } }
    if (!sq) { W.raender.oben = R.oben.offsetHeight + 4; W.raender.unten = R.unten.offsetHeight + 6; W.groesse(); }
    if (D) D.groesse(W.w, W.h, modus === 'dorf' && !quer ? R.blatt.offsetHeight + 10 : 0, 74);
  }
  var ro = window.ResizeObserver ? new ResizeObserver(function () { groesse(); }) : null;
  if (ro) ro.observe(wurzel); else window.addEventListener('resize', groesse);

  /* ===== Anzeige ===== */
  var uiKey = '';
  function ui() {
    if (modus === 'dorf') { dorfUi(); return; }
    if (!L) return;
    var sh = K.schacht(L.nr), w = Math.min(L.welle, K.WELLEN);
    R.schacht.textContent = '⛏️ ' + sh.n;
    var bossDa = L.welle >= K.WELLEN && L.bl.some(function (b) { return b.art === 'boss' && !b.tot; });
    R.welle.innerHTML = bossDa ? '👑 <b>¡Jefe!</b>' : 'Oleada <b>' + w + '</b> de ' + K.WELLEN;
    var bal = '<i style="width:' + Math.round((w - 1) / (K.WELLEN - 1) * 100) + '%"></i>';
    bal += '<b style="left:100%">👑</b>';
    if (R.balken.innerHTML !== bal) R.balken.innerHTML = bal;
    R.herz.textContent = L.herz <= 5 ? '❤️'.repeat(L.herz) || '💔' : '❤️ ' + L.herz;
    R.geld.textContent = '🪙 ' + fmt(S.muenzen + L.mNeu) + '  💎 ' + fmt(S.krist + L.kNeu);
    R.rw.hidden = !L.rw; if (L.rw) R.rw.textContent = '🍀 +' + Math.round(L.rw * K.BAL.rw * 100) + ' %';
    var key = L.slots.map(function (s) { return s.t + s.st; }).join(',');
    if (key !== uiKey) {
      var alt = uiKey.split(','); uiKey = key;
      R.slots.innerHTML = L.slots.map(function (s) {
        var t = K.KT[s.t], neu = alt.indexOf(s.t + s.st) < 0;
        return '<div class="ks-slot' + (neu ? ' ks-neu' : '') + '" style="--f:' + hexCss(t.f) + '" title="' + esc(t.n + ' – ' + t.txt) + '">' + t.sym + '<small>' + '★'.repeat(s.st) + '☆'.repeat(3 - s.st) + '</small></div>';
      }).join('');
    }
    var fliegt = L.phase === 'flug';
    R.holen.style.visibility = fliegt && L.flug && L.flug.zeit > 1.2 ? 'visible' : 'hidden';
    R.holen.classList.toggle('ks-leucht', fliegt && L.flug && L.flug.zeit > 7);
    R.tempo.classList.toggle('ks-an', !!S.tempo2);
    R.tempo.querySelector('span').textContent = S.tempo2 ? '2× rápido' : 'Acelerar';
    R.tipp.hidden = !(modus === 'spiel' && L.phase === 'ziel' && !zielt && !S.tipps.ziel && !ovArt);
  }
  var toastEl = null;
  function toast(t) { if (toastEl && toastEl.parentNode) toastEl.parentNode.removeChild(toastEl); toastEl = document.createElement('div'); toastEl.className = 'ks-toast'; toastEl.textContent = t; wurzel.appendChild(toastEl); }
  /* Meldungen nacheinander zeigen (nicht übereinander) */
  var bQ = [], bT = 0;
  function banner(text, klein, art) { bQ.push([text, klein, art]); if (bQ.length > 3) bQ.shift(); if (bT <= 0) bannerNaechst(); }
  function bannerNaechst() {
    var b = bQ.shift(); if (!b) return;
    R.banner.innerHTML = '<div class="' + (b[2] ? 'ks-' + b[2] : '') + '">' + esc(b[0]) + (b[1] ? '<small>' + esc(b[1]) + '</small>' : '') + '</div>';
    bT = 1.7;
  }
  function rotBlitz() { R.blitz.classList.add('ks-zeig'); setTimeout(function () { R.blitz.classList.remove('ks-zeig'); }, 60); }
  function vib(ms) { if (S.vib && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} }

  /* ===== Ereignisse aus dem Spielkern ===== */
  function verarbeite(lauf) {
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i];
      W.ereignis(e, lauf);
      if (modus !== 'spiel') continue;
      switch (e.a) {
        case 'schuss': ton.spiel('schuss'); break;
        case 'tock': ton.spiel('tock', e.t); if (e.t === 'eis' || e.t === 'hagel') ton.spiel('frost'); break;
        case 'wand': ton.spiel('wand'); break;
        case 'bruch':
          ton.spiel(e.art === 'krist' ? 'krist' : e.art === 'gold' ? 'gold' : 'bruch');
          if (e.art === 'boss') { ton.spiel('bossWeg'); vib([40, 40, 80]); if (!e.fin) banner('💥 ' + K.schacht(lauf.nr).boss + ' – ¡derrotado!', '+ 💎 cristales', 'gruen'); }
          break;
        case 'knall': ton.spiel(e.klein ? 'kleinKnall' : 'knall'); if (!e.klein) vib(30); break;
        case 'blitz': ton.spiel('blitz'); break;
        case 'flamme': ton.spiel('flamme'); break;
        case 'ring': ton.spiel('ring'); break;
        case 'ring+': ton.spiel('kugel+'); break;
        case 'muenze': ton.spiel('muenze'); break;
        case 'landen': ton.spiel('landen'); break;
        case 'leer': ton.spiel('leer'); banner('✨ ¡Todo despejado!', '+' + fmt(e.m) + ' 🪙 extra'); break;
        case 'aua': ton.spiel('aua'); vib(120); rotBlitz(); R.herz.classList.remove('ks-wackel'); void R.herz.offsetWidth; R.herz.classList.add('ks-wackel'); break;
        case 'bossKommt': ton.spiel('bossKommt'); vib([60, 60, 60]); banner(e.fin ? '👑 ¡El gran ' + e.name + '!' : '⚠️ Jefe: ' + e.name, (e.fin ? '¡Derrótalo y la mina quedará libre! ' : '') + 'Su truco: ' + e.tat + '.', 'rot'); break;
        case 'bossTat': ton.spiel(e.tat === 'heilen' ? 'ring' : e.tat === 'schild' || e.tat === 'frieren' ? 'frost' : e.tat === 'laden' ? 'blitz' : 'kleinKnall'); vib(40); banner(e.txt, e.name + ' ' + (K.TATEN[e.tat] || '') + '!', 'rot'); break;
        case 'schild': ton.spiel('wand'); if (e.rest === 0) { ton.spiel('bruch'); banner('💠 ¡Escudo roto!', 'Ahora todas las bolas vuelven a dar.', 'gruen'); } break;
        case 'gefressen': ton.spiel('bruch'); break;
        case 'teilt': ton.spiel('kleinKnall'); break;
        case 'geschenk': ton.spiel('ring'); vib(30); banner('🎁 ¡Regalo!', 'Tras esta oleada te espera un cofre extra.', 'gruen'); break;
        case 'verwandelt': ton.spiel('kleinKnall'); break;
        case 'neuStein': var na = K.ART[e.art]; if (na) banner('✨ Novedad: ' + na.sym + ' ' + na.n, na.txt, 'gruen'); break;
        case 'mehrKugeln': break;
      }
    }
    ev.length = 0;
  }

  /* ===== Zielen & Schießen ===== */
  var cv = W.r.domElement, letzterP = null;
  function winkelAus(cx, cy) {
    var p = W.feldPunkt(cx, cy); if (!p) return null;
    if (p.y > K.KY - 25) return null;
    var w = Math.atan2(p.y - K.KY, p.x - K.KX);
    return Math.max(-PI + 0.1, Math.min(-0.1, w));
  }
  function zielSetzen(w) {
    if (w == null) { zielBahn = null; return; }
    L.zielW = w; zielBahn = K.bahn(L, w, 1 + K.lv(S, 'sternwarte'));
  }
  function kannZielen() { return modus === 'spiel' && L && L.phase === 'ziel' && !ovArt && !startBild; }
  cv.addEventListener('pointerdown', function (e) {
    if (modus === 'dorf') { var id = D && D.tippe(e.clientX, e.clientY, cv.getBoundingClientRect()); if (id) dorfTipp(id); return; }
    if (!kannZielen()) return;
    zielt = true; letzterP = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    zielSetzen(winkelAus(e.clientX, e.clientY)); ton.ac();
  });
  cv.addEventListener('pointermove', function (e) {
    if (zielt && e.pointerId === letzterP) { zielSetzen(winkelAus(e.clientX, e.clientY)); return; }
    if (e.pointerType === 'mouse' && kannZielen()) zielSetzen(winkelAus(e.clientX, e.clientY));
  });
  function loslassen(e, abbruch) {
    if (!zielt || e.pointerId !== letzterP) return;
    zielt = false;
    var w = abbruch ? null : winkelAus(e.clientX, e.clientY);
    if (w != null && kannZielen()) feuern(w); else if (e.pointerType !== 'mouse') zielBahn = null;
  }
  cv.addEventListener('pointerup', function (e) { loslassen(e, false); });
  cv.addEventListener('pointercancel', function (e) { loslassen(e, true); });
  cv.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !zielt && kannZielen()) zielBahn = null; });
  function feuern(w) {
    K.feuern(L, w); zielBahn = null;
    if (!S.tipps.ziel) { S.tipps.ziel = 1; }
    ui();
  }

  /* ===== Ablauf einer Welle ===== */
  var pauseAn = false, warteT = 0;
  function welleFertig() {
    L.flug = null;
    var e = K.welleEnde(S, L, ev); verarbeite(L);
    if (e === 'sieg') { laufVorbei(true); return; }
    if (e === 'aus') { laufVorbei(false); return; }
    if (e === 'truhe') { L.phase = 'karte'; warteT = 0.55; }
    else { L.phase = 'ziel'; ton.spiel('welle'); }
    speichern(); ui();
  }
  function neuerLauf(nr) {
    L = K.neuerLauf(S, nr); W.leeren(); W.thema(nr); uiKey = '';
    setzeModus('spiel');
    var sh = K.schacht(nr);
    banner('⛏️ ' + sh.n, L.rw ? '🍀 Viento a favor: +' + Math.round(L.rw * K.BAL.rw * 100) + ' % de daño en este intento.' : sh.bes ? sh.bes.n + ': ' + sh.bes.txt : '15 oleadas y al final te espera ' + sh.boss);
    K.entdecke(S, L, ev); verarbeite(L);
    if (L.startKarten > 0) { L.phase = 'karte'; warteT = 1.0; }
    speichern(); ui();
  }
  function weiterSpielen() {
    W.thema(L.nr); W.leeren(); uiKey = ''; setzeModus('spiel');
    if (L.phase === 'karte') warteT = 0.4;
    ui();
  }

  /* ===== Fenster ===== */
  var ovEl = null, ovArt = null;
  function ov(art, html, zuKnopf) {
    schliesseOv();
    ovArt = art; ovEl = document.createElement('div'); ovEl.className = 'ks-ov';
    ovEl.innerHTML = '<div class="ks-box">' + (zuKnopf ? '<button type="button" class="ks-zu" data-o="zu">✕ Cerrar</button>' : '') + html + '</div>';
    wurzel.appendChild(ovEl); ui();
    return ovEl;
  }
  function schliesseOv() { if (ovEl && ovEl.parentNode) ovEl.parentNode.removeChild(ovEl); ovEl = null; ovArt = null; ovZurueck = null; }
  /* „✕ Zu“: dahin zurück, wo man herkam (Pause, Startbildschirm, Dorf) */
  var ovZurueck = null;
  function ovZu() {
    var zur = ovZurueck; schliesseOv();
    if (zur === 'pause' && modus === 'spiel') { zeigePause(); return; }
    pauseAn = false;
    if (modus === 'demo' && !startBild) zeigeStartbild();
    ui();
  }
  function setzeModus(m) {
    modus = m;
    wurzel.classList.toggle('ks-imdorf', m === 'dorf');
    wurzel.classList.toggle('ks-demo', m === 'demo');
    groesse();
  }

  /* Truhe: drei Karten */
  var kartenJetzt = [];
  function kartenText(k) {
    var t = k.t && K.KT[k.t], st;
    switch (k.art) {
      case 'fusion': return { sym: t.sym, f: t.f, b: t.n + '​', em: K.KT[k.a].sym + ' + ' + K.KT[k.b].sym + ' fusión', s: t.txt, kl: 'ks-fusion' };
      case 'neu': return { sym: t.sym, f: t.f, b: t.n + '​', em: 'Bola nueva', s: t.txt };
      case 'stufe': st = K.slotVon(L, k.t).st; return { sym: t.sym, f: t.f, b: t.n + ' ' + '★'.repeat(st + 1), em: 'Nivel ' + (st + 1) + ' de 3', s: st + 1 === K.fusionAb(S) && !t.aus ? 'Más daño: ¡desde el nivel ' + K.fusionAb(S) + ' se puede fusionar!' : 'Más daño en cada golpe.' };
      case 'kugeln': return { sym: '🔮', f: 0x8a7aff, b: '+' + k.n + ' bolas', em: 'para esta partida', s: 'Cada ráfaga dispara ' + k.n + ' bolas más.' };
      case 'schaden': return { sym: '💪', f: 0xff7a4a, b: '+20 % de daño', em: 'todas las bolas', s: 'Todas las bolas golpean más fuerte.' };
      case 'herz': return { sym: '❤️', f: 0xff5a7a, b: '+1 vida', em: 'corazón extra', s: 'Puede colarse una piedra más.' };
      case 'krit': return { sym: '🎯', f: 0xffd04a, b: '+5 % de críticos', em: 'Suerte', s: 'Los golpes críticos hacen el doble de daño.' };
      case 'geld': return { sym: '🪙', f: 0xffcf40, b: '+' + fmt(k.m) + ' monedas', em: 'para la aldea', s: 'Directo a tu bolsillo.' };
      case 'bomben': return { sym: '💣', f: 0xff5a3a, b: 'Poner bombas', em: 'al instante', s: '3 piedras se vuelven bombas: ¡un golpe y BUM!', kl: 'ks-spass' };
      case 'blitzschlag': return { sym: '🌩️', f: 0xffe04a, b: 'Relámpago', em: 'al instante', s: 'Todas las piedras pierden un tercio de vida de golpe.', kl: 'ks-spass' };
    }
    return { sym: '?', f: 0xffffff, b: '?', em: '', s: '' };
  }
  function zeigeTruhe(neuGemischt) {
    if (!neuGemischt) kartenJetzt = K.karten(S, L);
    var brunnen = L.startKarten > 0, geschenk = !brunnen && L.truheGeschenk > 0 && L.truheAnz <= L.truheGeschenk;
    if (!neuGemischt) ton.spiel('truhe');
    var vier = kartenJetzt.length > 3, mischen = S.extras && S.extras.mischen && !L.gemischt;
    var h = '<div class="ks-gross">' + (brunnen ? '⛲' : '🎁') + '</div><h2>' + (brunnen ? '¡Pozo de los Deseos!' : geschenk ? '¡Cofre de regalo!' : '¡Cofre!') + '</h2><p>Toca un premio.</p><div class="ks-karten' + (vier ? ' ks-k4' : '') + '">' +
      kartenJetzt.map(function (k, i) {
        var t = kartenText(k);
        return '<button type="button" class="ks-karte ' + (t.kl || '') + '" data-karte="' + i + '" style="--f:' + hexCss(t.f) + '"><span class="ks-ksym">' + t.sym + '</span><b>' + esc(t.b) + '</b><em>' + esc(t.em) + '</em><small>' + esc(t.s) + '</small></button>';
      }).join('') + '</div>' +
      (mischen ? '<div class="ks-reihe"><button type="button" class="ks-gk ks-blau" data-o="mischen">🎲 Barajar de nuevo</button></div>' : '');
    var o = ov('truhe', h, false);
    if (vier) o.querySelector('.ks-box').classList.add('ks-breit');
  }
  function karteWaehlen(i) {
    var k = kartenJetzt[i]; if (!k) return;
    K.waehle(S, L, k, ev); ton.spiel(k.art === 'fusion' ? 'bossWeg' : k.art === 'bomben' ? 'kleinKnall' : k.art === 'blitzschlag' ? 'blitz' : 'karte');
    if (k.art === 'fusion') { banner('✨ ' + K.KT[k.t].n + ': ¡bola nueva!', 'Fusión de ' + K.KT[k.a].n + ' y ' + K.KT[k.b].n, 'gruen'); }
    schliesseOv();
    verarbeite(L);
    if (L.startKarten > 0) L.startKarten--; else if (L.truheAnz > 0) L.truheAnz--;
    if (L.startKarten > 0 || L.truheAnz > 0) { warteT = 0.45; }
    else { L.phase = 'ziel'; L.truheGeschenk = 0; }
    speichern(); ui();
  }

  /* Lauf vorbei */
  function laufVorbei(sieg) {
    var info = K.laufEnde(S, L, sieg), sh = K.schacht(info.nr);
    L = null; zielBahn = null; speichern();
    ton.spiel(sieg ? 'sieg' : 'aus');
    var h;
    if (sieg) {
      var ST = [[1, 'Mina superada'], [2, 'Jefe vencido en 5 tiros o menos'], [4, 'Sin perder vidas']];
      var sterneH = '<div class="ks-sterne">' + ST.map(function (s) {
        var an = (info.sterne | info.sterneAlt) & s[0];
        return '<div class="ks-stern' + (an ? ' ks-an' : '') + (info.sterneNeu & s[0] ? ' ks-frisch' : '') + '"><b>⭐</b>' + s[1] + (info.sterneNeu & s[0] ? '<br>+3 💎' : '') + '</div>';
      }).join('') + '</div>';
      h = '<div class="ks-gross">🏆</div><h2>¡Lo lograste!</h2><p><b>' + esc(sh.n) + '</b> ya está libre: ' + esc(sh.boss) + ' quedó hecho trizas.</p>' +
        sterneH + (info.erstmals ? '<p>¡Primera vez: premio doble!</p>' : '') +
        '<div class="ks-beute"><span>🪙 ' + fmt(info.muenzen) + '</span><span>💎 ' + fmt(info.krist) + '</span></div>' +
        (info.erstmals ? '<p>Se abrió una mina nueva, aún más profunda.</p>' : ((info.sterne | info.sterneAlt) !== 7 ? '<p>¡Consigue las 3 estrellas para ganar más 💎!</p>' : '')) +
        '<div class="ks-reihe"><button type="button" class="ks-gk" data-o="dorf">🏘️ A la aldea</button><button type="button" class="ks-gk ks-blau" data-o="nochmal">⛏️ Seguir cavando</button></div>';
    } else {
      h = '<div class="ks-gross">💥</div><h2>¡Las piedras eran demasiado fuertes!</h2><p>' + (info.welle >= K.WELLEN ? '¡Casi! Ya habías llegado <b>al último jefe</b>.' : 'Llegaste a la <b>oleada ' + info.welle + ' de ' + K.WELLEN + '</b>') + (info.welle >= K.WELLEN ? '' : info.neuRekord ? ' – <b>¡nuevo récord!</b>' : '.') + '</p>' +
        '<div class="ks-beute"><span>🪙 ' + fmt(info.muenzen) + '</span>' + (info.krist ? '<span>💎 ' + fmt(info.krist) + '</span>' : '') + '</div>' +
        '<p>¡El botín es tuyo! Úsalo en la aldea para hacerte más fuerte.</p>' +
        (info.rwNaechst ? '<div class="ks-tipp2">🍀 <b>Viento a favor:</b> en tu próximo intento aquí, tus bolas hacen <b>+' + Math.round(info.rwNaechst * K.BAL.rw * 100) + ' %</b> de daño.</div>' : '') +
        '<div class="ks-reihe"><button type="button" class="ks-gk" data-o="dorf">🏘️ A la aldea</button><button type="button" class="ks-gk ks-blau" data-o="nochmal">🔁 Otra vez</button></div>';
    }
    ov('ende', h, false);
    if (opts.onNext) try { opts.onNext(); } catch (e) {}
  }

  /* Pause */
  var aufgebenT = 0;
  function zeigePause() {
    pauseAn = true; aufgebenT = 0;
    ov('pause', '<div class="ks-gross">⏸️</div><h2>Pausa</h2><p>Tu partida te espera.</p>' +
      '<div class="ks-reihe"><button type="button" class="ks-gk" data-o="weiter">▶ Continuar</button></div>' +
      '<div class="ks-reihe"><button type="button" class="ks-gk ks-blau" data-o="hilfe">❓ Cómo se juega</button><button type="button" class="ks-gk ks-blau" data-o="mehr">⚙️ Ajustes</button></div>' +
      '<div class="ks-reihe"><button type="button" class="ks-gk ks-grau" data-o="start">🏠 Pantalla de inicio</button><button type="button" class="ks-gk ks-grau" data-o="aufgeben">🏳️ Rendirse</button></div>', false);
  }

  /* Labor */
  function laborNeu() { return K.LABOR.some(function (l) { return !S.frei[l.t] && S.krist >= l.k; }) || K.EXTRAS.some(function (x) { return !S.extras[x.id] && S.krist >= x.k; }); }
  function zeigeLabor() {
    var h = '<h2>🧪 Laboratorio</h2><p>Con 💎 cristales inventas bolas y trucos nuevos. Con 🪙 monedas entrenas tus bolas.</p>' +
      '<p>Tienes <b>💎 ' + fmt(S.krist) + '</b> y <b>🪙 ' + fmt(S.muenzen) + '</b></p><p style="margin-top:12px"><b>Bolas nuevas (💎):</b></p><div class="ks-liste2">';
    ['normal', 'feuer'].concat(K.LABOR.map(function (l) { return l.t; })).forEach(function (t) {
      var d = K.KT[t], lab = null; K.LABOR.forEach(function (l) { if (l.t === t) lab = l; });
      var frei = S.frei[t];
      h += '<div class="ks-z2"><i style="--f:' + hexCss(d.f) + '">' + d.sym + '</i><span><b>' + esc(d.n) + '</b><small>' + esc(d.txt) + '</small></span>' +
        (frei ? '<button type="button" disabled>✓ Ya está</button>' : '<button type="button" data-labor="' + t + '"' + (S.krist < lab.k ? ' disabled' : '') + '>💎 ' + lab.k + '</button>') + '</div>';
    });
    h += '<div class="ks-z2"><i style="--f:#ffd04a">5️⃣</i><span><b>5.º espacio de bola</b><small>Cinco bolas distintas a la vez en la partida.</small></span>' +
      (S.platz5 ? '<button type="button" disabled>✓ Ya está</button>' : '<button type="button" data-labor="platz5"' + (S.krist < K.PLATZ5 ? ' disabled' : '') + '>💎 ' + K.PLATZ5 + '</button>') + '</div>';
    h += '</div><p style="margin-top:12px"><b>Inventos (💎):</b></p><div class="ks-liste2">';
    K.EXTRAS.forEach(function (x) {
      var da = S.extras[x.id];
      h += '<div class="ks-z2"><i style="--f:#ffd04a">' + x.sym + '</i><span><b>' + esc(x.n) + '</b><small>' + esc(x.txt) + '</small></span>' +
        (da ? '<button type="button" disabled>✓ Ya está</button>' : '<button type="button" data-labor="' + x.id + '"' + (S.krist < x.k ? ' disabled' : '') + '>💎 ' + x.k + '</button>') + '</div>';
    });
    var proz = Math.round((K.BAL.meister - 1) * 100);
    h += '</div><p style="margin-top:12px"><b>🏋️ Entrenamiento (🪙):</b> cada nivel hace la bola un ' + proz + ' % más fuerte, y también sus superbolas.</p><div class="ks-liste2">';
    K.GRUND.forEach(function (t) {
      if (!S.frei[t]) return;
      var d = K.KT[t], l = K.meisterLv(S, t), k = K.meisterKosten(S, t);
      h += '<div class="ks-z2"><i style="--f:' + hexCss(d.f) + '">' + d.sym + '</i><span><b>' + esc(d.n) + ' <em class="ks-lv">' + (l ? 'Nivel ' + l : '✨ nueva') + '</em></b><small>' + (l ? '+' + Math.round((K.meisterMult(S, t) - 1) * 100) + ' % de daño' : 'Sin entrenar aún') + '</small></span>' +
        '<button type="button" data-meister="' + t + '"' + (S.muenzen < k ? ' disabled' : '') + '>⬆ ' + fmt(k) + ' 🪙</button></div>';
    });
    h += '</div><p style="margin-top:12px"><b>Fusiones</b> (dos bolas en nivel ' + K.fusionAb(S) + '):</p><div class="ks-liste2">';
    K.FUSION.forEach(function (f) {
      var d = K.KT[f];
      h += '<div class="ks-z2"><i style="--f:' + hexCss(d.f) + '">' + d.sym + '</i><span><b>' + esc(d.n) + ' = ' + K.KT[d.aus[0]].sym + ' + ' + K.KT[d.aus[1]].sym + '</b><small>' + esc(d.txt) + '</small></span></div>';
    });
    h += '</div>';
    var alt = ovEl && ovArt === 'labor' ? ovEl.querySelector('.ks-box').scrollTop : 0, zur = ovZurueck;
    var o = ov('labor', h, true), bx = o.querySelector('.ks-box');
    bx.style.animation = alt ? 'none' : ''; bx.scrollTop = alt; ovZurueck = zur;
    if (alt) requestAnimationFrame(function () { bx.scrollTop = alt; });
    return o;
  }

  /* So geht's */
  function zeigeHilfe() {
    var h = '<h2>❓ Cómo se juega</h2><div class="ks-liste2">' +
      [['👆', 'Apunta y dispara', 'Pon el dedo en el campo, arrastra y suelta: todas las bolas salen volando y rebotan por todas partes.'],
       ['🧱', 'Piedras', 'El número es su vida. Si una piedra llega a la línea roja, pierdes un ❤️.'],
       ['🟢', 'Anillos verdes', 'Recógelos = una bola más en cada ráfaga.'],
       ['🎁', 'Cofres', 'Cada 2 oleadas: elige uno de ' + (S.extras.karte4 ? 4 : 3) + ' premios.'],
       ['✨', 'Fusionar', 'Dos bolas compatibles en nivel ' + K.fusionAb(S) + ' se convierten en una superbola.'],
       ['👑', 'Jefe', 'Al final de cada mina (oleada ' + K.WELLEN + ') aparece un gran jefe con su propio truco. Si lo vences, se abre la siguiente mina.'],
       ['⭐', 'Estrellas', '3 estrellas por mina: superarla, vencer al jefe en 5 tiros o menos y no perder vidas. Cada estrella nueva da 💎.'],
       ['🍀', 'Viento a favor', 'Si una mina se te resiste, tus bolas serán más fuertes ahí en el siguiente intento, hasta que lo logres.'],
       ['🏘️', 'Aldea y Laboratorio', 'Las monedas siempre te las quedas, aunque pierdas. Úsalas en la aldea y en el entrenamiento para ser más fuerte.']].map(function (z) {
        return '<div class="ks-z2"><i style="--f:#8a6aff">' + z[0] + '</i><span><b>' + z[1] + '</b><small>' + z[2] + '</small></span></div>';
      }).join('') + '</div><p style="margin-top:12px"><b>Piedras</b> (' + Object.keys(K.ART).filter(function (a) { return a !== 'boss' && S.entdeckt[a]; }).length + ' de ' + (Object.keys(K.ART).length - 1) + ' descubiertas):</p><div class="ks-liste2">' +
      Object.keys(K.ART).filter(function (a) { return a !== 'boss'; }).map(function (a) {
        var d = K.ART[a], da = S.entdeckt[a];
        return da ? '<div class="ks-z2"><i style="--f:#5a8a6a">' + d.sym + '</i><span><b>' + d.n + '</b><small>' + d.txt + '</small></span></div>'
          : '<div class="ks-z2 ks-zu2"><i style="--f:#4a4060">❓</i><span><b>Secreto</b><small>Aparece desde la mina ' + d.ab + ' en adelante.</small></span></div>';
      }).join('') + '</div><p style="margin-top:12px"><b>Jefes y sus trucos:</b></p><div class="ks-liste2">' +
      K.SCH.map(function (s, i) {
        var da = S.offen > i;
        return da ? '<div class="ks-z2"><i style="--f:#c04a4a">💀</i><span><b>' + s.boss + '</b><small>Su truco: ' + K.TATEN[s.tat] + '.</small></span></div>'
          : '<div class="ks-z2 ks-zu2"><i style="--f:#4a4060">❓</i><span><b>Secreto</b><small>Espera en la mina ' + (i + 1) + '.</small></span></div>';
      }).join('') + '</div>';
    ov('hilfe', h, true);
  }

  /* Einstellen */
  function zeigeMehr() {
    function sch(k, t, an) { return '<div class="ks-schalter"><span>' + t + '</span><button type="button" data-schalter="' + k + '" class="' + (an ? 'ks-an' : '') + '">' + (an ? '✓ Sí' : 'No') + '</button></div>'; }
    ov('mehr', '<h2>⚙️ Ajustes</h2>' + sch('ton', '🔊 Sonidos', S.ton) + sch('vib', '📳 Vibración', S.vib) + sch('tempo2', '⏩ Siempre rápido', S.tempo2) +
      '<div class="ks-liste2 ks-stand"></div>' +
      '<p style="font-size:13px;opacity:.75">Partidas: ' + S.laeufe + ' · Minas superadas: ' + S.siege + ' · ⭐ ' + K.sterneGesamt(S) + ' estrellas · Piedras rotas: ' + fmt(S.zerlegt) + '</p>', true);
    if (stand) stand.fuelle(ovEl.querySelector('.ks-stand'), function (sym, titel, unter) { return '<button type="button"><i>' + sym + '</i><span>' + esc(titel) + '<small>' + esc(unter) + '</small></span></button>'; });
  }
  /* ↺ Spielstand zurücksetzen (gemeinsamer Baustein in startbild.es.js) */
  var stand = window.SpielStand ? window.SpielStand.fuer({
    platz: wurzel, opts: opts, key: KEY,
    welt: { a: '#6a3ad6', b: '#170b30', c: '#ffb84a', g: ['#ffe680', '#ff8a1b'], l: ['#9bf06a', '#3fae2c', '#257218'] },
    behalten: ['ton', 'vib', 'tempo2', 'willkommen', 'tipps'], bleibt: 'sonidos, vibración y velocidad', frisch: { v: 1 },
    kurz: function () { return 'Mina ' + S.offen; },
    weg: function () {
      var r = [['⛏️', 'Tu camino hasta la mina ' + S.offen]];
      if (K.sterneGesamt(S)) r.push(['⭐', 'Estrellas: ' + K.sterneGesamt(S)]);
      r.push(['🪙', 'Monedas: ' + fmt(S.muenzen)], ['💎', 'Cristales: ' + fmt(S.krist)], ['🏘️', 'Tu aldea y tu laboratorio']);
      return r;
    },
    leer: function () { return !S.laeufe && !(L && L.welle > 1); }
  }) : null;

  /* Willkommen beim ersten Mal */
  function zeigeWillkommen() {
    ov('willkommen', '<div class="ks-gross">🔮</div><h2>¡Bienvenido a <span style="white-space:nowrap">Tormenta de Bolas!</span></h2>' +
      '<p>Bajo la aldea, las piedras empujan hacia arriba. ¡Rómpelas con tu cañón antes de que lleguen a la línea roja!</p>' +
      '<div class="ks-liste2"><div class="ks-z2"><i>👆</i><span><b>Arrastra y suelta</b><small>Las bolas rebotan en las paredes y las piedras.</small></span></div>' +
      '<div class="ks-z2"><i>🎁</i><span><b>Cofres y superbolas</b><small>Consigue bolas nuevas y fusiónalas.</small></span></div>' +
      '<div class="ks-z2"><i>🏘️</i><span><b>Mejora tu aldea</b><small>Con las monedas serás cada vez más fuerte.</small></span></div></div>' +
      '<div class="ks-reihe"><button type="button" class="ks-gk" data-o="los1">▶ ¡Vamos!</button></div>', false);
  }

  wurzel.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || dead) return;
    ton.ac();
    var a = b.getAttribute('data-a'), o = b.getAttribute('data-o');
    if (b.hasAttribute('data-karte')) { karteWaehlen(+b.getAttribute('data-karte')); return; }
    if (b.hasAttribute('data-labor')) { if (K.laborKaufen(S, b.getAttribute('data-labor'))) { ton.spiel('bau'); speichern(); zeigeLabor(); dorfUiKey = ''; ui(); } else ton.spiel('nein'); return; }
    if (b.hasAttribute('data-meister')) { if (K.meisterKaufen(S, b.getAttribute('data-meister'))) { ton.spiel('bau'); vib(20); speichern(); zeigeLabor(); dorfUiKey = ''; ui(); } else ton.spiel('nein'); return; }
    if (b.hasAttribute('data-schacht')) { schachtWahl(+b.getAttribute('data-schacht')); return; }
    if (b.hasAttribute('data-kauf')) { dorfKauf(b.getAttribute('data-kauf')); return; }
    if (b.hasAttribute('data-schalter')) {
      var k = b.getAttribute('data-schalter'); S[k] = S[k] ? 0 : 1; if (k === 'ton') ton.an = !!S.ton; speichern(); zeigeMehr(); ton.spiel('klick'); return;
    }
    if (a === 'pause') { if (modus === 'spiel' && !ovArt) zeigePause(); return; }
    if (a === 'holen') { if (L && L.phase === 'flug') { K.zurueckholen(L); ton.spiel('holen'); } return; }
    if (a === 'tempo') { S.tempo2 = S.tempo2 ? 0 : 1; ton.spiel('klick'); speichern(); ui(); return; }
    if (a === 'start') { zumStart(); return; }
    if (a === 'los') { losAusDorf(); return; }
    if (a === 'sch-' || a === 'sch+') { S.wahl = Math.max(1, Math.min(S.offen, S.wahl + (a === 'sch+' ? 1 : -1))); ton.spiel('klick'); dorfUiKey = ''; ui(); return; }
    if (a === 'labor') { zeigeLabor(); return; }
    if (a === 'schaechte') { ton.spiel('klick'); zeigeSchaechte(); return; }
    switch (o) {
      case 'zu': ovZu(); break;
      case 'weiter': schliesseOv(); pauseAn = false; ui(); break;
      case 'hilfe': zeigeHilfe(); ovZurueck = 'pause'; break;
      case 'mehr': zeigeMehr(); ovZurueck = 'pause'; break;
      case 'start': schliesseOv(); pauseAn = false; zumStart(); break;
      case 'aufgeben':
        if (!aufgebenT) { aufgebenT = 1; b.textContent = '🏳️ ¿Seguro? Toca otra vez'; return; }
        schliesseOv(); pauseAn = false; laufVorbei(false); break;
      case 'dorf': schliesseOv(); insDorf(); break;
      case 'mischen': if (L && !L.gemischt) { L.gemischt = 1; kartenJetzt = K.karten(S, L); ton.spiel('karte'); zeigeTruhe(true); } break;
      case 'nochmal': schliesseOv(); neuerLauf(S.wahl); break;
      case 'los1': S.willkommen = 1; schliesseOv(); neuerLauf(1); break;
      case 'bleiben': schliesseOv(); pauseAn = false; weiterSpielen(); break;
      case 'wechseln': if (L && wechselZu) { K.laufEnde(S, L, false); L = null; zielBahn = null; S.wahl = wechselZu; schliesseOv(); pauseAn = false; neuerLauf(wechselZu); } break;
    }
  });

  /* ===== Dorf ===== */
  var dorfUiKey = '';
  function insDorf() {
    if (!D) D = new window.KugelDorf(W);
    D.aktualisiere(S, false);
    zielBahn = null; dorfUiKey = ''; setzeModus('dorf'); dorfUi(); groesse();
  }
  function dorfTipp(id) {
    if (id === 'mine') { ton.spiel('klick'); losAusDorf(); return; }
    D.wahl = id; ton.spiel('klick'); dorfUiKey = ''; dorfUi();
    var z = R.dliste.querySelector('[data-id="' + id + '"]'); if (z && z.scrollIntoView) z.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function dorfKauf(id) {
    if (K.dorfKaufen(S, id)) {
      ton.spiel('bau'); vib(25); D.aktualisiere(S, true); D.wahl = id; speichern(); dorfUiKey = ''; dorfUi();
    } else ton.spiel('nein');
  }
  function losAusDorf() {
    if (L) { weiterSpielen(); return; }
    neuerLauf(S.wahl);
  }
  function dorfUi() {
    var best = K.besterKauf(S), key = [S.muenzen, S.krist, S.wahl, S.offen, D && D.wahl, best, !!L, S.sterne[S.wahl]].concat(K.DORF.map(function (d) { return K.lv(S, d.id); })).join('|');
    if (key === dorfUiKey) return; dorfUiKey = key;
    R.pillen.innerHTML = '<span title="Monedas">🪙 ' + fmt(S.muenzen) + '</span><span title="Cristales">💎 ' + fmt(S.krist) + '</span>';
    var sh = K.schacht(S.wahl), rek = S.rekord[S.wahl], stv = S.sterne[S.wahl] || 0, stn = (stv & 1 ? 1 : 0) + (stv & 2 ? 1 : 0) + (stv & 4 ? 1 : 0);
    q('.ks-los b').textContent = L ? '▶ Seguir cavando' : '▶ ¡Vamos!';
    R.los.textContent = L ? '⛏️ ' + K.schacht(L.nr).n + ' · Oleada ' + L.welle : '⛏️ ' + sh.n + ' · ' + (S.geschafft[S.wahl] ? '⭐'.repeat(stn) + '☆'.repeat(3 - stn) : rek ? 'Récord: oleada ' + rek : '¡Nueva!') + (S.pech[S.wahl] ? ' · 🍀' : '');
    R.schM.disabled = !!L || S.wahl <= 1; R.schP.disabled = !!L || S.wahl >= S.offen;
    R.labor.textContent = '💎 ' + fmt(S.krist);
    if (laborNeu()) R.labor.innerHTML += '<span class="ks-punkt"></span>';
    R.dliste.innerHTML = K.DORF.map(function (d) {
      var l = K.lv(S, d.id), voll = l >= d.max, k = voll ? 0 : K.kosten(d, l);
      return '<div class="ks-dz' + (d.id === best && !voll ? ' ks-best' : '') + (D && D.wahl === d.id ? ' ks-wahl' : '') + '" data-id="' + d.id + '"><i>' + d.sym + '</i><span><b>' + esc(d.n) + ' <em>' + (l ? 'Nivel ' + l : '✨ nueva') + '</em></b><small>' + esc(d.txt) + '</small></span>' +
        (voll ? '<button type="button" disabled>✓ Al máximo</button>' : '<button type="button" data-kauf="' + d.id + '"' + (S.muenzen < k ? ' disabled' : '') + '>' + (l ? '⬆' : '🔨') + ' ' + fmt(k) + ' 🪙</button>') + '</div>';
    }).join('');
  }
  R.dliste.addEventListener('click', function (e) {
    if (e.target.closest('button')) return;
    var z = e.target.closest('.ks-dz'); if (!z || !D) return;
    D.wahl = z.getAttribute('data-id'); dorfUiKey = ''; dorfUi();
  });

  /* ===== Alle Schächte: frei wählen (Sterne und Rekord je Schacht, die nächsten sind zu sehen, aber noch zu) ===== */
  var SB = [   /* kleines Bild je Schacht-Welt: Himmel oben/unten, Fels, Licht im Eingang, Schmuck davor */
    ['#ffdf9e', '#c98a4a', '#7a5638', '#ffb050', '<path d="M18 50v-13M82 50v-13" stroke="#5a3418" stroke-width="3" stroke-linecap="round"/><path d="M18 25q6 7 0 12q-6-5 0-12zM82 25q6 7 0 12q-6-5 0-12z" fill="#ffd23c"/>'],
    ['#b6f0a8', '#4a9a6a', '#2e5c40', '#9affc0', '<path d="M15 52v-9M25 53v-6M84 52v-10" stroke="#f3ecd2" stroke-width="4" stroke-linecap="round"/><path d="M7 44q8-13 16 0zM20 48q5-8 10 0zM75 43q9-14 18 0z" fill="#ff6a5c"/><circle cx="13" cy="40" r="1.7" fill="#fff"/><circle cx="85" cy="38.500" r="1.9" fill="#fff"/>'],
    ['#e2f6ff', '#7ab8e8', '#4a7ab0', '#b8f2ff', '<path d="M34 12l4 15l4-15zM47 10l3 19l3-19zM58 12l4 13l4-13z" fill="#f2fcff"/><path d="M10 54l6-20l7 20zM77 54l6-15l7 15z" fill="#d2f0ff"/><path d="M16 34l7 20h-6zM83 39l7 15h-6z" fill="#8accf2"/>'],
    ['#ffb46a', '#c2402a', '#4e2018', '#ffd04a', '<path d="M0 55q14-7 26 0t26 0t26 0t22 0v9H0z" fill="#ff7a1e"/><path d="M0 59q14-5 26 0t26 0t26 0t22 0v5H0z" fill="#ffd23c"/><circle cx="20" cy="41" r="2.600" fill="#ffb03a"/><circle cx="82" cy="36" r="2" fill="#ffd23c"/>'],
    ['#e8c8ff', '#8a5ad0', '#46307a', '#f0b0ff', '<path d="M11 55l5-22l6 22zM20 55l6-13l5 13zM74 55l6-17l5 17zM83 55l5-11l5 11z" fill="#f08cff"/><path d="M16 33l6 22h-5zM80 38l5 17h-4z" fill="#b04ae8"/>'],
    ['#fff0a8', '#d09a2a', '#6a4c18', '#ffe27a', '<ellipse cx="19" cy="55" rx="15" ry="6" fill="#e8a41a"/><circle cx="13" cy="49" r="5" fill="#ffd23c"/><circle cx="23" cy="48" r="5.500" fill="#ffe27a"/><circle cx="82" cy="51" r="5.500" fill="#ffd23c"/><circle cx="90" cy="54" r="4.500" fill="#ffe27a"/>'],
    ['#b8ccf6', '#4a64a0', '#2a3a60', '#a8d8ff', '<path d="M22 8l-9 18h7l-6 16l15-21h-8l8-13zM86 12l-7 14h6l-5 12l12-16h-6l6-10z" fill="#ffe86a"/>'],
    ['#d8c4ee', '#5e4a80', '#332a48', '#c8a0ff', '<path d="M12 55v-21h8v21zM80 55v-15h8v15z" fill="#a89cc0"/><path d="M9 34h14v-4H9zM77 40h14v-4H77z" fill="#cfc4e2"/><path d="M14 41h4M14 46h4M82 46h4" stroke="#8affea" stroke-width="2" stroke-linecap="round"/>']
  ];
  function schachtBild(nr, zu) {
    var w = SB[(nr - 1) % SB.length], g = 'ksb' + nr;
    return '<svg viewBox="0 0 100 62" preserveAspectRatio="xMidYMid slice" aria-hidden="true"' + (zu ? ' class="ks-grau2"' : '') + '><defs><linearGradient id="' + g + 'a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + w[0] + '"/><stop offset="1" stop-color="' + w[1] + '"/></linearGradient>' +
      '<radialGradient id="' + g + 'b" cx=".5" cy=".8" r=".75"><stop offset="0" stop-color="#fffbe8"/><stop offset=".35" stop-color="' + w[3] + '"/><stop offset="1" stop-color="#1a0c1e"/></radialGradient></defs>' +
      '<rect width="100" height="62" fill="url(#' + g + 'a)"/><path d="M0 62V33l13-10l12 5l11-15l15-6l14 8l10 13l13-5l12 11v28z" fill="' + w[2] + '"/><path d="M36 13l15-6l14 8l-10 1l-9 7zM13 23l12 5l-9 5zM75 28l13-5l-5 9z" fill="#fff" opacity=".2"/>' +
      '<path d="M31 62V45q0-20 19-20t19 20v17z" fill="#2a1a22"/><path d="M36 62V46q0-15 14-15t14 15v16z" fill="url(#' + g + 'b)"/><path d="M31 62V45q0-20 19-20t19 20v17" fill="none" stroke="#e0b070" stroke-width="3.500"/>' + w[4] + '</svg>';
  }
  function zeigeSchaechte() {
    var bis = Math.max(16, Math.ceil((S.offen + 3) / 8) * 8), h = '', nr;
    for (nr = 1; nr <= bis; nr++) {
      var sh = K.schacht(nr), zu = nr > S.offen, v = S.sterne[nr] || 0, n = (v & 1 ? 1 : 0) + (v & 2 ? 1 : 0) + (v & 4 ? 1 : 0), hier = L ? L.nr === nr : S.wahl === nr;
      h += '<button type="button" class="ks-sk' + (zu ? ' ks-skzu' : '') + (hier ? ' ks-skhier' : '') + '" data-schacht="' + nr + '"><span class="ks-skb">' + schachtBild(nr, zu) + '<i>' + nr + '</i>' + (zu ? '<em>🔒</em>' : '') + '</span><b>' + esc(sh.n) + '</b>' +
        (sh.bes ? '<small>' + esc(sh.bes.n) + '</small>' : '') +
        '<span class="ks-sks">' + (zu ? 'cerrada' : L && L.nr === nr ? '▶ Oleada ' + Math.min(L.welle, K.WELLEN) : S.geschafft[nr] ? '⭐'.repeat(n) + '<u>' + '⭐'.repeat(3 - n) + '</u>' : S.rekord[nr] ? ('Récord: oleada ' + S.rekord[nr]).replace(/ (\d+)$/, '\u00a0$1') : '✨ Nueva') + '</span></button>';
    }
    var o = ov('schaechte', '<h2>⛏️ Todas las minas</h2><p>Elige dónde quieres cavar. Las minas superadas puedes repetirlas cuando quieras.</p><div class="ks-skg">' + h + '</div>', true);
    o.querySelector('.ks-box').classList.add('ks-weit');
    var j = o.querySelector('.ks-skhier'); if (j && (L ? L.nr : S.wahl) > 4) j.scrollIntoView({ block: 'center' });
  }
  var wechselZu = 0;
  function schachtWahl(nr) {
    if (nr > S.offen) { ton.spiel('nein'); toast('🔒 Supera primero “' + K.schacht(S.offen).n + '” y luego podrás seguir aquí.'); return; }
    ton.spiel('klick');
    if (L && L.nr === nr) { schliesseOv(); pauseAn = false; weiterSpielen(); return; }
    if (L) {
      wechselZu = nr;
      ov('wechsel', '<div class="ks-gross">⛏️</div><h2>¿Cavar en otro sitio?</h2><p>Ahora mismo estás cavando aquí: <b>' + esc(K.schacht(L.nr).n) + '</b>, oleada ' + Math.min(L.welle, K.WELLEN) + '.</p><p>Si cambias, esta partida termina. Conservas tus monedas y cristales.</p>' +
        '<div class="ks-reihe"><button type="button" class="ks-gk" data-o="bleiben">▶ Seguir cavando aquí</button></div><div class="ks-reihe"><button type="button" class="ks-gk ks-blau" data-o="wechseln">⛏️ Cambiar: ' + esc(K.schacht(nr).n) + '</button></div>', true);
      return;
    }
    S.wahl = nr; schliesseOv(); pauseAn = false; neuerLauf(nr);
  }

  /* ===== Vorführung hinter dem Startbildschirm ===== */
  function demoNeu() {
    var nr = S.wahl || 1;
    var Sd = { dorf: { schmiede: 8 + nr * 3 }, frei: { normal: 1, feuer: 1, eis: 1, blitz: 1 }, muenzen: 0, krist: 0, rekord: {}, geschafft: {} };
    demoL = K.neuerLauf(Sd, nr); demoL.Sd = Sd;
    demoL.slots = [{ t: 'normal', st: 2 }, { t: 'feuer', st: 2 }, { t: 'eis', st: 2 }, { t: 'blitz', st: 2 }];
    demoL.kz = 16; demoL.welle = 3;
    for (var i = 0; i < 3; i++) { K.welleEnde(Sd, demoL, null); }
    demoL.phase = 'ziel';
    W.thema(nr); W.leeren(); demoT = 1.2;
  }
  function demoSchritt(dt) {
    if (!demoL) demoNeu();
    var Ld = demoL;
    if (Ld.phase === 'ziel') {
      var w = -PI / 2 + Math.sin(W.uhr * 0.8) * 0.85; Ld.zielW = w; zielBahn = K.bahn(Ld, w, 1);
      demoT -= dt; if (demoT <= 0) { K.feuern(Ld, w); zielBahn = null; }
    } else if (Ld.phase === 'flug') {
      var n = Math.max(1, Math.ceil(dt * K.TEMPO / 10));
      for (var i = 0; i < n && Ld.phase === 'flug'; i++) K.schritt(Ld.Sd, Ld, dt / n, ev);
      verarbeite(Ld);
      if (Ld.flug && Ld.flug.zeit > 9) K.zurueckholen(Ld);
      if (Ld.phase === 'ende') {
        Ld.flug = null; var e = K.welleEnde(Ld.Sd, Ld, ev); verarbeite(Ld);
        if (e === 'truhe') K.waehle(Ld.Sd, Ld, K.karten(Ld.Sd, Ld)[0]);
        Ld.phase = 'ziel'; demoT = 1.4;
        if (e === 'aus' || e === 'sieg' || Ld.welle > 13) demoL = null;
      }
    }
    W.bild(dt, Ld, zielBahn);
  }

  /* ===== Startbildschirm ===== */
  var startBild = null;
  var KANONE_SVG = '<svg viewBox="0 0 150 130" aria-hidden="true">' +
    '<defs><radialGradient id="ksK1" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#ff8a3a"/><stop offset="1" stop-color="#c0301a"/></radialGradient>' +
    '<radialGradient id="ksK2" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#5cd0ff"/><stop offset="1" stop-color="#1a5ac0"/></radialGradient>' +
    '<radialGradient id="ksK3" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#ffe04a"/><stop offset="1" stop-color="#c08a10"/></radialGradient>' +
    '<linearGradient id="ksM" x1="0" x2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset=".5" stop-color="#e8b84a"/><stop offset="1" stop-color="#a8701a"/></linearGradient></defs>' +
    '<circle cx="36" cy="26" r="11" fill="url(#ksK1)"/><circle cx="36" cy="26" r="17" fill="#ff8a3a" opacity=".25"/>' +
    '<circle cx="78" cy="12" r="9" fill="url(#ksK2)"/><circle cx="78" cy="12" r="14" fill="#5cd0ff" opacity=".25"/>' +
    '<circle cx="114" cy="30" r="10" fill="url(#ksK3)"/><circle cx="114" cy="30" r="16" fill="#ffe04a" opacity=".25"/>' +
    '<g stroke="#1c0f3e" stroke-width="3" stroke-linejoin="round">' +
    '<path d="M64 84 L58 40 Q58 34 64 34 L86 34 Q92 34 92 40 L86 84 Z" fill="url(#ksM)"/>' +
    '<rect x="55" y="34" width="40" height="9" rx="4" fill="#3a2a5a"/>' +
    '<path d="M26 112 Q26 74 75 74 Q124 74 124 112 Z" fill="#5a3aa8"/>' +
    '<rect x="16" y="108" width="118" height="16" rx="8" fill="#3a2276"/></g>' +
    '<path d="M40 100 Q44 84 64 80" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".45"/>' +
    '<g fill="#ffcf4a">' + [30, 50, 70, 90, 110].map(function (x) { return '<circle cx="' + (x + 5) + '" cy="116" r="3"/>'; }).join('') + '</g>' +
    '<ellipse cx="75" cy="108" rx="49" ry="3" fill="none" stroke="#ffcf4a" stroke-width="3"/></svg>';
  var START_CSS = '' +
    '@media (max-width:340px){.sb-kugel .sb-pille{padding-left:7px;padding-right:7px;font-size:13px}}' +
    '@media (max-height:610px) and (orientation:portrait){.sb-kugel .sb-unter{display:none}}' +   /* ganz kleine Handys: Platz für die Knöpfe */
    '.sb-kugel .sb-figur svg{width:170px;height:148px;filter:drop-shadow(0 8px 14px rgba(0,0,0,.5))}' +
    '.sb-kurz.sb-kugel .sb-figur svg{width:118px;height:102px}' +
    '.sb-quer.sb-kugel .sb-figur svg{width:92px;height:80px}' +
    '.sb-kugel .sb-kachel{background:linear-gradient(135deg,rgba(var(--scr),.18),rgba(30,16,60,.78));box-shadow:inset 0 0 0 2px rgba(255,200,110,.55),0 4px 0 rgba(10,4,24,.6)}' +
    '.sb-kugel .sb-heim,.sb-kugel .sb-pille{background:rgba(26,14,56,.7);border-color:rgba(255,200,110,.5)}';
  function startKacheln() {
    if (!S.willkommen) return [];
    return [
      { sym: '🏘️', text: 'Aldea', unter: K.ausbauMoeglich(S) ? K.ausbauMoeglich(S) + '× por mejorar' : 'hazte más fuerte', punkt: K.ausbauMoeglich(S) > 0, fn: function () { insDorf(); }, farbe: ['#9bf06a', '#3fae2c', '#257218'], titel: 'Mejora la aldea con monedas' },
      { sym: '⛏️', text: 'Minas', unter: 'elige · ' + S.offen + ' abiertas', fn: function () { zeigeSchaechte(); }, farbe: ['#ffb35a', '#e0762a', '#8a3e0e'], titel: 'Todas las minas: elige dónde quieres cavar' },
      { sym: '🧪', text: 'Laboratorio', unter: '💎 ' + fmt(S.krist) + ' cristales', punkt: laborNeu(), fn: function () { zeigeLabor(); }, farbe: ['#d8a8ff', '#9a5ae0', '#5a2aa8'], titel: 'Inventa bolas nuevas y entrénalas' },
      { sym: '❓', text: 'Cómo jugar', unter: 'guía rápida', fn: function () { zeigeHilfe(); }, farbe: ['#7ad0ff', '#2a8ae0', '#174a9a'], titel: 'Reglas del juego' },
      { sym: '⚙️', text: 'Ajustes', unter: 'Sonido, velocidad', fn: function () { zeigeMehr(); }, farbe: ['#ffd65c', '#f4a21f', '#b56c10'], titel: 'Sonido, vibración, velocidad' }
    ];
  }
  function startLos() {
    if (!S.willkommen) { zeigeWillkommen(); return; }
    if (L) weiterSpielen(); else neuerLauf(S.wahl);
  }
  function zeigeStartbild() {
    if (!window.SpielStartbild || opts.ohneStartbild || startBild) return;
    schliesseOv(); pauseAn = false; zielBahn = null;
    demoL = null; setzeModus('demo');
    var sh = K.schacht(L ? L.nr : S.wahl);
    startBild = window.SpielStartbild.zeige(wurzel, {
      hintergrund: 'demo', z: 30, klasse: 'sb-kugel', css: START_CSS,
      welt: { a: '#6a3ad6', b: '#170b30', c: '#ffb84a', h: '#ffe9c8', g: ['#ffe680', '#ff8a1b'], l: ['#9bf06a', '#3fae2c', '#257218'] },
      titel: 'Tormenta de|Bolas'.split('|'), titelGroesse: [44, 66],
      figurHtml: KANONE_SVG, deko: ['💎', '🪙', '✨', '🔮'],
      unter: '¡Ábrete paso entre las piedras, cada vez más hondo!',
      pillen: [{ sym: '🪙', wert: fmt(S.muenzen), titel: 'Monedas para la aldea' }, { sym: '💎', wert: fmt(S.krist), titel: 'Cristales para el laboratorio' }].concat(K.sterneGesamt(S) ? [{ sym: '⭐', wert: String(K.sterneGesamt(S)), titel: 'Estrellas conseguidas' }] : []),
      heim: opts.heim ? function () { speichern(); opts.heim(); } : null,
      haupt: { text: L ? 'Continuar' : 'Jugar', unter: L ? '⛏️ ' + K.schacht(L.nr).n + ' – oleada ' + L.welle : (S.willkommen ? '⛏️ ' + sh.n : '¡Carga el cañón y a jugar!'), fn: startLos },
      kacheln: startKacheln(),
      beimZu: function () { startBild = null; groesse(); ui(); }
    });
    if (altLaufWeg) { toast('✨ ¡Tormenta de Bolas ahora es más grande y relajada! Tu partida empieza de nuevo; monedas, aldea y bolas se quedan.'); altLaufWeg = false; }
    else if (schatzNeu > 0) { toast('💰 ¡Tu cámara del tesoro reunió ' + fmt(schatzNeu) + ' monedas!'); schatzNeu = 0; }
  }
  function startDa() { return !!window.SpielStartbild && !opts.ohneStartbild; }
  function zumStart() {
    if (dead || startBild || !startDa()) return false;
    speichern(); zeigeStartbild(); return !!startBild;
  }

  /* ===== Hauptschleife (Akku: 60 Bilder nur wenn Kugeln fliegen oder man zielt, sonst 30) ===== */
  var raf = 0, last = 0, akkuT = 0, uiT = 0;
  function akkuRuhe(t) {
    var fps = (modus === 'spiel' && L && (L.phase === 'flug' || zielt)) || (modus === 'demo' && demoL && demoL.phase === 'flug') ? 60 : 30;
    if (akkuT && t - akkuT < 1000 / fps - 4) return true;
    akkuT = t; return false;
  }
  function frame(t) {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    if (!wurzel.isConnected) { last = 0; return; }
    if (akkuRuhe(t)) return;
    var dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
    if (modus === 'dorf' && D) { D.bild(dt, S); }
    else if (modus === 'spiel' && L) {
      if (!pauseAn && L.phase === 'flug') {
        var tf = S.tempo2 ? 2 : 1, n = Math.max(1, Math.ceil(dt * tf * K.TEMPO / 9));
        for (var i = 0; i < n && L.phase === 'flug'; i++) K.schritt(S, L, dt * tf / n, ev);
        verarbeite(L);
        if (L.phase === 'ende') welleFertig();
      }
      if (L && L.phase === 'karte' && !ovArt && warteT > 0) { warteT -= dt; if (warteT <= 0) zeigeTruhe(); }
      if (L) W.bild(pauseAn ? 0 : dt, L, L.phase === 'ziel' ? zielBahn : null);
      else W.bild(dt, null, null);
    } else { demoSchritt(dt); }
    uiT -= dt; if (uiT <= 0) { uiT = 0.15; ui(); }
    if (bT > 0) { bT -= Math.max(dt, 0.016); if (bT <= 0) bannerNaechst(); }
  }
  function sichtbar() { if (document.hidden) { speichern(); last = 0; } }
  document.addEventListener('visibilitychange', sichtbar);

  /* ===== Los ===== */
  groesse();
  zeigeStartbild();
  if (!startDa()) { if (L) weiterSpielen(); else if (!S.willkommen) zeigeWillkommen(); else neuerLauf(S.wahl); }
  raf = requestAnimationFrame(frame);

  return {
    destroy: function () {
      if (dead) return;
      if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); }
      speichern(); dead = true; cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', sichtbar);
      if (ro) ro.disconnect(); else window.removeEventListener('resize', groesse);
      ton.zu(); W.weg();
      if (wurzel.parentNode) wurzel.parentNode.removeChild(wurzel);
    },
    zumStart: zumStart,
    back: function () {
      if (startBild) return false;
      if (ovArt === 'truhe' || ovArt === 'ende' || ovArt === 'willkommen') return true;
      if (ovArt === 'pause') { schliesseOv(); pauseAn = false; return zumStart(); }
      if (ovArt) { ovZu(); return true; }
      return zumStart();
    },
    _test: {
      S: function () { return S; }, L: function () { return L; }, W: W, D: function () { return D; },
      modus: function () { return modus; }, ov: function () { return ovArt; },
      neu: function (nr) { if (startBild) startBild.zu(true); neuerLauf(nr || 1); },
      feuer: function (w) { if (L && L.phase === 'ziel') feuern(w == null ? -PI / 2 : w); },
      /* spielt sek Sekunden schnell vor (ohne Bild) */
      vor: function (sek) { var t = 0; while (L && L.phase === 'flug' && t < sek) { K.schritt(S, L, 1 / 120, ev); verarbeite(L); t += 1 / 120; if (L.phase === 'ende') welleFertig(); } ui(); },
      karte: function (i) { if (ovArt === 'truhe') karteWaehlen(i || 0); },
      dorf: insDorf, labor: zeigeLabor, schaechte: zeigeSchaechte, hilfe: zeigeHilfe, mehr: zeigeMehr, pause: zeigePause, start: zumStart,
      geld: function (m, k) { S.muenzen += m || 0; S.krist += k || 0; dorfUiKey = ''; ui(); },
      kaufe: dorfKauf, ende: function (sieg) { if (L) laufVorbei(!!sieg); }
    }
  };
}

window.KugelSturm = { start: window.SpielStand ? window.SpielStand.huelle(start) : start };
})();
