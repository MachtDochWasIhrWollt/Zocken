// Spiele-Ecke – Bingo-Gala: Kugeln ziehen, Zahlen stempeln, BINGO rufen – zehn festliche Säle, Endlos-Daddeln,
// Stempel und Karten zum Sammeln. Töne werden live erzeugt, die Kugel-Ansagen liegen in bingo-stimme.js (Piper-Stimme „Thorsten“).
// Alles bleibt auf dem Gerät (Eintrag „spiele-ecke-bingo“ im Speicher), nichts geht ins Internet.
/* 🎱 Bingo-Gala – Teil 1: Regeln
   Karten (5×5, Zahlen 1–75, Mitte frei), Muster, Ziehung, Mitspieler mit echten Karten, Level-Reise durch 10 Säle,
   Endlos-Runden, Belohnungen, Boutique, Tagesaufgaben und eine Rechen-Probe fürs Gleichgewicht (BingoGala.kern.sim).
   Hier steht nichts vom Bildschirm – nur die Spielregeln. */
(function () {
'use strict';
var BG = window.BingoGala = window.BingoGala || {};

/* ───── Zufall: der Zustand steckt im Objekt (o.rs), so geht eine gespeicherte Runde genau gleich weiter ───── */
function zufall(o) {
  var a = (o.rs = (o.rs + 0x6D2B79F5) | 0);
  var t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function rng(seed) { var o = { rs: seed | 0 }; return function () { return zufall(o); }; }
function mische(a, r) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function wahl(a, r) { return a[Math.floor(r() * a.length)]; }

var BUCH = ['B', 'I', 'N', 'G', 'O'];
function spalte(z) { return Math.floor((z - 1) / 15); }
function kugelName(z) { return BUCH[spalte(z)] + ' ' + z; }

/* Eine Karte: je Spalte 5 Zahlen aus ihrem Bereich, von oben nach unten aufsteigend (leichter zu finden), Mitte frei */
function neueKarte(r) {
  var z = new Array(25);
  for (var c = 0; c < 5; c++) {
    var pool = []; for (var i = 1; i <= 15; i++) pool.push(c * 15 + i);
    mische(pool, r);
    var f = pool.slice(0, 5).sort(function (a, b) { return a - b; });
    for (var row = 0; row < 5; row++) z[row * 5 + c] = f[row];
  }
  z[12] = 0;
  return z;
}
function leer() { var m = []; for (var i = 0; i < 25; i++) m.push(i === 12); return m; }

/* ───── Muster ───── */
var WAAGE = [], SENK = [], DIAG = [[0, 6, 12, 18, 24], [4, 8, 12, 16, 20]], BLOECKE = [];
(function () {
  for (var i = 0; i < 5; i++) { var w = [], s = []; for (var j = 0; j < 5; j++) { w.push(i * 5 + j); s.push(j * 5 + i); } WAAGE.push(w); SENK.push(s); }
  for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) BLOECKE.push([r * 5 + c, r * 5 + c + 1, (r + 1) * 5 + c, (r + 1) * 5 + c + 1]);
})();
var LINIEN = WAAGE.concat(SENK, DIAG);
function bild(s) { var a = []; s.replace(/\s/g, '').split('').forEach(function (ch, i) { if (ch === 'X') a.push(i); }); return a; }
var ALLE = []; for (var ai = 0; ai < 25; ai++) ALLE.push(ai);

/* n = Name, e = kurz erklärt, st = Schwierigkeit 1–5 */
var MUSTER = {
  reihe:     { n: 'Una línea', alt: LINIEN, st: 1, e: 'Una línea completa: horizontal, vertical o diagonal.' },
  block:     { n: 'Bloque de cuatro', alt: BLOECKE, st: 1, e: 'Cuatro casillas en un cuadradito, donde sea.' },
  quer:      { n: 'Línea horizontal', alt: WAAGE, st: 1, e: 'Una línea de izquierda a derecha.' },
  hoch:      { n: 'Línea vertical', alt: SENK, st: 1, e: 'Una línea de arriba abajo.' },
  marke:     { n: 'Sello postal', alt: [[0, 1, 5, 6], [3, 4, 8, 9], [15, 16, 20, 21], [18, 19, 23, 24]], st: 1, e: 'Un cuadradito en una esquina.' },
  schraeg:   { n: 'Línea diagonal', alt: DIAG, st: 2, e: 'Una línea en diagonal por el centro.' },
  zwei:      { n: 'Doble línea', alt: LINIEN, linien: 2, st: 2, e: 'Dos líneas completas en el mismo cartón.' },
  ecken:     { n: 'Cuatro esquinas', alt: [[0, 4, 20, 24]], st: 2, e: 'Las cuatro esquinas del cartón.' },
  kleinx:    { n: 'X pequeña', alt: [bild('..... .X.X. ..X.. .X.X. .....')], st: 2, e: 'Las cuatro casillas en diagonal al centro.' },
  kleinplus: { n: 'Cruz pequeña', alt: [bild('..... ..X.. .XXX. ..X.. .....')], st: 2, e: 'Las cuatro casillas junto al centro.' },
  raute:     { n: 'Rombo', alt: [bild('..X.. .X.X. X...X .X.X. ..X..')], st: 2, e: 'Un rombo alrededor del centro.' },
  fenster:   { n: 'Ventana', alt: [bild('..... .XXX. .XXX. .XXX. .....')], st: 2, e: 'El cuadrado del centro.' },
  herz:      { n: 'Corazón', alt: [bild('.X.X. X.X.X X...X .X.X. ..X..')], st: 3, e: 'Un corazón, marcado con cariño.' },
  kreuz:     { n: 'X grande', alt: [bild('X...X .X.X. ..X.. .X.X. X...X')], st: 3, e: 'Las dos diagonales.' },
  plus:      { n: 'Cruz grande', alt: [bild('..X.. ..X.. XXXXX ..X.. ..X..')], st: 3, e: 'La fila y la columna del centro.' },
  t:         { n: 'Letra T', alt: [bild('XXXXX ..X.. ..X.. ..X.. ..X..')], st: 3, e: 'Toda la fila de arriba y el centro hacia abajo.' },
  l:         { n: 'Letra L', alt: [bild('X.... X.... X.... X.... XXXXX')], st: 3, e: 'Toda la izquierda y toda la fila de abajo.' },
  baum:      { n: 'Arbolito', alt: [bild('..X.. .XXX. XXXXX ..X.. ..X..')], st: 3, e: 'Un pequeño árbol de Navidad.' },
  krone:     { n: 'Corona', alt: [bild('X.X.X XX.XX XXXXX ..... .....')], st: 4, e: 'Una corona con tres puntas.' },
  h:         { n: 'Letra H', alt: [bild('X...X X...X XXXXX X...X X...X')], st: 4, e: 'Izquierda, derecha y la fila del centro.' },
  rahmen:    { n: 'Marco', alt: [bild('XXXXX X...X X...X X...X XXXXX')], st: 4, e: 'Todo el borde del cartón.' },
  voll:      { n: 'Cartón lleno', alt: [ALLE], st: 5, e: 'Todas las casillas: ¡el gran final de gala!' }
};
Object.keys(MUSTER).forEach(function (k) {
  var m = MUSTER[k]; m.id = k;
  /* wie viele Felder man mindestens stempeln muss (Mitte ist frei) */
  m.brauch = Math.min.apply(null, m.alt.map(function (a) { return a.filter(function (i) { return i !== 12; }).length; })) * (m.linien || 1);
});

function alle(m, a) { for (var i = 0; i < a.length; i++) if (!m[a[i]]) return false; return true; }
function fehlt(m, a) { var n = 0; for (var i = 0; i < a.length; i++) if (!m[a[i]]) n++; return n; }
function istFertig(m, mu) {
  if (mu.linien) { var n = 0; for (var i = 0; i < mu.alt.length; i++) if (alle(m, mu.alt[i]) && ++n >= mu.linien) return true; return false; }
  for (var j = 0; j < mu.alt.length; j++) if (alle(m, mu.alt[j])) return true;
  return false;
}
/* wie viele Felder fehlen noch bis zum Bingo (kleinste Zahl) */
function rest(m, mu) {
  var f = mu.alt.map(function (a) { return fehlt(m, a); });
  if (mu.linien) { f.sort(function (x, y) { return x - y; }); var s = 0; for (var i = 0; i < mu.linien; i++) s += f[i]; return s; }
  return Math.min.apply(null, f);
}
/* ein Feld, das dem Bingo am meisten hilft (für Glückskugel und Joker) */
function hilfFeld(m, mu, r) {
  var kand = [], best = 99;
  mu.alt.forEach(function (a) {
    var f = fehlt(m, a);
    if (f > 0 && f < best) { best = f; kand = [a]; } else if (f > 0 && f === best) kand.push(a);
  });
  if (!kand.length) return -1;
  var a = r ? wahl(kand, r) : kand[0];
  var frei = a.filter(function (i) { return !m[i]; });
  return r ? wahl(frei, r) : frei[0];
}
/* die Felder, die als Letztes noch fehlen, wenn nur noch eins fehlt (für das Leuchten „nur noch 1!“) */
function letzteFelder(m, mu) {
  var aus = {};
  if (rest(m, mu) !== 1) return [];
  mu.alt.forEach(function (a) {
    if (fehlt(m, a) !== 1) return;
    if (mu.linien) { /* bei zwei Reihen: nur wenn die andere Reihe schon fertig ist */
      var fertige = mu.alt.filter(function (b) { return b !== a && alle(m, b); }).length;
      if (fertige < mu.linien - 1) return;
    }
    a.forEach(function (i) { if (!m[i]) aus[i] = 1; });
  });
  return Object.keys(aus).map(Number);
}

/* ───── Säle (Welten) ───── */
var SAELE = [
  { id: 'salon', n: 'Gran Salón', sym: '🎩', boss: ['Conde Monóculo', '🧐'],
    dinge: [['🎩', 'Sombrero de copa'], ['🥂', 'Copa de champán'], ['🎻', 'Violín'], ['🌹', 'Rosa'], ['🪭', 'Abanico'], ['🕰️', 'Reloj de chimenea'], ['💍', 'Anillo'], ['🎀', 'Lazo']] },
  { id: 'strand', n: 'Paseo Marítimo', sym: '🌅', boss: ['Don Solazo', '😎'],
    dinge: [['🐚', 'Concha'], ['⛱️', 'Sombrilla'], ['🍦', 'Cucurucho'], ['🪁', 'Cometa'], ['🌊', 'Ola'], ['🏖️', 'Silla de playa'], ['🦩', 'Flamenco'], ['🌺', 'Hibisco']] },
  { id: 'kaffee', n: 'Café Vienés', sym: '☕', boss: ['Don Cortado', '🥸'],
    dinge: [['☕', 'Café con leche'], ['🥐', 'Croissant'], ['🍰', 'Pastel'], ['🫖', 'Tetera'], ['📰', 'Periódico'], ['🎼', 'Partitura'], ['🧁', 'Pastelito'], ['🍫', 'Bombón']] },
  { id: 'kirsch', n: 'Jardín de los Cerezos', sym: '🌸', boss: ['Señorita Flor', '👸'],
    dinge: [['🌸', 'Flor de cerezo'], ['🏮', 'Farolillo'], ['🍵', 'Té verde'], ['🎐', 'Campanilla de viento'], ['🦋', 'Mariposa'], ['🍡', 'Brocheta dulce'], ['🪷', 'Loto'], ['🎏', 'Banderín de carpa']] },
  { id: 'alpen', n: 'Refugio Alpino', sym: '🏔️', boss: ['Pepe de la Montaña', '🤠'],
    dinge: [['🧀', 'Queso alpino'], ['🥨', 'Pretzel'], ['🔔', 'Cencerro'], ['🎿', 'Esquís'], ['🌲', 'Abeto'], ['🫕', 'Fondue'], ['🧣', 'Bufanda'], ['🪵', 'Leña']] },
  { id: 'dampfer', n: 'Transatlántico', sym: '🚢', boss: ['Capitán Percebe', '🧑‍✈️'],
    dinge: [['⚓', 'Ancla'], ['🧭', 'Brújula'], ['🛟', 'Salvavidas'], ['🐬', 'Delfín'], ['🗺️', 'Carta náutica'], ['🔭', 'Catalejo'], ['🦜', 'Loro'], ['🍹', 'Cóctel']] },
  { id: 'nordlicht', n: 'Cabaña Boreal', sym: '🌌', boss: ['Elfa Aurora', '🧝'],
    dinge: [['🦌', 'Reno'], ['❄️', 'Copo de nieve'], ['🧤', 'Manoplas'], ['🔥', 'Fuego de chimenea'], ['🫐', 'Arándanos'], ['🌌', 'Aurora boreal'], ['🛷', 'Trineo'], ['🦉', 'Búho nival']] },
  { id: 'advent', n: 'Mercado Navideño', sym: '🎄', boss: ['Papá Noel', '🎅'],
    dinge: [['🎄', 'Árbol de Navidad'], ['🍪', 'Galletas'], ['🕯️', 'Vela'], ['⭐', 'Estrella'], ['🎁', 'Regalo'], ['🧸', 'Osito'], ['🍷', 'Vino caliente'], ['🔔', 'Cascabel']] },
  { id: 'venedig', n: 'Carnaval de Venecia', sym: '🎭', boss: ['Signora Maskera', '🎭'],
    dinge: [['🎭', 'Máscara'], ['🛶', 'Góndola'], ['🪶', 'Pluma'], ['🍝', 'Pasta'], ['🎻', 'Violonchelo'], ['💎', 'Joya'], ['🏛️', 'Palacio'], ['🕯️', 'Candelabro']] },
  { id: 'sterne', n: 'Gala Estelar', sym: '✨', boss: ['Príncipe Estelar', '🤴'],
    dinge: [['⭐', 'Estrella'], ['🌙', 'Luna'], ['🪐', 'Saturno'], ['☄️', 'Cometa'], ['🔭', 'Telescopio'], ['💫', 'Destello'], ['🌠', 'Estrella fugaz'], ['👑', 'Corona']] }
];
/* ───── Küche: Zutaten-Felder auf den Karten, je Saal drei Gerichte zum Kochen ───── */
var ZUTATEN = {
  ei: ['🥚', 'Huevo'], milch: ['🥛', 'Leche'], butter: ['🧈', 'Mantequilla'], mehl: ['🌾', 'Harina'], honig: ['🍯', 'Miel'],
  schoko: ['🍫', 'Chocolate'], erdbeere: ['🍓', 'Fresas'], zitrone: ['🍋', 'Limón'], apfel: ['🍎', 'Manzanas'],
  kirsche: ['🍒', 'Cerezas'], kaese: ['🧀', 'Queso'], kartoffel: ['🥔', 'Papas'], zwiebel: ['🧅', 'Cebollas'],
  tomate: ['🍅', 'Tomates'], fisch: ['🐟', 'Pescado'], garnele: ['🦐', 'Camarones'], reis: ['🍚', 'Arroz'], gurke: ['🥒', 'Pepino'],
  tee: ['🍵', 'Té verde'], kaffee: ['☕', 'Café'], nuss: ['🥜', 'Nueces'], brot: ['🍞', 'Pan'], beere: ['🫐', 'Arándanos'],
  orange: ['🍊', 'Naranjas'], kokos: ['🥥', 'Coco'], ananas: ['🍍', 'Piña'], kraut: ['🌿', 'Hierbas'],
  knobi: ['🧄', 'Ajo'], paprika: ['🫑', 'Pimiento']
};
/* je Saal: [Name, Bild, [3 Zutaten]] */
var REZEPTE = {
  salon: [['Petit fours', '🧁', ['ei', 'butter', 'erdbeere']], ['Canapés finos', '🥪', ['brot', 'fisch', 'kraut']], ['Bombones de trufa', '🍬', ['schoko', 'milch', 'nuss']]],
  strand: [['Sándwich de pescado', '🥖', ['fisch', 'brot', 'zwiebel']], ['Copa de helado', '🍨', ['milch', 'erdbeere', 'schoko']], ['Cóctel de camarones', '🍤', ['garnele', 'zitrone', 'tomate']]],
  kaffee: [['Strudel de manzana', '🥧', ['apfel', 'mehl', 'butter']], ['Pastel de chocolate', '🎂', ['schoko', 'ei', 'mehl']], ['Medialunas de vainilla', '🥐', ['mehl', 'butter', 'nuss']]],
  kirsch: [['Sushi', '🍣', ['reis', 'fisch', 'gurke']], ['Helado de té verde', '🍧', ['tee', 'milch', 'honig']], ['Mochi de cereza', '🍡', ['reis', 'kirsche', 'honig']]],
  alpen: [['Spätzle con queso', '🍲', ['kaese', 'ei', 'zwiebel']], ['Panqueque del emperador', '🥞', ['ei', 'milch', 'mehl']], ['Fondue de queso', '🫕', ['kaese', 'brot', 'knobi']]],
  dampfer: [['Plato del capitán', '🍽️', ['fisch', 'kartoffel', 'zitrone']], ['Cóctel tropical', '🍹', ['ananas', 'kokos', 'orange']], ['Brocheta de camarones', '🍢', ['garnele', 'paprika', 'knobi']]],
  nordlicht: [['Tarta de arándanos', '🥮', ['beere', 'mehl', 'butter']], ['Salmón al horno', '🥘', ['fisch', 'kartoffel', 'kraut']], ['Chocolate caliente', '🫖', ['schoko', 'milch', 'honig']]],
  advent: [['Pan de jengibre', '🍪', ['honig', 'nuss', 'mehl']], ['Waffles', '🧇', ['ei', 'butter', 'mehl']], ['Manzana asada', '🍏', ['apfel', 'nuss', 'honig']]],
  venedig: [['Pasta al pomodoro', '🍝', ['mehl', 'tomate', 'kraut']], ['Tiramisú', '🍰', ['kaffee', 'ei', 'schoko']], ['Pizza', '🍕', ['mehl', 'tomate', 'kaese']]],
  sterne: [['Flan de caramelo', '🍮', ['ei', 'milch', 'honig']], ['Donas de estrellas', '🍩', ['mehl', 'schoko', 'erdbeere']], ['Ponche de gala', '🥂', ['erdbeere', 'orange', 'zitrone']]]
};
function zutatenVon(nr) {
  var s = SAELE[((nr % SAELE.length) + SAELE.length) % SAELE.length], a = [];
  (REZEPTE[s.id] || []).forEach(function (r) { r[2].forEach(function (z) { if (a.indexOf(z) < 0) a.push(z); }); });
  return a;
}

var LEVEL_JE_SAAL = 10;
function saalVon(n) { return Math.floor((n - 1) / LEVEL_JE_SAAL); }          /* fortlaufend: 0, 1, … (über 10 hinaus = 2. Reise) */
function saalInfo(nr) { var s = SAELE[nr % SAELE.length]; return { nr: nr, s: s, zyklus: Math.floor(nr / SAELE.length) }; }

/* ───── Mitspieler ───── */
var NAMEN = ['Elena', 'Enrique', 'Graciela', 'Nicolás', 'Úrsula', 'Bernardo', 'Olga', 'Jorge', 'Mónica', 'Diego', 'Remedios', 'Ulises', 'Beatriz', 'Manuel',
  'Sabina', 'Rodolfo', 'Inés', 'Gonzalo', 'Carmen', 'Horacio', 'Pilar', 'Benito', 'Dolores', 'Federico', 'Juana', 'Valentín', 'Elvira', 'Carlos', 'Carlota', 'Pablo',
  'Margarita', 'Emilio', 'Frida', 'Octavio', 'Rosita', 'Guillermo', 'Anita', 'Hugo', 'Marisa', 'Teo', 'Lucía', 'Bruno', 'Mía', 'Leo'];
var GESICHTER = ['👵', '👴', '🧓', '👩', '👨', '👩‍🦳', '👨‍🦳', '👩‍🦰', '👨‍🦰', '🧔', '👱‍♀️', '👱‍♂️', '👩‍🦱', '👨‍🦱'];

/* Wie wahrscheinlich holt man mindestens einen Platz? (alle Karten gleich gut, man ist gleich schnell)
   1 − (alle freien Plätze gehen an Mitspieler) */
function chance(C, M, S) { if (M < S) return 1; var p = 1; for (var i = 0; i < S; i++) p *= (M - i) / (M + C - i); return 1 - p; }

/* ───── Schwierigkeiten ───── */
/* ziel = so oft holt man (bei flottem Stempeln, ~2 s bis BINGO) mindestens einen Platz – danach richtet sich die Zahl der Mitspieler */
var TYPEN = {
  leicht:   { n: 'Tranquilo', sym: '🌿', ziel: 0.93, plaetze: 3, takt: 4.6, gold: 8, ruf: [1.2, 3.4] },
  normal:   { n: 'Normal', sym: '⭐', ziel: 0.78, plaetze: 4, takt: 3.7, gold: 0, ruf: [1.0, 3.0] },
  knifflig: { n: 'Difícil', sym: '🔥', ziel: 0.6, plaetze: 2, takt: 3.5, gold: 0, ruf: [0.9, 2.6] },
  gala:     { n: 'Duelo de gala', sym: '👑', ziel: 0.55, plaetze: 1, takt: 3.8, gold: 0, ruf: [0.8, 2.0] }
};
var POOL = {
  leicht: ['reihe', 'block', 'marke', 'quer', 'hoch', 'reihe', 'block'],
  normal: ['reihe', 'zwei', 'ecken', 'schraeg', 'kleinx', 'kleinplus', 'raute', 'fenster', 'zwei'],
  knifflig: ['herz', 'kreuz', 'plus', 't', 'l', 'baum', 'krone', 'h', 'rahmen'],
  gala: ['herz', 'krone', 'baum', 'kreuz', 'rahmen', 'h', 'voll']
};
var RHYTHMUS = ['normal', 'leicht', 'normal', 'knifflig', 'leicht', 'normal', 'knifflig', 'leicht', 'normal', 'gala'];
var THEMA = [null, 'geschenke', 'markt', 'muenzen', null, 'schatz', 'markt', 'geschenke', 'schatz', null];
var THEMEN = {
  geschenke: { n: 'Ronda de regalos', sym: '🎁', e: 'Muchas casillas de regalo: ¡recuerdos nuevos para el álbum!' },
  muenzen: { n: 'Lluvia de monedas', sym: '🪙', e: 'Muchas casillas de monedas en tus cartones.' },
  schatz: { n: 'Búsqueda del tesoro', sym: '🗝️', e: 'Marca 3 llaves y se abrirá el cofre del tesoro.' },
  markt: { n: 'Día de mercado', sym: '🧺', e: 'Muchos ingredientes en tus cartones: ¡para el recetario!' }
};
/* Die ersten Level stellen die Muster nacheinander vor */
var ERSTE = { 1: 'reihe', 2: 'block', 3: 'quer', 4: 'ecken', 5: 'marke', 6: 'zwei', 7: 'kleinx', 8: 'hoch', 9: 'raute', 10: 'herz' };

function musterRoh(n, typ) { var r = rng(n * 7919 + 101); r(); return wahl(POOL[typ], r); }
function typVon(n) {
  if (n <= 2) return 'leicht';
  var t = RHYTHMUS[(n - 1) % LEVEL_JE_SAAL];
  if (t === 'knifflig' && n <= LEVEL_JE_SAAL) t = 'normal';   /* im ersten Saal noch nichts Kniffliges */
  return t;
}

/* Ausbauten des Spielers fließen in jede Runde ein (aus = {joker, start, muenz, bonus, glueck, geschenk}) */
function bauCfg(o, aus) {
  aus = aus || {};
  var T = TYPEN[o.typ], mu = MUSTER[o.muster], C = o.karten;
  /* langsame Muster (viele Felder oder nur 1–2 Möglichkeiten): zwei Kugeln auf einmal, damit die Runde nicht zäh wird */
  var proZug = mu.brauch >= 8 || (mu.alt.length <= 2 && mu.brauch >= 4) ? 2 : 1;
  var takt = T.takt * (proZug === 2 ? 1.25 : 1);
  if (o.blitz) takt *= 0.8;
  var cfg = {
    art: o.art, n: o.n, saal: o.saal, typ: o.typ, muster: o.muster, karten: C, gegner: 0, plaetze: T.plaetze,
    ziel: Math.max(0.35, T.ziel - (o.zyklus || 0) * 0.04),
    takt: Math.round(takt * 100) / 100, proZug: proZug, blitz: !!o.blitz,
    gold: T.gold, glueck: Math.min(0.12, (aus.glueck || 0) * 0.012),
    ruf: T.ruf.slice(), thema: o.thema || null,
    boss: o.typ === 'gala' ? SAELE[o.saal % SAELE.length].boss.slice() : null,
    jokerMax: JOKER_MAX - Math.min(8, aus.joker || 0),
    jokerStart: Math.min(0.8, (aus.start || 0) * 0.08),
    geschenkP: Math.min(0.85, 0.28 + (aus.geschenk || 0) * 0.05),
    zutaten: zutatenVon(o.saal || 0)
  };
  return cfg;
}
var JOKER_MAX = 18;

/* Zahl der Mitspieler-Karten per Rechen-Probe so wählen, dass „ziel“ stimmt (ohne Ausbauten gerechnet –
   die Ausbauten machen es dann spürbar leichter). Ergebnis wird gemerkt. */
var KAL = {};
function mitGegnern(cfg) {
  if (cfg.gegner) return cfg;
  var key = [cfg.muster, cfg.karten, cfg.typ, cfg.proZug, cfg.gold, cfg.plaetze, cfg.thema || '', Math.round(cfg.ziel * 100)].join('|');
  if (!KAL[key]) {
    var lo = Math.max(1, cfg.plaetze - 1), hi = 80;   /* 80: auch mit 4 eigenen Karten bleibt es spannend */
    var quote = function (M) {
      var c = {}; for (var k in cfg) c[k] = cfg[k];
      c.gegner = M; c.glueck = 0; c.jokerMax = JOKER_MAX; c.jokerStart = 0; c.geschenkP = 0.28;
      return simQuote(c, 140, 2.0);
    };
    if (quote(hi) >= cfg.ziel) lo = hi;
    else while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (quote(mid) >= cfg.ziel) lo = mid; else hi = mid; }
    KAL[key] = lo;
  }
  cfg.gegner = KAL[key];
  return cfg;
}

/* karten = selbst gewählte Kartenzahl (1–4); ohne Wahl gilt die Empfehlung des Levels */
function level(n, aus, karten) {
  var saal = saalVon(n), pos = (n - 1) % LEVEL_JE_SAAL, typ = typVon(n), r = rng(n * 104729 + 7);
  var zyklus = Math.floor(saal / SAELE.length);
  var mu = ERSTE[n];
  if (!mu) {
    mu = musterRoh(n, typ);
    if (mu === musterRoh(n - 1, typVon(n - 1))) { var p = POOL[typ]; mu = p[(p.indexOf(mu) + 1) % p.length]; }
    if (mu === 'voll' && saal < 2) mu = 'rahmen';
  }
  var C;
  if (n <= 2) C = 1;
  else if (typ === 'leicht') C = n < 12 ? 2 : (r() < 0.5 ? 2 : 3);
  else if (typ === 'normal') C = n < 15 ? 2 : (r() < 0.35 ? 3 : 2);
  else if (typ === 'knifflig') C = n < 25 ? 3 : (r() < 0.5 ? 4 : 3);
  else C = n < 30 ? 2 : 3;
  var thema = n <= 3 ? null : THEMA[pos];
  var blitz = typ === 'knifflig' && n > 20 && r() < 0.35;
  var empf = C;
  if (karten >= 1 && karten <= 4) C = Math.round(karten);
  var cfg = bauCfg({ art: 'level', n: n, saal: saal, typ: typ, muster: mu, karten: C, thema: thema, blitz: blitz, zyklus: zyklus }, aus);
  cfg.empfohlen = empf;
  return cfg;
}

/* Endlos: jede Runde neu ausgewürfelt. art = 'bunt' | 'leicht' | 'knifflig' */
function endlos(art, karten, runde, saal, aus, seed) {
  var r = rng((seed || 1) * 31 + runde * 977);
  var typ = art;
  if (art === 'bunt') { var x = r(); typ = x < 0.42 ? 'leicht' : x < 0.82 ? 'normal' : 'knifflig'; }
  var mu = wahl(POOL[typ], r);
  var th = r(); var thema = th < 0.14 ? 'geschenke' : th < 0.26 ? 'muenzen' : th < 0.37 ? 'schatz' : th < 0.5 ? 'markt' : null;
  return bauCfg({ art: 'endlos', n: runde, saal: saal, typ: typ, muster: mu, karten: Math.max(1, Math.min(4, karten || 2)), thema: thema,
    blitz: typ === 'knifflig' && r() < 0.3, zyklus: 0 }, aus);
}

/* ───── Eine Runde ───── */
function sonderfelder(cfg, C, r, zu) {
  var sf = {}, frei = mische(ALLE.filter(function (i) { return i !== 12; }), r), p = 0;
  function setz(art, n) { for (var i = 0; i < n && p < frei.length; i++) sf[frei[p++]] = art; }
  var th = cfg.thema;
  setz('schluessel', th === 'schatz' ? (C === 1 ? 3 : 2) : 0);
  setz('geschenk', th === 'geschenke' ? 2 + (r() < 0.5 ? 1 : 0) : (r() < cfg.geschenkP ? 1 : 0));
  setz('muenze', th === 'muenzen' ? 6 : 2);
  setz('joker', C === 1 ? 2 : 1);
  /* Zutaten: welche, bestimmt die Wunschliste (fehlende Zutaten stehen dort öfter) */
  var zl = cfg.zutaten || [];
  if (zl.length && zu) {
    var nz = th === 'markt' ? 3 : (C === 1 ? 2 : 1);
    for (var q = 0; q < nz && p < frei.length; q++) { var f = frei[p++]; sf[f] = 'zutat'; zu[f] = wahl(zl, r); }
  }
  return sf;
}

function neueRunde(cfg, seed) {
  mitGegnern(cfg);
  var R = {
    v: 1, cfg: cfg, rs: seed | 0, z: 0, naechste: 1.6, schluss: 0,
    kugeln: null, gez: [], folge: [], gold: [], karten: [], gegner: [], rufe: [], belegt: [],
    ende: false, grund: '', joker: 0, jokerZahl: 0, x2: false,
    stat: { stempel: 0, muenzen: 0, muenzFelder: 0, geschenke: 0, schluessel: 0, joker: 0, glueck: 0, regen: 0, zutaten: [], kraefte: [] }
  };
  var r = function () { return zufall(R); };
  var k = []; for (var i = 1; i <= 75; i++) { k.push(i); R.gez.push(0); } R.gez.push(0);
  R.kugeln = mische(k, r);
  for (var c = 0; c < cfg.karten; c++) { var zu = {}; R.karten.push({ z: neueKarte(r), m: leer(), sf: sonderfelder(cfg, cfg.karten, r, zu), zu: zu, platz: 0 }); }
  /* Mitspieler: die Mitspieler-Karten werden auf Leute mit 1–2 Karten verteilt */
  var namen = mische(NAMEN.slice(), r), gs = GESICHTER, M = cfg.gegner, ni = 0;
  if (cfg.boss) {
    var b = { name: cfg.boss[0], emo: cfg.boss[1], boss: true, k: [] };
    for (var j = 0; j < M; j++) b.k.push({ z: neueKarte(r), m: leer(), fertig: 0 });
    R.gegner.push(b);
  } else {
    while (M > 0) {
      var n = Math.min(M, r() < 0.45 ? 2 : 1); M -= n;
      var g = { name: namen[ni % namen.length], emo: wahl(gs, r), k: [] }; ni++;
      for (var q = 0; q < n; q++) g.k.push({ z: neueKarte(r), m: leer(), fertig: 0 });
      R.gegner.push(g);
    }
  }
  R.joker = Math.round(cfg.jokerMax * cfg.jokerStart);
  return R;
}

function laden(R, n, ev) {
  R.joker += n;
  while (R.joker >= R.cfg.jokerMax) {
    R.joker -= R.cfg.jokerMax;
    if (R.jokerZahl < 3) { R.jokerZahl++; ev.push({ t: 'jokerBereit' }); } else R.joker = R.cfg.jokerMax - 1;
  }
}

function sonderfeld(R, k, i, art, ev) {
  if (art === 'muenze') { R.stat.muenzFelder++; ev.push({ t: 'muenze', k: k, i: i }); }
  else if (art === 'joker') { laden(R, 4, ev); ev.push({ t: 'blitz', k: k, i: i }); }
  else if (art === 'geschenk') { R.stat.geschenke++; ev.push({ t: 'geschenk', k: k, i: i }); }
  else if (art === 'schluessel') { R.stat.schluessel++; ev.push({ t: 'schluessel', k: k, i: i, n: R.stat.schluessel }); }
  else if (art === 'zutat') {
    var id = (R.karten[k].zu || {})[i]; if (!id) return;
    (R.stat.zutaten || (R.stat.zutaten = [])).push(id);
    ev.push({ t: 'zutat', k: k, i: i, id: id });
  }
}

/* Spieler stempelt ein Feld. frei = geschenkt (Glückskugel, Joker) – dann muss die Zahl nicht gezogen sein */
function markiere(R, k, i, ev, frei) {
  var K = R.karten[k]; if (!K || R.ende || K.m[i] || i === 12) return false;
  if (!frei && !R.gez[K.z[i]]) return false;
  K.m[i] = true; R.stat.stempel++;
  ev.push({ t: 'stempel', k: k, i: i, frei: !!frei });
  laden(R, 1, ev);
  var s = K.sf[i]; if (s) sonderfeld(R, k, i, s, ev);
  if (!K.platz && istFertig(K.m, MUSTER[R.cfg.muster])) ev.push({ t: 'bingoBereit', k: k });
  return true;
}
function bingoKarten(R) {
  var mu = MUSTER[R.cfg.muster], a = [];
  R.karten.forEach(function (K, k) { if (!K.platz && istFertig(K.m, mu)) a.push(k); });
  return a;
}
/* noch nicht gestempelte, aber schon gezogene Zahlen */
function offen(R) {
  var a = [];
  R.karten.forEach(function (K, k) { if (K.platz) return; K.z.forEach(function (z, i) { if (i !== 12 && !K.m[i] && R.gez[z]) a.push([k, i]); }); });
  return a;
}

function ende(R, grund, ev) { if (R.ende) return; R.ende = true; R.grund = grund; ev.push({ t: 'ende', grund: grund }); }
function spielerFertig(R) { return R.karten.every(function (K) { return K.platz > 0; }); }

function bingoRufen(R, ev) {
  if (R.ende) return 0;
  var ks = bingoKarten(R), n = 0;
  ks.forEach(function (k) {
    if (R.belegt.length < R.cfg.plaetze) {
      var K = R.karten[k]; K.platz = R.belegt.length + 1; n++;
      R.belegt.push({ wer: 'du', k: k, kugel: R.folge.length });
      ev.push({ t: 'bingo', k: k, platz: K.platz });
    }
  });
  if (!ks.length) ev.push({ t: 'keinBingo' });
  if (R.belegt.length >= R.cfg.plaetze) ende(R, 'voll', ev);
  else if (spielerFertig(R)) ende(R, 'alle', ev);
  return n;
}

/* ───── Joker = Überraschungs-Kraft: die Leiste lädt sich beim Stempeln, voll → eine von sieben Kräften ───── */
var KRAEFTE = {
  stempel:    { n: 'Marca de la suerte', sym: '🍀', e: '¡Una casilla que encaja en cada cartón!', w: 30 },
  doppel:     { n: 'Marca doble', sym: '✌️', e: '¡Dos casillas que encajan en cada cartón!', w: 18 },
  muenzen:    { n: 'Lluvia de monedas', sym: '🪙', e: '¡Un montón de monedas para ti!', w: 13 },
  zutat:      { n: 'Cesta de ingredientes', sym: '🧺', e: '¡Un ingrediente para tu recetario!', w: 12 },
  doppelt:    { n: 'Premio doble', sym: '💰', e: '¡Esta vez tus bingos valen el doble!', w: 9 },
  schluessel: { n: 'Llave dorada', sym: '🗝️', e: '¡Una llave para el cofre del tesoro!', w: 9 },
  sofort:     { n: 'Bingo instantáneo', sym: '🎯', e: '¡Un cartón se completa de golpe!', w: 5 }
};
var KRAFT_REIHE = ['stempel', 'doppel', 'muenzen', 'zutat', 'doppelt', 'schluessel', 'sofort'];
function offeneKarten(R) { var mu = MUSTER[R.cfg.muster]; return R.karten.filter(function (K) { return !K.platz && !istFertig(K.m, mu); }).length; }
/* welche Kraft kommt? (aus dem Rundenzufall – eine gespeicherte Runde geht gleich weiter) */
function jokerWahl(R) {
  var c = R.cfg, a = [], sum = 0, offenN = offeneKarten(R);
  KRAFT_REIHE.forEach(function (id) {
    var w = KRAEFTE[id].w;
    if (id === 'sofort' && (c.boss || !offenN)) w = 0;
    if ((id === 'stempel' || id === 'doppel') && !offenN) w = 0;
    if (id === 'doppelt' && R.x2) w = 0;
    if (id === 'zutat' && !(c.zutaten && c.zutaten.length)) w = 0;
    if (id === 'schluessel' && (R.stat.schluessel >= 3 || c.thema !== 'schatz')) w = 0;
    if (w) { a.push([id, w]); sum += w; }
  });
  var x = zufall(R) * sum;
  for (var i = 0; i < a.length; i++) { x -= a[i][1]; if (x < 0) return a[i][0]; }
  return 'muenzen';
}
function jokerNutzen(R, ev, art) {
  if (R.ende || R.jokerZahl < 1) return false;
  R.jokerZahl--; R.stat.joker++;
  var mu = MUSTER[R.cfg.muster], r = function () { return zufall(R); }, n = 0;
  art = KRAEFTE[art] ? art : jokerWahl(R);
  if ((art === 'stempel' || art === 'doppel' || art === 'sofort') && !offeneKarten(R)) art = 'muenzen';
  (R.stat.kraefte || (R.stat.kraefte = [])).push(art);
  ev.push({ t: 'joker', art: art });
  if (art === 'stempel' || art === 'doppel') {
    for (var d = 0; d < (art === 'doppel' ? 2 : 1); d++) R.karten.forEach(function (K, k) {
      if (K.platz) return;
      var i = hilfFeld(K.m, mu, r);
      if (i >= 0) { markiere(R, k, i, ev, true); n++; }
    });
  } else if (art === 'sofort') {
    /* die Karte, der am wenigsten fehlt, wird fertig gestempelt – BINGO rufen muss man selbst */
    var best = -1, bestR = 99;
    R.karten.forEach(function (K, k) { if (K.platz || istFertig(K.m, mu)) return; var x = rest(K.m, mu); if (x < bestR) { bestR = x; best = k; } });
    if (best >= 0) { var Kb = R.karten[best], sich = 0; while (!istFertig(Kb.m, mu) && sich++ < 25) { var fi = hilfFeld(Kb.m, mu, null); if (fi < 0) break; markiere(R, best, fi, ev, true); n++; } }
  } else if (art === 'muenzen') {
    R.stat.regen = (R.stat.regen || 0) + 3 + R.karten.length; n++;
    ev.push({ t: 'muenze', k: -1, i: -1, regen: true });
  } else if (art === 'zutat') {
    var id = wahl(R.cfg.zutaten, r);
    (R.stat.zutaten || (R.stat.zutaten = [])).push(id); n++;
    ev.push({ t: 'zutat', k: -1, i: -1, id: id });
  } else if (art === 'doppelt') { R.x2 = true; n++; ev.push({ t: 'x2' }); }
  else if (art === 'schluessel') { R.stat.schluessel++; n++; ev.push({ t: 'schluessel', k: -1, i: -1, n: R.stat.schluessel }); }
  /* hat keine Karte etwas davon (alle schon fertig): ein paar Münzen als Trost */
  if (!n) { R.stat.muenzFelder += 2; ev.push({ t: 'muenze', k: -1, i: -1 }); }
  return true;
}

function gegnerPruefen(R, z) {
  var mu = MUSTER[R.cfg.muster], r = function () { return zufall(R); };
  R.gegner.forEach(function (g, gi) {
    g.k.forEach(function (K, ki) {
      if (K.fertig) return;
      var i = K.z.indexOf(z); if (i < 0) return;
      K.m[i] = true;
      if (istFertig(K.m, mu)) {
        K.fertig = R.folge.length;
        var d = R.cfg.ruf[0] + r() * (R.cfg.ruf[1] - R.cfg.ruf[0]);
        R.rufe.push({ g: gi, k: ki, t: R.z + d });
      }
    });
  });
}

function ziehe(R, ev) {
  var mu = MUSTER[R.cfg.muster], r = function () { return zufall(R); };
  for (var p = 0; p < R.cfg.proZug && R.folge.length < 75; p++) {
    var z = R.kugeln[R.folge.length];
    R.folge.push(z); R.gez[z] = 1;
    var gold = (R.cfg.gold && R.folge.length % R.cfg.gold === 0) || (R.cfg.glueck && r() < R.cfg.glueck);
    if (gold) R.gold.push(z);
    ev.push({ t: 'kugel', z: z, gold: !!gold, nr: R.folge.length, zweite: p > 0 });
    gegnerPruefen(R, z);
    if (gold) {
      R.stat.glueck++;
      R.karten.forEach(function (K, k) {
        if (K.platz) return;
        var i = hilfFeld(K.m, mu, r);
        if (i >= 0) { ev.push({ t: 'glueck', k: k, i: i }); markiere(R, k, i, ev, true); }
      });
    }
  }
  if (R.folge.length >= 75) R.schluss = R.z + Math.max(7, R.cfg.takt * 2);
}

function gegnerRuft(R, c, ev) {
  if (R.ende) return;
  var g = R.gegner[c.g];
  if (R.belegt.length < R.cfg.plaetze) {
    R.belegt.push({ wer: c.g, k: c.k, name: g.name, emo: g.emo, boss: !!g.boss, kugel: R.folge.length });
    ev.push({ t: 'gegner', g: c.g, name: g.name, emo: g.emo, boss: !!g.boss, platz: R.belegt.length, frei: R.cfg.plaetze - R.belegt.length });
  }
  if (R.belegt.length >= R.cfg.plaetze) ende(R, 'voll', ev);
}

/* Zeit vergeht: fällige Rufe der Mitspieler, nächste Kugel, Schluss */
function tick(R, dt, ev) {
  if (R.ende) return;
  R.z += dt;
  for (var i = 0; i < R.rufe.length; i++) {
    var c = R.rufe[i];
    if (c.t <= R.z) { R.rufe.splice(i--, 1); gegnerRuft(R, c, ev); if (R.ende) return; }
  }
  if (R.folge.length < 75) {
    if (R.z >= R.naechste) { ziehe(R, ev); R.naechste = R.z + R.cfg.takt; }
  } else if (!R.rufe.length && R.z >= R.schluss && !bingoKarten(R).length) ende(R, 'leer', ev);
}

/* ───── Belohnung ───── */
function faktor(n) { return 1 + 0.12 * Math.floor((Math.max(1, n) - 1) / 5); }
var PLATZ_MUENZEN = [150, 100, 75, 60, 50, 40];
function abrechnung(R, fk, aus) {
  aus = aus || {};
  var bonus = 1 + 0.08 * (aus.bonus || 0), mw = 1 + 0.1 * (aus.muenz || 0);
  var plaetze = R.karten.filter(function (K) { return K.platz; }).map(function (K) { return K.platz; }).sort(function (a, b) { return a - b; });
  var bingoM = 0;
  plaetze.forEach(function (p) { bingoM += Math.round(PLATZ_MUENZEN[Math.min(p - 1, 5)] * fk * bonus); });
  if (R.cfg.typ === 'gala' && plaetze.length) bingoM += Math.round(300 * fk * bonus);
  if (R.cfg.typ === 'knifflig' && plaetze.length) bingoM += Math.round(40 * fk * bonus);
  var x2 = !!R.x2 && bingoM > 0; if (x2) bingoM *= 2;
  var feldM = Math.round(R.stat.muenzFelder * 12 * fk * mw);
  var regenM = Math.round((R.stat.regen || 0) * 12 * fk * mw);
  var teil = Math.round(15 * fk);
  var truhe = R.stat.schluessel >= 3;
  var truheM = truhe ? Math.round(160 * fk) : 0;
  var best = plaetze.length ? plaetze[0] : 0;
  var sterne = !best ? 0 : best === 1 ? 3 : best === 2 ? 2 : 1;
  return { plaetze: plaetze, bingoM: bingoM, x2: x2, feldM: feldM, regenM: regenM, teil: teil, truhe: truhe, truheM: truheM, sterne: sterne,
    zutaten: (R.stat.zutaten || []).slice(), gesamt: bingoM + feldM + regenM + teil + truheM };
}

/* ───── Boutique ───── */
var STEMPEL = [
  { id: 'rubin', n: 'Rubí', f: 'kreis', c: ['#ffb3c6', '#e8264f', '#7c0a26'], p: 0, ab: 0 },
  { id: 'saphir', n: 'Zafiro', f: 'kreis', c: ['#bfe0ff', '#2f6ee8', '#0c2a74'], p: 500, ab: 0 },
  { id: 'herz', n: 'Corazoncito', f: 'herz', c: ['#ffc2d6', '#ff3f7f', '#9e0f42'], p: 900, ab: 0 },
  { id: 'smaragd', n: 'Esmeralda', f: 'raute', c: ['#b9f7d2', '#1db86c', '#0a5630'], p: 1400, ab: 1 },
  { id: 'stern', n: 'Estrella de oro', f: 'stern', c: ['#fff6c2', '#f5b51c', '#8f5a05'], p: 2000, ab: 1 },
  { id: 'klee', n: 'Trébol', f: 'klee', c: ['#d4f9ad', '#43b02f', '#1c5e12'], p: 2800, ab: 2 },
  { id: 'bluete', n: 'Flor', f: 'bluete', c: ['#ffd6f2', '#e45cbc', '#831667'], p: 3800, ab: 3 },
  { id: 'perle', n: 'Perla', f: 'kreis', c: ['#ffffff', '#ebe4f4', '#9d90b8'], p: 5000, ab: 3 },
  { id: 'krone', n: 'Coronita', f: 'krone', c: ['#fff1a6', '#efad1d', '#865300'], p: 6500, ab: 4 },
  { id: 'mond', n: 'Media luna', f: 'mond', c: ['#fff8d8', '#f2d35c', '#8c6a10'], p: 8500, ab: 5 },
  { id: 'flocke', n: 'Cristal de hielo', f: 'flocke', c: ['#e8fbff', '#62c6f0', '#155b86'], p: 11000, ab: 6 },
  { id: 'amethyst', n: 'Amatista', f: 'raute', c: ['#ead6ff', '#9b4fe8', '#4b1585'], p: 14000, ab: 7 },
  { id: 'regenbogen', n: 'Arcoíris', f: 'kreis', c: ['#fff', 'regenbogen', '#5a2a80'], p: 18000, ab: 8 },
  { id: 'brillant', n: 'Brillante', f: 'brillant', c: ['#ffffff', '#bfe8ff', '#4a7aa8'], p: 24000, ab: 9 }
];
var KARTEN = [
  { id: 'elfenbein', n: 'Marfil', p: 0, ab: 0, feld: ['#fffaf0', '#f1e3c6'], rand: ['#ffe9a8', '#c18f2c', '#6e4a0c'], zahl: '#2a1838', kopf: '#3a1630' },
  { id: 'perlmutt', n: 'Nácar', p: 700, ab: 0, feld: ['#ffffff', '#e4ebf7'], rand: ['#f2f6ff', '#9eacd6', '#4b5784'], zahl: '#26305a', kopf: '#2b3566' },
  { id: 'rose', n: 'Oro rosa', p: 1300, ab: 1, feld: ['#fff5f3', '#f6dcd6'], rand: ['#ffd9cc', '#d88f7a', '#7a3d2e'], zahl: '#5a2230', kopf: '#6a2a38' },
  { id: 'smaragd', n: 'Esmeralda', p: 2100, ab: 2, feld: ['#f4fff8', '#d4efdf'], rand: ['#c9f5d9', '#2f9e63', '#0f4a2c'], zahl: '#0f3d25', kopf: '#0f4a2c' },
  { id: 'nacht', n: 'Medianoche', p: 3200, ab: 3, feld: ['#2b2f5c', '#15183a'], rand: ['#ffe7a0', '#d0a040', '#6a4a10'], zahl: '#ffe39a', kopf: '#0c0f2a', dunkel: true },
  { id: 'marmor', n: 'Mármol', p: 4600, ab: 4, feld: ['#ffffff', '#e6e3e0'], rand: ['#f4f1ec', '#a8a29a', '#4e4943'], zahl: '#2e2a26', kopf: '#3e3a36', marmor: true },
  { id: 'kirschholz', n: 'Madera de cerezo', p: 6400, ab: 5, feld: ['#fff3e4', '#f0d6b4'], rand: ['#d68a5c', '#8a3f1e', '#3e1606'], zahl: '#4a1e08', kopf: '#4a1e08' },
  { id: 'lavendel', n: 'Lavanda', p: 8600, ab: 6, feld: ['#fbf7ff', '#e7dcf6'], rand: ['#e8d6ff', '#9a74d0', '#45277a'], zahl: '#3a1f66', kopf: '#3a1f66' },
  { id: 'eis', n: 'Cristal de hielo', p: 11500, ab: 7, feld: ['#f6fdff', '#d8eef8'], rand: ['#e6fbff', '#6ab8dc', '#1e5a7c'], zahl: '#123e58', kopf: '#123e58' },
  { id: 'gold', n: 'Oro puro', p: 16000, ab: 9, feld: ['#fff6d6', '#f3d68a'], rand: ['#fff3b8', '#e0a91e', '#7a5100'], zahl: '#4a2e00', kopf: '#5a3800' }
];
var AUSBAU = [
  { id: 'joker', n: 'Comodín más rápido', sym: '🍀', max: 8, p: 300, f: 1.62, e: function (s) { return 'Comodín tras ' + (18 - s) + ' marcas'; } },
  { id: 'bonus', n: 'Premio por Bingo', sym: '🏆', max: 30, p: 260, f: 1.32, e: function (s) { return '+' + (s * 8) + ' % monedas por Bingo'; } },
  { id: 'muenz', n: 'Casillas de monedas valiosas', sym: '🪙', max: 30, p: 180, f: 1.32, e: function (s) { return '+' + (s * 10) + ' % por casilla de monedas'; } },
  { id: 'geschenk', n: 'Más regalos', sym: '🎁', max: 10, p: 420, f: 1.55, e: function (s) { return Math.round(Math.min(0.85, 0.28 + s * 0.05) * 100) + ' % de probabilidad por cartón'; } },
  { id: 'start', n: 'Comodín adelantado', sym: '🚀', max: 10, p: 520, f: 1.55, e: function (s) { return s ? 'Empiezas con ' + (s * 8) + ' % de comodín' : 'Empiezas con el comodín vacío'; } },
  { id: 'glueck', n: 'Bolas doradas', sym: '🌟', max: 10, p: 900, f: 1.6, e: function (s) { return s ? 'Cada bola: ' + (s * 1.2).toFixed(1).replace('.', ',') + ' % de ser dorada' : 'Aún sin bolas doradas extra'; } }
];
/* wie weit man ausbauen darf, hängt vom Fortschritt ab (je Saal mehr Stufen) */
function ausbauGrenze(a, saalFrei) { return Math.min(a.max, 3 + saalFrei * 3); }
function ausbauPreis(a, stufe, fk) { return Math.round(a.p * Math.pow(a.f, stufe) * (fk || 1) / 10) * 10; }

/* Ränge nach Zahl aller Bingos */
var RAENGE = [[0, 'Principiante'], [3, 'Buena estrella'], [10, 'Fan del Bingo'], [25, 'Cara conocida'], [50, 'As del Bingo'], [100, 'Alma del salón'],
  [200, 'Estrella del Bingo'], [400, 'Estrella de gala'], [700, 'Leyenda del Bingo'], [1000, 'Majestad del Bingo']];
function rang(b) { var a = RAENGE[0], nx = null; for (var i = 0; i < RAENGE.length; i++) { if (b >= RAENGE[i][0]) a = RAENGE[i]; else { nx = RAENGE[i]; break; } } return { n: a[1], naechster: nx }; }

/* ───── Tagesaufgaben ───── */
var AUFGABEN = [
  { id: 'bingos', t: function (n) { return 'Canta ' + n + '× BINGO'; }, n: [2, 3, 4], sym: '🎉' },
  { id: 'stempel', t: function (n) { return 'Marca ' + n + ' casillas'; }, n: [40, 60, 80], sym: '🖋️' },
  { id: 'runden', t: function (n) { return 'Juega ' + n + ' rondas'; }, n: [3, 4, 5], sym: '🎱' },
  { id: 'geschenke', t: function (n) { return 'Encuentra ' + n + (n === 1 ? ' regalo' : ' regalos'); }, n: [1, 2, 3], sym: '🎁' },
  { id: 'erster', t: function (n) { return 'Gana el 1.er puesto: ' + n + '×'; }, n: [1, 2], sym: '🥇' },
  { id: 'joker', t: function (n) { return 'Usa ' + n + ' comodines'; }, n: [2, 3, 4], sym: '🍀' },
  { id: 'muenzfelder', t: function (n) { return 'Marca ' + n + ' casillas de monedas'; }, n: [5, 8, 10], sym: '🪙' },
  { id: 'zutaten', t: function (n) { return 'Reúne ' + n + ' ingredientes'; }, n: [3, 4, 5], sym: '🧺' },
  { id: 'kochen', t: function (n) { return n === 1 ? 'Cocina un plato' : 'Cocina ' + n + ' platos'; }, n: [1, 1, 2], sym: '🍳' }
];
function tagAufgaben(datum) {
  var s = 0; for (var i = 0; i < datum.length; i++) s = (s * 31 + datum.charCodeAt(i)) | 0;
  var r = rng(s), p = mische(AUFGABEN.slice(), r).slice(0, 3);
  return p.map(function (a) { return { id: a.id, ziel: wahl(a.n, r), ist: 0, ab: false }; });
}
function aufgabeText(a) { var d = AUFGABEN.filter(function (x) { return x.id === a.id; })[0]; return d ? { t: d.t(a.ziel), sym: d.sym } : { t: '?', sym: '❔' }; }
var GESCHENK_TAG = [100, 150, 200, 260, 330, 420, 600];

/* ───── Glücksrad: einmal am Tag gratis, dazu ein Dreh für je RAD_BINGOS Bingos ───── */
var RAD = [
  { id: 'm', sym: '🪙', wert: 100, w: 22, f: ['#ff5a7a', '#b0123a'] },
  { id: 'zutat', sym: '🧺', wert: 1, w: 16, f: ['#58c86a', '#1d7a2c'] },
  { id: 'm', sym: '🪙', wert: 250, w: 16, f: ['#5aa8ff', '#1a4cb0'] },
  { id: 'joker', sym: '🍀', wert: 1, w: 12, f: ['#ffcf4d', '#c27c0e'] },
  { id: 'm', sym: '🪙', wert: 150, w: 18, f: ['#c07aff', '#5a1aa8'] },
  { id: 'andenken', sym: '🎁', wert: 1, w: 9, f: ['#ff9a4a', '#b8480e'] },
  { id: 'm', sym: '🪙', wert: 500, w: 9, f: ['#3fd0c0', '#0e7a72'] },
  { id: 'jackpot', sym: '💎', wert: 2000, w: 4, f: ['#fff1b8', '#d89a14'] }
];
var RAD_BINGOS = 4;
function radWahl(zz) {
  var sum = 0; RAD.forEach(function (s) { sum += s.w; });
  var x = (zz == null ? Math.random() : zz) * sum;
  for (var i = 0; i < RAD.length; i++) { x -= RAD[i].w; if (x < 0) return i; }
  return 0;
}

/* ───── Rechen-Probe: spielt viele Runden „perfekt“ durch (sofort stempeln, nach reaktion Sekunden BINGO rufen, Joker sofort) ───── */
function simRunde(cfg, seed, reakt, ohneJoker) {
  var R = neueRunde(cfg, seed), ev = [], rufAb = -1, dt = 0.25;
  while (!R.ende && R.z < 3600) {
    ev.length = 0; tick(R, dt, ev);
    for (var e = 0; e < ev.length; e++) if (ev[e].t === 'kugel') {
      var z = ev[e].z;
      for (var k = 0; k < R.karten.length; k++) { var i = R.karten[k].z.indexOf(z); if (i >= 0) markiere(R, k, i, []); }
    }
    if (!ohneJoker && R.jokerZahl) jokerNutzen(R, []);
    if (bingoKarten(R).length) { if (rufAb < 0) rufAb = R.z + reakt; if (R.z >= rufAb) { bingoRufen(R, []); rufAb = -1; } }
    else rufAb = -1;
  }
  return R;
}
function simQuote(cfg, N, reakt) {
  var g = 0;
  for (var s = 0; s < N; s++) { var R = simRunde(cfg, 1000 + s * 7919, reakt); if (R.karten.some(function (K) { return K.platz; })) g++; }
  return g / N;
}
function sim(cfg, N, o) {
  o = o || {}; N = N || 300;
  var reakt = o.reaktion == null ? 2.0 : o.reaktion, ohneJoker = !!o.ohneJoker;
  var gew = 0, erste = 0, kugeln = 0, zeit = 0, bingos = 0;
  mitGegnern(cfg);
  for (var s = 0; s < N; s++) {
    var R = simRunde(cfg, 5000 + s * 104729, reakt, ohneJoker);
    var a = abrechnung(R, 1, {});
    if (a.plaetze.length) gew++;
    if (a.plaetze[0] === 1) erste++;
    bingos += a.plaetze.length;
    kugeln += R.folge.length; zeit += R.z;
  }
  return { gewinn: Math.round(gew / N * 100) + ' %', erster: Math.round(erste / N * 100) + ' %', bingos: (bingos / N).toFixed(2),
    kugeln: Math.round(kugeln / N), minuten: (zeit / N / 60).toFixed(1), gegner: cfg.gegner, karten: cfg.karten, muster: cfg.muster, typ: cfg.typ };
}
/* Übersicht über die ersten n Level */
function simReise(von, bis, N) {
  var a = [];
  for (var n = von; n <= bis; n++) { var c = level(n, {}); var x = sim(c, N || 120); x.n = n; a.push(x); }
  return a;
}

BG.kern = {
  zufall: zufall, rng: rng, mische: mische, wahl: wahl, BUCH: BUCH, spalte: spalte, kugelName: kugelName,
  MUSTER: MUSTER, istFertig: istFertig, rest: rest, hilfFeld: hilfFeld, letzteFelder: letzteFelder,
  SAELE: SAELE, LEVEL_JE_SAAL: LEVEL_JE_SAAL, saalVon: saalVon, saalInfo: saalInfo, TYPEN: TYPEN, THEMEN: THEMEN, POOL: POOL,
  level: level, endlos: endlos, bauCfg: bauCfg, chance: chance, mitGegnern: mitGegnern, JOKER_MAX: JOKER_MAX,
  neueRunde: neueRunde, tick: tick, markiere: markiere, bingoKarten: bingoKarten, bingoRufen: bingoRufen, jokerNutzen: jokerNutzen, offen: offen,
  KRAEFTE: KRAEFTE, KRAFT_REIHE: KRAFT_REIHE, jokerWahl: jokerWahl, ZUTATEN: ZUTATEN, REZEPTE: REZEPTE, zutatenVon: zutatenVon,
  faktor: faktor, abrechnung: abrechnung,
  STEMPEL: STEMPEL, KARTEN: KARTEN, AUSBAU: AUSBAU, ausbauGrenze: ausbauGrenze, ausbauPreis: ausbauPreis,
  rang: rang, RAENGE: RAENGE, tagAufgaben: tagAufgaben, aufgabeText: aufgabeText, GESCHENK_TAG: GESCHENK_TAG,
  RAD: RAD, RAD_BINGOS: RAD_BINGOS, radWahl: radWahl,
  sim: sim, simReise: simReise
};
})();
/* 🎱 Bingo-Gala – Teil 2: die Spielwelt
   Zehn gemalte Säle (Hintergründe, einmal gemalt, nicht dauernd), die gläserne Ziehungstrommel mit tanzenden Kugeln,
   Konfetti und Funken beim BINGO. Alles selbst gemalt, keine Bilddateien. Bewegung nur, solange etwas passiert (Akku). */
(function () {
'use strict';
var BG = window.BingoGala = window.BingoGala || {};

/* Kugelfarben je Spalte B I N G O */
var KFARBE = [
  { k: '#2f6ee8', h: '#9cc4ff', d: '#0b2a78' },
  { k: '#e8264f', h: '#ffa3b6', d: '#72081f' },
  { k: '#8a4fe0', h: '#d6bcff', d: '#3c1480' },
  { k: '#17a862', h: '#9cf0c4', d: '#064a28' },
  { k: '#f29a12', h: '#ffe0a0', d: '#7a4300' }
];
var GOLD = { k: '#f2b51c', h: '#fff4b8', d: '#8a5a00' };

/* Farbwelt je Saal: a = Hauptfarbe, b = ganz dunkel, c = Licht/Akzent, g = Glas oben/unten */
var FARBWELT = {
  salon:     { a: '#7a1838', b: '#22040e', c: '#ffcf7a', g: ['rgba(92,22,46,.74)', 'rgba(32,6,16,.84)'] },
  strand:    { a: '#1d7a98', b: '#071f33', c: '#ffb46a', g: ['rgba(22,78,104,.72)', 'rgba(8,26,44,.84)'] },
  kaffee:    { a: '#6e4126', b: '#1c0e06', c: '#ffd59a', g: ['rgba(88,52,30,.74)', 'rgba(30,15,7,.86)'] },
  kirsch:    { a: '#a8467a', b: '#270a20', c: '#ffd1e8', g: ['rgba(110,36,82,.72)', 'rgba(38,10,32,.84)'] },
  alpen:     { a: '#2c4c7e', b: '#08132a', c: '#ffd28c', g: ['rgba(34,58,98,.74)', 'rgba(10,18,38,.86)'] },
  dampfer:   { a: '#1a3a6c', b: '#040d20', c: '#f2c468', g: ['rgba(20,46,86,.74)', 'rgba(5,14,32,.86)'] },
  nordlicht: { a: '#14666a', b: '#03111a', c: '#8fffd6', g: ['rgba(14,74,80,.72)', 'rgba(4,18,26,.86)'] },
  advent:    { a: '#8c1b24', b: '#12060a', c: '#ffd27a', g: ['rgba(100,22,30,.74)', 'rgba(26,8,12,.86)'] },
  venedig:   { a: '#5a2382', b: '#13061f', c: '#ffd27a', g: ['rgba(72,30,104,.74)', 'rgba(22,8,34,.86)'] },
  sterne:    { a: '#2b2d80', b: '#040516', c: '#d4e2ff', g: ['rgba(36,38,104,.74)', 'rgba(6,8,28,.86)'] }
};

/* ───── kleiner Mal-Baukasten ───── */
function rng(s) { var a = s | 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function lin(c, x0, y0, x1, y1, st) { var g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
function rad(c, x, y, r0, r1, st) { var g = c.createRadialGradient(x, y, r0, x, y, r1); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
function rgba(hex, a) { hex = hex.replace('#', ''); var n = parseInt(hex, 16); return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
function himmel(c, w, h, st) { c.fillStyle = lin(c, 0, 0, 0, h, st); c.fillRect(0, 0, w, h); }
function leuchten(c, x, y, r, farbe, a) { c.fillStyle = rad(c, x, y, 0, r, [[0, rgba(farbe, a)], [0.4, rgba(farbe, a * 0.35)], [1, rgba(farbe, 0)]]); c.fillRect(x - r, y - r, r * 2, r * 2); }
function sterne(c, w, h, n, r, bisY, groesse) {
  for (var i = 0; i < n; i++) {
    var x = r() * w, y = r() * h * bisY, s = (r() * 1.3 + 0.35) * (groesse || 1), a = 0.35 + r() * 0.65;
    c.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
    c.beginPath(); c.arc(x, y, s, 0, 6.283); c.fill();
    if (s > 1.35 && r() < 0.35) { c.strokeStyle = 'rgba(255,255,255,' + (a * 0.5).toFixed(2) + ')'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(x - s * 4, y); c.lineTo(x + s * 4, y); c.moveTo(x, y - s * 4); c.lineTo(x, y + s * 4); c.stroke(); }
  }
}
/* Lichtpunkte in zwei Tiefen: wenige große, weiche hinten – kleinere, klarere vorn */
function bokeh(c, w, h, n, farben, r, y0, y1, gross) {
  c.save(); c.globalCompositeOperation = 'lighter';
  n = Math.max(4, Math.round(n * 0.45));
  for (var i = 0; i < n; i++) {
    var fern = r() < 0.4, x = r() * w, y = (y0 + r() * (y1 - y0)) * h;
    var rr = (fern ? 22 + r() * 26 : 5 + r() * 10) * (gross || 1) * Math.max(0.7, w / 900);
    var f = farben[Math.floor(r() * farben.length)];
    c.fillStyle = fern ? rad(c, x, y, 0, rr, [[0, rgba(f, 0.13)], [0.6, rgba(f, 0.08)], [1, rgba(f, 0)]])
      : rad(c, x, y, 0, rr, [[0, rgba(f, 0.34)], [0.78, rgba(f, 0.26)], [0.9, rgba(f, 0.1)], [1, rgba(f, 0)]]);
    c.beginPath(); c.arc(x, y, rr, 0, 6.283); c.fill();
  }
  c.restore();
}
/* feines Rauschen gegen Streifen in Verläufen */
var RAUSCH = null;
function rauschen(c, w, h) {
  if (!RAUSCH) {
    RAUSCH = document.createElement('canvas'); RAUSCH.width = RAUSCH.height = 96;
    var x = RAUSCH.getContext('2d', { willReadFrequently: true }), d = x.createImageData(96, 96), r = rng(77);
    for (var i = 0; i < d.data.length; i += 4) { var v = Math.floor(r() * 255); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0);
  }
  c.save(); c.globalAlpha = 0.035; c.globalCompositeOperation = 'overlay';
  c.fillStyle = c.createPattern(RAUSCH, 'repeat'); c.fillRect(0, 0, w, h); c.restore();
}
function berge(c, w, h, y0, amp, st, r, zacken, schnee) {
  var pts = [], n = zacken || 7;
  for (var i = 0; i <= n; i++) pts.push([i / n * w + (r() - 0.5) * w / n * 0.5, y0 * h - (0.35 + r() * 0.65) * amp * h]);
  pts[0][0] = -20; pts[n][0] = w + 20;
  c.beginPath(); c.moveTo(-20, h);
  pts.forEach(function (p, i) { if (i) { var q = pts[i - 1], mx = (q[0] + p[0]) / 2, my = Math.max(q[1], p[1]) + amp * h * (0.18 + r() * 0.2); c.lineTo(mx, my); } c.lineTo(p[0], p[1]); });
  c.lineTo(w + 20, h); c.closePath();
  c.fillStyle = lin(c, 0, (y0 - amp) * h, 0, h, st); c.fill();
  if (schnee) {
    c.save(); c.clip();
    pts.forEach(function (p) {
      c.fillStyle = lin(c, 0, p[1], 0, p[1] + amp * h * 0.4, [[0, 'rgba(255,255,255,.92)'], [1, 'rgba(220,235,255,0)']]);
      c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] - amp * h * 0.55, p[1] + amp * h * 0.42); c.lineTo(p[0] + amp * h * 0.5, p[1] + amp * h * 0.4); c.closePath(); c.fill();
    });
    c.restore();
  }
}
function tanne(c, x, yB, hh, farbe, schnee) {
  var b = hh * 0.42;
  c.fillStyle = '#2a160c'; c.fillRect(x - hh * 0.04, yB - hh * 0.1, hh * 0.08, hh * 0.1);
  for (var i = 0; i < 4; i++) {
    var t = yB - hh * 0.08 - i * hh * 0.22, bb = b * (1 - i * 0.22);
    c.fillStyle = farbe; c.beginPath(); c.moveTo(x - bb, t); c.lineTo(x, t - hh * 0.36); c.lineTo(x + bb, t); c.closePath(); c.fill();
    if (schnee) { c.fillStyle = 'rgba(240,248,255,.85)'; c.beginPath(); c.moveTo(x - bb * 0.55, t - hh * 0.13); c.lineTo(x, t - hh * 0.36); c.lineTo(x + bb * 0.5, t - hh * 0.14); c.quadraticCurveTo(x, t - hh * 0.2, x - bb * 0.55, t - hh * 0.13); c.fill(); }
  }
}
function lichterkette(c, x0, y0, x1, y1, durch, n, farben, r, gross) {
  var g = gross || 1;
  c.strokeStyle = 'rgba(20,10,10,.6)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + durch, x1, y1); c.stroke();
  for (var i = 1; i < n; i++) {
    var t = i / n, x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * (x0 + x1) / 2 + t * t * x1;
    var y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (Math.max(y0, y1) + durch) + t * t * y1;
    var f = farben[i % farben.length];
    leuchten(c, x, y + 3 * g, 16 * g, f, 0.55);
    c.fillStyle = rad(c, x - 1, y + 2 * g, 0, 4 * g, [[0, '#fff'], [0.5, f], [1, rgba(f, 0.8)]]);
    c.beginPath(); c.arc(x, y + 3 * g, 3.2 * g, 0, 6.283); c.fill();
  }
}
function laterne(c, x, y, s, f) {
  leuchten(c, x, y, s * 3.2, f, 0.5);
  c.fillStyle = rad(c, x - s * 0.2, y - s * 0.3, 0, s * 1.2, [[0, '#fff6d8'], [0.4, f], [1, rgba(f, 0.6)]]);
  c.beginPath(); c.ellipse(x, y, s * 0.8, s, 0, 0, 6.283); c.fill();
  c.fillStyle = 'rgba(40,20,10,.8)'; c.fillRect(x - s * 0.45, y - s * 1.12, s * 0.9, s * 0.22); c.fillRect(x - s * 0.45, y + s * 0.92, s * 0.9, s * 0.2);
}
function lampe(c, x, yB, hh, f) {
  c.fillStyle = '#120a10'; c.fillRect(x - 2.5, yB - hh, 5, hh);
  c.fillRect(x - 9, yB - 6, 18, 6);
  laterne(c, x, yB - hh - 10, 9, f);
}
function haeuser(c, w, yB, r, farbe, fenster, hoch, dichte) {
  var x = -10;
  while (x < w + 10) {
    var bw = 40 + r() * 70, bh = (0.5 + r() * 0.5) * hoch;
    c.fillStyle = farbe; c.fillRect(x, yB - bh, bw, bh);
    if (r() < 0.5) { c.beginPath(); c.moveTo(x - 4, yB - bh); c.lineTo(x + bw / 2, yB - bh - bw * 0.35); c.lineTo(x + bw + 4, yB - bh); c.fill(); }
    for (var fy = yB - bh + 10; fy < yB - 12; fy += 16) for (var fx = x + 7; fx < x + bw - 10; fx += 13) {
      if (r() < (dichte || 0.45)) { c.fillStyle = fenster[Math.floor(r() * fenster.length)]; c.fillRect(fx, fy, 6, 8); }
    }
    x += bw + 2;
  }
}
function wasser(c, w, h, y0, st, glanzX, glanzF) {
  c.fillStyle = lin(c, 0, y0 * h, 0, h, st); c.fillRect(0, y0 * h, w, h - y0 * h);
  if (glanzX != null) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 26; i++) {
      var y = y0 * h + 4 + i * i * 0.9 * (h - y0 * h) / 700, bw = 18 + i * 5 + (i % 3) * 9;
      c.fillStyle = rgba(glanzF, Math.max(0, 0.45 - i * 0.014));
      c.fillRect(glanzX - bw / 2 + Math.sin(i * 2.3) * i * 1.8, y, bw, 2.2);
    }
    c.restore();
  }
}
function boden(c, w, h, y0, st, fugen) {
  c.fillStyle = lin(c, 0, y0 * h, 0, h, st); c.fillRect(0, y0 * h, w, h);
  if (fugen) {
    c.strokeStyle = fugen; c.lineWidth = 1;
    for (var i = -12; i <= 12; i++) { c.beginPath(); c.moveTo(w / 2 + i * w * 0.03, y0 * h); c.lineTo(w / 2 + i * w * 0.16, h); c.stroke(); }
    for (var j = 1; j < 6; j++) { var y = y0 * h + (h - y0 * h) * Math.pow(j / 6, 1.6); c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  }
}
function vorhang(c, w, h, links, st, s) {
  var b = w * 0.17 * s, x0 = links ? 0 : w;
  var dir = links ? 1 : -1;
  c.save();
  c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + dir * b, 0);
  c.quadraticCurveTo(x0 + dir * b * 0.55, h * 0.45, x0 + dir * b * 0.25, h * 0.6);
  c.quadraticCurveTo(x0 + dir * b * 0.55, h * 0.8, x0 + dir * b * 0.75, h);
  c.lineTo(x0, h); c.closePath(); c.clip();
  c.fillStyle = st[1]; c.fillRect(Math.min(x0, x0 + dir * b), 0, b, h);
  for (var i = 0; i < 7; i++) {
    var fx = x0 + dir * (i + 0.5) * b / 6.5;
    c.fillStyle = lin(c, fx - b / 14, 0, fx + b / 14, 0, [[0, 'rgba(0,0,0,.35)'], [0.45, rgba(st[0], 0.55)], [1, 'rgba(0,0,0,.35)']]);
    c.fillRect(fx - b / 13, 0, b / 6.5, h);
  }
  c.restore();
  /* Raffhalter: goldene Kordel mit Quaste */
  var ty = h * 0.6, tx = x0 + dir * b * 0.3, gw = Math.max(3, b * 0.06), kr = gw * 1.1;
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(40,20,0,.55)'; c.lineWidth = gw + 2.5;
  c.beginPath(); c.moveTo(x0, ty - gw); c.quadraticCurveTo(x0 + dir * b * 0.16, ty + gw * 1.4, tx, ty); c.stroke();
  c.strokeStyle = lin(c, 0, ty - gw, 0, ty + gw * 1.5, [[0, '#fff0b0'], [0.5, '#d9a43a'], [1, '#7a5310']]); c.lineWidth = gw;
  c.beginPath(); c.moveTo(x0, ty - gw); c.quadraticCurveTo(x0 + dir * b * 0.16, ty + gw * 1.4, tx, ty); c.stroke();
  c.fillStyle = lin(c, 0, ty + kr * 0.6, 0, ty + kr * 5, [[0, '#f3cf78'], [0.6, '#c08a2a'], [1, '#6e4a0c']]);
  c.beginPath(); c.moveTo(tx - kr * 0.55, ty + kr * 0.8); c.lineTo(tx + kr * 0.55, ty + kr * 0.8); c.lineTo(tx + kr * 1.15, ty + kr * 4.6); c.lineTo(tx - kr * 1.15, ty + kr * 4.6); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(90,50,6,.55)'; c.lineWidth = 1;
  for (var q = -2; q <= 2; q++) { c.beginPath(); c.moveTo(tx + q * kr * 0.2, ty + kr * 1.6); c.lineTo(tx + q * kr * 0.42, ty + kr * 4.5); c.stroke(); }
  c.fillStyle = rad(c, tx - kr * 0.35, ty - kr * 0.35, 0, kr * 1.3, [[0, '#fff8d8'], [0.45, '#e3b04a'], [1, '#6e4a0c']]);
  c.beginPath(); c.arc(tx, ty + kr * 0.2, kr, 0, 6.283); c.fill();
}
function kronleuchter(c, x, y, s) {
  leuchten(c, x, y + s * 0.6, s * 3.2, '#ffd78a', 0.38);
  c.strokeStyle = lin(c, x - s, 0, x + s, 0, [[0, '#7a5310'], [0.5, '#ffe9a6'], [1, '#7a5310']]); c.lineWidth = Math.max(1.5, s * 0.04);
  c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y); c.stroke();
  for (var reihe = 0; reihe < 2; reihe++) {
    var ry = y + s * (0.35 + reihe * 0.4), rb = s * (1.1 - reihe * 0.35), n = 7 - reihe * 2;
    c.beginPath(); c.ellipse(x, ry, rb, rb * 0.22, 0, 0, Math.PI); c.stroke();
    for (var i = 0; i < n; i++) {
      var a = Math.PI * (i + 0.5) / n, kx = x - Math.cos(a) * rb, ky = ry + Math.sin(a) * rb * 0.22;
      c.beginPath(); c.moveTo(kx, ky); c.lineTo(kx, ky - s * 0.18); c.stroke();
      leuchten(c, kx, ky - s * 0.24, s * 0.32, '#ffe2a0', 0.75);
      c.fillStyle = '#fffbe8'; c.beginPath(); c.arc(kx, ky - s * 0.24, s * 0.045, 0, 6.283); c.fill();
      /* Kristall-Tropfen */
      c.fillStyle = 'rgba(220,240,255,.85)'; c.beginPath(); c.moveTo(kx, ky + s * 0.03); c.lineTo(kx - s * 0.035, ky + s * 0.12); c.lineTo(kx, ky + s * 0.2); c.lineTo(kx + s * 0.035, ky + s * 0.12); c.fill();
    }
  }
  c.fillStyle = lin(c, x, y + s * 0.2, x, y + s * 1.4, [[0, '#ffe9a6'], [1, '#8a5f16']]);
  c.beginPath(); c.moveTo(x - s * 0.14, y + s * 0.25); c.lineTo(x + s * 0.14, y + s * 0.25); c.lineTo(x, y + s * 1.3); c.fill();
}
function bogenFenster(c, x, y, b, hh, st, rahmen) {
  c.save(); c.beginPath(); c.moveTo(x, y + hh); c.lineTo(x, y + b / 2); c.arc(x + b / 2, y + b / 2, b / 2, Math.PI, 0); c.lineTo(x + b, y + hh); c.closePath();
  c.fillStyle = lin(c, 0, y, 0, y + hh, st); c.fill();
  c.clip();
  return function () { c.restore(); c.strokeStyle = rahmen; c.lineWidth = Math.max(3, b * 0.06); c.beginPath(); c.moveTo(x, y + hh); c.lineTo(x, y + b / 2); c.arc(x + b / 2, y + b / 2, b / 2, Math.PI, 0); c.lineTo(x + b, y + hh); c.stroke(); c.lineWidth = Math.max(1.5, b * 0.025); c.beginPath(); c.moveTo(x + b / 2, y); c.lineTo(x + b / 2, y + hh); c.moveTo(x, y + hh * 0.55); c.lineTo(x + b, y + hh * 0.55); c.stroke(); };
}
function blueten(c, x, y, len, ang, r, tief) {
  c.strokeStyle = '#3a1a20'; c.lineWidth = Math.max(2, len * 0.04); c.lineCap = 'round';
  var ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + ex) / 2 + 20, (y + ey) / 2 - 20, ex, ey); c.stroke();
  var n = Math.round(len / 9);
  for (var i = 0; i < n; i++) {
    var t = 0.2 + r() * 0.85, bx = x + (ex - x) * t + (r() - 0.5) * 34, by = y + (ey - y) * t + (r() - 0.5) * 30, s = 4 + r() * 6;
    c.fillStyle = r() < 0.5 ? 'rgba(255,196,222,.92)' : 'rgba(255,226,238,.92)';
    for (var p = 0; p < 5; p++) { var a = p * 1.2566 + r(); c.beginPath(); c.arc(bx + Math.cos(a) * s * 0.6, by + Math.sin(a) * s * 0.6, s * 0.55, 0, 6.283); c.fill(); }
    c.fillStyle = '#ff7fae'; c.beginPath(); c.arc(bx, by, s * 0.25, 0, 6.283); c.fill();
  }
  if (tief && len > 40) blueten(c, ex, ey, len * 0.55, ang + (r() - 0.5) * 1.2, r, false);
}
function nordlicht(c, w, h, r) {
  c.save(); c.globalCompositeOperation = 'lighter';
  var bands = [['#4dffb0', 0.32, 0.22], ['#36e6d8', 0.26, 0.3], ['#b46aff', 0.2, 0.17], ['#7dff8a', 0.22, 0.36]];
  bands.forEach(function (bd, bi) {
    var y0 = h * bd[2], amp = h * 0.08;
    for (var x = -20; x < w + 20; x += 3) {
      var y = y0 + Math.sin(x / w * 5.5 + bi * 1.7) * amp + Math.sin(x / w * 13 + bi) * amp * 0.3;
      var hh = h * (0.12 + 0.08 * Math.sin(x / w * 7 + bi * 2));
      c.fillStyle = lin(c, 0, y - hh, 0, y + hh * 0.3, [[0, rgba(bd[0], 0)], [0.7, rgba(bd[0], bd[1] * 0.5)], [0.9, rgba(bd[0], bd[1])], [1, rgba(bd[0], 0)]]);
      c.fillRect(x, y - hh, 3.4, hh * 1.3);
    }
  });
  c.restore();
}
function huette(c, x, yB, s, holz, dach, fenster) {
  c.fillStyle = holz; c.fillRect(x - s, yB - s * 0.9, s * 2, s * 0.9);
  c.fillStyle = dach; c.beginPath(); c.moveTo(x - s * 1.25, yB - s * 0.85); c.lineTo(x, yB - s * 1.6); c.lineTo(x + s * 1.25, yB - s * 0.85); c.closePath(); c.fill();
  c.fillStyle = 'rgba(245,250,255,.9)'; c.beginPath(); c.moveTo(x - s * 1.25, yB - s * 0.85); c.lineTo(x, yB - s * 1.6); c.lineTo(x + s * 1.25, yB - s * 0.85); c.lineTo(x + s * 1.05, yB - s * 0.93); c.lineTo(x, yB - s * 1.45); c.lineTo(x - s * 1.05, yB - s * 0.93); c.closePath(); c.fill();
  [[-0.6, -0.6], [0.25, -0.6]].forEach(function (f) { leuchten(c, x + f[0] * s + s * 0.18, yB + f[1] * s + s * 0.15, s * 0.9, fenster, 0.5); c.fillStyle = fenster; c.fillRect(x + f[0] * s, yB + f[1] * s, s * 0.36, s * 0.3); });
}
function bude(c, x, yB, b, hh, dach, r) {
  c.fillStyle = '#3a2214'; c.fillRect(x, yB - hh, b, hh);
  c.fillStyle = lin(c, 0, yB - hh * 0.75, 0, yB - hh * 0.3, [[0, '#ffcc6a'], [1, '#c7741e']]); c.fillRect(x + b * 0.08, yB - hh * 0.72, b * 0.84, hh * 0.38);
  leuchten(c, x + b / 2, yB - hh * 0.5, b * 0.9, '#ffc060', 0.4);
  for (var i = 0; i < 5; i++) { c.fillStyle = ['#ff5a5a', '#ffe08a', '#7ad07a', '#ffd0a0', '#c07aff'][Math.floor(r() * 5)]; c.beginPath(); c.arc(x + b * (0.18 + i * 0.16), yB - hh * 0.4, b * 0.05, 0, 6.283); c.fill(); }
  c.fillStyle = dach; c.beginPath(); c.moveTo(x - b * 0.1, yB - hh); c.lineTo(x + b / 2, yB - hh - b * 0.4); c.lineTo(x + b * 1.1, yB - hh); c.closePath(); c.fill();
  c.fillStyle = 'rgba(250,252,255,.9)'; c.beginPath(); c.moveTo(x - b * 0.1, yB - hh); c.lineTo(x + b / 2, yB - hh - b * 0.4); c.lineTo(x + b * 1.1, yB - hh); c.lineTo(x + b * 0.95, yB - hh - b * 0.05); c.lineTo(x + b / 2, yB - hh - b * 0.3); c.lineTo(x + b * 0.05, yB - hh - b * 0.05); c.fill();
}
function palazzo(c, x, yB, b, hh, farbe, licht, r) {
  c.fillStyle = farbe; c.fillRect(x, yB - hh, b, hh);
  c.fillRect(x - 4, yB - hh - 6, b + 8, 8);
  for (var fy = yB - hh + 16; fy < yB - 26; fy += 34) for (var fx = x + 10; fx < x + b - 18; fx += 24) {
    var an = r() < 0.6;
    if (an) leuchten(c, fx + 6, fy + 10, 22, licht, 0.35);
    c.fillStyle = an ? licht : 'rgba(20,10,30,.9)';
    c.beginPath(); c.moveTo(fx, fy + 22); c.lineTo(fx, fy + 6); c.arc(fx + 6, fy + 6, 6, Math.PI, 0); c.lineTo(fx + 12, fy + 22); c.fill();
  }
}

/* ───── die zehn Säle ───── */
var SZENE = {
  salon: function (c, w, h, r) {
    himmel(c, w, h, [[0, '#2a0612'], [0.45, '#5e1430'], [0.72, '#3a0a1c'], [1, '#14030a']]);
    /* Wandfelder mit Goldleisten */
    c.strokeStyle = 'rgba(255,210,130,.22)'; c.lineWidth = 2;
    var n = Math.max(3, Math.round(w / 220)), fb = w / n;
    for (var i = 0; i < n; i++) { c.strokeRect(i * fb + fb * 0.12, h * 0.22, fb * 0.76, h * 0.42); c.strokeRect(i * fb + fb * 0.18, h * 0.25, fb * 0.64, h * 0.36); }
    for (var j = 0; j < n; j++) { var wx = j * fb + fb / 2; leuchten(c, wx, h * 0.3, fb * 0.25, '#ffcf7a', 0.25); c.fillStyle = '#ffe7b0'; c.beginPath(); c.arc(wx, h * 0.3, 3, 0, 6.283); c.fill(); }
    boden(c, w, h, 0.7, [[0, '#4a1a10'], [0.4, '#2c0e08'], [1, '#120402']], 'rgba(255,200,130,.08)');
    leuchten(c, w / 2, h * 0.72, w * 0.5, '#ffb860', 0.16);
    kronleuchter(c, w / 2, h * 0.1, Math.min(w, h) * 0.16);
    if (w > 500) { kronleuchter(c, w * 0.16, h * 0.06, Math.min(w, h) * 0.08); kronleuchter(c, w * 0.84, h * 0.06, Math.min(w, h) * 0.08); }
    vorhang(c, w, h, true, ['#c0284a', '#5a0a1e'], 1); vorhang(c, w, h, false, ['#c0284a', '#5a0a1e'], 1);
    bokeh(c, w, h, 26, ['#ffd78a', '#ffb070', '#fff0c0'], r, 0.05, 0.9, 1);
  },
  strand: function (c, w, h, r) {
    himmel(c, w, h, [[0, '#14143e'], [0.25, '#4b2a6e'], [0.45, '#c2507a'], [0.56, '#ff9a5a'], [0.6, '#ffd08a']]);
    sterne(c, w, h, 50, r, 0.22);
    var sx = w * 0.62, sy = h * 0.6;
    leuchten(c, sx, sy, h * 0.45, '#ffb060', 0.55);
    c.fillStyle = rad(c, sx, sy, 0, h * 0.08, [[0, '#fff6d0'], [0.7, '#ffcf6a'], [1, '#ff9a3a']]);
    c.beginPath(); c.arc(sx, sy, h * 0.075, Math.PI, 0); c.fill();
    wasser(c, w, h, 0.6, [[0, '#e0786a'], [0.25, '#7a3a6a'], [1, '#14163a']], sx, '#ffd28a');
    /* Promenade mit Geländer und Laternen */
    c.fillStyle = '#1a0f1e'; c.fillRect(0, h * 0.86, w, h * 0.14);
    c.strokeStyle = 'rgba(30,16,34,.95)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, h * 0.8); c.lineTo(w, h * 0.8); c.stroke();
    c.lineWidth = 2; for (var x = 8; x < w; x += 24) { c.beginPath(); c.moveTo(x, h * 0.8); c.lineTo(x, h * 0.86); c.stroke(); }
    for (var lx = w * 0.08; lx < w; lx += Math.max(160, w * 0.22)) lampe(c, lx, h * 0.86, h * 0.2, '#ffd28a');
    /* Palmen */
    [[w * 0.03, 1], [w * 0.95, -1]].forEach(function (p) {
      c.strokeStyle = '#120a16'; c.lineWidth = Math.max(6, w * 0.012); c.beginPath(); c.moveTo(p[0], h * 0.88); c.quadraticCurveTo(p[0] + p[1] * w * 0.03, h * 0.6, p[0] + p[1] * w * 0.05, h * 0.42); c.stroke();
      c.fillStyle = '#120a16';
      for (var b = 0; b < 7; b++) { var a = -Math.PI / 2 + (b - 3) * 0.55, L = w * 0.11 + h * 0.04; c.beginPath(); c.moveTo(p[0] + p[1] * w * 0.05, h * 0.42); c.quadraticCurveTo(p[0] + p[1] * w * 0.05 + Math.cos(a) * L * 0.6, h * 0.42 + Math.sin(a) * L * 0.6 - 20, p[0] + p[1] * w * 0.05 + Math.cos(a) * L, h * 0.42 + Math.sin(a) * L + L * 0.35); c.quadraticCurveTo(p[0] + p[1] * w * 0.05 + Math.cos(a) * L * 0.5, h * 0.42 + Math.sin(a) * L * 0.5, p[0] + p[1] * w * 0.05, h * 0.42 + 4); c.fill(); }
    });
    bokeh(c, w, h, 14, ['#ffd28a', '#ff9ab0'], r, 0.62, 0.95, 0.8);
  },
  kaffee: function (c, w, h, r) {
    himmel(c, w, h, [[0, '#2a160c'], [0.5, '#4a2a16'], [1, '#1a0c05']]);
    var n = Math.max(2, Math.round(w / 300)), fb = w / n;
    for (var i = 0; i < n; i++) {
      var x = i * fb + fb * 0.22, b = fb * 0.56, y = h * 0.08, hh = h * 0.6;
      leuchten(c, x + b / 2, y + hh * 0.5, b, '#6a9aff', 0.12);
      var fertig = bogenFenster(c, x, y, b, hh, [[0, '#1a2050'], [0.6, '#3a3a7a'], [1, '#c07a6a']], '#c9a060');
      sterne(c, w, h, 12, r, 0.4);
      haeuser(c, w, y + hh, r, 'rgba(14,10,30,.95)', ['#ffd28a', '#ffe7b0', '#ffb860'], hh * 0.35, 0.4);
      fertig();
    }
    boden(c, w, h, 0.74, [[0, '#3a200f'], [1, '#120702']], 'rgba(255,210,150,.07)');
    for (var k = 0; k < n + 1; k++) { var kx = k * fb; c.strokeStyle = 'rgba(255,220,150,.5)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(kx, 0); c.lineTo(kx, h * 0.16); c.stroke(); laterne(c, kx, h * 0.19, Math.min(w, h) * 0.03, '#ffd28a'); }
    bokeh(c, w, h, 22, ['#ffd28a', '#ffb070'], r, 0.1, 0.9, 1);
  },
  kirsch: function (c, w, h, r) {
    himmel(c, w, h, [[0, '#2a1840'], [0.35, '#7a3a7a'], [0.62, '#e48aa8'], [0.75, '#ffc4b4']]);
    sterne(c, w, h, 30, r, 0.25);
    leuchten(c, w * 0.3, h * 0.66, h * 0.4, '#ffd0c0', 0.4);
    berge(c, w, h, 0.72, 0.16, [[0, '#7a4a8a'], [1, '#4a2a5a']], r, 5);
    /* Pagode */
    var px = w * 0.72, pb = Math.min(w, h) * 0.12, py = h * 0.72;
    c.fillStyle = '#2a1030';
    for (var s = 0; s < 3; s++) { var sb = pb * (1 - s * 0.22), sy = py - s * pb * 0.55; c.fillRect(px - sb * 0.35, sy - pb * 0.4, sb * 0.7, pb * 0.4); c.beginPath(); c.moveTo(px - sb * 0.7, sy - pb * 0.38); c.quadraticCurveTo(px, sy - pb * 0.62, px + sb * 0.7, sy - pb * 0.38); c.lineTo(px + sb * 0.5, sy - pb * 0.48); c.lineTo(px - sb * 0.5, sy - pb * 0.48); c.fill(); leuchten(c, px, sy - pb * 0.2, pb * 0.4, '#ffb070', 0.5); }
    wasser(c, w, h, 0.74, [[0, '#d07a98'], [0.4, '#5a2a5a'], [1, '#1a0a20']], w * 0.3, '#ffd0c0');
    lichterkette(c, -10, h * 0.1, w * 0.55, h * 0.06, h * 0.1, 9, ['#ffb070', '#ff7a7a', '#ffd28a'], r, Math.max(1, w / 700));
    blueten(c, -10, h * 0.02, Math.min(w, h) * 0.45, 0.35, r, true);
    blueten(c, w + 10, h * 0.05, Math.min(w, h) * 0.4, Math.PI - 0.45, r, true);
    c.fillStyle = 'rgba(255,200,225,.8)';
    for (var p = 0; p < 40; p++) { c.beginPath(); c.ellipse(r() * w, r() * h, 3.5, 2, r() * 3, 0, 6.283); c.fill(); }
  },
  alpen: function (c, w, h, r) {
    himmel(c, w, h, [[0, '#050a22'], [0.5, '#1a2a5a'], [0.8, '#3a4a80']]);
    sterne(c, w, h, 160, r, 0.6);
    leuchten(c, w * 0.78, h * 0.16, h * 0.2, '#e8f0ff', 0.4);
    c.fillStyle = rad(c, w * 0.78 - 4, h * 0.16 - 4, 0, h * 0.05, [[0, '#fffef5'], [1, '#d8dcef']]); c.beginPath(); c.arc(w * 0.78, h * 0.16, h * 0.045, 0, 6.283); c.fill();
    berge(c, w, h, 0.62, 0.32, [[0, '#5a6a9a'], [1, '#2a3460']], r, 6, true);
    berge(c, w, h, 0.72, 0.2, [[0, '#3a4a7a'], [1, '#1a2244']], r, 8, true);
    c.fillStyle = lin(c, 0, h * 0.8, 0, h, [[0, '#dfe8ff'], [1, '#8aa0d0']]); c.fillRect(0, h * 0.82, w, h * 0.18);
    for (var t = 0; t < 14; t++) { var tx = r() * w, th = h * (0.1 + r() * 0.12); tanne(c, tx, h * 0.84 + r() * h * 0.04, th, '#0e1c2a', true); }
    huette(c, w * 0.26, h * 0.86, Math.min(w, h) * 0.08, '#3a1e10', '#2a140a', '#ffc860');
    c.fillStyle = 'rgba(255,255,255,.75)'; for (var s = 0; s < 70; s++) { c.beginPath(); c.arc(r() * w, r() * h, r() * 1.8 + 0.5, 0, 6.283); c.fill(); }
  },
  dampfer: function (c, w, h, r) {
    himmel(c, w, h, [[0, '#020818'], [0.5, '#0e1f4a'], [0.62, '#24407a']]);
    sterne(c, w, h, 140, r, 0.55);
    var mx = w * 0.3, my = h * 0.2;
    leuchten(c, mx, my, h * 0.25, '#f4f0d8', 0.45);
    c.fillStyle = rad(c, mx - 5, my - 5, 0, h * 0.06, [[0, '#fffdf0'], [1, '#d8d2b0']]); c.beginPath(); c.arc(mx, my, h * 0.055, 0, 6.283); c.fill();
    wasser(c, w, h, 0.62, [[0, '#1a3060'], [1, '#030a1a']], mx, '#f4f0d8');
    c.fillStyle = 'rgba(255,220,150,.8)'; for (var i = 0; i < 9; i++) c.fillRect(w * (0.55 + i * 0.04), h * 0.6, 3, 2);
    /* Deck mit Reling */
    c.fillStyle = lin(c, 0, h * 0.84, 0, h, [[0, '#6a4a2a'], [1, '#2a1a0c']]); c.fillRect(0, h * 0.86, w, h * 0.14);
    c.strokeStyle = '#f4f0e8'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, h * 0.74); c.lineTo(w, h * 0.74); c.stroke();
    c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, h * 0.8); c.lineTo(w, h * 0.8); c.stroke();
    c.lineWidth = 3; for (var x = 10; x < w; x += 46) { c.beginPath(); c.moveTo(x, h * 0.74); c.lineTo(x, h * 0.86); c.stroke(); }
    /* Rettungsring */
    var rx = w * 0.85, ry = h * 0.78, rr = Math.min(w, h) * 0.05;
    c.lineWidth = rr * 0.5; c.strokeStyle = '#f4f0e8'; c.beginPath(); c.arc(rx, ry, rr, 0, 6.283); c.stroke();
    c.strokeStyle = '#e0303a'; for (var q = 0; q < 4; q++) { c.beginPath(); c.arc(rx, ry, rr, q * 1.5708, q * 1.5708 + 0.6); c.stroke(); }
    lichterkette(c, -10, h * 0.04, w + 10, h * 0.05, h * 0.12, 16, ['#ffe08a', '#ffd0a0', '#fff4c8'], r, Math.max(1, w / 700));
  },
  nordlicht: function (c, w, h, r) {
    himmel(c, w, h, [[0, '#02060f'], [0.6, '#06202a'], [1, '#0a2a34']]);
    sterne(c, w, h, 180, r, 0.7);
    nordlicht(c, w, h, r);
    berge(c, w, h, 0.78, 0.16, [[0, '#cfe6f0'], [1, '#6a8aa0']], r, 6);
    for (var t = 0; t < 22; t++) tanne(c, r() * w, h * (0.84 + r() * 0.06), h * (0.08 + r() * 0.12), '#04141c', r() < 0.5);
    c.fillStyle = lin(c, 0, h * 0.88, 0, h, [[0, '#d8ecf4'], [1, '#7a9ab0']]); c.fillRect(0, h * 0.9, w, h * 0.1);
    huette(c, w * 0.7, h * 0.92, Math.min(w, h) * 0.07, '#2a160c', '#1a0c06', '#ffb860');
  },
  advent: function (c, w, h, r) {
    himmel(c, w, h, [[0, '#060814'], [0.55, '#1a1a3a'], [0.8, '#3a2440']]);
    sterne(c, w, h, 90, r, 0.45);
    var bx = w / 2, bh = h * 0.55;
    leuchten(c, bx, h * 0.55, h * 0.4, '#ffd27a', 0.25);
    tanne(c, bx, h * 0.86, bh, '#0e3a20', true);
    for (var i = 0; i < 40; i++) { var t = r(), y = h * 0.86 - bh * 0.1 - t * bh * 0.8, b = bh * 0.42 * (1 - t * 0.85), x = bx + (r() - 0.5) * b * 1.6; var f = ['#ffd27a', '#ff5a5a', '#fff', '#7ad0ff'][i % 4]; leuchten(c, x, y, 10, f, 0.6); c.fillStyle = f; c.beginPath(); c.arc(x, y, 2.2, 0, 6.283); c.fill(); }
    leuchten(c, bx, h * 0.86 - bh * 1.02, 40, '#ffe7a0', 0.8);
    c.fillStyle = '#ffe7a0'; c.beginPath(); for (var s = 0; s < 10; s++) { var a = -Math.PI / 2 + s * Math.PI / 5, rr = s % 2 ? 6 : 15; c.lineTo(bx + Math.cos(a) * rr, h * 0.86 - bh * 1.02 + Math.sin(a) * rr); } c.fill();
    var bb = Math.max(70, w * 0.14);
    for (var k = 0; k < 6; k++) { var x0 = k < 3 ? k * bb * 1.1 - 10 : w - (k - 2) * bb * 1.1 + 10; if (Math.abs(x0 + bb / 2 - bx) < bb * 0.9) continue; bude(c, x0, h * 0.9, bb, h * 0.2, k % 2 ? '#7a1a20' : '#5a2a14', r); }
    c.fillStyle = lin(c, 0, h * 0.88, 0, h, [[0, '#e8f0ff'], [1, '#9aa8c8']]); c.fillRect(0, h * 0.9, w, h * 0.1);
    lichterkette(c, -10, h * 0.08, w / 2, h * 0.12, h * 0.08, 10, ['#ffd27a', '#ff6a6a', '#8ad0ff'], r, Math.max(1, w / 700));
    lichterkette(c, w / 2, h * 0.12, w + 10, h * 0.08, h * 0.08, 10, ['#ffd27a', '#ff6a6a', '#8ad0ff'], r, Math.max(1, w / 700));
    c.fillStyle = 'rgba(255,255,255,.8)'; for (var q = 0; q < 90; q++) { c.beginPath(); c.arc(r() * w, r() * h, r() * 2 + 0.5, 0, 6.283); c.fill(); }
  },
  venedig: function (c, w, h, r) {
    himmel(c, w, h, [[0, '#120624'], [0.45, '#4a1a5a'], [0.62, '#b04a6a'], [0.68, '#e08a6a']]);
    sterne(c, w, h, 50, r, 0.3);
    var pb = Math.max(80, w * 0.16);
    palazzo(c, -10, h * 0.7, pb, h * 0.5, '#2a0f30', '#ffcf7a', r);
    palazzo(c, pb - 6, h * 0.7, pb * 0.8, h * 0.38, '#3a1438', '#ffd8a0', r);
    palazzo(c, w - pb + 10, h * 0.7, pb, h * 0.46, '#2a0f30', '#ffcf7a', r);
    palazzo(c, w - pb * 1.75 + 6, h * 0.7, pb * 0.78, h * 0.34, '#3a1438', '#ffd8a0', r);
    c.fillStyle = 'rgba(30,10,40,.9)'; c.beginPath(); c.arc(w / 2, h * 0.5, w * 0.06, Math.PI, 0); c.fill(); c.fillRect(w / 2 - w * 0.06, h * 0.5, w * 0.12, h * 0.2);
    wasser(c, w, h, 0.7, [[0, '#6a2a6a'], [0.5, '#2a0f34'], [1, '#0a0412']], w / 2, '#ffcf7a');
    /* Gondel */
    var gx = w * 0.5, gy = h * 0.82, gb = Math.min(w * 0.3, 260);
    c.fillStyle = '#05020a'; c.beginPath(); c.moveTo(gx - gb / 2, gy - gb * 0.12); c.quadraticCurveTo(gx, gy + gb * 0.08, gx + gb / 2, gy - gb * 0.16); c.lineTo(gx + gb / 2 - 4, gy - gb * 0.1); c.quadraticCurveTo(gx, gy + gb * 0.02, gx - gb / 2 + 8, gy - gb * 0.06); c.fill();
    /* Pfähle mit Streifen */
    for (var p = 0; p < 4; p++) { var px = w * (0.08 + p * 0.28); for (var s = 0; s < 5; s++) { c.fillStyle = s % 2 ? '#f4e8d8' : '#3a6ad0'; c.fillRect(px, h * 0.62 + s * h * 0.05, 7, h * 0.05); } c.fillStyle = '#ffcf7a'; c.beginPath(); c.arc(px + 3.5, h * 0.615, 6, 0, 6.283); c.fill(); }
    bokeh(c, w, h, 18, ['#ffcf7a', '#ff9ac0', '#c08aff'], r, 0.3, 0.95, 1);
  },
  sterne: function (c, w, h, r) {
    himmel(c, w, h, [[0, '#02030c'], [0.5, '#0c1030'], [1, '#1a1440']]);
    /* Milchstraße */
    c.save(); c.translate(w / 2, h / 2); c.rotate(-0.5);
    c.fillStyle = lin(c, 0, -h * 0.18, 0, h * 0.18, [[0, 'rgba(160,140,255,0)'], [0.5, 'rgba(200,180,255,.22)'], [1, 'rgba(160,140,255,0)']]);
    c.fillRect(-w, -h * 0.18, w * 2, h * 0.36); c.restore();
    sterne(c, w, h, 420, r, 1, 0.8);
    sterne(c, w, h, 40, r, 1, 1.8);
    /* Ringplanet */
    var px = w * 0.8, py = h * 0.22, pr = Math.min(w, h) * 0.09;
    leuchten(c, px, py, pr * 2.4, '#b08aff', 0.3);
    c.fillStyle = rad(c, px - pr * 0.4, py - pr * 0.4, 0, pr * 1.3, [[0, '#ffe8c0'], [0.6, '#d08a5a'], [1, '#5a2a40']]); c.beginPath(); c.arc(px, py, pr, 0, 6.283); c.fill();
    c.strokeStyle = 'rgba(255,230,190,.7)'; c.lineWidth = pr * 0.12; c.beginPath(); c.ellipse(px, py, pr * 1.8, pr * 0.42, -0.3, 0, 6.283); c.stroke();
    /* Sternschnuppen */
    for (var i = 0; i < 3; i++) { var sx = r() * w, sy = r() * h * 0.5, L = 60 + r() * 80; c.strokeStyle = lin(c, sx, sy, sx + L, sy + L * 0.4, [[0, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,.85)']]); c.lineWidth = 2; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + L, sy + L * 0.4); c.stroke(); }
    bokeh(c, w, h, 14, ['#cfe0ff', '#b08aff'], r, 0.5, 1, 1.2);
  }
};

/* Saal-Hintergrund malen (einmal je Größe/Saal) */
function maleSaal(cv, id, w, h) {
  var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
  var c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  var r = rng(id.length * 977 + 31);
  (SZENE[id] || SZENE.salon)(c, w, h, r);
  /* sanfte Vignette */
  c.fillStyle = rad(c, w / 2, h * 0.45, Math.min(w, h) * 0.3, Math.max(w, h) * 0.75, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.45)']]);
  c.fillRect(0, 0, w, h);
  rauschen(c, w, h);
}
/* kleines Vorschaubild eines Saals als Daten-URL (für die Reise-Karte) */
var VORSCHAU = {};
function saalBild(id, w, h) {
  var k = id + w + 'x' + h; if (VORSCHAU[k]) return VORSCHAU[k];
  var cv = document.createElement('canvas'); maleSaal(cv, id, w, h);
  try { VORSCHAU[k] = cv.toDataURL('image/jpeg', 0.82); } catch (e) { VORSCHAU[k] = ''; }
  return VORSCHAU[k];
}

/* ───── Kugel malen (Canvas) ───── */
function kugel(c, x, y, r, f, mitPunkt) {
  c.fillStyle = rad(c, x - r * 0.35, y - r * 0.4, r * 0.05, r * 1.15, [[0, '#ffffff'], [0.16, f.h], [0.55, f.k], [1, f.d]]);
  c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill();
  if (mitPunkt) { c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.arc(x + r * 0.08, y + r * 0.06, r * 0.42, 0, 6.283); c.fill(); }
}

/* ───── Die Ziehungstrommel ───── */
function Trommel(cv) {
  this.cv = cv; this.c = cv.getContext('2d'); this.w = 0; this.h = 0;
  this.kugeln = []; this.misch = 0; this.ruhe = 0; this.raus = null;
  var r = rng(4242);
  for (var i = 0; i < 20; i++) this.kugeln.push({ x: (r() - 0.5) * 0.6, y: 0.2 + r() * 0.4, vx: 0, vy: 0, f: i % 5, z: r() });
}
Trommel.prototype.groesse = function (w, h) {
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  this.w = w; this.h = h; this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
  this.c.setTransform(dpr, 0, 0, dpr, 0, 0);
  this.male();
};
/* mischen: Luft von unten wirbelt die Kugeln */
Trommel.prototype.mische = function (sek) { this.misch = Math.max(this.misch, sek || 0.9); this.ruhe = 0; };
Trommel.prototype.aktiv = function () { return this.misch > 0 || this.ruhe < 1.4; };
Trommel.prototype.schritt = function (dt) {
  var K = this.kugeln, kr = 0.105, R = 1 - kr, i, j, k;
  this.misch = Math.max(0, this.misch - dt);
  if (!this.misch) this.ruhe += dt;
  var n = Math.max(1, Math.ceil(dt / 0.012)), d = dt / n;
  for (var s = 0; s < n; s++) {
    for (i = 0; i < K.length; i++) {
      k = K[i];
      k.vy += 2.6 * d;
      if (this.misch > 0 && k.y > 0.2) { k.vy -= (5.5 + Math.random() * 6) * d; k.vx += (Math.random() - 0.5) * 9 * d; }
      k.vx *= 1 - 0.6 * d; k.vy *= 1 - 0.25 * d;
      k.x += k.vx * d; k.y += k.vy * d;
      var dist = Math.sqrt(k.x * k.x + k.y * k.y);
      if (dist > R) { var nx = k.x / dist, ny = k.y / dist, vn = k.vx * nx + k.vy * ny; k.x = nx * R; k.y = ny * R; if (vn > 0) { k.vx -= 1.6 * vn * nx; k.vy -= 1.6 * vn * ny; } k.vx *= 0.92; k.vy *= 0.92; }
    }
    for (i = 0; i < K.length; i++) for (j = i + 1; j < K.length; j++) {
      var a = K[i], b = K[j], dx = b.x - a.x, dy = b.y - a.y, dd = dx * dx + dy * dy, min = kr * 2;
      if (dd < min * min && dd > 1e-6) {
        var l = Math.sqrt(dd), ov = (min - l) / 2, ux = dx / l, uy = dy / l;
        a.x -= ux * ov; a.y -= uy * ov; b.x += ux * ov; b.y += uy * ov;
        var rv = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
        if (rv < 0) { var im = -rv * 0.85; a.vx -= im * ux; a.vy -= im * uy; b.vx += im * ux; b.vy += im * uy; }
      }
    }
  }
  this.male();
};
Trommel.prototype.male = function () {
  var c = this.c, w = this.w, h = this.h; if (!w) return;
  c.clearRect(0, 0, w, h);
  var cx = w / 2, cy = h * 0.44, R = Math.min(w * 0.46, h * 0.4);
  var messing = lin(c, cx - R * 0.5, 0, cx + R * 0.5, 0, [[0, '#5a3a06'], [0.3, '#ffeeb0'], [0.55, '#d9a43a'], [0.8, '#a06a14'], [1, '#4a3004']]);
  /* Schatten am Boden */
  c.fillStyle = rad(c, cx, h * 0.95, 0, R * 0.9, [[0, 'rgba(0,0,0,.45)'], [1, 'rgba(0,0,0,0)']]);
  c.beginPath(); c.ellipse(cx, h * 0.95, R * 0.9, R * 0.16, 0, 0, 6.283); c.fill();
  /* Messing-Ständer mit Bändern */
  c.fillStyle = messing;
  c.beginPath(); c.moveTo(cx - R * 0.15, cy + R * 0.88); c.lineTo(cx + R * 0.15, cy + R * 0.88); c.lineTo(cx + R * 0.36, h * 0.9); c.lineTo(cx - R * 0.36, h * 0.9); c.closePath(); c.fill();
  c.fillStyle = 'rgba(60,30,0,.45)';
  c.fillRect(cx - R * 0.22, cy + R * 0.98 + (h * 0.9 - cy - R) * 0.2, R * 0.44, Math.max(1.5, R * 0.035));
  c.fillRect(cx - R * 0.3, cy + R * 0.98 + (h * 0.9 - cy - R) * 0.62, R * 0.6, Math.max(1.5, R * 0.035));
  c.fillStyle = lin(c, 0, h * 0.86, 0, h * 0.98, [[0, '#fff3c0'], [0.35, '#e0a83c'], [0.75, '#8a5a10'], [1, '#4a3004']]);
  c.beginPath(); c.ellipse(cx, h * 0.915, R * 0.74, R * 0.13, 0, 0, 6.283); c.fill();
  c.strokeStyle = 'rgba(255,245,200,.65)'; c.lineWidth = 1; c.beginPath(); c.ellipse(cx, h * 0.905, R * 0.66, R * 0.09, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
  /* Glaskugel: Rückseite, Rand heller (Fresnel) */
  c.fillStyle = rad(c, cx, cy, R * 0.15, R, [[0, 'rgba(255,240,220,.05)'], [0.72, 'rgba(255,255,255,.07)'], [0.93, 'rgba(255,255,255,.2)'], [1, 'rgba(255,255,255,.38)']]);
  c.beginPath(); c.arc(cx, cy, R, 0, 6.283); c.fill();
  /* Kugeln (hinten kleiner und dunkler) */
  var K = this.kugeln.slice().sort(function (a, b) { return a.z - b.z; });
  for (var i = 0; i < K.length; i++) {
    var k = K[i], s = 0.8 + k.z * 0.3, kr = R * 0.105 * s;
    c.globalAlpha = 0.65 + k.z * 0.35;
    kugel(c, cx + k.x * R * 0.98, cy + k.y * R * 0.98, kr, KFARBE[k.f], true);
  }
  c.globalAlpha = 1;
  /* Glas vorne: Glanz und Rand */
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.arc(cx, cy, R, 0, 6.283); c.stroke();
  c.fillStyle = rad(c, cx - R * 0.42, cy - R * 0.48, 0, R * 0.55, [[0, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]);
  c.beginPath(); c.ellipse(cx - R * 0.38, cy - R * 0.45, R * 0.36, R * 0.2, -0.6, 0, 6.283); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = R * 0.05; c.beginPath(); c.arc(cx, cy, R * 0.86, 0.3, 1.1); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = R * 0.035; c.beginPath(); c.arc(cx, cy, R * 0.9, 3.5, 3.9); c.stroke();
  /* Goldring um die Mitte */
  c.strokeStyle = lin(c, cx - R, 0, cx + R, 0, [[0, '#6e4a0c'], [0.3, '#ffe9a6'], [0.55, '#d9a43a'], [1, '#6e4a0c']]);
  c.lineWidth = Math.max(2.5, R * 0.07);
  c.beginPath(); c.ellipse(cx, cy, R, R * 0.16, 0, 0, Math.PI); c.stroke();
  /* Öffnung oben */
  c.fillStyle = lin(c, cx - R * 0.2, 0, cx + R * 0.2, 0, [[0, '#6e4a0c'], [0.5, '#ffe9a6'], [1, '#6e4a0c']]);
  c.fillRect(cx - R * 0.16, cy - R - R * 0.1, R * 0.32, R * 0.16);
};
/* Wo kommt die Kugel heraus (für die Flug-Animation zur Anzeige) */
Trommel.prototype.ausgang = function () { var R = Math.min(this.w * 0.46, this.h * 0.4); return { x: this.w / 2, y: this.h * 0.44 - R - R * 0.05 }; };

/* ───── Konfetti, Funken, Sterne ───── */
function Jubel(cv) { this.cv = cv; this.c = cv.getContext('2d'); this.t = []; this.w = 0; this.h = 0; }
Jubel.prototype.groesse = function (w, h) {
  var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  this.w = w; this.h = h; this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); this.c.setTransform(dpr, 0, 0, dpr, 0, 0);
};
var KONF = ['#ffd24a', '#ff4d6d', '#4dc3ff', '#7dff8a', '#c58bff', '#ffffff', '#ff9a3a'];
Jubel.prototype.konfetti = function (x, y, n, kraft) {
  for (var i = 0; i < n; i++) {
    var a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = (260 + Math.random() * 420) * (kraft || 1);
    this.t.push({ art: 'k', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14, s: 5 + Math.random() * 6, f: KONF[i % KONF.length], l: 2.2 + Math.random() * 1.2 });
  }
};
Jubel.prototype.regen = function (n) {
  for (var i = 0; i < n; i++) this.t.push({ art: 'k', x: Math.random() * this.w, y: -20 - Math.random() * this.h * 0.4, vx: (Math.random() - 0.5) * 60, vy: 60 + Math.random() * 120, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, s: 5 + Math.random() * 6, f: KONF[i % KONF.length], l: 3.2 + Math.random() });
};
Jubel.prototype.funken = function (x, y, n, farbe) {
  for (var i = 0; i < n; i++) {
    var a = Math.random() * 6.283, v = 60 + Math.random() * 200;
    this.t.push({ art: 'f', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: 1.5 + Math.random() * 2.5, f: farbe || '#ffe08a', l: 0.5 + Math.random() * 0.5, l0: 1 });
  }
};
/* Glitzer-Sterne (fliegen auf, drehen sich, fallen sanft) */
var STERNF = ['#ffe066', '#fff6c8', '#ffb84a', '#ff8fb0', '#9fd8ff', '#b7ff9a'];
Jubel.prototype.sterne = function (x, y, n, kraft) {
  for (var i = 0; i < n; i++) {
    var a = Math.random() * 6.283, v = (120 + Math.random() * 320) * (kraft || 1);
    this.t.push({ art: 's', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120 * (kraft || 1), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 9, s: 5 + Math.random() * 7, f: STERNF[i % STERNF.length], l: 0.8 + Math.random() * 0.6 });
  }
};
function sternPfad(c, r) {
  c.beginPath();
  for (var q = 0; q < 10; q++) { var a = -Math.PI / 2 + q * Math.PI / 5, rr = q % 2 ? r * 0.46 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  c.closePath();
}
Jubel.prototype.aktiv = function () { return this.t.length > 0; };
Jubel.prototype.schritt = function (dt) {
  var c = this.c; c.clearRect(0, 0, this.w, this.h);
  for (var i = 0; i < this.t.length; i++) {
    var p = this.t[i];
    p.l -= dt; if (p.l <= 0 || p.y > this.h + 30) { this.t.splice(i--, 1); continue; }
    if (p.art === 'k') {
      p.vy += 520 * dt; p.vx *= 1 - 1.6 * dt; p.vy *= 1 - 1.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(1, Math.abs(Math.cos(p.rot * 1.3)) * 0.8 + 0.2);
      c.globalAlpha = Math.min(1, p.l * 2); c.fillStyle = p.f; c.fillRect(-p.s / 2, -p.s * 0.32, p.s, p.s * 0.64); c.restore();
    } else if (p.art === 's') {
      p.vy += 380 * dt; p.vx *= 1 - 1.8 * dt; p.vy *= 1 - 1.4 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      var al = Math.min(1, p.l * 2.2);
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
      c.globalAlpha = al * 0.35; c.fillStyle = p.f; c.beginPath(); c.arc(0, 0, p.s * 1.9, 0, 6.283); c.fill();
      c.globalAlpha = al; sternPfad(c, p.s); c.fill();
      c.fillStyle = '#fff'; c.globalAlpha = al * 0.7; sternPfad(c, p.s * 0.42); c.fill();
      c.restore();
    } else {
      p.vy += 160 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      c.globalAlpha = Math.min(1, p.l * 2); c.fillStyle = p.f; c.beginPath(); c.arc(p.x, p.y, p.s, 0, 6.283); c.fill();
      c.globalAlpha = Math.min(1, p.l * 2) * 0.35; c.beginPath(); c.arc(p.x, p.y, p.s * 3, 0, 6.283); c.fill();
    }
  }
  c.globalAlpha = 1;
};

/* ───── Stempel-Formen (SVG) ───── */
var FORM = {
  kreis: '<circle cx="50" cy="50" r="44"/>',
  herz: '<path d="M50 88 C18 64 6 46 10 30 C14 14 34 8 50 26 C66 8 86 14 90 30 C94 46 82 64 50 88Z"/>',
  raute: '<path d="M50 4 L92 50 L50 96 L8 50Z"/>',
  stern: '<path d="M50 4 L62 36 L96 37 L69 58 L79 92 L50 72 L21 92 L31 58 L4 37 L38 36Z"/>',
  klee: '<circle cx="34" cy="34" r="21"/><circle cx="66" cy="34" r="21"/><circle cx="34" cy="66" r="21"/><circle cx="66" cy="66" r="21"/>',
  bluete: '<circle cx="50" cy="22" r="20"/><circle cx="77" cy="42" r="20"/><circle cx="66" cy="75" r="20"/><circle cx="34" cy="75" r="20"/><circle cx="23" cy="42" r="20"/><circle cx="50" cy="50" r="18"/>',
  krone: '<path d="M8 80 L14 26 L34 50 L50 14 L66 50 L86 26 L92 80Z"/>',
  mond: '<path d="M62 6 A46 46 0 1 0 94 64 A36 36 0 1 1 62 6Z"/>',
  flocke: '<path d="M46 4h8v34l24-24 6 6-24 24h34v8H60l24 24-6 6-24-24v34h-8V62L22 86l-6-6 24-24H6v-8h34L16 24l6-6 24 24Z"/>',
  brillant: '<path d="M22 12 H78 L96 36 L50 94 L4 36Z"/>'
};
var stempelNr = 0;
function stempelSvg(st) {
  var id = 'bgS' + (++stempelNr), c = st.c, bunt = c[1] === 'regenbogen';
  var mitte = bunt
    ? '<stop offset=".2" stop-color="#ff5a7a"/><stop offset=".4" stop-color="#ffb84a"/><stop offset=".55" stop-color="#ffe85a"/><stop offset=".7" stop-color="#5ad07a"/><stop offset=".85" stop-color="#5a9aff"/>'
    : '<stop offset=".5" stop-color="' + c[1] + '"/>';
  var spritzer = bunt ? '#ff5a7a' : c[1];
  /* Tinte: leicht durchscheinend, unregelmäßiger Rand, ein paar Spritzer */
  var form = st.f === 'kreis' ? '<path d="' + KLECKS + '"/>' : (FORM[st.f] || FORM.kreis);
  return '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="' + id + '" cx=".4" cy=".36" r=".72"><stop offset="0" stop-color="' + c[0] + '"/>' + mitte +
    '<stop offset="1" stop-color="' + c[2] + '"/></radialGradient></defs>' +
    '<g fill="' + spritzer + '" opacity=".75"><circle cx="92" cy="13" r="4.5"/><circle cx="101" cy="25" r="2.3"/><circle cx="8" cy="91" r="3.4"/><circle cx="-1" cy="80" r="1.8"/></g>' +
    '<g fill="url(#' + id + ')" stroke="' + c[2] + '" stroke-width="3" stroke-opacity=".5" opacity=".86">' + form + '</g>' +
    (st.f === 'kreis' ? '<circle cx="50" cy="50" r="31" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="3"/>' : '') +
    '<ellipse cx="36" cy="27" rx="14" ry="7" fill="#fff" opacity=".42" transform="rotate(-25 36 27)"/></svg>';
}
var KLECKS = 'M50 5C67 4 90 17 94 40C98 63 84 88 60 94C38 99 12 88 6 64C1 42 12 13 32 7C38 5 44 5 50 5Z';

/* Der Stempel selbst (Holzhals, Lackgriff und Sockel in der Stempelfarbe, goldene Ringe) – senkt sich beim Setzen aufs Feld */
function stemplerSvg(st) {
  var id = 'bgT' + (++stempelNr), c = st.c, bunt = c[1] === 'regenbogen';
  var m = bunt ? '#ff5a7a' : c[1], hell = c[0], dunkel = c[2];
  var lackQuer = bunt
    ? '<stop offset="0" stop-color="#7a1838"/><stop offset=".2" stop-color="#ff5a7a"/><stop offset=".38" stop-color="#ffb84a"/><stop offset=".5" stop-color="#fff2a0"/><stop offset=".62" stop-color="#5ad07a"/><stop offset=".8" stop-color="#5a9aff"/><stop offset="1" stop-color="#2a2a7a"/>'
    : '<stop offset="0" stop-color="' + dunkel + '"/><stop offset=".28" stop-color="' + m + '"/><stop offset=".44" stop-color="' + hell + '"/><stop offset=".62" stop-color="' + m + '"/><stop offset="1" stop-color="' + dunkel + '"/>';
  var form = FORM[st.f] || FORM.kreis;
  return '<svg viewBox="0 0 100 130" aria-hidden="true"><defs>' +
    '<radialGradient id="' + id + 'k" cx=".36" cy=".3" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".18" stop-color="' + hell + '"/><stop offset=".6" stop-color="' + m + '"/><stop offset="1" stop-color="' + dunkel + '"/></radialGradient>' +
    '<linearGradient id="' + id + 'h"><stop offset="0" stop-color="#4a2008"/><stop offset=".3" stop-color="#b8743c"/><stop offset=".45" stop-color="#f0c08a"/><stop offset=".7" stop-color="#9a5626"/><stop offset="1" stop-color="#3a1604"/></linearGradient>' +
    '<linearGradient id="' + id + 'g"><stop offset="0" stop-color="#6a3e04"/><stop offset=".35" stop-color="#f6d27a"/><stop offset=".5" stop-color="#fff6d0"/><stop offset=".7" stop-color="#d9a43a"/><stop offset="1" stop-color="#5a3404"/></linearGradient>' +
    '<linearGradient id="' + id + 's">' + lackQuer + '</linearGradient>' +
    '<linearGradient id="' + id + 'o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
    /* Gummiplatte mit Tinte */
    '<path d="M17 110 L17 118 A33 8 0 0 0 83 118 L83 110 Z" fill="' + dunkel + '"/>' +
    '<ellipse cx="50" cy="118" rx="33" ry="8" fill="' + m + '"/>' +
    /* Sockel */
    '<path d="M11 84 L11 110 A39 9.5 0 0 0 89 110 L89 84 Z" fill="url(#' + id + 's)"/>' +
    '<path d="M11 106 L11 110 A39 9.5 0 0 0 89 110 L89 106 A39 9.5 0 0 1 11 106 Z" fill="url(#' + id + 'g)"/>' +
    '<g transform="translate(41 95) scale(.18)" fill="url(#' + id + 'g)" stroke="#5a3404" stroke-width="5">' + form + '</g>' +
    '<ellipse cx="50" cy="84" rx="39" ry="9.5" fill="url(#' + id + 'k)" stroke="url(#' + id + 'g)" stroke-width="2.2"/>' +
    '<ellipse cx="50" cy="83" rx="30" ry="6" fill="url(#' + id + 'o)" opacity=".7"/>' +
    /* Hals aus Holz mit Goldring */
    '<path d="M43 36 L57 36 L61 80 Q50 85 39 80 Z" fill="url(#' + id + 'h)"/>' +
    '<path d="M39 70 L61 70 L61.6 76 Q50 81 38.4 76 Z" fill="url(#' + id + 'g)"/>' +
    '<ellipse cx="50" cy="70" rx="11" ry="3" fill="#fff3c4" opacity=".55"/>' +
    /* Griffkugel aus Lack */
    '<circle cx="50" cy="22" r="20" fill="url(#' + id + 'k)"/>' +
    '<ellipse cx="50" cy="40" rx="9" ry="2.6" fill="url(#' + id + 'g)"/>' +
    '<ellipse cx="42" cy="13" rx="8" ry="4.6" fill="#fff" opacity=".75" transform="rotate(-28 42 13)"/>' +
    '<circle cx="58" cy="31" r="2.2" fill="#fff" opacity=".35"/></svg>';
}

/* ───── Rutsch-Omas: drei eigene Damen, sitzend, Blick nach links (Fahrtrichtung).
   Wichtig: Arme bleiben unten – die Hand liegt hinten an der Rutsche (nie erhobener Arm). ───── */
var OMAS = [
  { kleid: ['#ffb3c9', '#ec5a8c', '#9a2452'], haar: '#eceaf2', haarD: '#b9b4c6', haut: '#ffdcc6', schuh: '#7a2448', schal: '#ffd84a', extra: 'brille' },
  { kleid: ['#b6dcff', '#4a8ee6', '#1f4a8e'], haar: '#f6f2ea', haarD: '#c9c2b2', haut: '#f8d2b8', schuh: '#24345e', schal: '#ff8a5a', extra: 'perlen' },
  { kleid: ['#dcc2ff', '#9a62e6', '#52288e'], haar: '#dedad2', haarD: '#aba59a', haut: '#ffe0cc', schuh: '#4a2468', schal: '#7ee0b0', extra: 'hut' }
];
var omaNr = 0;
function omaSvg(v) {
  var o = OMAS[((v % OMAS.length) + OMAS.length) % OMAS.length], id = 'bgO' + (++omaNr), k = o.kleid;
  var s = '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + k[0] + '"/><stop offset=".55" stop-color="' + k[1] + '"/><stop offset="1" stop-color="' + k[2] + '"/></linearGradient></defs>';
  s += '<ellipse cx="0" cy="3" rx="28" ry="4.5" fill="#000" opacity=".22"/>';
  /* Schal weht nach hinten */
  s += '<path d="M3 -41C15 -45 21 -36 33 -42C39 -45 44 -40 51 -44L48 -35C42 -31 36 -37 29 -32C20 -26 11 -33 3 -32Z" fill="' + o.schal + '" stroke="rgba(0,0,0,.25)" stroke-width="1.2"/>';
  /* hinteres Bein */
  s += '<path d="M-22 -9L-40 -2" stroke="#d8b8a4" stroke-width="7" stroke-linecap="round"/><ellipse cx="-43" cy="-2" rx="6.5" ry="4" fill="' + o.schuh + '"/>';
  /* Oberkörper (leicht zurückgelehnt) */
  s += '<path d="M-9 -3C-11 -18 -9 -32 -3 -40C1 -45 10 -45 13 -40C17 -31 17 -16 13 -2Z" fill="url(#' + id + ')" stroke="' + k[2] + '" stroke-width="1.4"/>';
  s += '<path d="M-4 -36C-7 -28 -7 -18 -5 -8" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".35"/>';
  /* Rock über den Knien */
  s += '<path d="M13 -1C3 -15 -15 -19 -29 -15C-32 -11 -32 -5 -27 -1C-14 1 0 3 13 2Z" fill="url(#' + id + ')" stroke="' + k[2] + '" stroke-width="1.4"/>';
  s += '<path d="M-27 -6C-18 -3 -6 -2 6 -2" stroke="' + k[2] + '" stroke-width="1" fill="none" opacity=".5"/>';
  /* vorderes Bein + Schuh */
  s += '<path d="M-26 -12L-45 -8" stroke="#ecccb8" stroke-width="7.5" stroke-linecap="round"/><ellipse cx="-48" cy="-8" rx="7" ry="4.3" fill="' + o.schuh + '"/><ellipse cx="-50" cy="-9.5" rx="2.6" ry="1.2" fill="#fff" opacity=".45"/>';
  /* Arm bleibt unten: Schulter → Ellbogen → Hand hinten an der Rutsche */
  s += '<path d="M7 -36C11 -28 12 -20 15 -8" stroke="' + k[1] + '" stroke-width="7.5" stroke-linecap="round" fill="none"/><circle cx="15.5" cy="-6" r="3.8" fill="' + o.haut + '"/>';
  /* Hals + Kopf */
  s += '<rect x="-1" y="-47" width="7" height="8" rx="3" fill="' + o.haut + '"/>';
  if (o.extra === 'perlen') s += '<g fill="#fff" stroke="#c9c2b2" stroke-width=".6"><circle cx="-3" cy="-41" r="1.7"/><circle cx="0.5" cy="-40" r="1.7"/><circle cx="4" cy="-40" r="1.7"/><circle cx="7.5" cy="-41" r="1.7"/></g>';
  s += '<circle cx="2" cy="-55" r="12.5" fill="' + o.haut + '"/>';
  /* Haare + Dutt */
  s += '<circle cx="14" cy="-67" r="6.5" fill="' + o.haar + '" stroke="' + o.haarD + '" stroke-width="1"/>';
  s += '<path d="M-10 -59C-9 -70 5 -73 13 -65C17 -59 16 -51 13 -46C11 -53 6 -58 -3 -60C-6 -59 -8 -58 -10 -59Z" fill="' + o.haar + '" stroke="' + o.haarD + '" stroke-width="1"/>';
  s += '<path d="M-4 -66C1 -69 7 -68 10 -64" stroke="' + o.haarD + '" stroke-width="1" fill="none"/>';
  /* Ohr (+ Perle) */
  s += '<ellipse cx="7" cy="-54" rx="2.4" ry="3.2" fill="#f0bca0"/>';
  if (o.extra === 'perlen') s += '<circle cx="7.2" cy="-50" r="1.6" fill="#fff" stroke="#c9c2b2" stroke-width=".5"/>';
  /* Gesicht: Nase, Wange, Lächeln, Auge */
  s += '<path d="M-10 -57C-14 -55 -13 -52 -10 -51" fill="#f6c4a8" stroke="#e0a080" stroke-width=".8"/>';
  s += '<circle cx="-4" cy="-50" r="3.2" fill="#ff8fa3" opacity=".55"/>';
  s += '<path d="M-9 -47.5C-7 -45 -4 -45 -2 -47" stroke="#9a3a3a" stroke-width="1.5" fill="none" stroke-linecap="round"/>';
  s += '<path d="M-7 -57.5C-6 -59 -4 -59 -3 -57.5" stroke="#4a2a2a" stroke-width="1.5" fill="none" stroke-linecap="round"/>';
  if (o.extra !== 'hut') s += '<circle cx="-5" cy="-57" r="4.6" fill="rgba(255,255,255,.22)" stroke="#7a4a3a" stroke-width="1.5"/><path d="M-0.5 -57.5L6 -56" stroke="#7a4a3a" stroke-width="1.3"/>';
  /* Sonnenhut mit wehendem Band */
  if (o.extra === 'hut') {
    s += '<path d="M8 -66C16 -64 22 -70 30 -66C26 -62 18 -60 10 -62Z" fill="#ff6a8a"/>';
    s += '<ellipse cx="2" cy="-65" rx="19" ry="4.2" fill="#ffe7a8" stroke="#c9963a" stroke-width="1.2"/>';
    s += '<path d="M-9 -66C-9 -76 13 -77 13 -66Z" fill="#ffe7a8" stroke="#c9963a" stroke-width="1.2"/>';
    s += '<path d="M-9 -67.5C-2 -66 6 -66 13 -67.5" stroke="#ff6a8a" stroke-width="3"/><circle cx="-6" cy="-69" r="2.6" fill="#ff9ab8"/><circle cx="-6" cy="-69" r="1" fill="#ffe066"/>';
  }
  return s;
}

/* ───── Kupfertopf fürs Kochen (Dampf und Blasen bewegt das CSS) ───── */
function topfSvg() {
  var henkel = function (d) { return '<path d="' + d + '" fill="none" stroke="#4a1404" stroke-width="10" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="url(#bgTopfR)" stroke-width="5.5" stroke-linecap="round"/>'; };
  return '<svg viewBox="0 0 180 150" aria-hidden="true"><defs>' +
    '<linearGradient id="bgTopfK" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#6a2208"/><stop offset=".22" stop-color="#d8743c"/><stop offset=".42" stop-color="#ffc8a0"/><stop offset=".62" stop-color="#c25a26"/><stop offset="1" stop-color="#4a1404"/></linearGradient>' +
    '<linearGradient id="bgTopfR" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff4c0"/><stop offset=".5" stop-color="#e8a83a"/><stop offset="1" stop-color="#8a5208"/></linearGradient>' +
    '<radialGradient id="bgTopfS" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#fff0b0"/><stop offset=".6" stop-color="#f2b04a"/><stop offset="1" stop-color="#b8661a"/></radialGradient></defs>' +
    '<ellipse cx="90" cy="143" rx="72" ry="7" fill="rgba(0,0,0,.45)"/>' +
    henkel('M26 64c-16 0-18 20 0 20') + henkel('M154 64c16 0 18 20 0 20') +
    '<path d="M24 54H156V112a28 28 0 0 1-28 28H52a28 28 0 0 1-28-28Z" fill="url(#bgTopfK)" stroke="#3a1004" stroke-width="3"/>' +
    '<path d="M40 70V114" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".28"/><path d="M54 74V104" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".2"/>' +
    '<path d="M24 96H156" stroke="#3a1004" stroke-width="2" opacity=".35"/>' +
    '<ellipse cx="90" cy="54" rx="71" ry="15" fill="url(#bgTopfR)" stroke="#6a3a04" stroke-width="3"/>' +
    '<ellipse cx="90" cy="56" rx="61" ry="10" fill="url(#bgTopfS)"/>' +
    '<g class="bg-blasen" fill="#fff6d0" stroke="#d89a3a" stroke-width="1.2"><circle cx="64" cy="56" r="5"/><circle cx="94" cy="53" r="4"/><circle cx="117" cy="57" r="5.5"/><circle cx="80" cy="59" r="3"/></g>' +
    '<g class="bg-dampf" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"><path d="M62 38c-8-10 8-14 0-26"/><path d="M90 34c-8-10 8-14 0-26"/><path d="M118 38c-8-10 8-14 0-26"/></g>' +
    '</svg>';
}

BG.welt = { KFARBE: KFARBE, GOLD: GOLD, FARBWELT: FARBWELT, maleSaal: maleSaal, saalBild: saalBild, Trommel: Trommel, Jubel: Jubel, stempelSvg: stempelSvg, stemplerSvg: stemplerSvg, kugel: kugel, topfSvg: topfSvg, omaSvg: omaSvg, OMA_ZAHL: OMAS.length };
})();
/* 🎱 Bingo-Gala – Teil 3: Töne und Ansagen
   Alle Klänge werden selbst erzeugt (keine Dateien). Die Kugel-Ansage („B 12“) kommt aus Teil 6
   (bingo-stimme.js, Männerstimme Thorsten, wird bei Bedarf nachgeladen); fehlt der, spricht das Gerät selbst
   (am liebsten mit einer Männerstimme) – gibt es gar keine Sprachausgabe, bleibt es einfach still. */
(function () {
'use strict';
var BG = window.BingoGala = window.BingoGala || {};

function Ton() {
  this.an = true; this.sprechen = true; this.A = null; this.zeit = {}; this.rausch = null; this._v = undefined;
  /* Stimmen laden manche Browser erst nach und nach – dann neu aussuchen */
  var self = this;
  try {
    if (window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener('voiceschanged', function () { self._v = undefined; self._mann = false; });
    }
  } catch (e) {}
}
Ton.prototype.ac = function () {
  if (!this.A) {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    var A = this.A = new AC();
    this.komp = A.createDynamicsCompressor(); this.komp.threshold.value = -16; this.komp.ratio.value = 5;
    this.haupt = A.createGain(); this.haupt.gain.value = 0.85;
    this.haupt.connect(this.komp); this.komp.connect(A.destination);
    var n = A.sampleRate, b = A.createBuffer(1, n, n), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.rausch = b;
  }
  if (this.A.state === 'suspended') try { this.A.resume(); } catch (e) {}
  return this.A;
};
Ton.prototype.entsperren = function () { if (this.an) this.ac(); };
Ton.prototype.darf = function (k, ab) { var t = this.A.currentTime; if (this.zeit[k] && t - this.zeit[k] < ab) return false; this.zeit[k] = t; return true; };
Ton.prototype.osz = function (typ, f0, f1, t0, dauer, laut) {
  var A = this.A, o = A.createOscillator(), g = A.createGain();
  o.type = typ; o.frequency.setValueAtTime(f0, t0); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dauer);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut, t0 + Math.min(0.012, dauer * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
  o.connect(g); g.connect(this.haupt); o.start(t0); o.stop(t0 + dauer + 0.02);
};
Ton.prototype.krach = function (t0, dauer, laut, typ, f0, f1, q) {
  var A = this.A, s = A.createBufferSource(), fl = A.createBiquadFilter(), g = A.createGain();
  s.buffer = this.rausch; s.loop = true;
  fl.type = typ || 'bandpass'; fl.frequency.setValueAtTime(f0, t0); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t0 + dauer); fl.Q.value = q || 1;
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
  s.connect(fl); fl.connect(g); g.connect(this.haupt); s.start(t0, Math.random() * 0.5); s.stop(t0 + dauer + 0.02);
};
Ton.prototype.noten = function (N, typ, laut, t0) {
  var self = this; t0 = t0 == null ? this.A.currentTime : t0;
  N.forEach(function (n) { self.osz(typ || 'triangle', n[0], n[0], t0 + n[1], n[2], laut || 0.08); self.osz('sine', n[0] * 2, n[0] * 2, t0 + n[1], n[2] * 0.7, (laut || 0.08) * 0.22); });
};
/* aufsteigende Tonleiter für Stempel-Serien (wie Kaskaden in Bonbon-Spielen) */
var SERIE_NOTEN = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760, 2093];
Ton.prototype.spiel = function (art, stufe) {
  if (!this.an) return;
  var A = this.ac(); if (!A) return;
  var t = A.currentTime, i, f;
  try {
    switch (art) {
      case 'mischen': if (!this.darf('mi', 0.4)) return; this.krach(t, 0.75, 0.05, 'bandpass', 700, 1500, 0.8); for (i = 0; i < 6; i++) { f = 1400 + Math.random() * 900; this.osz('sine', f, f * 0.9, t + 0.05 + i * 0.1, 0.03, 0.02); } break;
      case 'kugel': this.osz('sine', 520, 980, t, 0.12, 0.09); this.osz('triangle', 1960, 1960, t + 0.08, 0.18, 0.035); break;
      case 'gold': this.noten([[1047, 0, 0.1], [1319, 0.07, 0.1], [1568, 0.14, 0.1], [2093, 0.21, 0.35]], 'sine', 0.06); break;
      case 'stempel':
        if (!this.darf('st', 0.03)) return; this.osz('sine', 220, 95, t, 0.12, 0.2); this.krach(t, 0.05, 0.05, 'lowpass', 1800, 400, 0.7);
        if (stufe >= 2) { f = SERIE_NOTEN[Math.min(SERIE_NOTEN.length - 1, stufe - 2)]; this.noten([[f, 0.03, 0.16]], 'sine', 0.045); }
        break;
      /* Lob-Wort: funkelnder Glitzer-Lauf */
      case 'lob': if (!this.darf('lob', 0.4)) return; this.noten([[1568, 0, 0.08], [2093, 0.06, 0.08], [2637, 0.12, 0.1], [3136, 0.18, 0.3]], 'sine', 0.05); this.krach(t + 0.05, 0.4, 0.02, 'highpass', 6000, 9000, 0.7); break;
      /* Rutschpfeife: hoch und wieder runter, mit leichtem Zittern */
      case 'rutsche': {
        if (!this.darf('ru', 0.25)) return;
        var A2 = this.A, o = A2.createOscillator(), g = A2.createGain(), lfo = A2.createOscillator(), lg = A2.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(700, t); o.frequency.exponentialRampToValueAtTime(1500, t + 0.32); o.frequency.exponentialRampToValueAtTime(420, t + 1.05);
        lfo.frequency.value = 9; lg.gain.value = 18; lfo.connect(lg); lg.connect(o.frequency);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.06); g.gain.setValueAtTime(0.05, t + 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
        o.connect(g); g.connect(this.haupt); o.start(t); lfo.start(t); o.stop(t + 1.15); lfo.stop(t + 1.15);
        break;
      }
      /* Landung unten: weiches „Plopp“ */
      case 'plopp': if (!this.darf('pl', 0.15)) return; this.osz('sine', 180, 520, t, 0.09, 0.12); this.osz('triangle', 900, 1400, t + 0.05, 0.08, 0.03); break;
      case 'nein': if (!this.darf('nein', 0.2)) return; this.osz('triangle', 230, 190, t, 0.16, 0.06); break;
      case 'fast': if (!this.darf('fast', 0.5)) return; this.noten([[880, 0, 0.08], [1175, 0.08, 0.16]], 'sine', 0.05); break;
      case 'bereit': if (!this.darf('ber', 0.6)) return; this.noten([[784, 0, 0.1], [988, 0.09, 0.1], [1175, 0.18, 0.1], [1568, 0.27, 0.3]], 'triangle', 0.07); break;
      case 'bingo':
        this.noten([[523, 0, 0.14], [659, 0.12, 0.14], [784, 0.24, 0.14], [1047, 0.36, 0.26], [784, 0.62, 0.12], [1047, 0.74, 0.6]], 'triangle', 0.12);
        this.noten([[262, 0, 0.5], [392, 0.36, 0.5], [523, 0.74, 0.7]], 'sine', 0.09);
        this.krach(t + 0.74, 0.9, 0.04, 'highpass', 5000, 8000, 0.7);
        break;
      case 'gegner': this.noten([[659, 0, 0.12], [523, 0.12, 0.22]], 'sine', 0.05); break;
      case 'zuSpaet': this.noten([[392, 0, 0.18], [311, 0.18, 0.3]], 'triangle', 0.07); break;
      case 'muenze': if (!this.darf('mu', 0.05)) return; this.noten([[1976, 0, 0.06], [2637, 0.05, 0.18]], 'square', 0.022); break;
      case 'geschenk': this.krach(t, 0.25, 0.05, 'bandpass', 1500, 5000, 1.4); this.noten([[880, 0.05, 0.1], [1109, 0.13, 0.1], [1319, 0.21, 0.1], [1760, 0.29, 0.32]], 'sine', 0.07); break;
      case 'schluessel': this.osz('triangle', 2400, 2200, t, 0.12, 0.05); this.osz('triangle', 3100, 2900, t + 0.06, 0.18, 0.04); break;
      case 'blitz': if (!this.darf('bl', 0.1)) return; this.osz('sawtooth', 600, 1800, t, 0.12, 0.03); this.noten([[1568, 0.08, 0.14]], 'sine', 0.05); break;
      case 'joker': this.krach(t, 0.5, 0.06, 'bandpass', 600, 4000, 1.2); this.noten([[659, 0.05, 0.1], [988, 0.13, 0.1], [1319, 0.21, 0.1], [1976, 0.29, 0.4]], 'sine', 0.08); break;
      case 'jokerBereit': if (!this.darf('jb', 0.5)) return; this.noten([[1319, 0, 0.1], [1760, 0.1, 0.25]], 'sine', 0.06); break;
      case 'sieg':
        this.noten([[523, 0, 0.16], [659, 0.15, 0.16], [784, 0.3, 0.16], [1047, 0.45, 0.3], [784, 0.75, 0.14], [1047, 0.9, 0.7]], 'triangle', 0.1);
        this.noten([[262, 0, 0.5], [392, 0.45, 0.5], [523, 0.9, 0.8]], 'sine', 0.08);
        break;
      case 'knapp': this.noten([[392, 0, 0.22], [349, 0.2, 0.22], [330, 0.4, 0.5]], 'triangle', 0.08); break;
      case 'stern': if (!this.darf('stern', 0.12)) return; this.noten([[1175, 0, 0.08], [1568, 0.06, 0.08], [2349, 0.12, 0.25]], 'triangle', 0.07); break;
      case 'truhe': this.krach(t, 0.3, 0.08, 'bandpass', 1000, 3500, 1.4); this.noten([[523, 0.15, 0.1], [784, 0.25, 0.1], [1047, 0.35, 0.1], [1568, 0.45, 0.45]], 'triangle', 0.08); break;
      case 'kauf': this.noten([[587, 0, 0.07], [880, 0.05, 0.14]], 'triangle', 0.08); break;
      case 'klick': this.osz('sine', 900, 700, t, 0.04, 0.035); break;
      case 'auf': this.osz('sine', 500, 900, t, 0.16, 0.04); break;
      /* Glücks-Walze: Klicker, die langsamer werden */
      case 'walze': { var tw = 0, d = 0.045; for (i = 0; i < 13; i++) { this.osz('triangle', 1700, 1500, t + tw, 0.03, 0.03); tw += d; d *= 1.17; } break; }
      /* Glücksrad: ein Stift klackt am Zeiger */
      case 'rad': if (!this.darf('rad', 0.03)) return; this.osz('square', 1300, 900, t, 0.025, 0.018); this.krach(t, 0.03, 0.03, 'highpass', 3000, 3000, 0.7); break;
      /* Zutat: ein weiches „Plopp“ mit hellem Glanz */
      case 'zutat': if (!this.darf('zu', 0.08)) return; this.osz('sine', 340, 720, t, 0.1, 0.09); this.noten([[1568, 0.07, 0.12]], 'sine', 0.04); break;
      /* Kochen: Blubbern im Topf, dann ein feines „Fertig“-Glöckchen */
      case 'kochen':
        for (i = 0; i < 14; i++) { f = 180 + Math.random() * 260; this.osz('sine', f, f * 1.8, t + 0.25 + i * 0.11 + Math.random() * 0.05, 0.07, 0.05); }
        this.krach(t + 0.2, 1.6, 0.025, 'lowpass', 600, 300, 0.8);
        this.noten([[1319, 1.85, 0.12], [1760, 1.95, 0.4]], 'sine', 0.06);
        break;
    }
  } catch (e) {}
};

/* Ansage der Kugel (Sprachausgabe des Geräts) */
/* Männerstimme bevorzugt (Wunsch): bekannte Namen von Windows, Edge, Apple und Android – Deutsch, Englisch, Spanisch.
   Die Sprache kommt von der Seite (<html lang="…">: Spiele-Ecke auf Englisch/Spanisch), sonst Deutsch. */
var SPR = String((document.documentElement && document.documentElement.lang) || 'de').slice(0, 2).toLowerCase();
if (!/^(de|en|es)$/.test(SPR)) SPR = 'de';
var MANN = /stefan|conrad|killian|florian|kasper|ralf|markus|yannick|viktor|martin|jonas|thomas|hans|bernd|klaus|christoph|david|mark\b|guy|ryan|george|james|daniel|alex\b|fred|aaron|arthur|oliver|eric|christopher|andrew|brian|roger|steffan|pablo|jorge|ra[uú]l|[aá]lvaro|diego|carlos|enrique|juan|antonio|gonzalo|jos[eé]|miguel|tom[aá]s|\bmale\b|männlich|masculin/i;
var FRAU = /hedda|katja|amala|elke|gisela|klarissa|louisa|maja|tanja|seraphina|anna|petra|helena|marlene|vicki|zira|hazel|susan|samantha|karen|moira|tessa|aria|jenny|libby|sonia|laura|elvira|paulina|m[oó]nica|luc[ií]a|dalia|sabina|female|weiblich|femenin/i;
Ton.prototype.stimme = function () {
  if (this._v) return this._v;
  try {
    var vs = window.speechSynthesis.getVoices() || [], sprache = new RegExp('^' + SPR + '(-|_|$)', 'i');
    var de = vs.filter(function (v) { return sprache.test(v.lang); });
    function name(v) { return (v.name || '') + ' ' + (v.voiceURI || ''); }
    var maenner = de.filter(function (v) { return MANN.test(name(v)) && !FRAU.test(name(v)); });
    /* „Natural“-Stimmen klingen am schönsten, danach die eingebauten */
    var gut = maenner.filter(function (v) { return /natural|neural|premium|enhanced/i.test(name(v)); });
    this._v = gut[0] || maenner.filter(function (v) { return v.localService; })[0] || maenner[0] || null;
    this._mann = !!this._v;
    if (!this._v) this._v = de.filter(function (v) { return !FRAU.test(name(v)) && v.localService; })[0] || de.filter(function (v) { return v.localService; })[0] || de[0] || null;
  } catch (e) { this._v = null; }
  return this._v;
};
Ton.prototype.sprichtMoeglich = function () { return !!(window.AudioContext || window.webkitAudioContext || (window.speechSynthesis && window.SpeechSynthesisUtterance)); };

/* Aufgenommene Ansagen (Thorsten, Teil 6) – die Datei wird erst beim ersten Bedarf nachgeladen */
var stimmeLaedt = false;
function stimmeUrl() {
  var s = document.querySelectorAll('script[src]');
  for (var i = s.length - 1; i >= 0; i--) {
    var src = s[i].getAttribute('src') || ''; if (/bingo-stimme/i.test(src)) continue;
    var m = /^(.*\/)?[^\/?]*bingo[^\/?]*\.js(\?.*)?$/i.exec(src);
    if (m) return (m[1] || '') + 'bingo-stimme' + (SPR === 'de' ? '' : '.' + SPR) + '.js';   /* je Sprache eine eigene Stimme */
  }
  return null;
}
Ton.prototype.stimmeLaden = function () {
  if (BG.STIMME || stimmeLaedt || BG.STIMME_URL === false) return;
  var url = BG.STIMME_URL || stimmeUrl(); if (!url) return;
  stimmeLaedt = true;
  var sc = document.createElement('script'); sc.src = url; sc.async = true;
  sc.onerror = function () { BG.STIMME_URL = false; };
  document.head.appendChild(sc);
};
Ton.prototype.clip = function (name, fertig) {
  var self = this; this.clips = this.clips || {};
  var c = this.clips[name];
  if (c && c.buf) return fertig(c.buf);
  if (c) { c.warte.push(fertig); return; }
  var b64 = BG.STIMME && BG.STIMME[name]; if (!b64 || !this.A) return fertig(null);
  c = this.clips[name] = { buf: null, warte: [fertig] };
  function gut(buf) { c.buf = buf; var w = c.warte; c.warte = []; w.forEach(function (f) { f(buf); }); }
  function schlecht() { if (self.clips[name] !== c) return; delete self.clips[name]; var w = c.warte; c.warte = []; w.forEach(function (f) { f(null); }); }
  try {
    var bin = atob(b64), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    var p = this.A.decodeAudioData(u.buffer, gut, schlecht);
    if (p && p.catch) p.catch(function () {});
  } catch (e) { schlecht(); }
};
Ton.prototype.stillClips = function () { (this.quellen || []).forEach(function (s) { try { s.stop(); } catch (e) {} }); this.quellen = []; };
Ton.prototype.ansage = function (text) {
  if (!this.an || !this.sprechen) return;
  var namen = String(text).split(/\s+[–-]\s+/).map(function (t) {
    t = t.trim(); var m = /^[BINGO]\s*(\d{1,2})$/.exec(t);
    return m ? 'k' + (+m[1]) : /^bingo!?$/i.test(t) ? 'bingo' : null;
  });
  var A = this.ac();
  if (A && BG.STIMME && namen.every(function (n) { return n && BG.STIMME[n]; })) { this.spieleClips(namen, text); return; }
  this.stimmeLaden();
  this.sprich(text);
};
Ton.prototype.spieleClips = function (namen, text) {
  var self = this, bufs = [], offen = namen.length, nr = this.ansageNr = (this.ansageNr || 0) + 1;
  this.stillClips(); try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
  namen.forEach(function (n, i) { self.clip(n, function (b) { bufs[i] = b; if (--offen === 0 && nr === self.ansageNr) los(); }); });
  function los() {
    if (!self.A || !self.an) return;
    if (bufs.some(function (b) { return !b; })) { self.sprich(text); return; }
    var t = self.A.currentTime + 0.03;
    bufs.forEach(function (b) {
      var s = self.A.createBufferSource(); s.buffer = b; s.connect(self.A.destination); s.start(t);
      t += b.duration + 0.25; self.quellen.push(s);
    });
  }
};
Ton.prototype.sprich = function (text) {
  if (!(window.speechSynthesis && window.SpeechSynthesisUtterance)) return;
  try {
    var s = window.speechSynthesis;
    if (s.speaking || s.pending) s.cancel();
    var u = new window.SpeechSynthesisUtterance(text);
    var v = this.stimme(); if (v) u.voice = v;
    /* gibt es keine Männerstimme, klingt die vorhandene etwas tiefer */
    u.lang = { de: 'es-ES', en: 'en-US', es: 'es-ES' }[SPR]; u.rate = 0.95; u.pitch = this._mann ? 1 : 0.7; u.volume = 1;
    s.speak(u);
  } catch (e) {}
};
Ton.prototype.still = function () { this.stillClips(); try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {} };
Ton.prototype.pause = function () { this.still(); if (this.A && this.A.state === 'running') try { this.A.suspend(); } catch (e) {} };
Ton.prototype.weiter = function () { if (this.A && this.A.state === 'suspended') try { this.A.resume(); } catch (e) {} };
Ton.prototype.zu = function () { this.still(); try { if (this.A) this.A.close(); } catch (e) {} this.A = null; };

BG.Ton = Ton;
})();
/* 🎱 Bingo-Gala – Teil 4: das Aussehen
   Edel wie ein Gala-Abend: Goldrahmen mit Fase, Lack-Flächen mit feinem Muster, glänzende Kugeln,
   ein eigener Satz gezeichneter Symbole (statt Emojis), klare Rangordnung: Karte = Held, Ziehung = Bühne,
   Infos ohne Kasten. Bewegung nur mit transform/opacity und nur bei Ereignissen (Akku). */
(function () {
'use strict';
var BG = window.BingoGala = window.BingoGala || {};
var SCHRIFT = 'ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif';
var TITEL = '"SpielSchrift",' + SCHRIFT;
var EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';

function svgUrl(s) { return 'url("data:image/svg+xml,' + encodeURIComponent(s) + '")'; }
/* feines Art-déco-Gitter auf allen Lackflächen */
var TEX = svgUrl("<svg xmlns='http://www.w3.org/2000/svg' width='34' height='34'><path d='M17 1L33 17L17 33L1 17Z' fill='none' stroke='white' stroke-opacity='.05' stroke-width='1'/><circle cx='17' cy='17' r='1.5' fill='white' fill-opacity='.07'/></svg>");
/* Goldene Eck-Verzierung, für jede Ecke gespiegelt */
function ecke(fx, fy) {
  var t = 'translate(' + (fx < 0 ? 26 : 0) + ' ' + (fy < 0 ? 26 : 0) + ') scale(' + fx + ' ' + fy + ')';
  return svgUrl("<svg xmlns='http://www.w3.org/2000/svg' width='26' height='26'><g transform='" + t + "' fill='none' stroke-linecap='round'>" +
    "<path d='M2 24V10Q2 2 10 2H24' stroke='#f3cf78' stroke-width='1.7'/><path d='M6.5 24V12.5Q6.5 6.5 12.5 6.5H24' stroke='#f3cf78' stroke-opacity='.4' stroke-width='1'/>" +
    "<path d='M10 10q5 0 5 5q0 3.5-3.5 3.5' stroke='#f3cf78' stroke-width='1.3'/></g><circle cx='" + (fx < 0 ? 16 : 10) + "' cy='" + (fy < 0 ? 16 : 10) + "' r='1.8' fill='#fff1c2'/></svg>");
}
var ECKEN = 'background:' + ecke(1, 1) + ' top left no-repeat,' + ecke(-1, 1) + ' top right no-repeat,' + ecke(1, -1) + ' bottom left no-repeat,' + ecke(-1, -1) + ' bottom right no-repeat;background-size:24px 24px';
var GOLDRAND = 'linear-gradient(170deg,#fff6cf 0%,#f0c463 16%,#9a6414 40%,#e9b84f 60%,#fff0b8 76%,#8a560e 100%)';
function rahmen(breite, lagen) {
  return 'border:' + breite + 'px solid transparent;background:' + lagen.map(function (l) { return l + ' padding-box'; }).join(',') + ',' + GOLDRAND + ' border-box;';
}
var LACK = [TEX, 'linear-gradient(180deg,rgba(255,255,255,.09),rgba(255,255,255,0) 42%)', 'linear-gradient(180deg,var(--g1),var(--g2))', 'linear-gradient(var(--b),var(--b))'];
/* Bühne/Fenster: Goldrahmen mit Fase (oben Licht, unten Schatten), innen Schatten, außen harter Schlagschatten */
var PANEL = rahmen(2, LACK) + 'box-shadow:0 4px 0 rgba(0,0,0,.32),0 18px 32px -10px rgba(0,0,0,.75),inset 0 1px 0 rgba(255,236,180,.38),inset 0 -2px 0 rgba(0,0,0,.4),inset 0 0 28px rgba(0,0,0,.3)';
/* Nebenflächen: dunkler, nur eine feine Goldlinie */
var NEBEN = 'background:linear-gradient(180deg,rgba(255,255,255,.075),rgba(0,0,0,.2));box-shadow:inset 0 0 0 1px rgba(255,214,140,.2),inset 0 1px 0 rgba(255,255,255,.09),0 8px 18px -8px rgba(0,0,0,.6)';
var KNOPF = rahmen(1.5, ['linear-gradient(180deg,rgba(255,255,255,.22),rgba(255,255,255,0) 52%)', 'linear-gradient(180deg,var(--a),var(--b))']) + 'box-shadow:0 3px 0 rgba(0,0,0,.45),0 8px 14px -4px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.3)';
var GOLDKNOPF = 'background:linear-gradient(180deg,#fff3c4 0%,#ffd76a 34%,#f0a822 72%,#c98512 100%);color:#4a2400;text-shadow:0 1px 0 rgba(255,255,255,.55);box-shadow:0 5px 0 #7a4a06,0 14px 24px -6px rgba(0,0,0,.6),inset 0 2px 0 rgba(255,255,255,.75),inset 0 -3px 0 rgba(140,80,0,.35)';
var GOLDTEXT = 'background:linear-gradient(180deg,#fff8d6 12%,#ffd45c 52%,#e8921a 92%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 #4a1a00) drop-shadow(0 0 1px #4a1a00)';
var SCHATTENTEXT = 'text-shadow:0 2px 0 rgba(30,6,10,.85),0 0 2px rgba(30,6,10,.8),0 4px 10px rgba(0,0,0,.45)';
var GLANZ = '.bg .X::after{content:"";position:absolute;top:0;bottom:0;left:0;width:28%;pointer-events:none;background:linear-gradient(100deg,rgba(255,255,255,0),rgba(255,255,255,.7),rgba(255,255,255,0));transform:translateX(-160%) skewX(-20deg);animation:bgGlanz 4.5s ease-in-out 1.2s infinite}';

var CSS = '' +
'.bg{position:absolute;inset:0;overflow:hidden;color:#fff;background:var(--b,#22040e);font-family:' + SCHRIFT + ';font-size:16px;line-height:1.25;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;' +
  '--a:#7a1838;--b:#22040e;--g1:rgba(92,22,46,.74);--g2:rgba(32,6,16,.84);--gold:#ffd98a;--leise:rgba(255,255,255,.78)}' +
'.bg *{box-sizing:border-box}' +
'.bg :where(button){font:inherit;color:inherit;border:0;margin:0;padding:0;background:none;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
'.bg :where(button):disabled{cursor:default}' +
'.bg-t{font-family:' + TITEL + ';font-weight:400;letter-spacing:.02em}' +
'.bg-emo{font-family:' + EMO + ';font-style:normal;line-height:1}' +
'.bg-emo.bg-ik{display:inline-flex;align-items:center;justify-content:center;width:1.22em;height:1.22em;vertical-align:-.24em}' +
'.bg-ik svg{display:block;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 2px 1.5px rgba(0,0,0,.38))}' +
'.bg-gt{' + GOLDTEXT + '}' +
/* Hintergrund: Saal-Bild weich, Vignette, Lichtkegel */
'.bg-hg{position:absolute;inset:0;overflow:hidden}' +
'.bg-hg canvas{position:absolute;left:0;top:0;width:100%;height:100%;transition:filter .6s ease,transform .6s ease}' +
'.bg[data-ort=spiel] .bg-hg canvas,.bg[data-ort=intro] .bg-hg canvas,.bg[data-ort=endlos] .bg-hg canvas{filter:blur(2px) brightness(.62) saturate(1.2);transform:scale(1.04)}' +
'.bg[data-ort=reise] .bg-hg canvas{filter:blur(5px) brightness(.48) saturate(1.2);transform:scale(1.06)}' +
'.bg-hg::after{content:"";position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .6s;background:radial-gradient(ellipse 110% 85% at 50% 42%,rgba(0,0,0,0) 45%,rgba(0,0,0,.6) 100%)}' +
'.bg[data-ort=spiel] .bg-hg::after,.bg[data-ort=intro] .bg-hg::after,.bg[data-ort=reise] .bg-hg::after,.bg[data-ort=endlos] .bg-hg::after{opacity:1}' +
'.bg-ebene{position:absolute;inset:0;display:flex;flex-direction:column}' +
'.bg-jubel{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:46}' +
'.bg-glas{' + PANEL + '}' +
/* Knöpfe: drücken = stauchen, Schatten wird kleiner */
'.bg .bg-knopf{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;padding:0 15px;border-radius:22px;font-weight:900;font-size:15px;white-space:nowrap;' + KNOPF + ';' + SCHATTENTEXT + ';transition:transform .12s cubic-bezier(.3,1.6,.5,1)}' +
'.bg .bg-knopf:active{transform:scale(.95) translateY(2px);box-shadow:0 1px 0 rgba(0,0,0,.45),0 3px 6px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.3)}' +
'.bg .bg-knopf .bg-emo{font-size:20px}' +
'.bg .bg-gold{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;gap:10px;min-height:62px;padding:6px 22px;border-radius:24px;font-family:' + TITEL + ';font-size:27px;letter-spacing:.03em;' + GOLDKNOPF + ';transition:transform .12s cubic-bezier(.3,1.6,.5,1)}' +
'.bg .bg-gold::before{content:"";position:absolute;left:8px;right:8px;top:3px;height:45%;border-radius:20px 20px 50% 50%/20px 20px 14px 14px;background:linear-gradient(rgba(255,255,255,.62),rgba(255,255,255,0));pointer-events:none}' +
GLANZ.replace('X', 'bg-gold') +
'.bg .bg-gold:active{transform:scale(.96) translateY(3px);box-shadow:0 1px 0 #7a4a06,0 6px 12px rgba(0,0,0,.4),inset 0 2px 0 rgba(255,255,255,.75)}' +
'.bg .bg-gold small{display:block;font-family:' + SCHRIFT + ';font-size:13px;font-weight:900;letter-spacing:0;opacity:.85}' +
'.bg .bg-gold:disabled{filter:saturate(.4) brightness(.75)}' +
'@keyframes bgGlanz{0%,70%{transform:translateX(-160%) skewX(-20deg)}100%{transform:translateX(480%) skewX(-20deg)}}' +
/* Münz-Anzeige: die Münze ragt links heraus */
'.bg-pille{position:relative;flex:none;display:inline-flex;align-items:center;gap:5px;height:34px;padding:0 13px 0 0;margin-left:12px;border-radius:17px;white-space:nowrap;background:linear-gradient(180deg,rgba(0,0,0,.62),rgba(0,0,0,.42));box-shadow:inset 0 0 0 1.5px rgba(255,214,140,.5),inset 0 2px 4px rgba(0,0,0,.55),0 2px 0 rgba(255,255,255,.06)}' +
'.bg-pille .bg-emo{font-size:30px;margin:-8px 0 -8px -14px}' +
'.bg-pille b{font-family:' + TITEL + ';font-weight:400;font-size:19px;color:#fff;font-variant-numeric:tabular-nums;' + SCHATTENTEXT + '}' +
'.bg-pille.bg-hoch b{color:#ffe7a0}' +
'.bg-pille.bg-hoch>.bg-emo{animation:bgMzHops .4s cubic-bezier(.2,1.6,.4,1)}' +
'@keyframes bgMzHops{0%{transform:scale(1)}45%{transform:scale(1.3) rotate(-8deg)}100%{transform:scale(1)}}' +
'.bg-chip{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:14px;font-size:14px;font-weight:900;color:#ffeec4;white-space:nowrap;background:linear-gradient(180deg,rgba(255,255,255,.1),rgba(0,0,0,.25));box-shadow:inset 0 0 0 1px rgba(255,217,138,.42),0 2px 0 rgba(0,0,0,.3)}' +
'.bg-chip .bg-emo{font-size:16px}' +
'.bg-chip.bg-scharf{color:#ffd2b4;box-shadow:inset 0 0 0 1px rgba(255,140,70,.6),0 2px 0 rgba(0,0,0,.3);background:linear-gradient(180deg,rgba(255,120,60,.22),rgba(0,0,0,.25))}' +
'.bg-chip.bg-sanft{color:#d2ffe0;box-shadow:inset 0 0 0 1px rgba(120,255,170,.45),0 2px 0 rgba(0,0,0,.3);background:linear-gradient(180deg,rgba(120,255,170,.16),rgba(0,0,0,.25))}' +
'.bg-chip.bg-krone{color:#4a2400;background:linear-gradient(#fff3c4,#f2b632);box-shadow:0 2px 0 #7a4a06,inset 0 1px 0 #fff}' +
/* Kugeln: Grundverlauf mit Licht oben links, dunkler Rand unten rechts, scharfer Glanzpunkt, weicher Gegenreflex unten, Schatten darunter */
'.bg-k{--s:60px;--kk:#2f6ee8;--kh:#9cc4ff;--kd:#0b2a78;position:relative;flex:none;width:var(--s);height:var(--s);border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;' +
  'background:radial-gradient(circle at 52% 104%,rgba(255,255,255,.42),rgba(255,255,255,0) 32%),radial-gradient(circle at 34% 28%,#fff 0,var(--kh) 15%,var(--kk) 52%,var(--kd) 97%);' +
  'box-shadow:inset -3px -5px 9px rgba(0,0,0,.3),inset 2px 3px 5px rgba(255,255,255,.22),0 7px 9px -4px rgba(0,0,0,.6)}' +
'.bg-k::before{content:"";position:absolute;left:21%;right:21%;top:23%;bottom:21%;border-radius:50%;background:radial-gradient(ellipse at 42% 34%,#fff 0,#f8f3ea 62%,#dcd1bd 100%);box-shadow:inset 0 -1.5px 3px rgba(0,0,0,.25),0 0 0 1px rgba(0,0,0,.06)}' +
'.bg-k::after{content:"";position:absolute;left:16%;top:8%;width:30%;height:17%;border-radius:50%;z-index:2;background:radial-gradient(ellipse at center,rgba(255,255,255,.95),rgba(255,255,255,0) 72%);transform:rotate(-30deg);pointer-events:none}' +
'.bg-k i{position:relative;z-index:1;font-style:normal;font-family:' + TITEL + ';font-size:calc(var(--s)*.15);line-height:1;color:var(--kd);margin-bottom:-.04em}' +
'.bg-k b{position:relative;z-index:1;font-family:' + TITEL + ';font-weight:400;font-size:calc(var(--s)*.3);line-height:1;color:#23142e;letter-spacing:-.02em;font-variant-numeric:tabular-nums}' +
'.bg-k0{--kk:#2f6ee8;--kh:#9cc4ff;--kd:#0b2a78}.bg-k1{--kk:#e8264f;--kh:#ffa3b6;--kd:#72081f}.bg-k2{--kk:#8a4fe0;--kh:#d6bcff;--kd:#3c1480}.bg-k3{--kk:#17a862;--kh:#9cf0c4;--kd:#064a28}.bg-k4{--kk:#f29a12;--kh:#ffe0a0;--kd:#7a4300}' +
'.bg-k.bg-kg{--kk:#f2b51c;--kh:#fff4b8;--kd:#8a5a00;box-shadow:inset -3px -5px 9px rgba(0,0,0,.25),0 0 0 3px rgba(255,236,150,.6),0 0 24px 7px rgba(255,200,60,.7)}' +
/* neue Kugel: kommt aus der Trommel geflogen, die Zahlenscheibe rollt sich nach vorn */
'.bg-k.bg-neu{animation:bgKugelRein .8s cubic-bezier(.3,.9,.4,1) both}' +
'.bg-k.bg-neu::before,.bg-k.bg-neu i,.bg-k.bg-neu b{animation:bgRoll .8s cubic-bezier(.3,.9,.4,1) both}' +
'@keyframes bgKugelRein{0%{transform:translate(var(--vx,-70px),var(--vy,10px)) scale(.28);opacity:0}12%{opacity:1}62%{transform:translate(0,0) scale(1.16)}82%{transform:scale(.96)}100%{transform:none}}' +
'@keyframes bgRoll{0%{transform:translateX(-42%) scaleX(.45);opacity:.4}62%{transform:translateX(4%) scaleX(1.05);opacity:1}100%{transform:none}}' +
'.bg-k.bg-klein{--s:28px;box-shadow:inset -2px -3px 5px rgba(0,0,0,.28),0 3px 5px -2px rgba(0,0,0,.55)}' +
'.bg-k.bg-klein i{display:none}' +
'.bg-k.bg-klein b{font-size:calc(var(--s)*.4)}' +
'.bg-k.bg-rutsch{animation:bgRutsch .45s cubic-bezier(.3,1.4,.5,1) both}' +
'@keyframes bgRutsch{from{transform:translateX(-26px) scale(1.5);opacity:.3}}' +
/* ───── Spiel-Bildschirm ───── */
'.bg-spiel{position:relative;flex:1 1 auto;min-height:0;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top)}' +
'.bg-kopf{flex:none;display:flex;align-items:center;gap:8px;padding:7px 10px;background:linear-gradient(180deg,rgba(0,0,0,.62),rgba(0,0,0,.16));box-shadow:inset 0 -1px 0 rgba(255,214,140,.32)}' +
'.bg-kopf .bg-knopf{min-height:40px;padding:0 13px}' +
'.bg-kopf .bg-titel{flex:1 1 auto;min-width:0;text-align:center;display:flex;flex-direction:column;align-items:center;line-height:1.1}' +
'.bg-kopf .bg-titel b{font-family:' + TITEL + ';font-weight:400;font-size:19px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;' + SCHATTENTEXT + '}' +
'.bg-kopf .bg-titel small{font-size:13px;font-weight:900;color:#ffe3a6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;text-shadow:0 1px 2px rgba(0,0,0,.8)}' +
/* Ziehungs-Bühne */
'.bg-zieh{position:relative;flex:none;margin:8px 10px 0;padding:8px 10px;border-radius:24px;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:8px;' + PANEL + '}' +
'.bg-zieh::after{content:"";position:absolute;inset:4px;pointer-events:none;border-radius:20px;' + ECKEN + '}' +
'.bg-trommel{flex:none;width:106px;height:114px;display:block}' +
'.bg-aktuell{min-width:0;display:flex;flex-direction:column;align-items:center;gap:6px}' +
'.bg-jetzt{position:relative;width:100%;height:88px;display:flex;align-items:center;justify-content:center}' +
'.bg-jetzt::before{content:"";position:absolute;left:50%;top:50%;width:124px;height:124px;margin:-62px 0 0 -62px;border-radius:50%;pointer-events:none;background:radial-gradient(circle,rgba(255,226,150,.36) 0,rgba(255,200,100,.12) 44%,rgba(255,200,100,0) 68%)}' +
'.bg-jetzt::after{content:"";position:absolute;left:50%;top:50%;width:190px;height:190px;margin:-95px 0 0 -95px;border-radius:50%;pointer-events:none;opacity:0;' +
  'background:repeating-conic-gradient(from 0deg,rgba(255,236,170,.55) 0 7deg,rgba(255,236,170,0) 7deg 22deg);-webkit-mask:radial-gradient(circle,#000 16%,rgba(0,0,0,0) 68%);mask:radial-gradient(circle,#000 16%,rgba(0,0,0,0) 68%)}' +
'.bg-jetzt.bg-strahl::after{animation:bgStrahl 2.4s ease-out both}' +
'@keyframes bgStrahl{0%{opacity:0;transform:rotate(0) scale(.5)}22%{opacity:1}100%{opacity:0;transform:rotate(80deg) scale(1.1)}}' +
'.bg-jetzt .bg-k{--s:84px;z-index:1}' +
'.bg-jetzt .bg-wart{position:relative;z-index:1;font-size:13.5px;font-weight:900;color:#ffe7b0;text-align:center;text-shadow:0 1px 3px rgba(0,0,0,.8)}' +
'.bg-verlauf{display:flex;align-items:center;gap:5px;height:34px;justify-content:center;align-self:center;padding:0 6px;border-radius:20px;' +
  'background:linear-gradient(180deg,rgba(0,0,0,.6),rgba(30,10,0,.35));box-shadow:inset 0 2px 5px rgba(0,0,0,.65),inset 0 -1px 0 rgba(255,214,140,.28),0 1px 0 rgba(255,255,255,.07)}' +
'.bg-verlauf:empty{display:none}' +
'.bg-verlauf .bg-k:nth-child(1){--s:32px}.bg-verlauf .bg-k:nth-child(2){--s:28px}.bg-verlauf .bg-k:nth-child(3){--s:26px}.bg-verlauf .bg-k:nth-child(4){--s:23px}.bg-verlauf .bg-k:nth-child(5){--s:21px;opacity:.85}' +
'.bg-nr{font-size:12.5px;font-weight:900;color:var(--leise);white-space:nowrap;text-shadow:0 1px 2px rgba(0,0,0,.7)}' +
'.bg-musterbox{flex:none;display:flex;flex-direction:column;align-items:center;gap:5px;width:86px}' +
'.bg-musterbox small{font-size:12.5px;font-weight:900;color:#ffe7b0;text-align:center;line-height:1.1;max-width:86px;text-shadow:0 1px 2px rgba(0,0,0,.7)}' +
'.bg-mm{display:grid;grid-template-columns:repeat(5,1fr);gap:2px;width:var(--mm,68px);height:var(--mm,68px);padding:4px;border-radius:12px;background:linear-gradient(180deg,#1a0a10,#2e121e);box-shadow:0 0 0 2px #d9a43a,0 0 0 3px #5a3206,inset 0 2px 5px rgba(0,0,0,.7)}' +
'.bg-mm i{border-radius:3px;background:rgba(255,255,255,.12);transition:background .25s,box-shadow .25s}' +
'.bg-mm i.an{background:linear-gradient(#fff6c8,#f2b632);box-shadow:0 0 6px rgba(255,200,80,.8),inset 0 1px 0 #fff}' +
'.bg-mm i.mitte{background:rgba(255,217,138,.4)}' +
/* Infos: ohne Kasten */
'.bg-status{flex:none;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 8px;padding:8px 12px 0;min-height:36px}' +
'.bg-status .bg-ticker{flex-basis:100%;justify-content:center;order:3}' +
'.bg-plaetze{flex:none;display:flex;gap:4px;padding:3px;border-radius:19px;background:linear-gradient(180deg,rgba(0,0,0,.5),rgba(0,0,0,.28));box-shadow:inset 0 0 0 1px rgba(255,214,140,.35),inset 0 2px 4px rgba(0,0,0,.5)}' +
'.bg-platz{display:inline-flex;align-items:center;gap:4px;height:30px;padding:0 10px 0 6px;border-radius:15px;font-size:13.5px;font-weight:900;white-space:nowrap;background:linear-gradient(#fff4c8,#f4c04a 55%,#c98512);color:#4a2400;box-shadow:0 2px 0 #7a4a06,inset 0 1px 0 #fff,0 0 10px rgba(255,200,80,.3)}' +
'.bg-platz .bg-emo{font-size:17px}' +
'.bg-platz.bg-weg{background:linear-gradient(180deg,rgba(255,255,255,.1),rgba(0,0,0,.35));color:rgba(255,255,255,.85);box-shadow:inset 0 0 0 1px rgba(255,255,255,.2);max-width:104px;overflow:hidden}' +
'.bg-platz.bg-du{background:linear-gradient(#d8ffd8,#4fcf62 55%,#1f8a30);color:#0b3a14;box-shadow:0 2px 0 #145a20,inset 0 1px 0 #fff,0 0 12px rgba(110,255,130,.45)}' +
'.bg-platz.bg-plopp{animation:bgPlopp .5s cubic-bezier(.2,1.6,.4,1)}' +
'@keyframes bgPlopp{from{transform:scale(1.5)}}' +
'.bg-ticker{flex:1 1 auto;min-width:0;height:26px;display:flex;align-items:center;justify-content:flex-end;gap:6px;font-size:15px;font-weight:900;color:#fff;overflow:hidden}' +
'.bg-ticker span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 4px;' + SCHATTENTEXT + ';animation:bgTick .35s cubic-bezier(.3,1.4,.5,1)}' +
'.bg-ticker span.bg-wichtig{color:#ffe08a}' +
'@keyframes bgTick{from{transform:translateY(10px);opacity:0}}' +
'.bg-leute{flex:none;display:inline-flex;align-items:center;gap:5px;font-size:14.5px;font-weight:900;color:#fff;white-space:nowrap;text-shadow:0 1px 3px rgba(0,0,0,.8)}' +
'.bg-leute .bg-emo{font-size:20px}' +
/* Karte = Held, mit Lichtkegel */
'.bg-karten{position:relative;flex:1 1 auto;min-height:0;display:grid;justify-content:center;align-content:center;padding:8px 8px 10px}' +
'.bg-karten::before{content:"";position:absolute;left:-10%;right:-10%;top:-6%;bottom:0;pointer-events:none;background:radial-gradient(ellipse 58% 56% at 50% 46%,rgba(255,222,150,.2),rgba(255,222,150,0) 72%)}' +
'.bg-karte{--z:40px;--r1:#ffe9a8;--r2:#c18f2c;--r3:#6e4a0c;--f1:#fffaf0;--f2:#f1e3c6;--zf:#2a1838;position:relative;padding:calc(var(--z)*.17);border-radius:calc(var(--z)*.38);' +
  'background:linear-gradient(168deg,var(--r1) 0%,var(--r2) 24%,var(--r1) 44%,var(--r3) 68%,var(--r2) 86%,var(--r1) 100%);' +
  'box-shadow:0 0 0 1.5px rgba(40,18,0,.75),0 3px 0 var(--r2),0 6px 0 var(--r3),0 7.5px 0 rgba(20,8,0,.85),0 11px 4px rgba(0,0,0,.35),0 28px 40px -6px rgba(0,0,0,.75),inset 0 1.5px 0 rgba(255,255,255,.8),inset 0 -2px 0 rgba(0,0,0,.35);transition:transform .3s cubic-bezier(.3,1.5,.5,1)}' +
'.bg-karte::before{content:"";position:absolute;inset:calc(var(--z)*.1);border-radius:calc(var(--z)*.3);pointer-events:none;background:rgba(40,16,0,.22);box-shadow:inset 0 2px 6px rgba(0,0,0,.45),0 1px 0 rgba(255,255,255,.45)}' +
'.bg-kk,.bg-kf{position:relative;z-index:1}' +
'.bg-kk{display:grid;grid-template-columns:repeat(5,var(--z));gap:calc(var(--z)*.08);margin-bottom:calc(var(--z)*.08)}' +
'.bg-kb{position:relative;height:calc(var(--z)*.6);border-radius:calc(var(--z)*.22);display:flex;align-items:center;justify-content:center;font-family:' + TITEL + ';font-size:calc(var(--z)*.46);color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.35);' +
  'background:radial-gradient(ellipse 80% 60% at 50% 18%,rgba(255,255,255,.55),rgba(255,255,255,0) 70%),radial-gradient(circle at 35% 25%,var(--kh),var(--kk) 58%,var(--kd));box-shadow:inset 0 1px 0 rgba(255,255,255,.6),inset 0 -2px 0 rgba(0,0,0,.25),0 2px 3px rgba(0,0,0,.3)}' +
'.bg-kf{display:grid;grid-template-columns:repeat(5,var(--z));grid-auto-rows:var(--z);gap:calc(var(--z)*.08)}' +
/* Felder: leicht gewölbte Plättchen */
'.bg .bg-f{position:relative;border-radius:calc(var(--z)*.22);display:flex;align-items:center;justify-content:center;' +
  'background:radial-gradient(ellipse 90% 64% at 50% 22%,rgba(255,255,255,.95),rgba(255,255,255,0) 72%),linear-gradient(180deg,var(--f1),var(--f2));' +
  'box-shadow:inset 0 -4px 0 rgba(120,80,20,.24),inset 0 2px 0 rgba(255,255,255,.85),0 2px 0 rgba(60,30,0,.42),0 4px 6px rgba(0,0,0,.24);transition:transform .1s}' +
'.bg .bg-f:active{transform:scale(.93)}' +
'.bg-f b{position:relative;z-index:2;font-family:' + TITEL + ';font-weight:400;font-size:calc(var(--z)*.47);color:var(--zf);line-height:1;font-variant-numeric:tabular-nums;transition:color .2s}' +
'.bg .bg-f.bg-frei{background:radial-gradient(ellipse 90% 55% at 50% 18%,rgba(255,255,255,.55),rgba(255,255,255,0) 70%),radial-gradient(circle at 40% 30%,var(--c),var(--a) 55%,var(--b));box-shadow:inset 0 0 0 2px rgba(255,214,140,.85),inset 0 -4px 0 rgba(0,0,0,.25),0 2px 0 rgba(60,30,0,.42),0 4px 6px rgba(0,0,0,.24)}' +
'.bg-grosszahl .bg-sf{right:-6%;top:-6%;width:calc(var(--z)*.32);height:calc(var(--z)*.32)}.bg-grosszahl .bg-sf .bg-emo{font-size:calc(var(--z)*.26)}' +
'.bg-grosszahl .bg-f:not(.bg-frei) b{font-size:calc(var(--z)*.6);font-weight:400;-webkit-text-stroke:.03em currentColor;letter-spacing:-.02em}' +
'.bg-f.bg-frei b{font-size:calc(var(--z)*.62);filter:drop-shadow(0 1px 1px rgba(90,40,0,.45))}' +
'.bg-f.bg-frei b .bg-emo{display:block}' +
/* Stempel: durchscheinende Tinte, poppt mit Spritzern */
'.bg-st{position:absolute;inset:4%;z-index:1;pointer-events:none;animation:bgStempel .34s cubic-bezier(.2,1.7,.4,1) both}' +
'.bg-st svg{display:block;width:100%;height:100%;overflow:visible;transform:rotate(var(--dr,0deg))}' +
'@keyframes bgStempel{0%{transform:scale(1.45);opacity:0}40%{transform:scale(.88);opacity:1}70%{transform:scale(1.05)}100%{transform:scale(1)}}' +
'.bg-karte.bg-tupf{animation:bgTupf .26s ease-out}' +
/* der sichtbare Stempel */
'.bg-stempler{position:absolute;z-index:34;pointer-events:none;transform-origin:50% 97%;animation:bgStempler .64s cubic-bezier(.3,.7,.4,1) both;filter:drop-shadow(0 8px 10px rgba(0,0,0,.45))}' +
'.bg-stempler svg{display:block;width:100%;height:100%;overflow:visible}' +
'@keyframes bgStempler{0%{transform:translateY(-42%) rotate(-12deg) scale(1.12);opacity:0}14%{opacity:1}42%{transform:translateY(0) rotate(0) scale(1)}50%{transform:translateY(2%) scale(1.06,.88)}60%{transform:translateY(0) scale(1)}74%{transform:translateY(-8%) rotate(3deg);opacity:1}100%{transform:translateY(-52%) rotate(9deg) scale(1.06);opacity:0}}' +
'.bg-stschatten{position:absolute;z-index:33;pointer-events:none;border-radius:50%;background:radial-gradient(closest-side,rgba(20,6,0,.6),rgba(20,6,0,0));animation:bgStSchatten .64s ease-out both}' +
'@keyframes bgStSchatten{0%{opacity:0;transform:scale(1.8)}42%{opacity:.85;transform:scale(.86)}60%{opacity:.7;transform:scale(.92)}100%{opacity:0;transform:scale(1.7)}}' +
'.bg-st.bg-druck{animation:bgDruck .22s ease-out both}' +
'@keyframes bgDruck{0%{transform:scale(1.12);opacity:.25}100%{transform:scale(1);opacity:1}}' +
'@media (prefers-reduced-motion:reduce){.bg-stempler,.bg-stschatten{display:none}}' +
'@keyframes bgTupf{0%{transform:none}30%{transform:translateY(2px) rotate(.4deg)}65%{transform:translateY(-1px) rotate(-.3deg)}100%{transform:none}}' +
'.bg-drauf b{color:#fff;text-shadow:0 1px 0 rgba(0,0,0,.6),0 0 6px rgba(0,0,0,.45)}' +
'.bg-sf{position:absolute;right:2%;top:2%;z-index:3;width:calc(var(--z)*.36);height:calc(var(--z)*.36);font-style:normal;line-height:1;pointer-events:none}' +
'.bg-sf .bg-emo{font-size:calc(var(--z)*.3)}' +
'.bg-drauf .bg-sf{opacity:0;transition:opacity .3s .3s}' +
'.bg .bg-f.bg-ruf{background:radial-gradient(ellipse 90% 64% at 50% 22%,rgba(255,255,255,.9),rgba(255,255,255,0) 72%),linear-gradient(180deg,#fff9c8,#ffd04a 70%,#f5a623);box-shadow:inset 0 -3px 0 rgba(160,80,0,.3),inset 0 1px 0 #fff,0 0 0 2px #fff,0 2px 0 rgba(60,30,0,.38)}' +
'.bg .bg-f.bg-ruf b{color:#5a2a00}' +
'.bg-f.bg-ruf::after{content:"";position:absolute;inset:-3px;border-radius:inherit;z-index:3;pointer-events:none;box-shadow:0 0 0 3px #ff7a1a,0 0 16px 5px rgba(255,140,30,.9);animation:bgRuf .8s ease-in-out infinite alternate}' +
'@keyframes bgRuf{from{opacity:.3}to{opacity:1}}' +
'.bg .bg-f.bg-mu{background:radial-gradient(ellipse 90% 64% at 50% 22%,rgba(255,255,255,.9),rgba(255,255,255,0) 72%),linear-gradient(180deg,#fff6d6,#f6d690)}' +
'.bg-karte.bg-dunkel .bg-f.bg-mu{background:radial-gradient(ellipse 90% 64% at 50% 22%,rgba(255,255,255,.2),rgba(255,255,255,0) 72%),linear-gradient(180deg,#4a4078,#2a2450)}' +
'.bg-f.bg-mu::before{content:"";position:absolute;inset:3px;border-radius:calc(var(--z)*.17);border:1.5px dashed rgba(190,130,20,.6);pointer-events:none}' +
'.bg-f.bg-letzt::before{content:"";position:absolute;inset:2px;border-radius:calc(var(--z)*.18);border:2.5px dashed #ff7a2a;pointer-events:none;z-index:3}' +
'.bg-f.bg-wackel{animation:bgWackel .35s}' +
'@keyframes bgWackel{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}' +
'.bg-fast{position:absolute;bottom:calc(var(--z)*-.24);right:calc(var(--z)*-.12);z-index:5;padding:3px 10px;border-radius:12px;font-size:max(12px,calc(var(--z)*.28));font-weight:900;color:#fff;background:linear-gradient(#ffb07a,#ef4a2a 60%,#b0200c);box-shadow:0 2px 0 #6a1006,0 0 14px rgba(255,120,60,.75),inset 0 1px 0 rgba(255,255,255,.6);white-space:nowrap;text-shadow:0 1px 0 rgba(0,0,0,.35);animation:bgPlopp .45s cubic-bezier(.2,1.6,.4,1)}' +
'.bg-karte.bg-hatbingo .bg-kf,.bg-karte.bg-hatbingo .bg-kk{filter:saturate(.75) brightness(.9)}' +
'.bg-karte.bg-istbereit{transform:scale(1.03)}' +
'.bg-karte.bg-istbereit::after{content:"";position:absolute;inset:-5px;border-radius:calc(var(--z)*.42);box-shadow:0 0 0 3px #fff0b0,0 0 28px 9px rgba(255,210,80,.85);pointer-events:none;animation:bgRuf .7s ease-in-out infinite alternate}' +
'.bg-band{position:absolute;left:-5%;right:-5%;top:50%;z-index:6;transform:translateY(-50%) rotate(-9deg);padding:calc(var(--z)*.12) 0;text-align:center;border-radius:10px;' + GOLDKNOPF + ';animation:bgBand .6s cubic-bezier(.2,1.5,.4,1) both;pointer-events:none}' +
'.bg-band b{display:block;font-family:' + TITEL + ';font-weight:400;font-size:calc(var(--z)*.8);line-height:1;letter-spacing:.06em}' +
'.bg-band small{display:block;font-size:max(12px,calc(var(--z)*.3));font-weight:900}' +
'@keyframes bgBand{from{transform:translateY(-50%) rotate(-9deg) scale(2.2);opacity:0}}' +
'.bg-karte.bg-dunkel .bg-f{background:radial-gradient(ellipse 90% 64% at 50% 22%,rgba(255,255,255,.16),rgba(255,255,255,0) 72%),linear-gradient(180deg,var(--f1),var(--f2));box-shadow:inset 0 -3px 0 rgba(0,0,0,.3),inset 0 1px 0 rgba(255,255,255,.2),0 2px 0 rgba(0,0,0,.4)}' +
'.bg-karte.bg-marmor .bg-f{background:radial-gradient(ellipse 90% 64% at 50% 22%,rgba(255,255,255,.9),rgba(255,255,255,0) 72%),linear-gradient(115deg,rgba(255,255,255,0) 40%,rgba(160,150,140,.2) 46%,rgba(255,255,255,0) 52%),linear-gradient(35deg,rgba(255,255,255,0) 30%,rgba(170,160,150,.16) 34%,rgba(255,255,255,0) 40%),linear-gradient(180deg,var(--f1),var(--f2))}' +
/* unten: Joker, BINGO, Auto */
'.bg-fuss{flex:none;display:flex;align-items:center;justify-content:center;gap:14px;padding:8px 12px calc(16px + env(safe-area-inset-bottom))}' +
'.bg .bg-rund{--r1:#3a7a2a;--r2:#0f2a0c;position:relative;flex:none;width:68px;height:68px;border-radius:50%;display:flex;align-items:center;justify-content:center;' +
  rahmen(3, ['radial-gradient(ellipse 70% 50% at 50% 16%,rgba(255,255,255,.4),rgba(255,255,255,0) 72%)', 'radial-gradient(circle at 50% 38%,var(--r1),var(--r2) 78%)']) +
  'box-shadow:0 4px 0 rgba(0,0,0,.45),0 10px 18px -4px rgba(0,0,0,.65),inset 0 -4px 8px rgba(0,0,0,.45);transition:transform .12s cubic-bezier(.3,1.6,.5,1)}' +
'.bg .bg-rund .bg-emo{font-size:31px}' +
'.bg .bg-rund:active{transform:scale(.93) translateY(2px)}' +
'.bg-rund .bg-rl{position:absolute;left:50%;bottom:-11px;transform:translateX(-50%);padding:2px 9px;border-radius:9px;font-size:12.5px;font-weight:900;white-space:nowrap;color:#ffe9b0;background:linear-gradient(#4a2410,#200c04);box-shadow:0 0 0 1.5px #d9a43a,0 2px 4px rgba(0,0,0,.5)}' +
'.bg-rund.bg-joker::before{content:"";position:absolute;inset:-8px;border-radius:50%;pointer-events:none;background:conic-gradient(#9dff7a calc(var(--p,0)*1%),rgba(0,0,0,.5) 0);' +
  '-webkit-mask:radial-gradient(farthest-side,rgba(0,0,0,0) calc(100% - 5px),#000 calc(100% - 4.5px));mask:radial-gradient(farthest-side,rgba(0,0,0,0) calc(100% - 5px),#000 calc(100% - 4.5px));transition:opacity .3s}' +
'.bg-rund.bg-joker.bg-an{--r1:#a6f07a;--r2:#2a8a1e;box-shadow:0 4px 0 rgba(0,0,0,.45),0 0 26px 7px rgba(150,255,110,.6),inset 0 -4px 8px rgba(0,0,0,.3)}' +
'.bg-rund.bg-joker.bg-an::before{background:#c8ff9a;box-shadow:0 0 12px #9dff7a}' +
'.bg-rund.bg-an.bg-puls{animation:bgPuls .9s ease-in-out 6 alternate}' +
'.bg-zahl{position:absolute;top:-8px;right:-8px;z-index:2;min-width:25px;height:25px;padding:0 6px;border-radius:13px;display:flex;align-items:center;justify-content:center;font-size:13.5px;font-weight:900;background:linear-gradient(#ff9a8a,#e8304a 60%,#a01028);color:#fff;box-shadow:0 2px 0 #6a0a1a,0 0 0 2px #fff}' +
'.bg-zahl:empty{display:none}' +
'.bg-rund.bg-auto{--r1:#5a3a8a;--r2:#1a0c36}' +
'.bg-rund.bg-auto.bg-aktiv{--r1:#b8a0ff;--r2:#4a2aa8;box-shadow:0 4px 0 rgba(0,0,0,.45),0 0 22px 5px rgba(170,140,255,.55),inset 0 -4px 8px rgba(0,0,0,.3)}' +
/* BINGO-Knopf: der Held. Gesperrt = gedämpftes Gold (nie grau), bereit = leuchten, pulsieren, Glanz */
'.bg .bg-bingo{position:relative;overflow:hidden;flex:1 1 auto;max-width:360px;min-height:70px;border-radius:28px;font-family:' + TITEL + ';font-size:40px;letter-spacing:.06em;' + GOLDKNOPF + ';color:#5a2a00;filter:saturate(.75) brightness(.78);transition:filter .3s,transform .12s cubic-bezier(.3,1.6,.5,1)}' +
'.bg .bg-bingo::before{content:"";position:absolute;left:10px;right:10px;top:3px;height:44%;border-radius:24px 24px 50% 50%/24px 24px 14px 14px;background:linear-gradient(rgba(255,255,255,.62),rgba(255,255,255,0));pointer-events:none}' +
'.bg .bg-bingo.bg-an{filter:none;box-shadow:0 5px 0 #7a4a06,0 0 0 3px #fff3c0,0 0 36px 12px rgba(255,200,80,.75),inset 0 2px 0 rgba(255,255,255,.75);animation:bgHuepf .55s ease-in-out infinite alternate}' +
'.bg .bg-bingo.bg-an::after{content:"";position:absolute;top:0;bottom:0;left:0;width:30%;background:linear-gradient(100deg,rgba(255,255,255,0),rgba(255,255,255,.75),rgba(255,255,255,0));transform:translateX(-150%) skewX(-20deg);animation:bgGlanzB 1.6s ease-in-out infinite}' +
'.bg .bg-bingo:active{transform:scale(.96) translateY(3px)}' +
'@keyframes bgHuepf{from{transform:scale(1)}to{transform:scale(1.045)}}' +
'@keyframes bgGlanzB{0%,40%{transform:translateX(-150%) skewX(-20deg)}100%{transform:translateX(450%) skewX(-20deg)}}' +
'@keyframes bgPuls{from{transform:scale(1)}to{transform:scale(1.08)}}' +
'.bg-imstart .bg-ebene{visibility:hidden}' +
/* quer / breit: links die Bühne, rechts die Karten */
'.bg-quer .bg-spiel{display:grid;grid-template-columns:minmax(310px,38%) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto auto}' +
'.bg-quer .bg-kopf{grid-column:1;grid-row:1}' +
'.bg-quer .bg-kopf .bg-knopf .bg-wort{display:none}' +
'.bg-quer .bg-kopf .bg-knopf{padding:0 11px}' +
'.bg-quer .bg-kopf .bg-titel b{font-size:17px}.bg-quer .bg-kopf .bg-titel small{font-size:12px}' +
'.bg-quer .bg-zieh{grid-column:1;grid-row:2;align-self:center;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto;row-gap:10px}' +
'.bg-quer .bg-trommel{width:min(140px,22vh + 18px);height:auto;aspect-ratio:.92}' +
'.bg-quer:not(.bg-gross) .bg-verlauf{gap:3px}' +
'.bg-quer:not(.bg-gross):not(.bg-flach) .bg-verlauf .bg-k:nth-child(5){display:none}' +
'.bg-quer .bg-musterbox{grid-column:1/-1;width:auto;flex-direction:row;justify-content:center;gap:10px}' +
'.bg-quer .bg-musterbox small{max-width:none;font-size:14px}' +
'.bg-quer .bg-status{grid-column:1;grid-row:3;justify-content:center}' +
'.bg-quer .bg-karten{grid-column:2;grid-row:1/-1}' +
'.bg-quer .bg-fuss{grid-column:1;grid-row:4;gap:10px}' +
'.bg-quer .bg-bingo{min-height:62px;font-size:32px}' +
/* großer Bildschirm quer (PC): linke Seite kräftiger */
'.bg-gross .bg-spiel{grid-template-columns:minmax(400px,40%) minmax(0,1fr)}' +
'.bg-gross .bg-kopf,.bg-gross .bg-status,.bg-gross .bg-fuss{zoom:1.25}' +
'.bg-gross .bg-mitte,.bg-gross .bg-skopf,.bg-gross .bg-sfuss{zoom:1.2}' +
'@media (min-height:960px){.bg-gross .bg-mitte,.bg-gross .bg-skopf,.bg-gross .bg-sfuss{zoom:1.45}.bg-gross .bg-kopf,.bg-gross .bg-status,.bg-gross .bg-fuss{zoom:1.5}}' +
'.bg-gross .bg-zieh{padding:16px 20px;gap:16px;row-gap:16px;margin:10px 14px 0}' +
'.bg-gross .bg-trommel{width:min(330px,28vh)}' +
'.bg-gross .bg-jetzt{height:max(136px,17vh)}.bg-gross .bg-jetzt .bg-k{--s:max(128px,16vh)}' +
'.bg-gross .bg-verlauf{height:max(46px,5.8vh);gap:8px;padding:0 10px}.bg-gross .bg-verlauf .bg-k:nth-child(1){--s:max(44px,5.2vh)}.bg-gross .bg-verlauf .bg-k:nth-child(2){--s:max(39px,4.6vh)}.bg-gross .bg-verlauf .bg-k:nth-child(3){--s:max(35px,4.2vh)}.bg-gross .bg-verlauf .bg-k:nth-child(4){--s:max(32px,3.8vh)}.bg-gross .bg-verlauf .bg-k:nth-child(5){--s:max(29px,3.4vh)}' +
'.bg-gross .bg-nr{font-size:max(15px,1.7vh)}' +
'.bg-gross .bg-mm{--mm:max(84px,11vh)}.bg-gross .bg-musterbox small{font-size:max(17px,2vh)}' +
'.bg-quer.bg-flach .bg-trommel{width:74px}' +
'.bg-quer.bg-flach .bg-jetzt{height:64px}.bg-quer.bg-flach .bg-jetzt .bg-k{--s:62px}' +
'.bg-quer.bg-flach .bg-zieh{padding:5px 8px;gap:6px;row-gap:5px;margin-top:5px}' +
'.bg-quer.bg-flach .bg-kopf{padding:4px 8px}' +
'.bg-quer.bg-flach .bg-kopf .bg-knopf{min-height:36px}' +
'.bg-quer.bg-flach .bg-status{padding-top:4px;min-height:0}' +
'.bg-quer.bg-flach .bg-fuss{padding:6px 8px calc(12px + env(safe-area-inset-bottom));gap:8px}' +
'.bg-quer.bg-flach .bg-rund{height:56px;width:56px}.bg-quer.bg-flach .bg-rund .bg-emo{font-size:25px}' +
'.bg-quer.bg-flach .bg-bingo{min-height:54px;font-size:27px}' +
'.bg-quer.bg-flach .bg-mm{--mm:42px}' +
'.bg-quer.bg-flach .bg-verlauf{height:26px}.bg-quer.bg-flach .bg-verlauf .bg-k:nth-child(n){--s:22px}' +
'.bg-quer.bg-flach .bg-nr{display:none}' +
/* schmal / niedrig im Hochformat */
'.bg-eng .bg-trommel{width:88px;height:96px}' +
'.bg-eng .bg-jetzt{height:74px}.bg-eng .bg-jetzt .bg-k{--s:70px}' +
'.bg-eng .bg-musterbox{width:74px}.bg-eng .bg-mm{--mm:58px}.bg-eng .bg-musterbox small{max-width:74px}' +
'.bg-eng .bg-zieh{gap:6px;padding:6px 8px;margin-top:6px}' +
'.bg-eng .bg-verlauf{height:30px}.bg-eng .bg-verlauf .bg-k:nth-child(1){--s:28px}.bg-eng .bg-verlauf .bg-k:nth-child(2){--s:25px}.bg-eng .bg-verlauf .bg-k:nth-child(n+3){--s:22px}' +
'.bg-eng .bg-rund{width:62px;height:62px}' +
'.bg-eng .bg-bingo{min-height:62px;font-size:34px}' +
'.bg-eng .bg-kopf .bg-knopf .bg-wort{display:none}' +
'.bg-eng .bg-leute .bg-wort{display:none}' +
'.bg-eng .bg-platz.bg-weg{max-width:86px}' +
'.bg-eng .bg-fuss{padding-bottom:calc(14px + env(safe-area-inset-bottom))}' +
/* sehr niedriges Handy: Platz für eine große Karte */
'.bg-mini .bg-kopf{padding-top:4px;padding-bottom:4px}' +
'.bg-mini .bg-zieh{grid-template-columns:auto minmax(0,1fr) auto;padding:5px 8px;margin-top:4px}' +
'.bg-mini .bg-trommel{width:76px;height:84px}' +
'.bg-mini .bg-jetzt{height:64px}.bg-mini .bg-jetzt .bg-k{--s:62px}' +
'.bg-mini .bg-nr{display:none}' +
'.bg-mini .bg-mm{--mm:52px}' +
'.bg-mini .bg-status{padding-top:5px;gap:3px 8px}' +
'.bg-mini .bg-platz{height:28px}' +
'.bg-mini .bg-fuss{padding-top:5px;padding-bottom:calc(9px + env(safe-area-inset-bottom))}' +
'.bg-mini .bg-bingo{min-height:58px;font-size:32px}.bg-mini .bg-rund{width:58px;height:58px}' +
/* ───── Seiten (Reise, Level-Info, Endlos) ───── */
'.bg-seite{position:relative;flex:1 1 auto;min-height:0;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top);animation:bgSeite .3s ease-out}' +
'@keyframes bgSeite{from{opacity:0;transform:translateY(12px)}}' +
'.bg-skopf{flex:none;display:flex;align-items:center;gap:8px;padding:8px 12px;background:linear-gradient(180deg,rgba(0,0,0,.62),rgba(0,0,0,.16));box-shadow:inset 0 -1px 0 rgba(255,214,140,.32)}' +
'.bg-skopf h2{flex:1 1 auto;min-width:0;margin:0;font-family:' + TITEL + ';font-weight:400;font-size:25px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:2px 0}' +
'.bg-skopf h2 span{' + GOLDTEXT + '}' +
'.bg-sinhalt{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px 12px 14px}' +
'.bg-mitte{width:100%;max-width:560px;margin:0 auto;display:flex;flex-direction:column;gap:12px}' +
'.bg-sfuss{flex:none;width:100%;max-width:560px;margin:0 auto;padding:8px 12px calc(14px + env(safe-area-inset-bottom));display:flex;gap:10px}' +
'.bg-sfuss .bg-gold{flex:1 1 auto}' +
'.bg-karte-b{border-radius:22px;padding:12px 14px;' + NEBEN + '}' +
'.bg-karte-b h3{margin:0 0 6px;font-family:' + TITEL + ';font-weight:400;font-size:20px;color:#ffd98a;text-shadow:0 2px 0 rgba(0,0,0,.45)}' +
'.bg-karte-b p{margin:0;font-size:15px;line-height:1.4;color:rgba(255,255,255,.92)}' +
/* Level-Info */
'.bg-info-kopf{position:relative;overflow:hidden;border-radius:22px;min-height:118px;display:flex;flex-direction:column;justify-content:flex-end;padding:12px 16px;background-size:cover;background-position:center;' +
  'box-shadow:0 0 0 2px #e8b84f,0 0 0 3.5px #5a3206,0 5px 0 3px rgba(0,0,0,.3),0 18px 30px -8px rgba(0,0,0,.7)}' +
'.bg-info-kopf::before{content:"";position:absolute;inset:0;background:linear-gradient(rgba(0,0,0,0) 25%,rgba(0,0,0,.72))}' +
'.bg-info-kopf::after{content:"";position:absolute;inset:5px;pointer-events:none;border-radius:18px;' + ECKEN + '}' +
'.bg-info-kopf>*{position:relative}' +
'.bg-info-kopf small{font-size:13.5px;font-weight:900;color:#ffe3a6;text-shadow:0 1px 3px rgba(0,0,0,.8)}' +
'.bg-info-kopf b{font-family:' + TITEL + ';font-weight:400;font-size:30px;line-height:1.05;' + SCHATTENTEXT + '}' +
'.bg-info-muster{display:flex;align-items:center;gap:14px}' +
'.bg-info-muster .bg-mm{--mm:96px;flex:none}' +
'.bg-info-muster h3{margin:0 0 4px}' +
'.bg-zeilen{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}' +
'.bg-zeilen>div{border-radius:18px;padding:9px 6px 8px;text-align:center;' + NEBEN + '}' +
'.bg-zeilen .bg-emo{font-size:26px;display:inline-flex}' +
'.bg-zeilen b{display:block;font-family:' + TITEL + ';font-weight:400;font-size:24px;color:#fff;line-height:1.1;margin-top:2px;' + SCHATTENTEXT + '}' +
'.bg-zeilen small{display:block;font-size:12.5px;font-weight:900;color:var(--leise)}' +
'.bg-chips{display:flex;flex-wrap:wrap;gap:6px}' +
'.bg-duell{display:flex;align-items:center;gap:12px;border-radius:20px;padding:10px 14px;background:linear-gradient(90deg,rgba(255,210,90,.24),rgba(255,210,90,.04));box-shadow:inset 0 0 0 1.5px rgba(255,210,90,.55),0 8px 18px -8px rgba(0,0,0,.6)}' +
'.bg-duell .bg-emo{font-size:44px;filter:drop-shadow(0 4px 6px rgba(0,0,0,.4))}' +
'.bg-duell b{font-family:' + TITEL + ';font-weight:400;font-size:20px;color:#fff0b8;text-shadow:0 2px 0 rgba(0,0,0,.4)}' +
'.bg-duell p{margin:2px 0 0;font-size:14px;color:rgba(255,255,255,.9)}' +
/* Reise-Karte */
'.bg-saal{position:relative;overflow:hidden;border-radius:24px;' + PANEL + '}' +
'.bg-saal-bild{height:100px;background-size:cover;background-position:center;position:relative;box-shadow:inset 0 -2px 0 rgba(232,184,79,.6)}' +
'.bg-saal-bild::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(0,0,0,0) 30%,rgba(0,0,0,.66))}' +
'.bg-saal-name{position:absolute;left:14px;bottom:8px;z-index:1;display:flex;flex-direction:column}' +
'.bg-saal-name b{font-family:' + TITEL + ';font-weight:400;font-size:23px;line-height:1.05;' + SCHATTENTEXT + '}' +
'.bg-saal-name small{font-size:13px;font-weight:900;color:#ffe3a6;text-shadow:0 1px 3px rgba(0,0,0,.8)}' +
'.bg-saal-album{position:absolute;right:10px;bottom:8px;z-index:1}' +
'.bg-saal-album .bg-knopf{min-height:38px;padding:0 12px;font-size:14px}' +
'.bg-pfad{display:grid;grid-template-columns:repeat(5,1fr);gap:14px 6px;padding:14px 10px 16px;justify-items:center}' +
'.bg .bg-knoten{position:relative;width:54px;height:54px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:' + TITEL + ';font-size:21px;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.45);' +
  'background:radial-gradient(circle at 36% 28%,#fff 0,var(--c,#ffcf7a) 16%,var(--a,#7a1838) 62%,var(--b,#22040e) 100%);box-shadow:0 0 0 3px #f2cc7c,0 0 0 4.5px #5a3206,0 6px 0 3px rgba(0,0,0,.35),0 10px 18px rgba(0,0,0,.4),inset 0 -5px 8px rgba(0,0,0,.25),inset 0 3px 4px rgba(255,255,255,.5);transition:transform .12s}' +
'.bg .bg-knoten:active{transform:scale(.93)}' +
'.bg-knoten .bg-emo{font-size:26px}' +
'.bg-knoten.bg-zu{background:radial-gradient(circle at 36% 28%,rgba(255,255,255,.35),rgba(120,110,150,.4) 55%,rgba(40,30,60,.6));color:rgba(255,255,255,.55);box-shadow:0 0 0 2px rgba(255,255,255,.22),0 5px 12px rgba(0,0,0,.3)}' +
'.bg-knoten.bg-jetzt{box-shadow:0 0 0 3px #fff3cf,0 0 0 6px #f2b84a,0 0 0 7.5px #5a3206,0 7px 0 4px rgba(0,0,0,.35),0 0 30px 8px rgba(255,210,110,.7),inset 0 -5px 8px rgba(0,0,0,.25),inset 0 3px 4px rgba(255,255,255,.55);animation:bgPuls 1s ease-in-out 8 alternate}' +
'.bg-knoten.bg-gala-k{box-shadow:0 0 0 3px #fff0a0,0 0 0 6px #b07a12,0 0 0 7.5px #4a2a04,0 6px 0 5px rgba(0,0,0,.35),0 10px 18px rgba(0,0,0,.4),inset 0 -5px 8px rgba(0,0,0,.25),inset 0 3px 4px rgba(255,255,255,.5)}' +
'.bg-ks{position:absolute;bottom:-16px;left:50%;transform:translateX(-50%);display:flex;gap:0;font-size:14px;line-height:1;white-space:nowrap}' +
'.bg-ks i{font-style:normal;color:rgba(255,255,255,.22);text-shadow:0 1px 1px rgba(0,0,0,.6)}' +
'.bg-ks i.an{color:#ffd24a;text-shadow:0 0 6px rgba(255,200,60,.8),0 1px 1px rgba(0,0,0,.6)}' +
'.bg-saal.bg-gesperrt{filter:saturate(.3) brightness(.7)}' +
'.bg-saal-schloss{display:flex;align-items:center;justify-content:center;gap:8px;padding:12px 14px;font-size:14px;font-weight:900;color:var(--leise);text-align:center}' +
'.bg-saal-schloss .bg-emo{font-size:22px}' +
'.bg-pokal{position:absolute;right:10px;top:10px;z-index:1;font-size:30px}' +
/* Fenster von unten */
'.bg-schleier{position:absolute;inset:0;z-index:40;display:flex;align-items:flex-end;justify-content:center;background:rgba(6,2,14,.62);animation:bgFade .2s ease-out}' +
'@keyframes bgFade{from{opacity:0}}' +
'.bg-blatt{position:relative;width:100%;max-width:560px;max-height:92%;display:flex;flex-direction:column;border-radius:28px 28px 0 0;color:#fff;' + PANEL + ';border-bottom:0;animation:bgHoch .32s cubic-bezier(.2,1.25,.4,1)}' +
'.bg-blatt::after{content:"";position:absolute;inset:5px 5px 0;pointer-events:none;border-radius:24px 24px 0 0;background:' + ecke(1, 1) + ' top left no-repeat,' + ecke(-1, 1) + ' top right no-repeat;background-size:24px 24px}' +
'@keyframes bgHoch{from{transform:translateY(40px);opacity:0}}' +
'.bg-breit .bg-schleier{align-items:center}' +
/* Tablet hochkant: Bühne mittig und größer */
'.bg-breit:not(.bg-quer) .bg-zieh,.bg-breit:not(.bg-quer) .bg-status{width:100%;max-width:680px;margin-left:auto;margin-right:auto}' +
'.bg-breit:not(.bg-quer) .bg-zieh{padding:12px 18px;gap:14px}' +
'.bg-breit:not(.bg-quer) .bg-trommel{width:150px;height:162px}' +
'.bg-breit:not(.bg-quer) .bg-jetzt{height:124px}.bg-breit:not(.bg-quer) .bg-jetzt .bg-k{--s:118px}' +
'.bg-breit:not(.bg-quer) .bg-verlauf{height:44px;gap:8px}.bg-breit:not(.bg-quer) .bg-verlauf .bg-k:nth-child(1){--s:42px}.bg-breit:not(.bg-quer) .bg-verlauf .bg-k:nth-child(2){--s:37px}.bg-breit:not(.bg-quer) .bg-verlauf .bg-k:nth-child(3){--s:34px}.bg-breit:not(.bg-quer) .bg-verlauf .bg-k:nth-child(4){--s:31px}.bg-breit:not(.bg-quer) .bg-verlauf .bg-k:nth-child(5){--s:28px}' +
'.bg-breit:not(.bg-quer) .bg-musterbox{width:120px}.bg-breit:not(.bg-quer) .bg-musterbox small{max-width:120px;font-size:14px}.bg-breit:not(.bg-quer) .bg-mm{--mm:96px}' +
'.bg-breit:not(.bg-quer) .bg-nr{font-size:15px}' +
'.bg-breit:not(.bg-quer) .bg-fuss{gap:22px}.bg-breit:not(.bg-quer) .bg-bingo{max-width:420px;min-height:80px;font-size:46px}' +
'.bg-breit:not(.bg-quer) .bg-rund{width:78px;height:78px}' +
'.bg-breit .bg-blatt{border-radius:28px;max-height:88%;border-bottom:2px solid transparent}' +
'.bg-breit .bg-blatt::after{inset:5px;border-radius:24px;' + ECKEN + '}' +
'.bg-bkopf{flex:none;display:flex;align-items:center;gap:10px;padding:14px 16px 8px}' +
'.bg-bkopf h2{flex:1 1 auto;min-width:0;margin:0;display:flex;align-items:center;gap:8px;font-family:' + TITEL + ';font-weight:400;font-size:25px}' +
'.bg-bkopf h2 .bg-emo{font-size:28px;flex:none}' +
'.bg-bkopf h2 span:not(.bg-emo){' + GOLDTEXT + ';padding:2px 0}' +
'.bg .bg-zu-x{position:relative;z-index:1;flex:none;width:44px;height:44px;border-radius:50%;font-size:20px;font-weight:900;' + KNOPF + ';' + SCHATTENTEXT + '}' +
'.bg .bg-zu-x:active{transform:scale(.92)}' +
'.bg-binhalt{position:relative;z-index:1;flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:2px 16px calc(18px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px}' +
'.bg-zeile{display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 12px;border-radius:18px;' + NEBEN + '}' +
'.bg-zeile>.bg-emo{flex:none;width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:25px;background:radial-gradient(circle at 50% 35%,rgba(255,255,255,.14),rgba(0,0,0,.35));box-shadow:inset 0 0 0 1.5px rgba(255,217,138,.45),inset 0 -3px 6px rgba(0,0,0,.4)}' +
'.bg-zeile>.bg-emo.bg-ik svg{width:30px;height:30px}' +
'.bg-zeile .bg-zt{flex:1 1 auto;min-width:0;display:flex;flex-direction:column}' +
'.bg-zeile .bg-zt b{font-size:15.5px;font-weight:900}' +
'.bg-zeile .bg-zt small{font-size:13px;font-weight:700;color:rgba(255,255,255,.72)}' +
'.bg-zeile .bg-knopf{min-height:42px;padding:0 13px;font-size:14px}' +
'.bg .bg-zeile .bg-kauf{min-width:100px;border:0;' + GOLDKNOPF + ';box-shadow:0 3px 0 #7a4a06,inset 0 1px 0 rgba(255,255,255,.75)}' +
'.bg .bg-zeile .bg-kauf:disabled{filter:saturate(.35) brightness(.7)}' +
'.bg-leiste{height:9px;border-radius:5px;background:rgba(0,0,0,.45);box-shadow:inset 0 1px 2px rgba(0,0,0,.6);overflow:hidden;margin-top:5px}' +
'.bg-leiste i{display:block;height:100%;border-radius:5px;background:linear-gradient(180deg,#fff0a0,#ffb84a);box-shadow:0 0 8px rgba(255,200,80,.6)}' +
'.bg-reiter{position:relative;z-index:1;display:flex;gap:6px;padding:0 16px 10px;flex:none}' +
'.bg .bg-reiter button{flex:1 1 0;min-height:44px;border-radius:15px;display:flex;align-items:center;justify-content:center;gap:6px;font-size:14.5px;font-weight:900;' + NEBEN + '}' +
'.bg .bg-reiter button .bg-emo{font-size:20px}' +
'.bg .bg-reiter button.an{background:linear-gradient(#fff3c4,#f2b632);color:#4a2400;box-shadow:0 3px 0 #7a4a06,inset 0 1px 0 #fff}' +
'.bg-raster{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px}' +
'.bg .bg-ware{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;padding:10px 6px 9px;border-radius:18px;text-align:center;' + NEBEN + '}' +
'.bg .bg-ware.an{background:linear-gradient(180deg,rgba(255,217,138,.24),rgba(255,217,138,.06));box-shadow:inset 0 0 0 2px #ffd98a,0 0 18px rgba(255,210,110,.35)}' +
'.bg-ware b{font-size:13.5px;font-weight:900;line-height:1.15}' +
'.bg-ware small{font-size:12.5px;font-weight:900;color:#ffe7b0}' +
'.bg-ware small.bg-preis{display:inline-flex;align-items:center;gap:4px;font-size:13.5px;font-variant-numeric:tabular-nums}' +
'.bg-ware small.bg-preis .bg-emo{font-size:17px}' +
'.bg .bg-reiter button .bg-emo{font-size:19px}' +
'.bg .bg-zeile .bg-kauf .bg-emo{font-size:21px}' +
'.bg-ware.bg-gesperrt{opacity:.5}' +
'.bg-ware .bg-vor{width:56px;height:56px;border-radius:15px;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse 90% 64% at 50% 22%,#fff,rgba(255,255,255,0) 72%),linear-gradient(#fffaf0,#efe0c0);box-shadow:inset 0 -3px 0 rgba(120,80,20,.2),0 2px 0 rgba(60,30,0,.4),0 0 0 2px #d9a43a}' +
'.bg-ware .bg-vor svg{width:42px;height:42px;overflow:visible}' +
'.bg-ware .bg-minikarte{width:64px;height:54px;border-radius:9px;padding:4px;display:grid;grid-template-columns:repeat(4,1fr);gap:2px;box-shadow:0 0 0 1px rgba(40,18,0,.7),0 3px 0 rgba(0,0,0,.3),inset 0 1px 0 rgba(255,255,255,.7)}' +
'.bg-ware .bg-minikarte i{border-radius:3px;box-shadow:inset 0 -1px 0 rgba(0,0,0,.15)}' +
'.bg-album{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}' +
'.bg-minialbum{display:flex;justify-content:space-between;gap:4px;margin-top:8px}' +
'.bg-minialbum span{flex:0 1 38px;aspect-ratio:1;max-width:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:' + EMO + ';font-size:20px;background:radial-gradient(circle at 40% 30%,rgba(255,255,255,.3),rgba(255,217,138,.16) 60%,rgba(0,0,0,.1));box-shadow:0 0 0 1.5px #e8bf6a,0 3px 6px rgba(0,0,0,.35)}' +
'.bg-minialbum span.bg-fehlt{filter:brightness(0) opacity(.3);box-shadow:0 0 0 1.5px rgba(255,255,255,.3)}' +
'.bg-saalweg{display:flex;gap:4px;margin-top:8px}' +
'.bg-saalweg i{flex:1;height:10px;border-radius:5px;background:rgba(0,0,0,.4);box-shadow:inset 0 1px 2px rgba(0,0,0,.6)}' +
'.bg-saalweg i.an{background:linear-gradient(#fff0b8,#e8a826);box-shadow:0 0 6px rgba(255,200,80,.5)}' +
'.bg-saalweg i.jetzt{box-shadow:inset 0 0 0 2px #ffd98a,0 0 8px rgba(255,210,110,.5)}' +
'.bg-ding{display:flex;flex-direction:column;align-items:center;gap:4px;padding:9px 2px;border-radius:16px;text-align:center;' + NEBEN + '}' +
'.bg-ding .bg-emo{width:50px;height:50px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:29px;background:radial-gradient(circle at 40% 30%,rgba(255,255,255,.32),rgba(255,217,138,.18) 60%,rgba(0,0,0,.1));box-shadow:0 0 0 2px #e8bf6a,0 0 0 3.5px #5a3206,0 4px 10px rgba(0,0,0,.35)}' +
'.bg-ding small{font-size:12px;font-weight:900;line-height:1.1}' +
'.bg-ding.bg-fehlt .bg-emo{filter:brightness(0) opacity(.35);box-shadow:0 0 0 2px rgba(255,255,255,.18)}' +
'.bg-ding.bg-fehlt small{color:rgba(255,255,255,.4)}' +
'.bg-wahl{display:grid;grid-template-columns:repeat(var(--n,3),1fr);gap:8px}' +
'.bg-namereihe{display:flex;gap:8px;align-items:center}' +
'.bg-eingabe{flex:1 1 auto;min-width:0;height:48px;padding:0 14px;border-radius:15px;border:0;outline:0;font:inherit;font-size:18px;font-weight:900;color:#fff;background:rgba(0,0,0,.4);box-shadow:inset 0 0 0 1.5px rgba(255,214,140,.5),inset 0 2px 5px rgba(0,0,0,.6)}' +
'.bg-eingabe::placeholder{color:rgba(255,235,200,.4)}' +
'.bg-eingabe:focus{box-shadow:inset 0 0 0 2px #ffd36a,inset 0 2px 5px rgba(0,0,0,.6),0 0 12px rgba(255,200,80,.4)}' +
'.bg .bg-namereihe .bg-kauf{min-width:0;min-height:48px;border:0;' + GOLDKNOPF + ';box-shadow:0 3px 0 #7a4a06,inset 0 1px 0 rgba(255,255,255,.75)}' +
'.bg .bg-wahl button{min-height:60px;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:13.5px;font-weight:900;' + NEBEN + ';transition:transform .12s}' +
'.bg .bg-wahl button:active{transform:scale(.95)}' +
'.bg .bg-wahl button .bg-emo{font-size:23px}' +
'.bg .bg-wahl button.an{background:linear-gradient(#fff3c4,#f2b632);color:#4a2400;box-shadow:0 3px 0 #7a4a06,inset 0 1px 0 #fff}' +
'.bg-schalter{position:relative;flex:none;width:58px;height:34px;border-radius:17px;background:rgba(0,0,0,.45);box-shadow:inset 0 0 0 1px rgba(255,255,255,.2),inset 0 2px 4px rgba(0,0,0,.5);transition:background .2s}' +
'.bg-schalter::after{content:"";position:absolute;left:3px;top:3px;width:28px;height:28px;border-radius:50%;background:radial-gradient(circle at 40% 30%,#fff,#e8e2d4);box-shadow:0 2px 4px rgba(0,0,0,.45);transition:transform .22s cubic-bezier(.3,1.5,.5,1)}' +
'.bg-schalter.an{background:linear-gradient(#8de86a,#3a9a2a);box-shadow:inset 0 0 0 1px rgba(255,255,255,.3),0 0 10px rgba(140,255,110,.35)}' +
'.bg-schalter.an::after{transform:translateX(24px)}' +
/* Ende einer Runde */
'.bg-ende{position:absolute;inset:0;z-index:35;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(6,2,14,.58);animation:bgFade .3s}' +
'.bg-endkarte{position:relative;width:100%;max-width:440px;max-height:100%;overflow-y:auto;border-radius:30px;padding:18px 18px 16px;text-align:center;display:flex;flex-direction:column;gap:10px;' + PANEL + ';animation:bgHoch .45s cubic-bezier(.2,1.3,.4,1)}' +
'.bg-endkarte::after{content:"";position:absolute;inset:5px;pointer-events:none;border-radius:26px;' + ECKEN + '}' +
'.bg-endkarte>*{position:relative;z-index:1}' +
'.bg-endstrahl{position:absolute!important;z-index:0!important;left:50%;top:-50px;width:300px;height:300px;margin-left:-150px;pointer-events:none;border-radius:50%;opacity:.7;' +
  'background:repeating-conic-gradient(from 0deg,rgba(255,226,140,.32) 0 8deg,rgba(255,226,140,0) 8deg 24deg);-webkit-mask:radial-gradient(circle,#000 10%,rgba(0,0,0,0) 66%);mask:radial-gradient(circle,#000 10%,rgba(0,0,0,0) 66%);animation:bgDreh 14s linear 1}' +
'@keyframes bgDreh{to{transform:rotate(120deg)}}' +
'.bg-endkarte h2{margin:4px 0 0;font-family:' + TITEL + ';font-weight:400;font-size:44px;line-height:1;color:#ffe7a0;-webkit-text-stroke:1.5px #6b2c00;text-shadow:0 3px 0 #3a1600,0 0 30px rgba(255,200,80,.55)}' +
'.bg-endkarte h2.bg-knapp{color:#ece4ff;-webkit-text-stroke-color:#2a1a5a;text-shadow:0 3px 0 #140a30,0 0 24px rgba(180,160,255,.35)}' +
'.bg-endkarte .bg-unter{font-size:15.5px;font-weight:900;color:rgba(255,255,255,.9)}' +
'.bg-sterne{display:flex;justify-content:center;align-items:flex-end;gap:2px;line-height:1}' +
'.bg-sterne i{display:block;width:50px;height:50px;font-style:normal;filter:grayscale(1) brightness(.4);opacity:.55;transform:scale(.62);transition:transform .35s cubic-bezier(.2,1.8,.4,1),filter .2s,opacity .2s}' +
'.bg-sterne i:nth-child(2){width:64px;height:64px;margin-bottom:6px}' +
'.bg-sterne i .bg-emo{width:100%;height:100%}' +
'.bg-sterne i.an{filter:drop-shadow(0 0 10px rgba(255,200,60,.9));opacity:1;transform:scale(1)}' +
'.bg-rechnung{display:flex;flex-direction:column;gap:5px;padding:10px 14px;border-radius:16px;background:rgba(0,0,0,.3);box-shadow:inset 0 0 0 1px rgba(255,214,140,.18),inset 0 2px 6px rgba(0,0,0,.4);text-align:left}' +
'.bg-rechnung div{display:flex;justify-content:space-between;gap:10px;font-size:14.5px;font-weight:900;color:rgba(255,255,255,.9)}' +
'.bg-rechnung div b{color:var(--gold);font-weight:900;font-variant-numeric:tabular-nums}' +
'.bg-rechnung div span{display:inline-flex;align-items:center;gap:7px}' +
'.bg-rechnung div span .bg-emo{font-size:20px}' +
'.bg-rechnung .bg-summe{border-top:1px solid rgba(255,214,140,.3);padding-top:6px;margin-top:2px;font-size:17px;align-items:center}' +
'.bg-rechnung .bg-summe b{display:inline-flex;align-items:center;gap:4px;font-family:' + TITEL + ';font-weight:400;font-size:24px}' +
'.bg-funde{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}' +
'.bg-endknoepfe{display:flex;gap:8px;flex-wrap:wrap}' +
'.bg-endknoepfe .bg-gold{flex:1 1 100%}' +
'.bg-endknoepfe .bg-knopf{flex:1 1 0}' +
'.bg-zaehler{font-size:13.5px;font-weight:900;color:var(--leise)}' +
/* große Ansage */
'.bg-ansage{position:absolute;inset:0;z-index:44;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none}' +
'.bg-ansage b{font-family:' + TITEL + ';font-weight:400;font-size:min(21vw,128px);line-height:1;color:#ffe7a0;-webkit-text-stroke:5px #6b2c00;paint-order:stroke fill;text-shadow:0 6px 0 #3a1600,0 12px 30px rgba(0,0,0,.55),0 0 50px rgba(255,200,80,.6);animation:bgAnsage 1.7s cubic-bezier(.2,1.4,.4,1) both}' +
'.bg-ansage small{margin-top:8px;padding:6px 16px;border-radius:16px;font-size:18px;font-weight:900;background:rgba(0,0,0,.5);box-shadow:inset 0 0 0 1px rgba(255,214,140,.4);animation:bgAnsage 1.7s cubic-bezier(.2,1.4,.4,1) .1s both}' +
'@keyframes bgAnsage{0%{transform:scale(.3);opacity:0}18%{transform:scale(1.08);opacity:1}30%{transform:scale(1)}80%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.1)}}' +
'.bg-flug{position:absolute;z-index:47;width:30px;height:30px;pointer-events:none;font-family:' + EMO + ';font-size:26px;line-height:1;transition:transform .7s cubic-bezier(.5,-.35,.6,1),opacity .7s}' +
'.bg-flug .bg-emo{font-size:26px}' +
'.bg-toast{position:absolute;left:50%;bottom:calc(98px + var(--se-nav,0px) + env(safe-area-inset-bottom));z-index:48;transform:translateX(-50%);max-width:92%;padding:10px 16px;border-radius:18px;font-size:15px;font-weight:900;text-align:center;' +
  'background:linear-gradient(180deg,rgba(40,14,24,.96),rgba(20,6,12,.96));box-shadow:inset 0 0 0 1.5px rgba(255,214,140,.5),0 10px 24px rgba(0,0,0,.5);animation:bgToast 3s ease both;pointer-events:none}' +
'@keyframes bgToast{0%{opacity:0;transform:translate(-50%,12px)}10%{opacity:1;transform:translate(-50%,0)}85%{opacity:1}100%{opacity:0}}' +
'.bg-schritte{display:flex;flex-direction:column;gap:9px}' +
/* ── Umbau 13.12.: Kartenwahl ── */
'.bg .bg-kwahl button{min-height:88px;padding:8px 2px 7px;gap:4px}' +
'.bg-kstapel{position:relative;display:block;width:44px;height:32px;margin-bottom:1px}' +
'.bg-kstapel i{position:absolute;left:50%;top:50%;width:21px;height:26px;margin:-13px 0 0 -10.5px;border-radius:5px;transform-origin:50% 120%;' +
  'background:radial-gradient(circle,#e8264f 0 2px,transparent 2.5px) 50% 58%/6px 6px no-repeat,repeating-linear-gradient(90deg,transparent 0 4px,rgba(160,110,30,.28) 4px 5px),linear-gradient(#fffaf0,#f1e3c6);box-shadow:0 0 0 1.5px #c18f2c,0 2px 3px rgba(0,0,0,.45)}' +
'.bg-empf{display:block;font-size:11px;font-weight:900;color:#ffe08a;line-height:1}' +
'.bg .bg-wahl button.an .bg-empf{color:#7a4a06}' +
/* ── Zutaten auf der Karte und im Korb ── */
'.bg-zsym{font-family:' + EMO + ';font-style:normal;line-height:1}' +
'.bg-sf.bg-sfz{display:flex;align-items:center;justify-content:center;font-family:' + EMO + ';font-size:max(12px,calc(var(--z)*.3));filter:drop-shadow(0 1px 1px rgba(0,0,0,.35))}' +
'.bg-sf{min-width:13px;min-height:13px}.bg-sf .bg-emo{font-size:max(11px,calc(var(--z)*.3))}' +
'.bg-grosszahl .bg-sf.bg-sfz{font-size:calc(var(--z)*.27)}' +
'.bg-stright{flex:none;display:flex;align-items:center;gap:10px}' +
'.bg-korb{display:inline-flex;align-items:center;gap:4px;padding:2px 10px 2px 7px;border-radius:14px;font-size:14.5px;font-weight:900;color:#fff;background:rgba(0,0,0,.38);box-shadow:inset 0 0 0 1px rgba(255,214,140,.38)}' +
'.bg-korb .bg-zsym{font-size:18px}' +
'.bg-korb.bg-plopp{animation:bgPlopp .5s cubic-bezier(.2,1.6,.4,1)}' +
'.bg-x2an .bg-kopf .bg-pille{position:relative;box-shadow:0 0 0 2px #ffe08a,0 0 16px 4px rgba(255,200,80,.7)}' +
'.bg-x2an .bg-kopf .bg-pille::after{content:"×2";position:absolute;right:-8px;top:-9px;padding:1px 6px;border-radius:9px;font-size:12px;font-weight:900;color:#4a2400;background:linear-gradient(#fff3c4,#f2b632);box-shadow:0 2px 0 #7a4a06}' +
/* ── Glücks-Walze des Jokers ── */
'.bg-walze{position:absolute;left:0;right:0;margin:0 auto;width:max-content;bottom:calc(112px + var(--se-nav,0px) + env(safe-area-inset-bottom));z-index:43;--wh:64px;display:flex;align-items:center;gap:12px;max-width:min(94%,420px);box-sizing:border-box;padding:9px 18px 9px 9px;border-radius:26px;pointer-events:none;' + PANEL + ';animation:bgWalzeRein .35s cubic-bezier(.2,1.4,.4,1) both}' +
'@keyframes bgWalzeRein{from{transform:translateY(30px) scale(.8);opacity:0}}' +
'.bg-wtext{flex:1 1 auto}.bg-wtext b{white-space:nowrap}' +
'.bg-quer .bg-walze{left:14px;right:auto;margin:0;bottom:calc(104px + env(safe-area-inset-bottom))}' +
'@media (min-height:900px){.bg-quer .bg-walze{zoom:1.3}}' +
'.bg-wfenster{flex:none;position:relative;width:var(--wh);height:var(--wh);border-radius:18px;overflow:hidden;background:radial-gradient(circle at 50% 35%,#fffaf0,#efd9a8);box-shadow:inset 0 0 0 2.5px #d9a43a,inset 0 7px 9px -4px rgba(0,0,0,.35),inset 0 -7px 9px -4px rgba(0,0,0,.35)}' +
'.bg-wband{display:flex;flex-direction:column;transition:transform .95s cubic-bezier(.12,.75,.22,1)}' +
'.bg-wband span{flex:none;height:var(--wh);display:flex;align-items:center;justify-content:center;font-family:' + EMO + ';font-size:38px;line-height:1}' +
'.bg-wband .bg-emo{font-size:40px}.bg-wband .bg-ik{width:44px;height:44px}' +
'.bg-wtext{display:flex;flex-direction:column;gap:2px;min-width:0;opacity:0;transform:translateX(-8px);transition:opacity .25s,transform .3s cubic-bezier(.2,1.4,.4,1)}' +
'.bg-wtext b{font-family:' + TITEL + ';font-weight:400;font-size:23px;line-height:1.05;color:#ffe7a0;-webkit-text-stroke:1px #6b2c00;paint-order:stroke fill;text-shadow:0 2px 0 #3a1600}' +
'.bg-wtext small{font-size:14px;font-weight:900;color:#fff;line-height:1.2}' +
'.bg-wstopp .bg-wtext{opacity:1;transform:none}' +
'.bg-wstopp .bg-wfenster{animation:bgPlopp .5s cubic-bezier(.2,1.6,.4,1);box-shadow:inset 0 0 0 2.5px #fff3c0,0 0 22px 7px rgba(255,210,100,.85)}' +
'.bg-wselten.bg-wstopp{box-shadow:0 0 0 3px #fff3c0,0 0 40px 12px rgba(255,200,80,.85),0 18px 32px -10px rgba(0,0,0,.75)}' +
'.bg-ausblenden{opacity:0!important;transition:opacity .25s!important}' +
/* ── Gold-Welle beim Bingo ── */
'.bg-f.bg-welle::after{content:"";position:absolute;inset:-3px;border-radius:inherit;z-index:4;pointer-events:none;box-shadow:0 0 0 3px #fff3b0,0 0 20px 7px rgba(255,210,90,.95);opacity:0;animation:bgWelle 1.2s ease-out var(--wv,0ms) both}' +
'@keyframes bgWelle{0%{opacity:0;transform:scale(.7)}22%{opacity:1;transform:scale(1.1)}100%{opacity:0;transform:scale(1)}}' +
/* ── Kochen ── */
'.bg-kochen{position:absolute;inset:0;z-index:42;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:20px;background:radial-gradient(circle at 50% 40%,rgba(90,34,10,.78),rgba(6,2,14,.94) 70%);animation:bgFade .25s}' +
'.bg-kbuehne{position:relative;width:250px;height:240px;flex:none}' +
'.bg-kstrahl{position:absolute;left:50%;top:50%;width:360px;height:360px;margin:-180px 0 0 -180px;border-radius:50%;pointer-events:none;background:repeating-conic-gradient(rgba(255,226,140,.34) 0 9deg,rgba(255,226,140,0) 9deg 24deg);' +
  '-webkit-mask:radial-gradient(circle,#000 18%,rgba(0,0,0,0) 66%);mask:radial-gradient(circle,#000 18%,rgba(0,0,0,0) 66%);opacity:0;animation:bgKStrahl 7s linear 1.8s both}' +
'@keyframes bgKStrahl{0%{opacity:0;transform:rotate(0)}8%{opacity:1}100%{opacity:.85;transform:rotate(100deg)}}' +
'.bg-topf{position:absolute;left:50%;bottom:4px;width:190px;height:158px;margin-left:-95px;animation:bgTopf 2s ease-in-out both}' +
'.bg-topf svg{width:100%;height:100%;overflow:visible}' +
'@keyframes bgTopf{0%{transform:translateY(40px);opacity:0}12%{transform:none;opacity:1}50%{transform:rotate(-3deg)}58%{transform:rotate(3deg)}66%{transform:rotate(-2deg)}74%{transform:none}86%{transform:scale(1.06);opacity:1}100%{transform:scale(.5) translateY(60px);opacity:0}}' +
'.bg-topf .bg-dampf path{opacity:0;animation:bgDampf 1.4s ease-in-out .4s 3 both}' +
'.bg-topf .bg-dampf path:nth-child(2){animation-delay:.6s}.bg-topf .bg-dampf path:nth-child(3){animation-delay:.8s}' +
'@keyframes bgDampf{0%{transform:translateY(10px);opacity:0}40%{opacity:.7}100%{transform:translateY(-16px);opacity:0}}' +
'.bg-topf .bg-blasen circle{transform-box:fill-box;transform-origin:center;animation:bgBlase .45s ease-in-out infinite alternate}' +
'.bg-topf .bg-blasen circle:nth-child(2){animation-delay:.15s}.bg-topf .bg-blasen circle:nth-child(3){animation-delay:.3s}' +
'@keyframes bgBlase{from{transform:scale(.6)}to{transform:scale(1.2)}}' +
'.bg-kzut span{position:absolute;left:50%;top:-10px;width:60px;height:60px;margin-left:-30px;display:flex;align-items:center;justify-content:center;font-family:' + EMO + ';font-size:46px;line-height:1;opacity:0;animation:bgZutRein .75s cubic-bezier(.5,0,.8,.6) calc(.35s + var(--i) * .25s) both}' +
'.bg-kzut span:nth-child(1){--x:-80px}.bg-kzut span:nth-child(2){--x:0px}.bg-kzut span:nth-child(3){--x:80px}' +
'@keyframes bgZutRein{0%{transform:translate(var(--x),-6px) scale(1.1);opacity:0}18%{opacity:1}100%{transform:translate(0,130px) scale(.35);opacity:0}}' +
'.bg-kgericht{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:0;animation:bgGericht .8s cubic-bezier(.2,1.6,.4,1) 1.85s both}' +
'.bg-kgericht span{font-family:' + EMO + ';font-size:124px;line-height:1;filter:drop-shadow(0 12px 18px rgba(0,0,0,.55))}' +
'@keyframes bgGericht{0%{opacity:0;transform:scale(.2) translateY(50px)}100%{opacity:1;transform:none}}' +
'.bg-ktext{text-align:center;animation:bgFade .4s 2.1s both}' +
'.bg-ktext b{display:block;font-family:' + TITEL + ';font-weight:400;font-size:30px;line-height:1.1;color:#ffe7a0;-webkit-text-stroke:1.5px #6b2c00;paint-order:stroke fill;text-shadow:0 3px 0 #3a1600,0 0 24px rgba(255,200,80,.5)}' +
'.bg-ktext small{display:block;margin-top:6px;font-size:19px;font-weight:900;color:#fff}' +
'.bg .bg-kochen .bg-gold{min-width:220px;animation:bgFade .4s 2.4s both}' +
/* ── Kochbuch ── */
'.bg-vorrat{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}' +
'.bg-vorrat .bg-zsym,.bg-funde .bg-zsym{font-size:20px}' +
'.bg-rezepte{display:flex;flex-direction:column;gap:8px;margin-top:8px}' +
'.bg-rezept{display:flex;align-items:center;gap:12px;padding:8px 10px;border-radius:18px;' + NEBEN + '}' +
'.bg-rezept.bg-kann{background:linear-gradient(90deg,rgba(255,210,90,.28),rgba(255,210,90,.06));box-shadow:inset 0 0 0 2px rgba(255,210,90,.8),0 0 18px rgba(255,200,80,.3)}' +
'.bg-rbild{position:relative;flex:none;width:58px;height:58px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 40% 30%,#fffaf0,#efdcb4);box-shadow:0 0 0 2.5px #d9a43a,0 0 0 4px #5a3206,0 5px 10px rgba(0,0,0,.4)}' +
'.bg-rbild span{font-family:' + EMO + ';font-size:34px;line-height:1}' +
'.bg-rezept:not(.bg-hat):not(.bg-kann) .bg-rbild span{filter:grayscale(.7) opacity(.6)}' +
'.bg-rezept.bg-kann .bg-rbild{animation:bgHuepf .9s ease-in-out infinite alternate}' +
'.bg-rbild i{position:absolute;right:-7px;bottom:-5px;padding:1px 6px;border-radius:9px;font-style:normal;font-size:12px;font-weight:900;color:#4a2400;background:linear-gradient(#fff3c4,#f2b632);box-shadow:0 2px 0 #7a4a06}' +
'.bg-rtext{flex:1 1 auto;min-width:0}' +
'.bg-rtext b{display:block;font-size:16px;font-weight:900;line-height:1.15}' +
'.bg-rzut{display:flex;gap:6px;margin-top:6px}' +
'.bg-rzut span{width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:' + EMO + ';font-size:20px;background:rgba(0,0,0,.3);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.2);filter:grayscale(.9) opacity(.5)}' +
'.bg-rzut span.bg-da{filter:none;background:radial-gradient(circle at 40% 30%,rgba(255,255,255,.35),rgba(120,220,120,.22));box-shadow:inset 0 0 0 2px #7ee05a}' +
'.bg-rlohn{flex:none;display:inline-flex;align-items:center;gap:4px;font-size:14px;font-weight:900;color:#ffe7b0}.bg-rlohn .bg-emo{font-size:18px}' +
'.bg .bg-rezept .bg-kauf,.bg .bg-duell .bg-kauf{flex:none;min-height:46px;padding:0 14px;border:0;' + GOLDKNOPF + ';box-shadow:0 3px 0 #7a4a06,inset 0 1px 0 rgba(255,255,255,.75)}' +
'.bg-duell>div{flex:1 1 auto;min-width:0;text-align:left}' +
'.bg-zsym.bg-zgross{font-size:40px;filter:drop-shadow(0 4px 6px rgba(0,0,0,.4))}' +
/* ── Glücksrad ── */
'.bg-radkopf{display:flex;align-items:center;justify-content:center;gap:8px;font-size:16px;font-weight:900}' +
'.bg-radzahl{min-width:40px;height:38px;padding:0 10px;border-radius:19px;display:inline-flex;align-items:center;justify-content:center;font-family:' + TITEL + ';font-weight:400;font-size:24px;color:#4a2400;background:linear-gradient(#fff3c4,#f2b632);box-shadow:0 3px 0 #7a4a06,inset 0 1px 0 #fff}' +
'.bg-radbuehne{position:relative;display:flex;justify-content:center;padding:4px 0}' +
'.bg-radcv{display:block;cursor:pointer;touch-action:manipulation}' +
'.bg-radergebnis{position:absolute;left:50%;top:50%;z-index:2;min-width:66%;max-width:94%;padding:12px 16px;border-radius:22px;text-align:center;pointer-events:none;opacity:0;transform:translate(-50%,-50%) scale(.6);' + PANEL + ';transition:opacity .25s,transform .4s cubic-bezier(.2,1.6,.4,1)}' +
'.bg-radergebnis.bg-an{opacity:1;transform:translate(-50%,-50%) scale(1)}' +
'.bg-radergebnis b{display:block;font-family:' + TITEL + ';font-weight:400;font-size:28px;line-height:1.1;color:#ffe7a0;-webkit-text-stroke:1px #6b2c00;paint-order:stroke fill;text-shadow:0 2px 0 #3a1600}' +
'.bg-radergebnis small{display:block;margin-top:4px;font-size:14.5px;font-weight:900}' +
'.bg-radinfo{margin:0;text-align:center;font-size:14.5px;font-weight:900;color:var(--leise)}' +
/* ── Jubel-Effekte (13.12.): Lob-Wörter in Bonbon-Optik ── */
'.bg-lob{position:absolute;z-index:45;pointer-events:none;white-space:nowrap;font-family:' + TITEL + ';font-weight:400;font-size:clamp(36px,12vw,68px);line-height:1;--o:#6b2400;--g:linear-gradient(180deg,#fffbe0 0%,#ffe066 36%,#ffad1f 66%,#e86a00 100%);animation:bgLob 1.25s cubic-bezier(.2,1,.4,1) both}' +
'.bg-lob::before{content:attr(data-t);position:absolute;left:0;top:0;z-index:-1;color:var(--o);-webkit-text-stroke:.17em var(--o);text-shadow:0 .09em 0 var(--o),0 .2em .35em rgba(0,0,0,.5)}' +
'.bg-lob span{position:relative;display:block;color:transparent;background:var(--g);-webkit-background-clip:text;background-clip:text}' +
'.bg-lob-rosa{--o:#5a0a2e;--g:linear-gradient(180deg,#fff0f6 0%,#ff9ac4 36%,#ff3d87 66%,#b0105a 100%)}' +
'.bg-lob-gruen{--o:#0e3d16;--g:linear-gradient(180deg,#f4ffe8 0%,#a8f06a 36%,#3cc43c 66%,#137a2a 100%)}' +
'.bg-lob-blau{--o:#0b2a66;--g:linear-gradient(180deg,#eef8ff 0%,#8fd6ff 36%,#2f97ff 66%,#1450b8 100%)}' +
'.bg-lob-lila{--o:#2c0e5e;--g:linear-gradient(180deg,#f8f0ff 0%,#d2a8ff 36%,#9a5cff 66%,#5a22b8 100%)}' +
'.bg-lob.bg-lobgross{font-size:clamp(40px,13vw,88px);animation-duration:1.6s}' +
'@keyframes bgLob{0%{transform:translate(-50%,-50%) scale(.2) rotate(-10deg);opacity:0}16%{transform:translate(-50%,-50%) scale(1.22) rotate(4deg);opacity:1}28%{transform:translate(-50%,-50%) scale(.92) rotate(-2deg)}40%{transform:translate(-50%,-50%) scale(1.04) rotate(0)}74%{transform:translate(-50%,-50%) scale(1);opacity:1}100%{transform:translate(-50%,-95%) scale(1.06);opacity:0}}' +
/* Bingo-Knall: Lichtblitz, Druckwelle, Beben; Farbring beim Stempeln */
'.bg-lichtblitz{position:absolute;inset:0;z-index:43;pointer-events:none;background:radial-gradient(circle at var(--lx) var(--ly),rgba(255,246,200,.7),rgba(255,214,120,.32) 24%,rgba(255,214,120,0) 58%);animation:bgLicht .6s ease-out both}' +
'@keyframes bgLicht{0%{opacity:0}15%{opacity:1}100%{opacity:0}}' +
'.bg-druckwelle{position:absolute;z-index:44;width:60px;height:60px;margin:-30px 0 0 -30px;border-radius:50%;pointer-events:none;box-shadow:0 0 0 3px rgba(255,240,170,.95),0 0 18px 6px rgba(255,200,80,.6),inset 0 0 14px 3px rgba(255,236,160,.55);animation:bgDruckwelle .8s cubic-bezier(.1,.6,.3,1) both}' +
'@keyframes bgDruckwelle{0%{transform:scale(.3);opacity:1}100%{transform:scale(7);opacity:0}}' +
'.bg-karte.bg-beben{animation:bgBeben .5s ease-out}' +
'@keyframes bgBeben{0%,100%{transform:none}15%{transform:translate(-4px,2px) rotate(-1deg)}30%{transform:translate(4px,-2px) rotate(1deg)}45%{transform:translate(-3px,1px) rotate(-.6deg)}60%{transform:translate(2px,-1px)}80%{transform:translate(-1px,0)}}' +
'.bg-tring{position:absolute;inset:-2px;border-radius:inherit;pointer-events:none;z-index:4;border:3px solid #fff3b0;box-shadow:0 0 10px rgba(255,220,120,.8);animation:bgTring .5s ease-out both}' +
'@keyframes bgTring{0%{transform:scale(.8);opacity:1}100%{transform:scale(1.7);opacity:0}}' +
/* Rutsch-Omas */
'.bg-rutsche{position:absolute;z-index:45;pointer-events:none;transform-origin:90% 10%;animation:bgRutscheRein .3s cubic-bezier(.2,1.3,.4,1) both}' +
'.bg-rutsche svg{display:block;overflow:visible}' +
'.bg-zieh .bg-rutsche{z-index:1}.bg-zieh.bg-rutschtda .bg-aktuell{position:relative;z-index:2}' +
'@keyframes bgRutscheRein{from{opacity:0;transform:scale(.55)}}' +
'@media (prefers-reduced-motion:reduce){.bg *{animation-iteration-count:1!important}}';

/* ───── Gezeichnete Symbole (ein Satz: gleiche Linie, Licht von oben links, Goldtöne) ───── */
var VERL = {
  gold: ['#fff7cf', '#ffcf4d', '#c27c0e'], golddunkel: ['#f6cf6a', '#d39a2a', '#8a5208'], gruen: ['#e2ffb8', '#5fcf3c', '#1d7a16'], rot: ['#ffb3bf', '#ef3355', '#8c0a24'],
  blau: ['#c4e4ff', '#3d8ef0', '#123f9a'], violett: ['#ecd6ff', '#9a5cf0', '#4a1a9a'], pink: ['#ffd6ee', '#f05cb0', '#8a1060'], silber: ['#ffffff', '#d3d8e6', '#868fa6'],
  gelb: ['#fffbd6', '#ffd83a', '#f08a10'], creme: ['#fffdf6', '#f6ead0', '#e6cc9c'], holz: ['#eab07a', '#c07a3e', '#7a3e14']
};
var STERN5 = 'M32 6L39 23.3L57.7 24.7L43.4 36.7L47.9 54.8L32 45L16.1 54.8L20.6 36.7L6.3 24.7L25 23.3Z';
var FUNKEL = 'M0-12C1.5-3 3-1.5 12 0C3 1.5 1.5 3 0 12C-1.5 3-3 1.5-12 0C-3-1.5-1.5-3 0-12Z';
var BLATT = 'M0 0C-3-5-13-7-13-15C-13-21-5-23 0-17C5-23 13-21 13-15C13-7 3-5 0 0Z';
var G = ' stroke="#5a3204" stroke-width="3" stroke-linejoin="round"';
var SYM = {
  muenze: '<circle cx="32" cy="35" r="26" fill="#8a5208"/><circle cx="32" cy="31" r="26" fill="url(#bgx-gold)" stroke="#5a3204" stroke-width="2.5"/><circle cx="32" cy="31" r="19" fill="none" stroke="#c48614" stroke-width="2.5"/>' +
    '<path d="M32 19.5l3.4 7 7.7 1.1-5.6 5.4 1.3 7.6-6.8-3.6-6.8 3.6 1.3-7.6-5.6-5.4 7.7-1.1z" fill="#f0b02a" stroke="#9a620a" stroke-width="1.6" stroke-linejoin="round"/><path d="M14 23a20 20 0 0 1 13-12" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".8"/>',
  stern: '<path d="' + STERN5 + '" fill="url(#bgx-gold)"' + G + '/><path d="M27.5 24.5L31.5 14" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".75"/>',
  klee: '<path d="M33 33Q37 47 47 57" stroke="#1c5a10" stroke-width="5.5" fill="none" stroke-linecap="round"/><g fill="url(#bgx-gruen)" stroke="#0f4208" stroke-width="2.5" stroke-linejoin="round">' +
    [-45, 45, 135, -135].map(function (w) { return '<path transform="translate(32 31) rotate(' + w + ')" d="' + BLATT + '"/>'; }).join('') +
    '</g><circle cx="32" cy="31" r="3.5" fill="#e4ffb0"/><ellipse cx="21" cy="18.5" rx="4.5" ry="2.6" fill="#fff" opacity=".6" transform="rotate(-40 21 18.5)"/>',
  blitz: '<path d="M38 4L13 36H29L23 60L51 25H35L43 4Z" fill="url(#bgx-gelb)" stroke="#6a2a00" stroke-width="3" stroke-linejoin="round"/><path d="M36.5 9.5L21 31" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".75"/>',
  geschenk: '<rect x="10" y="29" width="44" height="28" rx="4" fill="url(#bgx-rot)" stroke="#5a0614" stroke-width="3"/><rect x="7" y="20" width="50" height="12" rx="3.5" fill="url(#bgx-rot)" stroke="#5a0614" stroke-width="3"/>' +
    '<rect x="28" y="20" width="8" height="37" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="2"/><path d="M32 20C24 6 12 10 18 18C21 21 28 21 32 20ZM32 20C40 6 52 10 46 18C43 21 36 21 32 20Z" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<path d="M14 34V51" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>',
  schluessel: '<g transform="rotate(-40 32 32)"><path d="M28 28h30v8h-4v6h-6v-6h-4v5h-6v-5H28z" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<circle cx="18" cy="32" r="13" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="3"/><circle cx="18" cy="32" r="5" fill="#5a3004"/><path d="M10 27a9 9 0 0 1 6-4" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".8"/></g>',
  pokal: '<path d="M17 14H8c0 12 6 17 13 17M47 14H56c0 12-6 17-13 17" fill="none" stroke="#6a3a04" stroke-width="7" stroke-linecap="round"/><path d="M17 14H8c0 12 6 17 13 17M47 14H56c0 12-6 17-13 17" fill="none" stroke="#f2c04a" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M16 8H48V20C48 32 41 40 32 40S16 32 16 20Z" fill="url(#bgx-gold)"' + G + '/><rect x="28" y="39" width="8" height="9" fill="url(#bgx-golddunkel)" stroke="#6a3a04" stroke-width="2.5"/>' +
    '<rect x="17" y="47" width="30" height="10" rx="3" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="3"/><path d="M22 13V21c0 6 3 10 6 12" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".65"/>' +
    '<path d="M32 15l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z" fill="#fff6c8" opacity=".9"/>',
  krone: '<path d="M9 46L6 18L20 30L32 10L44 30L58 18L55 46Z" fill="url(#bgx-gold)"' + G + '/><rect x="8" y="44" width="48" height="11" rx="3.5" fill="url(#bgx-golddunkel)" stroke="#6a3a04" stroke-width="3"/>' +
    '<circle cx="20" cy="49.5" r="3.2" fill="#ef3355" stroke="#5a0614" stroke-width="1.2"/><circle cx="32" cy="49.5" r="3.6" fill="#3d8ef0" stroke="#0a2a6a" stroke-width="1.2"/><circle cx="44" cy="49.5" r="3.2" fill="#5cc93a" stroke="#0f4208" stroke-width="1.2"/>' +
    '<circle cx="6" cy="17" r="4" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="2"/><circle cx="32" cy="9" r="4.5" fill="#ef3355" stroke="#5a0614" stroke-width="2"/><circle cx="58" cy="17" r="4" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="2"/>' +
    '<path d="M13 25L15 40" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".65"/>',
  pause: '<rect x="15" y="12" width="12" height="40" rx="4" fill="#fff8e8" stroke="#3a1a08" stroke-width="3"/><rect x="37" y="12" width="12" height="40" rx="4" fill="#fff8e8" stroke="#3a1a08" stroke-width="3"/>',
  zurueck: '<path d="M30 10L8 32L30 54V41H55V23H30Z" fill="#fff8e8" stroke="#3a1a08" stroke-width="3.5" stroke-linejoin="round"/>',
  spielen: '<path d="M18 9L55 32L18 55Z" fill="#fff8e8" stroke="#3a1a08" stroke-width="3.5" stroke-linejoin="round"/>',
  haus: '<path d="M12 30V56H52V30L32 13Z" fill="url(#bgx-creme)" stroke="#4a2a10" stroke-width="3" stroke-linejoin="round"/><rect x="26" y="38" width="12" height="18" rx="2" fill="url(#bgx-holz)" stroke="#4a2a10" stroke-width="2.5"/>' +
    '<path d="M5 32L32 9L59 32" fill="none" stroke="#5a0614" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 32L32 9L59 32" fill="none" stroke="url(#bgx-rot)" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>',
  zahnrad: '<g fill="url(#bgx-silber)" stroke="#3a3f52" stroke-width="2.5" stroke-linejoin="round">' +
    [0, 45, 90, 135, 180, 225, 270, 315].map(function (w) { return '<rect x="27" y="3" width="10" height="16" rx="2.5" transform="rotate(' + w + ' 32 32)"/>'; }).join('') +
    '<circle cx="32" cy="32" r="19"/></g><circle cx="32" cy="32" r="7.5" fill="#2a2e3e" stroke="#3a3f52" stroke-width="2"/><path d="M19 25a15 15 0 0 1 10-9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".85"/>',
  tasche: '<path d="M22 26V18a10 10 0 0 1 20 0v8" fill="none" stroke="#6a3a04" stroke-width="6.5" stroke-linecap="round"/><path d="M22 26V18a10 10 0 0 1 20 0v8" fill="none" stroke="#f2c04a" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M10 22H54L50 58H14Z" fill="url(#bgx-pink)" stroke="#5a0a3a" stroke-width="3" stroke-linejoin="round"/><path d="M11.5 23H52.5L52 28H12Z" fill="#000" opacity=".14"/>' +
    '<circle cx="22" cy="27" r="2.6" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="1.2"/><circle cx="42" cy="27" r="2.6" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="1.2"/>' +
    '<path d="M32 35l2.6 5.2 5.8.9-4.2 4.1 1 5.7-5.2-2.7-5.2 2.7 1-5.7-4.2-4.1 5.8-.9z" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="1.5" stroke-linejoin="round"/><path d="M15.5 28L17.5 52" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".5"/>',
  buch: '<rect x="15" y="10" width="40" height="46" rx="3" fill="#fff4dc" stroke="#5a3010" stroke-width="2.5"/><rect x="10" y="7" width="40" height="47" rx="4" fill="url(#bgx-violett)" stroke="#2a0a4a" stroke-width="3"/>' +
    '<rect x="15" y="8.5" width="3" height="44" fill="#000" opacity=".22"/><rect x="22" y="14" width="22" height="31" rx="3" fill="none" stroke="#f2c04a" stroke-width="2"/><circle cx="33" cy="29.5" r="7" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="2"/>' +
    '<path d="M40 53v9l4-3 4 3v-9" fill="#ef3355" stroke="#5a0614" stroke-width="2" stroke-linejoin="round"/>',
  liste: '<rect x="11" y="9" width="42" height="51" rx="5" fill="url(#bgx-holz)" stroke="#4a2a10" stroke-width="3"/><rect x="16" y="15" width="32" height="40" rx="2" fill="#fffaf0" stroke="#b8a080" stroke-width="1.2"/>' +
    '<rect x="23" y="5" width="18" height="10" rx="3" fill="url(#bgx-silber)" stroke="#3a3f52" stroke-width="2.5"/><path d="M20 26l3 3 5-6M20 37l3 3 5-6" fill="none" stroke="#2f9e3a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<rect x="20" y="45" width="6" height="6" rx="1.5" fill="none" stroke="#b8a080" stroke-width="2"/><path d="M31 27H43M31 38H43M31 48H41" stroke="#c9b493" stroke-width="3" stroke-linecap="round"/>',
  endlos: '<path d="M32 32C27 22 10 22 10 32S27 42 32 32 37 22 54 32 37 42 32 32Z" fill="none" stroke="#0f4208" stroke-width="12" stroke-linejoin="round"/><path d="M32 32C27 22 10 22 10 32S27 42 32 32 37 22 54 32 37 42 32 32Z" fill="none" stroke="#7ee05a" stroke-width="6.5" stroke-linejoin="round"/>' +
    '<path d="M14 29C16 25 21 24.5 25 27" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".8"/>',
  reise: '<path d="M5 15L22 9L42 15L59 9V49L42 55L22 49L5 55Z" fill="url(#bgx-creme)" stroke="#4a2a10" stroke-width="3" stroke-linejoin="round"/><path d="M22 9L42 15V55L22 49Z" fill="#000" opacity=".08"/><path d="M22 9V49M42 15V55" stroke="#b8946a" stroke-width="2"/>' +
    '<path d="M11 44C17 38 20 40 26 34S35 30 39 27" fill="none" stroke="#c0283a" stroke-width="2.5" stroke-dasharray="3 3.5" stroke-linecap="round"/><path d="M46 35S38 27 38 20.5a8 8 0 0 1 16 0C54 27 46 35 46 35Z" fill="url(#bgx-rot)" stroke="#5a0614" stroke-width="2.5" stroke-linejoin="round"/><circle cx="46" cy="20.5" r="3" fill="#fff"/>',
  leute: '<circle cx="42" cy="20" r="9" fill="url(#bgx-violett)" stroke="#2a0a4a" stroke-width="2.5"/><path d="M28 52c0-10 6-17 14-17s14 7 14 17Z" fill="url(#bgx-violett)" stroke="#2a0a4a" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<circle cx="24" cy="24" r="10" fill="url(#bgx-blau)" stroke="#0a2a6a" stroke-width="2.5"/><path d="M8 58c0-11 7-19 16-19s16 8 16 19Z" fill="url(#bgx-blau)" stroke="#0a2a6a" stroke-width="2.5" stroke-linejoin="round"/>',
  ticket: '<rect x="8" y="7" width="48" height="51" rx="6" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="3"/><rect x="13" y="12" width="38" height="8" rx="2.5" fill="url(#bgx-rot)"/>' +
    [13, 26, 39].map(function (x) { return [24, 35, 46].map(function (y) { return '<rect x="' + x + '" y="' + y + '" width="11" height="8.5" rx="2" fill="#fffaf0"/>'; }).join(''); }).join('') +
    '<circle cx="31.5" cy="39.2" r="4.6" fill="#ef3355" opacity=".9"/>',
  zauber: '<g transform="rotate(-45 32 32)"><rect x="28" y="12" width="8" height="46" rx="3" fill="#3a2a5a" stroke="#160a2a" stroke-width="2.5"/><rect x="28" y="12" width="8" height="11" rx="3" fill="#fff8e8" stroke="#160a2a" stroke-width="2.5"/></g>' +
    '<path transform="translate(14 14)" d="' + FUNKEL + '" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="1.8" stroke-linejoin="round"/><path transform="translate(38 9) scale(.5)" d="' + FUNKEL + '" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="3"/>' +
    '<path transform="translate(9 38) scale(.45)" d="' + FUNKEL + '" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="3"/>',
  glueck: '<path transform="translate(29 33) scale(2.1)" d="' + FUNKEL + '" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="1.3" stroke-linejoin="round"/><path transform="translate(51 13) scale(.75)" d="' + FUNKEL + '" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="2.5"/>' +
    '<path transform="translate(52 50) scale(.5)" d="' + FUNKEL + '" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="3"/>',
  schloss: '<path d="M20 30V21a12 12 0 0 1 24 0v9" fill="none" stroke="#3a3f52" stroke-width="8.5" stroke-linecap="round"/><path d="M20 30V21a12 12 0 0 1 24 0v9" fill="none" stroke="#dfe3ee" stroke-width="4" stroke-linecap="round"/>' +
    '<rect x="12" y="28" width="40" height="30" rx="6" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="3"/><path d="M32 37a4.5 4.5 0 0 0-2.2 8.4V51h4.4v-5.6A4.5 4.5 0 0 0 32 37Z" fill="#5a3204"/>',
  flagge: '<rect x="12" y="6" width="5" height="54" rx="2" fill="url(#bgx-holz)" stroke="#4a2a10" stroke-width="2"/><path d="M17 10C27 4 37 16 52 10V36C37 42 27 30 17 36Z" fill="#fffaf0" stroke="#4a3a2a" stroke-width="2.5" stroke-linejoin="round"/>',
  ton: '<path d="M8 24H18L32 12V52L18 40H8Z" fill="url(#bgx-silber)" stroke="#3a3f52" stroke-width="3" stroke-linejoin="round"/><path d="M40 24a10 10 0 0 1 0 16M46 17a20 20 0 0 1 0 30" fill="none" stroke="#ffd257" stroke-width="4" stroke-linecap="round"/>',
  stimme: '<path d="M10 11H54a4 4 0 0 1 4 4V41a4 4 0 0 1-4 4H29L16 56V45H10a4 4 0 0 1-4-4V15a4 4 0 0 1 4-4Z" fill="url(#bgx-creme)" stroke="#4a2a10" stroke-width="3" stroke-linejoin="round"/>' +
    '<circle cx="20" cy="28" r="5.5" fill="#3d8ef0"/><circle cx="32" cy="28" r="5.5" fill="#ef3355"/><circle cx="44" cy="28" r="5.5" fill="#5cc93a"/>',
  frage: '<circle cx="32" cy="32" r="26" fill="url(#bgx-blau)" stroke="#0a2a6a" stroke-width="3"/><path d="M24 25a8 8 0 1 1 11 7.5c-2 1-3 2.5-3 5V40" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="49" r="3.8" fill="#fff"/>' +
    '<path d="M14 24a19 19 0 0 1 8-9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".5"/>',
  stempel: '<rect x="20" y="5" width="24" height="13" rx="4" fill="url(#bgx-golddunkel)" stroke="#6a3a04" stroke-width="2.5"/><path d="M16 20H48L50 50a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6Z" fill="url(#bgx-rot)" stroke="#5a0614" stroke-width="3" stroke-linejoin="round"/>' +
    '<rect x="22" y="28" width="20" height="14" rx="3" fill="#fffaf0" opacity=".92"/><circle cx="32" cy="35" r="4" fill="#ef3355"/><path d="M20 24L21 48" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".5"/>',
  jubel: '<path d="M8 58L22 18L46 42Z" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="3" stroke-linejoin="round"/><path d="M15.5 37L29 26M12 48L37 40" stroke="#ef3355" stroke-width="3.5" stroke-linecap="round"/>' +
    '<circle cx="44" cy="12" r="3.5" fill="#3d8ef0"/><circle cx="55" cy="25" r="3" fill="#ef3355"/><circle cx="35" cy="7" r="2.6" fill="#5cc93a"/><path d="M29 17C33 11 33 7 39 4M45 31C51 27 55 29 59 25" stroke="#ffd257" stroke-width="3" fill="none" stroke-linecap="round"/>',
  medaille: '<path d="M18 4H30L36 24H24Z" fill="url(#bgx-blau)" stroke="#0a2a6a" stroke-width="2.5" stroke-linejoin="round"/><path d="M46 4H34L28 24H40Z" fill="url(#bgx-rot)" stroke="#5a0614" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<circle cx="32" cy="40" r="19" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="3"/><circle cx="32" cy="40" r="13" fill="none" stroke="#c48614" stroke-width="2"/><path d="M32 31l2.6 5.2 5.8.9-4.2 4.1 1 5.7-5.2-2.7-5.2 2.7 1-5.7-4.2-4.1 5.8-.9z" fill="#f0b02a" stroke="#9a620a" stroke-width="1.4" stroke-linejoin="round"/>',
  kugel: '<circle cx="32" cy="32" r="27" fill="url(#bgx-kugel)" stroke="#5a0614" stroke-width="2.5"/><ellipse cx="33" cy="34" rx="13" ry="12" fill="#fffaf0"/><path d="M28 28h7v14M28 42h11" stroke="#3a0612" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<ellipse cx="21" cy="17" rx="8" ry="4.5" fill="#fff" opacity=".65" transform="rotate(-30 21 17)"/>',
  lupe: '<path d="M38 38L56 56" stroke="#4a2a10" stroke-width="12" stroke-linecap="round"/><path d="M39 39L55 55" stroke="url(#bgx-holz)" stroke-width="7" stroke-linecap="round"/>' +
    '<circle cx="26" cy="26" r="19" fill="url(#bgx-blau)" fill-opacity=".35" stroke="url(#bgx-gold)" stroke-width="6"/><circle cx="26" cy="26" r="19" fill="none" stroke="#6a3a04" stroke-width="1.5"/>' +
    '<path d="M21 34V18l-4 3" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M28 19h7l-4 6a4.5 4.5 0 1 1-3.5 7" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>',
  nochmal: '<path d="M50 32A18 18 0 1 1 40 16" fill="none" stroke="#3a1a08" stroke-width="11" stroke-linecap="round"/><path d="M50 32A18 18 0 1 1 40 16" fill="none" stroke="#fff8e8" stroke-width="5.5" stroke-linecap="round"/>' +
    '<path d="M33 6L51 13L40 28Z" fill="#fff8e8" stroke="#3a1a08" stroke-width="3" stroke-linejoin="round"/>',
  /* Kochtopf mit Dampf (Kochbuch) */
  koch: '<path d="M22 16c-3-4 3-6 0-11M32 15c-3-4 3-6 0-11M42 16c-3-4 3-6 0-11" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>' +
    '<path d="M9 30c-6 0-6 8 0 8M55 30c6 0 6 8 0 8" fill="none" stroke="#6a3a04" stroke-width="6" stroke-linecap="round"/><path d="M9 30c-6 0-6 8 0 8M55 30c6 0 6 8 0 8" fill="none" stroke="#f2c04a" stroke-width="2.8" stroke-linecap="round"/>' +
    '<path d="M11 25H53V48a9 9 0 0 1-9 9H20a9 9 0 0 1-9-9Z" fill="url(#bgx-rot)" stroke="#5a0614" stroke-width="3" stroke-linejoin="round"/>' +
    '<rect x="7" y="20" width="50" height="8" rx="4" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="2.5"/>' +
    '<path d="M32 49c-7-5-10-8-10-11.5a4.6 4.6 0 0 1 10-2 4.6 4.6 0 0 1 10 2C42 41 39 44 32 49Z" fill="#fff6e0" stroke="#5a0614" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<path d="M16 32V49" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>',
  /* Glücksrad mit Zeiger */
  rad: '<circle cx="32" cy="35" r="26" fill="#5a3206"/><circle cx="32" cy="33" r="26" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="2.5"/>' +
    ['#ef3355', '#3d8ef0', '#5cc93a', '#ffd83a', '#9a5cf0', '#ff9a3a', '#3fd0c0', '#f05cb0'].map(function (f, i) {
      var a0 = (i * 45 - 112.5) * Math.PI / 180, a1 = a0 + Math.PI / 4, r = 20.5;
      return '<path d="M32 33L' + (32 + Math.cos(a0) * r).toFixed(1) + ' ' + (33 + Math.sin(a0) * r).toFixed(1) + 'A' + r + ' ' + r + ' 0 0 1 ' + (32 + Math.cos(a1) * r).toFixed(1) + ' ' + (33 + Math.sin(a1) * r).toFixed(1) + 'Z" fill="' + f + '" stroke="#fff3c0" stroke-width="1.2" stroke-linejoin="round"/>';
    }).join('') +
    '<circle cx="32" cy="33" r="5.5" fill="url(#bgx-gold)" stroke="#6a3a04" stroke-width="2"/><path d="M19 22a17 17 0 0 1 9-6" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".7"/>' +
    '<path d="M25 1H39L32 14Z" fill="url(#bgx-rot)" stroke="#5a0614" stroke-width="2.2" stroke-linejoin="round"/>'
};
var EMO_IKON = {
  '🪙': 'muenze', '⭐': 'stern', '★': 'stern', '🍀': 'klee', '⚡': 'blitz', '🎁': 'geschenk', '🗝': 'schluessel', '🏆': 'pokal', '👑': 'krone', '⏸': 'pause', '✋': 'pause',
  '🏠': 'haus', '⚙': 'zahnrad', '🛍': 'tasche', '📖': 'buch', '📋': 'liste', '♾': 'endlos', '🗺': 'reise', '👥': 'leute', '🎫': 'ticket', '🤖': 'zauber', '🌟': 'glueck', '✨': 'glueck',
  '🔒': 'schloss', '🏳': 'flagge', '🔊': 'ton', '🗣': 'stimme', '❓': 'frage', '🖋': 'stempel', '🎉': 'jubel', '🥇': 'medaille', '🎖': 'medaille', '🎱': 'kugel', '↻': 'nochmal', '←': 'zurueck', '▶': 'spielen', '🔍': 'lupe',
  '🍳': 'koch', '🎡': 'rad'
};
function ikonName(z) { return EMO_IKON[String(z).replace(/️/g, '')] || null; }
function ikonSvg(name) { return '<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#bgs-' + name + '"/></svg>'; }
function verlaeufe() {
  var d = '';
  for (var k in VERL) d += '<linearGradient id="bgx-' + k + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + VERL[k][0] + '"/><stop offset=".5" stop-color="' + VERL[k][1] + '"/><stop offset="1" stop-color="' + VERL[k][2] + '"/></linearGradient>';
  return d + '<radialGradient id="bgx-kugel" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".15" stop-color="#ffa3b6"/><stop offset=".55" stop-color="#e8264f"/><stop offset="1" stop-color="#6a061c"/></radialGradient>';
}
function sprite() {
  var d = '<defs>' + verlaeufe();
  for (var s in SYM) d += '<symbol id="bgs-' + s + '" viewBox="0 0 64 64">' + SYM[s] + '</symbol>';
  return d + '</defs>';
}
/* eigenständiges Bild (für den gemeinsamen Startbildschirm) */
var BILDER = {};
function ikonBild(name) {
  if (!BILDER[name]) BILDER[name] = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 68 68"><defs>' + verlaeufe() + '</defs>' + (SYM[name] || '') + '</svg>');
  return BILDER[name];
}

function stilEinbauen() {
  if (window.SpielStartbild && window.SpielStartbild.schriftLaden) window.SpielStartbild.schriftLaden();
  var s = document.getElementById('bg-stil');
  if (!s) { s = document.createElement('style'); s.id = 'bg-stil'; document.head.appendChild(s); }
  s.textContent = CSS;
  if (!document.getElementById('bg-sprite')) {
    var sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    sv.id = 'bg-sprite'; sv.setAttribute('aria-hidden', 'true');
    sv.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none');
    sv.innerHTML = sprite();
    (document.body || document.documentElement).appendChild(sv);
  }
}

/* kleiner Baukasten für HTML-Teile */
function h(tag, att) {
  var el = document.createElement(tag);
  if (att) for (var k in att) {
    var v = att[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') { for (var q in v) { if (v[q] == null) continue; if (q.slice(0, 2) === '--') el.style.setProperty(q, v[q]); else el.style[q] = v[q]; } }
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
/* Symbol: gezeichnet, wenn es eins gibt – sonst das Emoji */
function emo(z, kl) {
  var n = ikonName(z);
  if (n) return h('span', { class: 'bg-emo bg-ik' + (kl ? ' ' + kl : ''), html: ikonSvg(n) });
  return h('span', { class: 'bg-emo' + (kl ? ' ' + kl : '') }, z);
}
function ikon(name, kl) { return h('span', { class: 'bg-emo bg-ik' + (kl ? ' ' + kl : ''), html: ikonSvg(name) }); }
function zahl(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

BG.stil = { stilEinbauen: stilEinbauen, h: h, emo: emo, ikon: ikon, ikonSvg: ikonSvg, ikonName: ikonName, ikonBild: ikonBild, zahl: zahl, TITEL: TITEL, SCHRIFT: SCHRIFT, EMO: EMO };
})();
/* 🎱 Bingo-Gala – Teil 5: das Spiel
   Startbildschirm, Reise durch die Säle, Level-Info, die Runde selbst, Ergebnis, Endlos-Bingo,
   Boutique, Andenken-Album, Tagesaufgaben, Einstellungen. Speichert alles auf dem Gerät.
   BingoGala.start(behaelter, { heim, speicher, ohneStartbild, onNext }) – onNext: nach jeder Runde (Zeit, nach Updates zu schauen) */
(function () {
'use strict';
var BG = window.BingoGala = window.BingoGala || {};
var K = BG.kern, W = BG.welt, St = BG.stil, h = St.h, emo = St.emo, zahl = St.zahl;
var SF_EMO = { muenze: '🪙', joker: '⚡', geschenk: '🎁', schluessel: '🗝️' };

/* Platzierung je Sprache richtig: „2. Platz“, „2nd place“, „2.º puesto“ */
function platzText(n) {
  var l = document.documentElement.lang;
  if (l === 'en') return n + ((n % 100 > 10 && n % 100 < 14) ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] || 'th')) + ' place';
  if (l === 'es') return n + '.º puesto';
  return n + '. Platz';
}
function datum(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function heute() { return datum(new Date()); }
function gestern() { var d = new Date(); d.setDate(d.getDate() - 1); return datum(d); }

function neuStand() {
  return {
    v: 1, muenzen: 150, level: 1, sterne: {}, bingos: 0, runden: 0, erste: 0, stempelGes: 0, gala: 0,
    stempel: 'rubin', karte: 'elfenbein', besitz: { stempel: ['rubin'], karte: ['elfenbein'] },
    aus: {}, album: {}, albumFertig: {}, pokale: {},
    tag: null, serie: 0, letzterTag: '',
    einst: { ton: true, ansage: false, auto: false, leuchten: true, tempo: 1 },
    stimmeAus: 1,   /* 13.12.: Ansage-Stimme ist Standard AUS (sein Wunsch), einschaltbar unter „Ansage“ */
    endlos: { art: 'bunt', karten: 2, saal: 0, runden: 0, seed: (Date.now() % 99991) + 1 },
    lauf: null, willkommen: false, gesehen: {}, kurz: '',
    /* seit dem Umbau 13.12.: eigene Kartenzahl, Vorratskammer + Kochbuch, Glücksrad */
    kartenWahl: 0, vorrat: {}, gekocht: {}, meisterkoch: {}, rad: { d: '', extra: 0, bz: 0 }, jokerGut: 0, neuDa: false
  };
}

function start(container, opts) {
  opts = opts || {};
  St.stilEinbauen();
  var SPEICHER = opts.speicher || 'spiele-ecke-bingo';
  var S = laden(), dead = false;

  function laden() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(SPEICHER) || 'null'); } catch (e) { s = null; }
    var n = neuStand();
    if (!s || typeof s !== 'object') return n;
    /* einmalig: wer die Stimme noch an hatte, bekommt sie ausgeschaltet – danach gilt die eigene Wahl */
    if (s.stimmeAus == null && s.einst) s.einst.ansage = false;
    for (var k in n) if (s[k] == null) s[k] = n[k];
    ['einst', 'endlos', 'besitz', 'rad'].forEach(function (k) { for (var q in n[k]) if (s[k][q] == null) s[k][q] = n[k][q]; });
    return s;
  }
  function speichern() {
    if (dead) return;
    if (L && !L.R.ende) S.lauf = { R: L.R, meta: L.meta }; else S.lauf = null;
    var si = K.saalInfo(aktSaal());
    S.kurz = 'Nivel ' + S.level + ' · ' + si.s.sym + ' ' + si.s.n;
    try { localStorage.setItem(SPEICHER, JSON.stringify(S)); } catch (e) {}
  }

  /* ───── Grundgerüst ───── */
  var root = h('div', { class: 'bg', 'data-ort': 'start' });
  var hgCv = h('canvas'), hg = h('div', { class: 'bg-hg' }, hgCv);
  var ebene = h('div', { class: 'bg-ebene' });
  var jubelCv = h('canvas', { class: 'bg-jubel' });
  root.appendChild(hg); root.appendChild(ebene); root.appendChild(jubelCv);
  container.appendChild(root);
  var jubel = new W.Jubel(jubelCv);
  var ton = new BG.Ton(); ton.an = S.einst.ton; ton.sprechen = S.einst.ansage;
  var ort = 'start', saalJetzt = -1, hgSchl = '', hgUhr = 0;
  var L = null;            /* laufende Runde: { R, meta } */
  var pauseAn = false, trommel = null, sp = null;   /* sp = Teile des Spiel-Bildschirms */
  if (S.lauf && S.lauf.R && !S.lauf.R.ende) L = { R: S.lauf.R, meta: S.lauf.meta };

  function aktSaal() { return K.saalVon(S.level); }
  function fk() { return K.faktor(S.level); }
  function saalDef(nr) { return K.SAELE[((nr % K.SAELE.length) + K.SAELE.length) % K.SAELE.length]; }

  function setzeSaal(nr) {
    var s = saalDef(nr), f = W.FARBWELT[s.id];
    saalJetzt = nr;
    root.setAttribute('data-saal', s.id);
    var st = root.style;
    st.setProperty('--a', f.a); st.setProperty('--b', f.b); st.setProperty('--c', f.c);
    st.setProperty('--g1', f.g[0]); st.setProperty('--g2', f.g[1]);
    hgMalen();
  }
  function hgMalen() {
    var w = root.clientWidth, hh = root.clientHeight; if (!w || !hh || saalJetzt < 0) return;
    var id = saalDef(saalJetzt).id, schl = id + w + 'x' + hh;
    if (schl === hgSchl) return;
    clearTimeout(hgUhr);
    hgUhr = setTimeout(function () { hgSchl = schl; W.maleSaal(hgCv, id, w, hh); }, hgSchl ? 160 : 0);
  }
  function groesse() {
    var w = root.clientWidth, hh = root.clientHeight; if (!w || !hh) return;
    var quer = w > hh * 1.15 && (hh < 640 || w >= 900);
    root.classList.toggle('bg-quer', quer);
    root.classList.toggle('bg-flach', quer && hh < 500);
    root.classList.toggle('bg-eng', !quer && (w < 390 || hh < 740));
    root.classList.toggle('bg-breit', w >= 700);
    root.classList.toggle('bg-grosszahl', S.einst.gross !== false);   /* gut lesbar ist Standard */
    root.classList.toggle('bg-gross', quer && w >= 1000 && hh >= 660);
    root.classList.toggle('bg-mini', !quer && hh < 700 && w < 700);
    jubel.groesse(w, hh);
    hgMalen();
    if (ort === 'spiel' && sp) { trommelGroesse(); layoutKarten(); }
  }
  var ro = window.ResizeObserver ? new ResizeObserver(groesse) : null;
  if (ro) ro.observe(root); else window.addEventListener('resize', groesse);

  /* ───── Schleife (Akku: 60 Bilder nur bei Konfetti oder Finger drauf, Trommel 30, sonst 10 – und ganz aus, wenn nichts läuft) ───── */
  var raf = 0, letzt = 0, akkuT = 0, fingerBis = 0;
  function laeuftRunde() { return L && !L.R.ende && !pauseAn && ort === 'spiel' && !startBild; }
  function brauchtSchleife() { return laeuftRunde() || (trommel && trommel.aktiv() && ort === 'spiel') || jubel.aktiv(); }
  function wecke() { if (!raf && !dead && brauchtSchleife()) { letzt = 0; raf = requestAnimationFrame(bild); } }
  function akkuRuhe(t) {
    var fps = jubel.aktiv() || t < fingerBis ? 60 : (trommel && trommel.aktiv()) ? 30 : 10;
    if (akkuT && t - akkuT < 1000 / fps - 4) return true;
    akkuT = t; return false;
  }
  function bild(t) {
    raf = 0;
    if (dead) return;
    if (!root.isConnected) { if (laeuftRunde()) { pauseAn = true; speichern(); ton.still(); } return; }
    if (!brauchtSchleife()) return;
    raf = requestAnimationFrame(bild);
    if (akkuRuhe(t)) return;
    var dt = letzt ? Math.min(0.12, (t - letzt) / 1000) : 0; letzt = t;
    if (laeuftRunde()) rundeTick(dt);
    if (trommel && trommel.aktiv() && ort === 'spiel') trommel.schritt(dt);
    if (jubel.aktiv()) jubel.schritt(dt);
  }
  root.addEventListener('pointerdown', function () { fingerBis = performance.now() + 1500; ton.entsperren(); }, { passive: true });

  /* ───── kleine Helfer ───── */
  function toast(text) {
    var alt = root.querySelector('.bg-toast'); if (alt) alt.remove();
    var t = h('div', { class: 'bg-toast' }, text); root.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 3000);
  }
  function grosseAnsage(text, unter) {
    var a = h('div', { class: 'bg-ansage' }, h('b', null, text), unter ? h('small', null, unter) : null);
    root.appendChild(a); setTimeout(function () { a.remove(); }, 1800);
  }
  function relRect(el) { var r = el.getBoundingClientRect(), q = root.getBoundingClientRect(); return { x: r.left - q.left + r.width / 2, y: r.top - q.top + r.height / 2, w: r.width, h: r.height }; }
  function flieg(z, von, zu) {
    if (!von || !zu || !von.isConnected || !zu.isConnected) return;
    var a = relRect(von), b = relRect(zu);
    var f = h('span', { class: 'bg-flug', style: { left: (a.x - 15) + 'px', top: (a.y - 15) + 'px' } }, emo(z));
    root.appendChild(f);
    requestAnimationFrame(function () { requestAnimationFrame(function () { f.style.transform = 'translate(' + (b.x - a.x) + 'px,' + (b.y - a.y) + 'px) scale(.75)'; f.style.opacity = '0.5'; }); });
    setTimeout(function () { f.remove(); }, 760);
  }
  function kugelEl(z, gold, klein) {
    return h('div', { class: 'bg-k bg-k' + K.spalte(z) + (gold ? ' bg-kg' : '') + (klein ? ' bg-klein' : '') }, h('i', null, K.BUCH[K.spalte(z)]), h('b', null, String(z)));
  }
  function stempelDef() { return K.STEMPEL.filter(function (x) { return x.id === S.stempel; })[0] || K.STEMPEL[0]; }
  function karteDef() { return K.KARTEN.filter(function (x) { return x.id === S.karte; })[0] || K.KARTEN[0]; }
  function sterneGesamt() { var n = 0; for (var k in S.sterne) n += S.sterne[k]; return n; }
  function typChip(typ) {
    var T = K.TYPEN[typ];
    return h('span', { class: 'bg-chip' + (typ === 'leicht' ? ' bg-sanft' : typ === 'knifflig' ? ' bg-scharf' : typ === 'gala' ? ' bg-krone' : '') }, emo(T.sym), T.n);
  }
  var mzGezeigt = S.muenzen, mzUhr = 0;
  function muenzPille() { return h('span', { class: 'bg-pille', title: 'Tus monedas' }, emo('🪙'), h('b', { class: 'bg-mz' }, zahl(mzGezeigt))); }
  /* Münzen zählen sichtbar hoch (kurz, federnd) */
  function pillenAuffrischen(plus) {
    var ziel = S.muenzen + (plus || 0), von = mzGezeigt, t0 = performance.now(), dauer = Math.abs(ziel - von) > 0 ? 650 : 0;
    clearInterval(mzUhr);
    function setze(v) { mzGezeigt = v; [].forEach.call(root.querySelectorAll('.bg-mz'), function (b) { b.textContent = zahl(v); b.parentNode.classList.toggle('bg-hoch', v !== ziel); }); }
    if (!dauer || document.hidden) { setze(ziel); return; }
    mzUhr = setInterval(function () {
      var p = Math.min(1, (performance.now() - t0) / dauer), e = 1 - Math.pow(1 - p, 3);
      setze(Math.round(von + (ziel - von) * e));
      if (p >= 1) { clearInterval(mzUhr); setze(ziel); }
    }, 33);
  }

  /* Muster-Bildchen (bei mehreren Möglichkeiten wechselt es durch) */
  function musterBild(id, gross) {
    var mu = K.MUSTER[id], el = h('div', { class: 'bg-mm' }), zellen = [];
    if (gross) el.style.setProperty('--mm', gross + 'px');
    for (var i = 0; i < 25; i++) { var z = h('i', { class: i === 12 ? 'mitte' : '' }); zellen.push(z); el.appendChild(z); }
    var schritt = 0;
    function zeig() {
      var an = {};
      if (mu.linien) { for (var q = 0; q < mu.linien; q++) mu.alt[(schritt + q * 5) % mu.alt.length].forEach(function (i) { an[i] = 1; }); }
      else mu.alt[schritt % mu.alt.length].forEach(function (i) { an[i] = 1; });
      zellen.forEach(function (z, i) { z.classList.toggle('an', !!an[i]); });
    }
    zeig();
    return { el: el, weiter: function () { if (mu.alt.length > 1) { schritt++; zeig(); } } };
  }
  var musterUhr = 0;
  function musterWechsel(mb) {
    clearInterval(musterUhr);
    if (K.MUSTER[mb.id || ''] && K.MUSTER[mb.id].alt.length < 2) return;
    musterUhr = setInterval(function () { if (!mb.el.isConnected) { clearInterval(musterUhr); return; } if (!document.hidden && !pauseAn) mb.weiter(); }, 1400);
  }

  /* ───── Blätter (Fenster von unten) ───── */
  var blattOffen = null;
  function blatt(titel, inhalt, o) {
    o = o || {};
    blattZu(true);
    var zuX = h('button', { type: 'button', class: 'bg-zu-x', title: 'Cerrar', 'aria-label': 'Cerrar' }, '✕');
    /* Titel: vorn ein Symbol (gezeichnet), dahinter Goldschrift */
    var m = /^(\S+)\s+(.+)$/.exec(titel), kopfH = h('h2');
    if (m && St.ikonName(m[1])) { kopfH.appendChild(emo(m[1])); kopfH.appendChild(h('span', null, m[2])); }
    else kopfH.appendChild(h('span', null, titel));
    var b = h('div', { class: 'bg-blatt' }, h('div', { class: 'bg-bkopf' }, kopfH, zuX), o.reiter || null, h('div', { class: 'bg-binhalt' }, inhalt));
    var s = h('div', { class: 'bg-schleier' }, b);
    var obj = { el: s, inhalt: b.querySelector('.bg-binhalt'), beimZu: o.beimZu, zu: function (still) { if (blattOffen !== obj) return; blattOffen = null; s.remove(); if (!still && obj.beimZu) obj.beimZu(); } };
    zuX.addEventListener('click', function () { ton.spiel('klick'); obj.zu(); });
    s.addEventListener('click', function (e) { if (e.target === s) obj.zu(); });
    root.appendChild(s); blattOffen = obj;
    return obj;
  }
  function blattZu(still) { if (blattOffen) blattOffen.zu(still); }
  function zeile(sym, titel, unter, rechts) {
    return h('div', { class: 'bg-zeile' }, emo(sym), h('div', { class: 'bg-zt' }, h('b', null, titel), unter ? (typeof unter === 'string' ? h('small', null, unter) : unter) : null), rechts || null);
  }
  function schalter(an, fn) {
    var b = h('button', { type: 'button', class: 'bg-schalter' + (an ? ' an' : ''), role: 'switch', 'aria-checked': an ? 'true' : 'false' });
    b.addEventListener('click', function () { var neu = !b.classList.contains('an'); b.classList.toggle('an', neu); b.setAttribute('aria-checked', neu ? 'true' : 'false'); ton.spiel('klick'); fn(neu); });
    return b;
  }

  /* ───── Bildschirm wechseln ───── */
  function zeige(neuOrt, el) {
    if (ort === 'spiel' && neuOrt !== 'spiel') { sp = null; }
    ort = neuOrt; root.setAttribute('data-ort', neuOrt);
    ebene.innerHTML = ''; if (el) ebene.appendChild(el);
  }

  /* ═════════════ Startbildschirm ═════════════ */
  var startBild = null;
  function startDa() { return !!window.SpielStartbild && !opts.ohneStartbild; }
  var FIGUR = '<svg viewBox="0 0 160 140" aria-hidden="true"><defs>' +
    '<radialGradient id="sbgR" cx=".35" cy=".28" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".14" stop-color="#ffa3b6"/><stop offset=".55" stop-color="#e8264f"/><stop offset="1" stop-color="#6a061c"/></radialGradient>' +
    '<radialGradient id="sbgB" cx=".35" cy=".28" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".14" stop-color="#9cc4ff"/><stop offset=".55" stop-color="#2f6ee8"/><stop offset="1" stop-color="#0b2a78"/></radialGradient>' +
    '<radialGradient id="sbgG" cx=".35" cy=".28" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".14" stop-color="#9cf0c4"/><stop offset=".55" stop-color="#17a862"/><stop offset="1" stop-color="#064a28"/></radialGradient>' +
    '<radialGradient id="sbgW" cx=".42" cy=".36" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#f7f2ea"/><stop offset="1" stop-color="#d8ccb6"/></radialGradient>' +
    '<linearGradient id="sbgK" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff6c8"/><stop offset=".45" stop-color="#f6c03a"/><stop offset="1" stop-color="#9a6206"/></linearGradient></defs>' +
    '<ellipse cx="80" cy="132" rx="66" ry="6" fill="rgba(0,0,0,.35)"/>' +
    '<circle cx="36" cy="100" r="27" fill="url(#sbgB)"/><circle cx="36" cy="100" r="14" fill="url(#sbgW)"/><text x="36" y="107" font-size="19" text-anchor="middle" font-family="SpielSchrift,sans-serif" fill="#0b2a78">B</text>' +
    '<circle cx="124" cy="100" r="27" fill="url(#sbgG)"/><circle cx="124" cy="100" r="14" fill="url(#sbgW)"/><text x="124" y="107" font-size="19" text-anchor="middle" font-family="SpielSchrift,sans-serif" fill="#064a28">G</text>' +
    '<circle cx="80" cy="86" r="42" fill="url(#sbgR)"/><circle cx="80" cy="88" r="23" fill="url(#sbgW)"/>' +
    '<text x="80" y="100" font-size="31" text-anchor="middle" font-family="SpielSchrift,sans-serif" fill="#3a0612">75</text>' +
    '<ellipse cx="62" cy="62" rx="13" ry="7" fill="#fff" opacity=".55" transform="rotate(-30 62 62)"/>' +
    '<path d="M54 46 L57 18 L69 32 L80 10 L91 32 L103 18 L106 46 Z" fill="url(#sbgK)" stroke="#7a4a00" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<circle cx="57" cy="18" r="4" fill="#fff3c0"/><circle cx="80" cy="10" r="4.5" fill="#ff5a7a"/><circle cx="103" cy="18" r="4" fill="#fff3c0"/></svg>';
  var START_CSS = '' +
    '.sb-bingo.sb-demo .sb-grund{background:linear-gradient(rgba(var(--sbr),.7) 0%,rgba(var(--sbr),.18) 26%,rgba(var(--sbr),.28) 50%,rgba(var(--sbr),.88) 76%,rgba(var(--sbr),.96) 100%)}' +
    '.sb-bingo .sb-zl .sb-r{color:#3a0a16;-webkit-text-stroke-color:#3a0a16;text-shadow:0 .1em 0 #1c0408,0 .2em .4em rgba(0,0,0,.6),0 0 .6em rgba(255,200,120,.35)}' +
    '.sb-bingo .sb-zl.sb-z1 .sb-f{background-image:linear-gradient(#ffffff 25%,#ffe2c6 100%)}' +
    '.sb-bingo .sb-zl.sb-z2 .sb-f{background-image:linear-gradient(#fff6cf 15%,#ffd36a 55%,#f0a23a 100%)}' +
    '.sb-bingo .sb-figur svg{width:150px;height:132px}' +
    '.sb-kurz.sb-bingo .sb-figur svg{width:110px;height:96px}' +
    '.sb-quer.sb-bingo .sb-figur svg{width:86px;height:76px}' +
    '.sb-bingo .sb-kachel{border-radius:20px;border:1.5px solid transparent;color:#fff;' +
      'background:linear-gradient(180deg,rgba(255,255,255,.13),rgba(255,255,255,0) 48%) padding-box,linear-gradient(180deg,var(--g1),var(--g2)) padding-box,linear-gradient(var(--b),var(--b)) padding-box,' +
      'linear-gradient(170deg,#fff6cf 0%,#f0c463 16%,#9a6414 40%,#e9b84f 60%,#fff0b8 76%,#8a560e 100%) border-box;box-shadow:0 4px 0 rgba(0,0,0,.35),0 12px 22px -8px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,236,180,.3)}' +
    '.sb-bingo .sb-kachel:active{transform:scale(.96) translateY(2px)}' +
    '.sb-bingo .sb-ks{width:44px;height:44px;border-radius:50%;background:radial-gradient(circle at 50% 30%,var(--k1),var(--k2) 55%,var(--k3));box-shadow:0 0 0 2px #e8b84f,0 0 0 3.5px #4a2a04,0 4px 7px rgba(0,0,0,.5),inset 0 2px 0 rgba(255,255,255,.45),inset 0 -4px 6px rgba(0,0,0,.3)}' +
    '.sb-bingo .sb-ks .sb-bild{width:80%;height:80%}' +
    '.sb-bingo .sb-kt b{text-shadow:0 2px 0 rgba(30,6,10,.85),0 0 2px rgba(30,6,10,.7)}' +
    '.sb-bingo .sb-kt small{font-size:12px;color:#ffe3a6;opacity:1}' +
    '.sb-bingo .sb-unter{background:rgba(0,0,0,.45);border:1px solid rgba(255,214,140,.3);color:rgba(255,255,255,.95)}' +
    '.sb-bingo .sb-oben button,.sb-bingo .sb-pille{background:linear-gradient(180deg,rgba(0,0,0,.62),rgba(0,0,0,.42))!important;border:1.5px solid rgba(255,214,140,.5)!important}' +
    '.sb-bingo .sb-pille i .sb-bild{width:30px;height:30px;margin:-6px -2px -6px -6px}' +
    '.sb-bingo .sb-pille b{color:#fff;text-shadow:0 2px 0 #3a1a00,0 0 2px #3a1a00}' +
    '.sb-bingo .sb-los{background:linear-gradient(180deg,#fff3c4 0%,#ffd76a 34%,#f0a822 72%,#c98512 100%);color:#4a2400;text-shadow:0 1px 0 rgba(255,255,255,.55);box-shadow:0 6px 0 #7a4a06,0 0 0 2px rgba(255,240,190,.5),0 16px 30px rgba(0,0,0,.45),inset 0 2px 0 rgba(255,255,255,.75)}' +
    '.sb-bingo .sb-los::after{content:"";position:absolute;top:0;bottom:0;left:0;width:26%;pointer-events:none;background:linear-gradient(100deg,rgba(255,255,255,0),rgba(255,255,255,.7),rgba(255,255,255,0));transform:translateX(-160%) skewX(-20deg);animation:bgGlanz 4.5s ease-in-out 1.5s infinite}' +
    '.sb-bingo .sb-los b svg path{fill:#4a2400}' +
    '.sb-bg-schweb{position:absolute;pointer-events:none;animation:sbTreib var(--d,6s) ease-in-out var(--v,0s) 6 alternate both}' +
    '.sb-bingo .sb-punkt .sb-kt{padding-right:12px}' +
    '.sb-bingo .sb-kachel.sb-punkt::after{top:4px;right:4px;width:10px;height:10px}' +
    '.sb-kurz.sb-bingo .sb-bg-schweb:nth-child(n+3),.sb-quer.sb-bingo .sb-bg-schweb:nth-child(n+3){display:none}';
  function startPillen() { return [{ sym: '🪙', bild: St.ikonBild('muenze'), wert: zahl(S.muenzen), titel: 'Tus monedas' }, { sym: '⭐', bild: St.ikonBild('stern'), wert: String(sterneGesamt()), titel: 'Tus estrellas' }]; }
  function aufgabenPunkt() {
    tagSichern();
    if (!S.tag.geschenk) return true;
    return S.tag.a.some(function (a) { return a.ist >= a.ziel && !a.ab; }) || (S.tag.a.every(function (a) { return a.ab; }) && !S.tag.bonus);
  }
  function startKacheln() {
    tagSichern();
    var fertig = S.tag.a.filter(function (a) { return a.ab; }).length;
    var s = aktSaal(), inSaal = (S.level - 1) % K.LEVEL_JE_SAAL;
    return [
      { sym: '♾️', bild: St.ikonBild('endlos'), text: 'Sin fin', unter: 'por puro gusto', fn: function () { zeigeEndlos(); }, farbe: ['#3a8a2a', '#1a4a12', '#0a2006'], titel: 'Una ronda tras otra, con toda calma' },
      { sym: '🗺️', bild: St.ikonBild('reise'), text: 'Viaje', unter: 'Salón ' + (s + 1) + ' · ' + inSaal + ' de 10', fn: function () { zeigeReise(); }, farbe: ['#3a6ab0', '#1a3466', '#0a1430'], titel: 'Todos los salones y niveles' },
      { sym: '🍳', bild: St.ikonBild('koch'), text: 'Recetario', unter: kochbareIn(freieSaele()).length ? '¡Puedes cocinar!' : 'Ingredientes y platos', punkt: kochbareIn(freieSaele()).length > 0, bleiben: true, fn: function (api2) { kochbuch(null, function () { api2.setze({ pillen: startPillen(), kacheln: startKacheln() }); }); }, farbe: ['#c0703a', '#7a3412', '#3a1406'], titel: 'Reúne ingredientes, cocina platos' },
      { sym: '🎡', bild: St.ikonBild('rad'), text: 'Ruleta', unter: radDrehs() ? (radDrehs() === 1 ? '1 giro pendiente' : radDrehs() + ' giros pendientes') : 'Vuelve mañana', punkt: radDrehs() > 0, bleiben: true, fn: function (api2) { gluecksrad(function () { api2.setze({ pillen: startPillen(), kacheln: startKacheln() }); }); }, farbe: ['#c0304a', '#6a0a20', '#30040e'], titel: 'Un giro gratis cada día' },
      { sym: '🖋️', bild: St.ikonBild('stempel'), text: 'Mi estilo', unter: 'Sellos y cartones', bleiben: true, fn: function (api2) { boutique(function () { api2.setze({ pillen: startPillen(), kacheln: startKacheln() }); }); }, farbe: ['#8a4ab0', '#4a1a6a', '#200a30'], titel: 'Bonitos sellos, cartones y amuletos' },
      { sym: '📋', bild: St.ikonBild('liste'), text: 'Tareas', unter: S.tag.geschenk ? fertig + ' de 3 hechas' : '¡Te espera un regalo!', punkt: aufgabenPunkt(), bleiben: true, fn: function (api2) { aufgaben(function () { api2.setze({ pillen: startPillen(), kacheln: startKacheln() }); }); }, farbe: ['#b0602a', '#6a2a0a', '#301004'], titel: 'Regalo diario y tareas del día' },
      { sym: '⚙️', bild: St.ikonBild('zahnrad'), text: 'Más', unter: 'Ajustes · Ayuda · Álbum', bleiben: true, fn: function (api2) { mehr(function () { api2.setze({ pillen: startPillen(), kacheln: startKacheln() }); }); }, farbe: ['#8a7a5a', '#4a3e2a', '#201a10'], titel: 'Ajustes, cómo se juega, recuerdos, mi progreso' }
    ];
  }
  function startHaupt() {
    if (L && !L.R.ende) {
      var m = L.meta;
      return { text: 'Continuar', unter: (m.art === 'endlos' ? 'Sin fin · Ronda ' + m.n : 'Nivel ' + m.n) + ' · Bola ' + L.R.folge.length, fn: weiterspielen };
    }
    return { text: 'Jugar', unter: 'Nivel ' + S.level + ' · ' + saalDef(aktSaal()).sym + ' ' + saalDef(aktSaal()).n, fn: function () { zeigeIntro(S.level); if (!S.willkommen) willkommen(); } };
  }
  function zeigeStartbild() {
    if (!startDa() || startBild) return;
    blattZu(true); schliesseEnde();
    setzeSaal(L && !L.R.ende ? L.R.cfg.saal : aktSaal());
    root.classList.add('bg-imstart'); root.setAttribute('data-ort', 'start');
    var f = W.FARBWELT[saalDef(saalJetzt).id];
    startBild = window.SpielStartbild.zeige(root, {
      hintergrund: 'demo', z: 30, klasse: 'sb-bingo', css: START_CSS,
      welt: { a: f.a, b: f.b, c: f.c, h: '#ffe9d0', g: ['#fff27a', '#ffb01f'], l: ['#fff3c4', '#f0a822', '#8a5608'] },
      titel: 'Gala del|Bingo'.split('|'), titelGroesse: [62, 78],
      figurHtml: FIGUR, deko: [],
      unter: S.name ? '¡Qué alegría verte, ' + S.name + '! Mucha suerte hoy.' : 'Saca bolas, marca números y canta ¡BINGO! en diez salones de fiesta.',
      pillen: startPillen(),
      heim: opts.heim ? function () { speichern(); opts.heim(); } : null,
      haupt: startHaupt(),
      kacheln: startKacheln(),
      beimZu: function () { startBild = null; root.classList.remove('bg-imstart'); root.setAttribute('data-ort', ort); }
    });
    kugelnStreuen();
  }
  function kugelnStreuen() {
    var deko = root.querySelector('.sb-bingo .sb-deko'); if (!deko) return;
    /* nur wenige, klare Kugeln an den Rändern – oben bleibt Platz für die Knöpfe */
    var plaetze = [[4, 16, 46, 7], [83, 18, 42, 33], [2, 45, 38, 52], [86, 42, 44, 68]];
    plaetze.forEach(function (p, i) {
      var k = kugelEl(p[3], i === 1, false);
      k.className += ' sb-bg-schweb';
      k.style.cssText += ';left:' + p[0] + '%;top:' + p[1] + '%;--s:' + p[2] + 'px;--r:' + ((i % 3 - 1) * 12) + 'deg;--d:' + (5 + (i % 4)) + 's;--v:' + (-i * 0.7) + 's';
      deko.appendChild(k);
    });
  }
  function zumStart() {
    if (dead || startBild || !startDa()) return false;
    if (laeuftRunde()) { pauseAn = true; ton.still(); }
    schliesseEnde(); blattZu(true);
    speichern(); zeigeStartbild(); return !!startBild;
  }

  /* ═════════════ Willkommen & Hilfe ═════════════ */
  function schritte(liste) {
    return h('div', { class: 'bg-schritte' }, liste.map(function (s) { return zeile(s[0], s[1], s[2]); }));
  }
  function willkommen() {
    var reihe = h('div', { style: { display: 'flex', justifyContent: 'center', gap: '6px', padding: '4px 0 2px' } });
    [7, 22, 38, 51, 68].forEach(function (z, i) { var k = kugelEl(z, false); k.style.setProperty('--s', '48px'); k.style.animation = 'bgHuepf .9s ease-in-out ' + (i * 0.15) + 's infinite alternate'; reihe.appendChild(k); });
    var b = blatt('¡Bienvenidos a la Gala del Bingo!', [
      reihe,
      schritte([
        ['🎱', 'Sale una bola', 'La ves grande arriba y oyes cómo la cantan.'],
        ['👆', 'Toca el número en tu cartón', 'Brilla en dorado si lo tienes.'],
        ['🎉', '¿Figura completa? ¡Pulsa BINGO!', 'Quien canta primero se lleva el mejor puesto.']
      ]),
      h('button', { type: 'button', class: 'bg-gold', onclick: function () { ton.spiel('klick'); b.zu(); } }, '▶ ¡Entendido!')
    ], { beimZu: function () { S.willkommen = true; S.neuDa = true; speichern(); } });
  }
  /* Wer schon gespielt hat, sieht einmal, was neu ist */
  function neuigkeiten() {
    S.neuDa = true; speichern();
    var b = blatt('✨ Novedades en la Gala del Bingo', [
      schritte([
        ['🎫', 'Tú eliges los cartones', '1, 2, 3 o 4 cartones antes de cada ronda, como prefieras.'],
        ['🍀', 'Comodín sorpresa', 'Gira un rodillo de la suerte: marca doble, lluvia de monedas, ingredientes… ¡o un bingo instantáneo!'],
        ['🍳', 'El recetario', 'Marca ingredientes como 🥚 🧈 🍓 y cocina tres platos exquisitos en cada salón.'],
        ['🎡', 'La ruleta de premios', 'Un giro gratis cada día, y giros extra por tus bingos.'],
        ['🎉', 'Más fiesta', 'Elogios por marcar rápido, ¡y en cada bingo unas abuelitas bajan por el tobogán!']
      ]),
      h('button', { type: 'button', class: 'bg-gold', onclick: function () { ton.spiel('klick'); b.zu(); } }, '▶ ¡Genial, vamos!')
    ]);
  }
  function hilfe() {
    blatt('Cómo se juega', schritte([
      ['🎱', 'Sale una bola', 'Arriba ves la bola nueva en grande y, al lado, las últimas. El número también se canta.'],
      ['👆', 'Marca el número', '¿Tienes el número en un cartón? Brilla en dorado: tócalo. Si te equivocas, no pasa nada.'],
      ['🖼️', 'La figura', 'Arriba a la derecha ves qué casillas hay que completar. Si el dibujito cambia, vale cualquiera de las opciones.'],
      ['🎉', 'Cantar BINGO', 'Cuando la figura está completa, se ilumina el botón grande. ¡Púlsalo rápido, que los demás también cantan!'],
      ['🏆', 'Puestos', 'Cada ronda tiene pocos Bingos. Cuando se acaban, termina la ronda.'],
      ['🎫', '¿Cuántos cartones?', 'Antes de cada ronda eliges de 1 a 4 cartones. Más cartones = más bingos, pero más trabajo.'],
      ['🍀', 'Comodín', 'Se carga con cada marca. ¿Lleno? Tócalo: gira un rodillo de la suerte y te da una sorpresa: marcas, monedas, ingredientes, premio doble… ¡o incluso un bingo instantáneo!'],
      ['🪙', 'Casillas especiales', '🪙 monedas, ⚡ carga el comodín, 🎁 recuerdos para el álbum, 🗝️ tres llaves abren el cofre del tesoro, 🥚 ingredientes para el recetario.'],
      ['🍳', 'Recetario', 'Cada salón tiene tres platos. Si tienes todos los ingredientes, puedes cocinar: eso da muchas monedas.'],
      ['🎡', 'Ruleta', 'Un giro gratis al día, y por cada ' + K.RAD_BINGOS + ' bingos, un giro extra.'],
      ['🌟', 'Bola dorada', 'Las bolas doradas te regalan una casilla útil en cada cartón.'],
      ['🤖', 'Auto', '¿Va muy rápido? Con “Auto”, el juego marca por ti y también canta BINGO.'],
      ['👑', 'Duelo de gala', 'Al final de cada salón solo cuenta UN Bingo: ¡contra el anfitrión!'],
      ['♾️', 'Bingo sin fin', 'Una ronda tras otra: tranquila, variada o difícil.']
    ]));
  }

  /* ═════════════ Reise (alle Säle) ═════════════ */
  function zeigeReise() {
    var bis = aktSaal() + 1, liste = h('div', { class: 'bg-mitte' }), jetztEl = null;
    for (var nr = 0; nr <= bis; nr++) {
      var si = K.saalInfo(nr), s = si.s, zu = nr > aktSaal();
      var von = nr * K.LEVEL_JE_SAAL + 1;
      var albumN = (S.album[nr] || []).length;
      var name = s.n + (si.zyklus ? ' · ' + (si.zyklus + 1) + '.ª vuelta' : '');
      var kopf = h('div', { class: 'bg-saal-bild', style: { backgroundImage: 'url(' + W.saalBild(s.id, 520, 170) + ')' } },
        h('div', { class: 'bg-saal-name' }, h('b', null, s.sym + ' ' + name), h('small', null, 'Nivel ' + von + '–' + (von + 9))),
        S.pokale[nr] ? h('div', { class: 'bg-pokal', title: 'Gala ganada' }, '🏆') : null,
        zu ? null : h('div', { class: 'bg-saal-album' }, h('button', { type: 'button', class: 'bg-knopf', onclick: (function (n2) { return function () { album(n2); }; })(nr) }, emo('📖'), albumN + '/8')));
      var karte = h('div', { class: 'bg-saal' + (zu ? ' bg-gesperrt' : '') }, kopf);
      if (zu) karte.appendChild(h('div', { class: 'bg-saal-schloss' }, emo('🔒'), 'Gana el Duelo de gala del nivel ' + (von - 1) + ' para abrir este salón.'));
      else {
        var pfad = h('div', { class: 'bg-pfad' });
        for (var i = 0; i < K.LEVEL_JE_SAAL; i++) {
          var n = von + i, st = S.sterne[n] || 0, gala = i === K.LEVEL_JE_SAAL - 1;
          var kl = 'bg-knoten' + (n > S.level ? ' bg-zu' : '') + (n === S.level ? ' bg-jetzt' : '') + (gala ? ' bg-gala-k' : '');
          var kn = h('button', { type: 'button', class: kl, title: 'Nivel ' + n, onclick: (function (n2) { return function () { if (n2 > S.level) { ton.spiel('nein'); toast('🔒 Supera el nivel ' + S.level + ' primero.'); return; } ton.spiel('klick'); zeigeIntro(n2, true); }; })(n) },
            gala ? emo('👑') : String(n),
            h('span', { class: 'bg-ks' }, [0, 1, 2].map(function (q) { return h('i', { class: q < st ? 'an' : '' }, '★'); })));
          if (n === S.level) jetztEl = kn;
          pfad.appendChild(kn);
        }
        karte.appendChild(pfad);
      }
      liste.appendChild(karte);
    }
    setzeSaal(aktSaal());
    var seite = h('div', { class: 'bg-seite' },
      seitenKopf('Inicio', zurStartseite, 'El viaje'),
      h('div', { class: 'bg-sinhalt' }, liste));
    zeige('reise', seite);
    if (jetztEl) setTimeout(function () { try { jetztEl.scrollIntoView({ block: 'center' }); } catch (e) {} }, 60);
  }
  function zurStartseite() { if (startDa()) zeigeStartbild(); else zeigeReise(); }
  function seitenKopf(zurueck, fn, titel) {
    return h('div', { class: 'bg-skopf' },
      h('button', { type: 'button', class: 'bg-knopf', onclick: function () { ton.spiel('klick'); fn(); } }, emo('←'), h('span', { class: 'bg-wort' }, zurueck)),
      h('h2', null, h('span', null, titel)), muenzPille());
  }

  /* ═════════════ Level-Info ═════════════ */
  var introVonReise = false;
  function zeigeIntro(n, vonReise) {
    introVonReise = !!vonReise;
    var cfg = K.level(n, S.aus, S.kartenWahl); K.mitGegnern(cfg);
    var s = saalDef(cfg.saal), si = K.saalInfo(cfg.saal), mu = K.MUSTER[cfg.muster];
    setzeSaal(cfg.saal);
    var chips = [typChip(cfg.typ)];
    if (cfg.thema) chips.push(h('span', { class: 'bg-chip' }, emo(K.THEMEN[cfg.thema].sym), K.THEMEN[cfg.thema].n));
    if (cfg.proZug > 1) chips.push(h('span', { class: 'bg-chip' }, emo('⚡'), 'Dos bolas a la vez'));
    if (cfg.gold) chips.push(h('span', { class: 'bg-chip bg-sanft' }, emo('🌟'), 'Bolas doradas'));
    if (cfg.blitz) chips.push(h('span', { class: 'bg-chip bg-scharf' }, emo('💨'), 'Ritmo ágil'));
    if (!S.gesehen[cfg.muster]) chips.push(h('span', { class: 'bg-chip bg-krone' }, emo('✨'), 'Figura nueva'));
    var mb = musterBild(cfg.muster, 96); mb.id = cfg.muster;
    var spieler = cfg.boss ? 1 : Math.max(1, Math.round(cfg.gegner / 1.45));
    var st = S.sterne[n] || 0;
    var inhalt = h('div', { class: 'bg-mitte' },
      h('div', { class: 'bg-info-kopf', style: { backgroundImage: 'url(' + W.saalBild(s.id, 520, 170) + ')' } },
        h('small', null, 'Salón ' + (cfg.saal + 1) + (si.zyklus ? ' · ' + (si.zyklus + 1) + '.ª vuelta' : '') + (st ? ' · ' + '★★★'.slice(0, st) : '')), h('b', null, s.sym + ' ' + s.n)),
      h('div', { class: 'bg-chips' }, chips),
      h('div', { class: 'bg-karte-b bg-info-muster' }, mb.el, h('div', null, h('h3', null, mu.n), h('p', null, mu.e))),
      cfg.boss ? h('div', { class: 'bg-duell' }, emo(cfg.boss[1]), h('div', null, h('b', null, 'Duelo de gala contra ' + cfg.boss[0]), h('p', null, 'Solo cuenta UN Bingo: ¡gana quien cante primero! ' + cfg.boss[0] + ' juega con ' + cfg.gegner + (cfg.gegner === 1 ? ' cartón.' : ' cartones.')))) : null,
      kartenWahlBox(cfg, function (c) {
        S.kartenWahl = c; speichern();
        var sc = ebene.querySelector('.bg-sinhalt'), y = sc ? sc.scrollTop : 0;
        zeigeIntro(n, introVonReise);
        sc = ebene.querySelector('.bg-sinhalt'); if (sc) sc.scrollTop = y;
      }),
      h('div', { class: 'bg-zeilen', style: { gridTemplateColumns: '1fr 1fr' } },
        h('div', null, emo(cfg.boss ? cfg.boss[1] : '👥'), h('b', null, String(spieler)), h('small', null, cfg.boss ? 'Rivales' : 'Jugadores')),
        h('div', null, emo('🏆'), h('b', null, String(cfg.plaetze)), h('small', null, cfg.plaetze === 1 ? 'Bingo libre' : 'Bingos libres'))),
      cfg.thema ? h('div', { class: 'bg-karte-b' }, h('p', null, K.THEMEN[cfg.thema].sym + ' ' + K.THEMEN[cfg.thema].e)) : null,
      saalUebersicht(cfg.saal, n)
    );
    var seite = h('div', { class: 'bg-seite' },
      seitenKopf(introVonReise ? 'Viaje' : 'Inicio', function () { if (introVonReise) zeigeReise(); else zurStartseite(); }, 'Nivel ' + n),
      h('div', { class: 'bg-sinhalt' }, inhalt),
      h('div', { class: 'bg-sfuss' }, h('button', { type: 'button', class: 'bg-gold', onclick: function () { ton.spiel('auf'); rundeStarten(cfg, { art: 'level', n: n }); } }, emo('▶'), '¡Vamos!')));
    zeige('intro', seite);
    musterWechsel(mb);
  }

  /* Wie viele Karten? – selbst wählen (wird gemerkt), die Empfehlung des Levels ist markiert */
  var KARTEN_WORT = ['1 cartón', '2 cartones', '3 cartones', '4 cartones'];
  function kartenMini(c) {
    var mini = h('span', { class: 'bg-kstapel' });
    for (var q = 0; q < c; q++) { var o = q - (c - 1) / 2; mini.appendChild(h('i', { style: { transform: 'translateX(' + (o * 7) + 'px) rotate(' + (o * 11) + 'deg)' } })); }
    return mini;
  }
  function kartenWahlBox(cfg, fn) {
    var w = h('div', { class: 'bg-wahl bg-kwahl', style: { '--n': 4 } });
    [1, 2, 3, 4].forEach(function (c) {
      var mini = kartenMini(c);
      w.appendChild(h('button', { type: 'button', class: c === cfg.karten ? 'an' : '', onclick: function () { if (c === cfg.karten) return; ton.spiel('klick'); fn(c); } },
        mini, KARTEN_WORT[c - 1], c === cfg.empfohlen ? h('small', { class: 'bg-empf' }, '★ recomendado') : null));
    });
    return h('div', { class: 'bg-karte-b' }, h('h3', null, '🎫 ¿Cuántos cartones?'), w,
      h('p', { style: { marginTop: '8px', fontSize: '14px' } }, 'Más cartones = más opciones, pero más trabajo.'));
  }

  /* Fortschritt im Saal + Andenken zum Sammeln */
  function saalUebersicht(nr, n) {
    var s = saalDef(nr), von = nr * K.LEVEL_JE_SAAL + 1, hat = S.album[nr] || [];
    var weg = h('div', { class: 'bg-saalweg' });
    for (var i = 0; i < K.LEVEL_JE_SAAL; i++) weg.appendChild(h('i', { class: von + i < S.level ? 'an' : von + i === n ? 'jetzt' : '' }));
    var rez = rezepteVon(nr), gek = rez.filter(function (r) { return S.gekocht[r.key]; }).length;
    return h('div', { class: 'bg-karte-b' },
      h('h3', null, s.sym + ' En este salón: ' + Math.min(10, Math.max(0, S.level - von)) + ' de 10 niveles'), weg,
      h('p', { style: { marginTop: '10px', fontSize: '14px' } }, '🎁 Recuerdos aquí: ' + hat.length + ' de 8'),
      h('div', { class: 'bg-minialbum' }, s.dinge.map(function (d, i) { return h('span', { class: hat.indexOf(i) >= 0 ? '' : 'bg-fehlt', title: hat.indexOf(i) >= 0 ? d[1] : 'aún sin encontrar' }, d[0]); })),
      h('p', { style: { marginTop: '10px', fontSize: '14px' } }, '🍳 Platos aquí: ' + gek + ' de 3 cocinados'),
      h('div', { class: 'bg-minialbum' }, rez.map(function (r) { return h('span', { class: S.gekocht[r.key] ? '' : 'bg-fehlt', title: r.n }, r.sym); })));
  }

  /* ═════════════ Küche: Vorratskammer, Kochbuch, Kochen ═════════════ */
  function rezepteVon(nr) {
    var s = saalDef(nr);
    return (K.REZEPTE[s.id] || []).map(function (r, i) { return { key: s.id + ':' + i, n: r[0], sym: r[1], z: r[2], saal: nr }; });
  }
  function kannKochen(r) { return r.z.every(function (z) { return (S.vorrat[z] || 0) > 0; }); }
  function kochbareIn(bisSaal) {
    var a = [];
    for (var nr = 0; nr <= Math.min(bisSaal, K.SAELE.length - 1); nr++) rezepteVon(nr).forEach(function (r) { if (kannKochen(r)) a.push(r); });
    return a;
  }
  function freieSaele() { return Math.min(aktSaal(), K.SAELE.length - 1); }
  /* Welche Zutaten kommen auf die Karten? Fehlende für noch nicht gekochte Gerichte öfter */
  function zutatWunsch(nr) {
    var a = [];
    rezepteVon(nr).forEach(function (r) {
      r.z.forEach(function (z) {
        var fehlt = !(S.vorrat[z] > 0), neu = !S.gekocht[r.key];
        var gew = fehlt ? (neu ? 4 : 2) : 1;
        for (var q = 0; q < gew; q++) a.push(z);
      });
    });
    return a.length ? a : K.zutatenVon(nr);
  }
  function zutatName(id) { var z = K.ZUTATEN[id]; return z ? z[1] : id; }
  function zutatSym(id) { var z = K.ZUTATEN[id]; return z ? z[0] : '❔'; }
  function kochLohn(r) { return Math.round((S.gekocht[r.key] ? 220 : 450) * K.faktor(r.saal * K.LEVEL_JE_SAAL + 1) * (1 + 0.04 * Math.min(10, aktSaal()))); }

  /* Kochen: Zutaten fliegen in den Topf, es dampft, das Gericht kommt heraus */
  var kochtGerade = false;
  function kochen(r, danach) {
    if (kochtGerade || !kannKochen(r)) return;
    kochtGerade = true;
    r.z.forEach(function (z) { S.vorrat[z]--; if (S.vorrat[z] <= 0) delete S.vorrat[z]; });
    var erstes = !S.gekocht[r.key], lohn = kochLohn(r);
    S.gekocht[r.key] = (S.gekocht[r.key] || 0) + 1;
    S.muenzen += lohn;
    var meister = false, mBonus = 0, sId = saalDef(r.saal).id;
    if (erstes && !S.meisterkoch[sId] && rezepteVon(r.saal).every(function (x) { return S.gekocht[x.key]; })) {
      meister = true; S.meisterkoch[sId] = true; mBonus = Math.round(1200 * K.faktor(r.saal * K.LEVEL_JE_SAAL + 1)); S.muenzen += mBonus;
    }
    speichern();
    var topf = h('div', { class: 'bg-topf', html: W.topfSvg() });
    var zut = h('div', { class: 'bg-kzut' }, r.z.map(function (z, i) { return h('span', { style: { '--i': i } }, zutatSym(z)); }));
    var gericht = h('div', { class: 'bg-kgericht' }, h('span', null, r.sym));
    var text = h('div', { class: 'bg-ktext' }, h('b', null, r.n + (erstes ? ' – ¡nuevo en el recetario!' : ' – ¡a la mesa!')), h('small', null, '+' + zahl(lohn) + ' monedas'));
    var el = h('div', { class: 'bg-kochen' }, h('div', { class: 'bg-kbuehne' }, h('div', { class: 'bg-kstrahl' }), topf, zut, gericht), text,
      h('button', { type: 'button', class: 'bg-gold', onclick: function () { ton.spiel('klick'); zu(); } }, emo('✔'), '¡Delicioso!'));
    root.appendChild(el);
    ton.spiel('kochen');
    setTimeout(function () { ton.spiel('truhe'); var g = relRect(gericht); jubel.konfetti(g.x, g.y, 60, 1); jubel.funken(g.x, g.y, 30, '#ffe08a'); wecke(); pillenAuffrischen(0); }, 1900);
    if (meister) setTimeout(function () { if (!el.isConnected) return; grosseAnsage('¡Chef estrella!', '👨‍🍳 ' + saalDef(r.saal).n + ' · +' + zahl(mBonus) + ' 🪙'); ton.spiel('sieg'); jubel.regen(120); wecke(); }, 3000);
    tagSichern(); aufgabeZaehlen('kochen', 1); speichern();
    var weg = false;
    function zu() { if (weg) return; weg = true; kochtGerade = false; el.classList.add('bg-ausblenden'); setTimeout(function () { el.remove(); }, 250); if (danach) danach(); }
  }

  function kochbuch(nurSaal, danach) {
    var inhalt = [], bis = freieSaele();
    var vorr = Object.keys(S.vorrat).filter(function (z) { return S.vorrat[z] > 0; });
    inhalt.push(h('div', { class: 'bg-karte-b' }, h('h3', null, '🧺 Despensa'),
      vorr.length ? h('div', { class: 'bg-vorrat' }, vorr.map(function (z) { return h('span', { class: 'bg-chip', title: zutatName(z) }, h('i', { class: 'bg-zsym' }, zutatSym(z)), '×' + S.vorrat[z]); }))
        : h('p', { style: { fontSize: '14px' } }, 'Aún vacía. Encontrarás ingredientes en los cartones de bingo: ¡solo márcalos!')));
    for (var nr = 0; nr <= bis; nr++) {
      if (nurSaal != null && nr !== nurSaal) continue;
      var s = saalDef(nr), rez = rezepteVon(nr);
      var gek = rez.filter(function (r) { return S.gekocht[r.key]; }).length;
      var liste = h('div', { class: 'bg-rezepte' });
      rez.forEach(function (r) {
        var kann = kannKochen(r), mal = S.gekocht[r.key] || 0;
        liste.appendChild(h('div', { class: 'bg-rezept' + (mal ? ' bg-hat' : '') + (kann ? ' bg-kann' : '') },
          h('div', { class: 'bg-rbild' }, h('span', null, r.sym), mal ? h('i', null, '×' + mal) : null),
          h('div', { class: 'bg-rtext' }, h('b', null, r.n),
            h('div', { class: 'bg-rzut' }, r.z.map(function (z) { var da = (S.vorrat[z] || 0) > 0; return h('span', { class: da ? 'bg-da' : '', title: zutatName(z) + (da ? ' ✔' : '') }, zutatSym(z)); }))),
          kann ? h('button', { type: 'button', class: 'bg-knopf bg-kauf', onclick: function () { ton.spiel('klick'); kochen(r, function () { kochbuch(nurSaal, danach); }); } }, emo('🍳'), 'Cocinar')
            : h('small', { class: 'bg-rlohn' }, emo('🪙'), zahl(kochLohn(r)))));
      });
      inhalt.push(h('div', { class: 'bg-karte-b' }, h('h3', null, s.sym + ' ' + s.n + '  ' + gek + '/3' + (S.meisterkoch[s.id] ? '  👨‍🍳' : '')), liste));
    }
    if (nurSaal == null && bis < K.SAELE.length - 1) inhalt.push(h('p', { class: 'bg-zaehler', style: { textAlign: 'center', margin: 0 } }, '🔒 Cada salón nuevo trae tres platos nuevos.'));
    inhalt.push(h('p', { class: 'bg-zaehler', style: { textAlign: 'center', margin: 0 } }, 'Los tres platos de un salón = chef estrella + monedas extra.'));
    blatt('🍳 Recetario', inhalt, { beimZu: danach });
  }

  /* ═════════════ Endlos-Bingo (Einstellung) ═════════════ */
  function zeigeEndlos() {
    var E = S.endlos;
    if (E.saal > Math.min(aktSaal(), K.SAELE.length - 1)) E.saal = 0;
    setzeSaal(E.saal);
    function wahl(liste, wert, fn, n) {
      var w = h('div', { class: 'bg-wahl', style: { '--n': n || liste.length } });
      liste.forEach(function (x) {
        w.appendChild(h('button', { type: 'button', class: x[0] === wert ? 'an' : '', onclick: function () { ton.spiel('klick'); fn(x[0]); speichern(); zeigeEndlos(); } }, typeof x[1] === 'string' ? emo(x[1]) : x[1], x[2]));
      });
      return w;
    }
    var saele = []; for (var i = 0; i <= Math.min(aktSaal(), K.SAELE.length - 1); i++) saele.push([i, K.SAELE[i].sym, K.SAELE[i].n.split(' ')[0]]);
    var inhalt = h('div', { class: 'bg-mitte' },
      h('div', { class: 'bg-karte-b' }, h('h3', null, '¿Cómo lo quieres?'),
        wahl([['bunt', '🎲', 'Variado'], ['leicht', '🌿', 'Tranquilo'], ['knifflig', '🔥', 'Difícil']], E.art, function (v) { E.art = v; }),
        h('p', { style: { marginTop: '8px', fontSize: '14px' } }, E.art === 'bunt' ? 'A veces fácil, a veces difícil: cada ronda, una sorpresa.' : E.art === 'leicht' ? 'Muy tranquilo, con bolas doradas. Casi siempre hay Bingo.' : 'Figuras grandes, ritmo ágil, rivales fuertes.')),
      h('div', { class: 'bg-karte-b' }, h('h3', null, '¿Cuántos cartones?'),
        wahl([1, 2, 3, 4].map(function (c) { return [c, kartenMini(c), KARTEN_WORT[c - 1]]; }), E.karten, function (v) { E.karten = v; }, 4),
        h('p', { style: { marginTop: '8px', fontSize: '14px' } }, 'Más cartones = más opciones, pero más trabajo.')),
      h('div', { class: 'bg-karte-b' }, h('h3', null, '¿En qué salón?'),
        wahl(saele, E.saal, function (v) { E.saal = v; }, Math.min(4, saele.length)),
        saele.length < K.SAELE.length ? h('p', { style: { marginTop: '8px', fontSize: '14px' } }, '🔒 Más salones se abren en el viaje.') : null),
      E.runden ? h('p', { class: 'bg-zaehler', style: { textAlign: 'center' } }, '♾️ Ya llevas ' + E.runden + ' rondas sin fin') : null
    );
    var seite = h('div', { class: 'bg-seite' },
      seitenKopf('Inicio', zurStartseite, 'Bingo sin fin'),
      h('div', { class: 'bg-sinhalt' }, inhalt),
      h('div', { class: 'bg-sfuss' }, h('button', { type: 'button', class: 'bg-gold', onclick: function () { ton.spiel('auf'); endlosRunde(); } }, emo('▶'), 'Jugar sin fin')));
    zeige('endlos', seite);
  }
  function endlosCfg(runde) { var E = S.endlos; return K.endlos(E.art, E.karten, runde, E.saal, S.aus, E.seed); }
  function endlosRunde() {
    var n = S.endlos.runden + 1;
    rundeStarten(endlosCfg(n), { art: 'endlos', n: n });
  }

  /* ═════════════ Die Runde ═════════════ */
  var autoAb = -1, bingoAutoAb = -1, falschGesagt = false, fastVorher = {};
  function rundeStarten(cfg, meta) {
    cfg.takt = Math.round(cfg.takt * (S.einst.tempo || 1) * 100) / 100;
    cfg.zutaten = zutatWunsch(cfg.saal);
    var seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) | 0;
    L = { R: K.neueRunde(cfg, seed), meta: meta };
    /* Glücksrad-Gewinn „Joker“: diese Runde startet mit einem fertigen Joker */
    if (S.jokerGut > 0) { S.jokerGut--; L.R.jokerZahl = Math.min(3, L.R.jokerZahl + 1); }
    S.gesehen[cfg.muster] = 1;
    if (S.einst.ansage) ton.stimmeLaden();
    pauseAn = false; autoAb = -1; bingoAutoAb = -1; falschGesagt = false; fastVorher = {};
    kraftLaeuft = false; var altW = root.querySelector('.bg-walze'); if (altW) altW.remove();
    serie = 0; serieBall = -1; var altR = root.querySelector('.bg-rutsche'); if (altR) altR.remove();
    speichern();
    baueSpiel();
    ticker(cfg.boss ? cfg.boss[1] + ' ' + cfg.boss[0] + ' te espera.' : '🍀 ¡Mucha suerte!', true);
    wecke();
  }
  function weiterspielen() {
    if (!L || L.R.ende) { zeigeIntro(S.level); return; }
    pauseAn = false; autoAb = -1; bingoAutoAb = -1; fastVorher = {};
    if (!sp || ort !== 'spiel') baueSpiel();
    L.R.naechste = Math.max(L.R.naechste, L.R.z + 1.5);
    ticker('▶ ¡Seguimos!', true);
    wecke();
  }

  function baueSpiel() {
    var R = L.R, cfg = R.cfg, m = L.meta, s = saalDef(cfg.saal);
    setzeSaal(cfg.saal);
    var trommelCv = h('canvas', { class: 'bg-trommel' });
    var jetzt = h('div', { class: 'bg-jetzt' }, h('div', { class: 'bg-wart' }, 'El bombo', h('br'), 'está girando …'));
    var verlauf = h('div', { class: 'bg-verlauf' });
    var nr = h('div', { class: 'bg-nr' }, 'Bola 0 de 75');
    var mb = musterBild(cfg.muster); mb.id = cfg.muster;
    var plaetze = h('div', { class: 'bg-plaetze' });
    var tick = h('div', { class: 'bg-ticker' });
    var leute = h('div', { class: 'bg-leute', title: cfg.boss ? 'Duelo de gala' : 'Jugadores en esta ronda' }, cfg.boss ? emo('👑') : emo('👥'), cfg.boss ? 'Duelo' : [String(R.gegner.length), h('span', { class: 'bg-wort' }, ' jugadores')]);
    var korbZ = h('b', null, String((R.stat.zutaten || []).length));
    var korb = h('div', { class: 'bg-korb', title: 'Ingredientes de esta ronda' }, h('span', { class: 'bg-zsym' }, '🧺'), korbZ);
    var karten = h('div', { class: 'bg-karten' });
    var jokerL = null, jokerZ = h('span', { class: 'bg-zahl' });
    var jokerB = h('button', { type: 'button', class: 'bg-rund bg-joker', title: 'Comodín: marca una casilla útil en cada cartón' }, emo('🍀'), h('span', { class: 'bg-rl' }, 'Comodín'), jokerZ);
    var bingoB = h('button', { type: 'button', class: 'bg-bingo' }, '¡BINGO!');
    var autoB = h('button', { type: 'button', class: 'bg-rund bg-auto' + (S.einst.auto ? ' bg-aktiv' : ''), title: 'Auto: el juego marca por ti' }, emo('🤖'), h('span', { class: 'bg-rl' }, 'Auto'));
    var titel = m.art === 'endlos' ? 'Bingo sin fin' : s.n;
    var unter = (m.art === 'endlos' ? 'Ronda ' + m.n : 'Nivel ' + m.n) + ' · ' + K.TYPEN[cfg.typ].sym + ' ' + K.TYPEN[cfg.typ].n;
    var el = h('div', { class: 'bg-spiel' },
      h('div', { class: 'bg-kopf' },
        h('button', { type: 'button', class: 'bg-knopf', title: 'Pausa', 'aria-label': 'Pausa', onclick: function () { ton.spiel('klick'); pauseZeigen(); } }, emo('⏸'), h('span', { class: 'bg-wort' }, 'Pausa')),
        h('div', { class: 'bg-titel' }, h('b', null, s.sym + ' ' + titel), h('small', null, unter)),
        muenzPille()),
      h('div', { class: 'bg-zieh' }, trommelCv, h('div', { class: 'bg-aktuell' }, jetzt, verlauf, nr), h('div', { class: 'bg-musterbox' }, mb.el, h('small', null, K.MUSTER[cfg.muster].n))),
      h('div', { class: 'bg-status' }, plaetze, h('div', { class: 'bg-stright' }, korb, leute), tick),
      karten,
      h('div', { class: 'bg-fuss' }, jokerB, bingoB, autoB));
    zeige('spiel', el);
    sp = { el: el, trommelCv: trommelCv, jetzt: jetzt, verlauf: verlauf, nr: nr, plaetze: plaetze, tick: tick, karten: karten, jokerB: jokerB, jokerL: jokerL, jokerZ: jokerZ, bingoB: bingoB, autoB: autoB, korb: korb, korbZ: korbZ, kEl: [] };
    if (R.x2) el.classList.add('bg-x2an');
    trommel = new W.Trommel(trommelCv);
    R.karten.forEach(function (Kt, k) { var ke = baueKarte(k); sp.kEl.push(ke); karten.appendChild(ke); });
    karten.addEventListener('click', function (e) { var f = e.target.closest('.bg-f'); if (f) feldTipp(+f.getAttribute('data-k'), +f.getAttribute('data-i'), f); });
    bingoB.addEventListener('click', bingoTipp);
    jokerB.addEventListener('click', jokerTipp);
    autoB.addEventListener('click', function () {
      S.einst.auto = !S.einst.auto; autoB.classList.toggle('bg-aktiv', S.einst.auto); ton.spiel('klick');
      toast(S.einst.auto ? '🤖 Auto activado: el juego marca y canta BINGO por ti.' : '👆 Auto desactivado: marcas tú.');
      if (S.einst.auto) { autoAb = L.R.z + 0.3; } speichern();
    });
    /* nach dem Neuladen: alte Kugeln wieder zeigen */
    var f = R.folge;
    if (f.length) {
      sp.jetzt.innerHTML = ''; sp.jetzt.appendChild(kugelEl(f[f.length - 1], R.gold.indexOf(f[f.length - 1]) >= 0));
      for (var i = Math.max(0, f.length - 6); i < f.length - 1; i++) sp.verlauf.insertBefore(kugelEl(f[i], R.gold.indexOf(f[i]) >= 0, true), sp.verlauf.firstChild);
      while (sp.verlauf.children.length > 5) sp.verlauf.lastChild.remove();
      sp.nr.textContent = 'Bola ' + f.length + ' de 75';
    }
    malePlaetze(); jokerZeigen(); bingoKnopf(); hinweiseAuffrischen();
    musterWechsel(mb);
    requestAnimationFrame(function () { trommelGroesse(); layoutKarten(); });
  }
  function trommelGroesse() {
    if (!sp || !trommel) return;
    var w = sp.trommelCv.clientWidth, hh = sp.trommelCv.clientHeight;
    if (w && hh) trommel.groesse(w, hh);
  }
  function baueKarte(k) {
    var R = L.R, Kt = R.karten[k], mu = K.MUSTER[R.cfg.muster], d = karteDef(), s = saalDef(R.cfg.saal);
    var musterZellen = {}; if (mu.alt.length === 1 && !mu.linien && mu.id !== 'voll') mu.alt[0].forEach(function (i) { musterZellen[i] = 1; });
    var el = h('div', { class: 'bg-karte' + (d.dunkel ? ' bg-dunkel' : '') + (d.marmor ? ' bg-marmor' : ''), 'data-k': k,
      style: { '--r1': d.rand[0], '--r2': d.rand[1], '--r3': d.rand[2], '--f1': d.feld[0], '--f2': d.feld[1], '--zf': d.zahl } });
    el.appendChild(h('div', { class: 'bg-kk' }, K.BUCH.map(function (b, i) { return h('span', { class: 'bg-kb bg-k' + i }, b); })));
    var f = h('div', { class: 'bg-kf' });
    Kt.z.forEach(function (z, i) {
      var c = 'bg-f' + (i === 12 ? ' bg-frei' : '') + (musterZellen[i] ? ' bg-mu' : '');
      var b = h('button', { type: 'button', class: c, 'data-k': k, 'data-i': i, 'aria-label': i === 12 ? 'Casilla libre' : 'Número ' + z },
        h('b', null, i === 12 ? St.ikon('stern') : String(z)),
        Kt.sf[i] === 'zutat' ? h('i', { class: 'bg-sf bg-sfz' }, zutatSym((Kt.zu || {})[i])) : Kt.sf[i] ? h('i', { class: 'bg-sf' }, emo(SF_EMO[Kt.sf[i]])) : null);
      if (i !== 12 && Kt.m[i]) { b.classList.add('bg-drauf'); b.appendChild(stempelEl(false)); }
      f.appendChild(b);
    });
    el.appendChild(f);
    if (Kt.platz) bandSetzen(el, Kt.platz, false);
    return el;
  }
  function stempelEl(anim) {
    var e = h('span', { class: 'bg-st' + (anim === 'druck' ? ' bg-druck' : ''), html: W.stempelSvg(stempelDef()), style: { '--dr': Math.round(Math.random() * 36 - 18) + 'deg' } });
    if (!anim) e.style.animation = 'none';
    return e;
  }
  /* Der sichtbare Stempel: senkt sich aufs Feld, drückt, hebt ab. Gibt die Zeit bis zum Aufdrücken zurück (ms). */
  var STEMPEL_DRUCK = 0.42, STEMPEL_DAUER = 640;
  function stempler(f, verz) {
    var r = relRect(f), w = Math.max(58, Math.min(170, r.w * 1.62)), hh = w * 1.3;
    var schatten = h('div', { class: 'bg-stschatten', style: { left: (r.x - r.w * 0.48) + 'px', top: (r.y - r.h * 0.32) + 'px', width: (r.w * 0.96) + 'px', height: (r.h * 0.64) + 'px', animationDelay: verz + 'ms' } });
    var el = h('div', { class: 'bg-stempler', html: W.stemplerSvg(stempelDef()), style: { left: (r.x - w / 2) + 'px', top: (r.y - hh * 0.975) + 'px', width: w + 'px', height: hh + 'px', animationDelay: verz + 'ms' } });
    root.appendChild(schatten); root.appendChild(el);
    setTimeout(function () { el.remove(); schatten.remove(); }, STEMPEL_DAUER + verz + 60);
    return verz + Math.round(STEMPEL_DAUER * STEMPEL_DRUCK);
  }
  /* Gold-Welle: die Felder des fertigen Musters leuchten nacheinander auf */
  function welle(k) {
    if (!L || !sp || !sp.kEl[k]) return;
    var Kt = L.R.karten[k], mu = K.MUSTER[L.R.cfg.muster], felder = sp.kEl[k].querySelectorAll('.bg-f'), zellen = {};
    mu.alt.forEach(function (a) { if (a.every(function (i) { return Kt.m[i]; })) a.forEach(function (i) { zellen[i] = 1; }); });
    Object.keys(zellen).map(Number).sort(function (a, b) { return a - b; }).forEach(function (i, q) {
      var f = felder[i]; if (!f) return;
      f.style.setProperty('--wv', (q * 65) + 'ms'); f.classList.remove('bg-welle'); void f.offsetWidth; f.classList.add('bg-welle');
    });
  }
  /* ───── Effekte zum Jubeln (nur kurz, nie dauernd auf dem Feld) ───── */
  var bewegungAus = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* Lob-Wort in Bonbon-Optik (ohne Stimme) */
  var LOB = [[3, '¡Súper!', 'gold'], [5, '¡Genial!', 'rosa'], [7, '¡Maravilloso!', 'gruen'], [10, '¡Fantástico!', 'blau'], [13, '¡De ensueño!', 'lila'], [16, '¡Sensacional!', 'gold']];
  function lobWort(text, x, y, farbe, gross) {
    if (!sp || document.hidden) return;
    var rw = root.clientWidth, el = h('div', { class: 'bg-lob bg-lob-' + (farbe || 'gold') + (gross ? ' bg-lobgross' : ''), 'data-t': text }, h('span', null, text));
    el.style.visibility = 'hidden'; root.appendChild(el);
    /* lange Wörter (auch übersetzt) passen immer auf den Bildschirm */
    var bw = el.offsetWidth, maxW = rw * 0.9;
    if (bw > maxW) { el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * maxW / bw).toFixed(1) + 'px'; bw = maxW; }
    var halb = bw / 2 + 8, lx = Math.max(halb, Math.min(rw - halb, x)), ly = Math.max(70, y);
    el.style.left = lx + 'px'; el.style.top = ly + 'px'; el.style.visibility = '';
    var n = gross ? 13 : 7, kr = gross ? 1.1 : 0.75;
    jubel.sterne(lx - bw * 0.45, ly, n, kr); jubel.sterne(lx + bw * 0.45, ly, n, kr); wecke();
    ton.spiel('lob');
    setTimeout(function () { el.remove(); }, 1300);
  }
  /* Stempel-Serie: wer gezogene Zahlen zügig stempelt, hört aufsteigende Töne und bekommt Lob */
  var serie = 0, serieBall = -1;
  function serieZaehlen(e) {
    if (!L || e.frei) return;
    var R = L.R, z = R.karten[e.k] && R.karten[e.k].z[e.i], pos = R.folge.lastIndexOf(z);
    if (pos < R.folge.length - 2 || serieBall === R.folge.length) return;
    serieBall = R.folge.length; serie++;
    var lob = null; LOB.forEach(function (x) { if (x[0] === serie) lob = x; });
    if (!lob && serie > 16 && (serie - 16) % 4 === 0) lob = [serie, '¡Increíble!', ['rosa', 'gruen', 'blau', 'lila'][((serie - 16) / 4) % 4]];
    if (lob && sp && sp.kEl[e.k]) { var r = relRect(sp.kEl[e.k]); setTimeout(function () { lobWort(lob[1], r.x, r.y - r.h * 0.18, lob[2]); }, 260); }
  }
  function serieVerpasst(neuZ) {
    if (!L || !serie) return;
    var R = L.R, n = R.folge.length;
    if (K.offen(R).some(function (p) { var z = R.karten[p[0]].z[p[1]]; return z !== neuZ && R.folge.lastIndexOf(z) < n - 2; })) serie = 0;
  }
  /* Großer Bingo-Moment: goldener Lichtblitz, Druckwelle, Karte bebt, Sterne + Münzfontäne */
  function bingoKnall(k) {
    if (!sp || !sp.kEl[k] || document.hidden) return;
    var el = sp.kEl[k], r = relRect(el);
    var licht = h('div', { class: 'bg-lichtblitz', style: { '--lx': r.x + 'px', '--ly': r.y + 'px' } });
    root.appendChild(licht); setTimeout(function () { licht.remove(); }, 700);
    [0, 160].forEach(function (v) {
      var ring = h('div', { class: 'bg-druckwelle', style: { left: r.x + 'px', top: r.y + 'px', animationDelay: v + 'ms' } });
      root.appendChild(ring); setTimeout(function () { ring.remove(); }, 900 + v);
    });
    el.classList.remove('bg-beben'); void el.offsetWidth; el.classList.add('bg-beben');
    jubel.sterne(r.x, r.y, 34, 1.3); wecke();
    var pille = sp.el.querySelector('.bg-pille');
    for (var q = 0; q < 6; q++) setTimeout(function () { if (sp) { flieg('🪙', el, pille); ton.spiel('muenze'); } }, 380 + q * 90);
  }
  /* Die Rutsch-Omas: bei deinem Bingo sausen 1–3 Damen über die Rutsche (über der Trommel, nie über den Karten) */
  var omaStart = Math.floor(Math.random() * 3);
  function omaRutsche(anzahl) {
    if (!sp || bewegungAus || document.hidden || S.einst.omas === false) return;
    var box = sp.el.querySelector('.bg-zieh'); if (!box) return;
    var w = Math.round(box.offsetWidth + 16), hh = Math.round(box.offsetHeight + 10);
    if (w < 160 || hh < 90) return;
    var alt = root.querySelector('.bg-rutsche'); if (alt) alt.remove();
    var T = Math.max(12, Math.min(26, Math.min(w, hh) * 0.08)), sk = T / 14;
    var P = { ax: w * 0.97, ay: hh * 0.2, bx: w * 0.8, c1x: w * 0.58, c2x: w * 0.54, c2y: hh * 0.86, ex: w * 0.27, ey: hh * 0.86, fx: w * 0.02 };
    var d = 'M' + P.ax + ' ' + P.ay + 'L' + P.bx + ' ' + P.ay + 'C' + P.c1x + ' ' + P.ay + ' ' + P.c2x + ' ' + P.c2y + ' ' + P.ex + ' ' + P.ey + 'L' + P.fx + ' ' + P.ey;
    var lx1 = w * 0.84, lx2 = w * 0.95, sprossen = '';
    for (var yy = P.ay + 14; yy < hh; yy += 13) sprossen += '<path d="M' + lx1 + ' ' + yy + 'H' + lx2 + '"/>';
    var svg = '<svg width="' + w + '" height="' + hh + '" viewBox="0 0 ' + w + ' ' + hh + '" aria-hidden="true"><defs>' +
      '<linearGradient id="bgRu" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffd04a"/><stop offset=".45" stop-color="#ff7aa8"/><stop offset="1" stop-color="#b56cff"/></linearGradient></defs>' +
      /* Leiter + Plattform */
      '<g stroke="#8a5a2a" stroke-width="' + (2.2 * sk) + '" stroke-linecap="round">' + sprossen + '</g>' +
      '<path d="M' + lx1 + ' ' + (P.ay - 2) + 'V' + hh + 'M' + lx2 + ' ' + (P.ay - 2) + 'V' + hh + '" stroke="#ffd98a" stroke-width="' + (3.4 * sk) + '" stroke-linecap="round"/>' +
      '<path d="M' + (P.bx + 4) + ' ' + (P.ay - T * 1.5) + 'H' + (w * 0.97) + '" stroke="#ffd98a" stroke-width="' + (2.6 * sk) + '" stroke-linecap="round"/>' +
      /* Rutsche: Schatten, Rand, Bahn, Bonbon-Streifen, Glanz, hintere Reling */
      '<path d="' + d + '" fill="none" stroke="rgba(0,0,0,.32)" stroke-width="' + (T + 6) + '" stroke-linecap="round" transform="translate(0 ' + (T * 0.45) + ')"/>' +
      '<path d="' + d + '" fill="none" stroke="#6a1e3a" stroke-width="' + (T + 4) + '" stroke-linecap="round"/>' +
      '<path d="' + d + '" fill="none" stroke="url(#bgRu)" stroke-width="' + T + '" stroke-linecap="round"/>' +
      '<path d="' + d + '" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="' + (T * 0.42) + '" stroke-dasharray="' + (T * 0.7) + ' ' + (T * 1.1) + '"/>' +
      '<path d="' + d + '" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2" transform="translate(0 ' + (-T * 0.36) + ')"/>' +
      '<path class="bg-rbahn" d="' + d + '" fill="none" stroke="none"/>' +
      '<g class="bg-romas"></g></svg>';
    /* die Rutsche steht IM Trommel-Fach, hinter der gezogenen Kugel – die Kugel bleibt immer lesbar */
    var el = h('div', { class: 'bg-rutsche', html: svg, style: { left: '-8px', top: '-5px', width: w + 'px', height: hh + 'px' } });
    box.appendChild(el); box.classList.add('bg-rutschtda');
    var bahn = el.querySelector('.bg-rbahn'), gruppe = el.querySelector('.bg-romas'), len = bahn.getTotalLength();
    var omas = [], NS = 'http://www.w3.org/2000/svg';
    for (var i = 0; i < anzahl; i++) {
      var g = document.createElementNS(NS, 'g'); g.innerHTML = W.omaSvg(omaStart + i); g.style.opacity = '0';
      gruppe.appendChild(g); omas.push({ g: g, start: 0.3 + i * 0.42, gelandet: false });
    }
    omaStart += anzahl;
    var DAUER = 1.25, HUEPF = 0.45, t0 = performance.now();
    function setze(o, x, y, rot, sc, al) {
      o.g.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + rot.toFixed(1) + ') scale(' + (sk * sc).toFixed(3) + ')');
      o.g.style.opacity = String(al);
    }
    function schritt(t) {
      if (!el.isConnected) return;
      var s = (t - t0) / 1000, weiter = false;
      omas.forEach(function (o) {
        var u = s - o.start;
        if (u < 0) { weiter = true; return; }
        if (!o.los) { o.los = true; ton.spiel('rutsche'); }
        if (u < DAUER) {
          var q = Math.pow(u / DAUER, 1.7), L1 = q * len, p = bahn.getPointAtLength(L1), p2 = bahn.getPointAtLength(Math.min(len, L1 + 2));
          var vx = p2.x - p.x, vy = p2.y - p.y, vl = Math.hypot(vx, vy) || 1;
          if (L1 + 2 > len) { vx = -1; vy = 0; vl = 1; }
          var nx = -vy / vl, ny = vx / vl, rot = Math.atan2(vy, vx) * 180 / Math.PI - 180;
          setze(o, p.x + nx * T * 0.5, p.y + ny * T * 0.5, rot, 1, Math.min(1, u * 6));
          weiter = true;
        } else if (u < DAUER + HUEPF) {
          var v = (u - DAUER) / HUEPF, ende = bahn.getPointAtLength(len);
          if (!o.gelandet) { o.gelandet = true; ton.spiel('plopp'); var lr = relRect(el), fk = lr.w / w; jubel.sterne(lr.x - lr.w / 2 + ende.x * fk, lr.y - lr.h / 2 + (ende.y - T) * fk, 12, 0.7); wecke(); }
          setze(o, ende.x - v * 34 * sk, ende.y - T * 0.5 - Math.sin(v * Math.PI) * 26 * sk, -v * 14, 1 + Math.sin(v * Math.PI) * 0.12, 1 - v * v);
          weiter = true;
        } else o.g.style.opacity = '0';
      });
      if (weiter) requestAnimationFrame(schritt);
      else { el.classList.add('bg-ausblenden'); setTimeout(function () { el.remove(); if (!box.querySelector('.bg-rutsche')) box.classList.remove('bg-rutschtda'); }, 300); }
    }
    requestAnimationFrame(schritt);
  }
  function bandSetzen(el, platz, anim) {
    var alt = el.querySelector('.bg-band'); if (alt) alt.remove();
    el.classList.add('bg-hatbingo'); el.classList.remove('bg-istbereit');
    var b = h('div', { class: 'bg-band' }, h('b', null, '¡BINGO!'), h('small', null, platzText(platz)));
    if (!anim) b.style.animation = 'none';
    el.appendChild(b);
  }
  /* Karten so groß wie möglich anordnen */
  function layoutKarten() {
    if (!sp || !L) return;
    var box = sp.karten, n = L.R.karten.length;
    var bw = box.clientWidth - 16, bh = box.clientHeight - 22; if (bw <= 0 || bh <= 0) return;
    var G = 12, best = { z: 0, c: 1 };
    for (var c = 1; c <= n; c++) {
      var r = Math.ceil(n / c);
      var z = Math.min((bw - (c - 1) * G) / c / 5.7, (bh - (r - 1) * (G + 4)) / r / 6.42);
      if (z > best.z + 0.5) best = { z: z, c: c };
    }
    var zz = Math.max(22, Math.min(root.classList.contains('bg-gross') ? 150 : root.classList.contains('bg-breit') ? 104 : 78, Math.floor(best.z)));
    box.style.gridTemplateColumns = 'repeat(' + best.c + ',auto)';
    box.style.gap = (G + 4) + 'px ' + G + 'px';
    sp.kEl.forEach(function (e) { e.style.setProperty('--z', zz + 'px'); });
  }

  function ticker(text, wichtig) {
    if (!sp) return;
    sp.tick.innerHTML = ''; sp.tick.appendChild(h('span', { class: wichtig ? 'bg-wichtig' : '' }, text));
  }
  function malePlaetze(neuIdx) {
    if (!sp) return;
    var R = L.R, P = R.cfg.plaetze, el = sp.plaetze; el.innerHTML = '';
    for (var i = 0; i < P; i++) {
      var b = R.belegt[i], c;
      if (!b) c = h('span', { class: 'bg-platz', title: 'Aún libre' }, emo(P === 1 ? '👑' : '🏆'), P === 1 ? 'libre' : (i + 1) + '.');
      else if (b.wer === 'du') c = h('span', { class: 'bg-platz bg-du', title: 'Tu Bingo' }, emo('⭐'), meinName(true));
      else c = h('span', { class: 'bg-platz bg-weg', title: b.name }, emo(b.emo), b.name);
      if (neuIdx === i) c.classList.add('bg-plopp');
      el.appendChild(c);
    }
  }
  function jokerZeigen() {
    if (!sp) return;
    var R = L.R;
    sp.jokerB.style.setProperty('--p', Math.round(R.joker / R.cfg.jokerMax * 100));
    sp.jokerZ.textContent = R.jokerZahl ? String(R.jokerZahl) : '';
    var war = sp.jokerB.classList.contains('bg-an');
    sp.jokerB.classList.toggle('bg-an', R.jokerZahl > 0);
    if (R.jokerZahl > 0 && !war) { sp.jokerB.classList.remove('bg-puls'); void sp.jokerB.offsetWidth; sp.jokerB.classList.add('bg-puls'); }
  }
  function bingoKnopf() {
    if (!sp) return;
    var ks = K.bingoKarten(L.R), an = ks.length > 0 && !L.R.ende;
    sp.bingoB.classList.toggle('bg-an', an);
    sp.kEl.forEach(function (e, k) { e.classList.toggle('bg-istbereit', an && ks.indexOf(k) >= 0); });
    if (an && S.einst.auto && bingoAutoAb < 0) bingoAutoAb = L.R.z + 0.6;
  }
  /* Leuchten auf gezogenen Zahlen, „Noch 1!“ und die fehlenden Felder */
  function hinweiseAuffrischen() {
    if (!sp) return;
    var R = L.R, mu = K.MUSTER[R.cfg.muster], leucht = S.einst.leuchten;
    R.karten.forEach(function (Kt, k) {
      var el = sp.kEl[k]; if (!el) return;
      var felder = el.querySelectorAll('.bg-f');
      var letzte = {}; if (leucht && !Kt.platz) K.letzteFelder(Kt.m, mu).forEach(function (i) { letzte[i] = 1; });
      for (var i = 0; i < 25; i++) {
        var f = felder[i], z = Kt.z[i];
        f.classList.toggle('bg-ruf', leucht && i !== 12 && !Kt.m[i] && !!R.gez[z] && !Kt.platz);
        f.classList.toggle('bg-letzt', !!letzte[i] && !Kt.m[i]);
      }
      var rest = Kt.platz ? 0 : K.rest(Kt.m, mu);
      var badge = el.querySelector('.bg-fast');
      if (rest === 1 && !Kt.platz) {
        if (!badge) { el.appendChild(h('div', { class: 'bg-fast' }, '🔥 ¡Solo falta 1!')); if (!fastVorher[k]) ton.spiel('fast'); }
      } else if (badge) badge.remove();
      fastVorher[k] = rest === 1;
    });
  }

  var vorMisch = -1;
  function rundeTick(dt) {
    var R = L.R, ev = [];
    /* Spannung: kurz vor jeder Kugel wirbelt die Trommel schneller */
    if (!R.ende && R.folge.length < 75 && R.z >= R.naechste - 0.75 && vorMisch !== R.folge.length) {
      vorMisch = R.folge.length;
      if (trommel) trommel.mische(1.1);
      ton.spiel('mischen');
    }
    K.tick(R, dt, ev);
    if (S.einst.auto && !R.ende) {
      if (autoAb >= 0 && R.z >= autoAb) { autoAb = -1; K.offen(R).forEach(function (p) { K.markiere(R, p[0], p[1], ev); }); }
      if (bingoAutoAb >= 0 && R.z >= bingoAutoAb) { bingoAutoAb = -1; if (K.bingoKarten(R).length) K.bingoRufen(R, ev); }
      if (R.jokerZahl > 0 && autoAb < 0 && !kraftLaeuft && !K.offen(R).length) kraftStart();
    }
    if (ev.length) verarbeite(ev);
  }

  function zeigeKugel(z, gold, zweite) {
    if (!sp) return;
    var alt = sp.jetzt.querySelector('.bg-k');
    if (alt) {
      var kl = kugelEl(+alt.querySelector('b').textContent, alt.classList.contains('bg-kg'), true); kl.classList.add('bg-rutsch');
      sp.verlauf.insertBefore(kl, sp.verlauf.firstChild);
      while (sp.verlauf.children.length > 5) sp.verlauf.lastChild.remove();
    }
    sp.jetzt.innerHTML = '';
    var k = kugelEl(z, gold); k.classList.add('bg-neu');
    /* die Kugel kommt oben aus der Trommel geflogen */
    if (trommel && trommel.w) {
      var a = trommel.ausgang(), tr = sp.trommelCv.getBoundingClientRect(), jr = sp.jetzt.getBoundingClientRect();
      k.style.setProperty('--vx', Math.round(tr.left + a.x - (jr.left + jr.width / 2)) + 'px');
      k.style.setProperty('--vy', Math.round(tr.top + a.y - (jr.top + jr.height / 2)) + 'px');
    }
    sp.jetzt.appendChild(k);
    sp.jetzt.classList.remove('bg-strahl'); void sp.jetzt.offsetWidth; sp.jetzt.classList.add('bg-strahl');
    sp.nr.textContent = 'Bola ' + L.R.folge.length + ' de 75';
  }

  function verarbeite(ev) {
    var R = L.R, ansage = [], gold = false, brauchtHinweis = false, jokerNeu = false, stNr = 0;
    ev.forEach(function (e) {
      switch (e.t) {
        case 'kugel':
          serieVerpasst(e.z);
          zeigeKugel(e.z, e.gold, e.zweite);
          ansage.push(K.kugelName(e.z));
          if (e.gold) gold = true;
          if (trommel) trommel.mische(0.35);
          brauchtHinweis = true;
          if (S.einst.auto && autoAb < 0) autoAb = R.z + 0.55;
          if (e.nr % 10 === 0) speichern();
          break;
        case 'glueck': ticker('🌟 Bola dorada: ¡una casilla gratis!', true); break;
        case 'stempel': {
          var f = feldEl(e.k, e.i);
          if (f && !f.classList.contains('bg-drauf') && !f.classList.contains('bg-kommt')) {
            /* mehrere auf einmal (Auto, Joker): nacheinander, höchstens 8 sichtbare Stempel */
            var zeigen = stNr < 8 && !document.hidden && S.einst.stempler !== false;
            var wann = zeigen ? stempler(f, stNr * 130) : 0; stNr++;
            f.classList.add('bg-kommt'); f.classList.remove('bg-ruf');
            serieZaehlen(e);
            (function (f, e, zeigen, stufe) {
              setTimeout(function () {
                f.classList.remove('bg-kommt');
                if (!f.isConnected || f.classList.contains('bg-drauf')) return;
                f.classList.add('bg-drauf'); f.appendChild(stempelEl(zeigen ? 'druck' : true));
                if (!e.frei && sp && sp.kEl[e.k]) { var kk = sp.kEl[e.k]; kk.classList.remove('bg-tupf'); void kk.offsetWidth; kk.classList.add('bg-tupf'); }
                var fr = relRect(f), sd = stempelDef(); jubel.funken(fr.x, fr.y, e.frei ? 12 : 8, e.frei ? '#ffe08a' : (sd.c[1] === 'regenbogen' ? '#ff5a7a' : sd.c[1])); wecke();
                /* kleiner Farbring, der vom Feld wegspringt */
                var ring = h('i', { class: 'bg-tring' }); f.appendChild(ring); setTimeout(function () { ring.remove(); }, 520);
                ton.spiel('stempel', stufe);
              }, wann);
            })(f, e, zeigen, serie);
          }
          brauchtHinweis = true; jokerNeu = true;
          break;
        }
        case 'muenze':
          ton.spiel('muenze'); flieg('🪙', e.k >= 0 ? feldEl(e.k, e.i) : (sp && sp.jokerB), sp && sp.el.querySelector('.bg-pille'));
          if (e.regen) { for (var mq = 1; mq < 6; mq++) setTimeout(function () { if (sp) { ton.spiel('muenze'); flieg('🪙', sp.jokerB, sp.el.querySelector('.bg-pille')); } }, mq * 110); ticker('🪙 Lluvia de monedas: ¡un montón de monedas para ti!', true); }
          pillenAuffrischen(laufendeMuenzen()); break;
        case 'zutat': {
          ton.spiel('zutat');
          flieg(zutatSym(e.id), e.k >= 0 ? feldEl(e.k, e.i) : (sp && sp.jokerB), sp && sp.korb);
          if (sp) { sp.korbZ.textContent = String((R.stat.zutaten || []).length); sp.korb.classList.remove('bg-plopp'); void sp.korb.offsetWidth; sp.korb.classList.add('bg-plopp'); }
          ticker(zutatSym(e.id) + ' ' + zutatName(e.id) + ' – ¡para tu recetario!', true);
          break;
        }
        case 'x2': ton.spiel('gold'); if (sp) sp.el.classList.add('bg-x2an'); ticker('💰 Premio doble: ¡tus bingos valen el doble!', true); break;
        case 'blitz': ton.spiel('blitz'); flieg('⚡', feldEl(e.k, e.i), sp && sp.jokerB); ticker('⚡ Casilla rayo: ¡el comodín se carga más rápido!'); break;
        case 'geschenk': ton.spiel('geschenk'); flieg('🎁', feldEl(e.k, e.i), sp && sp.el.querySelector('.bg-titel')); ticker('🎁 Regalo encontrado: ¡sorpresa al final!', true); break;
        case 'schluessel': ton.spiel('schluessel'); flieg('🗝️', e.k >= 0 ? feldEl(e.k, e.i) : (sp && sp.jokerB), sp && sp.el.querySelector('.bg-titel')); ticker(e.n >= 3 ? '🗝️ Tres llaves: ¡el cofre del tesoro te espera!' : '🗝️ Llave ' + e.n + ' de 3', e.n >= 3); break;
        case 'jokerBereit': ton.spiel('jokerBereit'); ticker('🍀 Comodín listo: ¡tócalo!', true); jokerNeu = true; break;
        case 'joker': {
          ton.spiel('joker'); if (sp) { var j = relRect(sp.jokerB); jubel.funken(j.x, j.y, 26, '#a6ff8a'); } jokerNeu = true;
          var kd = K.KRAEFTE[e.art]; if (kd && e.art !== 'muenzen' && e.art !== 'zutat' && e.art !== 'doppelt') ticker(kd.sym + ' ' + kd.n + '!', true);
          break;
        }
        case 'bingoBereit': ton.spiel('bereit'); if (!S.einst.auto) ticker('🎉 Figura completa: ¡pulsa BINGO!', true); break;
        case 'bingo': {
          var el = sp && sp.kEl[e.k];
          if (el) { welle(e.k); bandSetzen(el, e.platz, true); var r = relRect(el); jubel.konfetti(r.x, r.y, 70, 1); jubel.funken(r.x, r.y, 30, '#ffe08a'); bingoKnall(e.k); }
          ton.spiel('bingo'); ton.ansage('¡Bingo!');
          grosseAnsage('¡BINGO!', e.platz === 1 ? '🥇 ¡1.er puesto!' : platzText(e.platz));
          /* mehrere Bingos in einer Runde: eigenes Lob */
          var meine = R.belegt.filter(function (b) { return b.wer === 'du'; }).length;
          var mehr = meine === 2 ? '¡Bingo doble!' : meine === 3 ? '¡Bingo triple!' : meine >= 4 ? '¡Bingo cuádruple!' : '';
          if (mehr) setTimeout(function () { lobWort(mehr, root.clientWidth / 2, root.clientHeight * 0.68, meine === 2 ? 'rosa' : meine === 3 ? 'gruen' : 'lila', true); }, 650);
          (function (n) { setTimeout(function () { omaRutsche(n); }, 420); })(e.platz === 1 ? 3 : e.platz === 2 ? 2 : 1);
          malePlaetze(e.platz - 1); brauchtHinweis = true;
          break;
        }
        case 'keinBingo': ton.spiel('nein'); toast('Aún no hay Bingo: mira la figura de arriba.'); break;
        case 'gegner':
          ton.spiel('gegner');
          ticker(e.emo + ' ' + e.name + ' canta ¡BINGO!' + (e.frei > 0 ? ' Aún hay ' + e.frei + ' por ganar.' : ''), e.frei <= 1);
          malePlaetze(e.platz - 1);
          break;
        case 'ende': setTimeout(rundeEnde, R.belegt.length && R.belegt[R.belegt.length - 1].wer === 'du' ? 1700 : 1100); break;
      }
    });
    if (ansage.length) {
      /* Lauftext: bei Kugeln ohne Neuigkeit ein kurzer Tipp bzw. was gerade los ist */
      if (!ev.some(function (e) { return e.t !== 'kugel' && e.t !== 'stempel'; })) tippTicker();
      ton.spiel(gold ? 'gold' : 'kugel');
      if (ton.sprichtMoeglich() && S.einst.ansage) ton.ansage(ansage.join(' – '));
      if (gold) ticker('🌟 ¡Bola dorada!', true);
      wecke();
    }
    if (jokerNeu) jokerZeigen();
    if (brauchtHinweis) { hinweiseAuffrischen(); bingoKnopf(); }
    /* nach dem Stempeln den Tipp im Lauftext nachführen */
    if (!ansage.length && sp && sp.tick.textContent.indexOf('👆') === 0) tippTicker();
  }
  function tippTicker() {
    var R = L.R, off = K.offen(R).length, frei = R.cfg.plaetze - R.belegt.length;
    if (K.bingoKarten(R).length) ticker('🎉 Figura completa: ¡pulsa BINGO!', true);
    else if (off && !S.einst.auto) ticker('👆 ' + (off === 1 ? 'Un número brilla' : off + ' números brillan') + ' – ¡toca para marcar!');
    else if (R.folge.length < 3) ticker('🍀 ¡Mucha suerte!');
    else ticker('🏆 Aún hay ' + frei + (frei === 1 ? ' Bingo' : ' Bingos') + ' por ganar');
  }
  function feldEl(k, i) { if (!sp || !sp.kEl[k]) return null; return sp.kEl[k].querySelectorAll('.bg-f')[i] || null; }
  function laufendeMuenzen() { if (!L) return 0; return Math.round(L.R.stat.muenzFelder * 12 * K.faktor(L.meta.art === 'level' ? L.meta.n : S.level) * (1 + 0.1 * (S.aus.muenz || 0))); }

  function feldTipp(k, i, f) {
    if (!L || L.R.ende || pauseAn || i === 12) return;
    var R = L.R, Kt = R.karten[k]; if (!Kt || Kt.m[i]) return;
    if (!R.gez[Kt.z[i]]) {
      ton.spiel('nein'); f.classList.remove('bg-wackel'); void f.offsetWidth; f.classList.add('bg-wackel');
      if (!falschGesagt) { falschGesagt = true; toast('El ' + Kt.z[i] + ' aún no ha salido: solo valen los números que ya salieron.'); }
      return;
    }
    var ev = []; K.markiere(R, k, i, ev); verarbeite(ev);
  }
  function bingoTipp() {
    if (!L || L.R.ende || pauseAn) return;
    var ev = []; K.bingoRufen(L.R, ev); verarbeite(ev);
  }
  function jokerTipp() {
    if (!L || L.R.ende || pauseAn || kraftLaeuft) return;
    var R = L.R;
    if (!R.jokerZahl) { ton.spiel('nein'); toast('🍀 El comodín se carga con cada marca: aún ' + (R.cfg.jokerMax - R.joker) + ' por marcar.'); return; }
    kraftStart();
  }
  /* Joker = Überraschung: eine kleine Glücks-Walze dreht, bleibt auf einer Kraft stehen – dann wirkt sie */
  var kraftLaeuft = false;
  function kraftStart() {
    if (!L || kraftLaeuft) return;
    var R = L.R; if (R.ende || R.jokerZahl < 1) return;
    kraftLaeuft = true;
    var art = K.jokerWahl(R), Ljetzt = L;
    kraftWalze(art, function () {
      kraftLaeuft = false;
      if (L !== Ljetzt || !L || L.R.ende) return;
      var ev = []; K.jokerNutzen(L.R, ev, art); verarbeite(ev);
    });
  }
  function kraftWalze(art, wirkt) {
    var kd = K.KRAEFTE[art], band = h('div', { class: 'bg-wband' }), N = 12;
    var reihe = K.KRAFT_REIHE.filter(function (x) { return x !== art; });
    for (var i = 0; i < N; i++) band.appendChild(h('span', null, emo(K.KRAEFTE[reihe[(i * 3 + art.length) % reihe.length]].sym)));
    band.appendChild(h('span', { class: 'bg-wziel' }, emo(kd.sym)));
    var text = h('div', { class: 'bg-wtext' }, h('b', null, kd.n), h('small', null, kd.e));
    var el = h('div', { class: 'bg-walze' + (art === 'sofort' || art === 'doppelt' ? ' bg-wselten' : '') }, h('div', { class: 'bg-wfenster' }, band), text);
    var alt = root.querySelector('.bg-walze'); if (alt) alt.remove();
    root.appendChild(el);
    ton.spiel('walze');
    requestAnimationFrame(function () { requestAnimationFrame(function () { band.style.transform = 'translateY(calc(var(--wh) * -' + N + '))'; }); });
    setTimeout(function () {
      el.classList.add('bg-wstopp');
      if (sp && el.isConnected) { var r = relRect(el.querySelector('.bg-wfenster')); jubel.funken(r.x, r.y, art === 'sofort' ? 40 : 22, '#ffe08a'); wecke(); }
      wirkt();
    }, 1000);
    setTimeout(function () { el.classList.add('bg-ausblenden'); setTimeout(function () { el.remove(); }, 300); }, 2700);
  }

  /* ───── Pause ───── */
  function pauseZeigen() {
    if (!L || L.R.ende) return;
    pauseAn = true; ton.still(); speichern();
    var b = blatt('⏸ Pausa', [
      h('button', { type: 'button', class: 'bg-gold', onclick: function () { ton.spiel('klick'); b.zu(); } }, '▶ Seguir jugando'),
      einstellungen(),
      h('div', { class: 'bg-endknoepfe' },
        h('button', { type: 'button', class: 'bg-knopf', onclick: function () { ton.spiel('klick'); b.zu(true); zumStart() || zeigeReise(); } }, emo('🏠'), 'Pantalla de inicio'),
        h('button', { type: 'button', class: 'bg-knopf', onclick: function () { ton.spiel('klick'); b.zu(true); aufgeben(); } }, emo('🏳️'), 'Terminar ronda')),
      h('p', { class: 'bg-zaehler', style: { textAlign: 'center', margin: 0 } }, 'No te preocupes: al ir a la pantalla de inicio, la ronda queda guardada.')
    ], { beimZu: function () { pauseAn = false; if (L && !L.R.ende) { L.R.naechste = Math.max(L.R.naechste, L.R.z + 1); wecke(); } } });
  }
  function aufgeben() {
    if (!L || L.R.ende) return;
    var ev = []; L.R.ende = true; L.R.grund = 'aufgegeben';
    pauseAn = false; rundeEnde();
  }

  /* ───── Einstellungen (in Pause und unter „Mehr“) ───── */
  /* Der eigene Name: steht dann bei der Begrüßung und auf dem Platz statt „Du“ */
  function nameZeile() {
    var feld = h('input', { type: 'text', class: 'bg-eingabe', maxlength: '14', placeholder: 'p. ej., Carmen', value: S.name || '', autocomplete: 'off', enterkeyhint: 'done', 'aria-label': 'Tu nombre' });
    var ok = h('button', { type: 'button', class: 'bg-knopf bg-kauf', onclick: merken }, emo('✔'), 'Guardar');
    function merken() {
      S.name = feld.value.replace(/\s+/g, ' ').trim().slice(0, 14); speichern(); ton.spiel('kauf'); feld.blur();
      toast(S.name ? '¡Hola, ' + S.name + '! Qué alegría tenerte aquí.' : 'Nombre borrado: volverás a ser “Tú”.');
    }
    feld.addEventListener('keydown', function (e) { if (e.key === 'Enter') merken(); });
    return h('div', { class: 'bg-karte-b' }, h('h3', null, '¿Cómo te llamas?'),
      h('div', { class: 'bg-namereihe' }, feld, ok),
      h('p', { style: { marginTop: '6px', fontSize: '13.5px' } }, 'Así el juego te saludará por tu nombre.'));
  }
  function meinName(kurz) { var n = S.name || ''; if (!n) return 'Tú'; return kurz && n.length > 9 ? n.split(' ')[0].slice(0, 9) : n; }
  function einstellungen() {
    var E = S.einst;
    var tempo = h('div', { class: 'bg-wahl' });
    [[1.3, '🐢', 'Pausado'], [1, '🎱', 'Normal'], [0.8, '🐇', 'Rápido']].forEach(function (x) {
      tempo.appendChild(h('button', { type: 'button', class: E.tempo === x[0] ? 'an' : '', onclick: function () {
        ton.spiel('klick'); var alt = E.tempo; E.tempo = x[0];
        if (L && !L.R.ende) L.R.cfg.takt = Math.round(L.R.cfg.takt / alt * x[0] * 100) / 100;
        [].forEach.call(tempo.children, function (c) { c.classList.remove('an'); }); this.classList.add('an'); speichern();
      } }, typeof x[1] === 'string' ? emo(x[1]) : x[1], x[2]));
    });
    return h('div', { class: 'bg-schritte' },
      zeile('🔊', 'Sonidos', 'Sonidos al marcar y al ganar', schalter(E.ton, function (v) { E.ton = v; ton.an = v; if (!v) ton.still(); speichern(); })),
      ton.sprichtMoeglich() ? zeile('🗣️', 'Voz', 'Una voz canta cada bola (“B 12”)', schalter(E.ansage, function (v) { E.ansage = v; ton.sprechen = v; if (!v) ton.still(); else ton.stimmeLaden(); speichern(); })) : null,
      zeile('🔍', 'Números grandes', 'Los números del cartón se ven extra grandes y gruesos', schalter(E.gross !== false, function (v) { E.gross = v; root.classList.toggle('bg-grosszahl', v); speichern(); })),
      zeile('🖋️', 'Ver el sello', 'Se ve cómo un sello marca la casilla', schalter(E.stempler !== false, function (v) { E.stempler = v; speichern(); })),
      zeile('🎉', 'Abuelitas al tobogán', 'Con tu bingo, unas abuelitas alegres bajan por el tobogán', schalter(E.omas !== false, function (v) { E.omas = v; speichern(); })),
      zeile('✨', 'Brillo', 'Los números cantados brillan en dorado en tu cartón', schalter(E.leuchten, function (v) { E.leuchten = v; speichern(); hinweiseAuffrischen(); })),
      zeile('🤖', 'Marcado automático', 'El juego marca y canta BINGO por ti', schalter(E.auto, function (v) { E.auto = v; if (sp) sp.autoB.classList.toggle('bg-aktiv', v); if (v && L) autoAb = L.R.z + 0.3; speichern(); })),
      h('div', { class: 'bg-karte-b' }, h('h3', null, 'Velocidad de las bolas'), tempo),
      vonVorn ? vonVorn.fuelle(h('div', { class: 'bg-schritte' }), function (sym, titel, unter) {
        return h('button', { type: 'button', class: 'bg-zeile', style: { width: '100%', textAlign: 'left', cursor: 'pointer' } }, emo(sym), h('div', { class: 'bg-zt' }, h('b', null, titel), h('small', null, unter))); }) : null);
  }

  /* ═════════════ Ende der Runde ═════════════ */
  var endeEl = null, weiterUhr = 0;
  function schliesseEnde() { clearInterval(weiterUhr); if (endeEl) { endeEl.remove(); endeEl = null; } }
  function rundeEnde() {
    if (!L || endeEl) return;
    /* gute Gelegenheit, nach einer neuen Fassung zu schauen (eingespielt wird nur per Knopf) */
    if (opts.onNext) setTimeout(function () { try { opts.onNext(); } catch (e) {} }, 1500);
    var R = L.R, m = L.meta, cfg = R.cfg;
    var fkR = K.faktor(m.art === 'level' ? m.n : S.level);
    var a = K.abrechnung(R, fkR, S.aus);
    var gewonnen = a.plaetze.length > 0;
    var rangVor = K.rang(S.bingos).n;
    /* gutschreiben */
    S.muenzen += a.gesamt; S.runden++; S.bingos += a.plaetze.length; S.stempelGes += R.stat.stempel;
    if (a.plaetze[0] === 1) S.erste++;
    tagSichern();
    aufgabeZaehlen('bingos', a.plaetze.length); aufgabeZaehlen('stempel', R.stat.stempel); aufgabeZaehlen('runden', 1);
    aufgabeZaehlen('geschenke', R.stat.geschenke); aufgabeZaehlen('erster', a.plaetze[0] === 1 ? 1 : 0);
    aufgabeZaehlen('joker', R.stat.joker); aufgabeZaehlen('muenzfelder', R.stat.muenzFelder);
    /* Zutaten in die Vorratskammer, Bingos zählen fürs Glücksrad */
    var zGes = {}; a.zutaten.forEach(function (z) { S.vorrat[z] = (S.vorrat[z] || 0) + 1; zGes[z] = (zGes[z] || 0) + 1; });
    aufgabeZaehlen('zutaten', a.zutaten.length);
    var neuDreh = 0; S.rad.bz = (S.rad.bz || 0) + a.plaetze.length;
    while (S.rad.bz >= K.RAD_BINGOS) { S.rad.bz -= K.RAD_BINGOS; S.rad.extra = (S.rad.extra || 0) + 1; neuDreh++; }
    /* Geschenke → Andenken */
    var albumNr = m.art === 'level' ? cfg.saal : S.endlos.saal, funde = [], extra = 0;
    var anzahl = R.stat.geschenke + (a.truhe && Math.random() < 0.6 ? 1 : 0);
    for (var g = 0; g < anzahl; g++) { var d = ziehDing(albumNr); funde.push(d); extra += d.muenzen || 0; }
    S.muenzen += extra;
    var neuerSaal = false, galaSieg = false;
    if (m.art === 'level') {
      if (gewonnen) {
        S.sterne[m.n] = Math.max(S.sterne[m.n] || 0, a.sterne);
        if (m.n === S.level) { S.level++; neuerSaal = (m.n % K.LEVEL_JE_SAAL === 0); }
        if (cfg.typ === 'gala') { galaSieg = true; S.pokale[cfg.saal] = true; S.gala++; }
      }
    } else S.endlos.runden++;
    var rangNach = K.rang(S.bingos).n;
    L = null; S.lauf = null; speichern();
    ton.still();
    /* zeigen */
    var titel = galaSieg ? '¡Victoria de gala!' : gewonnen ? '¡BINGO!' : R.grund === 'aufgegeben' ? 'Ronda terminada' : '¡Por poco!';
    var unter = gewonnen ? (a.plaetze[0] === 1 ? '🥇 ¡Cantaste antes que nadie: 1.er puesto!' : platzText(a.plaetze[0]) + ' – ¡bien hecho!')
      : R.grund === 'aufgegeben' ? 'No pasa nada. ¿Otra ronda?' : 'Esta vez los demás fueron más rápidos. ¿Otra vez?';
    if (gewonnen && a.plaetze[0] === 1) unter = S.name ? '🥇 1.er puesto: ¡muy bien, ' + S.name + '!' : '🥇 1.er puesto: ¡cantaste antes que nadie!';
    if (a.plaetze.length > 1) unter += ' (' + a.plaetze.length + ' Bingos)';
    var stern = h('div', { class: 'bg-sterne' }, h('i', null, St.ikon('stern')), h('i', null, St.ikon('stern')), h('i', null, St.ikon('stern')));
    var rech = h('div', { class: 'bg-rechnung' });
    function rz(sym, t, w) { if (w) rech.appendChild(h('div', null, h('span', null, emo(sym), t), h('b', null, '+' + zahl(w)))); }
    rz('🎉', 'Bingo' + (a.plaetze.length > 1 ? 's' : '') + (a.x2 ? ' · 💰 ×2' : ''), a.bingoM); rz('🪙', 'Casillas de monedas', a.feldM); rz('🪙', 'Lluvia de monedas', a.regenM); rz('🎱', 'Por participar', a.teil); rz('🗝️', 'Cofre del tesoro', a.truheM); rz('🎁', 'Recuerdos repetidos', extra);
    rech.appendChild(h('div', { class: 'bg-summe' }, h('span', null, 'Total'), h('b', null, emo('🪙'), '+' + zahl(a.gesamt + extra))));
    var fundEl = funde.length ? h('div', { class: 'bg-funde' }, funde.map(function (d) { return h('span', { class: 'bg-chip' + (d.neu ? ' bg-krone' : '') }, emo(d.ding[0]), d.ding[1] + (d.neu ? ' – ¡nuevo!' : ' (repetido)')); })) : null;
    var zutEl = a.zutaten.length ? h('div', { class: 'bg-funde' }, Object.keys(zGes).map(function (z) { return h('span', { class: 'bg-chip', title: zutatName(z) }, h('i', { class: 'bg-zsym' }, zutatSym(z)), zutatName(z) + (zGes[z] > 1 ? ' ×' + zGes[z] : '')); })) : null;
    var kochbar = kochbareIn(freieSaele());
    var kochEl = kochbar.length ? h('div', { class: 'bg-duell bg-kochhin' }, h('span', { class: 'bg-zsym bg-zgross' }, kochbar[0].sym),
      h('div', null, h('b', null, '¡Puedes cocinar!'), h('p', null, kochbar.length === 1 ? kochbar[0].n + ' – tienes todos los ingredientes.' : kochbar[0].n + ' y más: tienes todos los ingredientes.')),
      h('button', { type: 'button', class: 'bg-knopf bg-kauf', onclick: function () { ton.spiel('klick'); kochbuch(kochbar[0].saal, function () { var k2 = endeEl && endeEl.querySelector('.bg-kochhin'); if (k2 && !kochbareIn(freieSaele()).length) k2.remove(); }); } }, emo('🍳'), 'Cocinar')) : null;
    var radEl = neuDreh ? h('div', { class: 'bg-duell' }, emo('🎡'),
      h('div', null, h('b', null, '¡Giro extra en la ruleta de premios!'), h('p', null, '¡Por ' + K.RAD_BINGOS + ' bingos! ¡Buena suerte!')),
      h('button', { type: 'button', class: 'bg-knopf bg-kauf', onclick: function () { ton.spiel('klick'); gluecksrad(); } }, emo('🎡'), 'Girar')) : null;
    var knoepfe = h('div', { class: 'bg-endknoepfe' });
    if (m.art === 'level') {
      if (gewonnen) {
        knoepfe.appendChild(h('button', { type: 'button', class: 'bg-gold', onclick: function () { ton.spiel('auf'); schliesseEnde(); zeigeIntro(m.n + 1 <= S.level ? m.n + 1 : S.level); } }, emo('▶'), 'Siguiente: nivel ' + (m.n + 1)));
        knoepfe.appendChild(h('button', { type: 'button', class: 'bg-knopf', onclick: function () { ton.spiel('klick'); schliesseEnde(); zeigeIntro(m.n); } }, emo('↻'), 'Otra vez'));
      } else {
        knoepfe.appendChild(h('button', { type: 'button', class: 'bg-gold', onclick: function () { ton.spiel('auf'); schliesseEnde(); rundeStarten(K.level(m.n, S.aus), { art: 'level', n: m.n }); } }, emo('↻'), 'Repetir ya'));
        knoepfe.appendChild(h('button', { type: 'button', class: 'bg-knopf', onclick: function () { ton.spiel('klick'); schliesseEnde(); zeigeReise(); } }, emo('🗺️'), 'Viaje'));
      }
    } else {
      var naechste = endlosCfg(S.endlos.runden + 1), nmu = K.MUSTER[naechste.muster];
      var wb = h('button', { type: 'button', class: 'bg-gold', onclick: function () { ton.spiel('auf'); schliesseEnde(); endlosRunde(); } }, emo('▶'), 'Siguiente ronda', h('small', { class: 'bg-cd' }, ''));
      knoepfe.appendChild(h('div', { class: 'bg-zaehler', style: { flexBasis: '100%' } }, 'A continuación: ' + K.TYPEN[naechste.typ].sym + ' ' + nmu.n + ' · ' + K.TYPEN[naechste.typ].n));
      knoepfe.appendChild(wb);
      var haltB = h('button', { type: 'button', class: 'bg-knopf', onclick: function () { ton.spiel('klick'); clearInterval(weiterUhr); var cd = wb.querySelector('.bg-cd'); if (cd) cd.textContent = ''; haltB.remove(); } }, emo('✋'), 'Espera');
      knoepfe.appendChild(haltB);
      var rest = 9;
      /* gibt es etwas zu kochen oder zu drehen, wartet das Spiel lieber (kein Zeitdruck) */
      if (kochbar.length || neuDreh) haltB.remove();
      else weiterUhr = setInterval(function () {
        if (!endeEl || !endeEl.isConnected || document.hidden || startBild || blattOffen || kochtGerade) return;
        rest--; var cd = wb.querySelector('.bg-cd'); if (cd) cd.textContent = 'empieza en ' + rest + ' s';
        if (rest <= 0) { clearInterval(weiterUhr); schliesseEnde(); endlosRunde(); }
      }, 1000);
    }
    knoepfe.appendChild(h('button', { type: 'button', class: 'bg-knopf', onclick: function () { ton.spiel('klick'); schliesseEnde(); zurStartseite(); } }, emo('🏠'), 'Inicio'));
    var karte = h('div', { class: 'bg-endkarte' },
      gewonnen ? h('div', { class: 'bg-endstrahl' }) : null,
      h('h2', { class: gewonnen ? '' : 'bg-knapp' }, titel),
      gewonnen ? stern : null,
      h('div', { class: 'bg-unter' }, unter),
      rech, fundEl, zutEl, kochEl, radEl,
      neuerSaal ? h('div', { class: 'bg-duell' }, emo(saalDef(cfg.saal + 1).sym), h('div', null, h('b', null, '¡Nuevo salón abierto!'), h('p', null, saalDef(cfg.saal + 1).n + ' te espera.'))) : null,
      rangNach !== rangVor ? h('div', { class: 'bg-duell' }, emo('🎖️'), h('div', null, h('b', null, 'Nuevo rango: ' + rangNach), h('p', null, '¡Ya llevas ' + S.bingos + ' Bingos cantados!'))) : null,
      knoepfe);
    endeEl = h('div', { class: 'bg-ende' }, karte);
    root.appendChild(endeEl);
    pillenAuffrischen(0);
    if (gewonnen) {
      ton.spiel('sieg'); jubel.regen(galaSieg ? 160 : 90); wecke();
      for (var q = 0; q < a.sterne; q++) (function (q2) { setTimeout(function () { var i = stern.children[q2]; if (i) { i.classList.add('an'); ton.spiel('stern'); } }, 350 + q2 * 260); })(q);
    } else ton.spiel('knapp');
    if (a.truhe) setTimeout(function () { ton.spiel('truhe'); }, 900);
  }

  /* Andenken ziehen: meistens etwas Neues, sonst Münzen */
  function ziehDing(nr) {
    var s = saalDef(nr), hat = S.album[nr] || (S.album[nr] = []);
    var fehlt = []; for (var i = 0; i < s.dinge.length; i++) if (hat.indexOf(i) < 0) fehlt.push(i);
    if (fehlt.length && (Math.random() < 0.72 || hat.length < 3)) {
      var w = fehlt[Math.floor(Math.random() * fehlt.length)];
      hat.push(w);
      if (hat.length === s.dinge.length && !S.albumFertig[nr]) {
        S.albumFertig[nr] = true;
        var bel = Math.round(1500 * fk());
        S.muenzen += bel;
        setTimeout(function () { grosseAnsage('¡Álbum completo!', '📖 ' + s.n + ' · +' + zahl(bel) + ' 🪙'); ton.spiel('sieg'); jubel.regen(120); wecke(); }, 1600);
      }
      return { ding: s.dinge[w], neu: true };
    }
    return { ding: s.dinge[Math.floor(Math.random() * s.dinge.length)], neu: false, muenzen: Math.round(40 * fk()) };
  }

  /* ═════════════ Tagesgeschenk & Aufgaben ═════════════ */
  function tagSichern() {
    var d = heute();
    if (!S.tag || S.tag.d !== d) S.tag = { d: d, a: K.tagAufgaben(d), bonus: false, geschenk: false };
  }
  function aufgabeZaehlen(id, n) { if (!n) return; S.tag.a.forEach(function (a) { if (a.id === id && !a.ab) a.ist = Math.min(a.ziel, a.ist + n); }); }
  function aufgaben(danach) {
    tagSichern();
    var inhalt = [];
    var serieTag = S.letzterTag === gestern() ? (S.serie % 7) + 1 : 1;
    var gw = Math.round(K.GESCHENK_TAG[serieTag - 1] * fk());
    inhalt.push(zeile('🎁', 'Regalo diario', S.tag.geschenk ? 'Mañana habrá otro: día ' + Math.min(7, S.serie) + ' de 7' : 'Día ' + serieTag + ' de 7: cada día un poco más',
      S.tag.geschenk ? h('span', { class: 'bg-chip bg-sanft' }, '✔ Recogido') : h('button', { type: 'button', class: 'bg-knopf bg-kauf', onclick: function () {
        S.serie = serieTag; S.letzterTag = heute(); S.tag.geschenk = true; S.muenzen += gw; speichern(); ton.spiel('truhe'); jubel.regen(50); wecke();
        toast('🎁 +' + zahl(gw) + ' monedas'); aufgaben(danach);
      } }, emo('🪙'), '+' + zahl(gw))));
    inhalt.push(h('h3', { class: 'bg-t', style: { margin: '6px 0 0', color: 'var(--gold)', fontSize: '19px' } }, 'Tareas de hoy'));
    var lohn = Math.round(150 * fk());
    S.tag.a.forEach(function (a) {
      var t = K.aufgabeText(a), fertig = a.ist >= a.ziel;
      var leiste = h('div', null, h('small', null, a.ist + ' de ' + a.ziel), h('div', { class: 'bg-leiste' }, h('i', { style: { width: Math.round(a.ist / a.ziel * 100) + '%' } })));
      var r = a.ab ? h('span', { class: 'bg-chip bg-sanft' }, '✔') : h('button', { type: 'button', class: 'bg-knopf bg-kauf', disabled: !fertig, onclick: function () {
        a.ab = true; S.muenzen += lohn; speichern(); ton.spiel('kauf'); toast('✔ +' + zahl(lohn) + ' monedas'); aufgaben(danach);
      } }, emo('🪙'), fertig ? 'Recoger' : zahl(lohn));
      inhalt.push(zeile(t.sym, t.t, leiste, r));
    });
    var alleAb = S.tag.a.every(function (a) { return a.ab; }), bonus = Math.round(500 * fk());
    inhalt.push(zeile('🏆', 'Las tres hechas', 'Gran bonus + un recuerdo',
      S.tag.bonus ? h('span', { class: 'bg-chip bg-sanft' }, '✔') : h('button', { type: 'button', class: 'bg-knopf bg-kauf', disabled: !alleAb, onclick: function () {
        S.tag.bonus = true; S.muenzen += bonus; var d = ziehDing(aktSaal()); speichern(); ton.spiel('sieg'); jubel.regen(90); wecke();
        toast('🏆 +' + zahl(bonus) + ' monedas y ' + d.ding[0] + ' ' + d.ding[1] + '!'); aufgaben(danach);
      } }, emo('🪙'), zahl(bonus))));
    inhalt.push(h('p', { class: 'bg-zaehler', style: { textAlign: 'center', margin: '2px 0 0' } }, 'Cada día hay tareas nuevas.'));
    blatt('📋 Hoy', inhalt, { beimZu: danach });
  }

  /* ═════════════ Boutique ═════════════ */
  var boutiqueReiter = 'stempel', kaufWarten = null;
  function boutique(danach) {
    var reiter = h('div', { class: 'bg-reiter' });
    [['stempel', '🖋️', 'Sellos'], ['karte', '🎫', 'Cartones'], ['aus', '🍀', 'Amuletos']].forEach(function (r) {
      reiter.appendChild(h('button', { type: 'button', class: boutiqueReiter === r[0] ? 'an' : '', onclick: function () { ton.spiel('klick'); boutiqueReiter = r[0]; boutique(danach); } }, emo(r[1]), r[2]));
    });
    var inhalt = [h('div', { style: { display: 'flex', justifyContent: 'center' } }, muenzPille())];
    var s = aktSaal();
    function kaufKnopf(preis, gesperrt, fn, schl) {
      if (gesperrt) return null;
      var warte = kaufWarten === schl;
      return warte ? h('small', null, '✔ Toca otra vez para comprar') : h('small', { class: 'bg-preis' }, emo('🪙'), zahl(preis));
    }
    function kaufen(preis, schl, fn) {
      if (S.muenzen < preis) { ton.spiel('nein'); toast('🪙 Te faltan ' + zahl(preis - S.muenzen) + ' monedas.'); return; }
      if (kaufWarten !== schl) { kaufWarten = schl; ton.spiel('klick'); boutique(danach); setTimeout(function () { if (kaufWarten === schl) { kaufWarten = null; if (blattOffen) boutique(danach); } }, 3500); return; }
      kaufWarten = null; S.muenzen -= preis; fn(); speichern(); ton.spiel('kauf'); jubel.funken(root.clientWidth / 2, root.clientHeight / 2, 30, '#ffe08a'); wecke(); boutique(danach);
    }
    if (boutiqueReiter === 'stempel' || boutiqueReiter === 'karte') {
      var liste = boutiqueReiter === 'stempel' ? K.STEMPEL : K.KARTEN, besitz = S.besitz[boutiqueReiter], aktiv = S[boutiqueReiter];
      var raster = h('div', { class: 'bg-raster' });
      liste.forEach(function (x) {
        var hat = besitz.indexOf(x.id) >= 0, zu = x.ab > s, an = aktiv === x.id, schl = boutiqueReiter + x.id;
        var vor = boutiqueReiter === 'stempel' ? h('div', { class: 'bg-vor', html: W.stempelSvg(x) })
          : h('div', { class: 'bg-minikarte', style: { background: 'linear-gradient(155deg,' + x.rand[0] + ',' + x.rand[1] + ' 50%,' + x.rand[2] + ')' } },
            [0, 1, 2, 3, 4, 5, 6, 7].map(function (q) { return h('i', { style: { background: q === 5 ? 'radial-gradient(circle,' + '#ff5a7a' + ',' + '#a01030' + ')' : 'linear-gradient(' + x.feld[0] + ',' + x.feld[1] + ')' } }); }));
        var unter = an ? h('small', null, '✔ Elegido') : hat ? h('small', null, 'Elegir') : zu ? h('small', { class: 'bg-preis' }, emo('🔒'), 'desde el salón ' + (x.ab + 1)) : kaufKnopf(x.p, false, null, schl);
        raster.appendChild(h('button', { type: 'button', class: 'bg-ware' + (an ? ' an' : '') + (zu && !hat ? ' bg-gesperrt' : ''), onclick: function () {
          if (an) return;
          if (hat) { S[boutiqueReiter] = x.id; speichern(); ton.spiel('klick'); boutique(danach); return; }
          if (zu) { ton.spiel('nein'); toast('🔒 Se abre en el salón ' + (x.ab + 1) + ' (' + saalDef(x.ab).n + ').'); return; }
          kaufen(x.p, schl, function () { besitz.push(x.id); S[boutiqueReiter] = x.id; toast('✨ ' + x.n + ' ya está en tu colección.'); });
        } }, vor, h('b', null, x.n), unter));
      });
      inhalt.push(raster);
      inhalt.push(h('p', { class: 'bg-zaehler', style: { textAlign: 'center', margin: 0 } }, boutiqueReiter === 'stempel' ? 'Así se ven tus sellos en el cartón.' : 'Así se ven tus cartones de bingo.'));
    } else {
      K.AUSBAU.forEach(function (a) {
        var stufe = S.aus[a.id] || 0, grenze = K.ausbauGrenze(a, s), preis = K.ausbauPreis(a, stufe, 1), schl = 'aus' + a.id + stufe;
        var leiste = h('div', null, h('small', null, a.e(stufe) + ' · Nivel ' + stufe + '/' + a.max), h('div', { class: 'bg-leiste' }, h('i', { style: { width: Math.round(stufe / a.max * 100) + '%' } })));
        var r;
        if (stufe >= a.max) r = h('span', { class: 'bg-chip bg-sanft' }, '✔ Al máximo');
        else if (stufe >= grenze) r = h('span', { class: 'bg-chip', title: 'Más niveles en el próximo salón' }, emo('🔒'), 'Salón ' + (s + 2));
        else r = h('button', { type: 'button', class: 'bg-knopf bg-kauf', onclick: function () { kaufen(preis, schl, function () { S.aus[a.id] = stufe + 1; toast(a.sym + ' ' + a.n + ' – nivel ' + (stufe + 1) + '!'); }); } }, kaufWarten === schl ? '✔ ¿Comprar?' : [emo('🪙'), zahl(preis)]);
        inhalt.push(zeile(a.sym, a.n, leiste, r));
      });
      inhalt.push(h('p', { class: 'bg-zaehler', style: { textAlign: 'center', margin: 0 } }, 'Con cada salón nuevo puedes mejorar más.'));
    }
    var b = blatt('🖋️ Mi estilo', inhalt, { reiter: reiter, beimZu: function () { kaufWarten = null; if (danach) danach(); } });
    return b;
  }

  /* ═════════════ Glücksrad ═════════════ */
  function radFrei() { return S.rad.d !== heute(); }
  function radDrehs() { return (radFrei() ? 1 : 0) + (S.rad.extra || 0); }
  function radText(s, fkR) {
    if (s.id === 'm' || s.id === 'jackpot') return zahl(s.wert * fkR);
    return s.id === 'zutat' ? 'Ingrediente' : s.id === 'joker' ? 'Comodín' : 'Recuerdos';
  }
  function gluecksrad(danach) {
    var fkR = fk(), N = K.RAD.length, SCHRITT = Math.PI * 2 / N;
    var cv = h('canvas', { class: 'bg-radcv' }), c = cv.getContext('2d');
    var anzahl = h('b', { class: 'bg-radzahl' }), info = h('p', { class: 'bg-radinfo' });
    var los = h('button', { type: 'button', class: 'bg-gold bg-radlos' }, emo('🎡'), '¡Girar!');
    var ergebnis = h('div', { class: 'bg-radergebnis' });
    var buehne = h('div', { class: 'bg-radbuehne' }, cv, ergebnis);
    var winkel = -SCHRITT * 0.5 + (Math.random() - 0.5) * 0.4, dreht = false, zu = false, licht = 0, gr = 0;
    var b = blatt('🎡 Ruleta de premios', [h('div', { class: 'bg-radkopf' }, h('span', null, 'Giros:'), anzahl), buehne, los, info], { beimZu: function () { zu = true; if (danach) danach(); } });
    function auffrischen() {
      var n = radDrehs();
      anzahl.textContent = String(n);
      los.disabled = dreht || n < 1;
      var fehlt = K.RAD_BINGOS - (S.rad.bz || 0);
      info.textContent = (radFrei() ? '¡Hoy tienes un giro gratis! ' : n ? '' : 'Mañana hay otro giro gratis. ') +
        (fehlt === 1 ? 'Falta 1 bingo para el próximo giro extra.' : 'Faltan ' + fehlt + ' bingos para el próximo giro extra.');
    }
    function groesseSetzen() {
      var w = Math.min(340, Math.max(220, (b.inhalt.clientWidth || 300) - 24), Math.max(220, root.clientHeight * 0.46));
      if (Math.abs(w - gr) < 2) return;
      gr = w; var d = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(w * d); cv.height = Math.round(w * d); cv.style.width = w + 'px'; cv.style.height = w + 'px';
      c.setTransform(d, 0, 0, d, 0, 0);
      male();
    }
    function male() {
      var w = gr, m = w / 2, R = m - 6;
      c.clearRect(0, 0, w, w);
      /* Schatten + goldener Rand */
      c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 16; c.shadowOffsetY = 6;
      c.beginPath(); c.arc(m, m, R, 0, Math.PI * 2); c.fillStyle = '#5a3206'; c.fill(); c.restore();
      var g = c.createLinearGradient(0, 0, 0, w); g.addColorStop(0, '#fff4c0'); g.addColorStop(0.35, '#f2b84a'); g.addColorStop(0.7, '#a8680e'); g.addColorStop(1, '#ffe08a');
      c.beginPath(); c.arc(m, m, R, 0, Math.PI * 2); c.fillStyle = g; c.fill();
      var Ri = R * 0.86;
      c.save(); c.translate(m, m); c.rotate(winkel);
      for (var i = 0; i < N; i++) {
        var s = K.RAD[i], a0 = i * SCHRITT - Math.PI / 2 - SCHRITT / 2, a1 = a0 + SCHRITT;
        var rg = c.createRadialGradient(0, 0, Ri * 0.15, 0, 0, Ri);
        rg.addColorStop(0, s.f[0]); rg.addColorStop(1, s.f[1]);
        c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, Ri, a0, a1); c.closePath(); c.fillStyle = rg; c.fill();
        /* Glanz oben auf jedem Feld */
        c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, Ri, a0, a0 + SCHRITT * 0.5); c.closePath(); c.fillStyle = 'rgba(255,255,255,.08)'; c.fill();
        c.strokeStyle = '#ffe9a8'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a0) * Ri, Math.sin(a0) * Ri); c.stroke();
        /* Bild + Text, aufrecht, wenn das Feld oben steht */
        c.save(); c.rotate(i * SCHRITT);
        c.textAlign = 'center'; c.textBaseline = 'middle';
        /* Emoji brauchen eine volle Füllfarbe – sonst malt die Leinwand sie durchsichtig */
        c.fillStyle = '#000'; c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 4; c.shadowOffsetY = 2;
        c.font = Math.round(Ri * 0.2) + 'px ' + St.EMO; c.fillText(s.sym, 0, -Ri * 0.75);
        c.shadowColor = 'rgba(0,0,0,0)'; c.shadowBlur = 0; c.shadowOffsetY = 0;
        /* Text läuft entlang des Feldes (von der Mitte nach außen) – so passen auch lange Wörter */
        var t = radText(s, fkR), platz = Ri * 0.4;
        c.save(); c.rotate(-Math.PI / 2);
        c.font = '400 100px ' + St.TITEL;
        var gT = Math.min(Ri * 0.15, 100 * platz / Math.max(1, c.measureText(t).width));
        c.font = '400 ' + Math.round(gT) + 'px ' + St.TITEL;
        c.lineWidth = Math.max(3, gT * 0.22); c.lineJoin = 'round';
        c.strokeStyle = s.id === 'jackpot' ? '#fff6c8' : 'rgba(40,10,0,.8)'; c.strokeText(t, Ri * 0.39, 0);
        c.fillStyle = s.id === 'jackpot' ? '#6a3a00' : '#fff'; c.fillText(t, Ri * 0.39, 0);
        c.restore();
        c.restore();
      }
      c.restore();
      /* Lämpchen im Rand */
      for (var q = 0; q < 24; q++) {
        var aq = q / 24 * Math.PI * 2, x = m + Math.cos(aq) * R * 0.93, y = m + Math.sin(aq) * R * 0.93, an = dreht ? ((q + licht) % 3 === 0) : (q % 2 === 0);
        c.beginPath(); c.arc(x, y, R * 0.032, 0, Math.PI * 2); c.fillStyle = an ? '#fffbe0' : '#b8862a'; c.fill();
        if (an) { c.beginPath(); c.arc(x, y, R * 0.06, 0, Math.PI * 2); c.fillStyle = 'rgba(255,240,170,.35)'; c.fill(); }
      }
      /* Nabe */
      var ng = c.createRadialGradient(m - R * 0.05, m - R * 0.06, 2, m, m, R * 0.17);
      ng.addColorStop(0, '#fffbe0'); ng.addColorStop(0.5, '#f2b84a'); ng.addColorStop(1, '#7a4a06');
      c.beginPath(); c.arc(m, m, R * 0.16, 0, Math.PI * 2); c.fillStyle = ng; c.fill(); c.lineWidth = 2; c.strokeStyle = '#5a3206'; c.stroke();
      c.fillStyle = '#000'; c.font = Math.round(R * 0.16) + 'px ' + St.EMO; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('⭐', m, m + 1);
      /* Zeiger oben */
      c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 6; c.shadowOffsetY = 3;
      c.beginPath(); c.moveTo(m - R * 0.11, 2); c.lineTo(m + R * 0.11, 2); c.lineTo(m, R * 0.2); c.closePath();
      var zg = c.createLinearGradient(m - R * 0.1, 0, m + R * 0.1, 0); zg.addColorStop(0, '#ff8aa0'); zg.addColorStop(0.5, '#e8264f'); zg.addColorStop(1, '#7c0a26');
      c.fillStyle = zg; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#fff3c0'; c.stroke(); c.restore();
    }
    function drehen() {
      if (dreht || radDrehs() < 1) return;
      dreht = true; los.disabled = true; ergebnis.innerHTML = ''; ergebnis.className = 'bg-radergebnis';
      if (radFrei()) S.rad.d = heute(); else S.rad.extra--;
      var ziel = K.radWahl(), start = winkel;
      /* Feld ziel soll oben stehen: winkel ≡ −ziel·SCHRITT, dazu 5 volle Runden und ein kleiner Versatz im Feld */
      var basis = -ziel * SCHRITT + (Math.random() - 0.5) * SCHRITT * 0.6;
      var ende = basis + Math.PI * 2 * Math.ceil((start - basis) / (Math.PI * 2) + 5);
      var t0 = performance.now(), dauer = 4300, letztFeld = Math.floor((start + SCHRITT / 2) / SCHRITT);
      speichern(); auffrischen();
      (function schritt(t) {
        if (zu) return;
        var p = Math.min(1, (t - t0) / dauer), e = 1 - Math.pow(1 - p, 4);
        winkel = start + (ende - start) * e;
        licht = Math.floor(t / 90);
        var feld = Math.floor((winkel + SCHRITT / 2) / SCHRITT);
        if (feld !== letztFeld) { letztFeld = feld; ton.spiel('rad'); }
        male();
        if (p < 1) requestAnimationFrame(schritt); else fertig(ziel);
      })(t0);
    }
    function fertig(i) {
      dreht = false;
      var s = K.RAD[i], text = '', unter = '';
      if (s.id === 'm' || s.id === 'jackpot') {
        var m = Math.round(s.wert * fkR); S.muenzen += m; text = '+' + zahl(m) + ' monedas';
        if (s.id === 'jackpot') { unter = 'JACKPOT!'; grosseAnsage('¡Premio mayor!', '💎 +' + zahl(m) + ' 🪙'); }
      } else if (s.id === 'zutat') {
        var wl = zutatWunsch(aktSaal()), z = wl[Math.floor(Math.random() * wl.length)];
        S.vorrat[z] = (S.vorrat[z] || 0) + 1; text = zutatSym(z) + ' ' + zutatName(z); unter = 'para tu recetario';
      } else if (s.id === 'joker') {
        S.jokerGut = (S.jokerGut || 0) + 1; text = '🍀 Comodín'; unter = 'Tu próxima ronda empieza con un comodín listo.';
      } else {
        var d = ziehDing(aktSaal()); text = d.ding[0] + ' ' + d.ding[1]; unter = d.neu ? '¡Nuevo recuerdo para tu álbum!' : 'Ya lo tienes: a cambio, monedas.';
      }
      speichern(); pillenAuffrischen(0); auffrischen(); male();
      ergebnis.appendChild(h('b', null, text)); if (unter) ergebnis.appendChild(h('small', null, unter));
      ergebnis.className = 'bg-radergebnis bg-an';
      ton.spiel(s.id === 'jackpot' ? 'sieg' : 'truhe');
      var r = relRect(cv); jubel.konfetti(r.x, r.y - r.h * 0.2, s.id === 'jackpot' ? 140 : 70, 1); wecke();
    }
    los.addEventListener('click', function () { ton.spiel('klick'); drehen(); });
    cv.addEventListener('click', drehen);
    auffrischen();
    requestAnimationFrame(groesseSetzen);
    return b;
  }

  /* ═════════════ Andenken-Album ═════════════ */
  function album(nurNr) {
    var inhalt = [];
    var bis = aktSaal();
    for (var nr = 0; nr <= bis; nr++) {
      if (nurNr != null && nr !== nurNr) continue;
      var si = K.saalInfo(nr), s = si.s, hat = S.album[nr] || [];
      inhalt.push(h('div', { class: 'bg-karte-b' },
        h('h3', null, s.sym + ' ' + s.n + (si.zyklus ? ' · ' + (si.zyklus + 1) + '.ª vuelta' : '') + '  ' + hat.length + '/8' + (S.albumFertig[nr] ? '  🏆' : '')),
        h('div', { class: 'bg-album' }, s.dinge.map(function (d, i) {
          var da = hat.indexOf(i) >= 0;
          return h('div', { class: 'bg-ding' + (da ? '' : ' bg-fehlt') }, emo(d[0]), h('small', null, da ? d[1] : '???'));
        }))));
    }
    inhalt.push(h('p', { class: 'bg-zaehler', style: { textAlign: 'center', margin: 0 } }, '🎁 Los recuerdos están en las casillas de regalo. Álbum completo = 🏆 + muchas monedas.'));
    blatt('📖 Recuerdos', inhalt);
  }

  /* ═════════════ Mehr ═════════════ */
  function mehr(danach) {
    var r = K.rang(S.bingos);
    blatt('⚙️ Más', [
      h('div', { class: 'bg-endknoepfe' },
        h('button', { type: 'button', class: 'bg-knopf', onclick: function () { ton.spiel('klick'); hilfe(); } }, emo('❓'), 'Cómo se juega'),
        h('button', { type: 'button', class: 'bg-knopf', onclick: function () { ton.spiel('klick'); album(); } }, emo('📖'), 'Recuerdos')),
      nameZeile(),
      einstellungen(),
      h('div', { class: 'bg-karte-b' }, h('h3', null, '🎖️ Mi progreso'),
        h('div', { class: 'bg-zeilen' },
          h('div', null, emo('🎉'), h('b', null, zahl(S.bingos)), h('small', null, 'Bingos')),
          h('div', null, emo('🥇'), h('b', null, zahl(S.erste)), h('small', null, 'Primeros puestos')),
          h('div', null, emo('🎱'), h('b', null, zahl(S.runden)), h('small', null, 'Rondas'))),
        h('p', { style: { marginTop: '8px' } }, 'Rango: ' + r.n + (r.naechster ? ' – faltan ' + (r.naechster[0] - S.bingos) + ' Bingos para “' + r.naechster[1] + '”' : ' – ¡no se puede llegar más alto!') + ' · ⭐ ' + sterneGesamt() + ' estrellas · 🏆 ' + S.gala + ' victorias de gala'))
    ], { beimZu: danach });
  }

  /* ───── Sichtbarkeit, Zurück-Taste ───── */
  function sichtbar() {
    if (document.hidden) { speichern(); ton.pause(); }
    else { ton.weiter(); wecke(); }
  }
  document.addEventListener('visibilitychange', sichtbar);
  /* nach einem Handy-Ausfall neu malen: Saal-Hintergrund (nur wenn er wirklich leer ist) und Trommel */
  if (window.SpielBilder) SpielBilder.wieder(root, function () {
    if (dead) return;
    if (hgSchl && SpielBilder.leer(hgCv)) { hgSchl = ''; hgMalen(); }
    if (ort === 'spiel' && sp && trommel) trommel.male();
  });
  window.addEventListener('pagehide', speichern);

  /* 19.12.: ↺ Spielstand zurücksetzen (gemeinsamer Baustein SpielStand; steht bei den Einstellungen) */
  var vonVorn = window.SpielStand ? window.SpielStand.fuer({
    platz: container, opts: opts, key: SPEICHER, welt: function () { var f = W.FARBWELT[K.saalInfo(aktSaal()).s.id] || {}; return { a: f.a, b: f.b, c: f.c, l: ['#fff3c4', '#f0a822', '#8a5608'] }; },
    behalten: ['einst', 'stimmeAus', 'name'], bleibt: 'tu nombre y todos los ajustes',
    kurz: function () { return 'Nivel ' + S.level + ' · ⭐ ' + sterneGesamt(); },
    weg: function () { return [['🗺️', 'Tu camino hasta el nivel ' + S.level], ['⭐', 'Estrellas: ' + sterneGesamt()], ['🪙', 'Monedas: ' + zahl(S.muenzen)], ['🏆', 'Trofeos, recuerdos y recetario']]; },
    leer: function () { return S.level <= 1 && !S.runden && !S.bingos; }
  }) : null;

  /* ───── Los ───── */
  setzeSaal(L ? L.R.cfg.saal : aktSaal());
  groesse();
  /* Thorstens Ansagen gleich im Hintergrund holen, damit schon die erste Kugel mit seiner Stimme kommt */
  setTimeout(function () { if (!dead && S.einst.ansage) ton.stimmeLaden(); }, 900);
  if (startDa()) zeigeStartbild();
  else if (L) { pauseAn = false; baueSpiel(); wecke(); }
  else zeigeReise();
  if (S.runden > 0 && !S.neuDa) setTimeout(function () { if (!dead && !blattOffen) neuigkeiten(); }, 700);

  var api = {
    destroy: function () {
      if (dead) return;
      if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); }
      speichern(); dead = true; cancelAnimationFrame(raf); clearInterval(musterUhr); clearInterval(weiterUhr);
      document.removeEventListener('visibilitychange', sichtbar); window.removeEventListener('pagehide', speichern);
      if (ro) ro.disconnect(); else window.removeEventListener('resize', groesse);
      ton.zu();
      if (root.parentNode) root.parentNode.removeChild(root);
    },
    zumStart: zumStart,
    startDa: startDa,
    resume: function () { groesse(); wecke(); },
    back: function () {
      if (startBild) return false;
      if (blattOffen) { blattOffen.zu(); return true; }
      if (endeEl) { schliesseEnde(); return zumStart() || (zeigeReise(), true); }
      if (ort === 'spiel' && L && !L.R.ende) { pauseZeigen(); return true; }
      if (ort === 'intro') { if (introVonReise) { zeigeReise(); return true; } return zumStart(); }
      return zumStart();
    },
    _test: {
      S: function () { return S; }, L: function () { return L; }, ort: function () { return ort; },
      intro: function (n) { if (startBild) startBild.zu(true); zeigeIntro(n || S.level); }, reise: function () { if (startBild) startBild.zu(true); zeigeReise(); },
      endlos: function () { if (startBild) startBild.zu(true); zeigeEndlos(); }, start: zumStart, boutique: boutique, aufgaben: aufgaben, album: album, mehr: mehr, hilfe: hilfe,
      spiele: function (n) { if (startBild) startBild.zu(true); rundeStarten(K.level(n || S.level, S.aus, S.kartenWahl), { art: 'level', n: n || S.level }); },
      endlosLos: function () { if (startBild) startBild.zu(true); endlosRunde(); },
      /* schnell vorspulen: n Kugeln ziehen (ohne Warten) */
      ziehe: function (n) { if (!L) return; for (var i = 0; i < (n || 1) && !L.R.ende; i++) { L.R.naechste = L.R.z; var ev = []; K.tick(L.R, 0.001, ev); verarbeite(ev); } },
      stempleAlle: function () { if (!L) return; var ev = []; K.offen(L.R).forEach(function (p) { K.markiere(L.R, p[0], p[1], ev); }); verarbeite(ev); },
      bingo: bingoTipp, joker: function () { if (L) { L.R.jokerZahl = Math.max(1, L.R.jokerZahl); jokerTipp(); } },
      geld: function (m) { S.muenzen += m || 0; speichern(); pillenAuffrischen(0); },
      level: function (n) { S.level = n; speichern(); },
      ende: function () { if (L) { L.R.ende = true; rundeEnde(); } },
      pause: pauseZeigen, layout: layoutKarten,
      kochbuch: kochbuch, rad: gluecksrad, neu: neuigkeiten, kochen: function (key) { var r = null; for (var nr = 0; nr < K.SAELE.length; nr++) rezepteVon(nr).forEach(function (x) { if (x.key === key) r = x; }); if (r) { r.z.forEach(function (z) { S.vorrat[z] = (S.vorrat[z] || 0) + 1; }); kochen(r); } },
      zutaten: function (n) { var a = K.zutatenVon(aktSaal()); for (var i = 0; i < (n || 3); i++) { var z = a[i % a.length]; S.vorrat[z] = (S.vorrat[z] || 0) + 1; } speichern(); },
      dreh: function (n) { S.rad.extra = (S.rad.extra || 0) + (n || 1); speichern(); },
      rutsche: function (n) { omaRutsche(n || 3); }, lob: function (t, f, g) { lobWort(t || '¡Súper!', root.clientWidth / 2, root.clientHeight * 0.55, f, g); },
      knall: function (k) { bingoKnall(k || 0); }, serie: function () { return serie; }
    }
  };
  return api;
}

BG.start = function (platz, opts) { return (window.SpielStand ? window.SpielStand.huelle(start) : start)(platz, opts); };
})();
