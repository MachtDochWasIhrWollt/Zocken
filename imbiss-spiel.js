/* Imbiss-Meile – ein eigenes Aufbauspiel.
   Eine Bude nach der anderen: Gäste kommen von selbst, das Team kocht und kassiert. Man macht die Gerichte besser,
   stellt Leute ein, erledigt Aufgaben und eröffnet die nächste Bude. Das Team arbeitet weiter, wenn das Spiel zu ist.
   Keine Werbung, kein Laden, nichts zu kaufen.  Start: window.ImbissMeile.start(platz, { speicher, heim, onNext }) */
(function () {
'use strict';

var VW = 640, VH = 400;
var EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';
var SCHRIFT = 'ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif';
var STX = [78, 199, 320, 441, 562];        /* Kochstellen */
var SPOTS = [205, 320, 435];               /* Plätze an der Theke */
var QX = [530, 572, 614, 656];             /* Warteschlange */
var Y_SPOT = 340, Y_WEG = 376, Y_TEAM = 262, Y_GOLD = 395;

/* ================= Die Buden ================= */
var BUDEN = [
  { kurz: 'Pommesbude', name: 'Goldene Fritte', sym: '🍟', mk: ['#d9372b', '#fff4e6'], wand: '#fbe7c2', fliese: '#f3d9a6', theke: '#c0392b', theke2: '#dc5446', holz: '#7a4426',
    g: [['🍟', 'Pommes'], ['🌭', 'Currywurst'], ['🥤', 'Cola'], ['🍔', 'Burger'], ['🍗', 'Hähnchen']] },
  { kurz: 'Döner-Grill', name: 'Sonne', sym: '🥙', mk: ['#e88a1a', '#fff1d0'], wand: '#fde9c9', fliese: '#f2cf96', theke: '#cf6a12', theke2: '#e98a35', holz: '#6b3b1f',
    g: [['🥙', 'Döner'], ['🌯', 'Dürüm'], ['🥗', 'Salatteller'], ['🍢', 'Grillspieß'], ['🍽️', 'Grillplatte']] },
  { kurz: 'Bäckerei', name: 'Morgenrot', sym: '🥨', mk: ['#8a5a36', '#f7ead6'], wand: '#f7ecdc', fliese: '#ead6b8', theke: '#8a5a36', theke2: '#a5764f', holz: '#5a361c',
    g: [['🥨', 'Brezel'], ['🥐', 'Croissant'], ['☕', 'Kaffee'], ['🍞', 'Bauernbrot'], ['🎂', 'Torte']] },
  { kurz: 'Pizzeria', name: 'Bella', sym: '🍕', mk: ['#2f8f46', '#fff8ee', '#d33a2c'], wand: '#fbeedd', fliese: '#f1dcc0', theke: '#2f8f46', theke2: '#47a95d', holz: '#6b4325',
    g: [['🍕', 'Pizza'], ['🍝', 'Spaghetti'], ['🥖', 'Knoblauchbrot'], ['🍷', 'Rotwein'], ['🍨', 'Eisbecher']] },
  { kurz: 'Gasthaus', name: 'Zum Hirsch', sym: '🥩', mk: ['#2e5d3a', '#efe6cf'], wand: '#efe2c6', fliese: '#dcc9a1', theke: '#5b3a22', theke2: '#78512f', holz: '#3f2814',
    g: [['🥔', 'Bratkartoffeln'], ['🍺', 'Bier'], ['🥩', 'Schnitzel'], ['🍖', 'Schweinshaxe'], ['🥧', 'Apfelkuchen']] },
  { kurz: 'Eisdiele', name: 'Venezia', sym: '🍦', mk: ['#f08bb0', '#fff6fa'], wand: '#fff0f5', fliese: '#fbd9e6', theke: '#e0628f', theke2: '#f08fb3', holz: '#9b5a74',
    g: [['🍦', 'Softeis'], ['🍨', 'Eisbecher'], ['🥤', 'Milchshake'], ['🍓', 'Erdbeerbecher'], ['🍰', 'Sahnetorte']] },
  { kurz: 'Fischbude', name: 'Möwe', sym: '🐟', mk: ['#2a6fb5', '#f4f9ff'], wand: '#e8f3fb', fliese: '#cfe4f4', theke: '#2a6fb5', theke2: '#4d8dcf', holz: '#3e4f63',
    g: [['🥪', 'Fischbrötchen'], ['🍤', 'Garnelen'], ['🐟', 'Backfisch'], ['🦀', 'Krabbensalat'], ['🦞', 'Hummer']] },
  { kurz: 'Jahrmarkt', name: 'Zuckerwolke', sym: '🍭', mk: ['#7b3fb0', '#ffd84a'], wand: '#f6ecff', fliese: '#e6d5f7', theke: '#7b3fb0', theke2: '#9761c9', holz: '#4a2a66',
    g: [['🍿', 'Popcorn'], ['🍭', 'Lolli'], ['🍎', 'Liebesapfel'], ['🥜', 'Gebrannte Mandeln'], ['🍫', 'Schokofrüchte']] }
];
var STAEDTE = ['Heimatstadt', 'Hamburg', 'Berlin', 'München', 'Köln', 'Wien', 'Rom', 'Paris', 'London', 'New York', 'Tokio'];
function budeInfo(n) { return BUDEN[n % BUDEN.length]; }
function stadt(n) { var i = Math.floor(n / BUDEN.length); return STAEDTE[i] || ('Stadt ' + (i + 1)); }

/* ================= Zahlen fürs Spiel ================= */
var TIER = [
  { p: 1, t: 2.0, u: 0, c: 4 },
  { p: 8, t: 2.6, u: 120, c: 40 },
  { p: 60, t: 2.2, u: 2500, c: 600 },
  { p: 450, t: 3.0, u: 50000, c: 9000 },
  { p: 3400, t: 3.4, u: 1.2e6, c: 150000 }
];
var PERS = [25, 600, 15000, 400000, 1e7];   /* Kosten für die 2. bis 6. Person */
var MAXPERS = 6, MAXSTUFE = 200, MAXSCHUH = 10, MAXWERB = 10;
var DEKO = [
  { id: 'licht', sym: '💡', name: 'Lichterkette', k: 400, preis: 0.10, kunden: 0, txt: 'Bunte Lämpchen – alles schmeckt besser (+10 % Preis)' },
  { id: 'pflanze', sym: '🌻', name: 'Blumenkübel', k: 4000, preis: 0, kunden: 0.10, txt: 'Lockt mehr Gäste an (+10 % Gäste)' },
  { id: 'tisch', sym: '🍽️', name: 'Stehtische', k: 60000, preis: 0.15, kunden: 0, txt: 'Gäste bleiben gern und gönnen sich mehr (+15 % Preis)' },
  { id: 'musik', sym: '📻', name: 'Musikbox', k: 1.5e6, preis: 0, kunden: 0.15, txt: 'Gute Laune lockt Leute an (+15 % Gäste)' },
  { id: 'schirm', sym: '⛱️', name: 'Sonnenschirm', k: 4e7, preis: 0.20, kunden: 0, txt: 'Ein gemütliches Plätzchen (+20 % Preis)' },
  { id: 'neon', sym: '🌟', name: 'Leuchtschild', k: 1e9, preis: 0.25, kunden: 0.25, txt: 'Man sieht deine Bude schon von Weitem (+25 % Preis und Gäste)' }
];
var LADEN = [
  { id: 'preis', sym: '💶', name: 'Feine Rezepte', max: 30, je: 'Alle Preise +15 %', wert: function (l) { return 'Jetzt: +' + (15 * l) + ' % Preis'; } },
  { id: 'haende', sym: '🧑‍🍳', name: 'Flinke Köche', max: 20, je: 'Kochen geht 10 % schneller', wert: function (l) { return 'Jetzt: +' + (10 * l) + ' % Tempo'; } },
  { id: 'kunden', sym: '🚶', name: 'Stammkundschaft', max: 20, je: '10 % mehr Gäste', wert: function (l) { return 'Jetzt: +' + (10 * l) + ' % Gäste'; } },
  { id: 'nacht', sym: '🌙', name: 'Nachtschicht', max: 10, je: 'Dein Team arbeitet 1 Stunde länger, wenn das Spiel zu ist', wert: function (l) { return 'Jetzt: ' + (2 + l) + ' Stunden'; } },
  { id: 'turbo', sym: '🚀', name: 'Langer Turbo', max: 6, je: 'Jeder Turbo hält 1 Minute länger', wert: function (l) { return 'Jetzt: ' + (4 + l) + ' Minuten'; } },
  { id: 'start', sym: '💰', name: 'Startgeld', max: 8, je: 'Jede neue Bude startet mit Geld in der Kasse', wert: function (l, S) { return l ? 'Jetzt: ' + fmtGeld(startgeld(S, S.bude + 1, l)) + ' in der nächsten Bude' : 'Noch nichts'; } }
];
function ladenKosten(l) { return 2 + 2 * l; }

function F(n) { return Math.pow(5, n); }
var MEILEN = [10, 25, 50, 75, 100, 125, 150, 175, 200];
function meileArt(m) { return (m === 25 || m === 100) ? 'tempo' : 'preis'; }
function meilen(l) { var p = 1, t = 1; for (var i = 0; i < MEILEN.length; i++) if (l >= MEILEN[i]) { if (meileArt(MEILEN[i]) === 'tempo') t *= 2; else p *= 2; } return { p: p, t: t }; }
function naechsteMeile(l) { for (var i = 0; i < MEILEN.length; i++) if (l < MEILEN[i]) return MEILEN[i]; return 0; }
function vorigeMeile(l) { var v = 0; for (var i = 0; i < MEILEN.length; i++) if (l >= MEILEN[i]) v = MEILEN[i]; return v; }
function dekoSumme(S, was) { var s = 0; for (var i = 0; i < DEKO.length; i++) if (S.au.deko[DEKO[i].id]) s += DEKO[i][was]; return s; }
function preis(S, g) { var l = S.g[g]; if (!l) return 0; return F(S.bude) * TIER[g].p * l * meilen(l).p * (1 + 0.15 * S.laden.preis) * (1 + dekoSumme(S, 'preis')); }
/* Wer etwas Größeres bestellt, nimmt die kleineren Sachen dazu (Currywurst mit Pommes …) –
   so bringt jedes neue Gericht immer mehr, und die alten Gerichte zählen bei jeder Bestellung mit */
function bestellwert(S, g) { var s = 0; for (var h = 0; h <= g; h++) s += preis(S, h); return s; }
function kochzeit(S, g) { return TIER[g].t / meilen(S.g[g] || 1).t / (1 + 0.1 * S.laden.haende); }
function lauf(S) { return 150 * (1 + 0.12 * S.au.schuh); }
function weg(g) { var s = 0; for (var j = 0; j < SPOTS.length; j++) s += Math.abs(SPOTS[j] - STX[g]); return s / SPOTS.length; }
function takt(S) { return 2.6 / ((1 + 0.2 * S.au.werbung) * (1 + 0.1 * S.laden.kunden) * (1 + dekoSumme(S, 'kunden'))); }
function rate(S) {   /* Euro pro Sekunde (ohne Turbo) */
  var n = 0, sp = 0, sz = 0, v = lauf(S);
  for (var g = 0; g < 5; g++) if (S.g[g] > 0) { n++; sp += bestellwert(S, g); sz += kochzeit(S, g) + 2 * weg(g) / v + 0.65; }
  if (!n) return 0;
  return Math.min(S.au.pers * n / sz, 1 / takt(S)) * sp / n;
}
function stufeKosten(S, g, l) { return F(S.bude) * TIER[g].c * Math.pow(1.12, l - 1); }
function stufenKosten(S, g, n) { var l = S.g[g]; return F(S.bude) * TIER[g].c * Math.pow(1.12, l - 1) * (Math.pow(1.12, n) - 1) / 0.12; }
function stufenMax(S, g, geld) { var l = S.g[g], a = F(S.bude) * TIER[g].c * Math.pow(1.12, l - 1); var n = Math.floor(Math.log(1 + geld * 0.12 / a) / Math.log(1.12)); return Math.max(0, Math.min(n, MAXSTUFE - l)); }
function startgeld(S, n, l) { l = l === undefined ? S.laden.start : l; return l ? F(n) * 40 * Math.pow(3, l - 1) : 0; }
function turboDauer(S) { return (4 + S.laden.turbo) * 60000; }
function offlineMax(S) { return (2 + S.laden.nacht) * 3600; }

/* Kosten und Wirkung einer einzelnen Sache: g0..g4, pers, schuh, werbung, d:licht …, s:preis … */
function kostenVon(S, k) {
  if (k.charAt(0) === 'g') { var g = +k.charAt(1); return S.g[g] ? stufeKosten(S, g, S.g[g]) : F(S.bude) * TIER[g].u; }
  if (k === 'pers') return F(S.bude) * PERS[S.au.pers - 1];
  if (k === 'schuh') return F(S.bude) * 60 * Math.pow(3.2, S.au.schuh);
  if (k === 'werbung') return F(S.bude) * 80 * Math.pow(3.2, S.au.werbung);
  if (k.indexOf('d:') === 0) { for (var i = 0; i < DEKO.length; i++) if ('d:' + DEKO[i].id === k) return F(S.bude) * DEKO[i].k; }
  if (k.indexOf('s:') === 0) return ladenKosten(S.laden[k.slice(2)]);
  return Infinity;
}
function istVoll(S, k) {
  if (k.charAt(0) === 'g') return S.g[+k.charAt(1)] >= MAXSTUFE;
  if (k === 'pers') return S.au.pers >= MAXPERS;
  if (k === 'schuh') return S.au.schuh >= MAXSCHUH;
  if (k === 'werbung') return S.au.werbung >= MAXWERB;
  if (k.indexOf('d:') === 0) return !!S.au.deko[k.slice(2)];
  if (k.indexOf('s:') === 0) { for (var i = 0; i < LADEN.length; i++) if (LADEN[i].id === k.slice(2)) return S.laden[LADEN[i].id] >= LADEN[i].max; }
  return false;
}
function gesperrt(S, k) {   /* ein Gericht kann man erst freischalten, wenn das davor da ist */
  if (k.charAt(0) === 'g') { var g = +k.charAt(1); return g > 0 && !S.g[g] && !S.g[g - 1]; }
  return false;
}
function anwenden(S, k) {
  if (k.charAt(0) === 'g') { var g = +k.charAt(1); S.g[g] = (S.g[g] || 0) + 1; return; }
  if (k === 'pers') S.au.pers++;
  else if (k === 'schuh') S.au.schuh++;
  else if (k === 'werbung') S.au.werbung++;
  else if (k.indexOf('d:') === 0) S.au.deko[k.slice(2)] = 1;
  else if (k.indexOf('s:') === 0) S.laden[k.slice(2)]++;
}

/* ================= Aufgaben ================= */
function aufgaben(n) {
  var L = [
    { a: 'stufe', g: 0, n: 5, s: 1 }, { a: 'pers', n: 2, s: 1 }, { a: 'frei', g: 1, s: 1 }, { a: 'stufe', g: 0, n: 10, s: 2 },
    { a: 'deko', d: 'licht', s: 1 }, { a: 'stufe', g: 1, n: 10, s: 2 }, { a: 'frei', g: 2, s: 2 }, { a: 'pers', n: 3, s: 2 },
    { a: 'werbung', n: 3, s: 2 }, { a: 'stufe', g: 2, n: 25, s: 2 }, { a: 'frei', g: 3, s: 2 }, { a: 'pers', n: 4, s: 2 },
    { a: 'deko', d: 'tisch', s: 2 }, { a: 'alle', n: 25, bis: 3, s: 3 }, { a: 'frei', g: 4, s: 3 }, { a: 'stufe', g: 4, n: 25, s: 4 }
  ];
  if (n >= 1) L.splice(12, 0, { a: 'schuh', n: 3, s: 2 });
  if (n >= 2) L.push({ a: 'pers', n: 5, s: 3 });
  if (n >= 3) L.push({ a: 'alle', n: 30, bis: 4, s: 5 });
  if (n >= 5) L.push({ a: 'pers', n: 6, s: 3 });
  if (n >= 6) L.push({ a: 'stufe', g: 4, n: 50, s: 6 });
  /* jede Bude ein bisschen anspruchsvoller – aber nie zäh */
  var k = 1 + 0.07 * Math.min(n, 20);
  L.forEach(function (q) {
    if (q.a === 'stufe' || q.a === 'alle') q.n = Math.min(MAXSTUFE, Math.round(q.n * k / 5) * 5 || q.n);
    if (q.a === 'werbung' || q.a === 'schuh') q.n = Math.min(10, q.n + Math.floor(n / 2));
  });
  return L;
}
function aufStand(S, q) {
  var ist = 0, soll = q.n || 1;
  if (q.a === 'stufe') ist = S.g[q.g];
  else if (q.a === 'frei') ist = S.g[q.g] > 0 ? 1 : 0;
  else if (q.a === 'pers') ist = S.au.pers;
  else if (q.a === 'deko') ist = S.au.deko[q.d] ? 1 : 0;
  else if (q.a === 'werbung') ist = S.au.werbung;
  else if (q.a === 'schuh') ist = S.au.schuh;
  else if (q.a === 'alle') { ist = Infinity; for (var g = 0; g <= q.bis; g++) ist = Math.min(ist, S.g[g]); }
  return { ist: Math.min(ist, soll), soll: soll, fertig: ist >= soll };
}
function aufZiel(q) {   /* welche Zeile in der Liste dazu gehört */
  if (q.a === 'stufe' || q.a === 'frei') return 'g' + q.g;
  if (q.a === 'pers') return 'pers';
  if (q.a === 'deko') return 'd:' + q.d;
  if (q.a === 'werbung') return 'werbung';
  if (q.a === 'schuh') return 'schuh';
  if (q.a === 'alle') return 'g0';
  return '';
}
function aufText(S, q) {
  var B = budeInfo(S.bude), d;
  if (q.a === 'stufe') return B.g[q.g][0] + ' ' + B.g[q.g][1] + ' auf Stufe ' + q.n;
  if (q.a === 'frei') return B.g[q.g][0] + ' ' + B.g[q.g][1] + ' ins Angebot nehmen';
  if (q.a === 'pers') return '🧑‍🍳 ' + q.n + ' Leute im Team';
  if (q.a === 'deko') { for (var i = 0; i < DEKO.length; i++) if (DEKO[i].id === q.d) d = DEKO[i]; return d.sym + ' ' + d.name + ' kaufen'; }
  if (q.a === 'werbung') return '📣 Werbung auf Stufe ' + q.n;
  if (q.a === 'schuh') return '👟 Flinke Schuhe Stufe ' + q.n;
  if (q.a === 'alle') return '⭐ Die ersten ' + (q.bis + 1) + ' Gerichte auf Stufe ' + q.n;
  return '';
}
function sichtbareAufgaben(S) { var Q = aufgaben(S.bude), r = []; for (var i = 0; i < Q.length && r.length < 3; i++) if (!S.auf[i]) r.push(i); return r; }
function budeFertig(S) { var Q = aufgaben(S.bude); for (var i = 0; i < Q.length; i++) if (!S.auf[i]) return false; return true; }

/* ================= Spielstand ================= */
function neuerStand() {
  return { v: 1, bude: 0, geld: 10, g: [1, 0, 0, 0, 0], au: { pers: 1, schuh: 0, werbung: 0, deko: {} }, auf: [],
    sterne: 0, sterneGes: 0, laden: { preis: 0, haende: 0, kunden: 0, nacht: 0, turbo: 0, start: 0 },
    turbo: { akkus: 3, bis: 0, naechster: 0 }, verdient: 0, serviert: 0, gesamt: 0, spielzeit: 0,
    ton: true, vib: true, modus: 1, tab: 'g', t: 0, gesehen: {}, geschenk: { tag: '', serie: 0, jahr: 0, advent: {} } };
}
function ergaenzen(S) {
  var N = neuerStand(), k;
  if (!S || typeof S !== 'object') return N;
  for (k in N) if (S[k] === undefined || S[k] === null) S[k] = N[k];
  if (!Array.isArray(S.g) || S.g.length !== 5) S.g = N.g;
  for (k in N.au) if (S.au[k] === undefined) S.au[k] = N.au[k];
  for (k in N.laden) if (typeof S.laden[k] !== 'number') S.laden[k] = 0;
  for (k in N.turbo) if (typeof S.turbo[k] !== 'number') S.turbo[k] = N.turbo[k];
  for (k in N.geschenk) if (S.geschenk[k] === undefined) S.geschenk[k] = N.geschenk[k];
  if (!Array.isArray(S.auf)) S.auf = [];
  if (!(S.geld >= 0)) S.geld = 0;
  if (S.g[0] < 1) S.g[0] = 1;
  return S;
}

/* ================= Zahlen schön schreiben ================= */
var EINH = [[1e33, 'Dezill.'], [1e30, 'Quint.'], [1e27, 'Quadrd.'], [1e24, 'Quadr.'], [1e21, 'Trd.'], [1e18, 'Trill.'], [1e15, 'Brd.'], [1e12, 'Bio.'], [1e9, 'Mrd.'], [1e6, 'Mio.']];
function komma(x, nk) { return x.toFixed(nk).replace('.', ','); }
function tausender(n) { return String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function fmtZahl(x) {
  if (!isFinite(x)) return '∞';
  if (x < 0) x = 0;
  if (x < 1e6) return tausender(x);
  for (var i = 0; i < EINH.length; i++) if (x >= EINH[i][0]) { var v = x / EINH[i][0]; if (v >= 1000 && i === 0) break; return komma(v, v < 10 ? 2 : v < 100 ? 1 : 0) + ' ' + EINH[i][1]; }
  var e = Math.floor(Math.log10(x)); return komma(x / Math.pow(10, e), 2) + '·10^' + e;
}
function fmtGeld(x) { return fmtZahl(x) + ' €'; }
function fmtPreis(x) { return x < 100 ? komma(x, 2) + ' €' : fmtGeld(x); }
function fmtDauer(sek) {
  sek = Math.max(0, Math.round(sek));
  if (sek < 60) return sek + ' Sek.';
  var m = Math.floor(sek / 60), h = Math.floor(m / 60); m = m % 60;
  if (!h) return m + ' Min.';
  if (h >= 48) return Math.floor(h / 24) + ' Tage';
  return h + ' Std.' + (m ? ' ' + m + ' Min.' : '');
}

/* ================= Rechen-Spieler zum Abstimmen (nur Testseite) ================= */
function sim(budenMax, maxStunden, langsam) {
  var S = neuerStand(), t = 0, dt = 2, res = [], tB = 0, kaufT = 0;
  langsam = langsam || 1;   /* 1 = schlauer Spieler, 2 = gemütlich (wartet länger) */
  function kopie(S) { return { bude: S.bude, g: S.g.slice(), au: { pers: S.au.pers, schuh: S.au.schuh, werbung: S.au.werbung, deko: Object.assign({}, S.au.deko) }, laden: S.laden }; }
  var ALLE = ['g0', 'g1', 'g2', 'g3', 'g4', 'pers', 'schuh', 'werbung'].concat(DEKO.map(function (d) { return 'd:' + d.id; }));
  while (S.bude < budenMax && t < maxStunden * 3600) {
    var r = rate(S); S.geld += r * dt; S.verdient += r * dt; t += dt; kaufT += dt;
    var Q = aufgaben(S.bude), i, sicht = sichtbareAufgaben(S), wichtig = {};
    for (i = 0; i < Q.length; i++) if (!S.auf[i] && aufStand(S, Q[i]).fertig && sicht.indexOf(i) >= 0) { S.auf[i] = true; S.sterne += Q[i].s; (S.log = S.log || []).push(i + '@' + Math.round((t - tB) / 60)); }
    sicht.forEach(function (j) { wichtig[aufZiel(Q[j])] = 1; if (Q[j].a === 'alle') for (var g = 0; g <= Q[j].bis; g++) wichtig['g' + g] = 1; });
    /* Sterne: immer das Günstigste */
    for (var z = 0; z < 5; z++) { var bl = null, bk = Infinity; LADEN.forEach(function (L) { if (S.laden[L.id] < L.max && ladenKosten(S.laden[L.id]) < bk) { bk = ladenKosten(S.laden[L.id]); bl = L.id; } }); if (bl && bk <= S.sterne) { S.sterne -= bk; S.laden[bl]++; } else break; }
    if (kaufT >= 6 * langsam) {
      kaufT = 0;
      for (z = 0; z < 80; z++) {
        var best = null, bs = -1, r0 = rate(S), bc = 0;
        ALLE.forEach(function (k) {
          if (istVoll(S, k) || gesperrt(S, k)) return;
          var c = kostenVon(S, k), S2 = kopie(S); anwenden(S2, k); var d = rate(S2) - r0, sc = d / c;
          if (wichtig[k]) sc = Math.max(sc * 3, 1e-9 / c);
          if (sc > bs) { bs = sc; best = k; bc = c; }
        });
        if (best && bc <= S.geld) { S.geld -= bc; anwenden(S, best); } else break;
      }
    }
    if (budeFertig(S)) {
      res.push({ bude: S.bude, minuten: Math.round((t - tB) / 60), rateEnde: fmtGeld(rate(S) * 60) + '/Min', sterne: S.sterne, laden: JSON.stringify(S.laden), log: (S.log || []).join(' '), g: S.g.join(','), au: JSON.stringify(S.au) }); S.log = [];
      tB = t; S.geld = startgeld(S, S.bude + 1); S.bude++; S.g = [1, 0, 0, 0, 0]; S.au = { pers: 1, schuh: 0, werbung: 0, deko: {} }; S.auf = []; S.verdient = 0;
    }
  }
  res.S = S; res.t = t;
  return res;
}

/* ================= Aussehen ================= */
var CSS = '' +
  '.im{position:absolute;inset:0;display:flex;flex-direction:column;background:#efe3cc;color:#4a2f1c;user-select:none;-webkit-user-select:none;overflow:hidden;font-size:17px;-webkit-touch-callout:none;font-family:' + SCHRIFT + '}' +
  '.im button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
  '.im-kopf{flex:none;display:flex;align-items:center;gap:8px;padding:6px 8px;background:#fff8ea;border-bottom:2px solid #dcc4a0}' +
  '.im-k{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:48px;padding:0 13px;border-radius:14px;border:2px solid #b78d5e;background:#fffdf7;font-weight:800;font-size:17px;box-shadow:0 3px 0 #b78d5e;white-space:nowrap}' +
  '.im-k:active{transform:translateY(2px);box-shadow:0 1px 0 #b78d5e}' +
  '.im-k{position:relative}' +
  '.im-k.im-punkt::after{content:"";position:absolute;top:3px;right:3px;width:12px;height:12px;border-radius:50%;background:#d9372b;border:2px solid #fff}' +
  '.im .im-k.im-gold{background:linear-gradient(#ffd56b,#f5ac2f);border-color:#a8661c;box-shadow:0 3px 0 #a8661c;color:#3b2210}' +
  '.im .im-k.im-gruen{background:linear-gradient(#8fd46a,#5aae3c);border-color:#3c7f26;box-shadow:0 3px 0 #3c7f26;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.35)}' +
  '.im-bude{flex:0 1 auto;min-width:0;max-width:34%;display:flex;flex-direction:column;line-height:1.15}' +
  '.im-bude b{font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.im-bude small{font-size:12px;font-weight:700;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.im-geld{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;line-height:1.1}' +
  '.im-gz{font-size:25px;font-weight:900;white-space:nowrap;transition:transform .12s}' +
  '.im-gz.im-hops{transform:scale(1.08)}' +
  '.im-rate{font-size:12px;font-weight:700;opacity:.75;white-space:nowrap}' +
  '.im-rate.im-turbo-an{color:#c0392b;opacity:1}' +
  '.im-sk b{font-size:18px}' +
  '.im-sk.im-hops{animation:imHops .5s}' +
  '@keyframes imHops{40%{transform:scale(1.25)}}' +
  '.im-haupt{flex:1 1 0;min-height:0;display:flex;flex-direction:column}' +
  '.im-quer .im-haupt{flex-direction:row}' +
  '.im-feld{position:relative;flex:none;background:#9fd6f7;overflow:hidden}' +
  '.im-quer .im-feld{flex:1 1 0;min-width:0}' +
  '.im-cv{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:manipulation;cursor:pointer}' +
  '.im-seite{flex:1 1 0;min-height:0;display:flex;flex-direction:column;background:#fff8ea}' +
  '.im-quer .im-seite{flex:none;width:clamp(300px,38%,440px);border-left:2px solid #dcc4a0}' +
  '.im-auf{flex:none;display:flex;gap:8px;padding:7px 8px 8px;border-bottom:2px solid #dcc4a0;align-items:stretch}' +
  '.im .im-turbo{flex:none;width:66px;border-radius:16px;border:2px solid #a8661c;background:linear-gradient(#ffd56b,#f5ac2f);box-shadow:0 3px 0 #a8661c;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:25px;line-height:1;font-weight:900;position:relative;color:#3b2210;padding:0}' +
  '.im-turbo small{font-size:12px;margin-top:3px;white-space:nowrap}' +
  '.im-turbo i{position:absolute;top:-7px;right:-7px;min-width:24px;height:24px;border-radius:12px;background:#d9372b;color:#fff;font-style:normal;font-size:13px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;padding:0 4px;box-sizing:border-box}' +
  '.im .im-turbo.im-an{background:linear-gradient(#ff9a7a,#e0452c);border-color:#8f2414;box-shadow:0 3px 0 #8f2414,0 0 14px rgba(255,120,60,.8);color:#fff;animation:imGlut 1s ease-in-out infinite alternate}' +
  '@keyframes imGlut{to{box-shadow:0 3px 0 #8f2414,0 0 4px rgba(255,120,60,.3)}}' +
  '.im-turbo.im-leer{filter:grayscale(.85);opacity:.6}' +
  '.im-turbo:active{transform:translateY(2px)}' +
  '.im-aufs{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}' +
  '.im-aufkopf{display:flex;align-items:center;gap:7px;font-size:13px;font-weight:800;white-space:nowrap}' +
  '.im-aufkopf span{flex:none}' +
  '.im-aufbalken{flex:1;min-width:30px;height:9px;border-radius:5px;background:#eadbc0;overflow:hidden}' +
  '.im-aufbalken i{display:block;height:100%;width:0;background:linear-gradient(90deg,#f6c445,#ee8a3c);transition:width .4s}' +
  '.im-karten{display:flex;gap:7px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;padding:3px 2px 4px;margin:-3px -2px -4px}' +
  '.im-karten::-webkit-scrollbar{display:none}' +
  '.im-a1{flex:1 0 132px;max-width:190px;min-height:58px;border-radius:13px;border:2px solid #dcc4a0;background:#fff;padding:4px 7px 5px;display:flex;flex-direction:column;justify-content:space-between;gap:3px;text-align:left;font-size:13px;font-weight:700;line-height:1.2;box-shadow:0 2px 0 #dcc4a0}' +
  '.im-a1 em{font-style:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
  '.im-a1 .im-mini{height:7px}' +
  '.im-a1 small{display:flex;justify-content:space-between;font-size:11.5px;font-weight:800;opacity:.75}' +
  '.im-a1.im-ok{border-color:#3c7f26;background:#e6f7da;box-shadow:0 2px 0 #3c7f26;animation:imWink 1.1s ease-in-out infinite}' +
  '.im-a1.im-ok small{opacity:1;color:#2d6a1b}' +
  '@keyframes imWink{50%{transform:translateY(-3px)}}' +
  '.im .im-a1.im-weiter{flex:1 0 220px;max-width:none;align-items:center;justify-content:center;text-align:center;font-size:16px;font-weight:900;background:linear-gradient(#8fd46a,#5aae3c);color:#fff;border-color:#3c7f26;box-shadow:0 3px 0 #3c7f26;text-shadow:0 1px 2px rgba(0,0,0,.35);animation:imWink 1.1s ease-in-out infinite}' +
  '.im-mini{height:6px;border-radius:4px;background:#eadbc0;overflow:hidden}' +
  '.im-mini i{display:block;height:100%;width:0;background:linear-gradient(90deg,#8fd46a,#5aae3c);border-radius:4px;transition:width .3s}' +
  '.im-tabs{flex:none;display:flex;gap:6px;padding:7px 8px 0;background:#fff8ea}' +
  '.im-tab{flex:1;min-width:0;min-height:46px;border-radius:14px 14px 0 0;border:2px solid #dcc4a0;border-bottom:none;background:#f1e3c8;font-weight:800;font-size:16px;white-space:nowrap;padding:0 4px;position:relative}' +
  '.im-tab.im-an{background:#fff;box-shadow:0 2px 0 #fff}' +
  '.im-tab i{position:absolute;top:3px;right:5px;width:11px;height:11px;border-radius:50%;background:#d9372b;border:2px solid #fff;display:none}' +
  '.im-tab.im-punkt i{display:block}' +
  '.im-liste{flex:1 1 0;min-height:0;overflow-y:auto;background:#fff;padding:4px 8px calc(12px + env(safe-area-inset-bottom));overscroll-behavior:contain;border-top:2px solid #dcc4a0;margin-top:-2px}' +
  '.im-modus{display:flex;gap:6px;align-items:center;justify-content:flex-end;font-size:13px;font-weight:800;padding:5px 2px 3px}' +
  '.im-modus button{min-height:36px;min-width:52px;border-radius:12px;border:2px solid #b78d5e;background:#fffdf7;font-weight:800;font-size:14px}' +
  '.im-modus button.im-an{background:#4a2f1c;border-color:#4a2f1c;color:#fff}' +
  '.im-hinweis{font-size:14px;line-height:1.4;padding:8px 4px 4px;opacity:.85}' +
  '.im-zeile{display:flex;align-items:center;gap:9px;padding:7px 2px;border-bottom:1px solid #f0e4cf;border-radius:12px;transition:background .3s}' +
  '.im-zeile.im-blitz{animation:imBlitz 1.6s}' +
  '@keyframes imBlitz{0%,40%{background:#ffe9a6}100%{background:transparent}}' +
  '.im-sym{flex:none;width:50px;height:50px;border-radius:14px;background:#fff3dc;border:2px solid #f0dcb8;display:flex;align-items:center;justify-content:center;font-size:30px;line-height:1}' +
  '.im-zeile.im-zu .im-sym{filter:grayscale(1);opacity:.5}' +
  '.im-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}' +
  '.im-info b{font-size:16.5px;line-height:1.3;overflow-wrap:anywhere}' +
  '.im-info b u{text-decoration:none;font-size:13px;font-weight:800;background:#4a2f1c;color:#fff;border-radius:8px;padding:1px 7px;margin-left:6px;vertical-align:2px;white-space:nowrap;display:inline-block;line-height:1.35}' +
  '.im-eng .im-ms{display:none}' +
  '.im-eng.im-quer .im-seite{width:48%}' +
  '.im-eng .im-modus span{display:none}' +
  '.im-info small{font-size:13px;opacity:.82;line-height:1.25}' +
  '.im-info .im-mini{margin-top:2px}' +
  '.im .im-kauf{flex:none;width:112px;min-height:54px;border-radius:14px;border:2px solid #3c7f26;background:linear-gradient(#8fd46a,#5aae3c);color:#fff;box-shadow:0 3px 0 #3c7f26;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.12;text-shadow:0 1px 2px rgba(0,0,0,.35);padding:2px 5px;position:relative}' +
  '.im-kauf span{font-size:13px;font-weight:800;white-space:nowrap}' +
  '.im-kauf b{font-size:15.5px;font-weight:900;white-space:nowrap}' +
  '.im .im-kauf.im-nein{background:#ece4d6;border-color:#cdbda4;box-shadow:0 3px 0 #cdbda4;color:#8d7c66;text-shadow:none}' +
  '.im .im-kauf.im-fertig{background:#f3fbee;border-color:#b9dca6;box-shadow:none;color:#2d6a1b;text-shadow:none}' +
  '.im .im-kauf.im-stern{border-color:#a8661c;background:linear-gradient(#ffd56b,#f5ac2f);box-shadow:0 3px 0 #a8661c;color:#3b2210;text-shadow:none}' +
  '.im .im-kauf.im-stern.im-nein{background:#ece4d6;border-color:#cdbda4;box-shadow:0 3px 0 #cdbda4;color:#8d7c66}' +
  '.im-kauf:active{transform:translateY(2px);box-shadow:0 1px 0 #3c7f26}' +
  '.im-kauf.im-pop{animation:imPop .25s}' +
  '@keyframes imPop{50%{transform:scale(1.1)}}' +
  '.im-kauf.im-tipp::after{content:"👆";position:absolute;bottom:-26px;right:8px;font-size:30px;animation:imTipp .9s ease-in-out infinite;text-shadow:none;pointer-events:none}' +
  '.im-kauf.im-tipp{box-shadow:0 3px 0 #3c7f26,0 0 0 4px #ffd56b}' +
  '@keyframes imTipp{50%{transform:translateY(-8px)}}' +
  '.im-feld .im-toast{position:absolute;left:50%;top:10px;transform:translate(-50%,-30px);opacity:0;max-width:92%;background:rgba(74,47,28,.93);color:#fff;font-weight:800;font-size:15px;line-height:1.3;padding:8px 14px;border-radius:14px;text-align:center;transition:transform .25s,opacity .25s;pointer-events:none;z-index:3}' +
  '.im-feld .im-toast.im-an{transform:translate(-50%,0);opacity:1}' +
  '.im-imstart .im-kopf,.im-imstart .im-seite,.im-imstart .im-toast{display:none!important}' +
  '.im-imstart .im-feld{flex:none;height:64%;min-width:0}' +
  '.im-imstart.im-quer .im-feld{flex:1 1 0;height:auto}' +
  '.im-ov{position:absolute;inset:0;z-index:20;background:rgba(62,40,22,.55);overflow-y:auto;padding:14px 10px 40px;-webkit-overflow-scrolling:touch}' +
  '.im-karte{max-width:520px;margin:0 auto;background:#fffaf0;border-radius:22px;border:3px solid #b78d5e;box-shadow:0 10px 30px rgba(0,0,0,.35);padding:16px 16px 18px;animation:imRein .3s}' +
  '@keyframes imRein{from{transform:translateY(20px) scale(.96);opacity:0}}' +
  '.im-karte h2{margin:2px 0 10px;font-size:25px;text-align:center;line-height:1.2}' +
  '.im-gross-sym{font-size:64px;text-align:center;line-height:1.1}' +
  '.im-leg{font-size:17px;line-height:1.45;margin:8px 2px}' +
  '.im-leg b{font-weight:900}' +
  '.im-reihe{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:14px 0 0}' +
  '.im-k.im-zwei{flex-direction:column;gap:0}' +
  '.im-k.im-zwei small{font-size:13px;font-weight:800;opacity:.85}' +
  '.im-reihe .im-k{flex:1 1 200px;min-height:58px;font-size:18px;white-space:normal;text-align:center;line-height:1.2;padding:6px 12px}' +
  '.im-menue{display:flex;flex-direction:column;gap:10px}' +
  '.im-menue .im-k{justify-content:flex-start;min-height:56px;font-size:18px}' +
  '.im-hilfe p{font-size:16.5px;line-height:1.45;margin:9px 2px}' +
  '.im-zahlen{display:grid;grid-template-columns:1fr auto;gap:8px 14px;font-size:17px;margin:6px 4px}' +
  '.im-zahlen b{text-align:right}' +
  '.im-advent{display:grid;grid-template-columns:repeat(6,1fr);gap:7px;margin:10px 0 4px}' +
  '.im .im-tuer{height:54px;min-width:0;border-radius:12px;border:2px solid #8f2414;background:linear-gradient(135deg,#d9372b,#a8261a);color:#fff;font-weight:900;font-size:20px;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 0 #6e1a10;padding:0;line-height:1}' +
  '.im-tuer:nth-child(3n+2){background:linear-gradient(135deg,#2f8f46,#1f6a31);border-color:#164f24;box-shadow:0 3px 0 #164f24}' +
  '.im-tuer:nth-child(4n+3){background:linear-gradient(135deg,#e0a526,#b67d10);border-color:#8a5d08;box-shadow:0 3px 0 #8a5d08}' +
  '.im-tuer.im-heute{animation:imWink 1s ease-in-out infinite;outline:3px solid #ffd56b;outline-offset:2px}' +
  '.im .im-tuer.im-auf{background:#fff7e6;color:#4a2f1c;border-color:#dcc4a0;box-shadow:none;font-size:13px;flex-direction:column}' +
  '.im-tuer.im-spaeter{opacity:.45;filter:saturate(.6)}' +
  '.im-geschenk-gross{font-size:72px;text-align:center;animation:imWink 1.2s ease-in-out infinite}' +
  '.im-schmal .im-bude{display:none}' +
  '.im-schmal .im-gz{font-size:22px}' +
  '.im-schmal .im-k{padding:0 10px;font-size:16px}' +
  '.im-schmal .im-tab{font-size:15px}' +
  '.im-kurz .im-a1{min-height:46px;padding:3px 7px 4px}' +
  '.im-kurz .im-a1 em{-webkit-line-clamp:1;white-space:nowrap;text-overflow:ellipsis;display:block}' +
  '.im-kurz .im-turbo{width:58px;font-size:22px}' +
  '.im-kurz .im-auf{padding:5px 8px 6px;gap:7px}' +
  '.im-kurz .im-aufs{gap:3px}' +
  '.im-kurz .im-tab{min-height:42px}' +
  '.im-kurz .im-modus{padding:3px 2px 1px}' +
  '.im-kurz .im-modus button{min-height:32px}' +
  '.im-kurz .im-kopf{padding:4px 8px}' +
  '.im-kurz .im-k{min-height:44px}' +
  '.im-winzig .im-kauf{width:98px}' +
  '.im-winzig .im-sym{width:42px;height:42px;font-size:25px}' +
  '.im-winzig .im-info b{font-size:15px}' +
  '.im-winzig .im-tab{font-size:14px}';

/* ================= Das Spiel ================= */
function start(container, opts) {
  opts = opts || {};
  var KEY = opts.speicher || 'spiele-ecke-imbiss', dead = false;
  if (!document.getElementById('im-stil')) { var st0 = document.createElement('style'); st0.id = 'im-stil'; st0.textContent = CSS; document.head.appendChild(st0); }
  var root = document.createElement('div'); root.className = 'im';
  root.innerHTML =
    '<div class="im-kopf">' +
      '<div class="im-bude"><b class="im-bn"></b><small class="im-bs"></small></div>' +
      '<div class="im-geld"><b class="im-gz">0 €</b><small class="im-rate"></small></div>' +
      '<button type="button" class="im-k im-sk" data-a="sterne" title="Deine Sterne – dafür gibt es dauerhafte Verbesserungen">⭐ <b class="im-sz">0</b></button>' +
      '<button type="button" class="im-k" data-a="mehr" title="Hilfe, Ton, Adventskalender und mehr">☰ Mehr</button>' +
    '</div>' +
    '<div class="im-haupt">' +
      '<div class="im-feld"><canvas class="im-cv"></canvas><div class="im-toast"></div></div>' +
      '<div class="im-seite">' +
        '<div class="im-auf"><button type="button" class="im-turbo" data-a="turbo" title="Turbo: alles läuft ein paar Minuten doppelt so schnell – kostet nichts">🚀<small>Turbo</small><i class="im-tz">3</i></button>' +
          '<div class="im-aufs"><div class="im-aufkopf"><span class="im-auft">📋 Aufgaben</span><div class="im-aufbalken"><i></i></div></div><div class="im-karten"></div></div></div>' +
        '<div class="im-tabs"><button type="button" class="im-tab" data-tab="g">🍳 Gerichte<i></i></button><button type="button" class="im-tab" data-tab="a">🏪 Ausbau<i></i></button><button type="button" class="im-tab" data-tab="s">⭐ Sterne<i></i></button></div>' +
        '<div class="im-liste"></div>' +
      '</div>' +
    '</div>' +
    '<div class="im-ov" hidden></div>';
  container.appendChild(root);
  var $ = function (s) { return root.querySelector(s); };
  var cv = $('.im-cv'), ctx = cv.getContext('2d'), feld = $('.im-feld'), liste = $('.im-liste'), ovEl = $('.im-ov'), toastEl = $('.im-toast');
  var gzEl = $('.im-gz'), rateEl = $('.im-rate'), szEl = $('.im-sz'), skEl = $('.im-sk'), bnEl = $('.im-bn'), bsEl = $('.im-bs');
  var mehrEl = $('[data-a=mehr]'), turboEl = $('.im-turbo'), tzEl = $('.im-tz'), kartenEl = $('.im-karten'), auftEl = $('.im-auft'), aufbEl = $('.im-aufbalken i');

  /* ---- Speicher ---- */
  var S;
  try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
  var ersterStart = !S;
  S = ergaenzen(S);
  function sichern() {
    S.t = Date.now();
    var B = budeInfo(S.bude);
    S.kurz = B.sym + ' ' + B.kurz + ' · ' + fmtGeld(S.geld);   /* für die Startseite */
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* voll – egal, nächstes Mal */ }
  }

  /* ---- Töne (leise, abschaltbar) ---- */
  var AC = null, kasseZeit = 0;
  function ton(art) {
    if (!S.ton) return;
    try {
      if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
      var t = AC.currentTime, N, laut = 0.07, typ = 'sine';
      if (art === 'kasse') { if (t - kasseZeit < 0.3) return; kasseZeit = t; N = [[1568, 0, 0.07], [2093, 0.055, 0.14]]; laut = 0.025; }
      else if (art === 'kauf') N = [[587, 0, 0.07], [880, 0.05, 0.12]];
      else if (art === 'nein') { N = [[200, 0, 0.12]]; typ = 'triangle'; }
      else if (art === 'meile') N = [[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.12], [1047, 0.3, 0.35]];
      else if (art === 'auf') N = [[880, 0, 0.12], [1175, 0.1, 0.25]];
      else if (art === 'stern') N = [[1047, 0, 0.1], [1319, 0.08, 0.1], [1568, 0.16, 0.3]];
      else if (art === 'gold') N = [[1319, 0, 0.08], [1568, 0.06, 0.08], [1976, 0.12, 0.08], [2637, 0.18, 0.3]];
      else if (art === 'turbo') N = [[300, 0, 0.35]];
      else if (art === 'tipp') { N = [[740, 0, 0.05]]; laut = 0.04; }
      else N = [[523, 0, 0.15], [659, 0.13, 0.15], [784, 0.26, 0.15], [1047, 0.39, 0.5]];
      N.forEach(function (n) {
        var o = AC.createOscillator(), g = AC.createGain();
        o.type = typ; o.frequency.setValueAtTime(n[0], t + n[1]);
        if (art === 'turbo') o.frequency.exponentialRampToValueAtTime(1200, t + n[1] + n[2]);
        g.gain.setValueAtTime(0.0001, t + n[1]); g.gain.exponentialRampToValueAtTime(laut, t + n[1] + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + n[1] + n[2]);
        o.connect(g); g.connect(AC.destination); o.start(t + n[1]); o.stop(t + n[1] + n[2] + 0.05);
      });
    } catch (e) {}
  }
  function vib(ms) { var ua = navigator.userActivation; if (S.vib && navigator.vibrate && (!ua || ua.hasBeenActive)) try { navigator.vibrate(ms); } catch (e) {} }
  var toastT = 0;
  function toast(t, ms) { toastEl.textContent = t; toastEl.classList.add('im-an'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('im-an'); }, ms || 2600); }

  /* ================= Die Szene ================= */
  var W = 0, H = 0, dpr = 1, sc = 1, ox = 0, oy = 0, vx0 = 0, vx1 = VW, vy0 = 0, vy1 = VH;
  var bgC = document.createElement('canvas'), bgX = bgC.getContext('2d', { willReadFrequently: true }), fgC = document.createElement('canvas'), fgX = fgC.getContext('2d', { willReadFrequently: true });
  var bgNeu = true, emoCache = {}, emoCacheN = 0;
  var kunden = [], schlange = [], spots = [null, null, null], team = [], teile = [], flocken = [], gold = null;
  var spawnT = 0.6, goldT = 70 + Math.random() * 60, tisch = [null, null], tapPuls = [0, 0, 0, 0, 0], zeit = 0;
  var SHIRTS = ['#3b7dd8', '#e0533d', '#4caf50', '#f2b33d', '#8e5cc9', '#2bb3a6', '#e86d9c', '#5d6f86', '#d9822b', '#7a9e3a'];
  var HAUT = ['#f6d2b5', '#eec29c', '#d9a679', '#b97f52', '#8d5a36', '#f3c9a8'];
  var HAAR = ['#2b1d12', '#5a3a20', '#a8742e', '#d9b36a', '#8a8a8a', '#e8e2d6', '#8b2f1a', '#1c1c1c'];
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function winter() { var m = new Date().getMonth(); return m === 11 || m === 0 || m === 1; }
  function advent() { var d = new Date(); return d.getMonth() === 11 && d.getDate() <= 26; }

  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function emoBild(ch, px) {
    var k = ch + '|' + px, c = emoCache[k]; if (c) return c;
    if (emoCacheN > 400) { emoCache = {}; emoCacheN = 0; }
    c = document.createElement('canvas'); var s = Math.ceil(px * 1.3); c.width = c.height = s;
    var x = c.getContext('2d', { willReadFrequently: true }); x.font = px + 'px ' + EMO; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, s / 2, s / 2 + px * 0.07);
    emoCache[k] = c; emoCacheN++; return c;
  }
  function emo(c, ch, x, y, size, alpha) {
    var px = Math.max(8, Math.round(size * sc * dpr)), b = emoBild(ch, px), w = b.width / (sc * dpr);
    if (alpha !== undefined && alpha < 1) { var a0 = c.globalAlpha; c.globalAlpha = a0 * alpha; c.drawImage(b, x - w / 2, y - w / 2, w, w); c.globalAlpha = a0; }
    else c.drawImage(b, x - w / 2, y - w / 2, w, w);
  }
  function text(c, t, x, y, size, farbe, rand, gewicht) {
    c.font = (gewicht || 900) + ' ' + size + 'px ' + SCHRIFT; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (rand) { c.lineWidth = size * 0.22; c.strokeStyle = rand; c.lineJoin = 'round'; c.strokeText(t, x, y); }
    c.fillStyle = farbe; c.fillText(t, x, y);
  }
  function tageszeit() {
    var d = new Date(), h = d.getHours() + d.getMinutes() / 60, m = d.getMonth(), auf = [7.8, 7.2, 6.4, 6.3, 5.5, 5.2, 5.4, 6.0, 6.8, 7.4, 7.3, 8.0][m], unter = [16.7, 17.5, 18.3, 20.2, 21.0, 21.5, 21.4, 20.7, 19.6, 18.6, 16.9, 16.4][m];
    if (h < auf - 0.6 || h > unter + 0.9) return 'nacht';
    if (h < auf + 0.7 || h > unter - 0.9) return 'daemmer';
    return 'tag';
  }

  /* ---- Figuren ---- */
  function figur(c, x, yf, o) {
    var s = o.s || 1, ph = o.ph || 0, geht = o.geht, sw = geht ? Math.sin(ph) : 0, hop = geht ? Math.abs(Math.sin(ph)) * 2.2 : 0;
    c.save(); c.translate(x, yf - hop); c.scale(s * (o.dir < 0 ? -1 : 1), s);
    if (!o.ohneBeine) {
      c.fillStyle = o.hose || '#3b4a6b';
      rr(c, -9 + sw * 3, -24, 8, 22, 3); c.fill(); rr(c, 1 - sw * 3, -24, 8, 22, 3); c.fill();
      c.fillStyle = o.schuh || '#2a2a2a'; rr(c, -10 + sw * 3, -5, 11, 6, 3); c.fill(); rr(c, 0 - sw * 3, -5, 11, 6, 3); c.fill();
    }
    c.fillStyle = o.shirt; rr(c, -14, -55, 28, 35, 10); c.fill();
    if (o.schuerze) { c.fillStyle = '#ffffff'; rr(c, -10, -46, 20, 27, 5); c.fill(); c.fillStyle = o.shirt; c.fillRect(-10, -40, 20, 2); }
    c.fillStyle = o.haut;
    var arm = geht ? sw * 4 : 0;
    if (o.traegt) { rr(c, -19, -56, 7, 18, 3); c.fill(); rr(c, 12, -56, 7, 18, 3); c.fill(); }
    else { rr(c, -18, -51 + arm, 6, 20, 3); c.fill(); rr(c, 12, -51 - arm, 6, 20, 3); c.fill(); }
    c.beginPath(); c.arc(0, -66, 13, 0, Math.PI * 2); c.fill();
    c.fillStyle = o.haar;
    if (o.langhaar) { rr(c, -14, -78, 28, 26, 10); c.fill(); c.fillStyle = o.haut; c.beginPath(); c.arc(0, -64, 10.5, 0, Math.PI * 2); c.fill(); c.fillStyle = o.haar; }
    c.beginPath(); c.arc(0, -68, 13.4, Math.PI * 1.02, Math.PI * 1.98); c.fill();
    c.fillStyle = '#2b1d12'; c.beginPath(); c.arc(-4.5, -65, 1.7, 0, Math.PI * 2); c.arc(4.5, -65, 1.7, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#7a3b22'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, -62, 4.2, 0.25 * Math.PI, 0.75 * Math.PI); c.stroke();
    if (o.wange) { c.fillStyle = 'rgba(240,120,110,.35)'; c.beginPath(); c.arc(-8, -61, 2.6, 0, 7); c.arc(8, -61, 2.6, 0, 7); c.fill(); }
    if (o.hut === 'koch') {
      c.fillStyle = '#ffffff'; c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 1;
      c.fillRect(-10, -84, 20, 8);
      c.beginPath(); c.arc(-6, -88, 7, 0, 7); c.arc(6, -88, 7, 0, 7); c.arc(0, -93, 8, 0, 7); c.fill(); c.stroke();
    } else if (o.hut === 'muetze') {
      c.fillStyle = o.hutF || '#d9372b'; c.beginPath(); c.arc(0, -71, 13.5, Math.PI, 0); c.fill(); c.fillRect(-14, -73, 28, 5);
      c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -86, 4, 0, 7); c.fill();
    } else if (o.hut === 'weihnacht') {
      c.fillStyle = '#d9372b'; c.beginPath(); c.moveTo(-13, -74); c.quadraticCurveTo(2, -100, 18, -88); c.lineTo(12, -74); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.fillRect(-14, -77, 28, 6); c.beginPath(); c.arc(18, -88, 4, 0, 7); c.fill();
    } else if (o.hut === 'kappe') {
      c.fillStyle = o.hutF || '#3b7dd8'; c.beginPath(); c.arc(0, -71, 13.5, Math.PI, 0); c.fill(); rr(c, -2, -74, 20, 5, 2); c.fill();
    }
    c.restore();
    if (o.krone) emo(c, '👑', x, yf - hop - 92 * s, 22);
  }

  /* ---- Hintergrund und Theke (ändern sich selten) ---- */
  function zeichneStatisch() {
    var B = budeInfo(S.bude), tz = tageszeit(), c, i, x, y;
    [bgX, fgX].forEach(function (k) { k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, bgC.width, bgC.height); k.setTransform(sc * dpr, 0, 0, sc * dpr, ox * dpr, oy * dpr); });
    c = bgX;
    /* Himmel */
    var g = c.createLinearGradient(0, vy0, 0, 300);
    if (tz === 'nacht') { g.addColorStop(0, '#0e1838'); g.addColorStop(1, '#2c3d73'); }
    else if (tz === 'daemmer') { g.addColorStop(0, '#5a6fb0'); g.addColorStop(0.6, '#f09a7a'); g.addColorStop(1, '#ffd29a'); }
    else { g.addColorStop(0, '#7cc4f2'); g.addColorStop(1, '#d8f0ff'); }
    c.fillStyle = g; c.fillRect(vx0 - 2, vy0 - 2, vx1 - vx0 + 4, 304 - vy0);
    if (tz === 'nacht') {
      c.fillStyle = 'rgba(255,255,240,.85)';
      for (i = 0; i < 60; i++) { x = vx0 + ((i * 97.3) % 1) * 0 + ((i * 173) % 997) / 997 * (vx1 - vx0); y = vy0 + ((i * 331) % 499) / 499 * (260 - vy0); c.fillRect(x, y, 1.6, 1.6); }
      c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(vx1 - 40, vy0 + 34, 14, 0, 7); c.fill();
    } else {
      c.fillStyle = 'rgba(255,255,255,.85)';
      [[vx0 + 60, vy0 + 26], [vx1 - 120, vy0 + 40]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], 14, 0, 7); c.arc(p[0] + 16, p[1] - 6, 16, 0, 7); c.arc(p[0] + 34, p[1], 13, 0, 7); c.fill(); });
    }
    /* Nachbarhäuser links und rechts (bei breitem Bildschirm sichtbar) */
    var hauser = ['#e8c9a0', '#c9d8c0', '#e6b8b0', '#c8c4dc', '#efd9a6'];
    for (var seite = 0; seite < 2; seite++) {
      var x0 = seite ? 640 : vx0 - 10, x1 = seite ? vx1 + 10 : 0;
      for (x = (seite ? x0 : x1); seite ? x < x1 : x > x0; x += seite ? 150 : -150) {
        var hx = seite ? x + 6 : x - 144, hi = Math.abs(Math.round(x / 150)) % 5, top = 60 + (hi % 3) * 18;
        c.fillStyle = hauser[hi]; c.fillRect(hx, top, 138, 300 - top);
        c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(hx - 4, top - 8, 146, 10);
        for (var wy = top + 22; wy < 270; wy += 52) for (var wx = hx + 16; wx < hx + 120; wx += 44) {
          c.fillStyle = tz === 'nacht' ? ((wx + wy) % 3 ? '#ffd97a' : '#3b4a6b') : '#a9d3ee'; rr(c, wx, wy, 26, 32, 3); c.fill();
          c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 2; c.stroke();
        }
      }
    }
    /* Gehweg und Straße */
    c.fillStyle = '#d8d1c5'; c.fillRect(vx0 - 2, 298, vx1 - vx0 + 4, vy1 - 298 + 2);
    c.strokeStyle = 'rgba(0,0,0,.07)'; c.lineWidth = 1.5;
    for (x = Math.floor(vx0 / 48) * 48; x < vx1; x += 48) { c.beginPath(); c.moveTo(x, 300); c.lineTo(x - 10, 400); c.stroke(); }
    c.beginPath(); c.moveTo(vx0, 352); c.lineTo(vx1, 352); c.stroke();
    if (vy1 > 404) { c.fillStyle = '#a9a196'; c.fillRect(vx0 - 2, 404, vx1 - vx0 + 4, 7); c.fillStyle = '#585c63'; c.fillRect(vx0 - 2, 411, vx1 - vx0 + 4, vy1 - 411 + 2); }
    /* Rückwand mit Fliesen */
    c.fillStyle = B.wand; c.fillRect(12, 62, 616, 190);
    c.fillStyle = B.fliese; c.fillRect(12, 150, 616, 102);
    c.strokeStyle = 'rgba(0,0,0,.06)'; c.lineWidth = 1;
    for (y = 150; y < 252; y += 17) { c.beginPath(); c.moveTo(12, y); c.lineTo(628, y); c.stroke(); }
    for (x = 12; x < 628; x += 17) { c.beginPath(); c.moveTo(x, 150); c.lineTo(x, 252); c.stroke(); }
    if (tz !== 'tag') { c.fillStyle = 'rgba(255,220,140,.10)'; c.fillRect(12, 62, 616, 190); }
    /* Kochstellen */
    for (i = 0; i < 5; i++) station(c, i, B);
    /* Pfosten, Dach, Markise, Schild */
    c.fillStyle = B.holz; c.fillRect(0, 40, 14, 262); c.fillRect(626, 40, 14, 262);
    c.fillStyle = '#3b2a1e'; c.fillRect(-6, 24, 652, 14);
    markise(c, B);
    schild(c, B);
    /* Sachen auf dem Gehweg */
    if (S.au.deko.schirm) { c.fillStyle = '#8a7a66'; c.fillRect(98, 300, 4, 62); }
    if (S.au.deko.tisch) stehtisch(c, 100);
    if (S.au.deko.schirm) { var mk = B.mk; for (i = 0; i < 6; i++) { c.fillStyle = mk[i % mk.length]; c.beginPath(); c.moveTo(100, 286); c.arc(100, 306, 52, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6); c.closePath(); c.fill(); } }
    if (S.au.werbung > 0) kundenstopper(c, 34, B);
    /* Theke (vor dem Team) */
    c = fgX;
    c.fillStyle = B.theke; c.fillRect(6, 242, 628, 60);
    c.fillStyle = B.theke2; for (x = 18; x < 620; x += 102) { rr(c, x, 252, 90, 40, 7); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(6, 242, 628, 6);
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(6, 298, 628, 4);
    c.fillStyle = '#efe6d8'; rr(c, 0, 232, 640, 13, 4); c.fill();
    c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(2, 242, 636, 3);
    if (S.au.deko.musik) emo(c, '📻', 598, 220, 26);
    if (S.au.deko.pflanze) { blumen(c, 26); blumen(c, 614); }
    bgNeu = false;
  }
  function station(c, i, B) {
    var x = STX[i], l = S.g[i];
    if (!l) {
      c.save(); c.globalAlpha = 0.9;
      c.setLineDash([7, 6]); c.strokeStyle = 'rgba(90,70,50,.45)'; c.lineWidth = 2.5; rr(c, x - 48, 164, 96, 80, 10); c.stroke(); c.setLineDash([]);
      c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, x - 48, 164, 96, 80, 10); c.fill();
      emo(c, B.g[i][0], x, 143, 34, 0.28);
      emo(c, '🔒', x, 204, 26, 0.8);
      var frei = i === 0 || S.g[i - 1] > 0;
      pille(c, x, 111, frei ? fmtGeld(kostenVon(S, 'g' + i)) : 'bald', frei ? '#fff' : '#eee', '#7a6a55');
      c.restore(); return;
    }
    var gr = c.createLinearGradient(0, 170, 0, 244); gr.addColorStop(0, '#e3e9ec'); gr.addColorStop(1, '#aab4bb');
    c.fillStyle = gr; rr(c, x - 48, 170, 96, 74, 8); c.fill();
    c.fillStyle = '#6f7a82'; rr(c, x - 50, 163, 100, 12, 5); c.fill();
    c.fillStyle = i % 2 ? '#3b3f44' : '#4a3a2a'; rr(c, x - 38, 165, 76, 6, 3); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; rr(c, x - 36, 186, 72, 34, 5); c.stroke();
    c.fillStyle = '#f6c445'; [x - 22, x, x + 22].forEach(function (k) { c.beginPath(); c.arc(k, 232, 4, 0, 7); c.fill(); });
    pille(c, x, 111, 'Stufe ' + l, '#fff', B.holz);
  }
  function pille(c, x, y, t, bg, rand) {
    c.font = '900 14px ' + SCHRIFT; var w = Math.max(54, c.measureText(t).width + 18);
    c.fillStyle = bg; rr(c, x - w / 2, y - 11, w, 22, 11); c.fill(); c.strokeStyle = rand; c.lineWidth = 2; c.stroke();
    text(c, t, x, y + 1, 14, rand);
  }
  function markise(c, B) {
    var mk = B.mk, sw = 32, i, x;
    for (i = 0, x = 0; x < 640; i++, x += sw) {
      c.fillStyle = mk[i % mk.length];
      c.fillRect(x, 36, sw, 34);
      c.beginPath(); c.arc(x + sw / 2, 70, sw / 2, 0, Math.PI); c.fill();
    }
    var g = c.createLinearGradient(0, 36, 0, 86); g.addColorStop(0, 'rgba(0,0,0,.18)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.08)');
    c.fillStyle = g; c.fillRect(0, 36, 640, 50);
  }
  function schild(c, B) {
    var w = 300, h = 46, x = 320 - w / 2, y = 0;
    if (S.au.deko.neon) { c.save(); c.shadowColor = '#ffe680'; c.shadowBlur = 22; c.fillStyle = '#ffe680'; rr(c, x - 5, y - 5, w + 10, h + 10, 14); c.fill(); c.restore(); }
    c.fillStyle = B.holz; rr(c, x, y, w, h, 10); c.fill();
    c.strokeStyle = '#f6c445'; c.lineWidth = 3; rr(c, x + 4, y + 4, w - 8, h - 8, 8); c.stroke();
    text(c, B.kurz.toUpperCase(), 320, y + 14, 11, '#ffe9b0', null, 900);
    c.font = '900 22px ' + SCHRIFT; var tw = c.measureText(B.name).width, gr = Math.min(22, 22 * (w - 30) / Math.max(1, tw));
    text(c, B.name, 320, y + 31, gr, '#fff', 'rgba(0,0,0,.35)', 900);
  }
  function stehtisch(c, x) {
    c.fillStyle = '#6b5a48'; c.fillRect(x - 3, 322, 6, 42); c.fillRect(x - 16, 362, 32, 4);
    c.fillStyle = '#efe6d8'; c.beginPath(); c.ellipse(x, 322, 30, 7, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 1.5; c.stroke();
  }
  function kundenstopper(c, x, B) {
    c.fillStyle = B.holz; c.beginPath(); c.moveTo(x - 22, 362); c.lineTo(x - 14, 306); c.lineTo(x + 14, 306); c.lineTo(x + 22, 362); c.lineTo(x + 16, 362); c.lineTo(x + 10, 312); c.lineTo(x - 10, 312); c.lineTo(x - 16, 362); c.closePath(); c.fill();
    c.fillStyle = '#26302a'; rr(c, x - 15, 312, 30, 40, 3); c.fill();
    text(c, 'HEUTE', x, 320, 7.5, '#fff', null, 900);
    emo(c, B.g[0][0], x, 337, 18);
  }
  function blumen(c, x) {
    c.fillStyle = '#b0623a'; c.beginPath(); c.moveTo(x - 13, 286); c.lineTo(x + 13, 286); c.lineTo(x + 9, 304); c.lineTo(x - 9, 304); c.closePath(); c.fill();
    emo(c, '🌻', x - 5, 274, 18); emo(c, '🌷', x + 6, 276, 16);
  }

  /* ---- Bewegtes ---- */
  function lichterkette(c) {
    if (!S.au.deko.licht) return;
    var farben = ['#ff5a5a', '#ffd84a', '#5ad1ff', '#7dff7a', '#ff8ef0'], nacht = tageszeit() !== 'tag';
    c.strokeStyle = 'rgba(40,30,20,.6)'; c.lineWidth = 1.2; c.beginPath();
    for (var x = 16; x <= 624; x += 4) { var y = 84 + Math.abs(Math.sin((x - 16) / 608 * Math.PI * 5)) * 4; if (x === 16) c.moveTo(x, y); else c.lineTo(x, y); }
    c.stroke();
    for (var i = 0; i < 24; i++) {
      var bx = 20 + i * 26, by = 88 + Math.abs(Math.sin((bx - 16) / 608 * Math.PI * 5)) * 4, an = 0.55 + 0.45 * Math.sin(zeit * 3 + i * 1.7);
      c.fillStyle = farben[i % 5]; c.globalAlpha = 0.5 + an * 0.5;
      if (nacht) { c.save(); c.shadowColor = farben[i % 5]; c.shadowBlur = 10 * an; c.beginPath(); c.arc(bx, by, 4, 0, 7); c.fill(); c.restore(); }
      else { c.beginPath(); c.arc(bx, by, 4, 0, 7); c.fill(); }
    }
    c.globalAlpha = 1;
  }
  function zeichne() {
    if (!W || !H) return;
    if (bgNeu) zeichneStatisch();
    var c = ctx, B = budeInfo(S.bude), i;
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bgC, 0, 0);
    c.setTransform(sc * dpr, 0, 0, sc * dpr, ox * dpr, oy * dpr);
    lichterkette(c);
    /* Gerichte über den Kochstellen */
    for (i = 0; i < 5; i++) if (S.g[i]) {
      var koch = null; for (var j = 0; j < team.length; j++) if (team[j].st === 'kocht' && team[j].g === i) { koch = team[j]; break; }
      var hp = koch ? Math.abs(Math.sin(zeit * 8)) * 3 : 0, pu = tapPuls[i] > 0 ? 1 + tapPuls[i] * 0.35 : 1;
      if (koch) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 6; c.beginPath(); c.arc(STX[i], 143, 22, 0, 7); c.stroke(); c.strokeStyle = '#5aae3c'; c.beginPath(); c.arc(STX[i], 143, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, 1 - koch.t / koch.tt)); c.stroke(); }
      emo(c, B.g[i][0], STX[i], 143 - hp, 36 * pu);
    }
    /* Team */
    for (i = 0; i < team.length; i++) {
      var w = team[i];
      figur(c, w.x, Y_TEAM, { shirt: B.theke, haut: w.haut, haar: w.haar, hut: 'koch', schuerze: true, geht: w.geht, ph: w.ph, dir: w.dir, s: 0.98, traegt: w.carry >= 0, schuh: S.au.schuh ? '#e0452c' : '#2a2a2a', ohneBeine: true });
      if (w.carry >= 0) emo(c, B.g[w.carry][0], w.x, Y_TEAM - 86, 24);
      if (w.st === 'nimmt') emo(c, '📝', w.x + 16, Y_TEAM - 64, 16);
    }
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(fgC, 0, 0);
    c.setTransform(sc * dpr, 0, 0, sc * dpr, ox * dpr, oy * dpr);
    if (S.au.deko.musik) for (i = 0; i < 2; i++) { var nt = (zeit * 0.5 + i * 0.5) % 1; emo(c, i ? '🎵' : '🎶', 604 + Math.sin(nt * 6 + i) * 8, 206 - nt * 46, 14, 1 - nt); }
    /* Gäste: hinten zuerst */
    var alle = kunden.slice(); if (gold) alle.push(gold);
    alle.sort(function (a, b) { return a.y - b.y; });
    for (i = 0; i < alle.length; i++) {
      var k = alle[i], h = k.hund ? 1 : 0;
      if (k.hund) emo(c, '🐕', k.x + 26 * (k.dir < 0 ? -1 : 1) * -1, k.y - 15 - (k.geht ? Math.abs(Math.sin(k.ph)) * 2 : 0), 30);
      if (k.gold) { c.save(); c.globalAlpha = 0.35 + 0.25 * Math.sin(zeit * 5); c.fillStyle = '#ffe680'; c.beginPath(); c.ellipse(k.x, k.y - 40, 34, 50, 0, 0, 7); c.fill(); c.restore(); }
      figur(c, k.x, k.y, { shirt: k.shirt, haut: k.haut, haar: k.haar, hut: k.hut, hutF: k.hutF, langhaar: k.langhaar, geht: k.geht, ph: k.ph, dir: k.dir, s: k.s, hose: k.hose, wange: true, traegt: k.hat >= 0, krone: k.gold });
      if (k.hat >= 0) emo(c, B.g[k.hat][0], k.x, k.y - 90 * k.s - 4, 22);
      if (k.st === 'wartet' && !k.gold) {
        var by = k.y - 104 * k.s - Math.max(0, 1 - k.wt * 4) * 8;
        c.fillStyle = '#fff'; rr(c, k.x - 19, by - 17, 38, 32, 12); c.fill();
        c.beginPath(); c.moveTo(k.x - 5, by + 14); c.lineTo(k.x + 3, by + 22); c.lineTo(k.x + 6, by + 14); c.fill();
        c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 1.5; rr(c, k.x - 19, by - 17, 38, 32, 12); c.stroke();
        emo(c, B.g[k.g][0], k.x, by - 1, 22);
      }
    }
    /* Funken, Geld, Konfetti */
    for (i = 0; i < teile.length; i++) {
      var p = teile[i], a = 1 - p.t / p.life;
      if (p.art === 'txt') { c.globalAlpha = Math.min(1, a * 2); text(c, p.txt, p.x, p.y, p.gr || 17, p.farbe || '#ffe066', 'rgba(60,35,15,.85)'); c.globalAlpha = 1; }
      else if (p.art === 'emo') emo(c, p.e, p.x, p.y, p.gr || 20, Math.min(1, a * 1.5));
      else if (p.art === 'dampf') { c.fillStyle = 'rgba(255,255,255,' + (0.55 * a) + ')'; c.beginPath(); c.arc(p.x, p.y, 5 + (1 - a) * 9, 0, 7); c.fill(); }
      else if (p.art === 'konf') { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.farbe; c.globalAlpha = Math.min(1, a * 2); c.fillRect(-4, -2.5, 8, 5); c.restore(); }
    }
    /* Schnee im Winter */
    if (flocken.length) { c.fillStyle = 'rgba(255,255,255,.9)'; for (i = 0; i < flocken.length; i++) { var f = flocken[i]; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 7); c.fill(); } }
    if (turboAn()) { c.setTransform(1, 0, 0, 1, 0, 0); c.strokeStyle = 'rgba(255,110,50,' + (0.35 + 0.2 * Math.sin(zeit * 6)) + ')'; c.lineWidth = 6 * dpr; c.strokeRect(3 * dpr, 3 * dpr, cv.width - 6 * dpr, cv.height - 6 * dpr); }
  }

  /* ================= Ablauf in der Bude ================= */
  function neuerKoch(i) {
    var x = SPOTS[i % 3] + (i >= 3 ? 30 : 0);
    return { x: x, zx: x, st: 'frei', k: null, t: 0, tt: 1, g: -1, carry: -1, ph: 0, geht: false, dir: 1, haut: HAUT[(i * 2 + S.bude) % HAUT.length], haar: HAAR[(i * 3 + 1) % HAAR.length] };
  }
  function teamAnpassen() { while (team.length < S.au.pers) team.push(neuerKoch(team.length)); while (team.length > S.au.pers) team.pop(); }
  function neuerKunde(istGold) {
    var frei = []; for (var g = 0; g < 5; g++) if (S.g[g] > 0) frei.push(g);
    var langhaar = Math.random() < 0.45, r = Math.random(), hut = null;
    if (advent() && r < 0.3) hut = 'weihnacht'; else if (winter() && r < 0.5) hut = 'muetze'; else if (r < 0.62) hut = 'kappe';
    var k = { x: istGold ? -40 : VW + 40 + rnd(20), y: istGold ? Y_GOLD : Y_WEG, zx: 0, zy: 0, st: 'kommt', spot: -1, g: pick(frei), hat: -1, koch: null,
      ph: Math.random() * 6, geht: true, dir: -1, s: 0.9 + Math.random() * 0.16, tempo: 72 + Math.random() * 30, wt: 0,
      shirt: istGold ? '#e0a526' : pick(SHIRTS), haut: pick(HAUT), haar: pick(HAAR), hose: pick(['#3b4a6b', '#4a3a2a', '#2f3b2f', '#5b5b66', '#26304a']),
      hut: istGold ? null : hut, hutF: pick(['#d9372b', '#3b7dd8', '#2f8f46', '#8e5cc9', '#f2b33d']), langhaar: langhaar, hund: !istGold && Math.random() < 0.07, gold: !!istGold };
    if (istGold) { k.zx = VW + 60; k.zy = Y_GOLD; k.tempo = 32; k.dir = 1; k.st = 'gold'; return k; }
    platzSuchen(k);
    return k;
  }
  function platzSuchen(k) {
    for (var j = 0; j < spots.length; j++) if (!spots[j]) { spots[j] = k; k.spot = j; k.st = 'kommt'; k.zx = SPOTS[j]; k.zy = Y_SPOT; return true; }
    k.st = 'schlange'; schlange.push(k); schlangeOrdnen(); return false;
  }
  function schlangeOrdnen() { for (var i = 0; i < schlange.length; i++) { schlange[i].zx = QX[Math.min(i, QX.length - 1)] + (i >= QX.length ? (i - QX.length + 1) * 42 : 0); schlange[i].zy = Y_WEG; } }
  function spotFrei(j) {
    spots[j] = null;
    if (schlange.length) { var k = schlange.shift(); spots[j] = k; k.spot = j; k.st = 'kommt'; k.zx = SPOTS[j]; k.zy = Y_SPOT; schlangeOrdnen(); }
  }
  function bewegeZu(o, dt, v) {
    var dx = o.zx - o.x, dy = (o.zy === undefined ? 0 : o.zy - o.y), d = Math.sqrt(dx * dx + dy * dy);
    if (d < 0.5) { o.x = o.zx; if (o.zy !== undefined) o.y = o.zy; o.geht = false; return true; }
    var s = Math.min(d, v * dt); o.x += dx / d * s; if (o.zy !== undefined) o.y += dy / d * s;
    o.geht = true; o.ph += dt * v / 9; if (Math.abs(dx) > 0.5) o.dir = dx < 0 ? -1 : 1; return false;
  }
  function bezahlt(k, g) {
    var p = bestellwert(S, g);
    S.geld += p; S.verdient += p; S.gesamt += p; S.serviert++;
    teile.push({ art: 'txt', txt: '+' + fmtPreis(p), x: SPOTS[k.spot] || k.x, y: 228, vy: -38, t: 0, life: 1.4, gr: 17 });
    ton('kasse'); geldHops();
  }
  function kundeFertig(k) {
    k.hat = k.g; var j = k.spot; k.spot = -1; spotFrei(j);
    if (S.au.deko.tisch && Math.random() < 0.4) { var t = tisch[0] ? (tisch[1] ? -1 : 1) : 0; if (t >= 0) { tisch[t] = k; k.st = 'isst'; k.zx = 100 + (t ? 34 : -34); k.zy = 360; k.wt = 0; return; } }
    k.st = 'geht'; k.zx = -50; k.zy = Y_WEG + rnd(12);
  }
  function schritt(dt) {
    zeit += dt;
    var i, j, k, w, v = lauf(S);
    /* neue Gäste */
    spawnT -= dt;
    var wartend = 0; for (i = 0; i < kunden.length; i++) if (kunden[i].st === 'kommt' || kunden[i].st === 'wartet' || kunden[i].st === 'schlange') wartend++;
    if (spawnT <= 0) { spawnT = takt(S) * (0.7 + Math.random() * 0.6); if (wartend < spots.length + QX.length - 1) kunden.push(neuerKunde(false)); }
    /* goldener Gast */
    goldT -= dt;
    if (goldT <= 0 && !gold) { gold = neuerKunde(true); goldT = 140 + Math.random() * 120; if (!S.gesehen.gold) { S.gesehen.gold = 1; toast('👑 Ein goldener Gast! Tipp ihn an – er gibt ordentlich Trinkgeld!', 4200); } }
    if (gold) { gold.ph += dt * 4; if (bewegeZu(gold, dt, gold.tempo)) gold = null; else gold.geht = true; }
    /* Gäste bewegen */
    for (i = kunden.length - 1; i >= 0; i--) {
      k = kunden[i];
      if (k.st === 'kommt') { if (bewegeZu(k, dt, k.tempo)) { k.st = 'wartet'; k.wt = 0; k.dir = -1; } }
      else if (k.st === 'schlange') bewegeZu(k, dt, k.tempo);
      else if (k.st === 'wartet') k.wt += dt;
      else if (k.st === 'isst') { if (bewegeZu(k, dt, k.tempo)) { k.wt += dt; if (k.wt > 3.5) { tisch[tisch[0] === k ? 0 : 1] = null; k.st = 'geht'; k.zx = -50; k.zy = Y_WEG + rnd(12); } } }
      else if (k.st === 'geht') { if (bewegeZu(k, dt, k.tempo * 1.1)) kunden.splice(i, 1); }
    }
    /* Team */
    for (i = 0; i < team.length; i++) {
      w = team[i];
      if (w.st === 'frei') {
        var best = null, bd = Infinity;
        for (j = 0; j < spots.length; j++) { k = spots[j]; if (k && k.st === 'wartet' && !k.koch) { var d = Math.abs(SPOTS[j] - w.x); if (d < bd) { bd = d; best = k; } } }
        if (best) { best.koch = w; w.k = best; w.st = 'hin'; w.zx = SPOTS[best.spot] + (i % 2 ? 8 : -8); }
        else w.geht = false;
      } else if (w.st === 'hin') { if (bewegeZu(w, dt, v)) { w.st = 'nimmt'; w.t = 0.35; } }
      else if (w.st === 'nimmt') { w.t -= dt; if (w.t <= 0) { w.g = w.k.g; w.st = 'holen'; w.zx = STX[w.g] + (i % 3 - 1) * 10; } }
      else if (w.st === 'holen') { if (bewegeZu(w, dt, v)) { w.st = 'kocht'; w.tt = w.t = kochzeit(S, w.g); } }
      else if (w.st === 'kocht') {
        w.t -= dt; w.dir = 1;
        if (Math.random() < dt * 3) teile.push({ art: 'dampf', x: STX[w.g] + (Math.random() - 0.5) * 30, y: 158, vy: -22, vx: (Math.random() - 0.5) * 8, t: 0, life: 1.2 });
        if (w.t <= 0) { w.carry = w.g; w.st = 'bringt'; w.zx = SPOTS[w.k.spot] + (i % 2 ? 8 : -8); }
      } else if (w.st === 'bringt') { if (bewegeZu(w, dt, v)) { w.st = 'gibt'; w.t = 0.25; } }
      else if (w.st === 'gibt') { w.t -= dt; if (w.t <= 0) { bezahlt(w.k, w.k.g); kundeFertig(w.k); w.k.koch = null; w.k = null; w.carry = -1; w.st = 'frei'; } }
    }
    /* Teilchen */
    for (i = teile.length - 1; i >= 0; i--) {
      var p = teile[i]; p.t += dt;
      if (p.t >= p.life) { teile.splice(i, 1); continue; }
      p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt;
      if (p.art === 'konf') { p.vy += 260 * dt; p.r += p.vr * dt; }
    }
    if (teile.length > 220) teile.splice(0, teile.length - 220);
    for (i = 0; i < 5; i++) if (tapPuls[i] > 0) tapPuls[i] = Math.max(0, tapPuls[i] - dt * 4);
    /* Schnee */
    if (winter()) {
      while (flocken.length < 46) flocken.push({ x: vx0 + Math.random() * (vx1 - vx0), y: vy0 - Math.random() * (vy1 - vy0), r: 1.2 + Math.random() * 2, v: 14 + Math.random() * 22, ph: Math.random() * 6 });
      for (i = 0; i < flocken.length; i++) { var f = flocken[i]; f.y += f.v * dt; f.x += Math.sin(zeit + f.ph) * 8 * dt; if (f.y > vy1 + 4) { f.y = vy0 - 4; f.x = vx0 + Math.random() * (vx1 - vx0); } }
    } else flocken.length = 0;
  }
  function konfetti(x, y, n) {
    var F2 = ['#ff5a5a', '#ffd84a', '#5ad1ff', '#7dff7a', '#ff8ef0', '#ffffff'];
    for (var i = 0; i < n; i++) teile.push({ art: 'konf', x: x, y: y, vx: (Math.random() - 0.5) * 360, vy: -120 - Math.random() * 260, r: Math.random() * 6, vr: (Math.random() - 0.5) * 12, farbe: F2[i % F2.length], t: 0, life: 1.6 + Math.random() * 0.8 });
  }
  function turboAn() { return Date.now() < S.turbo.bis; }

  /* ================= Antippen in der Szene ================= */
  cv.addEventListener('pointerdown', function (e) {
    var r = cv.getBoundingClientRect(), vx = (e.clientX - r.left - ox) / sc, vy = (e.clientY - r.top - oy) / sc, i;
    if (gold && Math.abs(vx - gold.x) < 46 && vy > gold.y - 110 && vy < gold.y + 16) { goldTreffer(); return; }
    for (i = 0; i < 5; i++) if (Math.abs(vx - STX[i]) < 58 && vy > 84 && vy < 250) {
      if (!S.g[i]) { zeigeTab('g'); blitzeZeile('g' + i); toast('Unten bei „' + budeInfo(S.bude).g[i][1] + '“ kannst du es ins Angebot nehmen.'); return; }
      var hilft = false;
      for (var j = 0; j < team.length; j++) if (team[j].st === 'kocht' && team[j].g === i) { team[j].t -= team[j].tt * 0.3; hilft = true; }
      tapPuls[i] = 1; ton('tipp');
      if (hilft) { teile.push({ art: 'emo', e: '⚡', x: STX[i] + (Math.random() - 0.5) * 30, y: 120, vy: -40, t: 0, life: 0.7, gr: 20 }); if (!S.gesehen.tippKoch) { S.gesehen.tippKoch = 1; toast('⚡ Antippen hilft: Das Gericht ist schneller fertig!'); } }
      else if (!S.gesehen.tippLeer) { S.gesehen.tippLeer = 1; toast('Tipp drauf, während dort gekocht wird – dann geht es schneller.'); }
      return;
    }
  });
  function goldTreffer() {
    var b = Math.max(rate(S) * 120, F(S.bude) * 15), x = gold.x, y = gold.y;
    S.geld += b; S.verdient += b; S.gesamt += b;
    teile.push({ art: 'txt', txt: '+' + fmtGeld(b), x: x, y: y - 110, vy: -30, t: 0, life: 2.2, gr: 24, farbe: '#ffd84a' });
    for (var i = 0; i < 8; i++) teile.push({ art: 'emo', e: i % 2 ? '✨' : '⭐', x: x, y: y - 50, vx: (Math.random() - 0.5) * 200, vy: -60 - Math.random() * 120, t: 0, life: 1.1, gr: 18 });
    gold.st = 'weg'; gold.zx = VW + 80; gold.tempo = 140; gold.krone = true;
    ton('gold'); vib(25); toast('👑 Danke! Der goldene Gast gibt ' + fmtGeld(b) + ' Trinkgeld.', 3200);
    var gg = gold; gold = null; gg.st = 'geht'; gg.zx = VW + 80; gg.zy = Y_GOLD; gg.tempo = 150; gg.gold = true; kunden.push(gg);
    geldHops(true);
  }

  /* ================= Kaufen ================= */
  function kaufInfo(k) {
    var gesp = gesperrt(S, k), voll = istVoll(S, k), n = 1, kosten = kostenVon(S, k), stern = k.indexOf('s:') === 0;
    if (k.charAt(0) === 'g' && S.g[+k.charAt(1)] > 0 && !voll) {
      var g = +k.charAt(1);
      if (S.modus === 10) { n = Math.min(10, MAXSTUFE - S.g[g]); kosten = stufenKosten(S, g, n); }
      else if (S.modus === 0) { n = stufenMax(S, g, S.geld); if (n < 1) n = 1; kosten = stufenKosten(S, g, n); }
    }
    return { n: n, kosten: kosten, voll: voll, gesp: gesp, ok: !voll && !gesp && (stern ? S.sterne : S.geld) >= kosten, stern: stern };
  }
  function kaufen(k, still) {
    var I = kaufInfo(k);
    if (I.voll) return false;
    if (I.gesp) { if (!still) { toast('Erst das Gericht davor ins Angebot nehmen.'); ton('nein'); } return false; }
    if (!I.ok) { if (!still) { toast(I.stern ? 'Dafür brauchst du ' + I.kosten + ' ⭐ – Sterne gibt es für Aufgaben.' : 'Dafür fehlen noch ' + fmtGeld(I.kosten - S.geld) + ' – dein Team verdient gerade.'); ton('nein'); } return false; }
    var vorher = k.charAt(0) === 'g' ? S.g[+k.charAt(1)] : 0;
    if (I.stern) S.sterne -= I.kosten; else S.geld -= I.kosten;
    for (var i = 0; i < I.n; i++) anwenden(S, k);
    ton('kauf'); vib(8);
    if (k.charAt(0) === 'g') {
      var g = +k.charAt(1), nach = S.g[g];
      tapPuls[g] = 1; bgNeu = true;
      if (!vorher) { konfetti(STX[g], 140, 26); toast(budeInfo(S.bude).g[g][0] + ' ' + budeInfo(S.bude).g[g][1] + ' gibt es jetzt! Die Gäste freuen sich.'); }
      else for (var m = 0; m < MEILEN.length; m++) if (vorher < MEILEN[m] && nach >= MEILEN[m]) meilenstein(g, MEILEN[m]);
    } else if (k === 'pers') { teamAnpassen(); var nk = team[team.length - 1]; teile.push({ art: 'emo', e: '👋', x: nk.x, y: 160, vy: -30, t: 0, life: 1.2, gr: 24 }); toast('🧑‍🍳 Willkommen im Team! Jetzt seid ihr zu ' + S.au.pers + '.'); }
    else if (k.indexOf('d:') === 0 || k === 'werbung') { bgNeu = true; if (k.indexOf('d:') === 0) konfetti(320, 120, 30); }
    else if (k.indexOf('s:') === 0) { skHops(); }
    aufgabenPruefen(); aktualisiereListe(true); kopfAktualisieren();
    return true;
  }
  function meilenstein(g, m) {
    var B = budeInfo(S.bude), art = meileArt(m);
    konfetti(STX[g], 130, 40); ton('meile'); vib([20, 40, 20]);
    teile.push({ art: 'txt', txt: art === 'tempo' ? '⚡ doppelt so schnell!' : '💰 doppelter Preis!', x: Math.min(560, Math.max(80, STX[g])), y: 70, vy: -16, t: 0, life: 2.4, gr: 20, farbe: '#fff' });
    toast('🎉 ' + B.g[g][1] + ' Stufe ' + m + ': ' + (art === 'tempo' ? 'jetzt doppelt so schnell gekocht!' : 'jetzt doppelt so teuer!'), 3200);
  }

  /* ================= Aufgaben ================= */
  var gemeldet = {}, aufSchluessel = '';
  function aufgabenPruefen() {
    var Q = aufgaben(S.bude), sicht = sichtbareAufgaben(S);
    sicht.forEach(function (i) { var st = aufStand(S, Q[i]); if (st.fertig && !gemeldet[S.bude + ':' + i]) { gemeldet[S.bude + ':' + i] = 1; ton('auf'); } });
    aufgabenZeigen();
  }
  function aufgabenZeigen() {
    var Q = aufgaben(S.bude), sicht = sichtbareAufgaben(S), erledigt = 0, i;
    for (i = 0; i < Q.length; i++) if (S.auf[i]) erledigt++;
    auftEl.textContent = '📋 Aufgaben ' + erledigt + '/' + Q.length;
    aufbEl.style.width = (100 * erledigt / Q.length) + '%';
    var schl = S.bude + '|' + sicht.join(',') + '|' + sicht.map(function (i) { var s = aufStand(S, Q[i]); return s.ist + '/' + s.fertig; }).join(',');
    if (schl === aufSchluessel) return;
    aufSchluessel = schl;
    if (!sicht.length) { kartenEl.innerHTML = '<button type="button" class="im-a1 im-weiter" data-a="weiter">🎉 Nächste Bude eröffnen</button>'; return; }
    kartenEl.innerHTML = sicht.map(function (i) {
      var q = Q[i], st = aufStand(S, q);
      return '<button type="button" class="im-a1' + (st.fertig ? ' im-ok' : '') + '" data-auf="' + i + '"><em>' + aufText(S, q) + '</em>' +
        (st.fertig ? '<small><span>👆 Abholen!</span><span>⭐ ' + q.s + '</span></small>' : '<div class="im-mini"><i style="width:' + (100 * st.ist / st.soll) + '%"></i></div><small><span>' + (st.soll > 1 ? st.ist + ' von ' + st.soll : 'noch nicht') + '</span><span>⭐ ' + q.s + '</span></small>') + '</button>';
    }).join('');
  }
  function aufgabeAbholen(i) {
    var Q = aufgaben(S.bude), q = Q[i]; if (!q || S.auf[i]) return;
    var st = aufStand(S, q);
    if (!st.fertig) { var z = aufZiel(q); zeigeTab(z === 'pers' || z === 'schuh' || z === 'werbung' || z.indexOf('d:') === 0 ? 'a' : 'g'); blitzeZeile(z); return; }
    S.auf[i] = true; S.sterne += q.s; S.sterneGes += q.s;
    ton('stern'); vib(15); skHops(); konfetti(320, 360, 24);
    for (var j = 0; j < q.s; j++) teile.push({ art: 'emo', e: '⭐', x: 280 + j * 20, y: 330, vy: -150 - j * 10, vx: (Math.random() - 0.5) * 40, t: 0, life: 1.4, gr: 26 });
    aufgabenZeigen(); aktualisiereListe(true); kopfAktualisieren(); sichern();
    if (budeFertig(S)) setTimeout(zeigeBudeFertig, 700);
    else if (!S.gesehen.sterne && S.sterne >= 2) { S.gesehen.sterne = 1; setTimeout(function () { toast('⭐ Unter „⭐ Sterne“ gibt es dauerhafte Verbesserungen!', 3600); }, 900); }
  }

  /* ================= Liste unten ================= */
  var zeilen = {}, tippZeile = null;
  function zeigeTab(t) {
    S.tab = t; [].forEach.call(root.querySelectorAll('.im-tab'), function (b) { b.classList.toggle('im-an', b.getAttribute('data-tab') === t); });
    baueListe(); liste.scrollTop = 0;
  }
  function baueListe() {
    zeilen = {}; var h = '';
    if (S.tab === 'g') h += '<div class="im-modus" title="Wie viele Stufen auf einmal"><span>Kaufen:</span><button type="button" data-modus="1">1×</button><button type="button" data-modus="10">10×</button><button type="button" data-modus="0" title="So viele Stufen, wie das Geld reicht">Max</button></div>';
    if (S.tab === 's') h += '<div class="im-hinweis">⭐ Sterne bekommst du für Aufgaben. Was du hier kaufst, <b>bleibt für immer</b> – auch in jeder neuen Bude.</div>';
    var keys = S.tab === 'g' ? ['g0', 'g1', 'g2', 'g3', 'g4'] : S.tab === 'a' ? ['pers', 'schuh', 'werbung'].concat(DEKO.map(function (d) { return 'd:' + d.id; })) : LADEN.map(function (L) { return 's:' + L.id; });
    keys.forEach(function (k) { h += '<div class="im-zeile" data-k="' + k + '"><div class="im-sym"></div><div class="im-info"><b></b><small></small><div class="im-mini"><i></i></div></div><button type="button" class="im-kauf" data-kauf="' + k + '"><span></span><b></b></button></div>'; });
    liste.innerHTML = h;
    keys.forEach(function (k) {
      var el = liste.querySelector('[data-k="' + k + '"]');
      zeilen[k] = { el: el, sym: el.querySelector('.im-sym'), b: el.querySelector('.im-info b'), small: el.querySelector('.im-info small'), mini: el.querySelector('.im-mini'), mi: el.querySelector('.im-mini i'), btn: el.querySelector('.im-kauf'), sp: el.querySelector('.im-kauf span'), bb: el.querySelector('.im-kauf b'), alt: {} };
    });
    [].forEach.call(liste.querySelectorAll('[data-modus]'), function (b) { b.classList.toggle('im-an', +b.getAttribute('data-modus') === S.modus); });
    aktualisiereListe(true);
  }
  function setze(z, feld, wert, wie) { if (z.alt[feld] === wert) return; z.alt[feld] = wert; wie(wert); }
  function zeilenInfo(k) {
    var B = budeInfo(S.bude), I = kaufInfo(k), r = { sym: '', titel: '', text: '', mini: -1, knopf: '', kosten: '', zu: false };
    if (k.charAt(0) === 'g') {
      var g = +k.charAt(1), l = S.g[g], nm = naechsteMeile(l), vm = vorigeMeile(l);
      r.sym = B.g[g][0];
      var dazu = g === 0 ? '' : g === 1 ? ' (mit ' + B.g[0][1] + ')' : ' (mit allem Kleineren)';
      if (!l) { r.titel = B.g[g][1]; r.zu = true; r.text = I.gesp ? 'Kommt nach ' + B.g[g - 1][1] : 'Bringt ' + fmtPreis(F(S.bude) * TIER[g].p * (1 + 0.15 * S.laden.preis) * (1 + dekoSumme(S, 'preis')) + bestellwert(S, g - 1)) + ' je Bestellung' + dazu; r.knopf = '🔓 Ins Angebot'; }
      else {
        r.titel = B.g[g][1] + '<u>Stufe ' + l + '</u>';
        r.text = fmtPreis(bestellwert(S, g)) + ' je Bestellung' + dazu + ' · ' + komma(kochzeit(S, g), 1) + ' Sek.' + (nm ? '<span class="im-ms"><br>Ab Stufe ' + nm + ': ' + (meileArt(nm) === 'tempo' ? '⚡ Tempo ×2' : '💰 Preis ×2') + '</span>' : '');
        r.mini = nm ? (l - vm) / (nm - vm) : 1; r.knopf = I.voll ? '' : '⬆ Besser' + (I.n > 1 ? ' +' + I.n : '');
      }
    } else if (k === 'pers') { r.sym = '🧑‍🍳'; r.titel = 'Personal<u>' + S.au.pers + ' von ' + MAXPERS + '</u>'; r.text = 'Noch jemand, der kocht und bedient – mehr Gäste auf einmal'; r.knopf = '➕ Einstellen'; r.mini = S.au.pers / MAXPERS; }
    else if (k === 'schuh') { r.sym = '👟'; r.titel = 'Flinke Schuhe<u>Stufe ' + S.au.schuh + '</u>'; r.text = 'Dein Team läuft schneller (jetzt +' + (12 * S.au.schuh) + ' %)'; r.knopf = '⬆ Besser'; r.mini = S.au.schuh / MAXSCHUH; }
    else if (k === 'werbung') { r.sym = '📣'; r.titel = 'Werbung<u>Stufe ' + S.au.werbung + '</u>'; r.text = 'Mehr Gäste kommen vorbei (jetzt +' + (20 * S.au.werbung) + ' %)'; r.knopf = '⬆ Besser'; r.mini = S.au.werbung / MAXWERB; }
    else if (k.indexOf('d:') === 0) { DEKO.forEach(function (d) { if ('d:' + d.id === k) { r.sym = d.sym; r.titel = d.name; r.text = d.txt; } }); r.knopf = '🛒 Kaufen'; }
    else if (k.indexOf('s:') === 0) { LADEN.forEach(function (L) { if ('s:' + L.id === k) { var l = S.laden[L.id]; r.sym = L.sym; r.titel = L.name + '<u>Stufe ' + l + '</u>'; r.text = L.je + '<br>' + L.wert(l, S); r.mini = l / L.max; } }); r.knopf = '⬆ Besser'; }
    if (I.voll) { r.knopf = k.indexOf('d:') === 0 ? '✓ Steht schon' : '✓ Ganz oben'; r.kosten = ''; }
    else r.kosten = I.stern ? I.kosten + ' ⭐' : fmtGeld(I.kosten);
    r.ok = I.ok; r.voll = I.voll; r.stern = I.stern; r.gesp = I.gesp;
    return r;
  }
  function aktualisiereListe() {
    for (var k in zeilen) {
      var z = zeilen[k], r = zeilenInfo(k);
      setze(z, 'sym', r.sym, function (v) { z.sym.textContent = v; });
      setze(z, 'titel', r.titel, function (v) { z.b.innerHTML = v; });
      setze(z, 'text', r.text, function (v) { z.small.innerHTML = v; });
      setze(z, 'mini', r.mini < 0 ? 'x' : Math.round(r.mini * 100), function (v) { z.mini.style.display = v === 'x' ? 'none' : ''; if (v !== 'x') z.mi.style.width = v + '%'; });
      setze(z, 'knopf', r.knopf, function (v) { z.sp.textContent = v; });
      setze(z, 'kosten', r.kosten, function (v) { z.bb.textContent = v; z.bb.style.display = v ? '' : 'none'; });
      setze(z, 'zu', r.zu, function (v) { z.el.classList.toggle('im-zu', v); });
      setze(z, 'kl', (r.voll ? 'f' : r.ok ? 'o' : 'n') + (r.stern ? 's' : ''), function (v) {
        z.btn.classList.toggle('im-fertig', v.charAt(0) === 'f'); z.btn.classList.toggle('im-nein', v.charAt(0) === 'n'); z.btn.classList.toggle('im-stern', v.charAt(1) === 's');
      });
    }
    /* erste Schritte: Finger zeigt auf den Pommes-Knopf */
    var tipp = !S.gesehen.ersteKaeufe && S.bude === 0 && S.g[0] < 4 && S.tab === 'g' && zeilen.g0 ? zeilen.g0.btn : null;
    if (tipp !== tippZeile) { if (tippZeile) tippZeile.classList.remove('im-tipp'); if (tipp) tipp.classList.add('im-tipp'); tippZeile = tipp; }
    if (S.g[0] >= 4) S.gesehen.ersteKaeufe = 1;
    /* rote Punkte an den Reitern: dort kann man gerade etwas Sinnvolles kaufen */
    var pA = false, pS = false, pG = false;
    if (S.tab !== 'a') pA = ['pers', 'schuh', 'werbung'].concat(DEKO.map(function (d) { return 'd:' + d.id; })).some(function (k) { var I = kaufInfo(k); return I.ok && (k === 'pers' || k.indexOf('d:') === 0); });
    if (S.tab !== 's') pS = LADEN.some(function (L) { return kaufInfo('s:' + L.id).ok; });
    if (S.tab !== 'g') pG = [0, 1, 2, 3, 4].some(function (g) { return !S.g[g] && kaufInfo('g' + g).ok; });
    [].forEach.call(root.querySelectorAll('.im-tab'), function (b) { var t = b.getAttribute('data-tab'); b.classList.toggle('im-punkt', t === 'a' ? pA : t === 's' ? pS : pG); });
  }
  function blitzeZeile(k) {
    var z = zeilen[k]; if (!z) return;
    z.el.classList.remove('im-blitz'); void z.el.offsetWidth; z.el.classList.add('im-blitz');
    try { z.el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { z.el.scrollIntoView(false); }
  }
  /* Halten = immer weiter kaufen */
  var halteT = 0, halteI = 0, gehalten = false;
  function halteStop() { clearTimeout(halteT); clearInterval(halteI); halteT = halteI = 0; }
  liste.addEventListener('pointerdown', function (e) {
    var b = e.target.closest('[data-kauf]'); if (!b) return;
    var k = b.getAttribute('data-kauf'); gehalten = false; halteStop();
    if (k.charAt(0) !== 'g' && k !== 'schuh' && k !== 'werbung') return;
    halteT = setTimeout(function () { halteI = setInterval(function () { if (kaufen(k, true)) { gehalten = true; b.classList.remove('im-pop'); void b.offsetWidth; b.classList.add('im-pop'); } else halteStop(); }, 130); }, 420);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { liste.addEventListener(ev, halteStop); });
  liste.addEventListener('scroll', halteStop, { passive: true });

  /* ================= Kopf ================= */
  var letzteGeld = '', hopsT = 0;
  function geldHops(gross) { if (hopsT) return; gzEl.classList.add('im-hops'); hopsT = setTimeout(function () { gzEl.classList.remove('im-hops'); hopsT = 0; }, gross ? 260 : 130); }
  function skHops() { skEl.classList.remove('im-hops'); void skEl.offsetWidth; skEl.classList.add('im-hops'); }
  function kopfAktualisieren() {
    var g = fmtGeld(S.geld); if (g !== letzteGeld) { gzEl.textContent = g; letzteGeld = g; }
    var tb = turboAn(), r = rate(S) * 60 * (tb ? 2 : 1);
    var rt = (tb ? '🚀 ' : '≈ ') + fmtGeld(r) + ' pro Minute'; if (rateEl.textContent !== rt) rateEl.textContent = rt;
    rateEl.classList.toggle('im-turbo-an', tb);
    var s = String(S.sterne); if (szEl.textContent !== s) szEl.textContent = s;
    var B = budeInfo(S.bude), bn = B.sym + ' ' + B.kurz, bs = stadt(S.bude) + ' · Bude ' + (S.bude + 1);
    if (bnEl.textContent !== bn) { bnEl.textContent = bn; bsEl.textContent = bs; }
    /* Turbo-Knopf */
    var T = S.turbo, rest = T.bis - Date.now(), tl;
    if (rest > 0) { var m = Math.floor(rest / 60000), sk = Math.floor(rest / 1000) % 60; tl = m + ':' + (sk < 10 ? '0' : '') + sk; }
    else tl = 'Turbo';
    var sm = turboEl.querySelector('small'); if (sm.textContent !== tl) sm.textContent = tl;
    tzEl.textContent = T.akkus; tzEl.style.display = T.akkus ? '' : 'none';
    turboEl.classList.toggle('im-an', rest > 0); turboEl.classList.toggle('im-leer', rest <= 0 && !T.akkus);
    mehrEl.classList.toggle('im-punkt', geschenkFaellig());   /* roter Punkt: ein Geschenk wartet */
  }
  function turboNachladen() {
    var T = S.turbo, iv = 20 * 60000, jetzt = Date.now();
    if (!T.naechster || T.naechster > jetzt + iv) T.naechster = jetzt + iv;
    var n = 0; while (jetzt >= T.naechster && n < 5000) { if (T.akkus < 5) T.akkus++; T.naechster += iv; n++; }
  }
  function turboStarten() {
    var T = S.turbo, jetzt = Date.now();
    if (!T.akkus) { var m = Math.max(1, Math.ceil((T.naechster - jetzt) / 60000)); toast('Gerade kein Turbo da. Der nächste kommt in ' + m + ' Min. – ganz von allein.'); ton('nein'); return; }
    T.akkus--; T.bis = Math.max(jetzt, T.bis) + turboDauer(S);
    ton('turbo'); vib(20); konfetti(320, 200, 20);
    toast('🚀 Turbo! Alles läuft doppelt so schnell – noch ' + Math.round((T.bis - jetzt) / 60000) + ' Minuten.');
    kopfAktualisieren(); sichern();
  }

  /* ================= Fenster (Karten) ================= */
  var ovArt = '', warteschlange = [];
  function zeigeOv(art, html) {
    var gleich = !ovEl.hidden && ovArt === art, y = ovEl.scrollTop;
    ovArt = art; ovEl.innerHTML = '<div class="im-karte"' + (gleich ? ' style="animation:none"' : '') + '>' + html + '</div>'; ovEl.hidden = false; ovEl.scrollTop = gleich ? y : 0;
  }
  var ovWartet = false;
  function hideOv() {
    ovEl.hidden = true; ovEl.innerHTML = ''; ovArt = '';
    if (startBild) { startBild.setze({ pillen: startPillen(), kacheln: startKacheln() }); return; }
    var n = warteschlange.shift();
    if (n) { ovWartet = true; setTimeout(function () { ovWartet = false; if (dead) return; if (ovEl.hidden) n(); else warteschlange.unshift(n); }, 250); }
  }
  function spaeter(f) { if (ovEl.hidden && !ovWartet && !startBild) f(); else warteschlange.push(f); }
  function zeigeWillkommen() {
    zeigeOv('willkommen', '<div class="im-gross-sym">🍟</div><h2>Willkommen auf der Imbiss-Meile!</h2>' +
      '<p class="im-leg">Hier gehört dir eine kleine Pommesbude. <b>Gäste kommen von selbst</b>, dein Team kocht und kassiert.</p>' +
      '<p class="im-leg">Du machst mit dem Geld die <b>Gerichte besser</b> (grüner Knopf „⬆ Besser“) – dann bringt jede Portion mehr.</p>' +
      '<p class="im-leg">Erledige die <b>Aufgaben</b>, sammle ⭐ Sterne und eröffne eine Bude nach der anderen.</p>' +
      '<div class="im-reihe"><button type="button" class="im-k im-gruen" data-a="zu">Los geht\'s! 🍟</button></div>');
  }
  function zeigeOffline(sek, e) {
    var max = offlineMax(S), kurz = sek > max;
    zeigeOv('offline', '<div class="im-gross-sym">💰</div><h2>Willkommen zurück!</h2>' +
      '<p class="im-leg">Du warst <b>' + fmtDauer(sek) + '</b> weg. Dein Team hat in der Zeit <b>' + fmtGeld(e) + '</b> verdient.</p>' +
      (kurz ? '<p class="im-leg" style="font-size:15px;opacity:.8">Ohne dich arbeitet dein Team bis zu ' + (max / 3600) + ' Stunden. Mit „🌙 Nachtschicht“ unter ⭐ Sterne wird es länger.</p>' : '') +
      '<div class="im-reihe"><button type="button" class="im-k im-gruen" data-a="einsammeln">💰 Einsammeln</button>' +
      (S.turbo.akkus ? '<button type="button" class="im-k im-gold im-zwei" data-a="doppelt">🚀 Doppelt einsammeln<br><small>kostet 1 Turbo</small></button>' : '') + '</div>');
    offlineBetrag = e;
  }
  var offlineBetrag = 0;
  function heute() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function gestern() { var d = new Date(Date.now() - 86400000); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function adventsTag() { var d = new Date(); return d.getMonth() === 11 && d.getDate() <= 24 ? d.getDate() : 0; }
  function adventOffen() { var d = new Date(), G = S.geschenk; if (G.jahr !== d.getFullYear()) { G.jahr = d.getFullYear(); G.advent = {}; } return G.advent; }
  function tuerLohn(t) { return { sterne: t === 24 ? 5 : t % 6 === 0 ? 3 : t % 2 ? 1 : 2, turbo: t % 3 === 0 || t === 24 ? 1 : 0 }; }
  function geschenkFaellig() {
    var at = adventsTag();
    if (at) { var A = adventOffen(); for (var t = 1; t <= at; t++) if (!A[t]) return true; return false; }
    return S.geschenk.tag !== heute();
  }
  function zeigeGeschenk() {
    var at = adventsTag();
    if (at) {
      var A = adventOffen(), h = '';
      for (var t = 1; t <= 24; t++) {
        if (A[t]) { var L = tuerLohn(t); h += '<button type="button" class="im-tuer im-auf" disabled><span>' + t + '</span><span>⭐' + L.sterne + (L.turbo ? ' 🚀' : '') + '</span></button>'; }
        else h += '<button type="button" class="im-tuer' + (t === at ? ' im-heute' : t > at ? ' im-spaeter' : '') + '" data-tuer="' + t + '"' + (t > at ? ' disabled' : '') + '>' + t + '</button>';
      }
      zeigeOv('advent', '<h2>🎄 Adventskalender</h2><p class="im-leg" style="text-align:center">Jeden Tag ein Türchen – mit ⭐ Sternen und manchmal einem 🚀 Turbo. Verpasste Türchen kannst du nachholen.</p>' +
        '<div class="im-advent">' + h + '</div><div class="im-reihe"><button type="button" class="im-k" data-a="zu">Schließen</button></div>');
      return;
    }
    var G = S.geschenk, offen = G.tag !== heute();
    if (!offen) { zeigeOv('geschenk', '<div class="im-gross-sym">🎁</div><h2>Tagesgeschenk</h2><p class="im-leg" style="text-align:center">Heute schon abgeholt – morgen gibt es das nächste! Du bist seit <b>' + G.serie + ' ' + (G.serie === 1 ? 'Tag' : 'Tagen') + '</b> dabei.</p><div class="im-reihe"><button type="button" class="im-k" data-a="zu">Schließen</button></div>'); return; }
    var serie = G.tag === gestern() ? G.serie + 1 : 1, st = Math.min(3, 1 + Math.floor((serie - 1) / 2));
    zeigeOv('geschenk', '<div class="im-geschenk-gross">🎁</div><h2>Dein Tagesgeschenk</h2><p class="im-leg" style="text-align:center">' + (serie > 1 ? 'Schon <b>' + serie + ' Tage</b> hintereinander – prima! ' : '') + 'Heute gibt es <b>⭐ ' + st + '</b> und einen <b>🚀 Turbo</b>.</p>' +
      '<div class="im-reihe"><button type="button" class="im-k im-gruen" data-a="geschenk" data-st="' + st + '" data-serie="' + serie + '">🎁 Auspacken</button></div>');
  }
  function tuerOeffnen(t) {
    var A = adventOffen(); if (A[t]) return;
    var L = tuerLohn(t); A[t] = 1; S.sterne += L.sterne; S.sterneGes += L.sterne; if (L.turbo) S.turbo.akkus = Math.min(9, S.turbo.akkus + 1);
    S.geschenk.tag = heute();
    ton('stern'); vib(15); skHops(); konfetti(320, 200, 26);
    toast('Türchen ' + t + ': ⭐ ' + L.sterne + (L.turbo ? ' und ein 🚀 Turbo' : '') + '!');
    sichern(); kopfAktualisieren(); aktualisiereListe(); zeigeGeschenk();
  }
  function zeigeBudeFertig() {
    if (!budeFertig(S)) return;
    var B = budeInfo(S.bude), N = budeInfo(S.bude + 1), neueStadt = stadt(S.bude + 1) !== stadt(S.bude);
    konfetti(320, 120, 70); ton('fanfare');
    spaeter(function () {
      zeigeOv('fertig', '<div class="im-gross-sym">🎉</div><h2>Geschafft!</h2>' +
        '<p class="im-leg">Deine ' + B.sym + ' <b>' + B.kurz + ' „' + B.name + '“</b> läuft wie geschmiert – alle Aufgaben erledigt!</p>' +
        '<p class="im-leg">Als Nächstes wartet: ' + N.sym + ' <b>' + N.kurz + ' „' + N.name + '“</b>' + (neueStadt ? ' – in einer neuen Stadt: <b>' + stadt(S.bude + 1) + '</b>!' : '.') + '</p>' +
        '<p class="im-leg" style="font-size:15px;opacity:.85">Deine ⭐ Sterne und alles aus dem Sterne-Laden nimmst du mit. Das Geld bleibt in der alten Bude' + (S.laden.start ? ' – dafür gibt es ' + fmtGeld(startgeld(S, S.bude + 1)) + ' Startgeld' : '') + '.</p>' +
        '<div class="im-reihe"><button type="button" class="im-k im-gruen" data-a="umziehen">🚚 Neue Bude eröffnen</button><button type="button" class="im-k" data-a="zu">Noch ein bisschen bleiben</button></div>');
    });
  }
  function umziehen() {
    S.geld = F(S.bude + 1) * 10 + startgeld(S, S.bude + 1);   /* ein bisschen Wechselgeld ist immer in der Kasse */ S.bude++; S.g = [1, 0, 0, 0, 0]; S.au = { pers: 1, schuh: 0, werbung: 0, deko: {} }; S.auf = []; S.verdient = 0;
    kunden = []; schlange = []; spots = [null, null, null]; team = []; tisch = [null, null]; gold = null; teile = []; teamAnpassen(); spawnT = 0.3; aufSchluessel = '';
    bgNeu = true; S.tab = 'g'; zeigeTab('g'); aufgabenZeigen(); kopfAktualisieren(); sichern();
    var B = budeInfo(S.bude);
    setTimeout(function () { konfetti(320, 60, 60); toast(B.sym + ' Willkommen in deiner neuen Bude: ' + B.kurz + ' „' + B.name + '“!', 3600); ton('fanfare'); }, 300);
    try { if (opts.onNext) opts.onNext(); } catch (e) {}
  }
  function zeigeMehr() {
    var at = adventsTag(), alt = null;
    try { alt = localStorage.getItem(KEY + '-alt'); } catch (e) {}
    zeigeOv('mehr', '<h2>☰ Mehr</h2><div class="im-menue">' +
      (startDa() ? '<button type="button" class="im-k" data-a="heim">🏠 Startbildschirm</button>' : opts.heim ? '<button type="button" class="im-k" data-a="heim">🏠 Zu allen Spielen</button>' : '') +
      '<button type="button" class="im-k" data-a="hilfe">❓ So geht\'s</button>' +
      '<button type="button" class="im-k" data-a="kalender">' + (at ? '🎄 Adventskalender' : '🎁 Tagesgeschenk') + (geschenkFaellig() ? ' – wartet auf dich!' : '') + '</button>' +
      '<button type="button" class="im-k" data-a="zahlen">📊 Meine Zahlen</button>' +
      '<button type="button" class="im-k" data-a="ton">' + (S.ton ? '🔊 Ton ist an' : '🔇 Ton ist aus') + '</button>' +
      '<button type="button" class="im-k" data-a="vib">' + (S.vib ? '📳 Wackeln ist an' : '📴 Wackeln ist aus') + '</button>' +
      (alt ? '<button type="button" class="im-k" data-a="zurueckholen">↩ Alten Spielstand zurückholen</button>' : '') +
      '<button type="button" class="im-k" data-a="vonvorn">♻️ Ganz von vorn anfangen</button>' +
      '<button type="button" class="im-k im-gruen" data-a="zu" style="justify-content:center">Weiterspielen</button></div>');
  }
  function zeigeHilfe() {
    zeigeOv('hilfe', '<h2>❓ So geht\'s</h2><div class="im-hilfe">' +
      '<p>🚶 <b>Gäste kommen von selbst</b> an die Theke. Dein Team nimmt die Bestellung auf, kocht und kassiert – ganz allein.</p>' +
      '<p>⬆ <b>Gerichte besser machen</b>: Dann bringt jede Portion mehr Geld. Bei Stufe 10, 25, 50 … gibt es einen Extra-Schub. Halte den Knopf gedrückt, um viele Stufen auf einmal zu kaufen.</p>' +
      '<p>🏪 <b>Ausbau</b>: Mehr Leute einstellen, flinke Schuhe, Werbung und schöne Sachen für die Bude.</p>' +
      '<p>📋 <b>Aufgaben</b> bringen ⭐ Sterne. Sind alle geschafft, eröffnest du die nächste Bude – Pommes, Döner, Bäckerei, Pizzeria und noch viele mehr.</p>' +
      '<p>⭐ <b>Sterne</b> gibst du unter „⭐ Sterne“ aus. Das bleibt für immer.</p>' +
      '<p>🚀 <b>Turbo</b>: Alles läuft ein paar Minuten doppelt so schnell. Kostet nichts – alle 20 Minuten kommt ein neuer dazu.</p>' +
      '<p>👆 <b>Tipp auf eine Kochstelle</b>, während dort gekocht wird – dann geht es schneller. Und siehst du einen <b>Gast mit Krone</b>, tipp ihn an!</p>' +
      '<p>🌙 Auch wenn das Spiel zu ist, <b>arbeitet dein Team weiter</b>: bis zu 2 Stunden, mit „Nachtschicht“ länger.</p>' +
      '</div><div class="im-reihe"><button type="button" class="im-k im-gruen" data-a="zu">Alles klar!</button></div>');
  }
  function zeigeZahlen() {
    zeigeOv('zahlen', '<h2>📊 Meine Zahlen</h2><div class="im-zahlen">' +
      '<span>💰 Insgesamt verdient</span><b>' + fmtGeld(S.gesamt) + '</b>' +
      '<span>🍽️ Portionen verkauft</span><b>' + fmtZahl(S.serviert) + '</b>' +
      '<span>🏪 Buden eröffnet</span><b>' + (S.bude + 1) + '</b>' +
      '<span>⭐ Sterne gesammelt</span><b>' + S.sterneGes + '</b>' +
      '<span>⏱️ Gespielt</span><b>' + fmtDauer(S.spielzeit) + '</b></div>' +
      '<div class="im-reihe"><button type="button" class="im-k im-gruen" data-a="zu">Schließen</button></div>');
  }

  /* ================= Klicks ================= */
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !root.contains(b)) return;
    if (b.hasAttribute('data-kauf')) { if (gehalten) { gehalten = false; return; } var ok = kaufen(b.getAttribute('data-kauf')); if (ok) { b.classList.remove('im-pop'); void b.offsetWidth; b.classList.add('im-pop'); } return; }
    if (b.hasAttribute('data-tab')) { zeigeTab(b.getAttribute('data-tab')); ton('tipp'); return; }
    if (b.hasAttribute('data-modus')) { S.modus = +b.getAttribute('data-modus'); [].forEach.call(liste.querySelectorAll('[data-modus]'), function (x) { x.classList.toggle('im-an', x === b); }); aktualisiereListe(); return; }
    if (b.hasAttribute('data-auf')) { aufgabeAbholen(+b.getAttribute('data-auf')); return; }
    if (b.hasAttribute('data-tuer')) { tuerOeffnen(+b.getAttribute('data-tuer')); return; }
    var a = b.getAttribute('data-a');
    if (a === 'turbo') turboStarten();
    else if (a === 'sterne') { zeigeTab('s'); }
    else if (a === 'mehr') zeigeMehr();
    else if (a === 'zu') hideOv();
    else if (a === 'heim') { sichern(); hideOv(); if (!zumStart() && opts.heim) opts.heim(); }
    else if (a === 'hilfe') zeigeHilfe();
    else if (a === 'zahlen') zeigeZahlen();
    else if (a === 'kalender') zeigeGeschenk();
    else if (a === 'ton') { S.ton = !S.ton; sichern(); zeigeMehr(); }
    else if (a === 'vib') { S.vib = !S.vib; sichern(); zeigeMehr(); }
    else if (a === 'weiter') zeigeBudeFertig();
    else if (a === 'umziehen') { hideOv(); umziehen(); }
    else if (a === 'einsammeln' || a === 'doppelt') {
      var e2 = offlineBetrag * (a === 'doppelt' ? 2 : 1); if (a === 'doppelt') S.turbo.akkus = Math.max(0, S.turbo.akkus - 1);
      S.geld += e2; S.verdient += e2; S.gesamt += e2; offlineBetrag = 0;
      hideOv(); konfetti(320, 300, 40); ton('stern'); geldHops(true); toast('💰 +' + fmtGeld(e2) + ' eingesammelt!'); kopfAktualisieren(); aktualisiereListe(); sichern();
    }
    else if (a === 'geschenk') {
      var st = +b.getAttribute('data-st'), se = +b.getAttribute('data-serie');
      S.sterne += st; S.sterneGes += st; S.turbo.akkus = Math.min(9, S.turbo.akkus + 1); S.geschenk.tag = heute(); S.geschenk.serie = se;
      hideOv(); konfetti(320, 200, 40); ton('stern'); skHops(); toast('🎁 ⭐ ' + st + ' und ein 🚀 Turbo – viel Spaß!'); kopfAktualisieren(); aktualisiereListe(); sichern();
    }
    else if (a === 'vonvorn') {
      zeigeOv('vonvorn', '<div class="im-gross-sym">♻️</div><h2>Ganz von vorn?</h2><p class="im-leg">Dann fängst du wieder mit der kleinen Pommesbude an. Dein jetziger Spielstand wird <b>zur Seite gelegt</b> – unter „☰ Mehr“ kannst du ihn jederzeit zurückholen.</p>' +
        '<div class="im-reihe"><button type="button" class="im-k" data-a="vonvornJa">♻️ Ja, von vorn</button><button type="button" class="im-k im-gruen" data-a="zu">Nein, weiterspielen</button></div>');
    }
    else if (a === 'vonvornJa' || a === 'zurueckholen') {
      var jetzt = JSON.stringify(S), alt = null; try { alt = localStorage.getItem(KEY + '-alt'); } catch (e3) {}
      var neu = a === 'vonvornJa' ? neuerStand() : ergaenzen(JSON.parse(alt || 'null'));
      neu.ton = S.ton; neu.vib = S.vib; neu.gesehen = S.gesehen; neu.geschenk = S.geschenk;
      try { localStorage.setItem(KEY + '-alt', jetzt); } catch (e4) {}
      S = neu; kunden = []; schlange = []; spots = [null, null, null]; team = []; tisch = [null, null]; gold = null; teile = []; teamAnpassen(); aufSchluessel = ''; gemeldet = {};
      bgNeu = true; zeigeTab(S.tab || 'g'); aufgabenZeigen(); kopfAktualisieren(); sichern(); hideOv();
      toast(a === 'vonvornJa' ? '♻️ Neue Pommesbude – viel Spaß! (Der alte Stand liegt unter „☰ Mehr“.)' : '↩ Dein alter Spielstand ist wieder da.', 3600);
    }
  });

  /* ================= Startbildschirm (12.12.2026) =================
     Gemeinsamer Baukasten (SpielStartbild) im Imbiss-Look: rot-weiße Markise, Pommes rot-weiß als Maskottchen,
     Knöpfe wie kleine Kreidetafeln; dahinter brutzelt deine Bude weiter. */
  var startBild = null;
  var POMMES_SVG = '<svg viewBox="0 0 140 124" aria-hidden="true">' +
    '<defs><pattern id="imbStreif" width="16" height="10" patternUnits="userSpaceOnUse"><rect width="16" height="10" fill="#fff"/><rect width="8" height="10" fill="#e0342b"/></pattern></defs>' +
    '<g fill="#ffcf3a" stroke="#9a5a08" stroke-width="2.4">' +
      '<rect x="36" y="28" width="10" height="44" rx="3" transform="rotate(-15 41 50)"/>' +
      '<rect x="48" y="16" width="10" height="54" rx="3" transform="rotate(-7 53 43)"/>' +
      '<rect x="60" y="9" width="10" height="60" rx="3" transform="rotate(1 65 39)"/>' +
      '<rect x="72" y="13" width="10" height="56" rx="3" transform="rotate(8 77 41)"/>' +
      '<rect x="84" y="22" width="10" height="48" rx="3" transform="rotate(16 89 46)"/>' +
    '</g>' +
    '<g stroke="#fff6c8" stroke-width="2" stroke-linecap="round" opacity=".8"><path d="M43 34v8M55 22v8M66 16v8M78 20v8"/></g>' +
    '<path d="M103 26 97 62" stroke="#4a1a10" stroke-width="8" stroke-linecap="round"/><path d="M103 26 97 62" stroke="#ff5a4a" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M38 60c1-8 13-11 19-5 5-4 15-2 15 5 0 6-8 8-17 8s-18-2-17-8z" fill="#e0342b" stroke="#4a1a10" stroke-width="2.4"/>' +
    '<ellipse cx="48" cy="58" rx="4" ry="2" fill="#fff" opacity=".7"/>' +
    '<path d="M70 61c1-7 12-9 17-3 5-2 12 1 11 7-1 5-8 6-14 6s-15-3-14-10z" fill="#fffbea" stroke="#4a1a10" stroke-width="2.4"/>' +
    '<path d="M20 66h100l-10 42c-.6 2.5-2.8 4-5.4 4H35.4c-2.6 0-4.8-1.5-5.4-4z" fill="url(#imbStreif)" stroke="#4a1a10" stroke-width="3" stroke-linejoin="round"/>' +
    '<rect x="15" y="61" width="110" height="10" rx="5" fill="#fff" stroke="#4a1a10" stroke-width="3"/>' +
    '<ellipse cx="70" cy="90" rx="23" ry="14" fill="#fff" stroke="#4a1a10" stroke-width="2.6"/>' +
    '<ellipse cx="61" cy="87" rx="3.2" ry="4.2" fill="#2a160c"/><ellipse cx="79" cy="87" rx="3.2" ry="4.2" fill="#2a160c"/>' +
    '<circle cx="62.2" cy="85.6" r="1.2" fill="#fff"/><circle cx="80.2" cy="85.6" r="1.2" fill="#fff"/>' +
    '<ellipse cx="54" cy="94" rx="4" ry="2.4" fill="#ff8b8b" opacity=".75"/><ellipse cx="86" cy="94" rx="4" ry="2.4" fill="#ff8b8b" opacity=".75"/>' +
    '<path d="M64 94c3 4 9 4 12 0" fill="none" stroke="#2a160c" stroke-width="2.4" stroke-linecap="round"/>' +
    '</svg>';
  function startPillen() {
    return [{ sym: '💰', wert: fmtGeld(S.geld), titel: 'Dein Geld' }, { sym: '⭐', wert: String(S.sterne), titel: 'Deine Sterne' }];
  }
  function startKacheln() {
    var at = adventsTag(), gf = geschenkFaellig();
    return [
      { sym: at ? '🎄' : '🎁', text: at ? 'Advent' : 'Geschenk', unter: gf ? 'wartet auf dich!' : 'morgen wieder', punkt: gf, bleiben: true,
        fn: function () { zeigeGeschenk(); }, farbe: ['#ff7b8c', '#e0405a', '#a82640'], titel: at ? 'Adventskalender: jeden Tag ein Türchen' : 'Jeden Tag ein Geschenk' },
      { sym: '⭐', text: 'Sterne', unter: S.sterne + ' ⭐ · zum Laden', fn: function () { zeigeTab('s'); }, farbe: ['#ffd65c', '#f4a21f', '#b56c10'], titel: 'Dauerhafte Verbesserungen für Sterne' },
      { sym: '📊', text: 'Deine Zahlen', unter: 'was du geschafft hast', bleiben: true, fn: function () { zeigeZahlen(); }, farbe: ['#7cc4ff', '#3a8ee0', '#1f5ea8'], titel: 'Statistik' },
      { sym: '❓', text: 'So geht\'s', unter: 'kurz erklärt', bleiben: true, fn: function () { zeigeHilfe(); }, farbe: ['#8fe08a', '#45b04a', '#2a7a2e'], titel: 'Spielregeln' }
    ];
  }
  function zeigeStartbild() {
    if (!window.SpielStartbild || opts.ohneStartbild || startBild) return;
    root.classList.add('im-imstart'); groesseAnpassen();
    var B = budeInfo(S.bude);
    startBild = window.SpielStartbild.zeige(root, {
      hintergrund: 'demo', z: 15, klasse: 'sb-imbiss', css: START_CSS,
      welt: { a: '#d9372b', b: '#4a1a10', c: '#ffcf5a', h: '#ffe7b8', g: ['#ffe680', '#ffb01b'], l: ['#ffd84d', '#f2a81d', '#b5730c'] },
      titel: 'Imbiss|Meile'.split('|'), titelGroesse: [56, 72],
      figurHtml: POMMES_SVG,
      unter: 'Deine eigene Imbissbude – Gäste kommen von selbst, du machst sie berühmt!',
      pillen: startPillen(),
      heim: opts.heim ? function () { sichern(); opts.heim(); } : null,
      haupt: { text: 'Spielen', unter: B.sym + ' „' + B.name + '“ · ' + stadt(S.bude) },
      kacheln: startKacheln(),
      beimZu: startEnde
    });
  }
  function startEnde() {
    if (!startBild) return;
    startBild = null; root.classList.remove('im-imstart'); groesseAnpassen();
    kopfAktualisieren(); aktualisiereListe();
    if (ovEl.hidden) { var n = warteschlange.shift(); if (n) n(); }
  }
  /* 12.12.: Zurück und 🏠 im Spiel führen zum Startbildschirm – dort weiterspielen oder etwas anderes wählen (sein Wunsch) */
  function startDa() { return !!window.SpielStartbild && !(opts && opts.ohneStartbild); }
  function zumStart() {
    if (dead || startBild || !startDa()) return false;
    sichern(); zeigeStartbild(); return !!startBild;
  }
  var START_CSS = '' +
    /* rot-weiße Markise oben, mit Bögen */
    '.sb-imbiss .sb-grund::before{content:"";position:absolute;left:0;right:0;top:0;height:50px;background:repeating-linear-gradient(90deg,#e0342b 0 30px,#fff8ee 30px 60px);' +
      '-webkit-mask:radial-gradient(circle 15px at 15px 34px,#000 97%,transparent) 0 0/30px 50px repeat-x,linear-gradient(#000,#000) 0 0/100% 34px no-repeat;' +
      'mask:radial-gradient(circle 15px at 15px 34px,#000 97%,transparent) 0 0/30px 50px repeat-x,linear-gradient(#000,#000) 0 0/100% 34px no-repeat}' +
    '.sb-imbiss .sb-oben{padding-top:calc(6px + env(safe-area-inset-top))}' +
    '.sb-imbiss .sb-heim,.sb-imbiss .sb-pille{background:rgba(74,26,16,.82);border-color:rgba(255,231,184,.5)}' +
    /* Knöpfe wie kleine Kreidetafeln im Holzrahmen */
    '.sb-imbiss .sb-kacheln{gap:14px;padding:0 4px}' +
    '.sb-imbiss .sb-kachel{background:radial-gradient(120% 90% at 30% 20%,rgba(255,255,255,.08),rgba(255,255,255,0) 60%),#2d3b34;border-radius:8px;' +
      'box-shadow:0 0 0 4px #b67c42,0 0 0 5.5px #6e4420,0 7px 0 4px #6e4420,0 12px 18px rgba(0,0,0,.35);color:#fff}' +
    '.sb-imbiss .sb-kachel:active{transform:translateY(3px);box-shadow:0 0 0 4px #b67c42,0 0 0 5.5px #6e4420,0 3px 0 4px #6e4420}' +
    '.sb-imbiss .sb-kachel::before{content:none}' +
    '.sb-imbiss .sb-ks{border-radius:50%;background:radial-gradient(circle at 40% 35%,var(--k1),var(--k2));box-shadow:inset 0 -3px 0 rgba(0,0,0,.2)}' +
    '.sb-imbiss .sb-kt b{text-shadow:0 0 1px rgba(255,255,255,.7);letter-spacing:.04em}' +
    '.sb-imbiss .sb-kt small{color:#ffe9a8;text-shadow:none;opacity:1}' +
    '.sb-imbiss .sb-los{color:#5a2a08;text-shadow:0 1px 0 rgba(255,255,255,.45)}' +
    '.sb-imbiss .sb-los b svg path{fill:#5a2a08}' +
    '.sb-imbiss .sb-figur svg{width:138px;height:122px}' +
    '.sb-kurz.sb-imbiss .sb-figur svg{width:104px;height:92px}' +
    '.sb-quer.sb-imbiss .sb-figur svg{width:84px;height:74px}';

  /* ================= Größe ================= */
  var quer = false;
  function groesseAnpassen() {
    var RW = root.clientWidth, RH = root.clientHeight; if (!RW || !RH) return;
    quer = RW >= 560 && (RW > RH * 1.4 || (RW > RH * 1.05 && RH < 520));
    root.classList.toggle('im-quer', quer);
    root.classList.toggle('im-schmal', RW < 470);
    root.classList.toggle('im-winzig', (quer ? Math.min(440, Math.max(300, RW * 0.38)) : RW) < 380);
    var kurz = quer ? RH < 430 : RH < 740;
    root.classList.toggle('im-kurz', kurz);
    root.classList.toggle('im-eng', quer && RH < 430);
    if (!quer && !root.classList.contains('im-imstart')) feld.style.height = Math.round(Math.min(RW * 0.66, RH * (kurz ? 0.36 : 0.42))) + 'px'; else feld.style.height = '';
    if (root.classList.contains('im-imstart')) feld.style.height = '';
    W = feld.clientWidth; H = feld.clientHeight; if (!W || !H) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = bgC.width = fgC.width = Math.round(W * dpr); cv.height = bgC.height = fgC.height = Math.round(H * dpr);
    sc = Math.min(W / VW, H / (VH + 12)); ox = (W - VW * sc) / 2; oy = Math.max(0, (H - (VH + 12) * sc) / 2) + 2 * sc;
    if (H / sc > VH + 60) oy = H - (VH + 30) * sc;   /* bei viel Platz: Himmel oben, Gehweg unten bleibt sichtbar */
    vx0 = -ox / sc; vx1 = (W - ox) / sc; vy0 = -oy / sc; vy1 = (H - oy) / sc;
    emoCache = {}; emoCacheN = 0; flocken.length = 0; bgNeu = true;
  }

  /* ================= Hauptschleife ================= */
  var raf = 0, letzt = 0, uiT = 0, sichernT = 0, himmelT = 0, sichtbar = document.visibilityState !== 'hidden';
  /* Akku-Schonung (12.12.2026): ruhig 30 Bilder pro Sekunde; flüssige 60 nur, solange der Finger auf dem Spiel ist.
     Man sieht keinen Unterschied, aber das Handy hat nur die halbe Arbeit und bleibt kühl. */
  var akkuT = 0, akkuFinger = -1e9;
  function akkuTipp() { akkuFinger = performance.now(); }
  ['pointerdown', 'pointermove', 'wheel'].forEach(function (n) { root.addEventListener(n, akkuTipp, { capture: true, passive: true }); });
  function akkuRuhe(now) {
    var fps = now - akkuFinger < 1500 ? 60 : 30;
    if (akkuT && now - akkuT < 1000 / fps - 4) return true;
    akkuT = now; return false;
  }
  function schleife(now) {
    raf = 0; if (dead) return;
    if (!root.isConnected) { sichern(); return; }   /* Spiel gerade nicht zu sehen (z. B. anderer Bereich in einer App): ruhen, bis resume() kommt */
    if (akkuRuhe(now)) { if (sichtbar) raf = requestAnimationFrame(schleife); return; }
    var dt = letzt ? Math.min(0.1, (now - letzt) / 1000) : 0.016; letzt = now;
    var fak = turboAn() ? 2 : 1;
    try { schritt(dt * fak); S.spielzeit += dt; zeichne(); } catch (e) { try { console.error(e); } catch (e2) {} }
    uiT += dt; sichernT += dt; himmelT += dt;
    if (uiT > 0.25) { uiT = 0; kopfAktualisieren(); aktualisiereListe(); aufgabenPruefen(); turboNachladen(); if (startBild) startBild.setze({ pillen: startPillen() }); }
    if (sichernT > 5) { sichernT = 0; sichern(); }
    if (himmelT > 60) { himmelT = 0; bgNeu = true; }
    if (sichtbar) raf = requestAnimationFrame(schleife);
  }
  function weiterlaufen() { if (!raf && !dead && sichtbar) { letzt = 0; raf = requestAnimationFrame(schleife); } }
  function nachPause() {
    /* Zeit, in der das Spiel zu war: das Team hat weitergearbeitet */
    var sek = S.t ? (Date.now() - S.t) / 1000 : 0;
    turboNachladen();
    if (sek > 4 && rate(S) > 0) {
      var e = rate(S) * Math.min(sek, offlineMax(S)) * 0.9;
      if (sek >= 90) spaeter(function () { zeigeOffline(sek, e); });
      else { S.geld += e; S.verdient += e; S.gesamt += e; }
    }
    if (geschenkFaellig() && S.geschenk.gezeigt !== heute()) { S.geschenk.gezeigt = heute(); spaeter(zeigeGeschenk); }   /* von selbst höchstens einmal am Tag */
    S.t = Date.now();
  }
  function sichtWechsel() {
    sichtbar = document.visibilityState !== 'hidden';
    if (!sichtbar) { sichern(); if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    else { nachPause(); kopfAktualisieren(); weiterlaufen(); }
  }
  document.addEventListener('visibilitychange', sichtWechsel);
  function beimVerlassen() { if (!dead) sichern(); }
  window.addEventListener('pagehide', beimVerlassen);
  var ro = null;
  if (window.ResizeObserver) { ro = new ResizeObserver(function () { groesseAnpassen(); }); ro.observe(root); } else window.addEventListener('resize', groesseAnpassen);

  /* ---- Start ---- */
  teamAnpassen(); groesseAnpassen();
  zeigeTab(S.tab || 'g'); aufgabenZeigen(); kopfAktualisieren();
  zeigeStartbild();
  if (ersterStart) { S.t = Date.now(); spaeter(zeigeWillkommen); if (geschenkFaellig()) { S.geschenk.gezeigt = heute(); spaeter(zeigeGeschenk); } }
  else nachPause();
  if (budeFertig(S)) spaeter(zeigeBudeFertig);
  sichern();
  weiterlaufen();

  function back() {
    if (ovEl.hidden) return zumStart();
    if (ovArt === 'offline') { var e2 = offlineBetrag; S.geld += e2; S.verdient += e2; S.gesamt += e2; offlineBetrag = 0; }
    hideOv(); return true;
  }
  return {
    destroy: function () {
      sichern(); dead = true; if (raf) cancelAnimationFrame(raf); halteStop(); if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); }
      if (ro) ro.disconnect(); document.removeEventListener('visibilitychange', sichtWechsel); window.removeEventListener('pagehide', beimVerlassen);
      if (root.parentNode) root.parentNode.removeChild(root);
    },
    back: back,
    zumStart: zumStart,
    busy: function () { return false; },   /* Spiele bremsen nie ein Update */
    pause: function () { sichern(); if (raf) { cancelAnimationFrame(raf); raf = 0; } },
    resume: function () { groesseAnpassen(); nachPause(); kopfAktualisieren(); weiterlaufen(); },
    _pruef: function () {   /* nur für die Testseite */
      return { S: S, team: team, kunden: kunden, rate: function () { return rate(S); }, geld: function (x) { S.geld += x; kopfAktualisieren(); aktualisiereListe(); },
        zeit: function (sek) { for (var i = 0; i < sek * 20; i++) schritt(0.05); zeichne(); }, gold: function () { goldT = 0; }, sc: sc, W: W, H: H,
        messen: function (n) { var t0 = performance.now(); for (var i = 0; i < n; i++) { schritt(0.016); zeichne(); } return (performance.now() - t0) / n; },
        offline: function (sek) { S.t = Date.now() - sek * 1000; nachPause(); }, fertig: function () { var Q = aufgaben(S.bude); for (var i = 0; i < Q.length; i++) S.auf[i] = true; aufSchluessel = ''; aufgabenZeigen(); zeigeBudeFertig(); } };
    }
  };
}

window.ImbissMeile = { start: start, _kern: { sim: sim, rate: rate, neuerStand: neuerStand, aufgaben: aufgaben, fmtGeld: fmtGeld } };
})();
