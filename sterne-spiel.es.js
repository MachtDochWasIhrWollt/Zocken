/* Spiele-Ecke – Sternenwache (09.12.2026): ein eigenes Weltraum-Aufbauspiel, ganz ohne Werbung.
   In der Mitte steht die Station, ein leuchtendes Strich-Dreieck. Sie dreht sich von selbst zum nächsten Gegner
   und schießt aus der Spitze. Von allen Seiten kommen Wellen von Strich-Gegnern – endlos, alle 10 Wellen ein Mutterschiff.
   Gespielt wird mit Köpfchen: ⚡ Energie (gilt für die Runde) steckt man in drei Werkstätten – ⚔️ Angriff, 🛡️ Schutz,
   💰 Ertrag. Fällt die Station, gibt es 💎 Kristalle; die bleiben für immer und machen die Station in der Werft dauerhaft
   stärker (und schalten Neues frei). Dazu 📜 Aufträge, goldene Kometen zum Antippen, Energiestürme, Wochenend-Bonus.
   Keine Wartezeiten, kein Laden, kein Internet.
   Aufruf: Sternenwache.start(container, { heim, onNext }) → { destroy, back, _test } */
(function () {
  'use strict';
  var KEY = 'spiele-ecke-sterne';

  // ═════════════════════ Zahlen und Gleichgewicht ═════════════════════
  var BAL = {
    R: 100, stationR: 7, spitze: 9,
    hpBasis: 5, d: 0.955, gEnde: 1.045, gBuckel: 0.13, gMitte: 14, gBreite: 14,
    dmgBasis: 1.5, dmgExp: 0.7,
    lohnBasis: 1, lohnG: 1.075,
    tempo: 9, fenster: 14, nachlauf: 20, pause: 1.2,
    nBasis: 6, nProWelle: 0.45, nMax: 26,
    kugel: 170, gKugel: 30, schockCd: 25,
    kristWelle: 0.05, kristG: 1.06, sprungAnteil: 0.85, sprungEnergie: 0.85,
    repar: 0.001, abwehr: 0.025, pM: 1.06, pB: 1.05
  };
  var TYP = {
    q: { name: 'Cuadrados', mehr: 'Cuadrados', hp: 1, sp: 1, dmg: 1, lohn: 1, gr: 4.2, farbe: '#ff5c8a', ab: 1, w: 10 },
    p: { name: 'Flechas', mehr: 'Flechas', hp: 0.45, sp: 1.9, dmg: 0.7, lohn: 0.8, gr: 3.6, farbe: '#ffd34d', ab: 3, w: 4 },
    b: { name: 'Colosos', mehr: 'Colosos', hp: 4, sp: 0.55, dmg: 2.2, lohn: 3, gr: 6.5, farbe: '#ff8c42', ab: 6, w: 2.5 },
    s: { name: 'Tiradores', mehr: 'Tiradores', hp: 1.3, sp: 0.9, dmg: 1.2, lohn: 1.8, gr: 4.6, farbe: '#b48cff', ab: 12, w: 2, halt: 55 },
    t: { name: 'Divisores', mehr: 'Divisores', hp: 2, sp: 0.8, dmg: 1, lohn: 1.6, gr: 5.5, farbe: '#5cffb0', ab: 20, w: 2 },
    boss: { name: 'Naves nodriza', mehr: 'Naves nodriza', hp: 8, sp: 0.33, dmg: 3, lohn: 12, gr: 12, farbe: '#ff4b4b', ab: 10 }
  };
  var SEKTOREN = ['Órbita Lunar', 'Cinturón de Asteroides', 'Nebulosa Roja', 'Anillos de Hielo', 'Cúmulo Estelar', 'Soles Gemelos', 'Viento Solar', 'Nebulosa de Cristal', 'Borde de la Galaxia', 'Agujero Negro'];
  var HUES = [228, 262, 330, 196, 168, 286, 18, 186, 300, 250];

  // Die Gegner wachsen entlang derselben Kurve wie eine gut ausgebaute Station (am Anfang schnell, später ruhiger) –
  // nur jede Welle ein paar Prozent mehr (BAL.d). So wird es gleichmäßig schwerer, und jede dauerhafte Verbesserung
  // aus der Werft schiebt die Grenze spürbar ein Stück weiter. Endlos: die Kurve geht immer weiter.
  var HPLOG = [0, 0], hpLogD = 0;
  function hpLog(w) {
    if (hpLogD !== BAL.d) { HPLOG = [0, 0]; hpLogD = BAL.d; }
    while (HPLOG.length <= w) {
      var k = HPLOG.length, b = (k - BAL.gMitte) / BAL.gBreite;
      HPLOG.push(HPLOG[k - 1] + Math.log((BAL.gEnde + BAL.gBuckel * Math.exp(-b * b)) / BAL.d));
    }
    return HPLOG[w];
  }
  function gHp(w) { return BAL.hpBasis * Math.exp(hpLog(w)); }
  function gDmg(w) { return BAL.dmgBasis * Math.exp(hpLog(w) * BAL.dmgExp); }
  function gLohn(w) { return BAL.lohnBasis * Math.pow(BAL.lohnG, w - 1); }
  function anzahl(w) { return Math.min(BAL.nMax, BAL.nBasis + Math.floor(w * BAL.nProWelle)); }
  function kristFuer(w) { return (1 + w * BAL.kristWelle) * Math.pow(BAL.kristG, w - 1); }
  function kristBis(n) { var s = 0; for (var w = 1; w <= n; w++) s += kristFuer(w); return s; }
  function sektor(w) {
    var i = Math.floor((Math.max(1, w) - 1) / 25), rund = Math.floor(i / SEKTOREN.length);
    return { nr: i + 1, i: i, name: SEKTOREN[i % SEKTOREN.length] + (rund ? ' ' + roemisch(rund + 1) : '') };
  }
  function roemisch(n) {
    var z = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']], s = '';
    for (var i = 0; i < z.length; i++) while (n >= z[i][0]) { s += z[i][1]; n -= z[i][0]; }
    return s;
  }
  function mulberry(a) {
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  // Zahlen schön anzeigen: 1.234 · 12,3 Tsd. · 4,56 Mio. …
  var NAMEN = ['mil', 'M', 'mil M', 'bill.', 'mil bill.', 'trill.', 'mil trill.', 'cuatr.', 'mil cuatr.', 'quint.', 'mil quint.', 'sext.', 'mil sext.', 'sept.', 'mil sept.', 'oct.', 'mil oct.', 'non.', 'mil non.', 'dec.', 'mil dec.'];
  function komma(x) { return String(x).replace('.', ','); }
  function fmt(n) {
    if (!isFinite(n)) return '∞';
    if (n < 0) return '−' + fmt(-n);
    if (n < 10 && n % 1 > 0.05) return komma(Math.round(n * 10) / 10);
    if (n < 1000) return String(Math.floor(n));
    if (n < 10000) { var g = String(Math.floor(n)); return g.slice(0, -3) + '.' + g.slice(-3); }
    var e = Math.floor(Math.log(n) / Math.LN10 / 3 + 1e-9);
    if (e - 1 >= NAMEN.length) return komma(n.toExponential(1)).replace('e+', ' ·10^');
    var v = n / Math.pow(1000, e);
    v = v < 10 ? Math.floor(v * 100) / 100 : v < 100 ? Math.floor(v * 10) / 10 : Math.floor(v);
    return komma(v) + ' ' + NAMEN[e - 1];
  }
  function kz(x) { return komma(Math.round(x * 100) / 100); }
  function pct(x) { return komma(Math.round(x * 1000) / 10) + ' %'; }

  // ═════════════════════ Verbesserungen ═════════════════════
  // In der Runde (⚡ Energie) – drei Werkstätten: a = Angriff, s = Schutz, e = Ertrag
  var UP = [
    { id: 'schaden', w: 'a', sym: '💥', name: 'Daño', text: 'Cada disparo pega más fuerte.', c0: 5, kc: 1.17, max: 1e9, zeig: function (W) { return fmt(W.dmg); } },
    { id: 'tempo', w: 'a', sym: '🔫', name: 'Cadencia', text: 'Más disparos por segundo.', c0: 8, kc: 1.3, max: 20, zeig: function (W) { return kz(W.rate) + ' por seg.'; } },
    { id: 'weite', w: 'a', sym: '📡', name: 'Alcance', text: 'Alcanza enemigos desde más lejos.', c0: 10, kc: 1.36, max: 15, zeig: function (W) { return Math.round(W.weite) + ' metros'; } },
    { id: 'krit', w: 'a', sym: '🎯', name: 'Tiro certero', text: 'Algunos disparos hacen el triple de daño.', c0: 30, kc: 1.33, max: 20, frei: 'f_krit', zeig: function (W) { return pct(W.krit); } },
    { id: 'multi', w: 'a', sym: '🔱', name: 'Disparo múltiple', text: 'A menudo dispara a dos enemigos a la vez.', c0: 60, kc: 1.55, max: 8, frei: 'f_multi', zeig: function (W) { return pct(W.multi); } },
    { id: 'panzer', w: 's', sym: '🧱', name: 'Blindaje', text: 'Más vida para la estación.', c0: 5, kc: 1.17, max: 1e9, zeig: function (W) { return fmt(W.hpMax) + ' ❤'; } },
    { id: 'repar', w: 's', sym: '🔧', name: 'Reparación', text: 'La estación se repara sola sin parar.', c0: 10, kc: 1.3, max: 20, zeig: function (W) { return pct(W.reparP) + ' por seg.'; } },
    { id: 'abwehr', w: 's', sym: '🪨', name: 'Resistencia', text: 'Los golpes duelen menos.', c0: 14, kc: 1.33, max: 20, zeig: function (W) { return '−' + pct(W.abwehr); } },
    { id: 'schild', w: 's', sym: '🛡️', name: 'Escudo', text: 'Absorbe daño en cada oleada.', c0: 30, kc: 1.4, max: 12, frei: 'f_schild', zeig: function (W) { return fmt(W.schild) + ' por oleada'; } },
    { id: 'stoss', w: 's', sym: '💨', name: 'Retroceso', text: 'Cada impacto empuja a los enemigos hacia atrás.', c0: 30, kc: 1.45, max: 10, frei: 'f_stoss', zeig: function (W) { return kz(W.stoss) + ' metros'; } },
    { id: 'beute', w: 'e', sym: '⚡', name: 'Botín', text: 'Más energía por cada enemigo vencido.', c0: 8, kc: 1.21, max: 1e9, zeig: function (W) { return '×' + kz(W.beute); } },
    { id: 'bonus', w: 'e', sym: '🎁', name: 'Bono de oleada', text: 'Energía extra tras cada oleada superada.', c0: 10, kc: 1.24, max: 1e9, zeig: function (W, w) { return '+' + fmt(W.bonus * gLohn(w) * W.beute) + ' ⚡'; } },
    { id: 'zins', w: 'e', sym: '🏦', name: 'Intereses', text: 'La energía ahorrada crece tras cada oleada.', c0: 20, kc: 1.5, max: 10, frei: 'f_zins', zeig: function (W) { return pct(W.zins) + ' por oleada'; } },
    { id: 'fund', w: 'e', sym: '💎', name: 'Hallazgo de cristales', text: 'Más cristales al final de la ronda.', c0: 40, kc: 1.45, max: 20, frei: 'f_fund', zeig: function (W, w, st) { return '+' + pct(0.05 * (st.fund || 0)); } }
  ];
  // Für immer (💎 Kristalle) – die Werft
  var WERFT = [
    { id: 'w_schaden', w: 'a', sym: '💥', name: 'Cañón más fuerte', text: 'Más daño para siempre (+6 % por nivel).', c0: 3, kc: 1.15, max: 1e9, zeig: function (n) { return '×' + fmt(Math.pow(BAL.pM, n)) + ' de daño'; } },
    { id: 'w_tempo', w: 'a', sym: '🔫', name: 'Recarga rápida', text: 'Más cadencia para siempre.', c0: 6, kc: 1.35, max: 15, zeig: function (n) { return '+' + pct(0.04 * n) + ' de cadencia'; } },
    { id: 'f_krit', w: 'a', sym: '🎯', name: 'Tiro certero', text: 'Desbloquea «Tiro certero»: algunos disparos pegan el triple.', c0: 60, kc: 1, max: 1 },
    { id: 'f_multi', w: 'a', sym: '🔱', name: 'Disparo múltiple', text: 'Desbloquea «Disparo múltiple»: dos enemigos a la vez.', c0: 1500, kc: 1, max: 1 },
    { id: 'f_drohne', w: 'a', sym: '🛸', name: 'Dron escolta', text: 'Pequeños drones giran alrededor de la estación y también disparan.', c0: 5000, kc: 6, max: 3, zeig: function (n) { return n + (n === 1 ? ' dron' : ' drones'); } },
    { id: 'w_panzer', w: 's', sym: '🧱', name: 'Casco reforzado', text: 'Más vida para siempre (+6 % por nivel).', c0: 3, kc: 1.15, max: 1e9, zeig: function (n) { return '×' + fmt(Math.pow(BAL.pM, n)) + ' ❤'; } },
    { id: 'w_repar', w: 's', sym: '🔧', name: 'Taller a bordo', text: 'La estación se repara desde el principio.', c0: 6, kc: 1.4, max: 10, zeig: function (n) { return pct(BAL.repar * 0.5 * n) + ' por seg.'; } },
    { id: 'f_schild', w: 's', sym: '🛡️', name: 'Escudo', text: 'Desbloquea «Escudo»: absorbe daño.', c0: 120, kc: 1, max: 1 },
    { id: 'f_stoss', w: 's', sym: '💨', name: 'Retroceso', text: 'Desbloquea «Retroceso»: los impactos empujan a los enemigos.', c0: 250, kc: 1, max: 1 },
    { id: 'f_schock', w: 's', sym: '🌀', name: 'Onda expansiva', text: 'Un botón en el juego: lanza a todos los enemigos hacia atrás y les pega fuerte.', c0: 400, kc: 1, max: 1 },
    { id: 'w_beute', w: 'e', sym: '⚡', name: 'Red de botín', text: 'Más energía para siempre (+5 % por nivel).', c0: 3, kc: 1.15, max: 1e9, zeig: function (n) { return '×' + fmt(Math.pow(BAL.pB, n)) + ' ⚡'; } },
    { id: 'w_start', w: 'e', sym: '🚀', name: 'Capital inicial', text: 'Empieza cada ronda con energía.', c0: 4, kc: 1.3, max: 1e9, zeig: function (n) { return fmt(startkapital(n)) + ' ⚡ al empezar'; } },
    { id: 'w_kristall', w: 'e', sym: '💎', name: 'Buscacristales', text: 'Más cristales en cada ronda.', c0: 8, kc: 1.3, max: 20, zeig: function (n) { return '+' + pct(0.05 * n) + ' 💎'; } },
    { id: 'f_zins', w: 'e', sym: '🏦', name: 'Intereses', text: 'Desbloquea «Intereses»: la energía ahorrada crece.', c0: 40, kc: 1, max: 1 },
    { id: 'f_fund', w: 'e', sym: '🔎', name: 'Hallazgo de cristales', text: 'Desbloquea «Hallazgo de cristales»: aún más cristales por ronda.', c0: 800, kc: 1, max: 1 },
    { id: 'f_sprung', w: 'e', sym: '⏩', name: 'Salto inicial', text: 'Empieza más adelante (hasta el 85 % de tu récord) – con la energía adecuada.', c0: 300, kc: 1, max: 1 }
  ];
  var UPI = {}, WFI = {};
  UP.forEach(function (d) { UPI[d.id] = d; });
  WERFT.forEach(function (d) { WFI[d.id] = d; });

  function kosten(d, s) { return Math.ceil(d.c0 * Math.pow(d.kc, s)); }
  function startkapital(n) { return n ? Math.round(15 * n * Math.pow(1.1, n)) : 0; }
  function istFrei(S, d) { return !d.frei || (S.werft[d.frei] || 0) > 0; }

  /** Alle Werte der Station aus den Stufen der Runde (st) und der Werft (wf). */
  function rechne(st, wf) {
    function s(k) { return st[k] || 0; }
    function f(k) { return wf[k] || 0; }
    var W = {};
    W.dmg = 3 * (1 + 0.25 * s('schaden')) * Math.pow(1.05, s('schaden')) * Math.pow(BAL.pM, f('w_schaden'));
    W.rate = 1.1 * (1 + 0.12 * s('tempo')) * (1 + 0.04 * f('w_tempo'));
    W.weite = 46 + 3 * s('weite');
    W.krit = s('krit') ? 0.05 + 0.02 * s('krit') : 0;
    W.multi = 0.125 * s('multi');
    W.hpMax = 40 * (1 + 0.25 * s('panzer')) * Math.pow(1.05, s('panzer')) * Math.pow(BAL.pM, f('w_panzer'));
    W.reparP = BAL.repar * s('repar') + BAL.repar * 0.5 * f('w_repar');
    W.repar = W.reparP * W.hpMax;
    W.abwehr = BAL.abwehr * s('abwehr');
    W.schild = 0.08 * s('schild') * W.hpMax;
    W.stoss = 1.2 * s('stoss');
    W.beute = (1 + 0.15 * s('beute')) * Math.pow(BAL.pB, f('w_beute'));
    W.bonus = 4 + 4 * s('bonus');
    W.zins = 0.01 * s('zins');
    W.kristall = (1 + 0.05 * s('fund')) * (1 + 0.05 * f('w_kristall'));
    W.drohnen = f('f_drohne');
    return W;
  }
  function werte(S, L) {
    if (!L._w || L._wv !== S._wv) { L._w = rechne(L.stufen, S.werft); L._wv = S._wv; }
    return L._w;
  }

  // ═════════════════════ Spielstand ═════════════════════
  function neuS() {
    return { v: 1, kristalle: 0, gesamtKristalle: 0, werft: {}, rekord: 0, runden: 0, besiegt: 0,
      einst: { tempo: 1, tipps: true, ton: true, menge: 1, sprung: 1 }, tipp: {}, lauf: null,
      willkommen: false, auftr: null, kometen: 0, _wv: 0 };
  }
  function ergaenze(d) {
    var n = neuS(), k;
    for (k in n) if (d[k] === undefined) d[k] = n[k];
    for (k in n.einst) if (d.einst[k] === undefined) d.einst[k] = n.einst[k];
    d._wv = 0;
    return d;
  }

  // ═════════════════════ 📜 Aufträge (Nebenaufgaben, endlos) ═════════════════════
  function rund5(x) { return x < 20 ? Math.max(1, Math.round(x)) : Math.round(x / 5) * 5; }
  function typenBis(w) { var a = []; for (var k in TYP) if (k !== 'boss' && TYP[k].ab <= Math.max(1, w)) a.push(k); return a; }
  function neuerAuftrag(S, rnd) {
    var A = S.auftr, k = A.stufe, moegl = ['kills', 'kaufe', 'komet'], r = rnd || Math.random;
    if (S.rekord >= 4) moegl.push('typ', 'sauber');
    if (S.rekord >= 8) moegl.push('welle');
    if (S.rekord >= 10) moegl.push('boss');
    if (S.werft.f_schock) moegl.push('schock');
    var belegt = A.liste.map(function (q) { return q.art; });
    var frei = moegl.filter(function (a) { return belegt.indexOf(a) < 0; });
    if (!frei.length) frei = moegl;
    var art = frei[Math.floor(r() * frei.length)], q = { art: art, stand: 0, fertig: false, k: k }, f = 1;
    // Ziele wachsen erst schnell, dann nur noch langsam – jeder Auftrag bleibt in ein, zwei Runden schaffbar
    if (art === 'kills') q.ziel = rund5(Math.min(60 * Math.pow(1.25, k), 400 + 40 * k));
    else if (art === 'kaufe') q.ziel = rund5(Math.min(20 * Math.pow(1.2, k), 60 + 6 * k));
    else if (art === 'typ') {
      var ty = typenBis(S.rekord); q.typ = ty[Math.floor(r() * ty.length)];
      q.ziel = Math.max(5, rund5(Math.min(22 * Math.pow(1.25, k), 150 + 15 * k) * ({ q: 1, p: 0.7, b: 0.35, s: 0.35, t: 0.35 })[q.typ]));
    } else if (art === 'sauber') { q.ziel = Math.min(10, 3 + Math.floor(k / 3)); f = 1.2; }
    else if (art === 'welle') { q.ziel = Math.max(10, S.rekord + (k < 10 ? 2 : 0)); f = 1.6; }
    else if (art === 'boss') { q.ziel = Math.min(6, 1 + Math.floor(k / 4)); f = 1.4; }
    else if (art === 'komet') { q.ziel = Math.min(8, 2 + Math.floor(k / 3)); f = 1.1; }
    else if (art === 'schock') { q.ziel = Math.min(8, 3 + Math.floor(k / 2)); }
    // Belohnung wächst mit dem Rekord mit: ein Auftrag ist immer so viel wert wie mehrere Wellen (bleibt so für immer lohnend)
    q.lohn = Math.round(Math.max(10 + 3 * k, Math.min(10, 3 + 0.25 * k) * kristFuer(Math.max(10, S.rekord))) * f);
    return q;
  }
  function auftragText(q) {
    switch (q.art) {
      case 'kills': return 'Destruye ' + fmt(q.ziel) + ' enemigos';
      case 'kaufe': return 'Compra ' + fmt(q.ziel) + ' mejoras';
      case 'typ': return 'Destruye ' + fmt(q.ziel) + ' ' + (q.ziel === 1 ? TYP[q.typ].name : TYP[q.typ].mehr);
      case 'sauber': return 'Supera ' + q.ziel + ' oleadas sin recibir ni un golpe';
      case 'welle': return 'Llega a la oleada ' + q.ziel + ' en una ronda';
      case 'boss': return 'Destruye ' + q.ziel + ' ' + (q.ziel === 1 ? 'Naves nodriza' : 'Naves nodriza');
      case 'komet': return 'Atrapa ' + q.ziel + ' cometas dorados (¡tócalos!)';
      case 'schock': return 'Usa la onda expansiva ' + q.ziel + '×';
    }
    return '';
  }
  function sichereAuftraege(S) {
    if (!S.auftr || !S.auftr.liste) S.auftr = { stufe: 0, liste: [] };
    while (S.auftr.liste.length < 3) S.auftr.liste.push(neuerAuftrag(S));
  }
  function zaehle(S, art, typ, n, ev) {
    var A = S.auftr; if (!A) return;
    for (var i = 0; i < A.liste.length; i++) {
      var q = A.liste[i];
      if (q.fertig || q.art !== art || (q.typ && q.typ !== typ)) continue;
      if (art === 'welle') q.stand = Math.max(q.stand, n); else q.stand += n;
      if (q.stand >= q.ziel) { q.stand = q.ziel; q.fertig = true; if (ev) ev.push({ art: 'auftrag', q: q }); }
    }
  }
  function abholen(S, i) {
    var A = S.auftr, q = A && A.liste[i];
    if (!q || !q.fertig) return 0;
    S.kristalle += q.lohn; S.gesamtKristalle += q.lohn; A.stufe++;
    A.liste.splice(i, 1);
    A.liste.splice(i, 0, neuerAuftrag(S));
    return q.lohn;
  }

  // ═════════════════════ Eine Runde ═════════════════════
  function sprungMax(S) { return Math.max(1, Math.floor(S.rekord * BAL.sprungAnteil / 10) * 10); }
  function sprungEnergie(S, s) {
    var sum = 0, wb = rechne({}, S.werft).beute;
    for (var w = 1; w < s; w++) sum += (anzahl(w) * 1.25 + 8) * gLohn(w);
    return sum * wb * BAL.sprungEnergie;
  }
  function neuerLauf(S, start, seed) {
    start = Math.max(1, start || 1);
    var L = { welle: start, startWelle: start, energie: startkapital(S.werft.w_start || 0), stufen: {}, kristallLauf: 0,
      kills: 0, zeit: 0, gid: 0, gegner: [], kugeln: [], gk: [], dT: [], feuerT: 0, schockCd: 0, winkel: -Math.PI / 2,
      seed: seed || (Date.now() % 1e9), laeuft: false, tot: false, pause: false, komet: null, kometT: 35, kaeufe: 0, wBonus: 1 };
    L.rng = mulberry(L.seed);
    if (start > 1) {
      L.energie += sprungEnergie(S, start);
      L.kristallLauf = kristBis(start - 1) * rechne({}, S.werft).kristall;
    }
    L.hp = werte(S, L).hpMax;
    L.kometT = 30 + L.rng() * 40;
    welleStart(S, L, null);
    return L;
  }
  function laufDaten(L) {
    return { welle: L.welle, startWelle: L.startWelle, hp: L.hp, energie: L.energie, stufen: L.stufen,
      kristallLauf: L.kristallLauf, kills: L.kills, zeit: L.zeit, seed: L.seed, kaeufe: L.kaeufe };
  }
  function ausDaten(S, d) {
    var L = neuerLauf(S, 1, d.seed);
    L.welle = d.welle; L.startWelle = d.startWelle || 1; L.stufen = d.stufen || {}; L._w = null;
    L.energie = d.energie || 0; L.kristallLauf = d.kristallLauf || 0; L.kills = d.kills || 0; L.zeit = d.zeit || 0; L.kaeufe = d.kaeufe || 0;
    L.hp = Math.max(1, Math.min(d.hp || 1, werte(S, L).hpMax));
    welleStart(S, L, null);
    return L;
  }
  /** Mischung der Gegnersorten in Welle w: neue Sorten kommen über 6 Wellen sanft dazu. Damit eine neue Sorte die Welle
   *  nicht schlagartig schwerer macht, wird alles so umgerechnet, dass die Welle im Schnitt genau auf der Kurve liegt. */
  function mischung(w) {
    var m = { typen: [], gew: [], sum: 0, hp: 0, dmg: 0, lohn: 0 };
    for (var k in TYP) {
      if (k === 'boss' || TYP[k].ab > w) continue;
      var g = TYP[k].w * Math.min(1, (w - TYP[k].ab + 1) / 6);
      m.typen.push(k); m.gew.push(g); m.sum += g;
      m.hp += g * TYP[k].hp; m.dmg += g * TYP[k].dmg; m.lohn += g * TYP[k].lohn;
    }
    m.hp /= m.sum; m.dmg /= m.sum; m.lohn /= m.sum;
    return m;
  }
  function plan(w, R, sturm) {
    var n = anzahl(w), boss = w % 10 === 0, arr = [], i, m = mischung(w);
    if (boss) n = Math.ceil(n * 0.6);
    if (sturm) n = Math.ceil(n * 1.3);
    for (i = 0; i < n; i++) {
      var x = R() * m.sum, ty = m.typen[0];
      for (var j = 0; j < m.typen.length; j++) { x -= m.gew[j]; if (x <= 0) { ty = m.typen[j]; break; } }
      arr.push({ t: BAL.fenster * i / n, typ: ty });
    }
    if (boss) arr.push({ t: BAL.fenster * 0.45, typ: 'boss' });
    arr.sort(function (a, b) { return a.t - b.t; });
    return arr;
  }
  function welleStart(S, L, ev) {
    var W = werte(S, L);
    L.sturm = L.welle >= 8 && L.welle % 10 !== 0 && L.rng() < 0.12;
    L.plan = plan(L.welle, L.rng, L.sturm); L.spawnI = 0; L.wZeit = 0; L.wPause = 0; L.mix = mischung(L.welle);
    L.schild = W.schild; L.wSchaden = 0; L.kaeufeWelle = 0;
    if (ev && L.sturm) ev.push({ art: 'sturm' });
  }
  function spawn(L, typ, x, y, hpF) {
    var T = TYP[typ], w = L.welle, a;
    if (x === undefined) { a = L.rng() * Math.PI * 2; x = Math.cos(a) * BAL.R; y = Math.sin(a) * BAL.R; }
    var m = L.mix || mischung(w), boss = typ === 'boss';
    var hp = gHp(w) * T.hp / (boss ? 1 : m.hp) * (hpF || 1);
    var g = { id: ++L.gid, typ: typ, x: x, y: y, hp: hp, hpMax: hp, pend: 0, sp: BAL.tempo * T.sp * Math.min(1.5, 1 + w * 0.004),
      dmg: gDmg(w) * T.dmg / (boss ? 1 : m.dmg), lohn: gLohn(w) * T.lohn / (boss ? 1 : m.lohn) * (L.sturm ? 2 : 1), gr: T.gr, halt: T.halt || 0, hitT: 0,
      schussT: 1 + L.rng() * 1.5, ph: L.rng() * 6.28, rot: L.rng() * 6.28, alter: 0, blitz: 0, sturm: !!L.sturm, weg: false };
    L.gegner.push(g);
    return g;
  }
  /** Ziel suchen: der Gegner, der der Station am nächsten ist – im Umkreis r um (ox, oy) und noch nicht „verplant“. */
  function ziel(L, ox, oy, r, ausser) {
    var best = null, bd = Infinity, r2 = r * r;
    for (var i = 0; i < L.gegner.length; i++) {
      var g = L.gegner[i];
      if (g.weg || g === ausser || g.hp - g.pend <= 0) continue;
      var dx = g.x - ox, dy = g.y - oy;
      if (dx * dx + dy * dy > r2) continue;
      var d = g.x * g.x + g.y * g.y;
      if (d < bd) { bd = d; best = g; }
    }
    return best;
  }
  function schuss(L, W, ox, oy, z, faktor) {
    var krit = W.krit > 0 && L.rng() < W.krit, dmg = W.dmg * faktor * (krit ? 3 : 1);
    z.pend += dmg;
    L.kugeln.push({ x: ox, y: oy, z: z, dmg: dmg, krit: krit, vx: 0, vy: 0 });
  }
  function trifft(S, L, W, dmg, ev) {
    dmg *= 1 - W.abwehr;
    if (L.schild > 0) { var a = Math.min(L.schild, dmg); L.schild -= a; dmg -= a; }
    L.hp -= dmg; L.wSchaden += dmg;
    if (ev) ev.push({ art: 'treffer' });
    if (L.hp <= 0) { L.hp = 0; L.tot = true; L.laeuft = false; if (ev) ev.push({ art: 'tot' }); }
  }
  function schubs(g, s) {
    var d = Math.sqrt(g.x * g.x + g.y * g.y) || 0.001, nd = Math.min(BAL.R, d + s);
    g.x *= nd / d; g.y *= nd / d;
  }
  function triffG(S, L, W, g, dmg, ev) {
    g.pend = Math.max(0, g.pend - dmg); g.hp -= dmg; g.blitz = 0.1;
    if (g.hp <= 0) { tod(S, L, W, g, ev); return; }
    if (W.stoss > 0 && g.typ !== 'boss') schubs(g, W.stoss * (g.typ === 'b' ? 0.5 : 1));
  }
  function tod(S, L, W, g, ev) {
    if (g.weg) return;
    g.weg = true; g.hp = 0;
    L.energie += g.lohn * W.beute; L.kills++;
    zaehle(S, 'kills', null, 1, ev); zaehle(S, 'typ', g.typ, 1, ev);
    if (g.typ === 'boss') {
      var k = (4 + L.welle * 0.3) * W.kristall * L.wBonus;
      L.kristallLauf += k; zaehle(S, 'boss', null, 1, ev);
      if (ev) ev.push({ art: 'bossweg', x: g.x, y: g.y, k: k });
    }
    if (g.typ === 't') for (var j = 0; j < 2; j++) { var c = spawn(L, 'p', g.x + (j ? 3 : -3), g.y + (j ? -3 : 3), 0.8); c.alter = 1; }
    if (ev) ev.push({ art: 'tod', x: g.x, y: g.y, typ: g.typ });
  }
  function welleEnde(S, L, W, ev) {
    var w = L.welle, bonus = W.bonus * gLohn(w) * W.beute, zins = L.energie * W.zins, k = kristFuer(w) * W.kristall * L.wBonus;
    L.energie += bonus + zins; L.kristallLauf += k;
    if (L.wSchaden === 0) zaehle(S, 'sauber', null, 1, ev);
    L.welle = w + 1; L.plan = null; L.wPause = BAL.pause;
    zaehle(S, 'welle', null, L.welle, ev);
    if (ev) ev.push({ art: 'welle', w: w, plus: bonus + zins, k: k });
  }
  function schritt(S, L, dt, ev) {
    if (L.tot || !L.laeuft || L.pause) return;
    var W = werte(S, L), i, j, g, d;
    L.zeit += dt; L.wZeit += dt;
    if (L.schockCd > 0) L.schockCd = Math.max(0, L.schockCd - dt);
    // Welle: Gegner kommen lassen, Ende erkennen, kurze Atempause
    if (L.plan) {
      while (L.spawnI < L.plan.length && L.plan[L.spawnI].t <= L.wZeit) {
        var p = L.plan[L.spawnI++];
        spawn(L, p.typ);
        if (p.typ === 'boss' && ev) ev.push({ art: 'boss' });
      }
      if (L.spawnI >= L.plan.length && (L.gegner.length === 0 || L.wZeit > BAL.fenster + BAL.nachlauf)) welleEnde(S, L, W, ev);
    } else {
      L.wPause -= dt;
      if (L.wPause <= 0) welleStart(S, L, ev);
    }
    if (W.repar > 0 && L.hp < W.hpMax) L.hp = Math.min(W.hpMax, L.hp + W.repar * dt);
    // ☄️ Goldener Komet (nur antippen – die Station schießt nicht auf ihn)
    if (L.komet) {
      var km = L.komet; km.x += km.vx * dt; km.y += km.vy * dt; km.t += dt;
      if (km.t > 2 && km.x * km.x + km.y * km.y > 125 * 125) { L.komet = null; if (ev) ev.push({ art: 'kometweg' }); }
    } else if (L.welle >= 3) {
      L.kometT -= dt;
      if (L.kometT <= 0) {
        var a0 = L.rng() * Math.PI * 2, a1 = a0 + Math.PI + (L.rng() - 0.5) * 1.2, sp = 15;
        var sx = Math.cos(a0) * 118, sy = Math.sin(a0) * 118, tx = Math.cos(a1) * 118, ty = Math.sin(a1) * 118, dd = Math.sqrt((tx - sx) * (tx - sx) + (ty - sy) * (ty - sy));
        L.komet = { x: sx, y: sy, vx: (tx - sx) / dd * sp, vy: (ty - sy) / dd * sp, t: 0 };
        L.kometT = 70 + L.rng() * 60;
        if (ev) ev.push({ art: 'komet' });
      }
    }
    // Gegner bewegen sich, docken an und schlagen zu; Schützen bleiben auf Abstand
    for (i = 0; i < L.gegner.length; i++) {
      g = L.gegner[i];
      if (g.weg) continue;
      g.alter += dt; if (g.blitz > 0) g.blitz -= dt;
      g.rot += dt * (g.typ === 'boss' ? 0.4 : 1.2);
      d = Math.sqrt(g.x * g.x + g.y * g.y) || 0.001;
      var nx = -g.x / d, ny = -g.y / d, an = BAL.stationR + g.gr * 0.8;
      if (g.halt && d <= g.halt) {
        g.schussT -= dt;
        if (g.schussT <= 0) { g.schussT = 2.6; L.gk.push({ x: g.x, y: g.y, dmg: g.dmg }); }
      } else if (d > an) {
        var v = g.sp * dt;
        if (g.typ === 'p') { var wob = Math.cos(g.alter * 3.2 + g.ph) * 0.55; g.x += (nx - ny * wob) * v; g.y += (ny + nx * wob) * v; }
        else { g.x += nx * v; g.y += ny * v; }
        g.hitT = Math.min(g.hitT, 0.15);
      } else {
        g.hitT -= dt;
        if (g.hitT <= 0) { g.hitT = 1; trifft(S, L, W, g.dmg, ev); if (L.tot) return; }
      }
    }
    // Schüsse der Schützen
    for (i = L.gk.length - 1; i >= 0; i--) {
      var k = L.gk[i];
      d = Math.sqrt(k.x * k.x + k.y * k.y) || 0.001;
      if (d < BAL.stationR + 1) { L.gk.splice(i, 1); trifft(S, L, W, k.dmg, ev); if (L.tot) return; continue; }
      var st = Math.min(1, BAL.gKugel * dt / d); k.x -= k.x * st; k.y -= k.y * st;
    }
    // Die Station schießt aus der Spitze
    L.feuerT -= dt;
    if (L.feuerT <= 0) {
      var z = ziel(L, 0, 0, W.weite, null);
      if (z) {
        var wi = Math.atan2(z.y, z.x); L.winkel = wi;
        schuss(L, W, Math.cos(wi) * BAL.spitze, Math.sin(wi) * BAL.spitze, z, 1);
        if (W.multi > 0 && L.rng() < W.multi) { var z2 = ziel(L, 0, 0, W.weite, z); if (z2) schuss(L, W, Math.cos(wi) * BAL.spitze, Math.sin(wi) * BAL.spitze, z2, 1); }
        L.feuerT += 1 / W.rate; if (L.feuerT < 0) L.feuerT = 0;
      } else L.feuerT = 0;
    }
    // Drohnen
    for (j = 0; j < W.drohnen; j++) {
      var da = L.zeit * 0.9 + j * 2 * Math.PI / W.drohnen, dx = Math.cos(da) * 20, dy = Math.sin(da) * 20;
      L.dT[j] = (L.dT[j] || 0) - dt;
      if (L.dT[j] <= 0) {
        var zd = ziel(L, dx, dy, 42, null);
        if (zd) { schuss(L, W, dx, dy, zd, 0.45); L.dT[j] = 1 / (W.rate * 0.8); } else L.dT[j] = 0;
      }
    }
    // Kugeln fliegen (sie folgen ihrem Ziel; ist es schon weg, suchen sie sich in der Nähe ein neues)
    for (i = L.kugeln.length - 1; i >= 0; i--) {
      var b = L.kugeln[i]; z = b.z;
      if (z.weg) {
        z = ziel(L, b.x, b.y, 30, null);
        if (!z) { L.kugeln.splice(i, 1); continue; }
        b.z = z; z.pend += b.dmg;
      }
      var ddx = z.x - b.x, ddy = z.y - b.y, dd2 = Math.sqrt(ddx * ddx + ddy * ddy) || 0.001, sch = BAL.kugel * dt;
      b.vx = ddx / dd2; b.vy = ddy / dd2;
      if (dd2 <= sch + z.gr * 0.7) { L.kugeln.splice(i, 1); triffG(S, L, W, z, b.dmg, ev); }
      else { b.x += b.vx * sch; b.y += b.vy * sch; }
    }
    // Besiegte Gegner aufräumen
    for (i = 0, j = 0; i < L.gegner.length; i++) if (!L.gegner[i].weg) L.gegner[j++] = L.gegner[i];
    L.gegner.length = j;
  }
  function kaufen(S, L, id, menge, ev) {
    var d = UPI[id], n = 0;
    if (!d || !L || L.tot || !istFrei(S, d)) return 0;
    var alt = werte(S, L);
    while (n < menge) {
      var s = L.stufen[id] || 0;
      if (s >= d.max) break;
      var c = kosten(d, s);
      if (L.energie < c) break;
      L.energie -= c; L.stufen[id] = s + 1; n++;
    }
    if (n) {
      L._w = null;
      var W = werte(S, L);
      if (W.hpMax > alt.hpMax) L.hp += W.hpMax - alt.hpMax;
      if (W.schild > alt.schild) L.schild += W.schild - alt.schild;
      L.kaeufeWelle += n; L.kaeufe += n;
      zaehle(S, 'kaufe', null, n, ev);
    }
    return n;
  }
  function werftKaufen(S, id, L) {
    var d = WFI[id], s = S.werft[id] || 0;
    if (!d || s >= d.max) return false;
    var c = kosten(d, s);
    if (S.kristalle < c) return false;
    var alt = L ? werte(S, L) : null;
    S.kristalle -= c; S.werft[id] = s + 1; S._wv = (S._wv || 0) + 1;
    if (id === 'f_sprung') S.einst.sprung = sprungMax(S);   // gerade freigeschaltet: gleich „ganz vorn“ vorwählen
    if (L && !L.tot) { var W = werte(S, L); if (W.hpMax > alt.hpMax) L.hp += W.hpMax - alt.hpMax; }
    return true;
  }
  function schock(S, L, ev) {
    if (!(S.werft.f_schock > 0) || !L || L.schockCd > 0 || L.tot || !L.laeuft || L.pause) return false;
    var W = werte(S, L), liste = L.gegner.slice();
    L.schockCd = BAL.schockCd;
    for (var i = 0; i < liste.length; i++) {
      var g = liste[i]; if (g.weg) continue;
      var d = Math.sqrt(g.x * g.x + g.y * g.y);
      if (d > W.weite * 1.5) continue;
      if (g.typ !== 'boss') schubs(g, 28); else schubs(g, 8);
      g.hitT = 0.8;
      triffG(S, L, W, g, W.dmg * 6, ev);
    }
    zaehle(S, 'schock', null, 1, ev);
    if (ev) ev.push({ art: 'schock' });
    return true;
  }
  function fangeKomet(S, L, ev) {
    if (!L || !L.komet || L.tot) return null;
    var km = L.komet, W = werte(S, L), r;
    L.komet = null; S.kometen = (S.kometen || 0) + 1;
    if (L.rng() < 0.5) { r = { art: 'k', n: Math.max(1, Math.round((2 + L.welle / 8) * W.kristall * L.wBonus)) }; L.kristallLauf += r.n; }
    else { r = { art: 'e', n: 15 * gLohn(L.welle) * W.beute }; L.energie += r.n; }
    zaehle(S, 'komet', null, 1, ev);
    if (ev) ev.push({ art: 'kometfang', x: km.x, y: km.y, r: r });
    return r;
  }
  function laufEnde(S, L) {
    if (L.abgerechnet) return L.abgerechnet;
    var k = Math.floor(L.kristallLauf), altMax = sprungMax(S);
    S.kristalle += k; S.gesamtKristalle += k;
    L.neuRekord = L.welle > S.rekord;
    if (L.neuRekord) S.rekord = L.welle;
    // Sprungstart: wer „ganz vorn“ gewählt hatte, bleibt ganz vorn. Scheitert ein Sprung sofort, geht's nächstes Mal sanfter los.
    if (S.einst.sprung > 1 && S.einst.sprung === altMax) S.einst.sprung = sprungMax(S);
    if (L.startWelle > 1 && L.welle - L.startWelle < 3) {
      S.einst.sprung = L.startWelle > 10 ? L.startWelle - 10 : 1;
      L.sprungZurueck = S.einst.sprung;
    }
    S.runden++; S.besiegt += L.kills; S.lauf = null;
    L.abgerechnet = k || -1;
    return k;
  }

  // ═════════════════════ Rechen-Bot fürs Gleichgewicht (nur für Tests) ═════════════════════
  var GEW = {
    klug: function (id, S, L, W) {
      var w = L.welle;
      switch (id) {
        case 'schaden': return 1;
        case 'tempo': return 1.4;
        case 'weite': return (w >= 11 && W.weite < 56) ? 5 : (W.weite < 52 ? 0.5 : 0.2);
        case 'krit': return 1.3;
        case 'multi': return 1.3;
        case 'panzer': return 0.85;
        case 'repar': return 0.9;
        case 'abwehr': return 0.8;
        case 'schild': return 0.6;
        case 'stoss': return 0.35;
        case 'beute': return w < 30 ? 1.6 : 0.4;
        case 'bonus': return w < 30 ? 1 : 0.3;
        case 'zins': return w < 25 ? 1.3 : 0.2;
        case 'fund': return 0.4;
      }
      return 0;
    },
    einfach: function (id) { return id === 'schaden' || id === 'panzer' ? 1 : 0; },
    angriff: function (id) { return id === 'schaden' || id === 'tempo' ? 1 : 0; }
  };
  function botKauf(S, L, strat) {
    var W = werte(S, L), best = null, bs = Infinity, bc = 0, i, d, s, c;
    if (strat === 'zufall') {
      var opt = [];
      for (i = 0; i < UP.length; i++) { d = UP[i]; s = L.stufen[d.id] || 0; if (s < d.max && istFrei(S, d) && L.energie >= kosten(d, s)) opt.push(d); }
      if (opt.length && L.rng() < 0.6) { kaufen(S, L, opt[Math.floor(L.rng() * opt.length)].id, 1); return true; }
      return false;
    }
    for (i = 0; i < UP.length; i++) {
      d = UP[i]; s = L.stufen[d.id] || 0;
      if (s >= d.max || !istFrei(S, d)) continue;
      var g = GEW[strat](d.id, S, L, W); if (g <= 0) continue;
      c = kosten(d, s);
      if (c / g < bs) { bs = c / g; best = d; bc = c; }
    }
    if (best && L.energie >= bc) { kaufen(S, L, best.id, 1); return true; }
    return false;
  }
  var WGEW = { w_schaden: 1, w_panzer: 0.9, w_beute: 1, w_kristall: 0.9, w_start: 0.4, w_tempo: 0.8, w_repar: 0.7,
    f_krit: 3, f_multi: 2.5, f_schild: 2.5, f_stoss: 1.2, f_schock: 1.5, f_zins: 3, f_fund: 1.5, f_sprung: 2, f_drohne: 1.4 };
  function botWerft(S, nurSchaden) {
    for (var runde = 0; runde < 500; runde++) {
      var best = null, bs = Infinity, bc = 0;
      for (var i = 0; i < WERFT.length; i++) {
        var d = WERFT[i], s = S.werft[d.id] || 0;
        if (s >= d.max) continue;
        var g = nurSchaden ? (d.id === 'w_schaden' || d.id === 'w_panzer' ? 1 : 0) : WGEW[d.id];
        if (!g) continue;
        var c = kosten(d, s);
        if (c / g < bs) { bs = c / g; best = d; bc = c; }
      }
      if (!best || S.kristalle < bc) return;
      werftKaufen(S, best.id, null);
    }
  }
  /** Viele Runden am Stück durchrechnen (ohne Bild): wie weit kommt man, wie lange dauert es? */
  function simKarriere(o) {
    o = o || {};
    var S = neuS(), aus = [], summe = 0, strat = o.strat || 'klug';
    sichereAuftraege(S);
    for (var r = 0; r < (o.runden || 20); r++) {
      var start = (o.sprung !== false && S.werft.f_sprung) ? Math.min(S.einst.sprung, sprungMax(S)) : 1;
      var L = neuerLauf(S, start, 1000 + r * 7919);
      // „Bereit?“-Pause wie im echten Spiel: erst in Ruhe einkaufen, dann geht's los
      for (var nb = 0, fehl = 0; nb < 5000 && fehl < 40; nb++) { if (botKauf(S, L, strat)) fehl = 0; else fehl++; }
      L.laeuft = true;
      var t = 0, dt = 0.05, kt = 0, maxT = o.maxZeit || 7200, ev = [];
      while (!L.tot && t < maxT) {
        schritt(S, L, dt, ev); ev.length = 0; t += dt; kt -= dt;
        if (kt <= 0) {
          kt = 0.5;
          var n = 0; while (n++ < 60 && botKauf(S, L, strat)) {}
          if (S.werft.f_schock && L.hp < 0.5 * werte(S, L).hpMax) schock(S, L, null);
          if (L.komet && L.rng() < 0.03) fangeKomet(S, L, null);
        }
      }
      var k = laufEnde(S, L), auftr = 0;
      for (var i = 0; i < 3; i++) if (S.auftr.liste[i].fertig) { auftr += abholen(S, i); i = -1; }
      summe += t;
      aus.push({ r: r + 1, start: start, welle: L.welle, min: Math.round(t / 6) / 10, summeMin: Math.round(summe / 60), krist: k, auftr: auftr, kges: S.gesamtKristalle, stufen: JSON.stringify(L.stufen) });
      botWerft(S, o.werftNurSchaden);
    }
    aus.werft = JSON.stringify(S.werft);
    return aus;
  }

  // ═════════════════════ Aussehen ═════════════════════
  var CSS = [
    '.st{position:absolute;inset:0;display:flex;flex-direction:column;background:#070b1d;color:#eef2ff;font:16px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}',
    '.st *{box-sizing:border-box}',
    '.st button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;margin:0}',
    '.st button:disabled{cursor:default}',
    '.st-kopf{display:flex;align-items:center;gap:6px;padding:6px 8px;background:#0d1433;border-bottom:1px solid #222d63;flex:0 0 auto}',
    '.st-k{min-height:44px;padding:0 11px;border-radius:12px;border:1px solid #34428a;background:#18224f;font-weight:700;font-size:15px;white-space:nowrap;flex:0 0 auto}',
    '.st-k:active{transform:scale(.97)}',
    '.st-k:disabled{opacity:.45}',
    '.st-welle{flex:1;min-width:0;text-align:center;line-height:1.15}',
    '.st-welle b{display:block;font-size:19px;white-space:nowrap}',
    '.st-welle span{display:block;font-size:12.5px;color:#9aa6d8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.st-werte{display:flex;align-items:center;gap:6px;padding:6px 8px;flex:0 0 auto;background:#0b1130}',
    '.st-hp{position:relative;flex:1;min-width:80px;height:30px;border-radius:15px;background:#2a1530;overflow:hidden;border:1px solid #4a2a55}',
    '.st-hp i{position:absolute;left:0;top:0;bottom:0;width:100%;background:linear-gradient(90deg,#2fd27a,#7ef0a8)}',
    '.st-hp.st-gelb i.st-hb{background:linear-gradient(90deg,#e0b020,#ffd84d)}',
    '.st-hp.st-rot i.st-hb{background:linear-gradient(90deg,#d8344a,#ff6a7a)}',
    '.st-hp i.st-sb{background:rgba(90,170,255,.6);width:0}',
    '.st-hp span{position:relative;display:block;text-align:center;font-weight:800;font-size:14.5px;line-height:28px;text-shadow:0 1px 2px #000;white-space:nowrap}',
    '.st-geld{padding:0 10px;height:30px;border-radius:15px;background:#18224f;border:1px solid #34428a;display:flex;align-items:center;gap:4px;font-size:15px;white-space:nowrap;flex:0 0 auto}',
    '.st-geld b{font-weight:800}',
    '.st-kr b{color:#8ff3ff}',
    '.st-haupt{flex:1;min-height:0;display:flex;flex-direction:column}',
    '.st-feld{position:relative;flex:1 1 auto;min-height:170px;overflow:hidden;touch-action:none}',
    '.st-feld canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block}',
    '.st-laden{flex:0 0 auto;height:clamp(220px,42%,370px);display:flex;flex-direction:column;background:#0d1433;border-top:1px solid #222d63}',
    '.st-quer .st-haupt{flex-direction:row}',
    '.st-quer .st-laden{height:auto;width:clamp(360px,44%,460px);border-top:0;border-left:1px solid #222d63}',
    '.st-tabs{display:flex;gap:5px;padding:7px 8px 6px;flex:0 0 auto}',
    '.st-tab{flex:1;min-width:0;min-height:50px;border-radius:12px;border:2px solid transparent;background:#18224f;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;line-height:1.1;position:relative;padding:2px}',
    '.st-tab b{font-size:19px;font-weight:400}',
    '.st-tab span{font-weight:800;font-size:13.5px;white-space:nowrap}',
    '.st-tab:not(.st-an){opacity:.72}',
    '.st-ta.st-an{border-color:#ff6b6b;background:#3a1730}',
    '.st-ts.st-an{border-color:#4dabff;background:#14285a}',
    '.st-te.st-an{border-color:#ffc940;background:#3a2e12}',
    '.st-tq.st-an{border-color:#c58cff;background:#2c1a4a}',
    '.st-punkt{position:absolute;top:-5px;right:-3px;min-width:22px;height:22px;border-radius:11px;background:#ff4b6b;color:#fff;font-weight:800;font-size:13px;line-height:22px;padding:0 6px;box-shadow:0 0 0 2px #0d1433}',
    '.st-liste{flex:1;min-height:0;overflow-y:auto;padding:2px 8px 10px;display:flex;flex-direction:column;gap:6px;overscroll-behavior:contain}',
    '.st-up{display:flex;align-items:center;gap:9px;width:100%;min-height:62px;padding:8px 9px;border-radius:14px;border:1px solid #2f3c7e;background:#151e48;text-align:left;flex:0 0 auto}',
    '.st-up:active{transform:scale(.985)}',
    '.st-sym{font-size:25px;width:34px;text-align:center;flex:0 0 auto}',
    '.st-ut{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}',
    '.st-ut b{font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.st-ut small{font-weight:600;color:#9aa6d8;font-size:13px;margin-left:5px}',
    '.st-uw{font-size:14.5px;color:#cfd7ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.st-uw em{font-style:normal;color:#7ef0a8;font-weight:800}',
    '.st-ux{font-size:12.5px;color:#8f9bcc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.st-preis{position:relative;flex:0 0 auto;min-width:84px;max-width:44%;height:44px;padding:0 8px;border-radius:11px;background:#2a3363;overflow:hidden;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;white-space:nowrap}',
    '.st-fill{position:absolute;left:0;top:0;bottom:0;width:0;background:rgba(255,255,255,.13)}',
    '.st-preis span{position:relative}',
    '.st-up.st-kann .st-preis{background:linear-gradient(180deg,#3ad07a,#22a35a);color:#fff;box-shadow:0 2px 0 #157a40}',
    '.st-up.st-kann.st-kr .st-preis{background:linear-gradient(180deg,#38c8e8,#1d93b8);box-shadow:0 2px 0 #12607a}',
    '.st-up.st-max .st-preis{background:#16314a;color:#7ef0a8}',
    '.st-up.st-zu{opacity:.6;border-style:dashed}',
    '.st-up.st-blink{animation:st-blink .35s}',
    '@keyframes st-blink{0%{background:#2f6a52}100%{background:#151e48}}',
    '.st-q{display:block;width:100%;padding:10px 12px;border-radius:14px;border:1px solid #3b2d6a;background:#1a1740;text-align:left;flex:0 0 auto}',
    '.st-q b{display:block;font-size:16px;margin-bottom:6px}',
    '.st-qbar{position:relative;height:22px;border-radius:11px;background:#2a2560;overflow:hidden}',
    '.st-qbar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#8a5cff,#c58cff)}',
    '.st-qbar span{position:relative;display:block;text-align:center;font-size:13.5px;font-weight:700;line-height:22px}',
    '.st-qlohn{margin-top:6px;font-size:14px;color:#cfd7ff}',
    '.st-q.st-fertig{border-color:#3fd07a;background:#14322a}',
    '.st-q.st-fertig .st-qlohn{display:block;width:100%;min-height:46px;border-radius:12px;background:linear-gradient(180deg,#3ad07a,#22a35a);box-shadow:0 2px 0 #157a40;color:#fff;font-weight:800;font-size:16.5px;text-align:center;line-height:46px}',
    '.st-qinfo{font-size:13.5px;color:#9aa6d8;padding:2px 4px 4px;line-height:1.4}',
    '.st-ov{position:absolute;inset:0;z-index:20;background:rgba(4,7,20,.82);display:flex;align-items:center;justify-content:center;padding:12px}',
    '.st-ov[hidden]{display:none}',
    '.st-box{width:100%;max-width:540px;max-height:100%;overflow-y:auto;background:#121a44;border:1px solid #34428a;border-radius:18px;padding:18px 18px 16px;box-shadow:0 10px 40px rgba(0,0,0,.5)}',
    '.st-box h2{margin:0 0 10px;font-size:22px;line-height:1.25}',
    '.st-box h3{margin:14px 0 6px;font-size:17px;color:#bcd0ff}',
    '.st-box p{margin:0 0 10px;font-size:16px;line-height:1.45;color:#dfe5ff}',
    '.st-box ul{margin:0 0 10px;padding-left:20px}',
    '.st-box li{margin:0 0 7px;font-size:16px;line-height:1.4;color:#dfe5ff}',
    '.st .st-gross{display:block;width:100%;min-height:54px;border-radius:14px;border:0;background:linear-gradient(180deg,#3ad07a,#22a35a);box-shadow:0 3px 0 #157a40;color:#fff;font-weight:800;font-size:18px;margin-top:10px;padding:0 12px}',
    '.st .st-zweit{display:block;width:100%;min-height:50px;border-radius:14px;border:1px solid #3a4890;background:#1b2552;font-weight:700;font-size:16.5px;margin-top:8px;padding:0 12px}',
    '.st-chips{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 6px}',
    '.st-chip{min-height:44px;padding:0 14px;border-radius:22px;border:1px solid #3a4890;background:#1b2552;font-weight:700;font-size:15.5px}',
    '.st-chip.st-an{background:#2b6be0;border-color:#5b95ff}',
    '.st-zeile{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid #26326e;font-size:16px}',
    '.st-zeile .st-chip{flex:0 0 auto}',
    '.st-klein{font-size:14px;color:#9aa6d8}',
    '.st-banner{position:absolute;left:50%;top:10px;transform:translateX(-50%);padding:8px 16px;border-radius:14px;background:rgba(16,24,64,.9);border:1px solid #3a4a9a;font-weight:800;font-size:16px;opacity:0;transition:opacity .3s;pointer-events:none;white-space:nowrap;max-width:94%;overflow:hidden;text-overflow:ellipsis;z-index:5}',
    '.st-banner.st-zeig{opacity:1}',
    '.st-funk{position:absolute;left:8px;right:8px;bottom:8px;display:flex;gap:8px;align-items:center;padding:8px 8px 8px 12px;border-radius:14px;background:rgba(14,40,30,.94);border:1px solid #3fae6a;font-size:15px;line-height:1.35;z-index:6}',
    '.st-funk[hidden]{display:none}',
    '.st-funk span{flex:1}',
    '.st-funk button{flex:0 0 auto;width:42px;height:42px;border-radius:12px;border:1px solid #3fae6a;background:#163a2a;font-size:17px}',
    '.st-mitschock .st-funk{right:92px}',
    '.st-schock{position:absolute;right:10px;bottom:10px;width:74px;height:74px;border-radius:50%;border:2px solid #ff9b5c;background:radial-gradient(#5a2a1a,#2a120c);display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800;font-size:13px;z-index:6;line-height:1.05}',
    '.st-schock[hidden]{display:none}',
    '.st-schock b{font-size:26px;font-weight:400}',
    '.st-schock.st-lade{opacity:.55;border-color:#6a4a3a}',
    '.st-mitte{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(88%,360px);text-align:center;padding:16px;border-radius:18px;background:rgba(12,18,50,.92);border:1px solid #3a4a9a;z-index:7;max-height:96%;overflow-y:auto}',
    '.st-mitte[hidden]{display:none}',
    '.st-mitte h3{margin:0 0 6px;font-size:20px}',
    '.st-mitte p{margin:0 0 4px;font-size:15.5px;line-height:1.4;color:#dfe5ff}',
    '.st-mitte .st-gross{margin-top:10px}',
    '.st-werft{position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;background:#0a1030}',
    '.st-werft[hidden]{display:none}',
    '.st-wkopf{display:flex;align-items:center;gap:10px;padding:10px 12px;background:#0d1433;border-bottom:1px solid #222d63;flex:0 0 auto}',
    '.st-wkopf div{flex:1;min-width:0}',
    '.st-wkopf b{display:block;font-size:19px}',
    '.st-wkopf span{display:block;font-size:13.5px;color:#9aa6d8}',
    '.st-wfuss{flex:0 0 auto;padding:6px 10px 10px;background:#0d1433;border-top:1px solid #222d63}',
    '.st-wfuss .st-gross{margin-top:4px}',
    '.st-wfuss .st-klein{margin:2px 2px 0}',
    '.st-wliste{max-width:720px;width:100%;margin:0 auto}',
    '.st-wliste .st-uw{white-space:normal;line-height:1.3}',
    '.st-werft .st-tabs{max-width:720px;width:100%;margin:0 auto}',
    '@media (max-height:540px){.st-k{min-height:38px}.st-kopf{padding:4px 8px}.st-werte{padding:4px 8px}.st-hp,.st-geld{height:28px}.st-hp span{line-height:26px}.st-tab{min-height:42px}.st-tab b{font-size:16px}.st-up{min-height:54px;padding:5px 8px}.st-preis{height:40px}.st-welle span{display:none}}',
    '@media (max-width:380px){.st-k{padding:0 8px;font-size:14px}.st-welle b{font-size:17px}.st-geld{padding:0 7px;font-size:14px}.st-tab span{font-size:12.5px}.st-ux{display:none}}'
  ].join('\n');
  function stil() {
    if (document.getElementById('st-stil')) return;
    var s = document.createElement('style'); s.id = 'st-stil'; s.textContent = CSS;
    document.head.appendChild(s);
  }
  var HTML =
    '<div class="st-kopf">' +
      '<button type="button" class="st-k" data-a="mehr">☰ Más</button>' +
      '<div class="st-welle"><b data-r="welle">Guardia Estelar</b><span data-r="sektor"></span></div>' +
      '<button type="button" class="st-k" data-a="pause" data-r="pauseK">⏸ Pausa</button>' +
      '<button type="button" class="st-k" data-a="tempo" data-r="tempoK" title="Velocidad: 1×, 2× o 3× más rápido">⏩ 1×</button>' +
    '</div>' +
    '<div class="st-werte">' +
      '<div class="st-hp" data-r="hp" title="Vida de la estación (azul = escudo)"><i class="st-hb" data-r="hpBalken"></i><i class="st-sb" data-r="schildBalken"></i><span data-r="hpText">❤</span></div>' +
      '<div class="st-geld" title="Energía: con ella compras mejoras abajo">⚡ <b data-r="energie">0</b></div>' +
      '<div class="st-geld st-kr" title="Cristales de esta ronda: son tuyos para siempre y al final van al Astillero">💎 <b data-r="kristalle">0</b></div>' +
    '</div>' +
    '<div class="st-haupt">' +
      '<div class="st-feld" data-r="feld"><canvas data-r="cv"></canvas>' +
        '<div class="st-banner" data-r="banner"></div>' +
        '<div class="st-funk" data-r="funk" hidden><span data-r="funkText"></span><button type="button" data-a="funkZu" aria-label="Cerrar consejo">✕</button></div>' +
        '<button type="button" class="st-schock" data-a="schock" data-r="schockK" hidden title="Onda expansiva: lanza a todos los enemigos hacia atrás"><b>🌀</b><span data-r="schockText">Onda</span></button>' +
        '<div class="st-mitte" data-r="mitte" hidden></div>' +
      '</div>' +
      '<div class="st-laden">' +
        '<div class="st-tabs">' +
          '<button type="button" class="st-tab st-ta" data-a="tab" data-w="a"><b>⚔️</b><span>Ataque</span></button>' +
          '<button type="button" class="st-tab st-ts" data-a="tab" data-w="s"><b>🛡️</b><span>Defensa</span></button>' +
          '<button type="button" class="st-tab st-te" data-a="tab" data-w="e"><b>💰</b><span>Ganancia</span></button>' +
          '<button type="button" class="st-tab st-tq" data-a="tab" data-w="q"><b>📜</b><span>Misiones</span><i class="st-punkt" data-r="qPunkt" hidden></i></button>' +
        '</div>' +
        '<div class="st-liste" data-r="liste"></div>' +
      '</div>' +
    '</div>' +
    '<div class="st-ov" data-r="ov" hidden></div>' +
    '<div class="st-werft" data-r="werft" hidden></div>';

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function formSvg(typ, gr) {
    var T = TYP[typ], n = { q: 4, p: 3, b: 5, s: 4, t: 6, boss: 8 }[typ], rot = { q: Math.PI / 4, p: 0, b: -Math.PI / 2, s: 0, t: 0, boss: Math.PI / 8 }[typ], pts = [];
    for (var i = 0; i < n; i++) { var a = rot + i * 2 * Math.PI / n; pts.push((Math.cos(a) * 8).toFixed(1) + ',' + (Math.sin(a) * 8).toFixed(1)); }
    return '<svg viewBox="-11 -11 22 22" width="' + (gr || 26) + '" height="' + (gr || 26) + '" style="vertical-align:middle"><polygon points="' + pts.join(' ') + '" fill="none" stroke="' + T.farbe + '" stroke-width="2"/></svg>';
  }

  // ═════════════════════ Das Spiel auf dem Bildschirm ═════════════════════
  function start(container, op) {
    var opts = op || {}, dead = false;
    var S = laden(), L = null, ev = [];
    sichereAuftraege(S);
    stil();
    var wurzel = document.createElement('div');
    wurzel.className = 'st';
    wurzel.innerHTML = HTML;
    container.appendChild(wurzel);
    var R = {};
    [].forEach.call(wurzel.querySelectorAll('[data-r]'), function (e) { R[e.getAttribute('data-r')] = e; });
    var cv = R.cv, ctx = cv.getContext('2d'), dpr = 1, cw = 0, ch = 0, bg = null, bgHue = -1;
    var tab = 'a', karten = [], wtab = 'a', uiT = 0, last = 0, raf = 0, uhr = 0, speicherT = 0;
    var teile = [], texte = [], ringe = [], bannerT = 0, funkT = 0, blitz = 0, winkelAnz = -Math.PI / 2, totT = 0, ovArt = '', bestaetigen = '';
    var rbo = null;

    function laden() {
      try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.v === 1) return ergaenze(d); } catch (e) {}
      return neuS();
    }
    function speichern() {
      try {
        S.lauf = L && !L.tot ? laufDaten(L) : null;
        var kopie = {}; for (var k in S) if (k !== '_wv') kopie[k] = S[k];
        localStorage.setItem(KEY, JSON.stringify(kopie));
      } catch (e) {}
      speicherT = 0;
    }
    function speichernBald() { speicherT = 1.5; }

    // ── Töne (leise, abschaltbar) ──
    var ac = null, tonZ = {};
    function ton(art) {
      if (!S.einst.ton || dead) return;
      var jetzt = Date.now(), min = { boom: 70, au: 260, kauf: 60 }[art] || 0;
      if (tonZ[art] && jetzt - tonZ[art] < min) return;
      tonZ[art] = jetzt;
      try {
        if (!ac) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); }
        if (ac.state === 'suspended') ac.resume();
        var t = ac.currentTime;
        var osc = function (typ, f0, f1, dauer, vol, ab) {
          var o = ac.createOscillator(), g = ac.createGain();
          o.type = typ; o.frequency.setValueAtTime(f0, t + ab);
          if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + ab + dauer);
          g.gain.setValueAtTime(0.0001, t + ab);
          g.gain.exponentialRampToValueAtTime(vol, t + ab + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t + ab + dauer);
          o.connect(g); g.connect(ac.destination); o.start(t + ab); o.stop(t + ab + dauer + 0.03);
        };
        if (art === 'boom') osc('triangle', 190, 50, 0.16, 0.05, 0);
        else if (art === 'au') osc('sawtooth', 120, 60, 0.14, 0.035, 0);
        else if (art === 'kauf') { osc('sine', 660, 0, 0.08, 0.07, 0); osc('sine', 990, 0, 0.12, 0.06, 0.06); }
        else if (art === 'welle') { osc('sine', 523, 0, 0.15, 0.06, 0); osc('sine', 659, 0, 0.15, 0.06, 0.09); osc('sine', 784, 0, 0.2, 0.06, 0.18); }
        else if (art === 'alarm') { osc('square', 220, 0, 0.18, 0.03, 0); osc('square', 220, 0, 0.18, 0.03, 0.32); }
        else if (art === 'sieg') { osc('sine', 523, 0, 0.15, 0.07, 0); osc('sine', 659, 0, 0.15, 0.07, 0.1); osc('sine', 784, 0, 0.15, 0.07, 0.2); osc('sine', 1046, 0, 0.3, 0.07, 0.3); }
        else if (art === 'tot') osc('sawtooth', 300, 40, 1.2, 0.07, 0);
        else if (art === 'schock') osc('sine', 140, 40, 0.5, 0.12, 0);
        else if (art === 'komet') { osc('sine', 1200, 0, 0.1, 0.05, 0); osc('sine', 1500, 0, 0.14, 0.05, 0.08); }
      } catch (e) {}
    }

    // ── Hilfen ──
    function setT(el, t) { if (el.textContent !== t) el.textContent = t; }
    function banner(t, dauer) { R.banner.textContent = t; R.banner.classList.add('st-zeig'); bannerT = dauer || 2.4; }
    function funk(t) { R.funkText.textContent = '📻 ' + t; R.funk.hidden = false; funkT = 10; }
    function W0() { return L ? werte(S, L) : rechne({}, S.werft); }
    function welleJetzt() { return L ? L.welle : 1; }

    // ── Runden ──
    function wochenende() { var d = new Date().getDay(); return d === 0 || d === 6; }
    function neueRunde(startW) {
      if (L && !L.tot) speichern();
      var sw = Math.min(startW || 1, S.werft.f_sprung ? sprungMax(S) : 1);
      L = neuerLauf(S, sw);
      L.wBonus = wochenende() ? 1.5 : 1;
      teile = []; texte = []; ringe = []; totT = 0; blitz = 0;
      schliesseOv(); schliesseWerft();
      if (L.energie >= 5) { L.laeuft = false; zeigeMitte(); }
      else { L.laeuft = true; R.mitte.hidden = true; }
      if (L.wBonus > 1) banner('🎉 Fin de semana: ¡50 % más cristales!', 3.5);
      speichern(); baueKarten(); ui();
    }
    function weiter() {
      if (!L || L.tot) return;
      L.laeuft = true; L.pause = false; last = 0;
      R.mitte.hidden = true; ui();
    }
    function pausiere() {
      if (!L || L.tot || !L.laeuft || L.pause) return;
      L.pause = true; speichern(); zeigeMitte(); ui();
    }
    function zeigeMitte() {
      var m = R.mitte, h = '';
      if (!L || L.tot) {
        h = '<h3>🚀 Guardia Estelar</h3>' + (S.rekord ? '<p>Tu récord: oleada ' + S.rekord + '</p>' : '<p>¡Defiende la estación todo lo que puedas!</p>') +
          '<button type="button" class="st-gross" data-a="neu">▶ Empezar nueva ronda</button>' +
          (S.runden ? '<button type="button" class="st-zweit" data-a="werft">🛠️ Astillero · 💎 ' + fmt(S.kristalle) + '</button>' : '');
      } else if (L.pause) {
        h = '<h3>⏸ Pausa</h3><p>Puedes comprar con calma aquí abajo.</p><button type="button" class="st-gross" data-a="weiter">▶ Continuar</button>';
      } else if (!L.laeuft) {
        if (L.fortsetzen) h = '<h3>Tu ronda te espera</h3><p>Sigues en la oleada ' + L.welle + '.</p><button type="button" class="st-gross" data-a="weiter">▶ Seguir jugando</button>';
        else h = '<h3>¿Todo listo?</h3><p>Tienes ⚡ ' + fmt(L.energie) + ' para empezar. Primero compra algo abajo – y luego:</p>' +
          '<button type="button" class="st-gross" data-a="weiter">▶ Adelante' + (L.welle > 1 ? ' (oleada ' + L.welle + ')' : '') + '</button>' +
          (L.energie >= 20 ? '<button type="button" class="st-zweit" data-a="verteilen" title="El taller compra por ti mejoras adecuadas – una mezcla inteligente de ataque, defensa y ganancia.">🤖 Compra automática</button>' : '');
      } else { m.hidden = true; return; }
      m.innerHTML = h; m.hidden = false;
    }

    // ── Laden-Liste (Werkstätten + Aufträge) ──
    function baueKarten() {
      var h = '';
      karten = [];
      [].forEach.call(wurzel.querySelectorAll('.st-laden .st-tab'), function (b) { b.classList.toggle('st-an', b.getAttribute('data-w') === tab); });
      if (tab === 'q') {
        h = '<div class="st-qinfo">Misiones extra – cada una da 💎 cristales. Al completar una, llega otra nueva.</div>';
        S.auftr.liste.forEach(function (q, i) {
          h += '<button type="button" class="st-q" data-a="abholen" data-i="' + i + '"><b></b><div class="st-qbar"><i></i><span></span></div><div class="st-qlohn"></div></button>';
        });
        R.liste.innerHTML = h;
        karten = [].slice.call(R.liste.querySelectorAll('.st-q'));
        karten.forEach(function (el) { el._sig = ''; });
        aktualisiereKarten();
        return;
      }
      var defs = UP.filter(function (d) { return d.w === tab; });
      defs.sort(function (a, b) { return (istFrei(S, a) ? 0 : 1) - (istFrei(S, b) ? 0 : 1); });
      defs.forEach(function (d) {
        h += '<button type="button" class="st-up" data-a="kauf" data-id="' + d.id + '"><span class="st-sym">' + d.sym + '</span>' +
          '<span class="st-ut"><b>' + esc(d.name) + '<small></small></b><span class="st-uw"></span><span class="st-ux">' + esc(d.text) + '</span></span>' +
          '<span class="st-preis"><i class="st-fill"></i><span></span></span></button>';
      });
      R.liste.innerHTML = h;
      karten = [].slice.call(R.liste.querySelectorAll('.st-up'));
      karten.forEach(function (el) { el._sig = ''; el._d = UPI[el.getAttribute('data-id')]; el._small = el.querySelector('small'); el._uw = el.querySelector('.st-uw'); el._fill = el.querySelector('.st-fill'); el._preis = el.querySelector('.st-preis span'); });
      aktualisiereKarten();
    }
    function mengeKosten(d, s, en) {
      var m = S.einst.menge, n = 0, sum = 0, c;
      var bis = m === 1 ? 1 : m === 10 ? 10 : 1e6;
      while (n < bis && s + n < d.max) {
        c = kosten(d, s + n);
        if (m === 0 && sum + c > en && n > 0) break;
        if (m === 0 && n > 2000) break;
        sum += c; n++;
      }
      return { n: n, sum: sum };
    }
    function aktualisiereKarten() {
      if (tab === 'q') {
        karten.forEach(function (el, i) {
          var q = S.auftr.liste[i]; if (!q) return;
          var sig = q.art + q.ziel + '|' + q.stand + '|' + q.fertig;
          if (el._sig === sig) return; el._sig = sig;
          el.classList.toggle('st-fertig', q.fertig);
          el.querySelector('b').textContent = (q.fertig ? '✅ ' : '📜 ') + auftragText(q);
          el.querySelector('.st-qbar i').style.width = Math.min(100, q.stand / q.ziel * 100) + '%';
          el.querySelector('.st-qbar span').textContent = fmt(q.stand) + ' / ' + fmt(q.ziel);
          el.querySelector('.st-qlohn').textContent = q.fertig ? '✓ Recoger: 💎 ' + fmt(q.lohn) : 'Premio: 💎 ' + fmt(q.lohn);
        });
        return;
      }
      var W = W0(), w = welleJetzt(), st = L ? L.stufen : {}, en = L && !L.tot ? L.energie : 0;
      karten.forEach(function (el) {
        var d = el._d, s = st[d.id] || 0, fr = istFrei(S, d), istMax = s >= d.max, cls, uw, preis, small, fill = 0;
        if (!fr) { cls = 'st-zu'; small = '🔒'; uw = 'En el 🛠️ Astillero'; preis = '💎 Astillero'; }
        else if (istMax) { cls = 'st-max'; small = 'Nivel ' + s; uw = d.zeig(W, w, st); preis = '✓ Al máximo'; }
        else {
          var mk = mengeKosten(d, s, en), nach = {}, k;
          for (k in st) nach[k] = st[k];
          nach[d.id] = s + Math.max(1, mk.n);
          var W2 = rechne(nach, S.werft);
          small = 'Nivel ' + s;
          uw = esc(d.zeig(W, w, st)) + ' → <em>' + esc(d.zeig(W2, w, nach)) + '</em>';
          var kann = L && !L.tot && en >= mk.sum;
          cls = kann ? 'st-kann' : 'st-nicht';
          preis = (mk.n > 1 ? mk.n + '× ' : '') + '⚡ ' + fmt(mk.sum);
          fill = kann ? 0 : Math.min(100, en / mk.sum * 100);
        }
        var sig = cls + '|' + small + '|' + uw + '|' + preis + '|' + Math.round(fill / 4);
        if (el._sig === sig) return;
        el._sig = sig;
        el.className = 'st-up ' + cls;
        setT(el._small, small);
        if (el._uw.innerHTML !== uw) el._uw.innerHTML = uw;
        setT(el._preis, preis);
        el._fill.style.width = fill + '%';
      });
    }
    function kaufKlick(el) {
      var d = UPI[el.getAttribute('data-id')];
      if (!d) return;
      if (!istFrei(S, d)) { banner('🔒 Esto se desbloquea en el 🛠️ Astillero con 💎'); return; }
      if (!L || L.tot) { banner('Primero empieza una ronda ▶'); return; }
      var s = L.stufen[d.id] || 0;
      if (s >= d.max) { banner('✓ ' + d.name + ' ya está al máximo'); return; }
      var m = S.einst.menge, n = kaufen(S, L, d.id, m === 0 ? 1e6 : m, ev);
      if (!n) { banner('Aún no tienes suficiente ⚡ – te faltan ' + fmt(kosten(d, s) - L.energie)); return; }
      ton('kauf');
      el.classList.remove('st-blink'); void el.offsetWidth; el.classList.add('st-blink');
      if (!L.laeuft && !L.fortsetzen && !L.pause) zeigeMitte();
      verarbeiteEv(); speichernBald(); aktualisiereKarten(); ui();
    }

    // ── Overlays ──
    function oeffneOv(art, html) { ovArt = art; R.ov.innerHTML = '<div class="st-box">' + html + '</div>'; R.ov.hidden = false; }
    function schliesseOv() {
      var war = ovArt; ovArt = ''; R.ov.hidden = true; R.ov.innerHTML = ''; bestaetigen = '';
      if (war === 'willkommen') { S.willkommen = true; speichern(); if (!L) neueRunde(1); }
      if (war === 'ende' || war === 'mehr') zeigeMitte();
    }
    function zeigeWillkommen() {
      oeffneOv('willkommen', '<h2>🚀 ¡Bienvenidos a la Guardia Estelar!</h2><ul>' +
        '<li>En el centro está tu <b>estación</b>. Gira sola y dispara desde la punta.</li>' +
        '<li>Cada enemigo vencido te da <b>⚡ energía</b>. Con ella compras mejoras abajo: ⚔️ Ataque, 🛡️ Defensa o 💰 Ganancia.</li>' +
        '<li>Tarde o temprano son demasiados – y la estación cae. No pasa nada: recibes <b>💎 cristales</b>. Son tuyos para siempre y en el 🛠️ Astillero te hacen cada vez más fuerte.</li>' +
        '<li>📜 Las misiones dan cristales extra. Si pasa un <b>☄️ cometa dorado</b>: ¡tócalo!</li>' +
        '<li>Comprar con cabeza te lleva más lejos y más rápido. El 📻 operador de radio te da un consejo de vez en cuando.</li></ul>' +
        '<button type="button" class="st-gross" data-a="ovzu">▶ ¡Vamos!</button>');
    }
    function zeigeHilfe() {
      var g = '';
      ['q', 'p', 'b', 's', 't', 'boss'].forEach(function (k) {
        var t = { q: 'nada especial', p: 'veloces, vuelan en zigzag', b: 'grandes y lentos, aguantan mucho', s: 'guardan distancia y disparan – 📡 Alcance ayuda', t: 'se parten en dos flechas', boss: 'cada 10 oleadas, traen 💎 cristales' }[k];
        g += '<li>' + formSvg(k) + ' <b>' + TYP[k].name + '</b> – ' + t + (TYP[k].ab > 1 && k !== 'boss' ? ' <span class="st-klein">(desde la oleada ' + TYP[k].ab + ')</span>' : '') + '</li>';
      });
      oeffneOv('hilfe', '<h2>❓ Cómo se juega Guardia Estelar</h2>' +
        '<p>La estación dispara sola. Tú solo decides en qué gastas tu <b>⚡ energía</b>:</p><ul>' +
        '<li><b>⚔️ Ataque</b> – daño, cadencia, alcance …</li><li><b>🛡️ Defensa</b> – blindaje, reparación, resistencia …</li>' +
        '<li><b>💰 Ganancia</b> – más energía. Si la compras pronto, luego rinde el doble.</li></ul>' +
        '<p>Cuando cae la estación, recibes <b>💎 cristales</b>. En el <b>🛠️ Astillero</b> te hacen más fuerte para siempre y desbloquean cosas nuevas – así llegas más lejos cada vez.</p>' +
        '<h3>Extras</h3><ul><li>📜 <b>Misiones</b>: tareas extra con premio de 💎.</li><li>☄️ <b>Cometa dorado</b>: ¡tócalo mientras cruza la pantalla!</li>' +
        '<li>⚡ <b>Tormenta de energía</b>: algunas oleadas dan el doble de energía.</li><li>🎉 <b>Fin de semana</b>: 50 % más cristales.</li>' +
        '<li>⏩ Arriba a la derecha puedes hacer que el juego vaya <b>2× o 3× más rápido</b>.</li></ul>' +
        '<h3>Los enemigos</h3><ul>' + g + '</ul>' +
        '<button type="button" class="st-gross" data-a="ovzu">✓ Entendido</button>');
    }
    function zeigeMehr() {
      var e = S.einst;
      function chip(a, wert, akt, text) { return '<button type="button" class="st-chip' + (akt ? ' st-an' : '') + '" data-a="' + a + '" data-v="' + wert + '">' + text + '</button>'; }
      var laeuft = L && !L.tot;
      oeffneOv('mehr', '<h2>☰ Más</h2>' +
        '<div class="st-klein">Velocidad del juego</div><div class="st-chips">' + chip('setTempo', 1, e.tempo === 1, '1× normal') + chip('setTempo', 2, e.tempo === 2, '2× más rápido') + chip('setTempo', 3, e.tempo === 3, '3× rapidísimo') + '</div>' +
        '<div class="st-klein">Comprar por toque</div><div class="st-chips">' + chip('setMenge', 1, e.menge === 1, '1 nivel') + chip('setMenge', 10, e.menge === 10, '10 niveles') + chip('setMenge', 0, e.menge === 0, 'Lo máximo') + '</div>' +
        '<div class="st-zeile"><span>📻 Consejos por radio</span>' + chip('setTipps', e.tipps ? 0 : 1, e.tipps, e.tipps ? '✓ Sí' : 'No') + '</div>' +
        '<div class="st-zeile"><span>🔊 Sonidos</span>' + chip('setTon', e.ton ? 0 : 1, e.ton, e.ton ? '✓ Sí' : 'No') + '</div>' +
        '<button type="button" class="st-zweit" data-a="werft">🛠️ Astillero – más fuerte para siempre (💎 ' + fmt(S.kristalle) + ')</button>' +
        '<button type="button" class="st-zweit" data-a="hilfe">❓ Cómo se juega</button>' +
        (laeuft ? '<button type="button" class="st-zweit" data-a="aufgeben">🏳️ Terminar ronda (igual recibes los cristales)</button>' : '') +
        (startDa() ? '<button type="button" class="st-zweit" data-a="heim">🏠 Pantalla de inicio</button>' : opts.heim ? '<button type="button" class="st-zweit" data-a="heim">🏠 Todos los juegos</button>' : '') +
        '<p class="st-klein" style="margin-top:12px">Récord: oleada ' + (S.rekord || '–') + ' · Rondas: ' + S.runden + ' · Enemigos vencidos: ' + fmt(S.besiegt + (L && !L.abgerechnet ? L.kills : 0)) + ' · Cristales reunidos: ' + fmt(S.gesamtKristalle) + '</p>' +
        '<button type="button" class="st-gross" data-a="ovzu">✓ Listo</button>');
    }
    function zeigeEnde() {
      var k = Math.max(0, L.abgerechnet), erst = S.runden === 1;
      oeffneOv('ende', '<h2>💥 La estación ha caído</h2>' +
        '<p>Resististe hasta la <b>oleada ' + L.welle + '</b>.' + (L.neuRekord && S.runden > 1 ? ' <b>🎉 ¡Nuevo récord!</b>' : '') + '</p>' +
        '<p style="font-size:19px">💎 <b>+' + fmt(k) + '</b> cristales <span class="st-klein">(ahora ' + fmt(S.kristalle) + ')</span></p>' +
        (L.sprungZurueck ? '<p>⏩ El salto fue demasiado lejos – la próxima vez empiezas en la <b>' + (L.sprungZurueck > 1 ? 'Oleada ' + L.sprungZurueck : 'Oleada 1') + '</b>. Consejo: ¡compra antes de tocar «Adelante»!</p>' : '') +
        (erst ? '<p>Los cristales no se pierden nunca. En el <b>🛠️ Astillero</b> hacen tu estación más fuerte para siempre – así llegas un poco más lejos cada vez.</p>' : '') +
        '<button type="button" class="st-gross" data-a="werft">🛠️ Al Astillero (gastar 💎)</button>' +
        '<button type="button" class="st-zweit" data-a="neu">▶ Jugar otra vez</button>');
    }

    // ── Werft ──
    function werftOffen() { return !R.werft.hidden; }
    function zeigeWerft() {
      schliesseOv();
      var h = '<div class="st-wkopf"><div><b>🛠️ Astillero</b><span>Aquí tu estación se hace más fuerte <b style="display:inline;font-size:inherit">para siempre</b>.</span></div>' +
        '<div class="st-geld st-kr">💎 <b data-w="kr"></b></div></div>' +
        '<div class="st-tabs">' +
          '<button type="button" class="st-tab st-ta" data-a="wtab" data-w="a"><b>⚔️</b><span>Ataque</span></button>' +
          '<button type="button" class="st-tab st-ts" data-a="wtab" data-w="s"><b>🛡️</b><span>Defensa</span></button>' +
          '<button type="button" class="st-tab st-te" data-a="wtab" data-w="e"><b>💰</b><span>Ganancia</span></button>' +
        '</div><div class="st-liste" data-w="liste"></div><div class="st-wfuss" data-w="fuss"></div>';
      R.werft.innerHTML = h; R.werft.hidden = false;
      if (L && !L.tot && L.laeuft && !L.pause) { L.pause = true; L.werftPause = true; }
      baueWerft();
    }
    function schliesseWerft() {
      if (R.werft.hidden) return;
      R.werft.hidden = true; R.werft.innerHTML = '';
      if (L && L.werftPause) { L.werftPause = false; L.pause = false; last = 0; }
      zeigeMitte(); baueKarten(); ui();
    }
    function baueWerft() {
      var liste = R.werft.querySelector('[data-w="liste"]'), fuss = R.werft.querySelector('[data-w="fuss"]'), h = '';
      [].forEach.call(R.werft.querySelectorAll('.st-tab'), function (b) { b.classList.toggle('st-an', b.getAttribute('data-w') === wtab); });
      R.werft.querySelector('[data-w="kr"]').textContent = fmt(S.kristalle);
      WERFT.filter(function (d) { return d.w === wtab; }).forEach(function (d) {
        var s = S.werft[d.id] || 0, istMax = s >= d.max, c = kosten(d, s), kann = !istMax && S.kristalle >= c, uw, small;
        if (d.max === 1) { small = istMax ? '✓ desbloqueado' : '🔒'; uw = esc(d.text); }
        else {
          small = 'Nivel ' + s;
          uw = s ? esc(d.zeig(s)) : 'nada aún';
          if (!istMax) uw += ' → <em>' + esc(d.zeig(s + 1)) + '</em>';
        }
        h += '<button type="button" class="st-up st-kr ' + (istMax ? 'st-max' : kann ? 'st-kann' : 'st-nicht') + '" data-a="wkauf" data-id="' + d.id + '">' +
          '<span class="st-sym">' + d.sym + '</span><span class="st-ut"><b>' + esc(d.name) + '<small>' + small + '</small></b><span class="st-uw">' + uw + '</span>' +
          (d.max === 1 ? '' : '<span class="st-ux">' + esc(d.text) + '</span>') + '</span>' +
          '<span class="st-preis"><i class="st-fill" style="width:' + (istMax || kann ? 0 : Math.min(100, S.kristalle / c * 100)) + '%"></i><span>' + (istMax ? (d.max === 1 ? '✓ Desbloqueado' : '✓ Al máximo') : (d.max === 1 ? '🔓 ' : '') + '💎 ' + fmt(c)) + '</span></span></button>';
      });
      liste.className = 'st-liste st-wliste';
      liste.innerHTML = h;
      var f = '';
      if (L && !L.tot) f = '<button type="button" class="st-gross" data-a="wzu">✓ Volver a la ronda (oleada ' + L.welle + ')</button>';
      else {
        if (S.werft.f_sprung && sprungMax(S) > 1) {
          var max = sprungMax(S), opt = [1], v;
          for (v = Math.max(10, max - 30); v <= max; v += 10) opt.push(v);
          if (S.einst.sprung > max) S.einst.sprung = max;
          f += '<div class="st-klein">⏩ Empezar en:</div><div class="st-chips">' + opt.map(function (o) { return '<button type="button" class="st-chip' + (S.einst.sprung === o ? ' st-an' : '') + '" data-a="sprung" data-v="' + o + '">Oleada ' + o + '</button>'; }).join('') + '</div>';
        }
        f += '<button type="button" class="st-gross" data-a="neu">▶ Empezar nueva ronda</button>';
      }
      fuss.innerHTML = f;
    }

    // ── 📻 Funker: höchstens ein Tipp alle zwei Wellen, jeder Tipp nur ein paar Mal ──
    function tipp(id, text, mal) {
      if ((S.tipp[id] || 0) >= (mal || 2)) return false;
      S.tipp[id] = (S.tipp[id] || 0) + 1;
      L.letzterTipp = L.welle;
      funk(text);
      return true;
    }
    function funker(wNeu) {
      if (!S.einst.tipps || !L || (L.letzterTipp && wNeu - L.letzterTipp < 2)) return;
      var W = werte(S, L), w = wNeu - 1, st = L.stufen, billig = Infinity;
      UP.forEach(function (d) { var s = st[d.id] || 0; if (istFrei(S, d) && s < d.max) billig = Math.min(billig, kosten(d, s)); });
      if (wNeu % 10 === 0 && tipp('boss', 'Atención: ¡en esta oleada viene una nave nodriza! Aguanta mucho – el 💥 Daño ayuda.', 2)) return;
      if (w >= 2 && L.kaeufeWelle === 0 && L.energie >= billig * 2 && tipp('kauf', '¡Te sobra ⚡! Abajo puedes invertirla en mejoras – así la estación se hace más fuerte.', 3)) return;
      if (L.wSchaden > 0.35 * W.hpMax && tipp('schutz', 'La estación está recibiendo muchos golpes. 🧱 Blindaje o 🔧 Reparación (en 🛡️ Defensa) ayudan.', 2)) return;
      if (W.weite < 55 && L.gegner.some(function (g) { return g.typ === 's'; }) && tipp('weite', 'Los tiradores morados guardan distancia. Con 📡 Alcance (en ⚔️ Ataque) puedes darles.', 3)) return;
      if (w === 3 && !st.beute && !st.bonus && tipp('ertrag', 'Pequeño consejo: comprar 💰 Ganancia pronto vale la pena – más energía es más de todo después.', 2)) return;
      if (!st.tempo && (st.schaden || 0) >= 4 && tipp('tempo', 'No compres solo daño: la 🔫 Cadencia está barata ahora y funciona igual de bien.', 2)) return;
      if (S.werft.f_schock && L.wSchaden > 0.2 * W.hpMax && tipp('schock', '¿Se pone difícil? Toca 🌀 Onda abajo a la derecha – lanza a todos los enemigos hacia atrás.', 2)) return;
      if (S.auftr.liste.some(function (q) { return q.fertig; }) && tipp('abholen', '¡Misión 📜 cumplida! Abajo, en «Misiones», puedes recoger los 💎.', 3)) return;
    }

    // ── Ereignisse aus dem Spiel ──
    function teilchen(x, y, farbe, n, tempo) {
      for (var i = 0; i < n && teile.length < 450; i++) {
        var a = Math.random() * Math.PI * 2, v = (0.4 + Math.random()) * (tempo || 40);
        teile.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0.4 + Math.random() * 0.5, lmax: 0.9, farbe: farbe, len: 1.5 + Math.random() * 2.5 });
      }
    }
    function verarbeiteEv() {
      for (var i = 0; i < ev.length; i++) {
        var e = ev[i];
        switch (e.art) {
          case 'tod':
            teilchen(e.x, e.y, TYP[e.typ].farbe, e.typ === 'boss' ? 40 : e.typ === 'b' ? 16 : 9, e.typ === 'boss' ? 55 : 40);
            ton('boom'); break;
          case 'bossweg':
            texte.push({ x: e.x, y: e.y, t: '+💎 ' + fmt(e.k), l: 2.2 });
            banner('🏆 ¡Nave nodriza vencida! +💎 ' + fmt(e.k), 3); ton('sieg'); break;
          case 'treffer': blitz = 0.25; ton('au'); break;
          case 'welle':
            banner('✅ ¡Oleada ' + e.w + ' superada! +⚡ ' + fmt(e.plus), 2.2); ton('welle');
            if (sektor(e.w + 1).i !== sektor(e.w).i) banner('🌌 ¡Nuevo sector: ' + sektor(e.w + 1).name + '!', 3.2);
            funker(e.w + 1); speichern(); break;
          case 'boss': banner('⚠️ ¡Viene una nave nodriza!', 2.6); ton('alarm'); break;
          case 'sturm': banner('⚡ ¡Tormenta de energía! Esta oleada da el doble de energía', 3.2); break;
          case 'komet':
            ton('komet');
            if (!(S.tipp.komet >= 2)) { S.tipp.komet = (S.tipp.komet || 0) + 1; funk('¡Mira! Un ☄️ cometa dorado – ¡tócalo rápido y te llevas un premio!'); }
            break;
          case 'kometfang':
            teilchen(e.x, e.y, '#ffd84d', 26, 50);
            texte.push({ x: e.x, y: e.y, t: e.r.art === 'k' ? '+💎 ' + fmt(e.r.n) : '+⚡ ' + fmt(e.r.n), l: 2 });
            banner('☄️ ¡Cometa atrapado! ' + (e.r.art === 'k' ? '+💎 ' : '+⚡ ') + fmt(e.r.n), 2.6); ton('sieg'); break;
          case 'schock': ringe.push({ r: 8, l: 0.6 }); ton('schock'); break;
          case 'auftrag':
            banner('📜 Misión cumplida: ' + auftragText(e.q) + ' – ¡recoge los 💎!', 3.2); ton('sieg');
            if (tab === 'q') aktualisiereKarten();
            break;
          case 'tot':
            teilchen(0, 0, '#6ff3ff', 70, 60); teilchen(0, 0, '#ffffff', 30, 40);
            ton('tot'); totT = 1.8; R.funk.hidden = true; break;
        }
      }
      ev.length = 0;
    }

    // ── Bedienung ──
    function klick(e) {
      var el = e.target.closest ? e.target.closest('[data-a]') : null;
      if (!el || !wurzel.contains(el)) return;
      var a = el.getAttribute('data-a');
      ton('nix');
      switch (a) {
        case 'mehr': zeigeMehr(); break;
        case 'ovzu': schliesseOv(); break;
        case 'hilfe': zeigeHilfe(); break;
        case 'heim': schliesseOv(); if (L && L.laeuft && !L.pause && !L.tot) pausiere(); speichern(); if (!zumStart() && opts.heim) opts.heim(); break;
        case 'pause': if (L && !L.tot) { if (L.laeuft && !L.pause) pausiere(); else weiter(); } break;
        case 'weiter': weiter(); break;
        case 'verteilen': {
          if (!L || L.tot) break;
          var nv = 0; while (nv < 3000 && botKauf(S, L, 'klug')) nv++;
          ton('kauf'); banner(nv ? '🤖 ' + nv + ' mejoras compradas' : '🤖 Ahora la energía no alcanza para nada', 2.4);
          speichernBald(); baueKarten(); zeigeMitte(); ui(); break;
        }
        case 'tempo': S.einst.tempo = S.einst.tempo >= 3 ? 1 : S.einst.tempo + 1; speichernBald(); ui(); banner('⏩ Velocidad: ' + S.einst.tempo + '×', 1.4); break;
        case 'setTempo': S.einst.tempo = +el.getAttribute('data-v'); speichernBald(); zeigeMehr(); ui(); break;
        case 'setMenge': S.einst.menge = +el.getAttribute('data-v'); speichernBald(); zeigeMehr(); aktualisiereKarten(); break;
        case 'setTipps': S.einst.tipps = el.getAttribute('data-v') === '1'; if (!S.einst.tipps) R.funk.hidden = true; speichernBald(); zeigeMehr(); break;
        case 'setTon': S.einst.ton = el.getAttribute('data-v') === '1'; speichernBald(); zeigeMehr(); break;
        case 'aufgeben':
          if (bestaetigen !== 'aufgeben') { bestaetigen = 'aufgeben'; el.textContent = '🏳️ ¿Seguro? Toca otra vez'; break; }
          schliesseOv(); if (L && !L.tot) { L.tot = true; L.laeuft = false; ev.push({ art: 'tot' }); verarbeiteEv(); } break;
        case 'tab': tab = el.getAttribute('data-w'); baueKarten(); break;
        case 'kauf': kaufKlick(el); break;
        case 'abholen': {
          var i = +el.getAttribute('data-i'), q = S.auftr.liste[i];
          if (!q) break;
          if (!q.fertig) { banner('📜 Faltan ' + fmt(q.ziel - q.stand) + ' para el premio'); break; }
          var n = abholen(S, i); ton('sieg'); banner('💎 +' + fmt(n) + ' cristales para el Astillero', 2.6); speichern(); baueKarten(); ui(); break;
        }
        case 'funkZu': R.funk.hidden = true; break;
        case 'schock': if (L && schock(S, L, ev)) { verarbeiteEv(); ui(); } else if (L && L.schockCd > 0) banner('🌀 Lista en ' + Math.ceil(L.schockCd) + ' seg.'); break;
        case 'neu': neueRunde(S.werft.f_sprung ? S.einst.sprung : 1); break;
        case 'werft': zeigeWerft(); break;
        case 'wzu': schliesseWerft(); break;
        case 'wtab': wtab = el.getAttribute('data-w'); baueWerft(); break;
        case 'wkauf': {
          var d = WFI[el.getAttribute('data-id')], s = S.werft[d.id] || 0;
          if (s >= d.max) break;
          if (!werftKaufen(S, d.id, L)) { banner('Reúne ' + fmt(kosten(d, s) - S.kristalle) + ' 💎 más'); break; }
          ton('kauf'); banner(d.max === 1 ? '🔓 ' + d.name + ' – ¡ya disponible!' : '✓ ' + d.name + ' sube de nivel', 2); speichern(); baueWerft(); break;
        }
        case 'sprung': S.einst.sprung = +el.getAttribute('data-v'); speichernBald(); baueWerft(); break;
      }
    }
    wurzel.addEventListener('click', klick);
    // Komet antippen (großzügiger Trefferbereich)
    function feldTipp(e) {
      if (!L || !L.komet || L.tot || !cw) return;
      var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr, sc = skala();
      var kx = cw / 2 + L.komet.x * sc, ky = ch / 2 + L.komet.y * sc;
      if (Math.sqrt((x - kx) * (x - kx) + (y - ky) * (y - ky)) <= Math.max(36 * dpr, 14 * sc)) { fangeKomet(S, L, ev); verarbeiteEv(); ui(); speichernBald(); }
    }
    cv.addEventListener('pointerdown', feldTipp);
    function sichtbar() { if (document.hidden) pausiere(); }
    document.addEventListener('visibilitychange', sichtbar);

    // ── Größe ──
    function groesse() {
      if (dead) return;
      var quer = wurzel.clientWidth > wurzel.clientHeight * 1.05 && wurzel.clientWidth >= 600;
      if (quer !== wurzel.classList.contains('st-quer')) wurzel.classList.toggle('st-quer', quer);
      var r = R.feld.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
      if (w !== cw || h !== ch) { cw = cv.width = w; ch = cv.height = h; bgHue = -1; }
    }
    if (window.ResizeObserver) { rbo = new ResizeObserver(function () { groesse(); }); rbo.observe(wurzel); rbo.observe(R.feld); }
    window.addEventListener('resize', groesse);
    function skala() { return Math.min(cw, ch) / 2 / 106; }

    // ── Zeichnen ──
    function baueBg(hue) {
      bg = bg || document.createElement('canvas');
      bg.width = cw; bg.height = ch;
      var c = bg.getContext('2d'), g = c.createRadialGradient(cw / 2, ch / 2, 0, cw / 2, ch / 2, Math.max(cw, ch) * 0.7);
      g.addColorStop(0, 'hsl(' + hue + ',45%,13%)'); g.addColorStop(1, 'hsl(' + hue + ',55%,4%)');
      c.fillStyle = g; c.fillRect(0, 0, cw, ch);
      var r = mulberry(7 + hue), n = Math.round(cw * ch / (4200 * dpr * dpr)), i;
      for (i = 0; i < n; i++) { var s = (r() < 0.12 ? 2 : 1) * dpr; c.fillStyle = 'rgba(255,255,255,' + (0.2 + r() * 0.6).toFixed(2) + ')'; c.fillRect(r() * cw, r() * ch, s, s); }
      var sc = skala();
      c.strokeStyle = 'hsla(' + hue + ',70%,72%,.10)'; c.lineWidth = dpr;
      for (i = 1; i <= 4; i++) { c.beginPath(); c.arc(cw / 2, ch / 2, 25 * i * sc, 0, Math.PI * 2); c.stroke(); }
      bgHue = hue;
    }
    function vieleck(x, y, r, n, rot) {
      ctx.beginPath();
      for (var i = 0; i < n; i++) { var a = rot + i * 2 * Math.PI / n; if (i) ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
      ctx.closePath();
    }
    function strich(farbe, breite, alpha) {
      ctx.strokeStyle = farbe;
      ctx.globalAlpha = alpha * 0.25; ctx.lineWidth = breite * 3.4; ctx.stroke();
      ctx.globalAlpha = alpha; ctx.lineWidth = breite; ctx.stroke();
    }
    function zeichne(dt) {
      if (!cw || !ch) return;
      var hue = HUES[sektor(welleJetzt()).i % HUES.length];
      if (hue !== bgHue) baueBg(hue);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.drawImage(bg, 0, 0);
      if (!L) return;
      var W = werte(S, L), cx = cw / 2, cy = ch / 2, sc = skala(), lw = 1.6 * dpr, i, g, x, y;
      if (L.sturm && L.plan) { ctx.fillStyle = 'rgba(255,210,60,.05)'; ctx.fillRect(0, 0, cw, ch); }
      // Reichweite
      ctx.setLineDash([3 * dpr, 7 * dpr]); ctx.strokeStyle = 'rgba(140,200,255,.25)'; ctx.lineWidth = dpr;
      ctx.beginPath(); ctx.arc(cx, cy, W.weite * sc, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalCompositeOperation = 'lighter';
      // Gegner
      for (i = 0; i < L.gegner.length; i++) {
        g = L.gegner[i]; x = cx + g.x * sc; y = cy + g.y * sc;
        var T = TYP[g.typ], r = g.gr * sc, al = Math.min(1, g.alter * 2.5), farbe = g.blitz > 0 ? '#ffffff' : T.farbe;
        if (g.typ === 'q') vieleck(x, y, r, 4, g.rot + Math.PI / 4);
        else if (g.typ === 'p') vieleck(x, y, r, 3, Math.atan2(-g.y, -g.x));
        else if (g.typ === 'b') vieleck(x, y, r, 5, g.rot);
        else if (g.typ === 's') vieleck(x, y, r, 4, 0);
        else if (g.typ === 't') vieleck(x, y, r, 6, g.rot);
        else vieleck(x, y, r, 8, g.rot);
        strich(farbe, lw, al);
        if (g.typ === 'b' || g.typ === 'boss' || g.typ === 't') {
          vieleck(x, y, r * 0.45, g.typ === 'boss' ? 4 : g.typ === 'b' ? 5 : 3, -g.rot * 1.5); strich(farbe, lw * 0.8, al * 0.7);
        }
        if (g.typ === 's') { ctx.beginPath(); ctx.arc(x, y, r * 0.25, 0, Math.PI * 2); strich(farbe, lw, al); }
        if (g.sturm) { ctx.beginPath(); ctx.arc(x, y, r * 1.3, 0, Math.PI * 2); strich('#ffd84d', dpr, 0.35 * al); }
        if ((g.typ === 'boss' || g.typ === 'b' || g.typ === 't') && g.hp < g.hpMax) {
          var bw = r * 2, f = g.hp / g.hpMax;
          ctx.globalAlpha = 0.9; ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x - bw / 2, y - r - 7 * dpr, bw, 3 * dpr);
          ctx.fillStyle = T.farbe; ctx.fillRect(x - bw / 2, y - r - 7 * dpr, bw * f, 3 * dpr);
        }
      }
      // Schüsse der Schützen
      ctx.globalAlpha = 1; ctx.fillStyle = '#d6b8ff';
      for (i = 0; i < L.gk.length; i++) { ctx.beginPath(); ctx.arc(cx + L.gk[i].x * sc, cy + L.gk[i].y * sc, 1.4 * sc, 0, Math.PI * 2); ctx.fill(); }
      // Kugeln der Station
      ctx.lineCap = 'round';
      for (i = 0; i < L.kugeln.length; i++) {
        var b = L.kugeln[i]; x = cx + b.x * sc; y = cy + b.y * sc;
        ctx.beginPath(); ctx.moveTo(x - b.vx * 4 * sc, y - b.vy * 4 * sc); ctx.lineTo(x, y);
        strich(b.krit ? '#ffe66b' : '#bff8ff', (b.krit ? 2.2 : 1.6) * dpr, 1);
      }
      // Drohnen
      for (i = 0; i < W.drohnen; i++) {
        var da = L.zeit * 0.9 + i * 2 * Math.PI / W.drohnen;
        vieleck(cx + Math.cos(da) * 20 * sc, cy + Math.sin(da) * 20 * sc, 3 * sc, 3, da + Math.PI / 2); strich('#9ef7c8', lw * 0.9, 0.9);
      }
      // Komet
      if (L.komet) {
        var km = L.komet, kx = cx + km.x * sc, ky = cy + km.y * sc, sp = Math.sqrt(km.vx * km.vx + km.vy * km.vy);
        ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 3 * sc;
        ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(kx - km.vx / sp * 14 * sc, ky - km.vy / sp * 14 * sc); ctx.stroke();
        ctx.beginPath(); ctx.arc(kx, ky, 4 * sc, 0, Math.PI * 2); strich('#ffe27a', lw * 1.2, 1);
        ctx.globalAlpha = 0.35 + 0.25 * Math.sin(uhr * 8); ctx.beginPath(); ctx.arc(kx, ky, 8 * sc, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1; ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(kx, ky, 2 * sc, 0, Math.PI * 2); ctx.fill();
      }
      // Station
      if (!L.tot) {
        var diff = L.winkel - winkelAnz;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        winkelAnz += diff * Math.min(1, dt * 14);
        var fr = Math.max(0, Math.min(1, L.hp / W.hpMax)), hf = fr > 0.5 ? '#5cf08f' : fr > 0.25 ? '#ffd84d' : '#ff5a6a';
        vieleck(cx, cy, 9 * sc, 3, winkelAnz); strich('#6ff3ff', 2.2 * dpr, 1);
        vieleck(cx, cy, 4 * sc, 3, winkelAnz); strich('#6ff3ff', 1.4 * dpr, 0.8);
        ctx.beginPath(); ctx.arc(cx, cy, 14 * sc, 0, Math.PI * 2); strich('rgba(255,255,255,.25)', 1.2 * dpr, 0.5);
        ctx.beginPath(); ctx.arc(cx, cy, 14 * sc, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fr); strich(hf, 2 * dpr, 0.95);
        if (L.schild > 0 && W.schild > 0) { ctx.beginPath(); ctx.arc(cx, cy, 17.5 * sc, 0, Math.PI * 2); strich('#5aa8ff', 1.4 * dpr, 0.25 + 0.55 * L.schild / W.schild); }
        if (blitz > 0) { ctx.globalAlpha = blitz; ctx.fillStyle = 'rgba(255,60,80,.6)'; ctx.beginPath(); ctx.arc(cx, cy, 12 * sc, 0, Math.PI * 2); ctx.fill(); }
      }
      // Teilchen, Schockringe, Texte
      for (i = 0; i < teile.length; i++) {
        var t = teile[i]; x = cx + t.x * sc; y = cy + t.y * sc;
        var vl = Math.sqrt(t.vx * t.vx + t.vy * t.vy) || 1;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - t.vx / vl * t.len * sc, y - t.vy / vl * t.len * sc);
        ctx.globalAlpha = Math.max(0, t.l / t.lmax); ctx.strokeStyle = t.farbe; ctx.lineWidth = 1.4 * dpr; ctx.stroke();
      }
      for (i = 0; i < ringe.length; i++) { ctx.beginPath(); ctx.arc(cx, cy, ringe[i].r * sc, 0, Math.PI * 2); strich('#ffb37a', 2.5 * dpr, Math.max(0, ringe[i].l / 0.6)); }
      ctx.globalCompositeOperation = 'source-over';
      ctx.font = '800 ' + Math.round(15 * dpr) + 'px system-ui,sans-serif'; ctx.textAlign = 'center';
      for (i = 0; i < texte.length; i++) {
        var tx = texte[i]; ctx.globalAlpha = Math.min(1, tx.l);
        ctx.fillStyle = '#000'; ctx.fillText(tx.t, cx + tx.x * sc + dpr, cy + tx.y * sc - (2.2 - tx.l) * 12 * dpr + dpr);
        ctx.fillStyle = '#fff'; ctx.fillText(tx.t, cx + tx.x * sc, cy + tx.y * sc - (2.2 - tx.l) * 12 * dpr);
      }
      ctx.globalAlpha = 1;
    }
    function bewegeEffekte(dt) {
      var i, j;
      for (i = 0, j = 0; i < teile.length; i++) { var t = teile[i]; t.l -= dt; if (t.l <= 0) continue; t.x += t.vx * dt; t.y += t.vy * dt; t.vx *= 0.96; t.vy *= 0.96; teile[j++] = t; }
      teile.length = j;
      for (i = 0, j = 0; i < ringe.length; i++) { var r = ringe[i]; r.l -= dt; r.r += 160 * dt; if (r.l > 0) ringe[j++] = r; }
      ringe.length = j;
      for (i = 0, j = 0; i < texte.length; i++) { texte[i].l -= dt; if (texte[i].l > 0) texte[j++] = texte[i]; }
      texte.length = j;
      if (blitz > 0) blitz = Math.max(0, blitz - dt * 1.5);
      if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) R.banner.classList.remove('st-zeig'); }
      if (funkT > 0) { funkT -= dt; if (funkT <= 0) R.funk.hidden = true; }
    }

    // ── Anzeige oben + Laden ──
    function ui() {
      var W = W0(), laeuft = L && !L.tot;
      setT(R.welle, L ? 'Oleada ' + L.welle : 'Guardia Estelar');
      var sk = sektor(welleJetzt());
      setT(R.sektor, 'Sector ' + sk.nr + ' · ' + sk.name + (L && L.sturm && L.plan ? ' · ⚡ Tormenta' : ''));
      var fr = L ? Math.max(0, Math.min(1, L.hp / W.hpMax)) : 1;
      R.hpBalken.style.width = (fr * 100).toFixed(1) + '%';
      R.hp.className = 'st-hp' + (fr <= 0.25 ? ' st-rot' : fr <= 0.5 ? ' st-gelb' : '');
      R.schildBalken.style.width = (L && W.schild > 0 ? Math.min(100, L.schild / W.hpMax * 100) : 0).toFixed(1) + '%';
      var hpM = W.hpMax < 1000 ? Math.round(W.hpMax) : W.hpMax;
      setT(R.hpText, '❤ ' + fmt(L ? Math.min(hpM, Math.ceil(L.hp)) : hpM) + ' / ' + fmt(hpM));
      setT(R.energie, fmt(L ? Math.floor(L.energie) : 0));
      setT(R.kristalle, fmt(L ? Math.floor(L.kristallLauf) : 0));
      setT(R.pauseK, laeuft && L.laeuft && !L.pause ? '⏸ Pausa' : '▶ Seguir');
      R.pauseK.disabled = !laeuft;
      setT(R.tempoK, '⏩ ' + S.einst.tempo + '×');
      var schockDa = !!(laeuft && S.werft.f_schock);
      R.schockK.hidden = !schockDa;
      R.feld.classList.toggle('st-mitschock', schockDa);
      if (schockDa) { R.schockK.classList.toggle('st-lade', L.schockCd > 0); setT(R.schockText, L.schockCd > 0 ? Math.ceil(L.schockCd) + ' seg.' : 'Onda'); }
      var offen = S.auftr.liste.filter(function (q) { return q.fertig; }).length;
      R.qPunkt.hidden = !offen; setT(R.qPunkt, String(offen));
      aktualisiereKarten();
    }

    // ── Hauptschleife ──
    // Akku-Schonung (12.12.2026): volle 60 Bilder pro Sekunde nur, solange eine Runde wirklich läuft; davor, danach und in der Pause reichen 30.
    var akkuT = 0;
    function akkuRuhe(t) {
      var fps = L && L.laeuft && !L.pause && !L.tot ? 60 : 30;
      if (akkuT && t - akkuT < 1000 / fps - 4) return true;
      akkuT = t; return false;
    }
    function frame(t) {
      if (dead) return;
      raf = requestAnimationFrame(frame);
      if (!wurzel.isConnected) { if (L && L.laeuft && !L.pause && !L.tot) pausiere(); last = 0; return; }
      if (akkuRuhe(t)) return;
      if (!cw) groesse();
      var dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
      last = t; uhr += dt;
      if (L && L.laeuft && !L.pause && !L.tot) {
        var gs = dt * S.einst.tempo, n = Math.max(1, Math.ceil(gs / 0.034));
        for (var i = 0; i < n && !L.tot; i++) schritt(S, L, gs / n, ev);
        if (ev.length) verarbeiteEv();
      }
      bewegeEffekte(dt * Math.min(2, S.einst.tempo));
      if (totT > 0) { totT -= dt; if (totT <= 0 && L && L.tot) { laufEnde(S, L); speichern(); zeigeEnde(); ui(); if (opts.onNext) try { opts.onNext(); } catch (e) {} } }
      if (speicherT > 0) { speicherT -= dt; if (speicherT <= 0) speichern(); }
      zeichne(dt);
      uiT -= dt; if (uiT <= 0) { uiT = 0.15; ui(); }
    }

    // ── Startbildschirm (12.12.2026): gemeinsamer Baukasten im Weltraum-Look ──
    var startBild = null;
    var STATION_SVG = '<svg viewBox="0 0 150 124" aria-hidden="true">' +
      '<path d="M75 8v18" stroke="#9fb4e8" stroke-width="3"/><circle cx="75" cy="7" r="4.5" fill="#ff5a6a" stroke="#0b1a44" stroke-width="2"/>' +
      '<ellipse cx="75" cy="66" rx="58" ry="15" fill="none" stroke="#ffcf4a" stroke-width="5" transform="rotate(-12 75 66)" opacity=".9"/>' +
      '<g stroke="#0b1a44" stroke-width="2.6" stroke-linejoin="round">' +
        '<path d="M30 62h18M102 62h18" stroke-width="5"/>' +
        '<rect x="4" y="44" width="28" height="36" rx="3" fill="#2f6fe0"/><rect x="118" y="44" width="28" height="36" rx="3" fill="#2f6fe0"/>' +
      '</g>' +
      '<g stroke="#8fc0ff" stroke-width="1.4" opacity=".9"><path d="M18 46v32M4 56h28M4 68h28M132 46v32M118 56h28M118 68h28"/></g>' +
      '<rect x="69" y="22" width="12" height="18" rx="3" fill="#c9d6f2" stroke="#0b1a44" stroke-width="2.6"/>' +
      '<circle cx="75" cy="20" r="4" fill="#7ff3ff"/><circle cx="75" cy="20" r="8" fill="#7ff3ff" opacity=".25"/>' +
      '<circle cx="75" cy="62" r="27" fill="#e4ecff" stroke="#0b1a44" stroke-width="3"/>' +
      '<path d="M50 70a27 27 0 0 0 50 0z" fill="#b9c8ea"/>' +
      '<circle cx="75" cy="59" r="12" fill="#4fd2ff" stroke="#0b1a44" stroke-width="2.6"/>' +
      '<path d="M68 54a8 8 0 0 1 8-4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>' +
      '<defs><clipPath id="stRingVorn"><rect x="-20" y="66" width="190" height="70" transform="rotate(-12 75 66)"/></clipPath></defs>' +
      '<ellipse cx="75" cy="66" rx="58" ry="15" fill="none" stroke="#ffcf4a" stroke-width="5" transform="rotate(-12 75 66)" clip-path="url(#stRingVorn)"/>' +
      '<circle cx="58" cy="79" r="2.4" fill="#ff5a6a"/><circle cx="92" cy="79" r="2.4" fill="#5aff9a"/>' +
      '</svg>';
    function startKacheln() {
      if (!S.willkommen) return [];
      return [
        { sym: '🛠️', text: 'Astillero', unter: '💎 ' + fmt(S.kristalle) + ' cristales', fn: function () { zeigeWerft(); }, farbe: ['#5fd0ff', '#2b7fe0', '#174a9a'], titel: 'Hazte más fuerte para siempre con cristales' },
        { sym: '📜', text: 'Misiones', unter: 'cristales extra', fn: function () { tab = 'q'; baueKarten(); }, farbe: ['#ffd65c', '#f4a21f', '#b56c10'], titel: 'Tareas extra con premio' },
        { sym: '❓', text: 'Cómo se juega', unter: 'en pocas palabras', fn: function () { zeigeHilfe(); }, farbe: ['#8fe08a', '#45b04a', '#2a7a2e'], titel: 'Reglas y enemigos' },
        { sym: '⚙️', text: 'Ajustes', unter: 'Velocidad, sonido, consejos', fn: function () { zeigeMehr(); }, farbe: ['#c9a8ff', '#8a5ae0', '#5a32a8'], titel: 'Velocidad, sonido y más' }
      ];
    }
    function startLos() {
      if (!S.willkommen) return;                       /* das Willkommen liegt schon darunter */
      if (L && !L.tot) { if (L.fortsetzen || L.pause) weiter(); }   /* „Bereit?“ bleibt stehen: erst einkaufen */
      else neueRunde(1);
    }
    function zeigeStartbild() {
      if (!window.SpielStartbild || opts.ohneStartbild || startBild) return;
      var laeuft = L && !L.tot;
      startBild = window.SpielStartbild.zeige(wurzel, {
        hintergrund: 'voll', z: 30, klasse: 'sb-sterne', css: START_CSS,
        welt: { a: '#2a3fa8', b: '#070b1d', c: '#4ad6ff', h: '#a9dcff', g: ['#9ff3ff', '#4aa8ff'], l: ['#6ef09a', '#22a35a', '#11683a'] },
        titel: 'Guardia|Estelar'.split('|').filter(Boolean), titelGroesse: [56],
        figurHtml: STATION_SVG, deko: ['🪐', '☄️', '✨', '🛰️'], dekoZahl: 6,
        unter: 'Defiende tu estación espacial – oleada tras oleada, ¡todo lo que puedas!',
        pillen: [{ sym: '💎', wert: fmt(S.kristalle), titel: 'Cristales para el Astillero' }, { sym: '🏆', wert: S.rekord ? 'Oleada ' + S.rekord : '–', titel: 'Tu récord' }],
        heim: opts.heim ? function () { speichern(); opts.heim(); } : null,
        haupt: { text: laeuft && (L.fortsetzen || L.pause) ? 'Seguir jugando' : 'Jugar', unter: laeuft ? 'Tu ronda te espera – oleada ' + L.welle : (S.rekord ? 'Tu récord: oleada ' + S.rekord : '¡Defiende la estación todo lo que puedas!'), fn: startLos },
        kacheln: startKacheln(),
        beimZu: function () { startBild = null; groesse(); ui(); }
      });
    }
    /* 12.12.: Zurück und 🏠 im Spiel führen zum Startbildschirm – dort weiterspielen oder etwas anderes wählen (sein Wunsch) */
    function startDa() { return !!window.SpielStartbild && !(opts && opts.ohneStartbild); }
    function zumStart() {
      if (dead || startBild || !startDa()) return false;
      if (werftOffen()) schliesseWerft();
      if (L && L.laeuft && !L.pause && !L.tot) pausiere();
      speichern(); zeigeStartbild(); return !!startBild;
    }
    var START_CSS = '' +
      /* Weltraum: Sternenfeld in drei Ebenen + leuchtender Planet am Horizont */
      '.sb-sterne .sb-grund{background:radial-gradient(120% 70% at 50% 28%,#1f2f78 0%,#0b1033 55%,#03050f 100%)}' +
      '.sb-sterne .sb-grund::after{background:radial-gradient(1.6px 1.6px at 23px 41px,#fff,rgba(255,255,255,0)),radial-gradient(1.2px 1.2px at 97px 13px,#cfe8ff,rgba(255,255,255,0)),radial-gradient(1px 1px at 151px 88px,#fff,rgba(255,255,255,0)),radial-gradient(1.4px 1.4px at 61px 127px,#ffe9b0,rgba(255,255,255,0)),radial-gradient(1px 1px at 129px 152px,#fff,rgba(255,255,255,0)) 0 0/170px 170px,' +
        'radial-gradient(2px 2px at 40px 70px,#fff,rgba(255,255,255,0)),radial-gradient(1.6px 1.6px at 190px 30px,#bfe4ff,rgba(255,255,255,0)),radial-gradient(1.8px 1.8px at 120px 200px,#fff,rgba(255,255,255,0)) 0 0/260px 260px;animation:sbFunkel 3.2s ease-in-out 8 alternate}' +
      '@keyframes sbFunkel{to{opacity:.55}}' +
      '.sb-sterne .sb-deko::before{content:"";position:absolute;left:-35%;width:170%;aspect-ratio:1;top:71%;border-radius:50%;background:radial-gradient(circle at 50% 0%,#7b6cff 0%,#3a2a9a 18%,#170f4a 40%,#090620 70%);box-shadow:0 -8px 50px rgba(130,140,255,.55),inset 0 6px 14px rgba(200,190,255,.6)}' +
      '.sb-quer.sb-sterne .sb-deko::before{top:70%;left:-10%;width:120%}' +
      /* Hologramm-Knöpfe: Glas, leuchtender Rand, abgeschrägte Ecken, feine Zeilen */
      '.sb-sterne .sb-kachel{background:linear-gradient(135deg,rgba(70,130,255,.34),rgba(20,30,90,.62));border-radius:0;box-shadow:inset 0 0 0 1.5px rgba(120,220,255,.8),inset 0 0 18px rgba(80,190,255,.25);' +
        'clip-path:polygon(13px 0,100% 0,100% calc(100% - 13px),calc(100% - 13px) 100%,0 100%,0 13px);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}' +
      '.sb-sterne .sb-kachel:active{transform:scale(.97);box-shadow:inset 0 0 0 1.5px #bff3ff,inset 0 0 24px rgba(80,190,255,.5)}' +
      '.sb-sterne .sb-kachel::before{left:0;right:0;top:0;bottom:0;height:auto;border-radius:0;background:repeating-linear-gradient(rgba(255,255,255,.05) 0 1px,rgba(255,255,255,0) 1px 4px)}' +
      '.sb-sterne .sb-ks{background:radial-gradient(circle,rgba(var(--scr),.25),rgba(var(--scr),0) 70%);border-radius:50%;box-shadow:inset 0 0 0 1.5px rgba(120,220,255,.55)}' +
      '.sb-sterne .sb-kt b{color:#e6f8ff;text-shadow:0 0 8px rgba(110,215,255,.85)}' +
      '.sb-sterne .sb-kt small{color:#9fdcff;text-shadow:none}' +
      '.sb-sterne .sb-heim,.sb-sterne .sb-pille{background:rgba(10,20,60,.6);border-color:rgba(120,220,255,.5)}' +
      '.sb-sterne .sb-pille b{color:#bff3ff}' +
      '.sb-sterne .sb-logo{transform:none;animation:sbLogo .7s cubic-bezier(.2,1.5,.4,1) .12s both}' +
      '.sb-sterne .sb-zl .sb-r{text-shadow:0 .08em 0 var(--sb),0 0 .35em rgba(74,214,255,.75)}' +
      '.sb-sterne .sb-figur svg{width:172px;height:142px}' +
      '.sb-sterne .sb-maskott{width:160px;height:150px}' +
      '.sb-kurz.sb-sterne .sb-figur svg{width:112px;height:92px}' +
      '.sb-quer.sb-sterne .sb-figur svg{width:90px;height:74px}';

    // ── Los geht's ──
    groesse();
    if (S.lauf) { L = ausDaten(S, S.lauf); L.fortsetzen = true; L.laeuft = false; L.wBonus = wochenende() ? 1.5 : 1; }
    baueKarten(); ui(); zeigeMitte();
    if (!S.willkommen) zeigeWillkommen();
    zeigeStartbild();
    raf = requestAnimationFrame(frame);

    return {
      destroy: function () {
        if (dead) return;
        if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); }
        if (L && L.tot && !L.abgerechnet) laufEnde(S, L);
        speichern();
        dead = true; cancelAnimationFrame(raf);
        wurzel.removeEventListener('click', klick);
        document.removeEventListener('visibilitychange', sichtbar);
        window.removeEventListener('resize', groesse);
        if (rbo) rbo.disconnect();
        try { if (ac) ac.close(); } catch (e) {}
        if (wurzel.parentNode) wurzel.parentNode.removeChild(wurzel);
      },
      zumStart: zumStart,
      /** Zurück-Taste: erst Fenster bzw. Werft schließen – danach darf die Seite gehen (die Runde ist gespeichert). */
      back: function () {
        if (startBild) return false;   /* Startbildschirm: die Seite darf gehen */
        if (ovArt) { schliesseOv(); return true; }
        if (werftOffen()) { schliesseWerft(); return true; }
        if (L && L.laeuft && !L.pause && !L.tot) pausiere();
        return zumStart();
      },
      _test: {
        S: function () { return S; },
        L: function () { return L; },
        schritt: function (sek, dt) { dt = dt || 0.05; for (var t = 0; t < sek && L && !L.tot; t += dt) { schritt(S, L, dt, ev); verarbeiteEv(); } if (L && L.tot && totT > 0) { totT = 0.0001; } ui(); },
        kaufe: function (id, n) { return kaufen(S, L, id, n || 1, ev); },
        werft: function (id) { return werftKaufen(S, id, L); },
        kristalle: function (n) { S.kristalle += n; ui(); },
        neu: function (w) { neueRunde(w || 1); },
        weiter: weiter, werftZeigen: zeigeWerft, mehr: zeigeMehr, hilfe: zeigeHilfe,
        tab: function (t) { tab = t; baueKarten(); },
        komet: function () { L.kometT = 0; L.welle = Math.max(3, L.welle); },
        fang: function () { var r = fangeKomet(S, L, ev); verarbeiteEv(); return r; },
        zeichnen: function () { var t0 = performance.now(); zeichne(0.016); return performance.now() - t0; },
        ui: ui
      }
    };
  }

  window.Sternenwache = { start: start, _sim: simKarriere, _BAL: BAL, _fmt: fmt, _rechne: rechne, _UP: UP, _WERFT: WERFT,
    _intern: { neuS: neuS, neuerLauf: neuerLauf, schritt: schritt, botKauf: botKauf, botWerft: botWerft, werte: werte, laufEnde: laufEnde,
      sichereAuftraege: sichereAuftraege, gHp: gHp, gDmg: gDmg, gLohn: gLohn, kristFuer: kristFuer, anzahl: anzahl, TYP: TYP } };
})();
