// Spiele-Ecke – Imbiss-Meile: von der Pommesbude zum Spitzen-Restaurant. 42 Läden in 6 Städten, Kleidung, Haustiere, Tresor und Events.
// 3D-Bild mit three.js (eigene Datei loch-three.js); Lieder in eigenen Dateien imbiss-musik-*.js.
// Alles bleibt auf dem Gerät (Eintrag „spiele-ecke-meile“ im Speicher), nichts geht ins Internet.
/* ================= Imbiss-Meile (Neubau 24.12.2026) – Daten =================
   Gerichte, Laden-Pläne, Städte, Ausrüstung, Haustiere, Tresor. Nur Zahlen und Texte, keine Logik.
   Laden-Plan: 1 Zeichen = 1 Meter.
     ' ' draußen   '*' Gast an der Theke   'u' Sitzplatz   'o' Tisch   '=' Theke   '-' Durchreiche   '#' Wand   'w' Fensterfront
     't' Tür       '.' Gastraum            ',' Küche/Service (nur Personal)   'x' Arbeitsplatte   'p' Pflanze
     'A'..'J' Schild der Station           'a'..'j' ihre Maschinen */
(function () {
'use strict';
var G = typeof window !== 'undefined' ? window : globalThis;
var D = G.MeileDaten = {};

/* ---------- Gerichte: n = Name, m = Maschine, t = Kochzeit in Sekunden ---------- */
D.GERICHTE = {
  pommes: { n: 'Papas fritas', m: 'fritteuse', t: 2.0 }, wurst: { n: 'Currywurst', m: 'grill', t: 2.8 }, limo: { n: 'Limonada', m: 'zapf', t: 1.6 },
  burger: { n: 'Hamburguesa', m: 'grill', t: 3.2 }, shake: { n: 'Batido', m: 'mixer', t: 2.6 }, kaffee: { n: 'Café', m: 'kaffee', t: 2.0 },
  muffin: { n: 'Muffin', m: 'ofen', t: 2.8 }, kuchen: { n: 'Tarta de queso', m: 'vitrine', t: 3.0 }, sandwich: { n: 'Sándwich', m: 'brett', t: 3.4 },
  nuggets: { n: 'Nuggets', m: 'fritteuse', t: 3.2 }, pizza: { n: 'Pizza', m: 'ofen', t: 4.4 }, donut: { n: 'Donut', m: 'fritteuse', t: 2.4 },
  croissant: { n: 'Croissant', m: 'ofen', t: 2.8 }, hotdog: { n: 'Hot dog', m: 'grill', t: 2.8 }, eis: { n: 'Helado', m: 'eis', t: 2.4 },
  saft: { n: 'Jugo', m: 'mixer', t: 1.8 }, salat: { n: 'Ensalada', m: 'brett', t: 2.6 }, suppe: { n: 'Sopa de tomate', m: 'topf', t: 3.0 },
  nudeln: { n: 'Espaguetis', m: 'topf', t: 3.4 }, fisch: { n: 'Pescado', m: 'pfanne', t: 4.0 }, schnitzel: { n: 'Escalope', m: 'pfanne', t: 4.0 },
  braten: { n: 'Codillo asado', m: 'ofen', t: 4.8 }, steak: { n: 'Bistec', m: 'grill', t: 5.0 }, hummer: { n: 'Langosta', m: 'topf', t: 5.6 },
  doener: { n: 'Kebab', m: 'spiess', t: 3.6 }, brezel: { n: 'Pretzel', m: 'ofen', t: 2.4 }, waffel: { n: 'Waffle', m: 'waffel', t: 2.6 },
  taco: { n: 'Taco', m: 'brett', t: 2.8 }, sushi: { n: 'Sushi', m: 'brett', t: 3.2 }, ramen: { n: 'Ramen', m: 'topf', t: 3.4 },
  tee: { n: 'Té', m: 'kaffee', t: 2.0 }, fischbrot: { n: 'Pan con pescado', m: 'brett', t: 2.6 }
};

/* ---------- Die sieben Laden-Arten einer Stadt ----------
   max = höchste Stufe, wachs = Kosten je Stufe ×, masch = Maschinen je Station, marken2 = ab welcher Stufe Maschine 2, 3, 4 kommt
   start = wer zu Beginn da ist (A = kann alles, K = Koch, S = Bedienung; der Erste bist immer du)
   mal = Gewinn-Upgrades je Gericht (werden immer stärker), alle = Gewinn aller Gerichte, tempo/kochA = wie oft */
D.LADENARTEN = [
  { id: 'stand', max: 25, wachs: 1.235, masch: 2, marken2: [10], start: 'A', q: 1, k: 1, preis0: 2, kosten0: 3,
    helfer: [1], gaeste0: 2, gaeste: [1, 1], mal: [3], alle: [], tempo: 1, kochA: 1, ziel: 5,
    plan: ['         ',
           '  *****  ',
           ' #=====# ',
           ' #,,,,,# ',
           ' #,,,,,# ',
           ' #,,,,,# ',
           ' #xAaax# ',
           ' ####### '] },
  { id: 'bude', max: 50, wachs: 1.165, masch: 2, marken2: [25], start: 'A', q: 14, k: 7, preis0: 2, kosten0: 3,
    helfer: [1, 1, 1], gaeste0: 2, gaeste: [1, 1, 1, 2, 2], mal: [3, 5], alle: [], tempo: 2, kochA: 1, ziel: 5,
    plan: ['           ',
           '  uou uou  ',
           '           ',
           '  ****     ',
           ' #=====tt# ',
           ' #,,,,,,,# ',
           ' #a,,,,,,# ',
           ' #a,,,,,,# ',
           ' #AxxBbbx# ',
           ' ######### '] },
  { id: 'truck', max: 75, wachs: 1.155, masch: 2, marken2: [25], start: 'A', q: 14, k: 7, preis0: 2, kosten0: 3,
    helfer: [1, 1, 1, 1], gaeste0: 2, gaeste: [1, 1, 1, 1, 2], mal: [3, 5, 10], alle: [2], tempo: 2, kochA: 1, ziel: 5,
    plan: ['             ',
           '  *******    ',
           ' #=========# ',
           ' #,,,,,,,,,# ',
           ' #,,,,,,,,,# ',
           ' #AaaBbbCcc# ',
           ' ########### '] },
  { id: 'cafe', max: 100, wachs: 1.153, masch: 2, marken2: [25], start: 'A', q: 14, k: 7, preis0: 2, kosten0: 3,
    helfer: [1, 1, 1, 1, 1, 1, 1], gaeste0: 2, gaeste: [1, 1, 1, 1, 2, 2, 3], mal: [3, 5, 10, 20], alle: [2], tempo: 3, kochA: 2, ziel: 7,
    plan: ['             ',
           ' #wwwwwwttw# ',
           ' #uou.....u# ',
           ' #...uou..o# ',
           ' #uou.....u# ',
           ' #.****....# ',
           ' #=====p...# ',
           ' #A,,,,,...# ',
           ' #a,,,,,,,D# ',
           ' #a,,,,,,,d# ',
           ' #x,,,,,,,d# ',
           ' #BbbxxCccx# ',
           ' ########### '] },
  { id: 'schnell', max: 150, wachs: 1.116, masch: 3, marken2: [25, 75], start: 'KS', q: 12, k: 7, preis0: 2, kosten0: 3,
    koch: [1, 1, 1, 1, 2], service: [1, 1, 1], gaeste0: 2, gaeste: [1, 1, 1, 1, 2, 2, 3], mal: [3, 5, 10, 20], alle: [2, 3], tempo: 3, kochA: 2, ziel: 7,
    plan: ['               ',
           ' #wwwwttwwwww# ',
           ' #uou.....uou# ',
           ' #...........# ',
           ' #.********..# ',
           ' #=========,,# ',
           ' #,,,,,,,,,,,# ',
           ' #-----------# ',
           ' #A,,,,,,,,,B# ',
           ' #a,,,,,,,,,b# ',
           ' #a,,,ccc,,,b# ',
           ' #a,,,Cxx,,,b# ',
           ' #x,,,,,,,,,x# ',
           ' #DdddxxxeeeE# ',
           ' ############# '] },
  { id: 'drive', max: 150, wachs: 1.133, masch: 3, marken2: [25, 75], start: 'KS', q: 13, k: 7, preis0: 2, kosten0: 3,
    koch: [1, 1, 1, 1, 2], service: [1, 1, 1], gaeste0: 2, gaeste: [1, 1, 1, 1, 1], autos: [1, 1, 1, 1], mal: [3, 5, 10, 20, 30], alle: [2, 3], tempo: 3, kochA: 2, ziel: 7,
    spur: { x: 15.5, fenster: 6 },
    plan: ['                  ',
           ' #wwwwttwwwww#    ',
           ' #...........#    ',
           ' #.*******...#    ',
           ' #===========#    ',
           ' #,,,,,,,,,,,#    ',
           ' #,,,,,,,,,,,!    ',
           ' #-----------#    ',
           ' #A,,,,,,,,,B#    ',
           ' #a,,,,,,,,,b#    ',
           ' #a,,Ccccx,,b#    ',
           ' #a,,Ddddx,,b#    ',
           ' #x,,,,,,,,,x#    ',
           ' #x,,,,,,,,,x#    ',
           ' #EeeexxxfffF#    ',
           ' #############    '] },
  { id: 'gasthaus', max: 250, wachs: 1.1115, masch: 4, marken2: [25, 75, 150], start: 'KS', q: 12, k: 7, preis0: 2, kosten0: 3,
    koch: [1, 1, 1, 2, 2], service: [1, 1, 1, 2, 2, 3], gaeste0: 2, gaeste: [1, 1, 1, 2, 2, 3, 3, 3, 3], mal: [3, 5, 10, 20, 50, 100], alle: [2, 3, 5], tempo: 4, kochA: 3, ziel: 7,
    plan: ['                 ',
           ' #wwwwwtttwwwww# ',
           ' #uou..uou..uou# ',
           ' #.............# ',
           ' #uou.......uou# ',
           ' #.............# ',
           ' #uou..uou..uou# ',
           ' #.............# ',
           ' #uou...p...uou# ',
           ' #.............# ',
           ' #-------------# ',
           ' #A,,,,,,,,,,,B# ',
           ' #a,,,,,,,,,,,b# ',
           ' #a,,,Ccccc,,,b# ',
           ' #a,,,Ddddd,,,b# ',
           ' #a,,,,,,,,,,,b# ',
           ' #E,,,,,,,,,,,F# ',
           ' #e,,,Ggggg,,,f# ',
           ' #e,,,Hhhhh,,,f# ',
           ' #e,,,,,,,,,,,f# ',
           ' #e,,,,,,,,,,,f# ',
           ' #IiiiixxxjjjjJ# ',
           ' ############### '] }
];
D.MARKEN = [10, 25, 50, 75, 100, 150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 900, 1000];

/* ---------- Städte: Farbwelt + sieben Läden (Name, Gerichte) ---------- */
D.STAEDTE = [
  { n: 'Ciudad natal', f: { haupt: '#e2483d', zwei: '#ffd34d', boden: '#d8b98a', kueche: '#cfd8dc', theke: '#c98d4f', haus: ['#e8c9a0', '#d98d6a', '#b9c7a8', '#e3d2b8'] }, strasse: 'baeume',
    l: [['Puesto de Papas', ['pommes']], ['Rincón Salchicha', ['limo', 'wurst']], ['Food Truck', ['pommes', 'shake', 'burger']], ['Café Glaseado', ['kaffee', 'muffin', 'kuchen', 'sandwich']],
      ['Bocado Rápido', ['limo', 'pommes', 'nuggets', 'burger', 'pizza']], ['Drive-Thru', ['kaffee', 'donut', 'croissant', 'hotdog', 'eis', 'burger']],
      ['Posada del Antojo', ['saft', 'salat', 'suppe', 'nudeln', 'burger', 'schnitzel', 'fisch', 'braten', 'steak', 'hummer']]] },
  { n: 'Berlín', regel: { n: 'Hora de Salida', t: 'Cada 45 segundos cierran las oficinas: durante 15 segundos los clientes llegan corriendo y pagan el triple.', takt: [45, 15], an: { geld: 3, gast: 1.7 }, aus: {}, ruf: 'Hora de salida: ¡todo paga ×3!' }, b: { weg: '#cfcdc8', pfad: '#bfc1c4', g: 1.05, gras: '#8f9a45', baum: 'herbst', busch: ['#d98a2e', '#c9622a', '#b99a34'], sonne: '#ffe0b0' }, f: { haupt: '#6a55c8', zwei: '#ffcf3f', boden: '#c9b59a', kueche: '#d4dbe2', theke: '#a97b52', haus: ['#c9b9a6', '#a9b6c0', '#d6a58a', '#8fa3ad'] }, strasse: 'stadt',
    l: [['Puesto de Kebab', ['doener']], ['Puesto del Río', ['limo', 'wurst']], ['Camión del Barrio', ['tee', 'pommes', 'doener']], ['Cafetería del Centro', ['kaffee', 'croissant', 'kuchen', 'waffel']],
      ['Antojos de la Torre', ['limo', 'pommes', 'hotdog', 'doener', 'pizza']], ['Drive-Thru Nocturno', ['kaffee', 'pommes', 'nuggets', 'donut', 'burger', 'doener']],
      ['Restaurante Capital', ['tee', 'salat', 'suppe', 'pommes', 'doener', 'nudeln', 'schnitzel', 'fisch', 'steak', 'hummer']]] },
  { n: 'Hamburgo', regel: { n: 'Marea Alta', aus_n: 'Marea Baja', t: 'La marea sube y baja. Con marea alta llegan los barcos turísticos: todos pagan el doble. Con marea baja tu personal cocina y corre mucho más rápido.', takt: [30, 30], an: { geld: 2, gast: 1.3 }, aus: { koch: 1.8, lauf: 1.4 }, ruf: 'Marea alta: ¡todos pagan el doble!' }, b: { weg: '#cf9c84', pfad: '#c38a72', g: 0.42, gras: '#6fa35a', himmel: '#bfe0ee' }, f: { haupt: '#1f8a8a', zwei: '#ff8a5c', boden: '#cdb48f', kueche: '#d6e3e6', theke: '#9c7a5a', haus: ['#b5523f', '#a14636', '#c77a5a', '#8e4a3c'] }, strasse: 'hafen',
    l: [['Puesto de Pescado', ['fischbrot']], ['Puesto del Puerto', ['tee', 'fischbrot']], ['Camión Pesquero', ['limo', 'pommes', 'fisch']], ['Café Vista al Lago', ['kaffee', 'waffel', 'kuchen', 'sandwich']],
      ['Antojos del Muelle', ['limo', 'pommes', 'fischbrot', 'burger', 'fisch']], ['Drive-Thru del Puerto', ['kaffee', 'fischbrot', 'nuggets', 'pommes', 'eis', 'fisch']],
      ['Restaurante El Faro', ['saft', 'salat', 'suppe', 'pommes', 'sushi', 'nudeln', 'fisch', 'ramen', 'steak', 'hummer']]] },
  { n: 'Múnich', regel: { n: 'Gran Apetito', t: 'Aquí se come en grande: cada cliente pide el doble y deja propina más a menudo.', menge: 2, glas: 2.5, immer: { geld: 1.2 } }, b: { weg: '#d3dae6', pfad: '#c3ccda', g: 0.5, gras: '#e3ecf6', baum: 'schnee', busch: ['#f4f8fc', '#dfe9f2', '#e9f0f6'], himmel: '#dfeaf4', sonne: '#fff6e6', schnee: 1 }, f: { haupt: '#3a6fc4', zwei: '#ffffff', boden: '#c79f6d', kueche: '#dcd8cc', theke: '#8a5a34', haus: ['#f0dcae', '#e9c98c', '#d8b27c', '#f3e7cd'] }, strasse: 'baeume',
    l: [['Puesto de Pretzels', ['brezel']], ['Puesto del Jardín', ['limo', 'brezel']], ['Camión de la Feria', ['brezel', 'wurst', 'braten']], ['Café Carrillón', ['kaffee', 'brezel', 'kuchen', 'waffel']],
      ['Antojos de la Feria', ['limo', 'brezel', 'wurst', 'schnitzel', 'braten']], ['Drive-Thru Alpino', ['kaffee', 'brezel', 'hotdog', 'pommes', 'eis', 'schnitzel']],
      ['Taberna del León', ['saft', 'salat', 'suppe', 'brezel', 'wurst', 'nudeln', 'schnitzel', 'fisch', 'braten', 'steak']]] },
  { n: 'Nápoles', regel: { n: 'Fiesta Nocturna', aus_n: 'Siesta', t: 'Primero siesta, luego fiesta: 40 segundos de calma y después toda la calle celebra 20 segundos y paga cuatro veces más.', takt: [40, 20], an: { geld: 4, gast: 1.6, lauf: 1.2 }, aus: {}, ruf: 'Fiesta nocturna: ¡todo paga ×4!' }, b: { weg: '#ead3a8', pfad: '#dcb98c', g: 0.7, gras: '#d3bf78', busch: ['#7fb04a', '#94b84e', '#6a9a3c'], sonne: '#ffe9c0', himmel: '#c4ebf7' }, f: { haupt: '#d63c3c', zwei: '#4fae5a', boden: '#dcb98c', kueche: '#efe6d6', theke: '#b5703f', haus: ['#f2c879', '#ee9d6b', '#f3dcb0', '#e58563'] }, strasse: 'meer',
    l: [['Ventana de Pizza', ['pizza']], ['Puesto de Gelato', ['kaffee', 'eis']], ['Camión de Pasta', ['saft', 'nudeln', 'pizza']], ['Caffè Vesuvio', ['kaffee', 'croissant', 'eis', 'sandwich']],
      ['Trattoria Pronto', ['limo', 'salat', 'nudeln', 'pizza', 'fisch']], ['Drive-Thru Vesubio', ['kaffee', 'eis', 'croissant', 'pommes', 'nudeln', 'pizza']],
      ['Ristorante Golfo', ['saft', 'salat', 'suppe', 'eis', 'nudeln', 'pizza', 'fisch', 'schnitzel', 'steak', 'hummer']]] },
  { n: 'Tokio', regel: { n: 'Servicio Relámpago', t: 'Aquí todo va rápido: todos corren y cocinan el doble de rápido, pero la comida cuesta un poco menos. Y vienen más clientes dorados.', gold: 3, immer: { koch: 2, lauf: 1.6, gast: 1.7, geld: 0.75 } }, b: { weg: '#b9b3c4', pfad: '#a9a2b8', g: 0.9, gras: '#6f9a58', baum: 'blass' }, f: { haupt: '#d2446f', zwei: '#5cc6d0', boden: '#c8a67c', kueche: '#dfe4ea', theke: '#7a4f3a', haus: ['#5a6a86', '#7b5b86', '#4b7a8a', '#8a5a6a'] }, strasse: 'stadt',
    l: [['Puesto de Sushi', ['sushi']], ['Puesto de Ramen', ['tee', 'ramen']], ['Camión de Fideos', ['tee', 'sushi', 'ramen']], ['Casa de Té Sakura', ['tee', 'waffel', 'kuchen', 'sushi']],
      ['Antojos Shibuya', ['limo', 'pommes', 'sushi', 'ramen', 'burger']], ['Drive-Thru Neón', ['tee', 'donut', 'nuggets', 'sushi', 'eis', 'ramen']],
      ['Restaurante Fuji', ['tee', 'salat', 'suppe', 'sushi', 'ramen', 'nudeln', 'fisch', 'schnitzel', 'steak', 'hummer']]] }
];

/* ---------- Stadt-Rezepte: beim Einzug in eine Stadt sucht man sich eins von dreien aus, es gilt für alle sieben Läden ---------- */
D.REZEPTE = [
  { id: 'sohlen', n: 'Pies Ligeros', t: 'Todos corren un 60 % más rápido', sym: 'schuh1', w: { tA: 60 } },
  { id: 'ofen', n: 'Hornos Calientes', t: 'Todo está listo un 60 % más rápido', sym: 'zeit', w: { kA: 60 } },
  { id: 'vor', n: 'Ya Cocinado', t: 'El 30 % de los platos está listo al instante', sym: 'topf', w: { sA: 30 } },
  { id: 'zunge', n: 'Paladar Fino', t: '10 % más platos perfectos (×6)', sym: 'koch', w: { pA: 10 } },
  { id: 'doppel', n: 'Doble o Nada', t: 'Uno de cada dos platos sale doble', sym: 'alle', w: { dA: 50 } },
  { id: 'gold', n: 'Clientes Dorados', t: '3 % más clientes dorados, que pagan ×16', sym: 'stern', w: { gold: 3 } },
  { id: 'nach', n: 'Otra Ración', t: 'Uno de cada dos clientes vuelve a pedir', sym: 'gast', w: { nA: 50 } },
  { id: 'zutat', n: 'Ingrediente Secreto', t: 'Todo da un 50 % más', sym: 'muenze', w: {}, mal: 1.5 },
  { id: 'glas', n: 'Clientes Amables', t: 'Propinas el triple de veces y del doble', sym: 'muenze', w: {}, glas: 3, schwein: 2 }
];
/* drei zur Auswahl, je Stadt fest – so kann man nichts „neu würfeln“ */
D.rezepteFuer = function (stadt) { var l = D.REZEPTE.slice(), aus = [], r = (stadt * 7919 + 13) >>> 0; while (aus.length < 3) { r = (r * 1664525 + 1013904223) >>> 0; aus.push(l.splice(Math.floor(r / 4294967296 * l.length), 1)[0]); } return aus; };

/* ---------- Texte der Einmal-Verbesserungen (Stufe 1, 2, 3 …: werden immer cooler) ---------- */
D.SCHUHE = [
  { n: 'Zapatillas', t: 'Todos van más rápido', f: 1.35 },
  { n: 'Patines', t: 'Todos van sobre ruedas', f: 1.4 },
  { n: 'Monopatines', t: 'Todos vuelan por el local', f: 1.45 },
  { n: 'Zapatos a Reacción', t: 'Todos salen disparados', f: 1.5 }
];
D.KOCHZEIT = [
  { n: 'Fuego Más Fuerte', t: 'Todo se hace más rápido', f: 1.5 },
  { n: 'Cocina Turbo', t: 'Todo se hace mucho más rápido', f: 1.6 },
  { n: 'Cocina Relámpago', t: 'Todo listo en un instante', f: 1.75 }
];
D.MALNAMEN = ['Porción Grande', 'Receta Secreta', 'Gourmet', 'Cocina Maestra', 'Cinco Estrellas', 'Fama Mundial'];
D.ALLENAMEN = ['Buen Humor', 'En Boca de Todos', 'En la Tele'];
D.VORNAMEN = ['Ayşe', 'Kalle', 'Mia', 'Jonas', 'Hatice', 'Emil', 'Lotte', 'Piet', 'Nele', 'Ivan', 'Rosa', 'Tim', 'Zoe', 'Bernd', 'Lina', 'Oskar', 'Fatma', 'Gustl', 'Ida', 'Mehmet', 'Greta', 'Paul', 'Elif', 'Hannes', 'Maja', 'Toni', 'Carla', 'Ben'];

/* ---------- Ausrüstung: 5 Plätze, 8 Seltenheiten ----------
   Wirkungen (in %): tI eigenes Tempo, tA Tempo aller, kI eigenes Kochtempo, kA Kochtempo aller, sI/sA sofort fertig (Chance), pI/pA perfekt (Chance, ×6),
   dA doppelt gekocht (Chance), gA episch (Chance, ×26), nA Nachbestellung (Chance) */
D.SELTEN = [
  { n: 'Común', g: 3, f: '#aeb7c2' }, { n: 'Bueno', g: 9, f: '#4fae5a' }, { n: 'Fuerte', g: 27, f: '#3d8be0' },
  { n: 'Magistral', g: 81, f: '#a55be0' }, { n: 'Legendario', g: 243, f: '#f2a81d' }, { n: 'Divino', g: 1500, f: '#ff5d7a' },
  { n: 'Fantástico', g: 6000, f: '#19c7b8' }, { n: 'Mítico', g: 25000, f: '#d9cdfa', perl: 1 }
];
D.PLAETZE = { hut: 'Gorro', kleid: 'Ropa', werk: 'Utensilio', schuh: 'Zapatos', gluck: 'Amuleto' };
D.TEILE = {
  hut: [
    ['Barquito de Papel', 0, {}], ['Gorra Azul', 0, {}], ['Gorro de Chef', 0, {}],
    ['Cinta', 1, { tI: 40 }], ['Casco de Obra', 1, { kI: 25 }], ['Gorra Roja', 1, { pI: 5 }],
    ['Gorro de Chef Negro', 2, { pI: 10, kI: 35 }], ['Bombín', 2, { sI: 25, tI: 50 }], ['Gafas de Aviador', 2, { tI: 90, gA: 0.5 }],
    ['Sombrero Pirata', 3, { kA: 60, tA: 40 }], ['Sombrero de Copa', 3, { pA: 12, sI: 40, gA: 1 }], ['Casco Vikingo', 3, { kI: 250, sA: 10 }],
    ['Corona', 4, { tA: 120, pA: 30 }], ['Casco de Astronauta', 4, { kA: 300, sA: 20, gA: 4 }],
    ['Gorro Maestro Dorado', 5, { dA: 30, gA: 20, tA: 60 }],
    ['Melena de León', 6, { dA: 38, gA: 23, tA: 110, kA: 100 }], ['Capucha de Lobo', 7, { dA: 45, gA: 25, tA: 160, kA: 250 }]
  ],
  kleid: [
    ['Delantal Blanco', 0, {}], ['Delantal Verde', 0, {}], ['Pañuelo Rojo', 0, {}],
    ['Delantal a Cuadros', 1, { kI: 25 }], ['Pajarita', 1, { tI: 40 }], ['Sudadera', 1, { sI: 10 }],
    ['Delantal de Cuero', 2, { kI: 60, tI: 50 }], ['Chaqueta de Chef', 2, { pI: 10, kI: 25 }], ['Camiseta Deportiva', 2, { tI: 90, tA: 20, dA: 3 }],
    ['Traje de Judo', 3, { sI: 50, tA: 45 }], ['Esmoquin', 3, { pA: 13, kA: 65 }], ['Traje de Buzo', 3, { kA: 80, sA: 8, dA: 8 }],
    ['Manto Real', 4, { sA: 30, kA: 200, gA: 4 }], ['Traje Espacial', 4, { tA: 150, dA: 15 }],
    ['Capa Dorada', 5, { dA: 40, gA: 20, tA: 160 }],
    ['Abrigo de León', 6, { dA: 47, gA: 22, tA: 230 }], ['Abrigo de Lobo', 7, { dA: 55, gA: 25, tA: 300 }]
  ],
  werk: [
    ['Cuchara de Madera', 0, {}], ['Cucharón', 0, {}], ['Espátula', 0, {}],
    ['Rallador', 1, { pI: 5 }], ['Bote de Kétchup', 1, { kI: 25, dA: 3 }], ['Pinzas de Parrilla', 1, { sI: 15 }],
    ['Rodillo', 2, { sI: 25, pI: 10 }], ['Soplete', 2, { kI: 80, kA: 15 }], ['Cortapizzas', 2, { sI: 40, dA: 5 }],
    ['Libro de Cocina', 3, { sA: 20, kA: 80, gA: 1.5 }], ['Molinillo de Pimienta', 3, { pI: 50, sI: 50 }], ['Batidora Turbo', 3, { kA: 100, pA: 8 }],
    ['Cetro', 4, { sA: 35, pA: 40 }], ['Parrilla Láser', 4, { sA: 50, kA: 150 }],
    ['Sartén Dorada', 5, { sA: 50, gA: 30, nA: 20 }],
    ['Cucharón del Sol', 6, { sA: 60, gA: 33, nA: 26 }], ['Hacha de la Luna', 7, { sA: 70, gA: 35, nA: 32 }]
  ],
  schuh: [
    ['Chanclas', 0, {}], ['Botas de Goma', 0, {}], ['Pantuflas', 0, {}],
    ['Zapatillas de Correr', 1, { tI: 60 }], ['Botas de Montaña', 1, { tA: 10 }], ['Zuecos', 1, { kI: 20 }],
    ['Botines de Fútbol', 2, { tI: 120, tA: 20 }], ['Zapatos de Baile', 2, { tI: 60, pI: 8 }], ['Botas Vaqueras', 2, { tA: 35 }],
    ['Patines en Línea', 3, { tA: 90 }], ['Patines de Hielo', 3, { tI: 280, kA: 40 }], ['Zapatos de Resorte', 3, { tA: 60, sA: 10 }],
    ['Zapatos Alados', 4, { tA: 250 }], ['Botas Cohete', 4, { tA: 180, sA: 20 }],
    ['Sandalias Divinas', 5, { tA: 600, sA: 25 }],
    ['Garras de León', 6, { tA: 700, sA: 28 }], ['Garras de Lobo', 7, { tA: 800, sA: 30 }]
  ],
  gluck: [
    ['Trébol', 0, {}], ['Herradura', 0, {}], ['Moneda de la Suerte', 0, {}],
    ['Seta de la Suerte', 1, { pI: 5 }], ['Deshollinador', 1, { sI: 8 }], ['Mariquita', 1, { tI: 30 }],
    ['Cerdito de la Suerte', 2, { pI: 8, pA: 4 }], ['Moneda de Oro', 2, { kA: 20, dA: 5 }], ['Atrapasueños', 2, { sI: 20, gA: 1 }],
    ['Gato de la Fortuna', 3, { nA: 10, pA: 8 }], ['Estrella Fugaz', 3, { sA: 12, tA: 30, gA: 2 }], ['Dado Mágico', 3, { dA: 10, kA: 40 }],
    ['Bola de Cristal', 4, { nA: 18, sA: 15, gA: 5 }], ['Ojo de Dragón', 4, { dA: 20, pA: 20 }],
    ['Estrella de Antojópolis', 5, { nA: 30, gA: 15, pA: 30 }],
    ['Pluma de Fénix', 6, { nA: 35, gA: 15, pA: 45 }], ['Piedra Lunar', 7, { nA: 40, gA: 15, pA: 60 }]
  ]
};
/* ---------- Haustiere: Gewinn doppelt so viel wie Kleidung ---------- */
D.TIERE = [
  { id: 'huhn', n: 'Gallina Berta', s: 0, w: {}, t: 'Trae suerte y buen humor' },
  { id: 'hund', n: 'Perro Valentín', s: 1, w: { trink: 30 }, t: 'Recoge las propinas cada 30 segundos' },
  { id: 'katze', n: 'Gata Misi', s: 1, w: { trink: 30, tA: 10 }, t: 'Recoge propinas y te hace veloz' },
  { id: 'pinguin', n: 'Pingüino Frac', s: 2, w: { bringt: 4 }, t: 'Sirve lo que tú cocinas: da ×4' },
  { id: 'kroete', n: 'Tortuga Turbo', s: 2, w: { pF: 2 }, t: 'Los platos perfectos dan el doble' },
  { id: 'panda', n: 'Panda Bao', s: 3, w: { bestell: 1, bringt: 6 }, t: 'Los clientes piden al instante' },
  { id: 'waschbaer', n: 'Mapache Pillín', s: 3, w: { trink: 12, nA: 10 }, t: 'Recoge propinas veloz y los clientes repiten' },
  { id: 'drache', n: 'Dragón Chispa', s: 4, w: { gold: 15, kA: 150 }, t: 'Atrae clientes dorados (pagan ×16)' },
  { id: 'fuchs', n: 'Zorro Rubí', s: 4, w: { bestell: 1, gA: 10, tA: 80 }, t: 'Platos épicos y velocidad para todos' },
  { id: 'einhorn', n: 'Unicornio Brillín', s: 5, w: { gold: 25, dA: 30, trink: 8 }, t: 'Clientes dorados y porciones dobles' },
  { id: 'loewe', n: 'León Leopoldo', s: 6, w: { gold: 30, dA: 35, trink: 6, tA: 150 }, t: 'El rey de la calle: recoge las propinas en un instante' },
  { id: 'wolf', n: 'Lobo Sombra', s: 7, w: { gold: 40, dA: 40, trink: 4, bestell: 1, tA: 250 }, t: 'La mascota más fuerte: los clientes piden al instante y recoge las propinas volando' }
];
/* ---------- Tresor: bleibt für immer; wert(stufe), preis(stufe) in Edelsteinen ---------- */
D.TRESOR = [
  { id: 'glas', n: 'Bote de Propinas', t: 'Los clientes dejan propina más a menudo', max: 20, w: function (s) { return 12 + 2 * s; }, e: '%', p: 8, pw: 1.24 },
  { id: 'schub', n: 'Campana Turbo', t: 'El turbo da más dinero', max: 40, w: function (s) { return 2 + 0.2 * s; }, e: '×', p: 10, pw: 1.17 },
  { id: 'dauer', n: 'Temporizador', t: 'El turbo dura más', max: 20, w: function (s) { return 60 + 15 * s; }, e: ' s', p: 10, pw: 1.24 },
  { id: 'uhr', n: 'Reloj de Arena', t: 'Gana dinero mientras no estás: más tiempo', max: 28, w: function (s) { return 4 + s; }, e: ' h', p: 10, pw: 1.2 },
  { id: 'messer', n: 'Turno de Noche', t: 'Más dinero mientras no estás', max: 40, w: function (s) { return 1 + 0.2 * s; }, e: '×', p: 12, pw: 1.17 },
  { id: 'kasse', n: 'Caja Rápida', t: 'Los clientes piden más rápido', max: 10, w: function (s) { return 1 + 0.5 * s; }, e: '×', p: 14, pw: 1.45 },
  { id: 'schwein', n: 'Alcancía', t: 'Las propinas son mayores', max: 40, w: function (s) { return 1 + 0.2 * s; }, e: '×', p: 10, pw: 1.17 },
  { id: 'teppich', n: 'Alfombra Roja', t: 'Los clientes entran más rápido', max: 20, w: function (s) { return 1 + 0.05 * s; }, e: '×', p: 14, pw: 1.24 },
  { id: 'koffer', n: 'Maletín', t: 'El inversor trae más', max: 40, w: function (s) { return 1 + 0.2 * s; }, e: '×', p: 10, pw: 1.17 },
  { id: 'start', n: 'Dinero Inicial', t: 'Más dinero al empezar cada local', max: 20, w: function (s) { return s ? Math.round(20 * Math.pow(2.6, s)) : 0; }, e: '', p: 14, pw: 1.26 }
];
if (typeof module !== 'undefined') module.exports = D;
})();
/* ================= Imbiss-Meile (Neubau 24.12.2026) – Spielkern =================
   Reine Logik ohne Bild: Gäste kommen, bestellen, Leute flitzen, Maschinen kochen, Geld kommt rein. Läuft auch ohne Browser (sim.js). */
(function () {
'use strict';
var G = typeof window !== 'undefined' ? window : globalThis;
var D = G.MeileDaten || (typeof require !== 'undefined' ? require('./meile-daten.js') : null);
var K = G.MeileKern = {};

/* ---------- Zahlen: 950 · 12,4K · 3,1M · 7B · 2T · 5aa · 1ab … ---------- */
var EINH = ['', 'K', 'M', 'B', 'T'];
K.einheit = function (n) { if (n < 5) return EINH[n]; n -= 5; return String.fromCharCode(97 + Math.floor(n / 26) % 26) + String.fromCharCode(97 + n % 26); };
K.zahl = function (v) {
  if (!isFinite(v)) return '∞';
  if (v < 0) return '-' + K.zahl(-v);
  if (v < 1000) { v = v < 10 ? Math.round(v * 10) / 10 : Math.round(v); return String(v).replace('.', ','); }
  var n = Math.floor(Math.log10(v) / 3 + 1e-9), z = v / Math.pow(1000, n);
  if (z >= 999.5) { n++; z /= 1000; }
  z = z >= 100 ? Math.floor(z) : z >= 10 ? Math.floor(z * 10 + 1e-6) / 10 : Math.floor(z * 100 + 1e-6) / 100;
  return String(z).replace('.', ',') + K.einheit(n);
};
K.dauer = function (s) { s = Math.round(s); var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? h + ' h ' + (m ? m + ' min' : '') : m ? m + ' min' + (s % 60 && m < 10 ? ' ' + (s % 60) + ' s' : '') : s + ' s'; };

/* ---------- Karte eines Ladens und Wege ---------- */
var VOR = 5;   /* so viele Meter Gehweg über dem Plan */
function Karte(art) {
  var p = art.plan, i, r, c; this.W = p[0].length; this.H = p.length + VOR; this.plan = p; this.vor = VOR; this.zelle = [];
  for (r = 0; r < this.H; r++) for (c = 0; c < this.W; c++) this.zelle.push(r < VOR ? ' ' : p[r - VOR][c]);
  var N = this.W * this.H; this.kP = new Float32Array(N); this.kG = new Float32Array(N);
  for (i = 0; i < N; i++) {
    var z = this.zelle[i];
    this.kP[i] = z === ',' ? 1 : z === '.' || z === 't' || z === ' ' ? 1.1 : z === 'u' || z === '*' ? 5 : 0;
    this.kG[i] = z === ' ' || z === '.' || z === 't' ? 1 : z === 'u' || z === '*' ? 3 : 0;
  }
  this.felder = {}; this.wege = {};
}
Karte.prototype.i = function (c, r) { return r * this.W + c; };
Karte.prototype.bei = function (c, r) { return c < 0 || r < 0 || c >= this.W || r >= this.H ? '#' : this.zelle[r * this.W + c]; };
/* Entfernung aller Felder zum Ziel (einmal gerechnet, dann gemerkt) */
Karte.prototype.feld = function (ziel, typ) {
  var key = typ + ziel; if (this.felder[key]) return this.felder[key];
  var W = this.W, H = this.H, k = typ === 'G' ? this.kG : this.kP, d = new Float32Array(W * H).fill(1e9), q = [ziel], in_ = new Uint8Array(W * H), a = 0; d[ziel] = 0;
  while (a < q.length) {
    var n = q[a++], c = n % W, r = (n / W) | 0; in_[n] = 0;
    for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue; var c2 = c + dc, r2 = r + dr; if (c2 < 0 || r2 < 0 || c2 >= W || r2 >= H) continue;
      var m = r2 * W + c2; if (!k[m]) continue;
      if (dr && dc && (!k[r * W + c2] || !k[r2 * W + c])) continue;
      var nd = d[n] + (dr && dc ? 1.414 : 1) * k[m]; if (nd < d[m] - 1e-4) { d[m] = nd; if (!in_[m]) { q.push(m); in_[m] = 1; } }
    }
  }
  return (this.felder[key] = d);
};
Karte.prototype.frei = function (x0, z0, x1, z1, typ) {
  var k = typ === 'G' ? this.kG : this.kP, dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), n = Math.ceil(l / 0.2), nx = l ? -dz / l * 0.3 : 0, nz = l ? dx / l * 0.3 : 0, i, s, c, r, W = this.W, start = -1, ende = ((z1) | 0) * W + (x1 | 0);
  start = ((z0) | 0) * W + (x0 | 0);
  for (i = 0; i <= n; i++) for (s = -1; s <= 1; s += 2) {
    c = Math.floor(x0 + dx * i / n + nx * s); r = Math.floor(z0 + dz * i / n + nz * s); if (c < 0 || r < 0 || c >= W || r >= this.H) return false;
    var m = r * W + c; if (!k[m]) return false; if (k[m] > 2 && m !== start && m !== ende) return false;
  }
  return true;
};
/* Weg von Feld a zu Feld b als Eckpunkte (Mitte der Felder) */
Karte.prototype.weg = function (a, b, typ) {
  var key = typ + a + '>' + b, w = this.wege[key]; if (w) return w;
  var d = this.feld(b, typ), W = this.W, p = [a], n = a, k = typ === 'G' ? this.kG : this.kP, s = 0;
  while (n !== b && s++ < 400) {
    var c = n % W, r = (n / W) | 0, best = -1, bd = 1e8;
    for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue; var c2 = c + dc, r2 = r + dr; if (c2 < 0 || r2 < 0 || c2 >= W || r2 >= this.H) continue;
      if (dr && dc && ((!k[r * W + c2] && n !== a) || (!k[r2 * W + c] && n !== a))) continue;
      var m = r2 * W + c2, v = d[m] + (dr && dc ? 1.414 : 1); if (d[m] < 1e8 && v < bd) { bd = v; best = m; }
    }
    if (best < 0) break; n = best; p.push(n);
  }
  var pk = p.map(function (n) { return { x: n % W + 0.5, z: ((n / W) | 0) + 0.5 }; }), aus = [pk[0]], i = 0, j;
  while (i < pk.length - 1) { for (j = pk.length - 1; j > i + 1; j--) if (this.frei(pk[i].x, pk[i].z, pk[j].x, pk[j].z, typ)) break; aus.push(pk[j]); i = j; }
  if (n !== b) aus.push({ x: b % W + 0.5, z: ((b / W) | 0) + 0.5 });
  var l = 0; for (i = 1; i < aus.length; i++) l += Math.hypot(aus[i].x - aus[i - 1].x, aus[i].z - aus[i - 1].z);
  aus.lang = l; return (this.wege[key] = aus);
};
K.Karte = Karte;

/* ---------- Boni aus Ausrüstung, Haustier, Tresor ---------- */
K.boni = function (meta) {
  var b = { gewinn: 0, tI: 0, tA: 0, kI: 0, kA: 0, sI: 0, sA: 0, pI: 0, pA: 0, dA: 0, gA: 0, nA: 0, trink: 0, bringt: 0, pF: 0, bestell: 0, gold: 0 }, k;
  function dazu(w) { for (var n in w) { if (n === 'trink') b.trink = b.trink ? Math.min(b.trink, w[n]) : w[n]; else if (n in b) b[n] += w[n]; } }
  if (meta) {
    for (k in D.PLAETZE) { var a = meta.an && meta.an[k], t = a && K.teil(a); if (t) { b.gewinn += K.teilGewinn(t, meta.stufe && meta.stufe[a] || 0); dazu(t.w); } }
    if (meta.tier) { var h = D.TIERE.filter(function (x) { return x.id === meta.tier; })[0]; if (h) { b.gewinn += K.tierGewinn(h.s, meta.stufe && meta.stufe['tier:' + h.id]); dazu(h.w); } }
  }
  b.tresor = {}; D.TRESOR.forEach(function (t) { b.tresor[t.id] = t.w(meta && meta.tresor && meta.tresor[t.id] || 0); });
  b.mal = 1 + b.gewinn / 100;
  return b;
};
/* Teil-Kennung: 'hut:3' = Platz + Nummer */
K.teil = function (id) { var p = String(id).split(':'), l = D.TEILE[p[0]], e = l && l[+p[1]]; return e ? { id: id, platz: p[0], n: e[0], s: e[1], w: e[2] } : null; };
K.tierGewinn = function (s, stufe) { return D.SELTEN[s].g * 2 * (1 + 0.1 * (stufe || 0)); };
K.teilGewinn = function (t, stufe) { return D.SELTEN[t.s].g * (1 + 0.1 * (stufe || 0)); };

/* Um so viel teurer wird es Stadt für Stadt (die Gewinne je Portion bleiben) – abgestimmt mit sim.js auf die Ausrüstung, die man bis dahin hat */
var SCHWER = K.SCHWER = [1, 8.5, 32, 85, 170, 240]; K.schwer = function (stadt) { var l = SCHWER.length - 1; return SCHWER[stadt] || SCHWER[l] * Math.pow(K.STEIL[2], Math.min(stadt, 16) - l) * (1 + 7 * (1 - Math.exp(-Math.max(0, stadt - 16) / 20))); }; /* ganz hinten ist die Ausrüstung ausgereizt – da steigen die Preise nur noch sanft und bleiben dann stehen, damit auch Stadt 1600 zu schaffen ist */

/* ================= Ein Laden ================= */
var ZUF = Math.random;
K.zufall = function (f) { ZUF = f || Math.random; };
function wahl(a) { return a[(ZUF() * a.length) | 0]; }

K.STURM = 150; K.STURMTIPP = 1.2;
K.STEIL = [1.02, 0.004, 1.5];
function Laden(stadt, nr, meta, stand) {
  var L = this, art = D.LADENARTEN[nr], ort = D.STAEDTE[stadt % D.STAEDTE.length], i;
  this.stadt = stadt; this.nr = nr; this.art = art; this.ort = ort; this.name = ort.l[nr][0]; this.gerichte = ort.l[nr][1];
  /* jede zweite Stadt hat gespiegelte Läden – das spielt sich gleich ganz anders */
  if (stadt) { var ap = art; this.art = art = Object.create(ap); if ((stadt + Math.floor(stadt / 6)) % 2 && !ap.spur && nr !== 2) art.plan = ap.plan.map(function (z) { return z.split('').reverse().join(''); });
    /* Preise steigen hinten im Laden steiler – der Anfang bleibt flott */
    art.q = ap.q * Math.pow(K.STEIL[0], Math.min(stadt, 5)); art.wachs = Math.pow(ap.wachs, 1 + K.STEIL[1] * Math.min(stadt, 5)); }
  this.regel = (stadt > 5 ? D.STAEDTE[1 + (stadt + 2 * Math.floor(stadt / 6)) % 5] : ort).regel || null; /* ab der zweiten Runde hat jede Stadt eine andere Eigenheit */ this.takt = this.regel && this.regel.takt ? this.regel.takt[0] - 20 : 0; this.pause = 0; this.fest = false; this.festRest = 0; this.sturm = 0; this.sturmN = 0; this.sturmGeld = 0;
  this.karte = new Karte(art); this.meta = meta || {}; this.boni = K.boni(this.meta); this.ev = []; this.t = 0; this.zeit = 0;
  this.teuer = K.schwer(stadt);   /* spätere Städte sind teurer – dafür bist du besser ausgerüstet */
  this.st = this.gerichte.map(function (g, i) { return { g: g, i: i, L: 0, m: 0, frei: [], ms: [] }; });
  this.ups = {}; this.geld = 0; this.ges = 0; this.verkauft = 0; this.bedient = 0; this.kasseZeit = []; this.trink = []; this.turbo = 0; this.rate = 0; this.gestartet = 0;
  this.tag = null; this.tagAb = 0; this.lese(); this.listeBauen();
  this.leute = []; this.gaeste = []; this.ablage = [];
  if (stand && stand.st) {
    stand.st.forEach(function (s, i) { if (L.st[i]) { L.st[i].L = Math.min(s[0], art.max); L.st[i].m = Math.min(s[1], art.masch); } });
    (stand.ups || []).forEach(function (u) { if (L.liste.some(function (x) { return x.id === u; })) L.ups[u] = 1; });
    this.geld = stand.geld || 0; this.ges = stand.ges || 0; this.zeit = stand.zeit || 0; this.rate = stand.rate || 0; this.verkauft = stand.v || 0; this.sturmN = stand.sn || 0; this.pauseX = +stand.px || 0;
    this.tagAb = +stand.ta || 0; if (stand.tg && L.st[stand.tg[0]] && L.st[stand.tg[0]].L) this.tag = { i: stand.tg[0], rest: Math.max(1, Math.min(K.TAG.an, +stand.tg[1] || 1)), geld: +stand.tg[2] || 0 };
  } else this.geld = Math.max(Math.ceil(this.ersterPreis() * 2.4), this.boni.tresor.start * this.teuer);
  this.rette(); this.auffrischen();
}
K.Laden = Laden;
var P = Laden.prototype;
P.stand = function () { return { st: this.st.map(function (s) { return [s.L, s.m]; }), ups: Object.keys(this.ups), geld: this.geld, ges: this.ges, zeit: Math.round(this.zeit), rate: this.rate, v: this.verkauft, sn: this.sturmN, tg: this.tag ? [this.tag.i, Math.round(this.tag.rest), this.tag.geld] : 0, ta: this.tagAb || 0, px: Math.round(this.pauseX || 0) }; };
/* Eigenheit der Stadt: Faktor für 'geld', 'gast' (Tempo der Gäste), 'koch', 'lauf' */
P.rF = function (w) { var r = this.regel, f = 1; if (r) { if (r.immer && r.immer[w]) f *= r.immer[w]; if (r.takt) { var p = this.fest ? r.an : r.aus; if (p[w]) f *= p[w]; } } if (this.sturm > 0 && w === 'gast') f *= 1.8; return f; };
P.mitRezept = function (b) {
  var L = this, id = this.meta.rezepte && this.meta.rezepte[this.stadt], z = id && D.REZEPTE.filter(function (x) { return x.id === id; })[0], r = this.regel;
  if (z) { for (var n in z.w) b[n] += z.w[n]; if (z.mal) b.mal *= z.mal; if (z.glas) b.tresor.glas = Math.min(90, b.tresor.glas * z.glas); if (z.schwein) b.tresor.schwein *= z.schwein; }
  if (r) { if (r.glas) b.tresor.glas = Math.min(90, b.tresor.glas * r.glas); if (r.gold) b.gold += r.gold; } return b;
};
/* Takt der Stadt und Ansturm (bei der Hälfte und kurz vor Schluss) */
P.taktSchritt = function (dt) {
  var r = this.regel; if (r && r.takt) { this.takt += dt; var g = r.takt[0] + r.takt[1], p = this.takt % g, an = p >= r.takt[0]; this.festRest = an ? g - p : r.takt[0] - p; if (an !== this.fest) { this.fest = an; this.melde('regel', { an: an }); } }
  if (this.sturm > 0) { this.sturm -= dt; if (this.sturm <= 0) { this.sturm = 0; var bt = this.boni.trink; if (bt && this.trink.length) this.tierUhr = Math.max(this.tierUhr || 0, bt - 1.5); /* gleich danach räumt das Haustier alles ab */ this.melde('sturm', { an: false, w: this.sturmGeld, da: this.trink.length }); } }
  else if (this.nr || this.stadt) {   /* bei bestimmten Fortschritten und sonst alle 2,5 Minuten; nie, solange ein Fenster offen ist (this.zu) */
    this.pause += dt; this.sturmUhr = (this.sturmUhr || 0) + dt; if (this.sturmUhr >= 1) { this.sturmUhr = 0; var s = this.nr === 6 ? [0.3, 0.55, 0.8] : [0.42, 0.8], marke = this.sturmN < s.length && this.fortschritt() >= s[this.sturmN];
      if ((marke || this.pause >= K.STURM) && this.rate > 0 && !this.zu && !this.kannUmbauen()) { if (marke) this.sturmN++; this.pause = 0; this.sturm = 20; this.sturmGeld = 0; this.gaeste.forEach(function (o) { o.sturm = 1; }); this.melde('sturm', { an: true }); } } }
};
/* Trinkgeld bleibt auf Theke oder Tisch liegen, bis man es antippt oder das Haustier es holt. Am selben Platz wächst der Haufen */
P.trinkOrt = function (g) { return { x: g.platz.tx, z: g.platz.tz }; };
P.lassTrink = function (g, w) {
  var o = this.trinkOrt(g), T = this.trink.filter(function (q) { return Math.abs(q.x - o.x) < 0.05 && Math.abs(q.z - o.z) < 0.05; })[0]; if (this.sturm > 0) this.sturmGeld += w;
  if (T) { T.w += w; T.n++; T.neu = 1; } else { T = { x: o.x, z: o.z, w: w, n: 1, seit: this.t }; this.trink.push(T); } this.melde('trinkgeld', { t: T }); return T;
};
P.melde = function (a, o) { if (this.still) return; o = o || {}; o.a = a; this.ev.push(o); if (this.ev.length > 300) this.ev.shift(); };

/* Plan lesen: Maschinen, Gäste-Plätze, Durchreiche */
P.lese = function () {
  var M = this.karte, W = M.W, H = M.H, r, c, L = this; this.plaetze = []; this.pass = [];
  function geht(c, r, art) { var z = M.bei(c, r); return art ? z === art : z === ',' || z === '.' || z === 't' || z === ' '; }
  for (r = 0; r < H; r++) for (c = 0; c < W; c++) {
    var z = M.bei(c, r), s = z.toUpperCase().charCodeAt(0) - 65;
    if (z >= 'A' && z <= 'J') { this.st[s].schild = { x: c + 0.5, z: r + 0.5 }; }
    else if (z >= 'a' && z <= 'j') {
      var n = [[0, -1], [0, 1], [1, 0], [-1, 0]].filter(function (d) { return geht(c + d[0], r + d[1], ','); })[0] || [[0, -1], [0, 1], [1, 0], [-1, 0]].filter(function (d) { return geht(c + d[0], r + d[1]); })[0];
      this.st[s].ms.push({ x: c + 0.5, z: r + 0.5, ax: c + n[0], az: r + n[1], feld: M.i(c + n[0], r + n[1]), ri: Math.atan2(-n[0], -n[1]), dx: n[0], dz: n[1], frei: true, koch: 0 });
    }
    else if (z === '*') { var u = r + 1; while (M.bei(c, u) === '=' && u < H) u++; this.plaetze.push({ x: c + 0.5, z: r + 0.72, gast: M.i(c, r), bed: M.i(c, u), bx: c + 0.5, bz: u + 0.35, art: 'theke', tx: c + 0.5, tz: r + 1.5, ri: 0 }); }
    else if (z === 'u') {
      var b = null, bd = 1e9, t = null;
      for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
        if (M.bei(c + dc, r + dr) === 'o' && (!dr || !dc)) t = { x: c + dc + 0.5, z: r + dr + 0.5 };
        if (geht(c + dc, r + dr)) { var e = Math.abs(dc) + Math.abs(dr) + (dr < 0 ? 0.5 : 0); if (e < bd) { bd = e; b = M.i(c + dc, r + dr); } }
      }
      this.plaetze.push({ x: c + 0.5, z: r + 0.5, gast: M.i(c, r), bed: b, bx: b % W + 0.5, bz: ((b / W) | 0) + 0.5, art: 'tisch', tx: t ? t.x : c + 0.5, tz: t ? t.z : r + 0.5, ri: t ? Math.atan2(t.x - c - 0.5, t.z - r - 0.5) : 0 });
    }
    else if (z === '-') this.pass.push({ x: c + 0.5, z: r + 0.5, oben: M.i(c, r - 1), unten: M.i(c, r + 1), n: 0 });
  }
  this.st.forEach(function (s) { s.ms.sort(function (a, b) { return Math.hypot(a.x - s.schild.x, a.z - s.schild.z) - Math.hypot(b.x - s.schild.x, b.z - s.schild.z); }); });
  /* Theke zuerst (von der Mitte aus), dann die Tische */
  var mx = W / 2; this.plaetze.sort(function (a, b) { return (a.art === 'theke' ? 0 : 100) + Math.abs(a.x - mx) - ((b.art === 'theke' ? 0 : 100) + Math.abs(b.x - mx)); });
  if (this.art.spur) {
    var f = this.art.spur.fenster + VOR, fx = -1; for (c = 0; c < W; c++) if (M.bei(c, f) === '!') fx = c;
    this.fenster = { feld: M.i(fx - 1, f), x: fx - 0.35, z: f + 0.5, spur: this.art.spur.x };
  }
  /* Türen und Ein-/Ausgang */
  this.start0 = null;
  for (c = 0; c < W; c++) if (M.bei(c, 1) === ' ') { this.start0 = this.start0 || 1; }
};

/* ---------- Preise, Gewinne, Marken ---------- */
P.ersterPreis = function () { return 5 * this.teuer; };
P.bauPreis = function (i) { return i ? this.stufenPreis0(i) * 9 : this.ersterPreis(); };
P.stufenPreis0 = function (i) { return this.art.kosten0 * this.teuer * Math.pow(this.art.q, i); };
P.preis = function (i) { var s = this.st[i]; return s.L ? this.stufenPreis0(i) * Math.pow(this.art.wachs, s.L - 1) : this.bauPreis(i); };
K.marken = function (l) { var n = 0; while (n < D.MARKEN.length && D.MARKEN[n] <= l) n++; return n; };
P.naechsteMarke = function (i) { var l = this.st[i].L, m = D.MARKEN[K.marken(l)]; return m && m <= this.art.max ? m : 0; };
P.letzteMarke = function (i) { var n = K.marken(this.st[i].L); return n ? D.MARKEN[n - 1] : 0; };
P.malGericht = function (i) { var f = 1, m = this.art.mal, a = this.art.alle, j; for (j = 0; j < m.length; j++) if (this.ups['mal' + i + '.' + j]) f *= m[j]; for (j = 0; j < a.length; j++) if (this.ups['alle' + j]) f *= a[j]; return f; };
P.grundwert = function (i, l) { return this.art.preis0 * Math.pow(this.art.k, i) * l * Math.pow(2, K.marken(l)); };
P.wert = function (i, l) { return this.grundwert(i, l || this.st[i].L) * this.malGericht(i) * this.boni.mal; };
P.kochzeit = function (i, ich) {
  var t = D.GERICHTE[this.st[i].g].t, j; for (j = 0; j < this.art.kochA; j++) if (this.ups['koch' + j]) t /= D.KOCHZEIT[j].f;
  if (this.tag && this.tag.i === i) t /= K.TAG.flott; return Math.max(0.12, t / (1 + this.boni.kA / 100 + (ich ? this.boni.kI / 100 : 0)) / this.rF('koch'));
};
P.lauftempo = function (ich) {
  var v = 2.3, j; for (j = 0; j < this.art.tempo; j++) if (this.ups['tempo' + j]) v *= D.SCHUHE[j].f;
  return Math.min(16, v * (1 + this.boni.tA / 100) * (ich ? 1 + this.boni.tI / 100 : 1) * this.rF('lauf'));
};
P.schuhstufe = function () { var n = 0, j; for (j = 0; j < this.art.tempo; j++) if (this.ups['tempo' + j]) n = j + 1; return n; };
P.maschSoll = function (i) { var s = this.st[i], n = s.L ? 1 : 0, j; for (j = 0; j < this.art.marken2.length; j++) if (s.L >= this.art.marken2[j]) n++; return Math.min(n, this.art.masch, s.ms.length); };
P.kisten = function (i) { return this.maschSoll(i) - this.st[i].m; };

/* ---------- Einmal-Verbesserungen ---------- */
P.listeBauen = function () {
  var A = this.art, L = this, n = this.st.length, l = [], i, j, namen = D.VORNAMEN, nn = (this.stadt * 11 + this.nr * 5) % namen.length;
  /* Preisspanne des Ladens: vom ersten Ausbau bis zur letzten Stufe des teuersten Gerichts */
  var lo = Math.log(this.stufenPreis0(0) * 12), hi = Math.log(this.stufenPreis0(n - 1) * Math.pow(A.wachs, A.max * 0.86));
  function an(f) { return Math.exp(lo + (hi - lo) * Math.pow(f, A.kurve || 1.8)); }
  function add(id, sym, name, txt, preis, w, mehr) { var u = { id: id, sym: sym, name: name, txt: txt, preis: preis, w: w }; for (var k in mehr) u[k] = mehr[k]; l.push(u); }
  /* Gericht ×3, ×5, ×10 …: gekoppelt an den Preis der Stufe, bei der sie dran sind */
  for (i = 0; i < n; i++) for (j = 0; j < A.mal.length; j++) {
    var s0 = Math.min(18, A.max * 0.45), stufe = s0 + (A.max * 0.88 - s0) * Math.pow(A.mal.length > 1 ? j / (A.mal.length - 1) : 0.3, 1.25);
    add('mal' + i + '.' + j, L.st[i].g, D.MALNAMEN[j], D.GERICHTE[L.st[i].g].n + ' – ganancia ×' + A.mal[j], L.stufenPreis0(i) * Math.pow(A.wachs, stufe) * (6 + 2 * j), 'mal', { i: i, f: A.mal[j], nr: j });
  }
  function reihe(liste, von, bis, fn) { for (var k = 0; k < liste.length; k++) fn(k, liste[k], an(von + (bis - von) * (liste.length > 1 ? k / (liste.length - 1) : 0.3))); }
  function name() { return namen[nn++ % namen.length]; }
  if (A.helfer) reihe(A.helfer, 0.05, 0.74, function (k, z, p) { add('helfer' + k, 'helfer', name() + ' se une', '+' + z + ' en el equipo', p, 'helfer', { z: z, rolle: 'A' }); });
  if (A.koch) reihe(A.koch, 0.08, 0.78, function (k, z, p) { add('koch_' + k, 'koch', z > 1 ? z + ' cocineros nuevos' : name() + ' ayuda a cocinar', '+' + z + (z > 1 ? ' cocineros' : ' cocinero'), p, 'helfer', { z: z, rolle: 'K' }); });
  if (A.service) reihe(A.service, 0.14, 0.8, function (k, z, p) { add('serv' + k, 'service', z > 1 ? z + ' camareros nuevos' : name() + ' ayuda a servir', '+' + z + (z > 1 ? ' camareros' : ' camarero'), p, 'helfer', { z: z, rolle: 'S' }); });
  reihe(A.gaeste, 0.02, 0.7, function (k, z, p) { add('gast' + k, 'gast', ['Poner un Cartel', 'Más Espacio', 'Folletos', 'Buena Reseña', 'Mesas Nuevas', 'Salir en el Diario', 'Anuncio de Radio', 'Autobús Turístico', 'Casa Llena'][k] || 'Más Clientes', '+' + z + (z > 1 ? ' clientes' : ' cliente') + ' a la vez', p, 'gast', { z: z }); });
  if (A.autos) reihe(A.autos, 0.2, 0.66, function (k, z, p) { add('auto' + k, 'auto', ['Abrir la Ventanilla', 'Segundo Carril', 'Letrero Luminoso', 'Cartel de Autopista'][k], '+1 auto en la fila', p, 'auto', { z: z }); });
  for (j = 0; j < A.tempo; j++) add('tempo' + j, 'schuh' + j, D.SCHUHE[j].n, D.SCHUHE[j].t, an(0.16 + 0.62 * j / Math.max(1, A.tempo - 1) * (A.tempo > 1 ? 1 : 0)), 'tempo', { f: D.SCHUHE[j].f, nr: j });
  for (j = 0; j < A.kochA; j++) add('koch' + j, 'zeit', D.KOCHZEIT[j].n, D.KOCHZEIT[j].t, an(0.3 + 0.44 * j / Math.max(1, A.kochA - 1) * (A.kochA > 1 ? 1 : 0)), 'zeit', { f: D.KOCHZEIT[j].f, nr: j });
  for (j = 0; j < A.alle.length; j++) add('alle' + j, 'alle', D.ALLENAMEN[j], 'Todo da ×' + A.alle[j], an(0.46 + 0.42 * (A.alle.length > 1 ? j / (A.alle.length - 1) : 0.4)), 'alle', { f: A.alle[j], nr: j });
  l.forEach(function (u) { u.preis = K.rund(u.preis); });
  l.sort(function (a, b) { return a.preis - b.preis; });
  this.liste = l;
};
K.rund = function (v) { if (v < 100) return Math.max(1, Math.round(v)); var e = Math.pow(10, Math.floor(Math.log10(v)) - 1); return Math.round(v / e) * e; };
/* Sichtbar: noch nicht gekauft, Gericht schon gebaut, und nicht zu weit weg (höchstens die nächsten 3 unbezahlbaren) */
P.offen = function () {
  var L = this, weit = 0, mal = {}, aus = [], i, u; if (!this.st[0].L) return aus;
  for (i = 0; i < this.liste.length; i++) {
    u = this.liste[i]; if (this.ups[u.id]) continue;
    if (u.w === 'mal' && !this.st[u.i].L) continue;
    if (u.preis > this.geld && ++weit > 4) break; aus.push(u);
  }
  return aus;
};
/* Die ganze Liste fürs Fenster „Verbessern“: alles, was noch nicht gekauft ist. gesperrt = das Gericht dazu steht noch nicht */
P.alle = function () { var L = this; return this.liste.filter(function (u) { return !L.ups[u.id]; }); };
P.gesperrt = function (u) { return !this.st[0].L || u.w === 'mal' && !this.st[u.i].L; };
/* Festhängen gibt es nicht: ohne erste Station kommt kein Geld herein. Darum sind Verbesserungen bis dahin zu (gesperrt),
   und wer aus einer alten Fassung ohne Station und ohne Geld kommt, bekommt den Preis der ersten Station geschenkt. */
P.rette = function () { if (!this.st[0].L && this.geld < this.bauPreis(0)) this.geld = this.bauPreis(0); };
P.kaufUp = function (id) {
  var u = this.liste.filter(function (x) { return x.id === id; })[0]; if (!u || this.ups[id] || this.geld < u.preis || this.gesperrt(u)) return false;
  this.geld -= u.preis; this.ups[id] = 1; this.auffrischen(true); this.melde('up', { u: u }); return true;
};
/* Nur die erste Station muss zuerst stehen – danach jede, die man bezahlen kann */
P.baubar = function (i) { return !i || this.st[0].L > 0; };
P.kaufStufe = function (i) {
  var s = this.st[i], p = this.preis(i); if (s.L >= this.art.max || this.geld < p || !this.baubar(i)) return false;
  var vor = K.marken(s.L); this.geld -= p; s.L++;
  if (s.L === 1) { s.m = 1; this.melde('gebaut', { i: i }); }
  if (K.marken(s.L) > vor) this.melde('stern', { i: i, n: K.marken(s.L), L: s.L });
  if (this.kisten(i) > 0 && this.art.marken2.indexOf(s.L) >= 0) this.melde('kiste', { i: i });
  if (s.L >= this.art.max) this.melde('max', { i: i });
  return true;
};
P.oeffne = function (i) { if (this.kisten(i) < 1) return false; this.st[i].m++; this.melde('maschine', { i: i, m: this.st[i].m }); return true; };
P.alleMax = function () { for (var i = 0; i < this.st.length; i++) if (this.st[i].L < this.art.max || this.kisten(i) > 0) return false; return true; };
P.umbauPreis = function () { return K.rund(this.stufenPreis0(this.st.length - 1) * Math.pow(this.art.wachs, this.art.max - 1) * this.art.ziel); };
P.kannUmbauen = function () { return this.alleMax() && this.geld >= this.umbauPreis(); };
P.fortschritt = function () { var s = 0, m = this.art.max, i, n = this.st.length, w = Math.log(this.art.wachs) * m; for (i = 0; i < n; i++) s += this.st[i].L / m; s = s / n * 0.94; if (this.alleMax()) s = 0.94 + 0.06 * Math.min(1, this.geld / this.umbauPreis()); return Math.min(1, s); };

/* ---------- Leute und Gäste-Plätze nach den Käufen ---------- */
P.auffrischen = function (neu) {
  var A = this.art, L = this, soll = A.start.split(''), g = A.gaeste0, a = 0, i;
  this.boni = this.mitRezept(K.boni(this.meta));
  this.liste.forEach(function (u) { if (!L.ups[u.id]) return; if (u.w === 'helfer') for (i = 0; i < u.z; i++) soll.push(u.rolle); if (u.w === 'gast') g += u.z; if (u.w === 'auto') a += u.z; });
  while (this.leute.length < soll.length) {
    var n = this.leute.length, rolle = soll[n], f = this.warteFeld(rolle, n);
    this.leute.push({ id: n, ich: n === 0, rolle: rolle, x: f % this.karte.W + 0.5, z: ((f / this.karte.W) | 0) + 0.5, feld: f, heim: f, ri: 0, zu: 'frei', weg: null, wi: 0, uhr: 0, traegt: null, lauf: 0, faul: 0, neu: neu ? 1 : 0 });
    if (neu) this.melde('neu', { id: n });
  }
  this.maxGaeste = Math.min(g, this.plaetze.length); this.maxAutos = a;
};
/* Wo stehen Leute, wenn nichts zu tun ist? Köche in der Küche, Bedienung an der Theke */
P.warteFeld = function (rolle, n) {
  if (!this.wf) {
    var M = this.karte, k = [], s = [], r, c, passR = -1, L = this; if (this.pass.length) passR = (this.pass[0].z | 0);
    for (r = 0; r < M.H; r++) for (c = 0; c < M.W; c++) if (M.bei(c, r) === ',') { if (passR >= 0 && r < passR) s.push(M.i(c, r)); else k.push(M.i(c, r)); }
    if (passR >= 0 && !s.length) for (r = passR - 1; r > passR - 3; r--) for (c = 0; c < M.W; c++) if (M.bei(c, r) === '.') s.push(M.i(c, r));
    var an = {}; this.st.forEach(function (x) { x.ms.forEach(function (m) { an[m.feld] = 1; }); }); this.plaetze.forEach(function (p) { an[p.bed] = 1; });
    function sort(l, hoch) { var mx = M.W / 2; return l.sort(function (a, b) { var ra = (a / M.W) | 0, rb = (b / M.W) | 0; return (an[a] ? 50 : 0) + (hoch ? ra : 0) * 1.2 + Math.abs(a % M.W + 0.5 - mx) - ((an[b] ? 50 : 0) + (hoch ? rb : 0) * 1.2 + Math.abs(b % M.W + 0.5 - mx)); }); }
    this.wf = { K: sort(k, 1), S: sort(s.length ? s : k.slice(), 0) };
  }
  var l = this.wf[rolle === 'S' ? 'S' : 'K']; return l[n * 2 % l.length] || l[0];
};

/* ================= Tagesgericht =================
   Du suchst ein Gericht aus: 3 Minuten lang bestellen es fast alle Gäste. Danach ruht die Tafel (echte Zeit); in einem neuen Laden ist sie sofort bereit.
   Stauen sich schon viele Bestellungen dafür, nimmt der nächste Gast etwas anderes – so steht die Küche nie still. */
K.TAG = { an: 180, ruhe: 180, voll: 4, plus: 6, flott: 1.2 };   /* flott: Die Küche ist darauf eingestellt */
P.tagRuhe = function () { if (this.tag) return 0; var r = ((this.tagAb || 0) - Date.now()) / 1000; if (r > K.TAG.ruhe) { this.tagAb = Date.now() + K.TAG.ruhe * 1000; r = K.TAG.ruhe; } return Math.max(0, r); };
P.schlange = function (i) { var n = 0, k, g; for (k = 0; k < this.gaeste.length; k++) { g = this.gaeste[k]; if (g.i === i && g.zu !== 'fertig' && g.zu !== 'geht') n += Math.max(0, g.n - g.an); } return n; };
P.tagPlatz = function (i) { return this.schlange(i) < this.st[i].m * K.TAG.voll + K.TAG.plus; };
P.waehle = function (l) { var t = this.tag, s = null, k; if (t) for (k = 0; k < l.length; k++) if (l[k].i === t.i) s = l[k]; return s && this.schlange(t.i) < s.m * K.TAG.voll + K.TAG.plus ? s : wahl(l); };   /* l = mögliche Stationen; geht auch mit einer Auswahl (Events) */
P.stelleTag = function (i) {
  var s = this.st[i], L = this; if (!s || !s.L || this.tag && this.tag.i === i) return false;
  if (this.tag) this.tag.i = i; else { if (this.tagRuhe() > 0) return false; this.tag = { i: i, rest: K.TAG.an, geld: 0 }; }
  /* wer noch nicht bestellt hat, überlegt es sich gleich */
  this.gaeste.forEach(function (g) { if (g.i !== i && !g.an && !g.hat && (g.zu === 'kommt' || g.zu === 'wartet' || g.zu === 'faehrt') && L.tagPlatz(i)) g.i = i; });
  this.melde('tag', { an: true, i: i }); return true;
};
/* Was würde Gericht i als Tagesgericht je Sekunde ungefähr bringen? (Portionen, die Küche und Leute schaffen, mal Wert) */
P.tagWert = function (i) {
  var s = this.st[i], L = this, alt = this.tag; if (!s || !s.L) return 0; this.tag = { i: i }; var v = this.lauftempo(false), t = this.kochzeit(i), nk = 0, B = this.boni; this.tag = alt; this.leute.forEach(function (a) { if (a.rolle !== 'S') nk++; });
  var d = this.karte.W * 0.42, sch = s.m / (t + 1.2 / v), kr = nk / (t + 2 * d / v + 0.4), an = (this.maxGaeste + this.maxAutos) * 1.8 / ((this.karte.W * 0.9 + 6) / (2.6 * B.tresor.teppich) + 0.9 / B.tresor.kasse + 1.8 * t * 0.6 + 2 * d / v + 0.7);
  return this.wert(i) * Math.pow(Math.pow(sch, -4) + Math.pow(kr, -4) + Math.pow(an, -4), -0.25);
};
/* Lohnt sich ein Wechsel deutlich? → Nummer des besseren Gerichts, sonst −1 */
P.tagBesser = function () { var t = this.tag, b; if (!t || t.rest < 12) return -1; b = this.tagBestes(); return b >= 0 && b !== t.i && this.tagWert(b) > 1.3 * this.tagWert(t.i) ? b : -1; };
P.tagBestes = function () { var b = -1, bw = 0, i, w; for (i = 0; i < this.st.length; i++) { w = this.tagWert(i); if (w > bw) { bw = w; b = i; } } return b; };
P.tagSchritt = function (dt) { var t = this.tag; if (!t) return; t.rest -= dt; if (t.rest > 0) return; this.tag = null; this.tagAb = Date.now() + K.TAG.ruhe * 1000; this.melde('tag', { an: false, i: t.i, w: t.geld }); };

/* ================= Ein kleiner Zeitschritt ================= */
var EST = [1, 1, 2, 2, 2, 3];
P.neuerGast = function (platz) {
  var B = this.boni, offenGerichte = this.st.filter(function (s) { return s.L > 0; }), g; if (!offenGerichte.length) return;
  var links = ZUF() < 0.5, W = this.karte.W, st = this.waehle(offenGerichte), zeile = 1 + (ZUF() * 3 | 0);
  var fern = this.zeit < 12 ? 0.6 : 3.5; g = { x: links ? -fern - ZUF() * 3 : W + fern + ZUF() * 3, z: zeile + 0.5, platz: platz, zu: 'kommt', i: st.i, n: wahl(EST) * (this.regel && this.regel.menge || 1), an: 0, hat: 0, weg: null, wi: 0, ri: 0, uhr: 0, art: (ZUF() * 1e6) | 0, lauf: 0, gold: ZUF() * 100 < B.gold, sturm: this.sturm > 0 ? 1 : 0, sauer: 0, feld: this.karte.i(links ? 0 : W - 1, zeile) };
  if (this.tuerFeld === undefined) { this.tuerFeld = null; }
  g.weg = [{ x: g.x, z: g.z }].concat(this.karte.weg(g.feld, platz.gast, 'G')); var e = g.weg[g.weg.length - 1]; g.weg = g.weg.slice(0, -1).concat([{ x: platz.x, z: platz.z }]);
  platz.von = g; this.gaeste.push(g);
};
P.neuesAuto = function () {
  var o = this.st.filter(function (s) { return s.L > 0; }); if (!o.length) return;
  var st = this.waehle(o); this.gaeste.push({ auto: true, x: this.fenster.spur, z: -9, platz: null, zu: 'faehrt', i: st.i, n: 1 + wahl(EST), an: 0, hat: 0, ri: 0, uhr: 0, art: (ZUF() * 1e6) | 0, v: 0, gold: ZUF() * 100 < this.boni.gold, lauf: 0 });
};
function gehe(o, v, dt) {   /* true = da */
  var w = o.weg; if (!w) return true; var rest = v * dt;
  while (o.wi < w.length) {
    var p = w[o.wi], dx = p.x - o.x, dz = p.z - o.z, l = Math.hypot(dx, dz);
    if (l > 1e-3) { o.ri = Math.atan2(dx, dz); }
    if (l > rest) { o.x += dx / l * rest; o.z += dz / l * rest; o.lauf += rest; return false; }
    o.x = p.x; o.z = p.z; o.lauf += l; rest -= l; o.wi++;
  }
  o.weg = null; return true;
}
P.schick = function (a, feld, zx, zz) { var w = this.karte.weg(a.feld, feld, 'P').slice(); a.feld = feld; if (zx !== undefined) w[w.length - 1] = { x: zx, z: zz }; w[0] = { x: a.x, z: a.z }; a.weg = w; a.wi = 0; };
P.kasse = function (w, x, z, q, i, gold) { w *= (this.turbo > 0 ? this.boni.tresor.schub : 1) * this.rF('geld'); if (gold) w *= 16; this.geld += w; this.ges += w; this.sek = (this.sek || 0) + w; this.verkauft++; if (this.tag && this.tag.i === i) this.tag.geld += w; this.melde('muenze', { x: x, z: z, w: w, q: q, i: i, gold: gold }); return w; };

P.schritt = function (dt) {
  var L = this, B = this.boni, i, g, a, p, n; this.t += dt; this.zeit += dt; if (this.turbo > 0) this.turbo = Math.max(0, this.turbo - dt); this.taktSchritt(dt); this.tagSchritt(dt);
  /* Einnahmen je Sekunde (gleitend) */
  this.rt = (this.rt || 0) + dt; if (this.rt >= 1) { var k = this.t < 25 ? 0.12 : 0.035; this.rate += ((this.sek || 0) / this.rt - this.rate) * k; this.sek = 0; this.rt = 0; }
  /* Gäste nachrücken */
  this.nach = (this.nach || 0) - dt;
  if (this.nach <= 0) {
    var frei = null; n = 0; for (i = 0; i < this.plaetze.length && i < this.maxGaeste; i++) if (!this.plaetze[i].von) { frei = this.plaetze[i]; break; }
    if (frei) this.neuerGast(frei);
    if (this.maxAutos) { n = 0; for (i = 0; i < this.gaeste.length; i++) if (this.gaeste[i].auto && this.gaeste[i].zu !== 'geht') n++; if (n < this.maxAutos) this.neuesAuto(); }
    this.nach = (0.25 + ZUF() * 0.35) / this.rF('gast');
  }
  var vG = 2.6 * B.tresor.teppich * this.rF('gast'), W = this.karte.W;
  for (i = this.gaeste.length - 1; i >= 0; i--) {
    g = this.gaeste[i];
    if (g.auto) { this.autoSchritt(g, dt); if (g.weg_) this.gaeste.splice(i, 1); continue; }
    if (g.zu === 'kommt') { if (gehe(g, vG, dt)) { g.ri = g.platz.ri; g.zu = B.bestell ? 'bestellt' : 'wartet'; g.da = this.t; if (B.bestell) this.melde('bestellt', { g: g }); } }
    else if (g.zu === 'fertig') { g.uhr -= dt; if (g.uhr <= 0) { g.zu = 'geht'; g.platz.von = null; var li = ZUF() < 0.5, ze = 1 + (ZUF() * 3 | 0); g.weg = this.karte.weg(g.platz.gast, this.karte.i(li ? 0 : W - 1, ze), 'G').concat([{ x: li ? -5 : W + 5, z: ze + 0.5 }]); g.wi = 0; } }
    else if (g.zu === 'geht') { if (gehe(g, vG * 1.15, dt)) this.gaeste.splice(i, 1); }
  }
  for (i = 0; i < this.leute.length; i++) this.arbeite(this.leute[i], dt);
  this.raeumUhr = (this.raeumUhr || 0) + dt; if (this.raeumUhr > 0.5) { this.raeumUhr = 0; this.raeumeTheke(); }
  /* Haustier sammelt Trinkgeld */
  if (B.trink) { this.tierUhr = (this.tierUhr || 0) + dt; if (this.tierUhr >= B.trink) { this.tierUhr = 0; if (this.trink.length) this.melde('tier', { n: this.trink.length }); while (this.trink.length) this.nimmTrink(0, true); } }
};
/* Steht etwas auf der Theke, dessen Gast schon weg ist? Dann bekommt es der Nächste, der dasselbe möchte – will es keiner, kommt es weg */
P.raeumeTheke = function () {
  for (var i = this.ablage.length - 1; i >= 0; i--) {
    var x = this.ablage[i], g = x.t && x.t.g, j, o, neu = null; if (!g || x.wer || g.zu === 'bestellt' || g.zu === 'faehrt') continue;
    for (j = 0; j < this.gaeste.length; j++) { o = this.gaeste[j]; if (o.zu === 'bestellt' && o.i === x.t.i && o.an < o.n) { neu = o; break; } }
    if (neu) { neu.an += x.t.n; neu.n = Math.max(neu.n, neu.an); x.t.g = neu; } else { this.ablage.splice(i, 1); x.p.n--; }
  }
};
P.autoSchritt = function (g, dt) {
  var F = this.fenster, vor = 0, i, o, ziel; for (i = 0; i < this.gaeste.length; i++) { o = this.gaeste[i]; if (o.auto && o !== g && o.zu !== 'geht' && o.z > g.z) vor++; }
  ziel = g.zu === 'geht' ? this.karte.H + 12 : F.z - vor * 3.1; var d = ziel - g.z, v = Math.min(7 * this.boni.tresor.teppich, Math.max(0, d) * 2.2 + (d > 0.02 ? 0.25 : 0));
  g.v += (v - g.v) * Math.min(1, dt * 6); if (d > 0) { g.z = Math.min(ziel, g.z + g.v * dt); } g.vorn = !vor && Math.abs(F.z - g.z) < 0.25 && g.zu !== 'geht';
  if (g.zu === 'faehrt' && g.z > F.z - 3.1 * 3.4) { g.uhr += dt; if (g.uhr > 1.2) { g.zu = 'bestellt'; this.melde('bestellt', { g: g }); } }
  if (g.zu === 'fertig') { g.uhr -= dt; if (g.uhr <= 0) g.zu = 'geht'; }
  if (g.zu === 'geht' && g.z > this.karte.H + 11) g.weg_ = true;
};
/* Wert einer Portion: Episch ×26 (q = 2), Perfekt ×6 oder mehr (q = 1), normal. Beides und Doppelt bringen NUR Items (Kleidung, Werkzeug, Haustiere, Stadt-Rezepte), nie als Laden-Verbesserung */
P.guete = function (a) { var B = this.boni, r = ZUF() * 100; if (r < B.gA) return 2; r = ZUF() * 100; return r < Math.min(100, B.pA + (a.ich ? B.pI + 3 : 0)) ? 1 : 0; };
P.faktor = function (q) { return q === 2 ? 26 : q === 1 ? 6 * (1 + (this.boni.pF ? this.boni.pF - 1 : 0)) : 1; };

/* ---------- Was macht ein Mitarbeiter als Nächstes? ---------- */
P.arbeite = function (a, dt) {
  var L = this, B = this.boni, v = this.lauftempo(a.ich), g = a.g, m = a.ma, k;
  switch (a.zu) {
    case 'frei':
      a.uhr -= dt; if (a.uhr > 0) return; a.uhr = 0.08;
      if (this.suche(a)) { a.faul = 0; return; }
      a.faul += 0.08; if (a.faul > 1.2 && a.feld !== a.heim) { this.schick(a, a.heim); a.zu = 'heim'; } return;
    case 'heim': a.uhr -= dt; if (a.uhr <= 0) { a.uhr = 0.12; var fx = a.x | 0, fz = a.z | 0, f = this.karte.i(fx, fz); if (this.karte.kP[f]) { var alt = a.feld; a.feld = f; if (this.suche(a)) { a.faul = 0; return; } a.feld = alt; } } if (gehe(a, v * 0.7, dt)) { a.zu = 'frei'; a.ri = a.rolle === 'S' ? Math.PI : Math.PI; } return;
    case 'zumGast': if (gehe(a, v, dt)) { a.zu = 'nimmtAuf'; a.uhr = 0.9 / B.tresor.kasse; a.voll = a.uhr; a.ri = Math.atan2(g.platz.x - a.x, g.platz.z - a.z); } return;
    case 'nimmtAuf': a.uhr -= dt; if (a.uhr <= 0) { g.zu = 'bestellt'; g.auf = null; this.melde('bestellt', { g: g }); a.zu = 'frei'; a.uhr = 0; this.arbeite(a, 0); } return;
    case 'zurMaschine':
      if (gehe(a, v, dt)) { a.ri = m.ri; a.zu = 'kocht'; a.sofort = ZUF() * 100 < Math.min(100, B.sA + (a.ich ? B.sI : 0)); a.voll = a.uhr = a.sofort ? 0.1 : this.kochzeit(a.i, a.ich); m.koch = 1; } return;
    case 'kocht':
      a.uhr -= dt; if (a.uhr > 0) return; m.koch = 0; m.frei = true;
      a.traegt = { i: a.i, q: this.guete(a), n: ZUF() * 100 < B.dA ? 2 : 1, g: g, ich: a.ich }; if (a.traegt.q || a.sofort || a.traegt.n > 1) this.melde('gut', { x: m.x, z: m.z, q: a.traegt.q, sofort: a.sofort, n: a.traegt.n });
      if (a.traegt.n > 1) { if (g.an >= g.n) { g.n += g.nochmal ? 1 : 2; g.nochmal = 1; } g.an++; }   /* Die Extraportion zählt als gekocht (sonst bleibt am Ende eine stehen, die keiner abholt). Wer schon alles hatte, bestellt vor Freude noch eine nach – aber nur einmal, sonst geht er bei 100 % Doppelt nie */
      if (a.rolle === 'K') { p = this.freiePass(a); a.pass = p; p.n++; this.schick(a, p.unten, p.x, ((p.unten / this.karte.W) | 0) + 0.3); a.zu = 'zurAblage'; }
      else { this.schick(a, g.platz.bed, g.platz.bx, g.platz.bz); a.zu = 'bringt'; } return;
    case 'zurAblage':
      if (gehe(a, v, dt)) { a.ri = Math.PI; this.ablage.push({ t: a.traegt, p: a.pass, seit: this.t, h: a.pass.h = ((a.pass.h || 0) + 1) % 3 }); a.traegt = null; a.zu = 'frei'; a.uhr = 0; } return;
    case 'zurPass':
      if (gehe(a, v, dt)) { a.ri = 0; k = this.ablage.indexOf(a.abl); this.ablage.splice(k, 1); a.abl.p.n--; a.traegt = a.abl.t; a.abl = null; g = a.g; if (g.auto) this.schick(a, this.fenster.feld, this.fenster.x, this.fenster.z); else this.schick(a, g.platz.bed, g.platz.bx, g.platz.bz); a.zu = 'bringt'; } return;
    case 'bringt':
      if (gehe(a, v, dt)) { if (g.auto) a.ri = Math.PI / 2; else a.ri = Math.atan2(g.platz.x - a.x, g.platz.z - a.z); a.zu = 'gibt'; a.uhr = 0.12; } return;
    case 'gibt':
      a.uhr -= dt; if (a.uhr > 0) return; this.uebergabe(a, g); a.zu = 'frei'; a.uhr = 0; return;
  }
  var p;
};
P.uebergabe = function (a, g) {
  var t = a.traegt, j, w = this.wert(t.i) * this.faktor(t.q) * (t.ich && this.boni.bringt ? this.boni.bringt : 1); a.traegt = null;
  for (j = 0; j < t.n; j++) { g.hat++; g.q = Math.max(g.q || 0, t.q); g.summe = (g.summe || 0) + this.kasse(w, g.auto ? this.fenster.x + 1.2 : g.platz.tx, g.auto ? this.fenster.z : g.platz.tz, t.q, t.i, g.gold); }
  if (g.hat >= g.n && (g.zu === 'bestellt' || g.zu === 'faehrt')) {
    if (ZUF() * 100 < Math.min(80, this.boni.nA)) { g.n++; this.melde('nach', { g: g }); return; }
    g.zu = 'fertig'; g.uhr = 0.35; this.bedient++; this.melde('satt', { g: g });
    if (!g.auto) { var glas = ZUF() * 100 < this.boni.tresor.glas; if (glas || g.sturm) this.lassTrink(g, g.summe * (glas ? 2 : K.STURMTIPP) * this.boni.tresor.schwein); }   /* wer beim Ansturm kommt, lässt immer etwas liegen */
  }
};
/* Ein Tipp nimmt alles Trinkgeld in der Nähe mit */
P.nimmTrinkBei = function (k) {
  var L = this, t = this.trink[k], s = 0, l; if (!t) return 0; l = this.trink.filter(function (o) { return Math.hypot(o.x - t.x, o.z - t.z) < 1.7; }); this.trink = this.trink.filter(function (o) { return l.indexOf(o) < 0; });
  l.forEach(function (o) { s += o.w; }); this.geld += s; this.ges += s; l.forEach(function (o, i) { L.melde('trinkweg', { t: i ? o : { x: t.x, z: t.z, w: s, n: o.n }, still: i > 0 }); }); return s;
};
P.nimmTrink = function (k, tier) { var t = this.trink.splice(k, 1)[0]; if (!t) return 0; this.geld += t.w; this.ges += t.w; this.melde('trinkweg', { t: t, tier: tier }); return t.w; };
P.freiePass = function (a) { var b = null, bd = 1e9; for (var i = 0; i < this.pass.length; i++) { var p = this.pass[i], d = Math.abs(p.x - a.x) + p.n * 2.5 + Math.abs(p.x - this.karte.W / 2) * 0.35; if (d < bd) { bd = d; b = p; } } return b; };
P.suche = function (a) {
  var i, g, best = null, bd = 1e9, d, S = this.st, M = this.karte;
  if (a.rolle === 'S') {   /* fertige Teller zuerst – der älteste, dann aufnehmen */
    for (i = 0; i < this.ablage.length; i++) { var x = this.ablage[i]; if (x.wer) continue; if (x.t.g.auto && !x.t.g.vorn) continue; d = x.seit * 3 + Math.abs(x.p.x - a.x) * 0.3; if (d < bd) { bd = d; best = x; } }
    if (best && best.p) { best.wer = a; a.abl = best; a.g = best.t.g; this.schick(a, best.p.oben, best.p.x, ((best.p.oben / M.W) | 0) + 0.7); a.zu = 'zurPass'; }
  }
  if (a.rolle !== 'K' && !(best && a.zu === 'zurPass')) {
    best = null; bd = 1e9;
    for (i = 0; i < this.gaeste.length; i++) { g = this.gaeste[i]; if (g.zu !== 'wartet' || g.auf) continue; d = g.da * 1.5 + Math.hypot(g.platz.x - a.x, g.platz.z - a.z); if (d < bd) { bd = d; best = g; } }
    if (best) { best.auf = a; a.g = best; this.schick(a, best.platz.bed, best.platz.bx, best.platz.bz); a.zu = 'zumGast'; return true; }
  }
  if (a.zu === 'zurPass') return true;
  if (a.rolle === 'S') return false;
  best = null; bd = 1e9; var bm = null;
  for (i = 0; i < this.gaeste.length; i++) {
    g = this.gaeste[i]; if (g.zu !== 'bestellt' || g.an >= g.n) continue; var s = S[g.i], m = null, md = 1e9, j;
    for (j = 0; j < s.m; j++) if (s.ms[j].frei) { d = Math.abs(s.ms[j].x - a.x) + Math.abs(s.ms[j].z - a.z); if (d < md) { md = d; m = s.ms[j]; } }
    if (!m) continue; d = (g.da || this.t) * 2 + md * 0.6; if (d < bd) { bd = d; best = g; bm = m; }
  }
  if (!best) return false;
  best.an++; bm.frei = false; a.g = best; a.ma = bm; a.i = best.i; this.schick(a, bm.feld, bm.ax + 0.5 - bm.dx * 0.18, bm.az + 0.5 - bm.dz * 0.18); a.zu = 'zurMaschine'; return true;
};

/* ---------- „Bester Kauf“: was bringt je Münze am meisten? ---------- */
/* Wie groß ist der Anteil von Gericht s an den Bestellungen? Läuft ein Tagesgericht, bestellen es fast alle – dann lohnt sich auch der Ausbau dort am meisten */
P.anteil = function (s, n) { var t = this.tag, q; if (!t || n < 2 || !this.st[t.i].L) return 1 / n; q = 0.75 * Math.min(1, t.rest / 60); return (1 - q) / n + (s.i === t.i ? q : 0); };
P.modell = function (extra) {   /* grobe Rechnung: wie viele Portionen je Sekunde, mal Durchschnittswert */
  var L = this, A = this.art, e = extra || {}, offen = this.st.filter(function (s) { return s.L > 0; }), n = offen.length; if (!n) return 0;
  var lt = { A: 0, K: 0, S: 0 }, v = this.lauftempo(false) * (e.tempo || 1), kt = 0, w = 0, ms = 1e9, B = this.boni; this.leute.forEach(function (a) { lt[a.rolle]++; }); if (e.rolle) lt[e.rolle] += e.z;
  offen.forEach(function (s) { var t = L.kochzeit(s.i) / (e.zeit || 1), a = L.anteil(s, n); kt += t * a; w += L.wert(s.i) * (e.i === s.i ? e.f : 1) * a; ms = Math.min(ms, s.m / a / (t + 1.2 / v)); });
  if (e.alle) w *= e.alle; var d = this.karte.W * 0.42, gaeste = this.maxGaeste + this.maxAutos + (e.gast || 0), wege = this.karte.W * 0.9 + 6;
  var kraft = lt.A ? lt.A / (kt + 2 * d / v + (0.9 / B.tresor.kasse + d / v) / 1.8 + 0.2) : Math.min(lt.K / (kt + 2 * d / v), lt.S / ((2 * d / v + 0.2) + (0.9 / B.tresor.kasse + d / v) / 1.8));
  var andrang = gaeste * 1.8 / (wege / (2.6 * B.tresor.teppich) + 0.9 / B.tresor.kasse + 1.8 * kt * 0.6 + 2 * d / v + 0.7);
  var u = Math.pow(Math.pow(kraft, -4) + Math.pow(andrang, -4) + Math.pow(ms, -4), -0.25); return u * w;
};
P.nutzen = function (u) { var j = this.modell(), e = u.w === 'mal' ? { i: u.i, f: u.f } : u.w === 'alle' ? { alle: u.f } : u.w === 'helfer' ? { rolle: u.rolle, z: u.z } : u.w === 'gast' || u.w === 'auto' ? { gast: u.z } : u.w === 'tempo' ? { tempo: u.f } : { zeit: u.f }; return j ? this.modell(e) / j - 1 : 0; };
P.besterKauf = function () {
  var best = null, bw = 0, i, w, L = this, n = 0;
  this.offen().forEach(function (u) { if (u.preis > L.geld) return; w = Math.max(0.01, L.nutzen(u)) / u.preis; if (w > bw) { bw = w; best = { u: u }; } });
  var j = this.modell(), offen = this.st.filter(function (s) { return s.L > 0; }).length;
  for (i = 0; i < this.st.length; i++) {
    var s = this.st[i], p = this.preis(i); if (s.L >= this.art.max || p > this.geld || !this.baubar(i)) continue;
    if (!s.L) w = (this.tag ? 2.2 : 0.9) / p;   /* neues Gericht: läuft ein Tagesgericht, zählt es erst recht – sonst hinge man am alten fest */ else { var l2 = Math.min(this.art.max, Math.max(s.L + 1, this.naechsteMarke(i) || s.L + 1)), kosten = p * (Math.pow(this.art.wachs, l2 - s.L) - 1) / (this.art.wachs - 1); w = j ? Math.max(this.wert(i, s.L + 1) - this.wert(i), (this.wert(i, l2) - this.wert(i)) * p / kosten) * this.anteil(s, offen) / (this.durchschnitt() || 1) / p : 1 / p; }
    if (w > bw) { bw = w; best = { i: i }; }
  }
  return best;
};
P.durchschnitt = function () { var s = 0, n = 0, L = this; this.st.forEach(function (x) { if (x.L) n++; }); this.st.forEach(function (x) { if (x.L) s += L.wert(x.i) * L.anteil(x, n); }); return s; };

/* ================= Meta: Kisten, Teile, Verschmelzen ================= */
/* Rev 181 hatte kurz drei Tresor-Plätze für Perfekt, Doppelt und Episch. Die Edelsteine dafür gibt es zurück */
K.tresorZurueck = function (meta) {
  var t = meta.tresor || {}, z = 0; [['fein', 10, 1.22], ['zwei', 10, 1.24], ['glanz', 16, 1.22]].forEach(function (x) { for (var i = 0; i < (t[x[0]] || 0); i++) z += Math.round(x[1] * Math.pow(x[2], i)); delete t[x[0]]; });
  meta.edel += z; return z;
};
K.neueMeta = function () { return { v: 1, stadt: 0, nr: 0, edel: 0, kk: 0, gk: 0, ei: 0, inv: {}, an: {}, stufe: {}, tier: '', tiere: {}, tresor: {}, teile: 0, futter: 0, fertig: {}, turbo: { l: 0, r: 0 }, pech: 0, auf: 0, spielzeit: 0 }; };
/* Kleine Kiste: 1 Teil (Einfach–Stark), große Kiste: 3 Teile (Gut–Legendär, sicher Meisterlich nach 5), Goldkiste nur aus Events */
K.CHANCEN = { klein: [62, 30, 8, 0, 0, 0], gross: [0, 48, 40, 11, 1, 0], gold: [0, 0, 60, 32, 7, 1] };
K.PREISE = { klein: 25, gross: 180, ei: 120 };
K.kistenPlus = function (stadt) { return Math.max(0, (stadt || 0) - 1) / 3; };
K.ziehe = function (meta, art) {
  var c = K.CHANCEN[art].slice(), r = ZUF() * 100, s = 0, platz = wahl(Object.keys(D.PLAETZE)), aus;
  if (art !== 'klein') { meta.pech = (meta.pech || 0) + 1; if (meta.pech >= 12) { r = c[0] + c[1] + c[2] + 0.01; } }
  while (s < 5 && r >= c[s]) { r -= c[s]; s++; } if (s >= 3) meta.pech = 0;
  /* Kisten werden mit jeder neuen Stadt besser: ab der dritten im Schnitt alle drei Städte eine Stufe mehr. Mythisches gibt es nur aus drei Phantastischen */
  var plus = K.kistenPlus(meta.stadt), n = Math.floor(plus) + (ZUF() < plus % 1 ? 1 : 0); s = Math.min(art === 'klein' ? 5 : 6, s + n);
  var l = D.TEILE[platz].map(function (t, i) { return [t, i]; }).filter(function (x) { return x[0][1] === s; }); aus = platz + ':' + wahl(l)[1];
  meta.inv[aus] = (meta.inv[aus] || 0) + 1; return aus;
};
/* Ei: Einhorn, Löwe und Wolf sind sehr selten – aber spätestens jedes 15. Ei bringt eins davon, und zwar eins, das noch fehlt.
   Wer früh Glück hat, rennt durch die Städte – so gewollt (25.12.): Mythisch soll man merken */
K.EI = [38, 32, 18, 8, 2.5, 0.9, 0.4, 0.2]; K.EI_SICHER = 15;
K.zieheTier = function (meta) {
  var c = K.EI, r = ZUF() * 100, s = 0, l, t; meta.eiPech = (meta.eiPech || 0) + 1; if (meta.eiPech >= K.EI_SICHER) r = 98.5 + ZUF() * 1.49;
  while (s < c.length - 1 && r >= c[s]) { r -= c[s]; s++; }
  if (s >= 5) { meta.eiPech = 0; l = D.TIERE.filter(function (x) { return x.s >= 5 && !meta.tiere[x.id]; }); if (l.length && !l.some(function (x) { return x.s === s; })) s = l[0].s; }
  l = D.TIERE.filter(function (x) { return x.s === s; }); t = wahl(l).id; meta.tiere[t] = (meta.tiere[t] || 0) + 1; return t;
};
/* 3 gleiche Seltenheit im selben Platz → 1 Teil der nächsten; angezogene Teile (1 Stück) bleiben immer */
K.verschmelzbar = function (meta) {
  var aus = [], p, s; for (p in D.PLAETZE) for (s = 0; s < D.SELTEN.length - 1; s++) { var l = [], n = 0; D.TEILE[p].forEach(function (t, i) { var id = p + ':' + i, z = (meta.inv[id] || 0) - (meta.an[p] === id ? 1 : 0); if (t[1] === s && z > 0) { l.push([id, z]); n += z; } }); if (n >= 3) aus.push({ p: p, s: s, n: n, l: l }); }
  return aus;
};
K.verschmelze = function (meta, x) {
  var brauch = 3, i; x.l.sort(function (a, b) { return b[1] - a[1]; });
  for (i = 0; i < x.l.length && brauch; i++) { var z = Math.min(brauch, x.l[i][1]); meta.inv[x.l[i][0]] -= z; if (!meta.inv[x.l[i][0]]) delete meta.inv[x.l[i][0]]; brauch -= z; }
  var l = []; D.TEILE[x.p].forEach(function (t, i) { if (t[1] === x.s + 1) l.push(x.p + ':' + i); }); var id = wahl(l); meta.inv[id] = (meta.inv[id] || 0) + 1; return id;
};
/* Wie gut ist ein Teil? Für „Bestes anziehen“ */
K.teilWert = function (t, stufe) { var w = t.w; return Math.log(1 + K.teilGewinn(t, stufe) / 100) * 3 + (w.tA || 0) / 160 + (w.tI || 0) / 900 + (w.kA || 0) / 220 + (w.kI || 0) / 1200 + (w.sA || 0) / 55 + (w.sI || 0) / 350 + (w.pA || 0) / 22 + (w.pI || 0) / 160 + (w.dA || 0) / 80 + (w.gA || 0) / 6 + (w.nA || 0) / 70; };
K.bestesAn = function (meta) { var p, neu = 0; for (p in D.PLAETZE) { var b = null, bw = -1; D.TEILE[p].forEach(function (t, i) { var id = p + ':' + i; if (!meta.inv[id]) return; var w = K.teilWert(K.teil(id), meta.stufe[id] || 0); if (w > bw) { bw = w; b = id; } }); if (b && meta.an[p] !== b) { meta.an[p] = b; neu++; } } return neu; };
/* ---------- Fertige Läden platzsparend merken ----------
   Wer tausende Städte schafft, würde den Speicher des Handys füllen. Darum werden Städte, die 20 und mehr zurückliegen, zu einem kurzen Text gepackt:
   je Laden Sterne + Bestzeit, z. B. "32i,32k,…". M.altS = [Läden, Sterne, Läden mit 3 Sternen] der gepackten Städte. */
K.fe = function (meta, key) {
  var f = meta.fertig[key], p, a, t; if (f) return f; p = key.split(':'); a = meta.alt && meta.alt[p[0]]; t = a && a.split(',')[+p[1]];
  return t ? { st: +t.charAt(0), z: parseInt(t.slice(1), 36), n: 1 } : undefined;
};
function altPlus(meta, st, v) { var a = meta.altS = meta.altS || [0, 0, 0]; a[0] += v; a[1] += v * st; if (st >= 3) a[2] += v; }
K.packe = function (meta) {
  var je = {}, k, p, n, l; for (k in meta.fertig) { p = k.split(':'); if (+p[0] < meta.stadt - 20) (je[p[0]] = je[p[0]] || [])[+p[1]] = meta.fertig[k]; }
  for (k in je) { l = je[k]; for (n = 0; n < 7 && l[n]; n++); if (n < 7) continue; if (!meta.alt) meta.alt = {};
    meta.alt[k] = l.map(function (f, i) { altPlus(meta, f.st, 1); delete meta.fertig[k + ':' + i]; return f.st + Math.round(f.z).toString(36); }).join(','); }
};
/* Wird ein alter Laden nochmal gespielt: die ganze Stadt wieder auspacken */
K.setzeFe = function (meta, key, f) {
  var s = key.split(':')[0], n, x; if (meta.alt && meta.alt[s]) { for (n = 0; n < 7; n++) { x = K.fe(meta, s + ':' + n); altPlus(meta, x.st, -1); meta.fertig[s + ':' + n] = x; } delete meta.alt[s]; }
  meta.fertig[key] = f;
};
K.feSumme = function (meta) { var a = (meta.altS || [0, 0, 0]).slice(), k, f; for (k in meta.fertig) { f = meta.fertig[k]; a[0]++; a[1] += f.st; if (f.st >= 3) a[2]++; } return { n: a[0], st: a[1], drei: a[2] }; };
/* ---------- Stadt-Rekord ----------
   Stadt-Zeit = die Bestzeiten aller sieben Läden einer Stadt zusammen. Bronze, Silber, Gold – gemessen mit rekord2.js: mit voller Mythisch-Ausrüstung
   braucht ein gemütlicher Spieler rund 10, ein flotter 8 und ein sehr schneller knapp 6 Minuten */
K.REKORD = [720, 540, 420]; K.REKORDLOHN = [{ edel: 15 }, { gk: 1 }, { ei: 1, edel: 20 }];
K.stadtZeit = function (meta, stadt) { var n = 0, z = 0, i, f; for (i = 0; i < 7; i++) { f = K.fe(meta, stadt + ':' + i); if (f) { n++; z += f.z; } } return { n: n, z: z, m: n === 7 ? K.medaille(z) : 0 }; };
K.medaille = function (z) { var m = 0; while (m < 3 && z <= K.REKORD[m]) m++; return m; };
/* Neue Medaillen dieser Stadt gutschreiben. Zurück: 0 oder { m: Medaille, neu: Anzahl, edel, kk, gk, ei } */
K.holRekord = function (meta, stadt) {
  var j = K.stadtZeit(meta, stadt).m, r = meta.rek = meta.rek || {}, vor = r[stadt] || 0, aus = { m: j, neu: j - vor, edel: 0, kk: 0, gk: 0, ei: 0 }, i, x; if (j <= vor) return 0;
  for (i = vor; i < j; i++) for (x in K.REKORDLOHN[i]) aus[x] += K.REKORDLOHN[i][x]; r[stadt] = j; return aus;
};
K.uhr = function (s) { s = Math.max(0, Math.round(s)); var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + ('0' + m).slice(-2) : m) + ':' + ('0' + s % 60).slice(-2); };
K.stufenKosten = function (stufe) { return Math.round(4 * Math.pow(1.32, stufe || 0)); };
/* Belohnung für einen fertigen Laden: kleine Kisten wie in jeder Stadt gleich, der letzte bringt eine große */
K.lohn = function (nr) { return { kk: [1, 1, 2, 3, 3, 3, 4][nr], gk: nr === 6 ? 1 : 0, ei: nr === 3 || nr === 6 ? 1 : 0, edel: [3, 4, 5, 6, 8, 10, 20][nr] }; };
if (typeof module !== 'undefined') module.exports = K;
})();
/* ================= Imbiss-Meile – der gezeichnete Stil =================
   Gemeinsame Bausteine für Läden und Events: glatte Farbflächen ohne Glanz, ein ruhiges Licht von hinten links,
   fast parallele Kamera, dunkle Umrandung um alle Symbole, runde Bestellblasen. */
(function () {
'use strict';
var PI = Math.PI, S = window.MeileStil = { FOV: 8, NEIG: 57 * PI / 180, RAND: '#2f2a33' };

/* Licht: Oberseite = genau die angegebene Farbe, Vorderseite eine Stufe dunkler, Schatten = eine glatte dunklere Fläche.
   richte(x, z, m): Schattenbereich um den Punkt x/z mit halber Breite m. ton(abend, sonne): Abendlicht oder Farbe der Sonne. */
S.licht = function (T, sz, schatten) {
  var amb = new T.AmbientLight(0xffffff, 0.56 * PI), vorn = new T.DirectionalLight(0xffffff, 0.13 * PI), so = new T.DirectionalLight(0xffffff, 0.49 * PI);
  vorn.position.set(0.25, 0.3, 1); sz.add(amb); sz.add(vorn); sz.add(so); sz.add(so.target);
  if (schatten) { so.castShadow = true; so.shadow.mapSize.set(schatten, schatten); so.shadow.bias = -0.0008; so.shadow.normalBias = 0.03; so.shadow.radius = 1.2; }
  return {
    amb: amb, vorn: vorn, sonne: so,
    richte: function (x, z, m) { so.target.position.set(x, 0, z); so.position.set(x - 14, 31, z - 15); var c = so.shadow.camera; c.left = -m; c.right = m; c.top = m; c.bottom = -m; c.near = 1; c.far = 90; c.updateProjectionMatrix(); so.shadow.needsUpdate = true; },
    ton: function (abend, sonne) { amb.color.set(abend ? '#b7b3e4' : '#ffffff'); vorn.color.set(abend ? '#ffd9b0' : '#ffffff'); so.color.set(abend ? '#ffcf9f' : sonne || '#ffffff'); so.intensity = (abend ? 0.42 : 0.49) * PI; }
  };
};
/* EIN Material für alles: Farbe steckt in den Ecken, ob.z = leuchtet von selbst */
S.stoff = function (T, uGlut, opt) {
  var m = new T.MeshLambertMaterial(Object.assign({ vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide }, opt || {}));
  m.onBeforeCompile = function (s) {
    s.uniforms.uGlut = uGlut; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 ob; varying float vGl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGl = ob.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGl; uniform float uGlut;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = diffuseColor.rgb * vGl * uGlut;');
  };
  m.customProgramCacheKey = function () { return 'meile-stil'; }; return m;
};
/* Innere Zeichenlinien: ein etwas dickerer dunkler Körper hinter jeder Form */
S.linien = function (T, dick) {
  var m = new T.MeshBasicMaterial({ color: S.RAND, side: T.BackSide }); m.onBeforeCompile = function (s) { s.uniforms.uDick = dick; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uDick;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * uDick;'); };
  m.customProgramCacheKey = function () { return 'meile-linien'; }; return m;
};
/* Dunkle Umrandung um ein freigestelltes Bild; gibt eine neue Leinwand zurück */
S.umriss = function (bild, w, h, dick) {
  function lw() { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  var s = lw(), x = s.getContext('2d'), a, i; x.drawImage(bild, 0, 0, w, h); x.globalCompositeOperation = 'source-in'; x.fillStyle = S.RAND; x.fillRect(0, 0, w, h);
  var c = lw(); x = c.getContext('2d'); for (i = 0; i < 20; i++) { a = i * PI / 10; x.drawImage(s, Math.cos(a) * dick, Math.sin(a) * dick); } x.drawImage(bild, 0, 0, w, h); return c;
};
/* Runde Bestellblase: Mitte x/y, Radius r, Bild, Zahl (0 = keine) */
S.blase = function (u, x, y, r, bild, zahl, gold, tipp) {
  if (tipp) { u.beginPath(); u.arc(x, y, r * 1.05, PI * 0.78, PI * 2.62); u.lineTo(x - r * 0.86, y + r * 1.26); u.closePath(); u.lineJoin = 'round'; u.lineWidth = r * 0.3; u.strokeStyle = S.RAND; u.stroke(); u.lineWidth = r * 0.2; u.strokeStyle = '#ffc62e'; u.stroke(); }   /* Ansturm: goldener Rand */
  u.beginPath(); u.arc(x, y, r, PI * 0.78, PI * 2.62); u.lineTo(x - r * 0.78, y + r * 1.12); u.closePath(); u.fillStyle = gold ? '#ffe28a' : '#ffffff'; u.fill(); u.lineJoin = 'round'; u.lineWidth = Math.max(1, r * 0.075); u.strokeStyle = S.RAND; u.stroke();
  if (bild) u.drawImage(bild, x - r * 0.86, y - r * 0.9, r * 1.72, r * 1.72);
  if (zahl) { var q = r * 0.46, zx = x + r * 0.5, zy = y + r * 0.5; u.fillStyle = 'rgba(56,52,62,.86)'; u.beginPath(); u.arc(zx, zy, q, 0, 7); u.fill(); u.font = '800 ' + (q * 1.42) + 'px "Nunito","Segoe UI",system-ui,sans-serif'; u.textAlign = 'center'; u.textBaseline = 'middle'; u.fillStyle = '#ffffff'; u.fillText(String(zahl), zx, zy + q * 0.09); }
};
/* Koch-Uhr: dunkle Scheibe, die sich grün füllt (t = 0…1) */
S.uhr = function (u, x, y, r, t) { u.fillStyle = 'rgba(62,58,60,.62)'; u.beginPath(); u.arc(x, y, r, 0, 7); u.fill(); u.fillStyle = '#5fcc46'; u.beginPath(); u.moveTo(x, y); u.arc(x, y, r * 0.86, -PI / 2, -PI / 2 + t * 2 * PI); u.closePath(); u.fill(); };
S.muenze = function (u, x, y, r) { u.fillStyle = '#9a5a16'; u.beginPath(); u.arc(x, y, r * 1.08, 0, 7); u.fill(); u.fillStyle = '#f3b43a'; u.beginPath(); u.arc(x, y, r * 0.92, 0, 7); u.fill(); u.strokeStyle = '#ffd97a'; u.lineWidth = r * 0.17; u.beginPath(); u.arc(x, y, r * 0.58, 0, 7); u.stroke(); };
/* Münze zum Antippen (Trinkgeld): weißer Rand, damit sie überall auffällt. Einmal gemalt, dann nur noch hingesetzt. r = Außenrand */
var taler = {};
S.taler = function (u, x, y, r) {
  if (r < 2) return; var n = Math.max(6, Math.round(r)), b = taler[n]; if (!b) {
    var g = 3, w = Math.ceil(n * 2.5) * g, R = n * g, c = taler[n] = b = document.createElement('canvas'), k; c.width = c.height = w; k = c.getContext('2d'); k.translate(w / 2, w / 2);
    var kreis = function (q, f) { k.beginPath(); k.arc(0, 0, R * q, 0, 7); k.fillStyle = f; k.fill(); }, v = k.createLinearGradient(-R * 0.5, -R * 0.7, R * 0.5, R * 0.7); v.addColorStop(0, '#ffe58c'); v.addColorStop(0.55, '#f8bd3c'); v.addColorStop(1, '#e79a20');
    k.save(); k.shadowColor = 'rgba(20,16,30,.45)'; k.shadowBlur = R * 0.18; k.shadowOffsetY = R * 0.1; kreis(1, '#ffffff'); k.restore(); kreis(0.86, '#b06a12'); kreis(0.79, v); k.lineWidth = R * 0.07; k.strokeStyle = '#fff0b4'; k.beginPath(); k.arc(0, 0, R * 0.6, 0, 7); k.stroke();
    k.lineCap = k.lineJoin = 'round'; k.lineWidth = R * 0.14; k.strokeStyle = '#a45f10'; k.beginPath(); k.moveTo(R * 0.2, -R * 0.29); k.lineTo(-R * 0.17, -R * 0.29); k.lineTo(-R * 0.17, R * 0.29); k.lineTo(R * 0.2, R * 0.29); k.moveTo(-R * 0.17, 0); k.lineTo(R * 0.14, 0); k.stroke();
  }
  var m = b.width / 3 * r / n; u.drawImage(b, x - m / 2, y - m / 2, m, m);
};
/* vierzackiges Funkeln auf goldenem und epischem Essen */
S.funkel = function (u, x, y, r) { u.fillStyle = '#ffffff'; u.beginPath(); for (var i = 0; i < 8; i++) { var a = i * PI / 4, q = i % 2 ? r * 0.2 : r; u.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } u.closePath(); u.fill(); };
/* Kleiner Knopf „kannst du dir leisten“: grüne Scheibe mit weißem Pfeil nach oben */
S.pfeilHoch = function (u, x, y, r) { u.fillStyle = 'rgba(30,40,30,.25)'; u.beginPath(); u.arc(x, y + r * 0.14, r * 1.04, 0, 7); u.fill(); u.fillStyle = '#2f9e57'; u.beginPath(); u.arc(x, y, r, 0, 7); u.fill(); u.fillStyle = '#ffffff'; u.beginPath(); u.moveTo(x, y - r * 0.62); u.lineTo(x + r * 0.56, y); u.lineTo(x + r * 0.2, y); u.lineTo(x + r * 0.2, y + r * 0.56); u.lineTo(x - r * 0.2, y + r * 0.56); u.lineTo(x - r * 0.2, y); u.lineTo(x - r * 0.56, y); u.closePath(); u.fill(); };
})();
/* ================= Imbiss-Meile – gezeichnete Zeichen =================
   Alle Gerichte, die Zutaten des Zauberkessels und die Trankflaschen, von Hand gezeichnet: dicke dunkle Linie, zwei Farbtöne, Glanzpunkt.
   MeileZeichen.fuer('burger' | 'ez_feder' | 'feder') → male(x, px) oder null · MeileZeichen.flasche(id, farben, fuell, innen) → SVG-Text */
(function () {
'use strict';
var MZ = window.MeileZeichen = {};
/* ---------- Gezeichnete Zeichen (100×100): dicke dunkle Linie, zwei Farbtöne, Glanzpunkt ----------
   Ein Teil = [Pfad, Farbe, [[Pfad, Farbe] Schattierung im Teil …], Strichstärke (0 = ohne Linie)] · { s: Pfad, f: Farbe, w: Breite } = nur ein Strich */
var LI = '#2b2630', LW = 4.4;
function el(x, y, a, b) { b = b || a; return 'M' + (x - a) + ' ' + y + 'a' + a + ' ' + b + ' 0 1 0 ' + 2 * a + ' 0a' + a + ' ' + b + ' 0 1 0 ' + -2 * a + ' 0z'; }
function schild(x, y, g) { function p(a, b) { return (x + a * g).toFixed(1) + ' ' + (y + b * g).toFixed(1); } return 'M' + p(-20, -26) + 'Q' + p(0, -32) + ' ' + p(20, -26) + 'C' + p(30, -4) + ' ' + p(26, 22) + ' ' + p(0, 30) + 'C' + p(-26, 22) + ' ' + p(-30, -4) + ' ' + p(-20, -26) + 'z'; }
function schup(x, y, g, a, b, c) { return [[schild(x, y, g), a, [['M' + x + ' ' + (y - 40 * g) + 'h' + 40 * g + 'v' + 80 * g + 'h' + -40 * g + 'z', b], [el(x - 11 * g, y - 13 * g, 5.5 * g, 3.4 * g), c]]], { s: 'M' + x + ' ' + (y - 20 * g) + 'L' + x + ' ' + (y + 16 * g), f: c, w: 3.4 * g }]; }
var BILD = {
  feder: [
    ['M28 82C13 58 25 24 84 8C92 31 86 47 76 58L64 57L67 66C61 72 55 75 49 77L42 72L42 79C37 81 33 82 28 82z', '#2fb5a4', [['M26 86C52 62 70 38 84 6L100 40L70 90z', '#1f8796'], ['M31 58C32 42 46 28 62 21C48 33 39 45 36 62z', '#86e3cf']]],
    { s: 'M13 94C36 74 60 46 76 19', f: LI, w: 7.5 }, { s: 'M13 94C36 74 60 46 76 19', f: '#f6ecd2', w: 3 }, { s: 'M50 54L48 40M60 42L60 29M47 58L60 60M58 46L70 47', f: '#176c78', w: 2.4 }],
  schuppe: [].concat(schup(50, 71, 0.84, '#e9843c', '#cb6231', '#ffe0a6'), schup(27, 51, 0.84, '#d85a37', '#b04330', '#ffc08c'), schup(73, 51, 0.84, '#d85a37', '#b04330', '#ffc08c'), schup(50, 32, 0.9, '#b63a3c', '#8f2b34', '#ef8f7c')),
  horn: [
    ['M13 66C10 80 24 94 40 88L90 9z', '#f7ead0', [['M40 92L92 6L60 40L22 90z', '#dcc49a'], ['M17 66L78 18L30 62L21 74z', '#fffaf0'], ['M25 55C26 68 37 80 52 80M39 43C40 55 49 65 62 65M53 32C54 41 61 49 73 50M66 22C68 29 74 36 82 36', '#d79a34', 5.6]]],
    ['M8 66C16 58 32 66 40 80C44 88 40 94 32 95C18 96 4 80 8 66z', '#efb64a', [['M40 78L46 92L24 100L18 92C30 92 38 88 40 78z', '#c98a2c'], [el(17, 72, 4.5, 3), '#ffe7a0']]]],
  geist: [
    ['M50 8C29 8 21 25 20 43C14 42 7 47 8 54C9 60 15 61 20 59L18 84C22 92 29 91 34 84C39 78 45 79 50 86C55 93 61 92 66 85C71 79 78 82 82 86L80 59C86 61 92 58 92 51C92 45 86 41 80 43C79 25 71 8 50 8z', '#ffffff', [['M62 4C78 20 74 60 62 96L104 96L104 0z', '#d3e2ee'], [el(34, 24, 5, 8), '#ffffff']]],
    [el(40, 40, 5.4, 7.6), LI, 0, 0], [el(61, 40, 5.4, 7.6), LI, 0, 0], [el(38.4, 37, 1.9, 2.5), '#fff', 0, 0], [el(59.4, 37, 1.9, 2.5), '#fff', 0, 0], [el(50.5, 55, 5.2, 6), '#7a3148', 0, 3], [el(30, 51, 4.6, 3), '#f7b4bb', 0, 0], [el(71, 51, 4.6, 3), '#eda4b0', 0, 0]],
  traene: [
    ['M44 7C54 30 74 43 74 63A31 31 0 0 1 12 63C12 43 34 30 44 7z', '#58b7ea', [['M44 0C50 30 62 44 60 62C58 80 44 90 28 92L90 104L90 20z', '#3590cf'], ['M20 62C20 48 30 40 36 31C34 46 27 52 28 66C28 74 22 72 20 62z', '#c4ecfb']]],
    [el(31, 79, 3.6, 2.8), '#c4ecfb', 0, 0],
    ['M82 14C87 25 95 30 95 39A12.5 12.5 0 0 1 70 39C70 30 78 25 82 14z', '#7fd0f3', [['M84 10L86 40L78 54L104 54L104 10z', '#4aa6dd']], 3.6], [el(83, 69, 6.4), '#a6e0f7', 0, 3.4]],
  kaefer: [
    [el(50, 72, 31, 25), 'rgba(255,226,110,.42)', 0, 0], { s: 'M39 14C36 5 28 3 23 6M61 14C64 5 72 3 77 6', f: LI, w: 3.6 }, { s: 'M31 47L15 41M69 47L85 41M33 60L20 78M67 60L80 78', f: LI, w: 4.6 },
    ['M50 40C64 40 69 55 67 70C65 85 58 93 50 93C42 93 35 85 33 70C31 55 36 40 50 40z', '#ffe165', [['M52 36C62 50 60 78 48 96L80 96L80 36z', '#f6b93a'], [el(43, 74, 4, 7), '#fffbd0']]], { s: 'M34 66Q50 73 66 66M37 80Q50 87 63 80', f: '#c98320', w: 3.2 },
    ['M48 36C27 31 8 43 5 64C24 68 45 59 48 36z', '#36b99d', [['M50 40C40 58 24 64 2 66L20 80L52 60z', '#22897c'], [el(26, 46, 8, 3.4), '#a5ecd6']]], ['M52 36C73 31 92 43 95 64C76 68 55 59 52 36z', '#2ea893', [['M52 40C62 56 78 62 98 64L80 80L48 60z', '#1c7a70'], [el(73, 45, 7, 3), '#8fe0ca']]],
    [el(50, 33, 17, 11.5), '#5b6b86', [['M52 20L58 46L80 46L80 20z', '#445069'], [el(43, 28, 5, 2.6), '#a9b8d0']]], [el(50, 18, 11.5, 10), '#3f4a60', [[el(46, 13, 4, 2.2), '#8c9ab4']]], [el(44, 18, 3.4, 4), '#fff', 0, 0], [el(56, 18, 3.4, 4), '#fff', 0, 0], [el(44.6, 18.8, 1.8, 2.2), LI, 0, 0], [el(55.4, 18.8, 1.8, 2.2), LI, 0, 0]],
  wasser: [
    { s: 'M18 42C16 4 84 4 82 42', f: LI, w: 9 }, { s: 'M18 42C16 4 84 4 82 42', f: '#a9b1c0', w: 3.4 },
    ['M13 42L24 86Q50 98 76 86L87 42z', '#b9794a', [['M58 40L56 100L92 96L92 40z', '#925736'], ['M22 48L31 88L36 90L29 50z', '#d99c66']]], { s: 'M38 54L42 90M62 54L58 90', f: '#7a462c', w: 2.6 },
    ['M16.5 58Q50 72 83.5 58L81 69Q50 83 19 69z', '#8d95a6', [['M56 50L56 90L92 90L92 50z', '#6b7284']], 3.8],
    [el(50, 41, 38, 15), '#3b82c9', [[el(50, 46, 34, 12), '#5aa6e4']]], ['M58 30C46 29 37 35 38 42C39 49 50 53 60 51C52 49 48 45 48 41C48 36 52 32 58 30z', '#fff1ad', 0, 0], ['M69 34l1.8 3.6 4 .6-2.9 2.8.700 4-3.6-1.9-3.6 1.9.700-4-2.9-2.8 4-.6z', '#ffffff', 0, 0]],
  seide: [
    ['M20 30L20 76Q42 86 64 76L64 30z', '#f3ecfa', [['M46 20L46 92L70 92L70 20z', '#d5c3e8'], ['M25 30L25 78L31 80L31 30z', '#ffffff']]], { s: 'M20 41Q42 51 64 41M20 51Q42 61 64 51M20 61Q42 71 64 61M20 70Q42 80 64 70', f: '#a98cc8', w: 2.6 },
    ['M11 74Q42 88 73 74L73 84Q42 99 11 84z', '#c98a55', [['M46 70L46 100L80 100L80 70z', '#a0653b']]], ['M11 20L11 29Q42 43 73 29L73 20z', '#b87848', [['M46 10L46 50L80 50L80 10z', '#935732']]], [el(42, 19, 31, 11.5), '#dba36b', [[el(42, 22, 27, 9), '#c98a55']]], [el(42, 19, 8, 3.4), '#6b3f28', 0, 2.6],
    { s: 'M64 47C78 45 83 34 83 52', f: '#cbb6e2', w: 3 }, { s: 'M75 60L68 54M75 66L66 66M76 71L69 79M91 60L98 54M91 66L99 66M90 71L97 79', f: LI, w: 3 }, [el(83, 66, 10.5, 11), '#5a4a78', [[el(79, 61, 3.4, 2.4), '#a796c6']], 3.6], [el(79.5, 67, 2.4), '#fff', 0, 0], [el(86.5, 67, 2.4), '#fff', 0, 0], [el(80, 67.6, 1.2), LI, 0, 0], [el(86, 67.6, 1.2), LI, 0, 0]],
  pilz: [
    ['M66 74C67 82 65 88 63 92Q74 97 85 92C83 88 81 82 82 74z', '#efdcb6', 0, 3.8], ['M55 74C55 62 64 56 74 56C84 56 93 62 93 74Q74 80 55 74z', '#e0709f', [['M78 50C88 60 84 74 76 82L98 82L98 50z', '#bd4f82'], [el(70, 65, 4, 3), '#fbe0ec'], [el(82, 69, 3, 2.4), '#f2c6da']], 3.8],
    ['M31 52C33 66 30 80 25 88Q42 97 59 88C54 80 51 66 53 52z', '#f6e8c8', [['M46 50C46 68 48 82 44 98L70 98L62 50z', '#dcc496']]], { s: 'M29 62Q42 68 55 62', f: '#c9ad79', w: 3 },
    ['M5 50C5 22 22 7 42 7C62 7 79 22 79 50Q60 60 42 60Q24 60 5 50z', '#9b57b8', [['M54 0C72 22 66 48 48 66L90 66L90 0z', '#7a3f98'], [el(42, 57, 40, 8), '#6b3488'], ['M12 40C14 26 22 18 30 15C22 25 20 32 20 42z', '#d3a0e6']]],
    [el(40, 21, 8.5, 6.5), '#fbf1fb', 0, 0], [el(24, 39, 6, 5.4), '#fbf1fb', 0, 0], [el(56, 37, 8, 7), '#f0dcf3', 0, 0], [el(41, 45, 4, 3.4), '#fbf1fb', 0, 0], [el(67, 27, 3.8, 4.4), '#ead0ee', 0, 0]],
  unke: [
    ['M22 62C6 62 4 82 12 90L34 91z', '#5a9a35', 0], ['M78 62C94 62 96 82 88 90L66 91z', '#4b8530', 0], ['M22 90C20 64 32 52 50 52C68 52 80 64 78 90Q50 96 22 90z', '#71b63e', [['M62 48C70 66 70 80 62 98L90 98L90 48z', '#569632']]],
    ['M14 36C12 24 22 11 32 16C36 18 40 20 50 20C60 20 64 18 68 16C78 11 88 24 86 36C90 50 70 60 50 60C30 60 10 50 14 36z', '#82c847', [['M10 46Q50 66 90 42L90 74L10 74z', '#69ad3b'], ['M66 6C76 26 74 48 62 66L98 66L98 6z', '#64a639']]],
    [el(29, 23, 11, 11.5), '#fff6c9', [['M31 10L36 40L50 40L50 10z', '#f2d873']]], [el(71, 23, 11, 11.5), '#f8e593', [['M73 10L78 40L90 40L90 10z', '#e6c254']]], [el(30, 24, 6.2, 3.6), LI, 0, 0], [el(70, 24, 6.2, 3.6), LI, 0, 0], [el(28, 22.5, 1.6), '#fff', 0, 0], [el(68, 22.5, 1.6), '#fff', 0, 0],
    [el(50, 67, 21, 16), '#f6eec0', [['M56 48C66 60 62 76 48 86L80 90L80 48z', '#e0cf8d'], [el(41, 61, 5, 3.4), '#fffdf0']]], { s: 'M21 44Q50 60 79 44', f: LI, w: 4 }, [el(46, 36, 1.5, 2), '#3c6a22', 0, 0], [el(54, 36, 1.5, 2), '#3c6a22', 0, 0], [el(40, 30, 2.6, 2), '#64a639', 0, 0], [el(59, 29, 2.2, 1.8), '#569632', 0, 0],
    ['M18 91C18 84 30 82 35 87C39 90 36 95 30 95L22 95C19 95 18 93 18 91z', '#8fd252', 0, 3.8], ['M82 91C82 84 70 82 65 87C61 90 64 95 70 95L78 95C81 95 82 93 82 91z', '#71b63e', 0, 3.8]]
};
/* ---------- Gerichte ---------- */
function teller(y) { return [el(50, y, 46, 21), '#f3f5f9', [[el(50, y + 6, 46, 18), '#c5cedc'], [el(50, y - 1, 45, 17), '#ffffff'], [el(50, y + 1, 32, 11.5), '#e3e8f0']]]; }
function stab(x1, y1, x2, y2, b) { var a = Math.atan2(y2 - y1, x2 - x1), c = Math.sin(a) * b, d = -Math.cos(a) * b; function p(u, v) { return u.toFixed(1) + ' ' + v.toFixed(1); } return 'M' + p(x1 + c, y1 + d) + 'L' + p(x2 + c, y2 + d) + 'L' + p(x2 - c, y2 - d) + 'L' + p(x1 - c, y1 - d) + 'z'; }
function pom(x1, x2, y) { return [stab(x1, 60, x2, y, 5.4), '#ffd257', [[stab(x1 + 4, 60, x2 + 4, y, 3), '#eda92f']], 3.4]; }
function dampf(x) { return { s: 'M' + x + ' 24C' + (x - 7) + ' 18 ' + (x + 7) + ' 13 ' + x + ' 6', f: '#cfd6e2', w: 4 }; }
var MAHL = {
  pommes: [pom(20, 12, 22), pom(80, 88, 24), pom(30, 25, 10), pom(70, 74, 9), pom(42, 41, 18), pom(58, 60, 16), pom(50, 50, 7), pom(36, 32, 27), pom(66, 69, 26),
    ['M13 41C30 56 70 56 87 41L77 90Q50 99 23 90z', '#dd4a3c', [['M58 40L54 104L100 100L100 36z', '#b83431'], ['M18 46L27 88L33 90L25 49z', '#f58d78'], [el(50, 72, 13, 12), '#ffd257'], [el(53, 74, 10, 9.5), '#f3b43c']]]],
  limo: [{ s: 'M52 30L58 6L74 3', f: LI, w: 10 }, { s: 'M52 30L58 6L74 3', f: '#ffffff', w: 4.4 }, ['M20 34L29 91Q50 98 71 91L80 34z', '#e4503f', [['M56 30L54 100L90 100L90 30z', '#bd3834'], ['M26 40L33 90L39 92L33 40z', '#f79c88'], ['M20 54L23 72Q50 82 77 72L80 54Q50 64 20 54z', '#ffffff'], ['M56 58L56 82L90 74L90 50z', '#dfe5ee']]], ['M14 26Q50 14 86 26L84 37Q50 47 16 37z', '#f7f9fc', [['M56 16L56 48L92 48L92 16z', '#cfd7e3']]]],
  wurst: [['M6 52L17 87Q50 97 83 87L94 52z', '#f7f3ea', [['M58 50L56 100L98 96L98 50z', '#d9d0be']]], [el(24, 47, 15, 13), '#c65f3a', [[el(20, 43, 9, 7), '#e08a5b']]], [el(76, 47, 15, 13), '#b9532f', [[el(72, 43, 9, 7), '#dd8352']]], [el(50, 40, 16, 13), '#c65f3a', [[el(46, 36, 9, 7), '#e08a5b']]], [el(38, 54, 16, 13), '#cc6640', [[el(34, 50, 9, 7), '#e8966a']]], [el(63, 55, 16, 13), '#c05a36', [[el(59, 51, 9, 7), '#e08a5b']]],
    ['M20 44C26 34 38 38 46 32C56 26 66 32 74 38C84 42 82 52 74 52C68 52 68 62 60 60C52 58 52 66 42 64C34 62 36 52 28 54C20 56 16 50 20 44z', '#d9352a', [['M30 44C38 40 48 38 58 38C46 42 38 46 32 50z', '#f7806a']], 3.4], { s: 'M34 48l.1 0M46 44l.1 0M56 48l.1 0M66 44l.1 0M48 56l.1 0M40 40l.1 0M60 38l.1 0', f: '#ffcf4d', w: 4.6 }, { s: 'M84 44L95 10', f: LI, w: 8 }, { s: 'M84 44L95 10', f: '#e2b77d', w: 3.4 }],
  shake: [{ s: 'M58 30L70 4', f: LI, w: 9.6 }, { s: 'M58 30L70 4', f: '#e4503f', w: 4.4 }, ['M24 38L33 86Q50 92 67 86L76 38z', '#f6a9c0', [['M54 30L52 98L90 98L90 30z', '#dd809f'], ['M30 44L38 84L43 85L37 44z', '#ffe0ea']]], ['M34 88H66L72 96H28z', '#e9f1f8', [['M52 80V99H80V80z', '#b9c9d9']]], ['M18 39C14 30 24 26 28 27C28 16 42 13 48 18C54 11 68 15 68 25C78 23 86 32 80 40Q50 48 18 39z', '#fffaf4', [['M56 12C66 24 60 36 40 46L90 46L90 10z', '#e6dbe0']]], [el(42, 15, 7.5), '#e0303a', [[el(40, 13, 2.4), '#ff9d9a']]], { s: 'M42 8Q44 2 50 2', f: LI, w: 3 }],
  burger: [['M12 74H88C89 88 82 93 74 93H26C18 93 11 88 12 74z', '#e0963f', [['M8 84H92V98H8z', '#c27628']]], ['M10 64Q50 58 90 64Q95 70 90 77Q50 82 10 77Q5 70 10 64z', '#7a4028', [['M4 72H96V84H4z', '#5c2c1d']]], ['M10 60L90 58L84 67L70 65L60 76L50 66L30 68L20 66z', '#ffc43c', [['M8 64L92 62L92 80L8 80z', '#eda424']], 3.8], ['M8 52C16 46 84 46 92 52C97 58 90 65 84 60C78 66 70 66 66 60C60 67 50 67 46 60C40 66 32 66 28 60C22 66 14 65 12 60C6 60 4 56 8 52z', '#77bd3f', [['M4 58H98V70H4z', '#549a2c']]], ['M10 49C10 22 28 8 50 8C72 8 90 22 90 49Q50 55 10 49z', '#eda54b', [['M62 4C80 24 74 44 50 58L98 58L98 4z', '#d2832f'], ['M17 40C18 26 26 19 34 16C27 25 24 32 24 42z', '#ffd694']]], { s: 'M36 20l3 1M52 16l3 .5M66 23l2 2M46 30l3 .5M60 35l3 1M30 33l2-1', f: '#fff3d6', w: 4.4 }],
  kaffee: [['M22 30L31 91Q50 98 69 91L78 30z', '#fbf7f0', [['M56 24L54 100L90 100L90 24z', '#ddd3c4']]], ['M24.5 46L30 78Q50 86 70 78L75.5 46Q50 55 24.5 46z', '#a8663f', [['M56 44L55 92L90 90L90 42z', '#84492c'], ['M30 52L34 78L39 80L35 53z', '#c98a5e']], 3.8], ['M50 58C58 56 62 62 58 69C54 76 44 76 42 70C40 64 44 59 50 58z', '#f3e3cb', 0, 0], { s: 'M56 60C50 63 52 68 44 73', f: '#84492c', w: 2.6 }, ['M17 21Q50 12 83 21L84 32Q50 42 16 32z', '#4b3b3a', [['M56 10L56 44L90 44L90 10z', '#352829'], [el(36, 22, 12, 2.6), '#7d6a68']]], ['M26 12Q50 6 74 12L77 20Q50 27 23 20z', '#5a4846', [['M56 4L56 30L90 30L90 4z', '#40322f']]]],
  muffin: [['M20 54L30 92Q50 98 70 92L80 54z', '#5f8fc4', [['M56 50L54 100L90 100L90 50z', '#436da0']]], { s: 'M33 60L38 92M50 62V95M67 60L62 92', f: '#355a88', w: 3 }, ['M12 52C6 42 14 34 20 34C20 18 36 8 50 8C66 8 80 18 80 34C88 34 94 44 88 52C82 62 70 58 66 60C58 64 42 64 34 60C28 58 18 62 12 52z', '#c98a4e', [['M62 4C78 26 70 46 40 66L98 66L98 4z', '#a5672f'], ['M26 32C28 22 36 17 44 15C36 22 32 28 32 36z', '#ecbd84']]], { s: 'M40 26l3 2M58 22l3 2M52 38l3 1M70 36l2 3M30 44l3 1M44 50l3 0M64 50l3-1', f: '#4e2a1c', w: 7 }],
  kuchen: [['M7 50L93 47V77L9 80z', '#fff0c4', [['M7 71L94 68V84L7 84z', '#c98442'], ['M62 40V90H98V40z', 'rgba(170,110,40,.22)']]], ['M7 50L58 24Q92 24 93 47z', '#e2403c', [['M30 48L64 30L92 48L92 56L20 56z', '#c02e33'], ['M22 45L54 28L60 28L32 45z', '#ff9287']]], ['M15 52C16 60 22 60 23 53C28 66 34 66 36 52C40 58 46 58 48 51z', '#e2403c', 0, 0], ['M54 22C54 12 64 8 72 12C82 12 86 22 80 30C74 38 62 38 58 32C55 29 54 26 54 22z', '#e8323c', [['M72 8C78 20 74 30 62 38L90 38L90 8z', '#bf2230'], [el(62, 19, 3, 2.4), '#ff9d9a']]], ['M62 13C58 8 62 4 67 8C70 2 76 4 75 9C81 8 82 13 77 15C72 17 65 17 62 13z', '#6cb53c', 0, 3.4]],
  sandwich: [['M8 78L14 92H86L92 78z', '#dc9a4c', [['M8 86H92V96H8z', '#bd7a32']]], ['M6 76C12 68 88 68 94 76C96 84 86 88 80 82C74 88 66 88 60 82C54 88 46 88 40 82C34 88 26 88 20 82C14 88 4 84 6 76z', '#7dc244', [['M4 80H96V92H4z', '#589c2f']]], ['M10 68H90L88 78H12z', '#f1564a', [['M56 60V84H96V60z', '#ca3a36']], 3.6], ['M50 6C54 6 56 8 58 11L93 62C96 67 93 71 88 71H12C7 71 4 67 7 62L42 11C44 8 46 6 50 6z', '#d8934a', [['M50 15L84 64H16z', '#ffe2a8'], ['M52 6L98 72H60z', 'rgba(180,110,40,.35)'], ['M46 26L26 56L33 56L50 32z', '#fff4d6']]]],
  nuggets: [['M22 34C16 24 24 12 36 14C46 10 56 18 52 30C54 42 40 48 32 44C26 46 22 42 22 34z', '#e9a443', [['M42 10C50 26 42 40 24 50L60 50L60 10z', '#c8802b'], [el(32, 24, 5, 3.4), '#ffd48e']]], ['M52 32C46 22 56 10 68 14C80 12 86 24 80 34C80 46 64 50 58 44C54 42 52 38 52 32z', '#e39b3a', [['M72 8C80 26 70 40 54 50L92 50L92 8z', '#c07826'], [el(63, 24, 5, 3.4), '#ffd48e']]], ['M34 50C28 38 40 28 52 32C64 28 72 40 66 50C66 62 44 64 40 58C36 58 34 54 34 50z', '#efad4d', [['M58 26C66 42 56 54 36 64L78 64L78 26z', '#cd8731'], [el(46, 41, 5, 3.4), '#ffdc9d']]], ['M8 48C30 60 70 60 92 48L82 90Q50 98 18 90z', '#dd4a3c', [['M58 46L55 100L98 96L98 42z', '#b83431'], ['M14 54L23 88L29 90L21 57z', '#f58d78'], [el(50, 76, 12, 10), '#ffd257']]]],
  pizza: [['M50 96C46 92 10 34 9 28L91 28C90 34 54 92 50 96z', '#ffce56', [['M54 20L50 100L98 60L98 20z', '#f2ae36'], ['M18 32L42 74L46 72L26 32z', '#ffe8a4']]], ['M5 26C3 14 26 5 50 5C74 5 97 14 95 26C94 35 84 34 78 32Q50 25 22 32C16 34 6 35 5 26z', '#d78a3e', [['M62 2C78 14 78 24 60 36L98 40L98 2z', '#b66d28'], ['M14 20C24 13 36 11 46 11C36 15 26 18 17 25z', '#f3bd78']]], [el(36, 44, 9.5, 8.5), '#d8402f', [[el(33, 41, 4, 3), '#f58a72']], 3.4], [el(61, 42, 9.5, 8.5), '#c93629', [[el(58, 39, 4, 3), '#f0806a']], 3.4], [el(49, 67, 9, 8), '#d8402f', [[el(46, 64, 4, 3), '#f58a72']], 3.4], ['M46 52C52 46 58 52 56 57C50 60 45 58 46 52z', '#5fae3a', 0, 3]],
  donut: [[el(50, 53, 45, 41) + el(50, 50, 13, 10), '#e0a052', [['M4 66H96V98H4z', '#c27f35']]], ['M7 48C8 26 28 10 50 10C72 10 92 26 93 48C94 60 86 64 82 58C78 68 68 70 64 62C58 74 44 74 40 64C34 70 24 68 22 60C16 66 6 60 7 48z' + el(50, 48, 16, 12.5), '#f283ad', [['M66 6C84 30 76 54 50 74L98 74L98 6z', '#d95f8f'], ['M16 44C18 30 28 22 38 18C30 26 24 34 23 46z', '#ffc7dc']]], { s: 'M34 28l5-2', f: '#fff', w: 4.6 }, { s: 'M60 22l5 2M24 48l1 5', f: '#ffe165', w: 4.6 }, { s: 'M72 36l4 3M42 60l5 1', f: '#6fd0f0', w: 4.6 }, { s: 'M66 56l4-3M28 38l3-4M52 24l3-4', f: '#fff', w: 4.6 }],
  croissant: [['M6 66C2 36 26 13 50 13C74 13 98 36 94 66C92 80 82 82 77 71C72 58 63 52 50 52C37 52 28 58 23 71C18 82 8 80 6 66z', '#e6a24a', [['M4 60C16 50 30 44 50 44C70 44 84 50 96 60L96 84H4z', '#c97f30'], ['M16 44C22 30 34 23 46 21C36 28 27 36 23 48z', '#ffd696'], ['M54 21C62 22 68 25 74 30C67 30 60 28 54 26z', '#ffd696']]], { s: 'M34 17C32 30 34 42 40 53M66 17C68 30 66 42 60 53M15 38C20 46 24 54 27 64M85 38C80 46 76 54 73 64', f: '#a5611f', w: 3.6 }],
  hotdog: [{ g: [50, 52, -24], t: [['M-44 -10C-44 -26 -34 -30 -22 -30H22C34 -30 44 -26 44 -10V6H-44z', '#d98f42', [['M-44 -10H44V8H-44z', '#b8702c']]], ['M-50 -4C-52 -16 -40 -19 -34 -18H34C44 -19 52 -14 50 -4C50 8 42 10 34 10H-34C-42 10 -49 8 -50 -4z', '#d2553a', [['M-52 0H52V14H-52z', '#ae3d2b'], ['M-38 -13H20V-9H-38z', '#f39a7c']]], ['M-44 4H44C46 22 38 28 26 28H-26C-38 28 -46 22 -44 4z', '#eda54b', [['M-46 16H46V32H-46z', '#cf8634'], ['M-36 8H10V12H-36z', '#ffd694']]], { s: 'M-40 -8L-30 0L-20 -10L-10 0L0 -10L10 0L20 -10L30 0L40 -8', f: LI, w: 9 }, { s: 'M-40 -8L-30 0L-20 -10L-10 0L0 -10L10 0L20 -10L30 0L40 -8', f: '#ffd034', w: 4.6 }] }],
  eis: [['M27 52L50 98L73 52z', '#e6ab58', [['M52 48L48 100L80 80L80 48z', '#c98838']]], { s: 'M34 58L58 82M44 54L65 72M66 58L42 82M56 54L36 70', f: '#a5682a', w: 2.6 }, [el(65, 36, 20, 19), '#8fd8c0', [['M70 16C76 34 66 48 50 56L90 60L90 14z', '#64b69c']]], [el(36, 36, 21, 20), '#f7a3bd', [['M40 16C48 34 40 46 26 56L60 58L60 14z', '#dc7d9c'], [el(28, 28, 6, 4), '#ffdbe6']]], ['M22 48C26 44 34 50 40 46C48 42 52 50 60 46C68 44 74 46 78 50C80 58 70 60 66 56C62 64 52 62 50 58C46 64 36 64 34 57C28 62 18 56 22 48z', '#fff3df', [['M20 55H82V68H20z', '#e3cda8']]], [el(50, 14, 8), '#e0303a', [[el(47.5, 11.5, 2.6), '#ff9d9a']]], { s: 'M52 6Q55 1 61 2', f: LI, w: 3 }],
  saft: [{ s: 'M46 40L62 4', f: LI, w: 9.6 }, { s: 'M46 40L62 4', f: '#7ac6e8', w: 4.4 }, ['M20 22L28 91Q50 98 72 91L80 22z', '#e6f2f8', [['M22 36Q50 44 78 36L72 92Q50 99 28 92z', '#ffab2e'], ['M56 38L54 100L84 96L84 34z', '#ee8a16'], [el(50, 36, 29, 5.5), '#ffd06a'], ['M27 28L34 88L39 90L33 28z', 'rgba(255,255,255,.6)']]], [el(77, 24, 18), '#ffa52b', [[el(77, 24, 14), '#fff0c0'], [el(77, 24, 11.5), '#ffb93e']]], { s: 'M77 13V35M66.5 18L87.5 30M66.5 30L87.5 18', f: '#fff0c0', w: 2.6 }],
  salat: [['M14 46C4 36 12 22 24 26C26 12 44 8 50 18C58 8 76 12 76 26C88 22 96 36 86 46C80 58 20 58 14 46z', '#7cc043', [['M60 8C78 28 72 46 46 60L98 60L98 8z', '#58992e'], ['M22 38C24 30 32 24 40 24C34 30 30 34 30 42z', '#c0e88a']]], { s: 'M50 22C48 32 48 40 50 50M30 32C34 38 36 42 36 48M70 32C66 38 64 42 64 48', f: '#48822a', w: 2.8 }, [el(31, 45, 11, 10), '#e8442f', [[el(27, 41, 4, 3), '#ff9d86']], 3.6], [el(69, 45, 11, 9.5), '#c9eaa0', [[el(69, 45, 7.5, 6), '#e6f7cc']], 3.6], [el(51, 47, 9, 8), '#e8442f', [[el(48, 44, 3, 2.4), '#ff9d86']], 3.6], ['M5 50Q50 62 95 50C94 74 78 92 50 92C22 92 6 74 5 50z', '#f2f4f8', [['M60 50C64 70 50 86 30 94L98 96L98 48z', '#cad2df'], ['M12 58C14 70 22 78 30 83C24 74 20 66 20 59z', '#ffffff']]]],
  suppe: [dampf(36), dampf(52), dampf(68), ['M6 46C8 74 24 92 50 92C76 92 92 74 94 46z', '#d9493c', [['M60 44C64 68 50 84 30 94L98 96L98 44z', '#ad3130'], ['M13 56C16 68 22 76 30 82C25 72 21 64 21 57z', '#f58d78']]], [el(50, 45, 45, 15), '#f7f2e8', [[el(50, 46, 38, 11.5), '#e8562f'], [el(50, 50, 36, 9), '#f4794a']]], { s: 'M34 46C38 40 50 40 52 46C54 51 46 52 45 48', f: '#fff0d8', w: 3.6 }, ['M62 44C66 38 74 40 74 46C70 50 63 49 62 44z', '#62ae3a', 0, 2.8]],
  nudeln: [teller(70), ['M14 62C10 44 26 26 48 26C72 26 90 42 86 62C82 78 18 78 14 62z', '#ffd873', [['M64 22C84 40 76 62 40 80L96 80L96 22z', '#e8b140']]], { s: 'M18 58C24 42 40 36 54 38M22 66C28 50 46 44 62 48M82 58C78 44 66 36 52 34M34 72C44 60 64 58 80 64M28 50C36 58 48 64 60 72', f: '#c98f26', w: 2.8 }, ['M30 40C28 28 42 20 54 22C68 22 76 32 70 41C66 48 60 42 56 48C50 54 42 46 38 48C34 48 30 46 30 40z', '#d63d2c', [['M58 18C68 32 60 44 44 54L80 54L80 18z', '#ac2b25'], [el(42, 31, 6, 3.4), '#f58a72']]], [el(50, 22, 11.5, 10.5), '#9b5a38', [['M54 10C60 22 54 30 44 34L70 34L70 10z', '#76402a'], [el(46, 18, 3.4, 2.4), '#cf906a']]], ['M62 26C68 18 78 22 77 29C71 33 63 32 62 26z', '#62ae3a', 0, 3]],
  schnitzel: [teller(68), ['M14 58C8 46 22 38 32 40C36 28 54 24 62 32C74 26 90 36 86 48C92 60 80 70 68 68C58 78 42 76 36 70C24 74 14 68 14 58z', '#e7a23f', [['M66 24C82 44 70 64 36 80L96 80L96 24z', '#c98129'], ['M26 52C30 44 40 40 48 38C42 45 36 50 34 58z', '#ffd48a']]], { s: 'M44 52l3 1M58 44l3 1M52 62l3 0M70 54l3 1M34 62l3 1M66 40l2 1', f: '#a9661c', w: 3.8 }, ['M58 66A17 17 0 0 1 92 66z', '#ffe04a', [['M62.5 66A12.5 12.5 0 0 1 87.5 66z', '#fff7bd']], 3.6], { s: 'M75 66V56M75 66L67 60M75 66L83 60', f: '#efc52e', w: 2.4 }, ['M18 72C14 66 20 60 25 63C28 58 36 60 34 66C40 68 36 76 30 74C26 78 18 78 18 72z', '#62ae3a', 0, 3.2]],
  fisch: [teller(70), ['M70 52L94 32C98 44 98 60 92 72z', '#3f86b4', [['M80 50L98 58L98 78L80 70z', '#2c6890']]], ['M34 34C44 20 60 22 66 34z', '#3f86b4', 0], ['M4 52C16 34 34 28 50 30C66 32 76 42 80 52C74 64 60 74 44 74C26 74 12 66 4 52z', '#5fb0d6', [['M2 56C20 66 50 66 82 52L82 80H2z', '#e6f3f8'], ['M52 26C64 40 62 60 48 78L58 78C72 66 78 54 80 48z', 'rgba(35,90,130,.28)'], ['M18 42C26 36 36 34 44 35C36 38 28 41 22 46z', '#b4e0f2']]], { s: 'M32 34C38 44 38 58 32 68', f: LI, w: 3.4 }, { s: 'M46 44q5 5 0 10M56 44q5 5 0 10M66 46q4 4 0 8', f: '#2f7ba6', w: 2.8 }, [el(20, 47, 4.8), '#fff', 0, 2.8], [el(20.5, 47.5, 2.2), LI, 0, 0], ['M40 86A14 14 0 0 1 68 86z', '#ffe04a', [['M44 86A10 10 0 0 1 64 86z', '#fff7bd']], 3.4]],
  braten: [teller(72), ['M70 32L86 14C84 6 94 4 95 11C102 12 100 21 93 20L78 40z', '#fbf3df', [['M80 30L98 10L104 24L80 44z', '#dccfae']]], ['M12 60C8 38 30 24 52 24C70 22 84 34 82 48C82 66 64 78 42 78C24 78 14 72 12 60z', '#b5622f', [['M64 18C82 40 70 62 34 84L96 84L96 18z', '#8c431f'], ['M22 52C26 40 36 34 48 32C40 40 34 46 32 56z', '#e8a06a']]], { s: 'M40 34L48 48M54 30L62 44M66 32L73 45M30 46L38 60M46 52L54 66M60 48L68 61', f: '#6d3216', w: 3.2 }, ['M14 78C12 72 18 68 23 71C27 67 33 71 31 76C31 82 16 84 14 78z', '#62ae3a', 0, 3.2], [el(78, 74, 8, 7), '#f3c45a', [[el(75, 71, 3, 2), '#fff0c0']], 3.4]],
  steak: [teller(70), ['M12 56C8 36 26 22 46 24C58 18 84 22 88 42C92 60 76 70 62 70C50 78 16 78 12 56z', '#fbe3cc', [['M66 18C88 40 76 62 44 82L98 82L98 18z', '#e4c0a0']]], ['M20 55C17 41 30 31 47 32C59 27 78 30 80 43C82 55 72 62 60 62C48 69 24 69 20 55z', '#a9452f', [['M62 24C76 42 66 56 38 72L92 72L92 24z', '#83301f'], ['M28 50C30 43 38 39 46 38C40 43 36 47 35 54z', '#d9826a']], 3.4], { s: 'M36 38L50 62M50 34L64 58M64 34L74 50', f: '#54190f', w: 4.4 }, ['M40 80C38 74 44 70 49 73C53 69 59 73 57 78C57 84 42 86 40 80z', '#62ae3a', 0, 3.2]],
  hummer: [{ s: 'M36 46L20 52M36 56L20 64M38 65L24 76M64 46L80 52M64 56L80 64M62 65L76 76', f: LI, w: 4.8 }, { s: 'M42 26C36 14 30 8 20 4M58 26C64 14 70 8 80 4', f: LI, w: 3 }, { s: 'M40 36C28 38 22 34 20 28M60 36C72 38 78 34 80 28', f: LI, w: 11 }, { s: 'M40 36C28 38 22 34 20 28M60 36C72 38 78 34 80 28', f: '#d8412f', w: 5 },
    ['M22 32C8 32 2 20 8 8C10 14 14 15 17 15C18 10 22 6 27 6C34 14 32 28 22 32z', '#ea5a3c', [['M20 10C26 20 24 28 16 34L38 34L38 4z', '#c03a2c']]], ['M78 32C92 32 98 20 92 8C90 14 86 15 83 15C82 10 78 6 73 6C66 14 68 28 78 32z', '#e04d34', [['M84 12C88 20 86 28 76 34L100 34L100 4z', '#b53328']]],
    ['M36 34C36 24 42 20 50 20C58 20 64 24 64 34L66 54Q50 62 34 54z', '#ea5a3c', [['M54 16V62H72V16z', '#c03a2c'], [el(43, 32, 3, 6), '#ffab90']]], ['M34 54Q50 62 66 54L64 64Q50 71 36 64z', '#e04d34', [['M54 50V74H72V50z', '#b53328']], 3.8], ['M36 64Q50 71 64 64L61 75Q50 80 39 75z', '#ea5a3c', [['M54 60V84H72V60z', '#c03a2c']], 3.8], ['M50 78C40 72 28 80 30 92C38 98 46 96 50 90C54 96 62 98 70 92C72 80 60 72 50 78z', '#e04d34', [['M54 70V99H76V70z', '#b53328']], 3.8], [el(44, 27, 2.6), LI, 0, 0], [el(56, 27, 2.6), LI, 0, 0]],
  doener: [{ g: [51, 52, -17], t: [{ g: [-50, -54, 0], t: [['M16 44C12 34 20 26 28 30C30 20 44 18 48 26C54 18 68 20 70 30C80 26 90 34 84 46z', '#7cc043', [['M60 18C76 30 70 42 40 52L96 52L96 18z', '#58992e']]], ['M20 50C18 40 28 36 34 40C38 32 48 34 50 40C56 34 66 36 66 43C74 38 84 44 80 54z', '#a9623a', [['M56 32C66 42 60 50 36 60L92 60L92 32z', '#81432a'], [el(34, 44, 5, 3), '#d59a72']]], { s: 'M42 44L48 34M62 46L72 37', f: '#e8442f', w: 6.4 }, { s: 'M30 46L24 38M54 46L56 37', f: '#f6f1ff', w: 5.4 }, ['M5 50C20 58 80 58 95 50C95 76 76 95 50 95C24 95 5 76 5 50z', '#efc584', [['M62 48C66 70 50 88 26 98L100 98L100 46z', '#d29d55'], ['M13 62C17 74 24 81 32 86C26 76 22 68 22 62z', '#fff0cf']]], { s: 'M22 62L38 88M38 60L56 90M56 60L71 84M74 58L82 71', f: '#a8662a', w: 4.6 }] }] }],
  tee: [dampf(38), dampf(56), [el(47, 82, 40, 12), '#f3f5f9', [[el(47, 86, 40, 11), '#c5cedc']]], { s: 'M76 46C94 42 96 66 72 68', f: LI, w: 13 }, { s: 'M76 46C94 42 96 66 72 68', f: '#ffffff', w: 5 }, ['M13 36C13 64 24 82 47 82C70 82 81 64 81 36z', '#ffffff', [['M56 32C60 56 48 74 30 84L90 86L90 32z', '#d3dbe7']]], [el(47, 36, 34, 10.5), '#f7f9fc', [[el(47, 38, 28, 7.5), '#c98a34'], [el(47, 41, 26, 5), '#e3ad54']]], { s: 'M30 38C26 48 28 52 28 56', f: '#8d95a6', w: 2.6 }, ['M20 55H37V72L28.5 77L20 72z', '#6cb84a', [['M29 52V80H40V52z', '#4a9032']], 3.4]],
  waffel: [[el(50, 56, 45, 38), '#d9963f', [[el(50, 62, 45, 36), '#b87428'], [el(50, 53, 40, 32), '#efb45a']]], { s: 'M28 27V82M42 21V88M58 21V88M72 27V82M12 42H88M7 56H93M14 70H86', f: '#b87428', w: 4.4 }, [el(50, 56, 45, 38), 'rgba(0,0,0,0)', 0], ['M28 50C24 40 34 34 40 37C42 28 56 28 58 36C68 32 76 42 70 50C74 60 62 64 56 60C50 66 40 64 38 59C30 62 26 56 28 50z', '#fffaf2', [['M60 28C68 44 60 54 40 66L82 66L82 28z', '#e2d6da']]], ['M40 32C39 20 48 14 55 17C64 15 68 26 62 34C57 42 46 42 42 37z', '#e8323c', [['M56 14C62 24 58 34 48 42L72 42L72 14z', '#bf2230'], [el(47, 25, 2.8, 2.2), '#ff9d9a']]], ['M45 18C42 12 47 10 51 13C54 7 60 9 59 14C64 14 64 19 59 20C54 21 48 21 45 18z', '#6cb53c', 0, 3.2]],
  fischbrot: [['M12 68H88C89 84 82 91 72 91H28C18 91 11 84 12 68z', '#e6a24a', [['M8 80H92V96H8z', '#c57c2d']]], ['M6 64C14 56 86 56 94 64C97 72 88 76 82 71C76 77 68 77 62 71C56 77 46 77 40 71C34 77 26 77 20 71C14 76 3 72 6 64z', '#7dc244', [['M4 69H98V80H4z', '#589c2f']]], ['M2 58C6 48 16 48 24 50H78L96 42C93 50 93 58 97 66L78 62H22C12 64 4 64 2 58z', '#9fb9c9', [['M0 57H98V70H0z', '#6f8fa5'], ['M22 52H66V55H22z', '#e2eef4']]], { s: 'M38 52a8 5 0 1 0 14 0M58 52a8 5 0 1 0 14 0', f: '#ffffff', w: 3.6 }, ['M12 46C12 22 30 10 50 10C70 10 88 22 88 46Q50 52 12 46z', '#efae55', [['M62 6C80 24 74 40 48 54L96 54L96 6z', '#d08a35'], ['M20 38C21 26 28 20 36 17C29 25 27 31 27 40z', '#ffdc9f']]], { s: 'M42 14C38 22 40 32 46 40M60 14C58 22 60 32 66 38', f: '#b56f26', w: 3.2 }],
  sushi: [['M4 72C4 62 12 58 22 58H56C66 58 72 64 72 72C72 84 64 88 56 88H20C10 88 4 84 4 72z', '#ffffff', [['M4 78H76V92H4z', '#d5dbe6']]], ['M2 62C4 46 20 42 38 42C56 42 72 46 76 62C76 70 66 72 60 67C46 62 28 62 16 68C8 72 2 70 2 62z', '#ff8b5a', [['M46 38C64 50 60 62 40 74L84 74L84 38z', '#e8663a']]], { s: 'M18 48L12 64M32 44L27 61M47 43L44 61M61 47L60 64', f: '#ffd9c2', w: 4 }, ['M50 22V46C50 54 94 54 94 46V22z', '#33433f', [['M76 14V60H100V14z', '#202c2a'], ['M55 26V46L60 48V27z', '#5e756e']]], [el(72, 22, 22, 12), '#ffffff', [[el(72, 25, 21, 11), '#e6eaf1']]], [el(72, 22, 9, 5.5), '#ff8b5a', [[el(74, 24, 8, 4.5), '#e8663a']], 3.2]],
  ramen: [{ s: 'M58 44L92 4M68 44L98 12', f: LI, w: 7.5 }, { s: 'M58 44L92 4M68 44L98 12', f: '#c9824a', w: 3 }, ['M6 50C8 76 24 94 50 94C76 94 92 76 94 50z', '#3d5f8f', [['M60 46C64 70 50 86 30 96L98 98L98 46z', '#2b4569'], ['M13 60Q50 74 87 60L85 67Q50 81 15 67z', '#e8edf5']]], [el(50, 49, 45, 16), '#f6f1e6', [[el(50, 51, 39, 12.5), '#d99a4a']]], { s: 'M18 52C24 42 34 58 42 48M28 58C36 46 44 62 54 52M58 58C66 48 74 60 82 50', f: '#ffe39a', w: 4.4 }, [el(34, 43, 13, 9.5), '#ffffff', [[el(35, 44, 7, 5.4), '#ffb42e']], 3.4], [el(62, 45, 11, 8), '#ffffff', 0, 3.2], { s: 'M58 46C58 40 67 41 66 46C65 49 61 48 62 45', f: '#f27ba0', w: 2.8 }, ['M44 34L50 16L64 20L58 38z', '#2f4a3e', [['M56 14L52 40H70V14z', '#1f342b']], 3.4]],
  brezel: [{ s: 'M50 47C40 14 7 16 8 46C9 76 34 87 50 87C66 87 91 76 92 46C93 16 60 14 50 47M50 47L27 80M50 47L73 80', f: LI, w: 20 }, { s: 'M8 46C9 76 34 87 50 87C66 87 91 76 92 46', f: '#a8602a', w: 11.5 }, { s: 'M50 47L73 80', f: LI, w: 19 }, { s: 'M50 47L73 80', f: '#b96d30', w: 10.5 }, { s: 'M50 47C40 14 7 16 8 46M50 47C60 14 93 16 92 46', f: '#c67c38', w: 11.5 }, { s: 'M50 47L27 80', f: LI, w: 19 }, { s: 'M53.5 42L27 80', f: '#c67c38', w: 10.5 }, { s: 'M14 34C17 26 25 25 32 30M67 30C74 25 83 26 86 34M14 62C18 70 25 76 32 79M46 55L34 72', f: '#f0b878', w: 3.6 }, { s: 'M23 25l.1 0M42 37l.1 0M58 37l.1 0M77 25l.1 0M9 47l.1 0M91 47l.1 0M50 87l.1 0M62 85l.1 0M80 72l.1 0M63 65l.1 0', f: '#fffaf0', w: 5 }]
};/* ---------- Waren der Events: Hafen (eh_) und Weihnachtsmarkt (ev_) ---------- */
var WARE = {
  eh_krebs: [{ s: 'M26 62L10 58M25 70L8 74M30 78L16 88M74 62L90 58M75 70L92 74M70 78L84 88', f: LI, w: 11 }, { s: 'M26 62L10 58M25 70L8 74M30 78L16 88M74 62L90 58M75 70L92 74M70 78L84 88', f: '#d8512f', w: 4.4 }, { s: 'M30 52C20 48 18 42 20 34M70 52C80 48 82 42 80 34', f: LI, w: 13 }, { s: 'M30 52C20 48 18 42 20 34M70 52C80 48 82 42 80 34', f: '#d8512f', w: 5.6 },
    ['M22 38C6 38 0 24 8 10C12 14 14 18 18 19C18 12 24 6 32 8C40 18 36 36 22 38z', '#ee6a3c', [['M24 8C32 20 28 30 14 40L42 42L42 6z', '#c7452b'], [el(13, 24, 2.6, 5), '#ffb48e']]], ['M78 38C94 38 100 24 92 10C88 14 86 18 82 19C82 12 76 6 68 8C60 18 64 36 78 38z', '#e55c34', [['M86 12C92 24 88 32 76 42L100 42L100 8z', '#bb3d27']]],
    { s: 'M40 48V34M60 48V34', f: LI, w: 6 }, [el(40, 31, 6.4), '#fff', 0, 3.4], [el(60, 31, 6.4), '#fff', 0, 3.4], [el(41, 32, 2.8), LI, 0, 0], [el(59, 32, 2.8), LI, 0, 0], ['M18 64C18 48 32 42 50 42C68 42 82 48 82 64C82 80 66 88 50 88C34 88 18 80 18 64z', '#ee6a3c', [['M62 38C76 58 66 74 34 86L90 94L90 38z', '#cc4a2c'], ['M26 60C28 52 36 48 44 47C36 52 32 57 31 65z', '#ffb48e']]], { s: 'M41 70Q50 77 59 70', f: LI, w: 3.4 }],
  eh_garnele: [{ s: 'M68 24C84 12 92 14 96 20M66 20C76 4 86 2 92 4', f: LI, w: 3 }, { s: 'M34 60L26 70M44 68L38 80M56 72L54 85M68 68L70 80', f: LI, w: 4.4 }, ['M14 34C4 28 2 16 8 8C14 12 18 14 24 14C24 22 24 30 20 36z', '#f07a4e', [['M14 10L18 38L30 36L28 10z', '#cf5534']], 3.8],
    ['M18 30C14 56 30 82 60 78C84 74 94 52 84 34C80 24 70 18 58 20C68 28 74 40 66 50C56 60 38 52 34 30C30 26 22 26 18 30z', '#ff9a6a', [['M14 46C26 70 50 78 74 66C86 58 92 44 88 30L100 60L60 96L10 80z', '#e8744a'], ['M22 34C22 40 23 46 26 51L30 48C28 44 27 38 28 32z', '#ffd2b4']]], { s: 'M32 36L18 42M36 46L22 58M44 54L34 70M54 57L52 77M65 52L74 70', f: '#c9532f', w: 3.4 }, [el(72, 33, 4.4), '#fff', 0, 3], [el(72.5, 33.5, 1.9), LI, 0, 0]],
  eh_lachs: [['M74 50L95 28C99 40 99 62 95 74z', '#e88a78', [['M78 52L99 56L99 80L78 74z', '#c9655a']]], ['M40 30C48 16 62 18 66 32z', '#e88a78', 0], ['M46 72C50 84 60 84 62 70z', '#d8766a', 0, 3.8], ['M3 50C14 30 34 24 52 26C68 28 78 40 82 50C76 64 62 74 44 74C24 74 10 66 3 50z', '#f2a593', [['M0 54C22 62 54 64 84 50L84 84H0z', '#fde6da'], ['M56 22C68 38 64 60 50 78L60 78C74 68 82 56 84 48z', 'rgba(150,50,50,.2)'], ['M18 38C28 32 38 30 48 30C38 34 28 38 22 43z', '#ffd8cb']]], { s: 'M32 32C38 42 38 58 32 68', f: LI, w: 3.4 }, { s: 'M46 36l.1 0M56 38l.1 0M50 44l.1 0M62 44l.1 0M68 40l.1 0M42 42l.1 0', f: '#b04f48', w: 4.4 }, [el(18, 45, 4.8), '#fff', 0, 2.8], [el(18.5, 45.5, 2.2), LI, 0, 0], { s: 'M6 54Q12 59 18 56', f: LI, w: 3 }],
  eh_makrele: [['M76 50L94 24C98 36 90 46 88 50C90 54 98 64 94 76z', '#2f8f8a', [['M80 52L98 54L98 80L80 70z', '#1f6d6c']]], ['M44 34C50 24 58 24 62 34z', '#2f8f8a', 0, 3.8], ['M2 50C16 32 34 30 52 32C68 34 78 42 86 50C78 60 66 68 48 69C30 70 14 64 2 50z', '#3fb0a6', [['M0 52C24 58 60 58 88 50L88 80H0z', '#eef6f6'], ['M14 40C24 36 34 34 42 34C32 37 24 41 18 45z', '#a7e6dc']]], { s: 'M34 34C38 44 38 56 34 66', f: LI, w: 3.4 }, { s: 'M44 34q4 6 0 13M52 34q4 6 0 13M60 35q4 6 0 12M68 38q3 5 0 9', f: '#176460', w: 3.6 }, [el(18, 46, 4.6), '#fff', 0, 2.8], [el(18.5, 46.5, 2.1), LI, 0, 0]],
  eh_barsch: [['M74 52L95 32C99 44 99 62 94 74z', '#d8432f', [['M78 54L99 56L99 80L78 72z', '#ac2d25']]], ['M26 34L32 18L38 26L44 12L51 24L58 14L62 26L70 22L72 40z', '#d8432f', [['M26 30H74V44H26z', '#b5352a']], 3.8], ['M4 54C14 32 34 26 50 28C68 30 78 42 82 54C74 70 60 80 42 80C22 80 10 70 4 54z', '#ef6a48', [['M2 60C22 70 54 70 84 54L84 90H2z', '#ffd9bd'], ['M54 24C68 40 64 64 48 84L60 84C74 72 82 58 84 50z', 'rgba(130,20,20,.22)'], ['M18 42C26 35 36 33 44 33C36 37 28 41 23 47z', '#ffb999']]], { s: 'M33 36C39 46 39 62 33 73', f: LI, w: 3.4 }, { s: 'M46 46q6 5 0 11M56 46q6 5 0 11M66 47q5 5 0 9', f: '#b5352a', w: 3 }, [el(20, 49, 6), '#fff', 0, 3], [el(20.5, 49.5, 2.8), LI, 0, 0]],
  eh_krake: [['M20 58C4 60 0 78 10 84C16 88 22 82 18 78C22 90 36 92 38 82C40 94 60 94 62 82C64 92 78 90 82 78C78 82 84 88 90 84C100 78 96 60 80 58z', '#b05ab8', [['M54 56V100H100V56z', '#8a3f98']]], ['M16 44C16 20 30 6 50 6C70 6 84 20 84 44C84 62 70 72 50 72C30 72 16 62 16 44z', '#c573cc', [['M60 2C80 24 76 54 40 74L92 80L92 2z', '#a052ac'], ['M24 38C25 26 32 18 40 15C33 23 30 30 30 40z', '#ecb4ee']]], [el(37, 46, 9, 10), '#fff', 0, 3.4], [el(63, 46, 9, 10), '#fff', 0, 3.4], [el(39, 48, 4.4, 5.4), LI, 0, 0], [el(61, 48, 4.4, 5.4), LI, 0, 0], [el(37.5, 46, 1.6), '#fff', 0, 0], [el(59.5, 46, 1.6), '#fff', 0, 0], { s: 'M43 62Q50 68 57 62', f: LI, w: 3.2 }, [el(52, 20, 4, 3), '#a052ac', 0, 0], [el(62, 26, 3, 2.4), '#8a3f98', 0, 0], { s: 'M12 76l.1 0M27 82l.1 0M50 84l.1 0M73 82l.1 0M88 76l.1 0', f: '#f3c9f2', w: 5 }],
  eh_muschel: [['M38 80L34 94H66L62 80z', '#e08a6a', [['M52 78V98H72V78z', '#bd6a50']], 3.8], ['M50 86C36 86 10 66 6 42C5 34 12 28 18 32C16 20 28 12 35 19C38 6 54 3 60 14C68 8 80 14 80 24C90 22 97 32 94 42C90 66 64 86 50 86z', '#ffc4a4', [['M60 8C72 34 66 62 46 90L100 90L100 8z', '#eb9b80'], ['M16 44C18 40 22 40 24 44C28 56 34 66 40 73C28 66 18 56 16 44z', '#ffe8d8']]], { s: 'M48 82C36 66 26 50 20 34M49 82C44 62 40 40 37 21M50 82C54 60 58 38 60 17M52 82C62 64 72 46 79 27M53 82C68 70 82 56 92 42', f: '#c97058', w: 3.2 }],
  eh_kokos: [[el(40, 46, 36, 36), '#8a5a36', [['M44 6C66 28 58 62 26 84L84 88L84 6z', '#64402a'], ['M14 38C16 26 24 18 34 16C26 24 22 32 21 42z', '#b98a5e']]], { s: 'M22 58l6 5M34 26l5 4M20 46l4 3M48 20l5 3', f: '#4a2d1c', w: 3.4 }, [el(30, 42, 4, 4.6), '#3a2216', 0, 0], [el(43, 40, 4, 4.6), '#3a2216', 0, 0], [el(37, 52, 4, 4.6), '#3a2216', 0, 0], [el(67, 70, 29, 24), '#8a5a36', [['M66 72H100V100H60z', '#64402a']]], [el(67, 66, 25, 18), '#ffffff', [[el(68, 69, 18, 12), '#cfe0ea'], [el(67, 70, 15, 9), '#e8f4fa']], 3.4]],
  eh_banane: [['M70 10L80 6L84 18C96 40 86 72 56 86C40 94 20 92 8 82C6 78 8 74 12 74C40 76 66 56 70 10z', '#ffd43a', [['M80 14C88 44 70 74 16 84L20 96L70 96L100 60L98 10z', '#edae24'], ['M72 30C70 50 58 66 40 74C54 72 70 58 76 36z', '#fff0a0']]], ['M69 12L67 4L80 2L82 14z', '#8a6a2c', 0, 3.8], ['M12 74C6 72 4 80 8 83L14 84z', '#5b431f', 0, 3.4], ['M56 16L66 13C64 34 44 54 16 56C8 56 4 50 8 46C32 44 50 34 56 16z', '#ffe05a', [['M62 14C58 36 40 50 10 50L10 62L70 62L70 14z', '#f2bd30'], ['M54 26C48 36 38 43 26 46C38 46 50 40 57 28z', '#fff6bd']]], ['M56 18L54 9L64 7L67 15z', '#8a6a2c', 0, 3.8]],
  eh_perle: [['M8 48C2 40 6 30 14 28C14 18 24 12 32 16C36 6 48 4 54 10C62 4 74 8 76 18C86 18 94 28 90 38C96 44 92 54 84 54H16C12 54 9 51 8 48z', '#a48fc4', [['M60 4C78 22 72 42 54 58L100 58L100 4z', '#7f6aa6'], ['M16 40C16 32 22 26 28 24C24 30 23 36 24 44z', '#d8caec']]], { s: 'M50 52V14M42 52C38 38 34 28 31 19M58 52C62 38 68 28 73 20M34 52C28 44 22 38 15 31M66 52C74 44 80 38 88 36', f: '#6c5894', w: 2.8 },
    [el(50, 58, 42, 13), '#f9d3dc', [[el(50, 63, 40, 11), '#e6abbd']]], [el(50, 50, 13.5, 13), '#ffffff', [['M54 34C62 48 56 60 40 66L72 66L72 34z', '#d5d9ea'], [el(45, 45, 4, 3), '#ffffff']], 3.8], ['M8 58C20 70 32 64 38 69C46 75 54 75 62 69C68 64 80 70 92 58C92 78 74 92 50 92C26 92 8 78 8 58z', '#a48fc4', [['M60 64C66 76 56 86 34 94L98 96L98 56z', '#7f6aa6'], ['M15 66C17 74 23 80 31 84C27 78 24 74 24 68z', '#d8caec']]], { s: 'M50 76V88M36 73L40 86M64 73L60 86M23 70L31 80M77 70L69 80', f: '#6c5894', w: 2.8 }],
  ev_lebkuchen: [['M50 90C24 74 4 56 6 34C8 14 34 6 50 26C66 6 92 14 94 34C96 56 76 74 50 90z', '#a8622f', [['M64 8C86 30 74 62 40 86L100 92L100 8z', '#7f431d'], ['M16 38C15 28 22 22 30 21C24 27 22 34 24 44z', '#d79a62']]], { s: 'M50 79C30 66 14 52 15 35C17 22 34 18 44 32L50 40L56 32C66 18 83 22 85 35C86 52 70 66 50 79z', f: '#ffffff', w: 4 }, { s: 'M30 46q5-6 10 0t10 0 10 0 10 0', f: '#ffffff', w: 4 }, { s: 'M38 58l.1 0M50 62l.1 0M62 58l.1 0', f: '#ff5a5a', w: 7 }, { s: 'M50 14C44 4 36 6 36 12C36 18 46 18 50 14C54 4 64 6 64 12C64 18 54 18 50 14z', f: '#e0303a', w: 4.6 }],
  ev_punsch: [dampf(34), dampf(50), dampf(64), { s: 'M72 44C94 38 98 72 70 72', f: LI, w: 14 }, { s: 'M72 44C94 38 98 72 70 72', f: '#d8433a', w: 5.6 }, ['M16 34L20 86Q46 98 72 86L76 34z', '#e2504a', [['M52 30L50 100L84 100L84 30z', '#b8353a'], ['M22 42L25 82L31 85L28 42z', '#ff9e92']]], { s: 'M46 50V74M35.5 56L56.5 68M56.5 56L35.5 68', f: '#ffffff', w: 3.8 }, [el(46, 34, 30, 9.5), '#fbf3ec', [[el(46, 35.5, 24, 6.5), '#8a1f38'], [el(46, 38, 22, 4), '#b03050']]], { s: 'M60 36L72 12', f: LI, w: 9 }, { s: 'M60 36L72 12', f: '#a8662a', w: 3.8 }, [el(36, 33, 8, 4.6), '#ffa52b', [[el(36, 33, 4.5, 2.4), '#ffe0a0']], 3]],
  ev_mandeln: [{ g: [34, 32, -24], t: [['M-13 6C-14 -8 -4 -19 0 -20C4 -19 14 -8 13 6C10 15 -10 15 -13 6z', '#b8682e', [['M2 -22V20H16V-22z', '#8f4a1e'], [el(-5, -4, 2.6, 5), '#e8a868']], 3.8]] }, { g: [66, 30, 20], t: [['M-13 6C-14 -8 -4 -19 0 -20C4 -19 14 -8 13 6C10 15 -10 15 -13 6z', '#b8682e', [['M2 -22V20H16V-22z', '#8f4a1e'], [el(-5, -4, 2.6, 5), '#e8a868']], 3.8]] }, { g: [50, 24, -4], t: [['M-14 6C-15 -8 -4 -20 0 -21C4 -20 15 -8 14 6C10 16 -10 16 -14 6z', '#c87a3a', [['M2 -24V20H18V-24z', '#a0582a'], [el(-5, -4, 3, 5.4), '#f2bb7c']], 3.8]] }, ['M14 38L86 38L56 96Q50 99 44 96z', '#f4ead6', [['M52 34L50 100L96 60L96 34z', '#d8c6a4']]], { s: 'M28 44L50 82M44 44L62 72M60 44L70 60', f: '#d8433a', w: 5 }, ['M12 36Q50 48 88 36L84 46Q50 58 16 46z', '#ffffff', [['M52 34V60H92V34z', '#dccfb6']], 3.8]],
  ev_stollen: [['M6 62C2 40 24 22 50 20C78 18 98 36 94 60C92 76 78 82 50 82C22 82 8 78 6 62z', '#d2914e', [['M4 66H98V90H4z', '#a8662c']]], ['M8 56C6 38 26 24 50 22C76 20 94 36 92 54C86 62 80 54 74 58C68 64 62 56 56 60C48 66 42 58 36 62C28 66 22 58 16 62C12 62 9 60 8 56z', '#ffffff', [['M62 16C82 32 78 50 56 66L98 70L98 16z', '#dfe5ee']]], { s: 'M22 46C36 36 58 32 80 38M34 54C46 46 62 44 78 48', f: '#c9d2de', w: 3.2 }, [el(24, 72, 4), '#7a2436', 0, 0], [el(44, 73, 3.6), '#e0a92e', 0, 0], [el(62, 72, 4), '#7a2436', 0, 0], [el(78, 69, 3.4), '#5fa03a', 0, 0], ['M50 22C46 10 34 10 30 16C34 20 40 24 50 22C60 24 66 20 70 14C64 8 54 10 50 22z', '#4f9a3a', [['M50 24L72 12L72 26z', '#38782a']], 3.4], [el(46, 22, 4.4), '#e0303a', 0, 2.8], [el(55, 23, 4.4), '#e0303a', 0, 2.8]]
};/* zeichnet ein Zeichen in ein Feld px×px. [Pfad, Farbe, Breite] in der Schattierung = Strich, der im Teil bleibt · { g: [x, y, Grad], t: [Teile] } = gedreht */
function malen(x, teile) {
  teile.forEach(function (t) {
    if (t.g) { x.save(); x.translate(t.g[0], t.g[1]); x.rotate(t.g[2] * Math.PI / 180); malen(x, t.t); x.restore(); return; }
    if (t.s) { x.strokeStyle = t.f; x.lineWidth = t.w; x.stroke(new Path2D(t.s)); return; }
    var p = new Path2D(t[0]); x.fillStyle = t[1]; x.fill(p, 'evenodd'); if (t[2]) { x.save(); x.clip(p, 'evenodd'); t[2].forEach(function (q) { if (q[2]) { x.strokeStyle = q[1]; x.lineWidth = q[2]; x.stroke(new Path2D(q[0])); } else { x.fillStyle = q[1]; x.fill(new Path2D(q[0]), 'evenodd'); } }); x.restore(); }
    var w = t[3] === undefined ? LW : t[3]; if (w) { x.strokeStyle = LI; x.lineWidth = w; x.stroke(p); }
  });
}
function zeichne(x, teile, px) { x.save(); x.scale(px / 100, px / 100); x.translate(2.5, 2.5); x.scale(0.95, 0.95); x.lineJoin = x.lineCap = 'round'; malen(x, teile); x.restore(); }

/* ---------- Trankflaschen ---------- jede Sorte mit eigener Form; f = [hell, satt, dunkel], fuell 0..1 (nichts = voll), innen = kleines Zeichen (24×24) */
var FORM = {
  rund: 'M39 26V39C23 45 13 56 13 69C13 87 30 95 50 95C70 95 87 87 87 69C87 56 77 45 61 39V26z', kolben: 'M39 26V44L12 83C8 90 12 95 19 95H81C88 95 92 90 88 83L61 44V26z',
  herz: 'M39 26V37C26 30 9 41 10 58C11 76 36 88 50 96C64 88 89 76 90 58C91 41 74 30 61 37V26z', kristall: 'M39 26V38L16 52L10 72L28 95H72L90 72L84 52L61 38V26z',
  doppel: 'M39 26V34C27 38 24 50 32 56C15 60 9 70 12 81C15 92 30 95 50 95C70 95 85 92 88 81C91 70 85 60 68 56C76 50 73 38 61 34V26z', bauch: 'M37 26V41C13 43 6 57 6 71C6 88 24 95 50 95C76 95 94 88 94 71C94 57 87 43 63 41V26z',
  hoch: 'M37 26V36C25 40 22 47 22 55V84C22 92 28 95 36 95H64C72 95 78 92 78 84V55C78 47 75 40 63 36V26z'
};
var SORTE = { flitz: 'kolben', sofort: 'kristall', koch: 'rund', nach: 'hoch', hunger: 'bauch', perfekt: 'herz', blick: 'rund', doppel: 'doppel', gold: 'kristall', gott: 'herz' }, flNr = 0;
MZ.flasche = function (id, f, fuell, innen) {
  var n = 'mzf' + (++flNr), d = FORM[SORTE[id]] || FORM.rund, y = fuell === null || fuell === undefined ? 44 : 93 - 49 * Math.max(0.06, Math.min(1, fuell));
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><clipPath id="' + n + '"><path d="' + d + '"/></clipPath></defs><g stroke-linejoin="round" stroke-linecap="round"><path d="' + d + '" fill="#e8f3f8"/><g clip-path="url(#' + n + ')"><path d="M0 ' + y + 'c16-5 34 5 50 0s34-5 50 0V100H0z" fill="' + f[1] + '"/><path d="M0 ' + y + 'c16-5 34 5 50 0s34-5 50 0v7c-16-5-34 5-50 0s-34-5-50 0z" fill="' + f[0] + '"/><path d="M66 20C82 50 76 80 50 100H100V20z" fill="' + f[2] + '" opacity=".28"/><circle cx="27" cy="82" r="4" fill="' + f[0] + '"/><circle cx="71" cy="85" r="3" fill="' + f[0] + '"/><circle cx="37" cy="89" r="2.4" fill="' + f[0] + '"/></g>' +
    '<path d="M24 74C20 64 25 54 34 49" fill="none" stroke="#fff" stroke-width="5" opacity=".9"/><path d="' + d + '" fill="none" stroke="' + LI + '" stroke-width="4.6"/><path d="M38 7H62L60 24H40z" fill="#c98a55"/><path d="M51 7H62L60 24H51z" fill="#a0653b"/><path d="M38 7H62L60 24H40z" fill="none" stroke="' + LI + '" stroke-width="4.2"/><rect x="32" y="22" width="36" height="9" rx="4.5" fill="#f4fafc" stroke="' + LI + '" stroke-width="4.2"/>' +
    (innen ? '<g transform="translate(31 49) scale(1.6)" fill="none" stroke="' + LI + '" stroke-width="5.2">' + innen.replace(/fill="#fff"/g, 'fill="' + LI + '"') + '</g><g transform="translate(31 49) scale(1.6)" fill="none" stroke="#fff" stroke-width="2.5">' + innen + '</g>' : '') + '</g></svg>';
};

MZ.BILD = BILD; MZ.MAHL = MAHL; MZ.WARE = WARE;
MZ.fuer = function (id) { var t = MAHL[id] || WARE[id] || BILD[String(id).replace(/^e[mz]_/, '')]; return t ? function (x, px) { zeichne(x, t, px); } : null; };
})();
/* ================= Imbiss-Meile (Neubau 24.12.2026) – Modelle =================
   Essen, Maschinen, kleine Flitzer, Autos, Bäume … alles aus einfachen runden Formen mit Ecken-Farben, zu wenigen Körpern zusammengelegt. */
(function () {
'use strict';
var M = window.MeileModelle = {}, T = null, PI = Math.PI;

/* ---------- Baukasten: sammelt Formen je Material ---------- */
var tc = null, tm = null;
M.start = function () { T = window.THREE; tc = new T.Color(); tm = new T.Matrix4(); };
function Kasten() { this.t = {}; this.o = [0, 0, 0]; this.d = 0; this.s = 1; }
M.Kasten = Kasten;
var KP = Kasten.prototype;
/* ab hier versetzt/gedreht bauen */
KP.bei = function (x, y, z, d, s) { this.o = [x || 0, y || 0, z || 0]; this.d = d || 0; this.s = s || 1; return this; };
/* gedeckte Farben: nimmt Knallfarben die Sättigung (s) und etwas Helligkeit (v); Weiß und Grau bleiben. Ein Kasten mit .fi = [s, v] macht das für alles darin. */
var EDEL = {};
M.edler = function (f, s, v) { var n = f + s + v; if (!EDEL[n]) { var c = new T.Color(f), h = {}; c.getHSL(h, T.SRGBColorSpace); c.setHSL(h.h, h.s * s, h.l * (1 - (1 - v) * Math.min(1, h.s * 1.6)), T.SRGBColorSpace); EDEL[n] = '#' + c.getHexString(); } return EDEL[n]; };
KP.roh = function (mat, g, f) {
  if (this.fi && mat !== 'licht' && mat !== 'glut' && mat !== 'fenster') f = M.edler(f, this.fi[0], this.fi[1]);
  if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); if (this.kant) g.computeVertexNormals();
  var n = g.attributes.position.count, a = new Float32Array(n * 3), i; tc.set(f); for (i = 0; i < n; i++) { a[i * 3] = tc.r; a[i * 3 + 1] = tc.g; a[i * 3 + 2] = tc.b; }
  g.setAttribute('color', new T.BufferAttribute(a, 3));
  if (this.s !== 1) g.scale(this.s, this.s, this.s); if (this.d) g.rotateY(this.d); g.translate(this.o[0], this.o[1], this.o[2]);
  (this.t[mat] || (this.t[mat] = [])).push(g); return this;
};
/* Kiste: Mitte x/z, unten y; r = Rundung */
KP.box = function (mat, f, x, y, z, w, h, d, r, rx, ry, rz) {
  var g = r ? M.rund(w, h, d, r) : new T.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y + h / 2, z); return this.roh(mat, g, f);
};
KP.zyl = function (mat, f, x, y, z, r0, r1, h, n, rx, rz) { var g = new T.CylinderGeometry(r1, r0, h, n || 14); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y + h / 2, z); return this.roh(mat, g, f); };
KP.kug = function (mat, f, x, y, z, a, b, c, n, von) { var g = new T.SphereGeometry(1, n || 12, Math.max(6, (n || 12) * 0.7 | 0), 0, 2 * PI, 0, von || PI); g.scale(a, b === undefined ? a : b, c === undefined ? a : c); g.translate(x, y, z); return this.roh(mat, g, f); };
KP.ring = function (mat, f, x, y, z, R, r, rx, bogen, n) { var g = new T.TorusGeometry(R, r, 8, n || 18, bogen || 2 * PI); if (rx === undefined) rx = PI / 2; g.rotateX(rx); g.translate(x, y, z); return this.roh(mat, g, f); };
KP.stab = function (mat, f, a, b, r, n) { var v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), g = new T.CylinderGeometry(r, r, l, n || 8); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return this.roh(mat, g, f); };
KP.dreh = function (mat, f, x, y, z, p, n, von, bogen) { var g = new T.LatheGeometry(p.map(function (q) { return new T.Vector2(q[0], q[1]); }), n || 16, von || 0, bogen || 2 * PI); g.translate(x, y, z); return this.roh(mat, g, f); };
KP.form = function (mat, f, punkte, tiefe, x, y, z, rx, ry) { var s = new T.Shape(); punkte.forEach(function (p, i) { if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); }); s.closePath(); var g = new T.ExtrudeGeometry(s, { depth: tiefe, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1 }); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x, y, z); return this.roh(mat, g, f); };
/* glatte Fläche am Boden von x0/z0 bis x1/z1 */
KP.flach = function (mat, f, x0, z0, x1, z1, y) { var g = new T.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-PI / 2); g.translate((x0 + x1) / 2, y || 0, (z0 + z1) / 2); return this.roh(mat, g, f); };
/* kantiger Klumpen (Baumkrone, Frisur …): immer gleich bei gleicher Saat */
KP.eck = function (mat, f, x, y, z, a, b, c, saat, d) {
  var g = new T.IcosahedronGeometry(1, d === undefined ? 1 : d), p, i; if (g.index) g = g.toNonIndexed(); p = g.attributes.position;
  for (i = 0; i < p.count; i++) { var X = Math.round(p.getX(i) * 100), Y = Math.round(p.getY(i) * 100), Z = Math.round(p.getZ(i) * 100), h = Math.sin(X * 1.29 + Y * 7.82 + Z * 3.77 + (saat || 1) * 3.1) * 437.58; h -= Math.floor(h); h = 0.88 + h * 0.18; p.setXYZ(i, X / 100 * h * a, Y / 100 * h * b, Z / 100 * h * c); }
  g.computeVertexNormals(); g.translate(x, y, z); return this.roh(mat, g, f);
};
function zusammen(l) {
  var n = 0, i, o = 0; l.forEach(function (g) { n += g.attributes.position.count; }); var p = new Float32Array(n * 3), q = new Float32Array(n * 3), c = new Float32Array(n * 3);
  for (i = 0; i < l.length; i++) { var g = l[i]; p.set(g.attributes.position.array, o); q.set(g.attributes.normal.array, o); c.set(g.attributes.color.array, o); o += g.attributes.position.count * 3; g.dispose(); }
  var e = new T.BufferGeometry(); e.setAttribute('position', new T.BufferAttribute(p, 3)); e.setAttribute('normal', new T.BufferAttribute(q, 3)); e.setAttribute('color', new T.BufferAttribute(c, 3)); e.computeBoundingSphere(); return e;
}
KP.fertig = function () { var a = {}, k; for (k in this.t) a[k] = zusammen(this.t[k]); return a; };
KP.eins = function () { var l = [], k; for (k in this.t) l = l.concat(this.t[k]); return zusammen(l); };
var rundLager = {};
M.rund = function (w, h, d, r) {
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001); var s = [w, h, d, r].map(function (v) { return v.toFixed(3); }).join();
  if (!rundLager[s]) { var S = new T.Shape(), a = w / 2 - r, b = h / 2 - r, e = Math.max(0.001, r); S.moveTo(-a, -b - 0.0001); S.lineTo(a, -b); S.lineTo(a, b); S.lineTo(-a, b); S.closePath(); var g = new T.ExtrudeGeometry(S, { depth: Math.max(0.002, d - 2 * r), bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelSegments: 1, curveSegments: 1 }); g.translate(0, 0, -(d - 2 * r) / 2); rundLager[s] = g; }
  return rundLager[s].clone();
};

/* ================= Essen (rund 0,45 m breit, steht auf y = 0) ================= */
var E = {};
function teller(k, r, f) { k.dreh('e', f || '#ffffff', 0, 0, 0, [[0, 0.012], [r * 0.6, 0.014], [r * 0.95, 0.045], [r, 0.05], [r * 0.98, 0.03], [r * 0.6, 0], [0, 0]], 22); }
function becher(k, f, h, r) { k.zyl('e', f, 0, 0, 0, r * 0.78, r, h, 18); }
function pappe(k, f, w, d) { k.box('e', f, 0, 0, 0, w, 0.03, d, 0.012); k.box('e', f, 0, 0, d / 2, w, 0.09, 0.02, 0, 0.35); k.box('e', f, 0, 0, -d / 2, w, 0.09, 0.02, 0, -0.35); k.box('e', f, w / 2, 0, 0, 0.02, 0.09, d, 0, 0, 0, -0.35); k.box('e', f, -w / 2, 0, 0, 0.02, 0.09, d, 0, 0, 0, 0.35); }
E.pommes = function (k) {
  k.form('e', '#e23b32', [[-0.13, 0], [0.13, 0], [0.19, 0.26], [0.1, 0.2], [0, 0.18], [-0.1, 0.2], [-0.19, 0.26]], 0.13, 0, 0, -0.065); k.form('e', '#ffffff', [[-0.05, 0.05], [0.05, 0.05], [0.065, 0.13], [-0.065, 0.13]], 0.004, 0, 0, 0.078);
  for (var i = 0; i < 17; i++) { var x = -0.15 + (i % 6) * 0.06, z = -0.045 + ((i / 6) | 0) * 0.045, h = 0.17 + ((i * 7) % 5) * 0.022; k.box('e', i % 3 ? '#f7c948' : '#eeb02f', x * 0.95, 0.15, z, 0.034, h, 0.034, 0.008, (i % 3 - 1) * 0.1, 0, -x * 0.9); }
};
E.wurst = function (k) { pappe(k, '#f6efe0', 0.44, 0.26); for (var i = 0; i < 6; i++) k.zyl('e', i % 2 ? '#9c4a22' : '#a8532a', -0.16 + i * 0.064, 0.03, (i % 2 - 0.5) * 0.05, 0.062, 0.062, 0.05, 12, 0, 1.25); k.kug('e', '#d32a1c', 0, 0.115, 0, 0.17, 0.03, 0.08); k.kug('e', '#d32a1c', 0.09, 0.105, 0.04, 0.08, 0.03, 0.06); for (i = 0; i < 9; i++) k.box('e', '#e9a11f', -0.12 + (i * 37 % 24) * 0.01, 0.135, -0.05 + (i * 53 % 10) * 0.01, 0.012, 0.008, 0.012); k.stab('e', '#f3dba8', [0.15, 0.1, 0.02], [0.23, 0.2, 0.06], 0.008); };
E.limo = function (k) { becher(k, '#e23b32', 0.3, 0.12); k.zyl('e', '#ffffff', 0, 0.09, 0, 0.1075, 0.114, 0.08, 18); k.zyl('e', '#f4f4f4', 0, 0.3, 0, 0.128, 0.122, 0.03, 18); k.stab('e', '#ffd34d', [0.02, 0.3, 0], [0.07, 0.48, 0.02], 0.014); k.stab('e', '#ffd34d', [0.07, 0.48, 0.02], [0.15, 0.5, 0.05], 0.014); };
E.burger = function (k) { k.dreh('e', '#d98a35', 0, 0, 0, [[0, 0], [0.17, 0], [0.19, 0.03], [0.185, 0.07], [0, 0.07]], 20); k.zyl('e', '#5a2d18', 0, 0.07, 0, 0.195, 0.195, 0.055, 18); k.box('e', '#ffbf2e', 0, 0.122, 0, 0.34, 0.016, 0.34, 0, 0, 0.6); k.zyl('e', '#d8402f', 0, 0.136, 0, 0.17, 0.17, 0.025, 16); for (var i = 0; i < 12; i++) { var a = i * PI / 6; k.kug('e', i % 2 ? '#64b341' : '#7fcb50', Math.cos(a) * 0.17, 0.168, Math.sin(a) * 0.17, 0.058, 0.018, 0.058, 7); } k.kug('e', '#e09a40', 0, 0.18, 0, 0.2, 0.15, 0.2, 18, PI / 2); for (i = 0; i < 11; i++) { var b = i * 2.4, r = 0.03 + i * 0.011; k.kug('e', '#fff0c8', Math.cos(b) * r, 0.18 + 0.15 * Math.sqrt(1 - r * r / 0.04) + 0.003, Math.sin(b) * r, 0.014, 0.008, 0.009, 6); } };
E.shake = function (k) { k.dreh('e', '#f9b4c6', 0, 0, 0, [[0, 0], [0.1, 0], [0.09, 0.03], [0.075, 0.06], [0.12, 0.3], [0, 0.3]], 18); k.kug('e', '#ffffff', 0, 0.31, 0, 0.125, 0.07, 0.125); k.kug('e', '#ffffff', 0, 0.37, 0, 0.08, 0.05, 0.08); k.kug('e', '#d6203a', 0, 0.43, 0, 0.035); k.stab('e', '#e23b32', [0.04, 0.3, 0], [0.1, 0.52, 0], 0.014); };
E.kaffee = function (k) { becher(k, '#ffffff', 0.27, 0.12); k.zyl('e', '#8a5a34', 0, 0.07, 0, 0.105, 0.116, 0.11, 18); k.zyl('e', '#3b2a22', 0, 0.27, 0, 0.126, 0.115, 0.035, 18); k.zyl('e', '#3b2a22', 0, 0.3, 0, 0.09, 0.085, 0.018, 16); };
E.muffin = function (k) { k.zyl('e', '#b9763f', 0, 0, 0, 0.1, 0.145, 0.13, 16); for (var i = 0; i < 14; i++) { var a = i * PI / 7; k.stab('e', '#a4632f', [Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1], [Math.cos(a) * 0.147, 0.13, Math.sin(a) * 0.147], 0.009, 5); } k.kug('e', '#e3a255', 0, 0.13, 0, 0.18, 0.13, 0.18, 16, PI / 2); for (i = 0; i < 9; i++) { var b = i * 2.4, r = 0.04 + i * 0.012; k.kug('e', '#4a2614', Math.cos(b) * r, 0.13 + 0.13 * Math.sqrt(1 - r * r / 0.0324), Math.sin(b) * r, 0.018, 0.014, 0.018, 6); } };
E.kuchen = function (k) { teller(k, 0.23); var p = [[-0.11, -0.16], [0.11, -0.16], [0, 0.17]]; k.form('e', '#c98a45', p, 0.035, 0, 0.055, 0, PI / 2); k.form('e', '#fff0c2', p, 0.11, 0, 0.175, 0, PI / 2); k.form('e', '#d8304a', p, 0.018, 0, 0.2, 0, PI / 2); k.kug('e', '#e8364f', 0, 0.235, -0.08, 0.045, 0.045, 0.045); };
E.sandwich = function (k) { [0, 1].forEach(function (n) { var x = n ? 0.1 : -0.1, p = [[-0.15, -0.13], [0.15, -0.13], [0, 0.14]]; [['#e9c27c', 0.05], ['#7fcb50', 0.02], ['#e24a38', 0.022], ['#ffd34d', 0.016], ['#f0a8a0', 0.02], ['#e9c27c', 0.05]].reduce(function (y, s) { k.form('e', s[0], p, s[1], x, y + s[1], n ? 0.05 : -0.03, PI / 2, n ? 0.5 : -0.3); return y + s[1] + 0.012; }, 0); }); };
E.nuggets = function (k) { k.box('e', '#e23b32', 0, 0, 0, 0.36, 0.12, 0.26, 0.015); k.box('e', '#ffd34d', 0, 0.03, 0.131, 0.36, 0.035, 0.006); for (var i = 0; i < 9; i++) k.kug('e', i % 2 ? '#d99436' : '#e2a345', -0.12 + (i % 3) * 0.12 + (i % 2) * 0.02, 0.14 + ((i / 5) | 0) * 0.05, -0.07 + ((i / 3) | 0) * 0.07, 0.062, 0.042, 0.05, 8); };
E.pizza = function (k) { k.zyl('e', '#d99a4a', 0, 0, 0, 0.24, 0.24, 0.025, 24); k.ring('e', '#c97f35', 0, 0.032, 0, 0.225, 0.028); k.zyl('e', '#d8412b', 0, 0.022, 0, 0.215, 0.215, 0.012, 24); k.zyl('e', '#ffd057', 0, 0.03, 0, 0.198, 0.198, 0.012, 20); for (var i = 0; i < 7; i++) { var a = i * PI / 3, r = i === 6 ? 0 : 0.125; k.zyl('e', '#b92f23', Math.cos(a) * r, 0.04, Math.sin(a) * r, 0.042, 0.042, 0.012, 12); } for (i = 0; i < 6; i++) k.kug('e', '#3f9a3a', Math.cos(i * 1.05 + 0.5) * 0.075, 0.05, Math.sin(i * 1.05 + 0.5) * 0.075, 0.026, 0.006, 0.014, 6); };
E.donut = function (k) { k.ring('e', '#d99a4a', 0, 0.075, 0, 0.125, 0.075); k.dreh('e', '#f2709c', 0, 0.082, 0, [[0.052, 0.01], [0.075, 0.058], [0.125, 0.078], [0.175, 0.058], [0.2, 0.01]], 24); var c = ['#ffffff', '#ffd34d', '#5cc6d0', '#7fcb50']; for (var i = 0; i < 16; i++) { var a = i * 2.4, r = 0.09 + (i % 4) * 0.024; k.box('e', c[i % 4], Math.cos(a) * r, 0.15 - Math.abs(r - 0.125) * 0.35, Math.sin(a) * r, 0.034, 0.012, 0.012, 0, 0, a * 3); } };
E.croissant = function (k) { for (var i = 0; i < 9; i++) { var a = (i - 4) * 0.36, d = 1 - Math.abs(i - 4) * 0.17; k.kug('e', i % 2 ? '#dc9a45' : '#c98432', Math.sin(a) * 0.19, 0.075 * d + 0.012, -Math.cos(a) * 0.17 + 0.1, 0.048, 0.08 * d + 0.012, 0.085 * d + 0.012, 10); } };
E.hotdog = function (k) { k.box('e', '#e3a04c', 0, 0, 0.05, 0.42, 0.11, 0.1, 0.045); k.box('e', '#e3a04c', 0, 0, -0.05, 0.42, 0.11, 0.1, 0.045); k.zyl('e', '#b5472b', 0, -0.13, 0, 0.05, 0.05, 0.42, 12, 0, PI / 2); k.kug('e', '#b5472b', 0.21, 0.08, 0, 0.05); k.kug('e', '#b5472b', -0.21, 0.08, 0, 0.05); for (var i = 0; i < 12; i++) k.kug('e', '#ffcf2e', -0.18 + i * 0.033, 0.132, (i % 2 - 0.5) * 0.035, 0.022, 0.012, 0.015, 6); };
E.eis = function (k) { k.zyl('e', '#dc9d4e', 0, 0, 0, 0.012, 0.1, 0.24, 14); k.ring('e', '#c98432', 0, 0.235, 0, 0.095, 0.014); k.kug('e', '#fff1c9', -0.055, 0.3, 0, 0.09); k.kug('e', '#f58ca8', 0.06, 0.3, 0.01, 0.088); k.kug('e', '#7a4a2a', 0, 0.4, 0, 0.088); k.box('e', '#e9b45c', 0.1, 0.38, -0.03, 0.03, 0.14, 0.05, 0, 0, 0, -0.5); };
E.saft = function (k) { k.zyl('e', '#ff9a2e', 0, 0, 0, 0.085, 0.105, 0.26, 18); k.zyl('e', '#ffb454', 0, 0.26, 0, 0.1, 0.1, 0.01, 18); k.zyl('e', '#ffc93d', 0.1, 0.22, 0, 0.075, 0.075, 0.02, 16, 0, PI / 2 - 0.3); k.stab('e', '#ffffff', [-0.02, 0.24, 0], [-0.08, 0.44, 0], 0.013); };
E.salat = function (k) { k.dreh('e', '#f4f1e6', 0, 0, 0, [[0, 0], [0.1, 0], [0.2, 0.12], [0.205, 0.13], [0.18, 0.12], [0, 0.03]], 20); for (var i = 0; i < 18; i++) { var a = i * 2.4, r = Math.sqrt(i) * 0.042; k.kug('e', ['#6abf3e', '#8fd35c', '#4e9f31'][i % 3], Math.cos(a) * r, 0.13 + (i % 4) * 0.012, Math.sin(a) * r, 0.055, 0.025, 0.045, 7); } [[0.05, 0.05], [-0.08, 0.02], [0.02, -0.09], [0.12, -0.03]].forEach(function (p) { k.kug('e', '#e23b32', p[0], 0.175, p[1], 0.035); }); };
E.suppe = function (k) { k.dreh('e', '#ffffff', 0, 0, 0, [[0, 0], [0.1, 0], [0.19, 0.1], [0.2, 0.12], [0.18, 0.115], [0, 0.03]], 22); k.zyl('e', '#e0492a', 0, 0.092, 0, 0.17, 0.175, 0.012, 20); k.ring('e', '#fff3dc', 0, 0.106, 0, 0.07, 0.01); for (var i = 0; i < 5; i++) k.kug('e', '#4fa53a', Math.cos(i * 1.3) * 0.06, 0.112, Math.sin(i * 1.3) * 0.06, 0.02, 0.006, 0.012, 6); };
E.nudeln = function (k) { teller(k, 0.24); for (var i = 0; i < 7; i++) k.ring('e', i % 2 ? '#f6d27a' : '#ecc160', (i % 3 - 1) * 0.03, 0.05 + i * 0.013, (i % 2 - 0.5) * 0.04, 0.12 - i * 0.011, 0.017, PI / 2 + (i % 3 - 1) * 0.15); k.kug('e', '#d13a22', 0, 0.145, 0, 0.09, 0.035, 0.09); k.kug('e', '#8c4a28', 0.02, 0.18, 0.01, 0.034); k.kug('e', '#8c4a28', -0.035, 0.178, -0.02, 0.032); k.kug('e', '#4fa53a', 0, 0.2, -0.045, 0.034, 0.008, 0.018, 6); };
E.fisch = function (k) { teller(k, 0.25); k.kug('e', '#d99a4a', -0.02, 0.085, 0, 0.17, 0.05, 0.075, 14); k.form('e', '#c98432', [[0, 0], [0.09, 0.07], [0.07, 0], [0.09, -0.07]], 0.03, 0.12, 0.1, 0, PI / 2); k.kug('e', '#33241a', -0.14, 0.115, 0.035, 0.012); k.zyl('e', '#ffe14d', 0.06, 0.05, 0.13, 0.05, 0.05, 0.02, 14); k.kug('e', '#4fa53a', -0.1, 0.07, -0.12, 0.05, 0.03, 0.04, 7); };
E.schnitzel = function (k) { teller(k, 0.25); k.kug('e', '#d9932f', 0, 0.065, 0, 0.19, 0.03, 0.13, 12); k.kug('e', '#e5a645', -0.05, 0.075, 0.02, 0.11, 0.03, 0.09, 10); k.zyl('e', '#ffe14d', 0.02, 0.095, 0, 0.055, 0.055, 0.018, 14); k.kug('e', '#4fa53a', 0.13, 0.08, -0.09, 0.04, 0.025, 0.035, 7); };
E.braten = function (k) { teller(k, 0.25); k.kug('e', '#a65222', -0.02, 0.15, 0, 0.14, 0.12, 0.12, 14); k.kug('e', '#c06a2c', -0.05, 0.19, 0.02, 0.09, 0.08, 0.09, 12); k.stab('e', '#fff3dc', [0.08, 0.17, 0], [0.22, 0.22, 0], 0.024); k.kug('e', '#fff3dc', 0.23, 0.225, 0.02, 0.03); k.kug('e', '#fff3dc', 0.23, 0.225, -0.02, 0.03); k.kug('e', '#f0dca0', 0.12, 0.09, 0.12, 0.05); k.kug('e', '#f0dca0', -0.02, 0.09, 0.16, 0.05); };
E.steak = function (k) { teller(k, 0.25, '#e8e4dc'); k.kug('e', '#6b3018', 0, 0.075, 0, 0.17, 0.042, 0.12, 14); k.kug('e', '#8c4526', -0.02, 0.085, 0, 0.14, 0.036, 0.095, 12); for (var i = 0; i < 4; i++) k.box('e', '#3d1a0d', -0.09 + i * 0.055, 0.112, 0, 0.014, 0.012, 0.16, 0, 0, 0.5); k.box('e', '#ffe680', 0.01, 0.12, 0, 0.055, 0.022, 0.05, 0.006); k.kug('e', '#4fa53a', 0.14, 0.08, 0.1, 0.045, 0.03, 0.04, 7); };
E.hummer = function (k) { teller(k, 0.26); for (var i = 0; i < 6; i++) k.kug('e', i % 2 ? '#d8331f' : '#e8432c', -0.02 + i * 0.035, 0.085, 0, 0.034, 0.045 - i * 0.003, 0.062 - i * 0.005, 9); k.kug('e', '#e8432c', -0.09, 0.09, 0, 0.075, 0.05, 0.066); [1, -1].forEach(function (s) { k.stab('e', '#d8331f', [-0.1, 0.09, 0.04 * s], [-0.16, 0.1, 0.13 * s], 0.018); k.kug('e', '#e8432c', -0.2, 0.105, 0.145 * s, 0.062, 0.03, 0.04, 9); k.stab('e', '#c42a18', [-0.15, 0.11, 0.02 * s], [-0.25, 0.17, 0.05 * s], 0.006); k.kug('e', '#1d1410', -0.155, 0.125, 0.025 * s, 0.011); }); k.form('e', '#d8331f', [[0, 0], [0.07, 0.07], [0.08, 0], [0.07, -0.07]], 0.02, 0.17, 0.09, 0, PI / 2); };
E.doener = function (k) { k.form('e', '#e6b368', [[-0.18, 0], [0.18, 0], [0.13, 0.12], [0, 0.17], [-0.13, 0.12]], 0.05, 0, 0.02, 0.035); k.form('e', '#d99f50', [[-0.18, 0], [0.18, 0], [0.13, 0.12], [0, 0.17], [-0.13, 0.12]], 0.05, 0, 0.02, -0.085); for (var i = 0; i < 14; i++) { var x = -0.13 + i * 0.02; k.kug('e', ['#8c4a28', '#7fcb50', '#e24a38', '#ffffff', '#9c5a32', '#b05ab0'][i % 6], x, 0.165 + 0.05 * Math.cos(x * 9), (i % 3 - 1) * 0.02, 0.036, 0.03, 0.036, 7); } };
E.brezel = function (k) { var f = '#a85a22'; k.ring('e', f, -0.09, 0.05, -0.03, 0.09, 0.034, PI / 2); k.ring('e', f, 0.09, 0.05, -0.03, 0.09, 0.034, PI / 2); k.ring('e', '#b8662a', 0, 0.05, 0, 0.17, 0.038, PI / 2, PI); for (var i = 0; i < 10; i++) { var a = i * PI / 9; k.box('e', '#fff8ea', Math.cos(a) * 0.17, 0.084, Math.sin(a) * 0.17, 0.016, 0.012, 0.016); } };
E.waffel = function (k) { teller(k, 0.24); k.box('e', '#dc9d4e', 0, 0.045, 0, 0.3, 0.045, 0.3, 0.012); for (var i = 0; i < 4; i++) { k.box('e', '#c17f33', -0.105 + i * 0.07, 0.083, 0, 0.016, 0.012, 0.29); k.box('e', '#c17f33', 0, 0.083, -0.105 + i * 0.07, 0.29, 0.012, 0.016); } k.kug('e', '#ffffff', 0, 0.115, 0, 0.075, 0.045, 0.075); k.kug('e', '#d6203a', 0.01, 0.165, 0, 0.032); };
E.taco = function (k) { k.bei(0, 0, 0); [1, -1].forEach(function (s) { k.form('e', '#f0b83f', [[-0.19, 0], [0.19, 0], [0.17, 0.1], [0.1, 0.17], [0, 0.19], [-0.1, 0.17], [-0.17, 0.1]], 0.015, 0, 0, 0.055 * s, 0.12 * s); }); for (var i = 0; i < 14; i++) k.kug('e', ['#7a3f20', '#7fcb50', '#e24a38', '#ffd34d'][i % 4], -0.14 + i * 0.0215, 0.15 + 0.045 * Math.cos((i - 6.5) * 0.3), (i % 3 - 1) * 0.025, 0.035, 0.03, 0.035, 7); };
E.sushi = function (k) { k.box('e', '#7a4a2a', 0, 0, 0, 0.44, 0.03, 0.26, 0.01); k.box('e', '#5f3820', -0.14, -0.02, 0, 0.03, 0.02, 0.22); [-0.13, 0].forEach(function (x, i) { k.box('e', '#ffffff', x, 0.03, 0, 0.09, 0.06, 0.18, 0.025); k.box('e', i ? '#ff8f5e' : '#f2635a', x, 0.085, 0, 0.1, 0.032, 0.21, 0.014); }); [-0.06, 0.06].forEach(function (z) { k.zyl('e', '#1f3a2c', 0.14, 0.03, z, 0.056, 0.056, 0.075, 14); k.zyl('e', '#ffffff', 0.14, 0.1, z, 0.045, 0.045, 0.008, 14); k.zyl('e', '#ff8f5e', 0.14, 0.106, z, 0.02, 0.02, 0.006, 10); }); };
E.ramen = function (k) { k.dreh('e', '#c62f2a', 0, 0, 0, [[0, 0], [0.09, 0], [0.09, 0.02], [0.2, 0.13], [0.21, 0.15], [0.19, 0.145], [0, 0.05]], 22); k.zyl('e', '#d98f3f', 0, 0.115, 0, 0.17, 0.182, 0.014, 20); for (var i = 0; i < 4; i++) k.ring('e', '#f8dc91', -0.04, 0.132 + i * 0.006, 0.02, 0.09 - i * 0.018, 0.012); k.kug('e', '#ffffff', 0.08, 0.135, 0.05, 0.05, 0.025, 0.04); k.kug('e', '#ffb02e', 0.08, 0.153, 0.05, 0.022, 0.012, 0.022); k.zyl('e', '#c98a6a', 0.05, 0.135, -0.08, 0.055, 0.055, 0.014, 12); k.box('e', '#1f3a2c', -0.12, 0.12, -0.08, 0.09, 0.12, 0.01, 0, -0.3, 0.6); for (i = 0; i < 5; i++) k.kug('e', '#5fb53a', -0.02 + i * 0.02, 0.158, 0.0 - (i % 2) * 0.03, 0.012); };
E.tee = function (k) { k.dreh('e', '#f4f8f4', 0, 0, 0, [[0, 0], [0.07, 0], [0.11, 0.09], [0.115, 0.17], [0.1, 0.17], [0, 0.02]], 18); k.zyl('e', '#8fbf4a', 0, 0.145, 0, 0.1, 0.1, 0.008, 18); k.ring('e', '#f4f8f4', 0.135, 0.095, 0, 0.045, 0.014, 0); k.dreh('e', '#dfe9df', 0, -0.0, 0, [[0, 0.002], [0.15, 0.012], [0.17, 0.025], [0, 0.004]], 20); };
E.fischbrot = function (k) { k.box('e', '#e3a04c', 0, 0, 0, 0.36, 0.075, 0.19, 0.035); k.kug('e', '#7fcb50', 0, 0.09, 0, 0.185, 0.02, 0.115, 9); k.kug('e', '#c9d6de', 0, 0.115, 0.02, 0.2, 0.026, 0.085, 12); for (var i = 0; i < 4; i++) k.ring('e', '#f6e9f4', -0.1 + i * 0.065, 0.14, 0.03, 0.03, 0.008); k.box('e', '#d9923c', 0, 0.14, -0.015, 0.35, 0.09, 0.18, 0.042); };
M.essen = function (id) { var k = new Kasten(); (E[id] || E.pommes)(k); return k.eins(); };

/* ================= Maschinen: ein Meter breit, vorn = +z. Alle Theken sind gleich helles Holz, die Geräte klein und matt in Schwarz, Weiß und Grau ================= */
var Ma = {}, HELL = '#eef0ef', GRAU = '#b9bfc3', DUNKEL = '#363a40', HOLZ = M.HOLZ = '#dcae78', HOLZD = M.HOLZD = '#a87347';
/* Theke: Platte und Unterbau; H = Oberkante */
var TH = M.TH = 0.8;
function theke(k, holz, dunkel) { k.box('matt', dunkel || HOLZD, 0, 0, 0, 1.002, TH - 0.12, 0.9); k.box('matt', holz || HOLZ, 0, TH - 0.12, 0, 1.002, 0.12, 0.98); }
M.theke = theke;
Ma.fritteuse = function (k) { theke(k); k.box('matt', HELL, 0, TH, -0.04, 0.84, 0.2, 0.74); [-0.2, 0.2].forEach(function (x) { k.box('matt', DUNKEL, x, TH + 0.2, -0.04, 0.33, 0.02, 0.52); k.box('matt', '#f0bf4c', x, TH + 0.22, -0.1, 0.24, 0.05, 0.3); k.box('matt', '#7a4634', x, TH + 0.2, 0.36, 0.07, 0.06, 0.28); }); };
Ma.grill = function (k) { theke(k); k.box('matt', GRAU, 0, TH, 0, 0.88, 0.12, 0.8); k.box('matt', DUNKEL, 0, TH + 0.12, 0, 0.78, 0.02, 0.68); [[-0.2, -0.14], [0.2, -0.14], [-0.2, 0.16], [0.2, 0.16]].forEach(function (p, i) { k.zyl('matt', i === 2 ? '#a8552f' : '#7b3f28', p[0], TH + 0.14, p[1], 0.12, 0.12, 0.05, 12); }); };
Ma.zapf = function (k) { theke(k); k.box('matt', HELL, 0, TH, -0.16, 0.8, 0.56, 0.42); k.box('matt', DUNKEL, 0, TH + 0.26, 0.06, 0.7, 0.2, 0.04); [['#d9534a', -0.22], ['#eba43c', 0], ['#5fa863', 0.22]].forEach(function (p) { k.box('matt', p[0], p[1], TH + 0.56, -0.12, 0.16, 0.03, 0.2); }); k.box('matt', GRAU, 0, TH, 0.24, 0.72, 0.04, 0.32); k.zyl('matt', '#ffffff', 0.18, TH + 0.04, 0.22, 0.07, 0.09, 0.17, 10); };
Ma.mixer = function (k) { theke(k); [-0.21, 0.21].forEach(function (x, i) { k.box('matt', i ? HELL : DUNKEL, x, TH, 0, 0.32, 0.18, 0.4); k.zyl('matt', '#d3e4e8', x, TH + 0.18, 0, 0.1, 0.14, 0.2, 10); k.zyl('matt', i ? '#eba43c' : '#e79aac', x, TH + 0.36, 0, 0.14, 0.145, 0.05, 10); k.zyl('matt', i ? DUNKEL : '#7b8086', x, TH + 0.41, 0, 0.15, 0.13, 0.05, 10); }); };
Ma.kaffee = function (k) { theke(k); k.box('matt', DUNKEL, 0, TH, -0.12, 0.76, 0.46, 0.46); k.box('matt', HELL, 0, TH + 0.46, -0.12, 0.8, 0.06, 0.5); k.box('matt', GRAU, 0, TH, 0.22, 0.7, 0.05, 0.3); k.box('matt', '#7b8086', 0, TH + 0.26, 0.16, 0.5, 0.1, 0.1); [-0.16, 0.16].forEach(function (x) { k.zyl('matt', '#ffffff', x, TH + 0.05, 0.23, 0.06, 0.08, 0.11, 10); k.zyl('matt', '#ffffff', x, TH + 0.52, -0.12, 0.07, 0.09, 0.09, 10); }); };
Ma.ofen = function (k) { k.box('matt', '#8d9499', 0, 0, 0, 1.002, 1.02, 0.9); k.box('matt', GRAU, 0, 1.02, 0, 1.002, 0.07, 0.96); k.box('matt', DUNKEL, 0, 0.42, 0.455, 0.74, 0.44, 0.02); k.box('licht', '#e9933f', 0, 0.48, 0.468, 0.6, 0.3, 0.012); k.box('matt', HELL, 0, 0.92, 0.47, 0.6, 0.05, 0.05); k.box('matt', DUNKEL, 0, 1.09, -0.02, 0.76, 0.03, 0.62); [-0.19, 0.19].forEach(function (x) { k.box('matt', '#dba154', x, 1.12, -0.02, 0.26, 0.09, 0.42, 0.04); }); };
Ma.vitrine = function (k) { theke(k); k.box('matt', '#ffffff', 0, TH, 0, 0.84, 0.05, 0.72); [[-0.2, '#f6e3b4', '#cf4a55'], [0.2, '#85513a', '#fff7ea']].forEach(function (p) { k.zyl('matt', p[1], p[0], TH + 0.05, 0, 0.17, 0.17, 0.12, 14); k.zyl('matt', p[2], p[0], TH + 0.17, 0, 0.175, 0.175, 0.03, 14); }); k.box('glas', '#cfe6ee', 0, TH + 0.05, 0, 0.84, 0.32, 0.72); };
Ma.brett = function (k) { theke(k); k.box('matt', '#a8683f', -0.06, TH, 0, 0.6, 0.06, 0.6); k.box('matt', '#dfe4e6', 0.06, TH + 0.06, -0.06, 0.3, 0.02, 0.09, 0, 0, 0.7); k.box('matt', DUNKEL, 0.2, TH + 0.06, -0.19, 0.18, 0.05, 0.07, 0, 0, 0.7); k.kug('matt', '#d9534a', -0.2, TH + 0.14, 0.14, 0.095, 0.085, 0.095, 10); k.box('matt', '#7fb556', 0.02, TH + 0.06, 0.18, 0.2, 0.08, 0.14); k.box('matt', '#efb64a', 0.36, TH, 0.24, 0.17, 0.13, 0.17); };
Ma.pfanne = function (k) { theke(k); k.box('matt', '#5b6066', 0, TH, 0, 0.9, 0.05, 0.8); [[-0.2, -0.12], [0.22, 0.12]].forEach(function (p, i) { k.zyl('matt', DUNKEL, p[0], TH + 0.05, p[1], 0.17, 0.2, 0.07, 14); k.zyl('matt', i ? '#dba154' : '#f0bf4c', p[0], TH + 0.105, p[1], 0.14, 0.14, 0.03, 12); k.box('matt', DUNKEL, p[0], TH + 0.09, p[1] + 0.28, 0.06, 0.04, 0.24); }); };
Ma.topf = function (k) { theke(k); k.box('matt', '#5b6066', 0, TH, 0, 0.9, 0.05, 0.8); k.zyl('matt', GRAU, 0, TH + 0.05, 0, 0.29, 0.31, 0.28, 16); k.zyl('matt', HELL, 0, TH + 0.33, 0, 0.32, 0.32, 0.03, 16); k.zyl('matt', '#d9713a', 0, TH + 0.345, 0, 0.27, 0.27, 0.025, 16); [1, -1].forEach(function (s) { k.box('matt', DUNKEL, 0.35 * s, TH + 0.24, 0, 0.1, 0.05, 0.16); }); };
Ma.eis = function (k) { theke(k); k.box('matt', HELL, 0, TH, 0, 0.88, 0.14, 0.76); [['#f8e7b8', -0.27], ['#ec9aac', 0], ['#8a5a40', 0.27]].forEach(function (p) { k.box('matt', GRAU, p[1], TH + 0.14, 0, 0.24, 0.02, 0.62); k.kug('matt', p[0], p[1], TH + 0.14, 0.1, 0.11, 0.08, 0.16, 10); k.kug('matt', p[0], p[1], TH + 0.16, -0.14, 0.11, 0.1, 0.13, 10); }); };
Ma.spiess = function (k) { theke(k); k.box('matt', '#7b8086', 0, TH, -0.34, 0.8, 0.7, 0.1); k.box('licht', '#e9933f', 0, TH + 0.12, -0.285, 0.56, 0.44, 0.012); k.zyl('matt', GRAU, 0, TH, 0.04, 0.28, 0.28, 0.04, 14); k.zyl('matt', '#96552f', 0, TH + 0.04, 0.04, 0.13, 0.23, 0.5, 12); k.zyl('matt', '#a8653a', 0, TH + 0.54, 0.04, 0.23, 0.15, 0.08, 12); k.zyl('matt', HELL, 0, TH + 0.6, 0.04, 0.02, 0.02, 0.14, 6); };
Ma.waffel = function (k) { theke(k); [-0.22, 0.22].forEach(function (x, i) { k.zyl('matt', DUNKEL, x, TH, 0.04, 0.19, 0.19, 0.1, 14); k.zyl('matt', '#e3ac57', x, TH + 0.1, 0.04, 0.16, 0.16, 0.03, 12); if (i) k.zyl('matt', '#5b6066', x, TH + 0.1, 0.04, 0.19, 0.18, 0.09, 14); else k.box('matt', '#5b6066', x, TH + 0.08, -0.19, 0.3, 0.3, 0.07); k.box('matt', '#7a4634', x, TH + 0.06, 0.3, 0.07, 0.05, 0.2); }); };
M.maschine = function (art) { var k = new Kasten(); (Ma[art] || Ma.grill)(k); return k.fertig(); };
/* Platz der Station: leere Theke, darauf liegt das gezeichnete Gericht */
M.schild = function () { var k = new Kasten(); theke(k); return k.fertig(); };
/* Karton mit einer neuen Maschine */
M.kiste = function () { var k = new Kasten(); k.box('matt', '#cf9f68', 0, 0, 0, 0.8, 0.66, 0.76); k.box('matt', '#ddb27c', 0, 0.66, 0, 0.8, 0.02, 0.76); k.box('matt', '#efe0bd', 0, 0.68, 0, 0.16, 0.01, 0.77); k.box('matt', '#efe0bd', 0, 0.42, 0.381, 0.16, 0.25, 0.01); return k.fertig(); };

/* ================= Die kleinen Flitzer: schlichte Kegel-Figuren, rund 1,2 m hoch, schauen nach +z ================= */
M.FIG = { bauch: 0.86, kopf: 0.8, kopfY: 0.128 };   /* so werden Körper und Kopf (samt Kleidung und Hut) beim Zeichnen verkleinert */
M.flitzer = function () {
  var F = {}, k, i;
  k = new Kasten(); k.dreh('f', '#ffffff', 0, 0, 0, [[0, 0.1], [0.2, 0.1], [0.24, 0.15], [0.243, 0.27], [0.222, 0.42], [0.18, 0.57], [0.135, 0.68], [0.09, 0.73], [0, 0.735]], 16); F.koerper = k.eins();
  k = new Kasten(); k.dreh('f', '#ffffff', 0, 0, 0, [[0.249, 0.16], [0.255, 0.27], [0.234, 0.42], [0.2, 0.54]], 10, -1.0, 2.0); F.schuerze = k.eins();
  k = new Kasten(); k.kug('f', '#ffffff', 0, 0.94, 0, 0.245, 0.262, 0.24, 18); F.kopf = k.eins();
  k = new Kasten(); [1, -1].forEach(function (s) { k.kug('f', '#2a2428', 0.088 * s, 0.95, 0.222, 0.029, 0.047, 0.02, 10); }); F.gesicht = k.eins();
  k = new Kasten(); k.box('f', '#ffffff', 0, 0, 0.025, 0.13, 0.085, 0.21, 0.035); F.fuss = k.eins();
  k = new Kasten(); k.kug('f', '#ffffff', 0, 0, 0, 0.05, 0.05, 0.05, 9); F.hand = k.eins();
  /* Mützen und Haare: kantig wie gefaltet; Farbe je Figur */
  function haar() { var h = new Kasten(); h.kant = true; return h; }
  function kappe(h, u) { h.kug('f', '#ffffff', 0, 0.98, -0.01, 0.266, 0.256, 0.262, 11, u || 1.38); h.eck('f', '#ffffff', 0, 0.97, -0.08, 0.26, 0.23, 0.2, 3); }
  var H = F.haare = {};
  k = haar(); k.zyl('f', '#ffffff', 0, 1.09, -0.01, 0.215, 0.215, 0.12, 12); k.zyl('f', '#ffffff', 0, 1.21, -0.01, 0.215, 0.285, 0.2, 9); k.zyl('f', '#ffffff', 0, 1.41, -0.01, 0.285, 0.17, 0.08, 9); H.koch = k.eins();
  k = new Kasten(); k.kug('f', '#ffffff', 0, 1.0, -0.01, 0.268, 0.24, 0.265, 14, 1.45); k.box('f', '#e4e4e4', 0, 1.03, 0.29, 0.3, 0.025, 0.24, 0.012, 0.12); H.kappe = k.eins();
  k = haar(); kappe(k); k.eck('f', '#ffffff', 0.05, 1.19, 0.1, 0.19, 0.085, 0.14, 5); H.kurz = k.eins();
  k = haar(); kappe(k); k.eck('f', '#ffffff', 0, 0.86, -0.1, 0.285, 0.27, 0.185, 7); H.bob = k.eins();
  k = haar(); kappe(k); k.eck('f', '#ffffff', 0, 1.28, -0.08, 0.13, 0.12, 0.13, 2); H.dutt = k.eins();
  k = haar(); k.eck('f', '#ffffff', 0, 1.1, -0.06, 0.33, 0.235, 0.29, 4); k.eck('f', '#ffffff', 0, 0.96, -0.14, 0.29, 0.22, 0.19, 9); H.locken = k.eins();
  k = haar(); kappe(k); k.eck('f', '#ffffff', 0, 0.94, -0.33, 0.085, 0.2, 0.09, 6); H.zopf = k.eins();
  k = new Kasten(); k.kug('f', '#ffffff', 0, 0.99, -0.01, 0.272, 0.28, 0.268, 14, 1.35); k.zyl('f', '#e2e2e2', 0, 1.0, -0.01, 0.274, 0.27, 0.075, 16); H.strick = k.eins();
  k = haar(); k.zyl('f', '#ffffff', 0, 1.05, -0.01, 0.38, 0.37, 0.03, 14); k.zyl('f', '#ffffff', 0, 1.08, -0.01, 0.25, 0.2, 0.19, 12); k.zyl('f', '#c9c9c9', 0, 1.08, -0.01, 0.255, 0.25, 0.05, 12); H.hut = k.eins();
  k = haar(); k.eck('f', '#ffffff', 0, 0.9, -0.09, 0.266, 0.13, 0.19, 8); H.glatze = k.eins();
  /* Unter den Füßen: Rollschuh-Rollen, Skateboard, Düsenflamme */
  k = new Kasten(); [1, -1].forEach(function (s) { [0.09, -0.03].forEach(function (z) { k.zyl('f', '#ffd34d', 0.035 * s, -0.012, z, 0.032, 0.032, 0.024, 10, 0, PI / 2); }); }); k.box('f', '#30353b', 0, 0.02, 0.03, 0.09, 0.02, 0.2, 0.006); F.rollen = k.eins();
  k = new Kasten(); k.box('f', '#ffffff', 0, 0.065, 0, 0.26, 0.032, 0.62, 0.012); k.box('f', '#ffffff', 0, 0.075, 0.35, 0.24, 0.03, 0.14, 0.01, -0.4); k.box('f', '#ffffff', 0, 0.075, -0.35, 0.24, 0.03, 0.14, 0.01, 0.4); [0.2, -0.2].forEach(function (z) { [1, -1].forEach(function (s) { k.zyl('f', '#30353b', 0.1 * s, 0.0, z, 0.038, 0.038, 0.04, 10, 0, PI / 2); }); }); F.board = k.eins();
  k = new Kasten(); k.zyl('f', '#ff9a2e', 0, -0.13, -0.05, 0.004, 0.055, 0.16, 9, 0.9); k.zyl('f', '#fff3a8', 0, -0.08, -0.03, 0.004, 0.032, 0.1, 8, 0.9); F.flamme = k.eins();
  return F;
};
M.HAUT = ['#f5cfa8', '#edbd92', '#d8a075', '#b97d54', '#8f5f41', '#f8dcc0'];
M.HAARF = ['#4a3428', '#2e2826', '#8a5a34', '#e6b84e', '#b5583a', '#96979c', '#6b4a3a'];
M.HEMD = ['#5b8fd6', '#69a35c', '#e0a13e', '#8c78c0', '#d06a6a', '#4f9c98', '#ececea', '#5c677a', '#dd8450', '#9ab159'];

/* ================= Autos (3,6 m, fahren nach +z), Lack in Extra-Farbe: kantig, glatt, helle Scheiben ================= */
M.auto = function () {
  var l = new Kasten(), r = new Kasten(), G = '#e4edf0', D = '#33373c'; l.kant = r.kant = true;
  l.form('f', '#ffffff', [[-1.78, 0.26], [1.78, 0.26], [1.8, 0.66], [1.62, 0.8], [-1.62, 0.76], [-1.8, 0.6]], 1.5, -0.75, 0, 0, 0, PI / 2); l.form('f', '#ffffff', [[-0.78, 0.76], [1.5, 0.78], [1.22, 1.28], [-0.32, 1.28]], 1.3, -0.65, 0, 0, 0, PI / 2);
  r.form('f', G, [[-0.52, 0.84], [0.3, 0.84], [0.3, 1.2], [-0.22, 1.2]], 1.33, -0.665, 0, 0, 0, PI / 2); r.form('f', G, [[0.42, 0.84], [1.3, 0.84], [1.13, 1.2], [0.42, 1.2]], 1.33, -0.665, 0, 0, 0, PI / 2);
  r.form('f', G, [[-0.76, 0.83], [-0.7, 0.83], [-0.34, 1.23], [-0.4, 1.23]], 1.12, -0.56, 0, 0, 0, PI / 2); r.form('f', G, [[1.42, 0.85], [1.48, 0.85], [1.27, 1.23], [1.21, 1.23]], 1.12, -0.56, 0, 0, 0, PI / 2);
  [1, -1].forEach(function (s) { [1.08, -1.08].forEach(function (z) { r.zyl('f', D, 0.68 * s, 0.0, z, 0.3, 0.3, 0.2, 14, 0, PI / 2); r.zyl('f', '#c3c9cd', 0.74 * s, 0.02, z, 0.15, 0.15, 0.1, 10, 0, PI / 2); }); r.box('f', '#fff3cf', 0.5 * s, 0.5, 1.8, 0.3, 0.14, 0.03); r.box('f', '#c8463c', 0.52 * s, 0.5, -1.8, 0.28, 0.13, 0.03); });
  return { lack: l.eins(), rest: r.eins() };
};

/* ================= Straße: Bäume, Laternen, Bänke, Kübel … alles kantig und glatt ================= */
M.baum = function (k, x, z, s, art, saat) {
  var r = function (n) { var v = Math.sin((saat || 1) * 91.7 + n * 47.3) * 43758.5; return v - Math.floor(v); }, f = art === 'blass' ? ['#e6adbe', '#eebfcc'] : art === 'herbst' ? [['#d9914a', '#e3a660'], ['#c4694a', '#d1805e'], ['#d8b257', '#e2c272']][(saat || 0) % 3] : ['#74ad4e', '#86bb5c'], alt = k.kant; k.kant = true;
  k.bei(x, 0, z, r(1) * 6, s);
  if (art === 'schnee') { k.zyl('matt', '#7d5a48', 0, 0, 0, 0.16, 0.13, 0.5, 6); for (var j = 0; j < 3; j++) { var ra = 1.05 - j * 0.27; k.zyl('matt', j % 2 ? '#5b8f73' : '#548669', 0, 0.42 + j * 0.72, 0, ra, 0.1, 0.95, 8); k.zyl('matt', '#ffffff', 0, 0.42 + j * 0.72 + 0.5, 0, ra * 0.62, 0.08, 0.5, 8); } }
  else { k.zyl('matt', '#8a5b48', 0, 0, 0, 0.21, 0.15, 1.3, 6); k.eck('matt', f[0], 0, 1.95, 0, 1.08, 0.98, 1.05, saat || 1); k.eck('matt', f[1], 0.62 - r(4) * 0.2, 1.55, 0.42, 0.62, 0.55, 0.6, (saat || 1) + 3); }
  k.bei(); k.kant = alt;
};
M.hecke = function (k, x0, z0, x1, z1, f, h) { k.box('matt', f || '#8abf58', (x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, h || 0.62, z1 - z0); };
M.laterne = function (k, x, z) { k.bei(x, 0, z); k.zyl('matt', '#5b6066', 0, 0, 0, 0.12, 0.12, 0.12, 8); k.zyl('matt', '#5b6066', 0, 0.1, 0, 0.045, 0.045, 2.5, 6); k.box('licht', '#fff1c6', 0, 2.6, 0, 0.26, 0.3, 0.26); k.box('matt', '#5b6066', 0, 2.9, 0, 0.34, 0.06, 0.34); k.bei(); };
M.bank = function (k, x, z, d) { k.bei(x, 0, z, d); [0, 1].forEach(function (i) { k.box('matt', '#c08a5a', 0, 0.38, -0.1 + i * 0.22, 1.5, 0.07, 0.19); }); k.box('matt', '#c08a5a', 0, 0.6, -0.28, 1.5, 0.22, 0.07); [-0.6, 0.6].forEach(function (s) { k.box('matt', '#5b6066', s, 0, 0, 0.08, 0.38, 0.4); }); k.bei(); };
M.kuebel = function (k, x, z, s, blume) { var alt = k.kant; k.kant = true; k.bei(x, 0, z, 0.4, s || 1); k.zyl('matt', '#f0ece2', 0, 0, 0, 0.2, 0.26, 0.34, 8); k.zyl('matt', '#8a6a52', 0, 0.32, 0, 0.22, 0.22, 0.03, 8); if (blume) { k.eck('matt', '#7db255', 0, 0.48, 0, 0.27, 0.2, 0.27, 2); [[0.12, 0.1], [-0.13, 0.04], [0.02, -0.12]].forEach(function (p) { k.eck('matt', '#e9c45c', p[0], 0.66, p[1], 0.07, 0.06, 0.07, 1, 0); }); } else for (var i = 0; i < 7; i++) { var a = i * 0.9, w = i % 2 ? 0.34 : 0.24; k.form('matt', i % 2 ? '#5f9a4a' : '#74ad4e', [[-0.05, 0], [0.05, 0], [0.09, 0.32], [0, 0.62], [-0.09, 0.32]], 0.015, 0, 0.3, 0, w, a); } k.bei(); k.kant = alt; };
/* Aufsteller vor dem Laden: das Bild des Tagesgerichts kommt als eigenes Schild davor */
M.tafel = function (k, x, z, d) { k.bei(x, 0, z, d); k.box('matt', '#a8683f', 0, 0.02, 0, 0.8, 1.0, 0.07, 0, -0.2); k.box('matt', '#8a5334', 0, 0.02, -0.3, 0.74, 0.94, 0.06, 0, 0.2); k.box('matt', '#f7f1e3', 0, 0.14, 0.034, 0.64, 0.74, 0.03, 0, -0.2); k.bei(); };
M.muell = function (k, x, z) { k.bei(x, 0, z); k.box('matt', '#a8785a', 0, 0, 0, 0.46, 0.62, 0.46); k.box('matt', '#8a5f45', 0, 0.62, 0, 0.5, 0.06, 0.5); k.box('matt', '#4a3a34', 0, 0.68, 0, 0.26, 0.005, 0.26); k.bei(); };
M.schirm = function (k, x, z, f, s) { k.bei(x, 0, z, 0.2, s || 1); k.zyl('matt', '#d9d6cc', 0, 0, 0, 0.035, 0.035, 1.75, 6); for (var i = 0; i < 12; i++) { var g = new T.ConeGeometry(1.15, 0.42, 1, 1, true, i * PI / 6, PI / 6 + 0.001); g.translate(0, 1.8, 0); g.computeVertexNormals(); k.roh('matt', g, i % 2 ? '#fdf6e0' : f); } k.zyl('matt', '#d9d6cc', 0, 2.0, 0, 0.035, 0.035, 0.1, 6); k.bei(); };
M.tisch = function (k, x, z, holz) { k.bei(x, 0, z); k.zyl('matt', '#7b8086', 0, 0, 0, 0.22, 0.22, 0.04, 12); k.zyl('matt', '#7b8086', 0, 0.03, 0, 0.05, 0.05, 0.6, 8); k.zyl('matt', holz, 0, 0.62, 0, 0.43, 0.43, 0.07, 20); k.bei(); };
/* Haus gegenüber, Vorderseite nach +z: glatte Wand, schlichte Fenster, flaches Dach mit Rand */
M.haus = function (k, x, z, w, h, t, f, saat) {
  k.bei(x, 0, z); k.box('matt', f, 0, 0, 0, w, h, t); k.box('matt', M.misch(f, '#ffffff', 0.45), 0, h, 0, w + 0.12, 0.16, t + 0.12); k.box('matt', '#b9b6b0', 0, h + 0.161, 0, w - 0.3, 0.01, t - 0.3);
  var n = Math.max(2, Math.round(w / 1.9)), e = Math.floor((h - 1.2) / 1.9), i, j; for (j = 0; j <= e; j++) for (i = 0; i < n; i++) { var fx = -w / 2 + (i + 0.5) * w / n, fy = 0.7 + j * 1.9; if (!j && i === (saat | 0) % n) { k.box('matt', '#8a5b48', fx, 0, t / 2 + 0.02, 0.85, 1.6, 0.05); continue; } k.box('matt', (i + j * 3 + (saat | 0)) % 5 ? '#8fb0bb' : '#f1dc9c', fx, fy, t / 2 + 0.02, 0.8, 1.0, 0.05); }
  k.bei();
};
/* Nachbarhaus neben dem Laden: niedriger Block mit flachem Dach */
M.block = function (k, x, z, w, t, h, f, n) {
  var heller = M.misch(f, '#ffffff', 0.5); k.bei(x, 0, z); k.box('matt', f, 0, 0, 0, w, h, t); k.box('matt', heller, 0, h, 0, w + 0.1, 0.18, t + 0.1); k.box('matt', '#bdb9b1', 0, h + 0.181, 0, w - 0.42, 0.01, t - 0.42); k.box('matt', '#dcdad4', w * 0.22, h + 0.19, -t * 0.18, 0.9, 0.42, 0.9); k.box('matt', '#8d9499', w * 0.22, h + 0.612, -t * 0.18, 0.62, 0.01, 0.62); if (n % 2) k.box('matt', '#dcdad4', -w * 0.24, h + 0.19, t * 0.12, 0.6, 0.3, 1.3);
  for (var i = 0; i < 3; i++) { var fx = (i - 1) * w / 3.2; if (i === 1) k.box('matt', '#8a5b48', fx, 0, t / 2 + 0.02, 0.9, 1.55, 0.05); else k.box('matt', '#8fb0bb', fx, 0.65, t / 2 + 0.02, 1.0, 0.95, 0.05); }
  k.bei();
};
M.misch = function (a, b, t) { a = parseInt(a.slice(1), 16); b = parseInt(b.slice(1), 16); function q(s) { var x = a >> s & 255, y = b >> s & 255; return Math.round(x + (y - x) * t); } return '#' + ((1 << 24) + (q(16) << 16) + (q(8) << 8) + q(0)).toString(16).slice(1); };
})();
/* ================= Imbiss-Meile – die Umgebung der Läden =================
   Böden (Gehwegplatten, Pflaster, Wiese, Dielen, Fliesen), Laubbäume aus Blattbüscheln, Hecken, Beete, Nachbarhäuser, kleiner Garten.
   Nur für die normalen Läden; die Events bringen ihre eigene Welt mit. Kronen-Bauart wie im Hexenhaus (meile-event). */
(function () {
'use strict';
var PI = Math.PI, U = window.MeileUmwelt = {}, LAGER = {};
function wuerfel(s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function hex(f) { f = parseInt(f.slice(1), 16); return [f >> 16 & 255, f >> 8 & 255, f & 255]; }
/* v < 1 dunkler (warm), v > 1 heller */
function ton(f, v) { var a = hex(f), z = v < 1 ? [58, 38, 40] : [255, 255, 255], t = v < 1 ? 1 - v : v - 1; return '#' + a.map(function (c, i) { return ('0' + Math.round(c + (z[i] - c) * Math.min(1, t)).toString(16)).slice(-2); }).join(''); }
function misch(a, b, t) { a = hex(a); b = hex(b); return '#' + a.map(function (c, i) { return ('0' + Math.round(c + (b[i] - c) * t).toString(16)).slice(-2); }).join(''); }
function leinen(w, h, px) { var c = document.createElement('canvas'), s = Math.min(px, 2048 / w, 2048 / h); c.width = Math.round(w * s); c.height = Math.round(h * s); var x = c.getContext('2d'); x.scale(c.width / w, c.height / h); return { c: c, x: x }; }
function eckig(x, a, b, w, h, r) { r = Math.min(r, w / 2, h / 2); x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }

/* ---------- Muster (malen in Metern; „rund herum“ = passt an allen Kanten aneinander) ---------- */
function platten(x, R, w, h, reihen, laenge, f) {
  x.fillStyle = ton(f, 0.8); x.fillRect(0, 0, w, h); var rh = h / reihen, r, q, n, a, b, l, i, fu = 0.024;
  for (r = 0; r < reihen; r++) { n = Math.max(2, Math.round(w / laenge)); l = []; for (q = 0, a = 0; q < n; q++) { l.push(0.8 + R() * 0.4); a += l[q]; } b = R() * w; for (q = 0; q < n; q++) { var d = l[q] / a * w, fa = ton(f, 0.955 + R() * 0.075); for (i = 0; i < 2; i++) { var px = b - i * w; if (px > w || px + d < 0) continue; x.fillStyle = fa; eckig(x, px + fu, r * rh + fu, d - 2 * fu, rh - 2 * fu, 0.05); x.fill(); x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(px + 0.07, r * rh + fu, d - 0.14, 0.022); x.fillStyle = 'rgba(70,45,45,.09)'; x.fillRect(px + 0.07, (r + 1) * rh - fu - 0.03, d - 0.14, 0.03); } b = (b + d); if (b >= w) b -= w; } }
}
function klinker(x, R, w, h, bw, bh, fs, fuge) {
  x.fillStyle = fuge; x.fillRect(0, 0, w, h); var n = Math.round(w / bw), m = Math.round(h / bh / 2) * 2, q, r, i, a = w / n, b = h / m;
  for (r = 0; r < m; r++) for (q = 0; q < n; q++) { var fa = ton(fs[(R() * fs.length) | 0], 0.95 + R() * 0.08); for (i = 0; i < 2; i++) { var px = (q + (r % 2) / 2) * a - i * w; if (px + a < 0 || px > w) continue; x.fillStyle = fa; eckig(x, px + 0.014, r * b + 0.014, a - 0.028, b - 0.028, 0.025); x.fill(); x.fillStyle = 'rgba(255,255,255,.13)'; x.fillRect(px + 0.03, r * b + 0.014, a - 0.06, 0.016); } }
}
/* Pflaster aus Vielecken, jeder Stein ist das Feld um seinen Mittelpunkt */
function kopfstein(x, R, w, h, gr, f) {
  x.fillStyle = ton(f, 0.8); x.fillRect(0, 0, w, h); var n = Math.round(w / gr), m = Math.round(h / gr), a = w / n, b = h / m, s = [], q, r, t = [], fuge = 0.045;
  for (r = 0; r < m; r++) for (q = 0; q < n; q++) t.push([(q + 0.5 + (R() - 0.5) * 0.7) * a, (r + 0.5 + (R() - 0.5) * 0.7) * b, ton(f, 0.94 + R() * 0.1)]);
  for (r = -1; r < 2; r++) for (q = -1; q < 2; q++) t.forEach(function (p) { var X = p[0] + q * w, Y = p[1] + r * h; if (X > -2 * a && X < w + 2 * a && Y > -2 * b && Y < h + 2 * b) s.push([X, Y, p[2]]); });
  s.forEach(function (p) { if (p[0] < -a || p[0] > w + a || p[1] < -b || p[1] > h + b) return; var g = gr * 1.7, v = [[p[0] - g, p[1] - g], [p[0] + g, p[1] - g], [p[0] + g, p[1] + g], [p[0] - g, p[1] + g]];
    s.forEach(function (o) { var dx = o[0] - p[0], dy = o[1] - p[1], l = Math.hypot(dx, dy); if (!l || l > gr * 3 || v.length < 3) return; dx /= l; dy /= l; var gz = l / 2 - fuge / 2, nv = []; v.forEach(function (e, i) { var z = v[(i + 1) % v.length], da = (e[0] - p[0]) * dx + (e[1] - p[1]) * dy - gz, db = (z[0] - p[0]) * dx + (z[1] - p[1]) * dy - gz; if (da <= 0) nv.push(e); if (da * db < 0) { var k = da / (da - db); nv.push([e[0] + (z[0] - e[0]) * k, e[1] + (z[1] - e[1]) * k]); } }); v = nv; });
    if (v.length < 3) return; x.fillStyle = x.strokeStyle = p[2]; x.lineJoin = 'round'; x.lineWidth = 0.07; x.beginPath(); v.forEach(function (e, i) { var ex = p[0] + (e[0] - p[0]) * 0.93, ey = p[1] + (e[1] - p[1]) * 0.93; x[i ? 'lineTo' : 'moveTo'](ex, ey); }); x.closePath(); x.fill(); x.stroke(); });
}
function wiese(x, R, g, f, schnee) {
  x.fillStyle = f; x.fillRect(0, 0, g, g); var i, q, r;
  function rundum(px, py, r2, tu) { for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) { var X = px + a * g, Y = py + b * g; if (X > -r2 && X < g + r2 && Y > -r2 && Y < g + r2) tu(X, Y); } }
  for (i = 0; i < 30; i++) { r = 0.8 + R() * 1.7; var fl = ton(f, i % 2 ? 1.07 : 0.93), dr = R() * 3, bz = 0.55 + R() * 0.3; rundum(R() * g, R() * g, r, function (X, Y) { x.save(); x.translate(X, Y); x.rotate(dr); x.scale(1, bz); var v = x.createRadialGradient(0, 0, 0, 0, 0, r); v.addColorStop(0, fl); v.addColorStop(0.55, fl + '99'); v.addColorStop(1, fl + '00'); x.fillStyle = v; x.fillRect(-r, -r, 2 * r, 2 * r); x.restore(); }); }
  for (i = 0; i < 150; i++) { q = ton(f, i % 3 ? 0.8 : 1.16); if (schnee) q = i % 3 ? '#cfdcea' : '#ffffff'; var hh = 0.09 + R() * 0.09; rundum(R() * g, R() * g, 0.4, function (X, Y) { x.fillStyle = q; if (schnee) { x.beginPath(); x.ellipse(X, Y, hh * 1.2, hh * 0.4, 0, 0, 7); x.fill(); return; } for (var k = -1; k < 2; k++) { x.beginPath(); x.moveTo(X + k * 0.045 - 0.02, Y); x.lineTo(X + k * 0.1, Y - hh * (k ? 0.85 : 1.25)); x.lineTo(X + k * 0.045 + 0.025, Y); x.closePath(); x.fill(); } }); }
  if (!schnee) for (i = 0; i < 26; i++) { var bf = ['#ffffff', '#fff3c4', '#f6c9d4'][i % 3]; rundum(R() * g, R() * g, 0.2, function (X, Y) { x.fillStyle = bf; for (var k = 0; k < 5; k++) { x.beginPath(); x.arc(X + Math.cos(k * 1.257) * 0.045, Y + Math.sin(k * 1.257) * 0.045, 0.032, 0, 7); x.fill(); } x.fillStyle = '#e8b13e'; x.beginPath(); x.arc(X, Y, 0.024, 0, 7); x.fill(); }); }
}
function strasse(x, R, w, h, f) { x.fillStyle = f; x.fillRect(0, 0, w, h); var i; for (i = 0; i < 260; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(40,36,50,.08)'; x.beginPath(); x.arc(0.05 + R() * (w - 0.1), 0.05 + R() * (h - 0.1), 0.012 + R() * 0.026, 0, 7); x.fill(); } [[1.3, 0.55], [2.75, 0.55], [4.5, 0.55], [5.95, 0.55]].forEach(function (p) { var v = x.createLinearGradient(0, p[0] - p[1], 0, p[0] + p[1]); v.addColorStop(0, 'rgba(46,42,58,0)'); v.addColorStop(0.5, 'rgba(46,42,58,.075)'); v.addColorStop(1, 'rgba(46,42,58,0)'); x.fillStyle = v; x.fillRect(0, p[0] - p[1], w, p[1] * 2); }); [[1.2, 0.8, 1.9, 1.0], [6.6, 4.4, 1.5, 1.3]].forEach(function (p) { x.fillStyle = 'rgba(46,42,58,.075)'; eckig(x, p[0], p[1], p[2], p[3], 0.08); x.fill(); }); }
function dielen(x, R, x0, z0, x1, z1, f) {
  var b = 0.52, a, z, l, n; for (a = x0; a < x1; a += b) { z = z0 - R() * 2.6; while (z < z1) { l = 1.9 + R() * 1.6; n = ton(f, 0.925 + R() * 0.12); x.fillStyle = n; x.fillRect(a, z, b, l); x.strokeStyle = ton(n, 0.9); x.lineWidth = 0.016; var g = a + b * (0.25 + R() * 0.2), g2 = a + b * (0.6 + R() * 0.2); x.beginPath(); x.moveTo(g, z + 0.15); x.quadraticCurveTo(g + 0.05, z + l / 2, g - 0.02, z + l * 0.8); x.moveTo(g2, z + l * 0.3); x.quadraticCurveTo(g2 - 0.05, z + l * 0.6, g2 + 0.02, z + l - 0.12); x.stroke(); if (R() < 0.22) { x.fillStyle = ton(n, 0.82); x.beginPath(); x.ellipse(a + b * 0.5, z + l * 0.4, 0.045, 0.08, 0, 0, 7); x.fill(); } x.fillStyle = ton(n, 0.72); x.fillRect(a, z + l - 0.024, b, 0.03); [0.1, b - 0.1].forEach(function (q) { x.beginPath(); x.arc(a + q, z + 0.09, 0.018, 0, 7); x.arc(a + q, z + l - 0.1, 0.018, 0, 7); x.fill(); }); z += l; } x.fillStyle = ton(f, 0.74); x.fillRect(a - 0.013, z0, 0.026, z1 - z0); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(a + 0.013, z0, 0.02, z1 - z0); }
}
function parkett(x, R, x0, z0, x1, z1, f) { x.fillStyle = ton(f, 0.76); x.fillRect(x0, z0, x1 - x0, z1 - z0); var b = 0.27, l = b * 4, i, k, n = 34; x.save(); x.translate((x0 + x1) / 2, (z0 + z1) / 2); x.rotate(PI / 4); for (i = -n; i < n; i++) for (k = -n; k < n; k += 1) { var px = i * b + k * l, py = i * b - k * l; if (Math.abs(px) + Math.abs(py) > 34) continue; x.fillStyle = ton(f, 0.92 + R() * 0.12); eckig(x, px + 0.012, py + 0.012, l - 0.024, b - 0.024, 0.02); x.fill(); x.fillStyle = ton(f, 0.9 + R() * 0.12); eckig(x, px + 0.012, py + b + 0.012, b - 0.024, l - 0.024, 0.02); x.fill(); } x.restore(); }
function fliesen(x, R, x0, z0, x1, z1, g, f, f2) { x.fillStyle = ton(f, 0.82); x.fillRect(x0, z0, x1 - x0, z1 - z0); var a, z, i = 0, j; for (a = x0; a < x1 - 0.01; a += g, i++) for (z = z0, j = 0; z < z1 - 0.01; z += g, j++) { x.fillStyle = ton((i + j) % 2 && f2 ? f2 : f, 0.975 + R() * 0.045); eckig(x, a + 0.014, z + 0.014, g - 0.028, g - 0.028, 0.03); x.fill(); x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(a + 0.05, z + 0.014, g - 0.1, 0.018); } }
function terrazzo(x, R, x0, z0, x1, z1, f, akz) { fliesen(x, R, x0, z0, x1, z1, 1, f); for (var i = 0; i < (x1 - x0) * (z1 - z0) * 16; i++) { x.fillStyle = [ton(f, 0.82), ton(f, 1.4), misch(akz, f, 0.45), ton(f, 0.9)][i % 4]; var px = x0 + R() * (x1 - x0), pz = z0 + R() * (z1 - z0), r = 0.022 + R() * 0.035, w = R() * 6; x.beginPath(); for (var q = 0; q < 5; q++) x[q ? 'lineTo' : 'moveTo'](px + Math.cos(w + q * 1.257) * r * (0.7 + R() * 0.6), pz + Math.sin(w + q * 1.257) * r * (0.7 + R() * 0.6)); x.closePath(); x.fill(); } }

/* Fläche mit wiederholtem Muster von x0/z0 bis x1/z1 */
function teppich(o, bild, gw, gh, x0, z0, x1, z1, y) {
  var T = o.T, g = new T.PlaneGeometry(x1 - x0, z1 - z0), uv = g.attributes.uv, i; for (i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) / gw, -(z0 + (1 - uv.getY(i)) * (z1 - z0)) / gh); g.rotateX(-PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  if (!bild.mat) { var t = o.tex(bild.c); t.wrapS = t.wrapT = T.RepeatWrapping; bild.mat = new T.MeshLambertMaterial({ map: t }); o.weg.push(bild.mat); }
  return o.neu(g, bild.mat, false);
}

/* ================= Böden ================= */
U.boden = function (o) {
  var L = o.L, P = o.P, M = o.M, W = o.W, H = o.H, V = L.karte.vor, SP = L.art.spur, O = L.ort.b || {}, R = wuerfel(L.stadt * 911 + L.nr * 53 + 7), kk = new M.Kasten(), a, i, q, z, X0 = -75, X1 = W + 75;
  var re = L.art.plan[L.art.plan.length - 1].lastIndexOf('#'), wg = leinen(14, 14, 73), sw = leinen(8, V + 1.3, 118), st = leinen(10, 6.7, 74), pf = leinen(5, 5, 150);
  wiese(wg.x, R, 14, P.gras, O.schnee); platten(sw.x, R, 8, V + 1.3, Math.max(3, Math.round((V + 1.3) / 1.08)), 1.55, P.weg); strasse(st.x, R, 10, 6.7, P.strasse);
  if (L.stadt === 2) klinker(pf.x, R, 5, 5, 0.5, 0.25, [misch(P.platz, '#b5654c', 0.45), misch(P.platz, '#a85a48', 0.4), misch(P.platz, '#c47a5c', 0.4)], ton(P.platz, 0.86)); else if (L.stadt === 1) klinker(pf.x, R, 5, 5, 0.5, 0.5, [P.platz, ton(P.platz, 0.95), ton(P.platz, 1.08)], ton(P.platz, 0.8)); else if (L.stadt === 4) klinker(pf.x, R, 5, 5, 0.625, 0.625, [misch(P.platz, '#d08a5c', 0.4), misch(P.platz, '#c97f55', 0.35), misch(P.platz, '#dba06c', 0.4)], ton(P.platz, 0.85)); else if (L.stadt === 5) platten(pf.x, R, 5, 5, 5, 1.25, ton(P.platz, 0.92)); else kopfstein(pf.x, R, 5, 5, 0.42, P.platz);
  teppich(o, wg, 14, 14, -150, -150, 150 + W, 150 + H, 0); teppich(o, st, 10, 6.7, X0, -7, X1, -0.3, 0.012); teppich(o, sw, 8, V + 1.3, X0, -0.3, X1, V + 1, 0.02); teppich(o, sw, 8, V + 1.3, X0, -9.8, X1, -7, 0.02);
  teppich(o, pf, 5, 5, 1.3, V, SP ? SP.x : L.nr === 2 ? re + 2.9 : re + 0.7, H + 0.65, 0.028);
  /* Bordsteine, Mittellinie, Zebrastreifen, Kanaldeckel */
  for (a = -20; a < W + 20; a += 1.25) [-0.3, -7].forEach(function (y) { kk.box('matt', ton(P.bord, 0.96 + R() * 0.08), a + 0.61, 0, y, 1.21, 0.07, 0.19); });
  [[X0, -20], [W + 20, X1]].forEach(function (p) { [-0.3, -7].forEach(function (y) { kk.box('matt', P.bord, (p[0] + p[1]) / 2, 0, y, p[1] - p[0], 0.07, 0.19); }); });
  for (a = X0; a < X1; a += 2.6) kk.flach('matt', '#d9dbdb', a, -3.74, a + 1.3, -3.58, 0.02);
  if (!SP) for (i = 0; i < 5; i++) kk.flach('matt', '#e1e3e2', W / 2 + 1.6 + i * 0.86, -6.5, W / 2 + 2.08 + i * 0.86, -0.8, 0.021);
  [[W * 0.24, -2.1], [W + 5, -5.2]].forEach(function (p) { kk.zyl('matt', '#7d8086', p[0], 0.012, p[1], 0.4, 0.4, 0.012, 20); kk.zyl('matt', '#696c73', p[0], 0.014, p[1], 0.31, 0.31, 0.016, 20); for (i = -1; i < 2; i++) kk.flach('matt', '#83868c', p[0] - 0.2, p[1] + i * 0.13 - 0.025, p[0] + 0.2, p[1] + i * 0.13 + 0.025, 0.032); });
  [W * 0.62, -5.4].forEach(function (x) { kk.flach('matt', '#5f6269', x - 0.34, -0.72, x + 0.34, -0.44, 0.022); for (i = 0; i < 5; i++) kk.flach('matt', '#8a8d93', x - 0.27 + i * 0.12, -0.7, x - 0.21 + i * 0.12, -0.46, 0.026); });
  if (SP) { teppich(o, st, 10, 6.7, SP.x - 1.55, -0.6, SP.x + 1.55, H + 40, 0.034); [-1.62, 1.55].forEach(function (d) { for (z = 0.4; z < H + 16; z += 1.1) kk.box('matt', ton(P.bord, 0.96 + R() * 0.08), SP.x + d + 0.03, 0, z + 0.53, 0.14, 0.08, 1.06); }); [3, 8, 19].forEach(function (y) { kk.flach('matt', '#d9dbdb', SP.x - 0.1, y - 1, SP.x + 0.1, y + 0.1, 0.04); kk.form('matt', '#d9dbdb', [[0, -0.75], [0.42, 0], [-0.42, 0]], 0.002, SP.x, 0.03, y, PI / 2); }); }
  /* Laden: Gästeraum und Küche, je Laden ein anderer Boden */
  var ix0 = 1, ix1 = Math.min(W, re + 1), ib = leinen(ix1 - ix0, H - V, 116), x = ib.x, da = false; x.translate(-ix0, -V);
  function zone(art) { x.beginPath(); for (z = V; z < H; z++) for (q = ix0; q < ix1; q++) if (o.innen(q, z) && ('.tuop*'.indexOf(L.karte.bei(q, z)) >= 0 ? 1 : 2) === art) { x.rect(q - 0.01, z - 0.01, 1.02, 1.02); da = true; } }
  var bf = P.boden, holz = misch(bf, '#c99860', 0.42), art = L.nr < 3 ? 0 : (L.nr + L.stadt * 2) % 4;
  x.save(); zone(1); x.clip(); if (art === 0) dielen(x, R, ix0, V, ix1, H, holz); else if (art === 1) parkett(x, R, ix0, V, ix1, H, misch(bf, '#b98350', 0.4)); else if (art === 2) fliesen(x, R, ix0, V, ix1, H, 0.5, ton(bf, 1.12), misch(bf, P.haupt, 0.2)); else terrazzo(x, R, ix0, V, ix1, H, ton(bf, 1.1), P.haupt); x.restore();
  x.save(); zone(2); x.clip(); fliesen(x, R, ix0, V, ix1, H, 0.5, P.kueche, L.nr % 2 ? ton(P.kueche, 0.93) : null); x.restore();
  /* weicher Rand an den Wänden, Läufer in der Tür */
  for (z = V; z < H; z++) for (q = ix0; q < ix1; q++) { if (!o.innen(q, z)) continue; [[-1, 0], [1, 0], [0, -1]].forEach(function (d) { var n = L.karte.bei(q + d[0], z + d[1]); if (n !== '#' && n !== 'w') return; var v = d[0] ? x.createLinearGradient(d[0] < 0 ? q : q + 1, 0, d[0] < 0 ? q + 0.6 : q + 0.4, 0) : x.createLinearGradient(0, z, 0, z + 0.55); v.addColorStop(0, 'rgba(70,40,40,.2)'); v.addColorStop(1, 'rgba(70,40,40,0)'); x.fillStyle = v; x.fillRect(q, z, 1, 1); }); }
  for (z = V; z < H; z++) for (q = 0; q < W; q++) if (L.karte.bei(q, z) === 't' && L.karte.bei(q - 1, z) !== 't') { i = q; while (L.karte.bei(i, z) === 't') i++; var lf = misch(P.haupt, '#5a4046', 0.28), za, u0 = q + 0.14, u1 = i - 0.14, o0 = z + 0.16, u2 = z + 1.5; x.fillStyle = 'rgba(60,35,35,.2)'; eckig(x, u0 + 0.04, o0 + 0.05, u1 - u0, u2 - o0, 0.05); x.fill(); x.fillStyle = lf; eckig(x, u0, o0, u1 - u0, u2 - o0, 0.05); x.fill(); x.strokeStyle = ton(lf, 1.35); x.lineWidth = 0.045; eckig(x, u0 + 0.11, o0 + 0.11, u1 - u0 - 0.22, u2 - o0 - 0.22, 0.03); x.stroke(); x.fillStyle = ton(lf, 1.5); for (za = u0 + 0.06; za < u1 - 0.03; za += 0.11) x.fillRect(za, u2, 0.05, 0.07); }
  if (da) { var ig = new o.T.PlaneGeometry(ix1 - ix0, H - V), im = new o.T.MeshLambertMaterial({ map: o.tex(ib.c), transparent: true, alphaTest: 0.5 }); im.transparent = false; o.weg.push(im); ig.rotateX(-PI / 2); ig.translate((ix0 + ix1) / 2, 0.036, (V + H) / 2); o.neu(ig, im, false); }
  o.neu(o.teile(kk.fertig()).u, o.MU, false).receiveShadow = true;
};

/* ================= Pflanzen ================= */
/* Laubkrone aus einzelnen Blattbüscheln: Spitzen hell, darunter dunkel */
function krone(T, du, he, saat, etagen, kern) {
  var key = du + he + saat + etagen.join(); if (LAGER[key]) return LAGER[key];
  var po = [], no = [], co = [], d = new T.Color(du), h = new T.Color(he), c = new T.Color(), r = wuerfel(saat * 7919 + 13), i, q, j, va = new T.Vector3(), vb = new T.Vector3(), vn = new T.Vector3(), N = etagen.length;
  function ecke(P) { po.push(P[0], P[1], P[2]); vn.set(P[0] + P[4] * 0.5, P[1] * 0.9 + 0.42, P[2] + P[5] * 0.5).normalize(); no.push(vn.x, vn.y, vn.z); var t = Math.min(1, Math.max(0, P[3] - P[0] * 0.13 - P[2] * 0.1)); c.copy(d).lerp(h, t * t * (3 - 2 * t)); co.push(c.r, c.g, c.b); }
  function drei(A, B, C) { va.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]); vb.set(C[0] - A[0], C[1] - A[1], C[2] - A[2]); va.cross(vb); vn.set(A[0], A[1] + 0.8, A[2]); ecke(A); if (va.dot(vn) > 0) { ecke(B); ecke(C); } else { ecke(C); ecke(B); } }
  function pkt(w, l, y, hl, w0) { return [Math.cos(w) * l, y, Math.sin(w) * l, hl, Math.cos(w0), Math.sin(w0)]; }
  var k = new T.IcosahedronGeometry(0.86, kern), kp = k.attributes.position; for (i = 0; i < kp.count; i++) ecke([kp.getX(i), kp.getY(i) * 0.7 - 0.02, kp.getZ(i), 0.02, 0, 0]); k.dispose();
  etagen.forEach(function (n, i) { var u = i / (N - 1), ra = 1.1 * Math.cos(u * 1.28), y = -0.12 + 0.86 * Math.sin(u * 1.42), dr = r() * 6.28, hl = 0.3 + u * 0.44;
    for (q = 0; q < n; q++) { var w0 = dr + (q + (r() - 0.5) * 0.3) / n * 2 * PI, br = 0.7 / n * 2 * PI, l = ra * (0.9 + r() * 0.24), yy = y + (r() - 0.5) * 0.12, h2 = hl + (r() - 0.5) * 0.24, inn = pkt(w0, l * (i === N - 1 ? 0 : 0.42), yy + 0.17, h2 - 0.26, w0), mi = [], au = [];
      for (j = 0; j <= 2; j++) mi.push(pkt(w0 + (j - 1) * br * 0.62, l * (j === 1 ? 0.82 : 0.76), yy + (j === 1 ? 0.13 : 0.06), h2 + (j === 1 ? 0.06 : -0.06), w0)); for (j = 0; j <= 4; j++) au.push(pkt(w0 + (j - 2) / 2 * br * [0.86, 1, 0.9, 1, 0.86][j], l * [0.8, 0.95, 1.03, 0.95, 0.8][j], yy - 0.07 - Math.abs(j - 2) * 0.012, h2 + 0.13 - Math.abs(j - 2) * 0.05, w0));
      drei(inn, mi[0], mi[1]); drei(inn, mi[1], mi[2]); drei(mi[0], au[0], au[1]); drei(mi[0], au[1], mi[1]); drei(mi[1], au[1], au[2]); drei(mi[1], au[2], au[3]); drei(mi[1], au[3], mi[2]); drei(mi[2], au[3], au[4]); } });
  var e = new T.BufferGeometry(); e.setAttribute('position', new T.BufferAttribute(new Float32Array(po), 3)); e.setAttribute('normal', new T.BufferAttribute(new Float32Array(no), 3)); e.setAttribute('color', new T.BufferAttribute(new Float32Array(co), 3)); e.computeBoundingSphere(); return LAGER[key] = e;
}
function netz(k, art, p, f) { var g = new U.T.BufferGeometry(); g.setAttribute('position', new U.T.BufferAttribute(new Float32Array(p), 3)); g.computeVertexNormals(); g.setAttribute('uv', new U.T.BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); return k.roh(art, g, f); }
function tanne(M, nr) {
  var key = 'tanne' + nr; if (LAGER[key]) return LAGER[key]; var q = new M.Kasten(), r = wuerfel(17 + nr * 5), i, j, n = 10; q.zyl('matt', '#6b4a37', 0, -0.1, 0, 0.2, 0.15, 0.7, 7);
  for (i = 0; i < 5; i++) { var ra = 1.16 - i * 0.215, y = 0.42 + i * 0.56, h = 0.98 - i * 0.05, un = [], ob = [], sp = [0, y + h, 0], g = [], d = [], s = [], w0 = r() * 6; for (j = 0; j < n * 2; j++) { var w = w0 + j / (n * 2) * 2 * PI, e = j % 2 ? 0.8 : 1 + r() * 0.1, f = 0.54 + r() * 0.1; un.push([Math.cos(w) * ra * e, y - (j % 2 ? 0 : 0.13), Math.sin(w) * ra * e]); ob.push([Math.cos(w) * ra * f, y + h * 0.42 + (j % 2 ? 0.05 : -0.05), Math.sin(w) * ra * f]); }
    for (j = 0; j < n * 2; j++) { var k = (j + 1) % (n * 2); g.push.apply(g, un[j].concat(ob[j], un[k], un[k], ob[j], ob[k])); s.push.apply(s, ob[j].concat(sp, ob[k])); d.push.apply(d, un[j].concat(un[k], [0, y + 0.1, 0])); } netz(q, 'matt', g, ['#2b6142', '#2f6b48', '#34754f', '#3a7f57', '#41895f'][i]); netz(q, 'matt', d, '#1f4a36'); netz(q, 'matt', s, i % 2 ? '#e6edf7' : '#f3f7fc'); }
  return LAGER[key] = q.eins();
}
/* viele gleiche Pflanzen auf einmal, in drei Streifen (links, Mitte, rechts), damit das Handy nur zeichnet, was zu sehen ist */
function pflanze(o, li, geos, mat) {
  var T = o.T, R = wuerfel(li.length * 31 + 5), t = {}, d = new T.Object3D(), c = new T.Color(), n; if (!mat) { mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide }); o.weg.push(mat); }
  li.forEach(function (p, i) { var s = (p[0] < -2.2 ? 'l' : p[0] > o.W + 2.2 ? 'r' : 'm') + (i % geos.length); (t[s] = t[s] || []).push(p); });
  for (n in t) (function (l, g) { var e = new T.InstancedMesh(g, mat, l.length); l.forEach(function (p, i) { d.position.set(p[0], p[1], p[2]); d.scale.set(p[3], p[3] * (p[4] || 1), p[3]); d.rotation.y = R() * 6.28; d.updateMatrix(); e.setMatrixAt(i, d.matrix); var h = 0.94 + R() * 0.1; e.setColorAt(i, c.setRGB(h, h, h * 0.98)); }); e.computeBoundingSphere(); e.castShadow = e.receiveShadow = true; o.grp.add(e); o.weg.push({ dispose: function () { e.dispose(); } }); })(t[n], geos[+n.slice(1)]);
  return mat;
}

/* ================= Kleine Dinge ================= */
function blumen(kk, R, x0, z0, x1, z1, n, fs) { kk.kant = true; for (var i = 0; i < n; i++) { var x = x0 + (i % 2 ? 0.72 : 0.28) * (x1 - x0) + (R() - 0.5) * 0.16, z = z0 + (i + 0.5) / n * (z1 - z0) + (R() - 0.5) * 0.08, h = 0.24 + R() * 0.1, c = fs[(i + (x0 * 3 | 0) + (z0 * 2 | 0) + 99) % fs.length]; kk.eck('matt', i % 2 ? '#5f9a42' : '#6fa84a', x, h * 0.4, z, 0.19, 0.13, 0.17, i, 0); kk.eck('matt', c, x + 0.02, h + 0.02, z, 0.155, 0.11, 0.15, i + 3, 0); kk.eck('matt', ton(c, 1.4), x + 0.01, h + 0.085, z - 0.015, 0.06, 0.045, 0.06, i, 0); } kk.kant = false; }
function steinrand(kk, R, x0, z0, x1, z1, f) { var a, l; kk.kant = true; [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]].forEach(function (p) { l = Math.hypot(p[2] - p[0], p[3] - p[1]); for (a = 0.1; a < l; a += 0.27) kk.eck('matt', ton(f, 0.92 + R() * 0.16), p[0] + (p[2] - p[0]) * a / l, 0.05, p[1] + (p[3] - p[1]) * a / l, 0.15, 0.09, 0.13, (a * 40) | 0, 0); }); kk.kant = false; }
function dachhaus(kk, R, x, z, w, t, h, f, d, schnee, haupt) {
  var g = 1.15, al = Math.atan2(g, t / 2), sl = (t / 2 + 0.28) / Math.cos(al), v = z + t / 2, i, q, r, n = 6, m = Math.round((w + 0.5) / 0.6), creme = '#f3ead6', dw = ton(d, 0.78);
  kk.box('matt', f, x, 0, z, w, h, t); [-1, 1].forEach(function (s) { kk.form('matt', ton(f, 0.95), [[-t / 2, 0], [t / 2, 0], [0, g]], 0.06, x + s * (w / 2 - 0.03) - 0.03, h, z, 0, PI / 2); });
  for (i = 0; i < w - 0.1; i += r) { r = 0.4 + R() * 0.35; r = Math.min(r, w - i); kk.box('matt', ton('#a59c92', 0.92 + R() * 0.14), x - w / 2 + i + r / 2, 0, v + 0.02, r - 0.03, 0.34, 0.12); }
  [-1, 1].forEach(function (s) { kk.box('matt', dw, x, h + g / 2 - 0.08, z + s * t / 4, w + 0.5, 0.1, sl, 0, s * al); for (r = 0; r < n; r++) for (q = 0; q < m; q++) { var u = (r + 0.5) / n * sl, fa = schnee ? (r > n - 2 ? ton(d, 0.9 + R() * 0.2) : ton('#e9f0f7', 0.96 + R() * 0.06)) : ton(d, 0.9 + R() * 0.2), b = (w + 0.5) / m; kk.box('matt', fa, x - (w + 0.5) / 2 + (q + 0.5 + (r % 2 ? 0.22 : -0.22)) * b, h + g - Math.sin(al) * u + 0.0, z + s * Math.cos(al) * u, b - 0.03, 0.08, sl / n + 0.07, 0, s * (al - 0.1)); } });
  kk.box('matt', schnee ? '#f3f7fb' : ton(d, 0.85), x, h + g - 0.01, z, w + 0.56, 0.13, 0.24);
  kk.box('matt', '#a4675a', x + w * 0.27, h + g * 0.35, z - t * 0.14, 0.5, 1.15, 0.5); kk.box('matt', schnee ? '#f3f7fb' : '#7b6f69', x + w * 0.27, h + g * 0.35 + 1.15, z - t * 0.14, 0.62, 0.1, 0.62);
  for (i = 0; i < 3; i++) { var fx = x + (i - 1) * w / 3.1; if (i === 1) { kk.box('matt', creme, fx, 0, v + 0.03, 1.05, 1.52, 0.07); kk.box('matt', ton(haupt, 0.75), fx, 0, v + 0.06, 0.85, 1.42, 0.07); kk.box('fenster', '#f4cf7e', fx, 0.85, v + 0.085, 0.55, 0.38, 0.06); kk.box('matt', '#b9b2a8', fx, 0, v + 0.32, 1.2, 0.1, 0.5); continue; }
    kk.box('matt', creme, fx, 0.56, v + 0.03, 1.12, 1.02, 0.07); kk.box('matt', '#5f8494', fx, 0.64, v + 0.06, 0.92, 0.84, 0.06); kk.box('matt', '#9cc0ca', fx - 0.2, 1.0, v + 0.075, 0.4, 0.42, 0.05); kk.box('matt', creme, fx, 0.64, v + 0.09, 0.06, 0.84, 0.05); kk.box('matt', creme, fx, 1.03, v + 0.09, 0.92, 0.05, 0.05); [-1, 1].forEach(function (s) { kk.box('matt', ton(haupt, 0.85), fx + s * 0.74, 0.58, v + 0.05, 0.3, 0.98, 0.07); });
    kk.box('matt', '#8a5b48', fx, 0.36, v + 0.2, 1.1, 0.2, 0.26); kk.kant = true; for (q = 0; q < 5; q++) { kk.eck('matt', schnee ? '#f4f8fb' : q % 2 ? '#5f9a42' : '#74ad4e', fx - 0.42 + q * 0.21, 0.6, v + 0.22, 0.13, 0.11, 0.13, q, 0); if (!schnee) kk.eck('matt', ['#d9605c', '#f0c14c', '#f6e6ea'][(q + i) % 3], fx - 0.42 + q * 0.21, 0.7, v + 0.27, 0.075, 0.065, 0.075, q, 0); } kk.kant = false; }
}
/* Hinter dem Laden: Gemüsebeet, Picknick oder Teich */
/* ================= Am Bordstein: jede Stadt hat ihre eigenen Dinge. Gäste laufen erst ab z = 1,2, hier stört nichts ================= */
function rad(k, x, z, d, f) { k.bei(x, 0, z, d, 0.94); [-0.44, 0.44].forEach(function (a) { k.ring('matt', '#3b3e46', a, 0.31, 0, 0.28, 0.034, 0, 6.3, 14); k.zyl('matt', '#aeb4bb', a, 0.26, 0, 0.05, 0.05, 0.1, 6, PI / 2); }); [[-0.44, 0.31, -0.14, 0.66], [-0.14, 0.66, 0.3, 0.68], [0.3, 0.68, 0.44, 0.31], [-0.44, 0.31, 0, 0.29], [0, 0.29, 0.3, 0.68], [0, 0.29, -0.14, 0.66]].forEach(function (p) { k.stab('matt', f, [p[0], p[1], 0], [p[2], p[3], 0], 0.032, 5); }); k.box('matt', '#5a3f38', -0.18, 0.7, 0, 0.26, 0.06, 0.14, 0.02); k.stab('matt', '#8b9198', [0.3, 0.68, 0], [0.27, 0.86, 0], 0.024, 5); k.stab('matt', '#4a4d55', [0.24, 0.87, -0.22], [0.24, 0.87, 0.22], 0.028, 5); k.box('matt', '#b98a58', 0.52, 0.62, 0, 0.26, 0.2, 0.3); k.box('matt', '#8f6440', 0.52, 0.8, 0, 0.2, 0.03, 0.24); k.bei(); }
var RAND = [
  /* Heimatstadt: Blumenstand */
  function (k, x, z, R, fs) { k.bei(x, 0, z); [[0.3, 0.3, 0.42], [-0.02, 0.56, 0.34], [-0.3, 0.8, 0.3]].forEach(function (p, r) { k.box('matt', ton('#b67f50', 0.92 + r * 0.05), 0, 0, p[0], 1.95, p[1], p[2]); k.box('matt', '#d3a071', 0, p[1], p[0], 2.0, 0.045, p[2] + 0.03);
      for (var i = 0; i < 5; i++) { var bx = -0.78 + i * 0.39, c = fs[(i + r * 2) % fs.length]; k.zyl('matt', i % 2 ? '#8fa3ad' : '#b9c4c9', bx, p[1] + 0.04, p[0], 0.085, 0.115, 0.17, 9); k.kant = true; k.eck('matt', '#5f9a42', bx, p[1] + 0.26, p[0], 0.15, 0.1, 0.14, i, 0); [[-0.07, 0.03], [0.07, 0.05], [0.0, -0.06], [0.01, 0.08]].forEach(function (q, n) { k.eck('matt', n === 1 ? ton(c, 1.25) : c, bx + q[0], p[1] + 0.33 + n % 2 * 0.03, p[0] + q[1], 0.072, 0.06, 0.072, i + n, 0); }); k.kant = false; } }); k.bei(); },
  /* Berlin: Litfaßsäule */
  function (k, x, z, R) { k.bei(x, 0, z); k.zyl('matt', '#6f747c', 0, 0, 0, 0.52, 0.5, 0.16, 18); k.zyl('matt', '#e9e2d2', 0, 0.16, 0, 0.44, 0.44, 1.35, 18); var pf = ['#c9524e', '#e0a13e', '#4f7f95', '#6b5a8f', '#5f8f62', '#d98a62'], n = 0; [-1.05, -0.36, 0.34, 1.02].forEach(function (a) { [0.24, 0.86].forEach(function (y) { var f = pf[n++ % 6]; k.box('matt', f, Math.sin(a) * 0.42, y, Math.cos(a) * 0.42, 0.27, 0.54, 0.06, 0, 0, a); k.box('matt', ton(f, 1.5), Math.sin(a) * 0.426, y + 0.32, Math.cos(a) * 0.426, 0.18, 0.1, 0.06, 0, 0, a); k.box('matt', ton(f, 1.4), Math.sin(a) * 0.426, y + 0.1, Math.cos(a) * 0.426, 0.2, 0.04, 0.06, 0, 0, a); }); }); k.zyl('matt', '#4d6b5c', 0, 1.51, 0, 0.56, 0.54, 0.1, 18); k.zyl('matt', '#5b7d6b', 0, 1.61, 0, 0.52, 0.12, 0.2, 18); k.kug('matt', '#d9b45c', 0, 1.86, 0, 0.08); k.bei(); },
  /* Hamburg: Fischkisten und Rettungsring */
  function (k, x, z, R) { k.bei(x, 0, z); [[-0.62, 0, 0.12, 0.05], [0.2, 0, 0.1, -0.06], [-0.22, 0.26, 0.02, 0.1]].forEach(function (p, i) { k.box('matt', ['#5f93a8', '#c98a55', '#5f93a8'][i], p[0], p[1], p[2], 0.76, 0.26, 0.54, 0, 0, p[3]); k.box('matt', '#eef5f8', p[0], p[1] + 0.25, p[2], 0.66, 0.03, 0.44, 0, 0, p[3]); if (i !== 0) [-0.2, 0, 0.2].forEach(function (q, n) { k.kug('matt', ['#8fb0c2', '#e79a84', '#a9c4d1'][n], p[0] + q, p[1] + 0.3, p[2], 0.07, 0.055, 0.17, 8); k.box('matt', ['#7597a9', '#cf8069', '#8dabba'][n], p[0] + q, p[1] + 0.29, p[2] - 0.2, 0.1, 0.03, 0.08); }); });
    k.stab('matt', '#8a5b3d', [1.0, 0, -0.1], [1.0, 1.25, -0.1], 0.06, 7); k.box('matt', '#f3ede0', 1.0, 0.72, -0.05, 0.66, 0.66, 0.05, 0.03); for (var a = 0; a < 8; a++) { var w = a * PI / 4; k.kug('matt', a % 2 ? '#d9534a' : '#fbf6ec', 1.0 + Math.cos(w) * 0.23, 1.05 + Math.sin(w) * 0.23, 0.03, 0.115, 0.115, 0.07, 7); } k.bei(); },
  /* München: Maibaum */
  function (k, x, z, R) { k.bei(x, 0, z); k.zyl('matt', '#a9a6a4', 0, 0, 0, 0.42, 0.34, 0.2, 10); for (var i = 0; i < 11; i++) k.zyl('matt', i % 2 ? '#f6f8fa' : '#4c7fb8', 0, 0.2 + i * 0.24, 0, 0.1 - i * 0.003, 0.1 - i * 0.003, 0.24, 9); [[1.95, 0.4], [2.5, 0.25]].forEach(function (p) { k.kant = true; k.ring('matt', '#3f7a48', 0, p[0], 0, p[1], 0.075, undefined, 6.3, 10); k.kant = false; for (i = 0; i < 6; i++) k.kug('matt', i % 2 ? '#d9534a' : '#f0c14c', Math.cos(i * 1.047) * p[1], p[0] + 0.05, Math.sin(i * 1.047) * p[1], 0.05, 0.05, 0.05, 6); }); [[0.95, 1], [1.4, -1]].forEach(function (p, n) { k.box('matt', '#8a5b3d', p[1] * 0.3, p[0], 0, 0.6, 0.05, 0.05); k.box('matt', ['#f3ede0', '#e9c46a'][n], p[1] * 0.38, p[0] + 0.06, 0.02, 0.32, 0.26, 0.05, 0.02); k.box('matt', ['#c9524e', '#5f7f46'][n], p[1] * 0.38, p[0] + 0.12, 0.05, 0.16, 0.13, 0.03); }); k.kug('matt', '#f0c14c', 0, 2.9, 0, 0.1); k.bei(); },
  /* Neapel: Motorroller */
  function (k, x, z, R) { [[-0.62, '#5fa39a', 0.2], [0.62, '#e0b04a', 0.32]].forEach(function (p) { k.bei(x + p[0], 0, z + 0.05, p[2], 0.95); [-0.42, 0.44].forEach(function (a) { k.zyl('matt', '#3b3e46', a, 0.05, 0, 0.17, 0.17, 0.12, 12, PI / 2); k.zyl('matt', '#d7dade', a, 0.05, 0, 0.08, 0.08, 0.13, 10, PI / 2); }); k.kug('matt', p[1], -0.34, 0.36, 0, 0.34, 0.24, 0.2, 10); k.box('matt', ton(p[1], 0.9), 0.08, 0.17, 0, 0.5, 0.07, 0.3, 0.02); k.box('matt', p[1], 0.36, 0.2, 0, 0.08, 0.6, 0.38, 0.03, 0, 0, 0.2); k.kug('matt', p[1], 0.46, 0.27, 0, 0.18, 0.12, 0.12, 8); k.box('matt', '#6a4436', -0.3, 0.57, 0, 0.5, 0.1, 0.28, 0.04); k.stab('matt', '#8b9198', [0.3, 0.78, 0], [0.26, 0.9, 0], 0.04, 6); k.stab('matt', '#4a4d55', [0.25, 0.92, -0.26], [0.25, 0.92, 0.26], 0.032, 6); k.kug('licht', '#fff0c4', 0.36, 0.86, 0, 0.07, 0.07, 0.07, 8); }); k.bei(); },
  /* Tokio: Getränke-Automaten mit Lampions */
  function (k, x, z, R) { k.bei(x, 0, z); [[-0.46, '#c9484a'], [0.46, '#4f7fae']].forEach(function (p, n) { k.box('matt', p[1], p[0], 0, 0, 0.84, 1.36, 0.6, 0.04); k.box('licht', '#fbeed2', p[0], 0.56, 0.3, 0.68, 0.7, 0.03); for (var r = 0; r < 3; r++) for (var i = 0; i < 4; i++) k.zyl('matt', ['#5f9a62', '#d9803e', '#8a5a9a', '#d9534a', '#4f8fb8'][(i + r * 2 + n) % 5], p[0] - 0.24 + i * 0.16, 0.61 + r * 0.225, 0.34, 0.045, 0.045, 0.15, 7); k.box('matt', '#3a3d46', p[0], 0.2, 0.3, 0.5, 0.16, 0.03); k.box('matt', ton(p[1], 1.3), p[0], 1.36, 0, 0.8, 0.03, 0.56); });
    [-1.35, 1.35].forEach(function (a) { k.stab('matt', '#5a3f38', [a, 0, -0.05], [a, 1.85, -0.05], 0.045, 6); }); for (var i = 0; i < 6; i++) { var a = -1.35 + i * 0.45, b = a + 0.45, h = function (q) { return 1.8 - 0.26 * (1 - q * q / 1.82); }; k.stab('matt', '#4a3a3a', [a, h(a), -0.05], [b, h(b), -0.05], 0.014, 4); if (i) { k.kug('licht', i % 2 ? '#f0846a' : '#f7dfae', a, h(a) - 0.2, -0.05, 0.13, 0.155, 0.13, 9); k.zyl('matt', '#4a3a3a', a, h(a) - 0.07, -0.05, 0.06, 0.06, 0.03, 7); } } k.bei(); }
];
/* Straßenbaum mit Gitter, Parkbank zur Straße, Poller */
function rost(k, x, z) { k.box('matt', '#6d5a52', x, 0.005, z, 0.92, 0.02, 0.92); for (var i = 0; i < 5; i++) k.box('matt', '#8b8e95', x - 0.4 + i * 0.2, 0.02, z, 0.07, 0.02, 0.94); [-0.45, 0.45].forEach(function (a) { k.box('matt', '#7d8087', x + a, 0.02, z, 0.05, 0.03, 0.96); k.box('matt', '#7d8087', x, 0.02, z + a, 0.96, 0.03, 0.05); }); }
function strassenrand(o, kk, R, b, fs, sch) {
  var L = o.L, W = o.W, SP = L.art.spur, n = RAND[L.stadt % 6], z = 0.42, eng = W < 10, xa = eng ? 1.5 : W * 0.5 - 3.3, xb = eng ? W / 2 + 0.1 : W * 0.5 - 0.3, rf = [['#c9524e', '#4f7f95'], ['#5f8f62', '#d9a441'], ['#4f7f95', '#e0a13e'], ['#c9524e', '#e9e2d2'], ['#e0b04a', '#c9524e'], ['#6b5a8f', '#5fa39a']][L.stadt % 6];
  n(kk, xb, z, R, fs); rad(kk, xa - 0.1, z - 0.12, 0.16, rf[0]); rad(kk, xa + 0.35, z + 0.24, 0.1, rf[1]);
  n(kk, -9.6, z, R, fs); if (!SP) { n(kk, W + 9.6, z, R, fs); rad(kk, W + 7, z, 0.12, rf[1]); } rad(kk, -7.6, z, 0.12, rf[0]);
  [[-2.7, 1], [-12.6, 1], [W + 3.1, !SP], [W + 13, !SP]].forEach(function (p) { if (p[1]) { rost(kk, p[0], z); b(p[0], z, 0.78); } });
}
function garten(o, kk, R, x, z, art, schnee) {
  var i, q; if (art === 0) { var hz = '#a8744a'; kk.box('matt', '#6d4a3a', x, 0, z, 3.0, 0.16, 1.7); [[x, z - 0.88, 3.16, 0.1], [x, z + 0.88, 3.16, 0.1], [x - 1.53, z, 0.1, 1.76], [x + 1.53, z, 0.1, 1.76]].forEach(function (p) { kk.box('matt', ton(hz, 0.95 + R() * 0.1), p[0], 0, p[1], p[2], 0.24, p[3]); }); kk.kant = true;
    for (i = 0; i < 3; i++) for (q = 0; q < 6; q++) { var px = x - 1.25 + q * 0.5, pz = z - 0.55 + i * 0.55; if (schnee) { kk.eck('matt', '#f4f8fb', px, 0.2, pz, 0.24, 0.12, 0.22, q); continue; } if (i === 0) { kk.eck('matt', '#7fae55', px, 0.27, pz, 0.21, 0.16, 0.21, q); kk.eck('matt', '#b5d48a', px, 0.35, pz, 0.12, 0.11, 0.12, q + 2, 0); } else if (i === 1) { for (var b = 0; b < 3; b++) kk.zyl('matt', b % 2 ? '#5f9a42' : '#74ad4e', px + (b - 1) * 0.07, 0.16, pz, 0.03, 0.005, 0.3, 4, 0.25, (1 - b) * 0.35); kk.eck('matt', '#e2813a', px, 0.17, pz, 0.075, 0.05, 0.075, q, 0); } else { kk.eck('matt', '#4f8a3c', px, 0.38, pz, 0.17, 0.26, 0.17, q); kk.eck('matt', '#d9493c', px + 0.13, 0.32, pz + 0.1, 0.08, 0.08, 0.08, q, 0); kk.eck('matt', '#e2604a', px - 0.1, 0.46, pz + 0.12, 0.075, 0.075, 0.075, q + 1, 0); } } kk.kant = false;
    kk.zyl('matt', '#5f8fa3', x + 2.0, 0, z + 0.55, 0.2, 0.17, 0.34, 12); kk.stab('matt', '#5f8fa3', [x + 2.15, 0.16, z + 0.55], [x + 2.5, 0.42, z + 0.6], 0.035, 6); kk.ring('matt', '#4b7587', x + 2.0, 0.38, z + 0.55, 0.16, 0.025, 0, PI, 12);
  } else if (art === 1 && schnee) {   /* Feuerschale mit Bänken aus Baumstämmen */
    kk.zyl('matt', '#c9b9a8', x, 0, z, 0.95, 0.9, 0.025, 16); kk.zyl('matt', '#4a4c54', x, 0.02, z, 0.3, 0.52, 0.26, 12); kk.zyl('matt', '#2f3038', x, 0.27, z, 0.46, 0.46, 0.02, 12); kk.kant = true; for (i = 0; i < 4; i++) kk.stab('matt', ['#7a4f35', '#8f6040'][i % 2], [x + Math.cos(i * 1.57) * 0.34, 0.3, z + Math.sin(i * 1.57) * 0.34], [x - Math.cos(i * 1.57) * 0.06, 0.5, z - Math.sin(i * 1.57) * 0.06], 0.06, 6);
    [[0, 0.17, 0.5, '#f0802e'], [0.12, 0.11, 0.36, '#f6a83c'], [-0.11, 0.1, 0.32, '#f6a83c'], [0.02, 0.09, 0.34, '#ffe08a']].forEach(function (p, i) { kk.zyl('licht', p[3], x + p[0], 0.32, z + 0.03 * i, p[1], 0.01, p[2], 6); });
    [[-1.45, 0, 0.12], [1.45, 0, -0.12]].forEach(function (p) { kk.bei(x + p[0], 0, z, p[2]); kk.zyl('matt', '#7d5645', 0, 0.0, 0, 0.23, 0.23, 1.5, 9, PI / 2); kk.zyl('matt', '#d9b184', 0, 0.0, 0.012, 0.19, 0.19, 1.51, 9, PI / 2); kk.box('matt', '#f4f8fb', 0, 0.94, -0.1, 0.26, 0.06, 1.1); kk.bei(); }); kk.kant = false;
  } else if (art === 1) { var f = o.P.haupt; kk.bei(x, 0, z, 0.22); for (i = 0; i < 7; i++) for (q = 0; q < 5; q++) kk.box('matt', (i + q) % 2 ? '#fbf3e4' : ton(f, 0.98), -1.2 + i * 0.4, 0.01, -0.8 + q * 0.4, 0.4, 0.03, 0.4); kk.box('matt', '#c08a55', 0.6, 0.04, -0.35, 0.62, 0.34, 0.42, 0.04); kk.box('matt', '#a8713f', 0.6, 0.36, -0.35, 0.66, 0.05, 0.46); kk.ring('matt', '#a8713f', 0.6, 0.38, -0.35, 0.26, 0.03, 0, PI, 12); [[-0.5, -0.2], [-0.1, 0.35]].forEach(function (p) { kk.zyl('matt', '#ffffff', p[0], 0.04, p[1], 0.18, 0.21, 0.03, 16); kk.eck('matt', '#d9493c', p[0], 0.12, p[1], 0.09, 0.08, 0.09, 1); }); kk.zyl('matt', '#e8a93c', 0.25, 0.04, 0.45, 0.07, 0.07, 0.24, 10); kk.zyl('matt', '#d9605c', -0.85, 0.04, 0.4, 0.07, 0.06, 0.2, 10); kk.bei();
  } else { var p = [], n = 15, w; for (i = 0; i < n; i++) { w = i / n * 2 * PI; p.push([x + Math.cos(w) * (1.65 + R() * 0.18), z + Math.sin(w) * (1.0 + R() * 0.12)]); } [[1.06, schnee ? '#a9c4d8' : '#3f7c8c', 0.03], [0.86, schnee ? '#cfe2ee' : '#4f93a2', 0.036], [0.5, schnee ? '#e2eff7' : '#62a7b3', 0.042]].forEach(function (s) { var g = []; for (i = 0; i < n; i++) { var a = p[i], b = p[(i + 1) % n]; g.push(x, s[2], z, x + (b[0] - x) * s[0], s[2], z + (b[1] - z) * s[0], x + (a[0] - x) * s[0], s[2], z + (a[1] - z) * s[0]); } netz(kk, 'matt', g, s[1]); });
    kk.kant = true; p.forEach(function (e, i) { kk.eck('matt', ton(schnee ? '#dfe8f0' : '#9a9a98', 0.9 + R() * 0.2), x + (e[0] - x) * 1.1, 0.07, z + (e[1] - z) * 1.12, 0.26 + R() * 0.1, 0.15 + R() * 0.07, 0.22 + R() * 0.07, i); }); if (!schnee) { [[-0.7, 0.2], [0.5, -0.35], [0.8, 0.3]].forEach(function (e, i) { kk.zyl('matt', '#5f9a4a', x + e[0], 0.045, z + e[1], 0.24, 0.24, 0.02, 9); if (i < 2) { kk.eck('matt', '#f3b9cb', x + e[0], 0.12, z + e[1], 0.1, 0.07, 0.1, i, 0); kk.eck('matt', '#fbe9b0', x + e[0], 0.17, z + e[1], 0.045, 0.04, 0.045, i, 0); } }); for (i = 0; i < 7; i++) { kk.zyl('matt', '#5b8f45', x + 1.35 + R() * 0.45, 0, z - 0.75 + R() * 0.4, 0.022, 0.012, 0.6 + R() * 0.3, 4, (R() - 0.5) * 0.2, (R() - 0.5) * 0.2); } } kk.kant = false; }
}

/* ================= Alles rund um den Laden (kommt in den gemeinsamen Kasten kk) ================= */
U.um = function (o, kk) {
  U.T = o.T; var L = o.L, P = o.P, M = o.M, T = o.T, W = o.W, H = o.H, V = L.karte.vor, nr = L.nr, SP = L.art.spur, O = L.ort.b || {}, sch = !!O.schnee, meer = L.ort.strasse === 'meer', wasser = meer || L.ort.strasse === 'hafen', R = wuerfel(L.stadt * 577 + nr * 191 + 3), i;
  var re = SP ? SP.x + 1.6 : W, plan = L.art.plan, wr = plan[plan.length - 1].lastIndexOf('#'), hf = o.f.haus.map(function (h) { return misch(M.edler(h, 0.75, 0.96), '#e6dfd2', 0.22); });
  var laub = O.baum === 'blass' ? [['#9a5a78', '#f2c0ce'], ['#a8637f', '#f8d6de'], ['#8f5270', '#eaaec2']] : O.baum === 'herbst' ? [['#8a4522', '#e6a24c'], ['#87382a', '#d97b50'], ['#8f621e', '#e6c767']] : L.stadt === 4 ? [['#4d6a2c', '#a9bb58'], ['#45632e', '#97b052'], ['#566f2e', '#b8c264']] : [['#33693a', '#8abf58'], ['#336641', '#76b25e'], ['#3f7238', '#a2c564']];
  var gruen = sch ? [['#567a68', '#f1f6fa'], ['#4e7262', '#e6eef5']] : O.busch ? O.busch.slice(0, 2).map(function (f) { return [ton(M.edler(f, 0.85, 0.95), 0.55), ton(M.edler(f, 0.85, 0.98), 1.12)]; }) : [['#2f6234', '#86b856'], ['#33663a', '#76ac52']];
  var baum = [], busch = [], tannen = [], fs = L.stadt === 5 ? ['#f0a6bf', '#f7e3ea', '#c98fd0'] : L.stadt === 1 ? ['#e08a3c', '#f0c14c', '#c9524e'] : ['#d9605c', '#f0c14c', '#f6e6ea', '#8f7cc4'];
  function b(x, z, s) { if (meer) { o.palme(kk, x, z, s, (x * 7 + z * 3) % 6); return; } if (sch) { tannen.push([x, 0, z, s * 0.98, 1.05]); return; }
    kk.kant = true; kk.zyl('matt', '#7d5645', x, 0, z, 0.2 * s, 0.13 * s, 1.35 * s, 7); kk.eck('matt', '#6d4a3c', x + 0.08, 0.04, z + 0.12, 0.26 * s, 0.1, 0.22 * s, 3, 0); kk.kant = false; baum.push([x, 1.72 * s, z, 1.02 * s, 1.05], [x + (R() < 0.5 ? 0.62 : -0.6) * s, 1.38 * s, z + 0.4 * s, 0.62 * s, 1]); }
  if (!wasser) { var hx = -21; i = 0; while (hx < W + 21) { var hw = 4.8 + R() * 1.8; dachhaus(kk, R, hx + hw / 2, -12.4, hw - 0.5, 4.2, 2.6 + R() * 0.5, hf[i % 4], [ '#a9564a', '#7d5a56', '#66707c', '#9a6a4c' ][(i + L.stadt) % 4], sch, P.haupt); hx += hw; i++; } }
  [-14, -7.6, W + 6.4, W + 13].forEach(function (x) { b(x + R(), -8.4, 0.95 + R() * 0.2); }); [-6, W + 5].forEach(function (x) { M.laterne(kk, x, 0.25); });
  /* Hecken links und rechts */
  var hz = V + 1.45, hr = SP ? re + 0.5 : nr === 2 ? W + 1.6 : W - 0.1; [[-16, 0.05], [hr, W + 16]].forEach(function (p) { for (var x = p[0]; x < p[1]; x += 0.62) busch.push([x + R() * 0.1, 0.26, hz + (R() - 0.5) * 0.14, 0.5 + R() * 0.09, 0.95]); kk.box('matt', sch ? '#5d7f6e' : ton(gruen[0][0], 1.1), (p[0] + p[1]) / 2, 0, hz, p[1] - p[0], 0.4, 0.42); });
  /* Bäume auf dem Rasen */
  [[nr < 2 ? -0.7 : -1.5, V + 5.6, 1.1], [0.1, H + 3.6, 1.2], [re + (nr < 2 ? 0.6 : 1.8), V + (nr < 2 ? 6.8 : nr === 2 ? 8 : 4.2), 1.1], [re + 0.3, H + 5.2, 1.15], [W * 0.5 - 1, H + 9.6, 1.25], [-7.2, V + 12, 1.2], [re + 7.4, V + 12.4, 1.15], [-14.5, V + 11, 1.3], [re + 14.5, V + 11.5, 1.2], [-13, V + 18, 1.2], [re + 13, V + 18.5, 1.3]].forEach(function (p) { b(p[0] + (R() - 0.5) * 0.4, p[1] + (R() - 0.5) * 0.5, p[2]); });
  [[-3.4, V + 8.2], [-4.6, H + 1.5], [re + 3.6, V + 8.8], [re + 4.8, H + 0.6], [W * 0.5 + 3.4, H + 6.4], [1.8, H + 6.8]].forEach(function (p) { for (i = 0; i < 3; i++) busch.push([p[0] + (R() - 0.5) * 1.3, 0.24, p[1] + (R() - 0.5) * 0.7, 0.42 + R() * 0.26, 0.95]); });
  /* Nachbarhäuser */
  if (!meer) [[-9.4, 0], [-17.9, 1], [re + 9.6, 2], [re + 18.1, 3]].forEach(function (p) { dachhaus(kk, R, p[0], V + 6.2 + p[1] % 2 * 0.8, 6.0, 4.4, 1.9, hf[(p[1] + nr) % 4], ['#a9564a', '#66707c', '#9a6a4c', '#7d5a56'][(p[1] + nr + L.stadt) % 4], sch, P.haupt); });
  /* Beete an den Außenwänden */
  if (nr !== 2) { var oben = V; for (i = V; i < H; i++) if (L.karte.bei(1, i) === '#') { oben = i; break; } [[0.42, 1.24, nr < 2 ? oben + 1.4 : oben + 0.9]].concat(SP ? [] : [[wr + 0.78, wr + 1.58, nr < 2 ? oben + 2.6 : oben + 0.9]]).forEach(function (p) { var z0 = p[2], z1 = H - 1.1; if (z1 - z0 < 1.2) return; kk.box('matt', sch ? '#e6edf4' : '#7a5443', (p[0] + p[1]) / 2, 0, (z0 + z1) / 2, p[1] - p[0], 0.06, z1 - z0); steinrand(kk, R, p[0], z0, p[1], z1, sch ? '#dfe7ee' : '#b3aea6'); for (var z = z0 + 0.35, n = 0; z < z1 - 0.2; z += 0.72, n++) { if (n % 2) { if (sch) busch.push([(p[0] + p[1]) / 2, 0.16, z, 0.34, 0.9]); else blumen(kk, R, p[0] + 0.14, z - 0.28, p[1] - 0.14, z + 0.28, 3, fs); } else busch.push([(p[0] + p[1]) / 2 + (R() - 0.5) * 0.1, 0.2, z, 0.4 + R() * 0.07, 0.95]); } }); }
  /* am Bordstein: Blumenkübel */
  [[-0.15, 0.32], [W + 0.15, 0.32]].forEach(function (p, n) { if (SP && n) return; kk.box('matt', '#a8744a', p[0], 0, p[1], 0.86, 0.34, 0.4); kk.box('matt', '#8a5b3d', p[0], 0.1, p[1] + 0.2, 0.88, 0.05, 0.02); if (sch) kk.box('matt', '#f4f8fb', p[0], 0.34, p[1], 0.8, 0.08, 0.34, 0.03); else { kk.bei(p[0], 0.26, p[1]); for (var bq = 0; bq < 4; bq++) blumen(kk, R, -0.4 + bq * 0.2, -0.06, -0.2 + bq * 0.2, 0.08, 1, [fs[bq % fs.length]]); kk.bei(); } });
  strassenrand(o, kk, R, b, fs, sch);
  /* hinter dem Laden */
  garten(o, kk, R, W * 0.5 + (nr % 2 ? 1.4 : 0.9), H + (nr > 2 ? 3.1 : 2.75), (nr + L.stadt) % 3, sch);
  for (i = 0; i < 3; i++) kk.zyl('matt', ton('#c9c2b6', 0.94 + R() * 0.1), W * 0.5 - 1.9 + (i % 2) * 0.35, 0.0, H + 1.2 + i * 0.75, 0.33, 0.31, 0.05, 9);
  if (baum.length) pflanze(o, baum, laub.map(function (f, n) { return krone(T, f[0], f[1], n + 1, [17, 15, 13, 10, 7, 4], 1); }));
  if (tannen.length) pflanze(o, tannen, [tanne(M, 0), tanne(M, 1)]);
  pflanze(o, busch, gruen.map(function (f, n) { return krone(T, f[0], f[1], n + 11, [9, 7, 4], 0); }));
};

/* Eine Theke aus Brettern (ein Feld): vorn Bretter mit Fugen, oben eine Platte mit hellerer Kante */
U.theke = function (kk, P, q, z, y) {
  var i, r = wuerfel((q * 131 + z * 17 + 7) | 0), h = y - 0.12; r();
  kk.box('matt', ton(P.holzd, 0.82), q + 0.5, 0, z + 0.5, 1.002, h, 0.86); for (i = 0; i < 3; i++) kk.box('matt', ton(P.holzd, 0.95 + r() * 0.12), q + (i + 0.5) / 3, 0.05, z + 0.92, 0.316, h - 0.07, 0.05);
  kk.box('matt', ton(P.holzd, 0.75), q + 0.5, 0, z + 0.93, 1.002, 0.07, 0.06);
  for (i = 0; i < 3; i++) kk.box('matt', ton(P.holz, 0.95 + r() * 0.09), q + 0.5, h, z + 0.01 + (i + 0.5) * 0.327, 1.002, 0.12, 0.315); kk.box('matt', ton(P.holz, 0.8), q + 0.5, h - 0.005, z + 0.5, 1.002, 0.115, 0.985); kk.box('matt', ton(P.holz, 1.18), q + 0.5, y - 0.02, z + 0.985, 1.002, 0.025, 0.025);
};

/* ================= Feinheiten am Haus: Mauerkrone, Ecklaternen, Volants, Schildrahmen ================= */
U.haus = function (o, kk, h) {
  var L = o.L, P = o.P, R = wuerfel(L.stadt * 71 + L.nr * 23 + 9), z, f = misch(h.kante, '#cbb79a', 0.3), T = o.T, i, lampen = [];
  function krone2(x, z0, z1) { for (z = z0; z < z1 - 0.05; z += 0.62) { var l = Math.min(0.62, z1 - z); kk.box('matt', ton(f, 0.95 + R() * 0.07), x, h.hoch + 0.02, z + l / 2, 0.5, 0.075, l - 0.025); } }
  if (!h.truck) { [[h.x0, 0], [h.x1, 1]].forEach(function (p) { if (h.fen && p[1]) { krone2(p[0], h.oben + 0.05, h.fen - 0.62); krone2(p[0], h.fen + 0.62, h.unten + 0.42); } else krone2(p[0], h.oben + 0.05, h.unten + 0.42);
      [h.oben + 0.12, h.unten + 0.3].forEach(function (z2, n) { kk.box('matt', ton(h.wand, 0.93), p[0], 0, z2, 0.54, h.hoch + 0.12, 0.54); kk.box('matt', ton(f, 0.9), p[0], h.hoch + 0.12, z2, 0.62, 0.08, 0.62); if (!n) lampen.push([p[0], h.hoch + 0.2, z2]); }); }); }
  else lampen.push([h.x0, h.hoch + 0.06, h.oben + 0.12]);
  lampen.forEach(function (p) { kk.zyl('matt', '#43464e', p[0], p[1], p[2], 0.13, 0.13, 0.05, 8); kk.box('licht', '#ffe2a0', p[0], p[1] + 0.05, p[2], 0.17, 0.22, 0.17); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (d) { kk.box('matt', '#43464e', p[0] + d[0] * 0.09, p[1] + 0.05, p[2] + d[1] * 0.09, 0.025, 0.22, 0.025); }); kk.zyl('matt', '#43464e', p[0], p[1] + 0.27, p[2], 0.17, 0.03, 0.12, 4); });
  /* Volants am Vordach und Rahmen ums Schild */
  var n = h.n, b = h.b2; for (i = 0; i < n; i++) kk.form('matt', i % 2 ? P.creme : ton(P.haupt, 0.93), [[-b / 2, 0], [b / 2, 0], [b * 0.44, -0.1], [b * 0.25, -0.17], [0, -0.195], [-b * 0.25, -0.17], [-b * 0.44, -0.1]], 0.03, h.mx - (n * b) / 2 + (i + 0.5) * b, 0.125, h.unten + 1.4, -1.15);
  var rf = '#c79a55', sb = h.nb, sh = h.nb / 6; [[0, -sh / 2 - 0.03, sb + 0.16, 0.07], [0, sh / 2 + 0.03, sb + 0.16, 0.07], [-sb / 2 - 0.05, 0, 0.07, sh + 0.12], [sb / 2 + 0.05, 0, 0.07, sh + 0.12]].forEach(function (p) { kk.box('matt', rf, h.mx + p[0], 0.475 - Math.sin(0.42) * p[1], h.unten + 0.92 + Math.cos(0.42) * p[1], p[2], 0.08, p[3], 0, 0.42); });
  /* Lichtschein der Ecklaternen */
  var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.55)'); g.addColorStop(0.65, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  var sm = new T.SpriteMaterial({ map: o.tex(c), color: '#ffc264', transparent: true, opacity: o.abend ? 0.75 : 0.4, depthWrite: false, blending: T.AdditiveBlending }); o.weg.push(sm); lampen.forEach(function (p) { var s = new T.Sprite(sm); s.position.set(p[0], p[1] + 0.16, p[2] + 0.1); s.scale.set(o.abend ? 2.6 : 1.7, o.abend ? 2.6 : 1.7, 1); s.renderOrder = 3; o.grp.add(s); });
};
})();
/* ================= Imbiss-Meile (Neubau 24.12.2026) – das Bild =================
   Baut aus dem Laden-Plan einen 3D-Laden, zeigt die Flitzer, Gäste, Autos und Maschinen und malt darüber Bestell-Blasen, Ringe und Münzen. */
(function () {
'use strict';
var PI = Math.PI, T = null, M = null, S = window.MeileStil, SPAR = 0, SPARFEST = false;   /* SPAR: Sparstufe 0-2, gilt fuer Laden und Events gemeinsam */
/* Was von selbst leuchtet (dritter Wert); alles Undurchsichtige läuft über EIN Material */
var OB = { matt: [0, 0, 0], glut: [0, 0, 0.5], licht: [0, 0, 0.35], fenster: [0, 0, 0.2] };
function leinwand(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function mische(a, b, t) { a = parseInt(a.slice(1), 16); b = parseInt(b.slice(1), 16); function k(s) { var x = a >> s & 255, y = b >> s & 255; return Math.round(x + (y - x) * t); } return '#' + ((1 << 24) + (k(16) << 16) + (k(8) << 8) + k(0)).toString(16).slice(1); }
function wuerfel(s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
var STATIONSFARBE = ['#c8675d', '#d29d3c', '#5b9854', '#4b80b8', '#8d68b2', '#358c87', '#cb7a44', '#879f49', '#bb5b78', '#6177b8'];

/* ---------- Symbole: kleine Bilder der Gerichte und Teile, einmal in 3D gezeichnet ---------- */
var symLager = {}, symR = null, symUhr = 0, sofortBild = {};   /* sofortBild: gemalte Fassung, bis das eigentliche Bild geladen ist (sonst fehlt beim ersten Mal das Symbol in der Blase) */
function symbol(art, id, machen, gr, px) {   /* px = Bildgröße (große Bilder bekommen im Verhältnis feinere Linien) */
  var key = art + ':' + id; if (symLager[key]) return symLager[key];
  T = window.THREE; M = window.MeileModelle; if (!symR) {
    M.start(); var r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.toneMapping = T.NoToneMapping;
    var sz = new T.Scene(), k = new T.PerspectiveCamera(16, 1, 0.1, 60), dick = { value: 0.01 }; sz.add(new T.AmbientLight(0xffffff, 0.68 * PI)); var s = new T.DirectionalLight(0xffffff, 0.42 * PI); s.position.set(-1.6, 4, 2.2); sz.add(s);
    symR = { r: r, sz: sz, k: k, dick: dick, m: new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), l: S.linien(T, dick) };
  }
  px = px || 192; symR.r.setSize(px, px, false);
  var g = machen(), m = new T.Mesh(g, symR.m), li = new T.Mesh(g, symR.l); symR.sz.add(m); symR.sz.add(li); g.computeBoundingBox(); var b = g.boundingBox, c = b.getCenter(new T.Vector3()); g.computeBoundingSphere(); var ra = g.boundingSphere.radius * (gr || 0.96) * 1.06, d = ra / Math.sin(8 * PI / 180); symR.dick.value = ra * 0.022 * 192 / px;
  symR.k.position.set(c.x + d * 0.36, c.y + d * 0.5, c.z + d * 0.79); symR.k.lookAt(c); symR.r.render(symR.sz, symR.k); var so = S.umriss(symR.r.domElement, px, px, 5); symLager[key] = so.toDataURL('image/png'); sofortBild[symLager[key]] = so; symR.sz.remove(m); symR.sz.remove(li); g.dispose();
  clearTimeout(symUhr); symUhr = setTimeout(function () { if (symR) { symR.m.dispose(); symR.l.dispose(); symR.r.dispose(); try { symR.r.forceContextLoss(); } catch (e) { /* egal */ } symR = null; } }, 4000);
  return symLager[key];
}
/* Von Hand gezeichnete Zeichen (meile-zeichen.js): male(x, px) malt in ein Feld px × px */
function gemalt(art, id, male) { var key = art + ':' + id, c; if (symLager[key]) return symLager[key]; c = document.createElement('canvas'); c.width = c.height = 192; male(c.getContext('2d'), 192); symLager[key] = c.toDataURL('image/png'); sofortBild[symLager[key]] = c; return symLager[key]; }
window.MeileSymbol = { mach: symbol, gemalt: gemalt, gericht: function (id) { var z = window.MeileZeichen && window.MeileZeichen.fuer(id); return z ? gemalt('g', id, z) : symbol('g', id, function () { return window.MeileModelle.essen(id); }); } };

/* ================= Die Szene ================= */
window.MeileBild = function (feld, o) {
  T = window.THREE; M = window.MeileModelle; M.start(); var D = window.MeileDaten, K = window.MeileKern, B = this; o = o || {};
  var handy = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || Math.min(screen.width, screen.height) < 600;
  var r = new T.WebGLRenderer({ antialias: true, powerPreference: handy ? 'default' : 'high-performance' });
  /* Handy hat im Hintergrund alle Bilder weggeworfen: Laden frisch aufbauen (Events hängen sich mit B.beiVerlust ein) */
  if (window.SpielBilder) SpielBilder.drei(T, r, function () { if (B.beiVerlust) B.beiVerlust(); else if (L && !L.welt) { gTex = {}; tafelG = ''; B.setze(L); } });
  r.setPixelRatio(Math.min([handy ? 1.7 : 2, 1.35, 1.1][SPAR], window.devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.NoToneMapping;
  r.domElement.className = 'me-3d'; feld.insertBefore(r.domElement, feld.firstChild);
  var ueb = leinwand(2, 2), u = ueb.getContext('2d'); ueb.className = 'me-ueb'; feld.insertBefore(ueb, r.domElement.nextSibling);
  var sz = new T.Scene(), kam = new T.PerspectiveCamera(S.FOV, 1, 12, 1100), NEIG = S.NEIG, BW = 1, BH = 1, dpr = 1;
  this.r = r; this.kam = kam; this.sz = sz;
  var licht = S.licht(T, sz, handy ? 2048 : 4096), uGlut = { value: 1 };
  /* EIN Material für alles: die Farbe steckt in den Ecken */
  var MU = S.stoff(T, uGlut), MG = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false });
  function mitOb(g, art) { var n = g.attributes.position.count, a = new Float32Array(n * 3), w = OB[art] || OB.matt, i; for (i = 0; i < n; i++) { a[i * 3] = w[0]; a[i * 3 + 1] = w[1]; a[i * 3 + 2] = w[2]; } g.setAttribute('ob', new T.BufferAttribute(a, 3)); return g; }
  function verbinde(l) {
    var n = 0, namen = ['position', 'normal', 'color', 'ob'], e = new T.BufferGeometry(); l.forEach(function (g) { n += g.attributes.position.count; });
    namen.forEach(function (k) { var a = new Float32Array(n * 3), z = 0; l.forEach(function (g) { a.set(g.attributes[k].array, z); z += g.attributes[k].array.length; }); e.setAttribute(k, new T.BufferAttribute(a, 3)); }); l.forEach(function (g) { g.dispose(); }); e.computeBoundingSphere(); return e;
  }
  /* {Material: Körper} → { u: undurchsichtig, g: Glas } */
  function teile(t) { var l = [], k, aus = {}; for (k in t) { if (k === 'glas') aus.g = t[k]; else l.push(mitOb(t[k], k)); } if (l.length) aus.u = verbinde(l); return aus; }

  /* ---------- Was bleibt: Figuren, Essen, Autos (Instanzen) ---------- */
  function im(geo, n, schatten, mat) { var m = new T.InstancedMesh(geo, mat || MU, n); m.count = 0; m.frustumCulled = false; m.castShadow = schatten !== false; m.receiveShadow = true; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.setColorAt(0, new T.Color(1, 1, 1)); m.instanceColor.setUsage(T.DynamicDrawUsage); sz.add(m); return m; }
  var F = M.flitzer(), MAX = 90, IM = {}, k;
  ['koerper', 'schuerze', 'kopf', 'gesicht'].forEach(function (n) { IM[n] = im(mitOb(F[n], 'f'), MAX, n !== 'gesicht' && n !== 'schuerze'); }); IM.fuss = im(mitOb(F.fuss, 'f'), MAX * 2); IM.hand = im(mitOb(F.hand, 'f'), MAX * 2);
  for (k in F.haare) IM['h_' + k] = im(mitOb(F.haare[k], 'f'), k === 'koch' || k === 'kappe' ? 44 : 40); IM.rollen = im(mitOb(F.rollen, 'f'), 88, false); IM.board = im(mitOb(F.board, 'f'), 44); IM.flamme = im(mitOb(F.flamme, 'licht'), 88, false);
  (function () { var kk = new M.Kasten(), m = kk; [[0, 0], [0.11, 0.05], [-0.09, 0.08], [0.02, -0.11]].forEach(function (p, i) { m.zyl('metall', i % 2 ? '#ffd451' : '#f7bf2c', p[0], i === 0 ? 0.03 : 0, p[1], 0.085, 0.085, 0.028, 16); }); m.zyl('licht', '#ffe27a', -0.02, 0.058, 0.01, 0.085, 0.085, 0.028, 16); IM.muenzen = im(teile(m.fertig()).u, 60); })();
  var au = M.auto(); IM.lack = im(mitOb(au.lack, 'glanz'), 16); IM.autorest = im(mitOb(au.rest, 'glanz'), 16);
  var ringM = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false }), ichRing = new T.Mesh(new T.RingGeometry(0.3, 0.38, 28), ringM); ichRing.rotation.x = -PI / 2; ichRing.renderOrder = 2; sz.add(ichRing);
  var essen = {};   /* Gericht → Instanzen */
  /* Jedes Gericht gibt es dreimal: normal, perfekt (q = 1, ganz aus Gold) und episch (q = 2, violett). masse = Höhe und Breite, damit zwei Portionen ordentlich liegen */
  var GLANZ = { 1: [[0.3, 0.1, 0.003], [1, 0.47, 0.018], [1, 0.8, 0.24]], 2: [[0.05, 0.006, 0.16], [0.36, 0.045, 0.82], [0.98, 0.62, 1]] }, masse = {}, ESSG = 2.3;
  function veredelt(g, q) {
    var c = g.attributes.color.array, o = g.attributes.ob.array, r = GLANZ[q], i, k, l, a, b, t, lo = 9, hi = 0, w = []; for (i = 0; i < c.length; i += 3) { l = Math.sqrt(c[i] * 0.3 + c[i + 1] * 0.59 + c[i + 2] * 0.11); w.push(l); lo = Math.min(lo, l); hi = Math.max(hi, l); }
    for (i = 0; i < w.length; i++) { t = 0.12 + 0.88 * (w[i] - lo) / Math.max(0.05, hi - lo); t *= 2; a = t < 1 ? 0 : 1; b = t - a; for (k = 0; k < 3; k++) c[i * 3 + k] = r[a][k] + (r[a + 1][k] - r[a][k]) * Math.min(1, b); o[i * 3 + 2] = 0.22; } return g;
  }
  function essenIm(id, q) { var n = q === 1 || q === 2 ? id + ':' + q : id, g; if (essen[n]) return essen[n]; g = mitOb(M.essen(id), 'e'); if (n !== id) veredelt(g, q); if (!masse[id]) { g.computeBoundingBox(); var m = g.boundingBox; masse[id] = { h: m.max.y - Math.min(0, m.min.y), b: m.max.x - m.min.x }; } return essen[n] = im(g, 60); }
  /* Eine oder zwei Portionen: Schmales (Becher, Eis) steht nebeneinander, der Rest liegt aufeinander. tu(Körper, x, y, z, Drehung, Größe) */
  function portionen(id, q, n, x, y, z, ry, s, tu) {
    var m = essenIm(id, q), e = masse[id]; if (!(n > 1)) return tu(m, x, y, z, ry, s);
    if (e.b < 0.34) { var d = e.b * s * 0.54; tu(m, x - d, y, z, ry, s); tu(m, x + d, y, z, ry, s); } else { tu(m, x, y, z, ry, s); tu(m, x + 0.03, y + e.h * s * 0.72, z, ry + 0.45, s * 0.94); }
  }
  function essenLok(m, x, y, z, ry, s) { lok(m, null, x, y, z, 0, ry, 0, s); }
  function essenWelt(m, x, y, z, ry, s) { mat(x, y, z, 0, ry, 0, s); setz(m, m2); }

  /* ================= Laden aufbauen ================= */
  var L = null, grp = null, wegwerf = [], stat = [], kisten = [], pads = null, W = 9, H = 12, boxM = {}, spez = null, artIm = {};
  function neu(g, mat, schatten) { var m = new T.Mesh(g, mat); m.castShadow = schatten !== false; m.receiveShadow = true; grp.add(m); wegwerf.push(g); return m; }
  function tex(c) { var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; wegwerf.push(t); return t; }
  function matTex(c, extra) { var m = new T.MeshStandardMaterial(Object.assign({ map: tex(c), roughness: 0.82 }, extra || {})); wegwerf.push(m); return m; }

  this.setze = function (laden) {
    if (grp) { sz.remove(grp); wegwerf.forEach(function (x) { x.dispose(); }); wegwerf = []; }
    for (var e in essen) { sz.remove(essen[e]); essen[e].geometry.dispose(); essen[e].dispose(); } essen = {}; for (e in artIm) { sz.remove(artIm[e]); artIm[e].geometry.dispose(); artIm[e].dispose(); } artIm = {};
    L = laden; grp = new T.Group(); sz.add(grp); W = L.karte.W; H = L.karte.H; stat = []; kisten = []; fz = []; rauch = []; akt = {}; autos = []; leuteStr = []; zuf = wuerfel(L.stadt * 97 + L.nr * 13 + 5); L.gerichte.forEach(function (id) { essenIm(id); });
    var f = L.ort.f, abend = L.ort.n === 'Tokio' ? 1 : 0; uGlut.value = abend ? 2.4 : 1; licht.ton(abend, (L.ort.b || {}).sonne ? mische('#ffffff', L.ort.b.sonne, 0.5) : null); palette(f); sz.background = new T.Color(P.gras);
    UW = L.welt || !window.MeileUmwelt ? null : { T: T, M: M, L: L, P: P, W: W, H: H, f: f, grp: grp, neu: neu, tex: tex, weg: wegwerf, MU: MU, teile: teile, innen: innen, palme: palme, abend: abend };   /* Events bringen ihre eigene Umgebung mit */
    if (UW) window.MeileUmwelt.boden(UW); else boden(f); gebaeude(f); umgebung(f); stationen(f);
    licht.richte(W / 2, H / 2 - 2, Math.max(W, H) * 0.5 + 7); GR = L.nr < 4 ? 1.3 : 1.42;
    Z.z = 1; Z.x = Z.y = 0; Z.zz = 1; Z.zx = Z.zy = 0; einpassen(); kamera(0, true);
  };
  function innen(c, z) { var p = L.art.plan[z - L.karte.vor]; if (!p) return false; var a = p.indexOf('#'), b = p.lastIndexOf('#'); return a >= 0 && c > a && c < b; }

  /* ---------- Farben dieses Ladens: ruhig, eine Hauptfarbe, helles Holz ---------- */
  function palette(f) {
    var O = L.ort.b || {}, nr = L.nr, h = M.edler(f.haupt, 0.72, 0.96);
    P = { haupt: h, creme: '#fbf3dd', holz: mische(M.HOLZ, f.theke, 0.08), holzd: mische(M.HOLZD, f.theke, 0.25), wand: nr < 2 ? '#f6ecd4' : mische(f.haus[nr % 4], '#fff7e6', 0.55),
      gras: mische(M.edler(O.gras || '#7cb465', 0.85, 0.95), '#9ab08e', O.schnee ? 0 : 0.12), weg: mische(O.weg || '#d3d2cd', '#d4d4d2', 0.45), platz: mische(O.pfad || '#c3c3c4', '#c6c5c4', 0.5), strasse: '#909397', bord: '#b9bbbb',
      boden: mische(f.boden, '#f3e2c0', 0.5), kueche: mische(f.kueche, '#dcdcd8', 0.5), hecke: O.schnee ? '#eef3f7' : O.busch ? mische(O.busch[0], '#a5b07a', 0.2) : '#8abf58' };
  }
  var P = {}, UW = null;

  /* ---------- Böden: glatte Flächen ohne Muster ---------- */
  function boden(f) {
    var kk = new M.Kasten(), V = L.karte.vor, SP = L.art.spur, a, b, q, z, i, X0 = -75, X1 = W + 75;
    var g = neu(mitOb(new M.Kasten().flach('matt', P.gras, -150, -150, 150 + W, 150 + H, 0).eins()), MU, false); g.receiveShadow = true;
    kk.flach('matt', P.strasse, X0, -7, X1, -0.3, 0.012); kk.flach('matt', P.weg, X0, -0.3, X1, V + 1, 0.02); kk.flach('matt', P.weg, X0, -9.8, X1, -7, 0.02);
    kk.box('matt', P.bord, (X0 + X1) / 2, 0, -0.3, X1 - X0, 0.06, 0.16); kk.box('matt', P.bord, (X0 + X1) / 2, 0, -7, X1 - X0, 0.06, 0.16);
    for (a = X0; a < X1; a += 2.6) kk.flach('matt', '#d9dbdb', a, -3.74, a + 1.3, -3.58, 0.02);
    if (!SP) for (i = 0; i < 5; i++) kk.flach('matt', '#d9dbdb', W / 2 + 1.6 + i * 0.86, -6.5, W / 2 + 2.08 + i * 0.86, -0.8, 0.021);
    var re = L.art.plan[L.art.plan.length - 1].lastIndexOf('#'); kk.flach('matt', P.platz, 1.3, V, SP ? SP.x : L.nr === 2 ? re + 2.9 : re + 0.7, H + 0.65, 0.028);
    if (SP) { kk.flach('matt', P.strasse, SP.x - 1.55, -0.6, SP.x + 1.55, H + 40, 0.034); [-1.5, 1.42].forEach(function (d) { kk.flach('matt', '#d9dbdb', SP.x + d, 0.6, SP.x + d + 0.08, H + 40, 0.04); }); [3, 8, 19].forEach(function (z) { kk.flach('matt', '#d9dbdb', SP.x - 0.1, z - 1, SP.x + 0.1, z + 0.1, 0.04); kk.form('matt', '#d9dbdb', [[0, -0.75], [0.42, 0], [-0.42, 0]], 0.002, SP.x, 0.03, z, PI / 2); }); }
    /* Laden: Gästeraum und Küche je eine Farbe, Läufer in der Tür */
    for (z = V; z < H; z++) { a = -1; var art = 0; for (q = 0; q <= W; q++) { var n = q < W && innen(q, z) ? ('.tuop*'.indexOf(L.karte.bei(q, z)) >= 0 ? 1 : 2) : 0; if (n !== art) { if (art) kk.flach('matt', art === 1 ? P.boden : P.kueche, a, z, q, z + 1, 0.034); a = q; art = n; } } for (q = 0; q < W; q++) if (L.karte.bei(q, z) === 't') kk.flach('matt', mische(P.haupt, '#6b5a50', 0.25), q + (L.karte.bei(q - 1, z) === 't' ? 0 : 0.12), z + 0.14, q + (L.karte.bei(q + 1, z) === 't' ? 1 : 0.88), z + 0.98, 0.04); }
    var t = teile(kk.fertig()); neu(t.u, MU, false);
  }

  /* ---------- Wände, Theken, Tische ---------- */
  function gebaeude(f) {
    var kk = new M.Kasten(), V = L.karte.vor, q, z, s, nr = L.nr, rnd = wuerfel(L.stadt * 31 + nr * 7 + 3), unten = H - 1, li = 1, re = L.art.plan[L.art.plan.length - 1].lastIndexOf('#'), truck = nr === 2, oben = 0, wand = truck ? '#f1ede2' : P.wand, kante = mische(wand, '#ffffff', 0.6), hoch = nr < 2 ? 0.8 : 0.92;
    for (z = V; z < H; z++) if (L.karte.bei(li, z) === '#') { oben = z; break; }
    var x0 = li + 0.78, x1 = re + 0.22, mx = (x0 + x1) / 2, br = x1 - x0;
    [[x0, 1], [x1, -1]].forEach(function (p) {
      var fen = L.fenster && p[1] < 0 ? L.fenster.z : 0; (fen ? [[oben, fen - 0.6], [fen + 0.6, unten + 0.4]] : [[oben, unten + 0.4]]).forEach(function (a) { var l = a[1] - a[0], m = (a[0] + a[1]) / 2; kk.box('matt', wand, p[0], 0, m, 0.36, hoch, l); kk.box('matt', kante, p[0], hoch, m, 0.42, 0.06, l + 0.04); });
      if (fen) { kk.box('matt', wand, p[0], 0, fen, 0.36, 0.66, 1.2); kk.box('matt', P.holz, p[0] + 0.1, 0.66, fen, 0.8, 0.08, 1.24); }
    });
    kk.box('matt', wand, mx, 0, unten + 0.24, br + 0.36, 0.44, 0.34); kk.box('matt', kante, mx, 0.44, unten + 0.24, br + 0.42, 0.06, 0.4);
    /* Vordach mit dem Namen darüber */
    var n = Math.max(5, Math.round((br + 0.5) / 0.9) | 1), i, b2 = (br + 0.5) / n; for (i = 0; i < n; i++) kk.box('matt', i % 2 ? P.creme : P.haupt, mx - (br + 0.5) / 2 + (i + 0.5) * b2, 0.3, unten + 0.92, b2 + 0.002, 0.06, 1.08, 0, 0.42);
    var nb = Math.min(br * 0.74, 5.2), c = leinwand(768, 128), x = c.getContext('2d'); x.fillStyle = mische(P.haupt, '#262a33', 0.62); x.fillRect(0, 0, 768, 128); x.fillStyle = '#fffaf0'; x.textAlign = 'center'; x.textBaseline = 'middle'; var gr = 84; do { x.font = '400 ' + gr + 'px "SpielSchrift","Segoe UI",sans-serif'; gr -= 3; } while (x.measureText(L.name).width > 690 && gr > 30); x.fillText(L.name, 384, 70);
    kk.box('matt', mische(P.haupt, '#262a33', 0.62), mx, 0.42, unten + 0.9, nb + 0.04, 0.08, nb / 6 + 0.04, 0, 0.42); var sm = new T.MeshBasicMaterial({ map: tex(c), toneMapped: false }); wegwerf.push(sm); var sch = neu(new T.PlaneGeometry(nb, nb / 6), sm, false); sch.rotation.x = -PI / 2 + 0.42; sch.position.set(mx, 0.515, unten + 0.92); sch.receiveShadow = false;
    if (UW) window.MeileUmwelt.haus(UW, kk, { x0: x0, x1: x1, mx: mx, oben: oben, unten: unten, hoch: hoch, wand: wand, kante: kante, truck: truck, fen: L.fenster ? L.fenster.z : 0, n: n, b2: b2, nb: nb });
    /* Foodtruck: Streifen, Fahrerhaus, Räder */
    if (truck) {
      var zm = (oben + unten) / 2 + 0.2, zl = unten - oben; kk.box('matt', P.haupt, x1 + 0.2, 0.2, zm, 0.06, 0.24, zl + 0.3); kk.box('matt', P.haupt, re + 1.55, 0.18, zm, 1.8, 0.62, zl + 0.3); kk.box('matt', P.haupt, re + 1.22, 0.8, zm, 1.1, 0.42, zl); kk.box('matt', wand, re + 1.22, 1.22, zm, 1.16, 0.08, zl + 0.06); kk.box('matt', '#a5c9d4', re + 1.22, 0.86, zm, 0.8, 0.3, zl + 0.03); kk.box('matt', '#a5c9d4', re + 1.82, 0.8, zm, 0.12, 0.44, zl - 0.4, 0, 0, 0, 0.35); kk.box('matt', '#c3c9cd', re + 2.5, 0.12, zm, 0.14, 0.2, zl + 0.36);
      [0.5, -0.5].forEach(function (s) { kk.box('matt', '#fff3cf', re + 2.46, 0.5, zm + s * (zl - 0.5), 0.05, 0.18, 0.36); }); [li + 1.5, li + 2.5, re + 1.5].forEach(function (wx) { kk.zyl('matt', '#33373c', wx, -0.02, unten + 0.42, 0.42, 0.42, 0.26, 16, PI / 2); kk.zyl('matt', '#c3c9cd', wx, 0.0, unten + 0.46, 0.2, 0.2, 0.24, 12, PI / 2); });
    }
    for (z = V; z < H; z++) for (q = 0; q < W; q++) {
      s = L.karte.bei(q, z);
      if (s === '=') { if (UW) window.MeileUmwelt.theke(kk, P, q, z, M.TH); else { M.theke(kk.bei(q + 0.5, 0, z + 0.5), P.holz, P.holzd); kk.bei(); } zierTheke(kk, q, z, rnd); }
      else if (s === '-') { M.theke(kk.bei(q + 0.5, 0, z + 0.5), '#eceeed', '#b5bbbf'); kk.bei(); }
      else if (s === 'w') { kk.box('matt', wand, q + 0.5, 0, z + 0.74, 1.002, 0.5, 0.34); kk.box('matt', kante, q + 0.5, 0.5, z + 0.74, 1.002, 0.05, 0.4); kk.box('glas', '#9fd0dc', q + 0.5, 0.55, z + 0.74, 1.002, 0.55, 0.05); if (L.karte.bei(q - 1, z) !== 'w' || q % 2) kk.box('matt', kante, q + 0.01, 0.5, z + 0.74, 0.09, 0.62, 0.12); kk.box('matt', kante, q + 0.5, 1.08, z + 0.74, 1.002, 0.08, 0.16); }
      else if (s === '#' && z === oben && nr > 2 && q > li && q < re) { kk.box('matt', wand, q + 0.5, 0, z + 0.74, 1.002, hoch, 0.34); kk.box('matt', kante, q + 0.5, hoch, z + 0.74, 1.002, 0.06, 0.4); }
      else if (s === 'x') zierde(kk, q, z, rnd);
      else if (s === 'o') M.tisch(kk, q + 0.5, z + 0.5, P.holz);
      else if (s === 'u') { kk.zyl('matt', '#7b8086', q + 0.5, 0, z + 0.5, 0.09, 0.09, 0.3, 8); kk.zyl('matt', mische(P.haupt, '#d8b089', 0.45), q + 0.5, 0.28, z + 0.5, 0.24, 0.24, 0.08, 16); }
      else if (s === 'p') M.kuebel(kk, q + 0.5, z + 0.5, 1.25);
      if (s === 't' && z === oben) { if (L.karte.bei(q - 1, z) !== 't') kk.box('matt', kante, q + 0.02, 0, z + 0.74, 0.16, 1.16, 0.4); if (L.karte.bei(q + 1, z) !== 't') kk.box('matt', kante, q + 0.98, 0, z + 0.74, 0.16, 1.16, 0.4); }
    }
    if (nr > 2) { M.kuebel(kk, li - 0.05, oben - 0.35, 1.1, 1); M.kuebel(kk, Math.min(re + 1.05, W - 0.4), oben - 0.35, 1.1, 1); }
    /* Aufsteller für das Tagesgericht neben der Tür */
    var tq = L.art.plan[oben - V] ? L.art.plan[oben - V].indexOf('t') : -1; TA = { x: nr > 2 && tq > 0 ? (tq > 3 ? tq - 1.35 : L.art.plan[oben - V].lastIndexOf('t') + 1.95) : 0.95, z: nr > 2 ? oben - 0.42 : oben - 0.5 }; M.tafel(kk, TA.x, TA.z, 0.12);
    var t = teile(kk.fertig()); neu(t.u, MU); if (t.g) neu(t.g, MG, false).renderOrder = 3;
    tafelM = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }); wegwerf.push(tafelM); tafelB = neu(new T.PlaneGeometry(0.56, 0.56), tafelM, false); tafelB.receiveShadow = false; tafelB.position.set(TA.x + 0.01, 0.62, TA.z + 0.105); tafelB.rotation.set(-0.2, 0.12, 0, 'YXZ'); tafelB.renderOrder = 2; tafelG = '';
  }
  var TA = null, tafelM = null, tafelB = null, tafelG = '';
  /* Auf dem Aufsteller steht das laufende Tagesgericht, sonst das erste Gericht des Ladens */
  function tafelMalen() { var g = L.st[L.tag ? L.tag.i : 0].g; if (g === tafelG || !tafelM) return; var b = gerichtTex(g); if (!b) return; tafelG = g; tafelM.map = b; tafelM.needsUpdate = true; }
  var gTex = {}; function gerichtTex(g) { if (gTex[g]) return gTex[g]; var b = fertigBild(bild(window.MeileSymbol.gericht(g))); if (!b) return null; var t = new T.Texture(b); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return gTex[g] = t; }
  function zierTheke(kk, q, z, rnd) {
    var a = rnd(); kk.bei(q + 0.5, M.TH, z + 0.5);
    if (a < 0.14) kk.box('matt', '#ffffff', 0.3, 0, 0.1, 0.16, 0.14, 0.2);
    else if (a < 0.3) { kk.zyl('matt', '#cf4a42', 0.34, 0, 0.12, 0.05, 0.05, 0.2, 8); kk.zyl('matt', '#efbf4a', 0.2, 0, 0.16, 0.05, 0.05, 0.2, 8); }
    kk.bei();
  }
  /* Arbeitsplatte, nur ab und zu mit etwas darauf */
  function zierde(kk, q, z, rnd) {
    var w = (rnd() * 9) | 0, i, h = M.TH; if (UW) { window.MeileUmwelt.theke(kk, P, q, z, h); kk.bei(q + 0.5, 0, z + 0.5); } else M.theke(kk.bei(q + 0.5, 0, z + 0.5), P.holz, P.holzd);
    if (w === 0) for (i = 0; i < 4; i++) kk.zyl('matt', i % 2 ? '#dfe3e4' : '#ffffff', 0, h + i * 0.05, 0, 0.22, 0.24, 0.05, 14);
    else if (w === 1) { kk.box('matt', '#c08a5a', 0, h, 0, 0.66, 0.18, 0.5); [['#d9534a', -0.17], ['#8abf58', 0.02], ['#efb64a', 0.2]].forEach(function (p) { kk.kug('matt', p[0], p[1], h + 0.2, 0, 0.1, 0.09, 0.17, 9); }); }
    else if (w === 2) { kk.box('matt', '#c08a5a', 0, h, 0.04, 0.6, 0.05, 0.42); kk.box('matt', '#dba154', 0, h + 0.05, 0.04, 0.4, 0.16, 0.2, 0.06); }
    else if (w === 3) M.kuebel(kk.bei(q + 0.5, h, z + 0.45), q + 0.5, z + 0.45, 0.01);
    kk.bei(); if (w === 3) { kk.kant = true; kk.zyl('matt', '#f0ece2', q + 0.5, h, z + 0.45, 0.12, 0.16, 0.18, 8); kk.eck('matt', '#7db255', q + 0.5, h + 0.28, z + 0.45, 0.2, 0.17, 0.2, q); kk.kant = false; }
  }

  /* ---------- Umgebung: Hecken, wenige Bäume, schlichte Häuser, Wasser ---------- */
  function umgebung(f) {
    var kk = new M.Kasten(), rnd = wuerfel(L.stadt * 57 + L.nr * 19 + 1), a, i, art = L.ort.strasse, SP = L.art.spur, V = L.karte.vor, re = SP ? SP.x + 1.6 : W, O = L.ort.b || {}, hf = f.haus.map(function (h) { return mische(M.edler(h, 0.7, 0.98), '#e6dfd2', 0.3); });
    if (art === 'hafen' || art === 'meer') {
      var was = neu(mitOb(new M.Kasten().flach('matt', art === 'meer' ? '#6cc0d6' : '#7fb3c9', -150, -90, W + 150, -10.2, 0.03).eins()), MU, false); was.receiveShadow = true; kk.box('matt', art === 'meer' ? '#ecdcb2' : '#b9b3a8', W / 2, 0, -10, 150, 0.18, 0.5);
      for (i = 0; i < 4; i++) { var bf = ['#cf5f52', '#f3f0e8', '#5b8fd6', '#e0a13e'][i]; kk.bei(-11 + i * 9.5 + rnd() * 3, 0, -13.6 - rnd() * 2.4, (rnd() - 0.5) * 0.7, 1.15); kk.kant = true; kk.form('matt', bf, [[-1.9, 0.62], [1.7, 0.62], [2.3, 0.74], [1.5, 0], [-1.7, 0]], 1.3, 0, 0, -0.65); kk.box('matt', '#e6cfa0', -0.1, 0.55, 0, 3.0, 0.08, 1.0); kk.box('matt', '#ffffff', -0.6, 0.6, 0, 1.0, 0.62, 0.8); kk.box('matt', '#8fb0bb', -0.08, 0.86, 0, 0.05, 0.26, 0.66); kk.kant = false; kk.bei(); }
      if (art === 'hafen') for (i = 0; i < 2; i++) { var kx = i ? W + 7 : -9; kk.box('matt', '#dca652', kx, 0, -11.5, 0.5, 5.4, 0.5); kk.box('matt', '#dca652', kx + 1.4, 5.2, -11.5, 4.6, 0.35, 0.4); kk.box('matt', '#5b6066', kx + 3, 2.6, -11.5, 0.06, 2.6, 0.06); kk.box('matt', ['#5b8fd6', '#cf5f52'][i], kx + 3, 1.7, -11.5, 1.5, 0.9, 0.9); }
    } else if (!UW) { var hx = -20; i = 0; while (hx < W + 20) { var hw = 4.6 + rnd() * 2.6; M.haus(kk, hx + hw / 2, -11.8, hw - 0.3, 4.6 + rnd() * 2.6, 3.4, hf[i % 4], i * 3 + L.stadt * 5 + L.nr); hx += hw; i++; } }
    if (UW) window.MeileUmwelt.um(UW, kk); else {
    var b = function (x, z, s, n) { if (art === 'meer') palme(kk, x, z, s, n); else M.baum(kk, x, z, s, O.baum || '', n); };
    [-14, -7.6, W + 6.4, W + 13].forEach(function (x, n) { b(x + rnd(), -8.4, 1.0 + rnd() * 0.2, n + 1); }); [-6, W + 5].forEach(function (x) { M.laterne(kk, x, 0.2); });
    /* Hecken links und rechts vom Grundstück, dahinter Rasen mit wenigen Bäumen */
    var hz = V + 1.05, hr = L.nr === 2 ? W + 1.4 : W - 0.45; M.hecke(kk, -16, hz, 0.45, hz + 0.75, P.hecke); if (!SP) M.hecke(kk, hr, hz, W + 16, hz + 0.75, P.hecke); else M.hecke(kk, re + 0.3, hz, re + 16, hz + 0.75, P.hecke);
    [[L.nr < 2 ? -0.5 : -1.3, V + 5.6, 1.15], [0.4, H + 2.7, 1.3], [re + (L.nr < 2 ? 0.5 : 1.6), V + (L.nr < 2 ? 6.6 : 3.6), 1.15], [re - 0.6, H + 4.2, 1.15], [W * 0.5 - 1, H + 9.6, 1.25], [-7.2, V + 12, 1.2], [re + 7.4, V + 12.4, 1.15], [-14.5, V + 9, 1.3], [re + 14.5, V + 9.5, 1.2], [-13, V + 17, 1.2], [re + 13, V + 17.5, 1.3]].forEach(function (p, n) { b(p[0] + (rnd() - 0.5) * 0.5, p[1] + (rnd() - 0.5) * 0.6, p[2], n + 7); });
    if (art !== 'meer') [[-9.2, 0], [-17.6, 1], [re + 9.4, 2], [re + 17.8, 3]].forEach(function (p) { M.block(kk, p[0], V + 5.4 + p[1] % 2 * 0.8, 5.6, 5.2, 1.9, hf[(p[1] + L.nr) % 4], p[1] + L.nr); });
    }
    /* kleine Läden: zwei Sonnenschirme, Bank und Mülleimer */
    if (L.nr < 3) { M.schirm(kk, 0.35, V + 3.1, P.haupt); M.schirm(kk, L.nr === 2 ? W + 1.9 : W - 0.35, V + (L.nr === 2 ? 4.6 : 3.9), P.haupt, 1.05); }
    M.bank(kk, -4.4, V + 0.45, 0); if (!SP) M.bank(kk, W + 4.2, V + 0.45, 0); M.muell(kk, -2.9, V + 0.5);
    if (O.schnee) [[-1.6, V + 2.6], [re + 1.4, V + 6.6]].forEach(function (p, n) { kk.bei(p[0], 0, p[1], n ? -0.5 : 0.5, 1); kk.kug('matt', '#ffffff', 0, 0.36, 0, 0.42); kk.kug('matt', '#ffffff', 0, 0.92, 0, 0.3); kk.kug('matt', '#ffffff', 0, 1.33, 0, 0.21); kk.zyl('matt', '#e08a3e', 0, 1.23, 0.28, 0.045, 0.005, 0.2, 6, PI / 2); [1, -1].forEach(function (q) { kk.kug('matt', '#33373c', 0.075 * q, 1.39, 0.18, 0.026); }); kk.zyl('matt', '#33373c', 0, 1.48, 0, 0.27, 0.27, 0.03, 12); kk.zyl('matt', '#33373c', 0, 1.5, 0, 0.17, 0.16, 0.24, 12); kk.bei(); });
    var t = teile(kk.fertig()); neu(t.u, MU); if (t.g) neu(t.g, MG, false);
  }
  function palme(kk, x, z, s, n) { kk.bei(x, 0, z, n, s); kk.kant = true; var i, a; for (i = 0; i < 4; i++) kk.zyl('matt', i % 2 ? '#b98f62' : '#a87e53', i * 0.09, i * 0.62, 0, 0.17 - i * 0.012, 0.13 - i * 0.012, 0.64, 7); for (i = 0; i < 7; i++) { a = i * PI * 2 / 7; var g = new T.PlaneGeometry(0.46, 1.35, 2, 3), p = g.attributes.position, j; for (j = 0; j < p.count; j++) { var l = (p.getY(j) + 0.675) / 1.35, b = p.getX(j) * (l < 0.2 ? 0.7 : l > 0.9 ? 0.15 : 1); p.setXYZ(j, b, 0.2 * Math.sin(l * 2.2) - l * l * 0.62 - Math.abs(b) * 0.4, 0.1 + l * 1.25); } g.rotateY(a); g.translate(0.36, 2.55, 0); kk.roh('matt', g, i % 2 ? '#6fae55' : '#7fbb60'); } kk.kant = false; kk.bei(); }

  /* ---------- Stationen: Theke mit gezeichnetem Gericht + Maschinen ---------- */
  function stationen(f) {
    var arten = {}; L.st.forEach(function (s) { var a = D.GERICHTE[s.g].m; arten[a] = (arten[a] || 0) + s.ms.length; });
    for (var a in arten) { var t = teile(M.maschine(a)); artIm[a] = im(t.u, arten[a]); if (t.g) { artIm[a + '_g'] = im(t.g, arten[a], false, MG); artIm[a + '_g'].renderOrder = 3; } }
    var sg = teile(M.schild()); artIm.schild = im(sg.u, L.st.length); artIm.kiste = im(teile(M.kiste()).u, 12);
    /* gestrichelte Bauplätze */
    var c = leinwand(128, 128), x = c.getContext('2d'); x.strokeStyle = '#ffffff'; x.lineWidth = 7; x.setLineDash([17, 13]); x.strokeRect(9, 9, 110, 110); x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(9, 9, 110, 110);
    var pm = new T.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false, toneMapped: false }); wegwerf.push(pm); var pg = new T.PlaneGeometry(0.94, 0.94); pg.rotateX(-PI / 2); pads = artIm.pads = im(pg, 60, false, pm); pads.receiveShadow = false; pads.renderOrder = 2;
    L.st.forEach(function (s, i) { var dm = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }), de = neu(new T.PlaneGeometry(0.86, 0.86), dm, false); wegwerf.push(dm); de.rotation.x = -PI / 2 + 0.22; de.receiveShadow = false; de.renderOrder = 2; de.visible = false; stat.push({ s: s, f: STATIONSFARBE[i % 10], de: de, hopp: 0, hoppM: s.ms.map(function () { return 0; }), da: s.L ? 1 : 0, daM: s.ms.map(function (m, j) { return j < s.m ? 1 : 0; }), sym: bild(window.MeileSymbol.gericht(s.g)) }); });
  }
  var bilder = {}; function bild(url) { if (!bilder[url]) { bilder[url] = new Image(); bilder[url].src = url; } return bilder[url]; }
  function fertigBild(im) { if (im.complete && im.naturalWidth) { if (sofortBild[im.src]) delete sofortBild[im.src]; return im; } return sofortBild[im.src] || null; }

  /* ================= Kamera ================= */
  var Z = { z: 1, x: 0, y: 0, zz: 1, zx: 0, zy: 0, d: 120, cx: 5, cz: 5, max: 3 }, rand = { o: 70, u: 90, l: 8, r: 8 }, v3 = new (window.THREE.Vector3)(), vp = new (window.THREE.Matrix4)();
  this.raender = function (o2) { Object.assign(rand, o2); if (L) einpassen(); };
  this.groesse = function () { var b = feld.getBoundingClientRect(), w = Math.max(1, Math.round(b.width)), h = Math.max(1, Math.round(b.height)); BW = w; BH = h; r.setSize(w, h, false); r.domElement.style.width = ueb.style.width = w + 'px'; r.domElement.style.height = ueb.style.height = h + 'px'; dpr = Math.min(2, window.devicePixelRatio || 1); ueb.width = Math.round(w * dpr); ueb.height = Math.round(h * dpr); kam.aspect = w / h; kam.updateProjectionMatrix(); if (L) einpassen(); };
  function stell(tx, tz, d) { kam.position.set(tx, Math.sin(NEIG) * d, tz + Math.cos(NEIG) * d); kam.lookAt(tx, 0, tz); kam.updateMatrixWorld(true); vp.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse); }
  function auf(x, y, z) { var e = vp.elements, w = e[3] * x + e[7] * y + e[11] * z + e[15]; return [((e[0] * x + e[4] * y + e[8] * z + e[12]) / w * 0.5 + 0.5) * BW, (0.5 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / w * 0.5) * BH]; }
  this.auf = auf;
  /* so weit weg, dass der ganze Laden zwischen die Leisten passt */
  function einpassen() {
    var x0 = L.nr < 2 ? 0.1 : 0.9, x1 = L.art.spur ? W - 0.6 : L.nr === 2 ? W + 1.3 : L.nr < 2 ? W - 0.1 : W - 0.9, z0 = L.nr < 2 ? 1.5 : 2.6, z1 = H + 0.75, fw = BW - rand.l - rand.r, fh = BH - rand.o - rand.u, lo = 24, hi = 620, d, i, cx = W / 2, cz = (z0 + z1) / 2, b;
    function kasten() { var l = 1e9, r2 = -1e9, o2 = 1e9, u2 = -1e9; [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(function (p) { [0, 0.9].forEach(function (y) { var q = auf(p[0], y, p[1]); l = Math.min(l, q[0]); r2 = Math.max(r2, q[0]); o2 = Math.min(o2, q[1]); u2 = Math.max(u2, q[1]); }); }); return { l: l, r: r2, o: o2, u: u2 }; }
    for (var runde = 0; runde < 3; runde++) {
      lo = 24; hi = 620; for (i = 0; i < 18; i++) { d = (lo + hi) / 2; stell(cx, cz, d); b = kasten(); if (b.r - b.l > fw || b.u - b.o > fh) lo = d; else hi = d; }
      d = Math.max(hi, 52); stell(cx, cz, d); b = kasten(); var ppm = (b.r - b.l) / (x1 - x0), zx = rand.l + fw / 2, zy = rand.o + fh / 2; cx += ((b.l + b.r) / 2 - zx) / ppm; cz += ((b.o + b.u) / 2 - zy) / (ppm * Math.sin(NEIG));
    }
    Z.d = d; Z.cx = cx; Z.cz = cz; stell(cx, cz, d); Z.ppm = auf(1, 0, H / 2)[0] - auf(0, 0, H / 2)[0]; Z.max = Math.min(3, Math.max(1.7, BW * 1.15 / (Z.ppm * (L.welt && L.welt.sicht || W)))); begrenze();
  }
  /* Die Karte läuft nur hoch und runter, der Laden bleibt immer in der Mitte */
  function begrenze() { Z.zz = Math.max(0.82, Math.min(Z.max, Z.zz)); var mz = H * 0.62 * Math.max(0, 1 - 0.82 / Z.zz) + 0.9; Z.zx = Z.x = 0; Z.zy = Math.max(-mz, Math.min(mz, Z.zy)); }
  function kamera(dt, sofort) { var q = sofort ? 1 : 1 - Math.exp(-dt * 11); Z.z += (Z.zz - Z.z) * q; Z.x += (Z.zx - Z.x) * q; Z.y += (Z.zy - Z.y) * q; stell(Z.cx + Z.x, Z.cz + Z.y, Z.d / Z.z); }
  this.zieh = function (dx, dy) { var m = Z.ppm * Z.zz; Z.zy -= dy / (m * Math.sin(NEIG)); begrenze(); };
  this.zoom = function (f, px, py) { var alt = Z.zz; Z.zz *= f; begrenze(); f = Z.zz / alt; if (px !== undefined && f !== 1) { var m = Z.ppm * alt, oy = (py - (rand.o + BH - rand.u) / 2) / (m * Math.sin(NEIG)); Z.zy += oy * (1 - 1 / f); begrenze(); } };
  this.gesamt = function () { Z.zz = 1; Z.zx = Z.zy = 0; };
  this.zoomStand = function () { return Z.zz; };
  /* Station so schieben, dass sie über dem Kasten unten sichtbar ist (unten = verdeckte Pixel). Liegt sie seitlich außerhalb, geht es dafür etwas weiter weg */
  this.zeigeStation = function (i, unten) { var s = L.st[i].schild, p, y1 = BH - unten - 46, y0 = rand.o + 60, mi = (rand.l + BW - rand.r) / 2, hb = (BW - rand.l - rand.r) / 2 - 30; stell(Z.cx, Z.cz + Z.zy, Z.d / Z.zz); p = auf(s.x, 0.8, s.z); if (Math.abs(p[0] - mi) > hb) { Z.zz = Math.max(Math.min(1, Z.zz), Z.zz * hb / Math.abs(p[0] - mi)); begrenze(); stell(Z.cx, Z.cz + Z.zy, Z.d / Z.zz); p = auf(s.x, 0.8, s.z); } var m = Z.ppm * Z.zz, dy = p[1] > y1 ? p[1] - y1 : p[1] < y0 ? p[1] - y0 : 0; Z.zy += dy / (m * Math.sin(NEIG)); };
  this.zurueck = function () { begrenze(); };
  /* Punkt in die Mitte des freien Felds holen; liegt er seitlich außerhalb, geht es etwas weiter weg */
  this.zeigePunkt = function (x, z) { stell(Z.cx, Z.cz + Z.zy, Z.d / Z.zz); var p = auf(x, 1.4, z), mi = (rand.l + BW - rand.r) / 2, hb = (BW - rand.l - rand.r) / 2 - 34; if (Math.abs(p[0] - mi) > hb) { Z.zz = Math.max(0.9, Z.zz * hb / Math.abs(p[0] - mi)); begrenze(); stell(Z.cx, Z.cz + Z.zy, Z.d / Z.zz); p = auf(x, 1.4, z); } Z.zy += (p[1] - (rand.o + BH - rand.u) * 0.46) / (Z.ppm * Z.zz * Math.sin(NEIG)); begrenze(); };
  function aufBoden(px, py, y) { v3.set(px / BW * 2 - 1, 1 - py / BH * 2, 0.5).unproject(kam).sub(kam.position); var t = (y - kam.position.y) / v3.y; return { x: kam.position.x + v3.x * t, z: kam.position.z + v3.z * t }; }
  /* Was liegt unter dem Finger? */
  this.tippe = function (px, py) {
    var tk0 = -1, td = Math.max(20, Z.ppm * Z.z * 0.45); L.trink.forEach(function (t, k) { var p = auf(t.x + TRX, TRY, t.z), d = Math.hypot(p[0] - px, p[1] - py); if (d < td) { td = d; tk0 = k; } }); if (tk0 >= 0) return { art: 'trink', k: tk0 };
    var g = aufBoden(px, py, 0.6), i, d, bd = 1.0, best = null; for (i = 0; i < L.trink.length; i++) { d = Math.hypot(L.trink[i].x - g.x, L.trink[i].z - g.z); if (d < bd) { bd = d; best = { art: 'trink', k: i }; } } if (best) return best;
    if (TA && Math.hypot(TA.x - g.x, TA.z - g.z) < 0.75) return { art: 'tafel' };
    if (spez) { var p = auf(spez.x, 1, spez.z), p3 = auf(spez.x, 2.75, spez.z); if (Math.hypot(p[0] - px, p[1] - py) < 40 || Math.hypot(p3[0] - px, p3[1] - py) < 30) return { art: 'spezial' }; }
    bd = Math.max(0.95, 26 / (Z.ppm * Z.z)); L.st.forEach(function (s, j) { function pr(x, z) { var e = Math.max(Math.abs(x - g.x), Math.abs(z - g.z)); if (e < bd) { bd = e; best = { art: L.kisten(j) > 0 ? 'kiste' : 'station', i: j }; } } pr(s.schild.x, s.schild.z); s.ms.slice(0, L.art.masch).forEach(function (m) { pr(m.x, m.z); }); }); return best;
  };

  /* ================= Zeichnen ================= */
  var TRX = 0.27, TRY = M.TH + 0.66, KOPF = 1.95, gutT = -9;   /* Trinkgeld-Münze: Versatz und Höhe; Höhe über dem Kopf */
  var GR = 1.24, fz = [], rauch = [], akt = {}, autos = [], leuteStr = [], zuf = Math.random, m1 = new T.Matrix4(), m2 = new T.Matrix4(), m3 = new T.Matrix4(), q1 = new T.Quaternion(), e1 = new T.Euler(), p1 = new T.Vector3(), s1 = new T.Vector3(), farb = {}, uhr = 0, SKIN = M.HAUT, HAARE = ['kurz', 'bob', 'dutt', 'locken', 'zopf', 'strick', 'hut', 'glatze', 'kappe'];
  function fc(f) { return farb[f] || (farb[f] = new T.Color(f)); }
  function setz(n, m, f) { var i = typeof n === 'string' ? IM[n] : n; if (i.count >= i.instanceMatrix.count) return; i.setMatrixAt(i.count, m); i.setColorAt(i.count, fc(f || '#ffffff')); i.count++; }
  function mat(x, y, z, rx, ry, rz, a, b, c) { e1.set(rx || 0, ry || 0, rz || 0, 'YXZ'); q1.setFromEuler(e1); p1.set(x, y, z); s1.set(a === undefined ? 1 : a, b === undefined ? (a === undefined ? 1 : a) : b, c === undefined ? (a === undefined ? 1 : a) : c); return m2.compose(p1, q1, s1); }
  function lok(n, f, x, y, z, rx, ry, rz, a, b, c) { mat(x, y, z, rx, ry, rz, a, b, c); m3.multiplyMatrices(m1, m2); setz(n, m3, f); }
  /* Teile der Ausrüstung: je ein eigener Körper, erst gebaut, wenn man ihn trägt */
  function tIm(id, n) { var k = 'i_' + id; if (!IM[k]) { var g = window.MeileTeile && window.MeileTeile.geo(id); if (!g) return null; IM[k] = im(mitOb(g, 'f'), n || 2); } return k; }
  /* Eine Figur: a = Merkmale { x, z, ri, haut, haar, haarf, hemd, schurz, schuh, stufe }, tempo in m/s */
  function figur(a, dt, tempo, sitzt, traegt, gold) {
    var g = a._f || (a._f = { ph: Math.random() * 6, ri: a.ri, v: 0, da: 0 }); g.da = Math.min(1, g.da + dt * 5); g.v += (tempo - g.v) * Math.min(1, dt * 14); var d = a.ri - g.ri; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; g.ri += d * Math.min(1, dt * 16);
    var v = g.v, st = a.stufe || 0, geht = v > 0.25, schr = Math.min(13, v * 3.4), y = 0, lean = Math.min(0.3, v * 0.035), wipp = 0, fuss = 0; g.ph += dt * (geht ? schr : 2.2);
    if (sitzt) { y = 0.24; lean = 0; } else if (st < 2 || !st) { if (geht) { wipp = Math.abs(Math.sin(g.ph)) * 0.075; fuss = Math.sin(g.ph); } } else if (st === 2) { y = 0.035; if (geht) fuss = Math.sin(g.ph * 0.45) * 0.8; } else if (st === 3) y = 0.1; else y = 0.16 + Math.sin(g.ph * 0.5 + 1) * 0.02 + (geht ? 0.05 : 0);
    var hoch = geht || sitzt ? 0 : Math.sin(g.ph) * 0.012, sq = geht && st < 2 ? 1 + Math.sin(g.ph * 2) * 0.02 : 1, gr = (a.gr || 1) * GR * (0.4 + 0.6 * g.da); e1.set(lean, g.ri, geht && st < 3 ? Math.sin(g.ph) * 0.05 : 0, 'YXZ'); q1.setFromEuler(e1); p1.set(a.x, y + wipp, a.z); s1.set(gr * sq, gr * (2 - sq), gr * sq); m1.compose(p1, q1, s1);
    var hf = gold ? '#ffcf3a' : a.haut; var FI = M.FIG, bx = FI.bauch, ks = FI.kopf, ky = FI.kopfY + hoch; lok('koerper', gold ? '#f0b93a' : a.hemd, 0, 0, 0, 0, 0, 0, bx, 1 + hoch, bx); var A = a.ich, tk; if (A && A.kleid && (tk = tIm(A.kleid))) lok(tk, null, 0, 0, 0, 0, 0, 0, bx, 1 + hoch, bx); else if (a.schurz) lok('schuerze', a.schurz, 0, 0, 0, 0, 0, 0, bx, 1, bx); lok('kopf', hf, 0, ky, 0, 0, 0, 0, ks); lok('gesicht', null, 0, ky, 0, 0, 0, 0, ks); if (A && A.hut && (tk = tIm(A.hut))) { lok(tk, null, 0, ky, 0, 0, 0, 0, ks); lok(/:(3|8)$/.test(A.hut) ? 'h_kurz' : 'h_glatze', '#7a4a24', 0, ky, 0, 0, 0, 0, ks); } else lok('h_' + a.haar, gold ? '#ffe9a0' : a.haarf, 0, ky, 0, 0, 0, 0, ks); if (A && A.werk && (tk = tIm(A.werk))) lok(tk, null, 0.06, 0.3, -0.33, 0, 0, 0.5, 0.72);
    var sf = a.schuh, fz2 = fuss * 0.13, hy = traegt ? 0.33 : 0.36, hx = traegt ? 0.2 : 0.222, hz = traegt ? 0.32 : 0.08; tk = A && A.schuh && tIm(A.schuh, 4); lok(tk || 'fuss', tk ? null : sf, 0.088, sitzt ? -0.02 : Math.max(0, fuss) * 0.07, (sitzt ? 0.16 : 0.0) + fz2); lok(tk || 'fuss', tk ? null : sf, -0.088, sitzt ? -0.02 : Math.max(0, -fuss) * 0.07, (sitzt ? 0.16 : 0.0) - fz2);
    lok('hand', hf, hx, hy + hoch, hz - (traegt ? 0 : fz2 * 0.9)); lok('hand', hf, -hx, hy + hoch, hz + (traegt ? 0 : fz2 * 0.9));
    if (st === 2) { lok('rollen', null, 0.105, 0, fz2); lok('rollen', null, -0.105, 0, -fz2); } else if (st === 3) lok('board', a.brett || '#ff6a5c', 0, -0.1, 0); else if (st >= 4) { var fl = 0.8 + Math.random() * 0.5 + Math.min(1, v * 0.12); lok('flamme', null, 0.105, 0.02, -0.04, 0, 0, 0, 1, fl, fl); lok('flamme', null, -0.105, 0.02, -0.04, 0, 0, 0, 1, fl, fl); }
    if (traegt) portionen(traegt.g, traegt.q, traegt.n, 0, 0.34, 0.58, 0, ESSG, essenLok);
  }
  function merkmale(n, wer) { var w = wuerfel(n * 7919 + 17), hz = HAARE[(w() * 9) | 0]; return { haut: SKIN[(w() * 6) | 0], haar: wer === 'K' ? 'koch' : wer === 'S' ? 'kappe' : hz, haarf: wer ? '#ffffff' : hz === 'strick' || hz === 'hut' || hz === 'kappe' ? M.HEMD[(w() * 10) | 0] : M.HAARF[(w() * 7) | 0], hemd: M.HEMD[(w() * 10) | 0], gr: 0.94 + w() * 0.12 }; }
  function vonMitarbeiter(a) {
    var f = L.ort.f, m = a._m; if (!m) { m = a._m = merkmale(a.id + L.nr * 40 + L.stadt * 300 + 3, a.rolle === 'S' ? 'S' : 'K'); if (a.rolle === 'S') { m.haarf = f.haupt; m.haarf = P.haupt; m.hemd = '#f5f2ea'; m.schurz = P.haupt; } else { m.hemd = a.rolle === 'K' ? '#f5f2ea' : P.haupt; m.schurz = a.rolle === 'K' ? '#d9dcdd' : '#f5f2ea'; } if (a.ich) { m.gr = 1.08; } m.brett = STATIONSFARBE[a.id % 10]; if (a.ich && o.ich) o.ich(m); }
    m.x = a.x; m.z = a.z; m.ri = a.ri; m._f = m._f || a._f; m.stufe = L.schuhstufe(); m.schuh = ['#6b4a34', '#ffffff', '#ff7a5c', '#ffffff', '#aeb8c1'][m.stufe] || '#ffffff'; if (m.schuhIch) m.schuh = m.schuhIch; return m;
  }

  /* Ruckelt es dauerhaft (3x hintereinander 60 Bilder mit weniger als 40 je Sekunde, die ersten 3 Sekunden zaehlen nicht), wird das Bild leise sparsamer: weniger Bildpunkte, ab Stufe 2 Schatten seltener */
  var spJ = 0, spN = 0, spS = 0, spL = 0, spV = 0, spAb = performance.now() + 3000; function dichte() { return Math.min([handy ? 1.7 : 2, 1.35, 1.1][SPAR], window.devicePixelRatio || 1); }
  function sparAuf(n) { SPAR = n; r.setPixelRatio(dichte()); r.setSize(BW, BH, false); }
  function spar() {
    var j = performance.now(), d = j - spJ; spJ = j; if (SPARFEST || j < spAb || d < 8 || d > 160) return; spN++; spS += d; if (spN < 60) return; d = spS / spN; spN = spS = 0;
    if (spV) { if (d > spV * 0.88) { SPARFEST = true; sparAuf(SPAR - 1); } spV = 0; return; }   /* hat nichts gebracht (z. B. Energiesparmodus mit 30 Bildern): wieder volle Schärfe */
    spL = d > 25 ? spL + 1 : 0; if (spL > 2 && SPAR < 2) { spL = 0; spV = d; sparAuf(SPAR + 1); }
  }
  var sBild = -1; r.shadowMap.autoUpdate = false;   /* Schatten nur bei jedem zweiten Bild neu rechnen: sieht man nicht, spart ein Viertel der Arbeit */
  this.male = function (dt) {
    spar(); sBild = (sBild + 1) % (SPAR > 1 ? 3 : 2); if (!sBild) r.shadowMap.needsUpdate = true; if (L) tafelMalen();
    if (!L) return; uhr += dt; kamera(dt); var i, j, k, a, g, m, n; for (k in IM) IM[k].count = 0; for (k in essen) essen[k].count = 0; for (k in artIm) artIm[k].count = 0; MAXFR = 0;
    /* Mitarbeiter */
    for (i = 0; i < L.leute.length; i++) { a = L.leute[i]; m = vonMitarbeiter(a); n = a._x === undefined ? 0 : Math.hypot(a.x - a._x, a.z - a._z) / Math.max(dt, 0.004); a._x = a.x; a._z = a.z; if (a.zu === 'kocht') m.gr = (a.ich ? 1.08 : 1) + Math.sin(uhr * 16) * 0.012; figur(m, dt, Math.min(n, 18), false, a.traegt ? { g: L.st[a.traegt.i].g, q: a.traegt.q, n: a.traegt.n } : null); if (a.ich) { ichRing.position.set(a.x, 0.05, a.z); ichRing.scale.setScalar(GR); ringM.color.set(L.ort.f.zwei === '#ffffff' ? '#ffd34d' : L.ort.f.zwei); } if (n > 7 && Math.random() < dt * 14) puff(a.x, 0.12, a.z, 0.16, m.stufe >= 4 ? '#ffd9a0' : '#ffffff', 0.35); }
    /* Haustier: trottet dem eigenen Flitzer nach */
    var ich = null; for (i = 0; i < L.leute.length; i++) if (L.leute[i].ich) ich = L.leute[i]; var ti = ich && ich._m && ich._m.ich && ich._m.ich.tier, tn = ti && tIm('tier:' + ti);
    if (tn) { var h2 = this._tier; if (!h2 || h2.L !== L) h2 = this._tier = { L: L, x: ich.x - 0.6, z: ich.z + 0.1, ri: 0, ph: 0, holt: [], y: 0 }; var si = Math.sin(ich.ri), co = Math.cos(ich.ri), zx = ich.x - si * 0.55 - co * 0.42, zz = ich.z - co * 0.55 + si * 0.42, hz = null, hd = 1e9; h2.holt.forEach(function (o) { var d = Math.hypot(o.x - h2.x, o.z - h2.z); if (d < hd) { hd = d; hz = o; } }); if (hz) { zx = hz.x - 0.12; zz = hz.z; if (hd < 0.4) { h2.holt.splice(h2.holt.indexOf(hz), 1); geldHoch(hz, true); } } var ax = zx - h2.x, az = zz - h2.z, ab = Math.hypot(ax, az), tw = hz ? Math.min(ab, dt * Math.max(9, h2.holt.length * 3.2)) : Math.min(ab, ab * Math.min(1, dt * 7)); h2.y += ((hz && hd < 1.25 ? M.TH : 0) - h2.y) * Math.min(1, dt * 14); if (ab > 0.12) { h2.x += ax / ab * tw; h2.z += az / ab * tw; var zr = Math.atan2(ax, az), dr = zr - h2.ri; while (dr > PI) dr -= 2 * PI; while (dr < -PI) dr += 2 * PI; h2.ri += dr * Math.min(1, dt * 10); h2.ph += dt * 13; } mat(h2.x, h2.y + (ab > 0.12 ? Math.abs(Math.sin(h2.ph)) * (hz ? 0.16 : 0.09) : Math.sin(uhr * 2.4) * 0.006 + 0.006), h2.z, 0, h2.ri, 0, 1.18 * GR); setz(tn, m2); }
    /* Gäste */
    if (spez) { m = spez._m || (spez._m = Object.assign(merkmale(5), { haut: SKIN[1], hemd: '#2b3350', haar: 'kurz', schuh: '#20242e', ich: { hut: 'hut:10' }, gr: 1.12 })); m.x = spez.x; m.z = spez.z; m.ri = 0; figur(m, dt, 0, false, null, false); }
    var al = 0; for (i = 0; i < L.gaeste.length; i++) {
      g = L.gaeste[i]; if (g.auto) { setzAuto(g.x, g.z, 0, M.HEMD[g.art % 10], g.gold); continue; }
      m = g._m || (g._m = merkmale(g.art)); m.x = g.x; m.z = g.z; m.ri = g.ri; m.schuh = ['#4a3a30', '#e8e8e8', '#30353b'][g.art % 3]; n = g._x === undefined ? 0 : Math.hypot(g.x - g._x, g.z - g._z) / Math.max(dt, 0.004); g._x = g.x; g._z = g.z; var sitz = g.platz && g.platz.art === 'tisch' && (g.zu === 'wartet' || g.zu === 'bestellt' || g.zu === 'fertig'); figur(m, dt, Math.min(6, n), sitz, g.zu === 'geht' ? { g: L.st[g.i].g, q: g.q } : null, g.gold);
      if (g.zu === 'fertig' || g.zu === 'bestellt' && g.hat) { var ti2 = g.platz.art === 'tisch', nh = ti2 ? 0.22 : 0; essenWelt(essenIm(L.st[g.i].g, g.q), g.platz.tx + (g.platz.x - g.platz.tx) * nh, ti2 ? 0.69 : M.TH, g.platz.tz + (g.platz.z - g.platz.tz) * nh, 0.3, ti2 ? 1.9 : 2.2); }
    }
    for (i = 0; i < L.ablage.length; i++) { a = L.ablage[i]; var h = 0; for (j = 0; j < i; j++) if (L.ablage[j].p === a.p) h++; portionen(L.st[a.t.i].g, a.t.q, a.t.n, a.p.x + (h % 2 ? 0.3 : h ? -0.24 : 0), M.TH + (h > 1 ? 0.55 : 0), a.p.z + (h % 2 ? 0.2 : -0.06), 0.25, h ? 1.8 : 2.1, essenWelt); }
    for (i = 0; i < L.trink.length; i++) { a = L.trink[i]; if (a.neu) { a.neu = 0; a._t = 0.35; } haufen(a, a._t = Math.min(1, (a._t || 0) + dt * 4)); }
    if (this._tier && this._tier.L === L) for (i = 0; i < this._tier.holt.length; i++) haufen(this._tier.holt[i], 1);
    strasse(dt); stationenMalen(dt);
    for (k in IM) { m = IM[k]; m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } } for (k in essen) { m = essen[k]; m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } } for (k in artIm) { m = artIm[k]; m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
    r.render(sz, kam); drueber(dt);
  };
  var MAXFR = 0;
  function setzAuto(x, z, ri, f, gold) { mat(x, 0, z, 0, ri, 0, 0.92); setz('lack', m2, gold ? '#ffc93a' : f); setz('autorest', m2); }
  /* Verkehr und Spaziergänger: nur fürs Auge */
  function strasse(dt) {
    var i, a; if (autos.length < 5 && Math.random() < dt * 0.45) { var s = Math.random() < 0.5 ? 1 : -1; if (!autos.some(function (b) { return b.s === s && Math.abs(b.x - (s > 0 ? -22 : W + 22)) < 7; })) autos.push({ s: s, x: s > 0 ? -22 : W + 22, v: 5.5 + Math.random() * 1.5, f: M.HEMD[(Math.random() * 10) | 0] }); }
    for (i = autos.length - 1; i >= 0; i--) { a = autos[i]; a.x += a.s * a.v * dt; if (a.x < -24 || a.x > W + 24) { autos.splice(i, 1); continue; } autos.forEach(function (b) { if (b !== a && b.s === a.s && (b.x - a.x) * a.s > 0 && (b.x - a.x) * a.s < 6) a.v = Math.min(a.v, b.v * 0.98); }); setzAuto(a.x, a.s > 0 ? -2.1 : -5.2, a.s > 0 ? PI / 2 : -PI / 2, a.f); }
    if (leuteStr.length < 4 && Math.random() < dt * 0.3) { var li = Math.random() < 0.5; leuteStr.push(Object.assign(merkmale((Math.random() * 1e6) | 0), { x: li ? -16 : W + 16, z: Math.random() < 0.7 ? -8.9 + Math.random() * 0.8 : 0.6, ri: li ? PI / 2 : -PI / 2, v: 1.1 + Math.random() * 0.7, s: li ? 1 : -1, schuh: '#4a3a30' })); }
    for (i = leuteStr.length - 1; i >= 0; i--) { a = leuteStr[i]; a.x += a.s * a.v * dt; if (a.x < -18 || a.x > W + 18) { leuteStr.splice(i, 1); continue; } figur(a, dt, a.v); }
  }
  function haufen(a, t) { var n = Math.min(5, a.n || 1), s = 2.1 * (1 + (n - 1) * 0.07) * t, y = M.TH + 0.01 + Math.sin(PI * t) * 0.4, d = a.x * 7 + a.z; mat(a.x + TRX, y, a.z, 0, d, 0, s); setz('muenzen', m2); if (n > 1) { mat(a.x + TRX - 0.3, y, a.z + 0.1, 0, d + 2, 0, s * 0.72); setz('muenzen', m2); } if (n > 3) { mat(a.x + TRX - 0.02, y + 0.09 * s, a.z, 0, d + 1, 0, s * 0.74); setz('muenzen', m2); } }
  function plopp(t) { return t >= 1 ? 1 : Math.max(0.02, 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2)); }
  function stationenMalen(dt) {
    var naechste = -1, i; for (i = 0; i < L.st.length; i++) if (!L.st[i].L) { naechste = i; break; } B.naechste = naechste; function kann(i) { return L.baubar(i) && L.geld >= L.preis(i); }
    stat.forEach(function (t, i) {
      var s = t.s, a = D.GERICHTE[s.g].m, j; t.hopp = Math.max(0, t.hopp - dt * 5);
      if (s.L) {
        t.da = Math.min(1, t.da + dt * 3); var h = plopp(t.da) * (1 + Math.sin(t.hopp * PI) * 0.07); mat(s.schild.x, 0, s.schild.z, 0, 0, 0, plopp(t.da)); setz(artIm.schild, m2);
        if (!t.de.material.map) { var gt = gerichtTex(s.g); if (gt) { t.de.material.map = gt; t.de.material.needsUpdate = true; } } t.de.visible = !!t.de.material.map; t.de.position.set(s.schild.x, M.TH * plopp(t.da) + 0.11, s.schild.z + 0.03); t.de.scale.setScalar(h);
        for (j = 0; j < L.art.masch && j < s.ms.length; j++) {
          var m = s.ms[j]; if (j < s.m) { t.daM[j] = Math.min(1, t.daM[j] + dt * 3); t.hoppM[j] = m.koch ? t.hoppM[j] + dt : 0; h = plopp(t.daM[j]); var w = m.koch ? Math.sin(t.hoppM[j] * 22) * 0.014 : 0, ry = m.dz < 0 ? 0 : Math.atan2(m.dx, m.dz); mat(m.x, 0, m.z, 0, ry, 0, h * (1 + w), h * (1 - w), h * (1 + w)); setz(artIm[a], m2); if (artIm[a + '_g']) setz(artIm[a + '_g'], m2); }
          else if (L.kisten(i) > j - s.m) { t.daM[j] = 0; var ho = Math.max(0, Math.sin(uhr * 2.4 + i)) > 0.93 ? Math.sin(uhr * 40) * 0.05 : 0; mat(m.x, 0, m.z, 0, ho, 0, 1.08); setz(artIm.kiste, m2); }
          else { mat(m.x, 0.055, m.z); setz(pads, m2, '#dfe2e4'); }
        }
      } else { var kn = kann(i), f = kn ? '#7fe0a0' : i === naechste ? '#ffffff' : '#d5d8da'; mat(s.schild.x, 0.055, s.schild.z); setz(pads, m2, f); for (j = 0; j < L.art.masch && j < s.ms.length; j++) { mat(s.ms[j].x, 0.055, s.ms[j].z); setz(pads, m2, kn || i === naechste ? '#ffffff' : '#d5d8da'); } }
    });
  }

  /* ================= Darüber: Blasen, Ringe, Münzen, Dampf ================= */
  function puff(x, y, z, g, f, d) { if (rauch.length < 70) rauch.push({ x: x, y: y, z: z, g: g, f: f, t: 0, d: d || 0.7, vx: (Math.random() - 0.5) * 0.3 }); }
  function text(s, x, y, gr, f, rand2, al, dick) { u.font = (dick || 900) + ' ' + gr + 'px ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif'; u.textAlign = al || 'center'; u.textBaseline = 'middle'; if (rand2) { u.lineJoin = 'round'; u.lineWidth = gr * 0.22; u.strokeStyle = rand2; u.strokeText(s, x, y); } u.fillStyle = f; u.fillText(s, x, y); }
  function stern(x, y, r2, f, rf) { u.beginPath(); for (var i = 0; i < 10; i++) { var a = -PI / 2 + i * PI / 5, q = i % 2 ? r2 * 0.48 : r2; u.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } u.closePath(); u.lineJoin = 'round'; u.lineWidth = r2 * 0.3; u.strokeStyle = rf || S.RAND; u.stroke(); u.fillStyle = f || '#ffd34d'; u.fill(); }
  this.melde = function (e) {
    var t, i; if (e.a === 'muenze') { var k = Math.round(e.x * 2) + ':' + Math.round(e.z * 2), q = akt[k]; if (q && q.t < 0.35 && fz.indexOf(q) >= 0) { q.w += e.w; q.q = Math.max(q.q, e.q); q.t = Math.min(q.t, 0.12); } else { var nahe = null, nd = 1e9, viele = 0; if (!e.tipp && e.q !== 2) { fz.forEach(function (o) { if (o.art !== 'geld' || o.tipp || o.t > 0.5) return; viele++; var ab = Math.hypot(o.x - e.x, o.z - e.z); if (ab < nd) { nd = ab; nahe = o; } }); if (viele >= 4 && nahe) { nahe.w += e.w; nahe.t = Math.min(nahe.t, 0.2); return; } } if (fz.length > 26) fz.shift(); q = { art: 'geld', tipp: e.tipp, x: e.x, y: e.tipp ? 1.5 : 0.85, z: e.z + (e.tipp ? 0 : 0.3), w: e.w, q: e.q, gold: e.gold, t: 0, d: 1.0, hoch: 0 }; var frei = [], n2; fz.forEach(function (o) { if (o.art === 'geld' && Math.abs(o.x - q.x) < 1.7 && Math.abs(o.z - q.z) < 1 && o.t / o.d < 0.85) frei[o.hoch | 0] = 1; }); for (n2 = 0; frei[n2] && n2 < 2; n2++) { /* nächste freie Zeile darüber */ } q.hoch = n2; akt[k] = q; fz.push(q); } }
    else if (e.a === 'stern') { t = stat[e.i]; for (i = 0; i < 9; i++) fz.push({ art: 'stern', x: t.s.schild.x, y: 1.2, z: t.s.schild.z, vx: Math.cos(i * 0.7) * 1.5, vy: 2.2 + Math.random() * 1.6, vz: Math.sin(i * 0.7) * 1.2, t: 0, d: 0.9 }); t.hopp = 1; }
    else if (e.a === 'gebaut' || e.a === 'maschine') { t = stat[e.i]; var m = e.a === 'gebaut' ? t.s.schild : t.s.ms[e.m - 1]; for (i = 0; i < 10; i++) puff(m.x + Math.cos(i * 0.63) * 0.5, 0.15, m.z + Math.sin(i * 0.63) * 0.5, 0.42, '#fff6e4', 0.7); }
    else if (e.a === 'gut' && fz.length < 24) { var wort = e.q === 2 ? uhr - gutT > 0.95 ? '¡Épico!' : '' : uhr - gutT > 1.3 && (e.q || e.n > 1) ? e.q ? '¡Perfecto!' : '¡Doble!' : ''; if (wort) gutT = uhr; if (wort || e.q || e.sofort) fz.push({ art: 'gut', x: e.x, y: 1.5, z: e.z, q: e.q, s: e.sofort, w: wort, t: 0, d: wort ? 1.05 : 0.7 }); }
    else if (e.a === 'neu') { a0 = L.leute[e.id]; for (i = 0; i < 8; i++) puff(a0.x + Math.cos(i * 0.8) * 0.4, 0.3, a0.z + Math.sin(i * 0.8) * 0.4, 0.35, '#fff6e4', 0.6); }
    else if (e.a === 'trinkweg' && !e.still) { var h3 = B._tier; if (e.tier && h3 && h3.L === L && h3.holt.length < 24) h3.holt.push(e.t); else geldHoch(e.t); }
    function a_() { return 0; } var a0;
  };
  /* Sammelt das Haustier, läuft eine einzige Zahl mit und wächst – statt vieler Zahlen übereinander */
  var tierZahl = null; function geldHoch(t, tier) { if (tier && tierZahl && fz.indexOf(tierZahl) >= 0) { tierZahl.w += t.w; tierZahl.x = t.x; tierZahl.z = t.z; tierZahl.t = Math.min(tierZahl.t, 0.2); return; } var n = { art: 'geld', x: t.x, y: tier ? 1.9 : 1.3, z: t.z, w: t.w, q: 0, tip: 1, t: 0, d: 1.2 }; fz.push(n); if (tier) tierZahl = n; }
  this.hopp = function (i) { if (stat[i]) stat[i].hopp = 1; };
  var ruhigePlaetze = !!o.ruhigePlaetze; this.wahl = -1; this.spezial = function (s) { spez = s; };
  /* Liegt direkt darüber noch eine Station? Dann würde der Pfeil deren Preis oder Bild verdecken – das grüne Schild genügt */
  function engOben(i) { var a = stat[i].s.schild; return stat.some(function (t, j) { var d = a.z - t.s.schild.z; return j !== i && Math.abs(t.s.schild.x - a.x) < 1 && d > 0 && d < 1.7; }); }
  function drueber(dt) {
    var i, p, q, s, f = Z.ppm * Z.z, t; u.setTransform(dpr, 0, 0, dpr, 0, 0); u.clearRect(0, 0, BW, BH); if (o.ruhe && o.ruhe()) return;
    /* Staub */
    for (i = rauch.length - 1; i >= 0; i--) { s = rauch[i]; s.t += dt / s.d; if (s.t >= 1) { rauch.splice(i, 1); continue; } p = auf(s.x + s.vx * s.t, s.y + s.t * 0.6, s.z); q = s.g * f * (0.5 + s.t * 0.5) * (1 - s.t * 0.6); u.globalAlpha = (1 - s.t) * 0.7; u.fillStyle = s.f; u.beginPath(); u.arc(p[0], p[1], q, 0, 7); u.fill(); } u.globalAlpha = 1;
    /* Stationen: Pfeil, wenn die nächste Stufe bezahlbar ist, Preis am nächsten Bauplatz */
    for (i = 0; i < stat.length; i++) { t = stat[i]; s = t.s; var hi = B.wahl === i;
      if (s.L) {
        if (L.tag && L.tag.i === i) { p = auf(s.schild.x, 0.82, s.schild.z); u.lineWidth = Math.max(1.6, f * 0.05); u.strokeStyle = '#f2b43c'; u.beginPath(); u.ellipse(p[0], p[1], f * 0.46, f * 0.4, 0, 0, 7); u.stroke(); }
        if (hi) { p = auf(s.schild.x, 1.5, s.schild.z); pfeil(p[0], p[1] + Math.sin(uhr * 5) * 2.5, 10, '#2f9e57'); }
        else if (s.L < L.art.max && L.geld >= L.preis(i)) { p = auf(s.schild.x, 0.8, s.schild.z - 0.36); S.pfeilHoch(u, p[0], p[1] - f * 0.12, Math.max(7, Math.min(13, f * 0.21))); } }
      else if (i === B.naechste || !ruhigePlaetze && L.baubar(i) || L.baubar(i) && L.geld >= L.preis(i)) { p = auf(s.schild.x, 0.05, s.schild.z); var pr = L.preis(i), kann = L.geld >= pr && L.baubar(i), fern = !kann && i !== B.naechste, ts = K.zahl(pr); q = Math.max(11.5, Math.min(16, f * 0.29)) * (fern ? 0.86 : 1); u.globalAlpha = fern ? 0.72 : 1; u.font = '800 ' + q + 'px ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif'; var tb = u.measureText(ts).width + q * 2; u.fillStyle = kann ? '#2f9e57' : 'rgba(52,56,70,.88)'; rr(u, p[0] - tb / 2, p[1] - q * 0.78, tb, q * 1.6, q * 0.5); u.fill(); S.muenze(u, p[0] - tb / 2 + q * 0.92, p[1] + q * 0.03, q * 0.5); text(ts, p[0] + q * 0.5, p[1] + q * 0.09, q, kann ? '#ffffff' : '#d5dae6', null, null, 800); u.globalAlpha = 1; if (kann && !engOben(i)) pfeil(p[0], p[1] - q * 1.3 - (i === B.naechste ? Math.abs(Math.sin(uhr * 3)) * 6 : 2), 12, '#2f9e57'); } }
    /* Koch-Uhren */
    for (i = 0; i < L.leute.length; i++) { s = L.leute[i]; if (s.zu !== 'kocht' || !s.ma || s.voll < 0.25) continue; p = auf(s.ma.x, 1.3, s.ma.z); S.uhr(u, p[0], p[1], Math.max(6.5, Math.min(15, f * 0.24)), 1 - s.uhr / s.voll); }
    /* Bestell-Blasen: rund, gezeichnetes Gericht, Anzahl unten rechts */
    var br = Math.max(13.5, Math.min(30, f * 0.52)); if (blasen.length) blasen.length = 0;
    for (i = 0; i < L.gaeste.length; i++) { s = L.gaeste[i]; if (s.zu !== 'bestellt') continue; if (s.auto) p = auf(s.x, 1.7, s.z); else p = auf(s.platz.x, s.platz.art === 'tisch' ? 1.6 : 1.3, s.platz.z); s._b = Math.min(1, (s._b || 0) + dt * 6); blasen.push([p[0] + br * 0.62, p[1] - br * 0.95, br * plopp(s._b), s]); }
    for (i = 0; i < blasen.length; i++) { s = blasen[i][3]; S.blase(u, blasen[i][0], blasen[i][1], blasen[i][2], fertigBild(stat[s.i].sym), s.n - s.hat, s.gold); }
    /* Trinkgeld auf der Theke oder dem Tisch: große Münze über dem Haufen, hüpft ab und zu einmal */
    for (i = 0; i < L.trink.length; i++) { s = L.trink[i]; p = auf(s.x + TRX, TRY, s.z); t = (uhr + s.x * 1.7 + s.z) % 2.6; S.taler(u, p[0], p[1] - (t < 0.42 ? Math.sin(t / 0.42 * PI) * f * 0.2 : 0), Math.max(12, Math.min(26, f * 0.42)) * plopp(s._t || 0)); }
    /* Goldenes und episches Essen funkelt beim Tragen */
    t = 0; for (i = 0; i < L.leute.length + L.gaeste.length && t < 7; i++) { s = i < L.leute.length ? L.leute[i] : L.gaeste[i - L.leute.length]; if (i < L.leute.length ? !(s.traegt && s.traegt.q) : s.auto || !s.q || s.zu !== 'geht') continue; t++; var fp = (uhr * 0.8 + i * 0.37) % 1, fw = ((uhr * 0.8 + i * 0.37) | 0) * 2.4 + i; if (fp > 0.5) continue; p = auf(s.x + Math.sin(s.ri) * 0.72 + Math.cos(fw) * 0.3, 0.95 + Math.sin(fw) * 0.22, s.z + Math.cos(s.ri) * 0.72); S.funkel(u, p[0], p[1], f * 0.22 * Math.sin(fp * 2 * PI)); }
    if (spez) { p = auf(spez.x, 2.45, spez.z); S.muenze(u, p[0], p[1], 15); text('!', p[0], p[1] + 1, 17, '#7a4410'); }
    /* aufsteigende Münzen */
    for (i = fz.length - 1; i >= 0; i--) { s = fz[i]; s.t += dt; t = s.t / s.d; if (t >= 1) { fz.splice(i, 1); continue; }
      if (s.art === 'geld') { p = auf(s.x, s.y + 0.55 * (1 - Math.pow(1 - t, 2)), s.z); q = Math.max(11, Math.min(18, f * 0.31)) * (s.q === 2 ? 1.4 : s.q === 1 || s.gold || s.tip ? 1.15 : 1) * plopp(Math.min(1, s.t * 6)); p[1] -= (s.hoch | 0) * Math.max(13, f * 0.36); u.globalAlpha = t > 0.7 ? (1 - t) / 0.3 : 1; S.muenze(u, p[0] - q * 1.25, p[1], q * 0.5); text(K.zahl(s.w), p[0] - q * 0.6, p[1] + 1, q, s.q || s.gold ? '#ffe28a' : '#ffffff', S.RAND, 'left', 800); u.globalAlpha = 1; }
      else if (s.art === 'stern') { p = auf(s.x + s.vx * s.t, s.y + s.vy * s.t - 3.2 * s.t * s.t, s.z + s.vz * s.t); u.globalAlpha = 1 - t * t; stern(p[0], p[1], Math.max(4, f * 0.11), '#f7c84a'); u.globalAlpha = 1; }
      else if (s.art === 'gut') { p = auf(s.x, s.y + t * 0.6, s.z); u.globalAlpha = 1 - t * t; q = Math.max(6, f * 0.15); if (s.w) text(s.w, p[0], p[1], Math.max(12, Math.min(20, f * 0.37)) * (s.q === 2 ? 1.2 : 1) * plopp(Math.min(1, s.t * 5)), s.q === 2 ? '#e6b8ff' : s.q ? '#ffd84a' : '#ffffff', S.RAND); else if (s.q) stern(p[0], p[1], q * (s.q === 2 ? 1.5 : 1), '#f7c84a'); else { u.fillStyle = '#f7d85a'; u.strokeStyle = S.RAND; u.lineWidth = q * 0.28; u.beginPath(); u.moveTo(p[0] + q * 0.3, p[1] - q); u.lineTo(p[0] - q * 0.6, p[1] + q * 0.15); u.lineTo(p[0], p[1] + q * 0.15); u.lineTo(p[0] - q * 0.3, p[1] + q); u.lineTo(p[0] + q * 0.6, p[1] - q * 0.2); u.lineTo(p[0], p[1] - q * 0.2); u.closePath(); u.stroke(); u.fill(); } u.globalAlpha = 1; } }
  }
  var blasen = [];
  function pfeil(x, y, g, f) { u.beginPath(); u.moveTo(x, y); u.lineTo(x - g * 0.8, y - g * 0.85); u.lineTo(x - g * 0.32, y - g * 0.85); u.lineTo(x - g * 0.32, y - g * 1.7); u.lineTo(x + g * 0.32, y - g * 1.7); u.lineTo(x + g * 0.32, y - g * 0.85); u.lineTo(x + g * 0.8, y - g * 0.85); u.closePath(); u.lineJoin = 'round'; u.lineWidth = g * 0.42; u.strokeStyle = '#ffffff'; u.stroke(); u.fillStyle = f; u.fill(); }
  this.statistik = function () { return { spar: SPAR, dichte: r.getPixelRatio(), rufe: r.info.render.calls, ecken: r.info.render.triangles, programme: r.info.programs && r.info.programs.length }; };
  this.ende = function () { this.setze = function () {}; r.dispose(); try { r.forceContextLoss(); } catch (e) { /* egal */ } r.domElement.remove(); ueb.remove(); L = null; };
  this.groesse();
};
})();
/* ================= Imbiss-Meile (Neubau 24.12.2026) – Ausrüstung und Haustiere als kleine 3D-Modelle =================
   Mützen und Kleidung sitzen genau auf dem Flitzer (Kopf-Mitte y 0,94 · Bauch y 0,13–0,7), daraus entstehen auch die Bilder im Schrank. */
(function () {
'use strict';
var M = window.MeileModelle, PI = Math.PI, Kasten = M.Kasten, G = {}, TI = {}, geoLager = {}, F = 'f';
function sin(a) { return Math.sin(a); } function cos(a) { return Math.cos(a); }
var GOLD = '#ffc62e', GOLDD = '#e09a12', SILBER = '#c9d3de', DUNKEL = '#30353b', HOLZ = '#c98a4a', HOLZD = '#8a5a30';
function kappe(k, f, r, y, w) { k.kug(F, f, 0, y || 0.985, -0.005, r || 0.274, 0.25, r || 0.27, 20, w || 1.42); }
function kochmuetze(k, f, band) { k.zyl(F, band || f, 0, 1.1, -0.01, 0.205, 0.215, 0.13, 20); k.kug(F, f, 0, 1.28, -0.01, 0.255, 0.14, 0.255, 16); for (var i = 0; i < 7; i++) k.kug(F, f, cos(i * 0.9) * 0.155, 1.33, sin(i * 0.9) * 0.155 - 0.01, 0.115, 0.11, 0.115, 10); }
function stern(k, f, x, y, z, r, t, rx, ry) { var p = []; for (var i = 0; i < 10; i++) { var a = PI / 2 + i * PI / 5, q = i % 2 ? r * 0.45 : r; p.push([cos(a) * q, sin(a) * q]); } k.form(F, f, p, t || 0.04, x, y, z, rx, ry); }

/* Halbmond (Öffnung nach rechts), Sonne mit Strahlen, Pfote mit Krallen */
function mond(k, f, x, y, z, r, t, rx, ry) { var p = [], i, a, n = 14; for (i = 0; i <= n; i++) { a = PI * 0.28 + i / n * PI * 1.44; p.push([cos(a) * r, sin(a) * r]); } for (i = n - 1; i > 0; i--) { a = PI * 0.28 + i / n * PI * 1.44; p.push([cos(a) * r * 0.72 + r * 0.32 * (1 - Math.abs(i / n - 0.5) * 0.6), sin(a) * r * 0.8]); } k.form(F, f, p, t || 0.03, x, y, z, rx, ry); }
function sonne(k, x, y, z, r, ry) { var i, a, v = ry ? -1 : 1; k.zyl(F, GOLD, x, y - 0.015, z, r, r, 0.03, 26, PI / 2); k.ring(F, GOLDD, x, y, z + 0.016 * v, r * 0.82, r * 0.075, 0, 2 * PI, 26); for (i = 0; i < 12; i++) { a = i / 12 * 2 * PI; k.form(F, i % 2 ? GOLD : '#ff9a2e', [[cos(a - 0.16) * r, sin(a - 0.16) * r], [cos(a) * r * (i % 2 ? 1.55 : 1.36), sin(a) * r * (i % 2 ? 1.55 : 1.36)], [cos(a + 0.16) * r, sin(a + 0.16) * r]], 0.014, x, y, z - 0.007); } }
function pfote(k, f, zehen, kralle, fell) { k.kug(F, f, 0, 0.056, 0.03, 0.105, 0.075, 0.14, 16); k.kug(F, fell, 0, 0.02, 0.03, 0.105, 0.024, 0.142, 14); [-0.068, -0.023, 0.023, 0.068].forEach(function (x, i) { var z = i === 1 || i === 2 ? 0.158 : 0.132; k.kug(F, zehen, x, 0.042, z, 0.03, 0.036, 0.04, 10); k.zyl(F, kralle, x, 0.028, z + 0.045, 0.012, 0.002, 0.045, 7, PI / 2 + 0.35); }); for (var i = 0; i < 8; i++) { var a = i / 8 * 2 * PI; k.eck(F, i % 2 ? fell : f, cos(a) * 0.07, 0.14, sin(a) * 0.07 - 0.045, 0.036, 0.042, 0.036, i + 2); } }

/* ---------- Mützen ---------- */
G.hut = [
  function (k) { k.form(F, '#f7f9fc', [[-0.3, 0], [0.3, 0], [0, 0.34]], 0.02, 0, 1.12, 0.07, -0.32); k.form(F, '#e3e9f1', [[-0.3, 0], [0.3, 0], [0, 0.34]], 0.02, 0, 1.12, -0.11, 0.32); k.form(F, '#ffffff', [[-0.34, 0], [0.34, 0], [0.27, 0.12], [-0.27, 0.12]], 0.02, 0, 1.08, 0.15, -0.2); k.form(F, '#dfe6ef', [[-0.34, 0], [0.34, 0], [0.27, 0.12], [-0.27, 0.12]], 0.02, 0, 1.08, -0.19, 0.2); },
  function (k) { kappe(k, '#3d8be0'); k.kug(F, '#2f6fbd', 0, 1.045, 0.24, 0.19, 0.024, 0.17, 14); k.kug(F, '#ffffff', 0, 1.235, -0.01, 0.03, 0.02, 0.03, 8); k.kug(F, '#ffffff', 0, 1.11, 0.235, 0.07, 0.055, 0.03, 10); },
  function (k) { kochmuetze(k, '#ffffff', '#eef2f7'); },
  function (k) { k.ring(F, '#ff5a4a', 0, 1.06, -0.005, 0.262, 0.036); k.ring(F, '#ffffff', 0, 1.062, -0.005, 0.27, 0.014); k.box(F, '#ff5a4a', 0.05, 0.98, -0.3, 0.06, 0.16, 0.02, 0.006, 0.4, 0, -0.35); k.box(F, '#d8402f', -0.03, 0.95, -0.3, 0.06, 0.17, 0.02, 0.006, 0.4, 0, 0.25); },
  function (k) { kappe(k, '#ffcf2e', 0.285, 1.0, 1.5); k.kug(F, '#ffcf2e', 0, 1.02, 0.17, 0.25, 0.025, 0.2, 16); [-0.09, 0, 0.09].forEach(function (x) { k.ring(F, '#f0b01a', x, 1.0, 0, 0.262 - Math.abs(x) * 0.4, 0.014, 0, PI, 16); }); k.kug(F, '#ffffff', 0, 1.13, 0.262, 0.05, 0.05, 0.02, 10); },
  function (k) { kappe(k, '#e23b32'); k.kug(F, '#b9261d', 0, 1.045, 0.24, 0.2, 0.026, 0.18, 14); k.kug(F, '#ffffff', 0, 1.13, 0.225, 0.085, 0.075, 0.035, 12); stern(k, '#e23b32', 0, 1.125, 0.252, 0.045, 0.012); },
  function (k) { kochmuetze(k, '#3a4152', '#ffc62e'); },
  function (k) { k.kug(F, '#39404f', 0, 1.02, -0.01, 0.262, 0.25, 0.26, 20, PI / 2); k.dreh(F, '#39404f', 0, 1.02, -0.01, [[0.24, 0], [0.33, 0.0], [0.375, 0.04], [0.36, 0.05], [0.32, 0.02], [0.24, 0.02]], 26); k.ring(F, '#e23b32', 0, 1.055, -0.01, 0.262, 0.024); },
  function (k) { kappe(k, '#8a5230', 0.276, 0.985, 1.5); [1, -1].forEach(function (s) { k.kug(F, '#8a5230', 0.25 * s, 0.9, -0.02, 0.05, 0.16, 0.1, 10); k.ring(F, SILBER, 0.1 * s, 1.1, 0.232, 0.075, 0.02, 0); k.kug(F, '#6fd0f0', 0.1 * s, 1.1, 0.228, 0.066, 0.066, 0.03, 12); }); k.ring(F, '#4a2c1a', 0, 1.1, -0.005, 0.262, 0.018); },
  function (k) { k.kug(F, '#23272f', 0, 1.02, -0.02, 0.25, 0.22, 0.24, 18, PI / 2); k.form(F, '#2d323c', [[-0.4, 0.02], [-0.2, -0.02], [0.2, -0.02], [0.4, 0.02], [0.27, 0.24], [0, 0.32], [-0.27, 0.24]], 0.03, 0, 1.05, 0.16, -0.18); k.form(F, '#23272f', [[-0.4, 0.02], [-0.2, -0.02], [0.2, -0.02], [0.4, 0.02], [0.27, 0.22], [0, 0.28], [-0.27, 0.22]], 0.03, 0, 1.05, -0.22, 0.2); k.kug(F, '#ffffff', 0, 1.21, 0.2, 0.06, 0.055, 0.03, 10); k.box(F, '#ffffff', 0, 1.13, 0.2, 0.07, 0.04, 0.03, 0.01); [1, -1].forEach(function (s) { k.kug(F, '#23272f', 0.022 * s, 1.215, 0.226, 0.015, 0.018, 0.01, 6); k.stab(F, '#ffffff', [0.1 * s, 1.08, 0.2], [-0.1 * s, 1.14, 0.2], 0.014); }); },
  function (k) { k.zyl(F, '#262b36', 0, 1.08, -0.01, 0.205, 0.225, 0.36, 24); k.dreh(F, '#262b36', 0, 1.07, -0.01, [[0.2, 0], [0.33, 0], [0.37, 0.045], [0.355, 0.055], [0.32, 0.022], [0.2, 0.022]], 26); k.zyl(F, '#a55be0', 0, 1.1, -0.01, 0.212, 0.214, 0.07, 24); },
  function (k) { k.kug(F, '#b9c3cf', 0, 0.99, -0.005, 0.282, 0.27, 0.278, 20, 1.5); k.ring(F, GOLDD, 0, 1.03, -0.005, 0.276, 0.03); k.ring(F, GOLDD, 0, 0.99, -0.005, 0.274, 0.022, 0, PI); [1, -1].forEach(function (s) { k.stab(F, '#fff3d6', [0.25 * s, 1.1, 0], [0.38 * s, 1.17, 0], 0.052); k.stab(F, '#fff3d6', [0.38 * s, 1.17, 0], [0.42 * s, 1.31, 0], 0.036); k.kug(F, '#f3dfae', 0.425 * s, 1.34, 0, 0.026, 0.055, 0.026, 8); k.kug(F, '#fff3d6', 0.38 * s, 1.17, 0, 0.045); }); },
  function (k) { k.zyl(F, GOLD, 0, 1.1, -0.01, 0.215, 0.235, 0.11, 24); k.ring(F, GOLDD, 0, 1.105, -0.01, 0.22, 0.02); for (var i = 0; i < 8; i++) { var a = i * PI / 4 + PI / 8; k.zyl(F, GOLD, cos(a) * 0.222, 1.19, sin(a) * 0.222 - 0.01, 0.075, 0.006, 0.16, 4); k.kug(F, i % 2 ? '#ff5a7a' : '#4fc3ff', cos(a) * 0.23, 1.355, sin(a) * 0.23 - 0.01, 0.03); k.kug(F, i % 2 ? '#4fc3ff' : '#ff5a7a', cos(a) * 0.238, 1.16, sin(a) * 0.238 - 0.01, 0.026); } k.kug(F, '#b32a4c', 0, 1.13, -0.01, 0.2, 0.17, 0.2, 14); },
  function (k) { k.kug(F, '#f3f6fa', 0, 0.96, -0.04, 0.335, 0.335, 0.32, 22); k.kug(F, '#ff9a2e', 0, 0.97, 0.07, 0.262, 0.215, 0.245, 20); k.ring(F, '#8d9bb0', 0, 0.665, -0.01, 0.23, 0.04); k.kug(F, '#ffd48a', -0.09, 1.06, 0.26, 0.07, 0.04, 0.035, 10); [1, -1].forEach(function (s) { k.zyl(F, '#e23b32', 0.33 * s, 0.93, -0.03, 0.07, 0.07, 0.05, 14, 0, PI / 2); }); k.stab(F, SILBER, [0.2, 1.2, -0.12], [0.24, 1.42, -0.14], 0.012); k.kug(F, '#e23b32', 0.24, 1.44, -0.14, 0.032); },
  function (k) { kochmuetze(k, GOLD, '#ffffff'); stern(k, '#ff5a7a', 0, 1.165, 0.2, 0.07, 0.02); k.ring(F, GOLDD, 0, 1.11, -0.01, 0.215, 0.018); k.ring(F, GOLDD, 0, 1.225, -0.01, 0.22, 0.016); },
  /* Löwenmähne: Zotteln rund ums Gesicht, Ohren, Stirnreif mit Stein */
  function (k) { var i, a, r; for (i = 0; i < 17; i++) { a = i / 17 * 2 * PI + 0.1; r = 0.31 + (i % 3) * 0.022; if (sin(a) > -0.86) k.eck(F, i % 2 ? '#8c4313' : '#a4541a', cos(a) * r, 0.965 + sin(a) * r, -0.1, 0.105, 0.105, 0.12, i + 1); } for (i = 0; i < 15; i++) { a = i / 15 * 2 * PI; if (sin(a) > -0.8) k.eck(F, i % 2 ? '#d98326' : '#eda23c', cos(a) * 0.262, 0.965 + sin(a) * 0.262, 0.02, 0.082, 0.082, 0.1, i + 30); } k.kug(F, '#b8651f', 0, 1.0, -0.05, 0.275, 0.262, 0.26, 18, 1.5); [1, -1].forEach(function (s) { k.kug(F, '#d98326', 0.2 * s, 1.27, 0.0, 0.082, 0.085, 0.045, 14); k.kug(F, '#ffe0b0', 0.2 * s, 1.265, 0.034, 0.05, 0.054, 0.022, 12); }); k.ring(F, GOLD, 0, 1.1, 0.005, 0.245, 0.02, PI / 2 - 0.12); k.eck(F, '#23d6c4', 0, 1.14, 0.25, 0.045, 0.055, 0.03, 3, 0); },
  /* Wolfshaube: Kapuze mit Schnauze, spitzen Ohren und eisblauen Augen */
  function (k) { k.kug(F, '#4a5262', 0, 0.985, -0.02, 0.292, 0.27, 0.28, 20, 1.5); k.kug(F, '#6b7585', 0, 1.17, 0.13, 0.17, 0.1, 0.13, 16); k.kug(F, '#c9d3de', 0, 1.13, 0.27, 0.085, 0.055, 0.12, 14); k.kug(F, '#7c8696', 0, 1.165, 0.25, 0.07, 0.045, 0.12, 14); k.kug(F, '#14171d', 0, 1.165, 0.375, 0.032, 0.026, 0.024, 10); [1, -1].forEach(function (s) { k.zyl(F, '#4a5262', 0.155 * s, 1.17, -0.02, 0.085, 0.004, 0.25, 10, -0.06, -0.16 * s); k.zyl(F, '#aab4c2', 0.152 * s, 1.185, 0.022, 0.05, 0.003, 0.18, 8, 0.02, -0.16 * s); k.kug(F, '#14171d', 0.078 * s, 1.215, 0.215, 0.04, 0.026, 0.02, 10); k.kug(F, '#8ff0ff', 0.078 * s, 1.216, 0.23, 0.026, 0.018, 0.014, 10); [0, 1, 2].forEach(function (i) { k.eck(F, i % 2 ? '#c9d3de' : '#7c8696', (0.272 - i * 0.012) * s, 0.96 - i * 0.085, 0.015, 0.05, 0.085, 0.085, i + 5 + s); }); k.zyl(F, '#ffffff', 0.05 * s, 1.045, 0.31, 0.003, 0.014, 0.05, 6); }); k.eck(F, '#39404f', 0, 1.26, -0.12, 0.08, 0.07, 0.15, 8); }
];
/* ---------- Kleidung (auf dem Bohnen-Bauch) ---------- */
function huelle(k, f, dr, von, bis) { var P = [[0.13, 0.135], [0.215, 0.18], [0.25, 0.28], [0.245, 0.42], [0.21, 0.56], [0.15, 0.66], [0.1, 0.7]], l = [], i; for (i = 0; i < P.length; i++) if (P[i][1] >= (von || 0) && P[i][1] <= (bis || 1)) l.push([P[i][0] + dr, P[i][1]]); k.dreh(F, f, 0, 0, 0, l, 20); }
function schuerze(k, f, dr, bis) { k.dreh(F, f, 0, 0, 0, [[0.205 + dr, 0.16], [0.263 + dr, 0.27], [0.26 + dr, 0.42], [0.228 + dr, bis || 0.55]], 14, -1.1, 2.2); }
function band(k, f, y, r) { k.ring(F, f, 0, y, 0, r, 0.018); }
function knoepfe(k, f, n, x) { for (var i = 0; i < n; i++) { var y = 0.56 - i * 0.1, r = [0.215, 0.24, 0.252, 0.25, 0.23][i]; k.kug(F, f, x || 0, y, r, 0.02, 0.02, 0.014, 8); } }
function umhang(k, f, innen, saum) { k.dreh(F, f, 0, 0, 0, [[0.38, 0.06], [0.34, 0.25], [0.27, 0.5], [0.19, 0.69]], 16, PI * 0.42, PI * 1.16); k.dreh(F, innen, 0, 0, 0, [[0.365, 0.062], [0.325, 0.25], [0.255, 0.5], [0.18, 0.685]], 16, PI * 0.42, PI * 1.16); if (saum) k.dreh(F, saum, 0, 0, 0, [[0.4, 0.04], [0.385, 0.1]], 18, PI * 0.42, PI * 1.16); }
G.kleid = [
  function (k) { schuerze(k, '#ffffff', 0.004); band(k, '#e6ebf2', 0.42, 0.254); k.box(F, '#e6ebf2', 0, 0.26, 0.262, 0.16, 0.08, 0.016, 0.005); },
  function (k) { schuerze(k, '#4fae5a', 0.004); band(k, '#3c8a46', 0.42, 0.254); k.box(F, '#3c8a46', 0, 0.26, 0.262, 0.16, 0.08, 0.016, 0.005); },
  function (k) { k.ring(F, '#e23b32', 0, 0.665, 0, 0.165, 0.045); k.form(F, '#e23b32', [[-0.13, 0.08], [0.13, 0.08], [0, -0.13]], 0.02, 0, 0.58, 0.19, -0.35); k.kug(F, '#b9261d', 0, 0.655, 0.195, 0.045, 0.04, 0.03, 10); },
  function (k) { schuerze(k, '#ffffff', 0.004); for (var i = 0; i < 5; i++) for (var j = 0; j < 5; j++) if ((i + j) % 2) { var a = (i - 2) * 0.34, y = 0.21 + j * 0.075; k.box(F, '#e23b32', sin(a) * 0.262, y, cos(a) * 0.262, 0.09, 0.074, 0.012, 0, 0, a); } band(k, '#e23b32', 0.42, 0.256); },
  function (k) { [1, -1].forEach(function (s) { k.form(F, '#e23b32', [[0, -0.03], [0.13 * s, -0.075], [0.13 * s, 0.075], [0, 0.03]], 0.05, 0, 0.625, 0.17); }); k.kug(F, '#b9261d', 0, 0.625, 0.205, 0.035, 0.038, 0.03, 10); k.ring(F, '#ffffff', 0, 0.665, 0, 0.15, 0.025); knoepfe(k, '#2c3350', 3); },
  function (k) { huelle(k, '#5b7fd6', 0.018, 0.16); k.ring(F, '#4766b5', 0, 0.68, -0.03, 0.175, 0.055); k.kug(F, '#4766b5', 0, 0.64, -0.2, 0.17, 0.13, 0.09, 12); k.box(F, '#4766b5', 0, 0.25, 0.245, 0.24, 0.12, 0.05, 0.02); [1, -1].forEach(function (s) { k.stab(F, '#ffffff', [0.05 * s, 0.63, 0.2], [0.06 * s, 0.48, 0.262], 0.01); }); },
  function (k) { schuerze(k, '#9a5a30', 0.008, 0.6); band(k, '#5e3419', 0.42, 0.262); k.box(F, '#7a4422', 0, 0.24, 0.268, 0.2, 0.1, 0.02, 0.006); k.kug(F, GOLD, 0.09, 0.345, 0.275, 0.013); k.kug(F, GOLD, -0.09, 0.345, 0.275, 0.013); k.kug(F, SILBER, 0, 0.42, 0.28, 0.035, 0.03, 0.012, 8); },
  function (k) { huelle(k, '#ffffff', 0.016, 0.16); knoepfe(k, '#2c3350', 4, 0.06); knoepfe(k, '#2c3350', 4, -0.06); k.ring(F, '#e23b32', 0, 0.675, 0, 0.145, 0.03); },
  function (k) { huelle(k, '#e23b32', 0.016, 0.16); k.ring(F, '#ffffff', 0, 0.685, 0, 0.125, 0.022); k.box(F, '#ffffff', -0.045, 0.34, 0.262, 0.04, 0.2, 0.014, 0, 0, 0); k.ring(F, '#ffffff', 0.055, 0.44, 0.255, 0.045, 0.017, 0, 2 * PI, 16); band(k, '#ffffff', 0.2, 0.246); },
  function (k) { huelle(k, '#fbfbfb', 0.018, 0.16); [1, -1].forEach(function (s) { k.stab(F, '#dfe6ef', [0.12 * s, 0.66, 0.1], [-0.05 * s, 0.42, 0.27], 0.024); }); band(k, '#23272f', 0.38, 0.266); k.box(F, '#23272f', 0.03, 0.25, 0.27, 0.035, 0.14, 0.016, 0, 0, 0, 0.2); k.box(F, '#23272f', -0.03, 0.25, 0.27, 0.035, 0.14, 0.016, 0, 0, 0, -0.2); },
  function (k) { huelle(k, '#262b36', 0.018, 0.16); k.form(F, '#ffffff', [[-0.09, 0.2], [0.09, 0.2], [0, -0.12]], 0.02, 0, 0.45, 0.235, -0.12); [1, -1].forEach(function (s) { k.form(F, '#2c3350', [[0, -0.02], [0.08 * s, -0.05], [0.08 * s, 0.05], [0, 0.02]], 0.04, 0, 0.61, 0.21); }); k.kug(F, '#e23b32', 0.14, 0.52, 0.2, 0.035); k.kug(F, GOLD, 0, 0.3, 0.275, 0.016); },
  function (k) { huelle(k, '#23384f', 0.016, 0.14); k.ring(F, '#ffcf2e', 0, 0.42, 0, 0.262, 0.02); k.box(F, '#ffcf2e', 0, 0.2, 0.262, 0.05, 0.42, 0.012, 0); [1, -1].forEach(function (s) { k.zyl(F, '#ffcf2e', 0.09 * s, 0.24, -0.3, 0.075, 0.075, 0.36, 14); k.kug(F, SILBER, 0.09 * s, 0.6, -0.3, 0.075, 0.05, 0.075, 10); }); },
  function (k) { umhang(k, '#b3203c', '#8c142c', '#ffffff'); k.ring(F, '#ffffff', 0, 0.675, 0, 0.185, 0.055); for (var i = 0; i < 9; i++) k.kug(F, '#2c3350', sin(i * 0.7) * 0.2, 0.7, cos(i * 0.7) * 0.2, 0.016); k.kug(F, GOLD, 0, 0.63, 0.23, 0.045, 0.045, 0.025, 10); },
  function (k) { huelle(k, '#f3f6fa', 0.03, 0.14); k.ring(F, '#8d9bb0', 0, 0.69, 0, 0.17, 0.035); k.box(F, '#5f9ad8', 0, 0.34, 0.262, 0.2, 0.14, 0.05, 0.015); k.kug(F, '#ff5a4a', -0.05, 0.42, 0.315, 0.018); k.kug(F, '#ffc933', 0, 0.42, 0.315, 0.018); k.kug(F, '#6fd05a', 0.05, 0.42, 0.315, 0.018); k.box(F, '#dfe6ef', 0, 0.22, -0.32, 0.36, 0.4, 0.15, 0.04); band(k, '#ff9a2e', 0.2, 0.262); },
  function (k) { umhang(k, GOLD, '#ff8a3a', '#fff3c4'); k.ring(F, '#fff3c4', 0, 0.675, 0, 0.18, 0.04); stern(k, '#ff5a7a', 0, 0.62, 0.2, 0.065, 0.025); stern(k, '#fff3c4', 0, 0.36, -0.36, 0.12, 0.02, 0, PI); },
  /* Löwenmantel: Türkis und Gold, Kragen aus Mähne, Sonne auf dem Rücken */
  function (k) { umhang(k, '#12a89c', '#0b6e67', GOLD); for (var i = 0; i < 13; i++) { var a = i / 13 * 2 * PI; k.eck(F, i % 2 ? '#b8651f' : '#eda23c', sin(a) * 0.2, 0.665, cos(a) * 0.2, 0.072, 0.062, 0.072, i + 2); } sonne(k, 0, 0.4, -0.335, 0.075, PI); k.kug(F, GOLD, 0, 0.585, 0.25, 0.055, 0.055, 0.025, 14); k.eck(F, '#23d6c4', 0, 0.585, 0.275, 0.032, 0.036, 0.018, 3, 0); [1, -1].forEach(function (s) { k.stab(F, GOLD, [0.045 * s, 0.6, 0.25], [0.17 * s, 0.645, 0.16], 0.01, 6); }); },
  /* Wolfsmantel: Nachtblau mit Silber und Glutrot, dicker Pelz, Mond auf dem Rücken */
  function (k) { umhang(k, '#2a3250', '#a3281a', '#c9d3de'); for (var i = 0; i < 14; i++) { var a = i / 14 * 2 * PI; k.eck(F, ['#4a5262', '#aab4c2', '#6b7585'][i % 3], sin(a) * 0.205, 0.665, cos(a) * 0.205, 0.08, 0.078, 0.08, i + 3); } mond(k, '#eaf6ff', 0.015, 0.42, -0.345, 0.115, 0.02, 0, PI); k.ring(F, SILBER, 0, 0.58, 0.255, 0.045, 0.012, 0, 2 * PI, 18); k.kug(F, '#8ff0ff', 0, 0.58, 0.255, 0.034, 0.034, 0.02, 12); [1, -1].forEach(function (s) { k.stab(F, SILBER, [0.045 * s, 0.59, 0.25], [0.17 * s, 0.64, 0.16], 0.01, 6); }); }
];
/* ---------- Werkzeug (Griff nach unten, rund 0,6 hoch) ---------- */
function griff(k, f, h, r) { k.zyl(F, f, 0, 0, 0, r || 0.028, r ? r * 0.85 : 0.024, h, 10); k.kug(F, f, 0, 0.01, 0, (r || 0.028) * 1.1); }
G.werk = [
  function (k) { griff(k, HOLZ, 0.42); k.kug(F, HOLZ, 0, 0.5, 0, 0.09, 0.13, 0.035, 14); k.kug(F, HOLZD, 0, 0.51, 0.025, 0.06, 0.09, 0.018, 12); },
  function (k) { griff(k, SILBER, 0.5, 0.02); k.kug(F, SILBER, 0, 0.56, 0.07, 0.12, 0.1, 0.12, 16); k.kug(F, '#c9412b', 0, 0.6, 0.075, 0.1, 0.05, 0.1, 14); k.zyl(F, '#e23b32', 0, 0, 0, 0.03, 0.03, 0.16, 10); },
  function (k) { griff(k, DUNKEL, 0.26); k.zyl(F, SILBER, 0, 0.26, 0, 0.012, 0.012, 0.16, 8); k.box(F, SILBER, 0, 0.42, 0, 0.18, 0.2, 0.018, 0.008); [-0.045, 0, 0.045].forEach(function (x) { k.box(F, '#6b7a94', x, 0.46, 0.006, 0.018, 0.12, 0.014, 0); }); },
  function (k) { k.dreh(F, SILBER, 0, 0, 0, [[0.17, 0], [0.09, 0.38]], 4, PI / 4); for (var i = 0; i < 12; i++) k.kug(F, '#7d8a9b', -0.06 + (i % 3) * 0.06, 0.08 + ((i / 3) | 0) * 0.075, 0.115 - ((i / 3) | 0) * 0.011, 0.014, 0.014, 0.008, 6); k.ring(F, '#e23b32', 0, 0.38, 0, 0.09, 0.02, 0, PI); k.box(F, '#e23b32', 0, 0.37, 0, 0.15, 0.03, 0.15, 0.01); },
  function (k) { k.dreh(F, '#e23b32', 0, 0, 0, [[0, 0], [0.12, 0], [0.13, 0.05], [0.12, 0.3], [0.05, 0.4], [0.045, 0.42], [0, 0.42]], 18); k.zyl(F, '#ffffff', 0, 0.42, 0, 0.055, 0.02, 0.13, 12); k.zyl(F, '#ffffff', 0, 0.13, 0, 0.1315, 0.13, 0.12, 18); k.kug(F, '#e23b32', 0, 0.19, 0.125, 0.035, 0.035, 0.012, 10); },
  function (k) { [1, -1].forEach(function (s) { k.stab(F, SILBER, [0, 0.03, 0], [0.09 * s, 0.4, 0], 0.017); k.stab(F, SILBER, [0.09 * s, 0.4, 0], [0.035 * s, 0.6, 0], 0.017); k.kug(F, SILBER, 0.032 * s, 0.61, 0, 0.03, 0.05, 0.04, 8); }); k.kug(F, '#6b7a94', 0, 0.03, 0, 0.035); k.kug(F, '#e2553a', 0, 0.62, 0, 0.05, 0.035, 0.07, 10); },
  function (k) { k.zyl(F, HOLZ, 0, 0.13, 0, 0.082, 0.082, 0.38, 18); k.zyl(F, HOLZD, 0, 0, 0, 0.022, 0.03, 0.13, 10); k.zyl(F, HOLZD, 0, 0.51, 0, 0.03, 0.022, 0.13, 10); k.ring(F, HOLZD, 0, 0.16, 0, 0.082, 0.007); k.ring(F, HOLZD, 0, 0.48, 0, 0.082, 0.007); },
  function (k) { k.zyl(F, '#3d8be0', 0, 0, 0, 0.1, 0.1, 0.26, 18); k.kug(F, '#3d8be0', 0, 0.26, 0, 0.1, 0.05, 0.1, 14); k.stab(F, SILBER, [0, 0.28, 0], [0, 0.38, 0], 0.03); k.stab(F, SILBER, [0, 0.37, 0], [0.16, 0.42, 0], 0.026); k.dreh(F, '#ff9a2e', 0, 0, 0, [[0, 0], [0.001, 0]], 3); k.stab(F, '#ff9a2e', [0.16, 0.42, 0], [0.3, 0.465, 0], 0.042, 10); k.kug(F, '#fff3a8', 0.27, 0.455, 0, 0.055, 0.035, 0.035, 10); k.kug(F, '#ff7a3a', 0.35, 0.48, 0, 0.07, 0.03, 0.03, 10); },
  function (k) { griff(k, '#e23b32', 0.26, 0.032); k.zyl(F, SILBER, 0, 0.26, 0, 0.016, 0.016, 0.1, 8); k.zyl(F, SILBER, 0, 0.36, 0, 0.15, 0.15, 0.016, 28, PI / 2); k.zyl(F, '#6b7a94', 0, 0.35, 0, 0.035, 0.035, 0.045, 12, PI / 2); },
  function (k) { k.box(F, '#b3203c', 0, 0, 0, 0.36, 0.46, 0.11, 0.02); k.box(F, '#fff6e0', 0.02, 0.02, 0, 0.35, 0.42, 0.085, 0); k.box(F, '#8c142c', -0.17, 0, 0, 0.03, 0.46, 0.115, 0.01); k.box(F, '#b3203c', 0.0, 0, 0.05, 0.36, 0.46, 0.02, 0.008); k.kug(F, '#ffffff', 0.02, 0.28, 0.062, 0.085, 0.06, 0.02, 12); k.box(F, '#ffffff', 0.02, 0.18, 0.06, 0.11, 0.07, 0.02, 0.006); k.box(F, GOLD, 0.02, 0.09, 0.06, 0.2, 0.025, 0.012, 0); },
  function (k) { k.dreh(F, HOLZD, 0, 0, 0, [[0, 0], [0.1, 0], [0.11, 0.04], [0.07, 0.14], [0.085, 0.22], [0.06, 0.32], [0.075, 0.38], [0, 0.4]], 18); k.dreh(F, '#6b3f1e', 0, 0.39, 0, [[0.07, 0], [0.09, 0.06], [0.05, 0.13], [0, 0.14]], 18); k.kug(F, SILBER, 0, 0.555, 0, 0.032); k.ring(F, GOLD, 0, 0.385, 0, 0.073, 0.01); },
  function (k) { k.dreh(F, '#46536b', 0, 0, 0, [[0, 0], [0.15, 0], [0.14, 0.13], [0.1, 0.17], [0, 0.17]], 18); k.dreh(F, '#a7e3f2', 0, 0.17, 0, [[0.095, 0], [0.15, 0.32], [0.14, 0.32], [0.085, 0.01]], 18); k.zyl(F, '#f2709c', 0, 0.18, 0, 0.09, 0.132, 0.2, 18); k.zyl(F, '#46536b', 0, 0.49, 0, 0.15, 0.13, 0.045, 18); k.kug(F, '#ff5a4a', 0, 0.08, 0.142, 0.03, 0.03, 0.015, 10); k.ring(F, '#a7e3f2', 0.15, 0.35, 0, 0.07, 0.016, 0); },
  function (k) { k.zyl(F, GOLD, 0, 0, 0, 0.026, 0.026, 0.46, 12); k.kug(F, GOLDD, 0, 0.0, 0, 0.045); k.ring(F, GOLDD, 0, 0.15, 0, 0.03, 0.012); k.ring(F, GOLDD, 0, 0.36, 0, 0.03, 0.012); k.kug(F, GOLD, 0, 0.47, 0, 0.06, 0.03, 0.06); k.kug(F, '#a55be0', 0, 0.57, 0, 0.09); for (var i = 0; i < 4; i++) { var a = i * PI / 2; k.stab(F, GOLD, [cos(a) * 0.05, 0.47, sin(a) * 0.05], [cos(a) * 0.1, 0.57, sin(a) * 0.1], 0.013); k.stab(F, GOLD, [cos(a) * 0.1, 0.57, sin(a) * 0.1], [0, 0.68, 0], 0.013); } k.kug(F, GOLDD, 0, 0.69, 0, 0.028); },
  function (k) { k.box(F, '#46536b', 0, 0, 0, 0.42, 0.2, 0.28, 0.04); k.box(F, '#23272f', 0, 0.2, 0, 0.38, 0.02, 0.24, 0.006); [-0.1, 0, 0.1].forEach(function (x) { k.box(F, '#ff3b6a', x, 0.215, 0, 0.022, 0.014, 0.22, 0); }); k.stab(F, SILBER, [-0.17, 0.2, -0.1], [-0.17, 0.46, -0.1], 0.02); k.box(F, '#dfe6ef', -0.07, 0.42, -0.08, 0.26, 0.09, 0.12, 0.03); k.stab(F, '#ff3b6a', [0.02, 0.42, -0.04], [0.02, 0.22, 0.02], 0.014); k.kug(F, '#6fd05a', 0.13, 0.1, 0.142, 0.022); k.kug(F, '#ffc933', 0.06, 0.1, 0.142, 0.022); },
  function (k) { k.dreh(F, GOLD, 0, 0.44, 0, [[0, 0], [0.17, 0], [0.22, 0.07], [0.205, 0.07], [0.16, 0.018], [0, 0.018]], 26); k.box(F, GOLDD, 0, 0.485, 0.35, 0.05, 0.03, 0.28, 0.012); k.kug(F, '#ffffff', 0.01, 0.468, 0, 0.12, 0.012, 0.11, 14); k.kug(F, '#ff9a2e', 0.03, 0.475, 0.01, 0.045, 0.03, 0.045, 12); stern(k, '#fff3c4', -0.12, 0.62, -0.1, 0.05, 0.02); stern(k, '#fff3c4', 0.16, 0.66, -0.05, 0.04, 0.02); },
  /* Sonnenkelle */
  function (k) { griff(k, '#0f8f86', 0.16, 0.034); k.zyl(F, GOLD, 0, 0.15, 0, 0.022, 0.022, 0.24, 12); [0.02, 0.155].forEach(function (y) { k.ring(F, GOLDD, 0, y, 0, 0.036, 0.012); }); sonne(k, 0, 0.53, 0, 0.15, 0); k.kug(F, '#fff3c4', 0, 0.53, 0.035, 0.1, 0.1, 0.035, 18); k.eck(F, '#23d6c4', 0, 0.34, 0.02, 0.036, 0.045, 0.03, 3, 0); },
  /* Mondbeil: Hackbeil mit einer Klinge wie ein Halbmond */
  function (k) { griff(k, '#2a3250', 0.5, 0.03); [0.03, 0.2, 0.36].forEach(function (y) { k.ring(F, SILBER, 0, y, 0, 0.036, 0.011); }); mond(k, '#eaf6ff', 0.07, 0.52, -0.02, 0.235, 0.04, 0, PI); mond(k, '#9db4cc', 0.055, 0.52, -0.028, 0.2, 0.056, 0, PI); k.kug(F, '#4a5262', 0, 0.52, 0, 0.05, 0.075, 0.05, 12); k.kug(F, '#8ff0ff', 0, 0.52, 0.045, 0.028, 0.038, 0.018, 12); k.zyl(F, SILBER, 0, 0.58, 0, 0.026, 0.003, 0.12, 10); }
];
/* ---------- Schuhe: ein Schuh, Fuß-Mitte wie beim Flitzer (0/0,05/0,03), wird zweimal gezeigt ---------- */
function schuh(k, f, sohle, hoch, auf) { auf = auf || 0; k.kug(F, f, 0, 0.055 + auf, 0.035, 0.092, 0.07, 0.135, 14); k.kug(F, sohle, 0, 0.018 + auf, 0.035, 0.096, 0.022, 0.142, 14); if (hoch) k.zyl(F, f, 0, 0.05, -0.03, 0.078, 0.08, hoch, 14); }
G.schuh = [
  function (k) { k.kug(F, '#3aa0a8', 0, 0.018, 0.035, 0.096, 0.025, 0.145, 14); k.ring(F, '#ff7a5c', 0, 0.03, 0.06, 0.07, 0.022, 0, PI, 12); },
  function (k) { schuh(k, '#ffcf2e', '#e0a512', 0.16); k.ring(F, '#fff0b0', 0, 0.205, -0.03, 0.08, 0.014); },
  function (k) { schuh(k, '#9a86d8', '#6d5ab0'); k.ring(F, '#ffffff', 0, 0.1, -0.03, 0.066, 0.026); k.kug(F, '#ffffff', 0, 0.12, 0.1, 0.03); },
  function (k) { schuh(k, '#3d8be0', '#ffffff'); [1, -1].forEach(function (s) { k.stab(F, '#ffffff', [0.086 * s, 0.04, 0.06], [0.07 * s, 0.1, 0.0], 0.012); }); k.ring(F, '#2f6fbd', 0, 0.105, -0.03, 0.058, 0.02); },
  function (k) { schuh(k, '#a0683a', '#4a2c1a', 0.1); k.ring(F, '#e23b32', 0, 0.15, -0.03, 0.078, 0.018); [0.09, 0.12].forEach(function (y, i) { k.box(F, '#e23b32', 0, y, 0.075 - i * 0.03, 0.07, 0.012, 0.012, 0); }); },
  function (k) { k.kug(F, '#6fbf4a', 0, 0.06, 0.035, 0.094, 0.07, 0.14, 14); k.kug(F, '#4b8f2e', 0, 0.02, 0.035, 0.1, 0.03, 0.15, 14); [0, 1, 2, 3, 4].forEach(function (i) { k.kug(F, '#4b8f2e', (i % 2 ? 0.03 : -0.03), 0.124 - (i % 3) * 0.006, 0.05 + ((i / 2) | 0) * 0.035, 0.012); }); },
  function (k) { schuh(k, '#23272f', '#ffffff'); [1, -1].forEach(function (s) { k.stab(F, '#6fd05a', [0.088 * s, 0.035, 0.08], [0.072 * s, 0.1, 0.0], 0.013); [0.1, 0, -0.05].forEach(function (z) { k.zyl(F, '#ff7a3a', 0.05 * s, -0.025, z, 0.012, 0.018, 0.03, 8); }); }); },
  function (k) { schuh(k, '#d8203a', '#23272f'); k.zyl(F, '#23272f', 0, -0.02, -0.06, 0.05, 0.055, 0.05, 12); k.ring(F, '#ff8fa0', 0, 0.1, -0.03, 0.06, 0.016); k.kug(F, '#ffe08a', 0, 0.105, 0.09, 0.02); },
  function (k) { schuh(k, '#b5703a', '#5e3419', 0.2); k.kug(F, '#b5703a', 0, 0.05, 0.16, 0.045, 0.035, 0.06, 10); stern(k, GOLD, 0, 0.17, 0.047, 0.045, 0.012); k.ring(F, GOLDD, 0, 0.245, -0.03, 0.08, 0.014); },
  function (k) { schuh(k, '#ff7a5c', '#ffffff', 0.12); k.box(F, DUNKEL, 0, -0.015, 0.03, 0.05, 0.03, 0.26, 0.006); [-0.075, 0, 0.075, 0.14].forEach(function (z) { k.zyl(F, '#6fe0d0', 0, -0.06, z, 0.034, 0.034, 0.03, 12, 0, PI / 2); }); },
  function (k) { schuh(k, '#eaf3fb', '#b7c8da', 0.13); k.box(F, SILBER, 0, -0.045, 0.035, 0.016, 0.05, 0.32, 0.004); k.box(F, SILBER, 0, -0.02, 0.11, 0.03, 0.03, 0.03, 0); k.box(F, SILBER, 0, -0.02, -0.04, 0.03, 0.03, 0.03, 0); k.ring(F, '#6fb8ff', 0, 0.18, -0.03, 0.08, 0.02); },
  function (k) { schuh(k, '#a55be0', '#ffd34d', 0, 0.1); for (var i = 0; i < 4; i++) k.ring(F, SILBER, 0, 0.015 + i * 0.028, 0.02, 0.055, 0.012); k.zyl(F, '#ffd34d', 0, -0.01, 0.02, 0.08, 0.08, 0.018, 14); },
  function (k) { schuh(k, '#ffffff', GOLD, 0.08); [1, -1].forEach(function (s) { [0, 1, 2].forEach(function (i) { k.kug(F, i ? '#e6f2ff' : '#ffffff', (0.1 + i * 0.03) * s, 0.12 + i * 0.045, -0.06 - i * 0.045, 0.02, 0.03, 0.09 - i * 0.015, 10); }); }); k.ring(F, GOLD, 0, 0.13, -0.03, 0.08, 0.014); },
  function (k) { schuh(k, '#e23b32', '#8d9bb0', 0.17); k.kug(F, '#ffffff', 0, 0.06, 0.13, 0.06, 0.05, 0.05, 10); [1, -1].forEach(function (s) { k.zyl(F, SILBER, 0.105 * s, 0.03, -0.05, 0.034, 0.028, 0.12, 12); k.kug(F, '#ffd34d', 0.105 * s, 0.16, -0.05, 0.028, 0.045, 0.028, 10); k.zyl(F, '#ff9a2e', 0.105 * s, -0.06, -0.05, 0.004, 0.03, 0.09, 10); }); },
  function (k) { k.kug(F, GOLDD, 0, 0.02, 0.035, 0.1, 0.026, 0.15, 14); [0.1, 0.03].forEach(function (z) { k.ring(F, GOLD, 0, 0.03, z, 0.075, 0.018, 0, PI, 14); }); k.ring(F, GOLD, 0, 0.12, -0.05, 0.07, 0.015); k.ring(F, GOLD, 0, 0.17, -0.05, 0.072, 0.015); [1, -1].forEach(function (s) { k.kug(F, '#fff3c4', 0.11 * s, 0.15, -0.09, 0.018, 0.035, 0.085, 10); k.kug(F, '#fff3c4', 0.125 * s, 0.2, -0.12, 0.015, 0.03, 0.07, 10); }); k.kug(F, '#ff5a7a', 0, 0.115, 0.1, 0.024); },
  function (k) { pfote(k, '#e39a35', '#ffd9a0', '#fffdf6', '#a4541a'); k.ring(F, GOLD, 0, 0.115, -0.045, 0.082, 0.016); k.eck(F, '#23d6c4', 0, 0.125, 0.04, 0.026, 0.026, 0.02, 3, 0); },
  function (k) { pfote(k, '#5a6474', '#aab4c2', '#c8f6ff', '#39404f'); k.ring(F, SILBER, 0, 0.115, -0.045, 0.082, 0.014); k.kug(F, '#8ff0ff', 0, 0.125, 0.04, 0.02, 0.02, 0.014, 10); }
];
/* ---------- Glücksbringer ---------- */
G.gluck = [
  function (k) { for (var i = 0; i < 4; i++) { var a = i * PI / 2 + PI / 4; k.kug(F, i % 2 ? '#4fae3e' : '#64c14f', cos(a) * 0.13, 0.36 + sin(a) * 0.13, 0, 0.115, 0.115, 0.035, 14); } k.stab(F, '#3c8a2e', [0, 0.36, 0], [0.06, 0, 0], 0.018); k.kug(F, '#b6ec9a', 0, 0.36, 0.03, 0.035, 0.035, 0.02, 8); },
  function (k) { k.bei(0, 0.1, 0); k.ring(F, '#8d9bb0', 0, 0.2, 0, 0.17, 0.045, 0, PI, 20); k.bei(); [1, -1].forEach(function (s) { k.stab(F, '#8d9bb0', [0.17 * s, 0.3, 0], [0.11 * s, 0.03, 0], 0.045, 10); [0.12, 0.24, 0.36].forEach(function (y) { k.kug(F, '#46536b', (y < 0.2 ? 0.13 : y < 0.3 ? 0.155 : 0.155) * s, y, 0.042, 0.016, 0.016, 0.01, 6); }); }); },
  function (k) { k.zyl(F, '#d08a4a', 0, 0.03, 0, 0.19, 0.19, 0.05, 28, PI / 2 - 0.25); k.ring(F, '#a8622a', 0, 0.055, 0, 0.17, 0.014, -0.25, 2 * PI, 26); k.box(F, '#8a4c1c', 0, -0.04, 0.032, 0.045, 0.19, 0.02, 0, -0.25); },
  function (k) { k.dreh(F, '#fff3dc', 0, 0, 0, [[0, 0], [0.09, 0], [0.1, 0.05], [0.065, 0.14], [0.06, 0.24], [0, 0.24]], 18); k.ring(F, '#ffffff', 0, 0.19, 0, 0.07, 0.018); k.kug(F, '#e23b32', 0, 0.22, 0, 0.2, 0.17, 0.2, 22, PI / 2); k.kug(F, '#ffe6d0', 0, 0.22, 0, 0.19, 0.015, 0.19, 18); [[0, 0.17, 0], [0.11, 0.13, 0.06], [-0.1, 0.13, 0.08], [0.02, 0.11, 0.15], [-0.05, 0.13, -0.12], [0.14, 0.07, -0.07], [-0.16, 0.07, -0.02], [0.13, 0.06, 0.13], [-0.09, 0.05, 0.165]].forEach(function (p) { k.kug(F, '#ffffff', p[0], 0.22 + p[1], p[2], 0.03, 0.02, 0.03, 8); }); },
  function (k) { k.dreh(F, '#23272f', 0, 0, 0, [[0, 0], [0.1, 0.0], [0.11, 0.1], [0.08, 0.26], [0, 0.28]], 16); k.kug(F, '#f3c6a0', 0, 0.35, 0, 0.09); k.zyl(F, '#23272f', 0, 0.42, 0, 0.075, 0.08, 0.13, 16); k.zyl(F, '#23272f', 0, 0.415, 0, 0.115, 0.115, 0.014, 18); k.stab(F, HOLZD, [0.15, 0.0, 0.02], [0.15, 0.46, 0.02], 0.012); k.kug(F, '#46536b', 0.15, 0.5, 0.02, 0.05, 0.06, 0.05, 10); [0, 1].forEach(function (i) { k.kug(F, GOLD, 0, 0.09 + i * 0.08, 0.105 - i * 0.012, 0.014); k.kug(F, '#1f1a1c', 0.03 * (i ? 1 : -1), 0.365, 0.082, 0.011); }); },
  function (k) { k.kug(F, '#e23b32', 0, 0.03, 0, 0.19, 0.17, 0.22, 20, PI / 2); k.box(F, '#23272f', 0, 0.11, 0, 0.012, 0.09, 0.38, 0); k.kug(F, '#23272f', 0, 0.07, 0.2, 0.1, 0.085, 0.07, 14); [[0.09, 0.14, 0.06], [-0.09, 0.14, 0.06], [0.1, 0.13, -0.09], [-0.1, 0.13, -0.09], [0.15, 0.08, 0], [-0.15, 0.08, 0]].forEach(function (p) { k.kug(F, '#23272f', p[0], p[1] + 0.015, p[2], 0.034, 0.026, 0.034, 8); }); [1, -1].forEach(function (s) { k.kug(F, '#ffffff', 0.045 * s, 0.1, 0.25, 0.022); k.stab(F, '#23272f', [0.03 * s, 0.14, 0.22], [0.08 * s, 0.24, 0.27], 0.008); k.kug(F, '#23272f', 0.08 * s, 0.245, 0.27, 0.016); }); k.kug(F, '#23272f', 0, 0.03, 0, 0.18, 0.03, 0.21, 14); },
  function (k) { k.kug(F, '#ff9fb0', 0, 0.2, 0, 0.17, 0.15, 0.2, 18); k.kug(F, '#ffb3c0', 0, 0.27, 0.17, 0.125, 0.12, 0.11, 16); k.zyl(F, '#ff8296', 0, 0.21, 0.26, 0.05, 0.05, 0.05, 14, PI / 2); [1, -1].forEach(function (s) { k.kug(F, '#8c3a48', 0.018 * s, 0.235, 0.29, 0.01); k.kug(F, '#1f1a1c', 0.055 * s, 0.31, 0.262, 0.016); k.kug(F, '#ff8296', 0.085 * s, 0.385, 0.16, 0.04, 0.05, 0.02, 8); [0.1, -0.1].forEach(function (z) { k.zyl(F, '#ff8296', 0.09 * s, 0, z, 0.035, 0.04, 0.1, 10); }); }); k.kug(F, '#4fae3e', 0, 0.26, 0.31, 0.04, 0.02, 0.02, 8); k.ring(F, '#ff8296', 0, 0.24, -0.21, 0.025, 0.01, 0); },
  function (k) { k.zyl(F, GOLD, 0, 0.03, 0, 0.2, 0.2, 0.06, 30, PI / 2 - 0.25); k.ring(F, '#fff0a8', 0, 0.06, 0, 0.175, 0.018, -0.25, 2 * PI, 28); stern(k, '#fff0a8', 0, 0.065, 0.025, 0.11, 0.02, -0.25); },
  function (k) { k.ring(F, HOLZD, 0, 0.42, 0, 0.17, 0.022, 0, 2 * PI, 26); for (var i = 0; i < 8; i++) { var a = i * PI / 4, b = a + PI * 0.75; k.stab(F, '#dff0ff', [cos(a) * 0.165, 0.42 + sin(a) * 0.165, 0], [cos(b) * 0.165, 0.42 + sin(b) * 0.165, 0], 0.005, 5); } k.kug(F, '#4fc3ff', 0, 0.42, 0, 0.03); [-0.11, 0, 0.11].forEach(function (x, i) { var y = i === 1 ? 0.25 : 0.29; k.stab(F, HOLZD, [x, y, 0], [x, y - 0.08, 0], 0.006, 5); k.kug(F, ['#ff5a4a', '#ffc933', '#ff5a4a'][i], x, y - 0.08, 0, 0.018); k.kug(F, ['#8fd3ff', '#ffffff', '#8fd3ff'][i], x, y - 0.17, 0, 0.03, 0.085, 0.01, 10); }); },
  function (k) { k.kug(F, '#fffaf0', 0, 0.16, 0, 0.16, 0.17, 0.14, 18); k.kug(F, '#fffaf0', 0, 0.4, 0, 0.15, 0.13, 0.13, 18); [1, -1].forEach(function (s) { k.zyl(F, '#fffaf0', 0.09 * s, 0.48, 0, 0.055, 0.006, 0.1, 10); k.kug(F, '#ffb3b8', 0.09 * s, 0.505, 0.03, 0.02, 0.03, 0.012, 8); k.kug(F, '#1f1a1c', 0.055 * s, 0.41, 0.122, 0.018, 0.022, 0.01, 8); k.kug(F, '#fffaf0', 0.07 * s, 0.03, 0.08, 0.06, 0.04, 0.08, 10); }); k.kug(F, '#ff8296', 0, 0.38, 0.135, 0.014); k.ring(F, '#e23b32', 0, 0.3, 0, 0.115, 0.022); k.kug(F, GOLD, 0, 0.28, 0.125, 0.032); k.zyl(F, GOLD, 0, 0.09, 0.14, 0.065, 0.065, 0.02, 16, PI / 2 - 0.15); k.kug(F, '#fffaf0', 0.13, 0.19, 0.08, 0.045, 0.075, 0.045, 10); k.kug(F, '#fffaf0', -0.13, 0.19, 0.08, 0.045, 0.075, 0.045, 10); },
  function (k) { stern(k, '#ffe26a', 0.08, 0.36, 0, 0.15, 0.06); stern(k, '#fff6c8', 0.08, 0.36, 0.05, 0.08, 0.03); [['#ff9a4a', 0], ['#ffc933', 0.05], ['#ff7a9a', -0.05]].forEach(function (p) { k.stab(F, p[0], [0.0 + p[1], 0.3 - p[1] * 0.6, 0.02], [-0.24 + p[1] * 0.7, 0.04 - p[1] * 0.4, 0.02], 0.022); }); },
  function (k) { k.box(F, '#7a4be0', 0, 0.03, 0, 0.29, 0.29, 0.29, 0.04, 0, 0.5); k.bei(0, 0.175, 0, 0.5); [[0, 0]].forEach(function () { k.kug(F, '#ffffff', 0, 0, 0.146, 0.035, 0.035, 0.012, 10); }); [[-0.07, 0.07], [0.07, -0.07], [-0.07, -0.07], [0.07, 0.07]].forEach(function (p) { k.kug(F, '#ffffff', 0.146, p[1], p[0], 0.012, 0.03, 0.03, 10); k.kug(F, '#ffe26a', p[0], 0.146, p[1], 0.03, 0.012, 0.03, 10); }); k.bei(); stern(k, '#ffe26a', 0.2, 0.36, 0, 0.05, 0.02); stern(k, '#ffe26a', -0.21, 0.28, 0.05, 0.035, 0.02); },
  function (k) { k.dreh(F, HOLZD, 0, 0, 0, [[0, 0], [0.16, 0], [0.17, 0.03], [0.1, 0.08], [0.11, 0.11], [0, 0.11]], 20); k.ring(F, GOLD, 0, 0.1, 0, 0.11, 0.018); k.kug(F, '#6a5cf0', 0, 0.28, 0, 0.18, 0.18, 0.18, 24); k.kug(F, '#b9b2ff', -0.06, 0.36, 0.13, 0.045, 0.035, 0.03, 10); k.kug(F, '#ff8fd0', 0.06, 0.24, 0.145, 0.05, 0.03, 0.04, 10); stern(k, '#ffe26a', 0, 0.27, 0.165, 0.045, 0.012); },
  function (k) { k.kug(F, '#5a1a28', 0, 0.22, 0, 0.22, 0.2, 0.13, 20); k.kug(F, '#ffb01e', 0, 0.22, 0.05, 0.17, 0.155, 0.11, 20); k.kug(F, '#ff6a1e', 0, 0.22, 0.09, 0.11, 0.12, 0.08, 18); k.kug(F, '#1f0a10', 0, 0.22, 0.135, 0.028, 0.105, 0.045, 14); k.kug(F, '#fff3c4', -0.06, 0.3, 0.14, 0.025); for (var i = 0; i < 9; i++) { var a = PI * 0.08 + i * PI * 0.105; k.zyl(F, '#7a2436', cos(a) * 0.23, 0.19 + sin(a) * 0.2, 0, 0.035, 0.004, 0.08, 7, 0, a - PI / 2); } },
  function (k) { stern(k, GOLD, 0, 0.3, 0, 0.27, 0.07); stern(k, '#fff0a8', 0, 0.3, 0.06, 0.16, 0.03); k.kug(F, '#ff5a7a', 0, 0.3, 0.1, 0.055, 0.055, 0.035, 14); for (var i = 0; i < 5; i++) { var a = PI / 2 + i * 2 * PI / 5; k.kug(F, i % 2 ? '#4fc3ff' : '#ff9a4a', cos(a) * 0.2, 0.3 + sin(a) * 0.2, 0.085, 0.022); } },
  /* Phönixfeder */
  function (k) { k.stab(F, '#fff0c8', [0.03, 0, 0], [-0.01, 0.3, 0], 0.012); [['#c8301f', 0.125, 0.27, 0], ['#ff6a24', 0.1, 0.225, 0.014], ['#ffb02e', 0.072, 0.165, 0.028]].forEach(function (p, i) { k.kug(F, p[0], 0, 0.34 + i * 0.012, p[3], p[1], p[2], 0.026, 18); }); for (var i = 0; i < 6; i++) [1, -1].forEach(function (s) { k.stab(F, i % 2 ? '#c8301f' : '#ff8a2e', [0.05 * s, 0.14 + i * 0.06, 0.004], [(0.135 + (i === 2 || i === 3 ? 0.02 : 0)) * s, 0.2 + i * 0.066, 0], 0.014, 6); }); k.kug(F, '#0f8f86', 0, 0.42, 0.05, 0.05, 0.062, 0.018, 14); k.kug(F, '#23d6c4', 0, 0.42, 0.062, 0.034, 0.044, 0.016, 14); k.kug(F, '#fff3c4', 0, 0.425, 0.074, 0.015, 0.02, 0.01, 10); k.stab(F, '#fff0c8', [-0.005, 0.12, 0.034], [0, 0.36, 0.052], 0.008, 6); },
  /* Mondstein: leuchtender Kristall in silberner Fassung, dahinter der Mond */
  function (k) { mond(k, '#dfe9f7', 0.02, 0.34, -0.1, 0.25, 0.03, 0, 0); k.dreh(F, '#39404f', 0, 0, 0, [[0, 0], [0.17, 0], [0.15, 0.05], [0.1, 0.09], [0, 0.1]], 9); k.eck(F, '#7fdcff', 0, 0.3, 0, 0.115, 0.215, 0.115, 4, 0); k.eck(F, '#dffaff', -0.012, 0.32, 0.03, 0.07, 0.15, 0.095, 6, 0); k.eck(F, '#58b8ea', 0.13, 0.16, 0.03, 0.055, 0.11, 0.055, 7, 0); k.eck(F, '#9febff', -0.125, 0.15, 0.05, 0.05, 0.095, 0.05, 9, 0); for (var i = 0; i < 5; i++) { var a = i / 5 * 2 * PI + 0.3; k.stab(F, SILBER, [cos(a) * 0.12, 0.06, sin(a) * 0.12], [cos(a) * 0.1, 0.2, sin(a) * 0.1], 0.013, 6); } }
];

/* ================= Haustiere (rund 0,55 hoch, schauen nach +z) ================= */
function augen(k, x, y, z, r) { [1, -1].forEach(function (s) { k.kug(F, '#1f1a1c', x * s, y, z, r, r * 1.2, r * 0.6, 10); k.kug(F, '#ffffff', x * s + r * 0.35, y + r * 0.45, z + r * 0.5, r * 0.34, r * 0.4, r * 0.2, 6); }); }
function beine(k, f, x, z1, z2, h, r) { [1, -1].forEach(function (s) { k.zyl(F, f, x * s, 0, z1, r * 1.15, r, h, 10); k.zyl(F, f, x * s, 0, z2, r * 1.15, r, h, 10); }); }
TI.huhn = function (k) { k.kug(F, '#ffffff', 0, 0.24, -0.02, 0.17, 0.16, 0.2, 16); k.kug(F, '#ffffff', 0, 0.42, 0.1, 0.11, 0.12, 0.11, 14); k.kug(F, '#f2ede4', 0, 0.32, -0.2, 0.08, 0.12, 0.09, 10); [1, -1].forEach(function (s) { k.kug(F, '#f2ede4', 0.16 * s, 0.25, -0.03, 0.03, 0.09, 0.12, 10); k.zyl(F, '#ff9a2e', 0.06 * s, 0, 0, 0.014, 0.014, 0.1, 6); k.kug(F, '#ff9a2e', 0.06 * s, 0.01, 0.03, 0.035, 0.012, 0.055, 8); }); k.zyl(F, '#ffae2e', 0, 0.39, 0.23, 0.04, 0.004, 0.08, 8, PI / 2); [0.06, 0.1, 0.14].forEach(function (z, i) { k.kug(F, '#e23b32', 0, 0.54 + (i === 1 ? 0.02 : 0), z, 0.022, 0.04, 0.03, 8); }); k.kug(F, '#e23b32', 0, 0.36, 0.2, 0.022, 0.035, 0.018, 8); augen(k, 0.06, 0.45, 0.19, 0.018); };
TI.hund = function (k) { k.kug(F, '#a8642e', 0, 0.2, -0.04, 0.12, 0.11, 0.27, 16); k.kug(F, '#a8642e', 0, 0.36, 0.2, 0.115, 0.11, 0.115, 14); k.kug(F, '#d99a5a', 0, 0.32, 0.31, 0.06, 0.05, 0.08, 12); k.kug(F, '#23272f', 0, 0.345, 0.385, 0.026, 0.02, 0.018, 8); [1, -1].forEach(function (s) { k.kug(F, '#74401a', 0.11 * s, 0.33, 0.18, 0.03, 0.105, 0.06, 10); }); beine(k, '#8f5224', 0.075, 0.12, -0.2, 0.12, 0.032); k.stab(F, '#a8642e', [0, 0.25, -0.28], [0, 0.4, -0.4], 0.02); k.ring(F, '#e23b32', 0, 0.28, 0.15, 0.085, 0.018, 1.1); k.kug(F, GOLD, 0, 0.22, 0.225, 0.02); augen(k, 0.05, 0.4, 0.295, 0.02); };
TI.katze = function (k) { k.kug(F, '#f2a24a', 0, 0.21, -0.04, 0.115, 0.115, 0.19, 16); k.kug(F, '#f2a24a', 0, 0.4, 0.13, 0.135, 0.12, 0.115, 16); k.kug(F, '#fff0da', 0, 0.36, 0.215, 0.06, 0.04, 0.04, 10); k.kug(F, '#ff8296', 0, 0.38, 0.25, 0.014); [1, -1].forEach(function (s) { k.zyl(F, '#f2a24a', 0.085 * s, 0.48, 0.12, 0.055, 0.004, 0.1, 8); k.kug(F, '#ffb3b8', 0.085 * s, 0.51, 0.15, 0.018, 0.03, 0.01, 6); k.stab(F, '#ffffff', [0.05 * s, 0.365, 0.24], [0.15 * s, 0.37, 0.22], 0.004, 4); }); beine(k, '#f2a24a', 0.07, 0.08, -0.15, 0.13, 0.03); [0.06, -0.02, -0.1].forEach(function (z) { k.ring(F, '#c9742a', 0, 0.21, z, 0.112, 0.012, 0, PI, 12); }); k.stab(F, '#f2a24a', [0, 0.25, -0.21], [0, 0.42, -0.3], 0.024); k.stab(F, '#c9742a', [0, 0.42, -0.3], [0.03, 0.54, -0.27], 0.022); augen(k, 0.055, 0.42, 0.225, 0.022); };
TI.pinguin = function (k) { k.kug(F, '#2c3550', 0, 0.26, 0, 0.16, 0.24, 0.15, 18); k.kug(F, '#ffffff', 0, 0.23, 0.05, 0.12, 0.19, 0.115, 16); k.kug(F, '#2c3550', 0, 0.46, 0, 0.125, 0.11, 0.12, 16); [1, -1].forEach(function (s) { k.kug(F, '#ffffff', 0.045 * s, 0.46, 0.075, 0.045, 0.055, 0.05, 10); k.kug(F, '#232a40', 0.16 * s, 0.26, 0, 0.026, 0.14, 0.07, 10); k.kug(F, '#ff9a2e', 0.065 * s, 0.02, 0.06, 0.055, 0.02, 0.08, 10); }); k.zyl(F, '#ff9a2e', 0, 0.4, 0.15, 0.032, 0.004, 0.07, 8, PI / 2); k.form(F, '#e23b32', [[-0.06, 0.03], [-0.06, -0.03], [0.06, 0.03], [0.06, -0.03]], 0.02, 0, 0.34, 0.14); augen(k, 0.045, 0.475, 0.118, 0.018); };
TI.kroete = function (k) { k.kug(F, '#5aa04a', 0, 0.1, 0, 0.19, 0.05, 0.22, 16); k.kug(F, '#8a6a3a', 0, 0.11, -0.02, 0.2, 0.18, 0.22, 20, PI / 2); for (var i = 0; i < 6; i++) k.kug(F, '#b58f50', cos(i * 1.05) * 0.115, 0.235, sin(i * 1.05) * 0.125 - 0.02, 0.045, 0.02, 0.045, 8); k.kug(F, '#b58f50', 0, 0.285, -0.02, 0.05, 0.018, 0.05, 8); k.kug(F, '#6fbf5a', 0, 0.22, 0.27, 0.085, 0.085, 0.09, 14); [1, -1].forEach(function (s) { [0.13, -0.15].forEach(function (z) { k.kug(F, '#5aa04a', 0.15 * s, 0.04, z, 0.055, 0.045, 0.06, 10); }); k.zyl(F, SILBER, 0.08 * s, 0.16, -0.25, 0.035, 0.03, 0.1, 10, PI / 2); k.kug(F, '#ff9a2e', 0.08 * s, 0.21, -0.32, 0.028, 0.028, 0.05, 8); }); augen(k, 0.045, 0.25, 0.335, 0.02); };
TI.panda = function (k) { k.kug(F, '#ffffff', 0, 0.2, 0, 0.17, 0.17, 0.16, 18); k.kug(F, '#ffffff', 0, 0.44, 0.03, 0.155, 0.135, 0.14, 18); [1, -1].forEach(function (s) { k.kug(F, '#23272f', 0.12 * s, 0.56, 0.01, 0.052, 0.052, 0.035, 10); k.kug(F, '#23272f', 0.058 * s, 0.45, 0.15, 0.04, 0.048, 0.02, 10); k.kug(F, '#23272f', 0.1 * s, 0.05, 0.12, 0.062, 0.055, 0.075, 12); k.kug(F, '#23272f', 0.16 * s, 0.25, 0.05, 0.05, 0.1, 0.06, 10); k.kug(F, '#ffffff', 0.056 * s, 0.458, 0.168, 0.014); }); k.kug(F, '#23272f', 0, 0.405, 0.168, 0.02, 0.014, 0.012, 8); k.stab(F, '#6fbf4a', [0.14, 0.12, 0.14], [0.2, 0.4, 0.14], 0.014); k.kug(F, '#8fd35c', 0.22, 0.4, 0.14, 0.05, 0.016, 0.022, 8); };
TI.waschbaer = function (k) { k.kug(F, '#8d929c', 0, 0.2, -0.02, 0.14, 0.15, 0.16, 16); k.kug(F, '#c9cdd4', 0, 0.18, 0.05, 0.1, 0.12, 0.11, 14); k.kug(F, '#8d929c', 0, 0.42, 0.05, 0.145, 0.12, 0.125, 16); k.kug(F, '#ffffff', 0, 0.38, 0.14, 0.09, 0.05, 0.06, 12); k.kug(F, '#23272f', 0, 0.4, 0.205, 0.022, 0.017, 0.015, 8); [1, -1].forEach(function (s) { k.kug(F, '#30353b', 0.065 * s, 0.445, 0.135, 0.058, 0.036, 0.04, 10); k.kug(F, '#5d626c', 0.1 * s, 0.53, 0.03, 0.042, 0.05, 0.022, 10); k.kug(F, '#30353b', 0.09 * s, 0.03, 0.06, 0.05, 0.035, 0.07, 10); k.kug(F, '#ffffff', 0.06 * s, 0.452, 0.172, 0.013); }); for (var i = 0; i < 6; i++) k.kug(F, i % 2 ? '#30353b' : '#a4a9b3', 0.03 * i * 0.4, 0.14 + i * 0.045, -0.2 - i * 0.045 + i * i * 0.006, 0.062 - i * 0.003, 0.05, 0.05, 10); };
TI.drache = function (k) { k.kug(F, '#4fae5a', 0, 0.21, -0.02, 0.14, 0.16, 0.16, 16); k.kug(F, '#ffe08a', 0, 0.19, 0.05, 0.1, 0.13, 0.11, 14); k.kug(F, '#4fae5a', 0, 0.43, 0.06, 0.13, 0.115, 0.13, 16); k.kug(F, '#5fc46a', 0, 0.39, 0.17, 0.085, 0.06, 0.08, 12); [1, -1].forEach(function (s) { k.kug(F, '#23502a', 0.03 * s, 0.41, 0.245, 0.01); k.zyl(F, '#fff3d6', 0.06 * s, 0.52, 0.0, 0.025, 0.004, 0.1, 8, -0.4); k.form(F, '#ff9a4a', [[0, 0], [0.24 * s, 0.17], [0.2 * s, 0.03], [0.12 * s, -0.04]], 0.012, 0.09 * s, 0.28, -0.1, 0, 0.35 * s); k.kug(F, '#4fae5a', 0.09 * s, 0.035, 0.07, 0.055, 0.04, 0.075, 10); }); [[0.52, -0.05], [0.42, -0.1], [0.3, -0.17], [0.2, -0.2]].forEach(function (p) { k.zyl(F, '#ff9a4a', 0, p[0] - 0.02, p[1], 0.03, 0.003, 0.07, 6, -0.7); }); k.stab(F, '#4fae5a', [0, 0.14, -0.14], [0.08, 0.06, -0.32], 0.045); k.zyl(F, '#ff9a4a', 0.11, 0.05, -0.38, 0.045, 0.003, 0.09, 6, -1.2); augen(k, 0.06, 0.475, 0.155, 0.024); };
TI.fuchs = function (k) { k.kug(F, '#ff6a2a', 0, 0.2, -0.03, 0.115, 0.115, 0.18, 16); k.kug(F, '#fff3dc', 0, 0.2, 0.1, 0.075, 0.085, 0.06, 12); k.kug(F, '#ff6a2a', 0, 0.38, 0.13, 0.135, 0.11, 0.115, 16); k.kug(F, '#fff3dc', 0, 0.345, 0.215, 0.08, 0.045, 0.06, 12); k.zyl(F, '#ff6a2a', 0, 0.32, 0.27, 0.05, 0.012, 0.1, 10, PI / 2); k.kug(F, '#23272f', 0, 0.372, 0.325, 0.02); [1, -1].forEach(function (s) { k.zyl(F, '#ff6a2a', 0.09 * s, 0.45, 0.11, 0.055, 0.004, 0.13, 8); k.zyl(F, '#3a1a10', 0.092 * s, 0.53, 0.11, 0.022, 0.003, 0.055, 8); }); beine(k, '#5a2412', 0.07, 0.08, -0.14, 0.12, 0.028); k.kug(F, '#ff6a2a', 0, 0.3, -0.27, 0.08, 0.13, 0.085, 14); k.kug(F, '#ffc933', 0, 0.42, -0.29, 0.06, 0.1, 0.06, 12); k.kug(F, '#fff3a8', 0, 0.51, -0.29, 0.03, 0.06, 0.03, 10); augen(k, 0.058, 0.4, 0.222, 0.02); };
TI.einhorn = function (k) { k.kug(F, '#ffffff', 0, 0.24, -0.04, 0.12, 0.12, 0.19, 16); k.stab(F, '#ffffff', [0, 0.28, 0.08], [0, 0.44, 0.15], 0.07, 12); k.kug(F, '#ffffff', 0, 0.47, 0.17, 0.1, 0.1, 0.1, 16); k.kug(F, '#ffd6e4', 0, 0.43, 0.255, 0.062, 0.05, 0.06, 12); k.zyl(F, GOLD, 0, 0.55, 0.2, 0.028, 0.003, 0.17, 10, 0.25); [1, -1].forEach(function (s) { k.zyl(F, '#ffffff', 0.065 * s, 0.54, 0.12, 0.028, 0.004, 0.08, 8); }); beine(k, '#ffffff', 0.07, 0.07, -0.16, 0.15, 0.03); [1, -1].forEach(function (s) { [0.07, -0.16].forEach(function (z) { k.zyl(F, '#c79bff', 0.07 * s, 0, z, 0.037, 0.035, 0.035, 10); }); }); ['#ff8fd0', '#ffc933', '#7fd0ff', '#a58bff'].forEach(function (c, i) { k.kug(F, c, 0, 0.54 - i * 0.075, 0.09 - i * 0.035, 0.045, 0.06, 0.055, 10); k.kug(F, c, 0, 0.32 - i * 0.05, -0.24 - i * 0.025, 0.045, 0.05, 0.045, 10); }); augen(k, 0.062, 0.48, 0.245, 0.02); };
TI.loewe = function (k) { var i, a; k.kug(F, '#e2a14a', 0, 0.235, -0.07, 0.125, 0.125, 0.21, 16); k.kug(F, '#f6dfb4', 0, 0.2, 0.05, 0.085, 0.09, 0.09, 12); for (i = 0; i < 14; i++) { a = i / 14 * 2 * PI; k.eck(F, i % 2 ? '#7a3a10' : '#96491a', cos(a) * 0.175, 0.435 + sin(a) * 0.17, 0.045, 0.072, 0.072, 0.09, i + 1); } for (i = 0; i < 12; i++) { a = i / 12 * 2 * PI + 0.2; k.eck(F, i % 2 ? '#b8651f' : '#d07a28', cos(a) * 0.135, 0.435 + sin(a) * 0.13, 0.105, 0.05, 0.05, 0.06, i + 20); } k.kug(F, '#edb05a', 0, 0.435, 0.12, 0.12, 0.112, 0.11, 16); k.kug(F, '#fbeccb', 0, 0.395, 0.215, 0.066, 0.045, 0.05, 12); k.form(F, '#4a2010', [[-0.03, 0.018], [0.03, 0.018], [0, -0.02]], 0.012, 0, 0.425, 0.255); [1, -1].forEach(function (s) { k.kug(F, '#d98a34', 0.115 * s, 0.56, 0.1, 0.042, 0.042, 0.026, 12); k.kug(F, '#fbd9a0', 0.115 * s, 0.558, 0.12, 0.024, 0.024, 0.014, 10); [0.085, -0.2].forEach(function (z) { k.kug(F, '#f6dfb4', 0.075 * s, 0.022, z + 0.02, 0.046, 0.026, 0.056, 10); }); }); beine(k, '#d98a34', 0.075, 0.085, -0.2, 0.14, 0.034); k.stab(F, '#e2a14a', [0, 0.25, -0.26], [0.05, 0.36, -0.37], 0.02); k.stab(F, '#e2a14a', [0.05, 0.36, -0.37], [0.05, 0.48, -0.36], 0.018); k.eck(F, '#8c4313', 0.05, 0.525, -0.355, 0.05, 0.065, 0.05, 4); k.zyl(F, GOLD, 0, 0.6, 0.08, 0.062, 0.07, 0.04, 16); for (i = 0; i < 6; i++) { a = i / 6 * 2 * PI + PI / 2; k.zyl(F, GOLD, cos(a) * 0.064, 0.63, 0.08 + sin(a) * 0.064, 0.02, 0.002, 0.05, 5); } k.eck(F, '#23d6c4', 0, 0.622, 0.15, 0.018, 0.02, 0.012, 3, 0); augen(k, 0.05, 0.462, 0.212, 0.02); };
TI.wolf = function (k) { var i; k.kug(F, '#6b7585', 0, 0.25, -0.08, 0.115, 0.12, 0.22, 16); k.kug(F, '#39404f', 0, 0.3, -0.1, 0.092, 0.09, 0.2, 14); k.kug(F, '#dfe5ee', 0, 0.23, 0.09, 0.085, 0.11, 0.075, 12); for (i = 0; i < 9; i++) { var a = -0.3 + i / 8 * (PI + 0.6); k.eck(F, ['#4a5262', '#8b95a5', '#5f6979'][i % 3], cos(a) * 0.12, 0.33 + sin(a) * 0.085, 0.06, 0.062, 0.062, 0.075, i + 2); } k.kug(F, '#6b7585', 0, 0.435, 0.14, 0.115, 0.105, 0.115, 16); k.kug(F, '#4a5262', 0, 0.475, 0.12, 0.095, 0.075, 0.1, 14); k.zyl(F, '#8b95a5', 0, 0.355, 0.27, 0.068, 0.034, 0.13, 12, PI / 2); k.kug(F, '#dfe5ee', 0, 0.39, 0.26, 0.05, 0.028, 0.075, 12); k.kug(F, '#14171d', 0, 0.44, 0.34, 0.026, 0.022, 0.02, 10); [1, -1].forEach(function (s) { k.zyl(F, '#4a5262', 0.075 * s, 0.5, 0.1, 0.05, 0.003, 0.155, 9, -0.08, -0.12 * s); k.zyl(F, '#c98f98', 0.074 * s, 0.512, 0.122, 0.026, 0.002, 0.1, 8, -0.02, -0.12 * s); k.eck(F, '#dfe5ee', 0.1 * s, 0.4, 0.15, 0.04, 0.055, 0.045, 5 + s); k.kug(F, '#14171d', 0.052 * s, 0.462, 0.228, 0.027, 0.02, 0.014, 10); k.kug(F, '#7feaff', 0.052 * s, 0.463, 0.237, 0.019, 0.016, 0.012, 10); k.kug(F, '#14171d', 0.05 * s, 0.463, 0.247, 0.007, 0.012, 0.005, 8); [0.085, -0.22].forEach(function (z) { k.kug(F, '#c9d3de', 0.07 * s, 0.022, z + 0.02, 0.04, 0.024, 0.054, 10); }); }); beine(k, '#5f6979', 0.07, 0.085, -0.22, 0.16, 0.03); k.eck(F, '#5f6979', 0, 0.32, -0.31, 0.06, 0.075, 0.075, 3); k.eck(F, '#4a5262', 0, 0.41, -0.36, 0.066, 0.095, 0.07, 6); k.eck(F, '#dfe5ee', 0, 0.51, -0.365, 0.045, 0.065, 0.045, 7); k.ring(F, SILBER, 0, 0.32, 0.115, 0.1, 0.012, 1.15); mond(k, '#eaf6ff', 0.006, 0.255, 0.165, 0.036, 0.012, 0, 0); };

/* ---------- Herausgeben ---------- */
function bau(id) { var p = id.split(':'), f = p[0] === 'tier' ? TI[p[1]] : G[p[0]] && G[p[0]][+p[1]], k = new Kasten(); if (!f) return null; f(k); return k.eins(); }
window.MeileTeile = {
  /* Körper fürs Spiel (auf dem Flitzer); gehört dem, der ihn holt */
  geo: bau,
  /* Bild fürs Fenster */
  bild: function (id) {
    if (geoLager[id]) return geoLager[id]; var p = id.split(':')[0]; return geoLager[id] = window.MeileSymbol.mach('t', id, function () {
      if (p === 'kleid') { var k = new Kasten(); k.dreh(F, '#cbd6e4', 0, 0, 0, [[0, 0.13], [0.13, 0.135], [0.215, 0.18], [0.25, 0.28], [0.245, 0.42], [0.21, 0.56], [0.15, 0.66], [0.1, 0.7], [0, 0.71]], 18); G.kleid[+id.split(':')[1]](k); return k.eins(); }
      if (p === 'schuh') { var s = new Kasten(), f = G.schuh[+id.split(':')[1]]; s.bei(0.12, 0, 0.03); f(s); s.bei(-0.12, 0, -0.05); f(s); return s.eins(); }
      return bau(id);
    }, p === 'kleid' ? 1.08 : p === 'gluck' ? 1.06 : 0.96);
  },
  /* Bild eines ganzen Flitzers in seiner Ausrüstung */
  figur: function (an, tier) {
    var F0 = M.flitzer(), T = window.THREE, l = [], c = new T.Color(); var FI = M.FIG, B = FI.bauch; function dazu(g, f, x, y, z, d, mx, my) { if (!g) return; if (g.index) g = g.toNonIndexed(); if (f) { c.set(f); var a = g.attributes.color.array; for (var i = 0; i < a.length; i += 3) { a[i] *= c.r; a[i + 1] *= c.g; a[i + 2] *= c.b; } } if (mx) g.scale(mx, my || mx, mx); if (d) g.rotateY(d); g.translate(x || 0, y || 0, z || 0); l.push(g); }
    function kopf(g, f) { dazu(g, f, 0, FI.kopfY, 0, 0, FI.kopf); }
    dazu(F0.koerper, '#f5f2ea', 0, 0, 0, 0, B, 1); kopf(F0.kopf, '#edbd92'); kopf(F0.gesicht); if (an.kleid) dazu(bau(an.kleid), null, 0, 0, 0, 0, B, 1); else dazu(F0.schuerze, '#c9564c', 0, 0, 0, 0, B, 1); if (an.hut) { kopf(bau(an.hut)); kopf(F0.haare[/:(3|8)$/.test(an.hut) ? 'kurz' : 'glatze'].clone(), '#8a5a34'); } else kopf(F0.haare.koch, '#ffffff');
    [1, -1].forEach(function (s) { if (an.schuh) dazu(bau(an.schuh), null, 0.092 * s, 0, 0); else dazu(F0.fuss.clone(), '#6b5140', 0.092 * s); dazu(F0.hand.clone(), '#edbd92', 0.226 * s, 0.36, 0.08); }); if (an.werk) { var w = bau(an.werk); w.scale(0.85, 0.85, 0.85); w.rotateZ(0.12); dazu(w, null, -0.36, 0.26, 0.12); } if (tier) { var t = bau('tier:' + tier); if (t) { t.scale(1.05, 1.05, 1.05); dazu(t, null, 0.56, 0, 0.12, -0.25); } }
    return window.MeileSymbol.mach('figur', JSON.stringify([an, tier]), function () { var n = 0, o = 0; l.forEach(function (g) { n += g.attributes.position.count; }); var p = new Float32Array(n * 3), q = new Float32Array(n * 3), f = new Float32Array(n * 3); l.forEach(function (g) { p.set(g.attributes.position.array, o); q.set(g.attributes.normal.array, o); f.set(g.attributes.color.array, o); o += g.attributes.position.count * 3; }); var e = new T.BufferGeometry(); e.setAttribute('position', new T.BufferAttribute(p, 3)); e.setAttribute('normal', new T.BufferAttribute(q, 3)); e.setAttribute('color', new T.BufferAttribute(f, 3)); return e; }, 1.0, 448);
  }
};
})();
/* ================= Imbiss-Meile – Tagesgericht =================
   Der Knopf am rechten Rand und das Fenster dazu: Du suchst ein Gericht aus, 3 Minuten lang bestellen es fast alle Gäste.
   Danach 3 Minuten Pause; in jedem neuen Laden sofort wieder bereit. Läuft im normalen Laden und in den Events. */
(function () {
'use strict';
var K = window.MeileKern, D = window.MeileDaten;
var TAFEL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.500 3.500h11l2.300 15.500H4.200z" fill="#2f3b37" stroke="#c99a5e" stroke-width="1.800" stroke-linejoin="round"/><path d="M6 19v2.500M18 19v2.500" stroke="#c99a5e" stroke-width="1.800" stroke-linecap="round"/><path d="M8.800 7h6.400" stroke="#f4efe2" stroke-width="1.300" stroke-linecap="round"/><path d="M8.300 14.800h7.400a3.700 3.700 0 0 0-7.400 0zM7.700 16.300h8.600M12 10.900v-.8" stroke="#f2c55c" stroke-width="1.300" stroke-linecap="round" fill="none"/></svg>';
function zeit(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
/* a: L() Laden, knopf, wurzel (Klicks), fenster(name, titel, html), zu(), ansicht(), ton, vib, meld, bild(g), esc, zahl, SYM, geraet [ein, viele], moeglich(i) */
window.MeileTag = function (a) {
  var alt = '', merk = '', mini = null, schau = 0, mehr = false;
  function offen(L) { return L.st.filter(function (s) { return s.L > 0 && (!a.moeglich || a.moeglich(s.i)); }); }
  function name(L, i) { return D.GERICHTE[L.st[i].g].n; }
  function male() {
    var L = a.L(), k = a.knopf; if (!L || !k) return; var n = offen(L).length, t = L.tag, ruhe = L.tagRuhe(), da = n > 1 || !!t; if (k.hidden === da) k.hidden = !da; if (!da) return;
    var art = t ? 'an' : ruhe > 0 ? 'ruht' : 'da', s; if (!t) mehr = false; else if (Date.now() - schau > 2500) { schau = Date.now(); s = L.tagBesser(); mehr = s >= 0 && (!a.moeglich || a.moeglich(s)); } s = art + (t ? t.i : '') + mehr; if (s !== alt) { alt = s; k.className = 'me-tg me-tg-' + art + (mehr ? ' me-tg-mehr' : ''); k.querySelector('i').innerHTML = t ? a.bild(L.st[t.i].g) : TAFEL; k.setAttribute('aria-label', t ? 'Plato del día: ' + name(L, t.i) + (mehr ? ' – conviene cambiar' : '') : 'Elegir plato del día'); }
    var w = t ? zeit(t.rest) : ruhe > 0 ? zeit(ruhe) : 'Plato del día', e = k.querySelector('small'); if (e.textContent !== w) e.textContent = w; k.style.setProperty('--tg', (t ? t.rest / K.TAG.an : ruhe > 0 ? 1 - ruhe / K.TAG.ruhe : 1).toFixed(3));
    if (a.ansicht() === 'tag') fuelle();
  }
  function inhalt(L) {
    var t = L.tag, ruhe = L.tagRuhe(), best = L.tagBestes(), zu = !t && ruhe > 0; if (a.moeglich && best >= 0 && !a.moeglich(best)) best = -1;
    return '<p class="me-tgt">' + (t ? 'Ahora casi todos los clientes piden <b>' + a.esc(name(L, t.i)) + '</b>, <b data-tgz>' + zeit(t.rest) + '</b> más. Puedes cambiar cuando quieras.' : zu ? 'Pequeña pausa: en <b data-tgz>' + zeit(ruhe) + '</b> podrás elegir otro plato. En un local nuevo está listo enseguida.' : 'Durante 3 minutos casi todos los clientes piden tu plato del día. Y la cocina lo prepara más rápido.') + '</p>' +
      offen(L).map(function (s) { var ist = t && t.i === s.i, g = a.geraet || ['Máquina', 'Máquinas']; return '<button class="me-zeile me-rez' + (ist ? ' me-tgi' : '') + (zu ? ' me-tgz' : '') + '" data-tg="' + s.i + '"' + (zu ? ' disabled' : '') + '><i>' + a.bild(s.g) + '</i><span><b>' + a.esc(name(L, s.i)) + '</b><small>' + a.zahl(L.wert(s.i)) + ' por porción · ' + s.m + ' ' + g[s.m === 1 ? 0 : 1] + '</small></span>' + (ist ? '<em class="me-tgm me-tgl">activo</em>' : s.i === best ? '<em class="me-tgm">' + (t ? 'ahora rinde más' : 'el que más rinde') + '</em>' : '') + '</button>'; }).join('');
  }
  /* nur neu bauen, wenn sich wirklich etwas geändert hat – sonst nur die Uhr */
  function fuelle(neu) {
    var L = a.L(), fi = a.feld(); if (!fi) return; var t = L.tag, ruhe = L.tagRuhe(), s = [t ? t.i : ruhe > 0 ? 'r' : 'd', L.tagBestes(), offen(L).map(function (x) { return x.i + ':' + x.m; }).join()].join('|'), j = Date.now();
    if (neu || s !== merk && j - (mini || 0) > 1500) { merk = s; mini = j; fi.innerHTML = inhalt(L); return; } var z = fi.querySelector('[data-tgz]'); if (z) { var w = zeit(t ? t.rest : ruhe); if (z.textContent !== w) z.textContent = w; }
  }
  function zeige() { a.fenster('tag', 'Plato del día', ''); fuelle(true); }
  function nimm(i) { var L = a.L(), wechsel = !!L.tag; if (!L.stelleTag(i)) { if (L.tag && L.tag.i === i) a.zu(); else a.ton.spiele('nein'); return; } a.zu(); a.ton.spiele('glocke'); a.vib([20, 40, 20]); alt = ''; male(); a.meld(wechsel ? 'Desde ahora: ' + name(L, i) : 'Durante 3 minutos: ' + name(L, i) + ' para todos!', null, L.st[i].g); }
  function ereignis(e) { if (e.a !== 'tag' || e.an) return; alt = ''; a.meld('Fin del plato del día: ' + name(a.L(), e.i) + ' dio ' + a.zahl(e.w), null, a.L().st[e.i].g); }
  function klick(e) { var b = e.target.closest && e.target.closest('[data-tg]'); if (b && a.wurzel.contains(b) && a.ansicht() === 'tag') { e.stopPropagation(); nimm(+b.dataset.tg); } }
  a.wurzel.addEventListener('click', klick, true);
  return { male: male, zeige: zeige, ereignis: ereignis, neu: function () { alt = ''; merk = ''; }, zeit: zeit };
};
window.MeileTag.KNOPF = '<button class="me-tg" data-a="tag" data-e="tag" title="Plato del día" hidden><i></i><small></small></button>';
window.MeileTag.TAFEL = TAFEL;
window.MeileTag.CSS = '.me-tg-mehr::before{content:"";position:absolute;right:-4px;top:-4px;width:13px;height:13px;border-radius:50%;background:#35a968;box-shadow:0 0 0 2px #fff}.me-tg,.me-ev button{position:relative;width:58px;height:54px;border-radius:14px;background:rgba(24,30,50,.46);box-shadow:inset 0 0 0 1px rgba(255,255,255,.2);display:flex;flex-direction:column;align-items:center;color:#fff}.me-tg i,.me-ev button i{width:27px;height:27px;margin-top:6px}.me-tg i img{width:100%;height:100%}.me-tg small,.me-ev button small{position:absolute;left:-4px;right:-4px;bottom:4px;font-size:10px;font-weight:650;line-height:12px;text-align:center;white-space:nowrap;color:#fff;text-shadow:0 1px 2px rgba(10,14,30,.75)}.me-tg:active,.me-ev button:active{transform:scale(.96)}' +
  '.me-tg{position:absolute;right:8px;top:calc(124px + var(--ot));z-index:3;width:68px}.me-tg::after{content:"";position:absolute;left:7px;right:7px;bottom:0;height:3px;border-radius:2px;background:linear-gradient(90deg,#f2c55c calc(var(--tg,1)*100%),rgba(255,255,255,.22) 0)}.me-tg.me-tg-da::after{display:none}.me-tg.me-tg-an{background:rgba(24,30,50,.62);box-shadow:inset 0 0 0 1.500px #f2c55c}.me-tg.me-tg-an small,.me-tg.me-tg-ruht small{font-size:12px;font-variant-numeric:tabular-nums}.me-tg.me-tg-ruht i{opacity:.45}.me-tg.me-tg-ruht::after{background:linear-gradient(90deg,rgba(255,255,255,.7) calc(var(--tg,1)*100%),rgba(255,255,255,.18) 0)}' +
  '.me-breit .me-tg{right:358px}.me-quer .me-tg{right:98px;top:calc(84px + var(--ot))}.me-tgt{margin:2px 5px 9px;font-size:13.500px;line-height:1.35;color:var(--m);font-weight:500}.me-tgt b{color:var(--t);font-weight:700}.me-tgm{flex:none;font:650 11px/20px "Segoe UI Variable Display","Segoe UI",Roboto,sans-serif;font-style:normal;padding:0 9px;border-radius:10px;background:#f2c55c;color:#2a2410}.me-tgm.me-tgl{background:#1f9c6e;color:#fff}.me-tgm.me-tgg{background:rgba(255,255,255,.1);color:#dfe4f2}.me-evz>i{color:#e9edf8;background:color-mix(in srgb,var(--ef) 30%,#2a3250)}.me-zeile.me-tgi{box-shadow:inset 0 0 0 1.500px #1f9c6e}.me-zeile.me-tgz{opacity:.55;cursor:default}';
})();
/* ================= Imbiss-Meile – Liste der Verbesserungen =================
   Immer die ganze Liste, nach Preis sortiert, zum Durchscrollen. Nichts taucht auf oder verschwindet, nur weil sich das Geld ändert:
   Zu teuer = grauer Knopf. Gericht (oder die allererste Station) noch nicht gebaut = Zeile mit Schloss. Weg ist nur, was gekauft wurde.
   Gemeinsam für die Läden (meile.js) und die Events (meile-event.js). */
(function () {
'use strict';
var CSS = '.me .mel-hin{display:flex;align-items:center;gap:9px;margin:0 0 8px;padding:9px 11px;border-radius:12px;background:rgba(242,197,92,.13);box-shadow:inset 0 0 0 1px rgba(242,197,92,.35);font-size:13px;line-height:1.3}.me .mel-hin i{width:18px;height:18px;flex:none;color:#f2c55c}.me .me-zeile.me-zu>i,.me .me-zeile.me-zu>span{opacity:.5}.me .me-zeile.me-zu>i img{filter:grayscale(.7)}.me .me-zeile.me-zu .me-kauf{background:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,.13);color:var(--m)}.me .me-zeile.me-zu .me-kauf i{width:14px;height:14px;opacity:.8}' +
  '.me .mel-gl{display:flex;gap:6px;margin:0 0 8px}.me .mel-gl>span{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:6px;background:var(--k);border-radius:12px;padding:6px 7px;box-shadow:0 2px 6px rgba(8,12,28,.22)}.me .mel-gl i{width:26px;height:26px;flex:none}.me .mel-gl b{display:block;font-size:14px;line-height:1.15;font-weight:700;white-space:nowrap}.me .mel-gl small{display:block;font-size:10.5px;line-height:1.2;color:var(--m);font-weight:600;white-space:nowrap}';
/* o: sym(u) Bild, knopf(u) Merkmale des Knopfs, name(i) Gericht der Station i, zahl, esc, SYM, leer (Text), best (Kennung des besten Kaufs) */
window.MeileListe = function (ziel, L, o) {
  if (!document.getElementById('mel-css')) { var st = document.createElement('style'); st.id = 'mel-css'; st.textContent = CSS; document.head.appendChild(st); }
  var l = L.alle(), i, u, z, alt = ziel._z, da = {}, erst = !L.st[0].L;
  function sperre(u) { return L.gesperrt(u) ? erst ? 2 : 1 : 0; } /* 2 = noch gar keine Station (Hinweis steht einmal oben), 1 = nur dieses Gericht fehlt */
  function bau(u, zu) { var d = document.createElement('div'); d.innerHTML = '<div class="me-zeile' + (zu ? ' me-zu' : '') + '" data-u="' + u.id + '">' + o.sym(u) + '<span><b>' + o.esc(u.name) + '</b><small>' + o.esc(zu === 1 ? u.txt + ' – primero constrúyelo' : u.txt) + '</small></span><button class="me-kauf" ' + o.knopf(u) + '><i>' + (zu ? o.SYM.schloss : o.SYM.muenze) + '</i>' + o.zahl(u.preis) + '</button></div>'; d = d.firstChild; return { el: d, k: d.querySelector('.me-kauf'), zu: zu, arm: null, bk: false }; }
  if (!alt || ziel._L !== L) { alt = ziel._z = {}; ziel._L = L; ziel._leer = false; ziel._hin = null; ziel.innerHTML = ''; ziel.scrollTop = 0; for (i = 0; i < l.length; i++) { z = alt[l[i].id] = bau(l[i], sperre(l[i])); ziel.appendChild(z.el); } }
  for (i = 0; i < l.length; i++) {
    u = l[i]; da[u.id] = 1; z = alt[u.id]; var zu = sperre(u);
    if (!z || z.zu !== zu) { var neu = bau(u, zu); if (z) ziel.replaceChild(neu.el, z.el); else ziel.appendChild(neu.el); z = alt[u.id] = neu; }
    var arm = !zu && u.preis > L.geld, bk = !zu && !arm && o.best === u.id; if (z.arm !== arm) { z.arm = arm; z.k.classList.toggle('me-arm', arm); } if (z.bk !== bk) { z.bk = bk; z.el.classList.toggle('me-bk', bk); }
  }
  if (erst && !ziel._hin) { ziel._hin = document.createElement('div'); ziel._hin.className = 'mel-hin'; ziel._hin.innerHTML = '<i>' + o.SYM.schloss + '</i><span>Construye tu primera estación: <b>' + o.esc(o.name(0)) + '</b>. Luego esto se abre.</span>'; ziel.insertBefore(ziel._hin, ziel.firstChild); } else if (!erst && ziel._hin) { ziel._hin.remove(); ziel._hin = null; }
  for (i in alt) if (!da[i]) { if (alt[i].el.parentNode === ziel) ziel.removeChild(alt[i].el); delete alt[i]; }
  if (!l.length !== !!ziel._leer) { ziel._leer = !l.length; var e = ziel.querySelector('.me-leer'); if (e) e.remove(); if (!l.length) { e = document.createElement('div'); e.className = 'me-leer'; e.textContent = o.leer; ziel.appendChild(e); } }
};
/* Drei Kästchen: Wie oft wird ein Gericht perfekt, doppelt, episch? b = Boni */
window.MeileListe.glanz = function (b, SYM) {
  if (!document.getElementById('mel-css')) { var st = document.createElement('style'); st.id = 'mel-css'; st.textContent = CSS; document.head.appendChild(st); }
  function p(x) { return String(Math.round(Math.min(100, x) * 10) / 10).replace('.', ',') + ' %'; }
  function k(s, w, t, h) { return '<span title="' + h + '"><i>' + SYM[s] + '</i><span><b>' + w + '</b><small>' + t + '</small></span></span>'; }
  var ich = Math.min(100, b.pA + b.pI + 3), mal = String(Math.round(6 * (b.pF || 1) * 10) / 10).replace('.', ',');
  return '<div class="mel-gl">' + k('gut', p(ich), 'Perfecto ×' + mal + '<br>Personal ' + p(b.pA), 'Los platos perfectos son dorados. Pagan × ' + mal + '. Número grande: cuando cocinas tú') + k('dop', p(b.dA), 'Doble<br>para todos', 'Cuántas veces salen dos porciones a la vez') + k('epi', p(b.gA), 'Épico ×26<br>para todos', 'Los platos épicos son morados y pagan 26 veces más') + '</div>';
};
})();
/* ================= Imbiss-Meile – Geräusche und Musik (alles selbst erzeugt) ================= */
(function () {
'use strict';
var DATEN = {}; window.MeileMusik = function (n, d) { DATEN[n] = d; };   /* damit melden sich die Musik-Dateien */
window.MeileTon = function (opt) {
  var AC = null, aus = null, mg = null, hall = null, zuletzt = {}, uhr = 0, T = this, tot = false;
  this.ton = !opt || opt.ton !== false; this.mus = !opt || opt.mus !== false; this.laeuft = false;
  function da() {
    if (tot) return null; if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { AC = new C(); } catch (e) { return null; }
      aus = AC.createGain(); aus.gain.value = 3.8; var k = AC.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 4; aus.connect(k); k.connect(AC.destination); mg = AC.createGain(); mg.gain.value = 0.5; mg.connect(AC.destination);
      hall = AC.createConvolver(); var n = AC.sampleRate * 1.3 | 0, b = AC.createBuffer(2, n, AC.sampleRate); for (var c = 0; c < 2; c++) { var d = b.getChannelData(c); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.8); } hall.buffer = b; var hg = AC.createGain(); hg.gain.value = 0.16; hall.connect(hg); hg.connect(aus); }
    if (AC.state === 'suspended') AC.resume().catch(function () {}); return AC;
  }
  function klang(f, t, d, g, art, ziel, f2) { var o = AC.createOscillator(), v = AC.createGain(); o.type = art || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + 0.006); v.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(v); v.connect(ziel || aus); if (!ziel) v.connect(hall); o.start(t); o.stop(t + d + 0.02); }
  var rb = null; function rausch(t, d, g, f, q, art) { if (!rb) { rb = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); var a = rb.getChannelData(0); for (var i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } var s = AC.createBufferSource(), b = AC.createBiquadFilter(), v = AC.createGain(); s.buffer = rb; b.type = art || 'bandpass'; b.frequency.value = f; b.Q.value = q || 1; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(v); v.connect(aus); s.start(t, Math.random() * 0.5, d + 0.05); }
  var P = {
    muenze: function (t, n) { var f = [1319, 1480, 1661, 1760][(Math.random() * 4) | 0] * (n ? 1.5 : 1); klang(f, t, 0.09, 0.035, 'sine'); klang(f * 1.335, t + 0.055, 0.2, 0.04, 'sine'); },
    stufe: function (t, n) { var f = 392 * Math.pow(2, Math.min(n || 0, 30) / 24); klang(f, t, 0.08, 0.15, 'triangle'); klang(f * 2, t, 0.06, 0.05, 'sine'); },
    stern: function (t) { [784, 988, 1175, 1568].forEach(function (f, i) { klang(f, t + i * 0.055, 0.32, 0.07, 'triangle'); klang(f * 2, t + i * 0.055, 0.2, 0.02); }); },
    bauen: function (t) { rausch(t, 0.16, 0.35, 240, 0.8, 'lowpass'); klang(150, t, 0.16, 0.3, 'sine', null, 62); [523, 659, 784].forEach(function (f, i) { klang(f, t + 0.1 + i * 0.07, 0.26, 0.07, 'triangle'); }); },
    kiste: function (t) { rausch(t, 0.09, 0.4, 900, 1.2); rausch(t + 0.05, 0.12, 0.3, 420, 0.9); [880, 1109, 1319, 1760].forEach(function (f, i) { klang(f, t + 0.12 + i * 0.05, 0.3, 0.05, 'sine'); }); },
    up: function (t) { rausch(t, 0.22, 0.1, 2600, 0.7); [523, 784, 1047].forEach(function (f, i) { klang(f, t + i * 0.045, 0.3, 0.07, 'triangle'); }); },
    neu: function (t) { klang(660, t, 0.1, 0.08, 'triangle', null, 990); klang(990, t + 0.1, 0.16, 0.08, 'triangle', null, 1320); },
    klick: function (t) { klang(620, t, 0.055, 0.17, 'triangle', null, 480); }, nein: function (t) { klang(196, t, 0.1, 0.09, 'triangle'); klang(165, t + 0.09, 0.14, 0.09, 'triangle'); },
    glocke: function (t) { [1047, 2093, 2630, 3150].forEach(function (f, i) { klang(f, t, 1.1 - i * 0.2, 0.12 / (i + 1)); klang(f, t + 0.16, 0.9 - i * 0.2, 0.09 / (i + 1)); }); },
    trink: function (t) { [1568, 1760, 2093, 2349].forEach(function (f, i) { klang(f, t + i * 0.04, 0.16, 0.05); }); },
    fertig: function (t) { [[523, 0], [659, 0.13], [784, 0.26], [1047, 0.42], [784, 0.62], [1047, 0.76]].forEach(function (p, i) { klang(p[0], t + p[1], i === 5 ? 0.9 : 0.24, 0.12, 'triangle'); klang(p[0] / 2, t + p[1], i === 5 ? 0.9 : 0.24, 0.08, 'sawtooth', null); }); rausch(t + 0.76, 0.6, 0.08, 6000, 0.5, 'highpass'); },
    selten: function (t, n) { for (var i = 0; i < Math.min(14, 4 + (n || 0) * 2); i++) klang(523 * Math.pow(2, [0, 4, 7, 12, 16, 19, 24, 28, 31, 36, 40, 43, 48, 52][i] / 12), t + i * 0.06, 0.4, 0.06, 'triangle'); }
  };
  var ABST = { muenze: 0.075, stufe: 0.03 };
  this.spiele = function (n, w) { if (!T.ton || document.hidden || !P[n] || !da()) return; var t = AC.currentTime; if (t - (zuletzt[n] || -1) < (ABST[n] || 0.04)) return; zuletzt[n] = t; try { P[n](t + 0.005, w); } catch (e) { /* egal */ } };

  /* Musik: sieben fertige Stücke (meile-musik-N.js, gebaut mit musik/musik-bauen.py). Jede Stadt fängt mit ihrem eigenen an, danach laufen alle reihum –
     so kommt erst nach gut zehn Minuten etwas zum zweiten Mal. Die Dateien werden einzeln nachgeholt, das Spiel wartet nie darauf. */
  var NAMEN = ['Funk de las Papas', 'Turno de Noche', 'Brisa del Puerto', 'Copos de Nieve', 'Vespa', 'Neón Shibuya', 'Barril de Fuego'];
  var soll = false, wunsch = -1, bestellt = -1, spielt = null, vor = null, gehoert = [], sperre = 0, leer = 0;
  var pfad = opt && opt.pfad || function (n) { return 'meile-musik-' + n + '.js'; };
  function hole(n, ok, nein) {
    function fertig() { var d = DATEN[n], u, s, i; delete DATEN[n]; if (!d || !AC) { nein(); return; } s = atob(d.d); u = new Uint8Array(s.length); for (i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); AC.decodeAudioData(u.buffer, function (b) { ok(b, d); }, nein); }
    if (DATEN[n]) { fertig(); return; }
    var e = document.createElement('script'); e.src = pfad(n); e.onload = function () { e.remove(); fertig(); }; e.onerror = function () { e.remove(); nein(); }; document.head.appendChild(e);
  }
  function lade(n) { if (Date.now() < sperre) return; var m = vor = { nr: n, buf: null }; hole(n, function (b, d) { if (vor !== m) return; m.buf = b; m.lang = d.lang; takt(); }, function () { if (vor === m) vor = null; sperre = Date.now() + 20000; }); }
  function an(p, wann, ab) { var q = AC.createBufferSource(), g = AC.createGain(), j = AC.currentTime; q.buffer = p.buf; g.gain.value = ab ? 0 : 1; if (ab) g.gain.setTargetAtTime(1, j, 0.15); q.connect(g); g.connect(mg); q.start(wann, ab || 0); p.q = q; p.g = g; p.t0 = wann - (ab || 0); }
  function halt(p, sek) { if (!p || !p.q) return; var j = AC.currentTime; p.ab = Math.min(p.lang, Math.max(0, j - p.t0)); p.g.gain.cancelScheduledValues(j); p.g.gain.setTargetAtTime(0, j, sek / 4); try { p.q.stop(j + sek + 0.05); } catch (e) { /* schon aus */ } p.q = null; }
  function merke(n) { gehoert = gehoert.filter(function (x) { return x !== n; }); gehoert.push(n); if (gehoert.length > 4) gehoert.shift(); }
  function naechstes() { var L = [0, 1, 2, 3, 4, 5, 6].filter(function (n) { return gehoert.indexOf(n) < 0 && !(spielt && spielt.nr === n); }); return L[Math.random() * L.length | 0]; }
  function takt() {
    if (tot || !AC) return; var j = AC.currentTime, platz = opt && opt.ort && opt.ort(), weg = document.hidden || (platz && !platz.isConnected), will = soll && T.mus && !weg && !(opt && opt.fremd && opt.fremd());
    T.laeuft = will;
    if (!will) { if (spielt && spielt.q) { halt(spielt, 0.4); leer = Date.now(); } if (weg && AC.state === 'running' && Date.now() - leer > 700) AC.suspend(); return; }
    if (AC.state !== 'running') { AC.resume().catch(function () {}); return; }
    if (spielt && !spielt.q) an(spielt, j + 0.05, spielt.ab);   /* weiter, wo es aufgehört hat */
    if (wunsch >= 0) {
      if (spielt && spielt.nr === wunsch) wunsch = -1;
      else { if (!vor || vor.nr !== wunsch) lade(wunsch); else if (vor.buf) { halt(spielt, 1.2); an(vor, j + (spielt ? 0.35 : 0.05)); spielt = vor; vor = null; wunsch = -1; merke(spielt.nr); } return; }
    }
    if (!spielt) return; var rest = spielt.t0 + spielt.lang - j;
    if (rest < 30 && !vor) lade(naechstes());
    if (rest < 2.5 && vor && vor.buf) { an(vor, Math.max(j + 0.02, spielt.t0 + spielt.lang)); spielt = vor; vor = null; merke(spielt.nr); }
    else if (rest < 0.8) { var p = { nr: spielt.nr, buf: spielt.buf, lang: spielt.lang }; an(p, Math.max(j + 0.02, spielt.t0 + spielt.lang)); spielt = p; }   /* nichts Neues da (PC aus): dasselbe nochmal */
  }
  function wecken() { if (soll && AC && AC.state !== 'running' && !document.hidden) AC.resume().then(takt).catch(function () {}); }
  document.addEventListener('pointerup', wecken, true);
  /** an: spielen oder schweigen · nr: Lied zur Stadt oder zum Event (nur bei Wechsel beginnt es neu) */
  this.musik = function (ja, nr) { soll = !!ja; if (nr !== undefined && nr !== bestellt) { bestellt = nr; wunsch = nr; } if (soll && T.mus && !da()) return; if (!uhr) uhr = setInterval(takt, 400); takt(); };
  /** „Lied wechseln“ in den Einstellungen */
  this.weiter = function () { if (!da()) return; wunsch = naechstes(); sperre = 0; takt(); };
  this.lied = function () { var n = wunsch >= 0 ? wunsch : spielt ? spielt.nr : bestellt; return NAMEN[n] || ''; };
  this._musik = function () { return { spielt: spielt && { nr: spielt.nr, zeit: AC.currentTime - spielt.t0, lang: spielt.lang, an: !!spielt.q }, vor: vor && { nr: vor.nr, da: !!vor.buf }, wunsch: wunsch, gehoert: gehoert.slice(), AC: AC, mg: mg }; };
  this._spring = function (sek) { halt(spielt, 0.05); an(spielt, AC.currentTime + 0.05, sek); };   /* nur zum Prüfen */
  this.ende = function () { tot = true; clearInterval(uhr); document.removeEventListener('pointerup', wecken, true); spielt = vor = null; if (AC) AC.close().catch(function () {}); AC = null; };
};
})();
/* ================= Imbiss-Meile (Neubau 24.12.2026) – Kisten, Ausrüstung, Haustiere, Tresor =================
   Alles nur erspielt: Edelsteine, Zahnräder und Leckerli gibt es für Sterne, fertige Läden, Kisten und Events – nie für echtes Geld. */
(function () {
'use strict';
var K = window.MeileKern, D = window.MeileDaten;
var WIRK = {
  tI: ['Tu chef corre más', '%'], tA: ['Todos van más rápido', '%'], kI: ['Tu chef cocina más rápido', '%'], kA: ['Todos cocinan más rápido', '%'], sI: ['Listo al instante (tú)', '%', 1], sA: ['Listo al instante (todos)', '%', 1],
  pI: ['Perfecto si cocinas tú (oro, ×6)', '%', 1], pA: ['Perfecto para todos (oro, ×6)', '%', 1], dA: ['El plato sale doble', '%', 1], gA: ['Plato épico (×26)', '%', 1], nA: ['El cliente vuelve a pedir', '%', 1],
  trink: ['Recoge propinas cada', ' s', 2], bringt: ['Lo que tú sirves paga', '×', 3], pF: ['Platos perfectos pagan', '×', 3], bestell: ['Los clientes piden al instante', '', 4], gold: ['Clientes dorados (pagan ×16)', '%', 1]
};
function wirkText(k, v) { var w = WIRK[k]; return w[2] === 4 ? 'sí' : w[2] === 3 ? '×' + v : w[2] === 2 ? v + w[1] : (w[2] === 1 ? '' : '+') + v + w[1]; }
var CSS = '.me .mes-mk{position:absolute;left:-3px;bottom:-4px;display:flex;gap:1px;padding:1px 3px;border-radius:9px;background:#1d2338;box-shadow:0 0 0 1px rgba(255,255,255,.16);text-decoration:none}.me .mes-mk svg{width:15px;height:15px}.me .mes-wz{width:22px;height:22px;flex:none}' +
'.me .mes-buehne{position:relative;height:206px;margin:0 -9px;display:flex;align-items:center;justify-content:center;overflow:hidden}.me .mes-buehne::before{content:"";position:absolute;left:50%;top:50%;width:620px;height:620px;margin:-310px;background:repeating-conic-gradient(from 0deg,color-mix(in srgb,var(--r,#ffc933) 34%,transparent) 0 9deg,transparent 9deg 24deg);border-radius:50%;-webkit-mask:radial-gradient(circle,#000 12%,transparent 62%);mask:radial-gradient(circle,#000 12%,transparent 62%);opacity:var(--o,0);transition:opacity .3s}.me .mes-kiste{width:140px;height:140px;position:relative;cursor:pointer;animation:mesWarte 1.6s infinite ease-in-out}.me .mes-kiste.auf{animation:mesAuf .42s forwards ease-in}@keyframes mesWarte{0%,64%,100%{transform:none}70%{transform:rotate(-5deg) scale(1.03)}80%{transform:rotate(5deg) scale(1.03)}90%{transform:rotate(-3deg)}}@keyframes mesAuf{0%{transform:scale(1)}30%{transform:scale(.86,.8) rotate(-4deg)}60%{transform:scale(.9,.84) rotate(5deg)}100%{transform:scale(1.7);opacity:0}}' +
'.me .mes-fund{position:relative;width:140px;height:140px;border-radius:24px;background:radial-gradient(circle at 50% 34%,color-mix(in srgb,var(--r) 50%,#66719a),color-mix(in srgb,var(--r) 28%,#232a42) 84%);box-shadow:inset 0 0 0 3px var(--r),0 12px 26px rgba(20,24,50,.3);display:flex;align-items:center;justify-content:center;animation:mesFund .42s cubic-bezier(.2,1.5,.4,1)}.me .mes-fund img{width:116px;height:116px}@keyframes mesFund{from{transform:scale(.2) rotate(-14deg);opacity:0}}.me .mes-neu{position:absolute;right:-10px;top:-8px;background:linear-gradient(#f4d27a,#d7a23c);color:#2a2410;font-size:12px;font-weight:700;padding:3px 9px;border-radius:9px;box-shadow:0 2px 8px rgba(8,12,28,.4)}' +
'.me .mes-name{text-align:center;font-size:19px;line-height:1.1;margin:0}.me .mes-sorte{text-align:center;font-size:12.500px;font-weight:650;color:color-mix(in srgb,var(--r) 72%,#fff);margin:1px 0 7px}.me .mes-sam{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:4px 0 12px}.me .mes-sam .me-teil{width:52px}.me .mes-viele{gap:0}.me .mes-viele .mes-kiste{width:104px;height:104px}.me .mes-was{text-align:center;font-size:13px;color:var(--m);margin:0 0 9px}.me .mes-grp{display:flex;align-items:center;gap:8px;margin:11px 2px 7px;font-size:13px;color:color-mix(in srgb,var(--r) 72%,#fff)}.me .mes-grp::after{content:"";order:1;flex:1;height:1.5px;border-radius:1px;background:linear-gradient(90deg,var(--r),transparent);opacity:.55}.me .mes-grp span{order:2;color:var(--m);font-weight:650}.me .mes-alle .mes-sam{display:grid;grid-template-columns:repeat(auto-fill,minmax(56px,1fr));gap:9px;margin:0 2px 4px}.me .mes-alle .mes-sam>div{position:relative}.me .mes-alle .mes-sam .me-teil{width:100%}.me .mes-alle .mes-neu{right:-4px;top:-5px;font-size:9.500px;padding:1px 5px;border-radius:6px;pointer-events:none}.me .mes-neuda .mes-sam>div{animation:mesRein .3s backwards cubic-bezier(.3,1.5,.5,1)}@keyframes mesRein{from{opacity:0;transform:scale(.55)}}.me .mes-unten{position:sticky;bottom:calc(-12px - var(--ou));z-index:3;margin:6px -9px calc(-12px - var(--ou));padding:16px 9px calc(12px + var(--ou));background:linear-gradient(transparent,var(--p) 14px)}.me .mes-puppe{position:relative;height:182px;margin:-9px -9px 0;background:radial-gradient(circle at 50% 46%,#5f6f9c 0,#36405f 58%,#262e48 100%);display:flex;align-items:center;justify-content:center}.me .mes-puppe>img{height:180px;width:180px;margin-top:3px}.me .mes-puppe .me-teil{position:absolute;width:48px}.me .mes-puppe .me-teil:nth-of-type(1){left:16px;top:10px}.me .mes-puppe .me-teil:nth-of-type(2){left:16px;top:67px}.me .mes-puppe .me-teil:nth-of-type(3){left:16px;top:124px}.me .mes-puppe .me-teil:nth-of-type(4){right:16px;top:10px}.me .mes-puppe .me-teil:nth-of-type(5){right:16px;top:67px}.me .mes-puppe .me-teil:nth-of-type(6){right:16px;top:124px}' +
'.me .mes-geld{display:flex;gap:6px;margin:0 0 7px}.me .mes-geld span{flex:1;display:flex;align-items:center;justify-content:center;gap:5px;height:30px;border-radius:10px;background:var(--k);font-size:13.500px;font-weight:700;box-shadow:0 2px 6px rgba(8,12,28,.22)}.me .mes-geld i{width:18px;height:18px}.me .mes-bal{height:6px;border-radius:5px;background:var(--k2);overflow:hidden;margin-top:5px}.me .mes-bal u{display:block;height:100%;background:linear-gradient(90deg,#e0a93f,#f6d784)}.me .mes-tag{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:1px 0 8px}.me .mes-tag div{height:46px;border-radius:9px;background:var(--k);display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:10px;font-weight:600;color:var(--m);gap:2px}.me .mes-tag div i{width:21px;height:21px}.me .mes-tag .weg{background:rgba(45,187,133,.2);color:#5fdca6}.me .mes-tag .heut{box-shadow:inset 0 0 0 2px #f0c767;color:var(--t)}' +
'.me .mes-sorte~.me-reihe{position:sticky;bottom:0;z-index:2;background:var(--p);margin:0 -9px;padding:7px 9px 3px}.me-quer .me-mi .mes-buehne{height:112px!important}.me-quer .me-mi .mes-buehne .mes-fund{zoom:.72}.me-quer .me-mi .mes-name{margin-top:2px}.me .mes-oben{position:sticky;top:-9px;z-index:3;margin:-7px -9px 0;padding:7px 9px 7px;background:var(--p)}.me .me-knopf.mes-zwei{flex-direction:column;gap:1px;padding:5px 6px;line-height:1.15}.me .mes-zwei small{display:flex;align-items:center;gap:4px;font-size:13px;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}.me .mes-zwei small i{width:16px;height:16px}.me .mes-zwei small u{text-decoration:none;opacity:.78}.me .mes-zwei.me-arm small b{color:#ffab9c}' +
'.me .mes-ang{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin-bottom:9px}.me .mes-ang>div{text-align:center}.me .mes-ang .me-kauf{width:100%;min-width:0;height:30px;margin-top:6px;font-size:12.500px;padding:0 4px}.me .mes-ang .me-kauf i{width:14px;height:14px}.me.me-quer .mes-buehne{height:150px}.me.me-quer .mes-fund{width:120px;height:120px}.me.me-quer .mes-fund img{width:100px;height:100px}.me.me-quer .mes-kiste{width:110px;height:110px}' +
/* Höchste Stufe: Perlmutt. Der Rahmen schimmert langsam in Rosa, Hellblau, Flieder, Creme und Mint */
'.me{--perl:linear-gradient(118deg,#ffffff 0%,#ffb9dc 9%,#a9e4ff 20%,#ffffff 28%,#cdb6ff 38%,#ffeeb4 50%,#a6f3d8 61%,#ffffff 69%,#ffb9dc 80%,#a9e4ff 91%,#ffffff 100%)}.me .me-perl{background:radial-gradient(circle at 32% 20%,rgba(255,255,255,.8),rgba(255,255,255,0) 44%),linear-gradient(135deg,#dba9cb,#94bedd 28%,#a99ad6 54%,#d8c89c 78%,#8fcdb8);box-shadow:0 0 0 1px rgba(255,255,255,.34),0 0 13px rgba(222,206,255,.5),0 3px 8px rgba(8,12,28,.35)}' +
'.me .me-perl::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:3px;background:var(--perl) 0 0/320% 320%;-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);animation:mesPerl 9s linear infinite;pointer-events:none}.me .mes-fund.me-perl{box-shadow:0 0 0 1px rgba(255,255,255,.4),0 0 34px rgba(222,206,255,.6),0 12px 26px rgba(20,24,50,.3)}.me .mes-fund.me-perl::before{padding:6px}@keyframes mesPerl{to{background-position:320% 160%}}' +
'.me .me-perltext .mes-sorte{background:var(--perl) 0 0/320% 320%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:mesPerl 9s linear infinite;font-weight:700}.me .me-perltext .mes-buehne::before{background:repeating-conic-gradient(from 0deg,rgba(255,185,220,.42) 0 9deg,transparent 9deg 24deg,rgba(169,228,255,.42) 24deg 33deg,transparent 33deg 48deg,rgba(205,182,255,.46) 48deg 57deg,transparent 57deg 72deg,rgba(255,238,180,.4) 72deg 81deg,transparent 81deg 96deg,rgba(166,243,216,.4) 96deg 105deg,transparent 105deg 120deg)}@media (prefers-reduced-motion:reduce){.me .me-perl::before,.me .me-perltext .mes-sorte{animation:none}}';
window.MeileSchrank = function (a) {
  var S = a.S, M = a.M, SYM = a.SYM, W = a.wurzel, reiter = 'teile', T = window.MeileTeile, laeuft = null; if (!document.getElementById('mes-css')) { var st = document.createElement('style'); st.id = 'mes-css'; st.textContent = CSS; document.head.appendChild(st); }
  function sorte(s) { return D.SELTEN[s]; } function perl(s, k) { return D.SELTEN[s].perl ? ' ' + k : ''; } function tier(id) { return D.TIERE.filter(function (t) { return t.id === id; })[0]; }
  function bild(id) { return '<img alt="" src="' + T.bild(id) + '">'; } function prozent(x) { return x < 100 ? String(Math.round(x * 10) / 10).replace('.', ',') : K.zahl(x); }
  function kachel(id, o) { o = o || {}; var t = K.teil(id), n = M.inv[id] || 0, s = M.stufe[id] || 0; return '<button class="me-teil' + (o.ang && M.an[t.platz] === id ? ' me-ang' : '') + perl(t.s, 'me-perl') + '" style="--r:' + sorte(t.s).f + '" ' + (o.tot ? 'tabindex="-1"' : 'data-a="teil" data-t="' + id + '"') + ' aria-label="' + a.esc(t.n) + '" title="' + a.esc(t.n) + '">' + bild(id) + marken(t.w) + (s ? '<u>Nv. ' + s + '</u>' : '') + (o.ang && n > 1 ? '<em>' + n + '</em>' : '') + '</button>'; }
  function tierKachel(t, o) { o = o || {}; var n = M.tiere[t.id] || 0, s = M.stufe['tier:' + t.id] || 0; return '<button class="me-teil' + (M.tier === t.id && !o.solo ? ' me-ang' : '') + (n ? '' : ' me-gesperrt') + perl(t.s, 'me-perl') + '" style="--r:' + sorte(t.s).f + (n ? '' : ';opacity:.45;filter:grayscale(.8)') + '" data-a="tier" data-t="' + t.id + '" title="' + a.esc(t.n) + '">' + bild('tier:' + t.id) + marken(t.w) + (s ? '<u>Nv. ' + s + '</u>' : '') + '</button>'; }
  /* Gold, Doppelt, Episch: Welche Wirkung hat welches Zeichen? Kleine Zeichen auf der Kachel zeigen es ohne Antippen */
  var ZEICHEN = { pI: 'gut', pA: 'gut', pF: 'gut', dA: 'dop', gA: 'epi' };
  function marken(w) { var da = {}, h = ''; Object.keys(w).forEach(function (k) { var z = ZEICHEN[k]; if (z && !da[z]) { da[z] = 1; h += SYM[z]; } }); return h ? '<s class="mes-mk">' + h + '</s>' : ''; }
  function wirk(w) { return Object.keys(w).map(function (k) { return '<li>' + (ZEICHEN[k] ? '<i class="mes-wz">' + SYM[ZEICHEN[k]] + '</i>' : '') + WIRK[k][0] + '<b>' + wirkText(k, w[k]) + '</b></li>'; }).join(''); }
  function geld() { return '<div class="mes-geld mes-oben"><span title="Gemas"><i>' + SYM.edel + '</i>' + M.edel + '</span><span title="Engranajes: mejoran la ropa y los utensilios"><i>' + SYM.zahn + '</i>' + M.teile + '</span><span title="Golosinas: hacen crecer a las mascotas"><i>' + SYM.futter + '</i>' + M.futter + '</span></div>'; }

  /* Knopf mit Preis: oben was passiert, darunter „kostet / hast du“ */
  function preisKnopf(akt, id, text, sym, kost, hab, was) { var arm = kost > hab; return '<button class="me-knopf me-t mes-zwei' + (arm ? ' me-arm' : '') + '" data-a="' + akt + '" data-t="' + id + '" title="Cuesta ' + kost + ' ' + was + ', tienes ' + hab + '"><span>' + text + '</span><small><i>' + sym + '</i><b>' + kost + '</b><u>/ ' + hab + '</u></small></button>'; }
  /* beim Zurückkommen steht der Schrank noch da, wo man war */
  var merkY = 0; function merke() { if (a.ansicht() === 'aus') merkY = W.querySelector('.me-fi').scrollTop; }
  function heim(r) { return function () { ausruestung(r, merkY); }; }

  /* ================= Fenster „Ausrüstung“ ================= */
  function ausruestung(t, hin) {
    reiter = t || reiter; var h = '', b = K.boni(M), tabs = '<div class="me-tabs">' + [['teile', 'Ropa', K.verschmelzbar(M).length || besser()], ['tiere', 'Mascotas', 0], ['tresor', 'Bóveda', D.TRESOR.some(function (x) { return kostet(x) <= M.edel && (M.tresor[x.id] || 0) < x.max; }) ? 1 : 0]].map(function (x) { return '<button class="' + (reiter === x[0] ? 'an' : '') + '" data-a="tab" data-t="' + x[0] + '">' + x[1] + (x[2] ? '<span class="me-zahl" style="min-width:14px;height:14px;padding:0;right:4px;top:-4px"></span>' : '') + '</button>'; }).join('') + '</div>';
    if (reiter === 'teile') {
      h = '<div class="mes-puppe"><img alt="Tu chef" src="' + T.figur(M.an, M.tier) + '">' + Object.keys(D.PLAETZE).map(function (p) { return M.an[p] ? kachel(M.an[p]) : '<button class="me-teil me-lr" disabled><span class="mes-schatten">' + bild(p + ':' + ({ hut: 2 }[p] || 0)) + '</span><small>' + D.PLAETZE[p] + '</small></button>'; }).join('') + (M.tier ? tierKachel(tier(M.tier), { solo: 1 }) : '<button class="me-teil me-lr" data-a="tab" data-t="tiere"><span class="mes-schatten">' + bild('tier:' + D.TIERE[0].id) + '</span><small>Mascota</small></button>') + '</div>' + '<div class="me-plus" style="margin-top:10px"><b class="me-t">+' + prozent(b.gewinn) + ' %</b><span>más dinero por cada plato, en todos los locales y para siempre</span></div>' + window.MeileListe.glanz(b, SYM) + geld();
      var v = K.verschmelzbar(M), l = []; h += '<div class="me-reihe"><button class="me-knopf me-t me-blau" data-a="bestes">Ponerse lo mejor</button><button class="me-knopf me-t ' + (v.length ? 'me-gelb' : 'me-arm') + '" data-a="schmelz">Unir 3 en 1' + (v.length ? ' (' + v.length + ')' : '') + '</button></div>';
      Object.keys(M.inv).forEach(function (id) { if (M.inv[id] > 0 && K.teil(id)) l.push(id); }); l.sort(function (x, y) { return K.teil(y).s - K.teil(x).s || (x < y ? -1 : 1); }); h += '<div class="me-ue">Tu armario · ' + l.length + ' de ' + Object.keys(D.TEILE).reduce(function (n, p) { return n + D.TEILE[p].length; }, 0) + ' encontrados</div>' + (l.length ? '<div class="me-gitter">' + l.map(function (id) { return kachel(id, { ang: 1 }); }).join('') + '</div>' : '<div class="me-leer">Todavía vacío. Las piezas vienen en cajas, y hay cajas por cada local terminado.</div>');
    } else if (reiter === 'tiere') {
      h = geld() + '<div class="me-plus"><span style="font-size:14px">Una mascota siempre te acompaña. Crece con golosinas. Los huevos se ganan al terminar locales y en eventos.</span></div><div class="me-gitter" style="grid-template-columns:repeat(auto-fill,minmax(84px,1fr))">' + D.TIERE.map(function (t) { return tierKachel(t); }).join('') + '</div>' + (M.ei ? '<button class="me-knopf me-t me-gelb" data-a="kisten" style="margin-top:14px">' + M.ei + (M.ei > 1 ? ' huevos:' : ' huevo:') + ' incubar</button>' : '');
    } else {
      h = geld() + D.TRESOR.map(function (t) { var s = M.tresor[t.id] || 0, p = kostet(t), voll = s >= t.max; return '<div class="me-zeile"><i>' + tresorBild(t.id) + '</i><span><b>' + t.n + '</b><small>' + t.t + '</small><small style="color:var(--t)">' + wert(t, s) + (voll ? '' : ' <span style="color:#5fdca6">→ ' + wert(t, s + 1) + '</span>') + '</small></span>' + (voll ? '<b style="color:#5fdca6;font-size:14px">Máx.</b>' : '<button class="me-kauf me-lila' + (p > M.edel ? ' me-arm' : '') + '" data-a="tresor" data-t="' + t.id + '"><i>' + SYM.edel + '</i>' + p + '</button>') + '</div>'; }).join('');
    }
    var y = W.querySelector('.me-fi') && a.ansicht() === 'aus' && W._reiter === reiter ? W.querySelector('.me-fi').scrollTop : hin || 0; W._reiter = reiter; a.fenster('aus', 'Equipo', h, { tabs: tabs }); W.querySelector('.me-fi').scrollTop = y;
  }
  function besser() { var m = { inv: M.inv, an: Object.assign({}, M.an), stufe: M.stufe }; return K.bestesAn(m); }
  function kostet(t) { return Math.round(t.p * Math.pow(t.pw, M.tresor[t.id] || 0)); }
  function wert(t, s) { var w = t.w(s), z = t.e === '' ? K.zahl(w) : String(Math.round(w * 100) / 100).replace('.', ','); return t.e === '×' ? '×' + z : z + t.e; }
  function bis(id) { var t = id.indexOf('tier:') === 0 ? tier(id.slice(5)) : K.teil(id); return 10 + t.s * 5; }

  /* ---------- ein Teil / ein Tier ansehen ---------- */
  function zeigeTeil(id) {
    var t = K.teil(id), s = M.stufe[id] || 0, an = M.an[t.platz] === id, kost = K.stufenKosten(s), voll = s >= bis(id); merke(); a.fenster('teil', D.PLAETZE[t.platz], '<div class="' + perl(t.s, 'me-perltext') + '" style="--r:' + sorte(t.s).f + '"><div class="mes-buehne" style="--o:.8;height:206px"><div class="mes-fund' + perl(t.s, 'me-perl') + '">' + bild(id) + '</div></div><h3 class="mes-name me-t">' + a.esc(t.n) + '</h3><div class="mes-sorte">' + sorte(t.s).n + (s ? ' · Nivel ' + s : '') + '</div><ul class="me-wirk"><li>Más dinero por todo<b>+' + prozent(K.teilGewinn(t, s)) + ' %</b></li>' + wirk(t.w) + '</ul><div class="me-reihe"><button class="me-knopf me-t me-blau" data-a="anziehen" data-t="' + id + '">' + (an ? 'Quitar' : 'Ponerse') + '</button>' + (voll ? '<button class="me-knopf me-t me-arm" disabled>Nivel máximo</button>' : preisKnopf('stufe', id, 'Nivel ' + (s + 1), SYM.zahn, kost, M.teile, 'Engranajes')) + '</div></div>', { mitte: 1, zurueck: heim('teile') });
  }
  function zeigeTier(id) {
    var t = tier(id), n = M.tiere[id] || 0, k = 'tier:' + id, s = M.stufe[k] || 0, kost = Math.round(2 * Math.pow(1.3, s)), voll = s >= bis(k); merke(); a.fenster('tier', 'Mascota', '<div class="' + perl(t.s, 'me-perltext') + '" style="--r:' + sorte(t.s).f + '"><div class="mes-buehne" style="--o:' + (n ? 0.8 : 0) + ';height:206px"><div class="mes-fund' + perl(t.s, 'me-perl') + '"' + (n ? '' : ' style="filter:grayscale(1);opacity:.6"') + '>' + bild(k) + '</div></div><h3 class="mes-name me-t">' + t.n + '</h3><div class="mes-sorte">' + sorte(t.s).n + (s ? ' · Nivel ' + s : '') + '</div><p style="text-align:center;margin:0 0 8px;color:var(--m)">' + t.t + '</p><ul class="me-wirk"><li>Más dinero por todo<b>+' + prozent(K.tierGewinn(t.s, s)) + ' %</b></li>' + wirk(t.w) + '</ul>' + (n ? '<div class="me-reihe"><button class="me-knopf me-t me-blau" data-a="mitnehmen" data-t="' + id + '">' + (M.tier === id ? 'Dejar en casa' : 'Llevar') + '</button>' + (voll ? '<button class="me-knopf me-t me-arm" disabled>Ya creció</button>' : preisKnopf('fuettern', id, 'Alimentar', SYM.futter, kost, M.futter, 'Golosinas')) + '</div>' : '<div class="me-leer" style="padding:4px 0 12px">Con algo de suerte sale de un huevo.</div>') + '</div>', { mitte: 1, zurueck: heim('tiere') });
  }

  /* ================= Kisten ================= */
  function tagNr() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); }
  var TAGE = [['edel', 5], ['kk', 1], ['teile', 15], ['kk', 2], ['futter', 8], ['edel', 15], ['gk', 1]];
  function lohnBild(k) { return k === 'edel' ? SYM.edel : k === 'teile' ? SYM.zahn : k === 'futter' ? SYM.futter : k === 'ei' ? a.eiSvg() : a.kisteSvg(k === 'gk' ? 1 : 0); }
  var LN = { edel: 'Gemas', teile: 'Engranajes', futter: 'Golosinas', kk: 'caja pequeña', gk: 'caja grande', ei: 'Huevo de mascota' };
  function serie() { return S.gTag === tagNr() - 1 || S.gTag === tagNr() ? S.gSerie || 0 : 0; }
  /* Tages-Angebote: vier feste Teile, jeden Tag andere */
  function angebote() { var t = tagNr(), r = (t * 7919 + 13) >>> 0, l = []; function z() { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; } var P = Object.keys(D.PLAETZE); [1, 1 + (z() < 0.5 ? 1 : 0), 2, z() < 0.3 ? 4 : 3].forEach(function (s) { var p, q, n = 0, id; do { p = P[(z() * 5) | 0]; q = D.TEILE[p].map(function (x, i) { return [x, i]; }).filter(function (x) { return x[0][1] === s; }); id = p + ':' + q[(z() * q.length) | 0][1]; } while (n++ < 9 && l.some(function (x) { return x.id === id; })); l.push({ id: id, teile: s < 3, p: [0, 18, 55, 160, 620][s] }); }); return l; }
  function kisten() {
    var h = geld(), g = a.geschenkDa(), se = serie(), heut = g ? se % 7 : (se + 6) % 7; if (!S.angTag || S.angTag !== tagNr()) { S.angTag = tagNr(); S.angWeg = []; }
    h += '<div class="me-ue">Regalo del día</div><div class="mes-tag">' + TAGE.map(function (t, i) { return '<div class="' + (i < heut || i === heut && !g ? 'weg' : i === heut ? 'heut' : '') + '"><i>' + (i < heut || i === heut && !g ? SYM.haken : lohnBild(t[0])) + '</i>' + (t[1] > 1 ? '×' + t[1] : i < 6 ? 'Día ' + (i + 1) : '¡Súper!') + '</div>'; }).join('') + '</div>' + (g ? '<button class="me-knopf me-t me-gelb" data-a="geschenk" style="margin-bottom:14px">Recoger regalo</button>' : '');
    function zeile(art, n, name, unter, preis, svg) { return '<div class="me-zeile"><i style="background:none;padding:0">' + svg + (n ? '<em>' + n + '</em>' : '') + '</i><span><b>' + name + '</b><small>' + unter + '</small></span>' + (n ? '<button class="me-kauf" data-a="auf" data-t="' + art + '">Abrir</button>' : '<button class="me-kauf me-lila' + (preis > M.edel ? ' me-arm' : '') + '" data-a="kaufkiste" data-t="' + art + '"><i>' + SYM.edel + '</i>' + preis + '</button>') + '</div>'; }
    var alle = M.kk + M.gk + M.ei; h += '<div class="me-ue">Cajas</div>' + (alle > 1 ? '<button class="me-knopf me-t" data-a="alleauf" data-t="" style="margin-bottom:8px">Abrir las ' + alle + '</button>' : '') + zeile('kk', M.kk, 'Caja pequeña', '1 pieza y engranajes', K.PREISE.klein, a.kisteSvg(0)) + zeile('gk', M.gk, 'Caja grande', '3 piezas; al menos una de cada cuatro trae algo magistral. Las cajas mejoran con cada ciudad nueva', K.PREISE.gross, a.kisteSvg(1)) + zeile('ei', M.ei, 'Huevo de mascota', 'Una mascota y golosinas; al menos uno de cada ' + K.EI_SICHER + ' es divino o mejor', K.PREISE.ei, a.eiSvg());
    h += '<div class="me-ue" style="margin-top:14px">Solo por hoy</div><div class="mes-ang">' + angebote().map(function (x, i) { var weg = S.angWeg.indexOf(i) >= 0, arm = x.p > (x.teile ? M.teile : M.edel); return '<div>' + kachel(x.id, { tot: 1 }).replace('<button', '<button data-a="blick" data-t="' + x.id + '"') + '<button class="me-kauf ' + (x.teile ? '' : 'me-lila') + (weg || arm ? ' me-arm' : '') + '" ' + (weg ? 'disabled' : 'data-a="angebot" data-t="' + i + '"') + '>' + (weg ? 'Comprado' : '<i>' + (x.teile ? SYM.zahn : SYM.edel) + '</i>' + x.p) + '</button></div>'; }).join('') + '</div><div class="me-leer" style="padding:4px 10px">Todo aquí se gana jugando, nunca con dinero real.</div>';
    a.fenster('kisten', 'Cajas', h);
  }
  function gib(k, n) { M[k] = (M[k] || 0) + n; }
  function geschenk() { if (!a.geschenkDa()) return; var t = TAGE[serie() % 7]; S.gSerie = serie() + 1; S.gTag = tagNr(); S.geschenk = a.heute(); gib(t[0], t[1]); if (t[0] !== 'edel') gib('edel', 3); a.ton.spiele('selten', 1); a.vib(25); a.sichern(); a.meld('+' + t[1] + ' ' + (t[0] === 'kk' && t[1] > 1 ? 'cajas pequeñas' : LN[t[0]]) + (t[0] !== 'edel' ? ' y 3 gemas' : ''), lohnBild(t[0])); a.neu(); kisten(); }
  function ziehen(art, still) { var l = [], ex = {}, i, id; function eins(k) { var neu = !M.inv[id = K.ziehe(M, k)] || M.inv[id] === 1 && !(M.ent || {})[id]; M.ent = M.ent || {}; if (!M.ent[id]) { M.ent[id] = 1; neu = true; } else neu = false; l.push({ id: id, neu: neu }); } if (art === 'kk') { M.kk--; eins('klein'); ex.teile = 2 + ((Math.random() * 4) | 0); if (Math.random() < 0.35) ex.edel = 1 + ((Math.random() * 3) | 0); if (Math.random() < 0.25) ex.futter = 1; } else if (art === 'gk') { M.gk--; for (i = 0; i < 3; i++) eins('gross'); ex.teile = 14 + ((Math.random() * 10) | 0); ex.futter = 2 + ((Math.random() * 3) | 0); } else if (art === 'gold') { eins('gold'); } else { M.ei--; var hat = Object.keys(M.tiere), t = K.zieheTier(M), da = hat.indexOf(t) >= 0; ex.futter = da ? [6, 10, 18, 40, 100, 200, 400, 800][tier(t).s] : 3; l.push({ tier: t, neu: !da }); if (!M.tier) M.tier = t; } for (i in ex) gib(i, ex[i]); if (!still) { if (a.zaehle) a.zaehle('kiste'); a.sichern(); } return { l: l, ex: ex, art: art }; }
  function oeffnen(art) {
    if (!M[art]) return; laeuft = { art: art, st: 0, i: 0 }; var svg = art === 'ei' ? a.eiSvg() : a.kisteSvg(art === 'gk' ? 1 : 0); a.fenster('oeffnen', art === 'ei' ? 'Huevo de mascota' : art === 'gk' ? 'Caja grande' : 'Caja pequeña', '<div class="mes-buehne"><div class="mes-kiste" data-a="knack">' + svg + '</div></div><button class="me-knopf me-t me-gelb" data-a="knack">Abrir</button>' + (M[art] > 1 ? '<button class="me-knopf me-t me-blau" data-a="alleauf" data-t="' + art + '" style="margin-top:8px">Abrir las ' + M[art] + '</button>' : ''), { mitte: 1, zurueck: function () { laeuft = null; kisten(); } }); var kn = W.querySelector('.mes-kiste'); kn.onclick = function (e) { e.stopPropagation(); knack(); };
  }
  function knack() {
    var z = laeuft; if (!z || z.st === 1) return; if (z.st === 0) { z.st = 1; W.querySelectorAll('.me-x,[data-a=alleauf]').forEach(function (b) { b.style.visibility = 'hidden'; }); var k = W.querySelector('.mes-kiste'); if (k) k.classList.add('auf'); a.ton.spiele('kiste'); a.vib(20); z.erg = ziehen(z.art); z.i = 0; setTimeout(function () { if (laeuft === z) { z.st = 2; fund(); } }, 400); } else { z.i++; if (z.i < z.erg.l.length) fund(); else { laeuft = null; a.neu(); if (M[z.art] > 0) oeffnen(z.art); else kisten(); } }
  }
  /* Alle auf einmal: kurz aufspringen lassen, dann zeigt eine Übersicht alles, was drin war – das Beste zuerst */
  function alleOeffnen(t) {
    var arten = (t ? [t] : ['kk', 'gk', 'ei']).filter(function (x) { return M[x] > 0; }), z, n = 0, da = {}, ex = {}, best = 0; if (!arten.length || laeuft && laeuft.st === 1) return;
    z = laeuft = { art: 'alle', st: 1, i: 0, zahl: {} };
    a.fenster('oeffnen', 'Abrir cajas', '<div class="mes-buehne mes-viele">' + arten.map(function (x) { return '<div class="mes-kiste auf">' + (x === 'ei' ? a.eiSvg() : a.kisteSvg(x === 'gk' ? 1 : 0)) + '</div>'; }).join('') + '</div>', { mitte: 1, fest: 1 }); a.ton.spiele('kiste'); a.vib(20);
    arten.forEach(function (x) { z.zahl[x] = M[x]; while (M[x] > 0 && n < 5000) { var r = ziehen(x, 1), k; n++; r.l.forEach(function (y) { var id = y.tier ? 'tier:' + y.tier : y.id, e = da[id] || (da[id] = { id: id, tier: y.tier, n: 0, neu: false, s: (y.tier ? tier(y.tier) : K.teil(y.id)).s }); e.n++; e.neu = e.neu || y.neu; best = Math.max(best, e.s); }); for (k in r.ex) ex[k] = (ex[k] || 0) + r.ex[k]; } });
    z.erg = { l: Object.keys(da).map(function (k) { return da[k]; }).sort(function (x, y) { return y.s - x.s || (y.tier ? 1 : 0) - (x.tier ? 1 : 0) || y.neu - x.neu || y.n - x.n; }), ex: ex }; if (a.zaehle) a.zaehle('kiste', n); a.sichern();
    setTimeout(function () { if (laeuft !== z) return; laeuft = null; a.neu(); a.ton.spiele('selten', best); if (best >= 3) { a.konfetti(); a.vib([30, 50, 60]); } uebersicht(z); }, 420);
  }
  function uebersicht(z) {
    var i = 0, alt = -1, q = z.zahl, was = [], h, gut = besser(), stk = 0; if (q.kk) was.push(q.kk + (q.kk > 1 ? ' cajas pequeñas' : ' caja pequeña')); if (q.gk) was.push(q.gk + (q.gk > 1 ? ' cajas grandes' : ' caja grande')); if (q.ei) was.push(q.ei + (q.ei > 1 ? ' huevos de mascota' : ' huevo de mascota'));
    z.erg.l.forEach(function (x) { stk += x.n; });
    h = '<p class="mes-was">' + was.join(', ').replace(/, ([^,]*)$/, ' y $1') + '</p><div class="mes-geld">' + Object.keys(z.erg.ex).map(function (k) { return '<span title="' + LN[k] + '"><i>' + lohnBild(k) + '</i>+' + z.erg.ex[k] + '</span>'; }).join('') + '</div><div class="mes-alle mes-neuda">';
    z.erg.l.forEach(function (x) {
      if (x.s !== alt) { var m = 0; z.erg.l.forEach(function (y) { if (y.s === x.s) m += y.n; }); h += (alt >= 0 ? '</div>' : '') + '<div class="mes-grp" style="--r:' + sorte(x.s).f + '"><b>' + sorte(x.s).n + '</b><span>' + m + '</span></div><div class="mes-sam">'; alt = x.s; }
      var k = x.tier ? tierKachel(tier(x.tier), { solo: 1 }).replace('data-a="tier" data-t="', 'data-a="blick" data-t="tier:') : kachel(x.id, { tot: 1 }).replace('tabindex="-1"', 'data-a="blick" data-t="' + x.id + '"');
      h += '<div style="animation-delay:' + Math.min(i++ * 28, 700) + 'ms">' + k.replace(/<\/button>$/, (x.n > 1 ? '<em>×' + x.n + '</em>' : '') + '</button>') + (x.neu ? '<span class="mes-neu">NUEVO</span>' : '') + '</div>';
    });
    h += '</div></div><div class="me-reihe mes-unten">' + (gut ? '<button class="me-knopf me-t" data-a="allebest">Ponerse lo mejor</button>' : '') + '<button class="me-knopf me-t me-blau" data-a="kisten">Listo</button></div>';
    a.fenster('oeffnen', '¡Esto había dentro!', h, { mitte: 1, zurueck: kisten });
  }
  function fund() {
    var z = laeuft, x = z.erg.l[z.i], t = x.tier ? tier(x.tier) : K.teil(x.id), id = x.tier ? 'tier:' + x.tier : x.id, s = sorte(t.s), letzt = z.i === z.erg.l.length - 1, ex = z.erg.ex, besserAls = !x.tier && (!M.an[t.platz] || K.teilWert(t, M.stufe[id] || 0) > K.teilWert(K.teil(M.an[t.platz]), M.stufe[M.an[t.platz]] || 0)); a.ton.spiele('selten', t.s); if (t.s >= 3) { a.konfetti(); a.vib([30, 50, 60]); }
    var h = '<div class="' + perl(t.s, 'me-perltext') + '" style="--r:' + s.f + '"><div class="mes-buehne" style="--o:' + Math.min(1, 0.45 + t.s * 0.11) + '"><div class="mes-fund' + perl(t.s, 'me-perl') + '">' + bild(id) + (x.neu ? '<span class="mes-neu">NUEVO</span>' : '') + '</div></div><h3 class="mes-name me-t">' + a.esc(t.n) + '</h3><div class="mes-sorte">' + s.n + (x.tier ? '' : ' · ' + D.PLAETZE[t.platz]) + '</div><ul class="me-wirk"><li>Más dinero por todo<b>+' + prozent(x.tier ? K.tierGewinn(t.s) : s.g) + ' %</b></li>' + wirk(t.w) + '</ul>' + (letzt ? '<div class="mes-geld">' + Object.keys(ex).map(function (k) { return '<span><i>' + lohnBild(k) + '</i>+' + ex[k] + '</span>'; }).join('') + '</div>' : '') + '<div class="me-reihe">' + (besserAls ? '<button class="me-knopf me-t" data-a="gleichan" data-t="' + id + '">Ponerse</button>' : x.tier && M.tier !== x.tier ? '<button class="me-knopf me-t" data-a="gleichtier" data-t="' + x.tier + '">Llevar</button>' : '') + '<button class="me-knopf me-t me-blau" data-a="knack">Siguiente' + (letzt ? '' : ' (' + (z.i + 1) + '/' + z.erg.l.length + ')') + '</button></div></div>';
    a.fenster('oeffnen', x.tier ? '¡Ha nacido!' : '¡Encontrado!', h, { mitte: 1, fest: 1 });
  }
  function schmelzen() {
    var v = K.verschmelzbar(M), l = [], n = 0; if (!v.length) { a.ton.spiele('nein'); a.meld('Necesitas 3 piezas de la misma rareza para el mismo lugar', SYM.hemd); return; } while (v.length && n < 60) { var id = K.verschmelze(M, v[0]); M.ent = M.ent || {}; M.ent[id] = 1; l.push(id); n++; v = K.verschmelzbar(M); } a.sichern(); a.neu(); a.ton.spiele('selten', K.teil(l[l.length - 1]).s); a.vib(30); l = l.filter(function (id, i) { return M.inv[id] > 0 && l.indexOf(id) === i; }).sort(function (x, y) { return K.teil(y).s - K.teil(x).s; }).slice(0, 12);
    a.fenster('schmelz', 'De 3 a 1', '<p style="text-align:center;color:var(--m);margin:4px 0 12px">Cada tres piezas iguales se unieron en una mejor:</p><div class="mes-sam">' + l.map(function (id) { return kachel(id, { tot: 1 }); }).join('') + '</div><div class="me-reihe"><button class="me-knopf me-t" data-a="bestes">Ponerse lo mejor</button><button class="me-knopf me-t me-blau" data-a="aus2">Al armario</button></div>', { mitte: 1, zurueck: heim('teile') });
  }
  function fertig() { a.sichern(); a.neu(); }
  function klick(x, b) {
    var t = b.dataset.t; if (x === 'tab') ausruestung(t); else if (x === 'aus2') ausruestung(); else if (x === 'teil') zeigeTeil(t); else if (x === 'alleauf') alleOeffnen(t); else if (x === 'allebest') { var nb = K.bestesAn(M); if (nb) { a.ton.spiele('up'); fertig(); a.meld(nb === 1 ? 'Te pusiste una pieza mejor' : nb + ' piezas mejores puestas', SYM.hemd); } b.remove(); } else if (x === 'blick' && t.indexOf('tier:') === 0) { var ti = tier(t.slice(5)); a.meld(ti.n + ' · ' + sorte(ti.s).n + ' · +' + prozent(K.tierGewinn(ti.s)) + ' % dinero', SYM.futter); } else if (x === 'blick') { var e = K.teil(t); a.meld(e.n + ' · ' + sorte(e.s).n + ' · +' + prozent(K.teilGewinn(e, 0)) + ' % dinero', SYM.hemd); } else if (x === 'tier') zeigeTier(t);
    else if (x === 'bestes') { var n = K.bestesAn(M); if (n) { a.ton.spiele('up'); fertig(); a.meld(n === 1 ? 'Te pusiste una pieza mejor' : n + ' piezas mejores puestas', SYM.hemd); } else a.meld('Ya llevas lo mejor', SYM.hemd); ausruestung('teile'); }
    else if (x === 'schmelz') schmelzen(); else if (x === 'anziehen') { var p = K.teil(t).platz; if (M.an[p] === t) delete M.an[p]; else M.an[p] = t; a.ton.spiele('up'); fertig(); ausruestung('teile'); }
    else if (x === 'stufe') { var s = M.stufe[t] || 0, k = K.stufenKosten(s); if (s >= bis(t) || k > M.teile) { a.ton.spiele('nein'); if (s < bis(t)) a.meld('Faltan ' + (k - M.teile) + ' engranajes: hay en cada caja', SYM.zahn); return; } M.teile -= k; M.stufe[t] = s + 1; a.ton.spiele('stern'); a.vib(18); fertig(); zeigeTeil(t); }
    else if (x === 'mitnehmen') { M.tier = M.tier === t ? '' : t; a.ton.spiele('up'); fertig(); ausruestung('tiere'); } else if (x === 'fuettern') { var q = 'tier:' + t, s2 = M.stufe[q] || 0, k2 = Math.round(2 * Math.pow(1.3, s2)); if (s2 >= bis(q) || k2 > M.futter) { a.ton.spiele('nein'); if (s2 < bis(q)) a.meld('Faltan ' + (k2 - M.futter) + ' golosinas', SYM.futter); return; } M.futter -= k2; M.stufe[q] = s2 + 1; a.ton.spiele('stern'); a.vib(18); fertig(); zeigeTier(t); }
    else if (x === 'tresor') { var v = D.TRESOR.filter(function (y) { return y.id === t; })[0], pr = kostet(v); if (pr > M.edel) { a.ton.spiele('nein'); a.meld('Faltan ' + (pr - M.edel) + ' gemas: cada estrella da una', SYM.edel); return; } M.edel -= pr; M.tresor[t] = (M.tresor[t] || 0) + 1; a.ton.spiele('stern'); a.vib(18); fertig(); ausruestung('tresor'); }
    else if (x === 'auf') oeffnen(t); else if (x === 'knack') knack(); else if (x === 'gleichan') { M.an[K.teil(t).platz] = t; a.ton.spiele('up'); fertig(); knack(); } else if (x === 'gleichtier') { M.tier = t; a.ton.spiele('up'); fertig(); knack(); }
    else if (x === 'kaufkiste') { var pk = { kk: K.PREISE.klein, gk: K.PREISE.gross, ei: K.PREISE.ei }[t]; if (pk > M.edel) { a.ton.spiele('nein'); a.meld('Faltan ' + (pk - M.edel) + ' gemas', SYM.edel); return; } M.edel -= pk; M[t]++; fertig(); oeffnen(t); }
    else if (x === 'angebot') { var an = angebote()[+t], w = an.teile ? 'teile' : 'edel'; if (S.angWeg.indexOf(+t) >= 0) return; if (an.p > M[w]) { a.ton.spiele('nein'); a.meld('Faltan ' + (an.p - M[w]) + ' ' + LN[w], lohnBild(w)); return; } M[w] -= an.p; S.angWeg.push(+t); M.inv[an.id] = (M.inv[an.id] || 0) + 1; M.ent = M.ent || {}; M.ent[an.id] = 1; a.ton.spiele('selten', K.teil(an.id).s); a.vib(25); fertig(); a.meld(K.teil(an.id).n + ' ya es tuyo!', SYM.hemd); kisten(); }
    else if (x === 'geschenk') geschenk();
  }

  /* ---------- Tresor-Bilder ---------- */
  function Bi(h) { return '<svg viewBox="0 0 48 48" aria-hidden="true">' + h + '</svg>'; }
  function tresorBild(id) { return Bi({
    glas: '<path d="M12 14h24l-2 26a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z" fill="#d6ecf7" stroke="#8fb6cc" stroke-width="2"/><path d="M14 28h20l-1 12a3 3 0 0 1-3 2.500H18a3 3 0 0 1-3-2.500z" fill="#ffc933"/><rect x="10" y="8" width="28" height="7" rx="3" fill="#8d9bb0"/><circle cx="24" cy="6" r="5" fill="#ffc933" stroke="#b8740f" stroke-width="1.500"/>',
    schub: '<path d="M24 5a3 3 0 0 1 3 3c6 1.500 10 6.500 10 13v10l4 5H7l4-5V21c0-6.500 4-11.500 10-13a3 3 0 0 1 3-3z" fill="#ffc933" stroke="#b8740f" stroke-width="2"/><path d="M19 39h10a5 5 0 0 1-10 0z" fill="#b8740f"/><path d="m26 14-7 11h5l-2 8 8-12h-5z" fill="#ff5a4a"/>',
    dauer: '<path d="M24 6c9 0 15 13 15 22a15 15 0 0 1-30 0C9 19 15 6 24 6z" fill="#fff" stroke="#c9d3e0" stroke-width="2"/><path d="M9 27h30a15 15 0 0 1-30 0z" fill="#ff7a6a"/><path d="M24 22v9l6 3" stroke="#2c3350" stroke-width="3" stroke-linecap="round" fill="none"/>',
    uhr: '<path d="M12 6h24M12 42h24" stroke="#a8702c" stroke-width="5" stroke-linecap="round"/><path d="M15 8h18c0 9-6 11-6 16s6 7 6 16H15c0-9 6-11 6-16s-6-7-6-16z" fill="#d6ecf7" stroke="#8fb6cc" stroke-width="2"/><path d="M18 14h12c-1 4-5 6-6 9-1-3-5-5-6-9zM17 39c0-4 4-6 7-8 3 2 7 4 7 8z" fill="#f0b23e"/>',
    messer: '<circle cx="24" cy="24" r="18" fill="#3b4a86"/><path d="M29 11a13 13 0 1 0 8 19 11 11 0 0 1-8-19z" fill="#ffe08a"/><path d="m33 12 1.500 3 3 .500-2.200 2.200.500 3-2.800-1.500-2.800 1.500.500-3-2.200-2.200 3-.500z" fill="#fff"/>',
    kasse: '<rect x="7" y="22" width="34" height="19" rx="4" fill="#5f9ad8"/><path d="M12 10h16v13H12z" fill="#dff1fa" stroke="#8fb6cc" stroke-width="2"/><rect x="11" y="27" width="12" height="9" rx="2" fill="#fff"/><path d="M28 28h9M28 32h9M28 36h9" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/><path d="m36 6-6 9h4l-2 7 7-10h-4z" fill="#ffc933" stroke="#b8740f" stroke-width="1.200"/>',
    schwein: '<ellipse cx="23" cy="26" rx="16" ry="12" fill="#ff9fb0"/><circle cx="36" cy="24" r="7" fill="#ffb3c0"/><ellipse cx="41" cy="25" rx="3" ry="4" fill="#ff8296"/><path d="M14 35v6M30 36v5" stroke="#ff8296" stroke-width="5" stroke-linecap="round"/><path d="M30 13l5 1-2 6z" fill="#ff8296"/><circle cx="35" cy="21" r="1.600" fill="#2c3350"/><path d="M18 17h9" stroke="#b34a5e" stroke-width="3" stroke-linecap="round"/><circle cx="22" cy="8" r="5" fill="#ffc933" stroke="#b8740f" stroke-width="1.500"/>',
    teppich: '<path d="M16 8h16l10 34H6z" fill="#d8304a"/><path d="M19 8h10l6 34H13z" fill="#f0506a"/><path d="M8 14v20M40 14v20" stroke="#ffc933" stroke-width="3.500" stroke-linecap="round"/><circle cx="8" cy="12" r="3.500" fill="#ffc933"/><circle cx="40" cy="12" r="3.500" fill="#ffc933"/>',
    koffer: '<rect x="5" y="15" width="38" height="25" rx="5" fill="#46536b"/><path d="M17 15v-4a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4" stroke="#2c3350" stroke-width="3.500" fill="none"/><path d="M5 25h38" stroke="#2c3350" stroke-width="2.500"/><rect x="20" y="21" width="8" height="8" rx="2" fill="#ffc933"/><path d="M10 15v-3h8v3z" fill="#6fbf5a"/>',
    start: '<path d="M10 44V6" stroke="#8d9bb0" stroke-width="4" stroke-linecap="round"/><path d="M12 7h28l-6 8 6 8H12z" fill="#4fae5a"/><circle cx="24" cy="15" r="6" fill="#ffc933" stroke="#b8740f" stroke-width="1.500"/>'
  }[id] || ''); }

  return {
    kisten: kisten, ausruestung: ausruestung, klick: klick, oeffnen: oeffnen,
    /* Aussehen des eigenen Flitzers im Laden */
    aussehen: function (m) { var an = M.an; m.ich = { hut: an.hut || '', kleid: an.kleid || '', schuh: an.schuh || '', werk: an.werk || '', tier: M.tier || '' }; m.haut = '#eebb94'; m.hemd = '#fbfbfb'; }
  };
};
})();
/* ================= Imbiss-Meile (Neubau 24.12.2026) – Ziele: drei Aufgaben am Tag und Meilensteine ohne Ende ================= */
(function () {
'use strict';
var K = window.MeileKern;
/* Aufgaben: Zähler, Menge nach Fortschritt (klein, mittel, groß), Text */
var TAG = [
  ['gast', [40, 150, 400], 'Atiende a # clientes'], ['stern', [4, 8, 12], 'Consigue # estrellas en tus estaciones'], ['up', [6, 12, 18], 'Compra # mejoras'], ['perfekt', [10, 40, 120], 'Cocina # platos perfectos'],
  ['turbo', [1, 3, 4], 'Activa el turbo # ×'], ['koffer', [1, 2, 3], 'Acepta el maletín del inversor # ×'], ['laden', [1, 1, 1], 'Termina un local completo'], ['kiste', [1, 2, 3], 'Abre # cajas'], ['trink', [8, 25, 50], 'Recoge propinas # ×']
];
/* Meilensteine: Zähler, Ziele (danach geht es mit Faktor weiter), Text, Belohnung in Edelsteinen je Stufe */
var STEIN = [
  ['gast', [100, 500, 1500, 4000, 10000, 25000], 2.2, 'Clientes contentos', 'gast'], ['laden', [1, 3, 7, 14, 21, 28, 35, 42], 1.25, 'Locales terminados', 'hammer'], ['stern', [10, 50, 150, 400, 800, 1500], 1.8, 'Estrellas en estaciones', 'stern'],
  ['perfekt', [25, 200, 1000, 5000, 20000], 2.5, 'Platos perfectos', 'koch'], ['kiste', [3, 15, 40, 100, 200, 350], 1.6, 'Cajas abiertas', 'kiste'], ['ent', [5, 15, 30, 45, 60, 75, 85], 0, 'Piezas encontradas', 'hemd'], ['tiere', [1, 3, 5, 7, 9, 10, 12], 0, 'Mascotas encontradas', 'futter'],
  ['koffer', [3, 15, 50, 120], 2, 'Maletines aceptados', 'muenze'], ['turbo', [5, 25, 80, 200], 2, 'Turbos activados', 'glocke'], ['drei', [3, 10, 20, 30, 42], 0, 'Locales con 3 estrellas', 'stern'], ['rekord', [1, 3, 6, 12, 25, 50], 1.6, 'Medallas del récord de ciudad', 'uhr']
];
/* Laden-Auftrag: je Laden (ab dem dritten) eine Extra-Aufgabe, Lohn = kleine Kiste. Menge nach Größe des Ladens */
var LADEN = [
  ['gast', [70, 160, 420], 'Atiende a # clientes'], ['trink', [8, 16, 36], 'Recoge propinas # ×'], ['tipp', [8, 12, 24], 'Atiende a # clientes en una avalancha'], ['turbo', [1, 2, 3], 'Enciende el turbo # ×'],
  ['stern', [9, 16, 40], 'Consigue # estrellas en las estaciones'], ['perfekt', [12, 40, 160], 'Cocina # platos perfectos'], ['koffer', [1, 1, 2], 'Acepta el maletín del inversor # ×']
];
window.MeileZiele = function (a) {
  var S = a.S, M = a.M, SYM = a.SYM; if (!M.zahl) M.zahl = {}; if (!M.stein) M.stein = {};
  function tag() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); }
  function aufgaben() {
    var t = tag(), z = S.ziel; if (z && z.t === t) return z; var r = (t * 48271 + 11) >>> 0, l = [], st = M.stadt > 1 ? 2 : M.stadt || M.nr > 2 ? 1 : 0; function w() { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; } var topf = TAG.slice(); if (!M.stadt && !M.nr) topf = topf.filter(function (x) { return 'gast stern up'.indexOf(x[0]) >= 0; });
    while (l.length < 3 && topf.length) { var x = topf.splice((w() * topf.length) | 0, 1)[0]; l.push({ a: x[0], n: x[1][st], h: 0, weg: 0 }); } return S.ziel = { t: t, l: l, alle: 0 };
  }
  function auftrag() {
    var L = a.L && a.L(); if (!L || !L.bei || (L.nr < 2 && !L.stadt)) return null; if (!S.aufs) S.aufs = {}; var u = S.aufs[L.bei]; if (u) return u;
    var f = K.fe(M, L.bei), l = LADEN.filter(function (x) { return x[0] !== 'perfekt' || L.boni.pA >= 5; }), x = l[(L.stadt * 5 + L.nr * 3 + (f ? f.n : 0)) % l.length], g = L.nr === 6 ? 2 : L.nr > 3 ? 1 : 0; return S.aufs[L.bei] = { a: x[0], n: x[1][g], h: 0, weg: 0 };
  }
  function aufText(u) { return LADEN.filter(function (y) { return y[0] === u.a; })[0][2].replace('#', u.n).replace(/ 1 Gäste/, ' 1 Gast'); }
  /* beim Umbau: fertiger, noch nicht abgeholter Auftrag zählt noch */
  function abschluss(key) { var u = S.aufs && S.aufs[key], j = u && u.h >= u.n && !u.weg; if (u) delete S.aufs[key]; return j ? 1 : 0; }
  function zaehle(art, n) { var u = auftrag(); if (u && u.a === art && u.h < u.n) { u.h = Math.min(u.n, u.h + (n || 1)); if (u.h >= u.n) a.meld('¡Encargo cumplido! Premio en «Metas»', a.kisteSvg(0)); } M.zahl[art] = (M.zahl[art] || 0) + (n || 1); aufgaben().l.forEach(function (x) { if (x.a === art && x.h < x.n) { x.h = Math.min(x.n, x.h + (n || 1)); if (x.h >= x.n) a.meld('¡Tarea del día cumplida!', SYM.haken.replace('<svg', '<svg style="color:#5fdca6"')); } }); }
  function stand(s) { if (s[0] === 'ent') return Object.keys(M.ent || {}).length; if (s[0] === 'tiere') return Object.keys(M.tiere).length; if (s[0] === 'drei') return K.feSumme(M).drei; return M.zahl[s[0]] || 0; }
  function ziel(s, i) { if (i < s[1].length) return s[1][i]; if (!s[2]) return 0; var z = s[1][s[1].length - 1] * Math.pow(s[2], i - s[1].length + 1), p = Math.pow(10, Math.floor(Math.log(z) / Math.LN10) - 1); return Math.round(z / p) * p; }
  function lohn(i) { return 3 + i * 3; }
  function offen() { var n = 0, z = aufgaben(), u = auftrag(); if (u && u.h >= u.n && !u.weg) n++; z.l.forEach(function (x) { if (x.h >= x.n && !x.weg) n++; }); if (!z.alle && z.l.every(function (x) { return x.weg; })) n++; STEIN.forEach(function (s) { var i = M.stein[s[0]] || 0, q = ziel(s, i); if (q && stand(s) >= q) n++; }); return n; }
  function balken(h, n) { return '<div class="mes-bal"><u style="width:' + Math.min(100, h / n * 100).toFixed(1) + '%"></u></div>'; }
  function lohnKnopf(f, bildchen, n, attr) { return f ? '<button class="me-kauf me-hol" ' + attr + '><small>Recoger</small><span><i>' + bildchen + '</i>+' + n + '</span></button>' : '<span class="me-lohn"><i>' + bildchen + '</i>+' + n + '</span>'; }
  function fenster() {
    var z = aufgaben(), u = auftrag(), h = (u ? '<div class="me-ue">Encargo en este local</div><div class="me-zeile"><i style="color:#5fdca6">' + (u.weg ? SYM.haken : SYM.liste) + '</i><span><b>' + aufText(u) + '</b>' + balken(u.h, u.n) + '<small>' + u.h + ' / ' + u.n + '</small></span>' + (u.weg ? '<b style="color:#5fdca6;font-size:14px">Hecho</b>' : lohnKnopf(u.h >= u.n, a.kisteSvg(0), 1, 'data-a="lauf"')) + '</div>' : '') + (a.rekord ? a.rekord() : '') + '<div class="me-ue">Tareas de hoy</div>' + z.l.map(function (x, i) { var t = TAG.filter(function (y) { return y[0] === x.a; })[0], f = x.h >= x.n; return '<div class="me-zeile"><i style="color:#5fdca6">' + (x.weg ? SYM.haken : SYM[{ gast: 'gast', stern: 'stern', up: 'zeit', perfekt: 'koch', turbo: 'uhr', koffer: 'muenze', laden: 'hammer', kiste: 'topf', trink: 'muenze' }[x.a]]) + '</i><span><b>' + t[2].replace('#', x.n) + '</b>' + balken(x.h, x.n) + '<small>' + K.zahl(x.h) + ' / ' + K.zahl(x.n) + '</small></span>' + (x.weg ? '<b style="color:#5fdca6;font-size:14px">Hecho</b>' : lohnKnopf(f, SYM.edel, 4 + i * 2, 'data-a="aufgabe" data-t="' + i + '"')) + '</div>'; }).join('');
    var alle = z.l.every(function (x) { return x.weg; }); h += '<button class="me-knopf me-t ' + (z.alle ? 'me-arm' : alle ? 'me-gelb' : 'me-arm') + '" data-a="allefertig" style="margin:4px 0 16px"><i>' + a.kisteSvg(0) + '</i>' + (z.alle ? 'Mañana hay tareas nuevas' : 'Las tres: una caja pequeña') + '</button>';
    h += '<div class="me-ue">Logros</div>' + STEIN.map(function (s) { var i = M.stein[s[0]] || 0, q = ziel(s, i), v = stand(s), f = q && v >= q; return { f: f, h: '<div class="me-zeile"><i>' + (SYM[s[4]] || SYM.stern).replace(/#fff"/g, /kiste|hemd|glocke/.test(s[4]) ? '#f0a860"' : '#fff"') + '</i><span><b>' + s[3] + '</b>' + (q ? balken(v, q) + '<small>' + K.zahl(v) + ' / ' + K.zahl(q) + '</small>' : '<small>' + K.zahl(v) + ' – ¡todo hecho!</small>') + '</span>' + (q ? lohnKnopf(f, SYM.edel, lohn(i), 'data-a="stein" data-t="' + s[0] + '"') : '<b style="color:#5fdca6;font-size:14px">Listo</b>') + '</div>' }; }).sort(function (x, y) { return (y.f ? 1 : 0) - (x.f ? 1 : 0); }).map(function (x) { return x.h; }).join('');
    var bereit = offen(); if (bereit > 1) h = '<button class="me-knopf me-t me-gelb" data-a="zalles" style="margin:2px 0 10px">Recoger todo (' + bereit + ')</button>' + h;
    var alt = a.wurzel.querySelector('.me-fi'), y = alt && a.ansicht() === 'ziele' ? alt.scrollTop : 0; a.fenster('ziele', 'Metas', h, { edel: 1 }); a.wurzel.querySelector('.me-fi').scrollTop = y;
  }
  function klick(x, b) {
    var t = b.dataset.t, z = aufgaben(); if (x === 'ziele') { fenster(); return true; }
    if (x === 'aufgabe') { var g = z.l[+t]; if (g.weg) return true; if (g.h < g.n) { a.ton.spiele('nein'); return true; } g.weg = 1; M.edel += 4 + t * 2; }
    else if (x === 'lauf') { var u = auftrag(); if (!u || u.weg) return true; if (u.h < u.n) { a.ton.spiele('nein'); return true; } u.weg = 1; M.kk++; a.meld('+1 caja pequeña', a.kisteSvg(0)); }
    else if (x === 'zalles') {
      var e0 = M.edel, k0 = M.kk, u2 = auftrag(); if (u2 && u2.h >= u2.n && !u2.weg) { u2.weg = 1; M.kk++; }
      z.l.forEach(function (g2, i2) { if (g2.h >= g2.n && !g2.weg) { g2.weg = 1; M.edel += 4 + i2 * 2; } }); if (!z.alle && z.l.every(function (y) { return y.weg; })) { z.alle = 1; M.kk++; }
      STEIN.forEach(function (s2) { for (var n2 = 0; n2 < 40; n2++) { var i3 = M.stein[s2[0]] || 0, q2 = ziel(s2, i3); if (!q2 || stand(s2) < q2) break; M.stein[s2[0]] = i3 + 1; M.edel += lohn(i3); } });
      a.meld('Recogido: +' + (M.edel - e0) + ' gemas' + (M.kk > k0 ? ' y ' + (M.kk - k0) + (M.kk - k0 > 1 ? ' cajas' : ' caja') : ''), SYM.edel);
    }
    else if (x === 'allefertig') { if (z.alle || !z.l.every(function (y) { return y.weg; })) { a.ton.spiele('nein'); return true; } z.alle = 1; M.kk++; a.meld('+1 caja pequeña', a.kisteSvg(0)); }
    else if (x === 'stein') { var s = STEIN.filter(function (y) { return y[0] === t; })[0], i = M.stein[t] || 0, q = ziel(s, i); if (!q || stand(s) < q) { a.ton.spiele('nein'); return true; } M.stein[t] = i + 1; M.edel += lohn(i); }
    else return false;
    a.ton.spiele('stern'); a.vib(18); a.sichern(); a.neu(); fenster(); return true;
  }
  return { auftrag: auftrag, aufText: aufText, abschluss: abschluss, zaehle: zaehle, offen: offen, fenster: fenster, klick: klick };
};
})();
/* ================= Imbiss-Meile – Zauberkessel: Geräte und Zutaten =================
   MeileHexen.geraet(id, stufe) → { matt, licht, glas } wie M.maschine: ein Feld groß, vorn = +z, Werkbank gehört dazu (Pilz und Unke stehen im Gras).
   MeileHexen.zutat(id) → ein Körper fürs Symbol. id: feder schuppe horn geist traene kaefer wasser seide pilz unke, stufe 1–4 */
(function () {
'use strict';
var PI = Math.PI, H = window.MeileHexen = { BANK: 0.4 }, B = H.BANK, G = {}, Z = {};
var HOLZ = '#9a5747', HOLZD = '#6b3a31', BRETT = '#c08a5a', STEIN = '#8d8e94', STEIND = '#66676d', EISEN = '#4b4e57', KUPFER = '#cb7d48', TUERKIS = '#2fbfa2', GOLD = '#e7ab42', CREME = '#f3e6c8', DUNKEL = '#2a2428', VIOLETT = '#8d62b5';
function bank(k) { k.box('matt', HOLZD, 0, 0, 0, 1.002, B - 0.09, 0.84); k.box('matt', HOLZ, 0, B - 0.09, 0, 1.002, 0.09, 0.94); }
function augen(k, x, y, z, r, d) { [1, -1].forEach(function (s) { k.kug('matt', DUNKEL, x + d * s, y, z, r, r * 1.25, r * 0.7, 8); }); }

/* alles, was fn baut, um (y, z) nach hinten kippen – so schaut das Gesicht zur Kamera hoch */
function kipp(k, y, z, w, fn) { var n = {}, a; for (a in k.t) n[a] = k.t[a].length; fn(); for (a in k.t) k.t[a].slice(n[a] || 0).forEach(function (g) { g.translate(0, -y, -z); g.rotateX(w); g.translate(0, y, z); }); }

/* Vogel im Nest */
G.feder = function (k, s) {
  bank(k); k.kant = true; k.zyl('matt', '#a87443', 0, B, 0.02, 0.33, 0.42, 0.16, 10); k.zyl('matt', '#7a5230', 0, B + 0.15, 0.02, 0.32, 0.32, 0.015, 10);
  k.eck('matt', '#2f93a6', 0, B + 0.33, -0.02, 0.24, 0.22, 0.29, 3); k.eck('matt', '#3aa9bb', 0, B + 0.55, 0.13, 0.17, 0.16, 0.17, 5); k.zyl('matt', GOLD, 0, B + 0.44, 0.33, 0.055, 0.004, 0.15, 6, PI / 2);
  [-0.35, 0, 0.35].forEach(function (d, i) { k.form('matt', i === 1 ? TUERKIS : '#2a7f92', [[-0.05, 0], [0.05, 0], [0.09, 0.24], [0, 0.36], [-0.09, 0.24]], 0.02, d * 0.3, B + 0.36, -0.24, -0.75, d); }); k.kant = false;
  augen(k, 0, B + 0.58, 0.27, 0.025, 0.075);
  if (s > 1) k.form('matt', TUERKIS, [[-0.03, 0], [0.03, 0], [0.07, 0.2], [0, 0.32], [-0.07, 0.2]], 0.02, 0.36, B, 0.32, -0.5, 0.6);
  if (s > 2) k.ring('matt', GOLD, 0, B + 0.16, 0.02, 0.41, 0.035, PI / 2, 0, 12);
  if (s > 3) [-0.06, 0, 0.06].forEach(function (x) { k.form('matt', GOLD, [[-0.02, 0], [0.02, 0], [0, 0.13]], 0.02, x, B + 0.66, 0.1, 0, 0); });
};
/* Schleifstein mit Drachenschuppen */
G.schuppe = function (k, s) {
  bank(k); kipp(k, B, -0.1, -0.32, function () {
    [-0.36, 0.36].forEach(function (x) { k.box('matt', BRETT, x, B, -0.12, 0.09, 0.42, 0.2); }); k.zyl('matt', s > 2 ? TUERKIS : STEIND, 0, B + 0.34, -0.12, 0.32, 0.32, 0.13, 20, PI / 2); k.zyl('matt', '#c3c4ca', 0, B + 0.34, -0.1, 0.27, 0.27, 0.13, 20, PI / 2); k.zyl('matt', s > 3 ? GOLD : EISEN, 0, B + 0.34, -0.08, 0.075, 0.075, 0.13, 10, PI / 2); k.box('matt', EISEN, 0, B + 0.31, -0.13, 0.72, 0.06, 0.06);
    if (s > 3) k.box('licht', '#ffd36b', 0.2, B + 0.6, 0.02, 0.06, 0.06, 0.06, 0, 0.6, 0.6);
  });
  [[-0.3, 0.27, 0.35], [0.02, 0.33, -0.2], [0.32, 0.27, 0.25], [-0.13, 0.4, -0.5]].slice(0, Math.max(2, s)).forEach(function (p, i) { schuppe(k, ['#e9843c', '#c8463c', '#d85a37', '#e9843c'][i], p[0], B + 0.02, p[1], 0.17, p[2]); });
};
function schuppe(k, f, x, y, z, r, d) { k.form('matt', f, [[-r * 0.75, -r * 0.7], [r * 0.75, -r * 0.7], [r, 0.1 * r], [r * 0.55, r * 0.9], [0, r * 1.25], [-r * 0.55, r * 0.9], [-r, 0.1 * r]], 0.035, x, y + 0.045, z, PI / 2, d); }
/* Amboss mit Horn */
G.horn = function (k, s) {
  bank(k); k.box('matt', EISEN, 0, B, 0, 0.44, 0.1, 0.36); k.box('matt', EISEN, 0, B + 0.1, 0, 0.24, 0.1, 0.22); k.box('matt', '#5c606a', -0.03, B + 0.2, 0, 0.56, 0.15, 0.3); k.zyl('matt', '#5c606a', 0.36, B + 0.19, 0, 0.12, 0.02, 0.24, 8, 0, -PI / 2);
  if (s > 2) k.box('matt', TUERKIS, -0.03, B + 0.24, 0.152, 0.5, 0.045, 0.01); if (s > 3) k.box('matt', GOLD, 0, B + 0.03, 0, 0.47, 0.045, 0.39);
  horn(k, -0.1, B + 0.42, 0, 0.8);
  if (s > 1) { k.box('matt', BRETT, 0.34, B + 0.02, 0.32, 0.3, 0.05, 0.05, 0, 0, 0.4); k.box('matt', EISEN, 0.2, B, 0.38, 0.1, 0.1, 0.18, 0, 0, 0.4); }
};
function horn(k, x, y, z, g) { [[-0.2, 0, 0.105], [-0.07, 0.03, 0.09], [0.05, 0.09, 0.072], [0.14, 0.18, 0.052], [0.19, 0.29, 0.03]].forEach(function (p, i, l) { var n = l[i + 1] || [0.2, 0.37, 0.004], v = [n[0] - p[0], n[1] - p[1]], len = Math.hypot(v[0], v[1]) * g; k.zyl('matt', i % 2 ? '#e3cf9f' : CREME, 0, -len / 2, 0, p[2] * g * 1.08, n[2] * g * 1.08, len * 1.04, 10); var q = k.t.matt[k.t.matt.length - 1]; q.rotateZ(-Math.atan2(v[0], v[1])); q.translate(x + (p[0] + n[0]) / 2 * g, y + (p[1] + n[1]) / 2 * g, z); }); }
/* Geist im Glas */
G.geist = function (k, s) {
  bank(k); k.zyl('matt', s > 3 ? GOLD : BRETT, 0, B, 0.02, 0.36, 0.36, 0.07, 16); if (s > 2) k.zyl('licht', TUERKIS, 0, B + 0.07, 0.02, 0.31, 0.31, 0.015, 16);
  kipp(k, B + 0.1, 0, -0.62, function () { geist(k, 0, B + 0.1, 0, 1.3); [1, -1].forEach(function (d) { k.kug('matt', '#ffffff', d * 0.27, B + 0.26, 0.06, 0.09, 0.075, 0.075, 8); }); k.kug('matt', '#ff9d94', 0, B + 0.33, 0.25, 0.035, 0.045, 0.02, 7); });
  k.zyl('glas', '#a9dfe6', 0, B + 0.07, 0.02, 0.34, 0.34, 0.2, 16); k.ring('matt', s > 3 ? GOLD : '#d9f1f3', 0, B + 0.27, 0.02, 0.34, 0.024, PI / 2, 0, 18); if (s > 1) { k.zyl('matt', '#c98a55', 0.4, B, 0.36, 0.09, 0.075, 0.09, 9); }
};
function geist(k, x, y, z, g) { k.dreh('matt', '#ffffff', x, y, z, [[0.2, 0], [0.2, 0.16], [0.18, 0.3], [0.12, 0.41], [0, 0.45]].map(function (p) { return [p[0] * g, p[1] * g]; }), 12); [1, -1].forEach(function (s) { k.kug('matt', DUNKEL, x + 0.075 * s * g, y + 0.27 * g, z + 0.165 * g, 0.032 * g, 0.05 * g, 0.025 * g, 8); }); }
/* Kupferkessel, aus dem Tränen tropfen */
G.traene = function (k, s) {
  bank(k); var f = s > 3 ? GOLD : KUPFER; k.zyl('matt', EISEN, -0.18, B, -0.06, 0.2, 0.2, 0.1, 12); k.box('licht', '#f09a3c', -0.18, B + 0.02, 0.13, 0.14, 0.06, 0.02); k.kug('matt', f, -0.18, B + 0.3, -0.06, 0.25, 0.22, 0.25, 14); k.zyl('matt', f, -0.18, B + 0.48, -0.06, 0.12, 0.06, 0.16, 10);
  k.stab('matt', f, [-0.18, B + 0.62, -0.06], [0.2, B + 0.52, -0.02], 0.045, 8); k.stab('matt', f, [0.2, B + 0.53, -0.02], [0.24, B + 0.34, 0], 0.04, 8);
  k.zyl('matt', s > 2 ? TUERKIS : STEIN, 0.25, B, 0.06, 0.13, 0.19, 0.14, 12); k.zyl('matt', '#58b4e4', 0.25, B + 0.13, 0.06, 0.16, 0.16, 0.02, 12); if (s > 1) tropfen(k, 0.24, B + 0.2, 0.02, 0.35);
};
function tropfen(k, x, y, z, g) { k.dreh('matt', '#58b4e4', x, y, z, [[0, 0], [0.12, 0.03], [0.17, 0.12], [0.15, 0.22], [0.08, 0.34], [0, 0.48]].map(function (p) { return [p[0] * g, p[1] * g]; }), 14); }
/* Laterne mit Glühkäfer */
G.kaefer = function (k, s) {
  bank(k); k.kant = true; k.zyl('matt', '#7a5140', 0, B, 0, 0.4, 0.36, 0.2, 9); k.kant = false; k.zyl('matt', '#dcb684', 0, B + 0.2, 0, 0.33, 0.33, 0.012, 14); k.ring('matt', '#b98a58', 0, B + 0.212, 0, 0.2, 0.012, PI / 2, 0, 14); kaefer(k, 0, B + 0.2, 0, 1.15, 1);
  if (s > 1) k.eck('matt', '#6fae4a', -0.36, B + 0.06, 0.33, 0.13, 0.08, 0.11, 2); if (s > 2) kaefer(k, 0.36, B, 0.3, 0.5, 1); if (s > 3) k.ring('matt', GOLD, 0, B + 0.2, 0, 0.36, 0.028, PI / 2, 0, 14);
};
function kaefer(k, x, y, z, g, hell) { var a = hell ? 'licht' : 'matt'; k.kug(a, hell ? '#6fe3b4' : TUERKIS, x, y + 0.13 * g, z - 0.03 * g, 0.19 * g, 0.15 * g, 0.22 * g, 12); k.box('matt', '#1f7f70', x, y + 0.24 * g, z - 0.03 * g, 0.02 * g, 0.045 * g, 0.36 * g); k.kug('matt', EISEN, x, y + 0.12 * g, z + 0.19 * g, 0.115 * g, 0.1 * g, 0.09 * g, 10); }
/* Steinbecken mit Mondwasser */
G.wasser = function (k, s) {
  k.box('matt', STEIND, 0, 0, 0, 1.002, B - 0.09, 0.84); k.box('matt', STEIN, 0, B - 0.09, 0, 1.002, 0.09, 0.94); k.kant = true; k.zyl('matt', '#a3a4aa', 0, B, 0, 0.36, 0.43, 0.24, 10); if (s > 2) k.ring('matt', GOLD, 0, B + 0.24, 0, 0.4, 0.04, PI / 2, 0, 14); k.kant = false; k.zyl('matt', '#3f86c4', 0, B + 0.235, 0, 0.36, 0.36, 0.015, 14);
  mond(k, 0, B + 0.252, 0, 0.21); if (s > 1) { k.zyl('matt', BRETT, 0.34, B, 0.34, 0.09, 0.12, 0.17, 10); k.zyl('matt', '#58b4e4', 0.34, B + 0.165, 0.34, 0.1, 0.1, 0.01, 10); } if (s > 3) [[-0.38, 0.36], [-0.4, -0.36]].forEach(function (p) { k.eck('licht', '#7fd6ea', p[0], B + 0.1, p[1], 0.07, 0.15, 0.07, 1, 0); });
};
function mond(k, x, y, z, r) { var l = [], i; for (i = 0; i <= 12; i++) { var a = -PI / 2 + i * PI / 12; l.push([Math.cos(a) * r, Math.sin(a) * r]); } for (i = 11; i > 0; i--) { a = -PI / 2 + i * PI / 12; l.push([Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.98]); } k.form('licht', '#f7efc4', l, 0.004, x - r * 0.45, y, z, PI / 2); }
/* Netzrahmen mit Spule */
G.seide = function (k, s) {
  k.box('matt', STEIND, 0, 0, 0, 1.002, B - 0.09, 0.84); k.box('matt', STEIN, 0, B - 0.09, 0, 1.002, 0.09, 0.94); var f = s > 3 ? GOLD : HOLZD, i, a; [-0.36, 0.36].forEach(function (x) { k.box('matt', f, x, B, -0.24, 0.08, 0.72, 0.1); }); k.box('matt', f, 0, B + 0.66, -0.24, 0.8, 0.08, 0.1); k.box('matt', f, 0, B + 0.02, -0.24, 0.8, 0.07, 0.1);
  k.box('matt', '#574a66', 0, B + 0.09, -0.27, 0.66, 0.57, 0.02); for (i = 0; i < 4; i++) { a = i * PI / 4; k.stab('matt', '#ffffff', [-Math.cos(a) * 0.31, B + 0.375 - Math.sin(a) * 0.27, -0.235], [Math.cos(a) * 0.31, B + 0.375 + Math.sin(a) * 0.27, -0.235], 0.012, 5); } [0.11, 0.21].forEach(function (r) { for (i = 0; i < 8; i++) { a = i * PI / 4; k.stab('matt', '#ffffff', [Math.cos(a) * r * 1.1, B + 0.375 + Math.sin(a) * r, -0.235], [Math.cos(a + PI / 4) * r * 1.1, B + 0.375 + Math.sin(a + PI / 4) * r, -0.235], 0.011, 5); } });
  spule(k, -0.18, B, 0.2, 0.62, s > 2 ? TUERKIS : '#c79be0'); if (s > 1) spule(k, 0.2, B, 0.24, 0.62, '#efe6f5');
};
function spule(k, x, y, z, g, f) { k.zyl('matt', BRETT, x, y, z, 0.2 * g, 0.2 * g, 0.07 * g, 14); k.zyl('matt', f, x, y + 0.07 * g, z, 0.16 * g, 0.16 * g, 0.34 * g, 14); [0.16, 0.27].forEach(function (h) { k.zyl('matt', '#a97cc4', x, y + h * g, z, 0.164 * g, 0.164 * g, 0.02 * g, 14); }); k.zyl('matt', BRETT, x, y + 0.41 * g, z, 0.2 * g, 0.2 * g, 0.07 * g, 14); }
/* Pilze im Gras */
G.pilz = function (k, s) { [[0.02, -0.06, 1], [-0.29, 0.2, 0.55], [0.3, 0.22, 0.62], [0.32, -0.27, 0.45]].slice(0, s > 3 ? 4 : s + 1).forEach(function (p, i) { pilz(k, p[0], 0, p[1], p[2] * 1.25, i % 2 ? '#c65a8e' : '#9a55b0'); }); if (s > 2) k.eck('matt', '#5f9e38', -0.34, 0.06, -0.26, 0.13, 0.1, 0.12, 3); };
function pilz(k, x, y, z, g, f) { k.zyl('matt', CREME, x, y, z, 0.13 * g, 0.09 * g, 0.26 * g, 10); k.dreh('matt', f, x, y + 0.22 * g, z, [[0, 0], [0.3 * g, 0], [0.33 * g, 0.05 * g], [0.27 * g, 0.18 * g], [0.15 * g, 0.28 * g], [0, 0.32 * g]], 14); [[0.12, 0.27, 0.13], [-0.16, 0.225, 0.1], [0.02, 0.3, -0.12], [0.03, 0.17, 0.24]].forEach(function (p) { k.kug('matt', '#fbeef5', x + p[0] * g, y + (p[1] + 0.2) * g, z + p[2] * g, 0.055 * g, 0.03 * g, 0.055 * g, 8); }); }
/* Unke auf dem Stein */
G.unke = function (k, s) { k.eck('matt', '#96979d', 0, 0.08, 0, 0.47, 0.17, 0.42, 6); if (s > 1) k.zyl('matt', '#5f9e38', 0.36, 0.02, 0.34, 0.15, 0.15, 0.03, 10); if (s > 2) k.kug('matt', '#f0b4cf', 0.36, 0.07, 0.34, 0.07, 0.05, 0.07, 8); kipp(k, 0.2, 0, -0.34, function () { unke(k, 0, 0.2, 0.02, 1.12); if (s > 3) k.zyl('matt', GOLD, 0, 0.6, 0.02, 0.09, 0.12, 0.09, 6); }); };
function unke(k, x, y, z, g) { var f = '#6fb13c', h = '#dcec9a'; k.kug('matt', f, x, y + 0.13 * g, z - 0.04 * g, 0.26 * g, 0.18 * g, 0.24 * g, 12); k.kug('matt', h, x, y + 0.1 * g, z + 0.07 * g, 0.2 * g, 0.13 * g, 0.17 * g, 12); [1, -1].forEach(function (s) { k.kug('matt', '#5f9e38', x + 0.24 * s * g, y + 0.06 * g, z + 0.05 * g, 0.09 * g, 0.09 * g, 0.15 * g, 8); k.kug('matt', f, x + 0.13 * s * g, y + 0.3 * g, z + 0.05 * g, 0.09 * g, 0.09 * g, 0.09 * g, 10); k.kug('matt', '#f7e27a', x + 0.135 * s * g, y + 0.31 * g, z + 0.11 * g, 0.06 * g, 0.06 * g, 0.045 * g, 8); k.kug('matt', DUNKEL, x + 0.135 * s * g, y + 0.31 * g, z + 0.15 * g, 0.022 * g, 0.04 * g, 0.02 * g, 6); }); k.box('matt', '#3f6d28', x, y + 0.17 * g, z + 0.225 * g, 0.2 * g, 0.02 * g, 0.02 * g); }

/* ---------- Zutaten als kleine Zeichen ---------- */
Z.feder = function (k) { k.form('matt', TUERKIS, [[-0.02, 0.06], [0.02, 0.06], [0.12, 0.14], [0.15, 0.32], [0.08, 0.5], [0, 0.6], [-0.08, 0.5], [-0.15, 0.32], [-0.12, 0.14]], 0.03, 0, 0, 0); k.box('matt', CREME, 0, -0.08, 0.035, 0.026, 0.56, 0.02); [[0.09, 0.22], [-0.09, 0.3]].forEach(function (p) { k.box('matt', '#1f8f7c', p[0], p[1], 0.032, 0.11, 0.022, 0.012, 0, 0, 0, p[0] > 0 ? 0.6 : -0.6); }); };
Z.schuppe = function (k) { function s(f, x, y, z, r) { var l = [[-r * 0.9, r * 0.55], [0, r * 0.95], [r * 0.9, r * 0.55]], i; for (i = 0; i <= 8; i++) { var a = i * PI / 8; l.push([Math.cos(a) * r, -Math.sin(a) * r * 1.05]); } k.form('matt', f, l, 0.07, x, y, z); k.form('matt', '#f2a06a', [[-0.07 * r, 0.6 * r], [0.07 * r, 0.6 * r], [0, -0.7 * r]], 0.02, x, y, z + 0.075); } s('#9c3430', 0, 0.36, -0.2, 0.21); s('#c8463c', -0.17, 0.12, -0.05, 0.21); s('#dd6638', 0.17, 0.08, 0.08, 0.21); };
Z.horn = function (k) { horn(k, 0, 0, 0, 1.2); };
Z.geist = function (k) { geist(k, 0, 0, 0, 1); [-0.12, 0, 0.12].forEach(function (x) { k.kug('matt', '#ffffff', x, 0, 0.06, 0.07, 0.05, 0.12, 8); }); k.kug('matt', '#ff9d94', 0, 0.19, 0.195, 0.02, 0.03, 0.01, 6); };
Z.traene = function (k) { tropfen(k, 0, 0, 0, 1.05); k.kug('matt', '#d6f0fb', -0.075, 0.2, 0.13, 0.028, 0.06, 0.02, 7); };
Z.kaefer = function (k) { kaefer(k, 0, 0, 0, 1.35, 0); k.kug('licht', '#eaf58a', 0, 0.12, -0.27, 0.13, 0.11, 0.1, 9); [1, -1].forEach(function (s) { k.kug('matt', '#b9f7de', 0.1 * s, 0.27, -0.02, 0.045, 0.03, 0.06, 7); [-0.13, 0.03, 0.17].forEach(function (z) { k.stab('matt', DUNKEL, [0.2 * s, 0.1, z], [0.34 * s, 0, z + 0.04], 0.022, 5); }); }); };
Z.wasser = function (k) { k.zyl('matt', BRETT, 0, 0, 0, 0.18, 0.24, 0.3, 12); k.zyl('matt', EISEN, 0, 0.05, 0, 0.2, 0.205, 0.04, 12); k.zyl('matt', EISEN, 0, 0.23, 0, 0.234, 0.24, 0.04, 12); k.zyl('matt', '#3f86c4', 0, 0.295, 0, 0.21, 0.21, 0.015, 14); mond(k, 0.02, 0.312, 0, 0.13); };
Z.seide = function (k) { spule(k, 0, 0, 0, 1.1, '#e9dcf4'); };
Z.pilz = function (k) { pilz(k, 0, 0, 0, 1, '#9a55b0'); };
Z.unke = function (k) { unke(k, 0, 0, 0, 1); };

H.LISTE = Object.keys(G);
H.geraet = function (id, stufe) { var k = new window.MeileModelle.Kasten(); id = String(id).replace(/^e[mz]_/, ''); (G[id] || G.feder)(k, stufe || 1); return k.fertig(); };
H.zutat = function (id) { var k = new window.MeileModelle.Kasten(); id = String(id).replace(/^e[mz]_/, ''); (Z[id] || Z.feder)(k); return k.eins(); };
H.bild = function (id) { return window.MeileSymbol.gericht('ez_' + String(id).replace(/^e[mz]_/, '')); };
})();
/* ================= Imbiss-Meile – Events (24.12.2026) =================
   1) „Zauberkessel“ – jedes Wochenende: 5 Zutaten, jedes Paar davon ergibt genau einen von 10 Tränken. Ausrüstung, Tiere und Helfer zählen nicht.
   2) Wechsel-Event unter der Woche: Hafenfest, Bergwerk, Ritterburg, Mondstation – jedes mit einer eigenen kleinen Regel.
   Nutzt MeileKern (Laden-Regeln), MeileBild (3D-Bild) und MeileModelle nur von außen. Der Rechen-Teil läuft auch ohne Browser (event-sim.js). */
(function () {
'use strict';
var G = typeof window !== 'undefined' ? window : globalThis;
var K = G.MeileKern || (typeof require !== 'undefined' ? require('./meile-kern.js') : null), D = G.MeileDaten, P = K.Laden.prototype, PI = Math.PI;
var E = G.MeileEventKern = {};

/* ================= Zutaten und Gerichte der Events ================= */
var NEU = {
  /* Zauberkessel: zehn Zutaten, jede kommt von ihrem eigenen kleinen Wesen oder Gerät */
  ez_feder: { n: 'Plumas de cuervo', m: 'em_feder', t: 1.6 }, ez_schuppe: { n: 'Escamas de dragón', m: 'em_schuppe', t: 1.8 }, ez_horn: { n: 'Polvo de unicornio', m: 'em_horn', t: 2.0 }, ez_geist: { n: 'Niebla fantasma', m: 'em_geist', t: 2.2 }, ez_traene: { n: 'Lágrimas de sirena', m: 'em_traene', t: 2.4 },
  ez_kaefer: { n: 'Luciérnagas', m: 'em_kaefer', t: 2.5 }, ez_wasser: { n: 'Agua de luna', m: 'em_wasser', t: 2.6 }, ez_seide: { n: 'Seda de araña', m: 'em_seide', t: 2.7 }, ez_pilz: { n: 'Setas mágicas', m: 'em_pilz', t: 2.8 }, ez_unke: { n: 'Croar de sapo', m: 'em_unke', t: 3.0 },
  /* Hafen: sieben Fänge am Steg, drei Ernten auf den Inseln */
  eh_krebs: { n: 'Cangrejos de río', m: 'em_reuse', t: 1.6 }, eh_garnele: { n: 'Camarones', m: 'em_netz', t: 1.8 }, eh_lachs: { n: 'Salmón', m: 'em_angel1', t: 2.0 }, eh_makrele: { n: 'Caballa', m: 'em_angel2', t: 2.1 }, eh_barsch: { n: 'Gallineta', m: 'em_angel3', t: 2.3 },
  eh_krake: { n: 'Pulpos', m: 'em_krug', t: 2.5 }, eh_muschel: { n: 'Mejillones', m: 'em_muschel', t: 2.6 }, eh_kokos: { n: 'Cocos', m: 'em_palme', t: 2.7 }, eh_banane: { n: 'Plátanos', m: 'em_staude', t: 2.8 }, eh_perle: { n: 'Perlas', m: 'em_perle', t: 3.2 },
  ev_minze: { n: 'Menta lunar', m: 'ev_beet', t: 1.8 }, ev_beere: { n: 'Bayas de brasa', m: 'ev_presse', t: 2.2 }, ev_pilz: { n: 'Setas burbuja', m: 'ev_destille', t: 2.6 },
  ev_honig: { n: 'Miel de estrellas', m: 'ev_korb', t: 3.0 }, ev_pfeffer: { n: 'Pimienta de dragón', m: 'ev_moerser', t: 3.4 },
  ev_krabbe: { n: 'Cangrejos', m: 'topf', t: 2.4 }, ev_stulle: { n: 'Bocado minero', m: 'brett', t: 2.2 }, ev_eintopf: { n: 'Guiso minero', m: 'topf', t: 2.8 },
  ev_lebkuchen: { n: 'Pan de jengibre', m: 'ofen', t: 2.0 }, ev_punsch: { n: 'Ponche de frutas', m: 'ev_kesselchen', t: 2.4 }, ev_mandeln: { n: 'Almendras garrapiñadas', m: 'ev_mandelpfanne', t: 2.8 }, ev_stollen: { n: 'Pan navideño', m: 'ofen', t: 3.6 },
  ev_keule: { n: 'Muslo de caballero', m: 'ev_feuer', t: 3.0 }, ev_kaese: { n: 'Queso lunar', m: 'brett', t: 2.4 }, ev_tube: { n: 'Tubo espacial', m: 'zapf', t: 2.0 }
};
for (var ng in NEU) if (!D.GERICHTE[ng]) D.GERICHTE[ng] = NEU[ng];

/* ================= Tränke: jedes Zutaten-Paar ein Trank =================
   w(s) = Wirkung bei Stufe s (Stufe 10 = voll), txt zeigt sie in einfachen Worten */
function zw(a, b) { return function (s) { return Math.round(a + (b - a) * (s - 1) / 9); }; }
E.TRAENKE = [
  { id: 'flitz', p: [0, 1], n: 'Poción Veloz', f: ['#5fe3ff', '#1f9fe0', '#0b5f96'], sym: 'schuh', w: zw(50, 350), k: 'Todos corren más rápido', txt: function (w) { return '+' + w + ' % de velocidad'; }, b: { tA: 1 } },
  { id: 'sofort', p: [2, 3], n: 'Poción Zas', f: ['#c9f76a', '#6fc02a', '#3b7a10'], sym: 'blitz', w: zw(10, 100), k: 'Algunas cosas salen al instante', txt: function (w) { return w + ' % listo al instante'; }, b: { sA: 1 } },
  { id: 'koch', p: [1, 2], n: 'Brebaje Turbo', f: ['#ffb45a', '#f2691b', '#a53a06'], sym: 'zeit', w: zw(50, 800), k: 'Todo se cocina más rápido', txt: function (w) { return '+' + w + ' % de cocción'; }, b: { kA: 1 } },
  { id: 'nach', p: [4, 9], n: 'Jugo Repetidor', f: ['#7df0c4', '#1fae86', '#0b6a50'], sym: 'nach', w: zw(12, 75), k: 'Los clientes repiten enseguida', txt: function (w) { return w + ' % repiten'; }, b: { nA: 1 } },
  { id: 'hunger', p: [6, 7], n: 'Hambre Gigante', f: ['#ff9a8a', '#e2402f', '#93190f'], sym: 'hunger', w: zw(1, 10), k: 'Cada cliente come mucho más', txt: function (w) { return '+' + w + (w > 1 ? ' porciones' : ' porción') + ' por cliente'; }, b: { hunger: 1 } },
  { id: 'perfekt', p: [0, 2], n: 'Elixir Perfecto', f: ['#ffa6dc', '#e0479f', '#8f1a63'], sym: 'stern', w: zw(10, 100), k: 'Lo perfecto da 6 veces más', txt: function (w) { return w + ' % perfecto (×6)'; }, b: { pA: 1 } },
  { id: 'blick', p: [1, 3], n: 'Lee Mentes', f: ['#a9c4ff', '#4a73ea', '#1d3a9c'], sym: 'auge', w: zw(40, 300), k: 'Los clientes llegan antes y piden al instante', txt: function (w) { return 'piden al instante, +' + w + ' % más clientes'; }, b: { teppich: 0.01, bestell: 1 } },
  { id: 'doppel', p: [1, 4], n: 'Brebaje Doble', f: ['#cda4ff', '#8747e6', '#4c1c9c'], sym: 'zwei', w: zw(10, 100), k: 'Cocina una porción y salen dos', txt: function (w) { return w + ' % sale doble'; }, b: { dA: 1 } },
  { id: 'gold', p: [5, 8], n: 'Fiebre del Oro', f: ['#ffe98a', '#f0ac14', '#9a6100'], sym: 'gold', w: zw(4, 50), k: 'Los clientes dorados pagan 16 veces más', txt: function (w) { return w + ' % clientes dorados (×16)'; }, b: { gold: 1 } },
  { id: 'gott', p: [7, 8], n: 'Poción de los Dioses', f: ['#fff6d0', '#ff8fb8', '#b0407a'], sym: 'krone', w: zw(2, 30), k: 'Lo épico da 26 veces más', txt: function (w) { return w + ' % épico (×26)'; }, b: { gA: 1 } }
];
E.TRANK = {}; E.TRAENKE.forEach(function (t) { E.TRANK[t.id] = t; });
E.trankFuer = function (a, b) { return E.TRAENKE.filter(function (t) { return t.p[0] === Math.min(a, b) && t.p[1] === Math.max(a, b); })[0]; };

/* ================= Rezeptbuch: bleibt für immer ================= */
E.BUCH = [
  { id: 'platz', n: 'Caldero Grande', t: 'Un lugar más para pociones, desde el principio', max: 1, p: function () { return 8; }, w: function (s) { return s ? '+1 lugar' : 'aún no'; } },
  { id: 'spar', n: 'Receta Ahorradora', t: 'Las pociones necesitan menos ingredientes', max: 10, p: function (s) { return 1 + Math.floor(s * 0.8); }, w: function (s) { return s ? '−' + s * 4 + ' %' : '0 %'; } },
  { id: 'kraft', n: 'Caldo Potente', t: 'Todas las pociones son más fuertes', max: 10, p: function (s) { return 2 + s; }, w: function (s) { return s ? '+' + s * 4 + ' %' : '0 %'; } },
  { id: 'start', n: 'Ahorros de Bruja', t: 'Más dinero al empezar en el Caldero Mágico', max: 10, p: function (s) { return 1 + Math.floor(s * 0.6); }, w: function (s) { return K.zahl(s ? 40 * Math.pow(6, s) : 0); } },
  { id: 'dauer', n: 'Genio de la Botella', t: 'Las pociones embotelladas duran más', max: 10, p: function (s) { return 1 + Math.floor(s * 0.7); }, w: function (s) { return 10 + 2 * s + ' min'; } },
  { id: 'hoch', n: 'Receta Maestra', t: 'Las pociones pueden subir aún más', max: 5, p: function (s) { return 4 + 2 * s; }, w: function (s) { return 'hasta el nivel ' + (10 + s); } }
];

/* ================= Belohnungen =================  e = Edelsteine, k/g = kleine/große Kiste, i = Ei, t = Zahnräder, f = Leckerli, r = Rezepte, o = Korken, platz = Trank-Platz */
E.ZIELE_KESSEL = [
  [2e3, { e: 5, r: 1 }], [5e4, { k: 1, o: 1 }], [1e6, { e: 8, platz: 1 }], [1e7, { r: 2, t: 10 }], [1e8, { g: 1, o: 1 }], [2e9, { e: 15, r: 2 }], [5e10, { platz: 1, k: 3 }], [5e11, { i: 1, r: 3 }],
  [1e13, { g: 1, o: 2 }], [3e14, { e: 30, r: 3 }], [3e15, { g: 2, t: 40 }], [1.5e16, { i: 1, r: 4 }], [5e16, { e: 60, o: 2 }], [1.5e17, { g: 3, r: 5 }], [5e17, { e: 100, i: 2, r: 8 }]
];
E.ZIELE_WECHSEL = [
  [2e3, { e: 5 }], [4e4, { k: 1, t: 5 }], [8e5, { e: 8 }], [8e6, { k: 2 }], [7e7, { f: 15, t: 10 }], [5e8, { g: 1 }], [5e9, { e: 20, k: 2 }], [5e10, { i: 1 }],
  [5e11, { g: 1, t: 25 }], [5e12, { e: 35, f: 40 }], [5e13, { g: 2 }], [2e14, { e: 60, i: 1 }], [8e14, { g: 3, e: 80 }]
];
/* Nach dem letzten Ziel geht es endlos weiter: jedes Mal das Vierfache */
E.ziel = function (welt, i) { var l = E.WELTEN[welt].ziele, n = l.length; if (i < n) return { p: l[i][0], l: l[i][1], nr: i + 1 }; return { p: l[n - 1][0] * Math.pow(4, i - n + 1), l: [{ e: 25 }, { k: 3 }, { t: 20, f: 20 }, { g: 1 }][(i - n) % 4], nr: i + 1 }; };

/* ================= Die Event-Läden ================= */
E.WELTEN = {
  /* Hexenhaus: oben Tür, Theke und Stube mit dem Kessel, unten der Gewölbekeller. Lange Karte zum Durchwischen */
  kessel: { id: 'kessel', n: 'Caldero Mágico', laden: 'Caldero Mágico', farbe: ['#a593c4', '#54427a', '#2e2447'], kurz: 'Vende los ingredientes o échalos al caldero: ¿qué pociones prepararás?', strasse: 'baeume', nr: 3, lang: 1, sicht: 10.35, flink: 1.65, geraet: ['Puesto', 'Puestos'],
    f: { haupt: '#4b3a63', zwei: '#e0b65c', boden: '#a5825f', kueche: '#b9add2', theke: '#7d5638', haus: ['#6d5a86', '#7a6694', '#5e4d78', '#6d5a86'] },
    gerichte: ['ez_feder', 'ez_schuppe', 'ez_horn', 'ez_geist', 'ez_traene', 'ez_kaefer', 'ez_wasser', 'ez_seide', 'ez_pilz', 'ez_unke'], ziele: E.ZIELE_KESSEL,
    art: { id: 'kessel', max: 300, wachs: 1.12, masch: 4, marken2: [25, 75, 150], start: 'AA', q: 13, k: 5.6, preis0: 2, kosten0: 3, helfer: [1, 1, 1, 1, 1, 2, 2, 2], gaeste0: 3, gaeste: [1, 1, 1, 1], mal: [3, 5, 10, 20, 50], alle: [2, 3, 5], tempo: 3, kochA: 2, ziel: 1, kurve: 1.55,
      plan: [' ######   ## ',
             ' #         # ',
             ' #x       x# ',
             ' #x       x# ',
             ' # ******* # ',
             ' #=========# ',
             ' #,,,,,,,,,# ',
             ' #A,,,,,,,B# ',
             ' #a,,,,,,,b# ',
             ' #a,,,,,,,b# ',
             ' #a,,KKK,,b# ',
             ' #a,,KKK,,b# ',
             ' #,,,KKK,,,# ',
             ' #C,,,,,,,D# ',
             ' #c,,,,,,,d# ',
             ' #c,,,,,,,d# ',
             ' #c,Eeeee,d# ',
             ' #c,,,,,,,d# ',
             ' #,,,,,,,,,# ',
             ' #Fffff,,,x# ',
             ' ######,,,## ',
             ' ######,,,## ',
             ' #xx,,,,,,x# ',
             ' #,,,,,,,,,# ',
             ' #G,,,,,,,H# ',
             ' #g,,,,,,,h# ',
             ' #g,,,,,,,h# ',
             ' #g,,,,,,,h# ',
             ' #g,,,,,,,h# ',
             ' #,,,,,,,,,# ',
             ' #x,,,,,,xx# ',
             ' ##,,,###### ',
             ' ##,,,###### ',
             ' #,,,,,,,,x# ',
             ' #,,,,iiI,,# ',
             ' #,,,,ii,,,# ',
             ' #jjjjJ,,,,# ',
             ' #xxxxxx,,,# ',
             ' #xxxxxx,,,# ',
             ' #xxxxxx,,,# ',
             ' #xxxxxxxxx# '] } },
  /* Hafen: Kai, langer Steg mit Angelplätzen, Boote legen an, zwei Inseln. '~' = hier rudern die Flitzer */
  hafen: { id: 'hafen', n: 'Puerto', laden: 'Puerto', farbe: ['#8fbdd2', '#2c6385', '#183a53'], kurz: '¡Pesca, cosecha y da de comer a los clientes de los barcos!', strasse: 'hafen', nr: 3, lang: 1, sicht: 11.6, flink: 1.8, geraet: ['Zona de pesca', 'Zonas de pesca'],
    f: { haupt: '#2b5570', zwei: '#e0b65c', boden: '#c99d68', kueche: '#d3e4ea', theke: '#a87645', haus: ['#e9e2d2', '#b5523f', '#e9e2d2', '#dfe7ea'] },
    gerichte: ['eh_krebs', 'eh_garnele', 'eh_lachs', 'eh_makrele', 'eh_barsch', 'eh_krake', 'eh_muschel', 'eh_kokos', 'eh_banane', 'eh_perle'], ziele: E.ZIELE_WECHSEL,
    /* Boote: Mitte x/z (Zeile im Plan), kommt von links (−1) oder rechts (1); sitze: Versatz im Boot und das Steg-Feld (Spalte, Zeile), von dem aus bedient wird */
    boote: [
      { x: 9.35, z: 6.9, ab: 1, sitze: [[-0.62, -0.5, 6, 6], [0.6, -0.5, 6, 6], [-0.62, 0.52, 6, 7], [0.6, 0.52, 6, 7]] },
      { x: 2.65, z: 12.7, ab: -1, sitze: [[0.62, -0.5, 5, 12], [-0.6, -0.5, 5, 12], [0.62, 0.52, 5, 13], [-0.6, 0.52, 5, 13]] },
      { x: 9.35, z: 14.0, ab: 1, sitze: [[-0.62, -0.5, 6, 13], [0.6, -0.5, 6, 13], [-0.62, 0.52, 6, 14], [0.6, 0.52, 6, 14]] },
      { x: 2.35, z: 18.6, ab: -1, pirat: 1, sitze: [[1.2, -0.5, 5, 18], [0.0, -0.5, 5, 18], [-1.2, -0.5, 5, 18], [1.2, 0.55, 5, 19], [0.0, 0.55, 5, 19], [-1.2, 0.55, 5, 19]] }],
    art: { id: 'hafen', max: 300, wachs: 1.108, masch: 3, marken2: [25, 75], start: 'AA', q: 12, k: 5.6, preis0: 2, kosten0: 3, helfer: [1, 1, 1, 1, 1, 2, 2, 2], gaeste0: 4, gaeste: [1, 1, 4, 4, 4, 6], mal: [3, 5, 10, 20, 50], alle: [2, 3, 5], tempo: 3, kochA: 3, ziel: 1, kurve: 1.6,
      plan: ['            ',
             '   ******   ',
             '   ======   ',
             ',,,,,,,,,,,,',
             '#aaaA,,Bbbb#',
             '#####,,#####',
             '#####,,#####',
             '#####,,#####',
             '#,,,,,,#####',
             '#cccC,,#####',
             '#####,,,,,,#',
             '#####,,Dddd#',
             '#####,,#####',
             '#####,,#####',
             '#,,,,,,#####',
             '#eeeE,,#####',
             '#####,,,,,,#',
             '#####,,Ffff#',
             '#####,,#####',
             '#####,,,,,,#',
             '#####,,Gggg#',
             '#####~~#####',
             '#####~~#####',
             '#####~~#####',
             '##,,,,,,,,##',
             '#,hhhH,,,,,#',
             '#,,,,,,,,,,#',
             '#,,,,,Iiii,#',
             '##,,,,,,,,##',
             '#####~~#####',
             '#####~~#####',
             '##,,,,,,,,##',
             '##,jjjJ,,,##',
             '###,,,,,,###',
             '############'] } },
  weihnacht: { id: 'weihnacht', n: 'Mercado Navideño', laden: 'Mercado Navideño', farbe: ['#d69a8c', '#8f2f2c', '#54181a'], kurz: 'El trineo trae clientes. ¡Cumple las listas de deseos y habrá regalos!', strasse: 'baeume', nr: 3, eigen: 1, steg: { x: 6.5, z: 1.9 }, wagen: 'Trineo', wunsch: 1, saat: 2,
    f: { haupt: '#8f2f2c', zwei: '#e0b65c', boden: '#a8845e', kueche: '#d9dde2', theke: '#6e4430', haus: ['#a9683f', '#9a5c36', '#a9683f', '#8f5530'] },
    gerichte: ['ev_lebkuchen', 'ev_punsch', 'waffel', 'ev_mandeln', 'ev_stollen'], ziele: E.ZIELE_WECHSEL,
    art: { id: 'weihnacht', max: 300, wachs: 1.12, masch: 3, marken2: [25, 75], start: 'AA', q: 24, k: 9, preis0: 2, kosten0: 3, helfer: [1, 1, 1, 1, 1, 2], gaeste0: 4, gaeste: [1, 1, 1, 2, 2, 2], mal: [3, 5, 10, 20, 50], alle: [2, 3, 5], tempo: 4, kochA: 3, ziel: 1, kurve: 1.5,
      plan: ['             ',
             ' uou xxx uou ',
             '             ',
             '  *********  ',
             ' #=========# ',
             ' #,,,,,,,,,# ',
             ' #A,,xEx,,B# ',
             ' #a,,eee,,b# ',
             ' #a,,,,,,,b# ',
             ' #a,,,,,,,b# ',
             ' #,,,,,,,,,# ',
             ' #CcccxDddd# ',
             ' ########### '] } }
};

/* ================= Laden mit Event-Regeln ================= */
function EvLaden(welt, sp, o) {
  var def = E.WELTEN[welt], L = this, art = def.art, stand = sp.laden; o = o || {};
  this.welt = def; this.sp = sp; this.o = o; this.stadt = def.saat || 0; this.nr = def.nr; this.art = art; this.ort = def.ort || (def.ort = { n: def.n, f: def.f, strasse: def.strasse, l: [] }); this.name = def.laden; this.gerichte = def.gerichte;
  this.karte = new K.Karte(art); this.meta = { tresor: o.tresor || {} }; this.buch = o.buch || {}; this.ev = []; this.t = 0; this.zeit = 0; this.schwer = sp.runde || 0; this.teuer = Math.pow(20, this.schwer);
  this.st = this.gerichte.map(function (g, i) { return { g: g, i: i, L: 0, m: 0, frei: [], ms: [] }; });
  this.ups = {}; this.geld = 0; this.ges = 0; this.verkauft = 0; this.bedient = 0; this.kasseZeit = []; this.trink = []; this.turbo = 0; this.rate = 0; this.gestartet = 0;
  if (welt === 'kessel') { sp.tr = sp.tr || []; sp.in = sp.in || null0(this); sp.kr = sp.kr || null0(this); }
  if (def.boote) this.wasserwege();
  this.lese(); if (def.boote) this.booteBauen(); this.listeBauen(); this.leute = []; this.gaeste = []; this.ablage = []; this.boni = K.boni(this.meta);
  if (stand && stand.st) {
    stand.st.forEach(function (s, i) { if (L.st[i]) { L.st[i].L = Math.min(s[0], art.max); L.st[i].m = Math.min(s[1], art.masch); } }); (stand.ups || []).forEach(function (u) { L.ups[u] = 1; });
    this.geld = stand.geld || 0; this.ges = stand.ges || 0; this.zeit = stand.zeit || 0; this.rate = stand.rate || 0; this.verkauft = stand.v || 0;
  } else { this.geld = this.ersterPreis(); if (welt === 'kessel' && this.buch.start) this.geld += 40 * Math.pow(6, this.buch.start); }
  this.rette(); this.auffrischen(); if (def.wagen) this.wagen = { zu: 'kommt', t: 0, rest: 0, voll: 0, nr: 0 };
  if (welt === 'kessel') this.kesselFelder();
}
E.Laden = EvLaden;
var Q = EvLaden.prototype = Object.create(P); Q.constructor = EvLaden;
function null0(L) { return L.welt.gerichte.map(function () { return 0; }); }
Q.taktSchritt = function () { /* kein Ansturm im Event – hier gelten eigene Regeln */ };
Q.lauftempo = function (ich) { return Math.min(18, P.lauftempo.call(this, ich) * (this.welt.flink || 1)); };

/* ================= Hafen: Boote legen an, die Gäste bestellen vom Boot aus ================= */
Q.wasserwege = function () { var M = this.karte, i; for (i = 0; i < M.zelle.length; i++) if (M.zelle[i] === '~') M.kP[i] = 1; };
Q.booteBauen = function () {
  var M = this.karte, L = this; this.nTheke = this.plaetze.length;
  this.boote = this.welt.boote.map(function (b, n) {
    var o = { nr: n, b: b, x: b.x + b.ab * 11, z: b.z + M.vor, zu: 'weg', t: 0.5, v: 0, an: 0, reise: 0, g: [] };
    o.pl = b.sitze.map(function (s) { return { x: 0, z: 0, dx: s[0], dz: s[1], gast: 0, bed: M.i(s[2], s[3] + M.vor), bx: s[2] + 0.5, bz: s[3] + M.vor + 0.5, art: 'tisch', boot: o, tx: 0, tz: 0, ri: 0 }; }); return o;
  });
  this.boote.forEach(function (o) { L.plaetze = L.plaetze.concat(o.pl); L.bootStellen(o); });
};
Q.bootStellen = function (o) {
  var e = 1 - Math.pow(1 - o.v, 3); o.x = o.b.x + o.b.ab * 11 * (1 - e); o.pl.forEach(function (p) { p.x = o.x + p.dx; p.z = o.z + p.dz; p.tx = p.x; p.tz = p.z + 0.36; }); o.g.forEach(function (g) { g.x = g._x = g.platz.x; g.z = g._z = g.platz.z; });
};
Q.bootSchritt = function (dt) {
  var L = this, n = this.nTheke, B = this.boni, tempo = Math.min(2.2, B.tresor.teppich) * (this.schub > 0 ? 1.4 : 1); if (!this.st[0].L) return;
  this.boote.forEach(function (o) {
    n += o.pl.length; if (L.maxGaeste < n) return; if (!o.an) { o.an = 1; L.melde('boot', { o: o }); }
    if (o.zu === 'weg') { o.t -= dt * tempo; if (o.t > 0) return; o.zu = 'kommt'; o.v = 0; o.reise++; L.bootStellen(o); o.pl.forEach(function (p) { L.bootGast(o, p); }); }
    else if (o.zu === 'kommt') { o.v = Math.min(1, o.v + dt / 1.5 * tempo); L.bootStellen(o); if (o.v >= 1) { o.zu = 'da'; o.t = 0; o.g.forEach(function (g) { g.auf = null; g.da = L.t; if (B.bestell) { g.zu = 'bestellt'; L.melde('bestellt', { g: g }); } }); } }
    else if (o.zu === 'da') { var satt = true; o.g.forEach(function (g) { if (g.zu === 'fertig') g.uhr = 9; else satt = false; }); if (satt) { o.t += dt; if (o.t > 0.45) { o.zu = 'geht'; if (o.b.pirat) { L.schatz = { n: (L.schatz ? L.schatz.n : 0) + 1, uhr: 45 }; P.melde.call(L, 'piraten', { o: o }); } } } }
    else { o.g.forEach(function (g) { g.uhr = 9; }); o.v = Math.max(0, o.v - dt / 1.15 * tempo); L.bootStellen(o); if (o.v <= 0) { L.gaeste = L.gaeste.filter(function (g) { return g.boot !== o; }); o.pl.forEach(function (p) { p.von = null; }); o.g = []; o.zu = 'weg'; o.t = o.b.pirat ? 26 : 0.25; } }
  });
};
Q.bootGast = function (o, p) {
  var st = this.st.filter(function (s) { return s.L > 0; }), s = this.waehle(st), g = { x: p.x, z: p.z, platz: p, zu: 'wartet', auf: 1, i: s.i, n: 1 + (Math.random() * 3 | 0), an: 0, hat: 0, weg: null, wi: 0, ri: 0, uhr: 0, art: (Math.random() * 1e6) | 0, lauf: 0, gold: Math.random() * 100 < this.boni.gold, sauer: 0, feld: 0, da: this.t, boot: o };
  if (this.hunger) g.n += Math.floor(this.hunger) + (Math.random() < this.hunger % 1 ? 1 : 0); p.von = g; o.g.push(g); this.gaeste.push(g);
};
/* Bootsgäste zahlen doppelt, Piraten dreifach */
/* Trinkgeld aus dem Boot liegt auf dem Steg, nicht im Wasser */
Q.uebergabe = function (a, g) { this.bootGeld = g.boot ? (g.boot.b.pirat ? 3 : 2) : 1; P.uebergabe.call(this, a, g); this.bootGeld = 1; };
Q.trinkOrt = function (g) { return g.boot ? { x: g.platz.bx - 0.3, z: g.platz.bz } : P.trinkOrt.call(this, g); };
/* Anleger lohnen sich mehr als ein Platz an der Theke: dort wird doppelt gezahlt */
Q.nutzen = function (u) { var n = P.nutzen.call(this, u); return u.boot ? Math.max(n * 2, 0.3) : n; };
/* Die Verbesserungen heißen hier nach dem, was wirklich passiert */
Q.listeBauen = function () {
  P.listeBauen.call(this); var boote = !!this.welt.boote, N = boote ? [['Segunda caja', '+1 cliente en el mostrador'], ['Tercera caja', '+1 cliente en el mostrador'], ['Primer muelle', 'Un barco con 4 clientes que pagan el doble'], ['Segundo muelle', 'Otro barco que también paga el doble'], ['Tercer muelle', 'Otro barco que también paga el doble'], ['Bandera pirata', '6 piratas pagan el triple y dejan un cofre del tesoro']] : this.welt.id === 'kessel' ? [['Farol en la puerta', '+1 cliente en el mostrador'], ['Folletos mágicos', '+1 cliente en el mostrador'], ['Cartel parlante', '+1 cliente en el mostrador'], ['Mesa de las brujas', '+1 cliente en el mostrador']] : null;
  if (N) this.liste.forEach(function (u) { if (u.w !== 'gast') return; var nr = +u.id.slice(4), x = N[nr]; if (x) { u.name = x[0]; u.txt = x[1]; if (boote && nr > 1) u.boot = 1; } });   /* ab dem dritten: Anleger und Piraten */
  if (this.welt.id === 'kessel') this.liste.forEach(function (u) { if (u.name === 'Fuego Más Fuerte') u.name = 'Fuego Más Vivo'; });
  /* Boote und Piraten sind das Schönste am Hafen – die sollen früh kommen */
  if (this.welt.boote) { this.liste.forEach(function (u) { var f = { gast3: 0.5, gast4: 0.1, gast5: 0.003 }[u.id]; if (f) u.preis = K.rund(u.preis * f); }); this.liste.sort(function (a, b) { return a.preis - b.preis; }); }
};

Q.sichere = function () { this.sp.laden = this.stand(); };

/* ---------- Boni: nur Tresor und Tränke ---------- */
Q.wirkung = function (t, s) { var T = E.TRANK[t]; return T.w(s) * (1 + 0.04 * (this.buch.kraft || 0)); };
Q.auffrischen = function (neu) {
  P.auffrischen.call(this, neu); var B = this.boni, L = this, extra = this.schub > 0 ? 2 : 1; this.hunger = 0;
  (this.sp.tr || []).forEach(function (x) { if (!x.s) return; var T = E.TRANK[x.t], w = L.wirkung(x.t, x.s) * extra, k; for (k in T.b) { if (k === 'teppich') B.tresor.teppich += w * T.b[k]; else if (k === 'hunger') L.hunger += w; else if (k === 'bestell') B.bestell = 1; else B[k] += w * T.b[k]; } });
  if (this.schub > 0) { B.tA += 80; B.kA += this.welt.id === 'kessel' ? 60 : 150; }
};

/* ================= Zauberkessel ================= */
Q.kesselFelder = function () {
  var M = this.karte, l = [], r, c, x = 0, z = 0, n = 0, d; for (r = 0; r < M.H; r++) for (c = 0; c < M.W; c++) if (M.bei(c, r) === 'K') { x += c + 0.5; z += r + 0.5; n++; }
  this.kessel = { x: x / n, z: z / n }; for (r = 0; r < M.H; r++) for (c = 0; c < M.W; c++) { if (M.bei(c, r) !== ',') continue; d = 0; [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (q) { if (M.bei(c + q[0], r + q[1]) === 'K') d = 1; }); if (d) l.push(M.i(c, r)); } this.kFelder = l;
};
E.brauch = function (s, spar) { return Math.max(3, Math.ceil(12 * Math.pow(1.57, s) * (1 - 0.04 * (spar || 0)))); };   /* so viele von jeder der zwei Zutaten für die nächste Stufe */
Q.brauch = function (s) { return E.brauch(s, this.buch.spar); };
Q.maxStufe = function () { return 10 + (this.buch.hoch || 0); };
Q.plaetzeTrank = function () { return Math.min(5, 2 + (this.sp.platz || 0) + (this.buch.platz || 0)); };
Q.bedarf = function (i) { var L = this, n = 0, m = this.maxStufe(); this.sp.tr.forEach(function (x) { var T = E.TRANK[x.t], k = T.p.indexOf(i); if (k < 0 || x.s >= m) return; n += Math.max(0, L.brauch(x.s) - (k ? x.b : x.a)); }); return n - (this.unter ? this.unter[i] : 0); };
/* Diese Zutat wandert gerade in den Kessel? */
Q.istKessel = function (i) { return !!(this.sp.in && this.sp.in[i] && this.st[i].L && this.sp.tr.some(function (x) { return x.s < this.maxStufe() && E.TRANK[x.t].p.indexOf(i) >= 0; }, this)); };
Q.neuerTrank = function (t) {
  var T = E.TRANK[t], L = this; if (this.sp.tr.length >= this.plaetzeTrank() || this.sp.tr.some(function (x) { return x.t === t; })) return false;
  this.sp.tr.push({ t: t, s: 0, a: 0, b: 0 }); T.p.forEach(function (i) { L.sp.in[i] = 1; }); this.melde('trankNeu', { t: t }); return true;
};
Q.kippe = function (k) { this.sp.tr.splice(k, 1); this.auffrischen(); };
Q.gib = function (i, n) {
  var L = this, m = this.maxStufe(), best = null, bw = 2, auf = false; n = n || 1;
  while (n-- > 0) {
    best = null; bw = 2; this.sp.tr.forEach(function (x) { var k = E.TRANK[x.t].p.indexOf(i), hat; if (k < 0 || x.s >= m) return; hat = (k ? x.b : x.a) / L.brauch(x.s); if (hat < 1 && hat < bw) { bw = hat; best = x; best_k = k; } }); var best_k;
    if (!best) break; best_k = E.TRANK[best.t].p.indexOf(i); if (best_k) best.b++; else best.a++; var br = this.brauch(best.s);
    if (best.a >= br && best.b >= br) { best.s++; best.a = best.b = 0; auf = true; this.melde('trank', { t: best.t, s: best.s }); }
  }
  if (auf) this.auffrischen(); return auf;
};
Q.suche = function (a) {
  if (this.welt.id === 'kessel') {
    var L = this, offen = 0, kn = 0, kw = 0, i; for (i = 0; i < this.st.length; i++) if (this.st[i].L) { offen++; if (this.istKessel(i)) kn++; }
    if (kn) {
      this.leute.forEach(function (x) { if (x.kj) kw++; }); var soll = Math.round(this.leute.length * 0.4); if (this.leute.length > 1) soll = Math.max(1, Math.min(this.leute.length - 1, soll));
      if (kw < soll && this.kesselJob(a)) return true; if (P.suche.call(this, a)) return true; return this.kesselJob(a);
    }
  }
  return P.suche.call(this, a);
};
Q.kesselJob = function (a) {
  var best = null, bw = -1, i, j; this.unter = this.unter || null0(this);
  for (i = 0; i < this.st.length; i++) { if (!this.istKessel(i)) continue; var n = this.bedarf(i); if (n <= 0) continue; var s = this.st[i], m = null, md = 1e9; for (j = 0; j < s.m; j++) if (s.ms[j].frei) { var d = Math.abs(s.ms[j].x - a.x) + Math.abs(s.ms[j].z - a.z); if (d < md) { md = d; m = s.ms[j]; } } if (!m) continue; var w = n / (1 + this.unter[i]) - md * 0.4 + 50; if (w > bw) { bw = w; best = { i: i, m: m }; } }
  if (!best) return false; var bm = best.m; bm.frei = false; this.unter[best.i]++; a.kj = 1; a.g = null; a.ma = bm; a.i = best.i; this.schick(a, bm.feld, bm.ax + 0.5 - bm.dx * 0.18, bm.az + 0.5 - bm.dz * 0.18); a.zu = 'zurMaschine'; return true;
};
Q.arbeite = function (a, dt) {
  if (!a.kj) return P.arbeite.call(this, a, dt); var v = this.lauftempo(a.ich), B = this.boni, m = a.ma, z = K_zufall, L = this;
  switch (a.zu) {
    case 'zurMaschine': if (E.gehe(a, v, dt)) { a.ri = m.ri; a.zu = 'kocht'; a.sofort = z() * 100 < B.sA; a.voll = a.uhr = a.sofort ? 0.1 : this.kochzeit(a.i, a.ich); m.koch = 1; } return;
    case 'kocht': a.uhr -= dt; if (a.uhr > 0) return; m.koch = 0; m.frei = true; a.traegt = { i: a.i, q: 0, n: z() * 100 < B.dA ? 2 : 1, g: null, kessel: 1 }; if (a.sofort) this.melde('gut', { x: m.x, z: m.z, q: 0, sofort: true, n: 1 });
      var best = this.kFelder[0], bd = 1e9; this.kFelder.forEach(function (f) { var d = Math.hypot(f % L.karte.W + 0.5 - a.x, ((f / L.karte.W) | 0) + 0.5 - a.z); if (d < bd) { bd = d; best = f; } }); this.schick(a, best); a.zu = 'bringt'; return;
    case 'bringt': if (E.gehe(a, v, dt)) { a.ri = Math.atan2(this.kessel.x - a.x, this.kessel.z - a.z); a.zu = 'gibt'; a.uhr = 0.14; } return;
    case 'gibt': a.uhr -= dt; if (a.uhr > 0) return; var t = a.traegt; a.traegt = null; a.kj = 0; this.unter[t.i] = Math.max(0, this.unter[t.i] - 1); this.kz = this.kz || null0(this); this.kz[t.i] += t.n; this.melde('wurf', { x: a.x, z: a.z, i: t.i, n: t.n }); this.gib(t.i, t.n); a.zu = 'frei'; a.uhr = 0; return;
  }
  a.kj = 0; a.zu = 'frei';
};
function K_zufall() { return Math.random(); }
E.gehe = function (o, v, dt) { var w = o.weg; if (!w) return true; var rest = v * dt; while (o.wi < w.length) { var p = w[o.wi], dx = p.x - o.x, dz = p.z - o.z, l = Math.hypot(dx, dz); if (l > 1e-3) o.ri = Math.atan2(dx, dz); if (l > rest) { o.x += dx / l * rest; o.z += dz / l * rest; o.lauf += rest; return false; } o.x = p.x; o.z = p.z; o.lauf += l; rest -= l; o.wi++; } o.weg = null; return true; };

/* ================= Gäste ================= */
Q.neuerGast = function (platz) {
  var L = this, vorher = this.gaeste.length, W = this.wagen; if (platz.boot) return; if (W && (W.zu !== 'da' || W.rest <= 0)) return;
  /* Zutaten, die in den Kessel wandern, wird nur noch halb so oft bestellt – außer es gibt nichts anderes oder ein Tagesgericht läuft */
  var st = this.st, frei = this.welt.id === 'kessel' && !this.tag ? st.filter(function (s) { return s.L > 0 && !L.istKessel(s.i); }) : null; if (frei && frei.length && frei.length < st.filter(function (s) { return s.L > 0; }).length && Math.random() < 0.5) this.st = frei; P.neuerGast.call(this, platz); this.st = st;
  if (this.gaeste.length === vorher) return; var g = this.gaeste[this.gaeste.length - 1]; if (this.hunger) g.n += Math.floor(this.hunger) + (Math.random() < this.hunger % 1 ? 1 : 0);
  if (W) { var s = this.welt.steg || { x: this.karte.W / 2, z: -0.4 }; g.x = s.x + (Math.random() - 0.5) * 1.2; g.z = s.z; var f = this.karte.i(s.x | 0, 0); g.feld = f; g.weg = [{ x: g.x, z: g.z }].concat(this.karte.weg(f, platz.gast, 'G')).slice(0, -1).concat([{ x: platz.x, z: platz.z }]); g.wi = 0; g.trupp = W.nr; W.rest--; g.gold = g.gold || !!(W.koenig && W.rest === 0); if (W.koenig && W.rest === 0) g.koenig = 1; }
};
/* Kutter, Lore, Kutsche, Raumgleiter: bringt eine ganze Gruppe. Alle rechtzeitig satt → Kiste */
Q.wagenSchritt = function (dt) {
  var W = this.wagen, L = this, i, da = 0; W.t += dt; if (!this.st[0].L) { W.t = Math.min(W.t, 0.01); return; }
  for (i = 0; i < this.gaeste.length; i++) if (this.gaeste[i].zu !== 'geht' && this.gaeste[i].zu !== 'fertig') da++;
  if (W.zu === 'kommt') { if (W.t >= 1.7) { W.zu = 'da'; W.t = 0; W.nr++; W.voll = W.rest = Math.max(1, this.maxGaeste); W.koenig = this.welt.koenig && W.nr % 4 === 0; this.trupps = this.trupps || {}; this.trupps[W.nr] = { n: W.voll, satt: 0, seit: this.t }; this.melde('wagen', { nr: W.nr, n: W.voll }); } }
  else if (W.zu === 'da') { if (W.rest <= 0) { W.zu = 'geht'; W.t = 0; } }
  else if (W.zu === 'geht') { if (W.t >= 1.5 && da <= this.maxGaeste * 0.45) { W.zu = 'kommt'; W.t = 0; } }
};
E.MELDER = P.melde;
Q.melde = function (a, o) {
  if (a === 'satt' && this.trupps && o && o.g && o.g.trupp) { var T = this.trupps[o.g.trupp]; if (T && ++T.satt >= T.n && !this.welt.frist) delete this.trupps[o.g.trupp]; else if (T && T.satt >= T.n) { var z = this.t - T.seit; delete this.trupps[o.g.trupp]; P.melde.call(this, 'truppSatt', { zeit: z, gut: z <= this.welt.frist }); if (z <= this.welt.frist) this.schatz = { n: (this.schatz ? this.schatz.n : 0) + 1, uhr: 40 }; } }
  P.melde.call(this, a, o);
};
/* Weihnachtsmarkt: Wunschzettel – so viele Portionen von einem Gericht, dann gibt es ein Geschenk */
Q.neuerWunsch = function () { var o = this.st.filter(function (s) { return s.L; }), alt = this.wunsch ? this.wunsch.i : -1, l = o.filter(function (s) { return s.i !== alt; }); if (!o.length) return; var s = (l.length ? l : o)[(Math.random() * (l.length || o.length)) | 0], je = this.t > 20 ? this.verk / Math.max(5, this.t) : 0.15; this.wunsch = { i: s.i, n: Math.max(4, Math.min(60, Math.round(je * 42 / o.length))), hat: 0 }; };
Q.kasse = function (w, x, z, q, i, gold) { if (this.bootGeld > 1) w *= this.bootGeld; var r = P.kasse.call(this, w, x, z, q, i, gold); this.verk = (this.verk || 0) + 1; if (this.welt.wunsch) { if (!this.wunsch) this.neuerWunsch(); else if (this.wunsch.i === i && ++this.wunsch.hat >= this.wunsch.n) { this.schatz = { n: (this.schatz ? this.schatz.n : 0) + 1, uhr: 60 }; P.melde.call(this, 'wunsch', { i: i }); this.neuerWunsch(); } } return r; };
Q.schatzWert = function () { return this.schatz ? Math.max(this.rate * (this.boote ? 14 : 22), this.durchschnitt() * 6) * this.schatz.n : 0; };
Q.schritt = function (dt) {
  if (this.wagen) this.wagenSchritt(dt); if (this.boote) this.bootSchritt(dt); if (this.schatz) { this.schatz.uhr -= dt; if (this.schatz.uhr <= 0) { var sw = this.schatzWert() * 0.5; this.geld += sw; this.ges += sw; this.schatz = null; } }   /* nicht angetippt: die Hälfte gibt es trotzdem */
  if (this.schub > 0) { this.schub -= dt; if (this.schub <= 0) { this.schub = 0; this.auffrischen(); } }
  P.schritt.call(this, dt);
  /* Zutaten je Sekunde merken (für die Zeit, in der das Event zu ist) */
  if (this.kz) { this.kzt = (this.kzt || 0) + dt; if (this.kzt >= 5) { for (var i = 0; i < this.st.length; i++) { this.sp.kr[i] += (this.kz[i] / this.kzt - this.sp.kr[i]) * 0.2; this.kz[i] = 0; } this.kzt = 0; } }
};

/* ================= Kalender: Wochenende = Zauberkessel, Mo–Do = Wechsel-Event ================= */
E.REIHE = ['hafen']; E.FEST = 'weihnacht';   /* im Dezember läuft unter der Woche der Weihnachtsmarkt */
function tag(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
E.offen = function (jetzt) {
  var d = new Date(jetzt), wt = (d.getDay() + 6) % 7, mo = new Date(d.getFullYear(), d.getMonth(), d.getDate() - wt), aus = [], woche = Math.round((Date.UTC(mo.getFullYear(), mo.getMonth(), mo.getDate()) - Date.UTC(2026, 11, 21)) / 6048e5), n = E.REIHE.length;
  function um(t, h) { return new Date(mo.getFullYear(), mo.getMonth(), mo.getDate() + t, h).getTime(); }
  /* Weihnachten 2026: alles offen von Heiligabend bis Montagfrüh */
  var w0 = new Date(2026, 11, 24).getTime(), w1 = new Date(2026, 11, 28, 6).getTime();
  if (jetzt >= w0 && jetzt < w1) { aus.push({ id: 'kessel', bis: w1, per: '2026-12-24' }); [E.FEST].concat(E.REIHE).forEach(function (w) { aus.push({ id: w, bis: w1, per: '2026-12-24' }); }); return aus; }
  if (jetzt >= um(4, 16)) aus.push({ id: 'kessel', bis: um(7, 6), per: tag(new Date(um(4, 16))) }); else if (jetzt < um(0, 6)) aus.push({ id: 'kessel', bis: um(0, 6), per: tag(new Date(um(-3, 16))) });
  if (jetzt >= um(0, 16) && jetzt < um(3, 22)) aus.push({ id: mo.getMonth() === 11 && mo.getDate() < 25 ? E.FEST : E.REIHE[((woche % n) + n) % n], bis: um(3, 22), per: tag(new Date(um(0, 16))) });
  return aus;
};
if (typeof module !== 'undefined') module.exports = E;
if (typeof window === 'undefined') return;

/* =====================================================================================================================
   Ab hier: Bild und Bedienung (nur im Browser)
   ===================================================================================================================== */

/* ---------- Eigene Modelle: Zutaten und Geräte ---------- */
var Es = {}, Ge = {};
Es.ev_minze = function (k) { for (var i = 0; i < 9; i++) { var a = i * 0.7, r = 0.05 + (i % 3) * 0.035, h = 0.2 + (i % 4) * 0.05; k.stab('e', '#3f9a5c', [Math.cos(a) * 0.02, 0.02, Math.sin(a) * 0.02], [Math.cos(a) * r * 1.4, h, Math.sin(a) * r * 1.4], 0.012, 5); [0.55, 0.8, 1].forEach(function (q, j) { k.kug('e', ['#7fe0a4', '#59c98a', '#a6f2c6'][(i + j) % 3], Math.cos(a) * r * 1.4 * q + Math.cos(a + 1.5) * 0.045, h * q, Math.sin(a) * r * 1.4 * q + Math.sin(a + 1.5) * 0.045, 0.06, 0.022, 0.038, 7); }); } k.zyl('e', '#f0e2b8', 0, 0.05, 0, 0.055, 0.055, 0.05, 12); };
Es.ev_beere = function (k) { k.dreh('e', '#b57b45', 0, 0, 0, [[0, 0], [0.13, 0], [0.2, 0.12], [0.215, 0.13], [0.19, 0.12], [0, 0.04]], 20); k.ring('e', '#8f5a30', 0, 0.125, 0, 0.205, 0.018); for (var i = 0; i < 15; i++) { var a = i * 2.4, r = Math.sqrt(i) * 0.044; k.kug('e', ['#ff4a3a', '#e01f38', '#ff7a4a'][i % 3], Math.cos(a) * r, 0.17 + (15 - i) * 0.0075, Math.sin(a) * r, 0.055, 0.055, 0.055, 9); } k.kug('e', '#5fb04a', 0.05, 0.3, 0.02, 0.06, 0.012, 0.03, 7); k.kug('e', '#7fce5c', -0.03, 0.3, -0.02, 0.05, 0.012, 0.03, 7); };
Es.ev_pilz = function (k) { [[0, 0, 1], [0.13, 0.07, 0.68], [-0.12, 0.06, 0.6]].forEach(function (p, n) { var s = p[2]; k.zyl('e', '#f3ead8', p[0], 0, p[1], 0.05 * s, 0.038 * s, 0.2 * s, 12); k.dreh('e', ['#25b7b0', '#7a5fe0', '#2f9fd8'][n], p[0], 0.18 * s, p[1], [[0, 0.01], [0.16 * s, 0], [0.175 * s, 0.03 * s], [0.13 * s, 0.11 * s], [0.06 * s, 0.15 * s], [0, 0.16 * s]], 18); for (var i = 0; i < 6; i++) { var a = i * 1.05 + n; k.kug('e', '#eafffb', p[0] + Math.cos(a) * 0.105 * s, 0.295 * s, p[1] + Math.sin(a) * 0.105 * s, 0.024 * s, 0.018 * s, 0.024 * s, 7); } k.kug('e', '#eafffb', p[0], 0.335 * s, p[1], 0.03 * s, 0.015 * s, 0.03 * s, 7); }); };
function sternForm(r0, r1) { var p = []; for (var i = 0; i < 10; i++) { var a = PI / 2 + i * PI / 5, r = i % 2 ? r1 : r0; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; }
Es.ev_honig = function (k) { k.dreh('e', '#ffb928', 0, 0, 0, [[0, 0], [0.12, 0], [0.165, 0.05], [0.165, 0.17], [0.12, 0.23], [0, 0.23]], 20); k.zyl('e', '#fff1c0', 0, 0.225, 0, 0.115, 0.115, 0.03, 18); k.zyl('e', '#c98a45', 0, 0.255, 0, 0.13, 0.13, 0.035, 18); k.box('e', '#fff8e4', 0, 0.07, 0.158, 0.15, 0.1, 0.02, 0.008); k.form('e', '#ff9a1e', sternForm(0.045, 0.02), 0.012, 0, 0.12, 0.168); k.stab('e', '#a5703a', [0.05, 0.28, 0], [0.17, 0.43, 0.02], 0.014, 7); k.kug('e', '#ffd34d', 0.05, 0.3, 0, 0.045, 0.045, 0.045, 9); };
Es.ev_pfeffer = function (k) { [[-0.09, 0, 0.35], [0.03, 0.05, -0.1], [0.12, -0.03, -0.6]].forEach(function (p, n) { var i, x = p[0], z = p[1]; for (i = 0; i < 8; i++) { var t = i / 7, r = 0.056 * (1 - t * 0.82); k.kug('e', t > 0.7 ? '#ffb02e' : ['#e8261c', '#ff4a24', '#d81a2a'][n], x + p[2] * 0.24 * t * t, 0.24 - t * 0.2, z + 0.05 * t, r, 0.035, r, 9); } k.zyl('e', '#4f9a3a', x, 0.255, z, 0.045, 0.02, 0.035, 9); k.stab('e', '#4f9a3a', [x, 0.28, z], [x - 0.03, 0.34, z], 0.012, 6); }); k.kug('e', '#8a4a2a', 0.0, 0.012, 0.03, 0.22, 0.012, 0.13, 14); };
Es.ev_krabbe = function (k) { k.dreh('e', '#ffffff', 0, 0, 0, [[0, 0.012], [0.15, 0.014], [0.24, 0.045], [0.25, 0.05], [0.24, 0.03], [0.15, 0], [0, 0]], 22); for (var n = 0; n < 5; n++) { var a = n * 1.257, cx = Math.cos(a) * 0.11, cz = Math.sin(a) * 0.11; for (var i = 0; i < 6; i++) { var b = a + i * 0.5 - 1.2, r = 0.055; k.kug('e', i % 2 ? '#ff9a80' : '#ffb8a0', cx + Math.cos(b) * r, 0.075, cz + Math.sin(b) * r, 0.034 - i * 0.0035, 0.032, 0.034 - i * 0.0035, 8); } } k.kug('e', '#8fd35c', 0, 0.06, 0, 0.06, 0.03, 0.06, 8); k.kug('e', '#ffd34d', 0, 0.09, 0, 0.035, 0.03, 0.035, 8); };
Es.ev_lebkuchen = function (k) { var p = [], q = [], i, t; for (i = 0; i < 26; i++) { t = i / 26 * 2 * PI; var x = 16 * Math.pow(Math.sin(t), 3), y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); p.push([x * 0.0118, y * 0.0118]); q.push([x * 0.0098, y * 0.0098 + 0.002]); } k.form('e', '#9a5a2a', p, 0.06, 0, 0.2, -0.03, -0.22); k.form('e', '#b06a34', q, 0.012, 0, 0.202, 0.028, -0.22); for (i = 0; i < 26; i += 2) k.kug('e', i % 4 ? '#ffffff' : '#ff8fb0', p[i][0] * 0.93, 0.2 + p[i][1] * 0.93, 0.035 + p[i][1] * -0.2, 0.019, 0.019, 0.014, 7); k.form('e', '#ffffff', sternForm(0.06, 0.027), 0.014, 0, 0.2, 0.04, -0.22); };
Es.ev_punsch = function (k) { k.dreh('e', '#c8322f', 0, 0, 0, [[0, 0], [0.11, 0], [0.125, 0.03], [0.125, 0.25], [0.105, 0.25], [0.1, 0.05], [0, 0.04]], 20); k.zyl('e', '#8f1f3a', 0, 0.2, 0, 0.105, 0.105, 0.02, 18); k.ring('e', '#c8322f', 0.15, 0.13, 0, 0.06, 0.02, 0); for (var i = 0; i < 6; i++) { var a = i * PI / 3; k.stab('e', '#ffffff', [Math.cos(a) * 0.127, 0.13, Math.sin(a) * 0.127 - 0.028], [Math.cos(a) * 0.127, 0.13, Math.sin(a) * 0.127 + 0.028], 0.01, 5); } k.zyl('e', '#ff9a2e', -0.04, 0.215, 0.03, 0.055, 0.055, 0.015, 14); k.stab('e', '#8a4f24', [0.03, 0.12, -0.03], [0.09, 0.37, -0.05], 0.016, 7); k.kug('e', '#ffffff', 0, 0.045, 0, 0.13, 0.02, 0.13, 16); };
Es.ev_mandeln = function (k) { k.zyl('e', '#f4e6c8', 0, 0, 0, 0.015, 0.15, 0.3, 16); for (var i = 0; i < 4; i++) k.ring('e', '#c8322f', 0, 0.09 + i * 0.06, 0, 0.045 + i * 0.03, 0.008); for (i = 0; i < 17; i++) { var a = i * 2.4, r = Math.sqrt(i) * 0.031; k.kug('e', ['#a4562a', '#8a4420', '#bd6a34'][i % 3], Math.cos(a) * r, 0.31 + (17 - i) * 0.005, Math.sin(a) * r, 0.046, 0.032, 0.034, 8); } };
Es.ev_stollen = function (k) { k.box('e', '#a87443', 0, 0, 0, 0.46, 0.025, 0.27, 0.01); k.kug('e', '#c98a4a', -0.03, 0.09, 0, 0.17, 0.085, 0.105, 16); k.kug('e', '#ffffff', -0.03, 0.115, 0, 0.155, 0.072, 0.09, 16); for (var i = 0; i < 9; i++) k.kug('e', ['#d8322f', '#6a3a20', '#4f9a3a'][i % 3], -0.14 + (i % 5) * 0.055, 0.17 - Math.abs(i % 5 - 2) * 0.012, ((i % 3) - 1) * 0.045, 0.014, 0.011, 0.014, 6); k.zyl('e', '#f0d8a4', 0.16, 0.025, 0.02, 0.075, 0.075, 0.03, 16); [[0.13, 0.03], [0.18, 0], [0.17, 0.06]].forEach(function (p, i) { k.kug('e', i ? '#6a3a20' : '#d8322f', p[0], 0.058, p[1], 0.014, 0.008, 0.014, 6); }); };
function unter(k, f) { k.box('matt', '#2c2433', 0, 0, -0.03, 0.9, 0.08, 0.84); k.box('matt', '#7d5638', 0, 0.08, 0, 0.96, 0.72, 0.92, 0.03); k.box('matt', '#93683f', 0, 0.14, 0.462, 0.8, 0.5, 0.02, 0.008); k.zyl('metall', '#d9b65a', 0.3, 0.38, 0.475, 0.03, 0.03, 0.03, 10); k.box('matt', '#b98a58', 0, 0.8, 0, 1.0, 0.06, 0.96, 0.015); k.box('glanz', f, 0, 0.7, 0.475, 0.9, 0.07, 0.015); }
Ge.ev_beet = function (k, f) { unter(k, f); k.box('matt', '#8f6038', 0, 0.86, 0, 0.86, 0.16, 0.78, 0.03); k.box('matt', '#4a3426', 0, 1.0, 0, 0.76, 0.03, 0.68); for (var i = 0; i < 20; i++) { var x = -0.3 + (i % 5) * 0.15, z = -0.24 + ((i / 5) | 0) * 0.16, h = 0.1 + ((i * 7) % 5) * 0.03; k.stab('matt', '#3f9a5c', [x, 1.02, z], [x + 0.02, 1.02 + h, z], 0.012, 5); k.kug('matt', i % 2 ? '#7fe0a4' : '#59c98a', x + 0.02, 1.05 + h, z, 0.07, 0.045, 0.06, 7); k.kug('matt', '#a6f2c6', x - 0.02, 1.02 + h * 0.6, z + 0.02, 0.05, 0.03, 0.045, 6); } };
Ge.ev_presse = function (k, f) { unter(k, f); k.zyl('matt', '#a5703a', 0, 0.86, 0, 0.33, 0.36, 0.4, 18); [0.93, 1.16].forEach(function (y) { k.ring('metall', '#8d98a4', 0, y, 0, 0.355, 0.018); }); k.zyl('glanz', '#e01f38', 0, 1.2, 0, 0.33, 0.33, 0.04, 18); for (var i = 0; i < 9; i++) k.kug('glanz', i % 2 ? '#ff4a3a' : '#e01f38', Math.cos(i * 2.4) * 0.2 * (i / 9 + 0.3), 1.27, Math.sin(i * 2.4) * 0.2 * (i / 9 + 0.3), 0.07, 0.07, 0.07, 8); k.stab('metall', '#c9d1d8', [0, 1.25, 0], [0, 1.6, 0], 0.03); k.stab('matt', '#7a4f2a', [-0.28, 1.58, 0], [0.28, 1.58, 0], 0.03); k.kug('glanz', '#ff6a5c', 0.28, 1.58, 0, 0.05); k.kug('glanz', '#ff6a5c', -0.28, 1.58, 0, 0.05); };
Ge.ev_destille = function (k, f) { unter(k, f); k.kug('glas', '#dff6ff', -0.16, 1.12, 0.02, 0.25, 0.25, 0.25, 18); k.kug('licht', '#2fd0c4', -0.16, 1.07, 0.02, 0.21, 0.17, 0.21, 16); k.zyl('metall', '#c98a5a', -0.16, 1.35, 0.02, 0.07, 0.06, 0.14, 12); k.stab('metall', '#c98a5a', [-0.16, 1.48, 0.02], [0.2, 1.4, 0.02], 0.025); k.stab('metall', '#c98a5a', [0.2, 1.4, 0.02], [0.26, 1.1, 0.02], 0.025); k.zyl('glas', '#dff6ff', 0.27, 0.86, 0.04, 0.12, 0.12, 0.26, 14); k.zyl('licht', '#8f7bff', 0.27, 0.87, 0.04, 0.1, 0.1, 0.15, 14); k.ring('metall', '#8d98a4', -0.16, 0.9, 0.02, 0.17, 0.025); k.zyl('glut', '#ff9a3a', -0.16, 0.862, 0.02, 0.1, 0.05, 0.05, 10); };
Ge.ev_korb = function (k, f) { unter(k, f); for (var i = 0; i < 7; i++) { var r = [0.31, 0.33, 0.325, 0.295, 0.24, 0.165, 0.09][i]; k.ring('matt', i % 2 ? '#e9b04a' : '#d99a35', -0.08, 0.92 + i * 0.085, -0.04, r - 0.03, 0.055); k.zyl('matt', '#c98a2e', -0.08, 0.88 + i * 0.085, -0.04, r - 0.03, r - 0.05, 0.085, 16); } k.kug('matt', '#3a2718', -0.08, 0.98, 0.29, 0.075, 0.07, 0.03, 12); k.zyl('glanz', '#ffb928', 0.33, 0.86, 0.24, 0.1, 0.1, 0.17, 14); k.zyl('matt', '#fff8e4', 0.33, 1.03, 0.24, 0.105, 0.105, 0.03, 14); [[-0.4, 1.3, 0.2], [0.25, 1.4, 0.05]].forEach(function (p) { k.kug('glanz', '#ffd34d', p[0], p[1], p[2], 0.045, 0.035, 0.035, 8); k.kug('matt', '#2c2433', p[0] - 0.03, p[1], p[2], 0.02, 0.034, 0.034, 7); }); };
Ge.ev_moerser = function (k, f) { unter(k, f); k.dreh('matt', '#7f7a8c', 0, 0.86, 0, [[0, 0], [0.2, 0], [0.17, 0.06], [0.32, 0.28], [0.33, 0.34], [0.27, 0.34], [0.2, 0.2], [0, 0.18]], 22); k.zyl('glut', '#ff5a24', 0, 1.12, 0, 0.22, 0.25, 0.03, 20); for (var i = 0; i < 6; i++) k.kug('glut', i % 2 ? '#ffb02e' : '#ff3a1a', Math.cos(i) * 0.13, 1.17, Math.sin(i) * 0.13, 0.05, 0.035, 0.05, 7); k.stab('matt', '#a5a0b4', [0.06, 1.16, 0], [0.26, 1.58, 0.06], 0.045, 10); k.kug('matt', '#bdb8cc', 0.265, 1.59, 0.06, 0.065, 0.06, 0.065, 10); [[-0.38, 0.28], [0.38, 0.3]].forEach(function (p) { k.kug('glanz', '#e8261c', p[0], 0.9, p[1], 0.05, 0.05, 0.09, 8); }); };
Ge.ev_kesselchen = function (k, f) { unter(k, f); k.zyl('matt', '#1d2024', 0, 0.86, 0, 0.3, 0.3, 0.05, 18); k.ring('glut', '#ff6a2a', 0, 0.915, 0, 0.22, 0.03); k.dreh('metall', '#d8864a', 0, 0.92, 0, [[0, 0], [0.26, 0.01], [0.34, 0.12], [0.34, 0.34], [0.37, 0.37], [0.31, 0.37], [0.3, 0.12], [0, 0.06]], 24); k.zyl('glanz', '#8f1f3a', 0, 1.2, 0, 0.305, 0.305, 0.03, 22); [[0.1, 0.08], [-0.13, 0.02], [0.02, -0.14]].forEach(function (p) { k.zyl('glanz', '#ff9a2e', p[0], 1.225, p[1], 0.07, 0.07, 0.014, 14); k.zyl('glanz', '#ffc27a', p[0], 1.23, p[1], 0.05, 0.05, 0.014, 14); }); k.stab('metall', '#c9d1d8', [0.1, 1.22, -0.1], [0.38, 1.62, -0.18], 0.022); k.stab('matt', '#8a4f24', [-0.18, 1.23, -0.1], [-0.05, 1.25, -0.16], 0.02); };
Ge.ev_mandelpfanne = function (k, f) { unter(k, f); k.zyl('matt', '#1d2024', 0, 0.86, 0, 0.3, 0.3, 0.05, 18); k.ring('glut', '#ff6a2a', 0, 0.915, 0, 0.22, 0.03); k.dreh('metall', '#d8864a', 0, 0.93, 0, [[0, 0], [0.24, 0.01], [0.38, 0.17], [0.41, 0.18], [0.36, 0.18], [0.22, 0.05], [0, 0.04]], 24); for (var i = 0; i < 30; i++) { var a = i * 2.4, r = Math.sqrt(i) * 0.052; k.kug('glanz', ['#a4562a', '#8a4420', '#bd6a34'][i % 3], Math.cos(a) * r, 1.07 - r * 0.06, Math.sin(a) * r, 0.05, 0.035, 0.036, 7); } k.stab('matt', '#c48a52', [0.05, 1.08, 0.05], [0.36, 1.5, -0.1], 0.024); [[-0.38, 0.3], [0.38, 0.32]].forEach(function (p) { k.zyl('matt', '#f4e6c8', p[0], 0.86, p[1], 0.01, 0.07, 0.18, 10); }); };
Ge.ev_feuer = function (k, f) { unter(k, f); k.box('matt', '#5d5866', 0, 0.86, 0, 0.86, 0.1, 0.78, 0.03); for (var i = 0; i < 6; i++) k.kug('glut', i % 2 ? '#ff7a24' : '#ffb02e', -0.25 + i * 0.1, 0.98, (i % 2 - 0.5) * 0.2, 0.08, 0.07, 0.09, 8); [-0.36, 0.36].forEach(function (x) { k.stab('metall', '#4b5058', [x, 0.92, 0], [x, 1.36, 0], 0.03); }); k.stab('metall', '#9aa5af', [-0.42, 1.32, 0], [0.42, 1.32, 0], 0.022); k.kug('glanz', '#a85a22', 0, 1.32, 0, 0.23, 0.13, 0.13, 14); };
/* ---------- Zauberkessel: Zutaten ---------- */
function drehe2(p, w) { var c = Math.cos(w), s = Math.sin(w); return p.map(function (q) { return [q[0] * c - q[1] * s, q[0] * s + q[1] * c]; }); }
Es.ez_feder = function (k) { [[-0.42, '#2b3566', -0.03], [0.05, '#3a4b8f', 0.0], [0.5, '#4b3b86', 0.03]].forEach(function (f) { var p = [[0, 0.02], [0.05, 0.1], [0.075, 0.24], [0.045, 0.38], [0, 0.47], [-0.045, 0.38], [-0.075, 0.24], [-0.05, 0.1]]; k.form('e', f[1], drehe2(p, f[0]), 0.018, 0, 0, f[2], -0.12); k.stab('e', '#cfd6f5', [0, 0, f[2] + 0.02], [-Math.sin(f[0]) * 0.44, Math.cos(f[0]) * 0.44, f[2] - 0.03], 0.009, 5); }); k.kug('e', '#ffd34d', 0, 0.045, 0.02, 0.05, 0.035, 0.05, 9); };
Es.ez_schuppe = function (k) { [[-0.12, 0, 0.3, 0], [0.12, 0.01, -0.3, 1], [0, 0.1, 0.05, 2], [-0.1, 0.17, -0.35, 1], [0.1, 0.19, 0.35, 0]].forEach(function (s, i) { var p = [[0, 0.17], [0.11, 0.1], [0.12, -0.01], [0.06, -0.1], [0, -0.14], [-0.06, -0.1], [-0.12, -0.01], [-0.11, 0.1]], f = ['#18b48c', '#2ad0a0', '#6ff0c4'][s[3]]; k.form('e', '#ffd86a', drehe2(p.map(function (q) { return [q[0] * 1.13, q[1] * 1.13]; }), s[2]), 0.018, s[0], s[1] + 0.13, -0.05 + i * 0.034, -0.35); k.form('e', f, drehe2(p, s[2]), 0.03, s[0], s[1] + 0.135, -0.04 + i * 0.034, -0.35); }); };
Es.ez_horn = function (k) { for (var i = 0; i < 9; i++) { var r = 0.095 * (1 - i / 9.6), y = 0.04 + i * 0.046; k.kug('e', i % 2 ? '#fff3fb' : '#ffc4e6', Math.sin(i * 0.12) * 0.03, y, 0, r, 0.036, r, 14); } k.kug('e', '#ffd34d', 0, 0.02, 0, 0.13, 0.03, 0.13, 14); [[-0.17, 0.1, '#ffe14a'], [0.18, 0.19, '#8fe6ff'], [-0.15, 0.31, '#ff8fd0'], [0.13, 0.36, '#ffe14a']].forEach(function (s) { k.form('e', s[2], sternForm(0.05, 0.022), 0.012, s[0], s[1], 0.04); }); };
Es.ez_geist = function (k) { k.dreh('e', '#dfe9ff', 0, 0.08, 0, [[0, 0], [0.09, 0.02], [0.15, 0.08], [0.165, 0.17], [0.14, 0.28], [0.08, 0.34], [0, 0.36]], 20); [-0.1, 0, 0.1].forEach(function (x, i) { k.kug('e', '#c6d6ff', x, 0.09 - (i % 2) * 0.03, 0.03, 0.05, 0.07, 0.07, 9); }); [-0.055, 0.055].forEach(function (x) { k.kug('e', '#3a3470', x, 0.29, 0.128, 0.022, 0.034, 0.016, 8); k.kug('e', '#ffb4d2', x * 1.75, 0.235, 0.125, 0.022, 0.013, 0.01, 7); }); k.kug('e', '#3a3470', 0, 0.235, 0.152, 0.016, 0.02, 0.012, 7); k.kug('e', '#dfe9ff', 0.15, 0.2, 0.05, 0.045, 0.035, 0.04, 8); k.kug('e', '#dfe9ff', -0.15, 0.2, 0.05, 0.045, 0.035, 0.04, 8); };
Es.ez_traene = function (k) { [[-0.09, 0, 0.9, '#4bb8ff'], [0.1, 0.05, 0.75, '#7fdcff'], [0.01, -0.07, 1.15, '#2f9cf0']].forEach(function (d) { var s = d[2]; k.dreh('e', d[3], d[0], 0.01, d[1], [[0, 0], [0.07 * s, 0.015 * s], [0.105 * s, 0.075 * s], [0.095 * s, 0.14 * s], [0.055 * s, 0.22 * s], [0.018 * s, 0.31 * s], [0, 0.34 * s]], 18); k.kug('e', '#ffffff', d[0] - 0.04 * s, 0.13 * s, d[1] + 0.08 * s, 0.016 * s, 0.032 * s, 0.012 * s, 7); }); };
Es.ez_kaefer = function (k) { k.kug('e', '#19b7a6', 0, 0.12, 0, 0.16, 0.12, 0.19, 16); k.kug('e', '#7dfbe0', 0, 0.2, -0.02, 0.07, 0.045, 0.1, 10); k.kug('e', '#23385e', 0, 0.11, 0.19, 0.09, 0.075, 0.075, 12); k.box('e', '#0e6f6c', 0, 0.2, -0.02, 0.012, 0.045, 0.3); [[-0.09, 0.05], [0.09, 0.05], [-0.08, -0.08], [0.08, -0.08]].forEach(function (p) { k.kug('e', '#d6ff5c', p[0], 0.2, p[1], 0.03, 0.02, 0.035, 8); }); [-1, 1].forEach(function (s) { k.kug('e', '#ffffff', s * 0.045, 0.15, 0.245, 0.024, 0.026, 0.018, 8); k.kug('e', '#1d2338', s * 0.045, 0.15, 0.26, 0.012, 0.014, 0.01, 6); k.stab('e', '#23385e', [s * 0.04, 0.17, 0.22], [s * 0.1, 0.3, 0.27], 0.009, 5); k.kug('e', '#d6ff5c', s * 0.1, 0.305, 0.272, 0.02); [0.1, -0.02, -0.13].forEach(function (z) { k.stab('e', '#23385e', [s * 0.13, 0.08, z], [s * 0.23, 0.0, z + 0.02], 0.013, 5); }); }); };
Es.ez_wasser = function (k) { k.dreh('e', '#8fa3d8', 0, 0, 0, [[0, 0], [0.12, 0], [0.17, 0.2], [0.185, 0.21], [0.165, 0.21], [0.12, 0.04], [0, 0.03]], 20); k.ring('e', '#ffd34d', 0, 0.19, 0, 0.175, 0.014); k.ring('e', '#ffd34d', 0, 0.05, 0, 0.14, 0.012); k.zyl('e', '#6fe6ff', 0, 0.17, 0, 0.155, 0.158, 0.012, 20); k.kug('e', '#e8fdff', 0.03, 0.185, 0.02, 0.07, 0.008, 0.05, 10); k.ring('e', '#cfd8f2', 0, 0.21, 0, 0.17, 0.011, 0, PI); k.dreh('e', '#8ff0ff', 0, 0.22, 0, [[0, 0], [0.035, 0.012], [0.045, 0.045], [0.02, 0.1], [0, 0.13]], 12); };
Es.ez_seide = function (k) { k.zyl('e', '#c58be8', 0, 0, 0, 0.13, 0.13, 0.045, 18); k.zyl('e', '#c58be8', 0, 0.29, 0, 0.13, 0.13, 0.045, 18); for (var i = 0; i < 8; i++) k.ring('e', i % 2 ? '#f6f3ff' : '#d8d2f2', 0, 0.065 + i * 0.03, 0, 0.09 + Math.sin(i / 7 * PI) * 0.022, 0.02); k.stab('e', '#f6f3ff', [0.1, 0.1, 0.05], [0.24, 0.012, 0.12], 0.007, 5); k.kug('e', '#4a3a78', 0, 0.375, 0, 0.065, 0.05, 0.065, 12); [-0.025, 0.025].forEach(function (x) { k.kug('e', '#ffffff', x, 0.395, 0.052, 0.017); k.kug('e', '#1d2338', x, 0.395, 0.066, 0.008); }); for (i = 0; i < 8; i++) { var a = i < 4 ? -0.7 + i * 0.45 : PI - 0.7 + (i - 4) * 0.45; k.stab('e', '#4a3a78', [Math.cos(a) * 0.05, 0.375, Math.sin(a) * 0.05], [Math.cos(a) * 0.13, 0.335, Math.sin(a) * 0.13], 0.009, 5); } };
Es.ez_pilz = function (k) { Es.ev_pilz(k); };
Es.ez_unke = function (k) { k.kug('e', '#5fc23e', 0, 0.12, 0, 0.17, 0.125, 0.15, 16); k.kug('e', '#eaf79a', 0, 0.09, 0.06, 0.13, 0.085, 0.105, 14); [-1, 1].forEach(function (s) { k.kug('e', '#5fc23e', s * 0.085, 0.245, 0.03, 0.055, 0.055, 0.05, 10); k.kug('e', '#fff6c0', s * 0.085, 0.255, 0.066, 0.036, 0.04, 0.025, 9); k.kug('e', '#1d2338', s * 0.085, 0.255, 0.087, 0.022, 0.014, 0.01, 7); k.kug('e', '#4aa52e', s * 0.17, 0.06, 0.03, 0.06, 0.06, 0.11, 9); k.kug('e', '#7fdc55', s * 0.13, 0.018, 0.15, 0.055, 0.018, 0.04, 8); }); k.kug('e', '#3d8a28', 0, 0.165, 0.135, 0.09, 0.008, 0.03, 9); [[-0.05, 0.05], [0.07, -0.05], [0, -0.09]].forEach(function (p) { k.kug('e', '#3d8a28', p[0], 0.235, p[1], 0.026, 0.012, 0.026, 7); }); };

/* ---------- Zauberkessel: die Plätze, an denen die Zutaten entstehen (jeder mit eigenem Wesen) ---------- */
function podest(k, f, h) { k.zyl('matt', '#4b3a5c', 0, 0, 0, 0.47, 0.46, 0.05, 22); k.zyl('matt', f || '#7d6794', 0, 0.05, 0, 0.44, 0.42, h || 0.13, 22); k.ring('metall', '#e2bd5c', 0, 0.05 + (h || 0.13), 0, 0.415, 0.018); }
function auge(k, x, y, z, r) { k.kug('glanz', '#ffffff', x, y, z, r, r * 1.1, r * 0.7, 9); k.kug('matt', '#1d2338', x, y, z + r * 0.5, r * 0.55, r * 0.66, r * 0.35, 8); }
Ge.em_feder = function (k) { podest(k); k.stab('matt', '#8a6a58', [0, 0.15, -0.1], [0, 0.55, -0.1], 0.045); k.stab('matt', '#8a6a58', [-0.34, 0.55, -0.1], [0.34, 0.55, -0.1], 0.04); k.kug('matt', '#2d3768', 0, 0.8, -0.06, 0.21, 0.24, 0.2, 14); k.kug('matt', '#333f78', 0, 1.07, 0.02, 0.165, 0.155, 0.16, 14); k.kug('matt', '#46559a', 0, 0.76, 0.07, 0.13, 0.16, 0.09, 12); [-1, 1].forEach(function (s) { k.kug('matt', '#222a54', s * 0.19, 0.78, -0.08, 0.055, 0.2, 0.15, 10); auge(k, s * 0.075, 1.1, 0.135, 0.045); k.zyl('glanz', '#f0a92e', s * 0.07, 0.53, 0.0, 0.025, 0.03, 0.05, 7); }); k.zyl('glanz', '#f5b433', 0, 0.98, 0.21, 0.052, 0.004, 0.16, 9, PI / 2); k.form('matt', '#222a54', [[-0.09, 0], [0.09, 0], [0.12, -0.34], [0, -0.28], [-0.12, -0.34]], 0.04, 0, 0.72, -0.24); [[-0.22, 0.25, 0.5], [0.2, 0.28, -0.4]].forEach(function (p) { k.form('matt', '#4b5cab', drehe2([[0, 0], [0.045, 0.08], [0.03, 0.22], [0, 0.27], [-0.03, 0.22], [-0.045, 0.08]], p[2]), 0.012, p[0], 0.2, p[1], -1.2); }); };
Ge.em_schuppe = function (k) { podest(k, '#86705f'); for (var i = 0; i < 12; i++) { var a = i * 0.524; k.kug('matt', i % 2 ? '#c9a45c' : '#b48f4a', Math.cos(a) * 0.32, 0.23, Math.sin(a) * 0.3, 0.13, 0.055, 0.08, 7); } k.kug('glanz', '#1fae88', 0, 0.4, -0.02, 0.24, 0.2, 0.23, 15); k.kug('matt', '#ffe6a0', 0, 0.37, 0.09, 0.16, 0.15, 0.14, 12); k.kug('glanz', '#22bd94', 0, 0.71, 0.08, 0.2, 0.17, 0.18, 14); k.kug('glanz', '#3fd6ac', 0, 0.655, 0.22, 0.135, 0.095, 0.1, 12); [-1, 1].forEach(function (s) { auge(k, s * 0.085, 0.77, 0.215, 0.05); k.kug('matt', '#0f6f58', s * 0.045, 0.685, 0.312, 0.014, 0.014, 0.01, 6); k.zyl('glanz', '#ffd86a', s * 0.105, 0.83, 0.02, 0.04, 0.004, 0.17, 8, -0.35, -s * 0.25); k.form('glanz', '#ff9a5c', s > 0 ? [[0, 0], [0.3, 0.2], [0.34, 0.02], [0.22, 0.02], [0.2, -0.1], [0.08, -0.06]] : [[0, 0], [-0.3, 0.2], [-0.34, 0.02], [-0.22, 0.02], [-0.2, -0.1], [-0.08, -0.06]], 0.025, s * 0.15, 0.48, -0.12); k.kug('glanz', '#1fae88', s * 0.16, 0.26, 0.2, 0.075, 0.06, 0.1, 9); }); [0, 1, 2].forEach(function (i) { k.zyl('glanz', '#ffd86a', 0, 0.86 - i * 0.16, -0.08 - i * 0.06, 0.05, 0.004, 0.1, 6, -0.5); }); };
Ge.em_horn = function (k) { podest(k, '#8f7bb0'); [[-0.13, 0.15], [0.13, 0.15], [-0.13, -0.15], [0.13, -0.15]].forEach(function (p) { k.zyl('matt', '#f4eefb', p[0], 0.18, p[1], 0.055, 0.06, 0.22, 9); k.zyl('glanz', '#e2bd5c', p[0], 0.18, p[1], 0.062, 0.058, 0.05, 9); }); k.kug('matt', '#ffffff', 0, 0.5, -0.02, 0.22, 0.19, 0.27, 15); k.kug('matt', '#ffffff', 0, 0.76, 0.17, 0.125, 0.2, 0.13, 12); k.kug('matt', '#ffffff', 0, 0.9, 0.24, 0.15, 0.135, 0.17, 14); k.kug('matt', '#ffd9ea', 0, 0.84, 0.36, 0.105, 0.075, 0.08, 11); [-1, 1].forEach(function (s) { auge(k, s * 0.1, 0.94, 0.345, 0.04); k.zyl('matt', '#ffffff', s * 0.1, 1.0, 0.16, 0.04, 0.004, 0.12, 7, 0, -s * 0.25); }); for (var i = 0; i < 6; i++) k.kug('glanz', i % 2 ? '#fff0b8' : '#ffd34d', 0, 1.03 + i * 0.05, 0.31 + i * 0.022, 0.042 - i * 0.0062, 0.032, 0.042 - i * 0.0062, 9); ['#ff8fd0', '#b48cff', '#7fd8ff', '#ff8fd0', '#b48cff'].forEach(function (f, i) { k.kug('matt', f, 0, 1.03 - i * 0.12, 0.09 - i * 0.045, 0.075, 0.09, 0.075, 9); k.kug('matt', f, (i % 2 - 0.5) * 0.09, 0.55 - i * 0.075, -0.3 - (i % 3) * 0.03, 0.06, 0.09, 0.055, 8); }); };
Ge.em_geist = function (k) { podest(k, '#5d6a9c'); k.dreh('metall', '#e2bd5c', 0, 0.18, 0, [[0, 0], [0.12, 0], [0.07, 0.05], [0.24, 0.14], [0.27, 0.2], [0.14, 0.28], [0.06, 0.31], [0, 0.32]], 22); k.stab('metall', '#e2bd5c', [0.22, 0.36, 0], [0.42, 0.47, 0.05], 0.035); k.ring('metall', '#e2bd5c', -0.27, 0.38, 0, 0.085, 0.022, 0); k.dreh('glanz', '#cfe0ff', 0, 0.5, 0, [[0.02, 0], [0.05, 0.05], [0.11, 0.12], [0.2, 0.25], [0.225, 0.42], [0.18, 0.58], [0.1, 0.66], [0, 0.69]], 20); [-1, 1].forEach(function (s) { k.kug('matt', '#2d2a66', s * 0.075, 1.0, 0.185, 0.032, 0.05, 0.02, 9); k.kug('matt', '#ff9fc6', s * 0.135, 0.92, 0.17, 0.032, 0.018, 0.014, 7); k.kug('glanz', '#cfe0ff', s * 0.23, 0.82, 0.06, 0.07, 0.05, 0.06, 9); }); k.kug('matt', '#2d2a66', 0, 0.9, 0.215, 0.028, 0.032, 0.014, 8); k.ring('metall', '#e2bd5c', 0, 0.52, 0, 0.07, 0.016); };
Ge.em_traene = function (k) { k.zyl('matt', '#4b3a5c', 0, 0, 0, 0.46, 0.46, 0.05, 22); k.dreh('matt', '#b9855c', 0, 0.05, 0, [[0, 0], [0.36, 0], [0.43, 0.4], [0.4, 0.4], [0.34, 0.08], [0, 0.06]], 22); [0.13, 0.34].forEach(function (y) { k.ring('metall', '#e2bd5c', 0, y, 0, y > 0.2 ? 0.425 : 0.39, 0.02); }); k.zyl('glanz', '#3fb6f2', 0, 0.39, 0, 0.395, 0.395, 0.03, 24); k.stab('glanz', '#16b89c', [0.1, 0.38, 0.02], [0.16, 0.72, -0.02], 0.085, 12); k.kug('glanz', '#16b89c', 0.165, 0.74, -0.02, 0.09, 0.09, 0.075, 10); k.form('glanz', '#34e0c0', [[0, 0], [0.1, 0.1], [0.27, 0.16], [0.22, 0.3], [0.05, 0.2], [0, 0.17], [-0.05, 0.2], [-0.22, 0.3], [-0.27, 0.16], [-0.1, 0.1]], 0.035, 0.165, 0.76, -0.035); [[-0.2, 0.12, 0.075], [-0.1, -0.2, 0.055], [-0.26, -0.04, 0.05], [0.0, 0.26, 0.05]].forEach(function (p) { k.kug('glanz', '#e6fbff', p[0], 0.44, p[1], p[2], p[2], p[2], 9); }); [[0.24, 0.3], [0.33, 0.12]].forEach(function (p) { k.dreh('glanz', '#8fe2ff', p[0], 0.42, p[1], [[0, 0], [0.045, 0.02], [0.05, 0.055], [0.015, 0.13], [0, 0.15]], 10); }); };
Ge.em_kaefer = function (k) { k.zyl('matt', '#8b6b62', 0, 0, 0, 0.42, 0.36, 0.3, 14); k.zyl('matt', '#d3b48f', 0, 0.3, 0, 0.36, 0.36, 0.02, 14); k.ring('matt', '#b48f6a', 0, 0.322, 0, 0.2, 0.01); k.kug('matt', '#5ea852', -0.3, 0.14, 0.24, 0.16, 0.1, 0.1, 8); k.kug('glas', '#e6fbff', 0, 0.36, 0, 0.32, 0.52, 0.32, 18, PI / 2); k.zyl('metall', '#e2bd5c', 0, 0.32, 0, 0.34, 0.34, 0.045, 22); k.kug('metall', '#e2bd5c', 0, 0.9, 0, 0.05); k.stab('matt', '#6fa84a', [0, 0.34, 0], [0.04, 0.72, 0], 0.022, 6); k.kug('matt', '#7fc256', 0.12, 0.6, 0, 0.1, 0.025, 0.06, 8); k.kug('matt', '#7fc256', -0.08, 0.5, 0.03, 0.1, 0.025, 0.06, 8); [[0.12, 0.67, 0.05], [-0.1, 0.56, 0.08], [0.02, 0.76, 0.02], [0.1, 0.42, 0.14], [-0.14, 0.42, 0.02]].forEach(function (p, i) { k.kug('matt', '#16686a', p[0], p[1], p[2], 0.045, 0.035, 0.055, 8); k.kug('licht', i % 2 ? '#d6ff5c' : '#7dffd8', p[0], p[1] + 0.02, p[2] - 0.03, 0.045, 0.035, 0.045, 8); }); };
Ge.em_wasser = function (k) { for (var i = 0; i < 12; i++) { var a = i * 0.5236; [0, 1, 2].forEach(function (r) { k.kug('matt', ['#8791b8', '#9aa3c8', '#747fa8'][(i + r) % 3], Math.cos(a + r * 0.26) * 0.37, 0.1 + r * 0.15, Math.sin(a + r * 0.26) * 0.37, 0.115, 0.085, 0.115, 8); }); } k.zyl('licht', '#4fd8ff', 0, 0.38, 0, 0.33, 0.33, 0.02, 24); k.kug('licht', '#c9f7ff', 0.05, 0.4, 0.05, 0.13, 0.008, 0.09, 12); [-1, 1].forEach(function (s) { k.zyl('matt', '#6d5488', s * 0.38, 0.35, 0, 0.045, 0.045, 0.72, 8); }); k.stab('matt', '#6d5488', [-0.4, 0.98, 0], [0.4, 0.98, 0], 0.045); [-1, 1].forEach(function (s) { k.box('matt', s > 0 ? '#5a4aa0' : '#6d5bb8', 0, 1.09, s * 0.1, 0.6, 0.05, 0.27, 0.015, s * 0.6); }); k.stab('matt', '#e6dcc4', [0, 0.98, 0], [0, 0.72, 0], 0.014, 5); k.dreh('matt', '#b9855c', 0, 0.54, 0, [[0, 0], [0.08, 0], [0.11, 0.17], [0.09, 0.17], [0, 0.15]], 14); };
Ge.em_seide = function (k) { podest(k, '#6a5a90'); [-1, 1].forEach(function (s) { k.stab('matt', '#5b4668', [s * 0.38, 0.12, -0.12], [s * 0.34, 1.12, -0.12], 0.05); }); k.stab('matt', '#5b4668', [-0.36, 1.08, -0.12], [0.36, 1.08, -0.12], 0.045); var i, j, w = '#f4f1ff'; for (i = 0; i < 8; i++) { var a = i * PI / 4 + 0.2; k.stab('glanz', w, [0, 0.62, -0.12], [Math.cos(a) * 0.35, 0.62 + Math.sin(a) * 0.42, -0.12], 0.009, 4); } [0.14, 0.24, 0.33].forEach(function (r) { for (j = 0; j < 8; j++) { var a = j * PI / 4 + 0.2, b = a + PI / 4; k.stab('glanz', w, [Math.cos(a) * r, 0.62 + Math.sin(a) * r * 1.15, -0.12], [Math.cos(b) * r, 0.62 + Math.sin(b) * r * 1.15, -0.12], 0.009, 4); } }); k.kug('matt', '#6b4bb0', 0.02, 0.6, 0.02, 0.15, 0.14, 0.12, 13); k.kug('matt', '#7d5cc6', 0.02, 0.75, 0.05, 0.1, 0.09, 0.09, 11); [-1, 1].forEach(function (s) { auge(k, 0.02 + s * 0.045, 0.78, 0.125, 0.032); for (j = 0; j < 4; j++) k.stab('matt', '#4c3488', [0.02 + s * 0.1, 0.66 - j * 0.035, 0.03], [0.02 + s * 0.29, 0.86 - j * 0.17, -0.04], 0.017, 5); }); [[-0.26, 0.26], [0.25, 0.28]].forEach(function (p) { k.zyl('matt', '#e6def8', p[0], 0.18, p[1], 0.075, 0.075, 0.16, 12); k.zyl('matt', '#c58be8', p[0], 0.34, p[1], 0.095, 0.095, 0.03, 12); k.zyl('matt', '#c58be8', p[0], 0.17, p[1], 0.095, 0.095, 0.03, 12); }); };
Ge.em_pilz = function (k) { k.zyl('matt', '#7b5f63', 0, -0.12, 0, 0.23, 0.23, 0.86, 14, 0, PI / 2); k.zyl('matt', '#d3b48f', 0.44, 0.09, 0, 0.18, 0.18, 0.03, 14, 0, PI / 2); [[-0.3, 0.1], [0.1, 0.16], [0.3, -0.05]].forEach(function (p) { k.kug('matt', '#5ea852', p[0], 0.46, p[1], 0.15, 0.06, 0.12, 8); }); [[-0.22, 0.02, 1.15, '#2fd0c4'], [0.05, 0.04, 1.5, '#8f6bff'], [0.29, 0.06, 1.0, '#ff7ac0'], [-0.05, 0.24, 0.7, '#2fd0c4'], [0.2, 0.27, 0.6, '#5fb8ff']].forEach(function (p) { var s = p[2]; k.zyl('matt', '#fbf1df', p[0], 0.42, p[1], 0.05 * s, 0.04 * s, 0.26 * s, 10); k.dreh('licht', p[3], p[0], 0.64 + (s - 1) * 0.24, p[1], [[0, 0.01], [0.15 * s, 0], [0.165 * s, 0.03 * s], [0.12 * s, 0.11 * s], [0.05 * s, 0.15 * s], [0, 0.155 * s]], 16); for (var i = 0; i < 5; i++) k.kug('licht', '#ffffff', p[0] + Math.cos(i * 1.26) * 0.095 * s, 0.64 + (s - 1) * 0.24 + 0.115 * s, p[1] + Math.sin(i * 1.26) * 0.095 * s, 0.02 * s); }); };
Ge.em_unke = function (k) { k.kug('matt', '#68739c', 0, 0.05, 0, 0.46, 0.15, 0.42, 12); k.kug('matt', '#7d88b2', 0.05, 0.14, 0, 0.34, 0.1, 0.3, 11); k.kug('matt', '#5ea852', -0.32, 0.12, 0.2, 0.14, 0.06, 0.12, 8); k.kug('glanz', '#58c038', 0, 0.42, 0, 0.27, 0.21, 0.24, 16); k.kug('glanz', '#f2fa9c', 0, 0.37, 0.12, 0.21, 0.16, 0.16, 14); [-1, 1].forEach(function (s) { k.kug('glanz', '#58c038', s * 0.13, 0.64, 0.05, 0.09, 0.09, 0.085, 11); auge(k, s * 0.13, 0.66, 0.12, 0.062); k.kug('glanz', '#47a32a', s * 0.26, 0.31, 0.02, 0.09, 0.11, 0.17, 10); k.kug('glanz', '#7fdc55', s * 0.2, 0.235, 0.24, 0.085, 0.03, 0.06, 8); }); k.kug('matt', '#2f7a1c', 0, 0.485, 0.215, 0.13, 0.011, 0.045, 10); k.zyl('metall', '#ffd34d', 0, 0.62, -0.04, 0.09, 0.11, 0.06, 10); for (var i = 0; i < 5; i++) k.zyl('metall', '#ffd34d', Math.cos(i * 1.257) * 0.095, 0.67, -0.04 + Math.sin(i * 1.257) * 0.095, 0.03, 0.003, 0.08, 6); };

/* ---------- Hafen: Fänge und Früchte ---------- */
function fischForm(k, f, f2, bauch, s, mat) { mat = mat || 'e'; k.kug(mat, f, 0, 0.13 * s, 0, 0.21 * s, 0.1 * s, 0.085 * s, 16); k.kug(mat, bauch, -0.01 * s, 0.1 * s, 0.01, 0.18 * s, 0.07 * s, 0.078 * s, 14); k.form(mat, f2, [[0, 0], [0.12 * s, 0.1 * s], [0.08 * s, 0], [0.12 * s, -0.1 * s]], 0.022, 0.17 * s, 0.135 * s, -0.011); k.form(mat, f2, [[-0.08 * s, 0], [0.07 * s, 0], [0.09 * s, 0.09 * s], [0, 0.07 * s]], 0.018, 0, 0.2 * s, -0.009); k.kug(mat, '#ffffff', -0.13 * s, 0.155 * s, 0.068 * s, 0.026 * s); k.kug(mat, '#1d2338', -0.135 * s, 0.155 * s, 0.088 * s, 0.014 * s); k.form(mat, f2, [[0, 0], [0.08 * s, 0.03 * s], [0.07 * s, -0.04 * s]], 0.014, -0.03 * s, 0.115 * s, 0.08 * s); }
Es.eh_krebs = function (k) { k.kug('e', '#f0452e', 0, 0.12, 0, 0.17, 0.09, 0.13, 16); k.kug('e', '#ff7a5c', 0, 0.16, 0.01, 0.11, 0.05, 0.08, 12); [-1, 1].forEach(function (s) { k.stab('e', '#d8331f', [s * 0.05, 0.18, 0.09], [s * 0.065, 0.27, 0.11], 0.012, 6); k.kug('e', '#ffffff', s * 0.065, 0.285, 0.115, 0.032); k.kug('e', '#1d2338', s * 0.065, 0.287, 0.14, 0.016); k.stab('e', '#d8331f', [s * 0.14, 0.13, 0.06], [s * 0.23, 0.2, 0.13], 0.024, 7); k.kug('e', '#ff5a3e', s * 0.235, 0.255, 0.14, 0.06, 0.075, 0.045, 11); k.kug('e', '#fff0e0', s * 0.235, 0.315, 0.145, 0.018, 0.03, 0.03, 7); [0, 1, 2].forEach(function (i) { k.stab('e', '#d8331f', [s * 0.13, 0.1, -0.02 - i * 0.04], [s * 0.24, 0.0, 0.03 - i * 0.075], 0.014, 5); }); }); };
Es.eh_garnele = function (k) { [[-0.1, 0.02, 0.9], [0.1, 0.05, 0.85], [0, -0.09, 1]].forEach(function (g, n) { for (var i = 0; i < 7; i++) { var a = -0.5 + i * 0.52, r = 0.1 * g[2], s = (0.05 - i * 0.0048) * g[2]; k.kug('e', i % 2 ? '#ff8a6a' : '#ffb79f', g[0] + Math.cos(a) * r, 0.14 * g[2] + Math.sin(a) * r * 0.95, g[1], s, s, s * 1.05, 9); } k.form('e', '#ff6a4a', [[0, 0], [0.06, 0.035], [0.05, -0.035]], 0.02, g[0] - 0.12 * g[2], 0.07, g[1]); k.kug('e', '#1d2338', g[0] + 0.1 * g[2], 0.12, g[1] + 0.045, 0.012); k.stab('e', '#ff6a4a', [g[0] + 0.1, 0.09, g[1]], [g[0] + 0.2, 0.2 + n * 0.03, g[1] + 0.05], 0.006, 4); }); };
Es.eh_lachs = function (k) { fischForm(k, '#ff8f7a', '#e0604c', '#ffe0d2', 1.2); [0, 1, 2, 3].forEach(function (i) { k.kug('e', '#c94a3a', -0.06 + i * 0.05, 0.225 - (i % 2) * 0.02, 0.055, 0.012, 0.01, 0.012, 6); }); };
Es.eh_makrele = function (k) { fischForm(k, '#3fa7d8', '#1f7bb0', '#eef8ff', 1.2); [0, 1, 2, 3, 4].forEach(function (i) { k.box('e', '#17567f', -0.1 + i * 0.055, 0.2, 0.01, 0.014, 0.05, 0.13, 0, 0, 0, 0.35); }); };
Es.eh_barsch = function (k) { fischForm(k, '#f0554a', '#b8242c', '#ffc7a8', 1.25); [0, 1, 2, 3].forEach(function (i) { k.stab('e', '#b8242c', [-0.09 + i * 0.05, 0.25, 0], [-0.06 + i * 0.055, 0.36 - i * 0.02, 0], 0.01, 5); }); };
Es.eh_krake = function (k) { k.kug('e', '#a86be0', 0, 0.27, 0, 0.14, 0.16, 0.13, 16); k.kug('e', '#c394f2', -0.03, 0.34, 0.05, 0.06, 0.05, 0.05, 9); for (var i = 0; i < 8; i++) { var a = i * PI / 4 + 0.2; [0, 1, 2, 3].forEach(function (j) { var r = 0.08 + j * 0.05, s = 0.05 - j * 0.008; k.kug('e', j % 2 ? '#a86be0' : '#9858d2', Math.cos(a + j * 0.16) * r, 0.12 - j * 0.032 + (j === 3 ? 0.03 : 0), Math.sin(a + j * 0.16) * r, s, s, s, 8); }); } [-1, 1].forEach(function (s) { k.kug('e', '#ffffff', s * 0.055, 0.27, 0.115, 0.034, 0.04, 0.02, 9); k.kug('e', '#1d2338', s * 0.055, 0.265, 0.133, 0.017, 0.021, 0.01, 7); }); k.kug('e', '#5e2f94', 0, 0.2, 0.125, 0.025, 0.012, 0.01, 7); };
Es.eh_muschel = function (k) { [[0, '#ffb7a0', 1, 0], [1, '#ffd0be', 0.95, -0.9]].forEach(function (m) { for (var i = 0; i < 9; i++) { var a = (i - 4) * 0.33, l = 0.25 * m[2]; k.stab('e', i % 2 ? m[1] : '#ff9478', [0, m[0] ? 0.06 : 0.03, -0.1], [Math.sin(a) * l, m[0] ? 0.06 + Math.cos(a) * l * 0.85 : 0.04, m[0] ? -0.1 - Math.cos(a) * l * 0.35 : -0.1 + Math.cos(a) * l], 0.038, 7); } }); k.kug('e', '#fff4ee', 0, 0.075, 0.03, 0.13, 0.03, 0.09, 12); k.kug('e', '#ff7a5c', 0, 0.05, -0.12, 0.07, 0.04, 0.04, 8); };
Es.eh_kokos = function (k) { k.kug('e', '#8a5a3a', -0.09, 0.16, -0.05, 0.155, 0.15, 0.155, 14); [[-0.12, 0.02], [-0.05, 0.03], [-0.085, 0.09]].forEach(function (p) { k.kug('e', '#4a2c1a', p[0], 0.19 + p[1], 0.085, 0.02, 0.02, 0.012, 7); }); k.dreh('e', '#8a5a3a', 0.11, 0, 0.06, [[0, 0], [0.1, 0.02], [0.145, 0.11], [0.14, 0.14], [0.125, 0.14], [0, 0.14]], 18); k.zyl('e', '#ffffff', 0.11, 0.138, 0.06, 0.13, 0.13, 0.012, 20); k.zyl('e', '#e4f3f0', 0.11, 0.146, 0.06, 0.095, 0.095, 0.008, 18); k.stab('e', '#ff5a7a', [0.12, 0.14, 0.05], [0.2, 0.38, 0.02], 0.013, 6); };
Es.eh_banane = function (k) { [-0.55, -0.18, 0.18, 0.55].forEach(function (w, n) { for (var i = 0; i < 7; i++) { var a = 0.15 + i * 0.28, r = 0.24, s = 0.045 * (1 - Math.pow(Math.abs(i - 3) / 4.4, 2)); k.kug('e', i === 0 || i === 6 ? '#8a6a2a' : n % 2 ? '#ffd93d' : '#ffe566', Math.sin(w) * (0.05 + Math.sin(a) * r) * 0.9, 0.34 - Math.cos(a) * -0.02 - (1 - Math.cos(a)) * r * 0.85, 0.03 + Math.sin(a) * r * Math.cos(w) * 0.55, s * 1.05, s * 1.2, s * 1.05, 9); } }); k.zyl('e', '#7a5a24', 0, 0.33, 0.02, 0.05, 0.03, 0.09, 9); };
Es.eh_perle = function (k) { k.dreh('e', '#f7a9c4', 0, 0, 0.02, [[0, 0], [0.16, 0.02], [0.24, 0.09], [0.22, 0.1], [0.13, 0.05], [0, 0.04]], 20); for (var i = 0; i < 7; i++) { var a = (i - 3) * 0.36; k.stab('e', i % 2 ? '#ffd3e2' : '#f7a9c4', [Math.sin(a) * 0.06, 0.07, -0.16], [Math.sin(a) * 0.24, 0.07 + Math.cos(a) * 0.27, -0.24], 0.042, 7); } k.kug('e', '#ffffff', 0, 0.16, 0.03, 0.095, 0.095, 0.095, 18); k.kug('e', '#e4ecff', 0.03, 0.13, 0.06, 0.06, 0.05, 0.05, 11); k.kug('e', '#ffffff', -0.035, 0.2, 0.09, 0.022, 0.022, 0.012, 7); };

/* ---------- Hafen: die Plätze ---------- */
function eimer(k, x, z, f, fisch) { k.dreh('metall', '#b9c9d6', x, 0, z, [[0, 0], [0.12, 0], [0.165, 0.25], [0.175, 0.26], [0.15, 0.26], [0.11, 0.04], [0, 0.03]], 16); k.zyl('glanz', '#4fb9e6', x, 0.19, z, 0.145, 0.145, 0.02, 16); if (fisch) { k.kug('glanz', fisch, x, 0.27, z, 0.05, 0.12, 0.045, 10); k.form('glanz', fisch, [[0, 0], [0.09, 0.12], [0, 0.08], [-0.09, 0.12]], 0.02, x, 0.36, z - 0.01); } }
Ge.em_reuse = function (k) { var i, r = '#a8704a'; k.box('matt', '#c98f55', 0, 0.04, 0.05, 0.82, 0.05, 0.62, 0.01); for (i = 0; i < 5; i++) { k.ring('matt', r, -0.34 + i * 0.17, 0.09, 0.05, 0.28, 0.018, 0, PI, 14); } k.t.matt.slice(-5).forEach(function () { }); [-0.24, 0, 0.24].forEach(function (z) { k.stab('matt', r, [-0.4, 0.09 + Math.sqrt(Math.max(0, 0.078 - z * z)), 0.05 + z], [0.4, 0.09 + Math.sqrt(Math.max(0, 0.078 - z * z)), 0.05 + z], 0.014, 5); }); [[-0.18, 0.1], [0.16, 0.02]].forEach(function (p) { k.kug('glanz', '#f0452e', p[0], 0.17, p[1], 0.13, 0.075, 0.1, 12); [-1, 1].forEach(function (s) { k.kug('glanz', '#ff6a4e', p[0] + s * 0.13, 0.22, p[1] + 0.1, 0.05, 0.06, 0.04, 8); k.kug('glanz', '#ffffff', p[0] + s * 0.05, 0.26, p[1] + 0.08, 0.025); }); }); k.stab('matt', '#f3e4b8', [0.36, 0.3, 0.05], [0.42, 0.05, 0.42], 0.016, 5); k.kug('glanz', '#ff5a4a', 0.4, 0.09, 0.4, 0.09); k.kug('glanz', '#ffffff', 0.4, 0.11, 0.4, 0.093, 0.03, 0.093); };
Ge.em_netz = function (k) { [-1, 1].forEach(function (s) { k.stab('matt', '#c98f55', [s * 0.4, 0, -0.05], [s * 0.4, 0.85, -0.05], 0.04); k.kug('glanz', '#ffd34d', s * 0.4, 0.88, -0.05, 0.055); }); k.stab('matt', '#c98f55', [-0.42, 0.78, -0.05], [0.42, 0.78, -0.05], 0.028); var i, n = '#f7efd8'; for (i = 0; i < 7; i++) k.stab('matt', n, [-0.33 + i * 0.11, 0.78, -0.04], [-0.33 + i * 0.11, 0.2, 0.18], 0.009, 4); for (i = 0; i < 5; i++) k.stab('matt', n, [-0.36, 0.7 - i * 0.115, -0.01 + i * 0.044], [0.36, 0.7 - i * 0.115, -0.01 + i * 0.044], 0.009, 4); [[-0.2, 0.55, 0.08], [0.14, 0.42, 0.13], [0.24, 0.62, 0.05], [-0.08, 0.3, 0.17]].forEach(function (p) { for (var j = 0; j < 5; j++) { var a = -0.4 + j * 0.65; k.kug('glanz', j % 2 ? '#ff8a6a' : '#ffb79f', p[0] + Math.cos(a) * 0.065, p[1] + Math.sin(a) * 0.065, p[2], 0.036 - j * 0.003, 0.036 - j * 0.003, 0.034, 8); } }); k.dreh('matt', '#d9a865', 0, 0, 0.26, [[0, 0], [0.24, 0], [0.3, 0.14], [0.27, 0.14], [0.22, 0.03], [0, 0.03]], 18); for (i = 0; i < 9; i++) k.kug('glanz', i % 2 ? '#ff8a6a' : '#ffb79f', Math.cos(i * 2.4) * 0.15, 0.1 + (i % 3) * 0.02, 0.26 + Math.sin(i * 2.4) * 0.14, 0.05, 0.035, 0.045, 7); };
function angel(k, f, fisch) { k.zyl('metall', '#8fa3b2', 0.1, 0, 0.18, 0.08, 0.06, 0.12, 12); var p = [[0.1, 0.08, 0.12], [0.08, 0.62, 0.3], [0.05, 1.05, 0.6], [0.02, 1.25, 0.95], [0, 1.26, 1.25]], i; for (i = 0; i < 4; i++) k.stab('glanz', i === 0 ? '#3a3040' : f, p[i], p[i + 1], 0.036 - i * 0.007, 8); k.kug('metall', '#e6ebef', 0.15, 0.36, 0.2, 0.05, 0.075, 0.075, 10); k.stab('metall', '#c9d1d8', [0.17, 0.36, 0.2], [0.26, 0.4, 0.2], 0.014, 5); k.stab('matt', '#ffffff', p[4], [0, -0.42, 1.35], 0.008, 4); k.kug('glanz', '#ff4a3a', 0, -0.4, 1.35, 0.075); k.kug('glanz', '#ffffff', 0, -0.36, 1.35, 0.055, 0.055, 0.055); eimer(k, -0.24, 0.1, '', fisch); k.kug('glanz', f, -0.24, 0.27, 0.1, 0.001); }
Ge.em_angel1 = function (k) { angel(k, '#ff8f5c', '#ff8f7a'); }; Ge.em_angel2 = function (k) { angel(k, '#3f8fe0', '#3fa7d8'); }; Ge.em_angel3 = function (k) { angel(k, '#e23b52', '#f0554a'); };
Ge.em_krug = function (k) { [[-0.2, 0.02, 1], [0.24, 0.12, 0.78]].forEach(function (g, n) { var s = g[2]; k.dreh('matt', n ? '#e08a5c' : '#d2764a', g[0], 0, g[1], [[0, 0], [0.13 * s, 0], [0.24 * s, 0.2 * s], [0.25 * s, 0.34 * s], [0.15 * s, 0.52 * s], [0.13 * s, 0.6 * s], [0.18 * s, 0.66 * s], [0.14 * s, 0.66 * s], [0.1 * s, 0.56 * s], [0, 0.5 * s]], 20); k.ring('matt', '#ffe6b0', g[0], 0.3 * s, g[1], 0.252 * s, 0.018 * s); }); k.kug('glanz', '#a86be0', -0.2, 0.75, 0.02, 0.16, 0.17, 0.15, 14); [-1, 1].forEach(function (s) { auge(k, -0.2 + s * 0.06, 0.78, 0.15, 0.04); for (var j = 0; j < 4; j++) k.kug('glanz', j % 2 ? '#b57cea' : '#9858d2', -0.2 + s * (0.12 + j * 0.05), 0.66 - j * 0.075, 0.12 + j * 0.012, 0.055 - j * 0.007, 0.055 - j * 0.007, 0.05 - j * 0.006, 8); }); k.stab('matt', '#f3e4b8', [0.3, 0.45, 0.12], [0.44, 0.0, 0.42], 0.016, 5); };
Ge.em_muschel = function (k) { k.box('matt', '#c98f55', 0, 0, 0.02, 0.88, 0.22, 0.68, 0.02); k.box('matt', '#4a9fc4', 0, 0.2, 0.02, 0.78, 0.03, 0.58); k.box('matt', '#a87038', 0, 0.08, 0.365, 0.9, 0.06, 0.02); for (var i = 0; i < 11; i++) { var a = (i * 0.83) % 1 - 0.5, b = (i * 0.37) % 1 - 0.5, f = ['#ff9478', '#ffd0be', '#7a8fd8', '#ffb7a0'][i % 4]; k.dreh('glanz', f, a * 0.62, 0.22 + (i % 3) * 0.035, 0.02 + b * 0.42, [[0, 0], [0.1, 0.03], [0.13, 0.08], [0.09, 0.11], [0, 0.12]], 10); } k.kug('glanz', '#ffffff', 0.12, 0.4, 0.05, 0.045); };
Ge.em_palme = function (k) { k.kug('matt', '#e6c98a', 0, 0.0, 0, 0.44, 0.08, 0.42, 14); var i, j; for (i = 0; i < 7; i++) k.zyl('matt', i % 2 ? '#c49466' : '#ab7c50', Math.sin(i * 0.25) * 0.12, i * 0.2, 0, 0.115 - i * 0.007, 0.095 - i * 0.007, 0.21, 10); for (i = 0; i < 8; i++) { var a = i * PI / 4 + 0.3; for (j = 0; j < 4; j++) k.kug('matt', (i + j) % 2 ? '#4fb84a' : '#6fd05c', 0.12 + Math.cos(a) * (0.14 + j * 0.16), 1.52 + 0.1 * j - 0.075 * j * j, Math.sin(a) * (0.14 + j * 0.16), 0.13 - j * 0.012, 0.032, 0.13 - j * 0.018, 7); } [0, 1, 2, 3].forEach(function (i) { k.kug('matt', '#8a5a3a', 0.12 + Math.cos(i * 1.6 + 0.6) * 0.13, 1.38, Math.sin(i * 1.6 + 0.6) * 0.13, 0.085, 0.09, 0.085, 10); }); };
Ge.em_staude = function (k) { k.kug('matt', '#a87a50', 0, 0.0, 0, 0.42, 0.09, 0.4, 14); k.zyl('matt', '#8fc45a', 0, 0.04, 0, 0.13, 0.09, 0.85, 12); var i, j; for (i = 0; i < 7; i++) { var a = i * 0.9 + 0.2; for (j = 0; j < 4; j++) k.kug('matt', (i + j) % 2 ? '#3fae52' : '#62cc62', Math.cos(a) * (0.1 + j * 0.145), 0.95 + j * 0.13 - j * j * 0.05, Math.sin(a) * (0.1 + j * 0.145), 0.13, 0.03, 0.13, 7); } for (i = 0; i < 10; i++) { var b = i * 0.628 + (i > 4 ? 0.3 : 0); k.kug('glanz', i % 2 ? '#ffd93d' : '#ffe566', Math.cos(b) * 0.12, 0.72 - (i > 4 ? 0.15 : 0), 0.16 + Math.sin(b) * 0.09, 0.042, 0.1, 0.042, 8); } k.stab('matt', '#6f9a3a', [0, 0.88, 0.05], [0, 0.55, 0.17], 0.03, 7); };
Ge.em_perle = function (k) { k.kug('matt', '#e6c98a', 0, 0.0, 0, 0.45, 0.07, 0.42, 14); k.dreh('glanz', '#f58fb2', 0, 0.05, 0.04, [[0, 0], [0.28, 0.03], [0.44, 0.17], [0.41, 0.2], [0.24, 0.1], [0, 0.08]], 26); for (var i = 0; i < 11; i++) { var a = (i - 5) * 0.25; k.stab('glanz', i % 2 ? '#ffd3e2' : '#f58fb2', [Math.sin(a) * 0.1, 0.18, -0.28], [Math.sin(a) * 0.46, 0.18 + Math.cos(a) * 0.56, -0.4], 0.065, 8); } k.kug('glanz', '#ffe9f1', 0, 0.17, 0.05, 0.27, 0.05, 0.24, 14); k.kug('glanz', '#ffffff', 0, 0.35, 0.06, 0.175, 0.175, 0.175, 20); k.kug('licht', '#ffffff', -0.06, 0.43, 0.18, 0.035, 0.035, 0.02, 8); [[-0.36, 0.3], [0.34, 0.32]].forEach(function (p) { k.kug('matt', '#ff8a5c', p[0], 0.06, p[1], 0.07, 0.025, 0.07, 7); }); };

(function () {   /* neue Zutaten in den Baukasten einhängen – die Datei meile-modelle.js bleibt, wie sie ist */
  var MM = window.MeileModelle, altE = MM.essen, altM = MM.maschine;
  /* Farbfilter: nimmt Knallfarben die Sättigung, Grau und Weiß bleiben, wie sie sind */
var FI = null, FL = {}, roh0 = MM.Kasten.prototype.roh;
function edler(f, s, v) { var n = f + s + v; if (!FL[n]) { var c = new window.THREE.Color(f), h = {}, SR = window.THREE.SRGBColorSpace; c.getHSL(h, SR); c.setHSL(h.h, h.s * s, h.l * (1 - (1 - v) * Math.min(1, h.s * 1.6)), SR); FL[n] = '#' + c.getHexString(); } return FL[n]; }
MM.Kasten.prototype.roh = function (mat, g, f) { return roh0.call(this, mat, g, FI && mat !== 'licht' && mat !== 'glut' ? edler(f, FI[0], FI[1]) : f); };
function mitFilter(fi, tu) { FI = fi; try { return tu(); } finally { FI = null; } }
/* Geräte und Zutaten vom Hexenhaus liegen in meile-hexen.js. Die Geräte haben vier Ausbaustufen; das Hauptspiel bekommt dafür nur einen
   unsichtbaren Platzhalter (an der Zahl seiner Ecken erkennbar), Welt.geraete() stellt an dieselbe Stelle das richtige Gerät */
E.HEXID = ['wasser', 'seide', 'pilz', 'unke', 'feder', 'schuppe', 'horn', 'geist', 'traene', 'kaefer'];
E.geraetStufe = function (l) { return l >= 200 ? 4 : l >= 100 ? 3 : l >= 50 ? 2 : 1; };
E.platzhalter = function (nr) { return 100 + nr * 3; };
function leer(n) { var T = window.THREE, g = new T.BufferGeometry(); ['position', 'normal', 'color'].forEach(function (k) { g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * 3), 3)); }); return g; }
MM.essen = function (id) { if (window.MeileHexen && /^ez_/.test(id) && E.HEXID.indexOf(id.slice(3)) >= 0) return window.MeileHexen.zutat(id.slice(3)); if (!Es[id]) return altE.call(MM, id); var k = new MM.Kasten(); mitFilter(/^e[zhv]_/.test(id) ? [0.74, 0.9] : null, function () { Es[id](k); }); return k.eins(); };
  MM.maschine = function (art, f) { var hn = window.MeileHexen && /^em_/.test(art) ? E.HEXID.indexOf(art.slice(3)) : -1; if (hn >= 0) return { matt: leer(E.platzhalter(hn)) }; if (!Ge[art]) return altM.call(MM, art, f); var k = new MM.Kasten(); mitFilter(/^em_(palme|staude)/.test(art) ? [0.72, 0.98] : /^em_/.test(art) ? [0.54, 0.86] : null, function () { Ge[art](k, f || '#e9edf0'); }); return k.fertig(); };
/* Gedeckte Kleidung und passende Hüte, nur solange so ein Event offen ist */
var STOFFE = { HEMD: ['#4f6678', '#5f6f4c', '#8f7444', '#5d4c68', '#7d4a44', '#45696a', '#cbc3b2', '#39404e', '#8e5b3e', '#74785a'], HAARF: ['#3a2718', '#1f1815', '#6a4227', '#b48a48', '#8a4630', '#8f8f92', '#4a3a34'] }, altStoff = null;
function umziehen(an) { var k; if (an && !altStoff) { altStoff = {}; for (k in STOFFE) { altStoff[k] = MM[k]; MM[k] = STOFFE[k]; } } else if (!an && altStoff) { for (k in altStoff) MM[k] = altStoff[k]; altStoff = null; } }
var HUT = {
  kessel: function (k) { k.zyl('f', '#33283f', 0, 1.06, -0.01, 0.4, 0.385, 0.026, 24); k.dreh('f', '#3d304b', 0, 1.08, -0.01, [[0, 0], [0.262, 0], [0.235, 0.1], [0.17, 0.24], [0.115, 0.36], [0, 0.37]], 18); k.stab('f', '#3d304b', [0, 1.42, -0.01], [0.05, 1.56, -0.1], 0.085, 10); k.kug('f', '#33283f', 0.06, 1.58, -0.12, 0.07, 0.06, 0.08, 9); k.ring('f', '#b8934a', 0, 1.125, -0.01, 0.252, 0.026); k.box('f', '#d8bb72', 0, 1.085, 0.235, 0.1, 0.085, 0.035, 0.008); k.kug('f', '#5a3f2c', 0, 0.96, -0.1, 0.262, 0.2, 0.19, 14); },
  hafen: function (k) { k.kug('f', '#e9e4d6', 0, 1.13, -0.01, 0.285, 0.13, 0.28, 18); k.zyl('f', '#233f55', 0, 1.02, -0.01, 0.262, 0.27, 0.1, 20); k.kug('f', '#1b2f40', 0, 1.03, 0.23, 0.18, 0.02, 0.13, 14); k.kug('f', '#c29a4c', 0, 1.085, 0.262, 0.04, 0.04, 0.02, 9); k.kug('f', '#e9e4d6', 0, 1.25, -0.01, 0.04, 0.03, 0.04, 8); k.kug('f', '#4a3222', 0, 0.94, -0.1, 0.262, 0.2, 0.19, 14); },
  weihnacht: function (k) { k.kug('f', '#8f2b2a', 0, 1.07, -0.01, 0.262, 0.2, 0.26, 18); k.stab('f', '#8f2b2a', [0.02, 1.16, -0.02], [0.13, 1.32, -0.14], 0.13, 12); k.stab('f', '#842625', [0.12, 1.3, -0.12], [0.24, 1.24, -0.24], 0.075, 10); k.kug('f', '#f1ece2', 0.28, 1.19, -0.27, 0.085, undefined, undefined, 10); for (var i = 0; i < 14; i++) k.kug('f', '#f1ece2', Math.cos(i * 0.449) * 0.245, 1.05, Math.sin(i * 0.449) * 0.24 - 0.01, 0.068, 0.062, 0.068, 8); k.kug('f', '#5a3f2c', 0, 0.94, -0.1, 0.262, 0.19, 0.19, 14); } };
/* Die 3D-Ansicht bauen; die Hüte ersetzen dabei die Kochmützen */
E.edler = edler; E.mitFilter = mitFilter; E.umziehen = umziehen; E.bildMitHut = function (feld, o, w) { var f0 = MM.flitzer; if (HUT[w.id]) { umziehen(true); MM.flitzer = function () { var F = f0.call(MM), k = new MM.Kasten(); HUT[w.id](k); F.haare.koch = k.eins(); return F; }; } try { return new window.MeileBild(feld, o); } finally { MM.flitzer = f0; } };
})();

/* ---------- Symbole ---------- */
function Bi(h, v) { return '<svg viewBox="0 0 ' + (v || '24 24') + '" aria-hidden="true">' + h + '</svg>'; }
var ZEI = {
  schuh: '<path d="M3 16V8l4.500-.500 2 3c1.500 1.500 4 2 7 2.500 2.700.500 4.500 1.500 4.500 4z"/><path d="M3 18.500h18"/>', blitz: '<path d="M13.500 2 5 13.500h6L9.500 22 19 10h-6.500z" fill="#fff"/>', zeit: '<circle cx="12" cy="13" r="8"/><path d="M12 8.500V13l3.500 2M9.500 2.500h5"/>',
  nach: '<path d="M19 12a7 7 0 1 1-2.200-5.100"/><path d="M19.500 3v5h-5"/>', hunger: '<path d="M7 3v7a2.500 2.500 0 0 0 5 0V3M9.500 3v18M17 3c-2 1.500-2.500 5-2.500 8H17v10"/>', stern: '<path d="m12 2.500 2.900 6.200 6.800.800-5 4.600 1.400 6.700L12 17.400l-6.100 3.400 1.400-6.700-5-4.600 6.800-.800z" fill="#fff"/>',
  auge: '<path d="M2 12s3.700-6.500 10-6.500S22 12 22 12s-3.700 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="2.800" fill="#fff"/>', zwei: '<text x="12" y="17.500" text-anchor="middle" font-size="15" font-weight="900" font-family="Nunito,Segoe UI,sans-serif" fill="#fff" stroke="none">×2</text>',
  gold: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500v9M9 10h4.500a1.800 1.800 0 0 1 0 3.600H9"/>', krone: '<path d="M3 18V7l5 4.500L12 4l4 7.500L21 7v11z" fill="#fff"/>'
};
/* Flasche in der Farbe des Tranks; fuell 0..1 = wie weit die nächste Stufe ist (nichts = ganz voll) */
function flasche(T, fuell) { return window.MeileZeichen.flasche(T.id, T.f, fuell, ZEI[T.sym]); }
/* Gezeichnete Symbole im selben Strich wie die Zutaten (Feld 100×100): [Pfad, Farbe, [[Pfad, Farbe] Schattierung im Teil …], Linie (0 = ohne)] oder { s: Pfad, f: Farbe, w: Breite } */
var strNr = 0;
function kr(x, y, a, b) { b = b || a; return 'M' + (x - a) + ' ' + y + 'a' + a + ' ' + b + ' 0 1 0 ' + 2 * a + ' 0a' + a + ' ' + b + ' 0 1 0 ' + -2 * a + ' 0z'; }
function Strich(teile) {
  return Bi('<g stroke-linejoin="round" stroke-linecap="round" transform="translate(2.500 2.500) scale(.95)">' + teile.map(function (p) {
    if (p.s) return '<path d="' + p.s + '" fill="none" stroke="' + p.f + '" stroke-width="' + p.w + '"/>';
    var id = 'mevs' + (++strNr), w = p[3] === undefined ? 4.4 : p[3];
    return '<path d="' + p[0] + '" fill="' + p[1] + '"/>' + (p[2] ? '<clipPath id="' + id + '"><path d="' + p[0] + '"/></clipPath><g clip-path="url(#' + id + ')">' + p[2].map(function (q) { return '<path d="' + q[0] + '" fill="' + q[1] + '"/>'; }).join('') + '</g>' : '') + (w ? '<path d="' + p[0] + '" fill="none" stroke="#2b2630" stroke-width="' + w + '"/>' : '');
  }).join('') + '</g>', '100 100');
}
var EV = {
  glocke: Strich([[kr(50, 84, 10, 9), '#c98a2c', [[kr(47, 82, 4, 3), '#ffe7a0']]], ['M50 14C30 14 24 30 24 48C24 62 18 68 12 76H88C82 68 76 62 76 48C76 30 70 14 50 14z', '#efb64a', [['M58 8C70 30 66 60 58 80H96V8z', '#cc8a2e'], ['M34 60C34 40 34 28 44 22C34 24 29 34 29 48C29 56 28 62 26 66z', '#ffe7a0'], ['M8 66H92V78H8z', 'rgba(140,80,20,.28)']]], [kr(50, 12, 6.5), '#efb64a', 0, 4]]),
  kessel: Strich([{ s: 'M27 84L20 95M73 84L80 95', f: '#2b2630', w: 10 }, { s: 'M12 50C2 48 2 64 13 63M88 50C98 48 98 64 87 63', f: '#2b2630', w: 9 }, { s: 'M12 50C2 48 2 64 13 63M88 50C98 48 98 64 87 63', f: '#8a8798', w: 3 }, ['M12 46C10 76 26 92 50 92C74 92 90 76 88 46z', '#4d4a5a', [['M60 40C70 66 62 82 44 96H96V40z', '#353341'], ['M19 56C20 68 25 76 33 82C27 72 25 64 25 55z', '#7d7a8c']]], [kr(50, 44, 41, 13), '#6d6a7a'], [kr(50, 42, 33, 9), '#2fae84', [[kr(56, 45, 30, 7), '#23906f']], 3.4], ['M22 44C24 40 40 40 42 46C43 56 41 64 37 64C33 64 35 56 31 54C27 53 21 50 22 44z', '#3fc496', 0, 3.4], [kr(31, 35, 8), '#8fe3bd', 0, 3.4], [kr(46, 31, 10), '#a9efcd', [[kr(50, 36, 9), '#7fd6ae']], 3.4], [kr(64, 34, 8.5), '#8fe3bd', 0, 3.4], [kr(35, 13, 6.5), '#7cc9ee', [[kr(33, 11, 2), '#ffffff']], 3.4], [kr(63, 13, 8), '#f0a045', [[kr(60, 10, 2.6), '#ffe9c4']], 3.4]]),
  hafen: Strich([{ s: 'M52 60V10', f: '#2b2630', w: 8.5 }, { s: 'M52 60V10', f: '#a5714a', w: 3 }, ['M56 12C78 22 86 38 88 54H56z', '#f7ead0', [['M74 12L66 60H96V12z', '#dcc49a']]], ['M47 20C32 28 22 40 18 54H47z', '#c8463a', [['M40 20L36 60H52V20z', '#9f3230']]], ['M6 60H94L82 82C80 86 77 88 73 88H27C23 88 20 86 18 82z', '#9a5f3a', [['M56 56L50 94H98V56z', '#784427'], ['M6 60H94L91 66H9z', '#e3b271']]], { s: 'M4 92q8-6 16 0t16 0 16 0 16 0 16 0 12-2', f: '#6fb9dc', w: 5 }]),
  weihnacht: Strich([['M42 80H58V94H42z', '#8a5a3c', 0], ['M50 12L70 36H61L79 57H68L88 82H12L32 57H21L39 36H30z', '#2f8f58', [['M50 4L62 40L56 60L62 90H96V4z', '#1f6d45'], ['M48 20L38 32L44 32L48 26z', '#7fd09a']]], ['M50 2l3.600 7.400 8.200 1.100-6 5.700 1.500 8.100L50 20.400l-7.300 3.900 1.500-8.100-6-5.700 8.200-1.100z', '#f2c14e', 0, 3.4], [kr(42, 45, 4), '#d8433a', 0, 2.8], [kr(58, 52, 4), '#f2c14e', 0, 2.8], [kr(35, 70, 4.6), '#7cc9ee', 0, 2.8], [kr(55, 73, 4.6), '#d8433a', 0, 2.8], [kr(72, 74, 4), '#f2c14e', 0, 2.8]]),
  loeffel: Strich([['M85 6C91 4 97 10 94 16L56 58L43 46z', '#d79d62', [['M96 10L52 58L62 62L100 20z', '#ab7040'], ['M84 11L52 45L55 47L87 13z', '#f3cf9e']]], ['M50 44C60 52 58 66 48 78C38 90 20 96 11 88C3 80 8 62 20 52C31 42 42 38 50 44z', '#d79d62', [['M56 48C58 66 40 88 14 92L40 100L66 70z', '#ab7040']]], ['M43 52C50 58 48 67 41 75C33 83 21 87 16 82C11 77 15 65 23 58C30 51 38 48 43 52z', '#8a5636', [['M44 50C46 64 34 78 18 82L30 88L52 66z', '#6d3f26']], 3.4]]),
  buch: Strich([['M6 24H94V86H6z', '#8f2b2b', [['M54 20V90H98V20z', '#6d2023']]], ['M50 24C40 15 24 13 11 16V76C25 73 40 75 50 83z', '#fbf3df', [['M40 10C44 30 44 60 42 84H54V10z', '#e2d3b2']], 3.8], ['M50 24C60 15 76 13 89 16V76C75 73 60 75 50 83z', '#f3e7ca', [['M78 10C84 30 82 60 78 80H94V10z', '#dcc9a2']], 3.8], { s: 'M20 30C27 29 34 30 40 33M20 42C27 41 34 42 40 45M20 54C27 53 34 54 40 57', f: '#a98f6a', w: 4 }, ['M72 30C62 34 62 54 74 58C66 60 57 54 57 44C57 35 64 28 72 30z', '#d9a03f', 0, 0], [kr(78, 38, 2.6), '#d9a03f', 0, 0], ['M64 78L64 95L69 90L74 95L74 77z', '#d9a03f', 0, 3.4]]),
  korken: Strich([['M24 36H76L70 86C69 91 66 94 61 94H39C34 94 31 91 30 86z', '#d39a62', [['M56 30L52 98H90V30z', '#ab7040'], ['M31 46L36 86L42 88L39 46z', '#f0c794']]], [kr(50, 30, 32, 18), '#e6b680', [[kr(56, 36, 30, 14), '#cf955c'], [kr(38, 24, 9, 4), '#fbe2bd']]], { s: 'M46 56h7M56 70h6M44 80h5', f: '#8a5636', w: 4.4 }]),
  rezept: Strich([['M18 10H70L86 26V90H18z', '#fbf0d4', [['M62 6C70 40 68 70 60 94H92V6z', '#e6d2a4']]], ['M70 10V26H86z', '#d9bd88', 0, 3.8], { s: 'M30 42H72M30 54H72M30 66H54', f: '#a98458', w: 4.6 }, ['M40 16C32 18 31 32 41 34C35 36 27 32 27 25C27 19 33 14 40 16z', '#7d4a8c', 0, 0], [kr(68, 76, 11), '#a83236', [[kr(73, 81, 10), '#7d2229'], [kr(63, 71, 3), '#f0a09a']], 3.8]]),
  truhe: Strich([['M8 46C8 24 18 14 34 14H66C82 14 92 24 92 46z', '#a8683c', [['M62 8V50H98V8z', '#824a28'], ['M16 40C17 28 23 22 32 21C26 26 23 32 23 42z', '#d79a62']]], ['M8 46H92V84C92 88 89 90 86 90H14C11 90 8 88 8 84z', '#94572f', [['M60 42V96H98V42z', '#6f3d20']]], ['M22 16C19 24 18 34 18 46V90H30V46C30 34 31 22 33 14z', '#efb64a', [['M26 10V94H34V10z', '#c98a2c']], 3.4], ['M78 16C81 24 82 34 82 46V90H70V46C70 34 69 22 67 14z', '#dd9f39', [['M76 10V94H86V10z', '#b87a24']], 3.4], ['M8 42H92V51H8z', '#efb64a', [['M60 40V54H96V40z', '#c98a2c']], 3.4], ['M41 36H59V58C59 64 41 64 41 58z', '#f7d27a', 0, 3.8], [kr(50, 47, 3.6), '#2b2630', 0, 0], { s: 'M50 48V54', f: '#2b2630', w: 3.6 }]),
  paket: Strich([['M12 46H88V86C88 90 85 92 82 92H18C15 92 12 90 12 86z', '#c03a35', [['M62 40V96H96V40z', '#932a2a'], ['M18 52H25V84H18z', '#ea8276']]], ['M6 30H94V48H6z', '#d44a41', [['M62 26V52H98V26z', '#a53331']]], ['M41 30H59V92H41z', '#efb64a', [['M51 26V96H62V26z', '#cc8a2e']], 3.8], ['M50 30C42 8 20 4 16 14C12 25 32 31 50 30z', '#efb64a', [['M20 24C30 30 42 30 50 30L46 36H16z', '#cc8a2e']]], ['M50 30C58 8 80 4 84 14C88 25 68 31 50 30z', '#e2a53c', [['M56 26C70 28 80 24 86 16L88 34H54z', '#b87a24']]], [kr(50, 29, 7, 6), '#f7d27a', 0, 3.8]]),
  schlitten: Strich([['M46 44C44 26 54 12 68 14C82 16 88 28 86 44z', '#7a5a42', [['M72 10V48H94V10z', '#5c4130']]], ['M56 14L62 6L70 14z', '#efb64a', 0, 3.4], { s: 'M30 72V86M68 72V86', f: '#2b2630', w: 8.5 }, { s: 'M30 72V86M68 72V86', f: '#efb64a', w: 3 }, ['M12 22C22 18 28 24 28 34C28 40 34 43 42 43H92C92 62 84 74 70 74H34C18 74 10 58 12 22z', '#c03a35', [['M62 40C64 60 56 70 40 78H98V40z', '#932a2a'], ['M18 30C18 44 21 56 28 63C24 52 24 42 23 32z', '#ea8276']]], { s: 'M8 88H78C88 88 94 82 94 74', f: '#2b2630', w: 9.5 }, { s: 'M8 88H78C88 88 94 82 94 74', f: '#efb64a', w: 4 }]),
  geschenk: Bi('<path d="M3 10h18v3H3zM4.500 14H11v7H6a1.500 1.500 0 0 1-1.500-1.500zM13 14h6.500v5.500A1.500 1.500 0 0 1 18 21h-5z" fill="#fff"/><path d="M12 9.500C8.500 9.500 5.500 8 6.500 5.500 7.500 3.300 11 5 12 9.500c1-4.500 4.500-6.200 5.500-4C18.500 8 15.500 9.500 12 9.500z" fill="none" stroke="#fff" stroke-width="2"/>'),
  frage: Bi('<path d="M8.500 9a3.600 3.600 0 1 1 5.300 3.200c-1.300.700-1.800 1.400-1.800 2.800" stroke="#fff" stroke-width="2.800" fill="none" stroke-linecap="round"/><circle cx="12" cy="19" r="1.700" fill="#fff"/>'),
  haken: Bi('<path d="m5 12.500 5 5L20 7" stroke="#fff" stroke-width="3.600" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  finger: Bi('<path d="M17 6.500a4 4 0 0 1 8 0V22l2-.500a4 4 0 0 1 5 2 4 4 0 0 1 5 1.500c4 0 5.500 2.500 5.500 5.500 0 8-1.500 17.500-14.500 17.500-8 0-11-5-14-10.500L9.500 30c-1.500-3 1.500-6 4.500-4.500l3 2z" fill="#fff" stroke="#2c3350" stroke-width="2.600" stroke-linejoin="round"/>', '48 52')
};
E.symbole = EV; E.flasche = flasche;

/* ---------- Aussehen: baut auf den Klassen des Hauptspiels auf (.me-…), Eigenes heißt .mev-… ---------- */
var CSS = '.me .mev{position:absolute;inset:0;z-index:12;overflow:hidden;background:#33284a;animation:mevAuf .25s}@keyframes mevAuf{from{opacity:0}}.me .mev-feld{position:absolute;inset:0;touch-action:none}.me .mev-feld canvas{position:absolute;left:0;top:0;display:block}.me .mev-bl{position:absolute;left:0;top:0;pointer-events:none;z-index:2}.me.me-breit .mev-feld{right:348px}' +
  '.me .mev .me-umbau>i{width:21px;height:21px}.me .mev .me-umbau.me-los{height:30px;border-radius:15px;background:var(--g);color:#f2cd78;box-shadow:inset 0 0 0 1.500px #d7a23c,0 3px 9px rgba(20,24,50,.25);animation:none}.me .mev .me-umbau.me-los::after{content:"";position:absolute;inset:-7px 0 -9px}.me .mev .me-umbau.me-los em{font-size:14px;font-weight:700}.me .mev .me-umbau.me-los>i{width:20px;height:20px}.me:not(.me-quer) .mev .me-umbau.me-los~.me-tg{top:calc(124px + var(--ot))}.me.me-quer .mev .me-umbau.me-los~.me-tg{top:calc(84px + var(--ot))}@keyframes mevGold{50%{filter:brightness(1.1)}}.me .mev-zeit{font-size:12.500px;font-weight:650;gap:5px;padding:0 11px 0 7px;white-space:nowrap}.me .mev-zeit i{width:20px;height:20px}.me .mev .me-meld{top:calc(150px + var(--ot))}.me.me-quer .mev .me-meld{top:calc(46px + var(--ot))}' +
  /* Trank-Reihe und Hinweis-Schild */
  '.me .mev-reihe{position:absolute;left:0;right:0;top:calc(88px + var(--ot));display:flex;gap:9px;justify-content:center;z-index:3;pointer-events:none}.me.me-breit .mev-reihe{right:348px}.me .mev-reihe button{pointer-events:auto;position:relative;width:50px;height:50px;border-radius:50%;background:var(--g);box-shadow:0 3px 10px rgba(8,12,28,.34),inset 0 1px 0 rgba(255,255,255,.18);padding:3px}.me .mev-reihe button em{position:absolute;right:-5px;bottom:-3px;min-width:21px;height:21px;border-radius:11px;background:#f2f4fb;color:#1d2338;font-size:12px;font-weight:750;line-height:21px;font-style:normal;text-align:center;padding:0 5px;box-shadow:0 1px 4px rgba(0,0,0,.35)}' +
  '.me .mev-reihe button.leer{box-shadow:inset 0 0 0 2px rgba(255,255,255,.5),0 3px 10px rgba(8,12,28,.34);padding:13px;color:#fff}.me .mev-reihe button.leer.auf{animation:mevRuf 1.6s infinite ease-in-out}@keyframes mevRuf{50%{transform:scale(1.09);background:var(--e2)}}.me .mev-reihe button.neu{animation:mevStufe .7s}@keyframes mevStufe{30%{transform:scale(1.32)}}' +
  '.me:not(.me-quer) .mev-kessel .mev-reihe{left:auto;right:84px;top:calc(129px + var(--ot));align-items:center;gap:6px}.me:not(.me-quer) .mev-kessel .me-tg[hidden]~.mev-reihe{right:14px}.me:not(.me-quer):not(.me-breit) .mev-kessel .me-meld{top:calc(184px + var(--ot))}.me.me-breit:not(.me-quer) .mev-kessel .mev-reihe,.me.me-breit:not(.me-quer) .mev-kessel .me-tg[hidden]~.mev-reihe{right:358px;top:calc(186px + var(--ot));flex-direction:column;width:68px}.me .mev-kessel .mev-reihe button{width:44px;height:44px;background:rgba(24,30,50,.46);box-shadow:inset 0 0 0 1px rgba(255,255,255,.2);padding:4px}.me .mev-kessel .mev-reihe button.leer{padding:13px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.24);color:rgba(255,255,255,.86)}' +
    '.me .mev-reihe .mev-chip{display:flex;align-items:center;gap:7px;width:auto;height:36px;padding:0 14px 0 6px;border-radius:18px;color:#f2f4fb;font-size:13px;font-weight:650;white-space:nowrap}.me .mev-chip i,.me .mev-chip img{width:27px;height:27px;flex:none}.me .mev-chip b{color:#f6d784;font-weight:700}.me .mev-reihe .mev-chip.schatz{color:#f2cd78;box-shadow:inset 0 0 0 1.500px #d7a23c,0 3px 9px rgba(20,24,50,.25)}' +
  '.me.me-quer .mev .mev-reihe{left:10px;right:auto;top:calc(54px + var(--ot));flex-direction:column;align-items:flex-start;gap:7px}.me.me-quer .mev-reihe button{width:42px;height:42px}.me.me-quer .mev-reihe button.leer{padding:11px}.me.me-quer .mev-reihe .mev-chip{height:32px;font-size:12px;width:auto}.me.me-quer .mev-sto .mev-reihe{visibility:hidden}' +
  /* Schalter Verkaufen / Kessel */
  '.me .mev-wahl{display:flex;gap:4px;margin:0 0 8px;background:var(--p);border-radius:12px;padding:3px}.me .mev-wahl button{flex:1;height:36px;border-radius:10px;color:var(--m);font-size:13.500px;font-weight:650;display:flex;align-items:center;justify-content:center;gap:7px}.me .mev-wahl button i{width:22px;height:22px}.me .mev-wahl button.an{background:linear-gradient(#f4d27a,#d7a23c);color:#3a2503}.me .mev-wahl button.an.k{background:linear-gradient(#8b7bf0,#5f4dcb);color:#fff}.me.me-quer .mev-wahl button{height:30px;font-size:12.500px}' +
  /* Tränke */
  '.me .mev-karte{background:var(--k);border-radius:15px;padding:10px 11px;margin-bottom:7px;box-shadow:0 2px 7px rgba(8,12,28,.24);display:flex;gap:10px;align-items:flex-start}.me .mev-karte>i{width:62px;height:62px;flex:none}.me .mev-karte>div{flex:1;min-width:0}.me .mev-karte b{display:block;font-size:16px;font-weight:650;line-height:1.15}.me .mev-karte b small{font-size:12px;color:var(--m);font-weight:600;margin-left:6px}.me .mev-karte p{margin:2px 0 6px;font-size:13px;color:#5fdca6;font-weight:650;line-height:1.3}.me .mev-karte p u{text-decoration:none;color:var(--m);font-weight:500}' +
  '.me .mev-zut{display:flex;align-items:center;gap:7px;margin-top:4px;font-size:12px;font-weight:600;color:var(--m)}.me .mev-zut img{width:26px;height:26px}.me .mev-zut .me-bar{flex:1;height:9px}.me .mev-zut .me-bar u{background:linear-gradient(90deg,var(--a),var(--b))}.me .mev-zut em{font-style:normal;min-width:58px;text-align:right}.me .mev-klein{display:flex;gap:6px;margin-top:9px}.me .mev-klein button{flex:1;height:36px;border-radius:10px;background:var(--k2);color:var(--t);font-size:12.500px;font-weight:650;display:flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap}.me .mev-klein button i{width:18px;height:18px}.me .mev-klein button.aus{color:#8a93b0}.me .mev-klein button.rot{background:#a5354a}' +
  '.me .mev-gitter{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.me .mev-wahlkarte{position:relative;background:var(--k);border-radius:15px;padding:9px 8px;text-align:center;box-shadow:0 2px 7px rgba(8,12,28,.24);display:flex;flex-direction:column;align-items:center;gap:2px}.me .mev-wahlkarte>i{width:56px;height:56px}.me .mev-wahlkarte b{font-size:14.500px;font-weight:650;line-height:1.15}.me .mev-wahlkarte small{font-size:12px;font-weight:500;line-height:1.25;color:var(--m);min-height:31px;display:flex;align-items:center}.me .mev-wahlkarte span{display:flex;align-items:center;justify-content:center;gap:4px;font-size:13px;color:var(--m);background:var(--p);border-radius:10px;padding:2px 9px;width:100%}.me .mev-wahlkarte span img{width:29px;height:29px}.me .mev-wahlkarte span img.fehlt{filter:grayscale(1) brightness(.7)}.me .mev-wahlkarte.zu{opacity:.62}.me .mev-wahlkarte.zu>i{filter:grayscale(.8)}.me .mev-wahlkarte:not(.zu):active{transform:scale(.97)}.me .mev-wahlkarte em{position:absolute;right:7px;top:7px;font-size:11px;font-weight:700;font-style:normal;background:#1f9c6e;color:#fff;border-radius:8px;padding:2px 7px}.me .mev-wahlkarte em.tipp{background:linear-gradient(#f4d27a,#d7a23c);color:#3a2503}' +
  /* Belohnungs-Leiter */
  '.me .mev-ziel{display:flex;align-items:center;gap:10px;background:var(--k);border-radius:14px;padding:7px 10px 7px 8px;margin-bottom:6px;box-shadow:0 2px 6px rgba(8,12,28,.22)}.me .mev-ziel>u{width:32px;height:32px;flex:none;border-radius:50%;background:var(--k2);color:var(--m);font-weight:700;font-size:14px;line-height:32px;text-align:center;text-decoration:none}.me .mev-ziel>u svg{padding:7px}.me .mev-ziel.fertig>u{background:#1f9c6e;color:#fff}.me .mev-ziel.fertig{opacity:.6}.me .mev-ziel.jetzt{box-shadow:inset 0 0 0 2px #f0c767,0 2px 6px rgba(8,12,28,.22)}.me .mev-ziel>span{flex:1;min-width:0;font-size:12px;color:var(--m);font-weight:500;line-height:1.25}.me .mev-ziel>span b{display:block;font-size:15px;color:var(--t);font-weight:700}.me .mev-ziel>span .me-bar{display:block;height:7px;margin-top:4px}.me .mev-lohn{display:flex;gap:9px;flex-wrap:wrap;justify-content:flex-end;padding-right:3px}.me .mev-lohn i{position:relative;width:34px;height:34px}.me .mev-lohn i em{position:absolute;right:-5px;bottom:-4px;font-size:11px;font-weight:700;font-style:normal;background:#f2f4fb;color:#1d2338;border-radius:8px;padding:0 5px;line-height:16px}' +
  '.me .mev .me-ov{z-index:9}.me .mev .me-fk{background:linear-gradient(color-mix(in srgb,var(--e2) 55%,#2c3552),color-mix(in srgb,var(--e3) 45%,#232a43))}.me .mev-gelb{background:linear-gradient(#f4d27a,#d7a23c)!important;color:#3a2503!important}.me .mev-text{color:var(--m);font-size:13px;font-weight:500;line-height:1.35;margin:2px 4px 9px}@media (max-height:760px){.me .mev-sto .mev-reihe{visibility:hidden}}@media (max-width:360px){.me .mev-gitter{grid-template-columns:1fr 1fr;gap:6px}.me .mev-zeit{font-size:11px;padding:0 8px 0 5px}}';

/* ================= 3D-Welten: eigene Umgebung statt Straße ================= */
function zufall(s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function Welt(B, L) {
  var T = window.THREE, MM = window.MeileModelle, sz = B.sz, grp = new T.Group(), weg = [], uhr = 0, W = L.karte.W, H = L.karte.H, V = 5, self = this, bewegt = [], MAT = {}; sz.add(grp);
  /* matt und ohne Glanz, genau wie im Hauptspiel (meile-stil.js) */
  function mat(n) { return MAT[n] || (MAT[n] = n === 'licht' || n === 'glut' || n === 'fenster' || n === 'hell' ? new T.MeshBasicMaterial({ vertexColors: true }) : n === 'flach' ? new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide }) : n === 'glas' ? new T.MeshLambertMaterial({ color: 0xe4f3fb, transparent: true, opacity: 0.4, depthWrite: false }) : new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide })); }
  function stelle(k, ziel, schatten) { var t = k.fertig(), n; for (n in t) { var m = new T.Mesh(t[n], mat(n)); m.castShadow = schatten !== false && n !== 'glas' && n !== 'licht'; m.receiveShadow = n !== 'licht' && n !== 'glut'; (ziel || grp).add(m); weg.push(t[n]); } return ziel || grp; }
  function tex(c) { var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; weg.push(t); return t; }
  function boden(c, x0, z0, w, h, y) { var g = new T.PlaneGeometry(w, h), m = new T.MeshLambertMaterial({ map: tex(c) }), e = new T.Mesh(g, m); weg.push(g, m); e.rotation.x = -PI / 2; e.position.set(x0 + w / 2, y || 0, z0 + h / 2); e.receiveShadow = true; grp.add(e); return e; }
  function fern(f, y) { var g = new T.PlaneGeometry(300, 300), m = new T.MeshLambertMaterial({ color: f }), e = new T.Mesh(g, m); weg.push(g, m); e.rotation.x = -PI / 2; e.position.set(W / 2, y, H / 2); e.receiveShadow = true; grp.add(e); return e; }
  /* das Licht kommt vom Hauptspiel; hier nur die Farbe der Sonne und des Hintergrunds */
  function licht(sonne, himmel) { sz.traverse(function (o) { if (o.isDirectionalLight && o.castShadow) o.color.set(sonne); }); sz.background = new T.Color(himmel); }
  function malen(w, h, px) { var c = document.createElement('canvas'), s = Math.min(px, 2048 / w, 2048 / h); c.width = w * s | 0; c.height = h * s | 0; var x = c.getContext('2d'); x.scale(s, s); return { c: c, x: x }; }
  /* leuchtender Schein (weicher Fleck am Boden) */
  function schein(f, x, z, r, y, st) { var c = document.createElement('canvas'); c.width = c.height = 64; var q = c.getContext('2d'), g = q.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, f); g.addColorStop(1, f.slice(0, 7) + '00'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); var ge = new T.PlaneGeometry(r * 2, r * 2), m = new T.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: st || 0.6 }), e = new T.Mesh(ge, m); weg.push(ge, m); e.rotation.x = -PI / 2; e.position.set(x, y || 0.04, z); e.renderOrder = 2; grp.add(e); return e; }
  /* schwebende Punkte: Glühwürmchen oder Schnee */
  function punkte(f, n, gr, wo, lauf) { var g = new T.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3), i, q = [], fc = new T.Color(); for (i = 0; i < n; i++) { q.push({ p: wo(), t: Math.random() * 9, v: 0.7 + Math.random() * 0.6 }); fc.set(f[i % f.length]); c.set([fc.r, fc.g, fc.b], i * 3); } g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); var kr = document.createElement('canvas'); kr.width = kr.height = 32; var x = kr.getContext('2d'), gg = x.createRadialGradient(16, 16, 0, 16, 16, 16); gg.addColorStop(0, '#ffffffff'); gg.addColorStop(0.45, '#ffffffcc'); gg.addColorStop(1, '#ffffff00'); x.fillStyle = gg; x.fillRect(0, 0, 32, 32); var m = new T.PointsMaterial({ size: gr, map: tex(kr), vertexColors: true, transparent: true, opacity: 0.92, depthWrite: false }), e = new T.Points(g, m); e.frustumCulled = false; weg.push(g, m); grp.add(e); bewegt.push(function (dt) { for (i = 0; i < n; i++) { q[i].t += dt; lauf(q[i], p, i * 3, dt); } g.attributes.position.needsUpdate = true; }); }

  /* ================= Helfer für alle drei Welten: k = Baukasten, R = Zufall, F = Farben der Welt ================= */
  var k = null, R = null, F = null;
  function kant(ku, f, px, y, z, ra, rb, rc, jit, fein) {   /* kantiger Klumpen: Stein, Blüte, Schädel */
    var g = new T.IcosahedronGeometry(1, fein === undefined ? 1 : fein), p = g.attributes.position, n, me = {}, q; for (n = 0; n < p.count; n++) { q = p.getX(n).toFixed(2) + p.getY(n).toFixed(2) + p.getZ(n).toFixed(2); if (!me[q]) me[q] = 1 + (R() - 0.5) * (jit === undefined ? 0.24 : jit); p.setXYZ(n, p.getX(n) * me[q] * ra, p.getY(n) * me[q] * rb, p.getZ(n) * me[q] * (rc || ra)); }
    g.translate(px, y, z); return ku.roh('flach', g, f);
  }
  function nimm(l) { return l[(R() * l.length) | 0]; }
  function fleckF(c, f, pts) { c.fillStyle = f; c.beginPath(); pts.forEach(function (p, n) { c[n ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.closePath(); c.fill(); }
  function rund(px, pz, rx, rz, n, jit) { var o = [], q, w; for (q = 0; q < n; q++) { w = q / n * 2 * PI; o.push([px + Math.cos(w) * rx * (1 + (R() - 0.5) * jit), pz + Math.sin(w) * rz * (1 + (R() - 0.5) * jit)]); } return o; }
  function flaeche(c, x0, z0, w, h, y) { var g = new T.PlaneGeometry(w, h), mm = new T.MeshLambertMaterial({ map: tex(c) }), e = new T.Mesh(g, mm); weg.push(g, mm); e.rotation.x = -PI / 2; e.position.set(x0 + w / 2, y, z0 + h / 2); e.receiveShadow = true; grp.add(e); return e; }
  /* gemalter weicher Rand: dunkel an der Kante, läuft zur anderen Seite aus */
  function rand(c, x0, z0, x1, z1, wo, f) { var g = c.createLinearGradient(wo === 'l' ? x0 : wo === 'r' ? x1 : 0, wo === 'o' ? z0 : wo === 'u' ? z1 : 0, wo === 'l' ? x1 : wo === 'r' ? x0 : 0, wo === 'o' ? z1 : wo === 'u' ? z0 : 0); g.addColorStop(0, f); g.addColorStop(1, f.replace(/[\d.]+\)$/, '0)')); c.fillStyle = g; c.fillRect(x0, z0, x1 - x0, z1 - z0); }
  function hof(c, px, pz, r, f, fz) { c.save(); c.translate(px, pz); c.scale(1, fz || 1); var g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, f); g.addColorStop(0.45, f.replace(/([\d.]+)\)$/, function (s, v) { return (v * 0.55) + ')'; })); g.addColorStop(1, f.replace(/[\d.]+\)$/, '0)')); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); }
  /* Kerzenschein: weiche Scheibe, die zur Kamera schaut */
  var scheinTex = null, flacker = [];
  function schimmer(f, px, y, pz, r, st) { if (!scheinTex) { var c = document.createElement('canvas'); c.width = c.height = 96; var q = c.getContext('2d'), g = q.createRadialGradient(48, 48, 0, 48, 48, 48); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.28, 'rgba(255,255,255,.62)'); g.addColorStop(0.62, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, 96, 96); scheinTex = tex(c); } var mm = new T.SpriteMaterial({ map: scheinTex, color: f, transparent: true, opacity: st, depthWrite: false, blending: T.AdditiveBlending }), e = new T.Sprite(mm); e.position.set(px, y, pz); e.scale.set(r * 2, r * 2, 1); e.renderOrder = 3; weg.push(mm); grp.add(e); flacker.push({ m: mm, st: st, t: R() * 9, v: 1.6 + R() * 1.4 }); return e; }
  /* Steinpflaster aus echten Vielecken: jeder Stein ist das Feld um seinen Mittelpunkt */
  function pflaster(c, w, h, gr, farben, fuge) {
    var s = [], q, r, n, o; for (r = -1; r <= h / gr + 1; r++) for (q = -1; q <= w / gr + 1; q++) s.push([(q + 0.5 + (R() - 0.5) * 0.78) * gr, (r + 0.5 + (R() - 0.5) * 0.78) * gr]);
    s.forEach(function (p, nr) {
      var v = [[p[0] - gr * 1.6, p[1] - gr * 1.6], [p[0] + gr * 1.6, p[1] - gr * 1.6], [p[0] + gr * 1.6, p[1] + gr * 1.6], [p[0] - gr * 1.6, p[1] + gr * 1.6]];
      for (n = 0; n < s.length && v.length; n++) { if (n === nr) continue; o = s[n]; var dx = o[0] - p[0], dz = o[1] - p[1], l = Math.hypot(dx, dz); if (l > gr * 3) continue; dx /= l; dz /= l; var gz = l / 2 - fuge / 2, nv = []; v.forEach(function (e, y) { var f2 = v[(y + 1) % v.length], da = (e[0] - p[0]) * dx + (e[1] - p[1]) * dz - gz, db = (f2[0] - p[0]) * dx + (f2[1] - p[1]) * dz - gz; if (da <= 0) nv.push(e); if (da * db < 0) { var t = da / (da - db); nv.push([e[0] + (f2[0] - e[0]) * t, e[1] + (f2[1] - e[1]) * t]); } }); v = nv; }
      if (v.length > 2) { c.lineJoin = 'round'; c.lineWidth = 0.1; c.strokeStyle = nimm(farben); fleckF(c, c.strokeStyle, v); c.stroke(); }
    });
  }
  /* Rohr entlang von Punkten, wird zum Ende hin dünner: Wurzeln, Ranken */
  function ranke(ku, f, pts, r0, r1, n) { var cu = new T.CatmullRomCurve3(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); })), s = n || 14, g = new T.TubeGeometry(cu, s, 1, 6, false), p = g.attributes.position, q, u, w = new T.Vector3(); for (q = 0; q <= s; q++) { cu.getPointAt(q / s, w); for (u = 0; u <= 6; u++) { var nr = q * 7 + u, d = r0 + (r1 - r0) * q / s; p.setXYZ(nr, w.x + (p.getX(nr) - w.x) * d, w.y + (p.getY(nr) - w.y) * d, w.z + (p.getZ(nr) - w.z) * d); } } return ku.roh('flach', g, f); }
  function flasche3(px, y, pz, g, f, art) { k.bei(px, y, pz, 0, g); if (art === 1) { k.zyl('flach', f, 0, 0, 0, 0.2, 0.2, 0.36, 9); k.zyl('flach', '#dfe8e4', 0, 0.36, 0, 0.2, 0.2, 0.1, 9); k.zyl('flach', '#a06a42', 0, 0.46, 0, 0.22, 0.2, 0.08, 9); k.box('flach', F.creme, 0, 0.09, 0.19, 0.2, 0.17, 0.03); } else { k.dreh('flach', f, 0, 0, 0, [[0, 0], [0.2, 0.01], [0.29, 0.16], [0.25, 0.3]], 9); k.dreh('flach', '#dbe7e4', 0, 0, 0, [[0.25, 0.3], [0.1, 0.44], [0.09, 0.62], [0.13, 0.65], [0, 0.65]], 9); k.zyl('flach', '#a06a42', 0, 0.63, 0, 0.075, 0.09, 0.13, 6); } k.bei(); }
  function buch(px, y, pz, d, f, w2, d2, hh) { k.bei(px, y, pz, d); k.box('flach', f, 0, 0, 0, w2, hh, d2); k.box('flach', '#efe6cd', 0.03, hh * 0.18, 0.03, w2 - 0.02, hh * 0.64, d2 - 0.01); k.bei(); }
  function kerze(px, y, pz, g, glut) { k.zyl('flach', F.creme, px, y, pz, 0.14 * g, 0.115 * g, 0.44 * g, 8); kant(k, '#e6d6b2', px + 0.1 * g, y + 0.03 * g, pz + 0.08 * g, 0.09 * g, 0.05 * g, 0.08 * g, 0.1); k.zyl('hell', '#ffd76a', px, y + 0.46 * g, pz, 0.075 * g, 0.085 * g, 0.1 * g, 7); k.zyl('hell', '#fff6cc', px, y + 0.56 * g, pz, 0.085 * g, 0.004, 0.24 * g, 7); if (glut) schimmer('#ffc264', px, y + 0.6 * g, pz + 0.1, glut, 0.62); }
  function kraut(px, y, pz, f, g) { k.zyl('flach', '#b98a52', px, y - 0.2 * g, pz, 0.09 * g, 0.05 * g, 0.2 * g, 6); kant(k, f, px, y - 0.48 * g, pz, 0.21 * g, 0.36 * g, 0.15 * g, 0.4); kant(k, f, px + 0.1 * g, y - 0.62 * g, pz + 0.05, 0.13 * g, 0.24 * g, 0.1 * g, 0.4); }
  function fass(px, pz, g, dr, liegt) { k.bei(px, 0, pz, dr || 0, g || 1); if (liegt) { k.zyl('flach', '#8a4c40', 0, 0.02, 0, 0.46, 0.46, 0.92, 11, PI / 2); [-0.3, 0.3].forEach(function (s) { k.zyl('flach', '#5f5d64', 0, 0.42, s, 0.485, 0.485, 0.11, 11, PI / 2); }); k.zyl('flach', '#a3614f', 0, 0.47, 0.465, 0.37, 0.37, 0.02, 11, PI / 2); k.zyl('flach', '#d0a24a', 0, 0.2, 0.52, 0.06, 0.05, 0.14, 6, PI / 2); } else { k.dreh('flach', '#8a4c40', 0, 0, 0, [[0, 0], [0.42, 0], [0.52, 0.42], [0.42, 0.86], [0, 0.86]], 12); k.dreh('flach', '#5f5d64', 0, 0, 0, [[0.462, 0.14], [0.5, 0.14], [0.52, 0.26], [0.47, 0.26]], 12); k.dreh('flach', '#5f5d64', 0, 0, 0, [[0.505, 0.6], [0.53, 0.6], [0.505, 0.73], [0.46, 0.73]], 12); k.zyl('flach', '#a3614f', 0, 0.85, 0, 0.36, 0.36, 0.02, 12); [-0.12, 0.12].forEach(function (s) { k.box('flach', '#79423a', s, 0.868, 0, 0.025, 0.01, 0.64); }); } k.bei(); }
  function besen(p0, p1, g) { k.stab('flach', '#a9744a', p0, p1, 0.055 * g, 6); var v = [p0[0] - p1[0], p0[1] - p1[1], p0[2] - p1[2]], l = Math.hypot(v[0], v[1], v[2]); v = v.map(function (e) { return e / l * g; }); k.stab('flach', '#8f2b2b', [p0[0] - v[0] * 0.04, p0[1] - v[1] * 0.04, p0[2] - v[2] * 0.04], [p0[0] + v[0] * 0.1, p0[1] + v[1] * 0.1, p0[2] + v[2] * 0.1], 0.15 * g, 7); k.stab('flach', '#d6a553', [p0[0] + v[0] * 0.08, p0[1] + v[1] * 0.08, p0[2] + v[2] * 0.08], [p0[0] + v[0] * 0.42, p0[1] + v[1] * 0.42, p0[2] + v[2] * 0.42], 0.2 * g, 7); k.stab('flach', '#c08f40', [p0[0] + v[0] * 0.4, p0[1] + v[1] * 0.4, p0[2] + v[2] * 0.4], [p0[0] + v[0] * 0.62, p0[1] + v[1] * 0.62, p0[2] + v[2] * 0.62], 0.25 * g, 7); }
  function schaedel(px, y, pz, d, g) { k.bei(px, y, pz, d, g); kant(k, '#efe6d0', 0, 0.25, 0, 0.27, 0.25, 0.27, 0.05); k.box('flach', '#e2d7bd', 0, 0, 0.13, 0.27, 0.15, 0.2); [-1, 1].forEach(function (s) { k.zyl('flach', '#3a3338', s * 0.105, 0.22, 0.225, 0.068, 0.068, 0.04, 7, PI / 2); }); k.box('flach', '#3a3338', 0, 0.115, 0.232, 0.05, 0.05, 0.02); [-0.06, 0, 0.06].forEach(function (s) { k.box('flach', '#8d8271', s, 0.0, 0.235, 0.012, 0.08, 0.01); }); k.bei(); }
  function pilz(px, y, pz, g) { k.zyl('flach', '#efe8d4', px, y, pz, 0.09 * g, 0.065 * g, 0.44 * g, 7); k.dreh('flach', '#bfeee2', px, y + 0.4 * g, pz, [[0, 0.03 * g], [0.22 * g, 0], [0.25 * g, 0.03 * g]], 10); k.dreh('hell', '#2bab98', px, y + 0.43 * g, pz, [[0.25 * g, 0], [0.24 * g, 0.08 * g], [0.17 * g, 0.18 * g]], 10); k.dreh('hell', '#45cdb8', px, y + 0.43 * g, pz, [[0.17 * g, 0.18 * g], [0.08 * g, 0.24 * g], [0, 0.25 * g]], 10); [[0, 0.09, 0.21], [-0.13, 0.05, 0.17], [0.14, 0.07, 0.14]].forEach(function (q) { kant(k, '#d9fbf1', px + q[0] * g, y + 0.52 * g + q[1] * g, pz + q[2] * g * 0.9, 0.04 * g, 0.03 * g, 0.035 * g, 0); }); }
  function kristall(px, pz, d, g) { k.bei(px, 0, pz, d, g); [[0, 0, 1.05, 0, 0.25], [0.3, 0.1, 0.66, -0.35, 0.18], [-0.28, 0.08, 0.6, 0.35, 0.18], [0.08, 0.28, 0.42, -0.12, 0.15]].forEach(function (q) { k.zyl('flach', '#2a9c8b', q[0], 0, q[1], q[4], q[4] * 0.88, q[2] * 0.7, 6, 0, q[3]); k.zyl('hell', '#6fe0cb', q[0] - Math.sin(q[3]) * q[2] * 0.7, q[2] * 0.7 * Math.cos(q[3]) - 0.02, q[1], q[4] * 0.88, 0.01, q[2] * 0.44, 6, 0, q[3]); }); k.bei(); }
  function efeu(pts, n, g) { var q, cu = new T.CatmullRomCurve3(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); })), w3 = new T.Vector3(); n = n * 1.8 | 0; g *= 0.82; for (q = 0; q < n; q++) { cu.getPoint(q / (n - 1), w3); kant(k, nimm(['#4e8f33', '#3f7a2d', '#66a83c', '#578f36']), w3.x + (R() - 0.5) * 0.3 * g, w3.y + (R() - 0.5) * 0.22 * g, w3.z + (R() - 0.5) * 0.3 * g, (0.12 + R() * 0.1) * g, (0.07 + R() * 0.05) * g, (0.11 + R() * 0.08) * g, 0.4, 0); } }
  /* weiche Baumkronen: oben sonnig, unten satt. kr = [x, z, Größe]; vier Formen, in Streifen gesetzt, damit nur gezeichnet wird, was im Bild ist */
  var kronGeo = {};
  function kronen(kr, y0, gr, id, streu) {
    gr = gr || [['#1c4a2b', '#5f9f45'], ['#1a4634', '#4d9556'], ['#28562a', '#86ad4b'], ['#204e2d', '#579a42']]; id = id || 'wald'; var o = new T.Object3D(), c = new T.Color(), mm = kronGeo[id + 'm'] || (kronGeo[id + 'm'] = new T.MeshLambertMaterial({ vertexColors: true })); weg.push(mm);
    var geos = kronGeo[id] || (kronGeo[id] = gr.map(function (f, nr) {
      /* Laubkrone: sechs Etagen aus einzelnen Blattbüscheln, Spitzen hell, darunter dunkel */
      var po = [], no = [], co = [], du = new T.Color(f[0]), he = new T.Color(f[1]), r2 = zufall(31 + nr * 7), i, q, j, va = new T.Vector3(), vb = new T.Vector3(), vn = new T.Vector3();
      function ecke(P) { po.push(P[0], P[1], P[2]); vn.set(P[0] + P[4] * 0.5, P[1] * 0.9 + 0.42, P[2] + P[5] * 0.5).normalize(); no.push(vn.x, vn.y, vn.z); var t = Math.min(1, Math.max(0, P[3] - P[0] * 0.13 - P[2] * 0.1)); c.copy(du).lerp(he, t * t * (3 - 2 * t)); co.push(c.r, c.g, c.b); }
      function drei(A, B, C) { va.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]); vb.set(C[0] - A[0], C[1] - A[1], C[2] - A[2]); va.cross(vb); vn.set(A[0], A[1] + 0.8, A[2]); ecke(A); if (va.dot(vn) > 0) { ecke(B); ecke(C); } else { ecke(C); ecke(B); } }
      function pkt(w, r, y, h, w0) { return [Math.cos(w) * r, y, Math.sin(w) * r, h, Math.cos(w0), Math.sin(w0)]; }
      var kern = new T.IcosahedronGeometry(0.86, 1), kp = kern.attributes.position; for (i = 0; i < kp.count; i++) ecke([kp.getX(i), kp.getY(i) * 0.7 - 0.02, kp.getZ(i), 0.02, 0, 0]); kern.dispose();
      for (i = 0; i < 6; i++) { var u = i / 5, ra = 1.1 * Math.cos(u * 1.28), y = -0.12 + 0.86 * Math.sin(u * 1.42), n = [17, 16, 14, 11, 8, 4][i], dr = r2() * 6.28, hl = 0.3 + u * 0.44;
        for (q = 0; q < n; q++) { var w0 = dr + (q + (r2() - 0.5) * 0.3) / n * 2 * PI, br = 0.7 / n * 2 * PI, l = ra * (0.9 + r2() * 0.24), yy = y + (r2() - 0.5) * 0.12, h2 = hl + (r2() - 0.5) * 0.24, inn = pkt(w0, l * (i > 4 ? 0 : 0.42), yy + 0.17, h2 - 0.26, w0), mi = [], au = []; for (j = 0; j <= 2; j++) mi.push(pkt(w0 + (j - 1) * br * 0.62, l * (j === 1 ? 0.82 : 0.76), yy + (j === 1 ? 0.13 : 0.06), h2 + (j === 1 ? 0.06 : -0.06), w0)); for (j = 0; j <= 4; j++) au.push(pkt(w0 + (j - 2) / 2 * br * [0.86, 1, 0.9, 1, 0.86][j], l * [0.8, 0.95, 1.03, 0.95, 0.8][j], yy - 0.07 - Math.abs(j - 2) * 0.012, h2 + 0.13 - Math.abs(j - 2) * 0.05, w0));
          drei(inn, mi[0], mi[1]); drei(inn, mi[1], mi[2]); drei(mi[0], au[0], au[1]); drei(mi[0], au[1], mi[1]); drei(mi[1], au[1], au[2]); drei(mi[1], au[2], au[3]); drei(mi[1], au[3], mi[2]); drei(mi[2], au[3], au[4]); } }
      var e = new T.BufferGeometry(); e.setAttribute('position', new T.BufferAttribute(new Float32Array(po), 3)); e.setAttribute('normal', new T.BufferAttribute(new Float32Array(no), 3)); e.setAttribute('color', new T.BufferAttribute(new Float32Array(co), 3)); weg.push(e); return e;
    })), topf = {}, n;
    kr.forEach(function (p, n) { var ba = Math.floor((p[1] + 20) / 8), s = 'b' + ba + (p[0] + p[2] < -0.6 ? 'l' : p[0] - p[2] > W + 0.6 ? 'r' : 'm') + '-' + ((n * 7 + (n / 5 | 0)) % 2 * 2 + ba % 2); (topf[s] = topf[s] || []).push(p); });
    for (n in topf) (function (l, g) { var e = new T.InstancedMesh(g, mm, l.length); l.forEach(function (p, n) { o.position.set(p[0], (y0 === undefined ? 0.7 : y0) + p[2] * 0.34, p[1]); o.scale.setScalar(p[2]); o.rotation.y = R() * 6.28; o.updateMatrix(); e.setMatrixAt(n, o.matrix); e.setColorAt(n, streu ? c.setHSL(0.6, 0.2, 0.93 + R() * 0.07) : c.setHSL(0.24 + R() * 0.06, 0.25, 0.9 + R() * 0.1)); }); e.computeBoundingSphere(); e.castShadow = true; e.receiveShadow = true; weg.push(e); grp.add(e); })(topf[n], geos[+n.slice(-1)]);
  }

  if (L.welt.id === 'kessel') { hexenhaus(); geraete(); nurNaechster(); thekenFarbe('#c98f62'); } else if (L.welt.id === 'hafen') { hafen(); nurNaechster(); thekenFarbe('#c4955f'); } else { weihnacht(); nurNaechster(); thekenFarbe('#b98457'); }

  function fleck(x, f, px, pz, a, b, d) { x.fillStyle = f; x.beginPath(); x.ellipse(px, pz, a, b, d || 0, 0, 7); x.fill(); }
  /* ================= Hexenhaus: drei ruhige Flächen – Dielenboden, Steinkeller, Waldlichtung – und mittendrin der Kessel =================
     Stil: matt, klare Kanten, Licht von hinten links (oben hell, vorn eine Stufe dunkler), wenige große Dinge, viel freier Boden. */
  function hexenhaus() {
    F = { boden: '#cfa579', fuge: '#a5764b', balken: '#6e3b33', wand: '#ad7646', putz: '#a87541', rot: '#8f2b2b', rot2: '#742327', stein: '#5b5b5f', sfuge: '#434347', wald2: '#2b5f30', wiese: '#639a40', gold: '#d9a03f', tuerkis: '#2fa594', creme: '#efe2c4', schwarz: '#34333c', sud: '#2fae84' };
    var LA = 2, RE = 11, MX = 6.5, D1 = 25.1, K0 = 26.9, K1 = 36.2, G0 = 37.4, G1 = 46, i, j, a, b, x, m; R = zufall(11);
    var flach = mat('flach');
    licht('#fff6e6', F.wald2);

    /* ---------- Waldboden ---------- */
    var X0 = -16, Z0 = -14, w = W + 32, h = H + 28; fern(F.wald2, -0.06); m = malen(w, h, 24); x = m.x; x.translate(-X0, -Z0); x.fillStyle = '#437c35'; x.fillRect(X0, Z0, w, h);
    fleckF(x, '#a98a5c', [[7.3, 5.4], [9.7, 5.4], [9.9, 2.4], [10.6, -1], [10.1, -6], [9.2, -14], [6.4, -14], [7.4, -6], [7.7, -1], [7.1, 2.4]]); fleckF(x, '#bb9b6b', [[7.7, 5.4], [9.3, 5.4], [9.4, 2.4], [10.0, -1], [9.5, -6], [8.6, -14], [7.1, -14], [8.0, -6], [8.3, -1], [7.6, 2.4]]); flaeche(m.c, X0, Z0, w, h, 0);

    /* ---------- Dielen: kurze, versetzte Bretter in vier Holztönen, mit Maserung und Nägeln ---------- */
    var bl = RE - LA, bh = D1 - 5, kx = L.kessel.x, kz = L.kessel.z, xs = [0], q, l2; m = malen(bl, bh, 110); x = m.x;
    for (i = 0; i < 8; i++) xs.push(xs[i] + 0.94 + R() * 0.37); a = bl / xs[8]; xs = xs.map(function (v) { return v * a; });
    for (i = 0; i < 8; i++) {
      b = -R() * 2.4; while (b < bh) {
        l2 = 1.9 + R() * 2.5; var x0 = xs[i], br = xs[i + 1] - x0, ton = nimm(['#cfa579', '#c99e70', '#d4ab7f', '#cba275', '#c59a6d', '#d0a67a']); x.fillStyle = ton; x.fillRect(x0, b, br + 0.02, l2);
        x.lineWidth = 0.022; for (q = 0; q < 3; q++) { var gx = x0 + br * (0.2 + q * 0.3 + (R() - 0.5) * 0.14), g0 = b + R() * l2 * 0.4, g1 = g0 + l2 * (0.25 + R() * 0.4); x.strokeStyle = 'rgba(140,92,52,.17)'; x.beginPath(); x.moveTo(gx, g0); x.quadraticCurveTo(gx + (R() - 0.5) * 0.14, (g0 + g1) / 2, gx + (R() - 0.5) * 0.06, Math.min(g1, b + l2 - 0.1)); x.stroke(); }
        if (R() < 0.24) { var ax = x0 + br * (0.3 + R() * 0.4), az = b + l2 * (0.3 + R() * 0.4); fleck(x, 'rgba(140,90,50,.34)', ax, az, 0.075, 0.11); fleck(x, 'rgba(105,62,34,.4)', ax, az, 0.035, 0.055); }
        x.fillStyle = 'rgba(255,238,205,.2)'; x.fillRect(x0 + 0.03, b, 0.04, l2); x.fillStyle = 'rgba(120,72,40,.13)'; x.fillRect(x0 + br - 0.1, b, 0.1, l2);
        [0.13, l2 - 0.13].forEach(function (v) { fleck(x, 'rgba(96,58,36,.55)', x0 + br * 0.22, b + v, 0.026, 0.026); fleck(x, 'rgba(96,58,36,.55)', x0 + br * 0.78, b + v, 0.026, 0.026); });
        b += l2; x.strokeStyle = F.fuge; x.lineWidth = 0.05; x.beginPath(); x.moveTo(x0, b); x.lineTo(x0 + br, b + (R() - 0.5) * 0.06); x.stroke();
      }
    }
    x.strokeStyle = F.fuge; x.lineWidth = 0.055; for (i = 1; i < 8; i++) { x.beginPath(); x.moveTo(xs[i], 0); x.lineTo(xs[i], bh); x.stroke(); }
    /* weiche Kanten im Raum: an den Wänden und vor der Theke etwas dunkler, um den Kessel warm */
    rand(x, 0, 0, bl, 0.8, 'o', 'rgba(92,48,28,.18)'); rand(x, bl - 0.75, 0, bl, bh, 'r', 'rgba(92,48,28,.26)'); rand(x, 0, 0, 0.6, bh, 'l', 'rgba(92,48,28,.2)'); rand(x, 0, 6.02, bl, 6.75, 'o', 'rgba(82,42,26,.34)'); rand(x, 0, bh - 1.3, bl, bh, 'u', 'rgba(70,40,34,.34)');
    hof(x, kx - LA, kz - 5 + 0.5, 4.6, 'rgba(255,176,84,.3)', 0.92);
    /* Kreidekreis um die Feuerstelle: zwei Ringe, Monde und Sterne */
    x.save(); x.translate(kx - LA, kz - 5 + 0.05); x.strokeStyle = 'rgba(250,240,214,.62)'; x.lineWidth = 0.05; [2.62, 3.3].forEach(function (r) { for (q = 0; q < 16; q++) { x.beginPath(); x.arc(0, 0, r, q / 16 * 2 * PI, (q + 0.94) / 16 * 2 * PI); x.stroke(); } });
    for (q = 0; q < 12; q++) { x.save(); x.rotate(q / 12 * 2 * PI); x.translate(0, -2.96); x.fillStyle = 'rgba(250,240,214,.66)'; x.beginPath(); if (q % 3 === 0) { x.arc(0, 0, 0.2, 0.7, 5.6); x.arc(0.09, 0, 0.15, 5.2, 1.1, true); } else if (q % 3 === 1) { for (j = 0; j < 8; j++) { b = j % 2 ? 0.07 : 0.2; x[j ? 'lineTo' : 'moveTo'](Math.sin(j / 8 * 2 * PI) * b, -Math.cos(j / 8 * 2 * PI) * b); } } else x.arc(0, 0, 0.07, 0, 7); x.closePath(); x.fill(); x.restore(); } x.restore();
    /* Teppich im Gastraum */
    x.save(); x.translate(4.55, 2.35); hof(x, 0.1, 0.14, 2.1, 'rgba(70,34,24,.34)', 0.74); x.strokeStyle = '#c9a15a'; x.lineWidth = 0.045; for (q = 0; q < 44; q++) { a = q / 44 * 2 * PI; x.beginPath(); x.moveTo(Math.cos(a) * 1.7, Math.sin(a) * 1.26); x.lineTo(Math.cos(a) * 1.87, Math.sin(a) * 1.4); x.stroke(); }
    fleck(x, F.rot, 0, 0, 1.75, 1.3); fleck(x, F.gold, 0, 0, 1.55, 1.13); fleck(x, F.rot2, 0, 0, 1.47, 1.06); fleck(x, '#8b3030', 0, 0, 1.12, 0.79); for (q = 0; q < 16; q++) { a = q / 16 * 2 * PI; fleck(x, F.gold, Math.cos(a) * 1.29, Math.sin(a) * 0.925, 0.05, 0.05); }
    x.fillStyle = F.gold; x.beginPath(); x.arc(-0.05, 0, 0.56, 0.9, 5.4); x.arc(0.2, 0, 0.44, 5.0, 1.25, true); x.closePath(); x.fill(); x.restore();
    flaeche(m.c, LA, 5, bl, bh, 0.006);

    /* ---------- Keller: dunkle Platten, Moos in den Ecken, Lichtinseln ---------- */
    m = malen(bl, G0 - D1, 110); x = m.x; x.fillStyle = F.sfuge; x.fillRect(0, 0, bl, G0 - D1); pflaster(x, bl, G0 - D1, 0.78, ['#5d5d62', '#565659', '#636267', '#5a5a60', '#67666a'], 0.14);
    [[0.3, 3.2, 1.5, 0.9], [1.9, 2.5, 1.2, 0.5], [8.7, 9.6, 1.5, 1.0], [0.4, 10.3, 1.3, 0.9], [5.6, 10.9, 1.5, 0.5], [8.8, 3.0, 0.9, 0.6]].forEach(function (p) { hof(x, p[0], p[1], p[2], 'rgba(96,132,62,.44)', p[3] / p[2] * 1.1); }); for (q = 0; q < 46; q++) { a = R() < 0.5; fleck(x, 'rgba(112,150,70,.5)', a ? R() * 1.5 : bl - R() * 1.2, 2 + R() * 10, 0.03 + R() * 0.05, 0.03 + R() * 0.04); }
    rand(x, 0, K0 - D1, bl, K0 - D1 + 1.5, 'o', 'rgba(18,16,24,.5)'); rand(x, bl - 0.9, 0, bl, G0 - D1, 'r', 'rgba(18,16,24,.42)'); rand(x, 0, 0, 0.8, G0 - D1, 'l', 'rgba(18,16,24,.36)'); rand(x, 0, K1 - D1 - 1.1, bl, K1 - D1, 'u', 'rgba(18,16,24,.3)');
    hof(x, 6.5, 3.4, 3.4, 'rgba(255,190,104,.36)', 0.8); hof(x, 0.9, 3.0, 2.0, 'rgba(255,190,104,.3)', 0.9); hof(x, 8.0, 9.7, 2.3, 'rgba(70,214,190,.32)', 0.8); hof(x, 1.7, 2.6, 1.5, 'rgba(70,214,190,.26)', 0.8);
    /* Spinnennetz in der Ecke */
    x.strokeStyle = 'rgba(232,232,228,.55)'; x.lineWidth = 0.03; (function (nx, nz, r) { for (j = 0; j < 5; j++) { a = PI / 2 + j * PI / 8; x.beginPath(); x.moveTo(nx, nz); x.lineTo(nx + Math.cos(a) * r, nz + Math.sin(a) * r); x.stroke(); } [0.34, 0.6, 0.86].forEach(function (f) { x.beginPath(); for (j = 0; j < 5; j++) { a = PI / 2 + j * PI / 8; x[j ? 'lineTo' : 'moveTo'](nx + Math.cos(a) * r * f, nz + Math.sin(a) * r * f); } x.stroke(); }); })(bl, K0 - D1, 1.7);
    /* Treppen: Holz oben, Stein unten */
    function treppe(tx, z0, z1, farben) { var n = farben.length, d = (z1 - z0) / n; farben.forEach(function (f, q) { x.fillStyle = f; x.fillRect(tx - LA, z0 - D1 + q * d, 3, d + 0.01); x.fillStyle = 'rgba(255,240,210,.18)'; x.fillRect(tx - LA, z0 - D1 + q * d, 3, 0.07); x.fillStyle = 'rgba(30,20,18,.4)'; x.fillRect(tx - LA, z0 - D1 + (q + 1) * d - 0.12, 3, 0.12); }); rand(x, tx - LA, z0 - D1, tx - LA + 0.5, z1 - D1, 'l', 'rgba(24,14,12,.45)'); }
    treppe(7, D1, K0 + 0.5, ['#c39a6e', '#b18a62', '#8d7a68', '#77726e', '#69686b']); treppe(3, K1, G0, ['#6b6a6c', '#76736c', '#847f6c']); flaeche(m.c, LA, D1, bl, G0 - D1, 0.007);

    /* ---------- Lichtung: Wiese mit Licht und Schatten, Trittsteine, Teich ---------- */
    m = malen(bl + 3, 14, 96); x = m.x; x.translate(-LA + 1.5, -G0); x.fillStyle = F.wiese; x.fillRect(0, G0, 14, 15);
    hof(x, 7.4, 40.2, 4.2, 'rgba(150,204,84,.55)', 0.7); hof(x, 10.6, 44.4, 3.0, 'rgba(58,116,38,.5)', 0.8); hof(x, 1.4, 39.6, 2.4, 'rgba(58,116,38,.5)', 1.2); hof(x, 11.4, 39.4, 2.0, 'rgba(58,116,38,.45)', 1.3); rand(x, 0, G0, 14, G0 + 0.9, 'o', 'rgba(38,66,28,.5)');
    fleckF(x, '#a98a5c', [[3, 37.3], [6, 37.3], [5.9, 37.8], [5.2, 38.3], [3.9, 38.4], [3.2, 37.9]]); [[4.7, 38.9, 0.42], [5.5, 39.6, 0.36], [5.1, 40.4, 0.4], [6.2, 41.3, 0.4], [7.3, 41.8, 0.36]].forEach(function (p) { fleck(x, 'rgba(44,74,30,.45)', p[0] + 0.05, p[1] + 0.08, p[2] * 1.04, p[2] * 0.76); fleckF(x, '#a5a296', rund(p[0], p[1], p[2], p[2] * 0.72, 9, 0.14)); fleckF(x, '#b7b4a7', rund(p[0] - 0.04, p[1] - 0.05, p[2] * 0.76, p[2] * 0.52, 8, 0.14)); });
    x.lineCap = 'round'; for (q = 0; q < 120; q++) { a = 1.2 + R() * 10.6; b = 37.9 + R() * 8.4; if (Math.hypot((a - 4.6) / 3.1, (b - 43.7) / 1.9) < 1) continue; x.strokeStyle = nimm(['rgba(70,128,42,.75)', 'rgba(150,202,86,.7)', 'rgba(58,112,38,.7)']); x.lineWidth = 0.045; [-0.09, 0, 0.09].forEach(function (d, n) { x.beginPath(); x.moveTo(a + d * 0.5, b); x.lineTo(a + d * 1.4, b - (n === 1 ? 0.24 : 0.17)); x.stroke(); }); if (R() < 0.3) { b += 0.1; j = nimm(['#f6f1dd', '#f2ca62', '#dd97b4', '#f6f1dd']); for (i = 0; i < 5; i++) fleck(x, j, a + Math.cos(i * 1.257) * 0.06, b + Math.sin(i * 1.257) * 0.05, 0.042, 0.036); fleck(x, '#d99a2e', a, b, 0.03, 0.026); } }
    fleckF(x, '#5b8a34', rund(4.6, 43.74, 3.15, 1.86, 18, 0.05)); fleckF(x, '#35697a', rund(4.6, 43.7, 2.75, 1.5, 18, 0.04)); hof(x, 4.9, 44.1, 2.3, 'rgba(116,196,200,.7)', 0.5); x.strokeStyle = 'rgba(214,240,238,.55)'; x.lineWidth = 0.045; [[3.6, 43.2, 0.7], [5.3, 43.0, 0.5], [4.5, 44.6, 0.8], [6.3, 43.9, 0.45]].forEach(function (p) { x.beginPath(); x.moveTo(p[0] - p[2] / 2, p[1]); x.quadraticCurveTo(p[0], p[1] - 0.07, p[0] + p[2] / 2, p[1]); x.stroke(); }); flaeche(m.c, LA - 1.5, G0, bl + 3, 14, 0.006);

    /* ---------- Haus: Giebel, Seitenwände, Balken ---------- */
    k = new MM.Kasten(); var gv = 5.34, gh = 5.0;   /* Vorderkante des Giebels */
    function wandteil(p) { k.form('flach', F.putz, p, 0.3, MX, 0, gv - 0.3); }
    wandteil([[-5.05, 0], [0.42, 0], [0.42, 3.5], [-5.05, 3.5]]); wandteil([[3.58, 0], [5.05, 0], [5.05, 3.5], [3.58, 3.5]]); wandteil([[-5.05, 3.5], [5.05, 3.5], [5.05, gh], [0, gh + 4.1], [-5.05, gh]]);
    for (i = -7; i <= 7; i++) { a = i * 0.68; b = gh + 4.0 - Math.abs(a) * 0.81; j = a > 0.3 && a < 3.7 ? 3.95 : 0; k.box('flach', i % 2 ? '#8d5f38' : '#94653a', MX + a, j, gv + 0.012, 0.05, b - j, 0.02); if (i % 3 === 0) k.box('flach', '#b27f4b', MX + a + 0.34, j + (b - j) * 0.2, gv + 0.008, 0.6, (b - j) * 0.36, 0.012); }
    [-1, 1].forEach(function (s) { k.form('flach', F.balken, s < 0 ? [[-6.0, gh - 0.95], [0, gh + 3.92], [0, gh + 4.82], [-6.0, gh - 0.05]] : [[6.0, gh - 0.95], [6.0, gh - 0.05], [0, gh + 4.82], [0, gh + 3.92]], 0.62, MX, 0, gv - 0.44);
      /* Schindeln auf der Dachkante, jede ein wenig anders */
      for (q = 0; q < 15; q++) { a = 0.25 + q * 0.405; k.box('flach', nimm(['#8f3a33', '#7d2f2d', '#a24a36', '#6e2c2c', '#b0683a']), MX + s * a, gh + 4.82 - a * 0.811 - 0.02, gv - 0.36 + (R() - 0.5) * 0.1, 0.56, 0.12, 1.02 + R() * 0.14, 0, 0, (R() - 0.5) * 0.1, -s * (0.681 - 0.1 + (R() - 0.5) * 0.08)); }
      /* gekreuzte Giebelbretter mit Schnörkel */
      k.stab('flach', '#5d312b', [MX - s * 0.1, gh + 4.1, gv + 0.24 + s * 0.05], [MX + s * 0.98, gh + 5.45, gv + 0.24 + s * 0.05], 0.2, 5); k.ring('flach', '#5d312b', MX + s * 1.0, gh + 5.76, gv + 0.24 + s * 0.05, 0.27, 0.12, 0, 2 * PI, 14); });
    k.box('flach', F.balken, MX - 5.2, 0, gv - 0.12, 0.5, gh - 0.4, 0.62); k.box('flach', F.balken, MX + 5.2, 0, gv - 0.12, 0.5, gh - 0.4, 0.62); k.box('flach', '#5d312b', MX, 3.5, gv - 0.02, 10.2, 0.22, 0.2);
    /* Tür: Rahmen und zwei offene Flügel mit Beschlägen */
    [0.42, 3.58].forEach(function (p) { k.box('flach', F.balken, MX + p, 0, gv - 0.1, 0.34, 3.6, 0.6); }); k.box('flach', F.balken, MX + 2, 3.5, gv - 0.08, 3.9, 0.5, 0.72);
    [[0.42, -1], [3.58, 1]].forEach(function (p) { k.bei(MX + p[0], 0, gv + 0.2, p[1] > 0 ? -0.62 : 0.62); [0, 1, 2, 3].forEach(function (n) { k.box('flach', ['#7a443a', '#844b3f', '#733f36', '#7f483c'][n], p[1] * (0.19 + n * 0.35), 0.03, 0, 0.33, 3.25, 0.12); }); [0.6, 2.4].forEach(function (y) { k.box('flach', '#3a3338', p[1] * 0.66, y, 0, 1.2, 0.18, 0.16); k.zyl('flach', '#4a434a', p[1] * 1.28, y - 0.06, 0.06, 0.15, 0.15, 0.08, 6, PI / 2); }); k.ring('flach', '#c99a45', p[1] * 1.16, 1.45, 0.12, 0.13, 0.035, 0, 2 * PI, 8); k.bei(); });
    /* Mondfenster: warmes Licht, Sprossen, breiter Rahmen */
    (function () { var fx = 3.75, fy = 5.0, sy = 1.5, n = 18, au = [], inn = [], q, mo = []; for (q = 0; q < n; q++) { a = q / n * 2 * PI; au.push([Math.cos(a) * 1.2, Math.sin(a) * 1.2 * sy]); inn.push([Math.cos(a) * 0.9, Math.sin(a) * 0.9 * sy]); } k.form('flach', F.balken, au, 0.18, fx, fy, gv); k.form('hell', '#eeb651', inn, 0.03, fx, fy, gv + 0.18);
      for (q = 0; q <= 12; q++) { a = 0.95 + q / 12 * 4.4; mo.push([Math.cos(a) * 0.62, Math.sin(a) * 0.62 * sy]); } for (q = 12; q >= 0; q--) { a = 1.25 + q / 12 * 3.8; mo.push([0.21 + Math.cos(a) * 0.48, Math.sin(a) * 0.48 * sy]); } k.form('hell', '#fff2c8', mo, 0.03, fx, fy, gv + 0.22);
      k.box('flach', '#7d453b', fx, fy - 0.9 * sy, gv + 0.2, 0.09, 1.8 * sy, 0.06); k.box('flach', '#7d453b', fx, fy - 0.045, gv + 0.2, 1.8, 0.09, 0.06); k.box('flach', '#7d453b', fx, fy - 1.32 * sy, gv + 0.24, 2.0, 0.17, 0.5); })();

    /* ---------- Giebelwand: Regal, Kräuter, gekreuzte Besen, Eule ---------- */
    k.box('flach', F.balken, 3.9, 1.7, gv + 0.32, 3.5, 0.16, 0.72); [2.5, 5.3].forEach(function (p) { k.box('flach', '#5d312b', p, 1.3, gv + 0.2, 0.14, 0.42, 0.4); });
    kerze(2.5, 1.86, gv + 0.36, 1.25, 1.35); flasche3(3.05, 1.86, gv + 0.36, 1.05, F.tuerkis, 0); [['#8f2b2b', 0.16, 0], ['#46618a', 0.14, 0.02], ['#c99a45', 0.15, -0.02], ['#5a7a4a', 0.13, -0.2]].forEach(function (p, n) { k.box('flach', p[0], 3.5 + n * 0.17 + (n === 3 ? 0.06 : 0), 1.86, gv + 0.34, p[1], 0.62 - n % 2 * 0.08, 0.44, 0, 0, 0, p[2]); }); flasche3(4.42, 1.86, gv + 0.36, 1.1, '#b9853a', 1); flasche3(4.92, 1.86, gv + 0.38, 0.9, '#7d4a8c', 0); schaedel(5.38, 1.86, gv + 0.36, 0.25, 0.8);
    k.stab('flach', '#c9a878', [4.92, 3.36, gv + 0.12], [6.4, 3.4, gv + 0.12], 0.025, 4); kraut(5.14, 3.32, gv + 0.16, '#7f6aa6', 0.95); kraut(5.56, 3.3, gv + 0.16, '#6f9a45', 1.1); kraut(5.98, 3.34, gv + 0.16, '#b0503a', 0.9);
    besen([7.05, 5.1, gv + 0.14], [8.75, 7.2, gv + 0.14], 1.2); besen([8.85, 5.1, gv + 0.24], [7.15, 7.2, gv + 0.24], 1.2); k.zyl('flach', F.gold, 7.95, 6.2, gv + 0.32, 0.2, 0.2, 0.06, 9, PI / 2);
    k.bei(10.2, 4.0, gv + 0.12, -0.25, 1.05); kant(k, '#7c5a3d', 0, 0.55, 0, 0.42, 0.62, 0.36, 0.06); kant(k, '#dcc39a', 0, 0.45, 0.17, 0.28, 0.42, 0.24, 0.04); [-1, 1].forEach(function (s) { kant(k, '#6a4b32', s * 0.38, 0.5, -0.02, 0.12, 0.44, 0.24, 0.1); k.zyl('hell', '#f4d47a', s * 0.17, 0.8, 0.33, 0.15, 0.15, 0.03, 10, PI / 2); k.zyl('hell', '#2b2320', s * 0.16, 0.8, 0.355, 0.07, 0.07, 0.03, 8, PI / 2); k.zyl('flach', '#6a4b32', s * 0.26, 1.02, 0, 0.13, 0.01, 0.34, 4, 0, -s * 0.25); }); k.zyl('flach', F.gold, 0, 0.62, 0.38, 0.07, 0.01, 0.16, 4, PI * 0.8); k.bei();
    /* Schornstein aus Steinen, mit Rauch */
    k.box('flach', '#6d6b70', 1.9, 0, 3.7, 1.1, 7.6, 1.05); for (i = 0; i < 12; i++) k.box('flach', nimm(['#7d7b80', '#89878c', '#75737a', '#918e90']), 1.62 + (i % 2) * 0.56, 1.0 + (i >> 1) * 1.1 + (i % 2) * 0.12, 4.24, 0.5, 0.82, 0.08); k.box('flach', '#8a888d', 1.9, 7.6, 3.7, 1.4, 0.42, 1.35); k.box('hell', '#2c2a2e', 1.9, 8.03, 3.7, 0.8, 0.01, 0.75);

    /* Seitenwände: ihre Oberseite ist zu sehen – Holz mit Fugen, Efeu wächst darüber */
    [LA - 0.3, RE + 0.3].forEach(function (p) { for (q = gv; q < D1 + 1.1; q += 2.2) { l2 = Math.min(2.2, D1 + 1.2 - q); k.box('flach', nimm([F.wand, '#a8713f', '#b27b4a']), p, 0, q + l2 / 2, 0.6, 1.15, l2 - 0.05); } k.box('flach', '#8a5a34', p, 0, (gv + D1 + 1.2) / 2, 0.58, 1.1, D1 + 1.2 - gv); for (q = K0 - 0.05; q < K1 + 0.3; q += 0.95) k.box('flach', nimm(['#55545a', '#4c4b50', '#5e5d63']), p, 0, q + 0.46, 0.62, 1.12 + R() * 0.07, 0.88); });
    efeu([[11.4, 5.2, 5.5], [11.35, 3.2, 5.6], [11.4, 1.35, 6.4], [11.3, 1.2, 8.6], [11.4, 1.2, 10.2]], 34, 1.35); efeu([[1.6, 1.2, 18.6], [1.7, 1.2, 20.4], [1.6, 1.25, 22.4], [1.8, 1.2, 24.6]], 24, 1.25); efeu([[11.3, 1.2, 31.5], [11.35, 1.2, 33.4], [11.2, 1.25, 36.4]], 22, 1.3);

    /* ---------- Theke: dunkle Platte, Behang, Gestell mit Laternen, am Rand viel Kram ---------- */
    var tz = 10.5; k.box('flach', '#5d312b', MX, 0, tz + 0.02, 8.9, 0.66, 0.86); [2.23, 4.46, 6.69].forEach(function (p, n) { k.box('flach', ['#874c41', '#7d453b', '#824940', '#784137'][n], LA + p - 1.115, 0.66, tz, 2.24, 0.14, 1.12); }); k.box('flach', '#784137', LA + 7.85, 0.66, tz, 2.3, 0.14, 1.12); k.box('flach', '#a8655a', MX, 0.795, tz + 0.53, 9.0, 0.02, 0.05); k.box('flach', F.rot, MX, 0.46, tz + 0.46, 8.9, 0.2, 0.08); k.box('flach', F.gold, MX, 0.43, tz + 0.5, 8.9, 0.045, 0.04); for (i = 0; i < 12; i++) { k.form('flach', i % 2 ? F.rot : F.rot2, [[-0.37, 0], [0.37, 0], [0.26, -0.3], [0, -0.44], [-0.26, -0.3]], 0.05, LA + 0.42 + i * 0.742, 0.44, tz + 0.46); k.zyl('flach', F.gold, LA + 0.42 + i * 0.742, 0.0, tz + 0.52, 0.05, 0.05, 0.06, 6, PI / 2); }
    [2.18, 10.82].forEach(function (p, n) { var s = n ? -1 : 1; k.box('flach', '#7a2c2c', p, 0.6, tz - 0.46, 0.2, 2.25, 0.2); k.stab('flach', '#7a2c2c', [p, 2.05, tz - 0.46], [p + s * 0.72, 2.72, tz - 0.46], 0.075, 5); k.zyl('flach', '#3a3840', p + s * 1.05, 2.3, tz - 0.46, 0.012, 0.012, 0.36, 4); k.zyl('flach', '#3a3840', p + s * 1.05, 2.24, tz - 0.46, 0.17, 0.04, 0.14, 6); k.zyl('hell', '#ffe09a', p + s * 1.05, 1.98, tz - 0.46, 0.13, 0.15, 0.26, 6); k.zyl('flach', '#3a3840', p + s * 1.05, 1.92, tz - 0.46, 0.17, 0.17, 0.06, 6); schimmer('#ffc264', p + s * 1.05, 2.1, tz - 0.3, 0.95, 0.5); }); k.box('flach', '#8a3a36', MX, 2.7, tz - 0.46, 9.1, 0.17, 0.2);
    k.bei(2.72, 0.8, tz + 0.12, 0.14); k.box('flach', '#5a2a2a', 0, 0, 0, 0.96, 0.05, 0.66); [-1, 1].forEach(function (s) { k.box('flach', F.creme, s * 0.225, 0.05, 0, 0.43, 0.07, 0.58, 0, 0, 0, -s * 0.12); [0, 1, 2, 3].forEach(function (n) { k.box('flach', '#a99a7c', s * 0.23, 0.125 + (s > 0 ? 0 : 0), -0.17 + n * 0.11, 0.28, 0.012, 0.025, 0, 0, 0, -s * 0.12); }); }); k.bei();
    kerze(2.35, 0.8, tz - 0.36, 1.0, 0.95); kerze(2.68, 0.8, tz - 0.42, 0.72, 0);
    k.zyl('flach', '#2f5e6a', 3.38, 0.8, tz + 0.26, 0.13, 0.1, 0.17, 7); k.stab('flach', '#f4f1e6', [3.38, 0.95, tz + 0.26], [3.62, 1.5, tz + 0.1], 0.03, 5); kant(k, '#f4f1e6', 3.58, 1.36, tz + 0.12, 0.07, 0.25, 0.05, 0.15);
    k.bei(9.72, 0.8, tz + 0.12, -0.12, 0.95); k.zyl('flach', '#b98235', 0, 0, 0, 0.2, 0.15, 0.08, 9); k.zyl('flach', F.gold, 0, 0.06, 0, 0.035, 0.035, 0.72, 6); k.stab('flach', F.gold, [-0.42, 0.7, 0], [0.42, 0.82, 0], 0.035, 5); [[-0.42, 0.7, 0.2], [0.42, 0.82, 0.32]].forEach(function (p) { [-0.13, 0.13].forEach(function (s) { k.stab('flach', '#c9a35c', [p[0], p[1], 0], [p[0] + s, p[2], 0], 0.012, 4); }); k.zyl('flach', F.gold, p[0], p[2] - 0.04, 0, 0.12, 0.2, 0.05, 9); }); kant(k, '#7fb04a', -0.42, 0.25, 0, 0.11, 0.08, 0.1, 0.3); k.bei();
    k.zyl('flach', '#a3553a', 10.5, 0.8, tz + 0.2, 0.17, 0.23, 0.3, 8); [[0, 0.3, 0], [0.16, 0.22, 0.05], [-0.16, 0.24, 0.03], [0.05, 0.2, 0.16], [-0.04, 0.42, -0.06]].forEach(function (p, n) { kant(k, ['#5f9c3a', '#4e8a33', '#72ad46'][n % 3], 10.5 + p[0], 1.05 + p[1], tz + 0.2 + p[2], 0.1, 0.24, 0.07, 0.25); }); kant(k, '#d9627e', 10.52, 1.6, tz + 0.16, 0.1, 0.09, 0.1, 0.25);
    kerze(10.45, 0.8, tz - 0.32, 1.15, 1.1); flasche3(10.08, 0.8, tz - 0.32, 0.85, F.tuerkis, 0);

    /* ---------- Gastraum: Gedränge an den Rändern, die Wege bleiben frei ---------- */
    fass(2.6, 7.35, 1.0, 0.2); fass(2.62, 8.45, 0.92, 0.5, 1); buch(2.58, 0.87, 7.32, 0.3, '#46618a', 0.52, 0.4, 0.13); buch(2.6, 1.0, 7.3, -0.15, '#8f2b2b', 0.46, 0.36, 0.12); kerze(2.62, 1.12, 7.3, 0.85, 0.85);
    k.bei(10.42, 0, 8.45, -0.12); k.box('flach', '#9a6a45', 0, 0, 0, 0.84, 0.62, 0.74); k.box('flach', '#b27d52', 0, 0.62, 0, 0.9, 0.07, 0.8); [-0.3, 0.3].forEach(function (q) { k.box('flach', '#7a5036', q, 0, 0.375, 0.1, 0.62, 0.03); }); k.box('flach', '#7a5036', 0, 0.26, 0.38, 0.8, 0.09, 0.03); k.bei(); schaedel(10.3, 0.69, 8.5, -0.3, 1.0); flasche3(10.72, 0.69, 8.3, 0.85, '#c06a35', 1);
    k.zyl('flach', '#6a4a3a', 10.55, 0, 7.4, 0.3, 0.34, 0.5, 8); for (i = 0; i < 5; i++) k.stab('flach', nimm(['#c9b48a', '#b79c6b', '#d8c7a0']), [10.55 + (R() - 0.5) * 0.2, 0.4, 7.4 + (R() - 0.5) * 0.2], [10.55 + (R() - 0.5) * 0.6, 1.25 + R() * 0.3, 7.4 + (R() - 0.5) * 0.4], 0.07, 6);

    /* ---------- Werkstatt: unten am Rand Fass, Besen, Feuerholz ---------- */
    fass(10.35, 24.3, 1.05, 0.3); flasche3(10.25, 0.91, 24.3, 0.9, '#7d4a8c', 0); flasche3(10.58, 0.91, 24.42, 0.7, F.tuerkis, 1); besen([9.5, 0.3, 24.8], [10.55, 1.95, 24.15], 1);

    /* ---------- Kante zum Keller: schiefe Schindeln in Weinrot und Ocker, ein ausgebrochenes Loch mit Wurzel und Lichtschein ---------- */
    function mauer(x0, x1, zv, balken, st) { var br2 = x1 - x0, mx = (x0 + x1) / 2, n = Math.max(1, Math.round(br2 / 1.0)), q, r; k.box('flach', st[0], mx, 0, zv - 0.4, br2, 1.4, 0.8); if (balken) k.box('flach', '#5d312b', mx, 1.36, zv - 0.55, br2 + 0.1, 0.1, 0.9); for (r = 0; r < 2; r++) for (q = 0; q < n + r; q++) { var f = br2 / n, xa = x0 + (q - r * 0.5) * f, xb = Math.min(x1, xa + f); xa = Math.max(x0, xa); if (xb - xa < 0.2) continue; k.box('flach', st[1 + ((q * 2 + r * 3 + (R() * 2 | 0)) % (st.length - 1))], (xa + xb) / 2, 0.06 + r * 0.68, zv + 0.02 + R() * 0.03, xb - xa - 0.09, 0.6, 0.1); } }
    var st1 = ['#4a494f', '#7b7a80', '#85848a', '#6c6b71', '#77747a'], st2 = ['#55544f', '#86847a', '#908e84', '#7c7a70', '#8a8a72']; mauer(1.4, 7, K0, 1, st1); mauer(10, 11.6, K0, 1, st1); mauer(1.4, 3, K1 + 0.8, 0, st2); mauer(6, 11.6, K1 + 0.8, 0, st2); for (q = 6; q < 11.4; q += 0.95) k.box('flach', nimm(['#77767b', '#6f6e73', '#807f84']), q + 0.46, 1.4, K1 + 0.42, 0.9, 0.18 + R() * 0.06, 0.96); [1.85, 2.6].forEach(function (p) { k.box('flach', '#757479', p, 1.4, K1 + 0.42, 0.72, 0.2, 0.96); });
    var schin = ['#8f3a33', '#7a2b2c', '#a24a36', '#b5743a', '#c98f4a', '#6e2c2c', '#d6bd90', '#96502f'];
    function schindel(px, y, pz, br3, tf, f, ry, rx, rz) { k.box('flach', f, px, y, pz, br3, 0.12, tf, 0, rx, ry, rz); }
    [[1.35, 3.3], [5.3, 7.0], [10.05, 11.65]].forEach(function (s) { for (a = s[0]; a < s[1] - 0.2; a += 0.56) { schindel(a + 0.3, 1.7 + R() * 0.05, K0 - 0.8, 0.62, 0.8, nimm(schin), (R() - 0.5) * 0.22, 0.3, (R() - 0.5) * 0.12); } for (a = s[0] - 0.12; a < s[1] - 0.15; a += 0.58) { schindel(a + 0.32, 1.5 + R() * 0.05, K0 - 0.2, 0.66, 0.92, nimm(schin), (R() - 0.5) * 0.3, 0.52, (R() - 0.5) * 0.16); } });
    /* rund ums Loch: verdrehte, lose Bretter */
    k.box('hell', '#1a1114', 4.3, 1.47, K0 - 0.55, 1.95, 0.01, 0.95); k.box('hell', '#1a1114', 4.3, 0.42, K0 + 0.09, 1.7, 0.98, 0.02); k.box('hell', '#4a2a1c', 4.3, 1.475, K0 - 0.2, 1.5, 0.01, 0.24);
    [[3.32, 1.62, K0 - 0.4, 0.46, 1.25, '#b5743a', 0.32, 0.4, 0.12], [3.62, 1.58, K0 - 0.98, 0.9, 0.44, '#7a2b2c', -0.32, 0.05, 0.1], [4.4, 1.6, K0 - 1.05, 0.86, 0.4, '#d6bd90', 0.12, 0.08, -0.06], [5.0, 1.58, K0 - 0.95, 0.7, 0.44, '#a24a36', 0.42, 0.1, -0.1], [5.28, 1.62, K0 - 0.36, 0.46, 1.2, '#8f3a33', -0.34, 0.42, -0.12], [3.75, 1.5, K0 - 0.3, 0.26, 0.85, '#96502f', 0.75, 0.3, 0.1], [6.72, 1.66, K0 - 0.14, 0.5, 1.2, '#c98f4a', -0.42, 0.4, 0.06], [10.3, 1.66, K0 - 0.14, 0.5, 1.15, '#a24a36', 0.46, 0.42, -0.06]].forEach(function (p) { schindel(p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8]); });
    schimmer('#ffab4a', 4.4, 1.3, K0 - 0.05, 1.25, 0.4);
    /* Wurzeln, die aus dem Loch in den Keller wachsen, mit leuchtenden Pilzen */
    [[[[4.75, 1.2, K0 - 0.5], [4.35, 1.5, K0 - 0.1], [3.75, 1.15, K0 + 0.22], [3.55, 0.5, K0 + 0.34], [3.0, 0.16, K0 + 0.62], [2.95, 0.1, K0 + 1.25], [3.4, 0.05, K0 + 1.75]], 0.2, 0.04, '#7a5041'], [[[4.2, 1.2, K0 - 0.5], [4.55, 1.52, K0 - 0.08], [4.85, 1.1, K0 + 0.22], [4.7, 0.5, K0 + 0.32], [5.05, 0.13, K0 + 0.55], [5.6, 0.06, K0 + 0.75]], 0.15, 0.035, '#8a5d4a'], [[[4.5, 1.2, K0 - 0.4], [4.4, 1.46, K0 - 0.02], [4.25, 0.95, K0 + 0.24], [4.35, 0.35, K0 + 0.36], [4.1, 0.1, K0 + 0.8], [4.4, 0.04, K0 + 1.3]], 0.12, 0.03, '#6d4638'], [[[3.7, 1.5, K0 - 0.2], [3.3, 1.7, K0 + 0.1], [2.9, 1.25, K0 + 0.3], [3.0, 0.85, K0 + 0.26]], 0.07, 0.02, '#8a5d4a']].forEach(function (p) { ranke(k, p[3], p[0], p[1], p[2], 22); });
    pilz(3.72, 0.02, K0 + 0.82, 1.25); pilz(3.98, 0.02, K0 + 1.08, 0.8); pilz(3.5, 0.02, K0 + 1.16, 0.62); pilz(5.36, 0.02, K0 + 0.98, 0.7); schimmer('#3fd0b8', 3.75, 0.5, K0 + 0.95, 0.95, 0.42);
    /* Pfosten mit Laterne an der Kellertreppe */
    [6.85, 10.15].forEach(function (p) { k.zyl('flach', '#8d8b91', p, 0, K0 + 0.14, 0.36, 0.32, 1.75, 6); k.zyl('flach', '#9b999f', p, 1.62, K0 + 0.14, 0.4, 0.4, 0.14, 6); k.box('hell', '#ffd884', p, 1.78, K0 + 0.14, 0.34, 0.4, 0.34); [-1, 1].forEach(function (s) { k.box('flach', '#3a3840', p + s * 0.18, 1.76, K0 + 0.32, 0.05, 0.44, 0.05); }); k.zyl('flach', '#3a3840', p, 2.18, K0 + 0.14, 0.36, 0.05, 0.28, 4); schimmer('#ffc264', p, 2.0, K0 + 0.4, 1.35, 0.58); });

    /* ---------- Keller: Regal mit Gläsern, Ketten, Fässer, Kristalle ---------- */
    k.box('flach', '#6e4a38', 6.02, 0.62, K0 + 0.2, 1.35, 0.1, 0.36); [[5.52, F.tuerkis, 1, 0.8], [5.86, '#c06a35', 0, 0.75], [6.2, '#8a5cb0', 1, 0.85], [6.52, '#7fae45', 0, 0.7]].forEach(function (p) { flasche3(p[0], 0.72, K0 + 0.22, p[3], p[1], p[2]); }); [2.05, 2.4].forEach(function (p, n) { for (i = 0; i < 5 - n; i++) k.ring('flach', '#8b8990', p, 1.05 - i * 0.16, K0 + 0.16, 0.075, 0.025, i % 2 ? 0 : PI / 2.6, 2 * PI, 7); });
    fass(2.62, 27.6, 1.0, 0.2); kerze(2.68, 0.87, 27.55, 1.0, 1.15); kerze(2.4, 0.87, 27.72, 0.66, 0);
    fass(10.45, 27.6, 1.0, -0.1, 1); buch(10.45, 0.92, 27.55, 0.4, '#5a7a4a', 0.5, 0.38, 0.13);
    kristall(10.35, 35.05, 0.2, 1.15); kristall(9.55, 35.3, 1.3, 0.7); schimmer('#45d6bd', 10.2, 0.7, 35.2, 1.5, 0.5); pilz(9.05, 0, 35.45, 0.8); pilz(8.8, 0, 35.6, 0.55);
    [[3.95, 28.2, 0.12], [5.95, 27.45, 0.18], [6.35, 27.6, 0.13], [6.35, 35.8, 0.24], [6.8, 35.9, 0.15], [7.6, 35.85, 0.18], [10.9, 28.4, 0.16]].forEach(function (q, n) { kant(k, ['#7d7c82', '#8b8a90', '#6e6d73'][n % 3], q[0], q[2] * 0.4, q[1], q[2], q[2] * 0.7, q[2] * 0.85, 0.3, 0); });
    k.bei(2.7, 0, 35.0, 0, 1.15); k.dreh('flach', '#3b3a44', 0, 0, 0, [[0, 0.06], [0.24, 0.08], [0.42, 0.3], [0.36, 0.56], [0.44, 0.62], [0.38, 0.68]], 12); k.zyl('hell', '#8a5cc0', 0, 0.56, 0, 0.34, 0.34, 0.05, 12); [[0.1, 0.05, 0.1], [-0.14, 0.1, 0.07], [-0.02, -0.14, 0.08]].forEach(function (q) { kant(k, '#a982d8', q[0], 0.62, q[1], q[2], q[2] * 0.8, q[2], 0.05); }); k.bei(); schimmer('#9a6fd8', 2.7, 0.9, 35.1, 0.85, 0.36);

    /* ---------- Lichtung: Teichsteine, Schilf, Seerosen, Zaun, Laterne ---------- */
    for (i = 0; i < 17; i++) { a = i / 17 * 2 * PI + 0.1; if (i === 4 || i === 11) continue; b = 0.24 + R() * 0.2; kant(k, nimm(['#8f8d85', '#9d9b92', '#7f7d76', '#a5a298']), 4.6 + Math.cos(a) * 2.86, 0.05, 43.7 + Math.sin(a) * 1.58, b, b * 0.55, b * 0.8, 0.3, 0); }
    [[2.35, 44.95], [2.65, 45.15], [6.95, 44.75], [7.2, 44.5]].forEach(function (p) { for (q = 0; q < 6; q++) { a = p[0] + (R() - 0.5) * 0.4; b = p[1] + (R() - 0.5) * 0.25; k.stab('flach', nimm(['#5b8a34', '#6fa03c', '#4a7a30']), [a, 0, b], [a + (R() - 0.5) * 0.24, 0.6 + R() * 0.5, b], 0.028, 4); } k.zyl('flach', '#7a4e34', p[0], 0.85, p[1], 0.06, 0.06, 0.28, 6); });
    [[5.6, 43.5, 0.36, 1], [3.5, 44.2, 0.29, 1], [3.95, 42.95, 0.22, 0], [5.95, 44.3, 0.2, 0]].forEach(function (p) { k.zyl('flach', '#4f9446', p[0], 0.02, p[1], p[2], p[2], 0.05, 10); k.zyl('flach', '#66a854', p[0] - 0.03, 0.07, p[1] - 0.02, p[2] * 0.7, p[2] * 0.7, 0.01, 9); if (p[3]) { for (q = 0; q < 6; q++) kant(k, '#f3d3da', p[0] + Math.cos(q * 1.05) * 0.1, 0.13, p[1] + Math.sin(q * 1.05) * 0.1, 0.09, 0.06, 0.09, 0.1, 0); kant(k, '#f2ca62', p[0], 0.18, p[1], 0.06, 0.05, 0.06, 0.1, 0); } });
    k.zyl('flach', '#8a5a3c', 10.2, 0, 41.5, 0.5, 0.42, 0.5, 9); k.zyl('flach', '#d8ab74', 10.2, 0.5, 41.5, 0.4, 0.4, 0.02, 9); k.ring('flach', '#b98652', 10.2, 0.525, 41.5, 0.24, 0.018, PI / 2, 2 * PI, 12); k.zyl('flach', '#b98652', 10.2, 0.52, 41.5, 0.08, 0.08, 0.01, 9); [[0.45, 0.3], [-0.5, 0.15], [0.05, 0.5]].forEach(function (q) { kant(k, '#7a4e34', 10.2 + q[0], 0.08, 41.5 + q[1], 0.2, 0.14, 0.16, 0.2, 0); }); k.stab('flach', '#a9744a', [10.35, 0.5, 41.45], [10.95, 1.15, 41.2], 0.045, 5); k.box('flach', '#9aa0a6', 10.28, 0.44, 41.48, 0.3, 0.2, 0.07, 0, 0, 0.3, 0.6);
    for (i = 0; i < 9; i++) { a = 2.2 + i * 1.08; k.box('flach', nimm(['#9a6a45', '#8a5c3c', '#a5744d']), a, 0, 45.95, 0.17, 0.85 + R() * 0.15, 0.14, 0, 0, (R() - 0.5) * 0.3, (R() - 0.5) * 0.12); if (i < 8) [0.3, 0.6].forEach(function (y) { k.box('flach', nimm(['#a5744d', '#94653f']), a + 0.54, y, 45.88, 1.16, 0.1, 0.06, 0, 0, 0, (R() - 0.5) * 0.06); }); }
    k.box('flach', '#6e4a38', 10.55, 0, 38.45, 0.15, 1.7, 0.15); k.box('flach', '#6e4a38', 10.35, 1.62, 38.45, 0.62, 0.1, 0.1); k.box('hell', '#ffd884', 10.12, 1.2, 38.45, 0.22, 0.28, 0.22); k.zyl('flach', '#3a3840', 10.12, 1.48, 38.45, 0.24, 0.03, 0.16, 4); schimmer('#ffc264', 10.12, 1.35, 38.6, 0.95, 0.5);

    /* Felsen zwischen den Bäumen */
    [[0.4, 1.8, 1.05], [12.7, 2.6, 0.9], [-1.4, 48.4, 1.1], [13.9, 47.6, 1.0], [-2.2, 12.5, 1.1], [15.0, 17.6, 1.2], [-1.8, 27.4, 1.0], [14.6, 31.0, 1.1]].forEach(function (p) { k.eck('flach', '#7b4a40', p[0], 0.5, p[1] + 0.8, p[2], p[2] * 0.75, p[2] * 0.85, p[0] * 3, 0); });
    stelle(k);

    /* ---------- Wald: große, weiche Kronen – oben sonnig, unten satt. Vier Formen, vielfach gesetzt ---------- */
    (function () {
      var kr = [];
      for (b = -12, j = 0; b < H + 14; b += 3.2, j++) for (a = -14 + (j % 2) * 1.9; a < W + 16; a += 3.7) kr.push([a + (R() - 0.5) * 1.1, b + (R() - 0.5) * 1.0, 2.0 + R() * 1.5]);
      kr = kr.filter(function (p) { var x1 = p[0], z1 = p[1], q = p[2] * 1.12; if (z1 < 5.6 && x1 + q > 0.7 && x1 - q < W - 0.7) return z1 + q < 4.7 && !(z1 > 0.2 && Math.abs(x1 - 8.5) < 0.9 + q); if (z1 < G0 + 2.6) return x1 + q < LA - 0.55 || x1 - q > RE + 0.55; if (z1 - q * 0.94 - (1 + q) * 0.62 < G1 - 0.6) return x1 + q < LA + 0.25 || x1 - q > RE - 0.25; return true; });
      /* Büsche dicht an der Hauswand und an der Lichtung füllen die Lücken */
      for (b = 7; b < 46; b += 1.9) [0.1, 12.9].forEach(function (p, n) { kr.push([p + (n ? 0.3 : -0.3) + (R() - 0.5) * 0.3, b + (R() - 0.5), 0.95 + R() * 0.25]); });
      kronen(kr);
    })();

    /* ---------- Der Kessel: bauchig, schwarz, mit Schaumkrone; der Sud nimmt die Farbe der Tränke an ---------- */
    var topf = new T.Group(); topf.position.set(kx, 0, kz); topf.scale.setScalar(0.94); grp.add(topf); k = new MM.Kasten();
    m = malen(7, 6, 70); x = m.x; x.translate(3.5, 2.8); hof(x, 0, 0.15, 2.7, 'rgba(52,34,34,.85)', 0.92); fleckF(x, '#5d5354', rund(0, 0.1, 1.98, 1.84, 20, 0.05)); hof(x, 0, 0.7, 1.9, 'rgba(255,128,40,.9)', 0.8); (function () { var e = flaeche(m.c, kx - 3.5, kz - 2.8, 7, 6, 0.012); e.material.transparent = true; e.renderOrder = 1; })();
    /* Feuerstelle: Steine im Kreis, vorn offen, Holzscheite, Glut */
    for (i = 0; i < 15; i++) { a = i / 15 * 2 * PI; if (Math.abs(a - PI / 2) < 0.62) continue; b = 0.27 + R() * 0.07; kant(k, nimm(['#8b878a', '#77747a', '#9a9594', '#6c696f']), Math.cos(a) * 1.8, 0.14, Math.sin(a) * 1.72 + 0.05, b, b * 0.8, b, 0.28); }
    [[-1.0, 0.95, 0.62], [-0.4, 1.2, 0.2], [0.35, 1.22, -0.18], [0.98, 0.92, -0.66]].forEach(function (p) { k.bei(p[0], 0.02, p[1], p[2]); k.zyl('flach', '#74443a', 0, -0.55, 0, 0.17, 0.17, 1.5, 7, PI / 2); k.zyl('flach', '#d9b487', 0, 0.17, 0.76, 0.13, 0.13, 0.03, 7, PI / 2); k.zyl('flach', '#b98652', 0, 0.17, 0.78, 0.06, 0.06, 0.02, 7, PI / 2); k.bei(); });
    var n0 = 22; k.dreh('matt', F.schwarz, 0, 0, 0, [[0, 0.42], [0.5, 0.42], [1.05, 0.52], [1.45, 0.88], [1.56, 1.28], [1.4, 1.7], [1.22, 1.9]], n0); k.dreh('matt', '#55535f', 0, 0, 0, [[1.18, 1.86], [1.5, 1.94], [1.55, 2.12], [1.42, 2.2], [1.1, 1.94]], n0); k.dreh('matt', '#45434e', 0, 0, 0, [[1.535, 1.04], [1.585, 1.08], [1.6, 1.22], [1.56, 1.26]], n0); for (i = 0; i < 14; i++) { a = i / 14 * 2 * PI + 0.2; kant(k, '#6a6874', Math.cos(a) * 1.585, 1.15, Math.sin(a) * 1.585, 0.065, 0.065, 0.065, 0); }
    [0, 1, 2].forEach(function (q) { a = q * 2.09 + 0.52; k.stab('flach', '#2b2a32', [Math.cos(a) * 0.86, 0.6, Math.sin(a) * 0.86], [Math.cos(a) * 1.14, 0, Math.sin(a) * 1.14], 0.16, 6); });
    [-1, 1].forEach(function (s) { k.ring('flach', '#6a6874', s * 1.7, 1.52, 0.05, 0.3, 0.085, 0, 2 * PI, 12); k.box('flach', '#55535f', s * 1.6, 1.72, 0.05, 0.2, 0.2, 0.26); });
    stelle(k, topf);
    /* Mantel aus Sud, dessen Unterkante in weichen Nasen herunterläuft */
    var prof = [[1.02, 2.2], [1.3, 2.26], [1.53, 2.22], [1.6, 2.06], [1.5, 1.84], [1.48, 1.68], [1.62, 1.28], [1.53, 0.88], [1.12, 0.52]], len = [0], nasen = [[0.5, 0.17, 1.3], [0.1, 0.1, 0.42], [-0.42, 0.14, 0.82], [-1.0, 0.12, 0.4], [1.05, 0.12, 0.55], [1.7, 0.16, 0.85], [2.6, 0.24, 0.6], [-1.65, 0.16, 0.7], [-2.6, 0.24, 0.5]], sudM = [];
    for (i = 1; i < prof.length; i++) len.push(len[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
    function amProfil(s) { for (var q = 1; q < len.length - 1 && len[q] < s; q++) { /* weiter */ } var f = Math.min(1, (s - len[q - 1]) / (len[q] - len[q - 1])); return [prof[q - 1][0] + (prof[q][0] - prof[q - 1][0]) * f, prof[q - 1][1] + (prof[q][1] - prof[q - 1][1]) * f]; }
    function sudStoff(hell, opt) { var mm = new T.MeshLambertMaterial(Object.assign({ color: F.sud, side: T.DoubleSide }, opt || {})); mm.emissiveIntensity = 0.2; weg.push(mm); sudM.push({ m: mm, h: hell }); return mm; }
    function mantel(hell, mehr, innen) { var N = 168, Q = 16, po = [], co = [], ix = [], q, r, w, p;
      function laenge(w2) { var l = 0.5 + mehr; nasen.forEach(function (e) { var d = Math.abs(((w2 - e[0] + PI * 3) % (PI * 2)) - PI) / (e[1] + mehr * 0.6); if (d < 1) l = Math.max(l, 0.5 + mehr + e[2] * Math.pow(1 - d * d, 0.6)); }); return l; }
      for (q = 0; q < N; q++) { w = q / N * 2 * PI; var l = (laenge(w - 0.03) + laenge(w) * 2 + laenge(w + 0.03)) / 4; for (r = 0; r <= Q; r++) { p = amProfil(l * r / Q); var dick = innen - (r > Q - 3 && l > 0.9 ? 0.03 : 0), c = 1.08 - 0.3 * Math.min(1, l * r / Q / 1.5); po.push(Math.sin(w) * (p[0] - dick), p[1] - innen * 0.5, Math.cos(w) * (p[0] - dick)); co.push(c, c, c); } }
      for (q = 0; q < N; q++) for (r = 0; r < Q; r++) { var a0 = q * (Q + 1) + r, b0 = ((q + 1) % N) * (Q + 1) + r; ix.push(a0, a0 + 1, b0 + 1, a0, b0 + 1, b0); }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(po), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(co), 3)); g.setIndex(ix); g.computeVertexNormals(); weg.push(g); topf.add(new T.Mesh(g, sudStoff(hell, { vertexColors: true }))); }
    mantel(-0.42, 0.06, 0.012); mantel(0.02, 0, 0);
    /* Oberfläche: gemalter Strudel, der sich mit dem Löffel dreht */
    var str = new T.Group(), schlier = []; (function () {
      function scheibe(mal, y0, mm) { var c = document.createElement('canvas'); c.width = c.height = 256; mal(c.getContext('2d')); mm.map = tex(c); var ge = new T.CircleGeometry(1.2, 36), e = new T.Mesh(ge, mm); e.rotation.x = -PI / 2; e.position.y = y0; weg.push(ge, mm); str.add(e); return e; }
      function arm(y, f, br3, w0, l) { var q, w, r, w1, r1; y.strokeStyle = f; y.lineCap = 'round'; for (q = 0; q < l; q++) { w = q / 26 * 3.7 + w0; r = 112 - q * 3.9; w1 = w + 0.15; r1 = r - 3.9; y.lineWidth = br3 * (0.3 + 0.7 * Math.sin((q + 1) / (l + 1) * PI)); y.beginPath(); y.moveTo(128 + Math.cos(w) * r, 128 + Math.sin(w) * r); y.lineTo(128 + Math.cos(w1) * r1, 128 + Math.sin(w1) * r1); y.stroke(); } }
      scheibe(function (y) { var g = y.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, '#a5f0b4'); g.addColorStop(0.28, '#54cf9a'); g.addColorStop(0.7, '#27a37d'); g.addColorStop(1, '#177a63'); y.fillStyle = g; y.fillRect(0, 0, 256, 256); [0, 2.09, 4.19].forEach(function (w) { arm(y, 'rgba(12,96,78,.5)', 24, w + 0.42, 26); arm(y, '#7fe3ae', 13, w, 26); arm(y, 'rgba(232,255,236,.75)', 4, w - 0.1, 20); }); }, 2.17, new T.MeshBasicMaterial());
      /* zwei Schlieren in Trankfarbe, unsichtbar, solange nichts braut */
      [0, 1].forEach(function (n) { var mm = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }); scheibe(function (y) { arm(y, 'rgba(255,255,255,.95)', 17, 1.05 + n * 2.09, 25); arm(y, 'rgba(255,255,255,.7)', 8, 1.42 + n * 2.09, 18); }, 2.176 + n * 0.004, mm).renderOrder = 3; schlier.push(mm); }); topf.add(str);
    })();
    /* Schaumkrone: dicke Blasen am Rand, dazwischen kleine */
    (function () { var ku = new MM.Kasten(), g, p, n, c, q, r; for (q = 0; q < 34; q++) { a = q / 34 * 2 * PI + (R() - 0.5) * 0.1; r = q % 3 === 0 ? 0.24 + R() * 0.09 : 0.11 + R() * 0.08; var ab = 1.24 + (R() - 0.5) * 0.18 - (q % 3 ? 0.05 : 0); ku.kug('sud', '#ffffff', Math.cos(a) * ab, 2.2 + r * 0.2, Math.sin(a) * ab, r, r * 0.86, r, 11); g = ku.t.sud[ku.t.sud.length - 1]; p = g.attributes.position; n = g.attributes.color; for (c = 0; c < p.count; c++) { var t = Math.min(1, Math.max(0, (p.getY(c) - 2.1) / (r * 1.25))), v = 0.5 + 0.56 * t * t; n.setXYZ(c, v, v, v); } }
      g = ku.fertig().sud; weg.push(g); var e = new T.Mesh(g, sudStoff(0.24, { vertexColors: true })); topf.add(e); bewegt.push(function () { e.scale.set(1, 1 + Math.sin(uhr * 1.1) * 0.02, 1); }); })();
    /* Blasen: wenige, ruhige; sie wachsen und platzen. Braut ein Trank, tragen manche seine Farbe */
    var bg = new T.SphereGeometry(1, 18, 10), bm = new T.MeshLambertMaterial(), nB = 6, blub = new T.InstancedMesh(bg, bm, nB), M4 = new T.Matrix4(), fc = new T.Color(), bz = [], platz = [[0.14, 0.24, 0.38], [-0.56, 0.42, 0.27], [0.64, 0.46, 0.22], [0.42, -0.46, 0.3], [-0.5, -0.38, 0.23], [0.02, 0.8, 0.18]], sudF = new T.Color(F.sud), weiss = new T.Color('#ffffff'), dunkel = new T.Color('#12302c'), trNr = 0, trT = 0;
    weg.push(bg, bm); blub.frustumCulled = false; topf.add(blub); for (i = 0; i < nB; i++) { bz.push({ x: platz[i][0], z: platz[i][1], g: platz[i][2], t: R(), v: 0.07 + R() * 0.07, f: 0.18 + (i % 3) * 0.13 }); blub.setColorAt(i, fc.copy(sudF).lerp(weiss, bz[i].f)); }
    /* Flammen: drei Schichten, weich geformt */
    var fl = new T.Group(); k = new MM.Kasten(); [[-0.82, 1.24, 0.6], [-0.3, 1.5, 0.78], [0.28, 1.5, 0.7], [0.8, 1.22, 0.56]].forEach(function (p) { [['#d9622a', 1, 0], ['#f09a35', 0.7, 0.05], ['#ffe08a', 0.4, 0.1]].forEach(function (s) { var g = p[2] * s[1]; k.dreh('hell', s[0], p[0], 0.05, p[1] + s[2], [[0, 0], [0.2 * g, 0.04 * g], [0.3 * g, 0.28 * g], [0.2 * g, 0.66 * g], [0.07 * g, 1.05 * g], [0, 1.3 * g]], 7); }); }); stelle(k, fl, false); topf.add(fl);
    sudM.forEach(function (o) { o.m.color.copy(sudF).lerp(o.h < 0 ? dunkel : weiss, Math.abs(o.h)); o.m.emissive.copy(o.m.color); });
    schimmer('#ff9a40', kx, 0.55, kz + 1.6, 2.1, 0.5);
    /* Rührlöffel */
    var loef = new T.Group(); topf.add(loef); k = new MM.Kasten(); k.stab('flach', '#b98455', [0.4, 2.0, 0], [0.98, 3.5, 0], 0.09, 7); k.stab('flach', '#8f5f3a', [0.91, 3.3, 0], [1.02, 3.6, 0], 0.13, 7); k.stab('flach', '#8f2b2b', [0.86, 3.18, 0], [0.9, 3.3, 0], 0.115, 7); stelle(k, loef); loef.rotation.y = 0.9;
    /* Dampf: drei Kringel, die langsam aufsteigen und verblassen */
    var kringel = [0, 1, 2].map(function (n) { var p = [], q, w; for (q = 0; q <= 6; q++) p.push(new T.Vector3(Math.sin(q * 0.9) * 0.1, q * 0.11, 0)); for (q = 1; q <= 13; q++) { w = q / 13 * 5.6; p.push(new T.Vector3((n === 1 ? -1 : 1) * (0.24 - Math.cos(w) * (0.25 - q * 0.012)) + Math.sin(5.4) * 0.1, 0.68 + Math.sin(w) * (0.25 - q * 0.012), 0)); } var g = new T.TubeGeometry(new T.CatmullRomCurve3(p), 34, 0.062, 6, false), mm = new T.MeshBasicMaterial({ color: '#c9f2d6', transparent: true, opacity: 0, depthWrite: false }), e = new T.Mesh(g, mm); e.rotation.x = -0.99; e.renderOrder = 4; weg.push(g, mm); topf.add(e); return { e: e, m: mm, t: n / 3, x: [-0.5, 0.42, 0.02][n], z: [-0.2, 0.1, -0.6][n] }; });
    /* Rauch am Schornstein */
    var rg = new T.SphereGeometry(0.6, 12, 9), rm = new T.MeshLambertMaterial({ color: '#dfe6dc', transparent: true, opacity: 0.72, depthWrite: false }), ra = [0, 1, 2, 3].map(function (n) { var e = new T.Mesh(rg, rm); grp.add(e); return { e: e, t: n / 4 }; }); weg.push(rg, rm);
    bewegt.push(function (dt) {
      var alle = L.sp.tr || [], tr = alle.filter(function (y) { return y.s > 0; }), n = tr.length, s = L.schub > 0 ? 3 : 1, q, e;
      /* Schlieren im Sud: jeder brauende Trank zieht seine Farbe hinein, bei mehreren wechseln sie sich ruhig ab */
      trT -= dt; if (trT <= 0) { trT = 11; trNr++; } schlier.forEach(function (o, nr) { var an = n > nr; o.opacity += ((an ? 0.92 : 0) - o.opacity) * Math.min(1, dt * 0.9); if (an) { fc.set(E.TRANK[tr[(trNr + nr) % n].t].f[0]); if (o.opacity < 0.1) o.color.copy(fc); else o.color.lerp(fc, Math.min(1, dt * 0.8)); } });
      loef.rotation.y += dt * (s > 1 ? 6 : alle.length ? 0.8 : 0.3); str.rotation.y = loef.rotation.y; fl.scale.set(1, 0.94 + Math.sin(uhr * 7) * 0.06 + Math.sin(uhr * 4.3) * 0.05, 1);
      for (q = 0; q < nB; q++) { e = bz[q]; e.t += dt * e.v * s; if (e.t >= 1) { e.t -= 1; e.w = Math.random() * 6.3; blub.setColorAt(q, n && Math.random() < 0.5 ? fc.set(E.TRANK[tr[(Math.random() * n) | 0].t].f[0]) : fc.copy(sudF).lerp(weiss, e.f)); blub.instanceColor.needsUpdate = true; } var g = e.g * (e.t < 0.9 ? Math.sqrt(Math.min(1, e.t * 1.6)) : 1.06) * (e.t > 0.97 ? 0.001 : 1), dx = e.w ? Math.cos(e.w) * 0.06 : 0; M4.makeScale(g, g * 0.82, g).setPosition(e.x + dx, 2.18, e.z); blub.setMatrixAt(q, M4); } blub.instanceMatrix.needsUpdate = true;
      kringel.forEach(function (o) { o.t = (o.t + dt * 0.11 * (s > 1 ? 1.8 : 1)) % 1; o.m.opacity = 0.62 * Math.sin(o.t * PI); o.e.position.set(o.x + Math.sin(o.t * 4) * 0.1, 2.35 + o.t * 1.7, o.z); o.e.scale.setScalar(0.75 + o.t * 0.7); });
      ra.forEach(function (o) { o.t = (o.t + dt * 0.12) % 1; var g = Math.sin(Math.min(1, o.t * 1.12) * PI) * (0.6 + o.t * 0.9); o.e.scale.setScalar(Math.max(0.001, g)); o.e.position.set(1.9 + o.t * 1.1 + Math.sin(o.t * 5) * 0.2, 8.3 + o.t * 3.4, 3.7); });
    });
  }

  /* ================= Hafen: alte Häuserzeile mit Leuchtturm, Kai aus Bruchstein, Stege, Boote, zwei Inseln =================
     Stil wie das Hexenhaus: kantig, matt, satte aber ruhige Farben, Licht von hinten links, Kleinkram an den Rändern, Wege frei. */
  /* Bootsrumpf aus Planken, vorn und hinten hochgezogen */
  function rumpf(k, l, b, f, f2, y0, h, st) {
    var n = 9, ri = [[0.28, 0.8, 0], [0.76, 0.9, 0.3], [0.93, 0.97, 0.62], [1, 1, 0.88], [1.08, 1.03, 0.9], [1.08, 1.03, 1], [0.9, 0.93, 1], [0.8, 0.86, 0.46]], fa = [f, f, f, f2, f2, f2, '#7a5036'], loops = ri.map(function (r) { var p = [], j, t; for (j = 0; j <= n; j++) { t = j / n * 2 - 1; p.push([t * l / 2 * r[1], y0 + h * r[2] + (r[2] > 0.2 ? h * 0.42 * Math.pow(Math.abs(t), 3.4) : 0), b * r[0] * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t), 2.6)))]); } for (j = n - 1; j > 0; j--) p.push([p[j][0], p[j][1], -p[j][2]]); return p; });
    fa.forEach(function (c, i) { var o = [], u = loops[i], v = loops[i + 1], m = u.length, j; for (j = 0; j < m; j++) { var a = u[j], d = u[(j + 1) % m], e = v[j], g = v[(j + 1) % m]; o.push.apply(o, a.concat(d, e, d, g, e)); } netz(k, st || 'flach', o, i === 0 ? '#3f2f2c' : i === 1 ? dunkler(f, 0.82) : i === 2 ? f : c); });
    var o = [], u = loops[7], j; for (j = 1; j < n; j++) { var a = u[j], d = u[(j + 1) % u.length], e = u[(u.length - j) % u.length], g = u[(u.length - j - 1) % u.length]; o.push.apply(o, a.concat(d, e, d, g, e)); } netz(k, st || 'flach', o, '#a5774d');
    for (j = -3; j <= 3; j++) k.box(st || 'flach', '#7a5036', j * l * 0.12, y0 + h * 0.46, 0, 0.025, 0.012, b * 1.45 * Math.sqrt(1 - Math.pow(Math.abs(j / 4.2), 2.4)));
  }
  function netz(k, stoff, p, f) { var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.computeVertexNormals(); k.roh(stoff, g, f); }
  function dunkler(f, v) { var c = new T.Color(f), h = {}; c.getHSL(h, T.SRGBColorSpace); c.setHSL(h.h, h.s, h.l * v, T.SRGBColorSpace); return '#' + c.getHexString(); }
  /* Laterne am Pfahl */
  function pfahlLaterne(px, pz, h, s) { s = s || 1; k.zyl('flach', '#4a4148', px, 0, pz, 0.16, 0.11, 0.24, 7); k.zyl('flach', '#3f3a42', px, 0.2, pz, 0.055, 0.05, h, 6); k.stab('flach', '#3f3a42', [px, h, pz], [px + s * 0.34, h + 0.26, pz], 0.04, 5); k.zyl('flach', '#3a3840', px + s * 0.42, h + 0.18, pz, 0.2, 0.04, 0.16, 6); k.zyl('hell', '#ffe09a', px + s * 0.42, h - 0.12, pz, 0.12, 0.16, 0.3, 6); k.zyl('flach', '#3a3840', px + s * 0.42, h - 0.18, pz, 0.13, 0.13, 0.06, 6); schimmer('#ffc264', px + s * 0.42, h + 0.05, pz + 0.15, 1.05, 0.5); }
  /* Kiste mit Ware */
  function wareKiste(px, py, pz, d, b, t, f, art) {
    k.bei(px, py, pz, d); k.box('flach', '#6e4a34', 0, 0.02, 0, b - 0.06, 0.3, t - 0.06); [-1, 1].forEach(function (s) { [0.02, 0.19].forEach(function (y) { k.box('flach', nimm(['#b1804f', '#a57346', '#bb8b59']), 0, y, s * t / 2, b, 0.14, 0.05); k.box('flach', nimm(['#a57346', '#99683d']), s * b / 2, y, 0, 0.05, 0.14, t); }); [-1, 1].forEach(function (u) { k.box('flach', '#8a5c38', s * (b / 2 - 0.03), 0, u * (t / 2 - 0.03), 0.09, 0.38, 0.09); }); });
    var i, a; if (art === 'fisch') { k.box('flach', '#dcebf0', 0, 0.3, 0, b - 0.1, 0.05, t - 0.1); for (i = 0; i < 7; i++) kant(k, nimm(['#eef6f8', '#c9dfe6']), (R() - 0.5) * (b - 0.2), 0.35, (R() - 0.5) * (t - 0.2), 0.08, 0.05, 0.07, 0.4, 0); for (i = 0; i < 4; i++) { a = (i - 1.5) * b * 0.21; kant(k, nimm(f), a, 0.4, 0.02, b * 0.085, 0.06, t * 0.33, 0.1); k.form('flach', nimm(f), [[-0.09, -0.1], [0.09, -0.1], [0, 0.06]], 0.02, a, 0.41, -t * 0.36, PI / 2); k.kug('flach', '#2a2a30', a + 0.03, 0.455, t * 0.24, 0.02, 0.012, 0.02, 5); } }
    else if (art) for (i = 0; i < 12; i++) kant(k, nimm(f), ((i % 4) - 1.5) * b * 0.22 + (R() - 0.5) * 0.05, 0.36 + (i % 3 === 1 ? 0.07 : 0), ((i / 4 | 0) - 1) * t * 0.27 + (R() - 0.5) * 0.05, b * 0.13, b * 0.115, b * 0.13, 0.14, art === 'kugel' ? 1 : 0);
    k.bei();
  }
  function tauRolle(px, py, pz, g) { for (var i = 0; i < 4; i++) k.ring('flach', i % 2 ? '#c9a878' : '#b8935f', px + (R() - 0.5) * 0.04, py + 0.05 + i * 0.075, pz, 0.24 * g, 0.05 * g, PI / 2, 2 * PI, 10); }
  /* Palme: geschwungener Stamm, breite Wedel, Kokosnüsse */
  function palme(px, pz, h, lx, lz, g) {
    var i, j, a, n = 9; ranke(k, '#94694a', [[px, -0.05, pz], [px + lx * 0.18, h * 0.38, pz + lz * 0.18], [px + lx * 0.55, h * 0.74, pz + lz * 0.55], [px + lx, h, pz + lz]], 0.17 * g, 0.1 * g, 9); for (i = 1; i < 7; i++) { a = i / 7; k.zyl('flach', '#7b553b', px + lx * a * a, h * a, pz + lz * a * a, 0.165 * g - a * 0.05, 0.15 * g - a * 0.045, 0.05, 7); }
    for (i = 0; i < n; i++) { a = i / n * 2 * PI + px; var L0 = (1.35 + (i % 3) * 0.16) * g, vor = null, li = [], re = []; for (j = 0; j <= 6; j++) { var t = j / 6, r = L0 * t, y = h + 0.1 + Math.sin(t * 2.5) * 0.42 * g - t * t * 0.95 * g, b = 0.27 * g * Math.sin((t * 0.9 + 0.1) * PI) * (j % 2 ? 1.1 : 0.86), cx = px + lx + Math.cos(a) * r, cz = pz + lz + Math.sin(a) * r, nx = -Math.sin(a) * b, nz = Math.cos(a) * b, jetzt = [[cx, y, cz], [cx + nx, y - b * 0.55, cz + nz], [cx - nx, y - b * 0.55, cz - nz]]; if (vor) { li.push.apply(li, vor[0].concat(jetzt[0], vor[1], jetzt[0], jetzt[1], vor[1])); re.push.apply(re, vor[0].concat(vor[2], jetzt[0], jetzt[0], vor[2], jetzt[2])); } vor = jetzt; } netz(k, 'flach', li, ['#6ba53a', '#5c9634', '#7ab344'][i % 3]); netz(k, 'flach', re, ['#4b8530', '#437a2d', '#568f34'][i % 3]); }
    [[0.13, 0.08], [-0.1, 0.13], [0.02, -0.12]].forEach(function (q) { kant(k, '#6d4a32', px + lx + q[0], h - 0.1, pz + lz + q[1], 0.11 * g, 0.12 * g, 0.11 * g, 0.08); });
  }
  /* Dinge weit links und rechts (nur auf breiten Bildschirmen zu sehen) kommen in einen eigenen Körper: am Handy werden sie gar nicht erst gezeichnet */
  function extra(tu) { var alt = k; [-1, 1].forEach(function (s) { k = new MM.Kasten(); tu(s); stelle(k); }); k = alt; }
  /* ---------- Häuser: HZ = Vorderkante der Häuserzeile ---------- */
  var HZ = 0;
  function fenster(px, y, br, ho, an, laden, kasten) {   /* kasten: 1, 2 = Blumen, 3 = Tannengrün mit Schnee */
    var a;
    k.box('flach', F.creme, px, y - 0.08, HZ + 0.02, br + 0.2, ho + 0.18, 0.1); k.box(an ? 'hell' : 'flach', an ? '#f0bb58' : '#41606e', px, y, HZ + 0.06, br, ho, 0.05); k.box(an ? 'hell' : 'flach', an ? '#ffdf94' : '#6d909d', px - br * 0.24, y + ho * 0.52, HZ + 0.075, br * 0.4, ho * 0.42, 0.04); k.box('flach', F.creme, px, y, HZ + 0.1, 0.06, ho, 0.05); k.box('flach', F.creme, px, y + ho * 0.5, HZ + 0.1, br, 0.06, 0.05); k.box('flach', kasten === 3 || F.schnee ? '#eef3fa' : '#d6c7a2', px, y - 0.16, HZ + 0.12, br + 0.34, 0.1, 0.26);
    if (laden) [-1, 1].forEach(function (s) { var lx = px + s * (br / 2 + 0.29); k.box('flach', laden, lx, y - 0.05, HZ + 0.05, 0.36, ho + 0.1, 0.09); [0.2, 0.5, 0.8].forEach(function (v) { k.box('flach', dunkler(laden, 0.78), lx, y + ho * v - 0.04, HZ + 0.1, 0.27, 0.06, 0.02); }); });
    if (kasten) { k.box('flach', '#7a4a35', px, y - 0.4, HZ + 0.24, br + 0.26, 0.24, 0.28); for (var q = 0; q < 6; q++) { a = px + (q - 2.5) * (br + 0.1) / 5.4; kant(k, nimm(kasten === 3 ? ['#2f6b48', '#3a7f57', '#275c3e'] : ['#5f9c3a', '#4e8a33', '#72ad46']), a, y - 0.13, HZ + 0.28, 0.15, 0.13, 0.13, 0.3, 0); if (kasten === 3 ? q % 2 : q % 2 === kasten % 2) kant(k, kasten === 3 ? nimm(['#b8403c', '#eef3fa', '#eef3fa']) : nimm(['#c9524e', '#e3a63e', '#efe4c8', '#b0587e']), a + 0.02, y - 0.02, HZ + 0.36, 0.085, 0.075, 0.08, 0.2, 0); } }
  }
  function tuer(px, br, ho, f, bogen) { k.box('flach', '#8d857b', px, 0, HZ + 0.12, br + 0.5, 0.13, 0.5); k.box('flach', F.creme, px, 0.1, HZ + 0.02, br + 0.26, ho + 0.12, 0.12); k.box('flach', f, px, 0.12, HZ + 0.07, br, ho, 0.08); [-0.25, 0.25].forEach(function (s) { k.box('flach', dunkler(f, 0.8), px + s * br, 0.3, HZ + 0.12, br * 0.34, ho * 0.32, 0.03); k.box('hell', '#f0bb58', px + s * br, 0.12 + ho * 0.55, HZ + 0.12, br * 0.32, ho * 0.32, 0.03); }); k.kug('flach', F.gold, px + br * 0.36, 0.12 + ho * 0.46, HZ + 0.16, 0.05, 0.05, 0.05, 6); if (bogen) k.box('flach', bogen, px, ho + 0.2, HZ + 0.2, br + 0.5, 0.12, 0.44, 0, 0.3); }
  function wandLaterne(px, y) { k.stab('flach', F.eisen, [px, y + 0.3, HZ], [px, y + 0.38, HZ + 0.36], 0.03, 4); k.zyl('flach', '#3a3840', px, y + 0.14, HZ + 0.4, 0.17, 0.04, 0.14, 6); k.zyl('hell', '#ffe09a', px, y - 0.12, HZ + 0.4, 0.1, 0.13, 0.26, 6); schimmer('#ffc264', px, y, HZ + 0.6, 1.0, 0.52); }
  function markise(px, y, br, f0, f1) { var n = Math.max(4, Math.round(br / 0.38)), d = br / n, q, a; for (q = 0; q < n; q++) { a = px - br / 2 + (q + 0.5) * d; k.box('flach', q % 2 ? f0 : f1, a, y, HZ + 0.52, d, 0.07, 1.08, 0, 0.42); k.form('flach', q % 2 ? f0 : f1, [[-d / 2, 0], [d / 2, 0], [d * 0.36, -0.2], [0, -0.27], [-d * 0.36, -0.2]], 0.03, a, y - 0.18, HZ + 0.99); } k.box('flach', '#5d312b', px, y + 0.25, HZ + 0.04, br + 0.1, 0.12, 0.12); }
  function haus(o) {
    var a, b, hb = o.w / 2, sx = hb + 0.32, al = Math.atan2(o.g, hb), sl = sx / Math.cos(al), q, s, r, top = o.e + o.g, dw = dunkler(o.f, 0.8), p = o.stufen ? (function () { var v = [[-hb, 0], [hb, 0], [hb, o.e + 0.25]], n = 4, i; for (i = 1; i <= n; i++) { v.push([hb - (i - 1) * hb / (n + 0.6) - (i > 1 ? 0 : 0), o.e + 0.25 + (i - 1) * o.g / n + (i > 1 ? 0 : 0)]); v.push([hb - i * hb / (n + 0.6), o.e + 0.25 + (i - 1) * o.g / n]); v.push([hb - i * hb / (n + 0.6), o.e + 0.25 + i * o.g / n]); } for (i = v.length - 1; i > 1; i--) v.push([-v[i][0], v[i][1]]); return v; })() : [[-hb, 0], [hb, 0], [hb, o.e], [0, top], [-hb, o.e]];
    k.form('flach', o.f, p, 0.3, o.x, 0, HZ - 0.3); k.box('flach', dw, o.x, 0, HZ - 2.4, o.w - 0.04, o.e, 4.3);
    /* einzelne Steine bzw. Putzflecken */
    for (q = 0; q < (o.stein ? 26 : 9); q++) { a = (R() - 0.5) * (o.w - 0.6); b = 0.7 + R() * (o.e - 0.2); k.box('flach', o.stein ? nimm([dunkler(o.f, 0.86), dunkler(o.f, 1.12), dunkler(o.f, 0.94)]) : dunkler(o.f, 0.94), o.x + a, b, HZ + 0.004, o.stein ? 0.34 : 0.3 + R() * 0.6, o.stein ? 0.15 : 0.2 + R() * 0.3, 0.02); }
    /* Sockel */
    for (a = -hb; a < hb - 0.05; a += b) { b = Math.min(hb - a, 0.5 + R() * 0.4); k.box('flach', nimm(['#8d857b', '#7f776f', '#999084']), o.x + a + b / 2, 0, HZ + 0.02, b - 0.04, 0.5 + R() * 0.08, 0.14); }
    if (o.fach) { [-hb + 0.11, -hb * 0.34, hb * 0.34, hb - 0.11].forEach(function (u) { k.box('flach', F.holz, o.x + u, 0.5, HZ + 0.03, 0.2, o.e - 0.5, 0.1); }); [0.5, o.e * 0.5, o.e - 0.1].forEach(function (y) { k.box('flach', F.holz, o.x, y, HZ + 0.04, o.w, 0.2, 0.1); }); [-1, 1].forEach(function (s) { k.stab('flach', F.holz, [o.x + s * hb * 0.9, o.e * 0.54, HZ + 0.03], [o.x + s * hb * 0.42, o.e * 0.95, HZ + 0.03], 0.08, 4); k.stab('flach', F.holz, [o.x + s * hb * 0.5, o.e + 0.1, HZ + 0.03], [o.x, top - 0.55, HZ + 0.03], 0.08, 4); }); k.box('flach', F.holz, o.x, o.e, HZ + 0.03, 0.18, o.g - 0.3, 0.1); }
    /* Dach: zwei Flächen mit einzelnen Schindeln */
    [-1, 1].forEach(function (s) { var dz = 4.9, mz = HZ - 2.3 + (o.stufen ? -0.2 : 0), cx = o.x + s * sx / 2, cy = top - Math.tan(al) * sx / 2; k.box('flach', dunkler(o.d[0], 0.7), cx, cy - 0.05, mz, sl, 0.12, dz, 0, 0, 0, -s * al);
      var n1 = Math.max(3, Math.round(sl / 0.62)), n2 = 6, u, v; for (u = 0; u < n1; u++) for (v = 0; v < n2; v++) { var d = (u + 0.5) / n1 * sl; k.box('flach', nimm(o.d), o.x + s * Math.cos(al) * d, top - Math.sin(al) * d + 0.03 + R() * 0.03, mz + dz * ((v + 0.5) / n2 - 0.5) + (u % 2 ? 0.16 : -0.1), sl / n1 + 0.1, 0.1, dz / n2 + 0.02 - R() * 0.05, 0, (R() - 0.5) * 0.07, (R() - 0.5) * 0.06, -s * (al - 0.07)); }
      if (!o.stufen) k.form('flach', o.leiste, s < 0 ? [[-sx, o.e - Math.tan(al) * 0.32 - 0.1], [0, top - 0.06], [0, top + 0.3], [-sx, o.e - Math.tan(al) * 0.32 + 0.24]] : [[sx, o.e - Math.tan(al) * 0.32 - 0.1], [sx, o.e - Math.tan(al) * 0.32 + 0.24], [0, top + 0.3], [0, top - 0.06]], 0.24, o.x, 0, HZ + 0.02); });
    k.box('flach', dunkler(o.d[0], 0.85), o.x, top + 0.04, HZ - 2.3, 0.26, 0.16, 4.9 - (o.stufen ? 0.3 : 0));
    if (o.stufen) { var hs = hb / 4.6; for (q = 0; q < 4; q++) [-1, 1].forEach(function (s) { k.box('flach', '#d6c7a2', o.x + s * (hb - (q + 0.5) * hs), o.e + 0.25 + q * o.g / 4, HZ - 0.13, hs + 0.1, 0.1, 0.46); }); k.box('flach', '#d6c7a2', o.x, top + 0.25, HZ - 0.13, hb * 0.26 + 0.12, 0.1, 0.46); }
    if (o.schnee) { [-1, 1].forEach(function (s) { if (o.stufen) return; for (q = 0; q < 9; q++) { var u = (q + 0.5) / 9 * sx; kant(k, nimm(['#eef3fa', '#e4ebf5', '#f4f7fb']), o.x + s * u, top + 0.3 - Math.tan(al) * u, HZ + 0.12, sx / 13, 0.13 + R() * 0.05, 0.26, 0.2, 1); if (R() < 0.75) k.zyl('flach', '#dfeaf6', o.x + s * (u + 0.05), top - 0.12 - Math.tan(al) * u - 0.24, HZ + 0.27, 0.01, 0.04, 0.2 + R() * 0.16, 5); } }); kant(k, '#f2f6fb', o.x, top + (o.stufen ? 0.38 : 0.34), HZ - (o.stufen ? 0.13 : 0), o.stufen ? hb * 0.17 : 0.34, 0.13, 0.32, 0.1, 1); if (o.stufen) for (q = 0; q < 4; q++) [-1, 1].forEach(function (s) { kant(k, '#eef3fa', o.x + s * (hb - (q + 0.5) * hb / 4.6), o.e + 0.4 + q * o.g / 4, HZ - 0.11, hb / 8.2, 0.1, 0.27, 0.16, 1); }); }
    if (o.kamin) { r = o.x + o.kamin; b = top - Math.tan(al) * Math.abs(o.kamin); k.box('flach', '#8a5a4c', r, b - 0.4, HZ - 2.7, 0.66, 1.75, 0.66); for (q = 0; q < 5; q++) k.box('flach', nimm(['#9c6a59', '#7b4e42']), r + (R() - 0.5) * 0.3, b + q * 0.26, HZ - 2.36, 0.26, 0.14, 0.03); k.box('flach', o.schnee ? '#e9eff8' : '#6f6761', r, b + 1.32, HZ - 2.7, 0.84, 0.14, 0.84); if (o.rauch) rauch(r, b + 1.5, HZ - 2.7, 0.8); }
  }
  /* Rauchwölkchen */
  function rauch(px, y, pz, s) { var g0 = new T.SphereGeometry(0.6 * s, 12, 9), m0 = new T.MeshLambertMaterial({ color: '#e6e6e0', transparent: true, opacity: 0.66, depthWrite: false }), l = [0, 1, 2].map(function (n) { var e = new T.Mesh(g0, m0); grp.add(e); return { e: e, t: n / 3 }; }); weg.push(g0, m0); bewegt.push(function (dt) { l.forEach(function (o) { o.t = (o.t + dt * 0.1) % 1; o.e.scale.setScalar(Math.max(0.001, Math.sin(Math.min(1, o.t * 1.12) * PI) * (0.6 + o.t * 0.9))); o.e.position.set(px + o.t * 1.0 + Math.sin(o.t * 5) * 0.15, y + o.t * 2.6, pz); }); }); }
  function hafen() {
    F = { holz: '#6e3b33', creme: '#efe4c8', rot: '#8f2b2b', gold: '#d9a03f', blau: '#2f6577', eisen: '#3f3a42', rasen: '#4c8f2f' }; R = zufall(21); k = new MM.Kasten();
    var i, j, a, b, m, x, t, g, e, WY = -0.36, KZ = V + 4, MX = 6; licht('#fff3df', '#3f8aa3'); fern('#3f8aa3', -0.8);

    /* ---------- Wasser: tiefes Blaugrün mit ruhigen Wellenlinien ---------- */
    m = malen(10, 10, 60); x = m.x; x.fillStyle = '#4796ae'; x.fillRect(0, 0, 10, 10);
    for (i = 0; i < 46; i++) { a = R() * 10; b = R() * 10; g = 0.8 + R() * 1.2; [[0, 0], [10, 0], [-10, 0], [0, 10], [0, -10]].forEach(function (o) { hof(x, a + o[0], b + o[1], g, i % 2 ? 'rgba(104,186,198,.34)' : 'rgba(38,112,140,.34)', 0.5); }); }
    x.lineCap = 'round'; for (i = 0; i < 30; i++) { a = R() * 10; b = 0.3 + R() * 9.4; g = 0.35 + R() * 0.75; x.lineWidth = 0.04 + R() * 0.025; x.strokeStyle = i % 3 ? 'rgba(206,238,238,.36)' : 'rgba(28,92,120,.34)'; [0, 10, -10].forEach(function (o) { x.beginPath(); x.moveTo(a + o, b); x.quadraticCurveTo(a + o + g * 0.25, b - 0.12, a + o + g * 0.5, b); x.quadraticCurveTo(a + o + g * 0.75, b + 0.1, a + o + g, b - 0.02); x.stroke(); }); }
    var wt = tex(m.c); g = new T.PlaneGeometry(120, 100); e = new T.Mesh(g, new T.MeshLambertMaterial({ map: wt })); wt.wrapS = wt.wrapT = T.RepeatWrapping; wt.repeat.set(12, 10); weg.push(g, e.material); e.rotation.x = -PI / 2; e.position.set(W / 2, WY, KZ + 50); e.receiveShadow = true; grp.add(e); bewegt.push(function () { wt.offset.x = uhr * 0.005; wt.offset.y = Math.sin(uhr * 0.4) * 0.01; });

    /* ---------- Kai: Bruchstein aus echten Vielecken, Windrose, Moos, Lichtinseln ---------- */
    function kaiStueck(x0, br, px, gr) {
      var z0 = -0.4, h0 = KZ - z0, q; m = malen(br, h0, px); x = m.x; x.fillStyle = '#726a64'; x.fillRect(0, 0, br, h0); pflaster(x, br, h0, gr, ['#a89f93', '#9b9289', '#b3a897', '#a1988e', '#b7ac99', '#958d85'], 0.13);
      x.save(); x.translate(-x0, -z0);
      for (q = 0; q < br * 2.4; q++) { a = x0 + R() * br; b = R() * KZ; fleck(x, 'rgba(110,136,70,' + (0.2 + R() * 0.25) + ')', a, b, 0.05 + R() * 0.12, 0.03 + R() * 0.05); }
      rand(x, x0, z0, x0 + br, 1.7, 'o', 'rgba(60,44,44,.5)'); hof(x, 6, 3, 5.2, 'rgba(255,214,150,.22)', 0.7);
      if (br > 20) { [[2.0, 1.1, 1.9], [6.3, 1.1, 1.9], [0.8, 6.2, 1.9], [11.2, 6.2, 1.9]].forEach(function (p) { hof(x, p[0], p[1], p[2], 'rgba(255,186,98,.36)', 0.8); });
        /* Windrose im Pflaster */
        x.save(); x.translate(MX, 2.75); x.scale(1, 0.98); fleck(x, 'rgba(70,58,54,.4)', 0.04, 0.06, 1.92, 1.92); fleck(x, '#8c8379', 0, 0, 1.86, 1.86); fleck(x, '#cdbd9c', 0, 0, 1.74, 1.74); fleck(x, '#3d6b78', 0, 0, 1.5, 1.5); fleck(x, '#477a87', 0, 0, 1.4, 1.4);
        for (q = 0; q < 24; q++) { x.save(); x.rotate(q / 24 * 2 * PI); x.fillStyle = '#8c8379'; x.fillRect(-0.025, -1.74, 0.05, 0.24); x.restore(); }
        for (q = 0; q < 16; q++) { var gross = q % 4 === 0, mitt = q % 2 === 0, l0 = gross ? 1.42 : mitt ? 1.02 : 0.62, b0 = gross ? 0.26 : 0.2; if (q % 2 && !gross) { x.save(); x.rotate(q / 16 * 2 * PI); fleck(x, '#cdbd9c', 0, -1.16, 0.06, 0.06); x.restore(); } }
        [[45, 0.98, 0.24, '#d9c79f', '#b3a07a'], [0, 1.4, 0.28, '#efe4c8', '#9d3a33']].forEach(function (s) { for (q = 0; q < 4; q++) { x.save(); x.rotate((s[0] + q * 90) * PI / 180); fleckF(x, s[3], [[0, -s[1]], [-s[2], -s[2]], [0, 0]]); fleckF(x, s[4], [[0, -s[1]], [s[2], -s[2]], [0, 0]]); x.restore(); } }); fleck(x, '#d9a03f', 0, 0, 0.17, 0.17); fleck(x, '#f2d58a', -0.03, -0.03, 0.09, 0.09); x.restore();
      }
      /* Randsteine am Wasser */
      for (a = x0; a < x0 + br; a += b) { b = 1.0 + R() * 0.6; x.fillStyle = '#5f5852'; x.fillRect(a, KZ - 0.5, b, 0.5); x.fillStyle = nimm(['#c0b6a4', '#b4aa99', '#cac0ae']); x.beginPath(); x.roundRect(a + 0.03, KZ - 0.46, b - 0.06, 0.45, 0.05); x.fill(); x.fillStyle = 'rgba(255,248,226,.35)'; x.fillRect(a + 0.07, KZ - 0.44, b - 0.14, 0.05); }
      x.restore(); flaeche(m.c, x0, z0, br, h0, 0);
    }
    kaiStueck(-5, 22, 93, 0.86); kaiStueck(-17, 12, 60, 0.95); kaiStueck(17, 13, 60, 0.95);
    m = malen(8, 8, 8); m.x.fillStyle = F.rasen; m.x.fillRect(0, 0, 8, 8); flaeche(m.c, -18, -17, 50, 16.7, -0.01);
    /* Kaimauer zum Wasser: Steine mit nassem Fuß */
    for (a = -17; a < 30; a += b) { b = 0.9 + R() * 0.7; k.box('flach', nimm(['#8a8279', '#7d766e', '#958c81', '#847b72']), a + b / 2, -1.1, KZ - 0.2, b - 0.04, 1.08, 0.42 + R() * 0.05); k.box('flach', '#4c5a4a', a + b / 2, -1.1, KZ + 0.03, b, 0.82, 0.05); } k.box('flach', '#4b4540', W / 2, -1.2, KZ - 0.3, 47, 1.1, 0.4);

    /* ---------- Stege aus dem Plan: einzelne Planken mit Maserung, Nägeln und schiefen Enden ---------- */
    var plan = L.art.plan; function land(c, r) { var z = plan[r] && plan[r][c]; return r >= 4 && r <= 20 && z && z !== '#' && z !== ' ' && z !== '~'; }
    m = malen(W, 17, 116); x = m.x; var toene = ['#b98d62', '#ad8056', '#c4986c', '#b3875c', '#a87a51', '#be9267'];
    function planke(x0, z0, x1, z1) {   /* längs = lange Seite */
      var br = x1 - x0, ho = z1 - z0, lang = br > ho, q, a, b; x.fillStyle = nimm(toene); x.fillRect(x0, z0, br, ho); x.fillStyle = 'rgba(255,236,204,.26)'; if (lang) x.fillRect(x0, z0, br, 0.035); else x.fillRect(x0, z0, 0.035, ho); x.fillStyle = 'rgba(74,42,26,.24)'; if (lang) x.fillRect(x0, z1 - 0.05, br, 0.05); else x.fillRect(x1 - 0.05, z0, 0.05, ho);
      x.strokeStyle = 'rgba(112,72,42,.26)'; x.lineWidth = 0.02; for (q = 0; q < 2; q++) { var v = 0.3 + q * 0.32 + (R() - 0.5) * 0.12, s0 = R() * 0.4, s1 = s0 + 0.3 + R() * 0.3; x.beginPath(); if (lang) { x.moveTo(x0 + br * s0, z0 + ho * v); x.quadraticCurveTo(x0 + br * (s0 + s1) / 2, z0 + ho * v + (R() - 0.5) * 0.06, x0 + br * s1, z0 + ho * v); } else { x.moveTo(x0 + br * v, z0 + ho * s0); x.quadraticCurveTo(x0 + br * v + (R() - 0.5) * 0.06, z0 + ho * (s0 + s1) / 2, x0 + br * v, z0 + ho * s1); } x.stroke(); }
      if (R() < 0.12) { a = x0 + br * (0.25 + R() * 0.5); b = z0 + ho * (0.3 + R() * 0.4); fleck(x, 'rgba(110,66,38,.5)', a, b, 0.055, 0.045); fleck(x, 'rgba(76,42,26,.5)', a, b, 0.026, 0.022); }
      (lang ? [[x0 + 0.1, z0 + ho * 0.3], [x0 + 0.1, z0 + ho * 0.7], [x1 - 0.1, z0 + ho * 0.3], [x1 - 0.1, z0 + ho * 0.7]] : [[x0 + br * 0.3, z0 + 0.09], [x0 + br * 0.7, z0 + 0.09], [x0 + br * 0.3, z1 - 0.09], [x0 + br * 0.7, z1 - 0.09]]).forEach(function (p) { fleck(x, 'rgba(66,42,34,.62)', p[0], p[1], 0.022, 0.022); });
    }
    for (b = 0; b < 17; b += g) { g = 0.29 + R() * 0.1; planke(5 + 0.02 + R() * 0.05, b + 0.02, 7 - 0.02 - R() * 0.05, Math.min(17, b + g) - 0.015); }
    for (j = 4; j <= 20; j++) for (i = 0; i < W; i++) if (land(i, j) && i !== 5 && i !== 6) for (a = 0; a < 3; a++) { var x0 = i + a / 3, oben = !land(i, j - 1), unten = !land(i, j + 1); planke(x0 + 0.015, j - 4 + (oben ? 0.02 + R() * 0.05 : 0), x0 + 0.322, j - 3 - (unten ? 0.02 + R() * 0.05 : 0.02)); }
    hof(x, 6, 8, 4.5, 'rgba(255,232,190,.10)', 2); e = boden(m.c, 0, KZ, W, 17, 0.006); e.material.transparent = true; e.material.alphaTest = 0.5;
    /* weicher Schatten und Gischt rund um die Stege, liegt auf dem Wasser */
    m = malen(W + 4, 21, 40); x = m.x; x.translate(2, 2); x.lineCap = 'round'; for (j = 4; j <= 20; j++) for (i = 0; i < W; i++) if (land(i, j)) { b = j - 4; if (!land(i, j + 1)) { rand(x, i, b + 1, i + 1, b + 1.75, 'o', 'rgba(16,58,80,.5)'); x.strokeStyle = 'rgba(226,246,244,.62)'; x.lineWidth = 0.05; x.beginPath(); x.moveTo(i + 0.05 + R() * 0.2, b + 1.42); x.quadraticCurveTo(i + 0.5, b + 1.5 + R() * 0.08, i + 0.95 - R() * 0.3, b + 1.42); x.stroke(); } if (!land(i - 1, j)) rand(x, i - 0.4, b, i, b + 1.1, 'r', 'rgba(16,58,80,.36)'); if (!land(i + 1, j)) rand(x, i + 1, b, i + 1.55, b + 1.1, 'l', 'rgba(16,58,80,.44)'); }
    e = flaeche(m.c, -2, KZ - 2, W + 4, 21, WY + 0.012); e.material.transparent = true; e.material.depthWrite = false; e.renderOrder = 1;

    function pfosten(px, pz) { k.zyl('flach', '#6b4a37', px, -1.0, pz, 0.15, 0.135, 1.36, 7); k.zyl('flach', '#a27b58', px, 0.36, pz, 0.135, 0.12, 0.03, 7); k.ring('flach', '#d2b583', px, 0.17, pz, 0.145, 0.032, PI / 2, 2 * PI, 8); k.ring('flach', '#c0a06c', px, 0.235, pz, 0.143, 0.03, PI / 2, 2 * PI, 8); }
    function tau(p0, p1) { ranke(k, '#c9a878', [p0, [(p0[0] * 3 + p1[0]) / 4, p0[1] - 0.12, (p0[2] * 3 + p1[2]) / 4], [(p0[0] + p1[0]) / 2, p0[1] - 0.17, (p0[2] + p1[2]) / 2], [(p0[0] + p1[0] * 3) / 4, p0[1] - 0.12, (p0[2] + p1[2] * 3) / 4], p1], 0.03, 0.03, 10); }
    for (j = 4; j <= 20; j++) for (i = 0; i < W; i++) if (land(i, j)) { b = V + j; k.box('flach', '#5d3d2b', i + 0.5, -0.2, b + 0.5, 1.0, 0.195, 1.0); if (!land(i, j + 1)) { k.box('flach', nimm(['#8a5c3c', '#7d5236', '#946441']), i + 0.5, -0.25, b + 0.97, 0.99, 0.24, 0.08); k.box('flach', '#4b3224', i + 0.5, -0.5, b + 0.9, 1.0, 0.24, 0.06); } if (!land(i + 1, j)) k.box('flach', nimm(['#7d5236', '#724a31']), i + 0.97, -0.25, b + 0.5, 0.08, 0.24, 0.99); if (!land(i - 1, j)) k.box('flach', nimm(['#8a5c3c', '#7d5236']), i + 0.03, -0.25, b + 0.5, 0.08, 0.24, 0.99); }
    var ecken = []; for (j = 5; j <= 21; j++) for (i = 0; i <= W; i++) { var n4 = [land(i - 1, j - 1), land(i, j - 1), land(i - 1, j), land(i, j)], su = n4.filter(Boolean).length; if (su === 1) { a = n4[0] || n4[2] ? -0.04 : 0.04; b = n4[0] || n4[1] ? -0.02 : 0.02; pfosten(i + a, V + j + b); ecken.push([i, j]); } }
    /* Geländer aus Tau an der Vorderkante der Seitenstege */
    [[1, 10], [7, 12], [1, 16], [7, 18], [7, 21]].forEach(function (p) { var l0 = p[0] === 1 ? 1 : 7, l1 = p[0] === 1 ? 5 : 11, mi = (l0 + l1) / 2, zz = V + p[1] - 0.02; pfosten(mi, zz); tau([l0 + (l0 === 1 ? 0.04 : 0.2), 0.24, zz], [mi, 0.24, zz]); tau([mi, 0.24, zz], [l1 - (l0 === 1 ? 0.2 : 0.04), 0.24, zz]); });

    /* ---------- Häuserzeile: Giebel an Giebel, jedes Haus anders ---------- */
    HZ = 0.3;
    var ziegel = ['#8f3a33', '#7d2f2d', '#a24a36', '#6e2c2c', '#b0683a'], schiefer = ['#4f5a66', '#5b6773', '#454f5a', '#667380'], moos = ['#8a5a3a', '#7a4d33', '#9b6a44', '#6d6a3c'];
    haus({ x: 1.9, w: 3.9, e: 4.1, g: 2.5, f: '#a65a47', stein: 1, stufen: 1, d: schiefer, kamin: 1.1, rauch: 1 });
    haus({ x: 6.2, w: 4.3, e: 4.7, g: 2.5, f: '#e2d3ac', fach: 1, d: ziegel, leiste: F.holz, kamin: -1.2 });
    extra(function (s) { if (s < 0) { haus({ x: -2.45, w: 4.3, e: 4.9, g: 2.2, f: '#6f9197', d: ziegel, leiste: F.creme }); haus({ x: -7.0, w: 4.4, e: 4.2, g: 2.6, f: '#d9b06a', fach: 1, d: moos, leiste: F.holz, kamin: 1.2 }); haus({ x: -11.6, w: 4.4, e: 4.8, g: 2.4, f: '#b98a78', stein: 1, stufen: 1, d: schiefer }); } else { haus({ x: 14.5, w: 4.3, e: 4.4, g: 2.5, f: '#d9b06a', d: ziegel, leiste: F.creme, kamin: -1.1, rauch: 1 }); haus({ x: 19.0, w: 4.4, e: 4.9, g: 2.3, f: '#8fa08a', fach: 1, d: moos, leiste: F.holz }); haus({ x: 23.6, w: 4.4, e: 4.2, g: 2.6, f: '#a65a47', stein: 1, stufen: 1, d: schiefer }); } });
    /* Haus 1: Netzmacher mit Treppengiebel */
    tuer(1.0, 0.86, 1.75, '#3d6b78', '#5d312b'); fenster(2.75, 1.05, 0.9, 1.0, 1, '#3d6b78', 1); fenster(1.0, 3.0, 0.72, 0.86, 0, '#3d6b78', 0); fenster(2.8, 3.0, 0.72, 0.86, 1, '#3d6b78', 2); k.zyl('flach', F.creme, 1.9, 4.75, HZ + 0.02, 0.42, 0.42, 0.08, 12, PI / 2); k.zyl('hell', '#f0bb58', 1.9, 4.75, HZ + 0.07, 0.31, 0.31, 0.06, 12, PI / 2); k.box('flach', F.creme, 1.9, 4.44, HZ + 0.12, 0.05, 0.62, 0.05); k.box('flach', F.creme, 1.9, 4.72, HZ + 0.12, 0.62, 0.05, 0.05); wandLaterne(1.78, 1.75);
    /* Haus 2: Fischladen mit Markise und Fisch-Schild */
    tuer(7.42, 0.86, 1.75, F.rot); k.box('flach', F.creme, 5.55, 0.72, HZ + 0.02, 2.0, 1.18, 0.12); k.box('hell', '#f0bb58', 5.55, 0.8, HZ + 0.07, 1.84, 1.02, 0.06); [-0.31, 0.31].forEach(function (s) { k.box('flach', F.creme, 5.55 + s, 0.8, HZ + 0.12, 0.06, 1.02, 0.05); }); [[-0.6, '#9db4bf'], [0, '#c9745a'], [0.6, '#9db4bf']].forEach(function (p) { kant(k, p[1], 5.55 + p[0], 1.05, HZ + 0.18, 0.2, 0.1, 0.05, 0.1); k.form('flach', p[1], [[0, 0], [0.13, 0.1], [0.13, -0.1]], 0.02, 5.55 + p[0] + 0.15, 1.05, HZ + 0.17); }); markise(5.55, 2.06, 2.5, F.creme, F.rot);
    fenster(5.1, 3.05, 0.76, 0.86, 1, F.blau, 1); fenster(7.3, 3.05, 0.76, 0.86, 0, F.blau, 2); fenster(6.2, 5.15, 0.7, 0.72, 1, null, 0); wandLaterne(8.05, 1.9);
    k.stab('flach', F.eisen, [6.62, 2.92, HZ], [6.62, 2.98, HZ + 0.95], 0.035, 5); k.bei(6.62, 2.42, HZ + 0.72, 0.25, 1.05); kant(k, '#4f8797', 0, 0.12, 0, 0.42, 0.24, 0.09, 0.06); k.form('flach', '#3d6b78', [[0, 0], [0.28, 0.24], [0.2, 0], [0.28, -0.24]], 0.06, 0.34, 0.12, -0.03); k.form('flach', '#3d6b78', [[-0.14, 0], [0.16, 0], [0.04, 0.17]], 0.05, 0, 0.32, -0.03); k.zyl('hell', '#fff6dc', -0.24, 0.14, 0.09, 0.06, 0.06, 0.02, 8, PI / 2); k.zyl('hell', '#22222a', -0.25, 0.14, 0.1, 0.028, 0.028, 0.02, 6, PI / 2); k.bei();
    /* übrige Häuser */
    extra(function (s) { [[-2.45, 0], [-7.0, 1], [-11.6, 0], [14.5, 1], [19.0, 0], [23.6, 1]].forEach(function (p, n) { if (p[0] * s < 0) return; var a, la = [F.creme, F.rot, '#3d6b78', '#4a6b45', F.creme, '#3d6b78'][n]; tuer(p[0] + (p[1] ? -0.95 : 0.95), 0.86, 1.7, [F.rot, '#3d6b78', '#4a6b45', F.rot, '#3d6b78', F.rot][n], '#5d312b'); fenster(p[0] + (p[1] ? 0.85 : -0.85), 1.0, 1.0, 1.0, n % 2, la, 1); fenster(p[0] - 0.95, 2.95, 0.74, 0.86, 1, la, 0); fenster(p[0] + 0.95, 2.95, 0.74, 0.86, 0, la, 2); if (n !== 2 && n !== 5) fenster(p[0], 4.85, 0.62, 0.66, 1, null, 0); }); });

    /* ---------- Leuchtturm auf Felsen ---------- */
    (function () {
      var lx = 10.45, lz = -0.95, q; for (q = 0; q < 15; q++) { a = q / 15 * 2 * PI; b = 0.34 + R() * 0.24; kant(k, nimm(['#8d857b', '#7f776f', '#999084', '#6f6862']), lx + Math.cos(a) * 1.42, 0.16, lz + Math.sin(a) * 1.3, b, b * 0.8, b * 0.9, 0.3, 0); }
      k.zyl('flach', '#8d857b', lx, 0, lz, 1.42, 1.3, 0.62, 14); var y = 0.6; for (q = 0; q < 5; q++) { var r0 = 1.14 - q * 0.082, r1 = 1.14 - (q + 1) * 0.082; k.zyl('flach', q % 2 ? '#efe4c8' : '#a23a32', lx, y, lz, r0, r1, 1.22, 14); y += 1.22; }
      k.zyl('flach', '#5d312b', lx, y - 0.06, lz, 0.8, 1.02, 0.2, 14); k.zyl('flach', '#7a453b', lx, y + 0.14, lz, 1.06, 1.06, 0.09, 14); for (q = 0; q < 14; q++) { a = q / 14 * 2 * PI; k.stab('flach', F.eisen, [lx + Math.cos(a) * 0.98, y + 0.2, lz + Math.sin(a) * 0.98], [lx + Math.cos(a) * 0.98, y + 0.66, lz + Math.sin(a) * 0.98], 0.022, 4); } k.ring('flach', F.eisen, lx, y + 0.66, lz, 0.98, 0.03, PI / 2, 2 * PI, 14);
      k.zyl('hell', '#ffe7a6', lx, y + 0.22, lz, 0.52, 0.52, 0.92, 10); k.zyl('hell', '#fffbe6', lx, y + 0.36, lz, 0.54, 0.54, 0.34, 10); for (q = 0; q < 6; q++) { a = q / 6 * 2 * PI + 0.3; k.stab('flach', F.eisen, [lx + Math.cos(a) * 0.56, y + 0.22, lz + Math.sin(a) * 0.56], [lx + Math.cos(a) * 0.56, y + 1.14, lz + Math.sin(a) * 0.56], 0.035, 4); }
      k.zyl('flach', '#a23a32', lx, y + 1.12, lz, 0.86, 0.12, 0.66, 12); k.zyl('flach', '#7d2f2d', lx, y + 1.08, lz, 0.88, 0.88, 0.08, 12); k.kug('flach', F.gold, lx, y + 1.86, lz, 0.13, 0.13, 0.13, 8); schimmer('#ffdf90', lx, y + 0.8, lz + 0.7, 2.6, 0.62);
      k.box('flach', F.creme, lx, 0.62, lz + 1.02, 0.94, 1.36, 0.24); k.box('flach', '#3d6b78', lx, 0.62, lz + 1.1, 0.7, 1.2, 0.18); k.kug('flach', F.gold, lx + 0.22, 1.2, lz + 1.22, 0.05, 0.05, 0.05, 6); [0, 1, 2].forEach(function (s) { k.box('flach', ['#a89f93', '#999084', '#8d857b'][s], lx, 0, lz + 1.5 + s * 0.22, 1.1 + s * 0.1, 0.54 - s * 0.18, 0.3); });
      [[2.75, 0.94], [5.15, 0.78]].forEach(function (p) { k.box('flach', F.creme, lx - 0.1, p[0] - 0.08, lz + p[1], 0.5, 0.8, 0.16); k.box('hell', '#f0bb58', lx - 0.1, p[0], lz + p[1] + 0.06, 0.34, 0.62, 0.1); });
    })();

    /* ---------- vor den Häusern: Kram am Rand, die Wege bleiben frei ---------- */
    fass(0.05, 0.95, 0.72, 0.2); wareKiste(4.35, 0, 0.92, 0.06, 0.8, 0.56, ['#9db4bf', '#bccad0', '#8aa5b2'], 'fisch'); wareKiste(4.4, 0, 1.52, -0.1, 0.78, 0.54, ['#c9553f', '#b54633', '#d96b4c'], 'kugel'); wareKiste(6.35, 0, 0.88, -0.05, 0.72, 0.5, ['#e3c14a', '#d8b040'], 'kugel'); tauRolle(8.62, 0, 0.75, 1.05); k.box('flach', '#a57346', 2.75, 0.34, HZ + 0.62, 1.25, 0.08, 0.36); [-0.5, 0.5].forEach(function (s) { k.box('flach', '#7a5036', 2.75 + s, 0, HZ + 0.62, 0.09, 0.36, 0.32); });
    /* Katze auf der Bank */
    k.bei(3.05, 0.42, HZ + 0.62, -0.5, 0.72); kant(k, '#4a4148', 0, 0.2, 0, 0.27, 0.2, 0.2, 0.05); kant(k, '#4a4148', 0.22, 0.34, 0.06, 0.16, 0.15, 0.15, 0.04); [-1, 1].forEach(function (s) { k.zyl('flach', '#4a4148', 0.22 + s * 0.08, 0.45, 0.05, 0.06, 0.005, 0.13, 4); k.zyl('hell', '#d8c45a', 0.22 + s * 0.06, 0.36, 0.2, 0.026, 0.026, 0.02, 6, PI / 2); }); ranke(k, '#4a4148', [[-0.22, 0.12, 0], [-0.42, 0.08, 0.1], [-0.44, 0.06, 0.28], [-0.26, 0.06, 0.36]], 0.06, 0.04, 6); k.bei();
    pfahlLaterne(0.35, 5.75, 2.1, 1); pfahlLaterne(11.65, 5.75, 2.1, -1); pfahlLaterne(-4.4, 5.6, 2.1, 1); pfahlLaterne(16.4, 5.6, 2.1, -1);
    /* links: Fässer, Fischkisten, Netz am Gestell; rechts: Boot an Land, Hummerkörbe */
    fass(0.55, 7.25, 0.86, 0.1); fass(1.35, 7.0, 0.8, 0.6); wareKiste(1.05, 0, 7.95, 0.08, 0.95, 0.62, ['#c99580', '#b77258', '#d8a48e'], 'fisch'); wareKiste(-0.75, 0, 7.55, -0.1, 1.0, 0.68, ['#9db4bf', '#8aa5b2'], 'fisch'); wareKiste(-0.7, 0.36, 7.5, 0.12, 0.9, 0.6, ['#7fa0ab', '#bccad0'], 'fisch'); tauRolle(-1.9, 0, 7.6, 1.2);
    [[-3.6, 7.0], [-2.3, 6.6]].forEach(function (p) { k.zyl('flach', '#6b4a37', p[0], 0, p[1], 0.08, 0.06, 1.8, 6); }); k.stab('flach', '#7a5036', [-3.8, 1.7, 7.06], [-2.1, 1.7, 6.54], 0.05, 5); for (i = 0; i < 9; i++) { a = i / 8; [0, 1, 2, 3].forEach(function (q) { k.stab('flach', '#b9ab86', [-3.6 + a * 1.3, 1.66 - q * 0.36, 7.0 - a * 0.4 + 0.05 + q * 0.03], [-3.6 + (a + (q % 2 ? -0.07 : 0.07)) * 1.3, 1.3 - q * 0.36, 7.0 - a * 0.4 + 0.08 + q * 0.03], 0.014, 3); }); if (i % 2) kant(k, '#c98f4a', -3.6 + a * 1.3, 0.34, 7.0 - a * 0.4 + 0.2, 0.08, 0.06, 0.07, 0.1, 0); }
    k.bei(10.9, 0.1, 7.35, 0.42, 0.62); rumpf(k, 2.9, 0.72, '#3d6b78', '#e2d3ac', 0, 0.5); [-0.55, 0.45].forEach(function (q) { k.box('flach', '#8a5c38', q, 0.36, 0, 0.26, 0.06, 1.15); }); k.stab('flach', '#c9a878', [-1.1, 0.52, 0.2], [1.2, 0.56, 0.38], 0.035, 5); k.box('flach', '#c9a878', 1.25, 0.5, 0.4, 0.4, 0.05, 0.16); k.bei();
    [0, 1, 2].forEach(function (n) { k.bei(12.9 + (n === 2 ? 0.05 : n * 0.85 - 0.4), n === 2 ? 0.36 : 0, 7.7, 0.05 * n, 1); k.box('flach', '#5c4634', 0, 0, 0, 0.74, 0.05, 0.5); [-0.33, 0, 0.33].forEach(function (s) { for (var q = 0; q < 5; q++) { var a0 = q / 5 * PI, a1 = (q + 1) / 5 * PI; k.stab('flach', '#8f6d4c', [s, 0.05 + Math.sin(a0) * 0.32, Math.cos(a0) * 0.24], [s, 0.05 + Math.sin(a1) * 0.32, Math.cos(a1) * 0.24], 0.025, 4); } }); for (var q = 0; q < 5; q++) { a = q / 4 * PI; k.stab('flach', '#b99b6b', [-0.36, 0.05 + Math.sin(a) * 0.32, Math.cos(a) * 0.24], [0.36, 0.05 + Math.sin(a) * 0.32, Math.cos(a) * 0.24], 0.016, 3); } k.bei(); });
    /* Poller */
    [-3.6, 0.6, 4.2, 7.8, 11.4, 15.2].forEach(function (p) { k.zyl('flach', F.eisen, p, 0, KZ - 0.24, 0.15, 0.11, 0.3, 8); k.zyl('flach', '#57515b', p, 0.27, KZ - 0.24, 0.18, 0.17, 0.09, 8); });

    /* ---------- Marktstand: dicke Platte, blauer Behang, Gestell mit Laternen und Wimpeln ---------- */
    var tz = V + 2.5; k.box('flach', '#5a3a2c', MX, 0, tz + 0.02, 6.2, 0.66, 0.86); for (i = 0; i < 5; i++) k.box('flach', ['#b98a5c', '#ad7d50', '#c29364', '#b38456', '#bd8e60'][i], 3 + 0.62 + i * 1.19, 0.66, tz, 1.21, 0.14, 1.1); k.box('flach', '#d4a878', MX, 0.795, tz + 0.53, 6.05, 0.02, 0.05); k.box('flach', F.blau, MX, 0.46, tz + 0.46, 6.2, 0.2, 0.08); k.box('flach', F.gold, MX, 0.43, tz + 0.5, 6.2, 0.045, 0.04); for (i = 0; i < 9; i++) { a = 3 - 0.02 + (i + 0.5) * 0.671; k.form('flach', i % 2 ? F.creme : F.blau, [[-0.33, 0], [0.33, 0], [0.25, -0.28], [0, -0.4], [-0.25, -0.28]], 0.05, a, 0.44, tz + 0.46); if (!(i % 2)) k.zyl('flach', F.gold, a, 0.2, tz + 0.53, 0.07, 0.07, 0.03, 8, PI / 2); }
    [2.82, 9.18].forEach(function (p, n) { var s = n ? -1 : 1; k.box('flach', F.holz, p, 0, tz - 0.42, 0.18, 2.85, 0.18); k.kug('flach', F.gold, p, 2.92, tz - 0.42, 0.13, 0.13, 0.13, 8); k.stab('flach', F.holz, [p, 1.95, tz - 0.42], [p + s * 0.5, 2.5, tz - 0.42], 0.06, 5); k.zyl('flach', '#3a3840', p + s * 0.62, 1.96, tz - 0.3, 0.17, 0.04, 0.14, 6); k.zyl('hell', '#ffe09a', p + s * 0.62, 1.7, tz - 0.3, 0.11, 0.14, 0.26, 6); k.zyl('flach', '#3a3840', p + s * 0.62, 1.64, tz - 0.3, 0.15, 0.15, 0.06, 6); k.stab('flach', '#3a3840', [p + s * 0.62, 2.1, tz - 0.3], [p + s * 0.62, 2.55, tz - 0.4], 0.014, 4); schimmer('#ffc264', p + s * 0.62, 1.85, tz - 0.1, 0.95, 0.5); });
    (function () { function y(v) { return 2.72 - Math.sin(v * PI) * 0.34; } var q; for (q = 0; q < 12; q++) { var u = q / 12, u2 = (q + 1) / 12; k.stab('flach', '#d2b583', [2.82 + u * 6.36, y(u), tz - 0.42], [2.82 + u2 * 6.36, y(u2), tz - 0.42], 0.018, 4); if (q) k.form('flach', [F.rot, F.creme, F.blau, F.gold][q % 4], [[-0.17, 0], [0.17, 0], [0, -0.38]], 0.015, 2.82 + u * 6.36, y(u), tz - 0.42); } })();
    wareKiste(3.4, 0.8, tz + 0.05, 0.06, 0.7, 0.6, ['#9db4bf', '#8aa5b2', '#bccad0'], 'fisch'); k.bei(8.62, 0.8, tz + 0.1, -0.2, 0.82); k.zyl('flach', '#b98235', 0, 0, 0, 0.2, 0.15, 0.08, 9); k.zyl('flach', F.gold, 0, 0.06, 0, 0.035, 0.035, 0.66, 6); k.stab('flach', F.gold, [-0.36, 0.64, 0], [0.36, 0.74, 0], 0.035, 5); [[-0.36, 0.64, 0.2], [0.36, 0.74, 0.3]].forEach(function (p) { [-0.12, 0.12].forEach(function (s) { k.stab('flach', '#c9a35c', [p[0], p[1], 0], [p[0] + s, p[2], 0], 0.012, 4); }); k.zyl('flach', F.gold, p[0], p[2] - 0.04, 0, 0.11, 0.18, 0.05, 9); }); kant(k, '#c9553f', -0.36, 0.25, 0, 0.12, 0.07, 0.1, 0.2); k.bei(); [[8.1, 0.12], [8.24, -0.08], [8.02, -0.14]].forEach(function (p) { kant(k, '#e3c14a', p[0], 0.88, tz + p[1], 0.1, 0.085, 0.085, 0.08); });

    /* ---------- Bäume hinter den Häusern ---------- */
    (function () { var kr = []; for (b = -14.5, j = 0; b < -5.6; b += 2.6, j++) for (a = -16 + (j % 2) * 1.7; a < 30; a += 3.3) kr.push([a + (R() - 0.5) * 1.1, b + (R() - 0.5) * 0.8, 2.0 + R() * 1.1]); kr.push([12.35, -3.2, 1.5], [8.75, -3.9, 1.5], [-4.75, -4.4, 1.6]); kronen(kr); })();

    stelle(k); k = new MM.Kasten();   /* Ort und Inseln getrennt: gezeichnet wird nur, was im Bild ist */
    /* ---------- Inseln: Flachwasser, Gischt, nasser Sand, Sand mit Wellen, Gras ---------- */
    function insel(ix, iz, rx, rz, gras, s0) {
      var alt = R; R = zufall(s0 * 77); var pp = [], n = 30, q, c = malen(rx * 3.3, rz * 3.7, 104), y = c.x; for (q = 0; q < n; q++) pp.push(0.95 + Math.sin(q * 0.62 + s0) * 0.04 + R() * 0.06); y.translate(rx * 1.65, rz * 1.85);
      function weg2(s) { y.beginPath(); for (var q = 0; q <= n; q++) { var v = q / n * 2 * PI, v2 = (q + 1) / n * 2 * PI, r0 = pp[q % n] * s, r1 = pp[(q + 1) % n] * s, X = Math.cos(v) * rx * r0, Y = Math.sin(v) * rz * r0, X2 = Math.cos(v2) * rx * r1, Y2 = Math.sin(v2) * rz * r1; if (!q) y.moveTo((X + X2) / 2, (Y + Y2) / 2); else y.quadraticCurveTo(X, Y, (X + X2) / 2, (Y + Y2) / 2); } y.closePath(); } function blob(s, fa) { weg2(s); y.fillStyle = fa; y.fill(); } function saum(s, fa, br, st) { weg2(s); y.setLineDash(st || []); y.lineCap = 'round'; y.strokeStyle = fa; y.lineWidth = br; y.stroke(); y.setLineDash([]); }
      for (q = 0; q < 9; q++) blob(1.52 - q * 0.05, 'rgba(126,206,202,.13)'); blob(1.16, 'rgba(168,224,214,.5)'); saum(1.3, 'rgba(232,250,246,.4)', 0.05, [1.6, 0.9, 0.6, 1.2]); saum(1.19, 'rgba(240,252,248,.75)', 0.075, [2.4, 0.5, 1.1, 0.4]); blob(1.08, '#fdf8ea'); blob(1.045, '#b98f58'); blob(1.0, '#d3b07a'); blob(0.965, '#e3c794'); y.save(); weg2(0.95); y.clip(); hof(y, -rx * 0.3, -rz * 0.35, rx * 0.9, 'rgba(255,240,206,.6)', 0.6); hof(y, rx * 0.5, rz * 0.6, rx * 0.8, 'rgba(176,128,74,.3)', 0.6);
      y.strokeStyle = 'rgba(178,134,82,.38)'; y.lineWidth = 0.035; for (q = 0; q < 34; q++) { a = (R() - 0.5) * 2 * rx; b = (R() - 0.5) * 2 * rz; g = 0.3 + R() * 0.5; y.beginPath(); y.moveTo(a, b); y.quadraticCurveTo(a + g / 2, b - 0.08, a + g, b); y.stroke(); } for (q = 0; q < 70; q++) fleck(y, q % 2 ? 'rgba(160,116,70,.45)' : 'rgba(255,248,226,.7)', (R() - 0.5) * 2 * rx, (R() - 0.5) * 2 * rz, 0.03 + R() * 0.03, 0.02 + R() * 0.02);
      if (gras) { blob(0.83, '#5b8a34'); blob(0.79, '#6cab39'); y.save(); weg2(0.78); y.clip(); hof(y, -rx * 0.2, -rz * 0.3, rx * 0.7, 'rgba(150,204,84,.6)', 0.6); hof(y, rx * 0.5, rz * 0.5, rx * 0.5, 'rgba(58,116,38,.5)', 0.6); y.lineCap = 'round'; for (q = 0; q < 60; q++) { a = (R() - 0.5) * 1.5 * rx; b = (R() - 0.5) * 1.5 * rz; y.strokeStyle = nimm(['rgba(70,128,42,.75)', 'rgba(150,202,86,.7)', 'rgba(58,112,38,.7)']); y.lineWidth = 0.04; [-0.08, 0, 0.08].forEach(function (d, n) { y.beginPath(); y.moveTo(a + d * 0.5, b); y.lineTo(a + d * 1.4, b - (n === 1 ? 0.2 : 0.14)); y.stroke(); }); if (q % 4 === 0) { t = nimm(['#f6f1dd', '#f2ca62', '#dd97b4']); for (i = 0; i < 5; i++) fleck(y, t, a + 0.2 + Math.cos(i * 1.257) * 0.055, b + Math.sin(i * 1.257) * 0.045, 0.04, 0.034); fleck(y, '#d99a2e', a + 0.2, b, 0.028, 0.024); } } y.restore(); }
      y.restore(); var pl = flaeche(c.c, ix - rx * 1.65, iz - rz * 1.85, rx * 3.3, rz * 3.7, 0.003); pl.material.transparent = true; pl.material.depthWrite = false; pl.renderOrder = 1; k.kug('matt', '#b98f58', ix, -0.33, iz, rx * 0.99, 0.31, rz * 0.98, 26); R = alt;
    }
    insel(6, V + 26.5, 4.75, 3.0, false, 3); insel(6, V + 32.7, 4.5, 2.25, true, 8);
    palme(1.95, V + 28.15, 2.5, 0.55, -0.35, 1.05); palme(2.75, V + 28.75, 1.8, -0.35, 0.2, 0.85); palme(9.55, V + 33.55, 2.3, 0.45, -0.3, 0.95);
    /* Sonnenschirm, Handtuch, Eimer, Schatzkarte, Treibholz, Muscheln */
    k.bei(9.35, 0, V + 25.4); k.zyl('flach', '#efe4c8', 0, 0, 0, 0.04, 0.035, 1.5, 6); for (i = 0; i < 8; i++) { a = i * PI / 4; var a2 = a + PI / 4; netz(k, 'flach', [0, 1.72, 0, Math.cos(a) * 0.95, 1.34, Math.sin(a) * 0.95, Math.cos(a2) * 0.95, 1.34, Math.sin(a2) * 0.95], i % 2 ? F.creme : '#a23a32'); netz(k, 'flach', [Math.cos(a) * 0.95, 1.34, Math.sin(a) * 0.95, Math.cos(a) * 0.95, 1.2, Math.sin(a) * 0.95, Math.cos(a2) * 0.95, 1.34, Math.sin(a2) * 0.95, Math.cos(a2) * 0.95, 1.34, Math.sin(a2) * 0.95, Math.cos(a) * 0.95, 1.2, Math.sin(a) * 0.95, Math.cos(a2) * 0.95, 1.2, Math.sin(a2) * 0.95], i % 2 ? '#d6c7a2' : '#7d2f2d'); } k.kug('flach', F.gold, 0, 1.75, 0, 0.08, 0.08, 0.08, 7); k.bei();
    k.box('flach', F.blau, 9.0, 0.01, V + 26.75, 0.66, 0.03, 1.15, 0, 0, 0.15); [-0.3, 0.3].forEach(function (s) { k.box('flach', F.creme, 9.0 + s * 0.15, 0.014, V + 26.75 + s, 0.67, 0.032, 0.13, 0, 0, 0.15); });
    k.stab('flach', '#a98f72', [3.6, 0.08, V + 28.75], [4.9, 0.1, V + 28.95], 0.1, 6); k.stab('flach', '#94795d', [4.4, 0.12, V + 28.9], [4.75, 0.4, V + 28.7], 0.045, 5);
    [[8.6, V + 28.5, '#c96a45'], [3.3, V + 24.7, '#d09a48'], [9.35, V + 32.0, '#c96a45'], [2.95, V + 31.6, '#e2d3ac']].forEach(function (p) { k.form('flach', p[2], sternForm(0.2, 0.09), 0.05, p[0], 0.01, p[1], -PI / 2); });
    /* Truhe, halb im Gras */
    k.bei(2.95, -0.06, V + 33.25, 0.35, 0.82); k.box('flach', '#7a4a32', 0, 0, 0, 0.95, 0.42, 0.62); k.zyl('flach', '#8f5a3a', 0, -0.05, -0.02, 0.32, 0.32, 0.95, 9, 0, PI / 2); [-0.33, 0.33].forEach(function (p) { k.box('flach', F.gold, p, 0, 0, 0.1, 0.44, 0.66); }); k.box('flach', F.gold, 0, 0.36, 0.02, 0.98, 0.07, 0.64); k.box('flach', '#f2d58a', 0, 0.26, 0.33, 0.17, 0.2, 0.05); k.bei();
    for (i = 0; i < 30; i++) { a = i * 0.87; var i2 = i % 2; b = i2 ? V + 32.7 : V + 26.5; g = 0.16 + R() * 0.24; kant(k, nimm(['#8f8d85', '#9d9b92', '#7f7d76', '#a5a298', '#86776c']), 6 + Math.cos(a) * (i2 ? 4.42 : 4.72), -0.06, b + Math.sin(a) * (i2 ? 2.2 : 2.95), g, g * 0.72, g * 0.85, 0.3, 0); }
    kronen([[9.0, V + 32.0, 0.5], [2.5, V + 32.4, 0.52], [3.1, V + 32.0, 0.36]], 0.1);

    /* ---------- Felsen mit Gischt, Bojen, Möwen ---------- */
    m = malen(4, 3, 60); x = m.x; x.translate(2, 1.5); for (i = 0; i < 6; i++) fleck(x, 'rgba(168,224,214,.13)', 0, 0, 1.5 - i * 0.12, 1.1 - i * 0.09); x.lineCap = 'round'; [[1.5, 1.08, 0.05, 0.4], [1.2, 0.84, 0.07, 0.8]].forEach(function (r) { x.lineWidth = r[2]; x.strokeStyle = 'rgba(240,252,248,' + r[3] + ')'; for (i = 0; i < 7; i++) { x.beginPath(); x.ellipse(0, 0, r[0], r[1], 0, i / 7 * 2 * PI + R() * 0.3, (i + 0.7) / 7 * 2 * PI); x.stroke(); } }); var gt = tex(m.c), gg = new T.PlaneGeometry(4, 3), gm = new T.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false }); weg.push(gg, gm); function gischt(px, pz, s) { var e = new T.Mesh(gg, gm); e.rotation.x = -PI / 2; e.position.set(px, WY + 0.014, pz); e.scale.setScalar(s); e.renderOrder = 1; grp.add(e); }
    [[-2.9, V + 13, 1], [14.6, V + 14.4, 1.1], [14.2, V + 27, 1], [-2.6, V + 28.6, 1.1], [0.9, V + 23.3, 0.5], [11.4, V + 22.7, 0.55], [-6, V + 20, 1.3], [18.5, V + 21, 1.3]].forEach(function (p) { gischt(p[0], p[1], p[2] * 1.05); [[0, 0, 0.8], [0.75, 0.25, 0.48], [-0.65, 0.3, 0.42], [0.15, 0.5, 0.36]].forEach(function (q) { g = q[2] * p[2]; kant(k, nimm(['#7f7d76', '#8f8d85', '#6f6c67', '#7b4a40']), p[0] + q[0] * p[2], WY + g * 0.15, p[1] + q[1] * p[2], g, g * 0.85, g * 0.8, 0.26, 1); }); kant(k, '#6fa03c', p[0] - 0.1 * p[2], WY + 0.62 * p[2], p[1] - 0.1 * p[2], 0.42 * p[2], 0.2 * p[2], 0.36 * p[2], 0.4, 0); });
    [[0.45, V + 9.2, 0], [11.6, V + 7.2, 1], [0.5, V + 14.2, 1], [13.6, V + 20.5, 0], [-1.6, V + 20.2, 0]].forEach(function (p) { gischt(p[0], p[1], 0.36); k.bei(p[0], WY - 0.12, p[1], 0, 0.9); k.zyl('flach', p[2] ? '#a23a32' : '#d9a03f', 0, 0, 0, 0.36, 0.26, 0.55, 9); k.zyl('flach', F.creme, 0, 0.24, 0, 0.325, 0.3, 0.13, 9); k.stab('flach', F.eisen, [0, 0.55, 0], [0, 0.95, 0], 0.035, 4); k.kug('hell', '#ffd884', 0, 1.0, 0, 0.09, 0.09, 0.09, 7); k.bei(); });
    [[1.04, V + 7.98, 0.4], [10.96, V + 15.98, -0.7], [10.96, V + 9.98, 2.4]].forEach(function (p) { k.bei(p[0], 0.38, p[1], p[2], 0.95); kant(k, '#f4efe0', 0, 0.2, 0, 0.13, 0.12, 0.22, 0.04); kant(k, '#a9b4ba', 0, 0.25, -0.05, 0.14, 0.09, 0.2, 0.04); kant(k, '#f4efe0', 0, 0.38, 0.15, 0.09, 0.09, 0.09, 0.03); k.zyl('flach', '#d9902e', 0, 0.33, 0.26, 0.03, 0.004, 0.11, 5, PI / 2); [-1, 1].forEach(function (s) { k.kug('flach', '#22222a', s * 0.055, 0.41, 0.21, 0.016, 0.016, 0.016, 5); k.stab('flach', '#d9902e', [s * 0.04, 0.09, 0], [s * 0.04, 0, 0.02], 0.014, 4); }); k.bei(); });
    /* Laternen an den Steg-Enden */
    [[1.2, 15.0 - 0.1, 1], [10.8, 17.0 - 0.1, -1], [1.2, 21.0 - 0.1, 1], [10.8, 23.0 - 0.1, -1]].forEach(function (p) { k.zyl('flach', '#6b4a37', p[0] - p[2] * 0.16, -0.6, p[1] + 0.08, 0.075, 0.06, 2.1, 6); k.stab('flach', '#6b4a37', [p[0] - p[2] * 0.16, 1.42, p[1] + 0.08], [p[0] + p[2] * 0.3, 1.5, p[1] + 0.08], 0.04, 4); k.zyl('flach', '#3a3840', p[0] + p[2] * 0.24, 1.3, p[1] + 0.08, 0.16, 0.04, 0.12, 6); k.zyl('hell', '#ffe09a', p[0] + p[2] * 0.24, 1.08, p[1] + 0.08, 0.09, 0.12, 0.22, 6); schimmer('#ffc264', p[0] + p[2] * 0.24, 1.2, p[1] + 0.3, 0.85, 0.46); });
    stelle(k);

    /* ---------- Gäste-Boote ---------- */
    var farb = [['#8f2b2b', '#e2d3ac'], ['#2f6577', '#d9a03f'], ['#4a6b45', '#e2d3ac'], ['#4a3340', '#c99a45']], boote = L.boote.map(function (o, n) {
      var g = new T.Group(), q = new MM.Kasten(), p = o.b.pirat, s2 = o.b.ab; rumpf(q, p ? 4.9 : 3.6, p ? 1.16 : 1.0, farb[n][0], farb[n][1], -0.52, 0.86); (p ? [1.2, 0, -1.2] : [0.62, -0.62]).forEach(function (s) { q.box('flach', '#8a5c38', s, 0.0, -0.06, 0.36, 0.08, 1.66); });
      if (p) { q.zyl('flach', '#6b4a37', -1.95, -0.1, -0.1, 0.1, 0.07, 3.3, 7); q.stab('flach', '#6b4a37', [-2.6, 2.75, -0.1], [-1.1, 2.75, -0.1], 0.05, 5); for (var i = 0; i < 6; i++) q.kug('flach', i % 2 ? '#e2d3ac' : '#d6c7a2', -2.5 + i * 0.25, 2.72, -0.06, 0.15, 0.12, 0.13, 7); q.form('flach', '#2a262e', [[0, 0], [0.95, 0.06], [0.88, 0.36], [0.98, 0.66], [0, 0.62]], 0.03, -1.88, 1.9, -0.06); q.bei(-1.42, 2.2, 0.0, 0, 1); q.kug('flach', '#efe4c8', 0, 0.04, 0, 0.17, 0.15, 0.04, 9); q.box('flach', '#efe4c8', 0, -0.16, 0, 0.17, 0.1, 0.05); [-0.06, 0.06].forEach(function (s) { q.kug('flach', '#2a262e', s, 0.03, 0.035, 0.042, 0.05, 0.02, 7); }); q.bei(); q.form('flach', '#a23a32', [[0, 0], [0.6, 0.16], [0, 0.32]], 0.02, -1.95, 3.0, -0.1); [-0.8, 0.6].forEach(function (s) { q.zyl('flach', '#3f3a42', s, 0.1, 1.1, 0.13, 0.15, 0.46, 8, PI / 2); }); q.zyl('flach', '#3a3840', 2.1, 0.62, 0, 0.13, 0.03, 0.1, 6); q.zyl('hell', '#ffe09a', 2.1, 0.44, 0, 0.08, 0.1, 0.18, 6); }
      else { q.zyl('flach', '#a5744d', s2 * 1.45, 0, 0, 0.05, 0.04, 1.7, 6); q.form('flach', ['#d9a03f', '#e2d3ac', '#a23a32'][n], s2 > 0 ? [[0, 0], [0.62, 0.2], [0, 0.42]] : [[0, 0], [0, 0.42], [-0.62, 0.2]], 0.02, s2 * 1.45, 1.2, 0); q.ring('flach', '#efe4c8', -s2 * 0.5, -0.02, 1.02, 0.2, 0.06, 0.2, 2 * PI, 10); [0, 2].forEach(function (u) { q.ring('flach', '#a23a32', -s2 * 0.5, -0.02, 1.025, 0.2, 0.064, 0.2, 0.7, 4); }); q.stab('flach', '#c9a878', [-1.0, 0.3, -0.72], [1.1, 0.34, -0.78], 0.035, 5); q.ring('flach', '#c9a878', -s2 * 1.25, 0.02, 0, 0.17, 0.045, PI / 2, 2 * PI, 8); }
      stelle(q, g); g.visible = false; grp.add(g); return g;
    }), M4 = new T.Matrix4();
    /* Ruderboot unter jedem Flitzer, der übers Wasser fährt */
    var rk = new MM.Kasten(); rk.bei(0, 0, 0, PI / 2, 0.62); rumpf(rk, 2.0, 0.66, '#8f2b2b', '#e2d3ac', -0.62, 0.86); rk.bei(); [-1, 1].forEach(function (s) { rk.stab('flach', '#c9a878', [s * 0.3, 0.2, 0], [s * 0.76, -0.18, 0.1], 0.03, 5); rk.kug('flach', '#e2d3ac', s * 0.79, -0.2, 0.11, 0.1, 0.03, 0.06, 6); }); var rg = rk.eins(), ru = new T.InstancedMesh(rg, mat('flach'), 16); weg.push(rg); ru.count = 0; ru.frustumCulled = false; ru.castShadow = true; grp.add(ru); var q4 = new T.Quaternion(), pv = new T.Vector3(), ev = new T.Vector3(1, 1, 1);
    bewegt.push(function () {
      var n = 0, M = L.karte; L.boote.forEach(function (o, j) { var g = boote[j]; g.visible = o.zu !== 'weg'; g.position.set(o.x, Math.sin(uhr * 1.6 + j) * 0.02, o.z); g.rotation.x = Math.sin(uhr * 1.3 + j) * 0.012; });
      L.leute.forEach(function (l) { if (n < 16 && M.zelle[M.i(Math.floor(l.x), Math.floor(l.z))] === '~') { M4.compose(pv.set(l.x, 0, l.z), q4, ev); ru.setMatrixAt(n++, M4); } }); ru.count = n; ru.instanceMatrix.needsUpdate = true;
    });
    kisteMit(10.35, V + 19.5, function (k) { k.box('flach', '#7a4a32', 0, 0, 0, 0.95, 0.45, 0.62); k.zyl('flach', '#8f5a3a', 0, 0.13, 0, 0.31, 0.31, 0.95, 10, 0, PI / 2); [-0.33, 0.33].forEach(function (p) { k.zyl('flach', '#e3b04a', p, 0.55, 0, 0.325, 0.325, 0.1, 10, 0, PI / 2); }); k.box('flach', '#e3b04a', 0, 0.4, 0, 0.98, 0.08, 0.65); k.box('flach', '#f7dc92', 0, 0.33, 0.33, 0.18, 0.2, 0.05); });
  }
  /* wo ist Kutter/Schlitten gerade? x = 1 rechts draußen … 0 am Halt … −1 links draußen */
  function fahrt() { var w = L.wagen, t; if (w.zu === 'kommt') { t = Math.min(1, w.t / 1.7); return { nr: w.nr % 2, x: Math.pow(1 - t, 2.2), da: !!L.st[0].L }; } if (w.zu === 'da') return { nr: (w.nr + 1) % 2, x: 0, da: true }; t = w.t / 1.5; return { nr: (w.nr + 1) % 2, x: -t * t, da: w.t < 1.6 }; }
  function kisteMit(x, z, bau) { var g = new T.Group(), k = new MM.Kasten(), da = 0; bau(k); stelle(k, g); g.position.set(x, 0, z); g.visible = false; grp.add(g); self.schatzOrt = { x: x, z: z }; bewegt.push(function (dt) { da += ((L.schatz ? 1 : 0) - da) * Math.min(1, dt * 9); g.visible = da > 0.05; g.scale.setScalar(Math.max(0.01, da) * 1.15); g.rotation.y = Math.sin(uhr * 2) * 0.12; }); }

  /* ================= Weihnachtsmarkt zur blauen Stunde: verschneite Häuserzeile, großer Baum, Marktbude aus Holz, Schlitten mit Rentieren ================= */
  /* Tanne: fünf Astlagen mit gezacktem Rand, oben liegt Schnee. li = [x, z, Größe, wie viel Schnee] */
  var tannGeo = null;
  function tannen(li) {
    if (!tannGeo) tannGeo = [0, 1].map(function (nr) { var q = new MM.Kasten(), r2 = zufall(17 + nr * 5), i, j, n = 11; q.zyl('flach', '#6b4a37', 0, -0.1, 0, 0.2, 0.15, 0.7, 7); for (i = 0; i < 5; i++) { var ra = 1.16 - i * 0.215, y = 0.42 + i * 0.56, h = 0.98 - i * 0.05, un = [], ob = [], sp = [0, y + h, 0], g = [], d = [], s = [], w0 = r2() * 6; for (j = 0; j < n * 2; j++) { var w = w0 + j / (n * 2) * 2 * PI, e = j % 2 ? 0.8 : 1 + r2() * 0.1, f = 0.54 + r2() * 0.1; un.push([Math.cos(w) * ra * e, y - (j % 2 ? 0 : 0.13), Math.sin(w) * ra * e]); ob.push([Math.cos(w) * ra * f, y + h * 0.42 + (j % 2 ? 0.05 : -0.05), Math.sin(w) * ra * f]); } for (j = 0; j < n * 2; j++) { var k2 = (j + 1) % (n * 2); g.push.apply(g, un[j].concat(ob[j], un[k2], un[k2], ob[j], ob[k2])); s.push.apply(s, ob[j].concat(sp, ob[k2])); } netz(q, 'flach', g, [['#2b6142', '#2f6b48', '#34754f', '#3a7f57', '#41895f'], ['#285a4b', '#2d6453', '#326e5b', '#387863', '#3f826c']][nr][i]); netz(q, 'flach', s, i % 2 ? '#e6edf7' : '#eff4fa'); for (j = 0; j < 2; j++) { w = w0 + j * 3 + r2(); kant(q, '#eef3fa', Math.cos(w) * ra * 0.74, y + 0.16, Math.sin(w) * ra * 0.74, 0.2 - i * 0.02, 0.075, 0.15 - i * 0.015, 0.3, 0); } } return q.eins(); });
    weg.push(tannGeo[0], tannGeo[1]); var gebiet = {}; li.forEach(function (p, n) { var g = n % 2 + (p[0] < -2 ? 'l' : p[0] > 15 ? 'r' : 'm') + Math.floor((p[1] + 20) / 6.5); (gebiet[g] = gebiet[g] || []).push(p); });
    /* kleine Gebiete: was nicht im Bild ist, wird auch nicht gezeichnet */
    Object.keys(gebiet).forEach(function (g) { var nr = +g[0], l = gebiet[g], o = new T.Object3D(), e; e = new T.InstancedMesh(tannGeo[nr], mat('flach'), l.length); l.forEach(function (p, n) { o.position.set(p[0], 0, p[1]); o.scale.set(p[2], p[2] * (0.95 + R() * 0.2), p[2]); o.rotation.y = R() * 6.28; o.updateMatrix(); e.setMatrixAt(n, o.matrix); }); e.computeBoundingSphere(); e.castShadow = e.receiveShadow = true; weg.push(e); grp.add(e); });
  }
  function weihnacht() {
    F = { holz: '#6e3b33', creme: '#efe4c8', rot: '#9a2f30', rot2: '#7d2628', gold: '#d9a03f', tanne: '#2f6b48', eisen: '#3f3a42', schnee: '#e9eff8', schnee2: '#d3deee' }; R = zufall(41); k = new MM.Kasten(); HZ = -1.5;
    var i, j, a, b, m, x, e, g, q; licht('#ffe7cc', '#b4c3de'); fern('#b9c8e2', -0.06);
    function schneeberg(px, y, pz, ra, rb, rc) { kant(k, nimm([F.schnee, '#f2f6fb', '#e2eaf5']), px, y, pz, ra, rb, rc, 0.16, 1); }

    /* Schneehaube auf einer Mauer: weich gewölbt, leicht wellig, mit überhängendem Rand */
    function haube(p0, p1, y, br, ho) { var l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), n = Math.max(3, Math.round(l / 0.42)), ux = (p1[0] - p0[0]) / l, uz = (p1[1] - p0[1]) / l, vor = null, o = [], u = [], q, c, w1 = R() * 6, w2 = R() * 6; for (q = 0; q <= n; q++) { var s = q / n * l, e = q === 0 || q === n ? 0.62 : 1, bb = br * e * (1 + 0.09 * Math.sin(s * 1.7 + w1) + 0.06 * Math.sin(s * 3.9 + w2)), hh = ho * e * (1 + 0.2 * Math.sin(s * 1.3 + w2) + 0.12 * Math.sin(s * 3.1 + w1)), ri = []; for (c = 0; c <= 6; c++) { var a = c / 6 * PI, dd = Math.cos(a) * bb, yy = y + Math.sin(a) * hh - (c === 0 || c === 6 ? 0.07 + 0.05 * Math.sin(s * 5.3 + c) : 0); ri.push([p0[0] + ux * s - uz * dd, yy, p0[1] + uz * s + ux * dd]); } if (vor) for (c = 0; c < 6; c++) (c === 0 || c === 5 ? u : o).push.apply(c === 0 || c === 5 ? u : o, vor[c].concat(ri[c], vor[c + 1], ri[c], ri[c + 1], vor[c + 1])); vor = ri; } netz(k, 'matt', o, '#eef3fa'); netz(k, 'matt', u, '#dbe5f2'); }

    /* ---------- Schnee: bläulich im Schatten, warm im Laternenlicht, Spuren und Fußstapfen ---------- */
    var X0 = -15, Z0 = -14, w = 43, h = 44; m = malen(w, h, 46); x = m.x; x.translate(-X0, -Z0); x.fillStyle = '#c6d3e9'; x.fillRect(X0, Z0, w, h);
    for (i = 0; i < 260; i++) hof(x, X0 + R() * w, Z0 + R() * h, 1 + R() * 2.2, i % 2 ? 'rgba(238,244,252,.4)' : 'rgba(152,172,212,.26)', 0.5); for (i = 0; i < 420; i++) fleck(x, i % 3 ? 'rgba(248,251,255,.8)' : 'rgba(138,158,202,.35)', X0 + R() * w, Z0 + R() * h, 0.04 + R() * 0.05, 0.03);
    /* Schlittenbahn: festgefahrener Schnee mit zwei Kufenspuren */
    rand(x, X0, -0.6, X0 + w, 0.4, 'u', 'rgba(134,154,198,.3)'); [0.62, 1.55].forEach(function (z) { x.strokeStyle = 'rgba(126,146,192,.5)'; x.lineWidth = 0.13; x.beginPath(); for (a = X0; a <= X0 + w; a += 1) x[a === X0 ? 'moveTo' : 'lineTo'](a, z + Math.sin(a * 0.45) * 0.07); x.stroke(); x.strokeStyle = 'rgba(250,252,255,.8)'; x.lineWidth = 0.05; x.beginPath(); for (a = X0; a <= X0 + w; a += 1) x[a === X0 ? 'moveTo' : 'lineTo'](a, z + 0.1 + Math.sin(a * 0.45) * 0.07); x.stroke(); });
    [[-1, 19.4, 0.35, 9], [14.2, 20.6, -0.3, 9], [-3.4, 8.6, 0.1, 8], [13.2, 8.9, -0.1, 8]].forEach(function (p) { for (q = 0; q < p[3]; q++) { a = p[0] + q * 0.62; b = p[1] + q * p[2] * 0.4 + (q % 2 ? 0.14 : -0.14); fleck(x, 'rgba(128,148,196,.5)', a, b, 0.12, 0.075, 0.2); fleck(x, 'rgba(250,252,255,.7)', a + 0.02, b + 0.06, 0.1, 0.03, 0.2); } });
    flaeche(m.c, X0, Z0, w, h, 0);
    /* ---------- Platz: Kopfsteinpflaster, vom Schnee freigekehrt ---------- */
    var PX = -5, PZ = 2.0, pw = 23, ph = 8.2; m = malen(pw, ph, 89); x = m.x; pflaster(x, pw, ph, 0.6, ['#948b94', '#877e89', '#a0979e', '#8c848f', '#aaa1a5', '#7f7783'], 0.155);
    x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#5f5866'; x.fillRect(0, 0, pw, ph); x.globalCompositeOperation = 'source-over'; x.translate(-PX, -PZ);
    hof(x, 6.5, 6.4, 5.4, 'rgba(255,190,108,.42)', 0.72); hof(x, 0.6, 3.4, 2.4, 'rgba(255,190,108,.4)', 0.8); hof(x, 12.4, 3.4, 2.4, 'rgba(255,190,108,.4)', 0.8); rand(x, 1.2, 7.9, 11.8, 9.2, 'u', 'rgba(50,36,48,.4)');
    /* Schneereste in den Ecken und zugewehter Rand */
    function wehe(px, pz, rx, rz) { fleckF(x, 'rgba(150,168,206,.75)', rund(px + 0.03, pz + 0.07, rx, rz, 13, 0.3)); fleckF(x, '#dfe7f3', rund(px, pz, rx * 0.97, rz * 0.94, 13, 0.3)); fleckF(x, 'rgba(250,252,255,.8)', rund(px - rx * 0.12, pz - rz * 0.18, rx * 0.6, rz * 0.5, 10, 0.3)); }
    for (a = PX - 0.5; a < PX + pw + 1; a += 0.95) { wehe(a, PZ + 0.02 + R() * 0.12, 0.8 + R() * 0.3, 0.34 + R() * 0.3); if (a < 0.4 || a > 12.4) wehe(a, PZ + ph - 0.5 - R() * 0.2, 0.9 + R() * 0.3, 0.8 + R() * 0.4); } [[PX, 1], [PX + pw, 1]].forEach(function (p) { for (b = PZ; b < PZ + ph; b += 0.8) wehe(p[0], b, 1.2 + R() * 0.5, 0.7); }); [[3.9, 4.0, 0.5, 0.2], [9.8, 4.4, 0.45, 0.18], [-1.6, 6.8, 0.9, 0.5], [14.4, 7.0, 0.9, 0.5], [8.6, 3.2, 0.34, 0.14], [0.6, 8.2, 0.5, 0.3], [12.4, 8.3, 0.5, 0.3]].forEach(function (p) { wehe(p[0], p[1], p[2], p[3]); });
    rand(x, PX, PZ + ph - 0.8, PX + pw, PZ + ph, 'u', 'rgba(200,213,235,1)'); rand(x, PX, PZ, PX + 1.2, PZ + ph, 'l', 'rgba(200,213,235,1)'); rand(x, PX + pw - 1.2, PZ, PX + pw, PZ + ph, 'r', 'rgba(200,213,235,1)');
    /* roter Läufer vom Schlitten zum Platz */
    x.fillStyle = 'rgba(48,30,42,.4)'; x.fillRect(5.62, PZ, 1.86, 2.32); x.fillStyle = F.gold; x.fillRect(5.6, PZ, 1.8, 2.26); x.fillStyle = F.rot; x.fillRect(5.7, PZ, 1.6, 2.17); x.fillStyle = 'rgba(255,220,180,.14)'; x.fillRect(5.7, PZ, 0.5, 2.17); for (q = 0; q < 3; q++) { x.save(); x.translate(6.5, PZ + 0.45 + q * 0.72); x.fillStyle = F.gold; x.beginPath(); for (j = 0; j < 8; j++) { b = j % 2 ? 0.07 : 0.2; x[j ? 'lineTo' : 'moveTo'](Math.sin(j / 8 * 2 * PI) * b, -Math.cos(j / 8 * 2 * PI) * b); } x.closePath(); x.fill(); x.restore(); }
    flaeche(m.c, PX, PZ, pw, ph, 0.006); k.box('flach', F.gold, 6.5, 0.0, 1.62, 1.8, 0.03, 0.8); k.box('flach', F.rot, 6.5, 0.005, 1.62, 1.6, 0.03, 0.82);

    /* ---------- Häuserzeile mit Schneedächern ---------- */
    var sd = ['#e4ebf5', '#d9e3f0', '#edf2f9', '#cfdbec', '#e9eff7'];
    haus({ x: 2.05, w: 4.3, e: 4.4, g: 2.5, f: '#c98f5a', fach: 1, d: sd, leiste: F.holz, schnee: 1, kamin: -1.2, rauch: 1 }); haus({ x: 6.5, w: 4.2, e: 4.8, g: 2.5, f: '#9a4b40', stein: 1, stufen: 1, d: sd, schnee: 1 }); haus({ x: 10.95, w: 4.3, e: 4.5, g: 2.4, f: '#e2d3ac', fach: 1, d: sd, leiste: F.holz, schnee: 1, kamin: 1.2, rauch: 1 });
    extra(function (s) { if (s < 0) { haus({ x: -2.6, w: 4.5, e: 4.7, g: 2.3, f: '#6b8590', d: sd, leiste: F.creme, schnee: 1 }); haus({ x: -7.3, w: 4.4, e: 4.3, g: 2.6, f: '#b98a78', stein: 1, stufen: 1, d: sd, schnee: 1, kamin: 1 }); } else { haus({ x: 15.6, w: 4.4, e: 4.8, g: 2.3, f: '#7a8f72', d: sd, leiste: F.creme, schnee: 1, kamin: -1.2 }); haus({ x: 20.3, w: 4.5, e: 4.3, g: 2.6, f: '#c98f5a', fach: 1, d: sd, leiste: F.holz, schnee: 1 }); } });
    tuer(1.0, 0.86, 1.7, F.tanne, '#5d312b'); fenster(2.95, 1.0, 1.0, 1.0, 1, F.rot, 3); fenster(1.1, 2.85, 0.74, 0.86, 1, F.rot, 0); fenster(3.0, 2.85, 0.74, 0.86, 1, F.rot, 3); fenster(2.05, 4.75, 0.62, 0.7, 1, null, 0); wandLaterne(1.85, 1.7);
    tuer(6.5, 1.0, 1.85, '#3d5a6b'); fenster(5.2, 1.0, 0.76, 1.0, 1, '#3d5a6b', 3); fenster(7.8, 1.0, 0.76, 1.0, 1, '#3d5a6b', 3); fenster(5.35, 3.05, 0.74, 0.9, 1, '#3d5a6b', 0); fenster(7.65, 3.05, 0.74, 0.9, 1, '#3d5a6b', 0); k.zyl('flach', F.creme, 6.5, 4.75, HZ + 0.02, 0.52, 0.52, 0.1, 14, PI / 2); k.zyl('flach', '#f6efdc', 6.5, 4.84, HZ + 0.1, 0.42, 0.42, 0.05, 14, PI / 2); k.stab('flach', '#2f2a30', [6.5, 5.27, HZ + 0.16], [6.5, 5.56, HZ + 0.16], 0.03, 4); k.stab('flach', '#2f2a30', [6.5, 5.27, HZ + 0.16], [6.72, 5.2, HZ + 0.16], 0.03, 4);
    tuer(12.0, 0.86, 1.7, F.rot, '#5d312b'); fenster(10.1, 1.0, 1.1, 1.0, 1, F.tanne, 3); fenster(10.0, 2.95, 0.74, 0.86, 1, F.tanne, 3); fenster(11.9, 2.95, 0.74, 0.86, 1, F.tanne, 0); fenster(10.95, 4.8, 0.62, 0.7, 1, null, 0); wandLaterne(11.15, 1.7);
    extra(function (s) { [[-2.6, F.creme], [-7.3, '#3d5a6b'], [15.6, F.creme], [20.3, F.rot]].forEach(function (p, n) { if (p[0] * s < 0) return; tuer(p[0] + (n % 2 ? 0.95 : -0.95), 0.86, 1.7, [F.rot, F.tanne, F.rot, '#3d5a6b'][n], '#5d312b'); fenster(p[0] + (n % 2 ? -0.85 : 0.85), 1.0, 1.0, 1.0, 1, p[1], 3); fenster(p[0] - 0.95, 2.95, 0.74, 0.86, 1, p[1], 0); fenster(p[0] + 0.95, 2.95, 0.74, 0.86, n % 2, p[1], 3); }); });
    /* Tannengirlande mit Lichtern: durchhängend zwischen Punkten */
    var lampen = [];
    function girlande(p0, p1, tief, dick, nl) { var pt = [], n = Math.max(5, Math.round(Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]) / 0.17)), q, u, y; for (q = 0; q <= n; q++) { u = q / n; y = p0[1] + (p1[1] - p0[1]) * u - Math.sin(u * PI) * tief; pt = [p0[0] + (p1[0] - p0[0]) * u, y, p0[2] + (p1[2] - p0[2]) * u]; kant(k, nimm(['#2f6b48', '#3a7f57', '#275c3e']), pt[0], pt[1], pt[2], dick * (0.9 + R() * 0.35), dick * (0.8 + R() * 0.3), dick, 0.4, 0); if (nl && q % nl === 1) lampen.push([pt[0], pt[1] - dick * 0.35, pt[2] + dick * 0.85]); } }
    function schleife(px, y, pz, s) { [-1, 1].forEach(function (d) { k.form('flach', F.rot, [[0, 0], [d * 0.26 * s, 0.16 * s], [d * 0.26 * s, -0.12 * s]], 0.06 * s, px, y, pz); k.form('flach', F.rot2, [[0, 0], [d * 0.16 * s, -0.34 * s], [d * 0.04 * s, -0.36 * s]], 0.04 * s, px, y, pz); }); kant(k, '#b8403c', px, y, pz + 0.05 * s, 0.075 * s, 0.075 * s, 0.06 * s, 0.05); }
    [[0.0, 4.2], [4.45, 8.55], [8.9, 13.0]].forEach(function (p) { girlande([p[0] + 0.1, 2.5, HZ + 0.24], [(p[0] + p[1]) / 2, 2.5, HZ + 0.24], 0.22, 0.12, 4); girlande([(p[0] + p[1]) / 2, 2.5, HZ + 0.24], [p[1] - 0.1, 2.5, HZ + 0.24], 0.22, 0.12, 4); schleife((p[0] + p[1]) / 2, 2.52, HZ + 0.36, 0.9); });
    /* Schneewehen an den Hauswänden */
    [[-9.5, -4.4], [-3.4, 0.45], [1.6, 5.7], [7.3, 11.4], [12.7, 16.2], [17.4, 22.5]].forEach(function (p) { haube([p[0], HZ + 0.42], [p[1], HZ + 0.42], 0, 0.36, 0.24); });

    /* ---------- Laternen am Weg, Tische ---------- */
    pfahlLaterne(0.15, 2.3, 2.2, 1); pfahlLaterne(12.85, 2.3, 2.2, -1); pfahlLaterne(-4.6, 2.4, 2.2, 1); pfahlLaterne(17.6, 2.4, 2.2, -1); [0.15, 12.85, -4.6, 17.6].forEach(function (p) { schneeberg(p, 0.03, 2.32, 0.3, 0.12, 0.26); kant(k, F.schnee, p + (p < 6 ? 0.42 : -0.42), 2.56, 2.3, 0.19, 0.07, 0.19, 0.1, 0); schleife(p, 1.62, 2.42, 0.75); });
    [2.5, 10.5].forEach(function (p, n) { k.bei(p, 0, V + 1.5); k.dreh('flach', '#8a4c40', 0, 0, 0, [[0, 0], [0.32, 0], [0.4, 0.34], [0.32, 0.7], [0, 0.7]], 10); [0.14, 0.5].forEach(function (y) { k.dreh('flach', '#5f5d64', 0, y, 0, [[0.36, 0], [0.4, 0], [0.4, 0.09], [0.36, 0.09]], 10); }); k.zyl('flach', '#a9744a', 0, 0.7, 0, 0.56, 0.56, 0.07, 12); k.zyl('flach', '#c08a5a', 0, 0.765, 0, 0.5, 0.5, 0.015, 12); k.bei(); kerze(p + 0.02, 0.78, V + 1.42, 0.8, 0.62); [[-0.26, 0.1], [0.27, 0.14]].forEach(function (s) { k.zyl('flach', n ? '#3d5a6b' : F.rot, p + s[0], 0.78, V + 1.5 + s[1], 0.09, 0.1, 0.18, 8); k.zyl('flach', '#4a1f24', p + s[0], 0.955, V + 1.5 + s[1], 0.08, 0.08, 0.01, 8); }); [-1, 1].forEach(function (s) { k.zyl('flach', '#7a5036', p + s, 0, V + 1.5, 0.2, 0.17, 0.3, 8); k.zyl('flach', F.rot, p + s, 0.3, V + 1.5, 0.25, 0.25, 0.08, 10); }); });

    /* ---------- der große Baum mitten auf dem Platz ---------- */
    var bx = 6.5, bz = V + 1.5; k.zyl('flach', '#8a4c40', bx, 0, bz, 0.52, 0.6, 0.42, 12); k.zyl('flach', F.gold, bx, 0.3, bz, 0.615, 0.62, 0.09, 12); k.zyl('flach', '#6b4a37', bx, 0.3, bz, 0.17, 0.15, 0.5, 8);
    (function () { var n = 15, i, j; for (i = 0; i < 7; i++) { var ra = 1.24 - i * 0.165, y = 0.72 + i * 0.6, h = 1.05 - i * 0.05, un = [], ob = [], g = [], s = [], d = [], sp = [bx, y + h, bz], w0 = i * 0.37; for (j = 0; j < n * 2; j++) { var w = w0 + j / (n * 2) * 2 * PI, e2 = j % 2 ? 0.84 : 1.03, f = 0.6; un.push([bx + Math.cos(w) * ra * e2, y - (j % 2 ? 0 : 0.12), bz + Math.sin(w) * ra * e2]); ob.push([bx + Math.cos(w) * ra * f, y + h * 0.4, bz + Math.sin(w) * ra * f]); } for (j = 0; j < n * 2; j++) { var k2 = (j + 1) % (n * 2); g.push.apply(g, un[j].concat(ob[j], un[k2], un[k2], ob[j], ob[k2])); s.push.apply(s, ob[j].concat(sp, ob[k2])); d.push.apply(d, un[j].concat(un[k2], [bx, y + 0.1, bz])); } netz(k, 'flach', g, ['#245c3d', '#286544', '#2c6e4a', '#317751', '#368058', '#3c895f', '#439267'][i]); netz(k, 'flach', s, ['#2f7650', '#338056', '#38895d', '#3d9264', '#449b6c', '#4ca475', '#dfe8f3'][i]); netz(k, 'flach', d, '#1a4530'); for (j = 0; j < 5; j++) { w = w0 + j * 1.257 + 0.3; kant(k, '#edf2f9', bx + Math.cos(w) * ra * 0.76, y + 0.17, bz + Math.sin(w) * ra * 0.76, 0.2 - i * 0.015, 0.06, 0.13, 0.3, 0); } } })();
    k.form('hell', '#ffd95e', sternForm(0.42, 0.18), 0.12, bx, 5.62, bz - 0.06); k.form('hell', '#fff2bd', sternForm(0.24, 0.1), 0.04, bx, 5.62, bz + 0.07); schimmer('#ffd070', bx, 5.62, bz + 0.3, 1.7, 0.6);
    /* goldene Kette, Kugeln, Lichter in einer Schnecke hinauf */
    (function () { var pt = [], q, t, w, r, y, l; for (q = 0; q <= 60; q++) { t = q / 60; w = t * 5.2 * 2 * PI; y = 0.78 + t * 4.2; r = 1.24 * (1 - t * 0.86) + 0.04; pt.push([bx + Math.cos(w) * r, y, bz + Math.sin(w) * r]); } ranke(k, '#e0ad4a', pt, 0.035, 0.03, 150); for (q = 0; q < 34; q++) { t = (q + 0.5) / 34; w = q * 2.4; y = 0.72 + t * 3.95; r = 1.24 * (1 - t * 0.84) + 0.02; l = nimm(['#b8403c', '#d9a03f', '#3d6b78', '#efe4c8', '#b8403c']); k.kug('flach', l, bx + Math.cos(w) * r, y, bz + Math.sin(w) * r, 0.105, 0.105, 0.105, 8); k.zyl('flach', '#c99a45', bx + Math.cos(w) * r, y + 0.09, bz + Math.sin(w) * r, 0.03, 0.03, 0.04, 5); } })();
    function paket(q, px, pz, s, f, sf, d, y) { q.bei(px, y || 0, pz, d || 0, s); q.box('flach', f, 0, 0, 0, 0.7, 0.5, 0.7); q.box('flach', dunkler(f, 1.1), 0, 0.46, 0, 0.75, 0.11, 0.75); q.box('flach', sf, 0, 0, 0, 0.13, 0.575, 0.765); q.box('flach', sf, 0, 0, 0, 0.765, 0.575, 0.13); [1, -1].forEach(function (n) { q.ring('flach', sf, 0.13 * n, 0.67, 0, 0.11, 0.035, 0.3 * n, 2 * PI, 8); }); q.kug('flach', sf, 0, 0.6, 0, 0.055, 0.05, 0.055, 6); q.bei(); }
    paket(k, bx - 1.02, bz + 0.72, 0.62, F.rot, '#e6c06a', 0.4); paket(k, bx + 1.05, bz + 0.62, 0.55, '#3d6b78', F.creme, -0.5); paket(k, bx + 0.36, bz + 1.0, 0.48, F.creme, F.rot, 0.2); paket(k, bx - 0.4, bz + 1.04, 0.42, '#4a6b45', '#e6c06a', -0.3);

    /* ---------- Marktbude: Dielen, Holzwände mit Schneehauben, Theke mit rotem Behang ---------- */
    var BX = 1.55, bw = 9.9, Z1 = V + 4, Z2 = V + 13; m = malen(bw, Z2 - Z1, 112); x = m.x; var xs = [0]; for (i = 0; i < 9; i++) xs.push(xs[i] + 0.9 + R() * 0.4); a = bw / xs[9]; xs = xs.map(function (v) { return v * a; });
    for (i = 0; i < 9; i++) { b = -R() * 2; while (b < Z2 - Z1) { var lp = 1.7 + R() * 2.2, x0 = xs[i], br = xs[i + 1] - x0; x.fillStyle = nimm(['#c79a6c', '#bf9163', '#cda276', '#c39567', '#b98b5e']); x.fillRect(x0, b, br + 0.02, lp); x.strokeStyle = 'rgba(126,80,46,.2)'; x.lineWidth = 0.022; for (q = 0; q < 3; q++) { var gx = x0 + br * (0.2 + q * 0.3), g0 = b + R() * lp * 0.4, g1 = g0 + lp * (0.25 + R() * 0.35); x.beginPath(); x.moveTo(gx, g0); x.quadraticCurveTo(gx + (R() - 0.5) * 0.14, (g0 + g1) / 2, gx, Math.min(g1, b + lp - 0.1)); x.stroke(); } x.fillStyle = 'rgba(255,238,205,.2)'; x.fillRect(x0 + 0.03, b, 0.04, lp); x.fillStyle = 'rgba(110,64,38,.15)'; x.fillRect(x0 + br - 0.1, b, 0.1, lp); [0.13, lp - 0.13].forEach(function (v) { fleck(x, 'rgba(88,52,34,.55)', x0 + br * 0.22, b + v, 0.026, 0.026); fleck(x, 'rgba(88,52,34,.55)', x0 + br * 0.78, b + v, 0.026, 0.026); }); b += lp; x.strokeStyle = '#96683f'; x.lineWidth = 0.05; x.beginPath(); x.moveTo(x0, b); x.lineTo(x0 + br, b); x.stroke(); } }
    x.strokeStyle = '#96683f'; x.lineWidth = 0.055; for (i = 1; i < 9; i++) { x.beginPath(); x.moveTo(xs[i], 0); x.lineTo(xs[i], Z2 - Z1); x.stroke(); }
    rand(x, 0, 0.9, bw, 1.8, 'o', 'rgba(70,36,28,.4)'); rand(x, 0, 0, 1.0, Z2 - Z1, 'l', 'rgba(80,42,30,.3)'); rand(x, bw - 1.1, 0, bw, Z2 - Z1, 'r', 'rgba(80,42,30,.3)'); rand(x, 0, Z2 - Z1 - 1.9, bw, Z2 - Z1, 'u', 'rgba(80,42,30,.28)'); hof(x, 6.5 - BX, 5.6, 4.2, 'rgba(255,190,108,.3)', 0.8);
    /* runder Teppich mit Stern */
    x.save(); x.translate(6.5 - BX, 5.65); x.scale(1, 0.92); x.strokeStyle = '#d9b46a'; x.lineWidth = 0.045; for (q = 0; q < 48; q++) { a = q / 48 * 2 * PI; x.beginPath(); x.moveTo(Math.cos(a) * 1.4, Math.sin(a) * 1.4); x.lineTo(Math.cos(a) * 1.56, Math.sin(a) * 1.56); x.stroke(); } fleck(x, 'rgba(60,28,22,.4)', 0.05, 0.08, 1.48, 1.48); fleck(x, F.rot, 0, 0, 1.44, 1.44); fleck(x, F.gold, 0, 0, 1.28, 1.28); fleck(x, F.rot2, 0, 0, 1.21, 1.21); fleck(x, F.rot, 0, 0, 1.0, 1.0); for (q = 0; q < 12; q++) { a = q / 12 * 2 * PI; fleck(x, F.gold, Math.cos(a) * 1.1, Math.sin(a) * 1.1, 0.045, 0.045); }
    for (q = 0; q < 8; q++) { x.save(); x.rotate(q * PI / 4); var l1 = q % 2 ? 0.5 : 0.86; fleckF(x, '#f3e7c8', [[0, -l1], [-0.16, -0.24], [0, 0]]); fleckF(x, '#cdb37c', [[0, -l1], [0.16, -0.24], [0, 0]]); x.restore(); } fleck(x, F.gold, 0, 0, 0.11, 0.11); x.restore();
    flaeche(m.c, BX, Z1, bw, Z2 - Z1, 0.007);
    /* Wände: niedrige Balken, obenauf Schnee; innen Tannengrün mit Lichtern */
    [BX - 0.12, BX + bw + 0.12].forEach(function (p, n) { for (b = Z1 + 0.5; b < Z2; b += 1.5) { g = Math.min(1.5, Z2 - b); k.box('flach', nimm(['#8d5a3c', '#825034', '#976344']), p, 0, b + g / 2, 0.52, 1.12, g - 0.04); } k.box('flach', '#6b4028', p, 0, (Z1 + 0.5 + Z2) / 2, 0.5, 1.08, Z2 - Z1 - 0.5); haube([p, Z1 + 0.42], [p, Z2 - 0.1], 1.12, 0.36, 0.2); [0, 1, 2].forEach(function (s) { var z0 = Z1 + 1.2 + s * 2.5; girlande([p + (n ? -0.4 : 0.4), 0.98, z0], [p + (n ? -0.4 : 0.4), 0.98, z0 + 2.5], 0.26, 0.1, 4); }); });
    /* Vorderwand mit Schild */
    var vz = Z2 - 0.32; k.box('flach', '#6b4028', 6.5, 0, vz - 0.02, bw + 0.76, 1.1, 0.5); for (i = 0; i < 11; i++) k.box('flach', nimm(['#8d5a3c', '#976344', '#825034', '#9e6a49']), BX - 0.38 + (i + 0.5) * (bw + 0.76) / 11, 0, vz + 0.24, (bw + 0.76) / 11 - 0.05, 1.12, 0.1); k.box('flach', '#5d312b', 6.5, 0.94, vz + 0.27, bw + 0.8, 0.16, 0.14); k.box('flach', '#5d312b', 6.5, 0.0, vz + 0.27, bw + 0.8, 0.18, 0.14); haube([BX - 0.5, vz], [BX + bw + 0.5, vz], 1.12, 0.38, 0.2); for (a = BX - 0.2; a < BX + bw + 0.3; a += 0.36) if (R() < 0.7) k.zyl('flach', '#dfeaf6', a, 0.98 - R() * 0.1, vz + 0.42, 0.012, 0.045, 0.16 + R() * 0.2, 5);
    m = malen(5, 0.96, 150); x = m.x; x.fillStyle = '#5d312b'; x.fillRect(0, 0, 5, 0.96); x.fillStyle = '#743b33'; x.fillRect(0.07, 0.07, 4.86, 0.82); x.strokeStyle = F.gold; x.lineWidth = 0.035; x.strokeRect(0.13, 0.13, 4.74, 0.7); x.fillStyle = 'rgba(40,16,16,.6)'; x.font = '800 0.52px Nunito,"Segoe UI",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(L.welt.laden, 2.53, 0.53, 3.9); x.fillStyle = '#f6e6bd'; x.fillText(L.welt.laden, 2.5, 0.5, 3.9); [0.42, 4.58].forEach(function (p) { x.save(); x.translate(p, 0.48); x.fillStyle = F.gold; x.beginPath(); for (j = 0; j < 8; j++) { b = j % 2 ? 0.06 : 0.19; x[j ? 'lineTo' : 'moveTo'](Math.sin(j / 8 * 2 * PI) * b, -Math.cos(j / 8 * 2 * PI) * b); } x.closePath(); x.fill(); x.restore(); });
    (function () { var g2 = new T.PlaneGeometry(5, 0.96), m2 = new T.MeshLambertMaterial({ map: tex(m.c) }), e2 = new T.Mesh(g2, m2); weg.push(g2, m2); e2.rotation.x = -0.42; e2.position.set(6.5, 0.72, vz + 0.62); e2.receiveShadow = true; grp.add(e2); k.box('flach', '#4b2a24', 6.5, 0.26, vz + 0.5, 5.1, 0.92, 0.1, 0, -0.42); })(); [3.86, 9.14].forEach(function (p) { schleife(p, 0.9, vz + 0.78, 1.0); }); girlande([BX - 0.3, 0.86, vz + 0.42], [3.86, 0.86, vz + 0.42], 0.22, 0.12, 3); girlande([9.14, 0.86, vz + 0.42], [BX + bw + 0.3, 0.86, vz + 0.42], 0.22, 0.12, 3);
    /* Theke */
    var tz = V + 4.5; k.box('flach', '#5a3a2c', 6.5, 0, tz + 0.02, 9.1, 0.66, 0.86); for (i = 0; i < 7; i++) k.box('flach', ['#a9744a', '#9d6a42', '#b37d52', '#a57047'][i % 4], 2 + (i + 0.5) * 9 / 7, 0.66, tz, 9 / 7 - 0.02, 0.14, 1.1); k.box('flach', '#c99a6b', 6.5, 0.795, tz + 0.53, 8.95, 0.02, 0.05); k.box('flach', F.rot, 6.5, 0.46, tz + 0.46, 9.1, 0.2, 0.08); k.box('flach', F.gold, 6.5, 0.43, tz + 0.5, 9.1, 0.045, 0.04); for (i = 0; i < 13; i++) { a = 2 - 0.02 + (i + 0.5) * 9.04 / 13; k.form('flach', i % 2 ? F.creme : F.rot, [[-0.34, 0], [0.34, 0], [0.25, -0.28], [0, -0.4], [-0.25, -0.28]], 0.05, a, 0.44, tz + 0.46); if (!(i % 2)) k.form('flach', F.gold, sternForm(0.09, 0.04), 0.02, a, 0.24, tz + 0.52); }
    [1.82, 11.18].forEach(function (p, n) { var s = n ? -1 : 1; k.box('flach', F.holz, p, 0, tz - 0.42, 0.2, 2.9, 0.2); kant(k, F.schnee, p, 2.96, tz - 0.42, 0.2, 0.12, 0.2, 0.1); k.stab('flach', F.holz, [p, 1.95, tz - 0.42], [p + s * 0.55, 2.55, tz - 0.42], 0.065, 5); k.stab('flach', '#3a3840', [p + s * 0.68, 2.1, tz - 0.3], [p + s * 0.68, 2.62, tz - 0.4], 0.014, 4); k.zyl('flach', '#3a3840', p + s * 0.68, 1.98, tz - 0.3, 0.18, 0.04, 0.14, 6); k.zyl('hell', '#ffe09a', p + s * 0.68, 1.7, tz - 0.3, 0.12, 0.15, 0.27, 6); k.zyl('flach', '#3a3840', p + s * 0.68, 1.64, tz - 0.3, 0.16, 0.16, 0.06, 6); schimmer('#ffc264', p + s * 0.68, 1.85, tz - 0.1, 1.0, 0.52); });
    [0, 1, 2].forEach(function (s) { girlande([1.86 + s * 3.1, 2.72, tz - 0.42], [1.86 + (s + 1) * 3.1, 2.72, tz - 0.42], 0.36, 0.12, 3); }); [4.96, 8.06].forEach(function (p) { k.box('flach', F.holz, p, 0.7, tz - 0.42, 0.1, 2.05, 0.1); schleife(p, 2.74, tz - 0.3, 0.8); });
    /* Lebkuchenhaus und Punschkessel auf der Theke */
    k.bei(2.75, 0.8, tz + 0.02, 0.25, 0.92); k.box('flach', '#f2f5fa', 0, 0, 0, 0.86, 0.04, 0.7); k.box('flach', '#a9683f', 0, 0.03, 0, 0.56, 0.36, 0.46); k.form('flach', '#a9683f', [[-0.28, 0], [0.28, 0], [0, 0.26]], 0.44, 0, 0.38, -0.22); [-1, 1].forEach(function (s) { k.box('flach', '#8a4f30', s * 0.18, 0.46, 0, 0.44, 0.06, 0.6, 0, 0, 0, -s * 0.75); k.box('flach', '#f2f5fa', s * 0.19, 0.5, 0, 0.36, 0.03, 0.56, 0, 0, 0, -s * 0.75); [-0.15, 0.1].forEach(function (z) { kant(k, s > 0 ? '#b8403c' : '#4a8a5a', s * 0.2, 0.54, z, 0.045, 0.045, 0.045, 0.05, 0); }); }); k.box('flach', '#f2f5fa', 0, 0.03, 0.235, 0.17, 0.24, 0.02); k.box('hell', '#f0bb58', 0, 0.04, 0.245, 0.12, 0.2, 0.02); k.bei();
    k.bei(10.3, 0.8, tz + 0.02, 0, 0.9); k.dreh('flach', '#a8603a', 0, 0, 0, [[0, 0.02], [0.2, 0.03], [0.33, 0.2], [0.3, 0.4], [0.35, 0.44], [0.3, 0.46]], 12); k.zyl('flach', '#6b1f2c', 0, 0.38, 0, 0.29, 0.29, 0.03, 12); kant(k, '#e39a3a', 0.08, 0.42, 0.05, 0.1, 0.03, 0.1, 0.05, 0); k.stab('flach', '#8a5c38', [0.1, 0.4, -0.05], [0.42, 0.85, -0.2], 0.03, 5); k.bei(); kerze(10.88, 0.8, tz - 0.22, 0.95, 0.95); kerze(2.2, 0.8, tz + 0.3, 0.7, 0);

    /* ---------- Verschneiter Garten davor und Tannen drumherum ---------- */
    [[0.7, 19.2, 0.35], [12.5, 19.0, -0.45]].forEach(function (p, n) { k.bei(p[0], 0, p[1], p[2], 0.86); kant(k, '#eef3fa', 0, 0.34, 0, 0.47, 0.42, 0.46, 0.05, 2); kant(k, '#f2f6fb', 0, 0.94, 0, 0.34, 0.32, 0.34, 0.05, 2); kant(k, '#f6f9fc', 0, 1.4, 0, 0.25, 0.24, 0.25, 0.05, 2); k.zyl('flach', '#e08a3a', 0, 1.38, 0.33, 0.045, 0.004, 0.28, 6, PI / 2); [-0.09, 0.09].forEach(function (s) { k.kug('flach', '#2a262e', s, 1.47, 0.22, 0.032, 0.032, 0.03, 6); }); [0.84, 1.03].forEach(function (y) { k.kug('flach', '#2a262e', 0, y, 0.33, 0.035, 0.035, 0.03, 6); }); k.zyl('flach', n ? '#3d5a6b' : F.rot, 0, 1.13, 0, 0.27, 0.27, 0.12, 10); k.box('flach', n ? '#3d5a6b' : F.rot, 0.14, 0.82, 0.26, 0.13, 0.36, 0.06, 0, 0, 0, 0.12); k.zyl('flach', '#3a3340', 0, 1.6, 0, 0.32, 0.32, 0.04, 10); k.zyl('flach', '#3a3340', 0, 1.62, 0, 0.21, 0.2, 0.28, 10); k.zyl('flach', n ? '#3d5a6b' : F.rot, 0, 1.63, 0, 0.215, 0.212, 0.07, 10); k.bei(); });
    fass(0.35, 9.7, 0.85, 0.2); schneeberg(0.35, 0.76, 9.7, 0.36, 0.12, 0.34); k.bei(12.62, 0, 9.6, 0.2); k.box('flach', '#9a6a45', 0, 0, 0, 0.8, 0.56, 0.64); [0.1, 0.34].forEach(function (y) { k.box('flach', '#b27d52', 0, y, 0.33, 0.84, 0.16, 0.04); }); for (i = 0; i < 9; i++) kant(k, nimm(['#b8403c', '#c9553f']), ((i % 3) - 1) * 0.24, 0.6, ((i / 3 | 0) - 1) * 0.18, 0.12, 0.11, 0.12, 0.08, 1); k.bei();
    for (i = 0; i < 12; i++) k.zyl('flach', nimm(['#a5744d', '#94653f', '#b0805a']), 0.55 + (i % 4) * 0.24 - ((i / 4 | 0) % 2) * 0.12, 0.02 + (i / 4 | 0) * 0.2, 12.4, 0.125, 0.125, 0.95, 7, PI / 2); schneeberg(0.86, 0.68, 12.4, 0.5, 0.1, 0.5);
    paket(k, 12.7, 12.2, 0.8, '#4a6b45', '#e6c06a', 0.3); paket(k, 12.75, 13.05, 0.6, F.rot, F.creme, -0.2); paket(k, 12.72, 12.2, 0.45, F.creme, F.rot, 0.1, 0.46);
    for (i = 0; i < 13; i++) { a = 1.6 + i * 0.82; if (Math.abs(a - 6.5) < 1.2) continue; k.box('flach', nimm(['#9a6a45', '#8a5c3c', '#a5744d']), a, 0, 21.2, 0.15, 0.8 + R() * 0.12, 0.12, 0, 0, (R() - 0.5) * 0.3, (R() - 0.5) * 0.1); kant(k, F.schnee, a, 0.9, 21.2, 0.13, 0.07, 0.12, 0.1, 0); if (Math.abs(a + 0.41 - 6.5) > 1.2) [0.28, 0.58].forEach(function (y) { k.box('flach', '#94653f', a + 0.41, y, 21.14, 0.88, 0.09, 0.05); }); }
    pfahlLaterne(5.0, 20.9, 1.9, 1); pfahlLaterne(8.0, 20.9, 1.9, -1); for (i = 0; i < 34; i++) { var li = i % 2, qx = li ? 0.4 - R() * 11 : 12.6 + R() * 11, qz = 9 + R() * 16; if (i > 26) { qx = 1 + R() * 11; qz = 22 + R() * 4; } schneeberg(qx, -0.08, qz, 0.5 + R() * 0.7, 0.16 + R() * 0.16, 0.4 + R() * 0.5); }
    (function () { var t = [[-0.75, 15.0, 0.95], [13.75, 15.2, 0.95], [-0.9, 17.8, 1.15], [14.0, 17.9, 1.15], [-0.8, 7.6, 0.8], [13.9, 7.7, 0.8], [2.2, 23.6, 1.05], [11.0, 23.8, 1.1], [4.2, 25.2, 1.2], [8.9, 25.4, 1.2], [-0.4, 22.6, 1.25], [13.4, 22.8, 1.2], [-11.3, -0.9, 1.0], [-13.4, 0.2, 1.25], [24.6, -0.9, 1.05], [26.8, 0.1, 1.2], [-9.4, 3.4, 0.9], [-11.6, 4.7, 1.15], [-8.2, 6.4, 1.0], [-13.6, 6.9, 1.2], [-10.7, 8.0, 1.05], [22.3, 3.5, 0.9], [24.7, 4.8, 1.15], [21.3, 6.5, 1.0], [26.6, 7.0, 1.2], [23.8, 8.1, 1.05], [-6.4, 4.4, 0.75], [19.5, 4.6, 0.75]]; for (b = 9; b < 28; b += 2.5) for (a = 0; a < 5; a++) { t.push([-3 - a * 2.3 - (b % 2) * 0.8 + R() * 0.5, b + R() * 0.7, 0.95 + R() * 0.45], [16 + a * 2.3 + (b % 2) * 0.8 - R() * 0.5, b + R() * 0.7, 0.95 + R() * 0.45]); } for (b = -13; b < -6.6; b += 2.3) for (a = -12; a < 27; a += 2.5) t.push([a + R() * 0.8 + (b % 2) * 0.6, b + R() * 0.6, 1.3 + R() * 0.6]); tannen(t); })();
    stelle(k);

    /* ---------- viele kleine Lichter: Baum (immer mehr, je weiter die Belohnungen) und Girlanden ---------- */
    var NB = 90, NL = NB + lampen.length, lg = new T.SphereGeometry(0.07, 7, 5), lm = new T.MeshBasicMaterial(), lk = new T.InstancedMesh(lg, lm, NL), M4 = new T.Matrix4(), fc = new T.Color(), lf = ['#ffd873', '#ff8a5c', '#ffe9b0', '#ffc24a', '#8fd6e6'], aus = '#46564e'; weg.push(lg, lm); lk.frustumCulled = false;
    for (i = 0; i < NB; i++) { var t = i / NB, y = 0.7 + t * 4.3, r = 1.26 * (1 - t * 0.85) + 0.02; a = i * 2.4 + 0.8; lk.setMatrixAt(i, M4.makeTranslation(bx + Math.cos(a) * r, y, bz + Math.sin(a) * r)); lk.setColorAt(i, fc.set(aus)); } lampen.forEach(function (p, n) { lk.setMatrixAt(NB + n, M4.makeTranslation(p[0], p[1], p[2])); lk.setColorAt(NB + n, fc.set(lf[n % 4])); }); grp.add(lk); var hell = schimmer('#ffbf66', bx, 2.4, bz + 1.4, 3.4, 0.3), an0 = -1;
    bewegt.push(function () { var an = Math.min(NB, 26 + (L.sp.ziel || 0) * 6), s = Math.floor(uhr * 1.0), key = an * 100 + s % 5; if (key !== an0) { an0 = key; for (var i = 0; i < NB; i++) lk.setColorAt(i, i * 7 % NB < an ? fc.set(lf[i % 5]).multiplyScalar((i + s) % 5 ? 1 : 0.7) : fc.set(aus)); lk.instanceColor.needsUpdate = true; } });
    flacker[flacker.length - 1].st = 0.2 + 0.2 * Math.min(1, (L.sp.ziel || 0) / 12);

    /* ---------- Schlitten mit zwei Rentieren – landet und fliegt wieder los ---------- */
    var sl = new T.Group(); k = new MM.Kasten(); (function () {
      var pr = [[-0.35, 0.5], [-0.62, 1.18], [-0.42, 1.24], [-0.1, 0.92], [0.9, 0.86], [1.5, 1.02], [1.86, 1.72], [2.12, 1.76], [2.2, 1.5], [2.0, 0.62], [1.7, 0.42], [0.0, 0.4]]; k.form('flach', F.rot, pr, 1.24, 0, 0, -0.62); [-0.66, 0.62].forEach(function (z) { k.form('flach', '#b8403c', [[-0.3, 0.52], [-0.52, 1.1], [-0.4, 1.12], [-0.06, 0.82], [0.9, 0.76], [1.56, 0.92], [1.92, 1.6], [2.08, 1.48], [1.9, 0.66], [1.64, 0.5]], 0.05, 0, 0, z); }); ranke(k, F.gold, [[-0.55, 1.22, 0.64], [-0.1, 0.95, 0.66], [0.9, 0.9, 0.66], [1.5, 1.05, 0.66], [1.86, 1.74, 0.66], [2.12, 1.78, 0.64]], 0.05, 0.05, 20); ranke(k, F.gold, [[-0.55, 1.22, -0.64], [-0.1, 0.95, -0.66], [0.9, 0.9, -0.66], [1.5, 1.05, -0.66], [1.86, 1.74, -0.66], [2.12, 1.78, -0.64]], 0.05, 0.05, 20);
      [0.56, -0.56].forEach(function (z) { ranke(k, '#d9a03f', [[2.3, 0.14, z], [1.2, 0.08, z], [0.0, 0.08, z], [-0.75, 0.12, z], [-1.08, 0.34, z], [-1.02, 0.62, z], [-0.82, 0.6, z]], 0.05, 0.04, 26); [0.1, 0.9, 1.7].forEach(function (x) { k.stab('flach', '#b07c2c', [x, 0.1, z], [x, 0.5, z], 0.035, 5); }); }); k.form('flach', F.gold, sternForm(0.2, 0.08), 0.03, 0.75, 0.66, 0.67);
      kant(k, '#7a5a42', 1.42, 1.28, 0, 0.56, 0.52, 0.5, 0.1, 2); k.ring('flach', '#c9a878', 1.42, 1.62, 0, 0.36, 0.045, PI / 2, 2 * PI, 10); [['#b8403c', 1.2, 1.6, 0.18, 0.3], ['#3d6b78', 1.62, 1.66, -0.12, -0.2], ['#e2d3ac', 1.42, 1.72, 0.2, 0.7], ['#4a6b45', 1.34, 1.62, -0.24, 0.1]].forEach(function (p) { k.box('flach', p[0], p[1], p[2], p[3], 0.3, 0.27, 0.3, 0, 0, p[4]); k.box('flach', F.gold, p[1], p[2], p[3], 0.06, 0.28, 0.31, 0, 0, p[4]); });
      /* der Kutscher: rund, rot, weißer Bart, Hände am Körper */
      kant(k, F.rot, 0.36, 1.2, 0, 0.38, 0.42, 0.38, 0.05, 2); k.zyl('flach', '#f2f0e8', 0.36, 0.92, 0, 0.4, 0.4, 0.1, 12); k.zyl('flach', '#2f2a30', 0.36, 1.12, 0, 0.392, 0.392, 0.08, 12); k.box('flach', F.gold, 0.0, 1.1, 0, 0.05, 0.12, 0.14); kant(k, '#e8b78f', 0.33, 1.72, 0, 0.24, 0.24, 0.24, 0.04, 2); kant(k, '#f6f3ea', 0.2, 1.57, 0, 0.2, 0.23, 0.24, 0.16, 1); k.zyl('flach', '#f2f0e8', 0.36, 1.8, 0, 0.27, 0.27, 0.1, 12); k.zyl('flach', F.rot, 0.38, 1.88, 0, 0.23, 0.05, 0.36, 10, 0, -0.2); kant(k, '#f6f3ea', 0.48, 2.26, 0, 0.09, 0.09, 0.09, 0.1, 1); [0.09, -0.09].forEach(function (z) { k.kug('flach', '#2a262e', 0.11, 1.76, z, 0.03, 0.035, 0.03, 6); }); [0.34, -0.34].forEach(function (z) { kant(k, F.rot2, 0.16, 1.2, z, 0.15, 0.2, 0.13, 0.05, 1); kant(k, '#3a3340', 0.02, 1.06, z * 0.72, 0.1, 0.09, 0.1, 0.05, 1); });
      [0.4, -0.4].forEach(function (z, nr) { k.bei(-2.15, 0, z); var f = nr ? '#8a5f42' : '#96694a'; kant(k, f, 0, 0.88, 0, 0.55, 0.28, 0.23, 0.06, 2); kant(k, '#d9c3a0', 0.1, 0.74, 0, 0.36, 0.17, 0.18, 0.08, 1); ranke(k, f, [[-0.36, 0.94, 0], [-0.54, 1.14, 0], [-0.62, 1.38, 0]], 0.15, 0.1, 6); kant(k, '#e2cfad', -0.42, 0.98, 0, 0.17, 0.2, 0.17, 0.14, 1); kant(k, f, -0.72, 1.42, 0, 0.2, 0.14, 0.13, 0.05, 1); kant(k, '#c9ab84', -0.88, 1.37, 0, 0.12, 0.09, 0.09, 0.04, 1); k.kug('hell', nr ? '#3a2a2a' : '#e2503c', -1.0, 1.4, 0, 0.05, 0.05, 0.05, 7); [0.1, -0.1].forEach(function (s) { k.kug('flach', '#22222a', -0.8, 1.48, s, 0.025, 0.03, 0.02, 6); kant(k, f, -0.56, 1.52, s * 1.6, 0.08, 0.04, 0.05, 0.05, 0); ranke(k, '#c9ab84', [[-0.62, 1.52, s * 0.6], [-0.54, 1.76, s * 1.8], [-0.66, 1.98, s * 2.3]], 0.035, 0.018, 6); ranke(k, '#c9ab84', [[-0.55, 1.74, s * 1.7], [-0.42, 1.86, s * 2.1], [-0.4, 1.96, s * 2.0]], 0.026, 0.014, 5); }); kant(k, '#efe4c8', 0.54, 0.98, 0, 0.1, 0.09, 0.08, 0.1, 1); [[-0.32, 0.12, 0.05], [-0.28, -0.12, -0.05], [0.34, 0.12, -0.05], [0.38, -0.12, 0.05]].forEach(function (q) { k.stab('flach', dunkler(f, 0.85), [q[0], 0.76, q[1]], [q[0] + q[2], 0.08, q[1]], 0.055, 6); k.zyl('flach', '#3a2f2c', q[0] + q[2], 0, q[1], 0.06, 0.055, 0.1, 6); }); k.ring('flach', F.rot, -0.4, 1.05, 0, 0.18, 0.04, 0.9, 2 * PI, 10); k.kug('flach', F.gold, -0.5, 0.88, 0, 0.055, 0.055, 0.055, 7); k.box('flach', F.rot, 0.02, 1.08, 0, 0.4, 0.09, 0.4); k.bei(); });
      ranke(k, '#7a3a2a', [[-2.5, 1.05, 0.55], [-1.4, 0.95, 0.5], [-0.3, 1.1, 0.4]], 0.022, 0.022, 10); ranke(k, '#7a3a2a', [[-2.5, 1.05, -0.55], [-1.4, 0.95, -0.5], [-0.3, 1.1, -0.4]], 0.022, 0.022, 10);
    })(); stelle(k, sl); sl.visible = false; grp.add(sl);
    bewegt.push(function () { var f = fahrt(), u = Math.abs(f.x); sl.visible = f.da; sl.position.set(W / 2 + 0.1 + f.x * 20, u * 5.5 + (u > 0.01 ? Math.sin(uhr * 9) * 0.05 : 0), 1.0 - u * 1.7); sl.rotation.z = f.x > 0 ? u * 0.22 : -Math.min(0.3, u * 1.6); });
    kisteMit(W / 2 + 4.7, 1.75, function (k) { paket(k, 0, 0, 1.2, F.rot, '#e6c06a', 0); });
    /* leiser Schnee */
    punkte(['#ffffff'], 130, 0.13, function () { return [-7 + Math.random() * (W + 14), Math.random() * 8, -4 + Math.random() * (H + 8)]; }, function (o, p, i, dt) { o.p[1] -= dt * o.v * 0.7; if (o.p[1] < 0) o.p[1] += 8; p[i] = o.p[0] + Math.sin(o.t * 0.8) * 0.35; p[i + 1] = o.p[1]; p[i + 2] = o.p[2]; });
  }

  /* Geräte mit vier Ausbaustufen; wechselt die Stufe, hüpft das Gerät einmal kurz */
  function geraete() {
    var M5 = new T.Matrix4(), V5 = new T.Vector3(); if (!window.MeileHexen) return;
    L.st.forEach(function (s) {
      var id = s.g.slice(3), nr = E.HEXID.indexOf(id), pl = null, bauten = {}, jetzt = 0, pop = 0, alt; if (nr < 0) return; sz.children.forEach(function (o) { if (o.isInstancedMesh && o.geometry.attributes.position.count === E.platzhalter(nr)) pl = o; }); if (!pl) return;
      function bau(st) { var t = window.MeileHexen.geraet(id, st), n, l = []; for (n in t) { var m = new T.InstancedMesh(t[n], mat(n), s.ms.length); m.frustumCulled = false; m.castShadow = n !== 'glas' && n !== 'licht'; m.receiveShadow = n !== 'licht'; if (n === 'glas') m.renderOrder = 3; m.instanceMatrix.setUsage(T.DynamicDrawUsage); grp.add(m); weg.push(t[n], m); l.push(m); } return l; }
      pl.castShadow = false; alt = pl.setMatrixAt; bewegt.push(function (dt) { if (pop > 0) pop = Math.max(0, pop - dt * 2.6); });
      pl.setMatrixAt = function (n, m) {
        alt.call(pl, n, m); var st = E.geraetStufe(s.L); if (n === 0 && st !== jetzt) { if (bauten[jetzt]) { bauten[jetzt].forEach(function (x) { x.visible = false; }); pop = 1; } jetzt = st; }
        var b = bauten[st] || (bauten[st] = bau(st)); if (pop > 0) { var g = 1 + Math.sin(pop * PI) * 0.16; M5.copy(m).scale(V5.set(g, g, g)); m = M5; } b.forEach(function (x) { x.visible = true; x.setMatrixAt(n, m); x.count = n + 1; x.instanceMatrix.needsUpdate = true; });
      };
    });
  }
  /* Die Theken der Stationen bekommen die Holzfarbe des Raums */
  function thekenFarbe(f) { var a = new T.Color(f), b = new T.Color(MM.HOLZ || '#f4d190'), c = new T.Color(a.r / b.r, a.g / b.g, a.b / b.b); sz.children.forEach(function (o) { if (!o.isInstancedMesh || o.instanceMatrix.count !== L.st.length || o.material.transparent) return; var alt = o.setColorAt; o.setColorAt = function (n) { alt.call(o, n, c); }; }); }
  /* Ruhiger Boden: zu sehen sind nur der nächste Bauplatz und alle, die man schon bezahlen kann */
  function nurNaechster() {
    var nix = new T.Matrix4().makeScale(0, 0, 0); sz.children.forEach(function (o) {
      if (!o.isInstancedMesh || !o.material.transparent || !o.material.map || o.instanceMatrix.count !== 60) return; var alt = o.setMatrixAt;
      o.setMatrixAt = function (n, m) { var e = m.elements, da = L.st.some(function (s, i) { return !s.L && Math.abs(e[12] - s.schild.x) < 0.01 && Math.abs(e[14] - s.schild.z) < 0.01 && (i === B.naechste || L.baubar(i) && L.geld >= L.preis(i)); }); alt.call(o, n, da ? m : nix); };
    });
  }
  this.schritt = function (dt) { uhr += dt; bewegt.forEach(function (f) { f(dt); }); flacker.forEach(function (o) { o.m.opacity = o.st * (0.93 + 0.07 * Math.sin(uhr * o.v + o.t)); }); };
  this.ende = function () { sz.remove(grp); weg.forEach(function (x) { if (x.dispose) x.dispose(); }); for (var n in MAT) MAT[n].dispose(); };
}
/* Lange Karten: so weit hinein, dass die Breite das Bild füllt, und oben anfangen. Mit einem Finger wischt man hinunter */
function langeSicht(B, L, feld, neu) {
  var b = feld.getBoundingClientRect(), W = L.karte.W, H = L.karte.H, m, soll; if (!b.width) return; B.gesamt(); B.male(9); m = Math.abs(B.auf(W / 2 + 0.5, 0, H / 2)[0] - B.auf(W / 2 - 0.5, 0, H / 2)[0]); soll = Math.min(b.width / (L.welt.sicht || W), Math.max(38, b.height / (L.welt.id === 'kessel' ? 15.5 : 13)));
  B.zoom(Math.max(1, soll / m)); if (neu) { B.zieh(0, 1e5); B.zeigeStation(0, b.height * (b.height > b.width ? 0.34 : 0.26)); } B.male(9);
}
/* Die Straßen-Umgebung des Hauptspiels ausblenden: alles, was nach dem Blick auf „strasse“ hinter dem Gebäude entsteht, dazu Boden 0–2 und die Autos */
function setzeOhneStrasse(B, L) {
  var ort = L.ort, wert = L.welt.strasse, vorher = B.sz.children.slice(), ab = -1, gr = null; function neu() { return B.sz.children.filter(function (o) { return o.isGroup && vorher.indexOf(o) < 0; })[0] || null; }
  Object.defineProperty(ort, 'strasse', { configurable: true, get: function () { if (!gr) gr = neu(); if (ab < 0 && gr && gr.children.length >= 4) ab = gr.children.length; return wert; } });
  B.setze(L); Object.defineProperty(ort, 'strasse', { configurable: true, writable: true, value: wert }); if (!gr) gr = neu();
  if (gr) gr.children.forEach(function (o, i) { if (L.welt.lang || L.welt.eigen || i < 2 || (ab > 0 && i >= ab)) o.visible = false; });
  B.sz.children.slice().forEach(function (o) { if (o.isInstancedMesh && o.instanceMatrix.count === 16) B.sz.remove(o); });
}

/* ================= Abgefüllte Tränke wirken auch im normalen Laden (mit einem Drittel der Kraft) ================= */
E.KRAFT_LADEN = 0.33;
E.flaschenWirkung = function (t, s) { return E.TRANK[t].w(s) * E.KRAFT_LADEN; };
E.flaschenText = function (t, s) { var w = Math.round(E.flaschenWirkung(t, s) * 10) / 10; return t === 'hunger' ? '+' + Math.round(w * 5) + ' % vuelven a pedir' : t === 'blick' ? '+' + Math.round(w) + ' % más clientes' : E.TRANK[t].txt(String(Math.max(1, Math.round(w)))); };
(function () {
  var alt = K.boni; K.boni = function (meta) {
    var B = alt.call(K, meta), f = meta && meta.flasche; if (!f || f.bis < Date.now() || !E.TRANK[f.t]) return B; var T = E.TRANK[f.t], w = E.flaschenWirkung(f.t, f.s), k;
    for (k in T.b) { if (k === 'teppich') B.tresor.teppich += w * T.b[k]; else if (k === 'hunger') B.nA += w * 5; else if (k === 'bestell') B.bestell = 1; else B[k] += w * T.b[k]; } return B;
  };
})();

/* =====================================================================================================================
   Die Bedienung
   ===================================================================================================================== */
window.MeileEvent = function (api) {
  var S = api.S, M = api.M, SYM = api.SYM, ton = api.ton, esc = api.esc, zahl = api.zahl, D2 = D.GERICHTE, V = null, L = null, B = null, W = api.wurzel;
  var X = S.event && S.event.v ? S.event : (S.event = { v: 1 }); X.buch = X.buch || {}; X.rez = X.rez || 0; X.korken = X.korken || 0; X.fl = X.fl || []; X.z = X.z || {}; X.sah = X.sah || {};
  if (!document.getElementById('mev-css')) { var st = document.createElement('style'); st.id = 'mev-css'; st.textContent = CSS; document.head.appendChild(st); }
  function bild(g, kl) { return '<img alt="" src="' + window.MeileSymbol.gericht(g) + '"' + (kl ? ' class="' + kl + '"' : '') + '>'; }

  /* ---------- Belohnungen ---------- */
  function lohnListe(l) { var a = []; function p(k, s, n, wort) { if (l[k]) a.push([s, l[k], l[k] === 1 && wort || n]); } p('e', SYM.edel, 'Gemas'); p('platz', flasche({ f: ['#8fd0ff', '#3d8be0', '#1d4a8c'], sym: 'nach' }, 0.4), 'Lugar de poción'); p('r', EV.rezept, 'Recetas', 'Receta'); p('o', EV.korken, 'Corchos'); p('k', api.kisteSvg(0), 'cajas pequeñas', 'caja pequeña'); p('g', api.kisteSvg(1), 'cajas grandes', 'caja grande'); p('i', api.eiSvg(), 'Huevos de mascota', 'Huevo de mascota'); p('t', SYM.zahn, 'Engranajes'); p('f', SYM.futter, 'Golosinas'); return a; }
  function beute(l) { return '<div class="me-beute">' + lohnListe(l).map(function (x) { return '<div><i>' + x[0] + '</i><b>+' + x[1] + '</b>' + x[2] + '</div>'; }).join('') + '</div>'; }
  function gutschreiben(l, z) { M.edel += l.e || 0; M.kk += l.k || 0; M.gk += l.g || 0; M.ei += l.i || 0; M.teile = (M.teile || 0) + (l.t || 0); M.futter = (M.futter || 0) + (l.f || 0); X.rez += l.r || 0; X.korken += l.o || 0; if (l.platz && z) z.platz = (z.platz || 0) + l.platz; }
  /* Event vorbei: erreichte, aber nicht abgeholte Belohnungen gehen nicht verloren */
  function abrechnen(id) { var z = X.z[id], n = 0, s = {}, k; if (!z) return; if (z.laden) while (n < 80 && E.ziel(id, z.ziel || 0).p <= z.laden.ges) { var l = E.ziel(id, z.ziel || 0).l; gutschreiben(l, null); for (k in l) if (k !== 'platz') s[k] = (s[k] || 0) + l[k]; z.ziel = (z.ziel || 0) + 1; n++; } delete X.z[id]; if (n) { api.sichern(); api.meld(E.WELTEN[id].n + ' ha terminado. Tus últimos premios ya son tuyos', EV[id]); } }
  function laufend(id) { return E.offen(Date.now()).filter(function (e) { return e.id === id; })[0] || null; }

  /* ---------- Knöpfe im Hauptspiel ---------- */
  function liste() {
    var o = E.offen(Date.now()), k; for (k in X.z) if (!o.some(function (e) { return e.id === k && e.per === X.z[k].per; })) abrechnen(k);
    var l = o.map(function (e) { var w = E.WELTEN[e.id], z = X.z[e.id], reif = z && z.laden && z.laden.ges + verdient(z, w) >= E.ziel(e.id, z.ziel || 0).p; return { id: e.id, name: w.n, sym: EV[e.id], farbe: w.farbe, bis: e.bis, punkt: !z || !!reif }; });
    if (X.fl.length || M.flasche && M.flasche.bis > Date.now()) { var f = M.flasche && M.flasche.bis > Date.now() ? M.flasche : null, T = E.TRANK[(f || X.fl[0]).t]; l.push({ id: 'regal', name: 'Tus pociones', sym: flasche(T), farbe: T.f, bis: f ? f.bis : 0, text: f ? null : X.fl.length + (X.fl.length > 1 ? ' pociones' : ' poción'), punkt: !f && !X.sah.regal }); }
    return l;
  }
  function verdient(z, w) { if (!z.laden || !z.t) return 0; var T = K.boni({ tresor: M.tresor }).tresor, weg = Math.max(0, (Date.now() - z.t) / 1000); return (z.laden.rate || 0) * Math.min(weg, T.uhr * 3600) * 0.35 * T.messer; }

  /* ---------- Regal: abgefüllte Tränke im normalen Laden trinken ---------- */
  function regalHtml() {
    var f = M.flasche && M.flasche.bis > Date.now() ? M.flasche : null, h = '<p class="mev-text">Una poción embotellada actúa en tu local normal durante ' + (10 + 2 * (X.buch.dauer || 0)) + ' minutos.</p>'; if (f) h += '<div class="mev-karte"><i>' + flasche(E.TRANK[f.t]) + '</i><div><b>' + E.TRANK[f.t].n + '<small>activa ahora</small></b><p>' + E.flaschenText(f.t, f.s) + '</p><p><u>quedan ' + api.dauer(Math.max(1, (f.bis - Date.now()) / 1000)) + '</u></p></div></div>';
    if (!X.fl.length && !f) h += '<div class="me-leer">Todavía no hay nada embotellado. Con un corcho embotellas una poción en el Caldero Mágico.</div>';
    X.fl.forEach(function (x, i) { var T = E.TRANK[x.t]; h += '<div class="me-zeile"><i>' + flasche(T) + '<em>' + x.s + '</em></i><span><b>' + T.n + '</b><small>' + E.flaschenText(x.t, x.s) + '</small></span><button class="me-kauf" data-mev="trink" data-n="' + i + '">Beber</button></div>'; }); return h;
  }
  function zeigeRegal() { X.sah.regal = 1; if (V) fenster('regal', 'Tus pociones', regalHtml(), { zurueck: !ovEl.hidden && (ansicht === 'kessel' || ansicht === 'regal' && ovEl._zur) ? zeigeKessel : null }); else api.fenster('mevregal', 'Tus pociones', regalHtml()); }
  function trinke(i) { var x = X.fl[i]; if (!x) return; X.fl.splice(i, 1); M.flasche = { t: x.t, s: x.s, bis: Date.now() + (10 + 2 * (X.buch.dauer || 0)) * 6e4 }; if (api.L()) api.L().auffrischen(); ton.spiele('trink'); api.vib([15, 40, 25]); (V ? meld : api.meld)(E.TRANK[x.t].n + ': ' + E.flaschenText(x.t, x.s), flasche(E.TRANK[x.t])); api.sichern(); zeigeRegal(); }
  W.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-mev]'); if (!b) return; e.stopPropagation(); if (b.dataset.mev === 'trink') trinke(+b.dataset.n); }, true);

  /* ================= Event öffnen ================= */
  var ev, z, welt, id, tagG = null, w3 = null, raf = 0, letzt = 0, wand = 0, uhrUi = 0, uhrSpar = 0, offenSt = -1, ansicht = '', halt = null, folge = 0, alt = {}, seit = 0, breit = false, q, feld, geldEl, rateEl, umEl, stEl, ovEl, seiteEl, bestEl, meldEl, reiheEl, bl, bx, blasen = [], fliegt = [], fin = {}, zieht = false, abst = 0, start0 = null, finger = null, tief = false, bilder = {};
  function oeffne(wer) {
    if (wer === 'regal') { zeigeRegal(); return; } if (V) schliesse(); ev = laufend(wer); if (!ev) return; id = wer; welt = E.WELTEN[id]; if (X.z[id] && X.z[id].per !== ev.per) abrechnen(id); if (X.z[id] && welt.lang && X.z[id].v !== 2) delete X.z[id]; z = X.z[id] || (X.z[id] = { per: ev.per, ziel: 0, lad: 1, t: 0 }); if (z.lad === undefined) z.lad = 1; if (welt.lang) z.v = 2;
    var ke = id === 'kessel', f = welt.farbe; alt = {}; lageAlt = ''; offenSt = -1; ansicht = ''; halt = null; blasen = []; fliegt = []; fin = {}; letzt = 0; wand = Date.now(); seit = Date.now(); uhrUi = 0; best = null; reiheAlt = '';
    V = api.el('<div class="mev mev-' + id + '" style="--e1:' + f[0] + ';--e2:' + f[1] + ';--e3:' + f[2] + ';--h:' + f[1] + '"><div class="mev-feld"></div><canvas class="mev-bl"></canvas>' +
      '<div class="me-kopf"><button class="me-rund" data-e="raus" aria-label="Volver a tu local" title="Volver a tu local">' + SYM.li + '</button><div class="me-pille me-geld"><i>' + SYM.muenze + '</i><span><b class="me-t">0</b><small></small></span></div><div class="me-luft"></div><div class="me-pille mev-zeit" title="Tiempo que queda del evento"><i>' + SYM.uhr + '</i><span></span></div><button class="me-rund" data-e="hilfe" aria-label="Cómo se juega" title="Cómo se juega">' + EV.frage + '</button></div>' +
      '<button class="me-umbau" data-e="ziel"><i>' + EV.geschenk + '</i><span class="me-bar"><u></u></span><em></em></button>' + window.MeileTag.KNOPF + '<div class="mev-reihe"></div><div class="me-meld"></div>' +
      '<button class="me-best" data-e="best" hidden><i>' + SYM.lampe + '</i><span></span><b><i>' + SYM.muenze + '</i><em style="font-style:normal"></em></b></button>' +
      '<div class="me-leiste"><button data-e="ziele"><i>' + EV.paket + '</i>Premios</button>' + (ke ? '<button data-e="kessel"><i>' + EV.kessel + '</i>Pociones</button>' : '') + '<button class="me-gross me-t" data-e="verb"><i>' + SYM.hoch + '</i>Mejorar<span class="me-zahl" hidden></span></button>' + (ke ? '<button data-e="buch"><i>' + EV.buch + '</i>Recetario<span class="me-zahl" hidden></span></button>' : '') + '<button data-e="schub"><span class="me-ladung"><u></u></span><i>' + (ke ? EV.loeffel : EV.glocke) + '</i><span class="me-tt"></span></button></div>' +
      '<div class="me-seite"><div class="me-fk"><h2 class="me-t">Mejoras</h2></div><div class="me-fi"></div></div><div class="me-st" hidden></div><div class="me-ov" hidden></div></div>');
    q = function (s) { return V.querySelector(s); }; feld = q('.mev-feld'); geldEl = q('.me-geld b'); rateEl = q('.me-geld small'); umEl = q('.me-umbau'); stEl = q('.me-st'); ovEl = q('.me-ov'); seiteEl = q('.me-seite .me-fi'); bestEl = q('.me-best'); meldEl = q('.me-meld'); reiheEl = q('.mev-reihe'); bl = q('.mev-bl'); bx = bl.getContext('2d'); W.appendChild(V);
    L = new E.Laden(id, z, { tresor: M.tresor, buch: X.buch }); B = E.bildMitHut(feld, { ruhigePlaetze: true, ruhe: function () { return false; }, ich: function () {} }, welt); setzeOhneStrasse(B, L); w3 = new Welt(B, L);
    /* Handy hat im Hintergrund alle gemalten Bilder weggeworfen: Welt frisch malen, der Blick bleibt, wo er war */
    B.beiVerlust = function () {
      if (!V || !w3) return; var zo = B.zoomStand(), mx = L.karte.W / 2, mz = L.karte.H / 2, a, b, i; B.male(9); a = B.auf(mx, 0, mz);
      w3.ende(); setzeOhneStrasse(B, L); w3 = new Welt(B, L); B.zoom(zo); for (i = 0; i < 5; i++) { B.male(9); b = B.auf(mx, 0, mz); B.zieh(a[0] - b[0], a[1] - b[1]); } B.male(9);
    };
    groesse(); if (welt.lang) langeSicht(B, L, feld, true); lausche(true);
    tagG = window.MeileTag({ L: function () { return L; }, knopf: q('.me-tg'), wurzel: V, SYM: SYM, bild: bild, esc: esc, zahl: zahl, ton: ton, vib: api.vib, meld: meld, fenster: fenster, zu: zuFe, feld: function () { return ansicht === 'tag' ? ovEl.querySelector('.me-fi') : null; }, ansicht: function () { return ovEl.hidden ? '' : ansicht; }, geraet: welt.geraet, moeglich: function (i) { return !L.istKessel(i); } });
    welt.gerichte.forEach(function (g) { var i = new Image(); i.src = window.MeileSymbol.gericht(g); bilder[g] = i; }); offline(); aktual(true); ton.spiele('glocke'); if (!X.sah[id]) { X.sah[id] = 1; zeigeHilfe(true); } api.sichern(); planen();
  }
  function schliesse() {
    if (!V) return; haltAus(); sichere(); lausche(false); cancelAnimationFrame(raf); raf = 0; if (w3) w3.ende(); w3 = null; B.ende(); B = null; E.umziehen(false); V.remove(); V = null; L = null; finger = null;
    /* der normale Laden hat in der Zwischenzeit weitergearbeitet */
    var H = api.L(), sek = (Date.now() - seit) / 1000; if (H && H.rate > 0 && sek > 5) { var g = H.rate * Math.min(sek, H.boni.tresor.uhr * 3600) * 0.35 * H.boni.tresor.messer; if (H.alleMax()) g = Math.min(g, Math.max(0, H.umbauPreis() * 1.02 - H.geld)); if (g > 0) { H.geld += g; H.ges += g; if (sek > 60) api.meld('Mientras tanto tu local ganó ' + zahl(g) + ' en total', SYM.muenze); } }
    api.sichern();
  }
  function raus() { ton.spiele('klick'); schliesse(); api.heim(); }
  function sichere() { if (L) { L.sichere(); z.t = Date.now(); } }
  function offline() {
    var weg = z.t ? (Date.now() - z.t) / 1000 : 0; z.t = Date.now(); if (weg < 20 || !L.rate) return; var T = L.boni.tresor, sek = Math.min(weg, T.uhr * 3600), g = L.rate * sek * 0.35 * T.messer, i, auf = 0, vor; L.geld += g; L.ges += g; z.lad = 1;
    if (id === 'kessel') { vor = z.tr.reduce(function (s, x) { return s + x.s; }, 0); for (i = 0; i < L.st.length; i++) if (L.istKessel(i)) L.gib(i, Math.floor((z.kr[i] || 0) * sek * 0.35)); auf = z.tr.reduce(function (s, x) { return s + x.s; }, 0) - vor; L.ev = []; }
    if (weg > 180) fenster('off', '¡Hola de nuevo!', '<div class="me-fest"><p>Tu personal siguió trabajando ' + api.dauer(sek) + ' y ganó:</p><div class="me-riesig me-t"><i>' + SYM.muenze + '</i>+' + zahl(g) + '</div>' + (auf ? '<p>Y tus pociones subieron ' + auf + (auf > 1 ? ' niveles' : ' nivel') + ' más!</p>' : '') + '<button class="me-knopf me-t" data-e="zu" style="margin-top:14px">¡Súper!</button></div>', { mitte: 1 });
  }

  /* ---------- Fenster und Meldungen ---------- */
  function fenster(name, titel, inhalt, o) { o = o || {}; ansicht = name; haltAus(); ovEl.hidden = false; ovEl.className = 'me-ov' + (o.mitte ? ' me-mi' : ''); ovEl.innerHTML = '<div class="me-fe"><div class="me-fk"><h2 class="me-t">' + titel + '</h2>' + (o.pille || '') + (o.fest ? '' : '<button class="me-x" data-e="zu" aria-label="Cerrar">' + SYM.zu + '</button>') + '</div><div class="me-fi">' + inhalt + '</div></div>'; ovEl._fest = o.fest; ovEl._zur = o.zurueck || null; }
  function zuX() { var x = ovEl._zur; if (x) { ovEl._zur = null; x(); } else zuFe(); }
  function zuFe() { ansicht = ''; ovEl.hidden = true; ovEl.innerHTML = ''; }
  function meld(text, sym, g) { var d = api.el('<div>' + (g ? bild(g) : '<i>' + (sym || SYM.stern) + '</i>') + '<span>' + esc(text) + '</span></div>'); meldEl.appendChild(d); while (meldEl.children.length > 2) meldEl.firstChild.remove(); setTimeout(function () { d.remove(); }, 2300); }
  function pilleRez() { return '<span class="me-pille" title="Tus recetas"><i>' + EV.rezept + '</i><b>' + X.rez + '</b></span>'; }

  /* ---------- Anzeige ---------- */
  function setzT(e, k, t) { if (alt[k] !== t) { alt[k] = t; e.textContent = t; } }
  function punkt(s, n) { if (alt['z' + s] === n) return; alt['z' + s] = n; var e = q('[data-e=' + s + '] .me-zahl'); if (!e) return; e.hidden = !n; e.textContent = n > 99 ? '99' : n; }
  function restZeit(ms) { var s = Math.max(0, (ms - Date.now()) / 1000), t = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24; return t ? 'quedan ' + t + (t > 1 ? ' días' : ' día') + (h ? ' ' + h + ' h' : '') : h ? 'quedan ' + h + ' h' : 'quedan ' + Math.ceil(s / 60) + ' min'; }
  function zielStand() { var i = z.ziel || 0, a = E.ziel(id, i), vor = i ? E.ziel(id, i - 1).p : 1, lv = Math.log(Math.max(1, vor)), f = Math.max(0, Math.min(1, (Math.log(Math.max(1, L.ges)) - lv) / (Math.log(a.p) - lv))); return { a: a, da: L.ges >= a.p, f: f, linear: Math.min(1, L.ges / a.p) }; }
  function aktual(ganz) {
    if (!V) return; if (ganz) alt = {}; setzT(geldEl, 'g', zahl(L.geld)); setzT(rateEl, 'r', '+' + zahl(L.rate) + '/s'); setzT(q('.mev-zeit span'), 'zeit', V.clientWidth < 385 ? restZeit(ev.bis).replace('quedan ', '') : restZeit(ev.bis));
    var s = zielStand(); if (alt.los !== s.da) { alt.los = s.da; umEl.classList.toggle('me-los', s.da); if (s.da) { ton.spiele('selten', 1); api.vib(20); } raender(); } setzT(umEl.querySelector('em'), 'u', s.da ? 'Premio ' + s.a.nr + ' – ¡recoger!' : zahl(L.ges) + ' / ' + zahl(s.a.p)); if (alt.f !== s.f) { alt.f = s.f; umEl.querySelector('u').style.width = (s.f * 100).toFixed(1) + '%'; }
    var o = L.offen(), n = 0; o.forEach(function (u) { if (u.preis <= L.geld) n++; }); punkt('verb', n); if (id === 'kessel') punkt('buch', E.BUCH.filter(function (b) { var st = X.buch[b.id] || 0; return st < b.max && b.p(st) <= X.rez; }).length);
    var an = L.schub > 0, lad = an ? L.schub / 12 : z.lad, sb = q('[data-e=schub]'); if (alt.lad !== lad) { alt.lad = lad; sb.querySelector('u').style.height = Math.round(lad * 100) + '%'; } setzT(sb.querySelector('.me-tt'), 'tt', an ? 'quedan ' + Math.ceil(L.schub) + ' s' : id === 'kessel' ? 'Remover' : id === 'hafen' ? 'Campana' : 'Campanitas'); sb.style.opacity = an || z.lad >= 1 ? '' : '.6';
    maleReihe(); if (tagG) tagG.male(); if (ansicht === 'verb') maleListe(ovEl.querySelector('.me-fi')); if (breit) maleListe(seiteEl); if (offenSt >= 0) maleSt(); maleBest(); if (ansicht === 'kessel') maleKessel();
  }

  /* ---------- Reihe oben: Tränke oder Kutter/Wunschzettel ---------- */
  var reiheAlt = '', stufeAlt = {};
  function moeglich() { return E.TRAENKE.filter(function (T) { return L.st[T.p[0]].L && L.st[T.p[1]].L && !z.tr.some(function (x) { return x.t === T.id; }); }); }
  function fuellung(x) { var br = L.brauch(x.s); return x.s >= L.maxStufe() ? null : (Math.min(x.a, br) + Math.min(x.b, br)) / (2 * br); }
  function maleReihe() {
    var h = '', i; if (id === 'kessel') { var pl = L.plaetzeTrank(), key = z.tr.map(function (x) { var f = fuellung(x); return x.t + x.s + ':' + (f === null ? 'v' : (f * 10 | 0)); }).join() + '|' + pl + '|' + (moeglich().length ? 1 : 0); if (key === reiheAlt) return; reiheAlt = key;
      for (i = 0; i < pl; i++) { var x = z.tr[i]; if (x) { var T = E.TRANK[x.t], neu = stufeAlt[x.t] !== undefined && stufeAlt[x.t] !== x.s; stufeAlt[x.t] = x.s; h += '<button data-e="kessel"' + (neu ? ' class="neu"' : '') + ' title="' + T.n + '" aria-label="' + T.n + ', nivel ' + x.s + '">' + flasche(T, fuellung(x)) + '<em>' + x.s + '</em></button>'; } else h += '<button class="leer' + (moeglich().length ? ' auf' : '') + '" data-e="neu" title="Preparar una poción" aria-label="Preparar una poción">' + Bi('<path d="M12 4v16M4 12h16" stroke="currentColor" stroke-width="3.400" stroke-linecap="round"/>') + '</button>'; }
    } else if (L.schatz) h = '<button class="mev-chip schatz" data-e="schatz"><i>' + (id === 'hafen' ? EV.truhe : EV.paket) + '</i>' + (id === 'hafen' ? '¡Abrir el cofre!' : L.schatz.n > 1 ? L.schatz.n + ' regalos por abrir' : '¡Abrir el regalo!') + '</button>';
    else if (L.boote) { var an = L.boote.filter(function (o) { return o.an; }), pi = an.filter(function (o) { return o.b.pirat && o.zu !== 'weg'; })[0]; if (pi) { var sa = pi.g.filter(function (g) { return g.zu === 'fertig'; }).length; h = '<span class="mev-chip"><i>' + EV.hafen + '</i><span>Piratas: <b>' + sa + ' de ' + pi.pl.length + '</b> atendidos y habrá un cofre del tesoro</span></span>'; } else if (an.length) h = '<span class="mev-chip"><i>' + EV.hafen + '</i><span>' + (an.length > 1 ? '<b>' + an.length + '</b> barcos te visitan' : '<b>1</b> barco te visita') + '</span></span>'; }
    else if (L.wunsch) h = '<span class="mev-chip">' + bild(welt.gerichte[L.wunsch.i]) + '<span>Lista de deseos: <b>' + L.wunsch.hat + ' de ' + L.wunsch.n + '</b> ' + D2[welt.gerichte[L.wunsch.i]].n + '</span></span>';
    if (id !== 'kessel') { if (h === reiheAlt) return; reiheAlt = h; h = h.replace(/<span class="mev-chip">/g, '<span class="mev-chip" style="pointer-events:none;background:var(--g);box-shadow:0 3px 10px rgba(8,12,28,.34)">'); } reiheEl.innerHTML = h;
  }

  /* ---------- Liste der Verbesserungen ---------- */
  function upSym(u) { var h = u.w === 'mal' ? bild(u.sym) : SYM[u.sym] || SYM.stern; return '<i>' + h + (u.w === 'mal' || u.w === 'alle' ? '<em>×' + u.f + '</em>' : '') + '</i>'; }
  function maleListe(ziel) { window.MeileListe(ziel, L, { sym: upSym, esc: esc, zahl: zahl, SYM: SYM, knopf: function (u) { return 'data-e="kauf" data-u="' + u.id + '"'; }, name: function (i) { return D2[L.st[i].g].n; }, leer: '¡Todo comprado! Ahora sigue subiendo las estaciones.', best: best && best.u ? best.u.id : '' }); }
  function kaufeUp(u) { if (L.kaufUp(u)) { ton.spiele('up'); api.vib(18); aktual(); } else ton.spiele('nein'); }

  /* ---------- Bester Kauf ---------- */
  var best = null, bestUhr = 0; function maleBest() {
    if (offenSt >= 0 || !L.st[0].L) { bestEl.hidden = true; return; } if (performance.now() - bestUhr > 350 || !best) { bestUhr = performance.now(); best = L.besterKauf(); } bestEl.hidden = !best; if (!best) return;
    var t, p; if (best.u) { if (L.ups[best.u.id]) { best = null; return maleBest(); } t = best.u.w === 'mal' ? best.u.txt : best.u.name; p = best.u.preis; } else { var s = L.st[best.i], n = D2[s.g].n; t = s.L ? n + ': nivel ' + (s.L + 1) : welt.lang ? 'Nuevo: ' + n : n + ' – construir'; p = L.preis(best.i); } setzT(bestEl.querySelector('span'), 'bt', t); setzT(bestEl.querySelector('em'), 'bp', zahl(p));
  }

  /* ---------- Stations-Kasten ---------- */
  var FARBE = ['#8fe0b0', '#ff9a8a', '#8fd6e0', '#ffd98a', '#ffb08a', '#b9a2ff', '#7fd0ff', '#ff9fd0', '#a8e08a', '#ffc36a'], FARBE2 = ['#8a9a84', '#a98a7c', '#8299a3', '#b5a077', '#a88f74', '#8d84a0', '#7b93a3', '#a08894', '#8c9878', '#ad9468'];
  function oeffneSt(i) {
    if (!L.st[i].L && !L.baubar(i)) i = 0; offenSt = i; B.wahl = i; V.classList.add('mev-sto'); var s = L.st[i], g = D2[s.g]; stEl.hidden = false; stEl.style.setProperty('--sf', (welt.lang ? FARBE2 : FARBE)[i % 10]);
    stEl.innerHTML = '<div class="me-st-kopf"><button class="me-pf" data-e="stv" aria-label="Estación anterior">' + SYM.li + '</button><div class="me-st-bild">' + bild(s.g) + '</div><div class="me-st-n"><b class="me-t">' + g.n + '</b><span></span><div class="me-sterne"></div></div><button class="me-pf" data-e="stn" aria-label="Estación siguiente">' + SYM.re + '</button><button class="me-pf" data-e="stz" aria-label="Cerrar">' + SYM.zu + '</button></div>' +
      '<div class="me-ziel"><span class="me-bar"><u></u></span><em style="font-style:normal"></em></div><div class="me-werte"><div><b><i>' + SYM.muenze + '</i><span data-w="g"></span></b>por porción</div><div><b><i>' + SYM.uhr + '</i><span data-w="t"></span></b>' + (welt.lang ? 'Tiempo' : 'Cocción') + '</div><div><b class="me-masch"></b><span data-w="m">Máquinas</span></div></div>' + (id === 'kessel' ? '<div class="mev-wahl"><button data-e="verk"><i>' + SYM.muenze + '</i>Vender</button><button data-e="rein"><i>' + EV.kessel + '</i>Al caldero</button></div>' : '') + '<button class="me-knopf me-t" data-e="hoch"><span data-w="k"></span><i>' + SYM.muenze + '</i><span data-w="p"></span></button>';
    ['sl', 'sn', 'sz', 'sg', 'st', 'sm', 'smt', 'kn', 'kt', 'kp', 'wk'].forEach(function (k) { delete alt[k]; }); maleSt(); setTimeout(function () { if (V && offenSt === i) B.zeigeStation(i, stEl.offsetHeight + (W.classList.contains('me-quer') ? 0 : 78)); }, 0); bestEl.hidden = true; ton.spiele('klick');
  }
  function schliesseSt() { if (offenSt < 0) return; offenSt = -1; B.wahl = -1; stEl.hidden = true; V.classList.remove('mev-sto'); haltAus(); B.zurueck(); if (B.zoomStand() <= 1.001) B.gesamt(); }
  function wort(n) { var g = welt.geraet || ['Máquina', 'Máquinas']; return g[n === 1 ? 0 : 1]; }
  function maleSt() {
    var i = offenSt, s = L.st[i], A = L.art, w = function (n) { return stEl.querySelector('[data-w=' + n + ']'); }, max = s.L >= A.max, p = L.preis(i), arm = L.geld < p, j; if (!w('k')) return;
    setzT(stEl.querySelector('.me-st-n span'), 'sl', s.L ? 'Nivel ' + s.L + ' de ' + A.max : 'Estación nueva'); var n = K.marken(s.L), a = L.letzteMarke(i), zi = L.naechsteMarke(i), alle = K.marken(A.max), next = 0; if (alt.sn !== i + ':' + n) { alt.sn = i + ':' + n; var h = ''; for (j = 0; j < alle; j++) h += '<i>' + (j < n ? SYM.stern : SYM.sternleer) + '</i>'; stEl.querySelector('.me-sterne').innerHTML = h; }
    A.marken2.forEach(function (m) { if (!next && m > s.L) next = m; }); setzT(stEl.querySelector('.me-ziel em'), 'sz', !s.L ? '¡Vamos!' : max ? '¡Nivel máximo!' : zi ? 'Nivel ' + zi + ': ganancia ×2' + (next === zi ? ' + ' + wort(1) : '') : 'hasta el nivel ' + A.max); stEl.querySelector('.me-ziel u').style.width = (max ? 100 : s.L ? (s.L - a) / Math.max(1, (zi || A.max) - a) * 100 : 0) + '%';
    setzT(w('g'), 'sg', zahl(L.wert(i, Math.max(1, s.L)))); setzT(w('t'), 'st', String(Math.round(L.kochzeit(i) * 100) / 100).replace('.', ',') + ' s'); var ki = L.kisten(i), mk = s.m + ':' + ki; if (alt.sm !== mk) { alt.sm = mk; var h2 = ''; for (j = 0; j < Math.min(A.masch, s.ms.length); j++) h2 += '<i class="' + (j < s.m ? 'an' : j < s.m + ki ? 'ki' : '') + '"></i>'; stEl.querySelector('.me-masch').innerHTML = h2; setzT(w('m'), 'smt', wort(s.m)); }
    if (id === 'kessel') { var wk = !s.L ? 'x' : L.istKessel(i) ? 'k' : 'v'; if (alt.wk !== wk) { alt.wk = wk; var wa = stEl.querySelector('.mev-wahl'); wa.hidden = wk === 'x'; wa.children[0].className = wk === 'v' ? 'an' : ''; wa.children[1].className = wk === 'k' ? 'an k' : ''; } }
    var kn = stEl.querySelector('.me-knopf'), art = ki ? 'me-gelb' : max ? 'me-blau' : arm ? 'me-arm' : ''; if (alt.kn !== art + mk) { alt.kn = art + mk; kn.className = 'me-knopf me-t ' + art + (halt ? ' me-halt' : ''); kn.querySelector('i').style.display = w('p').style.display = ki || max ? 'none' : ''; } setzT(w('k'), 'kt', ki ? 'Abrir la caja' : max ? 'Todo mejorado' : s.L ? 'Mejorar' : 'Construir'); setzT(w('p'), 'kp', zahl(p));
  }
  /* Verkaufen oder in den Kessel: gilt für diese Zutat */
  function stelle(rein) {
    var i = offenSt, n = D2[L.st[i].g].n; if (!rein) { z.in[i] = 0; aktual(); return; } z.in[i] = 1; if (L.istKessel(i)) { aktual(); meld(n + ' – ahora va al caldero', EV.kessel); return; }
    if (z.tr.length < L.plaetzeTrank() && moeglich().some(function (T) { return T.p.indexOf(i) >= 0; })) { schliesseSt(); zeigeWahl(i); } else { z.in[i] = 0; ton.spiele('nein'); meld('Ninguna poción necesita ahora: ' + n, EV.kessel); }
  }
  function haltAn(i) { haltAus(); halt = { i: i, seit: performance.now(), rest: 0, n: 0 }; einmal(i, true); var k = stEl.querySelector('.me-knopf'); if (k) k.classList.add('me-halt'); }
  function haltAus() { if (!halt) return; halt = null; var k = stEl && stEl.querySelector('.me-knopf'); if (k) k.classList.remove('me-halt'); }
  function einmal(i, erst) { if (L.kisten(i) > 0) { if (erst) { L.oeffne(i); if (halt) halt.pause = performance.now() + 420; } return false; } if (!L.kaufStufe(i)) { if (erst) ton.spiele('nein'); return false; } folge++; ton.spiele('stufe', halt ? halt.n : 0); if (halt) halt.n++; B.hopp(i); return true; }
  function haltSchritt(dt) { if (!halt) return; var t = performance.now() - halt.seit; if (t < 300 || halt.pause > performance.now()) return; halt.rest += dt * (7 + Math.min(26, (t - 300) / 1000 * 9)); while (halt && halt.rest >= 1) { halt.rest--; if (!einmal(halt.i)) { halt.rest = 0; break; } } }

  /* ---------- Kessel: Tränke ansehen, brauen, abfüllen, auskippen ---------- */
  var kippSicher = -1;
  function zeigeKessel() { kippSicher = -1; fenster('kessel', 'Tu caldero', '', { pille: '<span class="me-pille" title="Corchos para embotellar"><i>' + EV.korken + '</i><b>' + X.korken + '</b></span>' }); kesselAlt = ''; maleKessel(); }
  var kesselAlt = ''; function maleKessel() {
    var fi = ovEl.querySelector('.me-fi'), pl = L.plaetzeTrank(), m = L.maxStufe(), key = z.tr.map(function (x) { return x.t + x.s; }).join() + '|' + pl + '|' + X.korken + '|' + kippSicher + '|' + X.fl.length + '|' + moeglich().length; if (!fi) return;
    if (key !== kesselAlt) {
      kesselAlt = key; var y = fi.scrollTop, h = z.tr.length ? '' : '<p class="mev-text">Elige una poción. Tu personal echa sus dos ingredientes al caldero y se hace más fuerte nivel a nivel.</p>';
      z.tr.forEach(function (x, k) { var T = E.TRANK[x.t], voll = x.s >= m; h += '<div class="mev-karte"><i>' + flasche(T) + '</i><div><b>' + T.n + '<small>' + (x.s ? 'Nivel ' + x.s + (voll ? ' – ¡lleno!' : '') : 'en preparación') + '</small></b><p>' + (x.s ? T.txt(Math.round(L.wirkung(x.t, x.s))) : T.k) + (voll ? '' : ' <u>' + (x.s ? '→ ' : '· nivel 1: ') + T.txt(Math.round(L.wirkung(x.t, x.s + 1))) + '</u>') + '</p>' + (voll ? '' : T.p.map(function (i) { return '<div class="mev-zut" style="--a:' + T.f[0] + ';--b:' + T.f[1] + '">' + bild(L.st[i].g) + '<span class="me-bar"><u></u></span><em></em></div>'; }).join('')) + '<div class="mev-klein"><button data-e="abfuellen" data-n="' + k + '"' + (x.s && X.korken ? '' : ' class="aus"') + '><i>' + EV.korken + '</i>Embotellar</button><button data-e="kipp" data-n="' + k + '"' + (kippSicher === k ? ' class="rot"' : '') + '>' + (kippSicher === k ? '¿Tirar de verdad?' : 'Vaciar') + '</button></div></div></div>'; });
      if (z.tr.length < pl) h += '<button class="me-knopf me-lila me-t" data-e="neu" style="margin-bottom:9px">' + (moeglich().length ? 'Preparar una poción' : 'Primero construye un segundo ingrediente') + '</button>'; else if (pl < 5) h += '<p class="mev-text">Hay más lugares para pociones en los premios y en el recetario.</p>';
      h += '<p class="mev-text">Con un corcho embotellas una poción para tu local normal. La poción de aquí no se pierde.</p>'; if (X.fl.length) h += '<button class="me-knopf me-blau me-t" data-e="regal">Pociones embotelladas: ' + X.fl.length + '</button>'; fi.innerHTML = h; fi.scrollTop = y;
    }
    var zu = fi.querySelectorAll('.mev-zut'), n = 0; z.tr.forEach(function (x) { if (x.s >= m) return; var br = L.brauch(x.s); [x.a, x.b].forEach(function (v) { var e = zu[n++]; if (!e) return; e.querySelector('u').style.width = Math.min(100, v / br * 100) + '%'; e.querySelector('em').textContent = Math.min(v, br) + ' / ' + br; }); });
  }
  function zeigeWahl(nur) {
    if (z.tr.length >= L.plaetzeTrank()) { zeigeKessel(); return; } var mo = moeglich(), tipp = (z.ziel || 0) < 3 ? ['flitz', 'koch', 'perfekt'].filter(function (q) { return mo.indexOf(E.TRANK[q]) >= 0; })[0] : ''; function reihe(T) { var da = z.tr.some(function (x) { return x.t === T.id; }), geht = mo.indexOf(T) >= 0; return '<button class="mev-wahlkarte' + (geht ? '' : ' zu') + '" data-e="braue" data-t="' + T.id + '"' + (geht ? '' : ' disabled') + '>' + (da ? '<em>en el caldero</em>' : T.id === tipp ? '<em class="tipp">Pista</em>' : '') + '<i>' + flasche(T) + '</i><b>' + T.n + '</b><small>' + T.k + '</small><span>' + T.p.map(function (i) { return bild(L.st[i].g, L.st[i].L ? '' : 'fehlt'); }).join('+') + '</span></button>'; }
    var l = E.TRAENKE.slice().sort(function (a, b) { function r(T) { return (mo.indexOf(T) >= 0 ? 0 : 10) + (nur !== undefined && T.p.indexOf(nur) < 0 ? 1 : 0); } return r(a) - r(b); }); fenster('wahl', '¿Qué poción?', '<p class="mev-text">Dos ingredientes hacen una poción. Lo que va al caldero se vende menos.</p><div class="mev-gitter">' + l.map(reihe).join('') + '</div>', { zurueck: ansicht === 'kessel' && !ovEl.hidden ? zeigeKessel : null });
  }
  function braue(t) { if (!L.neuerTrank(t)) return; zuFe(); schliesseSt(); ton.spiele('bauen'); api.vib(20); X.sah.trank = 1; meld(E.TRANK[t].n + ' en preparación: ' + E.TRANK[t].p.map(function (i) { return D2[L.st[i].g].n; }).join(' + '), flasche(E.TRANK[t])); stoss(E.TRANK[t], 9); aktual(); }

  /* ---------- Rezeptbuch ---------- */
  function zeigeBuch() {
    fenster('buch', 'Recetario', '<p class="mev-text">Las recetas vienen en los premios. Lo que aprendes aquí se queda para siempre, también el próximo fin de semana.</p>' + E.BUCH.map(function (b) { var s = X.buch[b.id] || 0, max = s >= b.max, p = max ? 0 : b.p(s); return '<div class="me-zeile"><i>' + { platz: EV.kessel, spar: EV.rezept, kraft: flasche(E.TRANK.koch), start: SYM.muenze, dauer: EV.korken, hoch: SYM.stern }[b.id] + '</i><span><b>' + b.n + '</b><small>' + b.t + '<br>' + b.w(s) + (max ? '' : ' → ' + b.w(s + 1)) + '</small></span>' + (max ? '<button class="me-kauf me-arm" disabled>Listo</button>' : '<button class="me-kauf me-lila' + (p > X.rez ? ' me-arm' : '') + '" data-e="lerne" data-b="' + b.id + '"><i>' + EV.rezept + '</i>' + p + '</button>') + '</div>'; }).join(''), { pille: pilleRez() });
  }
  function lerne(b) { var e = E.BUCH.filter(function (x) { return x.id === b; })[0], s = X.buch[b] || 0; if (!e || s >= e.max || e.p(s) > X.rez) { ton.spiele('nein'); return; } var y = ovEl.querySelector('.me-fi').scrollTop; X.rez -= e.p(s); X.buch[b] = s + 1; L.auffrischen(); ton.spiele('up'); api.vib(20); api.sichern(); zeigeBuch(); ovEl.querySelector('.me-fi').scrollTop = y; aktual(); }

  /* ---------- Belohnungen ---------- */
  function lohnHtml(l) { return '<span class="mev-lohn" style="flex:none">' + lohnListe(l).map(function (x) { return '<i title="' + x[2] + '">' + x[0] + '<em>' + x[1] + '</em></i>'; }).join('') + '</span>'; }
  function zeigeZiele() {
    var j = z.ziel || 0, n = Math.max(welt.ziele.length, j + 3), h = '<p class="mev-text">Ganado en total: <b style="color:var(--t)">' + zahl(L.ges) + '</b>. El dinero solo cuenta aquí, los premios te los quedas.</p>', i, s = zielStand(); for (i = Math.max(0, j - 2); i < n; i++) { var a = E.ziel(id, i); h += '<div class="mev-ziel' + (i < j ? ' fertig' : i === j ? ' jetzt' : '') + '"><u>' + (i < j ? EV.haken : a.nr) + '</u><span><b>' + zahl(a.p) + '</b>' + (i < j ? 'recogido' : i === j ? '<span class="me-bar"><u style="width:' + (s.linear * 100).toFixed(1) + '%"></u></span>' : 'por ganar') + '</span>' + (i === j && s.da ? '<button class="me-kauf" data-e="ziel">Recoger</button>' : lohnHtml(a.l)) + '</div>'; }
    fenster('ziele', 'Premios', h + '<p class="mev-text">Después sigue sin fin.</p>');
  }
  function hole() {
    var s = zielStand(); if (!s.da) { zeigeZiele(); return; } var zs = [], l = {}, k, n = 0; while (n < 6 && zielStand().da) { s = zielStand(); gutschreiben(s.a.l, z); for (k in s.a.l) l[k] = (l[k] || 0) + s.a.l[k]; zs.push(s.a.nr); z.ziel = (z.ziel || 0) + 1; n++; }
    ton.spiele('fertig'); api.vib([30, 60, 30]); api.konfetti(); schliesseSt(); L.sichere(); api.sichern(); var nx = zielStand().a; fenster('lohn', n > 1 ? n + ' premios' : 'Premio ' + zs[0] + '!', '<div class="me-fest">' + beute(l) + (l.platz ? '<p>¡Ahora puedes preparar una poción más!</p>' : l.r && !X.sah.buch ? '<p>En el recetario mejoras tus pociones para siempre.</p>' : l.o && !X.sah.korken ? '<p>Con el corcho embotellas una poción para tu local normal.</p>' : '<p>Próximo premio con ' + zahl(nx.p) + '.</p>') + '<button class="me-knopf me-t" data-e="zu">¡Súper!</button></div>', { mitte: 1 }); if (l.o) X.sah.korken = 1; alt.los = null; aktual();
  }
  function schatz() { if (!L.schatz) return; var g = L.schatzWert(), n = L.schatz.n; L.schatz = null; L.geld += g; L.ges += g; z.kisten = (z.kisten || 0) + n; var ed = z.kisten % 5 < n ? 2 : 0; M.edel += ed; ton.spiele('selten', 1); api.vib(25); var o = w3.schatzOrt, p = B.auf(o.x, 0.5, o.z); for (var i = 0; i < 12; i++) muenze(p); meld('+' + zahl(g) + (ed ? ' y ' + ed + ' gemas' : ''), id === 'hafen' ? EV.truhe : EV.paket); aktual(); }

  /* ---------- Umrühren, Bimmeln, Glöckchen ---------- */
  function schub() { if (L.schub > 0) return; if (z.lad < 1) { ton.spiele('nein'); meld('Cargando: ' + Math.round(z.lad * 100) + ' %', id === 'kessel' ? EV.loeffel : EV.glocke); return; } z.lad = 0; L.schub = 12; L.auffrischen(); ton.spiele('glocke'); api.vib([20, 40, 20]); meld(id === 'kessel' ? (z.tr.some(function (x) { return x.s; }) ? '¡Durante 12 segundos todas las pociones valen el doble!' : '¡Durante 12 segundos todo va más rápido!') : '¡Durante 12 segundos todo va mucho más rápido!', id === 'kessel' ? EV.kessel : EV[id]); if (id === 'kessel') z.tr.forEach(function (x) { if (x.s) stoss(E.TRANK[x.t], 7); }); aktual(); }

  var ZEIGE = Bi('<path d="M12 3v15M6 12.500l6 6 6-6" stroke="#fff" stroke-width="3.200" fill="none" stroke-linecap="round" stroke-linejoin="round"/>');
  function zeigeHilfe(erst) {
    function r(s, t, u) { return '<div class="me-zeile"><i>' + s + '</i><span><b>' + t + '</b><small>' + u + '</small></span></div>'; } var h = '<p class="mev-text">' + (id === 'kessel' ? 'Diez ingredientes, diez pociones. La ropa, las mascotas y los ayudantes no cuentan aquí, la bóveda sí.' : 'Aquí empiezas de cero. La ropa y las mascotas no cuentan, la bóveda sí.') + '</p>';
    if (id === 'kessel') h += r(bild('ez_feder'), 'Construir y vender ingredientes', 'Toca una estación y mantén pulsado el botón, como en tu local.') + r(ZEIGE, 'Desliza hacia abajo', 'La casa de la bruja es larga. Al fondo espera el sótano con cuatro ingredientes secretos.') + r(EV.kessel, 'Preparar pociones', 'Toca el signo más de arriba y elige una poción. Dos ingredientes irán al caldero.') + r(flasche(E.TRANK.doppel), 'Cada vez más fuerte', 'Cuantos más ingredientes, más nivel. Cada poción llena la pantalla con sus burbujas.') + r(EV.loeffel, 'Remover', 'Durante 12 segundos todo vale el doble.');
    else if (id === 'hafen') h += r(bild('eh_krebs'), 'Pescar y cosechar', 'Toca una estación y mantén pulsado el botón, como en tu local.') + r(ZEIGE, 'Desliza hacia abajo', 'El muelle es largo. Al fondo hay dos islas y tu personal va remando.') + r(EV.hafen, 'Llegan los barcos', 'En «Mejorar» construyes muelles. Entonces los clientes llegan en barco y piden desde el agua.') + r(EV.truhe, 'Dar de comer a los piratas', 'Cuando los seis piratas están llenos, dejan un cofre del tesoro: ¡tócalo!') + r(EV.glocke, 'Campana', 'Durante 12 segundos todos corren y cocinan mucho más rápido.');
    else h += r(EV.schlitten, 'Llega el trineo', 'Trae muchos clientes hambrientos a la vez.') + r(bild('ev_lebkuchen'), 'Cumplir deseos', 'Arriba ves lo que todos desean. Vende lo suficiente y recibes un regalo.') + r(EV.paket, 'Toca el regalo', 'Trae mucho dinero y, en uno de cada cinco, también gemas.') + r(EV.weihnacht, 'El árbol se ilumina', 'Con cada premio se encienden más luces.') + r(EV.glocke, 'Campanitas', 'Durante 12 segundos todos corren y cocinan mucho más rápido.');
    fenster('hilfe', erst ? welt.n : 'Cómo se juega', h + '<button class="me-knopf me-t" data-e="zu" style="margin-top:4px">' + (erst ? '¡Vamos!' : 'Entendido') + '</button>', { mitte: 1 });
  }

  /* ================= Farbblasen: für jeden Trank steigen Blasen in seiner Farbe durchs ganze Bild ================= */
  var kugel = {}; function blasenBild(f) { if (kugel[f[0]]) return kugel[f[0]]; var c = document.createElement('canvas'), x; c.width = c.height = 96; x = c.getContext('2d'); x.globalAlpha = 0.5; x.fillStyle = f[0]; x.beginPath(); x.arc(48, 48, 42, 0, 7); x.fill(); x.globalAlpha = 0.95; x.lineWidth = 5; x.strokeStyle = f[1]; x.beginPath(); x.arc(48, 48, 42, 0, 7); x.stroke(); x.globalAlpha = 0.8; x.strokeStyle = '#ffffff'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.arc(48, 48, 29, 3.5, 4.5); x.stroke(); return (kugel[f[0]] = c); }
  function ort(o, y) { return B.auf(o.x, y, o.z); }
  function blase(T, p, wild) { if (blasen.length > 34) return; var a = Math.random() * 6.3; blasen.push({ T: T, x: p[0] + Math.cos(a) * 14, y: p[1], r: 5 + Math.pow(Math.random(), 1.7) * 17, vx: (Math.random() - 0.5) * (wild ? 210 : 105), vy: -(36 + Math.random() * 46) * (wild ? 1.5 : 1), t: 0, ph: Math.random() * 6, d: 5 + Math.random() * 4 }); }
  function stoss(T, n) { if (!L.kessel) return; var p = ort(L.kessel, 2.1); for (var i = 0; i < n; i++) blase(T, p, true); }
  function muenze(p) { var a = -PI / 2 + (Math.random() - 0.5) * 2.2, v = 130 + Math.random() * 170; fliegt.push({ art: 'm', x: p[0], y: p[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: 0.9 }); }
  var spuck = 0; function maleBlasen(dt) {
    var b = bl._b || [1, 1], s = bl._s || 1, i, o; bx.setTransform(s, 0, 0, s, 0, 0); bx.clearRect(0, 0, b[0], b[1]); if (id === 'kessel') { var tr = z.tr.filter(function (x) { return x.s > 0; }), rate = 0; tr.forEach(function (x) { rate += 0.5 + x.s * 0.09; }); rate = Math.min(4.2, rate) * (L.schub > 0 ? 2.2 : 1); spuck += dt * rate; if (spuck >= 1 && tr.length) { spuck = 0; var ges = 0, r; tr.forEach(function (x) { ges += x.s + 2; }); r = Math.random() * ges; for (i = 0; i < tr.length && r > tr[i].s + 2; i++) r -= tr[i].s + 2; blase(E.TRANK[(tr[i] || tr[0]).t], ort(L.kessel, 2.1)); } }
    for (i = blasen.length - 1; i >= 0; i--) { o = blasen[i]; o.t += dt; o.vx *= 1 - dt * 0.35; o.x += (o.vx + Math.sin(o.t * 1.9 + o.ph) * 17) * dt; o.y += o.vy * dt; if (o.y < -30 || o.t > o.d * 2 || o.x < -40 || o.x > b[0] + 40) { blasen.splice(i, 1); continue; } var al = Math.min(1, o.t * 3) * Math.min(1, Math.max(0, (o.y + 20) / 130)) * 0.8, g = o.r * Math.min(1, 0.4 + o.t * 1.2); bx.globalAlpha = al; bx.drawImage(blasenBild(o.T.f), o.x - g, o.y - g, g * 2, g * 2); }
    for (i = fliegt.length - 1; i >= 0; i--) { o = fliegt[i]; o.t += dt; var f = o.t / o.d; if (f >= 1) { fliegt.splice(i, 1); continue; } if (o.art === 'm') { o.vy += 620 * dt; o.x += o.vx * dt; o.y += o.vy * dt; bx.globalAlpha = Math.min(1, (1 - f) * 3); window.MeileStil.muenze(bx, o.x, o.y, 7.5); } else { var x = o.x + (o.zx - o.x) * f, y = o.y + (o.zy - o.y) * f - Math.sin(f * PI) * 34, im = bilder[o.g], gr = o.gr * (1 - f * 0.3); bx.globalAlpha = 1; if (im && im.complete && im.naturalWidth) { bx.save(); bx.translate(x, y); bx.rotate(f * 5); bx.drawImage(im, -gr / 2, -gr / 2, gr, gr); bx.restore(); } } }
    bx.globalAlpha = 1;
  }

  /* ================= Ablauf ================= */
  function ereignis(e) {
    B.melde(e); if (tagG) tagG.ereignis(e); var a = e.a, T, s; if (a === 'muenze') ton.spiele('muenze', e.q); else if (a === 'stern') { ton.spiele('stern'); api.vib(25); } else if (a === 'gebaut') { ton.spiele('bauen'); api.vib(20); if (welt.lang && offenSt < 0 && e.i !== undefined) B.zeigeStation(e.i, feld.clientHeight * 0.36); } else if (a === 'maschine') ton.spiele('kiste'); else if (a === 'neu') ton.spiele('neu'); else if (a === 'trinkweg') { if (!e.tier && !e.still) ton.spiele('trink'); }
    else if (a === 'wurf') { var p = B.auf(e.x, 0.8, e.z), k = ort(L.kessel, 2.05), m = Math.abs(B.auf(1, 0, 0)[0] - B.auf(0, 0, 0)[0]); for (s = 0; s < e.n; s++) fliegt.push({ art: 'z', g: L.st[e.i].g, x: p[0] + s * 7, y: p[1], zx: k[0] + (Math.random() - 0.5) * m, zy: k[1], t: -s * 0.06, d: 0.42, gr: Math.max(28, m * 1.05) }); }
    else if (a === 'trank') { T = E.TRANK[e.t]; stoss(T, 13); ton.spiele('stern'); api.vib(20); meld(T.n + ' nivel ' + e.s + ': ' + T.txt(Math.round(L.wirkung(e.t, e.s))), flasche(T)); }
    else if (a === 'boot') { ton.spiele('glocke'); api.vib(20); meld(e.o.b.pirat ? '¡Al abordaje! El barco pirata atraca en tu muelle' : 'Un barco atraca en tu muelle', EV.hafen); hin(e.o.b.x < 6 ? 2 : 0, e.o.z); } else if (a === 'piraten') { ton.spiele('fertig'); api.vib(20); } else if (a === 'wagen') { if (e.nr < 3) ton.spiele('glocke'); } else if (a === 'truppSatt') { if (e.gut) { ton.spiele('fertig'); api.vib(20); } } else if (a === 'wunsch') { ton.spiele('fertig'); api.vib(20); }
    else if (a === 'max') { s = L.st[e.i].g; meld(D2[s].n + ' – ¡nivel máximo!', null, s); }
  }
  /* sanft zu einer Zeile der langen Karte wischen */
  function hin(q, z0) { if (offenSt >= 0 || !ovEl.hidden) return; var p = B.auf(L.karte.W / 2, 0, z0), mi = feld.clientHeight * 0.52; if (p[1] > feld.clientHeight - 130 || p[1] < 170) B.zieh(0, mi - p[1]); }
  function weltSchritt(dt) { haltSchritt(dt); L.schritt(dt); if (L.schub <= 0 || !L.schub) z.lad = Math.min(1, z.lad + dt / 50); var e = L.ev, i; if (e.length) { L.ev = []; for (i = 0; i < e.length; i++) ereignis(e[i]); } }
  function lauf(j) {
    raf = 0; if (!V) return; if (document.hidden || !V.isConnected) { if (!tief) { tief = true; sichere(); api.sichern(); } letzt = 0; planen(); return; } if (tief) { tief = false; offline(); } var dt = letzt ? Math.min(0.1, (j - letzt) / 1000) : 0.016; letzt = j;
    if (Date.now() > ev.bis) { var nm = welt.n; schliesse(); api.heim(); api.meld(nm + ' ha terminado. ¡Hasta la próxima!', EV[id]); return; }
    weltSchritt(dt); w3.schritt(dt); B.male(dt); maleBlasen(dt); uhrUi -= dt; if (uhrUi <= 0) { uhrUi = halt ? 0.05 : 0.14; aktual(); zeigeFinger(); } uhrSpar += dt; if (uhrSpar > 6) { uhrSpar = 0; sichere(); api.sichern(); } planen();
  }
  function planen() { if (!raf && V) raf = requestAnimationFrame(lauf); }
  function raender() { var qu = W.classList.contains('me-quer'); if (B) B.raender(qu ? { o: 44, u: 14, l: 62, r: 92 } : { o: 144 + Math.max(welt.wagen || welt.boote ? 60 : 0, Math.min(150, V.clientHeight - 720)), u: 96, l: 6, r: 6 }); }
  function groesse() { if (!V) return; var b = feld.getBoundingClientRect(), s = Math.min(2, window.devicePixelRatio || 1); if (!b.width) return; var vor = breit; breit = W.classList.contains('me-breit'); if (breit && !vor && ansicht === 'verb') zuFe(); bl._b = [b.width, b.height]; bl._s = s; bl.width = Math.round(b.width * s); bl.height = Math.round(b.height * s); bl.style.width = b.width + 'px'; bl.style.height = b.height + 'px'; B.groesse(); raender(); aktual(true); reiheAlt = ''; maleReihe(); var lage = (b.width / 60 | 0) + ':' + (b.height / 90 | 0); if (welt.lang && lageAlt && lage !== lageAlt) langeSicht(B, L, feld, true); lageAlt = lage; zeigeFinger(); }

  /* Einführung: ein Finger zeigt auf das, was als Nächstes dran ist */
  function zeigeFinger() {
    var p = null, r = V.getBoundingClientRect(), b; if (ovEl.hidden && !halt) { if (!L.st[0].L || L.st[0].L < 3 && !X.sah.trank && id === 'kessel') { if (offenSt === 0) { if (L.geld >= L.preis(0)) { b = stEl.querySelector('.me-knopf').getBoundingClientRect(); p = [b.left - r.left + b.width * 0.72, b.top - r.top + b.height * 0.45]; } } else if (offenSt < 0 && L.geld >= L.preis(0)) { b = B.auf(L.st[0].schild.x, 0.3, L.st[0].schild.z); p = [b[0] - 4, b[1] + 6]; } } else if (id === 'kessel' && !X.sah.trank && !z.tr.length && moeglich().length && offenSt < 0) { b = reiheEl.querySelector('.leer'); if (b) { b = b.getBoundingClientRect(); p = [b.left - r.left + b.width * 0.55, b.top - r.top + b.height * 0.6]; } } }
    if (p && !finger) { finger = api.el('<div class="me-finger">' + EV.finger + '</div>'); V.appendChild(finger); } if (finger) { finger.hidden = !p; if (p) { finger.style.left = p[0] + 'px'; finger.style.top = p[1] + 'px'; } }
  }

  /* ---------- Tippen, Ziehen, Zoomen ---------- */
  function pos(e) { var b = feld.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
  function tippe(x, y) {
    var p, m = Math.abs(B.auf(1, 0, 5)[0] - B.auf(0, 0, 5)[0]); if (L.schatz && w3.schatzOrt) { p = B.auf(w3.schatzOrt.x, 0.4, w3.schatzOrt.z); if (Math.hypot(p[0] - x, p[1] - y) < Math.max(34, m)) { schatz(); return; } }
    var t = B.tippe(x, y); if (t && t.art === 'trink') { L.nimmTrinkBei(t.k); api.vib(10); return; } if (t && t.art === 'kiste') { L.oeffne(t.i); api.vib(20); return; } if (L.kessel) { p = ort(L.kessel, 1.2); if (Math.hypot(p[0] - x, (p[1] - y) * 0.9) < m * 1.75) { schliesseSt(); ton.spiele('klick'); if (z.tr.length || !moeglich().length) zeigeKessel(); else zeigeWahl(); return; } } if (!t || id === 'kessel' && t.art === 'station' && !L.st[t.i].L && t.i !== B.naechste && !(L.baubar(t.i) && L.geld >= L.preis(t.i))) { schliesseSt(); return; } if (t.art === 'station') oeffneSt(t.i);
  }
  /* App weggewischt oder zugemacht: sofort speichern (im Hintergrund läuft kein Bild mehr); beim Zurückkommen rechnet lauf() die Zeit dazwischen aus */
  function wegWisch(e) { if (!V || !L || tief || !(document.hidden || e.type === 'pagehide')) return; tief = true; sichere(); api.sichern(); }
  function lausche(an) {
    document[an ? 'addEventListener' : 'removeEventListener']('visibilitychange', wegWisch); window[an ? 'addEventListener' : 'removeEventListener']('pagehide', wegWisch);
    if (!an) { window.removeEventListener('keydown', taste, true); window.removeEventListener('keyup', tasteHoch, true); window.removeEventListener('pointerup', haltAus); window.removeEventListener('blur', haltAus); if (ro) ro.disconnect(); ro = null; return; }
    feld.addEventListener('pointerdown', function (e) { try { feld.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } var p = pos(e); fin[e.pointerId] = p; if (Object.keys(fin).length === 1) { zieht = false; start0 = p; } else { zieht = true; var k = Object.keys(fin); abst = Math.hypot(fin[k[0]][0] - fin[k[1]][0], fin[k[0]][1] - fin[k[1]][1]); } });
    feld.addEventListener('pointermove', function (e) { if (!fin[e.pointerId]) return; var p = pos(e), a = fin[e.pointerId], k = Object.keys(fin); if (k.length > 1) { fin[e.pointerId] = p; var d = Math.hypot(fin[k[0]][0] - fin[k[1]][0], fin[k[0]][1] - fin[k[1]][1]); if (abst > 10) B.zoom(d / abst, (fin[k[0]][0] + fin[k[1]][0]) / 2, (fin[k[0]][1] + fin[k[1]][1]) / 2); abst = d; B.zieh((p[0] - a[0]) / 2, (p[1] - a[1]) / 2); return; } if (!zieht && Math.hypot(p[0] - start0[0], p[1] - start0[1]) < 9) return; zieht = true; B.zieh(p[0] - a[0], p[1] - a[1]); fin[e.pointerId] = p; });
    function hoch(e) { if (!fin[e.pointerId]) return; var p = fin[e.pointerId], allein = Object.keys(fin).length === 1; delete fin[e.pointerId]; if (allein && !zieht && e.type === 'pointerup') tippe(p[0], p[1]); } feld.addEventListener('pointerup', hoch); feld.addEventListener('pointercancel', hoch); feld.addEventListener('wheel', function (e) { e.preventDefault(); if (welt.lang && !e.ctrlKey) { B.zieh(0, -e.deltaY * 0.9); return; } var p = pos(e); B.zoom(Math.exp(-e.deltaY * 0.0014), p[0], p[1]); }, { passive: false });
    V.addEventListener('pointerdown', function (e) { e.stopPropagation(); var b = e.target.closest('[data-e=hoch]'), be = e.target.closest('[data-e=best]'); if (b && offenSt >= 0) { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } haltAn(offenSt); aktual(); } else if (be && best && !best.u) { try { be.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } haltAn(best.i); aktual(); } });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { V.addEventListener(n, function (e) { e.stopPropagation(); haltAus(); }); }); V.addEventListener('click', klick); window.addEventListener('keydown', taste, true); window.addEventListener('keyup', tasteHoch, true); window.addEventListener('pointerup', haltAus); window.addEventListener('blur', haltAus); if (window.ResizeObserver) { ro = new ResizeObserver(function () { setTimeout(groesse, 0); }); ro.observe(V); }
  }
  var ro = null, lageAlt = '';
  function klick(e) {
    e.stopPropagation(); var b = e.target.closest('button'); if (!b) { if (e.target === ovEl && !ovEl._fest) { ton.spiele('klick'); zuX(); } return; } var a = b.dataset.e, n = +b.dataset.n; if (!a) return; if (['hoch', 'best', 'schub', 'schatz', 'kauf', 'braue', 'lerne', 'ziel', 'raus'].indexOf(a) < 0) ton.spiele('klick');
    if (a === 'raus') raus(); else if (a === 'zu') zuX(); else if (a === 'hilfe') zeigeHilfe(); else if (a === 'tag') tagG.zeige(); else if (a === 'ziel') hole(); else if (a === 'ziele') zeigeZiele(); else if (a === 'verb') { if (!breit) { fenster('verb', 'Mejorar', ''); aktual(); } } else if (a === 'kauf') kaufeUp(b.dataset.u); else if (a === 'schub') schub(); else if (a === 'schatz') schatz(); else if (a === 'regal') zeigeRegal();
    else if (a === 'kessel') zeigeKessel(); else if (a === 'neu') { if (moeglich().length || !L.st[0].L || !L.st[1].L) zeigeWahl(); else zeigeKessel(); } else if (a === 'braue') braue(b.dataset.t); else if (a === 'buch') { X.sah.buch = 1; zeigeBuch(); } else if (a === 'lerne') lerne(b.dataset.b); else if (a === 'verk') stelle(false); else if (a === 'rein') stelle(true);
    else if (a === 'kipp') { if (kippSicher === n) { L.kippe(n); kippSicher = -1; reiheAlt = ''; ton.spiele('trink'); aktual(); } else { kippSicher = n; maleKessel(); } }
    else if (a === 'abfuellen') { var x = z.tr[n]; if (!x || !x.s) { ton.spiele('nein'); meld('La poción tiene que llegar primero al nivel 1', EV.korken); return; } if (!X.korken) { ton.spiele('nein'); meld('Los corchos vienen en los premios', EV.korken); return; } X.korken--; X.fl.push({ t: x.t, s: x.s }); X.sah.regal = 0; ton.spiele('kiste'); api.vib(20); meld(E.TRANK[x.t].n + ' ya está embotellada. Tómala en tu local', flasche(E.TRANK[x.t])); api.sichern(); zeigeKessel(); }
    else if (a === 'best') { if (best && best.u) kaufeUp(best.u.id); best = null; maleBest(); } else if (a === 'stz') schliesseSt(); else if (a === 'stv' || a === 'stn') { var g = Math.min(L.st.length, L.st.filter(function (s) { return s.L; }).length + 1); oeffneSt((offenSt + (a === 'stn' ? 1 : g - 1)) % g); }
  }
  function zurueck() { if (!V) return false; if (!ovEl.hidden) { if (!ovEl._fest) zuX(); return true; } if (offenSt >= 0) { schliesseSt(); return true; } return false; }
  function taste(e) { if (!V) return; if (e.key === 'Escape') { if (!zurueck()) raus(); } else if (offenSt >= 0 && ovEl.hidden && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) stEl.querySelector('[data-e=' + (e.key === 'ArrowRight' ? 'stn' : 'stv') + ']').click(); else if (offenSt >= 0 && ovEl.hidden && e.key === ' ') { if (!e.repeat) haltAn(offenSt); } else return; e.preventDefault(); e.stopImmediatePropagation(); }
  function tasteHoch(e) { if (V && e.key === ' ') haltAus(); }

  /* solange das Event zu ist: abgelaufene Flasche beenden */
  function schritt() { if (M.flasche && M.flasche.bis < Date.now()) { var n = E.TRANK[M.flasche.t]; delete M.flasche; if (api.L()) api.L().auffrischen(); if (n) api.meld(n.n + ' se ha terminado', flasche(n)); } }
  return { liste: liste, oeffne: oeffne, schritt: schritt, zu: schliesse, offen: function () { return !!V; }, zurueck: zurueck,
    _pruef: function () { return { X: X, L: function () { return L; }, B: function () { return B; }, z: function () { return z; }, w: function () { return w3; }, st: function () { return offenSt; }, oeffneSt: oeffneSt, zeit: function (t, dt) { dt = dt || 0.05; for (var i = 0; i < t; i += dt) weltSchritt(dt); aktual(true); }, bild: function (n) { for (var i = 0; i < (n || 1); i++) { weltSchritt(1 / 30); w3.schritt(1 / 30); B.male(1 / 30); maleBlasen(1 / 30); } aktual(true); }, blasen: function () { return blasen.length; } }; } };
};
})();
/* ================= Imbiss-Meile (Neubau 24.12.2026) – Oberfläche und Ablauf =================
   Station antippen → Kasten geht auf → Knopf gedrückt halten → läuft hoch. Alles andere: Verbesserungen, Ausrüstung, Kisten, Karte. */
(function () {
'use strict';
var K = window.MeileKern, D = window.MeileDaten;

/* ---------- Symbole (selbst gezeichnet) ---------- */
function Bi(inhalt, vb) { return '<svg viewBox="0 0 ' + (vb || '24 24') + '" aria-hidden="true">' + inhalt + '</svg>'; }
var SYM = {
  muenze: Bi('<circle cx="12" cy="12.6" r="10" fill="#b8740f"/><circle cx="12" cy="11.6" r="10" fill="#ffc933"/><circle cx="12" cy="11.6" r="7" fill="none" stroke="#fff1b0" stroke-width="1.7"/><path d="M9 8.2h6M9 11.6h5M9 15h6M9 8v7.2" stroke="#b8740f" stroke-width="2" stroke-linecap="round" fill="none"/>'),
  edel: Bi('<path d="M6.5 3.5h11L22 9.5 12 21.5 2 9.5z" fill="#7a4be0"/><path d="M6.5 3.5h11L22 9.5H2z" fill="#b18bff"/><path d="M8.6 9.5 12 3.5l3.4 6L12 21.5z" fill="#9a6cf5"/><path d="M8.6 9.5 12 3.5l3.4 6z" fill="#dcc9ff"/>'),
  hammer: Bi('<path d="m13.2 10.8-8.9 8.7a1.7 1.7 0 0 0 2.4 2.4l8.8-8.8z" fill="#d08a4a"/><path d="M9.4 3.4c3.3-1.6 7-1 9.2 1.3l.9 1.1 1.4.2 1.9 2-3.9 3.8-1.9-1.8-.1-1.5-1-.9-3.2 3.1-2.6-2.6 2.2-2.2C11.600 4.700 10.600 4 9.400 3.400z" fill="#8d9bb0"/>'),
  hoch: Bi('<path d="M12 20V5M5.500 11.200 12 4.500l6.500 6.700" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'),
  karte: Bi('<path d="M3 6.200 9 4l6 2.200L21 4v13.800L15 20l-6-2.200L3 20zM9 4v13.800M15 6.200V20" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'),
  hemd: Bi('<path d="M8.600 3.500 3.500 6 2.300 10.800l3.700.9V20.500h12v-8.800l3.700-.9L20.500 6l-5.100-2.500c-.5 1.500-1.800 2.400-3.400 2.400s-2.900-.9-3.400-2.400z" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'),
  kiste: Bi('<path d="M4 11v8.500a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V11M2.800 7.200h18.400V11H2.800zM12 7.200v13.300" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M12 7.200c-3.200 0-5.400-1-5-2.800.5-1.900 3.900-1.300 5 2.800 1.100-4.100 4.500-4.700 5-2.800.4 1.800-1.800 2.800-5 2.800z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'),
  glocke: Bi('<path d="M13.500 2.500 5 13.500h6l-1 8 8.500-11.500h-6z" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'),
  rad: Bi('<path d="M4 7h9M18.500 7H20M4 17h1.500M11 17h9" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="15.700" cy="7" r="2.600" stroke="currentColor" stroke-width="1.900" fill="none"/><circle cx="8.300" cy="17" r="2.600" stroke="currentColor" stroke-width="1.900" fill="none"/>'),
  zu: Bi('<path d="m5.500 5.500 13 13M18.500 5.500l-13 13" stroke="currentColor" stroke-width="3.600" stroke-linecap="round"/>'),
  li: Bi('<path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'),
  re: Bi('<path d="m9 5 7 7-7 7" stroke="currentColor" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'),
  stern: Bi('<path d="m12 1.800 3.100 6.500 7.100 1-5.200 5 1.300 7.100L12 18l-6.300 3.400L7 14.300l-5.200-5 7.100-1z" fill="#f2c55c" stroke="#fbe3a0" stroke-width=".8" stroke-linejoin="round"/>'),
  sternleer: Bi('<path d="m12 1.800 3.100 6.500 7.100 1-5.200 5 1.300 7.100L12 18l-6.300 3.400L7 14.300l-5.200-5 7.100-1z" fill="#38415f" stroke="#59658a" stroke-width="1.200" stroke-linejoin="round"/>'),
  schloss: Bi('<path d="M7 10V7.500a5 5 0 0 1 10 0V10" stroke="#8d9bb0" stroke-width="2.600" fill="none"/><rect x="4.500" y="10" width="15" height="11" rx="3" fill="#8d9bb0"/><circle cx="12" cy="15.300" r="1.900" fill="#fff"/>'),
  uhr: Bi('<circle cx="12" cy="12.500" r="9.500" fill="#fff" stroke="#6b7a94" stroke-width="2"/><path d="M12 7v5.700l3.600 2.200" stroke="#ff5a4a" stroke-width="2.200" stroke-linecap="round" fill="none"/>'),
  haken: Bi('<path d="m4.500 12.500 5 5 10-11" stroke="currentColor" stroke-width="3.800" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'),
  lampe: Bi('<path d="M12 2a7 7 0 0 0-4 12.700c.8.600 1.200 1.300 1.200 2.300h5.600c0-1 .4-1.700 1.200-2.300A7 7 0 0 0 12 2z" fill="#ffd84a"/><path d="M9.500 18.500h5M10.300 21h3.400" stroke="#6b7a94" stroke-width="2" stroke-linecap="round"/>'),
  laut: Bi('<path d="M3 9v6h4l5.500 4.500v-15L7 9z" fill="#fff"/><path d="M15.500 8.500a5 5 0 0 1 0 7M18 5.500a9 9 0 0 1 0 13" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none"/>'),
  note: Bi('<path d="M9 17.500V5l11-2v12.500" stroke="#fff" stroke-width="2.200" fill="none"/><ellipse cx="6.400" cy="17.700" rx="3.200" ry="2.600" fill="#fff"/><ellipse cx="17.400" cy="15.700" rx="3.200" ry="2.600" fill="#fff"/>'),
  heim: Bi('<path d="M3.500 11.500 12 4l8.500 7.500M5.800 9.800V20h12.400V9.800M10 20v-5.500h4V20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'),
  topf: Bi('<path d="M4 9h16v8.500a3.500 3.500 0 0 1-3.500 3.500h-9A3.500 3.500 0 0 1 4 17.500z" fill="#8d9bb0"/><path d="M1.800 10.500h20.400" stroke="#6b7a94" stroke-width="2.400" stroke-linecap="round"/><path d="M8.500 6.500c-1-1.300 1-2 0-3.500M12.300 6.500c-1-1.300 1-2 0-3.500M16 6.500c-1-1.300 1-2 0-3.500" stroke="#ff9a4a" stroke-width="1.700" stroke-linecap="round" fill="none"/>'),
  zahn: Bi('<path d="m10.300 2-.6 2.500-1.800.8-2.200-1.400-2.400 2.400 1.400 2.200-.8 1.800-2.500.6v3.400l2.500.6.8 1.800-1.400 2.200 2.400 2.400 2.200-1.400 1.800.8.6 2.500h3.400l.6-2.500 1.800-.8 2.200 1.400 2.400-2.400-1.400-2.200.8-1.800 2.500-.6v-3.400l-2.500-.6-.8-1.800 1.400-2.200-2.400-2.400-2.200 1.400-1.800-.8-.6-2.500z" fill="#5f9ad8"/><circle cx="12" cy="12" r="3.700" fill="#fff"/>'),
  futter: Bi('<path d="M7.500 9.500a3 3 0 1 0-4.200 2.800A3 3 0 1 0 7 15.500l8.500-4a3 3 0 1 0 4.700-3.200A3 3 0 1 0 15.700 5.300z" fill="#e0a860" stroke="#a8702c" stroke-width="1.200" transform="rotate(8 12 12)"/>'),
  liste: Bi('<path d="M4 6.500 5.500 8 8.300 5M4 13l1.500 1.500 2.800-3M4 19.500 5.500 21l2.800-3M12 6.500h8M12 13h8M12 19.500h8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'),
  neustart: Bi('<path d="M6.500 8A7.800 7.800 0 1 1 4.300 13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="m3 3.500.7 6.700 6.200-2.500z" fill="currentColor"/>')
};
/* Symbole der Verbesserungen: Koch, Bedienung, Gast, Auto, Schuhe, Zeit, alle */
function kopfSvg(mitte, haut) { return Bi('<circle cx="24" cy="29" r="13" fill="' + (haut || '#f3c6a0') + '"/><path d="M8 48c0-8 7-11 16-11s16 3 16 11z" fill="#fff"/><circle cx="19.500" cy="30" r="2" fill="#2c3350"/><circle cx="28.500" cy="30" r="2" fill="#2c3350"/><path d="M20 34.500c1.200 1.800 6.800 1.800 8 0" stroke="#8a3a30" stroke-width="1.800" fill="none" stroke-linecap="round"/>' + mitte, '48 48'); }
SYM.koch = kopfSvg('<path d="M14 22c-6-1-8-9-1-11 1-6 9-7 11-3 3-4 11-2 11 3 6 2 5 10-1 11v3H14z" fill="#fff" stroke="#c9d3e0" stroke-width="1.500"/>');
SYM.helfer = SYM.koch;
SYM.service = kopfSvg('<path d="M11.500 24c0-9 5.500-13 12.500-13s12.500 4 12.500 13z" fill="#ff5a4a"/><path d="M9 25h30" stroke="#c93a2c" stroke-width="4" stroke-linecap="round"/>', '#d99e74');
SYM.gast = Bi('<circle cx="16" cy="17" r="8" fill="#d99e74"/><path d="M4 40c0-9 5-13 12-13s12 4 12 13z" fill="#3d8be0"/><circle cx="33" cy="19" r="7.500" fill="#f3c6a0"/><path d="M22 42c0-9 4-13 11-13s11 4 11 13z" fill="#ffb02e"/><path d="M8.500 15c0-6 3-8 7.500-8s7.500 2 7.500 8c-4-3-10-3-15 0z" fill="#3a2718"/><path d="M26 18c0-6 3-7.500 7-7.500s7 1.500 7 7.500c-4-3-9-3-14 0z" fill="#b5452a"/>', '48 48');
SYM.auto = Bi('<path d="M7 27l4-10c1-2.500 3-4 6-4h13c3 0 5 1.500 6.500 4l4.500 9 2 2v9H5v-8z" fill="#4fae5a"/><path d="M13 25l3-7h7v7zM26 18h5c1.500 0 2.500.700 3.200 2l2.500 5H26z" fill="#dff1fa"/><circle cx="14" cy="37" r="5" fill="#2c3350"/><circle cx="35" cy="37" r="5" fill="#2c3350"/><circle cx="14" cy="37" r="2" fill="#fff"/><circle cx="35" cy="37" r="2" fill="#fff"/>', '48 48');
SYM.zeit = Bi('<circle cx="24" cy="26" r="17" fill="#fff" stroke="#ff7a3a" stroke-width="4"/><path d="M24 15v11l8 5" stroke="#2c3350" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M19 4h10" stroke="#ff7a3a" stroke-width="4" stroke-linecap="round"/>', '48 48');
function brot(a, b, c, x, y, s) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M6 21C6 11 13 6 24 6s18 5 18 15z" fill="' + a + '"/><path d="M4 24.500c3-3 6 2 10 0s6-2 10 0 6 2 10 0 7-3 10 0v4H4z" fill="' + b + '"/><path d="M6 31h36v3c0 4-3 7-7 7H13c-4 0-7-3-7-7z" fill="' + c + '"/><path d="M12 17c1.500-3.500 5-5.500 9-6" stroke="#fff" stroke-opacity=".75" stroke-width="2.600" stroke-linecap="round" fill="none"/></g>'; }
var FUNK = '<path d="M39 3l1.800 5.200L46 10l-5.200 1.800L39 17l-1.800-5.200L32 10l5.200-1.800z" fill="#fff"/>';
SYM.gut = Bi(brot('#ffce3f', '#ffe791', '#eda521', 0, 3, 0.96) + FUNK, '48 48');
SYM.epi = Bi(brot('#a765f2', '#e7b8ff', '#7a35d0', 0, 3, 0.96) + FUNK, '48 48');
SYM.dop = Bi(brot('#e29a45', '#8fcf5a', '#c97c30', 11, 0, 0.74) + brot('#efac57', '#a4dd6c', '#d98c3b', 0, 13, 0.74), '48 48');
SYM.alle = Bi('<path d="M7 20h8l18-11v30L15 28H7z" fill="#ff5a4a"/><path d="M33 9v30" stroke="#c93a2c" stroke-width="4" stroke-linecap="round"/><path d="M12 28l3 12h6l-3-12z" fill="#c93a2c"/><path d="M39 17l5-3M40 24h6M39 31l5 3" stroke="#ffb02e" stroke-width="3" stroke-linecap="round"/>', '48 48');
var SCHUH = '<path d="M6 31V16l9-1 4 6c3 3 9 4 15 5 5 1 8 3 8 8H6z" fill="F1"/><path d="M5 33h38v3a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" fill="F2"/><path d="M19 21l4-3M23 24l4-3M28 26l3-3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>';
SYM.schuh0 = Bi(SCHUH.replace('F1', '#3d8be0').replace('F2', '#ffffff" stroke="#c9d3e0'), '48 48');
SYM.schuh1 = Bi('<g transform="translate(0 -5)">' + SCHUH.replace('F1', '#ff7a5c').replace('F2', '#2c3350') + '</g><circle cx="13" cy="39" r="5" fill="#ffc933"/><circle cx="33" cy="39" r="5" fill="#ffc933"/>', '48 48');
SYM.schuh2 = Bi('<path d="M4 17c2 7 6 8 10 8h20c4 0 8-1 10-8" stroke="#ff5a6a" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="15" cy="34" r="5" fill="#2c3350"/><circle cx="33" cy="34" r="5" fill="#2c3350"/><path d="M2 6h9M6 11h8" stroke="#9db4cf" stroke-width="3" stroke-linecap="round"/>', '48 48');
SYM.schuh3 = Bi('<g transform="translate(0 -7)">' + SCHUH.replace('F1', '#8d9bb0').replace('F2', '#5b6680') + '</g><path d="M10 33h10l-5 13zM28 33h10l-5 13z" fill="#ff9a2e"/><path d="M12.500 33h5L15 41zM30.500 33h5L33 41z" fill="#fff3a8"/>', '48 48');

var CSS = '' +
'.me{position:absolute;inset:0;overflow:hidden;font:700 15px/1.25 "Segoe UI Variable Display","Segoe UI",Roboto,system-ui,sans-serif;color:var(--t);background:#cfe8f5;letter-spacing:.005em;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;--h:#e2483d;--t:#f2f4fb;--m:#a4aec9;--p:#1d2338;--k:#29314a;--k2:#343d59;--g:rgba(26,32,52,.93);--ot:env(safe-area-inset-top,0px);--ou:env(safe-area-inset-bottom,0px)}' +
'.me *{box-sizing:border-box}.me button{font:inherit;color:inherit;border:0;margin:0;padding:0;background:none;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}.me svg{display:block;width:100%;height:100%}.me [hidden]{display:none!important}' +
'.me-feld{position:absolute;inset:0;touch-action:none}.me-3d,.me-ueb{position:absolute;left:0;top:0;display:block}.me-ueb{pointer-events:none}' +
'.me-t{font-weight:700;letter-spacing:.005em}' +
/* Kopf */
'.me-kopf{position:absolute;left:0;right:0;top:0;padding:calc(8px + var(--ot)) 10px 0;display:flex;gap:8px;align-items:flex-start;pointer-events:none;z-index:4}.me-kopf>*{pointer-events:auto}' +
'.me-pille{display:flex;align-items:center;gap:6px;height:38px;padding:0 12px 0 5px;border-radius:19px;background:var(--g);color:#fff;box-shadow:0 3px 10px rgba(20,24,50,.28),inset 0 1px 0 rgba(255,255,255,.18)}.me-pille i{width:27px;height:27px;flex:none}.me-pille b{font-size:17px;font-weight:650;line-height:1}.me-pille small{display:block;font-size:10.500px;line-height:1.1;color:#7fe3b4;font-weight:650;white-space:nowrap}' +
'.me-geld{min-width:112px}.me-rund{width:38px;height:38px;flex:none;border-radius:50%;background:var(--g);padding:9px;box-shadow:0 3px 10px rgba(20,24,50,.28),inset 0 1px 0 rgba(255,255,255,.18);color:#fff}.me-luft{flex:1}' +
/* Umbau-Balken */
'.me-umbau{position:absolute;left:10px;right:10px;top:calc(53px + var(--ot));height:27px;display:flex;align-items:center;gap:8px;padding:0 10px 0 5px;border-radius:16px;background:var(--g);box-shadow:0 3px 9px rgba(20,24,50,.2);z-index:3;max-width:430px;margin:0 auto}.me-umbau>i{width:20px;height:20px;flex:none}.me-umbau .me-bar{flex:1;height:9px}.me-umbau em{font-style:normal;font-size:12.500px;font-weight:700;white-space:nowrap}' +
'.me-bar{position:relative;border-radius:9px;background:var(--k2);overflow:hidden;box-shadow:inset 0 1px 2px rgba(30,40,70,.18)}.me-bar u{position:absolute;left:0;top:0;bottom:0;border-radius:9px;background:linear-gradient(90deg,#e0a93f,#f6d784);transition:width .18s}' +
'.me-umbau.me-los{background:linear-gradient(#ecc76e,#d3a044);color:#2a2410;height:34px;max-width:300px;border-radius:17px;box-shadow:0 4px 12px rgba(20,24,50,.28);justify-content:center}.me-umbau.me-los .me-bar{display:none}.me-umbau.me-los em{font-size:15px;font-weight:650}.me-umbau.me-los>i{width:20px;height:20px}' +
/* Leiste unten */
'.me-leiste{position:absolute;left:0;right:0;bottom:0;padding:5px 8px calc(5px + var(--ou));display:flex;gap:3px;justify-content:center;align-items:center;z-index:4;background:linear-gradient(rgba(35,42,66,.96),rgba(22,27,45,.98));border-top:1px solid rgba(255,255,255,.12);box-shadow:0 -6px 22px rgba(8,12,28,.3)}.me-leiste button{position:relative;flex:1 1 0;max-width:98px;height:50px;border-radius:13px;color:#c3cbe0;font-size:11.500px;font-weight:600;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;white-space:nowrap;transition:background .15s}.me-leiste button i{width:22px;height:22px;color:#e9edf8}.me-leiste button:active{background:rgba(255,255,255,.1)}' +
    '.me-leiste .me-gross{flex:1.300 1 0;max-width:124px;height:50px;margin:0 3px;font-size:13px;font-weight:700;color:#fff;background:linear-gradient(#2dbb85,#168a61);box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 3px 12px rgba(16,110,76,.45)}.me-leiste .me-gross i{width:21px;height:21px;color:#fff}.me-leiste .me-gross:active{background:linear-gradient(#26a676,#127653)}' +
    '.me-zahl{position:absolute;top:-3px;right:4px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#f0465a;color:#fff;border:0;font-size:11px;line-height:18px;font-weight:700;text-align:center;box-shadow:0 2px 5px rgba(0,0,0,.25)}' +
'.me-ladung{position:absolute;left:22%;right:22%;bottom:0;height:3px;border-radius:2px;overflow:hidden;pointer-events:none;background:rgba(255,255,255,.12)}.me-ladung u{position:absolute;left:0;top:0;bottom:0;background:#f2c55c}' +
/* Bester Kauf */
'.me-best{position:absolute;left:50%;bottom:calc(69px + var(--ou));transform:translateX(-50%);display:flex;align-items:center;gap:7px;height:34px;max-width:calc(100% - 20px);padding:0 4px 0 8px;border-radius:17px;background:var(--g);box-shadow:0 4px 12px rgba(20,24,50,.26);z-index:3;font-size:12.500px;white-space:nowrap}.me-best>i{width:19px;height:19px;flex:none}.me-best>span{overflow:hidden;text-overflow:ellipsis}.me-best>b{display:flex;align-items:center;gap:4px;height:26px;padding:0 10px 0 6px;border-radius:13px;background:linear-gradient(#2dbb85,#168a61);color:#fff;font-weight:700}.me-best>b i{width:18px;height:18px}.me-best:active{transform:translateX(-50%) scale(.97)}' +
/* Meldungen am Rand */
'.me-ev{position:absolute;left:8px;top:calc(90px + var(--ot));z-index:3;display:flex;flex-direction:column;gap:7px}.me-quer .me-ev{top:calc(46px + var(--ot));flex-direction:row}' +
'.me-takt{position:absolute;right:10px;top:calc(88px + var(--ot));z-index:3;display:flex;align-items:center;gap:6px;height:28px;padding:0 11px 0 7px;border-radius:14px;background:var(--g);box-shadow:0 0 0 1px rgba(255,255,255,.14),0 3px 9px rgba(20,24,50,.24);color:#e6eaf6;font-size:12.500px;font-weight:650;font-variant-numeric:tabular-nums;white-space:nowrap}.me-takt[hidden]{display:none}.me-takt i{width:17px;height:17px;flex:none}.me-takt.me-gold{background:linear-gradient(#f4d27a,#d7a23c);color:#2a2410}.me-takt.me-rot{background:linear-gradient(#ff9b6a,#d9502f);color:#fff}.me-takt:active{transform:scale(.97)}.me-breit .me-takt{right:358px;top:calc(12px + var(--ot));right:calc(348px + 160px)}.me-quer .me-takt{right:98px;top:calc(50px + var(--ot))}.me-breit .me-ov{align-items:center}.me-breit .me-fe{border-radius:20px;max-height:min(760px,88%)}.me-umbau.me-los~.me-takt{top:calc(100px + var(--ot))}.me-umbau.me-los~.me-ev{top:calc(102px + var(--ot))}.me-quer .me-umbau.me-los~.me-ev{top:calc(54px + var(--ot))}.me-takt:not([hidden])~.me-meld{top:calc(121px + var(--ot))}.me-umbau.me-los~.me-tg{top:calc(136px + var(--ot))}.me-umbau.me-los~.me-meld{top:calc(102px + var(--ot))}' +
    '.me-lr{position:relative;overflow:hidden}.me-lr small{position:absolute;left:0;right:0;bottom:3px;font-size:9.500px;letter-spacing:-.1px;white-space:nowrap;font-weight:650;color:#c3cbe0;text-align:center}.mes-schatten{position:absolute;inset:3px 6px 13px;display:block}.mes-schatten img{width:100%;height:100%;object-fit:contain;filter:brightness(0) invert(1);opacity:.2}.me-zeile.me-bk{box-shadow:inset 3px 0 0 #f2c55c,0 2px 6px rgba(8,12,28,.22)}' +
    '.me-zeile>.me-lohn{flex:none;display:flex;align-items:center;gap:4px;min-width:58px;justify-content:flex-end;padding-right:6px;color:var(--m);font-size:13.500px;font-weight:650}.me-lohn i{width:19px;height:19px;flex:none}.me-kauf.me-hol{flex-direction:column;gap:0;height:auto;min-height:40px;padding:4px 12px 5px;line-height:1.15}.me-hol small{font-size:12.500px;font-weight:700}.me-hol span{display:flex;align-items:center;gap:4px;font-size:12.500px}.me-hol span i{width:15px;height:15px}' +
    '@media (min-width:385px){.me:not(.me-quer) .me-werte{grid-template-columns:none;display:flex}.me:not(.me-quer) .me-werte div{flex:1 1 auto;display:flex;align-items:center;justify-content:center;gap:5px;padding:3px 6px;white-space:nowrap}.me:not(.me-quer) .me-wk{display:none}.me:not(.me-quer) .mev .me-werte div:nth-child(2){font-size:0}.me:not(.me-quer) .me-werte{gap:5px}}' +
    '.me:not(.me-quer):not(.me-breit)>.me-meld{left:70px;right:82px;width:auto;transform:none}.me:not(.me-quer):not(.me-breit) .mev .me-tg:not([hidden])~.me-meld{left:12px;right:84px;width:auto;transform:none}' +
    '.me-rez{width:100%;text-align:left;color:var(--t);cursor:pointer;min-height:52px}.me-rez:active{transform:scale(.985)}.me-rez:hover{background:var(--k2)}.me-info{flex:none;border-top:1px solid rgba(255,255,255,.1);padding:9px 10px 10px;background:rgba(8,12,28,.22)}.me-info .me-zeile{padding:4px 8px 4px 5px;margin-bottom:4px;box-shadow:none}.me-info .me-zeile>i{width:32px;height:32px}.me-info .me-zeile>span b{font-size:13px}@keyframes mePuls{50%{box-shadow:0 0 0 5px rgba(244,210,122,.3),0 8px 18px rgba(8,12,28,.35)}}.me-umbau.me-los{animation:mePuls 2.4s ease-in-out infinite}' +
    '.me-meld{position:absolute;left:50%;top:calc(88px + var(--ot));transform:translateX(-50%);z-index:6;display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none;width:calc(100% - 24px)}.me-meld div{display:flex;align-items:center;gap:7px;padding:5px 12px 5px 8px;border-radius:14px;background:var(--g);color:#fff;font-size:13px;box-shadow:0 4px 12px rgba(20,24,50,.3);animation:meRein .25s;max-width:100%}.me-meld i{width:24px;height:24px;flex:none}.me-meld img{width:28px;height:28px}@keyframes meRein{from{opacity:0;transform:translateY(-8px)}}@keyframes mePlopp{from{opacity:0;transform:scale(.86)}}@keyframes meHoch{from{opacity:0;transform:translate(-50%,24px)}}' +
/* Stations-Kasten */
'.me-st{position:absolute;left:50%;bottom:calc(68px + var(--ou));transform:translateX(-50%);width:min(372px,calc(100% - 24px));background:var(--k);border-radius:20px;box-shadow:0 10px 30px rgba(20,24,50,.38),0 0 0 1px rgba(255,255,255,.14);z-index:5;padding:10px;animation:meHoch .2s ease-out}.me-st-kopf{display:flex;align-items:center;gap:10px}.me-st-bild{width:50px;height:50px;flex:none;border-radius:14px;background:radial-gradient(circle at 50% 34%,color-mix(in srgb,var(--sf,#6f86b8) 42%,#5b668c),color-mix(in srgb,var(--sf,#6f86b8) 22%,#242b43) 82%);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);display:flex;align-items:center;justify-content:center}.me-st-bild img{width:45px;height:45px}' +
'.me-st-n{flex:1;min-width:0}.me-st-n b{display:block;font-size:17px;font-weight:650;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.me-st-n span{font-size:12.500px;color:var(--m)}.me-sterne{display:flex;gap:1px;margin-top:1px;height:14px}.me-sterne i{width:14px;height:14px}.me-pf{width:34px;height:36px;padding:8px;border-radius:11px;background:var(--k2);color:var(--m);flex:none}.me-pf:active{background:var(--k2)}' +
'.me-ziel{display:flex;align-items:center;gap:8px;margin:7px 2px 0;font-size:11.500px;color:var(--m)}.me-ziel .me-bar{flex:1;height:8px}.me-werte{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin:7px 0 8px}.me-werte div{background:var(--p);border-radius:10px;padding:4px 4px 5px;text-align:center;font-size:10.500px;color:var(--m);line-height:1.2}.me-werte b{display:flex;align-items:center;justify-content:center;gap:4px;font-size:14.500px;color:var(--t);font-weight:700;height:20px;white-space:nowrap}.me-werte b i{width:15px;height:15px}.me-masch{display:flex;gap:3px}.me-masch i{width:12px;height:12px;border-radius:4px;background:#47516f}.me-masch i.an{background:#4fae5a}.me-masch i.ki{background:#ff9a2e}' +
'.me-knopf{position:relative;display:flex;align-items:center;justify-content:center;gap:7px;width:100%;min-height:44px;border-radius:13px;background:linear-gradient(#2dbb85,#168a61);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 2px 8px rgba(8,12,28,.28);color:#fff;font-size:16.500px;touch-action:none}.me-knopf i{width:20px;height:20px;flex:none}.me-knopf:active,.me-knopf.me-halt{transform:scale(.97);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 2px 8px rgba(8,12,28,.28)}.me-knopf.me-arm{background:linear-gradient(#3d4663,#343c57);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 2px 8px rgba(8,12,28,.28);}.me-knopf.me-arm:active{box-shadow:none}.me-knopf small{font:650 12px "Segoe UI Variable Display","Segoe UI",Roboto,sans-serif;opacity:.95}.me-knopf.me-gelb{background:linear-gradient(#f4d27a,#d7a23c);color:#2a2410;box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 2px 8px rgba(8,12,28,.28)}.me-knopf.me-lila{background:linear-gradient(#8b7bf0,#5f4dcb);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 2px 8px rgba(8,12,28,.28)}.me-knopf.me-blau{background:linear-gradient(#5b95ea,#366bc4);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 2px 8px rgba(8,12,28,.28)}' +
/* Fenster */
'.me-ov{position:absolute;inset:0;z-index:8;background:rgba(10,13,28,.5);display:flex;align-items:flex-end;justify-content:center;animation:meBlende .16s}@keyframes meBlende{from{opacity:0}}.me-fe{position:relative;width:min(480px,100%);max-height:calc(100% - 96px - var(--ot));background:var(--p);border-radius:20px 20px 0 0;display:flex;flex-direction:column;box-shadow:0 -10px 40px rgba(6,9,24,.5),0 0 0 1px rgba(255,255,255,.1);animation:meAuf .22s ease-out;overflow:hidden}@keyframes meAuf{from{transform:translateY(40px);opacity:0}}' +
'.me-fk{flex:none;display:flex;align-items:center;gap:8px;padding:8px 8px 8px 15px;background:linear-gradient(#2c3552,#232a43);border-bottom:2px solid var(--h);color:#fff}.me-fk h2{margin:0;flex:1;font-size:17px;line-height:1.1;font-weight:650;}.me-fk .me-x{width:34px;height:34px;padding:10px;border-radius:50%;background:rgba(255,255,255,.1);color:#dfe4f2}.me-fk .me-pille{height:28px;padding:0 10px 0 4px;background:rgba(24,28,52,.4);box-shadow:none}.me-fk .me-pille i{width:20px;height:20px}.me-fk .me-pille b{font-size:14px}' +
'.me-fi{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:9px 9px calc(12px + var(--ou));overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#47516f transparent}.me-mitte .me-ov,.me-ov.me-mi{align-items:center;padding:16px}.me-ov.me-mi .me-fe{border-radius:20px;max-height:100%}' +
'.me-tabs{flex:none;display:flex;gap:5px;padding:8px 9px 0}.me-tabs button{flex:1;height:33px;border-radius:10px;background:var(--k2);color:var(--m);font-weight:700;font-size:13px;position:relative}.me-tabs button.an{background:var(--k);color:var(--t);box-shadow:0 2px 7px rgba(8,12,28,.3)}' +
/* Liste der Verbesserungen */
'.me-zeile{position:relative;display:flex;align-items:center;gap:9px;background:var(--k);border-radius:13px;padding:5px 7px 5px 6px;margin-bottom:5px;box-shadow:0 2px 6px rgba(8,12,28,.22)}.me-zeile>i{width:39px;height:39px;flex:none;border-radius:10px;background:var(--k2);padding:4px;position:relative}.me-zeile>i img{width:100%;height:100%}.me-zeile>i em{position:absolute;right:-5px;bottom:-3px;font:700 10.500px/15px "Segoe UI Variable Display","Segoe UI",Roboto,sans-serif;font-style:normal;background:#f2c55c;color:#2a2410;border-radius:8px;padding:0 5px}.me-zeile>span{flex:1;min-width:0}.me-zeile>span b{display:block;font-size:14px;font-weight:650;line-height:1.15}.me-zeile>span small{display:block;font-size:11.500px;color:var(--m);font-weight:500;line-height:1.2;margin-top:1px}' +
'.me-kauf{flex:none;min-width:72px;height:34px;padding:0 9px 0 6px;border-radius:10px;background:linear-gradient(#2dbb85,#168a61);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 2px 8px rgba(8,12,28,.28);color:#fff;font-size:13.500px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:4px;white-space:nowrap}.me-kauf i{width:16px;height:16px}.me-kauf:active{transform:scale(.97);box-shadow:none}.me-kauf.me-arm{background:linear-gradient(#3d4663,#343c57);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 2px 8px rgba(8,12,28,.28)}.me-kauf.me-lila{background:linear-gradient(#8b7bf0,#5f4dcb);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 2px 8px rgba(8,12,28,.28)}.me-kauf.me-lila.me-arm{background:linear-gradient(#3d4663,#343c57);box-shadow:none}.me-weg{animation:meWeg .22s forwards}@keyframes meWeg{to{opacity:0;transform:translateX(60px)}}' +
'.me-leer{text-align:center;color:var(--m);padding:22px 16px;font-size:15px}' +
/* rechte Spalte am PC */
'.me-seite{position:absolute;right:0;top:0;bottom:0;width:348px;background:var(--p);box-shadow:-6px 0 22px rgba(20,24,50,.22);z-index:5;display:none;flex-direction:column}.me-breit .me-seite{display:flex}.me-breit .me-feld{right:348px}.me-breit .me-kopf,.me-breit .me-leiste,.me-breit .me-umbau,.me-breit .me-meld{right:348px}.me-breit .me-meld{width:auto;left:0;transform:none}.me-breit .me-umbau~.me-meld{top:calc(88px + var(--ot))}.me-breit .me-st,.me-breit .me-best{left:calc((100% - 348px)/2)}.me-breit .me-leiste .me-gross{display:none}.me-seite .me-fi{padding-top:10px}.me-imstart .me-seite,.me-imstart .me-tg,.me-imstart .me-meld{display:none!important}.me-imstart .me-feld{right:0!important}' +
/* Karte */
'.me-quer .me-fest>[data-a=weiter]{position:sticky;bottom:calc(-6px - var(--ou));z-index:2;box-shadow:0 0 0 8px var(--p),0 24px 0 8px var(--p)}' + '.me-szeit{display:flex;align-items:center;gap:3px;padding:7px 12px 0;font-size:12px;color:var(--m)}.me-szeit i{width:18px;height:18px;flex:none}.me-szeit b{margin:0 7px 0 5px;font-size:14px;color:var(--t)}.me-szeit span{margin-left:auto}' + '.me-rek{background:var(--k);border-radius:14px;padding:10px 12px 9px;margin:0 0 12px;text-align:left;box-shadow:0 2px 7px rgba(8,12,28,.24)}.me-rekk{display:flex;align-items:center;justify-content:space-between;gap:8px}.me-rekk b{font-size:14.5px}.me-rekk em{font-style:normal;font-weight:700;font-size:15px;display:flex;align-items:center;gap:5px;white-space:nowrap}.me-rekk em svg{width:17px;height:17px}.me-med{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin:8px 0 7px}.me-med>span{display:flex;flex-direction:column;align-items:center;gap:1px;background:var(--k2);border-radius:11px;padding:6px 4px 5px;opacity:.86}.me-med>span.an{opacity:1;box-shadow:inset 0 0 0 1.5px rgba(242,197,92,.55)}.me-med>span>i{width:34px;height:34px}.me-med b{font-size:13.5px}.me-med small{font-size:11px;color:var(--m);display:flex;align-items:center;gap:2px;height:16px}.me-med small i{width:16px;height:16px}.me-rek p{margin:0!important;font-size:12px!important;line-height:1.4;color:var(--m)}.me-rekneu{background:linear-gradient(135deg,#4a4470,#2f3a63);box-shadow:inset 0 0 0 1.5px #f2c55c,0 3px 14px rgba(242,197,92,.22)}.me-rekneu .me-rekk b{color:#ffd977}' + '.me-blatt{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 8px}.me-blatt b{order:-1;flex:1 0 100%;text-align:center;font-size:12.5px;color:var(--m);white-space:nowrap}.me-blatt button{flex:1;border:0;border-radius:10px;padding:10px 4px;background:var(--k);color:var(--t);font:700 12.5px/1 inherit;font-family:inherit;white-space:nowrap;cursor:pointer}.me-blatt button:disabled{opacity:.38;cursor:default}' + '.me-ort{border-radius:14px;background:var(--k);margin-bottom:8px;overflow:hidden;box-shadow:0 2px 8px rgba(8,12,28,.24)}.me-ort h3{margin:0;padding:6px 12px;font-size:15px;font-weight:650;color:#fff;background:linear-gradient(90deg,color-mix(in srgb,var(--o2) 62%,#232a43),#2c3552);display:flex;align-items:center;gap:8px;}.me-ort h3 small{margin-left:auto;font:650 13px "Segoe UI Variable Display","Segoe UI",Roboto,sans-serif;display:flex;align-items:center;gap:4px}.me-ort h3 small i{width:17px;height:17px}.me-laeden{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:6px;padding:7px}' +
'.me-laden{position:relative;border-radius:11px;background:var(--p);padding:5px 3px 6px;text-align:center;font-size:11px;line-height:1.1;min-height:82px;display:flex;flex-direction:column;align-items:center;gap:3px;font-weight:650}.me-laden img{width:36px;height:36px}.me-laden .me-sterne{justify-content:center;height:13px;margin:auto 0 0}.me-laden .me-sterne i{width:13px;height:13px}.me-laden.me-jetzt{background:rgba(240,199,103,.14);box-shadow:inset 0 0 0 2px #f0c767}.me-laden.me-gesperrt{opacity:.62}.me-laden.me-gesperrt img{filter:grayscale(1)}.me-laden>i{position:absolute;right:4px;top:4px;width:16px;height:16px}' +
/* Große Karten (Belohnung, Willkommen) */
'.me-fest{text-align:center;padding:4px 4px 2px}.me-fest p{margin:6px 0 12px;font-size:15.500px;color:var(--m)}.me-fest .me-riesig{font-size:30px;line-height:1.1;display:flex;align-items:center;justify-content:center;gap:8px;margin:4px 0}.me-riesig i{width:30px;height:30px}.me-fest .me-sterne{justify-content:center;height:44px;gap:6px;margin:6px 0}.me-fest .me-sterne i{width:42px;height:42px;animation:mePlopp .4s backwards}.me-beute{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:4px 0 14px}.me-beute div{min-width:78px;background:var(--k);border-radius:13px;padding:7px 8px;box-shadow:0 2px 7px rgba(30,40,70,.13);font-size:13px}.me-beute div i{display:block;width:34px;height:34px;margin:0 auto 3px}.me-beute div b{display:block;font-size:14.500px;font-weight:700}' +
/* Ausrüstung */
'.me-an{display:grid;grid-template-columns:repeat(5,1fr);gap:7px;margin-bottom:10px}.me-teil{position:relative;aspect-ratio:1;border-radius:12px;background:radial-gradient(circle at 50% 34%,color-mix(in srgb,var(--r) 46%,#59648a),color-mix(in srgb,var(--r) 26%,#232a42) 82%);box-shadow:inset 0 0 0 2px var(--r),0 2px 6px rgba(30,40,70,.15);display:flex;align-items:center;justify-content:center}.me-teil img{width:80%;height:80%}.me-teil em{position:absolute;right:-4px;bottom:-4px;min-width:21px;height:21px;padding:0 5px;border-radius:11px;background:#2c3350;color:#fff;font:700 12px/21px "Segoe UI Variable Display","Segoe UI",Roboto,sans-serif;font-style:normal;text-align:center}.me-teil u{position:absolute;left:4px;top:3px;font-size:11px;font-weight:700;text-decoration:none;color:#f2f4fb;background:rgba(16,20,36,.62);border-radius:6px;padding:0 4px}.me-teil.me-lr{background:var(--k2);box-shadow:inset 0 0 0 1px #4b5675;color:#98a3c0;font-size:10px;font-weight:600}.me-teil.me-ang::after{content:"";position:absolute;right:-5px;top:-5px;width:20px;height:20px;border-radius:50%;background:#3fae2c url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'%3E%3Cpath d=\'m5 12.500 5 5 9-10\' stroke=\'%23fff\' stroke-width=\'4\' fill=\'none\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3C/svg%3E") center/13px no-repeat;border:2px solid #fff}' +
'.me-gitter{display:grid;grid-template-columns:repeat(auto-fill,minmax(54px,1fr));gap:8px}.me-plus{background:var(--k);border-radius:13px;padding:6px 11px;margin-bottom:7px;font-size:14px;display:flex;align-items:center;gap:10px;box-shadow:0 2px 6px rgba(8,12,28,.22)}.me-plus b{font-size:17px;font-weight:650;color:#5fdca6;white-space:nowrap}.me-plus span{flex:1;color:var(--m);font-size:12px;line-height:1.25;font-weight:500}.me-reihe{display:flex;gap:7px;margin-bottom:8px}.me-reihe .me-knopf{min-height:36px;font-size:13.500px;border-radius:10px}.me-ue{margin:3px 4px 5px;font-size:13px;font-weight:700;color:var(--m)}.me-wirk{list-style:none;margin:8px 0 12px;padding:0;text-align:left}.me-wirk li{display:flex;gap:9px;align-items:center;background:var(--k);border-radius:10px;padding:6px 10px;margin-bottom:4px;font-size:13px}.me-wirk li b{margin-left:auto;color:#5fdca6;font-weight:700;white-space:nowrap}' +
'.me-schalter{display:flex;width:100%;align-items:center;gap:10px;background:var(--k);border-radius:13px;padding:7px 11px;margin-bottom:5px;box-shadow:0 2px 6px rgba(8,12,28,.22);text-align:left;font-size:14px}.me-schalter>i{width:29px;height:29px;border-radius:9px;background:var(--k2);padding:6px;flex:none;color:#fff}.me-schalter>span{flex:1}.me-schalter small{display:block;color:var(--m);font-size:11.500px;font-weight:500}.me-schalter>u{width:42px;height:24px;border-radius:12px;background:#454f6e;position:relative;flex:none;transition:background .15s}.me-schalter>u::after{content:"";position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.3);transition:left .15s}.me-schalter.an>u{background:#1f9c6e}.me-schalter.an>u::after{left:21px}' +
'.me-gg{position:absolute;right:14px;top:200px;z-index:3;width:56px;height:70px;display:block;color:#fff;animation:mePlopp .22s ease-out}.me-gg[hidden]{display:none}.me-gg i{position:absolute;left:4px;top:4px;width:48px;height:48px;border-radius:50%;background:conic-gradient(#f2c55c calc(var(--gz,1)*1turn),rgba(255,255,255,.28) 0);box-shadow:0 3px 10px rgba(12,16,34,.42)}.me-gg i span{position:absolute;inset:3px;border-radius:50%;overflow:hidden;background:radial-gradient(circle at 50% 30%,#c9d8f5,#7f93c4)}.me-gg i img{position:absolute;left:-19px;top:-7px;width:80px;height:80px;max-width:none}.me-gg b{position:absolute;right:1px;top:1px;width:19px;height:19px}.me-gg b svg{width:100%;height:100%;display:block}.me-gg s{position:absolute;left:28px;top:28px;width:0;height:0;transform:rotate(var(--gw,0deg));transition:transform .15s linear}.me-gg s::before{content:"";position:absolute;left:21px;top:-14px;width:23px;height:28px;background:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 23 28\'%3E%3Cpath d=\'M4 4.500 19 14 4 23.500z\' fill=\'%232dbb85\' stroke=\'%23fff\' stroke-width=\'3.500\' stroke-linejoin=\'round\'/%3E%3C/svg%3E") center/contain no-repeat;filter:drop-shadow(0 1px 2px rgba(12,16,34,.55))}.me-gg small{position:absolute;left:50%;top:55px;transform:translateX(-50%);padding:0 6px;border-radius:7px;background:rgba(24,30,50,.86);font-size:10px;font-weight:650;line-height:14px;white-space:nowrap}.me-gg:active{transform:scale(.95)}.me-imstart .me-gg{display:none}' +
'.me-finger{position:absolute;width:52px;height:52px;pointer-events:none;z-index:7;animation:meTipp 1s infinite alternate ease-in-out}@keyframes meTipp{to{transform:translate(-5px,-9px)}}' +
/* quer am Handy */
'.me-quer .me-umbau{top:calc(8px + var(--ot));left:50%;right:auto;transform:translateX(-50%);width:min(250px,34%);height:30px}.me-quer .me-leiste{left:auto;right:0;top:calc(58px + var(--ot));bottom:0;width:86px;flex-direction:column;justify-content:flex-start;padding:4px 8px 4px 2px}.me-quer .me-leiste button{max-width:none;min-height:0;height:auto;flex:1 1 0;max-height:58px;font-size:11px;border-radius:15px}.me-quer .me-leiste button i{width:20px;height:20px}.me-quer .me-leiste .me-gross{margin:2px 0;font-size:11.500px;width:100%}.me-quer .me-st.me-rechts{left:auto;right:94px}.me-quer .me-st{left:8px;bottom:8px;transform:none;width:min(340px,48%);animation:none;padding:9px}.me-quer .me-best{bottom:8px;left:calc(50% - 40px)}.me-quer>.me-best,.me-quer .mev>.me-best{left:10px;transform:none}.me-quer>.me-best:active,.me-quer .mev>.me-best:active{transform:scale(.97)}.me-quer .me-meld,.me-quer .me-umbau~.me-meld{top:calc(44px + var(--ot))}.me-quer .me-st-bild{width:46px;height:46px}.me-quer .me-st-bild img{width:42px;height:42px}.me-quer .me-knopf{min-height:46px}.me-quer .me-werte{margin:6px 0 8px}.me-quer .me-fe{max-height:calc(100% - 10px)}.me-quer .me-ov.me-mi{padding:6px}' +
'@media (max-width:350px){.me-leiste button{font-size:11px}.me-pille b{font-size:17px}.me-geld{min-width:104px}}';

function start(root, opts) {
  opts = opts || {}; var KEY = opts.speicher || 'spiele-ecke-meile', tot = false, raf = 0, L = null, B = null, letzt = 0, offenSt = -1, ansicht = '', gross = false, uhrUi = 0, uhrSpar = 0, startBild = null, halt = null, warte = [], folge = 0, gaesteRuf = 60 + Math.random() * 30, klamm = 0, geldgeber = null, kopfGeld = -1;
  if (!document.getElementById('me-css')) { var st = document.createElement('style'); st.id = 'me-css'; st.textContent = (CSS + window.MeileTag.CSS).replace(/(^|[{},])\.me-(breit|quer|imstart)/g, '$1.me.me-$2').replace(/(^|[{},])\.me-/g, '$1.me .me-'); document.head.appendChild(st); }
  if (window.SpielStartbild && SpielStartbild.schriftLaden) SpielStartbild.schriftLaden();
  var S = laden(), M = S.meta, ton = new window.MeileTon({ ton: S.opt.ton, mus: S.opt.mus, pfad: opts.musikPfad, fremd: opts.fremdeMusik, ort: function () { return W; } });
  function laden() { var s = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* neu */ } if (!s || !s.meta) s = { v: 1, meta: K.neueMeta(), laeden: {}, wo: [0, 0], opt: s && s.opt || { ton: true, mus: true, vib: true }, t: 0, seit: Date.now() }; var n = K.neueMeta(), k; for (k in n) if (s.meta[k] === undefined) s.meta[k] = n[k]; var me = s.meta; me.stadt = Math.max(0, me.stadt | 0); me.nr = Math.max(0, Math.min(6, me.nr | 0)); if (!Array.isArray(s.wo)) s.wo = [me.stadt, me.nr]; s.wo = [Math.max(0, s.wo[0] | 0), Math.max(0, Math.min(6, s.wo[1] | 0))]; s.laeden = s.laeden || {}; s.opt = s.opt || { ton: true, mus: true, vib: true }; s.tut = s.tut || 0; K.tresorZurueck(me); return s; }
  var gesperrt = false; function sichern() { if (gesperrt || !L) return; S.laeden[S.wo.join(':')] = L.stand(); S.t = Date.now(); S.kurz = ort(M.stadt) + ', local ' + (M.nr + 1); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* voll */ } }
  function ort(s) { var o = D.STAEDTE[s % D.STAEDTE.length].n, r = Math.floor(s / D.STAEDTE.length); return o + (r ? ' ' + (r + 1) : ''); }
  function el(h) { var d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function bild(g) { return '<img alt="" src="' + window.MeileSymbol.gericht(g) + '">'; }
  function vib(ms) { if (S.opt.vib && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* egal */ } }

  var W = el('<div class="me"><div class="me-feld"></div>' +
    '<div class="me-kopf">' + (opts.heim ? '<button class="me-rund" data-a="heim" aria-label="Pantalla de inicio" title="Pantalla de inicio">' + SYM.heim + '</button>' : '') + '<div class="me-pille me-geld"><i>' + SYM.muenze + '</i><span><b class="me-t">0</b><small></small></span></div><div class="me-luft"></div><button class="me-pille me-ed" data-a="kisten" title="Gemas"><i>' + SYM.edel + '</i><b class="me-t">0</b></button><button class="me-rund" data-a="einst" aria-label="Ajustes" title="Ajustes">' + SYM.rad + '</button></div>' +
    '<button class="me-umbau" data-a="umbau"><i>' + SYM.hammer + '</i><span class="me-bar"><u></u></span><em></em></button><button class="me-takt" data-a="info" hidden><i></i><span></span></button><div class="me-ev"></div>' + window.MeileTag.KNOPF + '<button class="me-gg" data-a="geber" aria-label="Ir al inversor" title="Ha llegado el inversor" hidden><s></s><i></i><b></b><small>Inversor</small></button><div class="me-meld"></div>' +
    '<button class="me-best" data-a="best" hidden><i>' + SYM.lampe + '</i><span></span><b><i>' + SYM.muenze + '</i><em style="font-style:normal"></em></b></button>' +
    '<div class="me-leiste"><button data-a="karte" style="--b1:#6cc0ff;--b2:#2f86e0;--b3:#1a559c"><i>' + SYM.karte + '</i>Calle</button><button data-a="aus" style="--b1:#c79bff;--b2:#8455e0;--b3:#52309c"><i>' + SYM.hemd + '</i>Equipo<span class="me-zahl" hidden></span></button><button class="me-gross me-t" data-a="verb" style="--b1:#8be05f;--b2:#3fae2c;--b3:#257218"><i>' + SYM.hoch + '</i>Mejorar<span class="me-zahl" hidden></span></button><button data-a="kisten" style="--b1:#ff9a86;--b2:#ee5340;--b3:#a42c1e"><i>' + SYM.kiste + '</i>Cajas<span class="me-zahl" hidden></span></button><button data-a="turbo" style="--b1:#ffd25a;--b2:#ff9a1e;--b3:#b0600a"><span class="me-ladung"><u></u></span><i>' + SYM.glocke + '</i><span class="me-tt">Turbo</span></button></div>' +
    '<div class="me-seite"><div class="me-fk"><h2 class="me-t">Mejoras</h2></div><div class="me-fi"></div><div class="me-info"></div></div><div class="me-st" hidden></div><div class="me-ov" hidden></div></div>');
  root.appendChild(W); function q(s) { return W.querySelector(s); }
  var feld = q('.me-feld'), geldEl = q('.me-geld b'), rateEl = q('.me-geld small'), edEl = q('.me-ed b'), umEl = q('.me-umbau'), stEl = q('.me-st'), ovEl = q('.me-ov'), seiteEl = q('.me-seite .me-fi'), bestEl = q('.me-best'), meldEl = q('.me-meld'), turboEl = q('[data-a=turbo]');

  /* ================= Laden wechseln ================= */
  function farben() { var f = L.ort.f; W.style.setProperty('--h', f.haupt); W.style.setProperty('--h2', heller(f.haupt)); }
  function heller(h) { var n = parseInt(h.slice(1), 16); return '#' + [16, 8, 0].map(function (s) { var x = n >> s & 255; return ('0' + Math.round(x + (255 - x) * 0.24).toString(16)).slice(-2); }).join(''); }
  function oeffneLaden(s, n) {
    if (L) sichern(); S.wo = [s, n]; L = new K.Laden(s, n, M, S.laeden[s + ':' + n]); L.bei = s + ':' + n; schliesseSt(); clearTimeout(meldUhr); meldWarte = []; meldUhr = 0; meldText = ''; meldEl.innerHTML = ''; geldgeber = null; klamm = 0; gaesteRuf = 50 + Math.random() * 40; farben(); B.setze(L); B.spezial(null); if (!S.laeden[L.bei]) sichern(); listeAlt = ''; aktual(true); mukke(); warteSchrift(); if (s && !rezept(s)) nachher(stadtWahl);
  }
  function warteSchrift() { if (document.fonts && document.fonts.load && !warteSchrift.da) document.fonts.load('40px "SpielSchrift"').then(function () { if (!warteSchrift.da && !tot && L) { warteSchrift.da = 1; B.setze(L); } }).catch(function () {}); }
  function erreicht(s, n) { return s < M.stadt || s === M.stadt && n <= M.nr; }

  /* ================= Anzeige ================= */
  /* Eigenheit der Stadt und Ansturm: kleine Anzeige oben rechts, antippen erklärt sie */
  var taktEl = q('.me-takt'), infoEl = q('.me-info'), infoUhr = 0, infoAlt = '';
  function maleTakt() {
    var r = L.regel, t = '', k = '', sy = 'uhr'; if (L.sturm > 0) { t = '¡Avalancha! ' + Math.ceil(L.sturm) + ' s'; k = ' me-rot'; sy = 'gast'; } else if (r && r.takt) { var sek = Math.ceil(L.festRest) + ' s'; if (L.fest) { t = r.n + ' ×' + r.an.geld + ' · ' + sek; k = ' me-gold'; } else t = r.aus_n ? r.aus_n + ' · ' + sek : r.n + ' en ' + sek; } else if (r) { t = r.n; sy = 'lampe'; }
    L.zu = !ovEl.hidden; if (!t && (L.nr || L.stadt) && L.rate > 0 && L.pause > K.STURM - 45 && !L.kannUmbauen()) { t = 'Avalancha en ' + Math.max(1, Math.ceil(K.STURM - L.pause)) + ' s'; sy = 'gast'; }
    if (alt.tak !== t) { alt.tak = t; taktEl.hidden = !t || startBild; taktEl.className = 'me-takt' + k; taktEl.lastChild.textContent = t; if (alt.tsy !== sy) { alt.tsy = sy; taktEl.firstChild.innerHTML = SYM[sy]; } }
    var j = performance.now(); if (gross && j - infoUhr > 600) { infoUhr = j; var h = ladenInfo(); if (h !== infoAlt) { infoAlt = h; infoEl.innerHTML = h; } } else if (ansicht === 'info' && j - infoUhr > 600) { infoUhr = j; ovEl.querySelector('.me-fi').innerHTML = ladenInfo(1); }
  }
  function rezept(s) { var id = M.rezepte && M.rezepte[s]; return id && D.REZEPTE.filter(function (x) { return x.id === id; })[0]; }
  function zeile(sy, t, u, mehr) { return '<div class="me-zeile"><i>' + sy + '</i><span><b>' + t + '</b>' + (u ? '<small>' + u + '</small>' : '') + '</span>' + (mehr || '') + '</div>'; }
  function ziel3(n, s) { return ZIEL3[n] * 60 * (1 + 0.3 * Math.min(s, 4)); }
  function ladenInfo(lang) {
    var h = '', r = L.regel, z = rezept(L.stadt), u = ziele && ziele.auftrag(), z3 = ziel3(L.nr, L.stadt), n = L.zeit < z3 ? 3 : L.zeit < z3 * 2 ? 2 : 1, rest = (n === 3 ? z3 : z3 * 2) - L.zeit;
    if (r && (lang || !u)) h += zeile(SYM.uhr, esc(r.n), lang ? r.t : r.takt ? 'Especial de ' + esc(ort(L.stadt)) : r.t); if (z) h += zeile(SYM[z.sym], z.n, z.t);
    if (u) h += zeile(SYM.liste, ziele.aufText(u), u.weg ? 'Encargo cumplido' : u.h >= u.n ? '¡Hecho! Premio en «Metas»' : 'Encargo: ' + u.h + ' / ' + u.n + ' – premio: una caja');
    h += zeile(SYM.stern, n + (n > 1 ? ' estrellas' : ' estrella') + ' al mudarte', n > 1 ? 'quedan ' + Math.floor(rest / 60) + ':' + ('0' + Math.floor(rest % 60)).slice(-2) + ' minutos para lograrlo' : 'La próxima vez será más rápido', '<span style="flex:none">' + sterne(n) + '</span>'); return h;
  }
  /* Neue Stadt: Eigenheit erklären, eins von drei Rezepten aussuchen */
  function stadtWahl() {
    if (!L || !L.stadt || rezept(L.stadt)) return; var s = L.stadt, r = L.regel;
    fenster('stadt', 'Bienvenido a ' + esc(ort(s)), (r ? zeile(SYM.uhr, 'Aquí la regla es: ' + esc(r.n), r.t) : '') + '<div class="me-ue" style="margin-top:10px">Elige una receta: vale en toda la ciudad</div>' + D.rezepteFuer(s).map(function (z) { return '<button class="me-zeile me-rez" data-a="rezept" data-t="' + z.id + '"><i>' + SYM[z.sym] + '</i><span><b>' + z.n + '</b><small>' + z.t + '</small></span></button>'; }).join(''), { mitte: 1, fest: 1 });
  }
  function nimmRezept(id) { if (!L) return; (M.rezepte = M.rezepte || {})[L.stadt] = id; L.auffrischen(); sichern(); zu(); ton.spiele('stern', 1); vib(20); var z = rezept(L.stadt); meld(z.n + ': ' + z.t, SYM[z.sym]); aktual(true); }

  var listeAlt = '', alt = {};
  function setzT(e, k, t) { if (alt[k] !== t) { alt[k] = t; e.textContent = t; } }
  function aktual(ganz) {
    if (!L) return; if (ganz) alt = {}; var turbo = L.turbo > 0; setzT(geldEl, 'g', K.zahl(L.geld)); setzT(rateEl, 'r', '+' + K.zahl(L.rate) + '/s'); setzT(edEl, 'e', String(M.edel));
    var f = L.fortschritt(), kann = L.kannUmbauen(), max = L.alleMax(); if (alt.los !== kann) { alt.los = kann; umEl.classList.toggle('me-los', kann); umEl.querySelector('em').classList.toggle('me-t', kann); if (kann) { ton.spiele('selten', 1); raender(); } else raender(); }
    setzT(umEl.querySelector('em'), 'u', kann ? '¡Mudarse!' : max ? K.zahl(L.geld) + ' / ' + K.zahl(L.umbauPreis()) : L.name + ' · ' + Math.floor(f * 100) + ' %'); if (alt.f !== f) { alt.f = f; umEl.querySelector('u').style.width = (f * 100).toFixed(1) + '%'; }
    /* Zahl der kaufbaren Verbesserungen */
    var o = L.offen(), n = 0; o.forEach(function (u) { if (u.preis <= L.geld) n++; }); zahl('[data-a=verb]', n); zahl('[data-a=kisten]', M.kk + M.gk + M.ei + (geschenkDa() ? 1 : 0)); if (ganz || Math.random() < 0.1) zahl('[data-a=aus]', K.verschmelzbar(M).length + (besseres() ? 1 : 0));
    var lad = turbo ? L.turbo / L.turboVoll : M.turbo.l; if (alt.lad !== lad) { alt.lad = lad; turboEl.querySelector('u').style.width = Math.round(lad * 100) + '%'; } setzT(turboEl.querySelector('.me-tt'), 'tt', turbo ? '×' + String(L.boni.tresor.schub).slice(0, 4).replace('.', ',') + ' · ' + Math.ceil(L.turbo) + 's' : M.turbo.l >= 1 ? '¡Turbo ya!' : 'Turbo'); turboEl.style.filter = turbo || M.turbo.l >= 1 ? '' : 'saturate(.55) brightness(.94)';
    if (ansicht === 'verb') maleListe(ovEl.querySelector('.me-fi')); if (gross) maleListe(seiteEl); if (offenSt >= 0) maleSt(); maleBest(); maleTakt(); if (tagG) tagG.male();
  }
  function zahl(s, n) { if (alt['z' + s] === n) return; alt['z' + s] = n; var e = q(s + ' .me-zahl'); e.hidden = !n; e.textContent = n > 99 ? '99' : n; }
  function besseres() { var m = { inv: M.inv, an: Object.assign({}, M.an), stufe: M.stufe }; return K.bestesAn(m); }

  /* ---------- Liste der Verbesserungen ---------- */
  function upSym(u) { var h = u.w === 'mal' ? bild(u.sym) : SYM[u.sym] || SYM.stern; return '<i>' + h + (u.w === 'mal' || u.w === 'alle' ? '<em>×' + u.f + '</em>' : '') + '</i>'; }
  function maleListe(ziel) { window.MeileListe(ziel, L, { sym: upSym, esc: esc, zahl: K.zahl, SYM: SYM, knopf: function (u) { return 'data-k="' + u.id + '"'; }, name: function (i) { return D.GERICHTE[L.st[i].g].n; }, leer: '¡Todo comprado! Ahora solo falta llevar las estaciones al nivel máximo.', best: best && best.u ? best.u.id : '' }); }
  function kaufeUp(id, e) { if (L.kaufUp(id)) { ton.spiele('up'); vib(18); aktual(); } else { ton.spiele('nein'); } }

  /* ---------- Bester Kauf ---------- */
  var best = null, bestUhr = 0; function maleBest() {
    if (offenSt >= 0 || startBild || S.tut < 3) { bestEl.hidden = true; return; } if (performance.now() - bestUhr > 350 || !best) { bestUhr = performance.now(); best = L.besterKauf(); } bestEl.hidden = !best; if (!best) return;
    var t, p; if (best.u) { if (L.ups[best.u.id]) { best = null; return maleBest(); } t = best.u.w === 'mal' ? best.u.txt : best.u.name; p = best.u.preis; } else { var s = L.st[best.i], n = D.GERICHTE[s.g].n; t = s.L ? n + ': nivel ' + (s.L + 1) : n + ' – construir'; p = L.preis(best.i); } setzT(bestEl.querySelector('span'), 'bt', t); setzT(bestEl.querySelector('em'), 'bp', K.zahl(p));
  }

  /* ---------- Stations-Kasten ---------- */
  var FARBE = ['#fbe0dc', '#fdeccb', '#dcefda', '#d9e8f8', '#ebdff8', '#d6eeec', '#fce5d5', '#ebf2d6', '#f9dce6', '#dfe4f7'];
  function oeffneSt(i) {
    if (!L.st[i].L && !L.baubar(i)) i = 0; if (stEl.hidden) stEl.classList.toggle('me-rechts', L.karte && L.st[i] && (L.st[i].x !== undefined ? L.st[i].x : (L.st[i].ms[0] || {}).x) < L.karte.W / 2); offenSt = i; B.wahl = i; var s = L.st[i], g = D.GERICHTE[s.g]; stEl.hidden = false; stEl.style.setProperty('--sf', FARBE[i % 10]);
    stEl.innerHTML = '<div class="me-st-kopf"><button class="me-pf" data-a="stv" aria-label="Estación anterior">' + SYM.li + '</button><div class="me-st-bild">' + bild(s.g) + '</div><div class="me-st-n"><b class="me-t">' + g.n + '</b><span></span><div class="me-sterne"></div></div><button class="me-pf" data-a="stn" aria-label="Estación siguiente">' + SYM.re + '</button><button class="me-pf" data-a="stz" aria-label="Cerrar">' + SYM.zu + '</button></div>' +
      '<div class="me-ziel"><span class="me-bar"><u></u></span><em style="font-style:normal"></em></div><div class="me-werte"><div><b><i>' + SYM.muenze + '</i><span data-w="g"></span></b>por porción</div><div><b><i>' + SYM.uhr + '</i><span data-w="t"></span></b><span class="me-wk">Cocción</span></div><div><b class="me-masch"></b><span data-w="m">Máquinas</span></div></div><button class="me-knopf me-t" data-a="hoch"><span data-w="k"></span><i>' + SYM.muenze + '</i><span data-w="p"></span></button>';
    ['sl', 'sn', 'sz', 'sg', 'st', 'sm', 'smt', 'kn', 'kt', 'kp'].forEach(function (k) { delete alt[k]; }); maleSt(true);   /* der Kasten ist neu gebaut – alles frisch hineinschreiben */ setTimeout(function () { if (offenSt === i && !tot) B.zeigeStation(i, stEl.offsetHeight + (W.classList.contains('me-quer') ? 0 : 92)); }, 0); bestEl.hidden = true; ton.spiele('klick');
  }
  function schliesseSt() { if (offenSt < 0) return; offenSt = -1; B.wahl = -1; stEl.hidden = true; haltAus(); B.zurueck(); if (B.zoomStand() <= 1.001) B.gesamt(); }
  function maleSt() {
    var i = offenSt, s = L.st[i], A = L.art, w = function (n) { return stEl.querySelector('[data-w=' + n + ']'); }, max = s.L >= A.max, p = L.preis(i), arm = L.geld < p; if (!w('k')) return;
    setzT(stEl.querySelector('.me-st-n span'), 'sl', s.L ? 'Nivel ' + s.L + ' de ' + A.max : 'Estación nueva'); var n = K.marken(s.L), a = L.letzteMarke(i), z = L.naechsteMarke(i), alle = K.marken(A.max);
    if (alt.sn !== i + ':' + n) { alt.sn = i + ':' + n; var h = ''; for (var j = 0; j < alle; j++) h += '<i>' + (j < n ? SYM.stern : SYM.sternleer) + '</i>'; stEl.querySelector('.me-sterne').innerHTML = h; }
    var next = 0; A.marken2.forEach(function (m) { if (!next && m > s.L) next = m; }); setzT(stEl.querySelector('.me-ziel em'), 'sz', !s.L ? '¡Vamos!' : max ? '¡Nivel máximo!' : z ? 'Nivel ' + z + ': ganancia ×2' + (next === z ? ' + máquina' : '') : next ? 'Nivel ' + next + ': máquina nueva' : 'hasta el nivel ' + A.max); stEl.querySelector('.me-ziel u').style.width = (max ? 100 : s.L ? (s.L - a) / Math.max(1, (z || A.max) - a) * 100 : 0) + '%';
    setzT(w('g'), 'sg', K.zahl(L.wert(i, Math.max(1, s.L)))); setzT(w('t'), 'st', String(Math.round(L.kochzeit(i) * 100) / 100).replace('.', ',') + ' s'); var ki = L.kisten(i), mk = s.m + ':' + ki; if (alt.sm !== mk) { alt.sm = mk; var h2 = ''; for (j = 0; j < Math.min(A.masch, s.ms.length); j++) h2 += '<i class="' + (j < s.m ? 'an' : j < s.m + ki ? 'ki' : '') + '"></i>'; stEl.querySelector('.me-masch').innerHTML = h2; setzT(w('m'), 'smt', s.m === 1 ? 'Máquina' : 'Máquinas'); }
    var kn = stEl.querySelector('.me-knopf'), art = ki ? 'me-gelb' : max ? 'me-blau' : arm ? 'me-arm' : ''; if (alt.kn !== art + mk) { alt.kn = art + mk; kn.className = 'me-knopf me-t ' + art + (halt ? ' me-halt' : ''); kn.querySelector('i').style.display = w('p').style.display = ki || max ? 'none' : ''; }
    setzT(w('k'), 'kt', ki ? 'Abrir la caja' : max ? 'Todo mejorado' : s.L ? 'Mejorar' : 'Construir'); setzT(w('p'), 'kp', K.zahl(p));
  }
  /* gedrückt halten: erst langsam, dann immer schneller; geht das Geld aus, wartet es und macht weiter */
  var schwung = 0, schwungBis = 0; function haltAn(i, was) { haltAus(); var j = performance.now(); halt = { i: i, seit: j, rest: 0, n: 0, s: j < schwungBis ? schwung : 0 }; einmal(i, true); var k = stEl.querySelector('.me-knopf'); if (k) k.classList.add('me-halt'); }
  function haltAus() { if (!halt) return; var j = performance.now(), d = j - halt.seit; schwung = d > 600 ? Math.min(4500, d - 300 + halt.s) : d > 300 || j < schwungBis ? halt.s : 0; schwungBis = j + 2200; halt = null; var k = stEl.querySelector('.me-knopf'); if (k) k.classList.remove('me-halt'); sichern(); }
  function einmal(i, erst) {
    if (L.kisten(i) > 0) { if (erst) { L.oeffne(i); if (halt) halt.pause = performance.now() + 420; } return false; }
    if (!L.kaufStufe(i)) { if (erst) ton.spiele('nein'); return false; } folge++; ton.spiele('stufe', halt ? halt.n : 0); if (halt) halt.n++; B.hopp(i); return true;
  }
  function haltSchritt(dt) { if (!halt) { return; } var t = performance.now() - halt.seit; if (t < 300 || halt.pause > performance.now()) return; var tempo = 7 + Math.min(73, (t - 300 + halt.s) / 1000 * 18); halt.rest += dt * tempo; while (halt && halt.rest >= 1) { halt.rest--; if (!einmal(halt.i)) { halt.rest = 0; break; } } }

  /* ================= Fenster ================= */
  function fenster(name, titel, inhalt, o) { o = o || {}; ansicht = name; ovEl.hidden = false; ovEl.className = 'me-ov' + (o.mitte ? ' me-mi' : ''); ovEl.innerHTML = '<div class="me-fe"><div class="me-fk"><h2 class="me-t">' + titel + '</h2>' + (o.edel ? '<span class="me-pille"><i>' + SYM.edel + '</i><b class="me-t">' + M.edel + '</b></span>' : '') + (o.fest ? '' : '<button class="me-x" data-a="zu" aria-label="Cerrar">' + SYM.zu + '</button>') + '</div>' + (o.tabs || '') + '<div class="me-fi">' + inhalt + '</div></div>'; ovEl._fest = o.fest; ovEl._zur = o.zurueck || null; haltAus(); }
  /* X, daneben tippen, Escape, Zurück-Taste: erst eine Ebene zurück (z. B. vom Teil in den Schrank), sonst zu */
  function zuX() { var z = ovEl._zur; if (z) { ovEl._zur = null; z(); } else zu(); }
  function zu() { ansicht = ''; ovEl.hidden = true; ovEl.innerHTML = ''; if (warte.length) setTimeout(function () { if (ovEl.hidden && !tot && warte.length) warte.shift()(); }, 160); }
  function nachher(f) { if (ovEl.hidden && !startBild) f(); else warte.push(f); }
  /* immer nur eine Meldung zur Zeit; die nächste wartet kurz, doppelte fallen weg */
  var meldWarte = [], meldUhr = 0, meldText = '';
  function meld(text, sym, img) { if (text === meldText || meldWarte.some(function (x) { return x[0] === text; })) return; meldWarte.push([text, sym, img]); if (meldWarte.length > 3) meldWarte.shift(); if (!meldUhr) meldNaechste(); }
  /* Dinge, die ohnehin oben als Schildchen stehen, nur die ersten drei Male erklären – sonst wird es oben voll */
  function selten(n) { var h = S.hin || (S.hin = {}); h[n] = (h[n] || 0) + 1; return h[n] <= 3; }
  function meldNaechste() {
    meldUhr = 0; meldText = ''; meldEl.innerHTML = ''; var x = meldWarte.shift(); if (!x || tot) return; meldText = x[0];
    meldEl.appendChild(el('<div>' + (x[2] ? bild(x[2]) : '<i>' + (x[1] || SYM.stern) + '</i>') + '<span>' + esc(x[0]) + '</span></div>')); meldUhr = setTimeout(meldNaechste, meldWarte.length ? 1500 : 2200);
  }

  function zeigeVerb() { if (gross) return; fenster('verb', 'Mejorar', ''); aktual(); }
  /* ---------- Stadt-Rekord: Bestzeiten aller sieben Läden zusammen ---------- */
  var MEDN = ['Bronce', 'Plata', 'Oro'], MEDF = [['#e3a673', '#9c5f35', '#ffdcbf'], ['#dde5f2', '#8391b0', '#ffffff'], ['#ffd25c', '#c48712', '#fff2b8']];
  function medaille(n, an) {
    var f = an ? MEDF[n] : ['#4b5677', '#363f5d', '#66719466'], b = an ? ['#5f86ee', '#3d5cc4'] : ['#414b6b', '#343d59'];
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 1.500h5l2.600 7.500-4 2z" fill="' + b[0] + '"/><path d="M18 1.500h-5l-2.600 7.500 4 2z" fill="' + b[1] + '"/><circle cx="12" cy="15.500" r="7.500" fill="' + f[1] + '"/><circle cx="12" cy="15" r="6.900" fill="' + f[0] + '"/><circle cx="12" cy="15" r="5.300" fill="none" stroke="' + f[2] + '" stroke-width="1" opacity=".8"/><path d="m12 11.300 1.150 2.350 2.600.370-1.880 1.830.450 2.580L12 17.200l-2.320 1.230.450-2.580-1.880-1.830 2.600-.370z" fill="' + f[1] + '"/></svg>';
  }
  function rekordText(t, vorher) {
    if (!t.n) return '¿Terminas los 7 locales en menos de ' + K.REKORD[0] / 60 + ' minutos en total?';
    if (t.n < 7) { var g = K.medaille(t.z + 1) - 1; return 'Hasta ahora ' + t.n + ' de 7 locales. ' + (g < 0 ? 'Ya es tarde para una medalla. Repite luego un local: cuenta tu mejor tiempo.' : 'Para ' + MEDN[g] + ' te quedan ' + K.uhr(K.REKORD[g] - t.z) + '.'); }
    var v = vorher && vorher.n === 7 && vorher.z > t.z ? K.uhr(vorher.z - t.z) + ' más rápido que antes. ' : '';
    return v + (t.m > 2 ? 'Oro: ¡más rápido, imposible!' : `Faltan ${K.uhr(t.z - K.REKORD[t.m])} para ${MEDN[t.m]}. Repite un local desde el mapa: cuenta tu mejor tiempo.`);
  }
  function rekordKasten(s, o) {
    o = o || {}; var t = K.stadtZeit(M, s); if (!s && t.n < 3) return '';   /* ganz am Anfang noch nicht – erst mal ankommen */
    return '<div class="me-rek' + (o.neu ? ' me-rekneu' : '') + '"><div class="me-rekk"><b class="me-t">' + (o.neu ? `¡Récord de ciudad: ${MEDN[o.neu - 1]}!` : 'Récord de ciudad: ' + esc(ort(s))) + '</b><em>' + SYM.uhr + (t.n ? K.uhr(t.z) : '0:00') + '</em></div><div class="me-med">' + K.REKORD.map(function (g, i) {
      var l = K.REKORDLOHN[i]; return '<span class="' + (t.m > i ? 'an' : '') + '"><i>' + medaille(i, t.m > i) + '</i><b>' + K.uhr(g) + '</b>' + (o.lohn && t.m <= i ? '<small>' + (l.ei ? '<i>' + eiSvg() + '</i>' : '') + (l.gk ? '<i>' + kisteSvg(1) + '</i>' : '') + (l.edel ? '<i>' + SYM.edel + '</i>' + l.edel : '') + '</small>' : '<small>' + MEDN[i] + '</small>') + '</span>'; }).join('') + '</div><p>' + rekordText(t, o.vorher) + '</p></div>';
  }
  function stadtZeile(s) {
    var t = K.stadtZeit(M, s); if (!t.n) return ''; return '<div class="me-szeit">' + [0, 1, 2].map(function (i) { return '<i>' + medaille(i, t.m > i) + '</i>'; }).join('') + '<b>' + K.uhr(t.z) + '</b><span>' + (t.n < 7 ? t.n + ' de 7 locales' : t.m > 2 ? '¡Tiempo de oro!' : `faltan ${K.uhr(t.z - K.REKORD[t.m])} para ${MEDN[t.m]}`) + '</span></div>';
  }
  /* Ab 13 Städten blättert die Karte in Zehner-Seiten – sonst wird sie bei hunderten Städten endlos lang und lahm */
  function kartenLeiste(von, bis) {
    var ende = M.stadt - M.stadt % 10; function k(v, t, aus) { return '<button data-a="karte" data-v="' + v + '"' + (aus ? ' disabled' : '') + '>' + t + '</button>'; }
    return '<div class="me-blatt">' + k(0, 'Inicio', !von) + k(von - 10, '‹ Atrás', !von) + '<b>Ciudad ' + (von + 1) + '–' + (bis + 1) + '</b>' + k(von + 10, 'Más ›', von >= ende) + k(ende, 'Última', von >= ende) + '</div>';
  }
  function zeigeKarte(ab) {
    var h = '', s, n, viele = M.stadt > 11, von = 0, bis = M.stadt + 1;
    if (viele) { von = ab === undefined ? S.wo[0] : ab; von = Math.max(0, Math.min(M.stadt, von)); von -= von % 10; bis = Math.min(M.stadt + 1, von + 9 + (von + 9 === M.stadt ? 1 : 0)); h = kartenLeiste(von, bis); }
    for (s = von; s <= bis; s++) { var o = D.STAEDTE[s % D.STAEDTE.length], st2 = 0; h += '<div class="me-ort" style="--o1:' + heller(o.f.haupt) + ';--o2:' + o.f.haupt + '"><h3 class="me-t">' + esc(ort(s)) + '<small>' + (s > M.stadt ? SYM.schloss.replace('<svg', '<svg style="width:18px"') : 'STERNE') + '</small></h3>' + (s > M.stadt ? '' : stadtZeile(s)) + '<div class="me-laeden">';
      for (n = 0; n < 7; n++) { var auf = erreicht(s, n), f = K.fe(M, s + ':' + n), ist = S.wo[0] === s && S.wo[1] === n; if (f) st2 += f.st; h += '<button class="me-laden' + (auf ? '' : ' me-gesperrt') + (ist ? ' me-jetzt' : '') + '" ' + (auf ? 'data-l="' + s + ':' + n + '"' : 'disabled') + '>' + bild(o.l[n][1][o.l[n][1].length - 1]) + '<span>' + esc(o.l[n][0]) + '</span>' + (f ? '<small style="color:var(--m);font-size:11px">' + K.dauer(f.z) + '</small>' + sterne(f.st) : auf ? '<small style="color:#5fdca6;font-size:11.5px">' + (ist ? 'estás aquí' : 'abierto') + '</small>' : '<i>' + SYM.schloss + '</i>') + '</button>'; }
      h = h.replace('STERNE', '<i>' + SYM.stern + '</i>' + st2 + ' / 21') + '</div></div>'; }
    fenster('karte', 'La Calle', h + (viele ? kartenLeiste(von, bis) : '')); var j = ovEl.querySelector('.me-jetzt'); if (j) j.scrollIntoView({ block: 'center' }); else if (viele) { j = ovEl.querySelector('.me-blatt'); if (j) j.scrollIntoView({ block: 'end' }); }
  }
  function sterne(n) { var h = '<span class="me-sterne">'; for (var i = 0; i < 3; i++) h += '<i style="animation-delay:' + (0.15 + i * 0.18) + 's">' + (i < n ? SYM.stern : SYM.sternleer) + '</i>'; return h + '</span>'; }
  function schalter(a, sym, t, u, an) { return '<button class="me-schalter' + (an ? ' an' : '') + '" data-a="' + a + '"><i>' + sym + '</i><span>' + t + '<small>' + u + '</small></span>' + (an === undefined ? '' : '<u></u>') + '</button>'; }
  function zeigeEinst() { fenster('einst', 'Ajustes', schalter('oton', SYM.laut, 'Sonidos', 'Monedas, máquinas, vítores', !!S.opt.ton) + schalter('omus', SYM.note, 'Música', 'Cada ciudad tiene su propia canción', !!S.opt.mus) + (S.opt.mus ? schalter('olied', SYM.re, 'Otra canción', 'Suena ahora: ' + ton.lied()) : '') + (navigator.vibrate ? schalter('ovib', SYM.glocke, 'Vibración', 'Un breve zumbido con los premios', !!S.opt.vib) : '') + schalter('hilfe', SYM.lampe, 'Cómo se juega', 'Explicado en breve') + (L ? schalter('neu', SYM.neustart, 'Empezar de nuevo este local', esc(L.name) + ' desde cero') + (S.vorher && S.vorher.k === L.bei ? schalter('neuvor', SYM.neustart, '↩ Deshacer el reinicio', 'Recupera tu progreso anterior de ' + esc(L.name) + ' tal como estaba') : '') : '') + '<div class="me-reset"></div>'); if (stand) stand.fuelle(ovEl.querySelector('.me-reset'), function (sym, t, u) { return '<button class="me-schalter"><i style="background:#e8756a">' + SYM.neustart + '</i><span>' + t + '<small>' + u + '</small></span></button>'; }); }
  /* Laden neu anfangen: erst fragen, danach jederzeit rückgängig (S.vorher). S.se merkt sich, für welche Sterne es schon Edelsteine gab */
  function fragNeu() { fenster('neu', '¿Empezar de nuevo?', '<div class="me-fest"><p>«' + esc(L.name) + '» empieza desde cero.</p></div>' + zeile(SYM.hammer, 'Se pierde', 'Estaciones, mejoras y monedas de este local') + zeile(SYM.haken, 'Se queda', 'Gemas, equipo, mascotas, bóveda, cajas y todos los locales terminados') + '<div class="me-reihe" style="margin-top:12px"><button class="me-knopf me-t me-blau" data-a="zu">Mejor no</button><button class="me-knopf me-t" data-a="neuja">Empezar de nuevo</button></div>', { mitte: 1, zurueck: zeigeEinst }); }
  function neuLaden(st) { var w = S.wo.slice(), k = L.bei; if (st) S.laeden[k] = st; else delete S.laeden[k]; L = null; zu(); oeffneLaden(w[0], w[1]); sichern(); }
  function neuAnfang() { var k = L.bei, se = S.se = S.se || {}, a = se[k] || []; se[k] = L.st.map(function (s) { return Math.max(K.marken(s.L), a[s.i] || 0); }); S.vorher = { k: k, st: L.stand() }; neuLaden(null); ton.spiele('up'); meld('¡A empezar otra vez! Puedes deshacerlo en los ajustes.', SYM.neustart); }
  function neuVor() { if (!S.vorher || S.vorher.k !== L.bei) return; var v = S.vorher.st; S.vorher = { k: L.bei, st: L.stand() }; neuLaden(v); ton.spiele('up'); meld('Tu progreso anterior ha vuelto.', SYM.haken); }
  function zeigeHilfe() { function z(s, t, u) { return '<div class="me-zeile"><i>' + s + '</i><span><b>' + t + '</b><small>' + u + '</small></span></div>'; } fenster('hilfe', 'Cómo se juega', z(SYM.hoch.replace('#fff', '#3fae2c'), 'Toca una estación', 'Se abre un panel. Mantén pulsado el botón y la estación mejora cada vez más.') + z(SYM.hammer, 'Estaciones nuevas', 'Con la primera en pie, construye cualquiera que puedas pagar. Su sitio se pone verde.') + z(SYM.stern, 'Junta estrellas', 'Con cada estrella el plato da el doble, y tú recibes una gema.') + z(SYM.kiste.replace(/#fff"/g, '#e0a860"'), 'Abre cajas de madera', 'La caja que se mueve trae una máquina nueva.') + z(SYM.koch, 'Mejorar', 'Más ayudantes, zapatos más rápidos, más clientes y mejores recetas.') + z(SYM.gut, 'Comida dorada', 'Lo perfecto es dorado y paga ×6, lo morado es épico y paga ×26. A veces todo sale doble. Eso lo dan la ropa, los utensilios y las mascotas.') + z(SYM.muenze, 'Propinas', 'Toca las monedas en el mostrador y las mesas. En una avalancha cada cliente deja algo. Se queda ahí hasta que lo recojas tú o tu mascota.') + z(SYM.hammer, 'Mudanza', '¿Todo al nivel máximo? Entonces te mudas al siguiente local.') + z(medaille(2, 1), 'Récord de ciudad', 'Se suman los mejores tiempos de los 7 locales de una ciudad. Con menos de 12, 9 y 7 minutos ganas medallas. Puedes repetir cualquier local desde el mapa.') + z(window.MeileTag.TAFEL, 'Plato del día', 'Elige un plato: durante 3 minutos lo piden todos los clientes. Listo enseguida en cada local nuevo.') + z(SYM.lampe, 'Mejor compra', 'Abajo siempre ves lo que más conviene ahora.'), { zurueck: ansicht === 'einst' && !ovEl.hidden ? zeigeEinst : null }); }

  /* ---------- Turbo, Geschenk, Geldgeber ---------- */
  function turbo() { if (L.turbo > 0) return; if (M.turbo.l < 1) { ton.spiele('nein'); meld('Cargando: cada cliente contento ayuda', SYM.glocke.replace('#fff', '#ffc933')); return; } M.turbo.l = 0; zaehle('turbo'); L.turboVoll = L.turbo = L.boni.tresor.dauer; ton.spiele('glocke'); vib([20, 40, 20]); meld('¡Turbo! Todo da más dinero', SYM.glocke.replace('#fff', '#ffc933')); aktual(); }
  function heute() { var d = new Date(); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); }
  function geschenkDa() { return M.stadt + M.nr > 0 && S.geschenk !== heute(); }
  function neuerGeldgeber() { geldgeber = { x: L.karte.W * (0.34 + Math.random() * 0.32), z: L.nr < 2 ? 1.1 : 2.6, uhr: 28 }; B.spezial(geldgeber); }
  /* Ist der Geldgeber da, aber nicht zu sehen (herangezoomt, weggeschoben oder von einem Kasten verdeckt), zeigt ein runder Knopf mit Pfeil zu ihm. Antippen fährt hin */
  var ggEl = q('.me-gg'), ggUhr = 0; ggEl.querySelector('b').innerHTML = SYM.muenze;
  function geberSicht() { var b = feld.getBoundingClientRect(); return [2.45, 0.9].every(function (y) { var p = B.auf(geldgeber.x, y, geldgeber.z), e; if (p[0] < 12 || p[1] < 12 || p[0] > b.width - 12 || p[1] > b.height - 12) return false; e = document.elementFromPoint(b.left + p[0], b.top + p[1]); return !e || feld.contains(e) || ggEl.contains(e) || !W.contains(e); }); }
  function maleGeber() {
    if (!geldgeber || startBild || !ovEl.hidden || geberSicht()) { if (!ggEl.hidden) ggEl.hidden = true; return; }
    var w = W.getBoundingClientRect(), re = w.width - feld.getBoundingClientRect().width, rechts = (W.classList.contains('me-quer') ? 98 : 10) + re, y = 0, o = [w.width - rechts - 60, w.width - rechts];
    ['.me-kopf .me-ed', '.me-umbau', '.me-takt', '.me-tg'].forEach(function (s) { var e = q(s), r; if (!e || e.hidden) return; r = e.getBoundingClientRect(); if (r.width && r.right - w.left > o[0] && r.left - w.left < o[1]) y = Math.max(y, r.bottom - w.top); });
    if (stEl && !stEl.hidden) { var sr = stEl.getBoundingClientRect(); if (sr.right - w.left > o[0] && y + 90 > sr.top - w.top) y = Math.max(0, sr.top - w.top - 90); }
    if (!ggEl._b) { ggEl._b = 1; ggEl.querySelector('i').innerHTML = '<span><img alt="" src="' + window.MeileTeile.figur({ hut: 'hut:10', kleid: 'kleid:10' }, '') + '"></span>'; } ggEl.style.right = rechts + 'px'; ggEl.style.top = Math.round(y + 15) + 'px'; ggEl.hidden = false; var p = B.auf(geldgeber.x, 1.6, geldgeber.z), cx = w.width - rechts - 28, cy = y + 15 + 28; ggEl.style.setProperty('--gw', Math.round(Math.atan2(p[1] - cy, p[0] - cx) * 180 / Math.PI) + 'deg'); ggEl.style.setProperty('--gz', Math.max(0, geldgeber.uhr / 28).toFixed(3));
  }
  function zumGeber() { if (!geldgeber) return; schliesseSt(); B.zeigePunkt(geldgeber.x, geldgeber.z); if (geldgeber.uhr < 8) geldgeber.uhr = 8; }
  function nimmGeldgeber() { if (!geldgeber) return; geldgeber = null; zaehle('koffer'); B.spezial(null); gaesteRuf = 75 + Math.random() * 60; var bw = Math.max(L.rate * 70, billigste() * 2) * L.boni.tresor.koffer, h, ed = Math.random() < 0.22 ? 2 + ((Math.random() * 3) | 0) : 0; L.geld += bw; L.ges += bw; M.edel += ed; ton.spiele('selten', 1); vib(25); meld('Al inversor le gusta tu local: +' + K.zahl(bw) + (ed ? ' y ' + ed + ' gemas' : ''), SYM.muenze); aktual(); }
  function billigste() { var m = 1e300; for (var i = 0; i < L.st.length; i++) if (L.st[i].L < L.art.max && L.baubar(i)) m = Math.min(m, L.preis(i)); return m > 1e299 ? 0 : m; }

  /* ================= Laden fertig ================= */
  var ZIEL3 = [2.5, 5, 6.5, 9, 11, 11, 20];
  function umbau() {
    if (!L.kannUmbauen()) { if (L.alleMax()) meld('Faltan ' + K.zahl(L.umbauPreis() - L.geld) + ' y podemos empezar', SYM.hammer); else meld('Primero lleva todas las estaciones al nivel máximo', SYM.hammer); return; }
    schliesseSt(); var s = L.stadt, n = L.nr, key = L.bei, erst = s === M.stadt && n === M.nr, z = Math.round(L.zeit), zr = z + Math.round(L.pauseX || 0), vorher = K.stadtZeit(M, s), st3 = z <= ziel3(n, s) ? 3 : z <= ziel3(n, s) * 2 ? 2 : 1, f = K.fe(M, key), neuSt = Math.max(0, st3 - (f ? f.st : 0)), lohn = K.lohn(n), bekommt = erst ? { edel: lohn.edel + st3, kk: lohn.kk, gk: lohn.gk, ei: lohn.ei } : { edel: 1 + neuSt * 2, kk: n > 2 ? 1 : 0, gk: 0, ei: 0 };
    zaehle('laden'); if (ziele && ziele.abschluss(key)) bekommt.kk++; M.edel += bekommt.edel; M.kk += bekommt.kk; M.gk += bekommt.gk; M.ei += bekommt.ei; K.setzeFe(M, key, { st: Math.max(st3, f ? f.st : 0), z: f ? Math.min(f.z, zr) : zr, n: (f ? f.n : 0) + 1 }); var rk = K.holRekord(M, s); if (rk) { M.zahl.rekord = (M.zahl.rekord || 0) + rk.neu; ['edel', 'kk', 'gk', 'ei'].forEach(function (x) { M[x] += rk[x]; bekommt[x] += rk[x]; }); } delete S.laeden[key]; if (S.se) delete S.se[key]; if (S.vorher && S.vorher.k === key) delete S.vorher;
    if (erst) { M.nr++; if (M.nr > 6) { M.nr = 0; M.stadt++; K.packe(M); } } S.wo = [M.stadt, M.nr]; var name = L.name, neu = D.STAEDTE[M.stadt % D.STAEDTE.length].l[M.nr][0]; var alterL = L; L = null; try { S.t = Date.now(); localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* voll */ } L = alterL; gesperrt = true;
    ton.spiele('fertig'); vib([30, 60, 30, 60, 80]); konfetti();
    var bt = '<div class="me-beute">' + (bekommt.edel ? '<div><i>' + SYM.edel + '</i><b>+' + bekommt.edel + '</b>Gemas</div>' : '') + (bekommt.kk ? '<div><i>' + kisteSvg(0) + '</i><b>+' + bekommt.kk + '</b>' + (bekommt.kk > 1 ? 'cajas pequeñas' : 'caja pequeña') + '</div>' : '') + (bekommt.gk ? '<div><i>' + kisteSvg(1) + '</i><b>+' + bekommt.gk + '</b>' + (bekommt.gk > 1 ? 'cajas grandes' : 'caja grande') + '</div>' : '') + (bekommt.ei ? '<div><i>' + eiSvg() + '</i><b>+' + bekommt.ei + '</b>' + (bekommt.ei > 1 ? 'Huevos de mascota' : 'Huevo de mascota') + '</div>' : '') + '</div>';
    fenster('fertig', erst && n === 6 ? '¡Ciudad completada!' : '¡Lo lograste!', '<div class="me-fest">' + sterne(st3) + '<p>«' + esc(name) + '» está completo, en ' + K.dauer(z).replace(/\.$/, '') + '.' + (st3 < 3 ? '<br>En menos de ' + K.dauer(ziel3(n, s) * (st3 === 2 ? 1 : 2)) + ' hay una estrella más.' : '') + (zr - z > 30 && (s || n > 1) ? '<br>Para el récord de ciudad, el dinero de tu pausa cuenta como tiempo: +' + K.dauer(zr - z).replace(/\.$/, '') + '.' : '') + '</p>' + rekordKasten(s, { neu: rk ? rk.m : 0, vorher: vorher }) + bt + '<button class="me-knopf me-t" data-a="weiter">Siguiente: ' + esc(neu) + '</button></div>', { mitte: 1, fest: 1 });
  }
  function weiter() { gesperrt = false; L = null; zu(); oeffneLaden(M.stadt, M.nr); if (opts.onNext) try { opts.onNext(); } catch (e) { /* egal */ } if (M.kk + M.gk + M.ei && M.stadt * 7 + M.nr < 4) nachher(zeigeKisten); }
  function konfetti() { var c = document.createElement('canvas'), x = c.getContext('2d'), b = W.getBoundingClientRect(), p = [], t = 0, i; c.width = b.width; c.height = b.height; c.style.cssText = 'position:absolute;inset:0;z-index:9;pointer-events:none;opacity:.85;-webkit-mask:linear-gradient(#000 38%,transparent 52%);mask:linear-gradient(#000 38%,transparent 52%)'; W.appendChild(c); for (i = 0; i < 90; i++) p.push({ x: b.width * (0.5 + (Math.random() - 0.5) * 0.3), y: b.height * 0.42, vx: (Math.random() - 0.5) * 620, vy: -260 - Math.random() * 520, f: ['#ff5a4a', '#ffc933', '#4fae5a', '#3d8be0', '#a55be0', '#ffffff'][i % 6], r: Math.random() * 6, g: 5 + Math.random() * 6 }); (function lauf() { t += 1 / 60; x.clearRect(0, 0, c.width, c.height); p.forEach(function (o) { o.vy += 900 / 60; o.vx *= 0.985; o.x += o.vx / 60; o.y += o.vy / 60; o.r += 0.15; x.save(); x.translate(o.x, o.y); x.rotate(o.r); x.fillStyle = o.f; x.fillRect(-o.g / 2, -o.g / 2 * Math.abs(Math.cos(o.r * 1.7)), o.g, o.g * Math.abs(Math.cos(o.r * 1.7)) + 1); x.restore(); }); if (t < 2.6 && !tot) requestAnimationFrame(lauf); else c.remove(); })(); }

  /* ================= Kisten, Ausrüstung, Haustiere, Tresor (meile-schrank.js) ================= */
  function kisteSvg(n) { var f = [['#e0a860', '#c98a3c', '#ff7a6a'], ['#8f7bff', '#6a4fe0', '#ffd34d'], ['#ffd34d', '#f0a51e', '#ff5a7a']][n]; return Bi('<path d="M5 20h38v18a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z" fill="' + f[0] + '"/><path d="M5 20h38v6H5z" fill="' + f[1] + '"/><path d="M3 11h42v10H3z" fill="' + f[0] + '"/><path d="M20 11h8v31h-8z" fill="' + f[2] + '"/><path d="M24 11C17 11 11 9 12 5.500c1-4 10-2 12 5.500 2-7.500 11-9.500 12-5.500C37 9 31 11 24 11z" fill="' + f[2] + '"/>', '48 48'); }
  function eiSvg() { return Bi('<path d="M24 4c9 0 16 14 16 24a16 16 0 0 1-32 0C8 18 15 4 24 4z" fill="#fff4dc" stroke="#e0c08a" stroke-width="2"/><circle cx="18" cy="20" r="4" fill="#7fd0c8"/><circle cx="31" cy="26" r="5" fill="#ff9a86"/><circle cx="20" cy="34" r="3.500" fill="#ffc933"/>', '48 48'); }
  var schrank = window.MeileSchrank ? window.MeileSchrank({ S: S, M: M, SYM: SYM, el: el, esc: esc, fenster: fenster, zu: zu, ton: ton, vib: vib, meld: meld, kisteSvg: kisteSvg, eiSvg: eiSvg, wurzel: ovEl, sichern: sichern, heute: heute, geschenkDa: geschenkDa, neu: function () { if (L) { L.auffrischen(); L.leute.forEach(function (a) { if (a.ich) a._m = null; }); } aktual(true); }, konfetti: konfetti, ansicht: function () { return ovEl.hidden ? '' : ansicht; }, zaehle: function (x, n) { zaehle(x, n); } }) : null;
  /* Events (meile-event.js): Knöpfe am linken Rand */
  var events = window.MeileEvent ? window.MeileEvent({ S: S, M: M, L: function () { return L; }, SYM: SYM, el: el, esc: esc, wurzel: W, fenster: fenster, zu: zu, ton: ton, vib: vib, meld: meld, sichern: sichern, konfetti: konfetti, kisteSvg: kisteSvg, eiSvg: eiSvg, zahl: K.zahl, dauer: K.dauer, heim: function () { eventZu(); } }) : null, evEl = q('.me-ev'), evAlt = '', evUhr = 0;
  var tagG = window.MeileTag({ L: function () { return startBild ? null : L; }, knopf: q('.me-tg'), wurzel: W, SYM: SYM, bild: bild, esc: esc, zahl: K.zahl, ton: ton, vib: vib, meld: meld, fenster: fenster, zu: zu, feld: function () { return ansicht === 'tag' ? ovEl.querySelector('.me-fi') : null; }, ansicht: function () { return ovEl.hidden ? '' : ansicht; } });
  function eventZu() { letzt = 0; aktual(true); mukke(); maleEvents(true); }
  function rest(ms) { var s = Math.max(0, (ms - Date.now()) / 1000), t = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24; return t ? t + ' T ' + h + ' h' : h ? h + ' h ' + Math.floor(s / 60 % 60) + ' m' : Math.ceil(s / 60) + ' min'; }
  var EVSYM = Bi('<path d="M4 6.500h16v14H4zM4 10.500h16M8 3.500v4M16 3.500v4" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="m12 11.900 1 2 2.200.3-1.600 1.500.4 2.200-2-1-2 1 .4-2.200-1.600-1.500 2.200-.3z" fill="#f2c55c"/>');
  /* Alle laufenden Events in einem Fenster */
  function zeigeEvents(still) {
    var l = events.liste(), h = '<p class="me-tgt">Pequeños mundos con sus propias reglas y premios. Mientras tanto, tu local sigue ganando.</p>' + l.map(function (e) { return '<button class="me-zeile me-rez me-evz" data-a="event" data-e="' + e.id + '" style="--ef:' + e.farbe[0] + '"><i>' + e.sym + '</i><span><b>' + esc(e.name) + '</b><small>' + esc(e.id === 'regal' ? 'Las pociones embotelladas actúan en tu local' : (window.MeileEventKern.WELTEN[e.id] || {}).kurz || '') + '</small></span><em class="me-tgm' + (e.punkt ? '' : ' me-tgg') + '">' + (e.punkt ? (e.id === 'regal' || !(S.event && S.event.z && S.event.z[e.id]) ? 'Nuevo' : '¡Premio!') : e.text ? esc(e.text) : 'quedan ' + rest(e.bis)) + '</em></button>'; }).join('');
    if (still) { if (h !== evFenster) { evFenster = h; ovEl.querySelector('.me-fi').innerHTML = h; } return; } evFenster = h; fenster('events', 'Eventos', h);
  }
  var evFenster = '';
  function maleEvents() {
    var l = events && (M.stadt || M.nr > 1) ? events.liste() : [], neu = l.filter(function (e) { return e.punkt; }).length, h = l.length ? '<button data-a="events" title="Eventos" aria-label="Eventos"><i>' + EVSYM + '</i>' + (neu ? '<span class="me-zahl">' + neu + '</span>' : '') + '<small>Eventos</small></button>' : ''; if (ansicht === 'events' && !ovEl.hidden) zeigeEvents(true);
    if (ziele && (M.nr || M.stadt)) { var zo = ziele.offen(); h = '<button data-a="ziele" title="Metas" aria-label="Metas"><i>' + SYM.liste + '</i>' + (zo ? '<span class="me-zahl">' + zo + '</span>' : '') + '<small>Metas</small></button>' + h; } if (h !== evAlt) { evAlt = h; evEl.innerHTML = h; }
  }
  var ziele = window.MeileZiele ? window.MeileZiele({ rekord: function () { var h = L ? rekordKasten(L.stadt, { lohn: 1 }) : ''; return h && '<div class="me-ue">Los siete locales a contrarreloj</div>' + h; }, S: S, M: M, L: function () { return L; }, SYM: SYM, esc: esc, fenster: fenster, wurzel: ovEl, ton: ton, vib: vib, meld: meld, sichern: sichern, kisteSvg: kisteSvg, neu: function () { aktual(true); maleEvents(); }, ansicht: function () { return ovEl.hidden ? '' : ansicht; } }) : null; function zaehle(x, n) { if (ziele) ziele.zaehle(x, n); }
  function zeigeKisten() { if (schrank) schrank.kisten(); } function zeigeAus(t) { if (schrank) schrank.ausruestung(t); }

  /* ================= Tippen, Ziehen, Zoomen ================= */
  var fin = {}, zieht = false, abst = 0, start0 = null;
  function pos(e) { var b = feld.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
  feld.addEventListener('pointerdown', function (e) { if (startBild) return; try { feld.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } var p = pos(e); fin[e.pointerId] = p; if (Object.keys(fin).length === 1) { zieht = false; start0 = p; } else { zieht = true; var k = Object.keys(fin); abst = Math.hypot(fin[k[0]][0] - fin[k[1]][0], fin[k[0]][1] - fin[k[1]][1]); } });
  feld.addEventListener('pointermove', function (e) { if (!fin[e.pointerId]) return; var p = pos(e), a = fin[e.pointerId], k = Object.keys(fin); if (k.length > 1) { fin[e.pointerId] = p; var d = Math.hypot(fin[k[0]][0] - fin[k[1]][0], fin[k[0]][1] - fin[k[1]][1]), mx = (fin[k[0]][0] + fin[k[1]][0]) / 2, my = (fin[k[0]][1] + fin[k[1]][1]) / 2; if (abst > 10) B.zoom(d / abst, mx, my); abst = d; B.zieh((p[0] - a[0]) / 2, (p[1] - a[1]) / 2); return; } if (!zieht && Math.hypot(p[0] - start0[0], p[1] - start0[1]) < 9) return; zieht = true; B.zieh(p[0] - a[0], p[1] - a[1]); fin[e.pointerId] = p; });
  function hochgenommen(e) { if (!fin[e.pointerId]) return; var p = fin[e.pointerId], allein = Object.keys(fin).length === 1; delete fin[e.pointerId]; if (allein && !zieht && e.type === 'pointerup') tippe(p[0], p[1]); }
  feld.addEventListener('pointerup', hochgenommen); feld.addEventListener('pointercancel', hochgenommen);
  feld.addEventListener('wheel', function (e) { e.preventDefault(); var p = pos(e); B.zoom(Math.exp(-e.deltaY * 0.0014), p[0], p[1]); }, { passive: false });
  function tippe(x, y) { var t = B.tippe(x, y); if (!t) { if (offenSt >= 0) schliesseSt(); return; } if (t.art === 'trink') { L.nimmTrinkBei(t.k); vib(10); } else if (t.art === 'spezial') nimmGeldgeber(); else if (t.art === 'tafel') { schliesseSt(); if (!q('.me-tg').hidden) tagG.zeige(); } else if (t.art === 'kiste') { L.oeffne(t.i); vib(20); } else oeffneSt(t.i); }
  W.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  W.addEventListener('pointerdown', function (e) { var b = e.target.closest && e.target.closest('[data-a=hoch]'); if (b && offenSt >= 0) { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } haltAn(offenSt); aktual(); } var be = e.target.closest && e.target.closest('[data-a=best]'); if (be && best && !best.u) { bestHalt(e, be); } });
  function bestHalt(e, b) { var i = best.i; try { b.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } haltAn(i); b._t = performance.now(); aktual(); }
  function los() { haltAus(); } W.addEventListener('pointerup', los); W.addEventListener('pointercancel', los); W.addEventListener('lostpointercapture', los);
  W.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button'); if (!b) { if (e.target === ovEl && !ovEl._fest) { ton.spiele('klick'); zuX(); } return; } if (b.dataset.k) { kaufeUp(b.dataset.k); return; } if (b.dataset.l) { var p = b.dataset.l.split(':'); ton.spiele('klick'); zu(); if (b.dataset.l !== S.wo.join(':')) oeffneLaden(+p[0], +p[1]); return; }
    var a = b.dataset.a; if (!a) return; if (a !== 'hoch' && a !== 'best' && a !== 'turbo') ton.spiele('klick');
    if (a === 'zu') zuX(); else if (a === 'geber') zumGeber(); else if (a === 'tag') { schliesseSt(); tagG.zeige(); } else if (a === 'events') { schliesseSt(); zeigeEvents(); } else if (a === 'info') fenster('info', esc(L.name), ladenInfo(1)); else if (a === 'rezept') nimmRezept(b.dataset.t); else if (a === 'verb') zeigeVerb(); else if (a === 'karte') zeigeKarte(b.dataset.v === undefined ? undefined : +b.dataset.v); else if (a === 'einst') zeigeEinst(); else if (a === 'neu') fragNeu(); else if (a === 'neuja') neuAnfang(); else if (a === 'neuvor') neuVor(); else if (a === 'hilfe') zeigeHilfe(); else if (a === 'kisten') zeigeKisten(); else if (a === 'aus') zeigeAus(); else if (a === 'turbo') turbo(); else if (a === 'event') { schliesseSt(); if (events) { zu(); evWer = b.dataset.e; events.oeffne(evWer); mukke(); } } else if (a === 'umbau') umbau(); else if (a === 'weiter') weiter(); else if (a === 'heim') { if (!zumStart() && opts.heim) { sichern(); opts.heim(); } }
    else if (a === 'stz') schliesseSt(); else if (a === 'stv' || a === 'stn') { var ng = L.st[0].L ? L.st.length : 1, d = a === 'stn' ? 1 : ng - 1; oeffneSt((offenSt + d) % ng); }
    else if (a === 'best') { if (best && best.u) kaufeUp(best.u.id); best = null; maleBest(); } else if (a === 'oton') { S.opt.ton = ton.ton = !S.opt.ton; zeigeEinst(); sichern(); } else if (a === 'omus') { S.opt.mus = ton.mus = !S.opt.mus; mukke(); zeigeEinst(); sichern(); } else if (a === 'olied') { ton.weiter(); zeigeEinst(); } else if (a === 'ovib') { S.opt.vib = !S.opt.vib; vib(200); zeigeEinst(); sichern(); }
    else if (a === 'einsammeln') { zu(); } else if (ziele && ziele.klick(a, b)) { /* erledigt */ } else if (schrank) schrank.klick(a, b);
  });
  function taste(e) { if (tot || startBild || !W.isConnected) return; if (e.key === 'Escape') { if (!ovEl.hidden && !ovEl._fest) zuX(); else if (offenSt >= 0) schliesseSt(); } else if (offenSt >= 0 && ovEl.hidden && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { var b = stEl.querySelector('[data-a=' + (e.key === 'ArrowRight' ? 'stn' : 'stv') + ']'); if (b) b.click(); } else if (offenSt >= 0 && ovEl.hidden && e.key === ' ' && !e.repeat) { e.preventDefault(); haltAn(offenSt); } } function tasteHoch(e) { if (e.key === ' ') haltAus(); }
  window.addEventListener('keydown', taste); window.addEventListener('keyup', tasteHoch);

  /* ================= Einführung: Finger zeigt, was zu tun ist ================= */
  var finger = null; function einfuehrung() {
    var z = null, p; if (startBild || !ovEl.hidden || S.tut >= 3) z = null; else if (S.tut === 0) { if (L.st[0].L) S.tut = 1; else if (offenSt < 0) { p = B.auf(L.st[0].schild.x, 0.3, L.st[0].schild.z); z = [p[0] - 4, p[1] + 6]; } else z = knopfMitte(); } else if (S.tut === 1) { if (L.st[0].L >= 6) { S.tut = 2; } else if (offenSt >= 0 && !halt && L.geld >= L.preis(0)) z = knopfMitte(); else if (offenSt < 0 && L.geld >= L.preis(0)) { p = B.auf(L.st[0].schild.x, 0.3, L.st[0].schild.z); z = [p[0] - 4, p[1] + 6]; } } else if (S.tut === 2) { var kn = q('[data-a=verb]'); if (Object.keys(L.ups).length) S.tut = 3; else if (!gross && L.offen().some(function (u) { return u.preis <= L.geld; }) && ansicht !== 'verb') { var b = kn.getBoundingClientRect(), w = W.getBoundingClientRect(); z = [b.left - w.left + b.width * 0.6, b.top - w.top + b.height * 0.5]; } }
    function knopfMitte() { var b = stEl.querySelector('.me-knopf').getBoundingClientRect(), w = W.getBoundingClientRect(); return [b.left - w.left + b.width * 0.72, b.top - w.top + b.height * 0.45]; }
    if (z && !finger) { finger = el('<div class="me-finger">' + S_FINGER + '</div>'); W.appendChild(finger); } if (finger) { finger.hidden = !z; if (z) { finger.style.left = z[0] + 'px'; finger.style.top = z[1] + 'px'; } }
  }
  var S_FINGER = Bi('<path d="M17 6.500a4 4 0 0 1 8 0V22l2-.500a4 4 0 0 1 5 2 4 4 0 0 1 5 1.500c4 0 5.500 2.500 5.500 5.500 0 8-1.500 17.500-14.500 17.500-8 0-11-5-14-10.500L9.500 30c-1.500-3 1.500-6 4.500-4.500l3 2z" fill="#fff" stroke="#2c3350" stroke-width="2.600" stroke-linejoin="round"/>', '48 52');

  /* ================= Ablauf ================= */
  function ereignis(e) {
    B.melde(e); tagG.ereignis(e); var a = e.a, s; if (a === 'tag' && e.an) zaehle('tag'); if (a === 'satt') { zaehle('gast'); if (e.g.sturm) zaehle('tipp'); } else if (a === 'stern' || a === 'up') zaehle(a); else if (a === 'gut' && e.q >= 1) zaehle('perfekt', e.n || 1); else if (a === 'trinkweg') zaehle('trink', e.t.n || 1);
    if (a === 'regel') { if (e.an && L.regel.ruf && !startBild) { if (selten('r' + L.stadt)) meld(L.regel.ruf, SYM.uhr); ton.spiele('neu'); } } else if (a === 'sturm') { if (e.an) { ton.spiele('glocke'); vib([20, 40, 20]); if (selten('sturm')) meld('¡Avalancha! Cada cliente deja propina', SYM.gast); } else if (e.w > 0) meld('Fin de la avalancha: ' + K.zahl(e.w) + ' en propinas' + (e.da && !L.boni.trink ? ': ¡recógelas!' : ''), SYM.muenze); }
    if (a === 'muenze') { if (!e.tipp) ton.spiele('muenze', e.q); } else if (a === 'stern') { ton.spiele('stern'); vib(25); if (e.n > (((S.se || {})[L.bei] || [])[e.i] || 0)) M.edel++; alt.e = null; }
    else if (a === 'gebaut') { ton.spiele('bauen'); vib(20); } else if (a === 'maschine') { ton.spiele('kiste'); } else if (a === 'neu') ton.spiele('neu'); else if (a === 'trinkweg') { if (!e.tier && !e.still) ton.spiele('trink'); }
    else if (a === 'max') { s = D.GERICHTE[L.st[e.i].g].n; meld(s + ' – ¡nivel máximo!', null, L.st[e.i].g); } else if (a === 'satt') { if (L.turbo <= 0 && M.turbo.l < 1) { M.turbo.l = Math.min(1, M.turbo.l + 1 / 45); if (M.turbo.l >= 1) meld('¡Turbo cargado!', SYM.glocke.replace('#fff', '#ffc933')); } }
  }
  function schrittWelt(dt) {
    haltSchritt(dt); L.schritt(dt); M.spielzeit += dt; var ev = L.ev; if (ev.length) { L.ev = []; for (var i = 0; i < ev.length; i++) ereignis(ev[i]); }
    if (!startBild) { if (geldgeber) { geldgeber.uhr -= dt; if (geldgeber.uhr <= 0) { geldgeber = null; B.spezial(null); gaesteRuf = 60 + Math.random() * 50; } } else { /* wer 25 s lang gar nichts bezahlen kann, bekommt sofort Besuch vom Geldgeber */ klamm = L.st[0].L && billigste() > L.geld ? klamm + dt : 0; if ((L.nr > 0 || L.stadt) && L.rate > 0) gaesteRuf -= dt; if (gaesteRuf <= 0 || klamm > 25) { klamm = 0; neuerGeldgeber(); } } }
  }
  function lauf(j) {
    raf = 0; if (tot) return; if (!W.isConnected || document.hidden) { letzt = 0; planen(); return; } if (letzt && j - letzt < 10.5) { planen(); return; } /* 120-Hz-Handys: 60 Bilder reichen, schont den Akku */ var dt = letzt ? Math.min(0.1, (j - letzt) / 1000) : 0.016; letzt = j; if (offenEvent()) { planen(); return; } if (L && !gesperrt) schrittWelt(dt); if (L) B.male(dt); ggUhr -= dt; if (ggUhr <= 0) { ggUhr = 0.12; maleGeber(); } if (events && events.schritt) events.schritt(dt); evUhr -= dt; if (evUhr <= 0) { evUhr = 2; maleEvents(); } uhrUi -= dt; if (uhrUi <= 0) { uhrUi = halt ? 0.05 : 0.14; aktual(); einfuehrung(); } uhrSpar += dt; if (uhrSpar > 6) { uhrSpar = 0; sichern(); } planen();
  }
  function planen() { if (!raf && !tot) raf = requestAnimationFrame(lauf); }
  /* Geld verdient, während du weg warst */
  function offline() {
    if (!L || !S.t) return; var weg = (Date.now() - S.t) / 1000; S.t = Date.now(); if (weg < 180 || L.rate <= 0) return; var B2 = L.boni.tresor, sek = Math.min(weg, B2.uhr * 3600), g = L.rate * sek * 0.35 * B2.messer; if (L.alleMax()) g = Math.min(g, Math.max(0, L.umbauPreis() * 1.02 - L.geld)); if (g <= 0) return; L.geld += g; L.ges += g; L.pauseX = (L.pauseX || 0) + g / L.rate; M.turbo.l = Math.min(1, M.turbo.l + sek / 3600);
    nachher(function () { fenster('off', '¡Hola de nuevo!', '<div class="me-fest"><p>Tu personal siguió trabajando ' + K.dauer(sek) + ' sin ti' + (weg > sek ? ' (más tiempo con el reloj de arena de la bóveda)' : '') + ':</p><div class="me-riesig me-t"><i>' + SYM.muenze + '</i>+' + K.zahl(g) + '</div><button class="me-knopf me-t" data-a="einsammeln" style="margin-top:14px">¡Súper!</button></div>', { mitte: 1 }); ton.spiele('selten', 1); });
  }
  var evLied = { kessel: 1, hafen: 2, weihnacht: 6 }, evWer = '';
  function mukke() { ton.musik(!document.hidden, offenEvent() ? (evLied[evWer] === undefined ? 1 : evLied[evWer]) : S.wo[0]); }
  function offenEvent() { return events && events.offen && events.offen(); }
  function sicht() { if (document.hidden) { sichern(); ton.musik(false); } else if (L) { letzt = 0; if (!startBild) offline(); mukke(); planen(); } }
  document.addEventListener('visibilitychange', sicht); window.addEventListener('pagehide', sichern);
  function raender() { var b = W.classList.contains('me-quer'), k = parseFloat(getComputedStyle(umEl).top) || 60; if (B) B.raender(b ? { o: 44, u: 14, l: 10, r: 92 } : { o: k + (alt.los ? 58 : 40), u: 96, l: 6, r: 6 }); }
  function groesse() { var b = W.getBoundingClientRect(); if (!b.width) return; var br = b.width >= 940 && b.height >= 480; if (br !== gross) { gross = br; W.classList.toggle('me-breit', br); if (br && ansicht === 'verb') zu(); } W.classList.toggle('me-quer', !br && b.height < 520 && b.width > b.height); if (B) { B.groesse(); raender(); } if (L) aktual(true); }
  var ro = window.ResizeObserver ? new ResizeObserver(function () { groesse(); }) : null; if (ro) ro.observe(W); else window.addEventListener('resize', groesse);

  /* ================= Startbild ================= */
  function zumStart() { if (tot || startBild || !window.SpielStartbild || opts.ohneStartbild) return false; sichern(); if (!ovEl.hidden && !ovEl._fest) zu(); schliesseSt(); zeigeStart(); return !!startBild; }
  function zeigeStart() {
    if (!window.SpielStartbild || opts.ohneStartbild || startBild) return; if (ansicht === 'stadt') { ansicht = ''; ovEl.hidden = true; ovEl.innerHTML = ''; warte.unshift(stadtWahl); } W.classList.add('me-imstart'); q('.me-kopf').hidden = q('.me-umbau').hidden = q('.me-leiste').hidden = evEl.hidden = bestEl.hidden = true; var su = K.feSumme(M), fe = su.n, st3 = su.st;
    startBild = window.SpielStartbild.zeige(W, { hintergrund: 'demo', z: 15, klasse: 'sb-meile', css: '.sb-meile{font-family:"Segoe UI Variable Display","Segoe UI",Roboto,sans-serif}.sb-meile .sb-grund{background:linear-gradient(rgba(16,21,38,.74) 0%,rgba(16,21,38,.3) 24%,rgba(16,21,38,.52) 44%,rgba(16,21,38,.9) 70%,rgba(16,21,38,.97) 100%)}.sb-meile .sb-grund::after{display:none}.sb-meile .sb-strahl,.sb-meile .sb-maskott::before{display:none}.sb-meile .sb-figur img{width:128px;height:128px;filter:drop-shadow(0 10px 14px rgba(8,12,28,.5))}.sb-kurz.sb-meile .sb-figur img{width:92px;height:92px}.sb-quer.sb-meile .sb-figur img{width:78px;height:78px}.sb-meile .sb-logo{transform:none;animation:none}.sb-meile .sb-zl .sb-r{-webkit-text-stroke:.05em rgba(16,21,38,.8);color:rgba(16,21,38,.8);text-shadow:0 .04em .22em rgba(8,12,28,.75)}.sb-meile .sb-unter{margin-top:10px;padding:0 22px;background:none;text-shadow:0 1px 6px rgba(8,12,28,.9);font-size:13px;font-weight:600;color:#dfe4f2}.sb.sb-meile .sb-heim,.sb-meile .sb-pille{height:36px;border:0;background:rgba(26,32,52,.93);box-shadow:0 2px 8px rgba(8,12,28,.3);font-size:13px;font-weight:650}.sb-meile .sb-pille b{font-family:inherit;font-weight:700;font-size:15px;color:#fff;text-shadow:none}.sb-meile .sb-heim svg,.sb-meile .sb-pille svg{width:19px;height:19px;display:block}.sb-meile .sb-unten{max-width:400px;gap:8px}.sb.sb-meile .sb-los{min-height:56px;border-radius:15px;background:linear-gradient(#2dbb85,#168a61);box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 6px 20px rgba(16,110,76,.45);animation:none}.sb.sb-meile .sb-los:active{transform:scale(.98);box-shadow:inset 0 1px 0 rgba(255,255,255,.25)}.sb-meile .sb-los::before,.sb-meile .sb-los::after,.sb-meile .sb-kachel::before{display:none}.sb-meile .sb-los b{font-family:inherit;font-weight:700;font-size:20px;letter-spacing:.01em;text-shadow:none}.sb-meile .sb-los b svg{filter:none}.sb-meile .sb-los small{font-size:12px;font-weight:550;text-shadow:none;opacity:.9}.sb-meile .sb-kacheln{gap:7px}.sb.sb-meile .sb-kachel{min-height:46px;border-radius:13px;background:linear-gradient(rgba(48,57,86,.95),rgba(33,40,63,.96));box-shadow:0 0 0 1px rgba(255,255,255,.13),0 3px 10px rgba(8,12,28,.3);padding:5px 9px}.sb.sb-meile .sb-kachel:active{transform:scale(.97);box-shadow:0 0 0 1px rgba(255,255,255,.13)}.sb-meile .sb-ks{width:30px;height:30px;border-radius:9px;background:rgba(255,255,255,.09);color:#e9edf8}.sb-meile .sb-ks svg{width:19px;height:19px;display:block}.sb-meile .sb-kt b{font-family:inherit;font-weight:650;font-size:14px;letter-spacing:0;text-shadow:none}.sb-meile .sb-kt small{font-size:11px;font-weight:500;color:#a4aec9;text-shadow:none}.sb-meile .sb-kachel.sb-punkt::after{border:0;width:9px;height:9px;background:#f0465a}',
      welt: { a: '#2c3552', b: '#151b30', c: '#f2c55c', h: '#e6ebf7', g: ['#fbe6ae', '#e3ae48'], l: ['#2dbb85', '#168a61', '#0f6446'] }, titel: ['Calle del', 'Antojo'], titelGroesse: [44, 64], figurHtml: '<img alt="" src="' + window.MeileSymbol.gericht('burger') + '">', unter: 'De un puesto de papas a un gran restaurante, ¡y luego a la próxima ciudad!',
      pillen: [{ sym: '💎', wert: String(M.edel), titel: 'Gemas' }, { sym: '⭐', wert: String(st3), titel: 'Estrellas' }], heim: opts.heim ? function () { sichern(); opts.heim(); } : null,
      haupt: { text: 'Jugar', unter: L.name + ' · ' + ort(S.wo[0]) }, kacheln: [{ sym: '🗺️', text: 'La Calle', unter: fe ? fe + ' locales listos' : 'todos los locales', fn: function () { zeigeKarte(); }, farbe: ['#6cc0ff', '#2f86e0', '#1a559c'] }, { sym: '👕', text: 'Equipo', unter: 'Ropa, mascotas, bóveda', fn: function () { zeigeAus(); }, farbe: ['#c79bff', '#8455e0', '#52309c'] }, { sym: '🎁', text: 'Cajas', unter: geschenkDa() ? '¡Hay un regalo!' : 'abrir', punkt: geschenkDa(), fn: function () { zeigeKisten(); }, farbe: ['#ff9a86', '#ee5340', '#a42c1e'] }, { sym: '❓', text: 'Cómo se juega', unter: 'en breve', fn: function () { zeigeHilfe(); }, farbe: ['#ffd25a', '#ff9a1e', '#b0600a'] }], beimZu: startEnde });
    [].forEach.call(W.querySelectorAll('.sb-meile .sb-ks'), function (e, i) { e.innerHTML = [SYM.karte, SYM.hemd, SYM.kiste, SYM.lampe][i]; }); var hk = W.querySelector('.sb-meile .sb-heim'); if (hk) hk.innerHTML = '<i style="width:19px">' + SYM.heim + '</i><span>Todos los juegos</span>'; [].forEach.call(W.querySelectorAll('.sb-meile .sb-pille i'), function (e, i) { e.innerHTML = [SYM.edel, SYM.stern][i]; });
  }
  function startEnde() { if (!startBild) return; startBild = null; W.classList.remove('me-imstart'); q('.me-kopf').hidden = q('.me-umbau').hidden = q('.me-leiste').hidden = evEl.hidden = false; alt.tak = null; groesse(); maleEvents(); mukke(); offline(); setTimeout(function () { if (ovEl.hidden && !startBild && !tot && warte.length) warte.shift()(); }, 200); }

  var stand = window.SpielStand ? SpielStand.fuer({ platz: W, opts: opts, key: KEY, welt: { a: '#2c3552', b: '#151b30', c: '#f2c55c', l: ['#2dbb85', '#168a61', '#0f6446'] }, kurz: function () { return ort(M.stadt) + ', local ' + (M.nr + 1); }, weg: function () { return [['🏪', K.feSumme(M).n + ' locales terminados'], ['💎', M.edel + ' gemas'], ['👕', 'Toda la ropa, las mascotas y la bóveda']]; }, bleibt: 'El sonido y la música quedan como los tienes.', behalten: ['opt'], leer: function () { return !K.feSumme(M).n && !M.spielzeit; }, beende: function () { sichern(); gesperrt = true; } }) : null;

  B = new window.MeileBild(feld, { ruhe: function () { return !!startBild; }, ich: function (m) { if (schrank) schrank.aussehen(m); } }); groesse(); if (!erreicht(S.wo[0], S.wo[1])) S.wo = [M.stadt, M.nr]; var warT = S.t; oeffneLaden(S.wo[0], S.wo[1]); S.t = warT; if (!S.tut && (M.nr || M.stadt)) S.tut = 3; zeigeStart(); if (!startBild) { offline(); } planen();
    if (!M.rekAb) { M.rekAb = 1; var na = 0; for (var rs = 0; rs < M.stadt; rs++) { var r0 = K.holRekord(M, rs); if (r0) { na += r0.neu; M.edel += r0.edel; M.kk += r0.kk; M.gk += r0.gk; M.ei += r0.ei; } } if (na) { M.zahl.rekord = (M.zahl.rekord || 0) + na; nachher(function () { meld('Récord de ciudad: ' + na + (na > 1 ? ' medallas' : ' medalla') + ' por tus mejores tiempos', medaille(2, 1)); aktual(true); }); } }

  return {
    destroy: function () { if (tot) return; sichern(); tot = true; cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', sicht); window.removeEventListener('pagehide', sichern); window.removeEventListener('keydown', taste); window.removeEventListener('keyup', tasteHoch); if (ro) ro.disconnect(); ton.ende(); B.ende(); W.remove(); },
    back: function () { if (startBild) return false; if (offenEvent()) { if (!events.zurueck || !events.zurueck()) { events.zu(); eventZu(); } return true; } if (!ovEl.hidden) { if (!ovEl._fest) zuX(); return true; } if (offenSt >= 0) { schliesseSt(); return true; } return zumStart(); },
    pause: function () { sichern(); ton.musik(false); if (raf) { cancelAnimationFrame(raf); raf = 0; } }, resume: function () { groesse(); letzt = 0; if (!startBild) offline(); mukke(); planen(); },
    _pruef: function () { return { ton: ton, S: S, M: M, L: function () { return L; }, B: B, geld: function (x) { L.geld += x; aktual(); }, zu: function (s, n) { M.stadt = Math.max(M.stadt, s); if (M.stadt === s) M.nr = Math.max(M.nr, n); oeffneLaden(s, n); }, zeit: function (t, dt) { dt = dt || 0.05; for (var i = 0; i < t; i += dt) schrittWelt(dt); aktual(true); }, bild: function (n) { for (var i = 0; i < (n || 1); i++) { schrittWelt(1 / 30); B.male(1 / 30); } aktual(true); }, halt: function () { return halt; }, st: function () { return offenSt; }, oeffneSt: oeffneSt, geldgeber: neuerGeldgeber, umbau: umbau, offline: function (s) { S.t = Date.now() - s * 1000; offline(); } }; }
  };
}
window.MeineMeile = { start: window.SpielStand ? SpielStand.huelle(start) : start };
})();
