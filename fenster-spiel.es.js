/* Spiele-Ecke – Fensterbank: Pflanzen zusammenziehen, Neues entdecken, Bestellungen erfüllen.
   Zwei gleiche Pflanzen (gleiche Sorte, gleiche Zahl) aufeinander ziehen → die nächstgrößere wächst.
   Samentüten antippen so oft man will (keine Energie-Bremse). Bestellungen bringen ☀ Sonnentaler und ⭐ Erfahrung,
   neue Gärtner-Stufen öffnen Plätze und Samentüten. Sammelalbum, goldene Pflanzen, Prachtstücke, Nachtgarten
   (echte Uhrzeit), Feste nach Kalender, ein Hund mit Überraschungen, Tagesaufgaben, Ertrag während man weg ist.
   Alles bleibt auf dem Gerät (ein Eintrag im Speicher), nichts geht ins Internet.
   Aufruf: Fensterbank.start(container, { heim, onNext, hund }) → { destroy, back, _test } */
(function () {
  'use strict';
  var KEY = 'spiele-ecke-fenster';
  var SP = 6, ZE = 8, N = SP * ZE;

  // ═════════════════════ Zahlen und Gleichgewicht ═════════════════════
  var BAL = {
    gold: 0.03, lohn: 4, lohnExp: 0.85, lohnL: 0.05, xpMerge: 1, xpBest: 4, xpT: 2, xp0: 20, xpExp: 1.45,
    ordT: 0.35, ein: 0.004, einExp: 0.9, offline: 0.3, offMax: 8 * 3600, hund: 240, spr: 24, neuLohn: 3
  };

  // ═════════════════════ Sorten ═════════════════════
  var FAM = [
    { id: 'blume', name: 'Flores', topf: '#ec8fa3', rand: '#b8516a', ab: 1, items: [['🌱', 'Semilla de flor'], ['🌿', 'Brote de flor'], ['🌼', 'Margarita'], ['🌷', 'Tulipán'], ['🌹', 'Rosa'], ['🌸', 'Flor de cerezo'], ['🌺', 'Hibisco'], ['🌻', 'Girasol'], ['💐', 'Ramo de flores'], ['🏵️', 'Flor de gala']] },
    { id: 'gemuese', name: 'Verduras', topf: '#8cc06f', rand: '#4f8a38', ab: 1, items: [['🌱', 'Semilla de verdura'], ['🌿', 'Brote de verdura'], ['🥬', 'Lechuga'], ['🥕', 'Zanahoria'], ['🥒', 'Pepino'], ['🌶️', 'Chile'], ['🍅', 'Tomate'], ['🌽', 'Maíz'], ['🎃', 'Calabaza'], ['🧺', 'Cesta de cosecha']] },
    { id: 'obst', name: 'Frutas', topf: '#f4a64e', rand: '#c06f1c', ab: 3, items: [['🌱', 'Semilla de fruta'], ['🌿', 'Brote frutal'], ['🍓', 'Fresa'], ['🍒', 'Cerezas'], ['🍋', 'Limón'], ['🍊', 'Naranja'], ['🍑', 'Durazno'], ['🍎', 'Manzana'], ['🍇', 'Uvas'], ['🍍', 'Piña']] },
    { id: 'gruen', name: 'Plantas verdes', topf: '#d2b07a', rand: '#9a7440', ab: 5, items: [['🌱', 'Esqueje'], ['🌾', 'Hierba ornamental'], ['☘️', 'Trébol'], ['🍀', 'Trébol de 4 hojas'], ['🌵', 'Cactus'], ['🎍', 'Bambú'], ['🌴', 'Palmera'], ['🌲', 'Abeto'], ['🌳', 'Árbol frondoso'], ['🎋', 'Árbol de los deseos']] },
    { id: 'nacht', name: 'Jardín nocturno', topf: '#8a7ae0', rand: '#4b3a9e', ab: 7, nacht: true, items: [['🌱', 'Semilla lunar'], ['🌿', 'Brote de sombra'], ['🍄', 'Hongo luminoso'], ['🌙', 'Flor de luna'], ['💫', 'Flor centelleante'], ['🔮', 'Capullo de cristal'], ['🌠', 'Enredadera estelar'], ['🌌', 'Árbol galáctico'], ['🪐', 'Calabaza planetaria'], ['🌕', 'Árbol de luna llena']] },
    { id: 'tiere', name: 'Animales del jardín', topf: '#9fd36a', rand: '#5f9a2a', ab: 9, items: [['🐛', 'Oruga'], ['🐌', 'Caracol'], ['🐞', 'Mariquita'], ['🐝', 'Abeja'], ['🦋', 'Mariposa'], ['🐦', 'Petirrojo'], ['🐸', 'Rana'], ['🐢', 'Tortuga'], ['🦜', 'Loro'], ['🦚', 'Pavo real']] },
    { id: 'kraeuter', name: 'Hierbas y miel', topf: '#e8c65a', rand: '#a88a1c', ab: 12, items: [['🌱', 'Semilla de hierbas'], ['🍃', 'Menta'], ['🌿', 'Romero'], ['🧄', 'Ajo'], ['🧅', 'Cebolla'], ['🥔', 'Papa'], ['🍵', 'Té de hierbas'], ['🍯', 'Tarro de miel'], ['🥧', 'Tarta del huerto'], ['🎂', 'Pastel de fiesta']] },
    { id: 'dschungel', name: 'Selva', topf: '#4fbf8f', rand: '#1f7a55', ab: 16, items: [['🌱', 'Semilla de la selva'], ['🍌', 'Plátano'], ['🥝', 'Kiwi'], ['🥭', 'Mango'], ['🥥', 'Coco'], ['🦎', 'Geco'], ['🐒', 'Monito'], ['🐯', 'Tigre'], ['🐘', 'Elefante'], ['🦒', 'Jirafa']] },
    { id: 'zauber', name: 'Jardín mágico', topf: '#d08ae8', rand: '#8a3aa8', ab: 20, items: [['🌱', 'Semilla mágica'], ['✨', 'Polvo brillante'], ['💧', 'Gota mágica'], ['🔥', 'Flor de fuego'], ['⚡', 'Flor relámpago'], ['💎', 'Flor de gema'], ['👑', 'Flor corona'], ['🦄', 'Unicornio'], ['🐉', 'Dragón'], ['🏯', 'Castillo de cuento']] },
    { id: 'advent', name: 'Ventana navideña', topf: '#e0564a', rand: '#9a2a22', event: 'advent', items: [['❄️', 'Copo de nieve'], ['🌲', 'Rama de abeto'], ['🍪', 'Galleta'], ['🕯️', 'Vela'], ['⭐', 'Estrella de paja'], ['🎁', 'Regalo'], ['⛄', 'Muñeco de nieve'], ['🎄', 'Árbol de Navidad'], ['🛷', 'Trineo'], ['🎅', 'Papá Noel']] },
    { id: 'ostern', name: 'Ventana de Pascua', topf: '#f2d64e', rand: '#b39a1c', event: 'ostern', items: [['🥚', 'Huevo de Pascua'], ['🐣', 'Pollito naciendo'], ['🐥', 'Pollito'], ['🐔', 'Gallina'], ['🐰', 'Conejito'], ['🐇', 'Conejo de Pascua'], ['🍫', 'Conejo de chocolate'], ['🧁', 'Pastelito de Pascua'], ['🌈', 'Arcoíris'], ['🕊️', 'Paloma de la paz']] },
    { id: 'sommer', name: 'Ventana de verano', topf: '#5ec6e8', rand: '#2a86a8', event: 'sommer', items: [['☀️', 'Rayo de sol'], ['🌊', 'Ola'], ['🐚', 'Concha'], ['🍦', 'Helado'], ['🍉', 'Sandía'], ['🏖️', 'Playa'], ['⛱️', 'Sombrilla'], ['🐬', 'Delfín'], ['⛵', 'Velero'], ['🏝️', 'Isla de ensueño']] },
    { id: 'herbst', name: 'Ventana de otoño', topf: '#d9823b', rand: '#8f4a14', event: 'herbst', items: [['🍂', 'Hojas de otoño'], ['🌰', 'Castaña'], ['🍁', 'Hoja de arce'], ['🍄', 'Amanita'], ['🦔', 'Erizo'], ['🐿️', 'Ardilla'], ['🎃', 'Calabaza'], ['🦉', 'Búho'], ['👻', 'Fantasma'], ['🏰', 'Castillo embrujado']] }
  ];
  var SYM = { blume: '🌷', gemuese: '🥕', obst: '🍓', gruen: '🍀', nacht: '🌙', tiere: '🐞', kraeuter: '🍯', dschungel: '🐒', zauber: '🦄', advent: '🎄', ostern: '🐣', sommer: '🍦', herbst: '🍁' };
  var FAMI = {}; FAM.forEach(function (f) { FAMI[f.id] = f; f.sym = SYM[f.id]; });
  var EVENT_TEXT = { advent: 'en Navidad (del 1 de diciembre al 6 de enero)', ostern: 'en torno a la Pascua', sommer: 'en julio y agosto', herbst: 'del 10 de octubre al 10 de noviembre' };
  // Orte: ab Gärtner-Stufe … (Zeichen, Name, Hintergrund, Fensterrahmen)
  var ORTE = [[1, '🏠', 'Ventana de la cocina', '#f7efe2', '#fffdf8'], [8, '🌤️', 'Balcón', '#f5e3d3', '#d39a6a'], [15, '🌿', 'Jardín de invierno', '#e8f1e1', '#ffffff'],
    [22, '🏡', 'Invernadero', '#e2efec', '#cfe2dc'], [30, '🏰', 'Jardín del palacio', '#f1e7d4', '#b89a6a'], [40, '🌴', 'Casa de las palmeras', '#e5eedb', '#f3ead6'], [50, '🌍', 'Jardín botánico', '#ecefe2', '#8a6a4a']];
  function ortFuer(L) { var o = ORTE[0]; ORTE.forEach(function (x) { if (L >= x[0]) o = x; }); return o; }
  var KUNDEN = [['👵', 'Abuela Rosa'], ['👴', 'Abuelo Guille'], ['👩', 'Sra. García'], ['👨', 'Sr. Huerta'], ['👧', 'Lucía'], ['👦', 'Tomás'], ['🧓', 'Sra. Sánchez'], ['👱', 'Sr. Pérez'], ['👩‍🦰', 'Sra. Luna'], ['🧔', 'Sr. Ríos']];
  var KUNDEN_ADVENT = [['🤶', 'Mamá Noel'], ['🎅', 'San Nicolás']];

  // ═════════════════════ Hilfen ═════════════════════
  function v(t) { return Math.pow(2, t - 1); }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tagId(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function fmt(n) {
    n = Math.floor(n);
    if (n < 100000) return n.toLocaleString('es-ES');
    var e = [[1e15, ' mil bill.'], [1e12, ' bill.'], [1e9, ' mil mill.'], [1e6, ' mill.'], [1e3, ' mil']];
    for (var i = 0; i < e.length; i++) if (n >= e[i][0]) { var x = n / e[i][0]; return (x < 10 ? x.toFixed(2) : x < 100 ? x.toFixed(1) : Math.round(x)).toString().replace('.', ',') + e[i][1]; }
    return String(n);
  }
  function ostern(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    var mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, mo - 1, da);
  }
  var eventTest = null;   // nur für Tests: ein Fest erzwingen
  function eventAktiv(id, d) {
    if (eventTest) return eventTest === id;
    var m = d.getMonth() + 1, t = d.getDate();
    if (id === 'advent') return m === 12 || (m === 1 && t <= 6);
    if (id === 'sommer') return m === 7 || m === 8;
    if (id === 'herbst') return (m === 10 && t >= 10) || (m === 11 && t <= 10);
    if (id === 'ostern') { var o = ostern(d.getFullYear()), diff = Math.round((new Date(d.getFullYear(), m - 1, t) - o) / 864e5); return diff >= -14 && diff <= 7; }
    return false;
  }
  function istNacht(d) { var h = d.getHours(); return h >= 18 || h < 7; }
  var RANG = []; (function () { var k = 0; for (var r = ZE - 1; r >= 0; r--) for (var c = 0; c < SP; c++) RANG[r * SP + c] = k++; })();
  function istOffen(S, i) { return RANG[i] < S.offen; }
  function zeileAuf(i) { return Math.floor(i / SP); }
  function stufeFuerZelle(i) { var r = RANG[i]; return r < 24 ? 1 : 1 + Math.ceil((r - 23) / 2); }   // ab welcher Gärtner-Stufe ein Platz frei wird

  // ═════════════════════ Spielstand ═════════════════════
  function plant(f, t, g) { return { k: 'p', f: f, t: t, g: g ? 1 : 0 }; }
  function neuS() {
    var S = { v: 1, muenzen: 25, xp: 0, lvl: 1, feld: [], offen: 24, gen: { blume: 0, gemuese: 0 }, genWarte: [], lager: [], lagerMax: 4,
      kaeufe: { spr: 0, lag: 0, son: 0, hund: 0 }, album: {}, gold: {}, best: [], tag: null, gartentage: 0, trophaeen: {},
      stat: { merges: 0, liefer: 0, geschenke: 0, spawns: 0 }, einst: { ton: true, hilfe: true }, tut: 0, zuletzt: Date.now(),
      hundT: 150, sprT: 0, eventDa: {}, willkommen: false };
    for (var i = 0; i < N; i++) S.feld.push(null);
    S.feld[7 * SP + 0] = { k: 'gen', f: 'blume' };
    S.feld[7 * SP + 5] = { k: 'gen', f: 'gemuese' };
    S.feld[6 * SP + 1] = plant('blume', 1); S.feld[6 * SP + 2] = plant('blume', 1);
    S.feld[5 * SP + 3] = plant('gemuese', 1); S.feld[5 * SP + 4] = plant('gemuese', 1);
    S.album.blume = 1; S.album.gemuese = 1;
    // die ersten drei Bestellungen passen genau zum Start: nach dem ersten Zusammenziehen leuchten zwei grün
    S.best = [{ w: [{ f: 'blume', t: 2 }], lohn: 7, xp: 8, ku: KUNDEN[0], fest: false }, { w: [{ f: 'gemuese', t: 2 }], lohn: 7, xp: 8, ku: KUNDEN[4], fest: false }, { w: [{ f: 'blume', t: 3 }], lohn: 13, xp: 10, ku: KUNDEN[2], fest: false }];
    return S;
  }
  function ergaenze(S) {
    var D = neuS();
    for (var k in D) if (S[k] === undefined) S[k] = D[k];
    if (!S.feld || S.feld.length !== N) S.feld = D.feld;
    ['kaeufe', 'stat', 'einst'].forEach(function (k) { for (var x in D[k]) if (S[k][x] === undefined) S[k][x] = D[k][x]; });
    return S;
  }

  // ═════════════════════ Regeln ═════════════════════
  function sonnenMult(S) { var tr = 0; for (var f in S.trophaeen) tr += S.trophaeen[f]; return (1 + 0.2 * S.kaeufe.son) * (1 + 0.05 * tr); }
  function trophaeen(S) { var tr = 0; for (var f in S.trophaeen) tr += S.trophaeen[f]; return tr; }
  function einkommen(S) {   // ☀ pro Sekunde von allen Pflanzen auf der Fensterbank
    var s = 0;
    for (var i = 0; i < N; i++) { var it = S.feld[i]; if (it && it.k === 'p') s += BAL.ein * Math.pow(v(it.t), BAL.einExp) * (it.g ? 2 : 1); }
    return s * sonnenMult(S);
  }
  function brauchtXP(L) { return Math.round(BAL.xp0 * Math.pow(L, BAL.xpExp)); }
  function maxT(L) { return Math.min(10, 3 + Math.floor((L - 1) * BAL.ordT)); }
  function frei(S, von) {   // nächster freier Platz (nah an „von“; ohne „von“: möglichst weit unten)
    var best = -1, bd = 1e9, r0 = von >= 0 ? zeileAuf(von) : ZE - 1, c0 = von >= 0 ? von % SP : 0;
    for (var i = 0; i < N; i++) {
      if (!istOffen(S, i) || S.feld[i]) continue;
      var r = zeileAuf(i), c = i % SP, d = (r - r0) * (r - r0) + (c - c0) * (c - c0) * (von >= 0 ? 1 : 0.01);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  function freiAnzahl(S) { var n = 0; for (var i = 0; i < N; i++) if (istOffen(S, i) && !S.feld[i]) n++; return n; }
  function genSchlaeft(f, d) { return !!FAMI[f].nacht && !istNacht(d); }
  // Samentüte Stufe g (0–20): Chance auf größere Samen (≥2, ≥3, ≥4)
  function genP(g) { return [Math.min(0.8, 0.04 * g), Math.min(0.4, Math.max(0, 0.025 * (g - 3))), Math.min(0.2, Math.max(0, 0.015 * (g - 6)))]; }
  function genStufe(S, f, R) {
    var p = genP(S.gen[f] || 0), r = R();
    return r < p[2] ? 4 : r < p[1] ? 3 : r < p[0] ? 2 : 1;
  }
  var GEN_MAX = 20;
  function hatEntdeckt(S, f, t, gold) { var m = (gold ? S.gold : S.album)[f] || 0; return !!(m & (1 << (t - 1))); }
  function albumZahl(S, nurNormal) {
    var n = 0, g = 0;
    FAM.forEach(function (F) { for (var t = 1; t <= 10; t++) { if (hatEntdeckt(S, F.id, t)) n++; if (hatEntdeckt(S, F.id, t, true)) g++; } });
    return nurNormal ? n : { n: n, g: g };
  }
  function entdecke(S, f, t, g, ev) {
    if (!hatEntdeckt(S, f, t)) {
      S.album[f] = (S.album[f] || 0) | (1 << (t - 1));
      var lohn = Math.round(BAL.neuLohn * Math.pow(v(t), 0.8) * sonnenMult(S));
      S.muenzen += lohn;
      if (ev) ev.push({ art: 'neu', f: f, t: t, lohn: lohn });
      addXP(S, 2 + 2 * t, ev);
      if (S.album[f] === 1023) { S.muenzen += 200 * v(5); S.lagerMax += 2; if (ev) ev.push({ art: 'komplett', f: f }); }
    }
    if (g && !hatEntdeckt(S, f, t, true)) { S.gold[f] = (S.gold[f] || 0) | (1 << (t - 1)); if (ev) ev.push({ art: 'neuGold', f: f, t: t }); }
  }
  function addXP(S, n, ev) {
    S.xp += n;
    while (S.xp >= brauchtXP(S.lvl)) { S.xp -= brauchtXP(S.lvl); S.lvl++; levelUp(S, ev); }
  }
  function genDa(S, f) {
    for (var i = 0; i < N; i++) if (S.feld[i] && S.feld[i].k === 'gen' && S.feld[i].f === f) return true;
    return S.lager.some(function (x) { return x.k === 'gen' && x.f === f; });
  }
  function setzeGen(S, f) {
    if (genDa(S, f)) return true;
    var z = frei(S, -1);
    if (z < 0) { if (S.genWarte.indexOf(f) < 0) S.genWarte.push(f); return false; }
    S.feld[z] = { k: 'gen', f: f };
    var w = S.genWarte.indexOf(f); if (w >= 0) S.genWarte.splice(w, 1);
    return true;
  }
  function setzeGeschenk(S) {
    var z = frei(S, -1);
    if (z >= 0) { S.feld[z] = { k: 'geschenk' }; return z; }
    if (S.lager.length < S.lagerMax) { S.lager.push({ k: 'geschenk' }); return -2; }
    S.muenzen += 20 * S.lvl; return -3;
  }
  function levelUp(S, ev) {
    var L = S.lvl, r = { lvl: L, zellen: 0, fam: null, muenzen: 15 * L, geschenk: L % 3 === 0 };
    if (S.offen < N) { r.zellen = Math.min(2, N - S.offen); S.offen += r.zellen; }
    FAM.forEach(function (F) { if (!F.event && F.ab === L && S.gen[F.id] == null) { S.gen[F.id] = 0; setzeGen(S, F.id); r.fam = F.id; } });
    S.muenzen += r.muenzen;
    if (r.geschenk) setzeGeschenk(S);
    sichereBestellungen(S, Math.random);
    if (ev) ev.push({ art: 'level', r: r });
  }
  function pruefeFeste(S, d, ev) {
    FAM.forEach(function (F) {
      if (!F.event) return;
      var an = eventAktiv(F.event, d), i;
      if (an && S.lvl >= 2) {
        if (S.gen[F.id] == null) S.gen[F.id] = 0;
        if (!genDa(S, F.id) && S.genWarte.indexOf(F.id) < 0) setzeGen(S, F.id);
        var jahr = d.getFullYear() + (F.event === 'advent' && d.getMonth() === 0 ? -1 : 0);
        if (S.eventDa[F.id] !== jahr) { S.eventDa[F.id] = jahr; if (ev) ev.push({ art: 'fest', f: F.id }); }
      } else if (!an) {
        for (i = 0; i < N; i++) if (S.feld[i] && S.feld[i].k === 'gen' && S.feld[i].f === F.id) S.feld[i] = null;
        S.lager = S.lager.filter(function (x) { return !(x.k === 'gen' && x.f === F.id); });
        var w = S.genWarte.indexOf(F.id); if (w >= 0) S.genWarte.splice(w, 1);
      }
    });
  }
  function famsFuerBestellung(S, d) {
    var out = [];
    FAM.forEach(function (F) {
      if (S.gen[F.id] == null) return;
      if (F.event && !eventAktiv(F.event, d)) return;
      if (F.nacht && !istNacht(d)) return;
      out.push(F.id);
    });
    return out;
  }
  function neueBestellung(S, R, d) {
    d = d || new Date();
    var L = S.lvl, T = maxT(L), fams = famsFuerBestellung(S, d), n = L < 3 ? 1 : (R() < 0.45 ? 2 : 1), w = [], lohn = 0, xp = 0, fest = false;
    var festF = fams.filter(function (f) { return FAMI[f].event; });
    for (var k = 0; k < n; k++) {
      var f = (festF.length && R() < 0.3) ? festF[0] : fams[Math.floor(R() * fams.length)];
      if (FAMI[f].event) fest = true;
      var t = Math.max(1, T - Math.floor(R() * R() * 4));
      if (FAMI[f].event || FAMI[f].nacht) t = Math.max(1, t - 1);
      w.push({ f: f, t: t });
      lohn += BAL.lohn * Math.pow(v(t), BAL.lohnExp);
      xp += BAL.xpBest + BAL.xpT * t;
    }
    var ku = fest && FAMI[festF[0]].event === 'advent' && R() < 0.5 ? KUNDEN_ADVENT[Math.floor(R() * 2)] : KUNDEN[Math.floor(R() * KUNDEN.length)];
    return { w: w, lohn: Math.round(lohn * (1 + BAL.lohnL * (L - 1)) * (fest ? 1.5 : 1)), xp: Math.round(xp * (fest ? 1.3 : 1)), ku: ku, fest: fest };
  }
  function sichereBestellungen(S, R, d) { while (S.best.length < 3) S.best.push(neueBestellung(S, R, d)); }
  function findeFuer(S, w, belegt) {
    var gi = -1;
    for (var i = 0; i < N; i++) {
      var it = S.feld[i];
      if (!it || belegt[i] || it.k !== 'p' || it.f !== w.f || it.t !== w.t) continue;
      if (!it.g) return i;
      if (gi < 0) gi = i;
    }
    return gi;
  }
  function lieferbar(S, o) {
    var b = {}, out = [];
    for (var k = 0; k < o.w.length; k++) { var i = findeFuer(S, o.w[k], b); if (i < 0) return null; b[i] = 1; out.push(i); }
    return out;
  }
  function liefern(S, oi, R, ev, d) {
    var o = S.best[oi], idx = o && lieferbar(S, o);
    if (!idx) return false;
    var gold = 0;
    idx.forEach(function (i) { if (S.feld[i].g) gold++; S.feld[i] = null; });
    var lohn = Math.round(o.lohn * (1 + gold) * sonnenMult(S));
    S.muenzen += lohn; S.stat.liefer++;
    addXP(S, o.xp, ev);
    zaehleTag(S, 'liefer', 1, ev);
    S.best[oi] = neueBestellung(S, R, d);
    if (ev) ev.push({ art: 'liefer', oi: oi, lohn: lohn, idx: idx, gold: gold });
    return true;
  }
  function tauscheBestellung(S, oi, R, d) { S.best[oi] = neueBestellung(S, R, d); }
  function passt(a, b) { return !!(a && b && a.k === 'p' && b.k === 'p' && a.f === b.f && a.t === b.t); }
  function merge(S, i, j, R, ev) {
    var a = S.feld[i], b = S.feld[j];
    if (i === j || !passt(a, b)) return false;
    S.stat.merges++;
    zaehleTag(S, 'merge', 1, ev);
    if (a.t >= 10) {   // zwei ganz große → Prachtstück für die Vitrine
      S.feld[i] = null; S.feld[j] = null;
      S.trophaeen[a.f] = (S.trophaeen[a.f] || 0) + 1;
      addXP(S, 60, ev);
      if (ev) ev.push({ art: 'pracht', f: a.f, i: j });
      return true;
    }
    var t = a.t + 1, g = (a.g && b.g) ? 1 : (R() < BAL.gold + ((a.g || b.g) ? 0.05 : 0) ? 1 : 0);
    S.feld[i] = null; S.feld[j] = plant(a.f, t, g);
    addXP(S, BAL.xpMerge, ev);
    entdecke(S, a.f, t, g, ev);
    zaehleTag(S, 'stufe', t, ev);
    if (g) zaehleTag(S, 'gold', 1, ev);
    if (ev) ev.push({ art: 'merge', i: j, f: a.f, t: t, g: g });
    return true;
  }
  /** Ziehen von i nach j: zusammenziehen, verschieben oder tauschen. */
  function bewege(S, i, j, R, ev) {
    if (i === j || i < 0 || j < 0 || !istOffen(S, j) || !S.feld[i]) return 'nix';
    if (passt(S.feld[i], S.feld[j])) return merge(S, i, j, R, ev) ? 'merge' : 'nix';
    var x = S.feld[j]; S.feld[j] = S.feld[i]; S.feld[i] = x;
    return x ? 'tausch' : 'zug';
  }
  function spawn(S, i, R, ev, d) {
    var it = S.feld[i];
    if (!it || it.k !== 'gen') return -1;
    if (genSchlaeft(it.f, d)) { if (ev) ev.push({ art: 'schlaeft', i: i, f: it.f }); return -2; }
    var z = frei(S, i);
    if (z < 0) { if (ev) ev.push({ art: 'voll', i: i }); return -1; }
    var t = genStufe(S, it.f, R);
    S.feld[z] = plant(it.f, t, 0); S.stat.spawns++;
    entdecke(S, it.f, t, 0, ev);
    if (ev) ev.push({ art: 'spawn', von: i, nach: z });
    return z;
  }
  function oeffne(S, i, R, ev, d) {
    var it = S.feld[i]; if (!it || it.k !== 'geschenk') return null;
    var L = S.lvl, T = maxT(L), x = R(), r, fams = famsFuerBestellung(S, d || new Date());
    if (!fams.length) fams = ['blume'];
    S.feld[i] = null; S.stat.geschenke++;
    if (x < 0.45) { r = { art: 'muenzen', n: Math.round((20 + 8 * L) * (0.8 + 0.6 * R()) * sonnenMult(S)) }; S.muenzen += r.n; }
    else if (x < 0.8) { var f = fams[Math.floor(R() * fams.length)], t = Math.max(2, Math.min(9, 2 + Math.floor(R() * Math.max(1, T - 1)))); S.feld[i] = plant(f, t, 0); entdecke(S, f, t, 0, ev); r = { art: 'pflanze', f: f, t: t }; }
    else if (x < 0.92) { var f2 = fams[Math.floor(R() * fams.length)], t2 = Math.max(2, Math.min(9, T - 2)); S.feld[i] = plant(f2, t2, 1); entdecke(S, f2, t2, 1, ev); r = { art: 'gold', f: f2, t: t2 }; }
    else { r = { art: 'xp', n: 20 + 5 * L }; addXP(S, r.n, ev); }
    zaehleTag(S, 'geschenk', 1, ev);
    if (ev) ev.push({ art: 'geschenk', i: i, r: r });
    return r;
  }
  function wert(it) { return it && it.k === 'p' ? Math.max(1, Math.round(v(it.t) * 0.5 * (it.g ? 3 : 1))) : 0; }
  function kompost(S, i) {
    var it = S.feld[i]; if (!it || it.k !== 'p') return null;
    var n = wert(it); S.feld[i] = null; S.muenzen += n;
    return { i: i, it: it, n: n };
  }
  function einlagern(S, i) {
    var it = S.feld[i]; if (!it || S.lager.length >= S.lagerMax) return false;
    S.lager.push(it); S.feld[i] = null; return true;
  }
  function auslagern(S, li) {
    var z = frei(S, -1); if (z < 0 || !S.lager[li]) return -1;
    S.feld[z] = S.lager.splice(li, 1)[0]; return z;
  }
  function findePaar(S) {   // für die Hilfe: zwei gleiche (kleinste zuerst)
    var m = {}, best = null;
    for (var i = 0; i < N; i++) {
      var it = S.feld[i]; if (!it || it.k !== 'p') continue;
      var k = it.f + it.t;
      if (m[k] != null) { if (!best || it.t < best[2]) best = [m[k], i, it.t]; } else m[k] = i;
    }
    return best;
  }

  // ── Tagesaufgaben ──
  function neuerTag(S, d) {
    var L = S.lvl, R = mulberry(hash(tagId(d))), pool = ['merge', 'liefer', 'stufe', 'geschenk'], a = [];
    if (L >= 4) pool.push('gold');
    while (a.length < 3) {
      var art = pool.splice(Math.floor(R() * pool.length), 1)[0], z;
      if (art === 'merge') z = Math.min(150, 25 + 5 * L);
      else if (art === 'liefer') z = Math.min(15, 4 + Math.floor(L / 3));
      else if (art === 'stufe') z = Math.min(10, 3 + Math.floor(L / 2));
      else if (art === 'geschenk') z = 2;
      else z = 1;
      a.push({ art: art, ziel: z, stand: 0, fertig: false, ab: false });
    }
    S.tag = { d: tagId(d), a: a, bonus: false };
  }
  function sichereTag(S, d) { if (!S.tag || S.tag.d !== tagId(d)) neuerTag(S, d); }
  function zaehleTag(S, art, n, ev) {
    if (!S.tag) return;
    S.tag.a.forEach(function (q) {
      if (q.fertig || q.art !== art) return;
      if (art === 'stufe') { if (n >= q.ziel) q.stand = q.ziel; } else q.stand += n;
      if (q.stand >= q.ziel) { q.stand = q.ziel; q.fertig = true; if (ev) ev.push({ art: 'aufgabe', q: q }); }
    });
  }
  function aufgabeText(q) {
    switch (q.art) {
      case 'merge': return 'Junta dos plantas ' + q.ziel + '​ veces';
      case 'liefer': return 'Completa ' + q.ziel + ' pedidos';
      case 'stufe': return 'Cultiva una planta de fase ' + q.ziel;
      case 'geschenk': return 'Abre ' + q.ziel + ' sorpresas del perro';
      case 'gold': return 'Cultiva una planta ✨ dorada';
    }
    return '';
  }
  function aufgabeLohn(S) { return { m: Math.round((25 + 12 * S.lvl) * sonnenMult(S)), xp: 10 + 3 * S.lvl }; }
  function abholenTag(S, i, ev) {
    var q = S.tag && S.tag.a[i]; if (!q || !q.fertig || q.ab) return null;
    q.ab = true; var l = aufgabeLohn(S); S.muenzen += l.m; addXP(S, l.xp, ev);
    var alle = S.tag.a.every(function (x) { return x.ab; });
    if (alle && !S.tag.bonus) { S.tag.bonus = true; S.gartentage++; setzeGeschenk(S); setzeGeschenk(S); l.bonus = true; }
    return l;
  }

  // ── Gärtnerei (Verbesserungen für ☀) ──
  var LADEN = [
    { id: 'spr', sym: '💧', name: 'Aspersor', text: 'Siembra sola desde tus sobres de semillas mientras juegas.', c0: 80, kc: 1.9, max: 10, zeig: function (s) { return s ? 'cada ' + sprInt(s).toFixed(1).replace('.', ',') + ' seg.' : 'apagado'; } },
    { id: 'lag', sym: '📦', name: 'Almacén más grande', text: 'Dos espacios más para guardar cosas.', c0: 120, kc: 2, max: 10, zeig: function (s, S) { return (S.lagerMax) + ' espacios'; }, plus: function (s, S) { return (S.lagerMax + 2) + ' espacios'; } },
    { id: 'son', sym: '☀️', name: 'Atrapasoles', text: 'Todo da más monedas de sol (+20 % por nivel).', c0: 150, kc: 1.75, max: 1e9, zeig: function (s) { return '+' + (20 * s) + ' %'; } },
    { id: 'hund', sym: '🦴', name: 'Galletas para perro', text: 'El perro viene más a menudo y trae sorpresas.', c0: 200, kc: 2.1, max: 6, zeig: function (s) { return 'aprox. cada ' + Math.round(BAL.hund / Math.pow(1.18, s) / 60 * 10) / 10 + ' min'; } }
  ];
  function sprInt(s) { return BAL.spr / Math.pow(1.2, s - 1); }
  function kosten(c0, kc, s) { return Math.ceil(c0 * Math.pow(kc, s)); }
  function genKosten(S, f) { return kosten(30, 1.6, S.gen[f] || 0); }
  function genChance(g) { return genP(g)[0]; }
  function genText(g) { var p = genP(g); return 'Más que fase 1: ' + Math.round(p[0] * 100) + ' % · fase 3 o más: ' + Math.round(p[1] * 100) + ' % · fase 4: ' + Math.round(p[2] * 100) + ' %'; }
  function kaufGen(S, f) {
    var g = S.gen[f]; if (g == null || g >= GEN_MAX) return false;
    var c = genKosten(S, f); if (S.muenzen < c) return false;
    S.muenzen -= c; S.gen[f] = g + 1; return true;
  }
  function kaufLaden(S, id) {
    var d = LADEN.filter(function (x) { return x.id === id; })[0], s = S.kaeufe[id];
    if (!d || s >= d.max) return false;
    var c = kosten(d.c0, d.kc, s); if (S.muenzen < c) return false;
    S.muenzen -= c; S.kaeufe[id] = s + 1;
    if (id === 'lag') S.lagerMax += 2;
    if (id === 'spr' && s === 0) S.sprT = sprInt(1);
    return true;
  }

  // ── Zeit vergeht (Ertrag, Hund, Sprinkler) ──
  function tick(S, dt, R, ev, d) {
    S.muenzen += einkommen(S) * dt;
    S.hundT -= dt;
    if (S.hundT <= 0) {
      S.hundT = BAL.hund / Math.pow(1.18, S.kaeufe.hund) * (0.75 + 0.5 * R());
      var z = frei(S, -1);
      if (z >= 0) { S.feld[z] = { k: 'geschenk' }; if (ev) ev.push({ art: 'hund', i: z }); }
      else S.hundT = 20;
    }
    if (S.kaeufe.spr > 0) {
      S.sprT -= dt;
      if (S.sprT <= 0) {
        S.sprT = sprInt(S.kaeufe.spr);
        var gens = [];
        for (var i = 0; i < N; i++) if (S.feld[i] && S.feld[i].k === 'gen' && !genSchlaeft(S.feld[i].f, d)) gens.push(i);
        if (gens.length && freiAnzahl(S) > 2) spawn(S, gens[Math.floor(R() * gens.length)], R, ev, d);
      }
    }
    if (S.genWarte.length && freiAnzahl(S)) setzeGen(S, S.genWarte[0]);
  }

  // ═════════════════════ Rechen-Bot (für das Gleichgewicht) ═════════════════════
  function bedarf(S) { var m = {}; S.best.forEach(function (o) { o.w.forEach(function (w) { var k = w.f + w.t; m[k] = (m[k] || 0) + 1; }); }); return m; }
  function botZug(S, R, ev, d) {
    var i, o;
    for (o = 0; o < S.best.length; o++) if (lieferbar(S, S.best[o])) { liefern(S, o, R, ev, d); return 'liefer'; }
    for (i = 0; i < N; i++) if (S.feld[i] && S.feld[i].k === 'geschenk') { oeffne(S, i, R, ev, d); return 'geschenk'; }
    var bd = bedarf(S), gr = {}, best = null;
    for (i = 0; i < N; i++) { var it = S.feld[i]; if (it && it.k === 'p') { var k = it.f + it.t; (gr[k] = gr[k] || []).push(i); } }
    for (var k2 in gr) {
      var l = gr[k2], frei2 = l.length - (bd[k2] || 0);
      if (frei2 >= 2) { var t = S.feld[l[0]].t; if (!best || t < best.t) best = { a: l[l.length - 1], b: l[l.length - 2], t: t }; }
    }
    if (best) { merge(S, best.a, best.b, R, ev); return 'merge'; }
    if (freiAnzahl(S) > 0) {
      var wunsch = {}; S.best.forEach(function (o2) { o2.w.forEach(function (w) { wunsch[w.f] = 1; }); });
      var gens = [], gw = [];
      for (i = 0; i < N; i++) if (S.feld[i] && S.feld[i].k === 'gen' && !genSchlaeft(S.feld[i].f, d)) { gens.push(i); if (wunsch[S.feld[i].f]) gw.push(i); }
      var pool = gw.length ? gw : gens;
      if (pool.length) { spawn(S, pool[Math.floor(R() * pool.length)], R, ev, d); return 'spawn'; }
    }
    // voll: kleinste nicht gebrauchte Pflanze auf den Kompost
    var kl = -1;
    for (i = 0; i < N; i++) { var x = S.feld[i]; if (x && x.k === 'p' && !(bd[x.f + x.t] > 0) && (kl < 0 || x.t < S.feld[kl].t)) kl = i; }
    if (kl >= 0) { kompost(S, kl); return 'kompost'; }
    tauscheBestellung(S, Math.floor(R() * 3), R, d); return 'tausch';
  }
  function botKauf(S) {
    for (var n = 0; n < 20; n++) {
      var opt = [];
      for (var f in S.gen) if (S.gen[f] < GEN_MAX && !(FAMI[f].event)) opt.push({ c: genKosten(S, f) / 1.2, fn: kaufGen.bind(null, S, f) });
      LADEN.forEach(function (d) { var s = S.kaeufe[d.id]; if (s < d.max) opt.push({ c: kosten(d.c0, d.kc, s) / (d.id === 'spr' ? 1.3 : d.id === 'son' ? 1 : 0.6), fn: kaufLaden.bind(null, S, d.id) }); });
      opt.sort(function (a, b) { return a.c - b.c; });
      if (!opt.length || !opt[0].fn()) return;
    }
  }
  /** Viele Stunden Spielzeit durchrechnen: wann kommen Stufen und neue Pflanzen? (1 Handgriff ≈ 1,3 Sekunden) */
  function simuliere(o) {
    o = o || {};
    var S = neuS(), R = mulberry(o.seed || 7), t = 0, dt = o.zug || 1.3, ende = (o.stunden || 5) * 3600, ev = [];
    var basis = new Date(2026, 5, 10, 9, 0).getTime(), log = { lvl: [], neu: [], luecke: 0, letzt: 0, zuege: {} };
    var d = new Date(basis); sichereBestellungen(S, R, d); sichereTag(S, d);
    while (t < ende) {
      d = new Date(basis + t * 1000 * (o.uhr || 8));
      ev.length = 0;
      var z = botZug(S, R, ev, d); log.zuege[z] = (log.zuege[z] || 0) + 1;
      tick(S, dt, R, ev, d);
      if (o.feste) pruefeFeste(S, d, ev);
      botKauf(S);
      for (var k = 0; k < ev.length; k++) {
        var e = ev[k];
        if (e.art === 'neu') { log.neu.push(Math.round(t / 60)); if (t < 3600 && t - log.letzt > log.luecke) log.luecke = t - log.letzt; log.letzt = t; }
        if (e.art === 'level') log.lvl.push([e.r.lvl, Math.round(t / 6) / 10]);
      }
      t += dt;
    }
    log.S = S; log.album = albumZahl(S); log.muenzen = Math.round(S.muenzen);
    return log;
  }

  // ═════════════════════ Aussehen ═════════════════════
  var CSS = [
    '.fb{position:absolute;inset:0;display:flex;flex-direction:column;background:#f7efe2;color:#4a3524;font:16px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}',
    '.fb *{box-sizing:border-box}',
    '.fb button{font:inherit;color:inherit;cursor:pointer;margin:0;-webkit-tap-highlight-color:transparent}',
    '.fb-emo,.fb-e,.fb-gen-e,.fb-me{font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;line-height:1}',
    '.fb-kopf{display:flex;align-items:center;gap:8px;padding:6px 8px;background:#fff8ee;border-bottom:1px solid #e6d3bb;flex:0 0 auto}',
    '.fb-k{min-height:44px;padding:0 12px;border-radius:12px;border:1px solid #d9c2a5;background:#fff;font-weight:700;font-size:15px;white-space:nowrap}',
    '.fb-stufe{flex:1 1 auto;min-width:0;text-align:center}',
    '.fb-stufe b{display:block;font-size:15px}',
    '.fb-xp{height:9px;border-radius:5px;background:#ecdcc7;overflow:hidden;margin:3px auto 0;max-width:220px}',
    '.fb-xp i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffcf4a,#f0a020);border-radius:5px;transition:width .3s}',
    '.fb-geld{min-height:44px;display:flex;align-items:center;gap:4px;padding:0 12px;border-radius:12px;background:#fff3c8;border:1px solid #f0d27a;font-weight:800;font-size:16px;white-space:nowrap}',
    '.fb-haupt{flex:1 1 auto;min-height:0;display:flex;flex-direction:column}',
    '.fb-best{display:flex;gap:6px;padding:6px 8px;flex:0 0 auto}',
    '.fb-o{position:relative;flex:1 1 0;min-width:0;border-radius:14px;border:2px solid #e3cfb4;background:#fffaf2;padding:5px 4px 4px;display:flex;flex-direction:column;align-items:center;gap:2px;min-height:96px}',
    '.fb-o.fb-fest{background:#fff1ee;border-color:#f0b3a8}',
    '.fb-o.fb-bereit{border-color:#3fb06a;background:#eaffef;box-shadow:0 0 0 3px rgba(63,176,106,.25);animation:fb-puls 1.4s ease-in-out 5}',
    '@keyframes fb-puls{50%{box-shadow:0 0 0 6px rgba(63,176,106,.12)}}',
    '.fb-oku{display:flex;align-items:center;gap:4px;font-size:12.5px;font-weight:700;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.fb-oku .fb-me{font-size:18px}',
    '.fb-ow{display:flex;gap:4px;justify-content:center}',
    '.fb-mini{position:relative;width:40px;height:40px;border-radius:10px;background:var(--c);display:flex;align-items:center;justify-content:center;box-shadow:inset 0 -6px 0 var(--c2)}',
    '.fb-mini .fb-me{font-size:24px;margin-top:-4px}',
    '.fb-mini b{position:absolute;right:-4px;top:-5px;min-width:18px;height:18px;border-radius:9px;background:#4a3524;color:#fff;font-size:11.5px;line-height:18px;text-align:center;padding:0 3px}',
    '.fb-mini.fb-da::after{content:"✓";position:absolute;left:-4px;bottom:-4px;width:18px;height:18px;border-radius:9px;background:#3fb06a;color:#fff;font-size:12px;line-height:18px;text-align:center;font-weight:800}',
    '.fb-olohn{font-size:12.5px;font-weight:800;color:#8a6a2a}',
    '.fb-o.fb-bereit .fb-olohn{color:#1d7a40}',
    '.fb-otausch{position:absolute;right:1px;bottom:1px;width:28px;height:28px;border-radius:14px;border:0;background:transparent;font-size:15px;opacity:.5;padding:0}',
    '.fb-o.fb-bereit .fb-otausch{display:none}',
    '.fb-feld{position:relative;flex:1 1 auto;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden}',
    '.fb-himmel{position:absolute;inset:4px 8px;border-radius:16px;border:8px solid #fffdf8;box-shadow:0 2px 10px rgba(90,60,30,.18),inset 0 0 0 2px #e8d8c0;overflow:hidden;transition:background 2s}',
    '.fb-himmel::before,.fb-himmel::after{content:"";position:absolute;background:rgba(255,253,248,.85)}',
    '.fb-himmel::before{left:50%;top:0;bottom:0;width:6px;margin-left:-3px}',
    '.fb-himmel::after{top:38%;left:0;right:0;height:6px}',
    '.fb-sonne{position:absolute;font-size:34px;transition:left 2s,top 2s;filter:drop-shadow(0 0 10px rgba(255,230,120,.8))}',
    '.fb-sterne{position:absolute;inset:0;background-image:radial-gradient(1.5px 1.5px at 20% 30%,#fff,transparent),radial-gradient(1.5px 1.5px at 70% 18%,#fff,transparent),radial-gradient(1px 1px at 40% 60%,#fff,transparent),radial-gradient(1.5px 1.5px at 85% 52%,#fff,transparent),radial-gradient(1px 1px at 12% 75%,#fff,transparent),radial-gradient(1px 1px at 58% 82%,#fff,transparent);opacity:0;transition:opacity 2s}',
    '.fb-gitter{position:relative;display:grid;grid-template-columns:repeat(6,var(--z));grid-auto-rows:var(--z);padding:4px;border-radius:12px;touch-action:none;background-image:repeating-linear-gradient(to bottom,transparent 0,transparent calc(var(--z) - 9px),#c08a55 calc(var(--z) - 9px),#9a6634 calc(var(--z) - 2px),transparent calc(var(--z) - 2px),transparent var(--z));background-position:0 4px}',
    '.fb-z{position:relative;margin:2px 2px 8px;border-radius:12px;background:rgba(255,250,240,.38)}',
    '.fb-z.fb-zu{background:repeating-linear-gradient(45deg,rgba(90,130,60,.55) 0 8px,rgba(70,110,45,.55) 8px 16px);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-size:11px;font-weight:800;text-shadow:0 1px 2px rgba(0,0,0,.4)}',
    '.fb-z.fb-ziel{background:rgba(120,220,140,.55);box-shadow:0 0 0 3px #3fb06a}',
    '.fb-z.fb-zielx{background:rgba(255,255,255,.6)}',
    '.fb-z.fb-wahl{box-shadow:0 0 0 3px #f0a020}',
    '.fb-it,.fb-gen,.fb-gesch{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}',
    '.fb-topf{position:absolute;left:20%;right:20%;bottom:0;height:34%;background:linear-gradient(180deg,var(--c),var(--c2));clip-path:polygon(0 0,100% 0,88% 100%,12% 100%);border-radius:2px}',
    '.fb-topf::before{content:"";position:absolute;left:-4%;right:-4%;top:0;height:22%;background:var(--c2);opacity:.6}',
    '.fb-e{position:relative;font-size:calc(var(--z) * .5);margin-top:-14%;filter:drop-shadow(0 2px 1px rgba(0,0,0,.15))}',
    '.fb-n{position:absolute;right:1px;top:1px;min-width:19px;height:19px;border-radius:10px;background:rgba(74,53,36,.82);color:#fff;font-size:12px;font-weight:800;line-height:19px;text-align:center;padding:0 4px}',
    '.fb-gold .fb-topf{background:linear-gradient(180deg,#ffe58a,#d9a414)}',
    '.fb-gold::after{content:"✨";position:absolute;left:2px;top:0;font-size:13px;animation:fb-funkel 1.6s ease-in-out infinite}',
    '.fb-gold .fb-n{background:#d9a414}',
    '@keyframes fb-funkel{50%{opacity:.35;transform:scale(.8)}}',
    '.fb-gen{border-radius:10px;background:linear-gradient(180deg,var(--c),var(--c2));box-shadow:inset 0 -4px 0 rgba(0,0,0,.15),0 2px 4px rgba(0,0,0,.15);flex-direction:column;clip-path:polygon(0 8%,8% 0,16% 8%,25% 0,33% 8%,42% 0,50% 8%,58% 0,67% 8%,75% 0,83% 8%,92% 0,100% 8%,100% 100%,0 100%)}',
    '.fb-gen-e{font-size:calc(var(--z) * .4);margin-top:6%}',
    '.fb-gen-t{font-size:calc(var(--z) * .17);font-weight:800;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.35);margin-top:2px}',
    '.fb-gen.fb-schlaf{filter:grayscale(.6) brightness(.8)}',
    '.fb-zzz{position:absolute;right:2px;top:6px;font-size:14px}',
    '.fb-gen.fb-lock-hint{animation:fb-wink 1.2s ease-in-out infinite}',
    '@keyframes fb-wink{50%{transform:scale(1.08);filter:brightness(1.15)}}',
    '.fb-gesch{font-size:calc(var(--z) * .55);animation:fb-hops 1.6s ease-in-out infinite}',
    '@keyframes fb-hops{0%,100%{transform:translateY(0)}20%{transform:translateY(-14%) rotate(-6deg)}40%{transform:translateY(0) rotate(4deg)}}',
    '.fb-weg{opacity:.25}',
    '.fb-hund{position:absolute;bottom:14px;left:100%;z-index:7;font-size:44px;pointer-events:none;animation:fb-hund 3s linear forwards;filter:drop-shadow(0 3px 2px rgba(0,0,0,.25))}',
    '@keyframes fb-hund{0%{left:100%;transform:translateY(0)}10%{transform:translateY(-8px)}20%{transform:translateY(0)}30%{transform:translateY(-8px)}40%{transform:translateY(0)}50%{transform:translateY(-8px)}60%{transform:translateY(0)}70%{transform:translateY(-8px)}80%{transform:translateY(0)}100%{left:-60px;transform:translateY(0)}}',
    '.fb-geist{position:fixed;z-index:50;pointer-events:none;transform:translate(-50%,-62%) scale(1.15);filter:drop-shadow(0 8px 10px rgba(0,0,0,.25))}',
    '.fb-flieg{animation:fb-flieg .32s cubic-bezier(.2,.8,.3,1.2)}',
    '@keyframes fb-flieg{from{transform:translate(var(--dx),var(--dy)) scale(.35);opacity:.5}to{transform:none;opacity:1}}',
    '.fb-pop{animation:fb-pop .35s ease-out}',
    '@keyframes fb-pop{0%{transform:scale(.6)}55%{transform:scale(1.22)}100%{transform:scale(1)}}',
    '.fb-wackel{animation:fb-wackel .7s ease-in-out infinite}',
    '@keyframes fb-wackel{25%{transform:rotate(-7deg)}75%{transform:rotate(7deg)}}',
    '.fb-schuettel{animation:fb-schuettel .35s}',
    '@keyframes fb-schuettel{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}',
    '.fb-funke{position:fixed;z-index:40;pointer-events:none;font-size:16px;animation:fb-funke .7s ease-out forwards}',
    '@keyframes fb-funke{to{transform:translate(var(--fx),var(--fy)) scale(.4);opacity:0}}',
    '.fb-plus{position:fixed;z-index:41;pointer-events:none;font-weight:900;font-size:18px;color:#c07a00;text-shadow:0 1px 0 #fff,0 0 6px #fff;animation:fb-plus 1.2s ease-out forwards;transform:translate(-50%,-50%)}',
    '@keyframes fb-plus{to{transform:translate(-50%,-160%);opacity:0}}',
    '.fb-tipp{position:absolute;left:0;right:0;margin:0 auto;width:fit-content;top:10px;z-index:6;max-width:92%;padding:8px 14px;border-radius:14px;background:#4a3524;color:#fff;font-weight:700;font-size:15px;text-align:center;box-shadow:0 4px 12px rgba(0,0,0,.2);pointer-events:none}',
    '.fb-tipp[hidden]{display:none}',
    '.fb-fuss{flex:0 0 auto;padding:6px 8px calc(6px + env(safe-area-inset-bottom));background:#fff8ee;border-top:1px solid #e6d3bb}',
    '.fb-nav,.fb-drops,.fb-info{display:flex;gap:6px}',
    '.fb-drops,.fb-ziehen .fb-nav,.fb-info[hidden],.fb-wahlt .fb-nav{display:none}',
    '.fb-ziehen .fb-drops{display:flex}',
    '.fb-ziehen .fb-info{display:none}',
    '.fb-nb{position:relative;flex:1 1 0;min-width:0;min-height:56px;border-radius:14px;border:1px solid #dcc6a8;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:2px}',
    '.fb-nb b{font-size:22px;line-height:1;font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif}',
    '.fb-nb span{font-size:13px;font-weight:700;white-space:nowrap}',
    '.fb-badge{position:absolute;right:4px;top:3px;min-width:20px;height:20px;border-radius:10px;background:#e0564a;color:#fff;font-size:12px;font-weight:800;line-height:20px;padding:0 5px}',
    '.fb-drop{flex:1 1 0;min-height:56px;border-radius:14px;border:3px dashed #c9a47a;background:#fffaf0;display:flex;align-items:center;justify-content:center;gap:6px;font-weight:800;font-size:16px}',
    '.fb-drop.fb-ziel{background:#eaffef;border-color:#3fb06a}',
    '.fb-info{align-items:center}',
    '.fb-itxt{flex:1 1 auto;min-width:0;font-size:14px;line-height:1.25}',
    '.fb-itxt b{display:block;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.fb-ib{min-height:52px;padding:0 10px;border-radius:12px;border:1px solid #dcc6a8;background:#fff;font-weight:700;font-size:14px;white-space:nowrap}',
    '.fb-banner{position:absolute;left:0;right:0;margin:0 auto;width:fit-content;top:62px;transform:translateY(-14px);z-index:30;max-width:94%;padding:9px 16px;border-radius:16px;background:#4a3524;color:#fff;font-weight:700;font-size:15.5px;text-align:center;box-shadow:0 6px 18px rgba(0,0,0,.25);opacity:0;pointer-events:none;transition:opacity .25s,transform .25s}',
    '.fb-banner.fb-zeig{opacity:1;transform:none}',
    '.fb-banner button{pointer-events:auto;margin-left:10px;min-height:36px;padding:0 12px;border-radius:10px;border:0;background:#fff;color:#4a3524;font-weight:800}',
    '.fb-toast{position:absolute;left:50%;top:6px;transform:translateX(-50%);z-index:8;display:flex;align-items:center;gap:10px;padding:8px 14px 8px 10px;border-radius:16px;background:#fffdf6;border:2px solid #f0c040;box-shadow:0 6px 16px rgba(0,0,0,.18);pointer-events:none;animation:fb-toast 2.6s ease forwards;white-space:nowrap}',
    '.fb-toast .fb-me{font-size:34px}',
    '.fb-toast b{display:block;font-size:12px;color:#c07a00;letter-spacing:.5px}',
    '.fb-toast span{font-weight:800;font-size:16px}',
    '@keyframes fb-toast{0%{opacity:0;transform:translate(-50%,-10px) scale(.9)}10%{opacity:1;transform:translate(-50%,0) scale(1)}85%{opacity:1}100%{opacity:0}}',
    '.fb-ov{position:absolute;inset:0;z-index:20;background:rgba(60,40,20,.45);display:flex;align-items:center;justify-content:center;padding:14px}',
    '.fb-ov[hidden]{display:none}',
    '.fb-box{width:min(100%,440px);max-height:100%;overflow-y:auto;border-radius:20px;background:#fffaf2;padding:18px 18px 16px;box-shadow:0 12px 40px rgba(0,0,0,.3);text-align:center}',
    '.fb-box h2{margin:0 0 8px;font-size:22px}',
    '.fb-box p{margin:6px 0;font-size:16px;line-height:1.45}',
    '.fb-box ul{text-align:left;margin:8px 0;padding-left:20px;font-size:16px;line-height:1.45}',
    '.fb-box li{margin:4px 0}',
    '.fb-gross{display:block;width:100%;min-height:54px;margin-top:12px;border-radius:14px;border:0;background:linear-gradient(180deg,#5cc77f,#33a05a);box-shadow:0 3px 0 #237a43;color:#fff !important;font-weight:800;font-size:18px}',
    '.fb-zweit{display:block;width:100%;min-height:50px;margin-top:8px;border-radius:14px;border:1px solid #dcc6a8;background:#fff;font-weight:700;font-size:16px}',
    '.fb-riesig{font-size:72px;line-height:1.1;margin:4px 0;font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif}',
    '.fb-chips{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:6px 0}',
    '.fb-chip{min-height:44px;padding:0 14px;border-radius:22px;border:1px solid #dcc6a8;background:#fff;font-weight:700;font-size:15px}',
    '.fb-chip.fb-an{background:#4a3524;color:#fff;border-color:#4a3524}',
    '.fb-zeile{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid #eadbc6;text-align:left;font-size:16px}',
    '.fb-klein{font-size:13.5px;color:#8a7258}',
    '.fb-panel{position:absolute;inset:0;z-index:15;background:#f7efe2;display:flex;flex-direction:column}',
    '.fb-panel[hidden]{display:none}',
    '.fb-pkopf{display:flex;align-items:center;gap:8px;padding:8px;background:#fff8ee;border-bottom:1px solid #e6d3bb}',
    '.fb-pkopf h3{flex:1 1 auto;margin:0;font-size:19px}',
    '.fb-pinhalt{flex:1 1 auto;overflow-y:auto;padding:10px;-webkit-overflow-scrolling:touch}',
    '.fb-pinhalt>*{max-width:760px;margin-left:auto;margin-right:auto}',
    '.fb-ftabs{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px;margin-top:8px}',
    '.fb-ft{min-height:58px;border-radius:12px;border:1px solid #dcc6a8;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:2px}',
    '.fb-ft b{font-size:24px;line-height:1;font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif}',
    '.fb-ft span{font-size:12.5px;font-weight:800}',
    '.fb-ft.fb-an{background:#4a3524;color:#fff;border-color:#4a3524}',
    '.fb-ft.fb-gesperrt{opacity:.55}',
    '.fb-agrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;margin-top:8px}',
    '.fb-ak{position:relative;border-radius:14px;background:#fffaf2;border:1px solid #e3cfb4;padding:8px 4px 6px;text-align:center;min-height:110px}',
    '.fb-ak .fb-mini{margin:0 auto;width:58px;height:58px;border-radius:14px}',
    '.fb-ak .fb-mini .fb-me{font-size:36px}',
    '.fb-ak small{display:block;font-size:13px;font-weight:700;margin-top:6px;line-height:1.2}',
    '.fb-ak i{display:block;font-style:normal;font-size:12px;color:#8a7258}',
    '.fb-ak.fb-unbek .fb-mini{background:#e9dccb;box-shadow:none}',
    '.fb-ak.fb-unbek .fb-me{filter:brightness(0);opacity:.22}',
    '.fb-ak .fb-gst{position:absolute;right:6px;top:4px;font-size:15px}',
    '.fb-ak .fb-gst.fb-nein{filter:grayscale(1);opacity:.25}',
    '.fb-up{display:flex;align-items:center;gap:10px;width:100%;min-height:72px;margin:0 0 8px;padding:8px 10px;border-radius:14px;border:1px solid #e3cfb4;background:#fffaf2;text-align:left}',
    '.fb-up .fb-usym{font-size:30px;width:40px;text-align:center;flex:0 0 auto;font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif}',
    '.fb-up .fb-ut{flex:1 1 auto;min-width:0}',
    '.fb-up .fb-ut b{display:block;font-size:16px}',
    '.fb-up .fb-ut small{font-size:13px;font-weight:600;color:#8a7258;margin-left:4px}',
    '.fb-up .fb-ut span{display:block;font-size:14px}',
    '.fb-up .fb-ut em{font-style:normal;color:#1d7a40;font-weight:800}',
    '.fb-up .fb-ut i{display:block;font-style:normal;font-size:13px;color:#8a7258}',
    '.fb-preis{flex:0 0 auto;min-width:84px;min-height:46px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;background:#f1e6d6;color:#8a7258;padding:0 8px}',
    '.fb-up.fb-kann .fb-preis{background:linear-gradient(180deg,#ffd75a,#f0a820);color:#4a3524;box-shadow:0 2px 0 #c07a00}',
    '.fb-up.fb-max .fb-preis{background:#e3f4e8;color:#1d7a40}',
    '.fb-lgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:8px;margin-top:10px}',
    '.fb-ls{position:relative;height:76px;border-radius:14px;background:#fffaf2;border:2px dashed #e3cfb4;--z:72px}',
    '.fb-ls.fb-voll{border-style:solid}',
    '.fb-q{width:100%;margin:0 0 10px;padding:12px;border-radius:14px;border:1px solid #e3cfb4;background:#fffaf2;text-align:left}',
    '.fb-q b{display:block;font-size:16px;margin-bottom:6px}',
    '.fb-qbar{position:relative;height:24px;border-radius:12px;background:#ecdcc7;overflow:hidden}',
    '.fb-qbar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#8cd6a0,#3fb06a)}',
    '.fb-qbar span{position:relative;display:block;text-align:center;font-size:13px;font-weight:800;line-height:24px}',
    '.fb-q.fb-fertig{border-color:#3fb06a;background:#eaffef}',
    '.fb-qlohn{margin-top:6px;font-size:14px;font-weight:700;color:#8a6a2a}',
    '.fb-quer .fb-haupt{flex-direction:row}',
    '.fb-quer .fb-best{flex-direction:column;width:clamp(170px,24%,250px);padding:8px 0 8px 8px;overflow-y:auto}',
    '.fb-quer .fb-o{flex:0 0 auto;min-height:92px}',
    '.fb-quer .fb-fuss{padding-left:max(8px,calc(50% - 380px));padding-right:max(8px,calc(50% - 380px))}',
    '.fb-flach .fb-haupt{margin-right:124px}',
    '.fb-quer.fb-flach .fb-fuss{position:absolute;right:0;bottom:0;width:124px;padding:6px;border-top:0;border-left:1px solid #e6d3bb;overflow-y:auto}',
    '.fb-flach .fb-nav,.fb-flach .fb-drops,.fb-flach .fb-info{flex-direction:column;min-height:100%}',
    '.fb-flach .fb-nb,.fb-flach .fb-drop{min-height:52px;flex:1 1 auto}',
    '.fb-flach .fb-info{align-items:stretch}',
    '.fb-flach .fb-itxt b{white-space:normal}',
    '.fb-flach .fb-n{min-width:15px;height:15px;line-height:15px;font-size:10px;padding:0 3px}'
  ].join('\n');

  // ═════════════════════ Spiel starten ═════════════════════
  function start(container, opts) {
    opts = opts || {};
    var hundName = opts.hund || '';
    var S;
    try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
    S = S && S.v === 1 ? ergaenze(S) : neuS();
    var R = Math.random, jetzt = function () { return testUhr ? new Date(testUhr) : new Date(); }, testUhr = null;

    if (!document.getElementById('fb-stil')) { var st = document.createElement('style'); st.id = 'fb-stil'; st.textContent = CSS; document.head.appendChild(st); }
    var wurzel = document.createElement('div');
    wurzel.className = 'fb';
    wurzel.innerHTML =
      '<div class="fb-kopf">' +
        '<button type="button" class="fb-k" data-a="mehr">☰ Más</button>' +
        '<div class="fb-stufe" title="Tu nivel de jardinero. Los pedidos y las plantas nuevas dan ⭐ y cada nivel desbloquea algo nuevo."><b data-r="stufe"></b><div class="fb-xp"><i data-r="xp"></i></div></div>' +
        '<div class="fb-geld" title="Monedas de sol: con ellas compras mejoras en el Vivero">☀️ <b data-r="geld"></b></div>' +
      '</div>' +
      '<div class="fb-haupt">' +
        '<div class="fb-best" data-r="best"></div>' +
        '<div class="fb-feld" data-r="feld"><div class="fb-himmel" data-r="himmel"><div class="fb-sterne" data-r="sterne"></div><span class="fb-sonne fb-emo" data-r="sonne"></span></div>' +
          '<div class="fb-gitter" data-r="gitter"></div><div class="fb-tipp" data-r="tipp" hidden></div><div data-r="toasts"></div></div>' +
      '</div>' +
      '<div class="fb-fuss">' +
        '<div class="fb-nav">' +
          '<button type="button" class="fb-nb" data-a="album"><b>📖</b><span>Álbum</span></button>' +
          '<button type="button" class="fb-nb" data-a="laden"><b>🧰</b><span>Vivero</span><i class="fb-badge" data-r="ladenBadge" hidden>!</i></button>' +
          '<button type="button" class="fb-nb" data-a="lager"><b>📦</b><span data-r="lagerTxt">Almacén</span></button>' +
          '<button type="button" class="fb-nb" data-a="aufgaben"><b>📋</b><span>Tareas</span><i class="fb-badge" data-r="aufBadge" hidden></i></button>' +
        '</div>' +
        '<div class="fb-drops"><div class="fb-drop" data-drop="lager">📦 Al almacén</div><div class="fb-drop" data-drop="kompost">♻️ Compost</div></div>' +
        '<div class="fb-info" data-r="info" hidden></div>' +
      '</div>' +
      '<div class="fb-banner" data-r="banner"></div>' +
      '<div class="fb-panel" data-r="panel" hidden></div>' +
      '<div class="fb-ov" data-r="ov" hidden><div class="fb-box" data-r="box"></div></div>';
    container.appendChild(wurzel);
    var R_ = {}; [].forEach.call(wurzel.querySelectorAll('[data-r]'), function (el) { R_[el.getAttribute('data-r')] = el; });
    var zellen = [], sig = [];
    for (var zi = 0; zi < N; zi++) { var ze = document.createElement('div'); ze.className = 'fb-z'; ze.setAttribute('data-z', zi); R_.gitter.appendChild(ze); zellen.push(ze); sig.push(''); }

    var wahl = -1, ovArt = null, panelArt = null, ptab = 'blume', bannerT = 0, ruheT = 0, hinweis = null, letzteRueck = null, zerstoert = false, speicherT = 0;
    var ev = [];

    // ── Töne (leise, kurz) ──
    var actx = null, tonT = {};
    function ton(art, h) {
      if (!S.einst.ton) return;
      var jetztMs = performance.now(); if (tonT[art] && jetztMs - tonT[art] < 60) return; tonT[art] = jetztMs;
      try {
        if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
        if (actx.state === 'suspended') actx.resume();
        var noten = { spawn: [[520, 0.06]], merge: [[440 * Math.pow(1.12, (h || 1)), 0.09], [660 * Math.pow(1.12, (h || 1)), 0.1]], liefer: [[660, 0.08], [880, 0.08], [1320, 0.14]],
          neu: [[784, 0.08], [988, 0.08], [1175, 0.08], [1568, 0.18]], level: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.25]], nein: [[200, 0.12]], hund: [[700, 0.05], [560, 0.08]], kauf: [[880, 0.06], [1100, 0.1]], tipp: [[600, 0.04]] }[art] || [[500, 0.05]];
        var t0 = actx.currentTime;
        noten.forEach(function (n) {
          var o = actx.createOscillator(), g = actx.createGain();
          o.type = art === 'nein' ? 'square' : 'sine'; o.frequency.value = n[0];
          g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.09, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1]);
          o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + n[1] + 0.02); t0 += n[1] * 0.8;
        });
      } catch (e) {}
    }

    // ── Hilfen ──
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function name(f, t) { return FAMI[f].items[t - 1][1]; }
    function emo(f, t) { return FAMI[f].items[t - 1][0]; }
    function miniHTML(f, t, da, gold) {
      var F = FAMI[f];
      return '<span class="fb-mini' + (da ? ' fb-da' : '') + '" style="--c:' + (gold ? '#ffe58a' : F.topf) + ';--c2:' + (gold ? '#d9a414' : F.rand) + '"><span class="fb-me">' + F.items[t - 1][0] + '</span><b>' + t + '</b></span>';
    }
    function itemHTML(it) {
      if (!it) return '';
      if (it.k === 'gen') {
        var F = FAMI[it.f], schl = genSchlaeft(it.f, jetzt());
        return '<div class="fb-gen' + (schl ? ' fb-schlaf' : '') + (S.tut === 1 ? ' fb-lock-hint' : '') + '" style="--c:' + F.topf + ';--c2:' + F.rand + '"><span class="fb-gen-e">' + F.sym + '</span><span class="fb-gen-t">' + (schl ? 'dormido' : 'Semillas') + '</span>' + (schl ? '<span class="fb-zzz">💤</span>' : '') + '</div>';
      }
      if (it.k === 'geschenk') return '<div class="fb-gesch fb-emo">🎀</div>';
      var G = FAMI[it.f];
      return '<div class="fb-it' + (it.g ? ' fb-gold' : '') + '" style="--c:' + G.topf + ';--c2:' + G.rand + '"><span class="fb-topf"></span><span class="fb-e">' + G.items[it.t - 1][0] + '</span><span class="fb-n">' + it.t + '</span></div>';
    }
    function banner(html, dauer) { R_.banner.innerHTML = html; R_.banner.classList.add('fb-zeig'); bannerT = dauer || 2.4; }
    function mitte(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    function plus(el, txt) {
      if (!el) return;
      var p = mitte(el), d = document.createElement('div'); d.className = 'fb-plus'; d.textContent = txt;
      d.style.left = p.x + 'px'; d.style.top = p.y + 'px'; wurzel.appendChild(d); setTimeout(function () { d.remove(); }, 1300);
    }
    function funken(el, zeichen, n) {
      if (!el) return;
      var p = mitte(el);
      for (var i = 0; i < (n || 7); i++) {
        var d = document.createElement('div'), w = Math.random() * Math.PI * 2, r = 30 + Math.random() * 40;
        d.className = 'fb-funke'; d.textContent = zeichen || '✨';
        d.style.left = (p.x - 8) + 'px'; d.style.top = (p.y - 8) + 'px';
        d.style.setProperty('--fx', Math.cos(w) * r + 'px'); d.style.setProperty('--fy', Math.sin(w) * r + 'px');
        wurzel.appendChild(d); setTimeout(function (x) { x.remove(); }.bind(null, d), 800);
      }
    }
    function toast(emoji, zeile1, zeile2) {
      var d = document.createElement('div'); d.className = 'fb-toast';
      d.innerHTML = '<span class="fb-me">' + emoji + '</span><div><b>' + esc(zeile1) + '</b><span>' + esc(zeile2) + '</span></div>';
      R_.toasts.innerHTML = ''; R_.toasts.appendChild(d); setTimeout(function () { d.remove(); }, 2700);
    }
    function speichern() {
      if (zerstoert) return;
      S.zuletzt = Date.now();
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    }
    function speichernBald() { speicherT = 1.2; }

    // ── Zeichnen ──
    function renderFeld() {
      for (var i = 0; i < N; i++) {
        var it = S.feld[i], offen = istOffen(S, i), s;
        s = !offen ? 'zu' + stufeFuerZelle(i) : (it ? JSON.stringify(it) + (it.k === 'gen' ? genSchlaeft(it.f, jetzt()) + ':' + S.tut : '') : '');
        if (sig[i] !== s) {
          sig[i] = s;
          var z = zellen[i];
          z.className = 'fb-z' + (offen ? '' : ' fb-zu');
          z.innerHTML = offen ? itemHTML(it) : '<span>🔒</span><span>Nivel ' + stufeFuerZelle(i) + '</span>';
        }
        zellen[i].classList.toggle('fb-wahl', i === wahl);
      }
    }
    function renderBest() {
      var h = '';
      S.best.forEach(function (o, oi) {
        var idx = lieferbar(S, o), b = {};
        h += '<div class="fb-o' + (o.fest ? ' fb-fest' : '') + (idx ? ' fb-bereit' : '') + '" data-a="liefern" data-i="' + oi + '">' +
          '<div class="fb-oku"><span class="fb-me">' + o.ku[0] + '</span>' + esc(o.ku[1]) + '</div><div class="fb-ow">' +
          o.w.map(function (w) { var i = findeFuer(S, w, b); if (i >= 0) b[i] = 1; return miniHTML(w.f, w.t, i >= 0); }).join('') + '</div>' +
          '<div class="fb-olohn">' + (idx ? '✓ Entregar · ' : '') + '☀ ' + fmt(o.lohn * sonnenMult(S)) + '</div>' +
          '<button type="button" class="fb-otausch" data-a="tausch" data-i="' + oi + '" title="Otro pedido">↻</button></div>';
      });
      if (R_.best._h !== h) { R_.best._h = h; R_.best.innerHTML = h; }
    }
    function renderKopf() {
      R_.stufe.textContent = '⭐ Nivel ' + S.lvl;
      var ort = ortFuer(S.lvl);
      if (wurzel._ort !== ort[2]) { wurzel._ort = ort[2]; wurzel.style.background = ort[3]; R_.himmel.style.borderColor = ort[4]; R_.stufe.parentNode.title = 'Tu nivel de jardinero. Ahora cultivas aquí: ' + ort[2] + '. Los pedidos y las plantas nuevas dan ⭐; cada nivel desbloquea algo nuevo.'; }
      R_.xp.style.width = Math.min(100, S.xp / brauchtXP(S.lvl) * 100) + '%';
      R_.geld.textContent = fmt(S.muenzen);
      R_.lagerTxt.textContent = 'Almacén ' + S.lager.length + '/' + S.lagerMax;
      var auf = S.tag ? S.tag.a.filter(function (q) { return q.fertig && !q.ab; }).length : 0;
      R_.aufBadge.hidden = !auf; R_.aufBadge.textContent = auf;
      R_.ladenBadge.hidden = !kannKaufen();
    }
    function kannKaufen() {
      for (var f in S.gen) if (!FAMI[f].event || eventAktiv(FAMI[f].event, jetzt())) if (S.gen[f] < GEN_MAX && S.muenzen >= genKosten(S, f)) return true;
      return LADEN.some(function (d) { return S.kaeufe[d.id] < d.max && S.muenzen >= kosten(d.c0, d.kc, S.kaeufe[d.id]); });
    }
    var HIMMEL = [[0, '#0d1236', '#1e2a5c'], [5, '#3a3a7a', '#f2a27a'], [7, '#86bdf0', '#ffe0b0'], [9, '#6fb4f0', '#d4ecff'], [16, '#78b8ee', '#ffe4c4'], [18, '#f0905e', '#6a4c93'], [20, '#1e2a5c', '#3a2a6a'], [22, '#0d1236', '#1e2a5c']];
    function renderHimmel() {
      var d = jetzt(), h = d.getHours() + d.getMinutes() / 60, s = HIMMEL[0];
      for (var i = 0; i < HIMMEL.length; i++) if (h >= HIMMEL[i][0]) s = HIMMEL[i];
      var bg = 'linear-gradient(180deg,' + s[1] + ',' + s[2] + ')';
      if (R_.himmel._bg !== bg) { R_.himmel._bg = bg; R_.himmel.style.background = bg; }
      var nacht = istNacht(d), tag = h >= 6 && h < 20;
      R_.sterne.style.opacity = nacht ? 1 : 0;
      var p = tag ? (h - 6) / 14 : ((h + 4) % 24) / 10;
      R_.sonne.textContent = tag ? '☀️' : '🌙';
      R_.sonne.style.left = (8 + p * 76) + '%';
      R_.sonne.style.top = (6 + Math.pow(Math.abs(p - 0.5) * 2, 2) * 18) + '%';
    }
    function renderInfo() {
      var it = wahl >= 0 ? S.feld[wahl] : null;
      wurzel.classList.toggle('fb-wahlt', !!it);
      R_.info.hidden = !it;
      if (!it) return;
      var h;
      if (it.k === 'p') {
        var F = FAMI[it.f], einP = BAL.ein * Math.pow(v(it.t), BAL.einExp) * (it.g ? 2 : 1) * sonnenMult(S) * 60;
        h = '<div class="fb-itxt"><b>' + F.items[it.t - 1][0] + ' ' + esc(F.items[it.t - 1][1]) + (it.g ? ' ✨' : '') + '</b>' + esc(F.name) + ' · fase ' + it.t + ' de 10 · ☀ ' + (einP < 10 ? einP.toFixed(1).replace('.', ',') : fmt(einP)) + '/min</div>' +
          '<button type="button" class="fb-ib" data-a="einlagern">📦 Guardar</button><button type="button" class="fb-ib" data-a="kompost">♻️ +☀ ' + fmt(wert(it)) + '</button>';
      } else if (it.k === 'gen') {
        var G = FAMI[it.f], g = S.gen[it.f] || 0;
        h = '<div class="fb-itxt"><b>' + G.sym + ' ' + esc(G.name) + '​ · sobre de semillas</b>' + (genSchlaeft(it.f, jetzt()) ? 'Duerme de día; despierta a las 18:00 🌙' : 'Toca = semilla nueva · nivel ' + g + ' (' + Math.round(genChance(g) * 100) + ' % más grandes)') + '</div>' +
          '<button type="button" class="fb-ib" data-a="einlagern">📦 Guardar</button><button type="button" class="fb-ib" data-a="laden">🧰 Mejorar</button>';
      } else {
        h = '<div class="fb-itxt"><b>🎀 Sorpresa</b>¡Toca para abrirla!</div>';
      }
      h += '<button type="button" class="fb-ib" data-a="abwahl" title="Quitar selección">✕</button>';
      R_.info.innerHTML = h;
    }
    function ui() { renderFeld(); renderBest(); renderKopf(); renderInfo(); }

    // ── Größe ──
    function passe() {
      var w = wurzel.clientWidth, h = wurzel.clientHeight;
      var quer = w > h && w >= 640, flach = quer && h < 560;
      wurzel.classList.toggle('fb-quer', quer);
      wurzel.classList.toggle('fb-flach', flach);   // Handy quer: Knöpfe als Spalte rechts, damit das Brett die ganze Höhe hat
      var fuss = wurzel.querySelector('.fb-fuss'); fuss.style.top = flach ? wurzel.querySelector('.fb-kopf').offsetHeight + 'px' : '';
      var fr = R_.feld.getBoundingClientRect();
      var z = Math.floor(Math.min((fr.width - 26) / SP, (fr.height - 26) / ZE));
      z = Math.max(36, Math.min(z, 110));
      R_.gitter.style.setProperty('--z', z + 'px');
      wurzel.style.setProperty('--z', z + 'px');
      var rand = Math.max(8, Math.floor((fr.width - Math.min(fr.width - 16, z * SP + 8 + 64)) / 2));   // Fenster knapp um das Brett
      R_.himmel.style.left = R_.himmel.style.right = rand + 'px';
    }
    var ro = window.ResizeObserver ? new ResizeObserver(function () { passe(); }) : null;
    if (ro) ro.observe(wurzel); else window.addEventListener('resize', passe);

    // ── Ereignisse aus der Spiel-Logik anzeigen ──
    function verarbeite() {
      var liste = ev; ev = [];
      var levelR = null;
      liste.forEach(function (e) {
        switch (e.art) {
          case 'spawn': {
            ton('spawn');
            renderFeld();
            var a = mitte(zellen[e.von]), b = mitte(zellen[e.nach]), el = zellen[e.nach].firstChild;
            if (el) { el.style.setProperty('--dx', (a.x - b.x) + 'px'); el.style.setProperty('--dy', (a.y - b.y) + 'px'); el.classList.remove('fb-flieg'); void el.offsetWidth; el.classList.add('fb-flieg'); }
            break;
          }
          case 'merge': {
            ton('merge', e.t); renderFeld();
            var m = zellen[e.i].firstChild; if (m) { m.classList.remove('fb-pop'); void m.offsetWidth; m.classList.add('fb-pop'); }
            funken(zellen[e.i], e.g ? '✨' : '•', e.g ? 10 : 5);
            if (e.g) banner('✨ ¡De oro! ' + emo(e.f, e.t) + ' ' + esc(name(e.f, e.t)) + ' vale el doble', 2.4);
            break;
          }
          case 'neu':
            ton('neu');
            toast(emo(e.f, e.t), 'NUEVO HALLAZGO · +☀ ' + fmt(e.lohn), name(e.f, e.t));
            if (e.t >= 6) setTimeout(function () { if (!ovArt) zeigeNeu(e); }, 400);
            break;
          case 'neuGold': if (e.t > 2) toast('✨', 'DE ORO EN EL ÁLBUM', name(e.f, e.t)); break;
          case 'komplett': setTimeout(function () { oeffneOv('info', '<h2>🎉 ¡Colección completa!</h2><div class="fb-riesig">' + FAMI[e.f].items[9][0] + '</div><p>¡Descubriste las 10 de <b>' + esc(FAMI[e.f].name) + '</b>!</p><p>Premio: ☀ ' + fmt(200 * v(5)) + ' y 2 espacios más en el almacén.</p><button type="button" class="fb-gross" data-a="ovzu">¡Maravilloso!</button>'); ton('level'); }, 600); break;
          case 'pracht': ton('level'); funken(zellen[e.i], '🏆', 12); setTimeout(function () { oeffneOv('info', '<h2>🏆 ¡Una joya!</h2><div class="fb-riesig">' + FAMI[e.f].items[9][0] + '</div><p>2 × ' + esc(FAMI[e.f].items[9][1]) + ' se unieron en una joya. Ahora está en tu vitrina (en el 📖 Álbum).</p><p><b>Desde ahora, todo da un 5 % más de monedas de sol, para siempre.</b></p><button type="button" class="fb-gross" data-a="ovzu">¡Genial!</button>'); }, 300); break;
          case 'liefer': {
            ton('liefer');
            var karte = R_.best.children[e.oi];
            plus(karte, '+☀ ' + fmt(e.lohn));
            funken(karte, '☀️', 6);
            if (e.gold) banner('✨ Planta dorada entregada: ¡paga doble!', 2.2);
            break;
          }
          case 'level': levelR = e.r; break;
          case 'hund': {
            ton('hund'); renderFeld(); hundLaeuft();
            banner('🐕 ' + (hundName ? esc(hundName) + ' pasó por aquí' : 'El perro pasó por aquí') + ' y desenterró una 🎀 sorpresa.', 3);
            var gz = zellen[e.i].firstChild; if (gz) { gz.classList.add('fb-pop'); }
            break;
          }
          case 'geschenk': {
            ton('neu'); renderFeld(); funken(zellen[e.i], '🎀', 8);
            var r = e.r;
            if (r.art === 'muenzen') { plus(zellen[e.i], '+☀ ' + fmt(r.n)); banner('🎀 ¡Dentro: ☀ ' + fmt(r.n) + ' monedas de sol!', 2.2); }
            else if (r.art === 'pflanze') banner('🎀 ¡Dentro: ' + emo(r.f, r.t) + ' ' + esc(name(r.f, r.t)) + ' (fase ' + r.t + ')!', 2.4);
            else if (r.art === 'gold') banner('🎀 ¡Sorpresa dorada ✨: ' + esc(name(r.f, r.t)) + '!', 2.6);
            else banner('🎀 ¡Dentro: ⭐ ' + r.n + ' de experiencia!', 2.2);
            break;
          }
          case 'voll': ton('nein'); schuettel(zellen[e.i]); banner('¡No queda espacio! Junta dos iguales o guarda algo en el 📦 almacén.', 3); break;
          case 'schlaeft': ton('nein'); schuettel(zellen[e.i]); banner('🌙 El jardín nocturno duerme de día. ¡Desde las 18:00 crecen aquí plantas lunares!', 3); break;
          case 'aufgabe': banner('📋 ¡Tarea del día lograda! Recógela abajo, en “Tareas”.', 2.6); break;
          case 'fest': setTimeout(function () { zeigeFest(e.f); }, 300); break;
        }
      });
      ui();
      if (levelR) {
        zeigeLevel(levelR);
        pruefeFeste(S, jetzt(), ev); if (ev.length) setTimeout(verarbeite, 0);   // ein Fest gleich nach der neuen Stufe ankündigen
        if (opts.onNext) try { opts.onNext(); } catch (x) {}
      }
      speichernBald();
    }
    function hundLaeuft() {   // der Hund flitzt einmal unten durchs Fenster
      var d = document.createElement('div'); d.className = 'fb-hund fb-emo'; d.textContent = '🐕';
      R_.feld.appendChild(d); setTimeout(function () { d.remove(); }, 3200);
    }
    function schuettel(el) { if (!el) return; el.classList.remove('fb-schuettel'); void el.offsetWidth; el.classList.add('fb-schuettel'); }

    // ── Fenster (Overlays) ──
    var ovWarte = [];
    function oeffneOv(art, html) {
      if (art === 'info' && ovArt) { ovWarte.push(html); return; }   // erst das offene Fenster fertig lesen lassen
      ovArt = art; R_.box.innerHTML = html; R_.ov.hidden = false; R_.box.scrollTop = 0;
    }
    function schliesseOv() { ovArt = null; R_.ov.hidden = true; R_.box.innerHTML = ''; if (ovWarte.length) oeffneOv('info', ovWarte.shift()); }
    function zeigeNeu(e) {
      oeffneOv('info', '<h2>🎉 ¡Nuevo hallazgo!</h2><div class="fb-riesig">' + emo(e.f, e.t) + '</div><p><b>' + esc(name(e.f, e.t)) + '</b><br><span class="fb-klein">' + esc(FAMI[e.f].name) + ' · fase ' + e.t + ' de 10</span></p>' +
        (e.t < 10 ? '<p>¿Qué crecerá ahora? 🤔</p>' : '<p>¡Es la planta más grande de ' + esc(FAMI[e.f].name) + '! Dos de ellas forman una 🏆 joya.</p>') +
        '<button type="button" class="fb-gross" data-a="ovzu">Seguir cultivando</button>');
    }
    function zeigeLevel(r) {
      ton('level');
      var h = '<h2>⭐ ¡Nivel de jardinero ' + r.lvl + '!</h2><ul>';
      h += '<li>☀ ' + fmt(r.muenzen) + ' monedas de sol</li>';
      if (r.zellen) h += '<li>' + r.zellen + ' espacios nuevos en la ventana</li>';
      if (r.fam) h += '<li><b>¡Nuevo: ' + FAMI[r.fam].sym + ' ' + esc(FAMI[r.fam].name) + '​ · sobre de semillas!</b>' + (FAMI[r.fam].nacht ? ' Solo crece por la tarde y de noche (desde las 18:00) 🌙' : '') + '</li>';
      if (r.geschenk) h += '<li>🎀 una sorpresa en la ventana</li>';
      var ort = ortFuer(r.lvl); if (ort[0] === r.lvl) h += '<li><b>¡Tus plantas se mudan: ' + ort[1] + ' ' + esc(ort[2]) + '!</b></li>';
      h += '<li>Los pedidos ahora piden plantas más grandes (hasta la fase ' + maxT(r.lvl) + ')</li></ul><button type="button" class="fb-gross" data-a="ovzu">¡Genial!</button>';
      oeffneOv('info', h);
    }
    function zeigeFest(f) {
      var F = FAMI[f];
      oeffneOv('info', '<h2>' + F.items[F.items.length - 1][0] + ' ' + esc(F.name) + '!</h2><div class="fb-riesig">' + F.items[0][0] + F.items[3][0] + F.items[7][0] + '</div>' +
        '<p>Ahora hay un sobre de semillas especial en tu ventana, con 10 plantas de temporada para el álbum.</p><p class="fb-klein">Está disponible ' + EVENT_TEXT[F.event] + ' y vuelve cada año. Lo que coleccionaste se queda.</p>' +
        '<button type="button" class="fb-gross" data-a="ovzu">¡Qué bonito!</button>');
    }
    function zeigeWillkommen() {
      oeffneOv('willkommen', '<h2>🌷 ¡Bienvenido a tu Jardín de Ventana!</h2><ul>' +
        '<li><b>Arrastra dos plantas iguales una sobre otra</b> (mismo dibujo, mismo número) y crecerá la siguiente más grande.</li>' +
        '<li>Toca un <b>sobre de semillas</b> para tener semillas nuevas, todas las veces que quieras.</li>' +
        '<li>Arriba esperan los <b>pedidos</b>. Si uno brilla en verde, tócalo: te da ☀ monedas de sol y ⭐ experiencia.</li>' +
        '<li>Cada planta nueva va al 📖 <b>Álbum</b>. ¿Qué crecerá al final?</li></ul>' +
        '<button type="button" class="fb-gross" data-a="ovzu">🌱 ¡Vamos!</button>');
    }
    function zeigeHilfe() {
      oeffneOv('hilfe', '<h2>❓ Cómo funciona el Jardín de Ventana</h2><ul style="padding-left:18px">' +
        '<li><b>Juntar:</b> arrastra dos iguales (dibujo + número) una sobre otra → la siguiente más grande. Cada tipo tiene 10 fases.</li>' +
        '<li>Toca los <b>sobres de semillas</b> = semillas nuevas. En el 🧰 Vivero los mejoras (semillas grandes más a menudo).</li>' +
        '<li><b>Pedidos</b> arriba: verde = todo listo → tócalo. ↻ cambia un pedido que no te guste.</li>' +
        '<li>Los <b>niveles de jardinero</b> abren espacios y sobres de semillas nuevos (Frutas, Plantas verdes, Jardín nocturno…).</li>' +
        '<li>✨ <b>Dorada:</b> a veces una planta crece dorada: paga doble y un espacio extra en el álbum.</li>' +
        '<li>🏆 <b>Joya:</b> dos plantas de fase 10 juntas → un 5 % más de monedas de sol para siempre.</li>' +
        '<li>🐕 El <b>perro</b> desentierra de vez en cuando una 🎀 sorpresa: ¡tócala!</li>' +
        '<li>🌙 El <b>jardín nocturno</b> solo crece por la tarde y de noche; las 🎄 <b>fiestas</b> traen plantas propias (Navidad, Pascua, verano, otoño).</li>' +
        '<li>☀ Tus plantas dan monedas de sol, incluso cuando no estás.</li>' +
        '<li><b>¿Sin espacio?</b> Arrastra algo al 📦 almacén o al ♻️ compost (se puede deshacer).</li></ul>' +
        '<button type="button" class="fb-gross" data-a="ovzu">✓ Entendido</button>');
    }
    function zeigeMehr() {
      var c = albumZahl(S);
      oeffneOv('mehr', '<h2>☰ Más</h2>' +
        '<div class="fb-zeile"><span>🔊 Sonidos</span><span class="fb-chips" style="margin:0"><button type="button" class="fb-chip' + (S.einst.ton ? ' fb-an' : '') + '" data-a="ton" data-v="1">Sí</button><button type="button" class="fb-chip' + (!S.einst.ton ? ' fb-an' : '') + '" data-a="ton" data-v="0">No</button></span></div>' +
        '<div class="fb-zeile"><span>👉 Mostrar parejas iguales</span><span class="fb-chips" style="margin:0"><button type="button" class="fb-chip' + (S.einst.hilfe ? ' fb-an' : '') + '" data-a="hilfeAn" data-v="1">Sí</button><button type="button" class="fb-chip' + (!S.einst.hilfe ? ' fb-an' : '') + '" data-a="hilfeAn" data-v="0">No</button></span></div>' +
        '<button type="button" class="fb-zweit" data-a="hilfe">❓ Cómo se juega</button>' +
        (startDa() ? '<button type="button" class="fb-zweit" data-a="heim">🏠 Pantalla de inicio</button>' : opts.heim ? '<button type="button" class="fb-zweit" data-a="heim">🏠 Todos los juegos</button>' : '') +
        '<p class="fb-klein" style="margin-top:12px">' + (function () { var o = ortFuer(S.lvl), nx = ORTE.filter(function (x) { return x[0] > S.lvl; })[0]; return 'Cultivas aquí: ' + o[1] + ' ' + esc(o[2]) + (nx ? ' · próximo lugar en el nivel ' + nx[0] + ': ' + nx[1] + ' ???' : '') + '<br>'; })() + 'Álbum: ' + c.n + ' descubiertas · ✨ ' + c.g + ' doradas · 🏆 ' + trophaeen(S) + ' joyas<br>Fusiones: ' + fmt(S.stat.merges) + ' · Pedidos: ' + fmt(S.stat.liefer) + ' · Días de jardín: ' + S.gartentage + '</p>' +
        '<button type="button" class="fb-gross" data-a="ovzu">✓ Listo</button>');
    }

    // ── Seiten (Album, Gärtnerei, Lager, Aufgaben) ──
    function oeffnePanel(art) { panelArt = art; R_.panel.hidden = false; wahl = -1; renderPanel(); ui(); }
    function schliessePanel() { panelArt = null; R_.panel.hidden = true; R_.panel.innerHTML = ''; ui(); }
    function renderPanel() {
      if (!panelArt) return;
      var titel = { album: '📖 Álbum', laden: '🧰 Vivero', lager: '📦 Almacén', aufgaben: '📋 Tareas del día' }[panelArt], h = '';
      var scroll = R_.panel.querySelector('.fb-pinhalt'), sp = scroll ? scroll.scrollTop : 0;
      if (panelArt === 'album') {
        var c = albumZahl(S);
        h += '<p class="fb-klein" style="text-align:center">' + c.n + ' plantas descubiertas · ✨ ' + c.g + ' doradas · 🏆 Vitrina: ' + trophaeen(S) + ' joya' + (trophaeen(S) === 1 ? '' : 's') + (trophaeen(S) ? ' (+' + (trophaeen(S) * 5) + ' % ☀)' : '') + '</p><div class="fb-ftabs">';
        FAM.forEach(function (F) {
          var n = 0; for (var t = 1; t <= 10; t++) if (hatEntdeckt(S, F.id, t)) n++;
          var zu = !n && S.gen[F.id] == null;
          h += '<button type="button" class="fb-ft' + (ptab === F.id ? ' fb-an' : '') + (zu ? ' fb-gesperrt' : '') + '" data-a="ptab" data-v="' + F.id + '" title="' + esc(F.name) + '"><b>' + (zu ? (F.event ? '🗓️' : '🔒') : F.sym) + '</b><span>' + (n === 10 ? '✓ 10/10' : n + '/10') + '</span></button>';
        });
        h += '</div>';
        var G = FAMI[ptab], nG = 0; for (var tt = 1; tt <= 10; tt++) if (hatEntdeckt(S, ptab, tt)) nG++;
        h += '<h3 style="text-align:center;margin:12px 0 0;font-size:18px">' + G.sym + ' ' + esc(G.name) + ' – ' + nG + ' de 10 descubiertas</h3>';
        if (G.event && !eventAktiv(G.event, jetzt()) && !S.album[ptab]) h += '<p style="text-align:center">🗓️ Estas plantas están disponibles ' + EVENT_TEXT[G.event] + '.</p>';
        else if (S.gen[ptab] == null && !G.event) h += '<p style="text-align:center">🔒 Este sobre de semillas llega con el nivel de jardinero ' + G.ab + '.</p>';
        h += '<div class="fb-agrid">';
        for (var t = 1; t <= 10; t++) {
          var bek = hatEntdeckt(S, ptab, t), gold = hatEntdeckt(S, ptab, t, true);
          h += '<div class="fb-ak' + (bek ? '' : ' fb-unbek') + '">' + miniHTML(ptab, t, false) + '<span class="fb-gst' + (gold ? '' : ' fb-nein') + '" title="dorada">✨</span><small>' + (bek ? esc(G.items[t - 1][1]) : '???') + '</small><i>Fase ' + t + (t === 10 && (S.trophaeen[ptab] || 0) ? ' · 🏆 ' + S.trophaeen[ptab] : '') + '</i></div>';
        }
        h += '</div><p class="fb-klein" style="text-align:center;margin-top:12px">Gris = aún sin descubrir. ✨ = ya cultivada dorada alguna vez.</p>';
      } else if (panelArt === 'laden') {
        h += '<p class="fb-klein" style="text-align:center">Tienes ☀ <b>' + fmt(S.muenzen) + '</b> monedas de sol. Los sobres mejores dan más a menudo semillas grandes, y así te ahorras muchas fusiones.</p>';
        FAM.forEach(function (F) {
          if (S.gen[F.id] == null) return;
          if (F.event && !eventAktiv(F.event, jetzt())) return;
          var g = S.gen[F.id], ist = g >= GEN_MAX, c = genKosten(S, F.id);
          h += '<button type="button" class="fb-up ' + (ist ? 'fb-max' : S.muenzen >= c ? 'fb-kann' : '') + '" data-a="kaufGen" data-v="' + F.id + '" title="' + esc(genText(g)) + '"><span class="fb-usym">' + F.sym + '</span><span class="fb-ut"><b>' + esc(F.name) + '​ · sobre de semillas<small>Nivel ' + g + '</small></b><span>' + Math.round(genChance(g) * 100) + ' %' + (ist ? '' : ' → <em>' + Math.round(genChance(g + 1) * 100) + ' %</em>') + ' semillas más grandes</span></span><span class="fb-preis">' + (ist ? '✓ Al máximo' : '☀ ' + fmt(c)) + '</span></button>';
        });
        LADEN.forEach(function (d) {
          var s = S.kaeufe[d.id], ist = s >= d.max, c = kosten(d.c0, d.kc, s);
          var jetztT = d.zeig(s, S), dann = ist ? '' : (d.plus ? d.plus(s, S) : d.zeig(s + 1, S));
          h += '<button type="button" class="fb-up ' + (ist ? 'fb-max' : S.muenzen >= c ? 'fb-kann' : '') + '" data-a="kaufLaden" data-v="' + d.id + '"><span class="fb-usym">' + d.sym + '</span><span class="fb-ut"><b>' + esc(d.name) + '<small>Nivel ' + s + '</small></b><span>' + esc(jetztT) + (ist ? '' : ' → <em>' + esc(dann) + '</em>') + '</span><i>' + esc(d.text) + '</i></span><span class="fb-preis">' + (ist ? '✓ Al máximo' : '☀ ' + fmt(c)) + '</span></button>';
        });
      } else if (panelArt === 'lager') {
        h += '<p style="text-align:center">Aquí guardas plantas y sobres de semillas cuando la ventana está llena.<br><span class="fb-klein">Para guardar: arrastra abajo a “📦 Al almacén”. Para sacar: toca aquí.</span></p><div class="fb-lgrid">';
        for (var li = 0; li < S.lagerMax; li++) {
          var it = S.lager[li];
          h += '<div class="fb-ls' + (it ? ' fb-voll' : '') + '"' + (it ? ' data-a="auslagern" data-i="' + li + '"' : '') + '>' + (it ? itemHTML(it) : '') + '</div>';
        }
        h += '</div>';
      } else if (panelArt === 'aufgaben') {
        sichereTag(S, jetzt());
        var l = aufgabeLohn(S);
        h += '<p style="text-align:center">Cada día, tres tareas nuevas. Si completas las tres, te llevas dos 🎀 sorpresas extra.</p>';
        S.tag.a.forEach(function (q, i) {
          h += '<button type="button" class="fb-q' + (q.fertig ? ' fb-fertig' : '') + '" data-a="abholen" data-i="' + i + '"><b>' + (q.ab ? '✅ ' : q.fertig ? '🎉 ' : '') + esc(aufgabeText(q)) + '</b><div class="fb-qbar"><i style="width:' + (q.stand / q.ziel * 100) + '%"></i><span>' + q.stand + ' / ' + q.ziel + '</span></div><div class="fb-qlohn">' + (q.ab ? 'Recogido ✓' : (q.fertig ? '👉 Toca para recoger: ' : 'Premio: ') + '☀ ' + fmt(l.m) + ' · ⭐ ' + l.xp) + '</div></button>';
        });
        h += '<p class="fb-klein" style="text-align:center">🌼 Días de jardín: <b>' + S.gartentage + '</b>: días en que completaste las tres. Perder un día no cuesta nada.</p>';
      }
      R_.panel.innerHTML = '<div class="fb-pkopf"><h3>' + titel + '</h3><button type="button" class="fb-k" data-a="pzu">✓ Atrás</button></div><div class="fb-pinhalt">' + h + '</div>';
      var neu = R_.panel.querySelector('.fb-pinhalt'); if (neu) neu.scrollTop = sp;
    }

    // ── Bedienung: Knöpfe ──
    function klick(e) {
      var el = e.target.closest ? e.target.closest('[data-a]') : null;
      if (!el || !wurzel.contains(el)) return;
      var a = el.getAttribute('data-a'), i = +el.getAttribute('data-i'), vv = el.getAttribute('data-v');
      ruheT = 0;
      switch (a) {
        case 'mehr': ton('tipp'); zeigeMehr(); break;
        case 'ovzu': schliesseOv(); if (S.tut === 0 && !S.willkommen) { S.willkommen = true; } zeigeTipp(); speichernBald(); break;
        case 'hilfe': zeigeHilfe(); break;
        case 'heim': schliesseOv(); speichern(); if (!zumStart() && opts.heim) opts.heim(); break;
        case 'ton': S.einst.ton = vv === '1'; speichernBald(); zeigeMehr(); break;
        case 'hilfeAn': S.einst.hilfe = vv === '1'; speichernBald(); zeigeMehr(); break;
        case 'album': case 'laden': case 'lager': case 'aufgaben':
          ton('tipp');
          if (a === 'album' && wahl >= 0 && S.feld[wahl] && S.feld[wahl].k === 'p') ptab = S.feld[wahl].f;
          oeffnePanel(a); break;
        case 'pzu': schliessePanel(); break;
        case 'ptab': ptab = vv; renderPanel(); break;
        case 'kaufGen': if (kaufGen(S, vv)) { ton('kauf'); banner('✓ ' + esc(FAMI[vv].name) + '​ · sobre de semillas mejorado', 1.8); ui(); renderPanel(); speichernBald(); } else if ((S.gen[vv] || 0) < GEN_MAX) { ton('nein'); banner('Junta ☀ ' + fmt(genKosten(S, vv) - S.muenzen) + ' más', 1.8); } break;
        case 'kaufLaden': if (kaufLaden(S, vv)) { ton('kauf'); banner('✓ ¡Comprado!', 1.6); ui(); renderPanel(); speichernBald(); } else { var d = LADEN.filter(function (x) { return x.id === vv; })[0]; if (S.kaeufe[vv] < d.max) { ton('nein'); banner('Junta ☀ ' + fmt(kosten(d.c0, d.kc, S.kaeufe[vv]) - S.muenzen) + ' más', 1.8); } } break;
        case 'auslagern': { var z = auslagern(S, i); if (z < 0) { ton('nein'); banner('No hay espacio libre en la ventana.', 2); } else { ton('spawn'); renderPanel(); ui(); speichernBald(); } break; }
        case 'abholen': { var l = abholenTag(S, i, ev); if (l) { ton('liefer'); banner('📋 +☀ ' + fmt(l.m) + ' · ⭐ ' + l.xp + (l.bonus ? ' · 🎉 ¡Las tres listas: 2 sorpresas!' : ''), 3); verarbeite(); renderPanel(); } else if (S.tag && S.tag.a[i] && !S.tag.a[i].fertig) banner('Aún no está: ¡sigue así! 🌱', 1.8); break; }
        case 'liefern': {
          if (e.target.closest('[data-a="tausch"]')) break;
          var o = S.best[i];
          if (liefern(S, i, R, ev, jetzt())) { if (S.tut === 2) S.tut = 3; verarbeite(); zeigeTipp(); }
          else if (o) {
            ton('nein'); schuettel(el);
            var fehlt = o.w.filter(function (w) { return findeFuer(S, w, {}) < 0; }).map(function (w) { return emo(w.f, w.t) + ' ' + esc(name(w.f, w.t)) + ' (fase ' + w.t + ')'; });
            banner('Aún falta: ' + fehlt.join(' y '), 2.6);
          }
          break;
        }
        case 'tausch': tauscheBestellung(S, i, R, jetzt()); ton('tipp'); ui(); speichernBald(); break;
        case 'einlagern': if (wahl >= 0) { if (einlagern(S, wahl)) { ton('spawn'); banner('📦 Guardado en el almacén', 1.6); wahl = -1; ui(); speichernBald(); } else { ton('nein'); banner('El 📦 almacén está lleno (' + S.lagerMax + ' espacios). Consigue más en el Vivero.', 2.6); } } break;
        case 'kompost': if (wahl >= 0) machKompost(wahl); break;
        case 'abwahl': wahl = -1; ui(); break;
        case 'rueck': if (letzteRueck && !S.feld[letzteRueck.i] && S.muenzen >= letzteRueck.n) { S.feld[letzteRueck.i] = letzteRueck.it; S.muenzen -= letzteRueck.n; letzteRueck = null; bannerT = 0.01; ui(); speichernBald(); } break;
      }
    }
    function machKompost(i) {
      var r = kompost(S, i); if (!r) return;
      letzteRueck = r; wahl = -1; ton('spawn');
      banner('♻️ Al compost: +☀ ' + fmt(r.n) + '<button type="button" data-a="rueck">↩ Deshacer</button>', 5);
      ui(); speichernBald();
    }
    wurzel.addEventListener('click', klick);
    R_.ov.addEventListener('click', function (e) { if (e.target === R_.ov && ovArt !== 'willkommen') schliesseOv(); });
    wurzel.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    // ── Bedienung: Ziehen und Tippen auf der Fensterbank ──
    var zug = null;
    function zelleBei(x, y) {
      var el = document.elementFromPoint(x, y);
      if (!el || !wurzel.contains(el)) return { i: -1 };
      var z = el.closest('[data-z]'); if (z) return { i: +z.getAttribute('data-z') };
      var d = el.closest('[data-drop]'); if (d) return { i: -1, drop: d.getAttribute('data-drop'), el: d };
      return { i: -1 };
    }
    function runter(e) {
      if (e.button > 0 || zug) return;
      var z = e.target.closest('[data-z]'); if (!z) return;
      var i = +z.getAttribute('data-z');
      if (!istOffen(S, i)) { banner('🔒 El nivel de jardinero ' + stufeFuerZelle(i) + ' abre este espacio.', 2); return; }
      ruheT = 0; stopHinweis();
      if (!S.feld[i]) { if (wahl >= 0) { wahl = -1; ui(); } return; }
      zug = { i: i, x: e.clientX, y: e.clientY, id: e.pointerId, los: false, geist: null, ziel: null };
      try { R_.gitter.setPointerCapture(e.pointerId); } catch (x) {}
    }
    function bewegt(e) {
      if (!zug || e.pointerId !== zug.id) return;
      var dx = e.clientX - zug.x, dy = e.clientY - zug.y;
      if (!zug.los && dx * dx + dy * dy > 100) {
        zug.los = true;
        var it = S.feld[zug.i]; if (!it) { zug = null; return; }
        var g = document.createElement('div'), zz = zellen[zug.i].getBoundingClientRect();
        g.className = 'fb-geist'; g.style.width = zz.width + 'px'; g.style.height = zz.height + 'px';
        g.innerHTML = itemHTML(it); wurzel.appendChild(g); zug.geist = g;
        zellen[zug.i].classList.add('fb-weg'); wurzel.classList.add('fb-ziehen');
        wahl = -1; renderInfo();
      }
      if (zug.los) {
        zug.geist.style.left = e.clientX + 'px'; zug.geist.style.top = e.clientY + 'px';
        var t = zelleBei(e.clientX, e.clientY), key = t.i >= 0 ? 'z' + t.i : (t.drop || '');
        if (key !== zug.zielKey) {
          if (zug.zielEl) zug.zielEl.classList.remove('fb-ziel', 'fb-zielx');
          zug.zielKey = key; zug.zielEl = null;
          if (t.i >= 0 && t.i !== zug.i && istOffen(S, t.i)) { zug.zielEl = zellen[t.i]; zug.zielEl.classList.add(passt(S.feld[zug.i], S.feld[t.i]) ? 'fb-ziel' : 'fb-zielx'); }
          else if (t.drop) { zug.zielEl = t.el; t.el.classList.add('fb-ziel'); }
        }
      }
    }
    function hoch(e) {
      if (!zug || e.pointerId !== zug.id) return;
      var z = zug; zug = null;
      try { R_.gitter.releasePointerCapture(e.pointerId); } catch (x) {}
      var t = z.los ? zelleBei(e.clientX, e.clientY) : null;   // erst nachsehen, wohin – dann die Ablage-Felder ausblenden
      if (z.geist) z.geist.remove();
      if (z.zielEl) z.zielEl.classList.remove('fb-ziel', 'fb-zielx');
      zellen[z.i].classList.remove('fb-weg'); wurzel.classList.remove('fb-ziehen');
      if (!z.los) { tippe(z.i); return; }
      if (t.drop === 'lager') { if (einlagern(S, z.i)) { ton('spawn'); banner('📦 Guardado en el almacén', 1.6); } else { ton('nein'); banner('El 📦 almacén está lleno (' + S.lagerMax + ' espacios). Consigue más en el 🧰 Vivero.', 2.4); } ui(); speichernBald(); return; }
      if (t.drop === 'kompost') { if (S.feld[z.i] && S.feld[z.i].k === 'p') machKompost(z.i); else { ton('nein'); banner(S.feld[z.i] && S.feld[z.i].k === 'gen' ? 'Los sobres de semillas no van al compost: mejor guárdalos en el 📦 almacén.' : '¡Primero toca las sorpresas para abrirlas!', 2.4); } return; }
      if (t.i < 0) return;
      if (!istOffen(S, t.i)) { ton('nein'); banner('🔒 Este espacio aún está cubierto de maleza.', 1.8); return; }
      var r = bewege(S, z.i, t.i, R, ev);
      if (r === 'merge') { if (S.tut === 0) { var p = findePaar(S); if (!p) S.tut = 1; } }
      else if (r === 'zug' || r === 'tausch') ton('tipp');
      verarbeite(); zeigeTipp();
    }
    function tippe(i) {
      var it = S.feld[i];
      if (!it) return;
      if (it.k === 'gen') {
        var z = spawn(S, i, R, ev, jetzt());
        if (z >= 0 && S.tut === 1 && S.stat.spawns >= 3) S.tut = 2;
        wahl = -1; verarbeite(); zeigeTipp(); return;
      }
      if (it.k === 'geschenk') { oeffne(S, i, R, ev, jetzt()); wahl = -1; verarbeite(); return; }
      wahl = wahl === i ? -1 : i; ton('tipp'); ui();
    }
    R_.gitter.addEventListener('pointerdown', runter);
    R_.gitter.addEventListener('pointermove', bewegt);
    R_.gitter.addEventListener('pointerup', hoch);
    R_.gitter.addEventListener('pointercancel', function (e) { if (zug && zug.geist) zug.geist.remove(); if (zug) { zellen[zug.i].classList.remove('fb-weg'); wurzel.classList.remove('fb-ziehen'); if (zug.zielEl) zug.zielEl.classList.remove('fb-ziel', 'fb-zielx'); } zug = null; });

    // ── Erste Schritte + Hilfe-Hinweis ──
    function zeigeTipp() {
      var t = '';
      if (S.tut === 0 && findePaar(S)) t = '👉 ¡Arrastra dos plantas iguales una sobre otra!';
      else if (S.tut === 0) S.tut = 1;
      if (S.tut === 1) t = '👉 Toca un sobre de semillas y saldrá una semilla nueva.';
      if (S.tut === 2) t = S.best.some(function (o) { return lieferbar(S, o); }) ? '👉 Arriba brilla un pedido en verde: ¡tócalo!' : '👉 Cultiva lo que piden arriba y brillará en verde.';
      R_.tipp.hidden = !t; R_.tipp.textContent = t;
      if (S.tut === 0) { var p = findePaar(S); if (p) zeigeHinweis(p); }
    }
    function zeigeHinweis(p) { stopHinweis(); hinweis = p; zellen[p[0]].classList.add('fb-wackel'); zellen[p[1]].classList.add('fb-wackel'); }
    function stopHinweis() { if (hinweis) { zellen[hinweis[0]].classList.remove('fb-wackel'); zellen[hinweis[1]].classList.remove('fb-wackel'); hinweis = null; } }

    // ── Zeit ──
    var letztT = 0, raf = 0, sekT = 0, warWeg = false, autoT = 0, akkuT = 0;
    function frame(ms) {
      raf = requestAnimationFrame(frame);
      // Steckt das Spiel gerade nicht in der Seite (z. B. anderer Bereich in einer App), ruht es – beim Zurückkommen gibt es den Ertrag der Zwischenzeit
      if (!wurzel.isConnected) { if (!warWeg) { warWeg = true; speichern(); } letztT = 0; return; }
      if (warWeg) { warWeg = false; sichtbar(); passe(); }
      if (document.hidden) { letztT = 0; return; }
      // Akku-Schonung (12.12.2026): hier laufen nur Uhren (alle Viertelsekunde) – 10 Weckrufe pro Sekunde reichen dafür völlig
      if (akkuT && ms - akkuT < 96) return;
      akkuT = ms;
      var dt = letztT ? Math.min(1, (ms - letztT) / 1000) : 0; letztT = ms;
      if (!dt) return;
      autoT += dt; if (autoT > 30) { autoT = 0; speichern(); }
      if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) R_.banner.classList.remove('fb-zeig'); }
      if (speicherT > 0) { speicherT -= dt; if (speicherT <= 0) speichern(); }
      sekT += dt;
      if (sekT >= 0.25) {
        var d = jetzt(), sdt = sekT; sekT = 0;
        tick(S, sdt, R, ev, d);
        if (ev.length) verarbeite();
        renderKopf();
        ruheT += sdt;
        if (S.einst.hilfe && S.tut >= 3 && ruheT > 8 && !hinweis && !zug && !ovArt && !panelArt) { var p = findePaar(S); if (p) zeigeHinweis(p); }
        uhrT += sdt;
        if (uhrT > 20) { uhrT = 0; renderHimmel(); pruefeFeste(S, d, ev); sichereTag(S, d); if (ev.length) verarbeite(); renderFeld(); renderBest(); }
      }
    }
    var uhrT = 0;
    function offlineErtrag() {
      var weg = (Date.now() - (S.zuletzt || Date.now())) / 1000;
      if (weg < 90) return;
      var n = einkommen(S) * Math.min(weg, BAL.offMax) * BAL.offline;
      S.muenzen += n;
      var gesch = weg > 3600 && setzeGeschenk(S) >= 0;
      if (n >= 1 || gesch) {
        var std = weg / 3600;
        oeffneOv('info', '<h2>🌤️ ¡Qué bien que vuelvas!</h2><p>Mientras no estabas' + (std >= 1 ? ' (' + (std < 24 ? Math.round(std) + ' h' : Math.round(std / 24) + ' días') + ')' : '') + ', tus plantas juntaron sol:</p><div class="fb-riesig" style="font-size:46px">☀️ +' + fmt(n) + '</div>' +
          (gesch ? '<p>🐕 ' + (hundName ? esc(hundName) : 'El perro') + ' también vino y te dejó una 🎀 sorpresa.</p>' : '') +
          (weg > BAL.offMax ? '<p class="fb-klein">(Se acumula sol hasta 8 horas.)</p>' : '') + '<button type="button" class="fb-gross" data-a="ovzu">Seguir cultivando</button>');
      }
      S.zuletzt = Date.now();
    }
    function sichtbar() {
      if (document.hidden) { speichern(); return; }
      offlineErtrag(); pruefeFeste(S, jetzt(), ev); sichereTag(S, jetzt()); if (ev.length) verarbeite(); renderHimmel(); ui();
    }
    document.addEventListener('visibilitychange', sichtbar);
    window.addEventListener('pagehide', speichern);

    // ── Startbildschirm (12.12.2026): gemeinsamer Baukasten im Fensterbank-Look ──
    var startBild = null;
    var BLUME_SVG = '<svg viewBox="0 0 120 146" aria-hidden="true">' +
      '<path d="M60 70c-2 18 2 30 0 44" fill="none" stroke="#2f8f3a" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M59 96c-14-2-26-10-30-22 13-1 25 6 30 22z" fill="#5cc77f" stroke="#1f6b30" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M61 88c12-3 22-12 25-23-12 0-22 8-25 23z" fill="#6fd68a" stroke="#1f6b30" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<g fill="#ffd23f" stroke="#b5730c" stroke-width="2.4">' +
        [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(function (w) { return '<ellipse cx="60" cy="22" rx="8.5" ry="15" transform="rotate(' + w + ' 60 46)"/>'; }).join('') +
      '</g>' +
      '<circle cx="60" cy="46" r="17" fill="#8a4b1e" stroke="#4a2410" stroke-width="2.6"/>' +
      '<g fill="#6b3512" opacity=".6"><circle cx="52" cy="38" r="1.6"/><circle cx="68" cy="38" r="1.6"/><circle cx="60" cy="34" r="1.6"/></g>' +
      '<ellipse cx="54" cy="45" rx="2.8" ry="3.6" fill="#1d0e05"/><ellipse cx="66" cy="45" rx="2.8" ry="3.6" fill="#1d0e05"/>' +
      '<circle cx="55" cy="43.6" r="1" fill="#fff"/><circle cx="67" cy="43.6" r="1" fill="#fff"/>' +
      '<ellipse cx="49" cy="51" rx="3.4" ry="2" fill="#ff8b6b" opacity=".8"/><ellipse cx="71" cy="51" rx="3.4" ry="2" fill="#ff8b6b" opacity=".8"/>' +
      '<path d="M55 52c3 3.6 7 3.6 10 0" fill="none" stroke="#1d0e05" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M30 112h60l-7 28c-.5 2-2.2 3.4-4.3 3.4H41.3c-2.1 0-3.8-1.4-4.3-3.4z" fill="#d9774a" stroke="#6b2f17" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M36 124h48" stroke="#c2623a" stroke-width="3" stroke-linecap="round"/>' +
      '<rect x="25" y="104" width="70" height="13" rx="4.5" fill="#ec9466" stroke="#6b2f17" stroke-width="3"/>' +
      '<path d="M30 107h58" stroke="#ffc09a" stroke-width="2" stroke-linecap="round"/>' +
      '</svg>';
    function startKacheln() {
      if (!S.willkommen) return [];
      var c = albumZahl(S);
      return [
        { sym: '📖', text: 'Álbum', unter: c.n + ' descubiertas', fn: function () { oeffnePanel('album'); }, farbe: ['#ffe3ec', '#e8608a', '#a83a5c'], titel: 'Todas las plantas que ya cultivaste' },
        { sym: '🧰', text: 'Vivero', unter: 'mejores semillas', fn: function () { oeffnePanel('laden'); }, farbe: ['#e3f1ff', '#4a8ee0', '#2a5ea8'], titel: 'Mejorar sobres de semillas' },
        { sym: '📋', text: 'Tareas', unter: 'para hoy', fn: function () { oeffnePanel('aufgaben'); }, farbe: ['#fff4d6', '#f0a51f', '#b5730c'], titel: 'Tareas del día' },
        { sym: '❓', text: 'Cómo se juega', unter: 'en pocas palabras', fn: function () { zeigeHilfe(); }, farbe: ['#e6f8df', '#45b04a', '#2a7a2e'], titel: 'Reglas del juego' }
      ];
    }
    function zeigeStartbild() {
      if (!window.SpielStartbild || opts.ohneStartbild || startBild) return;
      var o = ortFuer(S.lvl);
      startBild = window.SpielStartbild.zeige(wurzel, {
        hintergrund: 'voll', z: 30, klasse: 'sb-fenster', css: START_CSS,
        welt: { a: '#5cc77f', b: '#1f5a2c', c: '#fff3b0', h: '#c8f7a8', g: ['#ffe680', '#ffa41b'], l: ['#ffcf5a', '#f59a1f', '#b5600c'] },
        titel: 'Jardín de|Ventana'.split('|').filter(Boolean), titelGroesse: [58],
        figurHtml: BLUME_SVG, deko: ['🦋', '☁️', '🐝', '☁️', '🌸', '🦋'], dekoZahl: 6,
        unter: hundName ? 'Cultiva tus plantas: ' + hundName + ' 🐕 te desentierra sorpresas.' : 'Junta dos plantas iguales: ¿qué crecerá al final?',
        pillen: [{ sym: '☀️', wert: fmt(S.muenzen), titel: 'Monedas de sol' }, { sym: '⭐', wert: 'Nivel ' + S.lvl, titel: 'Tu nivel de jardinero' }],
        heim: opts.heim ? function () { speichern(); opts.heim(); } : null,
        haupt: { text: 'Jugar', unter: o[1] + ' ' + o[2] + ' · Nivel de jardinero ' + S.lvl },
        kacheln: startKacheln(),
        beimZu: function () { startBild = null; passe(); ui(); }
      });
    }
    /* 12.12.: Zurück und 🏠 im Spiel führen zum Startbildschirm – dort weiterspielen oder etwas anderes wählen (sein Wunsch) */
    function startDa() { return !!window.SpielStartbild && !(opts && opts.ohneStartbild); }
    function zumStart() {
      if (zerstoert || startBild || !startDa()) return false;
      if (panelArt) schliessePanel();
      wahl = -1; speichern(); zeigeStartbild(); return !!startBild;
    }
    var START_CSS = '' +
      /* Blick aus dem Fenster: Himmel, weißer Fensterrahmen mit Sprossen, Gardinen; unten die Holz-Fensterbank */
      '.sb-fenster .sb-grund{background:linear-gradient(#6fc0f2 0%,#a9dcfa 40%,#ffe9bf 78%,#ffd79a 100%)}' +
      '.sb-fenster .sb-grund::after{background:linear-gradient(#fffdf8,#ece3d2) 50% 0/14px 100% no-repeat,linear-gradient(#fffdf8,#ece3d2) 0 34%/100% 14px no-repeat;box-shadow:inset 0 0 0 12px #fffdf8,inset 0 0 0 14px #d8cdb8,inset 6px 6px 18px 14px rgba(0,0,0,.08)}' +
      '.sb-fenster .sb-deko::before,.sb-fenster .sb-deko::after{content:"";position:absolute;top:0;width:19%;height:70%;' +
        'background:linear-gradient(90deg,rgba(214,64,74,.5) 50%,rgba(214,64,74,0) 0) 0 0/18px 18px,linear-gradient(rgba(214,64,74,.5) 50%,rgba(214,64,74,0) 0) 0 0/18px 18px,#fff7f2;' +
        'filter:drop-shadow(0 4px 6px rgba(0,0,0,.2))}' +
      '.sb-fenster .sb-deko::before{left:0;clip-path:polygon(0 0,100% 0,96% 12%,48% 52%,72% 100%,0 100%)}' +
      '.sb-fenster .sb-deko::after{right:0;clip-path:polygon(0 0,100% 0,100% 100%,28% 100%,52% 52%,4% 12%)}' +
      '.sb-quer.sb-fenster .sb-deko::before,.sb-quer.sb-fenster .sb-deko::after{width:11%}' +
      '.sb-fenster .sb-deko i{opacity:.75}' +
      '.sb-fenster .sb-unten{z-index:1}' +
      '.sb-fenster .sb-unten::before{content:"";position:absolute;z-index:-1;left:-100vw;right:-100vw;top:-24px;bottom:-200px;background:linear-gradient(#e0a466 0,#c98b4f 12px,#9a6432 16px,#7a4a22 22px,rgba(0,0,0,.18) 22px,rgba(0,0,0,0) 34px),#f4e6cc;box-shadow:0 -3px 0 #f0c08a}' +
      '.sb-quer.sb-fenster .sb-unten::before{display:none}' +
      '.sb-fenster .sb-heim,.sb-fenster .sb-pille{background:rgba(255,255,255,.82);color:#2b4a24;border-color:rgba(31,90,44,.25)}' +
      '.sb-fenster .sb-pille b{color:#d27a00;text-shadow:none}' +
      '.sb-fenster .sb-unter{background:rgba(255,255,255,.78);color:#2b4a24}' +
      /* Samentüten: Papier, gezackter Rand oben in der Sortenfarbe */
      '.sb-fenster .sb-kachel{background:linear-gradient(135deg,var(--k2) 25%,rgba(0,0,0,0) 25%) -7px 0/14px 14px repeat-x,linear-gradient(225deg,var(--k2) 25%,rgba(0,0,0,0) 25%) -7px 0/14px 14px repeat-x,linear-gradient(var(--k2) 0 7px,var(--k1) 7px);' +
        'color:#3a2a18;border-radius:6px 6px 12px 12px;box-shadow:0 4px 0 rgba(90,60,30,.35),0 8px 14px rgba(0,0,0,.2);padding-top:12px}' +
      '.sb-fenster .sb-kachel:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(90,60,30,.35)}' +
      '.sb-fenster .sb-kachel::before{content:none}' +
      '.sb-fenster .sb-ks{background:#fff;border:2px solid var(--k2);border-radius:50%}' +
      '.sb-fenster .sb-kt b{color:var(--k3);text-shadow:none}' +
      '.sb-fenster .sb-kt small{color:#6b5a44;text-shadow:none}' +
      '.sb-fenster .sb-figur svg{width:120px;height:146px}' +
      '.sb-fenster .sb-maskott{height:150px}' +
      '.sb-kurz.sb-fenster .sb-figur svg{width:92px;height:112px}' +
      '.sb-kurz.sb-fenster .sb-maskott{height:116px}' +
      '.sb-quer.sb-fenster .sb-figur svg{width:66px;height:80px}' +
      '.sb-quer.sb-fenster .sb-maskott{height:86px}';

    // ── Los geht's ──
    sichereBestellungen(S, R, jetzt()); sichereTag(S, jetzt());
    passe(); renderHimmel();
    pruefeFeste(S, jetzt(), ev);
    if (!S.willkommen) zeigeWillkommen(); else offlineErtrag();
    var festEv = ev.filter(function (e) { return e.art === 'fest'; }); ev = ev.filter(function (e) { return e.art !== 'fest'; });
    ui(); zeigeTipp();
    if (festEv.length && S.willkommen) setTimeout(function () { if (!ovArt) zeigeFest(festEv[0].f); }, 500);
    else if (festEv.length) S.eventDa[festEv[0].f] = null;   // nach dem Willkommen nochmal ankündigen
    speichern();
    zeigeStartbild();
    raf = requestAnimationFrame(frame);

    return {
      destroy: function () { if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); } zerstoert = true; cancelAnimationFrame(raf); speichern(); if (ro) ro.disconnect(); document.removeEventListener('visibilitychange', sichtbar); window.removeEventListener('pagehide', speichern); wurzel.remove(); },
      zumStart: zumStart,
      back: function () {
        if (startBild) { speichern(); return false; }   /* Startbildschirm: die Seite darf gehen */
        if (ovArt && ovArt !== 'willkommen') { schliesseOv(); return true; }
        if (panelArt) { schliessePanel(); return true; }
        if (wahl >= 0) { wahl = -1; ui(); return true; }
        return zumStart();
      },
      _test: {
        S: function () { return S; }, ui: ui, ziehe: function (i, j) { var r = bewege(S, i, j, R, ev); verarbeite(); return r; },
        tippe: function (i) { tippe(i); }, liefere: function (i) { var r = liefern(S, i, R, ev, jetzt()); verarbeite(); return r; },
        muenzen: function (n) { S.muenzen += n; ui(); }, xp: function (n) { addXP(S, n, ev); verarbeite(); },
        uhr: function (h) { var d = new Date(); d.setHours(h, 0, 0, 0); testUhr = h == null ? null : d.getTime(); renderHimmel(); ui(); },
        fest: function (id) { eventTest = id || null; pruefeFeste(S, jetzt(), ev); verarbeite(); }, panel: oeffnePanel, mehr: zeigeMehr, hilfe: zeigeHilfe,
        tick: function (sek) { for (var k = 0; k < sek * 4; k++) tick(S, 0.25, R, ev, jetzt()); verarbeite(); }, weg: function (sek) { S.zuletzt = Date.now() - sek * 1000; offlineErtrag(); ui(); },
        bot: function (n) { for (var k = 0; k < n; k++) { botZug(S, R, ev, jetzt()); tick(S, 1.3, R, ev, jetzt()); botKauf(S); } verarbeite(); }
      }
    };
  }

  window.Fensterbank = { start: start, _sim: simuliere, _BAL: BAL, _FAM: FAM, _intern: { neuS: neuS, merge: merge, spawn: spawn, liefern: liefern, brauchtXP: brauchtXP, maxT: maxT, einkommen: einkommen } };
})();
