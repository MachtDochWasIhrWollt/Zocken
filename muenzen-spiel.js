/* Münz-Türmchen – Münzen sortieren und verschmelzen.
   Eine Datei, keine Bibliotheken, keine Werbung, keine Käufe.
   Aufruf:  var spiel = MuenzTuermchen.start(container, { onNext: function (fertigesLevel, naechstesLevel) {} });
            spiel.destroy();
   Ohne Bildschirm testen:  MuenzTuermchen._sim(level, schwierigkeit 0..2, seed)  */
(function () {
  'use strict';
var NUR_WORT = 'nur '.trim();   /* Schild-Wort (eigener Text, damit es übersetzt werden kann) */

  var KEY = 'spiele-ecke-muenzen';
  var CAP = 10; // Münzen je Schacht
  // 09.12. Ausbau: Eine Münze ist eine Zahl. > 0 = normale Münze · RB = Regenbogen-Münze (passt auf jede Zahl, jede Zahl passt auf sie,
  // beim Verschmelzen zählt sie wie die Zahl daneben) · < 0 = verdeckte Münze („?“, dreht sich um, sobald sie ganz oben liegt)
  var RB = 0;
  var TOPF = 15; // so viele eingeschmolzene Münzen füllen den Regenbogen – dann rollt eine Regenbogen-Münze geschenkt herein

  /* =====================================================================
     1. SPIELLOGIK (rein, ohne Bildschirm)
     ===================================================================== */

  // Stellschrauben je Schwierigkeit (0 Gemütlich, 1 Normal, 2 Knifflig)
  //  offen  = offene Schächte ab Level 4      W      = wie viele verschiedene Zahlen gleichzeitig kommen
  //  g      = Gruppen je „Neue Münzen“        s      = Münzen je Gruppe
  //  dann   = ab Level „ab“ gelten diese Werte stattdessen
  //  hilfe  = Anteil der Gruppen, die gezielt auf eine passende Zahl / in einen leeren Schacht fallen
  var STUFEN = [
    { name: 'Gemütlich', sym: '🌱', offen: 6, W: 2, g: [3, 4], s: [1, 3], hilfe: 0.6, dann: { ab: 16, W: 3 } },
    { name: 'Normal', sym: '🙂', offen: 4, W: 3, g: [4, 4], s: [2, 5], hilfe: 0 },
    { name: 'Knifflig', sym: '🔥', offen: 3, W: 3, g: [3, 4], s: [1, 4], hilfe: 0.8, dann: { ab: 24, W: 4, offen: 4 } }
  ];

  function zufall(G) { // mulberry32, Zustand liegt im Spiel (G.rs)
    var t = (G.rs = (G.rs + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // fester Zufall je Level: gleiches Level = immer dieselben Einbauten
  function lvZufall(lv, k) { var Z = { rs: (lv * 7919 + k * 104729) | 0 }; zufall(Z); return zufall(Z); }

  function wert(c) { return c < 0 ? -c : c; }
  function schmilzt(c, lo) { return c !== RB && wert(c) < lo; }
  // Schale noch zu? (Schloss, Eis oder Geschenk)
  function dicht(G, t) { return !!(G.sp[t] || G.eis[t]); }

  // Ziel-Zahl. Bis Level 60 wie eingestellt (balance.md). Danach wandert sie immer wieder von 9 bis 18 – sonst stünde
  // bei Level 1000 eine 253 auf der Münze. Der Fortschritt steckt in Levelnummer, Schalen und Einbauten.
  function zielZahl(lv) {
    if (lv <= 1) return 2;
    if (lv <= 3) return 3;
    if (lv <= 60) return 4 + Math.floor((lv - 4) / 4);
    return 9 + Math.floor(((lv - 61) % 40) / 4);
  }

  // 09.12. (sein Wunsch): je weiter, desto mehr Schalen – und etwas später auch mehr Zahlen gleichzeitig.
  //  s = zusätzliche offene Schalen, w = zusätzliche Zahlen gleichzeitig
  function ausbau(lv) {
    if (lv < 41) return { s: 0, w: 0 };
    if (lv < 81) return { s: 1, w: 0 };
    if (lv < 151) return { s: 2, w: 0 };
    if (lv < 301) return { s: 3, w: 0 };
    return { s: 4, w: 0 };
  }

  // Einbauten je Level. Jedes Neue kommt zuerst allein in „seinem“ Level, danach gemischt (fester Zufall je Level).
  //  rb = Anteil Regenbogen-Münzen beim Geben · eis/gs = Eis- bzw. Geschenk-Schalen (nehmen den Platz von Schlössern ein)
  //  nur = Zahl-Schalen (kommen dazu) · verd = Schalen mit verdeckten Münzen · bonus = Bonus-Level (viele Regenbogen + Geschenk)
  var NEU = { rb: 4, eis: 12, nur: 18, verd: 26, gs: 34, bonus: 50 };
  function einbau(lv) {
    var E = { rb: lv >= NEU.rb ? 0.04 : 0, eis: 0, gs: 0, nur: 0, verd: 0, bonus: (lv >= NEU.bonus && lv % 10 === 0) ? 1 : 0 };
    if (lv === NEU.eis) E.eis = 1;
    else if (lv === NEU.nur) E.nur = 1;
    else if (lv === NEU.verd) E.verd = 1;
    else if (lv === NEU.gs) E.gs = 1;
    else if (lv > NEU.eis) {
      var art = ['eis'], GR = { eis: 2, gs: 1, nur: 2, verd: 2 };
      if (lv > NEU.nur) art.push('nur');
      if (lv > NEU.verd) art.push('verd');
      if (lv > NEU.gs) art.push('gs');
      var max = lv < 60 ? 1 : lv < 200 ? 2 : 3, n = Math.floor(lvZufall(lv, 1) * (max + 1));
      for (var i = 0; i < n; i++) { var k = art[Math.floor(lvZufall(lv, 2 + i) * art.length)]; if (E[k] < GR[k]) E[k]++; }
    }
    if (E.bonus) { E.rb = 0.18; if (!E.gs) E.gs = 1; }
    return E;
  }

  function regeln(lv, df) {
    var B = STUFEN[df] || STUFEN[1], D = {}, k, A = ausbau(lv);
    // Knifflig bleibt knifflig: statt offener Extra-Schalen eine dritte verschlossene (ab 81), offen erst ab 301 eine mehr
    if (df === 2) A = lv > 300 ? { s: 1, w: 1 } : { s: 0, w: 0 };
    for (k in B) D[k] = B[k];
    if (B.dann && lv >= B.dann.ab) for (k in B.dann) D[k] = B.dann[k]; // ab diesem Level gelten andere Werte
    var zi = zielZahl(lv);
    var schritte = lv <= 1 ? 1 : lv <= 3 ? 2 : ((lv - 4) % 4 === 3 ? 4 : 3);
    var st = Math.max(1, zi - schritte);
    var offen = Math.min(8, (lv === 1 ? 4 : lv <= 3 ? Math.max(4, D.offen - 1) : D.offen) + A.s);
    var nl = lv < 4 ? 0 : lv < 10 ? 1 : (df === 2 && lv > 80) ? 3 : 2;
    var schloss = [];
    for (var i = 0; i < nl; i++) schloss.push(Math.max(st + 1, Math.min(zi - 1, st + 1 + i + (D.spaet || 0))));
    var mehr = A.s >= 2 ? 1 : 0; // viele Schalen: eine Gruppe mehr je „Neue Münzen“
    return {
      start: st, ziel: zi, offen: offen, schloss: schloss,
      W: D.W + A.w, g: [D.g[0] + mehr, D.g[1] + mehr], s: D.s, hilfe: D.hilfe
    };
  }

  function neu(lv, df, seed) {
    var R = regeln(lv, df), E = einbau(lv), i, j;
    var G = { lv: lv, df: df, rs: seed | 0, r: [], sp: [], eis: [], gs: [], nur: [], top: R.start, st: R.start, zi: R.ziel,
      ex: 0, tu: 0, zg: 0, gb: 0, vs: 0, won: 0, topf: 0, bonus: E.bonus };
    function schale(sp, eis, gs, nur, r) { G.r.push(r || []); G.sp.push(sp); G.eis.push(eis); G.gs.push(gs); G.nur.push(nur); }
    var lo = Math.max(1, R.start - R.W + 1);
    function zahl() { return lo + Math.floor(zufall(G) * (R.start - lo + 1)); }
    // geschlossene Plätze: so viele wie Schlösser (Eis und Geschenk nehmen deren Platz ein, höchstens 3)
    var zuP = Math.min(3, Math.max(R.schloss.length, E.eis + E.gs));
    // nicht mehr als 12 Schalen zum Start (sonst werden die Münzen am Handy zu klein)
    var nur = Math.max(0, Math.min(E.nur, 12 - R.offen - zuP));
    for (i = 0; i < R.offen; i++) schale(0, 0, 0, 0);
    // Schalen mit verdeckten Münzen: 4–7 Münzen, nur die oberste zeigt ihre Zahl
    for (i = 0; i < E.verd && i < R.offen - 1; i++) {
      var n = 4 + Math.floor(zufall(G) * 4), st = [];
      for (j = 0; j < n; j++) st.push(-zahl());
      st[n - 1] = -st[n - 1];
      G.r[i] = st;
    }
    // Zahl-Schalen: zusätzliche Schale mit Schild „nur 5“
    for (i = 0; i < nur; i++) schale(0, 0, 0, Math.max(lo, Math.min(R.ziel - 1, R.start + i)));
    var k = 0;
    for (i = 0; i < E.eis && k < zuP; i++, k++) { // Eis: ein paar Münzen eingefroren, taut nach 4–6 (bzw. 10–14) Verschmelzungen
      var inh = [], m = 3 + Math.floor(zufall(G) * 4), v = Math.min(R.ziel - 1, R.start + (zufall(G) < 0.5 ? 1 : 0));
      for (j = 0; j < m; j++) inh.push(v);
      schale(0, k === 0 ? 4 + Math.floor(zufall(G) * 3) : 10 + Math.floor(zufall(G) * 5), 0, 0, inh);
    }
    for (i = 0; i < E.gs && k < zuP; i++, k++) schale(0, 6 + Math.floor(zufall(G) * 4), 1, 0, [RB, RB]); // Geschenk: 2 Regenbogen
    for (; k < zuP; k++) schale(R.schloss[Math.min(k, R.schloss.length - 1)] || R.start + 1, 0, 0, 0);
    return G;
  }

  // Ältere Spielstände (vor dem Ausbau) bekommen die neuen Felder
  function ergaenze(G) {
    var n = G.r.length;
    ['sp', 'eis', 'gs', 'nur'].forEach(function (k) { if (!(G[k] instanceof Array)) G[k] = []; while (G[k].length < n) G[k].push(0); });
    if (typeof G.topf !== 'number') G.topf = 0;
    if (typeof G.ex !== 'number') G.ex = 0;
    return G;
  }

  function gruppe(r) { // wie viele gleiche Münzen liegen oben?
    var n = r.length; if (!n) return 0;
    var v = r[n - 1], k = 1;
    while (k < n && r[n - 1 - k] === v) k++;
    return k;
  }
  // Nur eine Zahl (plus Regenbogen) in der Schale? → diese Zahl · nur Regenbogen → RB · gemischt/verdeckt → -1
  function rein(r) {
    var v = RB;
    for (var i = 0; i < r.length; i++) {
      var c = r[i];
      if (c < 0) return -1;
      if (c === RB) continue;
      if (v === RB) v = c; else if (c !== v) return -1;
    }
    return v;
  }
  // oberste echte Zahl (Regenbogen darüber zählt nicht); RB, wenn nur Regenbogen drin; null, wenn leer
  function zahlOben(r) {
    for (var i = r.length - 1; i >= 0; i--) if (r[i] !== RB) return r[i];
    return r.length ? RB : null;
  }

  function frei(G) {
    var f = 0;
    for (var t = 0; t < G.r.length; t++) if (!dicht(G, t)) f += CAP - G.r[t].length;
    return f;
  }

  function untergrenze(G) { return Math.max(1, G.top - regeln(G.lv, G.df).W + 1); }

  // Darf Münze c (oben aus einer Schale) auf Schale t?
  function passt(G, c, t) {
    if (G.nur[t] && c !== RB && c !== G.nur[t]) return false;
    var r = G.r[t];
    if (!r.length) return true;
    var o = r[r.length - 1];
    return o === c || o === RB || c === RB;
  }

  function kannZiehen(G, a, b) {
    if (a === b || dicht(G, a) || dicht(G, b)) return 0;
    var ra = G.r[a], rb = G.r[b];
    if (!ra.length) return 0;
    var platz = CAP - rb.length;
    if (platz <= 0) return 0;
    if (!passt(G, ra[ra.length - 1], b)) return 0;
    return Math.min(gruppe(ra), platz);
  }

  function oeffne(G, ev) {
    for (var t = 0; t < G.r.length; t++) {
      if (G.sp[t] && G.sp[t] <= G.top) { G.sp[t] = 0; ev.push({ typ: 'auf', t: t }); }
    }
  }
  // Eis- und Geschenk-Schalen gehen bei jeder Verschmelzung ein Stück auf
  function tauen(G, n, ev) {
    for (var t = 0; t < G.r.length; t++) {
      if (!G.eis[t]) continue;
      G.eis[t] = Math.max(0, G.eis[t] - n);
      if (!G.eis[t]) { ev.push({ typ: G.gs[t] ? 'gesch' : 'taut', t: t }); G.gs[t] = 0; }
    }
  }
  // Liegt oben eine verdeckte Münze, dreht sie sich um
  function aufdecken(G, t, ev) {
    var r = G.r[t];
    if (r.length && r[r.length - 1] < 0) { r[r.length - 1] = -r[r.length - 1]; if (ev) ev.push({ typ: 'zeig', t: t }); }
  }
  // Wohin mit einer geschenkten Regenbogen-Münze? Dahin, wo sie am meisten hilft (am liebsten macht sie eine Schale voll)
  // streng: nur auf eine Schale mit einer einzigen Zahl (sonst -1)
  function rbZiel(G, streng, ohne) {
    var best = -1, bs = -1;
    for (var t = 0; t < G.r.length; t++) {
      if (dicht(G, t) || G.r[t].length >= CAP || (ohne && ohne[t])) continue;
      var r = G.r[t], v = rein(r), s = v > 0 ? 10 + r.length * 10 : r.length ? 1 : 2;
      if (streng && !(v > 0)) continue;
      if (v > 0 && r.length === CAP - 1) s = 1000;
      if (s > bs) { bs = s; best = t; }
    }
    return best;
  }
  function rbSchenken(G, ev) {
    var t = rbZiel(G);
    if (t < 0) return false;
    G.r[t].push(RB);
    ev.push({ typ: 'geben', liste: [{ t: t, v: RB, n: 1 }], gratis: 1 });
    return true;
  }

  // Nach jeder Änderung: volle Schalen verschmelzen, Schlösser öffnen, Eis tauen, kleine Münzen einschmelzen, Sieg prüfen
  function pruefe(G, ev) {
    var neuTop = false, t, r, v, n = 0;
    for (t = 0; t < G.r.length; t++) {
      r = G.r[t];
      if (dicht(G, t) || r.length !== CAP) continue;
      v = rein(r);
      if (v <= 0) continue; // gemischt, verdeckt oder nur Regenbogen
      G.r[t] = [v + 1, v + 1];
      if (G.nur[t]) G.nur[t] = v + 1; // das Schild der Zahl-Schale wandert mit
      G.vs++; n++;
      ev.push({ typ: 'fusion', t: t, v: v });
      if (v + 1 > G.top) { G.top = v + 1; neuTop = true; }
    }
    if (n) tauen(G, n, ev);
    if (!neuTop) return;
    oeffne(G, ev);
    if (G.top >= G.zi) { G.won = 1; ev.push({ typ: 'sieg' }); return; }
    var lo = untergrenze(G), weg = 0;
    for (t = 0; t < G.r.length; t++) {
      r = G.r[t];
      for (var i = r.length - 1; i >= 0; i--) if (schmilzt(r[i], lo)) { r.splice(i, 1); weg++; }
      aufdecken(G, t, null);
      if (G.nur[t] && G.nur[t] < lo) G.nur[t] = lo;
    }
    if (weg) {
      // 09.12. (sein Wunsch): nicht mehr still verschwinden – die Münzen fliegen sichtbar in den Regenbogen
      G.topf = (G.topf | 0) + weg;
      ev.push({ typ: 'weg', lo: lo, n: weg, topf: G.topf });
      while (G.topf >= TOPF) { if (!rbSchenken(G, ev)) break; G.topf -= TOPF; ev[ev.length - 1].rest = G.topf; }
      pruefe(G, ev);
    }
  }

  function ziehen(G, a, b) {
    var n = kannZiehen(G, a, b), ev = [];
    if (!n) return ev;
    var ra = G.r[a], v = ra[ra.length - 1];
    ra.length -= n;
    for (var i = 0; i < n; i++) G.r[b].push(v);
    G.zg++;
    ev.push({ typ: 'zug', a: a, b: b, n: n, v: v });
    aufdecken(G, a, ev);
    pruefe(G, ev);
    return ev;
  }

  function geben(G) {
    var R = regeln(G.lv, G.df), E = einbau(G.lv), ev = [], liste = [], benutzt = {};
    var hi = G.top, lo = Math.max(1, hi - R.W + 1);
    var k = R.g[0] + Math.floor(zufall(G) * (R.g[1] - R.g[0] + 1));
    for (var i = 0; i < k; i++) {
      var v, n, x, sum = 0, rbT = -1;
      // ab und zu eine Regenbogen-Münze – aber nur, wenn sie auf eine Schale mit einer einzigen Zahl fallen kann
      if (E.rb && zufall(G) < E.rb && (rbT = rbZiel(G, true, benutzt)) >= 0) { v = RB; n = 1; }
      else {
        // Zahl: kleine Zahlen kommen öfter als große
        for (v = lo; v <= hi; v++) sum += hi - v + 1;
        x = zufall(G) * sum;
        for (v = lo; v <= hi; v++) { x -= hi - v + 1; if (x < 0) break; }
        if (v > hi) v = hi;
        n = R.s[0] + Math.floor(zufall(G) * (R.s[1] - R.s[0] + 1));
      }
      var kand = [], pass = [], leer = [], t;
      for (t = 0; t < G.r.length; t++) {
        if (dicht(G, t) || benutzt[t] || G.r[t].length >= CAP) continue;
        if (G.nur[t] && v !== RB && v !== G.nur[t]) continue;
        kand.push(t);
        if (!G.r[t].length) leer.push(t);
        else if (v !== RB && zahlOben(G.r[t]) === v) pass.push(t);
      }
      if (!kand.length) break;
      var wahl = kand;
      if (v === RB) t = rbT;
      else {
        if (zufall(G) < R.hilfe) { if (pass.length) wahl = pass; else if (leer.length) wahl = leer; }
        t = wahl[Math.floor(zufall(G) * wahl.length)];
      }
      n = Math.min(n, CAP - G.r[t].length);
      for (var j = 0; j < n; j++) G.r[t].push(v);
      benutzt[t] = 1;
      liste.push({ t: t, v: v, n: n });
    }
    G.gb++;
    ev.push({ typ: 'geben', liste: liste });
    pruefe(G, ev);
    return ev;
  }

  function hammer(G, t) {
    var r = G.r[t], n = gruppe(r);
    if (dicht(G, t) || !n) return 0;
    r.length -= n;
    aufdecken(G, t, null);
    return n;
  }

  function extraSchacht(G) {
    if (G.ex >= 2) return false;
    G.r.push([]); G.sp.push(0); G.eis.push(0); G.gs.push(0); G.nur.push(0); G.ex++;
    return true;
  }

  // Turbo „Aufräumen“: alles nach Zahlen sortieren (verdeckte drehen sich um), Regenbogen macht Zehner voll,
  // volle Zehner verschmelzen, sauber verteilen. Geschlossene Schalen bleiben, wie sie sind.
  function aufraeumen(G) {
    var ev = [], cnt = {}, t, i, v, maxV = 0, neuTop = false, rbs = 0, nf = 0, offen = [], weg = 0;
    for (t = 0; t < G.r.length; t++) {
      if (dicht(G, t)) continue;
      offen.push(t);
      for (i = 0; i < G.r[t].length; i++) {
        var c = G.r[t][i];
        if (c === RB) { rbs++; continue; }
        v = wert(c); cnt[v] = (cnt[v] || 0) + 1; if (v > maxV) maxV = v;
      }
      G.r[t] = [];
    }
    while (rbs > 0) { // Regenbogen dahin, wo am wenigsten bis zum Zehner fehlt
      var bv = -1, fehlt = CAP + 1;
      for (v in cnt) { var f = CAP - (cnt[v] % CAP); if (cnt[v] && f <= rbs && (f < fehlt || (f === fehlt && +v > bv))) { fehlt = f; bv = +v; } }
      if (bv < 0) break;
      cnt[bv] += fehlt; rbs -= fehlt;
    }
    for (v = 1; v <= maxV + 3; v++) {
      while ((cnt[v] || 0) >= CAP) {
        cnt[v] -= CAP; cnt[v + 1] = (cnt[v + 1] || 0) + 2; G.vs++; nf++;
        if (v + 1 > maxV) maxV = v + 1;
        if (v + 1 > G.top) { G.top = v + 1; neuTop = true; }
      }
    }
    if (neuTop) {
      oeffne(G, ev);
      if (G.top >= G.zi) G.won = 1;
      else {
        var lo = untergrenze(G);
        for (v in cnt) if (+v < lo) { weg += cnt[v]; delete cnt[v]; }
        for (t = 0; t < G.r.length; t++) if (G.nur[t] && G.nur[t] < lo) G.nur[t] = lo;
      }
    }
    var gr = [];
    for (v in cnt) if (cnt[v] > 0) gr.push({ v: +v, n: cnt[v] });
    gr.sort(function (a, b) { return b.n - a.n || b.v - a.v; });
    if (rbs) gr.push({ v: RB, n: rbs });
    function darf(o, w) { return !G.nur[o] || w === RB || G.nur[o] === w; }
    for (i = 0; i < gr.length; i++) {
      var g = gr[i], best = -1, k, o, rest = g.n;
      for (k = 0; k < offen.length && best < 0; k++) { o = offen[k]; if (G.nur[o] && G.nur[o] === g.v && !G.r[o].length) best = o; } // Zahl-Schale zuerst
      for (k = 0; k < offen.length && best < 0; k++) { o = offen[k]; if (!G.nur[o] && !G.r[o].length) best = o; }
      if (best < 0) { // kein leerer mehr: dahin, wo am meisten Platz ist
        var bp = -1;
        for (k = 0; k < offen.length; k++) {
          o = offen[k]; if (!darf(o, g.v)) continue;
          var p = CAP - G.r[o].length;
          if (p >= g.n && p > bp) { bp = p; best = o; }
        }
      }
      if (best >= 0) { for (k = 0; k < g.n; k++) G.r[best].push(g.v); }
      else { // aufteilen
        for (k = 0; k < offen.length && rest > 0; k++) {
          o = offen[k]; if (!darf(o, g.v)) continue;
          while (rest > 0 && G.r[o].length < CAP) { G.r[o].push(g.v); rest--; }
        }
      }
    }
    ev.unshift({ typ: 'neu' });
    if (nf) tauen(G, nf, ev);
    if (weg) { // eingeschmolzene füllen den Regenbogen (die geschenkte Münze liegt gleich mit drin)
      G.topf = (G.topf | 0) + weg;
      while (G.topf >= TOPF) { var z = rbZiel(G); if (z < 0) break; G.r[z].push(RB); G.topf -= TOPF; }
    }
    if (G.won) ev.push({ typ: 'sieg' });
    return ev;
  }

  // Einfacher Auto-Spieler: bester sinnvoller Zug oder null (dann „Neue Münzen“)
  function besterZug(G) {
    var best = null, bs = -1, a, b, c;
    for (a = 0; a < G.r.length; a++) {
      if (dicht(G, a)) continue;
      var ra = G.r[a]; if (!ra.length) continue;
      var n = gruppe(ra), v = ra[ra.length - 1], ra0 = rein(ra), reinA = v !== RB && ra0 === v;
      for (b = 0; b < G.r.length; b++) {
        if (b === a || dicht(G, b)) continue;
        var rb = G.r[b], s = -1, platz = CAP - rb.length;
        if (platz <= 0 || !passt(G, v, b)) continue;
        if (v === RB) { // Regenbogen: nur in eine Schale mit einer einzigen Zahl – am liebsten, wo sie voll wird
          var w = rein(rb);
          if (!(w > 0)) continue;
          if (rb.length + Math.min(n, platz) >= CAP) s = 100;
          else if (ra0 < 0) s = 12 + rb.length; // aus einer gemischten Schale heraus: macht dort Platz
          else continue;
        } else if (!rb.length) {
          if (reinA) continue;
          s = 10 + n * 0.5;
          var unter = ra[ra.length - n - 1];
          for (c = 0; c < G.r.length; c++) {
            if (c !== a && c !== b && !dicht(G, c) && G.r[c].length && G.r[c].length < CAP &&
              G.r[c][G.r[c].length - 1] === unter && passt(G, unter, c)) { s += 15; break; }
          }
        } else {
          var ob = zahlOben(rb);
          if (ob !== v && ob !== RB) continue; // oben Regenbogen auf einer anderen Zahl: lieber nicht
          var nb = gruppe(rb), rbw = rein(rb), reinB = rbw === v || rbw === RB;
          if (n <= platz) {
            if (reinA && !reinB) continue;
            s = 50 + (reinB ? 20 : 0) + nb + (reinA ? 5 : 0);
            if (reinB && rb.length + n === CAP) s = 100;
          } else if (reinB) s = 90;
        }
        if (s > bs) { bs = s; best = { a: a, b: b }; }
      }
    }
    return best;
  }

  function sim(lv, df, seed) {
    var G = neu(lv, df, seed == null ? 1 : seed), n = 0;
    while (!G.won && n++ < 30000) {
      var z = besterZug(G);
      if (z) ziehen(G, z.a, z.b);
      else if (frei(G) > 0) geben(G);
      else break;
    }
    return { gewonnen: !!G.won, fest: !G.won, zuege: G.zg, geben: G.gb, fusionen: G.vs, schalen: G.r.length,
      sekunden: Math.round(G.zg * 3.5 + G.gb * 4 + G.vs * 1.2) }; // geschätzt: gemütliches Tempo
  }

  // Viele Durchläufe: je Level Quote „ohne Turbo geschafft“ und mittlere Dauer
  function simReihe(df, von, bis, seeds, schritt) {
    var aus = [];
    for (var lv = von; lv <= bis; lv += (schritt || 1)) {
      var ok = 0, sek = 0, zg = 0, gb = 0;
      for (var s = 1; s <= seeds; s++) {
        var e = sim(lv, df, s * 7919 + lv * 131 + df);
        if (e.gewonnen) { ok++; sek += e.sekunden; zg += e.zuege; gb += e.geben; }
      }
      aus.push({ level: lv, ziel: zielZahl(lv), quote: Math.round(100 * ok / seeds),
        minuten: ok ? Math.round(sek / ok / 6) / 10 : 0, zuege: ok ? Math.round(zg / ok) : 0, geben: ok ? Math.round(gb / ok) : 0 });
    }
    return aus;
  }
  /* =====================================================================
     2. FARBEN UND MÜNZEN ZEICHNEN
     ===================================================================== */

  var PAL = {
    klassisch: [[22, 64, 50], [210, 14, 76], [45, 90, 54], [212, 60, 56], [150, 46, 44], [4, 68, 55], [268, 50, 62], [184, 62, 45], [338, 68, 72], [220, 10, 36], [28, 92, 56], [82, 56, 50]],
    edel: [[352, 78, 50], [212, 80, 52], [145, 68, 40], [40, 92, 54], [278, 62, 56], [178, 70, 44], [322, 70, 66], [18, 88, 54], [58, 85, 52], [238, 60, 60], [0, 0, 24], [195, 30, 88]],
    bonbon: [[342, 90, 74], [195, 85, 70], [50, 95, 68], [125, 60, 68], [272, 80, 78], [20, 95, 70], [165, 65, 66], [300, 70, 76], [80, 70, 66], [225, 85, 76], [0, 80, 66], [35, 60, 82]],
    pastell: [[20, 70, 74], [205, 60, 74], [130, 45, 70], [48, 85, 72], [280, 45, 76], [350, 65, 78], [175, 45, 66], [30, 40, 62], [235, 50, 78], [95, 45, 68], [320, 45, 70], [0, 0, 70]]
  };
  var SCHRIFT = 'system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';

  function farbe(v, sorte) { var p = PAL[sorte] || PAL.klassisch; return p[(v - 1) % p.length]; }
  function hsl(c, dl, a) {
    var l = Math.max(4, Math.min(97, c[2] + (dl || 0)));
    return 'hsla(' + c[0] + ',' + c[1] + '%,' + l + '%,' + (a == null ? 1 : a) + ')';
  }
  function hell(c) { return c[2] >= 58 || (c[0] > 38 && c[0] < 100 && c[2] >= 50); }

  // Münze hochkant, von vorn gesehen (leicht nach hinten gelehnt): Fläche als Ellipse rx × ry, darüber schaut der
  // obere Rand (Dicke th) mit Riffelung hervor. Ursprung oben links, Größe 2·rx × (2·ry + th).
  // band > 0: nur ein Streifen oben (so hoch) bleibt über der Münze davor sichtbar – die Zahl steht dort.
  // band = 0: ganze Fläche sichtbar, Zahl groß in der Mitte.
  function maleFront(x, rx, ry, th, v, sorte, band) {
    var rb = v === RB, vd = v < 0; // Regenbogen-Münze / verdeckte Münze
    if (rb || vd) sorte = 'klassisch';
    var c = rb ? [45, 30, 86] : vd ? [32, 24, 50] : farbe(v, sorte), cy = ry + th, i, a, g, lw = Math.max(0.6, ry * 0.025);
    // --- oberer Rand (Mantel), schaut über der Fläche hervor ---
    g = x.createLinearGradient(0, 0, 0, th * 2 + 2);
    g.addColorStop(0, hsl(c, 26)); g.addColorStop(0.5, hsl(c, 2)); g.addColorStop(1, hsl(c, -30));
    x.beginPath(); x.ellipse(rx, ry, rx - 0.3, ry - 0.3, 0, 0, 6.2832);
    x.fillStyle = g; x.fill();
    x.save(); x.clip();
    for (a = 196, i = 0; a <= 344; a += 6, i++) { // Riffelung folgt der Rundung
      var px = rx + (rx - 0.5) * Math.cos(a * Math.PI / 180), py = ry + (ry - 0.5) * Math.sin(a * Math.PI / 180);
      if (sorte === 'bonbon') { if (i % 3 === 0) { x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = lw * 3; x.beginPath(); x.moveTo(px, py - 1); x.lineTo(px, py + th + 1); x.stroke(); } }
      else if (sorte === 'edel') { if (i % 2 === 0) { x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = lw * 2; x.beginPath(); x.moveTo(px, py - 1); x.lineTo(px, py + th + 1); x.stroke(); } }
      else {
        x.strokeStyle = 'rgba(0,0,0,.32)'; x.lineWidth = lw; x.beginPath(); x.moveTo(px, py - 1); x.lineTo(px, py + th + 1); x.stroke();
        x.strokeStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.moveTo(px + lw, py - 1); x.lineTo(px + lw, py + th + 1); x.stroke();
      }
    }
    x.restore();
    // klare Kanten, damit man jede Münze einzeln zählen kann
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = Math.max(1, ry * 0.03);
    x.beginPath(); x.ellipse(rx, ry + x.lineWidth, rx - 2, ry - 2, 0, Math.PI * 1.08, Math.PI * 1.92); x.stroke();
    x.strokeStyle = hsl(c, -52, 0.95); x.lineWidth = Math.max(1.2, ry * 0.045);
    x.beginPath(); x.ellipse(rx, ry, rx - 0.6, ry - 0.6, 0, Math.PI, Math.PI * 2); x.stroke();
    // --- Fläche: erhöhter Rand, vertieftes Feld ---
    g = x.createLinearGradient(0, th, rx * 2, th + ry * 2);
    g.addColorStop(0, hsl(c, 30)); g.addColorStop(0.5, hsl(c, 12)); g.addColorStop(1, hsl(c, -8));
    x.beginPath(); x.ellipse(rx, cy, rx - 0.3, ry - 0.3, 0, 0, 6.2832);
    x.fillStyle = g; x.fill();
    x.strokeStyle = hsl(c, -42); x.lineWidth = Math.max(1, ry * 0.03); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.65)'; x.lineWidth = Math.max(1, ry * 0.03);
    x.beginPath(); x.ellipse(rx, cy, rx * 0.9, ry * 0.9, 0, 0, 6.2832); x.stroke();
    g = x.createLinearGradient(0, cy - ry * 0.8, 0, cy + ry * 0.8);
    g.addColorStop(0, hsl(c, -5)); g.addColorStop(1, hsl(c, 17));
    x.beginPath(); x.ellipse(rx, cy, rx * 0.77, ry * 0.77, 0, 0, 6.2832); x.fillStyle = g; x.fill();
    x.save(); x.clip();
    if (sorte === 'bonbon') {
      x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = ry * 0.14;
      for (i = -3; i < 6; i++) { x.beginPath(); x.moveTo(i * ry * 0.45, th + ry * 2); x.lineTo(i * ry * 0.45 + ry, th); x.stroke(); }
    } else if (sorte === 'edel') {
      x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 0.9; x.beginPath();
      for (i = 0; i < 8; i++) { a = i * Math.PI / 4 + 0.3; x.moveTo(rx, cy); x.lineTo(rx + Math.cos(a) * rx, cy + Math.sin(a) * ry); }
      x.stroke();
      x.fillStyle = 'rgba(255,255,255,.14)'; x.beginPath(); x.moveTo(rx, cy); x.lineTo(0, th); x.lineTo(rx * 1.2, th); x.closePath(); x.fill();
    }
    x.restore();
    x.strokeStyle = hsl(c, -30, 0.7); x.lineWidth = 1.1;
    x.beginPath(); x.ellipse(rx, cy, rx * 0.77, ry * 0.77, 0, Math.PI * 0.75, Math.PI * 1.75); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.75)';
    x.beginPath(); x.ellipse(rx, cy, rx * 0.77, ry * 0.77, 0, -Math.PI * 0.25, Math.PI * 0.75); x.stroke();
    x.beginPath(); x.ellipse(rx * 0.62, cy - ry * 0.55, rx * 0.26, ry * 0.15, -0.35, 0, 6.2832);
    x.fillStyle = 'rgba(255,255,255,.42)'; x.fill();
    if (rb) { // Regenbogen über Rand und Fläche
      x.save();
      x.beginPath(); x.ellipse(rx, ry, rx - 0.3, ry - 0.3, 0, 0, 6.2832); x.ellipse(rx, cy, rx - 0.3, ry - 0.3, 0, 0, 6.2832); x.clip();
      g = x.createLinearGradient(0, 0, rx * 2, th + ry * 2);
      var RBF = ['#ff5a5a', '#ffa53a', '#ffe14a', '#62d36a', '#4aa8ff', '#a46cff'];
      for (i = 0; i < RBF.length; i++) g.addColorStop(i / (RBF.length - 1), RBF[i]);
      x.globalAlpha = 0.74; x.fillStyle = g; x.fillRect(0, 0, rx * 2, th + ry * 2);
      x.restore();
      x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = Math.max(1, ry * 0.035);
      x.beginPath(); x.ellipse(rx, cy, rx * 0.77, ry * 0.77, 0, 0, 6.2832); x.stroke();
      x.strokeStyle = 'rgba(90,40,120,.55)'; x.lineWidth = Math.max(1, ry * 0.03);
      x.beginPath(); x.ellipse(rx, cy, rx - 0.6, ry - 0.6, 0, 0, 6.2832); x.stroke();
    }
    if (band) { // Schatten der Münze, die davor steht
      g = x.createLinearGradient(0, band * 0.55, 0, band * 1.05);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)');
      x.save(); x.beginPath(); x.ellipse(rx, cy, rx - 0.3, ry - 0.3, 0, 0, 6.2832); x.clip();
      x.fillStyle = g; x.fillRect(0, band * 0.55, rx * 2, band * 0.6); x.restore();
    }
    // --- Zahl: vertieft mit Kantenlicht ---
    var txt = vd ? '?' : String(v), fs, ny, maxW, kmax;
    if (band) {
      fs = Math.min(band * 1.08, ry * 0.74); ny = Math.min(band * 0.53, th + ry * 0.36);
      var dy = Math.min(0.97, Math.abs(cy - ny) / ry);
      maxW = 2 * rx * Math.sqrt(1 - dy * dy) * 0.86; kmax = 1;
    } else { fs = Math.min(ry * 1.0, rx * 0.95); ny = cy; maxW = rx * 1.45; kmax = 0.9; }
    if (rb) { // statt einer Zahl ein weißer Stern
      var sr = band ? Math.min(fs * 0.5, ry * 0.42) : ry * 0.56;
      x.save(); x.translate(rx, ny); x.beginPath();
      for (i = 0; i < 10; i++) { var rr = i % 2 ? sr * 0.46 : sr, an = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
      x.closePath(); x.lineJoin = 'round'; x.lineWidth = Math.max(1.4, sr * 0.16); x.strokeStyle = 'rgba(90,40,120,.9)'; x.stroke();
      x.fillStyle = '#fff'; x.fill();
      x.restore();
      return;
    }
    x.font = '800 ' + fs + 'px ' + SCHRIFT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    var kl = Math.max(0.8, fs * 0.06), k = Math.min(kmax, maxW / Math.max(1, x.measureText(txt).width));
    x.save(); x.translate(rx, ny + fs * 0.04); x.scale(k, 1);
    if (hell(c)) {
      x.lineWidth = Math.max(2, fs * 0.17); x.strokeStyle = 'rgba(255,255,255,.6)'; x.strokeText(txt, 0, 0);
      x.fillStyle = 'rgba(255,255,255,.95)'; x.fillText(txt, kl * 0.5, kl);
      x.fillStyle = 'hsl(' + c[0] + ',' + Math.min(70, c[1]) + '%,13%)'; x.fillText(txt, 0, 0);
    } else {
      x.lineWidth = Math.max(2, fs * 0.2); x.strokeStyle = hsl(c, -40, 0.92); x.strokeText(txt, 0, 0);
      x.fillStyle = 'rgba(0,0,0,.55)'; x.fillText(txt, kl * 0.5, kl);
      x.fillStyle = '#fff'; x.fillText(txt, 0, 0);
    }
    x.restore();
  }

  function miniHTML(v, sorte) {
    if (v === RB) return '<span class="mt-mini" style="background:linear-gradient(135deg,#ff5a5a,#ffa53a,#ffe14a,#62d36a,#4aa8ff,#a46cff);color:#fff;text-shadow:0 1px 2px #5a2878">★</span>';
    var c = farbe(v, sorte);
    return '<span class="mt-mini" style="background:radial-gradient(circle at 35% 30%,' + hsl(c, 24) + ',' + hsl(c, 0) + ' 60%,' + hsl(c, -18) + ');color:' +
      (hell(c) ? 'hsl(' + c[0] + ',60%,14%)' : '#fff') + '">' + v + '</span>';
  }

  function rundRecht(x, X, Y, W, H, ro, ru) {
    x.beginPath();
    x.moveTo(X + ro, Y); x.lineTo(X + W - ro, Y); x.arcTo(X + W, Y, X + W, Y + ro, ro);
    x.lineTo(X + W, Y + H - ru); x.arcTo(X + W, Y + H, X + W - ru, Y + H, ru);
    x.lineTo(X + ru, Y + H); x.arcTo(X, Y + H, X, Y + H - ru, ru);
    x.lineTo(X, Y + ro); x.arcTo(X, Y, X + ro, Y, ro);
    x.closePath();
  }

  /* =====================================================================
     3. BELOHNUNGEN
     ===================================================================== */

  var FREI = [
    { ab: 0, art: 'sorte', id: 'klassisch', name: 'Klassische Münzen', sym: 'm', text: 'Kupfer, Silber, Gold' },
    { ab: 0, art: 'bg', id: 'holz', name: 'Holztisch', sym: 'linear-gradient(#dba565,#8a5426)', text: 'warm und gemütlich' },
    { ab: 8, art: 'bg', id: 'samt', name: 'Grüner Samt', sym: 'radial-gradient(#40a06a,#0d3d23)', text: 'wie am Spieltisch' },
    { ab: 18, art: 'sorte', id: 'edel', name: 'Edelstein-Münzen', sym: 'm', text: 'funkelnd und bunt' },
    { ab: 30, art: 'bg', id: 'truhe', name: 'Schatztruhe', sym: 'linear-gradient(#73401c 55%,#e0a030)', text: 'dunkles Holz, goldener Schein' },
    { ab: 45, art: 'sorte', id: 'bonbon', name: 'Bonbon-Münzen', sym: 'm', text: 'zuckersüß gestreift' },
    // 09.12.: mehr zum Freischalten, weil es jetzt tausende Level gibt
    { ab: 90, art: 'bg', id: 'nacht', name: 'Sternenhimmel', sym: 'radial-gradient(#3a4f8a,#0c1430)', text: 'Silber unter Sternen' },
    { ab: 140, art: 'sorte', id: 'pastell', name: 'Pastell-Münzen', sym: 'm', text: 'zart und freundlich' },
    { ab: 200, art: 'bg', id: 'wiese', name: 'Sommerwiese', sym: 'linear-gradient(#9fd86a,#4f9a2c)', text: 'Körbe im Gras' }
  ];
  var STERNE_JE_STUFE = 6;

  // Eigene kleine Zeichnungen statt neuer Emoji (alte Geräte zeigen sonst leere Kästchen)
  function svg(inh) { return '<svg class="mt-ik" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true">' + inh + '</svg>'; }
  var IK = {
    muenze: svg('<circle cx="12" cy="12" r="10" fill="#f6c232" stroke="#9a6208" stroke-width="1.6"/><circle cx="12" cy="12" r="6.4" fill="none" stroke="#b97f10" stroke-width="1.4"/><path d="M7 7.5a7 7 0 0 1 5-2.3" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>'),
    zurueck: svg('<path d="M9.5 4.5 3.5 10.5l6 6M4 10.5h10.5a5.5 5.5 0 0 1 0 11H11" fill="none" stroke="#1f4f8a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
    plus: svg('<path d="M12 4v16M4 12h16" fill="none" stroke="#256b14" stroke-width="4" stroke-linecap="round"/>'),
    hammer: svg('<g transform="rotate(-38 12 12)"><rect x="10.4" y="8" width="3.2" height="14.5" rx="1.4" fill="#8a5426"/><rect x="4.5" y="2.5" width="15" height="7.5" rx="1.8" fill="#5d6672" stroke="#333a44" stroke-width="1"/><rect x="6" y="3.6" width="12" height="1.8" rx=".9" fill="#fff" opacity=".45"/></g>'),
    regenbogen: svg('<g fill="none" stroke-linecap="round" stroke-width="2.9"><path d="M1.8 18.5a10.2 10.2 0 0 1 20.4 0" stroke="#ff4d4d"/><path d="M4.8 18.5a7.2 7.2 0 0 1 14.4 0" stroke="#ffb02e"/><path d="M7.8 18.5a4.2 4.2 0 0 1 8.4 0" stroke="#3fbf5a"/><path d="M10.6 18.5a1.4 1.4 0 0 1 2.8 0" stroke="#3a8cf0"/></g>'),
    besen: svg('<path d="M20.5 3 12 11.5" stroke="#8a5426" stroke-width="2.6" stroke-linecap="round"/><path d="M9.6 9.4l5 5-4.2 6.8L2.8 13.6z" fill="#f2c230" stroke="#9a6208" stroke-width="1.2" stroke-linejoin="round"/><path d="M6.2 13.4l4.4 4.4M8.4 11.6l4.2 4.2" stroke="#9a6208" stroke-width="1" stroke-linecap="round"/><path d="M9.2 8.6l6.2 6.2" stroke="#6a4bb0" stroke-width="2.4" stroke-linecap="round"/>')
  };
  function symHTML(f) {
    if (f.art === 'bg') return '<span class="mt-farb" style="background:' + f.sym + '"></span>';
    var c = farbe(f.id === 'klassisch' ? 3 : f.id === 'edel' ? 2 : 1, f.id);
    return '<span class="mt-farb mt-rund" style="background:radial-gradient(circle at 35% 30%,' + hsl(c, 24) + ',' + hsl(c, 0) + ' 60%,' + hsl(c, -18) + ')"></span>';
  }

  /* =====================================================================
     4. AUSSEHEN (CSS)
     ===================================================================== */

  var CSS = [
    '.mt-root{position:absolute;left:0;top:0;right:0;bottom:0;display:flex;flex-direction:column;overflow:hidden;font-family:' + SCHRIFT + ';color:#3b2412;touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;-webkit-text-size-adjust:100%;--u:1}',
    '.mt-root *{box-sizing:border-box}',
    '.mt-root button{font-family:inherit;color:inherit;touch-action:manipulation;cursor:pointer;border:0;margin:0;-webkit-appearance:none;appearance:none}',
    '.mt-root button:focus-visible{outline:3px solid #fff;outline-offset:2px}',
    '.mt-bg-holz{background-color:#b9793f;background-image:repeating-linear-gradient(91deg,rgba(80,42,14,0) 0,rgba(80,42,14,0) 17px,rgba(80,42,14,.13) 18px,rgba(255,225,175,.07) 20px,rgba(80,42,14,0) 34px),repeating-linear-gradient(89deg,rgba(60,30,10,.06) 0,rgba(60,30,10,.06) 2px,transparent 2px,transparent 7px),radial-gradient(130% 90% at 50% 30%,#dba565 0%,#b6773b 55%,#7a4820 100%)}',
    '.mt-bg-samt{background-color:#1f6b40;background-image:radial-gradient(rgba(255,255,255,.055) 1px,transparent 1.6px),radial-gradient(130% 90% at 50% 32%,#40a06a 0%,#1f6e42 55%,#0d3d23 100%);background-size:6px 6px,100% 100%}',
    '.mt-bg-truhe{background-color:#4a2410;background-image:radial-gradient(90% 46% at 50% 108%,rgba(255,205,80,.6),rgba(255,180,50,.18) 55%,transparent 75%),repeating-linear-gradient(0deg,rgba(0,0,0,.3) 0,rgba(0,0,0,.3) 3px,transparent 3px,transparent 86px),repeating-linear-gradient(90deg,rgba(255,200,120,.04) 0,rgba(255,200,120,.04) 3px,transparent 3px,transparent 11px),linear-gradient(#73401c,#3a1b09)}',
    '.mt-bg-nacht{background-color:#141c3c;background-image:radial-gradient(1.2px 1.2px at 12% 18%,#fff,transparent),radial-gradient(1px 1px at 72% 12%,#fff,transparent),radial-gradient(1.4px 1.4px at 38% 42%,#fff8d0,transparent),radial-gradient(1px 1px at 86% 54%,#fff,transparent),radial-gradient(1.2px 1.2px at 22% 76%,#fff,transparent),radial-gradient(1px 1px at 60% 86%,#dfe8ff,transparent),radial-gradient(130% 90% at 50% 30%,#3a4f8a 0%,#1c2a5a 55%,#0c1430 100%);background-size:220px 260px,220px 260px,220px 260px,220px 260px,220px 260px,220px 260px,100% 100%}',
    '.mt-bg-wiese{background-color:#5aa233;background-image:radial-gradient(circle at 20% 30%,rgba(255,255,255,.7) 0 2px,transparent 3px),radial-gradient(circle at 70% 60%,rgba(255,220,80,.8) 0 2px,transparent 3px),radial-gradient(circle at 45% 85%,rgba(255,150,190,.75) 0 2px,transparent 3px),repeating-linear-gradient(100deg,rgba(40,90,20,.1) 0 2px,transparent 2px 9px),radial-gradient(130% 90% at 50% 25%,#b5e27a 0%,#6fb33e 55%,#3d7a1f 100%);background-size:90px 90px,120px 110px,100px 130px,100% 100%,100% 100%}',
    /* Kopf */
    '.mt-hud{flex:none;padding:calc(5px*var(--u)) calc(8px*var(--u)) 0;display:flex;gap:calc(6px*var(--u));align-items:stretch}',
    '.mt-k{min-height:48px;height:calc(48px*var(--u));padding:0 calc(12px*var(--u));border-radius:calc(14px*var(--u));border:1px solid #c9a05c;background:linear-gradient(#fffdf6,#f9eac6 50%,#efd7a3 51%,#f4e0b4);box-shadow:inset 0 2px 0 #fff,inset 0 -3px 5px rgba(150,100,30,.22),0 3px 0 #96652a,0 7px 10px rgba(0,0,0,.38);text-shadow:0 1px 0 rgba(255,255,255,.8);font-weight:700;font-size:calc(16px*var(--u));color:#4a2c12;display:flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap}',
    '.mt-k:active{transform:translateY(2px);box-shadow:inset 0 2px 0 #fff,0 1px 0 #96652a,0 2px 4px rgba(0,0,0,.3)}',
    '.mt-mehr{flex:none;min-height:0;height:calc(38px*var(--u));padding:0 calc(10px*var(--u));font-size:calc(14.5px*var(--u));border-radius:calc(12px*var(--u));gap:4px}',
    '.mt-zr{font-size:1.3em;line-height:1}',
    '.mt-hud2{flex:1;min-width:0;cursor:pointer;background:linear-gradient(#35190a,#5e3718);border:2px solid #c9952c;border-radius:calc(12px*var(--u));padding:0 calc(8px*var(--u));color:#fff3d6;display:flex;align-items:center;gap:calc(6px*var(--u));font-size:calc(14px*var(--u));font-weight:700;box-shadow:inset 0 3px 7px rgba(0,0,0,.65),0 2px 5px rgba(0,0,0,.35)}',
    '.mt-lvl{white-space:nowrap}.mt-zielw{flex:none}',
    '.mt-mini{display:inline-flex;flex:none;width:1.75em;height:1.75em;border-radius:50%;align-items:center;justify-content:center;font-weight:800;box-shadow:inset 0 0 0 2px rgba(255,255,255,.45),inset 0 -2px 3px rgba(0,0,0,.3),0 1px 3px rgba(0,0,0,.5)}',
    '.mt-bar{flex:1;min-width:0;height:calc(22px*var(--u));border-radius:99px;background:rgba(0,0,0,.4);position:relative;overflow:hidden;box-shadow:inset 0 2px 3px rgba(0,0,0,.55)}',
    '.mt-fill{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(#fff3b0,#ffd24a 45%,#ec9d12);border-radius:99px;transition:width .5s ease;box-shadow:inset 0 2px 0 rgba(255,255,255,.7),inset 0 -2px 3px rgba(150,70,0,.4)}',
    '.mt-bartxt{position:absolute;left:0;right:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center;gap:5px;font-size:calc(13.5px*var(--u));font-weight:700;color:#fff;text-shadow:0 1px 2px #000,0 0 4px rgba(0,0,0,.8)}',
    /* Brett */
    '.mt-brett{flex:1;position:relative;min-height:0}',
    '.mt-cv{position:absolute;left:0;top:0;display:block;touch-action:manipulation}',
    '.mt-hint{position:absolute;left:8px;right:8px;bottom:2px;display:flex;justify-content:center;pointer-events:none}',
    '.mt-hint span{background:rgba(44,24,8,.86);color:#fff6dc;font-weight:700;font-size:calc(15.5px*var(--u));line-height:1.25;padding:calc(6px*var(--u)) calc(14px*var(--u));border-radius:calc(16px*var(--u));text-align:center;box-shadow:0 2px 8px rgba(0,0,0,.35);max-width:100%}',
    '.mt-hint span:empty{display:none}',
    /* unten */
    '.mt-unten{flex:none;background:linear-gradient(rgba(20,8,0,0),rgba(20,8,0,.36));padding:calc(6px*var(--u)) calc(6px*var(--u)) calc(8px*var(--u));display:flex;flex-direction:column;align-items:center;gap:calc(8px*var(--u))}',
    '.mt-geben{min-height:48px;height:calc(58px*var(--u));width:78%;max-width:calc(330px*var(--u));border-radius:99px;font-size:calc(22px*var(--u));font-weight:800;color:#5a3300;border:2px solid #fff3b8;background:linear-gradient(rgba(255,255,255,.7),rgba(255,255,255,0) 47%),linear-gradient(#ffe88a,#f6bd35 55%,#e2931a);box-shadow:inset 0 -4px 7px rgba(150,70,0,.35),0 0 0 1px #a3610c,0 6px 0 #9a5a0a,0 12px 16px rgba(0,0,0,.45);text-shadow:0 1px 0 rgba(255,255,255,.6)}',
    '.mt-geben:active{transform:translateY(4px);box-shadow:inset 0 -4px 7px rgba(150,70,0,.35),0 0 0 1px #a3610c,0 2px 0 #9a5a0a,0 4px 6px rgba(0,0,0,.4)}',
    '.mt-puls{animation:mt-puls 1.3s ease-in-out infinite}',
    '@keyframes mt-puls{0%,100%{filter:brightness(1)}50%{filter:brightness(1.13);transform:scale(1.045)}}',
    '.mt-turbos{display:flex;justify-content:space-around;width:100%;max-width:calc(440px*var(--u))}',
    '.mt-turbo{background:none;display:flex;flex-direction:column;align-items:center;gap:calc(3px*var(--u));flex:1;min-width:0;padding:0;position:relative}',
    '.mt-tk{width:calc(50px*var(--u));height:calc(50px*var(--u));border-radius:50%;font-size:calc(24px*var(--u));display:flex;align-items:center;justify-content:center;border:2px solid rgba(255,255,255,.92);box-shadow:inset 0 -5px 7px rgba(0,0,0,.25),0 0 0 1px var(--k),0 5px 0 var(--k),0 10px 12px rgba(0,0,0,.42);background:radial-gradient(ellipse 72% 40% at 50% 14%,rgba(255,255,255,.95),rgba(255,255,255,0)),radial-gradient(circle at 40% 30%,var(--h),var(--d) 85%)}',
    '.mt-turbo:active .mt-tk{transform:translateY(4px);box-shadow:inset 0 -5px 7px rgba(0,0,0,.25),0 0 0 1px var(--k),0 1px 0 var(--k),0 3px 4px rgba(0,0,0,.4)}',
    '.mt-tw{font-size:calc(13px*var(--u));font-weight:700;color:#fff6de;text-shadow:0 1px 2px rgba(0,0,0,.85),0 0 5px rgba(0,0,0,.5);white-space:nowrap}',
    '.mt-t0{--h:#cfe5ff;--d:#79a9e2;--k:#3f6ea5}.mt-t1{--h:#d3f5c5;--d:#7cc761;--k:#3f8a2a}.mt-t2{--h:#ffd9bd;--d:#f08f52;--k:#a8521d}.mt-t3{--h:#ecd6ff;--d:#b98ae6;--k:#7446a6}',
    // 09.12.: fünfter Turbo „Regenbogen“ – der Ring füllt sich mit eingeschmolzenen Münzen; voll = eine Regenbogen-Münze geschenkt
    '.mt-t4{--h:#fff6c8;--d:#f59ac0;--k:#9a3f78;display:none}.mt-5t .mt-t4{display:flex}',
    '.mt-5t .mt-tw{font-size:calc(12px*var(--u));white-space:normal;line-height:1.05;text-align:center;max-width:100%}',
    '.mt-ring{position:absolute;left:50%;top:calc(-4px*var(--u));width:calc(58px*var(--u));height:calc(58px*var(--u));margin-left:calc(-29px*var(--u));border-radius:50%;pointer-events:none;' +
      'background:conic-gradient(#ff5a5a,#ffa53a,#ffe14a,#62d36a,#4aa8ff,#a46cff calc(var(--p,0)*1%),rgba(30,10,0,.35) 0);' +
      '-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 4px));mask:radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 4px))}',
    // Zähler bei 5 Knöpfen kleiner; beim Regenbogen unten mittig (rechts wäre er am Rand abgeschnitten)
    '.mt-5t .mt-badge{margin-left:calc(6px*var(--u));font-size:11px;height:18px;min-width:18px;padding:0 4px;top:-5px}',
    '.mt-5t .mt-t4 .mt-badge{left:50%;margin-left:0;transform:translateX(-50%);top:calc(36px*var(--u));color:#7a2a5a}',
    '.mt-schluck .mt-tk{animation:mt-schluck .6s ease-out}',
    '@keyframes mt-schluck{0%{transform:scale(1)}35%{transform:scale(1.25)}100%{transform:scale(1)}}',
    '.mt-turbo.mt-an .mt-tk{box-shadow:0 0 0 4px #fff,0 0 16px 6px #ffd24a}',
    '.mt-turbo.mt-leer .mt-tk{filter:grayscale(.8) brightness(.85)}',
    '.mt-badge{position:absolute;top:-4px;left:50%;margin-left:calc(12px*var(--u));min-width:22px;height:22px;border-radius:11px;background:#fff;color:#2f6a1d;font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 3px rgba(0,0,0,.5);padding:0 6px;white-space:nowrap}',
    /* Fenster */
    '.mt-dlg{position:absolute;left:0;top:0;right:0;bottom:0;background:rgba(30,15,5,.6);display:flex;align-items:center;justify-content:center;padding:calc(12px*var(--u));z-index:20;animation:mt-ein .18s ease-out}',
    '@keyframes mt-ein{from{opacity:0}to{opacity:1}}',
    '.mt-box{position:relative;background:linear-gradient(#fffcf3,#fbeccb);border-radius:calc(22px*var(--u));box-shadow:0 12px 40px rgba(0,0,0,.55),inset 0 2px 0 #fff;padding:calc(18px*var(--u)) calc(16px*var(--u));width:100%;max-width:calc(430px*var(--u));max-height:100%;overflow:auto;-webkit-overflow-scrolling:touch;text-align:center;z-index:2}',
    '.mt-box h2{margin:0 calc(40px*var(--u)) calc(8px*var(--u));font-size:calc(25px*var(--u));line-height:1.2;color:#5a3310}',
    '.mt-box p{margin:calc(7px*var(--u)) 0;font-size:calc(17.5px*var(--u));line-height:1.38}',
    '.mt-box .mt-klein{font-size:calc(15px*var(--u));color:#7a5a3a}',
    '.mt-zu{position:absolute;right:calc(8px*var(--u));top:calc(8px*var(--u));width:48px;height:48px;border-radius:50%;background:#f0dfba;font-size:22px;font-weight:800;color:#6b4420;box-shadow:0 2px 0 #b88a4a}',
    '.mt-gb{display:flex;align-items:center;gap:calc(12px*var(--u));width:100%;min-height:calc(58px*var(--u));padding:calc(8px*var(--u)) calc(14px*var(--u));margin-top:calc(10px*var(--u));border-radius:calc(16px*var(--u));background:linear-gradient(#fff,#f4e4be);box-shadow:inset 0 1px 0 #fff,0 3px 0 #b88a4a,0 5px 8px rgba(0,0,0,.18);font-size:calc(18.5px*var(--u));font-weight:700;text-align:left;color:#4a2c12}',
    '.mt-gb:active{transform:translateY(2px);box-shadow:0 1px 0 #b88a4a}',
    '.mt-gb>i{font-style:normal;font-size:1.5em;flex:none;width:1.4em;text-align:center}',
    '.mt-gb>span{flex:1;min-width:0}',
    '.mt-gb small{display:block;font-weight:500;font-size:.8em;color:#7a5a3a;line-height:1.25}',
    '.mt-gb>b{flex:none;font-size:.9em;color:#2f7a2a}',
    '.mt-gb.mt-haupt{justify-content:center;text-align:center;font-size:calc(23px*var(--u));font-weight:800;min-height:calc(64px*var(--u));color:#5a3300;background:linear-gradient(#fff0a8,#f8c545 55%,#eaa11f);box-shadow:inset 0 2px 0 rgba(255,255,255,.8),0 4px 0 #a3610c,0 8px 12px rgba(0,0,0,.3)}',
    '.mt-gb.mt-neben{justify-content:center;text-align:center;font-size:calc(16.5px*var(--u));min-height:48px;background:#f3e6c8;box-shadow:0 2px 0 #c9a368}',
    '.mt-gb.mt-gew{outline:3px solid #f0a81e;background:linear-gradient(#fff9df,#ffe9a6)}',
    '.mt-gb.mt-zuu{opacity:.72}',
    '.mt-gb canvas{flex:none}',
    '.mt-sterne{font-size:calc(52px*var(--u));line-height:1.1;letter-spacing:4px;margin-bottom:4px}',
    '.mt-sterne span{display:inline-block;color:#d9c9a8;animation:mt-pop .5s cubic-bezier(.3,1.6,.5,1) both}',
    '.mt-sterne span.mt-voll{color:#f6b21b;text-shadow:0 2px 0 #b97500,0 4px 8px rgba(0,0,0,.25)}',
    '@keyframes mt-pop{from{transform:scale(0) rotate(-40deg);opacity:0}to{transform:scale(1) rotate(0);opacity:1}}',
    '.mt-neu{background:#fff3c4;border:2px dashed #e0a52a;border-radius:14px;padding:8px 10px;margin:10px 0}',
    '.mt-lvls{display:flex;flex-wrap:wrap;gap:calc(8px*var(--u));justify-content:center;margin-top:10px}',
    '.mt-lv{width:calc(64px*var(--u));height:calc(64px*var(--u));min-width:56px;min-height:56px;border-radius:16px;background:linear-gradient(#fff,#f4e4be);box-shadow:0 3px 0 #b88a4a;font-size:calc(22px*var(--u));font-weight:800;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.05}',
    '.mt-lv small{font-size:.5em;color:#e09a10;letter-spacing:1px;height:1.1em}',
    '.mt-lv.mt-gew{outline:3px solid #f0a81e;background:#ffe9a6}',
    '.mt-liste{text-align:left;margin:8px 0}',
    '.mt-liste div{display:flex;gap:10px;align-items:flex-start;font-size:calc(17.5px*var(--u));line-height:1.35;margin:calc(10px*var(--u)) 0}',
    '.mt-liste div i{font-style:normal;font-size:1.45em;line-height:1;flex:none;width:1.3em;text-align:center}',
    '.mt-ik{display:inline-block;vertical-align:-0.16em;flex:none}',
    '.mt-geben{display:inline-flex;align-items:center;justify-content:center;gap:.4em}',
    '.mt-farb{display:inline-block;width:1em;height:1em;border-radius:.22em;vertical-align:-0.12em;box-shadow:inset 0 0 0 2px rgba(255,255,255,.5),0 1px 3px rgba(0,0,0,.4)}',
    '.mt-farb.mt-rund{border-radius:50%}',
    '.mt-breit .mt-unten{flex-direction:row;justify-content:center;align-items:center;gap:calc(10px*var(--u));padding-top:calc(10px*var(--u));padding-bottom:calc(12px*var(--u))}',
    '.mt-breit .mt-turbos{display:contents}',
    '.mt-breit .mt-turbo{flex:none;width:calc(88px*var(--u))}',
    '.mt-breit .mt-geben{order:3;flex:none;width:calc(250px*var(--u));max-width:none}',
    '.mt-breit .mt-t0{order:1}.mt-breit .mt-t1{order:2}.mt-breit .mt-t2{order:4}.mt-breit .mt-t3{order:5}.mt-breit .mt-t4{order:6}',
    '.mt-breit.mt-5t .mt-turbo{width:calc(76px*var(--u))}.mt-breit.mt-5t .mt-geben{width:calc(215px*var(--u))}',
    '.mt-bloecke{display:flex;flex-wrap:wrap;gap:calc(6px*var(--u));justify-content:center;margin:calc(8px*var(--u)) 0 calc(4px*var(--u))}',
    '.mt-blk{min-height:44px;padding:0 calc(12px*var(--u));border-radius:12px;background:#f3e6c8;box-shadow:0 2px 0 #c9a368;font-size:calc(15px*var(--u));font-weight:700}',
    '.mt-blk.mt-gew{outline:3px solid #f0a81e;background:#ffe9a6}',
    '.mt-neubild{display:block;margin:calc(4px*var(--u)) auto calc(2px*var(--u))}',
    '.mt-neuzeichen{font-size:calc(50px*var(--u));line-height:1.1}',
    '.mt-konf{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:1}',
    '.mt-dreh{position:absolute;left:0;top:0;right:0;bottom:0;z-index:40;background:#5a3310;color:#fff3d6;display:none;flex-direction:column;align-items:center;justify-content:center;font-size:22px;font-weight:700;text-align:center;padding:20px;gap:10px}',
    '.mt-dreh b{font-size:54px;font-weight:400}',
    '@media (prefers-reduced-motion:reduce){.mt-puls{animation:none;box-shadow:0 0 0 4px #fff,0 5px 0 #a3610c}.mt-sterne span,.mt-dlg{animation:none}.mt-fill{transition:none}}'
  ].join('\n');

  function css() {
    if (document.getElementById('mt-css')) return;
    var s = document.createElement('style');
    s.id = 'mt-css'; s.textContent = CSS;
    document.head.appendChild(s);
  }

  function h(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  /* =====================================================================
     5. DAS SPIEL AUF DEM BILDSCHIRM
     ===================================================================== */

  function start(container, opts) {
    opts = opts || {};
    // Name des Zahnrad-Knopfs (eine App mit eigenem „Menü“-Knopf kann ihn z. B. „Spiel“ nennen)
    var MENUE = opts.menue || 'Menü';
    css();

    var tot = false;
    var S = laden();
    var G = null, hist = [];
    var redMo = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    /* ---------- Speichern ---------- */
    function laden() {
      var d = null;
      try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
      if (!d || typeof d !== 'object') d = {};
      var s = { v: 1, df: (d.df === 0 || d.df === 1 || d.df === 2) ? d.df : null, ton: d.ton !== false, vib: d.vib !== false,
        sorte: PAL[d.sorte] ? d.sorte : 'klassisch', bg: /^(holz|samt|truhe|nacht|wiese)$/.test(d.bg) ? d.bg : 'holz',
        max: Math.max(1, d.max | 0), st: d.st || {}, md: d.md || {}, g: d.g || null, h: d.h || [], gesehen: d.gesehen || {} };
      if (s.g && !(s.g.r instanceof Array && s.g.sp instanceof Array && s.g.lv > 0)) s.g = null;
      return s;
    }
    function sichern() {
      S.g = G; S.h = hist.slice(-12);
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* voll oder gesperrt – Spiel läuft trotzdem */ }
    }
    function sterneGesamt() { var n = 0; for (var k in S.st) n += S.st[k] | 0; return n; }
    function stufe() { return 1 + Math.floor(sterneGesamt() / STERNE_JE_STUFE); }
    function istFrei(f) { return sterneGesamt() >= f.ab; }
    function naechstesFrei() { var n = sterneGesamt(); for (var i = 0; i < FREI.length; i++) if (FREI[i].ab > n) return FREI[i]; return null; }

    /* ---------- Aufbau ---------- */
    var root = h('div', 'mt-root mt-bg-' + S.bg);
    root.innerHTML =
      // 09.12.: oben nur noch eine schmale Zeile (sein Wunsch: Spielfeld muss gut sichtbar sein) – Level, Sterne, Einstellungen
      // und „Alle Spiele“ stecken im Zahnrad-Menü
      '<div class="mt-hud">' +
        '<button class="mt-k mt-mehr" type="button" aria-label="' + MENUE + ' öffnen"><span class="mt-zr">⚙</span><span>' + MENUE + '</span></button>' +
        '<div class="mt-hud2"><span class="mt-lvl"></span><span class="mt-zielw">🎯</span><span class="mt-zielm"></span><div class="mt-bar"><div class="mt-fill"></div><div class="mt-bartxt"></div></div></div>' +
      '</div>' +
      '<div class="mt-brett"><canvas class="mt-cv"></canvas><div class="mt-hint" role="status" aria-live="polite"><span></span></div></div>' +
      '<div class="mt-unten">' +
        '<button class="mt-geben" type="button">' + IK.muenze + '<span>Neue Münzen</span></button>' +
        '<div class="mt-turbos">' +
          '<button class="mt-turbo mt-t0" type="button" data-t="0"><span class="mt-tk">' + IK.zurueck + '</span><span class="mt-tw">Zurück</span></button>' +
          '<button class="mt-turbo mt-t1" type="button" data-t="1"><span class="mt-tk">' + IK.plus + '</span><span class="mt-tw">Extra-Schale</span><span class="mt-badge"></span></button>' +
          '<button class="mt-turbo mt-t2" type="button" data-t="2"><span class="mt-tk">' + IK.hammer + '</span><span class="mt-tw">Hammer</span></button>' +
          '<button class="mt-turbo mt-t3" type="button" data-t="3"><span class="mt-tk">' + IK.besen + '</span><span class="mt-tw">Aufräumen</span></button>' +
          '<button class="mt-turbo mt-t4" type="button" data-t="4"><span class="mt-ring"></span><span class="mt-tk">' + IK.regenbogen + '</span><span class="mt-tw">Regen&shy;bogen</span><span class="mt-badge"></span></button>' +
        '</div>' +
      '</div>' +
      '<div class="mt-dreh"><b>📱</b>Bitte halte das Handy hochkant.<br>Dann geht es gleich weiter.</div>';
    container.appendChild(root);

    function q(s) { return root.querySelector(s); }
    var brett = q('.mt-brett'), cv = q('.mt-cv'), ctx = cv.getContext('2d');
    var hintEl = q('.mt-hint span'), btnGeben = q('.mt-geben'), dreh = q('.mt-dreh');
    var elLvl = q('.mt-lvl'), elZiel = q('.mt-zielm'), elFill = q('.mt-fill'), elBarTxt = q('.mt-bartxt');
    var turboBtns = root.querySelectorAll('.mt-turbo');

    /* ---------- Sichtbarer Zustand ---------- */
    var V = { r: [], sp: [], eis: [], gs: [], nur: [], top: 1, topf: 0, fl: [], ev: [], pt: [], bl: [], mg: {}, pop: {}, auf: {}, kip: {}, sh: null, sel: null, selT: 0, ein: 0, glut: null };
    var hammerAn = false, rbAn = false, wegNeu = false, DLG = null, dlgArt = '';
    var BW = 0, BH = 0, dpr = 1, U = 1, L = null, SPR = {};
    var raf = 0, tipp = null;

    function jetzt() { return performance.now(); }
    function sync() {
      V.r = G.r.map(function (r) { return r.slice(); });
      V.sp = G.sp.slice(); V.eis = G.eis.slice(); V.gs = G.gs.slice(); V.nur = G.nur.slice(); V.top = G.top; V.topf = G.topf | 0;
    }
    function plan(at, fn) {
      var i = V.ev.length;
      while (i > 0 && V.ev[i - 1].at > at) i--;
      V.ev.splice(i, 0, { at: at, fn: fn });
    }
    function flush() { // alle laufenden Animationen sofort fertig machen
      var n = 0;
      while (V.ev.length && n++ < 2000) V.ev.shift().fn(true);
      V.fl = []; V.bl = []; V.mg = {}; V.pop = {}; V.auf = {}; V.kip = {}; V.sh = null; V.ein = 0; V.glut = null;
      if (G) sync();
    }

    /* ---------- Größe und Anordnung: liegende Halbschalen, Münzen stehen schräg angelehnt darin ---------- */
    var LEAN = -0.13;              // so schräg lehnen die Münzen (Bogenmaß, oben nach links)
    function groesse() {
      if (tot) return;
      var W = root.clientWidth, H = root.clientHeight;
      if (!W || !H) return;
      U = Math.max(0.86, Math.min(1.45, Math.min(W / 390, H / 720)));
      var breit = W >= 700; if (breit) U = Math.min(U, W / 660);
      root.style.setProperty('--u', U.toFixed(3));
      // Tablet: Turbos neben dem großen Knopf – mehr Platz für die Münzen
      if (root.classList.contains('mt-breit') !== breit) { if (breit) root.classList.add('mt-breit'); else root.classList.remove('mt-breit'); }
      var grob = !!(window.matchMedia && window.matchMedia('(pointer:coarse)').matches);
      dreh.style.display = (grob && W > H && H < 480) ? 'flex' : 'none';
      BW = brett.clientWidth; BH = brett.clientHeight;
      dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 3));
      cv.width = Math.round(BW * dpr); cv.height = Math.round(BH * dpr);
      cv.style.width = BW + 'px'; cv.style.height = BH + 'px';
      anordnen();
      male();
    }

    // 09.12. „von vorn“: Jede Schale ist eine Rinne, die vom Betrachter weg nach hinten läuft. Die Münzen stehen hochkant
    // hintereinander; Münze 0 steht ganz vorn an der Lippe, jede weitere eine Stufe dahinter (schaut oben heraus).
    // Maße für "cols" Spalten: tw = Schalenbreite, rx/ry = halbe Münzfläche, th = Randdicke, step = Versatz je Münze nach hinten
    // 09.12.: Münzen dicker (TH 0.09 → 0.2), sein Wunsch
    var RY = 0.8, TH = 0.26, LIP = 0.32, MINST = 0.5; // MINST: kleinster Streifen je Münze (Anteil von ry), damit die Zahl lesbar bleibt
    function hoehe(ry, step) { return 9 * step + ry * (2 + TH + LIP * 0.35); } // von Oberkante Münze 0 bis Unterkante Schale
    function ber(cols, n, ob) {
      var rows = Math.ceil(n / cols);
      var hintH = (rows >= 3 && BH < 400) ? 12 : 44 * U, oben = ob || 6, zw = 10; // 44: auch zweizeilige Hinweise decken die Schalen nicht zu
      var gap = Math.max(6, Math.min(26, BW * 0.025));
      var tw = Math.min(250, (BW - gap * (cols + 1)) / cols);
      var rowH = (BH - hintH - oben - zw * (rows - 1)) / rows;
      var rx = tw * 0.4, ry = rx * RY, step = (rowH - hoehe(ry, 0)) / 9;
      if (step > ry * 0.85) step = ry * 0.85;
      if (step < ry * MINST) { // wenig Höhe: Münzen kleiner, damit der Streifen mit der Zahl lesbar bleibt
        ry = rowH / (9 * MINST + 2 + TH + LIP * 0.35); rx = ry / RY; step = ry * MINST; tw = rx / 0.4;
      }
      return { cols: cols, rows: rows, tw: tw, wall: tw * 0.07, rx: rx, ry: ry, th: ry * TH, step: step, D: ry * (2 + TH), lip: ry * LIP,
        Hb: hoehe(ry, step), hintH: hintH, oben: oben, zw: zw, wert: Math.min(step, ry * 0.85) * rx };
    }

    function anordnen() {
      if (!G || !BW) return;
      var n = V.r.length, a = null, c, r, i = 0;
      for (c = 1; c <= Math.min(5, n); c++) {
        var k = ber(c, n);
        k = ber(c, n, 8 + k.ry * 0.6); // oben Luft lassen: angetippte Münzen heben sich sonst unter die Knöpfe
        if (!a || k.wert > a.wert * 1.02) a = k;
      }
      var sc = [], ges = 0;
      for (r = 0; r < a.rows; r++) { sc.push(Math.max(0.88, 1 - 0.04 * (a.rows - 1 - r))); ges += sc[r] * a.Hb + (r ? a.zw : 0); }
      var y = a.oben + Math.max(0, (BH - a.hintH - a.oben - ges) / 2);
      var gx = Math.min(30 * U, (BW - a.cols * a.tw) / (a.cols + 1));
      a.pos = [];
      for (r = 0; r < a.rows; r++) {
        var s = sc[r], m = (r === a.rows - 1) ? n - a.cols * (a.rows - 1) : a.cols;
        for (c = 0; c < m; c++, i++) {
          var cx = BW / 2 + (c - (m - 1) / 2) * (a.tw + gx) * s;
          a.pos.push({ cx: cx, x0: cx - a.tw * s / 2, yc0: y, yT: y + a.ry * 0.55 * s, yB: y + a.Hb * s, s: s, row: r, top: y, by: y + a.Hb * s });
        }
        y += s * a.Hb + a.zw;
      }
      a.n = n;
      a.lift = a.ry * 0.5;
      L = a; SPR = {};
    }
    // Wo steht Münze Nr. idx in Schale t? (x = Mitte, y = Unterkante der Münze)
    // Münze 0 steht ganz vorn an der Lippe, jede weitere eine Stufe dahinter (= weiter oben, schaut über die vordere hinaus)
    function mpos(t, idx) {
      var p = L.pos[t], s = p.s;
      return { x: p.cx, y: p.yc0 + s * ((CAP - 1 - idx) * L.step + L.D), s: s };
    }

    function spr(key, w, hh, fn) {
      var c = SPR[key];
      if (c) return c;
      c = document.createElement('canvas');
      c.width = Math.max(1, Math.ceil(w * dpr)); c.height = Math.max(1, Math.ceil(hh * dpr));
      c.lw = w; c.lh = hh;
      var x = c.getContext('2d');
      x.scale(dpr, dpr);
      fn(x);
      SPR[key] = c;
      return c;
    }
    function sprM(v, s, voll) { // voll = ganze Fläche sichtbar (vorderste Münze, fliegende Münzen)
      var rx = L.rx * s, ry = L.ry * s, th = L.th * s;
      return spr('m' + S.sorte + v + '_' + Math.round(s * 1000) + (voll ? 'v' : 's'), 2 * rx + 2, 2 * ry + th + 2, function (x) {
        x.translate(1, 1); maleFront(x, rx, ry, th, v, S.sorte, voll ? 0 : L.step * s);
      });
    }
    // Werkstoff der Schalen je Hintergrund: [Glanz, hell, mittel, dunkel, innen]
    var STOFF = {
      holz: ['#fff6c8', '#f0cf70', '#c2902c', '#6e4a0e', '#3a2408'],   // poliertes Messing
      samt: ['#ffe6d2', '#eea878', '#b9683a', '#63300f', '#33170a'],   // Kupfer
      truhe: ['#ffe9a8', '#c8894a', '#8a5426', '#3f2109', '#221004'],   // dunkles Holz mit Goldkante
      nacht: ['#ffffff', '#dfe6f2', '#9eabc0', '#4a566c', '#1c2434'],   // Silber
      wiese: ['#fff6d8', '#e6c88e', '#b88d4e', '#6b4a1e', '#3a2810']    // Weidenkorb
    };
    var PAD = 14;
    function schaleMass(s) { var w = L.tw * s; return { w: w, h: L.Hb * s - L.ry * 0.55 * s, wall: L.wall * s, lip: L.lip * s, D: L.D * s, ro: w * 0.5, ru: w * 0.42 }; }
    function schalePfad(x, x0, yT, m, plus) {
      var q = plus || 0;
      rundRecht(x, x0 - q, yT - q, m.w + 2 * q, m.h + 2 * q, m.ro + q, m.ru + q);
    }
    function sprSchaleH(s) { // Rinne: Schatten, Rand, dunkle Mulde, die nach hinten läuft
      var m = schaleMass(s), F = STOFF[S.bg] || STOFF.holz;
      return spr('sh' + S.bg + Math.round(s * 1000), m.w + 2 * PAD, m.h + 2 * PAD + 8, function (x) {
        var x0 = PAD, yT = PAD, g, w2 = m.wall;
        // weicher Schatten auf dem Tisch
        x.save(); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 10 * s; x.shadowOffsetY = 6 * s;
        schalePfad(x, x0 + 2, yT + 4, { w: m.w - 4, h: m.h - 4, ro: m.ro - 2, ru: m.ru - 2 }); x.fillStyle = 'rgba(0,0,0,.5)'; x.fill(); x.restore();
        // äußere Form: gewölbter Rand (wie ein Rohr, der Länge nach halbiert)
        schalePfad(x, x0, yT, m);
        g = x.createLinearGradient(x0, 0, x0 + m.w, 0);
        g.addColorStop(0, F[3]); g.addColorStop(0.1, F[1]); g.addColorStop(0.2, F[0]); g.addColorStop(0.34, F[1]); g.addColorStop(0.75, F[2]); g.addColorStop(1, F[3]);
        x.fillStyle = g; x.fill();
        x.strokeStyle = F[3]; x.lineWidth = 1; x.stroke();
        // Mulde: hinten dunkel, nach vorn heller; an den Seiten Schatten
        var iw = m.w - 2 * w2, ih = m.h - w2 * 0.9 - m.lip * 0.45;
        rundRecht(x, x0 + w2, yT + w2 * 0.9, iw, ih, iw * 0.5, iw * 0.42);
        g = x.createLinearGradient(0, yT, 0, yT + m.h);
        g.addColorStop(0, F[4]); g.addColorStop(0.5, F[3]); g.addColorStop(1, F[2]);
        x.fillStyle = g; x.fill();
        g = x.createLinearGradient(x0 + w2, 0, x0 + m.w - w2, 0);
        g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(0.2, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(255,240,200,.1)'); g.addColorStop(0.8, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)');
        x.fillStyle = g; x.fill();
        x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 1; x.stroke();
        // Glanzlinie auf dem linken Rand
        x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = Math.max(1, w2 * 0.25);
        x.beginPath(); x.moveTo(x0 + m.w * 0.19, yT + m.ro); x.lineTo(x0 + m.w * 0.19, yT + m.h - m.ru); x.stroke();
      });
    }
    function sprSchaleV(s) { // vordere Lippe: liegt über der vordersten Münze, gewölbt, mit Glanzkante
      var m = schaleMass(s), F = STOFF[S.bg] || STOFF.holz;
      return spr('sv' + S.bg + Math.round(s * 1000), m.w + 2 * PAD, m.h + 2 * PAD + 8, function (x) {
        var x0 = PAD, yT = PAD, yB = yT + m.h, yL = yB - m.lip, g;
        x.save();
        schalePfad(x, x0, yT, m); x.clip();
        x.beginPath(); x.moveTo(x0 - 1, yL); x.quadraticCurveTo(x0 + m.w / 2, yB - m.lip * 0.2, x0 + m.w + 1, yL);
        x.lineTo(x0 + m.w + 1, yB + 2); x.lineTo(x0 - 1, yB + 2); x.closePath();
        g = x.createLinearGradient(0, yL, 0, yB);
        g.addColorStop(0, F[0]); g.addColorStop(0.25, F[1]); g.addColorStop(0.7, F[2]); g.addColorStop(1, F[3]);
        x.fillStyle = g; x.fill();
        g = x.createLinearGradient(x0, 0, x0 + m.w, 0);
        g.addColorStop(0, 'rgba(0,0,0,.4)'); g.addColorStop(0.12, 'rgba(0,0,0,0)'); g.addColorStop(0.3, 'rgba(255,255,255,.18)'); g.addColorStop(0.5, 'rgba(255,255,255,0)');
        g.addColorStop(0.88, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.42)');
        x.fillStyle = g; x.fill();
        x.restore();
        // Oberkante der Lippe mit Glanzlinie
        x.beginPath(); x.moveTo(x0 + m.wall * 0.4, yL + 0.5); x.quadraticCurveTo(x0 + m.w / 2, yB - m.lip * 0.2 + 0.5, x0 + m.w - m.wall * 0.4, yL + 0.5);
        x.strokeStyle = S.bg === 'truhe' ? '#e9b93f' : F[0]; x.lineWidth = Math.max(1.5, m.wall * 0.45); x.stroke();
        x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1; x.stroke();
      });
    }

    /* ---------- Zeichnen ---------- */
    function bild(c, x, y, sc, al) {
      if (al != null && al < 1) ctx.globalAlpha = Math.max(0, al);
      if (sc && sc !== 1) {
        ctx.save(); ctx.translate(x + c.lw / 2, y + c.lh / 2); ctx.scale(sc, sc);
        ctx.drawImage(c, -c.lw / 2, -c.lh / 2, c.lw, c.lh); ctx.restore();
      } else ctx.drawImage(c, Math.round(x * dpr) / dpr, Math.round(y * dpr) / dpr, c.lw, c.lh);
      if (al != null && al < 1) ctx.globalAlpha = 1;
    }
    // Münze in der Schale: steht mit der Unterkante bei (x, yb); "winkel" = LEAN in Ruhe, Abweichung = kurzes Nachwackeln
    function muenzeK(v, x, yb, s, winkel, voll, al, sc) {
      var c = sprM(v, s, voll);
      ctx.save();
      if (al != null && al < 1) ctx.globalAlpha = Math.max(0, al);
      ctx.translate(x, yb); ctx.rotate((winkel - LEAN) * 0.5);
      if (sc && sc !== 1) { ctx.translate(0, -L.D * s / 2); ctx.scale(sc, sc); ctx.translate(0, L.D * s / 2); }
      ctx.drawImage(c, -L.rx * s - 1, -c.lh + 1, c.lw, c.lh);
      ctx.restore();
    }
    // Münze im Flug: dreht sich um ihre Mitte; (x, yb) ist die gedachte Unterkante
    function muenzeFlug(v, x, yb, gr, dreh) {
      var c = sprM(v, 1, true);
      ctx.save();
      ctx.translate(x, yb - L.D * gr / 2); ctx.rotate(dreh); ctx.scale(gr, gr);
      ctx.drawImage(c, -L.rx - 1, -L.D / 2 - 1, c.lw, c.lh);
      ctx.restore();
    }
    function eo(p) { return 1 - (1 - p) * (1 - p) * (1 - p); }
    function eio(p) { return p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) * (1 - p); }

    function flugPos(f, t) { // Ort, Größen-Fortschritt e und Dreh-Winkel
      var p = (t - f.t0) / f.dur, qq, yh;
      // ab = steckt noch in Schale a (wird hinter deren Münzen gemalt), an = gleitet schon in Schale b hinein
      if (p < 0) return f.art === 1 ? { x: f.x0, y: f.y0, e: 0, dreh: 0, ab: f.a } : f.art === 3 ? { x: f.x0, y: f.y0, e: 0, dreh: 0 } : null;
      if (p > 1) p = 1;
      if (f.art === 3) { // eingeschmolzene Münze: kleiner Hüpfer, dann hinunter in den Regenbogen-Knopf
        var e3 = eio(p);
        return { x: f.x0 + (f.x1 - f.x0) * e3, y: f.y0 + (f.y1 - f.y0) * e3 * e3 - Math.sin(p * Math.PI) * 50 * U, e: e3, dreh: p * 5 };
      }
      if (f.art === 1) { // Zug: heben, im Bogen hinüber (halbe Drehung und zurück), von oben hineinrutschen
        // 09.12.: Flugbahn bleibt im Bild (vorher flogen Münzen aus der oberen Reihe unsichtbar unter den Knöpfen entlang)
        yh = Math.max(Math.min(f.top0, f.top1, f.y0 - L.D) - L.D * 0.12, L.D * 1.15 + 4);
        if (p < 0.2) { qq = p / 0.2; return { x: f.x0, y: f.y0 + (yh - f.y0) * eo(qq), e: 0, dreh: 0, ab: f.a }; }
        if (p < 0.68) { qq = (p - 0.2) / 0.48; return { x: f.x0 + (f.x1 - f.x0) * eio(qq), y: Math.max(L.D * 1.15 + 4, yh - Math.sin(qq * Math.PI) * 18 * U), e: eio(qq), gr: 1 + 0.12 * Math.sin(qq * Math.PI), dreh: Math.sin(qq * Math.PI) * 0.5 * (f.x1 >= f.x0 ? 1 : -1) }; }
        qq = (p - 0.68) / 0.32; return { x: f.x1, y: yh + (f.y1 - yh) * qq * qq, e: 1, dreh: 0, an: f.b };
      }
      // Neue Münzen: rollen groß von vorn unten herein und plumpsen von oben in die Rinne
      yh = Math.max(f.top1 - L.D * 0.12, L.D * 1.15 + 4);
      if (p < 0.66) { qq = p / 0.66; var e = eo(qq); return { x: f.x0 + (f.x1 - f.x0) * e, y: f.y0 + (yh - f.y0) * e, e: e, dreh: (1 - e) * 6.2832 * (f.x1 >= f.x0 ? -1 : 1) }; }
      qq = (p - 0.66) / 0.34; return { x: f.x1, y: yh + (f.y1 - yh) * qq * qq, e: 1, dreh: 0, an: f.b };
    }

    // 3D-Vorhängeschloss um (0,0); offen 0…1 = Bügel schnappt auf
    function maleVorhang(z, offen) {
      var g, b;
      ctx.save();
      ctx.translate(z * 0.3, z * 0.1); ctx.rotate(-0.62 * offen); ctx.translate(-z * 0.3, -z * 0.1 - offen * z * 0.16);
      ctx.lineCap = 'round';
      for (b = 0; b < 3; b++) {
        ctx.strokeStyle = ['#4d5661', '#c3ccd6', 'rgba(255,255,255,.9)'][b]; ctx.lineWidth = z * [0.2, 0.13, 0.04][b];
        ctx.beginPath(); ctx.moveTo(-z * 0.3 - (b === 2 ? z * 0.03 : 0), z * 0.12); ctx.lineTo(-z * 0.3 - (b === 2 ? z * 0.03 : 0), -z * 0.14);
        ctx.arc(0, -z * 0.14, z * 0.3 + (b === 2 ? z * 0.03 : 0), Math.PI, b === 2 ? Math.PI * 1.55 : 0);
        if (b < 2) ctx.lineTo(z * 0.3, z * 0.12);
        ctx.stroke();
      }
      ctx.restore();
      rundRecht(ctx, -z * 0.52, z * 0.12, z * 1.04, z * 0.82, z * 0.14, z * 0.16);
      ctx.fillStyle = '#7a4c06'; ctx.fill();
      g = ctx.createLinearGradient(-z * 0.5, 0, z * 0.5, 0);
      g.addColorStop(0, '#c98d18'); g.addColorStop(0.25, '#fff0a0'); g.addColorStop(0.55, '#f0b930'); g.addColorStop(1, '#b97a0c');
      rundRecht(ctx, -z * 0.52, z * 0.06, z * 1.04, z * 0.8, z * 0.14, z * 0.16);
      ctx.fillStyle = g; ctx.fill();
      g = ctx.createLinearGradient(0, z * 0.06, 0, z * 0.86);
      g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.18, 'rgba(255,255,255,0)'); g.addColorStop(0.8, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(90,50,0,.4)');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(90,50,0,.9)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#4a2c04';
      ctx.beginPath(); ctx.arc(0, z * 0.36, z * 0.11, 0, 6.2832); ctx.fill();
      ctx.fillRect(-z * 0.04, z * 0.38, z * 0.08, z * 0.26);
    }

    // Gesperrte Schale: Deckel über der ganzen Rinne mit Schloss; auf = 0 (zu) … 1 (Schloss weg, Deckel nach hinten weggeklappt)
    function maleDeckel(p, wert, dx, auf) {
      var s = p.s, m = schaleMass(s), F = STOFF[S.bg] || STOFF.holz, x0 = p.x0 + dx, g;
      var klapp = Math.max(0, (auf - 0.45) / 0.55), offen = Math.min(1, auf * 3), fall = Math.max(0, Math.min(1, (auf - 0.25) / 0.5));
      var yT = p.yT, hD = m.h - m.lip * 0.55, cx = p.cx + dx;
      if (klapp < 1) {
        ctx.save();
        ctx.globalAlpha = 1 - klapp * klapp;
        ctx.translate(0, yT - klapp * m.h * 0.3); ctx.scale(1, 1 - klapp * 0.6); // klappt nach hinten weg
        ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
        rundRecht(ctx, x0 + 2, 0, m.w - 4, hD, m.ro - 2, m.ru - 2);
        g = ctx.createLinearGradient(x0, 0, x0 + m.w, 0);
        g.addColorStop(0, F[3]); g.addColorStop(0.15, F[1]); g.addColorStop(0.28, F[0]); g.addColorStop(0.45, F[1]); g.addColorStop(0.8, F[2]); g.addColorStop(1, F[3]);
        ctx.fillStyle = g; ctx.fill();
        ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
        ctx.fillStyle = 'rgba(30,14,2,.46)'; ctx.fill(); // abgedunkelt: „noch zu“
        ctx.strokeStyle = F[3]; ctx.lineWidth = 1; ctx.stroke();
        // Schrift und Zahl-Münze unter dem Schloss
        var fs = Math.max(10, Math.min(22, m.w * 0.17));
        ctx.font = '700 ' + fs + 'px ' + SCHRIFT; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
        var y1 = hD * 0.5, y2 = y1 + fs * 1.15;
        ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1;
        ctx.fillStyle = '#fff6dc'; ctx.fillText('geht auf', cx, y1);
        ctx.textAlign = 'left';
        var c = sprM(wert, s, true), ch = Math.min(fs * 2, hD * 0.3), sc = ch / c.lh, wB = ctx.measureText('bei').width, wG = wB + fs * 0.3 + c.lw * sc;
        ctx.fillText('bei', cx - wG / 2, y2 + ch * 0.15);
        ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
        ctx.drawImage(c, cx - wG / 2 + wB + fs * 0.3, y2 + ch * 0.15 - ch / 2, c.lw * sc, ch);
        ctx.restore();
      }
      // Schloss oben auf dem Deckel
      if (fall < 1) {
        var z = Math.min(m.w * 0.42, hD * 0.24), ly = yT + hD * 0.2;
        ctx.save();
        ctx.globalAlpha = 1 - fall * fall;
        ctx.translate(cx, ly + fall * fall * m.D * 0.9); ctx.rotate(fall * 0.6);
        ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
        maleVorhang(z, offen);
        ctx.restore();
      }
    }

    // 09.12. Einbauten -------------------------------------------------------------------------------------------------
    function schrift2(txt, cx, y, fs, rand) { // weiße Schrift mit dunklem Rand, gut lesbar auf Eis und Geschenkpapier
      ctx.font = '800 ' + fs + 'px ' + SCHRIFT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(3, fs * 0.24); ctx.strokeStyle = rand; ctx.strokeText(txt, cx, y);
      ctx.fillStyle = '#fff'; ctx.fillText(txt, cx, y);
    }
    function schneeflocke(x, y, z) {
      ctx.save(); ctx.translate(x, y);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.6, z * 0.17); ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(20,70,120,.85)'; ctx.shadowBlur = 3;
      for (var i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3); ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(0, -z);
        ctx.moveTo(0, -z * 0.58); ctx.lineTo(z * 0.26, -z * 0.82); ctx.moveTo(0, -z * 0.58); ctx.lineTo(-z * 0.26, -z * 0.82);
        ctx.stroke();
      }
      ctx.restore();
    }
    // Eis über der Schale: Münzen darin bleiben zu sehen; auf = 0 (fest) … 1 (weggetaut)
    function maleEis(p, n, dx, auf) {
      var m = schaleMass(p.s), x0 = p.x0 + dx, cx = p.cx + dx, yT = p.yT, g;
      if (auf >= 1) return;
      ctx.save();
      ctx.globalAlpha = 1 - auf;
      schalePfad(ctx, x0, yT, m, 2);
      g = ctx.createLinearGradient(x0, yT, x0 + m.w, yT + m.h);
      g.addColorStop(0, 'rgba(240,252,255,.66)'); g.addColorStop(0.45, 'rgba(175,222,250,.44)'); g.addColorStop(1, 'rgba(120,185,235,.58)');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.save(); schalePfad(ctx, x0, yT, m, 2); ctx.clip(); // Glanzstreifen
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineCap = 'round';
      ctx.lineWidth = m.w * 0.08; ctx.beginPath(); ctx.moveTo(x0 + m.w * 0.12, yT + m.h * 0.5); ctx.lineTo(x0 + m.w * 0.6, yT + m.h * 0.12); ctx.stroke();
      ctx.lineWidth = m.w * 0.04; ctx.beginPath(); ctx.moveTo(x0 + m.w * 0.3, yT + m.h * 0.86); ctx.lineTo(x0 + m.w * 0.9, yT + m.h * 0.34); ctx.stroke();
      ctx.restore();
      var fs = Math.max(11, Math.min(22, m.w * 0.17)), z = Math.min(m.w * 0.2, m.h * 0.11);
      schneeflocke(cx, yT + m.h * 0.2, z);
      schrift2('taut auf', cx, yT + m.h * 0.44, fs, 'rgba(20,70,120,.92)');
      schrift2('noch ' + n, cx, yT + m.h * 0.44 + fs * 1.25, fs, 'rgba(20,70,120,.92)');
      ctx.restore();
    }
    // Geschenk über der Schale (Inhalt verborgen); auf = 0 … 1 (Deckel hebt ab)
    function maleGeschenk(p, n, dx, auf) {
      var m = schaleMass(p.s), x0 = p.x0 + dx, cx = p.cx + dx, yT = p.yT, hD = m.h - m.lip * 0.55, g;
      var hoch = Math.max(0, (auf - 0.2) / 0.8);
      if (hoch >= 1) return;
      ctx.save();
      ctx.globalAlpha = 1 - hoch * hoch;
      ctx.translate(0, -hoch * m.h * 0.6);
      ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
      rundRecht(ctx, x0 + 2, yT, m.w - 4, hD, m.ro - 2, m.ru - 2);
      g = ctx.createLinearGradient(x0, 0, x0 + m.w, 0);
      g.addColorStop(0, '#8e1420'); g.addColorStop(0.3, '#e0384a'); g.addColorStop(0.55, '#c8222f'); g.addColorStop(1, '#7a0f1a');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,.2)';
      for (var yy = yT + 8, zr = 0; yy < yT + hD; yy += 15, zr++) for (var xx = x0 + 6 + (zr % 2) * 7.5; xx < x0 + m.w; xx += 15) { ctx.beginPath(); ctx.arc(xx, yy, 2.2, 0, 6.2832); ctx.fill(); }
      var bw = m.w * 0.17, by = yT + hD * 0.64;
      g = ctx.createLinearGradient(cx - bw / 2, 0, cx + bw / 2, 0);
      g.addColorStop(0, '#b97a0c'); g.addColorStop(0.5, '#fff0a0'); g.addColorStop(1, '#c98d18');
      ctx.fillStyle = g; ctx.fillRect(cx - bw / 2, yT, bw, hD);
      g = ctx.createLinearGradient(0, by - bw / 2, 0, by + bw / 2);
      g.addColorStop(0, '#b97a0c'); g.addColorStop(0.5, '#fff0a0'); g.addColorStop(1, '#c98d18');
      ctx.fillStyle = g; ctx.fillRect(x0, by - bw / 2, m.w, bw);
      ctx.restore();
      ctx.strokeStyle = 'rgba(60,0,8,.8)'; ctx.lineWidth = 1; ctx.stroke();
      var sy = yT + hD * 0.13, sz = m.w * 0.19; // Schleife
      ctx.fillStyle = '#f0b930'; ctx.strokeStyle = '#8a5a08'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(cx - sz * 0.72, sy, sz * 0.78, sz * 0.44, -0.4, 0, 6.2832); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx + sz * 0.72, sy, sz * 0.78, sz * 0.44, 0.4, 0, 6.2832); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, sy, sz * 0.32, 0, 6.2832); ctx.fillStyle = '#ffe27a'; ctx.fill(); ctx.stroke();
      schrift2('noch ' + n, cx, yT + hD * 0.38, Math.max(11, Math.min(22, m.w * 0.17)), 'rgba(70,0,10,.92)');
      ctx.restore();
    }
    // Zahl-Schale: Rand in der Farbe der Zahl (sieht man immer) …
    function maleSchildRand(p, v, dx) {
      var m = schaleMass(p.s);
      ctx.save();
      schalePfad(ctx, p.x0 + dx, p.yT, m, 2);
      ctx.setLineDash([7, 5]); ctx.lineWidth = 3.2;
      ctx.strokeStyle = hsl(farbe(v, S.sorte), 8, 0.95);
      ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 3;
      ctx.stroke();
      ctx.restore();
    }
    // … und großes Schild „nur 7“ oben in der Schale (die Münzen schieben sich davor)
    function maleSchild(p, v, dx) {
      var m = schaleMass(p.s), cx = p.cx + dx, fs = Math.max(12, Math.min(21, m.w * 0.19));
      var c = sprM(v, p.s * 0.6, true), tw, w, cw, ch, hh;
      ctx.save();
      for (var z = 0; z < 4; z++) { // passt das Schild in die Schale? sonst etwas kleiner
        ctx.font = '800 ' + fs + 'px ' + SCHRIFT;
        ch = fs * 1.75; cw = c.lw * ch / c.lh;
        tw = ctx.measureText(NUR_WORT).width; w = tw + cw + fs * 0.95; hh = Math.max(ch, fs * 1.2) + 6;
        if (w <= m.w * 0.94) break;
        fs *= m.w * 0.94 / w;
      }
      var x = cx - w / 2, y = p.yT + m.h * 0.07;
      ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
      rundRecht(ctx, x, y, w, hh, hh * 0.4, hh * 0.4);
      var g = ctx.createLinearGradient(0, y, 0, y + hh); g.addColorStop(0, '#fffdf3'); g.addColorStop(1, '#efd9a6');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#8a5426'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#4a2c12'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(NUR_WORT, x + fs * 0.35, y + hh / 2 + 1);
      ctx.drawImage(c, x + fs * 0.6 + tw, y + (hh - ch) / 2, cw, ch);
      ctx.restore();
    }

    function malePfeil(cx, y, t) {
      var b = redMo ? 0 : Math.sin(t / 260) * 5, s = 13 * U;
      ctx.save(); ctx.translate(cx, y + b);
      ctx.beginPath();
      ctx.moveTo(-s * 0.42, -s * 1.9); ctx.lineTo(s * 0.42, -s * 1.9); ctx.lineTo(s * 0.42, -s * 0.9);
      ctx.lineTo(s, -s * 0.9); ctx.lineTo(0, 0); ctx.lineTo(-s, -s * 0.9); ctx.lineTo(-s * 0.42, -s * 0.9); ctx.closePath();
      var g = ctx.createLinearGradient(-s, 0, s, 0);
      g.addColorStop(0, '#ffb81f'); g.addColorStop(0.4, '#fff2a0'); g.addColorStop(1, '#f59f00');
      ctx.fillStyle = g; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 7; ctx.shadowOffsetY = 3;
      ctx.stroke(); ctx.fill();
      ctx.restore();
    }

    function male() {
      if (!L || !G || !BW) return;
      var t = jetzt(), i, j;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, BW, BH);
      var einP = V.ein ? Math.min(1, (t - V.ein) / 320) : 1;
      if (einP >= 1) V.ein = 0;
      for (i = 0; i < V.r.length; i++) {
        var p = L.pos[i]; if (!p) continue;
        var s = p.s, m = schaleMass(s), dx = 0;
        if (V.sh && V.sh.t === i) {
          var sp = (t - V.sh.t0) / 340;
          if (sp >= 1) V.sh = null; else dx = Math.sin(sp * Math.PI * 5) * 6 * (1 - sp);
        }
        var hinten = sprSchaleH(s), vorn = sprSchaleV(s), bx = p.x0 - PAD + dx, bY = p.yT - PAD;
        bild(hinten, bx, bY);
        if (V.sp[i]) {
          var au = V.auf[i];
          bild(vorn, bx, bY);
          maleDeckel(p, V.sp[i], dx, au ? Math.max(0, Math.min(1, (t - au.t0) / au.dur)) : 0);
          continue;
        }
        var istGs = V.eis[i] && V.gs[i], auE = V.auf[i], aufP = auE ? Math.max(0, Math.min(1, (t - auE.t0) / auE.dur)) : 0;
        if (istGs && !auE) { bild(vorn, bx, bY); maleGeschenk(p, V.eis[i], dx, 0); continue; } // Inhalt bleibt verborgen
        var r = V.r[i], mg = V.mg[i], pop = V.pop[i], ng = 0, lift = 0, liftP = 0, mp = 0, pp = 1;
        if (V.sel === i) { ng = gruppe(r); liftP = Math.min(1, (t - V.selT) / (redMo ? 1 : 150)); lift = L.lift * s * eo(liftP); }
        if (mg) mp = Math.max(0, Math.min(1, (t - mg.t0) / mg.dur));
        if (pop) { pp = (t - pop.t0) / 720; if (pp >= 1) { delete V.pop[i]; pop = null; } }
        if (V.nur[i] && !V.eis[i]) maleSchild(p, V.nur[i], dx);
        // Münzen, die gerade in diese Schale hinein- oder aus ihr herausgleiten, liegen hinter allen anderen
        for (j = V.fl.length - 1; j >= 0; j--) { var fa = V.fl[j], fpa = flugPos(fa, t); if (fpa && fpa.an === i) muenzeFlug(fa.v, fpa.x + dx, fpa.y, fa.s1, 0); }
        for (j = 0; j < V.fl.length; j++) { var fb = V.fl[j], fpb = flugPos(fb, t); if (fpb && fpb.ab === i) muenzeFlug(fb.v, fpb.x + dx, fpb.y, fb.s0, 0); }
        for (j = r.length - 1; j >= 0; j--) { // von hinten nach vorn: die vorderste Münze ganz zuletzt
          var P = mpos(i, j), x = P.x + dx, y = P.y, w = LEAN, sc = 1, oben = ng && j >= r.length - ng;
          if (mg) y += (mpos(i, (r.length - 1) / 2).y - y) * mp * mp * 0.85; // rücken zur Mitte zusammen
          var kp = V.kip[i + '_' + j];
          if (kp) { var qk = (t - kp) / 520; if (qk >= 1) delete V.kip[i + '_' + j]; else w += 0.3 * Math.exp(-5 * qk) * Math.cos(qk * 13); }
          if (oben) { y -= lift; ctx.shadowColor = '#ffdc5a'; ctx.shadowBlur = 16 * liftP * U; }
          var gl = V.glut && schmilzt(r[j], V.glut.lo); // diese Münzen schmelzen gleich ein: glühen orange und zittern
          if (gl) { var qg = Math.min(1, (t - V.glut.t0) / 450); ctx.shadowColor = 'rgba(255,110,20,' + (0.6 + 0.4 * qg) + ')'; ctx.shadowBlur = 22 * U * qg; if (!redMo) w += Math.sin(t / 45 + j * 1.7) * 0.07 * qg; }
          if (pop && j >= r.length - pop.n) { var q3 = Math.min(1, pp / 0.42); sc = 1 + 0.38 * Math.sin(q3 * Math.PI) * (1 - q3 * 0.5); }
          if (einP < 1) y -= (1 - eo(einP)) * 12;
          muenzeK(r[j], x, y, s, w, j === 0 || mp > 0.6, einP, sc);
          if (oben || gl) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; }
        }
        if (pop && pp > 0.3 && !redMo) { // Glanz-Funkeln wandert über die neuen Münzen
          var qs = (pp - 0.3) / 0.7, gxm = p.cx + dx - L.rx * s * (1 - 2 * qs), gym = mpos(i, 0).y - m.D * (0.8 - 0.45 * qs), gs = m.D * 0.2 * Math.sin(qs * Math.PI);
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,255,255,.95)';
          ctx.beginPath(); ctx.moveTo(gxm, gym - gs * 2); ctx.quadraticCurveTo(gxm, gym, gxm + gs * 2, gym); ctx.quadraticCurveTo(gxm, gym, gxm, gym + gs * 2);
          ctx.quadraticCurveTo(gxm, gym, gxm - gs * 2, gym); ctx.quadraticCurveTo(gxm, gym, gxm, gym - gs * 2); ctx.fill(); ctx.restore();
        }
        if (mg) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          var rad = m.D * (0.6 + mp * 1.0), yc = rohrMitte(i).y;
          var gg = ctx.createRadialGradient(p.cx, yc, 0, p.cx, yc, rad);
          gg.addColorStop(0, 'rgba(255,250,210,' + (0.95 * mp) + ')'); gg.addColorStop(0.45, 'rgba(255,220,120,' + (0.5 * mp) + ')'); gg.addColorStop(1, 'rgba(255,200,80,0)');
          ctx.fillStyle = gg; ctx.fillRect(p.cx - rad, yc - rad, rad * 2, rad * 2);
          ctx.restore();
        }
        bild(vorn, bx, bY);
        if (V.eis[i]) { if (V.gs[i]) maleGeschenk(p, V.eis[i], dx, aufP); else maleEis(p, V.eis[i], dx, aufP); }
        else if (V.nur[i]) maleSchildRand(p, V.nur[i], dx);
        var rbZ = rbAn && r.length < CAP && !V.eis[i];
        if (V.sel === i || (hammerAn && r.length && !V.eis[i]) || rbZ) {
          schalePfad(ctx, p.x0 + dx, p.yT, m, 3);
          ctx.lineWidth = 3;
          var puls = redMo ? 0.9 : 0.6 + 0.35 * Math.sin(t / 180);
          ctx.strokeStyle = hammerAn ? 'rgba(255,140,90,' + puls + ')' : rbZ ? 'rgba(205,140,255,' + puls + ')' : '#ffe27a';
          ctx.shadowColor = hammerAn ? '#ff7a3a' : rbZ ? '#b36bff' : '#ffd24a'; ctx.shadowBlur = 14;
          ctx.stroke(); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
        }
      }
      // fliegende / rollende Münzen
      for (i = 0; i < V.fl.length; i++) {
        var f = V.fl[i], fp = flugPos(f, t);
        if (!fp || fp.an != null || fp.ab != null) continue; // die stecken gerade in einer Schale (oben schon gemalt)
        muenzeFlug(f.v, fp.x, fp.y, (f.s0 + (f.s1 - f.s0) * fp.e) * (fp.gr || 1), redMo ? 0 : fp.dreh);
      }
      // Lichtblitze beim Verschmelzen
      for (i = V.bl.length - 1; i >= 0; i--) {
        var bz = V.bl[i], qb = (t - bz.t0) / bz.dur;
        if (qb >= 1) { V.bl.splice(i, 1); continue; }
        if (qb < 0) continue;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        var rb = bz.r * (0.5 + 1.3 * eo(qb)), gb2 = ctx.createRadialGradient(bz.x, bz.y, 0, bz.x, bz.y, rb);
        gb2.addColorStop(0, 'rgba(255,255,240,' + (1 - qb) + ')'); gb2.addColorStop(0.35, 'rgba(255,230,150,' + (0.6 * (1 - qb)) + ')'); gb2.addColorStop(1, 'rgba(255,210,90,0)');
        ctx.fillStyle = gb2; ctx.fillRect(bz.x - rb, bz.y - rb, rb * 2, rb * 2);
        ctx.strokeStyle = 'rgba(255,250,220,' + (0.85 * (1 - qb)) + ')'; ctx.lineWidth = 2 * U; ctx.lineCap = 'round';
        ctx.beginPath();
        for (j = 0; j < 8; j++) {
          var wk = j * Math.PI / 4 + qb * 0.6, r0 = rb * 0.35, r1 = rb * (j % 2 ? 0.8 : 1.15);
          ctx.moveTo(bz.x + Math.cos(wk) * r0, bz.y + Math.sin(wk) * r0); ctx.lineTo(bz.x + Math.cos(wk) * r1, bz.y + Math.sin(wk) * r1);
        }
        ctx.stroke(); ctx.restore();
      }
      // Funken
      for (i = V.pt.length - 1; i >= 0; i--) {
        var k = V.pt[i], a = (t - k.t0) / k.dur;
        if (a >= 1) { V.pt.splice(i, 1); continue; }
        if (a < 0) continue;
        var px = k.x + k.vx * a, py2 = k.y + k.vy * a + k.g * a * a, s2 = k.s * (1 - a * 0.6);
        ctx.globalAlpha = 1 - a * a;
        ctx.fillStyle = k.c;
        ctx.beginPath();
        if (k.art === 1) { ctx.arc(px, py2, s2, 0, 6.2832); }
        else {
          ctx.moveTo(px, py2 - s2 * 2); ctx.quadraticCurveTo(px, py2, px + s2 * 2, py2); ctx.quadraticCurveTo(px, py2, px, py2 + s2 * 2);
          ctx.quadraticCurveTo(px, py2, px - s2 * 2, py2); ctx.quadraticCurveTo(px, py2, px, py2 - s2 * 2);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Lern-Pfeil
      if (tipp && !DLG && !V.ev.length && !hammerAn && !rbAn) {
        var zt = V.sel == null ? tipp.a : (V.sel === tipp.a ? tipp.b : -1);
        if (V.sel != null && zt < 0) { // andere Schale gewählt: zeig ein passendes Ziel
          for (var zb = 0; zb < G.r.length; zb++) if (G.r[zb].length && kannZiehen(G, V.sel, zb)) { zt = zb; break; }
        }
        if (zt >= 0 && L.pos[zt]) {
          var pz = L.pos[zt], nz = V.r[zt].length;
          malePfeil(V.sel == null && nz ? mpos(zt, nz - 1).x : mpos(zt, Math.min(CAP - 1, nz)).x, pz.top - 4, t);
        }
      }
    }

    function beschaeftigt() {
      if (V.ev.length || V.fl.length || V.pt.length || V.bl.length || V.sh || V.ein || V.glut || hammerAn || rbAn) return true;
      for (var k in V.mg) return true;
      for (k in V.pop) return true;
      for (k in V.auf) return true;
      for (k in V.kip) return true;
      if (V.sel != null && jetzt() - V.selT < 200) return true;
      if (tipp && !DLG && !redMo) return true;
      return false;
    }
    function tick() {
      raf = 0;
      if (tot || document.hidden) return;
      var t = jetzt(), n = 0;
      while (V.ev.length && V.ev[0].at <= t && n++ < 200) V.ev.shift().fn(false);
      male();
      if (beschaeftigt()) raf = requestAnimationFrame(tick);
    }
    function los() { if (!raf && !tot && !document.hidden) raf = requestAnimationFrame(tick); }

    function funken(cx, cy, n, breit, farben) {
      if (redMo) n = Math.min(n, 4);
      var t = jetzt();
      farben = farben || ['#fff', '#ffe9a0', '#ffd24a', '#fff6d0'];
      for (var i = 0; i < n; i++) {
        var w = Math.random() * 6.2832, sp = 30 + Math.random() * breit;
        V.pt.push({ x: cx + (Math.random() - 0.5) * 10, y: cy + (Math.random() - 0.5) * 10, vx: Math.cos(w) * sp, vy: Math.sin(w) * sp - 20, g: 60,
          t0: t + Math.random() * 80, dur: 500 + Math.random() * 500, s: (1.6 + Math.random() * 2.2) * U, c: farben[i % farben.length], art: i % 3 === 0 ? 1 : 0 });
      }
    }

    /* ---------- Ton (alles selbst erzeugt) ---------- */
    var AC = null, master = null, letzterKlimper = 0;
    function audioAn() {
      if (!S.ton || tot) return;
      try {
        if (!AC) {
          var C = window.AudioContext || window.webkitAudioContext;
          if (!C) return;
          AC = new C();
          master = AC.createGain(); master.gain.value = 0.55;
          var comp = AC.createDynamicsCompressor();
          master.connect(comp); comp.connect(AC.destination);
        }
        if (AC.state === 'suspended' && !document.hidden) AC.resume();
      } catch (e) { AC = null; }
    }
    function bereit() { return S.ton && AC && AC.state === 'running' && !document.hidden; }
    function osz(typ, f, t0, dur, vol, f2) {
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = typ; o.frequency.setValueAtTime(f, t0);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master);
      o.start(t0); o.stop(t0 + dur + 0.03);
    }
    function klimper() {
      if (!bereit()) return;
      var t = AC.currentTime;
      if (t - letzterKlimper < 0.03) return;
      letzterKlimper = t;
      var f = 2000 + Math.random() * 1500;
      osz('sine', f, t, 0.1 + Math.random() * 0.07, 0.05);
      osz('sine', f * 1.51, t, 0.08, 0.026);
      osz('sine', f * 2.33, t, 0.05, 0.012);
      osz('triangle', 480 + Math.random() * 140, t, 0.035, 0.03);
    }
    function tonHeben() { if (bereit()) osz('sine', 1150 + Math.random() * 250, AC.currentTime, 0.06, 0.035); }
    function tonFusion() {
      if (!bereit()) return;
      var t = AC.currentTime, b = 1175 * Math.pow(2, (Math.floor(Math.random() * 5) - 2) / 12), n = [0, 4, 7, 12, 16, 19, 24];
      for (var i = 0; i < n.length; i++) osz('sine', b * Math.pow(2, n[i] / 12), t + 0.3 + i * 0.05, 0.34, 0.035);
      osz('triangle', b / 2, t, 0.5, 0.04, b);
    }
    function tonAuf() { if (!bereit()) return; var t = AC.currentTime; osz('triangle', 784, t, 0.2, 0.06); osz('triangle', 1047, t + 0.12, 0.2, 0.06); osz('triangle', 1319, t + 0.24, 0.35, 0.06); }
    function tonNein() { if (bereit()) osz('sine', 250, AC.currentTime, 0.15, 0.07, 170); }
    function tonWisch() { if (bereit()) osz('sine', 700, AC.currentTime, 0.22, 0.035, 1500); }
    function tonGlut() { if (!bereit()) return; var t = AC.currentTime; osz('triangle', 540, t, 0.45, 0.045, 240); osz('sine', 1620, t + 0.06, 0.3, 0.015, 700); }
    function tonRegenbogen() {
      if (!bereit()) return;
      var t = AC.currentTime, n = [0, 4, 7, 11, 14, 19];
      for (var i = 0; i < n.length; i++) osz('sine', 880 * Math.pow(2, n[i] / 12), t + i * 0.07, 0.4, 0.03);
    }
    function tonSieg() {
      if (!bereit()) return;
      var t = AC.currentTime, n = [523.25, 659.25, 783.99, 1046.5], i;
      for (i = 0; i < 4; i++) { osz('triangle', n[i], t + i * 0.15, 0.3, 0.075); osz('sine', n[i] * 2, t + i * 0.15, 0.2, 0.02); }
      for (i = 0; i < 4; i++) osz('triangle', n[i], t + 0.62, 0.95, 0.045);
      osz('sine', 2093, t + 0.62, 0.8, 0.02);
    }
    function vib(ms) {
      if (!S.vib || !navigator.vibrate) return;
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; // erst nach dem ersten echten Tippen
      try { navigator.vibrate(ms); } catch (e) { /* egal */ }
    }

    /* ---------- Hinweise ---------- */
    var grund = '', kurz = '', hintTimer = 0, keinZugGesagt = false;
    function zeigeHint() { var x = kurz || grund; if (hintEl.textContent !== x) hintEl.textContent = x; }
    function hinweis(txt, ms) {
      kurz = txt; clearTimeout(hintTimer);
      hintTimer = setTimeout(function () { kurz = ''; zeigeHint(); }, ms || 3200);
      zeigeHint();
    }
    function leerBrett() { for (var i = 0; i < G.r.length; i++) if (G.r[i].length) return false; return true; }
    function lage() { // Was soll man als Nächstes tun? Hinweis, Pfeil, pulsierender Knopf
      if (!G) return;
      var z = G.won ? null : besterZug(G), lern = G.lv <= 3;
      tipp = (lern && z && !G.won) ? z : null;
      var g = '';
      if (G.won) g = '';
      else if (hammerAn) g = '🔨 Tippe die Schale an, aus der die vordersten Münzen weg sollen';
      else if (rbAn) g = '🌈 Tippe die Schale an, auf die die Regenbogen-Münze soll';
      else if (V.sel != null) g = lern ? 'Jetzt die Schale antippen, wo die Münzen hin sollen' : '';
      else if (leerBrett()) g = '👇 Tippe auf „Neue Münzen“';
      else if (z) g = lern ? (G.lv === 1 ? 'Tippe eine Schale an, dann die Ziel-Schale' : 'Lege gleiche Zahlen zusammen – 10 Stück verschmelzen') : '';
      else if (frei(G) > 0) {
        if (lern) g = '👇 Hol dir neue Münzen';
        else if (!keinZugGesagt && !kurz) { keinZugGesagt = true; hinweis('Kein Zug mehr? 👇 Hol dir neue Münzen', 4000); }
      }
      if (z) keinZugGesagt = false;
      grund = g; zeigeHint();
      var puls = !G.won && !hammerAn && !rbAn && V.sel == null && !z && frei(G) > 0;
      if (btnGeben.classList.contains('mt-puls') !== puls) btnGeben.classList.toggle('mt-puls', puls);
      var b = turboBtns[1].querySelector('.mt-badge');
      b.textContent = G.ex >= 2 ? '0' : 'noch ' + (2 - G.ex);
      turboBtns[1].classList.toggle('mt-leer', G.ex >= 2);
      turboBtns[2].classList.toggle('mt-an', hammerAn);
      turboBtns[4].classList.toggle('mt-an', rbAn);
      regenbogenZeigen();
      los();
    }
    // Regenbogen-Knopf: ab Level 4 da; der Ring zeigt, wie voll er mit eingeschmolzenen Münzen ist
    function regenbogenZeigen() {
      var b = turboBtns[4], mit = G.lv >= NEU.rb || !!S.gesehen.rb;
      if (root.classList.contains('mt-5t') !== mit) { root.classList.toggle('mt-5t', mit); groesse(); }
      var p = Math.max(0, Math.min(TOPF, V.topf | 0));
      b.style.setProperty('--p', String(Math.round(100 * p / TOPF)));
      b.querySelector('.mt-badge').textContent = p + '/' + TOPF;
    }
    function schluck() { // der Regenbogen-Knopf „schluckt“ die eingeschmolzenen Münzen
      var b = turboBtns[4];
      b.classList.remove('mt-schluck'); void b.offsetWidth; b.classList.add('mt-schluck');
      setTimeout(function () { b.classList.remove('mt-schluck'); }, 650);
    }
    function rbZielPunkt() { // Mitte des Regenbogen-Knopfs, umgerechnet ins Spielfeld (liegt unterhalb davon)
      var b = turboBtns[4], cr = cv.getBoundingClientRect(), br = b.getBoundingClientRect();
      if (!br.width || !cr.width) return { x: BW / 2, y: BH + 40 };
      var sx = BW / cr.width;
      return { x: (br.left + br.width / 2 - cr.left) * sx, y: (br.top + 25 * U - cr.top) * sx };
    }

    function hud() {
      elLvl.textContent = 'Level ' + G.lv;
      elZiel.innerHTML = miniHTML(G.zi, S.sorte);
      var cnt = 0, da = 0, i, j;
      for (i = 0; i < V.r.length; i++) for (j = 0; j < V.r[i].length; j++) { if (V.r[i][j] === V.top) cnt++; if (V.r[i][j] > da) da = V.r[i][j]; }
      var span = Math.max(1, G.zi - G.st);
      var fr = V.top >= G.zi ? 1 : (V.top - G.st + Math.min(0.9, cnt / CAP)) / span;
      elFill.style.width = fr <= 0 ? '0' : Math.max(6, Math.round(fr * 100)) + '%';
      /* 09.12.: nur zeigen, was wirklich auf dem Tisch liegt (vorher stand hier der Startwert des Levels, z. B. „3“, obwohl noch keine 3 da war) */
      elBarTxt.innerHTML = V.top >= G.zi ? 'Geschafft!' : da ? 'Höchste Münze: ' + da : 'Los geht’s!';
    }

    /* ---------- Animationen zu den Ereignissen der Spiellogik ---------- */
    function rohrMitte(t) { var p = L.pos[t]; return { x: p.cx, y: p.yc0 + p.s * (4.5 * L.step + 0.5 * L.D) }; }

    function spiele(ev, liftVon) {
      var t = jetzt(), k = redMo ? 0.02 : 1;
      ev.forEach(function (e) {
        var i;
        if (e.typ === 'zug') {
          var pa = L.pos[e.a], pb = L.pos[e.b], la = V.r[e.a].length, lb = V.r[e.b].length;
          var lift = liftVon === e.a ? L.lift * pa.s : 0;
          var ziel0 = V.r[e.b].length;
          V.r[e.a].length = la - e.n;
          for (i = 0; i < e.n; i++) (function (i) {
            var f = { v: e.v, art: 1, a: e.a, b: e.b, x0: mpos(e.a, la - 1 - i).x, y0: mpos(e.a, la - 1 - i).y - lift, x1: mpos(e.b, lb + i).x, y1: mpos(e.b, lb + i).y,
              top0: pa.top, top1: pb.top, s0: pa.s, s1: pb.s, t0: t + i * 80 * k, dur: 470 * k };
            V.fl.push(f);
            plan(f.t0 + f.dur, function (fast) {
              var ix = V.fl.indexOf(f); if (ix >= 0) V.fl.splice(ix, 1);
              V.r[e.b].push(e.v);
              if (!fast) { V.kip[e.b + '_' + (V.r[e.b].length - 1)] = jetzt(); klimper(); if (i === 0) vib(8); }
            });
          })(i);
          t += (e.n - 1) * 80 * k + 470 * k;
        } else if (e.typ === 'geben') {
          var pend = {}, idx = 0, vonRB = (e.gratis || e.turbo) ? rbZielPunkt() : null; // Regenbogen-Münze kommt aus dem Regenbogen-Knopf
          if (e.gratis) plan(t, function (fast) {
            V.topf = e.rest != null ? e.rest : Math.max(0, V.topf - TOPF); regenbogenZeigen();
            if (!fast) { schluck(); tonRegenbogen(); vib([20, 40, 20]); hinweis('🌈 Dein Regenbogen ist voll – eine Regenbogen-Münze für dich!', 4000); }
          });
          e.liste.forEach(function (g) {
            var p = L.pos[g.t];
            for (var m = 0; m < g.n; m++) (function () {
              var j = V.r[g.t].length + (pend[g.t] || 0);
              pend[g.t] = (pend[g.t] || 0) + 1;
              var f = { v: g.v, art: 2, b: g.t, x0: vonRB ? vonRB.x : BW / 2 + (p.cx - BW / 2) * 0.45, y0: vonRB ? vonRB.y : BH + L.D * 1.6, x1: mpos(g.t, j).x, y1: mpos(g.t, j).y, top1: p.top,
                s0: 1.5, s1: p.s, t0: t + idx * 50 * k, dur: 560 * k }; // rollt groß von vorn herein
              idx++;
              V.fl.push(f);
              plan(f.t0 + f.dur, function (fast) {
                var ix = V.fl.indexOf(f); if (ix >= 0) V.fl.splice(ix, 1);
                V.r[g.t].push(g.v);
                if (!fast) { V.kip[g.t + '_' + (V.r[g.t].length - 1)] = jetzt(); klimper(); }
              });
            })();
          });
          if (idx) { t += (idx - 1) * 50 * k + 560 * k; vib(12); }
        } else if (e.typ === 'fusion') {
          var t1 = t + 60 * k, d = 560 * k;
          plan(t1, function (fast) { V.mg[e.t] = { t0: t1, dur: d }; if (!fast) tonFusion(); });
          plan(t1 + d, function (fast) {
            delete V.mg[e.t];
            V.r[e.t] = [e.v + 1, e.v + 1];
            if (e.v + 1 > V.top) V.top = e.v + 1;
            if (V.nur[e.t]) V.nur[e.t] = e.v + 1;
            for (var q = 0; q < V.eis.length; q++) if (V.eis[q] > 1) V.eis[q]--; // Eis/Geschenk zählen sichtbar mit
            hud();
            if (!fast) {
              V.pop[e.t] = { t0: jetzt(), n: 2 };
              var m = rohrMitte(e.t);
              V.bl.push({ x: m.x, y: m.y, t0: jetzt(), dur: 460, r: L.D * 1.25 * L.pos[e.t].s });
              funken(mpos(e.t, 0).x, m.y, 18, 120);
              funken(m.x, m.y, 8, 70);
              vib(30);
            }
          });
          t = t1 + d + 420 * k;
        } else if (e.typ === 'auf') {
          var tA = t, dA = 700 * k; // Schloss schnappt auf und fällt weg
          plan(tA, function (fast) {
            if (fast) return;
            V.auf[e.t] = { t0: tA, dur: dA };
            tonAuf(); vib(20);
            hinweis('🎉 Hurra, eine neue Schale ist aufgegangen!', 3600);
          });
          plan(tA + dA, function (fast) {
            delete V.auf[e.t];
            V.sp[e.t] = 0;
            if (!fast) { var m = rohrMitte(e.t); funken(m.x, m.y, 26, 150, ['#fff', '#ffd24a', '#9be37a', '#7ad1ff', '#ff9ac0']); }
          });
          t += dA + 120 * k;
        } else if (e.typ === 'weg') {
          // 09.12. (sein Wunsch): Einschmelzen soll man mitbekommen. Erst glühen die Münzen orange und zittern,
          // dann fliegen sie in den Regenbogen-Knopf unten, und dessen Ring füllt sich.
          var tG = t, dG = 800 * k, dF = 1050 * k;
          plan(tG, function (fast) {
            // Hinweis und erstmalige Erklärung auch dann, wenn man schnell weitertippt (dann ohne Glühen)
            var zahlen = [];
            for (var a = 0; a < V.r.length; a++) for (var j = 0; j < V.r[a].length; j++) {
              var c = V.r[a][j]; if (schmilzt(c, e.lo) && zahlen.indexOf(wert(c)) < 0) zahlen.push(wert(c));
            }
            zahlen.sort(function (x, y) { return x - y; });
            var wer = zahlen.length ? 'Die ' + zahlen.map(function (z) { return z + 'er'; }).join(' und ') : 'Die kleinen Münzen';
            hinweis('✨ ' + wer + ' brauchst du nicht mehr – sie schmelzen in deinen Regenbogen', 4400);
            if (!S.gesehen.weg) wegNeu = true;
            if (fast) return;
            V.glut = { lo: e.lo, t0: jetzt() };
            tonGlut(); vib(15);
          });
          plan(tG + dG, function (fast) {
            V.glut = null;
            var ziel = rbZielPunkt(), n3 = 0, t3 = jetzt();
            for (var a = 0; a < V.r.length; a++) {
              var r = V.r[a], p = L.pos[a], neuR = [];
              for (var j = 0; j < r.length; j++) {
                if (!schmilzt(r[j], e.lo)) { neuR.push(r[j]); continue; }
                if (!fast && n3 < 48) {
                  var P = mpos(a, j);
                  V.fl.push({ v: r[j], art: 3, x0: P.x, y0: P.y, x1: ziel.x, y1: ziel.y, s0: p.s, s1: 0.4, t0: t3 + (n3 % 12) * 30, dur: 640 });
                  n3++;
                }
              }
              if (neuR.length && neuR[neuR.length - 1] < 0) neuR[neuR.length - 1] = -neuR[neuR.length - 1];
              V.r[a] = neuR;
            }
            hud();
          });
          plan(tG + dG + dF, function (fast) {
            for (var i3 = V.fl.length - 1; i3 >= 0; i3--) if (V.fl[i3].art === 3) V.fl.splice(i3, 1);
            V.topf = Math.min(TOPF, e.topf); regenbogenZeigen();
            if (!fast) { schluck(); klimper(); }
          });
          t += dG + dF + 100 * k;
        } else if (e.typ === 'zeig') { // verdeckte Münze dreht sich um
          plan(t, function (fast) {
            var r = V.r[e.t]; if (r.length && r[r.length - 1] < 0) r[r.length - 1] = -r[r.length - 1];
            if (!fast) { V.pop[e.t] = { t0: jetzt(), n: 1 }; klimper(); }
          });
          t += 120 * k;
        } else if (e.typ === 'taut' || e.typ === 'gesch') { // Eis taut weg / Geschenk geht auf
          var tT = t, dT = 850 * k, gesch = e.typ === 'gesch';
          plan(tT, function (fast) {
            if (fast) return;
            V.auf[e.t] = { t0: tT, dur: dT };
            if (gesch) tonRegenbogen(); else tonAuf();
            vib(20);
            hinweis(gesch ? '🎁 Das Geschenk ist offen – Regenbogen-Münzen für dich!' : '❄️ Die Eis-Schale ist aufgetaut – die Münzen darin gehören jetzt dir!', 3800);
          });
          plan(tT + dT, function (fast) {
            delete V.auf[e.t];
            V.eis[e.t] = 0; V.gs[e.t] = 0;
            if (!fast) { var m = rohrMitte(e.t); funken(m.x, m.y, 26, 150, gesch ? ['#fff', '#ff5a5a', '#ffe14a', '#62d36a', '#4aa8ff', '#a46cff'] : ['#fff', '#e0f6ff', '#9ad7ff']); }
          });
          t += dT + 120 * k;
        } else if (e.typ === 'neu') {
          plan(t, function (fast) {
            sync(); hud();
            if (!fast) { V.ein = jetzt(); tonWisch(); klimper(); }
          });
          t += 340 * k;
        } else if (e.typ === 'sieg') {
          plan(t + 350 * k, function () { zeigeSieg(); });
          t += 350 * k;
        }
      });
      plan(t + 40, function () { sync(); hud(); nachRuhe(); });
      los();
    }

    function nachRuhe() {
      lage();
      if (!G.won && !DLG && wegNeu) { wegNeu = false; zeigeNeu('weg'); return; } // beim ersten Einschmelzen kurz erklären
      if (!G.won && !DLG && frei(G) === 0) zeigeFest();
    }

    /* ---------- Spielzüge ---------- */
    function merke() {
      hist.push(JSON.stringify({ r: G.r, sp: G.sp, eis: G.eis, gs: G.gs, nur: G.nur, top: G.top, vs: G.vs, topf: G.topf }));
      if (hist.length > 40) hist.shift();
    }
    function nachAktion(ev, liftVon) {
      if (G.won && !G.gez) siegBuchen();
      sichern();
      spiele(ev, liftVon);
      lage();
    }
    var neuFrei = [];
    function siegBuchen() {
      G.gez = 1;
      var vorher = sterneGesamt();
      var st = G.tu === 0 ? 3 : G.tu <= 2 ? 2 : 1;
      G.sterne = st;
      if ((S.st[G.lv] | 0) < st) S.st[G.lv] = st;
      if (G.tu === 0) S.md[G.lv] = 1;
      if (S.max < G.lv + 1) S.max = G.lv + 1;
      var nachher = sterneGesamt();
      neuFrei = FREI.filter(function (f) { return f.ab > vorher && f.ab <= nachher; });
    }

    function wackel(t) { V.sh = { t: t, t0: jetzt() }; tonNein(); vib(18); los(); }

    function tippSchacht(t) {
      flush(); audioAn();
      if (DLG || G.won || t < 0 || t >= G.r.length) return;
      if (G.sp[t]) {
        wackel(t); V.sel = null;
        hinweis('🔒 Diese Schale ist noch zu. Sie geht von selbst auf, sobald du eine ' + G.sp[t] + ' hast.', 4200);
        lage(); return;
      }
      if (G.eis[t]) {
        var mal = G.eis[t] + (G.eis[t] === 1 ? ' Verschmelzung' : ' Verschmelzungen');
        wackel(t); V.sel = null;
        hinweis(G.gs[t] ? '🎁 Das Geschenk geht nach ' + mal + ' auf – drin sind Regenbogen-Münzen!' : '❄️ Diese Schale ist eingefroren. Sie taut nach ' + mal + ' auf.', 4400);
        lage(); return;
      }
      if (rbAn) { // Turbo „Regenbogen“: eine Regenbogen-Münze auf diese Schale
        if (G.r[t].length >= CAP) { wackel(t); hinweis('Diese Schale ist voll. Tippe eine Schale mit Platz an.'); return; }
        merke();
        G.tu++; rbAn = false;
        G.r[t].push(RB);
        var evR = [{ typ: 'geben', liste: [{ t: t, v: RB, n: 1 }], turbo: 1 }];
        pruefe(G, evR);
        tonRegenbogen(); vib(15);
        hinweis('🌈 Eine Regenbogen-Münze – sie passt auf jede Zahl!');
        nachAktion(evR);
        return;
      }
      if (hammerAn) {
        if (!G.r[t].length) { wackel(t); hinweis('Hier liegt nichts. Tippe eine Schale mit Münzen an.'); return; }
        merke();
        var p = L.pos[t], n0 = G.r[t].length;
        var n = hammer(G, t);
        G.tu++; hammerAn = false;
        sync();
        for (var i = 0; i < n; i++) funken(mpos(t, n0 - 1 - i).x, mpos(t, n0 - 1 - i).y - 0.5 * L.D * p.s, 5, 90, ['#fff', '#ffd9a0', '#ffb070']);
        tonNein(); klimper(); vib(25);
        hinweis('🔨 Weg damit! ' + n + (n === 1 ? ' Münze' : ' Münzen') + ' entfernt.');
        sichern(); hud(); nachRuhe();
        return;
      }
      if (V.sel == null) {
        if (!G.r[t].length) { hinweis('Hier liegt noch nichts. Tippe eine Schale mit Münzen an.'); return; }
        V.sel = t; V.selT = jetzt(); tonHeben(); vib(6);
        lage(); return;
      }
      if (V.sel === t) { V.sel = null; lage(); return; }
      var a = V.sel, n2 = kannZiehen(G, a, t);
      V.sel = null;
      if (!n2) {
        wackel(t);
        var oben = G.r[t][G.r[t].length - 1], hand = G.r[a][G.r[a].length - 1];
        if (G.r[t].length >= CAP) hinweis('Diese Schale ist voll. Such dir eine mit Platz aus.');
        else if (G.nur[t] && hand !== G.nur[t]) hinweis('In diese Schale dürfen nur ' + G.nur[t] + 'er (und Regenbogen-Münzen) – so steht es auf dem Schild.', 4600);
        else hinweis('Das passt nicht: Auf eine ' + oben + ' darf nur eine ' + oben + '. Deine ' + hand + ' kann auf eine ' + hand + ', auf eine Regenbogen-Münze oder in eine leere Schale.', 4600);
        lage(); return;
      }
      merke();
      nachAktion(ziehen(G, a, t), a);
    }

    function gebenKlick() {
      flush(); audioAn();
      if (DLG || G.won) return;
      hammerAn = false; rbAn = false;
      V.sel = null;
      if (frei(G) === 0) { zeigeFest(); return; }
      merke();
      nachAktion(geben(G));
    }

    function turbo(i) {
      flush(); audioAn();
      if (G.won) return;
      V.sel = null;
      if (i !== 4) rbAn = false;
      if (i === 0) {
        hammerAn = false;
        if (!hist.length) { hinweis('Es gibt gerade nichts zum Zurücknehmen.'); lage(); return; }
        var s = JSON.parse(hist.pop());
        while (s.r.length < G.r.length) s.r.push([]);
        ['sp', 'eis', 'gs', 'nur'].forEach(function (k) { if (s[k] instanceof Array) G[k] = s[k]; });
        G.r = s.r; G.top = s.top; G.vs = s.vs;
        if (typeof s.topf === 'number') G.topf = s.topf;
        ergaenze(G);
        G.tu++;
        sync(); V.ein = jetzt(); tonWisch();
        hinweis('Der letzte Schritt ist zurückgenommen.');
        sichern(); hud(); nachRuhe();
      } else if (i === 1) {
        hammerAn = false;
        if (!extraSchacht(G)) { hinweis('Mehr als 2 Extra-Schalen gibt es pro Level nicht. Probier den Hammer oder Aufräumen.', 4200); lage(); return; }
        G.tu++;
        sync(); anordnen();
        var m = rohrMitte(G.r.length - 1);
        funken(m.x, m.y, 20, 130, ['#fff', '#b9f0a0', '#ffe27a']);
        tonAuf(); vib(15);
        hinweis('Eine Extra-Schale für dieses Level!');
        sichern(); hud(); nachRuhe();
      } else if (i === 2) {
        hammerAn = !hammerAn;
        lage();
      } else if (i === 3) {
        hammerAn = false;
        if (leerBrett()) { hinweis('Es liegt noch nichts zum Aufräumen da.'); lage(); return; }
        merke();
        G.tu++;
        hinweis('✨ Alles schön sortiert!');
        nachAktion(aufraeumen(G));
      } else if (i === 4) { // Regenbogen-Münze holen: erst den Knopf, dann die Schale antippen
        hammerAn = false;
        if (frei(G) === 0) { hinweis('Alle Schalen sind voll – probier Aufräumen oder den Hammer.', 4000); rbAn = false; lage(); return; }
        rbAn = !rbAn;
        lage();
      }
    }

    // Erklär-Fenster, wenn in einem Level etwas Neues vorkommt (jedes nur einmal)
    var NEU_TEXT = {
      rb: ['🌈', 'Regenbogen-Münzen', 'Sie passen auf jede Zahl, und jede Zahl passt auf sie. Beim Verschmelzen zählen sie einfach mit.'],
      rbt: ['', 'Der Regenbogen unten', 'Antippen, dann eine Schale – schon liegt dort eine Regenbogen-Münze (zählt als Turbo). Außerdem füllt er sich von allein mit eingeschmolzenen Münzen. Ist er voll, gibt es eine Regenbogen-Münze geschenkt.'],
      eis: ['❄️', 'Eis-Schale', 'Die Münzen darin sind eingefroren. Bei jedem Verschmelzen taut das Eis ein Stück – die Zahl zeigt, wie oft noch. Dann gehören sie dir.'],
      nur: ['🏷️', 'Zahl-Schale', 'Auf dem Schild steht, welche Zahl hinein darf (Regenbogen-Münzen auch). Verschmelzen sie dort, wandert das Schild eine Zahl weiter.'],
      verd: ['❓', 'Verdeckte Münzen', 'Manche Münzen liegen umgedreht. Sobald sie ganz vorn liegen, drehen sie sich um.'],
      gs: ['🎁', 'Geschenk-Schale', 'Darin liegen 2 Regenbogen-Münzen. Das Geschenk geht nach ein paar Verschmelzungen von selbst auf.'],
      bonus: ['⭐', 'Bonus-Level', 'Jedes zehnte Level ist ein Bonus-Level: besonders viele Regenbogen-Münzen und ein Geschenk.'],
      weg: ['✨', 'Wohin verschwinden die kleinen Münzen?', 'Sobald du eine neue größte Münze hast, brauchst du die kleinsten Zahlen nicht mehr. Sie leuchten kurz orange und fliegen dann in deinen Regenbogen unten. Bei ' + TOPF + ' Stück ist er voll – dann bekommst du eine Regenbogen-Münze geschenkt. Es geht nichts verloren, was du noch brauchst.']
    };
    function neuImLevel() { // was liegt in diesem Level wirklich auf dem Tisch? (auch bei einem geladenen Spielstand)
      var k = [], t, da = {};
      for (t = 0; t < G.r.length; t++) {
        if (G.eis[t]) da[G.gs[t] ? 'gs' : 'eis'] = 1;
        if (G.nur[t]) da.nur = 1;
        for (var j = 0; j < G.r[t].length; j++) if (G.r[t][j] < 0) da.verd = 1;
      }
      if (G.lv >= NEU.rb) k.push('rb', 'rbt');
      ['eis', 'nur', 'verd', 'gs'].forEach(function (n) { if (da[n]) k.push(n); });
      if (G.bonus) k.push('bonus');
      return k.filter(function (n) { return !S.gesehen[n]; });
    }
    function zeigeNeu(keys) {
      if (typeof keys === 'string') keys = [keys];
      if (!keys.length || DLG) return false;
      var html = '<h2>' + (keys.length === 1 && keys[0] === 'weg' ? '' : 'Neu! ') + (keys.length === 1 ? NEU_TEXT[keys[0]][1] : 'Das gibt es jetzt') + '</h2><div class="mt-liste">';
      keys.forEach(function (n) {
        var T = NEU_TEXT[n], sym = n === 'rb' ? miniHTML(RB, S.sorte) : n === 'rbt' || n === 'weg' ? IK.regenbogen : T[0];
        html += '<div><i>' + sym + '</i><span>' + (keys.length > 1 ? '<b>' + T[1] + ':</b> ' : '') + T[2] + '</span></div>';
        S.gesehen[n] = 1;
      });
      html += '</div>' + gb('ok', '', 'Alles klar', '', '', 'mt-haupt');
      sichern();
      var b = fenster('neu', html);
      b._klick = function () { zu(); lage(); };
      regenbogenZeigen();
      return true;
    }

    function neuesLevel(lv, still) {
      flush();
      G = neu(lv, S.df == null ? 0 : S.df, (Date.now() ^ (Math.random() * 0x7fffffff)) | 0);
      hist = []; V.sel = null; hammerAn = false; rbAn = false; wegNeu = false; V.pt = [];
      sync(); anordnen(); hud(); sichern(); lage(); male();
      if (!still) {
        var R = regeln(lv, G.df);
        var extra = lv === 2 ? ' 10 gleiche verschmelzen zur nächsten Zahl.' : lv === 3 ? ' Wird es eng, helfen die Turbos unten – so oft du willst.' :
          (lv === 4 && R.schloss.length) ? ' Die Schale mit dem 🔒 geht von selbst auf.' : G.bonus ? ' ⭐ Bonus-Level: viele Regenbogen-Münzen!' : '';
        hinweis('Level ' + lv + ': Bastle eine Münze mit der Zahl ' + G.zi + '.' + extra, extra ? 5500 : 3800);
      }
      zeigeNeu(neuImLevel());
    }

    /* ---------- Fenster ---------- */
    function zu() {
      if (DLG) { if (DLG._stop) DLG._stop(); root.removeChild(DLG); DLG = null; dlgArt = ''; }
      los();
    }
    function fenster(art, html, fest) {
      zu();
      var d = h('div', 'mt-dlg'), b = h('div', 'mt-box', html);
      d._fest = !!fest;
      if (!fest) {
        var x = h('button', 'mt-zu', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Schließen');
        x.addEventListener('click', function () { zu(); lage(); });
        b.appendChild(x);
        d.addEventListener('click', function (e) { if (e.target === d) { zu(); lage(); } });
      }
      d.appendChild(b); root.appendChild(d);
      DLG = d; dlgArt = art;
      b.addEventListener('click', function (e) {
        var n = e.target;
        while (n && n !== b && !(n.getAttribute && n.getAttribute('data-a'))) n = n.parentNode;
        if (n && n !== b && b._klick) { audioAn(); b._klick(n.getAttribute('data-a'), n); }
      });
      return b;
    }
    function gb(a, sym, titel, unter, rechts, cls) {
      return '<button type="button" class="mt-gb ' + (cls || '') + '" data-a="' + a + '"><i>' + sym + '</i><span>' + titel + (unter ? '<small>' + unter + '</small>' : '') + '</span>' + (rechts ? '<b>' + rechts + '</b>' : '') + '</button>';
    }

    function zeigeWillkommen() {
      var b = fenster('start',
        '<h2 style="margin-left:0;margin-right:0">Willkommen bei<br>Münz-Türmchen!</h2><p>Wie möchtest du spielen?</p>' +
        gb('d0', '🌱', 'Gemütlich', 'Ganz entspannt, viel Platz') +
        gb('d1', '🙂', 'Normal', 'Ein bisschen knobeln') +
        gb('d2', '🔥', 'Knifflig', 'Für Tüftlerinnen und Tüftler') +
        '<p class="mt-klein">Das kannst du später jederzeit oben unter „⚙ ' + MENUE + '“ ändern.</p>', true);
      b._klick = function (a) {
        S.df = +a.charAt(1);
        zu(); neuesLevel(1);
      };
    }

    function zeigeSchwierigkeit() {
      var html = '<h2>Schwierigkeit</h2>';
      var t = ['Ganz entspannt, viel Platz', 'Ein bisschen knobeln', 'Für Tüftlerinnen und Tüftler'];
      for (var i = 0; i < 3; i++) html += gb('d' + i, STUFEN[i].sym, STUFEN[i].name, t[i], S.df === i ? '✔ gewählt' : '', S.df === i ? 'mt-gew' : '');
      html += '<p class="mt-klein">Wenn du wechselst, fängt das aktuelle Level neu an. Deine Sterne bleiben.</p>';
      var b = fenster('schwer', html);
      b._klick = function (a) {
        var d = +a.charAt(1);
        zu();
        if (d !== S.df) { S.df = d; neuesLevel(G.lv, true); hinweis(STUFEN[d].sym + ' Ab jetzt spielst du „' + STUFEN[d].name + '“. Das Level beginnt neu.', 4200); }
      };
    }

    function schalter(an) { return an ? '✔ an' : 'aus'; }
    function zeigeMehr() {
      var sorte = FREI.filter(function (f) { return f.id === S.sorte; })[0], bg = FREI.filter(function (f) { return f.id === S.bg; })[0];
      var b = fenster('mehr', '<h2>' + MENUE + '</h2>' +
        (startDa() ? gb('heim', '🏠', 'Startbildschirm', 'Zurück zum Anfang', '›') : typeof opts.heim === 'function' ? gb('heim', '🏠', 'Alle Spiele', 'Zurück zur Spiele-Auswahl', '›') : '') +
        gb('level', '🎚️', 'Level aussuchen', 'Jetzt: Level ' + G.lv, '›') +
        gb('sterne', '⭐', 'Sterne und Stufe', sterneGesamt() + ' Sterne · Stufe ' + stufe(), '›') +
        gb('ton', S.ton ? '🔊' : '🔇', 'Ton', '', schalter(S.ton)) +
        gb('vib', '📳', 'Vibration', '', schalter(S.vib)) +
        gb('schwer', STUFEN[S.df].sym, 'Schwierigkeit', STUFEN[S.df].name, '›') +
        gb('sorte', IK.muenze, 'Münz-Sorte', sorte.name, '›') +
        gb('bg', symHTML(bg), 'Hintergrund', bg.name, '›') +
        gb('hilfe', '❓', 'So geht’s', '', '›') +
        gb('neu', '🔄', 'Level neu starten', 'Dieses Level noch einmal von vorn'));
      b._klick = function (a, n) {
        if (a === 'heim') { if (!zumStart()) { flush(); sichern(); if (typeof opts.heim === 'function') opts.heim(); } }
        else if (a === 'level') zeigeLevel();
        else if (a === 'sterne') zeigeSterne();
        else if (a === 'ton') { S.ton = !S.ton; if (S.ton) { audioAn(); setTimeout(klimper, 120); } else if (AC) { try { AC.suspend(); } catch (e) { } } sichern(); zeigeMehr(); }
        else if (a === 'vib') { S.vib = !S.vib; if (S.vib) vib(20); sichern(); zeigeMehr(); }
        else if (a === 'schwer') zeigeSchwierigkeit();
        else if (a === 'sorte') zeigeAuswahl('sorte');
        else if (a === 'bg') zeigeAuswahl('bg');
        else if (a === 'hilfe') zeigeHilfe();
        else if (a === 'neu') { zu(); neuesLevel(G.lv, true); hinweis('🔄 Das Level beginnt von vorn. Viel Spaß!'); }
      };
    }

    function zeigeAuswahl(art) {
      var n = sterneGesamt(), html = '<h2>' + (art === 'sorte' ? 'Münz-Sorte' : 'Hintergrund') + '</h2><p class="mt-klein">Du hast ⭐ ' + n + ' Sterne. Mit Sternen schaltest du Neues frei.</p>';
      FREI.forEach(function (f) {
        if (f.art !== art) return;
        var frei2 = n >= f.ab, gew = (art === 'sorte' ? S.sorte : S.bg) === f.id;
        var bildchen = art === 'sorte' ? '<canvas data-sorte="' + f.id + '" width="10" height="10"></canvas>' : '';
        html += '<button type="button" class="mt-gb ' + (gew ? 'mt-gew' : '') + (frei2 ? '' : ' mt-zuu') + '" data-a="' + f.id + '"><i>' + (frei2 ? symHTML(f) : '🔒') + '</i><span>' + f.name +
          '<small>' + (frei2 ? f.text : 'Gibt es ab ' + f.ab + ' Sternen – dir fehlen noch ' + (f.ab - n)) + '</small></span>' + bildchen + (gew ? '<b>✔</b>' : '') + '</button>';
      });
      var b = fenster('auswahl', html);
      var cs = b.querySelectorAll('canvas[data-sorte]');
      for (var i = 0; i < cs.length; i++) {
        var c = cs[i], rx = 17 * U, ry = rx * 0.8, th = ry * 0.26, w = 2 * rx, d = Math.min(3, window.devicePixelRatio || 1);
        var bw = (w + 4) * 3, bh = 2 * ry + th + 3;
        c.width = bw * d; c.height = bh * d; c.style.width = bw + 'px'; c.style.height = bh + 'px';
        var x = c.getContext('2d'); x.scale(d, d);
        for (var k = 0; k < 3; k++) { x.save(); x.translate(1 + k * (w + 4), 1); maleFront(x, rx, ry, th, k + 1, c.getAttribute('data-sorte'), 0); x.restore(); }
      }
      b._klick = function (id) {
        var f = FREI.filter(function (z) { return z.id === id; })[0];
        if (!istFrei(f)) { hinweis(''); f = null; b.querySelector('.mt-klein').innerHTML = '🔒 Dafür brauchst du noch ein paar Sterne. Jedes geschaffte Level bringt bis zu 3 ⭐.'; return; }
        waehle(f); zu(); hinweis('✨ ' + f.name + ' – schick!');
      };
    }
    function waehle(f) {
      if (f.art === 'sorte') { S.sorte = f.id; SPR = {}; }
      else { root.classList.remove('mt-bg-' + S.bg); S.bg = f.id; root.classList.add('mt-bg-' + S.bg); }
      sichern(); hud(); male();
    }

    function zeigeSterne() {
      var n = sterneGesamt(), st = stufe(), bis = st * STERNE_JE_STUFE - n;
      var html = '<h2>Deine Sterne</h2><p><b>⭐ ' + n + ' Sterne · Sammler-Stufe ' + st + '</b></p>' +
        '<p class="mt-klein">Noch ' + bis + (bis === 1 ? ' Stern' : ' Sterne') + ' bis Stufe ' + (st + 1) + '. Jedes Level bringt bis zu 3 Sterne: 3 ohne Turbo, 2 mit 1–2 Turbos, sonst 1.</p><div class="mt-liste">';
      FREI.forEach(function (f) {
        var da = n >= f.ab;
        html += '<div><i>' + (da ? symHTML(f) : '🔒') + '</i><span><b>' + f.name + '</b><br>' +
          (da ? '✔ hast du schon' + (f.ab ? '' : ' (von Anfang an)') : 'ab ' + f.ab + ' Sternen – dir fehlen noch ' + (f.ab - n)) + '</span></div>';
      });
      html += '</div><p class="mt-klein">Aussuchen kannst du alles oben unter „⚙ ' + MENUE + '“.</p>' + gb('ok', '', 'Alles klar', '', '', 'mt-haupt');
      var b = fenster('sterne', html);
      b._klick = function () { zu(); lage(); };
    }

    function zeigeHilfe() {
      var b = fenster('hilfe', '<h2>So geht’s</h2><div class="mt-liste">' +
        '<div><i>' + IK.muenze + '</i><span>Tippe auf <b>„Neue Münzen“</b>. Es rollen Münzen in die Schalen.</span></div>' +
        '<div><i>👆</i><span><b>Schale antippen:</b> Die vordersten gleichen Münzen heben sich. Dann die Schale antippen, wo sie hin sollen – sie muss leer sein oder vorn dieselbe Zahl haben.</span></div>' +
        '<div><i>✨</i><span>Stehen <b>10 gleiche</b> in einer Schale, verschmelzen sie zu 2 Münzen mit der nächsten Zahl.</span></div>' +
        '<div><i>🎯</i><span>Bastle so die Münze mit der <b>Ziel-Zahl</b> oben.</span></div>' +
        '<div><i>' + IK.hammer + '</i><span>Die <b>Turbos</b> unten helfen, wenn es eng wird. Sie kosten nichts und gehen nie aus. Ohne Turbo gibt es 3 Sterne.</span></div>' +
        '<div><i>' + miniHTML(RB, S.sorte) + '</i><span><b>Regenbogen-Münze:</b> passt auf jede Zahl, und jede Zahl passt auf sie. Beim Verschmelzen zählt sie mit.</span></div>' +
        '<div><i>' + IK.regenbogen + '</i><span><b>Einschmelzen:</b> Hast du eine neue größte Münze, werden die kleinsten Zahlen nicht mehr gebraucht. Sie leuchten orange und fliegen in deinen Regenbogen unten. Bei ' + TOPF + ' Stück gibt es eine Regenbogen-Münze geschenkt.</span></div>' +
        '<div><i>❄️</i><span><b>Eis-Schale</b> und <b>🎁 Geschenk</b> gehen nach ein paar Verschmelzungen auf. Im Geschenk sind Regenbogen-Münzen.</span></div>' +
        '<div><i>🏷️</i><span><b>Zahl-Schale:</b> Nur die Zahl auf dem Schild darf hinein.</span></div>' +
        '<div><i>❓</i><span><b>Verdeckte Münzen</b> drehen sich um, sobald sie vorn liegen.</span></div>' +
        '</div>' + gb('ok', '', 'Verstanden', '', '', 'mt-haupt'));
      b._klick = function () { zu(); lage(); };
    }

    function zeigeLevel(blk) { // 09.12.: bei vielen Leveln in Hunderter-Blöcken
      var B = 100, nb = Math.ceil(S.max / B), k;
      if (blk == null) blk = Math.max(0, Math.min(nb - 1, Math.floor((G.lv - 1) / B)));
      var html = '<h2>Level aussuchen</h2><p class="mt-klein">Alle Level, die du schon erreicht hast.</p>';
      if (nb > 1) {
        html += '<div class="mt-bloecke">';
        for (k = 0; k < nb; k++) html += '<button type="button" class="mt-blk' + (k === blk ? ' mt-gew' : '') + '" data-a="b' + k + '">' + (k * B + 1) + '–' + Math.min(S.max, (k + 1) * B) + '</button>';
        html += '</div>';
      }
      html += '<div class="mt-lvls">';
      for (var i = blk * B + 1; i <= Math.min(S.max, (blk + 1) * B); i++) {
        var s = S.st[i] | 0;
        html += '<button type="button" class="mt-lv' + (i === G.lv ? ' mt-gew' : '') + '" data-a="' + i + '">' + i + '<small>' + (s ? '★★★'.slice(0, s) : '') + (S.md[i] ? '🏅' : '') + '</small></button>';
      }
      html += '</div>';
      var b = fenster('level', html);
      var akt = b.querySelector('.mt-lv.mt-gew'); if (akt && akt.scrollIntoView) akt.scrollIntoView({ block: 'center' });
      b._klick = function (a) {
        if (a.charAt(0) === 'b') { zeigeLevel(+a.slice(1)); return; }
        var lv = +a; zu(); if (lv !== G.lv || G.won) neuesLevel(lv); else lage();
      };
    }

    function zeigeFest() {
      if (DLG) return;
      var html = '<h2>Alles voll!</h2><p>Kein Problem – ein Turbo hilft dir weiter. Such dir einen aus:</p>' +
        gb('t3', IK.besen, 'Aufräumen', 'Sortiert alle Münzen für dich') +
        gb('t2', IK.hammer, 'Hammer', 'Entfernt die vordersten Münzen einer Schale') +
        (G.ex < 2 ? gb('t1', IK.plus, 'Extra-Schale', 'Eine zusätzliche Schale für dieses Level') : '') +
        (hist.length ? gb('t0', IK.zurueck, 'Zurück', 'Nimmt den letzten Schritt zurück') : '') +
        gb('neu', '🔄', 'Nochmal', 'Dieses Level von vorn beginnen', '', 'mt-neben');
      var b = fenster('fest', html);
      b._klick = function (a) {
        zu();
        if (a === 'neu') { neuesLevel(G.lv, true); hinweis('🔄 Auf ein Neues!'); }
        else turbo(+a.charAt(1));
      };
    }

    function zeigeSieg() {
      if (tot || !G.won) return;
      var st = G.sterne || 1, i, html = '<div class="mt-sterne">';
      for (i = 0; i < 3; i++) html += '<span class="' + (i < st ? 'mt-voll' : '') + '" style="animation-delay:' + (0.15 + i * 0.22) + 's">★</span>';
      html += '</div><h2 style="margin-left:0;margin-right:0">Geschafft! 🎉</h2><p>Du hast die Münze mit der Zahl ' + miniHTML(G.zi, S.sorte) + ' gebastelt.</p>';
      html += G.tu === 0 ? '<p><b>🏅 Ohne Turbo geschafft!</b></p>' :
        '<p class="mt-klein">Mit ' + G.tu + (G.tu === 1 ? ' Turbo' : ' Turbos') + ' – prima! Ganz ohne Turbo gibt es 3 Sterne.</p>';
      neuFrei.forEach(function (f) {
        html += '<div class="mt-neu"><p>🎁 <b>Neu für dich: ' + f.name + '</b></p>' + gb('nimm-' + f.id, symHTML(f), 'Gleich ausprobieren', '', '', 'mt-neben') + '</div>';
      });
      var nf = naechstesFrei(), n = sterneGesamt();
      html += '<p class="mt-klein">⭐ ' + n + ' Sterne · Sammler-Stufe ' + stufe() + (nf ? '<br>Noch ' + (nf.ab - n) + ' ⭐ bis: ' + nf.name : '') + '</p>';
      html += gb('weiter', '', 'Weiter ▶', '', '', 'mt-haupt') + gb('nochmal', '', '🔄 Nochmal spielen', '', '', 'mt-neben');
      kurz = ''; zeigeHint();
      var b = fenster('sieg', html, true);
      hud();
      tonSieg(); vib([30, 60, 30]);
      konfetti(DLG);
      b._klick = function (a, knopf) {
        if (a === 'weiter') {
          var fertig = G.lv; neuFrei = [];
          zu(); neuesLevel(fertig + 1);
          if (typeof opts.onNext === 'function') { try { opts.onNext(fertig, fertig + 1); } catch (e) { /* Seite kümmert sich */ } }
        } else if (a === 'nochmal') { neuFrei = []; zu(); neuesLevel(G.lv); }
        else if (a.indexOf('nimm-') === 0) {
          var f = FREI.filter(function (z) { return z.id === a.slice(5); })[0];
          if (f) { waehle(f); knopf.innerHTML = '<span style="text-align:center">✔ Ist eingestellt</span>'; }
        }
      };
    }

    function konfetti(dlg) {
      if (redMo) return;
      var c = h('canvas', 'mt-konf'), W = root.clientWidth, H = root.clientHeight, x = c.getContext('2d'), d = Math.min(2, window.devicePixelRatio || 1);
      c.width = W * d; c.height = H * d;
      dlg.appendChild(c);
      var far = ['#f6b21b', '#e9584a', '#4aa3e9', '#6cc24a', '#b57be6', '#ff9ac0', '#fff3c0'], st = [], i, t0 = jetzt(), id = 0, aus = false;
      for (i = 0; i < 90; i++) st.push({ x: Math.random() * W, y: -20 - Math.random() * H * 0.6, vx: (Math.random() - 0.5) * 60, vy: 110 + Math.random() * 130,
        w: 6 + Math.random() * 6, hh: 4 + Math.random() * 5, r: Math.random() * 6, vr: (Math.random() - 0.5) * 8, c: far[i % far.length] });
      function f() {
        id = 0;
        if (aus || tot || document.hidden) return;
        var t = (jetzt() - t0) / 1000;
        x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H);
        if (t > 4.5) return;
        for (var j = 0; j < st.length; j++) {
          var s = st[j], yy = s.y + s.vy * t, xx = s.x + s.vx * t + Math.sin(t * 3 + s.r) * 12;
          if (yy > H + 20) continue;
          x.save(); x.translate(xx, yy); x.rotate(s.r + s.vr * t); x.scale(1, Math.cos(t * 5 + s.r));
          x.globalAlpha = t > 3.5 ? Math.max(0, 4.5 - t) : 1;
          x.fillStyle = s.c; x.fillRect(-s.w / 2, -s.hh / 2, s.w, s.hh); x.restore();
        }
        id = requestAnimationFrame(f);
      }
      id = requestAnimationFrame(f);
      dlg._stop = function () { aus = true; if (id) cancelAnimationFrame(id); };
    }

    /* ---------- Eingaben ---------- */
    function schachtBei(x, y) { // die ganze Schale samt Münzen ist antippbar
      if (!L) return -1;
      var best = -1, bd = 1e9;
      for (var i = 0; i < L.pos.length; i++) {
        var p = L.pos[i], D = L.D * p.s, w = L.tw * p.s;
        if (x < p.x0 - 8 || x > p.x0 + w + 8 || y < p.top - 10 || y > p.by + 10) continue;
        var d = Math.abs(y - (p.top + p.by) / 2) * 0.3 + Math.abs(x - p.cx);
        if (d < bd) { bd = d; best = i; }
      }
      return best;
    }
    function aufZeiger(e) {
      if (e.button) return;
      var r = cv.getBoundingClientRect();
      var sx = r.width ? BW / r.width : 1, sy = r.height ? BH / r.height : 1;
      var t = schachtBei((e.clientX - r.left) * sx, (e.clientY - r.top) * sy);
      if (t >= 0) { e.preventDefault(); tippSchacht(t); }
      else if (V.sel != null && !DLG) { flush(); V.sel = null; lage(); }
    }
    var zeigerEv = window.PointerEvent ? 'pointerdown' : 'mousedown';
    cv.addEventListener(zeigerEv, aufZeiger);
    function aufTouch(e) { // nur für sehr alte Geräte ohne PointerEvent
      var c = e.changedTouches[0]; e.preventDefault();
      aufZeiger({ clientX: c.clientX, clientY: c.clientY, preventDefault: function () { } });
    }
    if (!window.PointerEvent) cv.addEventListener('touchstart', aufTouch, { passive: false });
    btnGeben.addEventListener('click', gebenKlick);
    for (var ti = 0; ti < turboBtns.length; ti++) (function (i) { turboBtns[i].addEventListener('click', function () { if (!DLG) turbo(i); }); })(ti);
    q('.mt-hud2').addEventListener('click', function () { flush(); audioAn(); zeigeLevel(); });
    q('.mt-mehr').addEventListener('click', function () { flush(); audioAn(); zeigeMehr(); });
    // kein Doppeltipp-Zoom, kein Markieren
    var letzterTouch = 0;
    function keinDoppel(e) { var t = Date.now(); if (t - letzterTouch < 350) e.preventDefault(); letzterTouch = t; }
    root.addEventListener('touchend', keinDoppel, { passive: false });
    root.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    function sichtbar() {
      if (tot) return;
      if (document.hidden) {
        flush();
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        if (AC && AC.state === 'running') { try { AC.suspend(); } catch (e) { } }
        if (G) sichern();
      } else {
        if (AC && S.ton) { try { AC.resume(); } catch (e) { } }
        male(); los();
      }
    }
    document.addEventListener('visibilitychange', sichtbar);
    var RO = null;
    if (window.ResizeObserver) { RO = new ResizeObserver(function () { groesse(); los(); }); RO.observe(root); }
    window.addEventListener('resize', groesse);

    /* ---------- Startbildschirm (12.12.2026): gemeinsamer Baukasten im Schatzkammer-Look ---------- */
    var startBild = null, gestartet = false;
    var TURM_SVG = '<svg viewBox="0 0 150 140" aria-hidden="true"><defs><radialGradient id="mtGold" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#fff6c4"/><stop offset=".45" stop-color="#ffd54a"/><stop offset="1" stop-color="#e8a312"/></radialGradient></defs><ellipse cx="75" cy="121" rx="44" ry="11" fill="#b8740c" stroke="#4a2a04" stroke-width="2.4"/><rect x="31" y="112" width="88" height="9" fill="#d8920f"/><path d="M31 112v9M119 112v9" stroke="#4a2a04" stroke-width="2.4"/><ellipse cx="75" cy="112" rx="44" ry="11" fill="url(#mtGold)" stroke="#4a2a04" stroke-width="2.4"/><ellipse cx="75" cy="112" rx="36" ry="7" fill="none" stroke="#fff1b0" stroke-width="1.6" opacity=".8"/><ellipse cx="75" cy="105" rx="42" ry="11" fill="#b8740c" stroke="#4a2a04" stroke-width="2.4"/><rect x="33" y="96" width="84" height="9" fill="#d8920f"/><path d="M33 96v9M117 96v9" stroke="#4a2a04" stroke-width="2.4"/><ellipse cx="75" cy="96" rx="42" ry="11" fill="url(#mtGold)" stroke="#4a2a04" stroke-width="2.4"/><ellipse cx="75" cy="96" rx="34" ry="7" fill="none" stroke="#fff1b0" stroke-width="1.6" opacity=".8"/><ellipse cx="75" cy="89" rx="40" ry="11" fill="#b8740c" stroke="#4a2a04" stroke-width="2.4"/><rect x="35" y="80" width="80" height="9" fill="#d8920f"/><path d="M35 80v9M115 80v9" stroke="#4a2a04" stroke-width="2.4"/><ellipse cx="75" cy="80" rx="40" ry="11" fill="url(#mtGold)" stroke="#4a2a04" stroke-width="2.4"/><ellipse cx="75" cy="80" rx="32" ry="7" fill="none" stroke="#fff1b0" stroke-width="1.6" opacity=".8"/><g transform="translate(0 2)"><circle cx="75" cy="42" r="34" fill="#c47f0c" stroke="#4a2a04" stroke-width="2.6"/><circle cx="72" cy="40" r="32" fill="url(#mtGold)" stroke="#4a2a04" stroke-width="2.6"/><circle cx="72" cy="40" r="25" fill="none" stroke="#fff1b0" stroke-width="2" opacity=".85"/><circle cx="63" cy="36" r="3.6" fill="#3a1f02"/><circle cx="81" cy="36" r="3.6" fill="#3a1f02"/><circle cx="64.3" cy="34.7" r="1.2" fill="#fff"/><circle cx="82.3" cy="34.7" r="1.2" fill="#fff"/><path d="M63 46q9 8 18 0" fill="none" stroke="#3a1f02" stroke-width="2.6" stroke-linecap="round"/><circle cx="57" cy="45" r="3.4" fill="#ff8a5a" opacity=".55"/><circle cx="87" cy="45" r="3.4" fill="#ff8a5a" opacity=".55"/><path d="M52 22q8-8 16-9" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".75"/></g><path d="M122 30l2.6 6.2 6.4 2.6-6.4 2.6-2.6 6.2-2.6-6.2-6.4-2.6 6.4-2.6z" fill="#fff6c4"/><path d="M24 70l1.8 4.2 4.2 1.8-4.2 1.8-1.8 4.2-1.8-4.2-4.2-1.8 4.2-1.8z" fill="#fff6c4"/></svg>';
    function startFolge() {
      if (gestartet || tot) return; gestartet = true;
      var offen = !!DLG;   /* hat man auf dem Startbildschirm schon ein Fenster gewählt, kommt kein Hinweis darüber */
      if (S.df == null) { if (!offen) zeigeWillkommen(); }
      else if (G.won) { if (!G.gez) siegBuchen(); if (!offen) zeigeSieg(); }
      else if (frei(G) === 0) { if (!offen) zeigeFest(); }
      else if (!offen) {
        if (!G.zg && !G.gb) hinweis('Level ' + G.lv + ': Bastle eine Münze mit der Zahl ' + G.zi + '.', 3800);
        else hinweis('Schön, dass du wieder da bist! Es geht genau da weiter.', 3200);
        zeigeNeu(neuImLevel());
      }
    }
    function zeigeStartbild() {
      if (!window.SpielStartbild || opts.ohneStartbild || startBild) { startFolge(); return; }
      var neuling = S.df == null, n = sterneGesamt();
      startBild = window.SpielStartbild.zeige(root, {
        hintergrund: 'voll', z: 30, klasse: 'sb-muenzen', css: START_CSS,
        welt: { a: '#7a4214', b: '#2e1503', c: '#ffcf5a', h: '#ffe7a0', g: ['#fff3b0', '#ffbf1b'], l: ['#8ef06a', '#3aae2c', '#21721a'] },
        titel: 'Münz|Türmchen'.split('|'), titelGroesse: [60, 60],
        figurHtml: TURM_SVG,
        deko: ['🪙', '✨'], dekoZahl: 10,
        unter: '10 gleiche verschmelzen – bau die große Ziel-Münze!',
        pillen: neuling ? [] : [{ sym: '⭐', wert: String(n), titel: 'Deine Sterne' }, { sym: '🎚️', wert: 'Level ' + G.lv, titel: 'Dein Level' }],
        heim: typeof opts.heim === 'function' ? function () { flush(); if (G && S.df != null) sichern(); opts.heim(); } : null,
        haupt: { text: 'Spielen', unter: neuling ? 'Los geht\'s mit Level 1' : 'Level ' + G.lv + ' · Ziel: Münze ' + G.zi },
        kacheln: neuling ? [] : [
          { sym: '🎚️', text: 'Level', unter: 'aussuchen', fn: function () { zeigeLevel(); }, farbe: ['#ffe48a', '#f2b632', '#7a4a06'], titel: 'Ein geschafftes Level noch einmal spielen' },
          { sym: '⭐', text: 'Sterne', unter: n + ' · Stufe ' + stufe(), fn: function () { zeigeSterne(); }, farbe: ['#ffe48a', '#f2b632', '#7a4a06'], titel: 'Deine Sterne und was du damit freischaltest' },
          { sym: '🎨', text: 'Münzen', unter: 'Sorte & Hintergrund', fn: function () { zeigeAuswahl('sorte'); }, farbe: ['#ffe48a', '#f2b632', '#7a4a06'], titel: 'Münz-Sorte aussuchen' },
          { sym: '❓', text: 'So geht\'s', unter: 'kurz erklärt', fn: function () { zeigeHilfe(); }, farbe: ['#ffe48a', '#f2b632', '#7a4a06'], titel: 'So spielt man Münz-Türmchen' }
        ],
        beimZu: function () { startBild = null; startFolge(); }
      });
    }
    /* 12.12.: Zurück und 🏠 im Spiel führen zum Startbildschirm – dort weiterspielen oder etwas anderes wählen (sein Wunsch) */
    function startDa() { return !!window.SpielStartbild && !(opts && opts.ohneStartbild); }
    function zumStart() {
      if (tot || startBild || !startDa()) return false;
      if (DLG && !DLG._fest) zu();   /* feste Fenster (z. B. Willkommen) warten unter dem Startbildschirm */
      hammerAn = false; rbAn = false;
      if (V.sel != null) V.sel = null;
      flush(); if (G && S.df != null) sichern();
      lage(); male(); zeigeStartbild(); return !!startBild;
    }
    var START_CSS = '' +
      /* Holzbretter mit warmem Licht */
      '.sb-muenzen.sb-voll .sb-grund{background:radial-gradient(90% 60% at 50% 30%,rgba(255,200,90,.45),rgba(255,200,90,0) 70%),' +
        'repeating-linear-gradient(90deg,rgba(0,0,0,.22) 0 2px,rgba(0,0,0,0) 2px 68px),repeating-linear-gradient(90deg,rgba(255,255,255,.04) 0 14px,rgba(0,0,0,.04) 14px 31px),' +
        'linear-gradient(#8a4c1c,#5e3010 60%,#3a1c08)}' +
      '.sb-muenzen.sb-voll .sb-grund::after{content:none}' +
      '.sb-muenzen .sb-deko i{opacity:.5}' +
      '.sb-muenzen .sb-strahl{background:repeating-conic-gradient(rgba(255,220,120,.22) 0deg 9deg,rgba(255,220,120,0) 9deg 22.5deg)}' +
      /* goldene Plaketten mit Nieten */
      '.sb-muenzen .sb-kachel{background:linear-gradient(#ffe99a,#f6c443 55%,#e0a020);color:#4a2a04;box-shadow:inset 0 0 0 2px #fff3c0,inset 0 0 0 4px #b07a14,0 4px 0 #6b3c06,0 8px 14px rgba(0,0,0,.35);border-radius:14px}' +
      '.sb-muenzen .sb-kachel:active{box-shadow:inset 0 0 0 2px #fff3c0,inset 0 0 0 4px #b07a14,0 1px 0 #6b3c06}' +
      '.sb-muenzen .sb-kachel::after{content:"";position:absolute;inset:7px;pointer-events:none;background:radial-gradient(circle at 0 0,#8a5a10 2px,rgba(0,0,0,0) 2.6px),radial-gradient(circle at 100% 0,#8a5a10 2px,rgba(0,0,0,0) 2.6px),radial-gradient(circle at 0 100%,#8a5a10 2px,rgba(0,0,0,0) 2.6px),radial-gradient(circle at 100% 100%,#8a5a10 2px,rgba(0,0,0,0) 2.6px)}' +
      '.sb-muenzen .sb-ks{background:radial-gradient(circle at 40% 35%,#fff6c4,#ffd54a 50%,#d8920f);border-radius:50%;box-shadow:0 0 0 2px #8a5a10,inset 0 -2px 0 rgba(0,0,0,.15)}' +
      '.sb-muenzen .sb-kt b{color:#4a2a04;text-shadow:0 1px 0 rgba(255,255,255,.5)}' +
      '.sb-muenzen .sb-kt small{color:#6b4210;text-shadow:none;opacity:1}' +
      '.sb-muenzen .sb-figur svg{width:160px;height:149px}' +
      '.sb-muenzen .sb-maskott{width:160px;height:150px}' +
      '.sb-kurz.sb-muenzen .sb-figur svg{width:118px;height:110px}' +
      '.sb-kurz.sb-muenzen .sb-maskott{width:118px;height:112px}' +
      '.sb-quer.sb-muenzen .sb-figur svg{width:80px;height:75px}' +
      '.sb-quer.sb-muenzen .sb-maskott{width:84px;height:78px}';

    /* ---------- Los geht’s ---------- */
    if (S.g && S.df != null) {
      G = ergaenze(S.g); hist = S.h || [];
      sync();
    } else {
      G = neu(S.df == null ? 1 : S.max, S.df == null ? 0 : S.df, (Date.now() ^ (Math.random() * 0x7fffffff)) | 0);
      sync();
    }
    groesse(); hud(); lage();
    zeigeStartbild();   /* danach (beim Schließen) geht es wie gewohnt weiter: Begrüßung, Sieg, „Alles voll“ oder Hinweis */

    /* ---------- Auto-Spieler und Test-Helfer ---------- */
    var autoId = 0, autoZiel = -1;
    function autoSchritt() {
      if (tot) return;
      if (DLG) {
        var w = DLG.querySelector('[data-a=weiter]') || DLG.querySelector('[data-a=t3]') || DLG.querySelector('[data-a=d1]') || DLG.querySelector('[data-a=ok]');
        if (w) w.click(); else zu();
        return;
      }
      if (V.sel != null) { tippSchacht(autoZiel); return; }
      var z = besterZug(G);
      if (z) { autoZiel = z.b; tippSchacht(z.a); }
      else gebenKlick();
    }

    return {
      // Zurück-Taste (z. B. in einer Handy-App): schließt das Oberste und meldet true; sonst false (dann verlässt man das Spiel)
      zumStart: zumStart,
      back: function () {
        if (tot) return false;
        if (startBild) return false;   // Startbildschirm: die Seite darf gehen
        if (DLG) { if (DLG._fest) return zumStart(); zu(); lage(); return true; }
        if (hammerAn || rbAn) { hammerAn = false; rbAn = false; lage(); male(); return true; }
        if (V.sel != null) { flush(); V.sel = null; lage(); male(); return true; }
        return zumStart();
      },
      destroy: function () {
        if (tot) return;
        if (G && S.df != null) sichern();
        if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); }
        tot = true;
        clearInterval(autoId); clearTimeout(hintTimer);
        if (raf) cancelAnimationFrame(raf);
        if (DLG && DLG._stop) DLG._stop();
        document.removeEventListener('visibilitychange', sichtbar);
        window.removeEventListener('resize', groesse);
        if (RO) RO.disconnect();
        if (AC) { try { AC.close(); } catch (e) { } AC = null; }
        if (root.parentNode) root.parentNode.removeChild(root);
      },
      _test: {
        auto: function (an, ms) { clearInterval(autoId); autoId = 0; if (an) autoId = setInterval(autoSchritt, ms || 380); },
        level: function (lv) { zu(); if (S.df == null) S.df = 1; if (S.max < lv) S.max = lv; neuesLevel(lv); },
        schwierigkeit: function (d) { zu(); S.df = d; neuesLevel(G.lv); },
        sorte: function (id) { S.sorte = id; SPR = {}; sichern(); hud(); male(); },
        hintergrund: function (id) { root.classList.remove('mt-bg-' + S.bg); S.bg = id; root.classList.add('mt-bg-' + S.bg); sichern(); male(); },
        sterne: function (n) { S.st = {}; for (var i = 1; n > 0; i++, n -= 3) S.st[i] = Math.min(3, n); if (S.max < i) S.max = i; sichern(); hud(); },
        fenster: function (name) { ({ mehr: zeigeMehr, sterne: zeigeSterne, hilfe: zeigeHilfe, level: zeigeLevel, fest: zeigeFest, start: zeigeWillkommen, sorte: function () { zeigeAuswahl('sorte'); }, bg: function () { zeigeAuswahl('bg'); } })[name](); },
        tipp: tippSchacht, geben: gebenKlick, turbo: turbo,
        zustand: function () { return { G: G, V: V, L: L, S: S, dlg: dlgArt, hint: hintEl.textContent, raf: !!raf }; },
        setze: function (r, top, mehr) {
          flush(); G.r = r; if (top) G.top = top;
          ['sp', 'eis', 'gs', 'nur'].forEach(function (k) { G[k] = G[k].slice(0, r.length); });
          ergaenze(G);
          if (mehr) for (var k in mehr) G[k] = mehr[k];
          sync(); anordnen(); hud(); lage(); male();
        },
        pruefe: function () { var ev = []; pruefe(G, ev); nachAktion(ev); return ev; }
      }
    };
  }

  window.MuenzTuermchen = {
    start: start,
    _sim: sim,
    _simReihe: simReihe,
    _logik: { neu: neu, regeln: regeln, zielZahl: zielZahl, geben: geben, ziehen: ziehen, kannZiehen: kannZiehen, besterZug: besterZug,
      aufraeumen: aufraeumen, hammer: hammer, extraSchacht: extraSchacht, frei: frei, STUFEN: STUFEN,
      einbau: einbau, ausbau: ausbau, pruefe: pruefe, RB: RB, TOPF: TOPF }
  };
})();
