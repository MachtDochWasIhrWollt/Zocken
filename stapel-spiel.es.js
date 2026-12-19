// Spiele-Ecke – Stapel-Fieber: Kartenspiel gegen Computer-Gegner – Türme von 1 bis 12 bauen, wer zuerst seinen Vorrat los ist, gewinnt.
// Freies Spiel gegen bis zu 3 Gegner und eine endlose Arcade-Reise mit Bossen. Karten, Töne und Effekte werden live erzeugt.
// Alles bleibt auf dem Gerät (Eintrag „spiele-ecke-stapel“ im Speicher), nichts geht ins Internet.
/* Stapel-Fieber – Rechenkern (ohne Bildschirm): Karten, Regeln, Punkte + Fieber, Computer-Gegner, Arcade-Level, Rechen-Spieler.
   Karte = Zahl 1–12, 0 = ⭐ Stern (passt auf jeden Turm). Spieler 0 ist immer „du“.
   Ablauf eines Zugs: Hand auf 5 auffüllen → beliebig oft Karten (Vorrat, Hand, Ablage) auf die 4 Türme legen →
   eine Handkarte auf einen eigenen Ablagestapel legen = Zug vorbei. Wer seinen Vorrat zuerst leer hat, gewinnt. */
(function () {
  'use strict';
  var STERN = 0, HOCH = 12;

  // ── Stellschrauben (per Rechen-Spieler abgestimmt, siehe simWeg)
  var BAL = {
    fieberKarte: 5, fieberKombo: 1, fieberVorrat: 12,   // Fieber-Balken: pro Karte, pro Kombo-Schritt (höchstens 8), pro Vorratskarte
                                                        // (gemessen: gleich starke Gegner → du gewinnst ~73 % statt 50 %)
    jagd: 100                                           // Punkte-Jagd: Ziel = jagd × deine Vorratskarten (Gegner legt derweil seinen Vorrat ab)
  };

  // ── Zufall mit Zustand im Spielstand (mulberry32) – so lässt sich jedes Spiel speichern und genau fortsetzen
  function zz(S, feld) {
    var t = S[feld] = (S[feld] + 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function zk(S) { return zz(S, 'ks'); }   // eigener Zufall für die Computer-Gegner (Tipps verbrauchen keinen)
  function mische(S, a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(zz(S, 'rs') * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }
  function hashText(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function kopie(S) { return JSON.parse(JSON.stringify(S)); }
  function oben(a) { return a && a.length ? a[a.length - 1] : null; }
  function leereHand(n) { var h = []; for (var i = 0; i < n; i++) h.push(null); return h; }
  function handLeer(P) { for (var i = 0; i < P.hand.length; i++) if (P.hand[i] != null) return false; return true; }
  function zaehle(hand) { var c = []; for (var i = 0; i <= HOCH; i++) c.push(0); hand.forEach(function (k) { if (k != null) c[k]++; }); return c; }

  // ── Türme
  function brauchtL(rueck, len) { return rueck ? HOCH - len : len + 1; }
  function braucht(S, j) { return brauchtL(S.r.rueck, S.bau[j].length); }
  function passt(S, k, j) { return k != null && S.bau[j].length < HOCH && (k === STERN || k === braucht(S, j)); }
  function wertAuf(S, pos) { return S.r.rueck ? HOCH - pos : pos + 1; }      // Wert der Karte an Stelle pos eines Turms (auch für Sterne)
  function zielStapel(S, k) { var r = []; for (var j = 0; j < 4; j++) if (passt(S, k, j)) r.push(j); return r; }
  function wachse(len) { return len + 1 >= HOCH ? 0 : len + 1; }

  // ── Figuren (eigene Charaktere)
  var GEGNER = {
    hilde: { emo: '👵', name: 'Abuela Hilda', ki: 'leicht', farbe: '#e88fb4', text: 'Tranquila – y a veces sorprendentemente pícara.',
      sp: { start: ['Bueno, cariño – ¡empecemos!', 'Traje galletas.'], gut: ['¡Huy, mira, encaja!', '¿Ves?', '¡Ay, qué bonito!'], sieg: ['¡Pura suerte, cariño!'], weh: ['¡Bien hecho! ¿Otra ronda?'] } },
    bruno: { emo: '🐻', name: 'Oso Osvaldo', ki: 'leicht', farbe: '#b9834f', text: 'Gruñe mucho y piensa poco.',
      sp: { start: ['Mmm. Tengo hambre de cartas.'], gut: ['¡Mmm, mmm!', 'Je, je, qué rico.'], sieg: ['¡Miel para mí!'], weh: ['Grrr … ¡la próxima vez!'] } },
    fiete: { emo: '🦊', name: 'Zorro Fermín', ki: 'mittel', farbe: '#f08a3c', text: 'Listo y veloz – cuida tus estrellas.',
      sp: { start: ['Bueno, veamos.'], gut: ['¡Zas, ya está puesta!', 'Listo, ¿eh?'], sieg: ['¡Gana el zorro!'], weh: ['Mmm. Juegas bien.'] } },
    karl: { emo: '🧔', name: 'Tío Tomás', ki: 'mittel', farbe: '#7a9be0', text: 'Dice que lleva cuarenta años con las cartas.',
      sp: { start: ['¡En mis tiempos jugábamos por fósforos!'], gut: ['¡Así se hace!', 'Vieja escuela.'], sieg: ['Pura experiencia.'], weh: ['¡Mis respetos!'] } },
    erna: { emo: '🦉', name: 'Lechuza Lola', ki: 'schwer', farbe: '#9a7bd6', text: 'Piensa tres jugadas por delante.',
      sp: { start: ['Uh, uh. He estado pensando.'], gut: ['Tal como calculé.', '¡Uh, uh!'], sieg: ['La sabiduría gana.'], weh: ['¡Notable!'] } },
    rudi: { emo: '🤖', name: 'Robo Rudi', ki: 'schwer', farbe: '#4fb8c9', text: 'Lo calcula todo. Bip.',
      sp: { start: ['Juego cargado. Bip.'], gut: ['Cálculo correcto.', '¡Bip bip!'], sieg: ['Victoria: 100 %.'], weh: ['Error 404: victoria no encontrada.'] } },
    gisela: { emo: '👸', name: 'Condesa Camila', ki: 'profi', boss: true, trick: 'stern', farbe: '#d6a93b', text: 'Jefe: recibe una estrella gratis cada 3 rondas.',
      sp: { start: ['Hagan una reverencia.'], gut: ['Naturalmente.', 'Como debe ser.'], sieg: ['¡El castillo sigue siendo mío!'], weh: ['Inaudito … pero bien jugado.'] } },
    krake: { emo: '🐙', name: 'Capitán Kraken', ki: 'profi', boss: true, trick: 'hand6', farbe: '#e0566b', text: 'Jefe: tiene 6 cartas en la mano en vez de 5.',
      sp: { start: ['¡Todos los brazos a cubierta!'], gut: ['¡Ocho brazos, ocho cartas!', '¡Arrr!'], sieg: ['¡Al fondo del mar contigo!'], weh: ['Por mis tentáculos …'] } },
    zack: { emo: '🧙', name: 'Mago Merlín', ki: 'profi', boss: true, trick: 'klein', farbe: '#5b6fd6', text: 'Jefe: tiene menos reserva que tú.',
      sp: { start: ['¡Abracadabra, a barajar!'], gut: ['¡Birlibirloque!', '¡Magia!'], sieg: ['¡Hechizo y victoria!'], weh: ['Eso fue … magia de verdad.'] } }
  };
  var KI = {
    leicht: { tiefe: 2, knoten: 300, fehler: 0.15, frei: 0.8, block: false, klug: 0.5 },
    mittel: { tiefe: 4, knoten: 1500, fehler: 0.06, frei: 1, block: false, klug: 0.85 },
    schwer: { tiefe: 8, knoten: 4000, fehler: 0, frei: 1, block: true, klug: 1 },
    profi: { tiefe: 12, knoten: 9000, fehler: 0, frei: 1, block: true, klug: 1 }
  };

  // ── Neues Spiel
  // o = { seed, spieler:[{id, mensch, ki, trick, hand}], vorrat: Zahl oder Liste, sterne, rueck, fieber, ziel, start }
  function neuesSpiel(o) {
    var seed = (o.seed >>> 0) || 7;
    var S = { v: 1, rs: seed | 0, ks: (seed ^ 0x9e3779b9) | 0,
      r: { sterne: o.sterne == null ? 18 : o.sterne, saetze: o.saetze || 12, rueck: !!o.rueck, fieber: o.fieber !== false },
      ziel: o.ziel || { art: 'leer' }, stapel: [], weg: [], bau: [[], [], [], []], sp: [], dran: 0, runde: 1,
      ende: false, sieger: -1, grund: '', zuege: 0, imZug: 0, neu: [] };
    var k, s;
    for (k = 1; k <= HOCH; k++) for (s = 0; s < S.r.saetze; s++) S.stapel.push(k);
    for (s = 0; s < S.r.sterne; s++) S.stapel.push(STERN);
    mische(S, S.stapel);
    o.spieler.forEach(function (p, i) {
      var n = Array.isArray(o.vorrat) ? o.vorrat[i] : o.vorrat;
      S.sp.push({ id: p.id, mensch: !!p.mensch, ki: p.ki || 'mittel', trick: p.trick || '', vorrat: [], hand: leereHand(p.hand || 5),
        ab: [[], [], [], []], start: Math.max(1, n | 0), tuerme: 0, gelegt: 0, punkte: 0, kombo: 0, besteKombo: 0, fieber: 0, sternGut: 0, zuegeNr: 0, sterneGelegt: 0 });
    });
    var max = 0; S.sp.forEach(function (P) { max = Math.max(max, P.start); });
    for (k = 0; k < max; k++) S.sp.forEach(function (P) { if (P.vorrat.length < P.start && S.stapel.length) P.vorrat.push(S.stapel.pop()); });
    S.dran = o.start || 0;
    beginneZug(S);
    return S;
  }
  function zieheKarte(S) {
    if (!S.stapel.length && S.weg.length) { S.stapel = mische(S, S.weg); S.weg = []; }
    return S.stapel.length ? S.stapel.pop() : null;
  }
  function liefereSterne(S, p) {
    var P = S.sp[p], n = 0;
    while (P.sternGut > 0) { var i = P.hand.indexOf(null); if (i < 0) break; P.hand[i] = STERN; P.sternGut--; n++; }
    return n;
  }
  function auffuellen(S, p) {
    var P = S.sp[p], neu = [];
    liefereSterne(S, p);
    for (var i = 0; i < P.hand.length; i++) if (P.hand[i] == null) { var k = zieheKarte(S); if (k == null) break; P.hand[i] = k; neu.push(i); }
    return neu;
  }
  function beginneZug(S) {
    var P = S.sp[S.dran];
    P.kombo = 0; P.zuegeNr++; S.imZug = 0;
    if (P.trick === 'stern' && P.zuegeNr % 3 === 0) P.sternGut++;
    S.neu = auffuellen(S, S.dran);
  }
  function beende(S, sieger, grund) { S.ende = true; S.sieger = sieger; S.grund = grund; }
  function naechster(S) {
    S.dran = (S.dran + 1) % S.sp.length;
    if (S.dran === 0) S.runde++;
    if (S.ziel.runden && S.dran === 0 && S.runde > S.ziel.runden) return beende(S, -1, 'zeit');
    if (S.runde > 400) {       // Notbremse (kommt praktisch nie vor): wer den kleinsten Vorrat hat, gewinnt
      var best = 0; S.sp.forEach(function (P, i) { if (P.vorrat.length < S.sp[best].vorrat.length) best = i; });
      return beende(S, best, 'notbremse');
    }
    beginneZug(S);
  }
  function pruefeZiel(S) {
    if (S.ende) return;
    var Z = S.ziel, D = S.sp[0];
    if (Z.art === 'tuerme' && D.tuerme >= Z.tuerme) beende(S, 0, 'tuerme');
    else if (Z.art === 'punkte' && D.punkte >= Z.punkte) beende(S, 0, 'punkte');
  }

  // ── Züge
  function karteVon(P, q, i) { return q === 'v' ? oben(P.vorrat) : q === 'h' ? (P.hand[i] == null ? null : P.hand[i]) : q === 'a' ? oben(P.ab[i]) : null; }
  function nimm(P, q, i) { if (q === 'v') return P.vorrat.pop(); if (q === 'a') return P.ab[i].pop(); var k = P.hand[i]; P.hand[i] = null; return k; }
  /** Karte auf Turm j legen. q = 'v' (Vorrat), 'h' (Hand, i = Platz), 'a' (Ablage i). Gibt Infos fürs Bild zurück oder null. */
  function legen(S, q, i, j) {
    if (S.ende) return null;
    var p = S.dran, P = S.sp[p], k = karteVon(P, q, i);
    if (k == null || !passt(S, k, j)) return null;
    nimm(P, q, i);
    var wert = braucht(S, j);
    S.bau[j].push(k);
    P.gelegt++; P.kombo++; S.zuege++; S.imZug++;
    if (k === STERN) P.sterneGelegt++;
    if (P.kombo > P.besteKombo) P.besteKombo = P.kombo;
    var info = { p: p, karte: k, wert: wert, q: q, i: i, j: j, punkte: 0, kombo: P.kombo, turm: false, turmKarten: null, fieber: false, neu: null, sieg: false };
    var pk = 10 + (q === 'v' ? 40 : q === 'a' ? 5 : 0) + Math.min(60, (P.kombo - 1) * 5);
    if (S.bau[j].length >= HOCH) { info.turmKarten = S.bau[j]; S.weg = S.weg.concat(S.bau[j]); S.bau[j] = []; P.tuerme++; info.turm = true; pk += 100; }
    P.punkte += pk; info.punkte = pk;
    if (P.mensch && S.r.fieber) {
      P.fieber += q === 'v' ? BAL.fieberVorrat : BAL.fieberKarte + Math.min(8, P.kombo * BAL.fieberKombo);
      if (P.fieber >= 100) { P.fieber -= 100; P.sternGut++; info.fieber = true; }
    }
    if (q === 'v' && !P.vorrat.length) { beende(S, p, 'leer'); info.sieg = true; return info; }
    if (handLeer(P)) info.neu = auffuellen(S, p);
    else if (P.sternGut) info.neu = liefereSterneMitPlatz(S, p);
    pruefeZiel(S);
    if (S.ende) info.sieg = S.sieger === p;
    return info;
  }
  function liefereSterneMitPlatz(S, p) {
    var P = S.sp[p], vorher = P.hand.slice(); liefereSterne(S, p);
    var neu = []; for (var i = 0; i < P.hand.length; i++) if (vorher[i] == null && P.hand[i] != null) neu.push(i);
    return neu;
  }
  /** Handkarte i auf eigene Ablage j legen – damit ist der Zug vorbei. */
  function abwerfen(S, i, j) {
    if (S.ende) return null;
    var p = S.dran, P = S.sp[p], k = P.hand[i];
    if (k == null || j < 0 || j > 3) return null;
    P.hand[i] = null; P.ab[j].push(k);
    naechster(S);
    return { p: p, karte: k, i: i, j: j, abwurf: true };
  }
  /** Nur wenn wirklich keine Handkarte mehr da ist (Stapel ganz leer). */
  function passen(S) { if (S.ende || !handLeer(S.sp[S.dran])) return null; var p = S.dran; naechster(S); return { p: p, passen: true }; }
  function fuehreAus(S, z) {
    if (!z || S.ende) return null;
    if (z.abwurf) return abwerfen(S, z.abwurf.i, z.abwurf.j);
    if (z.passen) return passen(S);
    return legen(S, z.q, z.i, z.j);
  }

  // ── Computer-Gegner
  // 1) Kette suchen, die die Vorratskarte frei macht (erst ohne Sterne, dann mit so wenig Sternen wie möglich)
  function suche(c, tiefe, sterne) {
    if (++c.knoten > c.max) return null;
    var j, n, r;
    for (j = 0; j < 4; j++) if (c.v === STERN || c.v === brauchtL(c.rueck, c.len[j])) return [{ q: 'v', i: 0, j: j }];
    if (tiefe <= 0) return null;
    var schon = [];
    for (j = 0; j < 4; j++) {
      n = brauchtL(c.rueck, c.len[j]);
      if (schon.indexOf(n) >= 0) continue;
      schon.push(n);
      var alt = c.len[j];
      for (var a = 0; a < 4; a++) {
        var A = c.ab[a]; if (!A.length) continue;
        var t = A[A.length - 1];
        if (t !== n && !(t === STERN && sterne > 0)) continue;
        A.pop(); c.len[j] = wachse(alt);
        r = suche(c, tiefe - 1, sterne - (t === STERN ? 1 : 0));
        c.len[j] = alt; A.push(t);
        if (r) { r.unshift({ q: 'a', i: a, j: j }); return r; }
      }
      if (c.cnt[n] > 0) {
        c.cnt[n]--; c.len[j] = wachse(alt); r = suche(c, tiefe - 1, sterne); c.len[j] = alt; c.cnt[n]++;
        if (r) { r.unshift({ q: 'h', wert: n, j: j }); return r; }
      }
      if (sterne > 0 && c.cnt[STERN] > 0) {
        c.cnt[STERN]--; c.len[j] = wachse(alt); r = suche(c, tiefe - 1, sterne - 1); c.len[j] = alt; c.cnt[STERN]++;
        if (r) { r.unshift({ q: 'h', wert: STERN, j: j }); return r; }
      }
    }
    return null;
  }
  function vorratPlan(S, p, cfg) {
    var P = S.sp[p], v = oben(P.vorrat);
    if (v == null) return null;
    var c = { len: S.bau.map(function (b) { return b.length; }), cnt: zaehle(P.hand), ab: P.ab.map(function (a) { return a.slice(); }), v: v, rueck: S.r.rueck, knoten: 0, max: cfg.knoten };
    var sterneDa = c.cnt[STERN]; P.ab.forEach(function (a) { a.forEach(function (k) { if (k === STERN) sterneDa++; }); });
    for (var s = 0; s <= sterneDa; s++) { c.knoten = 0; var r = suche(c, cfg.tiefe, s); if (r) return r; }
    return null;
  }
  function gegnerVorrat(S, p) { var r = []; S.sp.forEach(function (Q, x) { var v = oben(Q.vorrat); if (x !== p && v != null && v !== STERN) r.push(v); }); return r; }
  /** Wie gut ist es, Turm j um eine Karte wachsen zu lassen? (hilft es einem Gegner? nimmt es ihm etwas weg?) */
  function turmWert(S, p, j, cfg) {
    var ov = gegnerVorrat(S, p), neu = brauchtL(S.r.rueck, wachse(S.bau[j].length)), jetzt = braucht(S, j), w = 0;
    ov.forEach(function (v) { if (v === neu) w -= 10; if (cfg.block && v === jetzt && v !== neu) w += 3; });
    var mv = oben(S.sp[p].vorrat);
    if (mv != null && mv !== STERN) {    // näher an die eigene Vorratskarte heran = gut
      var d0 = S.r.rueck ? jetzt - mv : mv - jetzt, d1 = S.r.rueck ? neu - mv : mv - neu;
      if (d0 > 0 && d1 >= 0 && d1 < d0) w += 1;
    }
    return w;
  }
  function konkret(S, p, schritt) {
    var P = S.sp[p];
    if (schritt.q === 'v') {
      if (oben(P.vorrat) === STERN) {      // Stern im Vorrat: auf den Turm, der dem Gegner am wenigsten hilft
        var best = 0, bw = -1e9;
        for (var j = 0; j < 4; j++) if (passt(S, STERN, j)) { var w = turmWert(S, p, j, KI.schwer) + S.bau[j].length * 0.05; if (w > bw) { bw = w; best = j; } }
        return { q: 'v', i: 0, j: best };
      }
      return { q: 'v', i: 0, j: schritt.j };
    }
    if (schritt.q === 'h') return { q: 'h', i: P.hand.indexOf(schritt.wert), j: schritt.j };
    return { q: 'a', i: schritt.i, j: schritt.j };
  }
  // 2) Freie Züge: Ablage und Hand loswerden (leere Hand = 5 neue Karten), ohne einem Gegner zu helfen. Sterne bleiben für den Vorrat.
  function freierZug(S, p, cfg) {
    var P = S.sp[p], best = null, bw = 0.5, j, w;
    for (var a = 0; a < 4; a++) {
      var t = oben(P.ab[a]); if (t == null || t === STERN) continue;
      for (j = 0; j < 4; j++) if (passt(S, t, j)) { w = 2 + turmWert(S, p, j, cfg); if (w > bw) { bw = w; best = { q: 'a', i: a, j: j }; } }
    }
    for (var i = 0; i < P.hand.length; i++) {
      var k = P.hand[i]; if (k == null || k === STERN) continue;
      for (j = 0; j < 4; j++) if (passt(S, k, j)) { w = 1.5 + turmWert(S, p, j, cfg); if (w > bw) { bw = w; best = { q: 'h', i: i, j: j }; } }
    }
    if (best && cfg.frei < 1 && zk(S) > cfg.frei) return null;
    return best;
  }
  // 3) Abwerfen: absteigende Reihen bauen, Sterne behalten, Karten nahe der Vorratskarte behalten
  function abwurfWahl(S, p, cfg) {
    var P = S.sp[p], v = oben(P.vorrat), dir = S.r.rueck ? -1 : 1, best = null, bw = -1e9;
    var leer = P.ab.filter(function (a) { return !a.length; }).length;
    var dumm = cfg.klug < 1 && zk(S) > cfg.klug;
    for (var i = 0; i < P.hand.length; i++) {
      var k = P.hand[i]; if (k == null) continue;
      for (var j = 0; j < 4; j++) {
        var t = oben(P.ab[j]), w = 0;
        if (dumm) w = zk(S) * 10 - (k === STERN ? 6 : 0);
        else {
          if (k === STERN) w -= 40;
          if (t == null) w += leer > 1 ? 2.5 : 0.5;
          else if (t === STERN) w -= 3;
          else if (t === k + dir) w += 6;
          else if (t === k) w += 4;
          else { var d = (k - t) * dir; w += d < 0 ? 1 + d * 0.15 : -1 - d * 0.5; }
          if (v != null && v !== STERN && k !== STERN) { var ab = (v - k) * dir; if (ab >= 1 && ab <= 3) w -= 2.5 - ab * 0.5; }
          if (k !== STERN) w += (dir > 0 ? k : HOCH + 1 - k) * 0.12;
        }
        if (w > bw) { bw = w; best = { i: i, j: j }; }
      }
    }
    return best;
  }
  /** Nächste Handlung eines Computer-Spielers: {q,i,j} (legen), {abwurf:{i,j}} oder {passen:true}. */
  function kiZug(S, name) {
    if (S.ende) return null;
    var cfg = KI[name] || KI.mittel, p = S.dran, P = S.sp[p];
    if (S.imZug < 150) {
      if (!(cfg.fehler && zk(S) < cfg.fehler)) {
        var plan = vorratPlan(S, p, cfg);
        if (plan) return konkret(S, p, plan[0]);
      }
      var f = freierZug(S, p, cfg);
      if (f) return f;
    }
    if (!handLeer(P)) return { abwurf: abwurfWahl(S, p, cfg) };
    return { passen: true };
  }
  /** Tipp für dich: bester nächster Schritt + warum. */
  function tipp(S) {
    if (S.ende) return null;
    var p = S.dran, P = S.sp[p], plan = vorratPlan(S, p, KI.profi);
    if (plan) return { zug: konkret(S, p, plan[0]), grund: plan.length === 1 ? 'vorrat' : 'kette', laenge: plan.length };
    var f = freierZug(S, p, KI.profi);
    if (f) return { zug: f, grund: 'frei' };
    if (!handLeer(P)) return { zug: { abwurf: abwurfWahl(S, p, KI.profi) }, grund: 'abwurf' };
    return { zug: { passen: true }, grund: 'passen' };
  }

  // ── Arcade-Reise: Level ohne Ende, jedes Level anders
  var ARTEN = {
    duell: { emo: '⚔️', name: 'Duelo' },
    dreier: { emo: '👥', name: 'Partida a tres' },
    haende: { emo: '🖐️', name: 'Manos llenas' },
    sterne: { emo: '🌟', name: 'Lluvia de estrellas' },
    rueck: { emo: '🔃', name: 'Torres al revés' },
    tuerme: { emo: '🏰', name: 'Carrera de torres' },
    jagd: { emo: '🔥', name: 'Caza de puntos' },
    nebel: { emo: '🌫️', name: 'Duelo en la niebla' },
    boss: { emo: '👑', name: 'Duelo de jefe' }
  };
  var ART_START = ['duell', 'duell', 'haende', 'sterne', 'dreier', 'tuerme', 'duell', 'rueck', 'jagd', 'boss'];
  var ART_MIX = ['duell', 'dreier', 'haende', 'sterne', 'rueck', 'tuerme', 'jagd', 'nebel', 'dreier'];
  var POOL = [['hilde', 'bruno'], ['hilde', 'bruno', 'fiete', 'karl'], ['fiete', 'karl'], ['fiete', 'karl', 'erna', 'rudi'], ['erna', 'rudi']];
  var BOSSE = ['gisela', 'krake', 'zack'];
  function mischung(block) {
    var R = { rs: hashText('stapel-block-' + block) }, a = ART_MIX.slice();
    mische(R, a);
    return a;
  }
  /** Level n (ab 1). hilfe = Zahl verlorener Versuche (höchstens 5) → Anlauf-Hilfe: kleinerer Vorrat, weniger Punkte/Türme nötig. */
  function level(n, hilfe) {
    n = Math.max(1, n | 0); hilfe = Math.max(0, Math.min(5, hilfe | 0));
    var R = { rs: hashText('stapel-level-' + n) }, z = function () { return zz(R, 'rs'); };
    var art = n <= 10 ? ART_START[n - 1] : n % 10 === 0 ? 'boss' : mischung(Math.floor((n - 1) / 10))[(n - 1) % 10];
    var stufe = n < 6 ? 0 : n < 15 ? 1 : n < 30 ? 2 : n < 50 ? 3 : 4;
    var du = Math.min(30, 8 + Math.floor(n / 2.5)), plus = [4, 3, 2, 1, 0][stufe];
    var pool = POOL[stufe].slice(), zieh = function () { return pool.splice(Math.floor(z() * pool.length), 1)[0]; };
    var L = { n: n, art: art, gegner: [], ki: [], vorrat: [du], hand: 5, nebel: false, regeln: { sterne: 18, rueck: false }, ziel: { art: 'leer' }, hilfe: hilfe };
    if (art === 'dreier') { L.gegner = [zieh(), zieh()]; L.vorrat.push(du + plus - 1, du + plus - 1); }
    else if (art === 'boss') {
      var b = BOSSE[(Math.floor(n / 10) - 1) % BOSSE.length];
      L.gegner = [b]; L.ki = [n < 30 ? 'schwer' : 'profi'];
      L.vorrat.push(b === 'zack' ? Math.max(6, Math.round(du * 0.8)) : du);
    } else { L.gegner = [zieh()]; L.vorrat.push(du + plus); }
    if (art === 'sterne') L.regeln.sterne = 36;
    if (art === 'rueck') L.regeln.rueck = true;
    if (art === 'tuerme') L.ziel = { art: 'tuerme', tuerme: Math.min(4, 2 + Math.floor(n / 30)) };
    if (art === 'haende') { L.hand = 7; L.vorrat[1] += 4; }
    if (art === 'nebel') L.nebel = true;
    if (art === 'jagd') L.ziel = { art: 'punkte', punkte: Math.round(BAL.jagd * du / 50) * 50 };
    if (hilfe) {
      L.vorrat[0] = Math.max(4, L.vorrat[0] - 2 * hilfe);
      if (hilfe >= 4) for (var g = 1; g < L.vorrat.length; g++) L.vorrat[g] += 2 * (hilfe - 3);   // ab dem 5. Versuch: Gegner mehr Karten
      if (L.ziel.punkte) L.ziel.punkte = Math.round(L.ziel.punkte * (1 - 0.12 * hilfe) / 50) * 50;
      if (L.ziel.tuerme && hilfe >= 2) L.ziel.tuerme = Math.max(1, L.ziel.tuerme - 1);
    }
    return L;
  }
  function starteLevel(L, seed, fieber) {
    var spieler = [{ id: 'du', mensch: true, hand: L.hand || 5 }];
    L.gegner.forEach(function (id, x) {
      var G = GEGNER[id];
      spieler.push({ id: id, ki: L.ki[x] || G.ki, trick: G.trick || '', hand: G.trick === 'hand6' ? 6 : 5 });
    });
    return neuesSpiel({ seed: seed, spieler: spieler, vorrat: L.vorrat, sterne: L.regeln.sterne, rueck: L.regeln.rueck, ziel: L.ziel, fieber: fieber !== false, start: 0 });
  }
  /** Sterne für ein gewonnenes Level (1–3). */
  function sterneFuer(S) {
    if (!S.ende || S.sieger !== 0) return 0;
    var Z = S.ziel;
    if (Z.runden) { var q = S.runde / Z.runden; return q <= 0.7 ? 3 : q <= 0.85 ? 2 : 1; }
    if (S.sp.length === 1) return 3;
    var rest = 1;
    for (var i = 1; i < S.sp.length; i++) rest = Math.min(rest, S.sp[i].vorrat.length / S.sp[i].start);
    return rest >= 0.4 ? 3 : rest >= 0.15 ? 2 : 1;
  }

  // ── Rechen-Spieler (zum Abstimmen): „du“ wird von einem Computer-Spieler der Stärke du gespielt
  function spieleDurch(S, du) {
    var g = 0;
    while (!S.ende && g++ < 40000) fuehreAus(S, kiZug(S, S.dran === 0 ? (du || 'mittel') : S.sp[S.dran].ki));
    return S;
  }
  function simLevel(n, anzahl, du, hilfe) {
    var s = 0, runden = 0, st = 0, pk = 0, L = level(n, hilfe), ms = Date.now();
    for (var k = 0; k < anzahl; k++) {
      var S = spieleDurch(starteLevel(L, hashText('sim-' + n + '-' + k)), du);
      if (S.sieger === 0) { s++; st += sterneFuer(S); }
      runden += S.runde; pk += S.sp[0].punkte;
    }
    return { n: n, art: L.art, gegner: L.gegner.join('+'), vorrat: L.vorrat.join('/'), sieg: Math.round(s / anzahl * 100), runden: +(runden / anzahl).toFixed(1), sterne: s ? +(st / s).toFixed(2) : 0, punkte: Math.round(pk / anzahl), ms: Date.now() - ms };
  }
  /** Spielt Level 1..bis wie ein Mensch: verliert er, kommt der nächste Versuch mit Anlauf-Hilfe. */
  function simWeg(bis, du, seed) {
    var versuche = [], erst = 0, max = 0, summe = 0, wo = 0;
    for (var n = 1; n <= bis; n++) {
      var v = 0;
      for (;;) {
        v++;
        var S = spieleDurch(starteLevel(level(n, v - 1), hashText('weg-' + (seed || 0) + '-' + n + '-' + v)), du);
        if (S.sieger === 0 || v >= 15) break;
      }
      versuche.push(v); summe += v; if (v === 1) erst++; if (v > max) { max = v; wo = n; }
    }
    return { erster: Math.round(erst / bis * 100), schnitt: +(summe / bis).toFixed(2), max: max, beiLevel: wo, versuche: versuche.join(' ') };
  }
  /** Freies Spiel: du gegen die Liste gegner, anzahl Spiele. */
  function simFrei(gegner, vorrat, anzahl, du) {
    var s = 0, runden = 0;
    for (var k = 0; k < anzahl; k++) {
      var sp = [{ id: 'du', mensch: true }].concat(gegner.map(function (id) { var G = GEGNER[id]; return { id: id, ki: G.ki, trick: G.trick, hand: G.trick === 'hand6' ? 6 : 5 }; }));
      var S = spieleDurch(neuesSpiel({ seed: hashText('frei-' + k), spieler: sp, vorrat: vorrat, start: k % sp.length }), du);
      if (S.sieger === 0) s++;
      runden += S.runde;
    }
    return { sieg: Math.round(s / anzahl * 100), runden: +(runden / anzahl).toFixed(1) };
  }

  window.StapelKern = {
    STERN: STERN, HOCH: HOCH, BAL: BAL, KI: KI, GEGNER: GEGNER, ARTEN: ARTEN,
    neuesSpiel: neuesSpiel, level: level, starteLevel: starteLevel, sterneFuer: sterneFuer,
    legen: legen, abwerfen: abwerfen, passen: passen, fuehreAus: fuehreAus, kiZug: kiZug, tipp: tipp,
    passt: passt, braucht: braucht, wertAuf: wertAuf, zielStapel: zielStapel, oben: oben, handLeer: handLeer,
    kopie: kopie, hashText: hashText, spieleDurch: spieleDurch, simLevel: simLevel, simWeg: simWeg, simFrei: simFrei
  };
})();
/* Stapel-Fieber – Grundbausteine: DOM-Helfer, Aussehen (CSS) und Klänge. Alles unter window.StapelTeile. */
(function () {
  'use strict';
  var T = window.StapelTeile = window.StapelTeile || {};

  /** Element bauen: h('div', {class:'x', onclick:f}, kind1, 'Text', …) – null/false-Kinder werden übersprungen. */
  T.h = function (tag, at) {
    var e = document.createElement(tag);
    if (at) for (var k in at) {
      var v = at[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'style' && typeof v === 'object') { for (var s in v) e.style.setProperty(s, v[s]); }
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else if (k === 'html') e.innerHTML = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (var i = 2; i < arguments.length; i++) T.dazu(e, arguments[i]);
    return e;
  };
  T.dazu = function (e, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { T.dazu(e, x); }); return; }
    e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
  };
  /** Großer Knopf mit Symbol UND Wort. */
  T.knopf = function (sym, wort, klick, extra) {
    var b = T.h('button', { type: 'button', class: 'sf-k' + (extra ? ' ' + extra : '') }, sym ? T.h('b', { class: 'sf-sym' }, sym) : null, wort ? T.h('span', null, wort) : null);
    if (klick) b.addEventListener('click', function (ev) { ev.stopPropagation(); klick(ev); });
    return b;
  };
  T.zahl = function (n) { return Math.round(n).toLocaleString('es-ES'); };
  T.toast = function (wurzel, text, knopfText, aktion, dauer) {
    var alt = wurzel.querySelector('.sf-toast'); if (alt) alt.remove();
    var t = T.h('div', { class: 'sf-toast', role: 'status' }, T.h('span', null, text),
      knopfText ? T.knopf(null, knopfText, function () { t.remove(); aktion(); }, 'sf-k-klein') : null);
    wurzel.appendChild(t);
    setTimeout(function () { if (t.isConnected) { t.classList.add('sf-weg'); setTimeout(function () { t.remove(); }, 400); } }, dauer || 3500);
    return t;
  };

  // Farbgruppen der Zahlen: 1–3 Lila, 4–6 Türkis, 7–9 Bernstein, 10–12 Himbeere, Stern = Gold auf Nachtblau
  T.gruppe = function (k) { return k === 0 ? 0 : Math.ceil(k / 3); };

  T.CSS = [
    '.sf-wurzel{position:relative;width:100%;height:100%;overflow:hidden;font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;color:#fdf6e3;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;background:#0f3a2c;}',
    '.sf-wurzel *{box-sizing:border-box;}',
    '.sf-hg{position:absolute;inset:0;background:var(--sf-tisch);transition:background .4s;}',
    '.sf-hg::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 38%,rgba(255,255,255,.10),rgba(0,0,0,0) 55%),radial-gradient(ellipse at 50% 50%,rgba(0,0,0,0) 55%,rgba(0,0,0,.45));pointer-events:none;}',
    '.sf-seite{position:absolute;inset:0;display:flex;flex-direction:column;}',
    /* Knöpfe */
    '.sf-k{appearance:none;border:0;cursor:pointer;font:inherit;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:8px 16px;border-radius:16px;background:linear-gradient(#fff8e6,#f1e2bd);color:#3b2a12;font-weight:800;font-size:17px;box-shadow:0 4px 0 #b99b5c,0 6px 14px rgba(0,0,0,.3);transition:transform .08s,box-shadow .08s,filter .15s;touch-action:manipulation;}',
    '.sf-k:active{transform:translateY(3px);box-shadow:0 1px 0 #b99b5c,0 2px 6px rgba(0,0,0,.3);}',
    '.sf-k .sf-sym{font-size:1.25em;line-height:1;font-weight:400;}',
    '.sf-k.sf-k-gold{background:linear-gradient(#ffe27a,#f5b52e);box-shadow:0 4px 0 #b37810,0 6px 16px rgba(0,0,0,.35);}',
    '.sf-k.sf-k-rot{background:linear-gradient(#ff9c8a,#e8584a);color:#fff;box-shadow:0 4px 0 #9c2d22,0 6px 16px rgba(0,0,0,.35);}',
    '.sf-k.sf-k-gruen{background:linear-gradient(#8ff0b4,#35b96f);color:#0d3a20;box-shadow:0 4px 0 #1d7a45,0 6px 16px rgba(0,0,0,.35);}',
    '.sf-k.sf-k-dunkel{background:rgba(0,0,0,.28);color:#fdf6e3;box-shadow:inset 0 0 0 2px rgba(255,255,255,.22);}',
    '.sf-k.sf-k-dunkel:active{transform:translateY(1px);}',
    '.sf-k.sf-k-klein{min-height:40px;font-size:15px;padding:6px 12px;border-radius:12px;}',
    '.sf-k[disabled]{filter:grayscale(.8) opacity(.45);pointer-events:none;}',
    /* Kopf + Fuß im Spiel */
    '.sf-kopf{position:relative;z-index:3;display:flex;align-items:center;gap:8px;padding:8px 10px 4px;min-height:56px;}',
    '.sf-kopf .sf-titel{flex:1;min-width:0;text-align:center;line-height:1.15;}',
    '.sf-kopf .sf-titel b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;font-size:16px;overflow:hidden;}',
    '.sf-kopf .sf-titel small{display:block;font-size:14px;color:#ffe08a;font-weight:800;}',
    '.sf-fuss{position:relative;z-index:3;display:flex;gap:8px;padding:4px 10px 10px;justify-content:center;}',
    '.sf-fuss .sf-k{flex:1;max-width:190px;}',
    '.sf-quer .sf-fuss{display:none;}',
    '.sf-werk-kopf{display:none;gap:6px;}',
    '.sf-quer .sf-werk-kopf{display:flex;}',
    '.sf-schmal .sf-kopf .sf-k{padding:6px 9px;font-size:14px;gap:4px;}',   /* schmales Handy: Wort bleibt, nur kleiner */
    /* Tisch */
    '.sf-tisch{position:relative;flex:1;min-height:0;touch-action:none;}',
    '.sf-flug{position:absolute;inset:0;pointer-events:none;z-index:20;}',
    /* Karten */
    '.sf-karte{position:absolute;left:0;top:0;width:var(--w);height:calc(var(--w) * 1.4);border-radius:calc(var(--w) * .12);background:linear-gradient(160deg,#fffdf6 0%,#f6ecd6 100%);border:1px solid rgba(60,40,10,.18);box-shadow:0 2px 0 rgba(0,0,0,.2),0 5px 12px rgba(0,0,0,.28);color:var(--kf,#333);display:flex;align-items:center;justify-content:center;font-weight:900;transition:transform .16s ease,box-shadow .16s;will-change:transform;}',
    '.sf-karte::before{content:"";position:absolute;inset:calc(var(--w) * .06);border-radius:calc(var(--w) * .08);border:calc(var(--w) * .025) solid var(--kf);opacity:.18;pointer-events:none;}',
    '.sf-karte b{font-size:calc(var(--w) * .58);line-height:1;letter-spacing:-.04em;text-shadow:0 calc(var(--w) * .025) 0 rgba(255,255,255,.9),0 calc(var(--w) * .045) 0 rgba(0,0,0,.16);}',
    '.sf-karte i{position:absolute;left:9%;top:3%;font-style:normal;font-size:calc(var(--w) * .22);line-height:1.1;font-weight:900;}',
    '.sf-karte i.sf-u{left:auto;top:auto;right:9%;bottom:3%;transform:rotate(180deg);}',
    '.sf-g1{--kf:#7c4ddf;}.sf-g2{--kf:#13968a;}.sf-g3{--kf:#d9861c;}.sf-g4{--kf:#df3f66;}',
    '.sf-karte.sf-stern{background:radial-gradient(circle at 50% 38%,#4a35a8 0%,#1f155a 60%,#120b38 100%);border-color:rgba(255,216,74,.55);--kf:#ffd84a;color:#ffd84a;}',
    '.sf-karte.sf-stern b{font-size:calc(var(--w) * .62);text-shadow:0 0 calc(var(--w) * .12) rgba(255,216,74,.75),0 calc(var(--w) * .03) 0 #a66f00;}',
    '.sf-karte.sf-stern::after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.22) 45%,transparent 60%);background-size:250% 100%;animation:sf-glanz 3.2s linear infinite;pointer-events:none;}',
    '@keyframes sf-glanz{from{background-position:150% 0}to{background-position:-100% 0}}',
    '.sf-karte .sf-als{position:absolute;bottom:4%;left:0;right:0;text-align:center;font-size:calc(var(--w) * .2);font-weight:900;color:#fff;text-shadow:0 1px 2px #000;}',
    '.sf-karte.sf-mini b{font-size:calc(var(--w) * .62);}',
    '.sf-karte.sf-mini{border-radius:calc(var(--w) * .14);}',
    '.sf-karte.sf-mini::before{display:none;}',
    '.sf-rueck{background:var(--sf-rueck);border:calc(var(--w) * .05) solid #fff8e8;}',
    '.sf-rueck::before{display:none;}',
    '.sf-rueck::after{content:"";position:absolute;left:50%;top:50%;width:46%;height:33%;transform:translate(-50%,-50%) rotate(45deg);border:calc(var(--w) * .035) solid rgba(255,255,255,.6);border-radius:18%;}',
    '.sf-platz{position:absolute;left:0;top:0;width:var(--w);height:calc(var(--w) * 1.4);border-radius:calc(var(--w) * .12);border:2px dashed rgba(255,255,255,.32);background:rgba(0,0,0,.12);display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,.4);font-weight:900;font-size:calc(var(--w) * .4);}',
    '.sf-platz small{font-size:calc(var(--w) * .16);display:block;text-align:center;line-height:1.1;font-weight:700;}',
    '.sf-greif{cursor:grab;}',
    '.sf-wahl{transform:translateY(-14%) !important;box-shadow:0 0 0 3px #fff,0 0 0 6px #ffcf3a,0 12px 22px rgba(0,0,0,.45) !important;z-index:8;}',
    '.sf-ziel{box-shadow:0 0 0 3px #ffe066,0 0 22px 4px rgba(255,224,102,.8) !important;animation:sf-puls 1s ease-in-out infinite;z-index:6;}',
    '.sf-ziel-ab{box-shadow:0 0 0 3px #8fd3ff,0 0 18px 3px rgba(143,211,255,.7) !important;animation:sf-puls 1s ease-in-out infinite;}',
    '.sf-tipp{box-shadow:0 0 0 4px #7dff9a,0 0 26px 6px rgba(125,255,154,.85) !important;animation:sf-puls .7s ease-in-out infinite;z-index:9;}',
    '@keyframes sf-puls{50%{filter:brightness(1.18);}}',
    '.sf-zieh-drag{z-index:30;transition:none !important;cursor:grabbing;box-shadow:0 16px 30px rgba(0,0,0,.5) !important;}',
    '.sf-zahlchen{position:absolute;min-width:24px;height:24px;padding:0 6px;border-radius:12px;background:#1b1b1b;color:#fff;font-size:14px;font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.4);z-index:7;pointer-events:none;}',
    '.sf-zahlchen.sf-gold{background:linear-gradient(#ffe27a,#f0a91c);color:#3b2400;}',
    '.sf-schild{position:absolute;text-align:center;font-size:13px;font-weight:800;color:rgba(255,255,255,.85);text-shadow:0 1px 2px rgba(0,0,0,.6);pointer-events:none;white-space:nowrap;}',
    '.sf-vorrat-ring{position:absolute;border-radius:14px;box-shadow:0 0 0 3px #ffd34d,0 0 20px rgba(255,211,77,.55);pointer-events:none;}',
    /* Gegner-Tafeln */
    '.sf-geg{position:absolute;border-radius:16px;background:rgba(0,0,0,.24);box-shadow:inset 0 0 0 2px rgba(255,255,255,.08);transition:box-shadow .2s,background .2s;}',
    '.sf-geg.sf-dran{background:rgba(255,224,130,.16);box-shadow:inset 0 0 0 2px rgba(255,224,130,.7),0 0 18px rgba(255,224,130,.35);}',
    '.sf-geg-kopf{position:absolute;left:8px;right:8px;top:5px;display:flex;align-items:center;gap:6px;font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;}',
    '.sf-geg-kopf .sf-ava{flex:0 0 auto;width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:17px;background:var(--gf,#888);box-shadow:0 0 0 2px rgba(255,255,255,.7);}',
    '.sf-geg-kopf .sf-gname{overflow:hidden;text-overflow:ellipsis;}',
    '.sf-geg-kopf .sf-ginfo{margin-left:auto;color:#ffe08a;font-size:13px;}',
    '.sf-geg-kopf.sf-zwei{top:50%;transform:translateY(-50%);right:auto;flex-wrap:wrap;row-gap:3px;}',
    '.sf-geg-kopf.sf-zwei .sf-ginfo{flex-basis:100%;margin-left:32px;}',
    '.sf-blase{position:absolute;z-index:12;max-width:220px;padding:8px 12px;border-radius:14px;background:#fffdf3;color:#3b2a12;font-size:15px;font-weight:700;box-shadow:0 6px 16px rgba(0,0,0,.35);animation:sf-rein .25s ease-out;pointer-events:none;}',
    '@keyframes sf-rein{from{opacity:0;transform:scale(.85);}}',
    /* Infozeile + Fieber */
    '.sf-info{position:absolute;display:flex;align-items:center;gap:10px;pointer-events:none;}',
    '.sf-info .sf-text{flex:1;min-width:0;font-size:14px;font-weight:700;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.6);line-height:1.25;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;}',
    '.sf-breit .sf-info .sf-text{font-size:18px;}.sf-breit .sf-kopf .sf-titel b{font-size:20px;}.sf-breit .sf-kopf .sf-titel small{font-size:16px;}.sf-breit .sf-geg-kopf{font-size:16px;}.sf-breit .sf-fieber .sf-balken{width:110px;height:14px;}',
    '.sf-fieber{flex:0 0 auto;display:flex;align-items:center;gap:5px;font-size:14px;font-weight:900;color:#ffb347;}',
    '.sf-fieber .sf-balken{width:76px;height:12px;border-radius:6px;background:rgba(0,0,0,.35);overflow:hidden;box-shadow:inset 0 0 0 1px rgba(255,255,255,.2);}',
    '.sf-fieber .sf-balken i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffcf3a,#ff6a2b,#ff2d6f);border-radius:6px;transition:width .35s;}',
    '.sf-fieber.sf-voll .sf-balken{animation:sf-puls .4s 4;}',
    /* Effekte */
    '.sf-plus{position:absolute;z-index:25;font-weight:900;font-size:22px;color:#ffe066;text-shadow:0 2px 0 #8a5300,0 0 10px rgba(0,0,0,.5);pointer-events:none;animation:sf-hoch 1s ease-out forwards;white-space:nowrap;}',
    '@keyframes sf-hoch{from{opacity:1;transform:translate(-50%,0) scale(.8);}20%{transform:translate(-50%,-10px) scale(1.15);}to{opacity:0;transform:translate(-50%,-56px) scale(1);}}',
    '.sf-gross{position:absolute;left:50%;top:42%;z-index:26;transform:translate(-50%,-50%);font-weight:900;font-size:34px;color:#fff;text-align:center;white-space:nowrap;text-shadow:0 3px 0 #b13a00,0 0 22px rgba(255,140,0,.85);pointer-events:none;animation:sf-knall 1.3s ease-out forwards;}',
    '@keyframes sf-knall{0%{opacity:0;transform:translate(-50%,-50%) scale(.4);}15%{opacity:1;transform:translate(-50%,-50%) scale(1.15);}30%{transform:translate(-50%,-50%) scale(1);}80%{opacity:1;}to{opacity:0;transform:translate(-50%,-60%) scale(1.05);}}',
    '.sf-funke{position:absolute;z-index:24;width:8px;height:8px;border-radius:50%;pointer-events:none;}',
    '.sf-blitz{position:absolute;inset:0;z-index:23;background:radial-gradient(circle at var(--x) var(--y),rgba(255,236,150,.55),transparent 45%);pointer-events:none;animation:sf-aus .5s ease-out forwards;}',
    '@keyframes sf-aus{to{opacity:0;}}',
    /* Seiten (Menü) */
    '.sf-blatt-seite{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;padding:10px 12px 28px;}',
    '.sf-mitte{max-width:620px;margin:0 auto;}',
    '.sf-kopfzeile{display:flex;justify-content:space-between;gap:8px;margin-bottom:6px;}',
    '.sf-logo{display:flex;justify-content:center;margin:6px 0 14px;height:118px;position:relative;}',
    '.sf-logo .sf-karte{position:absolute;left:50%;top:6px;transform-origin:50% 130%;}',
    '.sf-logo-text{position:absolute;left:0;right:0;bottom:0;text-align:center;font-size:34px;font-weight:900;letter-spacing:.02em;color:#fff3c4;text-shadow:0 3px 0 #b8481a,0 6px 0 rgba(0,0,0,.25),0 0 24px rgba(255,140,40,.6);}',
    '.sf-karte-box{background:linear-gradient(170deg,rgba(255,250,236,.97),rgba(246,233,204,.97));color:#3b2a12;border-radius:22px;padding:16px;margin:0 0 14px;box-shadow:0 6px 0 rgba(0,0,0,.15),0 10px 24px rgba(0,0,0,.3);}',
    '.sf-karte-box h2{margin:0 0 6px;font-size:21px;display:flex;align-items:center;gap:8px;}',
    '.sf-karte-box p{margin:4px 0 10px;font-size:16px;line-height:1.4;color:#5b4627;}',
    '.sf-reihe{display:flex;gap:10px;flex-wrap:wrap;}',
    '.sf-reihe > .sf-k{flex:1 1 160px;}',
    '.sf-kacheln{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;}',
    '.sf-kachel{appearance:none;border:0;font:inherit;cursor:pointer;text-align:left;border-radius:18px;padding:12px;background:rgba(0,0,0,.26);color:#fdf6e3;box-shadow:inset 0 0 0 2px rgba(255,255,255,.12);display:flex;flex-direction:column;gap:4px;min-height:86px;}',
    '.sf-kachel b{font-size:17px;}.sf-kachel span{font-size:14px;color:#e8dcc0;line-height:1.3;}.sf-kachel .sf-sym{font-size:26px;}',
    '.sf-kachel:active{transform:scale(.98);}',
    '.sf-wahl-k{box-shadow:inset 0 0 0 3px #ffd34d,0 0 14px rgba(255,211,77,.45) !important;background:rgba(255,211,77,.14) !important;}',
    '.sf-gesperrt{opacity:.5;}',
    '.sf-chips{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px;}',
    '.sf-chip{appearance:none;border:0;font:inherit;cursor:pointer;min-height:44px;padding:6px 14px;border-radius:22px;background:#efe1bd;color:#3b2a12;font-weight:800;font-size:16px;box-shadow:inset 0 0 0 2px rgba(0,0,0,.08);}',
    '.sf-chip.sf-an{background:#2f7d5b;color:#fff;box-shadow:0 0 0 3px #ffd34d;}',
    '.sf-figur{display:flex;align-items:center;gap:10px;padding:10px;border-radius:16px;background:#f3e6c6;margin:6px 0;cursor:pointer;border:0;width:100%;font:inherit;color:#3b2a12;text-align:left;}',
    '.sf-figur .sf-ava{width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:28px;background:var(--gf);flex:0 0 auto;box-shadow:0 0 0 3px #fff;}',
    '.sf-figur b{display:block;font-size:17px;}.sf-figur small{display:block;font-size:14px;color:#6b5634;}',
    '.sf-figur.sf-an{background:#ffe9a6;box-shadow:0 0 0 3px #e0a21c;}',
    '.sf-figur .sf-haken{margin-left:auto;font-size:26px;}',
    /* Arcade-Karte (Weg) */
    '.sf-weg{position:relative;padding:8px 0 20px;}',
    '.sf-stufe{position:relative;display:flex;align-items:center;gap:12px;margin:0 0 10px;padding:10px 12px;border-radius:18px;background:rgba(0,0,0,.24);border:0;width:100%;font:inherit;color:#fdf6e3;text-align:left;cursor:pointer;box-shadow:inset 0 0 0 2px rgba(255,255,255,.1);}',
    '.sf-stufe .sf-nr{flex:0 0 auto;width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900;background:#f6e7c1;color:#3b2a12;box-shadow:0 3px 0 #b99b5c;}',
    '.sf-stufe.sf-jetzt{background:rgba(255,211,77,.18);box-shadow:inset 0 0 0 3px #ffd34d,0 0 18px rgba(255,211,77,.4);}',
    '.sf-stufe.sf-jetzt .sf-nr{background:linear-gradient(#ffe27a,#f5b52e);animation:sf-puls 1.2s infinite;}',
    '.sf-stufe.sf-zu{opacity:.55;}',
    '.sf-stufe b{display:block;font-size:17px;}.sf-stufe small{display:block;font-size:14px;color:#e8dcc0;}',
    '.sf-stufe .sf-st{margin-left:auto;font-size:18px;white-space:nowrap;letter-spacing:1px;}',
    /* Sieg-Karte, Blatt, Toast */
    '.sf-schleier{position:absolute;inset:0;z-index:40;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px;animation:sf-rein .2s;}',
    '.sf-sieg .sf-reihe > .sf-k:first-child{flex-basis:100%;}',
    '.sf-sieg{width:min(440px,100%);max-height:100%;overflow:auto;text-align:center;}',
    '.sf-sieg .sf-gross-emo{font-size:58px;line-height:1.1;margin:4px 0;}',
    '.sf-sieg .sf-sterne{font-size:40px;letter-spacing:6px;margin:4px 0 8px;}',
    '.sf-sieg .sf-sterne i{font-style:normal;color:#d8cbb0;}.sf-sieg .sf-sterne i.sf-an{color:#f5b52e;text-shadow:0 0 12px rgba(245,181,46,.7);}',
    '.sf-zeilen{margin:8px 0 12px;text-align:left;font-size:16px;}',
    '.sf-zeilen div{display:flex;justify-content:space-between;gap:10px;padding:5px 2px;border-bottom:1px dashed rgba(0,0,0,.12);}',
    '.sf-blatt{position:absolute;left:0;right:0;bottom:0;z-index:45;max-height:88%;overflow:auto;border-radius:24px 24px 0 0;padding:16px 16px 24px;background:linear-gradient(170deg,#fffaec,#f4e6c4);color:#3b2a12;box-shadow:0 -10px 30px rgba(0,0,0,.4);animation:sf-hochfahren .22s ease-out;}',
    '@keyframes sf-hochfahren{from{transform:translateY(40%);opacity:.4;}}',
    '.sf-blatt h2{margin:0 0 10px;font-size:21px;}',
    '.sf-blatt .sf-k{width:100%;justify-content:flex-start;margin:0 0 10px;}',
    '.sf-schalter{display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px dashed rgba(0,0,0,.12);}',
    '.sf-schalter div{flex:1;}.sf-schalter b{display:block;font-size:17px;}.sf-schalter small{display:block;font-size:14px;color:#6b5634;}',
    '.sf-schalter > button{appearance:none;border:0;cursor:pointer;width:64px;height:36px;border-radius:18px;background:#cbbd9c;position:relative;flex:0 0 auto;}',
    '.sf-schalter > button::after{content:"";position:absolute;left:4px;top:4px;width:28px;height:28px;border-radius:50%;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.3);transition:left .15s;}',
    '.sf-schalter > button.sf-an{background:#35b96f;}.sf-schalter > button.sf-an::after{left:32px;}',
    '.sf-toast span{flex:1 1 170px;}',
    '.sf-toast{position:absolute;left:0;right:0;margin:0 auto;bottom:18px;z-index:60;display:flex;flex-wrap:wrap;justify-content:center;width:max-content;align-items:center;gap:10px;max-width:calc(100% - 24px);padding:10px 14px;border-radius:16px;background:#2b2116;color:#fff;font-size:15px;font-weight:700;box-shadow:0 8px 20px rgba(0,0,0,.4);animation:sf-rein .2s;}',
    '.sf-toast.sf-weg{opacity:0;transition:opacity .4s;}',
    '.sf-tabelle{width:100%;border-collapse:collapse;font-size:16px;}.sf-tabelle td{padding:7px 4px;border-bottom:1px dashed rgba(0,0,0,.12);}.sf-tabelle td:last-child{text-align:right;font-weight:800;}',
    '.sf-abz{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;}',
    '.sf-abz div{border-radius:16px;padding:10px;background:#efe1bd;text-align:center;font-size:14px;line-height:1.3;}',
    '.sf-abz div b{display:block;font-size:32px;margin-bottom:2px;filter:grayscale(1) opacity(.4);}',
    '.sf-abz div.sf-an{background:#ffe9a6;box-shadow:0 0 0 2px #e0a21c;}.sf-abz div.sf-an b{filter:none;}',
    '.sf-muster{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:10px;}',
    '.sf-muster button{appearance:none;border:0;cursor:pointer;font:inherit;border-radius:14px;padding:8px 4px;background:#efe1bd;color:#3b2a12;font-weight:800;font-size:14px;display:flex;flex-direction:column;align-items:center;gap:6px;}',
    '.sf-muster button i{display:block;width:64px;height:46px;border-radius:10px;box-shadow:inset 0 0 0 2px rgba(0,0,0,.15);}',
    '.sf-muster button.sf-an{box-shadow:0 0 0 3px #e0a21c;background:#ffe9a6;}',
    '.sf-regel{display:flex;gap:12px;align-items:flex-start;margin:0 0 14px;}',
    '.sf-regel > b{flex:0 0 auto;width:38px;height:38px;border-radius:50%;background:#2f7d5b;color:#fff;display:flex;align-items:center;justify-content:center;font-size:19px;}',
    '.sf-regel p{margin:4px 0 0 !important;}',
    '.sf-bunt .sf-karte{position:relative;display:inline-flex;vertical-align:middle;margin:2px;}'
  ].join('\n');
  T.stilEinbauen = function () {
    if (document.getElementById('sf-stil')) return;
    var s = document.createElement('style'); s.id = 'sf-stil'; s.textContent = T.CSS;
    document.head.appendChild(s);
  };

  // ── Klänge: werden live erzeugt (keine Dateien), leise und freundlich
  T.Klang = function () {
    var ctx = null, an = true, haupt = null;
    function bereit() {
      if (!an) return null;
      try {
        if (!ctx) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ctx = new A(); haupt = ctx.createGain(); haupt.gain.value = 0.55; haupt.connect(ctx.destination); }
        if (ctx.state === 'suspended') ctx.resume();
      } catch (e) { return null; }
      return ctx;
    }
    function ton(f, start, dauer, art, laut, gleit) {
      var c = bereit(); if (!c) return;
      var t = c.currentTime + (start || 0), o = c.createOscillator(), g = c.createGain();
      o.type = art || 'sine'; o.frequency.setValueAtTime(f, t);
      if (gleit) o.frequency.exponentialRampToValueAtTime(gleit, t + dauer);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(laut || 0.2, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
      o.connect(g); g.connect(haupt); o.start(t); o.stop(t + dauer + 0.02);
    }
    function rauschen(start, dauer, laut, hoch) {
      var c = bereit(); if (!c) return;
      var n = Math.floor(c.sampleRate * dauer), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
      var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = b; f.type = 'bandpass'; f.frequency.value = hoch || 2600; f.Q.value = 0.9; g.gain.value = laut || 0.25;
      s.connect(f); f.connect(g); g.connect(haupt); s.start(c.currentTime + (start || 0));
    }
    var LEITER = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047, 1175, 1319];
    return {
      get an() { return an; }, set an(v) { an = !!v; },
      wecken: function () { bereit(); },
      lege: function (k, kombo) { rauschen(0, 0.06, 0.22, 2200); ton(LEITER[Math.min(12, (kombo || 1) - 1 + 2)], 0.01, 0.16, 'triangle', 0.12); },
      vorrat: function () { rauschen(0, 0.07, 0.25, 1800); ton(523, 0.01, 0.12, 'triangle', 0.14); ton(784, 0.09, 0.2, 'triangle', 0.14); },
      ab: function () { rauschen(0, 0.08, 0.2, 1200); ton(196, 0, 0.12, 'sine', 0.08); },
      zieh: function (i) { rauschen((i || 0) * 0.06, 0.045, 0.12, 3200); },
      falsch: function () { ton(220, 0, 0.16, 'sine', 0.12, 170); },
      turm: function () { [523, 659, 784, 1047].forEach(function (f, i) { ton(f, i * 0.07, 0.32, 'triangle', 0.15); }); rauschen(0.25, 0.4, 0.08, 6000); },
      fieber: function () { [392, 523, 659, 784, 1047, 1319].forEach(function (f, i) { ton(f, i * 0.05, 0.22, 'square', 0.05); ton(f * 2, i * 0.05, 0.18, 'sine', 0.06); }); },
      kombo: function (n) { ton(LEITER[Math.min(12, n + 3)], 0, 0.18, 'square', 0.05); },
      dran: function () { ton(659, 0, 0.12, 'sine', 0.1); ton(880, 0.1, 0.18, 'sine', 0.1); },
      sieg: function () { [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { ton(f, i * 0.11, 0.3, 'triangle', 0.16); }); },
      weh: function () { [392, 330, 262].forEach(function (f, i) { ton(f, i * 0.18, 0.35, 'sine', 0.12); }); },
      klick: function () { ton(880, 0, 0.05, 'sine', 0.06); }
    };
  };
})();
/* Stapel-Fieber – Karten, Tischdecken, Kartenrücken und Effekte (Funken, Punkte, Feuerwerk). */
(function () {
  'use strict';
  var T = window.StapelTeile, h = T.h;

  /** Eine Karte als Element. k = 1–12 oder 0 (Stern). o = { mini, als (Wert eines Sterns auf dem Turm), rueck } */
  T.karteEl = function (k, w, o) {
    o = o || {};
    var e;
    if (o.rueck) e = h('div', { class: 'sf-karte sf-rueck' });
    else if (k === 0) e = h('div', { class: 'sf-karte sf-stern' + (o.mini ? ' sf-mini' : '') }, h('b', null, '★'), o.als ? h('span', { class: 'sf-als' }, '= ' + o.als) : null);
    else e = h('div', { class: 'sf-karte sf-g' + T.gruppe(k) + (o.mini ? ' sf-mini' : '') }, o.mini ? null : h('i', null, k), h('b', null, k), o.mini ? null : h('i', { class: 'sf-u' }, k));
    e.style.setProperty('--w', Math.round(w) + 'px');
    return e;
  };
  T.platzEl = function (w, text, klein) {
    var e = h('div', { class: 'sf-platz' }, text != null ? h('span', null, text, klein ? h('small', null, klein) : null) : null);
    e.style.setProperty('--w', Math.round(w) + 'px');
    return e;
  };
  T.setze = function (e, x, y) { e.style.left = Math.round(x) + 'px'; e.style.top = Math.round(y) + 'px'; return e; };

  // ── Tischdecken + Kartenrücken (manche gibt es erst ab einem Arcade-Level)
  T.TISCHE = [
    { id: 'filz', name: 'Fieltro verde', ab: 1, hg: 'radial-gradient(ellipse at 50% 40%,#21805c 0%,#155e44 45%,#0a3727 100%)' },
    { id: 'blau', name: 'Medianoche', ab: 1, hg: 'radial-gradient(ellipse at 50% 40%,#2d5296 0%,#1a3266 50%,#0c1836 100%)' },
    { id: 'holz', name: 'Madera de cerezo', ab: 1, hg: 'repeating-linear-gradient(93deg,rgba(0,0,0,.07) 0 3px,transparent 3px 13px),linear-gradient(170deg,#8f4f2e,#5e2f1a 60%,#3b1c0f)' },
    { id: 'neon', name: 'Salón neón', ab: 5, hg: 'linear-gradient(rgba(255,0,170,.13) 1px,transparent 1px) 0 0/34px 34px,linear-gradient(90deg,rgba(0,229,255,.13) 1px,transparent 1px) 0 0/34px 34px,radial-gradient(ellipse at 50% 30%,#3c1569,#1a0838 60%,#0b0320)' },
    { id: 'sonne', name: 'Atardecer', ab: 12, hg: 'linear-gradient(170deg,#e9844e 0%,#c23e62 48%,#4f2478 100%)' },
    { id: 'meer', name: 'Laguna', ab: 20, hg: 'radial-gradient(ellipse at 50% 35%,#1aa6a3,#0f6d7a 50%,#0a374a)' },
    { id: 'gold', name: 'Salón dorado', ab: 30, hg: 'radial-gradient(ellipse at 50% 35%,#8c6a1e,#5a3f0e 55%,#2a1b04)' },
    { id: 'eis', name: 'Palacio de hielo', ab: 45, hg: 'radial-gradient(ellipse at 50% 35%,#6fb2e0,#3a75ae 55%,#183562)' }
  ];
  T.RUECKEN = [
    { id: 'rot', name: 'Rojo cereza', ab: 1, hg: 'repeating-linear-gradient(45deg,#c8323f 0 6px,#a82432 6px 12px)' },
    { id: 'blau', name: 'Azul real', ab: 1, hg: 'repeating-linear-gradient(45deg,#2f5fc4 0 6px,#234a9e 6px 12px)' },
    { id: 'gruen', name: 'Verde pino', ab: 1, hg: 'repeating-linear-gradient(-45deg,#2f9a5f 0 6px,#237a4a 6px 12px)' },
    { id: 'sterne', name: 'Estrellitas', ab: 8, hg: 'radial-gradient(circle,#ffd84a 1.6px,transparent 2.2px) 0 0/11px 11px,linear-gradient(#2a1f6e,#160f3d)' },
    { id: 'flamme', name: 'Llamas', ab: 16, hg: 'radial-gradient(circle at 50% 115%,#ffd84a,#ff6a2b 38%,#c4153c 72%,#6d0b26)' },
    { id: 'bunt', name: 'Arcoíris', ab: 25, hg: 'linear-gradient(135deg,#ff5f6d,#ffc371,#7ee8a2,#5fa8ff,#b57bff)' },
    { id: 'gold', name: 'Carta dorada', ab: 40, hg: 'repeating-linear-gradient(45deg,#f5c542 0 5px,#d9a21a 5px 10px)' }
  ];
  T.frei = function (eintrag, d) { return (d.arcade.best || 0) + 1 >= eintrag.ab; };
  T.setzeLook = function (wurzel, d) {
    var t = T.TISCHE.filter(function (x) { return x.id === d.look.tisch && T.frei(x, d); })[0] || T.TISCHE[0];
    var r = T.RUECKEN.filter(function (x) { return x.id === d.look.rueck && T.frei(x, d); })[0] || T.RUECKEN[0];
    wurzel.style.setProperty('--sf-tisch', t.hg);
    wurzel.style.setProperty('--sf-rueck', r.hg);
  };

  // ── Effekte (Ebene = Element mit position:relative/absolute)
  var FARBEN = ['#ffd84a', '#ff8a3d', '#ff4f7b', '#7cf2a8', '#6fd0ff', '#c79bff', '#ffffff'];
  T.funken = function (ebene, x, y, n, farben, weite) {
    if (!ebene || !ebene.animate) return;
    farben = farben || FARBEN;
    for (var i = 0; i < (n || 14); i++) {
      var f = h('div', { class: 'sf-funke' });
      f.style.left = x + 'px'; f.style.top = y + 'px';
      f.style.background = farben[i % farben.length];
      ebene.appendChild(f);
      var a = Math.random() * Math.PI * 2, r = (weite || 70) * (0.4 + Math.random() * 0.8);
      var an = f.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: 'translate(calc(-50% + ' + Math.round(Math.cos(a) * r) + 'px),calc(-50% + ' + Math.round(Math.sin(a) * r + 24) + 'px)) scale(.2)', opacity: 0 }],
        { duration: 650 + Math.random() * 450, easing: 'cubic-bezier(.15,.7,.3,1)' });
      an.onfinish = (function (el) { return function () { el.remove(); }; })(f);
    }
  };
  T.plus = function (ebene, x, y, text, farbe) {
    var e = h('div', { class: 'sf-plus' }, text);
    e.style.left = x + 'px'; e.style.top = y + 'px';
    if (farbe) e.style.color = farbe;
    ebene.appendChild(e);
    setTimeout(function () { e.remove(); }, 1050);
  };
  T.gross = function (ebene, text, farbe) {
    var alt = ebene.querySelector('.sf-gross'); if (alt) alt.remove();
    var e = h('div', { class: 'sf-gross' }, text);
    if (farbe) e.style.textShadow = '0 3px 0 ' + farbe + ',0 0 22px ' + farbe;
    ebene.appendChild(e);
    setTimeout(function () { e.remove(); }, 1350);
  };
  T.blitz = function (ebene, x, y) {
    var e = h('div', { class: 'sf-blitz' });
    e.style.setProperty('--x', x + 'px'); e.style.setProperty('--y', y + 'px');
    ebene.appendChild(e);
    setTimeout(function () { e.remove(); }, 520);
  };
  T.feuerwerk = function (ebene, dauer) {
    var b = ebene.getBoundingClientRect(), ende = Date.now() + (dauer || 2600);
    (function knall() {
      if (!ebene.isConnected || Date.now() > ende) return;
      T.funken(ebene, b.width * (0.15 + Math.random() * 0.7), b.height * (0.12 + Math.random() * 0.45), 22, null, 110);
      setTimeout(knall, 260 + Math.random() * 260);
    })();
  };
})();
/* Stapel-Fieber – der Tisch: Platz für alles berechnen, Karten zeichnen, Antippen + Ziehen, Flug-Animationen.
   Orte (für Flüge und Markierungen): 'zieh', 'bau-j', 'v-p' (Vorrat), 'h-0-i' (deine Hand), 'a-p-j' (Ablage), 'g-p' (Gegner-Hand). */
(function () {
  'use strict';
  var T = window.StapelTeile, K = window.StapelKern, h = T.h;

  function tafel(x, y, w, ph, einzeilig, cwm) {
    var t = { x: x, y: y, w: w, h: ph, einzeilig: einzeilig, ab: [] }, gm = 4;
    if (cwm == null) cwm = Math.min(44, (w - 32) / 5, (ph - 40) / 1.4);
    t.cw = Math.max(16, Math.floor(cwm));
    if (einzeilig) {
      var mx = x + w - 8 - (5 * t.cw + 4 * gm), my = y + (ph - t.cw * 1.4) / 2;
      t.v = { x: mx, y: my };
      for (var i = 0; i < 4; i++) t.ab.push({ x: mx + (i + 1) * (t.cw + gm), y: my });
      t.kopf = { x: 8, w: mx - x - 14 };
    } else {
      var mx2 = x + (w - (5 * t.cw + 4 * gm)) / 2, my2 = y + 34;
      t.v = { x: mx2, y: my2 };
      for (var j = 0; j < 4; j++) t.ab.push({ x: mx2 + (j + 1) * (t.cw + gm), y: my2 });
      t.kopf = { x: 8, w: w - 16 };
    }
    return t;
  }
  function handReihe(L, x, y, breite, n, cw, g) {
    var schritt = cw + g;
    if (n * cw + (n - 1) * g > breite) schritt = (breite - cw) / (n - 1);
    var start = x + (breite - (cw + (n - 1) * schritt)) / 2;
    for (var i = 0; i < n; i++) L.hand.push({ x: start + i * schritt, y: y });
  }
  /** Platz berechnen: W×H = Tisch, nG = Gegner, hn = deine Handkarten, quer = Querformat. */
  T.rechneTisch = function (W, H, nG, hn, quer) {
    var pad = 8, g = Math.max(5, Math.min(10, Math.round(W / 60))), infoH = quer ? (W >= 1000 && H >= 600 ? 48 : 38) : 54;
    var L = { W: W, H: H, quer: quer, g: g, gegner: [], bau: [], ab: [], hand: [] };
    var x0 = pad, Wm = W - 2 * pad, y0 = pad, Hm = H - 2 * pad;
    if (nG) {
      if (quer) {
        var oz = Math.max(180, Math.min(300, W * 0.27)), ph = Math.min(150, (Hm - (nG - 1) * 6) / nG);
        var oy = pad + Math.max(0, (Hm - nG * ph - (nG - 1) * 6) / 2);
        for (var i = 0; i < nG; i++) L.gegner.push(tafel(pad, oy + i * (ph + 6), oz - pad, ph, false));
        x0 = oz + 6; Wm = W - x0 - pad;
      } else {
        var proReihe = nG === 1 ? 1 : 2, reihen = Math.ceil(nG / proReihe), pw = (Wm - (proReihe - 1) * 6) / proReihe;
        var gross = Math.max(40, Math.min(56, W / 14));   // auf dem Tablet dürfen die Gegner-Karten größer sein
        var einzeilig = pw >= 330, cwm = einzeilig ? Math.min(gross, (pw - 166) / 5) : Math.min(gross + 2, (pw - 32) / 5);
        var ph2 = einzeilig ? cwm * 1.4 + 14 : 34 + cwm * 1.4 + 8;
        for (var k = 0; k < nG; k++) {
          var r = Math.floor(k / proReihe), c = k % proReihe, n = Math.min(proReihe, nG - r * proReihe);
          L.gegner.push(tafel(pad + (Wm - (n * pw + (n - 1) * 6)) / 2 + c * (pw + 6), pad + r * (ph2 + 6), pw, ph2, einzeilig, cwm));
        }
        y0 = pad + reihen * ph2 + (reihen - 1) * 6 + 4; Hm = H - y0 - pad;
      }
    }
    var tabF = 0.26;
    var cwA = Math.min((Wm - 4 * g) / 5, (Hm - infoH - 2 * g) / (4.2 + 3 * tabF));
    var cwB = quer ? Math.min((Wm - 9 * g - 10) / 10, (Hm - infoH - g) / (2.8 + 3 * tabF)) : 0;
    var zwei = cwB > cwA * 1.04;
    var cw = Math.max(30, Math.floor(Math.min(zwei ? cwB : cwA, 124))), ch = cw * 1.4, tab = Math.max(12, Math.round(cw * tabF));
    L.cw = cw; L.ch = ch; L.tab = tab; L.zwei = zwei;
    var fest = (zwei ? 2 : 3) * ch + 3 * tab + infoH, luft = Math.max(0, Hm - fest), teile = zwei ? 1 : 2;
    var zw = Math.min(30, luft / (teile + 1)), oben = y0 + (luft - zw * teile) / 2;
    var b5 = 5 * cw + 4 * g, sx, j;
    if (zwei) {
      var gesamt = 10 * cw + 9 * g + 10;
      sx = x0 + (Wm - gesamt) / 2;
      var bx = sx + (gesamt - b5) / 2;
      L.zieh = { x: bx, y: oben };
      for (j = 0; j < 4; j++) L.bau.push({ x: bx + (j + 1) * (cw + g), y: oben });
    } else {
      sx = x0 + (Wm - b5) / 2;
      L.zieh = { x: sx, y: oben };
      for (j = 0; j < 4; j++) L.bau.push({ x: sx + (j + 1) * (cw + g), y: oben });
    }
    L.info = { x: x0, y: oben + ch + zw * (zwei ? 0.3 : 0.5), w: Wm, h: infoH };
    var ey = L.info.y + infoH + 3 * tab + (zwei ? zw * 0.7 : zw * 0.5) - 2;
    L.v = { x: sx, y: ey };
    for (j = 0; j < 4; j++) L.ab.push({ x: sx + (j + 1) * (cw + g), y: ey });
    if (zwei) handReihe(L, sx + b5 + g + 10, ey, b5, hn, cw, g);
    else handReihe(L, sx, ey + ch + zw, b5, hn, cw, g);
    return L;
  };

  /** Der Tisch. cb = { S(), darf(), zug(wahl, ziel, vonPunkt) → bool, nebel(), hilfe(), info(), klick(wahl), wecken() } */
  T.Tisch = function (el, cb) {
    var flug = h('div', { class: 'sf-flug' }), L = null, wahl = null, tippM = null, drag = null, blasen = {};
    var self = {};
    function finde(ort) { return ort ? el.querySelector('[data-ort="' + ort + '"]') : null; }
    function ortVon(w) { return w.q === 'v' ? 'v-0' : w.q === 'h' ? 'h-0-' + w.i : 'a-0-' + w.i; }
    function karteVon(S, w) { var P = S.sp[0]; return w.q === 'v' ? K.oben(P.vorrat) : w.q === 'h' ? P.hand[w.i] : K.oben(P.ab[w.i]); }
    function chip(n, x, y, gold, klein) {
      var c = h('div', { class: 'sf-zahlchen' + (gold ? ' sf-gold' : '') }, n);
      if (klein) { c.style.minWidth = '20px'; c.style.height = '20px'; c.style.fontSize = '12px'; c.style.padding = '0 4px'; }
      return T.setze(c, x, y);
    }
    function karte(k, p, w, o, ort, extra) {
      var e = T.setze(T.karteEl(k, w, o), p.x, p.y);
      if (ort) e.setAttribute('data-ort', ort);
      if (extra) for (var a in extra) e.setAttribute(a, extra[a]);
      return e;
    }
    function platz(p, w, text, klein, ort, extra) {
      var e = T.setze(T.platzEl(w, text, klein), p.x, p.y);
      if (ort) e.setAttribute('data-ort', ort);
      if (extra) for (var a in extra) e.setAttribute(a, extra[a]);
      return e;
    }
    function gegnerTafel(S, p, G, nebel, kinder) {
      var P = S.sp[p], F = K.GEGNER[P.id] || { emo: '🙂', name: P.id, farbe: '#888' };
      var t = h('div', { class: 'sf-geg' + (S.dran === p && !S.ende ? ' sf-dran' : '') });
      t.style.left = G.x + 'px'; t.style.top = G.y + 'px'; t.style.width = G.w + 'px'; t.style.height = G.h + 'px';
      var handN = P.hand.filter(function (k) { return k != null; }).length;
      var kopf = h('div', { class: 'sf-geg-kopf' + (G.einzeilig ? ' sf-zwei' : '') },
        h('span', { class: 'sf-ava', 'data-ort': 'g-' + p, style: { '--gf': F.farbe } }, F.emo), h('span', { class: 'sf-gname', title: F.name }, !G.einzeilig && G.w < 200 ? F.name.split(' ').pop() : F.name),
        h('span', { class: 'sf-ginfo', title: handN + ' cartas en la mano' }, G.einzeilig ? 'Reserva ' + P.vorrat.length + ' · ✋' + handN : '✋' + handN));
      kopf.style.width = G.kopf.w + 'px';
      t.appendChild(kopf);
      kinder.push(t);
      var v = K.oben(P.vorrat);
      if (v == null) kinder.push(platz(G.v, G.cw, '✓', null, 'v-' + p));
      else if (nebel) kinder.push(karte(null, G.v, G.cw, { rueck: true }, 'v-' + p));
      else kinder.push(karte(v, G.v, G.cw, { mini: true }, 'v-' + p));
      if (P.vorrat.length) kinder.push(chip(P.vorrat.length, G.v.x + G.cw - 12, G.v.y - 8, true, true));
      for (var j = 0; j < 4; j++) {
        var A = P.ab[j];
        if (A.length) {
          kinder.push(karte(K.oben(A), G.ab[j], G.cw, { mini: true }, 'a-' + p + '-' + j));
          if (A.length > 1) kinder.push(chip(A.length, G.ab[j].x + G.cw - 12, G.ab[j].y - 8, false, true));
        } else kinder.push(platz(G.ab[j], G.cw, '', null, 'a-' + p + '-' + j));
      }
    }
    self.layout = function () {
      var S = cb.S(); if (!S) return;
      var r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
      var quer = r.width >= r.height * 1.15 && r.width >= 560;
      L = T.rechneTisch(r.width, r.height, S.sp.length - 1, S.sp[0].hand.length, quer);
      self.zeichne();
    };
    self.L = function () { return L; };
    self.zeichne = function () {
      var S = cb.S(); if (!L || !S) return;
      var kinder = [], P = S.sp[0], meinZug = S.dran === 0 && !S.ende, nebel = cb.nebel(), j, k;
      for (var p = 1; p < S.sp.length; p++) gegnerTafel(S, p, L.gegner[p - 1], nebel, kinder);
      // Nachziehstapel
      if (S.stapel.length) { kinder.push(karte(null, L.zieh, L.cw, { rueck: true }, 'zieh')); kinder.push(chip(S.stapel.length, L.zieh.x + L.cw - 16, L.zieh.y - 9)); }
      else kinder.push(platz(L.zieh, L.cw, '', null, 'zieh'));
      // Türme
      for (j = 0; j < 4; j++) {
        var b = S.bau[j];
        if (b.length) {
          k = b[b.length - 1];
          kinder.push(karte(k, L.bau[j], L.cw, { als: k === 0 ? K.wertAuf(S, b.length - 1) : null }, 'bau-' + j, { 'data-z': 'b', 'data-j': j }));
        } else kinder.push(platz(L.bau[j], L.cw, K.braucht(S, j), 'Inicio', 'bau-' + j, { 'data-z': 'b', 'data-j': j }));
      }
      // dein Vorrat
      var v = K.oben(P.vorrat);
      if (v != null) {
        var ring = h('div', { class: 'sf-vorrat-ring' });
        ring.style.left = (L.v.x - 3) + 'px'; ring.style.top = (L.v.y - 3) + 'px'; ring.style.width = (L.cw + 6) + 'px'; ring.style.height = (L.ch + 6) + 'px';
        ring.style.borderRadius = Math.round(L.cw * 0.14) + 'px';
        kinder.push(ring);
        kinder.push(karte(v, L.v, L.cw, null, 'v-0', meinZug ? { class: 'sf-karte sf-greif ' + (v === 0 ? 'sf-stern' : 'sf-g' + T.gruppe(v)), 'data-q': 'v', 'data-i': 0 } : null));
        kinder.push(chip(P.vorrat.length, L.v.x + L.cw - 16, L.v.y - 9, true));
      } else kinder.push(platz(L.v, L.cw, '✓', '¡vacía!', 'v-0'));
      var schild = h('div', { class: 'sf-schild' }, 'Reserva');
      schild.style.left = L.v.x + 'px'; schild.style.width = L.cw + 'px'; schild.style.top = (L.v.y - 3 * L.tab + 2) + 'px';
      kinder.push(schild);
      // deine Ablagen (als Fächer nach oben: die oberste Karte liegt vorn)
      for (j = 0; j < 4; j++) {
        var A = P.ab[j];
        if (!A.length) { kinder.push(platz(L.ab[j], L.cw, '', 'Descarte', 'a-0-' + j, { 'data-z': 'a', 'data-j': j })); continue; }
        var zeig = Math.min(4, A.length);
        if (A.length > 4) kinder.push(chip('+' + (A.length - 4), L.ab[j].x - 6, L.ab[j].y - 3 * L.tab - 10, false, true));
        for (var x = A.length - zeig; x < A.length; x++) {
          var tief = A.length - 1 - x, istOben = tief === 0;
          kinder.push(karte(A[x], { x: L.ab[j].x, y: L.ab[j].y - tief * L.tab }, L.cw, null, istOben ? 'a-0-' + j : null,
            istOben ? Object.assign({ 'data-z': 'a', 'data-j': j }, meinZug && A[x] != null ? { class: 'sf-karte sf-greif ' + (A[x] === 0 ? 'sf-stern' : 'sf-g' + T.gruppe(A[x])), 'data-q': 'a', 'data-i': j } : {}) : { 'data-z': 'a', 'data-j': j }));
        }
      }
      // deine Hand
      for (var i = 0; i < P.hand.length && i < L.hand.length; i++) {
        k = P.hand[i]; if (k == null) continue;
        kinder.push(karte(k, L.hand[i], L.cw, null, 'h-0-' + i, meinZug ? { class: 'sf-karte sf-greif ' + (k === 0 ? 'sf-stern' : 'sf-g' + T.gruppe(k)), 'data-q': 'h', 'data-i': i } : null));
      }
      // Infozeile + Fieber
      var inf = h('div', { class: 'sf-info' }, h('div', { class: 'sf-text' }, cb.info()));
      if (S.r.fieber && P.mensch) {
        inf.appendChild(h('div', { class: 'sf-fieber', title: 'Fiebre: juega muchas cartas seguidas – con la barra llena, te regalan una estrella.' }, '🔥',
          h('div', { class: 'sf-balken' }, h('i', { style: { width: Math.min(100, P.fieber) + '%' } }))));
      }
      inf.style.left = L.info.x + 'px'; inf.style.top = L.info.y + 'px'; inf.style.width = L.info.w + 'px'; inf.style.height = L.info.h + 'px';
      kinder.push(inf);
      el.replaceChildren.apply(el, kinder.concat([flug]));
      markiere();
    };
    function markiere() {
      var S = cb.S(); if (!S) return;
      el.querySelectorAll('.sf-wahl,.sf-ziel,.sf-ziel-ab,.sf-tipp').forEach(function (e) { e.classList.remove('sf-wahl', 'sf-ziel', 'sf-ziel-ab', 'sf-tipp'); });
      if (wahl && cb.darf()) {
        var k = karteVon(S, wahl);
        if (k == null) { wahl = null; return; }
        var se = finde(ortVon(wahl)); if (se) se.classList.add('sf-wahl');
        if (cb.hilfe()) K.zielStapel(S, k).forEach(function (j) { var e = finde('bau-' + j); if (e) e.classList.add('sf-ziel'); });
        if (wahl.q === 'h') for (var j = 0; j < 4; j++) { var a = finde('a-0-' + j); if (a) a.classList.add('sf-ziel-ab'); }
      }
      if (tippM) [tippM.a, tippM.b].forEach(function (o) { var e = finde(o); if (e) e.classList.add('sf-tipp'); });
    }
    self.markiere = markiere;
    self.wahl = function (w) { if (arguments.length) { wahl = w; markiere(); } return wahl; };
    self.tipp = function (t) { tippM = t; markiere(); };
    self.ortVon = ortVon;

    // ── Antippen + Ziehen
    function punkt(ev) { var r = el.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
    function zielBei(pt, ohneAb) {
      if (!L) return null;
      var m = Math.max(6, L.g), j;
      for (j = 0; j < 4; j++) { var b = L.bau[j]; if (pt.x > b.x - m && pt.x < b.x + L.cw + m && pt.y > b.y - m && pt.y < b.y + L.ch + m) return { z: 'b', j: j }; }
      if (!ohneAb) for (j = 0; j < 4; j++) { var a = L.ab[j]; if (pt.x > a.x - m && pt.x < a.x + L.cw + m && pt.y > a.y - 3 * L.tab - m && pt.y < a.y + L.ch + m) return { z: 'a', j: j }; }
      return null;
    }
    el.addEventListener('pointerdown', function (ev) {
      if (ev.button > 0) return;
      if (cb.wecken) cb.wecken();
      if (!cb.darf() || !L) return;
      var pt = punkt(ev), z = zielBei(pt), g = ev.target.closest ? ev.target.closest('.sf-greif') : null;
      // Karte gewählt + Ziel angetippt → legen (auf die eigene Ablage nur mit einer Handkarte)
      if (wahl && z && !(z.z === 'a' && wahl.q !== 'h')) {
        var w = wahl; wahl = null; tippM = null;
        if (!cb.zug(w, z)) markiere();
        return;
      }
      if (g) {
        drag = { el: g, q: g.getAttribute('data-q'), i: +g.getAttribute('data-i'), x0: ev.clientX, y0: ev.clientY, id: ev.pointerId, los: false };
        try { el.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ }
        return;
      }
      if (wahl) { wahl = null; markiere(); }
    });
    el.addEventListener('pointermove', function (ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      var dx = ev.clientX - drag.x0, dy = ev.clientY - drag.y0;
      if (!drag.los && dx * dx + dy * dy > 81) {
        drag.los = true; wahl = { q: drag.q, i: drag.i }; tippM = null; markiere();
        drag.el.classList.remove('sf-wahl'); drag.el.classList.add('sf-zieh-drag');
      }
      if (drag.los) drag.el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.06)';
    });
    function loslassen(ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      var d = drag; drag = null;
      if (d.los) {
        var pt = punkt(ev), z = zielBei(pt, d.q !== 'h'), w = { q: d.q, i: d.i };
        wahl = null;
        var r = d.el.getBoundingClientRect(), er = el.getBoundingClientRect();
        if (z && cb.zug(w, z, { x: r.left - er.left, y: r.top - er.top })) return;
        d.el.classList.remove('sf-zieh-drag'); d.el.style.transition = 'transform .2s'; d.el.style.transform = '';
        markiere();
        return;
      }
      wahl = wahl && wahl.q === d.q && wahl.i === d.i ? null : { q: d.q, i: d.i };
      tippM = null;
      if (cb.klick) cb.klick(wahl);
      markiere();
    }
    el.addEventListener('pointerup', loslassen);
    el.addEventListener('pointercancel', function () {
      if (!drag) return;
      drag.el.classList.remove('sf-zieh-drag'); drag.el.style.transform = ''; drag = null; markiere();
    });

    // ── Flüge, Effekte, Sprechblasen
    self.pos = function (ort) {
      if (!L) return { x: 0, y: 0, w: 40 };
      var t = ort.split('-'), p = +t[1];
      if (t[0] === 'zieh') return { x: L.zieh.x, y: L.zieh.y, w: L.cw };
      if (t[0] === 'bau') return { x: L.bau[p].x, y: L.bau[p].y, w: L.cw };
      if (p === 0) {
        if (t[0] === 'v') return { x: L.v.x, y: L.v.y, w: L.cw };
        if (t[0] === 'h') return { x: L.hand[+t[2]].x, y: L.hand[+t[2]].y, w: L.cw };
        if (t[0] === 'a') return { x: L.ab[+t[2]].x, y: L.ab[+t[2]].y, w: L.cw };
      }
      var G = L.gegner[p - 1]; if (!G) return { x: 0, y: 0, w: 40 };
      if (t[0] === 'v') return { x: G.v.x, y: G.v.y, w: G.cw };
      if (t[0] === 'a') return { x: G.ab[+t[2]].x, y: G.ab[+t[2]].y, w: G.cw };
      return { x: G.x + 10, y: G.y + 4, w: G.cw * 0.8 };
    };
    self.mitte = function (ort) { var p = self.pos(ort); return { x: p.x + p.w / 2, y: p.y + p.w * 0.7 }; };
    self.versteck = function (ort, an) { var e = finde(ort); if (e) e.style.visibility = an ? 'hidden' : ''; };
    self.flieg = function (k, von, nach, ms, o) {
      return new Promise(function (fertig) {
        var e = T.karteEl(k, von.w, o);
        e.style.left = von.x + 'px'; e.style.top = von.y + 'px'; e.style.transition = 'none'; e.style.transformOrigin = '0 0'; e.style.zIndex = 30;
        flug.appendChild(e);
        var s = nach.w / von.w;
        e.getBoundingClientRect();
        e.style.transition = 'transform ' + ms + 'ms cubic-bezier(.3,.75,.35,1)';
        e.style.transform = 'translate(' + (nach.x - von.x) + 'px,' + (nach.y - von.y) + 'px) scale(' + s + ')';
        setTimeout(function () { e.remove(); fertig(); }, ms + 20);
      });
    };
    self.ebene = function () { return flug; };
    self.sag = function (p, text) {
      if (!L || !L.gegner[p - 1]) return;
      var G = L.gegner[p - 1];
      if (blasen[p]) blasen[p].remove();
      var b = h('div', { class: 'sf-blase' }, text);
      if (L.quer) { b.style.left = (G.x + G.w + 6) + 'px'; b.style.top = (G.y + 6) + 'px'; }
      else {   // unter die unterste Gegner-Reihe, damit keine andere Tafel verdeckt wird
        var unten = 0; L.gegner.forEach(function (g) { unten = Math.max(unten, g.y + g.h); });
        b.style.left = Math.min(G.x + 8, Math.max(8, L.W - 228)) + 'px'; b.style.top = (unten + 4) + 'px';
      }
      flug.appendChild(b); blasen[p] = b;
      setTimeout(function () { if (blasen[p] === b) { b.remove(); delete blasen[p]; } }, 2600);
    };
    self.wackel = function (ort) {
      var e = finde(ort); if (!e || !e.animate) return;
      e.animate([{ translate: '0 0' }, { translate: '-6px 0' }, { translate: '6px 0' }, { translate: '-4px 0' }, { translate: '0 0' }], { duration: 300 });
    };
    return self;
  };
})();
/* Stapel-Fieber – ein laufendes Spiel: deine Züge, Gegner-Züge mit Flug, Rückgängig, Tipps, Effekte, Ende. */
(function () {
  'use strict';
  var T = window.StapelTeile, K = window.StapelKern, h = T.h;
  var warte = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  T.TEMPO = { gemuetlich: 1.5, normal: 1, flott: 0.55 };
  T.levelTitel = function (lauf) {
    if (lauf.modus !== 'arcade') return '⚔️ Juego libre';
    var A = K.ARTEN[lauf.L.art];
    return 'Nivel ' + lauf.n + ' · ' + A.emo + ' ' + A.name;
  };
  T.gegnerName = function (id) { var G = K.GEGNER[id]; return G ? G.name : id; };
  /** Beschreibung eines Levels in einfachen Worten. */
  T.levelText = function (L) {
    var g = L.gegner.map(T.gegnerName), g1 = g[0] || '';
    var t = {
      duell: 'Vacía tu reserva antes que ' + g1 + '.',
      dreier: 'Dos rivales a la vez: ' + g.join(' y ') + '. Gana quien vacíe antes su reserva.',
      haende: 'Manos llenas: tienes 7 cartas en la mano – ' + g1 + ' tiene a cambio unas cartas más de reserva.',
      sterne: 'Lluvia de estrellas: el doble de ★ estrellas en juego – ¡sirven en cualquier torre!',
      rueck: '¡Al revés! Esta vez las torres van del 12 al 1 – cada torre empieza con el 12.',
      tuerme: 'Carrera de torres: termina ' + (L.ziel.tuerme || 2) + ' torres (tú pones la carta 12) antes de que ' + g1 + ' vacíe su reserva. Vaciar tu reserva también gana, claro.',
      jagd: 'Caza de puntos: consigue ' + T.zahl(L.ziel.punkte || 0) + ' puntos antes de que ' + g1 + ' vacíe su reserva. ¡Combos y torres dan muchos puntos!',
      nebel: 'Duelo en la niebla: la niebla oculta la carta de reserva de ' + g1 + ' – no puedes verla.',
      boss: g1 + ' te reta a un duelo. ' + ((K.GEGNER[L.gegner[0]] || {}).text || '').replace('Jefe: ', 'Atención: ')
    }[L.art] || '';
    return t;
  };

  /** Ein Spiel. A = die App (Speicher, Klang, Seiten), lauf = { modus, n, L, S, … } */
  T.Spiel = function (A, lauf) {
    var S = lauf.S, d = A.d, lebendig = true, busy = false, turbo = 1, rueck = [], verdeckt = [], infoText = '', tisch, seite, titelB, titelS, schnellK, tippK, zurueckK, tippK2, zurueckK2;
    var nebel = !!(lauf.L && lauf.L.nebel);
    function tempo() { return (T.TEMPO[d.einst.tempo] || 1) * turbo; }
    function lebt() { return lebendig && seite.isConnected; }

    // ── Seite bauen
    titelB = h('b', null, T.levelTitel(lauf));
    titelS = h('small', null, '');
    zurueckK = T.knopf('↩', 'Atrás', zuruecknehmen, 'sf-k-dunkel');
    tippK = T.knopf('💡', 'Pista', tipp, 'sf-k-dunkel');
    function schneller() { turbo = 0.3; schnellK.disabled = schnellK2.disabled = true; }
    schnellK = T.knopf('⏩', 'Más rápido', schneller, 'sf-k-dunkel');
    // im Querformat stehen dieselben Knöpfe oben im Kopf (unten ist kein Platz)
    zurueckK2 = T.knopf('↩', 'Atrás', zuruecknehmen, 'sf-k-dunkel sf-k-klein'); zurueckK2.title = 'Atrás: deshacer tu último paso';
    tippK2 = T.knopf('💡', 'Pista', tipp, 'sf-k-dunkel sf-k-klein'); tippK2.title = 'Pista: te muestra una buena jugada';
    var schnellK2 = T.knopf('⏩', 'Más rápido', schneller, 'sf-k-dunkel sf-k-klein'); schnellK2.title = 'Los rivales juegan más rápido';
    var tischEl = h('div', { class: 'sf-tisch' });
    seite = h('div', { class: 'sf-seite sf-spiel' },
      h('div', { class: 'sf-kopf' },
        T.knopf('←', 'Resumen', function () { A.startseite(); }, 'sf-k-dunkel'),
        h('div', { class: 'sf-titel' }, titelB, titelS),
        h('div', { class: 'sf-werk-kopf' }, zurueckK2, tippK2, schnellK2),
        T.knopf('☰', 'Más', mehr, 'sf-k-dunkel')),
      tischEl,
      h('div', { class: 'sf-fuss' }, zurueckK, tippK, schnellK));
    tisch = T.Tisch(tischEl, {
      S: function () { return S; },
      darf: function () { return !busy && S.dran === 0 && !S.ende && lebt(); },
      zug: menschZug,
      nebel: function () { return nebel; },
      hilfe: function () { return d.einst.leuchten; },
      info: function () { return infoText; },
      klick: function (w) { A.klang.klick(); infoText = w ? hinweisWahl(w) : hinweisStandard(); zeichneInfo(); },
      wecken: function () { A.klang.wecken(); }
    });

    function zeichne() {
      tisch.zeichne();
      verdeckt.forEach(function (o) { tisch.versteck(o, true); });
      kopf();
    }
    function zeichneInfo() { var e = seite.querySelector('.sf-info .sf-text'); if (e) e.textContent = infoText; }
    function kopf() {
      var P = S.sp[0], Z = S.ziel, t = T.zahl(P.punkte) + ' puntos';
      if (Z.art === 'punkte') t = T.zahl(P.punkte) + ' / ' + T.zahl(Z.punkte) + ' puntos';
      if (Z.art === 'tuerme') t += ' · 🏰 ' + P.tuerme + '/' + Z.tuerme;
      titelS.textContent = t;
      var mein = S.dran === 0 && !S.ende;
      [zurueckK, zurueckK2].forEach(function (k) { k.disabled = !mein || busy || !rueck.length; });
      [tippK, tippK2].forEach(function (k) { k.disabled = !mein || busy; });
      schnellK.style.display = schnellK2.style.display = mein || S.ende ? 'none' : '';
      tippK.style.display = tippK2.style.display = mein || S.ende ? '' : 'none';
    }
    function sichern() { lauf.S = S; d.lauf = lauf; A.speichereBald(); }

    // ── Hinweise in einfachen Worten
    function karteVon(w) { var P = S.sp[0]; return w.q === 'v' ? K.oben(P.vorrat) : w.q === 'h' ? P.hand[w.i] : K.oben(P.ab[w.i]); }
    function kName(k) { return k === 0 ? 'estrella' : String(k); }
    function hinweisStandard() {
      if (S.ende) return '';
      if (S.dran !== 0) return T.gegnerName(S.sp[S.dran].id) + ' está jugando …';
      if (!moeglich()) return 'Ya no cabe nada – pon una carta de tu mano en uno de tus descartes. Así termina tu turno.';
      return (d.statistik.spiele < 3 ? '¡Te toca! Pon cartas en las torres – y al final una carta de tu mano en un descarte.' : '¡Te toca!');
    }
    function hinweisWahl(w) {
      var k = karteVon(w), z = K.zielStapel(S, k);
      if (z.length) return 'Ahora toca la torre que brilla' + (w.q === 'h' ? ' – o un descarte (eso termina tu turno).' : '.');
      if (w.q === 'h') return 'La ' + kName(k) + ' no cabe ahora en ninguna torre. Puedes ponerla en un descarte – eso termina tu turno.';
      return 'La ' + kName(k) + ' no cabe ahora en ninguna torre.';
    }
    function moeglich() {
      var P = S.sp[0], q = [K.oben(P.vorrat)].concat(P.hand, P.ab.map(K.oben));
      return q.some(function (k) { return k != null && K.zielStapel(S, k).length; });
    }

    // ── Züge ausführen (mit Flug)
    function quelleOrt(p, z) {
      if (z.abwurf) return p === 0 ? 'h-0-' + z.abwurf.i : 'g-' + p;
      if (z.q === 'v') return 'v-' + p;
      if (z.q === 'h') return p === 0 ? 'h-0-' + z.i : 'g-' + p;
      return 'a-' + p + '-' + z.i;
    }
    function zielOrt(p, z) { return z.abwurf ? 'a-' + p + '-' + z.abwurf.j : 'bau-' + z.j; }
    async function fuehreAnimiert(p, z, vonPunkt) {
      if (!z) return null;
      if (z.passen) { K.passen(S); zeichne(); return { passen: true }; }
      var qo = quelleOrt(p, z), zo = zielOrt(p, z), von = tisch.pos(qo);
      if (vonPunkt) von = { x: vonPunkt.x, y: vonPunkt.y, w: tisch.L().cw };
      var verdeckt0 = S.sp[0].hand.slice(), info = K.fuehreAus(S, z);
      if (!info) { zeichne(); return null; }
      // neu gezogene Karten in deiner Hand erst nach dem Flug zeigen
      if (S.dran === 0 && !S.ende) {
        if (z.abwurf && p !== 0) verdeckt = S.neu.map(function (i) { return 'h-0-' + i; });
        else if (p === 0 && info.neu && info.neu.length) verdeckt = info.neu.map(function (i) { return 'h-0-' + i; });
      }
      zeichne();
      tisch.versteck(zo, true);
      var ms = p === 0 ? (vonPunkt ? 120 : 190) : Math.round(360 * tempo());
      await tisch.flieg(info.karte, von, tisch.pos(zo), ms, { rueck: false });
      tisch.versteck(zo, false);
      if (z.abwurf) A.klang.ab(); else effekte(p, info, zo);
      if (p === 0 && info.neu && info.neu.length) {
        if (info.fieber) await warte(250);
        await nachziehFlug(info.neu, verdeckt0);
      }
      return info;
    }
    async function nachziehFlug(idx, vorher) {
      var fl = [];
      idx.forEach(function (i, n) {
        var k = S.sp[0].hand[i], vonStern = vorher && k === 0 && vorher[i] == null && S.stapel.length >= 0 && sternVomFieber(i);
        fl.push(warte(n * 70).then(function () {
          A.klang.zieh(0);
          return tisch.flieg(k, vonStern ? fieberPos() : tisch.pos('zieh'), tisch.pos('h-0-' + i), 260, { rueck: false });
        }).then(function () { verdeckt = verdeckt.filter(function (o) { return o !== 'h-0-' + i; }); tisch.versteck('h-0-' + i, false); }));
      });
      await Promise.all(fl);
      verdeckt = [];
    }
    var fieberSlots = [];
    function sternVomFieber(i) { var x = fieberSlots.indexOf(i); if (x >= 0) { fieberSlots.splice(x, 1); return true; } return false; }
    function fieberPos() { var L = tisch.L(); return { x: L.info.x + L.info.w - 70, y: L.info.y, w: L.cw * 0.6 }; }
    function effekte(p, info, zo) {
      var eb = tisch.ebene(), m = tisch.mitte(zo);
      if (info.q === 'v') A.klang.vorrat(); else A.klang.lege(info.wert, p === 0 ? info.kombo : 1);
      if (p === 0) {
        T.plus(eb, m.x, m.y - 20, '+' + info.punkte);
        if (info.q === 'v') T.funken(eb, m.x, m.y, 12, ['#ffd84a', '#fff3b0', '#ffb347']);
        if ([3, 5, 7, 10, 13, 16, 20].indexOf(info.kombo) >= 0 && !info.turm && !info.fieber) { T.gross(eb, '¡Combo ×' + info.kombo + '!'); A.klang.kombo(info.kombo); }
        if (info.fieber) {
          T.gross(eb, '🔥 ¡FIEBRE! ★ para ti', '#ff2d6f'); A.klang.fieber(); d.statistik.fieber++;
          if (info.neu) info.neu.forEach(function (i) { if (S.sp[0].hand[i] === 0) fieberSlots.push(i); });
          else T.toast(A.wurzel, '★ Tu estrella de fiebre espera – llegará en cuanto haya lugar en tu mano.', null, null, 3000);
          var fb = seite.querySelector('.sf-fieber'); if (fb) fb.classList.add('sf-voll');
        }
      } else if (info.q === 'v' && Math.random() < 0.35) {
        var G = K.GEGNER[S.sp[p].id]; if (G) tisch.sag(p, G.sp.gut[Math.floor(Math.random() * G.sp.gut.length)]);
      }
      if (info.turm) {
        T.blitz(eb, m.x, m.y); T.funken(eb, m.x, m.y, p === 0 ? 26 : 14, null, p === 0 ? 110 : 70); A.klang.turm();
        if (p === 0 && !info.fieber) T.gross(eb, '🏰 ¡Torre lista! +100', '#2f9a5f');
      }
    }

    // ── Dein Zug
    function menschZug(w, z, vonPunkt) {
      if (busy || S.dran !== 0 || S.ende) return false;
      var k = karteVon(w);
      if (k == null) return false;
      if (z.z === 'b') {
        if (!K.passt(S, k, z.j)) {
          A.klang.falsch(); tisch.wackel('bau-' + z.j);
          infoText = 'En esta torre solo cabe un ' + K.braucht(S, z.j) + ' (o una ★ estrella) – tú tienes ' + (k === 0 ? 'una estrella' : 'un ' + k) + '.';
          zeichneInfo();
          return false;
        }
        rueck.push(K.kopie(S));
        los({ q: w.q, i: w.i, j: z.j }, vonPunkt);
        return true;
      }
      if (z.z === 'a') {
        if (w.q !== 'h') { A.klang.falsch(); infoText = 'En tu descarte solo puede ir una carta de tu mano.'; zeichneInfo(); return false; }
        los({ abwurf: { i: w.i, j: z.j } }, vonPunkt);
        return true;
      }
      return false;
    }
    async function los(z, vonPunkt) {
      busy = true; tisch.tipp(null); tisch.wahl(null); kopf();
      await fuehreAnimiert(0, z, vonPunkt);
      busy = false;
      if (!lebt()) return;
      sichern();
      if (S.ende) return ende();
      if (z.abwurf) { rueck = []; turbo = 1; return weiter(); }
      infoText = hinweisStandard();
      zeichne();
    }
    function zuruecknehmen() {
      if (busy || S.dran !== 0 || !rueck.length) return;
      S = rueck.pop(); lauf.S = S;
      verdeckt = []; tisch.tipp(null); tisch.wahl(null);
      infoText = 'Deshecho. ' + hinweisStandard();
      zeichne(); sichern();
    }
    function tipp() {
      if (busy || S.dran !== 0 || S.ende) return;
      var t = K.tipp(S); if (!t) return;
      lauf.tipps = (lauf.tipps || 0) + 1;
      var z = t.zug;
      if (z.passen) { infoText = 'No te quedan cartas – toca «Más» y luego «Terminar turno».'; zeichneInfo(); return; }
      var a = z.abwurf ? 'h-0-' + z.abwurf.i : tisch.ortVon(z), b = z.abwurf ? 'a-0-' + z.abwurf.j : 'bau-' + z.j;
      tisch.wahl(z.abwurf ? { q: 'h', i: z.abwurf.i } : { q: z.q, i: z.i });
      tisch.tipp({ a: a, b: b });
      infoText = {
        vorrat: '💡 Tu carta de reserva cabe – ¡ponla en la torre que brilla!',
        kette: '💡 Pon esta carta en la torre que brilla – así llegas a tu carta de reserva' + (t.laenge > 2 ? ' (faltan ' + (t.laenge - 1) + ' pasos).' : '.'),
        frei: '💡 Puedes deshacerte de esta carta. Mano vacía = ¡5 cartas nuevas!',
        abwurf: '💡 Ahora conviene terminar el turno: pon esta carta en el descarte que brilla.'
      }[t.grund] || '';
      zeichneInfo();
    }

    // ── Gegner
    async function gegnerZuege() {
      busy = true; kopf();
      while (!S.ende && S.dran !== 0 && lebt()) {
        var p = S.dran, n = 0;
        infoText = T.gegnerName(S.sp[p].id) + ' está jugando …';
        zeichne();
        await warte(Math.round(420 * tempo()));
        while (!S.ende && S.dran === p && n++ < 220 && lebt()) {
          var z = K.kiZug(S, S.sp[p].ki);
          var info = await fuehreAnimiert(p, z);
          if (!info) {      // Notfall (sollte nie passieren): erste Handkarte ablegen, damit das Spiel weiterläuft
            var hi = S.sp[p].hand.findIndex(function (k) { return k != null; });
            if (hi >= 0) K.abwerfen(S, hi, 0); else K.passen(S);
            break;
          }
          await warte(Math.round((z.abwurf ? 260 : 300) * tempo()));
        }
        if (lebt()) sichern();
      }
      busy = false; turbo = 1; schnellK.disabled = schnellK2.disabled = false;
      if (!lebt()) return;
      if (S.ende) return ende();
      meinZug();
    }
    async function meinZug() {
      rueck = [];
      if (verdeckt.length) {
        busy = true; zeichne();
        var idx = verdeckt.map(function (o) { return +o.split('-')[2]; });
        await nachziehFlug(idx);
        busy = false;
      }
      if (!lebt()) return;
      A.klang.dran();
      infoText = hinweisStandard();
      zeichne();
    }
    function weiter() {
      if (!lebt()) return;
      if (S.ende) return ende();
      if (S.dran === 0) return meinZug();
      gegnerZuege();
    }

    // ── Ende
    function ende() {
      busy = false;
      var gewonnen = S.sieger === 0, P = S.sp[0], st = d.statistik, sterne = 0, neuFrei = [];
      st.spiele++; if (gewonnen) st.siege++;
      st.tuerme += P.tuerme; st.karten += P.gelegt; st.besteKombo = Math.max(st.besteKombo, P.besteKombo); st.bestePunkte = Math.max(st.bestePunkte, P.punkte);
      st.sterneGelegt += P.sterneGelegt;
      S.sp.slice(1).forEach(function (Q) { var g = st.gegen[Q.id] || (st.gegen[Q.id] = { s: 0, n: 0 }); g.n++; if (gewonnen) g.s++; });
      if (lauf.modus === 'arcade') {
        var ar = d.arcade, n = lauf.n;
        if (gewonnen) {
          sterne = K.sterneFuer(S);
          var vorherBest = ar.best || 0;
          ar.sterne[n] = Math.max(ar.sterne[n] || 0, sterne);
          if (n > vorherBest) ar.best = n;
          ar.jetzt = Math.max(ar.jetzt, n + 1);
          delete ar.versuche[n];
          T.TISCHE.concat(T.RUECKEN).forEach(function (x) { if (x.ab > vorherBest + 1 && x.ab <= ar.best + 1) neuFrei.push(x); });
          if (lauf.L.art === 'boss') st.bosse++;
        } else ar.versuche[n] = Math.min(5, (ar.versuche[n] || 0) + 1);
      }
      var neueAbz = T.neueAbzeichen ? T.neueAbzeichen(A, { lauf: lauf, S: S, gewonnen: gewonnen }) : [];
      d.lauf = null;
      A.speichere();
      zeichne();
      setTimeout(function () { if (lebt()) siegKarte(gewonnen, sterne, neuFrei, neueAbz); }, 650);
      if (A.opts.onNext) try { A.opts.onNext(); } catch (e) { /* egal */ }
    }
    function siegKarte(gewonnen, sterne, neuFrei, neueAbz) {
      var P = S.sp[0], arcade = lauf.modus === 'arcade', gegner = S.sp.slice(1), sieger = S.sieger > 0 ? S.sp[S.sieger] : null;
      var Gs = sieger ? K.GEGNER[sieger.id] : null;
      if (gewonnen) { A.klang.sieg(); T.feuerwerk(A.wurzel, 2800); }
      else A.klang.weh();
      var zeilen = h('div', { class: 'sf-zeilen' },
        h('div', null, h('span', null, '⭐ Puntos'), h('b', null, T.zahl(P.punkte))),
        h('div', null, h('span', null, '🏰 Torres construidas'), h('b', null, P.tuerme)),
        h('div', null, h('span', null, '🔗 Mejor combo'), h('b', null, '×' + P.besteKombo)),
        h('div', null, h('span', null, '🔄 Rondas'), h('b', null, S.runde)),
        gegner.length ? h('div', null, h('span', null, '🃏 Reserva que les queda a los rivales'), h('b', null, gegner.map(function (Q) { return Q.vorrat.length; }).join(' · '))) : null);
      var titel, emo, text = null, knoepfe = [];
      if (gewonnen) {
        emo = arcade && lauf.L.art === 'boss' ? '👑' : '🏆';
        titel = arcade ? 'Nivel ' + lauf.n + ' ¡superado!' : '¡Ganaste!';
        var weh = gegner.map(function (Q) { var G = K.GEGNER[Q.id]; return G ? G.emo + ' „' + G.sp.weh[0] + '“' : null; }).filter(Boolean)[0];
        if (weh) text = h('p', null, weh);
        if (arcade) knoepfe.push(T.knopf('▶', 'Al nivel ' + (lauf.n + 1), function () { A.neuArcade(lauf.n + 1); }, 'sf-k-gold'));
        else knoepfe.push(T.knopf('▶', 'Otra partida', function () { A.neuFrei(lauf.frei); }, 'sf-k-gold'));
      } else {
        emo = '😅';
        titel = sieger ? '¡Por poco! ' + T.gegnerName(sieger.id) + ' ganó esta vez.' : 'Esta vez no alcanzó.';
        if (Gs) text = h('p', null, Gs.emo + ' „' + Gs.sp.sieg[0] + '“');
        if (arcade) {
          var weniger = K.level(lauf.n, 0).vorrat[0] - K.level(lauf.n, d.arcade.versuche[lauf.n] || 0).vorrat[0];
          knoepfe.push(T.knopf('💪', 'Intentar de nuevo', function () { A.neuArcade(lauf.n); }, 'sf-k-gold'));
          text = h('div', null, text, h('p', null, weniger > 0 ? '💪 Ayudita: en el próximo intento tendrás ' + weniger + ' cartas menos en la reserva.' : '💪 No te rindas – ¡la próxima vez la suerte se baraja de nuevo!'));
        } else knoepfe.push(T.knopf('↻', '¡Revancha!', function () { A.neuFrei(lauf.frei); }, 'sf-k-gold'));
      }
      knoepfe.push(T.knopf('←', 'Resumen', function () { A.startseite(); }));
      var box = h('div', { class: 'sf-karte-box sf-sieg' },
        h('div', { class: 'sf-gross-emo' }, emo),
        h('h2', { style: { 'justify-content': 'center' } }, titel),
        gewonnen && arcade ? h('div', { class: 'sf-sterne', 'aria-label': sterne + ' de 3 estrellas' }, [1, 2, 3].map(function (i) { return h('i', { class: i <= sterne ? 'sf-an' : '' }, '★'); })) : null,
        text, zeilen,
        neuFrei.length ? h('p', null, '🎁 Recién desbloqueado: ' + neuFrei.map(function (x) { return x.name; }).join(', ') + ' (en «Mesa y cartas»)') : null,
        neueAbz.length ? h('p', null, '🏅 Nueva medalla: ' + neueAbz.map(function (a) { return a.emo + ' ' + a.name; }).join(', ')) : null,
        h('div', { class: 'sf-reihe' }, knoepfe));
      A.ueber(h('div', { class: 'sf-schleier' }, box));
    }

    // ── Mehr-Menü im Spiel
    function mehr() {
      var mein = S.dran === 0 && !S.ende && !busy;
      A.blatt(h('div', null, h('h2', null, '☰ Más'),
        lauf.L ? h('p', null, K.ARTEN[lauf.L.art].emo + ' ' + T.levelText(lauf.L)) : null,
        T.knopf('📖', 'Reglas de Fiebre del Montón', function () { A.blattZu(); T.zeigeRegeln(A); }),
        T.knopf('⚙', 'Ajustes', function () { A.blattZu(); T.zeigeEinstellungen(A); }),
        T.knopf('🎨', 'Mesa y cartas', function () { A.blattZu(); T.zeigeLook(A); }),
        mein && K.handLeer(S.sp[0]) ? T.knopf('⏭', 'Terminar turno (sin cartas)', function () { A.blattZu(); busy = true; K.passen(S); busy = false; sichern(); weiter(); }) : null,
        T.knopf('🏳️', 'Rendirse', function () {
          A.blattZu();
          var alt = JSON.stringify(lauf);
          d.lauf = null; A.speichere();
          A.startseite();
          A.toast('Partida abandonada.', '↩ Deshacer', function () { d.lauf = JSON.parse(alt); A.speichere(); A.weiterspielen(); });
        }, 'sf-k-rot')));
    }

    // ── Start
    var api = {
      seite: seite,
      layout: function () { tisch.layout(); verdeckt.forEach(function (o) { tisch.versteck(o, true); }); kopf(); },
      stop: function () { lebendig = false; sichern(); },
      lauf: lauf,
      zustand: function () { return S; },                  // für die Testseite
      beschaeftigt: function () { return busy; },
      spiele: function (w, z) { return menschZug(w, z); },
      zurueck: function () { if (tisch.wahl()) { tisch.wahl(null); tisch.tipp(null); infoText = hinweisStandard(); zeichneInfo(); return true; } return false; },
      beginne: function (ansage) {
        A.zeige(seite, 'spiel');
        api.layout();
        infoText = hinweisStandard();
        zeichne();
        if (ansage && lauf.L) zeigeAnsage(); else starte();
      }
    };
    function starte() {
      var G = S.sp[1] && K.GEGNER[S.sp[1].id];
      if (G && S.runde === 1 && S.zuege === 0) setTimeout(function () { if (lebt()) tisch.sag(1, G.sp.start[Math.floor(Math.random() * G.sp.start.length)]); }, 400);
      if (S.dran === 0 && S.neu && S.neu.length && S.runde === 1 && S.zuege === 0) { verdeckt = S.neu.map(function (i) { return 'h-0-' + i; }); zeichne(); }
      weiter();
    }
    function zeigeAnsage() {
      var L = lauf.L, A2 = K.ARTEN[L.art], hilfe = L.hilfe || 0;
      var gegner = L.gegner.map(function (id) { var G = K.GEGNER[id]; return h('div', { class: 'sf-figur', style: { cursor: 'default' } }, h('span', { class: 'sf-ava', style: { '--gf': G.farbe } }, G.emo), h('div', null, h('b', null, G.name), h('small', null, G.text))); });
      var box = h('div', { class: 'sf-karte-box sf-sieg' },
        h('div', { class: 'sf-gross-emo' }, A2.emo),
        h('h2', { style: { 'justify-content': 'center' } }, 'Nivel ' + lauf.n + ': ' + A2.name),
        h('p', null, T.levelText(L)),
        gegner,
        h('p', null, '🃏 Tu reserva: ' + L.vorrat[0] + ' cartas' + (L.vorrat.length > 1 ? ' · Rivales: ' + L.vorrat.slice(1).join(' y ') : '')),
        hilfe ? h('p', null, '💪 Ayudita activada (intento ' + (hilfe + 1) + ').') : null,
        h('div', { class: 'sf-reihe' }, T.knopf('▶', '¡Vamos!', function () { A.ueberZu(); A.klang.wecken(); starte(); }, 'sf-k-gold')));
      A.ueber(h('div', { class: 'sf-schleier' }, box));
    }
    return api;
  };
})();
/* Stapel-Fieber – Startseite, Arcade-Reise, Freies Spiel, Abzeichen, Statistik, Tisch & Karten, Einstellungen, Regeln. */
(function () {
  'use strict';
  var T = window.StapelTeile, K = window.StapelKern, h = T.h;
  var FREI_GEGNER = ['hilde', 'bruno', 'fiete', 'karl', 'erna', 'rudi'];
  var BOSSE = ['gisela', 'krake', 'zack'];

  function figur(id, an, klick, extra) {
    var G = K.GEGNER[id];
    var b = h('button', { type: 'button', class: 'sf-figur' + (an ? ' sf-an' : '') + (extra ? ' ' + extra : '') },
      h('span', { class: 'sf-ava', style: { '--gf': G.farbe } }, G.emo),
      h('div', null, h('b', null, G.name), h('small', null, G.text + ' · ' + { leicht: '★ fácil', mittel: '★★ normal', schwer: '★★★ fuerte', profi: '★★★★ muy fuerte' }[G.ki])),
      h('span', { class: 'sf-haken' }, an ? '✅' : ''));
    if (klick) b.addEventListener('click', klick);
    return b;
  }
  function sterneSumme(d) { var s = 0; for (var n in d.arcade.sterne) s += d.arcade.sterne[n]; return s; }

  // ── Startseite
  T.Startseite = function (A) {
    var d = A.d, ar = d.arcade;
    var logo = h('div', { class: 'sf-logo', 'aria-label': 'Fiebre del Montón' });
    [[7, -26], [8, -13], [0, 0], [9, 13], [10, 26]].forEach(function (x, i) {
      var e = T.karteEl(x[0], 54); e.style.transform = 'translateX(-50%) rotate(' + x[1] + 'deg)'; e.style.zIndex = i === 2 ? 5 : i; logo.appendChild(e);
    });
    logo.appendChild(h('div', { class: 'sf-logo-text' }, 'STAPEL-FIEBER'));
    var kopf = h('div', { class: 'sf-kopfzeile' },
      A.mitStart ? T.knopf('🏠', 'Inicio', function () { if (!A.zumStart() && A.opts.heim) A.opts.heim(); }, 'sf-k-dunkel') : A.opts.heim ? T.knopf('←', 'Todos los juegos', function () { A.opts.heim(); }, 'sf-k-dunkel') : h('span'),
      T.knopf('⚙', 'Ajustes', function () { T.zeigeEinstellungen(A); }, 'sf-k-dunkel'));
    var weiter = null;
    if (d.lauf && d.lauf.S && !d.lauf.S.ende) {
      var Sl = d.lauf.S;
      weiter = h('div', { class: 'sf-karte-box' },
        h('h2', null, '▶ Continuar'),
        h('p', null, T.levelTitel(d.lauf) + ' – reserva: quedan ' + Sl.sp[0].vorrat.length + ' cartas · ' + T.zahl(Sl.sp[0].punkte) + ' puntos'),
        h('div', { class: 'sf-reihe' }, T.knopf('▶', 'Continuar', function () { A.weiterspielen(); }, 'sf-k-gold')));
    }
    var jetzt = ar.jetzt || 1, L = K.level(jetzt, ar.versuche[jetzt] || 0), Ad = K.ARTEN[L.art];
    var arcade = h('div', { class: 'sf-karte-box' },
      h('h2', null, '🕹️ Aventura Arcade'),
      h('p', null, h('b', null, 'Nivel ' + jetzt + ': ' + Ad.emo + ' ' + Ad.name), ' – ' + T.levelText(L)),
      h('p', null, '★ ' + sterneSumme(d) + ' estrellas reunidas · cada nivel es distinto y cada 10 niveles te espera un jefe.'),
      h('div', { class: 'sf-reihe' },
        T.knopf('▶', 'Nivel ' + jetzt + ' – ¡a jugar!', function () { A.neuArcade(jetzt); }, 'sf-k-gold'),
        T.knopf('🗺️', 'Todos los niveles', function () { T.zeigeWeg(A); })));
    // Freies Spiel: Gegner antippen (bis zu 3), Vorrat wählen, los
    var fr = d.frei, liste = h('div');
    function zeichneFiguren() {
      var ids = FREI_GEGNER.concat(BOSSE.filter(function (b) { return d.besiegt[b]; }));
      liste.replaceChildren.apply(liste, ids.map(function (id) {
        var an = fr.gegner.indexOf(id) >= 0;
        return figur(id, an, function () {
          A.klang.klick();
          if (an) { if (fr.gegner.length > 1) fr.gegner.splice(fr.gegner.indexOf(id), 1); else A.toast('Tiene que jugar al menos un rival.'); }
          else { if (fr.gegner.length >= 3) fr.gegner.shift(); fr.gegner.push(id); }
          A.speichere(); zeichneFiguren();
        });
      }));
    }
    zeichneFiguren();
    var chips = h('div', { class: 'sf-chips' });
    function zeichneChips() {
      chips.replaceChildren.apply(chips, [[10, 'Corta'], [20, 'Normal'], [30, 'Larga']].map(function (x) {
        var b = h('button', { type: 'button', class: 'sf-chip' + (fr.vorrat === x[0] ? ' sf-an' : '') }, x[1] + ' · ' + x[0] + ' cartas');
        b.addEventListener('click', function () { fr.vorrat = x[0]; A.speichere(); zeichneChips(); });
        return b;
      }));
    }
    zeichneChips();
    var frei = h('div', { class: 'sf-karte-box' },
      h('h2', null, '⚔️ Juego libre'),
      h('p', null, 'Toca contra quién quieres jugar (hasta 3):'),
      liste,
      h('p', null, '¿Cuántas cartas en la reserva?'), chips,
      h('div', { class: 'sf-reihe' }, T.knopf('▶', '¡Vamos!', function () { A.neuFrei(fr); }, 'sf-k-gold')));
    var abzN = Object.keys(d.abz).length;
    var kacheln = h('div', { class: 'sf-kacheln' },
      kachel('🏅', 'Medallas', abzN + ' de ' + T.ABZEICHEN.length, function () { T.zeigeAbzeichen(A); }),
      kachel('📊', 'Estadísticas', d.statistik.siege + ' victorias', function () { T.zeigeStatistik(A); }),
      kachel('🎨', 'Mesa y cartas', 'Elegir colores', function () { T.zeigeLook(A); }),
      kachel('📖', 'Cómo se juega', 'Las reglas', function () { T.zeigeRegeln(A); }));
    return h('div', { class: 'sf-blatt-seite' }, h('div', { class: 'sf-mitte' }, kopf, logo, weiter, arcade, frei, kacheln));
  };
  function kachel(sym, titel, text, klick) {
    var b = h('button', { type: 'button', class: 'sf-kachel' }, h('span', { class: 'sf-sym' }, sym), h('b', null, titel), h('span', null, text));
    b.addEventListener('click', klick);
    return b;
  }
  function unterseite(A, titel, inhalt) {
    var s = h('div', { class: 'sf-blatt-seite' }, h('div', { class: 'sf-mitte' },
      h('div', { class: 'sf-kopfzeile' }, T.knopf('←', 'Atrás', function () { A.zurueckSeite(); }, 'sf-k-dunkel'), h('span')),
      h('div', { class: 'sf-karte-box' }, h('h2', null, titel), inhalt)));
    A.zeige(s, 'unter');
    return s;
  }

  // ── Arcade-Weg: alle Level
  T.zeigeWeg = function (A) {
    var d = A.d, ar = d.arcade, jetzt = ar.jetzt || 1, bis = Math.max(jetzt + 4, 12), liste = h('div', { class: 'sf-weg' }), ziel = null;
    for (var n = 1; n <= bis; n++) {
      var L = K.level(n, 0), Ad = K.ARTEN[L.art], offen = n <= jetzt, st = ar.sterne[n] || 0;
      var b = h('button', { type: 'button', class: 'sf-stufe' + (n === jetzt ? ' sf-jetzt' : '') + (offen ? '' : ' sf-zu') },
        h('span', { class: 'sf-nr' }, offen ? n : '🔒'),
        h('div', null, h('b', null, Ad.emo + ' ' + Ad.name), h('small', null, L.gegner.length ? L.gegner.map(function (id) { return K.GEGNER[id].emo + ' ' + K.GEGNER[id].name; }).join(' · ') : '')),
        h('span', { class: 'sf-st' }, offen && n < jetzt ? '★★★'.slice(0, st) + '☆☆☆'.slice(0, 3 - st) : ''));
      if (offen) b.addEventListener('click', (function (m) { return function () { A.neuArcade(m); }; })(n));
      else b.addEventListener('click', function () { A.toast('Supera antes los niveles anteriores – entonces se abre este.'); });
      if (n === jetzt) ziel = b;
      liste.appendChild(b);
    }
    var s = unterseite(A, '🗺️ Aventura Arcade', h('div', null, h('p', null, 'Toca un nivel para jugarlo (otra vez). Cada nivel da hasta 3 estrellas.'), liste));
    if (ziel) setTimeout(function () { ziel.scrollIntoView({ block: 'center' }); }, 30);
    return s;
  };

  // ── Abzeichen
  T.ABZEICHEN = [
    { id: 'erster', emo: '🎉', name: 'Primera victoria', text: 'Gana una partida.', ok: function (c) { return c.st.siege >= 1; } },
    { id: 'siege10', emo: '🥉', name: '10 victorias', text: 'Gana 10 partidas.', ok: function (c) { return c.st.siege >= 10; } },
    { id: 'siege50', emo: '🥈', name: '50 victorias', text: 'Gana 50 partidas.', ok: function (c) { return c.st.siege >= 50; } },
    { id: 'siege200', emo: '🥇', name: '200 victorias', text: 'Gana 200 partidas.', ok: function (c) { return c.st.siege >= 200; } },
    { id: 'turm1', emo: '🏰', name: 'Constructor', text: 'Construye tu primera torre hasta el 12.', ok: function (c) { return c.st.tuerme >= 1; } },
    { id: 'turm100', emo: '🏯', name: 'Maestro constructor', text: 'Termina 100 torres.', ok: function (c) { return c.st.tuerme >= 100; } },
    { id: 'kombo5', emo: '🔗', name: 'Combo ×5', text: 'Juega 5 cartas en un turno.', ok: function (c) { return c.st.besteKombo >= 5; } },
    { id: 'kombo10', emo: '⛓️', name: 'Combo ×10', text: 'Juega 10 cartas en un turno.', ok: function (c) { return c.st.besteKombo >= 10; } },
    { id: 'fieber', emo: '🔥', name: '¡Fiebre!', text: 'Llena la barra de fiebre.', ok: function (c) { return c.st.fieber >= 1; } },
    { id: 'punkte', emo: '💯', name: 'Cazapuntos', text: 'Consigue 3.000 puntos en una partida.', ok: function (c) { return c.st.bestePunkte >= 3000; } },
    { id: 'karten', emo: '🃏', name: 'Tiburón de las cartas', text: 'Juega 1.000 cartas en total.', ok: function (c) { return c.st.karten >= 1000; } },
    { id: 'drei', emo: '👥', name: 'Contra tres', text: 'Gana contra 3 rivales a la vez.', ok: function (c) { return c.gewonnen && c.S.sp.length >= 4; } },
    { id: 'ohneStern', emo: '🙅', name: 'Sin estrellas', text: 'Gana sin jugar ninguna estrella.', ok: function (c) { return c.gewonnen && c.S.sp[0].sterneGelegt === 0; } },
    { id: 'ohneTipp', emo: '🧠', name: 'Sin ayuda', text: 'Supera un nivel arcade sin pistas.', ok: function (c) { return c.gewonnen && c.lauf.modus === 'arcade' && !c.lauf.tipps; } },
    { id: 'blitz', emo: '⚡', name: 'Victoria relámpago', text: 'Gana en 10 rondas o menos.', ok: function (c) { return c.gewonnen && c.S.runde <= 10; } },
    { id: 'rueck', emo: '🔃', name: 'Experto al revés', text: 'Supera un nivel al revés.', ok: function (c) { return c.gewonnen && c.S.r.rueck; } },
    { id: 'boss', emo: '👑', name: 'Jefe vencido', text: 'Vence a un jefe.', ok: function (c) { return c.st.bosse >= 1; } },
    { id: 'alleBosse', emo: '🏆', name: 'Todos los jefes', text: 'Vence a la Condesa Camila, al Capitán Kraken y al Mago Merlín.', ok: function (c) { return BOSSE.every(function (b) { return c.d.besiegt[b]; }); } },
    { id: 'level10', emo: '🗺️', name: 'Nivel 10', text: 'Supera el nivel 10 de la Aventura Arcade.', ok: function (c) { return c.d.arcade.best >= 10; } },
    { id: 'level25', emo: '🧭', name: 'Nivel 25', text: 'Supera el nivel 25.', ok: function (c) { return c.d.arcade.best >= 25; } },
    { id: 'level50', emo: '🚀', name: 'Nivel 50', text: 'Supera el nivel 50.', ok: function (c) { return c.d.arcade.best >= 50; } },
    { id: 'level100', emo: '🌟', name: 'Nivel 100', text: 'Supera el nivel 100.', ok: function (c) { return c.d.arcade.best >= 100; } },
    { id: 'sterne', emo: '⭐', name: 'Coleccionista de estrellas', text: 'Consigue las 3 estrellas en 10 niveles.', ok: function (c) { var n = 0; for (var k in c.d.arcade.sterne) if (c.d.arcade.sterne[k] >= 3) n++; return n >= 10; } }
  ];
  /** Nach jedem Spiel: besiegte Gegner merken, neue Abzeichen vergeben (gibt die neuen zurück). */
  T.neueAbzeichen = function (A, c) {
    var d = A.d;
    if (c.gewonnen) c.S.sp.slice(1).forEach(function (Q) { d.besiegt[Q.id] = 1; });
    c.d = d; c.st = d.statistik;
    var neu = [];
    T.ABZEICHEN.forEach(function (a) {
      if (d.abz[a.id]) return;
      var ok = false; try { ok = a.ok(c); } catch (e) { ok = false; }
      if (ok) { d.abz[a.id] = new Date().toISOString().slice(0, 10); neu.push(a); }
    });
    return neu;
  };
  T.zeigeAbzeichen = function (A) {
    var d = A.d;
    unterseite(A, '🏅 Medallas', h('div', null,
      h('p', null, Object.keys(d.abz).length + ' de ' + T.ABZEICHEN.length + ' conseguidas.'),
      h('div', { class: 'sf-abz' }, T.ABZEICHEN.map(function (a) {
        return h('div', { class: d.abz[a.id] ? 'sf-an' : '' }, h('b', null, a.emo), h('strong', null, a.name), h('br'), a.text);
      }))));
  };
  T.zeigeStatistik = function (A) {
    var d = A.d, st = d.statistik;
    var zeilen = [
      ['Partidas', st.spiele], ['Victorias', st.siege], ['% de victorias', st.spiele ? Math.round(st.siege / st.spiele * 100) + ' %' : '–'],
      ['Torres construidas', st.tuerme], ['Cartas jugadas', T.zahl(st.karten)], ['Mejor combo', '×' + st.besteKombo], ['Más puntos', T.zahl(st.bestePunkte)],
      ['Estrellas de fiebre ganadas', st.fieber], ['Arcade: mejor nivel', d.arcade.best || 0], ['Arcade: estrellas', sterneSumme(d)], ['Jefes vencidos', st.bosse]
    ];
    var gegen = Object.keys(st.gegen).filter(function (id) { return K.GEGNER[id]; }).map(function (id) {
      var g = st.gegen[id]; return [K.GEGNER[id].emo + ' contra ' + K.GEGNER[id].name, g.s + ' de ' + g.n + ' ganadas'];
    });
    unterseite(A, '📊 Estadísticas', h('table', { class: 'sf-tabelle' }, zeilen.concat(gegen).map(function (z) { return h('tr', null, h('td', null, z[0]), h('td', null, z[1])); })));
  };

  // ── Tisch & Karten
  T.zeigeLook = function (A) {
    var d = A.d, inhalt = h('div');
    function muster(liste, feld, vorschau) {
      return h('div', { class: 'sf-muster' }, liste.map(function (x) {
        var frei = T.frei(x, d), an = d.look[feld] === x.id;
        var b = h('button', { type: 'button', class: (an ? 'sf-an' : '') + (frei ? '' : ' sf-gesperrt') }, vorschau(x), h('span', null, frei ? x.name : '🔒 desde nivel ' + x.ab));
        b.addEventListener('click', function () {
          if (!frei) { A.toast('Se desbloquea en el nivel ' + x.ab + ' de la Aventura Arcade.'); return; }
          d.look[feld] = x.id; A.speichere(); T.setzeLook(A.wurzel, d); A.klang.klick(); zeichne();
        });
        return b;
      }));
    }
    function zeichne() {
      inhalt.replaceChildren(
        h('p', null, 'Mantel:'),
        muster(T.TISCHE, 'tisch', function (x) { return h('i', { style: { background: x.hg } }); }),
        h('p', { style: { 'margin-top': '16px' } }, 'Dorso de las cartas:'),
        muster(T.RUECKEN, 'rueck', function (x) { return h('i', { style: { background: x.hg, 'box-shadow': 'inset 0 0 0 4px #fff8e8' } }); }));
    }
    zeichne();
    unterseite(A, '🎨 Mesa y cartas', inhalt);
  };

  // ── Einstellungen
  T.zeigeEinstellungen = function (A) {
    var d = A.d, e = d.einst, inhalt = h('div');
    function schalter(feld, titel, text, nachher) {
      var b = h('button', { type: 'button', class: e[feld] ? 'sf-an' : '', 'aria-label': titel, 'aria-pressed': e[feld] ? 'true' : 'false' });
      b.addEventListener('click', function () { e[feld] = !e[feld]; A.speichere(); if (nachher) nachher(); zeichne(); });
      return h('div', { class: 'sf-schalter' }, h('div', null, h('b', null, titel), h('small', null, text)), b);
    }
    function zeichne() {
      var tempo = h('div', { class: 'sf-chips' }, [['gemuetlich', '🐢 Tranquilo'], ['normal', '🚶 Normal'], ['flott', '🐇 Rápido']].map(function (x) {
        var b = h('button', { type: 'button', class: 'sf-chip' + (e.tempo === x[0] ? ' sf-an' : '') }, x[1]);
        b.addEventListener('click', function () { e.tempo = x[0]; A.speichere(); zeichne(); });
        return b;
      }));
      inhalt.replaceChildren(
        h('div', { class: 'sf-schalter' }, h('div', null, h('b', null, '¿A qué velocidad juegan los rivales?'), h('small', null, 'Mientras es su turno, también puedes tocar «⏩ Más rápido».'), tempo)),
        schalter('ton', 'Sonidos', 'Sonidos suaves al jugar, en combos y torres.', function () { A.klang.an = e.ton; }),
        schalter('leuchten', 'Brillo de ayuda', 'Muestra en qué torre cabe la carta elegida.'),
        schalter('fieber', 'Fiebre en juego libre', 'Muchas cartas seguidas llenan la barra 🔥 – llena, te da una estrella. (En la Aventura Arcade siempre activa.)'),
        A.vonVorn ? A.vonVorn.fuelle(h('div', { style: { display: 'grid', gap: '12px', 'margin-top': '18px' } }), function (sym, titel, unter) {
          return h('button', { type: 'button', class: 'sf-k', style: { 'justify-content': 'flex-start', 'text-align': 'left', gap: '12px' } }, h('b', { class: 'sf-sym' }, sym),
            h('span', null, titel, h('small', { style: { display: 'block', 'font-size': '13.5px', 'font-weight': '600', opacity: '.75' } }, unter))); }) : '');
    }
    zeichne();
    unterseite(A, '⚙ Ajustes', inhalt);
  };

  // ── Regeln
  T.zeigeRegeln = function (A) {
    function k(n) { return T.karteEl(n, 34); }
    var regeln = [
      ['🎯', 'El objetivo', 'Vacía tu reserva antes que nadie. Tu reserva es el montón dorado de abajo a la izquierda – solo ves la carta de arriba.'],
      ['🏰', 'Las torres', h('span', { class: 'sf-bunt' }, 'En el centro hay 4 torres. Cada una empieza con el 1, luego 2, 3 … hasta el 12: ', k(1), k(2), k(3), ' Cuando una torre llega al 12, está completa y se retira.')],
      ['✋', 'De dónde salen las cartas', 'En las torres puedes poner: la carta de arriba de tu reserva, cartas de tu mano y la carta de delante de tus 4 descartes.'],
      ['★', 'La estrella', h('span', { class: 'sf-bunt' }, 'La estrella ', k(0), ' cabe en cualquier torre – como el número exacto que haga falta.')],
      ['⏭', 'Terminar turno', 'Cuando ya no cabe nada, pones una carta de tu mano en uno de tus descartes. Luego le toca al siguiente. Al empezar tu turno, tu mano se rellena hasta 5 cartas.'],
      ['🎁', 'Mano vacía', 'Si pones todas las cartas de tu mano en las torres, recibes 5 nuevas al instante – y sigues jugando.'],
      ['👆', 'Cómo se maneja', 'Toca una carta y luego la torre que brilla – o simplemente arrastra la carta. «↩ Atrás» deshace tus pasos, «💡 Pista» te muestra una buena jugada.'],
      ['🔥', 'Montón', 'Si juegas un montón de cartas seguidas, se llena la barra de fiebre. Cuando está llena, te regala una estrella.'],
      ['💡', 'Pequeño truco de experto', 'En un descarte, mejor pon cartas en orden descendente, p. ej. el 9 sobre el 10 – así luego puedes ponerlas seguidas en una torre.']
    ];
    unterseite(A, '📖 Reglas de Fiebre del Montón', h('div', null, regeln.map(function (r) {
      return h('div', { class: 'sf-regel' }, h('b', null, r[0]), h('div', null, h('strong', null, r[1]), h('p', null, r[2])));
    })));
  };
})();
/* Stapel-Fieber – Start: Speicher, Seitenwechsel, Zurück-Taste, Overlays.
   window.StapelSpiel.start(platz, { speicher, heim, onNext }) → { back(), stand(), weiter(), stop() } */
(function () {
  'use strict';
  var T = window.StapelTeile, K = window.StapelKern, h = T.h;

  function leer() {
    return {
      v: 1, lauf: null, kurz: '',
      arcade: { jetzt: 1, best: 0, sterne: {}, versuche: {} },
      frei: { gegner: ['hilde'], vorrat: 20 },
      einst: { tempo: 'normal', ton: true, leuchten: true, fieber: true },
      look: { tisch: 'filz', rueck: 'rot' },
      statistik: { spiele: 0, siege: 0, tuerme: 0, karten: 0, besteKombo: 0, bestePunkte: 0, sterneGelegt: 0, fieber: 0, bosse: 0, gegen: {} },
      abz: {}, besiegt: {}
    };
  }
  function mische(ziel, q) {
    if (!q || typeof q !== 'object') return ziel;
    for (var k in q) {
      if (!(k in ziel)) { ziel[k] = q[k]; continue; }
      var z = ziel[k], v = q[k];
      if (z && typeof z === 'object' && !Array.isArray(z) && v && typeof v === 'object' && !Array.isArray(v) && Object.keys(z).length) mische(z, v);
      else ziel[k] = v;
    }
    return ziel;
  }
  function kurzText(d) {
    if (d.lauf && d.lauf.S && !d.lauf.S.ende) return 'En curso: ' + (d.lauf.modus === 'arcade' ? 'Nivel ' + d.lauf.n : 'Juego libre');
    if (d.arcade.best) return 'Arcade: nivel ' + d.arcade.jetzt + ' · ' + d.statistik.siege + (d.statistik.siege === 1 ? ' victoria' : ' victorias');
    if (d.statistik.spiele) return d.statistik.siege + (d.statistik.siege === 1 ? ' victoria' : ' victorias');
    return '';
  }

  window.StapelSpiel = {
    start: function (platz, opts) {
      opts = opts || {};
      var KEY = opts.speicher || 'spiele-ecke-stapel';
      T.stilEinbauen();
      var d = leer();
      try { mische(d, JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { /* kaputter Stand: frisch anfangen */ }
      if (d.lauf && (!d.lauf.S || !d.lauf.S.sp)) d.lauf = null;
      var wurzel = h('div', { class: 'sf-wurzel' }), hg = h('div', { class: 'sf-hg' });
      wurzel.appendChild(hg);
      platz.replaceChildren(wurzel);
      var A = { wurzel: wurzel, d: d, opts: opts, klang: T.Klang(), ort: '', seite: null, spiel: null, zurueckZu: 'start' };
      T.__app = A;   // für die Testseite (Prüfungen)
      A.klang.an = d.einst.ton;
      T.setzeLook(wurzel, d);
      var bald = null, tot = false;
      A.speichere = function () {
        clearTimeout(bald); bald = null;
        if (tot) return;
        d.kurz = kurzText(d);
        try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* voll: nichts zu machen */ }
      };
      A.speichereBald = function () { if (!bald) bald = setTimeout(A.speichere, 400); };
      A.toast = function (text, knopf, aktion, dauer) { return T.toast(wurzel, text, knopf, aktion, dauer); };
      function overlaysWeg() { wurzel.querySelectorAll('.sf-schleier,.sf-blatt,.sf-blatt-hinter').forEach(function (e) { e.remove(); }); }
      A.zeige = function (el, ort) {
        overlaysWeg();
        if (A.spiel && ort !== 'spiel') { A.spiel.stop(); A.spiel = null; }
        if (A.seite) A.seite.remove();
        A.seite = el; A.ort = ort;
        wurzel.appendChild(el);
        groesse();
      };
      A.startseite = function () { A.zurueckZu = 'start'; A.zeige(T.Startseite(A), 'start'); };
      A.zurueckSeite = function () { if (A.zurueckZu === 'spiel' && d.lauf) A.weiterspielen(); else A.startseite(); };
      A.weiterspielen = function () {
        if (!d.lauf) return A.startseite();
        if (A.spiel) A.spiel.stop();
        A.spiel = T.Spiel(A, d.lauf);
        A.spiel.beginne(false);
      };
      function zurSeite(baue) { return function (App) { App.zurueckZu = App.ort === 'spiel' ? 'spiel' : 'start'; baue.apply(null, arguments); }; }
      ['zeigeRegeln', 'zeigeEinstellungen', 'zeigeLook', 'zeigeAbzeichen', 'zeigeStatistik', 'zeigeWeg'].forEach(function (n) {
        var alt = T[n]; if (alt && !alt.__sf) { T[n] = zurSeite(alt); T[n].__sf = true; }
      });
      function neuerLauf(lauf, ansage) {
        var alt = d.lauf && d.lauf.S && !d.lauf.S.ende && d.lauf.S.zuege > 0 ? JSON.stringify(d.lauf) : null;
        d.lauf = lauf; A.speichere();
        if (A.spiel) A.spiel.stop();
        A.spiel = T.Spiel(A, lauf);
        A.spiel.beginne(ansage);
        if (alt) setTimeout(function () {
          A.toast('Tu partida en curso quedó guardada aparte.', '↩ Recuperar', function () { d.lauf = JSON.parse(alt); A.speichere(); A.weiterspielen(); }, 6000);
        }, 50);
      }
      function zufallsSeed() { return (Math.random() * 4294967296) >>> 0; }
      A.neuArcade = function (n) {
        n = Math.max(1, Math.min(n, d.arcade.jetzt || 1));
        var L = K.level(n, d.arcade.versuche[n] || 0);
        neuerLauf({ modus: 'arcade', n: n, L: L, S: K.starteLevel(L, zufallsSeed(), true), tipps: 0 }, true);
      };
      A.neuFrei = function (cfg) {
        cfg = { gegner: (cfg && cfg.gegner || ['hilde']).slice(0, 3), vorrat: cfg && cfg.vorrat || 20 };
        var spieler = [{ id: 'du', mensch: true }].concat(cfg.gegner.map(function (id) {
          var G = K.GEGNER[id]; return { id: id, ki: G.ki, trick: G.trick || '', hand: G.trick === 'hand6' ? 6 : 5 };
        }));
        var seed = zufallsSeed();
        var S = K.neuesSpiel({ seed: seed, spieler: spieler, vorrat: cfg.vorrat, fieber: d.einst.fieber, start: seed % spieler.length });
        neuerLauf({ modus: 'frei', frei: cfg, S: S, tipps: 0 }, false);
      };
      // Overlays: Blatt von unten (Menü) und Schleier (Ansage, Sieg)
      A.blatt = function (inhalt) {
        A.blattZu();
        var hinter = h('div', { class: 'sf-schleier sf-blatt-hinter', style: { background: 'rgba(0,0,0,.35)' } });
        hinter.addEventListener('click', function (ev) { if (ev.target === hinter) A.blattZu(); });
        var b = h('div', { class: 'sf-blatt', role: 'dialog' }, inhalt, T.knopf('✕', 'Cerrar', A.blattZu, 'sf-k-dunkel'));
        b.lastChild.style.background = '#e9dab4'; b.lastChild.style.color = '#3b2a12';
        hinter.appendChild(b);
        wurzel.appendChild(hinter);
      };
      A.blattZu = function () { wurzel.querySelectorAll('.sf-blatt-hinter').forEach(function (e) { e.remove(); }); };
      A.ueber = function (el) { A.ueberZu(); el.classList.add('sf-ueber'); wurzel.appendChild(el); };
      A.ueberZu = function () { wurzel.querySelectorAll('.sf-ueber').forEach(function (e) { e.remove(); }); };

      function groesse() {
        var r = wurzel.getBoundingClientRect();
        wurzel.classList.toggle('sf-quer', r.width >= r.height * 1.15 && r.width >= 560);
        wurzel.classList.toggle('sf-schmal', r.width < 400);
        wurzel.classList.toggle('sf-breit', r.width >= 1000 && r.height >= 640);
        if (A.spiel && A.ort === 'spiel') A.spiel.layout();
      }
      var ro = window.ResizeObserver ? new ResizeObserver(function () { groesse(); }) : null;
      if (ro) ro.observe(wurzel); else window.addEventListener('resize', groesse);
      function sichtbar() { if (document.hidden) A.speichere(); }
      document.addEventListener('visibilitychange', sichtbar);
      window.addEventListener('pagehide', A.speichere);
      function taste(ev) {
        if (!wurzel.isConnected || ev.key !== 'Escape') return;
        if (api.back()) ev.preventDefault();
      }
      document.addEventListener('keydown', taste);

      var api = {
        zumStart: zumStart,
        back: function () {
          if (startBild) return false;   // Startbildschirm: die Seite darf gehen
          if (wurzel.querySelector('.sf-blatt-hinter')) { A.blattZu(); return true; }
          if (A.ort === 'spiel') {
            if (!wurzel.querySelector('.sf-ueber') && A.spiel && A.spiel.zurueck()) return true;
            if (!zumStart()) A.startseite(); return true;
          }
          if (A.ort === 'unter') { A.zurueckSeite(); return true; }
          return zumStart();
        },
        stand: function () { return d.kurz || kurzText(d); },
        weiter: function () {
          if (A.ort === 'spiel' && d.lauf && !wurzel.querySelector('.sf-ueber')) A.weiterspielen();
          else groesse();
        },
        stop: function () {
          if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); }
          A.speichere();
          if (A.spiel) A.spiel.stop();
          tot = true;
          if (ro) ro.disconnect();
          document.removeEventListener('visibilitychange', sichtbar);
          document.removeEventListener('keydown', taste);
          window.removeEventListener('pagehide', A.speichere);
        }
      };
      // ── Startbildschirm (12.12.2026): gemeinsamer Baukasten im Spieltisch-Look
      var startBild = null;
      var FAECHER_SVG = '<svg viewBox="0 0 150 140" aria-hidden="true"><defs><linearGradient id="sfSternK" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#ffd24a"/><stop offset="1" stop-color="#f0a21b"/></linearGradient></defs><g transform="rotate(-34 75 130)"><rect x="49" y="30" width="52" height="76" rx="8" fill="#fffdf6" stroke="#14241b" stroke-width="2.4"/><rect x="54" y="35" width="42" height="66" rx="5" fill="none" stroke="#2f6fd6" stroke-width="2.2"/><text x="75" y="80" text-anchor="middle" font-family="SpielSchrift,Arial Black,sans-serif" font-size="31" fill="#2f6fd6">3</text><text x="58.5" y="48" font-family="SpielSchrift,Arial Black,sans-serif" font-size="10.5" fill="#2f6fd6">3</text></g><g transform="rotate(-17 75 130)"><rect x="49" y="30" width="52" height="76" rx="8" fill="#fffdf6" stroke="#14241b" stroke-width="2.4"/><rect x="54" y="35" width="42" height="66" rx="5" fill="none" stroke="#2a9a5a" stroke-width="2.2"/><text x="75" y="80" text-anchor="middle" font-family="SpielSchrift,Arial Black,sans-serif" font-size="31" fill="#2a9a5a">7</text><text x="58.5" y="48" font-family="SpielSchrift,Arial Black,sans-serif" font-size="10.5" fill="#2a9a5a">7</text></g><g transform="rotate(17 75 130)"><rect x="49" y="30" width="52" height="76" rx="8" fill="#fffdf6" stroke="#14241b" stroke-width="2.4"/><rect x="54" y="35" width="42" height="66" rx="5" fill="none" stroke="#d8343f" stroke-width="2.2"/><text x="75" y="80" text-anchor="middle" font-family="SpielSchrift,Arial Black,sans-serif" font-size="31" fill="#d8343f">9</text><text x="58.5" y="48" font-family="SpielSchrift,Arial Black,sans-serif" font-size="10.5" fill="#d8343f">9</text></g><g transform="rotate(34 75 130)"><rect x="49" y="30" width="52" height="76" rx="8" fill="#fffdf6" stroke="#14241b" stroke-width="2.4"/><rect x="54" y="35" width="42" height="66" rx="5" fill="none" stroke="#2f6fd6" stroke-width="2.2"/><text x="75" y="80" text-anchor="middle" font-family="SpielSchrift,Arial Black,sans-serif" font-size="31" fill="#2f6fd6">12</text><text x="58.5" y="48" font-family="SpielSchrift,Arial Black,sans-serif" font-size="10.5" fill="#2f6fd6">12</text></g><g transform="translate(0 -6)"><rect x="47" y="30" width="56" height="80" rx="9" fill="url(#sfSternK)" stroke="#14241b" stroke-width="2.6"/><rect x="52" y="35" width="46" height="70" rx="6" fill="none" stroke="#fff6cf" stroke-width="2"/><path d="M75 44l6.2 12.6 13.9 2-10 9.8 2.4 13.8L75 75.7l-12.4 6.5 2.4-13.8-10-9.8 13.9-2z" fill="#fff" stroke="#b06a06" stroke-width="2.2" stroke-linejoin="round"/><circle cx="70.5" cy="63" r="2.3" fill="#14241b"/><circle cx="79.5" cy="63" r="2.3" fill="#14241b"/><path d="M70.5 69q4.5 4 9 0" fill="none" stroke="#14241b" stroke-width="2" stroke-linecap="round"/><circle cx="67" cy="68" r="2" fill="#ff8a7a" opacity=".7"/><circle cx="83" cy="68" r="2" fill="#ff8a7a" opacity=".7"/><text x="75" y="100" text-anchor="middle" font-family="SpielSchrift,Arial Black,sans-serif" font-size="11" fill="#8a4a00">FIEBER</text></g></svg>';
      function zeigeStartbild() {
        if (!window.SpielStartbild || opts.ohneStartbild || startBild) return;
        var ar = d.arcade, jetzt = ar.jetzt || 1, L = K.level(jetzt, ar.versuche[jetzt] || 0), Ad = K.ARTEN[L.art];
        var sterne = 0; for (var n in ar.sterne) sterne += ar.sterne[n];
        var laeuft = d.lauf && d.lauf.S && !d.lauf.S.ende;
        var pillen = [{ sym: '⭐', wert: T.zahl(sterne), titel: 'Estrellas reunidas en la Aventura Arcade' }];
        if (d.statistik.siege) pillen.push({ sym: '🏆', wert: T.zahl(d.statistik.siege), titel: 'Partidas ganadas' });
        startBild = window.SpielStartbild.zeige(wurzel, {
          hintergrund: 'voll', z: 30, klasse: 'sb-stapel', css: START_CSS,
          welt: { a: '#1d7a4f', b: '#0a2a1b', c: '#58c98a', h: '#fff0b8', g: ['#ffe680', '#ffae1b'], l: ['#ffe27a', '#f5b31b', '#a8690a'] },
          titel: 'Fiebre del|Montón'.split('|'), titelGroesse: [56, 66],
          figurHtml: FAECHER_SVG,
          deko: ['♠️', '♥️', '♣️', '♦️'], dekoZahl: 8,
          unter: 'Vacía tu reserva antes que los demás – ¡del 1 al 12!',
          pillen: pillen,
          heim: opts.heim ? function () { A.speichere(); opts.heim(); } : null,
          haupt: laeuft ? { text: 'Continuar', unter: T.levelTitel(d.lauf) + ' · reserva: ' + d.lauf.S.sp[0].vorrat.length + ' cartas', fn: function () { A.weiterspielen(); } }
                        : { text: 'Jugar', unter: 'Arcade · Nivel ' + jetzt + ': ' + Ad.emo + ' ' + Ad.name, fn: function () { A.neuArcade(jetzt); } },
          kacheln: [
            { sym: '🗺️', text: 'Aventura Arcade', unter: 'niveles y jefes', fn: function () { T.zeigeWeg(A); }, farbe: ['#2f6fd6', '#2f6fd6', '#1c4796'], titel: 'Todos los niveles de la Aventura Arcade' },
            { sym: '⚔️', text: 'Juego libre', unter: 'Elige rivales', fn: function () { var b = [].filter.call(wurzel.querySelectorAll('.sf-karte-box h2'), function (x) { return x.textContent.indexOf('⚔') >= 0; })[0];   /* am Zeichen erkennen – klappt in jeder Sprache */ if (b) b.scrollIntoView({ block: 'start' }); }, farbe: ['#d8343f', '#d8343f', '#8f1a24'], titel: 'Juega contra los personajes que elijas' },
            { sym: '🏅', text: 'Medallas', unter: Object.keys(d.abz).length + ' de ' + T.ABZEICHEN.length, fn: function () { T.zeigeAbzeichen(A); }, farbe: ['#2a9a5a', '#2a9a5a', '#17643a'], titel: 'Tus medallas' },
            { sym: '📖', text: 'Cómo se juega', unter: 'las reglas', fn: function () { T.zeigeRegeln(A); }, farbe: ['#b06a06', '#e09a14', '#8a4a00'], titel: 'Cómo se juega Fiebre del Montón' }
          ],
          beimZu: function () { startBild = null; }
        });
      }
      /* 12.12.: Zurück und 🏠 im Spiel führen zum Startbildschirm – dort weiterspielen oder etwas anderes wählen (sein Wunsch) */
      function startDa() { return !!window.SpielStartbild && !(opts && opts.ohneStartbild); }
      function zumStart() {
        if (startBild || !startDa()) return false;
        A.blattZu(); A.ueberZu();
        if (A.ort !== 'start') A.startseite();   /* das Spiel bleibt gespeichert – „Weiterspielen“ holt es zurück */
        A.speichere(); zeigeStartbild(); return !!startBild;
      }
      var START_CSS = '' +
        /* grüner Filz mit Holzrand */
        '.sb-stapel.sb-voll .sb-grund{background:radial-gradient(120% 80% at 50% 38%,#279660 0%,#17683f 48%,#0b3a24 100%);box-shadow:inset 0 0 0 9px #6b3a1c,inset 0 0 0 12px #3d1f0c,inset 0 0 40px 16px rgba(0,0,0,.45)}' +
        '.sb-stapel.sb-voll .sb-grund::after{background:repeating-radial-gradient(circle at 30% 20%,rgba(255,255,255,.025) 0 1px,rgba(0,0,0,0) 1px 3px),repeating-radial-gradient(circle at 70% 80%,rgba(0,0,0,.04) 0 1px,rgba(0,0,0,0) 1px 4px)}' +
        '.sb-stapel .sb-deko i{opacity:.16;filter:grayscale(1) brightness(2)}' +
        /* Titel: weiß wie eine Karte, zweite Zeile golden */
        '.sb-stapel .sb-zl .sb-r{color:#0a2a1b;-webkit-text-stroke-color:#0a2a1b}' +
        /* Knöpfe als Spielkarten */
        '.sb-stapel .sb-kachel{background:#fffdf6;color:var(--k3);box-shadow:inset 0 0 0 2.5px var(--k1),inset 0 0 0 5px #fffdf6,inset 0 0 0 6.5px rgba(0,0,0,.08),0 4px 0 rgba(0,0,0,.25),0 8px 14px rgba(0,0,0,.3);border-radius:12px}' +
        '.sb-stapel .sb-kachel:active{box-shadow:inset 0 0 0 2.5px var(--k1),0 1px 0 rgba(0,0,0,.25)}' +
        '.sb-stapel .sb-kachel::before{content:none}' +
        '.sb-stapel .sb-ks{background:var(--k1);border-radius:50%;box-shadow:inset 0 -3px 0 rgba(0,0,0,.18)}' +
        '.sb-stapel .sb-kt b{color:var(--k3);text-shadow:none}' +
        '.sb-stapel .sb-kt small{color:#5a5040;text-shadow:none;opacity:1}' +
        '.sb-stapel .sb-kachel:nth-child(odd){transform:rotate(-1.2deg)}' +
        '.sb-stapel .sb-kachel:nth-child(even){transform:rotate(1.2deg)}' +
        '.sb-stapel .sb-los{color:#3a2400;text-shadow:0 1px 0 rgba(255,255,255,.5)}' +
        '.sb-stapel .sb-los b svg path{fill:#3a2400}' +
        '.sb-stapel .sb-los small{text-shadow:none}' +
        '.sb-stapel .sb-figur svg{width:160px;height:149px}' +
        '.sb-stapel .sb-maskott{width:160px;height:150px}' +
        '.sb-kurz.sb-stapel .sb-figur svg{width:118px;height:110px}' +
        '.sb-kurz.sb-stapel .sb-maskott{width:118px;height:112px}' +
        '.sb-quer.sb-stapel .sb-figur svg{width:80px;height:75px}' +
        '.sb-quer.sb-stapel .sb-maskott{width:84px;height:78px}';

      A.mitStart = startDa(); A.zumStart = zumStart;
      /* 19.12.: ↺ Spielstand zurücksetzen (gemeinsamer Baustein SpielStand; steht in den Einstellungen) */
      function sterneZahl() { return window.SpielStand.summe(d.arcade.sterne); }
      A.vonVorn = window.SpielStand ? window.SpielStand.fuer({
        platz: platz, opts: opts, key: KEY, welt: { a: '#1d7a4f', b: '#0a2a1b', c: '#58c98a', g: ['#ffe680', '#ffae1b'], l: ['#ffe27a', '#f5b31b', '#a8690a'] },
        behalten: ['einst'], bleibt: 'todos los ajustes',
        kurz: function () { return 'Nivel ' + (d.arcade.jetzt || 1) + ' · ⭐ ' + sterneZahl(); },
        weg: function () { return [['🗺️', 'Tu camino hasta el nivel ' + (d.arcade.jetzt || 1)], ['⭐', 'Estrellas: ' + T.zahl(sterneZahl())], ['🏆', 'Partidas ganadas: ' + T.zahl(d.statistik.siege)], ['🏅', 'Medallas, manteles y dorsos de cartas']]; },
        leer: function () { return (d.arcade.jetzt || 1) <= 1 && !d.statistik.spiele; }
      }) : null;
      A.startseite();
      zeigeStartbild();
      return api;
    }
  };
  var spielStart = window.StapelSpiel.start;
  window.StapelSpiel.start = function (platz, opts) { return (window.SpielStand ? window.SpielStand.huelle(spielStart) : spielStart)(platz, opts); };
})();
