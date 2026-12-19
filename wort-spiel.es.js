// Spiele-Ecke – Wortschatz: Wörter zum Thema aus Buchstaben-Steinen wischen – die kleine Zahl auf jedem Stein zeigt,
// wie oft er noch gebraucht wird. 200 Themen, endlos viele Level, Sprichwort-Rätsel des Tages. Die Wörter stehen in wort-daten.es.js.
// 3D-Bild mit three.js (eigene Datei loch-three.js). Alles bleibt auf dem Gerät (Eintrag „spiele-ecke-wort“ im Speicher), nichts geht ins Internet.
/* 💎 Wortschatz – Teil 1: der Kern (Level-Generator, Löser, Welten)
   Jedes Level wird RÜCKWÄRTS gebaut: Erst steht ein Stapel leerer Steine da, dann wird Wort für Wort ein Weg
   „herausgenommen“ (wie beim Spielen) und mit den Buchstaben beschriftet. Der Rest fällt nach unten.
   Am Ende ist der Stapel leer – also geht jedes Level garantiert auf.
   Der Löser prüft nach jedem Wort, ob es noch aufgeht (man kann ein Wort ja auch über andere Steine wischen).
   Geht es nicht mehr, ordnen sich die Steine von selbst neu – festhängen kann man nie.
   Zahlen: unendlich viele Level, jede Welt hat 20 Level, alle 200 Level beginnt eine neue Reise. */
(function () {
'use strict';
var WS = window.Wortschatz = window.Wortschatz || {};
var K = WS.kern = {};

/* ───── Zufall (immer gleich bei gleicher Zahl) ───── */
function zufall(seed) {
  var a = seed >>> 0;
  return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hashS(s) { var h = 2166136261 >>> 0; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
function mischen(a, R) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
K.zufall = zufall; K.hash = hashS; K.mischen = mischen; K.clamp = clamp;

/* ───── Wörter ───── */
var D = null;
var BUCHST = /^[A-ZÄÖÜÑ]+$/;
function normWort(w) {
  w = String(w).toUpperCase().replace(/ß/g, 'SS').replace(/[ÁÀÂ]/g, 'A').replace(/[ÉÈÊ]/g, 'E').replace(/[ÍÌÎ]/g, 'I').replace(/[ÓÒÔ]/g, 'O').replace(/[ÚÙÛ]/g, 'U').trim();
  return WS.DATEN && WS.DATEN.sprache === 'es' ? w.replace(/Ü/g, 'U') : w;   /* Spanisch: PINGÜINO → PINGUINO (wie in spanischen Wortspielen üblich) */
}
K.normWort = normWort;
K.daten = function () {
  if (D) return D;
  var q = WS.DATEN || { themen: [], extra: '', sprueche: [] };
  D = { themen: [], wb: Object.create(null), zuThema: Object.create(null), leicht: [], sprueche: [] };
  q.themen.forEach(function (t) {
    var gesehen = Object.create(null), worte = [];
    String(t[2]).split(/\s+/).forEach(function (w) {
      w = normWort(w); if (!w || !BUCHST.test(w) || w.length < 3 || gesehen[w]) return;
      gesehen[w] = 1; D.wb[w] = 1; worte.push(w);
      (D.zuThema[w] = D.zuThema[w] || []).push(D.themen.length);
    });
    var th = { i: D.themen.length, sym: t[0], name: t[1], worte: worte.filter(function (w) { return w.length <= 9; }), alle: worte, leicht: !!t[3] };
    D.themen.push(th); if (th.leicht) D.leicht.push(th.i);
  });
  String(q.extra || '').split(/\s+/).forEach(function (w) { w = normWort(w); if (w && BUCHST.test(w) && w.length >= 3) D.wb[w] = 1; });
  (q.sprueche || []).forEach(function (s) { D.sprueche.push(String(s)); });
  return D;
};
/* Bauweise der Level: 4 = fest wie Word Tiles (Rev 85), 5 = große Wortlisten, dichter (Rev 86).
   Ein gemerktes, angefangenes Level mit anderer Bauweise wird neu gelegt. */
K.REGEL = 5;
/* Sprache der Wörter (de/en/es) – ein angefangenes Level aus einer anderen Sprache wird neu gelegt */
K.sprache = function () { return (WS.DATEN && WS.DATEN.sprache) || 'de'; };
K.istWort = function (w) { return !!K.daten().wb[w]; };
K.themenVon = function (w) { return K.daten().zuThema[w] || []; };

/* ───── Welten: je 20 Level, eigene Steine, eigener Samt, eigenes Licht ───── */
K.WELTEN = [
  { id: 'bibliothek', name: 'Biblioteca Antigua', sym: '📚', stein: 'elfenbein', schrift: ['#3c2410', '#7a4a1e'], samt: '#5b1626', rahmen: 'gold', tisch: ['holz', ['#7a4a26', '#3a1f0c']], bg: ['#3b2415', '#120904'], deko: 'buecher', ton: 0 },
  { id: 'rosen', name: 'Jardín de Rosas', sym: '🌹', stein: 'rosenquarz', schrift: ['#6a0f2c', '#a82a50'], samt: '#2f5a3a', rahmen: 'rose', tisch: ['marmor', ['#f5ece6', '#d8c3bb']], bg: ['#5a2a3a', '#1c0a12'], deko: 'rosen', ton: 2 },
  { id: 'grotte', name: 'Gruta de Caracolas', sym: '🐚', stein: 'perlmutt', schrift: ['#0f2d55', '#2a5a8a'], samt: '#0f5a66', rahmen: 'silber', tisch: ['sand', ['#e8d6b0', '#c7ad7e']], bg: ['#0c3c52', '#03141e'], deko: 'muscheln', ton: 4 },
  { id: 'bambus', name: 'Bosque de Bambú', sym: '🎋', stein: 'jade', schrift: ['#fff0c0', '#e9c060'], samt: '#3a2a14', rahmen: 'gold', tisch: ['holz', ['#c9a46a', '#8a6a3a']], bg: ['#1f4a2a', '#08180c'], deko: 'bambus', ton: 5, hellSchrift: true },
  { id: 'sternwarte', name: 'Observatorio', sym: '🔭', stein: 'lapis', schrift: ['#ffe9a8', '#e8b23a'], samt: '#141a44', rahmen: 'gold', tisch: ['schiefer', ['#3a3f52', '#1c1f2c']], bg: ['#141a3e', '#04060f'], deko: 'sterne', ton: 7, hellSchrift: true },
  { id: 'herbst', name: 'Bosque Otoñal', sym: '🍁', stein: 'bernstein', schrift: ['#3a1a04', '#6a3208'], samt: '#3f4a1a', rahmen: 'bronze', tisch: ['eiche', ['#9a6a3a', '#5a3414']], bg: ['#5a2a0e', '#1a0a02'], deko: 'blaetter', ton: 9 },
  { id: 'palast', name: 'Palacio de Mármol', sym: '🏛️', stein: 'marmor', schrift: ['#111418', '#3a4048'], samt: '#1a2f7a', rahmen: 'gold', tisch: ['marmor', ['#efeae2', '#cfc6b8']], bg: ['#2a3a6a', '#0a1028'], deko: 'kronen', ton: 0 },
  { id: 'oase', name: 'Oasis del Desierto', sym: '🌴', stein: 'tuerkis', schrift: ['#3a1a04', '#6a3a10'], samt: '#7a4a1a', rahmen: 'gold', tisch: ['terrakotta', ['#d8925a', '#9a5a2a']], bg: ['#a0521e', '#2a1004'], deko: 'laternen', ton: 2 },
  { id: 'nordlicht', name: 'Aurora Boreal', sym: '❄️', stein: 'eis', schrift: ['#0c2a5a', '#2a5aa0'], samt: '#1a3a6a', rahmen: 'silber', tisch: ['eis', ['#e8f4ff', '#b8d4ee']], bg: ['#0a2a4a', '#020a16'], deko: 'kristalle', ton: 4 },
  { id: 'schatz', name: 'Cámara del Tesoro', sym: '👑', stein: 'onyx', schrift: ['#ffe9a0', '#e0a628'], samt: '#4a0f4a', rahmen: 'gold', tisch: ['schiefer', ['#2a2228', '#100c10']], bg: ['#3a0a3a', '#0c020c'], deko: 'schaetze', ton: 7, hellSchrift: true }
];
K.LEVEL_JE_WELT = 20;
K.weltVon = function (n) { return Math.floor((Math.max(1, n) - 1) / K.LEVEL_JE_WELT); };
K.welt = function (n) { return K.WELTEN[K.weltVon(n) % K.WELTEN.length]; };
K.reise = function (n) { return Math.floor(K.weltVon(n) / K.WELTEN.length) + 1; };
K.posInWelt = function (n) { return (Math.max(1, n) - 1) % K.LEVEL_JE_WELT + 1; };

/* ───── Neuheiten: ab welchem Level was dazukommt ───── */
K.NEU = [
  { ab: 6, k: 'edel', sym: '💎', name: 'Fichas con Gema', text: 'Algunas fichas llevan una gema. Úsalas en una palabra buscada y las gemas irán a tu cámara del tesoro.' },
  { ab: 10, k: 'schatz', sym: '🧰', name: 'Nivel del Tesoro', text: 'Cada diez niveles hay un nivel del tesoro: más oro, más gemas y un cofre al final.' },
  { ab: 2, k: 'zahl', sym: '🔢', name: 'Fichas con Número', text: 'El numerito de abajo a la derecha de cada ficha indica cuántas veces se necesita todavía. Baja con cada palabra y la ficha solo desaparece al llegar a 0.' },
  { ab: 14, k: 'gold', sym: '🪙', name: 'Fichas de Oro', text: 'Las fichas de oro dan monedas extra si las usas en una palabra buscada.' },
  { ab: 18, k: 'form', sym: '🧩', name: 'Formas', text: 'A partir de ahora, algunas vitrinas tienen una forma especial: corazón, rombo, anillo y más. Las fichas siguen fijas en sus huecos, como siempre.' },
  { ab: 24, k: 'nebel', sym: '☁️', name: 'Fichas con Niebla', text: 'Bajo la niebla se esconde una letra. Cuando desaparece una ficha de al lado, la niebla se disipa.' },
  { ab: 55, k: 'doppel', sym: '🎭', name: 'Temas Dobles', text: 'De vez en cuando hay dos temas a la vez. Las palabras de ambos temas están todas mezcladas.' }
];
K.neuAb = function (k) { for (var i = 0; i < K.NEU.length; i++) if (K.NEU[i].k === k) return K.NEU[i].ab; return 1e9; };

/* ───── Formen des Stapels (Höhe je Spalte) ───── */
function form(art, W, H, R) {
  var h = [], c, m = (W - 1) / 2;
  for (c = 0; c < W; c++) {
    var v = H;
    if (art === 'pyramide') v = H - Math.round(Math.abs(c - m) * (H / 2.4) / Math.max(1, m));
    else if (art === 'tal') v = Math.ceil(H * 0.55) + Math.round(Math.abs(c - m) * (H * 0.45) / Math.max(1, m));
    else if (art === 'treppe') v = Math.ceil(H * 0.45) + Math.round(c * (H * 0.55) / Math.max(1, W - 1));
    else if (art === 'treppeL') v = Math.ceil(H * 0.45) + Math.round((W - 1 - c) * (H * 0.55) / Math.max(1, W - 1));
    else if (art === 'buckel') v = H - (Math.abs(c - m) < 0.6 ? Math.round(H * 0.3) : 0);
    else if (art === 'zinnen') v = H - (c % 2 ? 1 : 0);
    h.push(clamp(v, 1, H));
  }
  return h;
}
K.form = form;
/* Setzkasten-Formen: welche Fächer es gibt (Steine fallen hier nicht, also darf es Lücken und Überhänge geben) */
var FEST_FORMEN = ['rechteck', 'herz', 'raute', 'ring', 'kreuz', 'sanduhr', 'fliege', 'tor', 'pilz', 'welle', 'treppe', 'becher'];
function maskeForm(art, W, H) {
  var mk = [], m = (W - 1) / 2, mi = (H - 1) / 2, c, i;
  for (c = 0; c < W; c++) {
    mk.push([]);
    for (i = 0; i < H; i++) {
      var x = (c - m) / Math.max(m, 0.5), y = (i - mi) / Math.max(mi, 0.5), ax = Math.abs(x), ay = Math.abs(y), v = true;
      if (art === 'raute') v = ax + ay <= 1.01;
      else if (art === 'ring') v = !(ax < 0.55 && ay < 0.45);
      else if (art === 'kreuz') v = ax < 0.45 || ay < 0.45;
      else if (art === 'sanduhr') v = ax <= 0.3 + ay * 0.75;
      else if (art === 'fliege') v = ay <= 0.3 + ax * 0.75;
      else if (art === 'tor') v = !(ax < 0.5 && y < 0.2);
      else if (art === 'pilz') v = (y >= -0.1 && !(ax > 0.75 && y > 0.75)) || ax < 0.45;
      else if (art === 'becher') v = !(ax < 0.5 && y > -0.2) || y < -0.75;
      else if (art === 'welle') { var o = Math.round(1 + Math.sin(c * 1.6)); v = i >= o && i < o + H - 2; }
      else if (art === 'treppe') v = i >= Math.floor(c * (H - 2) / Math.max(1, W - 1)) && i < Math.floor(c * (H - 2) / Math.max(1, W - 1)) + 3;
      else if (art === 'herz') { var X = x * 1.12, Y = y + 0.15, q = X * X + Y * Y - 1; v = q * q * q - X * X * Y * Y * Y <= 0.02; }
      mk[c].push(v);
    }
  }
  /* taugt die Form? genug Fächer und alles hängt zusammen */
  var sp = mk.map(function (s) { return s.map(function (v) { return v ? { b: 'X' } : { leer: 1 }; }); }), gr = teile(sp);
  if (gr.length !== 1 || gr[0] < 8) return null;
  return mk;
}
K.maskeForm = maskeForm;
function faecher(mk) { var n = 0; mk.forEach(function (s) { s.forEach(function (v) { if (v) n++; }); }); return n; }
K.FEST_FORMEN = FEST_FORMEN;

/* ───── Schwierigkeit (sein Wunsch 16.12.2026: „irgendwie wird es schnell schwer“) ─────
   schwer = so, wie es bis Rev 80 war (alte Spielstände ohne Stufe gehören dazu); normal steigt viel langsamer an;
   leicht bleibt klein, mit fast nur geraden Wörtern. */
K.STUFEN = [
  { k: 'leicht', sym: '🌱', name: 'Fácil', text: 'Vitrinas pequeñas, casi solo palabras rectas: muy relajado' },
  { k: 'normal', sym: '🙂', name: 'Normal', text: 'Se complica muy poco a poco' },
  { k: 'schwer', sym: '🔥', name: 'Difícil', text: 'Vitrinas grandes, muchas palabras con esquinas y más fichas con número' }
];
var STUFE = 'normal';
K.stufeInfo = function (k) { for (var i = 0; i < K.STUFEN.length; i++) if (K.STUFEN[i].k === k) return K.STUFEN[i]; return null; };
K.setzeStufe = function (k) { if (K.stufeInfo(k)) STUFE = k; };
K.stufe = function () { return STUFE; };

/* ───── Plan für ein Level: Größe, Wortlängen, Wegarten, Besonderheiten ───── */
K.plan = function (n) {
  var R = zufall(hashS('plan' + n));
  var pos = K.posInWelt(n), st = STUFE;
  /* wie schnell es schwerer wird: schwer ≈ Level 50 schon halb so schwer wie es geht, normal erst ≈ Level 300, leicht nie über gut die Hälfte */
  var g = st === 'schwer' ? clamp(Math.log(n) / Math.log(2500), 0, 1) : clamp(Math.log(1 + n / 15) / Math.log(1 + 10000 / 15), 0, 1) * (st === 'leicht' ? 0.55 : 1);
  var saege = pos <= 2 ? -0.12 : pos === 10 ? 0.06 : pos === 20 ? 0.12 : pos >= 17 ? 0.05 : pos === 11 ? -0.08 : 0;
  var s = clamp(g + saege + (R() - 0.5) * 0.1, 0, 1);
  var art = 'normal';
  if (pos === 10) art = 'schatz'; else if (pos === 20 && n >= 20) art = 'meister'; else if (pos === 15 && n >= K.neuAb('doppel')) art = 'doppel';
  var W, H;
  if (n === 1) { W = 3; H = 2; } else if (n === 2) { W = 3; H = 3; } else if (n === 3) { W = 4; H = 3; } else if (n <= 6) { W = 4; H = 4; }
  else {
    W = Math.round(4 + s * 2.7 + (art === 'meister' || art === 'schatz' ? 0.7 : 0) + (R() - 0.5) * 0.8);
    H = Math.round(4 + s * 3.4 + (art !== 'normal' ? 0.7 : 0) + (R() - 0.5) * 0.8);
  }
  W = clamp(W, 3, st === 'leicht' ? 6 : 7); H = clamp(H, 2, st === 'leicht' ? 7 : 8);
  var formen = ['rechteck'];
  if (n >= 8) formen.push('rechteck', 'pyramide', 'tal');
  if (n >= 30) formen.push('treppe', 'treppeL', 'buckel');
  if (n >= 70) formen.push('zinnen');
  var fart = n < 8 ? 'rechteck' : formen[Math.floor(R() * formen.length)];
  if (W <= 3) fart = 'rechteck';
  var hoehen = form(fart, W, H, R);
  var Lmax = n <= 2 ? 4 : n <= 6 ? 5 : clamp(Math.round(5 + s * 4.2), 5, st === 'leicht' ? 7 : 9);
  var p = {
    n: n, pos: pos, s: s, art: art, W: W, H: H, form: fart, hoehen: hoehen, Lmax: Lmax, stufe: st,
    /* Anteil gerader Wörter (leicht zu sehen) */
    gerade: n <= 4 ? 1 : st === 'leicht' ? clamp(0.98 - s * 0.8, 0.5, 0.95) : st === 'normal' ? clamp(0.95 - s * 1.0, 0.15, 0.9) : clamp(0.95 - s * 1.25, 0.1, 0.9),
    /* gerade, aber von rechts nach links / unten nach oben */
    rueck: n < 30 || st === 'leicht' ? 0 : st === 'normal' ? clamp((s - 0.3) * 0.5, 0, 0.2) : clamp((s - 0.25) * 0.5, 0, 0.25),
    /* Knick-Wege dürfen schräg gehen */
    diag: n < 12 ? 0 : st === 'leicht' ? (n < 30 ? 0 : clamp((s - 0.15) * 0.6, 0, 0.2)) : st === 'normal' ? clamp((s - 0.1) * 0.8, 0, 0.5) : clamp((s - 0.1) * 0.9, 0, 0.55),
    maxWorte: art === 'meister' ? 10 : st === 'leicht' ? 8 : 9,
    glatt: st === 'leicht' ? 0.8 : st === 'normal' ? clamp(0.6 - s * 0.5, 0.15, 0.6) : 0,   /* Knick-Wörter: wie oft es geradeaus weitergeht */
    edel: 0, gold: 0, nebel: 0, fels: 0
  };
  if (n >= K.neuAb('edel')) p.edel = art === 'schatz' ? 3 : art === 'meister' ? 2 : (R() < 0.75 ? 1 : 0) + (R() < 0.2 ? 1 : 0);
  if (n >= K.neuAb('gold')) p.gold = art === 'schatz' ? 4 + Math.floor(R() * 2) : R() < 0.55 ? 1 + Math.floor(R() * 2) : 0;
  if (n >= K.neuAb('nebel') && art !== 'schatz') p.nebel = R() < 0.5 ? 1 + Math.floor(R() * (1.4 + s * 3)) : 0;
  if (n >= K.neuAb('fels') && art !== 'schatz') p.fels = R() < 0.42 ? 1 + Math.floor(R() * (1 + s * 2.2)) : 0;
  if (n === K.neuAb('edel')) p.edel = 2;
  if (n === K.neuAb('gold')) p.gold = 3;
  if (n === K.neuAb('nebel')) p.nebel = 2;
  if (n === K.neuAb('fels')) p.fels = 2;
  /* geteilte Steine (mit Zahl): so viele Kreuzungen hat das Level */
  /* Sein Wunsch 15.12.2026: Zahlen gehören zum Spiel wie bei Word Tiles – ab Level 2 in JEDEM Level mindestens eine */
  p.teilen = 0;
  if (n >= K.neuAb('zahl')) {
    var rz = R(), mei = art === 'meister' ? 1 : 0;
    p.teilen = st === 'leicht' ? clamp(1 + (s > 0.22 ? 1 : 0) + (rz < 0.25 ? 1 : 0), 1, 3)
      : st === 'normal' ? clamp(1 + Math.round(s * 4 + (rz - 0.3) * 1.6) + mei, 1, 5)
      : clamp(2 + Math.round(s * 4 + (rz - 0.3) * 1.6) + mei, 2, 6);
    if (n <= 4) p.teilen = 1;
    else if (n <= 9) p.teilen = Math.min(p.teilen, 2);
  }
  if (st === 'leicht') {   /* leicht: Nebel und Felsen nur selten und einzeln */
    if (p.nebel && n !== K.neuAb('nebel')) p.nebel = R() < 0.5 ? 1 : 0;
    if (p.fels && n !== K.neuAb('fels')) p.fels = R() < 0.5 ? 1 : 0;
  }
  /* ───── Wie im Original Word Tiles (sein Wunsch 15.12.2026, mit Bild vom Original): kleines Feld, jeder Stein bleibt fest
     in seinem Fach und wird von mehreren Wörtern gebraucht – die kleine Zahl unten rechts zählt runter.
     Nur waagerecht/senkrecht. K.REGEL = so gebaut (ältere gemerkte Level werden neu gelegt). ───── */
  p.dicht = 1; p.fest = 1; p.regel = K.REGEL; p.fels = 0; p.teilen = 0;
  var R3 = zufall(hashS('dicht' + n)), gw = st === 'leicht' ? 0.7 : st === 'normal' ? 1 : 1.15, dW, dH;
  if (n === 1) { dW = 3; dH = 2; }
  else if (n <= 5) { dW = 3; dH = 3; }
  else {
    dW = Math.round(3.3 + s * 2.4 * gw + (R3() - 0.5) * 0.9 + (art === 'meister' || art === 'schatz' ? 0.5 : 0));
    dH = Math.round(3.5 + s * 3.0 * gw + (R3() - 0.5) * 0.9 + (art !== 'normal' ? 0.5 : 0));
  }
  p.W = clamp(dW, 3, st === 'leicht' ? 4 : 5); p.H = clamp(dH, 2, st === 'leicht' ? 5 : 6);
  p.maske = null; p.form = 'rechteck'; p.formLevel = 0;
  /* Buchstaben je Stein (im Original bis über 3 – unsere Themen haben je ~36 Wörter, da sind 1,5–2 gut machbar) */
  /* Rev 86: große Wortlisten (≈ 80–100 Wörter je Thema) → Steine werden öfter mehrfach gebraucht, wie im Original */
  p.dichte = n === 1 ? 1.2 : st === 'leicht' ? 1.4 + s * 0.4 : st === 'normal' ? 1.6 + s * 0.75 : 1.75 + s * 0.9;
  p.maxWorte = (st === 'leicht' ? 8 : st === 'normal' ? 12 : 13) + (art === 'meister' ? 1 : 0);
  p.minWorte = n === 1 ? 2 : 3;
  p.Lmax = n <= 2 ? 4 : n <= 6 ? 5 : clamp(Math.round(5 + s * 3), 5, st === 'leicht' ? 6 : 8);
  /* wie gern Wörter gerade liegen (leicht zu sehen) */
  p.geradeW = st === 'leicht' ? 3 : st === 'normal' ? clamp(2.4 - s * 2.4, 0.6, 2.4) : clamp(1.2 - s * 1.6, 0, 1.2);
  p.hoehen = []; for (var hc = 0; hc < p.W; hc++) p.hoehen.push(p.H);
  /* ab und zu eine besondere Form (eigener Zufall) */
  var fa = K.neuAb('form'), R2 = zufall(hashS('fest' + n));
  if (n >= fa && art !== 'schatz' && art !== 'doppel' && (n === fa || pos === 4 || pos === 8 || pos === 13 || pos === 17 || (art === 'meister' && R2() < 0.4))) {
    var fW = clamp(p.W + 2, 5, 6), fH = clamp(p.H + 2, 5, 7), fform = null, mk = null;
    var wahl = mischen(FEST_FORMEN.slice(1), R2);
    if (n === fa) wahl = ['herz'].concat(wahl);
    for (var q = 0; q < wahl.length && !mk; q++) { mk = maskeForm(wahl[q], fW, fH); if (mk && faecher(mk) < 14) mk = null; if (mk) fform = wahl[q]; }
    if (mk) {
      p.W = fW; p.H = fH; p.form = fform; p.maske = mk; p.formLevel = 1;
      p.dichte = Math.max(1.3, p.dichte - 0.3); p.maxWorte += 1;
      p.hoehen = []; for (var hc2 = 0; hc2 < fW; hc2++) p.hoehen.push(fH);
    }
  }
  return p;
};

/* ───── Wörter für ein Thema auswählen: Summe der Längen = Zahl der Steine ───── */
function enthalten(a, b) { return a.indexOf(b) >= 0 || b.indexOf(a) >= 0; }
function waehleWorte(liste, T, Lmax, maxW, R, schon) {
  var kand = liste.filter(function (w) { return w.length <= Lmax; });
  if (!kand.length) return null;
  for (var v = 0; v < 260; v++) {
    mischen(kand, R);
    var rest = T, aus = (schon || []).slice(), wahl = [];
    for (var i = 0; i < kand.length && rest > 0; i++) {
      var w = kand[i], L = w.length;
      if (L > rest || (rest - L > 0 && rest - L < 3)) continue;
      if (aus.some(function (x) { return enthalten(x, w); })) continue;
      wahl.push(w); aus.push(w); rest -= L;
      if (wahl.length >= maxW && rest > 0) break;
    }
    if (rest === 0 && wahl.length >= 2) return wahl;
  }
  return null;
}

/* ───── Nachbarn und Gruppen im Stapel ─────
   Seit 15.12.2026 (wie Word Tiles): nur Steine, die mit einer Kante aneinanderliegen, gehören zusammen – nie schräg. */
var N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function teile(sp) {
  /* zusammenhängende Gruppen (ohne Felsen), Größe je Gruppe */
  var W = sp.length, besucht = {}, groessen = [];
  for (var c = 0; c < W; c++) for (var i = 0; i < sp[c].length; i++) {
    if (sp[c][i].fels || sp[c][i].leer || besucht[c + ',' + i]) continue;
    var st = [[c, i]], n = 0; besucht[c + ',' + i] = 1;
    while (st.length) {
      var p = st.pop(); n++;
      for (var k = 0; k < 4; k++) {
        var x = p[0] + N4[k][0], y = p[1] + N4[k][1];
        if (x < 0 || x >= W || y < 0 || y >= sp[x].length || sp[x][y].fels || sp[x][y].leer || besucht[x + ',' + y]) continue;
        besucht[x + ',' + y] = 1; st.push([x, y]);
      }
    }
    groessen.push(n);
  }
  return groessen;
}
function aufteilbar(gr, laengen) {
  /* passen die restlichen Wortlängen genau in die Gruppen? */
  var s1 = 0, s2 = 0, i;
  for (i = 0; i < gr.length; i++) s1 += gr[i];
  for (i = 0; i < laengen.length; i++) s2 += laengen[i];
  if (s1 !== s2) return false;
  if (gr.length <= 1) return true;
  var L = laengen.slice().sort(function (a, b) { return b - a; }), b = gr.slice(), z = 0;
  function rek(k) {
    if (++z > 4000) return true;
    if (k === L.length) return true;
    for (var j = 0; j < b.length; j++) {
      if (b[j] >= L[k] && (b[j] - L[k] === 0 || b[j] - L[k] >= 3)) {
        b[j] -= L[k]; if (rek(k + 1)) return true; b[j] += L[k];
        if (b[j] === L[k]) break;
      }
    }
    return false;
  }
  return rek(0);
}
function ohnePfad(sp, pfad) {
  var weg = {}, neu = [];
  pfad.forEach(function (p) { weg[p[0] + ',' + p[1]] = 1; });
  for (var c = 0; c < sp.length; c++) {
    var sp2 = [];
    for (var i = 0; i < sp[c].length; i++) {
      var z = sp[c][i];
      if (!weg[c + ',' + i]) sp2.push(z);
      else if ((z.n || 1) > 1) { var k2 = {}; for (var a in z) k2[a] = z[a]; k2.n = z.n - 1; sp2.push(k2); }   /* Zahlen-Stein: bleibt, Zahl zählt runter */
      else if (z.f) sp2.push({ leer: 1, f: 1 });   /* Setzkasten: nichts rutscht nach, das Fach bleibt leer */
    }
    neu.push(sp2);
  }
  return neu;
}
K.ohnePfad = ohnePfad;
K.teile = teile;

/* Ein Weg der Länge k durch den Stapel, passend zum Stil – und so, dass der Rest noch aufgehen kann */
var RICHT = [ /* gerade Wörter: [dc, di, Gewicht, Art] – di −1 = nach unten (so liest man) */
  [1, 0, 6, ''], [0, -1, 3.2, ''], [1, -1, 0.9, 'd'], [1, 1, 0.6, 'd'], [-1, 0, 1, 'r'], [0, 1, 1, 'r']
];
function geraderWeg(sp, k, R, p, restL) {
  var W = sp.length, start = [], c, i;
  for (c = 0; c < W; c++) for (i = 0; i < sp[c].length; i++) if (!sp[c][i].fels && !sp[c][i].leer && !sp[c][i].b) start.push([c, i]);
  mischen(start, R);
  var richt = RICHT.filter(function (r) { return r[3] !== 'd' && (r[3] !== 'r' || R() < p.rueck * 3); });
  for (var s = 0; s < start.length; s++) {
    /* Richtung nach Gewicht würfeln */
    var reihe = richt.map(function (r) { return { r: r, z: Math.pow(R(), 1 / r[2]) }; }).sort(function (a, b) { return b.z - a.z; });
    for (var q = 0; q < reihe.length; q++) {
      var r = reihe[q].r, pfad = [], ok = true;
      for (var j = 0; j < k; j++) {
        var x = start[s][0] + r[0] * j, y = start[s][1] + r[1] * j;
        if (x < 0 || x >= W || y < 0 || y >= sp[x].length || sp[x][y].fels || sp[x][y].leer || sp[x][y].b) { ok = false; break; }
        pfad.push([x, y]);
      }
      if (ok && aufteilbar(teile(ohnePfad(sp, pfad)), restL)) return pfad;
    }
  }
  return null;
}
function knickWeg(sp, k, R, schraeg, restL, budget, glatt) {
  var W = sp.length, start = [], c, i, zaehl = 0, NB = N4;   /* schräg gibt es nicht mehr */
  for (c = 0; c < W; c++) for (i = 0; i < sp[c].length; i++) if (!sp[c][i].fels && !sp[c][i].leer && !sp[c][i].b) start.push([c, i]);
  mischen(start, R);
  var drin = {}, pfad = [], gefunden = null;
  function rek() {
    if (gefunden || ++zaehl > budget) return;
    if (pfad.length === k) { if (aufteilbar(teile(ohnePfad(sp, pfad)), restL)) gefunden = pfad.slice(); return; }
    var p = pfad[pfad.length - 1], nb = mischen(NB.slice(), R);
    /* schwer: lieber Knicke als lange gerade Stücke (sonst sieht man das Wort zu leicht); leicht/normal: oft geradeaus weiter */
    if (glatt && pfad.length >= 2 && R() < glatt) {
      var dx = p[0] - pfad[pfad.length - 2][0], dy = p[1] - pfad[pfad.length - 2][1];
      for (var u = 1; u < nb.length; u++) if (nb[u][0] === dx && nb[u][1] === dy) { var tu = nb[0]; nb[0] = nb[u]; nb[u] = tu; break; }
    }
    for (var t = 0; t < nb.length; t++) {
      var x = p[0] + nb[t][0], y = p[1] + nb[t][1];
      if (x < 0 || x >= W || y < 0 || y >= sp[x].length || sp[x][y].fels || sp[x][y].leer || sp[x][y].b || drin[x + ',' + y]) continue;
      drin[x + ',' + y] = 1; pfad.push([x, y]); rek(); pfad.pop(); drin[x + ',' + y] = 0;
      if (gefunden) return;
    }
  }
  for (var s = 0; s < start.length && !gefunden && zaehl <= budget; s++) {
    drin = {}; drin[start[s][0] + ',' + start[s][1]] = 1; pfad = [start[s]]; rek();
  }
  return gefunden;
}

/* Weg, der an Stelle jx genau durch den Stein xs führt (für Kreuzungen); erst vorwärts weiter, dann rückwärts */
function durchWeg(sp, xs, jx, k, R, restL, budget, nurGerade) {
  var W = sp.length, drin = {}, pfad = new Array(k), zaehl = 0, gefunden = null, ord = [], j, NB = N4;
  pfad[jx] = xs; drin[xs[0] + ',' + xs[1]] = 1;
  for (j = jx + 1; j < k; j++) ord.push([j, j - 1]);
  for (j = jx - 1; j >= 0; j--) ord.push([j, j + 1]);
  function rek(o) {
    if (gefunden || ++zaehl > budget) return;
    if (o === ord.length) { if (aufteilbar(teile(ohnePfad(sp, pfad)), restL)) gefunden = pfad.map(function (q) { return q.slice(); }); return; }
    var jj = ord[o][0], von = pfad[ord[o][1]], nb = mischen(NB.slice(), R);
    for (var t = 0; t < nb.length; t++) {
      var x = von[0] + nb[t][0], y = von[1] + nb[t][1];
      if (x < 0 || x >= W || y < 0 || y >= sp[x].length || sp[x][y].fels || sp[x][y].leer || sp[x][y].b || drin[x + ',' + y]) continue;
      drin[x + ',' + y] = 1; pfad[jj] = [x, y]; rek(o + 1); drin[x + ',' + y] = 0;
      if (gefunden) return;
    }
  }
  rek(0);
  return gefunden;
}

/* ───── Bauen: Stapel mit Höhen + Wörter → beschriftete Steine ───── */
function baue(hoehen, worte, p, R, felsVorgabe) {
  var W = hoehen.length, mk = p.maske, fest = !!p.fest, schwerArt = !p.stufe || p.stufe === 'schwer';
  for (var v = 0; v < 120; v++) {
    var sp = [], start = [], c, i;
    for (c = 0; c < W; c++) { sp.push([]); start.push([]); for (i = 0; i < hoehen[c]; i++) {
        /* Maske: 1/true = Stein, 2 = leeres Fach, 0/false = gar kein Fach (Loch in der Form) */
        var mv = mk && mk[c] ? mk[c][i] : 1, z = mv === 2 ? { leer: 1, f: 1 } : !mv ? { leer: 1 } : { b: '', c0: c, i0: i };
        if (fest && !z.leer) z.f = 1;
        sp[c].push(z); start[c].push(z);
      } }
    /* Felsen: entweder vorgegeben (beim Neu-Ordnen) oder zufällig, nie zwei nebeneinander und nicht ganz oben */
    if (felsVorgabe) felsVorgabe.forEach(function (f) { if (start[f[0]] && start[f[0]][f[1]] && !start[f[0]][f[1]].leer) start[f[0]][f[1]].fels = 1; });
    else if (p.fels) {
      var plaetze = [];
      for (c = 0; c < W; c++) for (i = 0; i < hoehen[c] - 1; i++) if (!start[c][i].leer) plaetze.push([c, i]);
      mischen(plaetze, R);
      var gesetzt = [];
      for (var f = 0; f < plaetze.length && gesetzt.length < p.fels; f++) {
        var pl = plaetze[f];
        if (gesetzt.some(function (g) { return Math.abs(g[0] - pl[0]) <= 1 && Math.abs(g[1] - pl[1]) <= 1; })) continue;
        start[pl[0]][pl[1]].fels = 1; gesetzt.push(pl);
      }
    }
    var reihe = mischen(worte.slice(), R), loesung = [], ok = true;
    /* lange Wörter lieber früh herausnehmen (dann gibt es weniger Sackgassen) */
    if (R() < 0.5) reihe.sort(function (a, b) { return b.length - a.length; });
    /* Kreuzungen: so viele Buchstaben mehr, als Steine da sind. Ein früheres Wort (Geber) lässt einen Stein liegen,
       ein späteres Wort (Nehmer) muss genau durch diesen Stein – mit demselben Buchstaben */
    var zellen = 0; start.forEach(function (s) { s.forEach(function (z) { if (!z.fels && !z.leer) zellen++; }); });
    var S = reihe.reduce(function (a, x) { return a + x.length; }, 0) - zellen;
    if (S < 0) return null;
    if (S > 0 && v >= 40) return null;   /* mit Kreuzungen nicht ewig probieren */
    var geber = {}, nehmer = {}, belegt = {};
    if (S > 0) {
      var paare = [];
      for (var a1 = 0; a1 < reihe.length; a1++) for (var b1 = a1 + 1; b1 < reihe.length; b1++) {
        for (var ja = 0; ja < reihe[a1].length; ja++) for (var jb = 0; jb < reihe[b1].length; jb++) if (reihe[a1][ja] === reihe[b1][jb]) paare.push([a1, b1, ja, jb]);
      }
      mischen(paare, R);
      /* jedes Wort gibt höchstens einmal und nimmt höchstens einmal (an verschiedenen Buchstaben) – so entstehen Ketten */
      var zahl = 0, g0 = {}, n0 = {};
      for (var q = 0; q < paare.length && zahl < S; q++) {
        var pa = paare[q];
        if (g0[pa[0]] || n0[pa[1]]) continue;
        if (n0[pa[0]] && n0[pa[0]].j === pa[2]) continue;
        if (g0[pa[1]] && g0[pa[1]].j === pa[3]) continue;
        g0[pa[0]] = { j: pa[2], an: pa[1] }; n0[pa[1]] = { j: pa[3] }; zahl++;
      }
      if (zahl < S) return null;   /* so viele Kreuzungen geben die Wörter nicht her */
      /* der Nehmer kommt gleich nach seinem Geber dran – dann liegt der Kreuzungs-Stein noch frei */
      var ord = [];
      for (var k0 = 0; k0 < reihe.length; k0++) { if (n0[k0]) continue; for (var kk = k0; kk != null; kk = g0[kk] ? g0[kk].an : null) ord.push(kk); }
      var neuPos = {}; ord.forEach(function (k, x) { neuPos[k] = x; });
      reihe = ord.map(function (k) { return reihe[k]; });
      Object.keys(g0).forEach(function (k) { geber[neuPos[k]] = { j: g0[k].j, an: neuPos[g0[k].an] }; });
      Object.keys(n0).forEach(function (k) { nehmer[neuPos[k]] = { j: n0[k].j, schl: null }; });
    }
    var verbrauch = reihe.map(function (x, k) { return x.length - (geber[k] ? 1 : 0); });
    var spiel = sp.map(function (s) { return s.slice(); });
    if (!aufteilbar(teile(spiel), verbrauch)) continue;
    for (var w = 0; w < reihe.length; w++) {
      var wort = reihe[w], restL = verbrauch.slice(w + 1);
      /* Geber: beim Prüfen zählt der Kreuzungs-Stein schon als weg – dafür braucht der Nehmer einen Stein weniger */
      if (geber[w]) restL[geber[w].an - w - 1] -= 1;
      var pfad = null;
      if (nehmer[w]) {
        /* durch den liegen gebliebenen Stein des Gebers */
        var xs = null;
        for (c = 0; c < W && !xs; c++) for (i = 0; i < spiel[c].length; i++) { var zz = spiel[c][i]; if (zz.c0 + ',' + zz.i0 === nehmer[w].schl) { xs = [c, i]; break; } }
        /* leicht/normal: Kreuzungs-Wörter nur selten schräg (sonst sind sie schwer zu sehen) */
        if (xs) pfad = durchWeg(spiel, xs, nehmer[w].j, wort.length, R, restL, 1500, !schwerArt && v < 60 && R() >= p.diag);
      } else {
        if (R() < p.gerade) pfad = geraderWeg(spiel, wort.length, R, p, restL);
        if (!pfad) pfad = knickWeg(spiel, wort.length, R, R() < p.diag, restL, 900, p.glatt);
        /* schwer: notfalls schräg. leicht/normal: lieber noch mal ohne Schräge suchen, schräg erst, wenn es lange nicht klappt */
        if (!pfad) pfad = knickWeg(spiel, wort.length, R, schwerArt || v >= 60, restL, 2500, p.glatt);
      }
      if (!pfad) { ok = false; break; }
      for (var j = 0; j < pfad.length; j++) spiel[pfad[j][0]][pfad[j][1]].b = wort[j];
      if (geber[w]) {
        var gz = spiel[pfad[geber[w].j][0]][pfad[geber[w].j][1]];
        gz.n = 2; nehmer[geber[w].an].schl = gz.c0 + ',' + gz.i0;
      }
      loesung.push({ w: wort, pfad: pfad });
      spiel = ohnePfad(spiel, pfad);
    }
    if (!ok) continue;
    var spalten = start.map(function (s) { return s.map(function (z) { if (z.leer) return z.f ? { leer: 1, f: 1 } : { leer: 1 }; var o = { b: z.fels ? '' : z.b, fels: z.fels ? 1 : 0 }; if (z.n > 1) o.n = z.n; if (z.f) o.f = 1; return o; }); });
    return { spalten: spalten, loesung: loesung };
  }
  return null;
}
K.baue = baue;

/* Besonderheiten verteilen (Edelstein, Gold, Nebel) – nie auf Felsen, Nebel nie auf dem ersten Lösungswort */
function verzieren(L, p, R) {
  var frei = [], c, i, erst = {};
  if (L.loesung[0]) L.loesung[0].pfad.forEach(function (q) { erst[q[0] + ',' + q[1]] = 1; });
  for (c = 0; c < L.spalten.length; c++) for (i = 0; i < L.spalten[c].length; i++) if (!L.spalten[c][i].fels && !L.spalten[c][i].leer) frei.push([c, i]);
  mischen(frei, R);
  var k = 0;
  function nimm(n, feld, bed) {
    for (var t = 0; t < frei.length && n > 0; t++) {
      var q = frei[(k + t) % frei.length], z = L.spalten[q[0]][q[1]];
      if (z.edel || z.gold || z.nebel || (bed && !bed(q))) continue;
      z[feld] = 1; n--;
    }
    k += 3;
  }
  nimm(p.edel, 'edel');
  nimm(p.gold, 'gold');
  var nmax = Math.min(p.nebel, Math.floor(frei.length * 0.25));
  nimm(nmax, 'nebel', function (q) { return !erst[q[0] + ',' + q[1]]; });
}

/* ───── Wie leicht verrennt man sich? ─────
   Probespieler: nimmt irgendein gerade legbares Wort, und zwar auf dem geradesten Weg (so wie Menschen schauen).
   Gezählt wird, wie oft man danach festsitzt. Der Level-Bauer nimmt von mehreren Entwürfen den robustesten. */
function knicke(p) { var k = 0; for (var j = 2; j < p.length; j++) if (p[j - 1][0] - p[j - 2][0] !== p[j][0] - p[j - 1][0] || p[j - 1][1] - p[j - 2][1] !== p[j][1] - p[j - 1][1]) k++; return k; }
function wackel(sp0, worte, R, spiele) {
  var st = 0;
  for (var s = 0; s < spiele; s++) {
    var sp = sp0, offen = worte.slice();
    while (offen.length) {
      var kand = [];
      for (var j = 0; j < offen.length; j++) {
        var wg = wegeFuer(sp, offen[j], 8); if (!wg.length) continue;
        var best = wg[0], bk = knicke(wg[0]) + R() * 0.6;
        for (var t = 1; t < wg.length; t++) { var k = knicke(wg[t]) + R() * 0.6; if (k < bk) { bk = k; best = wg[t]; } }
        kand.push([offen[j], best]);
      }
      if (!kand.length) { st++; break; }
      var m = kand[Math.floor(R() * kand.length)];
      sp = ohnePfad(sp, m[1]); offen.splice(offen.indexOf(m[0]), 1);
      if (offen.length && K.loese(sp, offen, 1500) === null) { st++; break; }
    }
  }
  return st / spiele;
}
K.wackel = wackel;
function robusteste(b, hoehen, worte, p, R, n) {
  if (worte.length < 3) return b;
  var bestB = b, bestW = wackel(b.spalten, worte, R, 8), runden = n < 12 ? 12 : n < 100 ? 6 : 3;   /* am Anfang (wo es schnell geht) besonders gründlich */
  for (var v = 0; v < runden && bestW > 0; v++) {
    var b2 = baue(hoehen, worte, p, R); if (!b2) continue;
    var w2 = wackel(b2.spalten, worte, R, 8);
    if (w2 < bestW) { bestW = w2; bestB = b2; }
  }
  bestB.wackel = bestW;
  return bestB;
}
/* Rettung, wenn man doch festsitzt: zwei Steine tauschen, damit es wieder aufgeht (höchstens msMax Millisekunden suchen) */
K.tauschRettung = function (sp, offen, msMax, seed) {
  var t0 = Date.now(), z = [], R = zufall(seed || 1);
  sp.forEach(function (s, c) { s.forEach(function (q, i) { if (!q.fels && !q.leer) z.push([c, i]); }); });
  var paare = [];
  for (var a = 0; a < z.length; a++) for (var b = a + 1; b < z.length; b++) if (sp[z[a][0]][z[a][1]].b !== sp[z[b][0]][z[b][1]].b) paare.push([z[a], z[b]]);
  mischen(paare, R);
  for (var k = 0; k < paare.length; k++) {
    if (Date.now() - t0 > (msMax || 150)) return null;
    var A = paare[k][0], B = paare[k][1], s2 = sp.map(function (s) { return s.slice(); });
    s2[A[0]][A[1]] = sp[B[0]][B[1]]; s2[B[0]][B[1]] = sp[A[0]][A[1]];
    var r = K.loese(s2, offen, 700);
    if (r && r !== 'weiss-nicht') return { a: A, b: B, spalten: s2 };
  }
  return null;
};

/* ───── Legen wie bei Word Tiles (seit Rev 85) ─────
   Wenige Steine, jedes weitere Wort benutzt schon liegende Buchstaben mit. Läuft ein Wort durch einen Stein,
   zählt seine Zahl eins hoch. Jedes Wort hat seinen eigenen Weg – darum geht das Level in jeder Reihenfolge auf
   (nimmt man ein Wort über andere Steine, prüft der Löser und hilft notfalls). */
function istFach(mk, c, i) { if (c < 0 || c >= mk.length || i < 0 || i >= mk[c].length) return false; var v = mk[c][i]; return v === true || v === 1; }
function dichtZellen(mk) { var z = []; for (var c = 0; c < mk.length; c++) for (var i = 0; i < mk[c].length; i++) if (istFach(mk, c, i)) z.push([c, i]); return z; }
function rechteckMaske(W, H) { var mk = []; for (var c = 0; c < W; c++) { mk.push([]); for (var i = 0; i < H; i++) mk[c].push(1); } return mk; }
K.rechteckMaske = rechteckMaske;
/* alle Wege für ein Wort, die zu den schon liegenden Buchstaben passen (gerade zuerst) */
function dichtWege(w, mk, buch, R, cap, budget) {
  var aus = [], zaehl = 0, drin = {}, pfad = [], gesehen = {};
  function frei(c, i, ch) { if (!istFach(mk, c, i)) return false; var b = buch[c + ',' + i]; return b === undefined || b === ch; }
  function dazu(p) { var k = p.map(function (q) { return q[0] + ',' + q[1]; }).join(';'); if (!gesehen[k]) { gesehen[k] = 1; aus.push(p.map(function (q) { return q.slice(); })); } }
  /* Anker: schon liegende Buchstaben, die im Wort vorkommen – von dort aus in beide Richtungen weiter.
     Nachbarn mit passendem Buchstaben zuerst: so teilen sich die Wörter möglichst viele Steine (wie im Original) */
  var anker = [];
  for (var key in buch) { var xy = key.split(','), cx = +xy[0], cy = +xy[1]; for (var j0 = 0; j0 < w.length; j0++) if (w[j0] === buch[key]) anker.push([cx, cy, j0]); }
  if (anker.length) {
    mischen(anker, R);
    var proAnker = Math.max(3, Math.ceil(cap / anker.length)), gef = 0;
    anker.forEach(function (a) {
      /* gerade durch den Anker */
      N4.forEach(function (d) {
        var p = [], ok = true;
        for (var j = 0; j < w.length; j++) { var x = a[0] + d[0] * (j - a[2]), y = a[1] + d[1] * (j - a[2]); if (!frei(x, y, w[j])) { ok = false; break; } p.push([x, y]); }
        if (ok) dazu(p);
      });
    });
    for (var s = 0; s < anker.length && zaehl <= budget; s++) {
      var a = anker[s], pf = new Array(w.length), dr = {}, ord = [], jj;
      pf[a[2]] = [a[0], a[1]]; dr[a[0] + ',' + a[1]] = 1; gef = 0;
      for (jj = a[2] + 1; jj < w.length; jj++) ord.push([jj, jj - 1]);
      for (jj = a[2] - 1; jj >= 0; jj--) ord.push([jj, jj + 1]);
      (function rekA(o) {
        if (gef >= proAnker || ++zaehl > budget) return;
        if (o === ord.length) { if (knicke(pf) > 0) { dazu(pf); gef++; } return; }
        var ziel = ord[o][0], von = pf[ord[o][1]], nb = mischen(N4.slice(), R).map(function (d) { var x = von[0] + d[0], y = von[1] + d[1]; return [x, y, buch[x + ',' + y] === w[ziel] ? 1 : 0]; });
        nb.sort(function (u, v) { return v[2] - u[2]; });
        for (var t = 0; t < 4; t++) {
          var x = nb[t][0], y = nb[t][1], k = x + ',' + y;
          if (dr[k] || !frei(x, y, w[ziel])) continue;
          dr[k] = 1; pf[ziel] = [x, y]; rekA(o + 1); dr[k] = 0;
          if (gef >= proAnker || zaehl > budget) return;
        }
      })(0);
    }
    if (aus.length) return aus;
  }
  var starts = mischen(dichtZellen(mk).filter(function (q) { return frei(q[0], q[1], w[0]); }), R);
  starts.forEach(function (q) {
    N4.forEach(function (d) {
      var p = [], ok = true;
      for (var j = 0; j < w.length; j++) { var x = q[0] + d[0] * j, y = q[1] + d[1] * j; if (!frei(x, y, w[j])) { ok = false; break; } p.push([x, y]); }
      if (ok) aus.push(p);
    });
  });
  function rek() {
    if (aus.length >= cap || ++zaehl > budget) return;
    if (pfad.length === w.length) { if (knicke(pfad) > 0) aus.push(pfad.slice()); return; }
    var p = pfad[pfad.length - 1], nb = mischen(N4.slice(), R);
    for (var t = 0; t < 4; t++) {
      var x = p[0] + nb[t][0], y = p[1] + nb[t][1], k = x + ',' + y;
      if (drin[k] || !frei(x, y, w[pfad.length])) continue;
      drin[k] = 1; pfad.push([x, y]); rek(); pfad.pop(); drin[k] = 0;
      if (aus.length >= cap || zaehl > budget) return;
    }
  }
  for (var s = 0; s < starts.length && aus.length < cap && zaehl <= budget; s++) { drin = {}; drin[starts[s][0] + ',' + starts[s][1]] = 1; pfad = [starts[s]]; rek(); }
  return aus;
}
/* quellen: Wortlisten (Doppel-Level: zwei Themen abwechselnd); o: dichte, maxWorte, minWorte, Lmax, geradeW;
   o.feste = genau diese Wörter legen (Neu-Ordnen, Tagesrätsel), o.luecken = nicht gebrauchte Fächer bleiben leer */
function dichtLegen(mk, quellen, o, R) {
  var zellen = dichtZellen(mk), C = zellen.length, buch = {}, anz = {}, gelegt = [], benutzt = {}, nbZahl = {};
  if (!C) return null;
  zellen.forEach(function (q) { var k = 0; N4.forEach(function (d) { if (istFach(mk, q[0] + d[0], q[1] + d[1])) k++; }); nbZahl[q[0] + ',' + q[1]] = k; });
  var fest = o.feste ? o.feste.slice() : null, offenZ = C, summe = 0, zielS = Math.round(C * (o.dichte || 1.3));
  var maxW = fest ? fest.length : o.maxWorte, Lmax = o.Lmax || 9;
  var erwartet = fest ? fest.length : clamp(Math.round(zielS / 4.6), o.minWorte || 2, maxW);
  for (var k = 0; k < maxW; k++) {
    if (!fest && offenZ === 0 && summe >= zielS && gelegt.length >= (o.minWorte || 2)) break;
    /* so viele neue Steine sollte dieses Wort belegen, damit am Ende alles belegt UND dicht genug ist */
    var need = fest ? offenZ / Math.max(1, fest.length - k) : offenZ / Math.max(1, Math.round(Math.max(offenZ, zielS - summe) / 4.4)), kand;
    if (fest) kand = [fest[k]];
    else {
      var q = quellen[quellen.length > 1 ? k % quellen.length : 0];
      kand = mischen(q.filter(function (w) { return w.length <= Lmax && w.length <= C && !benutzt[w] && !gelegt.some(function (g) { return enthalten(g.w, w); }); }), R);
      /* große Wortlisten: lieber Wörter, die Buchstaben mit den schon liegenden teilen (so werden Steine öfter mehrfach gebraucht) */
      if (gelegt.length && kand.length > 40) {
        var da = {}; for (var bk in buch) da[buch[bk]] = 1;
        kand = kand.map(function (w) { var tr = 0, ges = {}; for (var j = 0; j < w.length; j++) if (da[w[j]] && !ges[w[j]]) { ges[w[j]] = 1; tr++; } return { w: w, s: tr / Math.sqrt(w.length) + R() * 0.7 }; })
          .sort(function (x, y) { return y.s - x.s; }).map(function (x) { return x.w; });
      }
      kand = kand.slice(0, 40);
    }
    var best = null, bestS = -1e9;
    for (var a = 0; a < kand.length; a++) {
      var w = kand[a], wege = dichtWege(w, mk, buch, R, 40, 1200);
      for (var t = 0; t < wege.length; t++) {
        var pf = wege[t], neu = 0, rand = 0;
        for (var j = 0; j < pf.length; j++) { var key = pf[j][0] + ',' + pf[j][1]; if (buch[key] === undefined) { neu++; if (nbZahl[key] <= 2) rand++; } }
        var alt = pf.length - neu;
        if (!fest && gelegt.length && !alt) continue;   /* jedes weitere Wort hängt an schon liegenden Buchstaben */
        if (!fest && offenZ - neu > (maxW - k - 1) * Lmax) continue;
        var kn = knicke(pf), sc = -Math.abs(neu - need) * 1.2 + alt * 1.0 + rand * 0.6 + R() * 1.2;
        if (fest && gelegt.length && !alt) sc -= 3;
        if (o.geradeW) {
          sc += kn === 0 ? o.geradeW : kn === 1 ? o.geradeW * 0.35 : -o.geradeW * 0.15 * (kn - 1);
          if (kn === 0 && (pf[1][0] < pf[0][0] || pf[1][1] > pf[0][1])) sc -= o.geradeW * 0.6;   /* gerade, aber rückwärts zu lesen */
        }
        if (sc > bestS) { bestS = sc; best = { w: w, pfad: pf, neu: neu }; }
      }
    }
    if (!best) { if (!fest && offenZ === 0 && gelegt.length >= (o.minWorte || 2)) break; return null; }
    best.pfad.forEach(function (q, j) { var key = q[0] + ',' + q[1]; buch[key] = best.w[j]; anz[key] = (anz[key] || 0) + 1; });
    offenZ -= best.neu; summe += best.w.length; benutzt[best.w] = 1;
    gelegt.push({ w: best.w, pfad: best.pfad });
  }
  if (gelegt.length < (fest ? fest.length : o.minWorte || 2)) return null;
  if (offenZ > 0 && !o.luecken) return null;
  var spalten = mk.map(function (s, c) {
    return s.map(function (v, i) {
      var key = c + ',' + i;
      if (istFach(mk, c, i)) { if (!anz[key]) return { leer: 1, f: 1 }; var z = { b: buch[key], fels: 0, f: 1 }; if (anz[key] > 1) z.n = anz[key]; return z; }
      return v === 2 ? { leer: 1, f: 1 } : { leer: 1 };
    });
  });
  return { spalten: spalten, loesung: gelegt, worte: gelegt.map(function (g) { return g.w; }), luecken: offenZ };
}
K.dichtLegen = dichtLegen;
function waehleDicht(kand, R) {
  kand.sort(function (a, b) { return b.dichte - a.dichte; });
  var best = null, bestS = -1e9;
  for (var k = 0; k < kand.length && k < 2; k++) {
    var b = kand[k], wk = b.worte.length >= 3 ? wackel(b.spalten, b.worte, R, 4) : 0, sc = b.dichte - wk * 1.2;
    if (sc > bestS) { bestS = sc; best = b; best.wackel = wk; }
  }
  return best;
}

/* ───── Ein Level bauen ───── */
var cache = {};
K.level = function (n) {
  n = Math.max(1, Math.floor(n));
  var ck = STUFE + n;   /* jede Stufe hat ihre eigenen Level */
  if (cache[ck]) return kopie(cache[ck]);
  var d = K.daten(), p = K.plan(n), R = zufall(hashS('lv' + n));
  var TH = d.themen.length, L = null, versuch = 0;
  var runde = Math.floor((n - 1) / Math.max(1, TH)), reihe = mischen(d.themen.map(function (t) { return t.i; }), zufall(hashS('runde' + runde)));
  var ersteThemen = n <= 20 && d.leicht.length ? mischen(d.leicht.slice(), zufall(hashS('leicht' + n))) : null;
  var tStart = Date.now();
  while (!L && versuch < 30) {
    /* Form will nicht: dann eben ein Rechteck (nie ein Level ohne Lösung, nie lange warten) */
    if (p.maske && (versuch >= 6 || Date.now() - tStart > 900)) { p.maske = null; p.formLevel = 0; p.form = 'rechteck'; p.W = Math.min(p.W, 5); p.H = Math.min(p.H, 6); }
    /* zur Not etwas weniger dicht */
    if (versuch === 12 || versuch === 20) p.dichte = Math.max(1.15, p.dichte - 0.25);
    var mk = p.maske || rechteckMaske(p.W, p.H);
    var th1 = ersteThemen ? ersteThemen[versuch % ersteThemen.length] : reihe[((n - 1) % TH + versuch) % TH];
    var themen = [th1], quellen = [d.themen[th1].worte], gruppe = null;
    if (p.art === 'doppel') {
      var th2 = reihe[((n - 1) % TH + versuch + Math.floor(TH / 2)) % TH];
      if (th2 !== th1) { themen = [th1, th2]; quellen.push(d.themen[th2].worte); }
    }
    versuch++;
    /* mehrere Entwürfe, der dichteste (und am wenigsten verwirrende) gewinnt */
    var kandB = [], tB = Date.now(), zellN = dichtZellen(mk).length;
    for (var t = 0; t < 10 && Date.now() - tB < 150 && !(kandB.length && Date.now() - tStart > 450); t++) {
      var bx = dichtLegen(mk, quellen, p, R); if (!bx) continue;
      var sl = 0; bx.worte.forEach(function (w) { sl += w.length; }); bx.dichte = sl / zellN; kandB.push(bx);
      if (bx.dichte >= p.dichte) break;
    }
    if (!kandB.length) continue;
    var b = waehleDicht(kandB, R);
    if (themen.length > 1) { gruppe = {}; b.worte.forEach(function (w, k) { gruppe[w] = k % 2; }); }
    L = { n: n, art: p.art, plan: p, themen: themen.map(function (i) { return { i: i, sym: d.themen[i].sym, name: d.themen[i].name }; }), gruppe: gruppe,
      worte: anzeigeReihe(b.worte, R), W: mk.length, spalten: b.spalten, loesung: b.loesung, welt: K.weltVon(n) };
  }
  if (!L) return null;
  verzieren(L, p, R);
  nummern(L.spalten, 1);
  cache[ck] = L;
  return kopie(L);
};
/* jeder Stein bekommt eine feste Nummer: so findet die 3D-Welt ihn wieder, auch wenn seine Zahl runterzählt */
function nummern(sp, ab) { var id = ab; sp.forEach(function (s) { s.forEach(function (z) { if (!z.leer) z.id = id++; }); }); }
K.nummern = nummern;
function anzeigeReihe(worte, R) {
  /* oben angezeigt: kurz vor lang, gleich lange gemischt */
  return mischen(worte.slice(), R).sort(function (a, b) { return a.length - b.length; });
}
function kopie(L) { return JSON.parse(JSON.stringify(L)); }

/* ───── Rätsel des Tages: ein Sprichwort mit Lücken ───── */
K.tagesNummer = function (d) { d = d || new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
K.tagesRaetsel = function (tag) {
  var d = K.daten(); if (!d.sprueche.length) return null;
  var R = zufall(hashS('tag' + tag)), perm = mischen(d.sprueche.map(function (s, i) { return i; }), zufall(hashS('sprueche' + Math.floor(tag / d.sprueche.length))));
  for (var v = 0; v < d.sprueche.length; v++) {
    var satz = d.sprueche[perm[(tag + v) % d.sprueche.length]];
    var teile0 = satz.split(/\s+/), kand = [];
    /* nur Wörter, die mit Buchstaben anfangen und danach höchstens Satzzeichen haben (nicht „don't“, „¿Quién“) */
    teile0.forEach(function (t, i) { if (!/^[A-Za-zÄÖÜäöüßÑñÁÉÍÓÚáéíóú]+[^A-Za-zÄÖÜäöüßÑñÁÉÍÓÚáéíóú]*$/.test(t)) return; var w = normWort(t.replace(/[^A-Za-zÄÖÜäöüßÑñÁÉÍÓÚáéíóú]/g, '')); if (w.length >= 3 && w.length <= 9 && BUCHST.test(w)) kand.push({ i: i, w: w }); });
    if (kand.length < 2) continue;
    kand.sort(function (a, b) { return b.w.length - a.w.length || a.i - b.i; });
    var wahl = [], summe = 0;
    for (var k = 0; k < kand.length && wahl.length < 5; k++) {
      if (summe + kand[k].w.length > 30) continue;
      if (wahl.some(function (x) { return x.w === kand[k].w; })) continue;
      wahl.push(kand[k]); summe += kand[k].w.length;
    }
    if (wahl.length < 2 || summe < 8) continue;   /* auch kurze Sprichwörter wie „No pain, no gain“ */
    /* wie Word Tiles: Feld etwas kleiner als die Buchstaben-Zahl, die Wörter teilen sich Steine */
    var p = { n: 0, fest: 1, dicht: 1, regel: K.REGEL, stufe: 'normal', geradeW: 1.6, fels: 0 };
    var worte = wahl.map(function (x) { return x.w; }).sort(function (a, b) { return b.length - a.length; });
    var b = null, bL = 1e9, zellZiel;
    for (var t = 0; t < 18 && (bL > 0 || !b); t++) {
      /* erst eng wie Word Tiles; passen die Wörter nicht (wenig gemeinsame Buchstaben), wird das Feld etwas größer */
      if (b && t >= 6) break;
      zellZiel = Math.max(9, Math.round(summe / (t < 6 ? 1.35 : t < 12 ? 1.15 : 0.95)));
      var W = clamp(Math.round(Math.sqrt(zellZiel * 0.85)) + (t % 3 === 2 ? 1 : 0), 3, 5), H = clamp(Math.round(zellZiel / W), 3, 6);
      if (worte[0].length > W * H) continue;
      var b1 = dichtLegen(rechteckMaske(W, H), null, { feste: worte, luecken: true, geradeW: 1.6 }, R);
      if (b1 && b1.luecken < bL) { b = b1; bL = b1.luecken; }
    }
    if (!b) continue;
    var W = b.spalten.length;
    var luecke = {}; wahl.forEach(function (x) { luecke[x.i] = x.w; });
    var L = { n: 0, tag: tag, art: 'spruch', themen: [{ i: -1, sym: '📜', name: 'Refrán del Día' }], worte: worte.slice().sort(function (a, b) { return a.length - b.length; }),
      satz: teile0.map(function (t, i) { return luecke[i] ? { w: luecke[i], o: (t.match(/^[A-Za-zÄÖÜäöüßÑñÁÉÍÓÚáéíóú]+/) || [''])[0], rest: t.replace(/^[A-Za-zÄÖÜäöüßÑñÁÉÍÓÚáéíóú]+/, '') } : { t: t }; }),
      W: W, spalten: b.spalten, loesung: b.loesung, welt: tag % K.WELTEN.length, plan: p };
    verzieren(L, { edel: 1, gold: 2, nebel: 0 }, R);
    nummern(L.spalten, 1);
    return L;
  }
  return null;
};

/* ───── Spielen: welches Wort ergibt ein Weg? ───── */
K.wortAus = function (sp, pfad) { return pfad.map(function (q) { return sp[q[0]][q[1]].b; }).join(''); };
K.nachbar = function (a, b) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1; };   /* nur mit Kante, nie schräg */

/* alle Wege, die ein Wort im Stapel ergeben (gleiche Steine-Menge nur einmal) */
function wegeFuer(sp, w, max) {
  var W = sp.length, aus = [], gesehen = {}, drin = {}, pfad = [], zaehl = 0;
  function rek(k) {
    if (aus.length >= max || ++zaehl > 20000) return;
    if (k === w.length) {
      var key = pfad.map(function (q) { return q[0] + ',' + q[1]; }).sort().join(';');
      if (!gesehen[key]) { gesehen[key] = 1; aus.push(pfad.slice()); }
      return;
    }
    var p = pfad[k - 1];
    for (var t = 0; t < 4; t++) {
      var x = p[0] + N4[t][0], y = p[1] + N4[t][1];
      if (x < 0 || x >= W || y < 0 || y >= sp[x].length || drin[x + ',' + y]) continue;
      var z = sp[x][y]; if (z.fels || z.b !== w[k]) continue;
      drin[x + ',' + y] = 1; pfad.push([x, y]); rek(k + 1); pfad.pop(); drin[x + ',' + y] = 0;
    }
  }
  for (var c = 0; c < W; c++) for (var i = 0; i < sp[c].length; i++) {
    var z = sp[c][i]; if (z.fels || z.b !== w[0]) continue;
    drin = {}; drin[c + ',' + i] = 1; pfad = [[c, i]]; rek(1);
  }
  return aus;
}
K.wegeFuer = wegeFuer;

/* Löser: geht es mit den offenen Wörtern noch auf? Gibt die Reihenfolge zurück, null = geht nicht, 'weiss-nicht' = zu viel zu rechnen */
K.loese = function (sp, offen, budget) {
  budget = budget || 6000;
  var zaehl = 0, schlecht = {};
  function key(s, o) { return s.map(function (x) { return x.map(function (z) { return z.fels ? '#' : z.leer ? '_' : z.b + (z.n > 1 ? z.n : ''); }).join(''); }).join('|') + '/' + o.slice().sort().join(','); }
  function rek(s, o) {
    if (!o.length) return [];
    if (++zaehl > budget) throw 'budget';
    var k = key(s, o); if (schlecht[k]) return null;
    /* Manche Wörter entstehen erst, wenn andere weg sind – darum jedes legbare Wort probieren,
       das mit den wenigsten Möglichkeiten zuerst */
    var kand = [];
    for (var j = 0; j < o.length; j++) {
      var wege = wegeFuer(s, o[j], 24);
      if (wege.length) kand.push({ j: j, wege: wege });
    }
    kand.sort(function (a, b) { return a.wege.length - b.wege.length || o[b.j].length - o[a.j].length; });
    for (var q = 0; q < kand.length; q++) {
      var best = kand[q], rest = o.slice(0, best.j).concat(o.slice(best.j + 1));
      for (var t = 0; t < best.wege.length; t++) {
        var r = rek(ohnePfad(s, best.wege[t]), rest);
        if (r) return [{ w: o[best.j], pfad: best.wege[t] }].concat(r);
      }
    }
    schlecht[k] = 1; return null;
  }
  try { return rek(sp, offen); } catch (e) { if (e === 'budget') return 'weiss-nicht'; throw e; }
};

/* Neu ordnen (Mischen-Joker und Retter, wenn es nicht mehr aufgeht): gleiche Spalten-Höhen, Felsen bleiben, wo sie sind */
K.neuOrdnen = function (sp, offen, seed, p) {
  var R = zufall(seed >>> 0), hoehen = sp.map(function (s) { return s.length; }), fels = [], edel = 0, gold = 0;
  sp.forEach(function (s, c) { s.forEach(function (z, i) { if (z.fels) fels.push([c, i]); if (z.edel) edel++; if (z.gold) gold++; }); });
  if (!p || p.dicht || sp.some(function (s) { return s.some(function (z) { return z.f; }); })) {
    /* wie Word Tiles: die offenen Wörter neu über die Steine legen, die noch da sind (Zahlen neu gezählt).
       Klappt das nicht, dürfen auch die leeren Fächer der Vitrine wieder mitmachen. */
    var worte = offen.slice().sort(function (a, b) { return b.length - a.length; });
    var o = { feste: worte, luecken: true, geradeW: p && p.geradeW != null ? p.geradeW : 1.5 };
    var mk1 = sp.map(function (s) { return s.map(function (z) { return z.leer ? (z.f ? 2 : 0) : 1; }); });
    var mk2 = sp.map(function (s) { return s.map(function (z) { return z.leer && !z.f ? 0 : 1; }); });
    var bd = null, bdL = 1e9;
    for (var td = 0; td < 12 && bdL > 0; td++) {
      var bx = dichtLegen(td < 6 ? mk1 : mk2, null, o, R);
      if (bx && bx.luecken < bdL) { bd = bx; bdL = bx.luecken; }
      if (bd && td >= 5) break;
    }
    if (!bd) return null;
    var Ld = { spalten: bd.spalten, loesung: bd.loesung };
    verzieren(Ld, { edel: edel, gold: gold, nebel: 0 }, R);
    nummern(Ld.spalten, 1 + ((seed >>> 0) % 900) * 100);
    return Ld;
  }
  var pp = { n: 99, gerade: p ? Math.max(0.3, p.gerade) : 0.6, rueck: 0, diag: p ? p.diag : 0.3, fels: 0, stufe: p && p.stufe, glatt: p && p.glatt };
  var b = null, t, W = hoehen.length;
  for (t = 0; t < 3 && !b; t++) b = baue(hoehen, offen, pp, R, fels);
  function kompakt(summe) { var h = []; for (var c = 0; c < W; c++) h.push(Math.floor(summe / W) + (c < summe % W ? 1 : 0)); return h; }
  var f2 = []; fels.forEach(function (f, k) { f2.push([k % W, 0]); });
  if (!b) {
    /* zur Not: alle Steine kompakt neu (Felsen nach unten) */
    var summe = 0;
    sp.forEach(function (s) { s.forEach(function (z) { if (!z.leer) summe++; }); });
    pp.maske = null;
    for (t = 0; t < 3 && !b; t++) b = baue(kompakt(summe), offen, pp, R, f2);
  }
  if (!b) {
    /* allerletzte Rettung: jedes Wort bekommt eigene Steine (dann braucht es keine Kreuzungen mehr) */
    var summe3 = fels.length; offen.forEach(function (w) { summe3 += w.length; });
    for (t = 0; t < 5 && !b; t++) b = baue(kompakt(summe3), offen, pp, R, f2);
  }
  if (!b) return null;
  var L = { spalten: b.spalten, loesung: b.loesung };
  verzieren(L, { edel: edel, gold: gold, nebel: 0 }, R);
  nummern(L.spalten, 1 + ((seed >>> 0) % 900) * 100);
  return L;
};

/* Belohnungen */
K.muenzenFuer = function (L) { var n = 0; L.worte.forEach(function (w) { n += w.length; }); return Math.round(6 + n * 0.8 + (L.art === 'schatz' ? 25 : L.art === 'meister' ? 40 : 0)); };
K.JOKER = { buchstabe: 35, lupe: 80, mischen: 25 };
K.BONUS_GLAS = 10;   /* so viele Bonuswörter füllen das Glas */
})();
/* 💎 Wortschatz – Teil 2: die 3D-Vitrine (three.js)
   Die Buchstaben-Steine stehen wie in einer edlen Schmuck-Vitrine: Samt-Rückwand mit Damast-Muster, Goldrahmen,
   unten ein Namensschild. Steine aus Elfenbein, Rosenquarz, Perlmutt, Jade, Lapislazuli, Bernstein, Marmor,
   Türkis, Eis und Onyx (je Welt), Buchstaben eingraviert oder in Gold. Gemalt wird nur, wenn sich etwas bewegt (Akku). */
(function () {
'use strict';
var WS = window.Wortschatz = window.Wortschatz || {};
var T, K;
var S = 1.0, KS = 0.9, TIEFE = 0.26, FASE = 0.05;     /* Rasterweite, Steingröße, Steintiefe, Abrundung der Kante */
var VORN = TIEFE / 2 + FASE;                           /* Vorderseite eines Steins (z) */
var RAHMEN = 0.26;                                     /* Breite des Goldrahmens */
var TAU = Math.PI * 2;

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function aus(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
function inaus(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function hops(t) { t = clamp(t, 0, 1); var n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; }
function zurueckSchnell(t) { t = clamp(t, 0, 1); var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }

/* ───── Metalle ───── */
var METALL = { gold: [1.0, 0.74, 0.3], rose: [1.0, 0.6, 0.48], silber: [0.93, 0.94, 0.96], bronze: [0.86, 0.55, 0.3] };
function metall(name, r) { var m = METALL[name] || METALL.gold; return new T.MeshPhysicalMaterial({ color: new T.Color(m[0], m[1], m[2]), metalness: 1, roughness: r == null ? 0.22 : r, envMapIntensity: 1.35 }); }

/* ───── gemalte Texturen ───── */
function fbm(R, n, okt, start) {
  var out = new Float32Array(n * n), amp = 1, sum = 0, o, x, y;
  for (o = 0; o < okt; o++) {
    var g = (start || 4) << o, gv = new Float32Array(g * g);
    for (x = 0; x < g * g; x++) gv[x] = R();
    for (y = 0; y < n; y++) {
      var fy = y / n * g, iy = Math.floor(fy), ty = fy - iy; ty = ty * ty * (3 - 2 * ty);
      var y0 = (iy % g) * g, y1 = ((iy + 1) % g) * g;
      for (x = 0; x < n; x++) {
        var fx = x / n * g, ix = Math.floor(fx), tx = fx - ix; tx = tx * tx * (3 - 2 * tx);
        var x0 = ix % g, x1 = (ix + 1) % g;
        var a = gv[y0 + x0] + (gv[y0 + x1] - gv[y0 + x0]) * tx, b = gv[y1 + x0] + (gv[y1 + x1] - gv[y1 + x0]) * tx;
        out[y * n + x] += (a + (b - a) * ty) * amp;
      }
    }
    sum += amp; amp *= 0.5;
  }
  for (x = 0; x < out.length; x++) out[x] /= sum;
  return out;
}
function hexRgb(h) { var n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function malTextur(n, fn) {
  var c = document.createElement('canvas'); c.width = c.height = n;
  var g = c.getContext('2d', { willReadFrequently: true }), img = g.createImageData(n, n), d = img.data;
  for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var f = fn(x, y), i = (y * n + x) * 4; d[i] = f[0]; d[i + 1] = f[1]; d[i + 2] = f[2]; d[i + 3] = 255; }
  g.putImageData(img, 0, 0);
  var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/* Steine je Welt: Grundfarben, Muster, Glanz */
var STEINE = {
  elfenbein: { f: ['#fffaf0', '#e9dcc0'], muster: 'koernig', r: 0.34, cc: 0.75, ccr: 0.22 },
  rosenquarz: { f: ['#ffe2ea', '#e9a2b7'], muster: 'wolkig', r: 0.22, cc: 1, ccr: 0.1 },
  perlmutt: { f: ['#fbf8f3', '#dfe3ec'], muster: 'wolkig', r: 0.3, cc: 0.8, ccr: 0.15, iri: true },
  jade: { f: ['#5cc08c', '#18603e'], muster: 'wolkig', r: 0.18, cc: 1, ccr: 0.06 },
  lapis: { f: ['#3557c4', '#10246a'], muster: 'flecken', fleck: '#f2cd62', r: 0.3, cc: 1, ccr: 0.08 },
  bernstein: { f: ['#ffc04a', '#b85704'], muster: 'wolkig', r: 0.12, cc: 1, ccr: 0.04 },
  marmor: { f: ['#fffdf9', '#c2bdb5'], muster: 'adern', r: 0.16, cc: 1, ccr: 0.06 },
  tuerkis: { f: ['#5ad6cf', '#13807f'], muster: 'netz', netz: '#4a3624', r: 0.3, cc: 0.85, ccr: 0.12 },
  eis: { f: ['#f4fbff', '#b7d6f0'], muster: 'wolkig', r: 0.07, cc: 1, ccr: 0.02 },
  onyx: { f: ['#3a333c', '#0c0a0f'], muster: 'baender', r: 0.14, cc: 1, ccr: 0.03 },
  fels: { f: ['#9a948a', '#4e4a44'], muster: 'fels', r: 0.94, cc: 0 }
};
function steinTextur(art, seed) {
  var st = STEINE[art] || STEINE.elfenbein, R = K.zufall(seed), n = 256, A = hexRgb(st.f[0]), B = hexRgb(st.f[1]);
  var no = fbm(R, n, 5, 3), fein = fbm(R, n, 3, 24);
  if (st.muster === 'koernig') return malTextur(n, function (x, y) { var v = no[y * n + x], f2 = fein[y * n + x]; var ring = Math.abs(Math.sin((y / n * 3 + v * 1.5) * Math.PI * 2)); return mix(A, B, clamp(0.12 + v * 0.35 + (f2 - 0.5) * 0.3 + ring * 0.08, 0, 1)); });
  if (st.muster === 'adern') return malTextur(n, function (x, y) {
    var v = no[y * n + x], ad = Math.abs(Math.sin((x / n * 2 + y / n * 3) * Math.PI * 2 + v * 9));
    var vein = Math.pow(1 - ad, 16) * 0.8 + Math.pow(1 - Math.abs(Math.sin((x / n * 5 - y / n * 2) * Math.PI * 2 + v * 14)), 34) * 0.45;
    return mix(A, B, clamp(v * 0.18 + vein * 0.85 + (fein[y * n + x] - 0.5) * 0.08, 0, 1));
  });
  if (st.muster === 'flecken') { var F = hexRgb(st.fleck); return malTextur(n, function (x, y) { var v = no[y * n + x], c = mix(A, B, clamp(0.2 + v * 0.7, 0, 1)); if (R() < 0.006) return F; if (fein[y * n + x] > 0.74) c = mix(c, [230, 236, 255], 0.25); return c; }); }
  if (st.muster === 'netz') { var N = hexRgb(st.netz); return malTextur(n, function (x, y) { var v = no[y * n + x], ad = Math.abs(Math.sin((x / n * 4 + v * 6) * Math.PI)) * Math.abs(Math.sin((y / n * 4 + v * 5) * Math.PI)); var c = mix(A, B, clamp(v * 0.8, 0, 1)); return ad < 0.04 ? mix(c, N, 0.7) : c; }); }
  if (st.muster === 'baender') return malTextur(n, function (x, y) { var v = no[y * n + x], b = Math.abs(Math.sin((y / n * 5 + v * 2.5) * Math.PI * 2)); return mix(A, B, clamp(0.35 + b * 0.4 + (fein[y * n + x] - 0.5) * 0.2, 0, 1)); });
  if (st.muster === 'fels') return malTextur(n, function (x, y) { var v = no[y * n + x], f2 = fein[y * n + x], k = R(); var c = mix(A, B, clamp(0.25 + v * 0.6 + (f2 - 0.5) * 0.5, 0, 1)); if (k < 0.05) c = mix(c, [40, 36, 32], 0.5); else if (k < 0.09) c = mix(c, [220, 214, 200], 0.4); return c; });
  return malTextur(n, function (x, y) { var v = no[y * n + x]; return mix(A, B, clamp(0.05 + v * 0.85 + (fein[y * n + x] - 0.5) * 0.12, 0, 1)); });
}
function samtTextur(farbe, seed) {
  /* Samt mit feinem Damast-Muster (Ranken-Rauten), nahtlos */
  var n = 256, c = document.createElement('canvas'); c.width = c.height = n;
  var g = c.getContext('2d', { willReadFrequently: true }), A = hexRgb(farbe), R = K.zufall(seed || 5);
  g.fillStyle = 'rgb(' + A.join(',') + ')'; g.fillRect(0, 0, n, n);
  var img = g.getImageData(0, 0, n, n), d = img.data, no = fbm(R, n, 4, 8);
  for (var i = 0; i < n * n; i++) { var v = 0.84 + (no[i] - 0.5) * 0.3 + (R() - 0.5) * 0.07; d[i * 4] *= v; d[i * 4 + 1] *= v; d[i * 4 + 2] *= v; }
  g.putImageData(img, 0, 0);
  g.strokeStyle = 'rgba(255,240,210,0.075)'; g.fillStyle = 'rgba(255,240,210,0.05)'; g.lineWidth = 3;
  for (var k = 0; k < 4; k++) {
    var cx = (k % 2) * n / 2 + n / 4, cy = Math.floor(k / 2) * n / 2 + n / 4;
    if (k === 1 || k === 2) { cx = (k % 2) ? n * 0.75 : n * 0.25; }
    g.save(); g.translate(k === 0 || k === 3 ? n / 4 + (k === 3 ? n / 2 : 0) : n / 4 + (k === 1 ? n / 2 : 0), k < 2 ? n / 4 : n * 0.75);
    var gr = (k === 0 || k === 3) ? 1 : 0.6;
    for (var b = 0; b < 4; b++) {
      g.rotate(Math.PI / 2);
      g.beginPath(); g.moveTo(0, 6 * gr); g.bezierCurveTo(18 * gr, 18 * gr, 30 * gr, 6 * gr, 26 * gr, 40 * gr); g.bezierCurveTo(14 * gr, 30 * gr, 6 * gr, 30 * gr, 0, 52 * gr); g.stroke();
      g.beginPath(); g.arc(22 * gr, 22 * gr, 4 * gr, 0, TAU); g.fill();
    }
    g.beginPath(); g.arc(0, 0, 7 * gr, 0, TAU); g.fill();
    g.restore();
    void cx; void cy;
  }
  var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function glutTextur() {
  var n = 128, c = document.createElement('canvas'); c.width = c.height = n;
  var g = c.getContext('2d', { willReadFrequently: true }), gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, n, n);
  return new T.CanvasTexture(c);
}
var SCHRIFT = '"Georgia","Book Antiqua","Palatino Linotype","Times New Roman",serif';
function buchstabeTextur(b, welt) {
  var n = 256, c = document.createElement('canvas'); c.width = c.height = n;
  var g = c.getContext('2d', { willReadFrequently: true }), hell = !!welt.hellSchrift;
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  var gr = b.length > 1 ? 150 : 176;
  g.font = '700 ' + gr + 'px ' + SCHRIFT;
  var m = g.measureText(b), asc = m.actualBoundingBoxAscent || gr * 0.7, desc = m.actualBoundingBoxDescent || 0;
  var y = n / 2 + (asc - desc) / 2;
  if (b === '?') {
    /* Nebel: weiche Wolke */
    var R = K.zufall(77);
    for (var k = 0; k < 26; k++) {
      var x0 = 40 + R() * 176, y0 = 50 + R() * 156, r0 = 26 + R() * 40, wg = g.createRadialGradient(x0, y0, 0, x0, y0, r0);
      wg.addColorStop(0, 'rgba(255,255,255,0.9)'); wg.addColorStop(1, 'rgba(235,240,250,0)');
      g.fillStyle = wg; g.beginPath(); g.arc(x0, y0, r0, 0, TAU); g.fill();
    }
    g.font = '700 110px ' + SCHRIFT; g.fillStyle = 'rgba(120,130,160,0.55)'; g.fillText('?', n / 2, n / 2 + 38);
  } else if (hell) {
    g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,0.75)'; g.shadowBlur = 12; g.shadowOffsetX = 2; g.shadowOffsetY = 6;
    g.lineWidth = 16; g.strokeStyle = 'rgba(24,12,0,0.8)'; g.strokeText(b, n / 2, y);
    g.shadowColor = 'rgba(0,0,0,0)'; g.shadowBlur = 0; g.shadowOffsetX = 0; g.shadowOffsetY = 0;
    var lg = g.createLinearGradient(0, y - asc, 0, y);
    lg.addColorStop(0, welt.schrift[0]); lg.addColorStop(0.55, welt.schrift[1]); lg.addColorStop(1, '#8a5a10');
    g.fillStyle = lg; g.fillText(b, n / 2, y);
    g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,230,0.6)'; g.strokeText(b, n / 2, y);
  } else {
    /* eingraviert: heller Rand unten rechts, dunkler Schatten oben links, dann die Schrift */
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillText(b, n / 2 + 2.5, y + 3.5);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillText(b, n / 2 - 2, y - 2.5);
    var lg2 = g.createLinearGradient(0, y - asc, 0, y);
    lg2.addColorStop(0, welt.schrift[0]); lg2.addColorStop(1, welt.schrift[1]);
    g.fillStyle = lg2; g.fillText(b, n / 2, y);
  }
  var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function schildTextur(text, w, h) {
  var c = document.createElement('canvas'); c.width = w; c.height = h;
  var g = c.getContext('2d', { willReadFrequently: true });
  g.textAlign = 'center'; g.textBaseline = 'middle';
  var gr = Math.round(h * 0.56); g.font = '700 ' + gr + 'px ' + SCHRIFT;
  while (g.measureText(text).width > w * 0.9 && gr > 10) { gr -= 2; g.font = '700 ' + gr + 'px ' + SCHRIFT; }
  g.fillStyle = 'rgba(255,240,200,0.5)'; g.fillText(text, w / 2 + 1.5, h / 2 + 2);
  g.fillStyle = 'rgba(60,34,6,0.92)'; g.fillText(text, w / 2, h / 2);
  var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function schl(z) { return z.id != null ? z.id : z; }
/* Zahl auf dem Stein: klein unten rechts wie eine Fußnote (wie im Original Word Tiles) – wie oft er noch gebraucht wird */
function zahlTextur(n, welt) {
  var s = 128, c = document.createElement('canvas'); c.width = c.height = s;
  var g = c.getContext('2d', { willReadFrequently: true }), t = String(n), hell = !!welt.hellSchrift;
  g.font = '800 ' + (t.length > 1 ? 76 : 100) + 'px "Segoe UI","Roboto","Helvetica Neue",Arial,sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (hell) {
    g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = 'rgba(24,12,0,0.85)'; g.strokeText(t, s / 2, s / 2 + 4);
    g.fillStyle = welt.schrift[0]; g.fillText(t, s / 2, s / 2 + 4);
  } else {
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillText(t, s / 2 + 2, s / 2 + 7);
    g.fillStyle = welt.schrift[1]; g.fillText(t, s / 2, s / 2 + 4);
  }
  var tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
  return tx;
}
/* Tischplatte unter der Vitrine: Holz, Marmor, Sand, Schiefer, Terrakotta oder Eis */
function tischTextur(art, f) {
  var n = 256, c = document.createElement('canvas'); c.width = c.height = n;
  var g = c.getContext('2d', { willReadFrequently: true }), R = K.zufall(art.length * 131 + 5), i, x, y;
  var gr = g.createLinearGradient(0, 0, 0, n); gr.addColorStop(0, f[0]); gr.addColorStop(1, f[1]); g.fillStyle = gr; g.fillRect(0, 0, n, n);
  if (art === 'holz' || art === 'eiche') {
    for (i = 0; i < 70; i++) { y = R() * n; g.globalAlpha = 0.12 + R() * 0.25; g.strokeStyle = i % 4 ? f[1] : '#ffffff'; g.lineWidth = 0.6 + R() * 2.6; g.beginPath(); g.moveTo(0, y); for (x = 0; x <= n; x += 16) g.lineTo(x, y + Math.sin(x / 37 + i) * 2.5); g.stroke(); }
  } else if (art === 'marmor' || art === 'eis') {
    for (i = 0; i < 14; i++) { g.globalAlpha = 0.18 + R() * 0.3; g.strokeStyle = art === 'eis' ? '#ffffff' : '#8a8070'; g.lineWidth = 0.6 + R() * 2; g.beginPath(); x = R() * n; y = R() * n; g.moveTo(x, y); for (var k = 0; k < 5; k++) { x += (R() - 0.3) * 70; y += (R() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); }
  } else {
    for (i = 0; i < 1600; i++) { g.globalAlpha = 0.1 + R() * 0.25; g.fillStyle = R() < 0.5 ? f[1] : '#ffffff'; g.fillRect(R() * n, R() * n, 1 + R() * 2, 1 + R() * 2); }
  }
  g.globalAlpha = 1;
  var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4;
  return t;
}
function rundRechteck(w, h, r) {
  var s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
function rundLoch(w, h, r) {
  var p = new T.Path(), x = -w / 2, y = -h / 2;
  p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.quadraticCurveTo(x + w, y, x + w, y + r);
  p.lineTo(x + w, y + h - r); p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r);
  p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y); return p;
}

/* ───── Funkeln (Teilchen) ───── */
function Funken(welt, max) {
  this.max = max;
  var g = this.geo = new T.BufferGeometry();
  this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3); this.gr = new Float32Array(max); this.al = new Float32Array(max);
  g.setAttribute('position', new T.BufferAttribute(this.pos, 3)); g.setAttribute('farbe', new T.BufferAttribute(this.col, 3));
  g.setAttribute('groesse', new T.BufferAttribute(this.gr, 1)); g.setAttribute('alpha', new T.BufferAttribute(this.al, 1));
  this.mat = new T.ShaderMaterial({
    uniforms: { massstab: { value: 300 } },
    vertexShader: 'attribute vec3 farbe;attribute float groesse;attribute float alpha;varying vec3 vF;varying float vA;uniform float massstab;' +
      'void main(){vF=farbe;vA=alpha;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=groesse*massstab/-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'varying vec3 vF;varying float vA;void main(){vec2 p=gl_PointCoord-0.5;float d=length(p);' +
      'float kern=smoothstep(0.5,0.0,d);float kreuz=max(0.0,1.0-abs(p.x)*9.0)*max(0.0,1.0-abs(p.y)*1.6)+max(0.0,1.0-abs(p.y)*9.0)*max(0.0,1.0-abs(p.x)*1.6);' +
      'float a=(kern*kern*0.9+kreuz*0.55)*vA;if(a<0.01)discard;gl_FragColor=vec4(vF*(0.6+kern*0.8),a);}',
    transparent: true, depthWrite: false, blending: T.AdditiveBlending
  });
  this.pts = new T.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 10;
  this.teile = [];
  welt.szene.add(this.pts);
}
Funken.prototype.dazu = function (x, y, z, vx, vy, vz, farbe, gr, leben, schwer) {
  if (this.teile.length >= this.max) this.teile.shift();
  var c = farbe instanceof T.Color ? farbe : new T.Color(farbe);
  this.teile.push({ x: x, y: y, z: z, vx: vx, vy: vy, vz: vz, r: c.r, g: c.g, b: c.b, gr: gr, t: 0, l: leben, sw: schwer == null ? 4 : schwer });
};
Funken.prototype.schritt = function (dt) {
  var a = this.teile, k = 0;
  for (var i = 0; i < a.length; i++) {
    var p = a[i]; p.t += dt; if (p.t >= p.l) continue;
    p.vy -= p.sw * dt; p.vx *= 0.985; p.vz *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    a[k++] = p;
  }
  a.length = k;
  for (i = 0; i < k; i++) {
    p = a[i]; var f = p.t / p.l, j = i * 3;
    this.pos[j] = p.x; this.pos[j + 1] = p.y; this.pos[j + 2] = p.z;
    this.col[j] = p.r; this.col[j + 1] = p.g; this.col[j + 2] = p.b;
    this.gr[i] = p.gr * (f < 0.15 ? f / 0.15 : 1 - (f - 0.15) * 0.6); this.al[i] = f < 0.1 ? f * 10 : 1 - Math.pow((f - 0.1) / 0.9, 1.6);
  }
  this.geo.setDrawRange(0, k);
  ['position', 'farbe', 'groesse', 'alpha'].forEach(function (n) { this.geo.attributes[n].needsUpdate = true; }, this);
  return k > 0;
};

/* ================= Die Vitrine ================= */
function Welt(huelle) {
  T = window.THREE; K = WS.kern;
  this.huelle = huelle;
  this.handy = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || Math.min(screen.width, screen.height) < 600;
  var r = this.r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: this.handy ? 'default' : 'high-performance' });
  if (window.SpielBilder) SpielBilder.drei(T, r, (function (w) { return function () { if (!w.tot) w.malen(); }; })(this));   // nach einem Handy-Ausfall: Licht und Spiegelungen neu
  r.setPixelRatio(Math.min(this.handy ? 1.75 : 2, window.devicePixelRatio || 1));
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.05;
  r.setClearColor(0x000000, 0);
  r.domElement.className = 'ws-3d';
  huelle.appendChild(r.domElement);
  this.raender = { oben: 120, unten: 110, seite: 8 };

  var sz = this.szene = new T.Scene();
  this.cam = new T.PerspectiveCamera(24, 1, 0.1, 200);

  /* Spiegelungen: helles Studio mit Lichtflächen */
  var es = new T.Scene(), kup = new T.Mesh(new T.SphereGeometry(10, 32, 16), new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true }));
  var kp = kup.geometry.attributes.position, kc = new Float32Array(kp.count * 3);
  for (var k = 0; k < kp.count; k++) { var hy = kp.getY(k) / 10, c = hy > 0 ? 0.42 + hy * 0.5 : 0.12 + (hy + 1) * 0.16; kc[k * 3] = c * 1.04; kc[k * 3 + 1] = c; kc[k * 3 + 2] = c * 0.94; }
  kup.geometry.setAttribute('color', new T.BufferAttribute(kc, 3)); es.add(kup);
  [[5, 6, 6, 6, 2.2, 1.6], [-6, 5, 4, 4, 3, 1.2], [0, 9, 2, 8, 2, 2.0], [2, 2, 8, 3, 1.2, 1.0], [-3, 3, -7, 5, 1.5, 0.8]].forEach(function (p) {
    var m = new T.Mesh(new T.PlaneGeometry(p[3], p[4]), new T.MeshBasicMaterial({ color: new T.Color(p[5], p[5] * 0.97, p[5] * 0.92), side: T.DoubleSide }));
    m.position.set(p[0], p[1], p[2]); m.lookAt(0, 0, 0); es.add(m);
  });
  var glanz = new T.Mesh(new T.SphereGeometry(0.35, 12, 8), new T.MeshBasicMaterial({ color: new T.Color(26, 25, 23) }));
  glanz.position.set(-4, 7, 7); es.add(glanz);
  var pm = new T.PMREMGenerator(r);
  this.umgebung = pm.fromScene(es, 0.025).texture; pm.dispose();
  sz.environment = this.umgebung; sz.environmentIntensity = 0.9;

  /* Licht: warmes Hauptlicht von links oben vorn (wirft Schatten auf den Samt), kühles Gegenlicht */
  this.hemi = new T.HemisphereLight(0xfff4e6, 0x2a1e18, 0.75); sz.add(this.hemi);
  var so = this.sonne = new T.DirectionalLight(0xfff1dc, 2.0);
  so.castShadow = true; var sk = this.handy ? 1024 : 2048; so.shadow.mapSize.set(sk, sk);
  so.shadow.bias = -0.0005; so.shadow.normalBias = 0.02; so.shadow.radius = 5;
  sz.add(so); sz.add(so.target);
  this.gegen = new T.DirectionalLight(0xcfe0ff, 0.5); this.gegen.position.set(6, 4, -3); sz.add(this.gegen);

  /* gemeinsame Formen */
  var form = rundRechteck(KS - FASE * 2, KS - FASE * 2, 0.15);
  this.steinGeos = [];
  for (k = 0; k < 6; k++) {
    var gg = new T.ExtrudeGeometry(form, { depth: TIEFE, bevelEnabled: true, bevelThickness: FASE, bevelSize: FASE, bevelSegments: 4, curveSegments: 8 });
    gg.translate(0, 0, -TIEFE / 2);
    /* jede Form mit verschobenen Musterkoordinaten: nicht jeder Stein sieht gleich aus */
    var uv = gg.attributes.uv, ox = (k * 0.37) % 1, oy = (k * 0.61) % 1;
    for (var u = 0; u < uv.count; u++) uv.setXY(u, uv.getX(u) * 0.9 + ox, uv.getY(u) * 0.9 + oy);
    this.steinGeos.push(gg);
  }
  this.geoSchrift = new T.PlaneGeometry(KS * 0.86, KS * 0.86);
  var s0 = 0.085, prof = [[0.001, -0.62], [1, 0], [1, 0.08], [0.64, 0.38], [0.001, 0.38]].map(function (p) { return new T.Vector2(p[0] * s0, p[1] * s0); });
  this.geoEdel = new T.LatheGeometry(prof, 10).toNonIndexed(); this.geoEdel.computeVertexNormals();
  this.edelMats = ['#e0103a', '#0fa85a', '#2458e0', '#9a3fe0'].map(function (f) { return new T.MeshPhysicalMaterial({ color: new T.Color(f), metalness: 0, roughness: 0.03, ior: 2.0, specularIntensity: 1, envMapIntensity: 2.6, clearcoat: 1, flatShading: true }); });
  this.fassung = metall('gold', 0.25);
  this.geoFassung = new T.TorusGeometry(0.088, 0.018, 8, 20);
  this.glutTex = glutTextur();
  this.geoGlut = new T.PlaneGeometry(KS * 1.75, KS * 1.75);
  this.bandMat = new T.MeshBasicMaterial({ color: new T.Color(1.0, 0.82, 0.38), transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false });
  this.bandGeo = new T.PlaneGeometry(1, 0.13);
  this.punktGeo = new T.CircleGeometry(0.11, 20);

  this.vitrineG = new T.Group(); sz.add(this.vitrineG);
  this.steinG = new T.Group(); sz.add(this.steinG);
  this.fxG = new T.Group(); sz.add(this.fxG);
  this.funken = new Funken(this, this.handy ? 500 : 900);
  this.meshVon = new Map();
  this.anims = []; this.laeuft = false; this.letzt = 0; this.halt = 0;
  this.texCache = {}; this.matCache = {};
  this.ray = new T.Raycaster(); this.ebene = new T.Plane(new T.Vector3(0, 0, 1), -VORN); this.tmpV = new T.Vector3(); this.tmpV2 = new T.Vector2();
  this.gr = { w: 1, h: 1 }; this.W = 3; this.H = 3;
  this.baender = [];
  this.groesse();
}
WS.Welt = Welt;

Welt.prototype.groesse = function () {
  var w = Math.max(1, this.huelle.clientWidth), h = Math.max(1, this.huelle.clientHeight);
  if (w !== this.gr.w || h !== this.gr.h) {
    this.gr = { w: w, h: h };
    this.r.setSize(w, h, false);
    this.r.domElement.style.width = w + 'px'; this.r.domElement.style.height = h + 'px';
    this.funken.mat.uniforms.massstab.value = h * Math.min(2, window.devicePixelRatio || 1) * 0.5;
  }
  this.kamera();
  this.malen();
};
/* Kamera so stellen, dass die Vitrine genau in den freien Platz zwischen Wörtern oben und Knöpfen unten passt */
Welt.prototype.kamera = function () {
  var w = this.gr.w, h = this.gr.h, ra = this.raender;
  var hv = Math.max(80, h - ra.oben - ra.unten), wv = Math.max(80, w - ra.seite * 2);
  var bw = this.W * S + RAHMEN * 2 + 0.25, bh = this.H * S + RAHMEN * 2 + 0.95;
  var sichtH = Math.max(bh * h / hv, bw * h / wv, h / 104);   /* Steine höchstens ~95 Bildpunkte groß */
  var t = Math.tan(this.cam.fov * Math.PI / 360), d = sichtH / (2 * t);
  var neig = 0.09;
  var mitte = new T.Vector3(0, this.H * S / 2 - 0.16, 0);
  this.cam.aspect = w / h;
  this.cam.position.set(0, mitte.y + Math.sin(neig) * d, Math.cos(neig) * d);
  this.cam.lookAt(mitte);
  var cy = ra.oben + hv / 2;
  this.cam.setViewOffset(w, h, 0, h / 2 - cy, w, h);
  this.cam.updateProjectionMatrix();
  this.pxProEinheit = h / sichtH;
};

/* ───── Welt-Aussehen: Samt, Rahmen, Steine ───── */
Welt.prototype.setzeWelt = function (wd) {
  if (this.wd && this.wd.id === wd.id) return;
  this.wd = wd;
  var self = this;
  if (this.samtMat) { this.samtMat.map.dispose(); this.samtMat.dispose(); }
  this.samtMat = new T.MeshPhysicalMaterial({ map: samtTextur(wd.samt, wd.id.length * 7 + 3), roughness: 0.9, metalness: 0, sheen: 1, sheenRoughness: 0.5, sheenColor: new T.Color(wd.samt).lerp(new T.Color('#ffffff'), 0.4) });
  this.rahmenMat = metall(wd.rahmen === 'rose' ? 'rose' : wd.rahmen === 'silber' ? 'silber' : wd.rahmen === 'bronze' ? 'bronze' : 'gold', 0.2);
  Object.keys(this.matCache).forEach(function (k) { self.matCache[k].dispose(); });
  this.matCache = {};
  Object.keys(this.texCache).forEach(function (k) { self.texCache[k].dispose(); });
  this.texCache = {};
  this.vitrineKey = '';
};
Welt.prototype.steinMat = function (art, v) {
  var key = art + v;
  if (this.matCache[key]) return this.matCache[key].clone();
  var m;
  if (art === 'gold') m = metall('gold', 0.26);
  else {
    var st = STEINE[art] || STEINE.elfenbein;
    var tx = this.texCache['t' + art] || (this.texCache['t' + art] = steinTextur(art, art.length * 31 + 7));
    var o = { map: tx, roughness: st.r, metalness: 0, envMapIntensity: 1.1 };
    if (st.cc) { o.clearcoat = st.cc; o.clearcoatRoughness = st.ccr; }
    if (st.iri) { o.iridescence = 0.85; o.iridescenceIOR = 1.35; o.iridescenceThicknessRange = [180, 420]; o.sheen = 0.6; o.sheenColor = new T.Color(0.95, 0.85, 0.9); }
    m = new T.MeshPhysicalMaterial(o);
  }
  this.matCache[key] = m;
  return m.clone();
};
Welt.prototype.schriftMat = function (b, gold) {
  var wd = gold ? { schrift: ['#4a2a06', '#2a1402'], hellSchrift: false } : this.wd;
  var key = 's' + b + (gold ? 'g' : '');
  var tx = this.texCache[key] || (this.texCache[key] = buchstabeTextur(b, wd));
  var hell = !!wd.hellSchrift && b !== '?';
  var o = { map: tx, transparent: true, depthWrite: false, roughness: hell ? 0.3 : 0.55, metalness: hell ? 0.45 : 0, envMapIntensity: hell ? 1.4 : 0.8 };
  if (hell) { o.emissiveMap = tx; o.emissive = new T.Color(0.42, 0.34, 0.2); }
  return new T.MeshStandardMaterial(o);
};

/* Vitrine passend zur Levelgröße bauen */
Welt.prototype.vitrine = function (W, H, schild, fach) {
  var key = W + 'x' + H + this.wd.id + schild + (fach ? fach.join(';') : '');
  if (this.vitrineKey === key) return;
  this.vitrineKey = key;
  var g = this.vitrineG;
  while (g.children.length) { var o = g.children.pop(); if (o.isInstancedMesh) o.dispose(); if (o.geometry) o.geometry.dispose(); if (o.material && o.userData.eigen) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }
  var iw = W * S + 0.16, ih = H * S + 0.12, mx = 0, my = H * S / 2 + 0.02;
  /* Samt-Rückwand */
  this.samtMat.map.repeat.set(iw / 1.6, ih / 1.6);
  var samt = new T.Mesh(new T.PlaneGeometry(iw + 0.1, ih + 0.1), this.samtMat);
  samt.position.set(mx, my, -TIEFE / 2 - FASE - 0.04); samt.receiveShadow = true; g.add(samt);
  /* Goldrahmen mit Loch */
  var aussen = rundRechteck(iw + RAHMEN * 2, ih + RAHMEN * 2, 0.24);
  aussen.holes.push(rundLoch(iw, ih, 0.1));
  var rg = new T.ExtrudeGeometry(aussen, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 4, curveSegments: 14 });
  var rahmen = new T.Mesh(rg, this.rahmenMat); rahmen.position.set(mx, my, -TIEFE / 2 - FASE - 0.1); rahmen.castShadow = true; rahmen.receiveShadow = true; g.add(rahmen);
  /* innere Zierleiste */
  var leiste = rundRechteck(iw + 0.08, ih + 0.08, 0.12); leiste.holes.push(rundLoch(iw, ih, 0.1));
  var lg = new T.ExtrudeGeometry(leiste, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 10 });
  var lm = new T.Mesh(lg, metall('gold', 0.35)); lm.userData.eigen = true; lm.position.set(mx, my, -TIEFE / 2 - FASE - 0.06); g.add(lm);
  /* Rosetten an den Ecken */
  var rosG = new T.SphereGeometry(0.1, 18, 12);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (e) {
    var ro = new T.Mesh(rosG, this.rahmenMat);
    ro.position.set(mx + e[0] * (iw / 2 + RAHMEN * 0.55), my + e[1] * (ih / 2 + RAHMEN * 0.55), 0.06); ro.scale.set(1, 1, 0.6); ro.castShadow = true; g.add(ro);
  }, this);
  /* Namensschild unten */
  if (schild) {
    var sw = Math.min(iw * 0.8, 3.4), sh = 0.3;
    var sg = new T.ExtrudeGeometry(rundRechteck(sw, sh, 0.1), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 8 });
    var sm = new T.Mesh(sg, metall('gold', 0.3)); sm.userData.eigen = true;
    sm.position.set(mx, my - ih / 2 - RAHMEN / 2 - 0.02, 0.06); sm.castShadow = true; g.add(sm);
    var tx = schildTextur(schild, 512, 48);
    var tm = new T.Mesh(new T.PlaneGeometry(sw * 0.94, sh * 0.85), new T.MeshStandardMaterial({ map: tx, transparent: true, depthWrite: false, roughness: 0.5 }));
    tm.userData.eigen = true; tm.position.set(mx, my - ih / 2 - RAHMEN / 2 - 0.02, 0.06 + 0.03 + 0.021); g.add(tm);
  }
  /* Sockel: die Vitrine steht auf einer Konsole mit Goldkante */
  var tisch = this.wd.tisch || ['holz', ['#7a4a26', '#3a1f0c']], bw = iw + RAHMEN * 2 + 0.34, unten = my - ih / 2 - RAHMEN - 0.06;
  var ttx = tischTextur(tisch[0], tisch[1]); ttx.repeat.set(bw / 1.8, 1);
  var tm2 = new T.MeshPhysicalMaterial({ map: ttx, roughness: tisch[0] === 'eis' ? 0.12 : tisch[0] === 'marmor' ? 0.22 : 0.5, clearcoat: tisch[0] === 'holz' || tisch[0] === 'eiche' ? 0.6 : 0.3, clearcoatRoughness: 0.3 });
  var platte = new T.Mesh(new T.BoxGeometry(bw, 0.16, 1.15), tm2); platte.userData.eigen = true;
  platte.position.set(mx, unten - 0.08, 0.17); platte.castShadow = true; platte.receiveShadow = true; g.add(platte);
  var fuss = new T.Mesh(new T.BoxGeometry(bw - 0.3, 0.5, 0.9), tm2); fuss.position.set(mx, unten - 0.16 - 0.25, 0.1); fuss.receiveShadow = true; g.add(fuss);
  var kante = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, bw + 0.02, 12), this.rahmenMat); kante.rotation.z = Math.PI / 2; kante.position.set(mx, unten - 0.015, 0.745); g.add(kante);
  var kante2 = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, bw - 0.28, 12), this.rahmenMat); kante2.rotation.z = Math.PI / 2; kante2.position.set(mx, unten - 0.2, 0.555); g.add(kante2);
  /* Krone oben auf dem Rahmen mit großem Edelstein */
  var kw = Math.min(iw * 0.6, 2.6), kh = 0.36, ks = new T.Shape();
  ks.moveTo(-kw / 2, 0); ks.quadraticCurveTo(-kw * 0.3, kh * 0.12, -kw * 0.2, kh * 0.55); ks.quadraticCurveTo(-kw * 0.1, kh * 1.1, 0, kh * 1.05);
  ks.quadraticCurveTo(kw * 0.1, kh * 1.1, kw * 0.2, kh * 0.55); ks.quadraticCurveTo(kw * 0.3, kh * 0.12, kw / 2, 0); ks.lineTo(-kw / 2, 0);
  var kg = new T.ExtrudeGeometry(ks, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 3, curveSegments: 16 });
  var krone = new T.Mesh(kg, this.rahmenMat); krone.position.set(mx, my + ih / 2 + RAHMEN - 0.04, -TIEFE / 2 - FASE - 0.06); krone.castShadow = true; g.add(krone);
  var ke = new T.Group(), kst = new T.Mesh(this.geoEdel, this.edelMats[0]); kst.rotation.x = Math.PI / 2; ke.add(kst);
  var kfa = new T.Mesh(this.geoFassung, this.fassung); kfa.position.z = -0.01; ke.add(kfa);
  ke.scale.setScalar(2.4); ke.position.set(mx, my + ih / 2 + RAHMEN - 0.04 + kh * 0.5, -TIEFE / 2 - FASE + 0.12); g.add(ke);
  [-1, 1].forEach(function (sg) { var kug = new T.Mesh(rosG, this.rahmenMat); kug.scale.setScalar(0.8); kug.position.set(mx + sg * kw * 0.5, my + ih / 2 + RAHMEN + 0.02, -0.08); g.add(kug); }, this);
  /* Setzkasten: jedes Fach bekommt einen kleinen Rahmen und einen dunklen Boden – leere Fächer bleiben sichtbar */
  if (fach && fach.length) {
    var fr = rundRechteck(S * 0.98, S * 0.98, 0.1); fr.holes.push(rundLoch(S * 0.84, S * 0.84, 0.07));
    var frG = new T.ExtrudeGeometry(fr, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 6 });
    var imR = new T.InstancedMesh(frG, this.rahmenMat, fach.length);
    var bodenMat = new T.MeshStandardMaterial({ color: new T.Color(this.wd.samt).multiplyScalar(0.42), roughness: 0.95, metalness: 0 });
    var imB = new T.InstancedMesh(new T.PlaneGeometry(S * 0.86, S * 0.86), bodenMat, fach.length); imB.userData.eigen = true;
    var mtx = new T.Matrix4(), zR = -TIEFE / 2 - FASE - 0.038, zB = -TIEFE / 2 - FASE - 0.034;
    fach.forEach(function (q, k) { var pq = this.posVon(q[0], q[1]); mtx.makeTranslation(pq.x, pq.y, zR); imR.setMatrixAt(k, mtx); mtx.makeTranslation(pq.x, pq.y, zB); imB.setMatrixAt(k, mtx); }, this);
    imR.receiveShadow = true; imB.receiveShadow = true; g.add(imB); g.add(imR);
  }
  /* Licht und Schatten auf die Größe abstimmen */
  var gross = Math.max(W, H) * S;
  this.sonne.position.set(-gross * 0.7, H * S + gross * 0.9, gross * 1.3); this.sonne.target.position.set(0, H * S / 2, 0);
  var sc = this.sonne.shadow.camera; sc.left = -gross; sc.right = gross; sc.top = gross; sc.bottom = -gross; sc.near = 0.5; sc.far = gross * 6; sc.updateProjectionMatrix();
};

/* ───── Steine ───── */
Welt.prototype.posVon = function (c, i) { return { x: (c - (this.W - 1) / 2) * S, y: i * S + S / 2 }; };
Welt.prototype.steinBauen = function (z, c, i, k) {
  var art = z.fels ? 'fels' : z.gold ? 'gold' : this.wd.stein;
  var g = new T.Group();
  var m = new T.Mesh(this.steinGeos[(c * 7 + i * 3 + k) % this.steinGeos.length], this.steinMat(art, 0));
  m.castShadow = true; m.receiveShadow = true;
  if (z.fels) { m.scale.set(1, 0.97, 1.05); m.rotation.z = ((c * 13 + i * 7) % 5 - 2) * 0.02; }
  g.add(m); g.userData.koerper = m;
  if (!z.fels) {
    var sm = new T.Mesh(this.geoSchrift, this.schriftMat(z.nebel ? '?' : z.b, z.gold));
    sm.position.z = VORN + 0.004; sm.renderOrder = 2; g.add(sm); g.userData.schrift = sm;
  }
  if (z.edel) {
    var e = new T.Group();
    var st = new T.Mesh(this.geoEdel, this.edelMats[(c + i) % this.edelMats.length]); st.rotation.x = Math.PI / 2; e.add(st);
    var fa = new T.Mesh(this.geoFassung, this.fassung); fa.position.z = -0.01; e.add(fa);
    e.scale.setScalar(1.6); e.position.set(KS * 0.3, KS * 0.3, VORN + 0.05); g.add(e); g.userData.edel = e;
  }
  var p = this.posVon(c, i);
  g.position.set(p.x, p.y, 0);
  g.userData.c = c; g.userData.i = i; g.userData.gold = !!z.gold;
  this.steinG.add(g);
  this.meshVon.set(schl(z), g);
  if (!z.fels) this.zahlSetzen(g, z.n || 1);   /* jeder Stein zeigt seine Zahl, auch die 1 */
  return g;
};
Welt.prototype.zahlSetzen = function (g, n) {
  var alt = g.userData.zahl;
  if (!(n >= 1)) { if (alt) { g.remove(alt); alt.material.dispose(); g.userData.zahl = null; } return; }
  if (!this.geoZahl) this.geoZahl = new T.PlaneGeometry(KS * 0.34, KS * 0.34);
  var gold = g.userData.gold, wd = gold ? { schrift: ['#4a2a06', '#2a1402'], hellSchrift: false } : this.wd, hell = !!wd.hellSchrift;
  var key = 'z' + n + (gold ? 'g' : ''), tx = this.texCache[key] || (this.texCache[key] = zahlTextur(n, wd));
  var o = { map: tx, transparent: true, depthWrite: false, roughness: hell ? 0.3 : 0.55, metalness: hell ? 0.45 : 0, envMapIntensity: hell ? 1.4 : 0.8 };
  if (hell) { o.emissiveMap = tx; o.emissive = new T.Color(0.42, 0.34, 0.2); }
  var m = new T.MeshStandardMaterial(o);
  if (alt) { alt.material.dispose(); alt.material = m; return; }
  var me = new T.Mesh(this.geoZahl, m); me.position.set(KS * 0.3, -KS * 0.29, VORN + 0.006); me.renderOrder = 3; g.add(me); g.userData.zahl = me;
};
Welt.prototype.steinWeg = function (g) {
  if (!g) return;
  this.steinG.remove(g);
  g.traverse(function (o) { if (o.material && o.material !== o.parent) { if (o.userData && o.userData.teilt) return; } });
  if (g.userData.koerper) g.userData.koerper.material.dispose();
  if (g.userData.schrift) g.userData.schrift.material.dispose();
  if (g.userData.zahl) g.userData.zahl.material.dispose();
  if (g.userData.glut) { g.remove(g.userData.glut); g.userData.glut.material.dispose(); }
};
Welt.prototype.leeren = function () {
  var self = this;
  this.steinG.children.slice().forEach(function (g) { self.steinWeg(g); });
  this.meshVon = new Map();
  this.bandWeg();
};
/* Level laden: Steine fallen von oben in die Vitrine */
Welt.prototype.ladeLevel = function (sp, opt) {
  opt = opt || {};
  this.ladeNr = (this.ladeNr || 0) + 1;
  this.leeren();
  this.W = sp.length; this.H = Math.max.apply(null, sp.map(function (s) { return s.length; }).concat([2]));
  var fach = []; sp.forEach(function (s, c) { s.forEach(function (z, i) { if (z.f) fach.push(c + ',' + i); }); });
  this.vitrine(this.W, this.H, opt.schild || '', fach.length ? fach.map(function (x) { return x.split(',').map(Number); }) : null);
  this.kamera();
  var self = this, k = 0;
  sp.forEach(function (spalte, c) {
    spalte.forEach(function (z, i) {
      if (z.leer) return;   /* leeres Fach im Setzkasten */
      var g = self.steinBauen(z, c, i, k++);
      if (opt.rein) {
        var ziel = g.position.y, hoch = self.H * S + 1.1 + i * 0.4, verz = c * 0.05 + i * 0.07 + (opt.verz || 0);
        g.position.y = hoch; g.visible = false;
        self.anim(0.55 + i * 0.03, function (t) { g.visible = true; g.position.y = hoch + (ziel - hoch) * hops(t); }, null, verz, function () { if (self.beimAufprall) self.beimAufprall(i); });
      }
    });
  });
  this.malen();
};
/* Zelle unter dem Finger (x, y relativ zur Hülle): {c, i, d} – d = Abstand zur Steinmitte in Steinbreiten */
Welt.prototype.zelleBei = function (x, y, sp) {
  this.tmpV2.set(x / this.gr.w * 2 - 1, -(y / this.gr.h) * 2 + 1);
  this.ray.setFromCamera(this.tmpV2, this.cam);
  if (!this.ray.ray.intersectPlane(this.ebene, this.tmpV)) return null;
  var fx = this.tmpV.x / S + (this.W - 1) / 2, fy = (this.tmpV.y - S / 2) / S;
  var c = Math.round(fx), i = Math.round(fy);
  if (c < 0 || c >= this.W || i < 0 || !sp[c] || i >= sp[c].length) return null;
  return { c: c, i: i, d: Math.sqrt((fx - c) * (fx - c) + (fy - i) * (fy - i)) };
};
Welt.prototype.bildschirm = function (c, i, z) {
  var p = this.posVon(c, i), v = this.tmpV.set(p.x, p.y, z == null ? VORN : z).project(this.cam);
  return { x: (v.x + 1) / 2 * this.gr.w, y: (1 - v.y) / 2 * this.gr.h, gr: KS * this.pxProEinheit };
};

/* Markierung beim Wischen: Steine heben sich, leuchten golden, ein Goldband verbindet sie */
Welt.prototype.markiere = function (sp, pfad, farbe) {
  var self = this, an = {};
  pfad.forEach(function (q) { var z = sp[q[0]] && sp[q[0]][q[1]]; if (z) an[q[0] + ',' + q[1]] = z; });
  this.steinG.children.forEach(function (g) {
    var key = g.userData.c + ',' + g.userData.i, soll = !!an[key];
    if (soll === !!g.userData.an) return;
    g.userData.an = soll;
    var m = g.userData.koerper.material;
    if (soll) {
      if (!g.userData.glut) {
        var gl = new T.Mesh(self.geoGlut, new T.MeshBasicMaterial({ map: self.glutTex, color: new T.Color(1, 0.78, 0.32), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
        gl.position.z = -TIEFE / 2 - FASE - 0.02; g.add(gl); g.userData.glut = gl;
      }
    }
    var von = g.userData.hebe || 0, nach = soll ? 1 : 0, glut = g.userData.glut;
    self.anim(soll ? 0.14 : 0.18, function (t) {
      var v = von + (nach - von) * aus(t); g.userData.hebe = v;
      g.position.z = v * 0.22; g.scale.setScalar(1 + v * 0.07);
      if (m.emissive) { m.emissive.setRGB(0.42 * v, 0.28 * v, 0.06 * v); }
      if (glut) glut.material.opacity = v * 0.9;
    });
  });
  /* Goldband */
  this.bandWeg();
  var col = farbe ? new T.Color(farbe) : new T.Color(1.0, 0.82, 0.38);
  this.bandMat.color.copy(col);
  for (var j = 0; j < pfad.length; j++) {
    var a = this.posVon(pfad[j][0], pfad[j][1]);
    var pu = new T.Mesh(this.punktGeo, this.bandMat); pu.position.set(a.x, a.y, VORN + 0.3); pu.renderOrder = 5; this.fxG.add(pu); this.baender.push(pu);
    if (j > 0) {
      var b = this.posVon(pfad[j - 1][0], pfad[j - 1][1]), dx = a.x - b.x, dy = a.y - b.y, len = Math.sqrt(dx * dx + dy * dy);
      var ba = new T.Mesh(this.bandGeo, this.bandMat); ba.scale.x = len; ba.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, VORN + 0.3); ba.rotation.z = Math.atan2(dy, dx); ba.renderOrder = 5;
      this.fxG.add(ba); this.baender.push(ba);
    }
  }
  this.malen();
};
Welt.prototype.bandWeg = function () { var self = this; this.baender.forEach(function (b) { self.fxG.remove(b); }); this.baender = []; this.malen(); };

/* Wort gefunden: Steine drehen sich, leuchten auf und verschwinden in einer Funkenwolke */
Welt.prototype.wegnehmen = function (sp, pfad, farbe) {
  var self = this, col = new T.Color(farbe || '#ffd45a');
  this.bandWeg();
  pfad.forEach(function (q, j) {
    var z = sp[q[0]][q[1]], g = self.meshVon.get(schl(z)); if (!g) return;
    if ((z.n || 1) > 1) {
      /* Zahlen-Stein: hüpft, funkelt und zählt runter – bleibt aber liegen */
      var m1 = g.userData.koerper.material, gl1 = g.userData.glut, nNeu = z.n - 1;
      g.userData.an = false;
      self.anim(0.5, function (t) { var v = Math.sin(t * Math.PI); g.position.z = (1 - t) * 0.22 + v * 0.35; g.scale.setScalar(1 + v * 0.16); if (m1.emissive) m1.emissive.setRGB(0.42 * (1 - t), 0.28 * (1 - t), 0.06 * (1 - t)); if (gl1) gl1.material.opacity = 0.9 * (1 - t); }, null, j * 0.045, function () {
        g.position.z = 0; g.scale.setScalar(1); g.userData.hebe = 0; if (m1.emissive) m1.emissive.setRGB(0, 0, 0);
        self.zahlSetzen(g, nNeu);
        for (var f = 0; f < 10; f++) { var a = Math.random() * TAU; self.funken.dazu(g.position.x, g.position.y, 0.6, Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0.4, col, 0.1, 0.5, 1); }
      });
      return;
    }
    self.meshVon.delete(schl(z));
    g.userData.c = -1; g.userData.i = -1; g.userData.an = false;   /* fliegt weg: beim nächsten Wischen nicht mehr mitmarkieren */
    var p0 = g.position.clone(), s0 = g.scale.x;
    self.anim(0.42, function (t) {
      var e = aus(t);
      g.position.z = p0.z + e * 1.4; g.position.y = p0.y + Math.sin(t * Math.PI) * 0.25;
      g.rotation.y = e * Math.PI * 1.2; g.scale.setScalar(s0 * (1 + e * 0.25) * (1 - Math.pow(t, 4)));
    }, null, j * 0.045, function () {
      self.steinWeg(g);
      for (var f = 0; f < (self.handy ? 14 : 22); f++) {
        var a = Math.random() * TAU, v = 1.2 + Math.random() * 2.4;
        self.funken.dazu(p0.x, p0.y, 0.9, Math.cos(a) * v, Math.sin(a) * v + 1.2, (Math.random() - 0.3) * 1.5, Math.random() < 0.6 ? col : new T.Color(1, 1, 0.9), 0.1 + Math.random() * 0.12, 0.6 + Math.random() * 0.5, 3);
      }
    });
  });
  this.malen();
};
/* Nach dem Wegnehmen: alle übrigen Steine fallen an ihren neuen Platz */
Welt.prototype.fallen = function (sp, verz) {
  var self = this, spalteAufprall = {};
  sp.forEach(function (spalte, c) {
    spalte.forEach(function (z, i) {
      var g = self.meshVon.get(schl(z)); if (!g) return;
      var ziel = self.posVon(c, i), y0 = g.position.y, x0 = g.position.x;
      g.userData.c = c; g.userData.i = i;
      if (Math.abs(y0 - ziel.y) < 0.01 && Math.abs(x0 - ziel.x) < 0.01) return;
      var weit = Math.max(0.3, (y0 - ziel.y) / S), dauer = 0.28 + Math.sqrt(weit) * 0.16;
      self.anim(dauer, function (t) { g.position.y = y0 + (ziel.y - y0) * hops(t); g.position.x = x0 + (ziel.x - x0) * aus(t); }, null, (verz || 0) + i * 0.02,
        function () { if (!spalteAufprall[c]) { spalteAufprall[c] = 1; if (self.beimAufprall) self.beimAufprall(i); } });
    });
  });
  this.malen();
};
/* Nebel löst sich auf */
Welt.prototype.nebelAuf = function (z) {
  var g = this.meshVon.get(schl(z)); if (!g || !g.userData.schrift) return;
  var alt = g.userData.schrift.material, neu = this.schriftMat(z.b, z.gold), self = this;
  g.userData.schrift.material = neu; alt.dispose();
  for (var f = 0; f < 16; f++) { var a = Math.random() * TAU; this.funken.dazu(g.position.x, g.position.y, 0.6, Math.cos(a) * 1.4, Math.sin(a) * 1.4, 0.5, new T.Color(0.95, 0.97, 1), 0.2, 0.7, 0.4); }
  var s = g.scale.x; this.anim(0.35, function (t) { g.scale.setScalar(s * (1 + Math.sin(t * Math.PI) * 0.12)); });
  void self;
};
/* Falsches Wort: kurzes Kopfschütteln */
Welt.prototype.schuetteln = function (sp, pfad) {
  var self = this;
  pfad.forEach(function (q) {
    var z = sp[q[0]] && sp[q[0]][q[1]], g = z && self.meshVon.get(schl(z)); if (!g) return;
    var x0 = self.posVon(q[0], q[1]).x;
    self.anim(0.36, function (t) { g.position.x = x0 + Math.sin(t * Math.PI * 6) * 0.07 * (1 - t); }, function () { g.position.x = x0; });
  });
};
/* Bonuswort: goldenes Aufblitzen */
Welt.prototype.blitz = function (sp, pfad, farbe) {
  var self = this, col = new T.Color(farbe || '#ffe08a');
  pfad.forEach(function (q, j) {
    var z = sp[q[0]] && sp[q[0]][q[1]], g = z && self.meshVon.get(schl(z)); if (!g) return;
    var m = g.userData.koerper.material;
    self.anim(0.5, function (t) { var v = Math.sin(t * Math.PI); if (m.emissive) m.emissive.setRGB(col.r * 0.6 * v, col.g * 0.5 * v, col.b * 0.2 * v); }, function () { if (m.emissive) m.emissive.setRGB(0, 0, 0); }, j * 0.04);
  });
};
/* Tipp: Steine eines Wortes pulsieren mehrmals */
Welt.prototype.leuchten = function (sp, pfad, mal) {
  var self = this;
  pfad.forEach(function (q, j) {
    var z = sp[q[0]] && sp[q[0]][q[1]], g = z && self.meshVon.get(schl(z)); if (!g) return;
    var m = g.userData.koerper.material;
    self.anim(0.9 * (mal || 2), function (t) { var v = Math.pow(Math.sin(t * Math.PI * (mal || 2)), 2); if (m.emissive) m.emissive.setRGB(0.5 * v, 0.36 * v, 0.08 * v); g.position.z = (g.userData.hebe || 0) * 0.22 + v * 0.08; }, function () { if (m.emissive) m.emissive.setRGB(0, 0, 0); g.position.z = 0; }, j * 0.08);
  });
};
/* Rettung: zwei Steine fliegen im Bogen aneinander vorbei auf den Platz des anderen */
Welt.prototype.tauschen = function (sp, zA, zB, fertig) {
  var self = this;
  [zA, zB].forEach(function (z, k) {
    var g = this.meshVon.get(schl(z)); if (!g) return;
    var ziel = null;
    sp.forEach(function (s, c) { s.forEach(function (q, i) { if (q === z) { ziel = self.posVon(c, i); g.userData.c = c; g.userData.i = i; } }); });
    if (!ziel) return;
    var x0 = g.position.x, y0 = g.position.y, m = g.userData.koerper.material;
    self.anim(0.9, function (t) {
      var e = inaus(t), bogen = Math.sin(t * Math.PI);
      g.position.x = x0 + (ziel.x - x0) * e; g.position.y = y0 + (ziel.y - y0) * e + bogen * 0.25 * (k ? -1 : 1);
      g.position.z = bogen * 0.9; g.rotation.y = e * TAU; g.scale.setScalar(1 + bogen * 0.18);
      if (m.emissive) m.emissive.setRGB(0.5 * bogen, 0.4 * bogen, 0.12 * bogen);
      if (Math.random() < 0.5) self.funken.dazu(g.position.x, g.position.y, g.position.z, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, 0.2, new T.Color(1, 0.86, 0.45), 0.12, 0.5, 0.3);
    }, function () { g.position.set(ziel.x, ziel.y, 0); g.rotation.y = 0; g.scale.setScalar(1); if (m.emissive) m.emissive.setRGB(0, 0, 0); if (k === 1 && fertig) fertig(); }, 0.15);
  }, this);
};
/* Mischen: alle Steine wirbeln hoch und fallen neu */
Welt.prototype.mischen = function (spNeu, cb) {
  var self = this, alle = this.steinG.children.slice(), nr = this.ladeNr;
  alle.forEach(function (g, k) {
    var p0 = g.position.clone();
    self.anim(0.38, function (t) { var e = inaus(t); g.position.y = p0.y + e * 1.2; g.position.z = e * 0.8; g.rotation.z = e * (k % 2 ? 1 : -1) * 0.8; g.scale.setScalar(1 - e * 0.9); }, null, (k % 7) * 0.02);
  });
  this.anim(0.5, null, function () {
    if (self.ladeNr !== nr) return;   /* inzwischen ist schon ein anderes Level geladen */
    self.ladeLevel(spNeu, { rein: true, schild: self.letztesSchild });
    if (cb) cb();
  });
};
/* Geschafft: Felsen zerbröseln, Goldregen */
Welt.prototype.sieg = function () {
  var self = this;
  this.steinG.children.slice().forEach(function (g, k) {
    self.anim(0.4, function (t) { g.scale.setScalar(1 - aus(t)); g.rotation.z = t * 0.6; }, null, k * 0.05, function () {
      for (var f = 0; f < 18; f++) self.funken.dazu(g.position.x + (Math.random() - 0.5) * 0.6, g.position.y, 0.3, (Math.random() - 0.5) * 2.5, Math.random() * 2.5, Math.random(), new T.Color(0.62, 0.58, 0.52), 0.16, 0.9, 6);
      self.steinWeg(g);
    });
  });
  var hoch = this.H * S + 0.8, breit = this.W * S;
  for (var f = 0; f < (this.handy ? 90 : 160); f++) {
    var gold = Math.random() < 0.7;
    this.funken.dazu((Math.random() - 0.5) * breit * 1.4, hoch + Math.random() * 2, 0.8 + Math.random(), (Math.random() - 0.5) * 0.8, -Math.random() * 1.5, 0, gold ? new T.Color(1, 0.8, 0.3) : new T.Color(1, 1, 0.92), 0.12 + Math.random() * 0.14, 2 + Math.random() * 1.4, 1.6);
  }
  this.malen();
};

/* ───── Bewegungen und Malen (nur wenn nötig) ───── */
Welt.prototype.anim = function (dauer, fn, fertig, verz, start) {
  this.anims.push({ d: dauer, fn: fn, fertig: fertig, t: -(verz || 0), start: start, gestartet: false });
  this.malen();
};
Welt.prototype.malen = function () {
  if (this.laeuft || this.tot) return;
  this.laeuft = true; this.letzt = 0;
  var self = this;
  requestAnimationFrame(function f(t) { self.bild(t, f); });
};
Welt.prototype.bild = function (t, f) {
  if (this.tot) return;
  var dt = this.letzt ? Math.min(0.05, (t - this.letzt) / 1000) : 0.016; this.letzt = t;
  var a = this.anims, k = 0;
  for (var i = 0; i < a.length; i++) {
    var x = a[i]; x.t += dt;
    if (x.t < 0) { a[k++] = x; continue; }
    if (!x.gestartet) { x.gestartet = true; }
    var p = Math.min(1, x.t / x.d);
    if (x.fn) x.fn(p);
    if (p >= 1) { if (x.start) x.start(); if (x.fertig) x.fertig(); continue; }
    a[k++] = x;
  }
  /* neue Bewegungen, die in fertig() dazukamen, nicht verlieren */
  if (a.length > i) { for (var j = i; j < a.length; j++) a[k++] = a[j]; }
  a.length = k;
  var funk = this.funken.schritt(dt);
  this.r.render(this.szene, this.cam);
  if (this.anims.length || funk || this.halt > 0) { requestAnimationFrame(f); if (this.halt > 0) this.halt -= dt; }
  else this.laeuft = false;
};
Welt.prototype.destroy = function () {
  this.tot = true; this.leeren();
  try { this.r.dispose(); this.r.forceContextLoss(); } catch (e) {}
  if (this.r.domElement.parentNode) this.r.domElement.parentNode.removeChild(this.r.domElement);
};
})();
/* 💎 Wortschatz – Teil 5: gemalte Kulisse hinter der Vitrine (je Welt ein eigenes Bild)
   Wird einmal gemalt (bei Weltwechsel oder neuer Fenstergröße), danach steht es still – schont den Akku.
   Leicht unscharf wie bei einem Foto mit Tiefenschärfe: die Vitrine vorne ist scharf, die Welt dahinter weich. */
(function () {
'use strict';
var WS = window.Wortschatz = window.Wortschatz || {};

function zufall(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function rgb(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
function rgba(h, a) { var c = rgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
function mische(h1, h2, t) { var a = rgb(h1), b = rgb(h2); return '#' + [0, 1, 2].map(function (i) { return ('0' + Math.round(a[i] + (b[i] - a[i]) * t).toString(16)).slice(-2); }).join(''); }
function lin(c, x0, y0, x1, y1, st) { var g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
function fuell(c, w, h, st) { c.fillStyle = lin(c, 0, 0, 0, h, st); c.fillRect(0, 0, w, h); }
function glut(c, x, y, r, f, a) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(f, a)); g.addColorStop(0.45, rgba(f, a * 0.45)); g.addColorStop(1, rgba(f, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
function scheibe(c, x, y, r, f, a) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(f, a)); g.addColorStop(0.7, rgba(f, a * 0.8)); g.addColorStop(1, rgba(f, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
/* Lichtpunkte (Bokeh) – bevorzugt an den Rändern, die Mitte gehört der Vitrine */
function bokeh(c, R, w, h, n, farben, r0, r1, a0, a1, y0, y1, rand) {
  c.globalCompositeOperation = 'lighter';
  for (var i = 0; i < n; i++) {
    var x = rand ? (R() < 0.5 ? R() * w * 0.3 : w - R() * w * 0.3) : R() * w;
    scheibe(c, x, (y0 + (y1 - y0) * R()) * h, r0 + (r1 - r0) * R(), farben[i % farben.length], a0 + (a1 - a0) * R());
  }
  c.globalCompositeOperation = 'source-over';
}
function funkeln(c, x, y, r, f, a) {
  c.globalCompositeOperation = 'lighter';
  glut(c, x, y, r * 2.2, f, a * 0.5);
  c.fillStyle = rgba(f, a);
  c.beginPath(); c.moveTo(x - r * 2, y); c.quadraticCurveTo(x, y, x, y - r * 2); c.quadraticCurveTo(x, y, x + r * 2, y); c.quadraticCurveTo(x, y, x, y + r * 2); c.quadraticCurveTo(x, y, x - r * 2, y); c.fill();
  c.globalCompositeOperation = 'source-over';
}
function vignette(c, w, h, a, my) {
  var g = c.createRadialGradient(w / 2, h * my, Math.min(w, h) * 0.25, w / 2, h * my, Math.max(w, h) * 0.85);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + a + ')'); c.fillStyle = g; c.fillRect(0, 0, w, h);
}
function blatt(c, x, y, l, b, wi, f1, f2) {
  c.save(); c.translate(x, y); c.rotate(wi);
  c.fillStyle = lin(c, 0, -b, 0, b, [[0, f1], [1, f2]]);
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.45, -b, l, 0); c.quadraticCurveTo(l * 0.45, b, 0, 0); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = Math.max(1, b * 0.08); c.beginPath(); c.moveTo(0, 0); c.lineTo(l * 0.9, 0); c.stroke();
  c.restore();
}
function ahorn(c, x, y, r, wi, f) {
  c.save(); c.translate(x, y); c.rotate(wi);
  c.fillStyle = lin(c, 0, -r, 0, r, [[0, mische(f, '#ffffff', 0.18)], [1, mische(f, '#000000', 0.25)]]);
  c.beginPath();
  for (var k = 0; k <= 60; k++) {
    var t = k / 60 * Math.PI * 2, rr = r * (0.42 + 0.58 * Math.pow(Math.abs(Math.cos(t * 2.5)), 0.6)) * (t > Math.PI * 0.8 && t < Math.PI * 1.2 ? 0.55 : 1);
    var px = Math.sin(t) * rr, py = -Math.cos(t) * rr;
    if (k) c.lineTo(px, py); else c.moveTo(px, py);
  }
  c.fill();
  c.strokeStyle = rgba('#3a1404', 0.5); c.lineWidth = Math.max(1, r * 0.05); c.beginPath(); c.moveTo(0, r * 0.2); c.lineTo(0, r * 1.1); c.stroke();
  c.restore();
}
function rose(c, x, y, r, f) {
  var g = c.createRadialGradient(x - r * 0.2, y - r * 0.25, r * 0.1, x, y, r);
  g.addColorStop(0, mische(f, '#ffffff', 0.35)); g.addColorStop(0.6, f); g.addColorStop(1, mische(f, '#000000', 0.45));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.strokeStyle = rgba('#2a0010', 0.45); c.lineWidth = Math.max(1, r * 0.07); c.lineCap = 'round';
  for (var k = 0; k < 4; k++) { var rr = r * (0.85 - k * 0.2), a0 = k * 1.9; c.beginPath(); c.arc(x + Math.cos(a0) * r * 0.05, y + Math.sin(a0) * r * 0.05, rr, a0, a0 + 3.6); c.stroke(); }
  c.fillStyle = rgba('#ffffff', 0.25); c.beginPath(); c.ellipse(x - r * 0.3, y - r * 0.35, r * 0.25, r * 0.12, -0.6, 0, 7); c.fill();
}
function stamm(c, x, y0, y1, b, f1, f2) {
  c.fillStyle = lin(c, x - b / 2, 0, x + b / 2, 0, [[0, f2], [0.35, f1], [0.7, f1], [1, f2]]);
  c.fillRect(x - b / 2, y0, b, y1 - y0);
}
function tanne(c, x, y, hoehe, f) {
  c.fillStyle = f;
  for (var k = 0; k < 4; k++) {
    var t = k / 4, bb = hoehe * (0.42 - t * 0.08), yy = y - hoehe * t * 0.75;
    c.beginPath(); c.moveTo(x, yy - hoehe * 0.42); c.lineTo(x + bb, yy); c.lineTo(x - bb, yy); c.fill();
  }
  c.fillRect(x - hoehe * 0.03, y - 2, hoehe * 0.06, hoehe * 0.08);
}
function palme(c, x, y, hoehe, f, R) {
  c.strokeStyle = f; c.lineCap = 'round';
  var kx = x + hoehe * 0.25, ky = y - hoehe;
  c.lineWidth = hoehe * 0.05; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + hoehe * 0.02, y - hoehe * 0.6, kx, ky); c.stroke();
  c.fillStyle = f;
  for (var k = 0; k < 8; k++) {
    var wi = -Math.PI + k / 7 * Math.PI + (R() - 0.5) * 0.3, l = hoehe * (0.42 + R() * 0.15);
    c.lineWidth = hoehe * 0.012;
    var ex = kx + Math.cos(wi) * l, ey = ky + Math.sin(wi) * l * 0.5 + l * 0.35;
    c.beginPath(); c.moveTo(kx, ky); c.quadraticCurveTo(kx + Math.cos(wi) * l * 0.5, ky + Math.sin(wi) * l * 0.6 - l * 0.12, ex, ey);
    c.quadraticCurveTo(kx + Math.cos(wi) * l * 0.5, ky + Math.sin(wi) * l * 0.6 - l * 0.02, kx, ky); c.fill();
  }
}

var MALER = {
  bibliothek: function (c, w, h, R, s, my) {
    fuell(c, w, h, [[0, '#2a170b'], [1, '#120904']]);
    var FAR = ['#6a1a1a', '#1e3a2a', '#1c2a4a', '#5a3a14', '#3a1a2a', '#7a5a2a', '#2a2a2a', '#4a1010', '#1a4a4a', '#6a4a1e'];
    var reihe = 150 * s, brett = 16 * s;
    for (var y = -R() * reihe; y < h; y += reihe) {
      c.fillStyle = lin(c, 0, y, 0, y + reihe, [[0, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,.2)']]); c.fillRect(0, y, w, reihe);
      var x = -R() * 30 * s;
      while (x < w) {
        var bw = (13 + R() * 22) * s, bh = reihe - brett - (6 + R() * 40) * s, f = FAR[Math.floor(R() * FAR.length)], by = y + reihe - brett - bh;
        c.fillStyle = lin(c, x, 0, x + bw, 0, [[0, mische(f, '#000000', 0.55)], [0.35, f], [0.6, mische(f, '#ffffff', 0.14)], [1, mische(f, '#000000', 0.6)]]);
        c.fillRect(x, by, bw, bh);
        if (R() < 0.75) { c.fillStyle = 'rgba(232,184,90,.6)'; c.fillRect(x + s, by + bh * 0.12, bw - 2 * s, 3 * s); c.fillRect(x + s, by + bh * 0.84, bw - 2 * s, 3 * s); if (R() < 0.5) c.fillRect(x + bw * 0.3, by + bh * 0.4, bw * 0.4, bh * 0.14); }
        x += bw + (R() < 0.1 ? (14 + R() * 40) * s : 1.5 * s);
      }
      c.fillStyle = lin(c, 0, y + reihe - brett, 0, y + reihe, [[0, '#7a4a26'], [0.35, '#4a2a14'], [1, '#1e1006']]); c.fillRect(0, y + reihe - brett, w, brett);
      c.fillStyle = lin(c, 0, y + reihe, 0, y + reihe + 26 * s, [[0, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, y + reihe, w, 26 * s);
    }
    c.fillStyle = 'rgba(24,12,4,.5)'; c.fillRect(0, 0, w, h);
    glut(c, w / 2, h * my, Math.max(w, h) * 0.55, '#ffb860', 0.35);
    for (var k = 0; k < 4; k++) glut(c, (k % 2 ? 0.08 : 0.92) * w + (R() - 0.5) * w * 0.1, (0.2 + k * 0.2) * h, 120 * s, '#ffa040', 0.35);
    bokeh(c, R, w, h, 70, ['#ffd890', '#ffe8b8', '#ffc060'], 1.5 * s, 5 * s, 0.25, 0.7, 0, 1, false);
    vignette(c, w, h, 0.65, my);
  },
  rosen: function (c, w, h, R, s, my) {
    fuell(c, w, h, [[0, '#2e1430'], [0.55, '#5a2440'], [1, '#1c0a12']]);
    glut(c, w / 2, h * my, Math.max(w, h) * 0.6, '#ffb0c8', 0.35);
    bokeh(c, R, w, h, 40, ['#ff8fb0', '#ffc0d0', '#9ad09a', '#ffe0a0'], 25 * s, 80 * s, 0.06, 0.18, 0, 1, false);
    /* Rosenranken an den Rändern */
    var GR = ['#1e4a24', '#2a6a30', '#14361a'], RO = ['#d8285a', '#ff6f91', '#b01242', '#ffb0c4', '#f04a78'];
    for (var i = 0; i < 140; i++) {
      var rand = R() < 0.5, x = rand ? R() * w * 0.3 : w - R() * w * 0.3, y = R() * h;
      if (R() < 0.35) { x = R() * w; y = R() < 0.5 ? R() * h * 0.16 : h - R() * h * 0.16; }
      blatt(c, x, y, (30 + R() * 40) * s, (9 + R() * 8) * s, R() * 7, GR[i % 3], mische(GR[i % 3], '#000000', 0.4));
    }
    for (i = 0; i < 70; i++) {
      var r2 = R() < 0.5, x2 = r2 ? R() * w * 0.26 : w - R() * w * 0.26, y2 = R() * h;
      if (R() < 0.3) { x2 = R() * w; y2 = R() < 0.5 ? R() * h * 0.12 : h - R() * h * 0.12; }
      rose(c, x2, y2, (14 + R() * 26) * s, RO[i % RO.length]);
    }
    for (i = 0; i < 26; i++) { c.save(); c.translate(R() * w, R() * h); c.rotate(R() * 7); c.fillStyle = rgba(RO[i % RO.length], 0.55); c.beginPath(); c.ellipse(0, 0, 8 * s, 4.5 * s, 0, 0, 7); c.fill(); c.restore(); }
    bokeh(c, R, w, h, 40, ['#fff0f4', '#ffd0e0'], 1.5 * s, 4 * s, 0.3, 0.7, 0, 1, false);
    vignette(c, w, h, 0.6, my);
  },
  grotte: function (c, w, h, R, s, my) {
    fuell(c, w, h, [[0, '#147090'], [0.45, '#0a3a52'], [1, '#03141e']]);
    c.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 9; i++) {
      var x = R() * w, b = (40 + R() * 90) * s, sch = (R() - 0.5) * 0.5 * h;
      c.fillStyle = lin(c, 0, 0, 0, h * 0.85, [[0, 'rgba(200,255,255,.16)'], [1, 'rgba(200,255,255,0)']]);
      c.beginPath(); c.moveTo(x - b * 0.3, 0); c.lineTo(x + b * 0.3, 0); c.lineTo(x + sch * 0.4 + b, h * 0.85); c.lineTo(x + sch * 0.4 - b, h * 0.85); c.fill();
    }
    c.globalCompositeOperation = 'source-over';
    glut(c, w / 2, h * my, Math.max(w, h) * 0.55, '#7fe0ff', 0.22);
    /* Korallen und Seegras unten */
    var KO = ['#e8607a', '#f0a070', '#c84a8a', '#ff9a6a'];
    function ast(x, y, l, wi, d, f) {
      if (d > 4 || l < 4 * s) return;
      var x2 = x + Math.cos(wi) * l, y2 = y + Math.sin(wi) * l;
      c.strokeStyle = f; c.lineWidth = Math.max(1.5, (6 - d) * 2.2 * s); c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke();
      ast(x2, y2, l * 0.72, wi - 0.45 - R() * 0.3, d + 1, f); ast(x2, y2, l * 0.72, wi + 0.45 + R() * 0.3, d + 1, f);
    }
    for (i = 0; i < 12; i++) { var kx = R() < 0.5 ? R() * w * 0.32 : w - R() * w * 0.32; ast(kx, h + 4, (40 + R() * 50) * s, -Math.PI / 2 + (R() - 0.5) * 0.4, 0, KO[i % KO.length]); }
    c.lineCap = 'round';
    for (i = 0; i < 40; i++) {
      var gx = R() * w, gl = (60 + R() * 140) * s; c.strokeStyle = rgba(i % 2 ? '#2a8a5a' : '#1a6a4a', 0.85); c.lineWidth = (3 + R() * 4) * s;
      c.beginPath(); c.moveTo(gx, h); c.bezierCurveTo(gx + (R() - 0.5) * 40 * s, h - gl * 0.4, gx + (R() - 0.5) * 60 * s, h - gl * 0.7, gx + (R() - 0.5) * 40 * s, h - gl); c.stroke();
    }
    /* Muscheln und Perlen */
    for (i = 0; i < 8; i++) {
      var mx = R() < 0.5 ? R() * w * 0.3 : w - R() * w * 0.3, my2 = h - (10 + R() * 50) * s, mr = (16 + R() * 18) * s;
      c.save(); c.translate(mx, my2); c.rotate((R() - 0.5) * 0.6);
      for (var k = 0; k < 7; k++) { var a = Math.PI + (k + 0.5) / 7 * Math.PI; c.fillStyle = lin(c, 0, 0, Math.cos(a) * mr, Math.sin(a) * mr, [[0, '#f8d8d0'], [1, k % 2 ? '#e8a8a0' : '#f4c0b4']]); c.beginPath(); c.moveTo(0, mr * 0.2); c.arc(0, mr * 0.2, mr, a - 0.24, a + 0.24); c.fill(); }
      c.restore();
    }
    for (i = 0; i < 14; i++) { var px = R() * w, py = h - R() * 70 * s, pr = (4 + R() * 6) * s; var pg = c.createRadialGradient(px - pr * 0.3, py - pr * 0.3, pr * 0.1, px, py, pr); pg.addColorStop(0, '#ffffff'); pg.addColorStop(1, '#b8c8d8'); c.fillStyle = pg; c.beginPath(); c.arc(px, py, pr, 0, 7); c.fill(); }
    /* Luftblasen */
    for (i = 0; i < 45; i++) {
      var bx = R() < 0.6 ? (R() < 0.5 ? R() * w * 0.3 : w - R() * w * 0.3) : R() * w, by = R() * h, br = (3 + R() * 12) * s;
      c.strokeStyle = 'rgba(220,250,255,.45)'; c.lineWidth = Math.max(1, br * 0.12); c.beginPath(); c.arc(bx, by, br, 0, 7); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(bx - br * 0.35, by - br * 0.35, br * 0.25, 0, 7); c.fill();
    }
    vignette(c, w, h, 0.6, my);
  },
  bambus: function (c, w, h, R, s, my) {
    fuell(c, w, h, [[0, '#6a9a5a'], [0.5, '#2a5a32'], [1, '#08180c']]);
    var lagen = [[0.3, '#a8c8a0', '#8ab082', 14, 22], [0.55, '#5a8a4a', '#3a6a32', 18, 30], [0.95, '#2a5a20', '#12300e', 26, 44]];
    lagen.forEach(function (L, li) {
      var n = li === 2 ? 8 : 14;
      for (var i = 0; i < n; i++) {
        var x = li === 2 ? (R() < 0.5 ? R() * w * 0.22 : w - R() * w * 0.22) : R() * w, b = (L[3] + R() * (L[4] - L[3])) * s;
        c.globalAlpha = L[0];
        stamm(c, x, 0, h, b, L[1], L[2]);
        for (var y = R() * 120 * s; y < h; y += (90 + R() * 70) * s) {
          c.fillStyle = mische(L[2], '#000000', 0.3); c.fillRect(x - b / 2 - 1, y, b + 2, 3 * s);
          c.fillStyle = mische(L[1], '#ffffff', 0.25); c.fillRect(x - b / 2, y + 3 * s, b, 1.5 * s);
          if (R() < 0.35) for (var k = 0; k < 4; k++) blatt(c, x, y, (40 + R() * 40) * s, (6 + R() * 4) * s, (R() < 0.5 ? -0.4 : Math.PI + 0.4) + (R() - 0.5) * 0.9, L[1], L[2]);
        }
      }
      c.globalAlpha = 1;
      if (li < 2) { c.fillStyle = lin(c, 0, 0, 0, h, [[0, 'rgba(220,240,210,.10)'], [0.6, 'rgba(220,240,210,.22)'], [1, 'rgba(220,240,210,.05)']]); c.fillRect(0, 0, w, h); }
    });
    glut(c, w / 2, h * my, Math.max(w, h) * 0.5, '#fff0b0', 0.25);
    for (var j = 0; j < 3; j++) { var lx = j === 1 ? w * 0.5 : j ? w * 0.88 : w * 0.12, ly = h * (0.12 + j * 0.05); glut(c, lx, ly, 80 * s, '#ff8a3a', 0.5); c.fillStyle = lin(c, lx - 14 * s, 0, lx + 14 * s, 0, [[0, '#8a1a10'], [0.5, '#e0402a'], [1, '#8a1a10']]); c.beginPath(); c.ellipse(lx, ly, 16 * s, 22 * s, 0, 0, 7); c.fill(); c.fillStyle = '#2a1408'; c.fillRect(lx - 9 * s, ly - 25 * s, 18 * s, 5 * s); c.fillRect(lx - 9 * s, ly + 20 * s, 18 * s, 5 * s); }
    bokeh(c, R, w, h, 50, ['#fff8a0', '#e0ff90'], 1.5 * s, 4 * s, 0.35, 0.8, 0, 1, true);
    vignette(c, w, h, 0.55, my);
  },
  sternwarte: function (c, w, h, R, s, my) {
    fuell(c, w, h, [[0, '#060a24'], [0.6, '#141a3e'], [1, '#04060f']]);
    glut(c, w * 0.2, h * 0.25, 320 * s, '#7a3ab0', 0.28); glut(c, w * 0.85, h * 0.6, 360 * s, '#1a8ab0', 0.22); glut(c, w * 0.6, h * 0.15, 240 * s, '#b03a8a', 0.16);
    /* Milchstraße */
    for (var i = 0; i < 700; i++) { var t = R(), x = t * w, y = h * (0.85 - t * 0.7) + (R() + R() + R() - 1.5) * 90 * s; c.fillStyle = 'rgba(255,255,255,' + (0.15 + R() * 0.45) + ')'; c.fillRect(x, y, s * (0.8 + R()), s * (0.8 + R())); }
    for (i = 0; i < 380; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.2 + R() * 0.7) + ')'; var r = s * (0.6 + R() * 1.3); c.beginPath(); c.arc(R() * w, R() * h, r, 0, 7); c.fill(); }
    for (i = 0; i < 26; i++) funkeln(c, R() * w, R() * h, (3 + R() * 5) * s, i % 3 ? '#fff6d8' : '#cfe0ff', 0.75);
    /* Sternbilder */
    c.strokeStyle = 'rgba(200,220,255,.25)'; c.lineWidth = 1.2 * s;
    for (var k = 0; k < 3; k++) { var sx = R() < 0.5 ? R() * w * 0.3 : w - R() * w * 0.3, sy = R() * h * 0.8; c.beginPath(); c.moveTo(sx, sy); for (var j = 0; j < 4; j++) { sx += (R() - 0.3) * 90 * s; sy += (R() - 0.5) * 80 * s; c.lineTo(sx, sy); funkeln(c, sx, sy, 3 * s, '#ffffff', 0.8); } c.stroke(); }
    /* Mond */
    var mx = w * 0.86, mY = h * 0.12, mr = 46 * s;
    glut(c, mx, mY, mr * 3.2, '#fff2c8', 0.3);
    var mg = c.createRadialGradient(mx - mr * 0.3, mY - mr * 0.3, mr * 0.1, mx, mY, mr); mg.addColorStop(0, '#fffbe8'); mg.addColorStop(1, '#d8cfae'); c.fillStyle = mg; c.beginPath(); c.arc(mx, mY, mr, 0, 7); c.fill();
    for (k = 0; k < 7; k++) { c.fillStyle = 'rgba(150,140,110,.35)'; c.beginPath(); c.arc(mx + (R() - 0.5) * mr * 1.2, mY + (R() - 0.5) * mr * 1.2, (4 + R() * 9) * s, 0, 7); c.fill(); }
    /* Kuppel der Sternwarte und Hügel */
    c.fillStyle = '#05060e';
    c.beginPath(); c.moveTo(0, h); c.lineTo(0, h - 60 * s); c.quadraticCurveTo(w * 0.25, h - 120 * s, w * 0.5, h - 70 * s); c.quadraticCurveTo(w * 0.8, h - 30 * s, w, h - 90 * s); c.lineTo(w, h); c.fill();
    var kx = w * 0.12, ky = h - 85 * s; c.beginPath(); c.arc(kx, ky, 46 * s, Math.PI, 0); c.fill(); c.fillRect(kx - 46 * s, ky, 92 * s, 40 * s);
    c.fillStyle = '#ffd890'; c.fillRect(kx - 6 * s, ky - 40 * s, 12 * s, 26 * s); glut(c, kx, ky - 26 * s, 40 * s, '#ffc860', 0.4);
    glut(c, w / 2, h * my, Math.max(w, h) * 0.5, '#8ab0ff', 0.14);
    vignette(c, w, h, 0.5, my);
  },
  herbst: function (c, w, h, R, s, my) {
    fuell(c, w, h, [[0, '#f0a04a'], [0.4, '#a84a14'], [1, '#1a0a02']]);
    glut(c, w * 0.5, h * 0.12, Math.max(w, h) * 0.45, '#fff0b0', 0.45);
    c.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 7; i++) { var x = w * (0.1 + i * 0.14) + (R() - 0.5) * 40 * s; c.fillStyle = lin(c, 0, 0, 0, h, [[0, 'rgba(255,230,160,.14)'], [1, 'rgba(255,230,160,0)']]); c.beginPath(); c.moveTo(w * 0.5, -20); c.lineTo(x - 30 * s, h); c.lineTo(x + 30 * s, h); c.fill(); }
    c.globalCompositeOperation = 'source-over';
    bokeh(c, R, w, h, 40, ['#ffb040', '#ff7020', '#ffd060'], 20 * s, 70 * s, 0.06, 0.18, 0, 0.8, false);
    [[0.35, '#6a2a0e', 14], [0.8, '#2a1004', 6]].forEach(function (L) {
      c.globalAlpha = L[0];
      for (var k = 0; k < L[2]; k++) {
        var tx = L[2] < 10 ? (R() < 0.5 ? R() * w * 0.2 : w - R() * w * 0.2) : R() * w, tb = (L[2] < 10 ? 40 + R() * 30 : 14 + R() * 14) * s;
        stamm(c, tx, 0, h, tb, L[1], mische(L[1], '#000000', 0.5));
        c.strokeStyle = L[1]; c.lineCap = 'round';
        for (var a = 0; a < 3; a++) { var ay = R() * h * 0.6, ar = R() < 0.5 ? -1 : 1; c.lineWidth = tb * 0.3; c.beginPath(); c.moveTo(tx, ay + 40 * s); c.quadraticCurveTo(tx + ar * 50 * s, ay, tx + ar * (90 + R() * 60) * s, ay - 30 * s); c.stroke(); }
      }
      c.globalAlpha = 1;
    });
    var LF = ['#e8501a', '#f0a020', '#c8301a', '#ffcc40', '#a83a10'];
    for (i = 0; i < 160; i++) { var y = h - R() * 90 * s; ahorn(c, R() * w, y, (8 + R() * 10) * s, R() * 7, LF[i % LF.length]); }
    for (i = 0; i < 40; i++) { var lx = R() < 0.6 ? (R() < 0.5 ? R() * w * 0.3 : w - R() * w * 0.3) : R() * w; ahorn(c, lx, R() * h * 0.85, (10 + R() * 16) * s, R() * 7, LF[i % LF.length]); }
    glut(c, w / 2, h * my, Math.max(w, h) * 0.5, '#ffd080', 0.2);
    vignette(c, w, h, 0.55, my);
  },
  palast: function (c, w, h, R, s, my) {
    fuell(c, w, h, [[0, '#121c44'], [0.6, '#2a3a6a'], [1, '#0a1028']]);
    var abst = 230 * s, sb = 56 * s, boden = h - 70 * s;
    /* Bögen */
    for (var x = (w / 2) % abst - abst; x < w + abst; x += abst) {
      c.strokeStyle = lin(c, 0, 0, 0, h * 0.4, [[0, '#d8d0c2'], [1, '#a8a092']]); c.lineWidth = 26 * s;
      c.beginPath(); c.arc(x + abst / 2, h * 0.32, (abst - sb) / 2 + 13 * s, Math.PI, 0); c.stroke();
      c.strokeStyle = '#d8a84a'; c.lineWidth = 3 * s; c.beginPath(); c.arc(x + abst / 2, h * 0.32, (abst - sb) / 2 + 26 * s, Math.PI, 0); c.stroke();
      glut(c, x + abst / 2, h * 0.2, 80 * s, '#ffd890', 0.5);
      for (var k = 0; k < 6; k++) funkeln(c, x + abst / 2 + (k - 2.5) * 10 * s, h * 0.2 + (k % 2) * 8 * s, 2.5 * s, '#fff6d0', 0.8);
    }
    /* Säulen */
    for (x = (w / 2) % abst - abst; x < w + abst; x += abst) {
      c.fillStyle = lin(c, x - sb / 2, 0, x + sb / 2, 0, [[0, '#8a8274'], [0.3, '#f4efe6'], [0.55, '#e4ddd0'], [1, '#7a7264']]);
      c.fillRect(x - sb / 2, h * 0.32 - 10 * s, sb, boden - h * 0.32 + 10 * s);
      c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 2 * s; for (var r = -2; r <= 2; r++) { c.beginPath(); c.moveTo(x + r * sb * 0.18, h * 0.32); c.lineTo(x + r * sb * 0.18, boden); c.stroke(); }
      c.fillStyle = lin(c, 0, h * 0.32 - 34 * s, 0, h * 0.32, [[0, '#f0d080'], [1, '#a87a20']]); c.fillRect(x - sb * 0.8, h * 0.32 - 34 * s, sb * 1.6, 24 * s);
      c.fillStyle = lin(c, 0, boden - 22 * s, 0, boden, [[0, '#e8e0d2'], [1, '#8a8274']]); c.fillRect(x - sb * 0.75, boden - 22 * s, sb * 1.5, 22 * s);
    }
    /* Boden mit Schachbrett */
    c.fillStyle = lin(c, 0, boden, 0, h, [[0, '#d8d0c4'], [1, '#6a6458']]); c.fillRect(0, boden, w, h - boden);
    for (var i = 0; i < 40; i++) { if (i % 2) continue; c.fillStyle = 'rgba(30,40,80,.35)'; c.beginPath(); var x0 = (i - 20) * 60 * s + w / 2; c.moveTo(x0, boden); c.lineTo(x0 + 60 * s, boden); c.lineTo(w / 2 + (x0 + 60 * s - w / 2) * 2.2, h); c.lineTo(w / 2 + (x0 - w / 2) * 2.2, h); c.fill(); }
    c.fillStyle = 'rgba(10,16,48,.45)'; c.fillRect(0, 0, w, h);
    glut(c, w / 2, h * my, Math.max(w, h) * 0.55, '#ffe0a0', 0.3);
    bokeh(c, R, w, h, 50, ['#ffe8b0', '#fff6e0'], 1.5 * s, 4 * s, 0.35, 0.8, 0, 0.7, false);
    vignette(c, w, h, 0.6, my);
  },
  oase: function (c, w, h, R, s, my) {
    fuell(c, w, h, [[0, '#2a1a4a'], [0.3, '#a8402a'], [0.55, '#f0a050'], [1, '#6a3010']]);
    for (var i = 0; i < 80; i++) { c.fillStyle = 'rgba(255,255,255,' + (R() * 0.6) + ')'; c.fillRect(R() * w, R() * h * 0.25, 1.5 * s, 1.5 * s); }
    var sx = w * 0.5, sy = h * 0.52;
    glut(c, sx, sy, Math.max(w, h) * 0.5, '#ffd070', 0.5);
    c.fillStyle = lin(c, 0, sy - 70 * s, 0, sy + 70 * s, [[0, '#fff2b0'], [1, '#ff9a40']]); c.beginPath(); c.arc(sx, sy, 70 * s, 0, 7); c.fill();
    var DU = [['#d0783a', '#a8521e', 0.55], ['#b8622a', '#8a4014', 0.68], ['#8a4418', '#5a2808', 0.82]];
    DU.forEach(function (d, k) {
      var y0 = h * d[2]; c.fillStyle = lin(c, 0, y0 - 60 * s, 0, h, [[0, d[0]], [1, d[1]]]);
      c.beginPath(); c.moveTo(0, h); var ph = R() * 7;
      for (var x = 0; x <= w; x += 8 * s) c.lineTo(x, y0 + Math.sin(x / (180 * s) + ph) * 30 * s + Math.sin(x / (70 * s) + ph * 2) * 8 * s);
      c.lineTo(w, h); c.fill();
      if (k === 1) { palme(c, w * 0.1, y0 + 10 * s, 190 * s, '#2a1206', R); palme(c, w * 0.9, y0 + 4 * s, 220 * s, '#2a1206', R); palme(c, w * 0.8, y0 + 14 * s, 140 * s, '#3a1a08', R); }
    });
    for (i = 0; i < 6; i++) { var lx = R() < 0.5 ? R() * w * 0.28 : w - R() * w * 0.28, ly = h * (0.72 + R() * 0.2); glut(c, lx, ly, 50 * s, '#ffb040', 0.7); c.fillStyle = '#ffe0a0'; c.beginPath(); c.arc(lx, ly, 5 * s, 0, 7); c.fill(); }
    vignette(c, w, h, 0.5, my);
  },
  nordlicht: function (c, w, h, R, s, my) {
    fuell(c, w, h, [[0, '#020a16'], [0.55, '#0a2a4a'], [1, '#0c3050']]);
    for (var i = 0; i < 300; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.2 + R() * 0.7) + ')'; c.beginPath(); c.arc(R() * w, R() * h * 0.7, s * (0.5 + R() * 1.2), 0, 7); c.fill(); }
    c.globalCompositeOperation = 'lighter';
    [['#40ffa0', 0.3, 0.2], ['#40c8ff', 0.42, 0.14], ['#b070ff', 0.22, 0.1]].forEach(function (b, k) {
      var ph = R() * 7, amp = 50 * s;
      for (var x = 0; x < w; x += 3 * s) {
        var y = h * b[1] + Math.sin(x / (160 * s) + ph) * amp + Math.sin(x / (60 * s) + ph * 3) * 12 * s, l = (90 + Math.sin(x / (40 * s) + ph) * 40) * s;
        c.fillStyle = lin(c, 0, y - l, 0, y + 10 * s, [[0, rgba(b[0], 0)], [0.8, rgba(b[0], b[2])], [1, rgba(b[0], 0)]]);
        c.fillRect(x, y - l, 3 * s, l + 10 * s);
      }
      void k;
    });
    c.globalCompositeOperation = 'source-over';
    for (var k = 0; k < 2; k++) {
      var y0 = h * (0.78 + k * 0.08); c.fillStyle = lin(c, 0, y0 - 40 * s, 0, h, [[0, k ? '#e8f4ff' : '#b8d4ee'], [1, k ? '#a8c8e8' : '#6a8ab0']]);
      c.beginPath(); c.moveTo(0, h); var ph2 = R() * 7; for (var x2 = 0; x2 <= w; x2 += 10 * s) c.lineTo(x2, y0 + Math.sin(x2 / (220 * s) + ph2) * 30 * s); c.lineTo(w, h); c.fill();
      for (var t = 0; t < (k ? 6 : 12); t++) { var tx = R() < 0.5 ? R() * w * 0.3 : w - R() * w * 0.3; tanne(c, tx, y0 + Math.sin(tx / (220 * s) + ph2) * 30 * s + 6 * s, (k ? 110 : 60) * s * (0.7 + R() * 0.5), k ? '#0a2236' : '#1c3a54'); }
    }
    glut(c, w / 2, h * my, Math.max(w, h) * 0.5, '#a0e0ff', 0.18);
    bokeh(c, R, w, h, 60, ['#ffffff', '#dff0ff'], 1.5 * s, 4.5 * s, 0.3, 0.8, 0, 1, false);
    vignette(c, w, h, 0.45, my);
  },
  schatz: function (c, w, h, R, s, my) {
    fuell(c, w, h, [[0, '#1c061c'], [0.55, '#3a0a3a'], [1, '#0c020c']]);
    for (var i = 0; i < 30; i++) { var x = R() < 0.5 ? R() * w * 0.25 : w - R() * w * 0.25; scheibe(c, x, R() * h, (60 + R() * 120) * s, '#0a020a', 0.6); }
    glut(c, w / 2, h * 0.95, Math.max(w, h) * 0.6, '#ffb030', 0.4);
    glut(c, w / 2, h * my, Math.max(w, h) * 0.5, '#ffd070', 0.25);
    /* Münzberge */
    var berge = [[0.1, 0.9, 260], [0.9, 0.88, 300], [0.5, 1.02, 420], [0.28, 0.98, 200], [0.74, 0.97, 220]];
    berge.forEach(function (b) {
      var bx = b[0] * w, by = b[1] * h, br = b[2] * s;
      for (var k = 0; k < br * 0.9 / s; k++) {
        var a = R() * Math.PI, rr = Math.sqrt(R()) * br, mx = bx + Math.cos(a) * rr, mY = by - Math.sin(a) * rr * 0.45, mr = (7 + R() * 5) * s;
        c.fillStyle = lin(c, 0, mY - mr * 0.5, 0, mY + mr * 0.5, [[0, '#fff2a0'], [0.5, '#e8b030'], [1, '#8a5a08']]);
        c.beginPath(); c.ellipse(mx, mY, mr, mr * 0.45, (R() - 0.5) * 0.5, 0, 7); c.fill();
        c.strokeStyle = 'rgba(90,50,0,.5)'; c.lineWidth = 0.8 * s; c.stroke();
      }
    });
    /* Edelsteine */
    var ED = ['#e0103a', '#10b060', '#2a6af0', '#a040f0', '#ffffff'];
    for (i = 0; i < 26; i++) {
      var ex = R() * w, ey = h - R() * 140 * s, er = (6 + R() * 8) * s, f = ED[i % ED.length];
      c.fillStyle = lin(c, ex - er, ey - er, ex + er, ey + er, [[0, mische(f, '#ffffff', 0.6)], [0.5, f], [1, mische(f, '#000000', 0.5)]]);
      c.beginPath(); c.moveTo(ex, ey - er); c.lineTo(ex + er * 0.8, ey - er * 0.2); c.lineTo(ex, ey + er); c.lineTo(ex - er * 0.8, ey - er * 0.2); c.fill();
      funkeln(c, ex - er * 0.2, ey - er * 0.4, 2.5 * s, '#ffffff', 0.9);
    }
    for (i = 0; i < 30; i++) funkeln(c, R() * w, h * (0.6 + R() * 0.4), (2 + R() * 4) * s, '#fff2c0', 0.8);
    bokeh(c, R, w, h, 40, ['#ffd070', '#ffb040'], 2 * s, 5 * s, 0.3, 0.7, 0, 1, true);
    vignette(c, w, h, 0.55, my);
  }
};

/* malt die Kulisse in ein <canvas> (nur wenn sich Welt oder Größe geändert hat) */
WS.kulisse = function (cv, wd, my) {
  var w0 = cv.clientWidth, h0 = cv.clientHeight; if (!w0 || !h0) return;
  var q = Math.min(1.25, window.devicePixelRatio || 1), w = Math.round(w0 * q), h = Math.round(h0 * q);
  var key = wd.id + w + 'x' + h + Math.round((my || 0.55) * 40);
  if (cv._key === key) return;
  cv._key = key; cv.width = w; cv.height = h;
  var c = cv.getContext('2d'), s = Math.max(w, h * 0.75) / 1000 * Math.max(0.75, Math.min(1.3, Math.min(w, h) / 700));
  var maler = MALER[wd.id] || MALER.bibliothek;
  try { maler(c, w, h, zufall(wd.id.length * 977 + 13), s, my || 0.55); } catch (e) { fuell(c, w, h, [[0, wd.bg[0]], [1, wd.bg[1]]]); }
};
})();
/* 💎 Wortschatz – Teil 3: Klänge und Vibration (alles selbst erzeugt, keine Dateien, keine Stimme)
   Beim Wischen klingt jeder Stein wie eine kleine Holz-Marimba und klettert die Tonleiter hinauf.
   Gefundene Wörter: Glöckchen-Lauf, jeder Buchstabe landet mit einem hellen Ping im Kästchen.
   Fallende Steine klacken wie Elfenbein auf Holz. Bonuswörter klimpern wie Münzen. Dazu auf Wunsch leise Spieluhr. */
(function () {
'use strict';
var WS = window.Wortschatz = window.Wortschatz || {};
var LEITER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36];
function hz(halbton) { return 440 * Math.pow(2, (halbton + 3) / 12); }   /* 0 = C5 */

function Ton() { this.an = true; this.musik = false; this.vib = true; this.A = null; this.zeit = {}; this.laut = 0.85; this.mT = 0; this.grund = 0; }
Ton.prototype.ac = function () {
  if (!this.A) {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    var A = this.A = new AC();
    this.komp = A.createDynamicsCompressor(); this.komp.threshold.value = -14; this.komp.ratio.value = 5;
    this.haupt = A.createGain(); this.haupt.gain.value = this.laut;
    var n = Math.floor(A.sampleRate * 1.5), ib = A.createBuffer(2, n, A.sampleRate);
    for (var k = 0; k < 2; k++) { var d = ib.getChannelData(k); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.4); }
    this.hall = A.createConvolver(); this.hall.buffer = ib;
    this.hallG = A.createGain(); this.hallG.gain.value = 0.24;
    this.haupt.connect(this.komp); this.haupt.connect(this.hall); this.hall.connect(this.hallG); this.hallG.connect(this.komp);
    this.komp.connect(A.destination);
    var m = A.sampleRate, b = A.createBuffer(1, m, m), dd = b.getChannelData(0);
    for (i = 0; i < m; i++) dd[i] = Math.random() * 2 - 1;
    this.rausch = b;
  }
  if (this.A.state === 'suspended') try { this.A.resume(); } catch (e) {}
  return this.A;
};
Ton.prototype.darf = function (k, ab) { var t = this.A.currentTime; if (this.zeit[k] && t - this.zeit[k] < ab) return false; this.zeit[k] = t; return true; };
Ton.prototype.osz = function (typ, f0, f1, t0, dauer, laut, ziel) {
  var A = this.A, o = A.createOscillator(), g = A.createGain();
  o.type = typ; o.frequency.setValueAtTime(f0, t0); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dauer);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut, t0 + Math.min(0.006, dauer * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
  o.connect(g); g.connect(ziel || this.haupt); o.start(t0); o.stop(t0 + dauer + 0.02);
};
Ton.prototype.krach = function (t0, dauer, laut, typ, f0, f1, q) {
  var A = this.A, s = A.createBufferSource(), fl = A.createBiquadFilter(), g = A.createGain();
  s.buffer = this.rausch; s.loop = true;
  fl.type = typ || 'bandpass'; fl.frequency.setValueAtTime(f0, t0); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t0 + dauer); fl.Q.value = q || 1;
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut, t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
  s.connect(fl); fl.connect(g); g.connect(this.haupt); s.start(t0, Math.random() * 0.5); s.stop(t0 + dauer + 0.02);
};
Ton.prototype.glocke = function (f, t0, laut, lang) {
  lang = lang || 1.2;
  this.osz('sine', f, f, t0, lang, laut);
  this.osz('sine', f * 2.76, f * 2.76, t0, lang * 0.45, laut * 0.3);
  this.osz('sine', f * 5.4, f * 5.4, t0, lang * 0.2, laut * 0.14);
};
/* Marimba: weicher Holzschlag mit kurzem Nachklang */
Ton.prototype.marimba = function (f, t0, laut) {
  this.osz('sine', f, f, t0, 0.55, laut);
  this.osz('sine', f * 4, f * 4, t0, 0.08, laut * 0.35);
  this.osz('triangle', f * 2, f * 2, t0, 0.18, laut * 0.18);
  this.krach(t0, 0.02, laut * 0.5, 'bandpass', 2400, 0, 3);
};
Ton.prototype.spiel = function (art, x) {
  if (!this.an) return;
  var A = this.ac(); if (!A) return;
  var t = A.currentTime, i, g0 = this.grund || 0;
  try {
    switch (art) {
      case 'stein':      /* Stein beim Wischen angetippt – klettert die Leiter hinauf */
        this.marimba(hz(LEITER[Math.min(LEITER.length - 1, x || 0)] + g0 - 12), t, 0.16);
        break;
      case 'zurueck':    /* einen Stein zurück */
        this.marimba(hz(LEITER[Math.max(0, (x || 0))] + g0 - 17), t, 0.08);
        break;
      case 'wort':       /* Wort gefunden: Glöckchen-Lauf */
        for (i = 0; i < 5; i++) this.glocke(hz(LEITER[i * 2] + g0), t + i * 0.06, 0.07, 1.1);
        this.krach(t, 0.5, 0.025, 'highpass', 7000);
        break;
      case 'kaestchen':  /* Buchstabe landet im Kästchen */
        if (!this.darf('kae', 0.03)) return;
        this.osz('sine', hz(LEITER[Math.min(12, (x || 0) + 3)] + 12 + g0), 0, t, 0.22, 0.045);
        this.krach(t, 0.03, 0.06, 'bandpass', 3800, 0, 5);
        break;
      case 'klack':      /* Stein landet auf Stein */
        if (!this.darf('klack', 0.045)) return;
        var f = 900 + Math.random() * 500 - (x || 0) * 40;
        this.krach(t, 0.035, 0.22, 'bandpass', f, f * 0.7, 4);
        this.osz('triangle', f * 0.5, f * 0.35, t, 0.05, 0.05);
        break;
      case 'bonus':      /* Bonuswort: Münzen klimpern */
        [0, 0.07, 0.15].forEach(function (d, k) { this.osz('sine', 2600 + k * 340, 2600 + k * 340, t + d, 0.25, 0.05); this.osz('sine', 3900 + k * 400, 0, t + d, 0.12, 0.025); this.krach(t + d, 0.03, 0.05, 'highpass', 6000); }, this);
        break;
      case 'glas':       /* Bonusglas voll */
        for (i = 0; i < 8; i++) this.osz('sine', 2200 + i * 260, 0, t + i * 0.05, 0.3, 0.04);
        this.glocke(hz(24 + g0), t + 0.45, 0.09, 1.6);
        break;
      case 'falsch':     /* kein Wort – weiches dumpfes Tok */
        this.osz('sine', 210, 150, t, 0.16, 0.14); this.krach(t, 0.06, 0.08, 'lowpass', 700, 300, 1);
        break;
      case 'schon':      /* schon gefunden */
        this.osz('sine', hz(7 + g0 - 12), 0, t, 0.14, 0.05); this.osz('sine', hz(7 + g0 - 12), 0, t + 0.12, 0.14, 0.05);
        break;
      case 'edel':       /* Edelstein eingesammelt */
        this.glocke(hz(28 + g0), t, 0.08, 1.4); this.glocke(hz(35 + g0), t + 0.09, 0.05, 1.2);
        this.krach(t, 0.4, 0.03, 'highpass', 8000);
        break;
      case 'gold':
        for (i = 0; i < 4; i++) this.osz('sine', 3000 + Math.random() * 900, 0, t + i * 0.05, 0.18, 0.04);
        break;
      case 'nebel':
        this.krach(t, 0.5, 0.06, 'bandpass', 900, 3800, 0.8);
        this.glocke(hz(19 + g0), t + 0.12, 0.04, 0.8);
        break;
      case 'mischen':
        this.krach(t, 0.45, 0.09, 'bandpass', 600, 2600, 1.2);
        for (i = 0; i < 9; i++) this.krach(t + 0.05 + i * 0.045, 0.03, 0.12, 'bandpass', 900 + Math.random() * 700, 0, 4);
        break;
      case 'zauber':     /* Rettung: zwei Steine tauschen – funkelnder Lauf hinauf und wieder hinab */
        for (i = 0; i < 12; i++) this.osz('sine', hz(LEITER[i] + 12 + g0), 0, t + i * 0.045, 0.35, 0.035);
        for (i = 0; i < 8; i++) this.osz('sine', hz(LEITER[11 - i] + 12 + g0), 0, t + 0.6 + i * 0.05, 0.4, 0.03);
        this.krach(t, 0.9, 0.03, 'highpass', 6500);
        break;
      case 'tipp':
        this.glocke(hz(16 + g0), t, 0.06, 0.8); this.glocke(hz(21 + g0), t + 0.1, 0.05, 0.9); this.glocke(hz(28 + g0), t + 0.2, 0.04, 1);
        break;
      case 'knopf':
        this.osz('sine', 660, 990, t, 0.06, 0.05);
        break;
      case 'muenze':
        if (!this.darf('mz', 0.05)) return;
        this.osz('sine', 2800 + Math.random() * 400, 0, t, 0.12, 0.03);
        break;
      case 'sieg':       /* kleine Fanfare + Glockenregen */
        var fan = [[0, 0], [4, 0.13], [7, 0.26], [12, 0.39], [16, 0.62]];
        fan.forEach(function (n, k) { this.glocke(hz(n[0] + g0), t + n[1], k === 4 ? 0.14 : 0.1, k === 4 ? 2.2 : 1); this.osz('triangle', hz(n[0] + g0 - 12), 0, t + n[1], 0.35, 0.05); }, this);
        for (i = 0; i < 14; i++) this.osz('sine', hz(LEITER[(i * 3) % LEITER.length] + 12 + g0), 0, t + 0.8 + i * 0.07, 0.4, 0.03);
        break;
      case 'stern':
        this.glocke(hz([12, 16, 19][x || 0] + g0), t, 0.1, 1.2);
        this.krach(t, 0.3, 0.03, 'highpass', 7000);
        break;
      case 'neu':
        [0, 7, 12, 16].forEach(function (n, k) { this.glocke(hz(n + 7 + g0), t + k * 0.09, 0.06, 0.9); }, this);
        break;
      case 'truhe':
        this.krach(t, 0.12, 0.2, 'bandpass', 500, 260, 2); this.osz('triangle', 180, 120, t, 0.2, 0.08);
        for (i = 0; i < 10; i++) this.osz('sine', hz(LEITER[i] + 12 + g0), 0, t + 0.2 + i * 0.05, 0.5, 0.04);
        break;
    }
  } catch (e) {}
};

var iosSchalter = null;
function iosTick() {
  try {
    if (!iosSchalter) {
      var l = document.createElement('label'); l.setAttribute('aria-hidden', 'true');
      l.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
      var c = document.createElement('input'); c.type = 'checkbox'; c.setAttribute('switch', ''); c.tabIndex = -1;
      l.appendChild(c); document.body.appendChild(l); iosSchalter = l;
    }
    iosSchalter.click();
  } catch (e) {}
}
var IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
Ton.prototype.ruck = function (art) {
  if (!this.vib || !this.beruehrt) return;
  var ms = { stein: 5, wort: [18, 40, 18], falsch: [10, 30, 10], bonus: 12, sieg: [30, 60, 30, 60, 50], knopf: 6 }[art] || 6;
  if (navigator.vibrate && !IOS) { try { navigator.vibrate(ms); } catch (e) {} return; }
  if (IOS) { var n = Array.isArray(ms) ? Math.ceil(ms.length / 2) : 1; for (var i = 0; i < n; i++) setTimeout(iosTick, i * 90); }
};

/* leise Spieluhr: ruhige Melodie, Tonart je Welt */
var LIED = [[0, 2], [4, 1], [7, 1], [12, 2], [11, 1], [7, 1], [9, 2], [7, 1], [4, 1], [5, 2], [4, 1], [2, 1], [0, 3],
  [7, 1], [9, 1], [12, 2], [14, 1], [12, 1], [11, 2], [9, 1], [7, 1], [9, 2], [5, 1], [4, 1], [2, 2], [4, 1], [0, 1], [0, 3]];
Ton.prototype.musikAn = function (an) {
  this.musik = !!an;
  clearInterval(this.mT); this.mT = 0;
  if (!this.musik || !this.an) return;
  var A = this.ac(); if (!A) return;
  var self = this, schlag = 0.38, pos = 0, naechst = A.currentTime + 0.3;
  if (!this.musikG) { this.musikG = A.createGain(); this.musikG.gain.value = 0.36; this.musikG.connect(this.haupt); }
  this.mT = setInterval(function () {
    if (!self.musik || !self.an || !self.A || document.hidden) return;
    var jetzt = self.A.currentTime;
    if (naechst < jetzt) naechst = jetzt + 0.05;
    while (naechst < jetzt + 0.6) {
      var n = LIED[pos % LIED.length], f = hz(n[0] - 5 + (self.grund || 0));
      self.osz('sine', f, f, naechst, 1.6, 0.05, self.musikG);
      self.osz('sine', f * 3.01, f * 3.01, naechst, 0.5, 0.012, self.musikG);
      if (pos % 4 === 0) self.osz('sine', f / 2, f / 2, naechst, 1.8, 0.025, self.musikG);
      naechst += n[1] * schlag; pos++;
      if (pos % LIED.length === 0) naechst += schlag * 6;
    }
  }, 200);
};
Ton.prototype.schlafen = function () { if (this.A && this.A.state === 'running') try { this.A.suspend(); } catch (e) {} };
Ton.prototype.wach = function () { if (this.A && this.A.state === 'suspended') try { this.A.resume(); } catch (e) {} };
Ton.prototype.zu = function () { clearInterval(this.mT); if (this.A) try { this.A.close(); } catch (e) {} this.A = null; };
WS.Ton = Ton;
})();
/* 💎 Wortschatz – Teil 4: das Spiel (Oberfläche, Wischen, Joker, Fortschritt, Speichern)
   Oben die Tafel mit Thema und Wort-Kästchen, in der Mitte die 3D-Vitrine, unten die Joker.
   Wischen über Steine, die mit einer Kante aneinanderliegen (nie schräg) – loslassen prüft das Wort.
   Gesuchtes Wort: Buchstaben fliegen in die Kästchen, die Steine verschwinden, alle anderen bleiben fest in ihren Fächern (wie Word Tiles).
   Echtes, aber nicht gesuchtes Wort: Bonuswort (füllt das Bonus-Glas).
   window.Wortschatz.start(container, { heim, speicher }) */
(function () {
'use strict';
var WS = window.Wortschatz = window.Wortschatz || {};
var K;
var EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';
var SCHRIFT = 'ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif';
var TITEL = '"SpielSchrift",' + SCHRIFT;
var SERIF = '"Georgia","Book Antiqua","Palatino Linotype","Times New Roman",serif';
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function zahl(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function jetzt() { return performance.now(); }

var FORM_NAME = { rechteck: '', herz: 'Corazón', raute: 'Rombo', ring: 'Anillo', kreuz: 'Cruz', sanduhr: 'Reloj de Arena', fliege: 'Lazo', tor: 'Portal', pilz: 'Hongo', welle: 'Ola', treppe: 'Escalera', becher: 'Copa' };
var SCHAETZE = [
  { sym: '🪶', name: 'Pluma Dorada' }, { sym: '🌹', name: 'Rosa de Cristal' }, { sym: '🐚', name: 'Ostra de Perlas' },
  { sym: '🏮', name: 'Farol de Jade' }, { sym: '🔭', name: 'Globo Estelar' }, { sym: '🍁', name: 'Hoja de Ámbar' },
  { sym: '👑', name: 'Corona de Mármol' }, { sym: '🏺', name: 'Jarrón Turquesa' }, { sym: '❄️', name: 'Cristal de Hielo' }, { sym: '💎', name: 'Diamante Real' }
];

var CSS = '' +
  '.ws{position:absolute;inset:0;overflow:hidden;overflow:clip;color:#fff;font-family:' + SCHRIFT + ';user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;--k:30px;--wa:#3b2415;--wb:#120904}' +
  '.ws *{box-sizing:border-box}' +
  ':where(.ws) button{font:inherit;color:inherit;border:0;margin:0;padding:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
  '.ws-grund{position:absolute;inset:0;overflow:hidden;background:radial-gradient(120% 70% at 50% 58%,var(--wa) 0%,var(--wb) 78%);transition:background .6s}' +
  '.ws-grund::before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 50% 50%,rgba(255,255,255,.06) 0 1.2px,transparent 1.6px) 0 0/22px 22px,radial-gradient(circle at 50% 50%,rgba(255,255,255,.035) 0 1px,transparent 1.4px) 11px 11px/22px 22px}' +
  '.ws-grund::after{content:"";position:absolute;left:50%;top:56%;width:130vmax;height:90vmax;transform:translate(-50%,-50%);background:radial-gradient(closest-side,rgba(255,226,160,.16),rgba(255,226,160,0));pointer-events:none}' +
  '.ws-kulisse{position:absolute;left:-2%;top:-2%;width:104%;height:104%;display:block;filter:blur(1.3px)}' +
  '.ws-buehne{position:absolute;inset:0;touch-action:none}' +
  '.ws-3d{position:absolute;left:0;top:0;display:block}' +
  /* oben */
  '.ws-oben{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top)) 10px 0;max-width:600px;margin:0 auto;pointer-events:none;z-index:5}' +
  '.ws-oben>*{pointer-events:auto}.ws-luecke{flex:1}' +
  '.ws.ws-imstart .ws-oben{opacity:0;pointer-events:none}' +
  '.ws-rund{width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:19px;background:linear-gradient(rgba(40,24,10,.78),rgba(16,9,3,.85));border:1.5px solid rgba(255,214,120,.6);box-shadow:0 3px 10px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,240,200,.25)}' +
  '.ws-rund:active{transform:scale(.93)}' +
  '.ws-pille{display:flex;align-items:center;gap:6px;height:38px;padding:0 13px 0 10px;border-radius:20px;background:linear-gradient(rgba(40,24,10,.78),rgba(16,9,3,.85));border:1.5px solid rgba(255,214,120,.55);box-shadow:0 3px 10px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,240,200,.2);white-space:nowrap}' +
  '.ws-pille i{font-style:normal;font-family:' + EMO + ';font-size:18px}' +
  '.ws-pille b{font-family:' + TITEL + ';font-weight:400;font-size:19px;letter-spacing:.02em;color:#ffe08a;text-shadow:0 2px 0 rgba(0,0,0,.4)}' +
  '.ws-mz.ws-plus{animation:wsPuls .4s}' +
  '@keyframes wsPuls{50%{transform:scale(1.12)}}' +
  /* Tafel mit Thema und Kästchen */
  '.ws-tafel{position:absolute;left:50%;top:calc(54px + env(safe-area-inset-top));transform:translateX(-50%);width:min(calc(100% - 16px),580px);border-radius:20px;padding:8px 10px 11px;z-index:4;' +
    'background:linear-gradient(180deg,rgba(30,18,8,.74),rgba(12,7,3,.82));border:1.5px solid rgba(255,214,120,.58);box-shadow:0 10px 26px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,240,200,.25),inset 0 0 0 4px rgba(255,214,120,.07)}' +
  '.ws-tafel::before,.ws-tafel::after{content:"✦";position:absolute;top:7px;font-size:11px;color:rgba(255,214,120,.7)}.ws-tafel::before{left:10px}.ws-tafel::after{right:10px}' +
  '.ws-thema{display:flex;align-items:center;justify-content:center;gap:8px;min-height:30px}' +
  '.ws-thema i{font-style:normal;font-family:' + EMO + ';font-size:24px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.4))}' +
  '.ws-thema b{font-family:' + TITEL + ';font-weight:400;font-size:24px;letter-spacing:.03em;background:linear-gradient(#fff6d6 25%,#f1c35a 85%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 rgba(0,0,0,.45))}' +
  '.ws-thema small{font-size:12px;font-weight:800;color:rgba(255,230,180,.7);margin-left:2px}' +
  '.ws-worte{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:calc(var(--k)*.32) calc(var(--k)*.5);margin-top:6px}' +
  '.ws-gruppe{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:calc(var(--k)*.32) calc(var(--k)*.5);width:100%}' +
  '.ws-gruppe+.ws-gruppe{margin-top:calc(var(--k)*.25);padding-top:calc(var(--k)*.25);border-top:1px solid rgba(255,214,120,.25)}' +
  '.ws-gk{width:100%;text-align:center;font-weight:900;font-size:13px;color:#ffe2a0;letter-spacing:.03em}' +
  '.ws-w{display:flex;gap:max(2px,calc(var(--k)*.08))}' +
  '.ws-k{position:relative;width:var(--k);height:var(--k);border-radius:calc(var(--k)*.22);display:flex;align-items:center;justify-content:center;' +
    'background:linear-gradient(180deg,rgba(255,255,255,.12),rgba(255,255,255,.04));border:1px solid rgba(255,220,150,.4);box-shadow:inset 0 2px 5px rgba(0,0,0,.5);' +
    'font:700 calc(var(--k)*.64)/1 ' + SERIF + ';color:rgba(255,236,180,.85)}' +
  '.ws-k.auf{color:#ffe7a6;text-shadow:0 0 6px rgba(255,200,90,.6)}' +
  '.ws-w.gef .ws-k{background:linear-gradient(180deg,#fffaf0 0%,#efe0bd 100%);border-color:#d6a84a;color:#4a2a08;box-shadow:0 2px 0 #9a6a1a,0 3px 6px rgba(0,0,0,.35),inset 0 1px 0 #fff}' +
  '.ws-k.pop{animation:wsPop .38s cubic-bezier(.2,1.6,.4,1)}' +
  '@keyframes wsPop{from{transform:scale(.4)}}' +
  '.ws-w.glanz .ws-k::after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.85) 50%,transparent 70%) -150% 0/300% 100% no-repeat;animation:wsGlanz .7s ease-out forwards}' +
  '@keyframes wsGlanz{to{background-position:150% 0}}' +
  '.ws-satz{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:calc(var(--k)*.3) calc(var(--k)*.34);font:700 calc(var(--k)*.66)/1.2 ' + SERIF + ';color:#fff2d0}' +
  /* Wort beim Wischen */
  '.ws-blase{position:absolute;left:50%;transform:translateX(-50%);z-index:6;display:flex;gap:4px;padding:5px 9px;border-radius:16px;pointer-events:none;opacity:0;transition:opacity .18s;' +
    'background:linear-gradient(rgba(30,18,8,.82),rgba(12,7,3,.88));border:1.5px solid rgba(255,214,120,.6);box-shadow:0 6px 16px rgba(0,0,0,.4)}' +
  '.ws-blase.da{opacity:1}' +
  '.ws-blase span{min-width:26px;height:30px;padding:0 3px;border-radius:7px;display:flex;align-items:center;justify-content:center;font:700 21px/1 ' + SERIF + ';color:#4a2a08;background:linear-gradient(#fffaf0,#ecdcb4);box-shadow:0 2px 0 #9a6a1a}' +
  '.ws-blase.gut{border-color:#7be08a;box-shadow:0 0 18px rgba(120,230,140,.6)}' +
  '.ws-blase.bonus{border-color:#ffd24a;box-shadow:0 0 18px rgba(255,210,80,.7)}' +
  '.ws-blase.falsch{border-color:#ff8a7a;animation:wsWackel .35s}' +
  '.ws-blase.schon{opacity:.85;filter:saturate(.3)}' +
  '.ws-blase em{font-style:normal;font-size:13px;font-weight:900;color:#ffe08a;align-self:center;margin-left:4px;white-space:nowrap}' +
  '@keyframes wsWackel{20%,60%{transform:translateX(calc(-50% - 7px))}40%,80%{transform:translateX(calc(-50% + 7px))}}' +
  /* unten: Joker */
  '.ws-unten{position:absolute;left:0;right:0;bottom:calc(10px + env(safe-area-inset-bottom));display:flex;justify-content:center;align-items:flex-end;gap:10px;z-index:5;pointer-events:none;padding:0 8px}' +
  '.ws-unten>*{pointer-events:auto}' +
  '.ws-joker{position:relative;width:76px;height:68px;border-radius:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;' +
    'background:linear-gradient(rgba(44,26,10,.84),rgba(16,9,3,.9));border:1.5px solid rgba(255,214,120,.6);box-shadow:0 5px 0 rgba(0,0,0,.35),0 8px 18px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,240,200,.3)}' +
  '.ws-joker:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.35),0 4px 10px rgba(0,0,0,.3)}' +
  '.ws-joker i{font-style:normal;font-family:' + EMO + ';font-size:26px;line-height:1;filter:drop-shadow(0 2px 2px rgba(0,0,0,.4))}' +
  '.ws-joker span{font-size:11.5px;font-weight:900;color:#ffe9b8;letter-spacing:.01em}' +
  '.ws-joker small{position:absolute;top:-8px;right:-6px;display:flex;align-items:center;gap:2px;padding:2px 6px 2px 4px;border-radius:10px;background:linear-gradient(#ffe27a,#e0a226);color:#4a2a06;font-size:11.5px;font-weight:900;box-shadow:0 2px 4px rgba(0,0,0,.35)}' +
  '.ws-joker.arm{opacity:.55}' +
  '.ws-glas{position:relative;width:62px;height:68px;border-radius:18px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:6px;background:linear-gradient(rgba(44,26,10,.84),rgba(16,9,3,.9));border:1.5px solid rgba(255,214,120,.6);box-shadow:0 5px 0 rgba(0,0,0,.35),0 8px 18px rgba(0,0,0,.35)}' +
  '.ws-glas .ws-gf{position:relative;width:30px;height:36px;border-radius:6px 6px 10px 10px;border:2px solid rgba(220,240,255,.75);border-top-width:4px;overflow:hidden;background:rgba(255,255,255,.08)}' +
  '.ws-glas .ws-gf u{position:absolute;left:0;right:0;bottom:0;height:0;background:linear-gradient(#ffe27a,#d9921a);transition:height .5s}' +
  '.ws-glas span{font-size:11px;font-weight:900;color:#ffe9b8;margin-top:3px}' +
  '.ws-glas.voll{animation:wsPuls .5s 2}' +
  /* fliegende Buchstaben, Münzen */
  '.ws-flug{position:absolute;inset:0;pointer-events:none;z-index:7}' +
  '.ws-fl{position:absolute;left:0;top:0;display:flex;align-items:center;justify-content:center;border-radius:22%;background:linear-gradient(#fffaf0,#ecdcb4);color:#4a2a08;font-family:' + SERIF + ';font-weight:700;box-shadow:0 6px 14px rgba(0,0,0,.45),0 2px 0 #9a6a1a;will-change:transform}' +
  '.ws-mzf{position:absolute;left:0;top:0;font-family:' + EMO + ';font-size:22px;will-change:transform;filter:drop-shadow(0 2px 3px rgba(0,0,0,.4))}' +
  '.ws-hand{position:absolute;left:0;top:0;font-family:' + EMO + ';font-size:46px;pointer-events:none;z-index:8;opacity:0;filter:drop-shadow(0 4px 6px rgba(0,0,0,.5))}' +
  /* Banner */
  '.ws-banner{position:absolute;left:50%;top:100px;transform:translate(-50%,-6px) scale(.92);z-index:6;pointer-events:none;opacity:0;transition:opacity .25s,transform .35s cubic-bezier(.2,1.5,.4,1);display:flex;align-items:center;gap:8px;white-space:nowrap;max-width:calc(100% - 20px);padding:6px 14px 7px;border-radius:16px;' +
    'background:linear-gradient(rgba(30,18,8,.86),rgba(12,7,3,.9));border:1.5px solid rgba(255,214,120,.7);box-shadow:0 6px 16px rgba(0,0,0,.45)}' +
  '.ws-banner.da{opacity:1;transform:translate(-50%,0) scale(1)}' +
  '.ws-banner b{font-family:' + TITEL + ';font-weight:400;font-size:18px;color:#ffe08a;text-shadow:0 2px 0 rgba(0,0,0,.45)}' +
  '.ws-banner span{font-size:13.5px;font-weight:800;color:#fff3d8;overflow:hidden;text-overflow:ellipsis}' +
  /* Fenster */
  '.ws-ov{position:absolute;inset:0;z-index:20;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(8,4,2,.55);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}' +
  '.ws-ov.da{display:flex;animation:wsRein .25s}' +
  '@keyframes wsRein{from{opacity:0}}' +
  '.ws-karte{position:relative;width:min(100%,430px);max-height:100%;overflow:hidden;display:flex;flex-direction:column;border-radius:26px;padding:18px 18px 16px;text-align:center;' +
    'background:linear-gradient(180deg,rgba(52,32,14,.97),rgba(20,11,4,.98));border:2px solid rgba(255,214,120,.7);box-shadow:0 20px 50px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,240,200,.3),inset 0 0 0 5px rgba(255,214,120,.08);animation:wsKarte .4s cubic-bezier(.2,1.4,.4,1)}' +
  '@keyframes wsKarte{from{transform:scale(.8) translateY(20px);opacity:0}}' +
  '.ws-karte h2{margin:2px 0 8px;font-family:' + TITEL + ';font-weight:400;font-size:30px;letter-spacing:.02em;background:linear-gradient(#fff6d6 25%,#f1c35a 85%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 rgba(0,0,0,.45))}' +
  '.ws-karte p{margin:6px 0;font-size:15.5px;line-height:1.4;color:#fbefd6}' +
  /* lange Listen scrollen in sich – Überschrift und Knöpfe bleiben immer sichtbar */
  '.ws-karte>*{flex-shrink:0}.ws-karte>.ws-liste,.ws-karte>.ws-worteliste,.ws-karte>.ws-hilfe,.ws-karte>.ws-gitter{flex-shrink:1;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(255,214,120,.45) transparent;padding-right:4px}' +
    '.ws-karte.ws-ganz{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(255,214,120,.45) transparent}.ws-ganz>.ws-liste{flex-shrink:0;overflow:visible;padding-right:0}.ws-stand{display:contents}' +
    '@media (max-height:480px){.ws-karte.ws-ganz{width:min(100%,680px)}.ws-ganz>.ws-liste{display:grid;grid-template-columns:1fr 1fr}}' +
  '.ws-karte ::-webkit-scrollbar{width:6px}.ws-karte ::-webkit-scrollbar-thumb{background:rgba(255,214,120,.45);border-radius:3px}.ws-karte ::-webkit-scrollbar-track{background:transparent}' +
  '.ws-karte .ws-gross{font-family:' + EMO + ';font-size:64px;line-height:1.1}' +
  '.ws-reihe{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:12px}' +
  '.ws-wk{flex:1 1 140px;min-height:54px;border-radius:18px;display:flex;align-items:center;justify-content:center;gap:8px;padding:8px 14px;font-weight:900;font-size:17px;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.3);' +
    'background:linear-gradient(#f7c34a,#d88a12);box-shadow:0 5px 0 #8a4f06,0 10px 18px rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.5)}' +
  '.ws-wk:active{transform:translateY(4px);box-shadow:0 1px 0 #8a4f06,inset 0 2px 0 rgba(255,255,255,.5)}' +
  '.ws-wk i{font-style:normal;font-family:' + EMO + ';font-size:22px}' +
  '.ws-wk.ws-2{background:linear-gradient(#6fa8e8,#2f63b8);box-shadow:0 5px 0 #173a76,0 10px 18px rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.45)}' +
  '.ws-wk.ws-3{background:linear-gradient(rgba(255,255,255,.16),rgba(255,255,255,.06));box-shadow:0 4px 0 rgba(0,0,0,.35);border:1.5px solid rgba(255,214,120,.45)}' +
  '.ws-wk.ws-klein{flex-basis:100%;min-height:46px;font-size:15px}' +
  '.ws-sterne{display:flex;justify-content:center;gap:6px;margin:4px 0 6px}' +
  '.ws-sterne i{font-style:normal;font-family:' + EMO + ';font-size:46px;opacity:.2;filter:grayscale(1);transform:scale(.6);transition:all .35s cubic-bezier(.2,1.6,.4,1)}' +
  '.ws-sterne i.an{opacity:1;filter:none;transform:scale(1)}' +
  '.ws-sterne i:nth-child(2){transform:translateY(-10px) scale(.6)}.ws-sterne i.an:nth-child(2){transform:translateY(-10px) scale(1.12)}' +
  '.ws-lohn{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:8px 0 2px}' +
  '.ws-lohn span{display:flex;align-items:center;gap:6px;padding:7px 12px;border-radius:14px;background:rgba(255,255,255,.08);border:1px solid rgba(255,214,120,.3);font-weight:900;font-size:16px;color:#ffe9b8}' +
  '.ws-lohn span i{font-style:normal;font-family:' + EMO + ';font-size:20px}' +
  '.ws-liste{display:flex;flex-direction:column;gap:8px;margin-top:10px;text-align:left}' +
  '.ws-zeile{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:16px;background:rgba(255,255,255,.07);border:1px solid rgba(255,214,120,.25)}' +
  '.ws-zeile>i{font-style:normal;font-family:' + EMO + ';font-size:26px;flex:none}' +
  '.ws-zeile div{flex:1;min-width:0}.ws-zeile b{display:block;font-size:15.5px;color:#fff3d8}.ws-zeile small{display:block;font-size:12.5px;color:rgba(255,230,190,.75);font-weight:700}' +
  '.ws-zeile.zu{opacity:.45}' +
  'button.ws-zeile{width:100%;text-align:left}button.ws-zeile:active{transform:scale(.98)}' +
  '.ws-balken{height:7px;border-radius:4px;background:rgba(0,0,0,.35);margin-top:5px;overflow:hidden}.ws-balken u{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,#f1c35a,#ffe9a0)}' +
  '.ws-gitter{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-top:12px}' +
  '.ws-lvk{aspect-ratio:1;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;font-size:16px;background:linear-gradient(#f7d27a,#d0901e);color:#4a2a06;box-shadow:0 3px 0 #8a4f06}' +
  '.ws-lvk small{font-size:9px;letter-spacing:-1px;line-height:1}' +
  '.ws-lvk{position:relative}.ws-lvk em{position:absolute;top:-6px;right:-5px;font-size:14px;font-style:normal;font-family:' + EMO + ';filter:drop-shadow(0 1px 1px rgba(0,0,0,.5))}' +
  '.ws-lvk.zu{background:rgba(255,255,255,.08);color:rgba(255,255,255,.35);box-shadow:none}' +
  '.ws-lvk.jetzt{outline:3px solid #fff;outline-offset:2px}' +
  '.ws-worteliste{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:10px}' +
  '.ws-worteliste span{padding:5px 9px;border-radius:10px;background:linear-gradient(#fffaf0,#ecdcb4);color:#4a2a08;font:700 14px/1 ' + SERIF + '}' +
  '.ws-worteliste span.nein{background:rgba(255,255,255,.08);color:rgba(255,255,255,.35);letter-spacing:2px}' +
  '.ws-zwi{margin:2px 0 6px!important;font-weight:900;color:#ffe08a!important}' +
  '.ws-stufen{display:flex;gap:8px}' +
  '.ws-stufe{flex:1;min-height:66px;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px 4px;color:#fff3d8;font-weight:900;font-size:15px;background:rgba(255,255,255,.07);border:1.5px solid rgba(255,214,120,.3)}' +
  '.ws-stufe i{font-style:normal;font-family:' + EMO + ';font-size:26px;line-height:1.1}' +
  '.ws-stufe b{font-weight:900}' +
  '.ws-stufe:active{transform:scale(.96)}' +
  '.ws-stufe.an{background:linear-gradient(#ffd36a,#e6a21c);color:#3b2415;border-color:#fff2b8;box-shadow:0 0 16px rgba(255,200,90,.45),inset 0 2px 0 rgba(255,255,255,.5)}' +
  '.ws-stufetext{margin:6px 0 2px!important;font-size:14px!important;min-height:2.6em;color:rgba(255,236,200,.85)!important}' +
  '.ws-sch{display:flex;align-items:center;gap:10px;width:100%;padding:12px 14px;border-radius:16px;background:rgba(255,255,255,.07);border:1px solid rgba(255,214,120,.3);font-weight:800;font-size:16px;text-align:left}' +
  '.ws-sch i{font-style:normal;font-family:' + EMO + ';font-size:22px}.ws-sch span{flex:1}' +
  '.ws-sch u{width:46px;height:28px;border-radius:14px;background:rgba(255,255,255,.2);position:relative;flex:none;transition:background .2s}' +
  '.ws-sch u::after{content:"";position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:left .2s}' +
  '.ws-sch.an u{background:#4cc46a}.ws-sch.an u::after{left:21px}' +
  '.ws-hilfe{display:flex;flex-direction:column;gap:10px;text-align:left;margin-top:8px}' +
  '.ws-hilfe div{display:flex;gap:10px;align-items:flex-start}.ws-hilfe i{font-style:normal;font-family:' + EMO + ';font-size:24px;flex:none;width:30px;text-align:center}.ws-hilfe p{margin:0;font-size:14.5px}' +
  '.ws-schatz{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-top:10px}' +
  '.ws-schatz span{aspect-ratio:1;border-radius:14px;display:flex;align-items:center;justify-content:center;font-family:' + EMO + ';font-size:30px;background:radial-gradient(circle at 50% 35%,rgba(255,226,140,.35),rgba(255,226,140,.05));border:1px solid rgba(255,214,120,.4)}' +
  '.ws-schatz span.zu{filter:grayscale(1) brightness(.4);opacity:.5}' +
  '@media (max-width:380px){.ws-joker{width:68px}.ws-glas{width:56px}.ws-unten{gap:7px}}' +
  '@media (min-width:700px){.ws-joker{width:86px;height:74px}.ws-joker span{font-size:12.5px}}';

function cssEinbauen() {
  if (document.getElementById('ws-css')) return;
  var s = document.createElement('style'); s.id = 'ws-css'; s.textContent = CSS; document.head.appendChild(s);
}

WS.start = function (eltern, opts) {
  K = WS.kern; opts = opts || {};
  cssEinbauen();
  var KEY = opts.speicher || 'spiele-ecke-wort';
  var wurzel = document.createElement('div'); wurzel.className = 'ws';
  wurzel.innerHTML =
    '<div class="ws-grund"><canvas class="ws-kulisse"></canvas></div><div class="ws-buehne"></div>' +
    '<div class="ws-oben"><button type="button" class="ws-rund" data-k="menue" title="Menú: pausa, pantalla de inicio, ajustes">☰</button>' +
    '<div class="ws-pille" title="Tu nivel"><i class="ws-wsym">📚</i><b class="ws-lv">Nivel 1</b></div><span class="ws-luecke"></span>' +
    '<div class="ws-pille ws-mz" title="Tus monedas"><i>🪙</i><b class="ws-m">0</b></div></div>' +
    '<div class="ws-tafel"><div class="ws-thema"></div><div class="ws-worte"></div></div>' +
    '<div class="ws-blase"></div>' +
    '<div class="ws-unten">' +
      '<button type="button" class="ws-joker" data-k="buchstabe" title="Muestra una letra en las casillas"><i>💡</i><span>Letra</span><small>∞</small></button>' +
      '<button type="button" class="ws-joker" data-k="lupe" title="Ilumina las fichas de una palabra"><i>🔍</i><span>Lupa</span><small>∞</small></button>' +
      '<button type="button" class="ws-joker" data-k="mischen" title="Reordena las fichas: siempre tiene solución"><i>🔀</i><span>Mezclar</span><small>∞</small></button>' +
      '<button type="button" class="ws-glas" data-k="glas" title="Tarro de extras: las palabras reales que no se buscan lo llenan. ¡Lleno = monedas!"><div class="ws-gf"><u></u></div><span class="ws-gz">0/' + K.BONUS_GLAS + '</span></button>' +
    '</div>' +
    '<div class="ws-flug"></div><div class="ws-hand">👆</div><div class="ws-banner"></div><div class="ws-ov"></div>';
  eltern.appendChild(wurzel);
  function $(s) { return wurzel.querySelector(s); }
  var UI = { buehne: $('.ws-buehne'), tafel: $('.ws-tafel'), thema: $('.ws-thema'), worte: $('.ws-worte'), blase: $('.ws-blase'), unten: $('.ws-unten'), lv: $('.ws-lv'), wsym: $('.ws-wsym'),
    m: $('.ws-m'), mz: $('.ws-mz'), glas: $('.ws-glas'), glasU: $('.ws-gf u'), glasZ: $('.ws-gz'), flug: $('.ws-flug'), hand: $('.ws-hand'), banner: $('.ws-banner'), ov: $('.ws-ov'), grund: $('.ws-grund'), kul: $('.ws-kulisse') };

  /* der Spiel-Rahmen darf nie verrutschen (sonst schiebt z. B. ein Fokus alles nach oben) */
  wurzel.addEventListener('scroll', function () { if (wurzel.scrollTop || wurzel.scrollLeft) { wurzel.scrollTop = 0; wurzel.scrollLeft = 0; } });
  var welt = new WS.Welt(UI.buehne);
  var ton = new WS.Ton();
  welt.beimAufprall = function (i) { ton.spiel('klack', i); };

  /* ===== Spielstand ===== */
  var S = { v: 1, lv: 1, m: 200, st: {}, edel: 0, glas: 0, album: {}, neu: {}, tag: {}, ton: true, musik: false, vib: true, lauf: null, gespielt: false, worteGes: 0, bonusGes: 0, stufe: 'normal' };
  try { var gl = JSON.parse(localStorage.getItem(KEY) || 'null'); if (gl && gl.v === 1) for (var k0 in gl) S[k0] = gl[k0]; } catch (e) {}
  ton.an = S.ton; ton.vib = S.vib;
  if (!K.stufeInfo(S.stufe)) S.stufe = 'normal';
  K.setzeStufe(S.stufe);
  var speicherT = 0, dead = false;
  function speichern() { if (dead) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function bald() { speicherT = 1; }

  /* ===== Level-Zustand ===== */
  var L = null, sp = null, offen = [], gef = [], auf = {}, bonusLv = [], jokerN = 0, pfad = null, modus = 'start', sperreBis = 0, ovArt = null, startBild = null;
  var edelLv = 0, goldLv = 0, neuAlbum = 0;

  function albumDazu(w, thIdx) {
    var ths = thIdx != null && thIdx >= 0 ? [thIdx] : K.themenVon(w);
    if (!ths.length) return false;
    var t = ths[0], liste = (S.album[t] || '').split(',').filter(Boolean);
    if (liste.indexOf(w) >= 0) return false;
    liste.push(w); S.album[t] = liste.join(','); return true;
  }
  function themaVonWort(w) {
    if (!L) return -1;
    if (L.gruppe && L.gruppe[w] != null) return L.themen[L.gruppe[w]].i;
    return L.themen[0].i;
  }

  /* ===== Anzeige oben ===== */
  var mzUnterwegs = 0;   /* Münzen, die schon gebucht sind, aber noch zur Anzeige fliegen */
  function muenzenZeigen() { UI.m.textContent = zahl(Math.max(0, S.m - mzUnterwegs)); }
  function muenzenBuchen(n) { S.m += n; mzUnterwegs += n; bald(); }
  function glasZeigen() { UI.glasU.style.height = Math.round(S.glas / K.BONUS_GLAS * 100) + '%'; UI.glasZ.textContent = S.glas + '/' + K.BONUS_GLAS; }
  function jokerZeigen() {
    /* Joker gibt es endlos (sein Wunsch 15.12.2026) – nichts ausgrauen */
  }
  function kopfZeigen() {
    muenzenZeigen(); glasZeigen(); jokerZeigen();
    if (L) { UI.lv.textContent = L.art === 'spruch' ? 'Reto del Día' : 'Nivel ' + zahl(L.n); UI.wsym.textContent = K.WELTEN[L.welt % K.WELTEN.length].sym; }
  }

  /* ===== Wort-Kästchen ===== */
  function wortHtml(w) {
    var a = auf[w] || 0, h = '<span class="ws-w' + (gef.indexOf(w) >= 0 ? ' gef' : '') + '" data-w="' + w + '">';
    for (var i = 0; i < w.length; i++) h += '<span class="ws-k' + (i < a ? ' auf' : '') + '">' + (gef.indexOf(w) >= 0 || i < a ? w[i] : '') + '</span>';
    return h + '</span>';
  }
  function maleWorte() {
    var t = L.themen;
    if (L.art === 'spruch') {
      UI.thema.innerHTML = '<i>📜</i><b>Refrán del Día</b>';
      UI.worte.innerHTML = '<div class="ws-satz">' + L.satz.map(function (x) { return x.w ? wortHtml(x.w) + (x.rest ? '<span>' + esc(x.rest) + '</span>' : '') : '<span>' + esc(x.t) + '</span>'; }).join('') + '</div>';
    } else if (L.gruppe) {
      UI.thema.innerHTML = '<i>🎭</i><b>Dos Temas</b>';
      UI.worte.innerHTML = t.map(function (th, gi) {
        return '<div class="ws-gruppe"><div class="ws-gk">' + th.sym + ' ' + esc(th.name) + '</div>' + L.worte.filter(function (w) { return L.gruppe[w] === gi; }).map(wortHtml).join('') + '</div>';
      }).join('');
    } else {
      UI.thema.innerHTML = '<i>' + t[0].sym + '</i><b>' + esc(t[0].name) + '</b><small>' + L.worte.length + ' palabras</small>';
      UI.worte.innerHTML = L.worte.map(wortHtml).join('');
    }
    passendMachen();
  }
  function kaestchen(w) { var el = UI.worte.querySelector('.ws-w[data-w="' + w + '"]'); return el ? el.querySelectorAll('.ws-k') : []; }
  /* Kästchen so groß wie möglich, aber die Tafel darf nicht zu hoch werden */
  function passendMachen() {
    var h = wurzel.clientHeight, maxH = Math.max(76, Math.min(h * 0.21, 200));
    for (var k = 40; k >= 13; k--) {
      UI.worte.style.setProperty('--k', k + 'px');
      if (UI.worte.scrollHeight <= maxH && UI.worte.scrollWidth <= UI.worte.clientWidth + 1) break;
    }
    raender();
  }
  function raender() {
    var r0 = wurzel.getBoundingClientRect(), rt = UI.tafel.getBoundingClientRect(), ru = UI.unten.getBoundingClientRect();
    var oben = rt.bottom - r0.top + 46, unten = r0.bottom - ru.top + 14;
    welt.raender = { oben: oben, unten: unten, seite: 8 };
    UI.blase.style.top = (rt.bottom - r0.top + 7) + 'px';
    welt.groesse();
    kulisseBald();
  }
  var kulT = 0, wdJetzt = null;
  function kulisseMalen() { if (!wdJetzt || dead) return; var h = wurzel.clientHeight || 1, ra = welt.raender; WS.kulisse(UI.kul, wdJetzt, (ra.oben + (h - ra.oben - ra.unten) / 2) / h); }
  function kulisseBald() { clearTimeout(kulT); kulT = setTimeout(kulisseMalen, 120); }

  /* ===== Wischen ===== */
  var letzt = null;
  function relPos(e) { var r = wurzel.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function bereit() { return modus === 'spiel' && !ovArt && !startBild && jetzt() >= sperreBis; }
  function imPfad(c, i) { for (var j = 0; j < pfad.length; j++) if (pfad[j][0] === c && pfad[j][1] === i) return true; return false; }
  function zeigeAuswahl() {
    welt.markiere(sp, pfad || []);
    if (!pfad || !pfad.length) { UI.blase.classList.remove('da'); return; }
    UI.blase.className = 'ws-blase da';
    UI.blase.innerHTML = pfad.map(function (q) { var z = sp[q[0]][q[1]]; return '<span>' + (z.nebel ? '?' : z.b) + '</span>'; }).join('');
  }
  function punkt(x, y) {
    var z = welt.zelleBei(x, y, sp); if (!z) return;
    var last = pfad[pfad.length - 1];
    if (z.c === last[0] && z.i === last[1]) return;
    if (pfad.length > 1) { var vor = pfad[pfad.length - 2]; if (z.c === vor[0] && z.i === vor[1] && z.d < 0.5) { pfad.pop(); zeigeAuswahl(); ton.spiel('zurueck', pfad.length); return; } }
    if (z.d > 0.46) return;
    if (!K.nachbar(last, [z.c, z.i]) || imPfad(z.c, z.i) || sp[z.c][z.i].fels || sp[z.c][z.i].leer) return;
    pfad.push([z.c, z.i]); zeigeAuswahl(); ton.spiel('stein', pfad.length - 1); ton.ruck('stein');
  }
  function runter(e) {
    if (!bereit() || (e.button != null && e.button > 0)) return;
    handWeg();
    var p = relPos(e), z = welt.zelleBei(p.x, p.y, sp);
    if (!z || z.d > 0.62 || sp[z.c][z.i].fels || sp[z.c][z.i].leer) return;
    pfad = [[z.c, z.i]]; letzt = p; clearTimeout(bannerT); UI.banner.classList.remove('da');
    try { UI.buehne.setPointerCapture(e.pointerId); } catch (er) {}
    zeigeAuswahl(); ton.spiel('stein', 0); ton.ruck('stein');
    e.preventDefault();
  }
  function bewegt(e) {
    if (!pfad) return;
    var p = relPos(e), dx = p.x - letzt.x, dy = p.y - letzt.y, n = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy) / 6));
    for (var j = 1; j <= n; j++) punkt(letzt.x + dx * j / n, letzt.y + dy * j / n);
    letzt = p;
  }
  function hoch() { if (!pfad) return; var p = pfad; pfad = null; auswerten(p); }
  UI.buehne.addEventListener('pointerdown', runter);
  UI.buehne.addEventListener('pointermove', bewegt);
  UI.buehne.addEventListener('pointerup', hoch);
  UI.buehne.addEventListener('pointercancel', hoch);

  var blaseT = 0;
  function blaseZeige(art, zusatz) {
    clearTimeout(blaseT);
    UI.blase.className = 'ws-blase da ' + art;
    if (zusatz) UI.blase.insertAdjacentHTML('beforeend', '<em>' + esc(zusatz) + '</em>');
    blaseT = setTimeout(function () { UI.blase.classList.remove('da'); }, art === 'gut' ? 650 : 900);
  }
  function auswerten(p) {
    if (p.length < 2) { welt.markiere(sp, []); UI.blase.classList.remove('da'); return; }
    var w = K.wortAus(sp, p), idx = offen.indexOf(w);
    if (idx >= 0) { blaseZeige('gut'); gefunden(w, p, idx); return; }
    welt.markiere(sp, []);
    if (gef.indexOf(w) >= 0) { blaseZeige('schon', 'ya encontrada'); ton.spiel('schon'); return; }
    if (w.length >= 3 && K.istWort(w)) {
      if (bonusLv.indexOf(w) >= 0) { blaseZeige('schon', 'extra ya encontrada'); ton.spiel('schon'); return; }
      bonusLv.push(w); S.bonusGes++;
      if (albumDazu(w)) neuAlbum++;
      blaseZeige('bonus', '✨ ¡Palabra extra!'); ton.spiel('bonus'); ton.ruck('bonus'); welt.blitz(sp, p);
      S.glas++;
      if (S.glas >= K.BONUS_GLAS) {
        S.glas -= K.BONUS_GLAS;
        setTimeout(function () { ton.spiel('glas'); UI.glas.classList.remove('voll'); void UI.glas.offsetWidth; UI.glas.classList.add('voll'); muenzenFliegen(40, UI.glas); banner('🫙 ¡Tarro de extras lleno!', '+40 monedas'); }, 500);
        muenzenBuchen(40);
      }
      glasZeigen(); laufMerken(); return;
    }
    blaseZeige('falsch'); ton.spiel('falsch'); ton.ruck('falsch'); welt.schuetteln(sp, p);
  }

  /* ===== Zeitgeber, die nur im selben Level gelten ===== */
  var lvTok = 0;
  function spaeter(fn, ms) { var t0 = lvTok; return setTimeout(function () { if (!dead && t0 === lvTok) fn(); }, ms); }
  function pfadWeg() { if (pfad) { pfad = null; welt.markiere(sp, []); UI.blase.classList.remove('da'); } }

  /* ===== Wort gefunden ===== */
  function gefunden(w, p, idx) {
    offen.splice(idx, 1); gef.push(w); S.worteGes++;
    if (albumDazu(w, themaVonWort(w))) neuAlbum++;
    ton.spiel('wort'); ton.ruck('wort');
    var starts = p.map(function (q) { return welt.bildschirm(q[0], q[1]); });
    var zellen = p.map(function (q) { return sp[q[0]][q[1]]; });
    /* Nebel daneben (oder auf einem Zahlen-Stein im Wort) löst sich auf – gemerkt per Stein-Nummer */
    var nebelIds = {}, nebelZahl = 0;
    sp.forEach(function (s, c) { s.forEach(function (z, i) { if (!z.nebel) return; for (var j = 0; j < p.length; j++) if (Math.abs(p[j][0] - c) <= 1 && Math.abs(p[j][1] - i) <= 1) { nebelIds[z.id] = 1; nebelZahl++; break; } }); });
    /* Edelsteine und Gold gibt es, wenn der Stein wirklich verschwindet (Zahlen-Steine erst beim letzten Mal) */
    var weg = zellen.filter(function (z) { return (z.n || 1) === 1; });
    var nE = weg.filter(function (z) { return z.edel; }).length, nG = weg.filter(function (z) { return z.gold; }).length;
    welt.wegnehmen(sp, p);
    sp = K.ohnePfad(sp, p);
    welt.fallen(sp, 0.3);
    sperreBis = jetzt() + (zellen.some(function (z) { return (z.n || 1) > 1; }) ? 900 : 520);   /* Zahlen-Steine hüpfen erst fertig */
    if (nebelZahl) spaeter(function () {
      var klar = 0;
      sp.forEach(function (s) { s.forEach(function (z) { if (z.nebel && nebelIds[z.id]) { z.nebel = 0; welt.nebelAuf(z); klar++; } }); });
      if (klar) { ton.spiel('nebel'); if (!pfad) zeigeAuswahl(); }
    }, 520);
    buchstabenFliegen(w, starts);
    if (nE) { edelLv += nE; S.edel += nE; spaeter(function () { ton.spiel('edel'); banner('💎 ¡Gema!', nE > 1 ? nE + ' para tu cámara del tesoro' : 'Para tu cámara del tesoro'); }, 650); }
    if (nG) { goldLv += nG; muenzenBuchen(nG * 5); spaeter(function () { ton.spiel('gold'); muenzenFliegen(nG * 5, null, starts[0]); }, 450); }
    handWeg();
    if (!offen.length) { modus = 'ende'; laufMerken(); spaeter(sieg, 1100); return; }
    laufMerken();
    spaeter(festPruefen, 700);
  }
  /* Geht es noch auf? Sonst erst zwei Steine tauschen, sonst alles neu ordnen */
  function festPruefen() {
      if (modus !== 'spiel') return;
      var r = K.loese(sp, offen, 5000);
      /* zu viel zu rechnen: dann nur retten, wenn wirklich gar kein Wort mehr geht */
      if (r === 'weiss-nicht') { if (!offen.some(function (x) { return K.wegeFuer(sp, x, 1).length; })) retten(); return; }
      if (r !== null) return;
      /* festgefahren: erst versuchen, mit nur zwei getauschten Steinen zu retten, sonst alles neu ordnen */
      var tr = K.tauschRettung(sp, offen, 160, Date.now() & 0xffff);
      if (!tr) { retten(); return; }
      var zA = sp[tr.a[0]][tr.a[1]], zB = sp[tr.b[0]][tr.b[1]];
      pfadWeg();
      sp = tr.spalten; sperreBis = jetzt() + 1200;
      ton.spiel('zauber'); welt.tauschen(sp, zA, zB);
      banner('✨ Dos fichas cambian de sitio', 'para que vuelva a tener solución');
      laufMerken();
  }
  function buchstabenFliegen(w, starts) {
    var ziele = kaestchen(w), r0 = wurzel.getBoundingClientRect();
    var el = UI.worte.querySelector('.ws-w[data-w="' + w + '"]');
    for (var j = 0; j < w.length; j++) (function (j) {
      var ziel = ziele[j]; if (!ziel) return;
      var zr = ziel.getBoundingClientRect(), s = starts[j] || starts[0];
      var f = document.createElement('div'); f.className = 'ws-fl'; f.textContent = w[j];
      var g0 = Math.max(24, s.gr * 0.92), g1 = zr.width;
      f.style.width = f.style.height = g0 + 'px'; f.style.fontSize = (g0 * 0.6) + 'px';
      UI.flug.appendChild(f);
      var x0 = s.x - g0 / 2, y0 = s.y - g0 / 2, x1 = zr.left - r0.left, y1 = zr.top - r0.top, sk = g1 / g0;
      var mx = (x0 + x1) / 2 + (j - w.length / 2) * 6, my = Math.min(y0, y1) - 40 - j * 3;
      var an = f.animate([
        { transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(1) rotate(0deg)' },
        { transform: 'translate(' + mx + 'px,' + my + 'px) scale(' + (1 + sk) / 2 * 1.15 + ') rotate(' + (j % 2 ? 8 : -8) + 'deg)', offset: 0.45 },
        { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(' + sk + ') rotate(0deg)' }
      ], { duration: 560 + j * 45, delay: 80 + j * 55, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'both' });
      f.style.transformOrigin = '0 0';
      an.onfinish = function () {
        f.remove();
        ziel.textContent = w[j]; ziel.classList.remove('auf'); ziel.classList.add('pop');
        if (el && j === 0) el.classList.add('gef');
        ton.spiel('kaestchen', j);
        if (j === w.length - 1 && el) { el.classList.add('glanz'); setTimeout(function () { el.classList.remove('glanz'); }, 900); }
      };
    })(j);
  }
  function muenzenFliegen(n, vonEl, vonPunkt) {
    var r0 = wurzel.getBoundingClientRect(), zr = UI.mz.getBoundingClientRect();
    var x0, y0;
    if (vonEl) { var vr = vonEl.getBoundingClientRect(); x0 = vr.left - r0.left + vr.width / 2; y0 = vr.top - r0.top + vr.height / 2; }
    else if (vonPunkt) { x0 = vonPunkt.x; y0 = vonPunkt.y; }
    else { x0 = r0.width / 2; y0 = r0.height / 2; }
    var x1 = zr.left - r0.left + 14, y1 = zr.top - r0.top + 8, stueck = Math.min(10, Math.max(3, Math.round(n / 5))), rest = n;
    for (var j = 0; j < stueck; j++) (function (j) {
      var m = document.createElement('div'); m.className = 'ws-mzf'; m.textContent = '🪙'; UI.flug.appendChild(m);
      var wert = j === stueck - 1 ? rest : Math.round(n / stueck); rest -= wert;
      var sx = x0 + (Math.random() - 0.5) * 50, sy = y0 + (Math.random() - 0.5) * 30;
      var an = m.animate([
        { transform: 'translate(' + sx + 'px,' + sy + 'px) scale(.5)', opacity: 0 },
        { transform: 'translate(' + (sx + (Math.random() - 0.5) * 60) + 'px,' + (sy - 40 - Math.random() * 30) + 'px) scale(1.2)', opacity: 1, offset: 0.3 },
        { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.8)', opacity: 1 }
      ], { duration: 700, delay: j * 70, easing: 'cubic-bezier(.5,0,.4,1)', fill: 'both' });
      an.onfinish = function () { m.remove(); mzUnterwegs = Math.max(0, mzUnterwegs - wert); muenzenZeigen(); jokerZeigen(); ton.spiel('muenze'); UI.mz.classList.remove('ws-plus'); void UI.mz.offsetWidth; UI.mz.classList.add('ws-plus'); bald(); };
    })(j);
  }

  /* ===== Joker ===== */
  function bezahlen(k) {
    /* Joker sind endlos und kosten nichts – sie zählen nur für die Sterne (ohne Joker 3 Sterne) */
    jokerN++; bald(); return true;
  }
  function jokerBuchstabe() {
    var kand = offen.filter(function (w) { return (auf[w] || 0) < w.length; });
    if (!kand.length) { banner('💡 Todo revelado', '¡Ahora solo desliza!'); return; }
    kand.sort(function (a, b) { return (auf[a] || 0) / a.length - (auf[b] || 0) / b.length || a.length - b.length; });
    if (!bezahlen('buchstabe')) return;
    var w = kand[0], n = (auf[w] || 0); auf[w] = n + 1;
    var k = kaestchen(w)[n]; if (k) { k.textContent = w[n]; k.classList.add('auf', 'pop'); }
    ton.spiel('tipp'); laufMerken();
  }
  function jokerLupe() {
    if (!offen.length) return;
    var r = K.loese(sp, offen, 5000), weg = null;
    if (r && r !== 'weiss-nicht' && r.length) weg = r[0].pfad;
    else { var ws = offen.slice().sort(function (a, b) { return a.length - b.length; }); for (var j = 0; j < ws.length && !weg; j++) { var wg = K.wegeFuer(sp, ws[j], 1); if (wg.length) weg = wg[0]; } }
    if (!weg) { retten(); return; }
    if (!bezahlen('lupe')) return;
    ton.spiel('tipp'); welt.leuchten(sp, weg, 3);
  }
  function jokerMischen() {
    var neu = mischBauen();
    if (!neu) { banner('🔀 Ahora no se puede', 'Inténtalo de nuevo en un momento'); return; }
    bezahlen('mischen'); mischZeigen(neu, false);
  }
  function mischBauen() {
    for (var v = 0; v < 3; v++) { var neu = K.neuOrdnen(sp, offen, (Date.now() & 0xffffff) + offen.length * 977 + v * 7919, L.plan); if (neu) return neu; }
    return null;
  }
  function neuOrdnen(gratis) {
    var neu = mischBauen();
    if (!neu) { banner('🔀 Ahora no se puede', 'Inténtalo de nuevo en un momento'); return; }
    mischZeigen(neu, gratis);
  }
  function mischZeigen(neu, gratis) {
    pfadWeg();
    ton.spiel('mischen');
    sp = neu.spalten; sperreBis = jetzt() + 1100;
    welt.mischen(sp);
    if (gratis) banner('✨ Reordenado', 'Ahora seguro que tiene solución, gratis');
    laufMerken();
  }
  function retten() { if (modus === 'spiel') neuOrdnen(true); }

  /* ===== Hand-Hilfe in den ersten Leveln ===== */
  var handAn = null;
  function handZeigen() {
    if (!L || !L.loesung || !L.loesung[0] || L.n > 2 || gef.length) return;
    var pf = L.loesung[0].pfad, pts = pf.map(function (q) { return welt.bildschirm(q[0], q[1]); });
    var fr = [];
    pts.forEach(function (p, j) { fr.push({ transform: 'translate(' + (p.x - 12) + 'px,' + (p.y - 6) + 'px)', opacity: j === 0 ? 0 : 1, offset: j / (pts.length + 1) }); });
    fr.push({ transform: 'translate(' + (pts[pts.length - 1].x - 12) + 'px,' + (pts[pts.length - 1].y - 6) + 'px)', opacity: 0, offset: 1 });
    fr[0].opacity = 1;
    handWeg();
    UI.hand.style.opacity = 1;
    handAn = UI.hand.animate(fr, { duration: 900 + pts.length * 450, iterations: 4, easing: 'ease-in-out', delay: 600 });
    handAn.onfinish = function () { UI.hand.style.opacity = 0; };
  }
  function handWeg() { if (handAn) { try { handAn.cancel(); } catch (e) {} handAn = null; } UI.hand.style.opacity = 0; }

  /* ===== Banner und Fenster ===== */
  var bannerT = 0;
  function banner(t, u) {
    clearTimeout(bannerT);
    UI.banner.innerHTML = '<b>' + esc(t) + '</b>' + (u ? '<span>' + esc(u) + '</span>' : '');
    UI.banner.style.top = UI.blase.style.top;
    UI.banner.classList.add('da');
    bannerT = setTimeout(function () { UI.banner.classList.remove('da'); }, 1700);
  }
  var ovFns = null;
  function ov(art, html, fns, fest) {
    ovArt = art; ovFns = fns || {};
    UI.ov.innerHTML = '<div class="ws-karte">' + html + '</div>';
    UI.ov.classList.add('da'); UI.ov.dataset.fest = fest ? '1' : '';
  }
  function ovZu() { ovArt = null; ovFns = null; UI.ov.classList.remove('da'); UI.ov.innerHTML = ''; }
  UI.ov.addEventListener('click', function (e) {
    var b = e.target.closest('[data-k]');
    if (b && ovFns && ovFns[b.getAttribute('data-k')]) { ovFns[b.getAttribute('data-k')](b); return; }
    if (e.target === UI.ov && !UI.ov.dataset.fest) { ton.spiel('knopf'); schliessen(); }
  });
  function schliessen() { var war = ovArt; ovZu(); if (war === 'mehr') stufeWirken(); }
  wurzel.addEventListener('click', function (e) {
    var b = e.target.closest('.ws-oben [data-k], .ws-unten [data-k]'); if (!b) return;
    var k = b.getAttribute('data-k');
    if (k === 'menue') { ton.spiel('knopf'); zeigeMenue(); return; }
    if (!bereit()) return;
    if (k === 'buchstabe') jokerBuchstabe(); else if (k === 'lupe') jokerLupe(); else if (k === 'mischen') jokerMischen();
    else if (k === 'glas') { ton.spiel('knopf'); banner('🫙 Tarro de extras ' + S.glas + '/' + K.BONUS_GLAS, 'Palabras reales que no se buscan'); }
  });

  /* ===== Geschafft ===== */
  function sieg() {
    if (dead || modus !== 'ende') return;
    modus = 'sieg';
    var tag = L.art === 'spruch';
    var sterne = jokerN === 0 ? 3 : jokerN <= 2 ? 2 : 1;
    var lohn = K.muenzenFuer(L) + (sterne === 3 ? 10 : 0), n = L.n;
    ton.spiel('sieg'); ton.ruck('sieg'); welt.sieg();
    S.gespielt = true;
    if (tag) S.tag[L.tag] = 1;
    else { S.st[n] = Math.max(S.st[n] || 0, sterne); if (n >= S.lv) S.lv = n + 1; }
    S.lauf = null; speichern();
    if (opts.onNext) try { opts.onNext(); } catch (e) {}   /* kurz nachsehen, ob es eine neue Fassung gibt (eingespielt wird nur per Knopf) */
    var weltEnde = !tag && K.posInWelt(n) === K.LEVEL_JE_WELT, schatz = weltEnde ? SCHAETZE[K.weltVon(n) % SCHAETZE.length] : null;
    if (weltEnde) lohn += 60;
    muenzenBuchen(lohn); speichern();
    spaeter(function () {
      ov('sieg', '<h2>' + (tag ? '¡Reto del día superado!' : weltEnde ? '¡Mundo superado!' : '¡Lo lograste!') + '</h2>' +
        '<div class="ws-sterne"><i>⭐</i><i>⭐</i><i>⭐</i></div>' +
        (schatz ? '<p>Para tu cámara del tesoro:</p><div class="ws-gross">' + schatz.sym + '</div><p><b>' + esc(schatz.name) + '</b></p>' : '') +
        (L.art === 'spruch' ? '<p style="font-family:' + SERIF + ';font-size:17px">«' + esc(L.satz.map(function (x) { return x.w ? (x.o || x.w.charAt(0) + x.w.slice(1).toLowerCase()) + (x.rest || '') : x.t; }).join(' ')) + '»</p>' : '') +
        '<div class="ws-lohn"><span><i>🪙</i>+' + lohn + '</span>' + (edelLv ? '<span><i>💎</i>+' + edelLv + '</span>' : '') + (bonusLv.length ? '<span><i>✨</i>' + bonusLv.length + ' extra</span>' : '') + (neuAlbum ? '<span><i>📖</i>' + neuAlbum + ' nuevas en el álbum</span>' : '') + '</div>' +
        '<div class="ws-reihe"><button type="button" class="ws-wk" data-k="weiter"><i>▶️</i>' + (tag ? 'A la pantalla de inicio' : 'Continuar') + '</button></div>' +
        '<div class="ws-reihe"><button type="button" class="ws-wk ws-3 ws-klein" data-k="start"><i>🏠</i>Inicio</button></div>', {
        weiter: function () { ton.spiel('knopf'); ovZu(); if (tag) zumStart(); else levelStarten(n + 1); },
        start: function () { ton.spiel('knopf'); ovZu(); zumStart(); }
      }, true);
      var st = UI.ov.querySelectorAll('.ws-sterne i');
      for (var j = 0; j < sterne; j++) (function (j) { setTimeout(function () { st[j].classList.add('an'); ton.spiel('stern', j); }, 350 + j * 300); })(j);
      spaeter(function () { if (ovArt === 'sieg') muenzenFliegen(lohn, UI.ov.querySelector('.ws-lohn span')); }, 500 + sterne * 300);
      if (schatz) setTimeout(function () { ton.spiel('truhe'); }, 300);
    }, 1200);
  }

  /* ===== Level starten / fortsetzen ===== */
  function weltSetzen(wi) {
    var wd = K.WELTEN[wi % K.WELTEN.length];
    welt.setzeWelt(wd);
    wurzel.style.setProperty('--wa', wd.bg[0]); wurzel.style.setProperty('--wb', wd.bg[1]);
    ton.grund = wd.ton || 0;
    wdJetzt = wd; kulisseMalen();
    return wd;
  }
  function laufMerken() {
    if (!L) return;
    S.lauf = { n: L.n, tag: L.art === 'spruch' ? L.tag : null, sp: sp, offen: offen, gef: gef, auf: auf, bonus: bonusLv, joker: jokerN, edel: edelLv, gold: goldLv, album: neuAlbum, stufe: L.plan && L.plan.stufe || null, regel: L.plan && L.plan.regel || null, spr: K.sprache() };
    bald();
  }
  function levelLaden(Lneu, lauf) {
    lvTok++; mzUnterwegs = 0;
    L = Lneu; modus = 'spiel'; pfad = null;
    if (lauf) { sp = lauf.sp; offen = lauf.offen; gef = lauf.gef; auf = lauf.auf || {}; bonusLv = lauf.bonus || []; jokerN = lauf.joker || 0; edelLv = lauf.edel || 0; goldLv = lauf.gold || 0; neuAlbum = lauf.album || 0; }
    else { sp = L.spalten; offen = L.worte.slice(); gef = []; auf = {}; bonusLv = []; jokerN = 0; edelLv = 0; goldLv = 0; neuAlbum = 0; }
    if (lauf && sp.some(function (s) { return s.some(function (z) { return z.id == null && !z.leer; }); })) K.nummern(sp, 1);   /* alter Spielstand ohne Stein-Nummern */
    var wd = weltSetzen(L.welt);
    kopfZeigen(); maleWorte();
    welt.letztesSchild = L.art === 'spruch' ? 'Reto del Día' : wd.name;
    welt.ladeLevel(sp, { rein: true, schild: welt.letztesSchild });
    sperreBis = jetzt() + 700;
    laufMerken(); muenzenZeigen();
    /* gespeicherte Runde: schon fertig? dann Sieg; festgefahren? dann retten */
    if (lauf && !offen.length) { modus = 'ende'; spaeter(sieg, 900); }
    else if (lauf) spaeter(festPruefen, 1000);
  }
  function levelMitStufe(n, st) {
    var jetzt0 = K.stufe();
    K.setzeStufe(st);
    try { return K.level(n); } finally { K.setzeStufe(jetzt0); }
  }
  /* Schwierigkeit gewechselt: ein Level, in dem noch nichts gefunden ist, gleich neu legen – sonst gilt es ab dem nächsten */
  var stufeNeu = false;
  function stufeWirken() {
    if (!stufeNeu) return;
    stufeNeu = false;
    var info = K.stufeInfo(S.stufe);
    var lfUnberuehrt = S.lauf && !S.lauf.tag && !(S.lauf.gef && S.lauf.gef.length);
    if (startBild) {
      if (lfUnberuehrt) S.lauf = null;
      try { startBild.setze({ kacheln: startKacheln(K.tagesNummer()) }); } catch (e) {}
      speichern();
      return;
    }
    if (modus !== 'spiel' || !L || L.art === 'spruch') return;
    if (!gef.length && (L.plan && L.plan.stufe) !== S.stufe) {
      S.lauf = null; levelStarten(L.n);
      spaeter(function () { banner(info.sym + ' ' + info.name, 'Colocado de nuevo: ya se aplica'); }, 2500);
    } else banner(info.sym + ' ' + info.name, 'Se aplica desde el próximo nivel');
  }
  function levelStarten(n, lauf) {
    var passend = lauf && lauf.n === n && !lauf.tag ? lauf : null;
    /* angefangenes Level aus der Zeit vor den Stufen (Rev 80 – war zu schwer): neu und passend zur Stufe legen */
    if (passend && passend.regel !== K.REGEL) passend = null;   /* mit einer älteren Bauweise gebaut (z. B. vor den großen Wortlisten) → neu legen */
    if (passend && (passend.spr || 'de') !== K.sprache()) passend = null;   /* in einer anderen Sprache angefangen → neu legen */
    /* sonst: mit der Stufe von damals bauen, damit Thema und Fächer zum gemerkten Stand passen */
    var Lneu = passend ? levelMitStufe(n, passend.stufe) : K.level(n);
    if (!Lneu && passend) { passend = null; Lneu = K.level(n); }
    if (!Lneu) { banner('¡Uy!', 'Este nivel no funciona ahora mismo'); Lneu = K.level(n + 1); n++; }
    var neuWelt = !lauf && K.posInWelt(n) === 1 && n > 1;
    levelLaden(Lneu, passend && passend.n === n ? passend : null);
    var neu = null;
    /* auch nachholen, wenn man schon weiter ist (z. B. Zahlen kommen seit Rev 83 schon ab Level 2) */
    K.NEU.forEach(function (x) { if (!neu && x.ab <= n && !S.neu[x.k]) neu = x; });
    if (neu) { S.neu[neu.k] = 1; bald(); setTimeout(function () { zeigeNeu(neu); }, 900); }
    else if (neuWelt) { var wd = K.welt(n); setTimeout(function () { banner(wd.sym + ' ' + wd.name, '¡Empieza un mundo nuevo!'); ton.spiel('neu'); }, 700); }
    else setTimeout(function () { banner(L.art === 'schatz' ? '🧰 Nivel del Tesoro' : L.art === 'meister' ? '👑 Nivel Maestro' + (L.plan && L.plan.formLevel ? ' · 🧩' : '') : L.art === 'doppel' ? '🎭 Dos Temas' : L.plan && L.plan.formLevel && FORM_NAME[L.plan.form] ? '🧩 Forma · ' + FORM_NAME[L.plan.form] : 'Nivel ' + zahl(n), L.themen.map(function (t) { return t.sym + ' ' + t.name; }).join(' + ')); }, 650);
    if (n <= 2) setTimeout(handZeigen, 1500);
    /* nächstes Level schon in Ruhe vorbauen, damit es nachher sofort da ist */
    setTimeout(function () { if (!dead) try { K.level(n + 1); } catch (e) {} }, 3500);
  }
  function tagesRaetsel() {
    var tag = K.tagesNummer(), Lt = K.tagesRaetsel(tag);
    if (!Lt) { banner('📅 Hoy no', 'Mañana habrá otro'); return; }
    var lauf = S.lauf && S.lauf.tag === tag && S.lauf.regel === K.REGEL &&(S.lauf.spr || 'de') === K.sprache() ? S.lauf : null;
    levelLaden(Lt, lauf);
    setTimeout(function () { banner('📜 Refrán del Día', S.tag[tag] ? 'Ya superado: otra vez por diversión' : 'Encuentra las palabras que faltan'); }, 650);
  }

  /* ===== Fenster: Neuheit, Menü, Hilfe, Einstellungen, Welten, Album, Schatzkammer ===== */
  function zeigeNeu(x) {
    ton.spiel('neu');
    ov('neu', '<p style="font-weight:900;color:#ffd24a;letter-spacing:.08em">¡NUEVO!</p><div class="ws-gross">' + x.sym + '</div><h2>' + esc(x.name) + '</h2><p>' + esc(x.text) + '</p>' +
      '<div class="ws-reihe"><button type="button" class="ws-wk" data-k="ok"><i>👍</i>¡Vamos!</button></div>', { ok: function () { ton.spiel('knopf'); ovZu(); } }, true);
  }
  function zeigeMenue() {
    if (startBild) return;
    ov('menue', '<h2>Pausa</h2>' +
      '<div class="ws-reihe"><button type="button" class="ws-wk" data-k="weiter"><i>▶️</i>Seguir jugando</button></div>' +
      '<div class="ws-reihe"><button type="button" class="ws-wk ws-2" data-k="start"><i>🏠</i>Inicio</button><button type="button" class="ws-wk ws-2" data-k="neu"><i>🔁</i>Reiniciar nivel</button></div>' +
      '<div class="ws-reihe"><button type="button" class="ws-wk ws-3 ws-klein" data-k="hilfe"><i>❓</i>Cómo se juega</button><button type="button" class="ws-wk ws-3 ws-klein" data-k="mehr"><i>⚙️</i>Ajustes</button></div>', {
      weiter: function () { ton.spiel('knopf'); ovZu(); },
      start: function () { ton.spiel('knopf'); ovZu(); zumStart(); },
      neu: function () { ton.spiel('knopf'); ovZu(); S.lauf = null; if (L.art === 'spruch') tagesRaetsel(); else levelStarten(L.n); },
      hilfe: function () { ton.spiel('knopf'); zeigeHilfe(); },
      mehr: function () { ton.spiel('knopf'); zeigeMehr(); }
    });
  }
  function zeigeHilfe() {
    ov('hilfe', '<h2>Cómo se juega</h2><div class="ws-hilfe">' +
      '<div><i>🏷️</i><p>Arriba ves el <b>tema</b> y, por cada palabra buscada, una fila de casillas: tantas como letras tiene la palabra.</p></div>' +
      '<div><i>👆</i><p><b>Desliza</b> el dedo sobre fichas que se tocan por un <b>lado</b>: izquierda, derecha, arriba o abajo, también doblando esquinas. <b>En diagonal no vale.</b> Al soltar se comprueba la palabra. También puedes retroceder: solo vuelve el dedo atrás.</p></div>' +
      '<div><i>✨</i><p>¿Correcto? Las letras vuelan a las casillas y las fichas desaparecen. <b>Las demás se quedan fijas</b> en sus huecos: nada se mueve.</p></div>' +
      '<div><i>🤔</i><p>Algunas palabras se pueden formar de dos maneras. Elige entonces las fichas que ninguna otra palabra necesita.</p></div>' +
      '<div><i>🧩</i><p>Algunas vitrinas tienen <b>forma</b>: corazón, rombo, anillo y más.</p></div>' +
      '<div><i>🔢</i><p>El <b>numerito de abajo a la derecha</b> de cada ficha indica cuántas veces se necesita todavía. Baja con cada palabra y la ficha solo desaparece al llegar a 0.</p></div>' +
      '<div><i>🫙</i><p>Una palabra real que no se busca es una <b>palabra extra</b>. 10 palabras extra llenan el tarro: eso da 40 monedas.</p></div>' +
      '<div><i>💡</i><p>Los <b>comodines</b> se usan <b>todas las veces que quieras</b> (∞): Letra muestra una letra, Lupa ilumina una palabra, Mezclar lo reordena todo. Nunca te quedarás atascado: si ya no hay solución, las fichas se reordenan solas.</p></div>' +
      '<div><i>⭐</i><p>Sin comodines consigues 3 estrellas. Sin prisas: tómate tu tiempo.</p></div>' +
      '<div><i>🎚️</i><p>¿Muy difícil o muy fácil? En <b>⚙️ Ajustes</b> eliges <b>Fácil, Normal o Difícil</b>.</p></div>' +
      '</div><div class="ws-reihe"><button type="button" class="ws-wk" data-k="ok"><i>👍</i>Entendido</button></div>', { ok: function () { ton.spiel('knopf'); ovZu(); } });
  }
  function schalter(k, sym, text, an) { return '<button type="button" class="ws-sch' + (an ? ' an' : '') + '" data-k="' + k + '"><i>' + sym + '</i><span>' + esc(text) + '</span><u></u></button>'; }
  function zeigeMehr() {
    var info0 = K.stufeInfo(S.stufe);
    var fns = {
      ton: function (b) { S.ton = !S.ton; ton.an = S.ton; b.classList.toggle('an', S.ton); if (S.ton) { ton.spiel('knopf'); ton.musikAn(S.musik); } else ton.musikAn(false); speichern(); },
      musik: function (b) { S.musik = !S.musik; b.classList.toggle('an', S.musik); ton.musikAn(S.musik); speichern(); },
      vib: function (b) { S.vib = !S.vib; ton.vib = S.vib; b.classList.toggle('an', S.vib); if (S.vib) ton.ruck('wort'); speichern(); },
      ok: function () { ton.spiel('knopf'); ovZu(); stufeWirken(); }
    };
    K.STUFEN.forEach(function (x) {
      fns['st_' + x.k] = function () {
        ton.spiel('knopf');
        if (S.stufe === x.k) return;
        S.stufe = x.k; K.setzeStufe(x.k); stufeNeu = true; speichern();
        UI.ov.querySelectorAll('.ws-stufe').forEach(function (e) { e.classList.toggle('an', e.getAttribute('data-k') === 'st_' + x.k); });
        var t = UI.ov.querySelector('.ws-stufetext'); if (t) t.textContent = x.text;
      };
    });
    ov('mehr', '<h2>Ajustes</h2>' +
      '<p class="ws-zwi">¿Qué dificultad quieres?</p>' +
      '<div class="ws-stufen">' + K.STUFEN.map(function (x) { return '<button type="button" class="ws-stufe' + (S.stufe === x.k ? ' an' : '') + '" data-k="st_' + x.k + '" title="' + esc(x.text) + '"><i>' + x.sym + '</i><b>' + esc(x.name) + '</b></button>'; }).join('') + '</div>' +
      '<p class="ws-stufetext">' + esc(info0 ? info0.text : '') + '</p>' +
      '<div class="ws-liste">' + schalter('ton', '🔔', 'Sonidos', S.ton) + schalter('musik', '🎶', 'Melodía de cajita', S.musik) + schalter('vib', '📳', 'Vibración', S.vib) + '<div class="ws-stand"></div></div>' +
      '<div class="ws-reihe"><button type="button" class="ws-wk" data-k="ok"><i>👍</i>Listo</button></div>', fns);
    UI.ov.querySelector('.ws-karte').classList.add('ws-ganz');   /* kleiner Schirm: der ganze Kasten rollt, statt die Zeilen zu quetschen */
    if (vonVorn) vonVorn.fuelle(UI.ov.querySelector('.ws-stand'), function (sym, titel, unter) {
      return '<button type="button" class="ws-zeile"><i>' + sym + '</i><div><b>' + titel + '</b><small>' + unter + '</small></div></button>'; });
  }
  function sterneSumme(von, bis) { var s = 0; for (var n = von; n <= bis; n++) s += S.st[n] || 0; return s; }
  function zeigeWelten() {
    var bisWelt = K.weltVon(S.lv), h = '';
    for (var w = bisWelt; w >= 0; w--) {
      var wd = K.WELTEN[w % K.WELTEN.length], von = w * K.LEVEL_JE_WELT + 1, bis = von + K.LEVEL_JE_WELT - 1, reise = Math.floor(w / K.WELTEN.length) + 1;
      var fertig = Math.max(0, Math.min(K.LEVEL_JE_WELT, S.lv - von));
      h += '<button type="button" class="ws-zeile" data-k="w' + w + '"><i>' + wd.sym + '</i><div><b>' + esc(wd.name) + (reise > 1 ? ' · Viaje ' + reise : '') + '</b><small>Nivel ' + zahl(von) + '–' + zahl(bis) + ' · ⭐ ' + sterneSumme(von, bis) + '/' + (K.LEVEL_JE_WELT * 3) + '</small><div class="ws-balken"><u style="width:' + Math.round(fertig / K.LEVEL_JE_WELT * 100) + '%"></u></div></div></button>';
    }
    var naechste = K.WELTEN[(bisWelt + 1) % K.WELTEN.length];
    h = '<div class="ws-zeile zu"><i>' + naechste.sym + '</i><div><b>' + esc(naechste.name) + '</b><small>Aún bloqueado</small></div></div>' + h;
    var fns = { zu: function () { ton.spiel('knopf'); zurueckZumStart(); } };
    for (var w2 = 0; w2 <= bisWelt; w2++) (function (w2) { fns['w' + w2] = function () { ton.spiel('knopf'); zeigeWeltLevel(w2); }; })(w2);
    ov('welten', '<h2>Mundos</h2><div class="ws-liste">' + h + '</div><div class="ws-reihe"><button type="button" class="ws-wk ws-3" data-k="zu"><i>↩️</i>Atrás</button></div>', fns);
  }
  function zeigeWeltLevel(w) {
    var wd = K.WELTEN[w % K.WELTEN.length], von = w * K.LEVEL_JE_WELT + 1, h = '';
    var fns = { zu: function () { ton.spiel('knopf'); zeigeWelten(); } };
    for (var n = von; n < von + K.LEVEL_JE_WELT; n++) {
      var st = S.st[n] || 0, offenLv = n <= S.lv, pl = K.plan(n);
      var mark = pl.art === 'schatz' ? '🧰' : pl.art === 'meister' ? '👑' : pl.art === 'doppel' ? '🎭' : pl.formLevel ? '🧩' : '';
      h += '<button type="button" class="ws-lvk' + (offenLv ? '' : ' zu') + (n === S.lv ? ' jetzt' : '') + '" data-k="' + (offenLv ? 'l' + n : 'x') + '"' + (mark === '🧩' ? ' title="Nivel con forma especial"' : '') + '>' + (mark ? '<em>' + mark + '</em>' : '') + n + '<small>' + (st ? '⭐'.repeat(st) : offenLv ? '' : '🔒') + '</small></button>';
      if (offenLv) (function (n) { fns['l' + n] = function () { ton.spiel('knopf'); ovZu(); spielZu(); S.lauf = S.lauf && S.lauf.n === n ? S.lauf : null; levelStarten(n, S.lauf); }; })(n);
    }
    fns.x = function () { ton.spiel('falsch'); };
    ov('weltlevel', '<h2>' + wd.sym + ' ' + esc(wd.name) + '</h2><div class="ws-gitter">' + h + '</div><div class="ws-reihe"><button type="button" class="ws-wk ws-3" data-k="zu"><i>↩️</i>Atrás</button></div>', fns);
  }
  function zeigeAlbum(sortiert) {
    var d = K.daten(), liste = d.themen.map(function (t) { var hat = (S.album[t.i] || '').split(',').filter(Boolean).length; return { t: t, hat: hat }; });
    liste.sort(function (a, b) { return (b.hat > 0) - (a.hat > 0) || a.t.name.localeCompare(b.t.name, 'de'); });
    var gesamt = 0, hat = 0;
    liste.forEach(function (x) { gesamt += x.t.alle.length; hat += x.hat; });
    var fns = { zu: function () { ton.spiel('knopf'); zurueckZumStart(); } };
    var h = liste.map(function (x) {
      fns['t' + x.t.i] = function () { ton.spiel('knopf'); zeigeAlbumThema(x.t); };
      return '<button type="button" class="ws-zeile' + (x.hat ? '' : ' zu') + '" data-k="t' + x.t.i + '"><i>' + x.t.sym + '</i><div><b>' + esc(x.t.name) + '</b><small>' + x.hat + ' de ' + x.t.alle.length + ' palabras</small><div class="ws-balken"><u style="width:' + Math.round(x.hat / x.t.alle.length * 100) + '%"></u></div></div></button>';
    }).join('');
    void sortiert;
    ov('album', '<h2>📖 Álbum de Palabras</h2><p>' + zahl(hat) + ' de ' + zahl(gesamt) + ' palabras descubiertas</p><div class="ws-liste">' + h + '</div><div class="ws-reihe"><button type="button" class="ws-wk ws-3" data-k="zu"><i>↩️</i>Atrás</button></div>', fns);
  }
  function zeigeAlbumThema(t) {
    var hat = (S.album[t.i] || '').split(',').filter(Boolean);
    var h = t.alle.slice().sort(function (a, b) { return a.localeCompare(b, 'de'); }).map(function (w) { return hat.indexOf(w) >= 0 ? '<span>' + w + '</span>' : '<span class="nein">' + '•'.repeat(Math.min(w.length, 12)) + '</span>'; }).join('');
    ov('albumthema', '<h2>' + t.sym + ' ' + esc(t.name) + '</h2><p>' + hat.length + ' de ' + t.alle.length + ' palabras</p><div class="ws-worteliste">' + h + '</div><div class="ws-reihe"><button type="button" class="ws-wk ws-3" data-k="zu"><i>↩️</i>Atrás</button></div>', {
      zu: function () { ton.spiel('knopf'); zeigeAlbum(); }
    });
  }
  function zeigeSchatz() {
    var fertigWelten = Math.floor((S.lv - 1) / K.LEVEL_JE_WELT);
    var h = SCHAETZE.map(function (s, i) { var hat = fertigWelten > i; return '<span class="' + (hat ? '' : 'zu') + '" title="' + esc(hat ? s.name : 'Aún bloqueado') + '">' + s.sym + '</span>'; }).join('');
    ov('schatz', '<h2>👑 Cámara del Tesoro</h2><div class="ws-lohn"><span><i>💎</i>' + zahl(S.edel) + ' gemas</span><span><i>🪙</i>' + zahl(S.m) + ' monedas</span></div>' +
      '<p>Cada mundo superado te regala un tesoro:</p><div class="ws-schatz">' + h + '</div>' +
      '<div class="ws-lohn"><span><i>📖</i>' + zahl(S.worteGes) + ' palabras encontradas</span><span><i>✨</i>' + zahl(S.bonusGes) + ' palabras extra</span></div>' +
      '<div class="ws-reihe"><button type="button" class="ws-wk ws-3" data-k="zu"><i>↩️</i>Atrás</button></div>', { zu: function () { ton.spiel('knopf'); zurueckZumStart(); } });
  }
  function zurueckZumStart() { ovZu(); }

  /* ===== Startbildschirm ===== */
  function startDa() { return !!window.SpielStartbild && !opts.ohneStartbild; }
  function spielZu() { if (startBild) { var sb = startBild; startBild = null; sb.zu(); } }
  function weiterSpielen() {
    ovZu(); spielZu();
    var lauf = S.lauf && !S.lauf.tag ? S.lauf : null;
    levelStarten(lauf ? lauf.n : S.lv, lauf);
  }
  function startKacheln(tag) {
    var info = K.stufeInfo(S.stufe) || K.STUFEN[1];
    return [
      { sym: '🗺️', text: 'Mundos', unter: 'Elige un nivel', fn: function () { zeigeWelten(); }, farbe: ['#ffd36a', '#e6a21c', '#9a6508'], titel: 'Todos los mundos y niveles', bleiben: true },
      { sym: '📅', text: 'Reto del Día', unter: S.tag[tag] ? '✔ superado' : 'nuevo hoy', punkt: !S.tag[tag], fn: function () { ovZu(); spielZu(); tagesRaetsel(); }, farbe: ['#8fe0a0', '#36ac57', '#1d6e34'], titel: 'Un refrán cada día' },
      { sym: '📖', text: 'Álbum', unter: 'tu colección', fn: function () { zeigeAlbum(); }, farbe: ['#e0b0ff', '#9a5ae0', '#5a2aa8'], titel: 'Todas las palabras que has descubierto', bleiben: true },
      { sym: '👑', text: 'Cámara del Tesoro', unter: '💎 ' + zahl(S.edel), fn: function () { zeigeSchatz(); }, farbe: ['#ff9ab8', '#e0466e', '#8a1a3a'], titel: 'Tus tesoros y gemas', bleiben: true },
      { sym: '❓', text: 'Cómo se juega', unter: 'explicado rápido', fn: function () { zeigeHilfe(); }, farbe: ['#7ab8ff', '#2e72d0', '#174a8e'], titel: 'Reglas', bleiben: true },
      { sym: '⚙️', text: 'Ajustes', unter: info.sym + ' ' + info.name + ', sonidos', fn: function () { zeigeMehr(); }, farbe: ['#ffb08a', '#e0663a', '#9a3a16'], titel: 'Dificultad (Fácil, Normal, Difícil), sonidos, música, vibración', bleiben: true }
    ];
  }
  function zeigeStartbild() {
    if (!startDa() || startBild) return;
    ovZu(); speichern();
    /* dahinter liegt schon das nächste Level */
    var n = S.lauf && !S.lauf.tag ? S.lauf.n : S.lv;
    lvTok++; mzUnterwegs = 0; muenzenZeigen();
    L = K.level(n); sp = L.spalten; offen = L.worte.slice(); gef = []; auf = {};
    var wd = weltSetzen(L.welt); maleWorte(); kopfZeigen();
    welt.ladeLevel(sp, { schild: wd.name });
    modus = 'start';
    var tag = K.tagesNummer();
    startBild = window.SpielStartbild.zeige(wurzel, {
      hintergrund: 'demo', z: 30, klasse: 'sb-wort',
      welt: { a: '#7a4a1e', b: '#1e0f05', c: '#ffcf6a', h: '#ffe9b0', g: ['#fff2b8', '#e9a81f'], l: ['#f7c34a', '#d88a12', '#8a4f06'] },
      titel: 'Tesoro de|Palabras'.split('|'), titelGroesse: [52, 76],
      figurHtml: '🦉', deko: ['💎', '📜', '✨', '🪙'],
      unter: 'Encuentra las palabras del tema: elegante, tranquilo y sin prisas.',
      pillen: [{ sym: '🪙', wert: zahl(S.m), titel: 'Tus monedas' }, { sym: '💎', wert: zahl(S.edel), titel: 'Tus gemas' }],
      heim: opts.heim ? function () { speichern(); opts.heim(); } : null,
      haupt: { text: S.lauf || S.gespielt ? 'Seguir jugando' : 'Jugar', unter: 'Nivel ' + zahl(n) + ' · ' + wd.sym + ' ' + wd.name, fn: weiterSpielen },
      kacheln: startKacheln(tag),
      beimZu: function () { startBild = null; wurzel.classList.remove('ws-imstart'); raender(); }
    });
    UI.ov.style.zIndex = 60;
    wurzel.classList.add('ws-imstart');
  }
  function zumStart() {
    if (dead) return false;
    if (!startDa()) { weiterSpielen(); return false; }
    speichern(); zeigeStartbild(); return true;
  }

  /* ===== Zurück-Taste, Größe, Speichern ===== */
  function zurueck() {
    if (ovArt) { if (ovArt === 'sieg') return true; schliessen(); return true; }
    if (startBild) return false;
    if (modus === 'spiel') { zeigeMenue(); return true; }
    return zumStart();
  }
  function taste(e) {
    if (dead || !wurzel.isConnected || e.defaultPrevented) return;
    if (e.key === 'Escape') { if (zurueck()) e.preventDefault(); }
  }
  function sichtbar() { if (document.hidden) { speichern(); ton.schlafen(); } else if (S.ton) ton.wach(); }
  function groesse() { if (L) passendMachen(); else welt.groesse(); }
  document.addEventListener('keydown', taste);
  document.addEventListener('visibilitychange', sichtbar);
  if (window.SpielBilder) SpielBilder.wieder(wurzel, function () { if (!dead && SpielBilder.leer(UI.kul)) { UI.kul._key = ''; kulisseMalen(); } });   // Hintergrund nach einem Handy-Ausfall neu malen
  window.addEventListener('pagehide', speichern);
  var speicherIv = setInterval(function () { if (speicherT > 0) { speicherT = 0; speichern(); } }, 1500);
  var ro = window.ResizeObserver ? new ResizeObserver(function () { groesse(); }) : null;
  if (ro) ro.observe(wurzel); else window.addEventListener('resize', groesse);
  wurzel.addEventListener('pointerdown', function einmal() { wurzel.removeEventListener('pointerdown', einmal, true); ton.beruehrt = true; if (S.musik && S.ton) ton.musikAn(true); }, true);

  /* 19.12.: ↺ Spielstand zurücksetzen (gemeinsamer Baustein SpielStand; steht unter „Einstellen“) */
  var vonVorn = window.SpielStand ? window.SpielStand.fuer({
    platz: eltern, opts: opts, key: KEY, welt: { a: '#7a4a1e', b: '#1e0f05', c: '#ffcf6a', g: ['#fff2b8', '#e9a81f'], l: ['#f7c34a', '#d88a12', '#8a4f06'] },
    frisch: { v: 1 }, behalten: ['ton', 'musik', 'vib', 'stufe'], bleibt: 'dificultad, sonidos y vibración',
    kurz: function () { return 'Nivel ' + zahl(S.lv) + ' · ⭐ ' + zahl(window.SpielStand.summe(S.st)); },
    weg: function () { return [['🗺️', 'Tu camino hasta el nivel ' + zahl(S.lv)], ['⭐', 'Estrellas: ' + zahl(window.SpielStand.summe(S.st))], ['🪙', 'Monedas: ' + zahl(S.m)], ['💎', 'Gemas: ' + zahl(S.edel)], ['📖', 'Tu Álbum de Palabras']]; },
    leer: function () { return S.lv <= 1 && !S.worteGes; }
  }) : null;

  /* ===== Los ===== */
  if (startDa()) zeigeStartbild(); else weiterSpielen();

  var api = {
    destroy: function () {
      if (dead) return;
      if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); }
      speichern(); dead = true; clearInterval(speicherIv);
      document.removeEventListener('keydown', taste); document.removeEventListener('visibilitychange', sichtbar); window.removeEventListener('pagehide', speichern);
      if (ro) ro.disconnect(); else window.removeEventListener('resize', groesse);
      ton.zu(); welt.destroy();
      if (wurzel.parentNode) wurzel.parentNode.removeChild(wurzel);
    },
    zumStart: zumStart,
    zurueck: zurueck,
    back: zurueck,
    startDa: startDa,
    /* nur zum Prüfen */
    _test: {
      S: S, welt: welt, K: K,
      zustand: function () { return { L: L && { n: L.n, art: L.art, themen: L.themen, worte: L.worte }, offen: offen.slice(), gef: gef.slice(), sp: sp && sp.map(function (s) { return s.map(function (z) { return z.fels ? '#' : z.leer ? '.' : z.b; }).join(''); }) }; },
      level: function (n) { ovZu(); spielZu(); S.lauf = null; levelStarten(n); },
      tag: function () { ovZu(); spielZu(); tagesRaetsel(); },
      loesen: function () { var r = K.loese(sp, offen, 20000); if (r && r !== 'weiss-nicht' && r[0]) auswerten(r[0].pfad); return r && r[0] && r[0].w; },
      wische: function (p) { auswerten(p); },
      sieg: function () { sieg(); },
      muenzen: function (n) { S.m = n; kopfZeigen(); }
    }
  };
  return api;
};
var spielStart = WS.start;
WS.start = function (platz, opts) { return (window.SpielStand ? window.SpielStand.huelle(spielStart) : spielStart)(platz, opts); };
})();
