// Spiele-Ecke – Kristallbruch: Edelsteine zerschlagen mit Kugel und goldenem Schlitten. Zehn Welten mit Endgegnern, danach endlos,
// Werkstatt, Sammel-Kugeln, Kristall des Tages, Endlos-Turm und ein Baukasten für eigene Level. Musik und Klänge selbst erzeugt.
// 3D-Bild mit three.js (eigene Datei loch-three.js). Alles bleibt auf dem Gerät (Eintrag „spiele-ecke-kristall“ im Speicher), nichts geht ins Internet.
/* 💎 Kristallbruch – Teil 1: der Kern (Regeln, Welten, Level-Bau, Level-Erzeuger, Kugel-Physik, Werkstatt). Kein Bild, kein Ton:
   läuft genauso im Selbsttest (KX.sim) wie im Spiel. Spielfeld flach gedacht: x = links/rechts, y = von vorn (0) nach hinten (L). */
(() => {
'use strict';
const KX = window.Kristall = window.Kristall || {};
const W = 11, L = 18, R = 0.25, PY = 1.45, PH = 0.42, CW = 1.0, CH = 0.6, OBEN = L - 1.5, SW = 0.92, SH = 0.5;
KX.MASS = { W, L, R, PY, PH, CW, CH, OBEN, SW, SH };
const STUFEN = KX.STUFEN = [1.3, 1.9, 2.6, 3.4, 4.3];          // Schlitten: winzig, klein, normal, groß, riesig
const TAU = Math.PI * 2;
const klemm = (v, a, b) => v < a ? a : v > b ? b : v;
KX.klemm = klemm;

/* fester Zufall: gleiche Zahl → gleiches Level, immer */
function zufall(s) { s = (s >>> 0) || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
KX.zufall = zufall;

/* große Zahlen: 1.234 → 1,2K · 3,4M · 5B · 6T · danach aa, ab … */
KX.zahl = x => {
  x = Math.floor(+x || 0); if (x < 1000) return String(x);
  const e = Math.floor(Math.log10(x) / 3), v = x / Math.pow(1000, e);
  const ein = e <= 4 ? ['', 'K', 'M', 'B', 'T'][e] : String.fromCharCode(97 + Math.floor((e - 5) / 26)) + String.fromCharCode(97 + (e - 5) % 26);
  return (v < 10 ? (Math.floor(v * 10) / 10).toFixed(1).replace('.0', '').replace('.', ',') : String(Math.floor(v))) + ein;
};
KX.uhr = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const roem = k => { let s = ''; for (const [v, z] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (k >= v) { s += z; k -= v; } return s; };

/* ───── Bonusteile: golden = gut, dunkelrot = Pech (hält nur kurz, ein gutes hebt es sofort auf) ───── */
KX.BONI = {
  breit:   { gut: 1, w: 10, name: 'Pala ancha', kurz: '¡Más ancha!', text: 'Tu pala se ensancha un nivel, hasta que pierdas una bola.' },
  langsam: { gut: 1, w: 8, dauer: 14, name: 'Bola lenta', kurz: '¡Con calma!', text: 'La bola vuela más despacio un rato.' },
  drei:    { gut: 1, w: 8, name: 'Tres bolas', kurz: '¡Triple!', text: 'Cada bola se convierte en tres.' },
  kleber:  { gut: 1, w: 6, dauer: 22, name: 'Pegamento', kurz: '¡Pegamento!', text: 'La bola se pega a la pala. Tú apuntas y tocas cuando quieras lanzarla.' },
  feuer:   { gut: 1, w: 5, dauer: 8, name: 'Bola de fuego', kurz: '¡Bola de fuego!', text: 'La bola atraviesa todas las piedras en llamas durante unos segundos.' },
  kanone:  { gut: 1, w: 5, dauer: 8, name: 'Cañón', kurz: '¡Cañón!', text: 'Tu pala dispara hacia delante sola durante unos segundos.' },
  netz:    { gut: 1, w: 5, name: 'Red de seguridad', kurz: '¡Red de seguridad!', text: 'Una red dorada atrapa una bola una vez.' },
  leben:   { gut: 1, w: 2, name: 'Bola extra', kurz: '¡+1 bola!', text: 'Ganas una bola más.' },
  ziel:    { gut: 1, w: 3, dauer: 10, name: 'Turbo de puntería', kurz: '¡Turbo de puntería!', text: 'La bola brilla en turquesa y se dirige visiblemente a las piedras más cercanas durante unos segundos. También aparece sola si pasa mucho tiempo sin golpear nada.' },
  riese:   { gut: 1, w: 5, dauer: 10, name: 'Bola gigante', kurz: '¡Bola gigante!', text: 'La bola se hace casi el doble de grande durante unos segundos: golpea más a la vez.' },
  korb:    { gut: 1, w: 4, dauer: 12, name: 'Cesta', kurz: '¡Cesta!', text: 'Los potenciadores, las joyas y los escarabajos vuelan solos hacia tu pala un rato.' },
  /* nur als Anzeige (Uhr am Rand) – kommen nicht als Bonusteil */
  zeitlupe: { gut: 1, w: 0, dauer: 6, name: 'Cámara lenta', kurz: '¡Cámara lenta!', text: '', versteckt: 1 },
  gold:    { gut: 1, w: 0, dauer: 10, name: 'Fiebre del oro', kurz: '¡Fiebre del oro!', text: '', versteckt: 1 },
  dunkel:  { gut: 0, w: 0, dauer: 12, name: 'Luces apagadas', kurz: '¡Oscuro!', text: '', versteckt: 1 },
  schmal:  { gut: 0, w: 6, dauer: 10, name: 'Pala estrecha', kurz: '¡Uy, estrecha!', text: 'Maldición: tu pala se estrecha un nivel durante un rato.' },
  flink:   { gut: 0, w: 5, dauer: 9, name: 'Bola veloz', kurz: '¡Uy, rápida!', text: 'Maldición: la bola se acelera un rato.' },
  rutsch:  { gut: 0, w: 4, dauer: 9, name: 'Pala resbaladiza', kurz: '¡Resbala!', text: 'Maldición: tu pala se desliza un rato, como sobre hielo.' },
  zaeh:    { gut: 0, w: 0, dauer: 3, name: 'Gota de ámbar', kurz: '¡Pegajoso!', text: 'Una gota del jefe corazón: tu pala se vuelve lenta un momento.' },
  sog:     { gut: 1, w: 0, dauer: 5, name: 'Vórtice', kurz: '¡Vórtice!', text: '', versteckt: 1 },
  frost:   { gut: 0, w: 0, dauer: 3.5, name: 'Esquirla de escarcha', kurz: '¡Hielo!', text: 'Una esquirla del jefe cristal: tu pala se desliza un momento.' },
};
const ART_REIHE = ['breit', 'drei', 'langsam', 'schmal', 'netz', 'kleber', 'flink', 'kanone', 'feuer', 'rutsch', 'leben', 'ziel', 'riese', 'korb'];
/* ab welchem Level ein Bonusteil auch zufällig kommen kann */
const AB = { breit: 1, drei: 1, langsam: 2, schmal: 3, netz: 3, kleber: 4, flink: 5, kanone: 6, feuer: 7, rutsch: 8, leben: 8, ziel: 5, riese: 4, korb: 6 };

/* ───── Spezialschlag: Treffer laden die Leiste, voll → Knopf tippen. Welcher Schlag, wählt man in der Werkstatt ───── */
KX.SPEZIAL = {
  welle: { sym: '💥', name: 'Onda expansiva', ab: 1, text: 'Una onda de choque alrededor de la bola: todas las piedras cercanas reciben un golpe.' },
  sog:   { sym: '🌪️', name: 'Vórtice', ab: 6, text: 'Durante 5 segundos la pala atrae visiblemente la bola, acerca piezas doradas y joyas, y aleja las maldiciones.' },
  ziel:  { sym: '🎯', name: 'Turbo de puntería', ab: 11, text: 'La bola brilla en turquesa y se dirige visiblemente a las piedras más cercanas durante 7 segundos.' },
  zeit:  { sym: '⏳', name: 'Cámara lenta', ab: 21, text: 'Durante 6 segundos todo va a la mitad de velocidad: tiempo para apuntar.' },
  blitz: { sym: '⚡', name: 'Relámpago', ab: 31, text: 'Seis rayos caen sobre el muro: cada uno golpea una piedra.' },
};
/* ───── Relikte: Belohnung für Aufträge (12 Kartenstücke je Welt). Drei darf man tragen ───── */
KX.RELIKTE = [
  { sym: '🔶', name: 'Amuleto de ámbar', text: 'Cada bola nueva arde como bola de fuego durante 3 segundos al empezar.' },
  { sym: '🧊', name: 'Espejo de hielo', text: 'Los potenciadores y las joyas caen un cuarto más despacio.' },
  { sym: '🍃', name: 'Hoja esmeralda', text: 'Las maldiciones duran la mitad.' },
  { sym: '🔥', name: 'Anillo de brasa', text: 'Los combos dan un 50 % más de fragmentos.' },
  { sym: '🐚', name: 'Concha de perla', text: 'Cada nivel empieza con una red de seguridad ya lista.' },
  { sym: '🧭', name: 'Brújula estelar', text: 'La barra especial se carga un cuarto más rápido.' },
  { sym: '☀️', name: 'Disco solar', text: 'Empiezas cada nivel con una pala más ancha.' },
  { sym: '🌸', name: 'Rama en flor', text: 'Las joyas y los escarabajos dan el doble de fragmentos.' },
  { sym: '🪶', name: 'Pluma de nube', text: 'Las mechas arden una vez y media más.' },
  { sym: '👑', name: 'Joya del rey', text: 'Un cuarto más de fragmentos por todo.' },
];
KX.STUECKE = 12;
/* ───── Kugel-Sammlung: mit dem Weg durch die Level freispielen, eine mitnehmen – zwei verschmelzen = beide Kräfte, je ein Viertel stärker ───── */
KX.KUGELN = {
  kristall: { sym: '⚪', name: 'Bola de cristal', teil: 'Cristal', ab: 1, text: 'La bola dorada del principio, sin extras.', a: '#fff6de', b: '#e8b45a', glow: 0xffffff },
  glanz:  { sym: '✨', name: 'Bola brillante', teil: 'Brillo', ab: 6, text: 'Cada piedra da un cuarto más de fragmentos.', a: '#fff0a0', b: '#e89a10', glow: 0xffd860 },
  eis:    { sym: '❄️', name: 'Bola de hielo', teil: 'Hielo', ab: 12, text: 'Vuela algo más tranquila: un 8 % más lenta.', a: '#f0fcff', b: '#5ab8f0', glow: 0xa8e8ff },
  funke:  { sym: '⚡', name: 'Bola de chispas', teil: 'Chispa', ab: 18, text: 'En más o menos cada sexto golpe, una chispa salta a una piedra vecina.', a: '#e4f2ff', b: '#3a6ae8', glow: 0x8ab8ff },
  eisen:  { sym: '🔩', name: 'Bola de hierro', teil: 'Hierro', ab: 26, text: 'El mármol se rompe al primer golpe y los cofres se abren antes.', a: '#d4d8e0', b: '#3e4450', glow: 0xd0d8e8 },
  lava:   { sym: '🌋', name: 'Bola de lava', teil: 'Lava', ab: 36, text: 'En más o menos cada décimo golpe, una piedra se rompe con todas sus capas de una vez.', a: '#ffc080', b: '#9a1806', glow: 0xff7a3a },
  stern:  { sym: '🌠', name: 'Bola estelar', teil: 'Estrella', ab: 46, text: 'Cada 30.º golpe lanza una bola extra.', a: '#ece0ff', b: '#3a2a9a', glow: 0xc0a8ff },
};
KX.KUGEL_BASIS = Object.keys(KX.KUGELN).filter(k => k !== 'kristall');
/* id: 'glanz' oder verschmolzen 'glanz+eis' → Kräfte { glanz: 1 (oder 1,25 verschmolzen) } */
KX.kugelTeile = id => String(id || 'kristall').split('+').filter(k => KX.KUGELN[k] && k !== 'kristall').slice(0, 2);
KX.kugelKraft = id => { const t = KX.kugelTeile(id), f = t.length > 1 ? 1.25 : 1, o = {}; for (const k of t) o[k] = f; return o; };
KX.kugelName = id => { const t = KX.kugelTeile(id); return !t.length ? KX.KUGELN.kristall.name : t.length === 1 ? KX.KUGELN[t[0]].name : `Bola ${t.map(k => KX.KUGELN[k].teil).join('-')}`; };
KX.kugelText = id => { const t = KX.kugelTeile(id); return !t.length ? KX.KUGELN.kristall.text : t.length === 1 ? KX.KUGELN[t[0]].text : 'Ambos poderes, un cuarto más fuertes cada uno: ' + t.map(k => KX.KUGELN[k].text.replace(/\.$/, '')).join(' · ') + '.'; };
KX.fusId = (a, b) => { const o = KX.KUGEL_BASIS; return [a, b].sort((x, y) => o.indexOf(x) - o.indexOf(y)).join('+'); };
KX.fusKosten = (id, schon) => { const ab = KX.kugelTeile(id).reduce((s, k) => s + KX.KUGELN[k].ab, 0); return Math.round(ab * 110 * Math.pow(1.3, schon || 0) / 10) * 10; };
/* ───── Ereignisse: einmal pro Level, wenn die Hälfte geschafft ist – vorher angesagt ───── */
KX.EREIGNIS = {
  gold:    { sym: '💰', name: 'Fiebre del oro', an: '¡Ya viene: Fiebre del oro!', text: '¡10 segundos de fragmentos triples!' },
  kapseln: { sym: '🎁', name: 'Lluvia de cápsulas', an: '¡Ya viene: Lluvia de cápsulas!', text: '¡Atrapa todas las que puedas!' },
  kaefer:  { sym: '🐞', name: 'Enjambre de escarabajos', an: '¡Atención: enjambre de escarabajos!', text: '¡Atrápalos o golpéalos!' },
  stern:   { sym: '🌠', name: 'Estrella fugaz', an: '¡Ya viene: Estrella fugaz!', text: '¡Entra volando una bola extra!' },
  dunkel:  { sym: '🌑', name: 'Luces apagadas', an: '¡Atención: se apagan las luces!', text: 'Solo la bola sigue brillando …' },
  juwelen: { sym: '💎', name: 'Lluvia de joyas', an: '¡Ya viene: Lluvia de joyas!', text: '¡Atrapa las joyas con la pala!' },
};

/* ───── Welten: alle 10 Level eine neue, danach geht es endlos weiter (Runde II, III …) ───── */
const WELTEN = [
  { thema: 'bernstein', name: 'Templo de Ámbar', sym: '🏛️', boss: 'herz', bossName: 'El Corazón de Ámbar', look: 'bernstein', wort: 'Ámbar' },
  { thema: 'eis', name: 'Cueva de Hielo', sym: '❄️', boss: 'frost', bossName: 'El Cristal de Escarcha', look: 'eis', wort: 'Escarcha' },
  { thema: 'smaragd', name: 'Jardín Esmeralda', sym: '🌿', boss: 'herz', bossName: 'El Corazón Esmeralda', look: 'smaragd', wort: 'Esmeralda', neu: 'spreng' },
  { thema: 'vulkan', name: 'Forja del Volcán', sym: '🌋', boss: 'frost', bossName: 'El Cristal de Brasa', look: 'glut', wort: 'Brasa', neu: 'sinken' },
  { thema: 'perle', name: 'Fondo de Perlas', sym: '🐚', boss: 'herz', bossName: 'El Corazón de Perla', look: 'perle', wort: 'Perla', neu: 'tore' },
  { thema: 'sterne', name: 'Observatorio', sym: '🔭', boss: 'frost', bossName: 'El Cristal Estelar', look: 'sterne', wort: 'Estrella', neu: 'kugel' },
  { thema: 'wueste', name: 'Palacio del Desierto', sym: '🏜️', boss: 'herz', bossName: 'El Corazón del Sol', look: 'sonne', wort: 'Arena', neu: 'schalter' },
  { thema: 'kirsche', name: 'Templo del Cerezo', sym: '🌸', boss: 'frost', bossName: 'El Cristal de Flor', look: 'kirsche', wort: 'Flor', neu: 'kette' },
  { thema: 'wolken', name: 'Castillo de las Nubes', sym: '☁️', boss: 'herz', bossName: 'El Corazón del Cielo', look: 'wolke', wort: 'Nube', neu: 'panzer' },
  { thema: 'krone', name: 'Tesoro Real', sym: '👑', boss: 'frost', bossName: 'El Cristal de la Corona', look: 'krone', wort: 'Corona' },
];
KX.WELTZAHL = WELTEN.length;
KX.weltNr = n => Math.max(1, Math.floor((Math.max(1, +n || 1) - 1) / 10) + 1);
KX.welt = w => {
  w = Math.max(1, w | 0); const b = WELTEN[(w - 1) % WELTEN.length], runde = Math.floor((w - 1) / WELTEN.length), zu = runde ? ' ' + roem(runde + 1) : '';
  return Object.assign({}, b, { nr: w, runde, name: b.name + zu, bossName: b.bossName + zu, hp: Math.min(36, 18 + 2 * (w - 1)), neu: runde ? null : b.neu || null });
};
/* welche Sondersteine ab welcher Welt vorkommen */
const FREI = { hart: 1, gold: 1, lagen: 1, gross: 1, pendel: 1, spreng: 3, sinken: 4, tore: 5, kugel: 6, schalter: 7, kette: 8, panzer: 9 };
const FORM_ARTEN = ['lagen', 'gross', 'pendel'];   // die drei Winbrick-Arten – die kommen über die Level-Sorte, nicht über den Zufall

/* ───── Bilder: x = Edelstein (Farbe nach Muster), h = Marmor/Eisblock (2 Treffer), g = Gold (geht nicht kaputt), a–h = feste Farbe ───── */
const BILDER = {
  herz: ['..xx...xx..', '.xxxx.xxxx.', 'xxxxxxxxxxx', 'xxxxhhhxxxx', '.xxxhhhxxx.', '..xxxhxxx..', '...xxxxx...', '....xxx....'],
  krone: ['g....g....g', 'xx..xxx..xx', 'xxx.xxx.xxx', 'xxxxxxxxxxx', 'xxxxxxxxxxx', 'hhhhhhhhhhh', 'xxxxxxxxxxx', '.xxxxxxxxx.'],
  burg: ['g.g.....g.g', 'hhh.....hhh', 'hxh.....hxh', 'hxhxxxxxhxh', 'hhhhhghhhhh', 'xxxxxxxxxxx', 'xxx.xxx.xxx', 'hxxx...xxxh', 'hxxx...xxxh'],
  stern: ['.....e.....', '....eae....', '...eaaae...', 'eeeaaaaaeee', '.eaaaaaaae.', '..eaaaaae..', '..eaaeaae..', '.eaae.eaae.', '.ee.....ee.'],
  kelch: ['bebebebebeb', '.aaaaaaaaa.', '.aedededea.', '..aaaaaaa..', '...aaaaa...', '....aaa....', '.....a.....', '...aaaaa...', '..bbbbbbb..'],
  falter: ['.cc.....cc.', 'cfcc...ccfc', 'cffcc.ccffc', 'cfffcacfffc', '.cffcacffc.', '..ccdadcc..', '.cddcacddc.', '.cdd.a.ddc.', '..c.....c..'],
  flocke: ['b....a....b', '.b...a...b.', '..b.aaa.b..', '...baeab...', 'aaaaeeeaaaa', '...baeab...', '..b.aaa.b..', '.b...a...b.', 'b....a....b'],
  fisch: ['....aaaa...', '..aaaaaaa.c', '.aeaaaaaacc', 'aaaaabaaacc', '.aaaaaaaacc', '..aaaaaaa.c', '....aaaa...'],
  blume: ['..ff...ff..', '.ffff.ffff.', '.fffeeefff.', '..ffeaeff..', '.fffeeefff.', '.ffff.ffff.', '..ff.c.ff..', '....ccc....', '.....c.....'],
  mond: ['....eeee...', '..eeee.....', '.eeee...d..', '.eee.......', '.eee..d....', '.eee.......', '.eeee....d.', '..eeee.....', '....eeee...'],
  pilz: ['...bbbbb...', '.bbabbbabb.', 'bbbbbbbbbbb', 'babbbabbbab', 'bbbbbbbbbbb', '...hhhhh...', '...hhhhh...', '...hh.hh...', '..ccccccc..'],
  schiff: ['.....g.....', '.....aa....', '....aaaa...', '...aaaaa...', '..aaaaaa...', '.....g.....', 'bbbbbbbbbbb', '.bbbbbbbbb.', '..bbbbbbb..'],
  laterne: ['....ggg....', '...aaaaa...', '..aaeaeaa..', '.aaaaaaaaa.', '.aeaeaeaea.', '.aaaaaaaaa.', '..aaeaeaa..', '...aaaaa...', '....ggg....'],
  diamant: ['..bbbbbbb..', '.beeebeeeb.', 'bbbbbbbbbbb', '.bbbbbbbbb.', '..bbbbbbb..', '...bbbbb...', '....bbb....', '.....b.....'],
  wolke: ['...aaa.....', '..aaaaa.aa.', '.aaaaaaaaaa', 'aaaaaaaaaaa', 'aaaaaaaaaaa', '.aaaaaaaaa.', '...e..e..e.', '..e..e..e..'],
  palme: ['.cc..c..cc.', 'cccc.c.cccc', 'c..ccccc..c', '....ddd....', '.....d.....', '.....d.....', '....dd.....', '...ddd.....', 'aaaaaaaaaaa'],
};
KX.BILDER = BILDER;
const BILD_NAMEN = { herz: 'El corazón', krone: 'La corona', burg: 'El castillo', stern: 'La estrella', kelch: 'El cáliz', falter: 'La mariposa', flocke: 'El copo de nieve', fisch: 'El pez', blume: 'La flor', mond: 'La luna', pilz: 'El hongo', schiff: 'El velero', laterne: 'La linterna', diamant: 'El diamante', wolke: 'La nube', palme: 'La palmera' };
const SCHATZ_REIHE = ['stern', 'kelch', 'falter', 'flocke', 'fisch', 'blume', 'mond', 'pilz', 'schiff', 'laterne', 'diamant', 'palme'];
const BILD_LEVEL = ['flocke', 'fisch', 'blume', 'mond', 'pilz', 'schiff', 'palme', 'laterne', 'wolke', 'diamant', 'herz', 'krone', 'burg'];

/* ───── Welt 1: Bernstein-Tempel – schon ein bunter Mix: flache Steine, Schichten (Winbrick), Riesen-Kristalle, wandernde Reihen ───── */
const W1 = [null,
  { form: 'reihen', zeilen: 4, farbe: 'zeile', zier: 1, boni: ['breit', 'drei'], name: 'Primeros fragmentos', neu: 'start' },
  { form: 'pyramide', zeilen: 6, farbe: 'zeile', zier: 1, lagen: 0.5, truhe: 1, boni: ['langsam', 'breit', 'drei'], name: 'La pirámide', neu: 'lagen' },
  { form: 'bogen', zeilen: 7, farbe: 'saeule', zier: 1, lagenR: [0, 1], boni: ['netz', 'drei', 'schmal', 'riese'], name: 'El arco', neu: 'pech' },
  { form: 'tor', zeilen: 6, farbe: 'zeile', zier: 1, lagen: 0.3, kaefer: 2, boni: ['kleber', 'breit', 'drei'], name: 'La puerta del templo', neu: 'hart' },
  { bild: 'herz', farbe: 'ring', gross: 0.6, zuender: 1, boni: ['flink', 'langsam', 'drei', 'breit'], name: 'Corazón de ámbar', neu: 'gross' },
  { form: 'wellen', zeilen: 7, farbe: 'zeile', pendel: [1, 5], magnet: 1, boni: ['kanone', 'kleber', 'schmal', 'drei'], name: 'Olas doradas', neu: 'pendel' },
  { bild: 'krone', farbe: 'saeule', lagen: 0.4, truhe: 1, kaefer: 2, boni: ['feuer', 'drei', 'flink', 'korb'], name: 'La corona', neu: 'gold' },
  { form: 'sonne', zeilen: 9, farbe: 'ring', zier: 1, lagen: 0.3, gross: 0.3, pendel: [0], zuender: 2, kaefer: 2, boni: ['rutsch', 'leben', 'kanone', 'drei', 'breit'], name: 'Rueda solar' },
  { bild: 'burg', farbe: 'zeile', lagen: 0.45, drei: 0.25, gross: 0.3, pendel: [5], truhe: 1, magnet: 1, kaefer: 2, boni: ['feuer', 'drei', 'kleber', 'schmal', 'riese'], name: 'La fortaleza del templo' },
  { art: 'boss' },
];

/* ───── Welt 2: Eishöhle (fest gebaut, mit den neuen Steinen – jede Neuheit erst allein, dann gemischt) ───── */
const W2 = [null,
  { form: 'pyramide', zeilen: 6, farbe: 'zeile', truhe: 1, boni: ['breit', 'drei', 'langsam'], name: 'La puerta de escarcha', neu: 'ecken' },
  { form: 'reihen', zeilen: 5, farbe: 'zeile', lagen: 1, kaefer: 3, boni: ['breit', 'drei', 'netz', 'korb'], name: 'Témpanos', neu: 'lagen' },
  { form: 'bogen', zeilen: 7, farbe: 'saeule', lagen: 0.35, hart: 0.12, zuender: 2, magnet: 1, boni: ['kleber', 'drei', 'schmal', 'breit'], name: 'El arco glaciar' },
  { form: 'raute', zeilen: 8, farbe: 'ring', gross: 0.7, truhe: 1, kaefer: 2, boni: ['breit', 'langsam', 'drei', 'riese'], name: 'Cristales gigantes', neu: 'gross' },
  { bild: 'flocke', lagen: 0.3, flicker: 1, boni: ['feuer', 'drei', 'flink', 'breit'], name: 'El copo de nieve' },
  { form: 'reihen', zeilen: 6, farbe: 'zeile', pendel: [1, 3], magnet: 2, boni: ['breit', 'drei', 'netz', 'langsam'], name: 'Témpanos errantes', neu: 'pendel' },
  { form: 'ring', zeilen: 9, farbe: 'ring', lagen: 0.4, karussell: 1, zuender: 2, kaefer: 3, boni: ['kanone', 'drei', 'rutsch', 'breit'], name: 'El carrusel de hielo', neu: 'karussell' },
  { form: 'zinnen', zeilen: 8, farbe: 'saeule', gross: 0.5, lagen: 0.3, hart: 0.1, gold: 0.05, truhe: 1, flicker: 1, magnet: 1, boni: ['feuer', 'drei', 'kleber', 'schmal', 'leben'], name: 'La fortaleza de escarcha' },
  { form: 'sonne', zeilen: 9, farbe: 'ring', lagen: 0.35, gross: 0.35, pendel: [0, 8], kaefer: 3, zuender: 2, truhe: 1, boni: ['breit', 'kanone', 'drei', 'flink', 'korb'], name: 'La aurora polar' },
  { art: 'boss' },
];

/* Formen als Maske über 11 Spalten × Zeilen (r = 0 ist die hinterste Reihe) – alle spiegelgleich */
const FORMEN = {
  reihen: (c, r) => c >= 1 && c <= 9,
  pyramide: (c, r) => Math.abs(c - 5) <= r,
  bogen: (c, r) => r < 2 || Math.abs(c - 5) >= 3 || (r < 3 && Math.abs(c - 5) >= 2),
  tor: (c, r, Z) => Math.abs(c - 5) <= 4,
  wellen: (c, r) => ((r + Math.round(1.4 * Math.sin(c * 0.95))) % 3 + 3) % 3 !== 2,
  sonne: (c, r, Z) => { const d = Math.hypot(c - 5, (r - (Z - 1) / 2) * 1.08); return d < 4.8 && !(d > 1.4 && d < 2.2) && !(d > 3.4 && d < 4.8 && (c + r) % 2); },
  raute: (c, r, Z) => Math.abs(c - 5) / 5.6 + Math.abs(r - (Z - 1) / 2) / ((Z + 1) / 2) <= 1,
  ring: (c, r, Z) => { const d = Math.hypot((c - 5) / 5.4, (r - (Z - 1) / 2) / (Z / 2)); return d <= 1 && d >= 0.52; },
  zinnen: (c, r) => r >= 2 || c % 2 === 0,
  treppe: (c, r) => Math.abs(c - 5) >= 5 - r,
  gitter: (c, r) => c % 2 === 0 || r % 2 === 0,
  pfeil: (c, r) => r < 5 ? Math.abs(c - 5) <= r : Math.abs(c - 5) <= 1,
  kreuz: (c, r, Z) => Math.abs(c - 5) <= 1 || Math.abs(r - (Z - 1) / 2) <= 0.6,
  kreuzweg: (c, r, Z) => { const t = r / Math.max(1, Z - 1) * 10; return Math.abs(c - t) <= 1.1 || Math.abs(c - (10 - t)) <= 1.1; },
  waben: (c, r) => (Math.abs(c - 5) + r) % 3 !== 2,
  schach: (c, r) => (Math.abs(c - 5) + r) % 2 === 0,
  saeulen: (c, r) => Math.abs(c - 5) % 3 !== 2,
  zwilling: (c, r, Z) => { const a = Math.abs(c - 5); return (a >= 2 && a <= 4) || r >= Z - 2; },
};
const FORM_NAMEN = { reihen: 'Filas', pyramide: 'Pirámide', bogen: 'Arco', tor: 'Puerta', wellen: 'Ondas', sonne: 'Rueda', raute: 'Rombo', ring: 'Anillo', zinnen: 'Almenas', treppe: 'Escalera', gitter: 'Rejilla', pfeil: 'Flecha', kreuz: 'Cruz', kreuzweg: 'Encrucijada', waben: 'Panal', schach: 'Tablero', saeulen: 'Columnas', zwilling: 'Torres gemelas' };
const GEN_FORMEN = ['reihen', 'pyramide', 'bogen', 'tor', 'wellen', 'sonne', 'raute', 'ring', 'zinnen', 'treppe', 'gitter', 'pfeil', 'kreuz', 'kreuzweg', 'waben', 'schach', 'saeulen', 'zwilling'];
const HART = {
  tor: (c, r, Z) => r === 0 || r === Z - 1 || Math.abs(c - 5) === 4,
  wellen: (c, r) => ((r + Math.round(1.4 * Math.sin(c * 0.95))) % 3 + 3) % 3 === 1 && c % 2 === 0,
  sonne: (c, r, Z) => { const d = Math.hypot(c - 5, (r - (Z - 1) / 2) * 1.08); return d >= 2.2 && d < 3.0; },
};
const GOLD = { sonne: (c, r, Z) => c === 5 && r === (Z - 1) / 2 };
const ZEILENFARBE = [1, 0, 5, 2, 7, 3, 4, 6, 0];
function farbeVon(art, c, r, Z) {
  if (art === 'saeule') return [1, 0, 5, 2, 7, 3][Math.abs(c - 5)];
  if (art === 'ring') return [5, 0, 1, 6, 4, 3, 7][Math.min(6, Math.round(Math.hypot(c - 5, (r - (Z - 1) / 2) * 1.3)))];
  if (art === 'schach') return [3, 0, 7, 5][(Math.abs(c - 5) + r) % 4];
  return ZEILENFARBE[r % ZEILENFARBE.length];
}
const BUCHSTABE = { a: 0, b: 1, c: 2, d: 3, e: 5, f: 4, g: 7, h: 6 };

/* Steine mit Bonus: eher vorn (dann ist das Teil schnell beim Schlitten), gut verteilt, immer normale Edelsteine */
function boniVerteilen(steine, boni, rnd) {
  const frei = steine.filter(s => s.t === 'n' && !s.cw && !s.kette && !s.extra && !s.ei && !s.zuender);
  const tiefe = Math.max(1, ...steine.map(s => s.r));
  for (const art of boni) {
    let best = null, bw = -1;
    for (let k = 0; k < 14; k++) {
      const s = frei[Math.floor(rnd() * frei.length)]; if (!s || s.bonus) continue;
      const abstand = Math.min(...steine.filter(x => x.bonus).map(x => Math.abs(x.c - s.c) + Math.abs(x.r - s.r)), 9);
      const w = abstand * 2 + (s.r / tiefe) * 5 + rnd();
      if (w > bw) { bw = w; best = s; }
    }
    if (best) best.bonus = art;
  }
}

/* ───── ein Level aus einer Beschreibung bauen (für Welt 2 und den Level-Erzeuger) ───── */
function baueAus(sp, rnd) {
  const zellen = new Map(), k = (c, r) => c + ',' + r;
  let Z = sp.zeilen || 6;
  if (sp.bild) {
    const B = BILDER[sp.bild]; Z = B.length;
    B.forEach((z, r) => [...z].forEach((ch, c) => { if (ch === '.') return; zellen.set(k(c, r), { c, r, t: ch === 'h' ? 'h' : ch === 'g' ? 'g' : 'n', f: ch === 'x' || ch === 'h' || ch === 'g' ? farbeVon(sp.farbe || 'zeile', c, r, Z) : BUCHSTABE[ch] }); }));
  } else {
    const F = FORMEN[sp.form];
    for (let r = 0; r < Z; r++) for (let c = 0; c < 11; c++) if (F(c, r, Z)) {
      /* zier: die festen Marmor- und Goldmuster der Formen (Welt 1) */
      const t = sp.zier && GOLD[sp.form] && GOLD[sp.form](c, r, Z) ? 'g' : sp.zier && HART[sp.form] && HART[sp.form](c, r, Z) ? 'h' : 'n';
      zellen.set(k(c, r), { c, r, t, f: farbeVon(sp.farbe, c, r, Z) });
    }
  }
  /* Schalter-Level: vor der Mauer liegt ein Gold-Riegel, außen je ein Schalter – Schalter treffen, dann klappt der Riegel weg */
  if (sp.schalter) { for (let c = 0; c < 11; c++) zellen.set(k(c, Z), { c, r: Z, t: c === 0 || c === 10 ? 'x' : 'r', f: 3 }); Z++; }
  const da = (c, r) => { const z = zellen.get(k(c, r)); return z && !z.weg ? z : null; };
  /* spiegelgleich würfeln: links entscheiden, rechts genauso */
  const paarweise = (p, wenn, tu) => { if (!p) return; for (let r = 0; r < Z; r++) for (let c = 0; c <= 5; c++) { const a = da(c, r), b = da(10 - c, r); if (!a || !wenn(a) || (b && !wenn(b)) || rnd() >= p) continue; tu(a); if (b && b !== a) tu(b); } };
  /* Löcher */
  paarweise(sp.loecher, z => z.t === 'n', z => { z.weg = true; });
  /* wandernde Reihen: brauchen links und rechts Platz */
  const pendel = new Set(sp.pendel || []);
  for (const r of pendel) {
    let cs = []; for (let c = 0; c < 11; c++) if (da(c, r)) cs.push(c);
    if (!cs.length) continue;
    while (cs.length && Math.min(cs[0], 10 - cs[cs.length - 1]) < 1) { for (const c of [cs[0], cs[cs.length - 1]]) { const z = da(c, r); if (z) z.weg = true; } cs = cs.slice(1, -1); }
    if (!cs.length) continue;
    const amp = Math.min(cs[0], 10 - cs[cs.length - 1]) * CW - 0.06, w = klemm(1.15 / amp, 0.35, 0.95), ph = ([...pendel].indexOf(r) % 2) * Math.PI;
    for (const c of cs) { const z = da(c, r); if (z) { z.pendel = { amp, w, ph }; if (z.t === 'g') z.t = 'n'; } }
  }
  /* Riesen-Kristalle: 2×1, 1×2 oder 2×2 Felder, spiegelgleich */
  if (sp.gross) {
    const ok = (c, r) => { const z = da(c, r); return z && z.t === 'n' && !z.gross && !z.teil && !z.pendel && !pendel.has(r); };
    const setze = (c, r, cw, ch) => { const z = da(c, r); z.gross = [cw, ch]; for (let i = 0; i < cw; i++) for (let j = 0; j < ch; j++) if (i || j) da(c + i, r + j).teil = true; };
    for (let r = 0; r < Z; r++) for (let c = 0; c <= 5; c++) {
      if (!ok(c, r) || rnd() >= sp.gross) continue;
      const m = 10 - c, o = [];
      if (c + 1 <= 4 && ok(c + 1, r) && ok(m - 1, r) && ok(m, r)) o.push([2, 1]);
      if (ok(c, r + 1) && ok(m, r) && ok(m, r + 1)) o.push([1, 2]);
      if (c + 1 <= 4 && ok(c + 1, r) && ok(c, r + 1) && ok(c + 1, r + 1) && ok(m - 1, r) && ok(m, r) && ok(m - 1, r + 1) && ok(m, r + 1)) o.push([2, 2], [2, 2]);
      if (!o.length) continue;
      const [cw, ch] = o[Math.floor(rnd() * o.length)];
      setze(c, r, cw, ch); if (m !== c) setze(m - cw + 1, r, cw, ch);
    }
  }
  const einfach = z => z.t === 'n' && !z.gross && !z.teil;
  /* Marmor, Gold, Sprengkristalle, Schichten */
  paarweise(sp.hart, z => einfach(z) && !z.pendel, z => { z.t = 'h'; });
  paarweise(sp.gold, z => einfach(z) && !z.pendel && z.r > 0, z => { z.t = 'g'; });
  if (sp.spreng) {
    paarweise(sp.spreng, einfach, z => { z.t = 's'; });
    paarweise(0.45, z => einfach(z) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const n = da(z.c + dx, z.r + dy); return n && n.t === 's'; }) && rnd() < 0.5, z => { z.t = 's'; });
  }
  paarweise(sp.lagen, z => z.t === 'n' && !z.teil, z => { z.lagen = sp.drei && rnd() < sp.drei ? 3 : 2; });
  if (sp.lagenR) for (const r of sp.lagenR) for (let c = 0; c < 11; c++) { const z = da(c, r); if (z && z.t === 'n' && !z.teil) z.lagen = Math.max(z.lagen || 0, 2); }
  for (const z of zellen.values()) if (z.gross && !z.lagen) z.lagen = sp.drei && rnd() < sp.drei * 0.6 ? 3 : 2;
  /* Sternschnuppen (Extra-Kugel), Panzer (vorn aus Gold), verbundene Kristalle (Paare zerspringen zusammen) */
  const schlicht = z => einfach(z) && !(z.lagen > 1) && !z.extra && !z.panzer && !z.kette;
  paarweise(sp.extra, schlicht, z => { z.extra = true; });
  paarweise(sp.panzer, z => schlicht(z) && !z.pendel, z => { z.panzer = true; });
  if (sp.kette) {
    const paare = []; for (const z of zellen.values()) { if (z.c > 3 || !schlicht(z) || z.pendel) continue; const m = da(10 - z.c, z.r); if (m && schlicht(m)) paare.push([z, m]); }
    for (let n = 1; n <= sp.kette && paare.length; n++) { const [a, b] = paare.splice(Math.floor(rnd() * paare.length), 1)[0]; if (a.kette || b.kette) { n--; continue; } a.kette = b.kette = n; }
  }
  /* Truhe (3 Treffer, dann regnet es Juwelen), Käfer-Eier (eher vorn), Zündschnur-Steine */
  const frei2 = () => [...zellen.values()].filter(z => !z.weg && !z.teil && schlicht(z) && !z.ei && !z.zuender);
  if (sp.truhe) {
    const kand = frei2().filter(z => !z.pendel && Math.abs(z.c - 5) <= 3).sort((a, b) => Math.abs(a.c - 5) - Math.abs(b.c - 5) || Math.abs(a.r - Z * 0.45) - Math.abs(b.r - Z * 0.45));
    if (kand[0]) kand[0].t = 't';
  }
  for (const [feld, art] of [['kaefer', 'krabbler'], ['flicker', 'flicker']]) for (let k = 0; k < (sp[feld] || 0); k++) {
    const kand = frei2().sort((a, b) => b.r - a.r || a.c - b.c); if (!kand.length) break;
    kand[Math.floor(rnd() * Math.min(kand.length, 7 + k * 3))].ei = art;
  }
  for (let k = 0; k < (sp.zuender || 0); k++) { const kand = frei2().filter(z => !z.pendel); if (!kand.length) break; kand[Math.floor(rnd() * kand.length)].zuender = true; }
  /* Steine erzeugen */
  const steine = [];
  for (const z of zellen.values()) {
    if (z.weg || z.teil) continue;
    const s = { c: z.c, r: z.r, t: z.t, f: z.f, bonus: null };
    if (z.gross) { s.cw = z.gross[0]; s.ch = z.gross[1]; }
    if (z.lagen > 1 && z.t === 'n') { s.lagen = z.lagen; s.fl = [z.f, (z.f + 3) % 8, (z.f + 5) % 8].slice(0, z.lagen); }
    if (z.pendel) s.pendel = z.pendel;
    if (z.extra) s.extra = true; if (z.panzer) s.panzer = true; if (z.kette) s.kette = z.kette; if (z.ei) s.ei = z.ei; if (z.zuender) s.zuender = true;
    steine.push(s);
  }
  steine.sort((a, b) => a.r - b.r || a.c - b.c);
  /* Tore: ein Paar – eins vorn vor der Mauer, eins tief in der Mauer */
  let tore = null;
  if (sp.tore) {
    const seite = rnd() < 0.5 ? -1 : 1, vorn = Math.max(...steine.map(s => s.r + (s.ch || 1))), yv = OBEN - CH * vorn - 1.5, ya = OBEN - CH * 1.6;
    tore = [{ x: seite * 3.2, y: Math.max(PY + 3.4, yv) }, { x: -seite * 3.4, y: ya }];
    for (let i = steine.length - 1; i >= 0; i--) { const s = steine[i], x = -W / 2 + CW * (s.c + (s.cw || 1) / 2), y = OBEN - CH * (s.r + (s.ch || 1) / 2); if (tore.some(t => Math.abs(t.x - x) < 0.5 + (s.cw || 1) * 0.5 + 0.15 && Math.abs(t.y - y) < 0.45 + (s.ch || 1) * 0.3 + 0.15)) steine.splice(i, 1); }
  }
  boniVerteilen(steine, sp.boni || [], rnd);
  return { steine, tore };
}

/* ───── Level-Erzeuger: ab Welt 3 endlos. Jede Zahl ergibt immer dasselbe Level ───── */
function genSpec(n, versuch) {
  const w = KX.weltNr(n), i = (n - 1) % 10 + 1, WD = KX.welt(w), basis = zufall(n * 9973 + 3), rnd = zufall(n * 9973 + versuch * 7717 + 11);
  /* jede Welt mischt die Formen neu – so kommt keine Form zweimal in derselben Welt */
  const mix = zufall(w * 7331 + 5), reihe = GEN_FORMEN.slice();
  for (let k = reihe.length - 1; k > 0; k--) { const j = Math.floor(mix() * (k + 1)); const t = reihe[k]; reihe[k] = reihe[j]; reihe[j] = t; }
  const form = reihe[(i - 1) % reihe.length]; basis();
  const st = klemm(0.2 + (w - 3) * 0.07 + i * 0.035, 0, 1);              // wie knifflig (0 … 1)
  const sp = { form, zeilen: Math.min(9, 6 + Math.floor(st * 2.5 + basis() * 2)), farbe: ['zeile', 'saeule', 'ring', 'schach'][Math.floor(basis() * 4)] };
  if (i === 5) { delete sp.form; sp.bild = BILD_LEVEL[(w * 3 + Math.floor(basis() * 3)) % BILD_LEVEL.length]; sp.farbe = 'ring'; }
  const neu = WD.neu && i <= 2 ? WD.neu : null;
  /* bunter Level-Mix: jede Welt mischt die Sorten neu – flach (klassisch), Türme (Schichten wie Winbrick), Riesen, Wanderer, alles gemischt */
  const smix = zufall(w * 4421 + 9), SORTEN = ['flach', 'turm', 'riesen', 'wander', 'mix', 'turm', 'mix', 'riesen', 'flach'];
  for (let k = SORTEN.length - 1; k > 0; k--) { const j = Math.floor(smix() * (k + 1)); const t = SORTEN[k]; SORTEN[k] = SORTEN[j]; SORTEN[j] = t; }
  const sorte = neu ? 'flach' : SORTEN[(i - 1) % SORTEN.length];
  const zeilenZ = () => sp.bild ? BILDER[sp.bild].length : sp.zeilen;
  const wanderReihen = n => { const z = zeilenZ(), r1 = Math.floor(rnd() * z), rs = [r1]; for (let k = 1; k < n; k++) rs.push((r1 + k * (2 + Math.floor(rnd() * 2))) % z); return [...new Set(rs)]; };
  if ((sorte === 'flach' || sorte === 'riesen') && !sp.bild) sp.zeilen = Math.min(9, sp.zeilen + 1);
  if (sorte === 'turm') { sp.lagen = 0.55 + rnd() * 0.3; sp.drei = 0.2 + st * 0.35; }
  if (sorte === 'riesen') { sp.gross = 0.55 + rnd() * 0.3; if (rnd() < 0.5) sp.drei = 0.15 + st * 0.2; }
  if (sorte === 'wander') sp.pendel = wanderReihen(2 + (st > 0.5 && rnd() < 0.5 ? 1 : 0));
  if (sorte === 'mix') { sp.lagen = 0.25 + rnd() * 0.15; sp.gross = 0.25 + rnd() * 0.15; sp.pendel = wanderReihen(1); }
  /* dazu die Sondersteine der Welten */
  const frei = Object.keys(FREI).filter(a => FREI[a] <= w && a !== 'hart' && a !== 'gold' && FORM_ARTEN.indexOf(a) < 0);
  const wahl = [];
  if (neu) wahl.push(neu); else {
    const pool = frei.slice(); if (WD.neu) pool.push(WD.neu, WD.neu);
    const anz = sorte === 'flach' ? 1 + (st > 0.45 ? 1 : 0) : (st > 0.6 && rnd() < 0.5 ? 1 : rnd() < 0.6 ? 1 : 0);
    while (wahl.length < anz && pool.length) { const a = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; if (wahl.indexOf(a) < 0) wahl.push(a); }
  }
  if (!neu) { sp.hart = (sorte === 'flach' ? 0.12 : 0.06) + st * 0.18 * rnd(); if (i >= 3 && rnd() < 0.4) sp.gold = 0.03 + rnd() * 0.04; }
  if (rnd() < 0.35 && !sp.bild) sp.loecher = 0.06 + rnd() * 0.08;
  for (const a of wahl) {
    if (a === 'spreng') sp.spreng = neu ? 0.16 : 0.07 + rnd() * 0.07;
    if (a === 'sinken') sp.sinken = Math.round(neu ? 16 : 15 - st * 5);
    if (a === 'tore') sp.tore = true;
    if (a === 'kugel') sp.extra = neu ? 0.08 : 0.04 + rnd() * 0.04;
    if (a === 'schalter') sp.schalter = true;
    if (a === 'kette') sp.kette = neu ? 4 : 2 + Math.floor(rnd() * 3);
    if (a === 'panzer') sp.panzer = neu ? 0.2 : 0.08 + rnd() * 0.1;
  }
  /* dazu ein bis drei Extras: Truhe, Käfer, Zündschnur, Magnetplatten, Flick-Käfer – in Welten mit Neuheit nur eins */
  const ex = [];
  if (rnd() < 0.45) ex.push('truhe'); if (rnd() < 0.5) ex.push('kaefer'); if (rnd() < 0.4) ex.push('zuender'); if (rnd() < 0.32) ex.push('magnet'); if (rnd() < 0.22) ex.push('flicker');
  while (ex.length > (neu ? 1 : 3)) ex.splice(Math.floor(rnd() * ex.length), 1);
  if (!ex.length) ex.push(['truhe', 'kaefer', 'zuender', 'magnet'][Math.floor(rnd() * 4)]);
  for (const a of ex) {
    if (a === 'truhe') sp.truhe = 1; if (a === 'flicker') sp.flicker = 1; if (a === 'magnet') sp.magnet = 1 + (rnd() < 0.4 ? 1 : 0);
    if (a === 'kaefer') sp.kaefer = 2 + Math.floor(rnd() * (st > 0.5 ? 3 : 2)); if (a === 'zuender') sp.zuender = 1 + Math.floor(rnd() * (st > 0.5 ? 3 : 2));
  }
  const gut = ['breit', 'drei', 'langsam', 'kleber', 'netz', 'kanone', 'feuer', 'leben', 'riese', 'korb'], pech = ['schmal', 'flink', 'rutsch'], anz = 3 + Math.floor(rnd() * 3);
  sp.boni = ['drei']; while (sp.boni.length < anz) { const l = sp.boni.filter(b => pech.indexOf(b) >= 0).length < 1 + (st > 0.5 ? 1 : 0) && rnd() < 0.3 ? pech : gut; sp.boni.push(l[Math.floor(rnd() * l.length)]); }
  sp.name = sp.bild ? BILD_NAMEN[sp.bild] : `${FORM_NAMEN[form]} de ${WD.wort}`;
  sp.neu = neu;
  return sp;
}

/* ───── Level holen ───── */
KX.LETZTES = 99999;
KX.schatz = id => {
  const m = /^s(\d+)$/.exec(String(id)); if (!m) return null; const k = +m[1];
  let nach; if (k >= 1 && k <= 3) nach = k * 3; else if (k > 10 && [3, 6, 9].indexOf(k % 10) >= 0) nach = k; else return null;
  const w = KX.weltNr(nach), nr = w === 1 ? k - 1 : 3 * (w - 1) + [3, 6, 9].indexOf(nach % 10), bild = SCHATZ_REIHE[nr % SCHATZ_REIHE.length];
  return { id: 's' + k, bild, name: 'Cámara del tesoro: ' + BILD_NAMEN[bild].replace(/^(Der|Die|Das) /, m0 => m0), nach, welt: w };
};
KX.schatzNach = n => { n = +n; if (n <= 9) return [3, 6, 9].indexOf(n) >= 0 ? 's' + n / 3 : null; return [3, 6, 9].indexOf(n % 10) >= 0 ? 's' + n : null; };
KX.ist = id => !!KX.schatz(id) || KX.istTag(id) || id === 'e' || (Number.isInteger(+id) && +id >= 1 && +id <= KX.LETZTES);
/* Kristall des Tages: jeden Tag ein neues Level mit Besonderheit (gleich für alle, die heute spielen) */
KX.istTag = id => /^t\d{8}$/.test(String(id));
KX.tagHeute = (d) => { d = d || new Date(); return 't' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); };
const TAG_ARTEN = {
  gold: { sym: '💰', name: 'Fiebre del oro', text: 'Fragmentos triples en todo el nivel' },
  turm: { sym: '🧱', name: 'Torres altas', text: 'Todas las piedras están en capas' },
  spreng: { sym: '💥', name: 'Fuegos artificiales', text: 'Lleno de cristales explosivos' },
  kaefer: { sym: '🐞', name: 'Nido de escarabajos', text: 'Nacen escarabajos por todas partes' },
  riese: { sym: '🔴', name: 'Bola gigante', text: 'La bola es gigante en todo el nivel' },
  dunkel: { sym: '🌑', name: 'Noche', text: 'Solo la bola brilla' },
  magnet: { sym: '🧲', name: 'Campo magnético', text: 'Dos placas magnéticas en el suelo' },
};
KX.TAG_ARTEN = TAG_ARTEN;
const tagZahl = id => { const z = String(id); return Math.round(Date.UTC(+z.slice(1, 5), +z.slice(5, 7) - 1, +z.slice(7, 9)) / 864e5); };   // Tage seit 1970: jeder Tag eine andere Besonderheit
KX.tagArt = id => { const k = Object.keys(TAG_ARTEN); return k[tagZahl(id) % k.length]; };
KX.tagN = id => { const n = 21 + (tagZahl(id) * 7) % 19; return n % 10 === 0 ? n - 1 : n; };   // so knifflig wie Welt 3–4 (nie ein Endgegner)

/* Aufträge je Level: drei kleine Ziele – jedes geschaffte gibt ein Kartenstück 🧩 für das Relikt der Welt */
const AUFTRAG = {
  kombo: { sym: '🔥', text: n => 'Logra un combo ×' + n + ' o más', kurz: (w, n) => '×' + Math.min(w, n) + '/' + n },
  kapseln: { sym: '🎁', text: n => n + ' potenciadores dorados por atrapar', kurz: (w, n) => Math.min(w, n) + '/' + n },
  kaefer: { sym: '🐞', text: n => n + ' escarabajos por atrapar', kurz: (w, n) => Math.min(w, n) + '/' + n },
  juwelen: { sym: '💎', text: n => n + ' joyas por atrapar', kurz: (w, n) => Math.min(w, n) + '/' + n },
  zuender: { sym: '🧨', text: n => n === 1 ? 'Golpea la piedra de brasa a tiempo' : 'Golpea las ' + n + ' piedras de brasa a tiempo', kurz: (w, n) => Math.min(w, n) + '/' + n },
  spezial: { sym: '⚡', text: n => n === 1 ? 'Usa un golpe especial' : n + ' golpes especiales por usar', kurz: (w, n) => Math.min(w, n) + '/' + n },
  multi: { sym: '✨', text: n => n + ' bolas en juego a la vez', kurz: (w, n) => Math.min(w, n) + '/' + n },
  pech: { sym: '🚫', text: () => 'No atrapes ninguna maldición', minus: 1 },
  heil: { sym: '💛', text: () => 'No pierdas ninguna bola', minus: 1 },
};
KX.AUFTRAG = AUFTRAG;
KX.auftraege = lv => {
  if (!lv || lv.art === 'schatz' || lv.endlos || lv.tag || lv.eigen) return [];
  const n0 = lv.n || 1, r = zufall(n0 * 2741 + 3), st = lv.steine || [], k = [];
  if (lv.art === 'boss') { k.push({ art: 'kombo', n: 4 }, { art: 'spezial', n: 2 }); if (lv.welt > 1) k.push({ art: 'pech', n: 0 }); else k.push({ art: 'heil', n: 0 }); return k; }
  k.push({ art: 'kombo', n: Math.min(16, 5 + Math.floor(n0 / 9)) });
  const gute = st.filter(s => s.bonus && KX.BONI[s.bonus].gut).length; if (gute >= 3) k.push({ art: 'kapseln', n: Math.min(3, gute - 1) });
  const eier = st.filter(s => s.ei === 'krabbler').length; if (eier >= 2) k.push({ art: 'kaefer', n: Math.min(3, eier) });
  if (st.some(s => s.t === 't')) k.push({ art: 'juwelen', n: 5 });
  const z = st.filter(s => s.zuender).length; if (z) k.push({ art: 'zuender', n: z });
  if (n0 >= 2) k.push({ art: 'spezial', n: n0 > 30 && r() < 0.4 ? 2 : 1 });
  if (st.some(s => s.bonus === 'drei')) k.push({ art: 'multi', n: 3 });
  if (st.some(s => s.bonus && !KX.BONI[s.bonus].gut)) k.push({ art: 'pech', n: 0 });
  for (let i = k.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = k[i]; k[i] = k[j]; k[j] = t; }
  const aus = k.slice(0, 3); if (aus.length < 3) aus.push({ art: 'heil', n: 0 });
  return aus;
};

/* schnelle Auskunft ohne Bauen (für Karte und Anzeigen) */
KX.info = id => {
  const S = KX.schatz(id); if (S) return { id: S.id, n: S.nach, art: 'schatz', name: S.name, welt: S.welt };
  if (KX.istTag(id)) { const T0 = TAG_ARTEN[KX.tagArt(id)]; return { id, n: KX.tagN(id), art: 'normal', tag: true, name: 'Cristal del día · ' + T0.name, welt: KX.weltNr(KX.tagN(id)) }; }
  if (id === 'e') return { id, n: 1, art: 'normal', endlos: true, name: 'Torre sin fin', welt: 1 };
  const n = klemm(+id || 1, 1, KX.LETZTES), w = KX.weltNr(n), i = (n - 1) % 10 + 1, WD = KX.welt(w);
  if (i === 10) return { id: n, n, art: 'boss', name: WD.bossName, welt: w };
  if (w === 1) return { id: n, n, art: 'normal', name: W1[i].name, welt: w };
  if (w === 2) return { id: n, n, art: 'normal', name: W2[i].name, welt: w };
  return { id: n, n, art: 'normal', name: genSpec(n, 0).name, welt: w };
};

/* ein Level bauen: Welt 1 und 2 fest, danach der Erzeuger; Bosse mit Geschenk-Steinen in den Ecken. Ab Welt 2 ab und zu Prallecken */
function levelBau(n, versuch, tagArt) {
  const w = KX.weltNr(n), i = (n - 1) % 10 + 1, WD = KX.welt(w), pool = w === 1 ? ART_REIHE.filter(a => AB[a] <= n) : ART_REIHE.slice();
  const basis = { id: n, n, welt: w, pool };
  if (i === 10) {
    const steine = [], fb = w === 1 ? [0, 5, 1, 0, 5, 1] : [3, 7, 4, 3, 7, 4];
    [[0, 0], [1, 0], [0, 1], [9, 0], [10, 0], [10, 1]].forEach(([c, r], k) => steine.push({ c, r, t: 'n', f: fb[k], bonus: k === 1 ? 'drei' : k === 4 ? 'breit' : k === 2 ? 'netz' : k === 5 ? 'langsam' : null }));
    return Object.assign(basis, { art: 'boss', name: WD.bossName, steine, boss: WD.boss, hp: WD.hp, neu: WD.boss === 'frost' ? 'boss2' : 'boss', tropfen: w === 1 ? null : WD.boss === 'frost' ? 'frost' : 'zaeh' });
  }
  const sp = w === 1 ? Object.assign({}, W1[i]) : w === 2 ? Object.assign({}, W2[i]) : genSpec(n, versuch);
  if (tagArt) tagUmbau(sp, tagArt, n, versuch);
  const rnd = zufall(n * 7919 + 17 + versuch * 131 + (tagArt ? 999 : 0)), g = baueAus(sp, rnd);
  const naben = karussellBau(n, sp, g.steine, g.tore, versuch, tagArt);
  const magnete = sp.sinken ? [] : magnetePlatz(g.steine, sp.magnet || 0, rnd, g.tore);
  const ecken = eckenPlatz(n, sp, g.steine, magnete, g.tore, versuch, tagArt);
  /* Ereignis zur Halbzeit (ab Level 3): einmal pro Level, vorher angesagt */
  const er = zufall(n * 313 + 7 + versuch); er(); let ereignis = null;
  if (!tagArt && (w > 1 || i >= 3) && er() < 0.72) { const EL = w === 1 ? ['gold', 'kapseln', 'juwelen', 'stern'] : ['gold', 'kapseln', 'kaefer', 'stern', 'dunkel', 'juwelen']; ereignis = EL[Math.floor(er() * EL.length)]; }
  const hat = { truhe: g.steine.some(s => s.t === 't'), kaefer: g.steine.some(s => s.ei === 'krabbler'), flicker: g.steine.some(s => s.ei === 'flicker'), zuender: g.steine.some(s => s.zuender), magnet: magnete.length > 0, ecken: ecken.length > 0, karussell: naben.length > 0 };
  return Object.assign(basis, { art: 'normal', name: sp.name, steine: g.steine, tore: g.tore, sinken: sp.sinken || 0, neu: sp.neu || null, par: 0, magnete, ecken, naben, ereignis,
    extras: Object.keys(hat).filter(k => hat[k]), zuendZeit: w === 1 ? 26 : Math.max(16, 24 - (w - 2) * 0.8) });
}
/* der Kristall des Tages: ein erzeugtes Level, dazu die Besonderheit des Tages */
function tagUmbau(sp, art, n, versuch) {
  const r = zufall(n * 77 + versuch * 3 + 5);
  if (art === 'turm') { sp.lagen = 0.85; sp.drei = 0.45; delete sp.gross; }
  if (art === 'spreng') sp.spreng = 0.22;
  if (art === 'kaefer') { sp.kaefer = 6; sp.flicker = 1; }
  if (art === 'magnet') { sp.magnet = 2; delete sp.sinken; }
  if (art === 'gold' || art === 'riese' || art === 'dunkel') { if (r() < 0.5) sp.truhe = 1; }
}
/* Karussell (ab Welt 2, selten): ein Ring aus Edelsteinen dreht sich langsam um eine goldene Nabe – mitten in der Mauer.
   Die Steine darunter macht es frei; manchmal zwei kleine nebeneinander, die sich gegeneinander drehen */
const KAR_W = 0.64, KAR_H = 0.5;
const karY = s => s.kar ? s.kar.cy : OBEN - CH * (s.r + (s.ch || 1) / 2);
function karussellBau(n, sp, steine, tore, versuch, tagArt) {
  const w = KX.weltNr(n); if (w < 2 || sp.sinken || !steine.length) return [];
  const r = zufall(n * 4099 + versuch * 13 + (tagArt ? 51 : 7)); r();
  if (!sp.karussell && !(w >= 3 && r() < 0.2)) return [];
  let vorn = L, hinten = 0; for (const s of steine) { const y = karY(s); vorn = Math.min(vorn, y); hinten = Math.max(hinten, y); }
  const zwei = !sp.karussell && r() < 0.35, rad = zwei ? 1.3 : 1.55 + r() * 0.35, nS = zwei ? 6 : rad > 1.75 ? 10 : 8;
  const cy = klemm((vorn + hinten) / 2, PY + 6.2 + rad, L - rad - 0.75), mitten = zwei ? [-2.75, 2.75] : [0];
  const w0 = (0.3 + r() * 0.12) * (r() < 0.5 ? -1 : 1), frei = rad + 0.62;
  for (let i = steine.length - 1; i >= 0; i--) {
    const s = steine[i]; if (s.kar) continue;
    const cw = s.cw || 1, ch = s.ch || 1, x = -W / 2 + CW * (s.c + cw / 2), y = OBEN - CH * (s.r + ch / 2), amp = (s.pendel && s.pendel.amp) || 0;
    if (mitten.some(cx => Math.pow(Math.max(0, Math.abs(x - cx) - CW * cw / 2 - amp), 2) + Math.pow(Math.max(0, Math.abs(y - cy) - CH * ch / 2), 2) < frei * frei)) steine.splice(i, 1);
  }
  const lagen = w >= 4 && r() < 0.5, naben = [];
  mitten.forEach((cx, m) => {
    const wm = m ? -w0 : w0; naben.push({ x: cx, y: cy, r: 0.42, rad, w: wm });
    for (let i = 0; i < nS; i++) {
      const f = [0, 5, 1, 6, 4, 3, 7, 2][i % 8], st = { c: -1, r: -1, t: 'n', f, bonus: null, kar: { cx, cy, rad, a0: i / nS * TAU + m * 0.4, w: wm } };
      if (lagen && i % 2 === 0) { st.lagen = 2; st.fl = [f, (f + 3) % 8]; }
      steine.push(st);
    }
  });
  if (tore) for (let i = steine.length - 1; i >= 0; i--) if (steine[i].kar && tore.some(t => Math.hypot(t.x - steine[i].kar.cx, t.y - steine[i].kar.cy) < rad + 0.9)) steine.splice(i, 1);
  return naben.filter(N => steine.some(s => s.kar && s.kar.cx === N.x));
}
/* Magnetplatten liegen im freien Feld zwischen Mauer und Schlitten */
function magnetePlatz(steine, n, rnd, tore) {
  if (!n) return [];
  let vorn = L; for (const s of steine) { const y = s.kar ? s.kar.cy - s.kar.rad - KAR_H : OBEN - CH * (s.r + (s.ch || 1)); if (y < vorn) vorn = y; }
  const lo = PY + 3.0, hi = vorn - 1.3; if (hi - lo < 1.0) return [];
  const y = (lo + hi) / 2, aus = [];
  if (n === 1) aus.push({ x: [0, -2.3, 2.3][Math.floor(rnd() * 3)], y });
  else { const dy = Math.min(1.2, (hi - lo) / 2); aus.push({ x: -2.7, y: y + dy * 0.5 }, { x: 2.7, y: y - dy * 0.5 }); }
  return aus.filter(m => !(tore || []).some(t => Math.hypot(t.x - m.x, t.y - m.y) < 1.7));
}
/* Prallecken (ab Welt 2, zufällig, nie zu viele): goldene Keile hinten in den Ecken oder Nasen an der Bande – die Kugel prallt dort schräg ab */
const ECK_A = 1.4, ECK_D = 0.95, ECK_HH = 0.75;
function eckenPlatz(n, sp, steine, magnete, tore, versuch, tagArt) {
  if (KX.weltNr(n) < 2) return [];
  const r = zufall(n * 577 + versuch * 11 + (tagArt ? 77 : 3)); r(); const neu = sp.neu === 'ecken';
  if (!neu && r() > 0.42) return [];
  const box = steine.map(s => { if (s.kar) return { x: s.kar.cx, y: s.kar.cy, hw: s.kar.rad + 0.45, hh: s.kar.rad + 0.45 }; const cw = s.cw || 1, ch = s.ch || 1, amp = (s.pendel && s.pendel.amp) || 0; return { x: -W / 2 + CW * (s.c + cw / 2), y: OBEN - CH * (s.r + ch / 2), hw: CW * cw / 2 + amp, hh: CH * ch / 2 }; });
  const punkte = pk => { const a = []; for (let i = 0; i < 3; i++) { const p0 = pk[i], p1 = pk[(i + 1) % 3]; for (let k = 0; k < 6; k++) a.push([p0[0] + (p1[0] - p0[0]) * k / 6, p0[1] + (p1[1] - p0[1]) * k / 6]); } a.push([(pk[0][0] + pk[1][0] + pk[2][0]) / 3, (pk[0][1] + pk[1][1] + pk[2][1]) / 3]); return a; };
  const frei = (e, rand) => { const a = punkte(e.pk); return !a.some(([x, y]) => box.some(b => Math.abs(x - b.x) < b.hw + rand && Math.abs(y - b.y) < b.hh + rand) || (tore || []).some(t => Math.hypot(t.x - x, t.y - y) < 1.1) || magnete.some(m => Math.hypot(m.x - x, m.y - y) < 1.0)); };
  const hinten = s => ({ art: 'hinten', s, pk: [[s * W / 2, L - ECK_A], [s * (W / 2 - ECK_A), L], [s * W / 2, L]] });
  const nase = (s, y) => ({ art: 'nase', s, y, pk: [[s * W / 2, y - ECK_HH], [s * (W / 2 - ECK_D), y], [s * W / 2, y + ECK_HH]] });
  let vorn = L; for (const b of box) vorn = Math.min(vorn, b.y - b.hh);
  const lo = PY + 3.2 + ECK_HH, hi = vorn - 1.1 - ECK_HH, x = r(), wahl = neu ? 'beides' : x < 0.45 ? 'hinten' : x < 0.88 ? 'nase' : 'beides', aus = [];
  if (wahl !== 'nase') for (const s of [-1, 1]) { const e = hinten(s); if (frei(e, 0.04)) aus.push(e); }
  if (wahl !== 'hinten' && !sp.sinken && hi >= lo) {
    const y = lo + (hi - lo) * (0.25 + r() * 0.5);
    if (neu || r() < 0.45) { const dy = Math.min(0.9, (hi - lo) / 2); for (const s of [-1, 1]) { const e = nase(s, klemm(y + s * dy * (r() < 0.5 ? 1 : -1), lo, hi)); if (frei(e, 0.3)) aus.push(e); } }
    else { const e = nase(r() < 0.5 ? -1 : 1, y); if (frei(e, 0.3)) aus.push(e); }
  }
  return aus;
}
/* Endlos-Turm: Reihe für Reihe – je höher, desto kniffliger */
function endlosReihe(k, rnd) {
  const aus = [], f0 = ZEILENFARBE[k % ZEILENFARBE.length], voll = k % 4 === 3;
  const p = (a, b, m) => Math.min(m, a + k * b);
  for (let c = voll ? 0 : 1; c <= (voll ? 10 : 9); c++) {
    if (rnd() < 0.1) continue;
    const s = { c, r: 0, t: 'n', f: f0, bonus: null };
    const x = rnd();
    if (k > 14 && x < 0.05) s.t = 's';
    else if (x < p(0.06, 0.005, 0.28)) s.t = 'h';
    else if (rnd() < p(0.12, 0.007, 0.6)) { s.lagen = k > 30 && rnd() < 0.35 ? 3 : 2; s.fl = [f0, (f0 + 3) % 8, (f0 + 5) % 8].slice(0, s.lagen); }
    if (s.t === 'n' && !s.lagen) {
      if (k > 6 && rnd() < 0.05) s.ei = 'krabbler';
      else if (k > 18 && rnd() < 0.035) s.zuender = true;
      else if (k > 22 && rnd() < 0.03) s.extra = true;
      else if (rnd() < 0.05) s.bonus = ['breit', 'drei', 'langsam', 'netz', 'kanone', 'feuer', 'riese', 'korb', 'kleber', 'schmal', 'flink'][Math.floor(rnd() * 11)];
    }
    aus.push(s);
  }
  if (k > 10 && k % 9 === 0) { const s = aus.find(x => x.t === 'n' && !x.lagen && !x.ei && !x.zuender && !x.extra && !x.bonus && Math.abs(x.c - 5) <= 2); if (s) s.t = 't'; }
  return aus;
}
KX.endlosReihe = endlosReihe;
/* Probe-Kugel: jedes Level wird vorher vom Automaten durchgespielt – unlösbare oder zähe werden (ab Welt 3) neu gebaut; daraus kommt auch die Zeit für den dritten Stern */
const GEPRUEFT = new Map();
function geprueft(n, tagArt, schluessel) {
  const key = schluessel || n;
  if (GEPRUEFT.has(key)) return GEPRUEFT.get(key);
  let best = null;
  const versuche = KX.weltNr(n) <= 2 && !tagArt ? 1 : 8;
  for (let v = 0; v < versuche; v++) {
    const lv = levelBau(n, v, tagArt), grenze = lv.art === 'boss' ? 260 : 190;
    if (tagArt) Object.assign(lv, { id: key, tag: tagArt, name: 'Cristal del día', ereignis: null, neu: null });
    const r1 = simLv(lv, { max: 300 }), r2 = r1.sieg ? simLv(lv, { max: 300, saat: 4242 + v, wackel: 0.5 }) : r1;
    const r = { sieg: r1.sieg && r2.sieg, zeit: Math.max(r1.zeit, r2.zeit) };
    lv.par = Math.round(klemm(Math.max(r1.zeit, r2.zeit), 30, 260) * 1.5 / 5) * 5; lv._probe = r;   // großzügig: die langsamere Probe-Runde × 1,5
    if (r.sieg && r.zeit <= grenze) { best = lv; break; }
    if (!best || (r.sieg && (!best._probe.sieg || r.zeit < best._probe.zeit))) best = lv;
  }
  GEPRUEFT.set(key, best); return best;
}
/* ───── Baukasten: eigene Level. Jedes Feld: 0 = leer, sonst 1 + Sorte·8 + Farbe ───── */
KX.BAU_TYP = ['n', 'l2', 'l3', 'h', 'g', 's', 't', 'st', 'ei'];   // Edelstein, 2 Schichten, 3 Schichten, Marmor, Gold, Spreng, Truhe, Sternschnuppe, Käfer-Ei
KX.BAU_Z = 12;
KX.bauWert = (typ, f) => 1 + Math.max(0, KX.BAU_TYP.indexOf(typ)) * 8 + ((f | 0) % 8);
KX.bauFeld = v => { v = v | 0; return v ? { typ: KX.BAU_TYP[Math.floor((v - 1) / 8)] || 'n', f: (v - 1) % 8 } : null; };
KX.eigenLevel = (zellen, welt, name) => {
  const w = klemm(welt | 0 || 1, 1, WELTEN.length), steine = [];
  for (let r = 0; r < KX.BAU_Z; r++) for (let c = 0; c < 11; c++) {
    const F = KX.bauFeld(zellen[r * 11 + c]); if (!F) continue;
    const s = { c, r, t: 'n', f: F.f, bonus: null };
    if (F.typ === 'l2' || F.typ === 'l3') { s.lagen = F.typ === 'l2' ? 2 : 3; s.fl = [F.f, (F.f + 3) % 8, (F.f + 5) % 8].slice(0, s.lagen); }
    else if (F.typ === 'h' || F.typ === 'g' || F.typ === 's' || F.typ === 't') s.t = F.typ;
    else if (F.typ === 'st') s.extra = true; else if (F.typ === 'ei') s.ei = 'krabbler';
    steine.push(s);
  }
  const n = steine.filter(s => s.t === 'n' && !s.lagen && !s.extra && !s.ei).length;
  if (n >= 12) boniVerteilen(steine, n >= 30 ? ['drei', 'breit', 'langsam', 'feuer'] : ['drei', 'breit'], zufall(steine.length * 31 + 7));
  const ex = { truhe: steine.some(s => s.t === 't'), kaefer: steine.some(s => s.ei) };
  return { id: 'b', n: 1 + (w - 1) * 10, welt: w, art: 'normal', eigen: true, name: String(name || 'Mi nivel').slice(0, 24), steine, tore: null, sinken: 0, pool: ART_REIHE.slice(), par: 0, magnete: [], ecken: [], naben: [], ereignis: null, extras: Object.keys(ex).filter(k => ex[k]), zuendZeit: 24 };
};
KX.bauZaehlt = zellen => zellen.some(v => { const F = KX.bauFeld(v); return F && F.typ !== 'g'; });
/* Steine, an die die Kugel nie kommt (rundum hinter Gold eingemauert) – von vorn aus „fluten“, Gold hält auf */
KX.bauVersteckt = zellen => {
  const Z = KX.BAU_Z, gold = i => { const F = KX.bauFeld(zellen[i]); return F && F.typ === 'g'; }, da = new Array(11 * Z).fill(false), q = [];
  for (let c = 0; c < 11; c++) { const i = (Z - 1) * 11 + c; if (!gold(i)) { da[i] = true; q.push(i); } }
  while (q.length) { const i = q.pop(), r = Math.floor(i / 11), c = i % 11; for (const [rr, cc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) { if (rr < 0 || rr >= Z || cc < 0 || cc > 10) continue; const j = rr * 11 + cc; if (!da[j] && !gold(j)) { da[j] = true; q.push(j); } } }
  let n = 0; for (let i = 0; i < 11 * Z; i++) { const F = KX.bauFeld(zellen[i]); if (F && F.typ !== 'g' && !da[i]) n++; } return n;
};
/* Teilen-Code: „KB-…“ (Buchstaben, Zahlen, - und _) – Welt, Name und Felder, kurz gepackt */
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
KX.bauCode = (zellen, welt, name) => {
  const nm = Array.from(new TextEncoder().encode(String(name || '').slice(0, 24))).slice(0, 60), b = [1, klemm(welt | 0 || 1, 1, WELTEN.length), nm.length].concat(nm), N = 11 * KX.BAU_Z;
  for (let i = 0; i < N;) { const v = zellen[i] | 0; let k = 1; while (i + k < N && (zellen[i + k] | 0) === v && k < 255) k++; b.push(v, k); i += k; }
  let s = '';
  for (let j = 0; j < b.length; j += 3) { const n3 = (b[j] << 16) | ((b[j + 1] || 0) << 8) | (b[j + 2] || 0); s += B64[(n3 >> 18) & 63] + B64[(n3 >> 12) & 63] + (j + 1 < b.length ? B64[(n3 >> 6) & 63] : '') + (j + 2 < b.length ? B64[n3 & 63] : ''); }
  return 'KB-' + s;
};
KX.bauLies = code => {
  const m = /KB-([A-Za-z0-9_-]+)/.exec(String(code || '').replace(/\s+/g, '')); if (!m) return null;
  const b = []; let buf = 0, bits = 0;
  for (const ch of m[1]) { const v = B64.indexOf(ch); buf = ((buf << 6) | v) & 0xffffff; bits += 6; if (bits >= 8) { bits -= 8; b.push((buf >> bits) & 255); } }
  if (b[0] !== 1 || b.length < 5) return null;
  const welt = klemm(b[1] || 1, 1, WELTEN.length), nl = b[2] || 0; let name = '';
  try { name = new TextDecoder().decode(new Uint8Array(b.slice(3, 3 + nl))); } catch (e) { name = ''; }
  const N = 11 * KX.BAU_Z, z = []; let p = 3 + nl;
  while (p + 1 < b.length && z.length < N) { const v = b[p], k = b[p + 1]; p += 2; if (v > 1 + (KX.BAU_TYP.length - 1) * 8 + 7) return null; for (let i = 0; i < k && z.length < N; i++) z.push(v); }
  return z.length === N ? { zellen: z, welt, name } : null;
};

KX.level = function (id) {
  const S = KX.schatz(id);
  if (S) {
    const bild = BILDER[S.bild], steine = [];
    bild.forEach((z, r) => [...z].forEach((ch, c) => { if (ch !== '.') steine.push({ c, r, t: ch === 'g' ? 'g' : 'n', f: BUCHSTABE[ch] || 0, bonus: null }); }));
    return { id: S.id, n: S.nach, art: 'schatz', name: S.name, zeit: 40, steine, pool: [], par: 0, welt: S.welt };
  }
  if (KX.istTag(id)) return geprueft(KX.tagN(id), KX.tagArt(id), id);
  if (id === 'e') {
    const rnd = zufall(4711), steine = [];
    for (let k = 0; k < 5; k++) for (const s of endlosReihe(k, rnd)) { s.r = 4 - k; steine.push(s); }
    return { id: 'e', n: 25, welt: 3, art: 'normal', endlos: true, name: 'Torre sin fin', steine, pool: ART_REIHE.slice(), par: 0, magnete: [], ecken: [], extras: [], zuendZeit: 22 };
  }
  const n = klemm(Math.round(+id) || 1, 1, KX.LETZTES);
  return geprueft(n);
};

/* ───── Werkstatt: Ausbau mit Splittern, ohne Ende (Kosten steigen, Wirkung bleibt spürbar) ───── */
KX.WERK = [
  { id: 'ausbeute', sym: '◆', name: 'Más fragmentos', max: 0, k: [30, 1.55], text: L => L ? 'Cada piedra da ' + Math.round(L * 20) + ' % más fragmentos' : 'Cada piedra da más fragmentos', neu: L => '+' + Math.round((L + 1) * 20) + ' %' },
  { id: 'muehle', sym: '⚙', name: 'Molino de fragmentos', max: 0, k: [80, 1.6], text: L => L ? 'Recoge ' + KX.zahl(KX.muehle(L)) + ' fragmentos por minuto, incluso si no juegas' : 'Recoge fragmentos incluso si no juegas', neu: L => KX.zahl(KX.muehle(L + 1)) + ' por minuto' },
  { id: 'dauer', sym: '⏳', name: 'Potenciadores largos', max: 10, k: [50, 1.7], text: L => L ? 'Los potenciadores buenos duran ' + String(L * 1.5).replace('.', ',') + ' s más' : 'Los potenciadores buenos duran más', neu: L => '+' + String((L + 1) * 1.5).replace('.', ',') + ' s' },
  { id: 'glueck', sym: '🍀', name: 'Suerte de bonus', max: 10, k: [60, 1.75], text: () => 'Caen más potenciadores y menos maldiciones', neu: L => 'Nivel ' + (L + 1) },
  { id: 'kraft', sym: '💥', name: 'Fuerza de bola', max: 8, k: [90, 1.8], text: L => L ? 'El mármol tiene un ' + L * 10 + ' % de probabilidad de romperse al primer golpe' : 'El mármol a veces se rompe al primer golpe', neu: L => (L + 1) * 10 + ' %' },
  { id: 'kugel', sym: '●', name: 'Bola extra al inicio', max: 2, k: [400, 6], text: L => L ? 'Empiezas con ' + (3 + L) + ' bolas' : 'Empiezas con 3 bolas', neu: L => (4 + L) + ' bolas' },
];
KX.muehle = L => L ? Math.round(2 * L * Math.pow(1.13, L)) : 0;
KX.kosten = (w, L) => Math.round(w.k[0] * Math.pow(w.k[1], L));
/* „💡 Bester Kauf“: was am wenigsten kostet im Verhältnis zu dem, was es bringt */
KX.besterKauf = (werk, splitter) => {
  let best = null, bw = Infinity;
  for (const w of KX.WERK) {
    const L = werk[w.id] || 0; if (w.max && L >= w.max) continue;
    const g = { ausbeute: 1, muehle: 0.8, dauer: 1.25, glueck: 1.3, kraft: 1.4, kugel: 0.7 }[w.id] || 1;
    const k = KX.kosten(w, L) * g; if (k < bw) { bw = k; best = w; }
  }
  return best && { w: best, kosten: KX.kosten(best, werk[best.id] || 0), geht: splitter >= KX.kosten(best, werk[best.id] || 0) };
};
KX.splitterWert = (n, werk) => (1 + (n - 1) * 0.35) * (1 + 0.2 * ((werk && werk.ausbeute) || 0));

/* ───── eine Runde ───── */
class Partie {
  constructor(lv, o) {
    o = o || {}; this.lv = lv; this.o = o; this.rnd = zufall(o.saat != null ? o.saat : (String(lv.id).charCodeAt(0) * 131 + lv.n * 7919 + 5));
    this.relikte = new Set(o.relikte || []); this.R = i => this.relikte.has(i);
    this.tempoF = o.tempo || 1; this.werk = o.werk || {}; this.kg = KX.kugelKraft(o.kugel); this.sternN = 0;
    this.wert = lv.eigen ? 0 : KX.splitterWert(lv.n, this.werk) * (this.R(9) ? 1.25 : 1) * (1 + 0.25 * (this.kg.glanz || 0));
    this.schatz = lv.art === 'schatz'; this.istBoss = lv.art === 'boss'; this.decke = false;
    this.endlos = lv.endlos ? { reihen: 0, k: 5, rnd: zufall(4712), gefahr: PY + 3.1 } : null;
    let id = 0; this.nid = () => ++id;
    this.steine = lv.steine.map(s => this.steinAus(s, 0));
    this.tore = (lv.tore || []).map(t => ({ x: t.x, y: t.y }));
    this.sink = lv.sinken ? { alle: lv.sinken, t: 0, off: 0, ziel: 0 } : this.endlos ? { alle: 9, t: 0, off: 0, ziel: 0 } : null;
    this.knalle = [];
    this.leben = this.schatz ? 1 : 3 + (this.werk.kugel || 0); this.verloren = 0; this.zeit = 0; this.laeuft = false; this.treffer = 0; this.schwung = 0; this.splitter = 0;
    const st0 = 2 + (o.breiter || this.R(6) ? 1 : 0); this.pad = { x: 0, vx: 0, stufe: st0, w: STUFEN[st0] };
    this.kugeln = []; this.kapseln = []; this.schuesse = []; this.eff = {}; this.ev = []; this.fertig = null; this.ohne = 0; this.dropPause = 4; this.netz = this.R(4) && !this.schatz; this.kanoneT = 0; this.rest = lv.zeit || 0; this.kombi = 0; this.deckeWeg = false;
    /* Neues: Spezialschlag, Käfer, Juwelen, Magnetplatten, Ereignis, Aufträge */
    this.ladung = 0; this.spezial = KX.SPEZIAL[o.spezial] ? o.spezial : 'welle'; this.spezialN = 0; this.glut = false;
    this.kombiMax = 0; this.gefangen = 0; this.pechN = 0; this.kaeferN = 0; this.juwelN = 0; this.juwelAlle = 0; this.truhen = 0; this.zuenderOk = 0; this.deckeN = 0; this.multiMax = 1; this.ereignisN = 0;
    this.kaefer = []; this.juwelen = [];
    this.magnete = (lv.magnete || []).map((m, i) => ({ id: i, x: m.x, y: m.y, r: 2.3, st: 'aus', t: 3.2 + i * 2.7 }));
    this.naben = (lv.naben || []).map((N, i) => ({ id: i, x: N.x, y: N.y, r: N.r, rad: N.rad, w: N.w, a: 0 }));
    /* Prallecken: je schräge Kante die Richtung nach außen (weg vom Keil) */
    this.ecken = (lv.ecken || []).map((e, i) => {
      const pk = e.pk, cx = (pk[0][0] + pk[1][0] + pk[2][0]) / 3, cy = (pk[0][1] + pk[1][1] + pk[2][1]) / 3, paare = e.art === 'hinten' ? [[0, 1]] : [[0, 1], [1, 2]];
      const kanten = paare.map(([i0, i1]) => { const a = pk[i0], c = pk[i1], ex = c[0] - a[0], ey = c[1] - a[1], l = Math.hypot(ex, ey); let nx = -ey / l, ny = ex / l; if ((cx - a[0]) * nx + (cy - a[1]) * ny > 0) { nx = -nx; ny = -ny; } return { ax: a[0], ay: a[1], ex, ey, l2: l * l, nx, ny }; });
      return { id: i, art: e.art, s: e.s, y: e.y, pk, kanten, d: e.art === 'nase' ? Math.abs(Math.abs(pk[1][0]) - W / 2) : 0, hh: e.art === 'nase' ? (pk[2][1] - pk[0][1]) / 2 : 0 };
    });
    this.erg = lv.ereignis && !this.schatz ? { art: lv.ereignis, st: 'wartet', t: 0 } : null;
    this.auftr = KX.auftraege(lv).map(a => Object.assign({}, a, { fertig: false, weg: false }));
    if (lv.tag === 'gold') this.eff.gold = { t: null, fest: true };
    if (lv.tag === 'riese') this.eff.riese = { t: null, fest: true };
    if (lv.tag === 'dunkel') this.eff.dunkel = { t: null, fest: true };
    this.neueKugel();
    this.startN = this.breakbar();
    if (this.istBoss) this.bossBauen();
  }
  /* ein Stein aus dem Bauplan (yOff: für Reihen, die im Endlos-Turm hinten dazukommen) */
  steinAus(s, yOff) {
    const kar = s.kar ? Object.assign({}, s.kar) : null, cw = s.cw || 1, ch = s.ch || 1, lagen = s.t === 'n' ? (s.lagen || 1) : 1;
    const x = kar ? kar.cx + Math.cos(kar.a0) * kar.rad : -W / 2 + CW * (s.c + cw / 2), y = kar ? kar.cy + Math.sin(kar.a0) * kar.rad : OBEN - CH * (s.r + ch / 2) + (yOff || 0);
    const hp = s.t === 'h' ? 2 : s.t === 't' ? 3 : s.t === 'g' || s.t === 'r' ? 1e9 : lagen, zz = (this.lv.zuendZeit || 24) * (this.R(8) ? 1.5 : 1);
    const st = { c: s.c, r: s.r, t: s.t, f: s.f, fl: s.fl || null, bonus: s.bonus, x, y, x0: x, yb: y, w: kar ? KAR_W : CW * cw - (CW - SW), h: kar ? KAR_H : CH * ch - (CH - SH), cw, ch, lagen, hp, max: hp, pendel: s.pendel || null, kar, a: kar ? kar.a0 : 0, lebt: true, id: this.nid(),
      extra: !!s.extra, kette: s.kette || 0, panzer: !!s.panzer, schutz: s.panzer ? 2 : 0, ei: s.ei || null, zuend: s.zuender ? { t: zz, max: zz } : null };
    if (st.pendel) st.x = x + st.pendel.amp * Math.sin(st.pendel.ph);
    return st;
  }
  e(a, x) { const o = x || {}; o.a = a; this.ev.push(o); return o; }
  neueKugel() { const b = { id: this.nid(), x: this.pad.x, y: PY + PH / 2 + R + 0.01, vx: 0, vy: 0, klebt: 0, kt: 0, torT: 0, neu: true }; this.kugeln.push(b); return b; }
  /* gleichmäßiges Tempo: gleich von Anfang an flott, wird nur noch sanft schneller (höchstens +10 %); nach einer verlorenen Kugel wieder ruhiger */
  tempo() {
    let v = (this.schatz ? 11.6 : 11.0) * this.tempoF * (1 + Math.min(0.1, this.schwung * 0.0025));
    if (this.endlos) v *= 1 + Math.min(0.22, this.endlos.reihen * 0.0025);   // im Endlos-Turm wird es mit jedem Stockwerk etwas flotter
    if (this.eff.langsam) v *= 0.8; if (this.eff.flink) v *= 1.16; if (this.kg.eis) v *= 1 - 0.08 * this.kg.eis; return v;
  }
  gutDauer(art) { const B = KX.BONI[art]; return B.gut ? B.dauer + (this.werk.dauer || 0) * 1.5 : B.dauer * (this.R(2) ? 0.5 : 1); }
  zaehlt(s) { return s.lebt && s.t !== 'g' && s.t !== 'r' && !s.ring && !s.schild; }
  breakbar() { let n = 0; for (const s of this.steine) if (this.zaehlt(s)) n++; return n; }
  kugelR() { return this.eff.riese ? R * 1.75 : R; }
  /* Splitter: Kombo (Treffer ohne Schlitten dazwischen) und Goldrausch machen mehr daraus */
  kf() { return 1 + Math.min(20, Math.max(0, this.kombi - 1)) * 0.08 * (this.R(3) ? 1.5 : 1); }
  gib(w) { const x = w * (this.eff.gold ? 3 : 1); this.splitter += x; return x; }
  lade(n) { if (this.schatz) return; const vor = this.ladung; this.ladung = Math.min(100, this.ladung + n * (this.R(5) ? 1.25 : 1)); if (vor < 100 && this.ladung >= 100) this.e('voll'); }
  vorn() { let v = L - 1; for (const s of this.steine) if (s.lebt && !s.ring && !s.schild) v = Math.min(v, s.y - s.h / 2); return v; }

  /* ein Takt: ein = { ziel: Schlitten-x (Welt) oder undefined, los: Kugel losschicken, spezial: Spezialschlag } */
  schritt(dt, ein) {
    if (this.fertig) return; ein = ein || {};
    const P = this.pad;
    for (const k of Object.keys(this.eff)) { const e = this.eff[k]; if (e.t == null) continue; e.t -= dt; if (e.t <= 0) this.effAus(k); }
    const gdt = dt * (this.eff.zeitlupe ? 0.5 : 1);   // Zeitlupe: alles außer dem Schlitten halb so schnell
    /* Schlitten */
    const halb = P.w / 2, ziel = klemm(ein.ziel == null ? P.x : ein.ziel, -W / 2 + halb + 0.04, W / 2 - halb - 0.04), alt = P.x;
    if (this.eff.rutsch || this.eff.frost) { P.vx += (ziel - P.x) * 34 * dt; P.vx *= Math.exp(-1.7 * dt); P.x = klemm(P.x + P.vx * dt, -W / 2 + halb, W / 2 - halb); if (Math.abs(P.x) >= W / 2 - halb - 0.001) P.vx *= -0.3; }
    else { const mx = (this.eff.zaeh ? 5 : 70) * dt; P.x += klemm(ziel - P.x, -mx, mx); P.vx = (P.x - alt) / Math.max(dt, 1e-4); }
    P.w += (STUFEN[P.stufe] - P.w) * Math.min(1, dt * 9);
    P.x = klemm(P.x, -W / 2 + P.w / 2, W / 2 - P.w / 2);
    if (ein.los) this.los();
    if (ein.spezial) this.spezialLos();
    /* Kugeln, die am Schlitten kleben, wandern mit – der Kleber lässt nach 2,5 Sek. von selbst los */
    for (const b of this.kugeln) if (b.klebt != null) {
      b.klebt = klemm(b.klebt, -P.w / 2 + 0.1, P.w / 2 - 0.1); b.x = P.x + b.klebt; b.y = PY + PH / 2 + R + 0.01; b.kt += dt;
      if ((this.laeuft && b.kt > 2.5) || (this.schatz && b.kt > 0.6)) this.los();
    }
    if (this.laeuft) { this.zeit += dt; this.bewege(gdt); if (this.schatz) { this.rest -= dt; if (this.rest <= 0) { this.rest = 0; this.ende(true); return; } } }
    /* in kleinen Schritten rechnen, damit die Kugel nie durch einen Stein „durchtunnelt“ */
    const v = this.tempo(), n = Math.max(1, Math.ceil(v * gdt / (R * 0.5)));
    for (let i = 0; i < n && !this.fertig; i++) this.kugelSchritt(gdt / n, v);
    if (this.fertig) return;
    this.kugelnWeg(); if (this.fertig) return;
    this.multiMax = Math.max(this.multiMax, this.kugeln.length);
    this.kapselSchritt(gdt); this.juwelSchritt(gdt); this.kaeferSchritt(gdt); this.schussSchritt(gdt); this.knallSchritt(gdt); if (this.boss) this.bossSchritt(gdt);
    if (this.laeuft) { this.zuendSchritt(gdt); this.magnetSchritt(gdt); this.ergSchritt(dt); }
    this.ohne += dt; this.dropPause -= dt; this.zielPause = (this.zielPause || 0) - dt;
    this.zielHilfe(); this.auftrPruefen();
    if (this.fertig) return;
    if (this.endlos) this.endlosSchritt(dt);
    else if (!this.istBoss && this.breakbar() === 0) this.ende(true);
  }
  /* wandernde Reihen und eine Mauer, die näher rückt */
  bewege(dt) {
    const S = this.sink;
    if (S) {
      if (!this.endlos) {
        S.t += dt;
        if (S.t >= S.alle) {
          S.t = 0; let vorn = Infinity; for (const s of this.steine) if (s.lebt && !s.schild) vorn = Math.min(vorn, s.yb - S.ziel - s.h / 2);
          if (vorn - CH > 6.4) { S.ziel += CH; this.e('sinkt'); }
        }
      }
      if (S.off < S.ziel) S.off = Math.min(S.ziel, S.off + dt * 1.1);
    }
    for (const N of this.naben) N.a = N.w * this.zeit;
    for (const s of this.steine) {
      if (!s.lebt) continue;
      if (s.kar) { const a = s.kar.a0 + s.kar.w * this.zeit; s.x = s.kar.cx + Math.cos(a) * s.kar.rad; s.y = s.kar.cy + Math.sin(a) * s.kar.rad; s.a = a; continue; }
      if (s.pendel) s.x = s.x0 + s.pendel.amp * Math.sin(s.pendel.w * (this.boss ? this.boss.t : this.zeit) + s.pendel.ph);
      if (S && !s.schild) s.y = s.yb - S.off;
    }
  }
  los() {
    const P = this.pad; const erste = !this.laeuft;
    for (const b of this.kugeln) {
      if (b.klebt == null) continue;
      let a = klemm(b.klebt / (P.w / 2), -1, 1) * 0.95;
      if (Math.abs(b.klebt) < 0.06) a = (this.rnd() < 0.5 ? -1 : 1) * (0.16 + this.rnd() * 0.14);
      const v = this.tempo(); b.vx = Math.sin(a) * v; b.vy = Math.cos(a) * v; b.klebt = null; b.kt = 0;
      if (b.neu && this.R(0) && !this.schatz) this.eff.feuer = { t: Math.max(3, this.eff.feuer && this.eff.feuer.t || 0) };   // Bernstein-Amulett
      b.neu = false;
      this.e('los', { x: b.x, y: b.y });
    }
    this.laeuft = true; if (erste) this.ohne = 0;
  }
  /* gegen Endlos-Schleifen: Gold, Marmor und Wände sind nicht ganz glatt – trifft die Kugel lange nichts, prallt sie ein klein wenig anders ab (kein Lenken zum Ziel) */
  wackel(b, w) { if (this.ohne < 3) return; const a = Math.atan2(b.vx, b.vy) + (this.rnd() - 0.5) * 2 * w * Math.min(1, this.ohne / 8), v = Math.hypot(b.vx, b.vy); b.vx = Math.sin(a) * v; b.vy = Math.cos(a) * v; this.steil(b); }
  steil(b) { const s = Math.hypot(b.vx, b.vy) || 1, m = s * 0.36; if (Math.abs(b.vy) < m) { b.vy = (b.vy < 0 ? -1 : 1) * m; b.vx = (b.vx < 0 ? -1 : 1) * Math.sqrt(Math.max(0, s * s - m * m)); } }
  kugelSchritt(h, v) {
    const P = this.pad, feuer = !!this.eff.feuer || this.schatz, rb = this.kugelR();
    for (const b of this.kugeln) {
      if (b.klebt != null) continue;
      const s = Math.hypot(b.vx, b.vy); if (s > 0) { b.vx *= v / s; b.vy *= v / s; }
      /* gelenkt wird nur sichtbar: mit dem Zielturbo (die Kugel leuchtet türkis) oder von einer eingeschalteten Magnetplatte */
      if (this.eff.ziel && b.vy > 0) this.lenke(b, h);
      for (const m of this.magnete) {
        if (m.st !== 'an') continue;
        const dx = m.x - b.x, dy = m.y - b.y, d = Math.hypot(dx, dy);
        if (d < m.r && d > 0.12) { const a = 13 * (1 - d / m.r) + 2; b.vx += dx / d * a * h; b.vy += dy / d * a * h; }
      }
      if (this.eff.sog && b.vy < 0 && b.y > PY + 0.6) b.vx += klemm((P.x - b.x) * 2.6, -7.5, 7.5) * h;
      b.x += b.vx * h; b.y += b.vy * h;
      if (b.x < -W / 2 + rb) { b.x = -W / 2 + rb; b.vx = Math.abs(b.vx); this.wackel(b, 0.08); this.e('wand', { x: b.x, y: b.y }); }
      else if (b.x > W / 2 - rb) { b.x = W / 2 - rb; b.vx = -Math.abs(b.vx); this.wackel(b, 0.08); this.e('wand', { x: b.x, y: b.y }); }
      if (b.y > L - rb) {
        b.y = L - rb; b.vy = -Math.abs(b.vy); this.steil(b); this.wackel(b, 0.12); this.e('wand', { x: b.x, y: b.y });
      }
      /* Prallecken: an der schrägen Kante abprallen (an der Spitze wie an einer runden Ecke) */
      if (b.eckT > 0) b.eckT -= h;
      for (const E of this.ecken) for (const K of E.kanten) {
        const t = ((b.x - K.ax) * K.ex + (b.y - K.ay) * K.ey) / K.l2; let nx = K.nx, ny = K.ny, tief;
        if (t > 0 && t < 1) { const sd = (b.x - K.ax) * nx + (b.y - K.ay) * ny; if (sd >= rb || sd < -0.7) continue; tief = rb - sd; }
        else { const qx = K.ax + K.ex * klemm(t, 0, 1), qy = K.ay + K.ey * klemm(t, 0, 1), dx = b.x - qx, dy = b.y - qy, d = Math.hypot(dx, dy); if (d >= rb) continue; if (d > 1e-6 && dx * nx + dy * ny > 0) { nx = dx / d; ny = dy / d; } tief = rb - d; }
        b.x += nx * tief; b.y += ny * tief;
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) { b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; this.steil(b); if (!(b.eckT > 0)) { b.eckT = 0.15; this.e('ecke', { id: E.id, x: b.x - nx * rb, y: b.y - ny * rb }); } }
      }
      /* Karussell-Nabe: rund, aus Gold */
      for (const N of this.naben) {
        const dx = b.x - N.x, dy = b.y - N.y, d = Math.hypot(dx, dy); if (d >= N.r + rb) continue;
        const nx = d > 1e-6 ? dx / d : 0, ny = d > 1e-6 ? dy / d : 1; b.x = N.x + nx * (N.r + rb); b.y = N.y + ny * (N.r + rb);
        const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; this.e('nabe', { id: N.id, x: N.x + nx * N.r, y: N.y + ny * N.r }); }
        this.steil(b); this.wackel(b, 0.16);
      }
      /* Tore: hinein – und am anderen wieder heraus */
      if (this.tore.length === 2) {
        if (b.torT > 0) b.torT -= h;
        else for (let k = 0; k < 2; k++) {
          const T0 = this.tore[k]; if (Math.hypot(b.x - T0.x, b.y - T0.y) > 0.38) continue;
          const Z = this.tore[1 - k], sv = Math.hypot(b.vx, b.vy) || 1; this.wackel(b, 0.35); b.x = Z.x + b.vx / sv * 0.45; b.y = Z.y + b.vy / sv * 0.45; b.torT = 0.4;
          this.e('tor', { x: T0.x, y: T0.y, zx: Z.x, zy: Z.y }); break;
        }
      }
      /* Schlitten: großzügig – knapp daneben zählt noch (unsichtbar ein Stück breiter und tiefer) */
      if (b.vy < 0 && b.y - rb <= PY + PH / 2 && b.y >= PY - PH / 2 - 0.12 && Math.abs(b.x - P.x) <= P.w / 2 + rb * 0.9 + 0.14) {
        const u = klemm((b.x - P.x) / (P.w / 2 + rb), -1, 1), dreh = klemm(P.vx * 0.012, -0.17, 0.17); let a = u * 1.06 + dreh;
        if (Math.abs(a) < 0.09) a = (a < 0 || (a === 0 && b.x < 0) ? -1 : 1) * 0.09;   // nie ganz senkrecht – sonst pendelt die Kugel ewig an derselben Stelle
        b.vx = Math.sin(a) * v; b.vy = Math.cos(a) * v; b.y = PY + PH / 2 + rb; this.steil(b); this.kombi = 0;
        if (this.eff.kleber && !this.schatz) { b.klebt = b.x - P.x; b.kt = 0; b.vx = b.vy = 0; if (--this.eff.kleber.n <= 0) this.effAus('kleber'); this.e('klebt', { x: b.x, y: b.y }); }
        else this.e('schlitten', { x: b.x, y: b.y, u });
        continue;
      }
      if (this.netz && b.vy < 0 && b.y - rb <= 0.32) { b.vy = Math.abs(b.vy); this.steil(b); this.netz = false; this.e('netz', { x: b.x, y: b.y }); }
      /* Käfer: die Kugel zerdrückt sie im Vorbeiflug */
      for (const K of this.kaefer) if (K.t > 0.8 && Math.hypot(b.x - K.x, b.y - K.y) < rb + 0.32) { this.kaeferWeg(K, 'kugel'); break; }   // frisch geschlüpft: erst kurz sichtbar werden lassen
      /* Steine: der tiefste Treffer zählt */
      let best = null, bt = 0, bnx = 0, bny = 0;
      for (const st of this.steine) {
        if (!st.lebt || Math.abs(b.x - st.x) > st.w / 2 + rb || Math.abs(b.y - st.y) > st.h / 2 + rb) continue;
        const cx = klemm(b.x, st.x - st.w / 2, st.x + st.w / 2), cy = klemm(b.y, st.y - st.h / 2, st.y + st.h / 2);
        let dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy);
        if (d >= rb) continue;
        if (d < 1e-6) { const sv = Math.hypot(b.vx, b.vy) || 1; dx = -b.vx / sv; dy = -b.vy / sv; d = 0; } else { dx /= d; dy /= d; }
        const tief = rb - d; if (tief > bt) { bt = tief; best = st; bnx = dx; bny = dy; }
      }
      if (best) {
        const glut = this.glut && best.t !== 'g' && best.t !== 'r' && !feuer;
        const durch = (feuer || glut) && best.t !== 'g' && best.t !== 'r';
        if (glut) { this.glut = false; this.e('glutweg', { x: best.x, y: best.y }); }
        if (!durch) {
          b.x += bnx * bt; b.y += bny * bt;
          const vn = b.vx * bnx + b.vy * bny; if (vn < 0) { b.vx -= 2 * vn * bnx; b.vy -= 2 * vn * bny; }
          this.steil(b); if (best.t === 'g' || best.t === 'r') this.wackel(b, 0.16);
        }
        /* Schild-Stein: vorn ein Goldschild – von vorn zweimal treffen (dann fällt es ab), von hinten oder der Seite geht er sofort */
        if (!durch && best.schutz > 0 && bny < -0.45) this.schildTreffer(best);
        else this.schaden(best, durch ? 99 : 1, b);
        if (best.t !== 'g' && best.t !== 'r') this.kugelKraefte(best, b);
      }
      if (this.boss && this.boss.hp > 0) {
        const B = this.boss, dx = b.x - B.x, dy = b.y - B.y, d = Math.hypot(dx, dy);
        if (d < B.r + rb) {
          const nx = dx / (d || 1), ny = dy / (d || 1); b.x = B.x + nx * (B.r + rb); b.y = B.y + ny * (B.r + rb);
          const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; } this.steil(b);
          this.bossTreffer(b);
        }
      }
    }
  }
  lenke(b, h) {
    let z = null, zd = Infinity;
    for (const s of this.steine) if (this.zaehlt(s)) { const d = Math.hypot(s.x - b.x, s.y - b.y); if (d < zd && s.y > b.y) { zd = d; z = s; } }
    if (!z && this.boss && this.boss.hp > 0 && this.boss.y > b.y) z = this.boss;
    this.zielS = z; if (!z) return;
    /* liegt Gold im Weg, hilft Ziehen nichts – dann fliegt sie frei */
    for (const g of this.steine) if (g.lebt && (g.t === 'g' || g.t === 'r')) {
      const vx = z.x - b.x, vy = z.y - b.y, l2 = vx * vx + vy * vy || 1, t = klemm(((g.x - b.x) * vx + (g.y - b.y) * vy) / l2, 0, 1);
      if (Math.hypot(b.x + vx * t - g.x, b.y + vy * t - g.y) < 0.62) return;
    }
    const a = Math.atan2(b.vx, b.vy), soll = Math.atan2(z.x - b.x, z.y - b.y); let d = soll - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    const na = a + klemm(d, -2.4 * h, 2.4 * h), v = Math.hypot(b.vx, b.vy); b.vx = Math.sin(na) * v; b.vy = Math.cos(na) * v;
  }
  /* Kräfte der Sammel-Kugeln nach einem Treffer: Funke springt weiter, Sternkugel schickt eine Extra-Kugel */
  kugelKraefte(s, b) {
    const K = this.kg;
    if (K.funke && this.rnd() < 0.16 * K.funke) {
      const nah = this.steine.filter(o => o !== s && this.zaehlt(o) && Math.hypot(o.x - s.x, o.y - s.y) < 2.3);
      if (nah.length) { const z = nah[Math.floor(this.rnd() * nah.length)]; this.e('funke', { x: s.x, y: s.y, zx: z.x, zy: z.y }); if (z.schutz > 0) this.schildTreffer(z); else this.schaden(z, 1); }
    }
    if (K.stern && ++this.sternN >= Math.round(30 / K.stern)) {
      this.sternN = 0;
      if (this.kugeln.length < 9) { const a = (this.rnd() < 0.5 ? -1 : 1) * (0.35 + this.rnd() * 0.3), v = this.tempo(); this.kugeln.push({ id: this.nid(), x: s.x, y: s.y - s.h / 2 - R - 0.02, vx: Math.sin(a) * v, vy: -Math.cos(a) * v, klebt: null, kt: 0, torT: 0 }); this.e('extra', { x: s.x, y: s.y, stern: true }); }
    }
  }
  /* wird lange nichts getroffen (oder sind nur noch wenige Steine da), lässt ein Stein einen Zielturbo fallen – sichtbar, zum Fangen */
  zielHilfe() {
    if (!this.laeuft || this.istBoss || this.schatz || this.endlos || this.eff.ziel || this.zielPause > 0 || this.kapseln.some(k => k.art === 'ziel')) return;
    if (this.ohne < (this.breakbar() <= 5 ? 6 : 12)) return;
    let q = null; for (const s of this.steine) if (this.zaehlt(s) && (!q || s.y < q.y)) q = s;
    if (!q) return;
    this.kapseln.push({ id: this.nid(), x: q.x, y: q.y - q.h / 2, art: 'ziel', gut: 1, vy: 2.5 }); this.zielPause = 18; this.e('kapsel', { art: 'ziel', x: q.x, y: q.y });
  }
  schaden(s, d, b) {
    if (s.t === 'g' || s.t === 'r') { this.e('gold', { s, x: s.x, y: s.y }); return; }
    if (s.t === 'h' && d < 99 && s.hp === 2 && this.rnd() < (this.werk.kraft || 0) * 0.1) d = 2;
    if (b && this.kg.eisen && (s.t === 'h' || s.t === 't') && d < 2) d = 2;                     // Eisenkugel
    if (b && this.kg.lava && d < 99 && s.hp > d && this.rnd() < 0.1 * this.kg.lava) { d = 99; this.e('lava', { x: s.x, y: s.y }); }   // Lavakugel
    const vor = s.hp; s.hp -= d; this.ohne = 0;
    if (s.hp > 0) {
      if (s.lagen > 1) { this.treffer++; this.schwung++; this.kombi++; this.kombiMax = Math.max(this.kombiMax, this.kombi); const wert = this.gib(this.wert * (vor - s.hp) * (this.schatz ? 2 : 1) * this.kf()); this.lade(4); this.e('lage', { s, x: s.x, y: s.y, wert, kombi: this.kombi, vx: b ? b.vx : 0, vy: b ? b.vy : 1, unten: s.lagen - vor }); this.glutCheck(); return; }
      this.lade(2); this.e('riss', { s, x: s.x, y: s.y }); return;
    }
    s.lebt = false; s.tot = this.zeit; this.treffer++; this.schwung++; this.kombi++; this.kombiMax = Math.max(this.kombiMax, this.kombi);
    const wert = this.gib(this.wert * (s.t === 'h' ? 2 : s.t === 't' ? 4 : Math.max(1, vor)) * (this.schatz ? 2 : 1) * this.kf()); this.lade(6);
    this.e('kaputt', { s, x: s.x, y: s.y, wert, kombi: this.kombi, vx: b ? b.vx : 0, vy: b ? b.vy : 1, unten: s.lagen - Math.max(1, vor) });
    this.glutCheck();
    if (s.t === 's') this.knalle.push({ x: s.x, y: s.y, t: 0.11 });
    /* Glutstein rechtzeitig getroffen: er zündet und reißt die Nachbarn mit */
    if (s.zuend && s.zuend.t > 0) { this.zuenderOk++; this.gib(this.wert * 4); this.knalle.push({ x: s.x, y: s.y, t: 0.09 }); this.e('zuendok', { x: s.x, y: s.y }); s.zuend = null; }
    /* Truhe: es regnet Juwelen – fang sie mit dem Schlitten */
    if (s.t === 't') { this.truhen++; this.juwelRegen(s.x, s.y, 8, 1.6); this.e('truhe', { x: s.x, y: s.y }); }
    /* Käfer-Ei: ein Käfer schlüpft */
    if (s.ei) { const art = s.ei; s.ei = null; this.kaeferNeu(art, s.x, s.y - s.h / 2 - 0.15); }
    /* Sternschnuppe: aus dem Stein fliegt eine Extra-Kugel */
    if (s.extra && this.kugeln.length < 9) {
      const a = (this.rnd() < 0.5 ? -1 : 1) * (0.35 + this.rnd() * 0.3), v = this.tempo(), c = { id: this.nid(), x: s.x, y: s.y - s.h / 2 - R - 0.02, vx: Math.sin(a) * v, vy: -Math.cos(a) * v, klebt: null, kt: 0, torT: 0 };
      this.kugeln.push(c); this.e('extra', { x: s.x, y: s.y });
    }
    /* verbundene Kristalle: der Partner zerspringt mit */
    if (s.kette) { const o = this.steine.find(x => x !== s && x.lebt && x.kette === s.kette); if (o) { this.e('kette', { x: s.x, y: s.y, zx: o.x, zy: o.y, n: s.kette }); this.schaden(o, 99); } }
    /* Schalter: sind beide getroffen, klappt der Gold-Riegel weg */
    if (s.t === 'x') {
      const offen = !this.steine.some(x => x.lebt && x.t === 'x');
      this.e('schalter', { x: s.x, y: s.y, offen });
      if (offen) for (const r of this.steine) if (r.lebt && r.t === 'r') { r.lebt = false; this.e('riegelweg', { s: r, x: r.x, y: r.y }); }
    }
    let art = s.bonus;
    if (!art && !this.schatz && !s.ring && !s.schild && this.dropPause <= 0 && this.kapseln.length < 2 && this.lv.pool.length && this.rnd() < 0.045 + (this.werk.glueck || 0) * 0.006) art = this.zieh();
    if (!art && (s.ring || s.schild) && this.rnd() < 0.12) art = this.rnd() < 0.5 ? 'drei' : 'breit';
    if (art) { this.kapseln.push({ id: this.nid(), x: s.x, y: s.y, art, gut: KX.BONI[art].gut, vy: 2.5 }); this.dropPause = 6; this.e('kapsel', { art, x: s.x, y: s.y }); }
  }
  /* alle 10 Treffer am Stück (ohne Schlitten dazwischen) glüht die Kugel auf – der nächste Stein zerspringt ganz */
  glutCheck() { if (this.kombi >= 10 && this.kombi % 10 === 0 && !this.schatz) { this.glut = true; this.e('glut', { kombi: this.kombi }); } }
  schildTreffer(s) { s.schutz--; this.ohne = 0; this.lade(2); this.e('schild', { s, x: s.x, y: s.y, weg: s.schutz <= 0 }); }
  /* Sprengkristall: reißt alle Nachbarn mit – liegen weitere daneben, gibt es eine Kettenreaktion */
  knallSchritt(dt) {
    for (const k of this.knalle.slice()) {
      k.t -= dt; if (k.t > 0) continue;
      this.knalle.splice(this.knalle.indexOf(k), 1); this.e('spreng', { x: k.x, y: k.y });
      for (const s of this.steine) if (s.lebt && s.t !== 'g' && s.t !== 'r' && !s.schild && Math.abs(s.x - k.x) - s.w / 2 < 1.12 && Math.abs(s.y - k.y) - s.h / 2 < 0.66) this.schaden(s, 99);
    }
  }
  zieh() {
    const g = this.werk.glueck || 0; let summe = 0; const l = this.lv.pool.map(a => { const B = KX.BONI[a]; const w = B.w * (B.gut ? 1 + g * 0.06 : Math.max(0.3, 1 - g * 0.07)); summe += w; return [a, w]; });
    let x = this.rnd() * summe; for (const [a, w] of l) { x -= w; if (x <= 0) return a; } return l[0][0];
  }
  /* hält Teile, Juwelen und Käfer aus den Nasen an der Bande heraus; true = wurde verschoben */
  eckeX(o, r) {
    let weg = false;
    for (const E of this.ecken) {
      if (E.art !== 'nase') continue; const dy = Math.abs(o.y - E.y); if (dy >= E.hh + r) continue;
      const tief = E.d * Math.max(0, 1 - Math.max(0, dy - r * 0.5) / E.hh) + r, grenze = E.s * (W / 2 - tief);
      if (E.s < 0 ? o.x < grenze : o.x > grenze) { o.x = grenze; weg = true; }
    }
    return weg;
  }
  kapselSchritt(dt) {
    const P = this.pad, lang = this.R(1) ? 0.75 : 1;
    for (const k of this.kapseln.slice()) {
      k.vy = Math.min(4.2 * lang, k.vy + 0.7 * dt * lang); k.y -= k.vy * dt; this.eckeX(k, 0.32);
      if (this.eff.korb && k.gut) k.x += klemm(P.x - k.x, -3 * dt, 3 * dt);
      if (this.eff.sog) { if (k.gut) k.x += klemm(P.x - k.x, -4.5 * dt, 4.5 * dt); else if (Math.abs(k.x - P.x) < P.w / 2 + 2.2 && k.y < PY + 5) k.x = klemm(k.x + (k.x >= P.x ? 1 : -1) * 4 * dt, -W / 2 + 0.35, W / 2 - 0.35); }
      if (Math.abs(k.x - P.x) <= P.w / 2 + 0.32 && k.y <= PY + 0.48 && k.y >= PY - 0.5) { this.kapseln.splice(this.kapseln.indexOf(k), 1); this.nimm(k.art, k); }
      else if (k.y < -0.7) { this.kapseln.splice(this.kapseln.indexOf(k), 1); this.e('kapselweg', { k }); }
    }
  }
  nimm(art, k) {
    const B = KX.BONI[art], P = this.pad;
    if (B.gut) { this.gefangen++; for (const p of ['schmal', 'flink', 'rutsch', 'zaeh', 'frost']) if (this.eff[p]) this.effAus(p, true); } else this.pechN++;
    if (B.gut && this.deckeWeg) { this.deckeWeg = false; P.stufe = Math.min(4, P.stufe + 1); }
    switch (art) {
      case 'breit': P.stufe = Math.min(4, P.stufe + 1); break;
      case 'schmal': { const um = P.stufe > 0 ? 1 : 0; P.stufe -= um; this.eff.schmal = { t: this.gutDauer(art), um }; break; }
      case 'langsam': delete this.eff.flink; this.eff.langsam = { t: this.gutDauer(art) }; break;
      case 'flink': delete this.eff.langsam; this.eff.flink = { t: this.gutDauer(art) }; break;
      case 'drei': {
        if (!this.kugeln.some(b => b.klebt == null)) this.los();
        const neu = [];
        for (const b of this.kugeln) { if (b.klebt != null) continue; for (const w of [-0.42, 0.42]) { if (this.kugeln.length + neu.length >= 9) break; const a = Math.atan2(b.vx, b.vy) + w, v = Math.hypot(b.vx, b.vy); const c = { id: this.nid(), x: b.x, y: b.y, vx: Math.sin(a) * v, vy: Math.cos(a) * v, klebt: null, kt: 0, torT: 0 }; this.steil(c); neu.push(c); } }
        this.kugeln.push(...neu); break;
      }
      case 'kleber': this.eff.kleber = { t: this.gutDauer(art), n: 6 }; break;
      case 'feuer': this.eff.feuer = { t: this.gutDauer(art) }; break;
      case 'kanone': this.eff.kanone = { t: this.gutDauer(art) }; this.kanoneT = 0; break;
      case 'netz': this.netz = true; break;
      case 'leben': this.leben = Math.min(7, this.leben + 1); break;
      case 'rutsch': this.eff.rutsch = { t: this.gutDauer(art) }; P.vx = 0; break;
      case 'frost': this.eff.frost = { t: this.gutDauer(art) }; P.vx = 0; break;
      case 'zaeh': this.eff.zaeh = { t: this.gutDauer(art) }; break;
      case 'ziel': this.eff.ziel = { t: this.gutDauer(art) }; break;
      case 'riese': if (!(this.eff.riese && this.eff.riese.fest)) this.eff.riese = { t: this.gutDauer(art) }; break;
      case 'korb': this.eff.korb = { t: this.gutDauer(art) }; break;
    }
    this.e('bonus', { art, gut: B.gut, x: k ? k.x : P.x, y: PY });
  }
  effAus(k, still) {
    const e = this.eff[k]; if (!e) return; delete this.eff[k]; if (k === 'ziel') this.zielS = null;
    if (k === 'schmal') this.pad.stufe = Math.min(4, this.pad.stufe + (e.um || 0));
    if (k === 'kleber') for (const b of this.kugeln) if (b.klebt != null && this.laeuft) b.kt = 9;   // klebende Kugeln fliegen gleich los
    if (!still) this.e('effaus', { art: k });
  }
  schussSchritt(dt) {
    if (this.eff.kanone) { this.kanoneT -= dt; if (this.kanoneT <= 0) { this.kanoneT = 0.42; const P = this.pad; for (const s of [-1, 1]) this.schuesse.push({ id: this.nid(), x: P.x + s * (P.w / 2 - 0.22), y: PY + 0.3 }); this.e('schuss', { x: P.x }); } }
    for (const sh of this.schuesse.slice()) {
      sh.y += 17 * dt; let weg = sh.y > L;
      for (const K of this.kaefer) if (Math.abs(sh.x - K.x) < 0.38 && Math.abs(sh.y - K.y) < 0.4) { this.kaeferWeg(K, 'schuss'); weg = true; break; }
      if (!weg) for (const s of this.steine) if (s.lebt && Math.abs(sh.x - s.x) < s.w / 2 + 0.05 && Math.abs(sh.y - s.y) < s.h / 2 + 0.1) { if (s.schutz > 0) this.schildTreffer(s); else this.schaden(s, 1); weg = true; break; }
      if (!weg && this.boss && this.boss.hp > 0 && Math.hypot(sh.x - this.boss.x, sh.y - this.boss.y) < this.boss.r) { this.bossTreffer(); weg = true; }
      if (weg) { this.schuesse.splice(this.schuesse.indexOf(sh), 1); this.e('schusstreffer', { x: sh.x, y: Math.min(sh.y, L) }); }
    }
  }
  kugelnWeg() {
    for (const b of this.kugeln.slice()) if (b.y < -0.9) { this.kugeln.splice(this.kugeln.indexOf(b), 1); this.e('kugelaus', { x: b.x }); }
    if (this.kugeln.length) return;
    if (this.schatz) { this.neueKugel(); return; }
    this.leben--; this.verloren++; this.schwung = Math.floor(this.schwung / 2); this.glut = false;
    for (const k of Object.keys(this.eff)) if (!this.eff[k].fest && k !== 'gold' && k !== 'dunkel') this.effAus(k, true);
    this.pad.stufe = 2 + (this.o.breiter || this.R(6) ? 1 : 0); this.netz = false; this.schuesse.length = 0; this.deckeWeg = false;
    this.e('kugelweg', { leben: this.leben });
    if (this.leben <= 0) { this.ende(false); return; }
    this.neueKugel();
  }

  /* ───── Spezialschlag ───── */
  spezialLos() {
    if (this.ladung < 100 || !this.laeuft || this.fertig || this.schatz) return false;
    this.ladung = 0; this.spezialN++; const art = this.spezial; this.e('spezial', { art });
    const b = this.kugeln.find(k => k.klebt == null) || this.kugeln[0], x0 = b ? b.x : this.pad.x, y0 = b ? b.y : PY;
    const triff = s => { if (s.schutz > 0) { s.schutz = 0; this.e('schild', { s, x: s.x, y: s.y, weg: true }); } else this.schaden(s, 1); };
    if (art === 'welle') {
      this.e('welle', { x: x0, y: y0 });
      for (const s of this.steine.slice()) if (s.lebt && s.t !== 'g' && s.t !== 'r' && Math.hypot(Math.max(0, Math.abs(s.x - x0) - s.w / 2), Math.max(0, Math.abs(s.y - y0) - s.h / 2)) < 2.4) triff(s);
      for (const K of this.kaefer.slice()) if (Math.hypot(K.x - x0, K.y - y0) < 2.8) this.kaeferWeg(K, 'welle');
      if (this.boss && this.boss.hp > 0 && Math.hypot(this.boss.x - x0, this.boss.y - y0) < 2.4 + this.boss.r) this.bossTreffer();
    } else if (art === 'sog') this.eff.sog = { t: 5 };
    else if (art === 'ziel') this.eff.ziel = { t: 7 };
    else if (art === 'zeit') this.eff.zeitlupe = { t: 6 };
    else if (art === 'blitz') {
      const q = this.steine.filter(s => this.zaehlt(s)); for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); const t = q[i]; q[i] = q[j]; q[j] = t; }
      for (const s of q.slice(0, 6)) { this.e('blitz', { x: s.x, y: s.y }); triff(s); }
      if (this.boss && this.boss.hp > 0) { this.e('blitz', { x: this.boss.x, y: this.boss.y }); this.boss.schutz = 0; this.bossTreffer(); }
      for (const K of this.kaefer.slice(0, 2)) { this.e('blitz', { x: K.x, y: K.y }); this.kaeferWeg(K, 'blitz'); }
    }
    return true;
  }

  /* ───── Käfer: Krabbler laufen auf dich zu (fangen oder treffen – sonst kleben sie kurz am Schlitten), Flicker bauen Steine wieder auf ───── */
  kaeferNeu(art, x, y) {
    if (this.kaefer.length >= 5 || this.schatz) return;
    const K = { id: this.nid(), art, x: klemm(x, -W / 2 + 0.4, W / 2 - 0.4), y: Math.min(y, L - 0.6), t: 0, ph: this.rnd() * TAU, dir: this.rnd() < 0.5 ? -1 : 1, flick: 4.5 };
    this.kaefer.push(K); this.e('schlupf', { k: K, x: K.x, y: K.y, art });
  }
  kaeferWeg(K, wie) {
    const i = this.kaefer.indexOf(K); if (i < 0) return; this.kaefer.splice(i, 1);
    this.kaeferN++; this.ohne = 0; this.lade(12);
    const wert = this.gib(this.wert * (K.art === 'flicker' ? 10 : 6) * (this.R(7) ? 2 : 1));
    this.e('kaeferweg', { k: K, x: K.x, y: K.y, wert, wie, art: K.art });
    if (this.kapseln.length < 2 && this.rnd() < 0.2) { const gut = this.lv.pool.filter(a => KX.BONI[a].gut && a !== 'leben'); if (gut.length) { const a = gut[Math.floor(this.rnd() * gut.length)]; this.kapseln.push({ id: this.nid(), x: K.x, y: K.y, art: a, gut: 1, vy: 2.2 }); this.e('kapsel', { art: a, x: K.x, y: K.y }); } }
  }
  kaeferSchritt(dt) {
    const P = this.pad, korb = !!this.eff.korb;
    for (const K of this.kaefer.slice()) {
      K.t += dt;
      if (K.art === 'krabbler') {
        const v = Math.min(1.45, 0.95 + (this.lv.welt || 1) * 0.04);
        K.y -= v * dt; K.x += Math.sin(K.t * 2.1 + K.ph) * 0.9 * dt; if (korb) K.x += klemm(P.x - K.x, -2.5 * dt, 2.5 * dt);
        K.x = klemm(K.x, -W / 2 + 0.35, W / 2 - 0.35); this.eckeX(K, 0.35);
        if (K.y <= PY + 0.45 && K.y >= PY - 0.55 && Math.abs(K.x - P.x) <= P.w / 2 + 0.28) { this.kaeferWeg(K, 'platt'); continue; }
        if (K.y < 0.1) { this.kaefer.splice(this.kaefer.indexOf(K), 1); this.eff.zaeh = { t: 1.6 * (this.R(2) ? 0.5 : 1) }; this.e('biss', { k: K, x: K.x, y: K.y }); }
      } else {
        /* Flicker: läuft vor der Mauer hin und her und flickt alle 6 Sekunden einen zerschlagenen Stein */
        const zy = Math.max(PY + 4.2, this.vorn() - 0.55); K.y += klemm(zy - K.y, -1.5 * dt, 1.5 * dt);
        K.x += K.dir * 1.1 * dt; if (Math.abs(K.x) > W / 2 - 0.5) { K.dir *= -1; K.x = klemm(K.x, -W / 2 + 0.5, W / 2 - 0.5); }
        if (this.eckeX(K, 0.45)) K.dir = K.x < 0 ? 1 : -1;
        K.flick -= dt;
        if (K.flick <= 0) {
          K.flick = 6; let best = null, bd = Infinity;
          for (const s of this.steine) if (!s.lebt && (s.t === 'n' || s.t === 'h') && !s.ring && !s.schild && !s.kette && !s.extra && !s.zuend && s.r >= 0) { const d = Math.hypot(s.x - K.x, s.y - K.y); if (d < bd) { bd = d; best = s; } }
          if (best) { best.lebt = true; best.hp = 1; best.bonus = null; best.wachs = 1; this.e('flick', { s: best, x: best.x, y: best.y, kx: K.x, ky: K.y }); }
        }
      }
    }
  }
  /* ───── Juwelen (aus Truhen und beim Juwelen-Regen): fallen nach vorn, fang sie mit dem Schlitten ───── */
  juwelRegen(x, y, n, breit) {
    for (let i = 0; i < n; i++) this.juwelen.push({ id: this.nid(), x: klemm(x + (this.rnd() - 0.5) * (breit || 1.2), -W / 2 + 0.3, W / 2 - 0.3), y: y + (this.rnd() - 0.5) * 0.6, vx: (this.rnd() - 0.5) * 2.6, vy: 0.5 + this.rnd() * 1.3, t: -i * 0.07, f: Math.floor(this.rnd() * 8) });
    this.juwelAlle += n;
  }
  juwelSchritt(dt) {
    const P = this.pad, lang = this.R(1) ? 0.75 : 1;
    for (const j of this.juwelen.slice()) {
      j.t += dt; if (j.t < 0) continue;
      j.vy = Math.min(4.4 * lang, j.vy + 1.0 * dt * lang); j.y -= j.vy * dt; j.x += j.vx * dt; j.vx *= Math.exp(-0.6 * dt);
      if (this.eff.korb || this.eff.sog) j.x += klemm(P.x - j.x, -(this.eff.sog ? 4.5 : 3) * dt, (this.eff.sog ? 4.5 : 3) * dt);
      if (Math.abs(j.x) > W / 2 - 0.25) { j.vx = -j.vx; j.x = klemm(j.x, -W / 2 + 0.25, W / 2 - 0.25); }
      if (this.eckeX(j, 0.28)) j.vx = -j.vx * 0.6;
      if (Math.abs(j.x - P.x) <= P.w / 2 + 0.3 && j.y <= PY + 0.45 && j.y >= PY - 0.5) {
        this.juwelen.splice(this.juwelen.indexOf(j), 1); this.juwelN++;
        const wert = this.gib(this.wert * 5 * (this.R(7) ? 2 : 1)); this.e('juwel', { j, x: j.x, y: j.y, wert, n: this.juwelN });
      } else if (j.y < -0.6) { this.juwelen.splice(this.juwelen.indexOf(j), 1); this.e('juwelweg', { j }); }
    }
  }
  /* ───── Zündschnur: rechtzeitig treffen = Sprengung, zu spät = Stein und Nachbarn werden zu Marmor ───── */
  zuendSchritt(dt) {
    for (const s of this.steine) {
      if (!s.lebt || !s.zuend) continue;
      s.zuend.t -= dt; if (s.zuend.t > 0) continue;
      s.zuend = null; const alt = [];
      for (const o of this.steine) if (o.lebt && o.t === 'n' && !o.ring && !o.schild && !o.pendel && !o.kar && (o === s || (Math.abs(o.x - s.x) - o.w / 2 < 1.1 && Math.abs(o.y - s.y) - o.h / 2 < 0.65))) {
        alt.push(o.id); o.t = 'h'; o.hp = 2; o.max = 2; o.lagen = 1; o.fl = null; o.id = this.nid();
      }
      this.e('verhaertet', { x: s.x, y: s.y, alt });
    }
  }
  /* ───── Magnetplatten: aus → blinken (Warnung) → an (lenkt die Kugel zur Mitte der Platte) → aus ───── */
  magnetSchritt(dt) {
    for (const m of this.magnete) {
      m.t -= dt; if (m.t > 0) continue;
      if (m.st === 'aus') { m.st = 'warn'; m.t = 1.4; } else if (m.st === 'warn') { m.st = 'an'; m.t = 2.2; } else { m.st = 'aus'; m.t = 5 + this.rnd() * 3; }
      this.e('magnet', { m, st: m.st, x: m.x, y: m.y });
    }
  }
  /* ───── Ereignis zur Halbzeit ───── */
  ergSchritt(dt) {
    const E = this.erg; if (!E || E.st === 'fertig') return;
    if (E.st === 'wartet') { if (this.breakbar() <= this.startN * 0.5) { E.st = 'kommt'; E.t = 2.0; this.e('ereignis', { art: E.art, st: 'kommt' }); } return; }
    E.t -= dt; if (E.t > 0) return;
    E.st = 'fertig'; this.ereignisN++; this.e('ereignis', { art: E.art, st: 'los' });
    const vorn = this.vorn();
    switch (E.art) {
      case 'gold': this.eff.gold = { t: 10 }; break;
      case 'dunkel': this.eff.dunkel = { t: 12 }; break;
      case 'kapseln': {
        const q = this.steine.filter(s => this.zaehlt(s)), gut = this.lv.pool.filter(a => KX.BONI[a].gut && a !== 'leben');
        for (let i = 0; i < 3; i++) { const s = q.length ? q[Math.floor(this.rnd() * q.length)] : { x: (i - 1) * 3, y: vorn, h: 0 }; const a = gut[Math.floor(this.rnd() * gut.length)] || 'drei'; this.kapseln.push({ id: this.nid(), x: klemm(s.x + (i - 1) * 0.4, -W / 2 + 0.6, W / 2 - 0.6), y: s.y - s.h / 2, art: a, gut: 1, vy: 2.0 + i * 0.3 }); this.e('kapsel', { art: a, x: s.x, y: s.y }); }
        break;
      }
      case 'kaefer': for (let i = 0; i < 3; i++) this.kaeferNeu('krabbler', -3 + i * 3, vorn - 0.3); break;
      case 'juwelen': this.juwelRegen(0, vorn - 0.4, 10, 8); break;
      case 'stern': if (this.kugeln.length < 9) { const a = (this.rnd() - 0.5) * 0.6, v = this.tempo(); this.kugeln.push({ id: this.nid(), x: (this.rnd() - 0.5) * 4, y: L - 0.7, vx: Math.sin(a) * v, vy: -Math.cos(a) * v, klebt: null, kt: 0, torT: 0 }); this.e('extra', { x: 0, y: L - 0.7 }); } break;
    }
  }
  /* ───── Aufträge: live mitzählen ───── */
  auftrWert(a) { return { kombo: this.kombiMax, kapseln: this.gefangen, kaefer: this.kaeferN, juwelen: this.juwelN, zuender: this.zuenderOk, spezial: this.spezialN, multi: this.multiMax, pech: this.pechN, heil: this.verloren }[a.art] || 0; }
  auftrPruefen() {
    this.auftr.forEach((a, i) => {
      if (a.fertig || a.weg) return; const w = this.auftrWert(a);
      if (AUFTRAG[a.art].minus) { if (w > a.n) { a.weg = true; this.e('auftragweg', { i, a }); } }
      else if (w >= a.n) { a.fertig = true; this.e('auftrag', { i, a }); }
    });
  }
  /* ───── Endlos-Turm: hinten kommt immer eine neue Reihe dazu, die Mauer rückt nach – erreicht sie die rote Linie, ist Schluss ───── */
  endlosSchritt(dt) {
    if (!this.laeuft) return;
    const E = this.endlos, S = this.sink; S.t += dt;
    if (S.t >= Math.max(3.0, 8.5 - E.reihen * 0.06) || this.breakbar() <= 3) { S.t = 0; this.reiheDazu(); if (E.reihen > 40 && E.reihen % 12 === 0) this.reiheDazu(); }
    for (const s of this.steine) if (this.zaehlt(s) && s.y - s.h / 2 < E.gefahr) { this.e('turm', { x: s.x, y: s.y }); this.ende(false); return; }
    if (E.reihen % 6 === 5 && !E.aufger) { E.aufger = true; this.steine = this.steine.filter(s => s.lebt || this.zeit - (s.tot || 0) < 3); } else if (E.reihen % 6 !== 5) E.aufger = false;
  }
  reiheDazu() {
    const E = this.endlos, S = this.sink; S.ziel += CH; E.reihen++;
    for (const s of endlosReihe(E.k++, E.rnd)) { s.r = 0; const st = this.steinAus(s, S.ziel); st.y = st.yb - S.off; st.wachs = 1; this.steine.push(st); }
    this.e('reihe', { n: E.reihen });
    if (E.reihen % 10 === 0) { this.gib(this.wert * 40); this.e('stockwerk', { n: E.reihen }); }
  }
  ende(sieg) {
    if (this.fertig) return;
    let sterne = 0, restBonus = 0;
    if (sieg && !this.schatz) sterne = 1 + (this.verloren === 0 ? 1 : 0) + (this.verloren === 0 && this.zeit <= this.lv.par ? 1 : 0);
    if (sieg && this.schatz) this.splitter += this.rest * 2 * this.wert;   // übrige Zeit gibt es obendrauf
    if (sieg && !this.schatz) { restBonus = Math.max(0, this.leben - 1) * this.wert * 10; this.splitter += restBonus; }   // jede übrige Kugel gibt etwas dazu
    this.auftrPruefen();
    const auftr = this.auftr.map(a => sieg && (AUFTRAG[a.art].minus ? !a.weg : a.fertig));
    this.fertig = { sieg, sterne, zeit: this.zeit, verloren: this.verloren, splitter: Math.round(this.splitter), alle: this.breakbar() === 0, restBonus: Math.round(restBonus), auftr,
      reihen: this.endlos ? this.endlos.reihen : 0, kombiMax: this.kombiMax, kaefer: this.kaeferN, juwelen: this.juwelN, truhen: this.truhen, zuender: this.zuenderOk, spezial: this.spezialN, gefangen: this.gefangen, treffer: this.treffer, ereignis: this.ereignisN };
    this.e(sieg ? 'sieg' : 'aus', this.fertig);
  }

  /* ───── Endgegner: Herz (Ring aus Steinen, klebrige Tropfen) oder Kristall (wandernde Eismauern, nachwachsender Panzer, Frost-Splitter) ───── */
  bossBauen() {
    const hp = this.lv.hp || 18;
    this.boss = { typ: this.lv.boss || 'herz', x: 0, y: L - 5.4, r: 1.05, hp, max: hp, phase: 1, t: 0, schutz: 0, tropfen: 6, wack: 0, wachs: 2.4 };
    if (this.boss.typ === 'frost') this.panzerBauen(1); else this.ringBauen(1);
  }
  ringBauen(ph) {
    for (const s of this.steine) if (s.ring && s.lebt) { s.lebt = false; this.e('ringweg', { s, x: s.x, y: s.y }); }
    const ringe = ph === 1 ? [[10, 2.15, 0.42]] : ph === 2 ? [[8, 1.85, 0.5], [12, 3.0, -0.3]] : [];
    for (const [n, rad, w] of ringe) for (let i = 0; i < n; i++) {
      const s = { c: -1, r: -1, t: 'n', f: [0, 5, 1, 6][i % 4], bonus: null, ring: { rad, a0: i / n * Math.PI * 2, w }, x: 0, y: 0, w: 0.66, h: 0.42, cw: 1, ch: 1, lagen: 1, hp: 1, max: 1, lebt: true, id: this.nid() };
      this.steine.push(s);
    }
    this.ringPos();
  }
  panzerBauen(ph) {
    const B = this.boss;
    for (const s of this.steine) if ((s.schild || s.ring) && s.lebt) { s.lebt = false; this.e('ringweg', { s, x: s.x, y: s.y }); }
    if (ph === 1) {
      /* zwei Eismauern wandern gegeneinander hin und her – an den Seiten und in der Lücke kommt man durch */
      [[B.y - 2.05, 0], [B.y - 2.85, Math.PI]].forEach(([y, ph0], k) => {
        for (let c = 0; c < 6; c++) {
          const x0 = -2.75 + c * 1.1; const s = { c: -1, r: -1, t: 'n', f: [3, 7, 0][(c + k) % 3], bonus: null, schild: true, x: x0, x0, y, yb: y, w: 0.92, h: 0.5, cw: 1, ch: 1, lagen: 1, hp: 1, max: 1, pendel: { amp: 1.7, w: 0.62, ph: ph0 }, lebt: true, id: this.nid() };
          s.x = x0 + 1.7 * Math.sin(ph0); this.steine.push(s);
        }
      });
    } else if (ph === 2) {
      /* Eispanzer: acht Blöcke rund um den Kristall – zerschlagene wachsen nach */
      for (let i = 0; i < 8; i++) this.steine.push({ c: -1, r: -1, t: 'n', f: [3, 7][i % 2], bonus: null, schild: true, eis: true, ring: { rad: 1.85, a0: i / 8 * TAU + Math.PI / 8, w: 0 }, x: 0, y: 0, w: 0.78, h: 0.46, cw: 1, ch: 1, lagen: 1, hp: 1, max: 1, lebt: true, id: this.nid() });
      this.ringPos();
    }
  }
  ringPos() { const B = this.boss; for (const s of this.steine) if (s.ring && s.lebt) { const a = s.ring.a0 + s.ring.w * B.t; s.x = B.x + Math.cos(a) * s.ring.rad; s.y = B.y + Math.sin(a) * s.ring.rad * 0.82; s.a = a; } }
  bossSchritt(dt) {
    const B = this.boss; if (B.hp <= 0) return;
    if (this.laeuft) B.t += dt;
    if (B.typ === 'frost') { if (B.phase === 2) B.x = Math.sin(B.t * 0.45) * 2.3; if (B.phase === 3) B.x = Math.sin(B.t * 0.8) * 3.0; }
    else if (B.phase === 3) B.x = Math.sin(B.t * 0.85) * 2.9;
    B.schutz = Math.max(0, B.schutz - dt); B.wack *= Math.exp(-dt * 6);
    this.ringPos();
    if (B.typ === 'frost' && B.phase === 2 && this.laeuft) {
      B.wachs -= dt;
      if (B.wachs <= 0) { B.wachs = 2.6; const s = this.steine.find(x => x.eis && !x.lebt); if (s) { s.lebt = true; s.hp = 1; s.id = this.nid(); this.ringPos(); this.e('wachs', { s, x: s.x, y: s.y }); } }
    }
    const art = this.lv.tropfen || (B.typ === 'frost' ? 'frost' : 'zaeh');
    if (B.phase >= 2 && this.laeuft) { B.tropfen -= dt; if (B.tropfen <= 0) { B.tropfen = B.phase === 2 ? 6.5 : 4.6; this.kapseln.push({ id: this.nid(), x: B.x, y: B.y - B.r, art, gut: 0, vy: 2.2 }); this.e('tropfen', { x: B.x, y: B.y - B.r, art }); } }
  }
  bossTreffer() {
    const B = this.boss; if (B.schutz > 0 || B.hp <= 0) return;
    B.hp--; B.schutz = 0.35; B.wack = 1; this.ohne = 0; this.gib(this.wert * 4); this.treffer++; this.schwung++; this.lade(8);
    this.e('boss', { hp: B.hp, x: B.x, y: B.y });
    if (B.hp <= 0) { for (const s of this.steine) if ((s.ring || s.schild) && s.lebt) s.lebt = false; this.e('bossweg', { x: B.x, y: B.y }); this.splitter += this.wert * 60; this.ende(true); return; }
    const ph = B.hp <= B.max / 3 ? 3 : B.hp <= B.max * 2 / 3 ? 2 : 1;
    if (ph !== B.phase) { B.phase = ph; if (B.typ === 'frost') this.panzerBauen(ph); else this.ringBauen(ph); this.e('phase', { phase: ph, typ: B.typ }); }
  }
}
KX.Partie = Partie;

/* ───── Selbsttest: ein Spieler, der (fast) nie daneben greift ───── */
KX.bot = (p, o) => {
  o = o || {}; const P = p.pad; let best = null, bt = Infinity;
  for (const b of p.kugeln) {
    if (b.klebt != null || b.vy >= 0) continue;
    const t = (b.y - (PY + PH / 2 + R)) / -b.vy; if (t < bt) { bt = t; best = b; }
  }
  let ziel = P.x;
  if (best) {
    let x = best.x + best.vx * bt; const a = -W / 2 + R, bb = W / 2 - R, sp = bb - a;
    x = ((x - a) % (2 * sp) + 2 * sp) % (2 * sp); if (x > sp) x = 2 * sp - x; x += a;
    let sx = 0, n = 0; for (const s of p.steine) if (p.zaehlt(s)) { sx += s.x; n++; }
    const sch = p.steine.find(s => s.lebt && s.t === 'x');
    const mitte = p.boss ? p.boss.x : sch ? sch.x : n ? sx / n : 0, u = klemm((mitte - x) * 0.22, -0.55, 0.55) + (o.wackel ? (p.rnd() - 0.5) * o.wackel : 0);
    ziel = x - u * P.w / 2;
    if (o.fehler && p.rnd() < o.fehler * 0.016) ziel += (p.rnd() < 0.5 ? -1 : 1) * (P.w / 2 + 0.8);
    /* wie ein Mensch: ist die Kugel noch weit weg, schnell das gute Teil fangen */
    const k = p.kapseln.filter(k => k.gut && k.y - PY < 2.4 && k.y > PY - 0.3).sort((a, b) => a.y - b.y)[0];
    if (k && bt > 0.5 + Math.abs(k.x - P.x) / 14) ziel = k.x;
  } else {
    const k = p.kapseln.filter(k => k.gut).sort((a, b) => a.y - b.y)[0];
    if (k) ziel = k.x;
  }
  return { ziel, los: true, spezial: p.ladung >= 100 };
};
function simLv(lv, o) {
  o = o || {}; const p = new Partie(lv, o), dt = 1 / 60; let t = 0;
  while (!p.fertig && t < (o.max || 900)) { p.schritt(dt, KX.bot(p, o)); p.ev.length = 0; t += dt; }
  return { id: lv.id, sieg: p.fertig ? p.fertig.sieg : null, sterne: p.fertig ? p.fertig.sterne : 0, zeit: Math.round(p.zeit), par: lv.par, verloren: p.verloren, rest: p.breakbar(), splitter: Math.round(p.splitter), f: p.fertig, reihen: p.endlos ? p.endlos.reihen : 0 };
}
KX.sim = (id, o) => simLv(KX.level(id), o);
KX.simLv = simLv;   // für eigene Level aus dem Baukasten (Selbsttest)
})();
/* 💎 Kristallbruch – Teil 2: die 3D-Welt (three.js). Jede Welt hat ihre eigene Kulisse (Bernstein-Tempel, Eishöhle, Smaragd-Garten,
   Vulkanschmiede, Perlengrund, Sternwarte): Tisch, Banden, Säulen, Kristalle, Licht und Himmel. Steine liegen wie bei Winbrick
   in Schichten übereinander; die Kamera steht ruhig, mit zwei Fingern schaut man sich um.
   Akku: Schatten werden nur neu gerechnet, wenn sich Steine ändern; wandernde Steine haben weiche Bodenschatten. */
(() => {
'use strict';
const KX = window.Kristall; let T = null;
const M = KX.MASS, TAU = Math.PI * 2, klemm = KX.klemm;
const fz = y => M.L / 2 - y;                 // Spielfeld → 3D: vorne (y = 0) ist nah bei dir
const KY = M.R + 0.03, SY = 0.235, LH = 0.44; // Höhe von Kugel- und Stein-Mitte, Höhe einer Schicht
const DREH = 0;                              // Kamera dreht NICHT mit dem Schlitten mit – das Bild „schwamm“ (Wunsch 21.12.: ruhiges Bild); umschauen geht mit zwei Fingern

/* ───── die Welten ───── */
const THEMEN = {
  bernstein: {
    himmel: ['#24112c', '#6b2c2a', '#c86a34', '#f2a85a'], nebel: 0x6a3420, belicht: 0.98,
    kuppel: [1.12, 0.92, 0.72], paneele: [[3.0, 2.5, 1.9], [1.7, 1.5, 1.3], [2.4, 2.1, 1.8], [1.2, 0.85, 0.55]],
    hemi: [0xffe3b8, 0x5a2d16, 0.75], sonne: [0xffd29a, 2.5], gegen: [0xa8c8ff, 0.42],
    tisch: { g: ['#3b1a12', '#2c130d', '#3a1810'], a: [['#5a2a1a', 14, 4], ['#a8703e', 5, 1], ['#1e0b06', 8, 3]], linie: '#d9a441', rosette: '#ffcf80', muster: 'sonne' },
    stein: { g: '#efe3cb', a: ['#b8a58a', '#d8b46a'] }, sockel: 0x4a2216, metall: 0xf2c04e,
    kristall: { color: 0xffa236, emissive: 0xff7a10, ei: 0.55 }, haufen: 'spitz', saeule: 'tempel',
    boden: { hell: [222, 200, 166], dunkel: [122, 70, 40], fuge: 'rgba(214,160,70,.8)', tint: 0x9a8070 },
    scheibe: 'sonne', feuer: 'flamme', flamme: 0xffb040, glut: ['rgba(255,200,110,1)', 'rgba(255,120,30,0)'], kante: 0xffb455,
    farben: ['#ff9612', '#d6173a', '#0fa865', '#1c5fd4', '#8a3cdb', '#ffbf12', '#ec3f8f', '#0cb0b6'],
    boss: [0xff8a12, 0xc83c00, 0xff7a20], hartSplit: 0xf3e7d0,
  },
  eis: {
    himmel: ['#020a18', '#06203c', '#134a6a', '#3f8fae'], nebel: 0x0b2a42, belicht: 1.0, sternchen: 70,
    kuppel: [0.72, 0.9, 1.15], paneele: [[1.7, 2.3, 2.9], [1.2, 1.6, 2.0], [1.9, 2.4, 2.9], [0.5, 0.9, 1.2]],
    hemi: [0xd4ecff, 0x0c2238, 0.85], sonne: [0xeaf6ff, 2.3], gegen: [0x86ffe0, 0.55],
    tisch: { g: ['#0c2038', '#071628', '#0e2440'], a: [['#1f4c70', 14, 4], ['#cdeeff', 6, 1], ['#04101e', 8, 3]], linie: '#d4ecfa', rosette: '#c8f2ff', muster: 'flocke' },
    stein: { g: '#e6f2fa', a: ['#9cc2dc', '#c6e4f6'], glas: true }, sockel: 0x15304a, metall: 0xd8e6f0,
    kristall: { color: 0xa8ecff, emissive: 0x2a8fd0, ei: 0.45 }, haufen: 'spitz', saeule: 'prisma', saeuleFarbe: 0xcfeeff, saeuleGlas: true,
    boden: { hell: [226, 238, 248], dunkel: [110, 146, 178], fuge: 'rgba(210,240,255,.85)', tint: 0x9fb4c8 },
    scheibe: 'nordlicht', feuer: 'flamme', flamme: 0x7fe8ff, glut: ['rgba(170,240,255,1)', 'rgba(60,170,255,0)'], kante: 0x9fe8ff,
    farben: ['#2fc8ff', '#2b62f0', '#7a56f5', '#00ad9e', '#c062f5', '#8ff0ff', '#ff6ab0', '#45dca8'],
    boss: [0x6fd0ff, 0x1a6ad8, 0x8fe0ff], hartSplit: 0xe6f6ff,
  },
  smaragd: {
    himmel: ['#08160f', '#183a26', '#4d7444', '#d0c27a'], nebel: 0x1f3c29, belicht: 1.0,
    kuppel: [0.85, 1.05, 0.78], paneele: [[2.4, 2.7, 1.8], [1.4, 1.7, 1.2], [2.2, 2.5, 1.7], [0.9, 1.1, 0.6]],
    hemi: [0xf0ffd8, 0x1c3a1e, 0.8], sonne: [0xfff0c0, 2.4], gegen: [0x9adcff, 0.4],
    tisch: { g: ['#0f3022', '#0a2418', '#103426'], a: [['#2a6a48', 14, 4], ['#cfe8b8', 5, 1], ['#06180e', 8, 3]], linie: '#dcc068', rosette: '#f0e0a0', muster: 'sonne' },
    stein: { g: '#e8f0e2', a: ['#9cbc98', '#c8d8a8'] }, sockel: 0x1a3a26, metall: 0xe8c25a,
    kristall: { color: 0x2fd07a, emissive: 0x0a8040, ei: 0.5 }, haufen: 'spitz', saeule: 'tempel',
    boden: { hell: [206, 220, 186], dunkel: [62, 100, 64], fuge: 'rgba(220,196,110,.8)', tint: 0x8fa080 },
    scheibe: 'mond', feuer: 'flamme', flamme: 0xffd070, glut: ['rgba(255,230,150,1)', 'rgba(200,160,40,0)'], kante: 0xd8f0a0,
    farben: ['#14b866', '#f0b52a', '#0b8a6a', '#8fd43a', '#1aa3b0', '#ffd84a', '#e8688a', '#b0e8c8'],
    boss: [0x2fe08a, 0x0a8a40, 0x6affa0], hartSplit: 0xe8f0e2,
  },
  vulkan: {
    himmel: ['#080202', '#240707', '#5e1205', '#c4420c'], nebel: 0x2a0a04, belicht: 1.02,
    kuppel: [1.15, 0.62, 0.42], paneele: [[3.0, 1.6, 0.8], [1.5, 0.9, 0.6], [2.6, 1.4, 0.7], [1.4, 0.5, 0.2]],
    hemi: [0xffc8a0, 0x2a0a04, 0.6], sonne: [0xffb070, 2.3], gegen: [0xff6a30, 0.6],
    tisch: { g: ['#1a1416', '#120e10', '#1c1618'], a: [['#2e2628', 12, 4], ['#5a4a4e', 4, 1], ['#0a0808', 8, 3]], linie: '#e07840', rosette: '#ff9a50', muster: 'sonne', gluehen: '#ff5a10' },
    stein: { g: '#4a4246', a: ['#2a2426', '#6a5a5e'] }, sockel: 0x181214, metall: 0xd88a4a,
    kristall: { color: 0xff3a20, emissive: 0xff2000, ei: 0.75 }, haufen: 'spitz', saeule: 'prisma', saeuleFarbe: 0x3a3436,
    boden: { hell: [74, 66, 68], dunkel: [40, 34, 36], fuge: 'rgba(255,110,30,.95)', tint: 0x9a8a8a, gluehen: true },
    scheibe: 'lava', feuer: 'flamme', flamme: 0xff6a20, glut: ['rgba(255,170,80,1)', 'rgba(255,60,10,0)'], kante: 0xff7a30,
    farben: ['#ff5a1a', '#ffc21a', '#e0203a', '#3a8aff', '#a03cdb', '#ff9a3a', '#ff4a9a', '#2ad0c0'],
    boss: [0xff6a20, 0xd02000, 0xff5010], hartSplit: 0x6a5a5e,
  },
  perle: {
    himmel: ['#011522', '#053650', '#0a6a7c', '#40b8b0'], nebel: 0x064a5a, belicht: 0.92,
    kuppel: [0.7, 1.0, 1.08], paneele: [[1.8, 2.6, 2.6], [1.2, 1.7, 1.8], [2.2, 2.8, 2.7], [0.6, 1.0, 1.0]],
    hemi: [0xd8fff8, 0x0a3040, 0.85], sonne: [0xf0fff8, 2.3], gegen: [0xffb0d0, 0.4],
    tisch: { g: ['#174456', '#0d3040', '#1b5064'], a: [['#2f7a8a', 14, 4], ['#f0c8e0', 6, 1], ['#06202c', 8, 3]], linie: '#f0c8b0', rosette: '#ffd8e8', muster: 'muschel', irid: true },
    stein: { g: '#f6eee8', a: ['#d8c4c0', '#ecd8d0'] }, sockel: 0x2a4a5a, metall: 0xeab8a0,
    kristall: { color: 0xfff4f0, emissive: 0x302028, ei: 0.2 }, haufen: 'perlen', saeule: 'tempel',
    boden: { hell: [214, 196, 160], dunkel: [150, 124, 92], fuge: 'rgba(250,240,220,.6)', tint: 0x7e9894 },
    scheibe: 'strahlen', feuer: 'kugel', flamme: 0x9ff8ff, glut: ['rgba(190,255,255,1)', 'rgba(80,200,220,0)'], kante: 0xffd0e0,
    farben: ['#ff6aa0', '#20c4c8', '#ffc85a', '#4a86ff', '#a86aff', '#6af0c0', '#ff8a5a', '#e0eeff'],
    boss: [0xfff0f4, 0xc06080, 0xffc0d8], hartSplit: 0xf6eee8,
  },
  sterne: {
    himmel: ['#02030c', '#090b28', '#17124a', '#352872'], nebel: 0x0a0a24, belicht: 1.04, sternchen: 260,
    kuppel: [0.85, 0.82, 1.15], paneele: [[2.0, 1.9, 2.8], [1.3, 1.2, 1.9], [2.3, 2.1, 2.9], [0.6, 0.5, 1.0]],
    hemi: [0xe0d8ff, 0x0c0a26, 0.8], sonne: [0xf4eaff, 2.3], gegen: [0x8a9aff, 0.5],
    tisch: { g: ['#10184a', '#0a1038', '#121c52'], a: [['#26348a', 14, 4], ['#d8b860', 6, 1], ['#060a24', 8, 3]], linie: '#d8b860', rosette: '#ffe08a', muster: 'sternbild', punkte: true },
    stein: { g: '#dcdcec', a: ['#a8a8c8', '#c8c0e0'] }, sockel: 0x14143a, metall: 0xdcb462,
    kristall: { color: 0xb478ff, emissive: 0x6020c0, ei: 0.55 }, haufen: 'spitz', saeule: 'tempel',
    boden: { hell: [70, 72, 110], dunkel: [28, 30, 58], fuge: 'rgba(220,184,96,.85)', tint: 0xa0a0c0 },
    scheibe: 'planet', feuer: 'kugel', flamme: 0xc8a8ff, glut: ['rgba(220,200,255,1)', 'rgba(120,80,255,0)'], kante: 0xc8b0ff,
    farben: ['#8a6aff', '#ffd36a', '#3cc0ff', '#ff6ab0', '#5affd0', '#ff9a3a', '#c0c8ff', '#ff4a6a'],
    boss: [0xc8a0ff, 0x6020d0, 0xa070ff], hartSplit: 0xdcdcec,
  },
  wueste: {
    himmel: ['#1c0f2e', '#5a2440', '#d0603a', '#ffc070'], nebel: 0x7a3a28, belicht: 0.98,
    kuppel: [1.15, 0.9, 0.7], paneele: [[3.0, 2.4, 1.7], [1.6, 1.3, 1.0], [2.6, 2.1, 1.5], [0.9, 1.6, 1.6]],
    hemi: [0xffe0b0, 0x6a3a1a, 0.8], sonne: [0xffcc90, 2.5], gegen: [0x80e0e0, 0.5],
    tisch: { g: ['#122a52', '#0c1e3e', '#16305c'], a: [['#1f5a80', 14, 4], ['#5ae0d0', 5, 1], ['#060e20', 8, 3]], linie: '#e8c070', rosette: '#7af0e0', muster: 'stern8' },
    stein: { g: '#ecd4a4', a: ['#c8a46a', '#e0b880'] }, sockel: 0x5a3418, metall: 0xe8b85a,
    kristall: { color: 0x2ad8c8, emissive: 0x0a8a80, ei: 0.5 }, haufen: 'spitz', saeule: 'tempel',
    boden: { hell: [236, 206, 156], dunkel: [204, 160, 104], fuge: 'rgba(40,150,150,.7)', tint: 0xb09070 },
    scheibe: 'duene', feuer: 'flamme', flamme: 0xffa040, glut: ['rgba(255,210,130,1)', 'rgba(255,130,40,0)'], kante: 0x5ae8d8,
    farben: ['#1ac8c0', '#ff6a3a', '#ffc21a', '#3a78ff', '#d03a8a', '#3ad07a', '#ff9a5a', '#9a6af0'],
    boss: [0xffb030, 0xd05a00, 0xffd060], hartSplit: 0xecd4a4,
  },
  kirsche: {
    himmel: ['#120a22', '#3a1a46', '#9a4a78', '#f4b0c0'], nebel: 0x4a2040, belicht: 0.96,
    kuppel: [1.05, 0.8, 0.95], paneele: [[2.8, 2.0, 2.4], [1.5, 1.1, 1.4], [2.6, 1.9, 2.2], [1.0, 0.6, 0.8]],
    hemi: [0xffe0ec, 0x3a1428, 0.8], sonne: [0xfff0e8, 2.4], gegen: [0xffa0c8, 0.5],
    tisch: { g: ['#2e0c14', '#1e060c', '#341018'], a: [['#4e1824', 14, 4], ['#e0a070', 4, 1], ['#100204', 8, 3]], linie: '#e0b060', rosette: '#ffc0d0', muster: 'bluete' },
    stein: { g: '#f6e8e4', a: ['#e0b8c0', '#f0d0d4'] }, sockel: 0x3a1018, metall: 0xe0b060,
    kristall: { color: 0xffb0d0, emissive: 0xc03a7a, ei: 0.5 }, haufen: 'kugeln', kugelFarbe: 0xffc4dc, kugelRau: 0.55, saeule: 'tempel', saeuleFarbe: 0xa8181e,
    boden: { hell: [84, 48, 42], dunkel: [52, 28, 26], fuge: 'rgba(224,176,96,.75)', tint: 0xa08080 },
    scheibe: 'zweig', feuer: 'kugel', flamme: 0xffb070, glut: ['rgba(255,200,140,1)', 'rgba(255,120,60,0)'], kante: 0xffa0c8,
    farben: ['#ff5a8a', '#ffd04a', '#2ab0a0', '#8a4ae0', '#ff8a4a', '#4a8aff', '#f4f0ff', '#e0306a'],
    boss: [0xffa0c8, 0xc02a6a, 0xffc0e0], hartSplit: 0xf6e8e4,
  },
  wolken: {
    himmel: ['#1a4a9a', '#3c7ad0', '#8cc0f0', '#eaf4ff'], nebel: 0x9cc4ec, belicht: 0.94,
    kuppel: [0.9, 1.0, 1.15], paneele: [[2.8, 2.9, 3.0], [1.7, 1.9, 2.2], [2.6, 2.7, 2.9], [1.2, 1.4, 1.8]],
    hemi: [0xf4faff, 0x4a6a9a, 0.95], sonne: [0xfff8ea, 2.4], gegen: [0xa8d8ff, 0.55],
    tisch: { g: ['#16346a', '#0e2652', '#1a3c74'], a: [['#2a5aa0', 14, 4], ['#f0e0a0', 5, 1], ['#081a3a', 8, 3]], linie: '#f0d070', rosette: '#ffffff', muster: 'wind' },
    stein: { g: '#f6f8fc', a: ['#c0cce0', '#dce4f0'] }, sockel: 0x2a4a7a, metall: 0xf0d070,
    kristall: { color: 0xe8f4ff, emissive: 0x6aa0e0, ei: 0.4 }, haufen: 'kugeln', kugelFarbe: 0xffffff, kugelRau: 0.95, saeule: 'tempel',
    boden: { hell: [240, 244, 250], dunkel: [204, 216, 236], fuge: 'rgba(240,208,112,.8)', tint: 0xb8c8dc },
    scheibe: 'regenbogen', feuer: 'kugel', flamme: 0xfff0b0, glut: ['rgba(255,250,220,1)', 'rgba(255,220,120,0)'], kante: 0xffe08a,
    farben: ['#ff4a4a', '#ffb81a', '#22b86a', '#2a6aff', '#a05aff', '#ff6ab8', '#14b8c8', '#ff8a2a'],
    boss: [0xffe060, 0xd08a00, 0xfff0a0], hartSplit: 0xf6f8fc,
  },
  krone: {
    himmel: ['#050308', '#120a1a', '#2a1236', '#4a1e4a'], nebel: 0x1a0a20, belicht: 1.0, sternchen: 90,
    kuppel: [1.1, 0.95, 0.8], paneele: [[3.0, 2.5, 1.6], [1.5, 1.2, 0.9], [2.4, 1.6, 2.4], [1.2, 0.8, 0.4]],
    hemi: [0xfff0d8, 0x1a0a14, 0.7], sonne: [0xffe0b0, 2.5], gegen: [0xff80c0, 0.45],
    tisch: { g: ['#3a0a24', '#280618', '#42102c'], a: [['#5a1a3a', 14, 4], ['#e8c060', 5, 1], ['#140208', 8, 3]], linie: '#f0c860', rosette: '#ffe08a', muster: 'krone' },
    stein: { g: '#2c2832', a: ['#d8b060', '#5a5462'] }, sockel: 0x120e14, metall: 0xf4c850,
    kristall: { color: 0xff2a5a, emissive: 0xa00a2a, ei: 0.6 }, haufen: 'spitz', saeule: 'tempel',
    boden: { hell: [44, 40, 48], dunkel: [18, 16, 20], fuge: 'rgba(240,200,96,.9)', tint: 0xa098a8 },
    scheibe: 'wappen', feuer: 'flamme', flamme: 0xffc040, glut: ['rgba(255,220,140,1)', 'rgba(255,150,40,0)'], kante: 0xffd060,
    farben: ['#e8103a', '#1a8aff', '#10c070', '#ffc21a', '#a03ae0', '#ff6a2a', '#f0f0ff', '#20d0d0'],
    boss: [0xffd040, 0xc08000, 0xffe890], hartSplit: 0x5a5462,
  },
};
KX.THEMEN = THEMEN;
KX.FARBEN = THEMEN.bernstein.farben;

/* ───── Bilder malen (bleiben im normalen Speicher, siehe SpielBilder) ───── */
function leinwand(w, h, mal) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); mal(x, w, h); return c; }
function bild(c, wieder) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (wieder) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(wieder[0], wieder[1]); } return t; }
function zz(s) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function adern(x, w, h, n, farbe, breit, saat) {
  const r = zz(saat || 7); x.strokeStyle = farbe; x.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    let px = r() * w, py = r() * h; x.lineWidth = breit * (0.4 + r()); x.globalAlpha = 0.25 + r() * 0.5; x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 5; k++) { const nx = px + (r() - 0.5) * w * 0.5, ny = py + (r() - 0.3) * h * 0.35; x.quadraticCurveTo((px + nx) / 2 + (r() - 0.5) * 40, (py + ny) / 2 + (r() - 0.5) * 40, nx, ny); px = nx; py = ny; }
    x.stroke();
  }
  x.globalAlpha = 1;
}
/* Glanz-Kreis (für Leuchten und weiche Schatten) */
function weich(innen, aussen) { return leinwand(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, innen); g.addColorStop(1, aussen); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }); }
const rgb = (a, t) => 'rgb(' + Math.round(a[0] * t) + ',' + Math.round(a[1] * t) + ',' + Math.round(a[2] * t) + ')';

/* Bonus-Symbole: weiße Scheibe mit Goldring (gut) oder rotem Ring (Pech); dieselben Bilder nutzt auch die Anzeige */
const IKON = {};
KX.ikon = function (art) {
  if (IKON[art]) return IKON[art];
  const B = KX.BONI[art], gut = B.gut;
  return IKON[art] = leinwand(128, 128, (x) => {
    const g = x.createRadialGradient(52, 44, 6, 64, 64, 62); g.addColorStop(0, '#ffffff'); g.addColorStop(1, gut ? '#fff1cf' : '#ffe1dc');
    x.fillStyle = g; x.beginPath(); x.arc(64, 64, 58, 0, TAU); x.fill();
    x.lineWidth = 8; x.strokeStyle = gut ? '#e0a21f' : '#c0283c'; x.stroke();
    const f = gut ? '#a55a00' : '#b01c32'; x.fillStyle = f; x.strokeStyle = f; x.lineCap = 'round'; x.lineJoin = 'round';
    const pfeil = (x0, x1) => { x.lineWidth = 11; x.beginPath(); x.moveTo(x0, 64); x.lineTo(x1, 64); x.stroke(); const s = Math.sign(x1 - x0); x.beginPath(); x.moveTo(x1 + s * 4, 64); x.lineTo(x1 - s * 16, 46); x.lineTo(x1 - s * 16, 82); x.closePath(); x.fill(); };
    const emo = (t, gr) => { x.font = (gr || 62) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 64, 68); };
    const wort = (t, gr) => { x.font = '900 ' + (gr || 50) + 'px ui-rounded,"Nunito","Segoe UI",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 64, 68); };
    switch (art) {
      case 'breit': pfeil(64, 104); pfeil(64, 24); break;
      case 'schmal': pfeil(14, 50); pfeil(114, 78); x.fillRect(58, 40, 12, 48); break;
      case 'drei': wort('×3', 54); break;
      case 'langsam': emo('🐢', 62); break;
      case 'flink': emo('⚡', 64); break;
      case 'kleber': emo('🍯', 60); break;
      case 'feuer': emo('🔥', 64); break;
      case 'kanone': x.lineWidth = 10; for (const sx of [44, 84]) { x.beginPath(); x.moveTo(sx, 96); x.lineTo(sx, 40); x.stroke(); x.beginPath(); x.moveTo(sx, 24); x.lineTo(sx - 14, 44); x.lineTo(sx + 14, 44); x.closePath(); x.fill(); } break;
      case 'netz': x.lineWidth = 7; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(26 + i * 25, 40); x.lineTo(26 + i * 25, 88); x.stroke(); } x.lineWidth = 9; x.beginPath(); x.moveTo(22, 64); x.lineTo(106, 64); x.stroke(); break;
      case 'leben': emo('💛', 60); break;
      case 'rutsch': emo('🧊', 60); break;
      case 'frost': emo('❄️', 60); break;
      case 'zaeh': x.fillStyle = '#e88a12'; x.beginPath(); x.moveTo(64, 22); x.bezierCurveTo(96, 62, 92, 102, 64, 104); x.bezierCurveTo(36, 102, 32, 62, 64, 22); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.ellipse(54, 78, 7, 12, -0.3, 0, TAU); x.fill(); break;
      case 'ziel': x.lineWidth = 8; x.strokeStyle = '#0a9a9a'; for (const r of [40, 24]) { x.beginPath(); x.arc(64, 64, r, 0, TAU); x.stroke(); } x.fillStyle = '#0a9a9a'; x.beginPath(); x.arc(64, 64, 9, 0, TAU); x.fill(); x.lineWidth = 7; for (const [a, b, c, d] of [[64, 10, 64, 30], [64, 98, 64, 118], [10, 64, 30, 64], [98, 64, 118, 64]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); } break;
      case 'riese': { const g2 = x.createRadialGradient(54, 52, 4, 64, 64, 40); g2.addColorStop(0, '#ffffff'); g2.addColorStop(0.5, '#ffe3a0'); g2.addColorStop(1, '#c98a1e'); x.fillStyle = g2; x.beginPath(); x.arc(64, 66, 38, 0, TAU); x.fill(); x.lineWidth = 5; x.strokeStyle = '#a55a00'; x.stroke(); x.fillStyle = '#a55a00'; x.beginPath(); x.arc(28, 30, 9, 0, TAU); x.fill(); break; }
      case 'korb': emo('🧺', 60); break;
      case 'zeitlupe': emo('⏳', 60); break;
      case 'sog': emo('🌪️', 60); break;
      case 'gold': emo('💰', 60); break;
      case 'dunkel': emo('🌑', 60); break;
    }
  });
};

/* Sammel-Kugeln: jede hat ihr eigenes Muster; verschmolzene tragen beide */
function kugelMuster(x, w, h, art, r, nurMuster) {
  const K = KX.KUGELN[art]; if (!K) return;
  if (!nurMuster) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, art === 'lava' || art === 'stern' ? K.b : K.a); g.addColorStop(0.5, art === 'lava' || art === 'stern' ? K.b : K.a); g.addColorStop(1, K.b); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
  const riss = (n, lw, farbe, sp, schritte, glow) => { x.strokeStyle = farbe; x.lineWidth = lw; if (glow) { x.shadowColor = glow; x.shadowBlur = 9; } for (let k = 0; k < n; k++) { let px = r() * w, py = r() * h; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < schritte; j++) { px += (r() - 0.5) * sp; py += (r() - 0.5) * sp * 0.7; x.lineTo(px, py); } x.stroke(); } };
  switch (art) {
    case 'glanz': x.strokeStyle = 'rgba(255,255,235,.9)'; x.lineWidth = 7; for (let k = 0; k < 3; k++) { x.beginPath(); for (let u = 0; u <= w; u += 4) { const y = h * (0.25 + k * 0.25) + Math.sin(u / w * TAU * 2 + k * 2) * 9; if (u) x.lineTo(u, y); else x.moveTo(u, y); } x.stroke(); } break;
    case 'eis': riss(24, 2.2, K.b, 40, 3); x.fillStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 18; k++) { x.beginPath(); x.arc(r() * w, r() * h, 1.6, 0, TAU); x.fill(); } break;
    case 'funke': x.shadowColor = '#ffffff'; x.shadowBlur = 6; x.strokeStyle = K.b; x.lineWidth = 4; for (let k = 0; k < 7; k++) { let px = r() * w, py = -4; x.beginPath(); x.moveTo(px, py); while (py < h) { px += (r() - 0.5) * 30; py += 12 + r() * 10; x.lineTo(px, py); } x.stroke(); } break;
    case 'eisen': x.globalAlpha = 0.3; x.strokeStyle = '#ffffff'; x.lineWidth = 1; for (let y = 2; y < h; y += 4) { x.beginPath(); x.moveTo(0, y + r()); x.lineTo(w, y + r()); x.stroke(); } x.globalAlpha = 1; for (let k = 0; k < 8; k++) { const cx = k * w / 8 + 16; x.fillStyle = K.b; x.beginPath(); x.arc(cx, h / 2, 6, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.arc(cx - 1.5, h / 2 - 1.5, 2, 0, TAU); x.fill(); } break;
    case 'lava': riss(16, 3.5, '#ffd27a', 46, 4, '#ff8a20'); break;
    case 'stern': x.fillStyle = '#ffffff'; for (let k = 0; k < 44; k++) { x.beginPath(); x.arc(r() * w, r() * h, r() < 0.15 ? 2.6 : 1.3, 0, TAU); x.fill(); } break;
  }
  x.restore();
}

/* abgerundeter Kasten mit weichen Kanten (wie geschliffen) */
function rundKiste(w, h, d, r, s) {
  const g = new T.BoxGeometry(w, h, d, s, s, s), p = g.attributes.position, nor = g.attributes.normal, v = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3();
  const ix = w / 2 - r, iy = h / 2 - r, iz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); c.set(klemm(v.x, -ix, ix), klemm(v.y, -iy, iy), klemm(v.z, -iz, iz)); n.subVectors(v, c);
    if (n.lengthSq() > 1e-10) { n.normalize(); v.copy(c).addScaledVector(n, r); p.setXYZ(i, v.x, v.y, v.z); nor.setXYZ(i, n.x, n.y, n.z); }
  }
  return g;
}

KX.Welt = class {
  constructor(huelle) {
    T = window.THREE; this.huelle = huelle; this.handy = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || Math.min(screen.width, screen.height) < 600;
    const r = this.r = new T.WebGLRenderer({ antialias: true, powerPreference: this.handy ? 'default' : 'high-performance' });
    r.setPixelRatio(Math.min(this.handy ? 1.8 : 2, window.devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true;   // gleich beim ersten Bild anlegen, sonst passen die Schatten-Bausteine nicht
    r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 0.98; r.domElement.className = 'kx-3d'; huelle.appendChild(r.domElement);
    if (window.SpielBilder) SpielBilder.drei(T, r, () => this.male());
    this.sz = new T.Scene(); this.cam = new T.PerspectiveCamera(34, 1, 0.5, 220); this.gr = { w: 1, h: 1 }; this.frei = { o: 0, u: 0, l: 0, r: 0 }; this.ray = new T.Raycaster(); this.v2 = new T.Vector2(); this.ebene = new T.Plane(new T.Vector3(0, 1, 0), -KY);
    /* Licht: Sonne mit Schatten von links vorn, Gegenlicht von rechts hinten – Farben je Welt */
    this.hemi = new T.HemisphereLight(0xffe3b8, 0x5a2d16, 0.75); this.sz.add(this.hemi);
    const so = this.sonne = new T.DirectionalLight(0xffd29a, 2.5); so.position.set(-5.5, 13, 6.5); so.castShadow = true; const sk = this.handy ? 1536 : 2048; so.shadow.mapSize.set(sk, sk);
    Object.assign(so.shadow.camera, { left: -9, right: 9, top: 11, bottom: -11, near: 2, far: 40 }); so.shadow.bias = -0.0006; so.shadow.normalBias = 0.03; so.shadow.radius = 4; this.sz.add(so, so.target);
    this.gegen = new T.DirectionalLight(0xa8c8ff, 0.42); this.gegen.position.set(7, 6, -9); this.sz.add(this.gegen);
    this.bauenFest();
    this.thema('bernstein');
    this.laeuft = false; this.zeit = 0; this.beben = 0; this.sway = 0; this.blick = { yaw: 0, neig: 0, zy: 0, zn: 0, an: false };
  }

  /* ───── was es in jeder Welt gibt: Kugeln, Schlitten, Bonusteile, Splitter ───── */
  bauenFest() {
    const fest = o => { o.userData.fest = true; return o; };
    this.schattenTex = bild(weich('rgba(20,6,0,.6)', 'rgba(20,6,0,0)'));
    this.leuchtTex = bild(weich('rgba(255,236,190,1)', 'rgba(255,170,60,0)'));
    this.weissTex = bild(weich('rgba(255,255,255,1)', 'rgba(255,255,255,0)'));
    this.geoCache = {};
    const facette = leinwand(128, 64, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,.13)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(w * 0.22, h * 0.3); x.lineTo(w * 0.22, h * 0.7); x.lineTo(0, h); x.fill(); x.beginPath(); x.moveTo(w, 0); x.lineTo(w * 0.78, h * 0.3); x.lineTo(w * 0.78, h * 0.7); x.lineTo(w, h); x.fill(); x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 2; x.strokeRect(w * 0.22, h * 0.3, w * 0.56, h * 0.4); x.fillStyle = 'rgba(0,0,0,.06)'; x.fillRect(0, h * 0.7, w, h * 0.3); });
    this.facT = bild(facette);
    this.geoBonus = new T.OctahedronGeometry(0.11, 0); this.matBonus = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd36a, emissiveIntensity: 1.3, metalness: 0.3, roughness: 0.15 });
    /* Sprengkristall: dunkles Glas mit glühendem Stern innen */
    const spreng = (glow) => leinwand(128, 64, (x, w, h) => { x.fillStyle = glow ? '#000' : '#3a0c06'; x.fillRect(0, 0, w, h); x.strokeStyle = glow ? '#ffb060' : '#ff7a2a'; x.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; x.lineWidth = i % 2 ? 3 : 5; x.beginPath(); x.moveTo(64, 32); x.lineTo(64 + Math.cos(a) * (i % 2 ? 22 : 34), 32 + Math.sin(a) * (i % 2 ? 14 : 24)); x.stroke(); } const g = x.createRadialGradient(64, 32, 0, 64, 32, 16); g.addColorStop(0, glow ? '#fff2c0' : '#ffd080'); g.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = g; x.fillRect(40, 10, 48, 44); if (!glow) { x.strokeStyle = '#ffb060'; x.lineWidth = 3; x.strokeRect(4, 4, w - 8, h - 8); } });
    this.matS = new T.MeshPhysicalMaterial({ map: bild(spreng(false)), emissive: 0xffffff, emissiveMap: bild(spreng(true)), emissiveIntensity: 0.9, roughness: 0.15, clearcoat: 1, envMapIntensity: 1.1 });
    const goldStein = leinwand(128, 64, (x, w, h) => { x.fillStyle = '#f6d27a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b07a1c'; x.lineWidth = 3; x.beginPath(); x.moveTo(w / 2, 10); x.lineTo(w / 2 + 22, h / 2); x.lineTo(w / 2, h - 10); x.lineTo(w / 2 - 22, h / 2); x.closePath(); x.stroke(); x.strokeRect(6, 6, w - 12, h - 12); });
    this.matG = new T.MeshStandardMaterial({ map: bild(goldStein), color: 0xffd98a, metalness: 1, roughness: 0.24, envMapIntensity: 1.35 });
    /* Gold-Riegel (Welt 7): gebürstetes Dunkelgold, vorn ein Bolzen; Schalter: dunkler Sockel mit leuchtendem Knopf */
    const riegelBild = leinwand(128, 64, (x, w, h) => { x.fillStyle = '#c8923a'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(90,50,10,.55)'; x.lineWidth = 1; for (let i = 0; i < h; i += 3) { x.globalAlpha = 0.2 + (i % 7) / 14; x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } x.globalAlpha = 1; x.strokeStyle = '#7a4a10'; x.lineWidth = 4; x.strokeRect(4, 4, w - 8, h - 8); });
    this.matRiegel = new T.MeshStandardMaterial({ map: bild(riegelBild), metalness: 1, roughness: 0.34, envMapIntensity: 1.25 });
    this.riegelGeo = new T.CylinderGeometry(0.075, 0.075, 1, 12); this.riegelGeo.rotateZ(Math.PI / 2);
    this.matSchalter = new T.MeshPhysicalMaterial({ color: 0x34303c, metalness: 0.6, roughness: 0.3, clearcoat: 1, envMapIntensity: 1.1 });
    this.knopfGeo = new T.CylinderGeometry(0.2, 0.24, 0.12, 24);
    this.matKnopf = new T.MeshStandardMaterial({ color: 0xff6a3a, emissive: 0xff3a1a, emissiveIntensity: 1.1, roughness: 0.3 });
    /* Schild-Steine (Welt 9): goldene Platte vorn – nach dem ersten Treffer mit Rissen */
    this.schildGeo = rundKiste(1, 0.4, 0.08, 0.03, 2); this.schildKappe = rundKiste(1, 0.06, 0.24, 0.025, 2);
    this.matSchild = new T.MeshStandardMaterial({ map: bild(goldStein), color: 0xffe6a0, metalness: 1, roughness: 0.18, envMapIntensity: 1.5 });
    const schildRiss = leinwand(128, 64, (x, w, h) => { x.drawImage(goldStein, 0, 0); x.strokeStyle = 'rgba(80,40,0,.9)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(20, 4); x.lineTo(44, 30); x.lineTo(36, 60); x.moveTo(44, 30); x.lineTo(80, 24); x.lineTo(110, 50); x.stroke(); });
    this.matSchildR = new T.MeshStandardMaterial({ map: bild(schildRiss), color: 0xd8b070, metalness: 1, roughness: 0.4, envMapIntensity: 1.1 });
    /* Sternschnuppe (Welt 6): kleine leuchtende Kugel auf dem Stein; verbundene Kristalle (Welt 8): Ring + leuchtender Bogen */
    this.extraGeo = new T.SphereGeometry(0.15, 20, 14);
    this.ketteMats = [0xff5aa0, 0xffc23a, 0x2ad8d0, 0xa070ff, 0x6aff7a].map(c => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.7, metalness: 0.3, roughness: 0.3 }));   // jedes Paar in eigener Farbe
    this.ketteRingGeo = new T.TorusGeometry(0.17, 0.04, 8, 22); this.ketteRingGeo.rotateX(Math.PI / 2);
    this.ketteM = new Map();
    this.steinM = new Map();
    /* Kugeln (bis zu 9) mit Leuchten, kurzem Schweif und weichem Schatten – das Leuchten sieht man auch durch hohe Steine */
    const kG = new T.SphereGeometry(M.R, 28, 18);
    this.kugelMat = new T.MeshPhysicalMaterial({ color: 0xfff5dc, roughness: 0.06, metalness: 0.25, clearcoat: 1, emissive: 0xffc27a, emissiveIntensity: 0.38, envMapIntensity: 1.6 });
    this.feuerMat = new T.MeshPhysicalMaterial({ color: 0xffa040, roughness: 0.2, metalness: 0, emissive: 0xff4a10, emissiveIntensity: 1.4 });
    this.kugelMat0 = this.kugelMat; this.kugelLicht = 0xffffff; this.kugelSpur = 0xffd9a0; this.kugelId = 'kristall';
    this.kugelP = [];
    for (let i = 0; i < 9; i++) {
      const g = new T.Group(), m = new T.Mesh(kG, this.kugelMat); m.castShadow = false; g.add(m);
      const lt = new T.Sprite(new T.SpriteMaterial({ map: this.leuchtTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, opacity: 0.55 })); lt.scale.set(1.3, 1.3, 1); lt.renderOrder = 4; g.add(lt);
      const sch = new T.Mesh(new T.PlaneGeometry(0.75, 0.75), new T.MeshBasicMaterial({ map: this.schattenTex, transparent: true, depthWrite: false })); sch.rotation.x = -Math.PI / 2; sch.position.y = -KY + 0.004;
      g.add(sch); const spur = [];
      for (let k = 0; k < 7; k++) { const s = new T.Sprite(new T.SpriteMaterial({ map: this.leuchtTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 })); this.sz.add(s); s.visible = false; spur.push(s); }
      g.visible = false; this.sz.add(g); this.kugelP.push({ g, m, lt, sch, spur, alt: [], id: null });
    }
    /* Schlitten: Goldbarren mit Edelstein in der Mitte (Look aus der Werkstatt) */
    const P = this.pad = new T.Group(), pr = 0.21;
    this.padMat = new T.MeshStandardMaterial({ color: 0xf6c454, metalness: 1, roughness: 0.2, envMapIntensity: 1.4, emissive: 0x000000 });
    this.padMitte = new T.Mesh(new T.CylinderGeometry(pr, pr, 1, 24, 1, true), this.padMat); this.padMitte.rotation.z = Math.PI / 2; P.add(this.padMitte);
    this.padL = new T.Mesh(new T.SphereGeometry(pr, 20, 14), this.padMat); this.padR = this.padL.clone(); P.add(this.padL, this.padR);
    this.padBandMat = new T.MeshStandardMaterial({ color: 0x5a1e10, roughness: 0.5, metalness: 0.2 });
    this.padB = [new T.Mesh(new T.TorusGeometry(pr * 1.01, 0.035, 8, 24), this.padBandMat), new T.Mesh(new T.TorusGeometry(pr * 1.01, 0.035, 8, 24), this.padBandMat)]; this.padB.forEach(b => { b.rotation.y = Math.PI / 2; P.add(b); });
    this.padSteinMat = new T.MeshPhysicalMaterial({ color: 0xffa236, emissive: 0xff7a10, emissiveIntensity: 0.55, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.93, envMapIntensity: 1.6 });
    this.padStein = new T.Mesh(new T.OctahedronGeometry(0.2, 0), this.padSteinMat); this.padStein.scale.set(1.2, 0.8, 0.9); this.padStein.position.set(0, 0.17, -0.04); P.add(this.padStein);
    this.metallFest = new T.MeshStandardMaterial({ color: 0xf2c04e, metalness: 1, roughness: 0.22, envMapIntensity: 1.25 });
    this.padRohr = [0, 1].map(() => { const m = new T.Mesh(new T.CylinderGeometry(0.06, 0.08, 0.42, 12), this.metallFest); m.rotation.x = Math.PI / 2; m.position.y = 0.2; m.visible = false; P.add(m); return m; });
    const ps = this.padSch = new T.Mesh(new T.PlaneGeometry(1, 0.9), new T.MeshBasicMaterial({ map: this.schattenTex, transparent: true, depthWrite: false })); ps.rotation.x = -Math.PI / 2; ps.position.y = -0.215; P.add(ps);
    P.position.set(0, 0.22, fz(M.PY)); this.sz.add(P);
    /* Schutznetz */
    this.netz = new T.Mesh(new T.BoxGeometry(M.W, 0.06, 0.07), new T.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0.9 })); this.netz.position.set(0, 0.06, fz(0.32)); this.netz.visible = false; this.sz.add(this.netz);
    /* hintere Leuchtkante: zeigt ab Welt 2 die Decken-Regel (rot aufblitzen, wenn die Kugel sie trifft) */
    this.deckeMat = new T.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.5 }); this.deckeL = new T.Mesh(new T.BoxGeometry(M.W, 0.04, 0.06), this.deckeMat); this.deckeL.position.set(0, 0.03, fz(M.L) + 0.04); this.deckeL.visible = false; this.sz.add(this.deckeL); this.deckeBlitz = 0;
    /* Bonusteile: Kapsel + Symbol darüber */
    this.kapselGeo = new T.CapsuleGeometry(0.25, 0.66, 6, 16); this.kapselGeo.rotateZ(Math.PI / 2);
    this.tropfenGeo = new T.SphereGeometry(0.32, 18, 12); this.tropfenGeo.scale(1, 1.25, 1);
    this.frostGeo = new T.OctahedronGeometry(0.34, 0); this.frostGeo.scale(0.8, 1.3, 0.8);
    this.kapselGut = new T.MeshStandardMaterial({ color: 0xffcf4a, metalness: 0.85, roughness: 0.2, emissive: 0x7a4a00, emissiveIntensity: 0.35, envMapIntensity: 1.4 });
    this.kapselPech = new T.MeshPhysicalMaterial({ color: 0x8e1022, metalness: 0.3, roughness: 0.18, clearcoat: 1, emissive: 0x3a0008, emissiveIntensity: 0.5 });
    this.tropfenMat = new T.MeshPhysicalMaterial({ color: 0xffa236, emissive: 0xff7a10, emissiveIntensity: 0.55, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.93 });
    this.frostMat = new T.MeshPhysicalMaterial({ color: 0xc8f0ff, emissive: 0x3aa0e0, emissiveIntensity: 0.6, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.9, flatShading: true });
    this.ikonM = {}; this.kapselM = new Map();
    /* Kanonen-Schüsse */
    this.schussGeo = new T.CylinderGeometry(0.05, 0.05, 0.42, 8); this.schussGeo.rotateX(Math.PI / 2); this.schussMat = new T.MeshBasicMaterial({ color: 0xfff0b0 }); this.schussM = new Map();
    /* Tore: leuchtende Ringe im Boden, beide in derselben Farbe */
    const wirbel = leinwand(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.35, 'rgba(170,120,255,.75)'); g.addColorStop(0.8, 'rgba(60,200,255,.35)'); g.addColorStop(1, 'rgba(60,200,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 3; for (let i = 0; i < 4; i++) { x.beginPath(); for (let t = 0; t < 1; t += 0.02) { const a = i / 4 * TAU + t * 4.2, rr = 8 + t * 50; x.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr); } x.stroke(); } });
    const wT = bild(wirbel);
    this.torM = [0, 1].map(() => {
      const g = new T.Group();
      const ring = new T.Mesh(new T.TorusGeometry(0.42, 0.07, 10, 40), new T.MeshStandardMaterial({ color: 0xd8c8ff, metalness: 0.9, roughness: 0.2, emissive: 0x6a3aff, emissiveIntensity: 0.55, envMapIntensity: 1.3 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring);
      const sch = new T.Mesh(new T.CircleGeometry(0.4, 32), new T.MeshBasicMaterial({ map: wT, transparent: true, depthWrite: false })); sch.rotation.x = -Math.PI / 2; sch.position.y = 0.03; g.add(sch);
      const lt = new T.Sprite(new T.SpriteMaterial({ map: this.weissTex, color: 0x9a7aff, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.45 })); lt.scale.set(1.8, 1.8, 1); lt.position.y = 0.2; g.add(lt);
      g.visible = false; this.sz.add(g); return g;
    });
    this.neuesBauen();
    /* Splitter: viele kleine Edelstein-Scherben (ein Zeichenaufruf für alle) */
    const N = this.nSplit = 300;
    this.split = new T.InstancedMesh(new T.TetrahedronGeometry(0.1, 0), new T.MeshStandardMaterial({ roughness: 0.2, metalness: 0.1, envMapIntensity: 1.4 }), N);
    this.split.instanceMatrix.setUsage(T.DynamicDrawUsage); this.split.frustumCulled = false; this.split.castShadow = false;
    const weiss = new T.Color(1, 1, 1); for (let i = 0; i < N; i++) this.split.setColorAt(i, weiss);
    this.splitD = []; for (let i = 0; i < N; i++) this.splitD.push({ an: false, p: new T.Vector3(), v: new T.Vector3(), r: new T.Euler(), w: new T.Vector3(), t: 0, d: 1, s: 1 });
    this.split.count = N; this.mx = new T.Matrix4(); this.q = new T.Quaternion(); this.sc = new T.Vector3(); this.splitLeer(); this.sz.add(this.split); this.splitI = 0;
    /* kurze Lichtblitze bei Treffern */
    this.blitze = []; for (let i = 0; i < 12; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: this.weissTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 })); s.visible = false; this.sz.add(s); this.blitze.push({ s, t: 1, d: 0.2, gr: 1 }); }
    this.blitzI = 0;
    fest(this.split);
  }
  splitLeer() { this.mx.makeScale(0, 0, 0); for (let i = 0; i < this.nSplit; i++) this.split.setMatrixAt(i, this.mx); this.split.instanceMatrix.needsUpdate = true; }

  /* ───── Truhe, Käfer-Eier, Zündschnur, Käfer, Juwelen, Magnetplatten, Spezialschläge ───── */
  neuesBauen() {
    /* Schatztruhe: dunkles Holz mit Goldbeschlägen, gewölbter Deckel, Schloss vorn */
    const holz = leinwand(128, 64, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9a5426'); g.addColorStop(1, '#4e240c'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(30,10,0,.42)'; x.lineWidth = 1.2; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(0, 4 + i * 7); x.bezierCurveTo(w * 0.3, 2 + i * 7 + (i % 3), w * 0.7, 6 + i * 7 - (i % 2) * 2, w, 4 + i * 7); x.stroke(); } x.fillStyle = '#e8b04a'; x.fillRect(0, 0, w, 6); x.fillRect(0, h - 6, w, 6); x.fillRect(16, 0, 10, h); x.fillRect(w - 26, 0, 10, h); x.fillStyle = 'rgba(255,240,180,.8)'; x.fillRect(0, 0, w, 2); x.fillRect(16, 0, 2, h); x.fillRect(w - 26, 0, 2, h); });
    this.matTruhe = new T.MeshStandardMaterial({ map: bild(holz), roughness: 0.5, metalness: 0.2, envMapIntensity: 0.9 });
    this.deckelGeo = new T.CylinderGeometry(0.23, 0.23, 1, 18, 1, false, 0, Math.PI); this.deckelGeo.rotateZ(Math.PI / 2);
    this.schlossGeo = rundKiste(0.16, 0.18, 0.06, 0.02, 2);
    /* Käfer-Eier: gesprenkelt (Krabbler violett mit Glut-Punkten, Flicker jadegrün mit Gold) */
    const ei = (grund, punkt) => bild(leinwand(64, 64, (x, w, h) => { x.fillStyle = grund; x.fillRect(0, 0, w, h); const r = zz(9); x.fillStyle = punkt; for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(r() * w, r() * h, 2 + r() * 4, 0, TAU); x.fill(); } }));
    this.eiGeo = new T.SphereGeometry(0.17, 20, 14); this.eiGeo.scale(1, 1.3, 1);
    this.eiMat = { krabbler: new T.MeshPhysicalMaterial({ map: ei('#9a5ad0', '#ffb04a'), roughness: 0.25, clearcoat: 1, emissive: 0x5a2080, emissiveIntensity: 0.45 }), flicker: new T.MeshPhysicalMaterial({ map: ei('#3ad0a8', '#fff07a'), roughness: 0.25, clearcoat: 1, emissive: 0x108060, emissiveIntensity: 0.45 }) };
    /* Zündschnur: dunkle Kordel, an der Spitze ein Funke */
    this.schnurMat = new T.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.9 });
    this.glutTex = bild(weich('rgba(255,230,160,1)', 'rgba(255,90,20,0)'));
    /* Käfer: glänzender Panzer, Kopf mit Leuchtaugen, sechs Beine (laufen), weicher Schatten */
    const panzer = (grund, punkt, glow) => { const c = leinwand(128, 128, (x, w, h) => { x.fillStyle = glow ? '#000' : grund; x.fillRect(0, 0, w, h); x.fillStyle = punkt; for (const [px, py, r] of [[40, 40, 10], [88, 40, 10], [34, 76, 8], [94, 76, 8], [64, 98, 9], [64, 58, 7]]) { x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); } if (!glow) { x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(62, 0, 4, h); } }); return bild(c); };
    const kaeferVorlage = (art) => {
      const g = new T.Group(), kr = art === 'krabbler';
      const pm = new T.MeshPhysicalMaterial({ color: 0xffffff, map: panzer(kr ? '#3a1250' : '#137a5a', kr ? '#ff8a2a' : '#ffd86a', false), emissive: 0xffffff, emissiveMap: panzer('', kr ? '#ff6a10' : '#ffe08a', true), emissiveIntensity: 0.55, roughness: 0.18, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.3 });
      const kp = new T.Mesh(new T.SphereGeometry(0.3, 24, 16, 0, TAU, 0, Math.PI / 2), pm); kp.scale.set(0.95, 0.62, 1.22); kp.position.y = 0.1; kp.castShadow = false; g.add(kp);
      const bauch = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.1, 22), new T.MeshStandardMaterial({ color: 0x1a0e14, roughness: 0.6 })); bauch.scale.set(0.95, 1, 1.22); bauch.position.y = 0.07; g.add(bauch);
      const km = new T.MeshStandardMaterial({ color: 0x1c1018, roughness: 0.35, metalness: 0.3 });
      const kopf = new T.Mesh(new T.SphereGeometry(0.14, 18, 12), km); kopf.scale.set(1, 0.8, 0.9); kopf.position.set(0, 0.12, 0.38); g.add(kopf);
      const aug = new T.MeshBasicMaterial({ color: kr ? 0xffd040 : 0x9affff });
      for (const s of [-1, 1]) { const a = new T.Mesh(new T.SphereGeometry(0.035, 10, 8), aug); a.position.set(s * 0.065, 0.16, 0.48); g.add(a); const f = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.2, 6), km); f.position.set(s * 0.07, 0.17, 0.56); f.rotation.set(1.2, 0, -s * 0.4); g.add(f); }
      for (const s of [-1, 1]) for (const z of [-0.18, 0.02, 0.22]) { const b = new T.Group(), l = new T.Mesh(new T.CylinderGeometry(0.02, 0.016, 0.3, 6), km); l.position.x = s * 0.14; l.rotation.z = s * 1.15; b.add(l); b.position.set(s * 0.2, 0.08, z); b.userData.bein = 1; g.add(b); }
      if (!kr) {   // Flicker: zarte Flügel
        const fl = new T.MeshBasicMaterial({ map: this.weissTex, color: 0x9affea, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
        for (const s of [-1, 1]) { const h = new T.Group(), m = new T.Mesh(new T.CircleGeometry(0.28, 20), fl); m.scale.set(0.55, 1, 1); m.rotation.x = -Math.PI / 2; m.position.set(s * 0.16, 0, -0.08); h.add(m); h.position.set(0, 0.24, 0.05); h.userData.fluegel = s; g.add(h); }
      }
      const lt = new T.Sprite(new T.SpriteMaterial({ map: this.weissTex, color: kr ? 0xff7a2a : 0x6affe0, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.35 })); lt.scale.set(1.3, 1.3, 1); lt.position.y = 0.2; g.add(lt);
      const sch = new T.Mesh(new T.PlaneGeometry(0.95, 1.1), new T.MeshBasicMaterial({ map: this.schattenTex, transparent: true, depthWrite: false })); sch.rotation.x = -Math.PI / 2; sch.position.y = 0.006; g.add(sch);
      return g;
    };
    this.kaeferV = { krabbler: kaeferVorlage('krabbler'), flicker: kaeferVorlage('flicker') }; this.kaeferM = new Map();
    /* Juwelen */
    this.juwelGeo = new T.OctahedronGeometry(0.25, 0); this.juwelGeo.scale(1, 1.3, 1); this.juwelM = new Map();
    this.juwelLt = new T.SpriteMaterial({ map: this.leuchtTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.7 });
    /* Magnetplatten: dunkle Metallscheibe mit Hufeisen-Zeichen, ein Ring zeigt, wie weit der Magnet zieht */
    const mz = leinwand(128, 128, (x, w, h) => {
      const g = x.createRadialGradient(64, 64, 10, 64, 64, 64); g.addColorStop(0, '#3a4458'); g.addColorStop(1, '#1a1e2a'); x.fillStyle = g; x.beginPath(); x.arc(64, 64, 63, 0, TAU); x.fill();
      x.strokeStyle = '#8aa0c0'; x.lineWidth = 3; x.beginPath(); x.arc(64, 64, 58, 0, TAU); x.stroke();
      x.lineCap = 'butt'; x.lineWidth = 16; x.strokeStyle = '#d23a3a'; x.beginPath(); x.arc(64, 60, 26, Math.PI, Math.PI * 1.5); x.stroke(); x.strokeStyle = '#2a6ae0'; x.beginPath(); x.arc(64, 60, 26, Math.PI * 1.5, TAU); x.stroke();
      x.fillStyle = '#d23a3a'; x.fillRect(30, 60, 16, 24); x.fillStyle = '#2a6ae0'; x.fillRect(82, 60, 16, 24); x.fillStyle = '#e8eef8'; x.fillRect(30, 84, 16, 10); x.fillRect(82, 84, 16, 10);
    });
    this.magnetBild = bild(mz); this.magnetGeo = new T.CylinderGeometry(0.62, 0.7, 0.05, 40); this.magnetMat = new T.MeshStandardMaterial({ color: 0x2a3140, metalness: 0.85, roughness: 0.3, envMapIntensity: 1.2 });
    this.magnetObenGeo = new T.CircleGeometry(0.6, 40); this.magnetObenGeo.rotateX(-Math.PI / 2); this.magnetObenMat = new T.MeshStandardMaterial({ map: this.magnetBild, metalness: 0.5, roughness: 0.35, transparent: true });
    this.magnetM = [];
    /* Zielturbo: türkise Kugel und eine Reihe kleiner Punkte zum Ziel */
    this.kugelZielMat = new T.MeshPhysicalMaterial({ color: 0xd8fffa, roughness: 0.06, metalness: 0.2, clearcoat: 1, emissive: 0x18d0c0, emissiveIntensity: 0.9, envMapIntensity: 1.4 });
    this.glutMat = new T.MeshPhysicalMaterial({ color: 0xffd0a0, roughness: 0.15, emissive: 0xff3a00, emissiveIntensity: 1.6 });
    this.zielPunkte = []; for (let i = 0; i < 12; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: this.weissTex, color: 0x40fff0, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.8 })); s.scale.set(0.22, 0.22, 1); s.visible = false; this.sz.add(s); this.zielPunkte.push(s); }
    /* Endlos-Turm: rote Gefahrenlinie auf dem Tisch */
    const streif = leinwand(256, 32, (x, w, h) => { x.fillStyle = 'rgba(255,60,40,.0)'; x.fillRect(0, 0, w, h); for (let i = -2; i < 20; i++) { x.fillStyle = i % 2 ? 'rgba(255,70,50,.85)' : 'rgba(40,10,0,.7)'; x.beginPath(); x.moveTo(i * 16, h); x.lineTo(i * 16 + 16, h); x.lineTo(i * 16 + 32, 0); x.lineTo(i * 16 + 16, 0); x.fill(); } });
    this.gefahr = new T.Mesh(new T.PlaneGeometry(M.W, 0.22), new T.MeshBasicMaterial({ map: bild(streif, [3, 1]), transparent: true, opacity: 0.75, depthWrite: false })); this.gefahr.rotation.x = -Math.PI / 2; this.gefahr.position.y = 0.012; this.gefahr.visible = false; this.sz.add(this.gefahr);
    /* Druckwellen (Stoßwelle, Magnet an, Zeitlupe) und Blitzschläge */
    this.wellen = []; for (let i = 0; i < 6; i++) { const m = new T.Mesh(new T.RingGeometry(0.86, 1, 64), new T.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; m.visible = false; this.sz.add(m); this.wellen.push({ m, t: 1, d: 1, r: 1 }); }
    const bolz = leinwand(64, 512, (x, w, h) => { x.strokeStyle = 'rgba(255,255,255,1)'; x.lineJoin = 'round'; x.shadowColor = '#8ae8ff'; x.shadowBlur = 12; let px = 32; x.lineWidth = 6; x.beginPath(); x.moveTo(px, 0); const r = zz(3); for (let y = 0; y <= h; y += 36) { px = 32 + (r() - 0.5) * 34; x.lineTo(px, y); } x.stroke(); x.lineWidth = 2.5; x.stroke(); });
    this.sogR = []; for (let i = 0; i < 3; i++) { const m = new T.Mesh(new T.RingGeometry(0.9, 1, 56), new T.MeshBasicMaterial({ color: 0x8af0ff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; this.sz.add(m); this.sogR.push(m); }
    this.bolzTex = bild(bolz); this.bolzen = [];
    this.funken = []; for (let i = 0; i < 4; i++) { const g = new T.Group(), m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: this.bolzTex, color: 0xb8e0ff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.rotation.x = -Math.PI / 2; g.add(m); g.visible = false; this.sz.add(g); this.funken.push({ g, m, t: 1 }); } for (let i = 0; i < 8; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: this.bolzTex, color: 0xd8f6ff, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 })); s.scale.set(0.9, 7, 1); s.center.set(0.5, 0); s.visible = false; this.sz.add(s); this.bolzen.push({ s, t: 1 }); }
    this.hell = 1; this.goldAn = false;
  }
  welle(x, z, r, farbe, d) { const w = this.wellen.find(o => !o.m.visible) || this.wellen[0]; w.t = 0; w.d = d || 0.5; w.r = r; w.m.position.x = x; w.m.position.z = z; w.m.material.color.copy(farbe || new T.Color(0xffe0a0)); w.m.visible = true; }
  wellenTakt(dt) {
    let an = false;
    for (const w of this.wellen) { if (!w.m.visible) continue; w.t += dt; const f = w.t / w.d; if (f >= 1) { w.m.visible = false; continue; } an = true; const s = w.r * (0.15 + f * 0.85); w.m.scale.set(s, s, s); w.m.material.opacity = (1 - f) * 0.85; }
    for (const b of this.bolzen) { if (!b.s.visible) continue; b.t += dt; if (b.t >= 0.4) { b.s.visible = false; continue; } an = true; b.s.material.opacity = (1 - b.t / 0.4) * (b.t < 0.06 ? 1 : 0.8 + Math.random() * 0.2); }
    for (const f of this.funken) { if (!f.g.visible) continue; f.t += dt; if (f.t >= 0.32) { f.g.visible = false; continue; } an = true; f.m.material.opacity = (1 - f.t / 0.32) * (0.75 + Math.random() * 0.25); }
    for (const o of this.nabeM || []) { if (o.blitz <= 0) continue; o.blitz = Math.max(0, o.blitz - dt * 3); an = true; }
    return an;
  }
  hellSetzen(ziel, dt) {
    if (this.hell === ziel && !this.hellNeu) return; this.hellNeu = false;
    this.hell = dt == null ? ziel : this.hell + (ziel - this.hell) * Math.min(1, dt * 2.5); if (Math.abs(ziel - this.hell) < 0.01) this.hell = ziel;
    const th = this.th, h = this.hell; this.hemi.intensity = th.hemi[2] * h; this.sonne.intensity = th.sonne[1] * h; this.gegen.intensity = th.gegen[1] * h; this.sz.environmentIntensity = 0.85 * (0.2 + 0.8 * h);
  }
  funke1(x1, z1, x2, z2) {
    const f = this.funken.find(o => !o.g.visible) || this.funken[0], dx = x2 - x1, dz = z2 - z1, l = Math.hypot(dx, dz) || 0.1;
    f.t = 0; f.g.visible = true; f.g.position.set((x1 + x2) / 2, SY + 0.3, (z1 + z2) / 2); f.g.rotation.y = Math.atan2(-dx, -dz); f.m.scale.set(0.42, l, 1); f.m.material.opacity = 1;
  }
  /* die mitgenommene Sammel-Kugel: Muster, Leuchten und Schweif in ihren Farben */
  setzeKugel(id) {
    id = id || 'kristall'; if (this.kugelId === id) return; this.kugelId = id;
    const t = KX.kugelTeile(id), K = KX.KUGELN;
    if (this.kugelMatEig) { this.kugelMatEig.dispose(); if (this.kugelMatEig.map) this.kugelMatEig.map.dispose(); this.kugelMatEig = null; }
    if (!t.length) { this.kugelMat = this.kugelMat0; this.kugelLicht = 0xffffff; this.kugelSpur = 0xffd9a0; return; }
    const A = K[t[0]], B = t[1] ? K[t[1]] : null, r = zz(t.join('').length * 7 + 3);
    const lw = leinwand(256, 128, (x, w, h) => {
      kugelMuster(x, w, h, t[0], r);
      if (B) { x.save(); x.globalAlpha = 0.55; x.fillStyle = B.b; x.beginPath(); for (let u = 0; u <= w; u += 4) { const y = h * 0.5 + Math.sin(u / w * TAU * 2) * h * 0.22; if (u) x.lineTo(u, y); else x.moveTo(u, y); } x.lineTo(w, h); x.lineTo(0, h); x.closePath(); x.fill(); x.restore(); kugelMuster(x, w, h, t[1], r, true); }
    });
    const tex = bild(lw), eisen = t.indexOf('eisen') >= 0, glow = new T.Color(A.glow); if (B) glow.lerp(new T.Color(B.glow), 0.5);
    this.kugelMatEig = this.kugelMat = new T.MeshPhysicalMaterial({ map: tex, roughness: eisen ? 0.22 : 0.08, metalness: eisen ? 0.75 : 0.2, clearcoat: 1, clearcoatRoughness: 0.08, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: t.indexOf('lava') >= 0 ? 0.55 : 0.22, envMapIntensity: 1.5 });
    this.kugelLicht = glow.getHex(); this.kugelSpur = glow.clone().lerp(new T.Color(1, 1, 1), 0.35).getHex();
  }
  bolzen1(x, z) { const b = this.bolzen.find(o => !o.s.visible) || this.bolzen[0]; b.t = 0; b.s.position.set(x, 0.1, z); b.s.visible = true; b.s.material.opacity = 1; }
  /* Karussell: goldene Nabe mit Edelstein, Speichen zu den Steinen, ein feiner Laufring auf dem Boden */
  nabenBauen(p) {
    for (const o of this.nabeM || []) { this.sz.remove(o.g); o.g.traverse(m => { if (m.geometry && m.geometry !== this.nabeGeo && m.geometry !== this.nabeKopfGeo) m.geometry.dispose(); }); o.ring.material.dispose(); }
    this.nabeM = [];
    if (!(p.naben || []).length) return;
    if (!this.nabeGeo) {
      this.nabeGeo = new T.CylinderGeometry(0.4, 0.46, 0.42, 40); this.nabeKopfGeo = new T.OctahedronGeometry(0.2, 0);
      this.nabeMat = new T.MeshPhysicalMaterial({ color: 0xe2b252, metalness: 0.95, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.15, envMapIntensity: 1.4 });
      this.speicheMat = new T.MeshStandardMaterial({ color: 0xc8963a, metalness: 0.9, roughness: 0.35, envMapIntensity: 1.2 });
    }
    const kante = new T.Color(this.th ? this.th.kante : 0xffe0a0);
    for (const N of p.naben) {
      const g = new T.Group(); g.position.set(N.x, 0, fz(N.y));
      const ring = new T.Mesh(new T.RingGeometry(N.rad - 0.05, N.rad + 0.05, 96), new T.MeshBasicMaterial({ color: kante, transparent: true, opacity: 0.26, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.011; g.add(ring);
      const dreh = new T.Group(); g.add(dreh);
      const hub = new T.Mesh(this.nabeGeo, this.nabeMat); hub.position.y = 0.21; hub.castShadow = true; hub.receiveShadow = true; dreh.add(hub);
      const kopf = new T.Mesh(this.nabeKopfGeo, this.matF ? this.matF[0] : this.nabeMat); kopf.position.y = 0.58; kopf.scale.set(1, 1.3, 1); dreh.add(kopf);
      const lang = Math.max(0.2, N.rad - 0.42 - 0.34);
      for (const st of p.steine) if (st.kar && st.kar.cx === N.x && st.kar.cy === N.y) {
        const sp = new T.Mesh(new T.BoxGeometry(lang, 0.05, 0.08), this.speicheMat); const a = st.kar.a0, m = 0.42 + lang / 2;
        sp.position.set(Math.cos(a) * m, 0.03, -Math.sin(a) * m); sp.rotation.y = a; dreh.add(sp);
      }
      this.sz.add(g); this.nabeM.push({ g, dreh, ring, kopf, n: N, blitz: 0 });
    }
  }
  /* Magnetplatten eines Levels anlegen */
  /* Prallecken: goldene Keile mit Gummikante in der Farbe der Welt – blitzen auf, wenn die Kugel abprallt */
  eckenBauen(p) {
    if (!this.eckMat) this.eckMat = new T.MeshPhysicalMaterial({ color: 0xd9a84a, metalness: 0.92, roughness: 0.26, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 1.35 });
    for (const o of this.eckM || []) { this.sz.remove(o.g); o.g.traverse(m => { if (m.geometry) m.geometry.dispose(); }); o.gm.dispose(); }
    this.eckM = [];
    const kante = new T.Color(this.th ? this.th.kante : 0x9fe8ff);
    for (const E of p.ecken || []) {
      const g = new T.Group(), sh = new T.Shape();
      E.pk.forEach(([x, y], i) => { const sx = x, sy = y - M.L / 2; if (i) sh.lineTo(sx, sy); else sh.moveTo(sx, sy); }); sh.closePath();
      const geo = new T.ExtrudeGeometry(sh, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3 }); geo.rotateX(-Math.PI / 2);
      const body = new T.Mesh(geo, this.eckMat); body.position.y = 0.04; body.castShadow = true; body.receiveShadow = true; g.add(body);
      const gm = new T.MeshStandardMaterial({ color: kante, emissive: kante, emissiveIntensity: 0.35, roughness: 0.45, metalness: 0.1 });
      for (const K of E.kanten) {
        const x1 = K.ax, z1 = fz(K.ay), x2 = K.ax + K.ex, z2 = fz(K.ay + K.ey), len = Math.hypot(x2 - x1, z2 - z1);
        const band = new T.Mesh(new T.BoxGeometry(len * 0.92, 0.13, 0.08), gm);
        band.position.set((x1 + x2) / 2 + K.nx * 0.07, 0.22, (z1 + z2) / 2 - K.ny * 0.07); band.rotation.y = Math.atan2(-(z2 - z1), x2 - x1); g.add(band);
      }
      this.sz.add(g); this.eckM.push({ g, gm, blitz: 0 });
    }
  }
  eckenTakt(dt) {
    let an = false;
    for (const o of this.eckM || []) { if (o.blitz <= 0) continue; o.blitz = Math.max(0, o.blitz - dt * 3.2); o.gm.emissiveIntensity = 0.35 + o.blitz * 2.4; an = true; }
    return an;
  }
  magneteBauen(p) {
    for (const o of this.magnetM) { this.sz.remove(o.g); o.ring.geometry.dispose(); o.ring.material.dispose(); o.innen.forEach(r => r.material.dispose()); o.lt.material.dispose(); } this.magnetM = [];
    for (const m of p.magnete || []) {
      const g = new T.Group(); g.position.set(m.x, 0, fz(m.y));
      const s = new T.Mesh(this.magnetGeo, this.magnetMat); s.position.y = 0.026; s.receiveShadow = true; g.add(s);
      const o = new T.Mesh(this.magnetObenGeo, this.magnetObenMat); o.position.y = 0.053; g.add(o);
      const ring = new T.Mesh(new T.RingGeometry(m.r - 0.07, m.r, 72), new T.MeshBasicMaterial({ color: 0x5aa0ff, transparent: true, opacity: 0.2, blending: T.AdditiveBlending, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.014; g.add(ring);
      const innen = [0, 1].map(() => { const r = new T.Mesh(new T.RingGeometry(0.9, 1, 48), new T.MeshBasicMaterial({ color: 0x7ac0ff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.y = 0.02; r.visible = false; g.add(r); return r; });
      const lt = new T.Sprite(new T.SpriteMaterial({ map: this.weissTex, color: 0x6ab0ff, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 })); lt.scale.set(2.6, 2.6, 1); lt.position.y = 0.3; g.add(lt);
      this.sz.add(g); this.magnetM.push({ g, ring, innen, lt, m, t: 0, st: '' });
    }
  }

  /* ───── Kulisse einer Welt bauen (alte wird weggeräumt) ───── */
  thema(name) {
    if (!THEMEN[name]) name = 'bernstein';
    if (this.thName === name) return false;
    this.kulisseWeg(); this.thName = name; const th = this.th = THEMEN[name], sz = this.sz, W = M.W, L = M.L;
    const kg = this.kg = new T.Group(); sz.add(kg); const texe = this.kTex = [], mats = this.kMat = [];
    const tex = (c, w) => { const t = bild(c, w); texe.push(t); return t; }, mat = m => { mats.push(m); return m; };
    /* Spiegel-Umgebung: Kuppel und vier Lichtflächen in den Farben der Welt */
    const es = new T.Scene(), kup = new T.Mesh(new T.SphereGeometry(10, 24, 12), new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true })), kp = kup.geometry.attributes.position, kc = new Float32Array(kp.count * 3);
    for (let i = 0; i < kp.count; i++) { const h = kp.getY(i) / 10, a = h > 0 ? 0.42 + h * 0.6 : 0.12 + (h + 1) * 0.2; kc[i * 3] = a * th.kuppel[0]; kc[i * 3 + 1] = a * th.kuppel[1]; kc[i * 3 + 2] = a * th.kuppel[2]; }
    kup.geometry.setAttribute('color', new T.BufferAttribute(kc, 3)); es.add(kup);
    [[-5, 7, 4, 5, 3], [6, 6, 2, 3, 5], [0, 9, -3, 9, 2], [0, 2.5, 9, 6, 1.4]].forEach((q, i) => { const f = th.paneele[i], m = new T.Mesh(new T.PlaneGeometry(q[3], q[4]), new T.MeshBasicMaterial({ color: new T.Color(f[0], f[1], f[2]), side: T.DoubleSide })); m.position.set(q[0], q[1], q[2]); m.lookAt(0, 0, 0); es.add(m); });
    const pm = new T.PMREMGenerator(this.r); this.env = pm.fromScene(es, 0.03).texture; pm.dispose(); sz.environment = this.env; sz.environmentIntensity = 0.85;
    es.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    /* Licht und Himmel */
    this.hemi.color.set(th.hemi[0]); this.hemi.groundColor.set(th.hemi[1]); this.hemi.intensity = th.hemi[2];
    this.sonne.color.set(th.sonne[0]); this.sonne.intensity = th.sonne[1]; this.gegen.color.set(th.gegen[0]); this.gegen.intensity = th.gegen[1];
    this.r.toneMappingExposure = th.belicht; this.hell = 1;
    sz.background = tex(leinwand(th.sternchen ? 512 : 4, th.sternchen ? 512 : 256, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h); th.himmel.forEach((c, i) => g.addColorStop([0, 0.45, 0.8, 1][i], c)); x.fillStyle = g; x.fillRect(0, 0, w, h);
      if (th.sternchen) { const r = zz(77); for (let i = 0; i < th.sternchen; i++) { const sx = r() * w, sy = r() * h * 0.7, gr = r() < 0.08 ? 1.8 : 0.5 + r() * 0.8; x.globalAlpha = 0.35 + r() * 0.6; x.fillStyle = r() < 0.2 ? '#cfe0ff' : '#ffffff'; x.beginPath(); x.arc(sx, sy, gr, 0, TAU); x.fill(); } x.globalAlpha = 1; }
    }));
    sz.fog = new T.Fog(th.nebel, 24, 72); this.passen = null;
    /* Spieltisch mit Einlage */
    const tm = th.tisch, tisch = leinwand(512, 704, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, tm.g[0]); g.addColorStop(0.5, tm.g[1]); g.addColorStop(1, tm.g[2]); x.fillStyle = g; x.fillRect(0, 0, w, h);
      tm.a.forEach(([f, n, b], i) => adern(x, w, h, n, f, b, [11, 23, 37][i]));
      if (tm.punkte) { const r = zz(5); x.fillStyle = tm.linie; for (let i = 0; i < 140; i++) { x.globalAlpha = 0.25 + r() * 0.5; x.beginPath(); x.arc(r() * w, r() * h, 0.6 + r() * 1.4, 0, TAU); x.fill(); } x.globalAlpha = 1; }
      x.strokeStyle = tm.linie; x.globalAlpha = 0.9; x.lineWidth = 5; x.strokeRect(12, 12, w - 24, h - 24); x.lineWidth = 1.6; x.strokeRect(24, 24, w - 48, h - 48);
      const cx = w / 2, cy = h * 0.42; x.globalAlpha = 0.2; x.lineWidth = 2;
      if (tm.muster === 'flocke') {
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU - Math.PI / 2, ex = cx + Math.cos(a) * 200, ey = cy + Math.sin(a) * 200; x.beginPath(); x.moveTo(cx, cy); x.lineTo(ex, ey); x.stroke(); for (const t of [0.35, 0.6, 0.82]) { const px = cx + Math.cos(a) * 200 * t, py = cy + Math.sin(a) * 200 * t, l = 46 * (1 - t * 0.5); for (const s of [-1, 1]) { x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a + s * 0.7) * l, py + Math.sin(a + s * 0.7) * l); x.stroke(); } } }
        for (const rr of [60, 130]) { x.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * TAU - Math.PI / 2; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.stroke(); }
      } else if (tm.muster === 'muschel') {
        for (let i = 0; i < 11; i++) { const a = Math.PI + (i / 10) * Math.PI; x.beginPath(); x.moveTo(cx, cy + 80); x.lineTo(cx + Math.cos(a) * 200, cy + 80 + Math.sin(a) * 200); x.stroke(); }
        for (const rr of [70, 130, 200]) { x.beginPath(); x.arc(cx, cy + 80, rr, Math.PI, TAU); x.stroke(); }
      } else if (tm.muster === 'sternbild') {
        const r = zz(31), pk = []; for (let i = 0; i < 9; i++) pk.push([cx + (r() - 0.5) * 360, cy + (r() - 0.5) * 360]);
        x.globalAlpha = 0.28; x.beginPath(); pk.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke();
        x.globalAlpha = 0.55; x.fillStyle = tm.rosette; pk.forEach(p => { x.beginPath(); x.arc(p[0], p[1], 4, 0, TAU); x.fill(); });
        x.globalAlpha = 0.2; for (const rr of [96, 204]) { x.beginPath(); x.arc(cx, cy, rr, 0, TAU); x.stroke(); }
      } else if (tm.muster === 'stern8') {
        x.globalAlpha = 0.26; for (const rr of [62, 128, 196]) for (const off of [0, Math.PI / 4]) { x.beginPath(); for (let i = 0; i <= 4; i++) { const a = off + i / 4 * TAU; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.stroke(); }
        for (const rr of [92, 160]) { x.beginPath(); x.arc(cx, cy, rr, 0, TAU); x.stroke(); }
      } else if (tm.muster === 'bluete') {
        const bl = (px, py, rr) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; x.beginPath(); x.ellipse(px + Math.cos(a) * rr * 0.55, py + Math.sin(a) * rr * 0.55, rr * 0.5, rr * 0.32, a, 0, TAU); x.stroke(); } };
        x.globalAlpha = 0.24; bl(cx, cy, 170); bl(cx, cy, 80); const r = zz(13); for (let i = 0; i < 8; i++) bl(50 + r() * (w - 100), 50 + r() * (h - 100), 16 + r() * 16);
      } else if (tm.muster === 'wind') {
        for (let k = 0; k < 3; k++) { x.beginPath(); for (let t = 0; t <= 1; t += 0.01) { const a = k / 3 * TAU + t * 8.5, rr = 12 + t * 196; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.stroke(); }
        for (const rr of [110, 204]) { x.beginPath(); x.arc(cx, cy, rr, 0, TAU); x.stroke(); }
      } else if (tm.muster === 'krone') {
        for (const rr of [100, 204]) { x.beginPath(); x.arc(cx, cy, rr, 0, TAU); x.stroke(); }
        x.globalAlpha = 0.3; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - 64, cy + 44); x.lineTo(cx - 76, cy - 36); x.lineTo(cx - 36, cy - 2); x.lineTo(cx, cy - 58); x.lineTo(cx + 36, cy - 2); x.lineTo(cx + 76, cy - 36); x.lineTo(cx + 64, cy + 44); x.closePath(); x.stroke();
        x.lineWidth = 2; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; x.beginPath(); x.arc(cx + Math.cos(a) * 152, cy + Math.sin(a) * 152, 9, 0, TAU); x.stroke(); }
      } else {
        for (const rr of [62, 96, 150, 204]) { x.beginPath(); x.arc(cx, cy, rr, 0, TAU); x.stroke(); }
        for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; x.beginPath(); x.moveTo(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62); x.lineTo(cx + Math.cos(a) * (i % 2 ? 150 : 204), cy + Math.sin(a) * (i % 2 ? 150 : 204)); x.stroke(); }
      }
      x.globalAlpha = 0.5; for (const [ex, ey] of [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]]) { x.beginPath(); x.arc(ex, ey, 14, 0, TAU); x.stroke(); }
      x.globalAlpha = 0.22; x.fillStyle = tm.rosette; x.beginPath(); x.arc(cx, cy, 30, 0, TAU); x.fill(); x.globalAlpha = 1;
    });
    const tischOpt = { map: tex(tisch), roughness: tm.irid ? 0.22 : 0.34, metalness: 0.04, clearcoat: 0.7, clearcoatRoughness: 0.18, envMapIntensity: 0.9 };
    if (tm.irid) Object.assign(tischOpt, { iridescence: 0.8, iridescenceIOR: 1.35, iridescenceThicknessRange: [180, 520] });
    if (tm.gluehen) Object.assign(tischOpt, { emissive: 0xffffff, emissiveIntensity: 0.95, emissiveMap: tex(leinwand(512, 704, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.lineCap = 'round'; adern(x, w, h, 9, tm.gluehen, 2.4, 51); x.globalAlpha = 1; })) });
    const platte = new T.Mesh(new T.PlaneGeometry(W, L), mat(new T.MeshPhysicalMaterial(tischOpt))); platte.rotation.x = -Math.PI / 2; platte.receiveShadow = true; kg.add(platte);
    /* Banden, Sockel, Metall */
    const marmorBild = this.marmorBild = leinwand(256, 256, (x, w, h) => { x.fillStyle = th.stein.g; x.fillRect(0, 0, w, h); adern(x, w, h, 10, th.stein.a[0], 1.4, 5); adern(x, w, h, 6, th.stein.a[1], 1, 9); });
    const glas = th.stein.glas, marmor = mat(glas ? new T.MeshPhysicalMaterial({ map: tex(marmorBild, [1, 4]), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.9, envMapIntensity: 1.2 }) : new T.MeshStandardMaterial({ map: tex(marmorBild, [1, 4]), roughness: 0.38, metalness: 0, envMapIntensity: 0.7 }));
    const marmorDunkel = mat(new T.MeshStandardMaterial({ color: th.sockel, roughness: 0.42, metalness: 0.05 }));
    const metall = this.metall = mat(new T.MeshStandardMaterial({ color: th.metall, metalness: 1, roughness: 0.22, envMapIntensity: 1.25 }));
    this.metallFest.color.set(th.metall);
    const sockel = new T.Mesh(new T.BoxGeometry(W + 1.9, 0.7, L + 1.4), marmorDunkel); sockel.position.set(0, -0.36, -0.2); sockel.receiveShadow = true; kg.add(sockel);
    for (const s of [-1, 1]) {
      const b = new T.Mesh(rundKiste(0.56, 0.66, L + 0.7, 0.08, 3), marmor); b.position.set(s * (W / 2 + 0.28), 0.31, -0.3); b.castShadow = true; b.receiveShadow = true; kg.add(b);
      const k = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, L + 0.7, 12), metall); k.rotation.x = Math.PI / 2; k.position.set(s * (W / 2 + 0.05), 0.62, -0.3); kg.add(k);
      const f = new T.Mesh(new T.BoxGeometry(0.06, 0.05, L + 0.7), metall); f.position.set(s * (W / 2 + 0.03), 0.06, -0.3); kg.add(f);
    }
    /* hintere Wand mit Fries */
    const fries = leinwand(512, 64, (x, w, h) => { x.drawImage(marmorBild, 0, 0, w, h); x.strokeStyle = tm.linie; x.lineWidth = 4; x.globalAlpha = 0.85; x.beginPath(); for (let i = 0; i < w; i += 32) { x.moveTo(i + 4, 48); x.lineTo(i + 4, 16); x.lineTo(i + 24, 16); x.lineTo(i + 24, 40); x.lineTo(i + 14, 40); x.lineTo(i + 14, 28); } x.stroke(); x.globalAlpha = 1; x.fillStyle = tm.linie; x.fillRect(0, 2, w, 5); x.fillRect(0, h - 7, w, 5); });
    const fm = mat(new T.MeshStandardMaterial({ map: tex(fries, [2, 1]), roughness: 0.4, envMapIntensity: 0.7 }));
    const wand = new T.Mesh(rundKiste(W + 1.68, 0.9, 0.6, 0.08, 3), [fm, fm, marmor, marmor, fm, fm]); wand.position.set(0, 0.42, -(L / 2 + 0.3)); wand.castShadow = true; wand.receiveShadow = true; kg.add(wand);
    const wk = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, W + 0.1, 12), metall); wk.rotation.z = Math.PI / 2; wk.position.set(0, 0.62, -(L / 2 + 0.03)); kg.add(wk);
    /* Ecksäulchen mit Kristall-Kugel */
    const kris = this.kristallM = mat(new T.MeshPhysicalMaterial({ color: th.kristall.color, emissive: th.kristall.emissive, emissiveIntensity: th.kristall.ei, roughness: 0.08, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.93, envMapIntensity: 1.6 }));
    const perle = th.haufen === 'perlen' ? mat(new T.MeshPhysicalMaterial({ color: 0xfff6f2, roughness: 0.18, metalness: 0.05, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.4, envMapIntensity: 1.4 }))
      : th.haufen === 'kugeln' ? mat(new T.MeshStandardMaterial({ color: th.kugelFarbe, roughness: th.kugelRau, metalness: 0, envMapIntensity: 0.9 })) : null;   // Blüten- oder Wolkenbällchen
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const p = new T.Mesh(new T.CylinderGeometry(0.36, 0.42, 0.95, 20), marmor); p.position.set(x * (W / 2 + 0.3), 0.44, z > 0 ? L / 2 + 0.12 : -(L / 2 + 0.32)); p.castShadow = true; kg.add(p);
      const rg = new T.Mesh(new T.TorusGeometry(0.37, 0.05, 8, 24), metall); rg.rotation.x = Math.PI / 2; rg.position.set(p.position.x, 0.92, p.position.z); kg.add(rg);
      const kgl = new T.Mesh(perle ? new T.SphereGeometry(0.28, 24, 16) : new T.IcosahedronGeometry(0.3, 1), perle || kris); kgl.position.set(p.position.x, 1.18, p.position.z); kg.add(kgl);
    }
    /* vorne: leuchtende Kante – da darf die Kugel nicht hin */
    const kante = new T.Mesh(new T.BoxGeometry(W, 0.03, 0.07), mat(new T.MeshBasicMaterial({ color: th.kante, transparent: true, opacity: 0.55 }))); kante.position.set(0, 0.01, L / 2 + 0.02); kg.add(kante);
    this.deckeMat.color.set(th.kante);
    /* Boden der Halle */
    const bd = th.boden, fliese = leinwand(256, 256, (x, w, h) => { const r = zz(3); for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) { const t = 0.92 + r() * 0.12; x.fillStyle = rgb((i + k) % 2 === 0 ? bd.hell : bd.dunkel, t); x.fillRect(i * 128, k * 128, 128, 128); } adern(x, w, h, 7, 'rgba(150,110,70,.3)', 1.2, 4); x.fillStyle = bd.fuge; for (let i = 0; i <= 2; i++) { x.fillRect(i * 128 - 1.5, 0, 3, h); x.fillRect(0, i * 128 - 1.5, w, 3); } });
    const bodenOpt = { map: tex(fliese, [26, 26]), color: bd.tint, roughness: 0.42, metalness: 0.05, envMapIntensity: 0.5 };
    if (bd.gluehen) Object.assign(bodenOpt, { emissive: 0xffffff, emissiveIntensity: 0.8, emissiveMap: tex(leinwand(256, 256, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = bd.fuge; for (let i = 0; i <= 2; i++) { x.fillRect(i * 128 - 2, 0, 4, h); x.fillRect(0, i * 128 - 2, w, 4); } }), [26, 26]) });
    const boden = new T.Mesh(new T.PlaneGeometry(90, 90), mat(new T.MeshStandardMaterial(bodenOpt))); boden.rotation.x = -Math.PI / 2; boden.position.y = -0.7; kg.add(boden);
    /* Säulen links und rechts: Tempel-Säulen oder Kristall-/Basalt-Prismen */
    this.saeulen = [];
    const sM = th.saeule === 'prisma' ? mat(th.saeuleGlas ? new T.MeshPhysicalMaterial({ color: th.saeuleFarbe, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.82, envMapIntensity: 1.5, flatShading: true }) : new T.MeshStandardMaterial({ color: th.saeuleFarbe, roughness: 0.7, metalness: 0.1, flatShading: true }))
      : th.saeuleFarbe ? mat(new T.MeshPhysicalMaterial({ color: th.saeuleFarbe, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15, envMapIntensity: 0.9 })) : marmor;   // Lack-Säulen (Kirschblüten-Tempel)
    const prof = [[0, 0], [1.05, 0], [1.05, 0.32], [0.9, 0.42], [0.78, 0.55], [0.7, 0.7], [0.64, 7.2], [0.78, 7.55], [0.98, 7.9], [1.08, 8.1], [1.08, 8.45], [0, 8.45]].map(p => new T.Vector2(p[0], p[1]));
    const saeule = th.saeule === 'tempel' ? new T.LatheGeometry(prof, 28) : null, pr = zz(41);
    for (const s of [-1, 1]) for (const z of [-7.5, -2.5, 2.5]) {
      let m;
      if (saeule) m = new T.Mesh(saeule, sM);
      else { m = new T.Group(); for (let i = 0; i < 4; i++) { const rr = 0.42 + pr() * 0.32, hh = 4.5 + pr() * 4.5, c = new T.Mesh(new T.CylinderGeometry(rr, rr * 1.04, hh, 6), sM); c.position.set((pr() - 0.5) * 1.3, hh / 2, (pr() - 0.5) * 1.3); c.rotation.y = pr() * TAU; c.castShadow = false; m.add(c); const sp = new T.Mesh(new T.ConeGeometry(rr, rr * 1.4, 6), sM); sp.position.set(c.position.x, hh + rr * 0.7, c.position.z); sp.rotation.y = c.rotation.y; m.add(sp); } }
      m.position.set(s * (W / 2 + 3.4), -0.7, z); m.userData.vorn = z > 0; kg.add(m); this.saeulen.push(m);
    }
    /* Kristalle (oder Perlen) am Fuß der Säulen */
    const kr = zz(19), krGeo = new T.OctahedronGeometry(0.5, 0), pGeo = new T.SphereGeometry(0.5, 20, 14);
    const haufen = (x, z, gr) => { const g = new T.Group(); for (let i = 0; i < 5; i++) { const m = new T.Mesh(perle ? pGeo : krGeo, perle || kris); const s = gr * (0.5 + kr() * 0.7); if (perle) { m.scale.setScalar(s * 0.75); m.position.set((kr() - 0.5) * gr * 1.6, s * 0.35, (kr() - 0.5) * gr * 1.3); } else { m.scale.set(s * 0.55, s * 1.9, s * 0.55); m.position.set((kr() - 0.5) * gr * 1.4, s * 0.6, (kr() - 0.5) * gr * 1.2); m.rotation.set((kr() - 0.5) * 0.7, kr() * TAU, (kr() - 0.5) * 0.7); } g.add(m); } g.position.set(x, -0.7, z); kg.add(g); };
    for (const s of [-1, 1]) { haufen(s * (W / 2 + 2.1), 5.2, 0.9); haufen(s * (W / 2 + 2.3), -5, 0.7); haufen(s * (W / 2 + 4.8), 0, 1.1); }
    /* großes Tor im Hintergrund und darin das Bild der Welt */
    for (const s of [-1, 1]) { const p = new T.Mesh(new T.BoxGeometry(1.5, 9, 1.5), marmor); p.position.set(s * (W / 2 + 0.9), 3.8, -(L / 2 + 3.4)); kg.add(p); }
    const sturz = new T.Mesh(new T.BoxGeometry(W + 4.2, 1.4, 1.7), marmor); sturz.position.set(0, 8.6, -(L / 2 + 3.4)); kg.add(sturz);
    const breitS = th.scheibe === 'nordlicht' || th.scheibe === 'strahlen' || th.scheibe === 'regenbogen';
    const sb = leinwand(256, 256, (x, w, h) => this.scheibeMalen(th.scheibe, x, w, h));
    const scheibe = new T.Mesh(new T.PlaneGeometry(breitS ? 11 : 7.5, breitS ? 8 : 7.5), mat(new T.MeshBasicMaterial({ map: tex(sb), transparent: true, depthWrite: false, fog: false, blending: th.scheibe === 'strahlen' || th.scheibe === 'nordlicht' ? T.AdditiveBlending : T.NormalBlending }))); scheibe.position.set(0, breitS ? 4.2 : 4.4, -(L / 2 + 4.4)); kg.add(scheibe);
    /* Feuerschalen bzw. Leuchtkugeln an den hinteren Ecken (ruhiges Leuchten, kein Flackern) */
    const glut = tex(weich(th.glut[0], th.glut[1]));
    for (const s of [-1, 1]) {
      const st = new T.Mesh(new T.CylinderGeometry(0.12, 0.2, 2.2, 12), metall); st.position.set(s * (W / 2 + 2.0), 0.4, -(L / 2 + 1.0)); kg.add(st);
      const sch = new T.Mesh(new T.SphereGeometry(0.55, 20, 10, 0, TAU, Math.PI / 2, Math.PI / 2), metall); sch.position.set(st.position.x, 1.75, st.position.z); kg.add(sch);
      if (th.feuer === 'kugel') { const k = new T.Mesh(new T.SphereGeometry(0.42, 24, 16), mat(new T.MeshBasicMaterial({ color: th.flamme }))); k.position.set(st.position.x, 2.12, st.position.z); kg.add(k); }
      else { const fl = new T.Mesh(new T.ConeGeometry(0.36, 0.9, 14), mat(new T.MeshBasicMaterial({ color: th.flamme, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false }))); fl.position.set(st.position.x, 2.15, st.position.z); kg.add(fl); }
      const sp = new T.Sprite(mat(new T.SpriteMaterial({ map: glut, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.8 }))); sp.scale.set(3.2, 3.2, 1); sp.position.set(st.position.x, 2.1, st.position.z); kg.add(sp);
    }
    /* Steine dieser Welt: Edelsteine in ihren Farben, Marmor/Eisblock, mit Rissen */
    this.matF = th.farben.map(c => mat(new T.MeshPhysicalMaterial({ color: c, map: this.facT, roughness: 0.12, metalness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04, emissive: c, emissiveIntensity: 0.05, envMapIntensity: 1.15 })));
    const marmorStein = leinwand(128, 64, (x, w, h) => { x.drawImage(marmorBild, 0, 0, w, h); x.strokeStyle = tm.linie; x.lineWidth = 4; x.strokeRect(5, 5, w - 10, h - 10); });
    const riss = leinwand(128, 64, (x, w, h) => { x.drawImage(marmorStein, 0, 0); x.strokeStyle = glas ? 'rgba(40,80,120,.85)' : 'rgba(70,40,20,.85)'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(30, 6); x.lineTo(48, 26); x.lineTo(40, 40); x.lineTo(62, 58); x.moveTo(48, 26); x.lineTo(78, 22); x.lineTo(96, 40); x.moveTo(40, 40); x.lineTo(18, 46); x.stroke(); });
    this.matH = mat(new T.MeshPhysicalMaterial({ map: tex(marmorStein), roughness: glas ? 0.12 : 0.3, clearcoat: glas ? 1 : 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.9, transparent: !!glas, opacity: glas ? 0.92 : 1 }));
    this.matR = mat(new T.MeshPhysicalMaterial({ map: tex(riss), roughness: 0.36, clearcoat: 0.4, envMapIntensity: 0.8, transparent: !!glas, opacity: glas ? 0.9 : 1 }));
    this.padSteinFarbe();
    this.schattenNeu();
    return true;
  }
  scheibeMalen(art, x, w, h) {
    const kreis = (stops) => { const g = x.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2); stops.forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, w, h); };
    if (art === 'sonne') { kreis([[0, '#fff6d8'], [0.35, '#ffc457'], [0.7, 'rgba(255,130,40,.55)'], [1, 'rgba(255,100,30,0)']]); x.strokeStyle = 'rgba(255,240,200,.5)'; x.lineWidth = 3; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; x.beginPath(); x.moveTo(128 + Math.cos(a) * 52, 128 + Math.sin(a) * 52); x.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); x.stroke(); } }
    else if (art === 'nordlicht') {
      for (let b = 0; b < 5; b++) { const c = ['80,255,190', '90,230,255', '150,120,255', '80,255,160', '120,200,255'][b]; for (let i = 0; i < w; i += 2) { const y0 = 40 + b * 18 + Math.sin(i * 0.035 + b * 1.7) * 26 + Math.sin(i * 0.011 + b) * 18, len = 80 + Math.sin(i * 0.02 + b * 2.3) * 40; const g = x.createLinearGradient(0, y0, 0, y0 + len); g.addColorStop(0, 'rgba(' + c + ',0)'); g.addColorStop(0.25, 'rgba(' + c + ',.32)'); g.addColorStop(1, 'rgba(' + c + ',0)'); x.fillStyle = g; x.fillRect(i, y0, 2, len); } }
      const r = zz(9); x.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { x.globalAlpha = 0.3 + r() * 0.6; x.fillRect(r() * w, r() * h * 0.5, 1.5, 1.5); } x.globalAlpha = 1;
    }
    else if (art === 'mond') { kreis([[0, 'rgba(255,250,220,.9)'], [0.38, 'rgba(240,236,190,.85)'], [0.42, 'rgba(220,240,180,.35)'], [1, 'rgba(200,230,160,0)']]); x.fillStyle = 'rgba(180,170,130,.35)'; for (const [cx, cy, rr] of [[110, 108, 14], [150, 140, 10], [124, 150, 8], [140, 104, 6]]) { x.beginPath(); x.arc(cx, cy, rr, 0, TAU); x.fill(); } }
    else if (art === 'lava') { kreis([[0, 'rgba(255,240,170,1)'], [0.25, 'rgba(255,160,40,.95)'], [0.55, 'rgba(220,50,10,.6)'], [1, 'rgba(120,10,0,0)']]); x.strokeStyle = 'rgba(60,10,0,.45)'; x.lineWidth = 6; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(40 + i * 40, 250); x.quadraticCurveTo(60 + i * 36, 170, 128, 140); x.stroke(); } }
    else if (art === 'strahlen') { for (let i = 0; i < 9; i++) { const xm = 20 + i * 27 + Math.sin(i * 2.1) * 10, br = 8 + (i % 3) * 6; const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(220,255,250,.55)'); g.addColorStop(1, 'rgba(220,255,250,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(xm - br * 0.4, 0); x.lineTo(xm + br * 0.4, 0); x.lineTo(xm + br * 2 + 20, h); x.lineTo(xm - br * 2 + 20, h); x.closePath(); x.fill(); } }
    else if (art === 'planet') {
      kreis([[0, 'rgba(170,150,255,.35)'], [0.6, 'rgba(90,60,200,.15)'], [1, 'rgba(60,40,160,0)']]);
      const g = x.createRadialGradient(108, 104, 8, 128, 128, 62); g.addColorStop(0, '#f0d8ff'); g.addColorStop(0.5, '#a080f0'); g.addColorStop(1, '#3a2a8a'); x.fillStyle = g; x.beginPath(); x.arc(128, 128, 58, 0, TAU); x.fill();
      x.strokeStyle = 'rgba(255,230,170,.75)'; x.lineWidth = 6; x.beginPath(); x.ellipse(128, 132, 104, 22, -0.25, 0, TAU); x.stroke(); x.strokeStyle = 'rgba(255,230,170,.35)'; x.lineWidth = 3; x.beginPath(); x.ellipse(128, 132, 118, 27, -0.25, 0, TAU); x.stroke();
    }
    else if (art === 'duene') {   // tief stehende Wüstensonne über Dünen
      const g = x.createRadialGradient(128, 150, 6, 128, 150, 128); g.addColorStop(0, 'rgba(255,244,210,1)'); g.addColorStop(0.28, 'rgba(255,186,96,.95)'); g.addColorStop(0.6, 'rgba(255,110,60,.4)'); g.addColorStop(1, 'rgba(255,80,40,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(110,50,34,.9)'; x.beginPath(); x.moveTo(0, h); x.lineTo(0, 196); x.quadraticCurveTo(70, 160, 140, 194); x.quadraticCurveTo(200, 168, 256, 186); x.lineTo(256, h); x.fill();
      x.fillStyle = 'rgba(70,28,22,.95)'; x.beginPath(); x.moveTo(0, h); x.lineTo(0, 224); x.quadraticCurveTo(90, 196, 170, 228); x.quadraticCurveTo(220, 212, 256, 220); x.lineTo(256, h); x.fill();
      this.maske(x, w, h);
    }
    else if (art === 'zweig') {   // Vollmond mit Kirschblüten-Zweig
      kreis([[0, 'rgba(255,246,240,.95)'], [0.34, 'rgba(255,232,238,.9)'], [0.39, 'rgba(255,190,214,.35)'], [1, 'rgba(255,160,200,0)']]);
      x.strokeStyle = 'rgba(46,16,22,.92)'; x.lineCap = 'round'; x.lineWidth = 7; x.beginPath(); x.moveTo(0, 62); x.quadraticCurveTo(90, 70, 150, 122); x.stroke();
      x.lineWidth = 4; x.beginPath(); x.moveTo(84, 76); x.quadraticCurveTo(120, 48, 166, 44); x.moveTo(150, 122); x.quadraticCurveTo(190, 142, 222, 182); x.stroke();
      const r = zz(21), ast = [[0, 62, 90, 70, 150, 122], [84, 76, 120, 48, 166, 44], [150, 122, 190, 142, 222, 182]];
      for (let i = 0; i < 34; i++) { const a = ast[i % 3], t = 0.15 + r() * 0.85, u = 1 - t, px = u * u * a[0] + 2 * u * t * a[2] + t * t * a[4] + (r() - 0.5) * 16, py = u * u * a[1] + 2 * u * t * a[3] + t * t * a[5] + (r() - 0.5) * 16, rr = 4 + r() * 4;
        x.fillStyle = r() < 0.3 ? '#fff0f4' : '#ff9ac0'; for (let k = 0; k < 5; k++) { const b = k / 5 * TAU; x.beginPath(); x.arc(px + Math.cos(b) * rr * 0.6, py + Math.sin(b) * rr * 0.6, rr * 0.55, 0, TAU); x.fill(); } x.fillStyle = '#ffe080'; x.beginPath(); x.arc(px, py, 1.6, 0, TAU); x.fill(); }
      this.maske(x, w, h);
    }
    else if (art === 'regenbogen') {   // Regenbogen über den Wolken
      ['255,80,80', '255,170,60', '255,232,90', '90,220,120', '80,170,255', '150,110,255'].forEach((c, i) => { x.strokeStyle = 'rgba(' + c + ',.42)'; x.lineWidth = 10; x.beginPath(); x.arc(128, 236, 156 - i * 10, Math.PI, TAU); x.stroke(); });
      this.maske(x, w, h);
    }
    else if (art === 'wappen') {   // goldene Krone mit Strahlen
      kreis([[0, 'rgba(255,230,160,.55)'], [0.5, 'rgba(200,120,200,.18)'], [1, 'rgba(120,40,120,0)']]);
      x.strokeStyle = 'rgba(255,220,130,.32)'; x.lineWidth = 3; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; x.beginPath(); x.moveTo(128 + Math.cos(a) * 74, 128 + Math.sin(a) * 74); x.lineTo(128 + Math.cos(a) * 122, 128 + Math.sin(a) * 122); x.stroke(); }
      const g = x.createLinearGradient(0, 80, 0, 176); g.addColorStop(0, '#fff2b0'); g.addColorStop(1, '#c88a20'); x.fillStyle = g;
      x.beginPath(); x.moveTo(80, 160); x.lineTo(70, 94); x.lineTo(102, 124); x.lineTo(128, 80); x.lineTo(154, 124); x.lineTo(186, 94); x.lineTo(176, 160); x.closePath(); x.fill(); x.fillRect(78, 162, 100, 14);
      x.fillStyle = '#e0103a'; for (const [px, py] of [[70, 92], [128, 78], [186, 92]]) { x.beginPath(); x.arc(px, py, 7, 0, TAU); x.fill(); }
      x.fillStyle = '#3ab0ff'; x.beginPath(); x.arc(128, 142, 9, 0, TAU); x.fill();
    }
  }
  /* Ränder weich ausblenden, damit das Bild im Tor nicht als Rechteck auffällt */
  maske(x, w, h) { x.globalCompositeOperation = 'destination-in'; const m = x.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w / 2); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = m; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; }
  kulisseWeg() {
    if (!this.kg) return; this.sz.remove(this.kg);
    this.kg.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    (this.kMat || []).forEach(m => m.dispose()); (this.kTex || []).forEach(t => t.dispose()); if (this.env) this.env.dispose();
    if (this.sz.background && this.sz.background.dispose) this.sz.background.dispose();
    this.kg = null; this.kMat = []; this.kTex = [];
  }

  /* ───── Steine: Gruppen aus Schichten (wie bei Winbrick), große Steine über mehrere Felder ───── */
  geoFuer(s) {
    const k = s.w.toFixed(2) + 'x' + s.h.toFixed(2); if (this.geoCache[k]) return this.geoCache[k];
    return this.geoCache[k] = rundKiste(s.w, 0.42, s.h, 0.1, 5);
  }
  matFuer(s, lage) {
    if (s.t === 'g') return this.matG; if (s.t === 's') return this.matS; if (s.t === 'r') return this.matRiegel; if (s.t === 'x') return this.matSchalter; if (s.t === 't') return this.matTruhe;
    if (s.t === 'h') return s.hp < s.max ? this.matR : this.matH;
    const f = s.fl ? s.fl[lage] : s.f; return this.matF[(f || 0) % this.matF.length];
  }
  steinMesh(s) {
    const g = new T.Group(), geo = this.geoFuer(s), n = s.lagen > 1 ? s.hp : 1, unten = s.lagen > 1 ? s.lagen - s.hp : 0;
    for (let k = 0; k < n; k++) {
      const m = new T.Mesh(geo, this.matFuer(s, unten + k)); m.position.y = SY + k * LH; const sc = 1 - k * 0.05; m.scale.set(sc, 1, sc);
      m.castShadow = !s.pendel && !s.kar; m.receiveShadow = true; g.add(m);
    }
    if (s.bonus) { const b = new T.Mesh(this.geoBonus, this.matBonus); b.position.set(0, SY + (n - 1) * LH + 0.26, 0); b.scale.set(1, 1.3, 1); g.add(b); g.userData.bonus = b; }
    /* Schmuck der Sondersteine (zählt nicht als Schicht) */
    const deko = (m, y) => { m.position.y = y; m.userData.deko = true; g.add(m); return m; }, oben = SY + 0.21;
    if (s.t === 'r') { const b = deko(new T.Mesh(this.riegelGeo, this.metallFest), SY - 0.02); b.scale.x = s.w + 0.16; b.position.z = s.h / 2 + 0.03; }
    if (s.t === 'x') {
      deko(new T.Mesh(this.knopfGeo, this.matKnopf), oben + 0.05);
      const lt = deko(new T.Sprite(new T.SpriteMaterial({ map: this.weissTex, color: 0xff7a4a, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.4 })), oben + 0.15); lt.scale.set(1.2, 1.2, 1); g.userData.glanz = lt;
    }
    if (s.extra) {
      deko(new T.Mesh(this.extraGeo, this.kugelMat0), oben + 0.14);
      const lt = deko(new T.Sprite(new T.SpriteMaterial({ map: this.leuchtTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.6 })), oben + 0.14); lt.scale.set(0.85, 0.85, 1); g.userData.glanz = lt;
    }
    if (s.kette) deko(new T.Mesh(this.ketteRingGeo, this.ketteMats[(s.kette - 1) % this.ketteMats.length]), oben + 0.02);
    if (s.t === 't') {   // Schatztruhe: Deckel, Schloss, goldener Schimmer
      const d = deko(new T.Mesh(this.deckelGeo, this.matTruhe), oben); d.scale.set(s.w * 0.94, 1, s.h / 0.5 * 0.98); d.castShadow = true;
      const sl = deko(new T.Mesh(this.schlossGeo, this.metallFest), SY + 0.06); sl.position.z = s.h / 2 + 0.02;
      const lt = deko(new T.Sprite(new T.SpriteMaterial({ map: this.leuchtTex, color: 0xffd060, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.45 })), oben + 0.2); lt.scale.set(1.6, 1.6, 1); g.userData.glanz = lt;
    }
    if (s.ei) deko(new T.Mesh(this.eiGeo, this.eiMat[s.ei] || this.eiMat.krabbler), oben + 0.15);
    if (s.zuend) {   // Zündschnur: Kordel vom Stein nach oben, an der Spitze der Funke – er wandert nach unten, wie lange noch
      const k = new T.CatmullRomCurve3([new T.Vector3(0, 0, 0), new T.Vector3(0.05, 0.16, -0.02), new T.Vector3(0.2, 0.3, 0.02), new T.Vector3(0.34, 0.34, 0.06)]);
      const geo = new T.TubeGeometry(k, 24, 0.026, 6, false), tube = deko(new T.Mesh(geo, this.schnurMat), oben);
      const fu = deko(new T.Sprite(new T.SpriteMaterial({ map: this.glutTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 1 })), oben); fu.scale.set(0.5, 0.5, 1);
      g.userData.zuend = { k, geo, tube, fu, n: geo.index.count };
    }
    if (s.schutz > 0) {   // Goldschild: Platte vorn + Kappe über der vorderen Kante (von oben gut zu sehen)
      const pl = deko(new T.Group(), SY), mt = s.schutz < 2 ? this.matSchildR : this.matSchild;
      const v = new T.Mesh(this.schildGeo, mt); v.scale.x = s.w * 0.96; v.position.z = s.h / 2 + 0.05; v.castShadow = true; pl.add(v);
      const k = new T.Mesh(this.schildKappe, mt); k.scale.x = s.w * 0.96; k.position.set(0, 0.225, s.h / 2 - 0.06); pl.add(k);
      g.userData.schildP = pl;
    }
    if (s.pendel || s.kar) { const sh = new T.Mesh(new T.PlaneGeometry(s.w + 0.5, s.h + 0.45), new T.MeshBasicMaterial({ map: this.schattenTex, transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; if (s.kar) sh.position.set(0, 0.006, 0); else sh.position.set(0.18, 0.006, 0.12); g.add(sh); g.userData.sch = sh; }
    if (s.kar) g.rotation.y = (s.a || 0) + Math.PI / 2;
    g.position.set(s.x, 0, fz(s.y)); g.userData.s = s; g.userData.wack = 0; g.userData.fall = 0; g.userData.n = n; this.sz.add(g); return g;
  }
  steinWeg(g) { this.sz.remove(g); if (g.userData.sch) { g.userData.sch.geometry.dispose(); g.userData.sch.material.dispose(); } if (g.userData.glanz) g.userData.glanz.material.dispose(); if (g.userData.zuend) { g.userData.zuend.geo.dispose(); g.userData.zuend.fu.material.dispose(); } }
  /* verbundene Kristalle: ein leuchtender Bogen über der Mauer */
  kettenBauen(p) {
    for (const m of this.ketteM.values()) { this.sz.remove(m); m.geometry.dispose(); } this.ketteM.clear();
    const paare = {}; for (const s of p.steine) if (s.lebt && s.kette) (paare[s.kette] = paare[s.kette] || []).push(s);
    for (const k of Object.keys(paare)) {
      const [a, b] = paare[k]; if (!b) continue;
      const h0 = SY + 0.24, A = new T.Vector3(a.x, h0, fz(a.y)), B = new T.Vector3(b.x, h0, fz(b.y)), d = A.distanceTo(B);
      const kurve = new T.QuadraticBezierCurve3(A, new T.Vector3((A.x + B.x) / 2, h0 + 0.7 + d * 0.13, (A.z + B.z) / 2), B);
      const m = new T.Mesh(new T.TubeGeometry(kurve, 40, 0.036, 6, false), this.ketteMats[(a.kette - 1) % this.ketteMats.length]); m.userData.a = a; m.userData.b = b; this.sz.add(m); this.ketteM.set(k, m);
    }
  }
  legeLevel(p) {
    for (const g of this.steinM.values()) this.steinWeg(g); this.steinM.clear();
    for (const m of this.kapselM.values()) this.sz.remove(m); this.kapselM.clear();
    for (const m of this.schussM.values()) this.sz.remove(m); this.schussM.clear();
    for (const s of p.steine) if (s.lebt) this.steinM.set(s.id, this.steinMesh(s));
    this.kettenBauen(p);
    if (this.herz) { this.sz.remove(this.herz); this.herz.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== this.metall) o.material.dispose(); }); this.herz = null; }
    if (p.boss) { if (p.boss.typ === 'frost') this.kristallBauen(p.boss); else this.herzBauen(p.boss); }
    this.torM.forEach((g, i) => { const t = p.tore[i]; g.visible = !!t && p.tore.length === 2; if (t) g.position.set(t.x, 0, fz(t.y)); });
    this.deckeL.visible = false; this.deckeBlitz = 0;
    for (const m of this.kaeferM.values()) this.sz.remove(m); this.kaeferM.clear();
    for (const m of this.juwelM.values()) this.sz.remove(m); this.juwelM.clear();
    this.magneteBauen(p); this.eckenBauen(p); this.nabenBauen(p); this.zielPunkte.forEach(s => { s.visible = false; });
    this.gefahr.visible = !!p.endlos; if (p.endlos) this.gefahr.position.z = fz(p.endlos.gefahr);
    this.hellSetzen(p.eff.dunkel ? 0.18 : 1);
    for (const d of this.splitD) d.an = false; this.splitLeer();
    for (const k of this.kugelP) { k.alt.length = 0; k.spur.forEach(s => { s.visible = false; }); }
    this.p = p; this.sync(p, 0); this.schattenNeu();
  }
  schattenNeu() { this.r.shadowMap.needsUpdate = true; }

  /* ───── Endgegner: Herz (aus Bernstein, Smaragd, Perlmutt …) ───── */
  herzBauen(B) {
    const th = this.th, g = this.herz = new T.Group();
    const hm = this.herzMat = new T.MeshPhysicalMaterial({ color: th.boss[0], emissive: th.boss[1], emissiveIntensity: 0.4, roughness: 0.1, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.94, envMapIntensity: 0.95 });
    const hs = new T.Shape(); hs.moveTo(0, -1); hs.bezierCurveTo(-0.22, -0.74, -1.12, -0.3, -1.06, 0.26); hs.bezierCurveTo(-1.0, 0.78, -0.42, 0.98, 0, 0.52); hs.bezierCurveTo(0.42, 0.98, 1.0, 0.78, 1.06, 0.26); hs.bezierCurveTo(1.12, -0.3, 0.22, -0.74, 0, -1);
    const hg = new T.ExtrudeGeometry(hs, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.26, bevelSize: 0.2, bevelSegments: 3, curveSegments: 18 }); hg.center(); hg.scale(B.r * 1.05, B.r * 1.05, B.r * 1.05);
    const k = new T.Mesh(hg, hm); k.castShadow = true; k.rotation.x = -0.62; g.add(k); this.herzK = k;
    const kern = new T.Mesh(new T.IcosahedronGeometry(B.r * 0.3, 1), new T.MeshBasicMaterial({ color: 0xfff0c0 })); kern.position.set(0, 0.06, 0.05); g.add(kern); this.herzKern = kern;
    this.bossDazu(g, B);
  }
  /* ───── Endgegner: großer Kristall aus sechseckigen Säulen (Eis, Glut, Sternenglas …) ───── */
  kristallBauen(B) {
    const th = this.th, g = this.herz = new T.Group(), k = new T.Group();
    const hm = this.herzMat = new T.MeshPhysicalMaterial({ color: th.boss[0], emissive: th.boss[1], emissiveIntensity: 0.4, roughness: 0.05, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.94, envMapIntensity: 0.9, flatShading: true });
    const prisma = (r, h, x, z, rx, rz) => { const s = new T.Group(); const c = new T.Mesh(new T.CylinderGeometry(r, r, h, 6), hm); s.add(c); const o = new T.Mesh(new T.ConeGeometry(r, r * 1.5, 6), hm); o.position.y = h / 2 + r * 0.75; s.add(o); const u = new T.Mesh(new T.ConeGeometry(r, r * 0.8, 6), hm); u.rotation.x = Math.PI; u.position.y = -h / 2 - r * 0.4; s.add(u); s.position.set(x, 0, z); s.rotation.set(rx, 0, rz); s.traverse(o2 => { if (o2.isMesh) o2.castShadow = true; }); k.add(s); };
    prisma(0.5, 1.25, 0, 0, 0, 0); prisma(0.3, 0.8, -0.62, 0.1, 0.1, 0.55); prisma(0.3, 0.75, 0.62, 0.05, -0.05, -0.5); prisma(0.24, 0.6, -0.25, 0.42, 0.7, 0.2); prisma(0.24, 0.55, 0.3, -0.35, -0.6, -0.25);
    k.rotation.x = -0.5; k.position.y = 0.2; k.scale.setScalar(1.3); this.kristallK = true; g.add(k); this.herzK = k;
    const kern = new T.Mesh(new T.IcosahedronGeometry(B.r * 0.26, 0), new T.MeshBasicMaterial({ color: new T.Color(th.boss[2]).lerp(new T.Color(1, 1, 1), 0.4) })); kern.position.set(0, 0.2, 0.05); g.add(kern); this.herzKern = kern;
    this.bossDazu(g, B);
  }
  bossDazu(g, B) {
    const lt = new T.Sprite(new T.SpriteMaterial({ map: this.weissTex, color: this.th.boss[2], transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.5 })); lt.scale.set(4.2, 4.2, 1); g.add(lt); this.herzLt = lt;
    const reif = new T.Mesh(new T.TorusGeometry(B.r * 1.18, 0.05, 8, 48), this.metall); reif.rotation.x = Math.PI / 2 - 0.3; g.add(reif); this.herzReif = reif;
    const sch = new T.Mesh(new T.PlaneGeometry(3, 2.4), new T.MeshBasicMaterial({ map: this.schattenTex, transparent: true, depthWrite: false })); sch.rotation.x = -Math.PI / 2; sch.position.y = -0.88; g.add(sch);
    g.position.set(B.x, 0.9, fz(B.y)); this.sz.add(g); this.herzT = 0;
  }

  /* ───── jeden Takt: Bild an den Spielstand anpassen ───── */
  sync(p, dt, kdt) {
    this.zeit += dt;
    /* Steine */
    let geaendert = false;
    for (const s of p.steine) {
      let g = this.steinM.get(s.id);
      if (s.lebt && g && g.userData.s !== s) { this.steinWeg(g); this.steinM.delete(s.id); g = null; }
      if (s.lebt && !g) { g = this.steinMesh(s); this.steinM.set(s.id, g); geaendert = true; if (s.eis || s.wachs) { g.userData.wachs = 0.001; s.wachs = 0; } }
      if (!s.lebt && g) { this.steinWeg(g); this.steinM.delete(s.id); geaendert = true; continue; }
      if (!g) continue;
      const Zd = g.userData.zuend;
      if (Zd && s.zuend) {
        const f = klemm(s.zuend.t / s.zuend.max, 0, 1), q = Zd.k.getPoint(f), eng = s.zuend.t < 4;
        Zd.fu.position.set(q.x, SY + 0.21 + q.y, q.z); Zd.geo.setDrawRange(0, Math.max(1, Math.round(24 * f)) * 36);
        Zd.fu.material.color.setHex(eng && (this.zeit * 5) % 1 < 0.5 ? 0xff3020 : 0xffffff); Zd.fu.scale.setScalar(eng ? 0.75 : 0.5);
      }
      const zz2 = fz(s.y);
      if (g.position.x !== s.x || g.position.z !== zz2) { g.position.x = s.x; g.position.z = zz2; if (!s.pendel && !s.kar) geaendert = true; }
      if (s.kar) g.rotation.y = (s.a || 0) + Math.PI / 2;
      if (s.ring) { g.rotation.y = -(s.a || 0) - Math.PI / 2; if (s.ring.w) geaendert = true; }
      if (s.t === 'h' && s.hp < s.max && g.children[0].material !== this.matR) g.children[0].material = this.matR;
      /* Schichten fallen nach */
      if (g.userData.fall > 0) {
        g.userData.fv = (g.userData.fv || 0) + 9.8 * dt; g.userData.fall = Math.max(0, g.userData.fall - g.userData.fv * dt);
        let i = 0; for (const c of g.children) { if (c === g.userData.sch || c.userData.deko) continue; if (c === g.userData.bonus) { c.position.y = SY + (g.userData.n - 1) * LH + 0.26 + g.userData.fall; continue; } c.position.y = SY + i * LH + g.userData.fall; i++; }
        if (g.userData.fall === 0) g.userData.fv = 0; geaendert = true;
      }
      if (g.userData.wachs > 0) { g.userData.wachs = Math.min(1, g.userData.wachs + dt * 3); const w = g.userData.wachs; g.scale.setScalar(w); if (w >= 1) g.userData.wachs = 0; geaendert = true; }
      else if (g.userData.wack > 0) { g.userData.wack = Math.max(0, g.userData.wack - dt * 5); const w = Math.sin(g.userData.wack * 14) * g.userData.wack * 0.09; g.scale.setScalar(1 + w); }
    }
    /* Bögen der verbundenen Kristalle: weg, sobald einer zerbricht; rücken mit der Mauer mit */
    for (const [k, m] of this.ketteM) {
      if (!m.userData.a.lebt || !m.userData.b.lebt) { this.sz.remove(m); m.geometry.dispose(); this.ketteM.delete(k); continue; }
      m.position.z = p.sink ? p.sink.off : 0;
    }
    if (geaendert) this.schattenNeu();
    /* Kugeln */
    const feuer = !!(p.eff.feuer) || p.schatz, glut = !!p.glut, ziel = !!p.eff.ziel, dunkel = !!p.eff.dunkel, gold = !!p.eff.gold, sog = !!p.eff.sog, rf = p.eff.riese ? 1.75 : 1;
    this.kugelP.forEach((k, i) => {
      const b = p.kugeln[i];
      if (!b) { if (k.g.visible) { k.g.visible = false; k.spur.forEach(s => { s.visible = false; }); k.alt.length = 0; } return; }
      if (k.id !== b.id) { k.alt.length = 0; k.id = b.id; }
      k.g.visible = true; k.g.position.set(b.x, M.R * rf + 0.03, fz(b.y)); k.m.scale.setScalar(rf); k.sch.position.y = -(M.R * rf + 0.03) + 0.004; k.sch.scale.setScalar(rf);
      k.m.material = glut ? this.glutMat : feuer ? this.feuerMat : ziel ? this.kugelZielMat : this.kugelMat; k.lt.material.opacity = feuer || glut ? 0.9 : dunkel ? 0.95 : 0.62; k.lt.scale.setScalar((feuer || glut ? 1.7 : 1.3) * rf * (dunkel ? 1.8 : 1));
      k.lt.material.color.set(glut ? 0xff4a10 : feuer ? 0xff7a30 : ziel ? 0x40fff0 : sog && b.vy < 0 ? 0x9af4ff : gold ? 0xffd040 : this.kugelLicht);
      if (b.klebt == null && dt > 0) { if (b.torT > 0.3) k.alt.length = 0; k.alt.unshift(k.g.position.clone()); if (k.alt.length > 7) k.alt.length = 7; } else k.alt.length = 0;
      k.spur.forEach((s, j) => { const q = k.alt[j + 1]; if (!q) { s.visible = false; return; } s.visible = true; s.position.copy(q); const f = 1 - (j + 1) / 8; s.scale.setScalar((feuer ? 0.8 : 0.6) * f); s.material.opacity = (feuer ? 0.6 : 0.42) * f; s.material.color.set(feuer ? 0xff6a20 : sog && b.vy < 0 ? 0x9af4ff : this.kugelSpur); });
      if (b.vx || b.vy) { k.m.rotation.x += b.vy * dt / M.R * -1; k.m.rotation.z += b.vx * dt / M.R * -1; }
    });
    /* Schlitten */
    const P = p.pad, hw = P.w / 2, pr = 0.21, mitte = Math.max(0.01, P.w - 2 * pr);
    this.pad.position.x = P.x; this.padMitte.scale.set(1, mitte, 1); this.padL.position.x = -hw + pr; this.padR.position.x = hw - pr;
    this.padB[0].position.x = -hw + pr + 0.16; this.padB[1].position.x = hw - pr - 0.16; this.padSch.scale.set(P.w + 0.5, 1, 1);
    const kan = !!p.eff.kanone; this.padRohr.forEach((m, i) => { m.visible = kan; m.position.x = (i ? 1 : -1) * (hw - 0.22); });
    const tint = p.eff.kleber ? 0x2a6a10 : p.eff.zaeh ? 0x7a3a00 : (p.eff.rutsch || p.eff.frost) ? 0x1a4a8a : p.eff.schmal ? 0x5a0010 : sog ? 0x0a5a6a : 0x000000;
    this.sogR.forEach((r, i) => { r.visible = sog; if (!sog) return; const f = 1 - ((this.zeit * 1.5 + i / 3) % 1), sc = 0.35 + 2.3 * f; r.position.set(P.x, 0.03, fz(M.PY)); r.scale.set(sc * (0.55 + P.w / 2.6), sc * 0.8, 1); r.material.opacity = 0.6 * (1 - f) + 0.06; });
    for (const o of this.nabeM || []) { const N = p.naben[o.n.id]; if (!N) continue; o.dreh.rotation.y = N.a; o.kopf.rotation.y = N.a * 2.5; o.ring.material.opacity = 0.26 + o.blitz * 0.5; } const lk = this.padMat.userData.leucht || 0; this.padMat.emissive.setHex(tint || lk); this.padMat.emissiveIntensity = tint ? 0.55 : lk ? 0.6 : 0;
    this.netz.visible = !!p.netz;
    if (this.deckeL.visible) { this.deckeBlitz = Math.max(0, this.deckeBlitz - dt * 1.6); this.deckeMat.color.set(this.deckeBlitz > 0 ? 0xff3a3a : this.th.kante); this.deckeMat.opacity = 0.42 + this.deckeBlitz * 0.5; }
    /* Bonusteile */
    const da = new Set();
    for (const k of p.kapseln) {
      da.add(k.id); let m = this.kapselM.get(k.id);
      if (!m) {
        m = new T.Group(); const korpus = new T.Mesh(k.art === 'zaeh' ? this.tropfenGeo : k.art === 'frost' ? this.frostGeo : this.kapselGeo, k.art === 'zaeh' ? this.tropfenMat : k.art === 'frost' ? this.frostMat : k.gut ? this.kapselGut : this.kapselPech); m.add(korpus); m.userData.k = korpus;
        if (!this.ikonM[k.art]) this.ikonM[k.art] = new T.SpriteMaterial({ map: bild(KX.ikon(k.art)), transparent: true, depthTest: false });
        const ik = new T.Sprite(this.ikonM[k.art]); ik.scale.set(1.05, 1.05, 1); ik.position.set(0, 0.82, 0); ik.renderOrder = 5; m.add(ik);
        const gl = new T.Sprite(new T.SpriteMaterial({ map: this.leuchtTex, color: k.gut ? 0xffd060 : 0xff3040, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.55 })); gl.scale.set(1.6, 1.6, 1); m.add(gl);
        const sch = new T.Mesh(new T.PlaneGeometry(1.3, 0.8), new T.MeshBasicMaterial({ map: this.schattenTex, transparent: true, depthWrite: false })); sch.rotation.x = -Math.PI / 2; sch.position.y = -0.32; m.add(sch);
        this.sz.add(m); this.kapselM.set(k.id, m);
      }
      m.position.set(k.x, 0.36, fz(k.y)); if (k.art === 'frost') m.userData.k.rotation.y += dt * 1.5; else if (k.art !== 'zaeh') m.userData.k.rotation.x -= dt * 3.2;
    }
    for (const [id, m] of this.kapselM) if (!da.has(id)) { this.sz.remove(m); this.kapselM.delete(id); }
    /* Schüsse */
    const sd = new Set();
    for (const sh of p.schuesse) { sd.add(sh.id); let m = this.schussM.get(sh.id); if (!m) { m = new T.Mesh(this.schussGeo, this.schussMat); this.sz.add(m); this.schussM.set(sh.id, m); } m.position.set(sh.x, 0.3, fz(sh.y)); }
    for (const [id, m] of this.schussM) if (!sd.has(id)) { this.sz.remove(m); this.schussM.delete(id); }
    /* Käfer */
    const kd2 = new Set();
    for (const K of p.kaefer) {
      kd2.add(K.id); let m = this.kaeferM.get(K.id);
      if (!m) { m = this.kaeferV[K.art].clone(); m.userData.beine = []; m.userData.fl = []; m.traverse(o => { if (o.userData.bein) m.userData.beine.push(o); if (o.userData.fluegel) m.userData.fl.push(o); }); m.userData.auf = 0; m.scale.setScalar(0.01); this.sz.add(m); this.kaeferM.set(K.id, m); }
      if (m.userData.auf < 1) { m.userData.auf = Math.min(1, m.userData.auf + dt * 4); m.scale.setScalar(Math.max(0.01, m.userData.auf)); }
      const fl = K.art === 'flicker';
      m.position.set(K.x, fl ? 0.14 + Math.sin(this.zeit * 3 + K.ph) * 0.03 : 0, fz(K.y));
      const soll = fl ? (K.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : Math.sin(K.t * 2.1 + K.ph) * 0.4; m.rotation.y += (soll - m.rotation.y) * Math.min(1, dt * 8);
      if (dt > 0) { m.userData.beine.forEach((b, j) => { b.rotation.y = Math.sin(this.zeit * 16 + j * 1.7) * 0.42; }); m.userData.fl.forEach(h => { h.rotation.z = h.userData.fluegel * (0.35 + Math.sin(this.zeit * 34) * 0.3); }); }
    }
    for (const [id, m] of this.kaeferM) if (!kd2.has(id)) { this.sz.remove(m); this.kaeferM.delete(id); }
    /* Juwelen: hüpfen funkelnd nach vorn */
    const jd = new Set();
    for (const j of p.juwelen) {
      jd.add(j.id); let m = this.juwelM.get(j.id);
      if (!m) { m = new T.Group(); m.add(new T.Mesh(this.juwelGeo, this.matF[j.f % this.matF.length])); const lt = new T.Sprite(this.juwelLt); lt.scale.set(1.05, 1.05, 1); m.add(lt); this.sz.add(m); this.juwelM.set(j.id, m); }
      m.visible = j.t >= 0; m.position.set(j.x, 0.32 + Math.abs(Math.sin(Math.max(0, j.t) * 6.5)) * 0.28, fz(j.y)); m.children[0].rotation.y += dt * 4;
    }
    for (const [id, m] of this.juwelM) if (!jd.has(id)) { this.sz.remove(m); this.juwelM.delete(id); }
    /* Magnetplatten: aus = ruhiger Ring, Warnung = Ring blinkt orange, an = blaues Leuchten, Ringe ziehen sich zur Mitte */
    for (const o of this.magnetM) {
      const st = o.m.st; if (st !== o.st) { o.st = st; o.t = 0; } o.t += dt; const rm = o.ring.material, lm = o.lt.material;
      if (st === 'warn') { const b = (Math.sin(o.t * 15) + 1) / 2; rm.opacity = 0.3 + b * 0.6; rm.color.setHex(0xffa830); lm.opacity = b * 0.3; lm.color.setHex(0xffa830); o.innen.forEach(r => { r.visible = false; }); }
      else if (st === 'an') { rm.opacity = 0.85; rm.color.setHex(0x6ab8ff); lm.opacity = 0.6; lm.color.setHex(0x6ab0ff); o.innen.forEach((r, i) => { const f = 1 - ((o.t * 1.4 + i * 0.5) % 1), s = Math.max(0.05, o.m.r * f); r.visible = true; r.scale.set(s, s, s); r.material.opacity = 0.65 * (1 - f) + 0.1; }); }
      else { rm.opacity = 0.16; rm.color.setHex(0x5aa0ff); lm.opacity = 0; o.innen.forEach(r => { r.visible = false; }); }
    }
    /* Zielturbo: Punkte von der Kugel zum Ziel */
    const zs = p.eff.ziel && p.zielS && p.zielS.lebt !== false ? p.zielS : null, zb = zs ? p.kugeln.find(b => b.klebt == null && b.vy > 0) : null;
    this.zielPunkte.forEach((s, i) => { if (!zb) { s.visible = false; return; } const f = (i + 1) / (this.zielPunkte.length + 1); s.visible = true; s.position.set(zb.x + (zs.x - zb.x) * f, KY, fz(zb.y + (zs.y - zb.y) * f)); s.material.opacity = 0.85 - f * 0.4; });
    /* Lichter aus (dunkel) und Goldrausch (Steine glühen) */
    this.hellSetzen(dunkel ? 0.18 : 1, kdt == null ? dt : kdt);
    const gw = gold ? 0.32 : 0.05; if (this.matF && this.matF[0].emissiveIntensity !== gw) for (const m of this.matF) m.emissiveIntensity = gw;
    this.wellenAn = this.wellenTakt(dt); this.eckAn = this.eckenTakt(dt);
    /* Endgegner */
    if (this.herz && p.boss) {
      const B = p.boss; this.herz.position.x = B.x; this.herz.position.z = fz(B.y); this.herz.visible = B.hp > 0;
      const w = B.wack, s = (B.typ === 'frost' ? 1.3 : 1) * (1 + Math.sin(w * 18) * w * 0.07); this.herzK.scale.setScalar(s); this.herzT += dt; this.herzK.rotation.y = Math.sin(this.herzT * 0.7) * (B.typ === 'frost' ? 0.35 : 0.22); this.herzReif.rotation.z += dt * 0.4;
      const ph = B.phase; this.herzMat.emissiveIntensity = 0.35 + (ph - 1) * 0.25 + w * 1.4; this.herzKern.scale.setScalar(0.85 + (1 - B.hp / B.max) * 0.5 + w * 0.3);
      this.herzLt.material.opacity = 0.45 + w * 0.5 + (ph - 1) * 0.1;
    }
    /* Splitter + Blitze */
    this.splitTakt(dt); this.blitzTakt(dt);
    if (this.beben > 0.001) this.beben *= Math.exp(-dt * 7); else this.beben = 0;
    /* Kamera: steht ruhig (DREH = 0), Umschauen mit zwei Fingern federt zurück */
    const kd = kdt == null ? dt : kdt;   // die Kamera bewegt sich auch, wenn das Spiel kurz steht (Umschauen)
    this.sway += (klemm(P.x / 4.2, -1, 1) * DREH - this.sway) * Math.min(1, kd * 2.4);
    const bl = this.blick; if (!bl.an) { bl.zy *= Math.exp(-kd * 5); bl.zn *= Math.exp(-kd * 5); if (Math.abs(bl.zy) < 1e-4) bl.zy = 0; if (Math.abs(bl.zn) < 1e-4) bl.zn = 0; }
    bl.yaw += (bl.zy - bl.yaw) * Math.min(1, kd * 12); bl.neig += (bl.zn - bl.neig) * Math.min(1, kd * 12);
    if (Math.abs(bl.yaw) < 1e-4 && !bl.zy) bl.yaw = 0; if (Math.abs(bl.neig) < 1e-4 && !bl.zn) bl.neig = 0;
    this.kameraStellen();
  }
  /* Umschauen (zwei Finger / rechte Maustaste): dx, dy in Pixeln seit Beginn */
  umschauen(dx, dy) { const bl = this.blick; bl.an = true; bl.zy = klemm(-dx / Math.max(200, this.gr.w) * 1.6, -0.75, 0.75); bl.zn = klemm(dy / Math.max(200, this.gr.h) * 1.1, -0.32, 0.36); }
  umschauenAus() { this.blick.an = false; }
  schautUm() { return this.blick.an || Math.abs(this.blick.yaw) > 0.002 || Math.abs(this.blick.neig) > 0.002; }

  /* ───── Effekte ───── */
  farbe(f) { return new T.Color(this.th.farben[(f || 0) % this.th.farben.length]); }
  knall(e, p) {
    switch (e.a) {
      case 'kaputt': {
        const s = e.s, c = s.t === 'h' ? new T.Color(this.th.hartSplit) : s.t === 's' ? new T.Color(0xff7a2a) : s.t === 't' ? new T.Color(0xc88a3a) : this.farbe(s.fl ? s.fl[Math.max(0, e.unten || 0)] : s.f);
        this.scherben(s.x, fz(s.y), c, s.ring ? 8 : 11 + (s.cw * s.ch - 1) * 4, e.vx, e.vy); this.blitz(s.x, SY + 0.1, fz(s.y), 1.3, 0.22, c);
        break;
      }
      case 'lage': {
        const s = e.s, g = this.steinM.get(s.id), c = this.farbe(s.fl ? s.fl[e.unten] : s.f);
        this.scherben(s.x, fz(s.y), c, 10, e.vx, e.vy); this.blitz(s.x, SY + 0.1, fz(s.y), 1.2, 0.2, c);
        if (g) { const unten = g.children.find(o => o !== g.userData.sch && o !== g.userData.bonus && !o.userData.deko); if (unten) g.remove(unten); g.userData.n--; let i = 0; for (const o of g.children) { if (o === g.userData.sch || o === g.userData.bonus || o.userData.deko) continue; const sc = 1 - i * 0.05; o.scale.set(sc, 1, sc); i++; } g.userData.fall = LH; g.userData.fv = 0; }
        break;
      }
      case 'riss': case 'gold': { const g = this.steinM.get(e.s.id); if (g) g.userData.wack = 1; this.blitz(e.x, SY + 0.1, fz(e.y), 0.8, 0.14); if (e.a === 'riss') this.scherben(e.x, fz(e.y), new T.Color(this.th.hartSplit), 4, 0, 1); break; }
      case 'spreng': this.blitz(e.x, 0.5, fz(e.y), 3.4, 0.35, new T.Color(0xffa040)); this.scherben(e.x, fz(e.y), new T.Color(0xff8a2a), 14, 0, 1, 0.2); this.beben = Math.max(this.beben, 0.35); break;
      case 'tor': this.blitz(e.x, 0.3, fz(e.y), 1.6, 0.25, new T.Color(0xb090ff)); this.blitz(e.zx, 0.3, fz(e.zy), 1.9, 0.3, new T.Color(0x80e0ff)); break;
      case 'decke': this.deckeBlitz = 1; this.blitz(e.x, 0.4, fz(M.L), 2.2, 0.35, new T.Color(0xff4a4a)); break;
      case 'ecke': { const o = (this.eckM || [])[e.id]; if (o) o.blitz = 1; this.blitz(e.x, 0.3, fz(e.y), 1.1, 0.2, new T.Color(this.th ? this.th.kante : 0xfff0c0)); break; }
      case 'wachs': this.blitz(e.x, 0.4, fz(e.y), 1.4, 0.3, new T.Color(0xbff0ff)); break;
      case 'sinkt': this.beben = Math.max(this.beben, 0.25); break;
      case 'schlitten': case 'klebt': this.blitz(e.x, KY, fz(e.y) + 0.15, 0.7, 0.12); break;
      case 'netz': this.blitz(e.x, 0.1, fz(0.32), 1.6, 0.3, new T.Color(0xffd36a)); break;
      case 'bonus': this.blitz(p.pad.x, 0.3, fz(M.PY), 2.2, 0.35, new T.Color(e.gut ? 0xffe08a : 0xff4a5a)); break;
      case 'schusstreffer': this.blitz(e.x, 0.3, fz(e.y), 0.7, 0.12); break;
      case 'boss': { const c = new T.Color(this.th.boss[2]); this.blitz(e.x, 0.9, fz(e.y), 3.2, 0.3, c); this.scherben(e.x, fz(e.y), new T.Color(this.th.boss[0]), 8, 0, 1, 0.9); this.beben = 0.5; break; }
      case 'phase': this.beben = 1; break;
      case 'bossweg': for (let i = 0; i < 5; i++) this.scherben(e.x + (Math.random() - 0.5), fz(e.y) + (Math.random() - 0.5), new T.Color(i % 2 ? this.th.boss[0] : this.th.boss[2]), 22, 0, 1, 1); this.blitz(e.x, 1, fz(e.y), 7, 0.7, new T.Color(this.th.boss[2])); this.beben = 1.4; break;
      case 'ringweg': this.scherben(e.x, fz(e.y), this.farbe(e.s.f), 5, 0, 1); break;
      case 'extra': this.blitz(e.x, 0.5, fz(e.y), 2.0, 0.3, new T.Color(0xfff0c0)); break;
      case 'kette': { const c = this.ketteMats[((e.n || 1) - 1) % this.ketteMats.length].color; this.blitz(e.zx, SY + 0.2, fz(e.zy), 1.8, 0.3, c); break; }
      case 'schild': {
        const g = this.steinM.get(e.s.id), pl = g && g.userData.schildP;
        if (g) g.userData.wack = 1;
        if (pl) { if (e.weg) { g.remove(pl); g.userData.schildP = null; this.scherben(e.x, fz(e.y) + 0.4, new T.Color(0xffd27a), 8, 0, -1); this.schattenNeu(); } else pl.children.forEach(m => { m.material = this.matSchildR; }); }
        this.blitz(e.x, SY + 0.1, fz(e.y) + 0.45, 0.9, 0.15, new T.Color(0xffe0a0)); break;
      }
      case 'schalter': this.blitz(e.x, 0.5, fz(e.y), 2.2, 0.35, new T.Color(0xff8a5a)); if (e.offen) this.beben = Math.max(this.beben, 0.3); break;
      case 'riegelweg': this.scherben(e.x, fz(e.y), new T.Color(0xffd27a), 6, 0, 1); this.blitz(e.x, SY, fz(e.y), 1.2, 0.25, new T.Color(0xffe0a0)); break;
      /* Neues */
      case 'truhe': this.scherben(e.x, fz(e.y), new T.Color(0xffd060), 16, 0, 1, 0.3); this.blitz(e.x, 0.6, fz(e.y), 3.2, 0.45, new T.Color(0xffe08a)); this.beben = Math.max(this.beben, 0.25); break;
      case 'juwel': this.blitz(e.x, 0.4, fz(M.PY), 1.1, 0.18, this.farbe(e.j.f)); break;
      case 'schlupf': this.scherben(e.x, fz(e.y), new T.Color(e.art === 'flicker' ? 0x9affe0 : 0xd8b0ff), 7, 0, 1, 0.2); this.blitz(e.x, 0.4, fz(e.y), 1.4, 0.25, new T.Color(e.art === 'flicker' ? 0x6affe0 : 0xff8a3a)); break;
      case 'kaeferweg': this.scherben(e.x, fz(e.y), new T.Color(e.art === 'flicker' ? 0x2ac89a : 0x7a2aa0), 12, 0, 1, 0.1); this.blitz(e.x, 0.3, fz(e.y), 1.6, 0.25, new T.Color(e.art === 'flicker' ? 0x8affe0 : 0xffa040)); break;
      case 'biss': this.blitz(e.x, 0.3, fz(0.3), 1.8, 0.3, new T.Color(0xff4a3a)); this.beben = Math.max(this.beben, 0.2); break;
      case 'flick': this.blitz(e.kx, 0.4, fz(e.ky), 1.2, 0.25, new T.Color(0x6affe0)); this.blitz(e.x, SY + 0.2, fz(e.y), 1.6, 0.35, new T.Color(0x9affe0)); break;
      case 'zuendok': this.blitz(e.x, 0.6, fz(e.y), 3.6, 0.4, new T.Color(0xffb040)); this.welle(e.x, fz(e.y), 1.6, new T.Color(0xff9a30), 0.4); this.beben = Math.max(this.beben, 0.35); break;
      case 'verhaertet': for (const id of e.alt || []) { const g = this.steinM.get(id); if (g) { this.steinWeg(g); this.steinM.delete(id); } } this.scherben(e.x, fz(e.y), new T.Color(0x9a9088), 12, 0, 1, 0.1); this.blitz(e.x, 0.5, fz(e.y), 2.4, 0.4, new T.Color(0xb0a8a0)); this.schattenNeu(); break;
      case 'magnet': if (e.st === 'an') { this.blitz(e.x, 0.3, fz(e.y), 2.2, 0.3, new T.Color(0x6ab0ff)); this.welle(e.x, fz(e.y), e.m.r, new T.Color(0x6ab0ff), 0.45); } break;
      case 'spezial': this.blitz(p.pad.x, 0.4, fz(M.PY), 2.6, 0.35, new T.Color(0xfff0c0)); break;
      case 'welle': this.welle(e.x, fz(e.y), 2.5, new T.Color(0xffe0a0), 0.45); this.welle(e.x, fz(e.y), 1.7, new T.Color(0xffffff), 0.32); this.blitz(e.x, 0.5, fz(e.y), 4, 0.35, new T.Color(0xfff0c0)); this.beben = Math.max(this.beben, 0.5); break;
      case 'blitz': this.bolzen1(e.x, fz(e.y)); this.blitz(e.x, 0.5, fz(e.y), 2.2, 0.3, new T.Color(0xd8f6ff)); this.beben = Math.max(this.beben, 0.2); break;
      case 'glutweg': this.blitz(e.x, 0.5, fz(e.y), 2.4, 0.3, new T.Color(0xff6a20)); break;
      case 'funke': this.funke1(e.x, fz(e.y), e.zx, fz(e.zy)); this.blitz(e.zx, SY + 0.25, fz(e.zy), 1.3, 0.22, new T.Color(0xc8e8ff)); break;
      case 'lava': this.blitz(e.x, 0.5, fz(e.y), 2.6, 0.32, new T.Color(0xff6a20)); this.scherben(e.x, fz(e.y), new T.Color(0xff8a2a), 9, 0, 1, 0.3); break;
      case 'nabe': { const o = (this.nabeM || [])[e.id]; if (o) o.blitz = 1; this.blitz(e.x, 0.35, fz(e.y), 0.9, 0.16, new T.Color(0xffe0a0)); break; }
      case 'stockwerk': this.blitz(0, 0.8, fz(M.L - 1), 6, 0.6, new T.Color(0xffe08a)); break;
      case 'turm': this.blitz(e.x, 0.5, fz(e.y), 3, 0.5, new T.Color(0xff3a2a)); this.beben = 0.6; break;
      case 'ereignis': if (e.st === 'los' && e.art === 'gold') this.blitz(0, 1, fz(M.L / 2), 9, 0.6, new T.Color(0xffd040)); break;
    }
  }
  scherben(x, z, farbe, n, vx, vy, hoch) {
    const hell = farbe.clone().lerp(new T.Color(1, 1, 1), 0.25);
    for (let i = 0; i < n; i++) {
      const d = this.splitD[this.splitI], k = this.splitI; this.splitI = (this.splitI + 1) % this.nSplit;
      d.an = true; d.t = 0; d.d = 0.9 + Math.random() * 0.5; d.s = 0.6 + Math.random() * 0.8; d.p.set(x + (Math.random() - 0.5) * 0.6, SY + (hoch || 0) + Math.random() * 0.2, z + (Math.random() - 0.5) * 0.3);
      const a = Math.random() * TAU, sp = 1.5 + Math.random() * 3; d.v.set(Math.cos(a) * sp + (vx || 0) * 0.12, 2.5 + Math.random() * 3.5, Math.sin(a) * sp - (vy || 0) * 0.12);
      d.r.set(Math.random() * TAU, Math.random() * TAU, 0); d.w.set((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16);
      this.split.setColorAt(k, i % 3 ? farbe : hell);
    }
    this.split.instanceColor.needsUpdate = true;
  }
  splitTakt(dt) {
    let an = false;
    for (let i = 0; i < this.nSplit; i++) {
      const d = this.splitD[i]; if (!d.an) continue; an = true;
      d.t += dt; if (d.t >= d.d) { d.an = false; this.mx.makeScale(0, 0, 0); this.split.setMatrixAt(i, this.mx); continue; }
      d.v.y -= 15 * dt; d.p.addScaledVector(d.v, dt);
      if (d.p.y < 0.05 && Math.abs(d.p.x) < M.W / 2 + 0.2) { d.p.y = 0.05; d.v.y = Math.abs(d.v.y) * 0.32; d.v.x *= 0.6; d.v.z *= 0.6; d.w.multiplyScalar(0.6); }
      d.r.x += d.w.x * dt; d.r.y += d.w.y * dt; d.r.z += d.w.z * dt;
      const s = d.s * Math.min(1, (d.d - d.t) / 0.3); this.q.setFromEuler(d.r); this.sc.set(s, s, s); this.mx.compose(d.p, this.q, this.sc); this.split.setMatrixAt(i, this.mx);
    }
    if (an || this.splitAn) this.split.instanceMatrix.needsUpdate = true; this.splitAn = an;
    return an;
  }
  blitz(x, y, z, gr, d, farbe) { const b = this.blitze[this.blitzI]; this.blitzI = (this.blitzI + 1) % this.blitze.length; b.t = 0; b.d = d; b.gr = gr; b.s.position.set(x, y, z); b.s.visible = true; b.s.material.color.copy(farbe || new T.Color(1, 0.92, 0.78)); }
  blitzTakt(dt) { let an = false; for (const b of this.blitze) { if (!b.s.visible) continue; b.t += dt; const f = b.t / b.d; if (f >= 1) { b.s.visible = false; continue; } an = true; b.s.material.opacity = (1 - f) * 0.9; b.s.scale.setScalar(b.gr * (0.6 + f * 0.6)); } return an; }
  bewegt() { return this.splitAn || this.wellenAn || this.eckAn || this.blitze.some(b => b.s.visible) || this.beben > 0.001 || this.schautUm(); }

  /* ───── Kamera: das ganze Feld passt immer hinein (hochkant und quer, auch beim Mitdrehen), oben/unten bleibt Platz für Anzeige und Daumen ───── */
  groesse(w, h, frei) {
    this.gr = { w: Math.max(1, w), h: Math.max(1, h) }; this.frei = frei || this.frei;
    this.r.setSize(this.gr.w, this.gr.h, false); this.cam.aspect = this.gr.w / this.gr.h; this.passen = null; this.kameraStellen(); this.male();
  }
  stelle(cam, d, neig, yaw, ziel) { const h = Math.sin(neig) * d; cam.position.set(Math.sin(yaw) * h, Math.cos(neig) * d, Math.cos(yaw) * h).add(ziel); cam.lookAt(ziel); }
  kameraStellen() {
    const cam = this.cam, W = this.gr.w, H = this.gr.h, f = this.frei;
    const quer = W > H * 1.05, neig = quer ? 0.74 : 0.56;          // Blickwinkel (Bogenmaß von oben): hochkant etwas steiler
    if (!this.passen || this.passen.w !== W || this.passen.h !== H || this.passen.f !== f) {
      cam.clearViewOffset(); cam.fov = quer ? 24 : 34; cam.aspect = W / H; cam.updateProjectionMatrix();
      if (this.saeulen) for (const m of this.saeulen) m.visible = !(quer && m.userData.vorn);   // quer stünden die vorderen Säulen mitten im Bild
      const ecken = []; for (const x of [-M.W / 2 - 0.62, M.W / 2 + 0.62]) for (const z of [-M.L / 2 - 0.6, M.L / 2 + 0.25]) for (const y of [0, 0.66]) ecken.push(new T.Vector3(x, y, z));
      const aw = Math.max(50, W - f.l - f.r), ah = Math.max(50, H - f.o - f.u), ziel = new T.Vector3(0, 0, -0.3), v = new T.Vector3();
      const mass = (d, yaw) => { this.stelle(cam, d, neig, yaw, ziel); cam.updateMatrixWorld(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const e of ecken) { v.copy(e).project(cam); const px = (v.x + 1) / 2 * W, py = (1 - v.y) / 2 * H; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); } return [x0, x1, y0, y1]; };
      let lo = 8, hi = 90, box = null;
      for (let i = 0; i < 26; i++) {
        const d = (lo + hi) / 2; let ok = true;
        for (const yaw of [-DREH, DREH]) { const b = mass(d, yaw); if (b[1] - b[0] > aw * 0.985 || b[3] - b[2] > ah * 0.985) { ok = false; break; } }
        if (ok) { const b = mass(d, 0); if (b[1] - b[0] <= aw && b[3] - b[2] <= ah) { hi = d; box = b; continue; } }
        lo = d;
      }
      const d = hi; this.passen = { w: W, h: H, f, d, neig, ziel, box };
      if (this.sz.fog) { this.sz.fog.near = d + 6; this.sz.fog.far = d * 2.2 + 40; }   // der Tisch bleibt klar, nur die Ferne verschwimmt
      if (box) { const cx = (box[0] + box[1]) / 2, cy = (box[2] + box[3]) / 2, zx = f.l + aw / 2, zy = f.o + ah / 2; this.passen.ox = zx - cx; this.passen.oy = zy - cy; }
    }
    const pa = this.passen, b = this.beben, bl = this.blick;
    this.stelle(cam, pa.d, klemm(pa.neig + bl.neig, 0.2, 1.1), this.sway + bl.yaw, pa.ziel);
    if (b) cam.position.x += (Math.random() - 0.5) * b * 0.25;
    if (pa.ox || pa.oy) cam.setViewOffset(W, H, -(pa.ox || 0), -(pa.oy || 0), W, H); else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }
  /* Bildschirm-Punkt → x auf dem Spielfeld (für die Steuerung) */
  feldX(cx, cy) {
    const r = this.r.domElement.getBoundingClientRect(); this.v2.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.v2, this.cam); const p = new T.Vector3(); return this.ray.ray.intersectPlane(this.ebene, p) ? p.x : null;
  }
  /* wie viele Pixel ist ein Feld-Schritt am Schlitten breit (für das Ziehen mit dem Finger) */
  pixelProEinheit() { const a = new T.Vector3(-1, KY, fz(M.PY)).project(this.cam), b = new T.Vector3(1, KY, fz(M.PY)).project(this.cam); return Math.hypot(b.x - a.x, (b.y - a.y) * this.gr.h / this.gr.w) / 2 * this.gr.w / 2; }
  /* wo auf dem Bildschirm liegt ein Feld-Punkt (für Schildchen) */
  schirm(x, y) { const v = new T.Vector3(x, KY, fz(y)).project(this.cam); return { x: (v.x + 1) / 2 * this.gr.w, y: (1 - v.y) / 2 * this.gr.h }; }
  /* Schlitten-Look aus der Werkstatt */
  padSteinFarbe() { const m = this.padSteinMat, look = this.look || 'gold', L = KX.LOOKS && KX.LOOKS[look]; const st = L && L.stein ? L.stein : [this.th ? this.th.kristall.color : 0xffa236, this.th ? this.th.kristall.emissive : 0xff7a10]; m.color.set(st[0]); m.emissive.set(st[1]); }
  setzeLook(look) {
    this.look = look; const m = this.padMat, L = (KX.LOOKS && KX.LOOKS[look]) || KX.LOOKS.gold;
    m.color.set(L.farbe); m.metalness = L.metall; m.roughness = L.rau; m.userData.leucht = L.leucht || 0; this.padBandMat.color.set(L.band || 0x5a1e10);
    m.needsUpdate = true; this.padSteinFarbe(); this.male();
  }
  male() { if (this.tot) return; this.r.render(this.sz, this.cam); }
  weg() { this.tot = true; try { this.kulisseWeg(); this.r.dispose(); this.r.forceContextLoss && this.r.forceContextLoss(); } catch (e) { /* egal */ } if (this.r.domElement.parentNode) this.r.domElement.parentNode.removeChild(this.r.domElement); }
};
/* Schlitten-Looks: einer zum Start, die anderen schenken die Endgegner */
KX.LOOKS = {
  gold: { name: 'Pala dorada', sym: '🥇', text: 'El clásico: brilla como el sol del atardecer', farbe: 0xf6c454, metall: 1, rau: 0.2 },
  bernstein: { name: 'Pala de ámbar', sym: '🔶', text: 'Brilla cálida por dentro', farbe: 0xffa236, metall: 0.2, rau: 0.12, leucht: 0xff7010, stein: [0xfff0c0, 0xffa030] },
  eis: { name: 'Pala de hielo', sym: '🧊', text: 'Plata fría con cristal azul', farbe: 0xdcecf6, metall: 1, rau: 0.14, band: 0x2a5a8a, stein: [0x9fe8ff, 0x2a8fd0] },
  smaragd: { name: 'Pala esmeralda', sym: '💚', text: 'Cristal verde con bandas doradas', farbe: 0x2fc87a, metall: 0.3, rau: 0.1, leucht: 0x0a6030, band: 0xc8a040, stein: [0xfff0a0, 0xd0a020] },
  glut: { name: 'Pala de brasa', sym: '🔥', text: 'Hierro oscuro, incandescente por dentro', farbe: 0x3a2a26, metall: 0.9, rau: 0.35, leucht: 0xff4010, band: 0xff6a20, stein: [0xff5a20, 0xff2000] },
  perle: { name: 'Pala de nácar', sym: '🐚', text: 'Brilla en todos los colores', farbe: 0xfff2f4, metall: 0.2, rau: 0.15, band: 0xe0a890, stein: [0xffffff, 0x704050] },
  sterne: { name: 'Pala estelar', sym: '🌌', text: 'Azul noche con latón y brillo estelar', farbe: 0x2a2a7a, metall: 0.8, rau: 0.2, leucht: 0x3020a0, band: 0xdcb462, stein: [0xc8a0ff, 0x6020d0] },
  sonne: { name: 'Pala del desierto', sym: '🏜️', text: 'Turquesa con bandas doradas', farbe: 0x1ab8b0, metall: 0.5, rau: 0.16, leucht: 0x055a56, band: 0xe8b85a, stein: [0xffd070, 0xe08a10] },
  kirsche: { name: 'Pala de cerezo', sym: '🌸', text: 'Laca roja con piedra de flor rosa', farbe: 0xb0182a, metall: 0.2, rau: 0.14, band: 0xe0b060, stein: [0xffc0d8, 0xd03a7a] },
  wolke: { name: 'Pala de nubes', sym: '☁️', text: 'Blanca como una nube, con azul cielo', farbe: 0xf4f8ff, metall: 0.3, rau: 0.25, band: 0x4a90e0, stein: [0xa8d8ff, 0x2a7ae0] },
  krone: { name: 'Pala del rey', sym: '👑', text: 'Negro y oro con rubí', farbe: 0x1a1620, metall: 0.9, rau: 0.18, band: 0xf4c850, stein: [0xff3a5a, 0xb0002a] },
};
})();
/* 💎 Kristallbruch – Teil 3: Klänge und Musik, alles selbst erzeugt (keine Dateien, keine Stimme).
   Rev 161: Jede Welt hat ihr eigenes kleines Musikstück (Flächen, Kristall-Glocken, Bass, Melodie, sanfter Takt, Hall und Echo),
   das sich alle acht Takte weiterentwickelt. Die Geräusche klingen nach Glas und Kristall, passen zur Tonart der Welt,
   kommen von links oder rechts – je nachdem, wo es passiert – und haben etwas Raum. */
(() => {
'use strict';
const KX = window.Kristall;
const hz = st => 440 * Math.pow(2, st / 12);
const m12 = n => ((n % 12) + 12) % 12;
const klemm = (v, a, b) => Math.max(a, Math.min(b, v));

/* ───── die Stücke ───── */
const LEITERN = { moll: [0, 2, 3, 5, 7, 8, 10], dorisch: [0, 2, 3, 5, 7, 9, 10], dur: [0, 2, 4, 5, 7, 9, 11], lydisch: [0, 2, 4, 6, 7, 9, 11], hijaz: [0, 1, 4, 5, 7, 8, 10] };
/* Akkord = Stufe der Leiter + Art: '' Dreiklang, '7' mit Septime, '9' mit None, 's2'/'s4' vorgehalten, 'D' als Dur (führt zurück) */
const STUECKE = {
  bernstein: { bpm: 76, T: 0, leiter: 'moll', mel: [0, 2, 3, 7, 10], folge: ['0 9', '5 7', '2', '6 s2', '0', '5 7', '3 7', '4 D'], arp: 'glocke', muster: 'wiege', stimme: 'floete', bass: 'ruhig', schlag: 'sanft', flaeche: 'triangle', filter: 1150, hall: 0.5 },
  eis: { bpm: 66, T: -5, leiter: 'moll', mel: [0, 2, 3, 7, 10], folge: ['0 9', '5 7', '2 7', '6 s2', '0', '3 7', '5 7', '4 s4'], arp: 'glocke', muster: 'glitzer', stimme: 'glocke', bass: 'lang', schlag: '', flaeche: 'sine', filter: 1900, hall: 0.75, hoch: 5 },
  smaragd: { bpm: 80, T: -7, leiter: 'dur', mel: [0, 2, 4, 7, 9], folge: ['0 9', '4', '5 7', '3 7', '0', '2 7', '3', '4 s4'], arp: 'kalimba', muster: 'auf', stimme: 'floete', bass: 'gehen', schlag: 'sanft', flaeche: 'triangle', filter: 1350, hall: 0.45 },
  vulkan: { bpm: 70, T: -9, leiter: 'moll', mel: [0, 3, 5, 7, 10], folge: ['0', '5', '6', '0 s2', '3 7', '5 7', '6', '4 D'], arp: 'harfe', muster: 'auf', stimme: 'horn', bass: 'stampf', schlag: 'schmiede', flaeche: 'sawtooth', filter: 700, hall: 0.45, tief: 1 },
  perle: { bpm: 62, T: 1, leiter: 'dorisch', mel: [0, 2, 3, 7, 9], folge: ['0 7', '3', '0 9', '3 7', '6', '2 7', '3', '4 s2'], arp: 'glocke', muster: 'wiege', stimme: 'floete', bass: 'lang', schlag: '', flaeche: 'sine', filter: 1550, hall: 0.7 },
  sterne: { bpm: 58, T: 3, leiter: 'lydisch', mel: [0, 2, 4, 7, 9, 11], folge: ['0 7', '1', '0 9', '1', '2 7', '1', '5 7', '4 s2'], arp: 'glocke', muster: 'glitzer', stimme: 'glocke', bass: 'lang', schlag: '', flaeche: 'sine', filter: 2100, hall: 0.8, hoch: 5 },
  wueste: { bpm: 72, T: -7, leiter: 'hijaz', mel: [0, 1, 4, 5, 7, 8], folge: ['0', '1', '0', '3', '1', '0', '6', '0'], arp: 'harfe', muster: 'wiege', stimme: 'floete', bass: 'gehen', schlag: 'wueste', flaeche: 'triangle', filter: 1050, hall: 0.45 },
  kirsche: { bpm: 64, T: 2, leiter: 'moll', mel: [0, 2, 3, 7, 8], folge: ['0', '5 7', '3 7', '4 s4', '0 9', '5', '2 7', '6 s2'], arp: 'harfe', muster: 'glitzer', stimme: 'floete', bass: 'ruhig', schlag: '', flaeche: 'sine', filter: 1450, hall: 0.6 },
  wolken: { bpm: 70, T: -2, leiter: 'dur', mel: [0, 2, 4, 7, 9], folge: ['0 9', '5 7', '3 7', '4', '0', '2 7', '3 9', '1 7'], arp: 'glocke', muster: 'wiege', stimme: 'floete', bass: 'ruhig', schlag: 'sanft', flaeche: 'sine', filter: 1750, hall: 0.65, hoch: 3 },
  krone: { bpm: 68, T: -4, leiter: 'dur', mel: [0, 2, 4, 7, 9], folge: ['0', '4', '5 7', '2 7', '3', '0', '3 9', '4 s4'], arp: 'harfe', muster: 'auf', stimme: 'horn', bass: 'gehen', schlag: 'koenig', flaeche: 'triangle', filter: 1250, hall: 0.55 },
};
const ARP = { auf: [0, 1, 2, 3, 4, 3, 2, 1], wiege: [0, 2, 1, 3, 2, 4, 3, 2], glitzer: [5, -1, 3, -1, 4, 2, -1, 1] };
/* Bass: [Achtel, Länge, Abstand zum Grundton] */
const BASS = { lang: [[0, 8, 0]], ruhig: [[0, 6, 0], [6, 2, 7]], gehen: [[0, 4, 0], [4, 2, 7], [6, 2, 12]], stampf: [[0, 2, 0], [2, 2, 0], [4, 2, 0], [6, 2, 7]] };
/* sanfter Takt: [Achtel, p = Pauke / t = Rassel, Stärke] */
const SCHLAG = {
  sanft: [[0, 'p', 0.5], [2, 't', 0.45], [4, 't', 0.22], [6, 't', 0.45], [7, 't', 0.18]],
  schmiede: [[0, 'p', 0.8], [3, 't', 0.3], [4, 'p', 0.55], [6, 't', 0.5]],
  wueste: [[0, 'p', 0.75], [2, 't', 0.35], [3, 'p', 0.45], [5, 't', 0.3], [6, 't', 0.5], [7, 't', 0.22]],
  koenig: [[0, 'p', 0.75], [4, 't', 0.4], [6, 'p', 0.32], [7, 'p', 0.28]],
  boss: [[0, 'p', 0.85], [1, 't', 0.25], [2, 'p', 0.45], [3, 't', 0.35], [4, 'p', 0.8], [5, 't', 0.25], [6, 'p', 0.45], [7, 't', 0.4]],
};
const RHYTHMEN = [[4, 4], [2, 2, 4], [3, 1, 4], [6, 2], [-2, 2, 4], [2, 4, 2], [4, 2, 2], [-4, 4], [3, 3, 2], [2, 2, 2, 2], [-2, 6]];
const SCHLUSS = [[8], [6, -2], [4, 4]];

const fenster = (pcs, T, lo, hi) => { const r = []; for (let n = lo; n <= hi; n++) if (pcs.indexOf(m12(n - T)) >= 0) r.push(n); return r; };
/* reibt: ein Ton einen Halbton über einem Akkordton (oder große Septime unter dem Grundton) klingt schief */
const reibt = (p, pcs, g) => pcs.indexOf(p) < 0 && pcs.some(q => { const d = m12(p - q); return d === 1 || (d === 11 && q === g); });
function akkord(S, code) {
  const teile = code.split(' '), art = teile[1] || '', L = LEITERN[S.leiter], d = +teile[0], ton = k => L[(d + k) % 7], g = ton(0);
  const pcs = [g, art === 's2' ? ton(1) : art === 's4' ? ton(3) : art === 'D' ? m12(g + 4) : ton(2), ton(4)];
  if (art === '7') pcs.push(ton(6)); if (art === '9') pcs.push(ton(1));
  const T = S.T, plo = S.tief ? -19 : -15;
  let pad = fenster(pcs, T, plo, plo + 11);
  for (let i = 1; i < pad.length; i++) if (pad[i] - pad[i - 1] === 1) pad[i - 1] -= 12;
  pad.sort((a, b) => a - b); if (pad.length < 4) pad.push(pad[0] + 12);
  const grund = -29 + m12(T + g + 29), quint = grund + m12(pcs[2] - g);
  const arpPcs = pcs.slice(), neun = m12(g + 2); if (L.indexOf(neun) >= 0 && arpPcs.indexOf(neun) < 0 && !reibt(neun, pcs, g)) arpPcs.push(neun);
  const alo = (S.arp === 'harfe' ? -10 : S.arp === 'kalimba' ? -5 : -1) + (S.hoch || 0);
  const mlo = (S.stimme === 'horn' ? -14 : S.stimme === 'glocke' ? 2 : -3) + (S.hoch ? 2 : 0);
  const melPcs = S.mel.concat(pcs).filter((p, i, a) => a.indexOf(p) === i && !reibt(p, pcs, g));
  return { g, pcs, pad, grund, quint, arp: fenster(arpPcs, T, alo, alo + 23), mel: fenster(melPcs, T, mlo, mlo + 16), stark: fenster(pcs, T, mlo, mlo + 16) };
}

KX.Ton = class {
  constructor(eins) { this.eins = eins; this.ctx = null; this.musikAn = false; this.uhr = 0; this.takt = 0; this.naechste = 0; this.fremd = null; this.letzt = {}; this.x = 0; this.saat = 1; }
  an() {
    if (!this.ctx) {
      try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; this.ctx = new C(); this.aufbau(); } catch (e) { this.ctx = null; return; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  /* Klangwege: Geräusche (gebändigt, etwas Raum) und Musik (Hall, Echo, sanft zusammengehalten) */
  aufbau() {
    const c = this.ctx;
    this.haupt = c.createGain(); this.haupt.gain.value = 0.9; this.haupt.connect(c.destination);
    const n = c.sampleRate, b = c.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.rauschen = b;
    const komp = (schwelle, verh) => { const k = c.createDynamicsCompressor(); k.threshold.value = schwelle; k.knee.value = 12; k.ratio.value = verh; k.attack.value = 0.006; k.release.value = 0.25; return k; };
    /* Hall: ein weicher Raum (selbst gerechnet) */
    this.hall = c.createConvolver(); this.hall.buffer = this.raum(1.5); this.hallG = c.createGain(); this.hallG.gain.value = 0.7; this.hall.connect(this.hallG); this.hallG.connect(this.haupt);
    /* Geräusche */
    this.fxK = komp(-16, 4); this.fxK.connect(this.haupt);
    this.fx = c.createGain(); this.fx.gain.value = 0.42; this.fx.connect(this.fxK);
    this.fxH = c.createGain(); this.fxH.gain.value = 0.16; this.fx.connect(this.fxH); this.fxH.connect(this.hall);
    /* Musik: Lautstärke-Blende (mus) – der Hall-Anteil der Musik blendet mit (mSend) */
    this.mus = c.createGain(); this.mus.gain.value = 0; this.mus.connect(this.haupt);
    this.mK = komp(-20, 3); this.mK.connect(this.mus);
    this.mSend = c.createGain(); this.mSend.gain.value = 0; this.mSend.connect(this.hall);
    /* Echo: hin und her (links/rechts), jedes Mal leiser und dunkler */
    const eIn = c.createGain(), dl = c.createDelay(2), dr = c.createDelay(2), fb = c.createGain(), lp = c.createBiquadFilter(), eOut = c.createGain(), eH = c.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 2400; fb.gain.value = 0.34; eOut.gain.value = 0.75; eH.gain.value = 0.35;
    eIn.connect(dl); this.verbinde(dl, eOut, -0.65); dl.connect(dr); this.verbinde(dr, eOut, 0.65); dr.connect(lp); lp.connect(fb); fb.connect(dl);
    eOut.connect(this.mK); eOut.connect(eH); eH.connect(this.mSend); this.dl = dl; this.dr = dr;
    const bus = (dry, h, e) => {
      const g = c.createGain(), a = c.createGain(); a.gain.value = dry; g.connect(a); a.connect(this.mK);
      if (h) { const x = c.createGain(); x.gain.value = h; g.connect(x); x.connect(this.mSend); }
      if (e) { const x = c.createGain(); x.gain.value = e; g.connect(x); x.connect(eIn); }
      return g;
    };
    this.B = { flaeche: bus(0.8, 0.55, 0), glocke: bus(0.8, 0.5, 0.38), harfe: bus(0.85, 0.4, 0.26), kalimba: bus(0.85, 0.38, 0.28), stimme: bus(0.8, 0.45, 0.22), bass: bus(1, 0.08, 0), schlag: bus(0.9, 0.18, 0) };
    if (this.S) this.stimmung(this.thema, this.boss, true);
  }
  raum(dauer) {
    const c = this.ctx, sr = c.sampleRate, n = Math.floor(sr * dauer), vor = Math.floor(sr * 0.018), b = c.createBuffer(2, n, sr);
    for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let lp = 0; for (let i = vor; i < n; i++) { const x = (Math.random() * 2 - 1) * Math.pow(1 - (i - vor) / (n - vor), 3.4); lp += (x - lp) * (0.55 - 0.4 * (i / n)); d[i] = lp; } }
    return b;
  }
  verbinde(knoten, ziel, x) {
    const c = this.ctx, st = Math.round(klemm(x || 0, -1, 1) * 4);
    if (!st || !c.createStereoPanner) { knoten.connect(ziel); return; }
    const m = ziel.__pan || (ziel.__pan = {}); let p = m[st];
    if (!p) { p = m[st] = c.createStereoPanner(); p.pan.value = st / 4; p.connect(ziel); }
    knoten.connect(p);
  }
  /* ───── Bausteine ───── */
  osz(typ, f, t0, dauer, laut, ziel, f2, x) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = typ; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dauer);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
    o.connect(g); this.verbinde(g, ziel || this.fx, x); o.start(t0); o.stop(t0 + dauer + 0.05);
  }
  /* Glas/Kristall: Sinus, den ein zweiter Ton kurz „anschlägt“ (FM) – hell im Anschlag, rein im Ausklang */
  glas(t, n, v, dauer, verh, x, ziel, staerke) {
    const c = this.ctx, f = hz(n), car = c.createOscillator(), mod = c.createOscillator(), mi = c.createGain(), g = c.createGain();
    car.frequency.value = f; mod.frequency.value = f * (verh || 3.5); const s = staerke == null ? 1.2 : staerke;
    const ma = Math.min(0.5, dauer * 0.45); mi.gain.setValueAtTime(f * s, t); mi.gain.exponentialRampToValueAtTime(f * s * 0.03 + 0.01, t + ma); mi.gain.exponentialRampToValueAtTime(0.01, t + ma + 0.12);
    mod.connect(mi); mi.connect(car.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.setTargetAtTime(0, t + 0.004, dauer / 5);
    car.connect(g); this.verbinde(g, ziel || this.fx, x);
    car.start(t); mod.start(t); car.stop(t + dauer * 0.85 + 0.05); mod.stop(t + ma + 0.14);
  }
  /* Rauschen durch einen Filter (Splitter, Wind, Zischen, Grollen) */
  rausch(t, dauer, v, typ, f1, f2, q, x, ziel) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.rauschen;
    f.type = typ || 'bandpass'; f.Q.value = q || 1; f.frequency.setValueAtTime(f1, t); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dauer);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.setTargetAtTime(0, t + 0.004, dauer / 4);
    s.connect(f); f.connect(g); this.verbinde(g, ziel || this.fx, x); s.start(t, Math.random() * 0.6); s.stop(t + dauer + 0.05);
  }
  /* Glitzern: ein paar winzige, sehr hohe Klänge hintereinander */
  funkeln(t, zahl, dauer, v, x) { for (let i = 0; i < zahl; i++) this.osz('sine', 2800 + Math.random() * 3600, t + Math.random() * dauer, 0.05 + Math.random() * 0.05, v * (0.6 + Math.random() * 0.4), null, null, (x || 0) + (Math.random() - 0.5) * 0.6); }
  /* Holz-Klang (Schlitten): weicher Ton mit kurzem hellem Anteil */
  holz(t, n, v, x) {
    const c = this.ctx, f = hz(n), o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), g2 = c.createGain();
    o.frequency.setValueAtTime(f * 1.02, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03); o2.frequency.value = f * 4;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.setTargetAtTime(0, t + 0.003, 0.09);
    g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(v * 0.35, t + 0.002); g2.gain.setTargetAtTime(0, t + 0.002, 0.014);
    o.connect(g); o2.connect(g2); this.verbinde(g, this.fx, x); this.verbinde(g2, this.fx, x); o.start(t); o2.start(t); o.stop(t + 0.6); o2.stop(t + 0.2);
  }
  /* Töne der Welt: k-te Stufe der Melodie-Leiter über dem Grundton (k = 0, 1, 2 …) */
  stufe(k, okt) { const S = this.S || STUECKE.bernstein, L = S.mel, n = L.length, o = Math.floor(k / n); return S.T + 12 * (okt == null ? 1 : okt) + 12 * o + L[m12(k - o * n) % n]; }

  /* ───── Geräusche – gleiche kommen höchstens alle 35 ms (bei vielen Kugeln sonst zu laut) ───── */
  spiel(art, o) {
    if (!this.eins.ton || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + 0.005; if (this.letzt[art] && t - this.letzt[art] < 0.035) return; this.letzt[art] = t; o = o || {};
    const x = klemm((this.x || 0) / 5.5, -1, 1) * 0.65, S = this.S || STUECKE.bernstein, T = S.T, A = this.akt;
    switch (art) {
      /* Steine */
      case 'kaputt': {
        const s = o.s || {}, k = Math.min(12, (o.kombi || 1) - 1), n = this.stufe(k) - (s.cw > 1 || s.ch > 1 ? 12 : 0);
        if (s.t === 'h') { this.rausch(t, 0.16, 0.2, 'bandpass', 1400, 600, 0.9, x); this.glas(t, n - 12, 0.08, 0.5, 2.1, x); }
        else { this.glas(t, n, 0.14, 0.75, 3.5, x, null, 1.5); this.rausch(t, 0.09, 0.09, 'bandpass', 5200, 2600, 1.4, x); }
        this.funkeln(t + 0.02, k > 5 ? 2 : 1, 0.14, 0.013, x); break;
      }
      case 'lage': { const k = Math.min(12, (o.kombi || 1) - 1), n = this.stufe(k) - 12; this.glas(t, n, 0.1, 0.4, 2.4, x, null, 0.9); this.rausch(t, 0.07, 0.12, 'bandpass', 2200, 1100, 0.9, x); this.osz('sine', 180, t, 0.09, 0.06, null, 110, x); break; }
      case 'riss': this.rausch(t, 0.08, 0.18, 'bandpass', 1600, 700, 0.9, x); this.osz('triangle', 196, t, 0.14, 0.16, null, 140, x); break;
      case 'gold': this.glas(t, T + 24, 0.07, 0.55, 1.41, x, null, 1.6); this.rausch(t, 0.03, 0.05, 'highpass', 5000, null, 0.7, x); break;
      case 'ecke': this.glas(t, T + 19, 0.07, 0.4, 1.41, x, null, 1.3); this.osz('sine', 1760, t, 0.05, 0.025, null, null, x); break;
      case 'nabe': this.glas(t, T + 14, 0.07, 0.5, 2, x, null, 1); this.osz('sine', hz(T - 10), t, 0.2, 0.05, null, null, x); break;
      case 'wand': this.rausch(t, 0.02, 0.045, 'bandpass', 2600, null, 2, x); this.osz('sine', 980, t, 0.035, 0.018, null, 760, x); break;
      case 'schlitten': {
        const nn = A ? A.pad.concat(A.pad.map(p => p + 12)) : [T - 12, T - 5, T, T + 7], i = klemm(Math.round(((o.u || 0) * 0.5 + 0.5) * (nn.length - 1)), 0, nn.length - 1);
        this.holz(t, nn[i] - 3 < -20 ? nn[i] + 12 : nn[i], 0.2, x); this.osz('sine', 130, t, 0.08, 0.08, null, 75); break;
      }
      case 'klebt': this.osz('sine', 260, t, 0.16, 0.18, null, 160, x); this.rausch(t, 0.06, 0.05, 'lowpass', 900, null, 0.7, x); break;
      case 'los': this.rausch(t, 0.25, 0.05, 'bandpass', 600, 3200, 1.2, x); this.osz('sine', 300, t, 0.18, 0.08, null, 620, x); this.glas(t + 0.16, this.stufe(5), 0.05, 0.5, 3.5, x); break;
      case 'spreng': this.rausch(t, 0.6, 0.32, 'lowpass', 1600, 260, 0.8, x); this.osz('sine', 95, t, 0.55, 0.3, null, 38); this.rausch(t + 0.03, 0.3, 0.08, 'highpass', 3500, null, 0.8, x); this.funkeln(t + 0.08, 5, 0.4, 0.016, x); break;
      case 'tor': this.rausch(t, 0.32, 0.06, 'bandpass', 500, 2600, 2, x); this.glas(t + 0.05, this.stufe(5), 0.06, 0.6, 2, x); this.glas(t + 0.13, this.stufe(7), 0.05, 0.6, 2, x); break;
      case 'wachs': this.osz('sine', hz(T + 14), t, 0.3, 0.04, null, hz(T + 21), x); this.funkeln(t, 3, 0.2, 0.012, x); break;
      case 'sinkt': this.osz('sine', 70, t, 0.5, 0.2, null, 52); this.rausch(t, 0.4, 0.08, 'lowpass', 400, 150, 0.7); break;
      case 'decke': this.osz('triangle', hz(7), t, 0.3, 0.1, null, hz(2), x); break;
      /* Kugel, Kapseln, Boni */
      case 'kapsel': this.osz('sine', 620, t, 0.09, 0.07, null, 980, x); this.glas(t + 0.04, this.stufe(7), 0.05, 0.45, 3, x); break;
      case 'bonus':
        if (o.gut) { [5, 6, 7, 8, 10].forEach((k, i) => this.glas(t + i * 0.055, this.stufe(k), 0.085, 0.7, 3.5, x + (i - 2) * 0.1)); this.funkeln(t + 0.2, 4, 0.3, 0.014, x); }
        else { this.osz('triangle', hz(T - 4), t, 0.45, 0.09, null, hz(T - 10), x); this.osz('triangle', hz(T - 3.6), t, 0.45, 0.06, null, hz(T - 9.6), x); this.osz('sine', 150, t + 0.05, 0.3, 0.1, null, 80); }
        break;
      case 'kugelweg': this.osz('sine', hz(T + 7), t, 0.7, 0.13, null, hz(T - 17)); this.rausch(t, 0.5, 0.06, 'bandpass', 2400, 300, 1.4); this.osz('sine', 90, t + 0.45, 0.35, 0.12, null, 55); break;
      case 'netz': this.osz('sine', 220, t, 0.18, 0.1, null, 330, x); this.glas(t, this.stufe(5), 0.06, 0.4, 2, x); this.glas(t + 0.06, this.stufe(7), 0.05, 0.4, 2, x); break;
      case 'schuss': this.osz('sine', 1500, t, 0.07, 0.05, null, 600, x); this.rausch(t, 0.03, 0.03, 'highpass', 4000, null, 0.7, x); break;
      case 'tropfen': this.osz('sine', 820, t, 0.14, 0.07, null, 300, x); this.glas(t + 0.1, this.stufe(4), 0.03, 0.3, 2, x); break;
      case 'juwel': { const k = 5 + ((o.n || 0) % 5); this.glas(t, this.stufe(k), 0.1, 0.6, 3.5, x); this.glas(t + 0.04, this.stufe(k + 2), 0.04, 0.4, 3.5, x); this.funkeln(t + 0.03, 2, 0.12, 0.012, x); break; }
      /* Endgegner */
      case 'boss': this.glas(t, T - 24, 0.2, 1.3, 1.4, x, null, 1.8); this.osz('sine', hz(T - 36), t, 0.6, 0.2); this.rausch(t, 0.25, 0.1, 'lowpass', 900, 200, 0.7, x); break;
      case 'phase': this.osz('sawtooth', 70, t, 1, 0.07, null, 45); this.rausch(t, 0.8, 0.12, 'bandpass', 300, 1600, 1.5); break;
      case 'bossweg': this.rausch(t, 0.9, 0.3, 'bandpass', 3000, 800, 0.8); this.osz('sine', 80, t, 0.8, 0.3, null, 35); [0, 2, 4, 5, 7, 9].forEach((k, i) => this.glas(t + 0.2 + i * 0.1, this.stufe(k + 3), 0.12, 1, 3.5, (i - 2.5) * 0.2)); this.funkeln(t + 0.3, 8, 0.8, 0.016); break;
      /* Ende eines Levels, Sterne, Menü */
      case 'sieg': {
        const ak = [-12, -5, 0, LEITERN[S.leiter][2]].map(s => T + s);
        ak.forEach(n => this.osz('triangle', hz(n), t + 0.05, 1.8, 0.035, null, null, 0));
        [0, 2, 3, 5, 7, 8].forEach((k, i) => this.glas(t + i * 0.11, this.stufe(k + 2), 0.12, 1.1, 3.5, (i - 2.5) * 0.18));
        this.funkeln(t + 0.6, 8, 0.8, 0.014); break;
      }
      case 'aus': [4, 2, 1, 0].forEach((k, i) => { this.glas(t + i * 0.22, this.stufe(k, 0), 0.09, 0.9, 2, 0, null, 0.6); }); this.osz('sine', hz(T - 24), t + 0.6, 1.2, 0.08); break;
      case 'stern': { const k = o.n === 3 ? 9 : o.n === 2 ? 7 : 5; this.glas(t, this.stufe(k), 0.14, 1, 3.5); this.glas(t + 0.03, this.stufe(k) + 12, 0.04, 0.6, 3.5); this.funkeln(t + 0.05, 3 + o.n, 0.3, 0.014); break; }
      case 'klick': this.osz('sine', 1150, t, 0.035, 0.07, null, 900); this.rausch(t, 0.015, 0.02, 'highpass', 6000, null, 0.7); break;
      case 'kauf': [5, 7, 9].forEach((k, i) => this.glas(t + i * 0.05, this.stufe(k), 0.08, 0.5, 3.5)); this.funkeln(t + 0.1, 2, 0.15, 0.012); break;
      /* Spezialschlag, Käfer, Truhe, Zündschnur, Magnet, Ereignisse, Aufträge */
      case 'voll': [5, 7, 9].forEach((k, i) => this.glas(t + i * 0.07, this.stufe(k), 0.06, 0.7, 3.5)); this.funkeln(t + 0.15, 3, 0.3, 0.012); break;
      case 'spezial': this.rausch(t, 0.35, 0.08, 'bandpass', 400, 3000, 1.2, x); [3, 5, 7].forEach((k, i) => this.glas(t + 0.05 + i * 0.05, this.stufe(k), 0.1, 0.7, 3.5)); break;
      case 'welle': this.rausch(t, 0.45, 0.22, 'bandpass', 2400, 300, 0.8, x); this.osz('sine', 140, t, 0.5, 0.26, null, 48); break;
      case 'blitz': this.rausch(t, 0.25, 0.22, 'highpass', 2500, null, 0.7, x); this.osz('square', 1600, t, 0.08, 0.025, null, 300, x); this.rausch(t + 0.05, 0.3, 0.1, 'lowpass', 700, 200, 0.7); break;
      case 'glut': this.rausch(t, 0.3, 0.06, 'bandpass', 500, 2200, 1.4, x); [0, 1, 2, 4].forEach((k, i) => this.glas(t + i * 0.045, this.stufe(k + 4), 0.08, 0.5, 2, x)); break;
      case 'truhe': this.osz('square', 160, t, 0.12, 0.04, null, 110, x); this.rausch(t, 0.08, 0.06, 'lowpass', 700, null, 0.7, x); [0, 1, 2, 3, 5].forEach((k, i) => this.glas(t + 0.12 + i * 0.05, this.stufe(k + 5), 0.08, 0.6, 3.5, x)); this.funkeln(t + 0.3, 5, 0.4, 0.014, x); break;
      case 'schlupf': for (let i = 0; i < 4; i++) this.rausch(t + i * 0.035, 0.025, 0.12, 'bandpass', 2600 + i * 300, null, 3, x); this.osz('sine', 900, t, 0.08, 0.04, null, 1400, x); break;
      case 'platt': this.osz('sine', 260, t, 0.14, 0.18, null, 90, x); this.rausch(t, 0.08, 0.08, 'lowpass', 1200, null, 0.7, x); this.glas(t + 0.08, this.stufe(7), 0.05, 0.4, 3, x); break;
      case 'biss': this.osz('sawtooth', 200, t, 0.22, 0.09, null, 90, x); break;
      case 'flick': this.osz('sine', hz(T + 5), t, 0.3, 0.05, null, hz(T + 17), x); this.funkeln(t + 0.1, 2, 0.15, 0.01, x); break;
      case 'verhaertet': this.osz('triangle', 150, t, 0.4, 0.14, null, 70, x); this.rausch(t, 0.25, 0.1, 'lowpass', 800, 200, 0.7, x); break;
      case 'zisch': this.rausch(t, 0.12, 0.04, 'highpass', 6000, null, 0.7, x); break;
      case 'magnetwarn': this.osz('sine', 220, t, 1.2, 0.045, null, 260); this.osz('sine', 223, t, 1.2, 0.035); break;
      case 'magnet': this.osz('sawtooth', 110, t, 1.8, 0.03); this.osz('sine', 55, t, 1.8, 0.1); break;
      case 'ansage': [5, 7, 10].forEach((k, i) => this.glas(t + i * 0.12, this.stufe(k), 0.09, 0.8, 3.5)); break;
      case 'ereignis': [3, 5, 7, 8, 10, 12].forEach((k, i) => this.glas(t + i * 0.06, this.stufe(k), 0.08, 0.7, 3.5, (i - 2.5) * 0.15)); this.funkeln(t + 0.3, 4, 0.3, 0.012); break;
      case 'auftrag': [5, 7, 8, 10].forEach((k, i) => this.glas(t + i * 0.07, this.stufe(k), 0.09, 0.8, 3.5)); this.funkeln(t + 0.28, 4, 0.4, 0.014); break;
      case 'verpasst': this.osz('triangle', hz(T + 3), t, 0.3, 0.07, null, hz(T - 2)); break;
      case 'reihe': this.osz('sine', 120, t, 0.25, 0.08, null, 90); this.rausch(t, 0.1, 0.04, 'lowpass', 500, null, 0.7); break;
      /* Karussell, Sog, Sammel-Kugeln */
      case 'sog': this.rausch(t, 1, 0.1, 'bandpass', 2400, 350, 1.6); this.osz('sine', 180, t, 0.9, 0.08, null, 520); break;
      case 'funke': this.rausch(t, 0.08, 0.12, 'highpass', 4500, null, 0.7, x); this.glas(t, T + 31, 0.03, 0.25, 1.41, x); break;
      case 'lava': this.osz('sawtooth', 160, t, 0.35, 0.04, null, 60, x); this.rausch(t, 0.35, 0.16, 'lowpass', 1200, 250, 0.7, x); break;
      case 'fusion': [0, 2, 3, 5, 7, 9].forEach((k, i) => this.glas(t + i * 0.09, this.stufe(k + 2), 0.1, 1.2, 3.5, (i - 2.5) * 0.2)); [-12, -5, 0].forEach(s => this.osz('sine', hz(T + s), t + 0.1, 1.6, 0.04)); this.funkeln(t + 0.4, 8, 0.8, 0.014); break;
    }
  }

  /* ───── Musik ───── */
  stimmung(thema, boss, still) {
    const S = STUECKE[thema] || STUECKE.bernstein, neu = S !== this.S;
    this.thema = thema; this.S = S; this.boss = !!boss; this.ach = 60 / (S.bpm * (boss ? 1.06 : 1)) / 2;
    if (neu) { this.A = S.folge.map(k => akkord(S, k)); if (!still) { this.takt = 0; this.saat = 1 + Math.floor(Math.random() * 1e6); this.teilNr = -1; } }
    if (this.ctx && this.dl) { const t = this.ctx.currentTime; for (const d of [this.dl, this.dr]) d.delayTime.setTargetAtTime(this.ach * 1.5, t, 0.05); this.hallG.gain.setTargetAtTime(0.4 + S.hall * 0.6, t, 0.3); }
  }
  /* Musik an/aus – schweigt, wenn nebenher schon andere Musik läuft (opts.fremdeMusik) */
  musik(soll) {
    if (soll != null) this.soll = soll;
    const fremd = (() => { try { return !!(this.fremd && this.fremd()); } catch (e) { return false; } })();
    const an = !!(this.soll && this.eins.musik && !fremd && !document.hidden && this.ctx && this.ctx.state === 'running');
    if (!this.ctx) return;
    const t = this.ctx.currentTime, k = an ? 0.8 : 0.25;
    this.mus.gain.cancelScheduledValues(t); this.mus.gain.setTargetAtTime(an ? 0.42 : 0, t, k);
    this.mSend.gain.cancelScheduledValues(t); this.mSend.gain.setTargetAtTime(an ? 1 : 0, t, k);
    if (an && !this.uhr) { this.naechste = t + 0.1; this.takt = Math.ceil(this.takt / 8) * 8; this.uhr = setInterval(() => this.plane(), 180); }
    if (!an && this.uhr) { clearInterval(this.uhr); this.uhr = 0; }
  }
  plane(bis) {
    const c = this.ctx; if (!c) return; if (!this.S) this.stimmung('bernstein');
    const ende = bis != null ? bis : c.currentTime + 0.7;
    while (this.naechste < ende) { this.achtel(this.naechste, this.takt); this.takt++; this.naechste += this.ach; }
  }
  zufall(saat) { let s = saat % 2147483646 + 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  /* ein Teil = 8 Takte: A Anfang (leise), dann B Glocken, C mit Melodie, D mit Takt, E Ruhe – und wieder B … */
  neuerTeil(nr) {
    this.teilNr = nr; this.teil = nr === 0 ? 'A' : 'BCDE'[(nr - 1) % 4];
    const r = this.zufall(this.saat + nr * 977);
    this.melodie = (this.teil === 'C' || this.teil === 'D' || this.teil === 'E') ? this.erfinde(r, this.teil === 'E') : null;
    this.glitzerTakt = Math.floor(r() * 8);
  }
  /* Melodie erfinden: ein Motiv aus zwei Takten, das wiederkommt, und ein ruhiger Schluss */
  erfinde(r, sparsam) {
    const wahl = a => a[Math.floor(r() * a.length)], r1 = wahl(RHYTHMEN), r2 = wahl(RHYTHMEN), rh = [r1, r2, r1, wahl(RHYTHMEN), r1, r2, wahl(RHYTHMEN), wahl(SCHLUSS)];
    const m = new Map(), schritte = []; let si = 0, vor = null;
    for (let b = 0; b < 8; b++) {
      if (sparsam && b % 4 >= 2) continue;
      const A = this.A[b]; let p = 0;
      for (const d of rh[b]) {
        const len = Math.abs(d); if (d < 0) { p += len; continue; }
        const stark = p % 4 === 0, L = stark ? A.stark : A.mel; if (!L.length) { p += len; continue; }
        if (vor == null) vor = L[Math.floor(L.length / 2)];
        let i = 0, best = 1e9; L.forEach((n, j) => { const dd = Math.abs(n - vor); if (dd < best) { best = dd; i = j; } });
        let sch;
        if (b >= 4 && b <= 5 && si < schritte.length) sch = schritte[si++];
        else { sch = stark ? wahl([-1, 0, 1, 1, -1]) : wahl([-2, -1, -1, 0, 1, 1, 2]); if (b <= 1) schritte.push(sch); }
        let j = klemm(i + sch, 0, L.length - 1); if (L[j] === vor && r() < 0.6) j = klemm(j + (r() < 0.5 ? -1 : 1), 0, L.length - 1);
        const n = L[j]; m.set(b * 8 + p, { n, len, v: (p === 0 ? 1 : 0.85) * (0.88 + r() * 0.2) }); vor = n; p += len;
      }
    }
    return m;
  }
  achtel(t, nr) {
    const S = this.S, pos = nr % 64, bt = Math.floor(pos / 8), p = pos % 8, tn = Math.floor(nr / 64);
    if (tn !== this.teilNr) this.neuerTeil(tn);
    const A = this.A[bt], teil = this.teil, boss = this.boss, tk = this.ach * 8, hum = () => Math.random() * 0.006, vel = () => 0.88 + Math.random() * 0.24;
    this.akt = A;
    /* Fläche */
    if (p === 0) this.flaeche(t, A.pad, tk, teil !== 'E' && teil !== 'A');
    /* Bass */
    const bm = teil === 'A' || teil === 'E' ? BASS.lang : boss ? BASS.stampf : BASS[S.bass] || BASS.lang;
    for (const [bp, bl, iv] of bm) if (bp === p) { const n = iv === 7 ? A.quint : A.grund + iv; this.bass(t + hum(), n, bl * this.ach, (teil === 'A' || teil === 'E' ? 0.75 : 1) * vel()); }
    /* Glocken/Harfe */
    const mu = ARP[S.muster] || ARP.auf, an = teil === 'A' ? p % 2 === 0 : teil === 'E' ? (p === 0 || p === 3 || p === 6) : true;
    if (an && A.arp.length) {
      const ix = mu[p]; if (ix >= 0) {
        const k = klemm(ix + (teil === 'D' ? 2 : 0) + (bt === 7 && teil !== 'A' ? 1 : 0), 0, A.arp.length - 1), n = A.arp[k];
        const v = (teil === 'A' ? 0.55 : teil === 'C' ? 0.62 : teil === 'E' ? 0.5 : 0.8) * vel(), xp = (k / Math.max(1, A.arp.length - 1) - 0.5) * 1.1;
        this.arpTon(t + hum(), n, v, xp);
      }
    }
    /* ab und zu ein leises Glitzern ganz oben (in ruhigen Teilen) */
    if ((teil === 'A' || teil === 'E' || teil === 'B') && bt === this.glitzerTakt && p === 5 && A.arp.length) this.glocke(t, A.arp[A.arp.length - 1] + 12, 0.3, 0.6, 2.4, this.B && this.B.glocke);
    /* Melodie */
    const me = this.melodie && this.melodie.get(pos);
    if (me) this.stimmeTon(t + hum(), me.n, me.len * this.ach, me.v * (teil === 'E' ? 0.8 : 1));
    /* sanfter Takt (Teil D, im Endgegner-Level fast immer) */
    const sm = boss && teil !== 'E' && teil !== 'A' ? SCHLAG.boss : teil === 'D' ? SCHLAG[S.schlag] : null;
    if (sm) for (const [sp, sa, sv] of sm) if (sp === p) { if (sa === 'p') this.pauke(t, sv * vel(), S.schlag === 'wueste' && p !== 0); else this.rassel(t + hum(), sv * vel(), p % 4 === 2 ? 0.3 : -0.3); }
    if (sm === SCHLAG.koenig && bt === 7 && p >= 4) this.pauke(t + this.ach / 2, 0.25, false);
  }
  /* ───── Instrumente der Musik ───── */
  flaeche(t, noten, dauer, hell) {
    const c = this.ctx; if (!this.B) return; const S = this.S, f = c.createBiquadFilter(), g = c.createGain(), fz = S.filter * (hell ? 1 : 0.72);
    f.type = 'lowpass'; f.Q.value = 0.6; f.frequency.value = fz * 0.85;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.9); g.gain.setValueAtTime(1, t + dauer); g.gain.linearRampToValueAtTime(0, t + dauer + 1.0);
    f.connect(g); g.connect(this.B.flaeche);
    const lv = S.flaeche === 'sawtooth' ? 0.009 : S.flaeche === 'triangle' ? 0.017 : 0.022, seiten = [];
    for (const sx of [-0.45, 0.45]) { const sg = c.createGain(); sg.gain.value = 1; this.verbinde(sg, f, sx); seiten.push(sg); }
    noten.forEach((n, i) => {
      const o = c.createOscillator(); o.type = S.flaeche; o.frequency.value = hz(n); o.detune.value = (i % 2 ? 5 : -5) + (Math.random() - 0.5) * 4;
      const og = c.createGain(); og.gain.value = lv * (i === 0 ? 1.1 : 1); o.connect(og); og.connect(seiten[i % 2]); o.start(t); o.stop(t + dauer + 1.05);
    });
  }
  bass(t, n, dauer, v) {
    const c = this.ctx; if (!this.B) return; const o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain(), f = c.createBiquadFilter(), g = c.createGain(), lv = (this.S.tief ? 0.085 : 0.07) * v;
    o.type = 'sine'; o.frequency.value = hz(n); o2.type = 'triangle'; o2.frequency.value = hz(n + 12); g2.gain.value = 0.32; f.type = 'lowpass'; f.frequency.value = 650;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + 0.02); g.gain.setTargetAtTime(lv * 0.65, t + 0.02, 0.35); g.gain.setTargetAtTime(0, t + Math.max(0.05, dauer - 0.04), 0.07);
    o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(this.B.bass); o.start(t); o2.start(t); o.stop(t + dauer + 0.5); o2.stop(t + dauer + 0.5);
  }
  arpTon(t, n, v, x) {
    const a = this.S.arp;
    if (a === 'harfe') this.harfe(t, n, v, x); else if (a === 'kalimba') this.kalimba(t, n, v, x); else this.glocke(t, n, v, x, 1.6);
  }
  glocke(t, n, v, x, dauer, ziel) { if (!this.B) return; this.glas(t, n, 0.034 * v, dauer || 1.6, 4, x, ziel || this.B.glocke, 1.1); }
  harfe(t, n, v, x) {
    const c = this.ctx; if (!this.B) return; const o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain(), g = c.createGain(), lv = 0.05 * v;
    o.type = 'triangle'; o.frequency.value = hz(n); o2.type = 'sine'; o2.frequency.value = hz(n + 12);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + 0.003); g.gain.setTargetAtTime(0, t + 0.003, 0.4);
    g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(lv * 0.45, t + 0.002); g2.gain.setTargetAtTime(0, t + 0.002, 0.07);
    o.connect(g); o2.connect(g2); this.verbinde(g, this.B.harfe, x); this.verbinde(g2, this.B.harfe, x); o.start(t); o2.start(t); o.stop(t + 2.2); o2.stop(t + 0.5);
  }
  kalimba(t, n, v, x) {
    const c = this.ctx; if (!this.B) return; const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), g2 = c.createGain(), lv = 0.055 * v;
    o.frequency.value = hz(n); o2.frequency.value = hz(n) * 5.4;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + 0.003); g.gain.setTargetAtTime(0, t + 0.003, 0.3);
    g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(lv * 0.22, t + 0.002); g2.gain.setTargetAtTime(0, t + 0.002, 0.025);
    o.connect(g); o2.connect(g2); this.verbinde(g, this.B.kalimba, x); this.verbinde(g2, this.B.kalimba, x); o.start(t); o2.start(t); o.stop(t + 1.8); o2.stop(t + 0.3);
  }
  stimmeTon(t, n, dauer, v) {
    const S = this.S; if (!this.B) return;
    if (S.stimme === 'glocke') { this.glas(t, n, 0.05 * v, Math.max(1.6, dauer * 1.5), 4, -0.1, this.B.stimme, 0.9); return; }
    const c = this.ctx, horn = S.stimme === 'horn', f0 = hz(n), o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain(), f = c.createBiquadFilter(), g = c.createGain();
    const lfo = c.createOscillator(), lg = c.createGain(), lv = (horn ? 0.032 : 0.04) * v, aus = t + Math.max(0.12, dauer - 0.06);
    o.type = horn ? 'sawtooth' : 'triangle'; o.frequency.value = f0; o2.type = horn ? 'sawtooth' : 'sine'; o2.frequency.value = horn ? f0 : f0 * 2; o2.detune.value = horn ? 7 : 0; g2.gain.value = horn ? 0.6 : 0.14;
    lfo.frequency.value = 5 + Math.random() * 0.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f0 * (horn ? 0.0025 : 0.0042), t + Math.min(0.45, dauer * 0.6)); lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    f.type = 'lowpass'; f.frequency.value = horn ? 1050 : 2600;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + (horn ? 0.1 : 0.07)); g.gain.setTargetAtTime(lv * 0.82, t + 0.1, 0.4); g.gain.setTargetAtTime(0, aus, horn ? 0.14 : 0.11);
    o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); this.verbinde(g, this.B.stimme, -0.12);
    const st = aus + 0.8; o.start(t); o2.start(t); lfo.start(t); o.stop(st); o2.stop(st); lfo.stop(st);
  }
  pauke(t, v, hoch) {
    const c = this.ctx; if (!this.B) return; const o = c.createOscillator(), g = c.createGain(), lv = 0.075 * v;
    o.frequency.setValueAtTime(hoch ? 200 : 125, t); o.frequency.exponentialRampToValueAtTime(hoch ? 105 : 50, t + 0.2);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + 0.004); g.gain.setTargetAtTime(0, t + 0.004, hoch ? 0.07 : 0.11);
    o.connect(g); g.connect(this.B.schlag); o.start(t); o.stop(t + 0.7);
  }
  rassel(t, v, x) { if (!this.B) return; this.rausch(t, 0.05, 0.024 * v, 'highpass', 7000, null, 0.7, x, this.B.schlag); }
  aus() { if (this.uhr) clearInterval(this.uhr); this.uhr = 0; try { if (this.ctx) this.ctx.close(); } catch (e) { /* egal */ } this.ctx = null; }
};
KX.Ton.STUECKE = STUECKE;   // für den Selbsttest
})();
/* 💎 Kristallbruch – Teil 4: das Spiel (Bedienung, Anzeige, Karte, Werkstatt, Einstellungen, Speichern).
   Aufruf: Kristall.start(huelle, { speicher, heim, onNext, fremdeMusik }) */
(() => {
'use strict';
const KX = window.Kristall, M = KX.MASS, zahl = KX.zahl, klemm = KX.klemm;
const SCHRIFT = 'ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif', TITEL = '"SpielSchrift",' + SCHRIFT;
const EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* Reihenfolge auf der Karte für eine Welt: 9 Level, 3 Schatzkammern, Endgegner */
const WEG = w => { const b = (w - 1) * 10, s = n => KX.schatzNach(n); return [b + 1, b + 2, b + 3, s(b + 3), b + 4, b + 5, b + 6, s(b + 6), b + 7, b + 8, b + 9, s(b + 9), b + 10]; };
/* Farben der Seiten (Karte usw.) passend zur Welt */
const SEITE = { bernstein: ['#7a3a18', '#4a1f0c', '#240d04'], eis: ['#1f5276', '#0e2c48', '#051426'], smaragd: ['#2c5c3a', '#173c25', '#081a10'], vulkan: ['#6a200e', '#341008', '#140402'], perle: ['#1c6270', '#0c3c4a', '#04202a'], sterne: ['#2e2870', '#151240', '#06061e'],
  wueste: ['#8a4a1c', '#56280e', '#2a1004'], kirsche: ['#6a2440', '#3e1028', '#1c0612'], wolken: ['#2f6aa8', '#1a4478', '#0a2244'], krone: ['#3a1e48', '#1e0e28', '#0a040e'] };
const IST_PC = !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
const BESIEG = (n, erst) => (erst ? 'Primero derrota ' : 'Derrota ') + n.replace(/^(Der|Die|Das|The|El|La) /, (m, a) => ({ Der: 'den ', Die: 'die ', Das: 'das ', The: 'the ', El: 'al ', La: 'a la ' })[a]);   // „Besieg den Frost-Kristall“ (auch englisch/spanisch richtig)

/* Symbole (weiß, rund) für die runden Glasknöpfe */
const SYM = {
  haus: '<svg viewBox="0 0 24 24"><path d="M3.5 11.2 12 4l8.5 7.2" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 10v9.2c0 .5.4.8.8.8h3.7v-5.2h3v5.2h3.7c.4 0 .8-.3.8-.8V10" fill="#fff"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><rect x="6" y="4.5" width="4.2" height="15" rx="1.6" fill="#fff"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.6" fill="#fff"/></svg>',
};
/* Maskottchen: geschliffener Bernstein, darauf die goldene Kugel */
const EDELSTEIN = '<svg viewBox="0 0 120 112" aria-hidden="true"><defs><linearGradient id="kxg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe7a0"/><stop offset=".45" stop-color="#ffab2e"/><stop offset="1" stop-color="#c25a06"/></linearGradient><linearGradient id="kxg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d6"/><stop offset="1" stop-color="#ffc861"/></linearGradient><radialGradient id="kxg3" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#ffe9b0"/><stop offset="1" stop-color="#d79a2a"/></radialGradient></defs>' +
  '<ellipse cx="60" cy="104" rx="40" ry="6" fill="rgba(40,10,0,.35)"/><path d="M60 100 14 46l16-22h60l16 22z" fill="url(#kxg1)"/><path d="M30 24h60l16 22H14z" fill="url(#kxg2)" opacity=".9"/>' +
  '<path d="M14 46h92M30 24l12 22 18-22 18 22 12-22M42 46l18 54 18-54" fill="none" stroke="rgba(120,50,0,.45)" stroke-width="2" stroke-linejoin="round"/><path d="M36 30l8 10" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>' +
  '<circle cx="88" cy="16" r="12" fill="url(#kxg3)"/><circle cx="84" cy="12" r="3.5" fill="#fff"/></svg>';

const NEU = {
  start: ['✨', 'Cómo jugar', 'Desliza el dedo a izquierda y derecha: la pala dorada te sigue. Suelta o toca y saldrá la bola. ¡Rompe todas las gemas!'],
  pech: ['⚠️', '¿Bueno o maldición?', '¡Las piezas doradas son buenas: atrápalas con la pala! Las piezas rojo oscuro son maldiciones: mejor esquívalas. Una pieza dorada anula la maldición al instante.'],
  hart: ['🏛️', 'Mármol', 'Las piedras de mármol claras necesitan dos golpes. Tras el primero se agrietan.'],
  gold: ['🥇', 'El oro no se rompe', 'Las piedras de oro no se rompen: la bola simplemente rebota. No las necesitas para pasar el nivel.'],
  schatz: ['🎁', 'Cámara del tesoro', 'Durante 40 segundos la bola lo atraviesa todo. ¡Consigue todos los fragmentos que puedas: aquí no puedes perder nada!'],
  boss: ['👑', 'Jefe: el Corazón', 'Golpea el gran corazón hasta que su barra de arriba quede vacía. Al principio lo protege un anillo de piedras; después lanza gotas pegajosas: ¡esquívalas!'],
  ecken: ['📐', 'Nuevo: esquinas de rebote', 'Hay esquinas doradas que sobresalen de la pared. La bola rebota en ellas en diagonal: ¡úsalas, junto con las paredes, para tiros trucados detrás del muro!'],
  lagen: ['🧱', 'Piedras en capas', 'Algunas gemas están apiladas. Cada golpe quita la capa inferior y el resto cae. Consejo: con dos dedos puedes mirar alrededor' + (IST_PC ? ' (en PC, con el botón derecho del ratón).' : '.')],
  gross: ['🔷', 'Cristales gigantes', 'Los cristales grandes ocupan dos o cuatro casillas. Tienen capas y necesitan varios golpes.'],
  pendel: ['↔️', 'Filas errantes', 'Algunas filas se desplazan lentamente de un lado a otro. ¡Espera el momento justo!'],
  boss2: ['💎', 'Jefe: el Cristal', 'Golpea el gran cristal hasta vaciar su barra. Primero lo protegen muros errantes, luego su coraza se regenera y al final lanza fragmentos que hacen resbaladiza la pala.'],
  spreng: ['💥', 'Cristales explosivos', 'Los cristales explosivos incandescentes estallan y se llevan por delante a todos sus vecinos. Si hay varios juntos, ¡se produce una reacción en cadena!'],
  sinken: ['⬇️', 'El muro se acerca', 'Cada pocos segundos todo el muro avanza un poco hacia ti. ¡Sé más rápido! Eso sí, nunca llega del todo.'],
  tore: ['🌀', 'Puertas', 'Si la bola entra en un anillo luminoso, sale por el otro en la misma dirección.'],
  kugel: ['🌠', 'Estrellas fugaces', 'Algunas piedras llevan una bola luminosa. Si rompes la piedra, ¡sale volando como bola extra!'],
  schalter: ['🔒', 'Barras de oro e interruptores', 'Delante del muro hay una barra de oro. Golpea los dos interruptores, el de la izquierda y el de la derecha del todo, y la barra se apartará.'],
  kette: ['🌸', 'Cristales enlazados', 'Un arco luminoso une dos piedras. Si golpeas una, la otra también estalla.'],
  panzer: ['🛡️', 'Piedras escudo', 'Estas piedras llevan un escudo dorado delante. De frente necesitan tres golpes; por detrás o de lado, solo uno.'],
  /* Neu (Rev 158) */
  spezial: ['⚡', 'Tu golpe especial', 'Cada golpe carga el botón redondo de abajo. Cuando esté lleno y brille, tócalo: ¡se produce una onda expansiva! Más adelante, en el Taller, podrás elegir otros golpes especiales.' + (IST_PC ? ' En PC: tecla E.' : '')],
  auftrag: ['🧩', 'Tareas', 'Cada nivel tiene tres tareas pequeñas (arriba a la derecha). Cada tarea cumplida te regala una pieza del mapa 🧩. 12 piezas de un mundo forman una reliquia con un poder especial.'],
  truhe: ['🧰', 'Cofre del tesoro', 'El cofre de madera necesita tres golpes. Entonces llueven joyas: ¡atrapa todas las que puedas con la pala!'],
  kaefer: ['🐞', 'Escarabajos', 'De algunas piedras sale un escarabajo al romperlas. Se arrastra hacia ti: atrápalo con la pala o golpéalo con la bola. Si te alcanza, la pala se vuelve lenta un momento.'],
  flicker: ['🪲', 'El Remendón', 'Este escarabajo verde revolotea delante del muro y reconstruye las piedras rotas. ¡Golpéalo rápido con la bola!'],
  zuender: ['🧨', 'Piedras de brasa con mecha', 'En esta piedra arde una mecha. Si la golpeas a tiempo, explota y se lleva a sus vecinas. ¿Demasiado tarde? Entonces ella y sus vecinas se convierten en duro mármol.'],
  magnet: ['🧲', 'Placas magnéticas', 'En el suelo hay placas magnéticas. Cuando el anillo parpadea en naranja, el imán está a punto de activarse y atrae la bola un momento. ¡Aprovéchalo o esquívalo!'],
  tag: ['📅', 'Cristal del día', 'Cada día hay un nivel nuevo con una peculiaridad, igual para todos. Si lo superas, recibes un bono diario. ¿Varios días seguidos? ¡Tu racha crece!'],
  karussell: ['🎠', 'Nuevo: el carrusel', 'En medio del muro gira lentamente un anillo de gemas alrededor de un eje dorado. Espera el momento justo, o cuélate por un hueco: ¡la bola limpiará desde dentro!'],
  endlos: ['♾️', 'Torre sin fin', 'Por detrás llegan filas nuevas sin parar y el muro se acerca. Si llega a la línea roja o se acaban las bolas, se acabó. ¿Cuántas filas aguantas?'],
};
/* Schatzbuch: Sammel-Ziele für lange Zeit – jede Stufe schenkt Splitter, danach geht es immer weiter */
const BUCH = [
  { id: 'steine', sym: '💠', name: 'Rompepiedras', text: 'Rompe gemas', stufen: [300, 1500, 6000, 25000, 100000] },
  { id: 'kaefer', sym: '🐞', name: 'Cazador de escarabajos', text: 'Atrapa escarabajos', stufen: [5, 25, 100, 400, 1500] },
  { id: 'juwelen', sym: '💎', name: 'Coleccionista de joyas', text: 'Atrapa joyas', stufen: [20, 100, 400, 1500, 6000] },
  { id: 'truhen', sym: '🧰', name: 'Cazatesoros', text: 'Abre cofres', stufen: [3, 15, 60, 250, 1000] },
  { id: 'kombo', sym: '🔥', name: 'Rey del combo', text: 'mejor combo', max: 1, stufen: [10, 20, 35, 50, 80] },
  { id: 'spezial', sym: '⚡', name: 'Especialista', text: 'Golpes especiales', stufen: [5, 25, 100, 400, 1500] },
  { id: 'zuender', sym: '🧨', name: 'Pirotécnico', text: 'Piedras de brasa encendidas a tiempo', stufen: [3, 15, 60, 250, 1000] },
  { id: 'auftr', sym: '🧩', name: 'Experto en tareas', text: 'Tareas cumplidas', stufen: [10, 50, 200, 800, 3000] },
  { id: 'turm', sym: '♾️', name: 'Constructor de torres', text: 'Filas en la Torre sin fin (récord)', max: 1, stufen: [10, 25, 50, 80, 120] },
  { id: 'tage', sym: '📅', name: 'Presente cada día', text: 'Cristales del día', stufen: [3, 7, 14, 30, 100] },
];
const BUCH_LOHN = [40, 120, 400, 1200, 4000];
const buchGrenze = (e, i) => i < e.stufen.length ? e.stufen[i] : Math.round(e.stufen[e.stufen.length - 1] * Math.pow(e.max ? 1.4 : 3, i - e.stufen.length + 1));
const AWORT = { kombo: 'Combo', kapseln: 'Bonus', kaefer: 'Escarabajos', juwelen: 'Joyas', zuender: 'Brasa', spezial: 'Especial', multi: 'Bolas', pech: 'Sin maldición', heil: 'Ninguna bola perdida' };
const TAG_AB = 11, ENDLOS_AB = 11;
/* Sammel-Kugeln als kleines Bild (verschmolzene zweifarbig) */
const kugCss = id => { const t = KX.kugelTeile(id), K = KX.KUGELN, A = K[t[0]] || K.kristall, B = t[1] ? K[t[1]] : null;
  return 'background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.95) 0 7%,rgba(255,255,255,0) 27%),' + (B ? 'linear-gradient(135deg,' + A.a + ',' + A.b + ' 47%,' + B.b + ' 53%,' + B.a + ')' : 'radial-gradient(circle at 40% 35%,' + A.a + ' 0 30%,' + A.b + ' 100%)'); };
const KUG = id => '<span class="kx-kug" style="' + kugCss(id) + '"></span>';
/* Baukasten */
const BK_MAX = 40;
const BK_ARTEN = [['n', '💎', 'Gema'], ['l2', '🧱', '2 capas'], ['l3', '🏯', '3 capas'], ['h', '🏛️', 'Mármol'], ['g', '🥇', 'Oro'], ['s', '💥', 'Explosivo'], ['t', '🧰', 'Cofre'], ['st', '🌠', 'Bola extra'], ['ei', '🐞', 'Escarabajos'], ['weg', '🧽', 'Borrador']];
const BK_FARBIG = ['n', 'l2', 'l3', 'st', 'ei'];
const BK_VORLAGEN = { herz: 'Corazón', krone: 'Corona', stern: 'Estrella', falter: 'Mariposa', flocke: 'Copo de nieve', fisch: 'Pez', blume: 'Flor', mond: 'Luna', pilz: 'Hongo', schiff: 'Velero', burg: 'Castillo', kelch: 'Cáliz', laterne: 'Linterna', diamant: 'Diamante', wolke: 'Nube', palme: 'Palmera' };
const BK_BUCHST = { a: 0, b: 1, c: 2, d: 3, e: 5, f: 4 };
const bkFarben = w => { const th = KX.welt(w).thema, S = SEITE[th] || SEITE.bernstein, T0 = KX.THEMEN && KX.THEMEN[th]; return { farben: T0 ? T0.farben : KX.FARBEN, grund: S[2], grundCss: 'radial-gradient(ellipse at 50% 0%,' + S[0] + ',' + S[2] + ')' }; };
const bkFarbe = (Q, F) => Q.typ === 'h' ? '#ece6dc' : Q.typ === 'g' ? '#f0bc40' : Q.typ === 's' ? '#ff7a2a' : Q.typ === 't' ? '#b0702e' : F.farben[Q.f % F.farben.length];
const bkStil = (Q, F) => {
  if (!Q) return '';
  if (Q.typ === 's') return 'background:radial-gradient(circle,#fff0b0 0 14%,#ff8a2a 32%,#4a1006 80%)';
  if (Q.typ === 't') return 'background:linear-gradient(180deg,transparent 40%,#f0c040 40% 60%,transparent 60%),linear-gradient(180deg,#d08a40,#7a4210)';
  return 'background:linear-gradient(180deg,rgba(255,255,255,.55),rgba(255,255,255,0) 45%,rgba(0,0,0,.25)),' + bkFarbe(Q, F) + (Q.typ === 'l2' || Q.typ === 'l3' ? ';box-shadow:inset 0 -3px 0 rgba(0,0,0,.3),inset 0 -6px 0 rgba(255,255,255,.25)' : '');
};

const CSS = `
.kx{position:absolute;inset:0;overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:none;font-family:${SCHRIFT};color:#3a1a06;background:#2a1208;-webkit-tap-highlight-color:transparent}
.kx-3dh,.kx-3d{position:absolute;inset:0;width:100%;height:100%;display:block}
.kx-3dh::after{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 75% 70% at 50% 52%,rgba(0,0,0,0) 55%,rgba(20,6,0,.5) 100%)}
.kx button{font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.kx textarea,.kx input{user-select:text;-webkit-user-select:text;font-family:inherit;touch-action:manipulation}
/* Startbild quer am Handy: 7 Kacheln in drei Spalten, damit alles ohne Rollen passt */
@media (max-height:560px){
.sb-kristall.sb-quer .sb-kacheln{grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.sb-kristall.sb-quer .sb-kachel{flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:2px;padding:5px 4px 6px;min-height:56px}
.sb-kristall.sb-quer .sb-kachel:last-child:nth-child(odd){flex-direction:row;min-height:44px;gap:9px}
.sb-kristall.sb-quer .sb-ks{width:28px;height:28px;border-radius:9px;font-size:17px}
.sb-kristall.sb-quer .sb-kt{align-items:center;flex:none;max-width:100%}
.sb-kristall.sb-quer .sb-kt b{font-size:15px}
.sb-kristall.sb-quer .sb-kt small{font-size:10.5px;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sb-kristall.sb-quer .sb-kachel.sb-punkt .sb-kt{padding-right:0}
.sb-kristall.sb-quer .sb-kachel.sb-punkt::after{top:5px;right:5px;width:10px;height:10px}
}
.kx-glas{background:linear-gradient(180deg,rgba(70,30,12,.82),rgba(34,12,4,.82));border:1px solid rgba(255,214,140,.38);box-shadow:0 6px 16px rgba(0,0,0,.32),inset 0 1px 0 rgba(255,240,200,.25);color:#fff4dc}
.kx-oben{position:absolute;left:0;right:0;top:0;display:flex;align-items:flex-start;justify-content:space-between;gap:8px;padding:calc(8px + env(safe-area-inset-top)) calc(10px + env(safe-area-inset-right)) 0 calc(10px + env(safe-area-inset-left));pointer-events:none;z-index:5}
.kx-ol,.kx-or{display:flex;align-items:center;gap:8px;pointer-events:auto;min-width:0}
.kx-ol{flex:1}
.kx-k{flex:none;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;padding:0}
.kx-k svg{width:24px;height:24px}
.kx-titel{flex:1;min-width:0;max-width:260px;border-radius:16px;padding:6px 12px 8px}
.kx-tz{display:flex;align-items:baseline;gap:8px;white-space:nowrap;overflow:hidden}
.kx-tz b{font-family:${TITEL};font-size:19px;letter-spacing:.3px;color:#ffe2a0;font-weight:400}
.kx-tz span{font-size:14px;font-weight:800;color:#fff4dc;opacity:.9;overflow:hidden;text-overflow:ellipsis}
.kx-balken{position:relative;height:17px;border-radius:9px;background:rgba(0,0,0,.45);margin-top:5px;overflow:hidden;box-shadow:inset 0 1px 2px rgba(0,0,0,.5)}
.kx-balken span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:900;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.85);white-space:nowrap;z-index:1}
.kx-balken i{position:absolute;left:0;top:0;bottom:0;border-radius:9px;background:linear-gradient(180deg,#ffe8a0,#f3a521 60%,#c46a0a);transition:width .25s}
.kx-titel.boss .kx-balken i{background:linear-gradient(180deg,#ff9a8a,#e3283c 60%,#9a0f1e)}
.kx-titel.schatz .kx-balken i{background:linear-gradient(180deg,#bff6ff,#3cc8e8 60%,#1683a8)}
.kx-werte{border-radius:16px;padding:6px 12px 7px;text-align:right;min-width:78px}
.kx-kugeln{display:flex;gap:3px;justify-content:flex-end;height:15px;align-items:center}
.kx-kugeln i{width:13px;height:13px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#ffe3a0 45%,#c98a1e);box-shadow:0 1px 2px rgba(0,0,0,.5)}
.kx-kugeln i.weg{background:rgba(255,255,255,.15);box-shadow:none}
.kx-spl{font-size:16px;font-weight:900;color:#ffe2a0;margin-top:3px;white-space:nowrap}
.kx-spl em{font-style:normal;color:#7fe0ff}
.kx-quer .kx-oben{padding-top:calc(10px + env(safe-area-inset-top))}
.kx-quer .kx-ol{flex:none;flex-direction:column;align-items:flex-start;width:var(--kxsp,220px)}
.kx-quer .kx-or{flex-direction:column-reverse;align-items:flex-end;width:var(--kxsp,220px)}
.kx-quer .kx-titel{width:100%;max-width:none;flex:none}
.kx-quer .kx-hin{left:auto;right:calc(10px + env(safe-area-inset-right));transform:none;width:var(--kxsp,220px);box-sizing:border-box;white-space:normal;text-align:center;bottom:calc(14px + env(safe-area-inset-bottom))}
.kx-eff{position:absolute;left:calc(10px + env(safe-area-inset-left));top:var(--kxeo,70px);display:flex;flex-direction:column;gap:6px;z-index:4;pointer-events:none}
.kx-chip{position:relative;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--kc) calc(var(--p)*1%),rgba(0,0,0,.35) 0);box-shadow:0 3px 8px rgba(0,0,0,.35)}
.kx-chip img{width:32px;height:32px;border-radius:50%}
.kx-hin{position:absolute;left:50%;bottom:calc(var(--kxhu,18px) + env(safe-area-inset-bottom));transform:translateX(-50%);padding:10px 18px;border-radius:22px;font-size:18px;font-weight:900;white-space:nowrap;z-index:4;pointer-events:none;transition:opacity .25s}
.kx-hin small{display:block;font-size:13.5px;font-weight:700;opacity:.85;text-align:center;margin-top:2px}
.kx-hin[hidden]{display:block;opacity:0}
.kx.kx-ruhe .kx-oben,.kx.kx-ruhe .kx-hin,.kx.kx-ruhe .kx-eff,.kx.kx-ruhe .kx-schilder,.kx.kx-ruhe .kx-auftr,.kx.kx-ruhe .kx-kombo,.kx.kx-ruhe .kx-spez,.kx.kx-ruhe .kx-sauftr{visibility:hidden}
.kx-schilder{position:absolute;left:calc(10px + env(safe-area-inset-left) + var(--kxel,0px));right:calc(10px + env(safe-area-inset-right) + var(--kxar,0px));top:var(--kxeo,70px);display:flex;flex-direction:column;align-items:center;gap:5px;pointer-events:none;z-index:6}
.kx-quer .kx-schilder{left:auto;right:calc(10px + env(safe-area-inset-right));width:var(--kxsp,220px);top:calc(var(--kxeo,70px) + var(--kxah,0px));align-items:flex-end}
.kx-schild{font-family:${TITEL};font-size:17px;line-height:1.15;color:#ffe08a;padding:5px 13px 6px;border-radius:14px;background:linear-gradient(180deg,rgba(62,28,8,.9),rgba(30,12,4,.9));border:1px solid rgba(255,214,140,.42);box-shadow:0 4px 12px rgba(0,0,0,.35);text-align:center;max-width:100%;box-sizing:border-box;animation:kxSchild 2.2s ease-out forwards}
.kx-schild.pech{color:#ffb4a8;border-color:rgba(255,130,120,.55)}
.kx-quer .kx-schild{font-size:15px}
@keyframes kxSchild{0%{opacity:0;transform:translateY(-6px) scale(.9)}10%{opacity:1;transform:none}82%{opacity:1}100%{opacity:0}}
.kx-banner{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);text-align:center;pointer-events:none;z-index:6;animation:kxBanner 1.9s ease-out forwards;white-space:nowrap}
.kx-banner b{display:block;font-family:${TITEL};font-size:46px;color:#ffe08a;-webkit-text-stroke:2px #5a2a00;text-shadow:0 4px 0 #5a2a00,0 8px 18px rgba(0,0,0,.5);font-weight:400}
.kx-banner span{display:inline-block;margin-top:6px;font-size:19px;font-weight:900;color:#fff4dc;padding:6px 16px;border-radius:16px;background:rgba(40,14,4,.72)}
@keyframes kxBanner{0%{opacity:0;transform:translate(-50%,-40%) scale(.8)}15%{opacity:1;transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-56%)}}
/* Fenster */
.kx-schleier{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;padding:calc(14px + env(safe-area-inset-top)) 14px calc(14px + env(safe-area-inset-bottom));background:radial-gradient(ellipse at center,rgba(40,14,4,.55),rgba(10,3,0,.78));animation:kxAuf .22s ease-out}
@keyframes kxAuf{from{opacity:0}to{opacity:1}}
.kx-dlg{position:relative;width:min(390px,100%);max-height:100%;overflow-y:auto;border-radius:28px;padding:22px 20px 20px;text-align:center;color:#3a1a06;background:linear-gradient(180deg,#fff9ec,#fbe7c2);border:3px solid #e8b04a;box-shadow:0 18px 44px rgba(0,0,0,.5),inset 0 2px 0 #fff;animation:kxPlopp .32s cubic-bezier(.2,1.4,.4,1)}
@keyframes kxPlopp{from{transform:scale(.82);opacity:0}to{transform:scale(1);opacity:1}}
.kx-dlg h2{margin:0 0 4px;font-family:${TITEL};font-weight:400;font-size:36px;color:#c25a06;-webkit-text-stroke:1px #7a3200;letter-spacing:.4px}
.kx-dlg .kx-unter{font-size:16px;font-weight:800;color:#7a4a20;margin:0 0 10px}
.kx-dlg p{font-size:17px;line-height:1.45;font-weight:700;margin:8px 4px}
.kx-dlg .kx-gr{font-size:52px;line-height:1.1;margin:2px 0 6px;font-family:${EMO}}
.kx-sterne{display:flex;justify-content:center;gap:10px;margin:8px 0 6px}
.kx-sterne i{width:62px;height:62px;display:block;opacity:.25;filter:grayscale(1);transform:scale(.8);transition:all .35s cubic-bezier(.2,1.6,.4,1)}
.kx-sterne i:nth-child(2){margin-top:-12px}
.kx-sterne i.an{opacity:1;filter:none;transform:scale(1)}
.kx-sterne svg{width:100%;height:100%}
.kx-zahlen{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin:10px 0 4px}
.kx-zahlen div{border-radius:16px;padding:8px 4px;background:rgba(194,90,6,.1);border:1px solid rgba(194,90,6,.22)}
.kx-zahlen b{display:block;font-size:21px;font-weight:900;color:#5a2a00}
.kx-zahlen small{display:block;font-size:13px;font-weight:800;color:#8a5a2a}
.kx-tipp{font-size:15.5px !important;color:#7a4a20;background:rgba(255,200,90,.22);border-radius:14px;padding:8px 10px;margin:10px 0 0 !important}
.kx-knoepfe{display:flex;flex-direction:column;gap:14px;margin-top:16px}
.kx-gb{position:relative;display:flex;align-items:center;justify-content:center;gap:10px;min-height:58px;padding:10px 18px;border-radius:20px;border:0;font-size:20px;font-weight:900;color:#3a1800;background:linear-gradient(180deg,#fff0b8,#ffc23d 55%,#e8901a);box-shadow:0 5px 0 #a85a08,0 9px 16px rgba(120,50,0,.3),inset 0 2px 0 rgba(255,255,255,.7)}
.kx-gb:active{transform:translateY(3px);box-shadow:0 2px 0 #a85a08,0 4px 8px rgba(120,50,0,.3),inset 0 2px 0 rgba(255,255,255,.7)}
.kx-gb.zwei{min-height:52px;font-size:18px;color:#5a2a00;background:linear-gradient(180deg,#fffdf6,#f6e4c2);box-shadow:0 4px 0 #c9a46a,0 8px 14px rgba(120,50,0,.18),inset 0 2px 0 #fff}
.kx-gb.zwei:active{box-shadow:0 1px 0 #c9a46a}
.kx-gb .e{font-family:${EMO};font-size:22px}
.kx-gb[disabled]{opacity:.5;filter:grayscale(.6)}
.kx-reihe{display:flex;gap:12px}.kx-reihe .kx-gb{flex:1}
/* Seiten: Karte, Werkstatt, Einstellungen, Hilfe */
.kx-seite{position:absolute;inset:0;z-index:15;display:flex;flex-direction:column;color:#fff4dc;background:radial-gradient(ellipse at 50% 0%,#7a3a18 0%,#4a1f0c 45%,#240d04 100%);animation:kxAuf .2s ease-out}
.kx-seite::before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.18;background-image:repeating-linear-gradient(0deg,transparent 0 63px,rgba(255,210,140,.35) 63px 64px),repeating-linear-gradient(90deg,transparent 0 63px,rgba(255,210,140,.35) 63px 64px)}
.kx-skopf{position:relative;display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) calc(12px + env(safe-area-inset-right)) 10px calc(12px + env(safe-area-inset-left));z-index:2;background:linear-gradient(180deg,rgba(30,10,2,.7),rgba(30,10,2,0))}
.kx-skopf h2{flex:1;margin:0;font-family:${TITEL};font-weight:400;font-size:28px;color:#ffe08a;-webkit-text-stroke:1px #5a2a00;text-shadow:0 3px 0 #5a2a00;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kx-zu{flex:none;min-height:48px;padding:8px 16px;border-radius:16px;border:0;font-size:17px;font-weight:900;color:#3a1800;background:linear-gradient(180deg,#fff0b8,#ffc23d 55%,#e8901a);box-shadow:0 4px 0 #a85a08,inset 0 2px 0 rgba(255,255,255,.7)}
.kx-sinnen{position:relative;flex:1;overflow-y:auto;overscroll-behavior:contain;padding:4px calc(14px + env(safe-area-inset-right)) calc(24px + env(safe-area-inset-bottom)) calc(14px + env(safe-area-inset-left));-webkit-overflow-scrolling:touch;touch-action:pan-y}
.kx-schmal{max-width:560px;margin:0 auto}
/* Karte */
.kx-weg{position:relative;max-width:460px;margin:0 auto}
.kx-weg svg.kx-pfad{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
.kx-punkt{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:3px;border:0;background:none;padding:0;color:#fff4dc}
.kx-punkt .r{width:68px;height:68px;border-radius:50%;display:grid;place-items:center;font-family:${TITEL};font-size:28px;color:#4a2000;background:radial-gradient(circle at 35% 28%,#fff6d0,#ffc84a 45%,#c9780e);box-shadow:0 5px 0 #7a3c04,0 9px 16px rgba(0,0,0,.45),inset 0 2px 0 rgba(255,255,255,.8);border:3px solid #fff0c0}
.kx-punkt.jetzt .r{box-shadow:0 5px 0 #7a3c04,0 0 0 6px rgba(255,220,120,.35),0 0 26px 8px rgba(255,190,60,.55),inset 0 2px 0 rgba(255,255,255,.8)}
.kx-punkt.zu .r{color:#d8c8b0;background:radial-gradient(circle at 35% 28%,#9a8a7a,#6a5a4c 60%,#4a3c30);border-color:#8a7a6a;box-shadow:0 4px 0 #2a1e14,0 8px 14px rgba(0,0,0,.4);font-size:24px;font-family:${EMO}}
.kx-punkt.schatz .r{width:54px;height:54px;font-size:28px;font-family:${EMO};background:radial-gradient(circle at 35% 28%,#e6fbff,#5fd2ec 50%,#1a7c9c);border-color:#d6f6ff;box-shadow:0 4px 0 #0e4a60,0 8px 14px rgba(0,0,0,.4),inset 0 2px 0 rgba(255,255,255,.8)}
.kx-punkt.schatz.zu .r{background:radial-gradient(circle at 35% 28%,#9a8a7a,#6a5a4c 60%,#4a3c30);border-color:#8a7a6a;box-shadow:0 4px 0 #2a1e14}
.kx-punkt.boss .r{width:88px;height:88px;font-size:40px;font-family:${EMO};background:radial-gradient(circle at 35% 28%,#ffd6c0,#ff7a3a 45%,#a8240c);border-color:#ffe0c8;box-shadow:0 6px 0 #5a1004,0 10px 20px rgba(0,0,0,.5),inset 0 2px 0 rgba(255,255,255,.7)}
.kx-punkt .st{display:flex;gap:1px;height:18px}
.kx-punkt .st svg{width:18px;height:18px}
.kx-punkt .nm{font-size:13px;font-weight:900;background:rgba(30,10,2,.7);padding:2px 9px;border-radius:10px;white-space:nowrap;max-width:150px;overflow:hidden;text-overflow:ellipsis}
.kx-weltkarte{margin:18px auto 8px;max-width:460px;text-align:center;border-radius:22px;padding:14px 16px;color:#e8f8ff;background:linear-gradient(180deg,rgba(80,160,210,.45),rgba(20,60,100,.55));border:1px solid rgba(190,240,255,.4)}
.kx-weltkarte b{display:block;font-family:${TITEL};font-weight:400;font-size:24px}
.kx-weltkarte span{font-size:15px;font-weight:800;opacity:.9}
.kx-welttitel{text-align:center;margin:6px 0 4px;font-size:15px;font-weight:900;letter-spacing:.5px;color:#ffd890;opacity:.9}
.kx-weltwahl{display:flex;align-items:center;gap:10px;max-width:460px;margin:6px auto 4px}
.kx-weltwahl button{flex:none;width:52px;height:52px;border-radius:50%;border:0;font-size:22px;font-weight:900;color:#3a1800;background:linear-gradient(180deg,#fff0b8,#ffc23d 55%,#e8901a);box-shadow:0 4px 0 #a85a08,inset 0 2px 0 rgba(255,255,255,.7)}
.kx-weltwahl button[disabled]{opacity:.3;filter:grayscale(1)}
.kx-weltwahl div{flex:1;min-width:0;text-align:center;border-radius:20px;padding:8px 10px}
.kx-weltwahl b{display:block;font-family:${TITEL};font-weight:400;font-size:22px;color:#ffe08a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kx-weltwahl span{display:block;font-size:13.5px;font-weight:800;opacity:.9;white-space:nowrap}
/* Werkstatt */
.kx-geld{display:flex;align-items:center;justify-content:center;gap:12px;margin:4px auto 12px;padding:12px 16px;border-radius:20px;max-width:560px}
.kx-geld b{font-size:30px;font-weight:900;color:#ffe08a;white-space:nowrap}
.kx-geld span{font-size:14.5px;font-weight:800;opacity:.9;text-align:left;line-height:1.3}
.kx-ware{position:relative;display:flex;align-items:center;gap:12px;padding:12px 12px 12px 12px;border-radius:20px;margin:0 auto 12px;max-width:560px;color:#3a1a06;background:linear-gradient(180deg,#fff9ec,#f8e2b8);border:2px solid #e8c27a;box-shadow:0 6px 14px rgba(0,0,0,.3)}
.kx-ware.best{border-color:#ffb31a;box-shadow:0 0 0 3px rgba(255,190,40,.55),0 6px 18px rgba(0,0,0,.35)}
.kx-ware .band{position:absolute;top:-11px;left:14px;font-size:13px;font-weight:900;color:#3a1800;background:linear-gradient(180deg,#fff0b8,#ffc23d);padding:3px 10px;border-radius:10px;box-shadow:0 2px 6px rgba(0,0,0,.3)}
.kx-ware .ik{flex:none;width:52px;height:52px;border-radius:16px;display:grid;place-items:center;font-size:28px;font-family:${EMO};background:radial-gradient(circle at 35% 30%,#fff6d8,#ffc861 60%,#d98a1a);box-shadow:inset 0 2px 0 rgba(255,255,255,.7),0 3px 6px rgba(120,50,0,.3)}
.kx-ware .tx{flex:1;min-width:0}
.kx-ware .tx b{display:block;font-size:17.5px;font-weight:900}
.kx-ware .tx span{display:block;font-size:14.5px;font-weight:700;color:#7a4a20;line-height:1.3;margin-top:2px}
.kx-ware .tx em{font-style:normal;font-size:13px;font-weight:900;color:#b0600a}
.kx-ware .kx-gb{flex:none;min-height:50px;min-width:96px;font-size:17px;padding:8px 12px;flex-direction:column;gap:0;line-height:1.1}
.kx-ware .kx-gb small{font-size:12px;font-weight:800;opacity:.85}
.kx-abs{font-family:${TITEL};font-weight:400;font-size:22px;color:#ffe08a;margin:18px auto 10px;max-width:560px;text-shadow:0 2px 0 #5a2a00}
/* Einstellungen */
.kx-zeile{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:18px;margin:0 auto 10px;max-width:560px;color:#3a1a06;background:linear-gradient(180deg,#fff9ec,#f6e2bc);border:2px solid #e8c27a;min-height:60px;flex-wrap:wrap;row-gap:8px}
.kx-zeile .ik{flex:none;font-size:26px;font-family:${EMO};width:36px;text-align:center}
.kx-zeile .tx{flex:1 1 170px;min-width:0}
.kx-zeile .tx b{display:block;font-size:17px;font-weight:900}
.kx-zeile .tx span{display:block;font-size:14px;font-weight:700;color:#7a4a20;line-height:1.3}
.kx-wahl{display:flex;gap:6px;justify-content:flex-end;margin-left:auto}
.kx-wahl button{min-height:44px;padding:6px 12px;border-radius:14px;border:2px solid #d9b06a;background:#fffaf0;font-size:15px;font-weight:900;color:#7a4a20}
.kx-wahl button.an{border-color:#c66a08;color:#3a1800;background:linear-gradient(180deg,#fff0b8,#ffc23d);box-shadow:0 3px 0 #a85a08}
button.kx-zeile{width:100%;text-align:left;font:inherit;cursor:pointer}
.kx-hilfe .kx-zeile{align-items:flex-start}
.kx-hilfe .kx-zeile img{flex:none;width:44px;height:44px}
.kx-meld{position:absolute;left:50%;bottom:calc(22px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:40;max-width:min(92%,440px);text-align:center;padding:12px 18px;border-radius:18px;font-size:16px;font-weight:800;animation:kxMeld 4.2s ease-out forwards;pointer-events:none}
@keyframes kxMeld{0%{opacity:0;transform:translate(-50%,10px)}8%{opacity:1;transform:translate(-50%,0)}85%{opacity:1}100%{opacity:0}}
/* Neu: Aufträge, Kombo, Spezialschlag, Tönung */
.kx-tint{position:absolute;inset:0;pointer-events:none;z-index:1;opacity:0;transition:opacity .35s}
.kx-tint.zl{opacity:1;background:radial-gradient(ellipse 80% 75% at 50% 50%,rgba(60,140,255,0) 55%,rgba(60,140,255,.32) 100%)}
.kx-tint.gold{opacity:1;background:radial-gradient(ellipse 80% 75% at 50% 50%,rgba(255,200,60,0) 55%,rgba(255,190,40,.3) 100%)}
.kx-tint.sp{opacity:1;background:radial-gradient(ellipse 75% 70% at 50% 50%,rgba(255,230,150,0) 45%,rgba(255,220,120,.42) 100%)}
.kx-auftr{position:absolute;right:calc(10px + env(safe-area-inset-right));top:var(--kxeo,70px);display:flex;flex-direction:column;align-items:flex-end;gap:6px;z-index:4;pointer-events:none}
.kx-ap{display:flex;align-items:center;gap:6px;padding:5px 11px 5px 8px;border-radius:14px;font-size:14.5px;font-weight:900;white-space:nowrap;line-height:1.1}
.kx-ap .s{font-family:${EMO};font-size:17px}
.kx-ap em{font-style:normal;color:#ffe2a0}
.kx-ap.ok{background:linear-gradient(180deg,rgba(46,140,52,.9),rgba(18,80,24,.9));border-color:rgba(170,255,150,.55)}
.kx-ap.ok em{color:#d8ffcc}
.kx-ap.weg{opacity:.6;filter:grayscale(.8)}
.kx-ap.weg em{text-decoration:line-through}
.kx-kombo{position:absolute;left:calc(12px + env(safe-area-inset-left));bottom:calc(var(--kxhu,18px) + 6px + env(safe-area-inset-bottom));z-index:4;pointer-events:none;padding:3px 14px 5px;border-radius:16px;font-family:${TITEL};font-size:22px;color:#ffd27a;white-space:nowrap;transition:opacity .2s}
.kx-kombo.glut{color:#fff0c0;background:linear-gradient(180deg,rgba(255,110,30,.92),rgba(150,30,0,.92));border-color:rgba(255,220,150,.7)}
.kx-kombo[hidden]{display:block;opacity:0}
.kx-quer .kx-kombo{left:auto;right:calc(10px + env(safe-area-inset-right));bottom:calc(14px + env(safe-area-inset-bottom));font-size:20px}
.kx-spez{position:absolute;right:calc(12px + env(safe-area-inset-right));bottom:calc(12px + env(safe-area-inset-bottom));z-index:5;width:84px;height:84px;border-radius:50%;padding:0;border:0;background:conic-gradient(#ffd24a calc(var(--p,0)*1%),rgba(0,0,0,.45) 0);box-shadow:0 6px 16px rgba(0,0,0,.4)}
.kx-spez .in{position:absolute;inset:5px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;background:linear-gradient(180deg,rgba(70,30,12,.92),rgba(34,12,4,.92));border:1px solid rgba(255,214,140,.38);color:#fff4dc}
.kx-spez .e{font-family:${EMO};font-size:27px;line-height:1;opacity:.55}
.kx-spez .w{font-size:13.5px;font-weight:900;line-height:1.05;max-width:70px;text-align:center;opacity:.8}
.kx-spez.voll{box-shadow:0 0 0 3px rgba(255,230,140,.75),0 0 26px 8px rgba(255,190,50,.55),0 6px 16px rgba(0,0,0,.4)}
.kx-spez.voll .in{background:radial-gradient(circle at 40% 30%,#fff6d0,#ffc84a 50%,#c9780e);color:#3a1800;border-color:#fff0c0}
.kx-spez.voll .e,.kx-spez.voll .w{opacity:1}
.kx-spez[hidden]{display:none}
.kx-quer .kx-spez{right:auto;left:calc(10px + env(safe-area-inset-left) + (var(--kxsp,220px) - 84px) / 2)}
.kx-sauftr{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(var(--kxhu,18px) + 66px + env(safe-area-inset-bottom));width:min(92%,400px);box-sizing:border-box;padding:10px 14px 11px;border-radius:20px;z-index:4;pointer-events:none;text-align:left}
.kx-sauftr b{display:block;font-size:15px;font-weight:900;color:#ffe2a0;margin-bottom:5px;text-align:center}
.kx-sauftr div{display:flex;align-items:center;gap:8px;font-size:15.5px;font-weight:800;line-height:1.25;padding:2px 0}
.kx-sauftr div span{font-family:${EMO};font-size:18px;flex:none;width:24px;text-align:center}
.kx-sauftr[hidden]{display:none}
.kx-quer .kx-sauftr{left:auto;right:calc(10px + env(safe-area-inset-right));transform:none;width:var(--kxsp,220px);top:var(--kxeo,70px);bottom:auto;max-height:calc(100% - var(--kxeo,70px) - 96px - env(safe-area-inset-bottom));overflow:hidden;padding:6px 10px 5px}
.kx-quer .kx-sauftr b{font-size:13.5px;margin-bottom:2px}
.kx-quer .kx-sauftr div{font-size:13px;line-height:1.18;padding:0}
.kx-quer .kx-sauftr div span{font-size:15px;width:19px}
.kx-quer .kx-sauftr .lang{display:none}
.kx-alist{margin:8px 0 2px;display:flex;flex-direction:column;gap:6px;text-align:left}
.kx-alist div{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:14px;background:rgba(194,90,6,.08);border:1px solid rgba(194,90,6,.2);font-size:15px;font-weight:800;line-height:1.2}
.kx-alist div.ok{background:rgba(60,170,60,.15);border-color:rgba(40,140,40,.45)}
.kx-alist div.weg{opacity:.65}
.kx-alist .s{font-family:${EMO};font-size:19px;flex:none}
.kx-alist .t{flex:1;min-width:0}
.kx-alist .r{font-family:${EMO};font-size:17px;flex:none;white-space:nowrap}
.kx-rel{display:flex;align-items:center;gap:10px;margin:8px 0 0;padding:8px 12px;border-radius:16px;background:linear-gradient(180deg,rgba(120,70,200,.14),rgba(120,70,200,.06));border:1px solid rgba(120,70,200,.3);text-align:left;font-size:14.5px;font-weight:800;color:#4a2a6a}
.kx-rel .s{font-family:${EMO};font-size:26px;flex:none}
.kx-rel i{display:block;height:9px;border-radius:5px;background:rgba(80,40,120,.18);margin-top:4px;overflow:hidden}
.kx-rel i u{display:block;height:100%;border-radius:5px;background:linear-gradient(90deg,#c08aff,#7a3ae0)}
.kx-buch .bar{display:block;height:10px;border-radius:5px;background:rgba(120,60,10,.16);margin-top:6px;overflow:hidden}
.kx-buch .bar u{display:block;height:100%;border-radius:5px;background:linear-gradient(90deg,#ffe08a,#f0a020)}
/* Kugeln und Verschmelzen */
.kx-kug{flex:none;display:inline-block;width:52px;height:52px;border-radius:50%;box-shadow:inset -6px -8px 14px rgba(0,0,0,.32),inset 4px 5px 9px rgba(255,255,255,.5),0 3px 8px rgba(0,0,0,.35)}
.kx-fus{flex-direction:column;align-items:stretch;gap:10px}
.kx-fus .reihe{display:flex;align-items:center;justify-content:center;gap:10px;font-size:26px;font-weight:900;color:#a0601a}
.kx-fus .platz{width:64px;height:64px;border-radius:50%;border:3px dashed #d9a85a;display:grid;place-items:center;background:rgba(255,255,255,.55);font-size:24px;color:#c09050}
.kx-fus .platz .kx-kug{width:56px;height:56px}
.kx-fus .tx{text-align:center}
.kx-fwahl{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.kx-fwahl button{display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 6px 4px;min-width:68px;border-radius:16px;border:2px solid #e0c08a;background:#fffaf0;font-size:12.5px;font-weight:900;color:#7a4a20}
.kx-fwahl button.an{border-color:#c66a08;background:linear-gradient(180deg,#fff0b8,#ffd56a);box-shadow:0 3px 0 #a85a08}
.kx-fwahl .kx-kug{width:40px;height:40px}
.kx-ware.kx-fus>.kx-gb{flex-direction:row;gap:8px;min-height:54px;font-size:18px}
/* Baukasten */
.kx-bk{max-width:640px;margin:0 auto;display:flex;flex-direction:column;gap:10px}
.kx-bk-kopf{display:flex;gap:8px}
.kx-bk-kopf input{flex:1;min-width:0;height:48px;box-sizing:border-box;border-radius:14px;border:2px solid #e0b060;background:#fffaf0;padding:0 12px;font-size:17px;font-weight:800;color:#3a1a06;outline:none}
.kx-bk-kopf input:focus{border-color:#ffb31a;box-shadow:0 0 0 3px rgba(255,190,40,.4)}
.kx-bk-welt{flex:none;max-width:50%;height:48px;padding:0 12px;border-radius:14px;border:0;font-size:15px;font-weight:900;color:#3a1800;background:linear-gradient(180deg,#fff0b8,#ffc23d 55%,#e8901a);box-shadow:0 3px 0 #a85a08;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kx-bk-mitte{display:flex;flex-direction:column;gap:10px;align-items:center}
.kx-bk-feld{width:min(100%,560px);aspect-ratio:11/7.6;box-sizing:border-box;display:grid;grid-template-columns:repeat(11,1fr);grid-template-rows:repeat(12,1fr);gap:2px;padding:6px;border-radius:16px;box-shadow:inset 0 2px 12px rgba(0,0,0,.5),0 0 0 2px rgba(255,214,140,.45),0 8px 18px rgba(0,0,0,.35);touch-action:none;cursor:crosshair;flex:none}
.kx-bk-feld i{position:relative;border-radius:4px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.07);display:grid;place-items:center;font-style:normal;pointer-events:auto}
.kx-bk-feld i[data-b]::after{content:attr(data-b);font-size:10px;font-weight:900;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.85);line-height:1;font-family:${EMO}}
.kx-bk-werk{width:100%;display:flex;flex-direction:column;gap:8px}
.kx-bk-farben{display:grid;grid-template-columns:repeat(8,1fr);gap:6px}
.kx-bk-farben button{height:40px;border-radius:12px;border:3px solid rgba(255,255,255,.25);background:linear-gradient(180deg,rgba(255,255,255,.5),rgba(255,255,255,0) 45%,rgba(0,0,0,.2)),var(--c);box-shadow:0 3px 6px rgba(0,0,0,.3)}
.kx-bk-farben button.an{border-color:#fff;box-shadow:0 0 0 3px #ffb31a,0 3px 6px rgba(0,0,0,.3);transform:translateY(-2px)}
.kx-bk-arten{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
.kx-bk-arten button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:52px;padding:3px 2px;border-radius:14px;border:2px solid #d9b06a;background:#fffaf0;font-size:11.5px;font-weight:900;color:#7a4a20;line-height:1.1}
.kx-bk-arten button span{font-family:${EMO};font-size:20px;line-height:1.1}
.kx-bk-arten button.an{border-color:#c66a08;color:#3a1800;background:linear-gradient(180deg,#fff0b8,#ffc23d);box-shadow:0 3px 0 #a85a08}
.kx-bk-tun{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.kx-bk-tun .kx-gb{min-height:50px;font-size:13px;padding:4px 2px;flex-direction:column;gap:0;line-height:1.1}
.kx-bk-tun .kx-gb .e{font-size:18px}
.kx-bk .kx-reihe .kx-gb{min-height:54px;font-size:18px}
.kx-code{display:block;width:100%;box-sizing:border-box;margin:10px 0 2px;border-radius:14px;border:2px solid #e0b060;background:#fffaf0;padding:8px 10px;font:700 14px/1.35 ui-monospace,Consolas,monospace;color:#3a1a06;word-break:break-all;resize:none}
.kx-ware.kx-bkk{flex-wrap:wrap}
.kx-bkk img{flex:none;width:96px;height:66px;border-radius:10px;box-shadow:0 2px 6px rgba(0,0,0,.35)}
.kx-bkk .kn{flex:1 1 100%;min-width:0;display:flex;gap:6px}
.kx-ware.kx-bkk .kn .kx-gb{flex:1 1 0;min-width:0;min-height:52px;font-size:13px;line-height:1.1;padding:3px 2px;flex-direction:column;gap:1px;white-space:nowrap;overflow:hidden}
.kx-ware.kx-bkk .kn .kx-gb .e{font-size:18px;line-height:1.1}
.kx-ware.kx-bkk .kn .kx-gb:last-child{flex:0 0 54px}
.kx-undo{position:absolute;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:5;display:flex;align-items:center;gap:12px;padding:8px 8px 8px 16px;border-radius:18px;font-size:16px;font-weight:800;white-space:nowrap;animation:kxAuf .2s ease-out}
.kx-undo button{min-height:44px;padding:6px 14px;border-radius:14px;border:0;font-size:15px;font-weight:900;color:#3a1800;background:linear-gradient(180deg,#fff0b8,#ffc23d 55%,#e8901a);box-shadow:0 3px 0 #a85a08}
@media (min-aspect-ratio:5/4){.kx-bk{max-width:1400px}.kx-bk-mitte{flex-direction:row;align-items:flex-start;justify-content:center}.kx-bk-feld{width:auto;height:min(calc(100dvh - 178px - env(safe-area-inset-bottom)),640px)}.kx-bk-werk{flex:1;min-width:250px;max-width:440px}}
@media (min-aspect-ratio:5/4) and (max-height:560px){.kx-bk-farben button{height:32px}.kx-bk-arten button{min-height:42px;font-size:10.5px}.kx-bk-arten button span{font-size:17px}.kx-bk-tun .kx-gb{min-height:42px}.kx-bk .kx-reihe .kx-gb{min-height:46px;font-size:16px}.kx-bk-kopf input,.kx-bk-welt{height:42px}}
@media (max-height:520px) and (min-aspect-ratio:5/4){.kx-alist{flex-direction:row;gap:6px;margin:4px 0 0}.kx-alist div{flex:1 1 0;min-width:0;font-size:13px;padding:5px 7px;gap:5px}.kx-alist .s{font-size:16px}.kx-alist .r{font-size:14px}.kx-rel{margin-top:5px;padding:5px 10px;font-size:13.5px}.kx-rel .s{font-size:21px}}
@media (max-width:370px){.kx-tz b{font-size:17px}.kx-tz span{font-size:12.5px}.kx-k{width:42px;height:42px}.kx-werte{min-width:68px;padding:6px 9px}.kx-dlg h2{font-size:31px}.kx-gb{font-size:18px}}
@media (max-height:520px){.kx-dlg{padding:14px 16px}.kx-dlg h2{font-size:28px}.kx-sterne i{width:46px;height:46px}.kx-knoepfe{gap:10px;margin-top:10px}.kx-gb{min-height:48px;font-size:17px}.kx-zahlen{margin:6px 0 2px}.kx-dlg .kx-gr{font-size:40px}}
@media (max-height:520px) and (min-aspect-ratio:5/4){.kx-dlg{width:min(660px,100%);padding:12px 18px 14px}.kx-dlg h2{font-size:26px}.kx-dlg .kx-unter{margin:0 0 4px;font-size:14.5px}.kx-dlg p{font-size:15.5px;margin:6px 4px}.kx-dlg .kx-gr{font-size:32px;margin:0}
.kx-sterne{margin:2px 0}.kx-sterne i{width:40px;height:40px}.kx-sterne i:nth-child(2){margin-top:-6px}.kx-zahlen{margin:4px 0 0;gap:6px}.kx-zahlen div{padding:4px}.kx-zahlen b{font-size:17px}.kx-tipp{margin-top:6px !important;padding:5px 10px}
.kx-knoepfe{flex-direction:row;gap:12px;margin-top:10px}.kx-knoepfe .kx-gb{flex:1 1 0;min-width:0;min-height:50px;font-size:16.5px;padding:8px 10px}.kx-knoepfe .kx-gb .e{font-size:19px}}
`;
const STERN = an => '<svg viewBox="0 0 24 24"><path d="M12 2.2l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 16.8 6.1 20l1.3-6.5L2.5 9l6.6-.8z" fill="' + (an ? '#ffd23a' : 'rgba(255,255,255,.25)') + '" stroke="' + (an ? '#a85a00' : 'rgba(0,0,0,.25)') + '" stroke-width="1.4" stroke-linejoin="round"/></svg>';
const GROSSSTERN = '<svg viewBox="0 0 24 24"><defs><linearGradient id="kxst" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".55" stop-color="#ffc21a"/><stop offset="1" stop-color="#e07a00"/></linearGradient></defs><path d="M12 1.8l3 6.2 6.8.8-5 4.7 1.3 6.7L12 16.9 5.9 20.2l1.3-6.7-5-4.7 6.8-.8z" fill="url(#kxst)" stroke="#8a4200" stroke-width="1.1" stroke-linejoin="round"/></svg>';

class Spiel {
  constructor(host, opts) {
    this.host = host; this.opts = opts = opts || {}; this.schl = opts.speicher || 'spiele-ecke-kristall'; this.lade();
    if (window.SpielStartbild) SpielStartbild.schriftLaden();
    if (!document.getElementById('kx-stil')) { const s = document.createElement('style'); s.id = 'kx-stil'; s.textContent = CSS; document.head.appendChild(s); }
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    const w = this.w = document.createElement('div'); w.className = 'kx';
    w.innerHTML = '<div class="kx-3dh"></div><div class="kx-tint"></div>' +
      '<div class="kx-oben"><div class="kx-ol"><button class="kx-k kx-glas" data-a="start" title="A la pantalla de inicio" aria-label="A la pantalla de inicio">' + SYM.haus + '</button>' +
      '<div class="kx-titel kx-glas"><div class="kx-tz"><b></b></div><div class="kx-balken"><i></i><span></span></div></div></div>' +
      '<div class="kx-or"><div class="kx-werte kx-glas"><div class="kx-kugeln"></div><div class="kx-spl"></div></div><button class="kx-k kx-glas" data-a="pause" title="Pausa" aria-label="Pausa">' + SYM.pause + '</button></div></div>' +
      '<div class="kx-eff"></div><div class="kx-auftr"></div><div class="kx-kombo kx-glas" hidden></div><div class="kx-sauftr kx-glas" hidden></div>' +
      '<button type="button" class="kx-spez" data-a="spezial" hidden title="Golpe especial"><span class="in"><span class="e"></span><span class="w"></span></span></button>' +
      '<div class="kx-hin kx-glas" hidden></div><div class="kx-schilder"></div>';
    host.appendChild(w); this.q = s => w.querySelector(s);
    this.W = new KX.Welt(this.q('.kx-3dh')); this.ton = new KX.Ton(this.d.eins); this.ton.fremd = opts.fremdeMusik;
    this.ein = { ziel: null, los: false, spezial: false }; this.pausiert = true; this.wartet = false; this.raf = 0; this.letzt = 0; this.hudAlt = '';
    this.zeiger(); w.addEventListener('click', e => this.klick(e));
    this._taste = e => this.taste(e); window.addEventListener('keydown', this._taste); this._tasteHoch = e => this.tasteHoch(e); window.addEventListener('keyup', this._tasteHoch);
    this._sicht = () => { if (document.hidden) { if (this.p && !this.p.fertig && !this.pausiert && !this.offen()) this.pause(); this.sichere(); } this.ton.musik(); };
    document.addEventListener('visibilitychange', this._sicht);
    this.ro = new ResizeObserver(() => this.anordnen()); this.ro.observe(w);
    if (window.SpielBilder) this.bilderWeg = SpielBilder.wieder(w, () => { this.anordnen(); this.W.schattenNeu(); this.W.male(); });
    this.stand = window.SpielStand ? SpielStand.fuer({
      platz: w, opts, key: this.schl, welt: { a: '#c06a1a', b: '#2a0f06', c: '#ffd27a', g: ['#fff1b8', '#ffb52e'], l: ['#ffe08a', '#f0a020', '#b06a08'] },
      behalten: ['eins', 'eigen'], bleibt: 'Sonido, música, velocidad, controles y tus niveles del Constructor', frisch: {},
      kurz: () => 'Nivel ' + this.d.bis + ' · ⭐ ' + this.sterneZahl(),
      weg: () => [['🗺️', 'Tu camino hasta el nivel ' + this.d.bis], ['⭐', 'Estrellas: ' + this.sterneZahl()], ['◆', 'Fragmentos: ' + zahl(this.d.splitter)], ['🔨', 'Todo lo del Taller'], ['🧩', 'Piezas del mapa y reliquias: ' + this.d.rel.length], ['🔮', 'Bolas' + (this.d.fus.length ? ' y ' + this.d.fus.length + ' fusionadas' : '')], ['📖', 'Libro del tesoro, racha diaria y récord de la Torre sin fin']],
      leer: () => this.d.bis <= 1 && !this.sterneZahl() && !this.d.splitter && !Object.keys(this.d.werk).length && !Object.keys(this.d.z || {}).length,
      beende: () => { this.tot = true; }
    }) : null;
    this.muehle(true);
    this.anordnen(); this.spiele(this.d.bis, true); this.startbild();
  }
  /* ───── Speichern ───── */
  lade() {
    let d = null; try { d = JSON.parse(localStorage.getItem(this.schl) || 'null'); } catch (e) { d = null; }
    this.d = Object.assign({ v: 1, bis: 1, lvl: {}, zeit: {}, schatz: {}, splitter: 0, gesamt: 0, werk: {}, neu: {}, fehl: {}, look: 'gold', looks: ['gold'], muehle: Date.now(), gespielt: 0 }, d || {});
    this.d.eins = Object.assign({ ton: true, musik: true, tempo: 1, steuer: 'ziehen' }, this.d.eins || {});
    /* Neu (Rev 158): Zähler fürs Schatzbuch, abgeholte Stufen, Kartenstücke je Welt, Relikte, Spezialschlag, geschaffte Aufträge, Tagesstein, Endlos-Rekord */
    const D = this.d; for (const [k, v] of [['z', {}], ['buch', {}], ['stk', {}], ['rel', []], ['relAn', []], ['auftr', {}], ['tag', { letzt: '', serie: 0, erledigt: {} }]]) if (!D[k] || typeof D[k] !== 'object') D[k] = v;
    if (!KX.SPEZIAL[D.spez]) D.spez = 'welle'; if (typeof D.endlos !== 'number') D.endlos = 0; if (!D.tag.erledigt) D.tag.erledigt = {};
    /* Neu (Rev 160): Sammel-Kugeln, verschmolzene Kugeln, eigene Level aus dem Baukasten */
    if (!Array.isArray(D.fus)) D.fus = []; D.fus = D.fus.filter(k => KX.kugelTeile(k).length === 2);
    if (!Array.isArray(D.eigen)) D.eigen = []; D.eigen = D.eigen.filter(e => e && typeof e.c === 'string' && KX.bauLies(e.c));
    if (typeof D.kugel !== 'string' || !(D.kugel === 'kristall' || (KX.KUGELN[D.kugel] && this.d.bis >= KX.KUGELN[D.kugel].ab) || D.fus.indexOf(D.kugel) >= 0)) D.kugel = 'kristall';
  }
  sichere() {
    if (this.tot) return; this.muehle();
    this.d.kurz = 'Nivel ' + this.d.bis + (this.sterneZahl() ? ' · ⭐ ' + this.sterneZahl() : '');
    try { localStorage.setItem(this.schl, JSON.stringify(this.d)); } catch (e) { /* voll: weiterspielen geht trotzdem */ }
  }
  sterneZahl() { let n = 0; for (const k in this.d.lvl) n += this.d.lvl[k] || 0; return n; }
  /* Splitter-Mühle: zählt die Zeit seit dem letzten Mal (höchstens 8 Stunden) */
  muehle(meldung) {
    const L = this.d.werk.muehle || 0, jetzt = Date.now(), min = Math.min(480, Math.max(0, (jetzt - (this.d.muehle || jetzt)) / 60000)); this.d.muehle = jetzt;
    if (!L || min <= 0) return; const plus = KX.muehle(L) * min; this.d.splitter += plus; this.d.gesamt += plus;
    if (meldung && plus >= 1 && min > 2) setTimeout(() => this.meldung('⚙ El Molino de fragmentos ha reunido ◆ ' + zahl(plus) + ' para ti.'), 700);
  }
  /* ───── Eingabe ───── */
  zeiger() {
    const w = this.w, finger = new Map(); let fing = null, schau = null;
    const mitte = () => { let x = 0, y = 0; for (const f of finger.values()) { x += f.x; y += f.y; } return { x: x / finger.size, y: y / finger.size }; };
    w.addEventListener('contextmenu', e => { if (!e.target.closest('.kx-seite,.kx-schleier,.sb')) e.preventDefault(); });
    w.addEventListener('pointerdown', e => {
      if (e.target.closest('button,.kx-seite,.kx-schleier,.sb,.sst,.sst-band')) return;
      this.ton.an(); this.ton.musik(this.imSpiel());
      if (e.pointerType !== 'mouse') finger.set(e.pointerId, { x: e.clientX, y: e.clientY });
      /* Umschauen: zwei Finger oder rechte Maustaste – solange steht das Spiel still */
      if ((e.pointerType === 'mouse' && e.button === 2) || (e.pointerType !== 'mouse' && finger.size === 2 && this.p)) {
        fing = null; const m = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : mitte(); schau = { x: m.x, y: m.y, maus: e.pointerType === 'mouse', id: e.pointerId };
        try { w.setPointerCapture(e.pointerId); } catch (x) { /* egal */ }
        this.umschauen(true); return;
      }
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (schau) return;
      fing = { id: e.pointerId, x: e.clientX, y: e.clientY, px: this.p ? this.p.pad.x : 0, t: performance.now(), maus: e.pointerType === 'mouse' };
      try { w.setPointerCapture(e.pointerId); } catch (x) { /* egal */ }
      if (this.d.eins.steuer === 'folgen' || fing.maus) { const fx = this.W.feldX(e.clientX, e.clientY); if (fx != null) this.ein.ziel = fx; }
    });
    w.addEventListener('pointermove', e => {
      if (!this.p) return;
      if (finger.has(e.pointerId)) finger.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (schau) { const m = schau.maus ? { x: e.clientX, y: e.clientY } : mitte(); if (!schau.maus || e.pointerId === schau.id) this.W.umschauen(m.x - schau.x, m.y - schau.y); return; }
      if (e.pointerType === 'mouse' && !e.target.closest('.kx-seite,.kx-schleier,.sb,.kx-spez')) { const fx = this.W.feldX(e.clientX, e.clientY); if (fx != null) this.ein.ziel = fx; return; }
      if (!fing || fing.id !== e.pointerId) return;
      if (this.d.eins.steuer === 'folgen') { const fx = this.W.feldX(e.clientX, e.clientY); if (fx != null) this.ein.ziel = fx; }
      else { const ppe = this.W.pixelProEinheit() || 30; this.ein.ziel = fing.px + (e.clientX - fing.x) / ppe * 1.2; }
    });
    const hoch = e => {
      finger.delete(e.pointerId);
      if (schau) { if (schau.maus ? e.pointerId === schau.id : finger.size < 2) { schau = null; fing = null; this.umschauen(false); } return; }
      if (!fing || fing.id !== e.pointerId) return; fing = null;
      if (this.wartet) { this.weiterNachPause(); return; }
      if (this.p && this.p.kugeln.some(b => b.klebt != null) && !this.pausiert) this.ein.los = true;
    };
    w.addEventListener('pointerup', hoch); w.addEventListener('pointercancel', e => { finger.delete(e.pointerId); if (schau && (schau.maus || finger.size < 2)) { schau = null; this.umschauen(false); } if (fing && fing.id === e.pointerId) fing = null; });
  }
  umschauen(an) {
    this.schaut = an; if (an) { this.W.umschauen(0, 0); if (!this.d.neu.schau) { this.d.neu.schau = 1; this.sichere(); } } else this.W.umschauenAus();
    this.hinweis(); this.takt();
  }
  taste(e) {
    if (this.tot || !this.w.isConnected || !this.p || this.offen() || (this.sb && this.sb.offen())) return;
    if (e.key === 'ArrowLeft' || e.key === 'a') { this.tl = -1; e.preventDefault(); }
    if (e.key === 'ArrowRight' || e.key === 'd') { this.tl = 1; e.preventDefault(); }
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp') { e.preventDefault(); this.ton.an(); if (this.wartet) this.weiterNachPause(); else this.ein.los = true; }
    if (e.key === 'Escape' || e.key === 'p') { e.preventDefault(); this.pause(); }
    if (e.key === 'e' || e.key === 'E' || e.key === 'Shift') { e.preventDefault(); this.ein.spezial = true; }
  }
  tasteHoch(e) { if ((e.key === 'ArrowLeft' || e.key === 'a') && this.tl < 0) this.tl = 0; if ((e.key === 'ArrowRight' || e.key === 'd') && this.tl > 0) this.tl = 0; }
  klick(e) {
    const b = e.target.closest('[data-a]'); if (!b || !this.w.contains(b)) return;
    const a = b.getAttribute('data-a'); this.ton.an(); this.ton.spiel('klick');
    if (a === 'start') { this.zumStart(); return; }
    if (a === 'pause') { this.pause(); return; }
    if (a === 'spezial') { this.ein.spezial = true; return; }
  }
  imSpiel() { return !!(this.p && !this.pausiert && !this.offen() && !(this.sb && this.sb.offen())); }
  offen() { return !!this.w.querySelector('.kx-schleier,.kx-seite'); }

  /* ───── Größe: hochkant Anzeige oben, quer an den Seiten ───── */
  anordnen() {
    const W = this.w.clientWidth, H = this.w.clientHeight; if (!W || !H) return;
    const quer = W > H * 1.6; this.w.classList.toggle('kx-quer', quer);   // fast quadratisch: Anzeige lieber oben, sonst rückt sie an den Tisch
    let frei;
    if (quer) {
      const sp = Math.max(150, Math.min(250, Math.round(W * 0.2))); this.w.style.setProperty('--kxsp', sp + 'px');
      frei = { o: 8, u: 6, l: sp + 14, r: sp + 14 };
      this.w.style.setProperty('--kxeo', (this.q('.kx-ol').getBoundingClientRect().bottom - this.w.getBoundingClientRect().top + 8) + 'px');
      this.w.style.setProperty('--kxhu', '14px');
    } else {
      const o = this.q('.kx-oben').getBoundingClientRect(), top = Math.round(o.bottom - this.w.getBoundingClientRect().top);
      frei = { o: top + 6, u: Math.round(Math.min(90, H * 0.09)), l: 2, r: 2 };
      this.w.style.setProperty('--kxeo', (top + 10) + 'px'); this.w.style.setProperty('--kxhu', Math.round(Math.min(90, H * 0.09) * 0.25 + 8) + 'px');
    }
    this.W.groesse(W, H, frei); this.W.male();
  }

  /* ───── ein Level beginnen ───── */
  spiele(id, still) {
    if (id === 'b' && !this.eigenLv) id = this.d.bis;
    if (id !== 'b' && !KX.ist(id)) id = 1; this.schliesseAlles(); if (!still) this.w.classList.remove('kx-ruhe');
    for (const m of this.w.querySelectorAll('.kx-meld')) m.remove();
    const lv = id === 'b' ? this.eigenLv : KX.level(id), fehl = this.d.fehl[id] || 0, WD = KX.welt(lv.welt || KX.weltNr(lv.n));
    this.W.thema(WD.thema); this.ton.stimmung(WD.thema, lv.art === 'boss'); this.weltNr = WD.nr;
    const frei = !lv.tag && !lv.endlos && !lv.eigen && fehl >= 2 && lv.art === 'normal';
    this.p = new KX.Partie(lv, { tempo: this.d.eins.tempo, werk: this.d.werk, breiter: frei, relikte: this.d.relAn, spezial: this.d.spez, kugel: this.d.kugel });
    this.p.pad.x = 0; this.ein.ziel = 0; this.ein.los = false; this.ein.spezial = false; this.id = id; this.schaut = false; this.spurt = 0; this.W.umschauenAus(); this.W.setzeKugel(this.d.kugel); this.W.legeLevel(this.p); this.W.setzeLook(this.d.look);
    this.hudAlt = ''; this.spezAlt = ''; this.apAlt = ''; this.komboAlt = ''; this.effMx = {}; this.hud(); this.hinweis(); this.q('.kx-eff').innerHTML = ''; this.effAlt = '';
    this.W.sync(this.p, 0); this.W.male();
    if (still) { this.pausiert = true; return; }
    this.d.gespielt++; this.sichere();
    /* neue Sachen erklären – höchstens zwei Fenster vor einem Level, der Rest kommt beim nächsten */
    const liste = [];
    if (lv.art === 'schatz') { if (!this.d.neu.schatz) liste.push('schatz'); }
    else {
      if (lv.tag) liste.push('tag'); if (lv.endlos) liste.push('endlos');
      if (lv.neu) liste.push(lv.neu);
      if (lv.n >= 2 || this.d.bis > 2) liste.push('spezial');
      if (this.p.auftr.length) liste.push('auftrag');
      for (const x of lv.extras || []) liste.push(x);
    }
    const offen = liste.filter((x, i) => NEU[x] && !this.d.neu[x] && liste.indexOf(x) === i).slice(0, 2);
    const kette = () => { const x = offen.shift(); if (x) this.erklaere(x, kette); else this.los(lv); };
    kette();
  }
  los(lv) {
    this.pausiert = false; this.wartet = false; this.ton.an(); this.ton.musik(true);
    const WD = KX.welt(lv.welt || KX.weltNr(lv.n));
    if (lv.eigen) this.banner('🧱 ' + lv.name, 'Tu propio nivel');
    else if (lv.tag) this.banner('📅 Cristal del día', KX.info(this.id).name.replace('Cristal del día · ', 'Hoy: '));
    else if (lv.endlos) this.banner('♾️ Torre sin fin', this.d.endlos ? 'Tu récord: ' + this.d.endlos + ' filas' : '¿Hasta dónde llegarás?');
    else if (lv.art === 'normal' && lv.n % 10 === 1) this.banner(WD.sym + ' ' + WD.name, 'Mundo ' + WD.nr + ' · Nivel ' + lv.n);
    else this.banner(lv.art === 'schatz' ? 'Cámara del tesoro' : lv.art === 'boss' ? '¡Jefe!' : 'Nivel ' + lv.n, lv.art === 'schatz' ? lv.name.replace('Cámara del tesoro: ', '') : lv.name);
    if ((this.d.fehl[this.id] || 0) >= 2 && lv.art === 'normal') setTimeout(() => this.schild('Pequeña ayuda: pala más ancha', 'klein'), 1900);
    this.takt();
  }
  takt() { if (this.raf || this.tot) return; this.letzt = performance.now(); this.raf = requestAnimationFrame(t => this.schritt(t)); }
  schritt(t) {
    this.raf = 0; if (this.tot) return;
    if (!this.w.isConnected) return;                            // Bereich gewechselt: steht still, bis er wieder da ist
    const dt = Math.min(0.05, Math.max(0.001, (t - this.letzt) / 1000)); this.letzt = t;
    const p = this.p, laufe = p && !this.pausiert && !this.wartet && !this.schaut && !p.fertig && !document.hidden;
    if (laufe) {
      if (this.tl) this.ein.ziel = (this.ein.ziel == null ? p.pad.x : this.ein.ziel) + this.tl * 14 * dt;
      const ein = this.auto ? KX.bot(p) : this.ein;
      if (this.auto && p.kugeln.some(b => b.klebt != null)) ein.los = true;
      p.schritt(dt * this.endspurt(p, dt), ein); this.ein.los = false; this.ein.spezial = false;
      if (this.ein.ziel != null) this.ein.ziel = klemm(this.ein.ziel, -M.W / 2 + p.pad.w / 2, M.W / 2 - p.pad.w / 2);
      this.ereignisse();
    }
    if (p) this.W.sync(p, laufe ? dt : 0, dt);
    if (!laufe && this.W.bewegt()) { this.W.splitTakt(dt); this.W.blitzTakt(dt); this.W.wellenAn = this.W.wellenTakt(dt); }
    this.W.male(); if (p) this.hud();
    if (laufe || this.W.bewegt()) this.raf = requestAnimationFrame(x => this.schritt(x));
  }
  /* Endspurt: fliegt eine Kugel auf den allerletzten Stein zu, läuft alles kurz in Zeitlupe (höchstens 1,2 Sekunden je Level) */
  endspurt(p, dt) {
    const an = this.spurt < 1.2 && !p.istBoss && !p.schatz && !p.endlos && p.laeuft && p.breakbar() === 1 && (() => {
      const z = p.steine.find(s => p.zaehlt(s)); if (!z) return false;
      return p.kugeln.some(b => { if (b.klebt != null) return false; const dx = z.x - b.x, dy = z.y - b.y, d = Math.hypot(dx, dy), v = Math.hypot(b.vx, b.vy) || 1; return d < 2.6 && (dx * b.vx + dy * b.vy) / (d * v) > 0.82; });
    })();
    this.spurtAn = an; if (an) { this.spurt += dt; return 0.3; }
    return 1;
  }
  ereignisse() {
    const p = this.p;
    for (const e of p.ev) {
      this.W.knall(e, p);
      this.ton.x = typeof e.x === 'number' ? e.x : e.s && typeof e.s.x === 'number' ? e.s.x : 0;   // Geräusch kommt von da, wo es passiert
      switch (e.a) {
        case 'kaputt': this.ton.spiel('kaputt', { kombi: e.kombi, s: e.s }); this.zaehl('steine', 1); break;
        case 'lage': this.ton.spiel('lage', { kombi: e.kombi }); break;
        /* Neues */
        case 'voll': { const S = KX.SPEZIAL[p.spezial]; this.ton.spiel('voll'); this.einmal('voll', S.sym + ' Llena: ¡toca el botón!'); break; }
        case 'spezial': { this.ton.spiel(e.art === 'sog' ? 'sog' : 'spezial'); this.zaehl('spezial', 1); break; }
        case 'funke': this.ton.spiel('funke'); break;
        case 'lava': this.ton.spiel('lava'); break;
        case 'nabe': this.ton.spiel('nabe'); break;
        case 'welle': this.ton.spiel('welle'); break;
        case 'blitz': this.ton.spiel('blitz'); break;
        case 'glut': this.ton.spiel('glut'); break;
        case 'truhe': this.ton.spiel('truhe'); this.einmal('truhe', '💎 ¡Atrapa las joyas!'); this.zaehl('truhen', 1); break;
        case 'juwel': this.ton.spiel('juwel', { n: e.n }); this.zaehl('juwelen', 1); break;
        case 'schlupf': this.ton.spiel('schlupf'); this.einmal(e.art, e.art === 'flicker' ? '🪲 Remendón: ¡golpéalo!' : '🐞 Escarabajo: ¡atrápalo!'); break;
        case 'kaeferweg': this.ton.spiel('platt'); this.zaehl('kaefer', 1); break;
        case 'biss': this.ton.spiel('biss'); this.schild('🐞 Pala lenta un momento', 'pech'); break;
        case 'flick': this.ton.spiel('flick'); break;
        case 'zuendok': this.ton.spiel('spreng'); this.zaehl('zuender', 1); break;
        case 'verhaertet': this.ton.spiel('verhaertet'); this.einmal('marmor', '🧨 Tarde: ahora es mármol', 'pech'); break;
        case 'magnet': if (e.st === 'warn') this.ton.spiel('magnetwarn'); else if (e.st === 'an') { this.ton.spiel('magnet'); this.einmal('magnetSchild', '🧲 ¡El imán atrae!'); } break;
        case 'ereignis': { const E = KX.EREIGNIS[e.art]; if (e.st === 'kommt') { this.ton.spiel('ansage'); this.schild(E.sym + ' ' + E.an); } else { this.ton.spiel('ereignis'); this.einmal('erg_' + e.art, E.text); } break; }
        case 'auftrag': this.ton.spiel('auftrag'); break;
        case 'auftragweg': this.ton.spiel('verpasst'); break;
        case 'reihe': this.ton.spiel('reihe'); break;
        case 'stockwerk': this.ton.spiel('auftrag'); this.schild('🏰 ' + e.n + ' filas!'); break;
        case 'turm': this.ton.spiel('verhaertet'); break;
        case 'spreng': this.ton.spiel('spreng'); break;
        case 'tor': this.ton.spiel('tor'); break;
        case 'wachs': this.ton.spiel('wachs'); break;
        case 'extra': this.ton.spiel('tor'); break;
        case 'kette': this.ton.spiel('spreng'); break;
        case 'schild': this.ton.spiel(e.weg ? 'riss' : 'gold'); break;
        case 'schalter': this.ton.spiel(e.offen ? 'phase' : 'tor'); this.schild(e.offen ? '¡Barra abierta!' : 'Interruptor activado: ¡falta otro!'); break;
        case 'sinkt': this.ton.spiel('sinkt'); this.einmal('sinkt', '¡El muro se acerca!'); break;
        case 'ecke': this.ton.spiel('ecke'); break;
        case 'riss': this.ton.spiel('riss'); break;
        case 'gold': this.ton.spiel('gold'); break;
        case 'schlitten': this.ton.spiel('schlitten', { u: e.u }); break;
        case 'klebt': this.ton.spiel('klebt'); break;
        case 'wand': this.ton.spiel('wand'); break;
        case 'los': this.ton.spiel('los'); this.hinweis(); break;
        case 'kapsel': this.ton.spiel('kapsel'); this.einmal('kapsel', '¡Atrapa la cápsula con la pala!'); break;
        case 'bonus': { const B = KX.BONI[e.art]; this.ton.spiel('bonus', { gut: e.gut }); if (!e.gut) this.schild(B.kurz, 'pech'); else this.einmal('b_' + e.art, B.kurz); break; }
        case 'netz': this.ton.spiel('netz'); break;
        case 'schuss': this.ton.spiel('schuss'); break;
        case 'kugelweg': this.ton.spiel('kugelweg'); if (e.leben === 1) this.schild('¡Última bola!', 'pech'); this.hinweis(); break;
        case 'boss': this.ton.spiel('boss'); break;
        case 'phase': this.ton.spiel('phase'); this.schild(e.phase === 2 ? (e.typ === 'frost' ? '¡La coraza vuelve a crecer!' : '¡El corazón se enfurece!') : '¡Última ronda!'); break;
        case 'tropfen': this.ton.spiel('tropfen'); break;
        case 'bossweg': this.ton.spiel('bossweg'); break;
        case 'sieg': case 'aus': this.ton.spiel(e.a === 'sieg' && e.sieg ? (p.boss ? 'sieg' : 'sieg') : 'aus'); setTimeout(() => this.ende(), p.boss ? 1700 : 900); break;
      }
    }
    p.ev.length = 0;
  }
  /* Zähler fürs Schatzbuch (Summe oder Bestwert) */
  zaehl(k, n, max) { const z = this.d.z; z[k] = max ? Math.max(z[k] || 0, n) : (z[k] || 0) + n; }
  /* ───── Anzeige ───── */
  hud() {
    const p = this.p; if (!p) return; const lv = p.lv;
    let titel, unter, anteil, art = '';
    if (lv.art === 'boss') { titel = 'Jefe'; unter = '❤ ' + Math.max(0, p.boss.hp) + ' / ' + p.boss.max; anteil = p.boss.hp / p.boss.max; art = 'boss'; }
    else if (lv.art === 'schatz') { titel = 'Tesoro'; unter = '⏳ ' + KX.uhr(p.rest); anteil = p.rest / lv.zeit; art = 'schatz'; }
    else if (lv.endlos) { const r = p.endlos.reihen; titel = 'Torre sin fin'; unter = '🏰 ' + r + (r === 1 ? ' fila' : ' filas') + (this.d.endlos ? ' · Récord ' + this.d.endlos : ''); anteil = (r % 10) / 10; }
    else if (lv.tag || lv.eigen) { const n = p.startN || 1, rest = p.breakbar(); titel = lv.eigen ? 'Mi nivel' : 'Cristal del día'; unter = (n - rest) + ' / ' + n; anteil = (n - rest) / n; }
    else { const alle = this.alle || (this.alle = {}); const n = alle[p.lv.id + ':' + p.steine.length] || (alle[p.lv.id + ':' + p.steine.length] = p.steine.filter(s => s.t !== 'g').length); const rest = p.breakbar(); titel = 'Nivel ' + lv.n; unter = (n - rest) + ' / ' + n; anteil = (n - rest) / Math.max(1, n); }
    const kugeln = lv.art === 'schatz' ? -1 : p.leben;
    const spl = Math.floor(this.d.splitter + p.splitter);
    const k = titel + '|' + unter + '|' + Math.round(anteil * 200) + '|' + kugeln + '|' + zahl(spl) + '|' + art;
    if (k !== this.hudAlt) {
      this.hudAlt = k; const t = this.q('.kx-titel'); t.className = 'kx-titel kx-glas ' + art;
      this.q('.kx-tz b').textContent = titel; this.q('.kx-balken span').textContent = unter; this.q('.kx-balken i').style.width = Math.round(klemm(anteil, 0, 1) * 100) + '%';
      this.q('.kx-kugeln').innerHTML = kugeln < 0 ? '' : Array.from({ length: Math.max(3, kugeln) }, (_, i) => '<i' + (i < kugeln ? '' : ' class="weg"') + '></i>').join('');
      this.q('.kx-spl').textContent = '◆ ' + zahl(spl);
    }
    /* laufende Bonusteile als kleine Uhren am Rand */
    const eff = Object.keys(p.eff).filter(a => p.eff[a].t != null), ek = eff.join(',') + (p.netz ? ',netz' : '');
    if (ek !== this.effAlt) {
      this.effAlt = ek; const el = this.q('.kx-eff');
      el.innerHTML = eff.concat(p.netz ? ['netz'] : []).map(a => '<div class="kx-chip" data-e="' + a + '" style="--kc:' + (KX.BONI[a].gut ? '#ffc23d' : '#e3283c') + ';--p:100"><img alt="" src="' + this.ikonUrl(a) + '"></div>').join('');
    }
    const mx = this.effMx || (this.effMx = {});
    for (const a of Object.keys(mx)) if (!p.eff[a] || p.eff[a].t == null) delete mx[a];
    for (const c of this.q('.kx-eff').children) { const a = c.getAttribute('data-e'), e = p.eff[a]; if (e && e.t != null) { if (!mx[a] || e.t > mx[a]) mx[a] = e.t; c.style.setProperty('--p', Math.round(klemm(e.t / mx[a], 0, 1) * 100)); } }
    /* Spezialschlag-Knopf: lädt sich mit jedem Treffer, leuchtet, wenn er voll ist */
    const zeigS = p.laeuft && !p.schatz && !p.fertig, S = KX.SPEZIAL[p.spezial], sk = zeigS ? Math.floor(p.ladung) + '|' + p.spezial : '';
    if (sk !== this.spezAlt) {
      this.spezAlt = sk; const b = this.q('.kx-spez'); b.hidden = !zeigS;
      if (zeigS) { b.style.setProperty('--p', Math.floor(p.ladung)); b.classList.toggle('voll', p.ladung >= 100); b.querySelector('.e').textContent = S.sym; b.querySelector('.w').textContent = S.name; b.title = S.name + ': ' + S.text; }
    }
    /* Kombo: ab drei Treffern am Stück */
    const kk = p.kombi >= 3 && !p.fertig ? p.kombi + (p.glut ? 'g' : '') : '';
    if (kk !== this.komboAlt) { this.komboAlt = kk; const k = this.q('.kx-kombo'); k.hidden = !kk; if (kk) { k.textContent = (p.glut ? '🔥 Brasa · ' : '🔥 ') + 'Logra un combo ×' + p.kombi; k.classList.toggle('glut', !!p.glut); } }
    /* Aufträge: rechts, mit Stand – vor dem Start als Karte unten */
    const A = p.auftr, zeigA = A.length && p.laeuft && !p.fertig;
    const ak = zeigA ? A.map(a => (a.fertig ? 'f' : a.weg ? 'w' : '') + p.auftrWert(a)).join('|') : '';
    if (ak !== this.apAlt) {
      this.apAlt = ak; const el = this.q('.kx-auftr');
      el.innerHTML = !zeigA ? '' : A.map(a => { const T0 = KX.AUFTRAG[a.art], w = p.auftrWert(a); let st;
        if (T0.minus) st = a.weg ? '✗' : '✓'; else st = a.fertig ? '✓' : T0.kurz(w, a.n).replace(/^×/, '');
        return '<div class="kx-ap kx-glas' + (a.fertig ? ' ok' : '') + (a.weg ? ' weg' : '') + '"><span class="s">' + T0.sym + '</span>' + esc(AWORT[a.art]) + ' <em>' + esc(st) + '</em></div>'; }).join('');
      /* Platz für die Meldungen: zwischen den Anzeigen links und rechts (hochkant) bzw. unter den Aufträgen (quer) – nie mitten aufs Feld */
      const ae = this.q('.kx-auftr'), ee = this.q('.kx-eff');
      this.w.style.setProperty('--kxar', (ae.offsetWidth ? ae.offsetWidth + 8 : 0) + 'px');
      this.w.style.setProperty('--kxah', (ae.offsetHeight ? ae.offsetHeight + 8 : 0) + 'px');
      this.w.style.setProperty('--kxel', (ee.offsetWidth ? Math.max(ee.offsetWidth, 52) + 8 : 60) + 'px');
    }
    /* Tönung am Rand: Zeitlupe (blau), Goldrausch (gold), Endspurt */
    const tk = this.spurtAn ? 'sp' : p.eff.zeitlupe ? 'zl' : p.eff.gold ? 'gold' : '';
    if (tk !== this.tintAlt) { this.tintAlt = tk; this.q('.kx-tint').className = 'kx-tint' + (tk ? ' ' + tk : ''); }
  }
  ikonUrl(a) { const m = this.ikU || (this.ikU = {}); return m[a] || (m[a] = KX.ikon(a).toDataURL()); }
  hinweis() {
    const el = this.q('.kx-hin'), p = this.p; if (!p) { el.hidden = true; this.q('.kx-sauftr').hidden = true; return; }
    const klebt = p.kugeln.some(b => b.klebt != null), erst = !p.laeuft;
    const karte = this.q('.kx-sauftr'), zeigK = klebt && erst && !p.schatz && p.auftr.length > 0 && !this.schaut && !this.wartet;
    karte.hidden = !zeigK;
    if (zeigK) karte.innerHTML = '<b>🧩 Tareas<span class="lang"> en este nivel</span></b>' + p.auftr.map(a => { const T0 = KX.AUFTRAG[a.art]; return '<div><span>' + T0.sym + '</span>' + esc(T0.text(a.n)) + '</div>'; }).join('');
    if (this.schaut) { el.innerHTML = '👀 Mirar<small>Suelta y el juego sigue</small>'; el.hidden = false; return; }
    if (this.wartet) { el.innerHTML = '👆 Toca para seguir'; el.hidden = false; return; }
    if (klebt && erst && !p.schatz) { el.innerHTML = '👆 Toca: ¡lanza la bola!' + (this.d.gespielt <= 3 ? '<small>Arrastra con el dedo y la pala te sigue</small>' : ''); el.hidden = false; return; }
    el.hidden = true;
  }
  /* nur beim ersten Mal erklären – danach reicht der Ton */
  einmal(k, text, art) { const N = this.d.neu; if (N['s_' + k]) return; N['s_' + k] = 1; this.schild(text, art); }
  schild(text, art) {
    const box = this.q('.kx-schilder'); while (box.children.length > 1) box.firstChild.remove();
    const s = document.createElement('div'); s.className = 'kx-schild' + (art ? ' ' + art : ''); s.textContent = text; box.appendChild(s); setTimeout(() => s.remove(), 1600);
  }
  banner(gross, klein) { const old = this.q('.kx-banner'); if (old) old.remove(); const b = document.createElement('div'); b.className = 'kx-banner'; b.innerHTML = '<b>' + esc(gross) + '</b><span>' + esc(klein) + '</span>'; this.w.appendChild(b); setTimeout(() => b.remove(), 2000); }
  meldung(text) { const m = document.createElement('div'); m.className = 'kx-meld kx-glas'; m.textContent = text; this.w.appendChild(m); setTimeout(() => m.remove(), 4300); }

  /* ───── Pause ───── */
  pause() {
    if (!this.p || this.p.fertig || this.offen() || (this.sb && this.sb.offen())) return;
    this.pausiert = true; this.ton.musik(false);
    this.dialog('<div class="kx-gr">⏸️</div><h2>Pausa</h2><p class="kx-unter">' + esc(this.levelName(this.id)) + '</p>' + this.auftrListe(this.p, false), [
      ['▶', 'Continuar', () => this.weiterNachPause(true)],
      ['↻', 'Reiniciar nivel', () => this.spiele(this.id), 1],
      ['🗺️', 'Mapa', () => this.karte(), 1],
      ['⚙️', 'Ajustes', () => this.einstellungen(true), 1],
    ], () => this.weiterNachPause(true));
  }
  weiterNachPause(ausDialog) {
    this.schliesseAlles(); this.w.classList.remove('kx-ruhe');
    if (ausDialog && this.p && this.p.laeuft && !this.p.fertig) { this.pausiert = false; this.wartet = true; this.hinweis(); this.takt(); return; }
    this.pausiert = false; this.wartet = false; this.hinweis(); this.ton.musik(true); this.takt();
  }
  levelName(id) { if (id === 'b') return '🧱 ' + (this.eigenLv ? this.eigenLv.name : 'Mi nivel'); const lv = KX.info(id); return lv.art === 'schatz' || lv.tag || lv.endlos ? lv.name : lv.art === 'boss' ? 'Jefe · ' + lv.name : 'Nivel ' + lv.n + ' · ' + lv.name; }
  /* Aufträge als Liste (Pause: mit Stand; Ende: geschafft oder nicht, neue Kartenstücke) */
  auftrListe(p, ende, neuI) {
    if (!p || !p.auftr.length) return '';
    return '<div class="kx-alist">' + p.auftr.map((a, i) => {
      const T0 = KX.AUFTRAG[a.art], w = p.auftrWert(a), ok = ende ? !!(p.fertig && p.fertig.auftr[i]) : a.fertig || (T0.minus && !a.weg);
      const r = ende ? (ok ? '✓' + (neuI && neuI.indexOf(i) >= 0 ? ' +🧩' : '') : '✗') : a.weg ? '✗' : a.fertig ? '✓' : T0.minus ? '…' : T0.kurz(w, a.n).replace(/^×/, '');
      return '<div class="' + (ok && (ende || a.fertig) ? 'ok' : a.weg || (ende && !ok) ? 'weg' : '') + '"><span class="s">' + T0.sym + '</span><span class="t">' + esc(T0.text(a.n)) + '</span><span class="r">' + esc(r) + '</span></div>';
    }).join('') + '</div>';
  }
  /* geschaffte Aufträge → Kartenstücke (jeder Auftrag eines Levels zählt nur einmal) → Relikt der Welt */
  auftrStuecke(p, id) {
    const f = p.fertig, alt = this.d.auftr[id] || 0; let m = alt; const neuI = [];
    f.auftr.forEach((ok, i) => { if (ok) { this.zaehl('auftr', 1); if (!(m & (1 << i))) { m |= 1 << i; neuI.push(i); } } });
    this.d.auftr[id] = m;
    const WD = KX.welt(p.lv.welt || KX.weltNr(p.lv.n)), ri = (WD.nr - 1) % KX.RELIKTE.length, R = KX.RELIKTE[ri];
    let neuRel = false, extra = 0;
    if (neuI.length) {
      if (this.d.rel.indexOf(ri) >= 0) { extra = Math.round(neuI.length * 30 * KX.splitterWert(p.lv.n, this.d.werk)); this.d.splitter += extra; this.d.gesamt += extra; }
      else { this.d.stk[ri] = Math.min(KX.STUECKE, (this.d.stk[ri] || 0) + neuI.length); if (this.d.stk[ri] >= KX.STUECKE) { this.d.rel.push(ri); neuRel = true; if (this.d.relAn.length < 3) this.d.relAn.push(ri); } }
    }
    const hat = this.d.rel.indexOf(ri) >= 0, n = this.d.stk[ri] || 0;
    const rel = '<div class="kx-rel"><span class="s">' + R.sym + '</span><div style="flex:1;min-width:0">' + (neuRel ? '🎉 Nueva reliquia: <b>' + esc(R.name) + '</b> – ' + esc(R.text) : hat ? esc(R.name) + ' ya es tuya' + (extra ? ' · Piezas → fragmentos: +◆ ' + zahl(extra) : '') : '🧩 ' + n + ' / ' + KX.STUECKE + ' piezas para <b>' + esc(R.name) + '</b>') + (hat && !neuRel ? '' : '<i><u style="width:' + Math.round(n / KX.STUECKE * 100) + '%"></u></i>') + '</div></div>';
    return { neuI, rel: p.auftr.length ? rel : '' };
  }

  /* ───── Fenster ───── */
  dialog(html, knoepfe, beimZu) {
    this.schliesseDialog(); const v = document.createElement('div'); v.className = 'kx-schleier';
    const k = document.createElement('div'); k.className = 'kx-dlg'; k.setAttribute('role', 'dialog'); k.innerHTML = html;
    const kn = document.createElement('div'); kn.className = 'kx-knoepfe';
    for (const [sym, text, fn, zweit] of knoepfe) { const b = document.createElement('button'); b.type = 'button'; b.className = 'kx-gb' + (zweit ? ' zwei' : ''); b.innerHTML = '<span class="e">' + sym + '</span><span>' + esc(text) + '</span>'; b.addEventListener('click', e => { e.stopPropagation(); this.ton.an(); this.ton.spiel('klick'); fn(); }); kn.appendChild(b); }
    k.appendChild(kn); v.appendChild(k); this.w.appendChild(v); this.dlgZu = beimZu || null;
    v.addEventListener('click', e => { if (e.target === v && this.dlgZu) { const f = this.dlgZu; f(); } });
    return k;
  }
  schliesseDialog() { const v = this.q('.kx-schleier'); if (v) v.remove(); this.dlgZu = null; }
  schliesseAlles() { this.schliesseDialog(); for (const s of this.w.querySelectorAll('.kx-seite')) s.remove(); if (window.SpielStand) SpielStand.zu(); }
  erklaere(art, weiter) {
    const N = NEU[art]; this.pausiert = true;
    this.dialog('<div class="kx-gr">' + N[0] + '</div><h2>' + esc(N[1]) + '</h2><p>' + esc(N[2]) + '</p>', [['👍', '¡Entendido, vamos!', () => { this.d.neu[art] = 1; this.sichere(); this.schliesseDialog(); weiter(); }]]);
  }

  /* ───── Level-Ende ───── */
  ende() {
    const p = this.p; if (!p || !p.fertig || this.tot) return; const f = p.fertig, lv = p.lv, id = this.id;
    this.pausiert = true; this.ton.musik(false);
    this.d.splitter += f.splitter; this.d.gesamt += f.splitter; this.zaehl('kombo', f.kombiMax || 0, true);
    if (this.opts.onNext) try { this.opts.onNext(); } catch (e) { /* egal */ }
    if (lv.eigen) { this.endeEigen(p, f); return; }
    if (lv.endlos) { this.endeEndlos(p, f); return; }
    if (lv.tag) { this.endeTag(p, f, id); return; }
    if (lv.art === 'schatz') {
      const alt = this.d.schatz[id] || 0; if (f.splitter > alt) this.d.schatz[id] = f.splitter; this.sichere();
      const naechst = Math.min(KX.LETZTES, lv.n + 1);
      this.dialog('<div class="kx-gr">🎁</div><h2>' + (f.alle ? '¡Todo recogido!' : '¡Se acabó el tiempo!') + '</h2><p class="kx-unter">' + esc(lv.name) + '</p>' +
        '<div class="kx-zahlen" style="grid-template-columns:1fr 1fr"><div><b>◆ ' + zahl(f.splitter) + '</b><small>Fragmentos</small></div><div><b>' + zahl(this.d.schatz[id]) + '</b><small>tu récord</small></div></div>',
        [['▶', 'Siguiente – ' + (naechst % 10 === 0 ? 'Jefe' : 'Nivel ' + naechst), () => this.spiele(naechst)], ['🗺️', 'Mapa', () => this.karte(), 1]]);
      this.vorbauen(naechst);
      return;
    }
    if (!f.sieg) {
      this.d.fehl[id] = (this.d.fehl[id] || 0) + 1; this.sichere();
      const n = p.steine.filter(s => s.t !== 'g' && !s.ring).length, weg = n - p.breakbar();
      const hilfe = this.d.fehl[id] >= 2 ? '<p class="kx-tipp">Pequeña ayuda: en el próximo intento tendrás una pala más ancha.</p>' : '';
      this.dialog('<div class="kx-gr">💫</div><h2>¡Sin bolas!</h2><p class="kx-unter">' + esc(this.levelName(id)) + '</p>' +
        (lv.art === 'boss' ? '<p>' + esc(lv.name) + ' aún tiene ' + p.boss.hp + ' de ' + p.boss.max + ' puntos de vida. ¡Casi!</p>' : '<p>Has destruido ' + weg + ' de ' + n + ' piedras.</p>') +
        '<p>◆ ' + zahl(f.splitter) + ' fragmentos son tuyos.</p>' + hilfe,
        [['↻', 'Reintentar', () => this.spiele(id)], ['🗺️', 'Mapa', () => this.karte(), 1]]);
      return;
    }
    /* geschafft */
    const altS = this.d.lvl[id] || 0, neuRekord = !this.d.zeit[id] || f.zeit < this.d.zeit[id];
    this.d.lvl[id] = Math.max(altS, f.sterne); if (neuRekord) this.d.zeit[id] = Math.round(f.zeit);
    delete this.d.fehl[id];
    const WD = KX.welt(lv.welt || KX.weltNr(lv.n));
    let neuerLook = null;
    if (lv.art === 'boss' && WD.look && this.d.looks.indexOf(WD.look) < 0) { this.d.looks.push(WD.look); neuerLook = KX.LOOKS[WD.look]; }
    const altBis = this.d.bis; this.d.bis = Math.max(this.d.bis, Math.min(KX.LETZTES, lv.n + 1)); this.sichere();
    const frisch = []; for (const k of Object.keys(KX.SPEZIAL)) { const S = KX.SPEZIAL[k]; if (S.ab > altBis && S.ab <= this.d.bis) frisch.push(S.sym + ' Nuevo golpe especial: <b>' + esc(S.name) + '</b>'); }
    for (const k of KX.KUGEL_BASIS) { const K = KX.KUGELN[k]; if (K.ab > altBis && K.ab <= this.d.bis) frisch.push('🔮 Nueva bola: <b>' + esc(K.name) + '</b>' + (KX.KUGEL_BASIS.filter(b => KX.KUGELN[b].ab <= this.d.bis).length === 2 ? ' – ¡ya puedes fusionar!' : '')); }
    const tipp = f.sterne >= 3 ? '' : f.sterne === 2 ? 'Para la tercera estrella: sin perder bolas en menos de ' + KX.uhr(lv.par) + '.' : 'Para más estrellas: no pierdas ninguna bola' + (lv.par ? ' – y para la tercera, en menos de ' + KX.uhr(lv.par) : '') + '.';
    const schatz = KX.schatzNach(lv.n), schatzNeu = schatz && this.d.schatz[schatz] == null, NW = KX.welt(WD.nr + 1);
    const k = [];
    if (lv.art === 'boss') k.push(['▶', 'Siguiente – Mundo ' + NW.nr, () => this.spiele(lv.n + 1)]);
    else if (schatzNeu) k.push(['🎁', 'A la cámara del tesoro', () => this.spiele(schatz)]);
    else k.push(['▶', 'Siguiente – ' + ((lv.n + 1) % 10 === 0 ? 'Jefe' : 'Nivel ' + (lv.n + 1)), () => this.spiele(lv.n + 1)]);
    k.push(['↻', 'Otra vez', () => this.spiele(id), 1]);
    k.push(['🗺️', 'Mapa', () => this.karte(), 1]);
    const kopf = lv.art === 'boss' ? '<div class="kx-gr">👑</div><h2>¡Victoria!</h2><p class="kx-unter">' + esc(lv.name) + ' queda derrotado.</p>' : '<h2>¡Superado!</h2><p class="kx-unter">' + esc(this.levelName(id)) + '</p>';
    const extra = (lv.art === 'boss' ? (neuerLook ? '<p class="kx-tipp">🎉 Nuevo en el Taller: <b>' + esc(neuerLook.name) + '</b>!</p>' : '') + '<p class="kx-tipp">' + NW.sym + ' Nuevo mundo abierto: <b>' + esc(NW.name) + '</b></p>' : '') +
      (frisch.length ? '<p class="kx-tipp">' + frisch.join('<br>') + ' – en el Taller</p>' : '');
    this.vorbauen(schatzNeu ? schatz : lv.n + 1);
    const AS = this.auftrStuecke(p, id); this.sichere();
    const dlg = this.dialog(kopf + '<div class="kx-sterne"><i>' + GROSSSTERN + '</i><i>' + GROSSSTERN + '</i><i>' + GROSSSTERN + '</i></div>' +
      '<div class="kx-zahlen"><div><b>' + KX.uhr(f.zeit) + '</b><small>' + (neuRekord ? 'nuevo récord' : 'Tiempo') + '</small></div><div><b>' + f.verloren + '</b><small>bolas perdidas</small></div><div><b>◆ ' + zahl(f.splitter) + '</b><small>' + (f.restBonus ? 'con 💛 +' + zahl(f.restBonus) : 'Fragmentos') + '</small></div></div>' +
      this.auftrListe(p, true, AS.neuI) + AS.rel +
      (tipp && !p.auftr.length ? '<p class="kx-tipp">' + esc(tipp) + '</p>' : '') + extra, k);
    const st = dlg.querySelectorAll('.kx-sterne i');
    for (let i = 0; i < f.sterne; i++) setTimeout(() => { if (st[i]) { st[i].classList.add('an'); this.ton.spiel('stern', { n: i + 1 }); } }, 350 + i * 330);
  }
  /* eigenes Level aus dem Baukasten: Bestzeit, nochmal, weiter bauen (keine Splitter – nur zum Spaß und Teilen) */
  endeEigen(p, f) {
    const lv = p.lv, E = this.eigenSlot != null ? this.d.eigen[this.eigenSlot] : null; let rek = false;
    if (f.sieg && E && (!E.best || f.zeit < E.best)) { E.best = Math.round(f.zeit); rek = true; }
    this.sichere();
    const k = [['↻', 'Otra vez', () => this.spiele('b')]];
    if (E) k.push(['✏️', 'Seguir construyendo', () => this.bkEditor(this.eigenSlot), 1]);
    k.push(['🏠', 'Inicio', () => { this.spiele(this.d.bis, true); this.startbild(); }, 1]);
    this.dialog('<div class="kx-gr">' + (f.sieg ? '🧱' : '💫') + '</div><h2>' + (f.sieg ? '¡Superado!' : '¡Sin bolas!') + '</h2><p class="kx-unter">' + esc(lv.name) + '</p>' +
      (f.sieg ? '<div class="kx-zahlen" style="grid-template-columns:1fr 1fr"><div><b>' + KX.uhr(f.zeit) + '</b><small>' + (rek ? 'nuevo récord' : 'Tiempo') + '</small></div><div><b>' + f.verloren + '</b><small>bolas perdidas</small></div></div>' : '<p>Quedan ' + p.breakbar() + ' piedras. Inténtalo otra vez o haz el nivel un poco más fácil.</p>') +
      '<p class="kx-tipp">Los niveles propios son para divertirse y compartir; no dan fragmentos.</p>', k);
  }
  /* Endlos-Turm: Rekord und Reihen */
  endeEndlos(p, f) {
    const alt = this.d.endlos, neu = f.reihen > alt; if (neu) this.d.endlos = f.reihen; this.zaehl('turm', f.reihen, true); this.sichere();
    const warum = p.leben <= 0 ? 'Sin bolas' : 'El muro llegó a la línea';
    this.dialog('<div class="kx-gr">' + (neu ? '🏆' : '♾️') + '</div><h2>' + (neu ? '¡Nuevo récord!' : f.reihen + ' filas!') + '</h2><p class="kx-unter">Torre sin fin · ' + warum + '</p>' +
      '<div class="kx-zahlen"><div><b>' + f.reihen + '</b><small>Filas</small></div><div><b>' + this.d.endlos + '</b><small>Récord</small></div><div><b>◆ ' + zahl(f.splitter) + '</b><small>Fragmentos</small></div></div>' +
      (neu || !alt ? '' : '<p class="kx-tipp">¡Faltan ' + (alt - f.reihen + 1) + ' filas para tu récord!</p>'),
      [['↻', 'Otra vez', () => this.spiele('e')], ['🏠', 'Inicio', () => { this.spiele(this.d.bis, true); this.startbild(); }, 1]]);
  }
  /* Kristall des Tages: einmal am Tag ein Bonus, Serie für Tage hintereinander */
  endeTag(p, f, id) {
    const name = KX.info(id).name.replace('Cristal del día · ', '');
    const knoepfe = [['🏠', 'Inicio', () => { this.spiele(this.d.bis, true); this.startbild(); }], ['↻', 'Otra vez', () => this.spiele(id), 1]];
    if (!f.sieg) {
      this.sichere();
      this.dialog('<div class="kx-gr">💫</div><h2>¡Por poco!</h2><p class="kx-unter">Cristal del día · ' + esc(name) + '</p><p>◆ ' + zahl(f.splitter) + ' fragmentos son tuyos. ¡Inténtalo de nuevo ya!</p>', [knoepfe[1], knoepfe[0]]);
      return;
    }
    const T = this.d.tag, erst = !T.erledigt[id]; let bonus = 0;
    if (erst) {
      const gestern = KX.tagHeute(new Date(Date.now() - 864e5));
      T.serie = T.letzt === gestern ? T.serie + 1 : 1; T.letzt = id; T.erledigt = {}; T.erledigt[id] = 1;
      bonus = Math.round(KX.splitterWert(Math.max(this.d.bis, 21), this.d.werk) * (60 + Math.min(10, T.serie - 1) * 12));
      this.d.splitter += bonus; this.d.gesamt += bonus; this.zaehl('tage', 1);
    }
    this.sichere();
    this.dialog('<div class="kx-gr">📅</div><h2>¡Superado!</h2><p class="kx-unter">Cristal del día · ' + esc(name) + '</p>' +
      '<div class="kx-zahlen"><div><b>' + KX.uhr(f.zeit) + '</b><small>Tiempo</small></div><div><b>🔥 ' + T.serie + '</b><small>' + (T.serie === 1 ? 'día seguido' : 'días seguidos') + '</small></div><div><b>◆ ' + zahl(f.splitter + bonus) + '</b><small>Fragmentos</small></div></div>' +
      '<p class="kx-tipp">' + (erst ? '🎁 Bonus del día: +◆ ' + zahl(bonus) + '. Mañana te espera un cristal nuevo: ¡tu racha seguirá creciendo!' : 'Ya tienes el bonus de hoy. ¡Mañana habrá un cristal nuevo!') + '</p>', knoepfe);
  }
  /* das nächste Level schon mal bauen und probespielen lassen, während der Dialog offen ist */
  vorbauen(id) { setTimeout(() => { if (!this.tot) try { KX.level(id); } catch (e) { /* egal */ } }, 1500); }

  /* ───── Startbild ───── */
  startbild() {
    if (!window.SpielStartbild) return; if (this.sb && this.sb.offen()) return;
    this.pausiert = true; this.ton.musik(false); this.hinweis(); this.w.classList.add('kx-ruhe');
    const laeuft = this.p && this.p.laeuft && !this.p.fertig, bk = KX.besterKauf(this.d.werk, this.d.splitter);
    const ziel = laeuft ? this.id : this.d.bis, tag = KX.tagHeute(), tagZu = this.d.bis < TAG_AB, endZu = this.d.bis < ENDLOS_AB, buch = this.buchOffen();
    this.sb = SpielStartbild.zeige(this.w, {
      klasse: 'sb-kristall', hintergrund: 'demo', z: 30,
      welt: { a: '#c06a1a', b: '#2a0f06', c: '#ffd27a', h: '#ffe9c4', g: ['#fff1b8', '#ffb52e'], l: ['#ffe08a', '#f0a020', '#b06a08'] },
      titel: 'Rompe|cristales'.split('|'), titelGroesse: [46, 64], figurHtml: EDELSTEIN, unter: 'Rompe las gemas con la bola dorada',
      deko: ['💎', '✨'], heim: this.opts.heim,
      pillen: [{ sym: '◆', wert: zahl(this.d.splitter), titel: 'Fragmentos' }, { sym: '⭐', wert: String(this.sterneZahl()), titel: 'Estrellas' }],
      haupt: { text: laeuft ? 'Continuar' : 'Jugar', unter: this.levelName(ziel), fn: () => { if (laeuft) this.weiterNachPause(true); else this.spiele(ziel); } },
      kacheln: [
        { sym: '🗺️', text: 'Mapa', unter: 'Elige cualquier nivel', farbe: ['#ffd36a', '#e8901a', '#a85a08'], fn: () => this.karte(true) },
        { sym: '🔨', text: 'Taller', unter: bk && bk.geht ? '¡Puedes mejorar!' : 'Mejoras, bolas, reliquias', punkt: !!(bk && bk.geht), farbe: ['#7fd8ff', '#2a9ad0', '#105a80'], fn: () => this.werkstatt(true) },
        { sym: '📅', text: 'Cristal del día', unter: tagZu ? '🔒 desde el nivel ' + TAG_AB : this.d.tag.erledigt[tag] ? '✓ Hecho hoy · 🔥 ' + this.d.tag.serie : 'Hoy: ' + KX.TAG_ARTEN[KX.tagArt(tag)].name, punkt: !tagZu && !this.d.tag.erledigt[tag], farbe: ['#ffb0c8', '#e8508a', '#a01e52'],
          fn: () => { if (tagZu) { this.ton.spiel('gold'); this.meldung('El Cristal del día se abre tras el nivel ' + (TAG_AB - 1) + '.'); return; } this.spiele(tag); } },
        { sym: '♾️', text: 'Torre sin fin', unter: endZu ? '🔒 desde el nivel ' + ENDLOS_AB : this.d.endlos ? 'Récord: ' + this.d.endlos + ' filas' : 'Sube sin límite', farbe: ['#9ef0c0', '#2ab878', '#0e6a40'],
          fn: () => { if (endZu) { this.ton.spiel('gold'); this.meldung('La Torre sin fin se abre tras el nivel ' + (ENDLOS_AB - 1) + '.'); return; } this.spiele('e'); } },
        { sym: '📖', text: 'Libro del tesoro', unter: buch ? '🎁 ' + buch + (buch === 1 ? ' recompensa' : ' recompensas') + ' para recoger' : 'Gana fragmentos', punkt: buch > 0, farbe: ['#ffe28a', '#d9a21a', '#8a5a04'], fn: () => this.schatzbuch(true) },
        { sym: '🧱', text: 'Constructor', unter: this.d.eigen.length ? this.d.eigen.length + (this.d.eigen.length === 1 ? ' nivel propio' : ' niveles propios') : 'Crea tus propios niveles', farbe: ['#ffc0a0', '#e86a3a', '#a03a10'], fn: () => this.baukasten(true) },
        { sym: '⚙️', text: 'Ajustes', unter: 'Sonido, velocidad, reiniciar', farbe: ['#e0c8ff', '#9a6ae0', '#5a2aa0'], fn: () => this.einstellungen(false, true) },
      ],
    });
  }
  zumStart() { if (this.p && !this.p.fertig && this.p.laeuft) this.pausiert = true; this.schliesseAlles(); this.startbild(); }

  /* ───── Seiten ───── */
  seite(titel, zurueck) {
    this.schliesseDialog(); for (const s of this.w.querySelectorAll('.kx-seite')) s.remove();
    const s = document.createElement('div'); s.className = 'kx-seite';
    s.innerHTML = '<div class="kx-skopf"><h2>' + esc(titel) + '</h2><button type="button" class="kx-zu">✕ Volver</button></div><div class="kx-sinnen"></div>';
    s.querySelector('.kx-zu').addEventListener('click', e => { e.stopPropagation(); this.ton.spiel('klick'); s.remove(); zurueck(); });
    s.zurueck = () => { s.remove(); zurueck(); };
    this.w.appendChild(s); return s.querySelector('.kx-sinnen');
  }
  zurueckZu(vonStart) { return () => { if (vonStart || !this.p || this.p.fertig || !this.p.laeuft) { if (this.p && this.p.fertig) this.spiele(this.d.bis, true); this.startbild(); } else this.pause(); }; }
  karte(vonStart, welt) {
    this.pausiert = true; this.ton.musik(false);
    const inn = this.seite('🗺️ Mapa', this.zurueckZu(vonStart || !this.p || this.p.fertig));
    const offen = id => { const S = KX.schatz(id); return S ? this.d.lvl[S.nach] != null || this.d.schatz[id] != null : id <= this.d.bis; };
    const maxW = KX.weltNr(this.d.bis), w = klemm(welt || (this.p && !this.p.fertig && this.weltNr) || maxW, 1, maxW + 1), WD = KX.welt(w), farben = SEITE[WD.thema] || SEITE.bernstein;
    inn.parentNode.style.background = 'radial-gradient(ellipse at 50% 0%,' + farben[0] + ' 0%,' + farben[1] + ' 45%,' + farben[2] + ' 100%)';
    const ids = WEG(w); let sterne = 0; for (const id of ids) if (typeof id === 'number') sterne += this.d.lvl[id] || 0;
    const breite = 100, schritt = 112, oben = 40, n = ids.length, hoehe = oben + n * schritt + 30;
    const X = [0.5, 0.74, 0.6, 0.3, 0.24, 0.46, 0.72, 0.62, 0.34, 0.26, 0.5, 0.72, 0.5];
    const pos = ids.map((id, i) => ({ id, x: X[i] * breite, y: hoehe - 50 - i * schritt }));
    let html = '<div class="kx-weltwahl"><button type="button" data-w="' + (w - 1) + '"' + (w <= 1 ? ' disabled' : '') + ' aria-label="Mundo anterior">◀</button><div class="kx-glas"><b>' + WD.sym + ' ' + esc(WD.name) + '</b><span>Mundo ' + w + ' · ⭐ ' + sterne + ' de 30 · ' + (this.d.rel.indexOf((w - 1) % KX.RELIKTE.length) >= 0 ? KX.RELIKTE[(w - 1) % KX.RELIKTE.length].sym + ' Reliquia ✓' : '🧩 ' + (this.d.stk[(w - 1) % KX.RELIKTE.length] || 0) + '/' + KX.STUECKE) + '</span></div><button type="button" data-w="' + (w + 1) + '"' + (w > maxW ? ' disabled' : '') + ' aria-label="Mundo siguiente">▶</button></div>';
    if (w > maxW) html += '<div class="kx-weltkarte"><b>🔒 Aún cerrado</b><span>' + esc(BESIEG(KX.welt(maxW).bossName, true)) + ' al final del Mundo ' + maxW + ' – y se abrirá ' + esc(WD.name) + '.</span></div>';
    html += '<div class="kx-weg" style="height:' + hoehe + 'px"><svg class="kx-pfad" viewBox="0 0 ' + breite + ' ' + hoehe + '" preserveAspectRatio="none"><path vector-effect="non-scaling-stroke" d="' + pos.map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' ') + '" fill="none" stroke="rgba(255,210,120,.55)" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 14"/></svg>';
    let jetzt = null; for (const q of pos) if (typeof q.id === 'number' && q.id === this.d.bis) jetzt = q;
    for (const q of pos) {
      const auf = offen(q.id), schatz = typeof q.id === 'string', boss = !schatz && q.id % 10 === 0, st = this.d.lvl[q.id] || 0;
      const kl = 'kx-punkt' + (schatz ? ' schatz' : '') + (boss ? ' boss' : '') + (auf ? '' : ' zu') + (q === jetzt ? ' jetzt' : '');
      const inhalt = !auf ? '🔒' : schatz ? '🎁' : boss ? '👑' : q.id;
      const name = schatz ? 'Tesoro' : KX.info(q.id).name.replace(/^(Der|Die|Das) /, '');
      const st2 = schatz ? (this.d.schatz[q.id] != null ? '<span class="nm">◆ ' + zahl(this.d.schatz[q.id]) + '</span>' : '') : '<span class="st">' + [1, 2, 3].map(i => STERN(i <= st)).join('') + '</span>';
      html += '<button type="button" class="' + kl + '" data-l="' + q.id + '" style="left:' + q.x.toFixed(1) + '%;top:' + q.y.toFixed(1) + 'px"><span class="r">' + inhalt + '</span>' + (schatz ? st2 : st2 + '<span class="nm">' + esc(name) + '</span>') + '</button>';
    }
    html += '</div>';
    inn.innerHTML = '<div class="kx-schmal" style="max-width:460px">' + html + '</div>';
    inn.querySelectorAll('[data-w]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); this.ton.spiel('klick'); this.karte(vonStart, +b.getAttribute('data-w')); }));
    inn.querySelectorAll('.kx-punkt').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation(); const raw = b.getAttribute('data-l'), id = /^s/.test(raw) ? raw : +raw;
      if (!offen(id)) { this.ton.spiel('gold'); this.meldung(typeof id === 'string' ? 'Esta cámara del tesoro se abre tras el nivel ' + KX.schatz(id).nach + '.' : 'Supera primero el nivel ' + (id - 1) + ' y podrás continuar aquí.'); return; }
      this.ton.spiel('klick'); this.spiele(id);
    }));
    requestAnimationFrame(() => { const j = inn.querySelector('.kx-punkt.jetzt') || inn.querySelector('.kx-punkt:not(.zu)') || inn.querySelector('.kx-punkt'); if (j) inn.scrollTop = Math.max(0, j.offsetTop + j.offsetParent.offsetTop - inn.clientHeight * 0.55); });
  }
  werkstatt(vonStart) {
    this.pausiert = true; this.ton.musik(false);
    const inn = this.seite('🔨 Taller', this.zurueckZu(vonStart || !this.p || this.p.fertig));
    const male = () => {
      const bk = KX.besterKauf(this.d.werk, this.d.splitter), L0 = this.d.werk.muehle || 0;
      let h = '<div class="kx-geld kx-glas"><b>◆ ' + zahl(this.d.splitter) + '</b><span>Fragmentos<br>' + (L0 ? '⚙ Molino: +' + zahl(KX.muehle(L0)) + ' por minuto' : 'Fragmentos por cada piedra') + '</span></div>';
      for (const w of KX.WERK) {
        const L = this.d.werk[w.id] || 0, max = w.max && L >= w.max, k = KX.kosten(w, L), geht = !max && this.d.splitter >= k, best = bk && bk.w.id === w.id && !max;
        h += '<div class="kx-ware' + (best ? ' best' : '') + '">' + (best ? '<span class="band">💡 Mejor compra</span>' : '') + '<span class="ik">' + w.sym + '</span><div class="tx"><b>' + esc(w.name) + '</b><span>' + esc(w.text(L)) + '</span><em>' + (max ? 'al máximo' : 'Nivel ' + L + (w.max ? ' de ' + w.max : '') + ' → ' + esc(w.neu(L))) + '</em></div>' +
          '<button type="button" class="kx-gb' + (geht ? '' : ' zwei') + '" data-w="' + w.id + '"' + (max ? ' disabled' : '') + '>' + (max ? 'fertig' : '◆ ' + zahl(k) + (geht ? '<small>comprar</small>' : '<small>faltan ' + zahl(k - this.d.splitter) + '</small>')) + '</button></div>';
      }
      h += '<div class="kx-abs">Aspecto de la pala</div>';
      for (const id of Object.keys(KX.LOOKS)) {
        const Lk = KX.LOOKS[id], hat = this.d.looks.indexOf(id) >= 0, an = this.d.look === id;
        let von = 1; while (von <= KX.WELTZAHL && KX.welt(von).look !== id) von++;
        h += '<div class="kx-ware"><span class="ik">' + Lk.sym + '</span><div class="tx"><b>' + esc(Lk.name) + '</b><span>' + esc(hat ? Lk.text : BESIEG(KX.welt(von).bossName) + ' (nivel ' + von * 10 + '), y será tuyo') + '</span></div>' +
          '<button type="button" class="kx-gb' + (an ? '' : ' zwei') + '" data-look="' + id + '"' + (hat ? '' : ' disabled') + '>' + (an ? '✓ en uso' : hat ? 'elegir' : '🔒') + '</button></div>';
      }
      h += '<div class="kx-abs">⚡ Golpe especial</div>';
      for (const k of Object.keys(KX.SPEZIAL)) {
        const S = KX.SPEZIAL[k], frei = this.d.bis >= S.ab, an = this.d.spez === k;
        h += '<div class="kx-ware"><span class="ik">' + S.sym + '</span><div class="tx"><b>' + esc(S.name) + '</b><span>' + esc(S.text) + '</span>' + (frei ? '' : '<em>se abre en el nivel ' + S.ab + '</em>') + '</div>' +
          '<button type="button" class="kx-gb' + (an ? '' : ' zwei') + '" data-sp="' + k + '"' + (frei ? '' : ' disabled') + '>' + (an ? '✓ en uso' : frei ? 'elegir' : '🔒') + '</button></div>';
      }
      h += '<div class="kx-abs">🔮 Bolas: lleva una</div>';
      for (const id of ['kristall'].concat(KX.KUGEL_BASIS, this.d.fus)) {
        const K0 = KX.KUGELN[id], frei = !K0 || this.d.bis >= K0.ab, an = this.d.kugel === id;
        h += '<div class="kx-ware">' + KUG(id) + '<div class="tx"><b>' + esc(KX.kugelName(id)) + '</b><span>' + esc(KX.kugelText(id)) + '</span>' + (frei ? '' : '<em>se abre en el nivel ' + K0.ab + '</em>') + '</div>' +
          '<button type="button" class="kx-gb' + (an ? '' : ' zwei') + '" data-kug="' + id + '"' + (frei ? '' : ' disabled') + '>' + (an ? '✓ en uso' : frei ? 'elegir' : '🔒') + '</button></div>';
      }
      const freiB = KX.KUGEL_BASIS.filter(k => this.d.bis >= KX.KUGELN[k].ab);
      h += '<div class="kx-abs">⚗️ Fusionar bolas</div>';
      if (freiB.length < 2) h += '<div class="kx-ware"><span class="ik">⚗️</span><div class="tx"><b>Pronto: Fusionar</b><span>Cuando tengas dos bolas de colección (desde el nivel ' + KX.KUGELN[KX.KUGEL_BASIS[1]].ab + '), podrás fusionarlas aquí en una nueva con ambos poderes.</span></div></div>';
      else {
        const W2 = this.fusWahl = (this.fusWahl || []).filter(k => freiB.indexOf(k) >= 0).slice(-2);
        const fid = W2.length === 2 ? KX.fusId(W2[0], W2[1]) : null, hat = fid && this.d.fus.indexOf(fid) >= 0, fk = fid ? KX.fusKosten(fid, this.d.fus.length) : 0, fgeht = fid && !hat && this.d.splitter >= fk;
        h += '<div class="kx-ware kx-fus"><div class="reihe"><span class="platz">' + (W2[0] ? KUG(W2[0]) : '') + '</span>+<span class="platz">' + (W2[1] ? KUG(W2[1]) : '') + '</span>=<span class="platz">' + (fid ? KUG(fid) : '?') + '</span></div>' +
          '<div class="tx"><b>' + (fid ? esc(KX.kugelName(fid)) : 'Toca dos bolas') + '</b><span>' + (fid ? (hat ? 'Ya la tienes: elígela arriba, en las bolas.' : esc(KX.kugelText(fid))) : 'La nueva bola tiene ambos poderes, cada uno un 25 % más fuerte.') + '</span></div>' +
          '<div class="kx-fwahl">' + freiB.map(b => '<button type="button" data-fw="' + b + '" class="' + (W2.indexOf(b) >= 0 ? 'an' : '') + '">' + KUG(b) + esc(KX.KUGELN[b].teil) + '</button>').join('') + '</div>' +
          (fid && !hat ? '<button type="button" class="kx-gb' + (fgeht ? '' : ' zwei') + '" data-fus="' + fid + '"><span class="e">⚗️</span>Fusionar · ◆ ' + zahl(fk) + '</button>' + (fgeht ? '' : '<em style="text-align:center;font-style:normal;font-size:13px;font-weight:900;color:#b0600a">Te faltan ◆ ' + zahl(fk - this.d.splitter) + '</em>') : '') + '</div>';
      }
      h += '<div class="kx-abs">🧩 Reliquias: máximo 3 a la vez</div>';
      KX.RELIKTE.forEach((R, i) => {
        const hat = this.d.rel.indexOf(i) >= 0, an = this.d.relAn.indexOf(i) >= 0, n = this.d.stk[i] || 0, W0 = KX.welt(i + 1);
        h += '<div class="kx-ware"><span class="ik">' + R.sym + '</span><div class="tx"><b>' + esc(R.name) + '</b><span>' + esc(R.text) + '</span>' + (hat ? '' : '<em>🧩 ' + n + ' / ' + KX.STUECKE + ' – tareas en el Mundo ' + (i + 1) + ' (' + esc(W0.name) + ')</em>') + '</div>' +
          '<button type="button" class="kx-gb' + (an ? '' : ' zwei') + '" data-rel="' + i + '"' + (hat ? '' : ' disabled') + '>' + (an ? '✓ en uso' : hat ? 'anlegen' : '🔒') + '</button></div>';
      });
      inn.innerHTML = '<div class="kx-schmal">' + h + '</div>';
      inn.querySelectorAll('[data-kug]').forEach(b => b.addEventListener('click', e => {
        e.stopPropagation(); this.d.kugel = b.getAttribute('data-kug'); this.ton.spiel('kauf'); this.sichere();
        if (this.p && this.p.laeuft && !this.p.fertig) this.meldung('La nueva bola entra desde el próximo nivel.'); else this.W.setzeKugel(this.d.kugel);
        const top = inn.scrollTop; male(); inn.scrollTop = top;
      }));
      inn.querySelectorAll('[data-fw]').forEach(b => b.addEventListener('click', e => {
        e.stopPropagation(); const k = b.getAttribute('data-fw'), L = this.fusWahl || (this.fusWahl = []), j = L.indexOf(k);
        if (j >= 0) L.splice(j, 1); else { L.push(k); if (L.length > 2) L.shift(); } this.ton.spiel('klick'); const top = inn.scrollTop; male(); inn.scrollTop = top;
      }));
      inn.querySelectorAll('[data-fus]').forEach(b => b.addEventListener('click', e => {
        e.stopPropagation(); const id = b.getAttribute('data-fus'), k = KX.fusKosten(id, this.d.fus.length);
        if (this.d.fus.indexOf(id) >= 0) return;
        if (this.d.splitter < k) { this.ton.spiel('gold'); this.meldung('Aún faltan ◆ ' + zahl(k - this.d.splitter) + ' fragmentos. ¡Juega unos cuantos niveles!'); return; }
        this.d.splitter -= k; this.d.fus.push(id); this.d.kugel = id; this.fusWahl = []; this.ton.spiel('fusion'); this.sichere();
        if (!(this.p && this.p.laeuft && !this.p.fertig)) this.W.setzeKugel(id);
        this.meldung('⚗️ Nueva bola: ' + KX.kugelName(id) + ' – ¡ya está lista!'); const top = inn.scrollTop; male(); inn.scrollTop = top;
      }));
      inn.querySelectorAll('[data-sp]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const k = b.getAttribute('data-sp'); this.d.spez = k; if (this.p && !this.p.fertig) this.p.spezial = k; this.ton.spiel('kauf'); this.sichere(); const top = inn.scrollTop; male(); inn.scrollTop = top; }));
      inn.querySelectorAll('[data-rel]').forEach(b => b.addEventListener('click', e => {
        e.stopPropagation(); const i = +b.getAttribute('data-rel'), L = this.d.relAn, j = L.indexOf(i);
        if (j >= 0) L.splice(j, 1); else if (L.length >= 3) { this.ton.spiel('gold'); this.meldung('Máximo 3 reliquias a la vez: guarda una primero.'); return; } else L.push(i);
        this.ton.spiel('kauf'); this.sichere(); this.meldung('Las reliquias actúan desde el siguiente nivel.'); const top = inn.scrollTop; male(); inn.scrollTop = top;
      }));
      inn.querySelectorAll('[data-w]').forEach(b => b.addEventListener('click', e => {
        e.stopPropagation(); const w = KX.WERK.find(x => x.id === b.getAttribute('data-w')), L = this.d.werk[w.id] || 0, k = KX.kosten(w, L);
        if (this.d.splitter < k) { this.ton.spiel('gold'); this.meldung('Aún faltan ◆ ' + zahl(k - this.d.splitter) + ' fragmentos. ¡Juega unos cuantos niveles!'); return; }
        if (w.id === 'muehle') this.muehle();
        this.d.splitter -= k; this.d.werk[w.id] = L + 1; this.ton.spiel('kauf'); this.sichere(); const top = inn.scrollTop; male(); inn.scrollTop = top;
        if (this.p && !this.p.laeuft) this.p.werk = this.d.werk;
      }));
      inn.querySelectorAll('[data-look]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); this.d.look = b.getAttribute('data-look'); this.W.setzeLook(this.d.look); this.ton.spiel('kauf'); this.sichere(); const top = inn.scrollTop; male(); inn.scrollTop = top; }));
    };
    male();
  }
  /* ───── Baukasten: eigene Level malen, ausprobieren und als Code teilen ───── */
  bkVorschau(E) {
    const c = this.bkBild || (this.bkBild = {}); if (c[E.c]) return c[E.c];
    const L = KX.bauLies(E.c); if (!L) return '';
    const cv = document.createElement('canvas'); cv.width = 116; cv.height = 80; const x = cv.getContext('2d'), F = bkFarben(L.welt);
    x.fillStyle = F.grund; x.fillRect(0, 0, 116, 80);
    L.zellen.forEach((v, i) => { const Q = KX.bauFeld(v); if (!Q) return; x.fillStyle = bkFarbe(Q, F); x.fillRect(3 + (i % 11) * 10.1, 3 + Math.floor(i / 11) * 6.2, 9, 5.3); });
    return c[E.c] = cv.toDataURL();
  }
  bkRueck(text, fn) {
    const seite = this.w.querySelector('.kx-seite'); if (!seite) return; const alt = seite.querySelector('.kx-undo'); if (alt) alt.remove();
    const u = document.createElement('div'); u.className = 'kx-undo kx-glas'; u.innerHTML = '<span>' + esc(text) + '</span><button type="button">↩ Deshacer</button>';
    u.querySelector('button').addEventListener('click', e => { e.stopPropagation(); this.ton.spiel('klick'); u.remove(); fn(); });
    seite.appendChild(u); setTimeout(() => u.remove(), 7000);
  }
  baukasten(vonStart) {
    this.pausiert = true; this.ton.musik(false); if (vonStart != null) this.bkVon = vonStart;
    const inn = this.seite('🧱 Constructor', this.zurueckZu(this.bkVon || !this.p || this.p.fertig));
    const male = () => {
      const E = this.d.eigen;
      let h = '<div class="kx-schmal"><div class="kx-geld kx-glas"><b style="font-family:' + EMO + '">🧱</b><span>Crea tu propio nivel: pinta piedras,<br>pruébalo y envía el código a tus amigos.</span></div>' +
        '<div class="kx-reihe"><button type="button" class="kx-gb" data-bneu><span class="e">➕</span><span>Nuevo nivel</span></button><button type="button" class="kx-gb zwei" data-bcode><span class="e">📥</span><span>Pegar código</span></button></div>' +
        '<div class="kx-abs">Mis niveles' + (E.length ? ' (' + E.length + ')' : '') + '</div>';
      if (!E.length) h += '<div class="kx-ware"><span class="ik">✨</span><div class="tx"><b>Aún vacío</b><span>Toca “➕ Nuevo nivel” o pega un código que te hayan enviado.</span></div></div>';
      E.forEach((e, i) => {
        const L = KX.bauLies(e.c), W0 = KX.welt(L ? L.welt : 1);
        h += '<div class="kx-ware kx-bkk"><img alt="" src="' + this.bkVorschau(e) + '"><div class="tx"><b>' + esc((L && L.name) || 'Mi nivel') + '</b><span>' + W0.sym + ' ' + esc(W0.name) + (e.best ? ' · Mejor tiempo ' + KX.uhr(e.best) : '') + '</span></div>' +
          '<div class="kn"><button type="button" class="kx-gb" data-bsp="' + i + '"><span class="e">▶</span>Jugar</button><button type="button" class="kx-gb zwei" data-bed="' + i + '"><span class="e">✏️</span>Editar</button><button type="button" class="kx-gb zwei" data-bte="' + i + '"><span class="e">🔗</span>Compartir</button><button type="button" class="kx-gb zwei" data-blo="' + i + '" title="Eliminar" aria-label="Eliminar"><span class="e">🗑️</span></button></div></div>';
      });
      inn.innerHTML = h + '</div>';
      const an = (sel, fn) => inn.querySelectorAll(sel).forEach(b => b.addEventListener('click', e => { e.stopPropagation(); this.ton.spiel('klick'); fn(b); }));
      an('[data-bneu]', () => {
        if (this.d.eigen.length >= BK_MAX) { this.meldung('Máximo ' + BK_MAX + ' niveles propios: elimina uno primero.'); return; }
        let nr = this.d.eigen.length + 1; const namen = this.d.eigen.map(x => { const L = KX.bauLies(x.c); return L ? L.name : ''; }); while (namen.indexOf('Mi nivel ' + nr) >= 0) nr++;
        this.d.eigen.unshift({ c: KX.bauCode(new Array(11 * KX.BAU_Z).fill(0), Math.min(KX.WELTZAHL, KX.weltNr(this.d.bis)), 'Mi nivel ' + nr) }); this.sichere(); this.bkEditor(0);
      });
      an('[data-bcode]', () => this.bkCode());
      an('[data-bsp]', b => this.bkSpiel(+b.getAttribute('data-bsp')));
      an('[data-bed]', b => this.bkEditor(+b.getAttribute('data-bed')));
      an('[data-bte]', b => this.bkTeilen(+b.getAttribute('data-bte')));
      an('[data-blo]', b => {
        const i = +b.getAttribute('data-blo'), weg = this.d.eigen.splice(i, 1)[0]; if (!weg) return; if (this.eigenSlot === i) this.eigenSlot = null; this.sichere(); male();
        const L = KX.bauLies(weg.c); this.bkRueck(`“${(L && L.name) || 'Nivel'}” eliminado`, () => { this.d.eigen.splice(Math.min(i, this.d.eigen.length), 0, weg); this.sichere(); male(); });
      });
    };
    male();
  }
  bkSpiel(i) {
    const E = this.d.eigen[i], L = E && KX.bauLies(E.c); if (!L) return;
    if (!KX.bauZaehlt(L.zellen)) { this.ton.spiel('gold'); this.meldung('Pinta primero unas piedras: el oro solo nunca se rompe.'); return; }
    const vs = KX.bauVersteckt(L.zellen);
    if (vs) { this.ton.spiel('gold'); this.meldung('🔒 ' + (vs === 1 ? 'Una piedra está' : vs + ' piedras están') + ' detrás de un muro de oro cerrado: la bola nunca llega allí. ¡Abre un hueco en el oro!'); return; }
    this.eigenLv = KX.eigenLevel(L.zellen, L.welt, L.name); this.eigenSlot = i; this.spiele('b');
  }
  bkEditor(i) {
    const E = this.d.eigen[i]; if (!E) { this.baukasten(); return; }
    this.pausiert = true; this.ton.musik(false);
    const L = KX.bauLies(E.c) || { zellen: new Array(11 * KX.BAU_Z).fill(0), welt: 1, name: 'Mi nivel' }, alt = this.bk || {};
    const st = this.bk = { i, z: L.zellen.slice(), welt: L.welt, name: L.name || 'Mi nivel', typ: alt.typ || 'n', f: alt.f || 0, spiegel: alt.spiegel !== false, undo: [], vorlage: alt.vorlage != null ? alt.vorlage : -1 };
    const inn = this.seite('✏️ Crear nivel', () => this.baukasten());
    inn.innerHTML = '<div class="kx-bk"><div class="kx-bk-kopf"><input type="text" maxlength="24" enterkeyhint="done" aria-label="Nombre del nivel"><button type="button" class="kx-bk-welt" data-bw title="Cambiar de mundo (colores y decorado)"></button></div>' +
      '<div class="kx-bk-mitte"><div class="kx-bk-feld"></div><div class="kx-bk-werk"><div class="kx-bk-farben"></div><div class="kx-bk-arten"></div>' +
      '<div class="kx-bk-tun"><button type="button" class="kx-gb zwei" data-bt="undo"><span class="e">↩</span>Deshacer</button><button type="button" class="kx-gb" data-bt="spiegel"></button><button type="button" class="kx-gb zwei" data-bt="vorlage"><span class="e">✨</span>Plantilla</button><button type="button" class="kx-gb zwei" data-bt="leer"><span class="e">🗑️</span>Vaciar</button></div>' +
      '<div class="kx-reihe"><button type="button" class="kx-gb" data-bt="spielen"><span class="e">▶</span><span>Probar</span></button><button type="button" class="kx-gb zwei" data-bt="teilen"><span class="e">🔗</span><span>Compartir</span></button></div></div></div></div>';
    const feld = inn.querySelector('.kx-bk-feld'), N = 11 * KX.BAU_Z; feld.innerHTML = '<i></i>'.repeat(N); const zel = feld.children;
    const eingabe = inn.querySelector('input'); eingabe.value = st.name;
    const sichern = () => { E.c = KX.bauCode(st.z, st.welt, st.name); this.sichere(); };
    const zeichne = () => { const F = bkFarben(st.welt); feld.style.background = F.grundCss; for (let k = 0; k < N; k++) { const Q = KX.bauFeld(st.z[k]); zel[k].style.cssText = bkStil(Q, F); const b = Q ? ({ l2: '2', l3: '3', st: '●', ei: '🐞' })[Q.typ] : null; if (b) zel[k].setAttribute('data-b', b); else zel[k].removeAttribute('data-b'); } };
    const werkzeug = () => {
      const F = bkFarben(st.welt), W0 = KX.welt(st.welt), farbig = BK_FARBIG.indexOf(st.typ) >= 0;
      inn.querySelector('.kx-bk-farben').innerHTML = F.farben.map((c, k) => '<button type="button" data-bf="' + k + '" class="' + (farbig && st.f === k ? 'an' : '') + '" style="--c:' + c + '" aria-label="Color ' + (k + 1) + '"></button>').join('');
      inn.querySelector('.kx-bk-arten').innerHTML = BK_ARTEN.map(([a, sym, wort]) => '<button type="button" data-ba="' + a + '" class="' + (st.typ === a ? 'an' : '') + '"><span>' + sym + '</span>' + wort + '</button>').join('');
      inn.querySelector('[data-bw]').textContent = W0.sym + ' ' + W0.name.replace(/^(Der|Die|Das) /, '');
      const sp = inn.querySelector('[data-bt="spiegel"]'); sp.innerHTML = st.spiegel ? '<span class="e">🪞</span>Simetría sí' : '<span class="e">🪞</span>Simetría no'; sp.classList.toggle('zwei', !st.spiegel);
      inn.querySelectorAll('[data-bf]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); st.f = +b.getAttribute('data-bf'); if (!farbig) st.typ = 'n'; this.ton.spiel('klick'); werkzeug(); }));
      inn.querySelectorAll('[data-ba]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); st.typ = b.getAttribute('data-ba'); this.ton.spiel('klick'); werkzeug(); }));
    };
    zeichne(); werkzeug();
    /* malen: tippen oder mit dem Finger drüberziehen; tippt man auf genau so einen Stein, radiert der Strich */
    let strich = null;
    const zelle = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.parentNode === feld ? Array.prototype.indexOf.call(zel, el) : null; };
    const setze = k => {
      if (k == null || k < 0 || k >= N || !strich) return;
      const r = Math.floor(k / 11), c = k % 11, ks = st.spiegel ? [k, r * 11 + 10 - c] : [k]; let neu = false;
      for (const q of ks) if (st.z[q] !== strich.v) { st.z[q] = strich.v; neu = true; }
      if (neu) { strich.neu = true; zeichne(); }
    };
    feld.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); const k = zelle(e); if (k == null) return; this.ton.an();
      const v = st.typ === 'weg' ? 0 : KX.bauWert(st.typ, BK_FARBIG.indexOf(st.typ) >= 0 ? st.f : 0);
      st.undo.push(st.z.slice()); if (st.undo.length > 40) st.undo.shift();
      strich = { v: v && st.z[k] === v ? 0 : v, neu: false }; try { feld.setPointerCapture(e.pointerId); } catch (x) { /* egal */ }
      setze(k); this.ton.spiel(strich.v ? 'klick' : 'wand');
    });
    feld.addEventListener('pointermove', e => { if (strich) setze(zelle(e)); });
    const fertig = () => { if (!strich) return; if (!strich.neu) st.undo.pop(); strich = null; sichern(); };
    feld.addEventListener('pointerup', fertig); feld.addEventListener('pointercancel', fertig); feld.addEventListener('lostpointercapture', fertig);
    eingabe.addEventListener('input', () => { st.name = eingabe.value.slice(0, 24); sichern(); });
    eingabe.addEventListener('change', () => { if (!eingabe.value.trim()) { st.name = 'Mi nivel'; eingabe.value = st.name; sichern(); } });
    eingabe.addEventListener('keydown', e => { if (e.key === 'Enter') eingabe.blur(); });
    inn.querySelector('[data-bw]').addEventListener('click', e => { e.stopPropagation(); st.welt = st.welt % KX.WELTZAHL + 1; this.ton.spiel('klick'); zeichne(); werkzeug(); sichern(); });
    inn.querySelectorAll('[data-bt]').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation(); const t = b.getAttribute('data-bt'); this.ton.an(); this.ton.spiel('klick');
      if (t === 'undo') { if (!st.undo.length) { this.meldung('No hay nada que deshacer.'); return; } st.z = st.undo.pop(); zeichne(); sichern(); }
      if (t === 'spiegel') { st.spiegel = !st.spiegel; werkzeug(); this.meldung(st.spiegel ? '🪞 Simetría activada: lo que pintes a la izquierda aparece igual a la derecha.' : 'Simetría desactivada: pintas cada casilla por separado.'); }
      if (t === 'leer') { if (!st.z.some(v => v)) return; st.undo.push(st.z.slice()); st.z = new Array(N).fill(0); zeichne(); sichern(); this.meldung('Vaciado: con ↩ Deshacer vuelve todo.'); }
      if (t === 'vorlage') {
        const keys = Object.keys(BK_VORLAGEN).filter(k => KX.BILDER[k]); if (!keys.length) return; st.vorlage = (st.vorlage + 1) % keys.length;
        const B = KX.BILDER[keys[st.vorlage]], oben = Math.max(0, Math.floor((KX.BAU_Z - B.length) / 2) - 1), z = new Array(N).fill(0);
        B.forEach((zeile, r) => [...zeile].forEach((ch, c) => { if (ch === '.' || c > 10 || r + oben >= KX.BAU_Z) return; const k = (r + oben) * 11 + c; z[k] = ch === 'h' ? KX.bauWert('h', 0) : ch === 'g' ? KX.bauWert('g', 0) : KX.bauWert('n', ch === 'x' ? (r + c) % 8 : BK_BUCHST[ch] || 0); }));
        st.undo.push(st.z.slice()); st.z = z; zeichne(); sichern(); this.meldung(`✨ Plantilla “${BK_VORLAGEN[keys[st.vorlage]]}”: toca otra vez para la siguiente. ¡Ahora cámbiala a tu gusto!`);
      }
      if (t === 'spielen') { sichern(); this.bkSpiel(st.i); }
      if (t === 'teilen') { sichern(); this.bkTeilen(st.i); }
    }));
  }
  bkTeilen(i) {
    const E = this.d.eigen[i], L = E && KX.bauLies(E.c); if (!L) return;
    if (!KX.bauZaehlt(L.zellen)) { this.ton.spiel('gold'); this.meldung('El nivel aún está vacío: pinta primero unas piedras.'); return; }
    const text = `Mi nivel de Rompecristales “${L.name || 'Mi nivel'}”: en el Constructor toca “Pegar código”: ${E.c}`;
    let dlg = null;
    const kopiert = () => { this.ton.spiel('auftrag'); this.meldung('📋 Código copiado: ¡ahora pégalo y envíalo!'); };
    const kopiere = () => {
      const ta = dlg && dlg.querySelector('textarea'), alt = () => { try { ta.focus(); ta.select(); if (document.execCommand('copy')) kopiert(); else this.meldung('Selecciona el código y cópialo, por favor.'); } catch (x) { this.meldung('Selecciona el código y cópialo, por favor.'); } };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(E.c).then(kopiert, alt); else alt();
    };
    const k = [['📋', 'Copiar código', kopiere]];
    if (navigator.share) k.push(['📤', 'Enviar …', () => { navigator.share({ text }).catch(() => {}); }, 1]);
    k.push(['✓', 'Listo', () => this.schliesseDialog(), 1]);
    dlg = this.dialog('<div class="kx-gr">🔗</div><h2>Compartir nivel</h2><p class="kx-unter">' + esc(L.name) + '</p><p>Envía este código a tus amigos: ellos tocan “📥 Pegar código” en el Constructor.</p><textarea class="kx-code" readonly rows="3" aria-label="Código del nivel">' + esc(E.c) + '</textarea>', k, () => this.schliesseDialog());
  }
  bkCode() {
    let dlg = null;
    const laden = () => {
      const L = KX.bauLies(dlg.querySelector('textarea').value);
      if (!L) { this.ton.spiel('gold'); this.meldung('Este código no es válido: cópialo entero (empieza por KB-).'); return; }
      if (this.d.eigen.length >= BK_MAX) { this.meldung('Máximo ' + BK_MAX + ' niveles propios: elimina uno primero.'); return; }
      this.d.eigen.unshift({ c: KX.bauCode(L.zellen, L.welt, L.name) }); this.sichere(); this.schliesseDialog(); this.ton.spiel('auftrag');
      this.baukasten(); this.meldung(`📥 ¡“${L.name || 'Nivel'}” ya está en tu Constructor!`);
    };
    dlg = this.dialog('<div class="kx-gr">📥</div><h2>Pegar código</h2><p>Pega aquí el código del nivel: empieza por <b>KB-</b>.</p><textarea class="kx-code" rows="3" placeholder="KB-…" aria-label="Código del nivel"></textarea>',
      [['📥', 'Cargar nivel', laden], ['✕', 'Cancelar', () => this.schliesseDialog(), 1]], () => this.schliesseDialog());
    setTimeout(() => { const ta = dlg.querySelector('textarea'); if (ta) ta.focus(); }, 120);
  }
  /* ───── Schatzbuch: Sammel-Ziele mit Belohnung ───── */
  buchLohn(st) { const b = KX.splitterWert(Math.max(1, this.d.bis), {}); return Math.round(b * (st < BUCH_LOHN.length ? BUCH_LOHN[st] : BUCH_LOHN[BUCH_LOHN.length - 1] * Math.pow(2, st - BUCH_LOHN.length + 1))); }
  buchOffen() { return BUCH.filter(e => (this.d.z[e.id] || 0) >= buchGrenze(e, this.d.buch[e.id] || 0)).length; }
  schatzbuch(vonStart) {
    this.pausiert = true; this.ton.musik(false);
    const inn = this.seite('📖 Libro del tesoro', this.zurueckZu(vonStart || !this.p || this.p.fertig));
    const male = () => {
      let h = '<div class="kx-geld kx-glas"><b>◆ ' + zahl(this.d.splitter) + '</b><span>Colecciona mientras juegas:<br>cada etapa da fragmentos</span></div>';
      const liste = BUCH.map(e => { const st = this.d.buch[e.id] || 0, g = buchGrenze(e, st), w = this.d.z[e.id] || 0; return { e, st, g, w, ok: w >= g }; }).sort((a, b) => (b.ok - a.ok) || (b.w / b.g - a.w / a.g));
      for (const { e, st, g, w, ok } of liste) {
        h += '<div class="kx-ware kx-buch' + (ok ? ' best' : '') + '">' + (ok ? '<span class="band">🎁 ¡Recoge!</span>' : '') + '<span class="ik">' + e.sym + '</span><div class="tx"><b>' + esc(e.name) + ' · Etapa ' + (st + 1) + '</b><span>' + esc(e.text) + ': ' + zahl(Math.min(w, g)) + ' / ' + zahl(g) + '</span><span class="bar"><u style="width:' + Math.round(Math.min(1, w / g) * 100) + '%"></u></span></div>' +
          '<button type="button" class="kx-gb' + (ok ? '' : ' zwei') + '" data-b="' + e.id + '"' + (ok ? '' : ' disabled') + '>◆ ' + zahl(this.buchLohn(st)) + '<small>' + (ok ? 'recoger' : 'Premio') + '</small></button></div>';
      }
      inn.innerHTML = '<div class="kx-schmal">' + h + '</div>';
      inn.querySelectorAll('[data-b]').forEach(b => b.addEventListener('click', ev => {
        ev.stopPropagation(); const e = BUCH.find(x => x.id === b.getAttribute('data-b')), st = this.d.buch[e.id] || 0; if ((this.d.z[e.id] || 0) < buchGrenze(e, st)) return;
        const l = this.buchLohn(st); this.d.splitter += l; this.d.gesamt += l; this.d.buch[e.id] = st + 1; this.ton.spiel('auftrag'); this.sichere(); this.meldung('🎁 +◆ ' + zahl(l) + ' fragmentos!'); const top = inn.scrollTop; male(); inn.scrollTop = top;
      }));
    };
    male();
  }
  einstellungen(ausPause, vonStart) {
    this.pausiert = true; this.ton.musik(false);
    const inn = this.seite('⚙️ Ajustes', ausPause ? () => this.pause() : this.zurueckZu(true));
    const E = this.d.eins;
    const male = () => {
      const wahl = (k, liste) => '<div class="kx-wahl">' + liste.map(([v, t]) => '<button type="button" data-k="' + k + '" data-v="' + v + '" class="' + (E[k] === v ? 'an' : '') + '">' + t + '</button>').join('') + '</div>';
      inn.innerHTML = '<div class="kx-schmal">' +
        '<div class="kx-zeile"><span class="ik">🔊</span><div class="tx"><b>Sonidos</b><span>Tintineos, campanillas y vítores</span></div>' + wahl('ton', [[true, 'Sí'], [false, 'No']]) + '</div>' +
        '<div class="kx-zeile"><span class="ik">🎵</span><div class="tx"><b>Música</b><span>Música tranquila de templo mientras juegas</span></div>' + wahl('musik', [[true, 'Sí'], [false, 'No']]) + '</div>' +
        '<div class="kx-zeile"><span class="ik">🐢</span><div class="tx"><b>Velocidad de la bola</b><span>Tranquila es ideal para empezar</span></div>' + wahl('tempo', [[0.82, 'Tranquila'], [1, 'Normal'], [1.15, 'Rápida']]) + '</div>' +
        '<div class="kx-zeile"><span class="ik">👆</span><div class="tx"><b>Controles</b><span>Arrastrar: apoya el dedo donde quieras y desliza. Seguir: la pala va justo bajo tu dedo.</span></div>' + wahl('steuer', [['ziehen', 'Arrastrar'], ['folgen', 'Seguir']]) + '</div>' +
        '<button type="button" class="kx-zeile" data-hilfe><span class="ik">❓</span><div class="tx"><b>Cómo se juega</b><span>Todos los potenciadores y piedras explicados</span></div></button>' +
        '<div class="kx-abs">Progreso</div><div class="kx-stand"></div></div>';
      inn.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', e => {
        e.stopPropagation(); const k = b.getAttribute('data-k'), roh = b.getAttribute('data-v'); E[k] = roh === 'true' ? true : roh === 'false' ? false : isNaN(+roh) ? roh : +roh;
        this.ton.an(); this.ton.spiel('klick'); this.sichere(); if (this.p) this.p.tempoF = this.d.eins.tempo; male();
      }));
      inn.querySelector('[data-hilfe]').addEventListener('click', e => { e.stopPropagation(); this.hilfe(ausPause, vonStart); });
      if (this.stand) this.stand.fuelle(inn.querySelector('.kx-stand'), (sym, titel, unter) => '<button type="button" class="kx-zeile"><span class="ik">' + sym + '</span><div class="tx"><b>' + esc(titel) + '</b><span>' + esc(unter) + '</span></div></button>');
    };
    male();
  }
  hilfe(ausPause, vonStart) {
    const inn = this.seite('❓ Cómo se juega', () => this.einstellungen(ausPause, vonStart));
    let h = '<div class="kx-schmal kx-hilfe"><div class="kx-zeile"><span class="ik">👆</span><div class="tx"><b>Mover la pala</b><span>Desliza el dedo a izquierda y derecha. Suelta o toca y la bola sale disparada. En PC se usa el ratón o las flechas y la barra espaciadora.</span></div></div>' +
      '<div class="kx-zeile"><span class="ik">🎯</span><div class="tx"><b>Apuntar</b><span>Si golpeas la bola con el centro de la pala, sube casi recta. Con el borde sale en diagonal hacia un lado.</span></div></div>' +
      '<div class="kx-zeile"><span class="ik">⭐</span><div class="tx"><b>Estrellas</b><span>1 estrella: nivel superado. 2 estrellas: sin perder ninguna bola. 3 estrellas: sin perder ninguna bola y rápido.</span></div></div>' +
      '<div class="kx-zeile"><span class="ik">🏛️</span><div class="tx"><b>Mármol y oro</b><span>El mármol (en la Cueva de Hielo, los bloques de hielo) aguanta dos golpes. El oro nunca se rompe: no hace falta romperlo.</span></div></div>' +
      '<div class="kx-zeile"><span class="ik">👀</span><div class="tx"><b>Mirar alrededor</b><span>Pon dos dedos en la pantalla y desliza: así miras por detrás del muro. En PC, con el botón derecho del ratón. Mientras tanto, el juego se detiene.</span></div></div>' +
      '<div class="kx-zeile"><span class="ik">⚡</span><div class="tx"><b>Golpe especial</b><span>Cada golpe carga el botón redondo. Cuando está lleno, tócalo (en PC: tecla E). En el Taller eliges: Onda expansiva, Vórtice, Turbo de puntería, Cámara lenta o Relámpago. El Vórtice atrae la bola y las piezas doradas hacia la pala y se lleva las maldiciones.</span></div></div>' +
      '<div class="kx-zeile"><span class="ik">🔥</span><div class="tx"><b>Combo</b><span>Varios golpes seguidos sin que la bola toque la pala dan más fragmentos. Cada 10 golpes seguidos la bola se enciende y atraviesa la siguiente piedra.</span></div></div>' +
      '<div class="kx-zeile"><span class="ik">🧩</span><div class="tx"><b>Tareas y reliquias</b><span>Cada nivel tiene tres tareas. Cada una que completes da una pieza del mapa. 12 piezas de un mundo = una reliquia con un poder especial (Taller, máximo 3 a la vez).</span></div></div>' +
      '<div class="kx-zeile"><span class="ik">🔮</span><div class="tx"><b>Colecciona y fusiona bolas</b><span>En tu camino desbloqueas bolas nuevas, cada una con algo especial. Te llevas una (Taller). Puedes fusionar dos bolas en una nueva: tiene los dos poderes, cada uno un cuarto más fuerte.</span></div></div>' +
      '<div class="kx-zeile"><span class="ik">🧱</span><div class="tx"><b>Constructor</b><span>Pinta tu propio nivel, pruébalo y envía el código a tus amigos. Ellos tocan “📥 Pegar código” y juegan tu nivel.</span></div></div>' +
      '<div class="kx-zeile"><span class="ik">📅</span><div class="tx"><b>Cristal del día, Torre sin fin, Libro del tesoro</b><span>Cada día, un cristal nuevo con bonus y racha. En la Torre sin fin aparecen filas nuevas sin parar: ¿hasta dónde llegas? En el Libro del tesoro recoges premios por todo lo que reúnes.</span></div></div>' +
      '<div class="kx-abs">Mundos y piedras</div>' +
      [['🧱', 'Piedras en capas', 'Cada golpe rompe la capa de abajo y el resto cae.'], ['🔷', 'Cristales gigantes', 'Ocupan dos o cuatro casillas y tienen varias capas.'], ['↔️', 'Filas errantes', 'Algunas filas se mueven despacio de un lado a otro.'],
        ['📐', 'Esquinas de rebote (desde el Mundo 2)', 'Cuñas doradas en las esquinas del fondo o junto a la pared: la bola rebota en diagonal. ¡Usa sin miedo las paredes y el techo!'], ['💥', 'Cristales explosivos (desde el Mundo 3)', 'Estallan y se llevan por delante a sus vecinos: ¡reacción en cadena!'], ['⬇️', 'El muro se acerca (desde el Mundo 4)', 'Cada pocos segundos el muro avanza un poco.'], ['🌀', 'Puertas (desde el Mundo 5)', 'Entra por un aro y sale por el otro.'], ['🎠', 'Carrusel (desde el Mundo 2)', 'Un anillo de gemas gira despacio alrededor de un eje dorado: ¡cuélate por un hueco!'],
        ['🌠', 'Estrellas fugaces (desde el Mundo 6)', 'Las piedras con una bola brillante encima te dan una bola extra.'], ['🔒', 'Barras de oro (desde el Mundo 7)', 'Golpea los dos interruptores de los lados y la barra delante del muro se abre.'], ['🌸', 'Cristales enlazados (desde el Mundo 8)', 'Si golpeas uno, el enlazado también estalla.'], ['🛡️', 'Piedras escudo (desde el Mundo 9)', 'Tres golpes de frente, solo uno por detrás o de lado.'],
        ['♾️', 'Sin final', 'Cada 10 niveles llega un mundo nuevo con jefe. Después el juego sigue creando niveles nuevos, y una bola de prueba ha superado cada uno antes.'],
        ['🧰', 'Cofre del tesoro', 'Tres golpes y llueven joyas. ¡Atrápalas con la pala!'], ['🐞', 'Escarabajos', 'Salen de algunas piedras y se arrastran hacia ti. ¡Atrápalos o golpéalos! Si uno te alcanza, la pala se vuelve lenta un momento.'],
        ['🪲', 'Remendón', 'El escarabajo verde reconstruye las piedras rotas: golpéalo rápido.'], ['🧨', 'Piedras de brasa', 'Si la mecha se consume, la piedra y sus vecinas se convierten en mármol. Si la golpeas a tiempo: ¡explosión!'],
        ['🧲', 'Placas magnéticas', 'Cuando el aro parpadea en naranja, el imán está a punto de activarse y atrae la bola un momento.'], ['🎉', 'Sorpresa a mitad del nivel', 'Cuando llevas la mitad, pasa algo: fiebre del oro, lluvia de cápsulas, joyas, enjambre de escarabajos, estrella fugaz… o se apaga la luz.']]
        .map(([i, b, t]) => '<div class="kx-zeile"><span class="ik">' + i + '</span><div class="tx"><b>' + b + '</b><span>' + t + '</span></div></div>').join('') +
      '<div class="kx-abs">Potenciadores</div>';
    for (const a of Object.keys(KX.BONI)) { const B = KX.BONI[a]; if (B.versteckt) continue; h += '<div class="kx-zeile"><img alt="" src="' + this.ikonUrl(a) + '"><div class="tx"><b>' + esc(B.name) + (B.gut ? '' : ' (maldición)') + '</b><span>' + esc(B.text) + '</span></div></div>'; }
    inn.innerHTML = h + '</div>';
  }

  /* ───── zurück (Handy-Taste), aufräumen ───── */
  back() {
    if (window.SpielStand && SpielStand.zu()) return true;
    const s = this.w.querySelector('.kx-seite'); if (s) { s.zurueck(); return true; }
    if (this.q('.kx-schleier')) { if (this.dlgZu) this.dlgZu(); return true; }
    if (this.sb && this.sb.offen()) return false;
    this.zumStart(); return true;
  }
  destroy() {
    this.tot = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); if (this.bilderWeg) this.bilderWeg();
    window.removeEventListener('keydown', this._taste); window.removeEventListener('keyup', this._tasteHoch); document.removeEventListener('visibilitychange', this._sicht);
    this.ton.aus(); this.W.weg(); this.w.remove();
  }
}

function start(host, opts) {
  const s = new Spiel(host, opts || {});
  return {
    destroy: () => s.destroy(), back: () => s.back(), zumStart: () => s.zumStart(),
    _test: {
      s, level: id => { if (s.sb && s.sb.offen()) s.sb.zu(true); s.d.bis = Math.max(s.d.bis, typeof id === 'number' ? id : 1); s.spiele(id); },
      auto: an => { s.auto = an !== false; }, partie: () => s.p, sieg: () => { if (s.p) { s.p.steine.forEach(x => { if (x.t !== 'g') x.lebt = false; }); if (s.p.boss) s.p.boss.hp = 0; s.p.ende(true); s.ereignisse(); } },
      zustand: () => ({ id: s.id, bis: s.d.bis, splitter: s.d.splitter, sterne: s.sterneZahl(), laeuft: s.p && s.p.laeuft, pausiert: s.pausiert, offen: s.offen(), start: !!(s.sb && s.sb.offen()) })
    }
  };
}
KX.start = window.SpielStand ? SpielStand.huelle(start) : start;
})();
