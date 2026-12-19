// Spiele-Ecke – Turmwacht: Labyrinth aus Mauern bauen, Türme hochziehen, verschmelzen und mit Gegenständen bestücken –
// 100 Wellen in 6 Welten, alle 10 Wellen ein Endgegner, danach endlos. 3D-Bild mit three.js (eigene Datei loch-three.js).
// Alles bleibt auf dem Gerät (Eintrag „spiele-ecke-turm“ im Speicher), nichts geht ins Internet.
/* 🏰 Turmwacht – Teil 1: Kern (Regeln ohne Bild und Ton)
   Spielfeld mit freiem Labyrinth-Bau, Wegfindung, Wellen mit Endgegnern, Türme mit Stufen und Sternen,
   Super-Türme durch Verschmelzen, Gegenstände, Werkstatt. Alles in Feld-Einheiten (1 = ein Kästchen), Zeit in Sekunden.
   Der Kern merkt sich nur Zahlen – Bild (turm-welt.js) und Ton (turm-ton.js) lesen die Ereignisliste „ev“. */
(function () {
'use strict';
var B = 9, H = 13, EX = 4, AX = 4;
var K = { B: B, H: H, EX: EX, AX: AX, ZIEL: 100 };

/* ================= Stellschrauben (per sim.html ausgemessen) ================= */
var BAL = K.BAL = {
  hp0: 15, hpW: 1.11, hpL: 0.012,       // Leben der Gegner: hp0 · hpW^(w-1) · (1 + hpL·w)
  gold0: 1.35, goldW: 1.078,            // Gold je Abschuss: gold0 · goldW^(w-1)
  bonus: 7,                             // Wellen-Bonus = bonus · Gold je Abschuss
  n0: 9, nW: 0.14, nMax: 28,            // Gegner je Welle
  sternK: 1.55, sternD: 1.45,           // Stern-Stufe: Kosten ×sternK, Schaden ×sternD
  start: 100, leben: 20, superKosten: 150,
  anfang: [0.45, 0.6, 0.75, 0.9]        // Leben-Faktor der Gegner in Welle 1–4 (sanfter Einstieg)
};

/* ================= Welten ================= */
K.WELTEN = [
  { id: 'wiese', name: 'Prado Florido', sym: '🌼', boss: 'schleim', fels: [] },
  { id: 'wueste', name: 'Desierto del Sol', sym: '🏜️', boss: 'kaefer', fels: [[1, 6], [7, 4], [4, 10]] },
  { id: 'frost', name: 'Cumbre Helada', sym: '❄️', boss: 'schnecke', fels: [[2, 2], [6, 4], [2, 8], [6, 10]] },
  { id: 'pilz', name: 'Bosque de Setas', sym: '🍄', boss: 'pilz', fels: [[0, 6], [8, 8], [4, 4], [3, 10], [5, 2]] },
  { id: 'lava', name: 'Monte de Fuego', sym: '🌋', boss: 'drache', fels: [[3, 2], [5, 2], [4, 6], [1, 8], [7, 8]] },
  { id: 'sterne', name: 'Reino Estelar', sym: '🌌', boss: 'wal', fels: [[0, 2], [8, 4], [0, 6], [8, 8], [2, 10], [6, 4]] }
];
K.STUFEN = [
  { id: 'leicht', name: 'Tranquilo', sym: '🙂', hp: 0.5, gold: 1.15, leben: 30, kr: 1 },
  { id: 'normal', name: 'Normal', sym: '😎', hp: 1, gold: 1, leben: 20, kr: 1.5 },
  { id: 'schwer', name: 'Difícil', sym: '😤', hp: 1.45, gold: 0.96, leben: 15, kr: 2.2 },
  { id: 'wahn', name: 'Locura', sym: '🔥', hp: 2.3, gold: 0.92, leben: 10, kr: 3.2 }
];

/* ================= Türme ================= */
K.TUERME = {
  mauer: { name: 'Muro', sym: '🧱', kosten: [2], text: 'Piedra barata para tu laberinto. Tócala luego para convertirla en torre.' },
  pfeil: { name: 'Torre de Flechas', sym: '🏹', typ: 'schuss', v: 10, kosten: [10, 14, 28, 55], schaden: [7, 15, 32, 68], reich: [2.7, 2.9, 3.1, 3.4], tempo: [1.8, 2.0, 2.2, 2.6], luft: true, text: 'Dispara rápido, también a voladores.' },
  kanone: { name: 'Cañón', sym: '💣', typ: 'schuss', v: 6, bogen: 1, kosten: [18, 24, 48, 95], schaden: [16, 36, 78, 165], reich: [2.4, 2.5, 2.7, 2.9], tempo: [0.75, 0.8, 0.85, 0.9], flaeche: [0.95, 1.05, 1.15, 1.3], luft: false, text: 'Balas explosivas: golpea a muchos a la vez. No sirve contra voladores.' },
  frost: { name: 'Torre de Hielo', sym: '❄️', typ: 'schuss', v: 7, kosten: [15, 20, 40, 80], schaden: [3, 7, 15, 30], reich: [2.3, 2.5, 2.7, 2.9], tempo: [1.1, 1.2, 1.3, 1.4], flaeche: [0.7, 0.8, 0.9, 1.0], bremse: [0.3, 0.38, 0.45, 0.55], luft: true, text: 'Frena a los enemigos, también a los voladores.' },
  blitz: { name: 'Torre de Rayos', sym: '⚡', typ: 'blitz', kosten: [24, 32, 64, 125], schaden: [11, 24, 52, 110], reich: [2.5, 2.7, 2.9, 3.1], tempo: [0.95, 1.0, 1.05, 1.1], kette: [3, 4, 5, 7], luft: true, text: 'Los rayos saltan de enemigo en enemigo. Doble daño a los escudos.' },
  gift: { name: 'Torre de Veneno', sym: '🧪', typ: 'schuss', v: 6.5, bogen: 0.6, kosten: [20, 27, 54, 105], schaden: [2, 4, 8, 16], gift: [9, 20, 44, 95], reich: [2.5, 2.6, 2.8, 3.0], tempo: [0.9, 0.95, 1.0, 1.05], luft: false, text: 'El veneno sigue actuando un rato y atraviesa cualquier coraza.' },
  strahl: { name: 'Haz Estelar', sym: '🔆', typ: 'strahl', kosten: [40, 55, 110, 220], schaden: [55, 120, 260, 560], reich: [3.6, 3.9, 4.2, 4.6], tempo: [0.5, 0.52, 0.55, 0.6], luft: true, ziel: 'stark', text: 'Largo alcance y potente: ideal contra los grandotes.' }
};
K.BAU = ['pfeil', 'kanone', 'frost', 'blitz', 'gift', 'strahl'];
/* Super-Türme: zwei Türme auf höchster Stufe nebeneinander verschmelzen – der zweite Platz wird zur Mauer */
K.SUPER = {
  eispfeil: { name: 'Flecha de Hielo', sym: '🏹', aus: ['pfeil', 'frost'], typ: 'schuss', v: 12, schaden: 150, reich: 3.7, tempo: 3.0, bremse: 0.5, luft: true, text: 'Flechas de hielo rapidísimas que lo frenan todo.' },
  donner: { name: 'Arco Trueno', sym: '🌩️', aus: ['pfeil', 'blitz'], typ: 'blitz', schaden: 175, reich: 3.6, tempo: 2.2, kette: 5, luft: true, text: 'Flechas eléctricas rápidas que saltan a otros.' },
  stachel: { name: 'Torre de Púas', sym: '🦔', aus: ['pfeil', 'gift'], typ: 'schuss', v: 11, schaden: 70, gift: 170, reich: 3.5, tempo: 3.2, luft: true, text: 'Púas venenosas sin parar, también a voladores.' },
  saeure: { name: 'Escupeácido', sym: '🫧', aus: ['kanone', 'gift'], typ: 'schuss', v: 6, bogen: 1, schaden: 220, gift: 190, flaeche: 1.6, reich: 3.4, tempo: 0.85, luft: false, text: 'Salpica ácido sobre grupos enteros.' },
  gletscher: { name: 'Bomba Glaciar', sym: '🧊', aus: ['kanone', 'frost'], typ: 'schuss', v: 6, bogen: 1, schaden: 330, flaeche: 1.7, bremse: 0.6, reich: 3.3, tempo: 0.8, luft: true, text: 'Bombas de hielo: gran estallido, todo casi se congela.' },
  polar: { name: 'Tormenta Polar', sym: '🌀', aus: ['frost', 'blitz'], typ: 'blitz', schaden: 150, kette: 9, bremse: 0.55, reich: 3.3, tempo: 1.4, luft: true, text: 'Una tormenta helada que golpea a muchos a la vez.' },
  frostgift: { name: 'Niebla Helada', sym: '🌫️', aus: ['frost', 'gift'], typ: 'schuss', v: 7, bogen: 0.6, schaden: 40, gift: 230, flaeche: 1.5, bremse: 0.45, reich: 3.2, tempo: 1.1, luft: true, text: 'Niebla venenosa y fría sobre toda una esquina.' },
  meteor: { name: 'Cañón Estelar', sym: '☄️', aus: ['kanone', 'strahl'], typ: 'schuss', v: 7, bogen: 1.6, schaden: 1100, flaeche: 1.9, reich: 5.0, tempo: 0.45, luft: true, ziel: 'stark', text: 'Lanza meteoros por medio tablero.' },
  sturmauge: { name: 'Ojo de Tormenta', sym: '👁️', aus: ['blitz', 'strahl'], typ: 'strahl', schaden: 750, kette: 4, reich: 5.0, tempo: 0.75, luft: true, ziel: 'stark', text: 'Un haz que salta de objetivo en objetivo.' },
  sonnen: { name: 'Lanza Solar', sym: '🌞', aus: ['pfeil', 'strahl'], typ: 'strahl', schaden: 520, reich: 5.2, tempo: 1.5, luft: true, ziel: 'stark', text: 'Haces de sol rápidos por todo el tablero.' },
  sumpf: { name: 'Rayo Tóxico', sym: '🐍', aus: ['blitz', 'gift'], typ: 'blitz', schaden: 90, gift: 160, kette: 7, reich: 3.2, tempo: 1.3, luft: true, text: 'Rayos verdes que envenenan a todos.' },
  mondlicht: { name: 'Luz de Luna', sym: '🌙', aus: ['frost', 'strahl'], typ: 'strahl', schaden: 680, bremse: 0.6, reich: 4.8, tempo: 0.8, luft: true, ziel: 'stark', text: 'Haz frío: golpea fuerte y frena a los gigantes.' },
  vulkan: { name: 'Volcán', sym: '🌋', aus: ['kanone', 'blitz'], typ: 'schuss', v: 6, bogen: 1.2, schaden: 380, flaeche: 1.6, kette: 3, reich: 3.5, tempo: 0.9, luft: false, text: 'Rocas de fuego con lluvia de chispas.' },
  pfeilregen: { name: 'Lluvia de Flechas', sym: '🎯', aus: ['pfeil', 'kanone'], typ: 'schuss', v: 10, bogen: 0.8, schaden: 160, flaeche: 1.1, reich: 3.8, tempo: 2.0, luft: true, text: 'Una granizada de flechas sobre grupos enteros.' },
  giftstrahl: { name: 'Haz Venenoso', sym: '☘️', aus: ['gift', 'strahl'], typ: 'strahl', schaden: 420, gift: 380, reich: 4.8, tempo: 0.9, luft: true, ziel: 'stark', text: 'Un haz verde de efecto duradero.' }
};
K.superVon = function (a, b) {
  for (var id in K.SUPER) { var s = K.SUPER[id].aus; if ((s[0] === a && s[1] === b) || (s[0] === b && s[1] === a)) return id; }
  return null;
};
K.artDef = function (art) { return K.TUERME[art] || K.SUPER[art]; };

/* ================= Gegner ================= */
K.GEGNER = {
  krabbler: { name: 'Bicho', hp: 1, tempo: 1.0, gold: 1 },
  flitzer: { name: 'Rapidillo', hp: 0.55, tempo: 1.75, gold: 1 },
  panzer: { name: 'Acorazado', hp: 1.3, tempo: 0.75, gold: 1.4, panzer: 0.5 },
  flieger: { name: 'Zumbón', hp: 0.65, tempo: 1.05, gold: 1.1, luft: true },
  teiler: { name: 'Divisor', hp: 0.9, tempo: 0.95, gold: 1, teilt: 2 },
  klein: { name: 'Migaja', hp: 0.3, tempo: 1.3, gold: 0.4 },
  schild: { name: 'Escudito', hp: 0.75, schild: 0.9, tempo: 0.9, gold: 1.3 },
  heiler: { name: 'Sanador', hp: 1.0, tempo: 0.85, gold: 1.5, heilt: 0.06 },
  riese: { name: 'Grandullón', hp: 4.2, tempo: 0.55, gold: 4, leben: 2, gross: true }
};
K.BOSSE = {
  schleim: { name: 'Rey Baboso', hp: 30, tempo: 0.5, ruf: 'krabbler', text: 'Escupe bichitos cuando recibe daño.' },
  kaefer: { name: 'Escarabajo Blindado', hp: 24, tempo: 0.5, panzer: 0.6, text: 'Coraza gruesa: ayudan el veneno y el Rompecorazas.' },
  schnecke: { name: 'Caracol de Nieve', hp: 34, tempo: 0.42, haus: true, text: 'Se esconde una y otra vez en su concha.' },
  pilz: { name: 'Seta Gigante', hp: 27, tempo: 0.48, selbstHeil: 0.012, sporen: 'flitzer', text: 'Se cura sola y suelta esporas veloces.' },
  drache: { name: 'Dragón de Fuego', hp: 11, tempo: 0.6, luft: true, text: '¡Vuela directamente sobre tu laberinto!' },
  wal: { name: 'Ballena Estelar', hp: 12, tempo: 0.5, luft: true, schildNeu: 0.3, text: 'Llega flotando y levanta un escudo una y otra vez.' }
};

/* ================= Gegenstände ================= */
K.DINGE = [
  { id: 'kraft', name: 'Cristal de Fuerza', sym: '💎', text: '+{w} % de daño', w: [25, 45, 70] },
  { id: 'auge', name: 'Ojo de Águila', sym: '🦅', text: '+{w} % de alcance', w: [15, 25, 35] },
  { id: 'feder', name: 'Pluma Veloz', sym: '🪶', text: '+{w} % de cadencia', w: [20, 35, 55] },
  { id: 'feuer', name: 'Piedra de Fuego', sym: '🔥', text: 'Los impactos siguen ardiendo (+{w} % de daño)', w: [30, 55, 90] },
  { id: 'eis', name: 'Esquirla Helada', sym: '🧊', text: 'Los impactos frenan un {w} %', w: [15, 25, 35] },
  { id: 'klee', name: 'Trébol de Oro', sym: '🍀', text: '+{w} % de oro por las bajas de esta torre', w: [30, 60, 100] },
  { id: 'riese', name: 'Matagigantes', sym: '🗡️', text: '+{w} % contra Grandullones y jefes', w: [60, 110, 180] },
  { id: 'bohrer', name: 'Rompecorazas', sym: '🔩', text: 'Atraviesa el {w} % de la coraza', w: [50, 75, 100] },
  { id: 'doppel', name: 'Disparo Doble', sym: '♊', text: '{w} % de probabilidad de un segundo disparo', w: [25, 40, 60] },
  { id: 'wuerfel', name: 'Dado de la Fortuna', sym: '🎲', text: '{w} % de probabilidad de golpe crítico (triple)', w: [10, 16, 24] },
  { id: 'stern', name: 'Polvo Estelar', sym: '✨', text: 'También alcanza voladores, y +{w} % de daño', w: [0, 15, 30] },
  { id: 'kette', name: 'Cadena de Chispas', sym: '🔗', text: 'Los impactos saltan a {w} enemigos más', w: [1, 2, 3] }
];
K.SELTEN = [{ name: 'Común', farbe: '#8fe07a' }, { name: 'Raro', farbe: '#5fb2ff' }, { name: 'Épico', farbe: '#d08cff' }];
K.TASCHE = 10;
K.dingDef = function (id) { for (var i = 0; i < K.DINGE.length; i++) if (K.DINGE[i].id === id) return K.DINGE[i]; return null; };
K.dingText = function (d) { var df = K.dingDef(d.id); return df ? df.text.replace('{w}', df.w[d.s]) : ''; };

/* ================= Werkstatt (bleibt für immer, mit Kristallen aus Endgegnern) ================= */
K.WERK = [
  { id: 'gold', name: 'Oro Inicial', sym: '🪙', text: '+15 de oro al empezar', max: 10, preis: [3, 5, 8, 12, 17, 23, 30, 38, 47, 57] },
  { id: 'leben', name: 'Muros Gruesos', sym: '❤️', text: '+2 vidas al empezar', max: 5, preis: [4, 8, 14, 22, 32] },
  { id: 'kraft', name: 'Armas Afiladas', sym: '⚔️', text: '+5 % de daño para todas las torres', max: 10, preis: [5, 8, 12, 17, 23, 30, 38, 47, 57, 68] },
  { id: 'rabatt', name: 'Ahorrador', sym: '🦊', text: 'Construye un 3 % más barato', max: 8, preis: [4, 7, 11, 16, 22, 29, 37, 46] },
  { id: 'glueck', name: 'Cazatesoros', sym: '🧭', text: '+15 % más objetos', max: 5, preis: [5, 10, 16, 24, 34] },
  { id: 'zins', name: 'Hucha', sym: '🐷', text: '+1 % de interés al final de cada oleada', max: 5, preis: [6, 12, 20, 30, 42] }
];
K.werkStufe = function (werk, id) { return (werk && werk[id]) || 0; };

/* ================= Zufall (fest je Lauf, damit Spielstände gleich weiterlaufen) ================= */
function rnd(L) {
  var t = (L.zs = (L.zs + 0x6D2B79F5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
K.rnd = rnd;

/* ================= Zahlen ================= */
K.hpW = function (w) { return BAL.hp0 * Math.pow(BAL.hpW, w - 1) * (1 + BAL.hpL * w); };
K.goldW = function (w) { return BAL.gold0 * Math.pow(BAL.goldW, w - 1); };
/* große Zahlen kurz: im Endlos-Modus werden Leben und Schaden riesig (Welle 200: ~50 Mrd., Welle 300: ~2 Bio.) */
var GROSSE = [[1e6, ' M'], [1e9, ' mil M'], [1e12, ' B'], [1e15, ' mil B'], [1e18, ' Tr'], [1e21, ' mil Tr'], [1e24, ' Cu']];
K.fmt = function (n) {
  n = Math.floor(n);
  if (!isFinite(n)) return '∞';
  if (n < 10000) return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (n < 1e6) return (Math.floor(n / 100) / 10).toString().replace('.', ',') + ' mil';
  /* (winziger Aufschlag gegen Rechen-Ungenauigkeit: 5e22 / 1e20 ergibt sonst 499,99… → „49,9“ statt „50“) */
  if (n >= 1e27) { var ex = Math.floor(Math.log10(n) + 1e-12); return (Math.floor(n / Math.pow(10, ex - 1) * (1 + 1e-12)) / 10).toString().replace('.', ',') + 'e' + ex; }
  for (var i = GROSSE.length - 1; i > 0 && n < GROSSE[i][0]; i--);
  return (Math.floor(n / (GROSSE[i][0] / 10) * (1 + 1e-12)) / 10).toString().replace('.', ',') + GROSSE[i][1];
};

/* ================= Lauf anlegen ================= */
function idx(x, y) { return y * B + x; }
K.idx = idx;
K.neuerLauf = function (o) {
  var welt = Math.max(0, Math.min(K.WELTEN.length - 1, o.welt | 0)), stufe = Math.max(0, Math.min(3, o.stufe | 0)), werk = o.werk || {};
  var L = {
    v: 1, welt: welt, stufe: stufe, werk: werk,
    welle: 0, gold: BAL.start + 15 * K.werkStufe(werk, 'gold'),
    leben: K.STUFEN[stufe].leben + 2 * K.werkStufe(werk, 'leben'), lebenMax: 0,
    zs: (o.seed >>> 0) || ((Date.now() ^ 0x5bd1e995) >>> 0),
    feld: new Int16Array(B * H).fill(-1),   // -1 frei, -2 Fels, sonst Turm-Nummer
    tuerme: [], nid: 1, gegner: [], geschosse: [], aktiv: [], tasche: [],
    dist: new Float32Array(B * H), sieg: false, aus: false, endlos: false, auto: false, zeit: 0,
    stat: { kills: 0, schaden: 0, gold: 0, bosse: 0, funde: 0, leck: 0 }, kristalleNeu: 0,
    krBis: 0   // bis zu dieser Welle sind die Endgegner-Kristalle schon ausgezahlt (jede Endgegner-Welle zahlt nur einmal)
  };
  L.lebenMax = L.leben;
  K.WELTEN[welt].fels.forEach(function (f) { L.feld[idx(f[0], f[1])] = -2; });
  K.wege(L);
  return L;
};

/* ================= Wegfindung: Abstand jedes Kästchens zum Ausgang ================= */
function frei(L, i) { var f = L.feld[i]; return f === -1; }
function bfs(L, feld, dist) {
  dist.fill(Infinity);
  var q = new Int16Array(B * H), k = 0, n = 0, ziel = idx(AX, H - 1);
  if (feld[ziel] !== -1) return dist;
  dist[ziel] = 0; q[n++] = ziel;
  while (k < n) {
    var c = q[k++], cx = c % B, cy = (c / B) | 0, d = dist[c] + 1;
    if (cx > 0 && feld[c - 1] === -1 && dist[c - 1] > d) { dist[c - 1] = d; q[n++] = c - 1; }
    if (cx < B - 1 && feld[c + 1] === -1 && dist[c + 1] > d) { dist[c + 1] = d; q[n++] = c + 1; }
    if (cy > 0 && feld[c - B] === -1 && dist[c - B] > d) { dist[c - B] = d; q[n++] = c - B; }
    if (cy < H - 1 && feld[c + B] === -1 && dist[c + B] > d) { dist[c + B] = d; q[n++] = c + B; }
  }
  return dist;
}
K.wege = function (L) { bfs(L, L.feld, L.dist); L.wegNr = (L.wegNr || 0) + 1; };
/* der Weg vom Eingang zum Ausgang als Liste von Kästchen (für die leuchtende Spur) */
K.weg = function (L) {
  var p = [], x = EX, y = 0, rx = 0, ry = 1;
  if (!isFinite(L.dist[idx(x, y)])) return p;
  p.push([x, y]);
  for (var s = 0; s < B * H; s++) {
    var d = L.dist[idx(x, y)]; if (d === 0) break;
    var n = nachbar(L, x, y, rx, ry, 0); if (!n) break;
    rx = n[0] - x; ry = n[1] - y; x = n[0]; y = n[1]; p.push([x, y]);
  }
  return p;
};
/* nächstes Kästchen Richtung Ausgang – geradeaus bevorzugt (sieht natürlicher aus) */
var RICHT = [[0, 1], [-1, 0], [1, 0], [0, -1]];
function nachbar(L, x, y, rx, ry, dreh) {
  var d = L.dist[idx(x, y)], best = null;
  if (rx || ry) { var gx = x + rx, gy = y + ry; if (gx >= 0 && gx < B && gy >= 0 && gy < H && L.dist[idx(gx, gy)] === d - 1) return [gx, gy]; }
  for (var k = 0; k < 4; k++) {
    var r = RICHT[(k + dreh) % 4], nx = x + r[0], ny = y + r[1];
    if (nx < 0 || nx >= B || ny < 0 || ny >= H) continue;
    var nd = L.dist[idx(nx, ny)];
    if (nd === d - 1) return [nx, ny];
    if (!best && nd < d) best = [nx, ny];
  }
  if (best) return best;
  /* kein kürzerer Nachbar (sollte nicht vorkommen): irgendein freier mit endlichem Abstand */
  var bd = Infinity;
  for (k = 0; k < 4; k++) { r = RICHT[k]; nx = x + r[0]; ny = y + r[1]; if (nx < 0 || nx >= B || ny < 0 || ny >= H) continue; nd = L.dist[idx(nx, ny)]; if (nd < bd) { bd = nd; best = [nx, ny]; } }
  return best;
}

/* ================= Bauen ================= */
K.preis = function (L, art, lv) {
  var d = K.TUERME[art]; if (!d) return 0;
  var p = d.kosten[lv || 0]; if (p === undefined) return 0;
  return Math.max(1, Math.round(p * (1 - 0.03 * K.werkStufe(L.werk, 'rabatt'))));
};
K.sternPreis = function (L, t) {
  var basis = K.SUPER[t.art] ? BAL.superKosten * 2.2 : K.TUERME[t.art].kosten.reduce(function (a, b) { return a + b; }, 0);
  return Math.round(basis * Math.pow(BAL.sternK, t.st) * (1 - 0.03 * K.werkStufe(L.werk, 'rabatt')));
};
/* Grund, warum hier nicht gebaut werden darf – oder '' */
K.bauSperre = function (L, x, y) {
  if (x < 0 || x >= B || y < 0 || y >= H) return 'rand';
  if ((x === EX && y === 0) || (x === AX && y === H - 1)) return 'tor';
  var i = idx(x, y);
  if (L.feld[i] === -2) return 'fels';
  if (L.feld[i] !== -1) return 'besetzt';
  for (var k = 0; k < L.gegner.length; k++) {
    var g = L.gegner[k]; if (g.tot || g.luft) continue;
    if ((Math.floor(g.x) === x && Math.floor(g.y) === y) || (Math.floor(g.zx) === x && Math.floor(g.zy) === y)) return 'gegner';
  }
  /* darf den Weg nicht ganz zumachen */
  L.feld[i] = 9999;
  var d = bfs(L, L.feld, new Float32Array(B * H)), ok = isFinite(d[idx(EX, 0)]);
  if (ok) for (k = 0; k < L.gegner.length; k++) {
    g = L.gegner[k]; if (g.tot || g.luft || g.zy < 0 || g.raus) continue;
    var gx = Math.floor(g.zx), gy = Math.floor(g.zy);
    if (gy >= 0 && gy < H && !isFinite(d[idx(gx, gy)])) { ok = false; break; }
  }
  L.feld[i] = -1;
  return ok ? '' : 'zu';
};
K.SPERRTEXT = {
  rand: 'Ahí no se puede construir.', tor: 'La entrada y la salida deben quedar libres.', fels: 'No se puede construir sobre rocas.',
  besetzt: 'Ahí ya hay algo.', gegner: 'Ahí está pasando un enemigo.', zu: '¡No puedes bloquear el camino del todo!', gold: 'Aún no tienes suficiente oro.',
  tasche: 'Los objetos de esa torre ya se están usando en otro sitio.'
};
function neuerTurm(L, x, y, art) {
  var t = { id: L.nid++, x: x, y: y, art: art, lv: 0, st: 0, dinge: [], ziel: (K.artDef(art) && K.artDef(art).ziel) || 'vorne', cd: 0, dreh: Math.PI / 2, wert: 0, frisch: true, schaden: 0, kills: 0, w: null };
  L.tuerme.push(t); L.feld[idx(x, y)] = t.id;
  return t;
}
K.turmBei = function (L, x, y) {
  if (x < 0 || x >= B || y < 0 || y >= H) return null;
  var id = L.feld[idx(x, y)]; if (id < 0) return null;
  for (var i = 0; i < L.tuerme.length; i++) if (L.tuerme[i].id === id) return L.tuerme[i];
  return null;
};
K.bauen = function (L, x, y, art) {
  var s = K.bauSperre(L, x, y); if (s) return { ok: false, grund: s };
  var p = K.preis(L, art, 0); if (L.gold < p) return { ok: false, grund: 'gold' };
  L.gold -= p;
  var t = neuerTurm(L, x, y, art); t.wert = p;
  K.wege(L); K.neuWerte(L, t);
  return { ok: true, turm: t };
};
/* Mauer → Turm (Mauer wird angerechnet) */
K.umbauPreis = function (L, art) { return Math.max(1, K.preis(L, art, 0) - K.preis(L, 'mauer', 0)); };
K.umbauen = function (L, t, art) {
  if (!t || t.art !== 'mauer' || !K.TUERME[art] || art === 'mauer') return { ok: false };
  var p = K.umbauPreis(L, art); if (L.gold < p) return { ok: false, grund: 'gold' };
  L.gold -= p; t.art = art; t.lv = 0; t.st = 0; t.wert += p; t.ziel = K.TUERME[art].ziel || 'vorne'; t.cd = 0.2;
  K.neuWerte(L, t);
  return { ok: true, turm: t };
};
K.kannAufwerten = function (t) { return t.art !== 'mauer'; };
K.aufwertPreis = function (L, t) {
  if (t.art === 'mauer') return 0;
  if (K.TUERME[t.art] && t.lv < 3) return K.preis(L, t.art, t.lv + 1);
  return K.sternPreis(L, t);
};
K.aufwerten = function (L, t) {
  var p = K.aufwertPreis(L, t); if (!p) return { ok: false };
  if (L.gold < p) return { ok: false, grund: 'gold' };
  L.gold -= p; t.wert += p;
  if (K.TUERME[t.art] && t.lv < 3) t.lv++; else t.st++;
  K.neuWerte(L, t);
  return { ok: true, turm: t, stern: t.lv >= 3 && !(K.TUERME[t.art] && t.lv < 3) };
};
K.verkaufWert = function (L, t) { return t.frisch ? t.wert : Math.floor(t.wert * 0.7); };
K.verkaufen = function (L, t) {
  var w = K.verkaufWert(L, t);
  t.dinge.forEach(function (d) { if (L.tasche.length < K.TASCHE) L.tasche.push(d); else L.gold += K.dingGold(L, d); });
  L.gold += w; L.feld[idx(t.x, t.y)] = -1;
  L.tuerme.splice(L.tuerme.indexOf(t), 1);
  K.wege(L);
  return w;
};
/* Rückgängig nach dem Verkaufen: denselben Turm wieder hinstellen, das erhaltene Gold und die dabei
   in die Tasche gelegten Gegenstände zurücknehmen. Klappt nur, solange der Platz frei ist und der Weg offen bleibt. */
K.zurueckstellen = function (L, t, gold, ausTasche) {
  var s = K.bauSperre(L, t.x, t.y); if (s) return { ok: false, grund: s };
  if (L.gold < gold) return { ok: false, grund: 'gold' };
  for (var i = 0; i < ausTasche.length; i++) if (L.tasche.indexOf(ausTasche[i]) < 0) return { ok: false, grund: 'tasche' };
  ausTasche.forEach(function (d) { L.tasche.splice(L.tasche.indexOf(d), 1); });
  L.gold -= gold; L.tuerme.push(t); L.feld[idx(t.x, t.y)] = t.id;
  if (L.aktiv.length) t.frisch = false;   // inzwischen läuft eine Welle: wie alle anderen Türme nicht mehr „frisch“ (sonst gäbe es Umsetzen zum Nulltarif)
  K.wege(L);
  return { ok: true, turm: t };
};
/* Verschmelzen: beide Türme auf Stufe 4 (lv 3), Nachbarn, passendes Rezept */
K.partner = function (L, t) {
  var r = [];
  if (!K.TUERME[t.art] || t.art === 'mauer' || t.lv < 3) return r;
  RICHT.forEach(function (d) {
    var p = K.turmBei(L, t.x + d[0], t.y + d[1]);
    if (!p || !K.TUERME[p.art] || p.art === 'mauer' || p.lv < 3 || p.art === t.art) return;
    var s = K.superVon(t.art, p.art); if (s) r.push({ p: p, art: s });
  });
  return r;
};
K.verschmelzPreis = function (L) { return Math.round(BAL.superKosten * Math.pow(1.04, Math.max(0, L.welle - 10)) * (1 - 0.03 * K.werkStufe(L.werk, 'rabatt'))); };
K.verschmelzen = function (L, t, p) {
  var art = K.superVon(t.art, p.art); if (!art) return { ok: false };
  var preis = K.verschmelzPreis(L); if (L.gold < preis) return { ok: false, grund: 'gold' };
  L.gold -= preis;
  var dinge = t.dinge.concat(p.dinge);
  t.art = art; t.lv = 0; t.st = Math.floor((t.st + p.st) / 2); t.wert += p.wert + preis; t.frisch = false; t.ziel = K.SUPER[art].ziel || 'vorne';
  t.dinge = dinge.slice(0, 2);
  dinge.slice(2).forEach(function (d) { if (L.tasche.length < K.TASCHE) L.tasche.push(d); else L.gold += K.dingGold(L, d); });
  p.art = 'mauer'; p.lv = 0; p.st = 0; p.dinge = []; p.wert = K.preis(L, 'mauer', 0); p.ziel = 'vorne';
  K.neuWerte(L, t); K.neuWerte(L, p);
  return { ok: true, turm: t };
};
K.platzZahl = function (t) { return t.art === 'mauer' ? 0 : (K.SUPER[t.art] ? 2 : 1); };
K.anlegen = function (L, t, i) {
  var d = L.tasche[i]; if (!d || !K.platzZahl(t)) return false;
  L.tasche.splice(i, 1);
  if (t.dinge.length >= K.platzZahl(t)) L.tasche.push(t.dinge.shift());
  t.dinge.push(d); K.neuWerte(L, t);
  return true;
};
K.ablegen = function (L, t, j) {
  if (!t.dinge[j] || L.tasche.length >= K.TASCHE) return false;
  L.tasche.push(t.dinge.splice(j, 1)[0]); K.neuWerte(L, t);
  return true;
};
K.dingGold = function (L, d) { return Math.round(K.goldW(Math.max(1, L.welle)) * [5, 12, 30][d.s]); };
K.einschmelzen = function (L, i) { var d = L.tasche[i]; if (!d) return 0; var g = K.dingGold(L, d); L.tasche.splice(i, 1); L.gold += g; return g; };

/* ================= Werte eines Turms (mit Stufe, Sternen, Gegenständen, Werkstatt) ================= */
K.neuWerte = function (L, t) {
  if (t.art === 'mauer') { t.w = null; return; }
  var d = K.artDef(t.art), b = !!K.TUERME[t.art], lv = t.lv;
  function v(n) { var x = d[n]; return x === undefined ? 0 : (b && x.length ? x[lv] : x); }
  var w = {
    typ: d.typ, v: d.v || 8, bogen: d.bogen || 0,
    schaden: v('schaden'), reich: v('reich'), tempo: v('tempo'), flaeche: v('flaeche'), bremse: v('bremse'),
    gift: v('gift'), kette: v('kette'), luft: !!d.luft,
    krit: 0, doppel: 0, brand: 0, riese: 0, panzerDurch: 0, gold: 0, sprung: 0
  };
  var f = Math.pow(BAL.sternD, t.st) * (1 + 0.05 * K.werkStufe(L.werk, 'kraft'));
  t.dinge.forEach(function (x) {
    var dw = K.dingDef(x.id).w[x.s];
    switch (x.id) {
      case 'kraft': f *= 1 + dw / 100; break;
      case 'auge': w.reich *= 1 + dw / 100; break;
      case 'feder': w.tempo *= 1 + dw / 100; break;
      case 'feuer': w.brand += dw / 100; break;
      case 'eis': w.bremse = Math.max(w.bremse, dw / 100); break;
      case 'klee': w.gold += dw / 100; break;
      case 'riese': w.riese += dw / 100; break;
      case 'bohrer': w.panzerDurch = Math.max(w.panzerDurch, dw / 100); break;
      case 'doppel': w.doppel = Math.min(0.9, w.doppel + dw / 100); break;
      case 'wuerfel': w.krit = Math.min(0.6, w.krit + dw / 100); break;
      case 'stern': w.luft = true; f *= 1 + dw / 100; break;
      case 'kette': w.sprung += dw; break;
    }
  });
  w.schaden *= f; w.gift *= f;
  t.w = w;
};
/* Schaden pro Sekunde (für die Anzeige) */
K.dps = function (t) {
  var w = t.w; if (!w) return 0;
  var s = w.schaden * w.tempo * (1 + w.doppel) * (1 + 2 * w.krit) * (1 + w.brand);
  if (w.typ === 'blitz') s *= 1 + (w.kette - 1) * 0.6;
  if (w.flaeche) s *= 1.8;
  return s + w.gift * 0.9;
};

/* ================= Wellen ================= */
function wellenArt(nr) {
  if (nr % 10 === 0) return ['boss'];
  if (nr < 10) return [['krabbler'], ['krabbler'], ['flitzer'], ['krabbler', 'flitzer'], ['flieger'], ['panzer'], ['flitzer'], ['teiler'], ['krabbler', 'panzer']][nr - 1];
  var zyklus = [['krabbler', 'flitzer'], ['panzer'], ['flieger'], ['teiler'], ['schild'], ['krabbler', 'heiler'], ['riese', 'krabbler'], ['flitzer', 'flieger'], ['panzer', 'heiler', 'schild']];
  return zyklus[(nr - 11 + 100) % 9];
}
K.wellenArt = wellenArt;
K.plan = function (L, nr) {
  var arten = wellenArt(nr), p = [], t = 0.5, n = Math.min(BAL.nMax, Math.round(BAL.n0 + nr * BAL.nW));
  if (arten[0] === 'boss') {
    p.push({ art: 'boss', t: 0.2 });
    var beg = nr >= 50 ? 'panzer' : 'krabbler';
    for (var i = 0; i < 6; i++) p.push({ art: i % 2 ? beg : 'flitzer', t: 2.5 + i * 0.9 });
    if (nr === 100 || (nr > 100 && nr % 50 === 0)) { p.push({ art: 'riese', t: 6 }); p.push({ art: 'riese', t: 8 }); }
    return p;
  }
  for (i = 0; i < n; i++) {
    var a = arten[i % arten.length];
    if (a === 'riese' && i % 4) a = arten[1] || 'krabbler';
    if (a === 'heiler' && i % 3) a = arten[0];
    p.push({ art: a, t: t });
    t += a === 'flitzer' ? 0.48 : a === 'riese' ? 1.6 : a === 'flieger' ? 0.62 : 0.78;
  }
  return p;
};
K.vorschau = function (L, nr) {
  var arten = wellenArt(nr);
  if (arten[0] === 'boss') return { boss: K.WELTEN[L.welt].boss, arten: [], n: 1 };
  var zaehl = {}; K.plan(L, nr).forEach(function (s) { zaehl[s.art] = (zaehl[s.art] || 0) + 1; });
  return { boss: null, arten: Object.keys(zaehl).map(function (a) { return { art: a, n: zaehl[a] }; }), n: 0 };
};
K.welleStarten = function (L, ev) {
  if (L.aus) return false;
  var vorzug = L.aktiv.length > 0, nr = L.welle + 1;
  L.welle = nr;
  L.tuerme.forEach(function (t) { t.frisch = false; });
  L.aktiv.push({ nr: nr, plan: K.plan(L, nr), i: 0, zeit: 0, lebend: 0 });
  var bonus = 0;
  if (vorzug) { bonus = Math.round(K.goldW(nr) * 2 * K.STUFEN[L.stufe].gold); L.gold += bonus; L.stat.gold += bonus; }
  if (ev) ev.push({ a: 'welle', nr: nr, boss: nr % 10 === 0, vorzug: bonus });
  return true;
};

/* ================= Gegner ================= */
function neuerGegner(L, art, nr, von) {
  var boss = art === 'boss', d = boss ? K.BOSSE[K.WELTEN[L.welt].boss] : K.GEGNER[art], st = K.STUFEN[L.stufe];
  /* sanfter Einstieg: die ersten 4 Wellen sind schwächer – wer genau den Tipps folgt (eine Mauerreihe + ein Pfeilturm), schafft Welle 1 ohne Verlust */
  var anf = !boss && nr <= 4 ? BAL.anfang[nr - 1] : 1;
  var hp = K.hpW(nr) * d.hp * st.hp * anf * (boss && (nr % 100 === 0) ? 1.8 : 1);
  var g = {
    id: L.nid++, art: boss ? K.WELTEN[L.welt].boss : art, boss: boss, w: nr, hp: hp, max: hp, tempo: d.tempo, luft: !!d.luft,
    panzer: d.panzer || 0, schild: (d.schild || 0) * hp, schildMax: (d.schild || 0) * hp, gross: !!d.gross || boss,
    leben: boss ? 10 : (d.leben || 1), gold: d.gold || 1, x: EX + 0.5, y: -1.4, zx: EX + 0.5, zy: 0.5, rx: 0, ry: 1,
    raus: false, tot: false, bremse: 0, bremseT: 0, gift: [], brand: null, rest: 99, t: 0, phase: 0, hausT: 0, haus: false, sporT: 0, schildT: 0, heilT: 0, treffT: 0
  };
  if (g.luft) { g.zx = AX + 0.5; g.zy = H + 0.7; g.raus = true; g.x = EX + 0.5; g.y = -1.6; }
  /* Kinder (Krümel, Gerufene) laufen dort weiter, wo der Große war – sie sind immer zu Fuß */
  if (von && !von.luft) { g.luft = false; g.x = von.x + (rnd(L) - 0.5) * 0.25; g.y = von.y + (rnd(L) - 0.5) * 0.25; g.zx = von.zx; g.zy = von.zy; g.rx = von.rx; g.ry = von.ry; g.raus = von.raus; }
  L.gegner.push(g);
  return g;
}
function naechstes(L, g) {
  if (g.raus) return false;
  var cx = Math.floor(g.zx), cy = Math.floor(g.zy);
  if (g.zy < 0) { g.zx = EX + 0.5; g.zy = 0.5; g.rx = 0; g.ry = 1; return true; }
  if (cx === AX && cy === H - 1) { g.zx = AX + 0.5; g.zy = H + 0.7; g.rx = 0; g.ry = 1; g.raus = true; return true; }
  var n = nachbar(L, cx, cy, g.rx, g.ry, g.id % 4);
  if (!n) return true;
  g.rx = n[0] - cx; g.ry = n[1] - cy; g.zx = n[0] + 0.5; g.zy = n[1] + 0.5;
  return true;
}
function bewege(L, g, dt, ev) {
  var brems = g.bremse * (g.boss ? 0.5 : 1), v = g.tempo * (1 - brems) * dt;
  if (g.haus) v *= 0.25;
  for (var s = 0; s < 6 && v > 0; s++) {
    var dx = g.zx - g.x, dy = g.zy - g.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d <= v) {
      g.x = g.zx; g.y = g.zy; v -= d;
      if (g.luft) { leck(L, g, ev); return; }
      if (!naechstes(L, g)) { leck(L, g, ev); return; }
    } else { g.x += dx / d * v; g.y += dy / d * v; v = 0; }
  }
  /* Rest-Weg (für „vorne zuerst“) */
  if (g.luft) g.rest = Math.abs(H + 0.7 - g.y) + Math.abs(AX + 0.5 - g.x) * 0.5;
  else if (g.raus) g.rest = H + 0.7 - g.y;
  else if (g.zy < 0) g.rest = L.dist[idx(EX, 0)] + 2;
  else { var zi = idx(Math.floor(g.zx), Math.floor(g.zy)); g.rest = (isFinite(L.dist[zi]) ? L.dist[zi] : 50) + Math.abs(g.zx - g.x) + Math.abs(g.zy - g.y) + 1; }
}
function leck(L, g, ev) {
  if (g.tot) return;
  g.tot = true; g.leck = true;
  L.leben = Math.max(0, L.leben - g.leben); L.stat.leck += g.leben;
  welleWeniger(L, g, ev);
  ev.push({ a: 'leck', g: g, n: g.leben });
  if (L.leben <= 0 && !L.aus) { L.aus = true; ev.push({ a: 'aus' }); }
}
function welleWeniger(L, g, ev) {
  for (var i = 0; i < L.aktiv.length; i++) if (L.aktiv[i].nr === g.w) { L.aktiv[i].lebend--; break; }
}

/* ================= Treffer ================= */
function treffe(L, g, dmg, t, w, ev, art) {
  if (g.tot || dmg <= 0) return;
  if (w && w.riese && g.gross) dmg *= 1 + w.riese;
  var pz = art === 'gift' || art === 'brand' ? 0 : g.panzer * (1 - (w ? w.panzerDurch : 0));
  if (g.haus) pz = Math.max(pz, 0.88);
  dmg *= 1 - pz;
  if (g.schild > 0) {
    var m = art === 'blitz' ? 2 : 1, ab = Math.min(g.schild, dmg * m);
    g.schild -= ab; dmg -= ab / m;
    if (g.schild <= 0) { g.schild = 0; ev.push({ a: 'schildWeg', g: g }); }
  }
  g.hp -= dmg; g.treffT = 0.12;
  if (t) t.schaden += dmg;
  L.stat.schaden += dmg;
  if (g.hp <= 0) toeten(L, g, t, w, ev);
}
function toeten(L, g, t, w, ev) {
  if (g.tot) return;
  g.tot = true;
  var st = K.STUFEN[L.stufe], gold = K.goldW(g.w) * g.gold * st.gold * (g.boss ? 25 : 1) * (1 + (w ? w.gold : 0));
  gold = Math.max(1, Math.round(gold));
  L.gold += gold; L.stat.gold += gold; L.stat.kills++;
  if (t) t.kills++;
  welleWeniger(L, g, ev);
  ev.push({ a: 'tot', g: g, gold: gold });
  if (g.boss) {
    L.stat.bosse++;
    /* Kristalle nur einmal je Endgegner-Welle – auch wenn die Welle nach dem Neuladen noch einmal läuft */
    var kr = g.w > L.krBis ? Math.round((1 + L.welt * 0.5 + Math.floor(g.w / 10) * 0.3) * st.kr) : 0;
    if (kr) { L.krBis = g.w; L.kristalleNeu += kr; }
    ev.push({ a: 'bossWeg', g: g, kristalle: kr });
    fund(L, g, ev, 2, 0.35); fund(L, g, ev, 2, 0.2);
  } else {
    var gl = 0.011 * (1 + 0.15 * K.werkStufe(L.werk, 'glueck')) * (g.gross ? 4 : 1);
    if (rnd(L) < gl) fund(L, g, ev, 1, 0.04 + Math.min(0.12, g.w * 0.0015));
  }
  var d = K.GEGNER[g.art];
  if (d && d.teilt) for (var i = 0; i < d.teilt; i++) { var k = neuerGegner(L, 'klein', g.w, g); k.max = k.hp = g.max * 0.33; zaehleDazu(L, g.w); }
}
function zaehleDazu(L, nr) { for (var i = 0; i < L.aktiv.length; i++) if (L.aktiv[i].nr === nr) { L.aktiv[i].lebend++; return; } }
function fund(L, g, ev, besser, episch) {
  var r = rnd(L), s = r < episch ? 2 : (r < episch + (besser > 1 ? 0.5 : 0.25) ? 1 : 0);
  var d = { id: K.DINGE[Math.floor(rnd(L) * K.DINGE.length)].id, s: s };
  L.stat.funde++;
  if (L.tasche.length < K.TASCHE) { L.tasche.push(d); ev.push({ a: 'fund', d: d, x: g.x, y: g.y }); }
  else { var gg = K.dingGold(L, d); L.gold += gg; ev.push({ a: 'fundGold', d: d, gold: gg, x: g.x, y: g.y }); }
}
/* Auftreffen eines Schusses bzw. Blitzes auf ein Ziel (mit allem, was der Turm kann) */
function wirkung(L, g, t, w, ev, faktor, art) {
  var dmg = w.schaden * faktor, krit = w.krit && rnd(L) < w.krit;
  if (krit) { dmg *= 3; ev.push({ a: 'krit', x: g.x, y: g.y }); }
  if (w.bremse && !g.tot) { var b = Math.min(0.75, w.bremse); if (b >= g.bremse) g.bremse = b; g.bremseT = 1.6; }
  if (w.gift && !g.tot) {
    var gd = w.gift * faktor;
    if (g.gift.length < 3) g.gift.push({ d: gd, t: 3, w: w, tid: t ? t.id : 0 });
    else { var mi = 0; for (var i = 1; i < 3; i++) if (g.gift[i].d < g.gift[mi].d) mi = i; if (g.gift[mi].d <= gd) g.gift[mi] = { d: gd, t: 3, w: w, tid: t ? t.id : 0 }; else g.gift[mi].t = 3; }
  }
  if (w.brand && !g.tot) g.brand = { d: dmg * w.brand / 2, t: 2, w: w, tid: t ? t.id : 0 };
  treffe(L, g, dmg, t, w, ev, art);
}
function sprung(L, g0, t, w, ev, faktor) {
  if (!w.sprung) return;
  var schon = [g0], von = g0;
  for (var k = 0; k < w.sprung; k++) {
    var n = naechster(L, von.x, von.y, 1.6, w.luft, schon); if (!n) break;
    schon.push(n); ev.push({ a: 'funke', x0: von.x, y0: von.y, x1: n.x, y1: n.y });
    wirkung(L, n, t, w, ev, faktor * 0.5, 'sprung'); von = n;
  }
}
function naechster(L, x, y, r, luft, schon) {
  var best = null, bd = r * r;
  for (var i = 0; i < L.gegner.length; i++) {
    var g = L.gegner[i]; if (g.tot || (g.luft && !luft) || g.y < -0.6 || schon.indexOf(g) >= 0) continue;
    var dx = g.x - x, dy = g.y - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = g; }
  }
  return best;
}

/* ================= Türme feuern ================= */
function zielSuchen(L, t, w, ohne) {
  var cx = t.x + 0.5, cy = t.y + 0.5, r2 = w.reich * w.reich, best = null, bv = Infinity;
  for (var i = 0; i < L.gegner.length; i++) {
    var g = L.gegner[i]; if (g.tot || (g.luft && !w.luft) || g.y < -0.6 || g === ohne) continue;
    var dx = g.x - cx, dy = g.y - cy, d = dx * dx + dy * dy; if (d > r2) continue;
    var v = t.ziel === 'stark' ? -(g.hp + g.schild) : t.ziel === 'nah' ? d : g.rest;
    if (v < bv) { bv = v; best = g; }
  }
  return best;
}
function feuern(L, t, ev, dt) {
  var w = t.w; if (!w) return;
  t.cd -= dt; if (t.cd > 0) return;
  var g = zielSuchen(L, t, w, null);
  if (!g) { t.cd = 0; return; }
  t.cd += 1 / w.tempo; if (t.cd < 0) t.cd = 0;
  t.dreh = Math.atan2(g.y - (t.y + 0.5), g.x - (t.x + 0.5));
  schuss(L, t, w, g, ev);
  if (w.doppel && rnd(L) < w.doppel) { var g2 = zielSuchen(L, t, w, g) || g; schuss(L, t, w, g2, ev, true); }
}
function schuss(L, t, w, g, ev, zweit) {
  var cx = t.x + 0.5, cy = t.y + 0.5;
  if (w.typ === 'schuss') {
    L.geschosse.push({ x: cx, y: cy, x0: cx, y0: cy, ziel: g, zx: g.x, zy: g.y, v: w.v, t: t, w: w, art: t.art, s: 0, zweit: !!zweit });
    ev.push({ a: 'schuss', t: t, art: t.art });
  } else if (w.typ === 'blitz') {
    var schon = [g], pts = [[cx, cy], [g.x, g.y]], f = 1;
    wirkung(L, g, t, w, ev, 1, 'blitz'); sprung(L, g, t, w, ev, 1);
    var von = g;
    for (var k = 1; k < w.kette; k++) {
      var n = naechster(L, von.x, von.y, 1.7, w.luft, schon); if (!n) break;
      f *= 0.85; schon.push(n); pts.push([n.x, n.y]);
      wirkung(L, n, t, w, ev, f, 'blitz'); von = n;
    }
    ev.push({ a: 'blitz', t: t, art: t.art, pts: pts });
  } else if (w.typ === 'strahl') {
    var pts2 = [[cx, cy], [g.x, g.y]];
    wirkung(L, g, t, w, ev, 1, 'strahl'); sprung(L, g, t, w, ev, 1);
    if (w.kette) {
      var sch = [g], vv = g, ff = 1;
      for (var j = 1; j < w.kette; j++) { var nn = naechster(L, vv.x, vv.y, 2.2, w.luft, sch); if (!nn) break; ff *= 0.8; sch.push(nn); pts2.push([nn.x, nn.y]); wirkung(L, nn, t, w, ev, ff, 'strahl'); vv = nn; }
    }
    ev.push({ a: 'strahl', t: t, art: t.art, pts: pts2 });
  }
}
function geschosseBewegen(L, dt, ev) {
  for (var i = L.geschosse.length - 1; i >= 0; i--) {
    var s = L.geschosse[i], g = s.ziel;
    if (g && !g.tot) { s.zx = g.x; s.zy = g.y; }
    var dx = s.zx - s.x, dy = s.zy - s.y, d = Math.sqrt(dx * dx + dy * dy), st = s.v * dt;
    if (d > st) { s.x += dx / d * st; s.y += dy / d * st; s.s += st; continue; }
    s.x = s.zx; s.y = s.zy; L.geschosse.splice(i, 1);
    var w = s.w;
    if (w.flaeche) {
      var r = w.flaeche, r2 = r * r;
      for (var k = 0; k < L.gegner.length; k++) {
        var gg = L.gegner[k]; if (gg.tot || (gg.luft && !w.luft) || gg.y < -0.6) continue;
        var ex = gg.x - s.x, ey = gg.y - s.y, e = ex * ex + ey * ey; if (e > r2) continue;
        wirkung(L, gg, s.t, w, ev, 1 - 0.4 * Math.sqrt(e) / r, 'schuss');
      }
      if (w.kette) { for (var f = 0; f < w.kette; f++) { var ng = naechster(L, s.x + (rnd(L) - 0.5) * 2, s.y + (rnd(L) - 0.5) * 2, 1.6, w.luft, []); if (ng) { ev.push({ a: 'funke', x0: s.x, y0: s.y, x1: ng.x, y1: ng.y }); wirkung(L, ng, s.t, w, ev, 0.35, 'blitz'); } } }
      ev.push({ a: 'knall', x: s.x, y: s.y, r: r, art: s.art });
    } else if (g && !g.tot) {
      wirkung(L, g, s.t, w, ev, 1, 'schuss'); sprung(L, g, s.t, w, ev, 1);
      ev.push({ a: 'treffer', x: s.x, y: s.y, art: s.art, luft: g.luft });
    } else ev.push({ a: 'treffer', x: s.x, y: s.y, art: s.art, leer: true });
  }
}

/* ================= Ein Schritt ================= */
K.schritt = function (L, dt, ev) {
  if (L.aus) return;
  var n = Math.max(1, Math.ceil(dt / (1 / 30))), h = dt / n;
  for (var k = 0; k < n && !L.aus; k++) teilSchritt(L, h, ev);
};
function teilSchritt(L, dt, ev) {
  L.zeit += dt;
  /* Wellen: Gegner kommen nach Plan */
  for (var a = 0; a < L.aktiv.length; a++) {
    var wl = L.aktiv[a]; wl.zeit += dt;
    while (wl.i < wl.plan.length && wl.plan[wl.i].t <= wl.zeit) {
      var g = neuerGegner(L, wl.plan[wl.i].art, wl.nr); wl.i++; wl.lebend++;
      if (g.boss) ev.push({ a: 'boss', g: g });
    }
  }
  /* Gegner */
  for (var i = 0; i < L.gegner.length; i++) {
    g = L.gegner[i]; if (g.tot) continue;
    g.t += dt; if (g.treffT > 0) g.treffT -= dt;
    if (g.bremseT > 0) { g.bremseT -= dt; if (g.bremseT <= 0) g.bremse = 0; }
    for (var j = g.gift.length - 1; j >= 0; j--) { var gi = g.gift[j]; gi.t -= dt; treffe(L, g, gi.d * dt, turmVon(L, gi.tid), gi.w, ev, 'gift'); if (gi.t <= 0) g.gift.splice(j, 1); if (g.tot) break; }
    if (g.tot) continue;
    if (g.brand) { g.brand.t -= dt; treffe(L, g, g.brand.d * dt, turmVon(L, g.brand.tid), g.brand.w, ev, 'brand'); if (g.brand && g.brand.t <= 0) g.brand = null; if (g.tot) continue; }
    besonders(L, g, dt, ev);
    if (g.tot) continue;
    bewege(L, g, dt, ev);
  }
  /* Türme */
  for (i = 0; i < L.tuerme.length; i++) if (L.tuerme[i].w) feuern(L, L.tuerme[i], ev, dt);
  geschosseBewegen(L, dt, ev);
  /* Aufräumen */
  for (i = L.gegner.length - 1; i >= 0; i--) if (L.gegner[i].tot) L.gegner.splice(i, 1);
  /* fertige Wellen – nicht mehr, wenn die Burg gerade gefallen ist: Läuft der LETZTE Gegner einer Welle durch und kostet das letzte Leben,
     zählt die Welle nicht als geschafft (sonst stünde 🏆 100 auf dem Startbildschirm, obwohl „99 geschafft“, und Welten gingen zu früh auf) */
  for (a = L.aus ? -1 : L.aktiv.length - 1; a >= 0; a--) {
    wl = L.aktiv[a];
    if (wl.i >= wl.plan.length && wl.lebend <= 0) {
      L.aktiv.splice(a, 1);
      var bonus = Math.round(K.goldW(wl.nr) * BAL.bonus * K.STUFEN[L.stufe].gold), zins = 0;
      var zs = K.werkStufe(L.werk, 'zins');
      if (zs && !L.aktiv.length) zins = Math.min(Math.floor(L.gold * zs / 100), Math.round(K.goldW(wl.nr) * 40));
      L.gold += bonus + zins; L.stat.gold += bonus + zins;
      ev.push({ a: 'welleFertig', nr: wl.nr, bonus: bonus, zins: zins });
      if (wl.nr >= K.ZIEL && !L.sieg && !L.aus) {
        L.sieg = true;
        var kr = Math.round(20 * K.STUFEN[L.stufe].kr); L.kristalleNeu += kr;
        ev.push({ a: 'sieg', kristalle: kr });
      }
    }
  }
}
function turmVon(L, id) { for (var i = 0; i < L.tuerme.length; i++) if (L.tuerme[i].id === id) return L.tuerme[i]; return null; }
/* Fähigkeiten der Heiler und Endgegner */
function besonders(L, g, dt, ev) {
  var d = K.GEGNER[g.art];
  if (d && d.heilt) {
    g.heilT -= dt;
    if (g.heilT <= 0) {
      g.heilT = 1;
      for (var i = 0; i < L.gegner.length; i++) {
        var o = L.gegner[i]; if (o.tot || o === g || o.boss) continue;
        var dx = o.x - g.x, dy = o.y - g.y; if (dx * dx + dy * dy > 1.7) continue;
        o.hp = Math.min(o.max, o.hp + o.max * d.heilt);
      }
      ev.push({ a: 'heil', x: g.x, y: g.y });
    }
  }
  if (!g.boss) return;
  var b = K.BOSSE[g.art], anteil = g.hp / g.max;
  if (b.ruf && ((g.phase === 0 && anteil < 0.66) || (g.phase === 1 && anteil < 0.33))) {
    g.phase++;
    for (var k = 0; k < 4; k++) { var n = neuerGegner(L, b.ruf, g.w, g); n.hp = n.max = K.hpW(g.w) * K.STUFEN[L.stufe].hp * 0.8; zaehleDazu(L, g.w); }
    ev.push({ a: 'ruf', g: g });
  }
  if (b.haus) {
    g.hausT += dt;
    var zyk = g.hausT % 7.5;
    var neu = zyk > 5.3;
    if (neu !== g.haus) { g.haus = neu; ev.push({ a: neu ? 'hausZu' : 'hausAuf', g: g }); }
  }
  if (b.selbstHeil) g.hp = Math.min(g.max, g.hp + g.max * b.selbstHeil * dt);
  if (b.sporen) {
    g.sporT += dt;
    if (g.sporT > 5) { g.sporT = 0; for (k = 0; k < 2; k++) { n = neuerGegner(L, b.sporen, g.w, g); n.hp = n.max = K.hpW(g.w) * K.STUFEN[L.stufe].hp * 0.5; zaehleDazu(L, g.w); } ev.push({ a: 'ruf', g: g }); }
  }
  if (b.schildNeu) {
    g.schildT += dt;
    if (g.schildT > 9 && g.schild <= 0) { g.schildT = 0; g.schild = g.schildMax = g.max * b.schildNeu; ev.push({ a: 'schildNeu', g: g }); }
  }
}

/* ================= Speichern / Laden ================= */
K.speicherbar = function (L) {
  return {
    v: 1, welt: L.welt, stufe: L.stufe, welle: L.welle, gold: L.gold, leben: L.leben, lebenMax: L.lebenMax, zs: L.zs, nid: L.nid,
    tuerme: L.tuerme.map(function (t) { return [t.x, t.y, t.art, t.lv, t.st, t.dinge.map(function (d) { return [d.id, d.s]; }), t.ziel, Math.round(t.schaden), t.kills, t.wert, t.frisch ? 1 : 0]; }),
    tasche: L.tasche.map(function (d) { return [d.id, d.s]; }), stat: Object.assign({}, L.stat),   // Kopie – sonst zählt der gemerkte Stand weiter mit
    sieg: L.sieg, aus: L.aus, endlos: L.endlos, auto: L.auto, kristalleNeu: L.kristalleNeu, krBis: L.krBis,
    startBest: L.startBest   // Bestwert der Welt beim Start dieses Laufs (für „neuer Rekord“)
  };
};
K.ausSpeicher = function (o, werk) {
  if (!o || o.v !== 1) return null;
  var L = K.neuerLauf({ welt: o.welt, stufe: o.stufe, werk: werk, seed: o.zs });
  L.welle = o.welle; L.gold = o.gold; L.leben = o.leben; L.lebenMax = o.lebenMax || L.lebenMax; L.zs = o.zs >>> 0; L.nid = o.nid || 1;
  L.stat = Object.assign(L.stat, o.stat || {}); L.sieg = !!o.sieg; L.aus = !!o.aus; L.endlos = !!o.endlos; L.auto = !!o.auto; L.kristalleNeu = o.kristalleNeu || 0;
  L.krBis = typeof o.krBis === 'number' ? o.krBis : (o.welle || 0) - (o.welle || 0) % 10;   // ältere Stände: alle Endgegner bis zur gespeicherten Welle gelten als bezahlt
  if (typeof o.startBest === 'number') L.startBest = o.startBest;
  L.tasche = (o.tasche || []).filter(function (d) { return K.dingDef(d[0]); }).map(function (d) { return { id: d[0], s: d[1] }; });
  (o.tuerme || []).forEach(function (a) {
    if (!K.artDef(a[2]) || L.feld[idx(a[0], a[1])] !== -1) return;
    var t = neuerTurm(L, a[0], a[1], a[2]); t.lv = a[3]; t.st = a[4]; t.frisch = !!a[10];   // seit der letzten Welle gebaut → Verkaufen gibt weiter alles zurück
    t.dinge = (a[5] || []).filter(function (d) { return K.dingDef(d[0]); }).map(function (d) { return { id: d[0], s: d[1] }; });
    t.ziel = a[6] || 'vorne'; t.schaden = a[7] || 0; t.kills = a[8] || 0; t.wert = a[9] || K.preis(L, 'mauer', 0);
  });
  L.nid = Math.max(L.nid, L.tuerme.length + 2);
  K.wege(L); L.tuerme.forEach(function (t) { K.neuWerte(L, t); });
  return L;
};

/* ================= Übungs-Spieler (für die Balance-Messung in sim.html) =================
   Baut ein Schlangen-Labyrinth, setzt die Türme auf die Labyrinth-Wände, rüstet auf, verschmilzt und legt Gegenstände an. */
K.botPlan = function () {
  var c = [];
  [2, 4, 6, 8, 10].forEach(function (y, k) {
    for (var x = 0; x < B - 1; x++) c.push([k % 2 ? x + 1 : x, y]);
  });
  /* Türme zuerst nahe der Mitte (sie decken die meisten Gänge ab) */
  c.sort(function (a, b) { return (Math.abs(a[0] - 4) + Math.abs(a[1] - 6) * 0.6) - (Math.abs(b[0] - 4) + Math.abs(b[1] - 6) * 0.6); });
  return c;
};
/* Labyrinth-Tipp für Anfänger: welche Mauer-Reihe quer übers Feld (Lücke links oder rechts) macht den Weg jetzt am längsten?
   So entsteht nach und nach eine Schlangenlinie – passend zu den Mauern, die schon stehen.
   Gibt die noch freien Felder dieser Reihe zurück (nur solche, die den Weg zusammen nicht zumachen) und wie viele Felder
   der Weg dadurch länger wird – oder null, wenn keine Reihe mindestens 2 Felder Umweg bringt.
   (Gemessen mit einem Spieler, der nur den Tipps folgt, 6 Welten × 3 Stufen × 8 Sorten Anfangs-Mauern: gut 10 % mehr Wellen,
   auf „Gemütlich“ fast immer gewonnen, auf „Normal“ meist 10–30 Wellen weiter.)
   nurY/nurSeite: nur diese eine Reihe prüfen (eine angefangene Reihe soll stehen bleiben, statt dass plötzlich eine andere leuchtet). */
K.labyrinthReihe = function (L, nurY, nurSeite) {
  var start = idx(EX, 0), d0 = L.dist[start]; if (!isFinite(d0)) return null;
  var best = null, feld = new Int16Array(L.feld.length), dist = new Float32Array(B * H);
  for (var y = 1; y < H - 1; y++) for (var seite = 0; seite < 2; seite++) {
    if ((nurY !== undefined && y !== nurY) || (nurSeite !== undefined && seite !== nurSeite)) continue;
    feld.set(L.feld); var z = [];
    for (var x0 = 0; x0 < B - 1; x0++) {
      var x = seite ? x0 + 1 : x0, i = idx(x, y);
      if (feld[i] !== -1) continue;
      feld[i] = 9999; bfs(L, feld, dist);
      if (!isFinite(dist[start])) { feld[i] = -1; continue; }
      z.push([x, y]);
    }
    if (!z.length) continue;
    bfs(L, feld, dist); var g = dist[start] - d0;
    if (g >= 2 && (!best || g > best.umweg || (g === best.umweg && Math.abs(y - 6) < Math.abs(best.y - 6)))) best = { zellen: z, umweg: g, y: y, seite: seite };
  }
  return best;
};
var BOTARTEN = ['pfeil', 'kanone', 'frost', 'pfeil', 'blitz', 'kanone', 'gift', 'strahl', 'pfeil', 'blitz', 'gift', 'kanone', 'strahl'];
K.botZug = function (L, schlau) {
  var plan = K.botPlan(), tuerme = L.tuerme.filter(function (t) { return t.art !== 'mauer'; });
  var wunsch = Math.min(plan.length, 3 + Math.floor(L.welle * 0.55));
  for (var s = 0; s < 3000; s++) {
    var getan = false;
    tuerme = L.tuerme.filter(function (t) { return t.art !== 'mauer'; });
    /* 1. Labyrinth fertig machen (Mauern) */
    for (var i = 0; i < plan.length; i++) {
      if (!K.turmBei(L, plan[i][0], plan[i][1]) && !K.bauSperre(L, plan[i][0], plan[i][1]) && L.gold >= K.preis(L, 'mauer', 0)) { K.bauen(L, plan[i][0], plan[i][1], 'mauer'); getan = true; break; }
    }
    if (getan) continue;
    /* 2. genug Türme? Mauern zu Türmen machen */
    if (tuerme.length < wunsch) {
      var art = BOTARTEN[tuerme.length % BOTARTEN.length];
      for (i = 0; i < plan.length; i++) {
        var t = K.turmBei(L, plan[i][0], plan[i][1]);
        if (t && t.art === 'mauer') { if (L.gold >= K.umbauPreis(L, art)) { K.umbauen(L, t, art); getan = true; } break; }
      }
      if (getan) continue;
      if (L.gold < 60) break;
    }
    /* 3. verschmelzen */
    if (schlau) for (i = 0; i < tuerme.length && !getan; i++) {
      var pa = K.partner(L, tuerme[i]);
      if (pa.length && L.gold >= K.verschmelzPreis(L)) { K.verschmelzen(L, tuerme[i], pa[0].p); getan = true; }
    }
    if (getan) continue;
    /* 4. billigste Aufwertung */
    var best = null, bp = Infinity;
    tuerme.forEach(function (t) { var p = K.aufwertPreis(L, t); if (p && p < bp) { bp = p; best = t; } });
    if (best && L.gold >= bp) { K.aufwerten(L, best); getan = true; }
    if (!getan) break;
  }
  /* Gegenstände: bestes Stück an den stärksten Turm ohne Gegenstand */
  if (schlau) for (var k = 0; k < 6 && L.tasche.length; k++) {
    var frei = L.tuerme.filter(function (t) { return K.platzZahl(t) > t.dinge.length; }).sort(function (a, b) { return K.dps(b) - K.dps(a); });
    if (!frei.length) break;
    var bi = 0; for (i = 1; i < L.tasche.length; i++) if (L.tasche[i].s > L.tasche[bi].s) bi = i;
    K.anlegen(L, frei[0], bi);
  }
};
/* ganzer Lauf mit dem Übungs-Spieler: gibt Welle und Leben zurück */
K.simLauf = function (o) {
  var L = K.neuerLauf({ welt: o.welt || 0, stufe: o.stufe === undefined ? 1 : o.stufe, werk: o.werk || {}, seed: o.seed || 7 }), ev = [], verlauf = [];
  var bis = o.bis || 100;
  while (!L.aus && L.welle < bis) {
    K.botZug(L, o.schlau !== false);
    K.welleStarten(L, ev);
    var t = 0;
    while (L.aktiv.length && !L.aus && t < 600) { K.schritt(L, 0.1, ev); t += 0.1; ev.length = 0; }
    verlauf.push({ w: L.welle, leben: L.leben, gold: L.gold, tuerme: L.tuerme.length });
  }
  return { welle: L.welle, leben: L.leben, lebenMax: L.lebenMax, aus: L.aus, verlauf: verlauf, L: L };
};

window.TurmKern = K;
})();
/* 🏰 Turmwacht – Teil 2: Welt (3D-Bild mit three.js)
   Ein Spielbrett wie eine kleine Insel: Kästchen-Feld auf einem Sockel, rundherum eine eigene Landschaft je Welt
   (Wiese, Wüste, Schnee, Pilzwald, Feuerberg, Sternenreich), oben das Tor, aus dem die Gegner kommen, unten die Burg.
   Türme und Gegner sind Sammel-Formen (wenige Zeichenaufrufe, flüssig auch am Handy). Zahlen und Balken malt eine 2D-Ebene. */
(function () {
'use strict';
var T, K, PI = Math.PI, B, H;
var SCHRIFT = '"SpielSchrift", ui-rounded, "Nunito", "Segoe UI", system-ui, sans-serif';

function px(x) { return x - B / 2; }          /* Feld-x → 3D-x */
function pz(y) { return y - H / 2; }          /* Feld-y → 3D-z */
function zufallsQuelle(s) { s = s >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function hash(n) { n = Math.imul(n ^ 0x9e3779b9, 2654435761) >>> 0; n ^= n >>> 15; return (n % 10000) / 10000; }
/* gut gemischter Zufall je Feld (hash oben ist bei kleinen Zahlen ungleichmäßig) */
function hash2(n) { n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n ^= n >>> 16; return (n >>> 0) / 4294967296; }

/* ================= Farbwelten ================= */
var THEMEN = [
  { /* Blumenwiese */ himmel: ['#5fb4ff', '#a8dcff', '#fff1d0'], nebel: 0xbfe4ff, licht: [0xffffff, 0x4a6a2a, 1.7], sonne: [0xfff0d8, 2.5],
    feld: ['#a4e27a', '#94d86a'], fuge: 'rgba(40,90,20,.3)', detail: 'gras', rahmen: 0x7a5a3a, erde: ['#8c5d3b', '#6b4428', '#a5764e'],
    boden: ['#4f9a36', '#3f8a2c'], deko: 'wiese', luft: 'pollen', weg: 0xfff3a8, portal: 0x8a5cff, kappe: 0x3f8f2a, fels: 0x9a948a,
    gTon: { krabbler: 0x2fae4a, heiler: 0x6ccf3a } },   // Grün auf hellem Gras: etwas tiefer, sonst blass
  { /* Sonnenwüste */ himmel: ['#ffb46a', '#ffd9a0', '#fff4dc'], nebel: 0xffe2b8, licht: [0xfff4e0, 0x8a5a2a, 1.6], sonne: [0xffe2b0, 2.7],
    feld: ['#f3cf8e', '#e8c07a'], fuge: 'rgba(140,90,30,.3)', detail: 'sand', rahmen: 0x9a6a3a, erde: ['#c48a4e', '#a06a36', '#d8a466'],
    boden: ['#e9c27c', '#d9ad66'], deko: 'wueste', luft: 'staub', weg: 0xfff8e0, portal: 0xff7a2a, kappe: 0xc98a4e, fels: 0xa86a42,
    gTon: { flitzer: 0xdcd000 } },   // Sonnengelb verschwamm mit dem Sand → Zitronengelb (bleibt „gelb = flink“)
  { /* Frostgipfel */ himmel: ['#7aa8e0', '#bcd8f6', '#f2f8ff'], nebel: 0xd8e8fa, licht: [0xf0f6ff, 0x4a5a7a, 1.8], sonne: [0xeef6ff, 2.3],
    feld: ['#b9d6f0', '#a9cbea'], fuge: 'rgba(60,100,160,.35)', detail: 'schnee', rahmen: 0x6a7a9a, erde: ['#8a9ab8', '#6a7a98', '#a8b8d0'],
    boden: ['#f4f8ff', '#e0ecf8'], deko: 'frost', luft: 'schnee', weg: 0x7ad8ff, portal: 0x4ab8ff, kappe: 0xf6fbff, fels: 0x7a8aa8 },
  { /* Pilzwald */ himmel: ['#1a2a4a', '#2a4a5a', '#4a6a5a'], nebel: 0x24404a, licht: [0xc8e8ff, 0x1a2a1a, 1.25], sonne: [0xd8e8ff, 1.5],
    feld: ['#3f6a48', '#355e3e'], fuge: 'rgba(10,30,15,.45)', detail: 'moos', rahmen: 0x4a3a2a, erde: ['#4a3a2a', '#3a2a1e', '#5a4a36'],
    boden: ['#2f5236', '#27462e'], deko: 'pilze', luft: 'gluehwuermchen', weg: 0x8affc8, portal: 0x5affb0, kappe: 0x3a8a52, fels: 0x5a6a5a, nacht: true },
  { /* Feuerberg */ himmel: ['#2a0e0a', '#6a1e10', '#c8501e'], nebel: 0x5a2010, licht: [0xffd8c0, 0x3a1008, 1.35], sonne: [0xffc8a0, 1.9],
    feld: ['#5a4440', '#4c3834'], fuge: 'rgba(255,110,20,.2)', detail: 'lava', rahmen: 0x2a1a16, erde: ['#3a2622', '#2a1a16', '#4a322c'],
    boden: ['#3a2a26', '#30221e'], deko: 'lava', luft: 'glut', weg: 0xffb04a, portal: 0xff4a1a, kappe: 0x5a3228, fels: 0x2e2422, nacht: true },
  { /* Sternenreich */ himmel: ['#0a0a2a', '#1a1a4a', '#3a2a6a'], nebel: 0x1a1640, licht: [0xd8d0ff, 0x1a1030, 1.4], sonne: [0xe8e0ff, 1.8],
    feld: ['#3a3a7a', '#323270'], fuge: 'rgba(180,160,255,.35)', detail: 'sterne', rahmen: 0x2a2450, erde: ['#3a3068', '#2a2250', '#4a3e80'],
    boden: ['#22204a', '#1c1a40'], deko: 'sterne', luft: 'funkeln', weg: 0xffe9a8, portal: 0xd08cff, kappe: 0xb8a8ff, fels: 0x5a5490, nacht: true }
];
/* Türme: Farbe je Sorte (Band am Sockel, Schüsse, Funken) */
var TFARBE = { pfeil: 0x4fc95a, kanone: 0xff6a3a, frost: 0x5fd8ff, blitz: 0xffd23f, gift: 0xb35cff, strahl: 0xfff0a0,
  eispfeil: 0x8fe8ff, donner: 0xffe66a, stachel: 0x9a6aff, saeure: 0x9aff4a, gletscher: 0xa8f0ff, polar: 0x7ac8ff, frostgift: 0xc8a8ff,
  meteor: 0xff8a2a, sturmauge: 0xfff27a, sonnen: 0xffe08a, sumpf: 0x8aff6a, mondlicht: 0xd8e8ff, vulkan: 0xff5a1a, pfeilregen: 0x7adf6a, giftstrahl: 0x6aff9a };
/* Farbe der leuchtenden Begleit-Kugel eines Super-Turms (zweite Zutat) */
var BEGL_FARBE = { blitz: 0xfff07a, gift: 0xc07aff, strahl: 0xfff4c8 };
/* Gegner: feste Farbe je Sorte – man lernt schnell: gelb = flink, grau = Panzer */
var GFARBE = { krabbler: 0x6ee07a, flitzer: 0xffd23f, panzer: 0x9a8f86, flieger: 0xffa82e, teiler: 0xff7ab8, klein: 0xff9fd2, schild: 0x6aa8ff, heiler: 0xb8ff8a, riese: 0x9a8270 };
var GGROESSE = { krabbler: 1, flitzer: 0.82, panzer: 1.05, flieger: 0.85, teiler: 1.05, klein: 0.6, schild: 0.98, heiler: 1, riese: 1.65 };

/* ================= Malen (Texturen, nichts geladen) ================= */
function leinwand(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { willReadFrequently: true }); return c; }
function texAus(c, rep, srgb) {
  var t = new T.CanvasTexture(c);
  if (srgb !== false) t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]);
  t.anisotropy = 4; return t;
}
function flecken(x, w, h, n, R, farben, a0, a1, gr) {
  for (var i = 0; i < n; i++) {
    var p0 = R() * w, p1 = R() * h, r = (0.3 + R()) * (gr || w / 18);
    x.globalAlpha = a0 + R() * (a1 - a0); x.fillStyle = farben[Math.floor(R() * farben.length)];
    x.beginPath(); x.arc(p0, p1, r, 0, PI * 2); x.fill();
  }
  x.globalAlpha = 1;
}
function steinTex() {
  var c = leinwand(256, 256), x = c.getContext('2d'), R = zufallsQuelle(11);
  x.fillStyle = '#d9d4cc'; x.fillRect(0, 0, 256, 256);
  flecken(x, 256, 256, 90, R, ['#ffffff', '#b9b0a4', '#a39a8e'], 0.08, 0.22);
  for (var i = 0; i < 1600; i++) { x.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(60,50,40,.2)'; x.fillRect(R() * 256, R() * 256, 1.5, 1.5); }
  /* Mauerfugen: Steinreihen */
  x.strokeStyle = 'rgba(70,60,50,.35)'; x.lineWidth = 3;
  for (var r = 0; r < 4; r++) {
    x.beginPath(); x.moveTo(0, r * 64 + 1); x.lineTo(256, r * 64 + 1); x.stroke();
    for (var k = 0; k < 4; k++) { var sx = k * 64 + (r % 2) * 32; x.beginPath(); x.moveTo(sx, r * 64); x.lineTo(sx, r * 64 + 64); x.stroke(); }
  }
  return texAus(c, [1, 1]);
}
function glanzTex() {
  var c = leinwand(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.75)'); g.addColorStop(0.6, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}
function himmelTex(th) {
  var c = leinwand(4, 256), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, th.himmel[0]); g.addColorStop(0.55, th.himmel[1]); g.addColorStop(1, th.himmel[2]);
  x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
/* das Spielfeld: Kästchen im Schachbrett, Fugen dazwischen, kleine Einzelheiten je Welt */
function feldTex(th, felsen) {
  var Z = 64, c = leinwand(B * Z, H * Z), x = c.getContext('2d'), R = zufallsQuelle(31);
  var e = null, risse = [], sporen = [];
  if (th.detail === 'lava' || th.detail === 'moos') { e = leinwand(B * Z, H * Z); }
  for (var j = 0; j < H; j++) for (var i = 0; i < B; i++) {
    var f = th.feld[(i + j) % 2], x0 = i * Z, y0 = j * Z;
    x.fillStyle = f; x.fillRect(x0, y0, Z, Z);
    /* weicher Glanz oben links, Schatten unten rechts – jedes Kästchen wirkt wie eine Fliese */
    var g = x.createLinearGradient(x0, y0, x0 + Z, y0 + Z);
    g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.1)');
    x.fillStyle = g; x.fillRect(x0, y0, Z, Z);
    x.save(); x.beginPath(); x.rect(x0, y0, Z, Z); x.clip();
    var n, k;
    if (th.detail === 'gras') {
      for (k = 0; k < 26; k++) { var gx = x0 + R() * Z, gy = y0 + R() * Z; x.strokeStyle = R() < 0.5 ? 'rgba(40,110,30,.45)' : 'rgba(190,240,140,.45)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + (R() - 0.5) * 4, gy - 4 - R() * 5); x.stroke(); }
      if (R() < 0.22) { var bf = ['#ffffff', '#ffe14a', '#ff8ac8', '#b48aff'][Math.floor(R() * 4)], bx = x0 + 10 + R() * (Z - 20), by = y0 + 10 + R() * (Z - 20); for (n = 0; n < 5; n++) { x.fillStyle = bf; x.beginPath(); x.arc(bx + Math.cos(n * 1.26) * 3, by + Math.sin(n * 1.26) * 3, 2.4, 0, PI * 2); x.fill(); } x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(bx, by, 1.8, 0, PI * 2); x.fill(); }
    } else if (th.detail === 'sand') {
      x.strokeStyle = 'rgba(170,120,60,.22)'; x.lineWidth = 2;
      for (k = 0; k < 3; k++) { var sy = y0 + 12 + k * 18 + R() * 6; x.beginPath(); x.moveTo(x0, sy); x.bezierCurveTo(x0 + Z * 0.3, sy - 5, x0 + Z * 0.7, sy + 5, x0 + Z, sy); x.stroke(); }
      for (k = 0; k < 6; k++) { x.fillStyle = R() < 0.5 ? 'rgba(150,100,50,.35)' : 'rgba(255,240,210,.5)'; x.beginPath(); x.arc(x0 + R() * Z, y0 + R() * Z, 1 + R() * 1.6, 0, PI * 2); x.fill(); }
    } else if (th.detail === 'schnee') {
      /* Eisfliese: hellere Wolken im Eis, feine weiße Risse, hier und da ein Schneerest, Glitzerpunkte */
      for (k = 0; k < 6; k++) { x.fillStyle = 'rgba(230,245,255,.22)'; x.beginPath(); x.arc(x0 + R() * Z, y0 + R() * Z, 5 + R() * 9, 0, PI * 2); x.fill(); }
      if (R() < 0.5) { x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.2; x.beginPath(); var ix = x0 + 8 + R() * (Z - 16), iy = y0 + 8 + R() * (Z - 16); x.moveTo(ix, iy); for (k = 0; k < 3; k++) { ix += (R() - 0.5) * 30; iy += (R() - 0.5) * 30; x.lineTo(ix, iy); } x.stroke(); }
      if (R() < 0.3) { x.fillStyle = 'rgba(255,255,255,.85)'; var sx = x0 + R() * Z, sy2 = y0 + R() * Z; for (k = 0; k < 4; k++) { x.beginPath(); x.arc(sx + (R() - 0.5) * 12, sy2 + (R() - 0.5) * 8, 3 + R() * 4, 0, PI * 2); x.fill(); } }
      for (k = 0; k < 8; k++) { x.fillStyle = 'rgba(255,255,255,.95)'; x.fillRect(x0 + R() * Z, y0 + R() * Z, 1.5, 1.5); }
    } else if (th.detail === 'moos') {
      flecken(x, Z, Z, 0, R, [], 0, 0);
      for (k = 0; k < 14; k++) { x.fillStyle = R() < 0.5 ? 'rgba(20,50,25,.4)' : 'rgba(120,200,120,.25)'; x.beginPath(); x.arc(x0 + R() * Z, y0 + R() * Z, 2 + R() * 5, 0, PI * 2); x.fill(); }
      /* Leucht-Sporen: kleine Punkte im Moos, die über die Leucht-Karte sanft glimmen (Zauberwald) */
      n = R() < 0.55 ? 1 + Math.floor(R() * 3) : 0;
      for (k = 0; k < n; k++) {
        var sx3 = x0 + 8 + R() * (Z - 16), sy3 = y0 + 8 + R() * (Z - 16), sf = R() < 0.7 ? '#7affc0' : R() < 0.6 ? '#6ad0ff' : '#ff9ae0', sr = 1.4 + R() * 1.6;
        x.fillStyle = sf; x.beginPath(); x.arc(sx3, sy3, sr, 0, PI * 2); x.fill();
        sporen.push([sx3, sy3, sr, sf]);
      }
    } else if (th.detail === 'lava') {
      for (k = 0; k < 12; k++) { x.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.25)' : 'rgba(120,100,95,.25)'; x.beginPath(); x.arc(x0 + R() * Z, y0 + R() * Z, 2 + R() * 5, 0, PI * 2); x.fill(); }
      /* hier und da ein Riss, in dem die Glut durchscheint (leuchtet über die Glut-Karte) – sparsam, sonst sieht es aus wie lauter Pfeile */
      if (R() < 0.16) {
        var rp = [[x0 + 10 + R() * (Z - 20), y0 + 10 + R() * (Z - 20)]];
        for (k = 0; k < 3; k++) { var lp = rp[rp.length - 1]; rp.push([Math.max(x0 + 5, Math.min(x0 + Z - 5, lp[0] + (R() - 0.5) * 28)), Math.max(y0 + 5, Math.min(y0 + Z - 5, lp[1] + (R() - 0.5) * 28))]); }
        x.strokeStyle = 'rgba(25,10,6,.85)'; x.lineWidth = 3; x.lineJoin = 'round'; x.beginPath();
        rp.forEach(function (p, q) { if (q) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.stroke();
        risse.push(rp);
      }
    } else if (th.detail === 'sterne') {
      for (k = 0; k < 7; k++) { x.fillStyle = 'rgba(255,255,255,' + (0.4 + R() * 0.6) + ')'; x.beginPath(); x.arc(x0 + R() * Z, y0 + R() * Z, 0.6 + R() * 1.2, 0, PI * 2); x.fill(); }
      var gr = x.createRadialGradient(x0 + Z / 2, y0 + Z / 2, 2, x0 + Z / 2, y0 + Z / 2, Z * 0.7); gr.addColorStop(0, 'rgba(160,140,255,.18)'); gr.addColorStop(1, 'rgba(160,140,255,0)'); x.fillStyle = gr; x.fillRect(x0, y0, Z, Z);
    }
    x.restore();
  }
  /* Fugen */
  x.strokeStyle = th.fuge; x.lineWidth = th.detail === 'lava' ? 3 : 2;
  for (i = 0; i <= B; i++) { x.beginPath(); x.moveTo(i * Z, 0); x.lineTo(i * Z, H * Z); x.stroke(); }
  for (j = 0; j <= H; j++) { x.beginPath(); x.moveTo(0, j * Z); x.lineTo(B * Z, j * Z); x.stroke(); }
  if (e && th.detail === 'moos') {
    var mx2 = e.getContext('2d'); mx2.fillStyle = '#000'; mx2.fillRect(0, 0, B * Z, H * Z);
    sporen.forEach(function (s) { mx2.shadowColor = s[3]; mx2.shadowBlur = 7; mx2.fillStyle = s[3]; mx2.beginPath(); mx2.arc(s[0], s[1], s[2] + 0.6, 0, PI * 2); mx2.fill(); });
  } else if (e) {
    var ex = e.getContext('2d'); ex.fillStyle = '#000'; ex.fillRect(0, 0, B * Z, H * Z);
    /* Fugen nur sanft glühen lassen (sonst wirkt es wie ein Neon-Gitter), die Risse bleiben hell */
    ex.strokeStyle = '#4a1c06'; ex.lineWidth = 2; ex.shadowColor = '#8a3a10'; ex.shadowBlur = 3;
    for (i = 0; i <= B; i++) { ex.beginPath(); ex.moveTo(i * Z, 0); ex.lineTo(i * Z, H * Z); ex.stroke(); }
    for (j = 0; j <= H; j++) { ex.beginPath(); ex.moveTo(0, j * Z); ex.lineTo(B * Z, j * Z); ex.stroke(); }
    ex.strokeStyle = '#ffa03a'; ex.lineWidth = 1.6; ex.lineJoin = 'round'; ex.shadowBlur = 5;
    risse.forEach(function (rp) { ex.beginPath(); rp.forEach(function (p, q) { if (q) ex.lineTo(p[0], p[1]); else ex.moveTo(p[0], p[1]); }); ex.stroke(); });
  }
  /* Tor und Burg-Kästchen leicht hervorgehoben */
  [[K.EX, 0], [K.AX, H - 1]].forEach(function (p) { x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(p[0] * Z + 3, p[1] * Z + 3, Z - 6, Z - 6); });
  var t = texAus(c, null); t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
  return { map: t, glut: e ? (function () { var tt = texAus(e, null); tt.wrapS = tt.wrapT = T.ClampToEdgeWrapping; return tt; })() : null,
           glutFarbe: th.detail === 'moos' ? 0xffffff : 0xff6a1a, glutStark: th.detail === 'moos' ? 1.1 : 1.4 };
}
function erdTex(th) {
  var c = leinwand(256, 128), x = c.getContext('2d'), R = zufallsQuelle(5);
  var g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, th.erde[2]); g.addColorStop(0.18, th.erde[0]); g.addColorStop(1, th.erde[1]);
  x.fillStyle = g; x.fillRect(0, 0, 256, 128);
  for (var i = 0; i < 60; i++) { x.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.12)'; x.beginPath(); x.ellipse(R() * 256, 20 + R() * 108, 3 + R() * 9, 2 + R() * 5, 0, 0, PI * 2); x.fill(); }
  x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 2;
  for (i = 0; i < 3; i++) { var y = 40 + i * 28; x.beginPath(); x.moveTo(0, y); for (var k = 1; k <= 8; k++) x.lineTo(k * 32, y + (R() - 0.5) * 8); x.stroke(); }
  return texAus(c, [6, 1]);
}
function bodenTex(th) {
  var c = leinwand(256, 256), x = c.getContext('2d'), R = zufallsQuelle(23);
  x.fillStyle = th.boden[1]; x.fillRect(0, 0, 256, 256);
  flecken(x, 256, 256, 70, R, [th.boden[0], th.boden[1], 'rgba(0,0,0,.4)', 'rgba(255,255,255,.4)'], 0.06, 0.25, 22);
  for (var i = 0; i < 1500; i++) { x.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.12)'; x.fillRect(R() * 256, R() * 256, 2, 2); }
  return texAus(c, [10, 10]);
}
/* Pfeile für die leuchtende Spur (wandern Richtung Burg) */
function spurTex() {
  var c = leinwand(64, 32), x = c.getContext('2d');
  x.clearRect(0, 0, 64, 32);
  x.strokeStyle = 'rgba(255,255,255,1)'; x.lineWidth = 6; x.lineCap = 'round'; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(22, 7); x.lineTo(36, 16); x.lineTo(22, 25); x.stroke();
  var t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.wrapT = T.ClampToEdgeWrapping; return t;
}
function wirbelTex() {
  var c = leinwand(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 5; x.lineCap = 'round';
  for (var k = 0; k < 4; k++) { x.beginPath(); for (var a = 0; a < 5; a += 0.1) { var r = 6 + a * 11, w = a + k * PI / 2; if (a === 0) x.moveTo(64 + Math.cos(w) * r, 64 + Math.sin(w) * r); else x.lineTo(64 + Math.cos(w) * r, 64 + Math.sin(w) * r); } x.stroke(); }
  return new T.CanvasTexture(c);
}
function streifenTex() {
  var c = leinwand(64, 64), x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#3a2a1a'; for (var i = 0; i < 3; i++) x.fillRect(i * 22 + 4, 0, 9, 64);
  return texAus(c, [1, 1]);
}
function punkteTex() {
  var c = leinwand(256, 128), x = c.getContext('2d'), R = zufallsQuelle(3);
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#ffffff';
  for (var i = 0; i < 14; i++) { x.fillStyle = 'rgba(255,255,255,1)'; }
  var t = texAus(c, [1, 1]); return t;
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
  var g = new T.ExtrudeGeometry(s, { depth: Math.max(0.01, h - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 5 });
  g.rotateX(-PI / 2); g.translate(0, b, 0);
  boxUV(g, 1 / Math.max(w, d));
  return g;
}
/* Rahmen ums Spielfeld: abgerundete Platte mit rechteckigem Loch */
function rahmenForm(w, d, r, iw, id, h, b) {
  function rund(s, x, y, W, D, rr) {
    s.moveTo(x + rr, y); s.lineTo(x + W - rr, y); s.quadraticCurveTo(x + W, y, x + W, y + rr); s.lineTo(x + W, y + D - rr);
    s.quadraticCurveTo(x + W, y + D, x + W - rr, y + D); s.lineTo(x + rr, y + D); s.quadraticCurveTo(x, y + D, x, y + D - rr);
    s.lineTo(x, y + rr); s.quadraticCurveTo(x, y, x + rr, y);
  }
  var s = new T.Shape(); rund(s, -w / 2 + b, -d / 2 + b, w - 2 * b, d - 2 * b, Math.max(0.01, r - b));
  var loch = new T.Path(); rund(loch, -iw / 2 - b, -id / 2 - b, iw + 2 * b, id + 2 * b, 0.06); s.holes.push(loch);
  var g = new T.ExtrudeGeometry(s, { depth: Math.max(0.01, h - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 6 });
  g.rotateX(-PI / 2); g.translate(0, b, 0);
  boxUV(g, 1 / 2.5);
  return g;
}
/* Teile mit fester Farbe (Ecken-Farben) zu einer Form zusammenlegen */
function farbig(g, farbe) {
  g = g.index ? g.toNonIndexed() : g;
  var n = g.attributes.position.count, c = new T.Color(farbe), a = new Float32Array(n * 3);
  for (var i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new T.BufferAttribute(a, 3));
  if (!g.attributes.uv) { var uv = new Float32Array(n * 2); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); }
  return g;
}
function zusammen(geos) {
  var teile = geos.map(function (g) { return g.index ? g.toNonIndexed() : g; }), n = 0;
  teile.forEach(function (g) { n += g.attributes.position.count; });
  var mitUV = teile.every(function (g) { return g.attributes.uv; }), mitF = teile.every(function (g) { return g.attributes.color; });
  var pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = mitUV ? new Float32Array(n * 2) : null, col = mitF ? new Float32Array(n * 3) : null, o = 0;
  teile.forEach(function (g) {
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    if (uv) uv.set(g.attributes.uv.array, o * 2); if (col) col.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count;
  });
  var e = new T.BufferGeometry(); e.setAttribute('position', new T.BufferAttribute(pos, 3)); e.setAttribute('normal', new T.BufferAttribute(nor, 3));
  if (uv) e.setAttribute('uv', new T.BufferAttribute(uv, 2)); if (col) e.setAttribute('color', new T.BufferAttribute(col, 3));
  return e;
}
function felsForm(seed, det) {
  var g = new T.IcosahedronGeometry(1, det === undefined ? 1 : det), p = g.attributes.position, R = zufallsQuelle(seed), off = {};
  for (var i = 0; i < p.count; i++) {
    var key = Math.round(p.getX(i) * 100) + ',' + Math.round(p.getY(i) * 100) + ',' + Math.round(p.getZ(i) * 100);
    if (off[key] === undefined) off[key] = 0.78 + R() * 0.4;
    var f = off[key]; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.85, p.getZ(i) * f);
  }
  g.computeVertexNormals(); boxUV(g, 0.5);
  return g;
}
function drehe(g, rx, ry, rz) { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); return g; }
function schiebe(g, x, y, z) { g.translate(x, y, z); return g; }
function kugel(r, a, b) { return new T.SphereGeometry(r, a || 18, b || 12); }
function zyl(r0, r1, h, n) { return new T.CylinderGeometry(r0, r1, h, n || 16); }

/* ===== Sockel (Stein) je Stufe ===== */
/* Sockelhöhe je Stufe – schon Stufe 1 überragt die Mauer (≈0,5), sonst wirkt der neue Turm wie ein Stumpf */
var SOCKEL_H = [0.54, 0.66, 0.78, 0.9], SUPER_H = 0.98;
/* Mauer-Körper (darauf die Kappe, 0,08 dick): Oberkante MAUER_H + 0,04 */
var MAUER_H = 0.34;
function sockelForm(h) {
  var p = [[0, 0], [0.43, 0], [0.45, 0.035], [0.42, 0.075], [0.355, 0.11], [0.34, h - 0.07], [0.385, h - 0.05], [0.39, h - 0.01], [0.36, h], [0, h]];
  var g = new T.LatheGeometry(p.map(function (q) { return new T.Vector2(q[0], q[1]); }), 24);
  boxUV(g, 1.6); return g;
}
/* ===== kleiner goldener Stern (kreiste früher um Türme mit ★ – seit 13.12. ruht die Zahl als Schildchen, die Form bleibt vorrätig) ===== */
function sternForm() {
  var s = new T.Shape(), ra = 0.085, ri = 0.037;
  for (var i = 0; i < 10; i++) { var r = i % 2 ? ri : ra, w = PI / 2 + i * PI / 5; if (i) s.lineTo(Math.cos(w) * r, Math.sin(w) * r); else s.moveTo(Math.cos(w) * r, Math.sin(w) * r); }
  var g = new T.ExtrudeGeometry(s, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1 });
  g.translate(0, 0, -0.012); return g;
}
/* ===== Köpfe der Türme (Blickrichtung +x) ===== */
function kopfFormen() {
  var F = {};
  /* Pfeilturm: Armbrust auf Holzteller */
  var holz = 0x8a5a32, dunkel = 0x4a2e18, silber = 0xd8dce0;
  /* von oben gut lesbar: dunkler Bogen auf hellem Teller, kräftiger heller Pfeil, Federn flach (sonst von oben nur ein Strich) */
  var schaft = farbig(schiebe(new T.BoxGeometry(0.46, 0.08, 0.12), 0.02, 0.12, 0), holz);
  var bogen = new T.TorusGeometry(0.22, 0.038, 6, 18, PI * 0.95); bogen.rotateZ(-PI * 0.475); bogen.rotateX(-PI / 2); bogen.translate(0.04, 0.14, 0);
  var sehne = farbig(schiebe(new T.BoxGeometry(0.016, 0.016, 0.44), 0.03, 0.14, 0), 0xf0e8d0);
  var pfeil = farbig(schiebe(drehe(zyl(0.022, 0.022, 0.44, 6), 0, 0, PI / 2), 0.08, 0.18, 0), 0xf2e2c0);
  var spitze = farbig(schiebe(drehe(new T.ConeGeometry(0.05, 0.12, 8), 0, 0, -PI / 2), 0.33, 0.18, 0), silber);
  var feder = farbig(schiebe(new T.BoxGeometry(0.11, 0.008, 0.1), -0.11, 0.2, 0), 0xff4a3a);
  var teller = farbig(schiebe(zyl(0.27, 0.29, 0.06, 20), 0, 0.03, 0), 0xc48c56);
  F.pfeil = { dreh: zusammen([schaft, farbig(bogen, dunkel), sehne, pfeil, spitze, feder]), fest: teller };
  /* Kanone: Eisenkugel mit Rohr und Messingring */
  var eisen = 0x3a3e48, messing = 0xd8a040;
  var turm = farbig(schiebe(kugel(0.19, 20, 14), 0, 0.17, 0), eisen);
  var rohr = farbig(schiebe(drehe(zyl(0.075, 0.09, 0.4, 16), 0, 0, PI / 2), 0.2, 0.2, 0), eisen);
  var mund = farbig(schiebe(drehe(new T.TorusGeometry(0.08, 0.025, 8, 16), 0, PI / 2, 0), 0.4, 0.2, 0), messing);
  var band = farbig(schiebe(drehe(new T.TorusGeometry(0.17, 0.022, 8, 24), PI / 2, 0, 0), 0, 0.14, 0), messing);
  var lafette = farbig(schiebe(zyl(0.24, 0.27, 0.07, 20), 0, 0.035, 0), 0x5a4232);
  F.kanone = { dreh: zusammen([turm, rohr, mund, band]), fest: lafette };
  /* Frostturm: schwebender Eiskristall + kleine Splitter */
  var kr = new T.OctahedronGeometry(0.19, 0); kr.scale(0.85, 1.7, 0.85); kr.translate(0, 0.42, 0);
  var sp = []; for (var i = 0; i < 3; i++) { var s = new T.OctahedronGeometry(0.06, 0); s.scale(0.8, 1.6, 0.8); s.translate(Math.cos(i * 2.094) * 0.27, 0.36, Math.sin(i * 2.094) * 0.27); sp.push(s); }
  var schale = farbig(schiebe(new T.LatheGeometry([[0, 0], [0.24, 0], [0.27, 0.04], [0.22, 0.09], [0, 0.09]].map(function (q) { return new T.Vector2(q[0], q[1]); }), 20), 0, 0, 0), 0x8aa8c8);
  F.frost = { kristall: kr, splitter: zusammen(sp), fest: schale };
  /* Blitzturm: Kupferspule, Messingstab, leuchtende Kugel */
  var kupfer = 0xc8743a, sp2 = [];
  for (i = 0; i < 3; i++) sp2.push(farbig(schiebe(drehe(new T.TorusGeometry(0.15 - i * 0.02, 0.035, 8, 22), PI / 2, 0, 0), 0, 0.08 + i * 0.09, 0), kupfer));
  sp2.push(farbig(schiebe(zyl(0.03, 0.04, 0.42, 10), 0, 0.21, 0), messing));
  sp2.push(farbig(schiebe(zyl(0.2, 0.22, 0.05, 20), 0, 0.025, 0), 0x3a3030));
  F.blitz = { fest: zusammen(sp2), glut: schiebe(kugel(0.1, 18, 12), 0, 0.47, 0) };
  /* Giftturm: Kessel mit blubbernder Brühe */
  var kessel = new T.LatheGeometry([[0, 0.02], [0.14, 0.02], [0.24, 0.08], [0.27, 0.18], [0.25, 0.27], [0.27, 0.3], [0.25, 0.31], [0.22, 0.28], [0.2, 0.2], [0, 0.2]].map(function (q) { return new T.Vector2(q[0], q[1]); }), 22);
  var fuesse = []; for (i = 0; i < 3; i++) fuesse.push(farbig(schiebe(kugel(0.05, 8, 6), Math.cos(i * 2.094) * 0.17, 0.03, Math.sin(i * 2.094) * 0.17), 0x2a2a30));
  F.gift = { fest: zusammen([farbig(kessel, 0x34343e)].concat(fuesse)), bruehe: schiebe(drehe(new T.CircleGeometry(0.22, 22), -PI / 2, 0, 0), 0, 0.27, 0) };
  /* Sternstrahl: goldener Ring mit Leuchtkern, Gabel */
  var gold = 0xf0c048;
  var ring = farbig(schiebe(drehe(new T.TorusGeometry(0.17, 0.035, 10, 28), 0, PI / 2, 0), 0.04, 0.3, 0), gold);
  var gabel = farbig(schiebe(new T.BoxGeometry(0.06, 0.18, 0.05), -0.02, 0.12, 0.16), gold);
  var gabel2 = farbig(schiebe(new T.BoxGeometry(0.06, 0.18, 0.05), -0.02, 0.12, -0.16), gold);
  var fuss = farbig(schiebe(zyl(0.21, 0.24, 0.06, 20), 0, 0.03, 0), 0x5a4a6a);
  var linse = farbig(schiebe(drehe(zyl(0.1, 0.1, 0.03, 18), 0, 0, PI / 2), 0.2, 0.3, 0), 0xfff2c0);
  F.strahl = { dreh: zusammen([ring, gabel, gabel2, linse]), fest: fuss, kern: schiebe(kugel(0.085, 16, 12), 0.04, 0.3, 0) };
  /* Super-Türme: goldene Krone mit Leuchtkugel */
  var krone = [farbig(schiebe(drehe(new T.TorusGeometry(0.22, 0.04, 10, 28), PI / 2, 0, 0), 0, 0.06, 0), gold)];
  for (i = 0; i < 6; i++) { var zk = new T.ConeGeometry(0.045, 0.13, 8); zk.translate(Math.cos(i * PI / 3) * 0.22, 0.14, Math.sin(i * PI / 3) * 0.22); krone.push(farbig(zk, gold)); }
  krone.push(farbig(schiebe(zyl(0.25, 0.28, 0.05, 22), 0, 0.025, 0), 0x6a5a7a));
  F.krone = zusammen(krone);
  F.orb = schiebe(kugel(0.16, 22, 16), 0, 0.3, 0);
  return F;
}
/* ===== Gegner (Blickrichtung +x, Füße auf y=0, Größe für r=1) ===== */
function blobForm(art) {
  var g;
  if (art === 'teiler') {
    var a = kugel(0.72, 20, 14), b = kugel(0.72, 20, 14); a.scale(1, 0.9, 1); b.scale(1, 0.9, 1);
    a.translate(0.32, 0.66, 0); b.translate(-0.32, 0.6, 0);
    g = zusammen([a, b]);
  } else if (art === 'riese') {
    g = felsForm(17, 2); g.scale(1, 1.05, 1); g.translate(0, 0.92, 0);
  } else if (art === 'flitzer') {
    g = kugel(1, 22, 16); g.scale(1.25, 0.72, 0.85); g.translate(0, 0.72, 0);
  } else if (art === 'flieger') {
    g = kugel(1, 22, 16); g.scale(1.15, 0.85, 0.85); g.translate(0, 0, 0);
  } else { g = kugel(1, 22, 16); g.scale(1, 0.85, 1); g.translate(0, 0.85, 0); }
  return g;
}
function augenForm() {
  var w = [], s = [];
  [-1, 1].forEach(function (z) {
    var a = kugel(0.27, 14, 10); a.scale(0.7, 1.1, 1); a.translate(0.78, 1.12, z * 0.34); w.push(farbig(a, 0xffffff));
    var p = kugel(0.14, 10, 8); p.translate(0.97, 1.1, z * 0.32); w.push(farbig(p, 0x1a1420));
    var gl = kugel(0.05, 6, 4); gl.translate(1.06, 1.18, z * 0.3); w.push(farbig(gl, 0xffffff));
  });
  return zusammen(w);
}
/* kleiner frecher Mund (Bogen) vorn unter den Augen – im selben Bezug wie die Augen */
var MUND_VOR = { teiler: 0.06, flitzer: -0.32, flieger: -0.22 };
function mundForm() {
  var m = new T.TorusGeometry(0.15, 0.036, 8, 16, PI);
  m.rotateZ(PI); m.rotateY(PI / 2); m.translate(0.99, 0.74, 0);
  return m;
}

/* ================= Glimmer: leuchtende Punkte (Funken, Glut, Staub) ================= */
function Glimmer(szene, tex, max, normal) {
  this.max = max; this.n = 0;
  var A = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'r', 'g', 'b', 's', 'l', 'm', 'gr', 'dr', 'wa'];
  for (var i = 0; i < A.length; i++) this[A[i]] = new Float32Array(max);
  var geo = new T.BufferGeometry();
  this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3); this.siz = new Float32Array(max);
  geo.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('aCol', new T.BufferAttribute(this.col, 3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('aSize', new T.BufferAttribute(this.siz, 1).setUsage(T.DynamicDrawUsage));
  /* Deckkraft je Punkt: Rauch (normal gemischt) verblasst durchsichtig statt dunkel zu werden */
  this.normal = !!normal; this.alf = new Float32Array(max);
  geo.setAttribute('aA', new T.BufferAttribute(this.alf, 1).setUsage(T.DynamicDrawUsage));
  this.mat = new T.ShaderMaterial({
    uniforms: { uTex: { value: tex }, uPx: { value: 500 } },
    vertexShader: 'attribute float aSize; attribute vec3 aCol; attribute float aA; varying vec3 vCol; varying float vA; uniform float uPx;' +
      'void main(){ vCol = aCol; vA = aA; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uPx / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }',
    fragmentShader: normal ? 'uniform sampler2D uTex; varying vec3 vCol; varying float vA; void main(){ float a = texture2D(uTex, gl_PointCoord).a * vA; if (a < 0.02) discard; gl_FragColor = vec4(vCol, a * 0.9);\n#include <colorspace_fragment>\n}'
                           : 'uniform sampler2D uTex; varying vec3 vCol; void main(){ float a = texture2D(uTex, gl_PointCoord).a; gl_FragColor = vec4(vCol * a, a); }',
    transparent: true, depthWrite: false, blending: normal ? T.NormalBlending : T.AdditiveBlending
  });
  this.geo = geo;
  this.pts = new T.Points(geo, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = normal ? 4 : 6;
  szene.add(this.pts);
  this.tmp = new T.Color();
}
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
    if (A.y[i] < 0.03 && A.gr[i] > 0) { A.y[i] = 0.03; A.vy[i] *= -0.35; A.vx[i] *= 0.7; A.vz[i] *= 0.7; }
    if (j !== i) { A.x[j] = A.x[i]; A.y[j] = A.y[i]; A.z[j] = A.z[i]; A.vx[j] = A.vx[i]; A.vy[j] = A.vy[i]; A.vz[j] = A.vz[i]; A.r[j] = A.r[i]; A.g[j] = A.g[i]; A.b[j] = A.b[i]; A.s[j] = A.s[i]; A.l[j] = A.l[i]; A.m[j] = A.m[i]; A.gr[j] = A.gr[i]; A.dr[j] = A.dr[i]; A.wa[j] = A.wa[i]; }
    j++;
  }
  this.n = j;
};
Glimmer.prototype.schreiben = function (extra) {
  var k = 0, A = this, P = this.pos, C = this.col, Sz = this.siz, Al = this.alf, nm = this.normal, i;
  for (i = 0; i < this.n; i++) {
    var f = A.l[i] / A.m[i], a = f < 0.5 ? f * 2 : 1;
    P[k * 3] = A.x[i]; P[k * 3 + 1] = A.y[i]; P[k * 3 + 2] = A.z[i];
    if (nm) { C[k * 3] = A.r[i]; C[k * 3 + 1] = A.g[i]; C[k * 3 + 2] = A.b[i]; Al[k] = a; }
    else { C[k * 3] = A.r[i] * a; C[k * 3 + 1] = A.g[i] * a; C[k * 3 + 2] = A.b[i] * a; Al[k] = 1; }
    Sz[k] = A.wa[i] ? A.s[i] * (1.6 - f * 0.6) : A.s[i] * (0.35 + 0.65 * f);
    k++;
  }
  if (extra) for (i = 0; i < extra.length && k < this.max; i++) {
    var e = extra[i]; P[k * 3] = e[0]; P[k * 3 + 1] = e[1]; P[k * 3 + 2] = e[2]; C[k * 3] = e[3]; C[k * 3 + 1] = e[4]; C[k * 3 + 2] = e[5]; Sz[k] = e[6]; Al[k] = 1; k++;
  }
  this.geo.setDrawRange(0, k);
  this.geo.attributes.position.needsUpdate = true; this.geo.attributes.aCol.needsUpdate = true; this.geo.attributes.aSize.needsUpdate = true; this.geo.attributes.aA.needsUpdate = true;
};

/* ================= Die Welt ================= */
function Welt(huelle) {
  T = window.THREE; K = window.TurmKern; B = K.B; H = K.H;
  var W = this, i;
  this.huelle = huelle;
  this.handy = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || Math.min(screen.width, screen.height) < 600;
  var r = this.r = new T.WebGLRenderer({ antialias: true, powerPreference: this.handy ? 'default' : 'high-performance' });
  if (window.SpielBilder) SpielBilder.drei(T, r, null);   // nach einem Handy-Ausfall: Licht und Spiegelungen neu
  r.setPixelRatio(Math.min(this.handy ? 1.75 : 2, window.devicePixelRatio || 1));
  r.shadowMap.enabled = true; r.shadowMap.type = this.handy ? T.PCFShadowMap : T.PCFSoftShadowMap;
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.2;
  this.buehne = document.createElement('div'); this.buehne.className = 'tw-buehne';
  r.domElement.className = 'tw-3d'; this.buehne.appendChild(r.domElement);
  this.ov = document.createElement('canvas'); this.ov.className = 'tw-2d'; this.buehne.appendChild(this.ov);
  this.oc = this.ov.getContext('2d');
  huelle.appendChild(this.buehne);

  var sz = this.szene = new T.Scene();
  this.cam = new T.PerspectiveCamera(32, 1, 0.1, 120);
  this.raender = { oben: 70, unten: 110, links: 0, rechts: 0 };
  this.tmpM = new T.Matrix4(); this.tmpQ = new T.Quaternion(); this.tmpE = new T.Euler(); this.tmpV = new T.Vector3(); this.tmpS = new T.Vector3(); this.tmpC = new T.Color(); this.tmpC2 = new T.Color();
  this.weiss = new T.Color(1, 1, 1); this.eisblau = new T.Color(0x9fe8ff); this.giftlila = new T.Color(0xc07aff);
  this.uhr = 0; this.wackel = 0; this.wackelV = new T.Vector3();
  this.ray = new T.Raycaster(); this.ebene = new T.Plane(new T.Vector3(0, 1, 0), 0);

  /* Spiegelungen: helle Kuppel als Umgebung */
  var es = new T.Scene(), kup = new T.Mesh(new T.SphereGeometry(10, 24, 12), new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true }));
  var kp = kup.geometry.attributes.position, kc = new Float32Array(kp.count * 3);
  for (i = 0; i < kp.count; i++) { var hy = kp.getY(i) / 10, c = hy > 0 ? 0.55 + hy * 0.6 : 0.2 + (hy + 1) * 0.15; kc[i * 3] = c; kc[i * 3 + 1] = c * 0.98; kc[i * 3 + 2] = c * 1.04; }
  kup.geometry.setAttribute('color', new T.BufferAttribute(kc, 3)); es.add(kup);
  [[4, 6, 2], [-5, 4, -3], [0, 8, -6]].forEach(function (p) { var m = new T.Mesh(new T.PlaneGeometry(4, 2), new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide })); m.position.set(p[0], p[1], p[2]); m.lookAt(0, 0, 0); es.add(m); });
  var pm = new T.PMREMGenerator(r);
  this.umgebung = pm.fromScene(es, 0.03).texture; pm.dispose();
  sz.environment = this.umgebung; sz.environmentIntensity = 0.6;

  /* Licht */
  this.hemi = new T.HemisphereLight(0xffffff, 0x444444, 1.6); sz.add(this.hemi);
  var so = this.sonne = new T.DirectionalLight(0xffffff, 2.4);
  so.position.set(-5, 13, 7); so.target.position.set(0, 0, 0);
  so.castShadow = true; var sk = this.handy ? 1024 : 2048; so.shadow.mapSize.set(sk, sk);
  var sc = so.shadow.camera; sc.left = -B / 2 - 2; sc.right = B / 2 + 2; sc.top = H / 2 + 3; sc.bottom = -H / 2 - 3; sc.near = 2; sc.far = 32;
  so.shadow.bias = -0.0006; so.shadow.normalBias = 0.025;
  sz.add(so); sz.add(so.target);
  this.blitzLicht = []; for (i = 0; i < 3; i++) { var pl = new T.PointLight(0xffffff, 0, 4.5, 1.5); sz.add(pl); this.blitzLicht.push({ l: pl, t: 0, d: 1, i: 0 }); }

  /* Texturen */
  this.tex = { stein: steinTex(), glanz: glanzTex(), spur: spurTex(), wirbel: wirbelTex(), streifen: streifenTex() };

  /* Sockel des Spielbretts */
  this.erdMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  var sockel = this.brettSockel = new T.Mesh(rundKiste(B + 0.7, H + 0.7, 1.2, 0.45, 0.12), this.erdMat);
  sockel.position.y = -1.2; sockel.receiveShadow = true; sockel.castShadow = true; sz.add(sockel);
  this.rahmenMat = new T.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.7, map: this.tex.stein });
  var rah = this.rahmen = new T.Mesh(rahmenForm(B + 0.7, H + 0.7, 0.45, B, H, 0.16, 0.04), this.rahmenMat);
  rah.position.y = -0.08; rah.receiveShadow = true; rah.castShadow = true; sz.add(rah);
  this.feldMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, emissive: 0x000000 });
  var feld = this.feld = new T.Mesh(new T.PlaneGeometry(B, H), this.feldMat);
  feld.rotation.x = -PI / 2; feld.position.y = 0.004; feld.receiveShadow = true; sz.add(feld);
  /* Boden rundherum */
  this.bodenMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  var boden = this.boden = new T.Mesh(new T.CircleGeometry(34, 48), this.bodenMat);
  boden.rotation.x = -PI / 2; boden.position.y = -1.05; boden.receiveShadow = true; sz.add(boden);

  /* leuchtende Spur (der Weg der Gegner) – ruhig: stehende, blasse Pfeile, ein Pfeil je Kästchen (13.12.: „zu unruhig“) */
  this.spurMat = new T.MeshBasicMaterial({ color: 0xffffff, map: this.tex.spur, transparent: true, opacity: 0.36, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
  /* darunter ein weicher, dunkler Trampelpfad – so sieht man das Labyrinth auf einen Blick */
  this.pfadMat = new T.MeshBasicMaterial({ color: 0x3a2410, transparent: true, opacity: 0.2, depthWrite: false, side: T.DoubleSide });
  this.pfad = new T.Mesh(new T.BufferGeometry(), this.pfadMat); this.pfad.renderOrder = 1; this.pfad.frustumCulled = false; sz.add(this.pfad);
  this.spur = new T.Mesh(new T.BufferGeometry(), this.spurMat); this.spur.renderOrder = 2; this.spur.frustumCulled = false; sz.add(this.spur);
  this.spurNr = -1;

  this.baueTor(); this.baueBurg();
  this.baueTuerme(); this.baueGegner(); this.baueGeschosse(); this.baueEffekte();

  /* Auswahl und Vorschau */
  var am = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false });
  var rr = new T.RingGeometry(0.47, 0.53, 4, 1); rr.rotateZ(PI / 4); rr.rotateX(-PI / 2);
  this.wahlRahmen = new T.Mesh(rr, am); this.wahlRahmen.scale.set(1.41, 1, 1.41); this.wahlRahmen.position.y = 0.02; this.wahlRahmen.visible = false; sz.add(this.wahlRahmen);
  this.wahlFeld = new T.Mesh(drehe(new T.PlaneGeometry(0.96, 0.96), -PI / 2, 0, 0), new T.MeshBasicMaterial({ color: 0x5aff7a, transparent: true, opacity: 0.32, depthWrite: false }));
  this.wahlFeld.position.y = 0.015; this.wahlFeld.visible = false; sz.add(this.wahlFeld);
  /* Zeige-Kegel für die Anfänger-Tipps: hüpft golden über dem Feld, das man antippen soll */
  this.hinweis = new T.Mesh(drehe(new T.ConeGeometry(0.3, 0.62, 24), PI, 0, 0), new T.MeshStandardMaterial({ color: 0xffe14a, emissive: 0xffc21a, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.1 }));
  this.hinweis.visible = false; sz.add(this.hinweis);
  /* dunkler Rand um Zeiger und Ring: hebt sich so auch auf hellem Sand und Schnee ab (Gelb allein ginge dort unter) */
  var hwRand = new T.Mesh(this.hinweis.geometry, new T.MeshBasicMaterial({ color: 0x4a2600, side: T.BackSide }));
  hwRand.scale.setScalar(1.16); this.hinweis.add(hwRand);
  this.hinweisRing = new T.Mesh(drehe(new T.RingGeometry(0.4, 0.5, 40), -PI / 2, 0, 0), new T.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.9, depthWrite: false }));
  this.hinweisRing.visible = false; sz.add(this.hinweisRing);
  this.hinweisSchatten = new T.Mesh(drehe(new T.RingGeometry(0.34, 0.57, 40), -PI / 2, 0, 0), new T.MeshBasicMaterial({ color: 0x2a1600, transparent: true, opacity: 0.4, depthWrite: false }));
  this.hinweisSchatten.position.y = -0.006; this.hinweisSchatten.renderOrder = -1; this.hinweisRing.add(this.hinweisSchatten);
  /* Labyrinth-Tipp: goldene Geister-Mauern auf den Feldern, über die man ziehen soll (dunkler Rahmen am Boden, damit man sie auch auf Sand sieht) */
  this.geistMat = new T.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0.42, depthWrite: false });
  this.geister = new T.InstancedMesh(rundKiste(0.86, 0.86, MAUER_H, 0.12, 0.05), this.geistMat, 16);
  this.geisterRand = new T.InstancedMesh(rr, new T.MeshBasicMaterial({ color: 0x5a3000, transparent: true, opacity: 0.75, depthWrite: false }), 16);
  this.geister.count = this.geisterRand.count = 0; this.geister.frustumCulled = this.geisterRand.frustumCulled = false;
  this.geister.renderOrder = 4; this.geisterRand.renderOrder = 3; sz.add(this.geister); sz.add(this.geisterRand);
  this.geistM = new T.Matrix4(); this.geistV = new T.Vector3(); this.geistQ = new T.Quaternion(); this.geistS = new T.Vector3();
  this.reichFlaeche = new T.Mesh(drehe(new T.CircleGeometry(1, 56), -PI / 2, 0, 0), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, depthWrite: false }));
  this.reichRand = new T.Mesh(drehe(new T.RingGeometry(0.975, 1, 72), -PI / 2, 0, 0), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false }));
  this.reichFlaeche.position.y = 0.03; this.reichRand.position.y = 0.032; this.reichFlaeche.visible = this.reichRand.visible = false;
  this.reichFlaeche.renderOrder = this.reichRand.renderOrder = 3; sz.add(this.reichFlaeche); sz.add(this.reichRand);

  this.anz = {}; this.tZeichen = ''; this.tBereit = false; this.turmAnim = {}; this.pops = []; this.deko = null; this.luftT = 0; this.demo = false; this.demoW = 0;
  this.thema(0);
}

/* ================= Tor und Burg ================= */
Welt.prototype.baueTor = function () {
  var g = new T.Group(), steinM = new T.MeshStandardMaterial({ color: 0xb8b0a6, roughness: 0.8, map: this.tex.stein });
  this.torSteinMat = steinM;
  var s1 = new T.Mesh(rundKiste(0.42, 0.42, 1.25, 0.1, 0.04), steinM), s2 = s1.clone();
  s1.position.set(-0.62, 0, 0); s2.position.set(0.62, 0, 0);
  var bogen = new T.Mesh(new T.TorusGeometry(0.62, 0.2, 10, 24, PI), steinM); bogen.position.y = 1.2;
  var kappe1 = new T.Mesh(new T.ConeGeometry(0.28, 0.3, 4), steinM); kappe1.position.set(-0.62, 1.38, 0); kappe1.rotation.y = PI / 4;
  var kappe2 = kappe1.clone(); kappe2.position.x = 0.62;
  this.portalMat = new T.MeshBasicMaterial({ color: 0x8a5cff, map: this.tex.wirbel, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  var portal = this.portal = new T.Mesh(new T.CircleGeometry(0.6, 32), this.portalMat); portal.position.set(0, 0.95, 0);
  var portal2 = this.portal2 = new T.Mesh(new T.CircleGeometry(0.5, 32), this.portalMat); portal2.position.set(0, 0.95, 0.01);
  [s1, s2, bogen, kappe1, kappe2].forEach(function (m) { m.castShadow = true; m.receiveShadow = true; g.add(m); });
  g.add(portal); g.add(portal2);
  this.portalLicht = new T.PointLight(0x8a5cff, 3, 4, 1.6); this.portalLicht.position.set(0, 0.9, 0.5); g.add(this.portalLicht);
  g.position.set(px(K.EX + 0.5), 0, pz(-0.95));
  this.tor = g; this.szene.add(g);
};
Welt.prototype.baueBurg = function () {
  var g = new T.Group(), steinM = new T.MeshStandardMaterial({ color: 0xe8e0d4, roughness: 0.7, map: this.tex.stein });
  var dachM = new T.MeshStandardMaterial({ color: 0x4a7adf, roughness: 0.45 });
  this.burgDachMat = dachM;
  var haus = new T.Mesh(rundKiste(1.5, 0.8, 0.75, 0.1, 0.04), steinM); haus.position.set(0, 0, 0.25);
  var zinnen = []; for (var i = 0; i < 5; i++) { var z = new T.Mesh(new T.BoxGeometry(0.16, 0.14, 0.16), steinM); z.position.set(-0.6 + i * 0.3, 0.8, -0.09); zinnen.push(z); }
  var tuerme = [];
  [-0.82, 0.82].forEach(function (x) {
    var t = new T.Mesh(zyl(0.26, 0.29, 1.15, 18), steinM); t.position.set(x, 0.575, 0.2);
    var d = new T.Mesh(new T.ConeGeometry(0.34, 0.5, 18), dachM); d.position.set(x, 1.4, 0.2);
    var f = new T.Mesh(new T.BoxGeometry(0.02, 0.22, 0.02), new T.MeshStandardMaterial({ color: 0x5a4a3a })); f.position.set(x, 1.74, 0.2);
    var fa = new T.Mesh(new T.PlaneGeometry(0.2, 0.12), new T.MeshStandardMaterial({ color: 0xff4a4a, side: T.DoubleSide, emissive: 0x401010 })); fa.position.set(x + 0.11, 1.8, 0.2);
    tuerme.push(t, d, f, fa);
  });
  var tor = new T.Mesh(new T.CircleGeometry(0.22, 18, 0, PI), new T.MeshStandardMaterial({ color: 0x3a2618 })); tor.position.set(0, 0.0, -0.152); tor.rotation.y = PI;
  var torU = new T.Mesh(new T.PlaneGeometry(0.44, 0.22), tor.material); torU.position.set(0, 0.11, -0.152); torU.rotation.y = PI;
  tor.position.y = 0.22;
  /* Schatz-Kristall auf dem Dach: leuchtet, solange man Leben hat */
  this.herzMat = new T.MeshStandardMaterial({ color: 0xff4a6a, emissive: 0xff2a4a, emissiveIntensity: 0.8, roughness: 0.15, metalness: 0.1 });
  var herz = this.herz = new T.Mesh(new T.OctahedronGeometry(0.17, 0), this.herzMat); herz.scale.set(1, 1.4, 1); herz.position.set(0, 1.12, 0.25);
  [haus, tor, torU, herz].concat(zinnen, tuerme).forEach(function (m) { m.castShadow = true; m.receiveShadow = true; g.add(m); });
  g.position.set(px(K.AX + 0.5), 0, pz(H + 0.95)); g.rotation.y = 0;
  g.scale.setScalar(0.9);
  this.burg = g; this.szene.add(g);
};

/* ================= Türme (Sammel-Formen) ================= */
Welt.prototype.baueTuerme = function () {
  var sz = this.szene, MAX = 120, self = this, i;
  function im(geo, mat, n, schatten) {
    var m = new T.InstancedMesh(geo, mat, n || MAX); m.count = 0; m.frustumCulled = false;
    m.castShadow = schatten !== false; m.receiveShadow = true; sz.add(m); return m;
  }
  this.steinMat = new T.MeshStandardMaterial({ color: 0xe6e0d6, roughness: 0.78, map: this.tex.stein });
  /* Turm-Sockel sind in der Farbe ihrer Sorte getönt (grün = Pfeil, orange = Kanone, blau = Frost …) – so erkennt man jeden Turm auf einen Blick */
  this.turmMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, map: this.tex.stein });
  this.sockel = SOCKEL_H.map(function (h) { return im(sockelForm(h), self.turmMat); });
  this.superSockel = im(sockelForm(SUPER_H), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.15, map: this.tex.stein }));
  this.tint = new T.Color(); this.tint2 = new T.Color();
  this.sockel.concat([this.superSockel]).forEach(function (m) { for (var q = 0; q < MAX; q++) m.setColorAt(q, self.weiss); });
  /* farbige Fliese unter jedem Turm (ganzes Kästchen): gefüllt + kräftiger Rand – steht ruhig, hebt den Turm von Mauern und Boden ab */
  function eckig(w, r, loch) {
    function rr(s, a, q) { s.moveTo(-a + q, -a); s.lineTo(a - q, -a); s.quadraticCurveTo(a, -a, a, -a + q); s.lineTo(a, a - q); s.quadraticCurveTo(a, a, a - q, a); s.lineTo(-a + q, a); s.quadraticCurveTo(-a, a, -a, a - q); s.lineTo(-a, -a + q); s.quadraticCurveTo(-a, -a, -a + q, -a); return s; }
    var s = rr(new T.Shape(), w / 2, r);
    if (loch) s.holes.push(rr(new T.Path(), loch / 2, Math.max(0.02, r - (w - loch) / 2)));
    return drehe(new T.ShapeGeometry(s, 6), -PI / 2, 0, 0);
  }
  this.teller = im(eckig(0.88, 0.16), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false }), MAX, false);
  this.tellerRand = im(eckig(0.88, 0.16, 0.8), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }), MAX, false);
  this.teller.receiveShadow = this.tellerRand.receiveShadow = false; this.teller.renderOrder = this.tellerRand.renderOrder = 1;
  for (i = 0; i < MAX; i++) { this.teller.setColorAt(i, this.weiss); this.tellerRand.setColorAt(i, this.weiss); }
  var bandG = drehe(new T.TorusGeometry(0.352, 0.032, 8, 32), PI / 2, 0, 0);
  this.band = im(bandG, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.2, emissive: 0x222222 }), MAX, false);
  for (i = 0; i < MAX; i++) this.band.setColorAt(i, this.weiss);
  this.goldMat = new T.MeshStandardMaterial({ color: 0xffcf4a, roughness: 0.25, metalness: 1, envMapIntensity: 1.5 });
  this.ringe = im(drehe(new T.TorusGeometry(0.348, 0.02, 6, 32), PI / 2, 0, 0), this.goldMat, MAX * 3, false);
  this.sterneMax = MAX * 3;
  this.sterne = im(sternForm(), new T.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.28, metalness: 0.55, emissive: 0x9a6400, emissiveIntensity: 0.7 }), this.sterneMax, false);
  /* eingesetzte Gegenstände: kleiner Edelstein in der Farbe der Seltenheit vorn am Band des Turms */
  var eg = new T.OctahedronGeometry(0.075, 0); eg.scale(1, 1.35, 0.62);
  this.steine = im(eg, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0.25, emissive: 0x303030, envMapIntensity: 1.8 }), MAX * 2, false);
  for (i = 0; i < MAX * 2; i++) this.steine.setColorAt(i, this.weiss);
  /* Mauer: Steinblock mit Kappe (Moos, Sand, Schnee … je Welt) – bewusst niedrig (Oberkante 0,38), damit die Türme klar herausragen */
  this.mauer = im(rundKiste(0.9, 0.9, MAUER_H, 0.12, 0.05), this.steinMat);
  this.kappeMat = new T.MeshStandardMaterial({ color: 0x5fae3c, roughness: 0.95 });
  this.kappe = im(rundKiste(0.94, 0.94, 0.08, 0.14, 0.035), this.kappeMat, MAX, false);
  /* Felsen (fest im Feld) */
  this.felsMat = new T.MeshStandardMaterial({ color: 0x9a948a, roughness: 0.9, map: this.tex.stein, flatShading: true });
  this.felsen = im(felsForm(9), this.felsMat, 16);
  /* Köpfe */
  var F = this.formen = kopfFormen();
  var vc = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 });
  var vcMetall = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.75, envMapIntensity: 1.4 });
  this.kopf = {
    pfeilD: im(F.pfeil.dreh, vc), pfeilF: im(F.pfeil.fest, vc),
    kanoneD: im(F.kanone.dreh, vcMetall), kanoneF: im(F.kanone.fest, vc),
    frostK: im(F.frost.kristall, new T.MeshStandardMaterial({ color: 0xc8f2ff, roughness: 0.06, metalness: 0.1, emissive: 0x2a8adf, emissiveIntensity: 0.65, transparent: true, opacity: 0.92, envMapIntensity: 2 })),
    frostS: im(F.frost.splitter, new T.MeshStandardMaterial({ color: 0xe8fbff, roughness: 0.05, emissive: 0x4ab8ff, emissiveIntensity: 0.8 }), MAX, false),
    frostF: im(F.frost.fest, vcMetall),
    blitzF: im(F.blitz.fest, vcMetall), blitzG: im(F.blitz.glut, new T.MeshBasicMaterial({ color: 0xfff2a0 }), MAX, false),
    giftF: im(F.gift.fest, vcMetall), giftB: im(F.gift.bruehe, new T.MeshBasicMaterial({ color: 0xc07aff }), MAX, false),
    strahlD: im(F.strahl.dreh, vcMetall), strahlF: im(F.strahl.fest, vc), strahlK: im(F.strahl.kern, new T.MeshBasicMaterial({ color: 0xffffff }), MAX, false),
    krone: im(F.krone, vcMetall), orb: im(F.orb, new T.MeshBasicMaterial({ color: 0xffffff }), MAX, false)
  };
  for (i = 0; i < MAX; i++) this.kopf.orb.setColorAt(i, this.weiss);
  /* Begleiter der Super-Türme: kreist über der Waffe und zeigt die zweite Zutat
     (Eiskristall / Blitz-, Gift-, Sonnenkugel / Eisenkugel) – so sehen auch Super-Türme mit gleicher Waffe verschieden aus */
  var bk = new T.OctahedronGeometry(0.075, 0); bk.scale(0.85, 1.7, 0.85);
  this.begl = {
    kristall: im(bk, this.kopf.frostK.material, MAX, false),
    leucht: im(kugel(0.07, 14, 10), new T.MeshBasicMaterial({ color: 0xffffff }), MAX, false),
    kugel: im(kugel(0.066, 14, 10), new T.MeshStandardMaterial({ color: 0x3a3e48, roughness: 0.3, metalness: 0.8, envMapIntensity: 1.4 }), MAX, false)
  };
  for (i = 0; i < MAX; i++) this.begl.leucht.setColorAt(i, this.weiss);
  this.tDreh = {};    /* sichtbarer Drehwinkel je Turm (weich nachgeführt) */
};
/* Welche Teile ein Turm bekommt (Super-Türme: Krone + Kugel + Waffe des ersten Bausteins) */
function waffeVon(art) { var s = K.SUPER[art]; return s ? s.aus[0] : art; }
Welt.prototype.turmSync = function (L, dt) {
  var self = this, M = this.tmpM, Q = this.tmpQ, V = this.tmpV, S = this.tmpS, E = this.tmpE, C = this.tmpC, uhr = this.uhr;
  var z = { s0: 0, s1: 0, s2: 0, s3: 0, sup: 0, band: 0, ring: 0, mauer: 0, kappe: 0, stern: 0, bk: 0, bl: 0, bku: 0, stein: 0, ms: 0, tel: 0 }, k = this.kopf, kz = {}, cp = this.cam.position;
  for (var n in k) kz[n] = 0;
  var neuZeichen = '';
  function setze(m, name, x, y, z0, ry, sc, sy) {
    E.set(0, ry || 0, 0); Q.setFromEuler(E); V.set(x, y, z0); S.set(sc || 1, (sy || 1) * (sc || 1), sc || 1);
    M.compose(V, Q, S); m.setMatrixAt(kz[name]++, M);
  }
  var turme = L ? L.tuerme : [];
  for (var i = 0; i < turme.length; i++) {
    var t = turme[i], x = px(t.x + 0.5), z0 = pz(t.y + 0.5);
    neuZeichen += t.id + t.art + t.lv + t.st + ';';
    var an = this.turmAnim[t.id], sc = 1;
    if (an) { an.t += dt; var f = Math.min(1, an.t / 0.32); sc = f < 1 ? 0.4 + 0.6 * (1 - Math.pow(1 - f, 3)) + Math.sin(f * PI) * 0.18 : 1; if (an.t > 0.6) delete this.turmAnim[t.id]; }
    if (t.art === 'mauer') {
      E.set(0, (hash(t.x * 31 + t.y) - 0.5) * 0.12, 0); Q.setFromEuler(E); V.set(x, 0, z0); S.set(sc, sc, sc); M.compose(V, Q, S);
      this.mauer.setMatrixAt(z.mauer++, M); V.y = (MAUER_H - 0.04) * sc; M.compose(V, Q, S); this.kappe.setMatrixAt(z.kappe++, M);
      /* Schmuck nur auf gut jeder dritten Mauer – sonst wird das Labyrinth zu bunt und unruhig */
      if (this.mauerSchmuck && hash2(t.x * 17 + t.y * 131 + 5) < 0.2 && z.ms < 120) {
        E.set(0, Math.floor(hash(t.x * 7 + t.y * 53) * 4) * PI / 2, 0); Q.setFromEuler(E); V.y = (MAUER_H + 0.04) * sc; M.compose(V, Q, S); this.mauerSchmuck.setMatrixAt(z.ms++, M);
      }
      continue;
    }
    var sup = !!K.SUPER[t.art], h = sup ? SUPER_H : SOCKEL_H[t.lv];
    E.set(0, 0, 0); Q.setFromEuler(E); V.set(x, 0, z0); S.set(sc, sc, sc); M.compose(V, Q, S);
    /* Sockel in der Farbe der Sorte getönt (Super-Türme etwas kräftiger) */
    var tf = TFARBE[t.art] || 0xffffff, tn = this.tint.setHex(0xffffff).lerp(this.tint2.setHex(tf), sup ? 0.62 : 0.55);
    if (sup) { this.superSockel.setColorAt(z.sup, tn); this.superSockel.setMatrixAt(z.sup++, M); }
    else { this.sockel[t.lv].setColorAt(z['s' + t.lv], tn); this.sockel[t.lv].setMatrixAt(z['s' + t.lv]++, M); }
    /* farbiger Teller am Boden */
    V.y = 0.008; M.compose(V, Q, S); this.teller.setMatrixAt(z.tel, M); this.teller.setColorAt(z.tel, this.tint2);
    V.y = 0.01; M.compose(V, Q, S); this.tellerRand.setMatrixAt(z.tel, M); this.tellerRand.setColorAt(z.tel, this.tint2); z.tel++;
    V.y = (h - 0.09) * sc; M.compose(V, Q, S); this.band.setMatrixAt(z.band, M); this.band.setColorAt(z.band, C.setHex(TFARBE[t.art] || 0xffffff)); z.band++;
    var nr = sup ? 3 : t.lv;
    for (var r = 0; r < nr; r++) { V.y = (0.13 + r * 0.075) * sc; M.compose(V, Q, S); this.ringe.setMatrixAt(z.ring++, M); }
    /* Kopf: weich zum Ziel drehen */
    var soll = -t.dreh, ist = this.tDreh[t.id];
    if (ist === undefined) ist = soll;
    var dd = Math.atan2(Math.sin(soll - ist), Math.cos(soll - ist)); ist += dd * Math.min(1, dt * 12); this.tDreh[t.id] = ist;
    /* Köpfe größer als früher (13.12.: „man erkennt seine Türme nicht“); alles, was sich von selbst bewegt, ist langsam und klein */
    var y0 = h * sc, w = waffeVon(t.art), ksc = sc * (sup ? 1.42 : 1.3 + t.lv * 0.06);
    if (sup) {
      setze(k.krone, 'krone', x, y0, z0, 0, sc);
      setze(k.orb, 'orb', x, y0 + 0.06 + Math.sin(uhr * 1.2 + t.id) * 0.015, z0, 0, sc);
      k.orb.setColorAt(kz.orb - 1, C.setHex(TFARBE[t.art] || 0xffffff));
      y0 += 0.2 * sc;
    }
    switch (w) {
      case 'pfeil': if (!sup) setze(k.pfeilF, 'pfeilF', x, y0, z0, 0, ksc); setze(k.pfeilD, 'pfeilD', x, y0 + (sup ? 0.12 : 0), z0, ist, ksc); break;
      case 'kanone': if (!sup) setze(k.kanoneF, 'kanoneF', x, y0, z0, 0, ksc); setze(k.kanoneD, 'kanoneD', x, y0 + (sup ? 0.1 : 0), z0, ist, ksc); break;
      case 'frost': if (!sup) setze(k.frostF, 'frostF', x, y0, z0, 0, ksc);
        setze(k.frostK, 'frostK', x, y0 + Math.sin(uhr * 1.1 + t.id) * 0.015 + (sup ? 0.05 : 0), z0, uhr * 0.25 + t.id, ksc);
        setze(k.frostS, 'frostS', x, y0 + Math.sin(uhr * 1.1 + t.id + 1) * 0.015 + (sup ? 0.05 : 0), z0, -uhr * 0.4 + t.id, ksc); break;
      case 'blitz': if (!sup) setze(k.blitzF, 'blitzF', x, y0, z0, 0, ksc); else setze(k.blitzF, 'blitzF', x, y0, z0, 0, ksc * 0.8);
        setze(k.blitzG, 'blitzG', x, y0 + (sup ? -0.08 : 0), z0, 0, ksc * (1 + Math.sin(uhr * 2.4 + t.id * 3) * 0.04)); break;
      case 'gift': setze(k.giftF, 'giftF', x, y0, z0, 0, ksc * (sup ? 0.85 : 1)); setze(k.giftB, 'giftB', x, y0, z0, uhr * 0.15, ksc * (sup ? 0.85 : 1));
        if (Math.random() < dt * 0.7) this.gl.neu(x + (Math.random() - 0.5) * 0.25, y0 + 0.3, z0 + (Math.random() - 0.5) * 0.25, 0, 0.3, 0, 0xc07aff, 0.12, 0.7, 0, 0, 1); break;
      case 'strahl': if (!sup) setze(k.strahlF, 'strahlF', x, y0, z0, 0, ksc); setze(k.strahlD, 'strahlD', x, y0 + (sup ? 0.08 : 0), z0, ist, ksc);
        setze(k.strahlK, 'strahlK', x, y0 + (sup ? 0.08 : 0), z0, ist, ksc * (1 + Math.sin(uhr * 2 + t.id) * 0.04)); break;
    }
    /* Super-Turm: Begleiter der zweiten Zutat zieht gemächlich über der Waffe seine Kreise, dazu ab und zu ein leichter Schimmer */
    if (sup) {
      var zw = K.SUPER[t.art].aus[1], bw2 = uhr * 0.5 + t.id * 2.3;
      E.set(0, uhr * 0.6, 0); Q.setFromEuler(E); S.set(sc * 1.3, sc * 1.3, sc * 1.3);
      V.set(x + Math.cos(bw2) * 0.34 * sc, y0 + 0.42 * sc, z0 + Math.sin(bw2) * 0.34 * sc); M.compose(V, Q, S);
      if (zw === 'frost') this.begl.kristall.setMatrixAt(z.bk++, M);
      else if (zw === 'kanone') this.begl.kugel.setMatrixAt(z.bku++, M);
      else { this.begl.leucht.setMatrixAt(z.bl, M); this.begl.leucht.setColorAt(z.bl, C.setHex(BEGL_FARBE[zw] || 0xffffff)); z.bl++; }
    }
    if (sup && dt > 0 && Math.random() < dt * 0.8) {
      var ay = y0 + 0.15;
      switch (zw) {
        /* Größen so, dass man sie aus der Spielkamera auch sieht (unter ~0,15 verschwinden sie) */
        case 'frost': this.gl.neu(x + (Math.random() - 0.5) * 0.55, ay + 0.35, z0 + (Math.random() - 0.5) * 0.55, 0, -0.18, 0, 0xd8f4ff, 0.17, 1.3, 0, 0.5); break;
        case 'blitz': var bw = Math.random() * PI * 2; this.gl.neu(x, ay, z0, Math.cos(bw) * 1.1, 0.4 + Math.random() * 0.6, Math.sin(bw) * 1.1, 0xfff07a, 0.14, 0.22, 0, 2); break;
        case 'gift': this.gl.neu(x + (Math.random() - 0.5) * 0.3, ay, z0 + (Math.random() - 0.5) * 0.3, 0, 0.35, 0, 0xc07aff, 0.17, 0.8, 0, 0, 1); break;
        case 'strahl': this.gl.neu(x + (Math.random() - 0.5) * 0.45, ay - 0.1, z0 + (Math.random() - 0.5) * 0.45, 0, 0.28, 0, 0xffd84a, 0.16, 1.0, 0, 0.3); break;
        case 'kanone': this.dunst.neu(x + (Math.random() - 0.5) * 0.2, ay + 0.1, z0 + (Math.random() - 0.5) * 0.2, 0, 0.25, 0, 0x8a8a90, 0.22, 1.1, 0, 0.4, 1); break;
      }
    }
    /* (Sterne kreisen nicht mehr um die Türme – das war zu unruhig; die Stern-Zahl steht ruhig als Schildchen vor dem Turm) */
    /* Edelsteine für eingesetzte Gegenstände – immer auf der Seite, die zur Kamera zeigt (Hoch- und Querformat) */
    var nd = t.dinge ? t.dinge.length : 0;
    if (nd) {
      var wv = Math.atan2(cp.z - z0, cp.x - x);
      for (var di = 0; di < nd; di++) {
        var wa = wv + (di - (nd - 1) / 2) * 0.5, sel = K.SELTEN[t.dinge[di].s] || K.SELTEN[0];
        var pul = sc * (t.dinge[di].s === 2 ? 1 + Math.sin(uhr * 1.6 + di) * 0.05 : 1);
        E.set(0, PI / 2 - wa, 0); Q.setFromEuler(E);
        V.set(x + Math.cos(wa) * 0.385 * sc, (h - 0.09) * sc, z0 + Math.sin(wa) * 0.385 * sc); S.set(pul, pul, pul);
        M.compose(V, Q, S); this.steine.setMatrixAt(z.stein, M); this.steine.setColorAt(z.stein, C.set(sel.farbe)); z.stein++;
      }
    }
  }
  /* Zahl der Exemplare setzen */
  function fertig(m, c) { m.count = c; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  this.sockel.forEach(function (m, j) { fertig(m, z['s' + j]); });
  fertig(this.superSockel, z.sup); fertig(this.teller, z.tel); fertig(this.tellerRand, z.tel); fertig(this.band, z.band); fertig(this.ringe, z.ring); fertig(this.mauer, z.mauer); fertig(this.kappe, z.kappe); fertig(this.sterne, z.stern);
  if (this.mauerSchmuck) fertig(this.mauerSchmuck, z.ms);
  fertig(this.begl.kristall, z.bk); fertig(this.begl.leucht, z.bl); fertig(this.begl.kugel, z.bku); fertig(this.steine, z.stein);
  for (n in k) fertig(k[n], kz[n]);
  /* Felsen */
  if (L && this.felsZeichen !== L.welt) {
    this.felsZeichen = L.welt; var fz = 0;
    K.WELTEN[L.welt].fels.forEach(function (f, j) {
      E.set(hash(j) * 2, hash(j + 7) * 6, 0); Q.setFromEuler(E); V.set(px(f[0] + 0.5), 0.18, pz(f[1] + 0.5)); S.set(0.46, 0.5, 0.46);
      M.compose(V, Q, S); self.felsen.setMatrixAt(fz++, M);
    });
    fertig(this.felsen, fz);
  }
  /* Neu gebaut, aufgewertet, verkauft? → Staub, Funkeln */
  if (neuZeichen !== this.tZeichen) {
    var alt = this.tAlt || {}, neu = {};
    turme.forEach(function (t) {
      neu[t.id] = t.art + t.lv + '.' + t.st;
      var x = px(t.x + 0.5), z1 = pz(t.y + 0.5);
      if (!alt[t.id]) { if (self.tBereit) { self.turmAnim[t.id] = { t: 0 }; self.staub(x, z1, t.art === 'mauer' ? 0xd8d0c0 : 0xfff0c0, t.art === 'mauer' ? 6 : 12); } }
      else if (alt[t.id] !== neu[t.id]) {
        var vorher = alt[t.id].replace(/\d.*$/, '');   /* Turmart vor der Änderung */
        if (K.SUPER[t.art] && vorher !== t.art) { self.turmAnim[t.id] = { t: 0 }; self.superGeburt(x, z1, TFARBE[t.art] || 0xffd23f); }   /* gerade verschmolzen */
        else if (t.art === 'mauer' && vorher !== 'mauer') self.staub(x, z1, 0xd8d0c0, 8);   /* der zweite Turm ist im Super-Turm aufgegangen */
        else { self.turmAnim[t.id] = { t: 0.12 }; self.funkelSaeule(x, z1, TFARBE[t.art] || 0xffd23f); }
      }
    });
    if (this.tBereit) for (var id in alt) if (!neu[id] && this.tPos && this.tPos[id]) this.staub(this.tPos[id][0], this.tPos[id][1], 0xbbbbbb, 10);
    this.tPos = {}; turme.forEach(function (t) { self.tPos[t.id] = [px(t.x + 0.5), pz(t.y + 0.5)]; });
    this.tAlt = neu; this.tZeichen = neuZeichen;
  }
  /* ab dem zweiten Bild eines Spiels zählt jeder neue Turm als „gerade gebaut“ (auch der allererste auf leerem Brett);
     im ersten Bild nach dem Laden poppt nichts – da stehen ja nur die gespeicherten Türme */
  if (L) this.tBereit = true;
};

/* ================= Gegner ================= */
Welt.prototype.baueGegner = function () {
  /* Platz je Gegner-Sorte bzw. für alle zusammen (Augen, Mund, Schild-Blase). Wer im Endlos-Modus viele Wellen früh ruft,
     hat schnell über 200 Gegner gleichzeitig (gemessen: 220, davon 58 einer Sorte) – gezeichnet wird nie mehr, als Platz da ist */
  var sz = this.szene, MAX = 160, self = this;
  this.gKoerper = {};
  this.gMat = {};
  Object.keys(GFARBE).forEach(function (art) {
    var mat = art === 'riese' ? new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, map: self.tex.stein, flatShading: true })
      : art === 'flieger' ? new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15, map: self.tex.streifen })
      : new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.4, sheenColor: new T.Color(0xffffff) });
    var m = new T.InstancedMesh(blobForm(art), mat, MAX); m.count = 0; m.castShadow = true; m.frustumCulled = false;
    for (var i = 0; i < MAX; i++) m.setColorAt(i, self.weiss);
    sz.add(m); self.gKoerper[art] = m; self.gMat[art] = mat;
  });
  var AM = 420;
  this.augen = new T.InstancedMesh(augenForm(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 }), AM); this.augen.count = 0; this.augen.frustumCulled = false; sz.add(this.augen);
  this.mund = new T.InstancedMesh(mundForm(), new T.MeshStandardMaterial({ color: 0x3a1420, roughness: 0.45 }), AM); this.mund.count = 0; this.mund.frustumCulled = false; sz.add(this.mund);
  /* Panzer-Haube, Flügel, Heiler-Kreuz, Schild-Blase, Krümel-Hut */
  var haube = new T.SphereGeometry(1.06, 20, 8, 0, PI * 2, 0, PI * 0.3); haube.scale(1, 0.9, 1); haube.translate(-0.08, 0.78, 0);
  var kamm = new T.BoxGeometry(0.9, 0.16, 0.12); kamm.translate(-0.15, 1.72, 0); haube = zusammen([haube.toNonIndexed(), kamm.toNonIndexed()]);
  this.haube = new T.InstancedMesh(haube, new T.MeshStandardMaterial({ color: 0x8a96a8, roughness: 0.3, metalness: 0.85, envMapIntensity: 1.5 }), MAX); this.haube.count = 0; this.haube.castShadow = true; this.haube.frustumCulled = false; sz.add(this.haube);
  var fl = new T.CircleGeometry(0.75, 18); fl.scale(1, 0.5, 1); fl.rotateX(-PI / 2); fl.translate(-0.2, 0, 0);
  this.fluegel = new T.InstancedMesh(fl, new T.MeshStandardMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.6, side: T.DoubleSide, roughness: 0.2, depthWrite: false }), MAX * 2); this.fluegel.count = 0; this.fluegel.frustumCulled = false; sz.add(this.fluegel);
  var kr1 = new T.BoxGeometry(0.16, 0.5, 0.16), kr2 = new T.BoxGeometry(0.5, 0.16, 0.16); kr1.translate(0, 1.95, 0); kr2.translate(0, 1.95, 0);
  this.kreuz = new T.InstancedMesh(zusammen([kr1, kr2]), new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0x4aff6a, emissiveIntensity: 0.9, roughness: 0.4 }), MAX); this.kreuz.count = 0; this.kreuz.frustumCulled = false; sz.add(this.kreuz);
  var bl = kugel(1.35, 22, 16); bl.translate(0, 0.85, 0);
  this.blase = new T.InstancedMesh(bl, new T.MeshBasicMaterial({ color: 0x6ad0ff, transparent: true, opacity: 0.28, blending: T.AdditiveBlending, depthWrite: false }), AM); this.blase.count = 0; this.blase.frustumCulled = false; this.blase.renderOrder = 4; sz.add(this.blase);
  /* Schatten-Fleck unter Fliegern */
  var sf = new T.CircleGeometry(0.5, 20); sf.rotateX(-PI / 2);
  this.schattenFleck = new T.InstancedMesh(sf, new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }), MAX); this.schattenFleck.count = 0; this.schattenFleck.frustumCulled = false; sz.add(this.schattenFleck);
  this.bossObj = null; this.bossArt = '';
};
Welt.prototype.gegnerBild = function (L, dt) {
  var M = this.tmpM, Q = this.tmpQ, V = this.tmpV, S = this.tmpS, E = this.tmpE, C = this.tmpC, uhr = this.uhr, self = this;
  var z = {}, za = 0, zh = 0, zf = 0, zk = 0, zb = 0, zs = 0, zm = 0, art;
  /* Obergrenzen = vorhandener Platz (sonst würde über den Speicher hinaus gezeichnet – am Handy könnten dann alle Gegner einer Sorte verschwinden) */
  var pA = this.augen.instanceMatrix.count, pM = this.mund.instanceMatrix.count, pH = this.haube.instanceMatrix.count, pK = this.kreuz.instanceMatrix.count;
  var pB = this.blase.instanceMatrix.count, pF = this.fluegel.instanceMatrix.count, pS = this.schattenFleck.instanceMatrix.count;
  for (art in this.gKoerper) z[art] = 0;
  var gesehen = {}, boss = null;
  var liste = L ? L.gegner : [];
  var gTon = (this.th && this.th.gTon) || null;   // helle Welten: Gegnerfarben kräftiger, damit sie sich vom Boden abheben
  for (var i = 0; i < liste.length; i++) {
    var g = liste[i]; if (g.tot) continue;
    gesehen[g.id] = 1;
    var a = this.anz[g.id], tx = px(g.x), tz = pz(g.y);
    if (!a) { a = this.anz[g.id] = { x: tx, z: tz, rw: g.luft ? PI / 2 : PI / 2, sp: hash(g.id), hp: g.hp, auf: 0 }; }
    var vx = tx - a.x, vz = tz - a.z;
    a.x = tx; a.z = tz;
    if (vx * vx + vz * vz > 1e-7) { var soll = Math.atan2(-vz, vx), d = Math.atan2(Math.sin(soll - a.rw), Math.cos(soll - a.rw)); a.rw += d * Math.min(1, dt * 10); }
    a.auf = Math.min(1, a.auf + dt * 4);
    if (g.boss) { boss = g; a.g = g; continue; }
    var m = this.gKoerper[g.art] || this.gKoerper.krabbler, gr = 0.27 * (GGROESSE[g.art] || 1) * (0.55 + 0.45 * a.auf);
    if (!this.gKoerper[g.art] || z[g.art] >= m.instanceMatrix.count) continue;   // unbekannte Sorte bzw. kein Platz mehr: diesen einen nicht zeichnen
    var hupf = g.luft ? 0 : Math.abs(Math.sin(uhr * (g.art === 'flitzer' ? 16 : 10) + a.sp * 9)), y = g.luft ? 1.05 + Math.sin(uhr * 3 + a.sp * 7) * 0.08 : hupf * 0.06 * (g.art === 'riese' ? 0.5 : 1);
    var quetsch = g.luft ? 0 : (1 - hupf) * 0.12;
    if (g.treffT > 0) quetsch -= 0.12;
    E.set(0, a.rw, 0); Q.setFromEuler(E); V.set(a.x, y, a.z); S.set(gr * (1 + quetsch * 0.5), gr * (1 - quetsch), gr * (1 + quetsch * 0.5));
    M.compose(V, Q, S); m.setMatrixAt(z[g.art], M);
    C.setHex(GFARBE[g.art] || 0xffffff);
    if (gTon && gTon[g.art]) C.setHex(gTon[g.art]);
    if (g.bremse > 0) C.lerp(this.eisblau, 0.55);
    if (g.gift.length) C.lerp(this.giftlila, 0.3 + Math.sin(uhr * 10) * 0.1);
    if (g.treffT > 0) C.lerp(this.weiss, Math.min(1, g.treffT * 6));
    m.setColorAt(z[g.art], C); z[g.art]++;
    if (g.art === 'riese') { V.set(a.x, y + gr * 0.25, a.z); S.set(gr * 0.85, gr * 0.85, gr * 0.85); M.compose(V, Q, S); }
    /* Flieger und Flitzer sind länger als die anderen – Augen nach vorn schieben, sonst stecken sie im Körper */
    else if (g.art === 'flieger') { var vf = gr * 0.3; V.set(a.x + Math.cos(a.rw) * vf, y - gr * 1.0, a.z - Math.sin(a.rw) * vf); M.compose(V, Q, S); }
    else if (g.art === 'flitzer') { var vr = gr * 0.36; V.set(a.x + Math.cos(a.rw) * vr, y - gr * 0.3, a.z - Math.sin(a.rw) * vr); S.set(gr, gr * 0.9, gr); M.compose(V, Q, S); }
    /* Mund (nicht beim Felsen-Riesen) */
    if (g.art !== 'riese' && zm < pM) {
      var md = (MUND_VOR[g.art] || 0) * gr, mx = Math.cos(a.rw) * md, mz = -Math.sin(a.rw) * md;
      V.x += mx; V.z += mz; M.compose(V, Q, S); this.mund.setMatrixAt(zm++, M);
      V.x -= mx; V.z -= mz; M.compose(V, Q, S);
    }
    /* Augen zwinkern ab und zu */
    var blinz = (((uhr + a.sp * 7) % 3.7) + 3.7) % 3.7 < 0.1;
    if (blinz) { S.y *= 0.15; V.y += gr * 0.95; M.compose(V, Q, S); }
    if (za < pA) this.augen.setMatrixAt(za++, M);
    if (blinz) { S.y /= 0.15; }
    if (g.art === 'panzer' && zh < pH) { V.set(a.x, y, a.z); S.set(gr, gr * (1 - quetsch), gr); M.compose(V, Q, S); this.haube.setMatrixAt(zh++, M); }
    if (g.art === 'heiler' && zk < pK) { V.set(a.x, y, a.z); S.set(gr, gr, gr); E.set(0, uhr * 2, 0); Q.setFromEuler(E); M.compose(V, Q, S); this.kreuz.setMatrixAt(zk++, M); E.set(0, a.rw, 0); Q.setFromEuler(E); }
    if (g.schild > 0 && zb < pB) { V.set(a.x, y, a.z); var bs = gr * (1 + Math.sin(uhr * 5 + a.sp * 6) * 0.03); S.set(bs, bs, bs); M.compose(V, Q, S); this.blase.setMatrixAt(zb++, M); }
    if (g.luft && zf + 2 <= pF && zs < pS) {
      var schlag = Math.sin(uhr * 28 + a.sp * 9);
      [-1, 1].forEach(function (s) {
        E.set(s * (0.35 + schlag * 0.55), a.rw, 0, 'YXZ'); Q.setFromEuler(E);
        V.set(a.x, y + gr * 0.55, a.z); S.set(gr, gr, gr * s); M.compose(V, Q, S); self.fluegel.setMatrixAt(zf++, M);
      });
      E.set(0, a.rw, 0); Q.setFromEuler(E);
      V.set(a.x, 0.02, a.z); S.set(gr * 1.3, 1, gr * 1.3); M.compose(V, Q, S); this.schattenFleck.setMatrixAt(zs++, M);
    }
    /* Gift-Bläschen, Frost-Glitzer */
    if (g.gift.length && Math.random() < dt * 6) this.gl.neu(a.x + (Math.random() - 0.5) * 0.3, y + gr * 1.8, a.z + (Math.random() - 0.5) * 0.3, 0, 0.5, 0, 0xc07aff, 0.14, 0.6, 0, 0.5, 1);
    if (g.bremse > 0 && Math.random() < dt * 4) this.gl.neu(a.x + (Math.random() - 0.5) * 0.4, y + gr * 1.2, a.z + (Math.random() - 0.5) * 0.4, 0, -0.2, 0, 0xcff6ff, 0.1, 0.5, 0, 0);
    if (g.brand && Math.random() < dt * 10) this.gl.neu(a.x + (Math.random() - 0.5) * 0.3, y + gr * 1.4, a.z + (Math.random() - 0.5) * 0.3, 0, 0.9, 0, 0xff8a2a, 0.16, 0.4, 0, 0.5);
  }
  for (art in this.gKoerper) { var mm = this.gKoerper[art]; mm.count = z[art]; mm.instanceMatrix.needsUpdate = true; if (mm.instanceColor) mm.instanceColor.needsUpdate = true; }
  [[this.augen, za], [this.haube, zh], [this.fluegel, zf], [this.kreuz, zk], [this.blase, zb], [this.schattenFleck, zs], [this.mund, zm]].forEach(function (p) { p[0].count = p[1]; p[0].instanceMatrix.needsUpdate = true; });
  for (var id in this.anz) if (!gesehen[id]) delete this.anz[id];
  this.bossBild(L, boss, dt);
  return boss;
};

/* ================= Endgegner (je Welt ein eigenes Modell, ohne Arme) ================= */
Welt.prototype.baueBoss = function (art) {
  var g = new T.Group(), teile = {}, self = this;
  function mat(f, o) { o = o || {}; var m = new T.MeshPhysicalMaterial({ color: f, roughness: o.r === undefined ? 0.35 : o.r, metalness: o.m || 0, clearcoat: o.cc === undefined ? 0.8 : o.cc, clearcoatRoughness: 0.15, emissive: o.e || 0, emissiveIntensity: o.ei || 0, transparent: !!o.op, opacity: o.op || 1, map: o.map || null }); return m; }
  function teil(geo, m, x, y, z) { var t = new T.Mesh(geo, m); t.position.set(x || 0, y || 0, z || 0); t.castShadow = true; g.add(t); return t; }
  var weissM = mat(0xffffff, { r: 0.2 }), schwarzM = mat(0x141018, { r: 0.2 });
  /* hoch = Blick schräg nach oben (Bogenmaß), damit die Pupillen auch von der Kamera schräg oben zu sehen sind */
  function augen(x, y, zz, r, hoch) {
    var px = r * 0.62 * Math.cos(hoch || 0), py = r * 0.62 * Math.sin(hoch || 0);
    [-1, 1].forEach(function (s) { var a = teil(kugel(r, 16, 12), weissM, x, y, s * zz); a.scale.set(0.75, 1.1, 1); var p = teil(kugel(r * 0.52, 12, 8), schwarzM, x + px, y + py, s * zz * 0.95); (teile.pupillen = teile.pupillen || []).push(p); });
  }
  /* freches Grinsen nach vorn (+x) – wie bei den kleinen Gegnern; y = Mundwinkel, der Bogen hängt um r darunter */
  var mundM = mat(0x3a1420, { r: 0.45, cc: 0 });
  function mund(x, y, r) { var m = new T.TorusGeometry(r, r * 0.22, 8, 18, PI); m.rotateZ(PI); m.rotateY(PI / 2); teil(m, mundM, x, y, 0); }
  if (art === 'schleim') {
    teile.koerper = teil(kugel(1, 32, 24), mat(0x5ae06a, { r: 0.12, cc: 1, op: 0.88, e: 0x1a8a2a, ei: 0.35 }), 0, 0.62, 0); teile.koerper.scale.set(0.78, 0.66, 0.78);
    for (var i = 0; i < 5; i++) { var bl = teil(kugel(0.08 + hash(i) * 0.06, 10, 8), mat(0xc8ffd0, { r: 0.1, op: 0.7 }), (hash(i + 3) - 0.5) * 0.7, 0.4 + hash(i + 9) * 0.6, (hash(i + 5) - 0.5) * 0.7); }
    var kr = [teil(zyl(0.32, 0.36, 0.2, 20), mat(0xffcf3a, { m: 1, r: 0.25 }), 0, 1.38, 0)];
    for (i = 0; i < 5; i++) { var sp = teil(new T.ConeGeometry(0.07, 0.2, 8), mat(0xffcf3a, { m: 1, r: 0.25 }), Math.cos(i * 1.257) * 0.3, 1.56, Math.sin(i * 1.257) * 0.3); }
    teil(kugel(0.07, 10, 8), mat(0xff3a5a, { e: 0xff2a4a, ei: 0.6 }), 0.36, 1.4, 0);
    augen(0.62, 0.86, 0.26, 0.16); mund(0.75, 0.64, 0.15);
    teile.hoehe = 1.7;
  } else if (art === 'kaefer') {
    teile.koerper = teil(kugel(1, 28, 18), mat(0x1a2a4a, { r: 0.3 }), 0, 0.5, 0); teile.koerper.scale.set(0.95, 0.42, 0.62);
    var schaleM = mat(0x2ab8a8, { m: 0.7, r: 0.18, cc: 1 });
    [-1, 1].forEach(function (s) { var sh = teil(new T.SphereGeometry(1, 24, 14, 0, PI, 0, PI / 2), schaleM, -0.08, 0.56, s * 0.02); sh.scale.set(0.86, 0.55, 0.62 * s); sh.rotation.y = 0; });
    teil(kugel(0.36, 18, 12), mat(0x1a2a4a, { r: 0.3 }), 0.86, 0.5, 0);
    var horn = teil(new T.ConeGeometry(0.1, 0.5, 12), mat(0xffe0a0, { r: 0.3 }), 1.12, 0.78, 0); horn.rotation.z = -0.7;
    for (i = 0; i < 6; i++) { var bein = teil(zyl(0.035, 0.025, 0.42, 6), mat(0x101820), -0.45 + (i % 3) * 0.42, 0.2, (i < 3 ? 1 : -1) * 0.52); bein.rotation.x = (i < 3 ? 1 : -1) * 0.7; (teile.beine = teile.beine || []).push(bein); }
    augen(1.08, 0.6, 0.18, 0.1); mund(1.2, 0.46, 0.07);
    teile.hoehe = 1.3;
  } else if (art === 'schnecke') {
    /* kräftigere Blautöne: auf dem eisblauen Frostgipfel-Boden ging die helle Schnecke sonst unter */
    teile.koerper = teil(kugel(1, 28, 16), mat(0x7ab8f4, { r: 0.2, cc: 1 }), 0.15, 0.32, 0); teile.koerper.scale.set(1.05, 0.32, 0.45);
    var hausM = mat(0xf4f8ff, { r: 0.25, cc: 1, e: 0x6ab8ff, ei: 0.12 }), streifM = mat(0x2f62c8, { r: 0.25, cc: 0.8 });
    for (i = 0; i < 4; i++) { var ring = teil(new T.TorusGeometry(0.52 - i * 0.12, 0.17 - i * 0.03, 12, 28), i % 2 ? streifM : hausM, -0.2 + i * 0.03, 0.92 + i * 0.05, 0); ring.rotation.x = 0; }
    teil(kugel(0.18, 14, 10), hausM, -0.12, 1.02, 0);
    teile.haus = g.children.slice(-5);
    [-1, 1].forEach(function (s) { var st = teil(zyl(0.04, 0.05, 0.42, 8), mat(0x7ab8f4), 0.98, 0.62, s * 0.14); st.rotation.z = -0.5; st.rotation.x = s * 0.25; var au = teil(kugel(0.1, 12, 10), weissM, 1.1, 0.84, s * 0.19); var pu = teil(kugel(0.05, 8, 6), schwarzM, 1.17, 0.85, s * 0.19); (teile.pupillen = teile.pupillen || []).push(pu); });
    mund(1.16, 0.4, 0.06);
    teile.hoehe = 1.5;
  } else if (art === 'pilz') {
    teile.koerper = teil(zyl(0.38, 0.46, 0.9, 22), mat(0xfff0d8, { r: 0.5 }), 0, 0.45, 0);
    var hut = teil(new T.SphereGeometry(0.9, 28, 14, 0, PI * 2, 0, PI / 2), mat(0xe8344a, { r: 0.35, cc: 1 }), 0, 0.82, 0); hut.scale.set(1, 0.68, 1);
    teile.hut = hut;
    for (i = 0; i < 9; i++) { var w = i * 0.7, rr = 0.3 + (i % 3) * 0.2, dp = teil(kugel(0.09 + (i % 2) * 0.04, 10, 8), mat(0xffffff, { r: 0.4 }), Math.cos(w) * rr, 0.82 + Math.sqrt(Math.max(0, 0.81 - rr * rr)) * 0.66, Math.sin(w) * rr); dp.scale.y = 0.5; }
    teil(new T.TorusGeometry(0.42, 0.06, 8, 22), mat(0xfff0d8, { r: 0.5 }), 0, 0.62, 0).rotation.x = PI / 2;
    /* Gesicht vorn am Hutrand (am Stiel war es von oben unter dem Hut versteckt) */
    augen(0.74, 1.12, 0.22, 0.14, 0.7); mund(0.885, 0.9, 0.1);
    teile.hoehe = 1.55;
  } else if (art === 'drache') {
    var rot = mat(0xd8341e, { r: 0.35, cc: 0.6 }), bauch = mat(0xffc87a, { r: 0.5 }), hornM = mat(0xfff0c8, { r: 0.4 });
    teile.koerper = teil(kugel(1, 26, 18), rot, 0, 0, 0); teile.koerper.scale.set(0.75, 0.42, 0.42);
    teil(kugel(1, 20, 14), bauch, 0.05, -0.12, 0).scale.set(0.6, 0.3, 0.34);
    var kopf = teil(kugel(0.32, 20, 14), rot, 0.82, 0.18, 0); kopf.scale.set(1.2, 0.9, 0.9);
    teil(new T.BoxGeometry(0.34, 0.16, 0.26), rot, 1.12, 0.12, 0);
    [-1, 1].forEach(function (s) { var hh = teil(new T.ConeGeometry(0.06, 0.3, 8), hornM, 0.7, 0.46, s * 0.14); hh.rotation.z = 0.9; });
    var schwanz = []; for (i = 0; i < 4; i++) { var sw = teil(kugel(0.2 - i * 0.04, 12, 10), rot, -0.7 - i * 0.26, -0.02 + i * 0.03, 0); schwanz.push(sw); }
    teil(new T.ConeGeometry(0.1, 0.24, 4), rot, -1.78, 0.1, 0).rotation.z = PI / 2;
    teile.schwanz = schwanz;
    var flM = mat(0xff8a3a, { r: 0.5, cc: 0.2 }); flM.side = T.DoubleSide;
    teile.fluegel = [-1, 1].map(function (s) {
      var sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(-0.5, 1.15); sh.quadraticCurveTo(-0.15, 0.95, 0.05, 1.05); sh.quadraticCurveTo(0.2, 0.8, 0.35, 0.9); sh.quadraticCurveTo(0.42, 0.5, 0.5, 0.45); sh.lineTo(0.45, 0);
      var fg = new T.ShapeGeometry(sh); fg.rotateX(-PI / 2); if (s < 0) fg.scale(1, 1, -1);
      var piv = new T.Group(); piv.position.set(0, 0.15, s * 0.22); var fm = new T.Mesh(fg, flM); fm.castShadow = true; piv.add(fm); g.add(piv); piv.userData.s = s; return piv;
    });
    augen(1.02, 0.32, 0.17, 0.09); mund(1.295, 0.13, 0.06);
    teile.luft = true; teile.hoehe = 1.2; teile.glut = [1.32, 0.14];
  } else if (art === 'wal') {
    var blau = mat(0x2a4ab8, { r: 0.3, cc: 1 }), hell = mat(0xc8d8ff, { r: 0.4 });
    teile.koerper = teil(kugel(1, 30, 20), blau, 0, 0, 0); teile.koerper.scale.set(1.15, 0.55, 0.58);
    teil(kugel(1, 24, 14), hell, 0.1, -0.2, 0).scale.set(0.95, 0.38, 0.48);
    /* Schwanz-Fluke mit zwei Lappen (Drehpunkt am Körper, damit sie auf und ab schlägt) */
    var fs = new T.Shape(); fs.moveTo(0, 0); fs.quadraticCurveTo(-0.12, 0.42, -0.44, 0.55); fs.quadraticCurveTo(-0.3, 0.22, -0.27, 0); fs.quadraticCurveTo(-0.3, -0.22, -0.44, -0.55); fs.quadraticCurveTo(-0.12, -0.42, 0, 0);
    var flG = new T.ExtrudeGeometry(fs, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 10 }); flG.translate(0, 0, -0.025); flG.rotateX(-PI / 2);
    var fl1 = teil(flG, blau, -1.0, 0.05, 0); teile.flosse = fl1;
    [-1, 1].forEach(function (s) { var sf = teil(new T.BoxGeometry(0.4, 0.05, 0.25), blau, 0.25, -0.25, s * 0.58); sf.rotation.x = s * 0.5; });
    /* Sternbild auf dem Rücken: goldene Sterne liegen AUF der Haut (Lage folgt der Rundung) und funkeln (bossBild) */
    var sternM = mat(0xffe27a, { m: 0.35, r: 0.25, cc: 0.5, e: 0xffb81a, ei: 0.75 }), sternG = drehe(sternForm(), -PI / 2, 0, 0), auf = new T.Vector3(0, 1, 0);
    teile.sterne = [[-0.74, 0.05, 1.7], [-0.46, -0.2, 1.45], [-0.18, 0.14, 2.1], [0.1, -0.15, 1.6], [0.38, 0.09, 1.85], [-0.2, -0.36, 1.3], [-0.5, 0.3, 1.35]].map(function (p) {
      var wx = p[0], wz = p[1], wy = 0.55 * Math.sqrt(Math.max(0, 1 - (wx / 1.15) * (wx / 1.15) - (wz / 0.58) * (wz / 0.58)));
      var st = teil(sternG, sternM, wx, wy + 0.006, wz), n = new T.Vector3(wx / 1.3225, wy / 0.3025, wz / 0.3364).normalize();
      st.quaternion.setFromUnitVectors(auf, n); st.rotateY(hash(wx * 9 + wz) * PI); st.scale.setScalar(p[2]); st.userData.s = p[2];
      return st;
    });
    augen(0.95, 0.12, 0.34, 0.1); mund(1.09, -0.05, 0.14);
    teile.luft = true; teile.hoehe = 1.2; teile.schweif = [-1.4, 0.05];
  }
  g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
  g.userData.teile = teile;
  return g;
};
Welt.prototype.bossBild = function (L, b, dt) {
  if (!b) {   /* kein Endgegner (mehr): auch Schild-Blase und Flug-Schatten weg – sonst blieben sie am Ort seines Sturzes stehen */
    if (this.bossObj) this.bossObj.visible = false;
    if (this.bossBlase) this.bossBlase.visible = false;
    if (this.bossSchatten) this.bossSchatten.visible = false;
    return;
  }
  if (!this.bossObj || this.bossArt !== b.art) {
    if (this.bossObj) { this.szene.remove(this.bossObj); this.bossObj.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
    this.bossObj = this.baueBoss(b.art); this.bossArt = b.art; this.szene.add(this.bossObj);
  }
  var o = this.bossObj, a = this.anz[b.id], te = o.userData.teile, uhr = this.uhr;
  o.visible = true;
  var gross = 0.78 * Math.min(1, (a.auf || 0) * 1.2) * (b.w % 100 === 0 ? 1.25 : 1);
  var y = te.luft ? 1.25 + Math.sin(uhr * 1.6) * 0.1 : 0;
  var hupf = te.luft ? 0 : Math.abs(Math.sin(uhr * 4)) * 0.05;
  o.position.set(a.x, y + hupf, a.z); o.rotation.y = a.rw; o.scale.setScalar(gross);
  if (te.koerper && !te.luft) { var q = 1 + Math.sin(uhr * 8) * 0.04; te.koerper.scale.y = te.koerper.userData.sy || (te.koerper.userData.sy = te.koerper.scale.y); te.koerper.scale.y = te.koerper.userData.sy * q; }
  if (te.fluegel) te.fluegel.forEach(function (p) { p.rotation.x = p.userData.s * Math.sin(uhr * 6) * 0.7; });
  if (te.schwanz) te.schwanz.forEach(function (s, i) { s.position.z = Math.sin(uhr * 4 - i * 0.7) * 0.08 * i; });
  if (te.flosse) te.flosse.rotation.z = Math.sin(uhr * 3) * 0.3;
  if (te.beine) te.beine.forEach(function (bn, i) { bn.rotation.z = Math.sin(uhr * 12 + i * 1.7) * 0.4; });
  if (te.haus) { var zu = b.haus ? 1 : 0; o.userData.zu = (o.userData.zu || 0) + (zu - (o.userData.zu || 0)) * Math.min(1, dt * 8); te.koerper.scale.x = 1.05 * (1 - o.userData.zu * 0.6); }
  if (te.hut) te.hut.rotation.y = Math.sin(uhr * 2) * 0.1;
  /* Sternwal: Rücken-Sterne funkeln nacheinander, hinter der Schwanzflosse bleibt eine Spur aus Sternenstaub zurück */
  if (te.sterne) te.sterne.forEach(function (s, i) { s.scale.setScalar(s.userData.s * (0.85 + 0.3 * Math.max(0, Math.sin(uhr * 2.2 + i * 1.9)))); });
  if (te.schweif && dt > 0 && Math.random() < dt * 18) {
    var fx = te.schweif[0] * gross, cw = Math.cos(a.rw), sw = Math.sin(a.rw);
    this.gl.neu(a.x + fx * cw + (Math.random() - 0.5) * 0.3, y + te.schweif[1] * gross, a.z - fx * sw + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.12, -0.22 - Math.random() * 0.15, (Math.random() - 0.5) * 0.12,
      Math.random() < 0.6 ? 0xffe27a : 0xbfe4ff, 0.28 + Math.random() * 0.18, 1.3, 0, 0);
  }
  /* Feuerdrache: kleine Glutfunken stieben aus den Nüstern nach vorn */
  if (te.glut && dt > 0 && Math.random() < dt * 10) {
    var gx = te.glut[0] * gross, gc = Math.cos(a.rw), gs = Math.sin(a.rw), gv = 0.5 + Math.random() * 0.4;
    this.gl.neu(a.x + gx * gc, y + te.glut[1] * gross, a.z - gx * gs, gc * gv + (Math.random() - 0.5) * 0.3, 0.25 + Math.random() * 0.3, -gs * gv + (Math.random() - 0.5) * 0.3,
      Math.random() < 0.5 ? 0xff7a1a : 0xffc04a, 0.24 + Math.random() * 0.14, 0.7, 0, 1.2);
  }
  /* Treffer-Blitz: die eigene Leuchtfarbe wird VOR dem ersten Blitz gemerkt (sonst bliebe er nach einem Treffer im allerersten Bild für immer weiß) */
  if (te.koerper) {
    var km = te.koerper.material, kd = km.userData;
    if (kd.ei === undefined) { kd.ei = km.emissiveIntensity; kd.em = km.emissive.getHex(); }
    if (b.treffT > 0) { km.emissive.setHex(0xffffff); km.emissiveIntensity = b.treffT * 3; }
    else { km.emissive.setHex(kd.em); km.emissiveIntensity = kd.ei; }
  }
  if (b.schild > 0) { if (!this.bossBlase) { this.bossBlase = new T.Mesh(kugel(1.6, 28, 18), new T.MeshBasicMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.22, blending: T.AdditiveBlending, depthWrite: false })); this.szene.add(this.bossBlase); } this.bossBlase.visible = true; this.bossBlase.position.set(a.x, y + 0.5 * gross, a.z); this.bossBlase.scale.setScalar(gross * (1 + Math.sin(uhr * 4) * 0.03)); }
  else if (this.bossBlase) this.bossBlase.visible = false;
  if (te.luft) {
    if (!this.bossSchatten) { this.bossSchatten = new T.Mesh(drehe(new T.CircleGeometry(0.9, 24), -PI / 2, 0, 0), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.25, depthWrite: false })); this.szene.add(this.bossSchatten); }
    this.bossSchatten.visible = true; this.bossSchatten.position.set(a.x, 0.02, a.z); this.bossSchatten.scale.setScalar(gross * 1.4);
  } else if (this.bossSchatten) this.bossSchatten.visible = false;
};

/* ================= Geschosse ================= */
var GESCHOSS = { pfeil: 'pfeil', eispfeil: 'pfeil', stachel: 'pfeil', pfeilregen: 'pfeil', kanone: 'kugel', gletscher: 'kugel', vulkan: 'kugel', frost: 'splitter', frostgift: 'splitter', gift: 'tropfen', saeure: 'tropfen', meteor: 'meteor' };
Welt.prototype.baueGeschosse = function () {
  var sz = this.szene, MAX = 140, self = this;
  function im(geo, mat) { var m = new T.InstancedMesh(geo, mat, MAX); m.count = 0; m.frustumCulled = false; sz.add(m); for (var i = 0; i < MAX; i++) m.setColorAt(i, self.weiss); return m; }
  var pf = zusammen([farbig(drehe(zyl(0.012, 0.012, 0.3, 6), 0, 0, PI / 2), 0xd8b080), farbig(schiebe(drehe(new T.ConeGeometry(0.03, 0.08, 8), 0, 0, -PI / 2), 0.18, 0, 0), 0xe8eef4), farbig(schiebe(new T.BoxGeometry(0.07, 0.045, 0.006), -0.13, 0, 0), 0xff6a5a)]);
  this.gs = {
    pfeil: im(pf, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })),
    kugel: im(kugel(0.085, 14, 10), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.7 })),
    splitter: im(drehe(new T.OctahedronGeometry(0.075, 0), 0, 0, PI / 2), new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0x3ab0ff, emissiveIntensity: 0.9, roughness: 0.1 })),
    tropfen: im(kugel(0.075, 12, 8), new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0x9a3aff, emissiveIntensity: 0.9, roughness: 0.2 })),
    meteor: im(kugel(0.17, 16, 12), new T.MeshStandardMaterial({ color: 0xffb04a, emissive: 0xff5a10, emissiveIntensity: 1.6, roughness: 0.6 }))
  };
  this.gsFarbe = { kanone: 0x2a2e38, gletscher: 0xb8f0ff, vulkan: 0xff7a2a, eispfeil: 0x9ae8ff, stachel: 0xc89aff, pfeilregen: 0xfff0c0, saeure: 0x9aff4a, frostgift: 0xd8b8ff };
};
Welt.prototype.geschossBild = function (L, dt) {
  var M = this.tmpM, Q = this.tmpQ, V = this.tmpV, S = this.tmpS, E = this.tmpE, C = this.tmpC, z = {}, n;
  for (n in this.gs) z[n] = 0;
  var liste = L ? L.geschosse : [];
  for (var i = 0; i < liste.length; i++) {
    var s = liste[i], art = GESCHOSS[s.art] || 'kugel', m = this.gs[art];
    var rest = Math.sqrt((s.zx - s.x) * (s.zx - s.x) + (s.zy - s.y) * (s.zy - s.y)), f = s.s / Math.max(0.001, s.s + rest);
    var bogen = (s.w.bogen || 0) * 1.4 * Math.sin(f * PI), y = 0.75 + bogen - f * 0.35;
    var x = px(s.x), zz = pz(s.y);
    var dx = s.zx - s.x, dy = s.zy - s.y, dl = Math.sqrt(dx * dx + dy * dy) || 1, steig = (s.w.bogen || 0) * 1.4 * PI * Math.cos(f * PI) / Math.max(0.5, s.s + rest);
    E.set(0, Math.atan2(-dy, dx), Math.atan(steig), 'YZX'); Q.setFromEuler(E);
    var sc = art === 'meteor' ? 1 + Math.sin(this.uhr * 20) * 0.1 : (s.art === 'gletscher' || s.art === 'vulkan' ? 1.35 : 1);
    V.set(x, y, zz); S.set(sc, sc, sc); M.compose(V, Q, S);
    if (z[art] < m.instanceMatrix.count) { m.setMatrixAt(z[art], M); m.setColorAt(z[art], C.setHex(this.gsFarbe[s.art] || 0xffffff)); z[art]++; }
    /* Schweif */
    var fa = TFARBE[s.art] || 0xffffff;
    if (art === 'meteor' || s.art === 'vulkan') { if (Math.random() < 0.9) this.gl.neu(x, y, zz, (Math.random() - 0.5) * 0.4, 0.3, (Math.random() - 0.5) * 0.4, Math.random() < 0.5 ? 0xffd04a : 0xff5a1a, art === 'meteor' ? 0.5 : 0.3, 0.35, 0, 1); }
    else if (art === 'splitter' || art === 'tropfen' || s.art === 'gletscher') { if (Math.random() < 0.5) this.gl.neu(x, y, zz, 0, 0, 0, fa, 0.16, 0.25, 0, 0); }
    else if (art === 'pfeil' && Math.random() < 0.35) this.gl.neu(x, y, zz, 0, 0, 0, fa, 0.08, 0.18, 0, 0);
  }
  for (n in this.gs) { var mm = this.gs[n]; mm.count = z[n]; mm.instanceMatrix.needsUpdate = true; if (mm.instanceColor) mm.instanceColor.needsUpdate = true; }
};

/* ================= Effekte ================= */
Welt.prototype.baueEffekte = function () {
  var sz = this.szene, i;
  this.gl = new Glimmer(sz, this.tex.glanz, this.handy ? 1400 : 2400);
  this.dunst = new Glimmer(sz, this.tex.glanz, 400, true);   /* (Platz für Schneeflocken + Sieg-Feuerwerk gleichzeitig) */
  /* Druckwellen-Ringe */
  this.wellen = [];
  var rg = new T.RingGeometry(0.82, 1, 48); rg.rotateX(-PI / 2);
  for (i = 0; i < 14; i++) {
    var m = new T.Mesh(rg, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
    m.visible = false; m.renderOrder = 5; sz.add(m); this.wellen.push({ m: m, t: 0, d: 1, r: 1 });
  }
  /* Blitz- und Strahl-Stücke: Kern (dünn, weiß) + Schein (dick, farbig) */
  var MAXS = 220, bx = new T.BoxGeometry(1, 1, 1); bx.translate(0.5, 0, 0);
  this.seg = []; this.segN = 0;
  this.segKern = new T.InstancedMesh(bx, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: T.AdditiveBlending, depthWrite: false }), MAXS);
  this.segSchein = new T.InstancedMesh(bx, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false }), MAXS);
  [this.segKern, this.segSchein].forEach(function (m) { m.count = 0; m.frustumCulled = false; m.renderOrder = 6; for (var k = 0; k < MAXS; k++) m.setColorAt(k, new T.Color(1, 1, 1)); sz.add(m); });
  this.segMax = MAXS;
};
Welt.prototype.welle = function (x, z, r, farbe, d, y) {
  for (var i = 0; i < this.wellen.length; i++) {
    var w = this.wellen[i]; if (w.t > 0) continue;
    w.t = d || 0.45; w.d = w.t; w.r = r; w.m.position.set(x, y || 0.05, z); w.m.material.color.setHex(farbe); w.m.visible = true; return;
  }
};
Welt.prototype.funken = function (x, y, z, farbe, n, v, s, l, gr) {
  for (var i = 0; i < n; i++) {
    var a = Math.random() * PI * 2, b = Math.random() * PI, sp = v * (0.3 + Math.random() * 0.9);
    this.gl.neu(x, y, z, Math.cos(a) * Math.sin(b) * sp, Math.abs(Math.cos(b)) * sp * 0.9 + 0.3, Math.sin(a) * Math.sin(b) * sp, farbe, s * (0.6 + Math.random() * 0.8), l * (0.6 + Math.random() * 0.7), gr == null ? 5 : gr, 1.5);
  }
};
Welt.prototype.staub = function (x, z, farbe, n) {
  for (var i = 0; i < n; i++) { var a = Math.random() * PI * 2, v = 0.6 + Math.random() * 0.8; this.dunst.neu(x + Math.cos(a) * 0.3, 0.1, z + Math.sin(a) * 0.3, Math.cos(a) * v, 0.3 + Math.random() * 0.4, Math.sin(a) * v, farbe, 0.35 + Math.random() * 0.3, 0.5 + Math.random() * 0.3, 0, 2.5, 1); }
  this.welle(x, z, 0.75, 0xffffff, 0.3);
};
Welt.prototype.funkelSaeule = function (x, z, farbe) {
  for (var i = 0; i < 18; i++) this.gl.neu(x + (Math.random() - 0.5) * 0.5, 0.1 + Math.random() * 0.3, z + (Math.random() - 0.5) * 0.5, 0, 1.2 + Math.random() * 1.6, 0, Math.random() < 0.5 ? 0xffe68a : farbe, 0.28 + Math.random() * 0.16, 0.7 + Math.random() * 0.4, 0, 1.2);
  /* ein paar gemalte Funken dazu – reine Leuchtfunken verschwinden auf hellem Sand und Schnee */
  var c = this.saeuleFarbe || (this.saeuleFarbe = new T.Color()); c.setHex(farbe).lerp(this.goldTief || (this.goldTief = new T.Color(0xff9a00)), 0.5);
  for (i = 0; i < 7; i++) this.dunst.neu(x + (Math.random() - 0.5) * 0.45, 0.15 + Math.random() * 0.3, z + (Math.random() - 0.5) * 0.45, 0, 1.1 + Math.random() * 1.4, 0, c, 0.2 + Math.random() * 0.08, 0.6 + Math.random() * 0.35, 0, 1.2, 0);
  this.welle(x, z, 0.65, farbe, 0.4);
};
/* Ein Super-Turm entsteht: Lichtsäulen, zwei Ringe, Blüte in seiner Farbe (zusätzlich gemalt, damit man sie auch auf hellem Boden sieht) */
Welt.prototype.superGeburt = function (x, z, farbe) {
  this.welle(x, z, 2.4, farbe, 0.7); this.welle(x, z, 1.5, 0xffffff, 0.45);
  this.licht(x, 1.6, z, farbe, 9, 0.6);
  this.funkelSaeule(x, z, farbe); this.funkelSaeule(x, z, 0xffffff);
  this.funken(x, 1, z, farbe, 30, 3.4, 0.36, 0.9, 3);
  this.funken(x, 1, z, 0xffe27a, 14, 2.4, 0.3, 0.7, 3);
  var c = this.superFarbe || (this.superFarbe = new T.Color()); c.setHex(farbe).multiplyScalar(0.8);
  for (var i = 0; i < 16; i++) { var a = (i / 16) * PI * 2, v = 2 + Math.random() * 0.8; this.dunst.neu(x, 0.9, z, Math.cos(a) * v, 1.2 + Math.random() * 0.8, Math.sin(a) * v, c, 0.32 + Math.random() * 0.1, 0.7 + Math.random() * 0.25, 3, 1.6, 0); }
};
Welt.prototype.licht = function (x, y, z, farbe, staerke, d) {
  var best = this.blitzLicht[0];
  for (var i = 1; i < this.blitzLicht.length; i++) if (this.blitzLicht[i].t < best.t) best = this.blitzLicht[i];
  best.l.position.set(x, y, z); best.l.color.setHex(farbe); best.t = d || 0.18; best.d = best.t; best.i = staerke;
};
Welt.prototype.strich = function (x0, y0, z0, x1, y1, z1, farbe, dick, l) {
  var s = this.seg.length < this.segMax ? (this.seg.push({}), this.seg[this.seg.length - 1]) : null;
  if (!s) return;
  s.a = [x0, y0, z0]; s.b = [x1, y1, z1]; s.f = farbe; s.d = dick; s.l = l; s.m = l;
};
Welt.prototype.zickzack = function (a, b, farbe, dick, l, j) {
  var n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) * 3)), alt = a;
  for (var k = 1; k <= n; k++) {
    var f = k / n, w = k === n ? 0 : (j || 0.16);
    var p = [a[0] + (b[0] - a[0]) * f + (Math.random() - 0.5) * w, a[1] + (b[1] - a[1]) * f + (Math.random() - 0.5) * w * 0.7, a[2] + (b[2] - a[2]) * f + (Math.random() - 0.5) * w];
    this.strich(alt[0], alt[1], alt[2], p[0], p[1], p[2], farbe, dick, l); alt = p;
  }
};
Welt.prototype.ziehHoehe = function (g) { return g && g.luft ? 1.15 : 0.3; };
Welt.prototype.turmSpitze = function (t) { var sup = !!K.SUPER[t.art]; return [px(t.x + 0.5), (sup ? SUPER_H + 0.5 : SOCKEL_H[t.lv] + 0.32), pz(t.y + 0.5)]; };
Welt.prototype.ereignis = function (e, L) {
  var c, x, z, i, fa;
  switch (e.a) {
    case 'schuss': {
      var sp = this.turmSpitze(e.t), w = e.t.dreh;
      fa = TFARBE[e.art] || 0xffffff;
      var mx = sp[0] + Math.cos(w) * 0.32, mz = sp[2] + Math.sin(w) * 0.32;
      this.funken(mx, sp[1] - 0.1, mz, fa, e.art === 'kanone' || e.art === 'gletscher' || e.art === 'vulkan' || e.art === 'meteor' ? 7 : 3, 1.4, 0.14, 0.22, 1);
      if (e.art === 'kanone' || e.art === 'vulkan' || e.art === 'meteor' || e.art === 'gletscher') { this.dunst.neu(mx, sp[1] - 0.1, mz, Math.cos(w) * 0.6, 0.4, Math.sin(w) * 0.6, 0xe8e0d8, 0.45, 0.6, 0, 2, 1); this.licht(mx, sp[1], mz, 0xffb060, 1.5, 0.1); }
      break;
    }
    case 'treffer':
      x = px(e.x); z = pz(e.y); fa = TFARBE[e.art] || 0xffffff;
      this.funken(x, e.luft ? 1.1 : 0.35, z, fa, e.leer ? 2 : 5, 1.6, 0.22, 0.28, 3);
      if (e.art === 'frost' || e.art === 'eispfeil') this.funken(x, 0.4, z, 0xe8fbff, 4, 1, 0.18, 0.45, 2);
      break;
    case 'knall': {
      x = px(e.x); z = pz(e.y); var r = e.r || 1;
      var farben = e.art === 'gletscher' ? [0xe8fbff, 0x8ad8ff, 0xffffff] : e.art === 'saeure' ? [0x9aff4a, 0xc07aff, 0xe8ffb0] : e.art === 'frostgift' ? [0xd8b8ff, 0x9ae8ff, 0xffffff] : e.art === 'meteor' ? [0xfff0a0, 0xff8a2a, 0xff3a1a] : [0xfff0a0, 0xffa040, 0xff5a1a];
      for (i = 0; i < 3; i++) this.funken(x, 0.3, z, farben[i], Math.round(6 * r) + 4, 2.4 * r, 0.22, 0.5, 4);
      this.funken(x, 0.4, z, farben[0], 6, 1.2, 0.5, 0.25, 0);
      for (i = 0; i < 5; i++) this.dunst.neu(x + (Math.random() - 0.5) * r * 0.6, 0.25, z + (Math.random() - 0.5) * r * 0.6, (Math.random() - 0.5) * 0.8, 0.6 + Math.random() * 0.5, (Math.random() - 0.5) * 0.8, e.art === 'saeure' ? 0xb8e8a0 : e.art === 'gletscher' ? 0xf0f8ff : 0x9a9088, 0.6 * r, 0.9, 0, 1.8, 1);
      this.welle(x, z, r, farben[1], 0.42);
      this.licht(x, 0.8, z, farben[1], 4 * r, 0.16);
      if (e.art === 'meteor') { this.welle(x, z, r * 1.4, 0xffffff, 0.6); this.wackle(0.12); }
      else if (r > 1.4) this.wackle(0.05);
      break;
    }
    case 'blitz': {
      var tt = this.turmSpitze(e.t), p0 = [tt[0], tt[1] + 0.12, tt[2]];
      fa = TFARBE[e.art] || 0xffe66a;
      for (i = 1; i < e.pts.length; i++) {
        var gp = e.pts[i], hh = this.ziehHoehe(this.naheGegner(L, gp[0], gp[1])), p1 = [px(gp[0]), hh, pz(gp[1])];
        this.zickzack(p0, p1, fa, 0.05, 0.16, 0.22); this.funken(p1[0], p1[1], p1[2], fa, 4, 1.4, 0.14, 0.25, 2); p0 = p1;
      }
      this.licht(tt[0], tt[1] + 0.3, tt[2], fa, 2.2, 0.1);
      break;
    }
    case 'strahl': {
      var st = this.turmSpitze(e.t), q0 = [st[0], st[1] - 0.02, st[2]];
      fa = TFARBE[e.art] || 0xfff0a0;
      for (i = 1; i < e.pts.length; i++) {
        var sp2 = e.pts[i], h2 = this.ziehHoehe(this.naheGegner(L, sp2[0], sp2[1])), q1 = [px(sp2[0]), h2, pz(sp2[1])];
        this.strich(q0[0], q0[1], q0[2], q1[0], q1[1], q1[2], fa, 0.09, 0.22);
        this.funken(q1[0], q1[1], q1[2], fa, 8, 1.8, 0.2, 0.3, 2); this.welle(q1[0], q1[2], 0.4, fa, 0.25, q1[1]); q0 = q1;
      }
      this.licht(st[0], st[1], st[2], fa, 2.5, 0.14);
      break;
    }
    case 'funke': this.zickzack([px(e.x0), 0.4, pz(e.y0)], [px(e.x1), 0.4, pz(e.y1)], 0xffe68a, 0.03, 0.12, 0.12); break;
    case 'tot': {
      var g = e.g, a = this.anz[g.id]; x = a ? a.x : px(g.x); z = a ? a.z : pz(g.y);
      var y = g.luft ? 1.05 : 0.3; c = (this.th && this.th.gTon && this.th.gTon[g.art]) || GFARBE[g.art] || 0xffffff;
      if (!g.boss) {
        this.funken(x, y, z, c, g.art === 'riese' ? 22 : 12, 2.2, 0.34, 0.55, 6);
        this.funken(x, y, z, 0xffffff, 5, 1.5, 0.2, 0.3, 4);
        /* „Plopp“: kleine Wolke in der Gegnerfarbe – normal gemalt statt leuchtend, damit sie auch auf hellem Gras und Schnee zu sehen ist */
        var wk = this.plopFarbe || (this.plopFarbe = new T.Color()), wn = g.art === 'riese' ? 9 : g.art === 'klein' ? 3 : 5, ws = g.art === 'riese' ? 1.5 : g.art === 'klein' ? 0.7 : 1;
        wk.setHex(c).lerp(this.weiss, 0.45);
        for (i = 0; i < wn; i++) { var ww = Math.random() * PI * 2, wv = 0.6 + Math.random() * 0.6; this.dunst.neu(x + Math.cos(ww) * 0.12, y, z + Math.sin(ww) * 0.12, Math.cos(ww) * wv, 0.35 + Math.random() * 0.4, Math.sin(ww) * wv, wk, (0.4 + Math.random() * 0.2) * ws, 0.42 + Math.random() * 0.2, 0, 3, 1); }
        this.welle(x, z, g.art === 'riese' ? 1 : 0.55, c, 0.32);
        if (g.art === 'riese') this.wackle(0.06);
      }
      this.pop(x, y + 0.4, z, '+' + K.fmt(e.gold), '#ffd84a', g.boss ? 1.6 : 1);
      break;
    }
    case 'bossWeg': {
      var bg = e.g, ba = this.anz[bg.id]; x = ba ? ba.x : px(bg.x); z = ba ? ba.z : pz(bg.y);
      var by = bg.luft ? 1.25 : 0.5;
      for (i = 0; i < 4; i++) this.funken(x, by, z, [0xfff0a0, 0xff8a2a, 0xffffff, 0xff5ab8][i], 30, 4.5, 0.32, 1.1, 4);
      for (i = 0; i < 40; i++) this.gl.neu(x, by + 0.5, z, (Math.random() - 0.5) * 5, 3 + Math.random() * 4, (Math.random() - 0.5) * 5, [0xff4a6a, 0xffd23f, 0x4ad8ff, 0x8aff6a, 0xd08cff][i % 5], 0.3, 2.2, 5, 0.6);
      /* Konfetti zusätzlich deckend in kräftigen Farben – leuchtende Teilchen allein verschwinden auf hellem Gras, Sand und Schnee */
      for (i = 0; i < 36; i++) this.dunst.neu(x, by + 0.5, z, (Math.random() - 0.5) * 5.5, 3 + Math.random() * 4.5, (Math.random() - 0.5) * 5.5,
        [0xff2f55, 0xff9a00, 0x1fb2ff, 0x34d24a, 0xa458ff, 0xffc800][i % 6], 0.3 + Math.random() * 0.12, 1.9 + Math.random() * 0.6, 5, 0.6, 1);
      this.welle(x, z, 3.2, 0xffffff, 0.8); this.welle(x, z, 2.2, 0xffd23f, 0.6);
      this.licht(x, 1.5, z, 0xfff0c0, 9, 0.5); this.wackle(0.3);
      break;
    }
    case 'leck': {
      var bu = this.burg.position;
      this.funken(bu.x, 0.8, bu.z - 0.2, 0xff4a4a, 16, 2.4, 0.32, 0.5, 4);
      this.welle(bu.x, bu.z - 0.4, 1.3, 0xff3a3a, 0.5);
      this.licht(bu.x, 1, bu.z, 0xff3a3a, 4, 0.3); this.wackle(e.g.boss ? 0.35 : 0.1);
      this.herzPuls = 1;
      break;
    }
    case 'fund': {
      x = px(e.x); z = pz(e.y); var sf = K.SELTEN[e.d.s].farbe;
      for (i = 0; i < 26; i++) this.gl.neu(x + (Math.random() - 0.5) * 0.3, 0.2, z + (Math.random() - 0.5) * 0.3, 0, 1.6 + Math.random() * 2.4, 0, i % 2 ? 0xffffff : parseInt(sf.slice(1), 16), 0.3, 1, 0, 0.6);
      this.welle(x, z, 0.8, parseInt(sf.slice(1), 16), 0.5);
      this.pop(x, 1.2, z, (K.dingDef(e.d.id) || {}).sym || '🎁', sf, 1.6);
      break;
    }
    case 'fundGold': {   /* Tasche voll: Fund wird zu Gold – kurzer Goldregen an der Stelle */
      x = px(e.x); z = pz(e.y);
      for (i = 0; i < 16; i++) this.gl.neu(x + (Math.random() - 0.5) * 0.3, 0.3, z + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 1.2, 1.4 + Math.random() * 1.6, (Math.random() - 0.5) * 1.2, 0xffd23f, 0.28, 0.9, 0, 0.6);
      this.pop(x, 1.1, z, '+' + e.gold, '#ffd23f', 1.2);
      break;
    }
    case 'welle': this.portalPuls = e.boss ? 2 : 1; if (e.boss) this.wackle(0.2); break;
    case 'boss': this.portalPuls = 2.5; this.wackle(0.25); break;
    case 'heil': x = px(e.x); z = pz(e.y); this.welle(x, z, 1.3, 0x6aff7a, 0.5);
      for (i = 0; i < 5; i++) this.gl.neu(x + (Math.random() - 0.5) * 1.2, 0.3, z + (Math.random() - 0.5) * 1.2, 0, 0.8, 0, 0x8aff8a, 0.28, 0.6, 0, 0.5);
      /* dazu deckende Tropfen in kräftigem Grün – sonst sieht man das Heilen auf Gras gar nicht */
      for (i = 0; i < 5; i++) this.dunst.neu(x + (Math.random() - 0.5) * 1, 0.35, z + (Math.random() - 0.5) * 1, 0, 0.9 + Math.random() * 0.4, 0, 0x14a04a, 0.27 + Math.random() * 0.08, 0.65, 0, 0.5, 1);
      break;
    case 'schildWeg': { var sa = this.anz[e.g.id]; if (sa) {
      this.funken(sa.x, 0.5, sa.z, 0x9ae8ff, 14, 2.2, 0.26, 0.4, 3); this.welle(sa.x, sa.z, 0.6, 0x6ad0ff, 0.3);
      /* blaue Scherben, normal gemalt – auch auf Schnee und hellem Sand zu sehen */
      var sc = this.scherbFarbe || (this.scherbFarbe = new T.Color(0x2f8ee8));
      for (i = 0; i < 7; i++) { var sw = Math.random() * PI * 2, sv = 1.2 + Math.random() * 0.9; this.dunst.neu(sa.x, 0.6, sa.z, Math.cos(sw) * sv, 1 + Math.random() * 0.8, Math.sin(sw) * sv, sc, 0.22 + Math.random() * 0.08, 0.45 + Math.random() * 0.2, 5, 1, 0); }
    } break; }
    case 'schildNeu': { var sn = this.anz[e.g.id]; if (sn) this.welle(sn.x, sn.z, 1.6, 0x8ad8ff, 0.6, 1.2); break; }
    case 'ruf': { var ra = this.anz[e.g.id]; if (ra) { this.funken(ra.x, 0.6, ra.z, GFARBE.krabbler, 18, 2.4, 0.22, 0.5, 5); this.wackle(0.08); } break; }
    case 'krit': this.pop(px(e.x), 0.9, pz(e.y), '×3', '#ff6a3a', 1.2); break;
    case 'welleFertig': {
      /* kleiner Jubel: Funkenregen über der Burg */
      var wb = this.burg.position;
      this.funkelSaeule(wb.x - 0.55, wb.z - 0.1, 0xffd23f); this.funkelSaeule(wb.x + 0.55, wb.z - 0.1, 0x8ad8ff);
      if (e.nr % 10 === 0) this.feuerwerk = Math.max(this.feuerwerk || 0, 1.6);
      break;
    }
    case 'sieg': this.feuerwerk = 6; this.wackle(0.2); break;
  }
};
/* Feuerwerk über dem Brett (Sieg, geschaffte Endgegner-Welle) */
Welt.prototype.feuerwerkBild = function (dt) {
  if (!(this.feuerwerk > 0)) return;
  this.feuerwerk -= dt; this.fwT = (this.fwT || 0) - dt;
  if (this.fwT > 0) return;
  this.fwT = 0.18 + Math.random() * 0.22;
  var x = (Math.random() - 0.5) * B * 0.85, z = (Math.random() - 0.5) * H * 0.8, y = 3.5 + Math.random() * 2.5;
  var fi = Math.floor(Math.random() * 6), f = [0xff4a6a, 0xffd23f, 0x4ad8ff, 0x8aff6a, 0xd08cff, 0xffffff][fi];
  /* kurze Leuchtspur darunter – wie die aufsteigende Rakete */
  for (var k = 1; k <= 5; k++) this.gl.neu(x, y - k * 0.45, z, 0, 0.3, 0, 0xffe7a0, 0.26, 0.08 + (6 - k) * 0.05, 0, 0, 0);
  this.gl.neu(x, y, z, 0, 0, 0, f, 2.4, 0.16, 0, 0, 0);
  this.funken(x, y, z, f, 34, 5, 0.42, 1.1, 1.6);
  this.funken(x, y, z, 0xffffff, 10, 2.2, 0.26, 0.5, 1.6);
  /* dieselbe Blüte noch einmal normal gemalt: Leuchtfunken allein verschwinden auf hellem Sand und Schnee */
  /* (kräftigere Farben als die Leuchtfunken, damit sie sich vom hellen Boden abheben) */
  var fc = this.fwFarbe || (this.fwFarbe = new T.Color()); fc.setHex([0xff2f55, 0xff9a00, 0x1fb2ff, 0x34d24a, 0xa458ff, 0xff6a00][fi]);
  for (var i = 0; i < 26; i++) {
    var a = (i / 26) * PI * 2 + Math.random() * 0.25, b = (Math.random() - 0.5) * 1.3, v = 3.8 + Math.random() * 1;
    this.dunst.neu(x, y, z, Math.cos(a) * Math.cos(b) * v, Math.sin(b) * v + 0.4, Math.sin(a) * Math.cos(b) * v, fc, 0.42 + Math.random() * 0.14, 0.9 + Math.random() * 0.4, 1, 1.4, 0);
  }
  this.licht(x, y, z, f, 6, 0.4);
};
Welt.prototype.naheGegner = function (L, x, y) {
  if (!L) return null; var best = null, bd = 0.04;
  for (var i = 0; i < L.gegner.length; i++) { var g = L.gegner[i], d = (g.x - x) * (g.x - x) + (g.y - y) * (g.y - y); if (d < bd) { bd = d; best = g; } }
  return best;
};
Welt.prototype.wackle = function (s) { this.wackel = Math.min(0.45, Math.max(this.wackel, s)); };
Welt.prototype.pop = function (x, y, z, text, farbe, gr) {
  /* Gold-Zahlen dicht beieinander zusammenzählen, statt sie zu stapeln */
  var m = /^\+([\d.,]+)$/.exec(text), zahl = m ? +m[1].replace(/[.,]/g, '') : 0;   // unter 10.000 nur Tausender-Punkt (englisch: Komma)
  if (zahl) for (var i = this.pops.length - 1; i >= 0; i--) {
    var o = this.pops[i];
    if (o.zahl && o.t < 0.45 && o.farbe === farbe && Math.abs(o.x - x) < 1.3 && Math.abs(o.z - z) < 1.3) {
      /* dieselbe Zahlen-Schreibweise wie überall im Spiel (auch auf Englisch/Spanisch) */
      o.zahl += zahl; o.text = '+' + K.fmt(o.zahl); o.t = Math.min(o.t, 0.12); o.gr = Math.min(1.7, Math.max(o.gr, gr || 1) + 0.04); return;
    }
  }
  if (this.pops.length > 40) this.pops.shift();
  this.pops.push({ x: x, y: y, z: z, t: 0, d: 1.1, text: text, farbe: farbe, gr: gr || 1, zahl: zahl });
};

/* ================= Farbwelt + Landschaft ================= */
Welt.prototype.thema = function (nr) {
  var th = this.th = THEMEN[nr % THEMEN.length], sz = this.szene, self = this;
  this.themaNr = nr;
  /* alte Bilder freigeben, bevor neue gemalt werden – sonst sammelt sich bei jedem neuen Spiel Grafikspeicher an */
  [sz.background, this.feldMat.map, this.feldMat.emissiveMap, this.erdMat.map, this.bodenMat.map].forEach(function (t) { if (t && t.dispose) t.dispose(); });
  sz.background = himmelTex(th);
  sz.fog = new T.Fog(th.nebel, 18, 48);
  this.hemi.color.setHex(th.licht[0]); this.hemi.groundColor.setHex(th.licht[1]); this.hemi.intensity = th.licht[2];
  this.sonne.color.setHex(th.sonne[0]); this.sonne.intensity = th.sonne[1];
  var ft = feldTex(th);
  this.feldMat.map = ft.map; this.feldMat.emissiveMap = ft.glut; this.feldMat.emissive.setHex(ft.glut ? ft.glutFarbe : 0x000000); this.feldMat.emissiveIntensity = ft.glut ? ft.glutStark : 0;
  this.feldMat.needsUpdate = true;
  this.erdMat.map = erdTex(th); this.erdMat.needsUpdate = true;
  this.rahmenMat.color.setHex(th.rahmen);
  this.bodenMat.map = bodenTex(th); this.bodenMat.needsUpdate = true;
  this.spurMat.color.setHex(th.weg);
  this.portalMat.color.setHex(th.portal); this.portalLicht.color.setHex(th.portal);
  this.kappeMat.color.setHex(th.kappe); this.felsMat.color.setHex(th.fels);
  this.kappeMat.emissive = new T.Color(th.detail === 'moos' ? 0x0a2a16 : th.detail === 'sterne' ? 0x2a2070 : th.detail === 'lava' ? 0x3a1004 : 0x000000);
  this.burgDachMat.color.setHex(th.nacht ? 0x8a5aff : 0x4a7adf);
  /* Nachtwelten: Gegner leuchten leicht in ihrer eigenen Farbe – sonst gehen z. B. graue Panzerlinge auf dunklem Moos unter */
  if (this.gMat) for (var ga in this.gMat) { var gm = this.gMat[ga]; gm.emissive.setHex(GFARBE[ga]); gm.emissiveIntensity = th.nacht ? (ga === 'panzer' || ga === 'riese' ? 0.45 : 0.28) : 0; }
  if (this.haube) { this.haube.material.emissive.setHex(0x6a7890); this.haube.material.emissiveIntensity = th.nacht ? 0.55 : 0; }
  this.felsZeichen = -1;
  this.baueDeko(th);
  this.luftT = 0;
};
/* Deko rundherum: Bäume, Kakteen, Tannen, Riesenpilze, Lavafelsen, Kristalle – als Sammel-Formen */
Welt.prototype.baueDeko = function (th) {
  var sz = this.szene;
  if (this.deko) { sz.remove(this.deko); this.deko.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); if (o.isInstancedMesh && o.dispose) o.dispose(); }); }   /* Sammel-Formen haben eigene Puffer */
  var g = this.deko = new T.Group(); sz.add(g);
  var R = zufallsQuelle(77 + this.themaNr * 13), self = this;
  var vc = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  var arten = [];
  function baum(stamm, krone, kroneF) {
    var t = farbig(schiebe(zyl(0.09, 0.13, 0.7, 8), 0, 0.35, 0), stamm), kk = [];
    kk.push(farbig(schiebe(kugel(0.46, 12, 9), 0, 0.95, 0), krone)); kk.push(farbig(schiebe(kugel(0.34, 10, 8), 0.24, 0.78, 0.12), kroneF)); kk.push(farbig(schiebe(kugel(0.3, 10, 8), -0.2, 1.22, -0.08), kroneF));
    return zusammen([t].concat(kk));
  }
  function tanne(f, schnee) {
    var t = [farbig(schiebe(zyl(0.07, 0.1, 0.4, 8), 0, 0.2, 0), 0x6a4a32)];
    for (var i = 0; i < 3; i++) { t.push(farbig(schiebe(new T.ConeGeometry(0.5 - i * 0.12, 0.6, 10), 0, 0.55 + i * 0.36, 0), f)); if (schnee) t.push(farbig(schiebe(new T.ConeGeometry(0.3 - i * 0.07, 0.22, 10), 0, 0.77 + i * 0.36, 0), 0xffffff)); }
    return zusammen(t);
  }
  function blume(f) { return zusammen([farbig(schiebe(zyl(0.012, 0.012, 0.22, 5), 0, 0.11, 0), 0x3a8a2a), farbig(schiebe(kugel(0.06, 8, 6), 0, 0.24, 0), f), farbig(schiebe(kugel(0.03, 6, 4), 0, 0.27, 0.03), 0xffe04a)]); }
  function busch(f) { return zusammen([farbig(schiebe(kugel(0.3, 10, 8), 0, 0.2, 0), f), farbig(schiebe(kugel(0.22, 10, 8), 0.22, 0.15, 0.05), f), farbig(schiebe(kugel(0.2, 10, 8), -0.18, 0.14, -0.1), f)]); }
  function stein(f) { var s = felsForm(Math.floor(R() * 100), 0); return farbig(schiebe(s, 0, 0.3, 0), f); }
  function pilz(hut, stiel) { var h = new T.SphereGeometry(0.42, 14, 8, 0, PI * 2, 0, PI / 2); h.scale(1, 0.7, 1); h.translate(0, 0.62, 0); return zusammen([farbig(schiebe(zyl(0.1, 0.14, 0.66, 10), 0, 0.33, 0), stiel), farbig(h, hut)]); }
  function kaktus() { return zusammen([farbig(schiebe(kugel(0.28, 12, 10), 0, 0.26, 0), 0x4a9a4a), farbig(schiebe(kugel(0.07, 6, 4), 0, 0.55, 0), 0xff6ab8)]); }
  function agave() { var t = []; for (var i = 0; i < 7; i++) { var b = new T.ConeGeometry(0.06, 0.55, 5); b.translate(0, 0.27, 0); b.rotateZ(0.6); b.rotateY(i * 0.9); t.push(farbig(b, 0x6aa86a)); } return zusammen(t); }
  function kristall(f) { var t = []; for (var i = 0; i < 4; i++) { var k = new T.OctahedronGeometry(0.16 + R() * 0.12, 0); k.scale(0.7, 2.2, 0.7); k.rotateZ((R() - 0.5) * 0.7); k.translate((R() - 0.5) * 0.4, 0.3, (R() - 0.5) * 0.4); t.push(farbig(k, f)); } return zusammen(t); }
  function huegel(f) { var h = kugel(1, 20, 12); h.scale(1, 0.3, 1); return farbig(h, f); }
  var leucht = null, bc = new T.Color(th.boden[1]).multiplyScalar(0.92).getHex();
  function huegelB() { return huegel(bc); }
  if (th.deko === 'wiese') arten = [[baum(0x7a5232, 0x4aa83a, 0x5ec04a), 26, 1.1], [busch(0x4a9a36), 20, 0.9], [blume(0xff6ab8), 70, 1], [blume(0xffffff), 60, 1], [blume(0xb48aff), 50, 1], [stein(0xa8a49a), 12, 0.8], [huegelB(), 10, 5]];
  else if (th.deko === 'wueste') arten = [[kaktus(), 26, 1.2], [agave(), 22, 1], [stein(0xd09a62), 26, 1], [huegelB(), 14, 5], [busch(0xa89a5a), 14, 0.8]];
  else if (th.deko === 'frost') arten = [[tanne(0x2a6a4a, true), 40, 1.2], [stein(0xb8c8e0), 16, 0.9], [kristall(0xbfe8ff), 14, 1], [huegelB(), 14, 5]];
  else if (th.deko === 'pilze') { arten = [[pilz(0xe83a4a, 0xf4e8d8), 16, 1.5], [pilz(0x6ad8ff, 0xd8f0ff), 14, 1.2], [pilz(0xffb03a, 0xf4e8d8), 14, 1], [tanne(0x1e3a2a, false), 22, 1.4], [busch(0x2a5a3a), 18, 1], [huegelB(), 12, 5]]; leucht = 0x6affd0; }
  else if (th.deko === 'lava') { arten = [[stein(0x3a2a26), 34, 1.2], [kristall(0xff6a2a), 14, 0.9], [huegelB(), 12, 5], [stein(0x4a3630), 20, 0.7]]; leucht = 0xff6a1a; }
  else if (th.deko === 'sterne') { arten = [[kristall(0xb89aff), 26, 1.2], [kristall(0x8ad8ff), 20, 1], [stein(0x4a4480), 22, 0.9], [huegelB(), 10, 5]]; leucht = 0xb89aff; }
  var M = this.tmpM, Q = this.tmpQ, V = this.tmpV, S = this.tmpS, E = this.tmpE;
  arten.forEach(function (a, ai) {
    var istLeucht = leucht && (th.deko === 'pilze' ? ai < 3 : th.deko === 'lava' ? ai === 1 : ai < 2);
    var mat = istLeucht ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: leucht, emissiveIntensity: th.deko === 'pilze' ? 0.35 : 0.8 }) : vc;
    var m = new T.InstancedMesh(a[0], mat, a[1]), n = 0;
    var torX = K.EX + 0.5 - B / 2, burgX = K.AX + 0.5 - B / 2;
    for (var k = 0; k < a[1] * 6 && n < a[1]; k++) {
      var w, d, x, z;
      /* gut ein Viertel landet gezielt in den Streifen, die man im Hochformat sieht: hinter dem Tor und neben der Burg.
         Vorn bei der Burg nur Kleines (Blumen, Büsche, Steine), damit nichts das Spielfeld verdeckt. */
      if (a[2] < 5 && R() < 0.28) {
        var oben = a[2] > 1.05 || R() < 0.5;
        x = (R() < 0.5 ? -1 : 1) * (2.2 + R() * 4.4); z = oben ? -H / 2 - 1.8 - R() * 3.4 : H / 2 + 1.5 + R() * 2.3;
        if (oben ? Math.abs(x - torX) < 2.1 : Math.abs(x - burgX) < 2.5) continue;
      } else {
        w = R() * PI * 2; d = a[2] >= 5 ? 16 + R() * 12 : 5.5 + R() * 13;
        x = Math.cos(w) * d * 0.9; z = Math.sin(w) * d * 1.05 - 1;
        if (Math.abs(x) < B / 2 + 1.1 && Math.abs(z) < H / 2 + 2.2) continue;
        if (Math.abs(x) < 1.6 && z < -H / 2 && z > -H / 2 - 4) continue;   /* vor dem Tor frei */
      }
      var s = a[2] * (0.7 + R() * 0.6);
      E.set(0, R() * PI * 2, 0); Q.setFromEuler(E); V.set(x, a[2] >= 5 ? -1.3 : -1.05, z); S.set(s, s * (a[2] >= 5 ? 0.5 + R() * 0.4 : 1), s); M.compose(V, Q, S);
      m.setMatrixAt(n++, M);
    }
    m.count = n; m.castShadow = a[2] < 5; m.receiveShadow = true; g.add(m);
  });
  /* Mauer-Schmuck: kleine Liebe zum Detail oben auf den Mauern – je Welt anders (sitzt nur auf gut der Hälfte, damit es nicht gleichförmig wirkt) */
  function klein(geo, s, x, z, y) { geo.scale(s, s, s); geo.translate(x, y || 0, z); return geo; }
  function buschel(f) { var t = []; for (var i = 0; i < 5; i++) { var b = new T.ConeGeometry(0.02, 0.17, 4); b.translate(0, 0.085, 0); b.rotateZ((i - 2) * 0.28); b.rotateY(i * 1.3); t.push(farbig(b, f)); } return zusammen(t); }
  function zapfen(z, l, quer) { var c = new T.ConeGeometry(0.034, l, 6); c.rotateX(PI); c.translate(0.46, -0.06 - l / 2, z); if (quer) c.rotateY(-PI / 2); return farbig(c, 0x9adcff); }
  function bluete(f) { var t = []; for (var i = 0; i < 5; i++) { var b = kugel(0.052, 8, 6); b.scale(1, 0.42, 1); b.translate(Math.cos(i * 1.2566) * 0.058, 0.025, Math.sin(i * 1.2566) * 0.058); t.push(farbig(b, f)); } t.push(farbig(schiebe(kugel(0.036, 8, 6), 0, 0.04, 0), 0xffd23a)); return zusammen(t); }
  var ms = null;
  if (th.deko === 'wiese') ms = [klein(bluete(0xff6ab8), 1.05, 0.22, 0.2), klein(bluete(0xffffff), 0.85, 0.31, -0.07), klein(bluete(0xb48aff), 0.95, -0.25, -0.22), klein(buschel(0x9ae06a), 1.1, -0.28, 0.22)];
  else if (th.deko === 'wueste') ms = [klein(stein(0xd8a86a), 0.16, 0.24, 0.2), klein(stein(0xb8743a), 0.12, 0.33, -0.06), klein(stein(0xf0c88e), 0.1, -0.3, 0.28), klein(kaktus(), 0.44, -0.22, -0.2)];
  else if (th.deko === 'frost') ms = [zapfen(-0.3, 0.16), zapfen(-0.1, 0.24), zapfen(0.12, 0.13), zapfen(0.3, 0.2), zapfen(-0.28, 0.2, true), zapfen(-0.05, 0.13, true), zapfen(0.2, 0.22, true), klein(kristall(0x8ad0ff), 0.34, -0.2, -0.2)];
  else if (th.deko === 'pilze') ms = [klein(pilz(0x6ad8ff, 0xd8f0ff), 0.22, 0.24, 0.2), klein(pilz(0xff6ab8, 0xf4e8d8), 0.16, 0.34, -0.03), klein(pilz(0xffb03a, 0xf4e8d8), 0.13, -0.28, -0.24)];
  else if (th.deko === 'lava') ms = [klein(kristall(0xff7a2a), 0.3, 0.2, 0.18), klein(kristall(0xffb04a), 0.22, -0.26, -0.2)];
  else if (th.deko === 'sterne') ms = [klein(kristall(0xffd86a), 0.36, 0.22, 0.2), klein(kristall(0x6af0ff), 0.28, -0.25, -0.22)];
  this.mauerSchmuck = null;
  if (ms) {
    var msMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
    if (leucht) { msMat.emissive = new T.Color(th.deko === 'sterne' ? 0xfff2c8 : leucht); msMat.emissiveIntensity = th.deko === 'pilze' ? 0.3 : th.deko === 'lava' ? 0.5 : 0.45; }
    var msm = this.mauerSchmuck = new T.InstancedMesh(zusammen(ms), msMat, 120);
    msm.count = 0; msm.frustumCulled = false; msm.castShadow = false; msm.receiveShadow = true; g.add(msm);
  }
  /* glühende Lava-Pfützen bzw. leuchtende Flecken */
  if (th.deko === 'lava') {
    var lm = new T.MeshBasicMaterial({ color: 0xff7a1a });
    for (var i = 0; i < 10; i++) { var p = new T.Mesh(new T.CircleGeometry(0.6 + R() * 1.2, 20), lm); p.rotation.x = -PI / 2; var ww = R() * PI * 2, dd = 7 + R() * 10; p.position.set(Math.cos(ww) * dd, -1.03, Math.sin(ww) * dd); if (Math.abs(p.position.x) < B / 2 + 2 && Math.abs(p.position.z) < H / 2 + 2) continue; g.add(p); }
  }
};

/* ================= Größe & Kamera ================= */
Welt.prototype.groesse = function (raender) {
  if (raender) this.raender = raender;
  var b = this.buehne.getBoundingClientRect(), w = Math.max(1, Math.round(b.width)), h = Math.max(1, Math.round(b.height));
  this.w = w; this.h = h;
  this.r.setSize(w, h, false);
  var dpr = this.r.getPixelRatio();
  this.ov.width = Math.round(w * dpr); this.ov.height = Math.round(h * dpr); this.dpr = dpr;
  this.passeKamera();
};
/* Kamera so stellen, dass Brett, Tor und Burg zwischen die Leisten passen. Hochkant: Tor oben, Burg unten.
   Quer: das Brett liegt auf der Seite – Tor links, Burg rechts. */
Welt.prototype.passeKamera = function () {
  var cam = this.cam, w = this.w, h = this.h; if (!w || !h) return;
  var R0 = this.raender, frei = (w - (R0.links || 0) - (R0.rechts || 0)) / Math.max(1, h - (R0.oben || 0) - (R0.unten || 0));
  cam.aspect = w / h; this.quer = frei > 1.25;
  cam.fov = this.quer ? 30 : 34; cam.updateProjectionMatrix();
  this.gl.mat.uniforms.uPx.value = this.dunst.mat.uniforms.uPx.value = (h * this.dpr) / (2 * Math.tan(cam.fov * PI / 360));
  var R = this.raender, oben = 1 - 2 * Math.min(0.35, R.oben / h), unten = -1 + 2 * Math.min(0.4, R.unten / h);
  var links = -1 + 2 * Math.min(0.45, (R.links || 0) / w), rechts = 1 - 2 * Math.min(0.45, (R.rechts || 0) / w);
  var tilt = (this.quer ? 50 : 58) * PI / 180, az = this.quer ? -PI / 2 : 0;
  var ziel = new T.Vector3(0, 0, 0.3), d = 22, v = this.tmpV;
  var ecken = [[-B / 2, 0, -H / 2], [B / 2, 0, -H / 2], [-B / 2, 0, H / 2], [B / 2, 0, H / 2], [0, 1.5, pz(-0.95)], [-0.8, 0, pz(H + 1.6)], [0.8, 0, pz(H + 1.6)], [0, 1.5, pz(H + 0.95)]];
  for (var it = 0; it < 40; it++) {
    var ca = Math.cos(tilt) * d;
    cam.position.set(ziel.x + Math.sin(az) * ca, ziel.y + Math.sin(tilt) * d, ziel.z + Math.cos(az) * ca); cam.lookAt(ziel); cam.updateMatrixWorld();
    var x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (var i = 0; i < ecken.length; i++) { v.set(ecken[i][0], ecken[i][1], ecken[i][2]).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
    var fx = (x1 - x0) / ((rechts - links) * 0.97), fy = (y1 - y0) / ((oben - unten) * 0.98), f = Math.max(fx, fy);
    d *= 1 + (f - 1) * 0.7;
    /* mittig zwischen die Leisten schieben */
    var mx = (x0 + x1) / 2 - (links + rechts) / 2, my = (y0 + y1) / 2 - (oben + unten) / 2;
    var rx = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), ry = new T.Vector3(-Math.sin(az), 0, -Math.cos(az));
    ziel.addScaledVector(rx, mx * d * 0.22); ziel.addScaledVector(ry, my * d * 0.26);
  }
  this.kamBasis = cam.position.clone(); this.kamZiel = ziel.clone(); this.kamAbstand = d; this.kamAz = az; this.kamTilt = tilt;
  var f0 = this.szene.fog; if (f0) { f0.near = d + 2; f0.far = d + 30; }
  cam.far = d + 60; cam.updateProjectionMatrix();
};
/* Bildschirm → Kästchen */
Welt.prototype.zelle = function (cx, cy) {
  var b = this.r.domElement.getBoundingClientRect();
  var v = new T.Vector2(((cx - b.left) / b.width) * 2 - 1, -((cy - b.top) / b.height) * 2 + 1);
  /* wackelt das Bild gerade (großer Knall), zählt die ruhige Kamera – sonst landet ein Tippen leicht ein Feld daneben */
  var cam = this.cam, ruhig = this.wackel > 0.002 && this.kamBasis && !this.demo && !this.lupe;
  if (ruhig) { var vorher = cam.position.clone(); cam.position.copy(this.kamBasis); cam.lookAt(this.kamZiel); cam.updateMatrixWorld(); }
  this.ray.setFromCamera(v, cam);
  if (ruhig) { cam.position.copy(vorher); cam.lookAt(this.kamZiel); cam.updateMatrixWorld(); }
  var p = new T.Vector3(); if (!this.ray.ray.intersectPlane(this.ebene, p)) return null;
  var x = Math.floor(p.x + B / 2), y = Math.floor(p.z + H / 2);
  return { x: x, y: y, drin: x >= 0 && x < B && y >= 0 && y < H, fx: p.x + B / 2, fy: p.z + H / 2 };
};
Welt.prototype.aufSchirm = function (x, y, z) {
  var v = this.tmpV.set(x, y, z).project(this.cam);
  return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h, v.z];
};
/* Mitte eines Kästchens auf dem Bildschirm (für Sprechblasen und Menüs) */
Welt.prototype.zelleSchirm = function (x, y, hoehe) { return this.aufSchirm(px(x + 0.5), hoehe || 0, pz(y + 0.5)); };

/* ================= Spur des Weges ================= */
Welt.prototype.spurBauen = function (L) {
  this.spurNr = L.wegNr;
  var weg = K.weg(L), pts = [[px(K.EX + 0.5), pz(-1.0)]];
  weg.forEach(function (p) { pts.push([px(p[0] + 0.5), pz(p[1] + 0.5)]); });
  if (weg.length && weg[weg.length - 1][1] === H - 1) pts.push([px(K.AX + 0.5), pz(H + 0.55)]);
  /* Ecken abrunden */
  var glatt = [pts[0]];
  for (var i = 1; i < pts.length - 1; i++) {
    var a = pts[i - 1], b = pts[i], c = pts[i + 1];
    if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) === 0) { glatt.push(b); continue; }
    var r = 0.5, p1 = [b[0] + (a[0] - b[0]) * r, b[1] + (a[1] - b[1]) * r], p2 = [b[0] + (c[0] - b[0]) * r, b[1] + (c[1] - b[1]) * r];
    for (var k = 0; k <= 8; k++) { var t = k / 8, u = 1 - t; glatt.push([u * u * p1[0] + 2 * u * t * b[0] + t * t * p2[0], u * u * p1[1] + 2 * u * t * b[1] + t * t * p2[1]]); }
  }
  glatt.push(pts[pts.length - 1]);
  var breite = 0.2, pos = [], uv = [], idx = [], lang = 0, cum = [];
  for (i = 0; i < glatt.length; i++) {
    var p = glatt[i], q = glatt[Math.min(glatt.length - 1, i + 1)], o = glatt[Math.max(0, i - 1)];
    var dx = q[0] - o[0], dz = q[1] - o[1], dl = Math.sqrt(dx * dx + dz * dz) || 1, nx = -dz / dl * breite, nz = dx / dl * breite;
    if (i > 0) lang += Math.hypot(p[0] - glatt[i - 1][0], p[1] - glatt[i - 1][1]);
    cum.push(lang);
    pos.push(p[0] + nx, 0.012, p[1] + nz, p[0] - nx, 0.012, p[1] - nz);
    uv.push(lang, 0, lang, 1);
    if (i > 0) { var j = (i - 1) * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); }
  }
  var geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  this.spur.geometry.dispose(); this.spur.geometry = geo;
  var pf = geo.clone(), pp = pf.attributes.position;
  for (i = 0; i < pp.count; i += 2) {
    var ax = pp.getX(i), az = pp.getZ(i), bx = pp.getX(i + 1), bz = pp.getZ(i + 1), mx = (ax + bx) / 2, mz = (az + bz) / 2;
    pp.setXYZ(i, mx + (ax - mx) * 1.7, 0.007, mz + (az - mz) * 1.7); pp.setXYZ(i + 1, mx + (bx - mx) * 1.7, 0.007, mz + (bz - mz) * 1.7);
  }
  this.pfad.geometry.dispose(); this.pfad.geometry = pf;
  /* Weg länger geworden (Mauern gezogen): ein goldener Lichtlauf saust vom Tor bis zur Burg und zeigt den neuen Umweg.
     Erst wenn 0,3 s nichts mehr gebaut wird (ein ganzer Finger-Zug = ein Lichtlauf), verglichen mit dem Weg vor dem Zug */
  if (this.spurL === L && this.wegLaenge && !this.demo) {
    if (!this.wegWart) this.wegWart = { basis: this.wegLaenge };
    this.wegWart.t = 0.3; this.wegWart.p = glatt; this.wegWart.cum = cum; this.wegWart.lang = lang;
  }
  this.spurL = L;
  this.wegLaenge = weg.length;
};
Welt.prototype.wegLaufBild = function (dt) {
  var w = this.wegLauf, s1 = Math.min(w.lang, w.s + Math.max(9, w.lang / 1.6) * dt);   /* höchstens gut 1,5 s vom Tor bis zur Burg */
  for (var s = w.s; s < s1; s += 0.22) {
    while (w.i < w.cum.length - 2 && w.cum[w.i + 1] < s) w.i++;
    var a = w.p[w.i], b = w.p[w.i + 1], d = (w.cum[w.i + 1] - w.cum[w.i]) || 1, f = Math.max(0, Math.min(1, (s - w.cum[w.i]) / d));
    var x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f;
    /* Glitzer (leuchtet) … */
    this.gl.neu(x + (Math.random() - 0.5) * 0.16, 0.08, z + (Math.random() - 0.5) * 0.16,
      (Math.random() - 0.5) * 0.35, 0.5 + Math.random() * 0.6, (Math.random() - 0.5) * 0.35, Math.random() < 0.3 ? 0xfff6d0 : 0xffd84a,
      0.24 + Math.random() * 0.1, 0.55 + Math.random() * 0.35, 0.5, 1.2);
    /* … und eine satte Goldspur darunter (normal gemischt – auf hellem Gras, Sand und Schnee leuchtet Glitzer allein kaum) */
    if ((w.k = (w.k || 0) + 1) % 2 === 0) this.dunst.neu(x, 0.06, z, 0, 0.12, 0, 0xffc830, 0.42, 0.55, 0, 0.5);
  }
  w.s = s1; if (s1 >= w.lang) this.wegLauf = null;
};

/* ================= Ein Bild ================= */
/* ui: { wahl: {x,y}|null, feld: {x,y,ok}|null, reich: {x,y,r}|null, spur: bool } */
Welt.prototype.bild = function (dt, L, ui) {
  ui = ui || {};
  var uhr = (this.uhr += dt), i;
  if (L && L.wegNr !== this.spurNr) this.spurBauen(L);
  if (this.wegWart) {
    if (L !== this.spurL) this.wegWart = null;
    else if ((this.wegWart.t -= dt) <= 0) { var ww = this.wegWart; this.wegWart = null; if (this.wegLaenge >= ww.basis + 2) this.wegLauf = { p: ww.p, cum: ww.cum, lang: ww.lang, s: 0, i: 0 }; }
  }
  if (this.wegLauf) { if (L === this.spurL) this.wegLaufBild(dt); else this.wegLauf = null; }
  this.spur.visible = this.pfad.visible = !!L && ui.spur !== false;
  /* (die Pfeile stehen still – früher wanderten sie dauernd und pulsierten, das machte das ganze Feld unruhig) */
  this.turmSync(L, dt);
  var boss = this.gegnerBild(L, dt);
  this.geschossBild(L, dt);
  /* Tor wirbelt, pulsiert bei neuer Welle */
  this.portalPuls = Math.max(0, (this.portalPuls || 0) - dt * 1.5);
  this.portal.rotation.z = -uhr * 0.7; this.portal2.rotation.z = uhr * 1.0;
  var pp = 1 + this.portalPuls * 0.15; this.portal.scale.setScalar(pp);
  this.portalLicht.intensity = 2.5 + Math.sin(uhr * 3) * 0.6 + this.portalPuls * 5;
  /* Herz der Burg: schlägt, wird blasser mit weniger Leben */
  this.herzPuls = Math.max(0, (this.herzPuls || 0) - dt * 2);
  this.feuerwerkBild(dt);
  var anteil = L ? Math.max(0, L.leben / Math.max(1, L.lebenMax)) : 1;
  this.herz.rotation.y = uhr * 1.2; this.herz.position.y = 1.12 + Math.sin(uhr * 2) * 0.05;
  var hs = 1 + Math.max(0, Math.sin(uhr * (anteil < 0.3 ? 9 : 4))) * 0.12 + this.herzPuls * 0.3; this.herz.scale.set(hs, hs * 1.4, hs);
  this.herzMat.emissiveIntensity = 0.3 + anteil * 0.9 + this.herzPuls;
  /* Burg in Not (unter 30 % Leben): grauer Rauch steigt aus der Burg */
  if (L && L.leben > 0 && anteil < 0.3 && Math.random() < dt * 4) {
    var bp = this.burg.position;
    this.dunst.neu(bp.x + (Math.random() - 0.5) * 0.7, 0.95, bp.z + (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.15, 0.45 + Math.random() * 0.3, -0.05, 0x77707c, 0.45 + Math.random() * 0.25, 2.2, 0, 0.3, 1);
  }
  /* Auswahl, Vorschau, Reichweite */
  if (ui.wahl) { this.wahlRahmen.visible = true; this.wahlRahmen.position.set(px(ui.wahl.x + 0.5), 0.02, pz(ui.wahl.y + 0.5)); this.wahlRahmen.material.opacity = 0.6 + Math.sin(uhr * 6) * 0.3; }
  else this.wahlRahmen.visible = false;
  if (ui.feld) { this.wahlFeld.visible = true; this.wahlFeld.position.set(px(ui.feld.x + 0.5), 0.015, pz(ui.feld.y + 0.5)); this.wahlFeld.material.color.setHex(ui.feld.ok ? 0x5aff7a : 0xff4a4a); }
  else this.wahlFeld.visible = false;
  if (ui.hinweis) { var hw = ui.hinweis; this.hinweis.visible = true; this.hinweis.rotation.y = uhr * 2.5;
    this.hinweis.position.set(px(hw.x + 0.5), (hw.h || 0.5) + 0.5 + Math.abs(Math.sin(uhr * 4)) * 0.32, pz(hw.y + 0.5));
    var ph = (uhr * 1.1) % 1, rs = 0.75 + ph * 0.9; this.hinweisRing.visible = true; this.hinweisRing.scale.set(rs, 1, rs);
    this.hinweisRing.material.opacity = 0.95 * (1 - ph); this.hinweisSchatten.material.opacity = 0.38 * (1 - ph); this.hinweisRing.position.set(px(hw.x + 0.5), (hw.h || 0.5) + 0.03, pz(hw.y + 0.5)); }
  else this.hinweis.visible = this.hinweisRing.visible = false;
  /* Geister-Mauern: eine Welle läuft die Reihe entlang (zeigt: hier mit dem Finger drüberziehen) */
  var gz = ui.geister, gn = gz ? Math.min(gz.length, 16) : 0;
  for (var gi = 0; gi < gn; gi++) {
    var gw = Math.max(0, Math.sin(uhr * 4.2 - gi * 0.75)), gx = px(gz[gi][0] + 0.5), gzz = pz(gz[gi][1] + 0.5);
    this.geistV.set(gx, 0.02 + gw * 0.1, gzz); this.geistS.set(1, 0.55 + gw * 0.45, 1);
    this.geistM.compose(this.geistV, this.geistQ, this.geistS); this.geister.setMatrixAt(gi, this.geistM);
    this.geistV.set(gx, 0.018, gzz); this.geistS.set(1.38, 1, 1.38);
    this.geistM.compose(this.geistV, this.geistQ, this.geistS); this.geisterRand.setMatrixAt(gi, this.geistM);
  }
  if (gn || this.geister.count) {
    this.geister.count = this.geisterRand.count = gn;
    this.geister.instanceMatrix.needsUpdate = this.geisterRand.instanceMatrix.needsUpdate = true;
    this.geistMat.opacity = 0.32 + 0.18 * (0.5 + 0.5 * Math.sin(uhr * 4.2));
  }
  if (ui.reich) {
    this.reichFlaeche.visible = this.reichRand.visible = true;
    this.reichFlaeche.position.set(px(ui.reich.x + 0.5), 0.03, pz(ui.reich.y + 0.5)); this.reichRand.position.copy(this.reichFlaeche.position); this.reichRand.position.y = 0.032;
    var rs = ui.reich.r; this.reichFlaeche.scale.set(rs, 1, rs); this.reichRand.scale.set(rs, 1, rs);
    this.reichRand.material.color.setHex(ui.reich.farbe || 0xffffff); this.reichFlaeche.material.color.setHex(ui.reich.farbe || 0xffffff);
  } else this.reichFlaeche.visible = this.reichRand.visible = false;
  /* Luft der Welt: Pollen, Staub, Schnee, Glühwürmchen, Glut, Funkeln */
  this.luft(dt);
  /* Effekte weiterlaufen lassen */
  this.gl.schritt(dt); this.dunst.schritt(dt);
  var extra = [];
  /* Glimmen über leuchtenden Teilen (Blitzkugel, Strahl-Kern, Super-Kugel) */
  if (L) for (i = 0; i < L.tuerme.length; i++) {
    var t = L.tuerme[i], w = waffeVon(t.art); if (t.art === 'mauer') continue;
    var sp = this.turmSpitze(t), sup = !!K.SUPER[t.art], cc = this.tmpC.setHex(TFARBE[t.art] || 0xffffff);
    if (sup) extra.push([sp[0], sp[1] - 0.25, sp[2], cc.r * 0.7, cc.g * 0.7, cc.b * 0.7, 0.85 + Math.sin(uhr * 1.5 + t.id) * 0.04]);
    if (w === 'blitz' && !sup) extra.push([sp[0], sp[1] + 0.1, sp[2], 0.9, 0.8, 0.3, 0.55 + Math.sin(uhr * 2.4 + t.id) * 0.05]);
    if (w === 'strahl' && !sup) extra.push([sp[0], sp[1] - 0.05, sp[2], 0.8, 0.75, 0.5, 0.45]);
  }
  this.gl.schreiben(extra); this.dunst.schreiben();
  for (i = 0; i < this.wellen.length; i++) {
    var wv = this.wellen[i]; if (wv.t <= 0) continue;
    wv.t -= dt; var f = 1 - Math.max(0, wv.t) / wv.d;
    wv.m.scale.setScalar(Math.max(0.01, wv.r * (0.2 + f))); wv.m.material.opacity = (1 - f) * 0.85;
    if (wv.t <= 0) wv.m.visible = false;
  }
  this.segBild(dt);
  for (i = 0; i < this.blitzLicht.length; i++) { var bl = this.blitzLicht[i]; if (bl.t > 0) { bl.t -= dt; bl.l.intensity = bl.i * Math.max(0, bl.t / bl.d); } else bl.l.intensity = 0; }
  /* Kamera: Wackeln bei großen Knallen, im Hintergrund langsames Kreisen */
  if (this.kamBasis) {
    var cam = this.cam;
    if (this.demo) {
      this.demoW += dt * 0.12;
      var ca = Math.cos(this.kamTilt) * this.kamAbstand, az = this.kamAz + Math.sin(this.demoW) * 0.35;
      cam.position.set(this.kamZiel.x + Math.sin(az) * ca, this.kamZiel.y + Math.sin(this.kamTilt) * this.kamAbstand, this.kamZiel.z + Math.cos(az) * ca);
    } else cam.position.copy(this.kamBasis);
    if (this.wackel > 0.002) {
      this.wackel *= Math.pow(0.02, dt);
      cam.position.x += (Math.random() - 0.5) * this.wackel; cam.position.y += (Math.random() - 0.5) * this.wackel * 0.6; cam.position.z += (Math.random() - 0.5) * this.wackel;
    }
    cam.lookAt(this.kamZiel);
    /* nur zum Prüfen: Lupe auf eine Stelle (W.lupe = {x, z, d}) */
    if (this.lupe) { var lu = this.lupe; cam.position.set(lu.x + (lu.sx || 0.6) * lu.d, (lu.y || 0) + lu.d * 0.8, lu.z + lu.d); cam.lookAt(lu.x, (lu.y || 0) + 0.4, lu.z); }
  }
  this.r.render(this.szene, this.cam);
  this.malen2D(dt, L, boss);
};
Welt.prototype.segBild = function (dt) {
  var M = this.tmpM, Q = this.tmpQ, V = this.tmpV, S = this.tmpS, C = this.tmpC, n = 0, j = 0;
  var x = new T.Vector3(1, 0, 0), d = new T.Vector3();
  for (var i = 0; i < this.seg.length; i++) {
    var s = this.seg[i]; s.l -= dt; if (s.l <= 0) continue;
    this.seg[j++] = s;
    d.set(s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]); var len = d.length(); if (len < 0.001) continue;
    d.divideScalar(len); Q.setFromUnitVectors(x, d);
    var f = s.l / s.m;
    V.set(s.a[0], s.a[1], s.a[2]);
    S.set(len, s.d * 0.45, s.d * 0.45); M.compose(V, Q, S); this.segKern.setMatrixAt(n, M); this.segKern.setColorAt(n, C.setRGB(f, f, f));
    S.set(len, s.d * 2.2, s.d * 2.2); M.compose(V, Q, S); this.segSchein.setMatrixAt(n, M); C.setHex(s.f).multiplyScalar(f); this.segSchein.setColorAt(n, C);
    n++;
  }
  this.seg.length = j;
  this.segKern.count = this.segSchein.count = n;
  this.segKern.instanceMatrix.needsUpdate = this.segSchein.instanceMatrix.needsUpdate = true;
  if (this.segKern.instanceColor) this.segKern.instanceColor.needsUpdate = true; if (this.segSchein.instanceColor) this.segSchein.instanceColor.needsUpdate = true;
};
Welt.prototype.luft = function (dt) {
  var th = this.th; if (!th) return;
  this.luftT -= dt; if (this.luftT > 0) return;
  this.luftT = this.handy ? 0.24 : 0.15;
  /* nur rund ums Spielfeld – über dem Labyrinth selbst bleibt es ruhig (13.12.: „zu viel Bewegung“); Schnee darf überall fallen, nur seltener */
  var x = (Math.random() - 0.5) * (B + 6), z = (Math.random() - 0.5) * (H + 6);
  if (th.luft !== 'schnee' && Math.abs(x) < B / 2 + 0.4 && Math.abs(z) < H / 2 + 0.4) {
    if (Math.random() < 0.5) x = (x < 0 ? -1 : 1) * (B / 2 + 0.6 + Math.random() * 2.4); else z = (z < 0 ? -1 : 1) * (H / 2 + 0.6 + Math.random() * 2.4);
  }
  switch (th.luft) {
    /* Größen ab ca. 0,2 – kleiner sieht man aus der Spielkamera nichts mehr; Schnee wird deckend gemalt (Leuchtpunkte verschwinden auf hellem Eis) */
    case 'pollen': this.dunst.neu(x, 0.3 + Math.random() * 1.5, z, 0.15, 0.05, 0, Math.random() < 0.7 ? 0xffe066 : 0xffffff, 0.16 + Math.random() * 0.06, 4, -0.01, 0); break;
    case 'staub': this.dunst.neu(x, 0.2 + Math.random(), z, 0.5, 0.02, 0.1, 0xf0d8a8, 0.3, 3, 0, 0, 1); break;
    case 'schnee': this.dunst.neu(x, 3 + Math.random() * 2, z, (Math.random() - 0.5) * 0.2, -0.6, 0, 0xffffff, 0.24 + Math.random() * 0.08, 6, 0, 0); break;
    case 'gluehwuermchen': this.gl.neu(x, 0.3 + Math.random() * 1.6, z, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.3, 0x9affc8, 0.26, 3.5, 0, 0); break;
    case 'glut': this.gl.neu(x, 0, z, (Math.random() - 0.5) * 0.2, 0.7 + Math.random() * 0.5, 0, Math.random() < 0.5 ? 0xff8a2a : 0xffc04a, 0.22, 3, 0, 0); break;
    case 'funkeln': this.gl.neu(x * 1.5, Math.random() * 3, z * 1.5, 0, 0.05, 0, Math.random() < 0.5 ? 0xffffff : 0xd8c8ff, 0.2, 2.5, 0, 0); break;
  }
};
/* 2D-Ebene: Lebensbalken, Gold-Zahlen, Sterne an Türmen */
Welt.prototype.malen2D = function (dt, L, boss) {
  var c = this.oc, dpr = this.dpr, i;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.ov.width, this.ov.height);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (L) {
    /* Lebensbalken nur bei Verletzten */
    for (i = 0; i < L.gegner.length; i++) {
      var g = L.gegner[i], a = this.anz[g.id]; if (!a || g.tot || g.boss || g.hp >= g.max) continue;
      var gr = 0.27 * (GGROESSE[g.art] || 1), y = g.luft ? 1.05 + gr * 1.4 : gr * 2.1 + 0.08;
      var p = this.aufSchirm(a.x, y, a.z), bw = Math.max(16, 24 * (GGROESSE[g.art] || 1)), f = Math.max(0, g.hp / g.max);
      c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(p[0] - bw / 2 - 1, p[1] - 1, bw + 2, 6);
      c.fillStyle = f > 0.5 ? '#6ee06a' : f > 0.25 ? '#ffd23f' : '#ff5a4a'; c.fillRect(p[0] - bw / 2, p[1], bw * f, 4);
      if (g.schild > 0) { c.fillStyle = '#7ad0ff'; c.fillRect(p[0] - bw / 2, p[1] - 3, bw * Math.min(1, g.schild / Math.max(1, g.schildMax)), 2); }
    }
    /* Sterne an Türmen: ruhiges dunkles Schildchen vorn am Teller */
    c.font = '800 10px ' + SCHRIFT; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (i = 0; i < L.tuerme.length; i++) {
      var t = L.tuerme[i]; if (!t.st) continue;
      var q = this.aufSchirm(px(t.x + 0.5), 0.02, pz(t.y + 0.5) + 0.44), txt = '★' + t.st, tw = c.measureText(txt).width + 8;
      c.fillStyle = 'rgba(24,16,8,.72)'; c.beginPath();
      if (c.roundRect) c.roundRect(q[0] - tw / 2, q[1] - 7, tw, 14, 7); else c.rect(q[0] - tw / 2, q[1] - 7, tw, 14);
      c.fill(); c.fillStyle = '#ffd84a'; c.fillText(txt, q[0], q[1] + 0.5);
    }
  }
  /* aufsteigende Zahlen */
  var j = 0;
  for (i = 0; i < this.pops.length; i++) {
    var o = this.pops[i]; o.t += dt; if (o.t >= o.d) continue; this.pops[j++] = o;
    var pp = this.aufSchirm(o.x, o.y + o.t * 0.9, o.z), al = o.t < 0.15 ? o.t / 0.15 : 1 - Math.max(0, (o.t - 0.6) / (o.d - 0.6));
    var gs = Math.round(13 * o.gr * (o.t < 0.12 ? 0.6 + o.t * 3.3 : 1));
    c.globalAlpha = Math.max(0, al); c.font = '400 ' + gs + 'px ' + SCHRIFT; c.textAlign = 'center';
    c.lineWidth = 3.5; c.strokeStyle = 'rgba(30,15,0,.7)'; c.strokeText(o.text, pp[0], pp[1]); c.fillStyle = o.farbe; c.fillText(o.text, pp[0], pp[1]);
  }
  this.pops.length = j; c.globalAlpha = 1;
};
Welt.prototype.leeren = function () {
  this.anz = {}; this.pops = []; this.seg.length = 0; this.gl.n = 0; this.dunst.n = 0; this.tZeichen = ''; this.tBereit = false; this.tAlt = {}; this.turmAnim = {}; this.tDreh = {};
  /* was vom letzten Spiel noch nachläuft, gleich mit beenden: Sieg-Feuerwerk, Wackeln, Pulsieren, Druckwellen, Blitz-Lichter, Endgegner-Reste */
  this.feuerwerk = 0; this.wackel = 0; this.portalPuls = 0; this.herzPuls = 0;
  (this.wellen || []).forEach(function (w) { w.t = 0; w.m.visible = false; });
  (this.blitzLicht || []).forEach(function (b) { b.t = 0; b.l.intensity = 0; });
  if (this.bossObj) { this.bossObj.visible = false; this.bossObj.userData.zu = 0; }
  if (this.bossBlase) this.bossBlase.visible = false;
  if (this.bossSchatten) this.bossSchatten.visible = false;
};
Welt.prototype.weg = function () {
  try { this.r.dispose(); this.r.forceContextLoss(); } catch (e) {}
  if (this.buehne.parentNode) this.buehne.parentNode.removeChild(this.buehne);
};
Welt.THEMEN = THEMEN; Welt.TFARBE = TFARBE; Welt.GFARBE = GFARBE;
window.TurmWelt = Welt;
})();
/* 🏰 Turmwacht – Teil 3: Töne (alles selbst erzeugt, keine Dateien, keine Stimme)
   Jede Turm-Sorte klingt anders: Sehne, Wumms, Klirren, Zischen, Blubbern, Summen. Dazu Knalle, Plopp beim Besiegen,
   Münzen, Bau-Klopfen, Fanfaren. Viele gleiche Töne kurz hintereinander werden gebündelt (schont Ohren und Akku). */
(function () {
'use strict';
function Ton() { this.an = true; this.A = null; this.zeit = {}; this.rausch = null; this.laut = 0.9; }
Ton.prototype.ac = function () {
  if (!this.A) {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    var A = this.A = new AC();
    this.komp = A.createDynamicsCompressor(); this.komp.threshold.value = -16; this.komp.ratio.value = 6;
    this.haupt = A.createGain(); this.haupt.gain.value = this.laut;
    this.haupt.connect(this.komp); this.komp.connect(A.destination);
    var n = A.sampleRate, b = A.createBuffer(1, n, n), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.rausch = b;
  }
  if (this.A.state === 'suspended') try { this.A.resume(); } catch (e) {}
  return this.A;
};
Ton.prototype.darf = function (k, ab) { var t = this.A.currentTime; if (this.zeit[k] && t - this.zeit[k] < ab) return false; this.zeit[k] = t; return true; };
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
/* Waffe eines Super-Turms = erster Baustein */
var WAFFE = { eispfeil: 'pfeil', donner: 'blitz', stachel: 'pfeil', saeure: 'kanone', gletscher: 'kanone', polar: 'blitz', frostgift: 'frost', meteor: 'kanone',
  sturmauge: 'strahl', sonnen: 'strahl', sumpf: 'blitz', mondlicht: 'strahl', vulkan: 'kanone', pfeilregen: 'pfeil', giftstrahl: 'strahl' };
Ton.prototype.spiel = function (art, x) {
  if (!this.an) return;
  var A = this.ac(); if (!A) return;
  var t = A.currentTime, f, i, w;
  try {
    switch (art) {
      case 'schuss':
        w = WAFFE[x] || x;
        if (w === 'pfeil') { if (!this.darf('pfeil', 0.06)) return; f = 520 + Math.random() * 120; this.osz('triangle', f, f * 0.55, t, 0.09, 0.07); this.krach(t, 0.06, 0.04, 'highpass', 3500); }
        else if (w === 'kanone') { if (!this.darf('kanone', 0.12)) return; this.osz('sine', 150, 45, t, 0.28, 0.22); this.krach(t, 0.18, 0.14, 'lowpass', 900, 150, 0.8);
          this.krach(t, 0.08, 0.16, 'bandpass', 1100, 500, 1.2); this.osz('triangle', 320, 130, t, 0.09, 0.1); }   /* Mitten-„Wumm“: Handy-Lautsprecher spielen den tiefen Bass kaum */
        else if (w === 'frost') { if (!this.darf('frost', 0.1)) return; this.osz('sine', 1900, 2900, t, 0.12, 0.03); this.osz('triangle', 3100, 2400, t + 0.02, 0.1, 0.02); }
        else if (w === 'gift') { if (!this.darf('gift', 0.12)) return; this.osz('sine', 260, 520, t, 0.1, 0.07); this.osz('sine', 330, 700, t + 0.06, 0.08, 0.05); }
        break;
      case 'blitz': if (!this.darf('blitz', 0.08)) return; this.osz('sawtooth', 1700 + Math.random() * 400, 260, t, 0.15, 0.04); this.krach(t, 0.13, 0.08, 'highpass', 2800); break;
      case 'strahl': if (!this.darf('strahl', 0.1)) return; this.osz('sine', 680, 1360, t, 0.2, 0.06); this.osz('triangle', 1020, 2040, t, 0.16, 0.03); this.krach(t, 0.18, 0.04, 'bandpass', 1500, 4000, 2); break;
      case 'treffer': if (!this.darf('treffer', 0.045)) return; f = 700 + Math.random() * 300; this.osz('triangle', f, f * 0.6, t, 0.05, 0.05); break;
      case 'knall': if (!this.darf('knall', 0.09)) return; this.krach(t, 0.4, 0.26, 'lowpass', 1400, 140, 0.8); this.osz('sine', 120, 40, t, 0.32, 0.22); this.krach(t, 0.18, 0.22, 'bandpass', 900, 400, 1); this.osz('triangle', 440, 170, t, 0.14, 0.08); break;
      case 'grossKnall': this.krach(t, 0.8, 0.45, 'lowpass', 1600, 90, 0.7); this.osz('sine', 90, 28, t, 0.7, 0.38); this.osz('triangle', 55, 30, t, 0.5, 0.2); break;
      case 'plopp': if (!this.darf('plopp', 0.04)) return; f = 420 + Math.random() * 260; this.osz('sine', f, f * 2.2, t, 0.09, 0.09); this.krach(t, 0.05, 0.03, 'bandpass', 2400, 0, 3); break;
      case 'riesePlopp': this.osz('sine', 180, 420, t, 0.2, 0.16); this.krach(t, 0.3, 0.18, 'lowpass', 900, 200); this.krach(t, 0.12, 0.07, 'bandpass', 1000, 400, 1.2); break;
      case 'muenze': if (!this.darf('muenze', 0.07)) return; this.noten([[1976, 0, 0.05], [2637, 0.04, 0.14]], 'square', 0.018); break;
      case 'bau': this.osz('square', 140, 100, t, 0.05, 0.05); this.osz('square', 160, 110, t + 0.09, 0.05, 0.04); this.krach(t, 0.07, 0.07, 'bandpass', 900, 0, 1.5);
        this.osz('triangle', 760, 520, t, 0.04, 0.05); this.osz('triangle', 820, 560, t + 0.09, 0.04, 0.04); break;   /* helles „Tock-Tock“ obendrauf */
      case 'mauer': if (!this.darf('mauer', 0.05)) return; this.osz('sine', 200, 120, t, 0.1, 0.1); this.krach(t, 0.08, 0.08, 'lowpass', 700, 200);
        this.osz('triangle', 900, 600, t, 0.04, 0.09); this.krach(t, 0.045, 0.1, 'bandpass', 1800, 0, 2); break;   /* Stein-„Klack“, auch am Handy hörbar */
      case 'auf': this.noten([[523, 0, 0.08], [659, 0.06, 0.08], [784, 0.12, 0.08], [1047, 0.18, 0.25]], 'triangle', 0.07); break;
      case 'stern': this.noten([[1047, 0, 0.1], [1319, 0.07, 0.1], [1568, 0.14, 0.1], [2093, 0.21, 0.4]], 'sine', 0.07); this.krach(t, 0.4, 0.04, 'highpass', 5000); break;
      case 'super':
        for (i = 0; i < 6; i++) this.osz('sine', 400 + i * 160, 800 + i * 320, t + i * 0.06, 0.3, 0.04);
        this.noten([[523, 0.35, 0.15], [784, 0.47, 0.15], [1047, 0.59, 0.15], [1568, 0.71, 0.6]], 'triangle', 0.09); this.krach(t + 0.3, 0.5, 0.1, 'lowpass', 1200, 100);
        break;
      case 'verkauf': this.noten([[1568, 0, 0.06], [1319, 0.05, 0.06], [1976, 0.1, 0.2]], 'square', 0.02); break;
      case 'fund': this.krach(t, 0.25, 0.06, 'bandpass', 1500, 5000, 1.5); this.noten([[1175, 0.05, 0.1], [1568, 0.14, 0.1], [2349, 0.23, 0.35]], 'sine', 0.07); break;
      case 'welle': this.noten([[392, 0, 0.18], [523, 0.15, 0.32]], 'sawtooth', 0.035); this.noten([[392, 0, 0.18], [523, 0.15, 0.32]], 'triangle', 0.05); break;
      case 'neu': this.noten([[880, 0.4, 0.09], [1175, 0.5, 0.09], [988, 0.6, 0.28]], 'sine', 0.06); this.krach(t + 0.4, 0.3, 0.03, 'highpass', 5000); break;   /* neuer Gegner: neugieriges „Nanu?“ nach dem Wellen-Horn */
      case 'welleFertig': this.noten([[784, 0, 0.08], [988, 0.07, 0.08], [1175, 0.14, 0.08], [1568, 0.21, 0.3]], 'triangle', 0.06); break;
      case 'leck': if (!this.darf('leck', 0.2)) return; this.osz('sawtooth', 190, 80, t, 0.35, 0.09); this.krach(t, 0.25, 0.16, 'lowpass', 700, 120); break;
      case 'boss':
        this.osz('sawtooth', 55, 46, t, 1.5, 0.11); this.osz('sawtooth', 82, 69, t + 0.05, 1.4, 0.06);
        this.krach(t, 1.3, 0.16, 'lowpass', 300, 70, 1); this.osz('sine', 41, 31, t, 1.5, 0.25);
        this.osz('sawtooth', 220, 184, t + 0.05, 1.2, 0.05); this.osz('triangle', 330, 276, t + 0.1, 1.1, 0.04);   /* dunkles Horn in der Mitte – sonst hört man am Handy fast nichts */
        break;
      case 'bossWeg':
        this.krach(t, 0.7, 0.42, 'lowpass', 1500, 100, 0.7); this.osz('sine', 95, 30, t, 0.6, 0.32);
        this.noten([[523, 0.3, 0.14], [659, 0.43, 0.14], [784, 0.56, 0.14], [1047, 0.69, 0.6]], 'triangle', 0.1);
        break;
      case 'schild': if (!this.darf('schild', 0.1)) return; this.osz('sine', 1400, 500, t, 0.2, 0.05); this.krach(t, 0.18, 0.08, 'highpass', 3000); break;
      case 'heil': if (!this.darf('heil', 0.3)) return; this.osz('sine', 660, 990, t, 0.25, 0.03); break;
      case 'sieg':
        this.noten([[523, 0, 0.16], [659, 0.15, 0.16], [784, 0.3, 0.16], [1047, 0.45, 0.3], [784, 0.75, 0.14], [1047, 0.9, 0.8]], 'triangle', 0.11);
        this.noten([[262, 0, 0.5], [392, 0.45, 0.5], [523, 0.9, 0.9]], 'sine', 0.08);
        break;
      case 'aus': this.noten([[392, 0, 0.25], [330, 0.22, 0.25], [262, 0.44, 0.7]], 'triangle', 0.09); break;
      case 'nein': this.osz('triangle', 210, 170, t, 0.14, 0.08); this.osz('square', 330, 300, t, 0.08, 0.025); this.osz('square', 262, 240, t + 0.1, 0.11, 0.025); break;   /* „dö-döp“ – hörbar auch am Handy */
      case 'klick': this.osz('sine', 900, 700, t, 0.04, 0.055); break;
      case 'auf2': this.osz('sine', 500, 900, t, 0.14, 0.05); break;
    }
  } catch (e) {}
};
Ton.prototype.zu = function () { try { if (this.A) this.A.close(); } catch (e) {} this.A = null; };
/* Spiel im Hintergrund (andere App, Bildschirm aus): Ton-Baustein schlafen legen – schont den Akku. Der nächste Ton weckt ihn wieder. */
Ton.prototype.schlafen = function () { try { if (this.A && this.A.state === 'running') this.A.suspend(); } catch (e) {} };
window.TurmTon = Ton;
})();
/* 🏰 Turmwacht – Teil 4: das Spiel (Bedienung, Ablauf, Fenster, Startbildschirm, Speichern)
   Aufruf: Turmwacht.start(container, { heim, onNext, speicher, ohneStartbild }) → { destroy, zumStart, back, weiter, _test }
   Bedienung mit einem Finger: unten einen Baustein wählen und aufs Feld tippen (Mauern auch übers Feld ziehen),
   auf einen Turm tippen = stärker machen, Gegenstände, Verschmelzen. */
(function () {
'use strict';
var K, TW, PI = Math.PI, KEY = '';

function fmt(n) { return K.fmt(n); }
function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function komma(n, s) { return (Math.round(n * Math.pow(10, s || 1)) / Math.pow(10, s || 1)).toString().replace('.', ','); }

/* kurze Namen für die Bauleiste */
var KURZ = { mauer: 'Muro', pfeil: 'Flecha', kanone: 'Cañón', frost: 'Hielo', blitz: 'Rayo', gift: 'Veneno', strahl: 'Haz' };
var GSYM = { krabbler: '🐞', flitzer: '💨', panzer: '🛡️', flieger: '🦋', teiler: '🫧', klein: '🔸', schild: '🔵', heiler: '💚', riese: '🪨' };
var BSYM = { schleim: '🟢', kaefer: '🪲', schnecke: '🐌', pilz: '🍄', drache: '🐉', wal: '🐋' };
var GTEXT = { krabbler: 'Camina como cualquiera.', flitzer: 'Rápido, pero débil.', panzer: 'Coraza gruesa: ayudan el veneno y el Rompecorazas.', flieger: '¡Vuela por encima de todo! Flecha, Hielo, Rayo y Haz lo derriban.',
  teiler: 'Se divide en dos Migajas.', klein: 'Diminuto y ágil.', schild: 'Lleva un escudo: los rayos lo rompen el doble de rápido.', heiler: 'Cura a todos los que tiene cerca.', riese: 'Enorme y duro: cuesta 2 vidas.' };
var TIPPS = ['Las Torres de Hielo en las curvas mantienen a los enemigos más tiempo bajo fuego.', 'Un rodeo largo es tu mejor arma.', '¿Dos torres distintas de nivel 4 juntas? ¡Fusiónalas!',
  'Los rayos saltan de enemigo en enemigo: geniales contra grupos.', 'El Haz Estelar dispara lejos y fuerte: ideal contra jefes.', 'Equipar objetos hace las torres mucho más fuertes.',
  'Si llamas la oleada antes, ganas oro extra.', 'Los cristales de los jefes te hacen avanzar en el Taller.'];
var ZIELE = [['vorne', '🏁', 'Primero'], ['stark', '🦏', 'Más fuerte'], ['nah', '📍', 'Más cerca']];
var FREI_AB = 25;   /* nächste Welt ab dieser Welle in der vorigen */

var CSS = '' +
'.tw{position:absolute;inset:0;overflow:hidden;background:#101a2a;color:#fff;font-family:"SpielSchrift",ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;--tw-seite:0px}' +
'.tw *{box-sizing:border-box}' +
':where(.tw) button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;border:0;margin:0}' +
'.tw-buehne{position:absolute;inset:0;touch-action:none}' +
'.tw-3d,.tw-2d{position:absolute;inset:0;width:100%;height:100%;display:block}' +
'.tw-2d{pointer-events:none}' +
'.tw-vor{display:none}' +
'.tw.tw-quer .tw-vor{display:block;flex:0 1 auto;min-height:0;margin-bottom:auto;overflow-y:auto;padding:12px;border-radius:18px;background:rgba(12,18,44,.72);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}' +
'.tw-vor h3{margin:0 0 6px;font-weight:400;font-size:18px;color:#ffe27a}' +
'.tw-vor div{display:flex;align-items:center;gap:8px;padding:5px 0;font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:14px;line-height:1.25;border-top:1px solid rgba(255,255,255,.08)}' +
'.tw-vor div i{flex:none;font-style:normal;font-size:22px;width:30px;text-align:center}' +
'.tw-vor div b{font-family:"SpielSchrift",ui-rounded,sans-serif;font-weight:400;font-size:15px}' +
'.tw-vor p{margin:8px 0 0;font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:13px;line-height:1.35;color:#cfd8ff}' +
/* oben */
'.tw-oben{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:7px;padding:calc(7px + env(safe-area-inset-top,0px)) 8px 7px;background:linear-gradient(rgba(10,14,30,.72),rgba(10,14,30,0));pointer-events:none;z-index:4}' +
'.tw.tw-quer .tw-oben{right:var(--tw-seite)}' +
'.tw-oben>*{pointer-events:auto}' +
'.tw-kn{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:44px;min-width:44px;padding:0 11px;border-radius:14px;background:linear-gradient(#4a6ad8,#2a3e96);box-shadow:inset 0 2px 0 rgba(255,255,255,.25),0 3px 0 #141e52,0 4px 10px rgba(0,0,0,.3);font-size:15px;white-space:nowrap}' +
'.tw-kn:active{transform:translateY(2px);box-shadow:inset 0 2px 0 rgba(255,255,255,.2),0 1px 0 #141e52}' +
'.tw-kn i{font-style:normal;font-size:18px}' +
'.tw-mitte{flex:1;min-width:0;text-align:center;text-shadow:0 2px 0 rgba(0,0,0,.45)}' +
'.tw-welle{font-size:19px;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
'.tw-welle.tw-eng .tw-von{display:none}' +
'.tw-welle b{font-weight:400;color:#ffe27a}' +
'.tw-unterz{font-size:12.5px;opacity:.88;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
'.tw-werte{display:flex;flex-direction:column;align-items:flex-end;gap:3px}' +
'.tw-werte span{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:12px;background:rgba(12,18,44,.7);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);font-size:16px;white-space:nowrap}' +
/* Burg in Not: Leben-Anzeige pocht rot */
'.tw-werte span.tw-knapp{background:rgba(196,28,44,.88);box-shadow:inset 0 0 0 1px rgba(255,180,180,.5),0 0 12px rgba(255,60,60,.6);animation:twKnapp 1s ease-in-out infinite}' +
'@keyframes twKnapp{50%{transform:scale(1.1)}}' +
'.tw-wackel{animation:twWack .5s}' +
'@keyframes twWack{20%{transform:translateX(-5px) scale(1.12)}40%{transform:translateX(5px)}60%{transform:translateX(-3px)}80%{transform:translateX(2px)}}' +
'.tw-plus{animation:twPlus .5s}' +
'@keyframes twPlus{30%{transform:scale(1.18);box-shadow:0 0 14px #ffd84a}}' +
/* Endgegner-Balken */
'.tw-boss{position:absolute;left:50%;top:calc(62px + env(safe-area-inset-top,0px));transform:translateX(-50%);width:min(320px,74%);padding:4px 10px 6px;border-radius:14px;background:rgba(40,8,20,.72);box-shadow:0 0 0 2px rgba(255,120,120,.4);text-align:center;font-size:14px;z-index:4;pointer-events:none}' +
'.tw.tw-quer .tw-boss{left:calc((100% - var(--tw-seite)) / 2)}' +
'.tw-boss .tw-bb{position:relative;height:10px;margin-top:3px;border-radius:6px;background:rgba(255,255,255,.15);overflow:hidden}' +
'.tw-boss .tw-bb i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#ff5a4a,#ffb04a);transition:width .2s}' +
'.tw-boss .tw-bb s{position:absolute;left:0;top:0;height:3px;background:#7ad0ff}' +
/* unten */
'.tw-unten{position:absolute;left:0;right:0;bottom:0;display:flex;flex-direction:column;gap:7px;padding:8px 8px calc(9px + env(safe-area-inset-bottom,0px));background:linear-gradient(rgba(10,14,30,0),rgba(10,14,30,.82) 26%);z-index:4}' +
'.tw-leiste{display:flex;gap:5px;overflow-x:auto;scrollbar-width:none;padding:2px 1px 3px}' +
'.tw-leiste::-webkit-scrollbar{display:none}' +
'.tw-bk{position:relative;flex:1 1 0;min-width:43px;max-width:96px;display:flex;flex-direction:column;align-items:center;gap:0;padding:5px 2px 4px;border-radius:13px;background:linear-gradient(#f4ecdc,#d8c8a8);color:#3a2610;box-shadow:inset 0 2px 0 rgba(255,255,255,.7),0 3px 0 #8a6a3a,0 4px 8px rgba(0,0,0,.3)}' +
'.tw-bk i{font-style:normal;font-size:22px;line-height:1.15}' +
'.tw-bk b{font-weight:400;font-size:12.5px;line-height:1.1;white-space:nowrap}' +
'.tw-bk small{font-size:11.5px;color:#8a5a10;white-space:nowrap}' +
'.tw-bk:active{transform:translateY(2px);box-shadow:inset 0 2px 0 rgba(255,255,255,.6),0 1px 0 #8a6a3a}' +
'.tw-bk.tw-an{background:linear-gradient(#ffe27a,#ffb02a);box-shadow:inset 0 2px 0 rgba(255,255,255,.6),0 3px 0 #9a5a08,0 0 0 3px #fff,0 0 18px #ffd04a}' +
'.tw-bk.tw-arm{filter:saturate(.35) brightness(.72)}' +
'.tw-bk.tw-arm small{color:#a0281a}' +
'.tw-aktion{display:flex;gap:6px;align-items:stretch}' +
'.tw-los{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:56px;padding:2px 8px;border-radius:17px;background:linear-gradient(#9bf06a,#3fae2c);color:#0e3a06;box-shadow:inset 0 2px 0 rgba(255,255,255,.45),0 4px 0 #257218,0 6px 14px rgba(0,0,0,.3)}' +
'.tw-los:active{transform:translateY(3px);box-shadow:0 1px 0 #257218}' +
'.tw-los b{font-weight:400;font-size:21px;line-height:1.1;white-space:nowrap}' +
'.tw-los small{font-size:12.5px;opacity:.88;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}' +
'.tw-los.tw-frueh{background:linear-gradient(#ffd25a,#f0a01a);color:#4a2600;box-shadow:inset 0 2px 0 rgba(255,255,255,.45),0 4px 0 #9a5a08,0 6px 14px rgba(0,0,0,.3)}' +
'.tw-los.tw-letzte{background:linear-gradient(#ff8a7a,#d8324a);color:#fff;box-shadow:inset 0 2px 0 rgba(255,255,255,.35),0 4px 0 #8a1a2a,0 6px 14px rgba(0,0,0,.3);cursor:default}' +
'.tw-los.tw-boss2{background:linear-gradient(#ff8a6a,#d8342a);color:#fff;box-shadow:inset 0 2px 0 rgba(255,255,255,.4),0 4px 0 #7a1010,0 0 18px rgba(255,80,60,.6)}' +
'.tw-los.tw-puls{animation:twPuls 1.1s ease-in-out infinite alternate}' +
'@keyframes twPuls{to{transform:scale(1.035);box-shadow:inset 0 2px 0 rgba(255,255,255,.45),0 4px 0 #257218,0 0 22px #b8ff8a}}' +
'.tw-rund{position:relative;flex:none;width:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:17px;background:linear-gradient(#4a6ad8,#2a3e96);box-shadow:inset 0 2px 0 rgba(255,255,255,.25),0 4px 0 #141e52;font-size:12px;line-height:1.1}' +
'.tw-rund i{font-style:normal;font-size:21px}' +
'.tw-rund:active{transform:translateY(2px);box-shadow:0 1px 0 #141e52}' +
'.tw-rund.tw-an{background:linear-gradient(#ffb84a,#e0701a);box-shadow:inset 0 2px 0 rgba(255,255,255,.35),0 4px 0 #7a3a08}' +
'.tw-zahl{position:absolute;right:-3px;top:-5px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:#ff4a5a;color:#fff;font-size:12px;line-height:20px;text-align:center;box-shadow:0 0 0 2px #fff}' +
/* Hinweis */
'.tw-tipp{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(var(--tw-unten,150px) + 10px);width:max-content;max-width:min(92%,420px);box-sizing:border-box;padding:10px 14px;border-radius:16px;background:rgba(255,250,230,.96);color:#3a2610;font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:15px;line-height:1.3;text-align:center;box-shadow:0 6px 20px rgba(0,0,0,.35);z-index:5;pointer-events:none;animation:twSchweb 1.4s ease-in-out infinite alternate}' +
'.tw.tw-quer .tw-tipp{left:calc((100% - var(--tw-seite)) / 2);bottom:16px;max-width:min(420px,calc(100% - var(--tw-seite) - 16px))}' +   /* quer am kleinen Handy: nie breiter als das Spielfeld (ragte sonst links aus dem Bild) */
'.tw-tipp::after{content:"";position:absolute;left:var(--tipp-x,50%);bottom:-8px;margin-left:-8px;border:8px solid transparent;border-bottom:0;border-top-color:rgba(255,250,230,.96)}' +
'.tw.tw-quer .tw-tipp::after{display:none}' +
/* quer: leuchtet unter dem Tipp ein Ziel (Geister-Mauern, Feld beim Zeiger), rückt er zur Seite – Lage und Breite setzt tippZurSeite() */
/* (hochkant genauso, wenn der Tipp auf ein Feld zeigt und nicht auf einen Knopf – dann ohne Spitzchen) */
'.tw .tw-tipp.tw-tipp-seite,.tw.tw-quer .tw-tipp.tw-tipp-seite{transform:none;animation-name:twSchweb2}' +
'.tw .tw-tipp.tw-tipp-oben,.tw.tw-quer .tw-tipp.tw-tipp-oben{bottom:auto}' +
'.tw .tw-tipp.tw-tipp-seite::after,.tw .tw-tipp.tw-tipp-oben::after,.tw .tw-tipp.tw-tipp-frei::after{display:none}' +
'@keyframes twSchweb2{to{transform:translateY(-5px)}}' +
'@keyframes twSchweb{to{transform:translateX(-50%) translateY(-5px)}}' +
'.tw-hinweis,.tw-hinweis2{outline:3px solid #ffd43a;outline-offset:2px;animation:twHinweis .9s ease-in-out infinite alternate}' +
'@keyframes twHinweis{from{outline-color:rgba(255,212,58,1);outline-offset:1px}to{outline-color:rgba(255,212,58,.25);outline-offset:6px}}' +
/* Banner, Blitz, Meldung */
'.tw-banner{position:absolute;left:0;right:0;top:30%;text-align:center;pointer-events:none;z-index:6}' +
'.tw.tw-quer .tw-banner{right:var(--tw-seite)}' +
'.tw-banner div{display:inline-block;max-width:92%;padding:11px 22px;border-radius:20px;background:linear-gradient(#ffd25a,#ff9a2a);color:#4a1e00;font-size:25px;box-shadow:0 6px 0 #a8500a,0 10px 30px rgba(0,0,0,.45);animation:twBanner 2.1s cubic-bezier(.2,1.4,.4,1) both}' +
'.tw-banner div.tw-rot{background:linear-gradient(#ff6a6a,#c8202a);color:#fff;box-shadow:0 6px 0 #6a0a12,0 0 40px rgba(255,60,60,.6);font-size:27px}' +
'.tw-banner div.tw-gruen{background:linear-gradient(#a8ff9a,#3ab85a);color:#043a14;box-shadow:0 6px 0 #0a5a26}' +
'.tw-banner div.tw-lila{background:linear-gradient(#e0b0ff,#9a4ae0);color:#fff;box-shadow:0 6px 0 #4a1a8a,0 0 30px rgba(200,120,255,.6)}' +
'.tw-banner div.tw-neu{background:linear-gradient(#fff3b0,#ffc83a);animation-duration:3.4s}' +
'.tw-banner div.tw-neu small{font-size:16px;max-width:320px;margin:3px auto 0}' +
'.tw-banner small{display:block;font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:15px;opacity:.92}' +
'@keyframes twBanner{0%{transform:scale(.3);opacity:0}12%{transform:scale(1);opacity:1}82%{transform:scale(1);opacity:1}100%{transform:scale(.92) translateY(-18px);opacity:0}}' +
'.tw-rand{position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 110px 26px rgba(255,30,40,.7);opacity:0;transition:opacity .6s;z-index:3}' +
'.tw-rand.tw-zeig{opacity:1;transition:none}' +
'.tw-toast{position:absolute;left:50%;top:calc(112px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:9;padding:9px 15px;border-radius:15px;background:linear-gradient(#fff6d8,#ffe08a);color:#4a2600;font-size:15.5px;box-shadow:0 4px 0 #a8701a,0 8px 22px rgba(0,0,0,.4);text-align:center;max-width:92%;width:max-content;animation:twToast 3.2s both;pointer-events:none}' +
/* eigene Bewegung: die Zentrierung (translateX) muss in jedem Schritt mit drin sein, sonst rutscht der Hinweis nach rechts aus dem Bild */
'@keyframes twToast{0%{transform:translateX(-50%) scale(.3);opacity:0}12%{transform:translateX(-50%) scale(1);opacity:1}82%{transform:translateX(-50%) scale(1);opacity:1}100%{transform:translateX(-50%) scale(.92) translateY(-18px);opacity:0}}' +
'.tw.tw-quer .tw-toast{left:calc((100% - var(--tw-seite)) / 2)}' +
'.tw-rueck{position:absolute;left:50%;bottom:calc(var(--tw-unten,150px) + 14px);transform:translateX(-50%);z-index:9;padding:11px 22px;border:0;border-radius:18px;background:linear-gradient(#ffffff,#dfe6ff);color:#1a2452;font:inherit;font-size:17px;font-weight:800;box-shadow:0 4px 0 #7a88c0,0 8px 20px rgba(0,0,0,.4);cursor:pointer;animation:twRueck 8s both}' +
'.tw-rueck:active{transform:translateX(-50%) translateY(3px);box-shadow:0 1px 0 #7a88c0,0 4px 12px rgba(0,0,0,.4)}' +
'.tw.tw-quer .tw-rueck{left:calc((100% - var(--tw-seite)) / 2)}' +
/* sofort sichtbar (nur kurzes Aufploppen), erst am Ende ausblenden – auch wenn Animationen stocken, sieht man den Knopf */
'@keyframes twRueck{0%{scale:.75}6%{scale:1.06}10%{scale:1}88%{opacity:1}100%{opacity:0}}' +
/* Turm-Blatt */
'.tw-blatt{position:absolute;left:0;right:0;bottom:0;max-height:62%;overflow-y:auto;padding:12px 12px calc(12px + env(safe-area-inset-bottom,0px));border-radius:24px 24px 0 0;background:linear-gradient(rgba(36,48,100,.97),rgba(18,24,58,.99));box-shadow:0 -6px 24px rgba(0,0,0,.4),inset 0 2px 0 rgba(255,255,255,.18);z-index:7;animation:twBlatt .22s ease-out}' +
'@keyframes twBlatt{from{transform:translateY(40px);opacity:0}}' +
'.tw-weiter{display:none;position:sticky;bottom:0;height:34px;margin-top:-34px;background:linear-gradient(rgba(18,24,58,0),rgba(18,24,58,.96) 65%);color:#ffd43a;font-size:26px;line-height:30px;text-align:center;pointer-events:none;animation:twWeiter .8s ease-in-out infinite alternate}' +
'.tw-blatt.tw-mehr .tw-weiter{display:block}' +
'@keyframes twWeiter{to{line-height:40px}}' +
'.tw-blatt.tw-blatt-oben{bottom:auto;top:calc(var(--tw-oben,56px) + 2px);border-radius:0 0 24px 24px;max-height:calc(62% - var(--tw-oben,56px) + 20px);animation:twBlatt2 .22s ease-out}' +
'@keyframes twBlatt2{from{transform:translateY(-40px);opacity:0}}' +
'.tw-bkopf{display:flex;align-items:center;gap:10px}' +
'.tw-bkopf>i{flex:none;width:52px;height:52px;border-radius:15px;display:grid;place-items:center;font-style:normal;font-size:30px;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.55),var(--f,#6a8aff) 55%,rgba(0,0,0,.3));box-shadow:0 0 14px var(--f,#6a8aff)}' +
'.tw-bkopf>span{flex:1;min-width:0}' +
'.tw-bkopf b{display:block;font-weight:400;font-size:20px;line-height:1.15}' +
'.tw-bkopf b em{font-style:normal;color:#ffd84a;font-size:16px}' +
'.tw-bkopf small{display:block;font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:13px;color:#cfd8ff;line-height:1.3}' +
'.tw-zu{flex:none;min-width:46px;min-height:46px;border-radius:14px;background:rgba(255,255,255,.14);font-size:18px}' +
'.tw-werte2{display:flex;flex-wrap:wrap;gap:5px;margin-top:9px}' +
'.tw-werte2 span{display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:11px;background:rgba(255,255,255,.1);font-size:13.5px;white-space:nowrap}' +
'.tw-werte2 span em{font-style:normal;color:#9aff7a}' +
'.tw-zeile{display:flex;gap:6px;margin-top:9px;flex-wrap:wrap}' +
'.tw-zeile>button{flex:1 1 0;min-width:0;min-height:52px;padding:4px 8px;border-radius:15px;font-size:16px;line-height:1.1;display:flex;flex-direction:column;align-items:center;justify-content:center}' +
'.tw-zeile>button small{font-size:12.5px;opacity:.9}' +
'.tw-gelb{background:linear-gradient(#ffd25a,#f0a01a);color:#4a2600;box-shadow:inset 0 2px 0 rgba(255,255,255,.45),0 4px 0 #9a5a08}' +
'.tw-gruen2{background:linear-gradient(#9bf06a,#3fae2c);color:#0e3a06;box-shadow:inset 0 2px 0 rgba(255,255,255,.45),0 4px 0 #257218}' +
'.tw-lila{background:linear-gradient(#c995ff,#8a4ad8);color:#fff;text-shadow:0 1px 2px rgba(40,0,80,.5);box-shadow:inset 0 2px 0 rgba(255,255,255,.4),0 4px 0 #4a1a88}' +
'.tw-grau{background:rgba(255,255,255,.13);color:#fff;box-shadow:inset 0 0 0 1px rgba(255,255,255,.15)}' +
'.tw-lila2{background:linear-gradient(#e0b0ff,#9a4ae0);color:#fff;box-shadow:inset 0 2px 0 rgba(255,255,255,.4),0 4px 0 #4a1a8a,0 0 16px rgba(200,120,255,.5)}' +
'.tw-zeile>button:active{transform:translateY(2px)}' +
'.tw-zeile>button:disabled{filter:saturate(.2) brightness(.75);transform:none}' +
'.tw-titel2{margin:12px 0 4px;font-size:14px;color:#ffe27a}' +
'.tw-ziel{display:flex;gap:4px}' +
'.tw-ziel button{flex:1;min-height:42px;border-radius:12px;background:rgba(255,255,255,.1);font-size:14px}' +
'.tw-ziel button.tw-an{background:linear-gradient(#7ad0ff,#2a7ae0);box-shadow:0 3px 0 #154a9a}' +
'.tw-dinge{display:flex;gap:6px}' +
'.tw-ding{flex:1;min-width:0;display:flex;align-items:center;gap:8px;min-height:52px;padding:6px 9px;border-radius:14px;background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 2px var(--f,rgba(255,255,255,.2));text-align:left}' +
'.tw-ding i{font-style:normal;font-size:24px}' +
'.tw-ding span{flex:1;min-width:0;font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:12.5px;line-height:1.25}' +
'.tw-ding span b{display:block;font-family:"SpielSchrift",ui-rounded,sans-serif;font-weight:400;font-size:14px}' +
'.tw-ding.tw-leer{justify-content:center;color:#cfd8ff;box-shadow:inset 0 0 0 2px rgba(255,255,255,.22);border:2px dashed transparent}' +
'.tw-text{margin-top:8px;font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:13.5px;line-height:1.35;color:#dfe6ff}' +
'.tw-gitter{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:9px}' +
'.tw.tw-quer .tw-gitter{grid-template-columns:repeat(3,1fr)}' +
'.tw-wahl{display:flex;flex-direction:column;align-items:center;gap:0;padding:6px 2px 5px;border-radius:15px;background:linear-gradient(#f4ecdc,#d8c8a8);color:#3a2610;box-shadow:0 4px 0 #8a6a3a}' +
'.tw-wahl i{font-style:normal;font-size:24px;line-height:1.15}' +
'.tw-wahl b{font-weight:400;font-size:14px}' +
'.tw-wahl small{font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:11.5px;line-height:1.2;color:#6a4a2a;text-align:center}' +
'.tw-wahl em{font-style:normal;font-size:13px;color:#8a5a10}' +
'.tw-wahl:active{transform:translateY(2px);box-shadow:0 2px 0 #8a6a3a}' +
'.tw-wahl.tw-arm{filter:saturate(.35) brightness(.75)}' +
'.tw-wahl.tw-arm em{color:#a0281a}' +
/* Fenster */
'.tw-ov{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(6,10,24,.62);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);z-index:20;animation:twAuf .22s}' +
'@keyframes twAuf{from{opacity:0}}' +
'.tw-ov.tw-ov-hell{align-items:flex-end;padding-bottom:max(16px,8%);background:linear-gradient(rgba(6,10,24,0) 30%,rgba(6,10,24,.55));-webkit-backdrop-filter:none;backdrop-filter:none}' +
'.tw-punkt{display:inline-block;width:11px;height:11px;margin-left:4px;vertical-align:2px;border-radius:50%;background:#ff4d3d;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.3)}' +
'.tw-endtipp{background:rgba(255,212,58,.12);border:1px solid rgba(255,212,58,.35);border-radius:12px;padding:8px 11px;line-height:1.35}' +
'.tw-klebt{position:sticky;bottom:0;margin:10px -15px -16px;padding:10px 15px 14px;background:linear-gradient(rgba(26,36,82,0),#1a2452 35%);z-index:2}' +
'.tw-klebt .tw-gk{background:#4a5a9a;box-shadow:0 4px 0 #2a356a,0 6px 16px rgba(0,0,0,.4)}' +
'.tw-box{position:relative;width:100%;max-width:480px;max-height:100%;overflow-y:auto;padding:18px 15px 16px;border-radius:24px;background:linear-gradient(#34488e,#1a2452);box-shadow:inset 0 2px 0 rgba(255,255,255,.2),0 0 0 3px rgba(255,210,120,.35),0 20px 50px rgba(0,0,0,.6);text-align:center;animation:twBox .35s cubic-bezier(.2,1.5,.4,1)}' +
'@keyframes twBox{from{transform:scale(.75)}}' +
'.tw-box h2{margin:0 0 4px;font-size:26px;font-weight:400;color:#ffe27a;text-shadow:0 3px 0 #6a3a08}' +
'.tw-box p{margin:6px 0;font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:15px;line-height:1.4;color:#e4eaff}' +
'.tw-gross{font-size:60px;line-height:1.1;filter:drop-shadow(0 6px 10px rgba(0,0,0,.45));animation:twHuepf 1.2s ease-in-out infinite alternate}' +
'@keyframes twHuepf{to{transform:translateY(-6px) rotate(-4deg)}}' +
'.tw-reihe{display:flex;gap:9px;justify-content:center;flex-wrap:wrap;margin-top:14px}' +
'.tw-gk{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:54px;padding:0 18px;border-radius:17px;font-size:19px}' +
'.tw-gk:active{transform:translateY(3px)}' +
'.tw-schliess{position:absolute;right:8px;top:8px;min-height:42px;min-width:42px;padding:0 12px;border-radius:12px;background:rgba(255,255,255,.14);font-size:15px}' +
'.tw-liste{display:flex;flex-direction:column;gap:8px;margin-top:10px;text-align:left}' +
'.tw-z{position:relative;display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:16px;background:rgba(255,255,255,.09)}' +
'.tw-z>i{flex:none;width:48px;height:48px;border-radius:14px;display:grid;place-items:center;font-style:normal;font-size:27px;background:rgba(255,255,255,.12)}' +
'.tw-z>span{flex:1;min-width:0}' +
'.tw-z b{display:block;font-weight:400;font-size:17px;line-height:1.15}' +
'.tw-z small{display:block;font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:13px;line-height:1.3;color:#d4dcff}' +
'.tw-z>button{flex:none;min-height:46px;min-width:90px;padding:0 12px;border-radius:13px;font-size:15px}' +
'.tw-z>button:disabled{filter:saturate(.2) brightness(.7)}' +
'.tw-z.tw-zu2{opacity:.6}' +
'.tw-z.tw-wahl2{box-shadow:inset 0 0 0 3px #ffd25a;background:rgba(255,214,90,.16)}' +
'.tw-stufen{display:grid;grid-template-columns:repeat(2,1fr);gap:7px;margin-top:9px}' +
'.tw-stufen button{display:flex;flex-direction:column;align-items:center;gap:2px;min-height:70px;padding:6px;border-radius:15px;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 2px rgba(255,255,255,.15)}' +
'.tw-stufen button i{font-style:normal;font-size:24px}' +
'.tw-stufen button b{font-weight:400;font-size:16px}' +
'.tw-stufen button small{font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:12px;color:#d4dcff;line-height:1.2}' +
'.tw-stufen button.tw-an{background:linear-gradient(#ffe27a,#ffb02a);color:#4a2600;box-shadow:0 4px 0 #9a5a08}' +
'.tw-stufen button.tw-an small{color:#6a3a08}' +
'.tw-tasche{display:grid;grid-template-columns:repeat(5,1fr);gap:7px;margin-top:10px}' +
'.tw-fach{aspect-ratio:1;display:grid;place-items:center;border-radius:14px;background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 2px var(--f,rgba(255,255,255,.14));font-size:28px}' +
'.tw-fach.tw-an{background:rgba(255,214,90,.25);box-shadow:inset 0 0 0 3px #ffd25a}' +
'.tw-fach:empty{opacity:.4}' +
'.tw-info{margin-top:10px;padding:10px 12px;border-radius:15px;background:rgba(255,255,255,.08);text-align:left}' +
'.tw-schalter{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.09);margin-top:8px;font-size:16px;text-align:left}' +
'.tw-schalter small{display:block;font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:12.5px;color:#cfd8ff}' +
'.tw-schalter button{flex:none;min-width:86px;min-height:42px;border-radius:12px;font-size:15px;background:rgba(255,255,255,.15)}' +
'.tw-schalter button.tw-an{background:linear-gradient(#9bf06a,#3fae2c);color:#0e3a06}' +
'.tw-hilfe{display:flex;flex-direction:column;gap:8px;margin-top:8px;text-align:left}' +
'.tw-hilfe div{display:flex;gap:10px;align-items:flex-start;padding:8px 10px;border-radius:14px;background:rgba(255,255,255,.08);font-family:ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif;font-size:14.5px;line-height:1.35}' +
'.tw-hilfe div i{flex:none;font-style:normal;font-size:26px;width:34px;text-align:center}' +
'.tw-beute{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin:10px 0 2px}' +
'.tw-beute span{display:inline-flex;flex-direction:column;align-items:center;gap:1px;padding:6px 13px 5px;border-radius:14px;background:rgba(255,255,255,.12);font-size:19px;line-height:1.15;min-width:74px}' +
'.tw-beute small{font-size:11.5px;opacity:.75;font-weight:600}' +
/* Querformat: rechts eine Seitenleiste mit Bausteinen, Wellen-Knopf und Turm-Blatt */
'.tw.tw-quer .tw-unten{left:auto;top:0;width:var(--tw-seite);justify-content:flex-end;padding:calc(10px + env(safe-area-inset-top,0px)) 10px calc(10px + env(safe-area-inset-bottom,0px));background:linear-gradient(90deg,rgba(10,14,30,0),rgba(10,14,30,.6) 22%)}' +
'.tw.tw-quer .tw-leiste{display:grid;grid-template-columns:repeat(auto-fill,minmax(70px,1fr));overflow:visible}' +
'.tw.tw-quer .tw-bk{max-width:none}' +
/* Tablet hochkant: das Blatt deckt weiter die ganze Breite, der Inhalt bleibt aber handlich breit in der Mitte */
'.tw:not(.tw-quer) .tw-blatt{padding-left:max(12px,calc(50% - 290px));padding-right:max(12px,calc(50% - 290px))}' +
'.tw.tw-quer .tw-blatt{left:auto;top:0;bottom:auto;width:var(--tw-seite);max-height:calc(100% - var(--tw-akt,90px));border-radius:0 0 0 22px;padding-top:calc(12px + env(safe-area-inset-top,0px))}' +
'.tw.tw-demo .tw-oben,.tw.tw-demo .tw-unten,.tw.tw-demo .tw-tipp,.tw.tw-demo .tw-boss,.tw.tw-demo .tw-blatt{display:none}' +
'.tw.tw-quer .tw-los b{font-size:17px}.tw.tw-quer .tw-los small{font-size:11.5px}.tw.tw-quer .tw-rund{width:52px}' +
'@media (max-height:520px){.tw.tw-quer .tw-vor{display:none}.tw.tw-quer .tw-leiste{grid-template-columns:repeat(4,1fr);gap:4px}.tw.tw-quer .tw-bk{padding:3px 1px 2px;border-radius:11px}.tw.tw-quer .tw-bk i{font-size:18px}.tw.tw-quer .tw-bk b{font-size:11px}.tw.tw-quer .tw-bk small{font-size:10.5px}.tw.tw-quer .tw-los{min-height:50px}.tw.tw-quer .tw-los b{font-size:15px}.tw.tw-quer .tw-rund{width:46px;font-size:11px}.tw.tw-quer .tw-rund i{font-size:18px}.tw.tw-quer .tw-unten{gap:6px}}' +
'@media (max-width:400px){.tw-leiste{gap:4px}.tw-bk{padding:4px 1px 3px;border-radius:11px}.tw-bk i{font-size:19px}.tw-bk b{font-size:12px}.tw-bk small{font-size:11.5px}' +
  /* Listen (Welten, Werkstatt): weniger Rand, kleineres Bildchen und schmalerer Knopf – mehr Platz für den Text, Schrift bleibt gleich groß */
  '.tw-ov{padding:8px}.tw-box{padding-left:10px;padding-right:10px}.tw-z{gap:8px;padding:8px}.tw-z>i{width:40px;height:40px;font-size:23px;border-radius:12px}.tw-z>button{min-width:74px;padding:0 9px;font-size:14px}}' +
'@media (max-width:339px){.tw-leiste{gap:3px}.tw-bk{min-width:38px;padding:4px 0 3px}.tw-bk i{font-size:17px}.tw-bk b,.tw-bk small{font-size:10.5px}.tw-oben{gap:5px;padding-left:6px;padding-right:6px}.tw-welle{font-size:16px}.tw-unterz{font-size:11px}}' +   /* nur winzige Handys: sonst lieber gut lesbar (auch für Ältere) */
'@media (max-width:370px){.tw-kn{padding:0 8px;font-size:13px}.tw-los b{font-size:18px}.tw-rund{width:50px}}';

function cssLaden() { if (document.getElementById('tw-css')) return; var s = document.createElement('style'); s.id = 'tw-css'; s.textContent = CSS; document.head.appendChild(s); }

/* Bild fürs Startbild: Burgturm mit Fahne, leuchtendem Kristall und Bogen */
var FIGUR_SVG = '<svg viewBox="0 0 160 150" aria-hidden="true"><defs>' +
  '<linearGradient id="twS" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff6e6"/><stop offset=".55" stop-color="#e0d2b8"/><stop offset="1" stop-color="#a8967a"/></linearGradient>' +
  '<linearGradient id="twD" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8ab0ff"/><stop offset="1" stop-color="#2a4ab8"/></linearGradient>' +
  '<radialGradient id="twK" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#ff7a9a"/><stop offset="1" stop-color="#c81a4a"/></radialGradient></defs>' +
  '<ellipse cx="80" cy="140" rx="58" ry="8" fill="rgba(0,0,0,.3)"/>' +
  '<g stroke="#2a1a3a" stroke-width="3" stroke-linejoin="round">' +
  '<path d="M48 138 L52 64 L108 64 L112 138 Z" fill="url(#twS)"/>' +
  '<path d="M44 66 L44 50 L54 50 L54 58 L64 58 L64 50 L74 50 L74 58 L86 58 L86 50 L96 50 L96 58 L106 58 L106 50 L116 50 L116 66 Z" fill="url(#twS)"/>' +
  '<path d="M66 138 L66 112 Q80 98 94 112 L94 138 Z" fill="#5a3a22"/>' +
  '<rect x="70" y="76" width="20" height="22" rx="10" fill="#3a2a5a"/>' +
  '<path d="M80 50 L80 14" fill="none"/><path d="M80 15 L104 22 L80 30 Z" fill="#ff4a5a"/></g>' +
  '<g stroke="#2a1a3a" stroke-width="2.5"><path d="M70 92 L80 70 L90 92 L80 104 Z" fill="url(#twK)" transform="translate(0,-36) scale(1)"/></g>' +
  '<circle cx="80" cy="46" r="20" fill="#ff5a8a" opacity=".22"/>' +
  '<g fill="#fff" opacity=".55"><path d="M58 72 L60 132 L64 132 L62 72 Z"/></g>' +
  '<g fill="#7a5a3a" opacity=".35"><rect x="56" y="84" width="10" height="4" rx="2"/><rect x="94" y="96" width="10" height="4" rx="2"/><rect x="58" y="120" width="10" height="4" rx="2"/><rect x="92" y="122" width="12" height="4" rx="2"/></g>' +
  '<g font-size="22"><text x="10" y="108">⚡</text><text x="124" y="96">❄️</text><text x="16" y="62">🏹</text><text x="126" y="140">💣</text></g></svg>';
var START_CSS = '' +
  '.sb-turm .sb-figur svg{width:176px;height:165px;filter:drop-shadow(0 8px 14px rgba(0,0,0,.5))}' +
  '.sb-kurz.sb-turm .sb-figur svg{width:120px;height:112px}' +
  '.sb-quer.sb-turm .sb-figur svg{width:96px;height:90px}' +
  /* bunte Kacheln wie in den anderen Spielen, dazu ein feiner goldener Burg-Rand */
  '.sb-turm .sb-kachel{box-shadow:0 4px 0 var(--k3),0 8px 14px rgba(0,0,0,.3),inset 0 0 0 2px rgba(255,226,150,.55),inset 0 3px 0 rgba(255,255,255,.4)}' +
  '.sb-turm .sb-heim,.sb-turm .sb-pille{background:rgba(14,20,54,.72);border-color:rgba(255,210,120,.5)}';

function start(container, opts) {
  K = window.TurmKern; TW = window.TurmWelt; opts = opts || {};
  KEY = opts.speicher || 'spiele-ecke-turm';
  cssLaden(); if (window.SpielStartbild) window.SpielStartbild.schriftLaden();
  var wurzel = document.createElement('div'); wurzel.className = 'tw tw-demo';
  container.appendChild(wurzel);

  /* ===== Spielstand ===== */
  function leer() { return { v: 1, kristalle: 0, werk: {}, best: {}, laeufe: {}, welt: 0, stufe: 1, ton: true, auto: false, tempo: 1, tipp: 0, gespielt: 0, kennt: {} }; }
  function laden() {
    var S = null;
    try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!S || typeof S !== 'object' || S.v !== 1) S = leer();
    /* beschädigte Teile (fehlt, „nichts“ oder falsche Sorte) still durch Grundwerte ersetzen – das Spiel muss immer starten */
    var l = leer(); for (var k in l) if (S[k] === undefined || S[k] === null || typeof S[k] !== typeof l[k]) S[k] = l[k];
    if (!K.WELTEN[S.welt]) S.welt = 0;
    if (!K.STUFEN[S.stufe]) S.stufe = 1;
    if (!(S.tempo >= 1 && S.tempo <= 3)) S.tempo = 1;
    for (var w in S.laeufe) { var lf = S.laeufe[w]; if (!lf || typeof lf !== 'object' || !K.WELTEN[w] || !K.STUFEN[lf.stufe]) delete S.laeufe[w]; }
    return S;
  }
  var S = laden(), L = null, dead = false, vorWelle = null, wSnaps = {};
  function bestVon(w) { var b = S.best[w] || {}, m = 0; for (var s in b) m = Math.max(m, b[s]); return m; }
  function weltFrei(w) { return w === 0 || bestVon(w - 1) >= FREI_AB; }
  function kurzText() {
    var w = K.WELTEN[S.welt], lf = S.laeufe[S.welt];
    if (lf) return w.sym + ' ' + (lf.welle ? 'Oleada ' + lf.welle : 'empezado') + ' · ' + K.STUFEN[lf.stufe].name;   // kurz halten: steht unter der kleinen Kachel der Spiele-Seite
    var b = 0; for (var i = 0; i < K.WELTEN.length; i++) b = Math.max(b, bestVon(i));
    return b ? '🏆 Mejor oleada ' + b : '';
  }
  function speichern() {
    try {
      if (L && !L.aus) S.laeufe[L.welt] = L.aktiv.length && vorWelle ? vorWelle : K.speicherbar(L);
      S.kurz = kurzText();
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {}
  }

  /* ===== Welt, Ton ===== */
  var W = new TW(wurzel), ton = new window.TurmTon(); ton.an = !!S.ton;
  var modus = 'demo', demoL = null, ev = [], pauseAn = false, ovArt = '', startBild = null;
  var bauArt = '', sel = null, platz = null, hover = null, zeig = null, ankerDing = -1;

  wurzel.insertAdjacentHTML('beforeend',
    '<div class="tw-oben"><button type="button" class="tw-kn" data-a="menue" title="Pausa y menú"><i>⏸</i><span>Pausa</span></button>' +
      '<div class="tw-mitte"><div class="tw-welle"></div><div class="tw-unterz"></div></div>' +
      '<div class="tw-werte"><span class="tw-herz" title="Vidas de tu castillo"></span><span class="tw-geld" title="Oro para construir"></span></div></div>' +
    '<div class="tw-boss" hidden><span></span><div class="tw-bb"><i></i><s></s></div></div>' +
    '<div class="tw-unten"><div class="tw-vor"></div><div class="tw-leiste"></div><div class="tw-aktion">' +
      '<button type="button" class="tw-rund" data-a="tasche" title="Objetos que has encontrado"><i>🎒</i>Bolsa<span class="tw-zahl" hidden></span></button>' +
      '<button type="button" class="tw-rund" data-a="tempo" title="Acelerar el juego"><i>⏩</i><span>1×</span></button>' +
      '<button type="button" class="tw-los" data-a="los"><b></b><small></small></button></div></div>' +
    '<div class="tw-tipp" hidden></div><div class="tw-rand"></div><div class="tw-banner"></div>');
  function q(s) { return wurzel.querySelector(s); }
  var R = { oben: q('.tw-oben'), unten: q('.tw-unten'), welle: q('.tw-welle'), unterz: q('.tw-unterz'), herz: q('.tw-herz'), geld: q('.tw-geld'),
    boss: q('.tw-boss'), leiste: q('.tw-leiste'), los: q('.tw-los'), tempo: q('[data-a=tempo]'), tasche: q('[data-a=tasche]'), zahl: q('.tw-zahl'),
    tipp: q('.tw-tipp'), rand: q('.tw-rand'), banner: q('.tw-banner'), vor: q('.tw-vor'), aktion: q('.tw-aktion') };
  R.leiste.innerHTML = ['mauer'].concat(K.BAU).map(function (a) {
    var d = K.TUERME[a];
    return '<button type="button" class="tw-bk" data-bau="' + a + '" title="' + esc(d.name + ': ' + d.text) + '"><i>' + d.sym + '</i><b>' + KURZ[a] + '</b><small></small></button>';
  }).join('');

  /* ===== Größe ===== */
  var quer = false;
  function groesse() {
    var b = wurzel.getBoundingClientRect(); if (!b.width) return;
    quer = b.width > b.height * 1.15 && b.width >= 560;
    var seite = quer ? Math.round(Math.min(360, Math.max(250, b.width * 0.3))) : 0;
    wurzel.style.setProperty('--tw-seite', seite + 'px');
    wurzel.classList.toggle('tw-quer', quer);
    var spiel = modus === 'spiel';
    var oben = spiel ? R.oben.offsetHeight + (R.boss.hidden ? 0 : 34) : 10, unten = spiel && !quer ? R.unten.offsetHeight + 4 : 10;
    wurzel.style.setProperty('--tw-unten', (quer ? 0 : R.unten.offsetHeight) + 'px');
    wurzel.style.setProperty('--tw-oben', (spiel ? oben : 56) + 'px');   /* Turm-Fenster oben beginnt erst unter Leiste (+ Endgegner-Balken) */
    wurzel.style.setProperty('--tw-akt', (R.aktion.offsetHeight + 20) + 'px');
    W.groesse({ oben: oben, unten: unten, links: 0, rechts: quer ? seite : 0 });
    tippAlt = null; tippLage = null; tippZeigen();   /* Handy gedreht: Pfeil-Richtung (⬇️/➡️), Spitzchen und Lage (quer) neu */
    if (blatt && (sel || platz) && L) { blattKey = ''; blattAuffrischen(); }   /* Turm-Fenster neu legen, damit es den Turm nicht verdeckt */
  }
  var ro = window.ResizeObserver ? new ResizeObserver(function () { groesse(); }) : null;
  if (ro) ro.observe(wurzel); else window.addEventListener('resize', groesse);

  /* ===== Meldungen ===== */
  var bannerListe = [], bT = 0;
  var bannerArt = '';
  function banner(text, unter, art, oben) {
    bannerListe.push([text, unter, art, oben]);
    /* höchstens 2 warten lassen – zuerst fliegen gewöhnliche Schilder raus, Gegner-Vorstellungen nie (die kommen ja nur einmal) */
    while (bannerListe.length > 2) {
      var i = 0; while (i < bannerListe.length && bannerListe[i][2] === 'neu') i++;
      if (i >= bannerListe.length) break; bannerListe.splice(i, 1);
    }
    if (bT <= 0) bannerNaechst();
  }
  function bannerNaechst() {
    var b = bannerListe.shift(); R.banner.innerHTML = ''; bannerArt = b ? b[2] : '';
    if (!b) { bT = 0; return; }
    R.banner.style.top = b[3] ? b[3] + '%' : '';   /* eigene Höhe, z. B. damit das Schild nicht über dem neuen Super-Turm liegt */
    R.banner.innerHTML = '<div class="' + (b[2] && b[2] !== 'welt' ? 'tw-' + b[2] : '') + '">' + esc(b[0]) + (b[1] ? '<small>' + esc(b[1]) + '</small>' : '') + '</div>';
    bT = b[2] === 'neu' ? 3.4 : 2.1;   /* neue Gegner: etwas länger, damit man den Satz lesen kann */
  }
  /* Ein Gegner taucht zum allerersten Mal auf → kurz vorstellen (nur einmal je Gerät, der normale Krabbler nicht) */
  function neueGegner(nr) {
    var vs = K.vorschau(L, nr), klang = false;
    if (vs.boss) return;
    vs.arten.forEach(function (x) {
      var a = x.art; if (a === 'krabbler' || S.kennt[a] || !K.GEGNER[a]) return;
      if (!klang) { klang = true; ton.spiel('neu'); }   /* auch bei zwei Neuen nur ein „Nanu?“ */
      S.kennt[a] = 1; banner('Nuevo: ' + (GSYM[a] || '') + ' ' + K.GEGNER[a].name, GTEXT[a] || '', 'neu');
    });
  }
  var toastEl = null, toastT = 0;
  function toast(t) {
    if (toastEl && toastEl.parentNode) toastEl.parentNode.removeChild(toastEl);
    toastEl = document.createElement('div'); toastEl.className = 'tw-toast'; toastEl.textContent = t; wurzel.appendChild(toastEl);
    clearTimeout(toastT); var el = toastEl; toastT = setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3300);
  }
  function wackel(el, k) { el.classList.remove(k || 'tw-wackel'); void el.offsetWidth; el.classList.add(k || 'tw-wackel'); }
  /* „↩ Rückgängig“ nach Abreißen/Verkaufen – ein paar Sekunden lang, statt vorher ängstlich nachzufragen */
  var rueckEl = null, rueckT = 0, rueck = null;
  function turmBild(t) { return { art: t.art, lv: t.lv, st: t.st, wert: t.wert, frisch: t.frisch, ziel: t.ziel, dinge: t.dinge.slice() }; }
  function bildGleich(a, b) { return a.art === b.art && a.lv === b.lv && a.st === b.st && a.wert === b.wert && a.dinge.length === b.dinge.length && a.dinge.every(function (d, i) { return d === b.dinge[i]; }); }
  function bildZurueck(t, b) { t.art = b.art; t.lv = b.lv; t.st = b.st; t.wert = b.wert; t.frisch = b.frisch; t.ziel = b.ziel; t.dinge = b.dinge.slice(); }
  function rueckWeg() { clearTimeout(rueckT); rueck = null; if (rueckEl && rueckEl.parentNode) rueckEl.parentNode.removeChild(rueckEl); rueckEl = null; }
  function rueckAnbieten(r) {
    rueckWeg(); rueck = r;
    rueckEl = document.createElement('button'); rueckEl.type = 'button'; rueckEl.className = 'tw-rueck';
    rueckEl.textContent = '↩ Deshacer';
    rueckEl.title = r.lauf ? 'Recuperar la partida anterior' : r.misch ? 'Recuperar las dos torres tal como estaban' : r.t.art === 'mauer' ? 'Recuperar el muro' : 'Recuperar la torre tal como estaba';
    rueckEl.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!rueck) { rueckWeg(); return; }
      /* „Neu anfangen“ aus Versehen? → das alte Spiel dieser Welt kommt genau so zurück */
      if (rueck.lauf) {
        var rl = rueck; rueckWeg();
        S.laeufe[rl.welt] = rl.lauf; S.stufe = rl.stufe; laufLaden(rl.welt); speichern();
        ton.spiel('bau'); toast('↩ Tu partida anterior ha vuelto.'); return;
      }
      if (rueck.L !== L) { rueckWeg(); return; }
      /* Verschmolzen aus Versehen? → beide Türme wieder wie vorher (nur solange danach nichts mehr an ihnen geändert wurde) */
      if (rueck.misch) {
        var m = rueck; rueckWeg();
        if (L.tuerme.indexOf(m.t) < 0 || L.tuerme.indexOf(m.p) < 0 || !bildGleich(turmBild(m.t), m.nach.t) || !bildGleich(turmBild(m.p), m.nach.p) ||
            L.gold - m.gold < 0 || m.tasche.some(function (d) { return L.tasche.indexOf(d) < 0; })) { toast('↩ Ya no se puede: las torres han cambiado desde entonces.'); return; }
        m.tasche.forEach(function (d) { L.tasche.splice(L.tasche.indexOf(d), 1); });
        L.gold -= m.gold; bildZurueck(m.t, m.vor.t); bildZurueck(m.p, m.vor.p);
        K.neuWerte(L, m.t); K.neuWerte(L, m.p);
        ton.spiel('bau'); if (sel === m.t || sel === m.p) blattKey = ''; ui(); speichernLeise(); return;
      }
      var a = K.zurueckstellen(L, rueck.t, rueck.gold, rueck.tasche);
      if (!a.ok) { nein(a.grund); if (a.grund !== 'gegner') rueckWeg(); return; }
      ton.spiel(rueck.t.art === 'mauer' ? 'mauer' : 'bau'); rueckWeg(); ui(); speichernLeise();
    });
    wurzel.appendChild(rueckEl);
    rueckT = setTimeout(rueckWeg, r.lauf ? 12000 : 8000);
  }

  /* ===== Tipps für den Anfang ===== */
  var tippZielSel = '';   /* worauf das Spitzchen der Sprechblase zeigt (Knopf unten) */
  var tippFeld = null;    /* Feld auf dem Brett, das zum Tipp blinkt (Mauer bzw. Turm) */
  function tippText() {
    tippZielSel = ''; tippFeld = null; goldBeobachten();
    if (modus !== 'spiel' || !L || ovArt || sel || platz) return '';
    kaufZiel = null; taschenHilfe = false; labZellen = null;   /* bleiben stehen, solange das Blatt offen ist – dort leuchtet dann der passende Knopf */
    var mauern = L.tuerme.filter(function (t) { return t.art === 'mauer'; }).length, tuerme = L.tuerme.length - mauern;
    if (S.tipp < 1 && L.welle === 0) {
      var hin = quer ? '➡️ ' : '⬇️ ';   /* Knöpfe liegen hochkant unten, quer rechts */
      /* gleich beim allerersten Mal zeigen, WOHIN die Mauern sollen: die beste Reihe leuchtet als goldene Geister-Mauern (wie später
         der Labyrinth-Tipp) – auf dem leeren Feld weiß ein Neuling sonst nicht, wo anfangen. Eine angefangene Reihe leuchtet weiter,
         bis sie fertig ist, auch wenn dabei schon 5 Mauern stehen (sonst verschwände sie mitten im Ziehen). */
      var lr0 = L.gold >= 2 * K.preis(L, 'mauer', 0) ? labSuchen() : null;
      var reiheDran = !!lr0 && !!labStart && labStart.w === 0 && labStart.y === lr0.y && labStart.seite === lr0.seite;
      var reiheOffen = reiheDran && bauArt === 'mauer' && labStart.zellen.some(function (c) { return K.turmBei(L, c[0], c[1]); });
      if (mauern < 5 || reiheOffen) {
        if (lr0) { labZellen = lr0.zellen; if (!reiheDran) labStart = { w: 0, y: lr0.y, seite: lr0.seite, zellen: lr0.zellen.slice(), gebaut: false }; }
        if (bauArt !== 'mauer') { tippZielSel = '.tw-bk[data-bau="mauer"]'; return hin + 'Toca <b>🧱 Muro</b> y luego toca el tablero o arrastra el dedo. ¡Así construyes un laberinto!'; }
        return lr0 ? '🧱 Arrastra el dedo sobre las <b>casillas que brillan</b>: ¡así los enemigos tendrán que dar un rodeo!'
          : '🧱 Toca el tablero o arrastra el dedo: ¡coloca muros! Los enemigos tendrán que rodearlos.';
      }
      if (tuerme < 1 && !(bauArt && bauArt !== 'mauer')) { tippZielSel = '.tw-bk[data-bau="pfeil"]'; return hin + 'Ahora una torre: ¡toca <b>🏹 Flecha</b>!'; }
      if (tuerme < 1) { tippFeld = mitteMauer(); return '🏹 Toca un <b>muro</b>: se convierte en Torre de Flechas. O toca una casilla libre.'; }
      tippZielSel = '.tw-los'; return hin + '¿Listo? Toca <b>▶ ¡Ya!</b> y llega la primera oleada.';
    }
    /* steht in den Pausen nach Welle 3, 4 und 5 – bis man zum ersten Mal einen Turm ausbaut (Uhrzeit zählt nicht: in der Welle sieht man ihn ja nicht) */
    if (S.tipp < 2 && L.welle >= 3 && !L.aktiv.length) {
      if (L.welle >= 6) { S.tipp = 2; return ''; }
      tippFeld = schwaechsterTurm(); if (tippFeld) kaufZiel = { t: tippFeld, was: 'auf' };
      return '💡 Consejo: toca una <b>torre</b> para mejorarla.';
    }
    /* erster Fund: bleibt (zwischen den Wellen) stehen, bis man etwas einsetzt – eine kurze Meldung allein geht leicht unter */
    var ft = fundTippAn() && !L.aktiv.length ? fundTurm() : null;   /* nur wenn es auch einen Turm mit freiem Platz gibt */
    if (ft) {
      if (!tipp3W) tipp3W = Math.max(1, L.welle); if (L.welle >= tipp3W + 3) { S.fundTipp = 2; return ''; }   /* nach 3 Wellen ohne Einsetzen: nicht weiter drängeln */
      tippFeld = ft; return '🎁 ¡Has encontrado algo! Toca una <b>torre</b> y colócalo allí.';
    }
    /* erstes Verschmelzen (das Herzstück): sobald zwei verschiedene Türme auf Stufe 4 nebeneinander stehen und das Gold reicht,
       zeigt der Zeiger auf einen davon – bis zum ersten Super-Turm, höchstens 3 Wellen lang, danach nie wieder */
    var mt = S.mischTipp !== 2 && !L.aktiv.length ? mischTurm() : null;
    if (mt) {
      if (!mischW) mischW = Math.max(1, L.welle); if (L.welle >= mischW + 3) { S.mischTipp = 2; return ''; }
      tippFeld = mt; return '✨ Dos torres están listas: toca la <b>torre</b> y fusiónalas en una <b>Supertorre</b>.';
    }
    /* Tasche fast voll (in den ersten 8 Spielen): jeder weitere Fund würde eingeschmolzen – Zeiger auf einen Turm mit freiem Platz */
    if (S.gespielt < 8 && !L.aktiv.length && L.tasche.length >= K.TASCHE - 2) {
      var tf = fundTurm();
      if (tf) { taschenHilfe = true; tippFeld = tf; return '🎒 ¡Tu bolsa está casi llena! Toca una <b>torre</b> y pon algo en ella.'; }
    }
    /* Bester Kauf: zwischen den Wellen zeigt der Zeiger, wo das Gold jetzt am meisten hilft – wenn in der letzten Welle Gegner
       durchgekommen sind, und in den ersten Spielen auch, wenn einfach viel Gold herumliegt (sonst merkt ein Neuling nicht, dass er weiterbauen muss) */
    if (!L.aktiv.length && (L.welle >= 1 || S.gespielt < 3)) {   /* in den ersten Spielen schon vor Welle 1: leeres Feld → erste Mauer-Reihe leuchtet */
      var durch = leckStart >= 0 && L.stat.leck > leckStart, neuling = S.gespielt < 3 && L.welle <= 8 && L.gold >= 30;
      /* … und in den ersten 8 Spielen auch später, wenn zwei Wellen lang nichts gekauft wurde und viel Gold herumliegt
         (dann bleibt er in dieser Pause stehen, bis es ausgegeben ist). Wer schon öfter gespielt hat, spart vielleicht mit Absicht. */
      var faul = S.gespielt < 8 && L.gold >= 150 && (L.welle - tatWelle >= 2 || faulPause === L.welle);
      /* … oder sofort, wenn richtig viel Gold daliegt (fünfmal der beste Kauf): spät bringt eine einzige Welle zehntausende Gold –
         sonst ginge man jede zweite Welle mit vollem Beutel ins Gefecht */
      if (!faul && S.gespielt < 8 && L.gold >= 150) { var kzR = kaufZielSuchen(tuerme); faul = !!kzR && L.gold >= 5 * kzR.p; }
      /* zuerst das Labyrinth: eine Mauer-Reihe, die den Weg verlängert (Mauern kosten fast nichts, der Umweg hilft allen Türmen).
         Eine angefangene Reihe wird in dieser Pause zu Ende gezeigt, auch wenn das Gold dabei unter die Grenze fällt. */
      var lrRoh = labSuchen();
      /* Labyrinth fertig, während man nach dem Tipp Mauern zog: kurzer Jubel, und der Mauer-Modus geht aus
         (sonst würde der nächste Tipp „Tippe aufs freie Feld“ eine Mauer statt eines Turms bauen) */
      if (!lrRoh && labZug) { labZug = false; if (bauArt === 'mauer') { bauArt = ''; toast('🧱 ¡Genial, el laberinto está listo! Ahora los enemigos tienen que dar un gran rodeo.'); ton.spiel('stern'); } }
      var lr = labIgnor < 3 && L.gold >= K.preis(L, 'mauer', 0) ? lrRoh : null;
      var gleich = lr && labStart && labStart.w === L.welle && labStart.y === lr.y && labStart.seite === lr.seite;
      if (lr && !(durch || neuling || faul) && !gleich) lr = null;
      /* noch gar kein Turm (zweites Spiel vor Welle 1): nach der ersten Reihe kommt erst ein Turm dran – sonst ginge das ganze
         Start-Gold in Mauern auf und es bliebe keins für den ersten Turm */
      if (lr && !gleich && tuerme === 0 && labStart && labStart.w === L.welle) lr = null;
      if (lr && !(labStart && labStart.w === L.welle) && L.gold < 2 * K.preis(L, 'mauer', 0)) lr = null;
      if (lr) {
        if (!durch && !neuling) faulPause = L.welle;
        labZellen = lr.zellen;
        if (!gleich) {   /* neue Reihe – „gebaut“ merkt sich, ob in dieser Pause schon eine Reihe dem Tipp folgte */
          var schon = !!(labStart && labStart.w === L.welle && (labStart.gebaut || labStart.zellen.some(function (c) { return K.turmBei(L, c[0], c[1]); })));
          labStart = { w: L.welle, y: lr.y, seite: lr.seite, zellen: lr.zellen.slice(), gebaut: schon };
        }
        if (bauArt === 'mauer') { labZug = true; return '🧱 Arrastra el dedo sobre las <b>casillas que brillan</b>: ¡así los enemigos tendrán que dar un rodeo!'; }
        tippZielSel = '.tw-bk[data-bau="mauer"]';
        return durch ? '❤️ ¡Se han colado enemigos! Alarga su camino: toca <b>🧱 Muro</b> y arrastra sobre las casillas que brillan.'
          : '💡 Alarga el camino de los enemigos: toca <b>🧱 Muro</b> y arrastra sobre las casillas que brillan.';
      }
      var kz = durch || neuling || faul ? kaufZielSuchen(tuerme) : null;
      if (kz && !durch && !neuling && L.gold < (kz.was === 'misch' ? 1 : 3) * kz.p) kz = null;   /* Verschmelzen lohnt sich immer, sobald das Gold reicht */
      if (kz && !durch && !neuling) faulPause = L.welle;
      if (kz) {
        kaufZiel = kz; tippFeld = kz.t;
        if (kz.was === 'misch') return '✨ Dos torres están listas: toca la <b>torre</b> y fusiónalas en una <b>Supertorre</b>.';
        if (kz.was === 'umbau') return durch ? '❤️ ¡Se han colado enemigos! Toca el <b>muro</b> que señala la flecha: una torre más junto al camino ayuda.'
          : '💡 ¡Te sobra oro! Toca el <b>muro</b> que señala la flecha: una torre más junto al camino.';
        if (kz.was === 'bau') return durch ? '❤️ ¡Se han colado enemigos! Toca la <b>casilla libre</b> que señala la flecha: una torre más junto al camino ayuda.'
          : '💡 ¡Te sobra oro! Toca la <b>casilla libre</b> que señala la flecha: una torre más junto al camino.';
        return durch ? '❤️ ¡Se han colado enemigos! Toca la <b>torre</b> que señala la flecha y hazla más fuerte.'
          : '💡 ¡Te sobra oro! Toca la <b>torre</b> que señala la flecha y hazla más fuerte.';
      }
    }
    return '';
  }
  var KAUF_FOLGE = ['pfeil', 'pfeil', 'frost', 'kanone', 'pfeil', 'blitz', 'gift', 'frost', 'strahl', 'kanone', 'blitz', 'pfeil'];
  /* Wohin mit dem Gold? Erst genug Türme (so viele wie der Übungs-Spieler), dann die günstigste Aufwertung.
     Als neuer Turm zählt die Mauer, von der aus ein Turm am meisten Weg abdeckt – gibt es keine gute mehr, ein freies Feld direkt am Weg.
     Merkt sich das Ergebnis, bis sich Gold, Türme oder Weg ändern (die Suche prüft bei freien Feldern den Weg). */
  var kaufMerk = { k: '', L: null, z: null };
  function kaufZielSuchen(tuerme) {
    var key = L.wegNr + '|' + L.gold + '|' + L.tuerme.length + '|' + L.welle + '|' + tuerme;
    if (kaufMerk.k === key && kaufMerk.L === L) return kaufMerk.z;   /* L: nach Laden/Neu anfangen ist es ein anderes Spiel */
    kaufMerk.k = key; kaufMerk.L = L; kaufMerk.z = null;
    /* zwei verschiedene Türme auf Stufe 4 nebeneinander und das Gold reicht: Verschmelzen ist der beste Kauf (Super-Türme sind viel stärker) */
    var mt = mischTurm(); if (mt) return (kaufMerk.z = { t: mt, was: 'misch', p: K.verschmelzPreis(L) });
    var weg = K.weg(L); if (!weg.length) return null;
    var r = K.TUERME.pfeil.reich[0], r2 = r * r, aufWeg = {};
    weg.forEach(function (p) { aufWeg[p[0] + ',' + p[1]] = 1; });
    function deckt(x, y) { for (var i = 0, n = 0; i < weg.length; i++) { var dx = weg[i][0] - x, dy = weg[i][1] - y; if (dx * dx + dy * dy <= r2) n++; } return n; }
    /* günstigste Aufwertung (auch Sterne und Super-Türme) */
    var auf = null;
    L.tuerme.forEach(function (t) { if (t.art === 'mauer') return; var p = K.aufwertPreis(L, t); if (p && L.gold >= p && (!auf || p < auf.p)) auf = { t: t, was: 'auf', p: p }; });
    /* neuer Turm: abwechselnde Sorten (genug Pfeile für Flieger) – so stehen irgendwann zwei verschiedene nebeneinander und können verschmelzen */
    var art = KAUF_FOLGE[tuerme % KAUF_FOLGE.length], neu = null;
    if (tuerme < 3 + Math.floor(L.welle * 0.55) || !auf) {
      var mauer = null, ms = 0;
      L.tuerme.forEach(function (t) { if (t.art === 'mauer') { var n = deckt(t.x, t.y); if (n > ms) { ms = n; mauer = t; } } });
      if (mauer && ms >= 3) {
        if (L.gold < K.umbauPreis(L, art)) art = 'pfeil';
        if (L.gold >= K.umbauPreis(L, art)) neu = { t: mauer, was: 'umbau', art: art, p: K.umbauPreis(L, art) };
      } else {
        if (L.gold < K.preis(L, art, 0)) art = 'pfeil';
        if (L.gold >= K.preis(L, art, 0)) {
          /* freie Felder neben dem Weg, beste zuerst; bebaubar heißt: der Weg bleibt offen */
          var kand = [];
          for (var y = 1; y < K.H - 1; y++) for (var x = 0; x < K.B; x++) {
            if (aufWeg[x + ',' + y] || K.turmBei(L, x, y)) continue;
            var n = deckt(x, y); if (n >= 4) kand.push([n, x, y]);
          }
          kand.sort(function (a, b) { return b[0] - a[0]; });
          for (var i = 0; i < kand.length && i < 8; i++) if (!K.bauSperre(L, kand[i][1], kand[i][2])) { neu = { t: { frei: true, x: kand[i][1], y: kand[i][2] }, was: 'bau', art: art, p: K.preis(L, art, 0) }; break; }
        }
      }
    }
    return (kaufMerk.z = neu || auf);
  }
  /* Verschmelz-Partner, die der Zeiger vorschlägt: nur, wenn dabei nichts verloren geht – konnte einer der beiden Flieger treffen,
     muss es der Super-Turm auch können (sonst würde z. B. aus Kanone + Blitz der Vulkan: stark am Boden, aber blind für Flieger
     und fliegende Endgegner wie den Sternwal). Selbst verschmelzen darf man natürlich alles. i = Platz des Knopfs im Turm-Blatt. */
  function gutePartner(t) {
    var td = K.TUERME[t.art];
    return K.partner(L, t).map(function (x, i) { x.i = i; return x; })
      .filter(function (x) { return K.SUPER[x.art].luft || !(td && td.luft) && !K.TUERME[x.p.art].luft; });
  }
  /* Turm, der gerade (gut) verschmelzen kann – und das Gold dafür ist da */
  function mischTurm() {
    if (L.gold < K.verschmelzPreis(L)) return null;
    for (var i = 0; i < L.tuerme.length; i++) { var t = L.tuerme[i]; if (t.lv >= 3 && !K.SUPER[t.art] && t.art !== 'mauer' && gutePartner(t).length) return t; }
    return null;
  }
  /* Bester Kauf ohne Gold-Polster: wenn Gegner durchgekommen sind und in den allerersten Wellen der ersten Spiele */
  function kaufOhneGrenze() { return (leckStart >= 0 && L.stat.leck > leckStart) || (S.gespielt < 3 && L.welle <= 8 && L.gold >= 30); }
  /* Nach einem Kauf im offenen Blatt neu rechnen: der Knopf leuchtet nur weiter, solange dieser Turm noch der beste Kauf ist –
     sonst pumpt ein Neuling einen einzigen Turm Stern um Stern bis zum Anschlag auf (am Ende 20.000 Gold für einen Stern),
     statt viele Türme günstig zu stärken (Spielkern-Vergleich: so etwa 6 % mehr Wellen). */
  function kaufNochGut() {
    var m = 0; L.tuerme.forEach(function (t) { if (t.art === 'mauer') m++; });
    var nz = kaufZielSuchen(L.tuerme.length - m);
    if (!nz || nz.t !== kaufZiel.t || nz.was !== kaufZiel.was) return false;
    return kaufLohnt(nz);
  }
  /* würde der Tipp diesen Kauf gerade empfehlen? (dieselben Regeln wie im Tipp: Gegner durch / Neuling – oder viel Gold in den ersten Spielen) */
  function kaufLohnt(nz) { return !!nz && (kaufOhneGrenze() || S.gespielt < 8 && L.gold >= 150 && L.gold >= (nz.was === 'misch' ? 1 : 3) * nz.p); }
  /* … und ist stattdessen ein anderer Kauf dran (zwischen den Wellen, Gold reicht dafür), weiß ein Neuling mit dem offenen Blatt
     nicht weiter – dann leuchtet das ✖: nach dem Schließen zeigt der Tipp gleich auf den nächsten Turm */
  function kaufWoanders() {
    if (L.aktiv.length) return false;
    var m = 0; L.tuerme.forEach(function (t) { if (t.art === 'mauer') m++; });
    var nz = kaufZielSuchen(L.tuerme.length - m);
    return !!nz && nz.t !== sel && kaufLohnt(nz);
  }
  /* der leuchtende Verschmelz-Knopf im Blatt (der erste gute Partner) */
  function mischKnopf(t) { var gp = gutePartner(t); return gp.length ? '[data-misch="' + gp[0].i + '"]:not([disabled])' : ''; }
  function fundTippAn() { return (S.fundTipp === 1 || taschenHilfe) && L && L.tasche.length > 0; }
  /* Turm für den ersten Gegenstand: der stärkste mit freiem Platz */
  function fundTurm() {
    var b = null; L.tuerme.forEach(function (t) { if (t.art !== 'mauer' && t.dinge.length < K.platzZahl(t) && (!b || t.lv > b.lv)) b = t; }); return b;
  }
  function mitteMauer() { var m = L.tuerme.filter(function (t) { return t.art === 'mauer'; }); return m.length ? m[Math.floor(m.length / 2)] : null; }
  function schwaechsterTurm() {
    var b = null; L.tuerme.forEach(function (t) { if (t.art !== 'mauer' && !K.SUPER[t.art] && (!b || t.lv < b.lv)) b = t; }); return b;
  }
  /* Labyrinth-Tipp: leuchtende Felder für die nächste Mauer-Reihe (merkt sich das Ergebnis, bis sich der Weg ändert).
     labStart: in welcher Pause welche Reihe zuerst gezeigt wurde – bleibt sie dreimal unbeachtet, kommt der Tipp in diesem Spiel nicht mehr. */
  var labZellen = null, labStart = null, labIgnor = 0, labZug = false, labMerk = { k: '', L: null, z: null };
  function labSuchen() {
    var an = labStart && labStart.w === L.welle;   /* in dieser Pause schon eine Reihe gezeigt: die bleibt, solange sie noch Umweg bringt */
    var key = L.wegNr + '|' + L.tuerme.length + '|' + (an ? labStart.y + ',' + labStart.seite : '');
    if (labMerk.k !== key || labMerk.L !== L) {
      labMerk.k = key; labMerk.L = L;
      labMerk.z = (an && K.labyrinthReihe(L, labStart.y, labStart.seite)) || K.labyrinthReihe(L);
    }
    return labMerk.z;
  }
  var tippAlt = '', tipp3W = 0, mischW = 0, kaufZiel = null, leckStart = -1, taschenHilfe = false;
  var tatWelle = 0, goldAlt = -1, faulPause = -1;   /* wann zuletzt Gold ausgegeben wurde (Welle) – für „Du hast Gold übrig“ */
  function goldBeobachten() {
    if (!L) return;
    if (goldAlt < 0) { goldAlt = L.gold; tatWelle = L.welle; return; }
    if (L.gold < goldAlt) tatWelle = L.welle;   /* Gold wird nur durch Kaufen weniger */
    goldAlt = L.gold;
  }
  function tippZeigen() {
    var t = tippText();
    /* die Lage des Tipps hängt auch an seinen Zielen auf dem Brett (gleicher Satz, andere Reihe → evtl. anderer Platz) */
    var key = t + (t ? '|' + (labZellen ? labZellen.join(';') : '') + '|' + (tippFeld ? tippFeld.x + ',' + tippFeld.y : '') : '');
    if (key === tippAlt) { if (tippZielSel) { var z = wurzel.querySelector(tippZielSel); if (z && !z.classList.contains('tw-hinweis')) tippPfeil(); } return; }
    tippAlt = key;
    R.tipp.hidden = !t; R.tipp.innerHTML = t; tippPfeil();
  }
  /* Spitzchen genau über den gemeinten Knopf schieben (ohne Ziel: Mitte) */
  function tippPfeil() {
    R.tipp.style.left = R.tipp.style.right = R.tipp.style.maxWidth = R.tipp.style.top = ''; R.tipp.classList.remove('tw-tipp-seite', 'tw-tipp-oben', 'tw-tipp-frei'); R.tipp.style.removeProperty('--tipp-x');
    var alt = wurzel.querySelector('.tw-hinweis'), ziel = tippZielSel && !R.tipp.hidden ? wurzel.querySelector(tippZielSel) : null;
    if (alt && alt !== ziel) alt.classList.remove('tw-hinweis');
    if (ziel) ziel.classList.add('tw-hinweis');   /* gemeinter Knopf leuchtet sanft – der nächste Schritt ist sofort klar */
    else R.tipp.classList.add('tw-tipp-frei');    /* ohne Knopf-Ziel kein Spitzchen – es zeigte sonst mittig auf irgendeinen Baustein (hochkant z. B. „Frost“) */
    if (quer || !ziel) { tippZurSeite(); return; }   /* hochkant mit Knopf-Ziel bleibt er unten beim Knopf (Spitzchen zeigt darauf) */
    var el = ziel;
    var wb = wurzel.getBoundingClientRect(), b = R.tipp.getBoundingClientRect(), z = el.getBoundingClientRect(); if (!b.width || !z.width) return;
    var w = b.width, zx = z.left + z.width / 2 - wb.left, mitte = Math.max(w / 2 + 8, Math.min(wb.width - w / 2 - 8, zx));
    R.tipp.style.left = Math.round(mitte) + 'px';
    R.tipp.style.setProperty('--tipp-x', Math.round(Math.max(20, Math.min(w - 20, zx - (mitte - w / 2)))) + 'px');
  }
  /* Handy quer (und hochkant auf kleinen Handys): das Brett reicht bis an den Tipp heran, der Tipp liegt über den untersten Feld-Reihen
     (Tippen geht durch, aber sehen kann man dort nichts). Leuchtet da ein Ziel – Geister-Mauern oder das Feld beim Zeiger –, rückt der
     Tipp auf die Seite mit mehr Platz (schmaler) oder nach oben (sonst bliebe z. B. das letzte Feld einer Mauer-Reihe versteckt). */
  function tippZurSeite() {
    var ziele = (labZellen || []).slice(); if (tippFeld && tippFeld.x !== undefined) ziele.push([tippFeld.x, tippFeld.y]);
    if (R.tipp.hidden || !ziele.length || !W.r) return;
    var wb = wurzel.getBoundingClientRect(), rc = W.r.domElement.getBoundingClientRect(), b0 = R.tipp.getBoundingClientRect(); if (!b0.width) return;
    var pts = ziele.map(function (c) { var p = W.zelleSchirm(c[0], c[1], 0); return [p[0] + rc.left, p[1] + rc.top]; });
    function frei() {   /* liegt kein Ziel-Feld (Mitte ± halbe Feldgröße) unter dem Kasten? */
      var b = R.tipp.getBoundingClientRect();
      return !pts.some(function (p) { return p[0] >= b.left - 22 && p[0] <= b.right + 22 && p[1] >= b.top - 18 && p[1] <= b.bottom + 18; });
    }
    function zurueck() { R.tipp.classList.remove('tw-tipp-seite', 'tw-tipp-oben'); R.tipp.style.left = R.tipp.style.right = R.tipp.style.maxWidth = R.tipp.style.top = ''; }
    var feld = wb.width - (parseFloat(wurzel.style.getPropertyValue('--tw-seite')) || 0);
    function setze(art, platz) {
      if (art === 'o') {   /* Lage: 'l' links, 'r' rechts, 'o' oben – direkt unter der Kopfleiste (frisch gemessen, sie kann nach dem Start noch wachsen) */
        var ob = R.oben.getBoundingClientRect().bottom - wb.top + (R.boss.hidden ? 0 : 34);
        R.tipp.classList.add('tw-tipp-oben'); R.tipp.style.top = Math.round(ob + 8) + 'px'; return;
      }
      R.tipp.classList.add('tw-tipp-seite'); R.tipp.style.maxWidth = platz + 'px';
      if (art === 'l') R.tipp.style.left = '8px'; else { R.tipp.style.left = 'auto'; R.tipp.style.right = Math.round(wb.width - feld + 8) + 'px'; }
    }
    /* beim selben Satz bleibt er, wo er war, solange dort nichts drunterliegt – sonst spränge er beim Mauer-Ziehen nach jedem Feld hin und her */
    var t = R.tipp.innerHTML;
    if (tippLage && tippLage.t === t && tippLage.art) { setze(tippLage.art, tippLage.platz); if (frei()) return; zurueck(); }
    tippLage = { t: t, art: '', platz: 0 };
    if (frei()) return;
    /* 1.–2. unten rechts / links neben den Zielen (nur, wenn dort ein lesbarer Kasten Platz hat) */
    var xs = pts.filter(function (p) { return p[1] >= b0.top - 90; }).map(function (p) { return p[0] - wb.left; });   /* -90: schmaler wird er höher */
    if (xs.length) {
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), platzL = x0 - 30, platzR = feld - 8 - (x1 + 22);
      var seiten = platzR >= platzL ? ['r', 'l'] : ['l', 'r'];
      for (var i = 0; i < 2; i++) {
        var platz = Math.floor(Math.min(420, seiten[i] === 'r' ? platzR : platzL)); if (platz < 170) continue;
        setze(seiten[i], platz); if (frei()) { tippLage.art = seiten[i]; tippLage.platz = platz; return; }
        zurueck();
      }
    }
    /* 3. oben unter der Leiste – z. B. wenn von einer Mauer-Reihe nur noch die untersten Felder fehlen */
    setze('o'); if (frei()) { tippLage.art = 'o'; return; }
    zurueck();   /* nirgends ganz frei: unten in der Mitte bleibt er am ruhigsten */
  }
  var tippLage = { t: '', art: '', platz: 0 };

  /* ===== Anzeige ===== */
  var uiKey = '', messBereich = document.createRange();
  /* Passt der Text in sein Feld? Genau auf Bruchteile eines Pixels – „…“ schneidet schon bei 0,3 px Überhang ab, scrollWidth rundet das weg */
  function zuBreit(el) { messBereich.selectNodeContents(el); return messBereich.getBoundingClientRect().width > el.getBoundingClientRect().width + 0.25; }
  function ui() {
    if (modus !== 'spiel' || !L) return;
    var w = K.WELTEN[L.welt], nr = L.welle;
    var aktiv = L.aktiv.length > 0, naechst = nr + 1;
    /* erst Leben und Gold rechts – davon hängt ab, wie viel Platz die Mitte hat */
    R.herz.textContent = '❤️ ' + L.leben;
    R.herz.classList.toggle('tw-knapp', L.leben > 0 && L.leben <= Math.max(3, (L.lebenMax || 20) * 0.3));
    R.geld.textContent = '🪙 ' + fmt(L.gold);
    R.welle.innerHTML = w.sym + ' Oleada <b>' + Math.max(1, nr) + '</b>' + (L.endlos || nr > K.ZIEL ? ' <small title="Modo infinito">♾️</small>' : '<span class="tw-von">' + ' de ' + K.ZIEL + '</span>');
    /* schmales Handy (oder lange Sprache): lieber „von 100“ weglassen als die Wellen-Nummer abschneiden */
    R.welle.classList.remove('tw-eng'); if (zuBreit(R.welle)) R.welle.classList.add('tw-eng');
    var bis = (10 - naechst % 10) % 10, bossJetzt = aktiv && nr % 10 === 0;
    var uz = bossJetzt ? '👑 ¡Oleada del jefe!' : bis === 0 ? '👑 Próxima oleada: ¡jefe!' : `👑 Jefe en ${bis + 1} oleadas`;
    R.unterz.textContent = uz + ' · ' + K.STUFEN[L.stufe].sym + (R.oben.clientWidth > 520 ? ' ' + K.STUFEN[L.stufe].name : '');
    if (zuBreit(R.unterz)) R.unterz.textContent = uz;   /* zu eng: Stufen-Symbol weglassen (steht auch im Pause-Menü) */
    if (zuBreit(R.unterz)) R.unterz.textContent = bossJetzt ? '👑 ¡Jefe!' : bis === 0 ? '👑 ¡Ya viene el jefe!' : `👑 en ${bis + 1} oleadas`;   /* sehr eng (z. B. „Anzeige groß“ am Handy) */
    R.unterz.title = K.STUFEN[L.stufe].name;
    /* Bauleiste */
    var bks = R.leiste.children;
    for (var i = 0; i < bks.length; i++) {
      var a = bks[i].getAttribute('data-bau'), p = K.preis(L, a, 0);
      bks[i].querySelector('small').textContent = '🪙' + fmt(p);
      bks[i].classList.toggle('tw-arm', L.gold < (a === 'mauer' ? p : Math.min(p, K.umbauPreis(L, a))));
      bks[i].classList.toggle('tw-an', bauArt === a);
    }
    /* Wellen-Knopf */
    var los = R.los, lb = los.querySelector('b'), ls = los.querySelector('small');
    var vs = K.vorschau(L, naechst), vtext = vs.boss ? '👑 ' + K.BOSSE[vs.boss].name : vs.arten.map(function (x) { return (GSYM[x.art] || '•') + '×' + x.n; }).join('  ');
    los.classList.toggle('tw-frueh', aktiv);
    los.classList.toggle('tw-boss2', !aktiv && naechst % 10 === 0);
    los.classList.toggle('tw-puls', !aktiv && L.welle === 0 && L.tuerme.some(function (t) { return t.art !== 'mauer'; }));
    /* in Welle 100 wird nichts früh gerufen – erst kommt der große Sieg-Moment */
    var letzte = aktiv && !L.endlos && naechst > 100;
    /* ebenso: solange ein Endgegner läuft, wird der nächste nicht früh gerufen (zwei auf einmal kann das Bild nicht zeigen) */
    var bossSperre = !letzte && aktiv && naechst % 10 === 0 && endgegnerUnterwegs();
    los.classList.toggle('tw-letzte', letzte || bossSperre);
    if (letzte) { lb.textContent = '👑 ¡Última oleada!'; ls.textContent = 'Aguanta: después el castillo estará a salvo'; }
    else if (bossSperre) { lb.textContent = '👑 ¡Primero el jefe!'; ls.textContent = 'El siguiente llega cuando venzas a este'; }
    else if (!aktiv) { lb.textContent = '▶ ¡Ya! Oleada ' + naechst; ls.textContent = vtext; }
    else { lb.textContent ='⏭ Oleada ' + naechst + ' ya'; var gb = '+🪙' + fmt(Math.round(K.goldW(naechst) * 2 * K.STUFEN[L.stufe].gold)); ls.textContent = 'Llamar antes: ' + gb + ' · ' + vtext; }
    if (autoT > 0 && !aktiv) ls.textContent = '⏱ empieza enseguida … ' + vtext;
    /* kleines Handy oder lange Sprache: lieber kürzer als abgeschnitten – erst ohne „Früh rufen:“ (der Knopf sagt ja „Welle … jetzt“), dann Endgegner nur als Zeichen */
    if (letzte && zuBreit(ls)) ls.textContent = '¡Aguanta!';
    else if (bossSperre && zuBreit(ls)) ls.textContent = '¡Vence a este primero!';
    else if (!letzte && !bossSperre && zuBreit(ls)) {
      if (aktiv) ls.textContent = gb + ' · ' + vtext;
      if (zuBreit(ls)) {
        var vkurz = vs.boss ? '👑 ' + (BSYM[vs.boss] || '') : vs.arten.map(function (x) { return (GSYM[x.art] || '•') + '×' + x.n; }).join(' ');
        ls.textContent = aktiv ? gb + ' · ' + vkurz : autoT > 0 ? '⏱ ' + vkurz : vkurz;
        /* ganz eng (Handy quer – dort steht die Vorschau ausführlich in der Seitenleiste daneben) */
        if (zuBreit(ls)) ls.textContent = aktiv ? gb : autoT > 0 ? '⏱' : vs.boss ? '👑' : '👾×' + vs.arten.reduce(function (s, x) { return s + x.n; }, 0);
      }
    }
    R.tempo.querySelector('span').textContent = S.tempo + '×';
    R.tempo.classList.toggle('tw-an', S.tempo > 1);
    R.zahl.hidden = !L.tasche.length; R.zahl.textContent = L.tasche.length;
    /* Endgegner-Balken */
    var boss = null; for (i = 0; i < L.gegner.length; i++) if (L.gegner[i].boss && !L.gegner[i].tot) { boss = L.gegner[i]; break; }
    var bossDa = !!boss;
    if (R.boss.hidden === bossDa) { R.boss.hidden = !bossDa; groesse(); }
    if (boss) {
      R.boss.querySelector('span').textContent = (BSYM[boss.art] || '👑') + ' ' + K.BOSSE[boss.art].name + (boss.haus ? ' (¡escondido!)' : '');
      R.boss.querySelector('i').style.width = Math.max(0, boss.hp / boss.max * 100) + '%';
      R.boss.querySelector('s').style.width = boss.schildMax ? Math.max(0, boss.schild / boss.schildMax * 100) + '%' : '0';
    }
    if (quer) {
      var vk = naechst + '|' + aktiv;
      if (R.vor.getAttribute('data-k') !== vk) {
        R.vor.setAttribute('data-k', vk);
        var vh = '<h3>' + (aktiv ? '⏭ Después: oleada ' : '🔭 Siguiente: oleada ') + naechst + '</h3>';
        if (vs.boss) { var bd = K.BOSSE[vs.boss]; vh += '<div><i>' + (BSYM[vs.boss] || '👑') + '</i><span><b>' + esc(bd.name) + '</b><br>' + esc(bd.text) + '</span></div>'; }
        else vs.arten.forEach(function (x) { var gd = K.GEGNER[x.art]; vh += '<div><i>' + (GSYM[x.art] || '•') + '</i><span><b>' + esc(gd.name) + ' ×' + x.n + '</b><br>' + esc(GTEXT[x.art] || '') + '</span></div>'; });
        vh += '<p>💡 ' + esc(TIPPS[(naechst * 7) % TIPPS.length]) + '</p>';
        vh += '<p class="tw-stat">👾 ' + fmt(L.stat.kills) + ' derrotados · 👑 ' + L.stat.bosse + ' jefes · 🎁 ' + L.stat.funde + ' hallazgos</p>';
        R.vor.innerHTML = vh;
      }
    }
    tippZeigen();
    if (sel || platz) blattAuffrischen();
  }

  /* ===== Turm-Blatt (unten bzw. rechts) ===== */
  var blatt = null, blattKey = '', blattDruck = false;
  /* Loslassen irgendwo (auch außerhalb des Blatts) beendet den Druck – noch bevor der Klick ausgewertet wird, der dann frisch zeichnen darf */
  function druckEnde() { blattDruck = false; }
  window.addEventListener('pointerup', druckEnde, true);
  window.addEventListener('pointercancel', druckEnde, true);
  function blattZu() { if (blatt && blatt.parentNode) blatt.parentNode.removeChild(blatt); blatt = null; blattKey = ''; sel = null; platz = null; ankerDing = -1; }
  /* ankerDing zurücksetzen: das aufgeklappte Gegenstands-Raster gehört zum vorher gewählten Turm, nicht zum neuen */
  function waehle(t) { if (sel !== t) ankerDing = -1; sel = t; platz = null; bauArt = ''; blattKey = ''; ton.spiel('klick'); blattAuffrischen(); }
  function bauplatz(z) { ankerDing = -1; platz = { x: z.x, y: z.y }; sel = null; blattKey = ''; ton.spiel('klick'); blattAuffrischen(); }
  function turmFarbe(art) { var f = TW.TFARBE[art]; return f ? '#' + ('000000' + f.toString(16)).slice(-6) : '#8a9aff'; }
  function blattAuffrischen() {
    if (sel && L.tuerme.indexOf(sel) < 0) { blattZu(); return; }
    var key = sel ? [sel.id, sel.art, sel.lv, sel.st, sel.ziel, sel.dinge.map(function (d) { return d.id + d.s; }).join(), Math.floor(L.gold), L.tasche.length, K.partner(L, sel).length, ankerDing].join('|')
      : platz ? ['p', platz.x, platz.y, Math.floor(L.gold)].join('|') : '';
    if (key === blattKey) return;
    /* solange ein Finger/die Maus auf dem Blatt liegt, nicht neu zeichnen – sonst verschwindet der Knopf zwischen Drücken und Loslassen
       (das Gold ändert sich in der Welle ständig) und der Tipp geht verloren. Gleich danach wird nachgeholt. */
    if (blatt && blattDruck && blatt.getAttribute('data-wer') === (sel ? 't' + sel.id : platz ? 'p' + platz.x + ',' + platz.y : '')) return;
    blattKey = key;
    if (!blatt) {
      blatt = document.createElement('div'); blatt.className = 'tw-blatt'; wurzel.appendChild(blatt); blatt.addEventListener('click', blattKlick); blatt.addEventListener('scroll', mehrZeigen, { passive: true });
      blatt.addEventListener('pointerdown', function () { blattDruck = true; });
    }
    var wer = sel ? 't' + sel.id : 'p' + platz.x + ',' + platz.y, st0 = blatt.getAttribute('data-wer') === wer ? blatt.scrollTop : 0;
    blatt.setAttribute('data-wer', wer);
    blatt.innerHTML = (sel ? (sel.art === 'mauer' ? mauerHtml(sel) : turmHtml(sel)) : platzHtml(platz)) + '<div class="tw-weiter" aria-hidden="true">⌄</div>';
    /* Hochkant: das Blatt soll das gewählte Feld nicht verdecken. Passt es weder ganz darunter noch ganz darüber,
       kommt es auf die Seite mit mehr Platz und wird dort so hoch wie es geht (die großen Knöpfe stehen oben drin, der Rest lässt sich schieben) */
    blatt.style.maxHeight = '';
    if (!quer) {
      var z = sel || platz, sp = W.zelleSchirm(z.x, z.y, 0.5), hb = wurzel.getBoundingClientRect().height;
      var ob = parseFloat(wurzel.style.getPropertyValue('--tw-oben')) || 56, luft = 34;
      blatt.classList.remove('tw-blatt-oben');
      var h = blatt.offsetHeight, drunter = hb - sp[1] - luft, drueber = sp[1] - luft - ob - 2;
      if (h > drunter) {
        if (h <= drueber) blatt.classList.add('tw-blatt-oben');
        else { var nachOben = drueber > drunter; blatt.classList.toggle('tw-blatt-oben', nachOben); blatt.style.maxHeight = Math.round(Math.max(240, nachOben ? drueber : drunter)) + 'px'; }
      }
    }
    blatt.scrollTop = st0;
    /* erster Fund: der nächste Schritt leuchtet („➕ Gegenstand einsetzen“, danach der Gegenstand selbst),
       und beim Öffnen bzw. nach dem Antippen rollt das Blatt dorthin – sonst nicht (man soll frei schieben können) */
    var anker = String(ankerDing), neuGeoeffnet = !st0 || blatt.getAttribute('data-anker') !== anker;
    blatt.setAttribute('data-anker', anker);
    var ziel = sel && fundTippAn() ? blatt.querySelector(ankerDing >= 0 ? '.tw-fach' : '.tw-ding.tw-leer')
      : sel && S.mischTipp !== 2 && !K.SUPER[sel.art] && mischKnopf(sel) ? blatt.querySelector(mischKnopf(sel))   /* erstes Verschmelzen: der Knopf leuchtet (bei beiden Partnern) */
      : sel && kaufZiel && kaufZiel.t === sel && (kaufZiel.p === undefined || kaufNochGut()) ? blatt.querySelector(kaufZiel.was === 'umbau' ? '[data-umbau="' + kaufZiel.art + '"]:not(.tw-arm)'
        : kaufZiel.was === 'misch' ? mischKnopf(sel) || '.tw-lila2:not([disabled])' : '[data-b="auf"]:not([disabled])')   /* Bester Kauf: der passende Knopf leuchtet */
      : sel && kaufZiel && kaufZiel.t === sel && kaufZiel.p !== undefined && kaufWoanders() ? blatt.querySelector('[data-b="zu"]')   /* jetzt ist ein anderer Turm dran: ✖ leuchtet, danach zeigt der Tipp dorthin */
      : platz && kaufZiel && kaufZiel.was === 'bau' && kaufZiel.t.x === platz.x && kaufZiel.t.y === platz.y ? blatt.querySelector('[data-baue="' + kaufZiel.art + '"]:not(.tw-arm)') : null;
    if (ziel) {
      ziel.classList.add('tw-hinweis2');
      var ur = ziel.getBoundingClientRect(), br = blatt.getBoundingClientRect();
      if (neuGeoeffnet && ur.bottom > br.bottom - 8) blatt.scrollTop += Math.round(ur.bottom - br.bottom + (ankerDing >= 0 ? 48 : 24));
    }
    mehrZeigen();
  }
  /* Gibt es im Blatt weiter unten noch etwas? Dann wippt unten ein kleiner Pfeil */
  function mehrZeigen() { if (blatt) blatt.classList.toggle('tw-mehr', blatt.scrollTop + blatt.clientHeight < blatt.scrollHeight - 10); }
  function wahlKarte(a, preis, extra) {
    var d = K.TUERME[a];
    return '<button type="button" class="tw-wahl' + (L.gold < preis ? ' tw-arm' : '') + '" data-' + extra + '="' + a + '" title="' + esc(d.name + ': ' + d.text) + '"><i>' + d.sym + '</i><b>' + esc(KURZ[a]) + '</b><em>🪙' + fmt(preis) + '</em></button>';
  }
  function platzHtml(p) {
    return '<div class="tw-bkopf"><i style="--f:#8ad86a">🏗️</i><span><b>Solar libre</b><small>¿Qué quieres poner aquí?</small></span><button type="button" class="tw-zu" data-b="zu" title="Cerrar">✖</button></div>' +
      '<div class="tw-gitter">' + ['mauer'].concat(K.BAU).map(function (a) { return wahlKarte(a, K.preis(L, a, 0), 'baue'); }).join('') + '</div>';
  }
  function mauerHtml(t) {
    return '<div class="tw-bkopf"><i style="--f:#c8b8a0">🧱</i><span><b>Muro</b><small>Conviértelo en torre: el muro cuenta para el precio.</small></span><button type="button" class="tw-zu" data-b="zu" title="Cerrar">✖</button></div>' +
      '<div class="tw-gitter">' + K.BAU.map(function (a) { return wahlKarte(a, K.umbauPreis(L, a), 'umbau'); }).join('') + '</div>' +
      '<div class="tw-zeile"><button type="button" class="tw-grau" data-b="weg">💥 Derribar<small>+🪙' + fmt(K.verkaufWert(L, t)) + '</small></button></div>';
  }
  function turmHtml(t) {
    var d = K.artDef(t.art), sup = !!K.SUPER[t.art], w = t.w;
    var stufe = sup ? '✨ Supertorre' : 'Nivel ' + (t.lv + 1) + ' de 4';
    var h = '<div class="tw-bkopf"><i style="--f:' + turmFarbe(t.art) + '">' + d.sym + '</i><span><b>' + esc(d.name) + (t.st ? ' <em>' + '★'.repeat(Math.min(5, t.st)) + (t.st > 5 ? '+' + (t.st - 5) : '') + '</em>' : '') + '</b><small>' + stufe + ' · ' + esc(d.text) + '</small></span>' +
      '<button type="button" class="tw-zu" data-b="zu" title="Cerrar">✖</button></div>';
    h += '<div class="tw-werte2"><span>💥 Daño <em>' + fmt(w.schaden) + '</em></span><span>🎯 Alcance <em>' + komma(w.reich) + '</em></span><span>⏱ <em>' + komma(w.tempo) + '</em> por seg.</span>' +
      (w.gift ? '<span>🧪 Veneno <em>' + fmt(w.gift) + '</em></span>' : '') + (w.bremse ? '<span>❄️ frena <em>' + Math.round(w.bremse * 100) + ' %</em></span>' : '') +
      (w.kette ? '<span>⚡ salta <em>' + w.kette + '×</em></span>' : '') + (w.flaeche ? '<span>💥 Área</span>' : '') + (w.luft ? '' : '<span>🚫 sin voladores</span>') +
      '<span>👾 derrotados <em>' + fmt(t.kills) + '</em></span></div>';
    /* Aufwerten + Verkaufen */
    var ap = K.aufwertPreis(L, t), stern = sup || t.lv >= 3;
    h += '<div class="tw-zeile"><button type="button" class="tw-gelb" data-b="auf"' + (L.gold < ap ? ' disabled' : '') + '>' + (stern ? '⭐ Añadir estrella' : '⬆ Nivel ' + (t.lv + 2)) + '<small>🪙' + fmt(ap) + (L.gold < ap ? ' (faltan ' + fmt(ap - L.gold) + ')' : '') + '</small></button>' +
      '<button type="button" class="tw-grau" data-b="weg">💰 Vender<small>+🪙' + fmt(K.verkaufWert(L, t)) + (t.frisch ? ' (reembolso total)' : '') + '</small></button></div>';
    /* Verschmelzen */
    if (!sup) {
      var pa = K.partner(L, t);
      if (pa.length) {
        var vp = K.verschmelzPreis(L);
        h += '<div class="tw-titel2">✨ Fusionar en Supertorre (🪙' + fmt(vp) + ')</div><div class="tw-zeile">' + pa.map(function (x, i) {
          var s = K.SUPER[x.art];
          return '<button type="button" class="tw-lila2" data-misch="' + i + '"' + (L.gold < vp ? ' disabled' : '') + '>' + K.TUERME[x.p.art].sym + ' + ' + d.sym + ' → ' + s.sym + ' ' + esc(s.name) + '<small>' + esc(s.text) +
            (s.luft ? '' : ' – 🚫 no alcanza a los voladores') + '</small></button>';   /* vorher sagen, nicht erst hinterher merken */
        }).join('') + '</div>';
      } else if (t.lv >= 3) h += '<div class="tw-text">✨ Pon una torre de <b>otro tipo</b> en nivel 4 justo al lado: ¡así podrás fusionar ambas en una <b>Supertorre</b>!</div>';
    }
    /* Ziel */
    h += '<div class="tw-titel2">🎯 ¿A quién disparar?</div><div class="tw-ziel">' + ZIELE.map(function (z) { return '<button type="button" data-ziel="' + z[0] + '"' + (t.ziel === z[0] ? ' class="tw-an"' : '') + '>' + z[1] + ' ' + z[2] + '</button>'; }).join('') + '</div>';
    /* Gegenstände */
    var n = K.platzZahl(t);
    h += '<div class="tw-titel2">🎒 Objetos (' + n + (n === 1 ? ' hueco' : ' huecos') + ')</div><div class="tw-dinge">';
    for (var i = 0; i < n; i++) {
      var x = t.dinge[i];
      if (x) { var dd = K.dingDef(x.id); h += '<button type="button" class="tw-ding" data-ab="' + i + '" style="--f:' + K.SELTEN[x.s].farbe + '" title="Devolver a la bolsa"><i>' + dd.sym + '</i><span><b>' + esc(dd.name) + '</b>' + esc(K.dingText(x)) + '</span></button>'; }
      else h += '<button type="button" class="tw-ding tw-leer" data-an="' + i + '">' + (L.tasche.length ? '➕ Equipar objeto' : 'vacío: los enemigos a veces sueltan algo') + '</button>';
    }
    h += '</div>';
    if (ankerDing >= 0 && L.tasche.length) {
      h += '<div class="tw-tasche">' + L.tasche.map(function (x, j) { var dd = K.dingDef(x.id); return '<button type="button" class="tw-fach" data-lege="' + j + '" style="--f:' + K.SELTEN[x.s].farbe + '" title="' + esc(dd.name + ': ' + K.dingText(x)) + '">' + dd.sym + '</button>'; }).join('') + '</div>' +
        '<div class="tw-text">Toca un objeto para equiparlo.</div>';
    }
    return h;
  }
  var blattSperreBis = 0;
  function blattKlick(e) {
    var b = e.target.closest('button'); if (!b || !L) return;
    /* nach „Mauer → Turm“ steht an derselben Stelle gleich ein anderer Knopf (z. B. Aufwerten) – ein hastiger Doppeltipp soll ihn nicht treffen */
    if (Date.now() < blattSperreBis) return;
    var t = sel;
    if (b.getAttribute('data-b') === 'zu') { blattZu(); feldRuhe(); ton.spiel('klick'); return; }
    if (b.hasAttribute('data-baue')) { var a = b.getAttribute('data-baue'), r = K.bauen(L, platz.x, platz.y, a); if (!r.ok) nein(r.grund); else { gebaut(a); blattZu(); feldRuhe(); } ui(); return; }
    if (b.hasAttribute('data-umbau')) { var r2 = K.umbauen(L, t, b.getAttribute('data-umbau')); if (!r2.ok) nein(r2.grund); else { gebaut(t.art); blattKey = ''; blattSperreBis = Date.now() + 400; } ui(); return; }
    if (b.getAttribute('data-b') === 'weg') {
      var gold0 = L.gold, tl0 = L.tasche.length;
      var g = K.verkaufen(L, t); ton.spiel('verkauf'); W.pop(t.x - K.B / 2 + 0.5, 0.8, t.y - K.H / 2 + 0.5, '+' + fmt(g), '#ffd84a', 1.2);
      rueckAnbieten({ L: L, t: t, gold: L.gold - gold0, tasche: L.tasche.slice(tl0) });
      blattZu(); feldRuhe(); ui(); speichernLeise(); return;
    }
    if (b.getAttribute('data-b') === 'auf') { var r3 = K.aufwerten(L, t); if (!r3.ok) nein(r3.grund); else { ton.spiel(t.st && (K.SUPER[t.art] || t.lv >= 3) ? 'stern' : 'auf'); if (S.tipp === 1) S.tipp = 2; } ui(); return; }   /* schon mal ausgebaut → der Ausbau-Tipp ist erledigt (auch vor Welle 3) */
    if (b.hasAttribute('data-misch')) {
      var pa = K.partner(L, t)[+b.getAttribute('data-misch')]; if (!pa) return;
      var vor = { gold: L.gold, tl: L.tasche.length, t: turmBild(t), p: turmBild(pa.p) };
      var r4 = K.verschmelzen(L, t, pa.p);
      if (!r4.ok) nein(r4.grund); else {
        /* das Schild weicht dem Turm aus: liegt er oben im Bild, kommt es tiefer (über das Turm-Fenster), sonst höher */
        var tsy = W.zelleSchirm(t.x, t.y, 1)[1] / Math.max(1, wurzel.clientHeight);
        S.mischTipp = 2;   // verstanden – der Verschmelz-Tipp kommt nicht mehr
        ton.spiel('super'); var s = K.SUPER[t.art]; banner('✨ ' + s.name + '!', '¡Ha nacido una Supertorre!', 'lila', tsy < 0.42 ? 45 : 17); W.wackle(0.15);
        rueckAnbieten({ L: L, misch: true, t: t, p: pa.p, vor: vor, nach: { t: turmBild(t), p: turmBild(pa.p) }, gold: L.gold - vor.gold, tasche: L.tasche.slice(vor.tl) });
        /* Blatt zu: man soll die Entstehung sehen, und „↩ Rückgängig“ läge sonst über den Knöpfen des Blatts */
        blattZu(); feldRuhe();
      }
      ui(); return;
    }
    if (b.hasAttribute('data-ziel')) { t.ziel = b.getAttribute('data-ziel'); ton.spiel('klick'); ui(); return; }
    if (b.hasAttribute('data-ab')) { if (!K.ablegen(L, t, +b.getAttribute('data-ab'))) toast('🎒 Tu bolsa está llena.'); else ton.spiel('klick'); ui(); return; }
    if (b.hasAttribute('data-an')) { if (!L.tasche.length) { toast('🎒 Aún no has encontrado nada: los enemigos derrotados a veces sueltan objetos.'); return; } ankerDing = ankerDing >= 0 ? -1 : +b.getAttribute('data-an'); ton.spiel('klick'); ui(); return; }
    if (b.hasAttribute('data-lege')) { K.anlegen(L, t, +b.getAttribute('data-lege')); ankerDing = -1; ton.spiel('fund'); if (S.fundTipp === 1) S.fundTipp = 2; ui(); return; }
  }
  function nein(grund) {
    ton.spiel('nein');
    if (grund === 'gold') { wackel(R.geld); toast('🪙 ' + K.SPERRTEXT.gold); }
    else if (grund && K.SPERRTEXT[grund]) toast('🚫 ' + K.SPERRTEXT[grund]);
  }
  function gebaut(art) {
    ton.spiel(art === 'mauer' ? 'mauer' : 'bau');
    if (rueck && rueck.lauf) rueckWeg();   // im neuen Spiel schon gebaut → „altes Spiel zurückholen“ würde das jetzt wegwerfen
    if (S.tipp < 1 && L.tuerme.some(function (t) { return t.art !== 'mauer'; }) && L.tuerme.length >= 6) { /* Anfang geschafft */ }
  }

  /* ===== Zeigen und Tippen aufs Feld ===== */
  var buehne = W.buehne, mauerFrisch = null;
  function zelleVon(e) { return W.zelle(e.clientX, e.clientY); }
  function versucheBau(z, still) {
    var t = K.turmBei(L, z.x, z.y);
    if (bauArt === 'mauer') {
      if (t) return false;
      var r = K.bauen(L, z.x, z.y, 'mauer');
      if (r.ok) { gebaut('mauer'); mauerFrisch = { k: z.x + ',' + z.y, t: Date.now() }; return true; }
      if (!still) nein(r.grund);
      else if (zeig && (r.grund === 'zu' || r.grund === 'gold')) {
        /* beim Ziehen: Kästchen, das den Weg zumachen würde, rot markieren; den Grund gibt es einmal beim Loslassen */
        if (r.grund === 'zu') W.pop(z.x - K.B / 2 + 0.5, 0.5, z.y - K.H / 2 + 0.5, '✖', '#ff5a4a', 1.2);
        zeig.grund = zeig.grund || r.grund;
      }
      return false;
    }
    if (t && t.art === 'mauer') { var r1 = K.umbauen(L, t, bauArt); if (r1.ok) { gebaut(bauArt); return true; } if (!still) nein(r1.grund); return false; }
    if (t) { waehle(t); return false; }
    var r2 = K.bauen(L, z.x, z.y, bauArt); if (r2.ok) { gebaut(bauArt); return true; }
    if (!still) nein(r2.grund);
    return false;
  }
  buehne.addEventListener('pointerdown', function (e) {
    if (modus !== 'spiel' || ovArt || !L || L.aus || startBild) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;   // nur die linke Maustaste baut
    if (Date.now() < ruheBis) return;
    ton.ac();
    var z = zelleVon(e);
    zeig = { id: e.pointerId, x0: e.clientX, y0: e.clientY, z0: z, weg: false, gemalt: {}, bauteVorab: false };
    if (bauArt === 'mauer' && z && z.drin && !K.turmBei(L, z.x, z.y)) { zeig.bauteVorab = true; zeig.gemalt[z.x + ',' + z.y] = 1; versucheBau(z, false); ui(); }
    try { buehne.setPointerCapture(e.pointerId); } catch (er) {}
  });
  buehne.addEventListener('pointermove', function (e) {
    if (modus !== 'spiel' || !L) return;
    var z = zelleVon(e);
    if (!zeig) { hover = e.pointerType === 'mouse' && z && z.drin ? z : null; return; }
    if (zeig.id !== e.pointerId) return;
    if (Math.abs(e.clientX - zeig.x0) + Math.abs(e.clientY - zeig.y0) > 10) zeig.weg = true;
    if (bauArt === 'mauer') {
      /* schnelle Finger: alle Kästchen zwischen letzter und jetziger Stelle mitnehmen */
      var lx = zeig.lx === undefined ? zeig.x0 : zeig.lx, ly = zeig.ly === undefined ? zeig.y0 : zeig.ly;
      var n = Math.max(1, Math.ceil(Math.hypot(e.clientX - lx, e.clientY - ly) / 6)), neu = false;
      for (var k = 1; k <= n; k++) {
        var zz = W.zelle(lx + (e.clientX - lx) * k / n, ly + (e.clientY - ly) * k / n);
        if (!zz || !zz.drin || zeig.gemalt[zz.x + ',' + zz.y]) continue;
        zeig.gemalt[zz.x + ',' + zz.y] = 1;
        if (versucheBau(zz, true)) neu = true;
      }
      zeig.lx = e.clientX; zeig.ly = e.clientY;
      if (neu) ui();
    }
  });
  function los(e) {
    if (!zeig || zeig.id !== e.pointerId) return;
    var z = zeig.z0, war = zeig; zeig = null;
    if (war.grund) nein(war.grund);
    if (war.weg || modus !== 'spiel' || !L || ovArt) return;
    if (!z || !z.drin) { if (sel || platz) blattZu(); return; }
    var t = K.turmBei(L, z.x, z.y);
    if (bauArt) {
      /* auf eine Mauer tippen öffnet ihr Blatt – aber nicht beim hastigen Doppeltipp auf die gerade eben gebaute (sonst wäre der Mauer-Modus plötzlich aus) */
      if (bauArt === 'mauer') { if (t && !war.bauteVorab && !(mauerFrisch && mauerFrisch.k === z.x + ',' + z.y && Date.now() - mauerFrisch.t < 600)) waehle(t); }
      else versucheBau(z, false);
      ui(); return;
    }
    if (t) { waehle(t); ui(); return; }
    var sp = K.bauSperre(L, z.x, z.y);
    if (sp && sp !== 'gegner') { nein(sp); return; }
    bauplatz(z); ui();
  }
  buehne.addEventListener('pointerup', los);
  buehne.addEventListener('pointercancel', function (e) { if (zeig && zeig.id === e.pointerId) zeig = null; });
  buehne.addEventListener('contextmenu', function (e) { if (modus === 'spiel') e.preventDefault(); });   // Rechtsklick öffnet kein Browser-Menü über dem Spiel
  buehne.addEventListener('pointerleave', function () { hover = null; });

  /* ===== Knöpfe ===== */
  wurzel.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || dead) return;
    var a = b.getAttribute('data-a'), bau = b.getAttribute('data-bau');
    if (bau && L) {
      ton.ac(); blattZu();
      bauArt = bauArt === bau ? '' : bau; ton.spiel('klick'); ui(); return;
    }
    if (!a) return;
    ton.ac();
    if (a === 'menue') zeigeMenue();
    else if (a === 'tasche') zeigeTasche();
    else if (a === 'tempo') { S.tempo = S.tempo >= 3 ? 1 : S.tempo + 1; ton.spiel('klick'); ui(); speichernLeise(); }
    else if (a === 'los') welleLos();
  });
  var losZeit = 0;
  /* läuft noch ein Endgegner (oder erscheint er gleich – er kommt 0,2 s nach Wellenbeginn)? */
  function endgegnerUnterwegs() {
    for (var i = 0; i < L.gegner.length; i++) if (L.gegner[i].boss && !L.gegner[i].tot) return true;
    return L.aktiv.some(function (a) { return a.nr % 10 === 0 && a.i === 0; });
  }
  function welleLos() {
    if (!L || L.aus) return;
    /* versehentlicher Doppeltipp auf „Los!“ soll nicht gleich die nächste Welle früh rufen */
    var jetzt = Date.now();
    if (L.aktiv.length && jetzt - losZeit < 1200) return;
    losZeit = jetzt;
    if (L.aktiv.length && !L.endlos && L.welle >= 100) { toast('👑 ¡Primero supera la última oleada!'); return; }
    if (L.aktiv.length && (L.welle + 1) % 10 === 0 && endgegnerUnterwegs()) { toast('👑 Primero vence al jefe; después llega el siguiente.'); ton.spiel('nein'); return; }
    if (!L.tuerme.some(function (t) { return t.art !== 'mauer'; }) && L.welle === 0) { toast('🏹 Primero construye una torre: ¡los muros solos no disparan!'); ton.spiel('nein'); return; }
    /* Stand beim Rufen merken: gespeichert wird während einer Welle immer der Stand von ihrem Beginn */
    var snap = K.speicherbar(L);
    if (!L.aktiv.length) { vorWelle = snap; wSnaps = {}; leckStart = L.stat.leck; } else wSnaps[L.welle + 1] = snap;   /* leckStart: für „Da sind Gegner durchgekommen“ */
    /* Labyrinth-Tipp in dieser Pause gezeigt: wurde auf eins der leuchtenden Felder gebaut? Dreimal nicht → er drängelt nicht weiter */
    if (!L.aktiv.length && labStart && labStart.w === L.welle) {
      labIgnor = labStart.gebaut || labStart.zellen.some(function (c) { return K.turmBei(L, c[0], c[1]); }) ? 0 : labIgnor + 1;
    }
    labZug = false;
    autoT = 0;
    if (rueck && rueck.lauf) rueckWeg();   // das neue Spiel läuft – „altes Spiel zurückholen“ nicht mehr anbieten
    if (L.welle === 0 && S.tipp < 1) S.tipp = 1;
    if (bannerArt === 'welt') { bT = 0; bannerNaechst(); }   // Willkommens-Schild der Welt verschwindet, sobald es losgeht
    K.welleStarten(L, ev);
    bauArt = bauArt === 'mauer' ? '' : bauArt;
    ui();
  }
  var speicherT = 0;
  function speichernLeise() { speicherT = 0.6; }

  /* ===== Fenster ===== */
  var ov = null;
  function ovAuf(art, html, breit) {
    ovZu(); ovArt = art;
    ov = document.createElement('div'); ov.className = 'tw-ov' + (art === 'sieg' ? ' tw-ov-hell' : '');
    ov.innerHTML = '<div class="tw-box"' + (breit ? ' style="max-width:560px"' : '') + '>' + html + '</div>';
    wurzel.appendChild(ov);
    if (R && R.banner) R.banner.style.visibility = 'hidden';   /* großes Schild nicht durch das Fenster schimmern lassen */
    ov.addEventListener('click', ovKlick);
    tippZeigen();
  }
  function ovZu() { if (ov && ov.parentNode) ov.parentNode.removeChild(ov); ov = null; ovArt = ''; if (R && R.banner) R.banner.style.visibility = ''; feldRuhe(); }
  /* kurz nach dem Schließen eines Fensters/Blatts nimmt das Spielfeld keine Tipps an – sonst landet ein hastiger Doppeltipp „durchgereicht“ auf dem Feld */
  var ruheBis = 0;
  function feldRuhe() { ruheBis = Date.now() + 300; }
  var ovFn = {};
  /* ✖, daneben tippen und Zurück-Taste machen dasselbe: zurück dorthin, woher man kam (Pause-Menü, Startbildschirm oder Spiel) */
  function ovSchliessen() { if (ovFn.zu) ovFn.zu(); else { ovZu(); pauseAn = false; } }
  function ovKlick(e) {
    var b = e.target.closest('button'); if (!b) { if (e.target === ov && (ovArt === 'tasche' || ovArt === 'hilfe' || ovArt === 'mehr')) ovSchliessen(); return; }
    var f = b.getAttribute('data-f'); if (f && ovFn[f]) { ton.spiel('klick'); ovFn[f](b); }
  }
  function zeigeMenue() {
    if (!L) { ovZu(); pauseAn = false; zumStart(); return; }   /* kein Spiel da (sollte nie vorkommen) → sicher zum Startbildschirm */
    /* Burg gefallen: kein Pause-Menü mit „Weiter“ – der Niederlage-Bildschirm kommt (gleich) bzw. bleibt */
    if (L.aus) { if (ovArt && ovArt !== 'ende') zeigeEnde(); return; }
    pauseAn = true; blattZu(); bauArt = '';
    ovFn = {
      weiter: function () { ovZu(); pauseAn = false; ui(); },
      start: function () { ovZu(); pauseAn = false; zumStart(); },
      hilfe: function () { zeigeHilfe(true); },
      mehr: function () { zeigeMehr(true); },
      neu: function () { zeigeWelten(); },
      werk: function () { zeigeWerkstatt(zeigeMenue); }
    };
    ovAuf('menue', '<div class="tw-gross">⏸</div><h2>Pausa</h2><p>' + esc(K.WELTEN[L.welt].sym + ' ' + K.WELTEN[L.welt].name + ' · ' + K.STUFEN[L.stufe].name + (L.welle ? ' · Oleada ' + L.welle : '')) + '</p>' +
      '<div class="tw-reihe"><button type="button" class="tw-gk tw-gruen2" data-f="weiter">▶ Continuar</button></div>' +
      '<div class="tw-reihe"><button type="button" class="tw-gk tw-grau" data-f="hilfe">❓ Cómo jugar</button><button type="button" class="tw-gk tw-grau" data-f="mehr">⚙️ Ajustes</button></div>' +
      '<div class="tw-reihe"><button type="button" class="tw-gk tw-grau" data-f="neu">🗺️ Mundos</button><button type="button" class="tw-gk tw-grau" data-f="werk">🔧 Taller' + (kannKaufen() ? ' <span class="tw-punkt"></span>' : '') + '</button></div>' +
      (startDa() ? '<div class="tw-reihe"><button type="button" class="tw-gk tw-grau" data-f="start">🏠 Inicio</button></div>' : ''));
  }
  /* Gibt es in der Werkstatt gerade etwas, das man sich leisten kann? */
  function kannKaufen() { return K.WERK.some(function (x) { var st = K.werkStufe(S.werk, x.id); return st < x.max && S.kristalle >= x.preis[st]; }); }
  function zeigeHilfe(ausMenue) {
    pauseAn = true;
    /* vom Startbildschirm aus geöffnet (kein Spiel läuft) → beim Schließen wieder dorthin, sonst stünde man vor einem leeren Feld ohne Knöpfe */
    ovFn = { zu: function () { if (ausMenue && L) zeigeMenue(); else { ovZu(); pauseAn = false; if (!L && startDa()) zeigeStartbild(); } } };
    ovAuf('hilfe', '<button type="button" class="tw-schliess" data-f="zu">✖</button><h2>Cómo jugar</h2><div class="tw-hilfe">' +
      '<div><i>🧱</i><span><b>Construye un laberinto:</b> Toca <b>🧱 Muro</b> y luego toca el tablero o arrastra el dedo. Los enemigos siempre van por el camino más corto: cuanto más largo el rodeo, más tiempo disparan tus torres.</span></div>' +
      '<div><i>🏹</i><span><b>Torres:</b> Toca un tipo de torre (p. ej. 🏹 Flecha) y luego un muro –se convierte en esa torre– o una casilla libre. Nunca puedes cerrar el camino del todo.</span></div>' +
      '<div><i>⬆</i><span><b>Mejorar:</b> Toca una torre. Hasta el nivel 4; después, estrellas sin fin.</span></div>' +
      '<div><i>✨</i><span><b>Supertorres:</b> Dos torres distintas de nivel 4, una junto a la otra, se pueden fusionar: ¡hay 15 Supertorres por descubrir!</span></div>' +
      '<div><i>🎒</i><span><b>Objetos:</b> Los enemigos derrotados a veces sueltan algo. Toca una torre → <b>➕ Equipar objeto</b> y se hará más fuerte.</span></div>' +
      '<div><i>🦋</i><span>Los <b>voladores</b> pasan por encima del laberinto. El Cañón y el Veneno no los alcanzan; Flecha, Hielo, Rayo y Haz sí.</span></div>' +
      '<div><i>👑</i><span>Los <b>jefes</b> llegan cada 10 oleadas. Cada uno da 💎 cristales para el <b>Taller</b>: las mejoras duran para siempre.</span></div>' +
      '<div><i>⏭</i><span><b>Llamar antes:</b> Si llamas la siguiente oleada mientras sigue la actual, ganas oro extra.</span></div>' +
      '<div><i>💡</i><span><b>Flecha dorada:</b> Si se cuelan enemigos o te sobra mucho oro, entre oleadas te muestra dónde tu oro ayuda más. Tócalo y el botón adecuado se ilumina. Si hay <b>casillas doradas</b>, arrastra muros sobre ellas: así el camino de los enemigos se alarga.</span></div>' +
      '<div><i>↩</i><span><b>¿Te equivocaste?</b> No pasa nada: después de vender, fusionar o «Empezar de nuevo» aparece un momento <b>↩ Deshacer</b>. En el Taller y en la Bolsa, el botón de abajo del todo devuelve compras y objetos fundidos.</span></div>' +
      '</div><div class="tw-reihe"><button type="button" class="tw-gk tw-gruen2" data-f="zu">¡Entendido!</button></div>', true);
  }
  function zeigeMehr(ausMenue) {
    pauseAn = true;
    function html() {
      return '<button type="button" class="tw-schliess" data-f="zu">✖</button><h2>Ajustes</h2>' +
        '<div class="tw-schalter"><span>🔊 Sonido<small>Disparos, explosiones, fanfarrias</small></span><button type="button" data-f="ton" class="' + (S.ton ? 'tw-an' : '') + '">' + (S.ton ? 'Sí' : 'No') + '</button></div>' +
        '<div class="tw-schalter"><span>🔁 Oleadas automáticas<small>La siguiente oleada empieza sola</small></span><button type="button" data-f="auto" class="' + (S.auto ? 'tw-an' : '') + '">' + (S.auto ? 'Sí' : 'No') + '</button></div>' +
        '<div class="tw-schalter"><span>⏩ Velocidad<small>Qué tan rápido va el juego</small></span><button type="button" data-f="tempo" class="' + (S.tempo > 1 ? 'tw-an' : '') + '">' + S.tempo + '×</button></div>' +
        '<div class="tw-reihe"><button type="button" class="tw-gk tw-gruen2" data-f="zu">Listo</button></div>';
    }
    ovFn = {
      zu: function () { speichernLeise(); if (ausMenue && L && modus === 'spiel') zeigeMenue(); else { ovZu(); pauseAn = false; if (!L && startDa()) zeigeStartbild(); } },
      ton: function () { S.ton = !S.ton; ton.an = S.ton; ov.querySelector('.tw-box').innerHTML = html(); },
      auto: function () { S.auto = !S.auto; if (!S.auto) autoT = 0; ov.querySelector('.tw-box').innerHTML = html(); },
      tempo: function () { S.tempo = S.tempo >= 3 ? 1 : S.tempo + 1; ov.querySelector('.tw-box').innerHTML = html(); }
    };
    ovAuf('mehr', html());
  }
  function zeigeTasche() {
    if (!L) return;
    pauseAn = true; blattZu();
    var wahl = -1, weg = [];   /* eingeschmolzen, solange die Tasche offen ist – falscher Tipp? „↩ zurückholen“ */
    function rueckHtml() {
      var w = weg[weg.length - 1]; if (!w) return '';
      return '<div class="tw-reihe tw-klebt"><button type="button" class="tw-gk tw-grau" data-f="zurueck">↩ ' + esc(K.dingDef(w.d.id).name) + ' – recuperar <span style="white-space:nowrap">(🪙 ' + fmt(w.g) + ')</span></button></div>';
    }
    function html() {
      var h = '<button type="button" class="tw-schliess" data-f="zu">✖</button><h2>🎒 Bolsa</h2>';
      if (!L.tasche.length) return h + '<p>Todavía vacía. Los enemigos derrotados a veces sueltan <b>objetos</b>; ¡los jefes, siempre!</p><div class="tw-reihe"><button type="button" class="tw-gk tw-gruen2" data-f="zu">OK</button></div>' + rueckHtml();
      h += '<p>' + L.tasche.length + ' de ' + K.TASCHE + ' huecos. Toca una torre para equipar objetos.</p><div class="tw-tasche">';
      for (var i = 0; i < K.TASCHE; i++) {
        var x = L.tasche[i];
        h += '<button type="button" class="tw-fach' + (i === wahl ? ' tw-an' : '') + '" data-f="wahl" data-i="' + i + '"' + (x ? ' style="--f:' + K.SELTEN[x.s].farbe + '"' : '') + '>' + (x ? K.dingDef(x.id).sym : '') + '</button>';
      }
      h += '</div>';
      var d = L.tasche[wahl];
      if (d) {
        var dd = K.dingDef(d.id);
        h += '<div class="tw-info"><b style="color:' + K.SELTEN[d.s].farbe + '">' + dd.sym + ' ' + esc(dd.name) + '</b> <small>(' + K.SELTEN[d.s].name + ')</small><p style="margin:4px 0 0">' + esc(K.dingText(d)) + '</p></div>' +
          '<div class="tw-reihe"><button type="button" class="tw-gk tw-gelb" data-f="schmelz">💰 Fundir +🪙' + fmt(K.dingGold(L, d)) + '</button></div>';
      }
      h += '<div class="tw-reihe"><button type="button" class="tw-gk tw-gruen2" data-f="zu">Listo</button></div>';
      return h + rueckHtml();
    }
    ovFn = {
      zu: function () { ovZu(); pauseAn = false; ui(); },
      wahl: function (b) { wahl = +b.getAttribute('data-i'); ov.querySelector('.tw-box').innerHTML = html(); },
      schmelz: function () {
        var d = L.tasche[wahl]; if (!d) return;
        var i = wahl, g = K.einschmelzen(L, wahl); weg.push({ d: d, i: i, g: g });
        ton.spiel('verkauf'); toast('💰 +' + fmt(g) + ' de oro'); wahl = -1; ov.querySelector('.tw-box').innerHTML = html(); speichernLeise();
      },
      zurueck: function () {
        var w = weg[weg.length - 1]; if (!w) return;
        if (L.gold < w.g || L.tasche.length >= K.TASCHE) { weg = []; toast('↩ Ya no se puede.'); ov.querySelector('.tw-box').innerHTML = html(); return; }
        weg.pop(); L.gold -= w.g; L.tasche.splice(Math.min(w.i, L.tasche.length), 0, w.d); wahl = L.tasche.indexOf(w.d);
        ton.spiel('fund'); ov.querySelector('.tw-box').innerHTML = html(); speichernLeise();
      }
    };
    ovAuf('tasche', html());
  }
  /* Welten und Schwierigkeit */
  /* „👑 Boss · 🏆 Beste Welle 12 · ▶ angefangen“: Zeichen klebt am ersten Wort, Zahl am Wort davor, „·“ am Stück davor –
     so hängt nie ein „🏆“ oder eine Zahl allein in der Zeile; lange Stücke (z. B. spanische Endgegner-Namen) dürfen trotzdem umbrechen */
  function stuecke(t) {
    return t.split(' · ').map(function (s) { return s.replace(/^(\S+) /, '$1 ').replace(/ (\d[\d.,]*)$/, ' $1'); }).join(' · ');
  }
  /* danach: wohin „✖“ führt, wenn es nicht das Pause-Menü bzw. der Startbildschirm ist (z. B. zurück zum Niederlage-Bildschirm) */
  function zeigeWelten(danach) {
    pauseAn = true; blattZu();
    var wahlW = S.welt, wahlS = S.stufe;
    function html() {
      var h = '<button type="button" class="tw-schliess" data-f="zu">✖</button><h2>🗺️ Mundos</h2><div class="tw-liste">';
      K.WELTEN.forEach(function (w, i) {
        var frei = weltFrei(i), lf = S.laeufe[i], b = bestVon(i);
        h += '<div class="tw-z' + (frei ? '' : ' tw-zu2') + (i === wahlW ? ' tw-wahl2' : '') + '"><i>' + w.sym + '</i><span><b>' + esc(w.name) + '</b><small>' +
          (frei ? stuecke('👑 ' + esc(K.BOSSE[w.boss].name) + (b ? ' · 🏆 Mejor oleada ' + b : '') + (lf ? (lf.welle ? ' · ▶ en curso: oleada ' + lf.welle : ' · ▶ empezado') : '')) : `🔒 Primero supera la oleada ${FREI_AB} en ${esc(K.WELTEN[i - 1].name)}`) +
          '</small></span><button type="button" class="' + (i === wahlW ? 'tw-gelb' : 'tw-grau') + '" data-f="welt" data-i="' + i + '"' + (frei ? '' : ' disabled') + '>' + (i === wahlW ? '✔ Elegido' : 'Elegir') + '</button></div>';
      });
      h += '</div>';
      var lf = L && !L.aus && modus === 'spiel' && L.welt === wahlW ? L : S.laeufe[wahlW];   // laufendes Spiel: echter Stand, nicht der zuletzt gespeicherte
      if (lf) {
        h += '<div class="tw-reihe"><button type="button" class="tw-gk tw-gruen2" data-f="weiter">▶ ' + (lf.welle ? 'Seguir: oleada ' + lf.welle : 'Seguir construyendo') + ' (' + K.STUFEN[lf.stufe].name + ')</button></div>' +
          '<p style="margin-top:12px">O empieza de nuevo: ¿qué dificultad?</p>';
      } else h += '<p style="margin-top:12px">¿Qué dificultad quieres?</p>';
      h += '<div class="tw-stufen">' + K.STUFEN.map(function (s, i) {
        var t = ['Más vidas, enemigos más débiles', 'Para todos', 'Para expertos en torres', 'Solo para los más valientes'][i];
        return '<button type="button" data-f="stufe" data-i="' + i + '"' + (i === wahlS ? ' class="tw-an"' : '') + '><i>' + s.sym + '</i><b>' + s.name + '</b><small>' + t + ' · ' + stuecke('❤️ ' + s.leben) + '</small></button>';
      }).join('') + '</div>' +
        '<div class="tw-reihe"><button type="button" class="tw-gk ' + (lf ? 'tw-gelb' : 'tw-gruen2') + '" data-f="neu">' + (lf ? '🔁 Empezar de nuevo' : '▶ ¡Vamos!') + '</button></div>' +
        (lf ? '<p style="font-size:13px;opacity:.85">Empezar de nuevo termina la partida actual en este mundo. ¿Fue sin querer? Toca enseguida «↩ Deshacer».</p>' : '');
      return h;
    }
    ovFn = {
      zu: function () { if (typeof danach === 'function') { danach(); return; } if (L && modus === 'spiel') zeigeMenue(); else { ovZu(); pauseAn = false; if (!L && startDa()) zeigeStartbild(); } },
      welt: function (b) { wahlW = +b.getAttribute('data-i'); ov.querySelector('.tw-box').innerHTML = html(); },
      stufe: function (b) { wahlS = +b.getAttribute('data-i'); ov.querySelector('.tw-box').innerHTML = html(); },
      weiter: function () {
        /* die Welt, in der man gerade spielt: einfach weiterspielen – neu laden würde alles seit dem letzten Speichern verwerfen */
        if (L && !L.aus && modus === 'spiel' && L.welt === wahlW) { ovZu(); pauseAn = false; ui(); return; }
        if (L && !L.aus && modus === 'spiel') speichern();   // anderes Spiel vorher sichern
        S.welt = wahlW; ovZu(); laufLaden(wahlW);
      },
      neu: function () {
        /* laufendes Spiel dieser Welt merken – nach „Neu anfangen“ gibt es ein paar Sekunden „↩ Rückgängig“ statt einer Angst-Frage */
        if (L && !L.aus && modus === 'spiel') speichern();
        var alt = S.laeufe[wahlW] ? { welt: wahlW, lauf: S.laeufe[wahlW], stufe: S.stufe } : null;
        S.welt = wahlW; S.stufe = wahlS; ovZu(); neuerLauf(wahlW, wahlS);
        if (alt) rueckAnbieten(alt);
      }
    };
    ovAuf('welten', html(), true);
  }
  /* Werkstatt (bleibt für immer) */
  /* danach: wohin „✖“ führt (z. B. zurück ins Pause-Menü oder zum Ende-Bildschirm) */
  function zeigeWerkstatt(danach) {
    pauseAn = true;
    var kaeufe = [];   /* Käufe, solange das Fenster offen ist – falscher Tipp? „↩ Zurücknehmen“ gibt die Kristalle wieder */
    function html() {
      var letzt = kaeufe[kaeufe.length - 1];
      return '<button type="button" class="tw-schliess" data-f="zu">✖</button><h2>🔧 Taller</h2><p>💎 ' + fmt(S.kristalle) + ' cristales · Los jefes traen más. Las mejoras duran para siempre, en todos los mundos.</p><div class="tw-liste">' +
        K.WERK.map(function (x) {
          var st = K.werkStufe(S.werk, x.id), voll = st >= x.max, p = voll ? 0 : x.preis[st];
          return '<div class="tw-z"><i>' + x.sym + '</i><span><b>' + esc(x.name) + ' <small style="display:inline;color:#ffd25a">' + st + '/' + x.max + '</small></b><small>' + esc(x.text) + '</small></span>' +
            '<button type="button" class="' + (voll ? 'tw-grau' : 'tw-gelb') + '" data-f="kauf" data-id="' + x.id + '"' + (voll || S.kristalle < p ? ' disabled' : '') + '>' + (voll ? '✔ Al máximo' : '💎 ' + p) + '</button></div>';
        }).join('') + '</div>' +
        '<div class="tw-reihe"><button type="button" class="tw-gk tw-gruen2" data-f="zu">Listo</button></div>' +   /* großer Ausgang wie in den anderen Fenstern – nicht nur das kleine ✖ */
        (letzt ? '<div class="tw-reihe tw-klebt"><button type="button" class="tw-gk tw-grau" data-f="zurueck">↩ ' + esc(letzt.x.name) + ' – deshacer <span style="white-space:nowrap">(💎 ' + letzt.p + ')</span></button></div>' : '');
    }
    ovFn = {
      zu: function () { if (typeof danach === 'function') { danach(); return; } ovZu(); pauseAn = false; if (!L && startDa()) zeigeStartbild(); else if (startDa() && !startBild && modus !== 'spiel') zeigeStartbild(); },
      kauf: function (b) {
        var id = b.getAttribute('data-id'), x = K.WERK.filter(function (w) { return w.id === id; })[0], st = K.werkStufe(S.werk, id);
        if (!x || st >= x.max || S.kristalle < x.preis[st]) return;
        S.kristalle -= x.preis[st]; S.werk[id] = st + 1; ton.spiel('stern');
        kaeufe.push({ x: x, p: x.preis[st] });
        if (L) L.tuerme.forEach(function (t) { K.neuWerte(L, t); });
        speichern(); ov.querySelector('.tw-box').innerHTML = html();
      },
      zurueck: function () {
        var k = kaeufe.pop(); if (!k || !S.werk[k.x.id]) return;
        S.werk[k.x.id]--; S.kristalle += k.p;
        if (L) L.tuerme.forEach(function (t) { K.neuWerte(L, t); });
        speichern(); ov.querySelector('.tw-box').innerHTML = html();
      }
    };
    ovAuf('werkstatt', html(), true);
  }
  function zeigeEnde() {
    var welt = L.welt, rekord = L.welle - 1 > (L.alteBest || 0);
    pauseAn = true;
    ovFn = {
      nochmal: function () { ovZu(); neuerLauf(welt, S.stufe); },
      welten: function () { zeigeWelten(zeigeEnde); },
      werk: function () { zeigeWerkstatt(zeigeEnde); },
      start: function () { ovZu(); pauseAn = false; L = null; zumStart(); }
    };
    /* Kann man sich in der Werkstatt etwas leisten, steht ihr Knopf gleich neben „Nochmal“ – so findet man sie */
    var werk = kannKaufen(), welten = '<button type="button" class="tw-gk tw-grau" data-f="welten">🗺️ Mundos</button>',
      heim = startDa() ? '<button type="button" class="tw-gk tw-grau" data-f="start">🏠 Inicio</button>' : '';
    /* gezählt werden ganz geschaffte Wellen – genau die Zahl, die auch als Bestmarke (🏆) gespeichert wird */
    ovAuf('ende', '<div class="tw-gross">🏚️</div><h2>¡El castillo ha caído!</h2><p>Oleadas superadas: <b>' + (L.welle - 1) + '</b>' + (rekord ? ' – <b>¡nuevo récord!</b> 🏆' : '') + '</p>' +
      /* 99 Wellen geschafft und am allerletzten Endgegner gescheitert: nicht dasselbe Fenster wie nach Welle 5 – ein Wort der Aufmunterung */
      (L.welle === K.ZIEL && !L.endlos ? '<p>💪 <b>¡Por muy poco!</b> Solo faltaba el último jefe.</p>' : '') +
      beuteZeile(0) +
      (L.kristalleNeu && werk ? '<p>Conservas tus cristales: ¡en el 🔧 Taller te harán más fuerte para siempre!</p>' : '') + '<p class="tw-endtipp">' + endeTipp() + '</p>' +
      '<div class="tw-reihe"><button type="button" class="tw-gk tw-gruen2" data-f="nochmal">🔁 Otra vez</button>' +
      (werk ? '<button type="button" class="tw-gk tw-lila" data-f="werk">🔧 Taller <span class="tw-punkt"></span></button></div><div class="tw-reihe">' + welten + heim : welten + '</div>' + (heim ? '<div class="tw-reihe">' + heim : '<div>')) + '</div>');
  }
  /* Wer hat die Burg getroffen? Daraus wird am Ende ein Rat, der genau zu diesem Spiel passt */
  var leckWer = {};
  function merkeLeck(g, n) {
    if (leckWer.L !== L) leckWer = { L: L, alle: 0, boss: 0, luft: 0, panzer: 0, schild: 0, flitzer: 0 };
    var art = g.boss ? 'boss' : g.luft ? 'luft' : g.panzer ? 'panzer' : g.schildMax ? 'schild' : g.art === 'flitzer' ? 'flitzer' : '';
    leckWer.alle += n; if (art) leckWer[art] += n;
  }
  function endeTipp() {
    var lw = leckWer.L === L ? leckWer : null, tuerme = L.tuerme.filter(function (t) { return t.art !== 'mauer'; }).length;
    if (tuerme < 4) return 'Consejo: construye más torres junto al camino y tócalas para hacerlas más fuertes.';
    if (lw && lw.alle) {
      var top = ['boss', 'luft', 'panzer', 'schild', 'flitzer'].sort(function (a, b) { return lw[b] - lw[a]; })[0];
      if (lw[top] * 2 >= lw.alle) {
        if (top === 'boss') return 'Consejo: contra los jefes ayuda el <b>🔆 Haz</b>: siempre apunta al más fuerte. El Hielo además los frena.';
        if (top === 'luft') return 'Consejo: los voladores pasan por encima del laberinto directo al castillo. <b>🏹 Flecha</b>, <b>❄️ Hielo</b>, <b>⚡ Rayo</b> y <b>🔆 Haz</b> los derriban; el Cañón y el Veneno no.';
        if (top === 'panzer') return 'Consejo: los enemigos acorazados aguantan mucho; el <b>🧪 Veneno</b> atraviesa cualquier coraza.';
        if (top === 'schild') return 'Consejo: contra los escudos ayuda el <b>⚡ Rayo</b>: los rompe el doble de rápido.';
        if (top === 'flitzer') return 'Consejo: los Rapidillos son veloces; el <b>❄️ Hielo</b> en las curvas los frena.';
      }
    }
    return 'Consejo: un laberinto más largo y Torres de Hielo en las curvas ayudan muchísimo.';
  }
  /* Zahlen am Ende mit kleiner Beschriftung darunter – so weiß jeder, was 👾 und 👑 bedeuten */
  function beuteZeile(kr) {
    var k = kr || L.kristalleNeu || 0;
    return '<div class="tw-beute">' + (k ? '<span>💎 +' + k + '<small>Cristales</small></span>' : '') +
      '<span>👾 ' + fmt(L.stat.kills) + '<small>derrotados</small></span><span>👑 ' + L.stat.bosse + '<small>Jefes</small></span></div>';
  }
  function zeigeSieg(kr) {
    pauseAn = true;
    ovFn = {
      endlos: function () { L.endlos = true; ovZu(); pauseAn = false; speichern(); if (S.auto && !L.aktiv.length) autoT = 2.2; ui(); },
      start: function () { L.endlos = true; ovZu(); pauseAn = false; speichern(); zumStart(); }
    };
    ovAuf('sieg', '<div class="tw-gross">🏆</div><h2>¡Lo lograste: las 100 oleadas!</h2>' + `<p>${esc(K.WELTEN[L.welt].name)} superado en «${esc(K.STUFEN[L.stufe].name)}». ¡El castillo sigue en pie!</p>` +
      beuteZeile(kr) +
      '<p>¿Hasta dónde llegarás? En el <b>modo infinito</b> la partida sigue, cada vez más difícil.</p>' +
      '<div class="tw-reihe"><button type="button" class="tw-gk tw-gruen2" data-f="endlos">♾️ Modo infinito</button>' + (startDa() ? '<button type="button" class="tw-gk tw-grau" data-f="start">🏠 Inicio</button>' : '') + '</div>');
  }

  /* ===== Ereignisse aus dem Kern ===== */
  var autoT = 0;
  function verarbeite() {
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i];
      if (modus === 'spiel') W.ereignis(e, L); else if (demoL) W.ereignis(e, demoL);
      if (modus !== 'spiel') continue;
      switch (e.a) {
        case 'schuss': ton.spiel('schuss', e.art); break;
        case 'blitz': ton.spiel('blitz'); break;
        case 'strahl': ton.spiel('strahl'); break;
        case 'treffer': if (!e.leer) ton.spiel('treffer'); break;
        case 'knall': ton.spiel(e.r > 1.6 ? 'grossKnall' : 'knall'); break;
        case 'tot': ton.spiel(e.g.art === 'riese' ? 'riesePlopp' : 'plopp'); if (Math.random() < 0.3) ton.spiel('muenze'); break;
        case 'bossWeg':
          ton.spiel('bossWeg'); S.kristalle += e.kristalle;
          banner(`👑 ¡Victoria sobre ${K.BOSSE[e.g.art].name}!`, e.kristalle ? `💎 +${e.kristalle} cristales para el Taller` : '', 'gruen');
          /* der gemerkte Stand vom Wellenbeginn muss wissen, dass die Kristalle bezahlt sind – sonst gäbe es sie nach dem Neuladen noch einmal */
          if (vorWelle) { vorWelle.krBis = L.krBis; vorWelle.kristalleNeu = L.kristalleNeu; }
          speichern(); break;
        case 'fund': {
          var dd = K.dingDef(e.d.id); ton.spiel('fund');
          toast('🎁 Encontrado: ' + dd.sym + ' ' + dd.name + ' (' + K.SELTEN[e.d.s].name + ')' +
            (S.fundTipp ? '' : ' – ¡toca una torre para colocarlo!'));   // beim allerersten Fund sagen, was man damit macht
          S.fundTipp = 1;
          wackel(R.tasche, 'tw-plus'); break;
        }
        case 'fundGold': toast('🎒 Bolsa llena: ' + K.dingDef(e.d.id).name + ' fundido: +' + fmt(e.gold) + ' de oro'); break;
        case 'leck':
          merkeLeck(e.g, e.n || 1);
          ton.spiel('leck'); wackel(R.herz);
          R.rand.classList.add('tw-zeig'); setTimeout(function () { R.rand.classList.remove('tw-zeig'); }, 90);
          if (navigator.vibrate && e.g.boss) try { navigator.vibrate(120); } catch (er) {}
          break;
        case 'boss': ton.spiel('boss'); banner('👑 ' + K.BOSSE[e.g.art].name + '!', K.BOSSE[e.g.art].text, 'rot'); break;
        case 'welle': ton.spiel('welle'); if (e.vorzug) toast('⏭ Llamada anticipada: +' + fmt(e.vorzug) + ' de oro'); neueGegner(e.nr); break;
        case 'welleFertig': {
          ton.spiel('welleFertig');
          W.pop(0, 1.6, K.H / 2 + 0.6, '+' + fmt(e.bonus + e.zins), '#ffd84a', 1.5);
          if (e.zins) toast('🐷 Intereses: +' + fmt(e.zins) + ' de oro');
          var bb = S.best[L.welt] || (S.best[L.welt] = {}), vorher = weltFrei(L.welt + 1);
          bb[L.stufe] = Math.max(bb[L.stufe] || 0, e.nr);
          if (!vorher && L.welt + 1 < K.WELTEN.length && weltFrei(L.welt + 1)) banner('🗺️ ¡Nuevo mundo desbloqueado!', K.WELTEN[L.welt + 1].sym + ' ' + K.WELTEN[L.welt + 1].name, 'lila');
          if (!L.aktiv.length) { vorWelle = null; speichern(); if (S.auto) autoT = 2.2; }
          else if (vorWelle) {
            /* Wellen überlappen (früh gerufen): als Spielstand gilt jetzt der Moment, in dem die älteste noch laufende Welle gerufen wurde –
               sonst stünde man nach dem Schließen viele Wellen zurück. Die noch laufenden Wellen beginnen beim Laden von vorn. */
            var M = Math.min.apply(null, L.aktiv.map(function (a) { return a.nr; }));
            if (wSnaps[M]) {
              vorWelle = wSnaps[M]; vorWelle.krBis = L.krBis; vorWelle.kristalleNeu = L.kristalleNeu;
              for (var wk in wSnaps) if (+wk <= M) delete wSnaps[wk];
              speichernLeise();
            }
          }
          if (e.nr % 10 === 0) naechstes();   // nach jedem Endgegner kurz nach einer neuen Fassung fragen (eingespielt nur per Knopf)
          break;
        }
        case 'sieg': {
          /* ab jetzt Endlos-Modus – auch falls das Sieg-Fenster nie erscheint (z. B. gleich zum Startbildschirm); keine Auto-Welle vor dem Fenster */
          ton.spiel('sieg'); S.kristalle += e.kristalle; L.endlos = true; autoT = 0;
          if (vorWelle) { vorWelle.sieg = true; vorWelle.endlos = true; vorWelle.krBis = L.krBis; vorWelle.kristalleNeu = L.kristalleNeu; }
          speichern();
          banner('🏆 ¡Superaste las 100 oleadas!', '¡El castillo sigue en pie!', 'gruen');
          var kr0 = e.kristalle; setTimeout(function () { if (!dead && L && L.sieg) zeigeSieg(kr0); }, 2800);
          naechstes();
          break;
        }
        case 'schildWeg': ton.spiel('schild'); break;
        case 'heil': ton.spiel('heil'); break;
        case 'aus': ton.spiel('aus'); laufVorbei(); break;
      }
    }
    ev.length = 0;
  }
  function laufVorbei() {
    S.gespielt++;
    L.alteBest = typeof L.startBest === 'number' ? L.startBest : bestVon(L.welt);   // „neuer Rekord“ nur, wenn es wirklich mehr ist als vor diesem Lauf
    var bb = S.best[L.welt] || (S.best[L.welt] = {}); bb[L.stufe] = Math.max(bb[L.stufe] || 0, L.welle - 1);
    delete S.laeufe[L.welt]; vorWelle = null;
    speichern();
    setTimeout(function () { if (!dead && L && L.aus) zeigeEnde(); }, 900);
    naechstes();
  }
  /* Die Seite drumherum darf nach einer neuen Fassung fragen – sie zeigt dann nur einen Knopf, neu geladen wird nie von selbst */
  function naechstes() { if (opts.onNext) try { opts.onNext(); } catch (e) {} }

  /* ===== Läufe ===== */
  function insSpiel() {
    modus = 'spiel'; wurzel.classList.remove('tw-demo'); W.demo = false; demoL = null;
    W.leeren(); W.thema(L.welt); bauArt = ''; blattZu(); pauseAn = false; autoT = 0; tippAlt = '-'; leckStart = -1; goldAlt = -1; faulPause = -1; labStart = null; labIgnor = 0; labZug = false;
    bannerListe.length = 0; bT = 0; bannerArt = ''; R.banner.innerHTML = '';   // keine alten Schilder aus dem letzten Spiel mitnehmen
    rueckWeg();
    /* Bestwert beim Start merken – der Bestwert wird nach jeder Welle nachgeführt, sonst gäbe es nie „neuer Rekord“ */
    if (typeof L.startBest !== 'number') L.startBest = bestVon(L.welt);
    groesse(); ui();
  }
  function neuerLauf(welt, stufe) {
    if (startBild) { var sb = startBild; startBild = null; sb.zu(true); }
    L = K.neuerLauf({ welt: welt, stufe: stufe, werk: S.werk });
    S.welt = welt; S.stufe = stufe; vorWelle = null;
    insSpiel(); speichern();
    banner(K.WELTEN[welt].sym + ' ' + K.WELTEN[welt].name, 'Construye tu laberinto y luego ▶ ¡Ya!', 'welt');
  }
  function laufLaden(welt) {
    if (startBild) { var sb = startBild; startBild = null; sb.zu(true); }
    var o = S.laeufe[welt], l2 = null;
    try { l2 = K.ausSpeicher(o, S.werk); } catch (e) { l2 = null; }
    if (!l2) { delete S.laeufe[welt]; neuerLauf(welt, S.stufe); return; }
    L = l2; S.welt = welt; vorWelle = null;
    insSpiel();
  }
  function spielenKnopf() {
    if (S.laeufe[S.welt]) laufLaden(S.welt);
    else if (!S.gespielt && !Object.keys(S.laeufe).length && !bestVon(0)) neuerLauf(0, 1);
    else zeigeWelten();
  }

  /* ===== Startbildschirm (das Spiel läuft dahinter von selbst) ===== */
  function demoStarten() {
    modus = 'demo'; wurzel.classList.add('tw-demo'); blattZu(); bauArt = ''; R.boss.hidden = true;
    var welt = S.welt || 0;
    demoL = K.neuerLauf({ welt: welt, stufe: 0, seed: 11 + welt });
    var e2 = [];
    while (demoL.welle < 8 && !demoL.aus) { K.botZug(demoL, true); if (!demoL.aktiv.length) K.welleStarten(demoL, e2); K.schritt(demoL, 1 / 10, e2); e2.length = 0; }
    W.leeren(); W.thema(welt); W.demo = true;
    groesse();
  }
  function zeigeStartbild() {
    if (!window.SpielStartbild || opts.ohneStartbild || startBild) return;
    ovZu(); pauseAn = false; speichern();
    L = null; demoStarten();
    var lf = S.laeufe[S.welt], w = K.WELTEN[S.welt], gesamt = 0;
    for (var i = 0; i < K.WELTEN.length; i++) gesamt = Math.max(gesamt, bestVon(i));
    startBild = window.SpielStartbild.zeige(wurzel, {
      hintergrund: 'demo', z: 30, klasse: 'sb-turm', css: START_CSS,
      welt: { a: '#3a5ad8', b: '#0c1430', c: '#ffc04a', h: '#fff0d0', g: ['#ffe680', '#ff9a1b'], l: ['#9bf06a', '#3fae2c', '#257218'] },
      titel: 'Torre|Vigía'.split('|'), titelGroesse: [46, 70],
      figurHtml: FIGUR_SVG, deko: ['🏰', '💎', '⚡', '🪙'],
      unter: 'Construye un laberinto de torres: ¡que no pase ningún enemigo!',
      pillen: [{ sym: '💎', wert: fmt(S.kristalle), titel: 'Cristales para el Taller' }].concat(gesamt ? [{ sym: '🏆', wert: String(gesamt), titel: 'Tu mejor oleada' }] : []),
      heim: opts.heim ? function () { speichern(); opts.heim(); } : null,
      haupt: { text: lf ? 'Continuar' : 'Jugar', unter: lf ? w.sym + ' ' + w.name + (lf.welle ? ' – oleada ' + lf.welle : '') : (S.gespielt || gesamt ? 'Elige mundo y dificultad' : '¡El castillo te necesita!'), fn: spielenKnopf },
      kacheln: [
        { sym: '🗺️', text: 'Mundos', unter: K.WELTEN.filter(function (x, j) { return weltFrei(j); }).length + ' de ' + K.WELTEN.length + ' abiertos', fn: function () { zeigeWelten(); }, farbe: ['#5fe6cf', '#16ab92', '#0d7462'], titel: 'Elige mundo y dificultad' },
        { sym: '🔧', text: 'Taller', unter: '💎 ' + fmt(S.kristalle), punkt: K.WERK.some(function (x) { var st = K.werkStufe(S.werk, x.id); return st < x.max && S.kristalle >= x.preis[st]; }), fn: function () { zeigeWerkstatt(); }, farbe: ['#d8a8ff', '#9a5ae0', '#5a2aa8'], titel: 'Hazte más fuerte para siempre' },
        { sym: '❓', text: 'Cómo jugar', unter: 'explicado rápido', fn: function () { zeigeHilfe(false); }, farbe: ['#7ad0ff', '#2a8ae0', '#174a9a'], titel: 'Reglas del juego' },
        { sym: '⚙️', text: 'Ajustes', unter: 'Sonido, velocidad', fn: function () { zeigeMehr(false); }, farbe: ['#ffd65c', '#f4a21f', '#b56c10'], titel: 'Sonido, velocidad, oleadas automáticas' }
      ],
      beimZu: function () { startBild = null; groesse(); ui(); }
    });
  }
  function startDa() { return !!window.SpielStartbild && !opts.ohneStartbild; }
  function zumStart() {
    if (dead || startBild || !startDa()) return false;
    rueckWeg(); speichern(); zeigeStartbild(); return !!startBild;
  }

  /* ===== Hauptschleife (Akku: 60 Bilder nur, wenn Gegner laufen oder man baut – sonst 30) ===== */
  var raf = 0, last = 0, akkuT = 0, uiT = 0;
  function akkuRuhe(t) {
    var unruhig = modus === 'spiel' && L && !pauseAn && (L.aktiv.length || zeig);
    /* in der Pause steht alles still (nur das Sieg-Feuerwerk läuft) → kaum neu malen, schont den Akku */
    var fps = unruhig ? 60 : (modus === 'spiel' && pauseAn && ovArt !== 'sieg') ? 6 : 30;
    if (akkuT && t - akkuT < 1000 / fps - 4) return true;
    akkuT = t; return false;
  }
  function frame(t) {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    if (!wurzel.isConnected) { last = 0; return; }
    if (akkuRuhe(t)) return;
    var dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
    einBild(dt);
  }
  /* ein Bild rechnen und malen (auch für Tests: ohne eine zweite Schleife zu starten) */
  function einBild(dt) {
    if (modus === 'spiel' && L) {
      if (!pauseAn && !L.aus) {
        K.schritt(L, dt * S.tempo, ev);
        if (autoT > 0 && !S.auto) autoT = 0;   // „Wellen von selbst“ inzwischen ausgeschaltet → der laufende Countdown gilt nicht mehr
        if (autoT > 0 && !ovArt) { autoT -= dt; if (autoT <= 0 && !L.aktiv.length) welleLos(); }
      }
      verarbeite();
      var uiz = {};
      if (sel) { uiz.wahl = { x: sel.x, y: sel.y }; if (sel.w) uiz.reich = { x: sel.x, y: sel.y, r: sel.w.reich, farbe: TW.TFARBE[sel.art] || 0xffffff }; }
      else if (platz) uiz.feld = { x: platz.x, y: platz.y, ok: true };
      else if (hover && bauArt) {
        var ok = bauArt === 'mauer' ? !K.bauSperre(L, hover.x, hover.y) : (function () { var t0 = K.turmBei(L, hover.x, hover.y); return t0 ? t0.art === 'mauer' : !K.bauSperre(L, hover.x, hover.y); })();
        uiz.feld = { x: hover.x, y: hover.y, ok: ok };
        if (bauArt !== 'mauer' && ok) uiz.reich = { x: hover.x, y: hover.y, r: K.TUERME[bauArt].reich[0], farbe: TW.TFARBE[bauArt] };
      }
      /* Tipp zeigt aufs Brett: über diesem Feld hüpft ein goldener Zeige-Kegel */
      if (!sel && !platz && tippFeld && !R.tipp.hidden && (tippFeld.frei || L.tuerme.indexOf(tippFeld) >= 0))   /* frei: leeres Feld (Bester Kauf) */
        uiz.hinweis = { x: tippFeld.x, y: tippFeld.y, h: tippFeld.frei ? 0.15 : tippFeld.art === 'mauer' ? 0.4 : W.turmSpitze(tippFeld)[1] + 0.25 };
      if (!sel && !platz && labZellen && !R.tipp.hidden) uiz.geister = labZellen;   /* Labyrinth-Tipp: hier Mauern ziehen */
      W.bild(pauseAn && ovArt !== 'sieg' ? 0 : dt * Math.min(2, S.tempo), L, uiz);
    } else if (demoL) {
      K.botZug(demoL, true);
      if (!demoL.aktiv.length && !demoL.aus) K.welleStarten(demoL, ev);
      if (demoL.aus || demoL.welle > 30) demoStarten();
      K.schritt(demoL, dt, ev); verarbeite();
      W.bild(dt, demoL, {});
    }
    uiT -= dt; if (uiT <= 0) { uiT = 0.15; ui(); }
    /* Schilder laufen nicht ab, solange ein Fenster (Pause, Tasche …) sie verdeckt – sonst verpasst man z. B. eine Gegner-Vorstellung */
    if (bT > 0 && !ovArt) { bT -= Math.max(dt, 0.016); if (bT <= 0) bannerNaechst(); }
    if (speicherT > 0) { speicherT -= dt; if (speicherT <= 0) speichern(); }
  }
  function sichtbar() {
    if (!document.hidden) return;
    speichern(); last = 0; if (ton.schlafen) ton.schlafen();
    /* mitten in einer Welle weggeschaltet (Anruf, andere App) → Pause, damit beim Zurückkommen nicht sofort alles weiterläuft */
    if (modus === 'spiel' && L && !L.aus && L.aktiv.length && !ov && !dead) zeigeMenue();
  }
  document.addEventListener('visibilitychange', sichtbar);
  window.addEventListener('pagehide', speichern);
  /* „Zurück“ – Handy-Zurücktaste (über back()) und am PC die Esc-Taste: Fenster zu → Auswahl weg → Pause-Menü → Startbildschirm */
  function zurueck() {
    if (startBild) return false;
    if (ovArt === 'ende' || ovArt === 'sieg') return true;
    if (ovArt === 'menue') { ovZu(); pauseAn = false; return zumStart(); }
    if (ovArt) { ovSchliessen(); return true; }
    if (sel || platz) { blattZu(); return true; }
    if (bauArt) { bauArt = ''; ui(); return true; }
    if (modus === 'spiel') { zeigeMenue(); return true; }
    return zumStart();
  }
  function taste(e) {
    if (dead || !wurzel.isConnected || e.key !== 'Escape' || e.defaultPrevented) return;
    var tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable)) return;
    if (zurueck()) e.preventDefault();
  }
  document.addEventListener('keydown', taste);

  /* ===== Los ===== */
  groesse();
  if (startDa()) zeigeStartbild(); else { demoStarten(); spielenKnopf(); }
  raf = requestAnimationFrame(frame);

  return {
    destroy: function () {
      if (dead) return;
      if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); }
      speichern(); dead = true; cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', sichtbar); window.removeEventListener('pagehide', speichern); document.removeEventListener('keydown', taste);
      window.removeEventListener('pointerup', druckEnde, true); window.removeEventListener('pointercancel', druckEnde, true);
      if (ro) ro.disconnect(); else window.removeEventListener('resize', groesse);
      ton.zu(); W.weg();
      if (wurzel.parentNode) wurzel.parentNode.removeChild(wurzel);
    },
    zumStart: zumStart,
    weiter: function () { last = 0; groesse(); },
    back: zurueck,
    _test: {
      S: function () { return S; }, L: function () { return L; }, W: W, ov: function () { return ovArt; },
      neu: function (welt, stufe) { neuerLauf(welt || 0, stufe === undefined ? 1 : stufe); },
      gold: function (n) { if (L) L.gold += n; ui(); },
      kristalle: function (n) { S.kristalle += n; },
      bot: function () { if (L) { K.botZug(L, true); ui(); } },
      welle: welleLos,
      vor: function (sek) { var t = 0; while (L && t < sek && !L.aus) { K.schritt(L, 1 / 30, ev); verarbeite(); t += 1 / 30; } ui(); },
      tippe: function (x, y) { var p = W.zelleSchirm(x, y, 0); return p; },
      welten: zeigeWelten, werkstatt: zeigeWerkstatt, hilfe: zeigeHilfe, tasche: zeigeTasche, menue: zeigeMenue, start: zumStart,
      waehle: function (x, y) { var t = L && K.turmBei(L, x, y); if (t) waehle(t); else if (L && x >= 0 && y >= 0) bauplatz({ x: x, y: y }); else blattZu(); ui(); },
      bild: function (dt) { if (!dead) einBild(dt || 1 / 30); },
      bauArt: function (a) { bauArt = a || ''; ui(); },
      tippInfo: function () {   /* nur zum Prüfen: warum (k)ein Tipp kommt */
        var m = L ? L.tuerme.filter(function (t) { return t.art === 'mauer'; }).length : 0;
        return { tatWelle: tatWelle, faulPause: faulPause, goldAlt: goldAlt, leckStart: leckStart, labIgnor: labIgnor, labStart: labStart, labZug: labZug,
          kauf: L ? kaufZielSuchen(L.tuerme.length - m) : null, lab: L ? labSuchen() : null };
      }
    }
  };
}

window.Turmwacht = { start: start };
})();
