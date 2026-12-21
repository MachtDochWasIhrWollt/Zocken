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
  var SCHL = 99; // 14.12.: Schlüssel-Münze – liegt immer allein obenauf und öffnet die Tresor-Schale
  var TOPF = 15; // so viele eingeschmolzene Münzen füllen den Regenbogen – dann rollt eine Regenbogen-Münze geschenkt herein
  // 14.12. (sein Befund: „bei Level 123 schnell die Lust weg, weil nix Neues mehr kommt“ – und es soll bis 999.999 gehen):
  // je 20 Level eine Welt mit eigenem Aussehen, das 20. Level jeder Welt ist ein Endgegner.
  var WELT_LEN = 20;
  var MAX_LV = 999999;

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
  // 14.12. nachts: Glueckskaefer – in etwa jedem dritten Level ab 328 landet er nach 2-5 Verschmelzungen (nicht im Knobel-Level)
  // 14.12. nachts: Reise-Motto - ab der 2. Reise (Level 641 ...) hat jede Reise (32 Welten = 640 Level) ein eigenes Motto:
  //  bestimmte Besonderheiten oder Level-Arten kommen dort viel oefter. 7 Mottos x 4 Tageszeiten x 2 Endgegner-Familien
  //  = 28 verschiedene Reisen, bevor sich etwas genau wiederholt.
  var MOTTO = [
    { id: 'glueck', sym: '🍀', name: 'Glücks-Reise', txt: 'Glücksschalen, Sonnenblumen, Glückswürfel, Sternschnuppen und Glückskäfer kommen viel öfter.', lieb: ['gluck', 'blume', 'wuerfel', 'schnuppe'], kaefer: 0.6 },
    { id: 'regenbogen', sym: '🌈', name: 'Regenbogen-Reise', txt: 'Doppelt so viele Regenbogen-Münzen – und öfter Geschenke.', lieb: ['gs'], rb: 2 },
    { id: 'back', sym: '🔥', name: 'Back-Reise', txt: 'Backöfen und Honigtöpfe kommen viel öfter.', lieb: ['ofen', 'honig'] },
    { id: 'herz', sym: '💞', name: 'Herz-Reise', txt: 'Herz-Schalen und Seifenblasen kommen viel öfter.', lieb: ['herz', 'blase'] },
    { id: 'knobel', sym: '🧩', name: 'Knobel-Reise', txt: 'Mehr Knobel-Level und Sortier-Level – und öfter eine Kristallkugel.', auf: ['knobel', 'sortier'], lieb: ['orakel'] },
    { id: 'spar', sym: '🐷', name: 'Spar-Reise', txt: 'Mehr Sparschwein- und Liefer-Level – und öfter ein Tresor.', auf: ['sparen', 'liefern'], lieb: ['tresor'] },
    { id: 'zauber', sym: '🎩', name: 'Zauber-Reise', txt: 'Zauberhüte, Zauberstäbe, Zaubertränke, Zauberspiegel, Chamäleons, Raketen und Wunschbrunnen kommen viel öfter.', lieb: ['hut', 'stab', 'trank', 'spiegel', 'cham', 'rakete', 'brunnen'], kaefer: 0.45 },
    // 14.12. nachts: sechs Mottos mehr – zusammen mit 4 Tier-Familien und 4 Tageszeiten gleicht so bald keine Reise der anderen
    { id: 'kristall', sym: '💎', name: 'Kristall-Reise', txt: 'Mehr Kristall-Level und Auftrags-Level.', auf: ['kristall', 'auftrag'] },
    { id: 'winter', sym: '❄️', name: 'Winter-Reise', txt: 'Eis-Schalen, Zauberspiegel und Geschenke kommen viel öfter.', lieb: ['eis', 'spiegel', 'gs'] },
    { id: 'tier', sym: '🐣', name: 'Tier-Reise', txt: 'Mehr Küken-Rettungen – und Glückskäfer, Magnete, Schmetterlinge und Brieftauben kommen öfter.', auf: ['rettung'], lieb: ['magnet', 'falter', 'taube'], kaefer: 0.5 },
    { id: 'schatz', sym: '🗝️', name: 'Schatz-Reise', txt: 'Tresore und Felsbrocken kommen öfter – und die drei Truhen alle 25 statt alle 50 Level.', lieb: ['tresor', 'fels'], truhen: 25 },
    { id: 'kreisel', sym: '🔄', name: 'Kreisel-Reise', txt: 'Wende-Schalen, Spieluhren, Kurbeln, Tauschwaagen, Wunschbrunnen und Zahl-Schalen kommen viel öfter.', lieb: ['wende', 'spieluhr', 'kurbel', 'waage', 'brunnen', 'nur'] },
    { id: 'fleiss', sym: '✨', name: 'Fleiß-Reise', txt: 'Mehr Fleiß-Level und Bestell-Körbe.', auf: ['fleiss', 'liefern'] }
  ];
  function reiseMotto(lv) { var r = Math.floor(weltNr(lv) / THEMEN.length); return r ? MOTTO[(r - 1) % MOTTO.length] : null; }
  function kaeferAb(lv, A) {
    if (lv < NEU.kaefer || A === 'knobel') return 0;
    if (lv === NEU.kaefer) return 2;
    var mo = reiseMotto(lv);
    return lvZufall(lv, 31) < (mo && mo.kaefer ? mo.kaefer : 0.33) ? 2 + Math.floor(lvZufall(lv, 32) * 4) : 0;
  }
  function lvZufall(lv, k) { var Z = { rs: (lv * 7919 + k * 104729) | 0 }; zufall(Z); return zufall(Z); }

  function wert(c) { return c < 0 ? -c : c; }
  function schmilzt(c, lo) { return c !== RB && c !== SCHL && wert(c) < lo; }
  // Schale noch zu? (Schloss, Eis, Geschenk, Felsbrocken oder Tresor)
  function dicht(G, t) { return !!(G.sp[t] || G.eis[t] || (G.fe && G.fe[t]) || (G.ts && G.ts[t])); }
  function schwein(G, t) { return !!(G.ps && G.ps[t]); }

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

  // 14.12.: Welten, Endgegner und Aufgaben
  function weltNr(lv) { return Math.floor((Math.max(1, lv) - 1) / WELT_LEN); }     // 0 = erste Welt
  function istBoss(lv) { return lv >= WELT_LEN && lv % WELT_LEN === 0; }
  // Was ist zu tun?  'muenze' = Ziel-Münze bauen · 'kristall' = Kristalle einsammeln · 'boss' = Endgegner besiegen
  //  14.12. abends: 'fleiss' = so oft verschmelzen (ab 108) · 'sparen' = Sparschwein mehrmals voll machen (ab 128)
  function aufgabe(lv) {
    if (istBoss(lv)) return 'boss';
    if (lv === NEU.kristall) return 'kristall';
    if (lv === NEU.fleiss) return 'fleiss';
    if (lv === NEU.sparen) return 'sparen';
    if (lv === NEU.liefern) return 'liefern';
    if (lv === NEU.auftrag) return 'auftrag';
    if (lv === NEU.rettung) return 'rettung';
    if (lv === NEU.knobel) return 'knobel';
    if (lv === NEU.sortier) return 'sortier';
    if (lv === NEU.gluck || lv === NEU.blase || lv === NEU.hut || lv === NEU.rakete || lv === NEU.honig || lv === NEU.magnet || lv === NEU.brunnen || lv === NEU.ofen || lv === NEU.herz || lv === NEU.wende || lv === NEU.spiegel || lv === NEU.blume || lv === NEU.spieluhr || lv === NEU.orakel || lv === NEU.falter || lv === NEU.kurbel || lv === NEU.wuerfel || lv === NEU.cham || lv === NEU.stab || lv === NEU.waage || lv === NEU.taube || lv === NEU.schnuppe || lv === NEU.trank) return 'muenze';   // das Neue soll man in Ruhe kennenlernen
    if (lv > NEU.kristall && lv % 10 !== 0) {
      var z = lvZufall(lv, 9), mo = reiseMotto(lv);
      if (mo && mo.auf && lvZufall(lv, 23) < 0.3) { var ma = mo.auf[Math.floor(lvZufall(lv, 24) * mo.auf.length)]; if (lv > NEU[ma]) return ma; }   // Reise-Motto
      if (lv <= NEU.fleiss) return z < 0.3 ? 'kristall' : 'muenze';   // bis hierhin genau wie vorher
      if (z < 0.22) return 'kristall';
      if (z < 0.34) return 'fleiss';
      if (lv > NEU.sparen && z < 0.44) return 'sparen';
      if (lv > NEU.liefern && z < 0.53) return 'liefern';
      if (lv > NEU.auftrag && z < 0.61) return 'auftrag';
      if (lv > NEU.rettung && z < 0.69) return 'rettung';
      if (lv > NEU.knobel && z < 0.75) return 'knobel';
      if (lv > NEU.sortier && z < 0.80) return 'sortier';
    }
    return 'muenze';
  }
  // 14.12. nachts: Liefer-Level – so viele volle Bestell-Körbe
  function korbZiel(lv) { return lv < NEU.liefern + 20 ? 2 : 3; }
  // 14.12. nachts: Auftrags-Level - so oft eine Muenze ab Ziel minus 1 bauen
  function auftragZiel(lv) { return lv < NEU.auftrag + 20 ? 4 : 5; }
  // 14.12. nachts: Kueken-Rettung - so viele Kueken befreien (ihre Schale ganz leer machen)
  function kuekenZiel(lv) { return lv === NEU.rettung ? 3 : lv < NEU.rettung + 60 ? 5 : 6 + Math.min(1, Math.floor(weltNr(lv) / 40)); }
  // 14.12. nachts: Sortier-Level - so viele Schalen muessen gleichzeitig sortiert sein (je mind. SORT_MIN gleiche Muenzen)
  var SORT_MIN = 6;
  //  (per Rechen-Spieler abgestimmt: ca. 1-2,5 Minuten wie ein normales Level; Gemuetlich bleibt ein entspanntes Level)
  function sortZiel(lv, df) { return lv === NEU.sortier || df === 0 ? 3 : df === 1 ? 5 : 4; }
  function sortiert(G, t) {
    var r = G.r[t];
    return !dicht(G, t) && !schwein(G, t) && !G.ku[t] && r.length >= SORT_MIN && rein(r) > 0;
  }
  function sortiertZahl(G) { var n = 0; for (var t = 0; t < G.r.length; t++) if (sortiert(G, t)) n++; return n; }
  function kristallZiel(lv) { return 4 + Math.min(3, Math.floor(weltNr(lv) / 6)); }
  function fleissZiel(lv) { return 14 + Math.min(10, Math.floor(weltNr(lv) / 3)); }
  function sparZiel(lv) { return 5 + Math.min(3, Math.floor(weltNr(lv) / 8)); }
  // Was die Endgegner tun (alle paar „Neue Münzen“ einmal):
  //  klau  = stibitzt die vordersten Münzen einer Schale     frost = friert eine Schale ein (taut nach 2 Verschmelzungen)
  //  fels  = wirft einen Felsbrocken auf eine Schale (bröckelt nach 2× „Neue Münzen“)
  //  tinte = dreht die Münzen einer gemischten Schale um     muell = wirft 2 kleine Münzen auf eine Schale
  var BOSS_ART = ['klau', 'frost', 'fels', 'tinte', 'muell'];
  var BOSS_HP = [13, 15, 16];
  function bossDaten(lv, df) {
    var w = weltNr(lv), arten = [BOSS_ART[w % 5]];
    if (w >= 5) arten.push(BOSS_ART[(w + 2) % 5]);
    if (w >= THEMEN.length) arten.push('honig');       // ab der 2. Reise kippen sie auch mal Honig in eine Schale   // ab der 6. Welt können die Endgegner zwei Dinge
    if (w >= 2 * THEMEN.length) arten.push('wirbel');   // 14.12. nachts: ab der 3. Reise wirbeln sie auch mal eine Schale herum
    var hp = (BOSS_HP[df] || BOSS_HP[1]) + Math.min(6, Math.floor(w / 4));
    return { arten: arten, hp: hp, takt: df === 0 ? 4 : 3 };
  }

  // Einbauten je Level. Jedes Neue kommt zuerst allein in „seinem“ Level, danach gemischt (fester Zufall je Level).
  //  rb = Anteil Regenbogen-Münzen beim Geben · eis/gs = Eis- bzw. Geschenk-Schalen (nehmen den Platz von Schlössern ein)
  //  nur = Zahl-Schalen (kommen dazu) · verd = Schalen mit verdeckten Münzen · bonus = Bonus-Level (viele Regenbogen + Geschenk)
  //  14.12. neu: schwein = Sparschwein (frisst jede Münze, bei 10 gibt es eine Regenbogen-Münze) · fels = Felsbrocken-Schale
  //  (bröckelt mit jedem „Neue Münzen“) · tresor = Tresor-Schale mit 3 Regenbogen-Münzen, geht mit der Schlüssel-Münze auf
  //  14.12. abends: gluck = Glücksschale (Verschmelzen dort gibt 3 statt 2 Münzen) · blase = Seifenblase über einer Schale
  //  (platzt bei der nächsten Verschmelzung dort und schenkt 2 Regenbogen-Münzen)
  var NEU = { rb: 4, eis: 12, nur: 18, boss: 20, verd: 26, gs: 34, schwein: 42, bonus: 50, kristall: 58, fels: 66, tresor: 78,
    gluck: 98, fleiss: 108, blase: 118, sparen: 128, liefern: 148, hut: 168, rakete: 188, auftrag: 208, honig: 228, magnet: 248, rettung: 268, brunnen: 288, knobel: 308, kaefer: 328, ofen: 348, herz: 388, sortier: 428, wende: 468, truhen: 525, spiegel: 575, blume: 686, spieluhr: 766, orakel: 846, cham: 1126, falter: 1366, kurbel: 1446, waage: 1726, wuerfel: 2006, welten: 2561, stab: 3206, welten2: 3841, taube: 4486, welten3: 5141, schnuppe: 5846, trank: 6566 };
  //  kaefer = Glueckskaefer (landet nach ein paar Verschmelzungen auf einer Schale; antippen = Geschenk)
  //  knobel = Knobel-Level (keine neuen Muenzen: alles liegt schon da, 10 gleiche zusammen sortieren)
  //  brunnen = Wunschbrunnen (3 gleiche Muenzen hinein = 1 Muenze eine Zahl groesser; 3 Wuensche, dann normale Schale)
  //  rettung = Kueken-Rettung (unter den Muenzen in manchen Schalen sitzt ein Kueken - Schale ganz leer machen)
  //  magnet = Magnet-Schale (zieht nach jedem Neue Muenzen passende Muenzen von oben aus anderen Schalen zu sich)
  //  honig = Honigtopf-Schale (klebt: nur hineinlegen; frei nach einer Verschmelzung dort oder nach ein paar Neue Muenzen)
  //  auftrag = Auftrags-Level (so oft eine Muenze mit mindestens dieser Zahl bauen)
  //  rakete = Raketen-Schale (Verschmelzen dort springt 2 Zahlen hoch, danach fliegt die Rakete weg)
  //  herz = Herz-Schalen (zwei Schalen sind Freunde: Verschmelzen in der einen macht die obersten gleichen Muenzen
  //         der anderen eine Zahl groesser - nie die groesste Zahl; Kettenreaktionen moeglich)
  //  wende = Wende-Schale (zaehlt bei jedem Neue Muenzen runter, solange Umdrehen etwas aendert; bei 0 dreht sich der
  //         ganze Stapel um: was unten lag, liegt oben)
  //  waage = Tauschwaage (laedt sich durch Verschmelzungen auf; dann andere Schale antippen + Waage = obere Gruppen tauschen)
  //  trank = Zaubertrank (antippen: alle Muenzen seiner Schale bekommen die Zahl der obersten - nie die groesste Zahl)
  //  schnuppe = Sternschnuppe (antippen: sofort eine Lieferung, alle Muenzen mit der Zahl oben in ihrer Schale)
  //  taube = Brieftaube (Post-Schale: bei jedem 2. Neue Muenzen bringt sie die oberen gleichen Muenzen dorthin, wo sie passen)
  //  stab = Zauberstab (laedt sich durch Verschmelzungen auf; dann Schale antippen + Zauberstab = obere Muenzen eine Zahl groesser)
  //  cham = Chamaeleon (faerbt alle 2-mal Neue Muenzen die obere Gruppe seiner Schale passend zu den anderen um)
  //  wuerfel = Gluecksswuerfel (antippen, wenn bereit: jede Augenzahl bringt etwas Gutes; danach 4-mal Neue Muenzen Pause)
  //  kurbel = Kurbel-Schale (antippen: die unterste Muenze kommt nach oben; 3 Drehs, bei jedem Neue Muenzen einer dazu)
  //  falter = Schmetterling (Puppe zaehlt Verschmelzungen; schluepft er, werden bis zu 8 der kleinsten Muenzen eine Zahl groesser)
  //  orakel = Kristallkugel (zeigt mit durchsichtigen Muenzen, was beim naechsten Neue Muenzen wohin faellt)
  //  spieluhr = Spieluhr (zaehlt bei jedem Neue Muenzen runter, solange ihre Schale unsortiert ist; bei 0 spielt sie
  //         eine Melodie und sortiert die Schale: gleiche Muenzen zusammen, die groesste Gruppe nach oben)
  //  blume = Sonnenblume (jede Verschmelzung, egal wo, giesst sie; bluehte sie, gibt es 2 Regenbogen-Muenzen)
  //  spiegel = Zauberspiegel (zaehlt bei jedem Neue Muenzen runter, solange oben eine normale Muenze liegt und Platz ist;
  //         bei 0 legt er eine Kopie der obersten Muenze dazu - ein Spiegelbild)
  //  ofen = Backofen-Schale (zaehlt bei jedem Neue Muenzen runter, solange etwas zum Backen drin liegt; bei 0 werden die
  //         obersten gleichen Muenzen eine Zahl groesser - nie die groesste Zahl)
  //  14.12. nachts: hut = Zauberhut auf einer Schale (Verschmelzen dort zaubert eine Überraschung)
  var EINBAU_ARTEN = ['eis', 'nur', 'verd', 'gs', 'schwein', 'fels', 'tresor', 'gluck', 'blase', 'hut', 'rakete', 'honig', 'magnet', 'brunnen', 'ofen', 'herz', 'wende', 'spiegel', 'blume', 'spieluhr', 'orakel', 'falter', 'kurbel', 'wuerfel', 'cham', 'stab', 'waage', 'taube', 'schnuppe', 'trank'];
  // 14.12. nachts: Lieblings-Besonderheit jeder Welt – so spielt sich jede Welt ein bisschen anders
  //  (gilt erst, wenn man sie schon kennt; auf der ersten Reise also oft noch nicht, danach immer)
  var WELT_LIEB = { stube: 'gluck', markt: 'schwein', bucht: 'magnet', wueste: 'verd', pyramide: 'tresor', fjord: 'eis', zauberwald: 'hut',
    drachen: 'gs', meer: 'blase', mine: 'fels', schloss: 'tresor', wolken: 'blase', winter: 'eis', suesses: 'ofen', rummel: 'hut',
    dschungel: 'verd', gletscher: 'eis', vulkan: 'fels', palast: 'brunnen', zwerge: 'magnet', leuchtturm: 'nur', fruehling: 'honig', herbst: 'gluck',
    bauernhof: 'schwein', kirschgarten: 'herz', savanne: 'fels', lagune: 'magnet', bibliothek: 'hut', lavendel: 'brunnen', nordlicht: 'eis',
    mondstation: 'rakete', weltall: 'rakete',
    dino: 'fels', ballon: 'blase', stadt: 'tresor', western: 'verd', tempel: 'brunnen', baumhaus: 'falter', wasserfall: 'spiegel', spielzeug: 'spieluhr',
    bambus: 'gluck', muehle: 'wende', oper: 'spieluhr', werkstatt: 'kurbel', alm: 'spiegel', flamingo: 'herz', weihnacht: 'gs', gras: 'falter',
    bienen: 'honig', zirkus: 'hut', obst: 'blume', atelier: 'cham', zelt: 'ofen', glas: 'falter', suedsee: 'blase', pilze: 'stab' };
  function weltLieb(lv) {
    var k = WELT_LIEB[ALLE_THEMEN[themaNr(weltNr(lv))].id];
    return k && lv > NEU[k] ? k : '';
  }
  function einbau(lv) {
    var E = { rb: lv >= NEU.rb ? 0.04 : 0, eis: 0, gs: 0, nur: 0, verd: 0, schwein: 0, fels: 0, tresor: 0, gluck: 0, blase: 0, hut: 0, rakete: 0, honig: 0, magnet: 0, brunnen: 0, ofen: 0, herz: 0, wende: 0, spiegel: 0, blume: 0, spieluhr: 0, orakel: 0, falter: 0, kurbel: 0, wuerfel: 0, cham: 0, stab: 0, waage: 0, taube: 0, schnuppe: 0, trank: 0,
      bonus: (lv >= NEU.bonus && lv % WELT_LEN === WELT_LEN / 2) ? 1 : 0 };
    var erst = '', mo = reiseMotto(lv);
    if (mo && mo.rb && E.rb) E.rb *= mo.rb;   // Regenbogen-Reise
    EINBAU_ARTEN.forEach(function (k) { if (lv === NEU[k]) erst = k; });
    if (erst) E[erst] = 1;
    else if (lv === NEU.boss || lv === NEU.kristall || lv === NEU.fleiss || lv === NEU.sparen || lv === NEU.liefern || lv === NEU.auftrag || lv === NEU.rettung || lv === NEU.knobel || lv === NEU.sortier) { /* das Neue steht allein */ }
    else if (lv > NEU.eis) {
      var art = EINBAU_ARTEN.filter(function (k) { return lv > NEU[k]; }), lieb = weltLieb(lv);
      if (lieb) for (var li = 0; li < 5; li++) art.push(lieb);   // 14.12. nachts: jede Welt hat ihre Lieblings-Besonderheit (kommt dort viel öfter)
      if (mo && mo.lieb) mo.lieb.forEach(function (k) { if (lv > NEU[k]) for (var mi = 0; mi < 4; mi++) art.push(k); });   // Reise-Motto
      var GR ={ eis: 2, gs: 1, nur: 2, verd: 2, schwein: 1, fels: 2, tresor: 1, gluck: 1, blase: 1, hut: 1, rakete: 1, honig: 1, magnet: 1, brunnen: 1, ofen: 1, herz: 1, wende: 1, spiegel: 1, blume: 1, spieluhr: 1, orakel: 1, falter: 1, kurbel: 1, wuerfel: 1, cham: 1, stab: 1, waage: 1, taube: 1, schnuppe: 1, trank: 1 };
      var max = istBoss(lv) ? 1 : lv < 60 ? 1 : lv < 200 ? 2 : 3, n = Math.floor(lvZufall(lv, 1) * (max + 1));
      for (var i = 0; i < n; i++) { var k = art[Math.floor(lvZufall(lv, 2 + i) * art.length)]; if (E[k] < GR[k]) E[k]++; }
    }
    if (E.bonus) { E.rb = 0.18; if (!E.gs) E.gs = 1; }
    if (aufgabe(lv) === 'knobel') for (var ke in E) E[ke] = 0;   // Knobel-Level: ein sauberes Raetsel ohne Besonderheiten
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

  var FELDER = ['r', 'sp', 'eis', 'gs', 'nur', 'fe', 'ts', 'ps', 'pf', 'kr', 'gl', 'bl', 'kb', 'zh', 'rk', 'hn', 'ma', 'ku', 'wb', 'bo', 'hz', 'wd', 'sg', 'bm', 'su', 'kk', 'pu', 'kl', 'wu', 'ch', 'zs', 'tw', 'tb', 'sn', 'tk'];
  // Bestell-Korb: wünscht sich eine Zahl aus der Mitte (die kleinste schmilzt bald ein, die größte ist zu selten)
  function korbWahl(G, alt) {
    var lo = untergrenze(G), hi = G.top, k = [], v;
    for (v = lo + 1; v < hi; v++) if (v !== alt) k.push(v);
    if (!k.length) for (v = lo; v <= hi; v++) if (v !== alt) k.push(v);
    return k.length ? k[Math.floor(zufall(G) * k.length)] : lo;
  }
  function schaleDazu(G, r) { G.r.push(r || []); for (var i = 1; i < FELDER.length; i++) G[FELDER[i]].push(0); return G.r.length - 1; }
  // Kristall in eine offene Schale legen (nicht dahin, wo gerade einer eingesammelt wurde)
  function kristallSetzen(G, ohne) {
    var k = [];
    for (var t = 0; t < G.r.length; t++) if (t !== ohne && !dicht(G, t) && !schwein(G, t) && !G.kr[t] && !G.nur[t]) k.push(t);
    if (!k.length) return -1;
    var t2 = k[Math.floor(zufall(G) * k.length)];
    G.kr[t2] = 1;
    return t2;
  }

  // 14.12. nachts: Knobel-Level – K Sorten zu je 10 Münzen, in Häufchen gemischt auf K Schalen; die übrigen offenen Schalen sind leer.
  //  Jedes Brett wird vorher mit einem kleinen Löser geprüft (sonst neu gemischt), damit es immer lösbar ist.
  function knobelZiel(lv, df) { return lv === NEU.knobel ? (df === 0 ? 2 : 3) : df === 0 ? 3 : df === 1 ? 4 : lv > 700 ? 5 : 4; }
  function knobelMischen(G, v0, K, df) {
    var runs = [], i, j, maxRun = df === 0 ? 4 : df === 1 ? 3 : 2;
    for (i = 0; i < K; i++) { var rest = CAP; while (rest > 0) { var l = Math.min(rest, 1 + Math.floor(zufall(G) * maxRun)); runs.push([v0 + i, l]); rest -= l; } }
    for (i = runs.length - 1; i > 0; i--) { j = Math.floor(zufall(G) * (i + 1)); var tmp = runs[i]; runs[i] = runs[j]; runs[j] = tmp; }
    var r = [], b = 0; for (i = 0; i < K; i++) r.push([]);
    runs.forEach(function (ru) { for (var q = 0; q < ru[1]; q++) { while (r[b].length >= CAP) b++; r[b].push(ru[0]); } });
    return r;
  }
  // Löser (Tiefensuche mit Gedächtnis): schafft man mit diesen Schalen K Verschmelzungen? (gesperrte Schalen zählen nicht mit)
  function knobelLoesbar(r0, K, grenze) {
    var seen = {}, knoten = 0, max = grenze || 12000;
    function rein10(x, v) { if (x.length !== CAP) return false; for (var i = 0; i < CAP; i++) if (x[i] !== v) return false; return true; }
    function dfs(r, n) {
      if (n >= K) return true;
      if (++knoten > max) return false;
      var key = r.map(function (x) { return x.join(','); }).sort().join('|');
      if (seen[key]) return false; seen[key] = 1;
      var zuege = [], a, b;
      for (a = 0; a < r.length; a++) {
        var ra = r[a]; if (!ra.length) continue;
        var v = ra[ra.length - 1], g = 1; while (g < ra.length && ra[ra.length - 1 - g] === v) g++;
        var leerGes = false;
        for (b = 0; b < r.length; b++) {
          if (a === b) continue;
          var rb = r[b], platz = CAP - rb.length; if (platz <= 0) continue;
          if (rb.length && rb[rb.length - 1] !== v) continue;
          if (!rb.length) { if (g === ra.length || leerGes) continue; leerGes = true; }
          var m = Math.min(g, platz), gb = 0; while (gb < rb.length && rb[rb.length - 1 - gb] === v) gb++;
          zuege.push([rb.length + m === CAP && gb === rb.length ? 0 : rb.length ? 1 + (m < g ? 1 : 0) : 3, a, b, m, v]);
        }
      }
      zuege.sort(function (x, y) { return x[0] - y[0]; });
      for (var i = 0; i < zuege.length; i++) {
        var z = zuege[i], r2 = r.map(function (x) { return x.slice(); });
        r2[z[1]].length -= z[3];
        for (var j = 0; j < z[3]; j++) r2[z[2]].push(z[4]);
        var n2 = n;
        if (rein10(r2[z[2]], z[4])) { r2[z[2]] = [z[4] + 1, z[4] + 1]; n2++; }
        if (dfs(r2, n2)) return true;
      }
      return false;
    }
    return dfs(r0.map(function (x) { return x.slice(); }), 0);
  }
  //  frei = leere Schalen dazu (Gemütlich 3, Normal 2, Knifflig 1) – nur wenn der Löser keine Lösung findet, kommt eine dazu
  function knobelBrett(G, R, df) {
    var K = knobelZiel(G.lv, df), v0 = Math.max(1, R.start - K + 1), r = null, frei = df === 0 ? 3 : df === 1 || G.lv === NEU.knobel ? 2 : 1;
    for (; frei <= 5; frei++) {
      var leer = []; for (var i = 0; i < frei; i++) leer.push([]);
      for (var versuch = 0; versuch < 6; versuch++) {
        r = knobelMischen(G, v0, K, df);
        var schonFertig = r.some(function (x) { return x.length === CAP && x.every(function (c) { return c === x[0]; }); });
        if (!schonFertig && knobelLoesbar(r.concat(leer), K)) return { K: K, r: r, frei: frei };
      }
    }
    return { K: K, r: r, frei: frei };
  }
  // Gibt es überhaupt noch einen erlaubten Zug?
  function hatZug(G) {
    for (var a = 0; a < G.r.length; a++) for (var b = 0; b < G.r.length; b++) if (kannZiehen(G, a, b)) return true;
    return false;
  }
  // 14.12. nachts: Ein Kueken versteckt sich unter den Muenzen einer offenen Schale (am liebsten unter einem gemischten Haufen).
  //  zahl = Muenzen-Wuerfel beim Levelstart (dann bekommt eine leere Schale ein paar gemischte Muenzen obendrauf)
  function kuekenSetzen(G, ohne, zahl) {
    var k1 = [], k2 = [], k3 = [], t, r;
    for (t = 0; t < G.r.length; t++) {
      if (t === ohne || dicht(G, t) || schwein(G, t) || G.ku[t] || G.nur[t] || G.hn[t] || G.ma[t] || G.kb[t] || G.gl[t] || G.rk[t] || G.bo[t] || G.wd[t] || G.sg[t] || G.su[t]) continue;
      r = G.r[t];
      if (r.length && r[r.length - 1] === SCHL) continue;
      if (r.length >= 2 && rein(r) < 0) k1.push(t); else if (r.length >= 1 && r.length < CAP - 2) k2.push(t); else if (!r.length) k3.push(t);
    }
    k1.sort(function (a, b) { return G.r[b].length - G.r[a].length; }); if (k1.length > 2) k1.length = Math.ceil(k1.length / 2);   // am liebsten unter einem der groessten Haufen
    var l = zahl ? (k3.length ? k3 : k1.length ? k1 : k2) : (k1.length ? k1 : k2.length ? k2 : k3);
    if (!l.length) return -1;
    t = l[Math.floor(zufall(G) * l.length)];
    if (!G.r[t].length) { // leer: ein kleiner gemischter Haufen deckt das Kueken zu
      var n = (zahl ? (G.df === 2 ? 4 : 5) : 3) + Math.floor(zufall(G) * 3), lo = untergrenze(G), v0 = -1;
      for (var i = 0; i < n; i++) {
        var v = zahl ? zahl() : lo + Math.floor(zufall(G) * Math.max(1, G.top - lo));
        if (i === n - 1 && v === v0) v = v0 > lo ? v0 - 1 : v0 + 1;   // oben nie dieselbe Zahl wie darunter: der Haufen ist gemischt
        G.r[t].push(v); v0 = v;
      }
    }
    G.ku[t] = 1;
    return t;
  }
  function kuekenDa(G) { var n = 0; for (var t = 0; t < G.r.length; t++) if (G.ku[t]) n++; return n; }
  // Ist eine Kueken-Schale leer? Dann huepft es heraus - und wenn noch welche fehlen, versteckt sich ein neues woanders
  function kuekenFrei(G, ev) {
    for (var t = 0; t < G.r.length; t++) {
      if (!G.ku[t] || G.r[t].length) continue;
      G.ku[t] = 0; G.kuN++;
      var nk = (G.kuN + kuekenDa(G) < G.kuZ) ? kuekenSetzen(G, t) : -1;
      ev.push({ typ: 'kueken', t: t, n: G.kuN, neu: nk, liste: nk >= 0 ? G.r[nk].slice() : null });
    }
  }
  function kristalleDa(G) { var n = 0; for (var t = 0; t < G.r.length; t++) if (G.kr[t]) n++; return n; }

  function neu(lv, df, seed) {
    var R = regeln(lv, df), E = einbau(lv), A = aufgabe(lv), i, j;
    var G = { lv: lv, df: df, rs: seed | 0, r: [], sp: [], eis: [], gs: [], nur: [], fe: [], ts: [], ps: [], pf: [], kr: [], gl: [], bl: [], kb: [], zh: [], rk: [], hn: [], ma: [], ku: [], wb: [], bo: [], hz: [], wd: [], sg: [], bm: [], su: [], kk: [], pu: [], kl: [], wu: [], ch: [], zs: [], tw: [], tb: [], sn: [], tk: [], hs: 0,
      top: R.start, st: R.start, zi: R.ziel, auf: A, krN: 0, krZ: 0, boss: null, schl: 0, vsZ: 0, psN: 0, psZ: 0, lfN: 0, lfZ: 0, agV: 0, agN: 0, agZ: 0, kuN: 0, kuZ: 0, soZ: 0,
      ex: 0, tu: 0, zg: 0, gb: 0, vs: 0, won: 0, topf: 0, bonus: E.bonus, kf: -1, kfAb: kaeferAb(lv, A) };
    function schale(sp, eis, gs, nur, r) { var t = schaleDazu(G, r); G.sp[t] = sp; G.eis[t] = eis; G.gs[t] = gs; G.nur[t] = nur; return t; }
    var lo = Math.max(1, R.start - R.W + 1);
    function zahl() { return lo + Math.floor(zufall(G) * (R.start - lo + 1)); }
    var KB = null;   // Knobel-Level: genau so viele Schalen wie nötig (gefüllte + 2-3 leere), keine Schlösser
    if (A === 'knobel') { KB = knobelBrett(G, R, df); R.offen = KB.K + KB.frei; R.schloss = []; }
    // geschlossene Plätze: so viele wie Schlösser (Eis, Geschenk und Fels nehmen deren Platz ein, höchstens 3)
    var zuP = Math.min(3, Math.max(R.schloss.length, E.eis + E.gs + E.fels));
    if (A === 'sparen' || A === 'liefern') E.schwein = 1; // Sparschwein- bzw. Liefer-Aufgabe: Schwein/Korb ist immer da
    // nicht mehr als 12 Schalen zum Start (sonst werden die Münzen am Handy zu klein)
    var sonder = Math.min(E.schwein + E.tresor + E.brunnen, Math.max(A === 'sparen' || A === 'liefern' ? 1 : 0, 12 - R.offen - zuP));
    var nur = Math.max(0, Math.min(E.nur, 12 - R.offen - zuP - sonder));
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
    for (i = 0; i < E.fels && k < zuP; i++, k++) { // Felsbrocken: darunter liegen ein paar Münzen, bröckelt mit jedem „Neue Münzen“
      var inf = [], mf = 2 + Math.floor(zufall(G) * 3);
      for (j = 0; j < mf; j++) inf.push(R.start);
      var tf = schale(0, 0, 0, 0, inf); G.fe[tf] = 3 + Math.floor(zufall(G) * 3);
    }
    for (; k < zuP; k++) schale(R.schloss[Math.min(k, R.schloss.length - 1)] || R.start + 1, 0, 0, 0);
    var so = sonder;
    if (E.schwein && so > 0) { var tp = schale(0, 0, 0, 0); G.ps[tp] = 1; so--; if (A === 'liefern') G.kb[tp] = korbWahl(G, 0); }   // im Liefer-Level ist es ein Bestell-Korb
    if (E.brunnen && so > 0) { var tw = schale(0, 0, 0, 0); G.ps[tw] = 1; G.wb[tw] = 3; so--; }   // Wunschbrunnen: 3 Wuensche
    if (E.tresor && so > 0) { G.ts[schale(0, 0, 0, 0, [RB, RB, RB])] = 1; G.schl = 1 + Math.floor(zufall(G) * 3); so--; }
    // 14.12. abends: Glücksschale und Seifenblase liegen auf normalen offenen Schalen (nicht auf Zahl-Schalen)
    if (E.gluck) G.gl[Math.floor(zufall(G) * R.offen)] = 1;
    if (E.blase) { var tb = Math.floor(zufall(G) * R.offen); if (G.gl[tb]) tb = (tb + 1) % R.offen; G.bl[tb] = 1; }
    if (E.hut) { // Zauberhut: auf einer offenen Schale ohne Kleeblatt und ohne Seifenblase
      var th = Math.floor(zufall(G) * R.offen);
      for (var q = 0; q < R.offen && (G.gl[th] || G.bl[th]); q++) th = (th + 1) % R.offen;
      if (!G.gl[th] && !G.bl[th]) G.zh[th] = 1;
    }
    if (E.rakete) { // Raketen-Schale: auch auf einer freien offenen Schale
      var tr2 = Math.floor(zufall(G) * R.offen);
      for (var q2 = 0; q2 < R.offen && (G.gl[tr2] || G.bl[tr2] || G.zh[tr2]); q2++) tr2 = (tr2 + 1) % R.offen;
      if (!G.gl[tr2] && !G.bl[tr2] && !G.zh[tr2]) G.rk[tr2] = 1;
    }
    if (E.honig) { // Honigtopf: auf einer leeren offenen Schale ohne andere Besonderheit
      var th2 = Math.floor(zufall(G) * R.offen);
      for (var q3 = 0; q3 < R.offen && (G.gl[th2] || G.bl[th2] || G.zh[th2] || G.rk[th2] || G.r[th2].length); q3++) th2 = (th2 + 1) % R.offen;
      if (!G.gl[th2] && !G.bl[th2] && !G.zh[th2] && !G.rk[th2] && !G.r[th2].length) G.hn[th2] = 4 + Math.floor(zufall(G) * 3);
    }
    if (E.magnet) { // Magnet-Schale: auf einer offenen Schale ohne andere Besonderheit (darf schon Muenzen haben)
      var tm = Math.floor(zufall(G) * R.offen);
      for (var q4 = 0; q4 < R.offen && (G.gl[tm] || G.bl[tm] || G.zh[tm] || G.rk[tm] || G.hn[tm]); q4++) tm = (tm + 1) % R.offen;
      if (!G.gl[tm] && !G.bl[tm] && !G.zh[tm] && !G.rk[tm] && !G.hn[tm]) G.ma[tm] = 1;
    }
    if (E.ofen) { // Backofen: auf einer offenen Schale ohne andere Besonderheit (darf schon Muenzen haben)
      var to = Math.floor(zufall(G) * R.offen);
      for (var q5 = 0; q5 < R.offen && (G.gl[to] || G.bl[to] || G.zh[to] || G.rk[to] || G.hn[to] || G.ma[to]); q5++) to = (to + 1) % R.offen;
      if (!G.gl[to] && !G.bl[to] && !G.zh[to] && !G.rk[to] && !G.hn[to] && !G.ma[to]) {
        G.bo[to] = OFEN;
        var vo = Math.max(lo, R.start - 1);   // damit man gleich sieht, wie er backt: ein paar kleinere Münzen liegen schon drin
        if (!G.r[to].length && vo < R.start) { var no = 3 + Math.floor(zufall(G) * 2); for (j = 0; j < no; j++) G.r[to].push(vo); }
      }
    }
    if (E.herz && R.offen >= 3) { // Herz-Schalen: zwei offene Schalen ohne andere Besonderheit werden Freunde
      var hzK = [];
      for (i = 0; i < R.offen; i++) if (!G.gl[i] && !G.bl[i] && !G.zh[i] && !G.rk[i] && !G.hn[i] && !G.ma[i] && !G.bo[i]) hzK.push(i);
      if (hzK.length >= 2) {
        var ha = hzK.splice(Math.floor(zufall(G) * hzK.length), 1)[0], hb = hzK[Math.floor(zufall(G) * hzK.length)];
        G.hz[ha] = hb + 1; G.hz[hb] = ha + 1;
      }
    }
    if (E.wende) { // Wende-Schale: offene Schale ohne andere Besonderheit; ist sie leer, liegen schon zwei Sorten drin
      var wK = [];
      for (i = 0; i < R.offen; i++) if (!G.gl[i] && !G.bl[i] && !G.zh[i] && !G.rk[i] && !G.hn[i] && !G.ma[i] && !G.bo[i] && !G.hz[i] && !G.nur[i]) wK.push(i);
      if (wK.length) {
        var tw = wK[Math.floor(zufall(G) * wK.length)];
        G.wd[tw] = WENDE;
        if (!G.r[tw].length) { // unten eine Gruppe, oben eine andere: man sieht gleich, was das Umdrehen bringt
          var wa = R.start, wb2 = Math.max(lo, R.start - 1); if (wb2 === wa) wb2 = wa + 1;
          for (j = 0; j < 3; j++) G.r[tw].push(wa);
          for (j = 0; j < 2; j++) G.r[tw].push(wb2);
        }
      }
    }
    if (E.spiegel) { // Zauberspiegel: offene Schale ohne andere Besonderheit; ist sie leer, liegen schon ein paar gleiche drin
      var sK = [];
      for (i = 0; i < R.offen; i++) if (!G.gl[i] && !G.bl[i] && !G.zh[i] && !G.rk[i] && !G.hn[i] && !G.ma[i] && !G.bo[i] && !G.hz[i] && !G.wd[i] && !G.nur[i]) sK.push(i);
      if (sK.length) {
        var tsp = sK[Math.floor(zufall(G) * sK.length)];
        G.sg[tsp] = SPIEGEL;
        if (!G.r[tsp].length) for (j = 0; j < 4; j++) G.r[tsp].push(R.start);
      }
    }
    if (E.blume) { // Sonnenblume: offene Schale ohne andere Besonderheit (darf Münzen haben – die Blume stört nicht)
      var bK = [];
      for (i = 0; i < R.offen; i++) if (!G.gl[i] && !G.bl[i] && !G.zh[i] && !G.rk[i] && !G.hn[i] && !G.ma[i] && !G.bo[i] && !G.hz[i] && !G.wd[i] && !G.sg[i] && !G.nur[i]) bK.push(i);
      if (bK.length) G.bm[bK[Math.floor(zufall(G) * bK.length)]] = 1;
    }
    if (E.spieluhr) { // Spieluhr: offene Schale ohne andere Besonderheit; ist sie leer, liegen schon zwei Sorten durcheinander drin
      var uK = [];
      for (i = 0; i < R.offen; i++) if (!G.gl[i] && !G.bl[i] && !G.zh[i] && !G.rk[i] && !G.hn[i] && !G.ma[i] && !G.bo[i] && !G.hz[i] && !G.wd[i] && !G.sg[i] && !G.bm[i] && !G.nur[i]) uK.push(i);
      if (uK.length) {
        var tu = uK[Math.floor(zufall(G) * uK.length)];
        G.su[tu] = SPIELUHR;
        if (!G.r[tu].length) { var ua = R.start, ub = Math.max(lo, R.start - 1); if (ub === ua) ub = ua + 1; for (j = 0; j < 6; j++) G.r[tu].push(j % 2 ? ua : ub); }
      }
    }
    if (E.orakel) { // Kristallkugel: offene Schale ohne andere Besonderheit
      var oK = [];
      for (i = 0; i < R.offen; i++) if (!G.gl[i] && !G.bl[i] && !G.zh[i] && !G.rk[i] && !G.hn[i] && !G.ma[i] && !G.bo[i] && !G.hz[i] && !G.wd[i] && !G.sg[i] && !G.bm[i] && !G.su[i] && !G.nur[i]) oK.push(i);
      if (oK.length) G.kk[oK[Math.floor(zufall(G) * oK.length)]] = 1;
    }
    if (E.falter) { // Schmetterlings-Puppe: offene Schale ohne andere Besonderheit (darf Münzen haben)
      var fK = [];
      for (i = 0; i < R.offen; i++) if (!G.gl[i] && !G.bl[i] && !G.zh[i] && !G.rk[i] && !G.hn[i] && !G.ma[i] && !G.bo[i] && !G.hz[i] && !G.wd[i] && !G.sg[i] && !G.bm[i] && !G.su[i] && !G.kk[i] && !G.nur[i]) fK.push(i);
      if (fK.length) G.pu[fK[Math.floor(zufall(G) * fK.length)]] = 1;
    }
    if (E.kurbel) { // Kurbel-Schale: offene Schale ohne andere Besonderheit; ist sie leer, liegt schon etwas Gemischtes drin
      var kK = [];
      for (i = 0; i < R.offen; i++) if (!G.gl[i] && !G.bl[i] && !G.zh[i] && !G.rk[i] && !G.hn[i] && !G.ma[i] && !G.bo[i] && !G.hz[i] && !G.wd[i] && !G.sg[i] && !G.bm[i] && !G.su[i] && !G.kk[i] && !G.pu[i] && !G.nur[i]) kK.push(i);
      if (kK.length) {
        var tk = kK[Math.floor(zufall(G) * kK.length)];
        G.kl[tk] = 1 + KURBEL;
        if (!G.r[tk].length) { var ka = R.start, kb2 = Math.max(lo, R.start - 1); if (kb2 === ka) kb2 = ka + 1; G.r[tk].push(ka, kb2, kb2, kb2); }
      }
    }
    if (E.wuerfel) { // Glückswürfel: offene Schale ohne andere Besonderheit – gleich zu Beginn bereit
      var wK = [];
      for (i = 0; i < R.offen; i++) if (!G.gl[i] && !G.bl[i] && !G.zh[i] && !G.rk[i] && !G.hn[i] && !G.ma[i] && !G.bo[i] && !G.hz[i] && !G.wd[i] && !G.sg[i] && !G.bm[i] && !G.su[i] && !G.kk[i] && !G.pu[i] && !G.kl[i] && !G.nur[i]) wK.push(i);
      if (wK.length) G.wu[wK[Math.floor(zufall(G) * wK.length)]] = 1;
    }
    if (E.cham) { // Chamäleon: offene Schale ohne andere Besonderheit
      var cK = [];
      for (i = 0; i < R.offen; i++) if (!G.gl[i] && !G.bl[i] && !G.zh[i] && !G.rk[i] && !G.hn[i] && !G.ma[i] && !G.bo[i] && !G.hz[i] && !G.wd[i] && !G.sg[i] && !G.bm[i] && !G.su[i] && !G.kk[i] && !G.pu[i] && !G.kl[i] && !G.wu[i] && !G.nur[i]) cK.push(i);
      if (cK.length) G.ch[cK[Math.floor(zufall(G) * cK.length)]] = 1 + CHAM;
    }
    if (E.stab) { // Zauberstab: offene Schale ohne andere Besonderheit – im ersten Zauberstab-Level gleich bereit
      var zK = [];
      for (i = 0; i < R.offen; i++) if (!G.gl[i] && !G.bl[i] && !G.zh[i] && !G.rk[i] && !G.hn[i] && !G.ma[i] && !G.bo[i] && !G.hz[i] && !G.wd[i] && !G.sg[i] && !G.bm[i] && !G.su[i] && !G.kk[i] && !G.pu[i] && !G.kl[i] && !G.wu[i] && !G.ch[i] && !G.nur[i]) zK.push(i);
      if (zK.length) G.zs[zK[Math.floor(zufall(G) * zK.length)]] = lv === NEU.stab ? 1 : 1 + stabBraucht(df);
    }
    if (E.waage) { // Tauschwaage: offene Schale ohne andere Besonderheit – im ersten Waage-Level gleich bereit
      var twK = [];
      for (i = 0; i < R.offen; i++) if (!G.gl[i] && !G.bl[i] && !G.zh[i] && !G.rk[i] && !G.hn[i] && !G.ma[i] && !G.bo[i] && !G.hz[i] && !G.wd[i] && !G.sg[i] && !G.bm[i] && !G.su[i] && !G.kk[i] && !G.pu[i] && !G.kl[i] && !G.wu[i] && !G.ch[i] && !G.zs[i] && !G.nur[i] && !dicht(G, i) && !schwein(G, i)) twK.push(i);
      if (twK.length) G.tw[twK[Math.floor(zufall(G) * twK.length)]] = lv === NEU.waage ? 1 : 1 + waageBraucht(df);
    }
    if (E.taube) { // Brieftaube: offene Schale ohne andere Besonderheit – das ist die Post-Schale
      var tbK = [];
      for (i = 0; i < R.offen; i++) if (!G.gl[i] && !G.bl[i] && !G.zh[i] && !G.rk[i] && !G.hn[i] && !G.ma[i] && !G.bo[i] && !G.hz[i] && !G.wd[i] && !G.sg[i] && !G.bm[i] && !G.su[i] && !G.kk[i] && !G.pu[i] && !G.kl[i] && !G.wu[i] && !G.ch[i] && !G.zs[i] && !G.tw[i] && !G.ku[i] && !G.nur[i] && !dicht(G, i) && !schwein(G, i)) tbK.push(i);
      if (tbK.length) G.tb[tbK[Math.floor(zufall(G) * tbK.length)]] = TAUBE;
    }
    if (E.schnuppe) { // Sternschnuppe: offene Schale ohne andere Besonderheit – im ersten Sternschnuppen-Level gleich bereit
      var snK = [];
      for (i = 0; i < R.offen; i++) if (!G.gl[i] && !G.bl[i] && !G.zh[i] && !G.rk[i] && !G.hn[i] && !G.ma[i] && !G.bo[i] && !G.hz[i] && !G.wd[i] && !G.sg[i] && !G.bm[i] && !G.su[i] && !G.kk[i] && !G.pu[i] && !G.kl[i] && !G.wu[i] && !G.ch[i] && !G.zs[i] && !G.tw[i] && !G.tb[i] && !G.ku[i] && !G.nur[i] && !dicht(G, i) && !schwein(G, i)) snK.push(i);
      if (snK.length) G.sn[snK[Math.floor(zufall(G) * snK.length)]] = lv === NEU.schnuppe ? 1 : 3;
    }
    if (E.trank) { // 15.12. nachts: Zaubertrank – offene Schale ohne andere Besonderheit, im ersten Trank-Level gleich bereit
      var tkK = [];
      for (i = 0; i < R.offen; i++) if (!G.gl[i] && !G.bl[i] && !G.zh[i] && !G.rk[i] && !G.hn[i] && !G.ma[i] && !G.bo[i] && !G.hz[i] && !G.wd[i] && !G.sg[i] && !G.bm[i] && !G.su[i] && !G.kk[i] && !G.pu[i] && !G.kl[i] && !G.wu[i] && !G.ch[i] && !G.zs[i] && !G.tw[i] && !G.tb[i] && !G.sn[i] && !G.ku[i] && !G.nur[i] && !dicht(G, i) && !schwein(G, i)) tkK.push(i);
      if (tkK.length) G.tk[tkK[Math.floor(zufall(G) * tkK.length)]] = lv === NEU.trank ? 1 : 3;
    }
    if (A === 'kristall') { G.krZ = kristallZiel(lv); for (i = 0; i < Math.min(2, G.krZ); i++) kristallSetzen(G, -1); }
    if (A === 'fleiss') G.vsZ = fleissZiel(lv);
    if (A === 'sortier') G.soZ = Math.min(sortZiel(lv, df), Math.max(2, R.offen - 1));
    if (A === 'sparen') G.psZ = sparZiel(lv) - (df === 0 ? 1 : 0);   // Gemütlich: einmal weniger
    if (A === 'liefern') G.lfZ = korbZiel(lv);
    if (A === 'auftrag') { G.agV = Math.max(R.start + 1, R.ziel - 1); G.agZ = auftragZiel(lv); }
    if (A === 'knobel') { G.vsZ = KB.K; for (i = 0; i < KB.K; i++) G.r[i] = KB.r[i]; G.top = Math.max(G.top, KB.r.length ? Math.max.apply(null, KB.r.map(function (x) { return Math.max.apply(null, x); })) : G.top); }
    if (A === 'rettung') { // Kueken-Rettung: 2 Kueken unter Haufen, auf den anderen offenen Schalen liegt schon etwas (eine bleibt frei)
      G.kuZ = kuekenZiel(lv); for (i = 0; i < 2; i++) kuekenSetzen(G, -1, zahl);
      var leerL = []; for (i = 0; i < R.offen; i++) if (!G.r[i].length && !G.ku[i] && !G.hn[i] && !G.ma[i]) leerL.push(i);
      for (i = 1; i < leerL.length && df < 2; i++) { var nq = 2 + Math.floor(zufall(G) * 3); for (j = 0; j < nq; j++) G.r[leerL[i]].push(zahl()); }
    }
    if (A === 'boss') { var B = bossDaten(lv, df); G.boss = { arten: B.arten, hp: B.hp, max: B.hp, takt: B.takt, z: B.takt + 1, n: 0 }; }
    return G;
  }

  // Ältere Spielstände (vor dem Ausbau) bekommen die neuen Felder
  function ergaenze(G) {
    var n = G.r.length;
    FELDER.forEach(function (k) { if (k !== 'r') { if (!(G[k] instanceof Array)) G[k] = []; while (G[k].length < n) G[k].push(0); } });
    if (typeof G.topf !== 'number') G.topf = 0;
    if (typeof G.ex !== 'number') G.ex = 0;
    if (!G.auf) G.auf = 'muenze';
    if (typeof G.krN !== 'number') G.krN = 0;
    if (typeof G.krZ !== 'number') G.krZ = 0;
    if (typeof G.schl !== 'number') G.schl = 0;
    ['vsZ', 'psN', 'psZ', 'lfN', 'lfZ', 'hs', 'agV', 'agN', 'agZ', 'kuN', 'kuZ', 'soZ'].forEach(function (k) { if (typeof G[k] !== 'number') G[k] = 0; });
    if (G.auf === 'boss' && !G.boss) G.auf = 'muenze';
    if (((G.auf === 'fleiss' || G.auf === 'knobel') && !G.vsZ) || (G.auf === 'sparen' && !G.psZ) || (G.auf === 'liefern' && !G.lfZ) || (G.auf === 'auftrag' && !G.agZ) || (G.auf === 'rettung' && !G.kuZ) || (G.auf === 'sortier' && !G.soZ)) G.auf = 'muenze';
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
      if (c < 0 || c === SCHL) return -1;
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
    // Küken-Schalen zählen nicht: auf ein Küken fallen nie neue Münzen (sonst hinge „Neue Münzen“ fest)
    for (var t = 0; t < G.r.length; t++) if (!dicht(G, t) && !schwein(G, t) && !G.ku[t]) f += CAP - G.r[t].length;
    return f;
  }

  function untergrenze(G) { return Math.max(1, G.top - regeln(G.lv, G.df).W + 1); }
  function zielErreicht(G) {
    if (G.auf === 'kristall') return G.krN >= G.krZ;
    if (G.auf === 'boss') return !!G.boss && G.boss.hp <= 0;
    if (G.auf === 'fleiss' || G.auf === 'knobel') return G.vs >= G.vsZ;
    if (G.auf === 'sparen') return G.psN >= G.psZ;
    if (G.auf === 'liefern') return G.lfN >= G.lfZ;
    if (G.auf === 'auftrag') return G.agN >= G.agZ;
    if (G.auf === 'rettung') return G.kuN >= G.kuZ;
    if (G.auf === 'sortier') return sortiertZahl(G) >= G.soZ;
    return G.top >= G.zi;
  }

  // Darf Münze c (oben aus einer Schale) auf Schale t?
  function passt(G, c, t) {
    if (G.wb && G.wb[t]) return c > 0 && c !== SCHL && c !== RB && c < G.top;   // Wunschbrunnen: nicht die groesste Zahl
    if (schwein(G, t)) return c !== SCHL && (!G.kb[t] || c === G.kb[t] || c === RB);   // Sparschwein frisst alles außer dem Schlüssel, der Korb nur seine Zahl
    if (G.nur[t] && c !== RB && c !== G.nur[t]) return false;
    var r = G.r[t];
    if (!r.length) return true;
    var o = r[r.length - 1];
    if (o === SCHL || c === SCHL) return false;       // der Schlüssel liegt immer allein obenauf
    return o === c || o === RB || c === RB;
  }
  function tresorBereit(G, t) { return !!(G.ts[t] && !G.sp[t] && !G.eis[t] && !G.fe[t]); }

  function kannZiehen(G, a, b) {
    if (a === b || dicht(G, a) || schwein(G, a) || (G.hn && G.hn[a])) return 0;   // aus dem Honigtopf kann man nichts nehmen
    var ra = G.r[a], rb = G.r[b];
    if (!ra.length) return 0;
    var c = ra[ra.length - 1];
    if (G.ts[b]) return c === SCHL && tresorBereit(G, b) ? 1 : 0;   // in den Tresor passt nur der Schlüssel
    if (dicht(G, b)) return 0;
    if (G.wb[b]) return passt(G, c, b) && gruppe(ra) >= 3 ? 3 : 0;   // in den Wunschbrunnen immer genau 3 gleiche
    if (schwein(G, b)) return !passt(G, c, b) ? 0 : Math.min(gruppe(ra), CAP - G.pf[b]);
    var platz = CAP - rb.length;
    if (platz <= 0) return 0;
    if (!passt(G, c, b)) return 0;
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
  // Felsbrocken bröckeln mit jedem „Neue Münzen“
  function broeckeln(G, ev) {
    for (var t = 0; t < G.r.length; t++) {
      if (G.hn[t]) { G.hn[t]--; ev.push({ typ: 'honig', t: t, n: G.hn[t] }); }   // Honig tropft langsam weg
      if (!G.fe[t]) continue;
      G.fe[t]--;
      ev.push({ typ: G.fe[t] ? 'broeckel' : 'felsweg', t: t, n: G.fe[t] });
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
      if (dicht(G, t) || schwein(G, t) || G.r[t].length >= CAP || (ohne && ohne[t]) || G.ku[t]) continue;
      var r = G.r[t];
      if (r.length && r[r.length - 1] === SCHL) continue;
      var v = rein(r), s = v > 0 ? 10 + r.length * 10 : r.length ? 1 : 2;
      if (streng && !(v > 0)) continue;
      if (v > 0 && r.length === CAP - 1) s = 1000;
      if (s > bs) { bs = s; best = t; }
    }
    return best;
  }
  // von = '' (Regenbogen-Topf ist voll) oder { schwein: t } (das Sparschwein ist geplatzt)
  function rbSchenken(G, ev, von) {
    var t = rbZiel(G);
    if (t < 0) return false;
    G.r[t].push(RB);
    var e = { typ: 'geben', liste: [{ t: t, v: RB, n: 1 }] };
    if (von && von.schwein != null) e.schwein = von.schwein; else e.gratis = 1;
    ev.push(e);
    return true;
  }

  // Nach jeder Änderung: volle Schalen verschmelzen, Schlösser öffnen, Eis tauen, kleine Münzen einschmelzen, Sieg prüfen
  // 14.12. nachts: Der Zauberhut zaubert eine von drei Überraschungen
  //  stern = ein Bonus-Stern (höchstens einer je Level, gibt's beim Sieg) · klein = die kleinsten Münzen verschwinden
  //  in den Regenbogen · rb = 2 Regenbogen-Münzen fliegen dahin, wo sie helfen
  function zaubern(G, ev, th, kf) {
    var z = zufall(G), t, i, r;
    kf = kf ? 1 : 0;   // 1 = das Geschenk kommt vom Glueckskaefer
    if (z < 0.3 && !G.hs) { G.hs = 1; ev.push({ typ: 'hut', t: th, art: 'stern', kf: kf }); return; }
    if (z < 0.65 && G.auf !== 'liefern') {
      // nur „Krempel“: die kleinste Zahl aus GEMISCHTEN offenen Schalen – reine Sammlungen bleiben, wie sie sind
      var lo2 = 1e9, n = 0, nur = {};
      for (t = 0; t < G.r.length; t++) {
        if (dicht(G, t) || schwein(G, t) || rein(G.r[t]) >= 0) continue;
        nur[t] = 1;
        for (i = 0; i < G.r[t].length; i++) { var c = G.r[t][i]; if (c !== RB && c !== SCHL && wert(c) < lo2) lo2 = wert(c); }
      }
      if (lo2 <= G.top - 2) {
        for (t in nur) for (i = 0; i < G.r[t].length; i++) if (schmilzt(G.r[t][i], lo2 + 1)) n++;
      }
      if (n >= 2) {
        ev.push({ typ: 'hut', t: th, art: 'klein', v: lo2, n: n, kf: kf });
        for (t in nur) {
          r = G.r[t];
          for (i = r.length - 1; i >= 0; i--) if (schmilzt(r[i], lo2 + 1)) r.splice(i, 1);
          aufdecken(G, +t, null);
        }
        G.topf = (G.topf | 0) + n;
        ev.push({ typ: 'weg', lo: lo2 + 1, n: n, topf: G.topf, nur: nur, still: 1 });
        while (G.topf >= TOPF) { if (!rbSchenken(G, ev)) break; G.topf -= TOPF; ev[ev.length - 1].rest = G.topf; }
        return;
      }
    }
    ev.push({ typ: 'hut', t: th, art: 'rb', kf: kf });
    var ohne = {};
    for (i = 0; i < 2; i++) {
      var zb = rbZiel(G, false, ohne);
      if (zb < 0) break;
      G.r[zb].push(RB); ohne[zb] = 1;
      ev.push({ typ: 'geben', liste: [{ t: zb, v: RB, n: 1 }], hut: th, kf: kf });
    }
  }

  // 14.12. nachts: Herz-Schalen - nach einer Verschmelzung in Schale a werden in der Partner-Schale die obersten gleichen
  //  Muenzen eine Zahl groesser (nicht die groesste Zahl). Wird sie dadurch voll, verschmilzt sie gleich mit (Kettenreaktion).
  function herzSchenken(G, a, ev) {
    var b = G.hz[a] - 1;
    if (b < 0 || b >= G.r.length || dicht(G, b) || schwein(G, b)) return false;
    var r = G.r[b], v = r.length ? r[r.length - 1] : 0;
    if (!(v > 0) || v === SCHL || v >= G.top) return false;
    var k = gruppe(r);
    for (var j = r.length - k; j < r.length; j++) r[j] = v + 1;
    ev.push({ typ: 'herz', a: a, b: b, k: k, v: v, nv: v + 1 });
    return true;
  }

  // 14.12. nachts: Sonnenblume - jede Verschmelzung (egal in welcher Schale) giesst sie. Hat sie genug Wasser, bluet sie auf
  //  und schenkt 2 Regenbogen-Muenzen; danach waechst eine neue, die etwas laenger braucht (6, 10, dann immer 14).
  //  G.bm[t] = 1 + Wasser + 32 * Blueten (alles in einer Zahl, damit Zurueck und Speichern ohne Extra-Felder klappen)
  var BLUME = [6, 10, 14];
  function blumeBraucht(bm, df) { return BLUME[Math.min(BLUME.length - 1, Math.floor((bm - 1) / 32))] - (df === 0 ? 1 : 0); }
  function blumeWasser(bm) { return (bm - 1) % 32; }
  function blumeGiessen(G, t, n, ev) {
    var w = blumeWasser(G.bm[t]) + n, b = Math.floor((G.bm[t] - 1) / 32);
    if (w < blumeBraucht(G.bm[t], G.df)) { G.bm[t] = 1 + w + 32 * b; ev.push({ typ: 'blume', t: t, bm: G.bm[t] }); return false; }
    G.bm[t] = 1 + 32 * (b + 1);
    ev.push({ typ: 'blume', t: t, bm: G.bm[t], blueht: 1 });
    var ohne = {};
    for (var i = 0; i < 2; i++) {
      var zb = rbZiel(G, false, ohne);
      if (zb < 0) break;
      G.r[zb].push(RB); ohne[zb] = 1;
      ev.push({ typ: 'geben', liste: [{ t: zb, v: RB, n: 1 }], blume: t });
    }
    return true;
  }

  // 14.12. nachts: Schmetterling - an einer Schale haengt eine Puppe. Jede Verschmelzung (egal wo) zaehlt; ist es so weit,
  //  schluepft ein Schmetterling und bestaeubt die kleinsten Muenzen auf dem Feld: bis zu 8 davon werden eine Zahl groesser
  //  (oben liegende zuerst). Danach haengt eine neue Puppe da, die etwas laenger braucht (5, 8, dann immer 11).
  //  G.pu[t] = 1 + gezaehlt + 32 * geschluepft (eine Zahl, damit Zurueck und Speichern ohne Extra-Felder klappen)
  var PUPPE = [5, 8, 11];
  function puppeBraucht(pu, df) { return PUPPE[Math.min(PUPPE.length - 1, Math.floor((pu - 1) / 32))] - (df === 0 ? 1 : 0); }
  function puppeStand(pu) { return (pu - 1) % 32; }
  function falterZiele(G) {
    var v = 1e9, t, j, r, z = [];
    function frei(t) { return !dicht(G, t) && !schwein(G, t) && !G.ku[t] && !G.hn[t] && !G.ts[t] && !G.nur[t]; }
    for (t = 0; t < G.r.length; t++) if (frei(t)) { r = G.r[t]; for (j = 0; j < r.length; j++) if (r[j] > 0 && r[j] !== SCHL && r[j] < v) v = r[j]; }
    if (v >= G.top) return null;
    for (t = 0; t < G.r.length; t++) if (frei(t)) { r = G.r[t]; for (j = 0; j < r.length; j++) if (r[j] === v) z.push({ t: t, j: j, tief: r.length - 1 - j }); }
    z.sort(function (a, b) { return a.tief - b.tief || a.t - b.t; });
    return { v: v, z: z.slice(0, 8) };
  }
  function puppeZaehlen(G, t, n, ev) {
    var s = puppeStand(G.pu[t]) + n, b = Math.floor((G.pu[t] - 1) / 32), br = puppeBraucht(G.pu[t], G.df);
    var Z = s >= br ? falterZiele(G) : null;
    if (!Z) { G.pu[t] = 1 + Math.min(s, br - 1) + 32 * b; ev.push({ typ: 'falter', t: t, pu: G.pu[t] }); return false; }
    G.pu[t] = 1 + 32 * (b + 1);
    var ziele = [];
    for (var i = 0; i < Z.z.length; i++) { G.r[Z.z[i].t][Z.z[i].j] = Z.v + 1; ziele.push([Z.z[i].t, Z.z[i].j]); }
    ev.push({ typ: 'falter', t: t, pu: G.pu[t], schlupf: 1, v: Z.v, nv: Z.v + 1, ziele: ziele });
    return true;
  }

  function pruefe(G, ev) {
    var neuTop = false, t, r, v, n = 0, platzt = false, hut = false, freund = false;
    if (G.auf === 'rettung') kuekenFrei(G, ev);
    for (t = 0; t < G.r.length; t++) {
      r = G.r[t];
      if (dicht(G, t) || schwein(G, t) || r.length !== CAP) continue;
      v = rein(r);
      if (v <= 0) continue; // gemischt, verdeckt oder nur Regenbogen
      var nv = v + (G.rk[t] ? 2 : 1);   // Raketen-Schale: 2 Zahlen höher
      G.r[t] = G.gl[t] ? [nv, nv, nv] : [nv, nv];   // Glücksschale: eine Münze mehr
      if (G.nur[t]) G.nur[t] = nv; // das Schild der Zahl-Schale wandert mit
      G.vs++; n++;
      var ag = G.auf === 'auftrag' && nv >= G.agV && G.agN < G.agZ ? ++G.agN : 0;   // Auftrags-Level: zaehlt mit
      ev.push({ typ: 'fusion', t: t, v: v, nv: nv, gl: G.gl[t] ? 1 : 0, rk: G.rk[t] ? 1 : 0, ag: ag });
      G.rk[t] = 0;
      v = nv - 1;   // ab hier zählt die neue Zahl (für „größte Münze“)
      if (G.bl[t]) { G.bl[t] = 0; platzt = platzt || []; platzt.push(t); ev.push({ typ: 'blase', t: t }); } // Seifenblase platzt
      if (G.zh[t]) { G.zh[t] = 0; hut = hut || []; hut.push(t); }
      if (G.hz[t]) { freund = freund || []; freund.push(t); }   // Herz-Schale: die Partnerin freut sich mit (gleich, nach allen Verschmelzungen)
      if (G.hn[t]) { G.hn[t] = 0; ev.push({ typ: 'honig', t: t, n: 0, fusion: 1 }); }   // Honig ist weg   // Zauberhut zaubert (gleich, nach allen Verschmelzungen)
      if (v + 1 > G.top) { G.top = v + 1; neuTop = true; }
      if (G.kr[t]) { // 14.12.: Kristall eingesammelt – ein neuer taucht woanders auf, solange noch welche fehlen
        G.kr[t] = 0; G.krN++;
        var nk = (G.krN + kristalleDa(G) < G.krZ) ? kristallSetzen(G, t) : -1;
        ev.push({ typ: 'kristall', t: t, n: G.krN, neu: nk });
      }
      if (G.boss && G.boss.hp > 0) { G.boss.hp = Math.max(0, G.boss.hp - 1); ev.push({ typ: 'treffer', t: t, hp: G.boss.hp }); }
    }
    // erst wenn alles verschmolzen ist, fliegen die 2 Regenbogen-Münzen je Blase dahin, wo sie am meisten helfen
    for (var pi = 0; platzt && pi < platzt.length; pi++) {
      var ohneB = {};
      for (var bi = 0; bi < 2; bi++) {
        var zb = rbZiel(G, false, ohneB);
        if (zb < 0) break;
        G.r[zb].push(RB); ohneB[zb] = 1;
        ev.push({ typ: 'geben', liste: [{ t: zb, v: RB, n: 1 }], blase: platzt[pi] });
      }
    }
    for (var hi = 0; hut && hi < hut.length; hi++) zaubern(G, ev, hut[hi]);
    var herzNeu = false;
    for (var fi = 0; freund && fi < freund.length; fi++) if (herzSchenken(G, freund[fi], ev)) herzNeu = true;
    var blumeNeu = false;
    if (n && !G.won) for (var bt = 0; bt < G.r.length; bt++) if (G.bm[bt] && blumeGiessen(G, bt, n, ev)) blumeNeu = true;
    var falterNeu = false;
    if (n && !G.won) for (var ft = 0; ft < G.r.length; ft++) if (G.pu[ft] && puppeZaehlen(G, ft, n, ev)) falterNeu = true;
    if (n && !G.won) for (var zt = 0; zt < G.r.length; zt++) { if (G.zs[zt]) stabLaden(G, zt, n, ev); if (G.tw[zt]) waageLaden(G, zt, n, ev); }   // 14.12. nachts: Zauberstab laedt sich auf
    if (platzt || hut || herzNeu || blumeNeu || falterNeu) pruefe(G, ev); // eine Regenbogen-Münze aus Blase oder Hut kann eine Schale voll gemacht haben
    if (n) tauen(G, n, ev);
    if (neuTop) oeffne(G, ev);
    if (!G.won && zielErreicht(G)) { G.won = 1; ev.push({ typ: 'sieg' }); return; }
    if (n && G.kfAb && G.kf === -1 && G.vs >= G.kfAb) kaeferLandet(G, ev);
    if (!neuTop || G.won || G.auf === 'knobel') return;   // im Knobel-Level schmilzt nichts ein
    var lo = untergrenze(G), weg = 0;
    for (t = 0; t < G.r.length; t++) {
      r = G.r[t];
      for (var i = r.length - 1; i >= 0; i--) if (schmilzt(r[i], lo)) { r.splice(i, 1); weg++; }
      aufdecken(G, t, null);
      if (G.nur[t] && G.nur[t] < lo) G.nur[t] = lo;
      if (G.kb[t] && G.kb[t] < lo) { G.kb[t] = korbWahl(G, 0); ev.push({ typ: 'korbneu', t: t, v: G.kb[t] }); } // diese Zahl ist eingeschmolzen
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
    G.zg++;
    if (G.ts[b]) { // der Schlüssel öffnet den Tresor
      G.ts[b] = 0;
      ev.push({ typ: 'zug', a: a, b: b, n: n, v: v, tresor: 1 });
      ev.push({ typ: 'tresor', t: b });
    } else if (G.wb[b]) { // 14.12. nachts: Wunschbrunnen - 3 hinein, eine Muenze eine Zahl groesser kommt heraus
      ev.push({ typ: 'zug', a: a, b: b, n: n, v: v, schwein: 1, brunnen: 1 });
      aufdecken(G, a, ev);
      wuenschen(G, a, b, v + 1, ev);
    } else if (schwein(G, b)) { // ab ins Sparschwein – bei 10 Münzen platzt es und schenkt eine Regenbogen-Münze
      G.pf[b] += n;
      ev.push({ typ: 'zug', a: a, b: b, n: n, v: v, schwein: 1, voll: G.pf[b] });
      if (G.pf[b] >= CAP && G.kb[b]) { // 14.12. nachts: Bestell-Korb voll – geliefert! Danach wünscht er sich eine andere Zahl
        G.pf[b] = 0; G.lfN = (G.lfN | 0) + 1;
        var alt = G.kb[b]; G.kb[b] = korbWahl(G, alt);
        ev.push({ typ: 'korb', t: b, n: G.lfN, neu: G.kb[b] });
        rbSchenken(G, ev, { schwein: b });
      } else if (G.pf[b] >= CAP) { G.pf[b] = 0; G.psN = (G.psN | 0) + 1; ev.push({ typ: 'schwein', t: b, n: G.psN }); rbSchenken(G, ev, { schwein: b }); }
    } else {
      for (var i = 0; i < n; i++) G.r[b].push(v);
      ev.push({ typ: 'zug', a: a, b: b, n: n, v: v });
      if (G.su[b]) spieluhrDreh(G, b, ev);   // 14.12. nachts: Hineinlegen zieht die Spieluhr ein Stück auf
    }
    aufdecken(G, a, ev);
    pruefe(G, ev);
    return ev;
  }


  // Glueckskaefer: landet auf einer offenen Schale (am liebsten einer mit Muenzen) und wartet, bis man ihn antippt
  function kaeferLandet(G, ev) {
    var k = [], t;
    for (t = 0; t < G.r.length; t++) if (!dicht(G, t) && !schwein(G, t) && !G.ku[t] && !G.zh[t] && !G.ma[t] && !G.bl[t] && !G.rk[t] && !G.bo[t] && !G.wd[t] && !G.sg[t] && !G.bm[t] && !G.su[t] && !G.kk[t] && !G.pu[t] && !G.kl[t] && !G.wu[t] && !G.ch[t] && !G.zs[t] && !G.tw[t] && !G.tb[t] && !G.sn[t] && !G.tk[t]) k.push(t);
    if (!k.length) return;
    var mit = k.filter(function (x) { return G.r[x].length > 0; });
    if (mit.length) k = mit;
    G.kf = k[Math.floor(zufall(G) * k.length)];
    ev.push({ typ: 'kaefer', t: G.kf });
  }
  function kaeferFangen(G) {
    var ev = [], t = G.kf;
    if (t < 0) return ev;
    G.kf = -2; G.wz = (G.wz | 0) + 1;   // Erfolg „Wunder-Wirker“
    ev.push({ typ: 'kaeferweg', t: t });
    zaubern(G, ev, t, 1);
    pruefe(G, ev);
    return ev;
  }
  // Wunschbrunnen: die neue Muenze kommt dahin, wo sie am besten passt (gleiche Zahl oben, sonst eine leere Schale, sonst zurueck)
  function wuenschen(G, a, b, w, ev) {
    var best = -1, bs = -1, t, r;
    for (t = 0; t < G.r.length; t++) {
      if (dicht(G, t) || schwein(G, t) || G.ku[t] || G.r[t].length >= CAP) continue;
      if (G.nur[t] && G.nur[t] !== w) continue;
      r = G.r[t];
      if (r.length && r[r.length - 1] === SCHL) continue;
      var s = -1, o = zahlOben(r), rw = rein(r);
      if (r.length && (o === w || o === RB)) s = (rw === w || rw === RB ? 50 : 20) + r.length;
      else if (!r.length) s = 10;
      if ((G.hn[t] || G.ma[t]) && r.length && o !== w) s = -1;
      if (s > bs) { bs = s; best = t; }
    }
    if (best < 0) best = a;   // zur Not zurueck in die Schale, aus der die 3 kamen (da ist Platz)
    G.r[best].push(w);
    G.wb[b]--; G.wz = (G.wz | 0) + 1;   // Erfolg „Wunder-Wirker“
    var leer = !G.wb[b];
    if (leer) { G.ps[b] = 0; G.pf[b] = 0; }   // alle Wuensche verbraucht: jetzt eine ganz normale Schale
    ev.push({ typ: 'wunsch', t: b, ziel: best, v: w, rest: G.wb[b], leer: leer ? 1 : 0 });
  }
  // 14.12.: Der Endgegner ist dran
  function bossZug(G, ev) {
    var B = G.boss, art = B.arten[B.n % B.arten.length], k = [], t, i, r, offen = [];
    B.n++;
    for (t = 0; t < G.r.length; t++) if (!dicht(G, t) && !schwein(G, t)) offen.push(t);
    function wahl(l) { return l.length ? l[Math.floor(zufall(G) * l.length)] : -1; }
    // Frieren und Felsen nur, wenn danach noch genug Schalen offen sind und nicht schon eine zu ist – sonst stibitzt er eben
    var schonZu = false;
    for (t = 0; t < G.r.length; t++) if ((G.eis[t] && !G.gs[t]) || G.fe[t]) schonZu = true;
    // (bei nur 4 offenen Schalen hält Eis bzw. Fels nur 1 Mal – sonst würde der Pinguin in Welt 2 nie etwas einfrieren)
    if ((art === 'frost' || art === 'fels') && (offen.length < 4 || schonZu)) art = 'klau';
    var dauer = offen.length < 5 ? 1 : 2;
    if (art === 'honig') { // Honig in eine Schale, die nicht fast fertig ist (3x Neue Muenzen oder eine Verschmelzung dort)
      offen.forEach(function (x) { var q = G.r[x]; if (!G.nur[x] && !G.hn[x] && !G.ma[x] && !G.bo[x] && !G.wd[x] && !G.sg[x] && !G.bm[x] && !G.su[x] && !G.kk[x] && !G.pu[x] && !G.kl[x] && !G.wu[x] && !G.ch[x] && !G.zs[x] && !G.tw[x] && !G.tb[x] && !G.sn[x] && !G.tk[x] && !G.ts[x] && q.length && !(rein(q) > 0 && q.length >= 6)) k.push(x); });
      t = wahl(k); if (t < 0) { ev.push({ typ: 'boss', art: art, t: -1 }); return; }
      G.hn[t] = 3;
      ev.push({ typ: 'boss', art: art, t: t, n: 3 });
      return;
    }
    if (art === 'wirbel') { // eine gemischte Schale wird herumgewirbelt: oben und unten tauschen (kann ärgern, kann helfen)
      offen.forEach(function (x) {
        var q = G.r[x], gleich = true;
        if (q.length < 3 || rein(q) >= 0 || q.indexOf(SCHL) >= 0 || G.nur[x] || G.hn[x] || G.ma[x] || G.bo[x] || G.wd[x] || G.sg[x] || G.ku[x]) return;
        for (var j = 0; j < q.length / 2; j++) if (q[j] !== q[q.length - 1 - j]) { gleich = false; break; }
        if (!gleich) k.push(x);
      });
      if (k.length) {
        t = wahl(k); G.r[t].reverse();
        ev.push({ typ: 'boss', art: art, t: t });
        aufdecken(G, t, ev);
        return;
      }
      art = 'muell';
    }
    if (art === 'tinte') {
      offen.forEach(function (x) { if (G.r[x].length >= 3 && rein(G.r[x]) < 0) k.push(x); });
      if (!k.length) art = 'muell';
    }
    if (art === 'klau') {
      offen.forEach(function (x) { var q = G.r[x]; if (q.length && q[q.length - 1] !== SCHL && q[q.length - 1] !== RB) k.push(x); });
      t = wahl(k); if (t < 0) { ev.push({ typ: 'boss', art: art, t: -1 }); return; }
      r = G.r[t];
      var n = Math.min(2, gruppe(r)), v = r[r.length - 1];
      r.length -= n; aufdecken(G, t, null);
      ev.push({ typ: 'boss', art: art, t: t, n: n, v: v });
    } else if (art === 'frost' || art === 'fels') {
      // nie eine Schale, die fast fertig ist (das wäre gemein)
      offen.forEach(function (x) { var q = G.r[x]; if (!G.nur[x] && !(rein(q) > 0 && q.length >= 6)) k.push(x); });
      t = wahl(k); if (t < 0) { ev.push({ typ: 'boss', art: art, t: -1 }); return; }
      if (art === 'frost') G.eis[t] = dauer; else G.fe[t] = dauer;
      ev.push({ typ: 'boss', art: art, t: t, n: dauer });
    } else if (art === 'tinte') {
      t = wahl(k); r = G.r[t];
      for (i = 0; i < r.length - 1; i++) if (r[i] > 0 && r[i] !== SCHL) r[i] = -r[i];
      ev.push({ typ: 'boss', art: art, t: t });
    } else { // muell
      var lo = untergrenze(G);
      offen.forEach(function (x) { var q = G.r[x]; if (CAP - q.length >= 2 && !G.nur[x] && !(q.length && q[q.length - 1] === SCHL)) k.push(x); });
      t = wahl(k); if (t < 0) { ev.push({ typ: 'boss', art: art, t: -1 }); return; }
      G.r[t].push(lo, lo);
      ev.push({ typ: 'boss', art: art, t: t, n: 2, v: lo });
    }
  }

  function geben(G) {
    if (G.auf === 'knobel') return [];   // Knobel-Level: kein Nachschub
    var R = regeln(G.lv, G.df), E = einbau(G.lv), ev = [], liste = [], benutzt = {}, t;
    var hi = G.top, lo = Math.max(1, hi - R.W + 1);
    var k = R.g[0] + Math.floor(zufall(G) * (R.g[1] - R.g[0] + 1));
    var wunsch = G.wunsch | 0; G.wunsch = 0;   // 15.12. nachts: Sternschnuppe – diese Lieferung bringt nur die gewünschte Zahl
    // 14.12.: Schlüssel-Münze für den Tresor – kommt mit dem 1.–3. „Neue Münzen“ (und neu, falls sie weggehämmert wurde)
    var tresorZu = false, schlDa = false;
    for (t = 0; t < G.r.length; t++) { if (G.ts[t]) tresorZu = true; if (G.r[t].indexOf(SCHL) >= 0) schlDa = true; }
    if (tresorZu && !schlDa && G.gb + 1 >= G.schl) {
      var ks = [];
      for (t = 0; t < G.r.length; t++) if (!dicht(G, t) && !schwein(G, t) && !G.nur[t] && G.r[t].length < CAP) ks.push(t);
      if (ks.length) {
        ks.sort(function (x, y) { return G.r[x].length - G.r[y].length; });
        t = ks[0]; G.r[t].push(SCHL); benutzt[t] = 1; liste.push({ t: t, v: SCHL, n: 1 });
      }
    }
    for (var i = 0; i < k; i++) {
      var v, n, x, sum = 0, rbT = -1;
      // ab und zu eine Regenbogen-Münze – aber nur, wenn sie auf eine Schale mit einer einzigen Zahl fallen kann
      if (!wunsch && E.rb && zufall(G) < E.rb && (rbT = rbZiel(G, true, benutzt)) >= 0) { v = RB; n = 1; }
      else {
        // Zahl: kleine Zahlen kommen öfter als große
        for (v = lo; v <= hi; v++) sum += hi - v + 1;
        x = zufall(G) * sum;
        for (v = lo; v <= hi; v++) { x -= hi - v + 1; if (x < 0) break; }
        if (v > hi) v = hi;
        if (wunsch) v = wunsch;
        n = R.s[0] + Math.floor(zufall(G) * (R.s[1] - R.s[0] + 1));
      }
      var kand = [], pass = [], leer = [];
      for (t = 0; t < G.r.length; t++) {
        var rt = G.r[t];
        if (dicht(G, t) || schwein(G, t) || benutzt[t] || rt.length >= CAP) continue;
        if (rt.length && rt[rt.length - 1] === SCHL) continue; // der Schlüssel bleibt frei liegen
        if (G.nur[t] && v !== RB && v !== G.nur[t]) continue;
        if (G.ku[t]) continue;   // auf das Kueken faellt nichts drauf
        if ((G.hn[t] || G.ma[t] || G.sg[t]) && rt.length && v !== RB && zahlOben(rt) !== v) continue;   // (auch auf den Zauberspiegel)   // in Honigtopf und Magnet-Schale faellt nur Passendes   // in den Honigtopf fällt nur Passendes
        kand.push(t);
        if (!rt.length) leer.push(t);
        else if (v !== RB && zahlOben(rt) === v) pass.push(t);
      }
      if (!kand.length) break;
      var wahl = kand;
      if (v === RB) t = rbT;
      else {
        if (zufall(G) < R.hilfe || wunsch) { if (pass.length) wahl = pass; else if (leer.length) wahl = leer; }
        t = wahl[Math.floor(zufall(G) * wahl.length)];
      }
      n = Math.min(n, CAP - G.r[t].length);
      for (var j = 0; j < n; j++) G.r[t].push(v);
      benutzt[t] = 1;
      liste.push({ t: t, v: v, n: n });
    }
    G.gb++;
    ev.push({ typ: 'geben', liste: liste });
    magnetZiehen(G, ev);
    taubeFliegen(G, ev);
    backen(G, ev);
    wenden(G, ev);
    spiegeln(G, ev);
    spieluhrSpielen(G, ev);
    chamFaerben(G, ev);
    kurbelLaden(G, ev);
    wuerfelLaden(G, ev);
    schnuppeLaden(G, ev);
    trankLaden(G, ev);
    broeckeln(G, ev);
    if (G.boss && G.boss.hp > 0 && --G.boss.z <= 0) { G.boss.z = G.boss.takt; bossZug(G, ev); }
    pruefe(G, ev);
    return ev;
  }

  // 14.12. nachts: Der Magnet zieht nach jedem Neue Muenzen passende Muenzen von oben aus anderen Schalen zu sich.
  //  Er zieht nur, wenn in seiner Schale eine einzige Zahl liegt (ist sie leer, holt er sich die groesste Gruppe aus einer
  //  gemischten Schale). Eine reine Sammlung, die groesser ist als seine, laesst er in Ruhe. Hoechstens 2 Schalen je Mal.
  // 14.12. nachts: Backofen - zaehlt bei jedem Neue Muenzen runter, solange oben etwas zum Backen liegt (eine Zahl, die
  //  kleiner ist als die groesste). Bei 0 werden die obersten gleichen Muenzen eine Zahl groesser, dann heizt er neu auf.
  var OFEN = 3;
  // 14.12. nachts: Zauberstab - jede Verschmelzung (egal wo) laedt ihn auf. Ist er voll, steht „Los!“ auf dem Schild:
  //  erst eine Schale antippen, dann den Zauberstab - ihre oberen gleichen Muenzen werden eine Zahl groesser (nie ueber die
  //  groesste Muenze hinaus). Danach laedt er sich wieder auf. G.zs[t] = 1 + wie viele Verschmelzungen noch fehlen
  var STAB = 5;
  function stabBraucht(df) { return STAB - (df === 0 ? 1 : 0); }
  function stabLaden(G, t, n, ev) {
    if (!(G.zs[t] > 1)) return;
    G.zs[t] = Math.max(1, G.zs[t] - n);
    ev.push({ typ: 'stab', t: t, zs: G.zs[t] });
  }
  function stabGeht(G, t, b) {
    if (!G.zs[t]) return 'nix';
    if (G.zs[t] > 1) return 'laden';
    if (b == null || b < 0 || b >= G.r.length) return 'wahl';
    if (dicht(G, b) || schwein(G, b) || G.ts[b] || G.wb[b]) return 'zu';
    if (G.nur[b]) return 'nur';
    var r = G.r[b];
    if (!r.length) return 'leer';
    var v = r[r.length - 1];
    if (!(v > 0) || v === SCHL) return 'rb';
    if (v >= G.top) return 'top';
    return '';
  }
  function stabZaubern(G, t, b) {
    var ev = [];
    if (stabGeht(G, t, b)) return ev;
    var r = G.r[b], v = r[r.length - 1], k = gruppe(r);
    for (var j = r.length - k; j < r.length; j++) r[j] = v + 1;
    G.zs[t] = 1 + stabBraucht(G.df); G.zg++; G.wz = (G.wz | 0) + 1;   // Erfolg „Wunder-Wirker“
    ev.push({ typ: 'stab', t: t, zs: G.zs[t], b: b, v: v, nv: v + 1, k: k, zauber: 1 });
    pruefe(G, ev);
    return ev;
  }
  // 14.12. nachts: Tauschwaage - jede Verschmelzung (egal wo) laedt sie auf. Steht „Los!“ auf dem Schild: erst eine andere
  //  Schale antippen, dann die Waage - die oberen gleichen Muenzen der beiden Schalen tauschen den Platz (wenn genug Platz ist).
  //  G.tw[t] = 1 + wie viele Verschmelzungen noch fehlen
  var WAAGE = 4;
  function waageBraucht(df) { return WAAGE - (df === 0 ? 1 : 0); }
  function waageLaden(G, t, n, ev) {
    if (!(G.tw[t] > 1)) return;
    G.tw[t] = Math.max(1, G.tw[t] - n);
    ev.push({ typ: 'waage', t: t, tw: G.tw[t] });
  }
  function waageGeht(G, t, b) {
    if (!G.tw[t]) return 'nix';
    if (G.tw[t] > 1) return 'laden';
    if (dicht(G, t) || schwein(G, t) || G.hn[t]) return 'eigen';
    if (b == null || b < 0 || b >= G.r.length || b === t) return 'wahl';
    if (dicht(G, b) || schwein(G, b) || G.ts[b] || G.wb[b] || G.hn[b]) return 'zu';
    if (G.nur[b]) return 'nur';
    var ra = G.r[t], rb = G.r[b];
    if (!ra.length && !rb.length) return 'leer';
    var va = ra.length ? ra[ra.length - 1] : null, vb = rb.length ? rb[rb.length - 1] : null;
    if (va === SCHL || vb === SCHL) return 'schl';
    if (va === vb) return 'gleich';
    var ka = gruppe(ra), kb = gruppe(rb);
    if (ra.length - ka + kb > CAP || rb.length - kb + ka > CAP) return 'voll';
    return '';
  }
  function waageTauschen(G, t, b) {
    var ev = [];
    if (waageGeht(G, t, b)) return ev;
    var ra = G.r[t], rb = G.r[b], ka = gruppe(ra), kb = gruppe(rb), j;
    var ga = ra.splice(ra.length - ka, ka), gb = rb.splice(rb.length - kb, kb);
    for (j = 0; j < gb.length; j++) ra.push(gb[j]);
    for (j = 0; j < ga.length; j++) rb.push(ga[j]);
    G.tw[t] = 1 + waageBraucht(G.df); G.zg++; G.wz = (G.wz | 0) + 1;   // Erfolg „Wunder-Wirker“
    ev.push({ typ: 'waage', t: t, tw: G.tw[t], b: b, ga: ga, gb: gb, tausch: 1 });
    aufdecken(G, t, ev); aufdecken(G, b, ev);
    if (G.su[b] && ga.length) spieluhrDreh(G, b, ev);
    pruefe(G, ev);
    return ev;
  }
  // 14.12. nachts: Chamaeleon - alle 2-mal Neue Muenzen faerbt es die obere Gruppe seiner Schale um: in die Zahl, die in den
  //  anderen Schalen oben am haeufigsten liegt (hoechstens 2 Zahlen Unterschied, hoechstens 5 Muenzen, nie ueber die groesste
  //  Muenze). Gibt es nichts Passendes, wartet es. G.ch[t] = 1 + wie oft noch
  var CHAM = 2;
  function chamZiel(G, t) {
    if (dicht(G, t) || schwein(G, t)) return 0;
    var r = G.r[t], v = r.length ? r[r.length - 1] : 0;
    if (!(v > 0) || v === SCHL || gruppe(r) > 5) return 0;
    var z = {}, best = 0, bs = 0;
    for (var b = 0; b < G.r.length; b++) {
      if (b === t || dicht(G, b) || schwein(G, b)) continue;
      var q = G.r[b], w = q.length ? q[q.length - 1] : 0;
      if (!(w > 0) || w === SCHL || w === v || w > G.top || Math.abs(w - v) > 2) continue;
      z[w] = (z[w] || 0) + gruppe(q);
      if (z[w] > bs || (z[w] === bs && w > best)) { bs = z[w]; best = w; }
    }
    return best;
  }
  function chamFaerben(G, ev) {
    for (var t = 0; t < G.r.length; t++) {
      if (!G.ch[t]) continue;
      var w = chamZiel(G, t);
      if (!w) continue;   // nichts Passendes: es wartet
      G.ch[t]--;
      if (G.ch[t] > 1) { ev.push({ typ: 'cham', t: t, ch: G.ch[t] }); continue; }
      var r = G.r[t], v = r[r.length - 1], k = gruppe(r);
      for (var j = r.length - k; j < r.length; j++) r[j] = w;
      G.ch[t] = 1 + CHAM;
      ev.push({ typ: 'cham', t: t, ch: G.ch[t], v: v, w: w, k: k, neu: 1 });
    }
  }
  // 14.12. nachts: Glueckswuerfel - steht „Los!“ auf dem Schild, tippt man drauf und wuerfelt: 1-2 eine Regenbogen-Muenze,
  //  3-4 die 5 kleinsten Muenzen werden eine Zahl groesser, 5 die groesste obere Gruppe wird eine Zahl groesser, 6 zwei
  //  Regenbogen-Muenzen (geht 3-5 gerade nicht, gibt es eine Regenbogen-Muenze). Danach 4-mal Neue Muenzen Pause.
  //  G.wu[t] = 1 + Pause (1 = bereit)
  var WUERFEL = 4;
  function wuerfelGeht(G, t) {
    if (!G.wu[t]) return 'nix';
    if (dicht(G, t) || schwein(G, t)) return 'zu';
    return G.wu[t] > 1 ? 'warte' : '';
  }
  function wuerfelGruppe(G) {   // die größte obere Gruppe, die noch eine Zahl größer werden darf
    var best = -1, bk = 0;
    for (var t = 0; t < G.r.length; t++) {
      if (dicht(G, t) || schwein(G, t) || G.nur[t] || G.hn[t] || G.ku[t] || G.ts[t]) continue;
      var r = G.r[t], v = r.length ? r[r.length - 1] : 0;
      if (!(v > 0) || v === SCHL || v >= G.top) continue;
      var k = gruppe(r);
      if (k > bk) { bk = k; best = t; }
    }
    return best;
  }
  function wuerfeln(G, t) {
    var ev = [];
    if (wuerfelGeht(G, t)) return ev;
    var augen = 1 + Math.floor(zufall(G) * 6), art = augen <= 2 ? 'rb' : augen <= 4 ? 'klein' : augen === 5 ? 'gruppe' : 'jackpot';
    G.wu[t] = 1 + WUERFEL; G.zg++; G.wz = (G.wz | 0) + 1;   // Erfolg „Wunder-Wirker“
    var e = { typ: 'wuerfel', t: t, wu: G.wu[t], augen: augen, art: art, wurf: 1 }, i, j;
    ev.push(e);
    var ok = false;
    if (art === 'klein') {
      var Z = falterZiele(G);
      if (Z) { e.v = Z.v; e.nv = Z.v + 1; e.ziele = []; for (i = 0; i < Math.min(5, Z.z.length); i++) { G.r[Z.z[i].t][Z.z[i].j] = Z.v + 1; e.ziele.push([Z.z[i].t, Z.z[i].j]); } ok = true; }
    } else if (art === 'gruppe') {
      var b = wuerfelGruppe(G);
      if (b >= 0) { var r = G.r[b], v = r[r.length - 1], k = gruppe(r); for (j = r.length - k; j < r.length; j++) r[j] = v + 1; e.b = b; e.v = v; e.nv = v + 1; e.k = k; ok = true; }
    }
    if (!ok) {
      if (art !== 'jackpot') e.art = 'rb';
      var ohne = {}; e.rb = 0;
      for (i = 0; i < (art === 'jackpot' ? 2 : 1); i++) {
        var zb = rbZiel(G, false, ohne);
        if (zb < 0) break;
        G.r[zb].push(RB); ohne[zb] = 1; e.rb++;
        ev.push({ typ: 'geben', liste: [{ t: zb, v: RB, n: 1 }], wuerfel: t });
      }
    }
    pruefe(G, ev);
    return ev;
  }
  function wuerfelLaden(G, ev) {
    for (var t = 0; t < G.r.length; t++) if (G.wu[t] > 1) { G.wu[t]--; ev.push({ typ: 'wuerfel', t: t, wu: G.wu[t] }); }
  }
  // 15.12. nachts: Sternschnuppe - zum Selbst-Antippen. Steht Los! auf dem Schild, bringt ein Tipp sofort neue Muenzen:
  //  alle mit der Zahl, die oben in ihrer Schale liegt (sonst die haeufigste obere Zahl; nie die groesste), und sie fallen
  //  am liebsten dahin, wo sie passen. Danach ruht sie 5-mal Neue Muenzen lang. G.sn[t] = 1 + Pause (1 = bereit)
  var SCHNUPPE = 5;
  function schnuppeGeht(G, t) {
    if (!G.sn[t]) return 'nix';
    if (dicht(G, t) || schwein(G, t)) return 'zu';
    return G.sn[t] > 1 ? 'warte' : '';
  }
  function schnuppeWert(G, t) {
    var R = regeln(G.lv, G.df), lo = Math.max(1, G.top - R.W + 1), hi = Math.max(lo, G.top - 1), r = G.r[t], v = r.length ? r[r.length - 1] : 0;
    if (v >= lo && v <= hi && v !== SCHL) return v;
    var z = {}, best = lo, bn = 0;
    for (var i = 0; i < G.r.length; i++) {
      if (dicht(G, i) || schwein(G, i)) continue;
      var q = G.r[i], w = q.length ? q[q.length - 1] : 0;
      if (w >= lo && w <= hi && w !== SCHL) { z[w] = (z[w] || 0) + gruppe(q); if (z[w] > bn) { bn = z[w]; best = w; } }
    }
    return best;
  }
  function schnuppeWuenschen(G, t) {
    if (schnuppeGeht(G, t)) return [];
    var w = schnuppeWert(G, t);
    G.wunsch = w;
    var ev = geben(G);
    G.wunsch = 0;
    G.sn[t] = 1 + SCHNUPPE; G.zg++; G.wz = (G.wz | 0) + 1;   // Erfolg „Wunder-Wirker“
    ev.unshift({ typ: 'schnuppe', t: t, sn: G.sn[t], v: w, wunsch: 1 });
    return ev;
  }
  function schnuppeLaden(G, ev) {
    for (var t = 0; t < G.r.length; t++) if (G.sn[t] > 1) { G.sn[t]--; ev.push({ typ: 'schnuppe', t: t, sn: G.sn[t] }); }
  }
  // 15.12. nachts: Zaubertrank - zum Selbst-Antippen. Steht Los! auf dem Schild, bekommen alle Muenzen seiner Schale die
  //  Zahl der obersten (Regenbogen und Schluessel bleiben, verdeckte werden mitverwandelt). Nie die groesste Zahl.
  //  Ist die Schale dann voll, verschmilzt sie sofort. Danach braut er 5-mal Neue Muenzen lang. G.tk[t] = 1 + Pause (1 = bereit)
  var TRANK = 5;
  function trankGeht(G, t) {
    if (!G.tk[t]) return 'nix';
    if (dicht(G, t) || schwein(G, t)) return 'zu';
    if (G.tk[t] > 1) return 'warte';
    var r = G.r[t], v = zahlOben(r);
    if (v === null) return 'leer';
    if (v === RB || v === SCHL || v < 0) return 'oben';
    if (v >= G.top) return 'top';
    for (var i = 0; i < r.length; i++) if (r[i] !== v && r[i] !== RB && r[i] !== SCHL) return '';
    return 'gleich';
  }
  function trankBrauen(G, t) {
    if (trankGeht(G, t)) return [];
    var r = G.r[t], v = zahlOben(r), n = 0;
    for (var i = 0; i < r.length; i++) if (r[i] !== v && r[i] !== RB && r[i] !== SCHL) { r[i] = v; n++; }
    G.tk[t] = 1 + TRANK; G.zg++; G.wz = (G.wz | 0) + 1;   // Erfolg „Wunder-Wirker“
    var ev = [{ typ: 'trank', t: t, tk: G.tk[t], r: r.slice(), v: v, n: n, brau: 1 }];
    pruefe(G, ev);
    return ev;
  }
  function trankLaden(G, ev) {
    for (var t = 0; t < G.r.length; t++) if (G.tk[t] > 1) { G.tk[t]--; ev.push({ typ: 'trank', t: t, tk: G.tk[t] }); }
  }
  // 14.12. nachts: Kurbel-Schale - die erste Besonderheit zum Selbst-Antippen: Tippt man oben auf die Kurbel, kommt die
  //  unterste Muenze ganz nach oben (eine verdeckte zeigt dabei ihre Zahl). 3 Drehs, bei jedem Neue Muenzen kommt einer dazu.
  //  G.kl[t] = 1 + Drehs (0 … 3)
  var KURBEL = 3;
  function kurbelGeht(G, t) {
    if (!G.kl[t]) return 'nix';
    if (dicht(G, t) || schwein(G, t) || G.hn[t] || G.ku[t]) return 'zu';
    if (G.kl[t] - 1 <= 0) return 'leer';
    var r = G.r[t];
    if (r.length < 2) return 'wenig';
    for (var j = 1; j < r.length; j++) if (r[j] !== r[0]) return '';
    return 'gleich';
  }
  function kurbelDrehen(G, t) {
    var ev = [];
    if (kurbelGeht(G, t)) return ev;
    var r = G.r[t];
    r.push(r.shift());
    aufdecken(G, t, null);
    G.kl[t]--; G.zg++; G.wz = (G.wz | 0) + 1;   // Erfolg „Wunder-Wirker“
    ev.push({ typ: 'kurbel', t: t, kl: G.kl[t], r: r.slice(), dreh: 1 });
    pruefe(G, ev);
    return ev;
  }
  function kurbelLaden(G, ev) {
    for (var t = 0; t < G.r.length; t++) if (G.kl[t] && G.kl[t] - 1 < KURBEL) { G.kl[t]++; ev.push({ typ: 'kurbel', t: t, kl: G.kl[t] }); }
  }
  // 14.12. nachts: Wende-Schale - zaehlt bei jedem Neue Muenzen runter (nur, wenn Umdrehen etwas aendert);
  //  bei 0 dreht sich der ganze Stapel um. Liegt dann oben eine verdeckte Muenze, zeigt sie ihre Zahl.
  var WENDE = 4;
  function wenden(G, ev) {
    for (var t = 0; t < G.r.length; t++) {
      if (!G.wd[t] || dicht(G, t) || schwein(G, t)) continue;
      var r = G.r[t], gleich = true;
      for (var j = 0; j < r.length / 2; j++) if (r[j] !== r[r.length - 1 - j]) { gleich = false; break; }
      if (gleich) continue;   // nur eine Sorte (oder spiegelgleich): Umdrehen braechte nichts - sie wartet
      G.wd[t]--;
      if (G.wd[t] > 0) { ev.push({ typ: 'wende', t: t, n: G.wd[t] }); continue; }
      r.reverse();
      G.wd[t] = WENDE;
      ev.push({ typ: 'wende', t: t, n: WENDE, dreh: 1 });
      aufdecken(G, t, ev);
    }
  }
  // 14.12. nachts: Zauberspiegel - zaehlt bei jedem Neue Muenzen runter, solange oben eine normale Muenze liegt und Platz
  //  ist (Regenbogen, Schluessel und verdeckte Muenzen spiegelt er nicht); bei 0 legt er eine Kopie der obersten Muenze dazu.
  var SPIEGEL = 2;
  function spiegelWas(G, t) {
    var r = G.r[t], v = r.length ? r[r.length - 1] : 0;
    return v > 0 && v !== SCHL && r.length < CAP ? v : 0;
  }
  function spiegeln(G, ev) {
    for (var t = 0; t < G.r.length; t++) {
      if (!G.sg[t] || dicht(G, t) || schwein(G, t)) continue;
      var v = spiegelWas(G, t);
      if (!v) continue;   // leer, voll oder Regenbogen oben: er wartet
      G.sg[t]--;
      if (G.sg[t] > 0) { ev.push({ typ: 'spiegel', t: t, n: G.sg[t] }); continue; }
      G.r[t].push(v);
      G.sg[t] = SPIEGEL;
      ev.push({ typ: 'spiegel', t: t, n: SPIEGEL, v: v, neu: 1 });
    }
  }
  // 14.12. nachts: Spieluhr - zaehlt bei jedem Neue Muenzen runter, solange Sortieren etwas aendert; bei 0 spielt sie und
  //  legt gleiche Muenzen zusammen: die groesste Gruppe nach oben (da kann man gleich weiter sammeln), Regenbogen ganz oben.
  //  Verdeckte Muenzen und Schluessel fasst sie nicht an (dann wartet sie).
  var SPIELUHR = 3;
  function uhrSortiert(r) {
    var z = {}, liste = [], rb = 0, i, neu = [];
    for (i = 0; i < r.length; i++) { if (r[i] === RB) { rb++; continue; } if (!z[r[i]]) { z[r[i]] = 0; liste.push(r[i]); } z[r[i]]++; }
    liste.sort(function (a, b) { return z[a] - z[b] || b - a; });
    liste.forEach(function (v) { for (var k = 0; k < z[v]; k++) neu.push(v); });
    for (i = 0; i < rb; i++) neu.push(RB);
    return neu;
  }
  function uhrWas(G, t) {
    var r = G.r[t], i;
    if (r.length < 3) return null;
    for (i = 0; i < r.length; i++) if (r[i] < 0 || r[i] === SCHL) return null;
    var s = uhrSortiert(r);
    for (i = 0; i < r.length; i++) if (s[i] !== r[i]) return s;
    return null;   // schon ordentlich: sie wartet
  }
  function spieluhrDreh(G, t, ev) {   // ein Stück aufziehen (beim Hineinlegen und bei „Neue Münzen“)
    if (!G.su[t] || dicht(G, t) || schwein(G, t)) return;
    var s = uhrWas(G, t);
    if (!s) return;
    G.su[t]--;
    if (G.su[t] > 0) { ev.push({ typ: 'spieluhr', t: t, n: G.su[t] }); return; }
    G.r[t] = s; G.su[t] = SPIELUHR;
    ev.push({ typ: 'spieluhr', t: t, n: SPIELUHR, r: s.slice(), neu: 1 });
  }
  function spieluhrSpielen(G, ev) { for (var t = 0; t < G.r.length; t++) spieluhrDreh(G, t, ev); }
  function ofenWas(G, t) {
    var r = G.r[t], v = r.length ? r[r.length - 1] : 0;
    return v > 0 && v !== SCHL && v < G.top ? v : 0;
  }
  function backen(G, ev) {
    for (var t = 0; t < G.r.length; t++) {
      if (!G.bo[t] || dicht(G, t) || schwein(G, t)) continue;
      var v = ofenWas(G, t);
      if (!v) { if (G.r[t].length && zahlOben(G.r[t]) === G.top) ev.push({ typ: 'ofen', t: t, n: G.bo[t], warte: 1 }); continue; }   // nichts zum Backen: der Ofen wartet
      G.bo[t]--;
      if (G.bo[t] > 0) { ev.push({ typ: 'ofen', t: t, n: G.bo[t] }); continue; }
      var r = G.r[t], k = gruppe(r);
      for (var j = r.length - k; j < r.length; j++) r[j] = v + 1;
      G.bo[t] = OFEN;
      ev.push({ typ: 'ofen', t: t, n: OFEN, k: k, v: v, nv: v + 1 });
    }
  }

  function magnetZiehen(G, ev) {
    for (var t = 0; t < G.r.length; t++) {
      if (!G.ma[t] || dicht(G, t) || schwein(G, t)) continue;
      var r = G.r[t], v = rein(r), b, rb, n, zuege = 0;
      function quelle(b) { return b !== t && !dicht(G, b) && !schwein(G, b) && !G.hn[b] && !G.ma[b] && G.r[b].length; }
      if (!r.length) { // leer: die groesste Gruppe aus einer gemischten Schale
        var bn = 1;
        for (b = 0; b < G.r.length; b++) {
          if (!quelle(b)) continue;
          rb = G.r[b]; var c = rb[rb.length - 1];
          if (c === RB || c === SCHL || c < 0 || rein(rb) >= 0) continue;
          if (gruppe(rb) > bn) { bn = gruppe(rb); v = c; }
        }
        if (bn < 2) continue;
      }
      if (!(v > 0) || v === SCHL || (G.nur[t] && G.nur[t] !== v)) continue;
      var ord = [];
      for (b = 0; b < G.r.length; b++) {
        if (!quelle(b)) continue;
        rb = G.r[b];
        if (rb[rb.length - 1] !== v) continue;
        if (rein(rb) === v && rb.length > r.length) continue;   // die groessere Sammlung bleibt, wo sie ist
        ord.push(b);
      }
      ord.sort(function (x, y) { return gruppe(G.r[y]) - gruppe(G.r[x]); });
      for (var i = 0; i < ord.length && zuege < 2 && r.length < CAP; i++) {
        b = ord[i]; rb = G.r[b];
        n = Math.min(gruppe(rb), CAP - r.length);
        rb.length -= n;
        for (var j = 0; j < n; j++) r.push(v);
        zuege++;
        ev.push({ typ: 'magnet', a: b, b: t, n: n, v: v });
        aufdecken(G, b, ev);
      }
    }
  }

  // 14.12. nachts: Brieftaube auf der Post-Schale - bei jedem Neue Muenzen zaehlt sie runter (solange oben in ihrer Schale
  //  eine Zahl liegt, die irgendwo hinpasst). Bei 0 fliegt sie los und bringt die oberen gleichen Muenzen dorthin, wo oben
  //  dieselbe Zahl liegt - am liebsten macht sie eine Schale voll. Danach zaehlt sie neu. G.tb[t] = Zaehler
  var TAUBE = 2;
  function taubeZiel(G, t) {
    var r = G.r[t];
    if (!r.length) return null;
    var v = r[r.length - 1];
    if (!(v > 0) || v === SCHL) return null;
    var k = gruppe(r), best = -1, bs = -1;
    for (var b = 0; b < G.r.length; b++) {
      if (b === t || dicht(G, b) || schwein(G, b) || G.ku[b] || G.ts[b] || G.wb[b] || G.tb[b]) continue;
      var rb = G.r[b];
      if (!rb.length || rb.length >= CAP || rb[rb.length - 1] !== v) continue;
      if (G.nur[b] && G.nur[b] !== v) continue;
      var n = Math.min(k, CAP - rb.length), s = rb.length + n === CAP ? 1000 : (rein(rb) === v ? 100 : 0) + rb.length + n;
      if (s > bs) { bs = s; best = b; }
    }
    return best < 0 ? null : { b: best, v: v, n: Math.min(k, CAP - G.r[best].length) };
  }
  function taubeFliegen(G, ev) {
    for (var t = 0; t < G.r.length; t++) {
      if (!G.tb[t] || dicht(G, t) || schwein(G, t)) continue;
      var z = taubeZiel(G, t);
      if (!z) continue;   // nichts zu bringen: sie wartet
      G.tb[t]--;
      if (G.tb[t] > 0) { ev.push({ typ: 'taubeZ', t: t, n: G.tb[t] }); continue; }
      G.r[t].length -= z.n;
      for (var j = 0; j < z.n; j++) G.r[z.b].push(z.v);
      G.tb[t] = TAUBE;
      ev.push({ typ: 'taube', a: t, b: z.b, n: z.n, v: z.v, nz: TAUBE });
      aufdecken(G, t, ev);
      if (G.su[z.b]) spieluhrDreh(G, z.b, ev);
    }
  }

  function hammer(G, t) {
    var r = G.r[t], n = gruppe(r);
    if (dicht(G, t) || schwein(G, t) || !n) return 0;
    r.length -= n;
    aufdecken(G, t, null);
    return n;
  }

  function extraSchacht(G) {
    if (G.ex >= 2) return false;
    schaleDazu(G); G.ex++;
    return true;
  }

  // Turbo „Aufräumen“: alles nach Zahlen sortieren (verdeckte drehen sich um), Regenbogen macht Zehner voll,
  // volle Zehner verschmelzen, sauber verteilen. Geschlossene Schalen, Sparschwein und Tresor bleiben, wie sie sind.
  function aufraeumen(G) {
    var ev = [], cnt = {}, t, i, v, maxV = 0, neuTop = false, rbs = 0, nf = 0, offen = [], weg = 0, schl = 0;
    for (t = 0; t < G.r.length; t++) {
      if (dicht(G, t) || schwein(G, t) || G.ku[t]) continue;   // Kueken-Schalen bleiben, wie sie sind
      offen.push(t);
      for (i = 0; i < G.r[t].length; i++) {
        var c = G.r[t][i];
        if (c === RB) { rbs++; continue; }
        if (c === SCHL) { schl++; continue; }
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
    // 14.12.: Verschmelzungen beim Aufräumen treffen auch den Endgegner und holen Kristalle
    if (nf && G.boss && G.boss.hp > 0) { G.boss.hp = Math.max(0, G.boss.hp - nf); ev.push({ typ: 'treffer', t: -1, hp: G.boss.hp }); }
    for (i = 0; i < nf && G.krN < G.krZ; i++) {
      for (t = 0; t < G.r.length && !G.kr[t]; t++);
      if (t >= G.r.length) break;
      G.kr[t] = 0; G.krN++;
      ev.push({ typ: 'kristall', t: t, n: G.krN, neu: -1, still: 1 });
    }
    if (neuTop) oeffne(G, ev);
    if (zielErreicht(G)) G.won = 1;
    else if (neuTop) {
      var lo = untergrenze(G);
      for (v in cnt) if (+v < lo) { weg += cnt[v]; delete cnt[v]; }
      for (t = 0; t < G.r.length; t++) { if (G.nur[t] && G.nur[t] < lo) G.nur[t] = lo; if (G.kb[t] && G.kb[t] < lo) G.kb[t] = korbWahl(G, 0); }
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
    while (schl-- > 0) { // der Schlüssel kommt obenauf, dahin, wo am wenigsten liegt
      var ko = -1;
      for (k = 0; k < offen.length; k++) { o = offen[k]; if (!G.nur[o] && G.r[o].length < CAP && (ko < 0 || G.r[o].length < G.r[ko].length)) ko = o; }
      if (ko >= 0) G.r[ko].push(SCHL);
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
    var best = null, bs = -1, a, b, c, eng = frei(G) <= 6;
    // Schlüssel liegt oben und der Tresor ist bereit: sofort hinein
    for (a = 0; a < G.r.length; a++) {
      var rk = G.r[a];
      if (dicht(G, a) || schwein(G, a) || G.hn[a] || !rk.length || rk[rk.length - 1] !== SCHL) continue;
      for (b = 0; b < G.r.length; b++) if (G.ts[b] && tresorBereit(G, b)) return { a: a, b: b };
    }
    for (a = 0; a < G.r.length; a++) {
      if (dicht(G, a) || schwein(G, a) || G.hn[a]) continue;   // aus dem Honigtopf geht nichts heraus
      var ra = G.r[a]; if (!ra.length) continue;
      var n = gruppe(ra), v = ra[ra.length - 1], ra0 = rein(ra), reinA = v !== RB && ra0 === v;
      for (b = 0; b < G.r.length; b++) {
        if (b === a || dicht(G, b)) continue;
        var rb = G.r[b], s = -1, platz = CAP - rb.length;
        if (G.wb[b]) { // Wunschbrunnen: lohnt sich fuer 3 gleiche aus einer gemischten Schale (oder wenn es eng wird)
          if (!kannZiehen(G, a, b)) continue;
          s = (ra0 < 0 ? 58 : eng ? 45 : 30) + v * 0.1;
          if (G.ku[a]) s += 40;
          if (s > bs) { bs = s; best = { a: a, b: b }; }
          continue;
        }
        if (schwein(G, b)) { // Sparschwein: nur, wenn es eng wird, und nur Krempel aus gemischten Schalen
          if (v === SCHL || v === RB || CAP - G.pf[b] <= 0) continue;
          if (G.kb[b]) { if (v !== G.kb[b]) continue; s = 70 + n; }   // Bestell-Korb: liefern ist das Ziel
          else if (G.auf === 'sparen') s = (ra0 >= 0 ? 8 : 30) + n;   // Sparschwein-Level: füttern ist das Ziel
          else if (G.auf === 'rettung' && G.ku[a]) s = 60 + n;   // Kueken-Rettung: weg mit dem Haufen auf dem Kueken
          else { if (!eng || ra0 >= 0) continue; s = 4 + n * 0.1; }
          if (s > bs) { bs = s; best = { a: a, b: b }; }
          continue;
        }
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
            s = 50 + (reinB ? 20 : 0) + nb + (reinA ? 5 : 0) + (reinB && G.kr[b] ? 8 : 0);
            if (reinB && rb.length + n === CAP) s = G.kr[b] ? 105 : 100;
          } else if (reinB) s = 90;
        }
        if (G.auf === 'sortier' && s >= 0 && v !== RB) {   // Sortier-Level: Schalen auf 6-9 gleiche bringen, nicht verschmelzen
          var lb = rb.length + Math.min(n, platz), reinNach = rb.length ? (rein(rb) === v || rein(rb) === RB) : true;
          if (reinNach && lb >= CAP) s = Math.min(s, 22);   // wuerde verschmelzen: eine sortierte Schale weniger
          else if (reinNach && lb >= SORT_MIN && !(rb.length >= SORT_MIN && reinB0(b))) s += 45;   // macht eine Schale fertig
          else if (reinNach && rb.length) s += 12;
          if (reinA && ra.length >= SORT_MIN && ra.length - n < SORT_MIN) s -= 50;   // nicht aus einer fertigen Schale nehmen
        }
        if (G.auf === 'rettung' && s >= 0) {   // Kueken-Rettung: aus der Kueken-Schale heraus ist gut, hinein schlecht
          if (G.ku[a]) s += ra.length <= n ? 120 : 45 - ra.length;
          if (G.ku[b] && !(rb.length + n >= CAP && (reinB0(b)))) s -= 60;
        }
        if (s > bs) { bs = s; best = { a: a, b: b }; }
      }
    }
    return best;
    function reinB0(b) { var w = rein(G.r[b]); return w === v || w === RB; }
  }
  // Nichts geht mehr: alle Schalen voll und kein Zug (auch nicht ins Sparschwein)
  function festgefahren(G) { return frei(G) === 0 && !besterZug(G); }

  function sim(lv, df, seed) {
    var G = neu(lv, df, seed == null ? 1 : seed), n = 0, still = 0, vs0 = -1;
    if (G.auf === 'knobel') {
      var offenR = []; for (var q = 0; q < G.r.length; q++) if (!dicht(G, q) && !schwein(G, q)) offenR.push(G.r[q]);
      var okK = knobelLoesbar(offenR, G.vsZ, 60000);
      return { gewonnen: okK, fest: !okK, zuege: 0, geben: 0, fusionen: G.vsZ, schalen: G.r.length, auf: G.auf, sekunden: 0 };
    }
    while (!G.won && n++ < 30000) {
      if (G.kf >= 0) kaeferFangen(G);   // den Glueckskaefer tippt jeder gleich an
      var z = besterZug(G);
      // wie ein Mensch: wer 60 Züge lang nur hin- und herschiebt, holt neue Münzen
      if (z && still < 60) { ziehen(G, z.a, z.b); still = G.vs === vs0 ? still + 1 : 0; vs0 = G.vs; }
      else if (frei(G) > 0) { geben(G); still = 0; }
      else break;
    }
    return { gewonnen: !!G.won, fest: !G.won, zuege: G.zg, geben: G.gb, fusionen: G.vs, schalen: G.r.length, auf: G.auf,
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
      aus.push({ level: lv, ziel: zielZahl(lv), auf: aufgabe(lv), quote: Math.round(100 * ok / seeds),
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
    pastell: [[20, 70, 74], [205, 60, 74], [130, 45, 70], [48, 85, 72], [280, 45, 76], [350, 65, 78], [175, 45, 66], [30, 40, 62], [235, 50, 78], [95, 45, 68], [320, 45, 70], [0, 0, 70]],
    // 14.12. abends: neue Sorten zum Freischalten bis weit über 1.000 Sterne (jede mit eigenem Muster auf der Fläche)
    meer: [[4, 78, 54], [200, 80, 50], [168, 65, 38], [46, 85, 58], [280, 50, 62], [128, 50, 50], [335, 78, 76], [222, 65, 32], [26, 90, 56], [186, 65, 70], [72, 50, 42], [40, 25, 88]],
    blume: [[340, 75, 62], [50, 95, 56], [270, 55, 64], [202, 72, 58], [14, 85, 56], [122, 46, 46], [318, 62, 74], [236, 58, 56], [0, 76, 48], [78, 58, 54], [292, 42, 40], [42, 45, 86]],
    stern: [[232, 62, 46], [46, 95, 54], [190, 72, 46], [330, 66, 58], [266, 56, 58], [140, 52, 42], [16, 82, 54], [205, 32, 70], [355, 72, 50], [62, 78, 48], [176, 58, 34], [50, 30, 90]],
    herbst: [[24, 86, 50], [44, 92, 50], [6, 70, 42], [82, 48, 40], [32, 52, 34], [348, 56, 38], [56, 82, 62], [14, 62, 62], [102, 34, 52], [30, 38, 62], [282, 26, 38], [44, 32, 84]],
    schatz: [[355, 76, 46], [216, 76, 46], [146, 62, 36], [276, 56, 46], [190, 76, 40], [26, 86, 50], [330, 66, 54], [54, 86, 48], [0, 0, 22], [100, 56, 40], [242, 42, 30], [40, 20, 90]],
    perle: [[0, 58, 82], [200, 62, 72], [122, 42, 72], [48, 80, 70], [282, 45, 78], [172, 50, 62], [330, 62, 68], [26, 70, 72], [232, 52, 74], [88, 45, 66], [300, 28, 58], [40, 15, 94]],
    // 14.12. nachts: noch mehr Sorten für ganz weit hinten (ab 3.000 Sternen)
    herz: [[350, 78, 58], [200, 70, 56], [45, 90, 56], [300, 55, 60], [0, 70, 40], [160, 50, 44], [20, 90, 62], [330, 70, 76], [250, 50, 58], [80, 55, 48], [340, 45, 32], [30, 35, 88]],
    pfote: [[28, 60, 52], [205, 65, 55], [90, 45, 48], [350, 65, 62], [45, 80, 58], [260, 40, 58], [15, 55, 38], [175, 50, 44], [330, 50, 74], [60, 30, 40], [220, 35, 32], [35, 30, 86]],
    klee: [[130, 55, 44], [45, 90, 55], [200, 70, 52], [0, 72, 56], [280, 50, 60], [95, 60, 58], [25, 88, 56], [170, 60, 36], [320, 60, 66], [60, 70, 44], [240, 45, 36], [110, 25, 86]],
    mond: [[230, 60, 48], [48, 90, 60], [190, 65, 44], [270, 50, 62], [210, 40, 70], [340, 60, 58], [160, 45, 40], [30, 80, 60], [250, 35, 30], [55, 40, 74], [200, 70, 28], [45, 25, 90]],
    krone: [[48, 90, 52], [350, 70, 46], [220, 70, 50], [140, 55, 38], [280, 50, 52], [20, 85, 55], [190, 65, 42], [330, 60, 66], [60, 60, 40], [260, 35, 34], [10, 45, 30], [45, 40, 86]],
    flocke: [[200, 75, 58], [260, 55, 66], [180, 60, 46], [330, 55, 70], [220, 40, 36], [160, 45, 62], [240, 70, 56], [190, 30, 76], [280, 40, 46], [205, 85, 40], [170, 30, 30], [200, 30, 92]],
    // 14.12. nachts: zehn Sorten für ganz, ganz weit hinten (16.000 bis 120.000 Sterne)
    sonne: [[45, 95, 55], [205, 75, 52], [15, 85, 55], [130, 50, 45], [280, 50, 58], [55, 90, 48], [350, 70, 58], [185, 65, 40], [30, 90, 62], [240, 55, 55], [90, 55, 45], [48, 40, 86]],
    note: [[265, 55, 55], [195, 80, 48], [340, 70, 58], [45, 90, 55], [150, 50, 42], [220, 70, 62], [10, 80, 55], [290, 45, 40], [175, 60, 58], [30, 85, 48], [245, 40, 34], [260, 25, 86]],
    anker: [[210, 70, 40], [0, 72, 52], [195, 60, 60], [45, 85, 55], [160, 50, 40], [230, 45, 62], [20, 85, 55], [180, 65, 34], [340, 60, 66], [90, 45, 48], [215, 40, 28], [200, 25, 88]],
    falterm: [[300, 60, 62], [195, 85, 55], [50, 95, 58], [140, 55, 48], [20, 90, 60], [260, 65, 64], [175, 60, 42], [340, 80, 66], [90, 60, 50], [225, 70, 50], [30, 60, 40], [320, 30, 88]],
    pilz: [[0, 75, 48], [30, 70, 50], [110, 40, 42], [45, 80, 60], [200, 50, 50], [340, 50, 62], [80, 45, 36], [20, 45, 66], [160, 40, 46], [270, 35, 52], [25, 50, 30], [40, 30, 88]],
    fisch: [[190, 80, 48], [25, 90, 55], [150, 60, 42], [50, 90, 58], [210, 65, 62], [340, 65, 60], [170, 55, 32], [270, 50, 60], [100, 50, 48], [0, 70, 46], [230, 55, 36], [185, 30, 88]],
    schluessel: [[42, 80, 50], [215, 45, 55], [10, 65, 48], [150, 40, 42], [280, 40, 55], [30, 85, 62], [195, 55, 40], [350, 55, 62], [75, 45, 46], [240, 35, 36], [20, 40, 32], [45, 35, 86]],
    segel: [[205, 80, 55], [0, 75, 55], [48, 92, 58], [170, 60, 40], [230, 60, 64], [20, 85, 52], [140, 45, 46], [320, 55, 62], [190, 70, 34], [60, 60, 46], [260, 40, 40], [210, 30, 90]],
    diamant: [[190, 80, 58], [330, 70, 60], [260, 60, 62], [150, 65, 45], [45, 90, 58], [0, 75, 50], [215, 80, 50], [110, 55, 55], [290, 55, 42], [175, 70, 36], [230, 45, 30], [200, 20, 92]],
    kompass: [[25, 80, 50], [205, 70, 48], [50, 85, 55], [140, 45, 40], [0, 65, 45], [230, 55, 62], [170, 55, 48], [300, 40, 58], [90, 50, 42], [35, 55, 66], [220, 45, 30], [40, 30, 86]]
  };
  // 14.12. nachts: Bildchen der zehn späten Sorten – je [Pfad (Mitte 0,0, Größe s), füllen?]
  function ellPfad(x, cx, cy, a, b, rot) { x.moveTo(cx + a * Math.cos(rot), cy + a * Math.sin(rot)); x.ellipse(cx, cy, a, b, rot, 0, 6.2832); }
  var MUSTER2 = {
    sonne: [function (x, s) { // Sonne mit acht Strahlen
      x.moveTo(s * 0.32, 0); x.arc(0, 0, s * 0.32, 0, 6.2832);
      for (var i = 0; i < 8; i++) {
        var a = i * Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a);
        x.moveTo(ca * s * 0.45 - sa * s * 0.11, sa * s * 0.45 + ca * s * 0.11); x.lineTo(ca * s * 0.95, sa * s * 0.95); x.lineTo(ca * s * 0.45 + sa * s * 0.11, sa * s * 0.45 - ca * s * 0.11); x.closePath();
      }
    }, true],
    note: [function (x, s) { // zwei verbundene Musiknoten
      ellPfad(x, -s * 0.42, s * 0.52, s * 0.24, s * 0.17, -0.4); ellPfad(x, s * 0.38, s * 0.36, s * 0.24, s * 0.17, -0.4);
      x.rect(-s * 0.24, -s * 0.5, s * 0.09, s * 1.0); x.rect(s * 0.56, -s * 0.66, s * 0.09, s * 1.0);
      x.moveTo(-s * 0.24, -s * 0.5); x.lineTo(s * 0.65, -s * 0.66); x.lineTo(s * 0.65, -s * 0.42); x.lineTo(-s * 0.24, -s * 0.26); x.closePath();
    }, true],
    anker: [function (x, s) { // Schiffsanker
      x.moveTo(s * 0.15, -s * 0.66); x.arc(0, -s * 0.66, s * 0.15, 0, 6.2832);
      x.moveTo(0, -s * 0.51); x.lineTo(0, s * 0.78);
      x.moveTo(-s * 0.36, -s * 0.3); x.lineTo(s * 0.36, -s * 0.3);
      x.moveTo(-s * 0.7, s * 0.22); x.quadraticCurveTo(-s * 0.55, s * 0.8, 0, s * 0.8); x.quadraticCurveTo(s * 0.55, s * 0.8, s * 0.7, s * 0.22);
      x.moveTo(-s * 0.86, s * 0.36); x.lineTo(-s * 0.7, s * 0.2); x.lineTo(-s * 0.52, s * 0.32);
      x.moveTo(s * 0.86, s * 0.36); x.lineTo(s * 0.7, s * 0.2); x.lineTo(s * 0.52, s * 0.32);
    }, false],
    falterm: [function (x, s) { // Schmetterling
      ellPfad(x, -s * 0.4, -s * 0.24, s * 0.38, s * 0.28, -0.5); ellPfad(x, s * 0.4, -s * 0.24, s * 0.38, s * 0.28, 0.5);
      ellPfad(x, -s * 0.3, s * 0.32, s * 0.26, s * 0.2, 0.5); ellPfad(x, s * 0.3, s * 0.32, s * 0.26, s * 0.2, -0.5);
      ellPfad(x, 0, 0.02 * s, s * 0.08, s * 0.52, 0);
    }, true],
    pilz: [function (x, s) { // Glückspilz
      x.moveTo(-s * 0.86, -s * 0.04); x.bezierCurveTo(-s * 0.86, -s * 0.9, s * 0.86, -s * 0.9, s * 0.86, -s * 0.04); x.quadraticCurveTo(0, s * 0.12, -s * 0.86, -s * 0.04); x.closePath();
      x.moveTo(-s * 0.22, s * 0.04); x.lineTo(s * 0.22, s * 0.04); x.quadraticCurveTo(s * 0.3, s * 0.6, s * 0.2, s * 0.78); x.lineTo(-s * 0.2, s * 0.78); x.quadraticCurveTo(-s * 0.3, s * 0.6, -s * 0.22, s * 0.04); x.closePath();
    }, true],
    fisch: [function (x, s) { // kleiner Fisch
      ellPfad(x, -s * 0.14, 0, s * 0.6, s * 0.36, 0);
      x.moveTo(s * 0.44, 0); x.lineTo(s * 0.88, s * 0.4); x.quadraticCurveTo(s * 0.72, 0, s * 0.88, -s * 0.4); x.closePath();
    }, true],
    schluessel: [function (x, s) { // alter Schlüssel
      x.rotate(-0.5);
      x.moveTo(-s * 0.36, 0); x.arc(-s * 0.6, 0, s * 0.24, 0, 6.2832);
      x.moveTo(-s * 0.36, 0); x.lineTo(s * 0.86, 0);
      x.moveTo(s * 0.56, 0); x.lineTo(s * 0.56, s * 0.3); x.moveTo(s * 0.78, 0); x.lineTo(s * 0.78, s * 0.24);
    }, false],
    segel: [function (x, s) { // Segelboot
      x.moveTo(-s * 0.8, s * 0.42); x.lineTo(s * 0.8, s * 0.42); x.lineTo(s * 0.55, s * 0.74); x.lineTo(-s * 0.55, s * 0.74); x.closePath();
      x.moveTo(-s * 0.06, -s * 0.82); x.lineTo(-s * 0.06, s * 0.32); x.lineTo(-s * 0.68, s * 0.32); x.closePath();
      x.moveTo(s * 0.06, -s * 0.6); x.lineTo(s * 0.62, s * 0.32); x.lineTo(s * 0.06, s * 0.32); x.closePath();
    }, true],
    diamant: [function (x, s) { // geschliffener Diamant
      x.moveTo(-s * 0.78, -s * 0.2); x.lineTo(-s * 0.42, -s * 0.6); x.lineTo(s * 0.42, -s * 0.6); x.lineTo(s * 0.78, -s * 0.2); x.lineTo(0, s * 0.78); x.closePath();
      x.moveTo(-s * 0.78, -s * 0.2); x.lineTo(s * 0.78, -s * 0.2);
      x.moveTo(-s * 0.42, -s * 0.6); x.lineTo(-s * 0.18, -s * 0.2); x.lineTo(0, -s * 0.6); x.lineTo(s * 0.18, -s * 0.2); x.lineTo(s * 0.42, -s * 0.6);
      x.moveTo(-s * 0.18, -s * 0.2); x.lineTo(0, s * 0.78); x.lineTo(s * 0.18, -s * 0.2);
    }, false],
    kompass: [function (x, s) { // Windrose
      var i, a, r;
      for (i = 0; i < 8; i++) { a = -Math.PI / 2 + i * Math.PI / 4; r = i % 2 ? s * 0.2 : s * 0.98; if (i) x.lineTo(Math.cos(a) * r, Math.sin(a) * r); else x.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      x.closePath();
      for (i = 0; i < 8; i++) { a = -Math.PI / 4 + i * Math.PI / 4; r = i % 2 ? s * 0.16 : s * 0.58; if (i) x.lineTo(Math.cos(a) * r, Math.sin(a) * r); else x.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      x.closePath();
    }, true]
  };
  // Muster der neuen Sorten (zart, damit die Zahl immer gut lesbar bleibt)
  function maleMuster(x, sorte, rx, cy, ry, c) {
    var i, a, d = Math.max(0.8, ry * 0.045);
    // geprägt wie auf echten Münzen: erst ein dunkler Schatten (leicht versetzt), dann heller Glanz darüber
    function praege(pfad, fuellen, breite) {
      for (var k = 0; k < 2; k++) {
        x.save();
        if (!k) x.translate(d, d);
        pfad();
        var farbe = k ? 'rgba(255,255,255,.5)' : hsl(c, -34, 0.55);
        if (fuellen) { x.fillStyle = farbe; x.fill(); } else { x.strokeStyle = farbe; x.lineWidth = breite; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(); }
        x.restore();
      }
    }
    x.save();
    if (sorte === 'meer') { // drei Wellen
      praege(function () {
        x.beginPath();
        for (i = 0; i < 3; i++) {
          var wy = cy + ry * (0.08 + i * 0.27), amp = ry * 0.09;
          x.moveTo(rx * 0.1, wy);
          for (a = 0; a <= 4; a++) x.quadraticCurveTo(rx * (0.1 + a * 0.45 + 0.22), wy + (a % 2 ? amp : -amp), rx * (0.1 + (a + 1) * 0.45), wy);
        }
      }, false, Math.max(1.2, ry * 0.08));
    } else if (sorte === 'blume') { // Blüte mit sechs Blättern
      praege(function () {
        x.translate(rx, cy); x.scale(1, ry / rx); x.beginPath();
        for (i = 0; i < 6; i++) { var w = i * Math.PI / 3, ex = Math.sin(w) * rx * 0.38, ey = -Math.cos(w) * rx * 0.38; x.moveTo(ex + rx * 0.17, ey); x.ellipse(ex, ey, rx * 0.17, rx * 0.17, 0, 0, 6.2832); }
      }, true);
    } else if (sorte === 'stern') { // großer Stern
      praege(function () {
        x.translate(rx, cy); x.scale(1, ry / rx); x.beginPath();
        for (i = 0; i < 10; i++) { a = -Math.PI / 2 + i * Math.PI / 5; var rr = i % 2 ? rx * 0.27 : rx * 0.64; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
        x.closePath();
      }, true);
    } else if (sorte === 'herbst') { // Blatt mit Mittelrippe
      praege(function () {
        x.translate(rx, cy); x.scale(1, ry / rx); x.rotate(-0.6); x.beginPath();
        x.moveTo(0, -rx * 0.66); x.quadraticCurveTo(rx * 0.55, -rx * 0.1, 0, rx * 0.6); x.quadraticCurveTo(-rx * 0.55, -rx * 0.1, 0, -rx * 0.66);
      }, true);
    } else if (sorte === 'herz') { // Herz
      praege(function () {
        var s = rx * 0.52;
        x.translate(rx, cy + ry * 0.04); x.scale(1, ry / rx); x.beginPath();
        x.moveTo(0, s * 0.85); x.bezierCurveTo(-s * 1.35, s * 0.0, -s * 0.7, -s * 1.0, 0, -s * 0.38);
        x.bezierCurveTo(s * 0.7, -s * 1.0, s * 1.35, s * 0.0, 0, s * 0.85); x.closePath();
      }, true);
    } else if (sorte === 'pfote') { // Hundepfote: großer Ballen und vier Zehen
      praege(function () {
        var s = rx * 0.6;
        x.translate(rx, cy); x.scale(1, ry / rx); x.beginPath();
        x.ellipse(0, s * 0.3, s * 0.4, s * 0.32, 0, 0, 6.2832);
        [[-0.56, -0.18, 0.17], [-0.2, -0.56, 0.18], [0.2, -0.56, 0.18], [0.56, -0.18, 0.17]].forEach(function (z) { x.moveTo(z[0] * s + z[2] * s, z[1] * s); x.ellipse(z[0] * s, z[1] * s, z[2] * s, z[2] * s * 1.2, 0, 0, 6.2832); });
      }, true);
    } else if (sorte === 'klee') { // vierblättriges Kleeblatt mit Stiel
      praege(function () {
        var s = rx * 0.56;
        x.translate(rx, cy - ry * 0.04); x.scale(1, ry / rx); x.rotate(0.3); x.beginPath();
        for (i = 0; i < 4; i++) { a = i * Math.PI / 2 + Math.PI / 4; var bx = Math.cos(a) * s * 0.36, by = Math.sin(a) * s * 0.36; x.moveTo(bx + s * 0.3, by); x.arc(bx, by, s * 0.3, 0, 6.2832); }
        x.moveTo(-s * 0.05, s * 0.3); x.lineTo(s * 0.05, s * 0.3); x.lineTo(s * 0.12, s * 0.98); x.lineTo(s * 0.02, s * 0.98); x.closePath();
      }, true);
    } else if (sorte === 'mond') { // Mondsichel
      praege(function () {
        var R = rx * 0.56, d = R * 0.45, r = R * 0.85, t1 = 1.0078, t2 = 1.4726;
        x.translate(rx - R * 0.12, cy); x.scale(1, ry / rx); x.rotate(-0.35); x.beginPath();
        x.arc(0, 0, R, t1, 6.2832 - t1, false); x.arc(d, 0, r, -t2, t2, true); x.closePath();
      }, true);
    } else if (sorte === 'krone') { // Krone mit drei Zacken
      praege(function () {
        var s = rx * 0.56;
        x.translate(rx, cy); x.scale(1, ry / rx); x.beginPath();
        x.moveTo(-s, s * 0.45); x.lineTo(-s, -s * 0.35); x.lineTo(-s * 0.5, s * 0.02); x.lineTo(0, -s * 0.6); x.lineTo(s * 0.5, s * 0.02); x.lineTo(s, -s * 0.35); x.lineTo(s, s * 0.45); x.closePath();
      }, true);
    } else if (sorte === 'flocke') { // Schneeflocke
      praege(function () {
        var s = rx * 0.6;
        x.translate(rx, cy); x.scale(1, ry / rx); x.beginPath();
        for (i = 0; i < 6; i++) {
          a = i * Math.PI / 3; var ca = Math.cos(a), sa = Math.sin(a);
          x.moveTo(0, 0); x.lineTo(ca * s, sa * s);
          var mx = ca * s * 0.6, my = sa * s * 0.6;
          x.moveTo(mx, my); x.lineTo(mx + Math.cos(a + 0.7) * s * 0.26, my + Math.sin(a + 0.7) * s * 0.26);
          x.moveTo(mx, my); x.lineTo(mx + Math.cos(a - 0.7) * s * 0.26, my + Math.sin(a - 0.7) * s * 0.26);
        }
      }, false, Math.max(1.2, ry * 0.075));
    } else if (MUSTER2[sorte]) { // 14.12. nachts: die zehn Sorten für ganz weit hinten
      var M2 = MUSTER2[sorte];
      praege(function () {
        x.translate(rx, cy); x.scale(1, ry / rx); x.beginPath();
        M2[0](x, rx * 0.6);
      }, M2[1], Math.max(1.2, ry * 0.08));
    } else if (sorte === 'perle') { // Perlmutt-Schimmer
      var g = x.createLinearGradient(0, cy - ry, rx * 2, cy + ry);
      g.addColorStop(0, 'rgba(255,170,220,.28)'); g.addColorStop(0.35, 'rgba(170,230,255,.24)'); g.addColorStop(0.7, 'rgba(255,245,170,.26)'); g.addColorStop(1, 'rgba(190,255,210,.24)');
      x.fillStyle = g; x.fillRect(0, cy - ry, rx * 2, ry * 2);
    }
    x.restore();
  }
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
    var rb = v === RB, vd = v < 0, ky = v === SCHL; // Regenbogen-Münze / verdeckte Münze / Schlüssel-Münze
    if (rb || vd || ky) sorte = 'klassisch';
    var c = rb ? [45, 30, 86] : vd ? [32, 24, 50] : ky ? [44, 96, 54] : farbe(v, sorte), cy = ry + th, i, a, g, lw = Math.max(0.6, ry * 0.025);
    var cR = sorte === 'schatz' ? [44, 88, 54] : c; // Schatz-Münzen: Goldrand, bunte Mitte
    // --- oberer Rand (Mantel), schaut über der Fläche hervor ---
    g = x.createLinearGradient(0, 0, 0, th * 2 + 2);
    g.addColorStop(0, hsl(cR, 26)); g.addColorStop(0.5, hsl(cR, 2)); g.addColorStop(1, hsl(cR, -30));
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
    x.strokeStyle = hsl(cR, -52, 0.95); x.lineWidth = Math.max(1.2, ry * 0.045);
    x.beginPath(); x.ellipse(rx, ry, rx - 0.6, ry - 0.6, 0, Math.PI, Math.PI * 2); x.stroke();
    // --- Fläche: erhöhter Rand, vertieftes Feld ---
    g = x.createLinearGradient(0, th, rx * 2, th + ry * 2);
    g.addColorStop(0, hsl(cR, 30)); g.addColorStop(0.5, hsl(cR, 12)); g.addColorStop(1, hsl(cR, -8));
    x.beginPath(); x.ellipse(rx, cy, rx - 0.3, ry - 0.3, 0, 0, 6.2832);
    x.fillStyle = g; x.fill();
    x.strokeStyle = hsl(cR, -42); x.lineWidth = Math.max(1, ry * 0.03); x.stroke();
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
    } else if (!rb && !vd && !ky) maleMuster(x, sorte, rx, cy, ry, c);
    x.restore();
    // 14.12.: Perlkreis wie bei echten Münzen (zwischen Rand und Feld) und ein weicher Lichtstreifen – wirkt wie Metall
    if (sorte !== 'bonbon' && ry > 9) {
      var np = Math.max(16, Math.min(34, Math.round(ry * 0.9))), pr = Math.max(0.7, ry * 0.034);
      for (i = 0; i < np; i++) {
        a = i * 6.2832 / np;
        var ppx = rx + Math.cos(a) * rx * 0.835, ppy = cy + Math.sin(a) * ry * 0.835;
        x.fillStyle = hsl(cR, -36, 0.55); x.beginPath(); x.arc(ppx + pr * 0.35, ppy + pr * 0.45, pr, 0, 6.2832); x.fill();
        x.fillStyle = hsl(cR, 34, 0.95); x.beginPath(); x.arc(ppx, ppy, pr, 0, 6.2832); x.fill();
      }
    }
    x.save(); x.beginPath(); x.ellipse(rx, cy, rx - 0.3, ry - 0.3, 0, 0, 6.2832); x.clip();
    g = x.createLinearGradient(0, th, rx * 2, th + ry * 2);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.3, 'rgba(255,255,255,0)'); g.addColorStop(0.38, 'rgba(255,255,255,.26)');
    g.addColorStop(0.46, 'rgba(255,255,255,0)'); g.addColorStop(0.56, 'rgba(255,255,255,.1)'); g.addColorStop(0.62, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.1)');
    x.fillStyle = g; x.fillRect(0, th, rx * 2, ry * 2);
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
    if (ky) { // statt einer Zahl ein Schlüssel
      var kz = band ? Math.min(fs * 0.9, ry * 0.8) : ry * 1.05;
      x.save(); x.translate(rx, ny); x.rotate(-0.5); x.lineCap = 'round'; x.lineJoin = 'round';
      for (var pass = 0; pass < 2; pass++) {
        x.strokeStyle = pass ? '#6a3a04' : 'rgba(255,250,220,.9)'; x.lineWidth = Math.max(1.6, kz * 0.13) + (pass ? 0 : 2);
        x.save(); if (!pass) x.translate(0.6, 0.8);
        x.beginPath(); x.arc(-kz * 0.3, 0, kz * 0.17, 0, 6.2832);
        x.moveTo(-kz * 0.13, 0); x.lineTo(kz * 0.42, 0); x.moveTo(kz * 0.3, 0); x.lineTo(kz * 0.3, kz * 0.16); x.moveTo(kz * 0.4, 0); x.lineTo(kz * 0.4, kz * 0.12);
        x.stroke(); x.restore();
      }
      x.restore();
      return;
    }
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
    if (v === SCHL) return '<span class="mt-mini" style="background:radial-gradient(circle at 35% 30%,#fff3b0,#f4c030 60%,#b77a0a)">' +
      '<svg viewBox="0 0 24 24" width="1.1em" height="1.1em" aria-hidden="true"><g transform="rotate(-30 12 12)" fill="none" stroke="#6a3a04" stroke-width="2.6" stroke-linecap="round"><circle cx="7" cy="12" r="3.4"/><path d="M10.4 12h9M17 12v3M19.4 12v2.4"/></g></svg></span>';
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
     2b. WELTEN UND KULISSEN
     14.12.: Jede Welt hat ein eigenes, selbst gemaltes Bild (kein Laden, kein Netz). Gemalt wird nur beim Wechsel der
     Welt oder der Größe – danach steht es still (Akku, „Spielfeld ruhig“).
     ===================================================================== */
  // stoff = Schalen-Rand [Glanz, hell, mittel, dunkel, innen] · brett = Regalbrett [Glanz, hell, dunkel]
  // schatz = Sammelstück fürs Album, das der Endgegner der Welt hergibt
  var METALL = {
    gold: ['#fff7cf', '#f4d06a', '#c9952c', '#6e4a0e', '#3a2408'],
    messing: ['#fff2c0', '#e6c27a', '#b08a3a', '#5e4214', '#2e1f08'],
    kupfer: ['#ffe6d2', '#eea878', '#b9683a', '#63300f', '#33170a'],
    silber: ['#ffffff', '#e2e8f2', '#a3afc2', '#4d5870', '#1c2434'],
    holz: ['#ffe2b0', '#c98d55', '#8a5426', '#4a2a10', '#22120a'],
    stein: ['#f2efe8', '#b9b2a6', '#857d70', '#3f3a33', '#1e1b17'],
    eis: ['#ffffff', '#cdeeff', '#86c6ea', '#2f6c96', '#12324c'],
    rosa: ['#fff0f6', '#ffb8d6', '#e06a9e', '#7a2450', '#3a0f26'],
    jade: ['#f0fff6', '#9fe3bf', '#3f9f72', '#17523a', '#0a2a1c'],
    lila: ['#f6eaff', '#cfa8f0', '#8f5cc6', '#41216a', '#1e0f33']
  };
  var BRETT = {
    holz: ['#f3c78a', '#a8692f', '#4a2a10'], dunkel: ['#c98d55', '#6a3a16', '#2a1608'], stein: ['#d8d2c6', '#8e867a', '#3f3a33'],
    eis: ['#ffffff', '#9fd3f2', '#3a7aa6'], gold: ['#fff1b0', '#d4a238', '#6e4a0e'], koralle: ['#ffd2c2', '#e07a5f', '#7a2a1c'],
    zucker: ['#fff0f6', '#ff9ac6', '#a3326a'], jade: ['#c8f5dc', '#3f9f72', '#17523a'], weltall: ['#d6dcff', '#5560a8', '#1c2050']
  };
  var THEMEN = [
    { id: 'stube', name: 'Gemütliche Stube', sym: '🏡', stoff: 'messing', brett: 'holz', schatz: 'Omas Silberlöffel', ssym: '🥄' },
    { id: 'markt', name: 'Wochenmarkt', sym: '🧺', stoff: 'kupfer', brett: 'holz', schatz: 'Goldene Waage', ssym: '⚖️' },
    { id: 'bucht', name: 'Piratenbucht', sym: '⚓', stoff: 'messing', brett: 'dunkel', schatz: 'Piraten-Kompass', ssym: '🧭' },
    { id: 'wueste', name: 'Wüstenbasar', sym: '🐪', stoff: 'kupfer', brett: 'holz', schatz: 'Wunderlampe', ssym: '🏺' },
    { id: 'pyramide', name: 'Pharaonengrab', sym: '🔺', stoff: 'gold', brett: 'stein', schatz: 'Goldener Skarabäus', ssym: '🐞' },
    { id: 'fjord', name: 'Wikinger-Fjord', sym: '⛵', stoff: 'silber', brett: 'dunkel', schatz: 'Wikinger-Horn', ssym: '📯' },
    { id: 'zauberwald', name: 'Zauberwald', sym: '🍄', stoff: 'jade', brett: 'holz', schatz: 'Glitzer-Eichel', ssym: '🌰' },
    { id: 'drachen', name: 'Drachenhöhle', sym: '🐉', stoff: 'gold', brett: 'stein', schatz: 'Drachenei', ssym: '🥚' },
    { id: 'meer', name: 'Unterwasser-Schatz', sym: '🐠', stoff: 'silber', brett: 'koralle', schatz: 'Perlmuschel', ssym: '🐚' },
    { id: 'mine', name: 'Kristallmine', sym: '💎', stoff: 'silber', brett: 'dunkel', schatz: 'Riesen-Kristall', ssym: '💎' },
    { id: 'schloss', name: 'Königsschloss', sym: '🏰', stoff: 'gold', brett: 'stein', schatz: 'Königskrone', ssym: '👑' },
    { id: 'wolken', name: 'Wolkenreich', sym: '☁️', stoff: 'silber', brett: 'eis', schatz: 'Sonnenstrahl im Glas', ssym: '☀️' },
    { id: 'winter', name: 'Winterdorf', sym: '⛄', stoff: 'silber', brett: 'holz', schatz: 'Schneekugel', ssym: '🔮' },
    { id: 'suesses', name: 'Zuckerland', sym: '🍭', stoff: 'rosa', brett: 'zucker', schatz: 'Riesen-Lutscher', ssym: '🍭' },
    { id: 'rummel', name: 'Rummelplatz', sym: '🎡', stoff: 'gold', brett: 'holz', schatz: 'Goldenes Karussellpferd', ssym: '🎠' },
    { id: 'dschungel', name: 'Dschungeltempel', sym: '🌴', stoff: 'jade', brett: 'stein', schatz: 'Jade-Äffchen', ssym: '🐒' },
    { id: 'gletscher', name: 'Gletscherbucht', sym: '🏔️', stoff: 'eis', brett: 'eis', schatz: 'Eisstern', ssym: '❄️' },
    { id: 'vulkan', name: 'Vulkaninsel', sym: '🌋', stoff: 'kupfer', brett: 'stein', schatz: 'Feuer-Rubin', ssym: '🔥' },
    { id: 'palast', name: 'Märchenpalast', sym: '🕌', stoff: 'gold', brett: 'gold', schatz: 'Wunderteppich', ssym: '🌙' },
    { id: 'zwerge', name: 'Zwergenstollen', sym: '⛏️', stoff: 'kupfer', brett: 'dunkel', schatz: 'Zwergen-Laterne', ssym: '🏮' },
    { id: 'leuchtturm', name: 'Leuchtturmküste', sym: '🗼', stoff: 'messing', brett: 'holz', schatz: 'Flaschenpost', ssym: '📜' },
    { id: 'fruehling', name: 'Blumenwiese', sym: '🌷', stoff: 'messing', brett: 'holz', schatz: 'Goldene Biene', ssym: '🐝' },
    { id: 'herbst', name: 'Herbstwald', sym: '🍁', stoff: 'kupfer', brett: 'holz', schatz: 'Glücks-Kastanie', ssym: '🍁' },
    // 14.12. nachts: 8 neue Welten – die erste Reise dauert jetzt 32 Welten (640 Level), die Sternenreise bleibt das Ende
    { id: 'bauernhof', name: 'Bauernhof', sym: '🚜', stoff: 'kupfer', brett: 'holz', schatz: 'Goldene Kuhglocke', ssym: '🔔' },
    { id: 'kirschgarten', name: 'Kirschblütengarten', sym: '🌸', stoff: 'rosa', brett: 'holz', schatz: 'Porzellan-Teeschale', ssym: '🍵' },
    { id: 'savanne', name: 'Savanne', sym: '🦒', stoff: 'gold', brett: 'holz', schatz: 'Löwen-Amulett', ssym: '🦁' },
    { id: 'lagune', name: 'Lagunenstadt', sym: '🛶', stoff: 'gold', brett: 'stein', schatz: 'Goldene Maske', ssym: '🎭' },
    { id: 'bibliothek', name: 'Zauberbibliothek', sym: '📚', stoff: 'messing', brett: 'dunkel', schatz: 'Zauberbuch', ssym: '📖' },
    { id: 'lavendel', name: 'Lavendelfeld', sym: '🦋', stoff: 'lila', brett: 'holz', schatz: 'Lavendel-Herz', ssym: '💜' },
    { id: 'nordlicht', name: 'Nordlicht-Tundra', sym: '🌌', stoff: 'eis', brett: 'eis', schatz: 'Silberschlitten', ssym: '🛷' },
    { id: 'mondstation', name: 'Mondstation', sym: '🌙', stoff: 'silber', brett: 'weltall', schatz: 'Mondstein', ssym: '🌕' },
    { id: 'weltall', name: 'Sternenreise', sym: '🚀', stoff: 'lila', brett: 'weltall', schatz: 'Sternschnuppe', ssym: '🌠' }
  ];
  // 14.12. nachts: acht ganz neue Welten – ab Reise 5 (Level 2.561) ersetzen sie auf jeder Reise 8 der 32 bekannten Welten
  //  (jedes Mal andere; die Sternenreise bleibt immer das Finale). So sieht man auch nach Level 2.560 noch Neues.
  var THEMEN_NEU = [
    { id: 'dino', name: 'Dino-Tal', sym: '🦕', stoff: 'jade', brett: 'stein', schatz: 'Versteinerte Schnecke', ssym: '🐌', neu: 1 },
    { id: 'ballon', name: 'Ballonhimmel', sym: '🎈', stoff: 'messing', brett: 'holz', schatz: 'Messing-Fernrohr', ssym: '🔭', neu: 1 },
    { id: 'stadt', name: 'Lichterstadt', sym: '🌃', stoff: 'silber', brett: 'dunkel', schatz: 'Goldener Stadtschlüssel', ssym: '🗝️', neu: 1 },
    { id: 'western', name: 'Goldgräberstadt', sym: '🌵', stoff: 'kupfer', brett: 'holz', schatz: 'Sheriffstern', ssym: '⭐', neu: 1 },
    { id: 'tempel', name: 'Säulentempel', sym: '🏛️', stoff: 'gold', brett: 'stein', schatz: 'Goldener Lorbeerkranz', ssym: '🌿', neu: 1 },
    { id: 'baumhaus', name: 'Baumhausdorf', sym: '🌳', stoff: 'jade', brett: 'holz', schatz: 'Holz-Eule', ssym: '🦉', neu: 1 },
    { id: 'wasserfall', name: 'Regenbogental', sym: '🌈', stoff: 'eis', brett: 'stein', schatz: 'Tautropfen-Perle', ssym: '💧', neu: 1 },
    { id: 'spielzeug', name: 'Spielzeugland', sym: '🚂', stoff: 'rosa', brett: 'holz', schatz: 'Goldener Teddy', ssym: '🐻', neu: 1 }
  ];
  // 14.12. nachts: zweite Welle – ab Reise 7 noch einmal acht neue Welten (dann sind 16 der 32 Welten jeder Reise neu)
  var THEMEN_NEU2 = [
    { id: 'bambus', name: 'Bambuswald', sym: '🎋', stoff: 'jade', brett: 'holz', schatz: 'Jade-Panda', ssym: '🐼', neu: 2 },
    { id: 'muehle', name: 'Windmühlenland', sym: '🌾', stoff: 'kupfer', brett: 'holz', schatz: 'Goldene Tulpe', ssym: '🌷', neu: 2 },
    { id: 'oper', name: 'Opernhaus', sym: '🎭', stoff: 'gold', brett: 'dunkel', schatz: 'Goldene Geige', ssym: '🎻', neu: 2 },
    { id: 'werkstatt', name: 'Erfinderwerkstatt', sym: '💡', stoff: 'messing', brett: 'dunkel', schatz: 'Goldenes Zahnrad', ssym: '⚙️', neu: 2 },
    { id: 'alm', name: 'Bergsee', sym: '⛰️', stoff: 'silber', brett: 'holz', schatz: 'Silbernes Edelweiß', ssym: '🌼', neu: 2 },
    { id: 'flamingo', name: 'Flamingosee', sym: '🦩', stoff: 'rosa', brett: 'holz', schatz: 'Goldene Feder', ssym: '🪶', neu: 2 },
    { id: 'weihnacht', name: 'Weihnachtsmarkt', sym: '🎄', stoff: 'gold', brett: 'holz', schatz: 'Lebkuchenherz', ssym: '💝', neu: 2 },
    { id: 'gras', name: 'Käferwiese', sym: '🌱', stoff: 'jade', brett: 'holz', schatz: 'Goldener Marienkäfer', ssym: '🐞', neu: 2 }
  ];
  // 14.12. nachts: dritte Welle – ab Reise 9 (Level 5.121) noch einmal acht neue Welten (dann sind drei von vier Welten neu)
  var THEMEN_NEU3 = [
    { id: 'bienen', name: 'Bienenstock', sym: '🐝', stoff: 'gold', brett: 'holz', schatz: 'Goldene Honigwabe', ssym: '🍯', neu: 3 },
    { id: 'zirkus', name: 'Zirkuszelt', sym: '🎪', stoff: 'gold', brett: 'holz', schatz: 'Goldene Zirkustrommel', ssym: '🥁', neu: 3 },
    { id: 'obst', name: 'Obstgarten', sym: '🍎', stoff: 'kupfer', brett: 'holz', schatz: 'Goldener Apfel', ssym: '🍏', neu: 3 },
    { id: 'atelier', name: 'Malatelier', sym: '🎨', stoff: 'messing', brett: 'holz', schatz: 'Goldener Pinsel', ssym: '🖌️', neu: 3 },
    { id: 'zelt', name: 'Zeltlager', sym: '🏕️', stoff: 'kupfer', brett: 'dunkel', schatz: 'Sturmlaterne', ssym: '🏮', neu: 3 },
    { id: 'glas', name: 'Gewächshaus', sym: '🌿', stoff: 'jade', brett: 'stein', schatz: 'Gläserne Orchidee', ssym: '🌺', neu: 3 },
    { id: 'suedsee', name: 'Südsee', sym: '🏝️', stoff: 'eis', brett: 'holz', schatz: 'Schwarze Perle', ssym: '🐚', neu: 3 },
    { id: 'pilze', name: 'Pilzwald', sym: '🍄', stoff: 'lila', brett: 'dunkel', schatz: 'Leuchtender Pilz', ssym: '🍄', neu: 3 }
  ];
  var ALLE_THEMEN = THEMEN.concat(THEMEN_NEU, THEMEN_NEU2, THEMEN_NEU3), NEU_WELT_REISE = 4, NEU_WELT_REISE2 = 6, NEU_WELT_REISE3 = 8;
  var WELLE_AB = [NEU_WELT_REISE, NEU_WELT_REISE2, NEU_WELT_REISE3], WELLE_VERSATZ = [0, 2, 1];
  function themaNr(w) { // Platz im Album (0–55): welche Welt steht an Stelle w?
    var T = THEMEN.length, s = w % T, r = Math.floor(w / T);
    if (s === T - 1) return s;   // die Sternenreise bleibt immer das Finale
    for (var v = 0; v < 3; v++) if (r >= WELLE_AB[v] && s % 4 === (r + WELLE_VERSATZ[v]) % 4) return T + 8 * v + Math.floor(s / 4);
    return s;
  }
  function neuWeltAb(e) { // erstes Level, in dem die neue Welt e (0–23) auftaucht
    var v = Math.floor(e / 8), z = WELLE_VERSATZ[v];
    for (var r = WELLE_AB[v]; ; r++) { var s = 4 * (e % 8) + ((r + z) % 4); if (s < THEMEN.length - 1) return (r * THEMEN.length + s) * WELT_LEN + 1; }
  }
  function neuWeltReise(th) { return th.neu ? WELLE_AB[th.neu - 1] : -1; }   // in welcher Reise sie zum ersten Mal kommt
  // Ab der zweiten Reise durch alle Welten: dieselben Orte zu anderer Tageszeit, Sammelstücke in edlerer Ausgabe
  var TAGESZEIT = ['', 'im Abendrot', 'bei Nacht', 'im Morgenlicht', 'im Goldglanz'];
  var ZEIT_KURZ = ['Tageslicht', 'Abendrot', 'Nachtlicht', 'Morgenlicht', 'Goldglanz'];   // für die Reisekarte
  var AUSGABE = ['Bronze', 'Silber', 'Gold', 'Diamant', 'Regenbogen'];
  // 14.12. nachts: ab der zweiten Reise schmückt eine stille Deko das Bild (Herbstlaub, Schnee, Kirschblüten, Lampions,
  //  Glühwürmchen). Sie wechselt im Fünfer-Takt, die Tageszeit im Vierer-Takt – erst nach 20 Reisen kommt dieselbe Mischung.
  var DEKO_KURZ = ['', 'Herbstlaub', 'Schnee', 'Kirschblüten', 'Lampions', 'Glühwürmchen'];
  var DEKO_TXT = ['', 'voller Herbstlaub', 'voller Schnee', 'voller Kirschblüten', 'voller Lampions', 'voller Glühwürmchen'];
  function weltInfo(lv) {
    var w = weltNr(lv), th = ALLE_THEMEN[themaNr(w)], reise = Math.floor(w / THEMEN.length);
    return { w: w, nr: w + 1, th: th, reise: reise, zeit: reise ? 1 + (reise - 1) % (TAGESZEIT.length - 1) : 0,
      deko: reise ? 1 + (reise - 1) % (DEKO_KURZ.length - 1) : 0,
      name: th.name + (reise ? ' ' + TAGESZEIT[1 + (reise - 1) % (TAGESZEIT.length - 1)] : ''),
      ausgabe: AUSGABE[Math.min(AUSGABE.length - 1, reise)] + (reise >= AUSGABE.length ? ' ' + (reise - AUSGABE.length + 2) : ''),
      erstes: (w * WELT_LEN) + 1, letztes: (w + 1) * WELT_LEN };
  }
  // Endgegner: Figur nach seiner ersten Fähigkeit, Name je Welt
  var BOSS_FIGUR = { klau: 'elster', frost: 'pinguin', fels: 'maulwurf', tinte: 'krake', muell: 'waschbaer' };
  // 14.12. nachts: auf jeder zweiten Reise (Welt 33-64, 97-128 ...) kommen fuenf andere Tiere
  var BOSS_FIGUR2 = { klau: 'fuchs', frost: 'eisbaer', fels: 'murmeltier', tinte: 'eule', muell: 'affe' };
  // 14.12. nachts: Reise 3 und 4 bringen noch einmal je fünf neue Tiere
  var BOSS_FIGUR3 = { klau: 'hamster', frost: 'robbe', fels: 'dachs', tinte: 'panda', muell: 'ziege' };
  var BOSS_FIGUR4 = { klau: 'katze', frost: 'walross', fels: 'nashorn', tinte: 'frosch', muell: 'moewe' };
  // 14.12. nachts: Reise 5 bis 12 bringen noch einmal je fünf neue Tiere – erst ab Reise 13 (Level 7.681) kommen die Elstern als „II“ wieder
  var BOSS_FIGUR5 = { klau: 'eichhorn', frost: 'lama', fels: 'biber', tinte: 'tukan', muell: 'igel' };
  var BOSS_FIGUR6 = { klau: 'rabe', frost: 'husky', fels: 'elefant', tinte: 'kuh', muell: 'loewe' };
  var BOSS_FIGUR7 = { klau: 'maus', frost: 'rentier', fels: 'schildkroete', tinte: 'pfau', muell: 'esel' };
  var BOSS_FIGUR8 = { klau: 'koala', frost: 'schaf', fels: 'krokodil', tinte: 'faultier', muell: 'stinktier' };
  var BOSS_FIGUR9 = { klau: 'hase', frost: 'otter', fels: 'nilpferd', tinte: 'flamingo', muell: 'dackel' };
  var BOSS_FIGUR10 = { klau: 'erdmaennchen', frost: 'tiger', fels: 'giraffe', tinte: 'zebra', muell: 'schwein' };
  var BOSS_FIGUR11 = { klau: 'papagei', frost: 'elch', fels: 'baer', tinte: 'axolotl', muell: 'huhn' };
  var BOSS_FIGUR12 = { klau: 'katta', frost: 'orca', fels: 'kamel', tinte: 'delfin', muell: 'wolf' };
  var BOSS_SAETZE = [BOSS_FIGUR, BOSS_FIGUR2, BOSS_FIGUR3, BOSS_FIGUR4, BOSS_FIGUR5, BOSS_FIGUR6, BOSS_FIGUR7, BOSS_FIGUR8, BOSS_FIGUR9, BOSS_FIGUR10, BOSS_FIGUR11, BOSS_FIGUR12];
  var BOSS_NAMEN = {
    elster: ['Elster Elli', 'Elster Emil', 'Elster Edda', 'Elster Egon', 'Elster Erna'],
    pinguin: ['Pinguin Pino', 'Pinguin Paula', 'Pinguin Pepe', 'Pinguin Polly', 'Pinguin Paul'],
    maulwurf: ['Maulwurf Mats', 'Maulwurf Mila', 'Maulwurf Moritz', 'Maulwurf Molly', 'Maulwurf Max'],
    krake: ['Krake Klara', 'Krake Kuno', 'Krake Kira', 'Krake Kalle', 'Krake Karla'],
    waschbaer: ['Waschbär Willi', 'Waschbär Wanda', 'Waschbär Wim', 'Waschbär Wilma', 'Waschbär Waldi'],
    fuchs: ['Fuchs Finn', 'Füchsin Fine', 'Fuchs Fridolin', 'Füchsin Frieda', 'Fuchs Felix'],
    eisbaer: ['Eisbär Eddi', 'Eisbärin Eva', 'Eisbär Igor', 'Eisbärin Ilse', 'Eisbär Ole'],
    murmeltier: ['Murmeltier Murmel', 'Murmeltier Mia', 'Murmeltier Muck', 'Murmeltier Minna', 'Murmeltier Mops'],
    eule: ['Eule Ulla', 'Eule Udo', 'Eule Uschi', 'Eule Uwe', 'Eule Ursel'],
    affe: ['Affe Anton', 'Äffchen Anni', 'Affe Arno', 'Äffchen Alma', 'Affe Bobo'],
    hamster: ['Hamster Hugo', 'Hamsterin Hanni', 'Hamster Henri', 'Hamsterin Hedi', 'Hamster Hubert'],
    robbe: ['Robbe Robbi', 'Robbe Rosi', 'Robbe Rudi', 'Robbe Rita', 'Robbe Ralf'],
    dachs: ['Dachs Dieter', 'Dächsin Dora', 'Dachs Detlef', 'Dächsin Daisy', 'Dachs Dino'],
    panda: ['Panda Pauli', 'Panda Pia', 'Panda Pit', 'Panda Peggy', 'Panda Pablo'],
    ziege: ['Ziege Zora', 'Ziegenbock Zacharias', 'Ziege Zenzi', 'Ziegenbock Ziggy', 'Ziege Zita'],
    katze: ['Katze Kiki', 'Kater Karlo', 'Katze Kitty', 'Kater Kasimir', 'Katze Konni'],
    walross: ['Walross Waldemar', 'Walross Wally', 'Walross Wilhelm', 'Walross Wiebke', 'Walross Wastl'],
    nashorn: ['Nashorn Norbert', 'Nashorn Nele', 'Nashorn Nick', 'Nashorn Nora', 'Nashorn Nepomuk'],
    frosch: ['Frosch Fritz', 'Fröschin Fanny', 'Frosch Ferdi', 'Fröschin Flora', 'Frosch Franz'],
    moewe: ['Möwe Merle', 'Möwe Malte', 'Möwe Mona', 'Möwe Mattis', 'Möwe Mimi'],
    eichhorn: ['Eichhörnchen Ecki', 'Eichhörnchen Ella', 'Eichhörnchen Enno', 'Eichhörnchen Elfi', 'Eichhörnchen Erwin'],
    lama: ['Lama Lola', 'Lama Leo', 'Lama Luna', 'Lama Lasse', 'Lama Lilli'],
    biber: ['Biber Bodo', 'Biberin Bella', 'Biber Benno', 'Biberin Berta', 'Biber Bruno'],
    tukan: ['Tukan Toni', 'Tukan Tilda', 'Tukan Theo', 'Tukan Tessa', 'Tukan Timo'],
    igel: ['Igel Ignaz', 'Igelin Isi', 'Igel Ingo', 'Igelin Ida', 'Igel Ivo'],
    rabe: ['Rabe Rocco', 'Rabe Ronja', 'Rabe Rupert', 'Rabe Rieke', 'Rabe Roland'],
    husky: ['Husky Hasso', 'Husky Hanna', 'Husky Harro', 'Husky Heidi', 'Husky Hektor'],
    elefant: ['Elefant Elmar', 'Elefantin Emma', 'Elefant Edgar', 'Elefantin Elsbeth', 'Elefant Eugen'],
    kuh: ['Kuh Klementine', 'Kuh Kathi', 'Kuh Kunigunde', 'Kuh Käthe', 'Kuh Kordula'],
    loewe: ['Löwe Leopold', 'Löwin Lina', 'Löwe Lorenz', 'Löwin Lotte', 'Löwe Ludwig'],
    maus: ['Maus Mücke', 'Maus Mattes', 'Maus Mira', 'Maus Mogli', 'Maus Mathilda'],
    rentier: ['Rentier Rudolfine', 'Rentier Rasmus', 'Rentier Rosalie', 'Rentier Ragnar', 'Rentier Runa'],
    schildkroete: ['Schildkröte Schorsch', 'Schildkröte Selma', 'Schildkröte Sepp', 'Schildkröte Sina', 'Schildkröte Siegfried'],
    pfau: ['Pfau Paolo', 'Pfauhenne Pina', 'Pfau Pankraz', 'Pfauhenne Primel', 'Pfau Philipp'],
    esel: ['Esel Emil', 'Eselin Emmi', 'Esel Egbert', 'Eselin Elvira', 'Esel Erich'],
    koala: ['Koala Kimi', 'Koala Kasimir', 'Koala Kiki', 'Koala Konrad', 'Koala Klea'],
    schaf: ['Schaf Wolke', 'Schaf Schnucki', 'Schaf Wollo', 'Schaf Flocke', 'Schaf Bertram'],
    krokodil: ['Krokodil Kroko', 'Krokodil Kunibert', 'Krokodil Kassandra', 'Krokodil Knut', 'Krokodil Kriemhild'],
    faultier: ['Faultier Ferdi', 'Faultier Frieda', 'Faultier Fabian', 'Faultier Flora', 'Faultier Fritz'],
    stinktier: ['Stinktier Stinki', 'Stinktier Stella', 'Stinktier Stanislaus', 'Stinktier Susi', 'Stinktier Sigi'],
    hase: ['Hase Hoppel', 'Häsin Hilde', 'Hase Harald', 'Häsin Helga', 'Hase Hansi'],
    otter: ['Otter Olli', 'Otter Olga', 'Otter Oskar', 'Otter Ottilie', 'Otter Otto'],
    nilpferd: ['Nilpferd Nobbi', 'Nilpferd Nelli', 'Nilpferd Norbert', 'Nilpferd Nora', 'Nilpferd Nepomuk'],
    flamingo: ['Flamingo Flo', 'Flamingo Fiona', 'Flamingo Franz', 'Flamingo Fanny', 'Flamingo Fabio'],
    dackel: ['Dackel Dodo', 'Dackel Dörte', 'Dackel Dagobert', 'Dackel Doris', 'Dackel Dustin'],
    erdmaennchen: ['Erdmännchen Erik', 'Erdmännchen Esther', 'Erdmännchen Ewald', 'Erdmännchen Emilia', 'Erdmännchen Eberhard'],
    tiger: ['Tiger Tom', 'Tigerin Trixi', 'Tiger Theodor', 'Tigerin Tamara', 'Tiger Tasso'],
    giraffe: ['Giraffe Greta', 'Giraffe Gustav', 'Giraffe Gisela', 'Giraffe Gerd', 'Giraffe Gwendolin'],
    zebra: ['Zebra Zack', 'Zebra Zoe', 'Zebra Zeno', 'Zebra Zilly', 'Zebra Zoltan'],
    schwein: ['Schweinchen Rosa', 'Schwein Rüdiger', 'Schweinchen Pünktchen', 'Schwein Borsti', 'Schweinchen Lotti'],
    papagei: ['Papagei Paulchen', 'Papagei Polly', 'Papagei Pepe', 'Papagei Pia', 'Papagei Pirat'],
    elch: ['Elch Emil', 'Elch Elvira', 'Elch Egon', 'Elch Edda', 'Elch Erwin'],
    baer: ['Bär Bruno', 'Bärin Berta', 'Bär Balduin', 'Bärin Babsi', 'Bär Brummi'],
    axolotl: ['Axolotl Axel', 'Axolotl Alma', 'Axolotl Arno', 'Axolotl Anni', 'Axolotl August'],
    huhn: ['Huhn Henriette', 'Hahn Harry', 'Huhn Hilde', 'Huhn Hanna', 'Huhn Helene'],
    katta: ['Katta Kiki', 'Katta Kalle', 'Katta Kira', 'Katta Kuno', 'Katta Klara'],
    orca: ['Orca Olaf', 'Orca Oda', 'Orca Ole', 'Orca Ophelia', 'Orca Orlando'],
    kamel: ['Kamel Karl', 'Kamel Karla', 'Kamel Kasimir', 'Kamel Käthe', 'Kamel Konrad'],
    delfin: ['Delfin Didi', 'Delfin Delia', 'Delfin Dennis', 'Delfin Dana', 'Delfin Dario'],
    wolf: ['Wolf Wanja', 'Wölfin Wilma', 'Wolf Waldemar', 'Wölfin Wiebke', 'Wolf Wotan']
  };
  // ab der 2. Reise kommen die Endgegner wieder – als „Elster Elli II“, „III“ … (zu jeder Tageszeit mit eigener Farbe hinterm Bild)
  function roemisch(n) {
    if (n > 39) return 'Nr. ' + n;
    var z = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
    return new Array(Math.floor(n / 10) + 1).join('X') + z[n % 10];
  }
  var BOSS_GRUND = ['radial-gradient(circle at 50% 38%,#fff2c0,#f2c25a 55%,#b8761a)', 'radial-gradient(circle at 50% 38%,#ffe0e6,#f48aa0 55%,#b03a5a)',
    'radial-gradient(circle at 50% 38%,#e6ecff,#7f96e8 55%,#2e3f9a)', 'radial-gradient(circle at 50% 38%,#e8fff4,#7fe0b4 55%,#1f8a5a)', 'radial-gradient(circle at 50% 38%,#fff8d8,#ffd86a 50%,#e07a10)'];
  function bossInfo(lv) {
    var D = bossDaten(lv, 1), w = weltNr(lv), reise = Math.floor(w / THEMEN.length), fig = BOSS_SAETZE[reise % BOSS_SAETZE.length][D.arten[0]], mal = Math.floor(reise / BOSS_SAETZE.length);
    var grund = BOSS_NAMEN[fig][Math.floor(w / 5) % 5];   // Rufname = letztes Wort (auch bei „Polar Bear Paddy“ oder „Oso Polar Olaf“)
    return { fig: fig, name: grund + (mal ? ' ' + roemisch(mal + 1) : ''), ruf: grund.split(' ').pop(), arten: D.arten, reise: reise, mal: mal,
      grund: BOSS_GRUND[reise ? 1 + (reise - 1) % 4 : 0] };
  }
  // Was der Endgegner anstellt – für Hinweise und das Vorstell-Fenster
  var BOSS_TUT = {
    klau: ['stibitzt dir Münzen', '🖐️'], frost: ['friert Schalen ein', '❄️'], fels: ['wirft Felsbrocken', '🪨'],
    tinte: ['verkleckst Münzen mit Tinte', '🫧'], muell: ['wirft dir kleine Münzen hin', '🗑️'], honig: ['kippt Honig in eine Schale', '🍯'],
    wirbel: ['wirbelt eine Schale durcheinander', '🌀']
  };

  // Endgegner-Bild: freundliches Tier, nur Kopf und Schultern (keine Arme – nie etwas Erhobenes). Malt in ein Quadrat z × z.
  function maleBossFigur(x, fig, z, mal) {
    var c = z / 2, g;
    function kreis(cx, cy, r, f) { x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.fillStyle = f; x.fill(); }
    function oval(cx, cy, rx, ry, f, rot) { x.beginPath(); x.ellipse(cx, cy, rx, ry, rot || 0, 0, 6.2832); x.fillStyle = f; x.fill(); }
    function auge(cx, cy, r, blick) {
      kreis(cx, cy, r, '#fff');
      kreis(cx + (blick || 0) * r * 0.25, cy + r * 0.1, r * 0.62, '#1a1020');
      kreis(cx + (blick || 0) * r * 0.25 - r * 0.22, cy - r * 0.15, r * 0.22, '#fff');
    }
    function backe(cx, cy, r) { oval(cx, cy, r, r * 0.65, 'rgba(255,120,140,.45)'); }
    function laecheln(cx, cy, b, farbe) { x.beginPath(); x.arc(cx, cy - b * 0.5, b, 0.25 * Math.PI, 0.75 * Math.PI); x.strokeStyle = farbe || '#2a1020'; x.lineWidth = Math.max(1.4, z * 0.03); x.lineCap = 'round'; x.stroke(); }
    function koerper(f1, f2) { // runde Schultern unten
      g = x.createLinearGradient(0, z * 0.7, 0, z); g.addColorStop(0, f1); g.addColorStop(1, f2);
      x.beginPath(); x.ellipse(c, z * 1.02, z * 0.42, z * 0.3, 0, Math.PI, 0); x.fillStyle = g; x.fill();
    }
    x.save();
    if (fig === 'elster') {
      koerper('#2a2a3a', '#0e0e18');
      oval(c, z * 0.9, z * 0.14, z * 0.13, '#f4f4f8');                                     // weißer Bauch
      x.fillStyle = 'rgba(70,140,220,.55)'; x.beginPath(); x.ellipse(c - z * 0.3, z * 0.9, z * 0.1, z * 0.06, -0.5, 0, 6.2832); x.fill(); x.beginPath(); x.ellipse(c + z * 0.3, z * 0.9, z * 0.1, z * 0.06, 0.5, 0, 6.2832); x.fill();
      g = x.createRadialGradient(c - z * 0.08, z * 0.35, z * 0.05, c, z * 0.45, z * 0.3); g.addColorStop(0, '#4a4a60'); g.addColorStop(1, '#14141f');
      kreis(c, z * 0.45, z * 0.27, g);
      oval(c - z * 0.17, z * 0.52, z * 0.08, z * 0.1, '#f4f4f8'); oval(c + z * 0.17, z * 0.52, z * 0.08, z * 0.1, '#f4f4f8');
      auge(c - z * 0.1, z * 0.42, z * 0.065, 0.5); auge(c + z * 0.1, z * 0.42, z * 0.065, 0.5);
      x.fillStyle = '#ffb02e'; x.beginPath(); x.moveTo(c - z * 0.05, z * 0.52); x.lineTo(c + z * 0.05, z * 0.52); x.lineTo(c, z * 0.63); x.closePath(); x.fill();   // Schnabel
      x.strokeStyle = '#a86a10'; x.lineWidth = 1; x.stroke();
      x.fillStyle = '#14141f'; x.beginPath(); x.moveTo(c - z * 0.04, z * 0.2); x.quadraticCurveTo(c, z * 0.08, c + z * 0.07, z * 0.14); x.quadraticCurveTo(c + z * 0.02, z * 0.2, c + z * 0.03, z * 0.22); x.fill();   // Schopf
      kreis(c + z * 0.2, z * 0.25, z * 0.03, '#ffd24a');   // kleine Glitzer-Beute am Kopf
    } else if (fig === 'pinguin') {
      koerper('#20304a', '#0c1424');
      oval(c, z * 0.92, z * 0.2, z * 0.14, '#f6f8fc');
      x.fillStyle = '#e8384a'; x.beginPath(); x.ellipse(c, z * 0.74, z * 0.24, z * 0.05, 0, 0, 6.2832); x.fill();   // Schal
      x.fillRect(c + z * 0.1, z * 0.74, z * 0.07, z * 0.15);
      g = x.createRadialGradient(c - z * 0.08, z * 0.36, z * 0.05, c, z * 0.45, z * 0.3); g.addColorStop(0, '#3a4a66'); g.addColorStop(1, '#10182a');
      kreis(c, z * 0.45, z * 0.28, g);
      x.fillStyle = '#f6f8fc'; x.beginPath(); x.moveTo(c, z * 0.36); x.bezierCurveTo(c - z * 0.05, z * 0.26, c - z * 0.26, z * 0.3, c - z * 0.2, z * 0.5); x.bezierCurveTo(c - z * 0.16, z * 0.66, c + z * 0.16, z * 0.66, c + z * 0.2, z * 0.5); x.bezierCurveTo(c + z * 0.26, z * 0.3, c + z * 0.05, z * 0.26, c, z * 0.36); x.fill();
      auge(c - z * 0.09, z * 0.44, z * 0.06, 0); auge(c + z * 0.09, z * 0.44, z * 0.06, 0);
      backe(c - z * 0.15, z * 0.54, z * 0.04); backe(c + z * 0.15, z * 0.54, z * 0.04);
      x.fillStyle = '#ff9a2a'; x.beginPath(); x.moveTo(c - z * 0.05, z * 0.52); x.quadraticCurveTo(c, z * 0.48, c + z * 0.05, z * 0.52); x.lineTo(c, z * 0.6); x.closePath(); x.fill();
      x.fillStyle = '#5ab0ff'; x.beginPath(); x.arc(c, z * 0.2, z * 0.12, Math.PI, 0); x.fill(); kreis(c, z * 0.08, z * 0.04, '#fff');   // Mütze mit Bommel
    } else if (fig === 'maulwurf') {
      koerper('#4a3a34', '#221a16');
      g = x.createRadialGradient(c - z * 0.08, z * 0.4, z * 0.05, c, z * 0.48, z * 0.3); g.addColorStop(0, '#6a5a52'); g.addColorStop(1, '#2e2420');
      kreis(c, z * 0.48, z * 0.27, g);
      oval(c, z * 0.6, z * 0.13, z * 0.09, '#c8a898');
      kreis(c, z * 0.55, z * 0.06, '#ff8aa8'); kreis(c - z * 0.02, z * 0.535, z * 0.018, '#fff');   // rosa Nase
      x.strokeStyle = '#1a1010'; x.lineWidth = Math.max(1.2, z * 0.025); x.beginPath(); x.arc(c - z * 0.1, z * 0.45, z * 0.05, 0, 6.2832); x.stroke(); x.beginPath(); x.arc(c + z * 0.1, z * 0.45, z * 0.05, 0, 6.2832); x.stroke();   // runde Brille
      x.beginPath(); x.moveTo(c - z * 0.05, z * 0.45); x.lineTo(c + z * 0.05, z * 0.45); x.stroke();
      kreis(c - z * 0.1, z * 0.455, z * 0.02, '#1a1010'); kreis(c + z * 0.1, z * 0.455, z * 0.02, '#1a1010');
      laecheln(c, z * 0.66, z * 0.05);
      g = x.createLinearGradient(0, z * 0.14, 0, z * 0.3); g.addColorStop(0, '#ffe27a'); g.addColorStop(1, '#e0a020');   // Bergmanns-Helm mit Lampe
      x.beginPath(); x.ellipse(c, z * 0.3, z * 0.27, z * 0.17, 0, Math.PI, 0); x.fillStyle = g; x.fill();
      x.fillStyle = '#c88a10'; x.fillRect(c - z * 0.3, z * 0.29, z * 0.6, z * 0.04);
      kreis(c, z * 0.22, z * 0.055, '#fffbe0'); x.strokeStyle = '#8a6a10'; x.lineWidth = 1; x.stroke();
    } else if (fig === 'krake') {
      g = x.createRadialGradient(c - z * 0.1, z * 0.32, z * 0.05, c, z * 0.42, z * 0.34); g.addColorStop(0, '#d79aff'); g.addColorStop(1, '#7a3ab8');
      x.fillStyle = '#8a48c8';
      for (var k = 0; k < 6; k++) { // Fangarme liegen unten eingerollt
        var ax = c + (k - 2.5) * z * 0.13;
        x.beginPath(); x.ellipse(ax, z * 0.84, z * 0.07, z * 0.16, (k - 2.5) * 0.18, 0, 6.2832); x.fill();
        kreis(ax + (k < 3 ? -1 : 1) * z * 0.04, z * 0.97, z * 0.05, '#8a48c8');
        kreis(ax, z * 0.86, z * 0.018, 'rgba(255,210,240,.8)');
      }
      x.beginPath(); x.ellipse(c, z * 0.42, z * 0.32, z * 0.33, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      kreis(c - z * 0.17, z * 0.25, z * 0.04, 'rgba(255,255,255,.35)'); kreis(c + z * 0.2, z * 0.32, z * 0.03, 'rgba(255,255,255,.3)');
      auge(c - z * 0.11, z * 0.48, z * 0.08, -0.2); auge(c + z * 0.11, z * 0.48, z * 0.08, 0.2);
      backe(c - z * 0.2, z * 0.6, z * 0.045); backe(c + z * 0.2, z * 0.6, z * 0.045);
      laecheln(c, z * 0.65, z * 0.045, '#3a0a5a');
    } else if (fig === 'fuchs') { // 14.12. nachts: schlauer Fuchs mit blauem Halstuch
      koerper('#e8762a', '#9a3e10');
      oval(c, z * 0.92, z * 0.15, z * 0.12, '#fff6ec');
      x.fillStyle = '#2a7ad8'; x.beginPath(); x.moveTo(c - z * 0.22, z * 0.73); x.lineTo(c + z * 0.22, z * 0.73); x.lineTo(c, z * 0.9); x.closePath(); x.fill();
      kreis(c - z * 0.06, z * 0.77, z * 0.016, '#fff'); kreis(c + z * 0.07, z * 0.76, z * 0.016, '#fff'); kreis(c, z * 0.83, z * 0.016, '#fff');
      [-1, 1].forEach(function (s) { // spitze Ohren mit dunkler Spitze
        x.fillStyle = '#d8641e'; x.beginPath(); x.moveTo(c + s * z * 0.07, z * 0.3); x.lineTo(c + s * z * 0.27, z * 0.05); x.lineTo(c + s * z * 0.3, z * 0.38); x.closePath(); x.fill();
        x.fillStyle = '#ffe2c8'; x.beginPath(); x.moveTo(c + s * z * 0.13, z * 0.3); x.lineTo(c + s * z * 0.25, z * 0.13); x.lineTo(c + s * z * 0.26, z * 0.34); x.closePath(); x.fill();
        x.fillStyle = '#3a1a0a'; x.beginPath(); x.moveTo(c + s * z * 0.23, z * 0.1); x.lineTo(c + s * z * 0.27, z * 0.05); x.lineTo(c + s * z * 0.28, z * 0.15); x.closePath(); x.fill();
      });
      g = x.createRadialGradient(c - z * 0.08, z * 0.38, z * 0.05, c, z * 0.48, z * 0.3); g.addColorStop(0, '#ffa050'); g.addColorStop(1, '#c8561a');
      kreis(c, z * 0.48, z * 0.27, g);
      oval(c - z * 0.12, z * 0.6, z * 0.12, z * 0.09, '#fff6ec'); oval(c + z * 0.12, z * 0.6, z * 0.12, z * 0.09, '#fff6ec'); oval(c, z * 0.65, z * 0.1, z * 0.08, '#fff6ec');
      auge(c - z * 0.1, z * 0.45, z * 0.055, 0.3); auge(c + z * 0.1, z * 0.45, z * 0.055, 0.3);
      kreis(c, z * 0.58, z * 0.035, '#2a1a14'); kreis(c - z * 0.01, z * 0.57, z * 0.011, '#fff');
      laecheln(c, z * 0.68, z * 0.04);
    } else if (fig === 'eisbaer') { // Eisbär mit rosa Ohrenschützern
      koerper('#eef3f8', '#b8c6d6');
      kreis(c - z * 0.22, z * 0.26, z * 0.085, '#e6edf4'); kreis(c + z * 0.22, z * 0.26, z * 0.085, '#e6edf4');
      g = x.createRadialGradient(c - z * 0.08, z * 0.38, z * 0.05, c, z * 0.48, z * 0.3); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#c4d2e2');
      kreis(c, z * 0.48, z * 0.27, g);
      oval(c, z * 0.6, z * 0.13, z * 0.1, '#f8fbff'); x.strokeStyle = 'rgba(150,170,195,.5)'; x.lineWidth = 1; x.stroke();
      oval(c, z * 0.555, z * 0.05, z * 0.035, '#2a2a36'); kreis(c - z * 0.015, z * 0.545, z * 0.012, '#fff');
      auge(c - z * 0.1, z * 0.44, z * 0.05, 0); auge(c + z * 0.1, z * 0.44, z * 0.05, 0);
      backe(c - z * 0.17, z * 0.56, z * 0.04); backe(c + z * 0.17, z * 0.56, z * 0.04);
      laecheln(c, z * 0.66, z * 0.04);
      x.strokeStyle = '#5a8ad8'; x.lineWidth = Math.max(2, z * 0.035); x.lineCap = 'round'; x.beginPath(); x.arc(c, z * 0.42, z * 0.27, Math.PI * 1.1, Math.PI * 1.9); x.stroke();
      kreis(c - z * 0.25, z * 0.31, z * 0.075, '#ff8ab0'); kreis(c + z * 0.25, z * 0.31, z * 0.075, '#ff8ab0');
      kreis(c - z * 0.27, z * 0.29, z * 0.025, 'rgba(255,255,255,.6)'); kreis(c + z * 0.23, z * 0.29, z * 0.025, 'rgba(255,255,255,.6)');
    } else if (fig === 'murmeltier') { // Murmeltier mit großen Zähnen und grünem Wanderhut
      koerper('#9a6a3e', '#5a3a1e');
      oval(c, z * 0.92, z * 0.15, z * 0.12, '#e8c89a');
      kreis(c - z * 0.22, z * 0.3, z * 0.06, '#7a4e28'); kreis(c + z * 0.22, z * 0.3, z * 0.06, '#7a4e28');
      g = x.createRadialGradient(c - z * 0.08, z * 0.4, z * 0.05, c, z * 0.48, z * 0.3); g.addColorStop(0, '#b88452'); g.addColorStop(1, '#6e4622');
      kreis(c, z * 0.48, z * 0.27, g);
      oval(c, z * 0.6, z * 0.14, z * 0.11, '#f0d8b0');
      oval(c, z * 0.545, z * 0.045, z * 0.03, '#3a2214');
      x.strokeStyle = '#3a2214'; x.lineWidth = Math.max(1.2, z * 0.025); x.lineCap = 'round';
      x.beginPath(); x.moveTo(c, z * 0.575); x.lineTo(c, z * 0.61); x.moveTo(c - z * 0.06, z * 0.6); x.quadraticCurveTo(c, z * 0.64, c + z * 0.06, z * 0.6); x.stroke();
      x.fillStyle = '#fffaf0'; x.fillRect(c - z * 0.034, z * 0.62, z * 0.031, z * 0.065); x.fillRect(c + z * 0.003, z * 0.62, z * 0.031, z * 0.065);
      x.strokeStyle = 'rgba(120,90,60,.7)'; x.lineWidth = 0.8; x.strokeRect(c - z * 0.034, z * 0.62, z * 0.031, z * 0.065); x.strokeRect(c + z * 0.003, z * 0.62, z * 0.031, z * 0.065);
      auge(c - z * 0.1, z * 0.45, z * 0.05, 0); auge(c + z * 0.1, z * 0.45, z * 0.05, 0);
      backe(c - z * 0.17, z * 0.56, z * 0.04); backe(c + z * 0.17, z * 0.56, z * 0.04);
      g = x.createLinearGradient(0, z * 0.06, 0, z * 0.3); g.addColorStop(0, '#6aaa5a'); g.addColorStop(1, '#2e6a2a');
      x.beginPath(); x.ellipse(c, z * 0.27, z * 0.31, z * 0.06, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      x.beginPath(); x.moveTo(c - z * 0.17, z * 0.27); x.quadraticCurveTo(c - z * 0.17, z * 0.08, c, z * 0.08); x.quadraticCurveTo(c + z * 0.17, z * 0.08, c + z * 0.17, z * 0.27); x.closePath(); x.fill();
      x.fillStyle = '#c8302a'; x.fillRect(c - z * 0.168, z * 0.2, z * 0.336, z * 0.04);
      x.save(); x.translate(c + z * 0.14, z * 0.17); x.rotate(1.15);   // Feder liegt flach am Band
      x.fillStyle = '#f4f0e0'; x.beginPath(); x.ellipse(0, -z * 0.09, z * 0.03, z * 0.1, 0, 0, 6.2832); x.fill();
      x.strokeStyle = '#9a8a6a'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -z * 0.18); x.stroke();
      x.restore();
    } else if (fig === 'eule') { // Professor Eule mit Doktorhut und Tintenklecks auf der Wange
      koerper('#8a6a9a', '#4a3458');
      oval(c, z * 0.92, z * 0.17, z * 0.13, '#d8c8e0');
      x.strokeStyle = 'rgba(120,90,140,.6)'; x.lineWidth = 1;
      for (var kf = 0; kf < 3; kf++) { x.beginPath(); x.arc(c - z * 0.07 + kf * z * 0.07, z * 0.87, z * 0.03, 0.2, Math.PI - 0.2); x.stroke(); }
      g = x.createRadialGradient(c - z * 0.08, z * 0.38, z * 0.05, c, z * 0.47, z * 0.3); g.addColorStop(0, '#a888b8'); g.addColorStop(1, '#5a4068');
      kreis(c, z * 0.47, z * 0.28, g);
      kreis(c - z * 0.11, z * 0.46, z * 0.11, '#f2e6f4'); kreis(c + z * 0.11, z * 0.46, z * 0.11, '#f2e6f4');
      kreis(c - z * 0.11, z * 0.46, z * 0.075, '#ffc83a'); kreis(c + z * 0.11, z * 0.46, z * 0.075, '#ffc83a');
      kreis(c - z * 0.11, z * 0.465, z * 0.045, '#1a1020'); kreis(c + z * 0.11, z * 0.465, z * 0.045, '#1a1020');
      kreis(c - z * 0.125, z * 0.445, z * 0.016, '#fff'); kreis(c + z * 0.095, z * 0.445, z * 0.016, '#fff');
      x.fillStyle = '#ff9a2a'; x.beginPath(); x.moveTo(c - z * 0.04, z * 0.54); x.lineTo(c + z * 0.04, z * 0.54); x.lineTo(c, z * 0.63); x.closePath(); x.fill();
      backe(c - z * 0.19, z * 0.6, z * 0.035); backe(c + z * 0.19, z * 0.6, z * 0.035);
      kreis(c + z * 0.18, z * 0.66, z * 0.028, '#2a3a8a'); kreis(c + z * 0.205, z * 0.64, z * 0.012, '#2a3a8a'); kreis(c + z * 0.16, z * 0.69, z * 0.009, '#2a3a8a');
      x.fillStyle = '#2a2632'; x.beginPath(); x.ellipse(c, z * 0.24, z * 0.17, z * 0.07, 0, 0, Math.PI); x.lineTo(c - z * 0.17, z * 0.17); x.lineTo(c + z * 0.17, z * 0.17); x.fill();
      x.fillStyle = '#22202a'; x.beginPath(); x.moveTo(c - z * 0.3, z * 0.16); x.lineTo(c, z * 0.07); x.lineTo(c + z * 0.3, z * 0.16); x.lineTo(c, z * 0.25); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 1; x.stroke();
      kreis(c, z * 0.16, z * 0.02, '#ffd24a');
      x.strokeStyle = '#ffd24a'; x.lineWidth = Math.max(1.2, z * 0.018); x.beginPath(); x.moveTo(c, z * 0.16); x.lineTo(c + z * 0.22, z * 0.19); x.lineTo(c + z * 0.23, z * 0.3); x.stroke();
      x.fillStyle = '#ffd24a'; x.fillRect(c + z * 0.21, z * 0.29, z * 0.04, z * 0.06);
    } else if (fig === 'affe') { // Äffchen mit rotem Fez und einer Banane auf der Schulter
      koerper('#8a5a32', '#4a2e16');
      oval(c, z * 0.92, z * 0.14, z * 0.11, '#e8c49a');
      x.save(); x.translate(c + z * 0.2, z * 0.8); x.rotate(-0.45);
      g = x.createLinearGradient(0, -z * 0.04, 0, z * 0.08); g.addColorStop(0, '#fff07a'); g.addColorStop(1, '#e0a818');
      x.beginPath(); x.moveTo(-z * 0.13, 0); x.quadraticCurveTo(0, z * 0.1, z * 0.13, 0); x.quadraticCurveTo(0, z * 0.035, -z * 0.13, 0); x.fillStyle = g; x.fill();
      x.strokeStyle = 'rgba(140,100,20,.7)'; x.lineWidth = 0.8; x.stroke();
      kreis(-z * 0.13, 0, z * 0.014, '#5a3a10'); kreis(z * 0.13, 0, z * 0.012, '#5a3a10');
      x.restore();
      kreis(c - z * 0.28, z * 0.47, z * 0.09, '#7a4a26'); kreis(c + z * 0.28, z * 0.47, z * 0.09, '#7a4a26');
      kreis(c - z * 0.28, z * 0.47, z * 0.055, '#f0c8a0'); kreis(c + z * 0.28, z * 0.47, z * 0.055, '#f0c8a0');
      g = x.createRadialGradient(c - z * 0.08, z * 0.38, z * 0.05, c, z * 0.46, z * 0.3); g.addColorStop(0, '#a8723e'); g.addColorStop(1, '#5e3a1a');
      kreis(c, z * 0.46, z * 0.26, g);
      kreis(c - z * 0.08, z * 0.45, z * 0.1, '#f2d0a8'); kreis(c + z * 0.08, z * 0.45, z * 0.1, '#f2d0a8'); oval(c, z * 0.58, z * 0.16, z * 0.12, '#f2d0a8');
      auge(c - z * 0.08, z * 0.45, z * 0.05, 0.2); auge(c + z * 0.08, z * 0.45, z * 0.05, 0.2);
      kreis(c - z * 0.025, z * 0.54, z * 0.012, '#5a3a1a'); kreis(c + z * 0.025, z * 0.54, z * 0.012, '#5a3a1a');
      x.beginPath(); x.arc(c, z * 0.56, z * 0.08, 0.15 * Math.PI, 0.85 * Math.PI); x.strokeStyle = '#5a2a14'; x.lineWidth = Math.max(1.4, z * 0.03); x.lineCap = 'round'; x.stroke();
      backe(c - z * 0.15, z * 0.6, z * 0.04); backe(c + z * 0.15, z * 0.6, z * 0.04);
      g = x.createLinearGradient(c - z * 0.1, 0, c + z * 0.1, 0); g.addColorStop(0, '#ff5a5a'); g.addColorStop(1, '#a8141e');
      x.fillStyle = g; x.beginPath(); x.moveTo(c - z * 0.1, z * 0.25); x.lineTo(c - z * 0.075, z * 0.11); x.lineTo(c + z * 0.075, z * 0.11); x.lineTo(c + z * 0.1, z * 0.25); x.closePath(); x.fill();
      oval(c, z * 0.11, z * 0.075, z * 0.02, '#c8202a');
      x.strokeStyle = '#ffd24a'; x.lineWidth = Math.max(1.2, z * 0.018); x.beginPath(); x.moveTo(c, z * 0.11); x.quadraticCurveTo(c + z * 0.1, z * 0.1, c + z * 0.11, z * 0.2); x.stroke();
      kreis(c + z * 0.11, z * 0.21, z * 0.018, '#ffd24a');
    } else if (fig === 'papagei') { // 15.12. nachts: Papagei mit Federschopf und gebogenem Schnabel
      koerper('#2fbf5a', '#127a34');
      oval(c - z * 0.2, z * 0.88, z * 0.1, z * 0.07, '#ffcf2a', 0.4); oval(c + z * 0.2, z * 0.88, z * 0.1, z * 0.07, '#2a8ae8', -0.4);
      [-0.45, -0.15, 0.15].forEach(function (a, i) { oval(c + Math.sin(a) * z * 0.12, z * 0.2, z * 0.035, z * 0.1, ['#ff4a3a', '#ffcf2a', '#2a8ae8'][i], a); });
      g = x.createRadialGradient(c - z * 0.07, z * 0.38, z * 0.05, c, z * 0.46, z * 0.27); g.addColorStop(0, '#ff7a5a'); g.addColorStop(1, '#d8281a');
      x.beginPath(); x.ellipse(c, z * 0.46, z * 0.22, z * 0.24, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      oval(c - z * 0.1, z * 0.42, z * 0.08, z * 0.07, '#fff4ea'); oval(c + z * 0.1, z * 0.42, z * 0.08, z * 0.07, '#fff4ea');
      auge(c - z * 0.1, z * 0.42, z * 0.045, 0.4); auge(c + z * 0.1, z * 0.42, z * 0.045, -0.4);
      g = x.createLinearGradient(0, z * 0.48, 0, z * 0.7); g.addColorStop(0, '#fff6d8'); g.addColorStop(1, '#c8b890');
      x.fillStyle = g; x.beginPath(); x.moveTo(c - z * 0.08, z * 0.5); x.quadraticCurveTo(c, z * 0.46, c + z * 0.08, z * 0.5); x.quadraticCurveTo(c + z * 0.06, z * 0.66, c - z * 0.01, z * 0.7); x.quadraticCurveTo(c - z * 0.03, z * 0.6, c - z * 0.08, z * 0.5); x.fill();
      x.fillStyle = '#2a2420'; x.beginPath(); x.moveTo(c - z * 0.06, z * 0.6); x.quadraticCurveTo(c, z * 0.62, c + z * 0.05, z * 0.6); x.quadraticCurveTo(c, z * 0.68, c - z * 0.06, z * 0.6); x.fill();
      backe(c - z * 0.15, z * 0.54, z * 0.03); backe(c + z * 0.15, z * 0.54, z * 0.03);
    } else if (fig === 'elch') { // Elch mit Schaufelgeweih, dicker Nase und Strickschal
      koerper('#7a5232', '#4a2e16');
      x.fillStyle = '#3a8ad0'; x.beginPath(); x.ellipse(c, z * 0.78, z * 0.22, z * 0.06, 0, 0, 6.2832); x.fill();
      x.fillStyle = '#ffffff'; for (var s1 = -3; s1 <= 3; s1++) { x.fillRect(c + s1 * z * 0.055 - z * 0.012, z * 0.755, z * 0.024, z * 0.045); }
      [-1, 1].forEach(function (s) {   // Schaufelgeweih
        g = x.createLinearGradient(c, z * 0.1, c + s * z * 0.35, z * 0.3); g.addColorStop(0, '#f0dcb0'); g.addColorStop(1, '#c8a878');
        x.fillStyle = g; x.beginPath(); x.moveTo(c + s * z * 0.1, z * 0.3);
        x.quadraticCurveTo(c + s * z * 0.2, z * 0.26, c + s * z * 0.24, z * 0.2);
        for (var q = 0; q < 4; q++) { x.lineTo(c + s * z * (0.26 + q * 0.035), z * (0.07 + q * 0.015)); x.lineTo(c + s * z * (0.28 + q * 0.035), z * (0.15 + q * 0.01)); }
        x.quadraticCurveTo(c + s * z * 0.4, z * 0.3, c + s * z * 0.18, z * 0.33); x.closePath(); x.fill();
      });
      oval(c - z * 0.19, z * 0.33, z * 0.06, z * 0.03, '#6a4426', -0.4); oval(c + z * 0.19, z * 0.33, z * 0.06, z * 0.03, '#6a4426', 0.4);
      g = x.createRadialGradient(c - z * 0.05, z * 0.36, z * 0.04, c, z * 0.42, z * 0.22); g.addColorStop(0, '#a87a52'); g.addColorStop(1, '#6a4426');
      x.beginPath(); x.ellipse(c, z * 0.42, z * 0.16, z * 0.15, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      g = x.createRadialGradient(c - z * 0.04, z * 0.56, z * 0.03, c, z * 0.6, z * 0.16); g.addColorStop(0, '#9a6e48'); g.addColorStop(1, '#5a3a20');
      x.beginPath(); x.ellipse(c, z * 0.6, z * 0.14, z * 0.12, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      oval(c - z * 0.05, z * 0.62, z * 0.022, z * 0.03, '#2a1a10'); oval(c + z * 0.05, z * 0.62, z * 0.022, z * 0.03, '#2a1a10');
      laecheln(c, z * 0.7, z * 0.03);
      auge(c - z * 0.07, z * 0.4, z * 0.042, 0); auge(c + z * 0.07, z * 0.4, z * 0.042, 0);
      backe(c - z * 0.12, z * 0.5, z * 0.025); backe(c + z * 0.12, z * 0.5, z * 0.025);
    } else if (fig === 'baer') { // Braunbär mit runden Ohren, heller Schnauze und Honigtopf
      koerper('#8a5a30', '#563414');
      kreis(c - z * 0.18, z * 0.28, z * 0.075, '#7a4a24'); kreis(c + z * 0.18, z * 0.28, z * 0.075, '#7a4a24');
      kreis(c - z * 0.18, z * 0.28, z * 0.04, '#d8a878'); kreis(c + z * 0.18, z * 0.28, z * 0.04, '#d8a878');
      g = x.createRadialGradient(c - z * 0.07, z * 0.4, z * 0.05, c, z * 0.48, z * 0.28); g.addColorStop(0, '#b4804e'); g.addColorStop(1, '#6a4020');
      kreis(c, z * 0.47, z * 0.24, g);
      oval(c, z * 0.57, z * 0.12, z * 0.09, '#e8c8a0');
      oval(c, z * 0.53, z * 0.045, z * 0.032, '#2a1810'); kreis(c - z * 0.014, z * 0.522, z * 0.011, '#fff');
      laecheln(c, z * 0.6, z * 0.04);
      auge(c - z * 0.09, z * 0.43, z * 0.045, 0); auge(c + z * 0.09, z * 0.43, z * 0.045, 0);
      backe(c - z * 0.16, z * 0.54, z * 0.032); backe(c + z * 0.16, z * 0.54, z * 0.032);
      x.save(); x.translate(c + z * 0.27, z * 0.84);   // Honigtopf
      g = x.createLinearGradient(-z * 0.07, 0, z * 0.07, 0); g.addColorStop(0, '#d89a2a'); g.addColorStop(0.5, '#ffd25a'); g.addColorStop(1, '#c0801a');
      x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, z * 0.075, z * 0.07, 0, 0, 6.2832); x.fill();
      x.fillStyle = '#f4e0b0'; x.fillRect(-z * 0.05, -z * 0.03, z * 0.1, z * 0.045);
      x.fillStyle = '#b06a10'; x.font = 'bold ' + Math.round(z * 0.035) + 'px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🍯', 0, -z * 0.008);
      x.fillStyle = '#ffd25a'; x.beginPath(); x.ellipse(0, -z * 0.065, z * 0.065, z * 0.02, 0, 0, 6.2832); x.fill();
      x.restore();
    } else if (fig === 'axolotl') { // Axolotl: rosa, mit fransigen Kiemen-Büscheln und breitem Lächeln
      koerper('#ffb8d0', '#e07aa0');
      [-1, 1].forEach(function (s) { for (var q = 0; q < 3; q++) {
        var a = (-0.5 + q * 0.4) * s, bx = c + s * z * 0.2, by = z * (0.36 + q * 0.07);
        x.strokeStyle = '#ff6a9a'; x.lineWidth = z * 0.03; x.lineCap = 'round'; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + s * z * 0.11, by - z * 0.05 + q * z * 0.03); x.stroke();
        for (var f = 0; f < 3; f++) kreis(bx + s * z * (0.04 + f * 0.035), by - z * 0.02 + q * z * 0.01 - f * z * 0.012, z * 0.018, '#ff8ab0');
      } });
      g = x.createRadialGradient(c - z * 0.07, z * 0.4, z * 0.05, c, z * 0.48, z * 0.28); g.addColorStop(0, '#ffe0ec'); g.addColorStop(1, '#f49ac0');
      x.beginPath(); x.ellipse(c, z * 0.47, z * 0.24, z * 0.2, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      kreis(c - z * 0.12, z * 0.42, z * 0.032, '#2a1020'); kreis(c + z * 0.12, z * 0.42, z * 0.032, '#2a1020');
      kreis(c - z * 0.128, z * 0.412, z * 0.011, '#fff'); kreis(c + z * 0.112, z * 0.412, z * 0.011, '#fff');
      x.strokeStyle = '#a83a6a'; x.lineWidth = Math.max(1.4, z * 0.02); x.lineCap = 'round'; x.beginPath(); x.arc(c, z * 0.44, z * 0.13, 0.22 * Math.PI, 0.78 * Math.PI); x.stroke();
      backe(c - z * 0.17, z * 0.52, z * 0.035); backe(c + z * 0.17, z * 0.52, z * 0.035);
      [[-0.05, 0.32], [0.06, 0.34], [0, 0.3]].forEach(function (p) { kreis(c + p[0] * z, p[1] * z, z * 0.012, 'rgba(255,255,255,.6)'); });
    } else if (fig === 'huhn') { // Huhn mit rotem Kamm, Kehllappen und einem Ei
      koerper('#fff8ee', '#d8ccb8');
      g = x.createRadialGradient(c - z * 0.06, z * 0.4, z * 0.04, c, z * 0.47, z * 0.26); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e4dccc');
      x.beginPath(); x.ellipse(c, z * 0.47, z * 0.2, z * 0.23, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      [-0.08, -0.02, 0.04].forEach(function (dx, i) { kreis(c + dx * z, z * (0.25 - (i === 1 ? 0.03 : 0)), z * 0.045, '#e8202a'); });
      x.fillStyle = '#ffa81a'; x.beginPath(); x.moveTo(c - z * 0.05, z * 0.49); x.lineTo(c + z * 0.05, z * 0.49); x.lineTo(c, z * 0.57); x.closePath(); x.fill();
      x.fillStyle = '#d8801a'; x.beginPath(); x.moveTo(c - z * 0.05, z * 0.49); x.lineTo(c + z * 0.05, z * 0.49); x.lineTo(c, z * 0.52); x.closePath(); x.fill();
      oval(c - z * 0.015, z * 0.61, z * 0.03, z * 0.045, '#e8202a'); oval(c + z * 0.02, z * 0.6, z * 0.025, z * 0.04, '#d01a22');
      auge(c - z * 0.085, z * 0.42, z * 0.045, 0); auge(c + z * 0.085, z * 0.42, z * 0.045, 0);
      backe(c - z * 0.13, z * 0.52, z * 0.03); backe(c + z * 0.13, z * 0.52, z * 0.03);
      g = x.createRadialGradient(c + z * 0.24, z * 0.8, z * 0.01, c + z * 0.26, z * 0.84, z * 0.08); g.addColorStop(0, '#fbe8cc'); g.addColorStop(1, '#d8aa70');
      x.beginPath(); x.ellipse(c + z * 0.26, z * 0.84, z * 0.055, z * 0.072, 0.2, 0, 6.2832); x.fillStyle = g; x.fill();
    } else if (fig === 'katta') { // Katta (Lemur) mit Maske, großen orangen Augen und Ringelschwanz
      koerper('#a8a4a8', '#6a666e');
      x.save(); x.translate(c + z * 0.3, z * 0.9); x.rotate(-0.25);   // Ringelschwanz hinter der Schulter
      for (var rq = 0; rq < 8; rq++) { x.fillStyle = rq % 2 ? '#f4f2f0' : '#2a2628'; x.beginPath(); x.ellipse(0, -rq * z * 0.065, z * 0.045, z * 0.036, 0, 0, 6.2832); x.fill(); }
      x.restore();
      [-1, 1].forEach(function (s) { oval(c + s * z * 0.19, z * 0.29, z * 0.06, z * 0.07, '#8a868e', s * 0.5); oval(c + s * z * 0.19, z * 0.3, z * 0.03, z * 0.04, '#f0e8ee', s * 0.5); });
      g = x.createRadialGradient(c - z * 0.06, z * 0.4, z * 0.04, c, z * 0.47, z * 0.25); g.addColorStop(0, '#d8d4d8'); g.addColorStop(1, '#8a868e');
      x.beginPath(); x.ellipse(c, z * 0.46, z * 0.21, z * 0.22, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      oval(c, z * 0.48, z * 0.16, z * 0.16, '#f8f6f4');
      oval(c - z * 0.075, z * 0.44, z * 0.06, z * 0.065, '#2a2628', -0.3); oval(c + z * 0.075, z * 0.44, z * 0.06, z * 0.065, '#2a2628', 0.3);
      kreis(c - z * 0.075, z * 0.44, z * 0.042, '#ff9a1a'); kreis(c + z * 0.075, z * 0.44, z * 0.042, '#ff9a1a');
      kreis(c - z * 0.075, z * 0.445, z * 0.022, '#1a1020'); kreis(c + z * 0.075, z * 0.445, z * 0.022, '#1a1020');
      kreis(c - z * 0.085, z * 0.432, z * 0.009, '#fff'); kreis(c + z * 0.065, z * 0.432, z * 0.009, '#fff');
      x.fillStyle = '#2a2628'; x.beginPath(); x.moveTo(c - z * 0.03, z * 0.56); x.lineTo(c + z * 0.03, z * 0.56); x.lineTo(c, z * 0.6); x.closePath(); x.fill();
      laecheln(c, z * 0.64, z * 0.03);
      backe(c - z * 0.12, z * 0.56, z * 0.025); backe(c + z * 0.12, z * 0.56, z * 0.025);
    } else if (fig === 'orca') { // Orca: schwarz-weiß, weißer Augenfleck, freundliches Lächeln, Perlenkette
      koerper('#1e2230', '#0a0c14');
      oval(c, z * 0.95, z * 0.2, z * 0.12, '#f4f6fa');
      g = x.createRadialGradient(c - z * 0.07, z * 0.38, z * 0.05, c, z * 0.48, z * 0.3); g.addColorStop(0, '#3a4258'); g.addColorStop(1, '#12141e');
      x.beginPath(); x.ellipse(c, z * 0.47, z * 0.25, z * 0.24, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      x.save(); x.beginPath(); x.ellipse(c, z * 0.47, z * 0.25, z * 0.24, 0, 0, 6.2832); x.clip(); oval(c, z * 0.67, z * 0.19, z * 0.11, '#f4f6fa'); x.restore();
      oval(c - z * 0.12, z * 0.4, z * 0.07, z * 0.04, '#f4f6fa', -0.35); oval(c + z * 0.12, z * 0.4, z * 0.07, z * 0.04, '#f4f6fa', 0.35);
      auge(c - z * 0.1, z * 0.46, z * 0.04, 0); auge(c + z * 0.1, z * 0.46, z * 0.04, 0);
      laecheln(c, z * 0.59, z * 0.07, '#12141e');
      backe(c - z * 0.17, z * 0.52, z * 0.03); backe(c + z * 0.17, z * 0.52, z * 0.03);
      kreis(c - z * 0.03, z * 0.3, z * 0.018, 'rgba(255,255,255,.3)');
      for (var pk = -4; pk <= 4; pk++) { var pa = Math.PI / 2 + pk * 0.16; g = x.createRadialGradient(c + Math.cos(pa) * z * 0.25 - z * 0.006, z * 0.6 + Math.sin(pa) * z * 0.2 - z * 0.006, 1, c + Math.cos(pa) * z * 0.25, z * 0.6 + Math.sin(pa) * z * 0.2, z * 0.02); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d8d0e8'); kreis(c + Math.cos(pa) * z * 0.25, z * 0.6 + Math.sin(pa) * z * 0.2, z * 0.02, g); }
    } else if (fig === 'kamel') { // Kamel mit Höcker, langen Wimpern und bunter Quasten-Kette
      koerper('#d8a868', '#a07438');
      g = x.createRadialGradient(c - z * 0.27, z * 0.7, z * 0.02, c - z * 0.24, z * 0.78, z * 0.16); g.addColorStop(0, '#ecc490'); g.addColorStop(1, '#c08c4c');
      x.beginPath(); x.ellipse(c - z * 0.24, z * 0.81, z * 0.13, z * 0.15, 0, Math.PI, 0); x.fillStyle = g; x.fill();   // Höcker auf der Schulter
      g = x.createLinearGradient(c - z * 0.08, 0, c + z * 0.08, 0); g.addColorStop(0, '#c89858'); g.addColorStop(0.5, '#e8bc80'); g.addColorStop(1, '#c08c4c');
      x.fillStyle = g; x.beginPath(); x.moveTo(c - z * 0.09, z * 0.86); x.quadraticCurveTo(c - z * 0.1, z * 0.6, c - z * 0.06, z * 0.5); x.lineTo(c + z * 0.08, z * 0.5); x.quadraticCurveTo(c + z * 0.1, z * 0.6, c + z * 0.09, z * 0.86); x.fill();
      ['#e8302a', '#ffcf2a', '#2a8ae8', '#2fbf5a', '#e8302a'].forEach(function (f, i) { var px = c - z * 0.085 + i * z * 0.043; x.strokeStyle = '#8a4a1a'; x.lineWidth = 1; x.beginPath(); x.moveTo(px, z * 0.68); x.lineTo(px, z * 0.72); x.stroke(); oval(px, z * 0.74, z * 0.014, z * 0.024, f); });
      x.strokeStyle = '#8a4a1a'; x.lineWidth = Math.max(1, z * 0.01); x.beginPath(); x.moveTo(c - z * 0.1, z * 0.68); x.quadraticCurveTo(c, z * 0.7, c + z * 0.1, z * 0.68); x.stroke();
      oval(c - z * 0.13, z * 0.3, z * 0.05, z * 0.025, '#c08c4c', -0.5); oval(c + z * 0.13, z * 0.3, z * 0.05, z * 0.025, '#c08c4c', 0.5);
      g = x.createRadialGradient(c - z * 0.05, z * 0.3, z * 0.03, c, z * 0.36, z * 0.2); g.addColorStop(0, '#f0c88c'); g.addColorStop(1, '#b8884c');
      x.beginPath(); x.ellipse(c, z * 0.36, z * 0.13, z * 0.12, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      g = x.createRadialGradient(c - z * 0.03, z * 0.48, z * 0.02, c, z * 0.5, z * 0.12); g.addColorStop(0, '#e8c090'); g.addColorStop(1, '#b08048');
      x.beginPath(); x.ellipse(c + z * 0.02, z * 0.49, z * 0.11, z * 0.08, 0.1, 0, 6.2832); x.fillStyle = g; x.fill();
      oval(c - z * 0.01, z * 0.47, z * 0.012, z * 0.02, '#5a3a1a', 0.4); oval(c + z * 0.06, z * 0.47, z * 0.012, z * 0.02, '#5a3a1a', -0.4);
      laecheln(c + z * 0.02, z * 0.54, z * 0.035);
      auge(c - z * 0.05, z * 0.34, z * 0.036, 0); auge(c + z * 0.05, z * 0.34, z * 0.036, 0);
      x.strokeStyle = '#1a1020'; x.lineWidth = Math.max(0.9, z * 0.01); [-1, 1].forEach(function (s) { for (var w2 = 0; w2 < 3; w2++) { x.beginPath(); x.moveTo(c + s * z * (0.03 + w2 * 0.018), z * 0.31); x.lineTo(c + s * z * (0.025 + w2 * 0.022), z * 0.29); x.stroke(); } });
      oval(c, z * 0.24, z * 0.07, z * 0.03, '#8a5a2a');
    } else if (fig === 'delfin') { // Delfin leicht von der Seite: lange Schnauze nach rechts, Rückenflosse hinten, Wasserperlen
      koerper('#5a9ad8', '#2a5a9a');
      oval(c, z * 0.95, z * 0.18, z * 0.1, '#d8ecfa');
      x.fillStyle = '#2f6cb0'; x.beginPath(); x.moveTo(c - z * 0.16, z * 0.34); x.quadraticCurveTo(c - z * 0.2, z * 0.2, c - z * 0.3, z * 0.14); x.quadraticCurveTo(c - z * 0.2, z * 0.14, c - z * 0.04, z * 0.28); x.closePath(); x.fill();   // Rückenflosse hinten
      g = x.createRadialGradient(c - z * 0.06, z * 0.36, z * 0.05, c, z * 0.46, z * 0.28); g.addColorStop(0, '#a4d0f6'); g.addColorStop(1, '#3a78c0');
      x.beginPath(); x.ellipse(c - z * 0.02, z * 0.46, z * 0.21, z * 0.21, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      g = x.createLinearGradient(0, z * 0.48, 0, z * 0.64); g.addColorStop(0, '#7ab0e4'); g.addColorStop(1, '#4a86c8');
      x.fillStyle = g; x.beginPath(); x.ellipse(c + z * 0.2, z * 0.56, z * 0.13, z * 0.065, 0.18, 0, 6.2832); x.fill();   // lange Schnauze
      x.fillStyle = '#e4f2fc'; x.beginPath(); x.ellipse(c + z * 0.12, z * 0.6, z * 0.16, z * 0.06, 0.12, 0, Math.PI); x.fill();   // helle Unterseite
      x.strokeStyle = '#24508a'; x.lineWidth = Math.max(1.2, z * 0.016); x.lineCap = 'round'; x.beginPath(); x.moveTo(c + z * 0.02, z * 0.58); x.quadraticCurveTo(c + z * 0.16, z * 0.63, c + z * 0.31, z * 0.59); x.stroke();   // Lächeln entlang der Schnauze
      oval(c - z * 0.08, z * 0.34, z * 0.08, z * 0.04, 'rgba(255,255,255,.25)', -0.3);
      auge(c - z * 0.06, z * 0.43, z * 0.045, 0.5); auge(c + z * 0.08, z * 0.42, z * 0.042, 0.5);
      backe(c - z * 0.11, z * 0.53, z * 0.03); backe(c + z * 0.06, z * 0.52, z * 0.026);
      [[0.18, 0.28, 0.018], [0.25, 0.2, 0.014], [0.2, 0.13, 0.011]].forEach(function (p) { kreis(c + p[0] * z, p[1] * z, p[2] * z, 'rgba(210,240,255,.85)'); kreis(c + p[0] * z - p[2] * z * 0.3, p[1] * z - p[2] * z * 0.3, p[2] * z * 0.35, '#fff'); });
    } else if (fig === 'wolf') { // Wolf mit spitzen Ohren, heller Schnauze und rotem Halstuch
      koerper('#8a8e9a', '#545864');
      x.fillStyle = '#d0282a'; x.beginPath(); x.moveTo(c - z * 0.22, z * 0.74); x.quadraticCurveTo(c, z * 0.82, c + z * 0.22, z * 0.74); x.lineTo(c + z * 0.04, z * 0.92); x.lineTo(c - z * 0.04, z * 0.92); x.closePath(); x.fill();
      [[-0.1, 0.8], [0.08, 0.79], [0, 0.86], [-0.03, 0.77], [0.13, 0.76]].forEach(function (p) { kreis(c + p[0] * z, p[1] * z, z * 0.01, '#fff'); });
      [-1, 1].forEach(function (s) { x.fillStyle = '#6a6e7a'; x.beginPath(); x.moveTo(c + s * z * 0.07, z * 0.3); x.lineTo(c + s * z * 0.2, z * 0.1); x.lineTo(c + s * z * 0.23, z * 0.34); x.closePath(); x.fill(); x.fillStyle = '#f0d8dc'; x.beginPath(); x.moveTo(c + s * z * 0.11, z * 0.3); x.lineTo(c + s * z * 0.19, z * 0.17); x.lineTo(c + s * z * 0.2, z * 0.32); x.closePath(); x.fill(); });
      g = x.createRadialGradient(c - z * 0.07, z * 0.4, z * 0.05, c, z * 0.48, z * 0.27); g.addColorStop(0, '#b8bcc8'); g.addColorStop(1, '#6a6e7a');
      x.beginPath(); x.ellipse(c, z * 0.47, z * 0.22, z * 0.22, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      x.fillStyle = '#f4f2f0'; x.beginPath(); x.moveTo(c - z * 0.13, z * 0.5); x.quadraticCurveTo(c, z * 0.44, c + z * 0.13, z * 0.5); x.quadraticCurveTo(c + z * 0.1, z * 0.68, c, z * 0.68); x.quadraticCurveTo(c - z * 0.1, z * 0.68, c - z * 0.13, z * 0.5); x.fill();
      oval(c - z * 0.1, z * 0.43, z * 0.05, z * 0.04, '#f4f2f0'); oval(c + z * 0.1, z * 0.43, z * 0.05, z * 0.04, '#f4f2f0');
      auge(c - z * 0.09, z * 0.43, z * 0.04, 0); auge(c + z * 0.09, z * 0.43, z * 0.04, 0);
      oval(c, z * 0.54, z * 0.04, z * 0.028, '#1e1820'); kreis(c - z * 0.012, z * 0.532, z * 0.01, '#fff');
      laecheln(c, z * 0.61, z * 0.035);
      backe(c - z * 0.14, z * 0.55, z * 0.028); backe(c + z * 0.14, z * 0.55, z * 0.028);
    } else if (fig === 'hase') { // 15.12. nachts: Hase mit langen Ohren, Hasenzähnchen und Möhre
      koerper('#e8e4ec', '#b0a8bc');
      oval(c, z * 0.92, z * 0.15, z * 0.1, '#ffffff');
      [-1, 1].forEach(function (s) { oval(c + s * z * 0.1, z * 0.16, z * 0.065, z * 0.2, '#e4dfe8', s * 0.12); oval(c + s * z * 0.1, z * 0.17, z * 0.035, z * 0.15, '#ffb8cc', s * 0.12); });
      g = x.createRadialGradient(c - z * 0.07, z * 0.42, z * 0.05, c, z * 0.5, z * 0.27); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#c8c0d0');
      x.beginPath(); x.ellipse(c, z * 0.5, z * 0.22, z * 0.21, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      auge(c - z * 0.09, z * 0.46, z * 0.05, 0); auge(c + z * 0.09, z * 0.46, z * 0.05, 0);
      oval(c, z * 0.555, z * 0.03, z * 0.022, '#ff7a9a');
      laecheln(c - z * 0.025, z * 0.6, z * 0.025); laecheln(c + z * 0.025, z * 0.6, z * 0.025);
      x.fillStyle = '#fff'; x.fillRect(c - z * 0.022, z * 0.6, z * 0.044, z * 0.035); x.strokeStyle = 'rgba(120,100,140,.6)'; x.lineWidth = 0.8; x.strokeRect(c - z * 0.022, z * 0.6, z * 0.044, z * 0.035);
      backe(c - z * 0.15, z * 0.56, z * 0.035); backe(c + z * 0.15, z * 0.56, z * 0.035);
      x.save(); x.translate(c + z * 0.27, z * 0.82); x.rotate(0.6);   // Möhre
      g = x.createLinearGradient(-z * 0.04, 0, z * 0.04, 0); g.addColorStop(0, '#ff9a2a'); g.addColorStop(1, '#e0600a');
      x.fillStyle = g; x.beginPath(); x.moveTo(-z * 0.045, -z * 0.08); x.lineTo(z * 0.045, -z * 0.08); x.lineTo(0, z * 0.12); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(150,60,0,.5)'; x.lineWidth = 1; for (var q = 0; q < 3; q++) { x.beginPath(); x.moveTo(-z * 0.03 + q * z * 0.005, -z * 0.03 + q * z * 0.04); x.lineTo(z * 0.01, -z * 0.03 + q * z * 0.04); x.stroke(); }
      [-0.4, 0, 0.4].forEach(function (a) { oval(Math.sin(a) * z * 0.04, -z * 0.12, z * 0.015, z * 0.045, '#3aa83a', a); });
      x.restore();
    } else if (fig === 'otter') { // Otter mit Schnurrhaaren und rosa Muschel-Spange
      koerper('#8a5a32', '#5a3418');
      oval(c, z * 0.92, z * 0.17, z * 0.11, '#e8d0b0');
      kreis(c - z * 0.2, z * 0.33, z * 0.045, '#7a4a24'); kreis(c + z * 0.2, z * 0.33, z * 0.045, '#7a4a24');
      g = x.createRadialGradient(c - z * 0.07, z * 0.42, z * 0.05, c, z * 0.5, z * 0.28); g.addColorStop(0, '#b4804e'); g.addColorStop(1, '#6a4020');
      x.beginPath(); x.ellipse(c, z * 0.5, z * 0.23, z * 0.21, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      oval(c, z * 0.58, z * 0.16, z * 0.11, '#f0dcc0');
      auge(c - z * 0.09, z * 0.45, z * 0.048, 0); auge(c + z * 0.09, z * 0.45, z * 0.048, 0);
      oval(c, z * 0.535, z * 0.045, z * 0.03, '#2a1810'); kreis(c - z * 0.014, z * 0.527, z * 0.01, '#fff');
      laecheln(c, z * 0.585, z * 0.04);
      x.strokeStyle = 'rgba(80,50,30,.6)'; x.lineWidth = Math.max(0.8, z * 0.008);
      [-1, 1].forEach(function (s) { for (var q = -1; q <= 1; q++) { x.beginPath(); x.moveTo(c + s * z * 0.08, z * 0.57); x.lineTo(c + s * z * 0.22, z * (0.55 + q * 0.03)); x.stroke(); } });
      backe(c - z * 0.16, z * 0.53, z * 0.03); backe(c + z * 0.16, z * 0.53, z * 0.03);
      x.save(); x.translate(c + z * 0.12, z * 0.33); x.rotate(0.3);   // Muschel
      x.fillStyle = '#ffb0c8'; x.beginPath(); x.moveTo(0, z * 0.04); for (var m = 0; m <= 6; m++) { var ma = Math.PI * (1.1 + m * 0.8 / 6); x.lineTo(Math.cos(ma) * z * 0.065, z * 0.02 + Math.sin(ma) * z * 0.065); } x.closePath(); x.fill();
      x.strokeStyle = '#e07a9a'; x.lineWidth = Math.max(0.7, z * 0.008); for (var m2 = 0; m2 < 5; m2++) { var mb = Math.PI * (1.2 + m2 * 0.6 / 4); x.beginPath(); x.moveTo(0, z * 0.04); x.lineTo(Math.cos(mb) * z * 0.06, z * 0.02 + Math.sin(mb) * z * 0.06); x.stroke(); }
      x.restore();
    } else if (fig === 'nilpferd') { // Nilpferd mit großer Schnauze, Zähnchen und rosa Schleife
      koerper('#9a8ab8', '#5a4a7a');
      kreis(c - z * 0.17, z * 0.27, z * 0.05, '#8a7aa8'); kreis(c + z * 0.17, z * 0.27, z * 0.05, '#8a7aa8'); kreis(c - z * 0.17, z * 0.27, z * 0.025, '#f0b8c8'); kreis(c + z * 0.17, z * 0.27, z * 0.025, '#f0b8c8');
      g = x.createRadialGradient(c - z * 0.06, z * 0.35, z * 0.04, c, z * 0.42, z * 0.24); g.addColorStop(0, '#c4b6e0'); g.addColorStop(1, '#7a6a98');
      x.beginPath(); x.ellipse(c, z * 0.42, z * 0.2, z * 0.17, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      g = x.createRadialGradient(c - z * 0.06, z * 0.58, z * 0.04, c, z * 0.64, z * 0.28); g.addColorStop(0, '#d8cceb'); g.addColorStop(1, '#8a7aa8');
      x.beginPath(); x.ellipse(c, z * 0.64, z * 0.27, z * 0.17, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      oval(c - z * 0.09, z * 0.58, z * 0.025, z * 0.018, '#5a4a6a'); oval(c + z * 0.09, z * 0.58, z * 0.025, z * 0.018, '#5a4a6a');
      x.strokeStyle = '#4a3a5a'; x.lineWidth = Math.max(1.2, z * 0.016); x.beginPath(); x.moveTo(c - z * 0.17, z * 0.7); x.quadraticCurveTo(c, z * 0.76, c + z * 0.17, z * 0.7); x.stroke();
      x.fillStyle = '#fffaf0'; x.fillRect(c - z * 0.1, z * 0.71, z * 0.035, z * 0.04); x.fillRect(c + z * 0.065, z * 0.71, z * 0.035, z * 0.04);
      auge(c - z * 0.08, z * 0.4, z * 0.045, 0); auge(c + z * 0.08, z * 0.4, z * 0.045, 0);
      backe(c - z * 0.2, z * 0.62, z * 0.035); backe(c + z * 0.2, z * 0.62, z * 0.035);
      x.fillStyle = '#ff7ab0'; [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(c + z * 0.17, z * 0.22); x.lineTo(c + z * 0.17 + s * z * 0.08, z * 0.18); x.lineTo(c + z * 0.17 + s * z * 0.08, z * 0.27); x.closePath(); x.fill(); });
      kreis(c + z * 0.17, z * 0.225, z * 0.022, '#e8508a');
    } else if (fig === 'flamingo') { // Flamingo mit langem Hals, gebogenem Schnabel und Herz-Sonnenbrille
      koerper('#ff9ab8', '#d0507a');
      g = x.createLinearGradient(c - z * 0.06, 0, c + z * 0.06, 0); g.addColorStop(0, '#f07aa0'); g.addColorStop(0.5, '#ffb0c8'); g.addColorStop(1, '#e06a90');
      x.strokeStyle = g; x.lineWidth = z * 0.14; x.lineCap = 'round'; x.beginPath(); x.moveTo(c - z * 0.02, z * 0.85); x.bezierCurveTo(c + z * 0.14, z * 0.72, c - z * 0.12, z * 0.6, c, z * 0.45); x.stroke();
      x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = z * 0.03; x.beginPath(); x.moveTo(c - z * 0.04, z * 0.8); x.bezierCurveTo(c + z * 0.09, z * 0.7, c - z * 0.14, z * 0.6, c - z * 0.03, z * 0.47); x.stroke();
      g = x.createRadialGradient(c - z * 0.05, z * 0.33, z * 0.03, c, z * 0.38, z * 0.18); g.addColorStop(0, '#ffd0de'); g.addColorStop(1, '#f07aa0');
      kreis(c, z * 0.38, z * 0.165, g);
      x.fillStyle = '#fff2e6'; x.beginPath(); x.moveTo(c + z * 0.08, z * 0.4); x.quadraticCurveTo(c + z * 0.25, z * 0.38, c + z * 0.26, z * 0.5); x.quadraticCurveTo(c + z * 0.2, z * 0.46, c + z * 0.08, z * 0.46); x.closePath(); x.fill();
      x.fillStyle = '#2a1a22'; x.beginPath(); x.moveTo(c + z * 0.2, z * 0.42); x.quadraticCurveTo(c + z * 0.27, z * 0.44, c + z * 0.26, z * 0.52); x.quadraticCurveTo(c + z * 0.22, z * 0.47, c + z * 0.18, z * 0.46); x.closePath(); x.fill();
      function herz(hx, hy, hr) { x.beginPath(); x.moveTo(hx, hy + hr * 0.9); x.bezierCurveTo(hx - hr * 1.3, hy + hr * 0.1, hx - hr * 0.7, hy - hr * 0.9, hx, hy - hr * 0.25); x.bezierCurveTo(hx + hr * 0.7, hy - hr * 0.9, hx + hr * 1.3, hy + hr * 0.1, hx, hy + hr * 0.9); x.closePath(); }
      x.fillStyle = '#e8203a'; herz(c - z * 0.06, z * 0.34, z * 0.055); x.fill(); herz(c + z * 0.07, z * 0.34, z * 0.055); x.fill();
      x.fillStyle = 'rgba(255,255,255,.55)'; kreis(c - z * 0.075, z * 0.32, z * 0.012, 'rgba(255,255,255,.7)'); kreis(c + z * 0.055, z * 0.32, z * 0.012, 'rgba(255,255,255,.7)');
      x.strokeStyle = '#e8203a'; x.lineWidth = Math.max(1, z * 0.012); x.beginPath(); x.moveTo(c - z * 0.01, z * 0.33); x.lineTo(c + z * 0.02, z * 0.33); x.stroke();
      backe(c - z * 0.08, z * 0.43, z * 0.025);
      [-0.3, 0, 0.3].forEach(function (a) { oval(c - z * 0.02 + Math.sin(a) * z * 0.04, z * 0.22, z * 0.018, z * 0.045, '#ff8ab0', a); });
    } else if (fig === 'dackel') { // Dackel mit langen Schlappohren und rotem Halsband mit Goldmarke
      koerper('#a8622a', '#6a3a14');
      x.fillStyle = '#c81e2a'; x.beginPath(); x.ellipse(c, z * 0.76, z * 0.2, z * 0.045, 0, 0, 6.2832); x.fill();
      g = x.createRadialGradient(c - z * 0.01, z * 0.81, z * 0.005, c, z * 0.82, z * 0.04); g.addColorStop(0, '#fff6b0'); g.addColorStop(1, '#d8a010'); kreis(c, z * 0.82, z * 0.035, g);
      g = x.createRadialGradient(c - z * 0.07, z * 0.38, z * 0.05, c, z * 0.46, z * 0.26); g.addColorStop(0, '#d48a4a'); g.addColorStop(1, '#8a4a1a');
      kreis(c, z * 0.45, z * 0.21, g);
      g = x.createLinearGradient(0, z * 0.5, 0, z * 0.7); g.addColorStop(0, '#c07a3a'); g.addColorStop(1, '#a0602a');
      x.fillStyle = g; x.beginPath(); x.ellipse(c, z * 0.6, z * 0.12, z * 0.1, 0, 0, 6.2832); x.fill();
      [-1, 1].forEach(function (s) { x.fillStyle = '#5a2a0e'; x.beginPath(); x.ellipse(c + s * z * 0.21, z * 0.52, z * 0.07, z * 0.18, s * -0.25, 0, 6.2832); x.fill(); });
      auge(c - z * 0.085, z * 0.43, z * 0.05, 0); auge(c + z * 0.085, z * 0.43, z * 0.05, 0);
      oval(c, z * 0.56, z * 0.045, z * 0.032, '#1e1410'); kreis(c - z * 0.014, z * 0.55, z * 0.011, '#fff');
      laecheln(c, z * 0.62, z * 0.035);
      oval(c + z * 0.02, z * 0.665, z * 0.025, z * 0.03, '#ff7a8a');
      backe(c - z * 0.13, z * 0.53, z * 0.028); backe(c + z * 0.13, z * 0.53, z * 0.028);
    } else if (fig === 'erdmaennchen') { // Erdmännchen mit Augenringen und Tropenhelm
      koerper('#d8b48a', '#9a7450');
      oval(c, z * 0.92, z * 0.14, z * 0.11, '#f4e2c8');
      g = x.createRadialGradient(c - z * 0.06, z * 0.44, z * 0.04, c, z * 0.52, z * 0.24); g.addColorStop(0, '#f0d0a4'); g.addColorStop(1, '#b08a5e');
      x.beginPath(); x.ellipse(c, z * 0.52, z * 0.17, z * 0.22, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      kreis(c - z * 0.16, z * 0.45, z * 0.035, '#8a6a44'); kreis(c + z * 0.16, z * 0.45, z * 0.035, '#8a6a44');
      oval(c - z * 0.075, z * 0.5, z * 0.055, z * 0.065, '#5a3e24', -0.3); oval(c + z * 0.075, z * 0.5, z * 0.055, z * 0.065, '#5a3e24', 0.3);
      auge(c - z * 0.075, z * 0.5, z * 0.04, 0); auge(c + z * 0.075, z * 0.5, z * 0.04, 0);
      oval(c, z * 0.64, z * 0.03, z * 0.022, '#2a1a10');
      laecheln(c, z * 0.69, z * 0.03);
      backe(c - z * 0.12, z * 0.6, z * 0.025); backe(c + z * 0.12, z * 0.6, z * 0.025);
      x.fillStyle = '#c8b080'; x.beginPath(); x.ellipse(c, z * 0.34, z * 0.22, z * 0.045, 0, 0, 6.2832); x.fill();   // Tropenhelm
      g = x.createLinearGradient(0, z * 0.18, 0, z * 0.34); g.addColorStop(0, '#f4e4b4'); g.addColorStop(1, '#c8b080');
      x.fillStyle = g; x.beginPath(); x.ellipse(c, z * 0.33, z * 0.15, z * 0.14, 0, Math.PI, 0); x.fill();
      x.fillStyle = '#6a8a3a'; x.fillRect(c - z * 0.15, z * 0.29, z * 0.3, z * 0.03);
      kreis(c, z * 0.19, z * 0.018, '#a89060');
    } else if (fig === 'tiger') { // Tiger mit Streifen, weißer Schnauze und Schnurrhaaren
      koerper('#f08a2a', '#b8560a');
      x.save(); x.beginPath(); x.ellipse(c, z * 1.02, z * 0.42, z * 0.3, 0, Math.PI, 0); x.clip();
      x.strokeStyle = '#2a1608'; x.lineWidth = Math.max(1.5, z * 0.025); for (var q2 = -3; q2 <= 3; q2++) { x.beginPath(); x.moveTo(c + q2 * z * 0.11, z * 0.74); x.quadraticCurveTo(c + q2 * z * 0.12 + z * 0.03, z * 0.82, c + q2 * z * 0.1, z * 0.88); x.stroke(); }
      x.restore();
      oval(c, z * 0.92, z * 0.15, z * 0.1, '#fff6ea');
      [-1, 1].forEach(function (s) { kreis(c + s * z * 0.19, z * 0.29, z * 0.065, '#e8801e'); kreis(c + s * z * 0.19, z * 0.29, z * 0.035, '#2a1608'); kreis(c + s * z * 0.19, z * 0.295, z * 0.022, '#ffd8c0'); });
      g = x.createRadialGradient(c - z * 0.07, z * 0.4, z * 0.05, c, z * 0.48, z * 0.28); g.addColorStop(0, '#ffb05a'); g.addColorStop(1, '#d8701a');
      kreis(c, z * 0.48, z * 0.25, g);
      x.save(); x.beginPath(); x.arc(c, z * 0.48, z * 0.25, 0, 6.2832); x.clip();
      x.fillStyle = '#2a1608';
      [[0, 0.24, 0.025, 0.07], [-0.07, 0.26, 0.018, 0.05], [0.07, 0.26, 0.018, 0.05]].forEach(function (s2) { x.beginPath(); x.ellipse(c + s2[0] * z, s2[1] * z, s2[2] * z, s2[3] * z, 0, 0, 6.2832); x.fill(); });
      [-1, 1].forEach(function (s) { for (var q3 = 0; q3 < 3; q3++) { x.beginPath(); x.ellipse(c + s * z * 0.24, z * (0.42 + q3 * 0.06), z * 0.06, z * 0.014, s * 0.2, 0, 6.2832); x.fill(); } });
      x.restore();
      oval(c - z * 0.06, z * 0.59, z * 0.07, z * 0.055, '#fff6ea'); oval(c + z * 0.06, z * 0.59, z * 0.07, z * 0.055, '#fff6ea');
      oval(c, z * 0.52, z * 0.06, z * 0.06, '#fff6ea');
      auge(c - z * 0.09, z * 0.45, z * 0.048, 0); auge(c + z * 0.09, z * 0.45, z * 0.048, 0);
      x.fillStyle = '#e8607a'; x.beginPath(); x.moveTo(c - z * 0.035, z * 0.535); x.lineTo(c + z * 0.035, z * 0.535); x.lineTo(c, z * 0.57); x.closePath(); x.fill();
      laecheln(c, z * 0.62, z * 0.035);
      x.strokeStyle = 'rgba(60,40,30,.55)'; x.lineWidth = Math.max(0.8, z * 0.008);
      [-1, 1].forEach(function (s) { for (var q4 = -1; q4 <= 1; q4++) { x.beginPath(); x.moveTo(c + s * z * 0.1, z * 0.6); x.lineTo(c + s * z * 0.24, z * (0.58 + q4 * 0.03)); x.stroke(); } });
    } else if (fig === 'giraffe') { // Giraffe mit langem gefleckten Hals, Hörnchen und langen Wimpern
      koerper('#f0c060', '#b8862a');
      g = x.createLinearGradient(c - z * 0.07, 0, c + z * 0.07, 0); g.addColorStop(0, '#e8b050'); g.addColorStop(0.5, '#ffd480'); g.addColorStop(1, '#d8a040');
      x.fillStyle = g; x.beginPath(); x.moveTo(c - z * 0.08, z * 0.86); x.lineTo(c - z * 0.06, z * 0.45); x.lineTo(c + z * 0.06, z * 0.45); x.lineTo(c + z * 0.08, z * 0.86); x.closePath(); x.fill();
      x.fillStyle = '#a8642a'; [[-0.03, 0.55, 0.025], [0.035, 0.63, 0.022], [-0.035, 0.72, 0.024], [0.03, 0.8, 0.02]].forEach(function (s) { x.beginPath(); x.ellipse(c + s[0] * z, s[1] * z, s[2] * z, s[2] * z * 0.8, 0.4, 0, 6.2832); x.fill(); });
      x.strokeStyle = '#8a4a1a'; x.lineWidth = Math.max(1.5, z * 0.022); x.lineCap = 'round';
      [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(c + s * z * 0.05, z * 0.24); x.lineTo(c + s * z * 0.07, z * 0.13); x.stroke(); kreis(c + s * z * 0.07, z * 0.12, z * 0.025, '#8a4a1a'); });
      [-1, 1].forEach(function (s) { oval(c + s * z * 0.17, z * 0.27, z * 0.065, z * 0.03, '#f0c060', s * 0.4); oval(c + s * z * 0.175, z * 0.272, z * 0.035, z * 0.014, '#ffb8a0', s * 0.4); });
      g = x.createRadialGradient(c - z * 0.05, z * 0.27, z * 0.03, c, z * 0.33, z * 0.2); g.addColorStop(0, '#ffe0a0'); g.addColorStop(1, '#d8a040');
      x.beginPath(); x.ellipse(c, z * 0.33, z * 0.14, z * 0.13, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      oval(c, z * 0.42, z * 0.1, z * 0.07, '#f4dcb0');
      oval(c - z * 0.035, z * 0.41, z * 0.012, z * 0.015, '#8a5a2a'); oval(c + z * 0.035, z * 0.41, z * 0.012, z * 0.015, '#8a5a2a');
      x.fillStyle = '#a8642a'; x.beginPath(); x.ellipse(c - z * 0.09, z * 0.25, z * 0.025, z * 0.02, 0.3, 0, 6.2832); x.fill();
      auge(c - z * 0.06, z * 0.31, z * 0.04, 0); auge(c + z * 0.06, z * 0.31, z * 0.04, 0);
      x.strokeStyle = '#1a1020'; x.lineWidth = Math.max(0.9, z * 0.01); [-1, 1].forEach(function (s) { for (var q5 = 0; q5 < 3; q5++) { x.beginPath(); x.moveTo(c + s * z * (0.04 + q5 * 0.02), z * 0.275); x.lineTo(c + s * z * (0.035 + q5 * 0.025), z * 0.255); x.stroke(); } });
      x.strokeStyle = '#4a2810'; x.lineWidth = Math.max(1.1, z * 0.016); x.lineCap = 'round'; x.beginPath(); x.arc(c, z * 0.425, z * 0.04, 0.35 * Math.PI, 0.65 * Math.PI); x.stroke();
      backe(c - z * 0.1, z * 0.38, z * 0.025); backe(c + z * 0.1, z * 0.38, z * 0.025);
    } else if (fig === 'zebra') { // Zebra mit Streifen und stehender Mähne
      koerper('#f4f4f8', '#c8c8d0');
      x.save(); x.beginPath(); x.ellipse(c, z * 1.02, z * 0.42, z * 0.3, 0, Math.PI, 0); x.clip();
      x.strokeStyle = '#1a1a22'; x.lineWidth = Math.max(2, z * 0.035); for (var q6 = -3; q6 <= 3; q6++) { x.beginPath(); x.moveTo(c + q6 * z * 0.12, z * 0.72); x.quadraticCurveTo(c + q6 * z * 0.13 + z * 0.04, z * 0.85, c + q6 * z * 0.11, z * 1); x.stroke(); }
      x.restore();
      for (var mh = 0; mh < 7; mh++) { x.fillStyle = mh % 2 ? '#f4f4f8' : '#1a1a22'; x.beginPath(); x.ellipse(c, z * (0.12 + mh * 0.035), z * 0.04, z * 0.03, 0, 0, 6.2832); x.fill(); }
      [-1, 1].forEach(function (s) { oval(c + s * z * 0.15, z * 0.22, z * 0.04, z * 0.08, '#f4f4f8', s * 0.4); oval(c + s * z * 0.15, z * 0.23, z * 0.02, z * 0.05, '#ffb8c8', s * 0.4); });
      g = x.createRadialGradient(c - z * 0.05, z * 0.38, z * 0.04, c, z * 0.46, z * 0.26); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d4d4dc');
      x.beginPath(); x.ellipse(c, z * 0.46, z * 0.17, z * 0.25, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      x.save(); x.beginPath(); x.ellipse(c, z * 0.46, z * 0.17, z * 0.25, 0, 0, 6.2832); x.clip();
      x.strokeStyle = '#1a1a22'; x.lineWidth = Math.max(1.5, z * 0.025);
      [-1, 1].forEach(function (s) { for (var q7 = 0; q7 < 4; q7++) { x.beginPath(); x.moveTo(c + s * z * 0.18, z * (0.3 + q7 * 0.06)); x.quadraticCurveTo(c + s * z * 0.1, z * (0.32 + q7 * 0.06), c + s * z * 0.08, z * (0.29 + q7 * 0.065)); x.stroke(); } });
      x.restore();
      g = x.createLinearGradient(0, z * 0.55, 0, z * 0.72); g.addColorStop(0, '#5a5a66'); g.addColorStop(1, '#2a2a34');
      x.beginPath(); x.ellipse(c, z * 0.63, z * 0.12, z * 0.09, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      oval(c - z * 0.045, z * 0.62, z * 0.015, z * 0.022, '#111'); oval(c + z * 0.045, z * 0.62, z * 0.015, z * 0.022, '#111');
      laecheln(c, z * 0.68, z * 0.03, '#e8e8f0');
      auge(c - z * 0.075, z * 0.42, z * 0.045, 0); auge(c + z * 0.075, z * 0.42, z * 0.045, 0);
      backe(c - z * 0.12, z * 0.52, z * 0.025); backe(c + z * 0.12, z * 0.52, z * 0.025);
    } else if (fig === 'schwein') { // Schweinchen mit Rüsselnase, Schlappohren, Matsch-Fleck und Gänseblümchen
      koerper('#ffb0c0', '#e07a90');
      oval(c - z * 0.2, z * 0.88, z * 0.07, z * 0.04, 'rgba(140,90,60,.55)', 0.3);
      [-1, 1].forEach(function (s) { x.fillStyle = '#f598ac'; x.beginPath(); x.moveTo(c + s * z * 0.1, z * 0.3); x.lineTo(c + s * z * 0.27, z * 0.22); x.lineTo(c + s * z * 0.24, z * 0.4); x.closePath(); x.fill(); x.fillStyle = '#e8708a'; x.beginPath(); x.moveTo(c + s * z * 0.14, z * 0.31); x.lineTo(c + s * z * 0.24, z * 0.26); x.lineTo(c + s * z * 0.225, z * 0.36); x.closePath(); x.fill(); });
      g = x.createRadialGradient(c - z * 0.07, z * 0.4, z * 0.05, c, z * 0.48, z * 0.28); g.addColorStop(0, '#ffd4de'); g.addColorStop(1, '#f08aa0');
      kreis(c, z * 0.48, z * 0.25, g);
      g = x.createRadialGradient(c - z * 0.02, z * 0.55, z * 0.01, c, z * 0.57, z * 0.1); g.addColorStop(0, '#ffc0cc'); g.addColorStop(1, '#e8708a');
      x.beginPath(); x.ellipse(c, z * 0.57, z * 0.1, z * 0.07, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      oval(c - z * 0.035, z * 0.57, z * 0.018, z * 0.026, '#a8405a'); oval(c + z * 0.035, z * 0.57, z * 0.018, z * 0.026, '#a8405a');
      auge(c - z * 0.1, z * 0.44, z * 0.048, 0); auge(c + z * 0.1, z * 0.44, z * 0.048, 0);
      laecheln(c, z * 0.66, z * 0.04);
      backe(c - z * 0.17, z * 0.56, z * 0.035); backe(c + z * 0.17, z * 0.56, z * 0.035);
      oval(c + z * 0.14, z * 0.36, z * 0.035, z * 0.025, 'rgba(140,90,60,.5)', 0.4);
      for (var b3 = 0; b3 < 8; b3++) { var ba3 = b3 * 0.7854; oval(c - z * 0.15 + Math.cos(ba3) * z * 0.03, z * 0.3 + Math.sin(ba3) * z * 0.03, z * 0.022, z * 0.012, '#ffffff', ba3); }
      kreis(c - z * 0.15, z * 0.3, z * 0.016, '#ffd23a');
    } else if (fig === 'maus') { // 14.12. nachts: Maus mit riesigen Ohren, Schnurrhaaren und einem Stück Käse
      koerper('#a8a8b8', '#6a6a7c');
      oval(c, z * 0.9, z * 0.14, z * 0.1, '#e8e8f0');
      [-1, 1].forEach(function (s) { kreis(c + s * z * 0.22, z * 0.26, z * 0.15, '#9898aa'); kreis(c + s * z * 0.22, z * 0.27, z * 0.1, '#ffb8c8'); });
      g = x.createRadialGradient(c - z * 0.07, z * 0.42, z * 0.05, c, z * 0.5, z * 0.28); g.addColorStop(0, '#d4d4e0'); g.addColorStop(1, '#8a8a9c');
      x.beginPath(); x.ellipse(c, z * 0.5, z * 0.21, z * 0.23, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      auge(c - z * 0.085, z * 0.46, z * 0.055, 0.2); auge(c + z * 0.085, z * 0.46, z * 0.055, 0.2);
      kreis(c, z * 0.585, z * 0.035, '#ff7a9a'); kreis(c - z * 0.01, z * 0.577, z * 0.01, '#fff');
      x.strokeStyle = 'rgba(60,60,80,.7)'; x.lineWidth = Math.max(0.8, z * 0.008);
      [-1, 1].forEach(function (s) { for (var q = -1; q <= 1; q++) { x.beginPath(); x.moveTo(c + s * z * 0.05, z * 0.6); x.lineTo(c + s * z * 0.22, z * (0.58 + q * 0.035)); x.stroke(); } });
      laecheln(c, z * 0.64, z * 0.03);
      backe(c - z * 0.14, z * 0.58, z * 0.03); backe(c + z * 0.14, z * 0.58, z * 0.03);
      g = x.createLinearGradient(0, z * 0.7, 0, z * 0.9); g.addColorStop(0, '#ffe27a'); g.addColorStop(1, '#f0b020');   // Käse
      x.fillStyle = g; x.beginPath(); x.moveTo(c + z * 0.12, z * 0.88); x.lineTo(c + z * 0.34, z * 0.88); x.lineTo(c + z * 0.34, z * 0.74); x.closePath(); x.fill();
      kreis(c + z * 0.27, z * 0.84, z * 0.018, '#d89a10'); kreis(c + z * 0.31, z * 0.8, z * 0.012, '#d89a10'); kreis(c + z * 0.22, z * 0.86, z * 0.01, '#d89a10');
    } else if (fig === 'rentier') { // Rentier mit Geweih, roter Nase und Schellen-Halsband
      x.strokeStyle = '#8a5a2a'; x.lineWidth = Math.max(2, z * 0.03); x.lineCap = 'round';
      [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(c + s * z * 0.1, z * 0.3); x.quadraticCurveTo(c + s * z * 0.2, z * 0.18, c + s * z * 0.26, z * 0.04);
        x.moveTo(c + s * z * 0.16, z * 0.2); x.lineTo(c + s * z * 0.08, z * 0.08); x.moveTo(c + s * z * 0.22, z * 0.12); x.lineTo(c + s * z * 0.34, z * 0.08); x.stroke(); });
      koerper('#a8743e', '#6a4420');
      x.strokeStyle = '#c81e2a'; x.lineWidth = Math.max(2, z * 0.04); x.beginPath(); x.arc(c, z * 0.5, z * 0.27, 0.5, 2.64); x.stroke();
      [0.75, 1.15, 1.57, 1.99, 2.39].forEach(function (a) { var bx = c + Math.cos(a) * z * 0.27, by = z * 0.5 + Math.sin(a) * z * 0.27; kreis(bx, by, z * 0.028, '#ffd23a'); kreis(bx - z * 0.008, by - z * 0.008, z * 0.009, '#fff8c0'); });
      [-1, 1].forEach(function (s) { oval(c + s * z * 0.21, z * 0.36, z * 0.08, z * 0.035, '#9a6634', s * 0.5); });
      g = x.createRadialGradient(c - z * 0.07, z * 0.4, z * 0.05, c, z * 0.48, z * 0.28); g.addColorStop(0, '#d49a5e'); g.addColorStop(1, '#8a5a2a');
      x.beginPath(); x.ellipse(c, z * 0.48, z * 0.19, z * 0.24, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      oval(c, z * 0.6, z * 0.12, z * 0.1, '#f2dcc0');
      auge(c - z * 0.085, z * 0.43, z * 0.05, 0); auge(c + z * 0.085, z * 0.43, z * 0.05, 0);
      g = x.createRadialGradient(c - z * 0.015, z * 0.545, z * 0.005, c, z * 0.56, z * 0.05); g.addColorStop(0, '#ff8a8a'); g.addColorStop(1, '#c80a1a');
      kreis(c, z * 0.56, z * 0.045, g); kreis(c - z * 0.015, z * 0.545, z * 0.012, 'rgba(255,255,255,.8)');
      laecheln(c, z * 0.64, z * 0.03);
      backe(c - z * 0.13, z * 0.55, z * 0.03); backe(c + z * 0.13, z * 0.55, z * 0.03);
    } else if (fig === 'schildkroete') { // Schildkröte mit gemustertem Panzer und Gärtner-Strohhut
      g = x.createRadialGradient(c - z * 0.1, z * 0.75, z * 0.05, c, z * 0.9, z * 0.45); g.addColorStop(0, '#8ad07a'); g.addColorStop(1, '#2e7a3a');
      x.beginPath(); x.ellipse(c, z * 1.02, z * 0.44, z * 0.34, 0, Math.PI, 0); x.fillStyle = g; x.fill();
      x.strokeStyle = 'rgba(20,70,30,.6)'; x.lineWidth = Math.max(1, z * 0.012);
      [[0, 0.82], [-0.22, 0.9], [0.22, 0.9], [-0.36, 0.98], [0.36, 0.98]].forEach(function (p) { x.beginPath(); for (var k = 0; k < 6; k++) { var a = k * 1.0472; x[k ? 'lineTo' : 'moveTo'](c + p[0] * z + Math.cos(a) * z * 0.075, p[1] * z + Math.sin(a) * z * 0.06); } x.closePath(); x.stroke(); });
      x.fillStyle = '#c8b860'; x.fillRect(c - z * 0.42, z * 0.98, z * 0.84, z * 0.03);
      g = x.createLinearGradient(c - z * 0.09, 0, c + z * 0.09, 0); g.addColorStop(0, '#8ab86a'); g.addColorStop(0.5, '#b4dc8a'); g.addColorStop(1, '#7aa85a');
      x.fillStyle = g; x.fillRect(c - z * 0.09, z * 0.6, z * 0.18, z * 0.18);
      g = x.createRadialGradient(c - z * 0.07, z * 0.42, z * 0.05, c, z * 0.5, z * 0.26); g.addColorStop(0, '#c2e89a'); g.addColorStop(1, '#6a9a4a');
      x.beginPath(); x.ellipse(c, z * 0.5, z * 0.2, z * 0.19, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      auge(c - z * 0.085, z * 0.48, z * 0.055, 0); auge(c + z * 0.085, z * 0.48, z * 0.055, 0);
      x.strokeStyle = '#4a7a3a'; x.lineWidth = Math.max(1, z * 0.012); x.beginPath(); x.arc(c - z * 0.085, z * 0.48, z * 0.06, 3.5, 5.9); x.stroke(); x.beginPath(); x.arc(c + z * 0.085, z * 0.48, z * 0.06, 3.5, 5.9); x.stroke();
      laecheln(c, z * 0.585, z * 0.05);
      backe(c - z * 0.14, z * 0.56, z * 0.03); backe(c + z * 0.14, z * 0.56, z * 0.03);
      x.fillStyle = '#e8c870'; x.beginPath(); x.ellipse(c, z * 0.34, z * 0.25, z * 0.05, 0, 0, 6.2832); x.fill();   // Strohhut
      g = x.createLinearGradient(0, z * 0.2, 0, z * 0.34); g.addColorStop(0, '#f8dc8a'); g.addColorStop(1, '#d4a84a');
      x.fillStyle = g; x.beginPath(); x.ellipse(c, z * 0.33, z * 0.13, z * 0.11, 0, Math.PI, 0); x.fill();
      x.fillStyle = '#3a9ae0'; x.fillRect(c - z * 0.13, z * 0.295, z * 0.26, z * 0.03);
      kreis(c + z * 0.1, z * 0.3, z * 0.025, '#ff6a8a'); kreis(c + z * 0.1, z * 0.3, z * 0.01, '#ffe27a');
    } else if (fig === 'pfau') { // Pfau mit aufgefächertem Rad voller Augenfedern und Krönchen-Federn
      for (var f = 0; f < 11; f++) { var fa = Math.PI * (1.05 + f * 0.09), fx = c + Math.cos(fa) * z * 0.36, fy = z * 0.58 + Math.sin(fa) * z * 0.36;
        x.strokeStyle = '#2a8a6a'; x.lineWidth = Math.max(1, z * 0.012); x.beginPath(); x.moveTo(c, z * 0.6); x.lineTo(fx, fy); x.stroke();
        oval(fx, fy, z * 0.055, z * 0.07, '#1aa080', fa + 1.57); oval(fx, fy, z * 0.035, z * 0.045, '#ffd23a', fa + 1.57); oval(fx, fy, z * 0.02, z * 0.028, '#1a4ab0', fa + 1.57); }
      koerper('#2a6ad0', '#123a8a');
      g = x.createLinearGradient(c - z * 0.08, 0, c + z * 0.08, 0); g.addColorStop(0, '#1a5ac0'); g.addColorStop(0.5, '#3a8ae8'); g.addColorStop(1, '#1a4ab0');
      x.fillStyle = g; x.beginPath(); x.moveTo(c - z * 0.07, z * 0.62); x.quadraticCurveTo(c - z * 0.1, z * 0.75, c - z * 0.14, z * 0.8); x.lineTo(c + z * 0.14, z * 0.8); x.quadraticCurveTo(c + z * 0.1, z * 0.75, c + z * 0.07, z * 0.62); x.closePath(); x.fill();
      g = x.createRadialGradient(c - z * 0.05, z * 0.42, z * 0.03, c, z * 0.48, z * 0.2); g.addColorStop(0, '#5aa8ff'); g.addColorStop(1, '#1a4ab0');
      kreis(c, z * 0.48, z * 0.17, g);
      [-1, 0, 1].forEach(function (s) { x.strokeStyle = '#1a4ab0'; x.lineWidth = Math.max(1, z * 0.01); x.beginPath(); x.moveTo(c, z * 0.32); x.lineTo(c + s * z * 0.05, z * 0.21); x.stroke(); kreis(c + s * z * 0.05, z * 0.205, z * 0.022, '#1aa080'); kreis(c + s * z * 0.05, z * 0.205, z * 0.011, '#ffd23a'); });
      oval(c - z * 0.06, z * 0.46, z * 0.045, z * 0.028, '#fff'); oval(c + z * 0.06, z * 0.46, z * 0.045, z * 0.028, '#fff');
      auge(c - z * 0.06, z * 0.46, z * 0.035, 0); auge(c + z * 0.06, z * 0.46, z * 0.035, 0);
      x.fillStyle = '#e8b04a'; x.beginPath(); x.moveTo(c - z * 0.03, z * 0.52); x.lineTo(c + z * 0.03, z * 0.52); x.lineTo(c, z * 0.58); x.closePath(); x.fill();
      backe(c - z * 0.11, z * 0.54, z * 0.025); backe(c + z * 0.11, z * 0.54, z * 0.025);
    } else if (fig === 'esel') { // Esel mit langen Ohren, Stirnfransen und Strohhut mit Blume
      koerper('#9a9aa6', '#5a5a68');
      [-1, 1].forEach(function (s) { oval(c + s * z * 0.15, z * 0.17, z * 0.055, z * 0.17, '#8a8a98', s * 0.35); oval(c + s * z * 0.15, z * 0.18, z * 0.03, z * 0.12, '#e8b8c4', s * 0.35); });
      g = x.createRadialGradient(c - z * 0.07, z * 0.4, z * 0.05, c, z * 0.5, z * 0.3); g.addColorStop(0, '#c4c4d0'); g.addColorStop(1, '#7a7a8a');
      x.beginPath(); x.ellipse(c, z * 0.5, z * 0.2, z * 0.27, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      oval(c, z * 0.67, z * 0.15, z * 0.11, '#e8e0d8');
      oval(c - z * 0.055, z * 0.66, z * 0.02, z * 0.028, '#5a4a4a'); oval(c + z * 0.055, z * 0.66, z * 0.02, z * 0.028, '#5a4a4a');
      x.fillStyle = '#3a3440'; for (var q7 = -2; q7 <= 2; q7++) { x.beginPath(); x.ellipse(c + q7 * z * 0.035, z * 0.3, z * 0.03, z * 0.06, q7 * 0.2, 0, 6.2832); x.fill(); }
      auge(c - z * 0.09, z * 0.45, z * 0.05, 0); auge(c + z * 0.09, z * 0.45, z * 0.05, 0);
      laecheln(c, z * 0.72, z * 0.04);
      backe(c - z * 0.15, z * 0.57, z * 0.03); backe(c + z * 0.15, z * 0.57, z * 0.03);
      kreis(c - z * 0.17, z * 0.31, z * 0.035, '#ffd23a'); for (var b2 = 0; b2 < 6; b2++) { var ba2 = b2 * 1.0472; kreis(c - z * 0.17 + Math.cos(ba2) * z * 0.035, z * 0.31 + Math.sin(ba2) * z * 0.035, z * 0.022, '#ffffff'); } kreis(c - z * 0.17, z * 0.31, z * 0.02, '#ffd23a');
    } else if (fig === 'koala') { // Koala mit flauschigen Ohren, großer Nase und Eukalyptus-Zweig
      koerper('#a8acb8', '#6a6e7c');
      oval(c, z * 0.92, z * 0.16, z * 0.11, '#f0f0f4');
      [-1, 1].forEach(function (s) { kreis(c + s * z * 0.25, z * 0.33, z * 0.13, '#9a9eac'); kreis(c + s * z * 0.25, z * 0.34, z * 0.085, '#f0e8f0'); });
      g = x.createRadialGradient(c - z * 0.07, z * 0.42, z * 0.05, c, z * 0.5, z * 0.28); g.addColorStop(0, '#c8ccd8'); g.addColorStop(1, '#7c808e');
      kreis(c, z * 0.5, z * 0.24, g);
      auge(c - z * 0.1, z * 0.47, z * 0.045, 0); auge(c + z * 0.1, z * 0.47, z * 0.045, 0);
      g = x.createLinearGradient(0, z * 0.48, 0, z * 0.62); g.addColorStop(0, '#4a4450'); g.addColorStop(1, '#1e1a24');
      x.beginPath(); x.ellipse(c, z * 0.55, z * 0.055, z * 0.075, 0, 0, 6.2832); x.fillStyle = g; x.fill(); oval(c - z * 0.018, z * 0.52, z * 0.015, z * 0.025, 'rgba(255,255,255,.35)');
      laecheln(c, z * 0.66, z * 0.03);
      backe(c - z * 0.16, z * 0.58, z * 0.032); backe(c + z * 0.16, z * 0.58, z * 0.032);
      x.strokeStyle = '#5a7a4a'; x.lineWidth = Math.max(1, z * 0.012); x.beginPath(); x.moveTo(c + z * 0.18, z * 0.92); x.quadraticCurveTo(c + z * 0.28, z * 0.82, c + z * 0.36, z * 0.72); x.stroke();
      [[0.24, 0.84, -0.6], [0.3, 0.78, 0.6], [0.33, 0.73, -0.4], [0.27, 0.88, 0.8]].forEach(function (p) { oval(c + p[0] * z, p[1] * z, z * 0.04, z * 0.02, '#7ab88a', p[2]); });
    } else if (fig === 'schaf') { // Schaf mit Wollkringeln auf Kopf und Schultern und kleiner Glocke
      for (var w = 0; w < 9; w++) kreis(c - z * 0.36 + w * z * 0.09, z * 0.82 + (w % 2) * z * 0.03, z * 0.08, '#f4f2ea');
      koerper('#f8f6f0', '#d8d4c8');
      for (var w2 = 0; w2 < 7; w2++) kreis(c - z * 0.3 + w2 * z * 0.1, z * 0.88 + (w2 % 2) * z * 0.04, z * 0.06, 'rgba(255,255,255,.8)');
      [-1, 1].forEach(function (s) { oval(c + s * z * 0.22, z * 0.42, z * 0.1, z * 0.04, '#3a3440', s * 0.35); oval(c + s * z * 0.23, z * 0.425, z * 0.06, z * 0.02, '#e8a8b8', s * 0.35); });
      g = x.createRadialGradient(c - z * 0.05, z * 0.42, z * 0.04, c, z * 0.52, z * 0.22); g.addColorStop(0, '#5a5262'); g.addColorStop(1, '#2a2430');
      x.beginPath(); x.ellipse(c, z * 0.52, z * 0.15, z * 0.2, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      for (var w3 = 0; w3 < 7; w3++) { var wa = Math.PI * (1.1 + w3 * 0.8 / 6); kreis(c + Math.cos(wa) * z * 0.15, z * 0.38 + Math.sin(wa) * z * 0.08, z * 0.06, '#fbfaf4'); }
      auge(c - z * 0.065, z * 0.48, z * 0.045, 0); auge(c + z * 0.065, z * 0.48, z * 0.045, 0);
      laecheln(c, z * 0.63, z * 0.035, '#f0d8e0');
      oval(c, z * 0.585, z * 0.03, z * 0.018, '#f0a8b8');
      backe(c - z * 0.1, z * 0.58, z * 0.025); backe(c + z * 0.1, z * 0.58, z * 0.025);
      x.strokeStyle = '#2a8ad0'; x.lineWidth = Math.max(1.5, z * 0.025); x.beginPath(); x.arc(c, z * 0.62, z * 0.14, 0.6, 2.54); x.stroke();
      g = x.createRadialGradient(c - z * 0.012, z * 0.76, z * 0.005, c, z * 0.78, z * 0.045); g.addColorStop(0, '#fff6b0'); g.addColorStop(1, '#d8a010');
      x.fillStyle = g; x.beginPath(); x.moveTo(c - z * 0.035, z * 0.81); x.quadraticCurveTo(c - z * 0.035, z * 0.74, c, z * 0.74); x.quadraticCurveTo(c + z * 0.035, z * 0.74, c + z * 0.035, z * 0.81); x.closePath(); x.fill(); kreis(c, z * 0.815, z * 0.012, '#8a6010');
    } else if (fig === 'krokodil') { // Krokodil mit breitem Grinsen, Zahnreihe und Seemannsmütze
      koerper('#4a9a4a', '#256a2a');
      oval(c, z * 0.9, z * 0.15, z * 0.1, '#d8e8a0');
      g = x.createRadialGradient(c - z * 0.07, z * 0.38, z * 0.05, c, z * 0.48, z * 0.28); g.addColorStop(0, '#7ac86a'); g.addColorStop(1, '#2e7a32');
      x.beginPath(); x.ellipse(c, z * 0.5, z * 0.22, z * 0.2, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      x.beginPath(); x.ellipse(c, z * 0.63, z * 0.24, z * 0.1, 0, 0, 6.2832); x.fillStyle = '#5aae4e'; x.fill();
      x.fillStyle = '#fff'; for (var zz = -4; zz <= 4; zz++) { x.beginPath(); x.moveTo(c + zz * z * 0.045 - z * 0.015, z * 0.645); x.lineTo(c + zz * z * 0.045, z * 0.675); x.lineTo(c + zz * z * 0.045 + z * 0.015, z * 0.645); x.closePath(); x.fill(); }
      x.strokeStyle = '#1e4a20'; x.lineWidth = Math.max(1.2, z * 0.015); x.beginPath(); x.moveTo(c - z * 0.22, z * 0.64); x.quadraticCurveTo(c, z * 0.68, c + z * 0.22, z * 0.64); x.stroke();
      kreis(c - z * 0.05, z * 0.58, z * 0.012, '#1e4a20'); kreis(c + z * 0.05, z * 0.58, z * 0.012, '#1e4a20');
      [-1, 1].forEach(function (s) { kreis(c + s * z * 0.1, z * 0.38, z * 0.07, '#5aae4e'); auge(c + s * z * 0.1, z * 0.38, z * 0.05, 0); });
      backe(c - z * 0.18, z * 0.54, z * 0.03); backe(c + z * 0.18, z * 0.54, z * 0.03);
      x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(c, z * 0.29, z * 0.16, z * 0.035, 0, 0, 6.2832); x.fill();   // Seemannsmütze
      x.beginPath(); x.ellipse(c, z * 0.28, z * 0.13, z * 0.1, 0, Math.PI, 0); x.fill();
      x.fillStyle = '#1a3a8a'; x.fillRect(c - z * 0.16, z * 0.275, z * 0.32, z * 0.025);
      kreis(c, z * 0.19, z * 0.025, '#c81e2a');
    } else if (fig === 'faultier') { // Faultier mit Augenmaske, verschlafenem Lächeln und Blüte
      koerper('#b49a7a', '#7a6248');
      g = x.createRadialGradient(c - z * 0.07, z * 0.4, z * 0.05, c, z * 0.48, z * 0.3); g.addColorStop(0, '#c8ae8a'); g.addColorStop(1, '#8a7052');
      kreis(c, z * 0.48, z * 0.26, g);
      oval(c, z * 0.52, z * 0.19, z * 0.15, '#f2e4cc');
      oval(c - z * 0.09, z * 0.48, z * 0.075, z * 0.045, '#5a4030', -0.35); oval(c + z * 0.09, z * 0.48, z * 0.075, z * 0.045, '#5a4030', 0.35);
      x.strokeStyle = '#1a1020'; x.lineWidth = Math.max(1.4, z * 0.02); x.lineCap = 'round';   // verschlafene Augen
      x.beginPath(); x.arc(c - z * 0.09, z * 0.47, z * 0.03, 0.2, 2.94); x.stroke(); x.beginPath(); x.arc(c + z * 0.09, z * 0.47, z * 0.03, 0.2, 2.94); x.stroke();
      oval(c, z * 0.555, z * 0.04, z * 0.028, '#3a2820');
      laecheln(c, z * 0.6, z * 0.05);
      backe(c - z * 0.15, z * 0.56, z * 0.032); backe(c + z * 0.15, z * 0.56, z * 0.032);
      for (var p2 = 0; p2 < 5; p2++) { var pa2 = p2 * 1.2566; oval(c + z * 0.2 + Math.cos(pa2) * z * 0.035, z * 0.3 + Math.sin(pa2) * z * 0.035, z * 0.032, z * 0.022, '#ff8ab0', pa2); }
      kreis(c + z * 0.2, z * 0.3, z * 0.016, '#ffe27a');
    } else if (fig === 'stinktier') { // Stinktier mit weißem Streifen, buschigem Schwanz und Wäscheklammer-Spange
      g = x.createLinearGradient(c + z * 0.2, z * 0.1, c + z * 0.45, z * 0.8); g.addColorStop(0, '#3a3444'); g.addColorStop(1, '#16121c');
      x.fillStyle = g; x.beginPath(); x.moveTo(c + z * 0.18, z * 0.95); x.bezierCurveTo(c + z * 0.62, z * 0.85, c + z * 0.58, z * 0.2, c + z * 0.36, z * 0.1);
      x.bezierCurveTo(c + z * 0.24, z * 0.05, c + z * 0.18, z * 0.22, c + z * 0.3, z * 0.3); x.bezierCurveTo(c + z * 0.42, z * 0.45, c + z * 0.36, z * 0.75, c + z * 0.08, z * 0.85); x.closePath(); x.fill();
      x.strokeStyle = '#f4f2fa'; x.lineWidth = Math.max(2, z * 0.05); x.lineCap = 'round'; x.beginPath(); x.moveTo(c + z * 0.42, z * 0.72); x.quadraticCurveTo(c + z * 0.52, z * 0.4, c + z * 0.36, z * 0.16); x.stroke();
      koerper('#2a2634', '#121018');
      x.fillStyle = '#f4f2fa'; x.beginPath(); x.moveTo(c - z * 0.06, z * 0.74); x.lineTo(c + z * 0.06, z * 0.74); x.lineTo(c + z * 0.1, z * 1); x.lineTo(c - z * 0.1, z * 1); x.closePath(); x.fill();
      kreis(c - z * 0.17, z * 0.3, z * 0.06, '#2a2634'); kreis(c + z * 0.17, z * 0.3, z * 0.06, '#2a2634'); kreis(c - z * 0.17, z * 0.3, z * 0.03, '#ffb8c8'); kreis(c + z * 0.17, z * 0.3, z * 0.03, '#ffb8c8');
      g = x.createRadialGradient(c - z * 0.07, z * 0.4, z * 0.05, c, z * 0.48, z * 0.28); g.addColorStop(0, '#4a4458'); g.addColorStop(1, '#1a1622');
      kreis(c, z * 0.48, z * 0.24, g);
      x.fillStyle = '#f4f2fa'; x.beginPath(); x.moveTo(c - z * 0.03, z * 0.26); x.quadraticCurveTo(c, z * 0.24, c + z * 0.03, z * 0.26); x.lineTo(c + z * 0.02, z * 0.5); x.quadraticCurveTo(c, z * 0.52, c - z * 0.02, z * 0.5); x.closePath(); x.fill();
      oval(c, z * 0.6, z * 0.12, z * 0.09, '#e8e4f0');
      auge(c - z * 0.1, z * 0.45, z * 0.05, 0); auge(c + z * 0.1, z * 0.45, z * 0.05, 0);
      kreis(c, z * 0.56, z * 0.03, '#ff7a9a'); kreis(c - z * 0.01, z * 0.552, z * 0.009, '#fff');
      laecheln(c, z * 0.62, z * 0.035);
      backe(c - z * 0.16, z * 0.57, z * 0.032); backe(c + z * 0.16, z * 0.57, z * 0.032);
      x.save(); x.translate(c - z * 0.14, z * 0.32); x.rotate(-0.7);   // Wäscheklammer-Spange
      x.fillStyle = '#ffd23a'; x.fillRect(-z * 0.07, -z * 0.014, z * 0.14, z * 0.028); x.fillStyle = '#e8a812'; x.fillRect(-z * 0.07, z * 0.004, z * 0.14, z * 0.01); kreis(0, 0, z * 0.014, '#aab0c0');
      x.restore();
    } else if (fig === 'eichhorn') { // 14.12. nachts: Eichhörnchen mit buschigem Schwanz, Pinselohren, grüner Fliege und Eichel hinterm Ohr
      g = x.createLinearGradient(c + z * 0.15, z * 0.1, c + z * 0.45, z * 0.8); g.addColorStop(0, '#f49a4a'); g.addColorStop(1, '#a84a12');
      x.fillStyle = g; x.beginPath(); x.moveTo(c + z * 0.2, z * 0.95); x.bezierCurveTo(c + z * 0.6, z * 0.85, c + z * 0.58, z * 0.25, c + z * 0.38, z * 0.12);
      x.bezierCurveTo(c + z * 0.26, z * 0.05, c + z * 0.18, z * 0.2, c + z * 0.3, z * 0.3); x.bezierCurveTo(c + z * 0.42, z * 0.45, c + z * 0.38, z * 0.75, c + z * 0.1, z * 0.85); x.closePath(); x.fill();   // Schwanz hinten
      x.strokeStyle = 'rgba(255,225,190,.55)'; x.lineWidth = Math.max(1, z * 0.014); x.lineCap = 'round'; x.beginPath(); x.moveTo(c + z * 0.44, z * 0.7); x.quadraticCurveTo(c + z * 0.52, z * 0.4, c + z * 0.38, z * 0.18); x.stroke();
      koerper('#e07a2a', '#9a4210');
      oval(c, z * 0.92, z * 0.15, z * 0.11, '#fff0dc');
      x.fillStyle = '#2a9a5a'; [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(c, z * 0.765); x.lineTo(c + s * z * 0.1, z * 0.715); x.lineTo(c + s * z * 0.1, z * 0.815); x.closePath(); x.fill(); }); kreis(c, z * 0.765, z * 0.025, '#1e7a44');
      [-1, 1].forEach(function (s) {
        x.fillStyle = '#d06a22'; x.beginPath(); x.moveTo(c + s * z * 0.09, z * 0.32); x.lineTo(c + s * z * 0.2, z * 0.1); x.lineTo(c + s * z * 0.26, z * 0.32); x.closePath(); x.fill();
        x.fillStyle = '#ffc8a8'; x.beginPath(); x.moveTo(c + s * z * 0.14, z * 0.3); x.lineTo(c + s * z * 0.195, z * 0.17); x.lineTo(c + s * z * 0.22, z * 0.3); x.closePath(); x.fill();
        x.strokeStyle = '#8a3a10'; x.lineWidth = Math.max(1, z * 0.014); for (var q = -1; q <= 1; q++) { x.beginPath(); x.moveTo(c + s * z * 0.2, z * 0.11); x.lineTo(c + s * z * (0.2 + q * 0.025), z * 0.05); x.stroke(); }
      });
      g = x.createRadialGradient(c - z * 0.08, z * 0.38, z * 0.05, c, z * 0.47, z * 0.3); g.addColorStop(0, '#f8a860'); g.addColorStop(1, '#c86a24');
      kreis(c, z * 0.47, z * 0.26, g);
      oval(c, z * 0.6, z * 0.13, z * 0.1, '#fff2e0');
      auge(c - z * 0.1, z * 0.44, z * 0.055, 0.1); auge(c + z * 0.1, z * 0.44, z * 0.055, 0.1);
      oval(c, z * 0.555, z * 0.03, z * 0.022, '#5a2a1a'); kreis(c - z * 0.01, z * 0.548, z * 0.008, '#fff');
      backe(c - z * 0.17, z * 0.57, z * 0.035); backe(c + z * 0.17, z * 0.57, z * 0.035);
      laecheln(c, z * 0.6, z * 0.035);
      x.fillStyle = '#fff'; x.fillRect(c - z * 0.022, z * 0.6, z * 0.044, z * 0.035); x.strokeStyle = 'rgba(150,100,60,.6)'; x.lineWidth = 0.8; x.strokeRect(c - z * 0.022, z * 0.6, z * 0.044, z * 0.035);
      x.save(); x.translate(c - z * 0.27, z * 0.3); x.rotate(-0.5);   // Eichel
      oval(0, z * 0.03, z * 0.035, z * 0.045, '#d8944a'); kreis(-z * 0.012, z * 0.02, z * 0.01, 'rgba(255,255,255,.5)');
      x.fillStyle = '#7a4a1e'; x.beginPath(); x.ellipse(0, z * 0.0, z * 0.045, z * 0.025, 0, Math.PI, 0); x.fill(); x.fillRect(-z * 0.005, -z * 0.05, z * 0.01, z * 0.03);
      x.restore();
    } else if (fig === 'lama') { // Lama mit bunter Strickmütze (Ohrenklappen, Bommel) und gestreifter Decke
      koerper('#f4ece0', '#c8b8a0');
      x.save(); x.beginPath(); x.ellipse(c, z * 1.02, z * 0.42, z * 0.3, 0, Math.PI, 0); x.clip();
      ['#e8302a', '#ffd23a', '#2a9ae0', '#3ab86a'].forEach(function (f, q) { x.fillStyle = f; x.fillRect(c - z * 0.45, z * (0.8 + q * 0.05), z * 0.9, z * 0.026); });
      x.restore();
      oval(c, z * 0.76, z * 0.11, z * 0.09, '#f4ece0');
      g = x.createRadialGradient(c - z * 0.07, z * 0.4, z * 0.05, c, z * 0.5, z * 0.3); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#dccfb8');
      x.beginPath(); x.ellipse(c, z * 0.5, z * 0.2, z * 0.27, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      oval(c, z * 0.66, z * 0.12, z * 0.09, '#f2e6d4');
      x.strokeStyle = '#7a5a4a'; x.lineWidth = Math.max(1.2, z * 0.016); x.lineCap = 'round';
      x.beginPath(); x.moveTo(c - z * 0.04, z * 0.6); x.lineTo(c - z * 0.015, z * 0.625); x.moveTo(c + z * 0.04, z * 0.6); x.lineTo(c + z * 0.015, z * 0.625); x.stroke();
      auge(c - z * 0.085, z * 0.47, z * 0.05, 0); auge(c + z * 0.085, z * 0.47, z * 0.05, 0);
      x.strokeStyle = '#3a2a2a'; x.lineWidth = Math.max(1, z * 0.01); [-1, 1].forEach(function (s) { for (var q = 0; q < 3; q++) { x.beginPath(); x.moveTo(c + s * z * (0.06 + q * 0.025), z * 0.425); x.lineTo(c + s * z * (0.055 + q * 0.03), z * 0.405); x.stroke(); } });
      backe(c - z * 0.14, z * 0.58, z * 0.03); backe(c + z * 0.14, z * 0.58, z * 0.03);
      laecheln(c, z * 0.7, z * 0.03);
      x.save(); x.beginPath(); x.ellipse(c, z * 0.33, z * 0.21, z * 0.18, 0, Math.PI, 0); x.closePath(); x.clip();   // Strickmütze
      g = x.createLinearGradient(0, z * 0.15, 0, z * 0.33); g.addColorStop(0, '#ff5a5a'); g.addColorStop(1, '#b81e2a'); x.fillStyle = g; x.fillRect(c - z * 0.22, z * 0.14, z * 0.44, z * 0.2);
      x.fillStyle = '#ffd23a'; x.fillRect(c - z * 0.22, z * 0.27, z * 0.44, z * 0.025); x.fillStyle = '#2a9ae0'; x.fillRect(c - z * 0.22, z * 0.22, z * 0.44, z * 0.02);
      x.fillStyle = '#ffffff'; for (var q2 = 0; q2 < 6; q2++) { x.beginPath(); x.moveTo(c - z * 0.2 + q2 * z * 0.075, z * 0.3); x.lineTo(c - z * 0.165 + q2 * z * 0.075, z * 0.33); x.lineTo(c - z * 0.13 + q2 * z * 0.075, z * 0.3); x.closePath(); x.fill(); }
      x.restore();
      [-1, 1].forEach(function (s) { x.fillStyle = '#c81e2a'; x.beginPath(); x.moveTo(c + s * z * 0.2, z * 0.31); x.lineTo(c + s * z * 0.13, z * 0.33); x.lineTo(c + s * z * 0.2, z * 0.47); x.closePath(); x.fill(); x.strokeStyle = '#ffd23a'; x.lineWidth = Math.max(1, z * 0.012); x.beginPath(); x.moveTo(c + s * z * 0.2, z * 0.47); x.lineTo(c + s * z * 0.2, z * 0.55); x.stroke(); kreis(c + s * z * 0.2, z * 0.56, z * 0.018, '#ffd23a'); });
      kreis(c, z * 0.14, z * 0.045, '#ffd23a'); kreis(c - z * 0.015, z * 0.128, z * 0.016, 'rgba(255,255,255,.6)');
    } else if (fig === 'biber') { // Biber mit großen Nagezähnen, Bleistift hinterm Ohr und kariertem Hemd, hinten die flache Kelle
      x.save(); x.translate(c - z * 0.34, z * 0.8); x.rotate(-0.5);
      x.fillStyle = '#4a3020'; rundRecht(x, -z * 0.09, -z * 0.2, z * 0.18, z * 0.32, z * 0.09, z * 0.09); x.fill();
      x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineWidth = 1; for (var q3 = -2; q3 <= 2; q3++) { x.beginPath(); x.moveTo(q3 * z * 0.035, -z * 0.18); x.lineTo(q3 * z * 0.035, z * 0.1); x.stroke(); x.beginPath(); x.moveTo(-z * 0.08, q3 * z * 0.05 - z * 0.04); x.lineTo(z * 0.08, q3 * z * 0.05 - z * 0.04); x.stroke(); }
      x.restore();
      koerper('#c8302a', '#7a1414');
      x.save(); x.beginPath(); x.ellipse(c, z * 1.02, z * 0.42, z * 0.3, 0, Math.PI, 0); x.clip();
      x.fillStyle = 'rgba(20,10,10,.35)'; for (var q4 = -5; q4 <= 5; q4++) { x.fillRect(c + q4 * z * 0.07, z * 0.7, z * 0.025, z * 0.35); x.fillRect(c - z * 0.45, z * (0.76 + (q4 + 5) * 0.045), z * 0.9, z * 0.018); }
      x.restore();
      x.fillStyle = '#e84a3a'; [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(c, z * 0.74); x.lineTo(c + s * z * 0.13, z * 0.72); x.lineTo(c + s * z * 0.08, z * 0.83); x.closePath(); x.fill(); });
      kreis(c - z * 0.21, z * 0.29, z * 0.055, '#6a4024'); kreis(c + z * 0.21, z * 0.29, z * 0.055, '#6a4024');
      kreis(c - z * 0.21, z * 0.29, z * 0.028, '#c88a6a'); kreis(c + z * 0.21, z * 0.29, z * 0.028, '#c88a6a');
      x.save(); x.translate(c + z * 0.25, z * 0.27); x.rotate(-0.9);   // Bleistift
      x.fillStyle = '#ffd23a'; x.fillRect(-z * 0.12, -z * 0.015, z * 0.2, z * 0.03); x.fillStyle = '#ff8aa0'; x.fillRect(-z * 0.15, -z * 0.015, z * 0.03, z * 0.03);
      x.fillStyle = '#f4d8b0'; x.beginPath(); x.moveTo(z * 0.08, -z * 0.015); x.lineTo(z * 0.12, 0); x.lineTo(z * 0.08, z * 0.015); x.closePath(); x.fill(); kreis(z * 0.115, 0, z * 0.006, '#2a2a2a');
      x.restore();
      g = x.createRadialGradient(c - z * 0.08, z * 0.4, z * 0.05, c, z * 0.48, z * 0.3); g.addColorStop(0, '#b47e4e'); g.addColorStop(1, '#6a4024');
      kreis(c, z * 0.48, z * 0.27, g);
      oval(c, z * 0.6, z * 0.14, z * 0.1, '#d8b08a');
      auge(c - z * 0.1, z * 0.44, z * 0.05, 0); auge(c + z * 0.1, z * 0.44, z * 0.05, 0);
      oval(c, z * 0.545, z * 0.042, z * 0.03, '#2a1810'); kreis(c - z * 0.012, z * 0.536, z * 0.01, '#fff');
      backe(c - z * 0.17, z * 0.58, z * 0.035); backe(c + z * 0.17, z * 0.58, z * 0.035);
      laecheln(c, z * 0.59, z * 0.04);
      g = x.createLinearGradient(0, z * 0.6, 0, z * 0.69); g.addColorStop(0, '#fff8e6'); g.addColorStop(1, '#f4c890'); x.fillStyle = g;
      x.fillRect(c - z * 0.042, z * 0.605, z * 0.04, z * 0.075); x.fillRect(c + z * 0.002, z * 0.605, z * 0.04, z * 0.075);
      x.strokeStyle = 'rgba(120,80,40,.7)'; x.lineWidth = Math.max(0.8, z * 0.008); x.strokeRect(c - z * 0.042, z * 0.605, z * 0.04, z * 0.075); x.strokeRect(c + z * 0.002, z * 0.605, z * 0.04, z * 0.075);
    } else if (fig === 'tukan') { // Tukan mit riesigem bunten Schnabel und Hibiskus-Blüte
      koerper('#2a2a36', '#0e0e16');
      oval(c, z * 0.9, z * 0.18, z * 0.13, '#fff8e8');
      for (var p = 0; p < 5; p++) { var pa = p * 1.2566; x.fillStyle = '#ff4a6a'; x.beginPath(); x.ellipse(c - z * 0.28 + Math.cos(pa) * z * 0.04, z * 0.3 + Math.sin(pa) * z * 0.04, z * 0.04, z * 0.028, pa, 0, 6.2832); x.fill(); }
      kreis(c - z * 0.28, z * 0.3, z * 0.016, '#ffd23a');
      g = x.createRadialGradient(c - z * 0.12, z * 0.38, z * 0.05, c - z * 0.05, z * 0.47, z * 0.3); g.addColorStop(0, '#4a4a5c'); g.addColorStop(1, '#14141c');
      kreis(c - z * 0.05, z * 0.47, z * 0.25, g);
      oval(c - z * 0.04, z * 0.62, z * 0.15, z * 0.1, '#fff2b8');
      g = x.createLinearGradient(c + z * 0.08, 0, c + z * 0.47, 0); g.addColorStop(0, '#3ab86a'); g.addColorStop(0.3, '#ffd23a'); g.addColorStop(0.75, '#ff8a2a'); g.addColorStop(1, '#e8302a');
      x.fillStyle = g; x.beginPath(); x.moveTo(c + z * 0.08, z * 0.37); x.bezierCurveTo(c + z * 0.28, z * 0.3, c + z * 0.45, z * 0.36, c + z * 0.47, z * 0.5);
      x.bezierCurveTo(c + z * 0.4, z * 0.53, c + z * 0.25, z * 0.57, c + z * 0.08, z * 0.57); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(60,30,10,.55)'; x.lineWidth = Math.max(1, z * 0.012); x.beginPath(); x.moveTo(c + z * 0.08, z * 0.49); x.quadraticCurveTo(c + z * 0.3, z * 0.47, c + z * 0.46, z * 0.5); x.stroke();
      x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.ellipse(c + z * 0.22, z * 0.38, z * 0.1, z * 0.018, -0.15, 0, 6.2832); x.fill();
      kreis(c - z * 0.04, z * 0.43, z * 0.072, '#5ad0ff'); auge(c - z * 0.04, z * 0.43, z * 0.05, 0.5);
      backe(c - z * 0.17, z * 0.55, z * 0.035);
    } else if (fig === 'igel') { // Igel mit Stachelkranz und einem Apfel auf den Stacheln
      for (var r2 = 0; r2 < 2; r2++) for (var s2 = 0; s2 < 13; s2++) {
        var sa = Math.PI + 0.05 + s2 * (Math.PI - 0.1) / 12 + r2 * 0.12, sr = z * (0.27 - r2 * 0.02), sl = z * (0.15 - r2 * 0.03);
        x.fillStyle = r2 ? '#7a5232' : '#4a3020'; x.beginPath();
        x.moveTo(c + Math.cos(sa - 0.14) * sr, z * 0.5 + Math.sin(sa - 0.14) * sr); x.lineTo(c + Math.cos(sa) * (sr + sl), z * 0.5 + Math.sin(sa) * (sr + sl)); x.lineTo(c + Math.cos(sa + 0.14) * sr, z * 0.5 + Math.sin(sa + 0.14) * sr); x.closePath(); x.fill();
      }
      koerper('#7a5a3a', '#4a3020');
      for (var s3 = 0; s3 < 9; s3++) { var bx = c - z * 0.36 + s3 * z * 0.09; x.fillStyle = '#4a3020'; x.beginPath(); x.moveTo(bx - z * 0.03, z * 0.84); x.lineTo(bx, z * 0.76); x.lineTo(bx + z * 0.03, z * 0.84); x.closePath(); x.fill(); }
      kreis(c - z * 0.17, z * 0.33, z * 0.042, '#e0b898'); kreis(c + z * 0.17, z * 0.33, z * 0.042, '#e0b898');
      g = x.createRadialGradient(c - z * 0.07, z * 0.44, z * 0.04, c, z * 0.53, z * 0.26); g.addColorStop(0, '#fff2e0'); g.addColorStop(1, '#d8b48c');
      x.beginPath(); x.ellipse(c, z * 0.53, z * 0.23, z * 0.21, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      auge(c - z * 0.09, z * 0.49, z * 0.045, 0); auge(c + z * 0.09, z * 0.49, z * 0.045, 0);
      kreis(c, z * 0.58, z * 0.036, '#1e1414'); kreis(c - z * 0.012, z * 0.57, z * 0.011, '#fff');
      backe(c - z * 0.15, z * 0.6, z * 0.032); backe(c + z * 0.15, z * 0.6, z * 0.032);
      laecheln(c, z * 0.65, z * 0.035);
      g = x.createRadialGradient(c + z * 0.1, z * 0.13, z * 0.01, c + z * 0.12, z * 0.16, z * 0.075); g.addColorStop(0, '#ff9a8a'); g.addColorStop(0.5, '#e02a1a'); g.addColorStop(1, '#8a0a0a');
      kreis(c + z * 0.12, z * 0.16, z * 0.07, g); kreis(c + z * 0.095, z * 0.135, z * 0.018, 'rgba(255,255,255,.7)');
      x.strokeStyle = '#5a3a1a'; x.lineWidth = Math.max(1, z * 0.014); x.beginPath(); x.moveTo(c + z * 0.12, z * 0.095); x.lineTo(c + z * 0.13, z * 0.065); x.stroke();
      oval(c + z * 0.16, z * 0.075, z * 0.03, z * 0.014, '#4aa83a', -0.4);
    } else if (fig === 'rabe') { // Rabe mit Zylinderhütchen und goldenem Monokel
      koerper('#2a2a3a', '#0a0a12');
      x.strokeStyle = 'rgba(140,150,220,.25)'; x.lineWidth = 1; for (var q5 = 0; q5 < 6; q5++) { x.beginPath(); x.arc(c - z * 0.25 + q5 * z * 0.1, z * 0.86, z * 0.05, 0.2, 2.9); x.stroke(); }
      g = x.createRadialGradient(c - z * 0.08, z * 0.4, z * 0.05, c, z * 0.48, z * 0.3); g.addColorStop(0, '#4c4c68'); g.addColorStop(1, '#121220');
      kreis(c, z * 0.48, z * 0.26, g);
      oval(c - z * 0.1, z * 0.36, z * 0.08, z * 0.03, 'rgba(140,160,255,.28)', -0.5);
      auge(c - z * 0.1, z * 0.44, z * 0.05, 0); auge(c + z * 0.1, z * 0.44, z * 0.05, 0);
      g = x.createLinearGradient(0, z * 0.5, 0, z * 0.68); g.addColorStop(0, '#6a6a78'); g.addColorStop(1, '#2a2a34');
      x.fillStyle = g; x.beginPath(); x.moveTo(c - z * 0.075, z * 0.52); x.quadraticCurveTo(c, z * 0.49, c + z * 0.075, z * 0.52); x.quadraticCurveTo(c + z * 0.03, z * 0.6, c, z * 0.69); x.quadraticCurveTo(c - z * 0.03, z * 0.6, c - z * 0.075, z * 0.52); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 1; x.beginPath(); x.moveTo(c - z * 0.04, z * 0.53); x.quadraticCurveTo(c - z * 0.015, z * 0.58, c - z * 0.005, z * 0.64); x.stroke();
      backe(c - z * 0.17, z * 0.56, z * 0.035); backe(c + z * 0.17, z * 0.56, z * 0.035);
      x.strokeStyle = '#ffd23a'; x.lineWidth = Math.max(1.5, z * 0.02); x.beginPath(); x.arc(c + z * 0.1, z * 0.44, z * 0.075, 0, 6.2832); x.stroke();   // Monokel
      x.lineWidth = Math.max(0.8, z * 0.008); x.beginPath(); x.moveTo(c + z * 0.17, z * 0.47); x.quadraticCurveTo(c + z * 0.24, z * 0.62, c + z * 0.2, z * 0.76); x.stroke();
      x.fillStyle = '#1a1a22'; x.beginPath(); x.ellipse(c, z * 0.26, z * 0.17, z * 0.035, 0, 0, 6.2832); x.fill();   // Zylinder
      g = x.createLinearGradient(c - z * 0.1, 0, c + z * 0.1, 0); g.addColorStop(0, '#2a2a36'); g.addColorStop(0.35, '#4a4a5a'); g.addColorStop(1, '#14141c');
      x.fillStyle = g; x.fillRect(c - z * 0.1, z * 0.07, z * 0.2, z * 0.19); x.beginPath(); x.ellipse(c, z * 0.07, z * 0.1, z * 0.02, 0, 0, 6.2832); x.fill();
      x.fillStyle = '#c81e2a'; x.fillRect(c - z * 0.1, z * 0.2, z * 0.2, z * 0.035);
    } else if (fig === 'husky') { // Husky mit blauen Augen, weißer Maske und rotem Halstuch
      koerper('#d8e0ea', '#8a98aa');
      x.fillStyle = '#d8283a'; x.beginPath(); x.ellipse(c, z * 0.75, z * 0.22, z * 0.05, 0, 0, 6.2832); x.fill();
      x.beginPath(); x.moveTo(c + z * 0.04, z * 0.76); x.lineTo(c + z * 0.16, z * 0.9); x.lineTo(c + z * 0.08, z * 0.92); x.closePath(); x.fill();
      kreis(c + z * 0.03, z * 0.76, z * 0.035, '#b81e2a');
      [-1, 1].forEach(function (s) { x.fillStyle = '#4a5464'; x.beginPath(); x.moveTo(c + s * z * 0.08, z * 0.3); x.lineTo(c + s * z * 0.22, z * 0.08); x.lineTo(c + s * z * 0.26, z * 0.36); x.closePath(); x.fill();
        x.fillStyle = '#f6c8d0'; x.beginPath(); x.moveTo(c + s * z * 0.13, z * 0.3); x.lineTo(c + s * z * 0.215, z * 0.15); x.lineTo(c + s * z * 0.23, z * 0.33); x.closePath(); x.fill(); });
      g = x.createRadialGradient(c - z * 0.08, z * 0.38, z * 0.05, c, z * 0.48, z * 0.3); g.addColorStop(0, '#8a94a4'); g.addColorStop(1, '#3a4454');
      kreis(c, z * 0.48, z * 0.27, g);
      oval(c, z * 0.6, z * 0.2, z * 0.16, '#f6f8fc'); oval(c, z * 0.36, z * 0.035, z * 0.1, '#f6f8fc');
      oval(c - z * 0.1, z * 0.37, z * 0.04, z * 0.022, '#f6f8fc', 0.3); oval(c + z * 0.1, z * 0.37, z * 0.04, z * 0.022, '#f6f8fc', -0.3);
      [-1, 1].forEach(function (s) { var ex = c + s * z * 0.1, ey = z * 0.45; kreis(ex, ey, z * 0.052, '#fff'); kreis(ex, ey + z * 0.004, z * 0.036, '#4aa8ff'); kreis(ex, ey + z * 0.006, z * 0.018, '#10203a'); kreis(ex - z * 0.012, ey - z * 0.008, z * 0.01, '#fff'); });
      oval(c, z * 0.56, z * 0.048, z * 0.034, '#1a1a22'); kreis(c - z * 0.014, z * 0.55, z * 0.011, '#fff');
      oval(c, z * 0.665, z * 0.03, z * 0.035, '#ff7a8a');
      laecheln(c, z * 0.63, z * 0.05);
      backe(c - z * 0.17, z * 0.6, z * 0.035); backe(c + z * 0.17, z * 0.6, z * 0.035);
    } else if (fig === 'elefant') { // Elefant mit großen Ohren, Rüssel nach unten und rosa Schleife
      koerper('#9aa2b2', '#5a6274');
      [-1, 1].forEach(function (s) { oval(c + s * z * 0.3, z * 0.46, z * 0.17, z * 0.22, '#8a92a4', s * 0.15); oval(c + s * z * 0.31, z * 0.47, z * 0.11, z * 0.15, '#e8b8c4', s * 0.15); });
      g = x.createRadialGradient(c - z * 0.07, z * 0.36, z * 0.05, c, z * 0.45, z * 0.28); g.addColorStop(0, '#c2cad8'); g.addColorStop(1, '#6a7284');
      kreis(c, z * 0.45, z * 0.24, g);
      g = x.createLinearGradient(c - z * 0.06, 0, c + z * 0.06, 0); g.addColorStop(0, '#7a8294'); g.addColorStop(0.5, '#aab2c2'); g.addColorStop(1, '#6a7284');
      x.fillStyle = g; x.beginPath(); x.moveTo(c - z * 0.065, z * 0.5); x.lineTo(c - z * 0.05, z * 0.78); x.quadraticCurveTo(c - z * 0.04, z * 0.86, c + z * 0.04, z * 0.86);
      x.quadraticCurveTo(c + z * 0.1, z * 0.85, c + z * 0.1, z * 0.79); x.lineTo(c + z * 0.06, z * 0.79); x.quadraticCurveTo(c + z * 0.055, z * 0.82, c + z * 0.035, z * 0.81); x.lineTo(c + z * 0.065, z * 0.5); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(60,64,80,.45)'; x.lineWidth = Math.max(0.8, z * 0.008); for (var q6 = 0; q6 < 5; q6++) { var wy = z * (0.6 + q6 * 0.045); x.beginPath(); x.moveTo(c - z * 0.05, wy); x.quadraticCurveTo(c, wy + z * 0.012, c + z * 0.055, wy); x.stroke(); }
      auge(c - z * 0.1, z * 0.43, z * 0.05, 0); auge(c + z * 0.1, z * 0.43, z * 0.05, 0);
      backe(c - z * 0.15, z * 0.54, z * 0.035); backe(c + z * 0.15, z * 0.54, z * 0.035);
      x.strokeStyle = '#2a1020'; x.lineWidth = Math.max(1.2, z * 0.022); x.lineCap = 'round';
      x.beginPath(); x.arc(c - z * 0.1, z * 0.56, z * 0.035, 0.4, 1.9); x.stroke(); x.beginPath(); x.arc(c + z * 0.1, z * 0.56, z * 0.035, 1.24, 2.74); x.stroke();
      x.fillStyle = '#ff7ab0'; [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(c + z * 0.04, z * 0.22); x.lineTo(c + z * 0.04 + s * z * 0.1, z * 0.17); x.lineTo(c + z * 0.04 + s * z * 0.1, z * 0.27); x.closePath(); x.fill(); });
      kreis(c + z * 0.04, z * 0.22, z * 0.025, '#e8508a');
    } else if (fig === 'kuh') { // Kuh mit schwarzen Flecken, rosa Schnauze und Blumenkranz
      koerper('#f8f8f8', '#c8c8d0');
      x.save(); x.beginPath(); x.ellipse(c, z * 1.02, z * 0.42, z * 0.3, 0, Math.PI, 0); x.clip();
      oval(c - z * 0.2, z * 0.86, z * 0.1, z * 0.07, '#2a2a32', 0.4); oval(c + z * 0.25, z * 0.92, z * 0.08, z * 0.06, '#2a2a32', -0.3);
      x.restore();
      x.strokeStyle = '#e8dcc0'; x.lineWidth = Math.max(2, z * 0.04); x.lineCap = 'round';
      [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(c + s * z * 0.12, z * 0.28); x.quadraticCurveTo(c + s * z * 0.2, z * 0.22, c + s * z * 0.2, z * 0.14); x.stroke(); });
      [-1, 1].forEach(function (s) { oval(c + s * z * 0.27, z * 0.38, z * 0.1, z * 0.045, '#f2f2f2', s * 0.35); oval(c + s * z * 0.28, z * 0.385, z * 0.06, z * 0.022, '#ffb8c4', s * 0.35); });
      g = x.createRadialGradient(c - z * 0.07, z * 0.38, z * 0.05, c, z * 0.48, z * 0.3); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#dcdce4');
      x.beginPath(); x.ellipse(c, z * 0.48, z * 0.22, z * 0.26, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      oval(c + z * 0.1, z * 0.36, z * 0.075, z * 0.06, '#2a2a32', 0.4); oval(c - z * 0.15, z * 0.5, z * 0.04, z * 0.05, '#2a2a32', 0.2);
      oval(c, z * 0.64, z * 0.16, z * 0.1, '#ffb8c4');
      oval(c - z * 0.055, z * 0.63, z * 0.022, z * 0.03, '#c86a7a'); oval(c + z * 0.055, z * 0.63, z * 0.022, z * 0.03, '#c86a7a');
      auge(c - z * 0.095, z * 0.45, z * 0.05, 0); auge(c + z * 0.095, z * 0.45, z * 0.05, 0);
      laecheln(c, z * 0.7, z * 0.04);
      backe(c - z * 0.16, z * 0.55, z * 0.03); backe(c + z * 0.16, z * 0.55, z * 0.03);
      var BF = ['#ff6a8a', '#ffd23a', '#8ab8ff', '#ff9a4a', '#c88aff', '#ff6a8a', '#ffd23a'];
      BF.forEach(function (f, q) { var a = Math.PI * (1.15 + q * 0.7 / 6), fx = c + Math.cos(a) * z * 0.2, fy = z * 0.48 + Math.sin(a) * z * 0.24; for (var b = 0; b < 5; b++) { var ba = b * 1.2566; kreis(fx + Math.cos(ba) * z * 0.02, fy + Math.sin(ba) * z * 0.02, z * 0.017, f); } kreis(fx, fy, z * 0.012, '#fff6c0'); });
    } else if (fig === 'loewe') { // Löwe mit Lockenmähne und runder Brille
      koerper('#e8a84a', '#b8741e');
      for (var m = 0; m < 16; m++) { var ma = m / 16 * 6.2832; kreis(c + Math.cos(ma) * z * 0.27, z * 0.47 + Math.sin(ma) * z * 0.27, z * 0.09, m % 2 ? '#c8601a' : '#e07a22'); }
      kreis(c - z * 0.17, z * 0.29, z * 0.05, '#e8a040'); kreis(c + z * 0.17, z * 0.29, z * 0.05, '#e8a040');
      kreis(c - z * 0.17, z * 0.29, z * 0.026, '#c87a3a'); kreis(c + z * 0.17, z * 0.29, z * 0.026, '#c87a3a');
      g = x.createRadialGradient(c - z * 0.07, z * 0.38, z * 0.05, c, z * 0.47, z * 0.26); g.addColorStop(0, '#ffd88a'); g.addColorStop(1, '#e09a3a');
      kreis(c, z * 0.47, z * 0.22, g);
      oval(c - z * 0.05, z * 0.59, z * 0.065, z * 0.05, '#fff0d0'); oval(c + z * 0.05, z * 0.59, z * 0.065, z * 0.05, '#fff0d0');
      x.fillStyle = '#8a4a3a'; x.beginPath(); x.moveTo(c - z * 0.04, z * 0.535); x.lineTo(c + z * 0.04, z * 0.535); x.lineTo(c, z * 0.575); x.closePath(); x.fill();
      kreis(c - z * 0.07, z * 0.6, z * 0.006, '#8a4a3a'); kreis(c - z * 0.04, z * 0.615, z * 0.006, '#8a4a3a'); kreis(c + z * 0.07, z * 0.6, z * 0.006, '#8a4a3a'); kreis(c + z * 0.04, z * 0.615, z * 0.006, '#8a4a3a');
      auge(c - z * 0.085, z * 0.45, z * 0.045, 0); auge(c + z * 0.085, z * 0.45, z * 0.045, 0);
      x.strokeStyle = '#3a2a4a'; x.lineWidth = Math.max(1.2, z * 0.014);   // runde Brille
      x.beginPath(); x.arc(c - z * 0.085, z * 0.45, z * 0.065, 0, 6.2832); x.stroke(); x.beginPath(); x.arc(c + z * 0.085, z * 0.45, z * 0.065, 0, 6.2832); x.stroke();
      x.beginPath(); x.moveTo(c - z * 0.02, z * 0.44); x.quadraticCurveTo(c, z * 0.425, c + z * 0.02, z * 0.44); x.stroke();
      backe(c - z * 0.15, z * 0.56, z * 0.03); backe(c + z * 0.15, z * 0.56, z * 0.03);
      laecheln(c, z * 0.64, z * 0.035);
    } else if (fig === 'hamster') { // 14.12. nachts: Hamster mit dicken Backen (eine stibitzte Münze schaut heraus) und grünem Halstuch
      koerper('#e8a050', '#a8641e');
      oval(c, z * 0.92, z * 0.16, z * 0.12, '#fff4e0');
      x.fillStyle = '#3aa85a'; x.beginPath(); x.moveTo(c - z * 0.21, z * 0.73); x.lineTo(c + z * 0.21, z * 0.73); x.lineTo(c, z * 0.89); x.closePath(); x.fill();
      kreis(c - z * 0.07, z * 0.77, z * 0.015, '#eaffea'); kreis(c + z * 0.06, z * 0.76, z * 0.015, '#eaffea'); kreis(c, z * 0.83, z * 0.015, '#eaffea');
      kreis(c - z * 0.2, z * 0.25, z * 0.075, '#d88a3a'); kreis(c + z * 0.2, z * 0.25, z * 0.075, '#d88a3a');
      kreis(c - z * 0.2, z * 0.25, z * 0.045, '#ffb8b0'); kreis(c + z * 0.2, z * 0.25, z * 0.045, '#ffb8b0');
      g = x.createRadialGradient(c - z * 0.08, z * 0.37, z * 0.05, c, z * 0.46, z * 0.3); g.addColorStop(0, '#f8bc6a'); g.addColorStop(1, '#c8782a');
      kreis(c, z * 0.46, z * 0.26, g);
      oval(c - z * 0.17, z * 0.58, z * 0.14, z * 0.12, '#fff2dc'); oval(c + z * 0.17, z * 0.58, z * 0.14, z * 0.12, '#fff2dc');   // dicke Backen
      g = x.createRadialGradient(c + z * 0.26, z * 0.59, 1, c + z * 0.27, z * 0.6, z * 0.05); g.addColorStop(0, '#fff3a0'); g.addColorStop(1, '#d8a020');
      kreis(c + z * 0.27, z * 0.6, z * 0.045, g); x.strokeStyle = '#a8780e'; x.lineWidth = 1; x.stroke();   // stibitzte Münze
      auge(c - z * 0.1, z * 0.43, z * 0.055, 0.2); auge(c + z * 0.1, z * 0.43, z * 0.055, 0.2);
      oval(c, z * 0.52, z * 0.032, z * 0.024, '#e86a7a'); kreis(c - z * 0.01, z * 0.513, z * 0.009, '#fff');
      x.fillStyle = '#fff'; x.fillRect(c - z * 0.02, z * 0.585, z * 0.04, z * 0.04); x.strokeStyle = 'rgba(150,100,60,.6)'; x.lineWidth = 0.8; x.strokeRect(c - z * 0.02, z * 0.585, z * 0.04, z * 0.04);
      laecheln(c, z * 0.56, z * 0.04);
    } else if (fig === 'robbe') { // Robbe mit rot-weißer Pudelmütze und Schnurrhaaren
      koerper('#8a9aae', '#4a5a6e');
      oval(c, z * 0.92, z * 0.17, z * 0.12, '#c8d4e2');
      g = x.createRadialGradient(c - z * 0.08, z * 0.4, z * 0.05, c, z * 0.5, z * 0.3); g.addColorStop(0, '#c2cfdf'); g.addColorStop(1, '#6a7a90');
      kreis(c, z * 0.5, z * 0.27, g);
      kreis(c - z * 0.18, z * 0.42, z * 0.018, 'rgba(60,70,90,.35)'); kreis(c + z * 0.2, z * 0.52, z * 0.014, 'rgba(60,70,90,.35)'); kreis(c + z * 0.15, z * 0.38, z * 0.011, 'rgba(60,70,90,.35)');
      oval(c, z * 0.61, z * 0.13, z * 0.09, '#e2e8f2');
      x.strokeStyle = 'rgba(40,44,56,.65)'; x.lineWidth = Math.max(0.8, z * 0.008); x.lineCap = 'round';
      [-1, 1].forEach(function (s) { for (var q = 0; q < 3; q++) { x.beginPath(); x.moveTo(c + s * z * 0.08, z * (0.6 + q * 0.022)); x.lineTo(c + s * z * 0.23, z * (0.57 + q * 0.04)); x.stroke(); } });
      oval(c, z * 0.565, z * 0.042, z * 0.03, '#2a2a36'); kreis(c - z * 0.012, z * 0.556, z * 0.01, '#fff');
      auge(c - z * 0.1, z * 0.47, z * 0.062, 0); auge(c + z * 0.1, z * 0.47, z * 0.062, 0);
      backe(c - z * 0.17, z * 0.57, z * 0.035); backe(c + z * 0.17, z * 0.57, z * 0.035);
      laecheln(c, z * 0.66, z * 0.035);
      g = x.createLinearGradient(0, z * 0.12, 0, z * 0.32); g.addColorStop(0, '#ff6a6a'); g.addColorStop(1, '#b81e2a');
      x.beginPath(); x.ellipse(c, z * 0.32, z * 0.25, z * 0.2, 0, Math.PI, 0); x.fillStyle = g; x.fill();   // Pudelmütze
      x.strokeStyle = 'rgba(255,255,255,.92)'; x.lineWidth = Math.max(1.4, z * 0.028);
      x.beginPath(); x.ellipse(c, z * 0.32, z * 0.17, z * 0.13, 0, Math.PI * 1.08, Math.PI * 1.92); x.stroke();
      x.fillStyle = '#ffffff'; x.fillRect(c - z * 0.26, z * 0.29, z * 0.52, z * 0.05);
      kreis(c, z * 0.12, z * 0.05, '#ffffff'); kreis(c - z * 0.015, z * 0.105, z * 0.018, 'rgba(220,230,245,.9)');
    } else if (fig === 'dachs') { // Dachs in gelber Bauarbeiter-Weste mit Leuchtstreifen
      koerper('#f2c43a', '#c8901a');
      x.save(); x.beginPath(); x.ellipse(c, z * 1.02, z * 0.42, z * 0.3, 0, Math.PI, 0); x.clip();
      x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(c - z * 0.45, z * 0.86, z * 0.9, z * 0.035);
      x.fillStyle = '#6a6a76'; x.beginPath(); x.moveTo(c - z * 0.09, z * 0.72); x.lineTo(c + z * 0.09, z * 0.72); x.lineTo(c, z * 0.86); x.closePath(); x.fill();
      x.restore();
      kreis(c - z * 0.22, z * 0.28, z * 0.06, '#4a4a56'); kreis(c + z * 0.22, z * 0.28, z * 0.06, '#4a4a56');
      kreis(c - z * 0.22, z * 0.28, z * 0.03, '#e8e8ee'); kreis(c + z * 0.22, z * 0.28, z * 0.03, '#e8e8ee');
      g = x.createRadialGradient(c - z * 0.08, z * 0.4, z * 0.05, c, z * 0.48, z * 0.3); g.addColorStop(0, '#a4a4b0'); g.addColorStop(1, '#5e5e6a');
      kreis(c, z * 0.48, z * 0.27, g);
      x.fillStyle = '#f6f6fa'; x.beginPath(); x.moveTo(c - z * 0.045, z * 0.215); x.quadraticCurveTo(c, z * 0.2, c + z * 0.045, z * 0.215); x.lineTo(c + z * 0.075, z * 0.56); x.lineTo(c - z * 0.075, z * 0.56); x.closePath(); x.fill();
      x.fillStyle = '#1e1e26'; [-1, 1].forEach(function (s) { x.beginPath(); x.ellipse(c + s * z * 0.13, z * 0.42, z * 0.06, z * 0.15, s * 0.28, 0, 6.2832); x.fill(); });
      oval(c, z * 0.61, z * 0.13, z * 0.09, '#f6f6fa');
      auge(c - z * 0.125, z * 0.44, z * 0.045, 0); auge(c + z * 0.125, z * 0.44, z * 0.045, 0);
      oval(c, z * 0.57, z * 0.045, z * 0.03, '#1e1e26'); kreis(c - z * 0.015, z * 0.56, z * 0.011, '#fff');
      backe(c - z * 0.18, z * 0.6, z * 0.035); backe(c + z * 0.18, z * 0.6, z * 0.035);
      laecheln(c, z * 0.665, z * 0.04);
    } else if (fig === 'panda') { // Panda mit blauem Tintenklecks auf der Stirn und Bambusblatt am Ohr
      koerper('#2a2a32', '#0e0e14');
      oval(c, z * 0.92, z * 0.16, z * 0.12, '#f4f4f8');
      kreis(c - z * 0.21, z * 0.26, z * 0.08, '#1e1e26'); kreis(c + z * 0.21, z * 0.26, z * 0.08, '#1e1e26');
      x.save(); x.translate(c - z * 0.3, z * 0.2); x.rotate(-0.7);   // Bambusblatt hinterm Ohr
      oval(0, 0, z * 0.035, z * 0.1, '#5ab84a'); x.strokeStyle = '#2e7a2a'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, -z * 0.09); x.lineTo(0, z * 0.09); x.stroke();
      x.restore();
      g = x.createRadialGradient(c - z * 0.08, z * 0.38, z * 0.05, c, z * 0.48, z * 0.3); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d2d4de');
      kreis(c, z * 0.48, z * 0.27, g);
      x.fillStyle = '#1e1e26'; [-1, 1].forEach(function (s) { x.beginPath(); x.ellipse(c + s * z * 0.11, z * 0.46, z * 0.07, z * 0.095, -s * 0.5, 0, 6.2832); x.fill(); });
      auge(c - z * 0.105, z * 0.45, z * 0.045, 0.2); auge(c + z * 0.115, z * 0.45, z * 0.045, 0.2);
      oval(c, z * 0.565, z * 0.045, z * 0.03, '#1e1e26'); kreis(c - z * 0.015, z * 0.555, z * 0.011, '#fff');
      backe(c - z * 0.18, z * 0.6, z * 0.035); backe(c + z * 0.18, z * 0.6, z * 0.035);
      laecheln(c, z * 0.655, z * 0.04);
      kreis(c + z * 0.06, z * 0.3, z * 0.035, '#2a4ab8'); kreis(c + z * 0.1, z * 0.27, z * 0.014, '#2a4ab8'); kreis(c + z * 0.02, z * 0.335, z * 0.012, '#2a4ab8');
      kreis(c + z * 0.05, z * 0.29, z * 0.01, 'rgba(255,255,255,.55)');
    } else if (fig === 'ziege') { // Ziege mit Hörnchen, Bart und Glocke am roten Halsband
      koerper('#f0e8dc', '#b8a890');
      x.strokeStyle = '#b8a070'; x.lineWidth = Math.max(2, z * 0.05); x.lineCap = 'round';
      [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(c + s * z * 0.08, z * 0.27); x.quadraticCurveTo(c + s * z * 0.12, z * 0.08, c + s * z * 0.25, z * 0.13); x.stroke(); });
      [-1, 1].forEach(function (s) { oval(c + s * z * 0.3, z * 0.4, z * 0.11, z * 0.05, '#e6dccc', s * 0.45); oval(c + s * z * 0.31, z * 0.405, z * 0.065, z * 0.025, '#f6c8c0', s * 0.45); });
      g = x.createRadialGradient(c - z * 0.08, z * 0.38, z * 0.05, c, z * 0.48, z * 0.3); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d8ccb8');
      x.beginPath(); x.ellipse(c, z * 0.47, z * 0.23, z * 0.28, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      kreis(c - z * 0.045, z * 0.24, z * 0.045, '#faf5ee'); kreis(c + z * 0.035, z * 0.225, z * 0.05, '#faf5ee');   // Stirnlöckchen
      oval(c, z * 0.62, z * 0.12, z * 0.09, '#f6eee4');
      kreis(c - z * 0.035, z * 0.6, z * 0.012, '#8a6a5a'); kreis(c + z * 0.035, z * 0.6, z * 0.012, '#8a6a5a');
      auge(c - z * 0.1, z * 0.44, z * 0.05, 0); auge(c + z * 0.1, z * 0.44, z * 0.05, 0);
      backe(c - z * 0.16, z * 0.56, z * 0.035); backe(c + z * 0.16, z * 0.56, z * 0.035);
      laecheln(c, z * 0.66, z * 0.035);
      x.strokeStyle = '#c8202a'; x.lineWidth = Math.max(2, z * 0.04); x.beginPath(); x.ellipse(c, z * 0.73, z * 0.2, z * 0.05, 0, 0, Math.PI); x.stroke();   // Halsband
      x.fillStyle = '#ece0cc'; x.beginPath(); x.moveTo(c - z * 0.045, z * 0.7); x.lineTo(c + z * 0.045, z * 0.7); x.lineTo(c, z * 0.8); x.closePath(); x.fill();   // Bart
      g = x.createLinearGradient(c - z * 0.05, 0, c + z * 0.05, 0); g.addColorStop(0, '#fff0a0'); g.addColorStop(0.5, '#f2c230'); g.addColorStop(1, '#a8780e');
      x.beginPath(); x.moveTo(c - z * 0.055, z * 0.92); x.quadraticCurveTo(c - z * 0.055, z * 0.81, c, z * 0.81); x.quadraticCurveTo(c + z * 0.055, z * 0.81, c + z * 0.055, z * 0.92); x.closePath(); x.fillStyle = g; x.fill();
      kreis(c, z * 0.93, z * 0.016, '#8a6010');
    } else if (fig === 'katze') { // getigerte Katze im Ringelpulli
      koerper('#2a2a36', '#14141c');
      x.save(); x.beginPath(); x.ellipse(c, z * 1.02, z * 0.42, z * 0.3, 0, Math.PI, 0); x.clip();
      x.fillStyle = '#f4f4f8'; for (var ks = 0; ks < 4; ks++) x.fillRect(c - z * 0.45, z * (0.77 + ks * 0.07), z * 0.9, z * 0.033);
      x.restore();
      [-1, 1].forEach(function (s) {
        x.fillStyle = '#e8963a'; x.beginPath(); x.moveTo(c + s * z * 0.07, z * 0.3); x.lineTo(c + s * z * 0.24, z * 0.07); x.lineTo(c + s * z * 0.29, z * 0.37); x.closePath(); x.fill();
        x.fillStyle = '#ffc0c8'; x.beginPath(); x.moveTo(c + s * z * 0.13, z * 0.3); x.lineTo(c + s * z * 0.23, z * 0.15); x.lineTo(c + s * z * 0.26, z * 0.34); x.closePath(); x.fill();
      });
      g = x.createRadialGradient(c - z * 0.08, z * 0.38, z * 0.05, c, z * 0.48, z * 0.3); g.addColorStop(0, '#ffb45a'); g.addColorStop(1, '#d0762a');
      kreis(c, z * 0.48, z * 0.27, g);
      x.strokeStyle = '#a8501a'; x.lineWidth = Math.max(1.4, z * 0.026); x.lineCap = 'round';
      [[0, 0.225, 0.3], [-0.075, 0.24, 0.3], [0.075, 0.24, 0.3]].forEach(function (s) { x.beginPath(); x.moveTo(c + s[0] * z, s[1] * z); x.lineTo(c + s[0] * z, s[2] * z); x.stroke(); });
      [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(c + s * z * 0.27, z * 0.46); x.lineTo(c + s * z * 0.2, z * 0.47); x.moveTo(c + s * z * 0.265, z * 0.52); x.lineTo(c + s * z * 0.2, z * 0.515); x.stroke(); });
      oval(c, z * 0.6, z * 0.13, z * 0.09, '#fff2e0');
      [-1, 1].forEach(function (s) { kreis(c + s * z * 0.1, z * 0.45, z * 0.056, '#9ad84a'); oval(c + s * z * 0.1, z * 0.45, z * 0.018, z * 0.045, '#1a1020'); kreis(c + s * z * 0.1 - z * 0.018, z * 0.43, z * 0.013, '#fff'); });
      x.fillStyle = '#ff8aa8'; x.beginPath(); x.moveTo(c - z * 0.028, z * 0.545); x.lineTo(c + z * 0.028, z * 0.545); x.lineTo(c, z * 0.578); x.closePath(); x.fill();
      x.strokeStyle = '#5a2a1a'; x.lineWidth = Math.max(1.2, z * 0.02);
      x.beginPath(); x.moveTo(c, z * 0.578); x.quadraticCurveTo(c - z * 0.018, z * 0.62, c - z * 0.05, z * 0.6); x.moveTo(c, z * 0.578); x.quadraticCurveTo(c + z * 0.018, z * 0.62, c + z * 0.05, z * 0.6); x.stroke();
      x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = Math.max(0.8, z * 0.008);
      [-1, 1].forEach(function (s) { for (var q = 0; q < 2; q++) { x.beginPath(); x.moveTo(c + s * z * 0.09, z * (0.58 + q * 0.025)); x.lineTo(c + s * z * 0.25, z * (0.56 + q * 0.05)); x.stroke(); } });
      backe(c - z * 0.17, z * 0.57, z * 0.03); backe(c + z * 0.17, z * 0.57, z * 0.03);
    } else if (fig === 'walross') { // Walross mit Stoßzähnen und blau-weiß geringeltem Schal
      koerper('#a8765a', '#6a4430');
      x.save(); x.beginPath(); x.ellipse(c, z * 0.765, z * 0.27, z * 0.06, 0, 0, 6.2832); x.clip();
      x.fillStyle = '#3a7ad8'; x.fillRect(c - z * 0.3, z * 0.69, z * 0.6, z * 0.15);
      x.fillStyle = '#ffffff'; for (var ws = -2; ws <= 2; ws++) x.fillRect(c + ws * z * 0.11 - z * 0.02, z * 0.69, z * 0.04, z * 0.15);
      x.restore();
      x.fillStyle = '#3a7ad8'; x.fillRect(c - z * 0.21, z * 0.78, z * 0.075, z * 0.15); x.fillStyle = '#ffffff'; x.fillRect(c - z * 0.21, z * 0.84, z * 0.075, z * 0.025);
      g = x.createRadialGradient(c - z * 0.08, z * 0.38, z * 0.05, c, z * 0.47, z * 0.32); g.addColorStop(0, '#d0a084'); g.addColorStop(1, '#8a5a40');
      x.beginPath(); x.ellipse(c, z * 0.47, z * 0.28, z * 0.26, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      oval(c - z * 0.09, z * 0.58, z * 0.11, z * 0.08, '#dcb094'); oval(c + z * 0.09, z * 0.58, z * 0.11, z * 0.08, '#dcb094');
      [[-0.13, 0.56], [-0.09, 0.6], [-0.05, 0.57], [0.13, 0.56], [0.09, 0.6], [0.05, 0.57]].forEach(function (s) { kreis(c + s[0] * z, s[1] * z, z * 0.008, '#7a4a32'); });
      x.fillStyle = '#fffaf0'; x.strokeStyle = 'rgba(160,150,130,.8)'; x.lineWidth = 0.8;
      [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(c + s * z * 0.065, z * 0.63); x.quadraticCurveTo(c + s * z * 0.08, z * 0.75, c + s * z * 0.05, z * 0.81); x.quadraticCurveTo(c + s * z * 0.035, z * 0.72, c + s * z * 0.025, z * 0.64); x.closePath(); x.fill(); x.stroke(); });
      oval(c, z * 0.525, z * 0.045, z * 0.03, '#4a2a1a'); kreis(c - z * 0.014, z * 0.516, z * 0.01, '#fff');
      auge(c - z * 0.11, z * 0.42, z * 0.045, 0); auge(c + z * 0.11, z * 0.42, z * 0.045, 0);
      backe(c - z * 0.2, z * 0.5, z * 0.035); backe(c + z * 0.2, z * 0.5, z * 0.035);
    } else if (fig === 'nashorn') { // Nashorn in blauer Latzhose mit Blümchen am Ohr
      koerper('#8a94a6', '#5a6274');
      x.save(); x.beginPath(); x.ellipse(c, z * 1.02, z * 0.42, z * 0.3, 0, Math.PI, 0); x.clip();
      x.fillStyle = '#3a6ab8'; x.fillRect(c - z * 0.45, z * 0.88, z * 0.9, z * 0.2); x.fillRect(c - z * 0.14, z * 0.79, z * 0.28, z * 0.2);
      x.fillRect(c - z * 0.22, z * 0.73, z * 0.05, z * 0.16); x.fillRect(c + z * 0.17, z * 0.73, z * 0.05, z * 0.16);
      x.restore();
      kreis(c - z * 0.195, z * 0.82, z * 0.018, '#ffd24a'); kreis(c + z * 0.195, z * 0.82, z * 0.018, '#ffd24a');
      [-1, 1].forEach(function (s) { oval(c + s * z * 0.22, z * 0.25, z * 0.05, z * 0.085, '#8a94a6', s * 0.5); oval(c + s * z * 0.22, z * 0.26, z * 0.025, z * 0.05, '#e8b4bc', s * 0.5); });
      g = x.createRadialGradient(c - z * 0.08, z * 0.4, z * 0.05, c, z * 0.5, z * 0.3); g.addColorStop(0, '#bcc4d2'); g.addColorStop(1, '#6e778a');
      x.beginPath(); x.ellipse(c, z * 0.5, z * 0.26, z * 0.27, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      oval(c, z * 0.64, z * 0.16, z * 0.1, '#a8b0c0');
      g = x.createLinearGradient(c, z * 0.3, c, z * 0.58); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#d4c8b0');
      x.beginPath(); x.moveTo(c - z * 0.055, z * 0.58); x.quadraticCurveTo(c - z * 0.02, z * 0.38, c + z * 0.035, z * 0.32); x.quadraticCurveTo(c + z * 0.02, z * 0.46, c + z * 0.055, z * 0.58); x.closePath(); x.fillStyle = g; x.fill();
      x.strokeStyle = 'rgba(150,140,120,.7)'; x.lineWidth = 0.8; x.stroke();
      kreis(c - z * 0.06, z * 0.67, z * 0.014, '#4a5262'); kreis(c + z * 0.06, z * 0.67, z * 0.014, '#4a5262');
      auge(c - z * 0.13, z * 0.45, z * 0.045, 0); auge(c + z * 0.13, z * 0.45, z * 0.045, 0);
      backe(c - z * 0.19, z * 0.58, z * 0.035); backe(c + z * 0.19, z * 0.58, z * 0.035);
      laecheln(c, z * 0.71, z * 0.035);
      for (var bl = 0; bl < 5; bl++) { var ba = bl * 1.2566; kreis(c + z * 0.28 + Math.cos(ba) * z * 0.03, z * 0.17 + Math.sin(ba) * z * 0.03, z * 0.022, '#ff8ab8'); }
      kreis(c + z * 0.28, z * 0.17, z * 0.018, '#ffd24a');
    } else if (fig === 'frosch') { // Frosch mit goldenem Krönchen (der Froschkönig)
      koerper('#4aa83a', '#2a6a22');
      oval(c, z * 0.92, z * 0.17, z * 0.12, '#d8f0a8');
      g = x.createRadialGradient(c - z * 0.1, z * 0.44, z * 0.05, c, z * 0.52, z * 0.34); g.addColorStop(0, '#94de72'); g.addColorStop(1, '#3a9a2e');
      x.beginPath(); x.ellipse(c, z * 0.53, z * 0.3, z * 0.22, 0, 0, 6.2832); x.fillStyle = g; x.fill();
      kreis(c - z * 0.14, z * 0.36, z * 0.1, '#74cc56'); kreis(c + z * 0.14, z * 0.36, z * 0.1, '#74cc56');
      auge(c - z * 0.14, z * 0.36, z * 0.068, 0); auge(c + z * 0.14, z * 0.36, z * 0.068, 0);
      kreis(c - z * 0.035, z * 0.5, z * 0.01, '#1e5a1a'); kreis(c + z * 0.035, z * 0.5, z * 0.01, '#1e5a1a');
      x.strokeStyle = '#1e5a1a'; x.lineWidth = Math.max(1.6, z * 0.03); x.lineCap = 'round';
      x.beginPath(); x.arc(c, z * 0.48, z * 0.17, 0.22 * Math.PI, 0.78 * Math.PI); x.stroke();
      backe(c - z * 0.21, z * 0.58, z * 0.045); backe(c + z * 0.21, z * 0.58, z * 0.045);
      kreis(c - z * 0.2, z * 0.68, z * 0.014, 'rgba(40,110,30,.5)'); kreis(c + z * 0.17, z * 0.7, z * 0.011, 'rgba(40,110,30,.5)');
      g = x.createLinearGradient(c, z * 0.1, c, z * 0.27); g.addColorStop(0, '#fff3a0'); g.addColorStop(0.5, '#f2c230'); g.addColorStop(1, '#b8860e');
      x.beginPath(); x.moveTo(c - z * 0.1, z * 0.27); x.lineTo(c - z * 0.11, z * 0.14); x.lineTo(c - z * 0.05, z * 0.2); x.lineTo(c, z * 0.11); x.lineTo(c + z * 0.05, z * 0.2); x.lineTo(c + z * 0.11, z * 0.14); x.lineTo(c + z * 0.1, z * 0.27); x.closePath();
      x.fillStyle = g; x.fill(); x.strokeStyle = '#a8780e'; x.lineWidth = 1; x.stroke();
      kreis(c, z * 0.225, z * 0.02, '#e8384a'); kreis(c - z * 0.006, z * 0.218, z * 0.007, '#fff');
    } else if (fig === 'moewe') { // Möwe mit Matrosenmütze und blauem Matrosenkragen
      koerper('#c8ced8', '#8a94a6');
      oval(c, z * 0.93, z * 0.18, z * 0.13, '#ffffff');
      x.fillStyle = '#2a4a9a'; x.beginPath(); x.moveTo(c - z * 0.23, z * 0.74); x.lineTo(c + z * 0.23, z * 0.74); x.lineTo(c, z * 0.87); x.closePath(); x.fill();
      x.strokeStyle = '#ffffff'; x.lineWidth = Math.max(1, z * 0.012); x.beginPath(); x.moveTo(c - z * 0.19, z * 0.755); x.lineTo(c, z * 0.85); x.lineTo(c + z * 0.19, z * 0.755); x.stroke();
      g = x.createRadialGradient(c - z * 0.08, z * 0.38, z * 0.05, c, z * 0.47, z * 0.3); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d6dce6');
      kreis(c, z * 0.47, z * 0.26, g);
      auge(c - z * 0.09, z * 0.44, z * 0.05, 0.3); auge(c + z * 0.09, z * 0.44, z * 0.05, 0.3);
      backe(c - z * 0.16, z * 0.55, z * 0.035); backe(c + z * 0.16, z * 0.55, z * 0.035);
      x.fillStyle = '#ffc83a'; x.beginPath(); x.moveTo(c - z * 0.06, z * 0.52); x.lineTo(c + z * 0.06, z * 0.52); x.quadraticCurveTo(c + z * 0.04, z * 0.62, c, z * 0.645); x.quadraticCurveTo(c - z * 0.04, z * 0.62, c - z * 0.06, z * 0.52); x.fill();
      x.strokeStyle = '#c88a10'; x.lineWidth = 1; x.stroke();
      kreis(c + z * 0.015, z * 0.6, z * 0.012, '#e8384a');
      x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(c, z * 0.255, z * 0.21, z * 0.065, 0, 0, 6.2832); x.fill(); x.strokeStyle = '#b8c0cc'; x.lineWidth = 1; x.stroke();
      x.beginPath(); x.ellipse(c, z * 0.215, z * 0.13, z * 0.085, 0, Math.PI, 0); x.fillStyle = '#ffffff'; x.fill(); x.stroke();
      x.fillStyle = '#2a4a9a'; x.fillRect(c - z * 0.13, z * 0.2, z * 0.26, z * 0.032);
      kreis(c, z * 0.125, z * 0.026, '#e8384a');
    } else { // waschbaer
      koerper('#6a6a78', '#34343e');
      oval(c, z * 0.92, z * 0.16, z * 0.12, '#e8e8ee');
      x.fillStyle = '#5a5a68'; x.beginPath(); x.moveTo(c - z * 0.28, z * 0.3); x.lineTo(c - z * 0.2, z * 0.1); x.lineTo(c - z * 0.08, z * 0.25); x.fill(); x.beginPath(); x.moveTo(c + z * 0.28, z * 0.3); x.lineTo(c + z * 0.2, z * 0.1); x.lineTo(c + z * 0.08, z * 0.25); x.fill();
      x.fillStyle = '#ffb8c8'; x.beginPath(); x.moveTo(c - z * 0.24, z * 0.27); x.lineTo(c - z * 0.2, z * 0.15); x.lineTo(c - z * 0.13, z * 0.25); x.fill(); x.beginPath(); x.moveTo(c + z * 0.24, z * 0.27); x.lineTo(c + z * 0.2, z * 0.15); x.lineTo(c + z * 0.13, z * 0.25); x.fill();
      g = x.createRadialGradient(c - z * 0.08, z * 0.4, z * 0.05, c, z * 0.48, z * 0.3); g.addColorStop(0, '#9a9aa8'); g.addColorStop(1, '#5a5a68');
      kreis(c, z * 0.48, z * 0.27, g);
      oval(c, z * 0.6, z * 0.15, z * 0.1, '#f4f4f8');
      x.fillStyle = '#22222a'; x.beginPath(); x.ellipse(c - z * 0.11, z * 0.45, z * 0.11, z * 0.065, -0.25, 0, 6.2832); x.fill(); x.beginPath(); x.ellipse(c + z * 0.11, z * 0.45, z * 0.11, z * 0.065, 0.25, 0, 6.2832); x.fill();   // Maske
      auge(c - z * 0.1, z * 0.45, z * 0.045, 0); auge(c + z * 0.1, z * 0.45, z * 0.045, 0);
      kreis(c, z * 0.56, z * 0.035, '#22222a');
      laecheln(c, z * 0.64, z * 0.04);
    }
    x.restore();
    if (mal > 0) { var sm = bossSchmuck(mal); maleAnstecker(x, sm[0], c + z * 0.27, z * 0.86, z * 0.08); if (sm.length > 1) maleAnstecker(x, sm[1], c - z * 0.27, z * 0.86, z * 0.08); }
  }
  // 15.12. nachts: Kommt ein Endgegner wieder (ab Reise 13 = Level 7.681 als „II“, „III“ …), trägt er jedes Mal einen neuen
  //  Anstecker an der Schulter – erst einen, ab dem 10. Mal zwei. Nur Schmuck unten am Körper, nie etwas am Kopf oder erhoben.
  var SCHMUCK = ['bronze', 'silber', 'gold', 'rosette', 'stern', 'herz', 'klee', 'diamant'];
  var SCHMUCK_NAME = { bronze: 'eine Bronze-Medaille', silber: 'eine Silber-Medaille', gold: 'eine Gold-Medaille', rosette: 'eine Sieger-Rosette',
    stern: 'einen goldenen Stern', herz: 'ein Herz-Abzeichen', klee: 'ein Kleeblatt-Abzeichen', diamant: 'einen funkelnden Diamanten' };
  function bossSchmuck(mal) { // mal = wie oft er schon da war (1 = zweiter Auftritt)
    var i = (mal - 1) % SCHMUCK.length, k = Math.floor((mal - 1) / SCHMUCK.length);
    if (!k) return [SCHMUCK[i]];
    var j = (i + 1 + (k - 1) % (SCHMUCK.length - 1)) % SCHMUCK.length;   // nie zweimal dasselbe
    return [SCHMUCK[i], SCHMUCK[j]];
  }
  function maleAnstecker(x, art, cx, cy, r) {
    var g;
    x.save();
    x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = r * 0.5; x.shadowOffsetY = r * 0.18;
    function stern(rr, f) { x.beginPath(); for (var i = 0; i < 10; i++) { var w = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? rr * 0.45 : rr; x.lineTo(cx + Math.cos(w) * q, cy + Math.sin(w) * q); } x.closePath(); x.fillStyle = f; x.fill(); }
    if (art === 'bronze' || art === 'silber' || art === 'gold') {
      var F = { bronze: ['#ffd2a0', '#c07838', '#7a4012', '#3a7ae0'], silber: ['#ffffff', '#c8d0dc', '#6a7484', '#e0384a'], gold: ['#fff6c0', '#f2c23a', '#a8700a', '#2aa860'] }[art];
      x.fillStyle = F[3]; x.beginPath(); x.moveTo(cx - r * 0.55, cy - r * 1.75); x.lineTo(cx + r * 0.55, cy - r * 1.75); x.lineTo(cx + r * 0.3, cy - r * 0.6); x.lineTo(cx - r * 0.3, cy - r * 0.6); x.closePath(); x.fill();   // Band
      x.shadowColor = 'transparent';
      x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(cx - r * 0.1, cy - r * 1.75, r * 0.2, r * 1.1);
      g = x.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r); g.addColorStop(0, F[0]); g.addColorStop(0.55, F[1]); g.addColorStop(1, F[2]);
      x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.fillStyle = g; x.fill();
      x.strokeStyle = F[2]; x.lineWidth = Math.max(1, r * 0.12); x.beginPath(); x.arc(cx, cy, r * 0.68, 0, 6.2832); x.stroke();
      stern(r * 0.42, F[2]);
    } else if (art === 'rosette') {
      x.fillStyle = '#2a5ad8';
      x.beginPath(); x.moveTo(cx - r * 0.5, cy); x.lineTo(cx - r * 0.85, cy + r * 1.9); x.lineTo(cx - r * 0.45, cy + r * 1.6); x.lineTo(cx - r * 0.1, cy + r * 1.9); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(cx + r * 0.5, cy); x.lineTo(cx + r * 0.85, cy + r * 1.9); x.lineTo(cx + r * 0.45, cy + r * 1.6); x.lineTo(cx + r * 0.1, cy + r * 1.9); x.closePath(); x.fill();
      for (var i = 0; i < 12; i++) { var w = i * Math.PI / 6; x.beginPath(); x.arc(cx + Math.cos(w) * r * 0.72, cy + Math.sin(w) * r * 0.72, r * 0.36, 0, 6.2832); x.fillStyle = i % 2 ? '#3a6ae8' : '#4a7af0'; x.fill(); }
      x.shadowColor = 'transparent';
      g = x.createRadialGradient(cx - r * 0.2, cy - r * 0.2, r * 0.05, cx, cy, r * 0.6); g.addColorStop(0, '#fff6c0'); g.addColorStop(1, '#e0a020');
      x.beginPath(); x.arc(cx, cy, r * 0.55, 0, 6.2832); x.fillStyle = g; x.fill();
    } else if (art === 'stern') {
      g = x.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r * 1.2); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.5, '#ffd23a'); g.addColorStop(1, '#c07a08');
      stern(r * 1.2, g);
      x.shadowColor = 'transparent'; x.strokeStyle = '#a86a08'; x.lineWidth = Math.max(1, r * 0.08); x.stroke();
    } else if (art === 'herz') {
      g = x.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r * 1.2); g.addColorStop(0, '#ffb0c0'); g.addColorStop(0.5, '#f0384e'); g.addColorStop(1, '#a01028');
      x.beginPath(); x.moveTo(cx, cy + r * 0.95); x.bezierCurveTo(cx - r * 1.5, cy - r * 0.1, cx - r * 0.75, cy - r * 1.25, cx, cy - r * 0.45); x.bezierCurveTo(cx + r * 0.75, cy - r * 1.25, cx + r * 1.5, cy - r * 0.1, cx, cy + r * 0.95); x.fillStyle = g; x.fill();
      x.shadowColor = 'transparent'; x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.ellipse(cx - r * 0.42, cy - r * 0.3, r * 0.2, r * 0.12, -0.6, 0, 6.2832); x.fill();
    } else if (art === 'klee') {
      for (var j = 0; j < 4; j++) {
        var wj = j * Math.PI / 2 + Math.PI / 4;
        g = x.createRadialGradient(cx + Math.cos(wj) * r * 0.45, cy + Math.sin(wj) * r * 0.45, r * 0.05, cx + Math.cos(wj) * r * 0.5, cy + Math.sin(wj) * r * 0.5, r * 0.6);
        g.addColorStop(0, '#8ae870'); g.addColorStop(1, '#1e8a2e');
        x.beginPath(); x.arc(cx + Math.cos(wj) * r * 0.5, cy + Math.sin(wj) * r * 0.5, r * 0.52, 0, 6.2832); x.fillStyle = g; x.fill();
      }
      x.shadowColor = 'transparent'; x.beginPath(); x.arc(cx, cy, r * 0.16, 0, 6.2832); x.fillStyle = '#ffd23a'; x.fill();
    } else { // diamant
      x.beginPath(); x.moveTo(cx - r, cy - r * 0.35); x.lineTo(cx - r * 0.55, cy - r * 0.85); x.lineTo(cx + r * 0.55, cy - r * 0.85); x.lineTo(cx + r, cy - r * 0.35); x.lineTo(cx, cy + r); x.closePath();
      g = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r); g.addColorStop(0, '#e8fbff'); g.addColorStop(0.45, '#6ad0ff'); g.addColorStop(1, '#1a6ad0'); x.fillStyle = g; x.fill();
      x.shadowColor = 'transparent';
      x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = Math.max(0.8, r * 0.07);
      x.beginPath(); x.moveTo(cx - r, cy - r * 0.35); x.lineTo(cx + r, cy - r * 0.35); x.moveTo(cx - r * 0.3, cy - r * 0.35); x.lineTo(cx, cy + r); x.lineTo(cx + r * 0.3, cy - r * 0.35); x.stroke();
    }
    x.restore();
  }

  // ---------- Malwerkzeug für die Kulissen ----------
  function zufallsFolge(seed) {
    var s = seed | 0;
    return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function verlauf(x, y0, y1, st) { var g = x.createLinearGradient(0, y0, 0, y1); for (var i = 0; i < st.length; i += 2) g.addColorStop(st[i], st[i + 1]); return g; }
  function leuchten(x, cx, cy, r, rgb, a) { // weiches Licht, rgb als 'r,g,b'
    var g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(0.45, 'rgba(' + rgb + ',' + (a * 0.35) + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  }
  function sterneMalen(x, W, H, n, rnd, hell) {
    for (var i = 0; i < n; i++) {
      var sx = rnd() * W, sy = rnd() * H, r = 0.4 + rnd() * 1.3;
      x.fillStyle = 'rgba(255,255,240,' + (0.35 + rnd() * 0.6) * (hell || 1) + ')';
      x.beginPath(); x.arc(sx, sy, r, 0, 6.2832); x.fill();
      if (r > 1.45) { x.strokeStyle = 'rgba(255,255,240,.35)'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(sx - r * 3, sy); x.lineTo(sx + r * 3, sy); x.moveTo(sx, sy - r * 3); x.lineTo(sx, sy + r * 3); x.stroke(); }
    }
  }
  function mondMalen(x, cx, cy, r) {
    leuchten(x, cx, cy, r * 4, '255,245,210', 0.35);
    var g = x.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    g.addColorStop(0, '#fffbe8'); g.addColorStop(1, '#e8dcae');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.fill();
    x.fillStyle = 'rgba(170,150,100,.25)';
    [[0.3, -0.2, 0.18], [-0.25, 0.25, 0.13], [0.1, 0.4, 0.1]].forEach(function (k) { x.beginPath(); x.arc(cx + k[0] * r, cy + k[1] * r, k[2] * r, 0, 6.2832); x.fill(); });
  }
  function sonneMalen(x, cx, cy, r, rgb) {
    leuchten(x, cx, cy, r * 5, rgb || '255,220,140', 0.55);
    var g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, '#fffdf0'); g.addColorStop(0.7, '#ffe9a0'); g.addColorStop(1, 'rgba(255,220,120,0.9)');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.fill();
  }
  // Bergkette / Hügel / Dünen: zack 0 = rund, 1 = spitz; farbe oben → unten
  function bergeMalen(x, W, yB, h, f1, f2, rnd, zack, schnee) {
    var pts = [], px = -20;
    while (px < W + 40) { var b = 40 + rnd() * 90; pts.push([px, yB - h * (0.35 + rnd() * 0.65)]); px += b; }
    x.beginPath(); x.moveTo(-20, yB + 400);
    x.lineTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) {
      var p = pts[i], q = pts[i - 1];
      if (zack) { var mx = (p[0] + q[0]) / 2, my = Math.max(p[1], q[1]) + h * 0.25 * rnd(); x.lineTo(mx, my); x.lineTo(p[0], p[1]); }
      else x.quadraticCurveTo(q[0] + (p[0] - q[0]) / 2, q[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    }
    x.lineTo(W + 40, yB + 400); x.closePath();
    x.fillStyle = verlauf(x, yB - h, yB + h * 0.6, [0, f1, 1, f2]); x.fill();
    if (schnee && zack) { // Schneekappen
      x.fillStyle = 'rgba(255,255,255,.85)';
      for (i = 0; i < pts.length; i++) {
        var s = pts[i], k = h * 0.14;
        x.beginPath(); x.moveTo(s[0], s[1]); x.lineTo(s[0] - k * 1.1, s[1] + k); x.lineTo(s[0] - k * 0.3, s[1] + k * 0.7); x.lineTo(s[0] + k * 0.2, s[1] + k * 1.05); x.lineTo(s[0] + k * 1.1, s[1] + k); x.closePath(); x.fill();
      }
    }
  }
  function wasserMalen(x, W, y, H, f1, f2, rnd, glitzer) {
    x.fillStyle = verlauf(x, y, H, [0, f1, 1, f2]); x.fillRect(0, y, W, H - y);
    x.strokeStyle = 'rgba(255,255,255,' + (glitzer || 0.35) + ')'; x.lineCap = 'round';
    for (var i = 0; i < 46; i++) {
      var wy = y + Math.pow(rnd(), 1.6) * (H - y), wx = rnd() * W, l = 6 + (wy - y) * 0.12 * rnd() + 6;
      x.lineWidth = 0.8 + (wy - y) / (H - y) * 1.6; x.globalAlpha = 0.25 + rnd() * 0.6;
      x.beginPath(); x.moveTo(wx, wy); x.lineTo(wx + l, wy); x.stroke();
    }
    x.globalAlpha = 1;
  }
  function wolkeMalen(x, cx, cy, s, farbe, schatten) {
    var k = [[0, 0, 1], [-0.9, 0.25, 0.7], [0.95, 0.2, 0.75], [-0.4, -0.35, 0.65], [0.45, -0.3, 0.7], [1.6, 0.4, 0.5], [-1.6, 0.45, 0.45]];
    x.fillStyle = schatten || 'rgba(120,130,170,.25)';
    k.forEach(function (c) { x.beginPath(); x.arc(cx + c[0] * s, cy + c[1] * s + s * 0.18, c[2] * s, 0, 6.2832); x.fill(); });
    x.fillStyle = farbe || '#fff';
    k.forEach(function (c) { x.beginPath(); x.arc(cx + c[0] * s, cy + c[1] * s, c[2] * s, 0, 6.2832); x.fill(); });
  }
  function tanneMalen(x, cx, yB, h, farbe, schnee) {
    x.fillStyle = farbe;
    x.fillRect(cx - h * 0.04, yB - h * 0.15, h * 0.08, h * 0.15);
    for (var i = 0; i < 3; i++) {
      var y0 = yB - h * 0.12 - i * h * 0.26, b = h * (0.34 - i * 0.08);
      x.beginPath(); x.moveTo(cx - b, y0); x.lineTo(cx, y0 - h * 0.42); x.lineTo(cx + b, y0); x.closePath(); x.fill();
      if (schnee) { x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.moveTo(cx - b * 0.45, y0 - h * 0.23); x.lineTo(cx, y0 - h * 0.42); x.lineTo(cx + b * 0.45, y0 - h * 0.23); x.closePath(); x.fill(); x.fillStyle = farbe; }
    }
  }
  function laubbaumMalen(x, cx, yB, h, stamm, krone, rnd) {
    x.fillStyle = stamm; x.fillRect(cx - h * 0.05, yB - h * 0.45, h * 0.1, h * 0.45);
    x.fillStyle = krone;
    for (var i = 0; i < 6; i++) { x.beginPath(); x.arc(cx + (rnd() - 0.5) * h * 0.5, yB - h * 0.62 + (rnd() - 0.5) * h * 0.3, h * (0.16 + rnd() * 0.1), 0, 6.2832); x.fill(); }
  }
  function palmeMalen(x, cx, yB, h, farbe, neig) {
    x.strokeStyle = farbe; x.lineCap = 'round'; x.lineWidth = h * 0.07;
    var tx = cx + neig * h * 0.35, ty = yB - h;
    x.beginPath(); x.moveTo(cx, yB); x.quadraticCurveTo(cx + neig * h * 0.05, yB - h * 0.6, tx, ty); x.stroke();
    x.fillStyle = farbe;
    for (var i = 0; i < 6; i++) {
      var a = -Math.PI / 2 + (i - 2.5) * 0.55, l = h * 0.48;
      x.beginPath(); x.moveTo(tx, ty);
      x.quadraticCurveTo(tx + Math.cos(a) * l * 0.6, ty + Math.sin(a) * l * 0.6 - h * 0.08, tx + Math.cos(a) * l, ty + Math.sin(a) * l + h * 0.16);
      x.quadraticCurveTo(tx + Math.cos(a) * l * 0.5, ty + Math.sin(a) * l * 0.5 + h * 0.02, tx, ty); x.fill();
    }
  }
  function hausMalen(x, cx, yB, b, h, wand, dach, licht, rnd) {
    x.fillStyle = wand; x.fillRect(cx - b / 2, yB - h, b, h);
    x.fillStyle = dach; x.beginPath(); x.moveTo(cx - b * 0.62, yB - h); x.lineTo(cx, yB - h - b * 0.55); x.lineTo(cx + b * 0.62, yB - h); x.closePath(); x.fill();
    if (licht) {
      var fw = b * 0.16;
      for (var i = 0; i < 2; i++) for (var j = 0; j < Math.max(1, Math.floor(h / (fw * 2.6))); j++) {
        if (rnd() < 0.3) continue;
        var fx = cx - b * 0.28 + i * b * 0.4, fy = yB - h + fw * 0.8 + j * fw * 2.3;
        leuchten(x, fx + fw / 2, fy + fw / 2, fw * 2.2, licht, 0.35);
        x.fillStyle = 'rgba(' + licht + ',.95)'; x.fillRect(fx, fy, fw, fw * 1.2);
      }
    }
  }
  function turmMalen(x, cx, yB, b, h, wand, dach, fahne) {
    x.fillStyle = wand; x.fillRect(cx - b / 2, yB - h, b, h);
    for (var i = 0; i < 3; i++) x.fillRect(cx - b / 2 + i * b * 0.4, yB - h - b * 0.18, b * 0.22, b * 0.2);
    x.fillStyle = dach; x.beginPath(); x.moveTo(cx - b * 0.62, yB - h - b * 0.05); x.lineTo(cx, yB - h - b * 1.3); x.lineTo(cx + b * 0.62, yB - h - b * 0.05); x.closePath(); x.fill();
    if (fahne) { x.strokeStyle = dach; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx, yB - h - b * 1.3); x.lineTo(cx, yB - h - b * 1.75); x.stroke(); x.fillStyle = fahne; x.beginPath(); x.moveTo(cx, yB - h - b * 1.75); x.lineTo(cx + b * 0.5, yB - h - b * 1.62); x.lineTo(cx, yB - h - b * 1.5); x.closePath(); x.fill(); }
    x.fillStyle = 'rgba(255,214,120,.9)'; x.fillRect(cx - b * 0.08, yB - h * 0.62, b * 0.16, b * 0.3);
  }
  function kuppelMalen(x, cx, yB, b, h, wand, kuppel) {
    x.fillStyle = wand; x.fillRect(cx - b / 2, yB - h, b, h);
    var g = x.createLinearGradient(cx - b * 0.5, 0, cx + b * 0.5, 0); g.addColorStop(0, kuppel[1]); g.addColorStop(0.35, kuppel[0]); g.addColorStop(1, kuppel[2]);
    x.fillStyle = g; x.beginPath(); x.moveTo(cx - b * 0.48, yB - h); x.quadraticCurveTo(cx - b * 0.55, yB - h - b * 0.7, cx, yB - h - b * 1.05); x.quadraticCurveTo(cx + b * 0.55, yB - h - b * 0.7, cx + b * 0.48, yB - h); x.closePath(); x.fill();
    x.strokeStyle = kuppel[0]; x.lineWidth = 1.4; x.beginPath(); x.moveTo(cx, yB - h - b * 1.05); x.lineTo(cx, yB - h - b * 1.35); x.stroke();
    x.fillStyle = kuppel[0]; x.beginPath(); x.arc(cx, yB - h - b * 1.38, b * 0.05, 0, 6.2832); x.fill();
  }
  function kristallMalen(x, cx, yB, h, rgb, neig) {
    var b = h * 0.28;
    x.save(); x.translate(cx, yB); x.rotate(neig || 0);
    leuchten(x, 0, -h * 0.5, h * 0.9, rgb, 0.35);
    var g = x.createLinearGradient(-b, 0, b, 0); g.addColorStop(0, 'rgba(' + rgb + ',.95)'); g.addColorStop(0.5, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(' + rgb + ',.7)');
    x.fillStyle = g; x.beginPath(); x.moveTo(-b, 0); x.lineTo(-b, -h * 0.72); x.lineTo(0, -h); x.lineTo(b, -h * 0.72); x.lineTo(b, 0); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, -h); x.lineTo(0, 0); x.stroke();
    x.restore();
  }
  function lichterketteMalen(x, x0, y0, x1, y1, durch, farben, rnd) {
    x.strokeStyle = 'rgba(30,20,10,.7)'; x.lineWidth = 1.2;
    x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + durch, x1, y1); x.stroke();
    for (var i = 1; i < 14; i++) {
      var t = i / 14, bx = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * (x0 + x1) / 2 + t * t * x1, by = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (Math.max(y0, y1) + durch) + t * t * y1;
      var f = farben[i % farben.length];
      leuchten(x, bx, by + 3, 9, f, 0.55);
      x.fillStyle = 'rgb(' + f + ')'; x.beginPath(); x.arc(bx, by + 3, 2.2, 0, 6.2832); x.fill();
    }
  }
  function punkteMalen(x, W, y0, y1, n, rnd, art) { // Schnee, Glühwürmchen, Blasen, Funken, Blüten
    for (var i = 0; i < n; i++) {
      var px = rnd() * W, py = y0 + rnd() * (y1 - y0), r = 0.8 + rnd() * 2.2;
      if (art === 'schnee') { x.fillStyle = 'rgba(255,255,255,' + (0.5 + rnd() * 0.5) + ')'; x.beginPath(); x.arc(px, py, r, 0, 6.2832); x.fill(); }
      else if (art === 'gluehen') { leuchten(x, px, py, r * 6, '220,255,120', 0.6); x.fillStyle = '#f4ffc0'; x.beginPath(); x.arc(px, py, r * 0.6, 0, 6.2832); x.fill(); }
      else if (art === 'blasen') { x.strokeStyle = 'rgba(220,245,255,.55)'; x.lineWidth = 1; x.beginPath(); x.arc(px, py, r * 1.6, 0, 6.2832); x.stroke(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(px - r * 0.5, py - r * 0.5, r * 0.4, 0, 6.2832); x.fill(); }
      else if (art === 'funken') { leuchten(x, px, py, r * 5, '255,150,60', 0.7); x.fillStyle = '#ffe0a0'; x.beginPath(); x.arc(px, py, r * 0.5, 0, 6.2832); x.fill(); }
      else if (art === 'blueten') { var fb = ['255,140,180', '255,230,120', '255,255,255', '200,160,255'][i % 4]; x.fillStyle = 'rgba(' + fb + ',.95)'; for (var k = 0; k < 5; k++) { var a = k * 1.2566; x.beginPath(); x.arc(px + Math.cos(a) * r, py + Math.sin(a) * r, r * 0.8, 0, 6.2832); x.fill(); } x.fillStyle = '#ffd24a'; x.beginPath(); x.arc(px, py, r * 0.6, 0, 6.2832); x.fill(); }
      else if (art === 'blaetter') { x.fillStyle = ['#e0661c', '#f2a024', '#b8401a', '#d98a2a'][i % 4]; x.save(); x.translate(px, py); x.rotate(rnd() * 6.28); x.beginPath(); x.ellipse(0, 0, r * 2.2, r * 1.1, 0, 0, 6.2832); x.fill(); x.restore(); }
    }
  }
  function boden(x, W, y, H, f1, f2) { x.fillStyle = verlauf(x, y, H, [0, f1, 1, f2]); x.fillRect(0, y, W, H - y); bodenStruktur(x, W, y, H, f1); }
  // 15.12. nachts: kein glatter Boden mehr – ein heller Streifen am Horizont und feine Sprenkel (hinten klein, vorn größer) geben Tiefe.
  //  Fest aus der Lage berechnet (kein Zufall), damit der Boden beim Neuzeichnen gleich bleibt.
  function bodenHell(f) {
    if (/^rgba?\(\s*2[3-5]\d/.test(f)) return true;
    var m = /^#([0-9a-f]{6})$/i.exec(f); if (!m) return false;
    var v = parseInt(m[1], 16); return (0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255 > 0.72;
  }
  function bodenStruktur(x, W, y, H, f) {
    var tief = H - y; if (tief < 10) return;
    var hell = bodenHell(f), s = (Math.round(y * 13 + W * 7 + tief) % 9973) + 1, sc = Math.max(0.6, W / 412);
    function r() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    var g = x.createLinearGradient(0, y, 0, y + tief * 0.14);
    g.addColorStop(0, hell ? 'rgba(255,255,255,.4)' : 'rgba(255,236,200,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, y, W, tief * 0.14);
    var n = Math.min(700, Math.round(W * tief / (700 * sc * sc)));
    for (var i = 0; i < n; i++) {
      var k = r(), py = y + tief * k, px = r() * W, rx = (0.8 + k * 3.4) * sc * (0.6 + r() * 0.8), a = 0.05 + r() * 0.07;
      x.fillStyle = r() < 0.55 ? (hell ? 'rgba(80,100,150,' + a + ')' : 'rgba(0,0,0,' + (a * 1.2) + ')') : 'rgba(255,255,255,' + a + ')';
      x.beginPath(); x.ellipse(px, py, rx, rx * 0.42, 0, 0, 6.2832); x.fill();
    }
  }

  // ---------- Die Kulissen ----------
  // y-Werte als Anteil der Höhe: die obere Reihe Schalen steht etwa ab 0,1, die untere ab 0,45 – die Bilder liegen dahinter
  var KULISSE = {
    stube: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H, [0, '#7a3e22', 0.6, '#5a2a14', 1, '#2e1408']); x.fillRect(0, 0, W, H);
      x.fillStyle = 'rgba(255,220,170,.06)'; for (var i = 0; i < W; i += 26) x.fillRect(i, 0, 12, H * 0.72);   // Tapete
      var fx = W * 0.62, fy = H * 0.06, fb = W * 0.3, fh = H * 0.24;   // Fenster mit Nachthimmel
      x.fillStyle = '#2a170a'; x.fillRect(fx - 8, fy - 8, fb + 16, fh + 16);
      x.fillStyle = verlauf(x, fy, fy + fh, [0, '#14214a', 1, '#3a4f8a']); x.fillRect(fx, fy, fb, fh);
      x.save(); x.beginPath(); x.rect(fx, fy, fb, fh); x.clip();
      sterneMalen(x, W, fy + fh, 40, rnd);
      mondMalen(x, fx + fb * 0.7, fy + fh * 0.32, fb * 0.12);
      x.restore();
      x.fillStyle = '#2a170a'; x.fillRect(fx + fb / 2 - 3, fy, 6, fh); x.fillRect(fx, fy + fh / 2 - 3, fb, 6);
      x.fillStyle = '#8a1e22'; x.fillRect(fx - 26, fy - 14, 22, fh + 40); x.fillRect(fx + fb + 4, fy - 14, 22, fh + 40);   // Vorhänge
      leuchten(x, W * 0.16, H * 0.16, W * 0.55, '255,190,110', 0.55);   // Lampe
      x.fillStyle = '#f2c66a'; x.beginPath(); x.moveTo(W * 0.08, H * 0.1); x.lineTo(W * 0.24, H * 0.1); x.lineTo(W * 0.2, H * 0.03); x.lineTo(W * 0.12, H * 0.03); x.closePath(); x.fill();
      leuchten(x, W * 0.16, H * 0.12, W * 0.12, '255,240,200', 0.9);
      // Bilderrahmen und Bücherregal
      x.fillStyle = '#c9952c'; x.fillRect(W * 0.3, H * 0.08, W * 0.2, H * 0.1); x.fillStyle = '#3a6a8a'; x.fillRect(W * 0.315, H * 0.088, W * 0.17, H * 0.084);
      x.fillStyle = '#e8c060'; x.beginPath(); x.arc(W * 0.36, H * 0.115, W * 0.02, 0, 6.2832); x.fill();
      x.fillStyle = '#3a7a3a'; x.beginPath(); x.moveTo(W * 0.315, H * 0.172); x.lineTo(W * 0.4, H * 0.13); x.lineTo(W * 0.485, H * 0.172); x.closePath(); x.fill();
      x.fillStyle = '#3a1c0a'; x.fillRect(0, H * 0.4, W, H * 0.015); x.fillRect(0, H * 0.58, W, H * 0.015);
      var bf = ['#8a2a2a', '#2a4a8a', '#2a6a3a', '#a8782a', '#5a2a6a', '#2a2a2a'];
      for (i = 0; i < 2; i++) for (var bxx = 4; bxx < W; bxx += 0) { var bb = 8 + rnd() * 10, bh = H * (0.06 + rnd() * 0.04); x.fillStyle = bf[Math.floor(rnd() * bf.length)]; x.fillRect(bxx, H * (0.4 + i * 0.18) - bh, bb, bh); x.fillStyle = 'rgba(255,230,160,.35)'; x.fillRect(bxx + 2, H * (0.4 + i * 0.18) - bh * 0.8, bb - 4, 2); bxx += bb + 1 + (rnd() < 0.15 ? 14 : 0); }
      boden(x, W, H * 0.72, H, '#6a3a1a', '#2a1408');
      x.fillStyle = 'rgba(0,0,0,.25)'; for (i = 0; i < W; i += 60) x.fillRect(i, H * 0.72, 2, H);
    },
    markt: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.6, [0, '#5fa8e8', 1, '#cfe9ff']); x.fillRect(0, 0, W, H);
      sonneMalen(x, W * 0.82, H * 0.08, W * 0.06);
      wolkeMalen(x, W * 0.25, H * 0.07, W * 0.05); wolkeMalen(x, W * 0.6, H * 0.15, W * 0.035);
      var farben = [['#f3d9b1', '#b8452e'], ['#e8c8a0', '#7a3a1e'], ['#fff1d6', '#a33a2a'], ['#e6d2b8', '#5e2a14']];
      for (var i = -1; i < 7; i++) { var f = farben[(i + 4) % 4]; hausMalen(x, i * W / 5.5 + W * 0.08, H * 0.42, W * 0.16, H * (0.14 + rnd() * 0.08), f[0], f[1], '', rnd); }
      boden(x, W, H * 0.42, H, '#b9a58a', '#6e5a44');
      for (i = 0; i < 4; i++) { // Marktstände mit Streifendach
        var sx = W * (0.12 + i * 0.26), sb = W * 0.2, sy = H * 0.47, sf = ['#d8382c', '#2f7ad8', '#2a9a52', '#e0a020'][i];
        x.fillStyle = '#6a4a2a'; x.fillRect(sx - sb / 2, sy, 3, H * 0.08); x.fillRect(sx + sb / 2 - 3, sy, 3, H * 0.08);
        for (var k = 0; k < 6; k++) { x.fillStyle = k % 2 ? '#fff6e6' : sf; x.beginPath(); x.moveTo(sx - sb / 2 + k * sb / 6, sy); x.lineTo(sx - sb / 2 + (k + 1) * sb / 6, sy); x.lineTo(sx - sb / 2 + (k + 0.5) * sb / 6, sy + H * 0.025); x.closePath(); x.fill(); x.fillRect(sx - sb / 2 + k * sb / 6, sy - H * 0.03, sb / 6, H * 0.03); }
      }
      lichterketteMalen(x, 0, H * 0.3, W, H * 0.28, H * 0.06, ['255,90,90', '255,210,80', '90,200,255', '120,230,120'], rnd);
    },
    bucht: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.42, [0, '#3a2a6e', 0.55, '#e0607a', 1, '#ffb05a']); x.fillRect(0, 0, W, H);
      sonneMalen(x, W * 0.5, H * 0.38, W * 0.1, '255,170,90');
      wolkeMalen(x, W * 0.2, H * 0.12, W * 0.04, '#ffc2b0', 'rgba(140,60,90,.3)'); wolkeMalen(x, W * 0.78, H * 0.2, W * 0.05, '#ffc2b0', 'rgba(140,60,90,.3)');
      wasserMalen(x, W, H * 0.4, H, '#2c4f8a', '#0e1f3e', rnd, 0.5);
      x.fillStyle = '#3a2410'; x.beginPath(); x.ellipse(W * 0.12, H * 0.43, W * 0.2, H * 0.03, 0, Math.PI, 0); x.fill();
      palmeMalen(x, W * 0.1, H * 0.42, H * 0.16, '#24140a', 0.4); palmeMalen(x, W * 0.2, H * 0.42, H * 0.12, '#24140a', -0.3);
      // Piratenschiff
      var sx = W * 0.78, sy = H * 0.4;
      x.fillStyle = '#24140a'; x.beginPath(); x.moveTo(sx - W * 0.1, sy - H * 0.02); x.lineTo(sx + W * 0.1, sy - H * 0.02); x.lineTo(sx + W * 0.07, sy + H * 0.01); x.lineTo(sx - W * 0.08, sy + H * 0.01); x.closePath(); x.fill();
      x.fillRect(sx - 1.5, sy - H * 0.15, 3, H * 0.13);
      x.fillStyle = 'rgba(255,240,220,.85)'; x.beginPath(); x.moveTo(sx + 2, sy - H * 0.14); x.quadraticCurveTo(sx + W * 0.07, sy - H * 0.09, sx + 2, sy - H * 0.04); x.closePath(); x.fill();
      x.fillStyle = '#111'; x.fillRect(sx - 1, sy - H * 0.17, W * 0.04, H * 0.02);
    },
    wueste: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.45, [0, '#2a2060', 0.5, '#a0507a', 1, '#ffb070']); x.fillRect(0, 0, W, H);
      sterneMalen(x, W, H * 0.2, 30, rnd, 0.8); mondMalen(x, W * 0.2, H * 0.09, W * 0.045);
      bergeMalen(x, W, H * 0.38, H * 0.1, '#d08a4a', '#8a4a22', rnd, 0);
      bergeMalen(x, W, H * 0.46, H * 0.08, '#e8a860', '#a8602a', rnd, 0);
      for (var i = 0; i < 3; i++) { // Zelte
        var zx = W * (0.2 + i * 0.3), zy = H * 0.5, zb = W * 0.14, zf = ['#c23a2a', '#2a5ac2', '#e0a020'][i];
        x.fillStyle = zf; x.beginPath(); x.moveTo(zx - zb, zy); x.lineTo(zx, zy - H * 0.08); x.lineTo(zx + zb, zy); x.closePath(); x.fill();
        x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.moveTo(zx - zb, zy); x.lineTo(zx, zy - H * 0.08); x.lineTo(zx - zb * 0.3, zy); x.closePath(); x.fill();
        leuchten(x, zx, zy - H * 0.015, zb * 0.6, '255,200,110', 0.6);
      }
      boden(x, W, H * 0.5, H, '#c98a4a', '#6a3a16');
      lichterketteMalen(x, 0, H * 0.33, W, H * 0.31, H * 0.05, ['255,200,90', '255,150,60'], rnd);
    },
    pyramide: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.5, [0, '#0e1838', 1, '#4a4a7a']); x.fillRect(0, 0, W, H);
      sterneMalen(x, W, H * 0.35, 60, rnd); mondMalen(x, W * 0.8, H * 0.08, W * 0.05);
      function pyr(cx, yB, b) {
        x.fillStyle = '#d8a850'; x.beginPath(); x.moveTo(cx - b, yB); x.lineTo(cx, yB - b * 0.75); x.lineTo(cx, yB); x.closePath(); x.fill();
        x.fillStyle = '#8a6026'; x.beginPath(); x.moveTo(cx + b, yB); x.lineTo(cx, yB - b * 0.75); x.lineTo(cx, yB); x.closePath(); x.fill();
        x.fillStyle = '#fff1b0'; x.beginPath(); x.moveTo(cx - b * 0.08, yB - b * 0.69); x.lineTo(cx, yB - b * 0.75); x.lineTo(cx + b * 0.08, yB - b * 0.69); x.closePath(); x.fill();
      }
      pyr(W * 0.75, H * 0.44, W * 0.3); pyr(W * 0.22, H * 0.46, W * 0.22); pyr(W * 0.48, H * 0.47, W * 0.13);
      boden(x, W, H * 0.46, H, '#a8783a', '#3a2410');
      x.fillStyle = 'rgba(255,220,140,.08)'; for (var i = 0; i < 9; i++) x.fillRect(0, H * (0.55 + i * 0.05), W, 1.5);
      leuchten(x, W * 0.05, H * 0.6, W * 0.25, '255,160,60', 0.5); leuchten(x, W * 0.95, H * 0.6, W * 0.25, '255,160,60', 0.5);   // Fackeln
    },
    fjord: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.45, [0, '#061428', 1, '#1c3a5a']); x.fillRect(0, 0, W, H);
      sterneMalen(x, W, H * 0.3, 50, rnd);
      for (var i = 0; i < 3; i++) { // Nordlicht
        x.strokeStyle = ['rgba(90,255,170,.22)', 'rgba(120,200,255,.18)', 'rgba(180,120,255,.14)'][i]; x.lineWidth = H * 0.05; x.lineCap = 'round';
        x.beginPath(); x.moveTo(-20, H * (0.12 + i * 0.04)); x.bezierCurveTo(W * 0.3, H * (0.02 + i * 0.05), W * 0.6, H * (0.22 + i * 0.02), W + 20, H * (0.08 + i * 0.04)); x.stroke();
      }
      bergeMalen(x, W, H * 0.4, H * 0.2, '#5a6a8a', '#1c2a40', rnd, 1, true);
      wasserMalen(x, W, H * 0.4, H, '#1a3a5a', '#061428', rnd, 0.3);
      for (i = 0; i < 5; i++) tanneMalen(x, W * (0.03 + i * 0.06), H * 0.42, H * 0.1, '#0c1a24', true);
    },
    zauberwald: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.6, [0, '#2a1450', 1, '#6a3a8a']); x.fillRect(0, 0, W, H);
      leuchten(x, W * 0.5, H * 0.25, W * 0.7, '200,140,255', 0.35);
      mondMalen(x, W * 0.5, H * 0.12, W * 0.06);
      for (var i = 0; i < 7; i++) { // große runde Zauberbäume mit dünnem, krummem Stamm
        var bx = W * (i / 6), bh = H * (0.28 + rnd() * 0.08), bk = W * (0.11 + rnd() * 0.05);
        x.strokeStyle = '#1a0c2a'; x.lineWidth = W * 0.025; x.lineCap = 'round';
        x.beginPath(); x.moveTo(bx, H * 0.46); x.quadraticCurveTo(bx + (rnd() - 0.5) * 30, H * 0.46 - bh * 0.5, bx, H * 0.46 - bh * 0.75); x.stroke();
        x.fillStyle = i % 2 ? '#2e1648' : '#24103c';
        x.beginPath(); x.arc(bx, H * 0.46 - bh * 0.85, bk, 0, 6.2832); x.arc(bx - bk * 0.7, H * 0.46 - bh * 0.72, bk * 0.7, 0, 6.2832); x.arc(bx + bk * 0.7, H * 0.46 - bh * 0.74, bk * 0.72, 0, 6.2832); x.fill();
      }
      boden(x, W, H * 0.45, H, '#2a4a2a', '#0e1a10');
      for (i = 0; i < 7; i++) { // Pilze
        var px = W * (0.05 + i * 0.15), py = H * (0.48 + (i % 2) * 0.03), pr = W * (0.03 + rnd() * 0.03);
        x.fillStyle = '#f2e6d0'; x.fillRect(px - pr * 0.25, py - pr * 0.9, pr * 0.5, pr * 0.9);
        x.fillStyle = i % 2 ? '#d83a3a' : '#9a4ad8'; x.beginPath(); x.ellipse(px, py - pr * 0.9, pr, pr * 0.6, 0, Math.PI, 0); x.fill();
        x.fillStyle = '#fff'; x.beginPath(); x.arc(px - pr * 0.35, py - pr * 1.15, pr * 0.14, 0, 6.2832); x.arc(px + pr * 0.3, py - pr * 1.25, pr * 0.11, 0, 6.2832); x.fill();
      }
      punkteMalen(x, W, H * 0.1, H * 0.7, 26, rnd, 'gluehen');
    },
    drachen: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H, [0, '#1a0a08', 0.6, '#3a1208', 1, '#140404']); x.fillRect(0, 0, W, H);
      leuchten(x, W * 0.5, H * 0.75, W * 0.9, '255,90,20', 0.55);
      x.fillStyle = '#0e0404';   // Tropfsteine
      for (var i = 0; i < 14; i++) { var sx = rnd() * W, sb = 8 + rnd() * 18, sh = H * (0.05 + rnd() * 0.12); x.beginPath(); x.moveTo(sx - sb, 0); x.lineTo(sx, sh); x.lineTo(sx + sb, 0); x.closePath(); x.fill(); }
      bergeMalen(x, W, H * 0.48, H * 0.12, '#3a1a10', '#1a0806', rnd, 1);
      kristallMalen(x, W * 0.08, H * 0.5, H * 0.1, '255,80,120', -0.2); kristallMalen(x, W * 0.92, H * 0.5, H * 0.12, '120,200,255', 0.25); kristallMalen(x, W * 0.5, H * 0.46, H * 0.06, '255,210,80', 0);
      boden(x, W, H * 0.5, H, '#3a1608', '#120402');
      x.strokeStyle = 'rgba(255,120,30,.55)'; x.lineWidth = 2;   // Lava-Adern
      for (i = 0; i < 6; i++) { var lx = rnd() * W, ly = H * (0.6 + rnd() * 0.35); x.beginPath(); x.moveTo(lx, ly); x.quadraticCurveTo(lx + 30, ly + 8, lx + 60, ly - 4); x.stroke(); }
      punkteMalen(x, W, H * 0.3, H * 0.9, 18, rnd, 'funken');
    },
    meer: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H, [0, '#3ab0d8', 0.5, '#145a8a', 1, '#06223e']); x.fillRect(0, 0, W, H);
      x.save(); x.globalCompositeOperation = 'lighter';   // Lichtstrahlen
      for (var i = 0; i < 6; i++) { var lx = W * (0.1 + i * 0.17); x.fillStyle = 'rgba(180,240,255,.06)'; x.beginPath(); x.moveTo(lx, 0); x.lineTo(lx + W * 0.08, 0); x.lineTo(lx + W * 0.2, H * 0.8); x.lineTo(lx + W * 0.04, H * 0.8); x.closePath(); x.fill(); }
      x.restore();
      boden(x, W, H * 0.6, H, '#d8c08a', '#6a5a3a');
      x.lineCap = 'round';
      for (i = 0; i < 8; i++) { // Seegras
        var gx = W * (i / 7), gh = H * (0.15 + rnd() * 0.15); x.strokeStyle = i % 2 ? '#1a7a4a' : '#2a9a5a'; x.lineWidth = 5;
        x.beginPath(); x.moveTo(gx, H * 0.62); x.bezierCurveTo(gx - 15, H * 0.62 - gh * 0.3, gx + 15, H * 0.62 - gh * 0.6, gx, H * 0.62 - gh); x.stroke();
      }
      for (i = 0; i < 5; i++) { // Korallen
        var kx = W * (0.08 + i * 0.22), kf = ['#ff6a7a', '#ffa04a', '#c05ad8', '#ff8ab0', '#ffd24a'][i];
        x.strokeStyle = kf; x.lineWidth = 6;
        for (var k = 0; k < 4; k++) { var a = -Math.PI / 2 + (k - 1.5) * 0.45; x.beginPath(); x.moveTo(kx, H * 0.64); x.quadraticCurveTo(kx + Math.cos(a) * 14, H * 0.6, kx + Math.cos(a) * 26, H * 0.64 + Math.sin(a) * 40); x.stroke(); }
      }
      punkteMalen(x, W, 0, H * 0.8, 30, rnd, 'blasen');
    },
    mine: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H, [0, '#141018', 1, '#2a2030']); x.fillRect(0, 0, W, H);
      for (var i = 0; i < 12; i++) kristallMalen(x, rnd() * W, H * (0.2 + rnd() * 0.55), H * (0.04 + rnd() * 0.08), ['140,220,255', '200,140,255', '120,255,200', '255,160,220'][i % 4], (rnd() - 0.5) * 0.8);
      x.fillStyle = '#5a3a1a'; x.fillRect(W * 0.04, 0, W * 0.05, H * 0.75); x.fillRect(W * 0.91, 0, W * 0.05, H * 0.75); x.fillRect(0, H * 0.03, W, H * 0.04);   // Stützbalken
      x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(W * 0.04, 0, W * 0.012, H * 0.75); x.fillRect(W * 0.91, 0, W * 0.012, H * 0.75);
      leuchten(x, W * 0.065, H * 0.12, W * 0.25, '255,200,110', 0.6); leuchten(x, W * 0.935, H * 0.12, W * 0.25, '255,200,110', 0.6);
      boden(x, W, H * 0.75, H, '#2a2030', '#0a080c');
      x.strokeStyle = '#7a6a5a'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, H * 0.82); x.lineTo(W, H * 0.8); x.moveTo(0, H * 0.88); x.lineTo(W, H * 0.86); x.stroke();
    },
    schloss: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.5, [0, '#3a5aa8', 0.6, '#f0a0a0', 1, '#ffd28a']); x.fillRect(0, 0, W, H);
      sonneMalen(x, W * 0.15, H * 0.3, W * 0.07, '255,200,140');
      wolkeMalen(x, W * 0.7, H * 0.08, W * 0.05, '#ffe6e6');
      bergeMalen(x, W, H * 0.45, H * 0.12, '#6a8a5a', '#2a4a22', rnd, 0);
      var bx = W * 0.6, by = H * 0.36;
      x.fillStyle = '#b8b0c8'; x.fillRect(bx - W * 0.18, by - H * 0.08, W * 0.36, H * 0.08);
      turmMalen(x, bx - W * 0.18, by, W * 0.08, H * 0.13, '#c8c0d8', '#5a3a8a', '#d83a3a');
      turmMalen(x, bx + W * 0.18, by, W * 0.08, H * 0.13, '#c8c0d8', '#5a3a8a', '#2a7ad8');
      turmMalen(x, bx, by - H * 0.06, W * 0.1, H * 0.14, '#d8d0e8', '#7a4aaa', '#ffd24a');
      boden(x, W, H * 0.46, H, '#4a7a3a', '#1a3a14');
      for (var i = 0; i < 6; i++) laubbaumMalen(x, W * (i / 5), H * 0.5, H * 0.1, '#3a2410', '#2a5a22', rnd);
    },
    wolken: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H, [0, '#7ac0f0', 0.6, '#ffd8f0', 1, '#fff2d8']); x.fillRect(0, 0, W, H);
      sonneMalen(x, W * 0.8, H * 0.1, W * 0.07);
      x.lineWidth = W * 0.03;   // Regenbogen
      ['255,90,90', '255,170,60', '255,230,80', '100,210,110', '80,160,255', '170,110,255'].forEach(function (f, i) { x.strokeStyle = 'rgba(' + f + ',.45)'; x.beginPath(); x.arc(W * 0.35, H * 0.5, W * (0.42 - i * 0.03), Math.PI, 0); x.stroke(); });
      for (var i = 0; i < 9; i++) wolkeMalen(x, rnd() * W, H * (0.15 + rnd() * 0.6), W * (0.04 + rnd() * 0.06), '#ffffff', 'rgba(170,150,220,.25)');
      boden(x, W, H * 0.7, H, 'rgba(255,255,255,.9)', '#e8e0ff');
    },
    winter: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.5, [0, '#16224a', 1, '#5a6aa0']); x.fillRect(0, 0, W, H);
      sterneMalen(x, W, H * 0.3, 40, rnd); mondMalen(x, W * 0.2, H * 0.08, W * 0.045);
      bergeMalen(x, W, H * 0.4, H * 0.08, '#e8f0ff', '#a8b8e0', rnd, 0);
      var f = ['#c84a3a', '#3a6ac8', '#e0a030', '#4a9a5a'];
      for (var i = 0; i < 5; i++) hausMalen(x, W * (0.1 + i * 0.2), H * 0.46, W * 0.13, H * 0.06, '#5a3a2a', f[i % 4], '255,210,120', rnd);
      x.fillStyle = 'rgba(255,255,255,.95)'; for (i = 0; i < 5; i++) { x.beginPath(); x.ellipse(W * (0.1 + i * 0.2), H * 0.46 - H * 0.06 - W * 0.06, W * 0.07, H * 0.012, 0, 0, 6.2832); x.fill(); }
      for (i = 0; i < 6; i++) tanneMalen(x, W * (0.0 + i * 0.2) + 10, H * 0.48, H * 0.09, '#1a3a2a', true);
      boden(x, W, H * 0.47, H, '#f4f8ff', '#b8c8e8');
      punkteMalen(x, W, 0, H, 60, rnd, 'schnee');
    },
    suesses: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H, [0, '#ffb8e0', 0.6, '#ffe0f0', 1, '#fff6d8']); x.fillRect(0, 0, W, H);
      wolkeMalen(x, W * 0.25, H * 0.1, W * 0.06, '#fff', 'rgba(255,150,200,.3)'); wolkeMalen(x, W * 0.75, H * 0.16, W * 0.05, '#fff', 'rgba(255,150,200,.3)');
      bergeMalen(x, W, H * 0.42, H * 0.1, '#ff9ac6', '#d85a9a', rnd, 0);
      bergeMalen(x, W, H * 0.5, H * 0.07, '#a8e0ff', '#5aa8d8', rnd, 0);
      for (var i = 0; i < 5; i++) { // Lutscher
        var lx = W * (0.08 + i * 0.21), ly = H * (0.36 + (i % 2) * 0.05), lr = W * 0.05;
        x.fillStyle = '#fff'; x.fillRect(lx - 2, ly, 4, H * 0.12);
        x.fillStyle = ['#ff5a8a', '#5ac8ff', '#ffd24a', '#8aff8a', '#c08aff'][i]; x.beginPath(); x.arc(lx, ly, lr, 0, 6.2832); x.fill();
        x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); for (var a = 0; a < 12; a += 0.3) x.lineTo(lx + Math.cos(a) * lr * a / 12, ly + Math.sin(a) * lr * a / 12); x.stroke();
      }
      boden(x, W, H * 0.52, H, '#ffe6b0', '#e0a86a');
    },
    rummel: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.6, [0, '#0e0a2a', 1, '#3a1a5a']); x.fillRect(0, 0, W, H);
      sterneMalen(x, W, H * 0.3, 40, rnd);
      var rx = W * 0.7, ry = H * 0.25, rr = W * 0.26;   // Riesenrad
      leuchten(x, rx, ry, rr * 1.5, '255,120,200', 0.25);
      x.strokeStyle = '#d8d0ff'; x.lineWidth = 2.5; x.beginPath(); x.arc(rx, ry, rr, 0, 6.2832); x.stroke();
      x.lineWidth = 1;
      for (var i = 0; i < 12; i++) {
        var a = i * Math.PI / 6; x.beginPath(); x.moveTo(rx, ry); x.lineTo(rx + Math.cos(a) * rr, ry + Math.sin(a) * rr); x.stroke();
        var f = ['255,90,90', '255,210,80', '90,200,255', '140,255,140'][i % 4]; leuchten(x, rx + Math.cos(a) * rr, ry + Math.sin(a) * rr, 10, f, 0.8);
        x.fillStyle = 'rgb(' + f + ')'; x.fillRect(rx + Math.cos(a) * rr - 5, ry + Math.sin(a) * rr + 2, 10, 8);
      }
      x.strokeStyle = '#d8d0ff'; x.lineWidth = 3; x.beginPath(); x.moveTo(rx, ry); x.lineTo(rx - rr * 0.5, H * 0.5); x.moveTo(rx, ry); x.lineTo(rx + rr * 0.5, H * 0.5); x.stroke();
      for (i = 0; i < 2; i++) { // Zirkuszelte
        var zx = W * (0.15 + i * 0.25), zb = W * 0.12, zy = H * 0.5;
        for (var k = 0; k < 6; k++) { x.fillStyle = k % 2 ? '#fff' : '#d8283a'; x.beginPath(); x.moveTo(zx, zy - H * 0.12); x.lineTo(zx - zb + k * zb / 3, zy); x.lineTo(zx - zb + (k + 1) * zb / 3, zy); x.closePath(); x.fill(); }
      }
      boden(x, W, H * 0.5, H, '#3a2a4a', '#120a1a');
      lichterketteMalen(x, 0, H * 0.06, W * 0.5, H * 0.1, H * 0.06, ['255,90,90', '255,210,80', '90,200,255', '140,255,140'], rnd);
    },
    dschungel: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.6, [0, '#5ab07a', 1, '#d8f0a0']); x.fillRect(0, 0, W, H);
      leuchten(x, W * 0.5, H * 0.1, W * 0.6, '255,250,200', 0.5);
      var tx = W * 0.5, ty = H * 0.42;   // Stufentempel
      for (var i = 0; i < 5; i++) { x.fillStyle = i % 2 ? '#8a8a6a' : '#9a9a7a'; x.fillRect(tx - W * (0.26 - i * 0.045), ty - H * 0.03 * (i + 1), W * (0.52 - i * 0.09), H * 0.03); }
      x.fillStyle = '#3a3a2a'; x.fillRect(tx - W * 0.03, ty - H * 0.15, W * 0.06, H * 0.04);
      for (i = 0; i < 7; i++) palmeMalen(x, W * (i / 6), H * 0.5, H * (0.2 + rnd() * 0.12), '#1a4a22', (rnd() - 0.5) * 0.8);
      boden(x, W, H * 0.48, H, '#3a7a3a', '#123a14');
      x.strokeStyle = '#1a5a22'; x.lineWidth = 3;   // Lianen
      for (i = 0; i < 6; i++) { var lx = rnd() * W; x.beginPath(); x.moveTo(lx, 0); x.quadraticCurveTo(lx + 20, H * 0.1, lx - 5, H * (0.12 + rnd() * 0.15)); x.stroke(); }
    },
    gletscher: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.5, [0, '#a8d8ff', 1, '#f0faff']); x.fillRect(0, 0, W, H);
      sonneMalen(x, W * 0.3, H * 0.1, W * 0.06, '255,250,230');
      bergeMalen(x, W, H * 0.38, H * 0.18, '#ffffff', '#9ac8ec', rnd, 1);
      wasserMalen(x, W, H * 0.42, H, '#5ab0e0', '#1a5a8a', rnd, 0.5);
      for (var i = 0; i < 4; i++) { // Eisberge
        var ex = W * (0.12 + i * 0.27), eb = W * (0.06 + rnd() * 0.05), ey = H * (0.47 + rnd() * 0.06);
        x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(ex - eb, ey); x.lineTo(ex - eb * 0.4, ey - eb * 1.1); x.lineTo(ex + eb * 0.3, ey - eb * 0.8); x.lineTo(ex + eb, ey); x.closePath(); x.fill();
        x.fillStyle = '#bfe2f8'; x.beginPath(); x.moveTo(ex + eb * 0.3, ey - eb * 0.8); x.lineTo(ex + eb, ey); x.lineTo(ex, ey); x.closePath(); x.fill();
      }
    },
    vulkan: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.5, [0, '#1a0e2a', 0.7, '#7a2a2a', 1, '#d86a3a']); x.fillRect(0, 0, W, H);
      sterneMalen(x, W, H * 0.2, 25, rnd, 0.7);
      var vx = W * 0.62, vy = H * 0.42;
      leuchten(x, vx, vy - H * 0.2, W * 0.35, '255,120,40', 0.6);
      x.fillStyle = '#2a1410'; x.beginPath(); x.moveTo(vx - W * 0.4, vy); x.lineTo(vx - W * 0.06, vy - H * 0.2); x.lineTo(vx + W * 0.06, vy - H * 0.2); x.lineTo(vx + W * 0.42, vy); x.closePath(); x.fill();
      x.strokeStyle = '#ff7a2a'; x.lineWidth = 3; x.beginPath(); x.moveTo(vx - W * 0.02, vy - H * 0.2); x.quadraticCurveTo(vx - W * 0.06, vy - H * 0.1, vx - W * 0.12, vy - H * 0.02); x.stroke();
      x.fillStyle = 'rgba(90,70,80,.5)'; for (var i = 0; i < 5; i++) { x.beginPath(); x.arc(vx + (rnd() - 0.3) * W * 0.12, vy - H * (0.24 + i * 0.03), W * (0.03 + i * 0.012), 0, 6.2832); x.fill(); }
      wasserMalen(x, W, H * 0.42, H, '#3a2a4a', '#0e0a1a', rnd, 0.3);
      palmeMalen(x, W * 0.1, H * 0.45, H * 0.14, '#120a0a', 0.3); palmeMalen(x, W * 0.92, H * 0.45, H * 0.11, '#120a0a', -0.3);
      punkteMalen(x, W, H * 0.05, H * 0.35, 14, rnd, 'funken');
    },
    palast: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.5, [0, '#120e3a', 1, '#4a2a6a']); x.fillRect(0, 0, W, H);
      sterneMalen(x, W, H * 0.35, 60, rnd);
      mondMalen(x, W * 0.78, H * 0.09, W * 0.05);
      var gold = ['#fff1b0', '#d4a238', '#6e4a0e'];
      kuppelMalen(x, W * 0.5, H * 0.4, W * 0.22, H * 0.12, '#e8d8c8', gold);
      kuppelMalen(x, W * 0.2, H * 0.42, W * 0.12, H * 0.1, '#d8c8b8', gold); kuppelMalen(x, W * 0.8, H * 0.42, W * 0.12, H * 0.1, '#d8c8b8', gold);
      x.fillStyle = '#e8d8c8'; x.fillRect(W * 0.04, H * 0.2, W * 0.03, H * 0.22); x.fillRect(W * 0.93, H * 0.2, W * 0.03, H * 0.22);
      boden(x, W, H * 0.42, H, '#3a2a5a', '#120a24');
      lichterketteMalen(x, 0, H * 0.22, W, H * 0.22, H * 0.08, ['255,200,90', '255,120,160', '120,220,255'], rnd);
    },
    zwerge: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H, [0, '#2a2420', 1, '#120e0a']); x.fillRect(0, 0, W, H);
      x.fillStyle = '#0a0806'; x.beginPath(); x.moveTo(W * 0.2, H * 0.55); x.lineTo(W * 0.2, H * 0.25); x.quadraticCurveTo(W * 0.5, H * 0.08, W * 0.8, H * 0.25); x.lineTo(W * 0.8, H * 0.55); x.closePath(); x.fill();
      x.strokeStyle = '#7a4a1a'; x.lineWidth = W * 0.035; x.beginPath(); x.moveTo(W * 0.2, H * 0.55); x.lineTo(W * 0.2, H * 0.25); x.quadraticCurveTo(W * 0.5, H * 0.08, W * 0.8, H * 0.25); x.lineTo(W * 0.8, H * 0.55); x.stroke();
      for (var i = 0; i < 4; i++) { var lx = W * (0.1 + i * 0.27); leuchten(x, lx, H * 0.3, W * 0.18, '255,180,80', 0.6); x.fillStyle = '#ffd890'; x.fillRect(lx - 4, H * 0.29, 8, 12); x.fillStyle = '#3a2410'; x.fillRect(lx - 5, H * 0.285, 10, 3); }
      boden(x, W, H * 0.55, H, '#3a2e24', '#0e0a08');
      x.strokeStyle = '#8a7a6a'; x.lineWidth = 3; x.beginPath(); x.moveTo(W * 0.3, H); x.lineTo(W * 0.45, H * 0.55); x.moveTo(W * 0.7, H); x.lineTo(W * 0.55, H * 0.55); x.stroke();
      for (i = 0; i < 6; i++) kristallMalen(x, rnd() * W, H * (0.55 + rnd() * 0.1), H * 0.04, '255,200,90', (rnd() - 0.5));
    },
    leuchtturm: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.5, [0, '#0a1430', 1, '#2a3a6a']); x.fillRect(0, 0, W, H);
      sterneMalen(x, W, H * 0.35, 50, rnd);
      var lx = W * 0.78, ly = H * 0.4;
      x.save(); x.globalCompositeOperation = 'lighter';
      var g = x.createLinearGradient(lx, 0, 0, 0); g.addColorStop(0, 'rgba(255,240,180,.45)'); g.addColorStop(1, 'rgba(255,240,180,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(lx, ly - H * 0.2); x.lineTo(-20, ly - H * 0.32); x.lineTo(-20, ly - H * 0.12); x.closePath(); x.fill();
      x.restore();
      x.fillStyle = '#3a3a4a'; x.beginPath(); x.ellipse(lx, ly + 4, W * 0.2, H * 0.04, 0, Math.PI, 0); x.fill();
      for (var i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#f2f2f2' : '#d8283a'; x.beginPath(); var y0 = ly - i * H * 0.04, y1 = y0 - H * 0.04, b0 = W * (0.045 - i * 0.005), b1 = W * (0.04 - i * 0.005); x.moveTo(lx - b0, y0); x.lineTo(lx - b1, y1); x.lineTo(lx + b1, y1); x.lineTo(lx + b0, y0); x.closePath(); x.fill(); }
      leuchten(x, lx, ly - H * 0.19, W * 0.12, '255,240,180', 0.9);
      x.fillStyle = '#2a2a3a'; x.beginPath(); x.moveTo(lx - W * 0.03, ly - H * 0.2); x.lineTo(lx, ly - H * 0.24); x.lineTo(lx + W * 0.03, ly - H * 0.2); x.closePath(); x.fill();
      wasserMalen(x, W, H * 0.42, H, '#1a2a5a', '#060a1a', rnd, 0.35);
    },
    fruehling: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.5, [0, '#7ac8ff', 1, '#e0f6ff']); x.fillRect(0, 0, W, H);
      sonneMalen(x, W * 0.8, H * 0.08, W * 0.06);
      wolkeMalen(x, W * 0.2, H * 0.1, W * 0.05); wolkeMalen(x, W * 0.55, H * 0.06, W * 0.035);
      bergeMalen(x, W, H * 0.38, H * 0.1, '#9ad86a', '#5aa83a', rnd, 0);
      for (var i = 0; i < 5; i++) laubbaumMalen(x, W * (0.05 + i * 0.23), H * 0.42, H * 0.12, '#6a4a2a', i % 2 ? '#ffc0d8' : '#7ad85a', rnd);
      boden(x, W, H * 0.42, H, '#7ad85a', '#2a8a2a');
      punkteMalen(x, W, H * 0.45, H, 50, rnd, 'blueten');
    },
    herbst: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.5, [0, '#f0a868', 1, '#ffe0b0']); x.fillRect(0, 0, W, H);
      sonneMalen(x, W * 0.25, H * 0.2, W * 0.07, '255,180,100');
      bergeMalen(x, W, H * 0.38, H * 0.1, '#c8783a', '#8a4a1a', rnd, 0);
      for (var i = 0; i < 7; i++) laubbaumMalen(x, W * (i / 6), H * 0.44, H * (0.14 + rnd() * 0.05), '#4a2a10', ['#e0661c', '#f2a024', '#b8401a', '#d9b02a'][i % 4], rnd);
      boden(x, W, H * 0.44, H, '#a8602a', '#4a2a10');
      punkteMalen(x, W, H * 0.1, H, 40, rnd, 'blaetter');
    },
    // ---------- 14.12. nachts: acht neue Welten ----------
    bauernhof: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.45, [0, '#5eb0ee', 1, '#d8f0ff']); x.fillRect(0, 0, W, H);
      sonneMalen(x, W * 0.15, H * 0.09, W * 0.06);
      wolkeMalen(x, W * 0.5, H * 0.08, W * 0.045); wolkeMalen(x, W * 0.86, H * 0.16, W * 0.032);
      bergeMalen(x, W, H * 0.34, H * 0.08, '#8ad05a', '#4a9a2a', rnd, 0);
      var i, k, fs = ['#e8c85a', '#7ac04a', '#d8a83a', '#5aa83a', '#f0d870'];   // Felder in Streifen
      for (i = 0; i < 5; i++) { x.fillStyle = fs[i]; x.beginPath(); x.moveTo(0, H * (0.335 + i * 0.021)); x.lineTo(W, H * (0.328 + i * 0.023)); x.lineTo(W, H * (0.352 + i * 0.023)); x.lineTo(0, H * (0.357 + i * 0.021)); x.closePath(); x.fill(); }
      boden(x, W, H * 0.44, H, '#6ac04a', '#2a6a1a');
      var sx = W * 0.7, sy = H * 0.44, sb = W * 0.26, sh = H * 0.1;   // rote Scheune
      x.fillStyle = '#c8302a'; x.fillRect(sx - sb / 2, sy - sh, sb, sh);
      x.fillStyle = '#8a1a16'; x.beginPath(); x.moveTo(sx - sb * 0.58, sy - sh); x.lineTo(sx - sb * 0.3, sy - sh - sb * 0.3); x.lineTo(sx + sb * 0.3, sy - sh - sb * 0.3); x.lineTo(sx + sb * 0.58, sy - sh); x.closePath(); x.fill();
      x.strokeStyle = '#fff4e0'; x.lineWidth = 2; x.strokeRect(sx - sb * 0.15, sy - sh * 0.75, sb * 0.3, sh * 0.75);
      x.beginPath(); x.moveTo(sx - sb * 0.15, sy - sh * 0.75); x.lineTo(sx + sb * 0.15, sy); x.moveTo(sx + sb * 0.15, sy - sh * 0.75); x.lineTo(sx - sb * 0.15, sy); x.stroke();
      x.fillStyle = '#fff4e0'; x.beginPath(); x.arc(sx, sy - sh - sb * 0.14, sb * 0.055, 0, 6.2832); x.fill();
      var gs = x.createLinearGradient(W * 0.88, 0, W * 0.98, 0); gs.addColorStop(0, '#e8ecf2'); gs.addColorStop(1, '#7a8494');   // Silo
      x.fillStyle = gs; x.fillRect(W * 0.88, sy - sh * 1.6, W * 0.09, sh * 1.6); x.beginPath(); x.arc(W * 0.925, sy - sh * 1.6, W * 0.045, Math.PI, 0); x.fill();
      for (i = 0; i < 3; i++) { // Heuballen
        var hx = W * (0.12 + i * 0.15), hy = H * 0.435;
        x.fillStyle = '#e8c05a'; x.beginPath(); x.ellipse(hx, hy, W * 0.04, H * 0.022, 0, 0, 6.2832); x.fill();
        x.strokeStyle = 'rgba(160,110,30,.7)'; x.lineWidth = 1; x.beginPath(); x.ellipse(hx, hy, W * 0.024, H * 0.013, 0, 0, 6.2832); x.stroke();
      }
      x.fillStyle = '#f4ead8';   // weißer Zaun
      for (i = 0; i < 14; i++) x.fillRect(i * W / 13, H * 0.465, 4, H * 0.04);
      x.fillRect(0, H * 0.475, W, 3); x.fillRect(0, H * 0.492, W, 3);
      for (i = 0; i < 8; i++) { // Sonnenblumen vorn
        var fx = W * (0.04 + i * 0.13 + rnd() * 0.03), fy = H * (0.56 + rnd() * 0.05), fr = W * 0.024;
        x.strokeStyle = '#3a7a2a'; x.lineWidth = 2; x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx, H * 0.72); x.stroke();
        x.fillStyle = '#ffd23a'; for (k = 0; k < 10; k++) { var a = k * 0.628; x.beginPath(); x.ellipse(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr, fr * 0.55, fr * 0.24, a, 0, 6.2832); x.fill(); }
        x.fillStyle = '#5a3a14'; x.beginPath(); x.arc(fx, fy, fr * 0.6, 0, 6.2832); x.fill();
      }
    },
    kirschgarten: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.45, [0, '#ffc8d8', 0.6, '#ffe6d8', 1, '#fff4e8']); x.fillRect(0, 0, W, H);
      sonneMalen(x, W * 0.72, H * 0.13, W * 0.075, '255,110,110');
      x.fillStyle = '#9aa0c8'; x.beginPath(); x.moveTo(W * 0.02, H * 0.38); x.lineTo(W * 0.42, H * 0.12); x.lineTo(W * 0.5, H * 0.13); x.lineTo(W * 0.92, H * 0.38); x.closePath(); x.fill();   // großer Berg
      x.fillStyle = '#fff'; x.beginPath(); x.moveTo(W * 0.33, H * 0.18); x.lineTo(W * 0.42, H * 0.12); x.lineTo(W * 0.5, H * 0.13); x.lineTo(W * 0.59, H * 0.19); x.lineTo(W * 0.53, H * 0.175); x.lineTo(W * 0.47, H * 0.2); x.lineTo(W * 0.41, H * 0.172); x.closePath(); x.fill();
      boden(x, W, H * 0.38, H, '#a8d890', '#4a8a4a');
      x.fillStyle = '#7ab8d8'; x.beginPath(); x.ellipse(W * 0.62, H * 0.5, W * 0.32, H * 0.045, 0, 0, 6.2832); x.fill();   // Teich
      x.fillStyle = 'rgba(255,255,255,.35)'; for (var i = 0; i < 6; i++) x.fillRect(W * (0.38 + rnd() * 0.45), H * (0.48 + rnd() * 0.035), 10 + rnd() * 12, 1.5);
      x.strokeStyle = '#d8302a'; x.lineWidth = 5; x.lineCap = 'round';   // rote Brücke
      x.beginPath(); x.moveTo(W * 0.44, H * 0.505); x.quadraticCurveTo(W * 0.62, H * 0.42, W * 0.8, H * 0.505); x.stroke();
      x.lineWidth = 2; x.beginPath(); x.moveTo(W * 0.46, H * 0.48); x.quadraticCurveTo(W * 0.62, H * 0.405, W * 0.78, H * 0.48); x.stroke();
      for (i = 0; i < 6; i++) { var bt = (i + 0.5) / 6, bx = W * (0.44 + bt * 0.36), by = H * (0.505 - 0.085 * 4 * bt * (1 - bt) * 0.5 * 2); x.beginPath(); x.moveTo(bx, by); x.lineTo(bx, by - H * 0.025); x.stroke(); }
      var px = W * 0.15, py = H * 0.43;   // Pagode
      for (i = 0; i < 4; i++) {
        var b = W * (0.13 - i * 0.022), y = py - i * H * 0.042;
        x.fillStyle = '#c8302a'; x.fillRect(px - b * 0.33, y - H * 0.034, b * 0.66, H * 0.034);
        x.fillStyle = '#3a2a2a'; x.beginPath(); x.moveTo(px - b * 0.62, y - H * 0.028); x.quadraticCurveTo(px, y - H * 0.048, px + b * 0.62, y - H * 0.028); x.lineTo(px + b * 0.4, y - H * 0.046); x.lineTo(px - b * 0.4, y - H * 0.046); x.closePath(); x.fill();
      }
      x.fillStyle = '#d8a030'; x.fillRect(px - 1.5, py - H * 0.21, 3, H * 0.045);
      for (i = 0; i < 4; i++) laubbaumMalen(x, W * (0.32 + i * 0.22), H * 0.42, H * (0.12 + rnd() * 0.04), '#5a3a2a', i % 2 ? '#ffb8cc' : '#ff9ab8', rnd);
      punkteMalen(x, W, H * 0.05, H, 45, rnd, 'blueten');
    },
    savanne: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.45, [0, '#ff8a4a', 0.55, '#ffc070', 1, '#ffe8a8']); x.fillRect(0, 0, W, H);
      sonneMalen(x, W * 0.5, H * 0.3, W * 0.13, '255,150,60');
      bergeMalen(x, W, H * 0.38, H * 0.06, '#d89a5a', '#a86a3a', rnd, 0);
      boden(x, W, H * 0.4, H, '#d8a858', '#8a5a2a');
      function akazie(cx, yB, h) { // Schirmakazie als Schattenriss
        x.strokeStyle = '#3a2210'; x.lineWidth = h * 0.05; x.lineCap = 'round';
        x.beginPath(); x.moveTo(cx, yB); x.lineTo(cx, yB - h * 0.6); x.moveTo(cx, yB - h * 0.5); x.lineTo(cx - h * 0.25, yB - h * 0.78); x.moveTo(cx, yB - h * 0.55); x.lineTo(cx + h * 0.3, yB - h * 0.8); x.stroke();
        x.fillStyle = '#3a2a10'; x.beginPath(); x.ellipse(cx, yB - h * 0.85, h * 0.55, h * 0.12, 0, 0, 6.2832); x.fill();
        x.beginPath(); x.ellipse(cx + h * 0.15, yB - h * 0.93, h * 0.35, h * 0.09, 0, 0, 6.2832); x.fill();
      }
      function giraffe(cx, yB, h) { // Giraffe als Schattenriss: Körper, vier Beine, langer Hals
        x.fillStyle = '#3a2210'; x.strokeStyle = '#3a2210'; x.lineCap = 'round';
        x.beginPath(); x.ellipse(cx, yB - h * 0.5, h * 0.22, h * 0.1, -0.1, 0, 6.2832); x.fill();
        x.lineWidth = h * 0.04; x.beginPath();
        [-0.16, -0.08, 0.1, 0.17].forEach(function (d) { x.moveTo(cx + d * h, yB - h * 0.48); x.lineTo(cx + d * h, yB); });
        x.moveTo(cx - h * 0.2, yB - h * 0.52); x.lineTo(cx - h * 0.27, yB - h * 0.32); x.stroke();
        x.lineWidth = h * 0.07; x.beginPath(); x.moveTo(cx + h * 0.14, yB - h * 0.55); x.lineTo(cx + h * 0.3, yB - h * 1.02); x.stroke();
        x.beginPath(); x.ellipse(cx + h * 0.35, yB - h * 1.03, h * 0.075, h * 0.035, 0.2, 0, 6.2832); x.fill();
        x.lineWidth = h * 0.015; x.beginPath(); x.moveTo(cx + h * 0.29, yB - h * 1.05); x.lineTo(cx + h * 0.28, yB - h * 1.11); x.moveTo(cx + h * 0.32, yB - h * 1.06); x.lineTo(cx + h * 0.32, yB - h * 1.12); x.stroke();
      }
      akazie(W * 0.17, H * 0.41, H * 0.16); akazie(W * 0.84, H * 0.4, H * 0.13); akazie(W * 0.56, H * 0.39, H * 0.07);
      giraffe(W * 0.36, H * 0.42, H * 0.12); giraffe(W * 0.7, H * 0.405, H * 0.085);
      x.strokeStyle = 'rgba(120,80,20,.6)'; x.lineWidth = 1.2;
      for (var i = 0; i < 40; i++) { var gx = rnd() * W, gy = H * (0.44 + rnd() * 0.5), gh = 4 + rnd() * 6; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx - 2, gy - gh); x.moveTo(gx, gy); x.lineTo(gx + 2, gy - gh); x.stroke(); }
    },
    lagune: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.45, [0, '#1a2a5a', 0.6, '#c86a7a', 1, '#ffb88a']); x.fillRect(0, 0, W, H);
      sterneMalen(x, W, H * 0.18, 20, rnd, 0.6);
      mondMalen(x, W * 0.84, H * 0.08, W * 0.035);
      var farben = [['#e8a070', '#8a3a1a'], ['#f0c890', '#a8502a'], ['#d88a8a', '#7a2a2a'], ['#f2d8a8', '#9a6a3a']], i, j;
      var tx = W * 0.62, th = H * 0.3;   // Glockenturm
      x.fillStyle = '#c8704a'; x.fillRect(tx - W * 0.035, H * 0.44 - th, W * 0.07, th);
      x.fillStyle = '#2a1a1a'; x.fillRect(tx - W * 0.022, H * 0.44 - th + H * 0.02, W * 0.044, H * 0.03);
      x.fillStyle = '#5a7a6a'; x.beginPath(); x.moveTo(tx - W * 0.042, H * 0.44 - th); x.lineTo(tx, H * 0.44 - th - H * 0.07); x.lineTo(tx + W * 0.042, H * 0.44 - th); x.closePath(); x.fill();
      for (i = -1; i < 7; i++) { // Häuserzeile mit Bogenfenstern
        var f = farben[(i + 4) % 4], hb = W * 0.16, hh = H * (0.13 + rnd() * 0.09), hx = i * W / 5.5 + W * 0.08;
        x.fillStyle = f[0]; x.fillRect(hx - hb / 2, H * 0.44 - hh, hb, hh);
        x.fillStyle = f[1]; x.fillRect(hx - hb * 0.55, H * 0.44 - hh - 4, hb * 1.1, 5);
        for (j = 0; j < 3; j++) for (var r = 0; r < Math.floor(hh / (H * 0.045)); r++) {
          var wx = hx - hb * 0.36 + j * hb * 0.28, wy = H * 0.44 - hh + H * 0.02 + r * H * 0.045, ww = hb * 0.14;
          x.fillStyle = rnd() < 0.55 ? 'rgba(255,214,120,.95)' : 'rgba(40,30,50,.75)';
          x.beginPath(); x.rect(wx, wy, ww, H * 0.02); x.arc(wx + ww / 2, wy, ww / 2, Math.PI, 0); x.fill();
        }
      }
      wasserMalen(x, W, H * 0.44, H, '#2a4a7a', '#0a1830', rnd, 0.45);
      for (i = 0; i < 14; i++) { x.fillStyle = 'rgba(255,214,120,' + (0.2 + rnd() * 0.25) + ')'; x.fillRect(rnd() * W, H * (0.455 + rnd() * 0.12), 8 + rnd() * 14, 2); }
      var gx = W * 0.32, gy = H * 0.53;   // Gondel
      x.fillStyle = '#14101a'; x.beginPath(); x.moveTo(gx - W * 0.17, gy - H * 0.03); x.quadraticCurveTo(gx, gy + H * 0.02, gx + W * 0.17, gy - H * 0.035); x.quadraticCurveTo(gx, gy + H * 0.004, gx - W * 0.17, gy - H * 0.03); x.fill();
      x.fillStyle = '#d8b040'; x.fillRect(gx + W * 0.15, gy - H * 0.05, 3, H * 0.018);
      leuchten(x, gx - W * 0.12, gy - H * 0.045, W * 0.05, '255,200,110', 0.7);
      x.fillStyle = '#ffe9a0'; x.beginPath(); x.arc(gx - W * 0.12, gy - H * 0.045, 2.5, 0, 6.2832); x.fill();
    },
    bibliothek: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H, [0, '#2a1a3a', 0.6, '#3a2418', 1, '#1a0e08']); x.fillRect(0, 0, W, H);
      var bf = ['#8a2a2a', '#2a4a8a', '#2a6a3a', '#a8782a', '#5a2a6a', '#1a5a6a', '#8a5a1a'], i, r;
      for (r = 0; r < 6; r++) { // hohe Regale voller Bücher
        var ry = H * (0.09 + r * 0.085);
        x.fillStyle = '#4a2a14'; x.fillRect(0, ry, W, H * 0.012);
        for (var bx = 2; bx < W;) {
          var bb = 6 + rnd() * 9, bh = H * (0.05 + rnd() * 0.025);
          x.fillStyle = bf[Math.floor(rnd() * bf.length)]; x.fillRect(bx, ry - bh, bb, bh);
          x.fillStyle = 'rgba(255,215,120,.45)'; x.fillRect(bx + 1, ry - bh * 0.85, bb - 2, 1.5); x.fillRect(bx + 1, ry - bh * 0.2, bb - 2, 1.5);
          bx += bb + 1 + (rnd() < 0.1 ? 10 : 0);
        }
      }
      x.fillStyle = '#3a200e'; for (i = 0; i < 4; i++) x.fillRect(i * W / 3 - 4, 0, 8, H * 0.6);
      x.fillStyle = verlauf(x, H * 0.3, H * 0.6, [0, 'rgba(20,10,20,0)', 1, 'rgba(20,10,20,.75)']); x.fillRect(0, H * 0.3, W, H * 0.3);
      boden(x, W, H * 0.6, H, '#5a3418', '#1a0c04');
      x.strokeStyle = '#8a5a2a'; x.lineWidth = 3;   // Leiter
      x.beginPath(); x.moveTo(W * 0.8, H * 0.62); x.lineTo(W * 0.87, H * 0.04); x.moveTo(W * 0.87, H * 0.62); x.lineTo(W * 0.94, H * 0.04); x.stroke();
      x.lineWidth = 2; for (i = 0; i < 12; i++) { var lt = i / 12; x.beginPath(); x.moveTo(W * (0.8 + 0.07 * lt), H * (0.62 - 0.58 * lt)); x.lineTo(W * (0.87 + 0.07 * lt), H * (0.62 - 0.58 * lt)); x.stroke(); }
      var gx = W * 0.13, gy = H * 0.53, gr = W * 0.06;   // Globus
      x.fillStyle = '#b8862a'; x.fillRect(gx - 2, gy + gr, 4, H * 0.05); x.fillRect(gx - gr * 0.7, gy + gr + H * 0.05, gr * 1.4, 4);
      var g = x.createRadialGradient(gx - gr * 0.4, gy - gr * 0.4, gr * 0.1, gx, gy, gr); g.addColorStop(0, '#8ad0ff'); g.addColorStop(1, '#1a4a8a');
      x.fillStyle = g; x.beginPath(); x.arc(gx, gy, gr, 0, 6.2832); x.fill();
      x.fillStyle = '#5aa84a'; x.beginPath(); x.ellipse(gx - gr * 0.3, gy - gr * 0.2, gr * 0.35, gr * 0.25, 0.4, 0, 6.2832); x.fill(); x.beginPath(); x.ellipse(gx + gr * 0.35, gy + gr * 0.3, gr * 0.25, gr * 0.3, -0.3, 0, 6.2832); x.fill();
      x.strokeStyle = '#d8a030'; x.lineWidth = 2; x.beginPath(); x.arc(gx, gy, gr * 1.15, Math.PI * 0.6, Math.PI * 2.4); x.stroke();
      for (i = 0; i < 9; i++) { // schwebende Kerzen
        var kx = W * (0.06 + rnd() * 0.88), ky = H * (0.06 + rnd() * 0.42), kh = H * 0.026;
        leuchten(x, kx, ky - kh * 0.6, W * 0.07, '255,200,110', 0.55);
        x.fillStyle = '#f4ead8'; x.fillRect(kx - 2.5, ky - kh * 0.4, 5, kh);
        x.fillStyle = '#ffe9a0'; x.beginPath(); x.ellipse(kx, ky - kh * 0.62, 2, 4, 0, 0, 6.2832); x.fill();
      }
    },
    lavendel: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.4, [0, '#7ab8f0', 1, '#fff0d0']); x.fillRect(0, 0, W, H);
      sonneMalen(x, W * 0.8, H * 0.11, W * 0.06);
      wolkeMalen(x, W * 0.3, H * 0.1, W * 0.035);
      bergeMalen(x, W, H * 0.33, H * 0.07, '#a8a8d0', '#7a7aa8', rnd, 0);
      boden(x, W, H * 0.355, H, '#8a9a4a', '#3a4a1a');
      hausMalen(x, W * 0.3, H * 0.365, W * 0.16, H * 0.06, '#f0dcb8', '#c8603a', '', rnd);
      x.fillStyle = '#2a4a2a'; [[0.42, 0.1], [0.46, 0.08], [0.88, 0.12], [0.1, 0.07]].forEach(function (z) { x.beginPath(); x.ellipse(W * z[0], H * (0.365 - z[1] / 2), W * 0.018, H * z[1] / 2, 0, 0, 6.2832); x.fill(); });   // Zypressen
      var vx = W * 0.5, vy = H * 0.36;   // Lavendel-Reihen laufen zum Horizont zusammen
      for (var i = -9; i <= 9; i++) {
        var bx = vx + i * W * 0.15, ox = vx + i * W * 0.012;
        var g = x.createLinearGradient(0, vy, 0, H); g.addColorStop(0, '#9a7ad0'); g.addColorStop(1, i % 2 ? '#6a3aa8' : '#7a44b8');
        x.fillStyle = g; x.beginPath(); x.moveTo(ox - 1.5, vy); x.lineTo(ox + 1.5, vy); x.lineTo(bx + W * 0.045, H); x.lineTo(bx - W * 0.045, H); x.closePath(); x.fill();
        for (var k = 0; k < 7; k++) { var q = 0.15 + k * 0.13, dx = ox + (bx - ox) * q, dy = vy + (H - vy) * q; x.fillStyle = 'rgba(220,190,255,.6)'; x.beginPath(); x.arc(dx + (rnd() - 0.5) * W * 0.04 * q, dy, 1 + q * 2.5, 0, 6.2832); x.fill(); }
      }
      for (i = 0; i < 6; i++) { // kleine Schmetterlinge (stehen still)
        var sx = rnd() * W, sy = H * (0.4 + rnd() * 0.2), ss = 3 + rnd() * 2;
        x.fillStyle = ['#ffd24a', '#ffffff', '#ff9ac8'][i % 3];
        x.beginPath(); x.ellipse(sx - ss * 0.6, sy, ss * 0.7, ss, -0.4, 0, 6.2832); x.fill(); x.beginPath(); x.ellipse(sx + ss * 0.6, sy, ss * 0.7, ss, 0.4, 0, 6.2832); x.fill();
      }
    },
    nordlicht: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H * 0.5, [0, '#040a20', 1, '#123050']); x.fillRect(0, 0, W, H);
      sterneMalen(x, W, H * 0.45, 70, rnd);
      x.save(); x.globalCompositeOperation = 'lighter';   // Nordlicht-Bänder (stehen still)
      [['80,255,170', 0.12, 0.5], ['120,160,255', 0.19, 0.32], ['200,120,255', 0.07, 0.22]].forEach(function (b, j) {
        for (var k = 0; k < 40; k++) {
          var px = k / 39 * W, py = H * (b[1] + 0.05 * Math.sin(k * 0.35 + j * 2)), hh = H * (0.08 + 0.05 * Math.sin(k * 0.5 + j));
          var g = x.createLinearGradient(0, py - hh, 0, py + hh * 0.2);
          g.addColorStop(0, 'rgba(' + b[0] + ',0)'); g.addColorStop(0.7, 'rgba(' + b[0] + ',' + b[2] + ')'); g.addColorStop(1, 'rgba(' + b[0] + ',0)');
          x.fillStyle = g; x.fillRect(px, py - hh, W / 39 + 1, hh * 1.2);
        }
      });
      x.restore();
      bergeMalen(x, W, H * 0.4, H * 0.1, '#5a7898', '#2a3a58', rnd, 1, true);
      boden(x, W, H * 0.42, H, '#e8f2fa', '#9ab4cc');
      var ix = W * 0.26, iy = H * 0.48, ir = W * 0.14, k;   // Iglu mit warmem Licht
      x.fillStyle = 'rgba(90,120,160,.35)'; x.beginPath(); x.ellipse(ix + ir * 0.15, iy + 2, ir * 1.25, ir * 0.18, 0, 0, 6.2832); x.fill();
      var gi = x.createRadialGradient(ix - ir * 0.4, iy - ir * 0.7, ir * 0.1, ix, iy, ir * 1.1); gi.addColorStop(0, '#ffffff'); gi.addColorStop(1, '#b8cce0');
      x.fillStyle = gi; x.beginPath(); x.arc(ix, iy, ir, Math.PI, 0); x.closePath(); x.fill(); x.strokeStyle = 'rgba(100,130,170,.8)'; x.lineWidth = 1.5; x.stroke();
      x.strokeStyle = 'rgba(120,150,190,.6)'; x.lineWidth = 1;
      for (k = 1; k < 4; k++) { var hy = ir * k / 4, hw = Math.sqrt(ir * ir - hy * hy); x.beginPath(); x.moveTo(ix - hw, iy - hy); x.lineTo(ix + hw, iy - hy); x.stroke(); }
      leuchten(x, ix + ir * 0.4, iy - ir * 0.12, ir * 0.7, '255,190,100', 0.65);
      x.fillStyle = '#3a2a2a'; x.beginPath(); x.arc(ix + ir * 0.4, iy, ir * 0.28, Math.PI, 0); x.fill();
      x.fillStyle = 'rgba(255,190,100,.55)'; x.beginPath(); x.arc(ix + ir * 0.4, iy, ir * 0.2, Math.PI, 0); x.fill();
      for (var i = 0; i < 5; i++) tanneMalen(x, W * (0.55 + i * 0.1), H * (0.44 + rnd() * 0.02), H * (0.08 + rnd() * 0.04), '#1a3a3a', true);
      punkteMalen(x, W, 0, H, 50, rnd, 'schnee');
    },
    mondstation: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H, [0, '#02020c', 1, '#10102a']); x.fillRect(0, 0, W, H);
      sterneMalen(x, W, H * 0.6, 110, rnd);
      var ex = W * 0.25, ey = H * 0.14, er = W * 0.1, i;   // die Erde am Himmel
      leuchten(x, ex, ey, er * 2.2, '90,160,255', 0.35);
      var g = x.createRadialGradient(ex - er * 0.4, ey - er * 0.4, er * 0.1, ex, ey, er); g.addColorStop(0, '#7ac8ff'); g.addColorStop(1, '#1a4aa8');
      x.fillStyle = g; x.beginPath(); x.arc(ex, ey, er, 0, 6.2832); x.fill();
      x.save(); x.clip();
      x.fillStyle = '#4aa84a'; x.beginPath(); x.ellipse(ex - er * 0.35, ey - er * 0.1, er * 0.35, er * 0.5, 0.3, 0, 6.2832); x.fill(); x.beginPath(); x.ellipse(ex + er * 0.4, ey + er * 0.35, er * 0.3, er * 0.2, -0.2, 0, 6.2832); x.fill();
      x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.ellipse(ex, ey - er * 0.55, er * 0.5, er * 0.08, 0.1, 0, 6.2832); x.fill(); x.beginPath(); x.ellipse(ex + er * 0.1, ey + er * 0.1, er * 0.4, er * 0.06, -0.1, 0, 6.2832); x.fill();
      x.fillStyle = 'rgba(0,0,20,.45)'; x.beginPath(); x.arc(ex + er * 0.5, ey + er * 0.25, er, 0, 6.2832); x.fill();
      x.restore();
      bergeMalen(x, W, H * 0.4, H * 0.07, '#9a9aa8', '#5a5a68', rnd, 0);
      boden(x, W, H * 0.42, H, '#a8a8b4', '#4a4a58');
      for (i = 0; i < 10; i++) { // Krater
        var kx = rnd() * W, ky = H * (0.45 + rnd() * 0.3), kr = W * (0.02 + rnd() * 0.04);
        x.fillStyle = 'rgba(60,60,80,.45)'; x.beginPath(); x.ellipse(kx, ky, kr, kr * 0.35, 0, 0, 6.2832); x.fill();
        x.fillStyle = 'rgba(230,230,240,.35)'; x.beginPath(); x.ellipse(kx, ky + kr * 0.1, kr * 0.9, kr * 0.25, 0, 0, Math.PI); x.fill();
      }
      var sx = W * 0.72, sy = H * 0.44, sr = W * 0.12;   // Kuppel-Station mit runden Fenstern
      x.fillStyle = '#8a8a9a'; x.fillRect(sx - sr * 1.9, sy - sr * 0.22, sr * 1.2, sr * 0.2);
      g = x.createRadialGradient(sx - sr * 0.4, sy - sr * 0.6, sr * 0.1, sx, sy, sr); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#8a94a8');
      x.fillStyle = g; x.beginPath(); x.arc(sx, sy, sr, Math.PI, 0); x.fill();
      g = x.createRadialGradient(sx - sr * 1.9, sy - sr * 0.3, sr * 0.05, sx - sr * 1.7, sy, sr * 0.5); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#8a94a8');
      x.fillStyle = g; x.beginPath(); x.arc(sx - sr * 1.75, sy, sr * 0.45, Math.PI, 0); x.fill();
      for (i = 0; i < 4; i++) { var wa = Math.PI * (1.2 + i * 0.2), wx = sx + Math.cos(wa) * sr * 0.65, wy = sy + Math.sin(wa) * sr * 0.65; leuchten(x, wx, wy, sr * 0.3, '255,210,120', 0.5); x.fillStyle = '#ffe9a0'; x.beginPath(); x.arc(wx, wy, sr * 0.08, 0, 6.2832); x.fill(); }
      x.strokeStyle = '#c8ccd8'; x.lineWidth = 2; x.beginPath(); x.moveTo(sx + sr * 0.3, sy - sr * 0.95); x.lineTo(sx + sr * 0.45, sy - sr * 1.5); x.stroke();
      leuchten(x, sx + sr * 0.45, sy - sr * 1.5, sr * 0.3, '255,60,60', 0.8);
    },
    weltall: function (x, W, H, rnd) {
      x.fillStyle = verlauf(x, 0, H, [0, '#05051a', 0.5, '#1a0a3a', 1, '#05051a']); x.fillRect(0, 0, W, H);
      leuchten(x, W * 0.3, H * 0.4, W * 0.6, '140,80,255', 0.3); leuchten(x, W * 0.8, H * 0.6, W * 0.5, '40,180,255', 0.25);
      sterneMalen(x, W, H, 120, rnd);
      function planet(cx, cy, r, f1, f2, ring) {
        var g = x.createRadialGradient(cx - r * 0.4, cy - r * 0.4, r * 0.1, cx, cy, r); g.addColorStop(0, f1); g.addColorStop(1, f2);
        x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.fill();
        if (ring) { x.strokeStyle = 'rgba(255,230,180,.7)'; x.lineWidth = r * 0.12; x.beginPath(); x.ellipse(cx, cy, r * 1.7, r * 0.45, -0.3, 0, 6.2832); x.stroke(); }
      }
      planet(W * 0.78, H * 0.12, W * 0.09, '#ffd8a0', '#c8702a', true); planet(W * 0.15, H * 0.3, W * 0.05, '#a0e0ff', '#2a5ac8'); planet(W * 0.5, H * 0.62, W * 0.03, '#ffa0c8', '#a82a6a');
    }
  };
  // Tageszeit ab der zweiten Reise: Abendrot, Nacht, Morgenlicht, Goldglanz – als Farbschleier über dem Bild
  function tageszeitMalen(x, W, H, zeit, rnd) {
    if (!zeit) return;
    var f = [null, ['255,110,40', 0.2, '80,20,60', 0.25], ['10,20,70', 0.5, '0,0,20', 0.35], ['255,170,200', 0.2, '255,230,200', 0.1], ['255,210,90', 0.2, '120,70,10', 0.2]][zeit];
    x.fillStyle = verlauf(x, 0, H, [0, 'rgba(' + f[0] + ',' + f[1] + ')', 1, 'rgba(' + f[2] + ',' + f[3] + ')']); x.fillRect(0, 0, W, H);
    if (zeit === 2) sterneMalen(x, W, H * 0.4, 40, rnd);
  }
  function blattMalen(x, cx, cy, r, rot, f) {   // Herbstblatt mit Mittelrippe und Stiel
    x.save(); x.translate(cx, cy); x.rotate(rot);
    var g = x.createLinearGradient(0, -r * 0.6, 0, r * 0.6); g.addColorStop(0, f[0]); g.addColorStop(1, f[1]);
    x.fillStyle = g;
    x.beginPath(); x.moveTo(-r, 0); x.bezierCurveTo(-r * 0.4, -r * 0.78, r * 0.5, -r * 0.58, r, 0); x.bezierCurveTo(r * 0.5, r * 0.58, -r * 0.4, r * 0.78, -r, 0); x.fill();
    x.strokeStyle = 'rgba(80,30,5,.42)'; x.lineWidth = Math.max(0.6, r * 0.09); x.lineCap = 'round';
    x.beginPath(); x.moveTo(-r * 1.32, r * 0.08); x.lineTo(r * 0.8, 0); x.stroke();
    x.restore();
  }
  function flockeMalen(x, cx, cy, r, a) {   // Schneeflocke mit sechs Armen
    x.save(); x.translate(cx, cy); x.strokeStyle = 'rgba(255,255,255,' + a + ')'; x.lineWidth = Math.max(0.7, r * 0.16); x.lineCap = 'round';
    for (var k = 0; k < 6; k++) { x.rotate(1.0472); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -r); x.moveTo(0, -r * 0.55); x.lineTo(r * 0.3, -r * 0.82); x.moveTo(0, -r * 0.55); x.lineTo(-r * 0.3, -r * 0.82); x.stroke(); }
    x.restore();
  }
  function kirschBluete(x, cx, cy, r, rot) {   // fünf rosa Blütenblätter, gelbe Mitte
    x.save(); x.translate(cx, cy); x.rotate(rot);
    for (var k = 0; k < 5; k++) {
      x.rotate(1.2566);
      var g = x.createLinearGradient(0, 0, 0, -r); g.addColorStop(0, '#ff8fbc'); g.addColorStop(1, '#ffe6f0');
      x.fillStyle = g; x.beginPath(); x.ellipse(0, -r * 0.55, r * 0.38, r * 0.52, 0, 0, 6.2832); x.fill();
    }
    x.fillStyle = '#ffd84a'; x.beginPath(); x.arc(0, 0, r * 0.2, 0, 6.2832); x.fill();
    x.restore();
  }
  function lampionMalen(x, cx, cy, r, f) {   // Papier-Lampion mit Licht, Rippen, dunklen Kappen und Quaste
    leuchten(x, cx, cy, r * 3.4, f[2], 0.42);
    var g = x.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r * 1.1); g.addColorStop(0, f[0]); g.addColorStop(1, f[1]);
    x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, r, r * 0.86, 0, 0, 6.2832); x.fill();
    x.strokeStyle = 'rgba(110,30,10,.3)'; x.lineWidth = Math.max(0.6, r * 0.07);
    x.beginPath(); x.ellipse(cx, cy, r * 0.52, r * 0.86, 0, 0, 6.2832); x.stroke();
    x.beginPath(); x.moveTo(cx, cy - r * 0.86); x.lineTo(cx, cy + r * 0.86); x.stroke();
    x.fillStyle = '#3a2412'; x.fillRect(cx - r * 0.42, cy - r * 0.98, r * 0.84, r * 0.2); x.fillRect(cx - r * 0.42, cy + r * 0.78, r * 0.84, r * 0.2);
    x.strokeStyle = f[1]; x.lineWidth = Math.max(0.8, r * 0.1);
    x.beginPath(); x.moveTo(cx, cy + r * 0.98); x.lineTo(cx, cy + r * 1.5); x.stroke();
  }
  function dekoMalen(x, W, H, d, rnd) {
    var u = Math.min(W, H * 0.55), i, k;
    x.save();
    if (d === 1) {   // Herbstlaub: ein Zweig oben rechts, Blätter in der Luft und ein Laubteppich unten
      var LF = [['#ffb030', '#e0601a'], ['#ef4a1e', '#9a1e12'], ['#ffd84a', '#d8921a'], ['#cf7a2c', '#7a3a12']];
      x.fillStyle = 'rgba(255,140,40,.06)'; x.fillRect(0, 0, W, H);
      x.strokeStyle = '#4a2a14'; x.lineWidth = u * 0.016; x.lineCap = 'round';
      x.beginPath(); x.moveTo(W + 4, H * 0.13); x.quadraticCurveTo(W - u * 0.22, H * 0.16, W - u * 0.42, H * 0.14); x.stroke();
      for (i = 0; i < 9; i++) { k = i / 8; blattMalen(x, W - u * (0.04 + 0.38 * k), H * (0.145 + 0.02 * Math.sin(k * 3)) + u * 0.03, u * (0.03 + rnd() * 0.012), 1.3 + rnd() * 0.9, LF[Math.floor(rnd() * 4)]); }
      for (i = 0; i < 18; i++) blattMalen(x, rnd() * W, H * (0.08 + rnd() * 0.62), u * (0.018 + rnd() * 0.014), rnd() * 6.28, LF[Math.floor(rnd() * 4)]);
      for (i = 0; i < 60; i++) blattMalen(x, rnd() * W, H * (0.88 + rnd() * 0.12), u * (0.022 + rnd() * 0.016), rnd() * 6.28, LF[Math.floor(rnd() * 4)]);
    } else if (d === 2) {   // Schnee: kühler Schimmer, Flocken in der Luft, Schneewehe unten
      x.fillStyle = 'rgba(205,228,255,.1)'; x.fillRect(0, 0, W, H);
      for (i = 0; i < 130; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.55 + rnd() * 0.4) + ')'; x.beginPath(); x.arc(rnd() * W, rnd() * H * 0.9, 1 + rnd() * u * 0.008, 0, 6.2832); x.fill(); }
      for (i = 0; i < 24; i++) flockeMalen(x, rnd() * W, H * (0.1 + rnd() * 0.72), u * (0.016 + rnd() * 0.018), 0.6 + rnd() * 0.3);
      var gs = x.createLinearGradient(0, H * 0.86, 0, H); gs.addColorStop(0, '#ffffff'); gs.addColorStop(1, '#cfe0f4');
      x.fillStyle = gs; x.beginPath(); x.moveTo(0, H);
      for (i = 0; i <= 10; i++) x.lineTo(W * i / 10, H * (0.9 + 0.025 * Math.sin(i * 1.9 + rnd() * 2)));
      x.lineTo(W, H); x.closePath(); x.fill();
    } else if (d === 3) {   // Kirschblüten: blühende Zweige oben, einzelne Blütenblätter in der Luft
      x.fillStyle = 'rgba(255,160,200,.06)'; x.fillRect(0, 0, W, H);
      [[-4, H * 0.17, u * 0.5, H * 0.13, 1], [W + 4, H * 0.135, W - u * 0.36, H * 0.17, -1]].forEach(function (z) {
        x.strokeStyle = '#4a2a1e'; x.lineWidth = u * 0.018; x.lineCap = 'round';
        x.beginPath(); x.moveTo(z[0], z[1]); x.quadraticCurveTo((z[0] + z[2]) / 2, z[3] + u * 0.06, z[2], z[3]); x.stroke();
        for (var b = 0; b < 8; b++) {
          var q = 0.15 + b * 0.11, bx = (1 - q) * (1 - q) * z[0] + 2 * (1 - q) * q * (z[0] + z[2]) / 2 + q * q * z[2], by = (1 - q) * (1 - q) * z[1] + 2 * (1 - q) * q * (z[3] + u * 0.06) + q * q * z[3];
          kirschBluete(x, bx + (rnd() - 0.5) * u * 0.04, by + (rnd() - 0.3) * u * 0.05, u * (0.028 + rnd() * 0.012), rnd() * 6.28);
        }
      });
      for (i = 0; i < 34; i++) {
        x.save(); x.translate(rnd() * W, H * (0.1 + rnd() * 0.85)); x.rotate(rnd() * 6.28);
        x.fillStyle = 'rgba(255,' + Math.round(170 + rnd() * 50) + ',' + Math.round(200 + rnd() * 30) + ',.85)';
        x.beginPath(); x.ellipse(0, 0, u * 0.012, u * 0.007, 0, 0, 6.2832); x.fill(); x.restore();
      }
      for (i = 0; i < 6; i++) kirschBluete(x, rnd() * W, H * (0.2 + rnd() * 0.6), u * 0.018, rnd() * 6.28);
    } else if (d === 4) {   // Lampions: zwei Lichterschnüre quer über den Himmel
      var LP = [['#ffe08a', '#e8501a', '255,170,60'], ['#ffd2e2', '#e0306a', '255,120,160'], ['#fff2a0', '#f0a020', '255,210,90'], ['#c8f0ff', '#2a8ad0', '120,200,255']];
      [[H * 0.116, H * 0.022, 0], [H * 0.12, H * 0.1, 1]].forEach(function (s) {
        var n = Math.max(4, Math.round(W / (u * 0.17))), y0 = s[0], sag = s[1];
        x.strokeStyle = 'rgba(40,25,15,.75)'; x.lineWidth = Math.max(1, u * 0.004);
        x.beginPath(); for (k = 0; k <= 40; k++) { var tq = k / 40, yy = y0 + sag * (1 - Math.pow(2 * tq - 1, 2)); if (k) x.lineTo(W * tq, yy); else x.moveTo(0, yy); } x.stroke();
        for (k = 0; k < n; k++) {
          var tl = (k + 0.5 + s[2] * 0.5) / (n + s[2] * 0.5), lx = W * tl, ly = y0 + sag * (1 - Math.pow(2 * tl - 1, 2)), r = u * (s[2] ? 0.03 + rnd() * 0.008 : 0.024 + rnd() * 0.005);
          x.beginPath(); x.moveTo(lx, ly); x.lineTo(lx, ly + r * 0.5); x.stroke();
          lampionMalen(x, lx, ly + r * 1.45, r, LP[(k + s[2] * 2) % LP.length]);
        }
      });
    } else if (d === 5) {   // Glühwürmchen: viele kleine warme Lichter
      x.fillStyle = 'rgba(30,60,20,.08)'; x.fillRect(0, 0, W, H);
      for (i = 0; i < 60; i++) {
        var gx = rnd() * W, gy = H * (0.1 + rnd() * 0.82), gr = u * (0.03 + rnd() * 0.03);
        leuchten(x, gx, gy, gr, '214,255,110', 0.7);
        x.fillStyle = 'rgba(250,255,210,.95)'; x.beginPath(); x.arc(gx, gy, Math.max(1, gr * 0.12), 0, 6.2832); x.fill();
      }
    }
    x.restore();
  }
  // 14.12. nachts: die Bilder der acht neuen Welten (ab Reise 5)
  KULISSE.dino = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i, k;
    x.fillStyle = verlauf(x, 0, H * 0.42, [0, '#ff9a5a', 0.5, '#ffc890', 1, '#fff0c0']); x.fillRect(0, 0, W, H);
    sonneMalen(x, W * 0.2, H * 0.2, u * 0.08, '255,160,80');
    var vx = W * 0.78, vy = H * 0.38;   // Vulkan mit Rauchfahne (steht still)
    x.fillStyle = verlauf(x, H * 0.15, vy, [0, '#7a4a3a', 1, '#4a2a22']);
    x.beginPath(); x.moveTo(vx - u * 0.42, vy); x.lineTo(vx - u * 0.07, H * 0.16); x.lineTo(vx + u * 0.07, H * 0.16); x.lineTo(vx + u * 0.42, vy); x.closePath(); x.fill();
    leuchten(x, vx, H * 0.16, u * 0.14, '255,120,40', 0.7);
    x.fillStyle = '#ff7a2a'; x.beginPath(); x.ellipse(vx, H * 0.162, u * 0.07, u * 0.014, 0, 0, 6.2832); x.fill();
    x.strokeStyle = 'rgba(255,110,40,.85)'; x.lineWidth = Math.max(2, u * 0.012); x.lineCap = 'round';
    x.beginPath(); x.moveTo(vx - u * 0.03, H * 0.165); x.quadraticCurveTo(vx - u * 0.08, H * 0.23, vx - u * 0.12, H * 0.28); x.moveTo(vx + u * 0.03, H * 0.165); x.quadraticCurveTo(vx + u * 0.06, H * 0.21, vx + u * 0.1, H * 0.25); x.stroke();
    for (i = 0; i < 5; i++) wolkeMalen(x, vx - u * 0.03 - i * u * 0.06, H * 0.14 - i * H * 0.02, u * (0.025 + i * 0.008), 'rgba(120,100,100,' + (0.7 - i * 0.1) + ')', 'rgba(60,40,40,.12)');
    x.strokeStyle = 'rgba(70,40,40,.8)'; x.lineWidth = 2;   // Flugsaurier in der Ferne
    for (i = 0; i < 3; i++) { var fx = W * (0.38 + i * 0.11), fy = H * (0.13 + i * 0.025), fs = u * (0.035 - i * 0.007); x.beginPath(); x.moveTo(fx - fs, fy - fs * 0.3); x.quadraticCurveTo(fx - fs * 0.4, fy - fs * 0.5, fx, fy); x.quadraticCurveTo(fx + fs * 0.4, fy - fs * 0.5, fx + fs, fy - fs * 0.3); x.stroke(); }
    bergeMalen(x, W, H * 0.41, H * 0.06, '#6a9a4a', '#3a6a2a', rnd, 0);
    boden(x, W, H * 0.41, H, '#8ab04a', '#3a5a1a');
    function langhals(cx, yB, h, f, bauch) { // freundlicher Langhals-Dino
      x.fillStyle = f;
      x.beginPath(); x.ellipse(cx, yB - h * 0.42, h * 0.42, h * 0.2, 0, 0, 6.2832); x.fill();
      x.beginPath(); x.moveTo(cx - h * 0.36, yB - h * 0.48); x.quadraticCurveTo(cx - h * 0.8, yB - h * 0.42, cx - h * 0.98, yB - h * 0.2); x.quadraticCurveTo(cx - h * 0.7, yB - h * 0.3, cx - h * 0.34, yB - h * 0.32); x.closePath(); x.fill();
      x.lineCap = 'round'; x.strokeStyle = f; x.lineWidth = h * 0.13;
      x.beginPath(); x.moveTo(cx + h * 0.26, yB - h * 0.5); x.quadraticCurveTo(cx + h * 0.42, yB - h * 0.95, cx + h * 0.5, yB - h * 1.12); x.stroke();
      x.beginPath(); x.ellipse(cx + h * 0.57, yB - h * 1.15, h * 0.12, h * 0.075, 0.2, 0, 6.2832); x.fill();
      x.lineWidth = h * 0.12; x.beginPath();
      [-0.28, -0.12, 0.14, 0.28].forEach(function (d) { x.moveTo(cx + d * h, yB - h * 0.36); x.lineTo(cx + d * h, yB - h * 0.02); }); x.stroke();
      x.fillStyle = bauch; x.beginPath(); x.ellipse(cx, yB - h * 0.33, h * 0.3, h * 0.07, 0, 0, 3.1416); x.fill();
      x.fillStyle = 'rgba(255,255,255,.18)'; for (var s = 0; s < 4; s++) { x.beginPath(); x.arc(cx - h * 0.18 + s * h * 0.12, yB - h * 0.53, h * 0.035, 0, 6.2832); x.fill(); }
      x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + h * 0.6, yB - h * 1.18, h * 0.03, 0, 6.2832); x.fill();
      x.fillStyle = '#1a1a1a'; x.beginPath(); x.arc(cx + h * 0.61, yB - h * 1.18, h * 0.017, 0, 6.2832); x.fill();
      x.strokeStyle = 'rgba(20,40,20,.6)'; x.lineWidth = Math.max(0.8, h * 0.012); x.beginPath(); x.arc(cx + h * 0.6, yB - h * 1.14, h * 0.05, 0.2, 1.3); x.stroke();
    }
    langhals(W * 0.44, H * 0.43, H * 0.13, '#5a8a6a', '#8ab89a');
    langhals(W * 0.16, H * 0.425, H * 0.07, '#6a9a7a', '#9ac8a8');
    for (i = 0; i < 4; i++) palmeMalen(x, W * (0.04 + i * 0.3 + rnd() * 0.05), H * (0.44 + rnd() * 0.02), H * (0.09 + rnd() * 0.04), '#2a5a2a', rnd() < 0.5 ? -0.3 : 0.3);
    function farn(cx, yB, h, f) {
      x.strokeStyle = f; x.lineWidth = 1.4; x.lineCap = 'round';
      for (var a = -2; a <= 2; a++) {
        var ex = cx + a * h * 0.32, ey = yB - h * (1 - Math.abs(a) * 0.22);
        x.beginPath(); x.moveTo(cx, yB); x.quadraticCurveTo(cx + a * h * 0.1, ey - h * 0.1, ex, ey); x.stroke();
        for (var q = 1; q < 7; q++) { var tq = q / 7, px = cx + (ex - cx) * tq, py = yB + (ey - yB) * tq; x.beginPath(); x.moveTo(px, py); x.lineTo(px - h * 0.08 * (1 - tq), py - h * 0.05); x.moveTo(px, py); x.lineTo(px + h * 0.08 * (1 - tq), py - h * 0.05); x.stroke(); }
      }
    }
    for (i = 0; i < 7; i++) farn(W * (0.05 + i * 0.15 + rnd() * 0.04), H * (0.56 + rnd() * 0.1), H * (0.05 + rnd() * 0.03), i % 2 ? '#3a7a2a' : '#4a8a3a');
    var nx = W * 0.72, ny = H * 0.6, nr = u * 0.09;   // Nest mit gepunkteten Eiern
    x.fillStyle = '#a8783a'; x.beginPath(); x.ellipse(nx, ny, nr, nr * 0.32, 0, 0, 6.2832); x.fill();
    [[-0.42, '#f4ead0'], [0, '#e8f4d8'], [0.42, '#f8e0d0']].forEach(function (e) {
      var ex = nx + e[0] * nr, ey = ny - nr * 0.3, g = x.createRadialGradient(ex - nr * 0.08, ey - nr * 0.15, nr * 0.02, ex, ey, nr * 0.35); g.addColorStop(0, '#fff'); g.addColorStop(1, e[1]);
      x.fillStyle = g; x.beginPath(); x.ellipse(ex, ey, nr * 0.22, nr * 0.3, 0, 0, 6.2832); x.fill();
      x.fillStyle = 'rgba(90,140,90,.55)'; for (var s = 0; s < 4; s++) { x.beginPath(); x.arc(ex + (rnd() - 0.5) * nr * 0.22, ey + (rnd() - 0.5) * nr * 0.32, nr * 0.035, 0, 6.2832); x.fill(); }
    });
    x.fillStyle = '#9a6a2a'; x.beginPath(); x.ellipse(nx, ny + nr * 0.02, nr * 1.04, nr * 0.2, 0, 0, 3.1416); x.fill();
    x.strokeStyle = 'rgba(70,45,15,.7)'; x.lineWidth = 1.1; for (k = 0; k < 8; k++) { var nk = nx - nr + rnd() * nr * 2; x.beginPath(); x.moveTo(nk, ny + nr * 0.02); x.lineTo(nk + nr * 0.25, ny + nr * 0.16); x.stroke(); }
  };
  KULISSE.ballon = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i;
    x.fillStyle = verlauf(x, 0, H * 0.42, [0, '#4aa8f0', 0.6, '#a8dcff', 1, '#fff2dc']); x.fillRect(0, 0, W, H);
    sonneMalen(x, W * 0.86, H * 0.1, u * 0.05);
    wolkeMalen(x, W * 0.1, H * 0.13, u * 0.035); wolkeMalen(x, W * 0.62, H * 0.07, u * 0.03); wolkeMalen(x, W * 0.92, H * 0.27, u * 0.025);
    [['#a8d878', '#78b050', 0.34], ['#8ac860', '#58983c', 0.38], ['#6ab448', '#2a6a20', 0.42]].forEach(function (f, j) {
      x.fillStyle = verlauf(x, H * (f[2] - 0.05), H * (f[2] + 0.08), [0, f[0], 1, f[1]]);
      x.beginPath(); x.moveTo(0, H); x.lineTo(0, H * f[2]);
      for (var px = 0; px <= W + 30; px += 15) x.lineTo(px, H * f[2] - Math.sin(px / W * (3 + j) + j * 2) * H * 0.022 - H * 0.008);
      x.lineTo(W, H); x.closePath(); x.fill();
      if (j === 0) { hausMalen(x, W * 0.3, H * 0.33, u * 0.06, H * 0.025, '#f6ecd8', '#c8503a', '', rnd); turmMalen(x, W * 0.345, H * 0.335, u * 0.028, H * 0.045, '#f6ecd8', '#5a7a9a', ''); }
    });
    boden(x, W, H * 0.45, H, '#5aa840', '#2a5a1a');
    for (i = 0; i < 5; i++) laubbaumMalen(x, W * (0.06 + i * 0.22 + rnd() * 0.05), H * (0.45 + rnd() * 0.01), H * (0.07 + rnd() * 0.03), '#5a3a1a', i % 2 ? '#3a8a2a' : '#4a9a30', rnd);
    function ballon(cx, cy, r, f) { // Heißluftballon mit Streifen, Korb und Seilen
      x.save();
      x.shadowColor = 'rgba(40,60,100,.25)'; x.shadowBlur = r * 0.3; x.shadowOffsetY = r * 0.1;
      x.beginPath(); x.moveTo(cx, cy + r * 1.22); x.bezierCurveTo(cx - r * 0.45, cy + r * 0.95, cx - r * 1.05, cy + r * 0.35, cx - r, cy - r * 0.1);
      x.arc(cx, cy - r * 0.1, r, Math.PI, 0); x.bezierCurveTo(cx + r * 1.05, cy + r * 0.35, cx + r * 0.45, cy + r * 0.95, cx, cy + r * 1.22); x.closePath();
      x.fillStyle = f[0]; x.fill(); x.restore();
      x.save(); x.clip();
      for (var k = -3; k <= 3; k++) if (k % 2) { x.fillStyle = f[1]; x.beginPath(); x.ellipse(cx + k * r * 0.29, cy, r * 0.13, r * 1.4, 0, 0, 6.2832); x.fill(); }
      var g = x.createRadialGradient(cx - r * 0.4, cy - r * 0.5, r * 0.1, cx, cy, r * 1.3); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,40,.3)');
      x.fillStyle = g; x.fillRect(cx - r * 1.2, cy - r * 1.2, r * 2.4, r * 2.6);
      x.restore();
      x.strokeStyle = 'rgba(80,50,30,.8)'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx - r * 0.18, cy + r * 1.16); x.lineTo(cx - r * 0.15, cy + r * 1.46); x.moveTo(cx + r * 0.18, cy + r * 1.16); x.lineTo(cx + r * 0.15, cy + r * 1.46); x.stroke();
      x.fillStyle = '#8a5a2a'; x.fillRect(cx - r * 0.18, cy + r * 1.45, r * 0.36, r * 0.24);
      x.fillStyle = 'rgba(255,230,180,.4)'; x.fillRect(cx - r * 0.18, cy + r * 1.49, r * 0.36, r * 0.04);
    }
    [[0.2, 0.17, 0.065, ['#e8402a', '#ffd23a']], [0.56, 0.15, 0.08, ['#2a7ae0', '#ffffff']], [0.84, 0.2, 0.055, ['#3ab85a', '#ffe08a']],
      [0.4, 0.26, 0.038, ['#c84ad8', '#ffb8f0']], [0.7, 0.3, 0.03, ['#ff8a2a', '#ffffff']], [0.07, 0.3, 0.028, ['#ffd23a', '#e8402a']]].forEach(function (b) { ballon(W * b[0], H * b[1], u * b[2], b[3]); });
    punkteMalen(x, W, H * 0.5, H, 22, rnd, 'blueten');
  };
  KULISSE.stadt = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i;
    x.fillStyle = verlauf(x, 0, H * 0.42, [0, '#0a0e2a', 0.55, '#2a2258', 0.85, '#8a4a7a', 1, '#e89070']); x.fillRect(0, 0, W, H);
    sterneMalen(x, W, H * 0.25, 60, rnd);
    mondMalen(x, W * 0.84, H * 0.13, u * 0.035);
    [[0.22, 0.15, '255,120,200'], [0.56, 0.12, '120,220,255'], [0.38, 0.22, '255,214,90']].forEach(function (f, j) {   // stille Feuerwerke
      var fx = W * f[0], fy = H * f[1], fr = u * (0.07 - j * 0.015);
      leuchten(x, fx, fy, fr * 1.6, f[2], 0.35);
      x.strokeStyle = 'rgba(' + f[2] + ',.9)'; x.lineWidth = 1.5; x.lineCap = 'round';
      for (var k = 0; k < 16; k++) { var a = k * 0.3927; x.beginPath(); x.moveTo(fx + Math.cos(a) * fr * 0.35, fy + Math.sin(a) * fr * 0.35); x.lineTo(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr, 1.4, 0, 6.2832); x.fill(); }
    });
    function haeuser(yB, hMin, hMax, farbe, licht, dichte) {
      for (var px = -10; px < W + 10;) {
        var b = u * (0.06 + rnd() * 0.07), h = H * (hMin + rnd() * (hMax - hMin));
        x.fillStyle = farbe; x.fillRect(px, yB - h, b, h);
        if (rnd() < 0.25) x.fillRect(px + b * 0.4, yB - h - H * 0.02, b * 0.12, H * 0.02);
        for (var fy = yB - h + 4; fy < yB - 4; fy += 7) for (var fx = px + 3; fx < px + b - 4; fx += 6) if (rnd() < dichte) { x.fillStyle = 'rgba(' + licht + ',' + (0.55 + rnd() * 0.4) + ')'; x.fillRect(fx, fy, 3, 4); }
        px += b + 1;
      }
    }
    haeuser(H * 0.4, 0.08, 0.19, '#2a2a5a', '255,220,140', 0.25);
    var tx = W * 0.7;   // Fernsehturm mit rotem Licht
    x.fillStyle = '#34346a'; x.beginPath(); x.moveTo(tx - u * 0.025, H * 0.4); x.lineTo(tx - u * 0.008, H * 0.13); x.lineTo(tx + u * 0.008, H * 0.13); x.lineTo(tx + u * 0.025, H * 0.4); x.closePath(); x.fill();
    x.beginPath(); x.arc(tx, H * 0.17, u * 0.035, 0, 6.2832); x.fill();
    x.fillStyle = 'rgba(255,220,140,.85)'; for (i = 0; i < 6; i++) x.fillRect(tx - u * 0.03 + i * u * 0.011, H * 0.168, u * 0.006, u * 0.008);
    x.strokeStyle = '#34346a'; x.lineWidth = 2; x.beginPath(); x.moveTo(tx, H * 0.13); x.lineTo(tx, H * 0.095); x.stroke();
    leuchten(x, tx, H * 0.095, u * 0.03, '255,60,60', 0.9);
    haeuser(H * 0.42, 0.05, 0.13, '#181838', '255,200,110', 0.35);
    wasserMalen(x, W, H * 0.42, H, '#1a2050', '#06081a', rnd, 0.3);   // Fluss mit Spiegellichtern
    for (i = 0; i < 40; i++) { x.fillStyle = ['rgba(255,214,120,', 'rgba(255,120,200,', 'rgba(120,220,255,'][i % 3] + (0.2 + rnd() * 0.3) + ')'; x.fillRect(rnd() * W, H * (0.44 + rnd() * 0.2), 6 + rnd() * 14, 2); }
    x.fillStyle = '#2a2a48';   // Steinbrücke mit Bögen
    x.fillRect(0, H * 0.465, W, H * 0.012);
    for (i = 0; i < 5; i++) {
      var p0 = W * (i * 0.25) - W * 0.02, p1 = p0 + W * 0.25;
      x.beginPath(); x.moveTo(p0, H * 0.477); x.lineTo(p1, H * 0.477); x.lineTo(p1, H * 0.53); x.quadraticCurveTo((p0 + p1) / 2, H * 0.47, p0 + W * 0.04, H * 0.53); x.lineTo(p0, H * 0.53); x.closePath(); x.fill();
    }
    lichterketteMalen(x, -10, H * 0.45, W * 0.5, H * 0.45, H * 0.012, ['255,214,120', '255,240,200'], rnd);
    lichterketteMalen(x, W * 0.5, H * 0.45, W + 10, H * 0.45, H * 0.012, ['255,214,120', '255,240,200'], rnd);
  };
  KULISSE.western = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i;
    x.fillStyle = verlauf(x, 0, H * 0.42, [0, '#3a8ad8', 0.6, '#ffc88a', 1, '#ffe8b8']); x.fillRect(0, 0, W, H);
    sonneMalen(x, W * 0.3, H * 0.22, u * 0.07, '255,190,100');
    function tafelberg(x0, x1, yB, h, f1, f2) {
      x.fillStyle = verlauf(x, yB - h, yB, [0, f1, 1, f2]);
      x.beginPath(); x.moveTo(x0, yB); x.lineTo(x0 + (x1 - x0) * 0.12, yB - h * 0.85); x.lineTo(x0 + (x1 - x0) * 0.18, yB - h); x.lineTo(x1 - (x1 - x0) * 0.2, yB - h); x.lineTo(x1 - (x1 - x0) * 0.1, yB - h * 0.8); x.lineTo(x1, yB); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(120,40,20,.35)'; x.lineWidth = 1.5;
      for (var s = 1; s < 4; s++) { var sy = yB - h + h * s * 0.22; x.beginPath(); x.moveTo(x0 + (x1 - x0) * 0.13, sy); x.lineTo(x1 - (x1 - x0) * 0.12, sy + (rnd() - 0.5) * 3); x.stroke(); }
    }
    tafelberg(W * 0.45, W * 1.05, H * 0.4, H * 0.21, '#d8704a', '#a84a2a');
    tafelberg(-W * 0.1, W * 0.35, H * 0.4, H * 0.13, '#e0865a', '#b0583a');
    tafelberg(W * 0.3, W * 0.52, H * 0.4, H * 0.08, '#c8603a', '#984020');
    boden(x, W, H * 0.4, H, '#e8b070', '#a8683a');
    for (i = 0; i < 4; i++) { // Holzhäuser mit hoher Schaufront
      var hx = W * (0.1 + i * 0.22), hb = u * 0.15, hh = H * (0.055 + rnd() * 0.025), yB = H * 0.455, f = ['#a86a3a', '#c8884a', '#8a5a32', '#b8784a'][i];
      x.fillStyle = f; x.fillRect(hx - hb / 2, yB - hh, hb, hh);
      x.fillRect(hx - hb * 0.42, yB - hh - H * 0.022, hb * 0.84, H * 0.022);
      x.fillStyle = 'rgba(60,30,10,.3)'; for (var bl = 1; bl < 6; bl++) x.fillRect(hx - hb / 2, yB - hh - H * 0.022 + bl * (hh + H * 0.022) / 6, hb, 1);
      x.fillStyle = '#f0dcb0'; x.fillRect(hx - hb * 0.3, yB - hh - H * 0.017, hb * 0.6, H * 0.011);
      x.fillStyle = '#d8a030'; for (var st = 0; st < 3; st++) { x.beginPath(); x.arc(hx - hb * 0.18 + st * hb * 0.18, yB - hh - H * 0.0115, Math.max(1.2, H * 0.003), 0, 6.2832); x.fill(); }
      x.fillStyle = '#3a2010'; x.fillRect(hx - hb * 0.1, yB - hh * 0.6, hb * 0.2, hh * 0.6);
      x.fillStyle = 'rgba(255,220,140,.85)'; x.fillRect(hx - hb * 0.38, yB - hh * 0.75, hb * 0.18, hh * 0.3); x.fillRect(hx + hb * 0.2, yB - hh * 0.75, hb * 0.18, hh * 0.3);
      x.fillStyle = '#6a3a1a'; x.fillRect(hx - hb * 0.55, yB - hh * 0.98, hb * 1.1, 2);
    }
    var wx = W * 0.94, wy = H * 0.44;   // Wasserturm
    x.strokeStyle = '#6a3a1a'; x.lineWidth = 2; x.beginPath(); x.moveTo(wx - u * 0.04, wy); x.lineTo(wx - u * 0.03, wy - H * 0.06); x.moveTo(wx + u * 0.04, wy); x.lineTo(wx + u * 0.03, wy - H * 0.06); x.stroke();
    x.fillStyle = '#9a6a3a'; x.fillRect(wx - u * 0.045, wy - H * 0.1, u * 0.09, H * 0.045);
    x.fillStyle = '#6a3a1a'; x.beginPath(); x.moveTo(wx - u * 0.05, wy - H * 0.1); x.lineTo(wx, wy - H * 0.12); x.lineTo(wx + u * 0.05, wy - H * 0.1); x.closePath(); x.fill();
    function kaktus(cx, yB, h) {
      x.strokeStyle = '#3a8a3a'; x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = h * 0.18;
      x.beginPath(); x.moveTo(cx, yB); x.lineTo(cx, yB - h); x.stroke();
      x.lineWidth = h * 0.12;
      x.beginPath(); x.moveTo(cx, yB - h * 0.45); x.lineTo(cx - h * 0.25, yB - h * 0.45); x.lineTo(cx - h * 0.25, yB - h * 0.72); x.moveTo(cx, yB - h * 0.6); x.lineTo(cx + h * 0.22, yB - h * 0.6); x.lineTo(cx + h * 0.22, yB - h * 0.85); x.stroke();
      x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = h * 0.03; x.beginPath(); x.moveTo(cx - h * 0.03, yB - h * 0.05); x.lineTo(cx - h * 0.03, yB - h * 0.95); x.stroke();
      x.fillStyle = '#ff6a8a'; x.beginPath(); x.arc(cx, yB - h, h * 0.07, 0, 6.2832); x.fill();
    }
    for (i = 0; i < 5; i++) kaktus(W * (0.05 + i * 0.22 + rnd() * 0.05), H * (0.56 + rnd() * 0.12), H * (0.06 + rnd() * 0.04));
    for (i = 0; i < 14; i++) { var gx = rnd() * W, gy = H * (0.48 + rnd() * 0.45); leuchten(x, gx, gy, 6, '255,220,90', 0.7); x.fillStyle = '#ffe48a'; x.beginPath(); x.arc(gx, gy, 1.5, 0, 6.2832); x.fill(); }   // Goldfunkeln
    x.strokeStyle = 'rgba(140,90,40,.8)'; x.lineWidth = 1;   // Steppenläufer
    for (i = 0; i < 2; i++) { var sx = W * (0.32 + i * 0.36), sy = H * 0.5, sr = u * 0.025; for (var k = 0; k < 9; k++) { x.beginPath(); x.arc(sx + (rnd() - 0.5) * sr * 0.6, sy + (rnd() - 0.5) * sr * 0.6, sr * (0.5 + rnd() * 0.5), rnd() * 6, rnd() * 6 + 2.5); x.stroke(); } }
  };
  KULISSE.tempel = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i;
    x.fillStyle = verlauf(x, 0, H * 0.32, [0, '#3a9ae8', 1, '#d8f0ff']); x.fillRect(0, 0, W, H);
    sonneMalen(x, W * 0.15, H * 0.12, u * 0.05);
    wolkeMalen(x, W * 0.72, H * 0.12, u * 0.03);
    wasserMalen(x, W, H * 0.32, H, '#2a8ad0', '#0a4a8a', rnd, 0.5);
    var sbx = W * 0.84, sby = H * 0.35;   // Segelboot
    x.fillStyle = '#8a4a2a'; x.beginPath(); x.moveTo(sbx - u * 0.05, sby); x.lineTo(sbx + u * 0.05, sby); x.lineTo(sbx + u * 0.035, sby + u * 0.015); x.lineTo(sbx - u * 0.035, sby + u * 0.015); x.closePath(); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(sbx, sby - u * 0.08); x.lineTo(sbx + u * 0.04, sby - u * 0.005); x.lineTo(sbx, sby - u * 0.005); x.closePath(); x.fill();
    x.fillStyle = '#f8e0c0'; x.beginPath(); x.moveTo(sbx - u * 0.004, sby - u * 0.07); x.lineTo(sbx - u * 0.035, sby - u * 0.005); x.lineTo(sbx - u * 0.004, sby - u * 0.005); x.closePath(); x.fill();
    x.fillStyle = verlauf(x, H * 0.3, H * 0.5, [0, '#efe4c8', 1, '#b8a888']);   // heller Felsenhügel
    x.beginPath(); x.moveTo(-10, H); x.lineTo(-10, H * 0.41); x.quadraticCurveTo(W * 0.2, H * 0.34, W * 0.45, H * 0.36); x.quadraticCurveTo(W * 0.62, H * 0.38, W * 0.72, H * 0.44); x.lineTo(W + 10, H * 0.47); x.lineTo(W + 10, H); x.closePath(); x.fill();
    boden(x, W, H * 0.48, H, '#c8b890', '#8a7a58');
    var tx = W * 0.36, ty = H * 0.36, tb = u * 0.44, th = H * 0.085, n = 6;   // Tempel
    x.fillStyle = 'rgba(80,60,30,.2)'; x.beginPath(); x.ellipse(tx, ty + H * 0.02, tb * 0.7, H * 0.01, 0, 0, 6.2832); x.fill();
    x.fillStyle = '#f4efe4'; x.fillRect(tx - tb * 0.55, ty, tb * 1.1, H * 0.008); x.fillStyle = '#e4dccc'; x.fillRect(tx - tb * 0.6, ty + H * 0.008, tb * 1.2, H * 0.008);
    for (i = 0; i < n; i++) {
      var cx = tx - tb * 0.45 + i * tb * 0.9 / (n - 1), cb = tb * 0.075;
      var g = x.createLinearGradient(cx - cb / 2, 0, cx + cb / 2, 0); g.addColorStop(0, '#d0c8b8'); g.addColorStop(0.4, '#ffffff'); g.addColorStop(1, '#b0a898');
      x.fillStyle = g; x.fillRect(cx - cb / 2, ty - th, cb, th);
      x.strokeStyle = 'rgba(150,140,120,.45)'; x.lineWidth = 0.8; for (var r = 1; r < 3; r++) { x.beginPath(); x.moveTo(cx - cb / 2 + r * cb / 3, ty - th); x.lineTo(cx - cb / 2 + r * cb / 3, ty); x.stroke(); }
      x.fillStyle = '#ece6d8'; x.fillRect(cx - cb * 0.7, ty - th - H * 0.006, cb * 1.4, H * 0.006);
    }
    x.fillStyle = '#f4efe4'; x.fillRect(tx - tb * 0.55, ty - th - H * 0.02, tb * 1.1, H * 0.014);
    x.fillStyle = 'rgba(200,160,70,.7)'; x.fillRect(tx - tb * 0.55, ty - th - H * 0.013, tb * 1.1, H * 0.003);
    var gg = x.createLinearGradient(0, ty - th - H * 0.065, 0, ty - th - H * 0.02); gg.addColorStop(0, '#ffffff'); gg.addColorStop(1, '#d8d0c0');
    x.fillStyle = gg; x.beginPath(); x.moveTo(tx - tb * 0.58, ty - th - H * 0.02); x.lineTo(tx, ty - th - H * 0.065); x.lineTo(tx + tb * 0.58, ty - th - H * 0.02); x.closePath(); x.fill();
    x.fillStyle = '#d8b040'; x.beginPath(); x.arc(tx, ty - th - H * 0.036, Math.max(2, H * 0.007), 0, 6.2832); x.fill();
    for (i = 0; i < 4; i++) laubbaumMalen(x, W * (0.7 + i * 0.09), H * (0.47 + rnd() * 0.02), H * (0.07 + rnd() * 0.03), '#6a5a3a', i % 2 ? '#8aa070' : '#7a9a68', rnd);   // Olivenbäume
    x.fillStyle = '#2a4a2a'; [[0.05, 0.1], [0.11, 0.08], [0.64, 0.09]].forEach(function (z) { x.beginPath(); x.ellipse(W * z[0], H * (0.42 - z[1] / 2), u * 0.022, H * z[1] / 2, 0, 0, 6.2832); x.fill(); });   // Zypressen
    for (i = 0; i < 3; i++) { // Amphoren
      var ax = W * (0.1 + i * 0.08), ay = H * 0.56, ar = u * 0.03;
      x.fillStyle = '#c8683a'; x.beginPath(); x.ellipse(ax, ay, ar, ar * 1.3, 0, 0, 6.2832); x.fill(); x.fillRect(ax - ar * 0.3, ay - ar * 1.8, ar * 0.6, ar * 0.6);
      x.fillStyle = '#2a1a10'; x.fillRect(ax - ar * 0.7, ay - ar * 0.2, ar * 1.4, ar * 0.25);
      x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.ellipse(ax - ar * 0.4, ay - ar * 0.3, ar * 0.15, ar * 0.5, 0, 0, 6.2832); x.fill();
    }
  };
  KULISSE.baumhaus = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i;
    x.fillStyle = verlauf(x, 0, H, [0, '#ffcf8a', 0.35, '#8ab868', 0.7, '#3a6a3a', 1, '#1a3a1a']); x.fillRect(0, 0, W, H);
    sonneMalen(x, W * 0.5, H * 0.14, u * 0.06, '255,210,120');
    for (i = 0; i < 9; i++) { x.fillStyle = 'rgba(70,90,60,.35)'; x.fillRect(W * (i / 8) - 6 + rnd() * 10, 0, 8 + rnd() * 8, H * 0.6); }   // ferne Stämme im Dunst
    var baeume = [W * 0.12, W * 0.55, W * 0.9];
    baeume.forEach(function (bx, j) {
      var bb = u * (0.11 - j * 0.01), g = x.createLinearGradient(bx - bb / 2, 0, bx + bb / 2, 0);
      g.addColorStop(0, '#3a2210'); g.addColorStop(0.4, '#7a4a24'); g.addColorStop(1, '#2a1608');
      x.fillStyle = g; x.fillRect(bx - bb / 2, 0, bb, H * 0.62);
      x.strokeStyle = 'rgba(30,15,5,.4)'; x.lineWidth = 1; for (var r = 0; r < 6; r++) { var rx = bx - bb / 2 + rnd() * bb; x.beginPath(); x.moveTo(rx, rnd() * H * 0.2); x.lineTo(rx + (rnd() - 0.5) * 4, H * (0.3 + rnd() * 0.3)); x.stroke(); }
    });
    for (i = 0; i < 26; i++) { x.fillStyle = ['#2a5a2a', '#3a7a32', '#4a8a3a'][i % 3]; x.beginPath(); x.arc(rnd() * W, rnd() * H * 0.08, u * (0.06 + rnd() * 0.05), 0, 6.2832); x.fill(); }   // Blätterdach
    function huette(cx, yB, b, h, wand, dach) {
      x.fillStyle = '#5a3418'; x.fillRect(cx - b * 0.75, yB, b * 1.5, h * 0.14);
      x.strokeStyle = '#5a3418'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - b * 0.7, yB + h * 0.14); x.lineTo(cx - b * 0.2, yB + h * 0.55); x.moveTo(cx + b * 0.7, yB + h * 0.14); x.lineTo(cx + b * 0.2, yB + h * 0.55); x.stroke();
      x.fillStyle = wand; x.fillRect(cx - b / 2, yB - h, b, h);
      x.fillStyle = 'rgba(40,20,5,.3)'; for (var l = 1; l < 5; l++) x.fillRect(cx - b / 2, yB - h + l * h / 5, b, 1);
      x.fillStyle = dach; x.beginPath(); x.moveTo(cx - b * 0.68, yB - h); x.lineTo(cx, yB - h - b * 0.55); x.lineTo(cx + b * 0.68, yB - h); x.closePath(); x.fill();
      leuchten(x, cx, yB - h * 0.5, b * 0.6, '255,200,100', 0.5);
      x.fillStyle = '#ffd88a'; x.beginPath(); x.arc(cx, yB - h * 0.5, b * 0.14, 0, 6.2832); x.fill();
      x.strokeStyle = '#5a3418'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx - b * 0.14, yB - h * 0.5); x.lineTo(cx + b * 0.14, yB - h * 0.5); x.moveTo(cx, yB - h * 0.64); x.lineTo(cx, yB - h * 0.36); x.stroke();
      x.strokeStyle = '#8a6a3a'; x.lineWidth = 1; for (var z = 0; z < 7; z++) { var zx = cx - b * 0.72 + z * b * 0.24; x.beginPath(); x.moveTo(zx, yB); x.lineTo(zx, yB - h * 0.22); x.stroke(); }
      x.beginPath(); x.moveTo(cx - b * 0.75, yB - h * 0.2); x.lineTo(cx + b * 0.75, yB - h * 0.2); x.stroke();
    }
    huette(baeume[0], H * 0.245, u * 0.16, H * 0.06, '#c8884a', '#a83a2a');
    huette(baeume[1], H * 0.175, u * 0.14, H * 0.055, '#d89a5a', '#3a7a9a');
    huette(baeume[2], H * 0.305, u * 0.13, H * 0.05, '#b8784a', '#7a4aa8');
    function bruecke(x0, y0, x1, y1) { // Hängebrücke aus Seil und Brettern
      var d = H * 0.03;
      x.strokeStyle = '#c8a870'; x.lineWidth = 1.5;
      x.beginPath(); x.moveTo(x0, y0 - H * 0.02); x.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + d - H * 0.02, x1, y1 - H * 0.02); x.stroke();
      for (var k = 0; k <= 16; k++) {
        var tk = k / 16, bx = x0 + (x1 - x0) * tk, by = (1 - tk) * (1 - tk) * y0 + 2 * (1 - tk) * tk * ((y0 + y1) / 2 + d) + tk * tk * y1;
        x.fillStyle = k % 2 ? '#8a5a2a' : '#a8703a'; x.fillRect(bx - 3, by - 1.5, 6, 3);
        x.strokeStyle = 'rgba(200,170,110,.8)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx, by - H * 0.02); x.stroke();
      }
    }
    bruecke(baeume[0] + u * 0.12, H * 0.25, baeume[1] - u * 0.1, H * 0.18);
    bruecke(baeume[1] + u * 0.1, H * 0.18, baeume[2] - u * 0.1, H * 0.31);
    lichterketteMalen(x, baeume[0], H * 0.33, baeume[1], H * 0.31, H * 0.03, ['255,214,120', '255,150,90', '200,255,150'], rnd);
    var lx = baeume[1] + u * 0.08;   // Strickleiter
    x.strokeStyle = '#c8a870'; x.lineWidth = 1.5;
    x.beginPath(); x.moveTo(lx, H * 0.19); x.lineTo(lx, H * 0.5); x.moveTo(lx + 10, H * 0.19); x.lineTo(lx + 10, H * 0.5); x.stroke();
    for (i = 0; i < 12; i++) { x.beginPath(); x.moveTo(lx, H * (0.21 + i * 0.025)); x.lineTo(lx + 10, H * (0.21 + i * 0.025)); x.stroke(); }
    boden(x, W, H * 0.58, H, '#3a6a2a', '#14280c');
    for (i = 0; i < 8; i++) { // Fliegenpilze
      var mx = rnd() * W, my = H * (0.62 + rnd() * 0.3), mr = u * (0.012 + rnd() * 0.01);
      x.fillStyle = '#f4ead8'; x.fillRect(mx - mr * 0.3, my - mr, mr * 0.6, mr);
      x.fillStyle = '#d8302a'; x.beginPath(); x.arc(mx, my - mr, mr, Math.PI, 0); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(mx - mr * 0.3, my - mr * 1.4, mr * 0.18, 0, 6.2832); x.fill(); x.beginPath(); x.arc(mx + mr * 0.35, my - mr * 1.3, mr * 0.14, 0, 6.2832); x.fill();
    }
    for (i = 0; i < 25; i++) { var gx = rnd() * W, gy = H * (0.1 + rnd() * 0.5); leuchten(x, gx, gy, 6, '220,255,140', 0.5); }
  };
  KULISSE.wasserfall = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i;
    x.fillStyle = verlauf(x, 0, H * 0.4, [0, '#5ab8f8', 1, '#e0fbff']); x.fillRect(0, 0, W, H);
    sonneMalen(x, W * 0.86, H * 0.1, u * 0.05);
    wolkeMalen(x, W * 0.2, H * 0.1, u * 0.03);
    bergeMalen(x, W, H * 0.24, H * 0.08, '#9ab8d0', '#7a98b0', rnd, 1, true);
    var fx = W * 0.5, fb = u * 0.2, fy0 = H * 0.13, fy1 = H * 0.42;
    function wand(dir) { // Felswände links und rechts
      var g = x.createLinearGradient(0, H * 0.1, 0, H * 0.5); g.addColorStop(0, '#7a8a7a'); g.addColorStop(1, '#4a5a4a');
      var xa = dir < 0 ? -10 : W + 10, xb = fx + dir * fb * 0.55, s;
      x.fillStyle = g; x.beginPath(); x.moveTo(xa, H * 0.5); x.lineTo(xa, H * 0.12);
      for (s = 0; s <= 6; s++) { var ts = s / 6; x.lineTo(xa + (xb - xa) * ts, H * (0.12 + 0.01 * Math.sin(s * 2.1)) + (s === 6 ? 0 : (rnd() - 0.5) * H * 0.02)); }
      x.lineTo(xb, H * 0.5); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(40,50,40,.3)'; x.lineWidth = 1.2;
      for (s = 0; s < 8; s++) { var sx = xa + (xb - xa) * rnd(), sy = H * (0.15 + rnd() * 0.3); x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + dir * u * 0.05, sy + H * 0.01); x.stroke(); }
      x.fillStyle = '#4a9a3a'; for (s = 0; s < 7; s++) { x.beginPath(); x.arc(xa + (xb - xa) * (s / 6), H * 0.12, u * (0.025 + rnd() * 0.02), 0, 6.2832); x.fill(); }
    }
    wand(-1); wand(1);
    var gw = x.createLinearGradient(fx - fb / 2, 0, fx + fb / 2, 0); gw.addColorStop(0, '#a8e0f8'); gw.addColorStop(0.5, '#ffffff'); gw.addColorStop(1, '#88c8e8');
    x.fillStyle = gw; x.fillRect(fx - fb * 0.55, fy0, fb * 1.1, fy1 - fy0);
    x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 1.5;
    for (i = 0; i < 18; i++) { var sx2 = fx - fb * 0.5 + rnd() * fb, sy2 = fy0 + rnd() * (fy1 - fy0) * 0.7; x.beginPath(); x.moveTo(sx2, sy2); x.lineTo(sx2, sy2 + H * (0.04 + rnd() * 0.06)); x.stroke(); }
    x.strokeStyle = 'rgba(70,140,190,.35)'; for (i = 0; i < 10; i++) { var tx2 = fx - fb * 0.5 + rnd() * fb; x.beginPath(); x.moveTo(tx2, fy0); x.lineTo(tx2, fy1); x.stroke(); }
    wasserMalen(x, W, H * 0.42, H, '#4ab0d8', '#1a5a8a', rnd, 0.5);
    for (i = 0; i < 8; i++) wolkeMalen(x, fx + (rnd() - 0.5) * fb * 1.6, fy1 + (rnd() - 0.3) * H * 0.02, u * (0.03 + rnd() * 0.02), 'rgba(255,255,255,.55)', 'rgba(255,255,255,0)');
    leuchten(x, fx, fy1, u * 0.3, '255,255,255', 0.5);
    x.save(); x.globalAlpha = 0.5; x.lineWidth = u * 0.016;   // Regenbogen über dem Sprühnebel
    ['#ff4a4a', '#ff9a2a', '#ffe02a', '#4ad04a', '#3a9aff', '#8a4ae8'].forEach(function (c, k) { x.strokeStyle = c; x.beginPath(); x.arc(fx, fy1 + H * 0.02, u * (0.34 - k * 0.016), Math.PI * 1.05, Math.PI * 1.95); x.stroke(); });
    x.restore();
    for (i = 0; i < 6; i++) { // Steine mit Moos
      var stx = rnd() * W, sty = H * (0.48 + rnd() * 0.4), sr = u * (0.03 + rnd() * 0.03);
      var gs = x.createRadialGradient(stx - sr * 0.3, sty - sr * 0.3, sr * 0.1, stx, sty, sr); gs.addColorStop(0, '#b8c0b8'); gs.addColorStop(1, '#5a6a6a');
      x.fillStyle = gs; x.beginPath(); x.ellipse(stx, sty, sr, sr * 0.6, 0, 0, 6.2832); x.fill();
      x.fillStyle = 'rgba(80,160,60,.8)'; x.beginPath(); x.ellipse(stx, sty - sr * 0.45, sr * 0.6, sr * 0.15, 0, 0, 6.2832); x.fill();
    }
    for (i = 0; i < 4; i++) laubbaumMalen(x, i < 2 ? W * (0.04 + i * 0.1) : W * (0.86 + (i - 2) * 0.1), H * 0.44, H * (0.1 + rnd() * 0.03), '#5a3a1a', '#3a8a3a', rnd);
    punkteMalen(x, W, H * 0.45, H * 0.6, 20, rnd, 'blueten');
  };
  KULISSE.spielzeug = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i, k;
    x.fillStyle = verlauf(x, 0, H * 0.46, [0, '#bfe6ff', 1, '#e8f6ff']); x.fillRect(0, 0, W, H);
    for (i = 0; i < 40; i++) { // Tapete mit Sternchen und Punkten
      var px = rnd() * W, py = rnd() * H * 0.45;
      x.fillStyle = ['rgba(255,214,90,.6)', 'rgba(255,160,200,.55)', 'rgba(140,200,255,.7)'][i % 3];
      x.beginPath();
      if (i % 2) { for (k = 0; k < 10; k++) { var a = k * 0.6283 - 1.5708, rr = k % 2 ? u * 0.006 : u * 0.014; x.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); } x.closePath(); }
      else x.arc(px, py, u * 0.008, 0, 6.2832);
      x.fill();
    }
    var fx = W * 0.6, fy = H * 0.13, fb = u * 0.3, fh = H * 0.14;   // Fenster
    x.fillStyle = '#fff'; x.fillRect(fx - 6, fy - 6, fb + 12, fh + 12);
    x.fillStyle = verlauf(x, fy, fy + fh, [0, '#5ab0f0', 1, '#c8ecff']); x.fillRect(fx, fy, fb, fh);
    x.save(); x.beginPath(); x.rect(fx, fy, fb, fh); x.clip(); sonneMalen(x, fx + fb * 0.8, fy + fh * 0.25, fb * 0.07); wolkeMalen(x, fx + fb * 0.3, fy + fh * 0.45, fb * 0.08); wolkeMalen(x, fx + fb * 0.72, fy + fh * 0.72, fb * 0.06); x.restore();
    x.fillStyle = '#fff'; x.fillRect(fx + fb / 2 - 3, fy, 6, fh); x.fillRect(fx, fy + fh / 2 - 3, fb, 6);
    x.fillStyle = '#ff9ab8'; x.fillRect(fx - 22, fy - 12, 18, fh + 34); x.fillRect(fx + fb + 4, fy - 12, 18, fh + 34);
    x.fillStyle = 'rgba(255,255,255,.55)'; for (i = 0; i < 6; i++) { x.beginPath(); x.arc(fx - 13, fy + i * fh * 0.22, 3, 0, 6.2832); x.fill(); x.beginPath(); x.arc(fx + fb + 13, fy + i * fh * 0.22, 3, 0, 6.2832); x.fill(); }
    var ry = H * 0.3, rx0 = W * 0.04, rb = W * 0.42;   // Regal mit Büchern und Quietsche-Ente
    x.fillStyle = '#c8884a'; x.fillRect(rx0, ry, rb, H * 0.01); x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(rx0, ry + H * 0.01, rb, 3);
    for (i = 0; i < 5; i++) { x.fillStyle = ['#e8402a', '#2a7ae0', '#3ab85a', '#ffd23a', '#c84ad8'][i]; var bh = H * (0.04 + (i % 2) * 0.012); x.fillRect(rx0 + 6 + i * u * 0.036, ry - bh, u * 0.03, bh); x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(rx0 + 6 + i * u * 0.036, ry - bh * 0.8, u * 0.03, 2); }
    var ex = rx0 + rb * 0.75, ey = ry, er = u * 0.03;
    x.fillStyle = '#ffd23a'; x.beginPath(); x.ellipse(ex, ey - er * 0.6, er * 1.1, er * 0.6, 0, 0, 6.2832); x.fill(); x.beginPath(); x.arc(ex + er * 0.5, ey - er * 1.4, er * 0.55, 0, 6.2832); x.fill();
    x.fillStyle = '#ff8a2a'; x.beginPath(); x.moveTo(ex + er * 0.95, ey - er * 1.45); x.lineTo(ex + er * 1.45, ey - er * 1.35); x.lineTo(ex + er * 0.95, ey - er * 1.2); x.closePath(); x.fill();
    x.fillStyle = '#1a1a1a'; x.beginPath(); x.arc(ex + er * 0.65, ey - er * 1.55, er * 0.09, 0, 6.2832); x.fill();
    boden(x, W, H * 0.46, H, '#e0b47a', '#a8743a');   // Holzdielen
    x.fillStyle = 'rgba(120,70,20,.25)'; for (i = 0; i < W; i += Math.max(30, u * 0.12)) x.fillRect(i, H * 0.46, 2, H);
    x.fillStyle = '#fff'; x.fillRect(0, H * 0.452, W, H * 0.009);
    x.fillStyle = '#6ab0e8'; x.beginPath(); x.ellipse(W * 0.5, H * 0.63, W * 0.42, H * 0.08, 0, 0, 6.2832); x.fill();   // Teppich
    x.strokeStyle = '#fff'; x.lineWidth = 3; x.setLineDash([6, 6]); x.beginPath(); x.ellipse(W * 0.5, H * 0.63, W * 0.38, H * 0.065, 0, 0, 6.2832); x.stroke(); x.setLineDash([]);
    function klotz(cx, yB, s, f, b) {
      x.fillStyle = f; x.fillRect(cx - s / 2, yB - s, s, s);
      x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(cx - s / 2, yB - s, s, s * 0.12);
      x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(cx + s * 0.38, yB - s, s * 0.12, s);
      x.fillStyle = '#fff'; x.font = '900 ' + Math.round(s * 0.62) + 'px ' + SCHRIFT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(b, cx - s * 0.03, yB - s * 0.46);
    }
    var ks = u * 0.07, kx = W * 0.14, ky = H * 0.52;
    klotz(kx - ks * 0.55, ky, ks, '#e8402a', 'A'); klotz(kx + ks * 0.55, ky, ks, '#2a7ae0', 'B'); klotz(kx, ky - ks, ks, '#3ab85a', 'C');
    function teddy(cx, yB, h) { // Teddy sitzt, Arme hängen unten
      var f = '#c8884a', f2 = '#ecc090';
      x.fillStyle = f;
      x.beginPath(); x.ellipse(cx, yB - h * 0.3, h * 0.26, h * 0.3, 0, 0, 6.2832); x.fill();
      x.beginPath(); x.ellipse(cx - h * 0.2, yB - h * 0.04, h * 0.13, h * 0.08, 0, 0, 6.2832); x.fill(); x.beginPath(); x.ellipse(cx + h * 0.2, yB - h * 0.04, h * 0.13, h * 0.08, 0, 0, 6.2832); x.fill();
      x.beginPath(); x.ellipse(cx - h * 0.25, yB - h * 0.24, h * 0.08, h * 0.15, 0.2, 0, 6.2832); x.fill(); x.beginPath(); x.ellipse(cx + h * 0.25, yB - h * 0.24, h * 0.08, h * 0.15, -0.2, 0, 6.2832); x.fill();
      x.beginPath(); x.arc(cx, yB - h * 0.72, h * 0.22, 0, 6.2832); x.fill();
      x.beginPath(); x.arc(cx - h * 0.17, yB - h * 0.9, h * 0.08, 0, 6.2832); x.fill(); x.beginPath(); x.arc(cx + h * 0.17, yB - h * 0.9, h * 0.08, 0, 6.2832); x.fill();
      x.fillStyle = f2;
      x.beginPath(); x.ellipse(cx, yB - h * 0.28, h * 0.15, h * 0.18, 0, 0, 6.2832); x.fill();
      x.beginPath(); x.ellipse(cx, yB - h * 0.66, h * 0.1, h * 0.075, 0, 0, 6.2832); x.fill();
      x.beginPath(); x.arc(cx - h * 0.17, yB - h * 0.9, h * 0.04, 0, 6.2832); x.fill(); x.beginPath(); x.arc(cx + h * 0.17, yB - h * 0.9, h * 0.04, 0, 6.2832); x.fill();
      x.fillStyle = '#2a1a10'; x.beginPath(); x.arc(cx - h * 0.08, yB - h * 0.77, h * 0.026, 0, 6.2832); x.fill(); x.beginPath(); x.arc(cx + h * 0.08, yB - h * 0.77, h * 0.026, 0, 6.2832); x.fill();
      x.beginPath(); x.ellipse(cx, yB - h * 0.69, h * 0.035, h * 0.025, 0, 0, 6.2832); x.fill();
      x.strokeStyle = '#2a1a10'; x.lineWidth = Math.max(1, h * 0.012); x.beginPath(); x.arc(cx, yB - h * 0.66, h * 0.04, 0.3, 2.84); x.stroke();
      x.fillStyle = '#e8402a'; x.beginPath(); x.moveTo(cx, yB - h * 0.52); x.lineTo(cx - h * 0.12, yB - h * 0.58); x.lineTo(cx - h * 0.12, yB - h * 0.46); x.closePath(); x.fill(); x.beginPath(); x.moveTo(cx, yB - h * 0.52); x.lineTo(cx + h * 0.12, yB - h * 0.58); x.lineTo(cx + h * 0.12, yB - h * 0.46); x.closePath(); x.fill();
      x.beginPath(); x.arc(cx, yB - h * 0.52, h * 0.03, 0, 6.2832); x.fill();
    }
    teddy(W * 0.86, H * 0.53, H * 0.13);
    function rad(cx, cy, r) { x.fillStyle = '#2a2a3a'; x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.fill(); x.fillStyle = '#ffd23a'; x.beginPath(); x.arc(cx, cy, r * 0.4, 0, 6.2832); x.fill(); }
    var zx = W * 0.34, zy = H * 0.665, zs = u * 0.09;   // Holz-Eisenbahn
    x.fillStyle = '#e8402a'; x.fillRect(zx, zy - zs * 0.62, zs, zs * 0.42); x.fillRect(zx + zs * 0.6, zy - zs * 1.02, zs * 0.4, zs * 0.42);
    x.fillStyle = '#ffd23a'; x.fillRect(zx + zs * 0.66, zy - zs * 0.95, zs * 0.28, zs * 0.22);
    x.fillStyle = '#2a2a3a'; x.fillRect(zx + zs * 0.15, zy - zs * 0.92, zs * 0.14, zs * 0.3); x.fillRect(zx + zs * 0.55, zy - zs * 1.08, zs * 0.5, zs * 0.07);
    rad(zx + zs * 0.22, zy - zs * 0.14, zs * 0.14); rad(zx + zs * 0.75, zy - zs * 0.14, zs * 0.14);
    [['#2a7ae0', '#ffd23a'], ['#3ab85a', '#ff9ab8']].forEach(function (f, j) {
      var wx2 = zx - (j + 1) * zs * 1.05;
      x.fillStyle = f[0]; x.fillRect(wx2, zy - zs * 0.55, zs * 0.9, zs * 0.35);
      x.fillStyle = f[1]; x.beginPath(); x.arc(wx2 + zs * 0.25, zy - zs * 0.64, zs * 0.12, 0, 6.2832); x.fill(); x.fillRect(wx2 + zs * 0.5, zy - zs * 0.8, zs * 0.25, zs * 0.25);
      rad(wx2 + zs * 0.2, zy - zs * 0.14, zs * 0.12); rad(wx2 + zs * 0.7, zy - zs * 0.14, zs * 0.12);
      x.fillStyle = '#5a5a6a'; x.fillRect(wx2 + zs * 0.9, zy - zs * 0.4, zs * 0.15, zs * 0.05);
    });
    var bx = W * 0.64, by = H * 0.6, br = u * 0.05;   // Ball
    var gb = x.createRadialGradient(bx - br * 0.4, by - br * 0.4, br * 0.1, bx, by, br); gb.addColorStop(0, '#ffffff'); gb.addColorStop(0.3, '#ff6a6a'); gb.addColorStop(1, '#a81a1a');
    x.fillStyle = gb; x.beginPath(); x.arc(bx, by, br, 0, 6.2832); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = br * 0.18; x.beginPath(); x.ellipse(bx, by, br * 0.95, br * 0.35, -0.4, 0, 6.2832); x.stroke();
    var kx2 = W * 0.5, ky2 = H * 0.54, kr = u * 0.045;   // Kreisel
    x.fillStyle = '#c84ad8'; x.beginPath(); x.moveTo(kx2 - kr, ky2 - kr * 0.6); x.quadraticCurveTo(kx2, ky2 - kr * 1.3, kx2 + kr, ky2 - kr * 0.6); x.lineTo(kx2, ky2 + kr * 0.45); x.closePath(); x.fill();
    x.fillStyle = '#ffd23a'; x.fillRect(kx2 - kr * 0.92, ky2 - kr * 0.72, kr * 1.84, kr * 0.2);
    x.fillStyle = '#8a5a2a'; x.fillRect(kx2 - kr * 0.08, ky2 - kr * 1.38, kr * 0.16, kr * 0.4);
  };

  // 14.12. nachts: die Bilder der zweiten Welle (ab Reise 7) – alles steht still
  KULISSE.bambus = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i, k;
    x.fillStyle = verlauf(x, 0, H * 0.44, [0, '#cfe6d2', 0.6, '#eef5e2', 1, '#fbf4e0']); x.fillRect(0, 0, W, H);
    sonneMalen(x, W * 0.74, H * 0.12, u * 0.05, '255,235,190');
    [['#b8d0bc', '#d4e4d0', 0.27, 0.07], ['#98b69e', '#c0d6bc', 0.33, 0.08], ['#78987e', '#a4c0a0', 0.39, 0.09]].forEach(function (f) {   // Nebel-Hügel wie mit Tusche
      bergeMalen(x, W, H * f[2], H * f[3], f[0], f[1], rnd, 0);
      x.fillStyle = verlauf(x, H * (f[2] - 0.035), H * (f[2] + 0.015), [0, 'rgba(244,250,238,0)', 0.6, 'rgba(244,250,238,.6)', 1, 'rgba(244,250,238,0)']);
      x.fillRect(0, H * (f[2] - 0.035), W, H * 0.05);
    });
    function pagode(cx, yB, s) {
      for (var e = 0; e < 3; e++) {
        var yy = yB - e * s * 0.4, bb = s * (0.6 - e * 0.13);
        x.fillStyle = '#ece2cc'; x.fillRect(cx - bb * 0.5, yy - s * 0.3, bb, s * 0.3);
        x.fillStyle = 'rgba(120,60,40,.5)'; x.fillRect(cx - bb * 0.12, yy - s * 0.2, bb * 0.24, s * 0.2);
        x.fillStyle = '#b8402a';
        x.beginPath(); x.moveTo(cx - bb * 0.95, yy - s * 0.26); x.quadraticCurveTo(cx - bb * 0.62, yy - s * 0.3, cx - bb * 0.5, yy - s * 0.44);
        x.lineTo(cx + bb * 0.5, yy - s * 0.44); x.quadraticCurveTo(cx + bb * 0.62, yy - s * 0.3, cx + bb * 0.95, yy - s * 0.26); x.closePath(); x.fill();
      }
      x.strokeStyle = '#b8402a'; x.lineWidth = Math.max(1, s * 0.05); x.beginPath(); x.moveTo(cx, yB - s * 1.24); x.lineTo(cx, yB - s * 1.5); x.stroke();
    }
    pagode(W * 0.3, H * 0.385, u * 0.08);
    boden(x, W, H * 0.43, H, '#9cc67c', '#3e6e2c');
    x.fillStyle = verlauf(x, H * 0.4, H * 0.45, [0, 'rgba(156,198,124,0)', 1, 'rgba(156,198,124,1)']); x.fillRect(0, H * 0.4, W, H * 0.05);
    function blaetter(bx, by, b, s, f) { // Büschel schmaler Bambusblätter
      for (var q = 0; q < 3; q++) {
        var a = s > 0 ? 0.25 + q * 0.38 : Math.PI - 0.25 - q * 0.38, l = b * (4.5 + rnd() * 2.5);
        x.save(); x.translate(bx, by); x.rotate(a);
        x.fillStyle = f[q % f.length];
        x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.45, -b * 0.75, l, 0); x.quadraticCurveTo(l * 0.45, b * 0.75, 0, 0); x.fill();
        x.restore();
      }
    }
    function rohr(cx, yB, yT, b, f1, f2, fb) { // Bambusrohr mit Knoten und Blättern
      var g = x.createLinearGradient(cx - b / 2, 0, cx + b / 2, 0); g.addColorStop(0, f2); g.addColorStop(0.35, f1); g.addColorStop(1, f2);
      x.fillStyle = g; x.fillRect(cx - b / 2, yT, b, yB - yT);
      x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(cx - b * 0.28, yT, b * 0.12, yB - yT);
      for (var y = yB - b * (3 + rnd() * 3); y > yT + b; y -= b * (5 + rnd() * 2)) {
        x.fillStyle = f2; x.fillRect(cx - b * 0.62, y - b * 0.13, b * 1.24, b * 0.26);
        x.fillStyle = 'rgba(255,255,255,.28)'; x.fillRect(cx - b * 0.58, y - b * 0.15, b * 1.16, b * 0.06);
        if (fb && rnd() < 0.5) { var sd = rnd() < 0.5 ? -1 : 1; blaetter(cx + sd * b * 0.5, y, b, sd, fb); }
      }
    }
    for (i = 0; i < 9; i++) rohr(W * (0.08 + i * 0.105 + rnd() * 0.03), H * 0.45, H * (0.08 + rnd() * 0.1), u * 0.012, '#b8d6a2', '#90b47e', ['#a6c88e', '#b4d29c']);
    var tx = W * 0.7, ty = H * 0.68, tr = W * 0.26, tq = H * 0.05;   // Teich mit Seerosen
    x.fillStyle = verlauf(x, ty - tq, ty + tq, [0, '#7ac4cc', 1, '#3a8a98']); x.beginPath(); x.ellipse(tx, ty, tr, tq, 0, 0, 6.2832); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.2;
    for (k = 0; k < 6; k++) { var wx = tx + (rnd() - 0.5) * tr * 1.3, wy = ty + (rnd() - 0.5) * tq * 1.2; x.beginPath(); x.moveTo(wx, wy); x.lineTo(wx + u * 0.03, wy); x.stroke(); }
    for (k = 0; k < 5; k++) {
      var lx = tx + (rnd() - 0.5) * tr * 1.4, ly = ty + (rnd() - 0.5) * tq * 1.1, lr = u * (0.018 + rnd() * 0.01);
      x.fillStyle = '#4a9a4a'; x.beginPath(); x.moveTo(lx, ly); x.ellipse(lx, ly, lr, lr * 0.45, 0, 0.3, 6.0); x.closePath(); x.fill();
      if (k % 2 === 0) {
        x.fillStyle = '#ffb0cc';
        for (var p = 0; p < 5; p++) { x.beginPath(); x.ellipse(lx + (p - 2) * lr * 0.2, ly - lr * 0.25, lr * 0.16, lr * 0.42, (p - 2) * 0.35, 0, 6.2832); x.fill(); }
        x.fillStyle = '#ffe070'; x.beginPath(); x.arc(lx, ly - lr * 0.15, lr * 0.12, 0, 6.2832); x.fill();
      }
    }
    var b0 = tx - tr * 0.55, b1 = tx + tr * 0.55, bh = H * 0.05, yA = ty + tq * 0.2;   // rote Bogenbrücke
    function qy(q, y0, y1) { return (1 - q) * (1 - q) * y0 + 2 * (1 - q) * q * y1 + q * q * y0; }
    x.strokeStyle = '#c8402a'; x.lineCap = 'round';
    x.lineWidth = Math.max(3, u * 0.014); x.beginPath(); x.moveTo(b0, yA); x.quadraticCurveTo(tx, ty - bh * 1.6, b1, yA); x.stroke();
    x.lineWidth = Math.max(1.5, u * 0.006); x.beginPath(); x.moveTo(b0, yA - bh * 0.5); x.quadraticCurveTo(tx, ty - bh * 2.1, b1, yA - bh * 0.5); x.stroke();
    for (k = 1; k < 8; k++) { var q = k / 8, px = (1 - q) * (1 - q) * b0 + 2 * (1 - q) * q * tx + q * q * b1; x.beginPath(); x.moveTo(px, qy(q, yA, ty - bh * 1.6)); x.lineTo(px, qy(q, yA - bh * 0.5, ty - bh * 2.1)); x.stroke(); }
    function panda(cx, yB, h) { // sitzt gemütlich, die Arme hängen unten
      x.fillStyle = 'rgba(20,40,20,.18)'; x.beginPath(); x.ellipse(cx, yB, h * 0.5, h * 0.07, 0, 0, 6.2832); x.fill();
      x.fillStyle = '#f4f2ea'; x.beginPath(); x.ellipse(cx, yB - h * 0.3, h * 0.34, h * 0.32, 0, 0, 6.2832); x.fill();
      x.fillStyle = '#22222a';
      x.beginPath(); x.ellipse(cx, yB - h * 0.52, h * 0.32, h * 0.1, 0, 0, 6.2832); x.fill();
      x.beginPath(); x.ellipse(cx - h * 0.3, yB - h * 0.3, h * 0.1, h * 0.21, 0.22, 0, 6.2832); x.fill();
      x.beginPath(); x.ellipse(cx + h * 0.3, yB - h * 0.3, h * 0.1, h * 0.21, -0.22, 0, 6.2832); x.fill();
      x.beginPath(); x.ellipse(cx - h * 0.24, yB - h * 0.06, h * 0.16, h * 0.1, -0.15, 0, 6.2832); x.fill();
      x.beginPath(); x.ellipse(cx + h * 0.24, yB - h * 0.06, h * 0.16, h * 0.1, 0.15, 0, 6.2832); x.fill();
      x.fillStyle = '#5a4a4a'; [-0.24, 0.24].forEach(function (d) { x.beginPath(); x.ellipse(cx + d * h, yB - h * 0.06, h * 0.07, h * 0.05, 0, 0, 6.2832); x.fill(); });
      var hy = yB - h * 0.76, hr = h * 0.24;
      x.fillStyle = '#22222a'; x.beginPath(); x.arc(cx - hr * 0.8, hy - hr * 0.72, hr * 0.33, 0, 6.2832); x.fill(); x.beginPath(); x.arc(cx + hr * 0.8, hy - hr * 0.72, hr * 0.33, 0, 6.2832); x.fill();
      var gk = x.createRadialGradient(cx - hr * 0.3, hy - hr * 0.4, hr * 0.1, cx, hy, hr * 1.1); gk.addColorStop(0, '#ffffff'); gk.addColorStop(1, '#e4e0d4');
      x.fillStyle = gk; x.beginPath(); x.ellipse(cx, hy, hr * 1.1, hr, 0, 0, 6.2832); x.fill();
      x.fillStyle = '#22222a'; x.beginPath(); x.ellipse(cx - hr * 0.42, hy - hr * 0.04, hr * 0.25, hr * 0.33, 0.5, 0, 6.2832); x.fill(); x.beginPath(); x.ellipse(cx + hr * 0.42, hy - hr * 0.04, hr * 0.25, hr * 0.33, -0.5, 0, 6.2832); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(cx - hr * 0.38, hy - hr * 0.1, hr * 0.09, 0, 6.2832); x.fill(); x.beginPath(); x.arc(cx + hr * 0.38, hy - hr * 0.1, hr * 0.09, 0, 6.2832); x.fill();
      x.fillStyle = '#22222a'; x.beginPath(); x.ellipse(cx, hy + hr * 0.3, hr * 0.14, hr * 0.09, 0, 0, 6.2832); x.fill();
      x.strokeStyle = '#22222a'; x.lineWidth = Math.max(1, h * 0.012); x.lineCap = 'round';
      x.beginPath(); x.arc(cx - hr * 0.1, hy + hr * 0.42, hr * 0.1, 0.3, 2.8); x.stroke(); x.beginPath(); x.arc(cx + hr * 0.1, hy + hr * 0.42, hr * 0.1, 0.34, 2.84); x.stroke();
      x.fillStyle = 'rgba(255,150,160,.4)'; x.beginPath(); x.arc(cx - hr * 0.68, hy + hr * 0.3, hr * 0.13, 0, 6.2832); x.fill(); x.beginPath(); x.arc(cx + hr * 0.68, hy + hr * 0.3, hr * 0.13, 0, 6.2832); x.fill();
    }
    var FB = ['#5a9a44', '#4a8a3a', '#6aaa50'];
    panda(W * 0.32, H * 0.62, H * 0.14);
    var sx = W * 0.32 + H * 0.1, sy = H * 0.612, sl = H * 0.09, sb = u * 0.014;   // ein Stück Bambus liegt neben ihm
    x.fillStyle = verlauf(x, sy - sb, sy + sb, [0, '#a8d878', 1, '#5a9a3a']); x.fillRect(sx, sy - sb / 2, sl, sb);
    x.fillStyle = '#4a8a2c'; x.fillRect(sx + sl * 0.45, sy - sb * 0.65, sb * 0.3, sb * 1.3);
    blaetter(sx + sl, sy, sb * 0.8, 1, FB);
    [[0.03, 0.024], [0.09, 0.018], [0.14, 0.028], [0.86, 0.026], [0.92, 0.02], [0.975, 0.03]].forEach(function (r) { rohr(W * r[0], H, -10, u * r[1], '#8ccc5e', '#4a8a2c', FB); });
  };
  KULISSE.muehle = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i, k, hz = H * 0.4;
    x.fillStyle = verlauf(x, 0, hz, [0, '#4aa0ee', 0.7, '#b4dcff', 1, '#eef8ff']); x.fillRect(0, 0, W, H);
    sonneMalen(x, W * 0.14, H * 0.09, u * 0.045);
    wolkeMalen(x, W * 0.45, H * 0.1, u * 0.04); wolkeMalen(x, W * 0.86, H * 0.17, u * 0.03); wolkeMalen(x, W * 0.24, H * 0.25, u * 0.022);
    function muehle(cx, yB, s, dreh) { // Windmühle: Turm, Kappe, vier Flügel mit Gitter (stehen still)
      x.fillStyle = verlauf(x, yB - s, yB, [0, '#a8583a', 1, '#6a3020']);
      x.beginPath(); x.moveTo(cx - s * 0.2, yB); x.lineTo(cx - s * 0.13, yB - s * 0.82); x.lineTo(cx + s * 0.13, yB - s * 0.82); x.lineTo(cx + s * 0.2, yB); x.closePath(); x.fill();
      x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.moveTo(cx - s * 0.2, yB); x.lineTo(cx - s * 0.13, yB - s * 0.82); x.lineTo(cx - s * 0.06, yB - s * 0.82); x.lineTo(cx - s * 0.1, yB); x.closePath(); x.fill();
      x.fillStyle = '#3a2a22'; x.beginPath(); x.moveTo(cx - s * 0.16, yB - s * 0.8); x.quadraticCurveTo(cx, yB - s * 1.02, cx + s * 0.16, yB - s * 0.8); x.closePath(); x.fill();
      x.fillStyle = '#f4ead0'; x.fillRect(cx - s * 0.04, yB - s * 0.5, s * 0.08, s * 0.12); x.fillRect(cx - s * 0.05, yB - s * 0.16, s * 0.1, s * 0.16);
      x.fillStyle = '#5a3a2a'; x.fillRect(cx - s * 0.04, yB - s * 0.14, s * 0.08, s * 0.14);
      var ax = cx, ay = yB - s * 0.78;
      for (var f = 0; f < 4; f++) {
        var a = dreh + f * 1.5708, ca = Math.cos(a), sa = Math.sin(a), l = s * 0.62, b = s * 0.1, px = -sa, py = ca;
        x.strokeStyle = '#4a3020'; x.lineWidth = Math.max(1.2, s * 0.025);
        x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax + ca * l, ay + sa * l); x.stroke();
        x.fillStyle = 'rgba(250,244,230,.92)';
        x.beginPath(); x.moveTo(ax + ca * l * 0.2, ay + sa * l * 0.2); x.lineTo(ax + ca * l, ay + sa * l); x.lineTo(ax + ca * l + px * b, ay + sa * l + py * b); x.lineTo(ax + ca * l * 0.2 + px * b, ay + sa * l * 0.2 + py * b); x.closePath(); x.fill();
        x.strokeStyle = 'rgba(90,60,40,.6)'; x.lineWidth = 0.8; x.beginPath();
        for (var q = 1; q < 6; q++) { var tq = 0.2 + q * 0.16; x.moveTo(ax + ca * l * tq, ay + sa * l * tq); x.lineTo(ax + ca * l * tq + px * b, ay + sa * l * tq + py * b); }
        x.moveTo(ax + ca * l * 0.2 + px * b * 0.5, ay + sa * l * 0.2 + py * b * 0.5); x.lineTo(ax + ca * l + px * b * 0.5, ay + sa * l + py * b * 0.5);
        x.stroke();
      }
      x.fillStyle = '#2a1a12'; x.beginPath(); x.arc(ax, ay, s * 0.035, 0, 6.2832); x.fill();
    }
    x.fillStyle = '#6aa84a'; x.fillRect(0, hz - H * 0.012, W, H * 0.02);
    for (i = 0; i < 8; i++) laubbaumMalen(x, W * (0.3 + i * 0.09 + rnd() * 0.03), hz, H * (0.03 + rnd() * 0.012), '#4a3a2a', '#3a7a30', rnd);
    muehle(W * 0.6, hz + 1, u * 0.09, 0.4); muehle(W * 0.76, hz + 1, u * 0.065, 1.1); muehle(W * 0.9, hz + 1, u * 0.05, 0.2);
    boden(x, W, hz, H, '#5a9a3a', '#2e6a22');
    var vx = W * 0.62, TF = ['#e8302a', '#ffd23a', '#ff6aa8', '#9a4ad8', '#ff8a2a', '#fff4f0'];
    function tulpe(cx, cy, s, c) {
      if (s < 1.6) { x.fillStyle = c; x.fillRect(cx - s, cy - s, s * 2, s * 1.6); return; }
      x.strokeStyle = '#2e7a2a'; x.lineWidth = Math.max(0.8, s * 0.25); x.beginPath(); x.moveTo(cx, cy - s * 0.3); x.lineTo(cx, cy + s * 1.2); x.stroke();
      x.fillStyle = c; x.beginPath(); x.moveTo(cx - s, cy - s * 1.5); x.lineTo(cx - s * 0.5, cy - s * 1.05); x.lineTo(cx, cy - s * 1.6); x.lineTo(cx + s * 0.5, cy - s * 1.05); x.lineTo(cx + s, cy - s * 1.5);
      x.quadraticCurveTo(cx + s * 1.05, cy - s * 0.3, cx, cy - s * 0.25); x.quadraticCurveTo(cx - s * 1.05, cy - s * 0.3, cx - s, cy - s * 1.5); x.fill();
      x.fillStyle = 'rgba(255,255,255,.32)'; x.beginPath(); x.ellipse(cx - s * 0.4, cy - s * 0.9, s * 0.17, s * 0.42, 0, 0, 6.2832); x.fill();
    }
    for (k = -11; k <= 11; k++) {   // Tulpenfelder: bunte Reihen laufen zum Horizont
      var c = TF[(k + 66) % TF.length], o0 = vx + k * W * 0.014, o1 = vx + (k + 0.66) * W * 0.014, n0 = W * 0.5 + k * W * 0.2, n1 = W * 0.5 + (k + 0.66) * W * 0.2;
      x.fillStyle = c; x.globalAlpha = 0.55; x.beginPath(); x.moveTo(o0, hz); x.lineTo(o1, hz); x.lineTo(n1, H); x.lineTo(n0, H); x.closePath(); x.fill(); x.globalAlpha = 1;
      for (var tq = 0.04; tq < 1.02; tq += 0.03 + tq * 0.1) {
        var ty = hz + (H - hz) * tq, l0 = o0 + (n0 - o0) * tq, l1 = o1 + (n1 - o1) * tq, ts = u * (0.003 + 0.022 * tq), nn = Math.max(1, Math.min(4, Math.round((l1 - l0) / (ts * 2.6))));
        if (l1 < -20 || l0 > W + 20) continue;
        for (var j = 0; j < nn; j++) tulpe(l0 + (l1 - l0) * (j + 0.5) / nn, ty, ts, c);
      }
    }
    muehle(W * 0.17, H * 0.5, H * 0.3, 0.35);
  };
  KULISSE.oper = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i, k, sy = H * 0.58, se = H * 0.72;
    x.fillStyle = verlauf(x, 0, H, [0, '#2a0810', 0.5, '#4a0e1a', 1, '#14040a']); x.fillRect(0, 0, W, H);
    var bx0 = W * 0.12, bx1 = W * 0.88, by0 = H * 0.1;   // gemalter Sternenhimmel als Bühnenbild
    x.save(); x.beginPath(); x.rect(bx0, by0, bx1 - bx0, sy - by0); x.clip();
    x.fillStyle = verlauf(x, by0, sy, [0, '#0e1636', 0.7, '#2a2a62', 1, '#4a3a6a']); x.fillRect(bx0, by0, bx1 - bx0, sy - by0);
    sterneMalen(x, W, sy, 55, rnd);
    mondMalen(x, W * 0.68, H * 0.24, u * 0.045);
    bergeMalen(x, W, sy, H * 0.06, '#1a1a3a', '#0e0e22', rnd, 0);
    x.restore();
    var gg = x.createLinearGradient(0, 0, W, 0); gg.addColorStop(0, '#8a5a12'); gg.addColorStop(0.3, '#ffe08a'); gg.addColorStop(0.5, '#c8902a'); gg.addColorStop(0.7, '#ffe08a'); gg.addColorStop(1, '#8a5a12');
    x.strokeStyle = gg; x.lineWidth = Math.max(4, u * 0.022);   // goldener Bühnenrahmen
    x.beginPath(); x.moveTo(W * 0.1, se); x.lineTo(W * 0.1, H * 0.16); x.quadraticCurveTo(W * 0.5, H * 0.02, W * 0.9, H * 0.16); x.lineTo(W * 0.9, se); x.stroke();
    x.fillStyle = verlauf(x, sy, se, [0, '#5a3016', 1, '#a8642a']); x.fillRect(0, sy, W, se - sy);   // Bühnenboden
    x.strokeStyle = 'rgba(40,20,5,.35)'; x.lineWidth = 1;
    for (k = -12; k <= 12; k++) { x.beginPath(); x.moveTo(W * 0.5 + k * W * 0.045, sy); x.lineTo(W * 0.5 + k * W * 0.11, se); x.stroke(); }
    [[W * 0.04, H * 0.1], [W * 0.96, H * 0.1]].forEach(function (s) {   // zwei Scheinwerfer-Kegel
      var g = x.createLinearGradient(s[0], s[1], W * 0.5, se); g.addColorStop(0, 'rgba(255,240,200,.3)'); g.addColorStop(1, 'rgba(255,240,200,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(s[0] - u * 0.015, s[1]); x.lineTo(s[0] + u * 0.015, s[1]); x.lineTo(W * 0.5 + u * 0.24, se - H * 0.02); x.lineTo(W * 0.5 - u * 0.24, se - H * 0.02); x.closePath(); x.fill();
    });
    leuchten(x, W * 0.5, se - H * 0.04, u * 0.38, '255,225,160', 0.4);
    var px0 = W * 0.16, py0 = se - H * 0.03, ps = u * 0.24;   // Flügel (Klavier)
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(px0 + ps * 0.55, py0 + 2, ps * 0.62, ps * 0.06, 0, 0, 6.2832); x.fill();
    x.fillStyle = '#0c0c12';
    x.fillRect(px0 + ps * 0.06, py0 - ps * 0.2, ps * 0.05, ps * 0.2); x.fillRect(px0 + ps * 0.92, py0 - ps * 0.2, ps * 0.05, ps * 0.2);
    x.beginPath(); x.moveTo(px0, py0 - ps * 0.34); x.lineTo(px0 + ps * 0.9, py0 - ps * 0.34); x.quadraticCurveTo(px0 + ps * 1.12, py0 - ps * 0.33, px0 + ps * 1.06, py0 - ps * 0.2); x.lineTo(px0, py0 - ps * 0.2); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(px0 + ps * 0.14, py0 - ps * 0.34); x.lineTo(px0 + ps * 0.78, py0 - ps * 0.78); x.lineTo(px0 + ps * 0.84, py0 - ps * 0.75); x.lineTo(px0 + ps * 1.0, py0 - ps * 0.34); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px0 + ps * 0.16, py0 - ps * 0.36); x.lineTo(px0 + ps * 0.78, py0 - ps * 0.76); x.moveTo(px0 + ps * 0.02, py0 - ps * 0.32); x.lineTo(px0 + ps * 0.9, py0 - ps * 0.32); x.stroke();
    x.fillStyle = '#f4f0e6'; x.fillRect(px0 - ps * 0.06, py0 - ps * 0.3, ps * 0.1, ps * 0.05);
    x.fillStyle = '#fff8e8'; x.save(); x.translate(px0 + ps * 0.05, py0 - ps * 0.44); x.rotate(-0.25); x.fillRect(-ps * 0.08, -ps * 0.1, ps * 0.16, ps * 0.11); x.restore();
    for (i = 0; i < 6; i++) {   // Rosen auf der Bühne
      var rx = W * (0.45 + rnd() * 0.4), ry = se - H * (0.01 + rnd() * 0.04), rr = u * 0.012;
      x.strokeStyle = '#2a6a2a'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(rx, ry); x.lineTo(rx + rr * 3 * (rnd() < 0.5 ? -1 : 1), ry + rr * 0.8); x.stroke();
      x.fillStyle = '#d81e3a'; x.beginPath(); x.arc(rx, ry, rr, 0, 6.2832); x.fill();
      x.strokeStyle = 'rgba(120,0,20,.7)'; x.lineWidth = 0.8; x.beginPath(); x.arc(rx, ry, rr * 0.5, 0, 4.5); x.stroke();
    }
    x.fillStyle = '#2a1408'; x.fillRect(0, se, W, H * 0.025); x.fillStyle = '#d8a23a'; x.fillRect(0, se, W, Math.max(1.5, H * 0.003));
    for (i = 0; i < 10; i++) { var fx = W * (0.05 + i * 0.1); leuchten(x, fx, se + H * 0.01, u * 0.05, '255,220,140', 0.7); x.fillStyle = '#fff6d0'; x.beginPath(); x.arc(fx, se + H * 0.01, Math.max(1.5, u * 0.007), 0, 6.2832); x.fill(); }
    x.fillStyle = '#10030a'; x.fillRect(0, se + H * 0.025, W, H);
    function sessel(cx, y, s) {
      x.fillStyle = verlauf(x, y - s, y + s * 0.3, [0, '#d02a3e', 1, '#4a0812']);
      rundRecht(x, cx - s * 0.46, y - s, s * 0.92, s * 1.3, s * 0.3, s * 0.04); x.fill();
      x.fillStyle = 'rgba(255,190,120,.45)'; x.fillRect(cx - s * 0.32, y - s * 0.97, s * 0.64, Math.max(1, s * 0.05));
    }
    for (k = 0; k < 4; k++) { var ry2 = se + H * (0.075 + k * 0.07), rs = u * (0.055 + k * 0.01); for (var sx2 = (k % 2) * rs * 0.55; sx2 < W + rs; sx2 += rs * 1.1) sessel(sx2, ry2, rs); }
    function vorhang(re) { // roter Samtvorhang, mit goldener Kordel gerafft
      var b = W * 0.2, ky = H * 0.42, yE = se, X = function (v) { return re ? W - v : v; };
      x.save();
      x.beginPath(); x.moveTo(X(0), 0); x.lineTo(X(b), 0); x.quadraticCurveTo(X(b * 0.9), ky * 0.6, X(b * 0.4), ky); x.quadraticCurveTo(X(b * 0.55), yE * 0.86, X(b * 0.85), yE); x.lineTo(X(0), yE); x.closePath();
      x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 14; x.fillStyle = '#8a1424'; x.fill(); x.shadowBlur = 0; x.shadowColor = 'transparent';
      x.clip();
      for (var f = 0; f < 7; f++) {
        var f0 = f * b / 7, g = x.createLinearGradient(X(f0), 0, X(f0 + b / 7), 0);
        g.addColorStop(0, 'rgba(50,0,8,.55)'); g.addColorStop(0.45, 'rgba(255,110,120,.28)'); g.addColorStop(1, 'rgba(50,0,8,.5)');
        x.fillStyle = g; x.fillRect(Math.min(X(f0), X(f0 + b / 7)), 0, b / 7 + 0.5, yE);
      }
      x.restore();
      var kx = X(b * 0.4);
      x.strokeStyle = '#f0c050'; x.lineWidth = Math.max(2, u * 0.008); x.beginPath(); x.moveTo(X(0), ky - H * 0.012); x.quadraticCurveTo(X(b * 0.2), ky + H * 0.012, kx, ky); x.stroke();
      x.fillStyle = '#f0c050'; x.beginPath(); x.arc(kx, ky, u * 0.012, 0, 6.2832); x.fill();
      x.beginPath(); x.moveTo(kx - u * 0.008, ky + u * 0.01); x.lineTo(kx + u * 0.008, ky + u * 0.01); x.lineTo(kx + u * 0.017, ky + u * 0.06); x.lineTo(kx - u * 0.017, ky + u * 0.06); x.closePath(); x.fill();
    }
    vorhang(false); vorhang(true);
    x.fillStyle = verlauf(x, 0, H * 0.06, [0, '#5a0a16', 1, '#a8203a']); x.fillRect(0, 0, W, H * 0.055);   // Bogen-Behang oben
    var nb = Math.max(5, Math.round(W / (u * 0.13))), sw = W / nb;
    for (k = 0; k < nb; k++) { x.beginPath(); x.ellipse(sw * (k + 0.5), H * 0.055, sw * 0.5, H * 0.028, 0, 0, 3.1416); x.fill(); }
    x.strokeStyle = '#f0c050'; x.lineWidth = Math.max(1.5, u * 0.005);
    for (k = 0; k < nb; k++) { x.beginPath(); x.ellipse(sw * (k + 0.5), H * 0.055, sw * 0.46, H * 0.024, 0, 0.15, 2.99); x.stroke(); }
    x.fillStyle = '#f0c050'; for (k = 0; k < nb; k++) { x.beginPath(); x.arc(sw * (k + 0.5), H * 0.083 + 2, Math.max(2, u * 0.007), 0, 6.2832); x.fill(); }
    var lx = W * 0.5, ly = H * 0.17, lr = u * 0.12;   // Kronleuchter
    leuchten(x, lx, ly, lr * 2.6, '255,220,150', 0.5);
    x.strokeStyle = '#c8962a'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(lx, H * 0.06); x.lineTo(lx, ly - lr * 0.3); x.stroke();
    x.strokeStyle = '#e8b84a'; x.lineWidth = Math.max(2, u * 0.008); x.beginPath(); x.ellipse(lx, ly, lr, lr * 0.25, 0, 0, 6.2832); x.stroke();
    x.beginPath(); x.ellipse(lx, ly - lr * 0.3, lr * 0.55, lr * 0.13, 0, 0, 6.2832); x.stroke();
    for (k = 0; k < 7; k++) {
      var ka = k / 7 * 6.2832 + 0.2, kx3 = lx + Math.cos(ka) * lr, ky3 = ly + Math.sin(ka) * lr * 0.25;
      x.fillStyle = '#fff4dc'; x.fillRect(kx3 - 1.5, ky3 - lr * 0.18, 3, lr * 0.18);
      leuchten(x, kx3, ky3 - lr * 0.24, lr * 0.2, '255,210,120', 0.9);
      x.fillStyle = '#ffd860'; x.beginPath(); x.ellipse(kx3, ky3 - lr * 0.23, 1.6, 3, 0, 0, 6.2832); x.fill();
      x.fillStyle = 'rgba(220,240,255,.85)'; x.beginPath(); x.moveTo(kx3, ky3 + 2); x.lineTo(kx3 + 2, ky3 + lr * 0.12); x.lineTo(kx3, ky3 + lr * 0.18); x.lineTo(kx3 - 2, ky3 + lr * 0.12); x.closePath(); x.fill();
    }
  };
  KULISSE.werkstatt = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i, k, ty = H * 0.6;
    x.fillStyle = verlauf(x, 0, ty, [0, '#2e1e14', 1, '#5a3a24']); x.fillRect(0, 0, W, H);
    var pb = Math.max(26, u * 0.09);
    for (i = 0; i < W; i += pb) { x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(i, 0, 2, ty); x.fillStyle = 'rgba(255,220,170,.05)'; x.fillRect(i + 3, 0, pb * 0.3, ty); }
    var MS = ['#fff0b0', '#d8a23a', '#7a5212'], KU = ['#ffd6b0', '#c8703a', '#6a3012'], SI = ['#ffffff', '#b8c2cc', '#56606c'];
    function ring(cx, cy, r, f, d) { var g = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r); g.addColorStop(0, f[0]); g.addColorStop(0.5, f[1]); g.addColorStop(1, f[2]); x.strokeStyle = g; x.lineWidth = d; x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.stroke(); }
    var fx = W * 0.2, fy = H * 0.2, fr = u * 0.085;   // Bullauge mit Nachthimmel
    x.save(); x.beginPath(); x.arc(fx, fy, fr, 0, 6.2832); x.clip();
    x.fillStyle = verlauf(x, fy - fr, fy + fr, [0, '#0e1a40', 1, '#34488a']); x.fillRect(fx - fr, fy - fr, fr * 2, fr * 2);
    sterneMalen(x, W, H * 0.4, 90, rnd); mondMalen(x, fx + fr * 0.35, fy - fr * 0.25, fr * 0.22);
    x.restore();
    ring(fx, fy, fr + u * 0.012, MS, u * 0.024);
    x.fillStyle = '#7a5212'; for (k = 0; k < 8; k++) { var ra = k * 0.785; x.beginPath(); x.arc(fx + Math.cos(ra) * (fr + u * 0.012), fy + Math.sin(ra) * (fr + u * 0.012), u * 0.005, 0, 6.2832); x.fill(); }
    function zahnrad(cx, cy, r, n, f, a0) {
      var g = x.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r * 1.1); g.addColorStop(0, f[0]); g.addColorStop(0.6, f[1]); g.addColorStop(1, f[2]);
      x.fillStyle = g; x.beginPath();
      for (var z = 0; z < n; z++) {
        var a = a0 + z / n * 6.2832, d = 6.2832 / n;
        x.lineTo(cx + Math.cos(a) * r * 0.86, cy + Math.sin(a) * r * 0.86);
        x.lineTo(cx + Math.cos(a + d * 0.12) * r, cy + Math.sin(a + d * 0.12) * r);
        x.lineTo(cx + Math.cos(a + d * 0.42) * r, cy + Math.sin(a + d * 0.42) * r);
        x.lineTo(cx + Math.cos(a + d * 0.54) * r * 0.86, cy + Math.sin(a + d * 0.54) * r * 0.86);
      }
      x.closePath(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = r * 0.15; x.shadowOffsetY = r * 0.05; x.fill();
      x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0;
      x.fillStyle = 'rgba(40,25,12,.85)';
      for (var s = 0; s < 5; s++) { var sa = a0 + s * 1.2566; x.beginPath(); x.arc(cx + Math.cos(sa) * r * 0.52, cy + Math.sin(sa) * r * 0.52, r * 0.15, 0, 6.2832); x.fill(); }
      x.beginPath(); x.arc(cx, cy, r * 0.14, 0, 6.2832); x.fill();
      x.strokeStyle = 'rgba(255,240,200,.35)'; x.lineWidth = Math.max(1, r * 0.04); x.beginPath(); x.arc(cx, cy, r * 0.72, 3.6, 5.4); x.stroke();
    }
    zahnrad(W * 0.62, H * 0.17, u * 0.14, 16, MS, 0.1);
    zahnrad(W * 0.62 + u * 0.2, H * 0.17 + u * 0.12, u * 0.085, 10, KU, 0.3);
    zahnrad(W * 0.62 - u * 0.15, H * 0.17 + u * 0.15, u * 0.065, 8, SI, 0);
    x.save(); x.translate(W * 0.42, H * 0.4); x.rotate(-0.05);   // Bauplan an der Wand
    x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(-u * 0.12 + 4, -u * 0.08 + 4, u * 0.24, u * 0.16);
    x.fillStyle = '#2a5ab0'; x.fillRect(-u * 0.12, -u * 0.08, u * 0.24, u * 0.16);
    x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 0.7; x.beginPath();
    for (k = 1; k < 8; k++) { x.moveTo(-u * 0.12 + k * u * 0.03, -u * 0.08); x.lineTo(-u * 0.12 + k * u * 0.03, u * 0.08); }
    for (k = 1; k < 5; k++) { x.moveTo(-u * 0.12, -u * 0.08 + k * u * 0.032); x.lineTo(u * 0.12, -u * 0.08 + k * u * 0.032); }
    x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 1.2;
    x.beginPath(); x.arc(-u * 0.05, 0, u * 0.045, 0, 6.2832); x.stroke();
    x.beginPath(); x.arc(-u * 0.05, 0, u * 0.015, 0, 6.2832); x.stroke();
    x.beginPath(); x.arc(u * 0.06, -u * 0.015, u * 0.03, 3.6, 5.8 + 0.2); x.moveTo(u * 0.06 - u * 0.02, u * 0.01); x.lineTo(u * 0.06 + u * 0.02, u * 0.01); x.moveTo(u * 0.06 - u * 0.015, u * 0.03); x.lineTo(u * 0.06 + u * 0.015, u * 0.03); x.stroke();
    x.beginPath(); x.moveTo(-u * 0.1, u * 0.06); x.lineTo(u * 0.1, u * 0.06); x.stroke();
    x.fillStyle = '#e8402a'; [[-0.11, -0.07], [0.11, -0.07]].forEach(function (p) { x.beginPath(); x.arc(p[0] * u, p[1] * u, u * 0.006, 0, 6.2832); x.fill(); });
    x.restore();
    var ux = W * 0.88, uy0 = H * 0.16, ub = u * 0.13, uh = ty - uy0;   // Standuhr mit Pendel
    x.fillStyle = verlauf(x, uy0, ty, [0, '#6a3a1e', 1, '#3a1e0e']); rundRecht(x, ux - ub / 2, uy0, ub, uh, ub * 0.45, 2); x.fill();
    x.fillStyle = 'rgba(255,220,160,.12)'; x.fillRect(ux - ub * 0.4, uy0 + ub * 0.4, ub * 0.1, uh - ub * 0.5);
    var zx = ux, zy = uy0 + ub * 0.55, zr = ub * 0.36;
    ring(zx, zy, zr, MS, Math.max(2, ub * 0.06));
    x.fillStyle = '#fbf4e2'; x.beginPath(); x.arc(zx, zy, zr - ub * 0.03, 0, 6.2832); x.fill();
    x.fillStyle = '#3a2a1a'; for (k = 0; k < 12; k++) { var za = k * 0.5236; x.beginPath(); x.arc(zx + Math.cos(za) * zr * 0.78, zy + Math.sin(za) * zr * 0.78, Math.max(0.8, zr * 0.05), 0, 6.2832); x.fill(); }
    x.strokeStyle = '#2a1a0a'; x.lineWidth = Math.max(1.2, zr * 0.08); x.lineCap = 'round';
    x.beginPath(); x.moveTo(zx, zy); x.lineTo(zx + zr * 0.35, zy - zr * 0.3); x.moveTo(zx, zy); x.lineTo(zx - zr * 0.1, zy - zr * 0.62); x.stroke();
    var gx = ux - ub * 0.28, gy = zy + zr + ub * 0.2, gw = ub * 0.56, gh = uh * 0.5;
    x.fillStyle = 'rgba(20,10,5,.6)'; x.fillRect(gx, gy, gw, gh);
    x.strokeStyle = '#d8a23a'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(ux, gy); x.lineTo(ux, gy + gh * 0.7); x.stroke();
    var pg = x.createRadialGradient(ux - gw * 0.08, gy + gh * 0.72, 1, ux, gy + gh * 0.75, gw * 0.24); pg.addColorStop(0, '#fff0b0'); pg.addColorStop(1, '#9a6a1a');
    x.fillStyle = pg; x.beginPath(); x.arc(ux, gy + gh * 0.75, gw * 0.22, 0, 6.2832); x.fill();
    x.fillStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + gw * 0.4, gy); x.lineTo(gx, gy + gh * 0.5); x.closePath(); x.fill();
    x.fillStyle = verlauf(x, ty, H, [0, '#6a4428', 1, '#2a180c']); x.fillRect(0, ty, W, H - ty);   // Dielenboden
    x.fillStyle = 'rgba(0,0,0,.25)'; for (k = 1; k < 7; k++) x.fillRect(0, ty + (H - ty) * k / 7 * (0.6 + k * 0.06), W, 1.5);
    var kx0 = W * 0.6, ky0 = H * 0.8, kb = u * 0.17, kh = u * 0.11;   // Kiste mit Zahnrädern unter der Werkbank
    x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(kx0 + kb / 2, ky0 + 2, kb * 0.6, kb * 0.07, 0, 0, 6.2832); x.fill();
    zahnrad(kx0 + kb * 0.3, ky0 - kh * 0.95, kb * 0.22, 9, MS, 0.2); zahnrad(kx0 + kb * 0.66, ky0 - kh * 0.9, kb * 0.17, 8, KU, 0.5);
    x.fillStyle = verlauf(x, ky0 - kh, ky0, [0, '#c8904a', 1, '#8a5a26']); x.fillRect(kx0, ky0 - kh, kb, kh);
    x.fillStyle = 'rgba(60,30,10,.45)'; x.fillRect(kx0, ky0 - kh * 0.52, kb, 2); x.fillRect(kx0 + 3, ky0 - kh, kb * 0.06, kh); x.fillRect(kx0 + kb * 0.94 - 3, ky0 - kh, kb * 0.06, kh);
    var tb0 = W * 0.04, tb1 = W * 0.8, tt = H * 0.63;   // Werkbank
    x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(tb0 + 6, tt + 6, tb1 - tb0, H * 0.03);
    x.fillStyle = '#4a2a12'; x.fillRect(tb0 + 6, tt + H * 0.08, u * 0.03, H); x.fillRect(tb1 - 6 - u * 0.03, tt + H * 0.08, u * 0.03, H);
    x.fillStyle = '#6a3e1c'; x.fillRect(tb0, tt + H * 0.02, tb1 - tb0, H * 0.06);
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(tb0 + (tb1 - tb0) * 0.35, tt + H * 0.03, (tb1 - tb0) * 0.3, H * 0.035);
    x.fillStyle = '#d8a23a'; x.beginPath(); x.arc(tb0 + (tb1 - tb0) * 0.5, tt + H * 0.047, u * 0.008, 0, 6.2832); x.fill();
    x.fillStyle = verlauf(x, tt - H * 0.015, tt + H * 0.02, [0, '#d8a06a', 1, '#8a5a2a']); x.fillRect(tb0, tt - H * 0.015, tb1 - tb0, H * 0.035);
    var hx = W * 0.14, hy = tt - H * 0.015;   // Hammer
    x.fillStyle = '#a8743a'; x.fillRect(hx, hy - u * 0.012, u * 0.12, u * 0.012);
    x.fillStyle = '#8a929c'; x.fillRect(hx + u * 0.1, hy - u * 0.03, u * 0.03, u * 0.03); x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(hx + u * 0.1, hy - u * 0.03, u * 0.03, u * 0.006);
    var ox = W * 0.36, oy = tt - H * 0.015;   // Ölkännchen
    x.fillStyle = '#c8402a'; x.beginPath(); x.ellipse(ox, oy - u * 0.02, u * 0.03, u * 0.02, 0, 0, 6.2832); x.fill(); x.fillRect(ox - u * 0.03, oy - u * 0.02, u * 0.06, u * 0.02);
    x.strokeStyle = '#8a929c'; x.lineWidth = Math.max(1.5, u * 0.005); x.beginPath(); x.moveTo(ox + u * 0.02, oy - u * 0.035); x.lineTo(ox + u * 0.07, oy - u * 0.075); x.stroke();
    var gbx = W * 0.6, gby = tt - H * 0.015;   // leuchtende Glühbirne – die Erfindung!
    x.fillStyle = '#5a3a22'; x.fillRect(gbx - u * 0.035, gby - u * 0.012, u * 0.07, u * 0.012);
    x.fillStyle = '#c8962a'; x.fillRect(gbx - u * 0.014, gby - u * 0.04, u * 0.028, u * 0.028);
    leuchten(x, gbx, gby - u * 0.07, u * 0.16, '255,230,140', 0.75);
    x.fillStyle = 'rgba(255,250,220,.9)'; x.beginPath(); x.arc(gbx, gby - u * 0.068, u * 0.03, 0, 6.2832); x.fill();
    x.strokeStyle = '#e8902a'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(gbx - u * 0.01, gby - u * 0.045); x.lineTo(gbx - u * 0.01, gby - u * 0.07); x.lineTo(gbx, gby - u * 0.06); x.lineTo(gbx + u * 0.01, gby - u * 0.07); x.lineTo(gbx + u * 0.01, gby - u * 0.045); x.stroke();
    var jx = W * 0.72, jy = tt - H * 0.015;   // Glas mit Schrauben
    x.fillStyle = 'rgba(200,230,240,.35)'; x.fillRect(jx - u * 0.025, jy - u * 0.06, u * 0.05, u * 0.06);
    x.fillStyle = '#9aa2ac'; for (k = 0; k < 9; k++) { x.beginPath(); x.arc(jx - u * 0.018 + (k % 3) * u * 0.018, jy - u * 0.008 - Math.floor(k / 3) * u * 0.012, u * 0.006, 0, 6.2832); x.fill(); }
    x.fillStyle = '#c8962a'; x.fillRect(jx - u * 0.028, jy - u * 0.066, u * 0.056, u * 0.01);
    var lx = W * 0.46, ly = H * 0.06;   // Hängelampe mit Lichtkegel
    x.strokeStyle = '#1a1a1a'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(lx, 0); x.lineTo(lx, ly); x.stroke();
    var lg = x.createLinearGradient(lx, ly, lx, tt); lg.addColorStop(0, 'rgba(255,230,160,.3)'); lg.addColorStop(1, 'rgba(255,230,160,0)');
    x.fillStyle = lg; x.beginPath(); x.moveTo(lx - u * 0.05, ly + u * 0.04); x.lineTo(lx + u * 0.05, ly + u * 0.04); x.lineTo(lx + u * 0.3, tt); x.lineTo(lx - u * 0.3, tt); x.closePath(); x.fill();
    x.fillStyle = verlauf(x, ly, ly + u * 0.05, [0, '#3a7a4a', 1, '#1a4a2a']); x.beginPath(); x.moveTo(lx - u * 0.02, ly); x.lineTo(lx + u * 0.02, ly); x.lineTo(lx + u * 0.065, ly + u * 0.045); x.lineTo(lx - u * 0.065, ly + u * 0.045); x.closePath(); x.fill();
    leuchten(x, lx, ly + u * 0.05, u * 0.1, '255,230,160', 0.8); x.fillStyle = '#fff8d8'; x.beginPath(); x.arc(lx, ly + u * 0.046, u * 0.014, 0, 3.1416); x.fill();
  };
  KULISSE.alm = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i, k, sy = H * 0.36, lt = sy + H * 0.012, ey = H * 0.5;
    x.fillStyle = verlauf(x, 0, sy, [0, '#3a8ae8', 0.7, '#9ad0ff', 1, '#e0f2ff']); x.fillRect(0, 0, W, H);
    sonneMalen(x, W * 0.82, H * 0.07, u * 0.04);
    wolkeMalen(x, W * 0.2, H * 0.08, u * 0.03); wolkeMalen(x, W * 0.6, H * 0.13, u * 0.025);
    function gipfel() { bergeMalen(x, W, sy, H * 0.2, '#9aa8bc', '#5a6a80', zufallsFolge(4711), 1, 1); }
    function vorberge() { bergeMalen(x, W, sy + H * 0.01, H * 0.09, '#4a7a5a', '#2a5a3a', zufallsFolge(815), 1, 0); }
    gipfel(); vorberge();
    for (i = 0; i < 26; i++) tanneMalen(x, rnd() * W, sy + H * (0.006 + rnd() * 0.006), H * (0.02 + rnd() * 0.015), 'rgba(20,60,35,.92)');
    wasserMalen(x, W, lt, ey, '#5ac4d0', '#2a8a9a', rnd, 0.3);   // Bergsee
    x.save(); x.beginPath(); x.rect(0, lt, W, ey - lt); x.clip(); x.globalAlpha = 0.32; x.translate(0, 2 * lt); x.scale(1, -1); gipfel(); vorberge(); x.restore();   // Spiegelbild
    x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 1; for (k = 0; k < 14; k++) { var wy = lt + rnd() * (ey - lt), wx = rnd() * W; x.beginPath(); x.moveTo(wx, wy); x.lineTo(wx + u * (0.02 + rnd() * 0.04), wy); x.stroke(); }
    x.fillStyle = verlauf(x, ey - H * 0.01, H, [0, '#9ad060', 0.2, '#7ab84a', 1, '#3a7a2a']);   // Wiese mit welligem Ufer
    x.beginPath(); x.moveTo(0, H); x.lineTo(0, ey); for (var px = 0; px <= W + 20; px += 20) x.lineTo(px, ey - Math.sin(px / W * 7) * H * 0.006); x.lineTo(W, H); x.closePath(); x.fill();
    function huette(cx, yB, b) { // Almhütte mit Geranien
      var h = b * 0.5, s;
      x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.ellipse(cx, yB, b * 0.62, b * 0.05, 0, 0, 6.2832); x.fill();
      x.fillStyle = '#9a9a96'; x.fillRect(cx - b / 2, yB - h * 0.3, b, h * 0.3);
      x.fillStyle = 'rgba(255,255,255,.22)'; for (s = 0; s < 8; s++) x.fillRect(cx - b / 2 + (s % 4) * b * 0.25 + (s > 3 ? b * 0.12 : 0) + 2, yB - h * (s > 3 ? 0.14 : 0.28), b * 0.2, h * 0.1);
      x.fillStyle = verlauf(x, yB - h, yB - h * 0.3, [0, '#9a5a2a', 1, '#6a3a18']); x.fillRect(cx - b / 2, yB - h, b, h * 0.7);
      x.strokeStyle = 'rgba(40,20,5,.4)'; x.lineWidth = 1; for (s = 1; s < 6; s++) { x.beginPath(); x.moveTo(cx - b / 2, yB - h + s * h * 0.12); x.lineTo(cx + b / 2, yB - h + s * h * 0.12); x.stroke(); }
      [-0.27, 0.27].forEach(function (d) {
        var wx = cx + d * b, wy = yB - h * 0.78, ww = b * 0.14, wh = h * 0.28;
        x.fillStyle = '#2a6a3a'; x.fillRect(wx - ww * 1.05, wy, ww * 0.45, wh); x.fillRect(wx + ww * 0.6, wy, ww * 0.45, wh);
        x.fillStyle = '#ffe8a0'; x.fillRect(wx - ww / 2, wy, ww, wh); x.fillStyle = '#6a3a18'; x.fillRect(wx - 1, wy, 2, wh); x.fillRect(wx - ww / 2, wy + wh / 2 - 1, ww, 2);
        x.fillStyle = '#5a3416'; x.fillRect(wx - ww * 0.7, wy + wh, ww * 1.4, h * 0.07);
        for (var g = 0; g < 5; g++) { x.fillStyle = g % 2 ? '#e8283a' : '#ff5a6a'; x.beginPath(); x.arc(wx - ww * 0.55 + g * ww * 0.28, wy + wh - h * 0.005, Math.max(1.5, b * 0.018), 0, 6.2832); x.fill(); }
      });
      x.fillStyle = '#4a2a12'; x.fillRect(cx - b * 0.07, yB - h * 0.55, b * 0.14, h * 0.55);
      x.fillStyle = '#d8a23a'; x.beginPath(); x.arc(cx + b * 0.04, yB - h * 0.28, Math.max(1, b * 0.01), 0, 6.2832); x.fill();
      x.fillStyle = '#9a9a96'; x.fillRect(cx + b * 0.25, yB - h - b * 0.26, b * 0.08, b * 0.14);
      x.fillStyle = '#5a4a40'; x.beginPath(); x.moveTo(cx - b * 0.64, yB - h + 2); x.lineTo(cx, yB - h - b * 0.3); x.lineTo(cx + b * 0.64, yB - h + 2); x.closePath(); x.fill();
      x.strokeStyle = '#8a6a50'; x.lineWidth = Math.max(1.5, b * 0.02); x.beginPath(); x.moveTo(cx - b * 0.64, yB - h + 2); x.lineTo(cx, yB - h - b * 0.3); x.lineTo(cx + b * 0.64, yB - h + 2); x.stroke();
    }
    huette(W * 0.74, H * 0.58, u * 0.26);
    tanneMalen(x, W * 0.06, H * 0.64, H * 0.22, '#1e5a32'); tanneMalen(x, W * 0.16, H * 0.6, H * 0.15, '#2a6a3a'); tanneMalen(x, W * 0.95, H * 0.62, H * 0.2, '#1e5a32');
    function edelweiss(cx, cy, r) { x.fillStyle = '#f8f8f0'; for (var p = 0; p < 7; p++) { var a = p * 0.8976; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6, r * 0.5, r * 0.22, a, 0, 6.2832); x.fill(); } x.fillStyle = '#e8e0a0'; x.beginPath(); x.arc(cx, cy, r * 0.32, 0, 6.2832); x.fill(); }
    function enzian(cx, cy, r) { x.strokeStyle = '#2a7a2a'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx, cy + r * 0.8); x.stroke(); x.fillStyle = '#2a4ad8'; x.beginPath(); x.moveTo(cx - r * 0.5, cy - r); x.lineTo(cx + r * 0.5, cy - r); x.lineTo(cx + r * 0.25, cy); x.lineTo(cx - r * 0.25, cy); x.closePath(); x.fill(); }
    for (i = 0; i < 16; i++) { var bx = rnd() * W, by = H * (0.62 + rnd() * 0.3), br = u * (0.01 + rnd() * 0.008); if (i % 2) edelweiss(bx, by, br); else enzian(bx, by, br); }
    x.strokeStyle = '#7a5230'; x.lineCap = 'round';   // Holzzaun
    var zy = H * 0.66;
    x.lineWidth = Math.max(2, u * 0.008); x.beginPath(); x.moveTo(0, zy - H * 0.035); x.lineTo(W * 0.42, zy - H * 0.04); x.moveTo(0, zy - H * 0.015); x.lineTo(W * 0.42, zy - H * 0.02); x.stroke();
    x.lineWidth = Math.max(2.5, u * 0.01); for (var zx = W * 0.02; zx < W * 0.43; zx += u * 0.07) { x.beginPath(); x.moveTo(zx, zy); x.lineTo(zx, zy - H * 0.055); x.stroke(); }
  };
  KULISSE.flamingo = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i, k, hz = H * 0.4, uf = H * 0.78;
    x.fillStyle = verlauf(x, 0, hz, [0, '#3a2a6a', 0.45, '#c8507a', 0.8, '#ff9a6a', 1, '#ffd08a']); x.fillRect(0, 0, W, H);
    sterneMalen(x, W, H * 0.12, 18, rnd, 0.6);
    sonneMalen(x, W * 0.5, hz - u * 0.03, u * 0.09, '255,170,90');
    x.fillStyle = 'rgba(255,190,200,.45)'; for (i = 0; i < 5; i++) { x.beginPath(); x.ellipse(W * (0.15 + rnd() * 0.7), H * (0.12 + i * 0.045), u * (0.12 + rnd() * 0.1), u * 0.008, 0, 0, 6.2832); x.fill(); }
    bergeMalen(x, W, hz, H * 0.045, '#7a3a6a', '#5a2a5a', rnd, 0);
    function akazie(cx, yB, h) { x.fillStyle = '#4a2048'; x.fillRect(cx - h * 0.025, yB - h * 0.7, h * 0.05, h * 0.7); x.beginPath(); x.ellipse(cx, yB - h * 0.75, h * 0.42, h * 0.1, 0, 0, 6.2832); x.fill(); x.beginPath(); x.ellipse(cx - h * 0.15, yB - h * 0.82, h * 0.22, h * 0.07, 0, 0, 6.2832); x.fill(); }
    akazie(W * 0.12, hz + 1, H * 0.07); akazie(W * 0.84, hz + 1, H * 0.05); akazie(W * 0.92, hz + 1, H * 0.035);
    wasserMalen(x, W, hz, uf, '#f098b0', '#6a4a8a', rnd, 0.45);
    for (k = 0; k < 14; k++) { var gy = hz + (uf - hz) * Math.pow(k / 14, 1.3) + 2, gw = u * (0.09 - k * 0.004) * (0.6 + rnd() * 0.6); x.fillStyle = 'rgba(255,225,160,' + (0.7 - k * 0.04) + ')'; x.beginPath(); x.ellipse(W * 0.5 + (rnd() - 0.5) * u * 0.04, gy, gw, Math.max(1, u * 0.004), 0, 0, 6.2832); x.fill(); }   // Glitzerbahn der Sonne
    boden(x, W, uf, H, '#b87a6a', '#5a3a3a');
    x.fillStyle = verlauf(x, uf - H * 0.01, uf + H * 0.015, [0, 'rgba(184,122,106,0)', 1, 'rgba(184,122,106,1)']); x.fillRect(0, uf - H * 0.01, W, H * 0.025);
    function flamingo(cx, yW, h, d, einBein) { // steht im Wasser, Hals in S-Form
      var by = yW - h * 0.62;
      x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 1; x.beginPath(); x.ellipse(cx, yW, h * 0.09, h * 0.018, 0, 0, 6.2832); x.stroke();
      x.fillStyle = 'rgba(240,110,140,.22)'; x.beginPath(); x.ellipse(cx, yW + h * 0.1, h * 0.17, h * 0.07, 0, 0, 6.2832); x.fill();
      x.strokeStyle = '#e87896'; x.lineWidth = Math.max(1, h * 0.022); x.lineCap = 'round'; x.lineJoin = 'round';
      x.beginPath(); x.moveTo(cx, by + h * 0.06); x.lineTo(cx, yW); x.stroke();
      if (einBein) { x.beginPath(); x.moveTo(cx + d * h * 0.02, by + h * 0.07); x.lineTo(cx - d * h * 0.09, by + h * 0.22); x.lineTo(cx + d * h * 0.01, by + h * 0.3); x.stroke(); }
      else { x.beginPath(); x.moveTo(cx + d * h * 0.05, by + h * 0.06); x.lineTo(cx + d * h * 0.07, yW); x.stroke(); }
      x.fillStyle = '#d85a7a'; x.beginPath(); x.moveTo(cx - d * h * 0.14, by - h * 0.02); x.lineTo(cx - d * h * 0.3, by + h * 0.03); x.lineTo(cx - d * h * 0.13, by + h * 0.07); x.closePath(); x.fill();
      var g = x.createRadialGradient(cx - d * h * 0.04, by - h * 0.05, h * 0.02, cx, by, h * 0.22); g.addColorStop(0, '#ffd6e0'); g.addColorStop(1, '#f0668a');
      x.fillStyle = g; x.beginPath(); x.ellipse(cx, by, h * 0.2, h * 0.1, -d * 0.12, 0, 6.2832); x.fill();
      x.fillStyle = 'rgba(200,40,80,.4)'; x.beginPath(); x.ellipse(cx - d * h * 0.04, by + h * 0.005, h * 0.12, h * 0.05, -d * 0.12, 0, 6.2832); x.fill();
      x.strokeStyle = '#f48aa4'; x.lineWidth = h * 0.045;
      x.beginPath(); x.moveTo(cx + d * h * 0.15, by - h * 0.03); x.bezierCurveTo(cx + d * h * 0.32, by - h * 0.2, cx, by - h * 0.3, cx + d * h * 0.1, by - h * 0.5); x.stroke();
      var hx = cx + d * h * 0.12, hy = by - h * 0.52;
      x.fillStyle = '#f8a2b6'; x.beginPath(); x.arc(hx, hy, h * 0.042, 0, 6.2832); x.fill();
      x.fillStyle = '#f6f0e6'; x.beginPath(); x.moveTo(hx + d * h * 0.03, hy - h * 0.018); x.quadraticCurveTo(hx + d * h * 0.11, hy - h * 0.005, hx + d * h * 0.1, hy + h * 0.055); x.lineTo(hx + d * h * 0.03, hy + h * 0.02); x.closePath(); x.fill();
      x.fillStyle = '#1a1a1a'; x.beginPath(); x.moveTo(hx + d * h * 0.098, hy + h * 0.02); x.lineTo(hx + d * h * 0.1, hy + h * 0.055); x.lineTo(hx + d * h * 0.072, hy + h * 0.038); x.closePath(); x.fill();
      x.beginPath(); x.arc(hx + d * h * 0.005, hy - h * 0.008, Math.max(0.8, h * 0.008), 0, 6.2832); x.fill();
    }
    [[0.56, 0.52, 0.11, 1, 1], [0.4, 0.56, 0.16, -1, 0], [0.86, 0.56, 0.14, 1, 0], [0.22, 0.62, 0.22, 1, 1], [0.7, 0.64, 0.24, -1, 1]].forEach(function (f) { flamingo(W * f[0], H * f[1], H * f[2], f[3], f[4]); });
    function schilf(cx, yB, h, neig) {
      x.strokeStyle = '#3a5a2a'; x.lineWidth = Math.max(1.2, h * 0.02); x.lineCap = 'round';
      x.beginPath(); x.moveTo(cx, yB); x.quadraticCurveTo(cx + neig * h * 0.1, yB - h * 0.6, cx + neig * h * 0.2, yB - h); x.stroke();
      x.fillStyle = '#6a3a1e'; x.beginPath(); x.ellipse(cx + neig * h * 0.17, yB - h * 0.86, h * 0.035, h * 0.1, neig * 0.15, 0, 6.2832); x.fill();
    }
    function blatt(cx, yB, h, neig) { x.fillStyle = '#4a7a3a'; x.beginPath(); x.moveTo(cx - h * 0.02, yB); x.quadraticCurveTo(cx + neig * h * 0.2, yB - h * 0.6, cx + neig * h * 0.45, yB - h); x.quadraticCurveTo(cx + neig * h * 0.15, yB - h * 0.5, cx + h * 0.02, yB); x.closePath(); x.fill(); }
    for (i = 0; i < 7; i++) { schilf(W * (0.01 + i * 0.025), uf + H * 0.03, H * (0.14 + rnd() * 0.08), 0.3 + rnd() * 0.4); blatt(W * (0.02 + i * 0.03), uf + H * 0.04, H * (0.1 + rnd() * 0.06), 0.4 + rnd() * 0.5); }
    for (i = 0; i < 6; i++) { schilf(W * (0.99 - i * 0.025), uf + H * 0.03, H * (0.13 + rnd() * 0.08), -0.3 - rnd() * 0.4); blatt(W * (0.98 - i * 0.03), uf + H * 0.04, H * (0.1 + rnd() * 0.06), -0.4 - rnd() * 0.5); }
    x.strokeStyle = 'rgba(60,30,60,.7)'; x.lineWidth = 1.5;   // Vögel am Himmel
    for (i = 0; i < 4; i++) { var vx = W * (0.25 + i * 0.12), vy = H * (0.18 + (i % 2) * 0.03), vs = u * 0.015; x.beginPath(); x.moveTo(vx - vs, vy - vs * 0.4); x.quadraticCurveTo(vx - vs * 0.4, vy - vs * 0.6, vx, vy); x.quadraticCurveTo(vx + vs * 0.4, vy - vs * 0.6, vx + vs, vy - vs * 0.4); x.stroke(); }
  };
  KULISSE.weihnacht = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i, k, gy = H * 0.44;
    x.fillStyle = verlauf(x, 0, gy, [0, '#0a1230', 0.6, '#1c2a5c', 1, '#3a3a70']); x.fillRect(0, 0, W, H);
    sterneMalen(x, W, H * 0.28, 70, rnd);
    mondMalen(x, W * 0.86, H * 0.1, u * 0.035);
    var kx = W * 0.3, kb = u * 0.07, kh = H * 0.2;   // Kirchturm (hinter den Häusern)
    x.fillStyle = '#d8ccb8'; x.fillRect(kx - kb / 2, gy - kh, kb, kh);
    x.fillStyle = '#3a5a4a'; x.beginPath(); x.moveTo(kx - kb * 0.6, gy - kh); x.lineTo(kx, gy - kh - kb * 1.8); x.lineTo(kx + kb * 0.6, gy - kh); x.closePath(); x.fill();
    x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.moveTo(kx, gy - kh - kb * 1.8); x.lineTo(kx - kb * 0.18, gy - kh - kb * 1.25); x.lineTo(kx + kb * 0.05, gy - kh - kb * 1.35); x.closePath(); x.fill();
    x.fillStyle = '#ffd84a'; x.beginPath(); x.arc(kx, gy - kh - kb * 1.86, kb * 0.08, 0, 6.2832); x.fill();
    x.fillStyle = '#ffe9a8'; x.beginPath(); x.arc(kx, gy - kh * 0.78, kb * 0.24, 0, 6.2832); x.fill();
    x.strokeStyle = '#3a2a1a'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(kx, gy - kh * 0.78); x.lineTo(kx, gy - kh * 0.78 - kb * 0.16); x.moveTo(kx, gy - kh * 0.78); x.lineTo(kx + kb * 0.12, gy - kh * 0.78); x.stroke();
    leuchten(x, kx, gy - kh * 0.45, kb, '255,210,120', 0.4); x.fillStyle = '#ffd88a'; x.fillRect(kx - kb * 0.12, gy - kh * 0.55, kb * 0.24, kh * 0.16);
    var WF = ['#f4e4c8', '#e8d0b0', '#f8ecd8', '#e0c8a8'], DF = ['#7a2a22', '#5a2a1a', '#8a3a2a'];
    for (i = 0; i < 8; i++) {   // Fachwerkhäuser mit Schnee auf den Dächern
      var hb = u * (0.12 + rnd() * 0.05), hh = H * (0.07 + rnd() * 0.05), hx = W * (i / 7) + (rnd() - 0.5) * u * 0.04, hy = gy + H * 0.005;
      hausMalen(x, hx, hy, hb, hh, WF[i % 4], DF[i % 3], '255,210,120', rnd);
      x.strokeStyle = 'rgba(90,50,30,.55)'; x.lineWidth = Math.max(1, hb * 0.03);
      x.beginPath(); x.moveTo(hx - hb / 2, hy - hh * 0.5); x.lineTo(hx + hb / 2, hy - hh * 0.5); x.moveTo(hx - hb / 2, hy - hh); x.lineTo(hx - hb / 2 + hb * 0.25, hy - hh * 0.5); x.moveTo(hx + hb / 2, hy - hh); x.lineTo(hx + hb / 2 - hb * 0.25, hy - hh * 0.5); x.stroke();
      x.fillStyle = 'rgba(250,252,255,.95)';
      x.beginPath(); x.moveTo(hx - hb * 0.62, hy - hh); x.lineTo(hx, hy - hh - hb * 0.55); x.lineTo(hx + hb * 0.62, hy - hh); x.lineTo(hx + hb * 0.5, hy - hh - hb * 0.08); x.lineTo(hx, hy - hh - hb * 0.42); x.lineTo(hx - hb * 0.5, hy - hh - hb * 0.08); x.closePath(); x.fill();
    }
    boden(x, W, gy, H, '#eef4ff', '#b0c0dc');   // Schnee
    x.fillStyle = 'rgba(160,180,220,.35)'; for (i = 0; i < 10; i++) { x.beginPath(); x.ellipse(rnd() * W, gy + H * (0.03 + rnd() * 0.4), u * (0.08 + rnd() * 0.1), H * 0.008, 0, 0, 6.2832); x.fill(); }
    var tx = W * 0.5, tyB = gy + H * 0.05, th = H * 0.3;   // großer Weihnachtsbaum
    x.fillStyle = '#5a3a1a'; x.fillRect(tx - th * 0.03, tyB - th * 0.08, th * 0.06, th * 0.08);
    for (k = 0; k < 4; k++) {
      var y0 = tyB - th * 0.06 - k * th * 0.2, b = th * (0.34 - k * 0.065);
      x.fillStyle = verlauf(x, y0 - th * 0.3, y0, [0, '#2a7a3e', 1, '#14482a']);
      x.beginPath(); x.moveTo(tx - b, y0); x.lineTo(tx, y0 - th * 0.32); x.lineTo(tx + b, y0); x.closePath(); x.fill();
      x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.moveTo(tx - b, y0); x.quadraticCurveTo(tx, y0 - th * 0.04, tx + b, y0); x.quadraticCurveTo(tx, y0 + th * 0.015, tx - b, y0); x.fill();
    }
    var KF = ['#e8283a', '#ffd23a', '#3a8ae8', '#c84ad8', '#ff8a2a'];
    for (k = 0; k < 22; k++) {
      var q = rnd(), yy = tyB - th * 0.1 - q * th * 0.75, ww = th * 0.3 * (1 - q * 0.85), xx = tx + (rnd() - 0.5) * 2 * ww * 0.8;
      if (k % 2) { leuchten(x, xx, yy, th * 0.04, '255,230,150', 0.8); x.fillStyle = '#fff6c8'; x.beginPath(); x.arc(xx, yy, Math.max(1, th * 0.006), 0, 6.2832); x.fill(); }
      else { var kr = th * 0.022, kg = x.createRadialGradient(xx - kr * 0.35, yy - kr * 0.35, kr * 0.1, xx, yy, kr); kg.addColorStop(0, '#fff'); kg.addColorStop(0.35, KF[(k / 2) % KF.length]); kg.addColorStop(1, 'rgba(0,0,0,.5)'); x.fillStyle = kg; x.beginPath(); x.arc(xx, yy, kr, 0, 6.2832); x.fill(); }
    }
    var sx = tx, sy = tyB - th * 0.99;
    leuchten(x, sx, sy, th * 0.16, '255,220,100', 0.8);
    x.fillStyle = '#ffd84a'; x.beginPath(); for (k = 0; k < 10; k++) { var a = k * 0.6283 - 1.5708, rr = k % 2 ? th * 0.022 : th * 0.055; x.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } x.closePath(); x.fill();
    function stern(cx, cy, r, f) { x.fillStyle = f; x.beginPath(); for (var z = 0; z < 10; z++) { var a = z * 0.6283 - 1.5708, rr = z % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); }
    function bude(cx, yB, b, dach) { // Marktbude mit Lebkuchenherzen, Lichterkette und Schnee
      var h = b * 0.5, s;
      x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(cx, yB, b * 0.6, b * 0.05, 0, 0, 6.2832); x.fill();
      x.fillStyle = verlauf(x, yB - h, yB, [0, '#8a5a2e', 1, '#5a3418']); x.fillRect(cx - b / 2, yB - h, b, h);
      x.strokeStyle = 'rgba(40,20,5,.35)'; x.lineWidth = 1; for (s = 1; s < 8; s++) { x.beginPath(); x.moveTo(cx - b / 2 + s * b / 8, yB - h * 0.4); x.lineTo(cx - b / 2 + s * b / 8, yB); x.stroke(); }
      var ox = cx - b * 0.42, oy = yB - h * 0.95, ow = b * 0.84, oh = h * 0.5;
      x.fillStyle = verlauf(x, oy, oy + oh, [0, '#ffe0a0', 1, '#f0a050']); x.fillRect(ox, oy, ow, oh);
      leuchten(x, cx, oy + oh * 0.5, b * 0.6, '255,200,120', 0.45);
      for (var w = 0; w < 6; w++) {
        var wx = ox + ow * (w + 0.5) / 6, wy = oy + oh * 0.72;
        x.fillStyle = '#8a4a1e'; x.beginPath(); x.moveTo(wx, wy + b * 0.035); x.bezierCurveTo(wx - b * 0.06, wy - b * 0.005, wx - b * 0.03, wy - b * 0.045, wx, wy - b * 0.018); x.bezierCurveTo(wx + b * 0.03, wy - b * 0.045, wx + b * 0.06, wy - b * 0.005, wx, wy + b * 0.035); x.fill();
        x.strokeStyle = w % 2 ? '#fff' : '#ff8ab0'; x.lineWidth = 0.9; x.stroke();
      }
      x.fillStyle = '#c89a5a'; x.fillRect(cx - b * 0.48, yB - h * 0.47, b * 0.96, h * 0.07);
      x.fillStyle = dach; x.beginPath(); x.moveTo(cx - b * 0.62, yB - h * 0.92); x.lineTo(cx - b * 0.5, yB - h * 1.35); x.lineTo(cx + b * 0.5, yB - h * 1.35); x.lineTo(cx + b * 0.62, yB - h * 0.92); x.closePath(); x.fill();
      x.fillStyle = 'rgba(255,255,255,.18)';
      for (s = 1; s < 6; s += 2) { x.beginPath(); x.moveTo(cx - b * 0.62 + s * b * 0.207, yB - h * 0.92); x.lineTo(cx - b * 0.5 + s * b * 0.167, yB - h * 1.35); x.lineTo(cx - b * 0.5 + (s + 1) * b * 0.167, yB - h * 1.35); x.lineTo(cx - b * 0.62 + (s + 1) * b * 0.207, yB - h * 0.92); x.closePath(); x.fill(); }
      x.fillStyle = '#fbfdff'; rundRecht(x, cx - b * 0.53, yB - h * 1.45, b * 1.06, h * 0.14, h * 0.07, h * 0.07); x.fill();
      for (s = 0; s < 9; s++) { var lx = cx - b * 0.58 + s * b * 0.145; leuchten(x, lx, yB - h * 0.9, b * 0.05, s % 2 ? '255,90,90' : '255,220,100', 0.8); x.fillStyle = s % 2 ? '#ff8080' : '#ffe680'; x.beginPath(); x.arc(lx, yB - h * 0.9, Math.max(1.2, b * 0.012), 0, 6.2832); x.fill(); }
      x.fillStyle = '#f6ecd8'; x.fillRect(cx - b * 0.16, yB - h * 1.32, b * 0.32, h * 0.12);
      stern(cx, yB - h * 1.26, h * 0.05, '#d8302a');
    }
    bude(W * 0.17, H * 0.6, u * 0.3, '#c8283a'); bude(W * 0.83, H * 0.6, u * 0.3, '#2a7a3e');
    var LK = ['255,90,90', '255,220,100', '120,220,140', '120,170,255'];
    lichterketteMalen(x, -10, H * 0.06, W * 0.5, H * 0.05, H * 0.04, LK, rnd); lichterketteMalen(x, W * 0.5, H * 0.05, W + 10, H * 0.07, H * 0.04, LK, rnd);
    punkteMalen(x, W, 0, H, 60, rnd, 'schnee');
  };
  KULISSE.gras = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i, k;
    x.fillStyle = verlauf(x, 0, H, [0, '#7ccaf0', 0.35, '#c8ecd0', 0.6, '#9ad070', 1, '#3a7a2a']); x.fillRect(0, 0, W, H);
    sonneMalen(x, W * 0.8, H * 0.08, u * 0.06);
    for (i = 0; i < 12; i++) { var bx = rnd() * W, by = rnd() * H * 0.5, br = u * (0.02 + rnd() * 0.05); x.fillStyle = 'rgba(255,255,230,' + (0.12 + rnd() * 0.15) + ')'; x.beginPath(); x.arc(bx, by, br, 0, 6.2832); x.fill(); }   // weiche Lichtflecken
    function halm(cx, yB, h, b, neig, f1, f2) {
      var tx = cx + neig * h, ty = yB - h, g = x.createLinearGradient(cx - b, 0, cx + b, 0); g.addColorStop(0, f2); g.addColorStop(0.5, f1); g.addColorStop(1, f2);
      x.fillStyle = g; x.beginPath(); x.moveTo(cx - b, yB); x.quadraticCurveTo(cx - b * 0.5 + neig * h * 0.25, yB - h * 0.6, tx, ty); x.quadraticCurveTo(cx + b * 0.5 + neig * h * 0.35, yB - h * 0.55, cx + b, yB); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = Math.max(0.7, b * 0.14); x.beginPath(); x.moveTo(cx, yB); x.quadraticCurveTo(cx + neig * h * 0.3, yB - h * 0.6, tx, ty); x.stroke();
      return [cx + neig * h * 0.55, yB - h * 0.62];
    }
    function tropfen(cx, cy, r) { // Tautropfen mit Glanz
      var g = x.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.05, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.4, 'rgba(200,240,255,.45)'); g.addColorStop(1, 'rgba(120,190,220,.65)');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.fill();
      x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.arc(cx - r * 0.35, cy - r * 0.38, r * 0.22, 0, 6.2832); x.fill();
    }
    for (i = 0; i < 34; i++) halm(rnd() * W, H * 0.62, H * (0.22 + rnd() * 0.3), u * (0.008 + rnd() * 0.008), (rnd() - 0.5) * 0.5, '#b4dc96', '#86b86a');
    var px = W * 0.22, py = H * 0.2, pr = u * 0.08;   // Pusteblume
    x.strokeStyle = '#7aa85a'; x.lineWidth = Math.max(2, u * 0.008); x.beginPath(); x.moveTo(px + u * 0.03, H * 0.62); x.quadraticCurveTo(px + u * 0.05, H * 0.4, px, py); x.stroke();
    leuchten(x, px, py, pr * 1.6, '255,255,255', 0.35);
    x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 0.8; x.fillStyle = 'rgba(255,255,255,.85)';
    for (k = 0; k < 40; k++) { var a = k / 40 * 6.2832, ex = px + Math.cos(a) * pr, ey = py + Math.sin(a) * pr; x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke(); x.beginPath(); x.arc(ex, ey, Math.max(1, pr * 0.06), 0, 6.2832); x.fill(); }
    x.fillStyle = '#c8b890'; x.beginPath(); x.arc(px, py, pr * 0.1, 0, 6.2832); x.fill();
    var dx = W * 0.72, dy = H * 0.26, dr = u * 0.11;   // Gänseblümchen
    x.strokeStyle = '#5a9a3a'; x.lineWidth = Math.max(3, u * 0.012); x.beginPath(); x.moveTo(dx - u * 0.04, H * 0.66); x.quadraticCurveTo(dx - u * 0.06, H * 0.45, dx, dy); x.stroke();
    x.fillStyle = '#5a9a3a'; x.beginPath(); x.ellipse(dx - u * 0.07, H * 0.5, u * 0.05, u * 0.016, -0.6, 0, 6.2832); x.fill();
    for (k = 0; k < 22; k++) {
      x.save(); x.translate(dx, dy); x.rotate(k / 22 * 6.2832);
      var pg = x.createLinearGradient(0, 0, dr, 0); pg.addColorStop(0, '#ffffff'); pg.addColorStop(0.75, '#fff6fa'); pg.addColorStop(1, '#ff9ab8');
      x.fillStyle = pg; x.beginPath(); x.ellipse(dr * 0.55, 0, dr * 0.48, dr * 0.1, 0, 0, 6.2832); x.fill(); x.restore();
    }
    var mg = x.createRadialGradient(dx - dr * 0.08, dy - dr * 0.08, dr * 0.02, dx, dy, dr * 0.28); mg.addColorStop(0, '#fff4a0'); mg.addColorStop(1, '#f0b020');
    x.fillStyle = mg; x.beginPath(); x.arc(dx, dy, dr * 0.26, 0, 6.2832); x.fill();
    x.fillStyle = 'rgba(200,120,0,.4)'; for (k = 0; k < 14; k++) { var ma = rnd() * 6.28, md = rnd() * dr * 0.2; x.beginPath(); x.arc(dx + Math.cos(ma) * md, dy + Math.sin(ma) * md, dr * 0.02, 0, 6.2832); x.fill(); }
    tropfen(dx + dr * 0.55, dy + dr * 0.3, u * 0.014);
    for (i = 0; i < 24; i++) { var tp = halm(rnd() * W, H * 0.7, H * (0.2 + rnd() * 0.25), u * (0.012 + rnd() * 0.01), (rnd() - 0.5) * 0.6, '#7cc05a', '#4a8a34'); if (i % 4 === 0) tropfen(tp[0], tp[1], u * (0.008 + rnd() * 0.008)); }
    boden(x, W, H * 0.7, H, '#5a9a3a', '#2a5a1a');
    var lx = W * 0.3, ly = H * 0.6, lr = u * 0.19;   // Blatt mit Marienkäfer
    x.save(); x.translate(lx, ly); x.rotate(-0.25);
    x.shadowColor = 'rgba(20,60,10,.45)'; x.shadowBlur = lr * 0.15; x.shadowOffsetY = lr * 0.06;
    x.fillStyle = verlauf(x, -lr * 0.4, lr * 0.4, [0, '#d4f58a', 1, '#5aaa30']); x.beginPath(); x.moveTo(-lr, 0); x.quadraticCurveTo(0, -lr * 0.55, lr, 0); x.quadraticCurveTo(0, lr * 0.55, -lr, 0); x.fill();
    x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0; x.strokeStyle = 'rgba(40,100,20,.7)'; x.lineWidth = 1.5; x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-lr, 0); x.lineTo(lr * 0.9, 0);
    for (k = 1; k < 5; k++) { var vx = -lr + k * lr * 0.38; x.moveTo(vx, 0); x.lineTo(vx + lr * 0.18, -lr * 0.2); x.moveTo(vx, 0); x.lineTo(vx + lr * 0.18, lr * 0.2); }
    x.stroke(); x.restore();
    function kaefer(cx, cy, r, rot) { // Marienkäfer
      x.save(); x.translate(cx, cy); x.rotate(rot);
      x.strokeStyle = '#1a1a1a'; x.lineWidth = Math.max(0.8, r * 0.08);
      for (var b = -1; b <= 1; b++) { x.beginPath(); x.moveTo(b * r * 0.4, -r * 0.5); x.lineTo(b * r * 0.5 - r * 0.25, -r * 1.05); x.moveTo(b * r * 0.4, r * 0.5); x.lineTo(b * r * 0.5 - r * 0.25, r * 1.05); x.stroke(); }
      x.fillStyle = '#1a1a1a'; x.beginPath(); x.arc(r * 0.95, 0, r * 0.42, 0, 6.2832); x.fill();
      var kg = x.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r); kg.addColorStop(0, '#ff8a7a'); kg.addColorStop(0.5, '#e8221a'); kg.addColorStop(1, '#9a0a0a');
      x.fillStyle = kg; x.beginPath(); x.ellipse(0, 0, r, r * 0.82, 0, 0, 6.2832); x.fill();
      x.strokeStyle = '#1a1a1a'; x.lineWidth = Math.max(0.8, r * 0.06); x.beginPath(); x.moveTo(r * 0.6, 0); x.lineTo(-r, 0); x.stroke();
      x.fillStyle = '#1a1a1a'; [[0.2, 0.42], [0.2, -0.42], [-0.35, 0.35], [-0.35, -0.35], [-0.72, 0.18], [-0.72, -0.18]].forEach(function (p) { x.beginPath(); x.arc(p[0] * r, p[1] * r, r * 0.15, 0, 6.2832); x.fill(); });
      x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(-r * 0.2, -r * 0.4, r * 0.3, r * 0.12, -0.3, 0, 6.2832); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(r * 1.1, -r * 0.18, r * 0.09, 0, 6.2832); x.fill(); x.beginPath(); x.arc(r * 1.1, r * 0.18, r * 0.09, 0, 6.2832); x.fill();
      x.restore();
    }
    kaefer(lx + lr * 0.12, ly - lr * 0.06, u * 0.045, -0.25);
    kaefer(dx - dr * 0.1, dy + dr * 0.62, u * 0.018, 1.3);
    var zx0 = W * 0.5, zy0 = H * 0.75, zx1 = W * 0.98, zy1 = H * 0.65, za = Math.atan2(zy1 - zy0, zx1 - zx0);   // Zweig mit Ameisen-Straße
    x.strokeStyle = '#7a5230'; x.lineWidth = Math.max(3, u * 0.014); x.lineCap = 'round'; x.beginPath(); x.moveTo(zx0, zy0); x.lineTo(zx1, zy1); x.stroke();
    x.strokeStyle = 'rgba(255,220,180,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(zx0, zy0 - 1.5); x.lineTo(zx1, zy1 - 1.5); x.stroke();
    function ameise(cx, cy, r, rot, krume) {
      x.save(); x.translate(cx, cy); x.rotate(rot);
      x.strokeStyle = '#2a1a10'; x.lineWidth = Math.max(0.7, r * 0.12);
      for (var b = -1; b <= 1; b++) { x.beginPath(); x.moveTo(b * r * 0.35, 0); x.lineTo(b * r * 0.5 - r * 0.2, r * 0.75); x.stroke(); }
      x.beginPath(); x.moveTo(r * 0.95, -r * 0.3); x.quadraticCurveTo(r * 1.3, -r * 0.9, r * 1.55, -r * 0.8); x.stroke();
      x.fillStyle = '#3a2216';
      x.beginPath(); x.ellipse(-r * 0.75, -r * 0.1, r * 0.48, r * 0.36, 0.15, 0, 6.2832); x.fill();
      x.beginPath(); x.ellipse(0, -r * 0.15, r * 0.3, r * 0.22, 0, 0, 6.2832); x.fill();
      x.beginPath(); x.arc(r * 0.7, -r * 0.22, r * 0.3, 0, 6.2832); x.fill();
      x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(-r * 0.85, -r * 0.3, r * 0.12, 0, 6.2832); x.fill();
      if (krume) { x.fillStyle = '#f4d070'; x.beginPath(); x.arc(-r * 0.1, -r * 0.62, r * 0.32, 0, 6.2832); x.fill(); }
      x.restore();
    }
    for (k = 0; k < 5; k++) { var q = 0.15 + k * 0.17; ameise(zx0 + (zx1 - zx0) * q, zy0 + (zy1 - zy0) * q - u * 0.012, u * 0.016, za, k % 2 === 1); }
    x.fillStyle = 'rgba(150,150,140,.8)'; for (k = 0; k < 6; k++) { x.beginPath(); x.ellipse(W * (0.05 + rnd() * 0.9), H * (0.82 + rnd() * 0.12), u * (0.015 + rnd() * 0.02), u * 0.01, 0, 0, 6.2832); x.fill(); }
    for (i = 0; i < 16; i++) { var fx = i < 8 ? rnd() * W * 0.12 : W * 0.88 + rnd() * W * 0.12; halm(fx, H + 4, H * (0.25 + rnd() * 0.25), u * (0.02 + rnd() * 0.012), (fx < W / 2 ? 1 : -1) * (0.1 + rnd() * 0.3), '#5aa040', '#2e6a22'); }
  };

  // 14.12. nachts: die Bilder der dritten Welle (ab Reise 9) – alles steht still
  KULISSE.bienen = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i, k;
    x.fillStyle = verlauf(x, 0, H, [0, '#7a4206', 0.5, '#b8680e', 1, '#5a2a04']); x.fillRect(0, 0, W, H);
    var r = Math.max(14, u * 0.075), dx = r * 1.732, dy = r * 1.5;
    function wabe(cx, cy, art) { // eine Wabe: leer, voll Honig oder mit Wachsdeckel
      x.beginPath();
      for (var e = 0; e < 6; e++) { var a = e * 1.0472 + 0.5236; x.lineTo(cx + Math.cos(a) * r * 0.94, cy + Math.sin(a) * r * 0.94); }
      x.closePath();
      var g;
      if (art === 0) { g = x.createRadialGradient(cx, cy - r * 0.2, r * 0.1, cx, cy, r); g.addColorStop(0, '#3a1a02'); g.addColorStop(1, '#8a4a0a'); }
      else if (art === 1) { g = x.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.05, cx, cy, r); g.addColorStop(0, '#fff0a0'); g.addColorStop(0.35, '#ffb820'); g.addColorStop(1, '#c86a04'); }
      else { g = x.createRadialGradient(cx - r * 0.2, cy - r * 0.3, r * 0.1, cx, cy, r); g.addColorStop(0, '#fff6d4'); g.addColorStop(1, '#e0b050'); }
      x.fillStyle = g; x.fill();
      x.strokeStyle = '#ffd36a'; x.lineWidth = Math.max(1.5, r * 0.12); x.stroke();
      if (art === 1) { x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.ellipse(cx - r * 0.3, cy - r * 0.35, r * 0.22, r * 0.1, -0.5, 0, 6.2832); x.fill(); }
    }
    for (var row = -1; row * dy < H + r; row++) for (var col = -1; col * dx < W + dx; col++) {
      var z = rnd(); wabe(col * dx + (Math.abs(row) % 2 ? dx / 2 : 0), row * dy, z < 0.45 ? 1 : z < 0.72 ? 2 : 0);
    }
    x.fillStyle = verlauf(x, H * 0.22, H * 0.9, [0, 'rgba(90,40,0,0)', 0.3, 'rgba(90,40,0,.38)', 0.75, 'rgba(90,40,0,.38)', 1, 'rgba(90,40,0,0)']); x.fillRect(0, H * 0.22, W, H * 0.68);   // ruhiger hinter den Schalen
    leuchten(x, W * 0.25, H * 0.12, u * 0.9, '255,230,140', 0.45);
    x.fillStyle = verlauf(x, 0, H * 0.05, [0, '#ffd24a', 1, '#d88a10']); x.fillRect(0, 0, W, H * 0.04);   // Honig läuft von oben herab
    for (i = 0; i < 8; i++) {
      var hx = W * (0.04 + i * 0.13 + rnd() * 0.04), hl = H * (0.06 + rnd() * 0.12), hb = u * (0.022 + rnd() * 0.014);
      var hg = x.createLinearGradient(hx - hb, 0, hx + hb, 0); hg.addColorStop(0, '#c86a04'); hg.addColorStop(0.4, '#ffd04a'); hg.addColorStop(1, '#b85a02');
      x.fillStyle = hg; x.beginPath(); x.moveTo(hx - hb * 1.8, 0); x.lineTo(hx + hb * 1.8, 0);
      x.quadraticCurveTo(hx + hb * 0.6, hl * 0.3, hx + hb * 0.6, hl); x.arc(hx, hl, hb * 0.6, 0, 3.1416); x.quadraticCurveTo(hx - hb * 0.6, hl * 0.3, hx - hb * 1.8, 0); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = Math.max(1, hb * 0.2); x.lineCap = 'round'; x.beginPath(); x.moveTo(hx - hb * 0.25, hl * 0.4); x.lineTo(hx - hb * 0.25, hl * 0.95); x.stroke();
      if (i % 2 === 0) { var ty = hl + hb * 2.2; x.fillStyle = hg; x.beginPath(); x.moveTo(hx, ty - hb * 0.8); x.quadraticCurveTo(hx + hb * 0.5, ty, hx, ty + hb * 0.45); x.quadraticCurveTo(hx - hb * 0.5, ty, hx, ty - hb * 0.8); x.fill(); }
    }
    var py = H * 0.88;   // Honig-See unten
    x.fillStyle = verlauf(x, py, H, [0, '#ffc830', 0.4, '#e08a10', 1, '#8a4204']);
    x.beginPath(); x.moveTo(0, py + H * 0.01); for (k = 0; k <= 8; k++) x.quadraticCurveTo(W * (k - 0.5) / 8, py - H * 0.012, W * k / 8, py + H * 0.01); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(255,250,210,.7)'; x.lineWidth = 2; x.beginPath(); x.moveTo(W * 0.1, py + H * 0.03); x.quadraticCurveTo(W * 0.3, py + H * 0.02, W * 0.45, py + H * 0.035); x.moveTo(W * 0.6, py + H * 0.045); x.quadraticCurveTo(W * 0.75, py + H * 0.035, W * 0.9, py + H * 0.05); x.stroke();
    var lx = W * 0.16, ly = H * 0.93;   // Honiglöffel aus Holz
    x.save(); x.translate(lx, ly); x.rotate(-0.5);
    x.fillStyle = verlauf(x, -u * 0.012, u * 0.012, [0, '#e8b878', 1, '#8a5a2a']); rundRecht(x, 0, -u * 0.01, u * 0.22, u * 0.02, u * 0.01, u * 0.01); x.fill();
    for (k = 0; k < 4; k++) { x.fillStyle = verlauf(x, -u * 0.035, u * 0.035, [0, '#f4cc8a', 1, '#9a642a']); x.beginPath(); x.ellipse(-u * 0.02 - k * u * 0.022, 0, u * 0.012, u * 0.032 - Math.abs(k - 1.5) * u * 0.004, 0, 0, 6.2832); x.fill(); }
    x.fillStyle = 'rgba(255,190,40,.85)'; x.beginPath(); x.ellipse(-u * 0.05, u * 0.025, u * 0.045, u * 0.018, 0, 0, 6.2832); x.fill();
    x.restore();
    function biene(cx, cy, s, rot) { // freundliche Biene, ohne Arme
      x.save(); x.translate(cx, cy); x.rotate(rot);
      x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.ellipse(0, s * 0.9, s * 0.9, s * 0.18, 0, 0, 6.2832); x.fill();
      x.fillStyle = 'rgba(235,248,255,.78)'; x.strokeStyle = 'rgba(110,150,190,.7)'; x.lineWidth = Math.max(0.8, s * 0.05);
      x.beginPath(); x.ellipse(-s * 0.2, -s * 0.78, s * 0.38, s * 0.6, -0.45, 0, 6.2832); x.fill(); x.stroke();
      x.beginPath(); x.ellipse(s * 0.25, -s * 0.72, s * 0.3, s * 0.5, 0.4, 0, 6.2832); x.fill(); x.stroke();
      x.save(); x.beginPath(); x.ellipse(0, 0, s, s * 0.74, 0, 0, 6.2832); x.clip();
      var g = x.createRadialGradient(-s * 0.3, -s * 0.35, s * 0.1, 0, 0, s * 1.1); g.addColorStop(0, '#fff4a8'); g.addColorStop(1, '#f0a410');
      x.fillStyle = g; x.fillRect(-s, -s, s * 2, s * 2);
      x.fillStyle = '#3a2410'; x.fillRect(-s * 0.62, -s, s * 0.26, s * 2); x.fillRect(-s * 0.12, -s, s * 0.26, s * 2); x.fillRect(-s, -s, s * 0.14, s * 2);
      x.restore();
      x.strokeStyle = '#3a2410'; x.lineWidth = Math.max(1, s * 0.07); x.lineCap = 'round';
      x.beginPath(); x.moveTo(s * 0.95, -s * 0.45); x.quadraticCurveTo(s * 1.0, -s * 0.95, s * 1.25, -s * 1.0); x.moveTo(s * 1.18, -s * 0.4); x.quadraticCurveTo(s * 1.35, -s * 0.85, s * 1.6, -s * 0.8); x.stroke();
      x.fillStyle = '#3a2410'; x.beginPath(); x.arc(s * 1.25, -s * 1.0, s * 0.08, 0, 6.2832); x.fill(); x.beginPath(); x.arc(s * 1.6, -s * 0.8, s * 0.08, 0, 6.2832); x.fill();
      var hg = x.createRadialGradient(s * 0.95, -s * 0.2, s * 0.05, s * 1.05, -s * 0.05, s * 0.5); hg.addColorStop(0, '#fff4b0'); hg.addColorStop(1, '#f2b020');
      x.fillStyle = hg; x.beginPath(); x.arc(s * 1.08, -s * 0.05, s * 0.45, 0, 6.2832); x.fill();
      x.fillStyle = '#2a1a0a'; x.beginPath(); x.arc(s * 1.0, -s * 0.12, s * 0.09, 0, 6.2832); x.fill(); x.beginPath(); x.arc(s * 1.3, -s * 0.1, s * 0.09, 0, 6.2832); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(s * 1.02, -s * 0.15, s * 0.03, 0, 6.2832); x.fill(); x.beginPath(); x.arc(s * 1.32, -s * 0.13, s * 0.03, 0, 6.2832); x.fill();
      x.strokeStyle = '#2a1a0a'; x.lineWidth = Math.max(0.8, s * 0.05); x.beginPath(); x.arc(s * 1.16, s * 0.04, s * 0.12, 0.3, 2.8); x.stroke();
      x.fillStyle = 'rgba(255,120,120,.45)'; x.beginPath(); x.arc(s * 0.88, s * 0.08, s * 0.08, 0, 6.2832); x.fill(); x.beginPath(); x.arc(s * 1.45, s * 0.1, s * 0.07, 0, 6.2832); x.fill();
      x.restore();
    }
    biene(W * 0.12, H * 0.27, u * 0.045, 0.1); biene(W * 0.8, H * 0.2, u * 0.05, -0.15); biene(W * 0.9, H * 0.6, u * 0.035, 0.2); biene(W * 0.55, H * 0.13, u * 0.03, 0); biene(W * 0.66, H * 0.86, u * 0.04, -0.1);
  };
  KULISSE.zirkus = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i, k, ax = W * 0.5, ay = -H * 0.1, wy = H * 0.48, fy = H * 0.64;
    x.fillStyle = '#2a0810'; x.fillRect(0, 0, W, H);
    for (k = -16; k <= 15; k++) {   // Zeltbahnen laufen oben zusammen
      var a0 = W * 0.5 + k * W * 0.1;
      x.fillStyle = (k + 100) % 2 ? '#d02436' : '#fff0dc';
      x.beginPath(); x.moveTo(ax, ay); x.lineTo(a0, wy); x.lineTo(a0 + W * 0.1, wy); x.closePath(); x.fill();
    }
    var sg = x.createRadialGradient(ax, H * 0.1, u * 0.1, ax, H * 0.2, Math.max(W, H) * 0.7); sg.addColorStop(0, 'rgba(255,230,180,.15)'); sg.addColorStop(1, 'rgba(40,0,10,.6)');
    x.fillStyle = sg; x.fillRect(0, 0, W, wy);
    x.fillStyle = verlauf(x, wy, fy, [0, '#5a0a18', 1, '#2a0408']); x.fillRect(0, wy, W, fy - wy);   // Zeltwand
    for (k = 0; k < W; k += u * 0.08) { x.fillStyle = 'rgba(255,200,160,.08)'; x.fillRect(k, wy, u * 0.04, fy - wy); }
    var nb = Math.max(6, Math.round(W / (u * 0.1))), sw = W / nb;   // gezackter Behang mit Lämpchen
    for (k = 0; k < nb; k++) {
      x.fillStyle = k % 2 ? '#f2c440' : '#c81e30'; x.beginPath(); x.moveTo(k * sw, wy); x.lineTo((k + 1) * sw, wy); x.lineTo((k + 0.5) * sw, wy + H * 0.04); x.closePath(); x.fill();
    }
    x.fillStyle = '#f2c440'; x.fillRect(0, wy - 2, W, 4);
    for (k = 0; k < nb; k++) { var lx = (k + 0.5) * sw; leuchten(x, lx, wy + H * 0.045, u * 0.04, '255,220,140', 0.7); x.fillStyle = '#fff6d0'; x.beginPath(); x.arc(lx, wy + H * 0.045, Math.max(1.5, u * 0.006), 0, 6.2832); x.fill(); }
    function wimpel(x0, y0, x1, y1, d) { // Wimpelkette
      x.strokeStyle = 'rgba(60,20,10,.8)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo((x0 + x1) / 2, y0 + d, x1, y1); x.stroke();
      var F = ['#ffd23a', '#2a8ae0', '#e8302a', '#3ab86a', '#ff8ac0'];
      for (var q = 1; q < 14; q++) {
        var tq = q / 14, bx = (1 - tq) * (1 - tq) * x0 + 2 * (1 - tq) * tq * (x0 + x1) / 2 + tq * tq * x1, by = (1 - tq) * (1 - tq) * y0 + 2 * (1 - tq) * tq * (y0 + d) + tq * tq * y1, fs = u * 0.022;
        x.fillStyle = F[q % F.length]; x.beginPath(); x.moveTo(bx - fs * 0.7, by); x.lineTo(bx + fs * 0.7, by); x.lineTo(bx, by + fs * 1.4); x.closePath(); x.fill();
      }
    }
    wimpel(0, H * 0.1, W * 0.5, H * 0.03, H * 0.08); wimpel(W * 0.5, H * 0.03, W, H * 0.1, H * 0.08); wimpel(0, H * 0.26, W, H * 0.26, H * 0.09);
    function trapez(x0, x1, yE) {
      x.strokeStyle = '#d8c0a0'; x.lineWidth = Math.max(1.2, u * 0.004); x.beginPath(); x.moveTo(x0, 0); x.lineTo(x0, yE); x.moveTo(x1, 0); x.lineTo(x1, yE); x.stroke();
      x.strokeStyle = '#f2c440'; x.lineWidth = Math.max(3, u * 0.012); x.lineCap = 'round'; x.beginPath(); x.moveTo(x0, yE); x.lineTo(x1, yE); x.stroke();
    }
    trapez(W * 0.3, W * 0.4, H * 0.2); trapez(W * 0.62, W * 0.7, H * 0.15);
    x.fillStyle = verlauf(x, fy, H, [0, '#a8743a', 1, '#5a3a18']); x.fillRect(0, fy, W, H - fy);   // Sägemehl-Boden
    for (i = 0; i < 160; i++) { x.fillStyle = 'rgba(255,230,180,' + (0.1 + rnd() * 0.2) + ')'; x.fillRect(rnd() * W, fy + rnd() * (H - fy), 1.5, 1.5); }
    var mx = W * 0.5, my = H * 0.84, rx = W * 0.47, ry = H * 0.1;   // Manege mit Sternen-Rand
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(mx, my + ry * 0.25, rx, ry, 0, 0, 6.2832); x.fill();
    x.fillStyle = verlauf(x, my - ry, my + ry, [0, '#e8323e', 1, '#7a0a16']); x.beginPath(); x.ellipse(mx, my, rx, ry, 0, 0, 6.2832); x.fill();
    x.fillStyle = verlauf(x, my - ry, my + ry, [0, '#e8c48a', 1, '#c89a5a']); x.beginPath(); x.ellipse(mx, my + ry * 0.08, rx * 0.9, ry * 0.78, 0, 0, 6.2832); x.fill();
    x.strokeStyle = '#ffd860'; x.lineWidth = Math.max(1.5, u * 0.005); x.beginPath(); x.ellipse(mx, my, rx, ry, 0, 3.3, 6.12); x.stroke();
    function stern(cx, cy, r, f) { x.fillStyle = f; x.beginPath(); for (var e = 0; e < 10; e++) { var a = -1.5708 + e * 0.6283, rr = e % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); }
    for (k = 0; k < 14; k++) { var sa = 3.3 + k / 13 * 2.82; stern(mx + Math.cos(sa) * rx * 0.95, my + Math.sin(sa) * ry * 0.89, u * 0.012, '#ffe070'); }
    function podest(cx, yB, b, h, f) { // Trommel-Podest mit Stern
      x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(cx, yB + 2, b * 0.62, b * 0.16, 0, 0, 6.2832); x.fill();
      var g = x.createLinearGradient(cx - b / 2, 0, cx + b / 2, 0); g.addColorStop(0, f[1]); g.addColorStop(0.4, f[0]); g.addColorStop(1, f[1]);
      x.fillStyle = g; x.fillRect(cx - b / 2, yB - h, b, h); x.beginPath(); x.ellipse(cx, yB, b / 2, b * 0.14, 0, 0, 3.1416); x.fill();
      x.fillStyle = '#f2c440'; x.fillRect(cx - b / 2, yB - h, b, h * 0.1); x.fillRect(cx - b / 2, yB - h * 0.12, b, h * 0.1);
      x.fillStyle = verlauf(x, yB - h - b * 0.14, yB - h + b * 0.14, [0, '#fff4dc', 1, '#d8c0a0']); x.beginPath(); x.ellipse(cx, yB - h, b / 2, b * 0.14, 0, 0, 6.2832); x.fill();
      stern(cx, yB - h * 0.5, b * 0.2, '#ffe070');
    }
    podest(W * 0.14, H * 0.8, u * 0.13, u * 0.12, ['#3a7ae0', '#123a8a']); podest(W * 0.86, H * 0.8, u * 0.13, u * 0.12, ['#3ab86a', '#105a2a']); podest(W * 0.8, H * 0.73, u * 0.09, u * 0.08, ['#e8302a', '#7a0a10']);
    var bx = W * 0.3, by = H * 0.9, br = u * 0.055;   // bunter Ball
    x.save(); x.beginPath(); x.arc(bx, by, br, 0, 6.2832); x.clip();
    ['#e8302a', '#ffd23a', '#2a8ae0', '#fff6e8'].forEach(function (f, q) { x.fillStyle = f; x.beginPath(); x.moveTo(bx, by); x.arc(bx, by, br, q * 1.5708 + 0.3, (q + 1) * 1.5708 + 0.3); x.closePath(); x.fill(); });
    var bg = x.createRadialGradient(bx - br * 0.4, by - br * 0.4, br * 0.1, bx, by, br); bg.addColorStop(0, 'rgba(255,255,255,.55)'); bg.addColorStop(0.6, 'rgba(255,255,255,0)'); bg.addColorStop(1, 'rgba(0,0,0,.3)');
    x.fillStyle = bg; x.fillRect(bx - br, by - br, br * 2, br * 2); x.restore();
    x.strokeStyle = '#f2c440'; x.lineWidth = Math.max(2.5, u * 0.01); x.beginPath(); x.ellipse(W * 0.7, H * 0.9, u * 0.07, u * 0.025, 0.1, 0, 6.2832); x.stroke();   // Reifen am Boden
    [[W * 0.06, H * 0.02], [W * 0.94, H * 0.02]].forEach(function (s) {   // zwei Scheinwerfer
      var g = x.createLinearGradient(s[0], s[1], mx, my); g.addColorStop(0, 'rgba(255,245,210,.32)'); g.addColorStop(1, 'rgba(255,245,210,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(s[0] - u * 0.02, s[1]); x.lineTo(s[0] + u * 0.02, s[1]); x.lineTo(mx + rx * 0.35, my); x.lineTo(mx - rx * 0.35, my); x.closePath(); x.fill();
    });
    leuchten(x, mx, my, rx * 0.8, '255,240,200', 0.25);
  };
  KULISSE.obst = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i, k, hz = H * 0.42;
    x.fillStyle = verlauf(x, 0, hz, [0, '#58aef0', 0.75, '#bfe2ff', 1, '#f4fbff']); x.fillRect(0, 0, W, H);
    sonneMalen(x, W * 0.62, H * 0.08, u * 0.045);
    wolkeMalen(x, W * 0.3, H * 0.1, u * 0.035); wolkeMalen(x, W * 0.82, H * 0.2, u * 0.028);
    bergeMalen(x, W, hz, H * 0.07, '#8ac46a', '#5a9a44', rnd, 0);
    function baum(cx, yB, h, apfel) { // Apfelbaum mit Licht und Schatten
      x.fillStyle = verlauf(x, yB - h * 0.5, yB, [0, '#7a5232', 1, '#4a2e18']);
      x.beginPath(); x.moveTo(cx - h * 0.06, yB); x.lineTo(cx - h * 0.035, yB - h * 0.5); x.lineTo(cx + h * 0.035, yB - h * 0.5); x.lineTo(cx + h * 0.07, yB); x.closePath(); x.fill();
      var kr = [[0, -0.72, 0.3], [-0.24, -0.6, 0.22], [0.25, -0.6, 0.23], [-0.12, -0.86, 0.2], [0.15, -0.85, 0.2], [0, -0.52, 0.2]];
      kr.forEach(function (c) { x.fillStyle = '#2e6a24'; x.beginPath(); x.arc(cx + c[0] * h, yB + c[1] * h + h * 0.03, c[2] * h, 0, 6.2832); x.fill(); });
      kr.forEach(function (c) { var g = x.createRadialGradient(cx + c[0] * h - c[2] * h * 0.4, yB + c[1] * h - c[2] * h * 0.4, c[2] * h * 0.1, cx + c[0] * h, yB + c[1] * h, c[2] * h); g.addColorStop(0, '#8ad25a'); g.addColorStop(1, '#3e8a2c'); x.fillStyle = g; x.beginPath(); x.arc(cx + c[0] * h, yB + c[1] * h, c[2] * h * 0.94, 0, 6.2832); x.fill(); });
      for (var q = 0; q < apfel; q++) {
        var aa = rnd() * 6.28, ad = Math.sqrt(rnd()) * h * 0.36, apx = cx + Math.cos(aa) * ad * 1.2, apy = yB - h * 0.7 + Math.sin(aa) * ad * 0.8, ar = Math.max(1.5, h * 0.024);
        var ag = x.createRadialGradient(apx - ar * 0.35, apy - ar * 0.35, ar * 0.1, apx, apy, ar); ag.addColorStop(0, '#ff8a7a'); ag.addColorStop(0.5, '#e02a1a'); ag.addColorStop(1, '#8a0a0a');
        x.fillStyle = ag; x.beginPath(); x.arc(apx, apy, ar, 0, 6.2832); x.fill();
        if (ar > 3) { x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.arc(apx - ar * 0.35, apy - ar * 0.4, ar * 0.22, 0, 6.2832); x.fill(); }
      }
    }
    for (k = 0; k < 2; k++) for (i = 0; i < 9; i++) baum(W * (i * 0.12 + k * 0.06 + rnd() * 0.02), hz + H * (0.01 + k * 0.03), H * (0.06 + k * 0.03), 6);   // Baumreihen hinten
    boden(x, W, hz + H * 0.03, H, '#7ab850', '#3a7a28');
    x.strokeStyle = 'rgba(40,90,20,.25)'; x.lineWidth = 1;
    for (k = 0; k < 60; k++) { var gx = rnd() * W, gy = hz + H * 0.05 + rnd() * (H * 0.55); x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + 2, gy - 5); x.stroke(); }
    var zy = H * 0.56;   // Holzzaun
    x.fillStyle = '#b8864a'; x.fillRect(0, zy - H * 0.04, W, H * 0.008); x.fillRect(0, zy - H * 0.018, W, H * 0.008);
    for (k = 0; k < W; k += u * 0.07) { x.fillStyle = verlauf(x, zy - H * 0.06, zy, [0, '#d8a868', 1, '#8a5a2a']); x.beginPath(); x.moveTo(k, zy); x.lineTo(k, zy - H * 0.05); x.lineTo(k + u * 0.012, zy - H * 0.06); x.lineTo(k + u * 0.024, zy - H * 0.05); x.lineTo(k + u * 0.024, zy); x.closePath(); x.fill(); }
    baum(-W * 0.02, H * 0.86, H * 0.55, 22); baum(W * 1.02, H * 0.84, H * 0.52, 20);   // große Bäume vorn
    var lx = W * 0.86, ly = H * 0.84;   // Leiter am Baum
    x.strokeStyle = '#c8945a'; x.lineWidth = Math.max(2.5, u * 0.01); x.lineCap = 'round';
    x.beginPath(); x.moveTo(lx, ly); x.lineTo(lx + u * 0.12, ly - H * 0.36); x.moveTo(lx + u * 0.07, ly); x.lineTo(lx + u * 0.19, ly - H * 0.36); x.stroke();
    x.lineWidth = Math.max(2, u * 0.007); for (k = 1; k < 8; k++) { var q = k / 8; x.beginPath(); x.moveTo(lx + u * 0.12 * q, ly - H * 0.36 * q); x.lineTo(lx + u * 0.07 + u * 0.12 * q, ly - H * 0.36 * q); x.stroke(); }
    function kiste(cx, yB, b, h) { // Holzkiste voller Äpfel
      for (var q = 0; q < 9; q++) { var ax = cx - b * 0.42 + (q % 5) * b * 0.21, ay = yB - h - (q > 4 ? b * 0.06 : 0) + (q > 4 ? 0 : b * 0.02), ar = b * 0.11; var ag = x.createRadialGradient(ax - ar * 0.3, ay - ar * 0.3, ar * 0.1, ax, ay, ar); ag.addColorStop(0, q % 3 ? '#ff8a7a' : '#d8f07a'); ag.addColorStop(1, q % 3 ? '#a80e0e' : '#5a9a1a'); x.fillStyle = ag; x.beginPath(); x.arc(ax + (q > 4 ? b * 0.1 : 0), ay, ar, 0, 6.2832); x.fill(); }
      x.fillStyle = verlauf(x, yB - h, yB, [0, '#d8a060', 1, '#8a5a28']); x.fillRect(cx - b / 2, yB - h, b, h);
      x.fillStyle = 'rgba(60,30,10,.45)'; x.fillRect(cx - b / 2, yB - h * 0.52, b, Math.max(1, h * 0.05)); x.fillRect(cx - b / 2, yB - h, Math.max(2, b * 0.05), h); x.fillRect(cx + b / 2 - Math.max(2, b * 0.05), yB - h, Math.max(2, b * 0.05), h);
    }
    kiste(W * 0.2, H * 0.95, u * 0.2, u * 0.1); kiste(W * 0.36, H * 0.97, u * 0.18, u * 0.09); kiste(W * 0.68, H * 0.96, u * 0.2, u * 0.1);
    for (k = 0; k < 7; k++) { var fx = W * (0.08 + rnd() * 0.84), fy = H * (0.66 + rnd() * 0.2), fr = u * 0.012; x.fillStyle = k % 3 ? '#d8302a' : '#a8d040'; x.beginPath(); x.arc(fx, fy, fr, 0, 6.2832); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(fx - fr * 0.35, fy - fr * 0.35, fr * 0.3, 0, 6.2832); x.fill(); }
    punkteMalen(x, W, H * 0.6, H * 0.9, 18, rnd, 'blueten');
  };
  KULISSE.atelier = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i, k, fy = H * 0.68;
    x.fillStyle = verlauf(x, 0, fy, [0, '#e8d4b0', 1, '#c8ae86']); x.fillRect(0, 0, W, fy);
    x.fillStyle = verlauf(x, fy - H * 0.12, fy, [0, '#8a6a4a', 1, '#6a4a2e']); x.fillRect(0, fy - H * 0.12, W, H * 0.12);   // Holzverkleidung
    x.fillStyle = 'rgba(255,230,190,.25)'; x.fillRect(0, fy - H * 0.12, W, 3);
    for (k = 0; k < W; k += u * 0.12) { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(k, fy - H * 0.115, 2, H * 0.115); }
    var wx = W * 0.06, wy = H * 0.06, ww = W * 0.36, wh = H * 0.42;   // großes Bogenfenster
    x.save(); x.beginPath(); x.moveTo(wx, wy + wh); x.lineTo(wx, wy + ww * 0.5); x.arc(wx + ww / 2, wy + ww * 0.5, ww / 2, 3.1416, 6.2832); x.lineTo(wx + ww, wy + wh); x.closePath(); x.clip();
    x.fillStyle = verlauf(x, wy, wy + wh, [0, '#6ab0ec', 1, '#d4ecff']); x.fillRect(wx, wy, ww, wh);
    wolkeMalen(x, wx + ww * 0.35, wy + wh * 0.3, ww * 0.06); wolkeMalen(x, wx + ww * 0.75, wy + wh * 0.45, ww * 0.045);
    for (k = 0; k < 6; k++) { var dh = wh * (0.12 + rnd() * 0.12), dx2 = wx + k * ww * 0.18 - ww * 0.04; x.fillStyle = ['#b85a3a', '#c8783a', '#9a4a30'][k % 3]; x.fillRect(dx2, wy + wh - dh, ww * 0.17, dh); x.fillStyle = '#6a3020'; x.beginPath(); x.moveTo(dx2 - 2, wy + wh - dh); x.lineTo(dx2 + ww * 0.085, wy + wh - dh - ww * 0.07); x.lineTo(dx2 + ww * 0.17 + 2, wy + wh - dh); x.closePath(); x.fill(); x.fillStyle = 'rgba(255,240,200,.8)'; x.fillRect(dx2 + ww * 0.05, wy + wh - dh * 0.6, ww * 0.03, dh * 0.2); }
    x.restore();
    x.strokeStyle = '#fbf6ee'; x.lineWidth = Math.max(3, u * 0.014);
    x.beginPath(); x.moveTo(wx, wy + wh); x.lineTo(wx, wy + ww * 0.5); x.arc(wx + ww / 2, wy + ww * 0.5, ww / 2, 3.1416, 6.2832); x.lineTo(wx + ww, wy + wh); x.closePath(); x.stroke();
    x.lineWidth = Math.max(2, u * 0.008); x.beginPath(); x.moveTo(wx + ww / 2, wy); x.lineTo(wx + ww / 2, wy + wh); x.moveTo(wx, wy + wh * 0.62); x.lineTo(wx + ww, wy + wh * 0.62); x.moveTo(wx, wy + ww * 0.5); x.lineTo(wx + ww, wy + ww * 0.5); x.stroke();
    x.fillStyle = '#e8dcc8'; x.fillRect(wx - u * 0.02, wy + wh, ww + u * 0.04, H * 0.018);
    x.save(); x.globalCompositeOperation = 'lighter';   // Licht fällt schräg herein
    var lg = x.createLinearGradient(wx, wy, wx + ww * 1.6, fy + H * 0.2); lg.addColorStop(0, 'rgba(255,240,200,.22)'); lg.addColorStop(1, 'rgba(255,240,200,0)');
    x.fillStyle = lg; x.beginPath(); x.moveTo(wx, wy + wh * 0.3); x.lineTo(wx + ww, wy + wh * 0.2); x.lineTo(wx + ww * 2.4, H); x.lineTo(wx + ww * 0.6, H); x.closePath(); x.fill();
    x.restore();
    function bild(cx, cy, b, h, art) { // gerahmtes Bild an der Wand
      x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(cx - b / 2 + 3, cy - h / 2 + 4, b, h);
      x.fillStyle = verlauf(x, cy - h / 2, cy + h / 2, [0, '#f2cc6a', 1, '#9a6a1a']); x.fillRect(cx - b / 2, cy - h / 2, b, h);
      var m = Math.max(3, b * 0.09), ix = cx - b / 2 + m, iy = cy - h / 2 + m, iw = b - 2 * m, ih = h - 2 * m;
      x.save(); x.beginPath(); x.rect(ix, iy, iw, ih); x.clip();
      if (art === 0) { x.fillStyle = '#1e3a6a'; x.fillRect(ix, iy, iw, ih); x.fillStyle = '#ffe070'; x.beginPath(); x.arc(ix + iw * 0.7, iy + ih * 0.3, iw * 0.12, 0, 6.2832); x.fill(); x.fillStyle = '#2a5a3a'; x.beginPath(); x.moveTo(ix, iy + ih); x.lineTo(ix + iw * 0.35, iy + ih * 0.45); x.lineTo(ix + iw * 0.6, iy + ih * 0.75); x.lineTo(ix + iw * 0.8, iy + ih * 0.55); x.lineTo(ix + iw, iy + ih); x.closePath(); x.fill(); }
      else if (art === 1) { x.fillStyle = '#f4ead4'; x.fillRect(ix, iy, iw, ih); x.fillStyle = '#4a7ab0'; x.fillRect(ix + iw * 0.35, iy + ih * 0.55, iw * 0.3, ih * 0.4); for (var q = 0; q < 5; q++) { x.fillStyle = ['#e8302a', '#ffd23a', '#ff8ac0', '#e8302a', '#ffd23a'][q]; x.beginPath(); x.arc(ix + iw * (0.3 + q * 0.1), iy + ih * (0.3 + (q % 2) * 0.1), iw * 0.08, 0, 6.2832); x.fill(); } }
      else { x.fillStyle = verlauf(x, iy, iy + ih, [0, '#ffb070', 1, '#5ab0e0']); x.fillRect(ix, iy, iw, ih); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(ix + iw * 0.5, iy + ih * 0.2); x.lineTo(ix + iw * 0.5, iy + ih * 0.7); x.lineTo(ix + iw * 0.75, iy + ih * 0.7); x.closePath(); x.fill(); x.fillStyle = '#8a4a2a'; x.fillRect(ix + iw * 0.25, iy + ih * 0.72, iw * 0.55, ih * 0.08); }
      x.restore();
    }
    bild(W * 0.55, H * 0.16, u * 0.16, u * 0.12, 0); bild(W * 0.72, H * 0.1, u * 0.1, u * 0.13, 1); bild(W * 0.88, H * 0.2, u * 0.13, u * 0.1, 2);
    x.fillStyle = verlauf(x, fy, H, [0, '#b8834a', 1, '#6a4220']); x.fillRect(0, fy, W, H - fy);   // Dielenboden
    x.strokeStyle = 'rgba(60,30,10,.35)'; x.lineWidth = 1;
    for (k = -10; k <= 10; k++) { x.beginPath(); x.moveTo(W * 0.5 + k * W * 0.06, fy); x.lineTo(W * 0.5 + k * W * 0.16, H); x.stroke(); }
    var FARB = ['#e8302a', '#2a8ae0', '#ffd23a', '#3ab86a', '#a84ae0', '#ff8a2a'];
    for (k = 0; k < 9; k++) { var px = W * (0.08 + rnd() * 0.84), py = fy + (H - fy) * (0.2 + rnd() * 0.75), pr = u * (0.012 + rnd() * 0.02); x.fillStyle = FARB[k % 6]; x.globalAlpha = 0.85; x.beginPath(); x.ellipse(px, py, pr * 1.4, pr * 0.5, 0, 0, 6.2832); x.fill(); x.beginPath(); x.arc(px + pr * 1.8, py + pr * 0.2, pr * 0.25, 0, 6.2832); x.fill(); x.globalAlpha = 1; }   // Farbkleckse
    var ex = W * 0.83, eB = H * 0.92, eh = H * 0.5;   // Staffelei mit Bild
    x.strokeStyle = '#8a5a2a'; x.lineWidth = Math.max(3, u * 0.014); x.lineCap = 'round';
    x.beginPath(); x.moveTo(ex - u * 0.1, eB); x.lineTo(ex, eB - eh); x.lineTo(ex + u * 0.1, eB); x.moveTo(ex, eB - eh); x.lineTo(ex + u * 0.02, eB + 2); x.moveTo(ex - u * 0.08, eB - eh * 0.42); x.lineTo(ex + u * 0.08, eB - eh * 0.42); x.stroke();
    var cw = u * 0.32, ch = u * 0.25, cx2 = ex - cw / 2, cy2 = eB - eh * 0.42 - ch;
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(cx2 + 4, cy2 + 4, cw, ch);
    x.fillStyle = '#fbf8f0'; x.fillRect(cx2, cy2, cw, ch);
    x.fillStyle = verlauf(x, cy2, cy2 + ch, [0, '#8ac8f4', 0.6, '#d4f0ff', 0.61, '#7ac85a', 1, '#3a8a2a']); x.fillRect(cx2 + cw * 0.06, cy2 + ch * 0.07, cw * 0.88, ch * 0.86);
    x.fillStyle = '#ffd23a'; x.beginPath(); x.arc(cx2 + cw * 0.75, cy2 + ch * 0.28, ch * 0.1, 0, 6.2832); x.fill();
    x.fillStyle = '#e8402a'; x.fillRect(cx2 + cw * 0.22, cy2 + ch * 0.5, cw * 0.18, ch * 0.18); x.fillStyle = '#8a2a1a'; x.beginPath(); x.moveTo(cx2 + cw * 0.2, cy2 + ch * 0.5); x.lineTo(cx2 + cw * 0.31, cy2 + ch * 0.38); x.lineTo(cx2 + cw * 0.42, cy2 + ch * 0.5); x.closePath(); x.fill();
    var tx = W * 0.16, tB = H * 0.92;   // Hocker mit Farbtöpfen und Palette
    x.fillStyle = '#7a4a22'; x.fillRect(tx - u * 0.1, tB - u * 0.14, u * 0.02, u * 0.14); x.fillRect(tx + u * 0.08, tB - u * 0.14, u * 0.02, u * 0.14);
    x.fillStyle = verlauf(x, tB - u * 0.17, tB - u * 0.13, [0, '#c8945a', 1, '#8a5a2a']); x.beginPath(); x.ellipse(tx, tB - u * 0.15, u * 0.13, u * 0.03, 0, 0, 6.2832); x.fill();
    [['#e8302a', -0.07], ['#2a8ae0', 0], ['#ffd23a', 0.07]].forEach(function (p) { var gx = tx + p[1] * u, gy = tB - u * 0.16; x.fillStyle = '#d8dce0'; x.fillRect(gx - u * 0.025, gy - u * 0.06, u * 0.05, u * 0.06); x.fillStyle = p[0]; x.fillRect(gx - u * 0.025, gy - u * 0.06, u * 0.05, u * 0.015); x.strokeStyle = '#8a5a2a'; x.lineWidth = Math.max(1.5, u * 0.005); x.beginPath(); x.moveTo(gx, gy - u * 0.05); x.lineTo(gx + u * 0.02, gy - u * 0.12); x.stroke(); });
    var pX = W * 0.42, pY = H * 0.93, pR = u * 0.09;   // Palette am Boden
    x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(pX + 3, pY + 3, pR, pR * 0.42, -0.1, 0, 6.2832); x.fill();
    x.fillStyle = verlauf(x, pY - pR * 0.4, pY + pR * 0.4, [0, '#f0c88a', 1, '#b8864a']); x.beginPath(); x.ellipse(pX, pY, pR, pR * 0.42, -0.1, 0, 6.2832); x.fill();
    x.fillStyle = '#8a5a2a'; x.beginPath(); x.ellipse(pX - pR * 0.55, pY + pR * 0.05, pR * 0.12, pR * 0.07, 0, 0, 6.2832); x.fill();
    FARB.forEach(function (f, q) { var a = -2.6 + q * 0.5; x.fillStyle = f; x.beginPath(); x.arc(pX + Math.cos(a) * pR * 0.62, pY + Math.sin(a) * pR * 0.26, pR * 0.1, 0, 6.2832); x.fill(); });
  };
  KULISSE.zelt = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i, k, sy = H * 0.42, ufer = H * 0.6;
    x.fillStyle = verlauf(x, 0, sy, [0, '#0a1030', 0.7, '#22306a', 1, '#3a4a80']); x.fillRect(0, 0, W, H);
    sterneMalen(x, W, sy * 0.95, 120, rnd);
    mondMalen(x, W * 0.76, H * 0.12, u * 0.04);
    bergeMalen(x, W, sy, H * 0.1, '#1e2650', '#121a38', rnd, 1, 1);
    x.fillStyle = verlauf(x, sy, ufer, [0, '#2a3a70', 1, '#0e1834']); x.fillRect(0, sy, W, ufer - sy);   // stiller See
    var mg = x.createLinearGradient(0, sy, 0, ufer); mg.addColorStop(0, 'rgba(255,245,210,.5)'); mg.addColorStop(1, 'rgba(255,245,210,0)');
    x.strokeStyle = mg; x.lineWidth = 2;
    for (k = 0; k < 9; k++) { var yy = sy + (ufer - sy) * (k + 0.5) / 9, bb = u * (0.03 + k * 0.006); x.beginPath(); x.moveTo(W * 0.76 - bb, yy); x.lineTo(W * 0.76 + bb, yy); x.stroke(); }
    for (i = 0; i < 18; i++) tanneMalen(x, W * (i / 17) + (rnd() - 0.5) * W * 0.04, sy + H * 0.015, H * (0.07 + rnd() * 0.05), '#0e1a1a');
    boden(x, W, ufer, H, '#1e3a24', '#0a1a10');
    x.fillStyle = verlauf(x, ufer - H * 0.01, ufer + H * 0.02, [0, '#0e1834', 1, '#1e3a24']); x.fillRect(0, ufer - H * 0.01, W, H * 0.03);
    for (i = 0; i < 6; i++) tanneMalen(x, i < 3 ? W * (0.02 + i * 0.05) : W * (0.88 + (i - 3) * 0.05), ufer + H * 0.03, H * (0.2 + rnd() * 0.08), '#0a1610');
    var fx = W * 0.5, fyy = H * 0.86;
    leuchten(x, fx, fyy - H * 0.03, u * 0.75, '255,150,60', 0.45);   // Lagerfeuer-Schein
    function zeltM(cx, yB, b, h, f1, f2) { // Zelt mit warmem Licht drinnen
      x.strokeStyle = 'rgba(220,200,170,.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx, yB - h); x.lineTo(cx - b * 0.9, yB); x.moveTo(cx, yB - h); x.lineTo(cx + b * 0.9, yB); x.stroke();
      x.fillStyle = verlauf(x, yB - h, yB, [0, f1, 1, f2]); x.beginPath(); x.moveTo(cx, yB - h); x.lineTo(cx - b * 0.55, yB); x.lineTo(cx + b * 0.55, yB); x.closePath(); x.fill();
      leuchten(x, cx, yB - h * 0.25, b * 0.7, '255,200,110', 0.6);
      x.fillStyle = '#ffd890'; x.beginPath(); x.moveTo(cx, yB - h * 0.78); x.lineTo(cx - b * 0.2, yB); x.lineTo(cx + b * 0.2, yB); x.closePath(); x.fill();
      x.fillStyle = f2; x.beginPath(); x.moveTo(cx, yB - h * 0.78); x.lineTo(cx + b * 0.2, yB); x.lineTo(cx + b * 0.32, yB); x.closePath(); x.fill();
      x.fillStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.moveTo(cx, yB - h); x.lineTo(cx - b * 0.55, yB); x.lineTo(cx - b * 0.38, yB); x.closePath(); x.fill();
    }
    zeltM(W * 0.2, H * 0.78, u * 0.32, u * 0.24, '#f08a2a', '#a84a10'); zeltM(W * 0.8, H * 0.76, u * 0.28, u * 0.21, '#4ab86a', '#1e6a34');
    var px = W * 0.66, pyB = H * 0.8;   // Laterne am Pfosten
    x.strokeStyle = '#5a3a22'; x.lineWidth = Math.max(2, u * 0.008); x.beginPath(); x.moveTo(px, pyB); x.lineTo(px, pyB - H * 0.17); x.lineTo(px - u * 0.04, pyB - H * 0.17); x.stroke();
    leuchten(x, px - u * 0.04, pyB - H * 0.14, u * 0.12, '255,210,120', 0.8);
    x.fillStyle = '#2a2a2a'; x.fillRect(px - u * 0.055, pyB - H * 0.165, u * 0.03, u * 0.008);
    x.fillStyle = '#ffe6a0'; rundRecht(x, px - u * 0.052, pyB - H * 0.16, u * 0.024, u * 0.04, u * 0.006, u * 0.006); x.fill();
    function scheit(cx, cy, l, rot) { x.save(); x.translate(cx, cy); x.rotate(rot); x.fillStyle = verlauf(x, -l * 0.08, l * 0.08, [0, '#8a5a32', 1, '#3a2010']); rundRecht(x, -l / 2, -l * 0.08, l, l * 0.16, l * 0.08, l * 0.08); x.fill(); x.fillStyle = '#c8945a'; x.beginPath(); x.ellipse(l / 2, 0, l * 0.04, l * 0.08, 0, 0, 6.2832); x.fill(); x.restore(); }
    scheit(W * 0.3, H * 0.94, u * 0.26, 0.15); scheit(W * 0.72, H * 0.95, u * 0.24, -0.12);   // Sitz-Stämme
    for (k = 0; k < 9; k++) { var sa = k / 9 * 6.2832; x.fillStyle = k % 2 ? '#6a6a72' : '#8a8a92'; x.beginPath(); x.ellipse(fx + Math.cos(sa) * u * 0.07, fyy + Math.sin(sa) * u * 0.025, u * 0.022, u * 0.014, 0, 0, 6.2832); x.fill(); }
    scheit(fx, fyy - u * 0.01, u * 0.12, 0.5); scheit(fx, fyy - u * 0.01, u * 0.12, -0.5);
    [['#e8401a', 0.065, 0.12], ['#ff9a2a', 0.05, 0.095], ['#ffe070', 0.03, 0.06]].forEach(function (f) {   // Flammen stehen still
      x.fillStyle = f[0]; x.beginPath(); x.moveTo(fx - u * f[1], fyy - u * 0.015);
      x.quadraticCurveTo(fx - u * f[1] * 0.9, fyy - u * f[2] * 0.6, fx - u * f[1] * 0.2, fyy - u * f[2] * 1.1);
      x.quadraticCurveTo(fx, fyy - u * f[2] * 0.7, fx + u * f[1] * 0.25, fyy - u * f[2]);
      x.quadraticCurveTo(fx + u * f[1] * 1.1, fyy - u * f[2] * 0.5, fx + u * f[1], fyy - u * 0.015); x.closePath(); x.fill();
    });
    punkteMalen(x, W, H * 0.5, H * 0.75, 14, rnd, 'gluehen');
    punkteMalen(x, W * 0.2, H * 0.7, H * 0.8, 4, rnd, 'funken');
  };
  KULISSE.glas = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i, k, fy = H * 0.72;
    x.fillStyle = verlauf(x, 0, fy, [0, '#e4f6f0', 1, '#a8d4b8']); x.fillRect(0, 0, W, H);
    for (i = 0; i < 4; i++) palmeMalen(x, W * (0.15 + i * 0.24 + rnd() * 0.05), fy, H * (0.3 + rnd() * 0.1), 'rgba(40,110,60,.7)', (rnd() - 0.5) * 0.6);   // Pflanzen hinten
    for (i = 0; i < 14; i++) { var bx = W * (i / 13), br = u * (0.06 + rnd() * 0.05); var bg = x.createRadialGradient(bx - br * 0.3, fy - br * 0.5, br * 0.1, bx, fy - br * 0.2, br); bg.addColorStop(0, '#7ac86a'); bg.addColorStop(1, '#2a6a32'); x.fillStyle = bg; x.beginPath(); x.arc(bx, fy - br * 0.2, br, 3.1416, 6.2832); x.fill(); if (i % 3 === 1) { x.fillStyle = ['#ff6aa8', '#ffd23a', '#ff8a4a'][i % 3]; for (var q = 0; q < 4; q++) { x.beginPath(); x.arc(bx + (rnd() - 0.5) * br, fy - br * (0.3 + rnd() * 0.5), Math.max(1.5, u * 0.007), 0, 6.2832); x.fill(); } } }
    x.save(); x.globalCompositeOperation = 'lighter';
    for (k = 0; k < 5; k++) { var lx = W * (0.1 + k * 0.22); x.fillStyle = 'rgba(255,255,230,.09)'; x.beginPath(); x.moveTo(lx, 0); x.lineTo(lx + W * 0.08, 0); x.lineTo(lx + W * 0.2, fy); x.lineTo(lx + W * 0.06, fy); x.closePath(); x.fill(); }
    x.restore();
    x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = Math.max(2.5, u * 0.01);   // weißes Eisengerüst mit Glasbogen
    var nb = 8;
    for (k = 0; k <= nb; k++) { var gx = W * k / nb; x.beginPath(); x.moveTo(gx, fy); x.lineTo(gx, H * 0.2); x.quadraticCurveTo(gx + (W * 0.5 - gx) * 0.5, H * 0.02, W * 0.5, -H * 0.02); x.stroke(); }
    x.lineWidth = Math.max(1.5, u * 0.006);
    [0.2, 0.35, 0.5].forEach(function (q) { x.beginPath(); x.moveTo(0, H * q); x.lineTo(W, H * q); x.stroke(); });
    x.beginPath(); x.ellipse(W * 0.5, H * 0.2, W * 0.5, H * 0.17, 0, 3.1416, 6.2832); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 2;
    for (k = 0; k < 8; k++) { var rx0 = rnd() * W, ry0 = H * (0.22 + rnd() * 0.35); x.beginPath(); x.moveTo(rx0, ry0); x.lineTo(rx0 + u * 0.05, ry0 - u * 0.05); x.stroke(); }   // Spiegelungen
    function ampel(cx, yE) { // Hängekorb mit Ranken und Blüten
      x.strokeStyle = 'rgba(80,60,40,.7)'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx, 0); x.lineTo(cx - u * 0.03, yE); x.moveTo(cx, 0); x.lineTo(cx + u * 0.03, yE); x.stroke();
      x.fillStyle = verlauf(x, yE, yE + u * 0.04, [0, '#d8784a', 1, '#8a3a1a']); x.beginPath(); x.moveTo(cx - u * 0.04, yE); x.lineTo(cx + u * 0.04, yE); x.lineTo(cx + u * 0.03, yE + u * 0.04); x.lineTo(cx - u * 0.03, yE + u * 0.04); x.closePath(); x.fill();
      for (var q = 0; q < 5; q++) {
        var rx = cx + (q - 2) * u * 0.02, rl = u * (0.08 + rnd() * 0.1);
        x.strokeStyle = '#3a8a3a'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(rx, yE + u * 0.01); x.quadraticCurveTo(rx + (q - 2) * u * 0.015, yE + rl * 0.5, rx + (q - 2) * u * 0.01, yE + rl); x.stroke();
        for (var b = 1; b < 5; b++) { var by = yE + rl * b / 5, bx = rx + (q - 2) * u * 0.01 * b / 5; x.fillStyle = b % 2 ? '#5ab04a' : '#3a8a3a'; x.beginPath(); x.ellipse(bx + (b % 2 ? 3 : -3), by, u * 0.009, u * 0.005, b % 2 ? 0.5 : -0.5, 0, 6.2832); x.fill(); }
        if (q % 2 === 0) { x.fillStyle = '#ff6aa8'; x.beginPath(); x.arc(rx + (q - 2) * u * 0.01, yE + rl, u * 0.008, 0, 6.2832); x.fill(); }
      }
    }
    ampel(W * 0.2, H * 0.12); ampel(W * 0.5, H * 0.07); ampel(W * 0.8, H * 0.13);
    x.fillStyle = verlauf(x, fy, H, [0, '#d8d0c0', 1, '#9a9282']); x.fillRect(0, fy, W, H - fy);   // Fliesenboden
    var rows = 6;
    for (k = 0; k < rows; k++) {
      var y0 = fy + (H - fy) * Math.pow(k / rows, 1.3), y1 = fy + (H - fy) * Math.pow((k + 1) / rows, 1.3), n = 10;
      for (var c = -n; c < n; c++) {
        if ((k + c + 100) % 2) continue;
        var t0 = W * 0.5 + c * W * 0.04 * (1 + k * 0.5), t1 = W * 0.5 + (c + 1) * W * 0.04 * (1 + k * 0.5), b0 = W * 0.5 + c * W * 0.04 * (1 + (k + 1) * 0.5), b1 = W * 0.5 + (c + 1) * W * 0.04 * (1 + (k + 1) * 0.5);
        x.fillStyle = 'rgba(160,90,60,.35)'; x.beginPath(); x.moveTo(t0, y0); x.lineTo(t1, y0); x.lineTo(b1, y1); x.lineTo(b0, y1); x.closePath(); x.fill();
      }
    }
    function topf(cx, yB, s, art) { // Tontopf mit Pflanze
      if (art === 0) { for (var q = 0; q < 7; q++) { var a = -2.6 + q * 0.37; x.fillStyle = q % 2 ? '#4a9a3a' : '#2e7a2a'; x.beginPath(); x.ellipse(cx + Math.cos(a) * s * 0.55, yB - s * 0.9 + Math.sin(a) * s * 0.55, s * 0.35, s * 0.12, a, 0, 6.2832); x.fill(); } }
      else if (art === 1) { x.strokeStyle = '#3a8a3a'; x.lineWidth = Math.max(1, s * 0.06); for (var q2 = 0; q2 < 3; q2++) { x.beginPath(); x.moveTo(cx, yB - s * 0.8); x.lineTo(cx + (q2 - 1) * s * 0.3, yB - s * 1.6); x.stroke(); x.fillStyle = ['#ff6aa8', '#ffd23a', '#a84ae0'][q2]; for (var p = 0; p < 5; p++) { var pa = p * 1.2566; x.beginPath(); x.arc(cx + (q2 - 1) * s * 0.3 + Math.cos(pa) * s * 0.1, yB - s * 1.6 + Math.sin(pa) * s * 0.1, s * 0.09, 0, 6.2832); x.fill(); } } }
      else { x.fillStyle = '#5aa04a'; for (var q3 = 0; q3 < 5; q3++) { x.beginPath(); x.ellipse(cx + (q3 - 2) * s * 0.14, yB - s * 1.05, s * 0.09, s * 0.32, (q3 - 2) * 0.25, 0, 6.2832); x.fill(); } }
      x.fillStyle = verlauf(x, yB - s * 0.8, yB, [0, '#e08a5a', 1, '#9a4a22']); x.beginPath(); x.moveTo(cx - s * 0.42, yB - s * 0.8); x.lineTo(cx + s * 0.42, yB - s * 0.8); x.lineTo(cx + s * 0.32, yB); x.lineTo(cx - s * 0.32, yB); x.closePath(); x.fill();
      x.fillStyle = '#c8683a'; x.fillRect(cx - s * 0.46, yB - s * 0.86, s * 0.92, s * 0.14);
    }
    x.fillStyle = '#8a8a8a'; x.fillRect(0, fy - H * 0.05, W * 0.24, H * 0.012); x.fillRect(W * 0.76, fy - H * 0.05, W * 0.24, H * 0.012);   // Regalbretter an den Seiten
    topf(W * 0.05, fy - H * 0.05, u * 0.06, 0); topf(W * 0.13, fy - H * 0.05, u * 0.05, 1); topf(W * 0.2, fy - H * 0.05, u * 0.045, 2);
    topf(W * 0.81, fy - H * 0.05, u * 0.05, 2); topf(W * 0.88, fy - H * 0.05, u * 0.055, 1); topf(W * 0.95, fy - H * 0.05, u * 0.05, 0);
    topf(W * 0.1, H * 0.97, u * 0.11, 0); topf(W * 0.9, H * 0.98, u * 0.12, 1);
    var gx2 = W * 0.7, gy2 = H * 0.92, gs = u * 0.05;   // grüne Gießkanne
    x.fillStyle = verlauf(x, gy2 - gs, gy2, [0, '#5ac87a', 1, '#1e7a3a']); rundRecht(x, gx2 - gs, gy2 - gs, gs * 2, gs, gs * 0.2, gs * 0.1); x.fill();
    x.strokeStyle = '#1e7a3a'; x.lineWidth = Math.max(2, gs * 0.18); x.lineCap = 'round'; x.beginPath(); x.moveTo(gx2 + gs * 0.9, gy2 - gs * 0.5); x.lineTo(gx2 + gs * 1.8, gy2 - gs * 1.2); x.stroke();
    x.beginPath(); x.arc(gx2 - gs * 0.2, gy2 - gs, gs * 0.55, 3.3, 6.1); x.stroke();
    function monstera(cx, cy, r, rot) { // großes Blatt mit Schlitzen
      x.save(); x.translate(cx, cy); x.rotate(rot);
      x.fillStyle = verlauf(x, -r, r, [0, '#4aaa4a', 1, '#1e6a2a']); x.beginPath(); x.moveTo(0, r); x.bezierCurveTo(-r * 1.2, r * 0.6, -r * 1.1, -r * 0.9, 0, -r * 0.7); x.bezierCurveTo(r * 1.1, -r * 0.9, r * 1.2, r * 0.6, 0, r); x.fill();
      x.fillStyle = 'rgba(168,212,184,1)';
      for (var q = 0; q < 3; q++) { var yy = -r * 0.35 + q * r * 0.4; x.beginPath(); x.ellipse(-r * 0.72, yy, r * 0.28, r * 0.05, 0.3, 0, 6.2832); x.fill(); x.beginPath(); x.ellipse(r * 0.72, yy, r * 0.28, r * 0.05, -0.3, 0, 6.2832); x.fill(); }
      x.strokeStyle = 'rgba(200,255,200,.5)'; x.lineWidth = Math.max(1, r * 0.03); x.beginPath(); x.moveTo(0, r); x.lineTo(0, -r * 0.65); x.stroke();
      x.restore();
    }
    monstera(W * 0.03, H * 0.62, u * 0.12, 0.6); monstera(W * 0.97, H * 0.6, u * 0.13, -0.6);
    function falter(cx, cy, s, f) { x.fillStyle = f; x.beginPath(); x.ellipse(cx - s * 0.5, cy - s * 0.2, s * 0.5, s * 0.35, -0.5, 0, 6.2832); x.fill(); x.beginPath(); x.ellipse(cx + s * 0.5, cy - s * 0.2, s * 0.5, s * 0.35, 0.5, 0, 6.2832); x.fill(); x.beginPath(); x.ellipse(cx - s * 0.35, cy + s * 0.3, s * 0.3, s * 0.22, 0.4, 0, 6.2832); x.fill(); x.beginPath(); x.ellipse(cx + s * 0.35, cy + s * 0.3, s * 0.3, s * 0.22, -0.4, 0, 6.2832); x.fill(); x.fillStyle = '#2a1a1a'; x.fillRect(cx - s * 0.05, cy - s * 0.4, s * 0.1, s * 0.9); }
    falter(W * 0.35, H * 0.3, u * 0.03, '#ff9a2a'); falter(W * 0.66, H * 0.42, u * 0.025, '#4aa8ff');
  };
  KULISSE.suedsee = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i, k, hz = H * 0.36, st = H * 0.74;
    x.fillStyle = verlauf(x, 0, hz, [0, '#2a8ae8', 0.7, '#9ad8ff', 1, '#e4f8ff']); x.fillRect(0, 0, W, H);
    sonneMalen(x, W * 0.22, H * 0.1, u * 0.05);
    wolkeMalen(x, W * 0.62, H * 0.08, u * 0.035); wolkeMalen(x, W * 0.88, H * 0.18, u * 0.025); wolkeMalen(x, W * 0.4, H * 0.22, u * 0.02);
    x.fillStyle = verlauf(x, hz, st, [0, '#1a6ab0', 0.35, '#1ea8c8', 1, '#5ae4d8']); x.fillRect(0, hz, W, st - hz);   // Lagune
    x.fillStyle = '#3a8a4a'; x.beginPath(); x.moveTo(W * 0.62, hz + 1); x.quadraticCurveTo(W * 0.72, hz - H * 0.07, W * 0.86, hz - H * 0.025); x.quadraticCurveTo(W * 0.94, hz - H * 0.01, W * 1.02, hz + 1); x.closePath(); x.fill();   // Insel in der Ferne
    for (k = 0; k < 4; k++) palmeMalen(x, W * (0.68 + k * 0.07), hz, H * 0.05, '#1e5a2a', 0.2 - k * 0.1);
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineCap = 'round';
    for (k = 0; k < 40; k++) { var wy = hz + Math.pow(rnd(), 1.4) * (st - hz), wx = rnd() * W, wl = 4 + (wy - hz) * 0.08; x.lineWidth = 0.8 + (wy - hz) / (st - hz) * 1.2; x.beginPath(); x.moveTo(wx, wy); x.lineTo(wx + wl, wy); x.stroke(); }
    function huette(cx, yW, b) { // Wasser-Bungalow auf Stelzen mit Strohdach
      x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(cx - b * 0.55, yW + b * 0.02, b * 1.1, b * 0.06);
      x.strokeStyle = '#6a4a2a'; x.lineWidth = Math.max(1.5, b * 0.04); for (var q = 0; q < 4; q++) { x.beginPath(); x.moveTo(cx - b * 0.45 + q * b * 0.3, yW); x.lineTo(cx - b * 0.45 + q * b * 0.3, yW - b * 0.25); x.stroke(); }
      x.fillStyle = '#a8784a'; x.fillRect(cx - b * 0.55, yW - b * 0.3, b * 1.1, b * 0.07);
      x.fillStyle = verlauf(x, yW - b * 0.62, yW - b * 0.25, [0, '#f4e0c0', 1, '#c8a878']); x.fillRect(cx - b * 0.4, yW - b * 0.6, b * 0.8, b * 0.32);
      x.fillStyle = '#5ab0d0'; x.fillRect(cx - b * 0.1, yW - b * 0.52, b * 0.2, b * 0.22);
      x.fillStyle = verlauf(x, yW - b, yW - b * 0.55, [0, '#d8a85a', 1, '#8a5a22']); x.beginPath(); x.moveTo(cx, yW - b * 1.0); x.lineTo(cx - b * 0.62, yW - b * 0.55); x.lineTo(cx + b * 0.62, yW - b * 0.55); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(90,50,10,.45)'; x.lineWidth = 0.8; for (var s = 1; s < 5; s++) { x.beginPath(); x.moveTo(cx - b * 0.62 * s / 5, yW - b + b * 0.45 * s / 5); x.lineTo(cx + b * 0.62 * s / 5, yW - b + b * 0.45 * s / 5); x.stroke(); }
    }
    var hy = hz + (st - hz) * 0.32, HX = [0.12, 0.3, 0.48];
    x.fillStyle = '#a8784a'; x.fillRect(0, hy - u * 0.004, W * 0.5, Math.max(2, u * 0.008));   // Steg
    x.fillStyle = '#6a4a2a'; for (k = 0; k < 9; k++) x.fillRect(W * (0.02 + k * 0.06), hy, Math.max(1, u * 0.004), u * 0.02);
    HX.forEach(function (q, n) { huette(W * q, hy + n * 0, u * (0.1 - n * 0.012)); });
    var kx = W * 0.72, ky = hz + (st - hz) * 0.62;   // Auslegerboot
    x.fillStyle = 'rgba(0,60,90,.3)'; x.beginPath(); x.ellipse(kx, ky + u * 0.012, u * 0.1, u * 0.012, 0, 0, 6.2832); x.fill();
    x.fillStyle = '#8a4a1a'; x.beginPath(); x.moveTo(kx - u * 0.1, ky - u * 0.01); x.quadraticCurveTo(kx, ky + u * 0.025, kx + u * 0.1, ky - u * 0.01); x.lineTo(kx + u * 0.08, ky); x.lineTo(kx - u * 0.08, ky); x.closePath(); x.fill();
    x.strokeStyle = '#6a3a12'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(kx - u * 0.03, ky - u * 0.005); x.lineTo(kx - u * 0.03, ky - u * 0.04); x.lineTo(kx + u * 0.04, ky - u * 0.04); x.lineTo(kx + u * 0.04, ky - u * 0.005); x.stroke();
    x.fillStyle = '#c89a5a'; x.fillRect(kx - u * 0.06, ky - u * 0.045, u * 0.13, u * 0.006);
    x.fillStyle = verlauf(x, st - H * 0.02, H, [0, '#fff2cc', 0.3, '#f4dca0', 1, '#d8b070']);   // weißer Sandstrand
    x.beginPath(); x.moveTo(0, st + H * 0.02); x.quadraticCurveTo(W * 0.35, st - H * 0.03, W * 0.6, st + H * 0.005); x.quadraticCurveTo(W * 0.85, st + H * 0.03, W, st - H * 0.01); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = Math.max(2, u * 0.008); x.beginPath(); x.moveTo(0, st + H * 0.015); x.quadraticCurveTo(W * 0.35, st - H * 0.035, W * 0.6, st); x.quadraticCurveTo(W * 0.85, st + H * 0.025, W, st - H * 0.015); x.stroke();
    function palme(cx, yB, h, neig) { // Palme mit Ringen am Stamm, Wedeln mit Fiedern und Kokosnüssen
      var tx = cx + neig * h * 0.35, ty = yB - h, b = h * 0.045;
      x.strokeStyle = '#8a6a42'; x.lineCap = 'round'; x.lineWidth = b; x.beginPath(); x.moveTo(cx, yB); x.quadraticCurveTo(cx + neig * h * 0.05, yB - h * 0.6, tx, ty); x.stroke();
      x.strokeStyle = 'rgba(60,40,20,.5)'; x.lineWidth = Math.max(1, b * 0.18);
      for (var q = 1; q < 14; q++) { var s = q / 14, px = (1 - s) * (1 - s) * cx + 2 * (1 - s) * s * (cx + neig * h * 0.05) + s * s * tx, py = (1 - s) * (1 - s) * yB + 2 * (1 - s) * s * (yB - h * 0.6) + s * s * ty; x.beginPath(); x.moveTo(px - b * 0.5, py); x.lineTo(px + b * 0.5, py - b * 0.15); x.stroke(); }
      for (var f = 0; f < 8; f++) {
        var a = -Math.PI / 2 + (f - 3.5) * 0.48, l = h * (0.42 + (f % 2) * 0.08), ex = tx + Math.cos(a) * l, ey = ty + Math.sin(a) * l + h * 0.2, mx = tx + Math.cos(a) * l * 0.55, my = ty + Math.sin(a) * l * 0.55 - h * 0.06;
        x.strokeStyle = '#2e6a2a'; x.lineWidth = Math.max(1.2, h * 0.008); x.beginPath(); x.moveTo(tx, ty); x.quadraticCurveTo(mx, my, ex, ey); x.stroke();
        for (var z = 1; z < 10; z++) {
          var s2 = z / 10, qx = (1 - s2) * (1 - s2) * tx + 2 * (1 - s2) * s2 * mx + s2 * s2 * ex, qy = (1 - s2) * (1 - s2) * ty + 2 * (1 - s2) * s2 * my + s2 * s2 * ey, fl = h * 0.09 * (1 - s2 * 0.6);
          x.strokeStyle = z % 2 ? '#3a9a3a' : '#2a7a30'; x.lineWidth = Math.max(1, h * 0.012);
          x.beginPath(); x.moveTo(qx, qy); x.lineTo(qx + Math.cos(a + 1.2) * fl, qy + Math.sin(a + 1.2) * fl + fl * 0.5); x.moveTo(qx, qy); x.lineTo(qx + Math.cos(a - 1.2) * fl, qy + Math.sin(a - 1.2) * fl + fl * 0.5); x.stroke();
        }
      }
      for (var c = 0; c < 3; c++) { var kg = x.createRadialGradient(tx + (c - 1) * h * 0.035 - h * 0.008, ty + h * 0.03, 1, tx + (c - 1) * h * 0.035, ty + h * 0.04, h * 0.026); kg.addColorStop(0, '#a87a4a'); kg.addColorStop(1, '#4a2e12'); x.fillStyle = kg; x.beginPath(); x.arc(tx + (c - 1) * h * 0.035, ty + h * 0.04 + (c % 2) * h * 0.012, h * 0.026, 0, 6.2832); x.fill(); }
    }
    palme(W * 0.06, H * 0.97, H * 0.36, 0.4); palme(W * 0.95, H * 0.98, H * 0.3, -0.45);
    function seestern(cx, cy, r, rot) { x.fillStyle = '#ff7a4a'; x.beginPath(); for (var e = 0; e < 10; e++) { var a = rot + e * 0.6283, rr = e % 2 ? r * 0.42 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.7); } x.closePath(); x.fill(); x.fillStyle = 'rgba(255,230,200,.7)'; x.beginPath(); x.arc(cx, cy, r * 0.15, 0, 6.2832); x.fill(); }
    seestern(W * 0.3, H * 0.9, u * 0.035, 0.3); seestern(W * 0.62, H * 0.94, u * 0.028, 1.1);
    for (k = 0; k < 6; k++) { var mx = W * (0.15 + rnd() * 0.7), my = H * (0.82 + rnd() * 0.15); x.fillStyle = ['#ffe4ec', '#fff4dc', '#f4c8d8'][k % 3]; x.beginPath(); x.arc(mx, my, u * 0.012, 3.1416, 6.2832); x.closePath(); x.fill(); }
    function hibiskus(cx, cy, r) { for (var p = 0; p < 5; p++) { var a = p * 1.2566; x.fillStyle = '#e8304a'; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.5, r * 0.35, a, 0, 6.2832); x.fill(); } x.fillStyle = '#ffd23a'; x.beginPath(); x.arc(cx, cy, r * 0.18, 0, 6.2832); x.fill(); }
    hibiskus(W * 0.18, H * 0.86, u * 0.03); hibiskus(W * 0.84, H * 0.88, u * 0.035);
  };
  KULISSE.pilze = function (x, W, H, rnd) {
    var u = Math.min(W, H * 0.62), i, k, bo = H * 0.6;
    x.fillStyle = verlauf(x, 0, bo, [0, '#1a1040', 0.55, '#4a2a6a', 1, '#b85a7a']); x.fillRect(0, 0, W, H);
    sterneMalen(x, W, H * 0.35, 70, rnd);
    mondMalen(x, W * 0.3, H * 0.1, u * 0.035);
    for (i = 0; i < 16; i++) tanneMalen(x, W * (i / 15) + (rnd() - 0.5) * W * 0.05, bo, H * (0.16 + rnd() * 0.1), '#2a1a40');
    for (i = 0; i < 10; i++) tanneMalen(x, W * (i / 9) + (rnd() - 0.5) * W * 0.06, bo + H * 0.02, H * (0.2 + rnd() * 0.1), '#1a1030');
    boden(x, W, bo, H, '#2a4a34', '#0e1a14');
    for (k = 0; k < 60; k++) { var mx = rnd() * W, my = bo + rnd() * (H - bo); x.fillStyle = 'rgba(120,200,140,' + (0.1 + rnd() * 0.15) + ')'; x.beginPath(); x.arc(mx, my, 1 + rnd() * 2.5, 0, 6.2832); x.fill(); }
    function pilz(cx, yB, h, f1, f2, punkte, glueh, haus) { // großer Pilz – manche leuchten, einer ist ein Häuschen
      var sb = h * 0.18, kr = h * 0.48, ky = yB - h * 0.78;
      if (glueh) leuchten(x, cx, ky, kr * 2.2, glueh, 0.45);
      x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(cx, yB, sb * 1.6, sb * 0.35, 0, 0, 6.2832); x.fill();
      x.fillStyle = verlauf(x, ky, yB, [0, '#f4ead4', 1, '#c8b898']);
      x.beginPath(); x.moveTo(cx - sb * 0.8, ky); x.quadraticCurveTo(cx - sb * 1.1, yB - h * 0.3, cx - sb * 1.2, yB); x.lineTo(cx + sb * 1.2, yB); x.quadraticCurveTo(cx + sb * 1.1, yB - h * 0.3, cx + sb * 0.8, ky); x.closePath(); x.fill();
      x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(cx - sb * 0.6, ky, sb * 0.25, h * 0.6);
      if (haus) {
        x.fillStyle = '#6a3a1a'; rundRecht(x, cx - sb * 0.45, yB - h * 0.32, sb * 0.9, h * 0.32, sb * 0.45, 0); x.fill();
        x.fillStyle = '#ffd24a'; x.beginPath(); x.arc(cx + sb * 0.25, yB - h * 0.16, sb * 0.08, 0, 6.2832); x.fill();
        leuchten(x, cx, yB - h * 0.52, sb * 1.2, '255,210,120', 0.8); x.fillStyle = '#ffe6a0'; x.beginPath(); x.arc(cx, yB - h * 0.52, sb * 0.3, 0, 6.2832); x.fill();
        x.strokeStyle = '#6a3a1a'; x.lineWidth = Math.max(1, sb * 0.08); x.beginPath(); x.moveTo(cx - sb * 0.3, yB - h * 0.52); x.lineTo(cx + sb * 0.3, yB - h * 0.52); x.moveTo(cx, yB - h * 0.52 - sb * 0.3); x.lineTo(cx, yB - h * 0.52 + sb * 0.3); x.stroke();
      }
      x.fillStyle = 'rgba(120,90,70,.9)'; x.beginPath(); x.ellipse(cx, ky, kr * 0.92, kr * 0.2, 0, 0, 6.2832); x.fill();
      var g = x.createRadialGradient(cx - kr * 0.35, ky - kr * 0.55, kr * 0.1, cx, ky - kr * 0.2, kr * 1.1); g.addColorStop(0, f1); g.addColorStop(1, f2);
      x.fillStyle = g; x.beginPath(); x.moveTo(cx - kr, ky); x.bezierCurveTo(cx - kr, ky - kr * 0.95, cx + kr, ky - kr * 0.95, cx + kr, ky); x.quadraticCurveTo(cx, ky + kr * 0.12, cx - kr, ky); x.fill();
      x.fillStyle = 'rgba(255,255,255,.92)';
      for (var q = 0; q < punkte; q++) { var pa = -2.7 + q * (2.4 / Math.max(1, punkte - 1)) + (rnd() - 0.5) * 0.2, pd = kr * (0.45 + (q % 2) * 0.3); x.beginPath(); x.ellipse(cx + Math.cos(pa) * pd, ky - kr * 0.1 + Math.sin(pa) * pd * 0.62, kr * 0.09, kr * 0.065, 0, 0, 6.2832); x.fill(); }
      x.fillStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.ellipse(cx - kr * 0.4, ky - kr * 0.45, kr * 0.25, kr * 0.1, -0.5, 0, 6.2832); x.fill();
    }
    pilz(W * 0.12, H * 0.92, H * 0.42, '#ff6a5a', '#a8101a', 7, null, true);
    pilz(W * 0.88, H * 0.9, H * 0.36, '#9ae8ff', '#2a6ad8', 5, '120,200,255', false);
    pilz(W * 0.72, H * 0.75, H * 0.18, '#ffd07a', '#d8701a', 4, null, false);
    pilz(W * 0.3, H * 0.72, H * 0.14, '#e8a8ff', '#8a3ad0', 4, '220,150,255', false);
    pilz(W * 0.5, H * 0.66, H * 0.09, '#9ae8ff', '#2a6ad8', 3, '120,200,255', false);
    for (k = 0; k < 9; k++) { var sx = W * (0.25 + rnd() * 0.5), sy = H * (0.82 + rnd() * 0.15), sr = u * (0.012 + rnd() * 0.01); leuchten(x, sx, sy - sr, sr * 4, '140,255,200', 0.5); x.fillStyle = '#c8fff0'; x.beginPath(); x.ellipse(sx, sy - sr, sr, sr * 0.6, 0, 3.1416, 6.2832); x.fill(); x.fillStyle = '#e8f4e0'; x.fillRect(sx - sr * 0.15, sy - sr, sr * 0.3, sr); }   // kleine Leuchtpilze
    punkteMalen(x, W, H * 0.3, H * 0.85, 22, rnd, 'gluehen');
  };

  function maleKulisse(x, W, H, info) {
    var rnd = zufallsFolge(1000 + info.w * 7);
    x.save();
    (KULISSE[info.th.id] || KULISSE.stube)(x, W, H, rnd);
    tageszeitMalen(x, W, H, info.zeit, rnd);
    if (info.deko) dekoMalen(x, W, H, info.deko, zufallsFolge(5000 + info.w * 13));
    // Vignette: Ränder etwas dunkler, damit Schalen und Knöpfe davor ruhig stehen
    var g = x.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.35, W / 2, H * 0.45, Math.max(W, H) * 0.8);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.restore();
  }

  /* =====================================================================
     3. BELOHNUNGEN
     ===================================================================== */

  var FREI = [
    { ab: 0, art: 'sorte', id: 'klassisch', name: 'Klassische Münzen', sym: 'm', text: 'Kupfer, Silber, Gold' },
    // 14.12.: Standard ist jetzt das Bild der jeweiligen Welt – die alten Hintergründe bleiben zur Wahl
    { ab: 0, art: 'bg', id: 'welt', name: 'Bild der Welt', sym: 'linear-gradient(#5fa8e8 50%,#5aa83a 50%)', text: 'wechselt mit jeder Welt' },
    { ab: 0, art: 'bg', id: 'holz', name: 'Holztisch', sym: 'linear-gradient(#dba565,#8a5426)', text: 'warm und gemütlich' },
    { ab: 8, art: 'bg', id: 'samt', name: 'Grüner Samt', sym: 'radial-gradient(#40a06a,#0d3d23)', text: 'wie am Spieltisch' },
    { ab: 18, art: 'sorte', id: 'edel', name: 'Edelstein-Münzen', sym: 'm', text: 'funkelnd und bunt' },
    { ab: 30, art: 'bg', id: 'truhe', name: 'Schatztruhe', sym: 'linear-gradient(#73401c 55%,#e0a030)', text: 'dunkles Holz, goldener Schein' },
    { ab: 45, art: 'sorte', id: 'bonbon', name: 'Bonbon-Münzen', sym: 'm', text: 'zuckersüß gestreift' },
    // 09.12.: mehr zum Freischalten, weil es jetzt tausende Level gibt
    { ab: 90, art: 'bg', id: 'nacht', name: 'Sternenhimmel', sym: 'radial-gradient(#3a4f8a,#0c1430)', text: 'Silber unter Sternen' },
    { ab: 140, art: 'sorte', id: 'pastell', name: 'Pastell-Münzen', sym: 'm', text: 'zart und freundlich' },
    { ab: 200, art: 'bg', id: 'wiese', name: 'Sommerwiese', sym: 'linear-gradient(#9fd86a,#4f9a2c)', text: 'Körbe im Gras' },
    // 14.12. abends: damit auch nach Level 70 immer wieder etwas Neues kommt (Abstände wachsen mit)
    { ab: 300, art: 'sorte', id: 'meer', name: 'Muschel-Münzen', sym: 'm', text: 'Meeresfarben mit Wellen' },
    { ab: 450, art: 'sorte', id: 'blume', name: 'Blüten-Münzen', sym: 'm', text: 'mit zarter Blüte' },
    { ab: 650, art: 'sorte', id: 'stern', name: 'Sternen-Münzen', sym: 'm', text: 'mit funkelndem Stern' },
    { ab: 900, art: 'sorte', id: 'herbst', name: 'Herbstlaub-Münzen', sym: 'm', text: 'warme Farben mit Blatt' },
    { ab: 1100, art: 'bg', id: 'marmor', name: 'Marmorsaal', sym: 'linear-gradient(135deg,#f6f2ec,#b8ae9f)', text: 'hell und edel' },
    { ab: 1250, art: 'sorte', id: 'schatz', name: 'Schatz-Münzen', sym: 'm', text: 'Goldrand, bunte Mitte' },
    { ab: 1700, art: 'sorte', id: 'perle', name: 'Perlmutt-Münzen', sym: 'm', text: 'schimmern wie Perlen' },
    { ab: 2200, art: 'bg', id: 'kammer', name: 'Schatzkammer', sym: 'radial-gradient(circle at 50% 100%,#ffcf5a,#7a3aa0 60%,#2a0a3c)', text: 'Gold im Kerzenschein' },
    // 14.12. nachts: für ganz weit hinten (Tagesaufgaben und Feste bringen jetzt mehr Sterne)
    { ab: 3000, art: 'sorte', id: 'herz', name: 'Herz-Münzen', sym: 'm', text: 'mit kleinem Herz' },
    { ab: 4000, art: 'sorte', id: 'pfote', name: 'Pfoten-Münzen', sym: 'm', text: 'mit Hundepfote' },
    { ab: 5500, art: 'sorte', id: 'klee', name: 'Glücksklee-Münzen', sym: 'm', text: 'mit vierblättrigem Klee' },
    { ab: 7500, art: 'sorte', id: 'mond', name: 'Mond-Münzen', sym: 'm', text: 'mit Mondsichel' },
    { ab: 10000, art: 'sorte', id: 'krone', name: 'Kronen-Münzen', sym: 'm', text: 'königlich geprägt' },
    { ab: 13000, art: 'sorte', id: 'flocke', name: 'Eiskristall-Münzen', sym: 'm', text: 'mit Schneeflocke' },
    // 14.12. nachts: damit es auch nach Level 4.000 immer wieder etwas freizuschalten gibt
    { ab: 16000, art: 'sorte', id: 'sonne', name: 'Sonnen-Münzen', sym: 'm', text: 'mit strahlender Sonne' },
    { ab: 20000, art: 'sorte', id: 'note', name: 'Noten-Münzen', sym: 'm', text: 'mit Musiknoten' },
    { ab: 25000, art: 'sorte', id: 'anker', name: 'Anker-Münzen', sym: 'm', text: 'mit Schiffsanker' },
    { ab: 31000, art: 'sorte', id: 'falterm', name: 'Schmetterlings-Münzen', sym: 'm', text: 'mit Schmetterling' },
    { ab: 38000, art: 'sorte', id: 'pilz', name: 'Glückspilz-Münzen', sym: 'm', text: 'mit kleinem Pilz' },
    { ab: 47000, art: 'sorte', id: 'fisch', name: 'Fisch-Münzen', sym: 'm', text: 'mit kleinem Fisch' },
    { ab: 58000, art: 'sorte', id: 'schluessel', name: 'Schlüssel-Münzen', sym: 'm', text: 'mit altem Schlüssel' },
    { ab: 72000, art: 'sorte', id: 'segel', name: 'Segel-Münzen', sym: 'm', text: 'mit Segelboot' },
    { ab: 90000, art: 'sorte', id: 'diamant', name: 'Diamant-Münzen', sym: 'm', text: 'mit geschliffenem Diamant' },
    { ab: 120000, art: 'sorte', id: 'kompass', name: 'Kompass-Münzen', sym: 'm', text: 'mit Windrose' }
  ];  // Reihenfolge nach „ab“ – naechstesFrei() nimmt den ersten, der noch fehlt
  var STERNE_JE_STUFE = 6;

  // 14.12. abends: Erfolge mit Stufen – Bronze, Silber, Gold … und danach immer weiter (Ziele bis Level 999.999)
  var ERFOLGE = [
    { id: 'lv', sym: '🎯', name: 'Level-Sammler', text: 'Level geschafft', stufen: [10, 50, 150, 400, 1000, 2500, 6000, 15000] },
    { id: 'md', sym: '🏅', name: 'Ganz ohne Hilfe', text: 'Level ohne Turbo', stufen: [5, 25, 100, 300, 800, 2000, 5000] },
    { id: 'vs', sym: '✨', name: 'Verschmelz-Meister', text: 'Verschmelzungen', stufen: [50, 300, 1000, 4000, 12000, 40000, 100000] },
    { id: 'bo', sym: '👑', name: 'Held der Welten', text: 'Endgegner besiegt', stufen: [1, 5, 12, 25, 50, 100, 250, 500] },
    { id: 'kr', sym: '💎', name: 'Kristall-Jäger', text: 'Kristalle gesammelt', stufen: [10, 50, 150, 400, 1000, 3000] },
    { id: 'ps', sym: '🐷', name: 'Sparfuchs', text: 'Sparschweine gefüllt', stufen: [3, 15, 50, 150, 400, 1000] },
    { id: 'top', sym: '💰', name: 'Riesen-Münze', text: 'Größte Münze bisher', stufen: [10, 13, 16, 19, 22, 25, 30] },
    { id: 'tr', sym: '📅', name: 'Treue Seele', text: 'Tage hintereinander (Bestwert)', stufen: [2, 5, 10, 20, 50, 100, 365] },
    { id: 'fe', sym: '🎪', name: 'Fest-König', text: 'Feste ganz geschafft', stufen: [1, 3, 8, 15, 30, 52, 100] },
    // 15.12. nachts: zwei Erfolge, die mit dem Weiterspielen wachsen – neue Welten entdecken und Überraschungen benutzen
    { id: 'we', sym: '🗺️', name: 'Weltenbummler', text: 'Welten entdeckt', stufen: [5, 12, 25, 56, 100, 250, 600, 1500] },
    { id: 'wz', sym: '🪄', name: 'Wunder-Wirker', text: 'Überraschungen benutzt', stufen: [5, 25, 75, 200, 500, 1500, 4000] }
  ];
  var ERF_STUFE = ['Bronze', 'Silber', 'Gold', 'Platin', 'Diamant', 'Rubin', 'Smaragd', 'Saphir'];
  var ERF_FARBE = ['#d08a4a', '#c9d2dc', '#f2c23a', '#9fe6e0', '#c8ecff', '#ff6a7a', '#4fd08a', '#6a96ff'];
  function erfZiel(e, i) { var n = e.stufen.length; return i < n ? e.stufen[i] : Math.round(e.stufen[n - 1] * Math.pow(2, i - n + 1)); }
  function erfStufe(e, wert) { var i = 0; while (i < 60 && wert >= erfZiel(e, i)) i++; return i; } // Zahl der erreichten Stufen
  function erfName(i) { return i <= ERF_STUFE.length ? ERF_STUFE[i - 1] : 'Stufe ' + i; }
  function erfNach(id) { for (var i = 0; i < ERFOLGE.length; i++) if (ERFOLGE[i].id === id) return ERFOLGE[i]; return null; }
  function erfAbzeichen(e, st) {
    var f = st ? ERF_FARBE[(st - 1) % ERF_FARBE.length] : '#8a8296';
    return '<span class="mt-abz' + (st ? '' : ' mt-abz0') + '" style="--f:' + f + '">' + e.sym + '</span>';
  }
  function zahlText(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

  // 14.12.: Dein Türmchen wächst mit jedem geschafften Level um 1 Meter – unterwegs warten berühmte Höhen (bis Level 999.999)
  // 15.12. nachts: mehr Zwischenziele, damit das nächste Ziel nie zu weit weg ist (vorher lagen z. B. zwischen Everest und Flugzeug-Höhe nur Lücken von Tausenden Metern)
  var TURM = [
    [6, '🦒', 'eine Giraffe'], [12, '🏠', 'ein Wohnhaus'], [30, '🌳', 'eine alte Eiche'], [56, '🏛️', 'der Schiefe Turm von Pisa'],
    [93, '🗽', 'die Freiheitsstatue'], [96, '🕰️', 'der Big Ben'], [110, '🎵', 'die Elbphilharmonie'], [157, '⛪', 'der Kölner Dom'], [291, '📡', 'der Olympiaturm in München'], [330, '🗼', 'der Eiffelturm'],
    [368, '📡', 'der Berliner Fernsehturm'], [443, '🏙️', 'das Empire State Building'], [634, '🗼', 'der Tokyo Skytree'], [828, '🏙️', 'der Burj Khalifa'],
    [1000, '📏', 'ein ganzer Kilometer'], [1141, '⛰️', 'der Brocken im Harz'], [1493, '🌲', 'der Feldberg im Schwarzwald'], [2713, '⛰️', 'der Watzmann'], [2962, '🏔️', 'die Zugspitze'],
    [3798, '🏔️', 'der Großglockner'], [4478, '🏔️', 'das Matterhorn'], [4806, '🏔️', 'der Mont Blanc'], [5895, '🌋', 'der Kilimandscharo'], [6961, '🏔️', 'der Aconcagua'],
    [8849, '🏔️', 'der Mount Everest'], [11000, '✈️', 'ein Flugzeug am Himmel'], [16000, '⛈️', 'die höchsten Gewitterwolken'], [21097, '🏃', 'ein Halbmarathon'],
    [33000, '🎈', 'ein Wetterballon'], [42195, '🏅', 'ein ganzer Marathon'], [50450, '🚄', 'der Tunnel unter dem Ärmelkanal'], [80000, '🌠', 'die Sternschnuppen am Himmel'],
    [100000, '🚀', 'die Grenze zum Weltall'], [200000, '🌌', 'die Polarlichter'], [255000, '🚆', 'die Strecke Berlin–Hamburg'], [408000, '🛰️', 'die Raumstation ISS'],
    [540000, '🔭', 'das Hubble-Teleskop'], [612000, '🗺️', 'die Strecke Hamburg–München'], [876000, '🧭', 'ganz Deutschland von Sylt bis zu den Alpen'], [999999, '🏆', 'das große Ziel: Level 999.999']
  ];
  function meterText(m) { return String(m).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' m'; }
  function turmNaechstes(m) { for (var i = 0; i < TURM.length; i++) if (TURM[i][0] > m) return TURM[i]; return null; }
  function turmLetztes(m) { var l = null; for (var i = 0; i < TURM.length; i++) if (TURM[i][0] <= m) l = TURM[i]; return l; }

  // Facettierter Goldstern (wie im Ameisen-Spiel): jede Zacke hat eine helle und eine dunkle Seite
  var STERN_SVG = (function () {
    var p = [], i, a, r, cx = 50, cy = 53, s, q1, q2, mx, my, len, dot, f = function (n) { return n.toFixed(1); };
    for (i = 0; i < 10; i++) { a = -Math.PI / 2 + i * Math.PI / 5; r = i % 2 ? 21 : 47; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    var pts = p.map(function (q) { return f(q[0]) + ',' + f(q[1]); }).join(' ');
    s = '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="mtSternV" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#fff3ad"/><stop offset=".42" stop-color="#ffcc2e"/><stop offset="1" stop-color="#f0890c"/></linearGradient></defs>' +
      '<polygon points="' + pts + '" fill="#9a5806" stroke="#9a5806" stroke-width="5" stroke-linejoin="round" transform="translate(0 4.5)"/>' +
      '<polygon points="' + pts + '" fill="url(#mtSternV)"/>';
    for (i = 0; i < 10; i++) {
      q1 = p[i]; q2 = p[(i + 1) % 10]; mx = (q1[0] + q2[0]) / 2 - cx; my = (q1[1] + q2[1]) / 2 - cy; len = Math.hypot(mx, my) || 1;
      dot = (-0.55 * mx - 0.83 * my) / len + (i % 2 ? -0.35 : 0.35);
      s += '<polygon points="' + cx + ',' + cy + ' ' + f(q1[0]) + ',' + f(q1[1]) + ' ' + f(q2[0]) + ',' + f(q2[1]) + '" fill="' +
        (dot > 0 ? 'rgba(255,255,235,' + f(Math.min(0.55, dot * 0.38)) + ')' : 'rgba(150,62,0,' + f(Math.min(0.42, -dot * 0.3)) + ')') + '"/>';
    }
    return s + '<polygon points="' + pts + '" fill="none" stroke="#8a4c04" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<ellipse cx="38" cy="32" rx="7" ry="4.5" fill="rgba(255,255,255,.75)" transform="rotate(-35 38 32)"/></svg>';
  })();
  var STERN_LEER = STERN_SVG.replace('url(#mtSternV)', '#5a4a78').replace(/rgba\(255,255,235,/g, 'rgba(255,255,255,').replace('#9a5806" stroke="#9a5806', '#2a1f3d" stroke="#2a1f3d').replace('stroke="#8a4c04"', 'stroke="#2a1f3d"');

  // Tages-Truhe: Holztruhe mit Goldbändern, Schloss und ein paar Münzen, die oben herausblitzen
  var TRUHE_SVG = '<svg viewBox="0 0 64 58" width="1.15em" height="1.05em" aria-hidden="true"><defs>' +
    '<linearGradient id="mtTrL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c07a3a"/><stop offset="1" stop-color="#7a4318"/></linearGradient>' +
    '<linearGradient id="mtTrB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8642a"/><stop offset="1" stop-color="#5c300f"/></linearGradient>' +
    '<linearGradient id="mtTrG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset=".5" stop-color="#f2be38"/><stop offset="1" stop-color="#b07810"/></linearGradient></defs>' +
    '<ellipse cx="24" cy="20" rx="7" ry="3" fill="url(#mtTrG)" stroke="#8a5a10" stroke-width="1"/><ellipse cx="38" cy="18.5" rx="7" ry="3" fill="url(#mtTrG)" stroke="#8a5a10" stroke-width="1"/>' +
    '<path d="M6 30 Q6 12 32 12 Q58 12 58 30 Z" fill="url(#mtTrL)" stroke="#4a250a" stroke-width="2.4" stroke-linejoin="round" transform="rotate(-9 6 30)"/>' +
    '<rect x="6" y="29" width="52" height="25" rx="3" fill="url(#mtTrB)" stroke="#4a250a" stroke-width="2.4"/>' +
    '<rect x="13" y="29" width="6" height="25" fill="url(#mtTrG)"/><rect x="45" y="29" width="6" height="25" fill="url(#mtTrG)"/>' +
    '<rect x="6" y="29" width="52" height="4.5" fill="url(#mtTrG)"/>' +
    '<rect x="26.5" y="31" width="11" height="13" rx="2.5" fill="url(#mtTrG)" stroke="#8a5a10" stroke-width="1.2"/><circle cx="32" cy="36.5" r="2" fill="#5a3208"/><path d="M32 37.5v3.5" stroke="#5a3208" stroke-width="1.8" stroke-linecap="round"/>' +
    '<path d="M50 6l1.4 3.6L55 11l-3.6 1.4L50 16l-1.4-3.6L45 11l3.6-1.4z" fill="#fff6c8"/></svg>';

  // Eigene kleine Zeichnungen statt neuer Emoji (alte Geräte zeigen sonst leere Kästchen)
  function svg(inh) { return '<svg class="mt-ik" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true">' + inh + '</svg>'; }
  var IK = {
    muenze: svg('<circle cx="12" cy="12" r="10" fill="#f6c232" stroke="#9a6208" stroke-width="1.6"/><circle cx="12" cy="12" r="6.4" fill="none" stroke="#b97f10" stroke-width="1.4"/><path d="M7 7.5a7 7 0 0 1 5-2.3" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>'),
    zurueck: svg('<path d="M9.5 4.5 3.5 10.5l6 6M4 10.5h10.5a5.5 5.5 0 0 1 0 11H11" fill="none" stroke="#1f4f8a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
    plus: svg('<path d="M12 4v16M4 12h16" fill="none" stroke="#256b14" stroke-width="4" stroke-linecap="round"/>'),
    hammer: svg('<g transform="rotate(-38 12 12)"><rect x="10.4" y="8" width="3.2" height="14.5" rx="1.4" fill="#8a5426"/><rect x="4.5" y="2.5" width="15" height="7.5" rx="1.8" fill="#5d6672" stroke="#333a44" stroke-width="1"/><rect x="6" y="3.6" width="12" height="1.8" rx=".9" fill="#fff" opacity=".45"/></g>'),
    regenbogen: svg('<g fill="none" stroke-linecap="round" stroke-width="2.9"><path d="M1.8 18.5a10.2 10.2 0 0 1 20.4 0" stroke="#ff4d4d"/><path d="M4.8 18.5a7.2 7.2 0 0 1 14.4 0" stroke="#ffb02e"/><path d="M7.8 18.5a4.2 4.2 0 0 1 8.4 0" stroke="#3fbf5a"/><path d="M10.6 18.5a1.4 1.4 0 0 1 2.8 0" stroke="#3a8cf0"/></g>'),
    kristall: svg('<path d="M3 9.2 7.2 4h9.6L21 9.2 12 21z" fill="#7ee0ff" stroke="#1a6aa8" stroke-width="1.5" stroke-linejoin="round"/><path d="M3 9.2h18M7.2 4 12 21l4.8-17M9.6 4 8 9.2 12 21l4-11.8L14.4 4" fill="none" stroke="#fff" stroke-width="1" opacity=".85"/><path d="M8.6 5.5 7 8.6" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>'),
    besen: svg('<path d="M20.5 3 12 11.5" stroke="#8a5426" stroke-width="2.6" stroke-linecap="round"/><path d="M9.6 9.4l5 5-4.2 6.8L2.8 13.6z" fill="#f2c230" stroke="#9a6208" stroke-width="1.2" stroke-linejoin="round"/><path d="M6.2 13.4l4.4 4.4M8.4 11.6l4.2 4.2" stroke="#9a6208" stroke-width="1" stroke-linecap="round"/><path d="M9.2 8.6l6.2 6.2" stroke="#6a4bb0" stroke-width="2.4" stroke-linecap="round"/>')
  };
  function symHTML(f) {
    if (f.art === 'bg') return '<span class="mt-farb" style="background:' + f.sym + '"></span>';
    var c = farbe(f.id === 'klassisch' ? 3 : f.id === 'edel' ? 2 : 1, f.id);
    return '<span class="mt-farb mt-rund" style="background:radial-gradient(circle at 35% 30%,' + hsl(c, 24) + ',' + hsl(c, 0) + ' 60%,' + hsl(c, -18) + ')' +
      (f.id === 'schatz' ? ';box-shadow:inset 0 0 0 3px #e8b830,inset 0 0 0 4px #8a5a10' : '') + '"></span>';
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
    // 14.12. abends: zwei neue Hintergründe für fleißige Sammler
    '.mt-bg-marmor{background-color:#d9d4cc;background-image:linear-gradient(118deg,transparent 0 30%,rgba(120,110,100,.16) 31%,transparent 33%,transparent 62%,rgba(150,135,120,.13) 63%,transparent 65%),linear-gradient(64deg,transparent 0 45%,rgba(110,100,95,.12) 46%,transparent 48%),radial-gradient(130% 90% at 50% 28%,#f6f2ec 0%,#d8d1c6 55%,#a69c8e 100%);background-size:100% 100%,100% 100%,100% 100%}',
    '.mt-bg-kammer{background-color:#3a1050;background-image:radial-gradient(circle at 18% 24%,rgba(255,220,120,.55) 0 1.5px,transparent 2.5px),radial-gradient(circle at 74% 66%,rgba(255,240,190,.5) 0 1.5px,transparent 2.5px),radial-gradient(90% 50% at 50% 108%,rgba(255,200,70,.55),rgba(255,170,40,.15) 55%,transparent 75%),radial-gradient(130% 90% at 50% 28%,#7a3aa0 0%,#4a1a68 55%,#220832 100%);background-size:110px 120px,140px 130px,100% 100%,100% 100%}',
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
    '.mt-lv .mt-z4{font-size:.8em}',
    '.mt-lv .mt-z5{font-size:.62em;letter-spacing:-.03em}',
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
    /* ===== 14.12. Nachtschicht: Optik „Glas & Gold“ (wie das Ameisen-Spiel) – hinter allem das Bild der Welt ===== */
    '.mt-bg-welt{background:#1c1636}',
    '.mt-kul{position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none;z-index:0}',
    '.mt-hud,.mt-brett,.mt-unten{position:relative;z-index:1}',
    '.mt-glas .mt-mehr{color:#fff;border:1px solid rgba(255,255,255,.45);text-shadow:0 1px 2px rgba(0,0,0,.55);background:linear-gradient(rgba(255,255,255,.26),rgba(255,255,255,.06) 55%,rgba(255,255,255,.1)),rgba(16,10,32,.42);box-shadow:inset 0 1px 0 rgba(255,255,255,.55),inset 0 -1px 0 rgba(0,0,0,.2),0 6px 14px rgba(6,3,18,.32);height:calc(50px*var(--u))}',
    '.mt-glas .mt-mehr:active{transform:translateY(2px);box-shadow:inset 0 1px 0 rgba(255,255,255,.55),0 2px 5px rgba(6,3,18,.3)}',
    '.mt-glas .mt-hud2{height:calc(50px*var(--u));padding:calc(3px*var(--u)) calc(7px*var(--u)) calc(3px*var(--u)) calc(3px*var(--u));border:1px solid rgba(255,255,255,.42);border-radius:calc(15px*var(--u));color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.6);' +
      'background:linear-gradient(rgba(255,255,255,.24),rgba(255,255,255,.05) 55%,rgba(255,255,255,.08)),rgba(16,10,32,.46);box-shadow:inset 0 1px 0 rgba(255,255,255,.5),inset 0 -1px 0 rgba(0,0,0,.2),0 6px 14px rgba(6,3,18,.32)}',
    '.mt-plak{flex:none;align-self:stretch;display:flex;align-items:center;justify-content:center;padding:0 calc(9px*var(--u));border-radius:calc(11px*var(--u));color:#4a2800;border:1px solid #fff2b8;font-weight:800;font-size:calc(15px*var(--u));white-space:nowrap;text-shadow:0 1px 0 rgba(255,246,205,.85);' +
      'background:linear-gradient(rgba(255,255,255,.55),rgba(255,255,255,0) 50%),linear-gradient(#ffe27e,#f6b931 60%,#df941a);box-shadow:inset 0 1px 0 #fff9dc,inset 0 -2px 0 rgba(150,80,0,.32),0 2px 0 #a5620b}',
    '.mt-hmitte{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:calc(2px*var(--u))}',
    '.mt-welt{font-size:calc(12px*var(--u));line-height:1.15;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.mt-zeile{display:flex;align-items:center;gap:calc(5px*var(--u));min-width:0}',
    /* 21.12. (sein Wunsch „die Aufgabe oben kann man nicht lesen“): am Handy bekommt die Aufgabe eine eigene breite Zeile unter dem Kopf,
       mit großer Schrift; oben bleiben Level und Welt (jetzt auch größer, notfalls zweizeilig) */
    '.mt-zielreihe{display:none;flex:none;position:relative;z-index:1;padding:calc(6px*var(--u)) calc(8px*var(--u)) 0;cursor:pointer}',
    '.mt-schmal .mt-zielreihe{display:block}',
    '.mt-zielreihe .mt-zeile{height:calc(40px*var(--u));padding:0 calc(6px*var(--u)) 0 calc(9px*var(--u));gap:calc(8px*var(--u));border:1px solid rgba(255,255,255,.42);border-radius:99px;color:#fff;font-size:calc(16px*var(--u));font-weight:700;text-shadow:0 1px 2px rgba(0,0,0,.6);' +
      'background:linear-gradient(rgba(255,255,255,.24),rgba(255,255,255,.05) 55%,rgba(255,255,255,.08)),rgba(16,10,32,.46);box-shadow:inset 0 1px 0 rgba(255,255,255,.5),inset 0 -1px 0 rgba(0,0,0,.2),0 6px 14px rgba(6,3,18,.32)}',
    '.mt-glas .mt-zielreihe .mt-bar{height:calc(28px*var(--u))}',
    '.mt-glas .mt-zielreihe .mt-bartxt{font-size:calc(16px*var(--u));font-weight:800}',
    '.mt-zielreihe .mt-zielw{font-size:calc(20px*var(--u))}',
    '.mt-schmal .mt-welt{font-size:calc(14px*var(--u));line-height:1.2;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}',
    '.mt-glas .mt-bar{height:calc(19px*var(--u));background:rgba(0,0,0,.42);box-shadow:inset 0 2px 3px rgba(0,0,0,.55),0 1px 0 rgba(255,255,255,.25)}',
    '.mt-glas .mt-bartxt{font-size:calc(12.5px*var(--u))}',
    '.mt-zielw{display:inline-flex;align-items:center}',
    '.mt-zielw .mt-ik{width:1.5em;height:1.5em}',
    '.mt-bossb{display:none;position:relative;flex:none;width:calc(44px*var(--u));height:calc(44px*var(--u));margin-left:calc(2px*var(--u))}',
    '.mt-boss .mt-bossb{display:block}',
    '.mt-bosscv{width:100%;height:100%;display:block;border-radius:50%;background:radial-gradient(circle at 50% 38%,#fff2c0,#f2c25a 55%,#b8761a);box-shadow:0 0 0 2px #fff2b8,0 0 0 3.5px #8a5410,0 3px 8px rgba(0,0,0,.5)}',
    '.mt-bossz{position:absolute;right:calc(-6px*var(--u));bottom:calc(-5px*var(--u));min-width:20px;height:20px;padding:0 4px;border-radius:10px;border:2px solid #fff;background:linear-gradient(#ff8a6a,#d8382c);color:#fff;font-style:normal;font-weight:800;font-size:12px;line-height:1;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 3px rgba(0,0,0,.45);text-shadow:none}',
    '.mt-boss .mt-fill{background:linear-gradient(#ffb8a8,#f2553e 45%,#b8221a);box-shadow:inset 0 2px 0 rgba(255,255,255,.55),inset 0 -2px 3px rgba(90,0,0,.4)}',
    '.mt-kris .mt-fill{background:linear-gradient(#e6fbff,#7fe0ff 45%,#2a9ad8);box-shadow:inset 0 2px 0 rgba(255,255,255,.7),inset 0 -2px 3px rgba(0,60,120,.4)}',
    '.mt-fleiss .mt-fill{background:linear-gradient(#fffbe0,#ffe07a 45%,#f0a020);box-shadow:inset 0 2px 0 rgba(255,255,255,.7),inset 0 -2px 3px rgba(120,60,0,.4)}',
    '.mt-sparen .mt-fill{background:linear-gradient(#ffeef5,#ffa8cc 45%,#e0508a);box-shadow:inset 0 2px 0 rgba(255,255,255,.7),inset 0 -2px 3px rgba(120,0,60,.4)}',
    '.mt-geben.mt-aus{filter:saturate(.35) brightness(.9);box-shadow:none}',
    '.mt-geben.mt-aus span{font-size:.74em;white-space:nowrap}',
    '.mt-truhen{display:flex;gap:6px;justify-content:center;align-items:flex-end;margin:4px 0 0}',
    '.mt-box .mt-truhe{flex:0 0 auto;background:none;border:0;box-shadow:none;padding:0;margin:0;min-height:0;width:auto;cursor:pointer;transition:transform .15s,filter .35s;-webkit-tap-highlight-color:transparent}',
    '.mt-box .mt-truhe:active{transform:scale(.94)}',
    '.mt-box .mt-truhe:disabled{opacity:1;cursor:default}',
    '.mt-truhe canvas{display:block}',
    '.mt-box .mt-truhe.mt-twahl{filter:drop-shadow(0 0 12px rgba(255,210,74,.95))}',
    '.mt-box .mt-truhe.mt-tzu{filter:saturate(.45) brightness(.8)}',
    '.mt-truhtxt{min-height:1.4em;margin:4px 0}',
    '.mt-sortier .mt-fill{background:linear-gradient(#e2ffd8,#5fd36a 45%,#22963a);box-shadow:inset 0 2px 0 rgba(255,255,255,.7),inset 0 -2px 3px rgba(0,80,20,.4)}',
    '.mt-rettung .mt-fill{background:linear-gradient(#fffbd0,#ffd83a 45%,#e0a010);box-shadow:inset 0 2px 0 rgba(255,255,255,.7),inset 0 -2px 3px rgba(120,70,0,.4)}',
    '.mt-auftrag .mt-fill{background:linear-gradient(#ffe8e0,#ff8a6a 45%,#d0402a);box-shadow:inset 0 2px 0 rgba(255,255,255,.7),inset 0 -2px 3px rgba(110,20,0,.4)}',
    '.mt-liefern .mt-fill{background:linear-gradient(#fff2d8,#f2b46a 45%,#b8702a);box-shadow:inset 0 2px 0 rgba(255,255,255,.7),inset 0 -2px 3px rgba(90,40,0,.4)}',
    '.mt-autsch .mt-bosscv{animation:mt-autsch .5s ease-out}',
    '@keyframes mt-autsch{0%,100%{transform:none;filter:none}20%{transform:translateX(-5px) rotate(-8deg);filter:brightness(1.7) saturate(1.6) hue-rotate(-25deg)}55%{transform:translateX(4px) rotate(6deg)}}',
    '.mt-streich .mt-bosscv{animation:mt-streich .7s ease-out}',
    '@keyframes mt-streich{0%,100%{transform:none}35%{transform:scale(1.3) translateY(5px)}}',
    '.mt-besiegt .mt-bosscv{filter:grayscale(.9) brightness(.85);transform:rotate(-18deg) scale(.92);transition:transform .5s,filter .5s}',
    '.mt-glas .mt-unten{border-top:1px solid rgba(255,255,255,.4);border-radius:calc(24px*var(--u)) calc(24px*var(--u)) 0 0;background:linear-gradient(rgba(255,255,255,.17),rgba(255,255,255,.03) 42%),rgba(14,9,30,.54);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 -10px 26px rgba(4,2,12,.35)}',
    '.mt-glas .mt-hint span{border:1px solid rgba(255,255,255,.35);background:linear-gradient(rgba(255,255,255,.14),rgba(255,255,255,.02)),rgba(16,10,34,.88);box-shadow:0 8px 20px rgba(0,0,0,.4)}',
    /* Fenster: hell wie Porzellan, Titel auf königsblauem Band */
    '.mt-glas .mt-dlg{background:rgba(8,5,22,.58)}',
    '.mt-glas .mt-box{color:#2a1f3d;border:1px solid #fff;border-radius:calc(26px*var(--u));background:linear-gradient(#ffffff,#f5f2fc 70%,#ece8f7);box-shadow:inset 0 0 0 2px #fff,inset 0 0 0 3px rgba(226,190,96,.6),0 0 0 1px rgba(40,25,90,.14),0 24px 50px rgba(6,3,20,.52)}',
    '.mt-glas .mt-box h2{color:#fff;font-size:calc(22px*var(--u));padding:calc(6px*var(--u)) calc(12px*var(--u)) calc(8px*var(--u));margin:0 calc(48px*var(--u)) calc(12px*var(--u)) 0;border:1px solid #f1cf74;border-radius:calc(16px*var(--u));text-shadow:0 1.5px 0 rgba(30,10,90,.55);' +
      'background:linear-gradient(rgba(255,255,255,.3),rgba(255,255,255,0) 50%),linear-gradient(135deg,#7f66ff,#5a3fd9 55%,#4529bd);box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 3px 0 #38218f,0 8px 16px rgba(60,40,150,.3)}',
    '.mt-glas .mt-box .mt-klein,.mt-glas .mt-gb small{color:#6a5a8a}',
    '.mt-glas .mt-zu{background:linear-gradient(#ffffff,#eeebf8);color:#4a3a78;border:1px solid rgba(60,40,120,.18);box-shadow:0 3px 0 #cdc6e8,0 6px 10px rgba(30,20,70,.18)}',
    '.mt-glas .mt-gb{color:#2a1f3d;border:1px solid rgba(60,40,120,.18);background:linear-gradient(#ffffff,#eeebf8);box-shadow:inset 0 1px 0 #fff,inset 0 -2px 0 rgba(90,70,160,.1),0 3px 0 #cdc6e8,0 7px 12px rgba(30,20,70,.16)}',
    '.mt-glas .mt-gb:active{box-shadow:inset 0 1px 0 #fff,0 1px 0 #cdc6e8,0 2px 4px rgba(30,20,70,.16)}',
    '.mt-glas .mt-gb>b{color:#1f9549}',
    '.mt-glas .mt-gb.mt-haupt{color:#fff;border:1px solid rgba(255,255,255,.45);text-shadow:0 1.5px 0 rgba(8,70,30,.55);background:linear-gradient(rgba(255,255,255,.36),rgba(255,255,255,0) 50%),linear-gradient(#62de82,#2fb45b 55%,#1f9549);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 4px 0 #16723a,0 11px 20px rgba(20,120,60,.35)}',
    '.mt-glas .mt-gb.mt-haupt:active{box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 1px 0 #16723a,0 3px 6px rgba(20,120,60,.3)}',
    '.mt-glas .mt-gb.mt-neben{background:linear-gradient(#ffffff,#f1eefb);box-shadow:0 2px 0 #cdc6e8}',
    '.mt-glas .mt-gb.mt-gew,.mt-glas .mt-lv.mt-gew,.mt-glas .mt-blk.mt-gew{outline:none;color:#fff;text-shadow:0 1px 0 rgba(30,10,90,.55);background:linear-gradient(rgba(255,255,255,.3),rgba(255,255,255,0) 50%),linear-gradient(135deg,#7f66ff,#5a3fd9 55%,#4529bd);box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 3px 0 #38218f,0 7px 12px rgba(60,40,150,.3)}',
    '.mt-glas .mt-gb.mt-gew small,.mt-glas .mt-gb.mt-gew>b,.mt-glas .mt-lv.mt-gew small{color:#fff}',
    '.mt-glas .mt-lv,.mt-glas .mt-blk{color:#2a1f3d;border:1px solid rgba(60,40,120,.18);background:linear-gradient(#ffffff,#eeebf8);box-shadow:inset 0 1px 0 #fff,0 3px 0 #cdc6e8,0 6px 10px rgba(30,20,70,.14)}',
    '.mt-glas .mt-lv small{color:#e09a10}',
    '.mt-glas .mt-neu{border:1px solid #f1cd6a;border-radius:16px;background:linear-gradient(#fffaf0,#fff0c8);box-shadow:inset 0 1px 0 #fff,0 2px 0 #e2bd62}',
    /* Reisekarte: Welten als Kacheln mit Bildchen */
    '.mt-welten{display:grid;grid-template-columns:repeat(auto-fill,minmax(calc(92px*var(--u)),1fr));gap:calc(8px*var(--u));margin-top:calc(8px*var(--u))}',
    '.mt-wk{position:relative;display:flex;flex-direction:column;align-items:stretch;padding:0;border-radius:14px;overflow:hidden;border:1px solid rgba(60,40,120,.2);background:#fff;box-shadow:0 3px 0 #cdc6e8,0 6px 10px rgba(30,20,70,.16);color:#2a1f3d;font-weight:700;font-size:calc(12.5px*var(--u));line-height:1.15;text-align:center}',
    '.mt-wk:active{transform:translateY(2px)}',
    '.mt-wk canvas{display:block;width:100%;height:calc(58px*var(--u))}',
    '.mt-wk span{padding:calc(4px*var(--u)) 3px calc(5px*var(--u))}',
    '.mt-wk small{display:block;font-weight:600;color:#6a5a8a;font-size:.88em}',
    '.mt-wk i{position:absolute;right:4px;top:4px;font-style:normal;font-size:calc(17px*var(--u));filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))}',
    '.mt-wk.mt-gew{box-shadow:0 0 0 3px #5a3fd9,0 3px 0 #38218f,0 6px 12px rgba(60,40,150,.3)}',
    '.mt-wk.mt-zuu{opacity:.55}',
    '.mt-lv:disabled{opacity:.45;box-shadow:none}',
    '.mt-reise small{font-weight:600}',
    '.mt-reise{display:flex;align-items:center;justify-content:center;gap:calc(8px*var(--u));margin:calc(6px*var(--u)) 0}',
    '.mt-reise b{font-size:calc(17px*var(--u));min-width:6em}',
    '.mt-reise button{min-width:48px;min-height:44px;border-radius:12px;font-size:20px;font-weight:800;color:#4a3a78;background:linear-gradient(#ffffff,#eeebf8);border:1px solid rgba(60,40,120,.18);box-shadow:0 3px 0 #cdc6e8}',
    '.mt-reise button:disabled{opacity:.35}',
    '.mt-sprung{display:flex;gap:8px;justify-content:center;align-items:center;margin-top:calc(10px*var(--u));flex-wrap:wrap;font-size:calc(15px*var(--u))}',
    '.mt-sprung input{width:7.5em;min-height:44px;border-radius:12px;border:2px solid #cdc6e8;padding:0 10px;font:inherit;font-size:18px;text-align:center;color:#2a1f3d}',
    '.mt-sprung button{min-height:44px;padding:0 16px;border-radius:12px;font-weight:800;color:#fff;background:linear-gradient(#62de82,#1f9549);box-shadow:0 3px 0 #16723a}',
    /* Türmchen-Fenster und Album */
    '.mt-turmliste div{display:flex;align-items:center;gap:10px;padding:calc(6px*var(--u)) 6px;border-radius:12px;font-size:calc(16px*var(--u));text-align:left}',
    '.mt-turmliste div i{font-style:normal;font-size:1.5em;width:1.4em;text-align:center;flex:none}',
    '.mt-turmliste div span{flex:1}',
    '.mt-turmliste div b{flex:none;color:#6a5a8a;font-size:.88em}',
    '.mt-turmliste .mt-da{background:linear-gradient(#f2fff4,#dff6e4)}',
    '.mt-turmliste .mt-da b{color:#1f9549}',
    '.mt-turmliste .mt-jetzt{background:linear-gradient(#fff8e0,#ffe9a6);box-shadow:0 0 0 2px #f1c95a}',
    '.mt-turmliste .mt-fern{opacity:.6}',
    '.mt-turmliste .mt-kommt{background:linear-gradient(#ffffff,#f1eefb)}',
    '.mt-turmliste .mt-kommtneu{background:linear-gradient(#fff6fb,#ffe2f1);box-shadow:0 0 0 2px #ffb4d9}',
    '.mt-album{display:grid;grid-template-columns:repeat(auto-fill,minmax(calc(96px*var(--u)),1fr));gap:calc(8px*var(--u));margin-top:8px}',
    '.mt-schatz{border-radius:16px;padding:calc(8px*var(--u)) 4px;background:linear-gradient(#ffffff,#eeebf8);box-shadow:0 3px 0 #cdc6e8,0 6px 10px rgba(30,20,70,.14);font-size:calc(12.5px*var(--u));font-weight:700;line-height:1.2}',
    '.mt-schatz i{display:block;font-style:normal;font-size:calc(34px*var(--u));line-height:1.15;filter:drop-shadow(0 2px 3px rgba(0,0,0,.3))}',
    '.mt-schatz small{display:block;margin-top:3px;font-size:.76em;color:#fff;border-radius:12px;padding:2px 5px;background:#9a8ac0;overflow-wrap:break-word;line-height:1.2}',
    '.mt-schatz.mt-zuu i{filter:grayscale(1) opacity(.35)}',
    '.mt-schatz.mt-zuu{color:#8a80a6}',
    // 14.12. nachts: Reiter Schätze | Endgegner und die Endgegner-Galerie
    '.mt-reiter{display:flex;gap:calc(6px*var(--u));justify-content:center;margin:2px 0 8px}',
    '.mt-reiter button{font:inherit;font-weight:800;font-size:calc(14px*var(--u));padding:calc(7px*var(--u)) calc(13px*var(--u));border-radius:999px;border:0;background:#ece8f8;color:#5a4e86;box-shadow:0 2px 0 #cdc6e8;cursor:pointer}',
    '.mt-reiter button.mt-an{background:linear-gradient(#9a7cf8,#5a3cc8);color:#fff;box-shadow:0 2px 0 #3a2490}',
    '.mt-galerie canvas{display:block;margin:0 auto 5px;width:calc(66px*var(--u));height:calc(66px*var(--u));border-radius:50%;box-shadow:0 0 0 2px #fff6d0,0 0 0 4px #a87a2a,0 5px 10px rgba(0,0,0,.25)}',
    '.mt-galerie .mt-zuu canvas{background:radial-gradient(circle at 50% 38%,#f4f2fa,#cfc8e6);box-shadow:0 0 0 2px #fff,0 0 0 4px #cdc6e8}',
    '.mt-ed0 small{background:linear-gradient(#e8a86a,#a8642a)}.mt-ed1 small{background:linear-gradient(#e8eef6,#8a96aa);color:#2a2f3a}.mt-ed2 small{background:linear-gradient(#ffe27e,#df941a);color:#4a2800}',
    '.mt-ed3 small{background:linear-gradient(#e8fbff,#7fd8f0);color:#0a3a50}.mt-ed4 small{background:linear-gradient(90deg,#ff6a6a,#ffb03a,#ffe14a,#62d36a,#4aa8ff,#a46cff)}',
    /* Gewinn-Fenster: dunkles Glas mit Goldlinie, Titel auf Goldband, facettierte Sterne, Messingschild */
    '.mt-glas .mt-box.mt-siegbox{overflow:visible;margin-top:calc(26px*var(--u));padding:calc(40px*var(--u)) calc(16px*var(--u)) calc(16px*var(--u));border:0;border-radius:28px;color:#fff;max-height:calc(100% - 26px*var(--u));' +
      'background:radial-gradient(ellipse 85% 48% at 50% 0%,rgba(255,206,110,.3),rgba(255,206,110,0) 72%),linear-gradient(rgba(255,255,255,.15),rgba(255,255,255,.03) 36%,rgba(0,0,0,.14)),#261a47;' +
      'box-shadow:inset 0 0 0 1.5px rgba(255,226,140,.9),inset 0 0 0 3.5px rgba(30,14,0,.35),inset 0 0 0 4.5px rgba(255,226,140,.28),0 0 0 1px rgba(90,55,5,.7),0 28px 54px rgba(4,2,14,.62),0 0 70px rgba(255,206,110,.2)}',
    '.mt-siegbox .mt-siegin{max-height:100%;overflow:auto;-webkit-overflow-scrolling:touch}',
    '.mt-glas .mt-box.mt-siegbox{display:flex;flex-direction:column}',
    '.mt-glas .mt-siegbox .mt-siegin{flex:1 1 auto;min-height:0;max-height:none;margin-bottom:calc(-4px*var(--u))}',
    '.mt-siegbox .mt-siegfuss{position:sticky;bottom:0;z-index:3;margin:0 -2px;padding:calc(14px*var(--u)) 2px calc(10px*var(--u));background:linear-gradient(rgba(35,24,66,0),#231842 calc(16px*var(--u)))}',
    /* 21.12. (sein Bild): die zwei Knöpfe klebten aneinander, der Schatten von „Weiter“ lag auf „Nochmal spielen“, unten war er abgeschnitten */
    '.mt-glas .mt-siegbox .mt-siegfuss .mt-gb+.mt-gb{margin-top:calc(14px*var(--u))}',
    '.mt-siegbox .mt-siegin{overflow-x:hidden}',   // der graue Strich darunter war ein Quer-Rollbalken (Fußzeile 2 px zu breit)
    '.mt-glas .mt-siegbox h2.mt-band{position:absolute;top:calc(-25px*var(--u));left:0;right:0;width:fit-content;max-width:calc(100% - 40px);margin:0 auto;padding:calc(9px*var(--u)) calc(28px*var(--u)) calc(11px*var(--u));border:0;border-radius:14px;font-size:calc(27px*var(--u));line-height:1;white-space:nowrap;color:#fff;' +
      'text-shadow:2px 0 0 #8a4a00,-2px 0 0 #8a4a00,0 2px 0 #8a4a00,0 -2px 0 #8a4a00,1.4px 1.4px 0 #8a4a00,-1.4px 1.4px 0 #8a4a00,1.4px -1.4px 0 #8a4a00,-1.4px -1.4px 0 #8a4a00,0 4px 0 #6a3600;' +
      'background:linear-gradient(rgba(255,255,255,.55),rgba(255,255,255,0) 48%),linear-gradient(#ffe48a,#f8bb2e 58%,#e39417);box-shadow:inset 0 2px 0 rgba(255,251,226,.95),inset 0 -3px 0 rgba(150,80,0,.32),0 0 0 1.5px #8a5410,0 5px 0 #8a5410,0 14px 22px rgba(30,15,0,.5);animation:mt-bandein .5s cubic-bezier(.2,1.5,.4,1) backwards}',
    '@keyframes mt-bandein{0%{opacity:0;transform:scale(.4)}100%{opacity:1;transform:none}}',
    '.mt-siegbox .mt-wst{position:relative;display:flex;justify-content:center;align-items:flex-end;gap:2px;height:calc(84px*var(--u));margin:0 0 6px}',
    '.mt-siegbox .mt-wst::before{content:"";position:absolute;z-index:-1;left:50%;top:52%;width:300px;height:300px;margin:-150px 0 0 -150px;border-radius:50%;pointer-events:none;background:radial-gradient(circle,rgba(255,226,140,.42),rgba(255,226,140,0) 34%),repeating-conic-gradient(rgba(255,228,150,.2) 0 8deg,rgba(255,228,150,0) 8deg 20deg);-webkit-mask:radial-gradient(circle,#000 16%,rgba(0,0,0,0) 62%);mask:radial-gradient(circle,#000 16%,rgba(0,0,0,0) 62%)}',
    '.mt-siegbox .mt-wst b{display:block;width:calc(60px*var(--u));height:calc(60px*var(--u));transform:rotate(-12deg);filter:drop-shadow(0 5px 6px rgba(40,18,0,.45)) drop-shadow(0 0 10px rgba(255,206,90,.45));animation:mt-sternein .55s .3s cubic-bezier(.2,1.6,.4,1) backwards}',
    '.mt-siegbox .mt-wst b:nth-child(2){width:calc(80px*var(--u));height:calc(80px*var(--u));margin-bottom:12px;transform:none;animation-delay:.5s}',
    '.mt-siegbox .mt-wst b:nth-child(3){transform:rotate(12deg);animation-delay:.7s}',
    '.mt-siegbox .mt-wst b.mt-aus{filter:drop-shadow(0 3px 4px rgba(0,0,0,.35));opacity:.55}',
    '.mt-siegbox .mt-wst svg{display:block;width:100%;height:100%}',
    '@keyframes mt-sternein{0%{opacity:0;transform:scale(.2) rotate(-70deg)}70%{opacity:1;transform:scale(1.18) rotate(6deg)}}',
    '.mt-schild{position:relative;display:inline-block;max-width:94%;margin:0 0 8px;padding:6px 26px 7px;border-radius:9px;color:#43260a;font-weight:800;font-size:calc(16px*var(--u));line-height:1.2;text-shadow:0 1px 0 rgba(255,246,205,.7);' +
      'background:linear-gradient(rgba(255,255,255,.5),rgba(255,255,255,0) 46%),linear-gradient(#f7e2a0,#ddb457 55%,#c0943a);box-shadow:inset 0 1px 0 #fffbe6,inset 0 -2px 0 rgba(100,60,8,.35),0 0 0 1px #7a5212,0 3px 0 #7a5212,0 8px 14px rgba(0,0,0,.4)}',
    '.mt-schild small{display:block;font-size:.72em;font-weight:700;opacity:.75}',
    '.mt-schild::before,.mt-schild::after{content:"";position:absolute;top:50%;width:7px;height:7px;margin-top:-3.5px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff8d8,#b88a2c 60%,#6e4a10)}',
    '.mt-schild::before{left:9px}.mt-schild::after{right:9px}',
    '.mt-siegbox p{color:rgba(255,255,255,.94);text-shadow:0 1px 2px rgba(0,0,0,.55)}',
    '.mt-glas .mt-siegbox .mt-klein{color:rgba(255,236,200,.88)}',
    '.mt-gb>i:empty{display:none}',
    '.mt-siegbox .mt-gb span{text-align:center}',
    '.mt-medaille{display:inline-block;margin:2px 0 8px;padding:6px 16px;border-radius:999px;color:#ffe7a0;border:1.5px solid #f1cd6a;font-weight:800;background:linear-gradient(rgba(255,255,255,.16),rgba(255,255,255,.02)),rgba(255,196,70,.16);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 0 16px rgba(255,200,80,.25)}',
    '.mt-fund{display:flex;align-items:center;gap:12px;margin:6px 0 10px;padding:10px 12px;border-radius:16px;text-align:left;background:linear-gradient(rgba(255,255,255,.14),rgba(255,255,255,.03)),rgba(255,206,110,.14);box-shadow:inset 0 0 0 1px rgba(255,226,140,.6)}',
    '.mt-fund i{font-style:normal;font-size:calc(40px*var(--u));filter:drop-shadow(0 0 10px rgba(255,220,120,.7))}',
    '.mt-fund span{flex:1;font-size:calc(15px*var(--u));line-height:1.3}',
    '.mt-jub{background:linear-gradient(rgba(255,255,255,.2),rgba(255,255,255,.03)),linear-gradient(90deg,rgba(255,120,160,.22),rgba(255,210,90,.26),rgba(120,220,255,.22));box-shadow:inset 0 0 0 1.5px rgba(255,230,150,.85),0 0 18px rgba(255,210,100,.35)}',
    '.mt-jub b{color:#fff3b0}',
    '.mt-bald{margin:4px 0 2px;color:#d8f0ff}',
    '.mt-bald b{color:#fff}',
    '.mt-reise{background:linear-gradient(rgba(255,255,255,.2),rgba(255,255,255,.03)),linear-gradient(90deg,rgba(80,170,255,.3),rgba(110,220,150,.28),rgba(255,210,90,.3))}',
    '.mt-truhe{background:linear-gradient(rgba(255,255,255,.16),rgba(255,255,255,.03)),rgba(120,200,255,.14);box-shadow:inset 0 0 0 1px rgba(160,220,255,.6)}',
    '.mt-truhe i{filter:drop-shadow(0 0 10px rgba(150,210,255,.8))}',
    '.mt-abz{display:inline-flex;align-items:center;justify-content:center;width:1.55em;height:1.55em;border-radius:50%;font-size:.78em;line-height:1;' +
      'background:radial-gradient(circle at 34% 28%,#fff 0,var(--f) 46%,rgba(40,20,10,.55) 100%),var(--f);box-shadow:0 0 0 2px rgba(255,255,255,.7),0 0 0 4px var(--f),0 3px 8px rgba(0,0,0,.35)}',
    '.mt-abz0{filter:grayscale(1);opacity:.55}',
    '.mt-fund .mt-abz{font-size:.6em}',
    '.mt-erfliste div{align-items:center}',
    '.mt-erfliste span{flex:1;min-width:0}',
    '.mt-erfkopf{margin:12px 0 4px;font-size:1.02em;text-align:left}',
    '.mt-links{text-align:left;margin:2px 0 6px}',
    '.mt-festleiste{display:flex;gap:4px;margin:6px 0}',
    '.mt-festleiste span{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;padding:6px 1px 4px;border-radius:12px;background:linear-gradient(rgba(255,255,255,.7),rgba(255,255,255,.2)),rgba(120,90,180,.12);box-shadow:inset 0 0 0 1px rgba(90,60,140,.18)}',
    '.mt-festleiste span.mt-ok{background:linear-gradient(#fff6c8,#f4c640);box-shadow:inset 0 0 0 1px #c98a10,0 2px 4px rgba(150,90,0,.25)}',
    '.mt-festleiste b{font-size:.8em;white-space:nowrap}',
    '.mt-festleiste small{font-size:.72em;opacity:.7}',
    '.mt-festbar{display:block;margin:0 0 4px}',
    '.mt-festzeile{display:flex;align-items:center;gap:10px;margin:8px 0;padding:8px 12px;border-radius:14px;text-align:left;background:linear-gradient(rgba(255,255,255,.12),rgba(255,255,255,.02)),rgba(255,180,220,.12);box-shadow:inset 0 0 0 1px rgba(255,200,235,.45)}',
    '.mt-festzeile i{font-style:normal;font-size:calc(30px*var(--u))}',
    '.mt-festzeile span{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;font-size:calc(15px*var(--u));line-height:1.3}',
    '.mt-festzeile small{opacity:.85}',
    '.mt-taliste i{font-style:normal;font-size:1.3em}',
    '.mt-taok{background:linear-gradient(rgba(255,255,255,.5),rgba(255,255,255,.1)),rgba(120,220,120,.22);border-radius:12px}',
    '.mt-taok .mt-erfbar s{background:linear-gradient(90deg,#9ff08a,#3ab04a)}',
    '.mt-tagauf{background:linear-gradient(rgba(255,255,255,.16),rgba(255,255,255,.03)),rgba(120,200,255,.14);box-shadow:inset 0 0 0 1px rgba(170,220,255,.6)}',
    '.mt-erfliste small{display:block;font-size:.8em;opacity:.85}',
    '.mt-erfbar{display:block;height:7px;border-radius:4px;background:rgba(0,0,0,.18);margin-top:4px;overflow:hidden;text-decoration:none}',
    '.mt-erfbar s{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,#ffe27a,#f2a020);text-decoration:none}',
    '.mt-erfolg{background:linear-gradient(rgba(255,255,255,.16),rgba(255,255,255,.03)),rgba(255,120,170,.13);box-shadow:inset 0 0 0 1px rgba(255,180,210,.6)}',
    '.mt-rad{display:flex;justify-content:center;margin:4px 0 2px}',
    '.mt-radcv{filter:drop-shadow(0 6px 10px rgba(0,0,0,.35))}',
    '.mt-radtxt{min-height:1.5em;font-size:calc(19px*var(--u));color:#ffe9a0;margin:4px 0 8px}',
    '.mt-turmzeile{display:flex;align-items:center;gap:8px;margin:4px 0 10px;font-size:calc(14.5px*var(--u));text-align:left;color:#fff}',
    '.mt-turmzeile i{font-style:normal;font-size:1.6em}',
    '.mt-turmbar{height:9px;border-radius:9px;background:rgba(0,0,0,.4);overflow:hidden;margin-top:3px;box-shadow:inset 0 1px 2px rgba(0,0,0,.5)}',
    '.mt-turmbar u{display:block;height:100%;background:linear-gradient(#fff3b0,#ffd24a 45%,#ec9d12);border-radius:9px}',
    '.mt-siegbox .mt-gb.mt-neben{color:#fff;border:1px solid rgba(255,255,255,.4);text-shadow:0 1px 2px rgba(0,0,0,.55);background:linear-gradient(160deg,rgba(255,255,255,.3),rgba(255,255,255,.08) 48%,rgba(255,255,255,.02) 52%,rgba(255,255,255,.1)),rgba(255,255,255,.06);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),inset 0 -2px 0 rgba(0,0,0,.2),0 3px 0 rgba(6,3,18,.55),0 8px 14px rgba(4,2,12,.35)}',
    '.mt-glas .mt-siegbox .mt-neu{color:#fff;border:1px solid rgba(170,240,180,.65);background:linear-gradient(rgba(255,255,255,.14),rgba(255,255,255,.03)),rgba(110,210,140,.16);box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 0 14px rgba(120,230,150,.18)}',
    /* Weltkarte beim Start einer neuen Welt (blockiert nichts) */
    '.mt-wtitel{position:absolute;left:0;right:0;top:32%;z-index:15;display:flex;justify-content:center;pointer-events:none;animation:mt-wtitel 2.6s ease-in-out forwards}',
    '.mt-wtitel div{padding:calc(12px*var(--u)) calc(26px*var(--u)) calc(14px*var(--u));border-radius:20px;text-align:center;color:#fff;text-shadow:0 2px 4px rgba(0,0,0,.6);background:linear-gradient(rgba(255,255,255,.2),rgba(255,255,255,.04)),rgba(16,10,34,.74);box-shadow:inset 0 0 0 1.5px rgba(255,226,140,.85),0 18px 40px rgba(0,0,0,.5)}',
    '.mt-wtitel small{display:block;font-size:calc(15px*var(--u));font-weight:700;color:#ffe7a0;letter-spacing:1px}',
    '.mt-wtitel b{display:block;font-size:calc(30px*var(--u));line-height:1.15}',
    '.mt-wtitel em{display:block;margin-top:calc(6px*var(--u));font-style:normal;font-weight:700;font-size:calc(15px*var(--u));color:#c8ecff}',
    '@keyframes mt-wtitel{0%{opacity:0;transform:scale(.85)}12%{opacity:1;transform:none}80%{opacity:1}100%{opacity:0}}',
    '.mt-bossbild{display:block;margin:4px auto 6px;width:calc(120px*var(--u));height:calc(120px*var(--u));border-radius:50%;background:radial-gradient(circle at 50% 38%,#fff2c0,#f2c25a 55%,#b8761a);box-shadow:0 0 0 3px #fff2b8,0 0 0 5px #8a5410,0 10px 24px rgba(0,0,0,.35)}',
    '@media (prefers-reduced-motion:reduce){.mt-puls{animation:none;box-shadow:0 0 0 4px #fff,0 5px 0 #a3610c}.mt-sterne span,.mt-dlg{animation:none}.mt-fill{transition:none}.mt-wtitel,.mt-siegbox .mt-wst b,.mt-glas .mt-siegbox h2.mt-band,.mt-autsch .mt-bosscv,.mt-streich .mt-bosscv{animation:none}}'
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
      // 14.12.: Sterne als kurze Zeichenkette statt Objekt (1 Zeichen je Level: Sterne 0–3, +4 = ohne Turbo) – reicht bis Level 999.999
      // 14.12.: Hintergrund ist jetzt einmalig auf „Bild der Welt“ umgestellt (bgNeu); danach gilt wieder die eigene Wahl
      var s = { v: 2, df: (d.df === 0 || d.df === 1 || d.df === 2) ? d.df : null, ton: d.ton !== false, vib: d.vib !== false,
        sorte: PAL[d.sorte] ? d.sorte : 'klassisch', bg: d.bgNeu && /^(welt|holz|samt|truhe|nacht|wiese|marmor|kammer)$/.test(d.bg) ? d.bg : 'welt', bgNeu: 1,
        max: Math.max(1, Math.min(MAX_LV, d.max | 0)), ss: typeof d.ss === 'string' ? d.ss : packeSterne(d.st || {}, d.md || {}),
        al: d.al instanceof Array ? d.al : [], wg: d.wg | 0,
        g: d.g || null, h: d.h || [], gesehen: d.gesehen || {},
        // fz = bis zu welcher Sternen-Zahl Freischaltungen schon gemeldet wurden (alte Spielstände kannten nur Sachen bis 200)
        fz: typeof d.fz === 'number' ? d.fz : (d.max ? 200 : 0),
        // Tages-Truhe: tg = Tag der letzten Truhe, tr = Tage hintereinander, bs = Bonus-Sterne aus Truhen
        tg: typeof d.tg === 'string' ? d.tg : '', tr: Math.max(0, d.tr | 0), bs: Math.max(0, d.bs | 0),
        // Erfolge: Zähler + schon gemeldete Stufe je Erfolg (neu = Stufen einmal still nachtragen, damit Altes nicht alles auf einmal meldet)
        e: d.e && typeof d.e === 'object' && d.e.st ? d.e : { vs: 0, bo: 0, kr: 0, ps: 0, top: 0, tr: 0, st: {}, neu: 1 },
        // Tagesaufgaben: { tag, a: [[id, stand], …], b: Bonus für alle drei schon bekommen }
        ta: d.ta && typeof d.ta === 'object' && d.ta.a instanceof Array ? d.ta : null,
        // Fest der Woche: { wk: Wochen-Nummer, n: gesammelt, m: Belohnungen schon geholt }
        fe: d.fe && typeof d.fe === 'object' && typeof d.fe.wk === 'number' ? d.fe : null,
        // 14.12. nachts: nv = welche „Das ist neu“-Tafel schon gezeigt wurde (Neulinge brauchen sie nicht)
        nv: d.nv | 0 };
      if (s.g && !(s.g.r instanceof Array && s.g.sp instanceof Array && s.g.lv > 0)) s.g = null;
      s.al = albumAusMax(s.max);
      return s;
    }
    // 14.12. nachts: Das Album wird beim Laden aus dem Fortschritt neu berechnet (jeder Endgegner unter „max“ ist besiegt).
    //  So stimmt es immer – auch nachdem neue Welten dazugekommen sind und sich die Reihenfolge verschoben hat.
    function albumAusMax(max) {
      var a = [], T = THEMEN.length, i;
      for (i = 0; i < ALLE_THEMEN.length; i++) a.push(0);
      for (var lv = WELT_LEN; lv < max; lv += WELT_LEN) {
        var w = weltNr(lv), st = Math.floor(w / T) + 1, p = themaNr(w);
        if (a[p] < st) a[p] = st;
      }
      return a;
    }
    function packeSterne(st, md) {
      var hoch = 0, k, a = [];
      for (k in st) if (+k > hoch) hoch = +k;
      for (k in md) if (+k > hoch) hoch = +k;
      hoch = Math.min(hoch, MAX_LV);
      for (k = 1; k <= hoch; k++) a.push(String.fromCharCode(48 + Math.min(3, st[k] | 0) + (md[k] ? 4 : 0)));
      return a.join('');
    }
    function stCode(lv) { var c = S.ss.charCodeAt(lv - 1) - 48; return c >= 0 && c <= 7 ? c : 0; }
    function stGet(lv) { return stCode(lv) & 3; }
    function mdGet(lv) { return (stCode(lv) >> 2) & 1; }
    function stSetze(lv, st, md) {
      var s = S.ss, alt = stGet(lv);
      if (s.length < lv) s += new Array(lv - s.length + 1).join('0');
      var c = String.fromCharCode(48 + Math.max(alt, st) + ((md || mdGet(lv)) ? 4 : 0));
      S.ss = s.slice(0, lv - 1) + c + s.slice(lv);
      sumCache = -1;
    }
    var sumCache = -1;
    function sichern() {
      if (tot) return;
      S.g = G; S.h = hist.slice(-12);
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* voll oder gesperrt – Spiel läuft trotzdem */ }
    }
    function sterneGesamt() {
      if (sumCache >= 0) return sumCache;
      var n = S.bs | 0, s = S.ss;
      for (var i = 0; i < s.length; i++) n += (s.charCodeAt(i) - 48) & 3;
      return (sumCache = n);
    }
    function erfWert(id) {
      if (id === 'lv' || id === 'md') {
        var n = 0, m = 0, s = S.ss;
        for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i) - 48; if (c & 3) n++; if (c & 4) m++; }
        return id === 'lv' ? n : m;
      }
      if (id === 'we') return weltNr(S.max) + 1;   // 15.12. nachts: wie viele Welten schon entdeckt
      return S.e[id] | 0;
    }
    // neue Erfolge nach einem Sieg: höchstens 2 auf einmal melden, weitere kommen beim nächsten Sieg
    function erfPruefen() {
      var neu = [];
      ERFOLGE.forEach(function (e) {
        if (neu.length >= 2) return;
        var st = erfStufe(e, erfWert(e.id)), alt = S.e.st[e.id] | 0;
        if (st > alt) { S.e.st[e.id] = st; neu.push([e.id, st]); }
      });
      return neu;
    }
    if (S.e.neu) { delete S.e.neu; S.e.tr = Math.max(S.e.tr | 0, S.tr | 0); ERFOLGE.forEach(function (e) { S.e.st[e.id] = erfStufe(e, erfWert(e.id)); }); }
    // Tages-Truhe (14.12. abends): das erste geschaffte Level an jedem Tag schenkt Bonus-Sterne – je mehr Tage hintereinander, desto mehr
    function tagText(versatz) { var d = new Date(Date.now() + (versatz || 0) * 864e5); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
    function truheOeffnen() {
      var heute = tagText(0);
      if (S.tg === heute) return 0;
      S.tr = S.tg === tagText(-1) ? Math.min(999, (S.tr | 0) + 1) : Math.max(1, Math.floor((S.tr | 0) / 2)); // Pause: Serie halbiert statt weg
      S.tg = heute;
      var n = Math.min(6, 1 + S.tr);
      S.bs = (S.bs | 0) + n; sumCache = -1;
      return n;
    }
    // 14.12. nachts: Tagesaufgaben – jeden Tag 3 kleine Aufgaben (je +2 Sterne, alle drei: +3 extra)
    var TA = {
      lv: ['🎯', 'Schaff 3 Level', 3],
      vs: ['✨', 'Verschmilz 40-mal', 40],
      md: ['🏅', 'Schaff 2 Level ganz ohne Turbo', 2],
      neu: ['🗺️', 'Schaff ein Level, das neu für dich ist', 1],
      bo: ['👑', 'Besiege einen Endgegner (auch ein alter zählt)', 1],
      kr: ['💎', 'Sammle 4 Kristalle', 4]
    };
    var TA_STERNE = 2, TA_ALLE = 3;
    function taHeute() {
      var h = tagText(0);
      if (S.ta && S.ta.tag === h) return S.ta;
      var pool = ['lv', 'vs', 'md', 'neu'];
      if (S.max > 20) pool.push('bo');
      if (S.max >= 70) pool.push('kr');
      var z = 0; for (var i = 0; i < h.length; i++) z = (z * 31 + h.charCodeAt(i)) >>> 0;   // fester Zufall je Tag
      var a = [];
      while (a.length < 3 && pool.length) { z = (z * 1103515245 + 12345) >>> 0; a.push([pool.splice((z >>> 8) % pool.length, 1)[0], 0]); }
      S.ta = { tag: h, a: a, b: 0 };
      return S.ta;
    }
    function taFertig() { var n = 0; taHeute().a.forEach(function (x) { if (x[1] >= TA[x[0]][2]) n++; }); return n; }
    // nach einem Sieg: Fortschritt eintragen, Sterne für frisch geschaffte Aufgaben gutschreiben
    function taZaehlen(neuGeschafft) {
      var T = taHeute(), fertig = [];
      T.a.forEach(function (x) {
        var d = TA[x[0]], vor = x[1], plus = 0;
        if (!d || vor >= d[2]) return;
        if (x[0] === 'lv') plus = 1;
        else if (x[0] === 'vs') plus = G.vs | 0;
        else if (x[0] === 'md') plus = G.tu === 0 ? 1 : 0;
        else if (x[0] === 'neu') plus = neuGeschafft ? 1 : 0;
        else if (x[0] === 'bo') plus = G.auf === 'boss' ? 1 : 0;
        else if (x[0] === 'kr') plus = G.krN | 0;
        x[1] = Math.min(d[2], vor + plus);
        if (x[1] >= d[2]) { fertig.push(x[0]); S.bs = (S.bs | 0) + TA_STERNE; }
      });
      var alle = false;
      if (!T.b && taFertig() >= T.a.length) { T.b = 1; alle = true; S.bs = (S.bs | 0) + TA_ALLE; }
      sumCache = -1;
      return fertig.length || alle ? { f: fertig, alle: alle } : null;
    }
    // 14.12. nachts: Fest der Woche – jede Woche (Montag bis Sonntag) ein anderes Fest mit eigenen Sammel-Sachen
    var FESTE = [
      ['🌷', 'Blütenfest', 'Tulpen'], ['🎪', 'Zirkuswoche', 'Popcorn'], ['🧭', 'Piratenwoche', 'Kompasse'],
      ['🍯', 'Honigwoche', 'Honigtöpfe'], ['🌠', 'Sternennacht', 'Sternschnuppen'], ['🍓', 'Erdbeerfest', 'Erdbeeren'],
      ['🎈', 'Ballonfest', 'Ballons'], ['🐚', 'Strandwoche', 'Muscheln'], ['🍪', 'Keksbäckerei', 'Kekse'],
      ['🦋', 'Schmetterlingswiese', 'Schmetterlinge'], ['🌰', 'Herbstmarkt', 'Kastanien'], ['❄️', 'Winterzauber', 'Schneeflocken']
    ];
    var FEST_ZIEL = [40, 120, 250, 450, 700, 1000], FEST_LOHN = [2, 3, 5, 8, 12, 20];
    function festHeute() {
      var d = new Date(), tage = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5), wk = Math.floor((tage + 3) / 7);   // 1.1.1970 war ein Donnerstag
      if (!S.fe || S.fe.wk !== wk) S.fe = { wk: wk, n: 0, m: 0 };
      var f = FESTE[wk % FESTE.length];
      return { sym: f[0], name: f[1], ding: f[2], n: S.fe.n, m: S.fe.m, rest: 7 - ((tage + 3) % 7) };
    }
    function festRest(F) { return F.rest <= 1 ? 'endet heute' : 'endet in ' + F.rest + ' Tagen'; }
    function festZaehlen() { // nach einem Sieg: jede Verschmelzung zählt 1, das Level 5, Endgegner 10 extra, ohne Turbo 3 extra
      festHeute();
      var plus = (G.vs | 0) + 5 + (G.auf === 'boss' ? 10 : 0) + (G.tu === 0 ? 3 : 0), neu = [];
      S.fe.n += plus;
      while (S.fe.m < FEST_ZIEL.length && S.fe.n >= FEST_ZIEL[S.fe.m]) { S.bs = (S.bs | 0) + FEST_LOHN[S.fe.m]; neu.push(S.fe.m); S.fe.m++; }
      if (neu.length && S.fe.m === FEST_ZIEL.length) S.e.fe = (S.e.fe | 0) + 1;
      sumCache = -1;
      return { plus: plus, neu: neu };
    }
    function turmMeter() { return Math.max(0, S.max - 1) + (S.max >= MAX_LV && stGet(MAX_LV) ? 1 : 0); }
    function albumZahl() { var n = 0; if (S.al instanceof Array) for (var i = 0; i < S.al.length; i++) if (S.al[i]) n++; return n; }
    function stufe() { return 1 + Math.floor(sterneGesamt() / STERNE_JE_STUFE); }
    function istFrei(f) { return sterneGesamt() >= f.ab; }
    function naechstesFrei() { var n = sterneGesamt(); for (var i = 0; i < FREI.length; i++) if (FREI[i].ab > n) return FREI[i]; return null; }

    /* ---------- Aufbau ---------- */
    var root = h('div', 'mt-root mt-glas mt-bg-' + S.bg);
    root.innerHTML =
      // 14.12.: ganz hinten das Bild der Welt (still, wird nur beim Weltwechsel neu gemalt)
      '<canvas class="mt-kul" aria-hidden="true"></canvas>' +
      // 09.12.: oben nur noch eine schmale Zeile (sein Wunsch: Spielfeld muss gut sichtbar sein) – Level, Sterne, Einstellungen
      // und „Alle Spiele“ stecken im Zahnrad-Menü. 14.12.: Level auf Goldplakette, darüber der Name der Welt, rechts der Endgegner
      '<div class="mt-hud">' +
        '<button class="mt-k mt-mehr" type="button" aria-label="' + MENUE + ' öffnen"><span class="mt-zr">⚙</span><span>' + MENUE + '</span></button>' +
        '<div class="mt-hud2"><span class="mt-plak mt-lvl"></span><div class="mt-hmitte"><div class="mt-welt"></div>' +
          '<div class="mt-zeile"><span class="mt-zielw">🎯</span><span class="mt-zielm"></span><div class="mt-bar"><div class="mt-fill"></div><div class="mt-bartxt"></div></div></div></div>' +
          '<span class="mt-bossb"><canvas class="mt-bosscv" width="88" height="88"></canvas><i class="mt-bossz"></i></span></div>' +
      '</div>' +
      '<div class="mt-zielreihe"></div>' +   // 21.12.: am Handy steht die Aufgabe hier (groesse() hängt .mt-zeile um)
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
    var elWelt = q('.mt-welt'), elZielW = q('.mt-zielw'), elHud2 = q('.mt-hud2'), elBossB = q('.mt-bossb'), elBossZ = q('.mt-bossz'), bossCv = q('.mt-bosscv');
    var kulCv = q('.mt-kul'), kulX = kulCv.getContext('2d', { willReadFrequently: true }), kulKey = '', bossKey = '';
    var turboBtns = root.querySelectorAll('.mt-turbo');
    var elZielR = q('.mt-zielreihe'), elZeile = q('.mt-zeile'), elHmitte = q('.mt-hmitte');

    /* ---------- Sichtbarer Zustand ---------- */
    // (Seifenblasen heißen hier sb – V.bl sind die Lichtblitze)
    var V = { r: [], sp: [], eis: [], gs: [], nur: [], fe: [], ts: [], ps: [], pf: [], kr: [], gl: [], sb: [], kb: [], zh: [], rk: [], hn: [], ma: [], ku: [], wb: [], bo: [], hz: [], wd: [], sg: [], bm: [], su: [], kk: [], pu: [], kl: [], wu: [], wa: [], ch: [], zs: [], tw: [], tb: [], sn: [], tk: [], kf: -1, top: 1, topf: 0, krN: 0, hp: 0, bz: 0, vs: 0, psN: 0, lfN: 0, agN: 0, kuN: 0,
      fl: [], ev: [], pt: [], bl: [], wf: [], mg: {}, pop: {}, auf: {}, kip: {}, sh: null, sel: null, selT: 0, ein: 0, glut: null };
    var hammerAn = false, rbAn = false, wegNeu = false, kaeferNeu = false, DLG = null, dlgArt = '';
    var BW = 0, BH = 0, dpr = 1, U = 1, L = null, SPR = {};
    var raf = 0, tipp = null;

    function jetzt() { return performance.now(); }
    function sync() {
      V.r = G.r.map(function (r) { return r.slice(); });
      V.sp = G.sp.slice(); V.eis = G.eis.slice(); V.gs = G.gs.slice(); V.nur = G.nur.slice(); V.top = G.top; V.topf = G.topf | 0;
      V.fe = G.fe.slice(); V.ts = G.ts.slice(); V.ps = G.ps.slice(); V.pf = G.pf.slice(); V.kr = G.kr.slice();
      V.krN = G.krN | 0; V.hp = G.boss ? G.boss.hp : 0; V.bz = G.boss ? G.boss.z : 0;
      V.gl = G.gl.slice(); V.sb = G.bl.slice(); V.vs = G.vs | 0; V.psN = G.psN | 0; V.kb = G.kb.slice(); V.lfN = G.lfN | 0; V.agN = G.agN | 0; V.zh = G.zh.slice(); V.rk = G.rk.slice(); V.hn = G.hn.slice(); V.ma = G.ma.slice(); V.ku = G.ku.slice(); V.kuN = G.kuN | 0; V.wb = G.wb.slice(); V.bo = G.bo.slice(); V.hz = G.hz.slice(); V.wd = G.wd.slice(); V.sg = G.sg.slice(); V.bm = G.bm.slice(); V.su = G.su.slice(); V.kk = G.kk.slice(); V.pu = G.pu.slice(); V.kl = G.kl.slice(); V.wu = G.wu.slice(); V.ch = G.ch.slice(); V.zs = G.zs.slice(); V.tw = G.tw.slice(); V.tb = G.tb.slice(); V.sn = G.sn.slice(); V.tk = G.tk.slice(); V.kf = G.kf == null ? -1 : G.kf;
    }
    // 14.12.: Welt, Bild dahinter und Werkstoff der Schalen
    function welt() { return weltInfo(G ? G.lv : 1); }
    function mitWelt() { return S.bg === 'welt'; }
    function stoffId() { return mitWelt() ? 'w' + welt().th.stoff : S.bg; }
    function stoffF() { return mitWelt() ? METALL[welt().th.stoff] : (STOFF[S.bg] || STOFF.holz); }
    function kulMalen() {
      if (!G) return;
      var W = root.clientWidth, H = root.clientHeight;
      if (!W || !H) return;
      if (!mitWelt()) { kulCv.style.display = 'none'; kulKey = ''; return; }
      kulCv.style.display = 'block';
      var info = welt(), d = Math.min(2, window.devicePixelRatio || 1), key = info.w + '_' + W + 'x' + H + '_' + d;
      if (key === kulKey) return;
      kulKey = key;
      kulCv.width = Math.round(W * d); kulCv.height = Math.round(H * d);
      kulX.setTransform(d, 0, 0, d, 0, 0);
      try { maleKulisse(kulX, W, H, info); } catch (e) { kulX.fillStyle = '#1c1636'; kulX.fillRect(0, 0, W, H); }
    }
    function bossBild() { // Bild des Endgegners oben rechts (nur neu malen, wenn er wechselt)
      var an = !!(G && G.boss);
      if (elHud2.classList.contains('mt-boss') !== an) elHud2.classList.toggle('mt-boss', an);
      if (!an) { bossKey = ''; return; }
      var bi = bossInfo(G.lv);
      if (bossKey === bi.fig + bi.reise) return;
      bossKey = bi.fig + bi.reise;
      bossCv.style.background = bi.grund;
      var x = bossCv.getContext('2d', { willReadFrequently: true });
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 88, 88);
      maleBossFigur(x, bi.fig, 88, bi.mal);
      elBossB.title = bi.name;
    }
    function plan(at, fn) {
      var i = V.ev.length;
      while (i > 0 && V.ev[i - 1].at > at) i--;
      V.ev.splice(i, 0, { at: at, fn: fn });
    }
    function flush() { // alle laufenden Animationen sofort fertig machen
      var n = 0;
      while (V.ev.length && n++ < 2000) V.ev.shift().fn(true);
      V.fl = []; V.bl = []; V.wf = []; V.mg = {}; V.pop = {}; V.auf = {}; V.kip = {}; V.sh = null; V.ein = 0; V.glut = null;
      elHud2.classList.remove('mt-autsch', 'mt-streich');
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
      // 21.12.: Handy (schmal) – die Aufgabe bekommt eine eigene Zeile unter dem Kopf, breit genug zum Lesen
      if (root.classList.contains('mt-schmal') === breit) {
        if (breit) root.classList.remove('mt-schmal'); else root.classList.add('mt-schmal');
        (breit ? elHmitte : elZielR).appendChild(elZeile);
      }
      var grob = !!(window.matchMedia && window.matchMedia('(pointer:coarse)').matches);
      dreh.style.display = (grob && W > H && H < 480) ? 'flex' : 'none';
      BW = brett.clientWidth; BH = brett.clientHeight;
      dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 3));
      cv.width = Math.round(BW * dpr); cv.height = Math.round(BH * dpr);
      cv.style.width = BW + 'px'; cv.style.height = BH + 'px';
      kulMalen();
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
      // 14.12. abends: auf breiten, flachen Bildschirmen (PC, Tablet quer) dürfen alle Schalen in eine Reihe – die Münzen werden größer
      for (c = 1; c <= Math.min(BW > BH * 1.5 ? 8 : 5, n); c++) {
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
      var x = c.getContext('2d', { willReadFrequently: true });   // im normalen Speicher: geht am Handy im Hintergrund nicht verloren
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
    function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
    function sprSchaleH(s) { // Rinne: Schatten, Rand, dunkle Mulde, die nach hinten läuft
      var m = schaleMass(s), F = stoffF(), glas = mitWelt();
      return spr('sh' + stoffId() + Math.round(s * 1000), m.w + 2 * PAD, m.h + 2 * PAD + 8, function (x) {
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
        if (glas) { // 14.12.: Mulde aus getöntem Glas – die Welt dahinter schimmert durch
          x.save(); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.fill(); x.restore();
          g = x.createLinearGradient(0, yT, 0, yT + m.h);
          g.addColorStop(0, 'rgba(8,6,20,.78)'); g.addColorStop(0.55, rgba(F[4], 0.7)); g.addColorStop(1, rgba(F[3], 0.62));
        } else {
          g = x.createLinearGradient(0, yT, 0, yT + m.h);
          g.addColorStop(0, F[4]); g.addColorStop(0.5, F[3]); g.addColorStop(1, F[2]);
        }
        x.fillStyle = g; x.fill();
        if (glas) { // Glanzstreifen auf dem Glas
          x.save(); x.clip();
          g = x.createLinearGradient(x0, yT, x0 + m.w, yT + m.h * 0.6);
          g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.32, 'rgba(255,255,255,0)'); g.addColorStop(0.4, 'rgba(255,255,255,.13)'); g.addColorStop(0.5, 'rgba(255,255,255,0)');
          x.fillStyle = g; x.fillRect(x0, yT, m.w, m.h);
          x.restore();
        }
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
      var m = schaleMass(s), F = stoffF();
      return spr('sv' + stoffId() + Math.round(s * 1000), m.w + 2 * PAD, m.h + 2 * PAD + 8, function (x) {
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
      var s = p.s, m = schaleMass(s), F = stoffF(), x0 = p.x0 + dx, g;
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

    // ===== 14.12. Nachtschicht: Regalbretter, Sparschwein, Kristall, Felsbrocken, Tresor, Würfe des Endgegners =====
    function maleRegale() { // Regalbrett unter jeder Reihe – die Schalen stehen darauf (Holz, Stein, Eis … je Welt)
      if (!mitWelt() || !L) return;
      var bid = welt().th.brett, B = BRETT[bid] || BRETT.holz, reihen = {}, i, k;
      for (i = 0; i < L.pos.length && i < V.r.length; i++) {
        var p = L.pos[i], mw = L.tw * p.s, R = reihen[p.row] || (reihen[p.row] = { x0: 1e9, x1: -1e9, y: p.yB, s: p.s });
        R.x0 = Math.min(R.x0, p.x0); R.x1 = Math.max(R.x1, p.x0 + mw);
      }
      for (k in reihen) {
        var R2 = reihen[k], rand = 14 * U, w = Math.min(BW - 6, R2.x1 - R2.x0 + 2 * rand), d = Math.max(7, 10 * U * R2.s), x0 = Math.max(3, (R2.x0 + R2.x1) / 2 - w / 2);
        var c = spr('rg' + bid + Math.round(w) + '_' + Math.round(d), w + 8, d + 20, function (x) {
          var g, top = d * 0.38;
          g = x.createLinearGradient(0, 4 + d, 0, 4 + d + 14); g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          x.fillStyle = g; x.fillRect(4 + 3, 4 + d - 1, w - 6, 15);   // Schatten darunter
          g = x.createLinearGradient(0, 4, 0, 4 + top); g.addColorStop(0, B[0]); g.addColorStop(1, B[1]);
          rundRecht(x, 4, 4, w, top + 2, 3, 0); x.fillStyle = g; x.fill();   // Oberseite
          g = x.createLinearGradient(0, 4 + top, 0, 4 + d); g.addColorStop(0, B[1]); g.addColorStop(1, B[2]);
          rundRecht(x, 4, 4 + top, w, d - top, 0, 4); x.fillStyle = g; x.fill();   // Vorderkante
          x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1; x.beginPath(); x.moveTo(6, 4.5 + top); x.lineTo(w + 2, 4.5 + top); x.stroke();
          x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 0.8;   // feine Maserung
          for (var j = 0; j < 3; j++) { var yy = 4 + top + (d - top) * (0.3 + j * 0.22); x.beginPath(); x.moveTo(8, yy); x.bezierCurveTo(w * 0.3, yy - 1.5, w * 0.6, yy + 1.5, w, yy); x.stroke(); }
          x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 1; rundRecht(x, 4, 4, w, d, 3, 4); x.stroke();
        });
        bild(c, x0 - 4, R2.y - d * 0.42 - 4);
      }
    }
    function schweinMass(p, dx) { // Größe und Lage des Sparschweins in seiner Schale
      var m = schaleMass(p.s), yb = p.yB - m.lip * 0.55, ph = Math.min((yb - p.yT) * 0.86, m.w * 0.8), pw = Math.min(m.w * 0.84, ph * 1.18);
      return { cx: p.cx + (dx || 0), yb: yb, pw: pw, ph: ph, cy: yb - ph * 0.46, schlitz: yb - ph * 0.9 };
    }
    function maleSchwein(p, dx, voll, wk) {
      var M = schweinMass(p, dx), cx = M.cx, pw = M.pw, ph = M.ph, cy = M.cy, g;
      ctx.save();
      ctx.translate(cx, M.yb); ctx.rotate(wk || 0); ctx.translate(-cx, -M.yb);
      ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      ctx.fillStyle = '#e0789e';   // Ohren
      ctx.beginPath(); ctx.moveTo(cx - pw * 0.36, cy - ph * 0.22); ctx.lineTo(cx - pw * 0.3, cy - ph * 0.56); ctx.lineTo(cx - pw * 0.1, cy - ph * 0.36); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + pw * 0.36, cy - ph * 0.22); ctx.lineTo(cx + pw * 0.3, cy - ph * 0.56); ctx.lineTo(cx + pw * 0.1, cy - ph * 0.36); ctx.closePath(); ctx.fill();
      g = ctx.createRadialGradient(cx - pw * 0.15, cy - ph * 0.2, ph * 0.05, cx, cy, pw * 0.6);
      g.addColorStop(0, '#ffe2ec'); g.addColorStop(0.55, '#ffa8c8'); g.addColorStop(1, '#e06894');
      ctx.beginPath(); ctx.ellipse(cx, cy, pw * 0.5, ph * 0.44, 0, 0, 6.2832); ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = 'rgba(150,40,80,.55)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#ffc8da'; ctx.beginPath(); ctx.moveTo(cx - pw * 0.31, cy - ph * 0.26); ctx.lineTo(cx - pw * 0.28, cy - ph * 0.47); ctx.lineTo(cx - pw * 0.16, cy - ph * 0.34); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + pw * 0.31, cy - ph * 0.26); ctx.lineTo(cx + pw * 0.28, cy - ph * 0.47); ctx.lineTo(cx + pw * 0.16, cy - ph * 0.34); ctx.closePath(); ctx.fill();
      // Münzschlitz oben
      rundRecht(ctx, cx - pw * 0.14, M.schlitz - ph * 0.02, pw * 0.28, ph * 0.06, ph * 0.03, ph * 0.03);
      ctx.fillStyle = '#5a1a32'; ctx.fill(); ctx.strokeStyle = '#ffd86a'; ctx.lineWidth = 1.3; ctx.stroke();
      // Augen, Bäckchen, Rüssel
      var ar = Math.max(1.6, ph * 0.045);
      [-1, 1].forEach(function (sg) {
        ctx.fillStyle = '#2a1020'; ctx.beginPath(); ctx.arc(cx + sg * pw * 0.16, cy - ph * 0.1, ar, 0, 6.2832); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx + sg * pw * 0.16 - ar * 0.35, cy - ph * 0.1 - ar * 0.35, ar * 0.38, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(255,90,130,.4)'; ctx.beginPath(); ctx.ellipse(cx + sg * pw * 0.3, cy + ph * 0.06, pw * 0.07, ph * 0.045, 0, 0, 6.2832); ctx.fill();
      });
      g = ctx.createLinearGradient(0, cy, 0, cy + ph * 0.2); g.addColorStop(0, '#ffb0c8'); g.addColorStop(1, '#f07aa2');
      ctx.beginPath(); ctx.ellipse(cx, cy + ph * 0.1, pw * 0.15, ph * 0.1, 0, 0, 6.2832); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(150,40,80,.6)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#9a2a56';
      ctx.beginPath(); ctx.ellipse(cx - pw * 0.05, cy + ph * 0.1, pw * 0.022, ph * 0.035, 0, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + pw * 0.05, cy + ph * 0.1, pw * 0.022, ph * 0.035, 0, 0, 6.2832); ctx.fill();
      ctx.restore();
      // Füllstand als goldene Pille über dem Schwein: „3/10“
      var fs = Math.max(11, Math.min(18, p.s * L.tw * 0.15)), txt = voll + '/' + CAP;
      ctx.font = '800 ' + fs + 'px ' + SCHRIFT;
      var tw = ctx.measureText(txt).width + fs * 0.9, th2 = fs * 1.35, ty = p.yT + 3;
      rundRecht(ctx, cx - tw / 2, ty, tw, th2, th2 / 2, th2 / 2);
      g = ctx.createLinearGradient(0, ty, 0, ty + th2); g.addColorStop(0, '#fff0b0'); g.addColorStop(1, '#f2b632');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#8a5410'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#4a2800'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, cx, ty + th2 / 2 + 0.5);
    }

    // 14.12. nachts: Wunschbrunnen – runder Steinbrunnen mit Wasser, zwei Holzpfosten, rotes Dach, Eimer an der Kurbel.
    //  Darüber eine Pille mit den Wünschen (goldene Sterne = noch übrig)
    function brunnenMass(p, dx) {
      var M = schweinMass(p, dx), H = M.yb - p.yT, bw = M.pw * 1.02, bh = Math.min(H * 0.3, bw * 0.62);
      return { cx: M.cx, yb: M.yb, bw: bw, bh: bh, yo: M.yb - bh, er: bw * 0.16, dach: p.yT + H * 0.2 };
    }
    function maleBrunnen(p, dx, rest, wk) {
      var B = brunnenMass(p, dx), cx = B.cx, yb = B.yb, yo = B.yo, bw = B.bw, er = B.er, g, i, j;
      ctx.save();
      ctx.translate(cx, yb); ctx.rotate((wk || 0) * 0.4); ctx.translate(-cx, -yb);
      // Pfosten und Dach (hinten)
      var px = bw * 0.42, dy = B.dach + (yo - B.dach) * 0.18;
      ctx.fillStyle = '#7a4a22'; ctx.fillRect(cx - px - bw * 0.035, dy, bw * 0.07, yo - dy + er * 0.3); ctx.fillRect(cx + px - bw * 0.035, dy, bw * 0.07, yo - dy + er * 0.3);
      ctx.strokeStyle = '#5a3412'; ctx.lineWidth = Math.max(1.5, bw * 0.03);   // Kurbel-Stange mit Seil und Eimer
      ctx.beginPath(); ctx.moveTo(cx - px, dy + (yo - dy) * 0.32); ctx.lineTo(cx + px + bw * 0.08, dy + (yo - dy) * 0.32); ctx.stroke();
      ctx.strokeStyle = '#c8a878'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx + bw * 0.08, dy + (yo - dy) * 0.32); ctx.lineTo(cx + bw * 0.08, yo - er * 1.6); ctx.stroke();
      g = ctx.createLinearGradient(cx, 0, cx + bw * 0.2, 0); g.addColorStop(0, '#a87848'); g.addColorStop(1, '#6a4218');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx + bw * 0.01, yo - er * 1.6); ctx.lineTo(cx + bw * 0.15, yo - er * 1.6); ctx.lineTo(cx + bw * 0.13, yo - er * 0.75); ctx.lineTo(cx + bw * 0.03, yo - er * 0.75); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#c8c8d0'; ctx.lineWidth = 1; ctx.strokeRect(cx + bw * 0.02, yo - er * 1.45, bw * 0.12, er * 0.12);
      g = ctx.createLinearGradient(0, dy - bw * 0.3, 0, dy + bw * 0.05); g.addColorStop(0, '#e8604a'); g.addColorStop(1, '#a8281a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - px - bw * 0.16, dy + bw * 0.04); ctx.lineTo(cx, dy - bw * 0.3); ctx.lineTo(cx + px + bw * 0.16, dy + bw * 0.04); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,220,200,.5)'; ctx.lineWidth = 1;
      for (i = 1; i < 4; i++) { var dq = i / 4; ctx.beginPath(); ctx.moveTo(cx - (px + bw * 0.16) * dq, dy + bw * 0.04 - bw * 0.34 * (1 - dq)); ctx.lineTo(cx + (px + bw * 0.16) * dq, dy + bw * 0.04 - bw * 0.34 * (1 - dq)); ctx.stroke(); }
      // Brunnen-Ring: Wasser oben, Steine vorn
      ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      g = ctx.createLinearGradient(cx - bw / 2, 0, cx + bw / 2, 0); g.addColorStop(0, '#8a8478'); g.addColorStop(0.45, '#d8d2c4'); g.addColorStop(1, '#6a645a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - bw / 2, yo); ctx.lineTo(cx - bw / 2, yb - er); ctx.ellipse(cx, yb - er, bw / 2, er, 0, Math.PI, 0, true); ctx.lineTo(cx + bw / 2, yo); ctx.closePath(); ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = 'rgba(60,50,40,.45)'; ctx.lineWidth = 1;
      var reihen = 3, rh = (yb - er - yo) / reihen;
      for (i = 0; i < reihen; i++) {
        var yy = yo + rh * (i + 1); ctx.beginPath(); ctx.moveTo(cx - bw / 2, yy); ctx.lineTo(cx + bw / 2, yy); ctx.stroke();
        for (j = 0; j < 4; j++) { var xx = cx - bw / 2 + bw * (j + (i % 2 ? 0.5 : 0.25)) / 4; ctx.beginPath(); ctx.moveTo(xx, yy - rh); ctx.lineTo(xx, yy); ctx.stroke(); }
      }
      g = ctx.createLinearGradient(0, yo - er, 0, yo + er); g.addColorStop(0, '#eae4d6'); g.addColorStop(1, '#9a9488');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, yo, bw / 2, er, 0, 0, 6.2832); ctx.fill();
      g = ctx.createRadialGradient(cx - bw * 0.1, yo - er * 0.2, 1, cx, yo, bw * 0.42); g.addColorStop(0, '#9ae4ff'); g.addColorStop(0.6, '#2a8ad0'); g.addColorStop(1, '#0a3a6a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, yo + er * 0.08, bw * 0.4, er * 0.72, 0, 0, 6.2832); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(cx - bw * 0.14, yo - er * 0.12, bw * 0.08, er * 0.14, -0.2, 0, 6.2832); ctx.fill();
      ctx.restore();
      // Wünsche als Pille: ★★☆
      var fs = Math.max(14, Math.min(22, p.s * L.tw * 0.19)), k2, sw = fs * 1.05;
      var tw = sw * 3 + fs * 0.6, th2 = fs * 1.4, ty = p.yT + 3;
      rundRecht(ctx, cx - tw / 2, ty, tw, th2, th2 / 2, th2 / 2);
      g = ctx.createLinearGradient(0, ty, 0, ty + th2); g.addColorStop(0, '#2a6aa8'); g.addColorStop(1, '#0e3462');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#bfe8ff'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.font = '800 ' + fs + 'px ' + SCHRIFT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (k2 = 0; k2 < 3; k2++) { // goldene Sterne = Wünsche, die noch übrig sind
        var sx2 = cx - sw + k2 * sw, an = k2 < rest;
        if (an) { ctx.shadowColor = '#ffd24a'; ctx.shadowBlur = 6; }
        ctx.fillStyle = an ? '#ffd84a' : 'rgba(190,215,240,.45)';
        ctx.fillText('★', sx2, ty + th2 / 2 + 1);
        ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
      }
    }
    // 14.12. nachts: Bestell-Korb – Weidenkorb, vorn hängt die Wunsch-Münze an einer roten Schleife
    function korbMass(p, dx) {
      var M = schweinMass(p, dx), H = M.yb - p.yT, bh = Math.min(H * 0.4, M.pw * 1.0);
      return { cx: M.cx, yb: M.yb, bh: bh, yt: M.yb - bh, wt: M.pw * 0.55, wb: M.pw * 0.42, er: bh * 0.12 };
    }
    function maleKorb(p, dx, voll, wunsch, wk) {
      var K = korbMass(p, dx), cx = K.cx, yb = K.yb, yt = K.yt, bh = K.bh, wt = K.wt, wb = K.wb, er = K.er, g, i;
      ctx.save();
      ctx.translate(cx, yb); ctx.rotate(wk || 0); ctx.translate(-cx, -yb);
      // Öffnung (hinten) mit hinterem Rand
      ctx.beginPath(); ctx.ellipse(cx, yt, wt, er, 0, 0, 6.2832);
      g = ctx.createLinearGradient(0, yt - er, 0, yt + er); g.addColorStop(0, '#2a1606'); g.addColorStop(1, '#5a3412');
      ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx, yt, wt, er, 0, Math.PI, 6.2832);
      ctx.lineWidth = er * 0.62; ctx.strokeStyle = '#a8692e'; ctx.stroke();
      // gelieferte Münzen liegen im Korb (hintere Reihe zuerst)
      var nz = Math.min(CAP, voll | 0);
      for (var reihe = 1; reihe >= 0; reihe--) {
        for (i = 0; i < 5; i++) {
          var k = reihe * 5 + i; if (k >= nz) continue;
          var mx = cx - wt * 0.6 + i * wt * 0.3 + (reihe ? wt * 0.14 : 0), my = yt + er * 0.2 - reihe * er * 0.5;
          var mg2 = ctx.createLinearGradient(0, my - er * 0.4, 0, my + er * 0.4);
          mg2.addColorStop(0, '#fff3b0'); mg2.addColorStop(0.5, '#f5c242'); mg2.addColorStop(1, '#b07a12');
          ctx.beginPath(); ctx.ellipse(mx, my, wt * 0.17, er * 0.44, 0, 0, 6.2832); ctx.fillStyle = mg2; ctx.fill();
          ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(110,60,0,.7)'; ctx.stroke();
        }
      }
      // Korb-Körper
      function koerper() {
        ctx.beginPath(); ctx.moveTo(cx - wt, yt);
        ctx.quadraticCurveTo(cx, yt + er * 1.05, cx + wt, yt);
        ctx.quadraticCurveTo(cx + wb * 1.16, yb - bh * 0.18, cx + wb, yb);
        ctx.quadraticCurveTo(cx, yb + er * 0.7, cx - wb, yb);
        ctx.quadraticCurveTo(cx - wb * 1.16, yb - bh * 0.18, cx - wt, yt); ctx.closePath();
      }
      ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      koerper();
      g = ctx.createLinearGradient(cx - wt, 0, cx + wt, 0);
      g.addColorStop(0, '#7a4418'); g.addColorStop(0.3, '#d99a52'); g.addColorStop(0.55, '#c4813e'); g.addColorStop(1, '#6e3c14');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      // Flechtwerk: versetzte Weiden-Bänder und senkrechte Stäbe
      ctx.save(); koerper(); ctx.clip();
      var nr = 6, nc = 7, hb = bh / nr;
      for (var rr = 0; rr < nr; rr++) {
        var yy = yt + er * 0.4 + rr * hb * 0.95;
        for (var cc = -1; cc < nc; cc++) {
          var xx = cx - wt + (cc + (rr % 2 ? 0.5 : 0)) * (wt * 2 / nc);
          ctx.beginPath(); ctx.ellipse(xx + wt / nc, yy + hb * 0.45, wt / nc * 0.92, hb * 0.38, 0, 0, 6.2832);
          ctx.fillStyle = rr % 2 ? 'rgba(255,215,150,.28)' : 'rgba(255,225,170,.38)'; ctx.fill();
          ctx.lineWidth = 0.9; ctx.strokeStyle = 'rgba(80,40,10,.45)'; ctx.stroke();
        }
      }
      g = ctx.createLinearGradient(0, yt, 0, yb); g.addColorStop(0, 'rgba(255,240,200,.18)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(40,15,0,.35)');
      ctx.fillStyle = g; ctx.fillRect(cx - wt - 2, yt - er, wt * 2 + 4, bh + er * 2);
      ctx.restore();
      koerper(); ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(70,35,8,.8)'; ctx.stroke();
      // vorderer Rand als dicke Kordel
      ctx.beginPath(); ctx.ellipse(cx, yt, wt, er, 0, 0, Math.PI);
      ctx.lineCap = 'round'; ctx.lineWidth = er * 0.75; ctx.strokeStyle = '#b8783a'; ctx.stroke();
      ctx.lineWidth = er * 0.3; ctx.strokeStyle = '#f2c78a'; ctx.stroke();
      ctx.restore();
      // darüber: „wünscht sich“ und die Wunsch-Münze mit roter Schleife (wie ein Geschenk-Anhänger)
      var m = schaleMass(p.s), fs = Math.max(10, Math.min(18, m.w * 0.16)), pille = Math.max(11, Math.min(18, p.s * L.tw * 0.15)) * 1.35 + 6;
      var oben = p.yT + pille, frei = yt - er - oben, ch = Math.max(14, Math.min(m.w * 0.78, frei - fs * 2.2)), gr = ch / L.D;
      var ty = oben + Math.max(0, (frei - fs * 1.9 - ch) / 2) + fs * 0.6, ym = ty + fs * 1.15 + ch, yo = ym - ch;
      ctx.save();
      ctx.font = '800 ' + fs + 'px ' + SCHRIFT;
      var wT = ctx.measureText('wünscht sich').width;
      if (wT > m.w * 0.92) { fs = fs * m.w * 0.92 / wT; ctx.font = '800 ' + fs + 'px ' + SCHRIFT; }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(3, fs * 0.24); ctx.strokeStyle = 'rgba(60,30,8,.92)'; ctx.lineJoin = 'round';
      ctx.strokeText('wünscht sich', cx, ty); ctx.fillStyle = '#fff'; ctx.fillText('wünscht sich', cx, ty);
      g = ctx.createRadialGradient(cx, ym - ch / 2, 0, cx, ym - ch / 2, ch * 0.75);
      g.addColorStop(0, 'rgba(255,245,200,.55)'); g.addColorStop(1, 'rgba(255,245,200,0)');
      ctx.fillStyle = g; ctx.fillRect(cx - ch, ym - ch * 1.25, ch * 2, ch * 1.5);
      ctx.restore();
      if (wunsch) muenzeFlug(wunsch, cx, ym, gr, 0);
      ctx.save();   // Schleife oben an der Münze
      var sy = yo + 1, sw = Math.max(5, ch * 0.2);
      ctx.fillStyle = '#e8344a'; ctx.strokeStyle = '#8a1424'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx, sy); ctx.quadraticCurveTo(cx - sw * 1.3, sy - sw * 0.9, cx - sw * 1.1, sy + sw * 0.25); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, sy); ctx.quadraticCurveTo(cx + sw * 1.3, sy - sw * 0.9, cx + sw * 1.1, sy + sw * 0.25); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, sy, sw * 0.32, 0, 6.2832); ctx.fillStyle = '#ff5a6a'; ctx.fill(); ctx.stroke();
      ctx.restore();
      malePille(p, cx, voll + '/' + CAP);
    }
    function malePille(p, cx, txt) { // Füllstand als goldene Pille oben in der Schale
      var fs = Math.max(11, Math.min(18, p.s * L.tw * 0.15)), g;
      ctx.save();
      ctx.font = '800 ' + fs + 'px ' + SCHRIFT;
      var tw = ctx.measureText(txt).width + fs * 0.9, th2 = fs * 1.35, ty = p.yT + 3;
      rundRecht(ctx, cx - tw / 2, ty, tw, th2, th2 / 2, th2 / 2);
      g = ctx.createLinearGradient(0, ty, 0, ty + th2); g.addColorStop(0, '#fff0b0'); g.addColorStop(1, '#f2b632');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#8a5410'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#4a2800'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, cx, ty + th2 / 2 + 0.5);
      ctx.restore();
    }
    function maleStein(cx, cy, z) { // facettierter Kristall (Brillant von vorn), z = halbe Breite
      ctx.save();
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, z * 2.1);
      g.addColorStop(0, 'rgba(150,240,255,.6)'); g.addColorStop(1, 'rgba(150,240,255,0)');
      ctx.fillStyle = g; ctx.fillRect(cx - z * 2.1, cy - z * 2.1, z * 4.2, z * 4.2);
      var P = [[-1, -0.25], [-0.55, -0.75], [0.55, -0.75], [1, -0.25], [0, 0.95]];
      function pt(k) { return [cx + P[k][0] * z, cy + P[k][1] * z]; }
      function flaeche(a, f) { ctx.beginPath(); ctx.moveTo(a[0][0], a[0][1]); for (var n = 1; n < a.length; n++) ctx.lineTo(a[n][0], a[n][1]); ctx.closePath(); ctx.fillStyle = f; ctx.fill(); }
      var m0 = [cx - z * 0.3, cy - z * 0.25], m1 = [cx + z * 0.3, cy - z * 0.25];
      flaeche([pt(0), pt(1), m0], '#9ff0ff'); flaeche([pt(1), pt(2), m1, m0], '#e8fcff'); flaeche([pt(2), pt(3), m1], '#5ad0f0');
      flaeche([pt(0), m0, pt(4)], '#3ab8e8'); flaeche([m0, m1, pt(4)], '#7ee0ff'); flaeche([m1, pt(3), pt(4)], '#1a88c8');
      ctx.beginPath(); ctx.moveTo(pt(0)[0], pt(0)[1]); for (var n = 1; n < 5; n++) ctx.lineTo(pt(n)[0], pt(n)[1]); ctx.closePath();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, z * 0.1); ctx.lineJoin = 'round'; ctx.stroke();
      ctx.strokeStyle = 'rgba(10,70,120,.6)'; ctx.lineWidth = 0.8; ctx.stroke();
      ctx.fillStyle = '#fff'; var sx = cx - z * 0.45, sy = cy - z * 0.5, sz = z * 0.32;   // Funkel
      ctx.beginPath(); ctx.moveTo(sx, sy - sz); ctx.quadraticCurveTo(sx, sy, sx + sz, sy); ctx.quadraticCurveTo(sx, sy, sx, sy + sz); ctx.quadraticCurveTo(sx, sy, sx - sz, sy); ctx.quadraticCurveTo(sx, sy, sx, sy - sz); ctx.fill();
      ctx.restore();
    }
    function maleKristallSchale(p, dx, sc) { // Kristall vorn an der Schale + feiner blauer Schein am Rand
      var m = schaleMass(p.s);
      ctx.save();
      schalePfad(ctx, p.x0 + dx, p.yT, m, 2);
      ctx.strokeStyle = 'rgba(140,235,255,.9)'; ctx.lineWidth = 2.5; ctx.shadowColor = '#5ad8ff'; ctx.shadowBlur = 12; ctx.stroke();
      ctx.restore();
      maleStein(p.cx + dx, p.yB - m.lip * 0.9, Math.max(7, m.w * 0.13) * (sc || 1));
    }
    // 14.12. abends: Glücksschale – goldgrüner Schein am Rand, vorn ein vierblättriges Kleeblatt mit „+1“
    function maleKlee(cx, cy, z) {
      ctx.save();
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, z * 2.2);
      g.addColorStop(0, 'rgba(255,240,150,.55)'); g.addColorStop(1, 'rgba(255,240,150,0)');
      ctx.fillStyle = g; ctx.fillRect(cx - z * 2.2, cy - z * 2.2, z * 4.4, z * 4.4);
      ctx.strokeStyle = '#2f7a2a'; ctx.lineWidth = Math.max(1.5, z * 0.16); ctx.lineCap = 'round';   // Stiel
      ctx.beginPath(); ctx.moveTo(cx, cy + z * 0.2); ctx.quadraticCurveTo(cx + z * 0.25, cy + z * 0.8, cx + z * 0.65, cy + z * 1.05); ctx.stroke();
      for (var k = 0; k < 4; k++) { // vier herzförmige Blätter
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(k * Math.PI / 2 + Math.PI / 4);
        var lg = ctx.createLinearGradient(0, 0, 0, -z);
        lg.addColorStop(0, '#2f9a3a'); lg.addColorStop(1, '#8ee070');
        ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-z * 0.15, -z * 0.35, -z * 0.75, -z * 0.55, -z * 0.42, -z * 0.95);
        ctx.bezierCurveTo(-z * 0.22, -z * 1.15, 0, -z * 0.98, 0, -z * 0.8);
        ctx.bezierCurveTo(0, -z * 0.98, z * 0.22, -z * 1.15, z * 0.42, -z * 0.95);
        ctx.bezierCurveTo(z * 0.75, -z * 0.55, z * 0.15, -z * 0.35, 0, 0);
        ctx.fillStyle = lg; ctx.fill();
        ctx.strokeStyle = 'rgba(20,70,20,.75)'; ctx.lineWidth = Math.max(0.8, z * 0.06); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = Math.max(0.6, z * 0.05);
        ctx.beginPath(); ctx.moveTo(0, -z * 0.15); ctx.lineTo(0, -z * 0.7); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#ffe680'; ctx.beginPath(); ctx.arc(cx, cy, z * 0.13, 0, 6.2832); ctx.fill();
      ctx.restore();
    }
    function maleGlueckSchale(p, dx, links) {
      var m = schaleMass(p.s), z = Math.max(8, m.w * 0.19), cx = p.cx + dx - (links ? m.w * 0.27 : 0) - z * 0.3, cy = p.yB - m.lip * 0.9 - z * 0.35;
      ctx.save();   // grüner Schein (nicht gold – gold heißt „ausgewählt“)
      schalePfad(ctx, p.x0 + dx, p.yT, m, 2);
      ctx.strokeStyle = 'rgba(150,235,120,.95)'; ctx.lineWidth = 3; ctx.shadowColor = '#5fd84a'; ctx.shadowBlur = 14; ctx.stroke();
      ctx.restore();
      maleKlee(cx, cy, z);
      // „+1“ als Goldschild rechts neben dem Kleeblatt
      var fs = Math.max(10, z * 0.8);
      ctx.save();
      ctx.font = '900 ' + fs + 'px ' + SCHRIFT;
      var tw = ctx.measureText('+1').width + fs * 0.6, th2 = fs * 1.25, tx = cx + z * 0.75, ty = cy - th2 * 0.3;
      rundRecht(ctx, tx, ty, tw, th2, th2 / 2, th2 / 2);
      var g = ctx.createLinearGradient(0, ty, 0, ty + th2); g.addColorStop(0, '#fff0b0'); g.addColorStop(1, '#f2b632');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#8a5410'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#3a6a10'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('+1', tx + tw / 2, ty + th2 / 2 + 0.5);
      ctx.restore();
    }
    // 14.12. abends: Seifenblase – schillernde Kugel oben an der Schale, drin eine kleine Regenbogen-Münze (steht still)
    // 14.12. nachts: Raketen-Schale – kleine rot-weiße Rakete oben in der Schale, daneben ein goldenes „+2“
    function raketePunkt(t) { var p = L.pos[t], m = schaleMass(p.s), z = m.w * 0.25; return { x: p.cx - z * 0.55, y: p.yT + z * 1.9, z: z }; }
    function maleRakete(x, y, z, flamme) { // (x, y) = Mitte, z = halbe Höhe des Rumpfs
      var g;
      ctx.save();
      ctx.translate(x, y);
      if (flamme) { // Feuerschweif
        g = ctx.createLinearGradient(0, z * 0.7, 0, z * 2.6);
        g.addColorStop(0, 'rgba(255,250,200,.95)'); g.addColorStop(0.35, 'rgba(255,170,40,.9)'); g.addColorStop(1, 'rgba(255,60,20,0)');
        ctx.beginPath(); ctx.moveTo(-z * 0.34, z * 0.75); ctx.quadraticCurveTo(0, z * 3.2, z * 0.34, z * 0.75); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
      }
      ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
      // Flossen
      ctx.fillStyle = '#d8283a';
      ctx.beginPath(); ctx.moveTo(-z * 0.36, z * 0.2); ctx.lineTo(-z * 0.78, z * 0.95); ctx.lineTo(-z * 0.3, z * 0.78); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(z * 0.36, z * 0.2); ctx.lineTo(z * 0.78, z * 0.95); ctx.lineTo(z * 0.3, z * 0.78); ctx.closePath(); ctx.fill();
      // Rumpf
      g = ctx.createLinearGradient(-z * 0.4, 0, z * 0.4, 0);
      g.addColorStop(0, '#b8c0cc'); g.addColorStop(0.35, '#ffffff'); g.addColorStop(1, '#8a94a4');
      ctx.beginPath(); ctx.moveTo(0, -z * 1.05); ctx.bezierCurveTo(z * 0.5, -z * 0.7, z * 0.44, z * 0.4, z * 0.32, z * 0.82);
      ctx.lineTo(-z * 0.32, z * 0.82); ctx.bezierCurveTo(-z * 0.44, z * 0.4, -z * 0.5, -z * 0.7, 0, -z * 1.05); ctx.closePath();
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = 'rgba(40,50,70,.6)'; ctx.lineWidth = 1; ctx.stroke();
      // rote Spitze
      ctx.save(); ctx.clip();
      ctx.fillStyle = '#e8344a'; ctx.fillRect(-z, -z * 1.1, z * 2, z * 0.52);
      ctx.restore();
      // Bullauge
      ctx.beginPath(); ctx.arc(0, -z * 0.12, z * 0.2, 0, 6.2832);
      g = ctx.createRadialGradient(-z * 0.06, -z * 0.18, 1, 0, -z * 0.12, z * 0.2); g.addColorStop(0, '#d8f4ff'); g.addColorStop(1, '#2a7ac8');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = Math.max(1.2, z * 0.07); ctx.stroke();
      // mittlere Flosse
      ctx.fillStyle = '#b01e2e'; ctx.fillRect(-z * 0.05, z * 0.35, z * 0.1, z * 0.55);
      ctx.restore();
    }
    function maleRaketeSchale(i, dx) {
      var R = raketePunkt(i), z = R.z;
      ctx.save();   // feiner oranger Schein an der Schale
      var p = L.pos[i], m = schaleMass(p.s);
      schalePfad(ctx, p.x0 + dx, p.yT, m, 2);
      ctx.strokeStyle = 'rgba(255,190,110,.55)'; ctx.lineWidth = 2; ctx.shadowColor = '#ff9a2a'; ctx.shadowBlur = 10; ctx.stroke();
      ctx.restore();
      maleRakete(R.x + dx, R.y, z, 0);
      // „+2“ als Goldschild rechts daneben
      var fs = Math.max(10, z * 0.95);
      ctx.save();
      ctx.font = '900 ' + fs + 'px ' + SCHRIFT;
      var tw = ctx.measureText('+2').width + fs * 0.6, th2 = fs * 1.25, tx = R.x + dx + z * 0.7, ty = R.y - th2 * 0.5;
      rundRecht(ctx, tx, ty, tw, th2, th2 / 2, th2 / 2);
      var g = ctx.createLinearGradient(0, ty, 0, ty + th2); g.addColorStop(0, '#fff0b0'); g.addColorStop(1, '#f2b632');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#8a5410'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#4a2800'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('+2', tx + tw / 2, ty + th2 / 2 + 0.5);
      ctx.restore();
    }
    // 14.12. nachts: Honigtopf – oben in der Schale goldener Honig mit zwei Tropfen, dazu ein Schild: noch so oft „Neue Münzen“
    function maleHonig(i, dx) {
      var p = L.pos[i], m = schaleMass(p.s), x0 = p.x0 + dx, y0 = p.yT, w = m.w, h = w * 0.36, n = V.hn[i], g, k;
      ctx.save();
      schalePfad(ctx, x0, y0, m, 2); ctx.clip();
      g = ctx.createLinearGradient(0, y0, 0, y0 + h * 2.1);
      g.addColorStop(0, '#ffe79a'); g.addColorStop(0.4, '#f6b82c'); g.addColorStop(1, '#d4860e');
      ctx.fillStyle = g;
      ctx.fillRect(x0 - 2, y0 - 2, w + 4, h + 2);
      ctx.beginPath();   // weiche Wellen unten
      for (k = 0; k <= 5; k++) { var wx = x0 + w * k / 5; ctx.moveTo(wx + w * 0.12, y0 + h); ctx.arc(wx, y0 + h, w * 0.12, 0, 6.2832); }
      ctx.fill();
      [[0.3, 2.0], [0.74, 1.55]].forEach(function (d) { // zwei lange Tropfen
        var tx = x0 + w * d[0], len = h * d[1], rw = w * 0.065;
        ctx.beginPath(); ctx.moveTo(tx - rw, y0 + h); ctx.lineTo(tx - rw, y0 + len); ctx.arc(tx, y0 + len, rw, Math.PI, 0, true); ctx.lineTo(tx + rw, y0 + h); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.arc(tx, y0 + len + rw * 0.2, rw * 1.3, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(tx - rw * 0.4, y0 + len, rw * 0.35, rw * 0.6, 0, 0, 6.2832); ctx.fill();
        ctx.fillStyle = g;
      });
      ctx.fillStyle = 'rgba(255,255,255,.45)';   // Glanz
      ctx.beginPath(); ctx.ellipse(x0 + w * 0.3, y0 + h * 0.5, w * 0.16, h * 0.13, -0.2, 0, 6.2832); ctx.fill();
      ctx.restore();
      // Schild mit der Zahl: so oft noch „Neue Münzen“, dann ist der Honig weg
      var r = Math.max(9, w * 0.17), cx = x0 + w * 0.5, cy = y0 + h * 0.62;
      ctx.save();
      ctx.shadowColor = 'rgba(90,50,0,.45)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.2832);
      g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 1, cx, cy, r); g.addColorStop(0, '#fffbe8'); g.addColorStop(1, '#ffe08a');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#a8620a'; ctx.lineWidth = Math.max(1.2, r * 0.12); ctx.stroke();
      ctx.fillStyle = '#6a3a00'; ctx.font = '900 ' + Math.round(r * 1.15) + 'px ' + SCHRIFT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(n), cx, cy + r * 0.05);
      ctx.restore();
    }
    // 14.12. nachts: Backofen – unten in der Schale glüht Kohle mit drei kleinen Flammen (stehen still), oben ein
    // Ofen-Schild: Flamme + Zahl = noch so oft „Neue Münzen“, dann ist gebacken. Beim Backen leuchtet es kurz hell auf.
    function flamme(x, y, hoch, breit) {
      var g = ctx.createLinearGradient(0, y - hoch, 0, y);
      g.addColorStop(0, 'rgba(255,240,170,.95)'); g.addColorStop(0.45, 'rgba(255,170,50,.95)'); g.addColorStop(1, 'rgba(230,70,20,.9)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(x, y - hoch);
      ctx.bezierCurveTo(x + breit * 0.25, y - hoch * 0.6, x + breit * 0.62, y - hoch * 0.42, x + breit * 0.5, y - hoch * 0.12);
      ctx.quadraticCurveTo(x + breit * 0.38, y + hoch * 0.04, x, y);
      ctx.quadraticCurveTo(x - breit * 0.38, y + hoch * 0.04, x - breit * 0.5, y - hoch * 0.12);
      ctx.bezierCurveTo(x - breit * 0.62, y - hoch * 0.42, x - breit * 0.25, y - hoch * 0.6, x, y - hoch);
      ctx.fill();
    }
    // 14.12. nachts: Herz-Schalen – rosa Schein am Rand und ein glänzendes Herz oben; beide Freundinnen sehen gleich aus
    function herzPfad(x, y, s) { // s = halbe Breite
      ctx.beginPath();
      ctx.moveTo(x, y + s * 0.92);
      ctx.bezierCurveTo(x - s * 1.3, y + s * 0.05, x - s * 0.9, y - s * 1.0, x, y - s * 0.36);
      ctx.bezierCurveTo(x + s * 0.9, y - s * 1.0, x + s * 1.3, y + s * 0.05, x, y + s * 0.92);
      ctx.closePath();
    }
    function maleHerz(x, y, s) {
      ctx.save();
      ctx.shadowColor = 'rgba(120,0,40,.45)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1.5;
      herzPfad(x, y, s);
      var g = ctx.createRadialGradient(x - s * 0.35, y - s * 0.35, 1, x, y, s * 1.2);
      g.addColorStop(0, '#ffc4dc'); g.addColorStop(0.45, '#ff5c95'); g.addColorStop(1, '#c8164e');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#fff0f6'; ctx.lineWidth = Math.max(1.2, s * 0.12); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      ctx.beginPath(); ctx.ellipse(x - s * 0.42, y - s * 0.3, s * 0.2, s * 0.13, -0.6, 0, 6.2832); ctx.fill();
      ctx.restore();
    }
    function maleHerzSchale(i, dx, tj) {
      var p = L.pos[i], m = schaleMass(p.s), x0 = p.x0 + dx, y0 = p.yT, w = m.w;
      var hp = V.pop['h' + i], hell = 0;
      if (hp) { var qh = (tj - hp) / 700; if (qh >= 1) delete V.pop['h' + i]; else hell = Math.sin(Math.min(1, qh) * Math.PI); }
      ctx.save();
      schalePfad(ctx, x0, y0, m, 2);
      ctx.strokeStyle = 'rgba(255,150,200,' + (0.6 + hell * 0.35) + ')'; ctx.lineWidth = 2; ctx.shadowColor = '#ff4a8a'; ctx.shadowBlur = 10 + hell * 16; ctx.stroke();
      ctx.restore();
      maleHerz(x0 + w / 2, y0 + w * 0.26, Math.max(8, w * 0.19) * (1 + hell * 0.35));
    }
    // 14.12. nachts: Wende-Schale – türkiser Rand und oben ein Schild mit zwei Dreh-Pfeilen + Zahl (steht still).
    // Beim Umdrehen leuchtet sie auf, ein großer Dreh-Pfeil schwingt einmal um die Schale.
    function pfeilRund(cx, cy, r, lw, col, rot) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0);
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
      for (var hh = 0; hh < 2; hh++) {
        var a0 = hh * Math.PI + 0.3, a1 = hh * Math.PI + Math.PI - 0.45;
        ctx.beginPath(); ctx.arc(0, 0, r, a0, a1); ctx.stroke();
        var ex = Math.cos(a1) * r, ey = Math.sin(a1) * r, tx = -Math.sin(a1), ty = Math.cos(a1), nx = Math.cos(a1), ny = Math.sin(a1), hs = lw * 1.25;
        ctx.beginPath(); ctx.moveTo(ex + tx * hs * 1.5, ey + ty * hs * 1.5); ctx.lineTo(ex + nx * hs, ey + ny * hs); ctx.lineTo(ex - nx * hs, ey - ny * hs); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    function maleWende(i, dx, tj) {
      var p = L.pos[i], m = schaleMass(p.s), x0 = p.x0 + dx, y0 = p.yT, w = m.w, h = m.h, g;
      var wp = V.pop['w' + i], hell = 0, qw = 0;
      if (wp) { qw = (tj - wp) / 800; if (qw >= 1) { delete V.pop['w' + i]; qw = 0; } else hell = Math.sin(Math.min(1, qw) * Math.PI); }
      ctx.save();   // zarter türkiser Schimmer im Glas
      schalePfad(ctx, x0, y0, m, 0); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
      g = ctx.createRadialGradient(x0 + w / 2, y0 + h * 0.6, 1, x0 + w / 2, y0 + h * 0.6, h * 0.7);
      g.addColorStop(0, 'rgba(60,200,240,' + (0.2 + hell * 0.35) + ')'); g.addColorStop(1, 'rgba(60,200,240,0)');
      ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
      ctx.restore();
      var yf = y0 + h + w * 0.02, cxw = x0 + w / 2;   // Drehteller am Fuß der Schale, vorn zwei Pfeile im Kreis
      ctx.save();
      ctx.shadowColor = 'rgba(0,30,50,.5)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
      g = ctx.createLinearGradient(0, yf - w * 0.13, 0, yf + w * 0.13);
      g.addColorStop(0, '#c8f6ff'); g.addColorStop(0.45, '#2ab6e0'); g.addColorStop(1, '#0a5c86');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cxw, yf, w * 0.62, w * 0.13, 0, 0, 6.2832); ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#e8fcff'; ctx.lineWidth = Math.max(1.2, w * 0.022); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = Math.max(1.5, w * 0.035); ctx.lineCap = 'round';
      [[0.45, 1.35], [1.8, 2.7]].forEach(function (b) {
        var ax = w * 0.46, ay = w * 0.075, e1 = b[1];
        ctx.beginPath(); ctx.ellipse(cxw, yf, ax, ay, 0, b[0], e1); ctx.stroke();
        var px = cxw + Math.cos(e1) * ax, py = yf + Math.sin(e1) * ay, tx = -Math.sin(e1) * ax, ty = Math.cos(e1) * ay, tl = Math.sqrt(tx * tx + ty * ty), hs = Math.max(3, w * 0.06);
        tx /= tl; ty /= tl;
        ctx.beginPath(); ctx.moveTo(px + tx * hs, py + ty * hs); ctx.lineTo(px - ty * hs * 0.6, py + tx * hs * 0.6); ctx.lineTo(px + ty * hs * 0.6, py - tx * hs * 0.6); ctx.closePath(); ctx.fill();
      });
      ctx.restore();
      ctx.save();   // türkiser Rand
      schalePfad(ctx, x0, y0, m, 2);
      ctx.strokeStyle = 'rgba(110,225,250,' + (0.6 + hell * 0.35) + ')'; ctx.lineWidth = 2; ctx.shadowColor = '#22b8e8'; ctx.shadowBlur = 10 + hell * 16; ctx.stroke();
      ctx.restore();
      if (hell > 0 && !redMo) { // großer Dreh-Pfeil schwingt einmal herum
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        pfeilRund(x0 + w / 2, y0 + h * 0.55, w * 0.46, Math.max(3, w * 0.07), 'rgba(170,240,255,' + (0.85 * hell) + ')', qw * Math.PI);
        ctx.restore();
      }
      // Schild oben: Dreh-Pfeile + Zahl
      var r = Math.max(9, w * 0.16), sw = r * 3.3, sh = r * 2, sx = x0 + w / 2 - sw / 2, sy = y0 + w * 0.08;
      ctx.save();
      ctx.shadowColor = 'rgba(0,40,70,.5)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1.5;
      rundRecht(ctx, sx, sy, sw, sh, sh / 2, sh / 2);
      g = ctx.createLinearGradient(0, sy, 0, sy + sh); g.addColorStop(0, '#8eeaff'); g.addColorStop(0.5, '#1fa8d8'); g.addColorStop(1, '#0b6c9c');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#e2fbff'; ctx.lineWidth = Math.max(1.2, r * 0.13); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; rundRecht(ctx, sx + sh * 0.25, sy + sh * 0.1, sw - sh * 0.5, sh * 0.32, sh * 0.16, sh * 0.16); ctx.fill();
      pfeilRund(sx + sh * 0.6, sy + sh * 0.5, sh * 0.26, Math.max(1.6, sh * 0.1), '#ffffff', 0);
      ctx.fillStyle = '#fff'; ctx.font = '900 ' + Math.round(sh * 0.7) + 'px ' + SCHRIFT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(0,50,80,.75)'; ctx.lineWidth = Math.max(2, sh * 0.12); ctx.lineJoin = 'round';
      ctx.strokeText(String(V.wd[i]), sx + sw * 0.66, sy + sh * 0.53); ctx.fillText(String(V.wd[i]), sx + sw * 0.66, sy + sh * 0.53);
      ctx.restore();
    }
    // 14.12. nachts: Zauberspiegel – silbrig-lila schimmerndes Glas mit zwei schrägen Spiegel-Glanzstreifen, oben ein Schild
    // mit goldenem Handspiegel + Zahl und zwei kleinen Funkel-Sternchen (alles steht still). Beim Spiegeln blitzt ein
    // heller Lichtstreifen einmal quer durch die Schale.
    function handspiegel(cx, cy, z) {
      var g;
      ctx.save();
      ctx.strokeStyle = '#b8801c'; ctx.lineWidth = Math.max(1.6, z * 0.3); ctx.lineCap = 'round';   // Griff
      ctx.beginPath(); ctx.moveTo(cx + z * 0.3, cy + z * 0.5); ctx.lineTo(cx + z * 0.62, cy + z * 0.98); ctx.stroke();
      g = ctx.createLinearGradient(cx - z * 0.6, cy - z * 0.8, cx + z * 0.6, cy + z * 0.8); g.addColorStop(0, '#fff0a8'); g.addColorStop(0.5, '#f2c43a'); g.addColorStop(1, '#a8700e');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, z * 0.62, z * 0.8, -0.35, 0, 6.2832); ctx.fill();   // Rahmen
      g = ctx.createLinearGradient(cx - z * 0.45, cy - z * 0.6, cx + z * 0.45, cy + z * 0.6); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#d6e8ff'); g.addColorStop(1, '#8aa2dc');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, z * 0.45, z * 0.62, -0.35, 0, 6.2832); ctx.fill();   // Glas
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = Math.max(1, z * 0.13);
      ctx.beginPath(); ctx.moveTo(cx - z * 0.24, cy + z * 0.02); ctx.lineTo(cx + z * 0.02, cy - z * 0.4); ctx.stroke();   // Glanz
      ctx.restore();
    }
    function funkelStern(cx, cy, z, a) {
      ctx.save(); ctx.fillStyle = 'rgba(255,255,255,' + a + ')'; ctx.shadowColor = '#d8b8ff'; ctx.shadowBlur = z * 1.5;
      ctx.beginPath(); ctx.moveTo(cx, cy - z); ctx.quadraticCurveTo(cx, cy, cx + z, cy); ctx.quadraticCurveTo(cx, cy, cx, cy + z);
      ctx.quadraticCurveTo(cx, cy, cx - z, cy); ctx.quadraticCurveTo(cx, cy, cx, cy - z); ctx.fill(); ctx.restore();
    }
    // 14.12. nachts: Sonnenblume – sonniger Schimmer im Glas, goldener Rand, ein Schild mit Wassertropfen + Zahl (so oft noch
    // gießen) und links ein Tontopf, aus dem die Blume Stück für Stück wächst: Keimling, Blätter, Knospe, gelbe Spitzen.
    // Beim Aufblühen öffnet sich kurz eine große Sonnenblume. Sonst steht alles still.
    function blumeMass(i) {
      var p = L.pos[i], m = schaleMass(p.s), w = m.w, r = Math.max(10, w * 0.17), sw = r * 3.5, sh = r * 2;
      return { w: w, h: m.h, m: m, sw: sw, sh: sh, sx: p.cx - sw / 2 + r * 0.25, sy: p.yT + w * 0.14 };
    }
    function blumePunkt(t) { var b = blumeMass(t); return { x: b.sx + b.sh * 0.2, y: b.sy + b.sh * 0.5 }; }
    function sonnenblume(cx, cy, r, a) {
      var g, k;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, cy);
      for (k = 0; k < 16; k++) {
        ctx.save(); ctx.rotate(k * Math.PI / 8 + (k % 2) * 0.2);
        g = ctx.createLinearGradient(0, 0, 0, -r); g.addColorStop(0, '#f2a81a'); g.addColorStop(0.55, '#ffd23a'); g.addColorStop(1, '#fff3a0');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -r * (k % 2 ? 0.58 : 0.62), r * 0.17, r * 0.4, 0, 0, 6.2832); ctx.fill();
        ctx.restore();
      }
      g = ctx.createRadialGradient(-r * 0.1, -r * 0.1, r * 0.05, 0, 0, r * 0.42); g.addColorStop(0, '#9a5a1a'); g.addColorStop(1, '#3e1e06');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 0.4, 0, 6.2832); ctx.fill();
      ctx.fillStyle = 'rgba(255,214,120,.55)';
      for (k = 0; k < 13; k++) { var wk = k * 2.4, rk = r * 0.08 * Math.sqrt(k + 1); ctx.beginPath(); ctx.arc(Math.cos(wk) * rk, Math.sin(wk) * rk, Math.max(0.8, r * 0.028), 0, 6.2832); ctx.fill(); }
      ctx.restore();
    }
    function blumenKopf(cx, cy, r, p) { // p = 0 … 1: so viele der 12 Blütenblätter sind schon gelb
      var g, k, n = Math.round(p * 12);
      ctx.save(); ctx.translate(cx, cy);
      ctx.fillStyle = '#3a9a3a';   // zwei Blätter unten
      ctx.beginPath(); ctx.ellipse(-r * 0.62, r * 0.62, r * 0.42, r * 0.17, -0.7, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.ellipse(r * 0.62, r * 0.62, r * 0.42, r * 0.17, 0.7, 0, 6.2832); ctx.fill();
      for (k = 0; k < 12; k++) {
        ctx.save(); ctx.rotate(k * Math.PI / 6);
        if (k < n) { g = ctx.createLinearGradient(0, 0, 0, -r); g.addColorStop(0, '#f2a81a'); g.addColorStop(0.5, '#ffd23a'); g.addColorStop(1, '#fff3a0'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -r * 0.62, r * 0.19, r * 0.4, 0, 0, 6.2832); ctx.fill(); }
        else { ctx.fillStyle = 'rgba(150,200,110,.9)'; ctx.beginPath(); ctx.ellipse(0, -r * 0.5, r * 0.13, r * 0.26, 0, 0, 6.2832); ctx.fill(); }
        ctx.restore();
      }
      g = ctx.createRadialGradient(-r * 0.12, -r * 0.12, r * 0.04, 0, 0, r * 0.42); g.addColorStop(0, '#a8642a'); g.addColorStop(1, '#3e1e06');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 0.38, 0, 6.2832); ctx.fill();
      ctx.fillStyle = 'rgba(255,214,120,.6)';
      for (k = 0; k < 10; k++) { var wk = k * 2.4, rk = r * 0.09 * Math.sqrt(k + 1); ctx.beginPath(); ctx.arc(Math.cos(wk) * rk, Math.sin(wk) * rk, Math.max(0.7, r * 0.035), 0, 6.2832); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-r * 0.12, -r * 0.16, r * 0.14, r * 0.08, -0.6, 0, 6.2832); ctx.fill();
      ctx.restore();
    }
    function maleBlume(i, dx, tj) {
      var p = L.pos[i], B = blumeMass(i), m = B.m, x0 = p.x0 + dx, y0 = p.yT, w = B.w, h = B.h, g;
      var sx = B.sx + dx, sy = B.sy, sw = B.sw, sh = B.sh, bm = V.bm[i];
      var braucht = blumeBraucht(bm, G.df), wasser = blumeWasser(bm), rest = Math.max(1, braucht - wasser);
      var bp = V.pop['blu' + i], qb = 0, gp = V.pop['gw' + i], wa = 1;
      if (bp) { qb = (tj - bp) / 1100; if (qb >= 1) { delete V.pop['blu' + i]; qb = 0; } }
      if (gp) { var qg = (tj - gp) / 450; if (qg >= 1) delete V.pop['gw' + i]; else wa = 1 + 0.16 * Math.sin(qg * Math.PI); }
      ctx.save();   // sonniger Schimmer im Glas
      schalePfad(ctx, x0, y0, m, 0); ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      g = ctx.createLinearGradient(0, y0, 0, y0 + h);
      g.addColorStop(0, 'rgba(255,226,110,' + (0.24 + (qb ? 0.3 * Math.sin(qb * Math.PI) : 0)) + ')'); g.addColorStop(0.55, 'rgba(255,200,80,.05)'); g.addColorStop(1, 'rgba(140,220,90,.14)');
      ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
      ctx.restore();
      ctx.save();   // goldener Rand
      schalePfad(ctx, x0, y0, m, 2);
      ctx.strokeStyle = 'rgba(255,220,120,.72)'; ctx.lineWidth = 2; ctx.shadowColor = '#ffb81a'; ctx.shadowBlur = 10 + (qb ? 16 * Math.sin(qb * Math.PI) : 0); ctx.stroke();
      ctx.restore();
      ctx.save();   // Schild: Wassertropfen + Zahl
      ctx.shadowColor = 'rgba(90,50,0,.45)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1.5;
      rundRecht(ctx, sx, sy, sw, sh, sh / 2, sh / 2);
      g = ctx.createLinearGradient(0, sy, 0, sy + sh); g.addColorStop(0, '#fff8d0'); g.addColorStop(0.5, '#ffd34a'); g.addColorStop(1, '#d8901a');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#fffbe8'; ctx.lineWidth = Math.max(1.2, sh * 0.065); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.4)'; rundRecht(ctx, sx + sh * 0.25, sy + sh * 0.1, sw - sh * 0.5, sh * 0.32, sh * 0.16, sh * 0.16); ctx.fill();
      var tx = sx + sw * 0.56, tyy = sy + sh * 0.52, tr = sh * 0.2;   // Wassertropfen
      g = ctx.createLinearGradient(tx, tyy - tr * 1.6, tx, tyy + tr); g.addColorStop(0, '#d8f2ff'); g.addColorStop(1, '#2a8ae0');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(tx, tyy - tr * 1.7); ctx.quadraticCurveTo(tx + tr * 1.1, tyy - tr * 0.2, tx, tyy + tr); ctx.quadraticCurveTo(tx - tr * 1.1, tyy - tr * 0.2, tx, tyy - tr * 1.7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(tx - tr * 0.3, tyy - tr * 0.2, tr * 0.22, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '900 ' + Math.round(sh * 0.7) + 'px ' + SCHRIFT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(110,60,0,.8)'; ctx.lineWidth = Math.max(2, sh * 0.12); ctx.lineJoin = 'round';
      ctx.strokeText(String(rest), sx + sw * 0.78, sy + sh * 0.53); ctx.fillText(String(rest), sx + sw * 0.78, sy + sh * 0.53);
      ctx.restore();
      var kx = sx + sh * 0.2, ky = sy + sh * 0.5, kr = sh * 0.72;   // Blütenkopf links am Schild (ragt etwas heraus)
      ctx.save();
      ctx.shadowColor = 'rgba(80,40,0,.35)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1;
      if (wa !== 1) { ctx.translate(kx, ky); ctx.scale(wa, wa); ctx.translate(-kx, -ky); }
      blumenKopf(kx, ky, kr, Math.min(1, wasser / braucht));
      ctx.restore();
      if (qb && !redMo) { // Aufblühen: eine große Sonnenblume öffnet sich kurz
        var sk = qb < 0.35 ? qb / 0.35 : 1, al = qb < 0.7 ? 1 : (1 - qb) / 0.3;
        sonnenblume(kx, ky, kr * 2.1 * (0.5 + 0.5 * sk), al);
      }
    }
    // 14.12. nachts: Spieluhr – zarter Rosé-Schimmer im Glas, Schild mit kleiner Holz-Spieluhr (offener Deckel mit rotem Samt,
    // goldene Walze und Kurbel) und Zahl. Wenn sie spielt, steigen einmal ein paar Noten auf. Sonst steht alles still.
    function spieluhrBild(cx, cy, z) {
      var g;
      ctx.save();
      g = ctx.createLinearGradient(0, cy - z * 0.9, 0, cy - z * 0.2); g.addColorStop(0, '#d8344a'); g.addColorStop(1, '#7a1424');   // Deckel mit rotem Samt
      ctx.fillStyle = '#8a4a1a'; ctx.beginPath(); ctx.moveTo(cx - z * 0.72, cy - z * 0.12); ctx.lineTo(cx - z * 0.58, cy - z * 0.9); ctx.lineTo(cx + z * 0.58, cy - z * 0.9); ctx.lineTo(cx + z * 0.72, cy - z * 0.12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - z * 0.6, cy - z * 0.16); ctx.lineTo(cx - z * 0.5, cy - z * 0.8); ctx.lineTo(cx + z * 0.5, cy - z * 0.8); ctx.lineTo(cx + z * 0.6, cy - z * 0.16); ctx.closePath(); ctx.fill();
      g = ctx.createLinearGradient(0, cy - z * 0.2, 0, cy + z * 0.55); g.addColorStop(0, '#e0924a'); g.addColorStop(1, '#7a3a14');   // Kasten aus Holz
      ctx.fillStyle = g; rundRecht(ctx, cx - z * 0.78, cy - z * 0.2, z * 1.56, z * 0.75, z * 0.1, z * 0.1); ctx.fill();
      ctx.strokeStyle = '#ffd35a'; ctx.lineWidth = Math.max(1, z * 0.08); ctx.strokeRect(cx - z * 0.66, cy - z * 0.08, z * 1.32, z * 0.5);   // Goldrand
      g = ctx.createLinearGradient(0, cy - z * 0.34, 0, cy - z * 0.16); g.addColorStop(0, '#fff3b0'); g.addColorStop(1, '#c8901a');   // goldene Walze
      ctx.fillStyle = g; rundRecht(ctx, cx - z * 0.5, cy - z * 0.36, z, z * 0.18, z * 0.09, z * 0.09); ctx.fill();
      ctx.strokeStyle = '#ffd35a'; ctx.lineWidth = Math.max(1.2, z * 0.1); ctx.lineCap = 'round';   // Kurbel
      ctx.beginPath(); ctx.moveTo(cx + z * 0.78, cy + z * 0.15); ctx.lineTo(cx + z * 1.0, cy + z * 0.15); ctx.lineTo(cx + z * 1.0, cy - z * 0.12); ctx.stroke();
      ctx.fillStyle = '#fff0a8'; ctx.beginPath(); ctx.arc(cx + z * 1.0, cy - z * 0.16, z * 0.1, 0, 6.2832); ctx.fill();
      ctx.restore();
    }
    function maleSpieluhr(i, dx, tj) {
      var p = L.pos[i], m = schaleMass(p.s), x0 = p.x0 + dx, y0 = p.yT, w = m.w, h = m.h, g;
      var up = V.pop['u' + i], qu = 0;
      if (up) { qu = (tj - up) / 1100; if (qu >= 1) { delete V.pop['u' + i]; qu = 0; } }
      var hell = qu ? Math.sin(qu * Math.PI) : 0;
      ctx.save();   // zarter Rosé-Schimmer
      schalePfad(ctx, x0, y0, m, 0); ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, 'rgba(255,190,200,' + (0.2 + hell * 0.25) + ')'); g.addColorStop(0.6, 'rgba(255,170,190,.04)'); g.addColorStop(1, 'rgba(255,210,160,.12)');
      ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
      ctx.restore();
      ctx.save();   // Rand
      schalePfad(ctx, x0, y0, m, 2);
      ctx.strokeStyle = 'rgba(255,200,210,' + (0.62 + hell * 0.3) + ')'; ctx.lineWidth = 2; ctx.shadowColor = '#ff7a9a'; ctx.shadowBlur = 10 + hell * 16; ctx.stroke();
      ctx.restore();
      var r = Math.max(10, w * 0.17), sw = r * 3.5, sh = r * 2, sx = x0 + w / 2 - sw / 2 + r * 0.2, sy = y0 + w * 0.14;
      ctx.save();   // Schild
      ctx.shadowColor = 'rgba(80,20,30,.45)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1.5;
      rundRecht(ctx, sx, sy, sw, sh, sh / 2, sh / 2);
      g = ctx.createLinearGradient(0, sy, 0, sy + sh); g.addColorStop(0, '#ffe6ec'); g.addColorStop(0.5, '#f07a96'); g.addColorStop(1, '#a8304e');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#fff2f5'; ctx.lineWidth = Math.max(1.2, sh * 0.065); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; rundRecht(ctx, sx + sh * 0.25, sy + sh * 0.1, sw - sh * 0.5, sh * 0.32, sh * 0.16, sh * 0.16); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '900 ' + Math.round(sh * 0.7) + 'px ' + SCHRIFT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(90,10,30,.8)'; ctx.lineWidth = Math.max(2, sh * 0.12); ctx.lineJoin = 'round';
      ctx.strokeText(String(V.su[i]), sx + sw * 0.76, sy + sh * 0.53); ctx.fillText(String(V.su[i]), sx + sw * 0.76, sy + sh * 0.53);
      ctx.restore();
      spieluhrBild(sx + sh * 0.3, sy + sh * 0.62, sh * 0.62);
      if (qu && !redMo) { // Noten steigen einmal auf
        ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        var NOTE = ['♪', '♫', '♪'];
        for (var k = 0; k < 3; k++) {
          var qk = Math.max(0, Math.min(1, qu * 1.3 - k * 0.15));
          if (!qk) continue;
          ctx.globalAlpha = Math.max(0, 1 - qk);
          ctx.font = '900 ' + Math.round(sh * (0.8 + k * 0.15)) + 'px ' + SCHRIFT;
          ctx.fillStyle = k === 1 ? '#ffd35a' : '#ff8aa8'; ctx.strokeStyle = 'rgba(80,10,30,.6)'; ctx.lineWidth = 2;
          var nx = sx + sh * 0.3 + (k - 1) * sh * 0.8 + Math.sin(qk * 5 + k) * sh * 0.2, ny = sy - qk * sh * 2.2;
          ctx.strokeText(NOTE[k], nx, ny); ctx.fillText(NOTE[k], nx, ny);
        }
        ctx.restore();
      }
    }
    // 14.12. nachts: Schmetterling – lindgrüner Schimmer, Schild mit Puppe am Zweiglein und Zahl (so oft muss noch etwas
    // verschmelzen). Schlüpft er, flattert ein bunter Falter von Schale zu Schale und zaubert die kleinsten Münzen größer.
    function falterBild(cx, cy, z, f) {   // f = wie weit die Flügel offen sind (0,2 … 1)
      var g;
      ctx.save(); ctx.translate(cx, cy);
      ctx.lineJoin = 'round';
      for (var s = -1; s <= 1; s += 2) {
        ctx.save(); ctx.scale(s * f, 1);
        g = ctx.createRadialGradient(z * 0.25, -z * 0.35, z * 0.05, z * 0.45, -z * 0.4, z * 0.85); g.addColorStop(0, '#fff2a0'); g.addColorStop(0.45, '#ff9a3a'); g.addColorStop(1, '#c8401a');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -z * 0.1); ctx.bezierCurveTo(z * 0.2, -z * 0.98, z * 1.08, -z * 0.98, z * 0.96, -z * 0.34); ctx.bezierCurveTo(z * 0.9, -z * 0.04, z * 0.4, z * 0.02, 0, z * 0.05); ctx.fill();
        ctx.strokeStyle = 'rgba(70,25,10,.75)'; ctx.lineWidth = Math.max(0.8, z * 0.06); ctx.stroke();
        g = ctx.createRadialGradient(z * 0.3, z * 0.35, z * 0.05, z * 0.35, z * 0.38, z * 0.62); g.addColorStop(0, '#ffe2f2'); g.addColorStop(0.5, '#ff7ab0'); g.addColorStop(1, '#a02a6a');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, z * 0.02); ctx.bezierCurveTo(z * 0.5, z * 0.02, z * 0.82, z * 0.42, z * 0.56, z * 0.72); ctx.bezierCurveTo(z * 0.35, z * 0.88, z * 0.08, z * 0.6, 0, z * 0.26); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(z * 0.62, -z * 0.56, z * 0.09, 0, 6.2832); ctx.arc(z * 0.8, -z * 0.38, z * 0.06, 0, 6.2832); ctx.fill();
        ctx.restore();
      }
      g = ctx.createLinearGradient(-z * 0.1, 0, z * 0.1, 0); g.addColorStop(0, '#2a1a10'); g.addColorStop(0.5, '#7a5a3a'); g.addColorStop(1, '#2a1a10');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, z * 0.1, z * 0.09, z * 0.42, 0, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -z * 0.36, z * 0.11, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = Math.max(0.8, z * 0.05); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-z * 0.04, -z * 0.44); ctx.quadraticCurveTo(-z * 0.15, -z * 0.75, -z * 0.3, -z * 0.82); ctx.moveTo(z * 0.04, -z * 0.44); ctx.quadraticCurveTo(z * 0.15, -z * 0.75, z * 0.3, -z * 0.82); ctx.stroke();
      ctx.fillStyle = '#2a1a10'; ctx.beginPath(); ctx.arc(-z * 0.3, -z * 0.82, z * 0.05, 0, 6.2832); ctx.arc(z * 0.3, -z * 0.82, z * 0.05, 0, 6.2832); ctx.fill();
      ctx.restore();
    }
    function puppeBild(cx, cy, z, p, wa) {   // Puppe am Zweiglein – kurz vor dem Schlüpfen schimmert sie bunt
      var g;
      ctx.save(); ctx.translate(cx, cy); if (wa) ctx.rotate(wa);
      ctx.strokeStyle = '#6a4020'; ctx.lineWidth = Math.max(1, z * 0.12); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-z * 0.6, -z * 0.98); ctx.lineTo(z * 0.6, -z * 0.92); ctx.stroke();
      ctx.lineWidth = Math.max(0.8, z * 0.06); ctx.beginPath(); ctx.moveTo(0, -z * 0.95); ctx.lineTo(0, -z * 0.74); ctx.stroke();
      if (p > 0.55) leuchten(ctx, 0, 0, z * 1.5, '255,190,120', 0.35 + 0.4 * (p - 0.55));
      g = ctx.createLinearGradient(-z * 0.42, 0, z * 0.42, 0); g.addColorStop(0, '#2f7a32'); g.addColorStop(0.5, p > 0.55 ? '#ffc07a' : '#a8e276'); g.addColorStop(1, '#245e26');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -z * 0.78); ctx.bezierCurveTo(z * 0.52, -z * 0.6, z * 0.44, z * 0.42, 0, z * 0.88); ctx.bezierCurveTo(-z * 0.44, z * 0.42, -z * 0.52, -z * 0.6, 0, -z * 0.78); ctx.fill();
      ctx.strokeStyle = 'rgba(25,60,20,.5)'; ctx.lineWidth = Math.max(0.7, z * 0.06);
      for (var k = 0; k < 3; k++) { var yy = -z * 0.18 + k * z * 0.28, bb = z * (0.34 - k * 0.06); ctx.beginPath(); ctx.moveTo(-bb, yy); ctx.quadraticCurveTo(0, yy + z * 0.1, bb, yy); ctx.stroke(); }
      ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(-z * 0.15, -z * 0.42, z * 0.06, 0, 6.2832); ctx.arc(z * 0.15, -z * 0.42, z * 0.06, 0, 6.2832); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.ellipse(-z * 0.14, -z * 0.1, z * 0.07, z * 0.22, 0.1, 0, 6.2832); ctx.fill();
      ctx.restore();
    }
    function puppeMass(i) {
      var p = L.pos[i], m = schaleMass(p.s), w = m.w, r = Math.max(10, w * 0.17), sw = r * 3.5, sh = r * 2;
      return { m: m, w: w, h: m.h, sw: sw, sh: sh, sx: p.cx - sw / 2 + r * 0.2, sy: p.yT + w * 0.14 };
    }
    function puppePunkt(t) { var b = puppeMass(t); return { x: b.sx + b.sh * 0.32, y: b.sy + b.sh * 0.6 }; }
    function malePuppe(i, dx, tj) {
      var p = L.pos[i], B = puppeMass(i), m = B.m, x0 = p.x0 + dx, y0 = p.yT, w = B.w, h = B.h, g;
      var pu = V.pu[i], br = puppeBraucht(pu, G.df), st = puppeStand(pu), rest = Math.max(1, br - st);
      var pp = V.pop['pf' + i], qf = 0, wp = V.pop['pw' + i], wa = 0;
      if (pp) { qf = (tj - pp) / 900; if (qf >= 1) { delete V.pop['pf' + i]; qf = 0; } }
      if (wp) { var qw = (tj - wp) / 500; if (qw >= 1) delete V.pop['pw' + i]; else wa = 0.3 * Math.sin(qw * Math.PI * 3) * (1 - qw); }
      var hell = qf ? Math.sin(qf * Math.PI) : 0;
      ctx.save();   // lindgrüner Schimmer im Glas
      schalePfad(ctx, x0, y0, m, 0); ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, 'rgba(170,255,190,' + (0.2 + hell * 0.3) + ')'); g.addColorStop(0.6, 'rgba(150,240,200,.04)'); g.addColorStop(1, 'rgba(255,200,230,.12)');
      ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
      ctx.restore();
      ctx.save();   // Rand
      schalePfad(ctx, x0, y0, m, 2);
      ctx.strokeStyle = 'rgba(170,250,190,' + (0.62 + hell * 0.3) + ')'; ctx.lineWidth = 2; ctx.shadowColor = '#3ad07a'; ctx.shadowBlur = 10 + hell * 18; ctx.stroke();
      ctx.restore();
      var sx = B.sx + dx, sy = B.sy, sw = B.sw, sh = B.sh;
      ctx.save();   // Schild
      ctx.shadowColor = 'rgba(10,60,30,.45)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1.5;
      rundRecht(ctx, sx, sy, sw, sh, sh / 2, sh / 2);
      g = ctx.createLinearGradient(0, sy, 0, sy + sh); g.addColorStop(0, '#eafff0'); g.addColorStop(0.5, '#5ccf8c'); g.addColorStop(1, '#22804a');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#f2fff6'; ctx.lineWidth = Math.max(1.2, sh * 0.065); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; rundRecht(ctx, sx + sh * 0.25, sy + sh * 0.1, sw - sh * 0.5, sh * 0.32, sh * 0.16, sh * 0.16); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '900 ' + Math.round(sh * 0.7) + 'px ' + SCHRIFT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(10,70,35,.85)'; ctx.lineWidth = Math.max(2, sh * 0.12); ctx.lineJoin = 'round';
      ctx.strokeText(String(rest), sx + sw * 0.76, sy + sh * 0.53); ctx.fillText(String(rest), sx + sw * 0.76, sy + sh * 0.53);
      ctx.restore();
      var px = sx + sh * 0.3, py = sy + sh * 0.56;
      ctx.save(); ctx.shadowColor = 'rgba(10,50,20,.35)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1;
      puppeBild(px, py, sh * 0.82, qf ? 1 : Math.min(1, st / br), wa);
      ctx.restore();
      if (qf && !redMo) { // Schlüpfen: der Falter breitet kurz die Flügel aus
        ctx.save(); ctx.globalAlpha = qf < 0.75 ? 1 : (1 - qf) / 0.25;
        falterBild(px, py - sh * 0.4 - qf * sh * 0.6, sh * (0.55 + 0.35 * Math.min(1, qf * 3)), 0.4 + 0.6 * Math.abs(Math.sin(qf * 14)));
        ctx.restore();
      }
    }
    // 14.12. nachts: Kurbel-Schale – stahlblauer Schimmer, Bronze-Schild mit Kurbelrad und goldenen Punkten (so viele Drehs
    // sind übrig). Tippt man aufs Schild, dreht sich die Kurbel einmal herum und die unterste Münze kommt nach oben.
    function kurbelBild(cx, cy, z, a) {
      var g, k;
      ctx.save(); ctx.translate(cx, cy);
      g = ctx.createRadialGradient(-z * 0.2, -z * 0.2, z * 0.05, 0, 0, z * 0.62); g.addColorStop(0, '#f2f6ff'); g.addColorStop(1, '#5a6a8e');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, z * 0.56, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = '#26304c'; ctx.lineWidth = Math.max(1, z * 0.09); ctx.stroke();
      ctx.rotate(a - 0.7);
      ctx.strokeStyle = '#3a4668'; ctx.lineWidth = Math.max(1, z * 0.09); ctx.lineCap = 'round';
      for (k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(k * 1.5708) * z * 0.5, Math.sin(k * 1.5708) * z * 0.5); ctx.stroke(); }
      ctx.strokeStyle = '#e8b83a'; ctx.lineWidth = Math.max(1.4, z * 0.16);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(z * 0.86, 0); ctx.stroke();
      g = ctx.createRadialGradient(z * 0.8, -z * 0.08, z * 0.02, z * 0.86, 0, z * 0.24); g.addColorStop(0, '#ff9a6a'); g.addColorStop(1, '#8a2a10');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(z * 0.86, 0, z * 0.22, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#ffd35a'; ctx.beginPath(); ctx.arc(0, 0, z * 0.13, 0, 6.2832); ctx.fill();
      ctx.restore();
    }
    function kurbelMass(i) {   // etwas größer als die anderen Schilder – das hier tippt man ja selbst an
      var p = L.pos[i], m = schaleMass(p.s), w = m.w, r = Math.max(11, w * 0.2), sh = r * 2.1, sw = Math.min(w * 0.95, sh * 2.06);
      return { m: m, w: w, h: m.h, sw: sw, sh: sh, sx: p.cx - sw / 2, sy: p.yT + w * 0.12 };
    }
    function kurbelBei(x, y) {   // liegt der Finger auf einem Kurbel-Schild? (großzügig, damit es auch am Handy klappt)
      if (!L || !G) return -1;
      for (var i = 0; i < L.pos.length && i < G.r.length; i++) {
        if (!G.kl[i]) continue;
        var B = kurbelMass(i), pd = Math.max(8, B.sh * 0.35);
        if (x >= B.sx - pd && x <= B.sx + B.sw + pd && y >= B.sy - pd && y <= B.sy + B.sh + pd) return i;
      }
      return -1;
    }
    function maleKurbel(i, dx, tj) {
      var p = L.pos[i], B = kurbelMass(i), m = B.m, x0 = p.x0 + dx, y0 = p.yT, w = B.w, h = B.h, g, k;
      var n = Math.max(0, V.kl[i] - 1), kp = V.pop['kr' + i], qk = 0;
      if (kp) { qk = (tj - kp) / 600; if (qk >= 1) { delete V.pop['kr' + i]; qk = 0; } }
      var hell = qk ? Math.sin(qk * Math.PI) : 0;
      ctx.save();   // stahlblauer Schimmer im Glas
      schalePfad(ctx, x0, y0, m, 0); ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, 'rgba(160,190,255,' + (0.2 + hell * 0.25) + ')'); g.addColorStop(0.6, 'rgba(140,170,230,.04)'); g.addColorStop(1, 'rgba(255,210,140,.1)');
      ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
      ctx.restore();
      ctx.save();   // Bronze-Rand
      schalePfad(ctx, x0, y0, m, 2);
      ctx.strokeStyle = 'rgba(240,200,130,' + (0.65 + hell * 0.3) + ')'; ctx.lineWidth = 2; ctx.shadowColor = '#d08a2a'; ctx.shadowBlur = 10 + hell * 16; ctx.stroke();
      ctx.restore();
      var sx = B.sx + dx, sy = B.sy, sw = B.sw, sh = B.sh;
      ctx.save();   // Schild aus Bronze
      ctx.shadowColor = 'rgba(70,40,10,.5)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1.5;
      rundRecht(ctx, sx, sy, sw, sh, sh / 2, sh / 2);
      g = ctx.createLinearGradient(0, sy, 0, sy + sh); g.addColorStop(0, '#fff2d6'); g.addColorStop(0.5, n ? '#d8a04a' : '#a89a88'); g.addColorStop(1, n ? '#8a5a1a' : '#5e5448');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#fff6e2'; ctx.lineWidth = Math.max(1.2, sh * 0.065); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; rundRecht(ctx, sx + sh * 0.25, sy + sh * 0.1, sw - sh * 0.5, sh * 0.32, sh * 0.16, sh * 0.16); ctx.fill();
      for (k = 0; k < KURBEL; k++) {   // goldene Punkte = Drehs, die noch übrig sind
        var px = sx + sh * 0.92 + k * sh * 0.36, py = sy + sh * 0.53, pr = sh * 0.14;
        if (k < n) {
          g = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.3, pr * 0.1, px, py, pr); g.addColorStop(0, '#fff6b0'); g.addColorStop(1, '#d08a10');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, pr, 0, 6.2832); ctx.fill();
          ctx.strokeStyle = 'rgba(90,50,0,.7)'; ctx.lineWidth = Math.max(0.8, pr * 0.22); ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(40,25,10,.35)'; ctx.beginPath(); ctx.arc(px, py, pr * 0.8, 0, 6.2832); ctx.fill();
        }
      }
      ctx.restore();
      kurbelBild(sx + sh * 0.36, sy + sh * 0.5, sh * 0.7, qk ? eio(qk) * 6.2832 : 0);
    }
    // 14.12. nachts: Chamäleon – grüner Blätter-Schimmer, Schild mit Chamäleon auf einem Ästchen. Es trägt schon die Farbe der
    // Münzen, in die es als Nächstes umfärbt; die Zahl sagt, nach wie vielen „Neue Münzen“ es so weit ist. Steht sonst still.
    function hslText(c, dl) { return 'hsl(' + c[0] + ',' + c[1] + '%,' + Math.max(8, Math.min(92, c[2] + (dl || 0))) + '%)'; }
    function chamBild(cx, cy, z, c, blitz) {
      var g;
      ctx.save(); ctx.translate(cx, cy);
      ctx.strokeStyle = '#6a4020'; ctx.lineWidth = Math.max(1.2, z * 0.13); ctx.lineCap = 'round';   // Ästchen
      ctx.beginPath(); ctx.moveTo(-z * 1.0, z * 0.52); ctx.quadraticCurveTo(0, z * 0.42, z * 0.9, z * 0.5); ctx.stroke();
      ctx.strokeStyle = hslText(c, -12); ctx.lineWidth = Math.max(1.2, z * 0.15);   // Ringelschwanz
      ctx.beginPath(); ctx.moveTo(-z * 0.4, z * 0.12); ctx.quadraticCurveTo(-z * 0.82, z * 0.16, -z * 0.8, -z * 0.12); ctx.arc(-z * 0.64, -z * 0.12, z * 0.16, Math.PI, Math.PI * 2.7); ctx.stroke();
      ctx.lineWidth = Math.max(1, z * 0.11);   // Beinchen – greifen unten das Ästchen
      ctx.beginPath(); ctx.moveTo(-z * 0.18, z * 0.2); ctx.lineTo(-z * 0.26, z * 0.46); ctx.moveTo(z * 0.3, z * 0.2); ctx.lineTo(z * 0.36, z * 0.46); ctx.stroke();
      g = ctx.createLinearGradient(0, -z * 0.4, 0, z * 0.3); g.addColorStop(0, hslText(c, 18)); g.addColorStop(1, hslText(c, -10));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(0, 0, z * 0.55, z * 0.32, -0.06, 0, 6.2832); ctx.fill();   // Körper
      ctx.beginPath(); ctx.moveTo(z * 0.3, -z * 0.27); ctx.quadraticCurveTo(z * 0.98, -z * 0.34, z * 0.94, z * 0.04); ctx.quadraticCurveTo(z * 0.62, z * 0.24, z * 0.32, z * 0.16); ctx.closePath(); ctx.fill();   // Kopf
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = Math.max(0.7, z * 0.05);
      for (var k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(-z * 0.18 + k * z * 0.2, -z * 0.02, z * 0.16, -2.4, -0.7); ctx.stroke(); }   // Streifen
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(z * 0.6, -z * 0.08, z * 0.16, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = hslText(c, -22); ctx.lineWidth = Math.max(0.8, z * 0.05); ctx.stroke();
      ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.arc(z * 0.64, -z * 0.08, z * 0.07, 0, 6.2832); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(z * 0.61, -z * 0.12, z * 0.025, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = 'rgba(30,30,30,.55)'; ctx.lineWidth = Math.max(0.7, z * 0.04);   // kleines Lächeln
      ctx.beginPath(); ctx.arc(z * 0.78, z * 0.04, z * 0.1, 0.3, 1.4); ctx.stroke();
      if (blitz) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = blitz; leuchten(ctx, 0, 0, z * 1.4, '255,255,255', 0.5); }
      ctx.restore();
    }
    function chamMass(i) {
      var p = L.pos[i], m = schaleMass(p.s), w = m.w, r = Math.max(11, w * 0.2), sw = Math.min(w * 0.95, r * 3.4), sh = r * 2;
      return { m: m, w: w, h: m.h, sw: sw, sh: sh, sx: p.cx - sw / 2 + r * 0.2, sy: p.yT + w * 0.14 };
    }
    function maleCham(i, dx, tj) {
      var p = L.pos[i], B = chamMass(i), m = B.m, x0 = p.x0 + dx, y0 = p.yT, w = B.w, h = B.h, g;
      var cp = V.pop['cm' + i], qc = 0;
      if (cp) { qc = (tj - cp) / 800; if (qc >= 1) { delete V.pop['cm' + i]; qc = 0; } }
      var hell = qc ? Math.sin(qc * Math.PI) : 0, zl = G ? chamZiel(G, i) : 0;
      var c = zl ? farbe(zl, S.sorte) : [110, 55, 45];
      ctx.save();   // grüner Blätter-Schimmer
      schalePfad(ctx, x0, y0, m, 0); ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, 'rgba(150,240,140,' + (0.18 + hell * 0.3) + ')'); g.addColorStop(0.6, 'rgba(140,230,160,.04)'); g.addColorStop(1, 'rgba(200,255,160,.1)');
      ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
      ctx.restore();
      ctx.save();   // Rand
      schalePfad(ctx, x0, y0, m, 2);
      ctx.strokeStyle = 'rgba(170,240,150,' + (0.6 + hell * 0.3) + ')'; ctx.lineWidth = 2; ctx.shadowColor = '#4ac04a'; ctx.shadowBlur = 10 + hell * 16; ctx.stroke();
      ctx.restore();
      var sx = B.sx + dx, sy = B.sy, sw = B.sw, sh = B.sh;
      ctx.save();   // Schild
      ctx.shadowColor = 'rgba(20,60,10,.45)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1.5;
      rundRecht(ctx, sx, sy, sw, sh, sh / 2, sh / 2);
      g = ctx.createLinearGradient(0, sy, 0, sy + sh); g.addColorStop(0, '#f0ffe0'); g.addColorStop(0.5, '#7ac84a'); g.addColorStop(1, '#2e7a1e');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#f6fff0'; ctx.lineWidth = Math.max(1.2, sh * 0.065); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; rundRecht(ctx, sx + sh * 0.25, sy + sh * 0.1, sw - sh * 0.5, sh * 0.32, sh * 0.16, sh * 0.16); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '900 ' + Math.round(sh * 0.7) + 'px ' + SCHRIFT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(20,70,10,.85)'; ctx.lineWidth = Math.max(2, sh * 0.12); ctx.lineJoin = 'round';
      var n = String(Math.max(1, V.ch[i] - 1));
      ctx.strokeText(n, sx + sw * 0.78, sy + sh * 0.53); ctx.fillText(n, sx + sw * 0.78, sy + sh * 0.53);
      ctx.restore();
      ctx.save(); ctx.shadowColor = 'rgba(20,50,10,.35)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1;
      chamBild(sx + sh * 0.52, sy + sh * 0.44, sh * 0.68, c, qc && !redMo ? hell : 0);
      ctx.restore();
    }
    // 14.12. nachts: Glückswürfel – Schale mit zartem Lila-Schimmer, rotes Samt-Schild mit weißem Würfel. Ist er bereit,
    // leuchtet das Schild golden und zeigt „Los!“ (steht still, kein Blinken); sonst die Zahl der „Neue Münzen“ bis dahin.
    var AUGEN = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
    function wuerfelBild(cx, cy, z, augen, rot) {
      var g, k, a = z * 0.5;
      ctx.save(); ctx.translate(cx, cy); if (rot) ctx.rotate(rot);
      ctx.shadowColor = 'rgba(40,10,30,.45)'; ctx.shadowBlur = z * 0.25; ctx.shadowOffsetY = z * 0.08;
      g = ctx.createLinearGradient(-a, -a, a, a); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#f1ecf6'); g.addColorStop(1, '#c8bed8');
      ctx.fillStyle = g; rundRecht(ctx, -a, -a, z, z, z * 0.22, z * 0.22); ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = 'rgba(90,60,120,.45)'; ctx.lineWidth = Math.max(0.8, z * 0.05); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; rundRecht(ctx, -a * 0.8, -a * 0.86, z * 0.8, z * 0.22, z * 0.11, z * 0.11); ctx.fill();
      var P = AUGEN[augen] || AUGEN[5];
      for (k = 0; k < P.length; k++) {
        var px = P[k][0] * z * 0.27, py = P[k][1] * z * 0.27;
        g = ctx.createRadialGradient(px - z * 0.03, py - z * 0.03, z * 0.01, px, py, z * 0.1); g.addColorStop(0, augen === 1 ? '#ff6a6a' : '#5a4a7a'); g.addColorStop(1, augen === 1 ? '#b0101a' : '#1e1430');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, z * (augen === 1 ? 0.13 : 0.085), 0, 6.2832); ctx.fill();
      }
      ctx.restore();
    }
    function wuerfelMass(i) {
      var p = L.pos[i], m = schaleMass(p.s), w = m.w, r = Math.max(11, w * 0.2), sh = r * 2.1, sw = Math.min(w * 0.95, sh * 2.06);
      return { m: m, w: w, h: m.h, sw: sw, sh: sh, sx: p.cx - sw / 2, sy: p.yT + w * 0.12 };
    }
    function wuerfelPunkt(t) { var B = wuerfelMass(t); return { x: B.sx + B.sh * 0.45, y: B.sy + B.sh * 0.5 }; }
    function wuerfelBei(x, y) {
      if (!L || !G) return -1;
      for (var i = 0; i < L.pos.length && i < G.r.length; i++) {
        if (!G.wu[i]) continue;
        var B = wuerfelMass(i), pd = Math.max(8, B.sh * 0.35);
        if (x >= B.sx - pd && x <= B.sx + B.sw + pd && y >= B.sy - pd && y <= B.sy + B.sh + pd) return i;
      }
      return -1;
    }
    // 14.12. nachts: Zauberstab – Schale mit goldenem Glitzer-Schimmer, Schild mit dunklem Stab und goldenem Stern.
    // Lädt er noch, ist das Schild lila mit der Zahl der fehlenden Verschmelzungen; ist er bereit, wird es golden mit „Los!“.
    function stabStern(c, x, y, r) { c.beginPath(); for (var k = 0; k < 10; k++) { var a = k * 0.6283 - 1.5708, rr = k % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); }
    function stabBild(cx, cy, z, hell) {
      var x0 = cx - z * 0.4, y0 = cy + z * 0.36, x1 = cx + z * 0.18, y1 = cy - z * 0.18, sx = x1 + z * 0.1, sy = y1 - z * 0.1, g;
      ctx.save(); ctx.lineCap = 'round';
      ctx.strokeStyle = '#2a1640'; ctx.lineWidth = z * 0.17; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = z * 0.05; ctx.beginPath(); ctx.moveTo(x0 - z * 0.02, y0 - z * 0.05); ctx.lineTo(x1 - z * 0.02, y1 - z * 0.05); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = z * 0.17; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + (x1 - x0) * 0.2, y0 + (y1 - y0) * 0.2); ctx.stroke();
      leuchten(ctx, sx, sy, z * 0.75, '255,226,120', 0.35 + 0.45 * (hell || 0));
      g = ctx.createRadialGradient(sx - z * 0.08, sy - z * 0.1, z * 0.02, sx, sy, z * 0.38); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.5, '#ffd84a'); g.addColorStop(1, '#d8920a');
      stabStern(ctx, sx, sy, z * 0.36); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#a86a08'; ctx.lineWidth = Math.max(0.8, z * 0.04); ctx.lineJoin = 'round'; ctx.stroke();
      ctx.fillStyle = '#fff';   // zwei kleine Funkel-Sternchen (stehen still)
      [[sx + z * 0.38, sy + z * 0.2, z * 0.09], [sx - z * 0.32, sy - z * 0.18, z * 0.07]].forEach(function (f) { ctx.beginPath(); ctx.moveTo(f[0], f[1] - f[2]); ctx.lineTo(f[0] + f[2] * 0.3, f[1] - f[2] * 0.3); ctx.lineTo(f[0] + f[2], f[1]); ctx.lineTo(f[0] + f[2] * 0.3, f[1] + f[2] * 0.3); ctx.lineTo(f[0], f[1] + f[2]); ctx.lineTo(f[0] - f[2] * 0.3, f[1] + f[2] * 0.3); ctx.lineTo(f[0] - f[2], f[1]); ctx.lineTo(f[0] - f[2] * 0.3, f[1] - f[2] * 0.3); ctx.closePath(); ctx.fill(); });
      ctx.restore();
    }
    function stabMass(i) {
      var p = L.pos[i], m = schaleMass(p.s), w = m.w, r = Math.max(11, w * 0.2), sh = r * 2.1, sw = Math.min(w * 0.95, sh * 2.06);
      return { m: m, w: w, h: m.h, sw: sw, sh: sh, sx: p.cx - sw / 2, sy: p.yT + w * 0.12 };
    }
    function stabPunkt(t) { var B = stabMass(t); return { x: B.sx + B.sh * 0.45, y: B.sy + B.sh * 0.5 }; }
    function stabBei(x, y) {
      if (!L || !G) return -1;
      for (var i = 0; i < L.pos.length && i < G.r.length; i++) {
        if (!G.zs[i]) continue;
        var B = stabMass(i), pd = Math.max(8, B.sh * 0.35);
        if (x >= B.sx - pd && x <= B.sx + B.sw + pd && y >= B.sy - pd && y <= B.sy + B.sh + pd) return i;
      }
      return -1;
    }
    function maleStab(i, dx, tj) {
      var p = L.pos[i], B = stabMass(i), m = B.m, x0 = p.x0 + dx, y0 = p.yT, w = B.w, h = B.h, g;
      var bereit = V.zs[i] === 1, zp = V.pop['zs' + i], qz = 0;
      if (zp) { qz = (tj - zp) / 700; if (qz >= 1) { delete V.pop['zs' + i]; qz = 0; } }
      var hell = qz ? Math.sin(qz * Math.PI) : 0;
      ctx.save();   // goldener Glitzer-Schimmer im Glas
      schalePfad(ctx, x0, y0, m, 0); ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, 'rgba(255,220,140,' + (0.16 + (bereit ? 0.1 : 0) + hell * 0.3) + ')'); g.addColorStop(0.6, 'rgba(220,170,255,.05)'); g.addColorStop(1, 'rgba(255,210,150,.1)');
      ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
      ctx.restore();
      ctx.save();   // Rand
      schalePfad(ctx, x0, y0, m, 2);
      ctx.strokeStyle = bereit ? 'rgba(255,224,120,.95)' : 'rgba(210,170,255,.65)'; ctx.lineWidth = 2; ctx.shadowColor = bereit ? '#ffc21a' : '#9a5ae0'; ctx.shadowBlur = (bereit ? 14 : 8) + hell * 16; ctx.stroke();
      ctx.restore();
      var sx = B.sx + dx, sy = B.sy, sw = B.sw, sh = B.sh;
      ctx.save();   // Schild: lila Samt, bereit = Gold
      ctx.shadowColor = 'rgba(40,10,60,.5)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1.5;
      rundRecht(ctx, sx, sy, sw, sh, sh / 2, sh / 2);
      g = ctx.createLinearGradient(0, sy, 0, sy + sh);
      if (bereit) { g.addColorStop(0, '#fff8d0'); g.addColorStop(0.5, '#ffcf3a'); g.addColorStop(1, '#c8780a'); }
      else { g.addColorStop(0, '#eadcff'); g.addColorStop(0.5, '#8a52d0'); g.addColorStop(1, '#3e1a72'); }
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#fbf6ff'; ctx.lineWidth = Math.max(1.2, sh * 0.065); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; rundRecht(ctx, sx + sh * 0.25, sy + sh * 0.1, sw - sh * 0.5, sh * 0.32, sh * 0.16, sh * 0.16); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.strokeStyle = bereit ? 'rgba(110,60,0,.85)' : 'rgba(40,10,80,.85)'; ctx.lineWidth = Math.max(2, sh * 0.12);
      var txt = bereit ? 'Los!' : String(V.zs[i] - 1), fs = bereit ? sh * 0.5 : sh * 0.7;
      ctx.font = '900 ' + Math.round(fs) + 'px ' + SCHRIFT;
      var tx = sx + sh * 0.92 + (sw - sh * 0.92) / 2 - sh * 0.08;
      ctx.strokeText(txt, tx, sy + sh * 0.53); ctx.fillText(txt, tx, sy + sh * 0.53);
      ctx.restore();
      stabBild(sx + sh * 0.48, sy + sh * 0.5, sh * 0.74, bereit ? 0.6 + hell * 0.4 : hell);
    }
    // 14.12. nachts: Tauschwaage – Schale mit türkisem Schimmer, Schild mit goldener Balkenwaage.
    // Lädt sie noch, ist das Schild türkis mit der Zahl der fehlenden Verschmelzungen; ist sie bereit, wird es golden mit „Los!“.
    function waageBild(cx, cy, z, hell) {
      var g = ctx.createLinearGradient(cx - z * 0.5, cy - z * 0.5, cx + z * 0.5, cy + z * 0.5);
      g.addColorStop(0, '#fff6c8'); g.addColorStop(0.45, '#f2b632'); g.addColorStop(1, '#9a5e08');
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      leuchten(ctx, cx, cy - z * 0.1, z * 0.7, '255,226,120', 0.25 + 0.45 * (hell || 0));
      var gm = ctx.createRadialGradient(cx - z * 0.15, cy - z * 0.2, z * 0.05, cx, cy, z * 0.62); gm.addColorStop(0, '#2ab8a6'); gm.addColorStop(1, '#063e38');   // dunkles Medaillon, damit die goldene Waage leuchtet
      ctx.beginPath(); ctx.arc(cx, cy + z * 0.02, z * 0.6, 0, 6.2832); ctx.fillStyle = gm; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = Math.max(1, z * 0.05); ctx.stroke();
      ctx.fillStyle = g; ctx.strokeStyle = '#7a4a06'; ctx.lineWidth = Math.max(0.8, z * 0.035);
      ctx.beginPath(); ctx.moveTo(cx - z * 0.26, cy + z * 0.46); ctx.lineTo(cx + z * 0.26, cy + z * 0.46); ctx.lineTo(cx + z * 0.1, cy + z * 0.36); ctx.lineTo(cx - z * 0.1, cy + z * 0.36); ctx.closePath(); ctx.fill(); ctx.stroke();   // Fuß
      ctx.fillRect(cx - z * 0.045, cy - z * 0.34, z * 0.09, z * 0.72); ctx.strokeRect(cx - z * 0.045, cy - z * 0.34, z * 0.09, z * 0.72);   // Säule
      rundRecht(ctx, cx - z * 0.46, cy - z * 0.34, z * 0.92, z * 0.08, z * 0.04, z * 0.04); ctx.fill(); ctx.stroke();   // Balken – gerade, im Gleichgewicht
      ctx.beginPath(); ctx.arc(cx, cy - z * 0.36, z * 0.08, 0, 6.2832); ctx.fill(); ctx.stroke();
      [-1, 1].forEach(function (s) { // Ketten und Waagschalen
        var px = cx + s * z * 0.38, py = cy + z * 0.08;
        ctx.strokeStyle = '#7a4a06'; ctx.lineWidth = Math.max(0.7, z * 0.025);
        ctx.beginPath(); ctx.moveTo(px, cy - z * 0.3); ctx.lineTo(px - z * 0.17, py); ctx.moveTo(px, cy - z * 0.3); ctx.lineTo(px + z * 0.17, py); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(px - z * 0.22, py); ctx.quadraticCurveTo(px, py + z * 0.26, px + z * 0.22, py); ctx.closePath();
        ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = Math.max(0.8, z * 0.035); ctx.stroke();
      });
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(cx - z * 0.4, cy - z * 0.33, z * 0.3, z * 0.025);
      ctx.restore();
    }
    function waageBei(x, y) {
      if (!L || !G) return -1;
      for (var i = 0; i < L.pos.length && i < G.r.length; i++) {
        if (!G.tw[i]) continue;
        var B = stabMass(i), pd = Math.max(8, B.sh * 0.35);
        if (x >= B.sx - pd && x <= B.sx + B.sw + pd && y >= B.sy - pd && y <= B.sy + B.sh + pd) return i;
      }
      return -1;
    }
    function maleWaage(i, dx, tj) {
      var p = L.pos[i], B = stabMass(i), m = B.m, x0 = p.x0 + dx, y0 = p.yT, w = B.w, h = B.h, g;
      var bereit = V.tw[i] === 1, wp = V.pop['tw' + i], qw = 0;
      if (wp) { qw = (tj - wp) / 700; if (qw >= 1) { delete V.pop['tw' + i]; qw = 0; } }
      var hell = qw ? Math.sin(qw * Math.PI) : 0;
      ctx.save();   // türkiser Schimmer im Glas
      schalePfad(ctx, x0, y0, m, 0); ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, 'rgba(120,240,225,' + (0.14 + (bereit ? 0.08 : 0) + hell * 0.3) + ')'); g.addColorStop(0.6, 'rgba(255,220,140,.05)'); g.addColorStop(1, 'rgba(120,230,220,.1)');
      ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
      ctx.restore();
      ctx.save();   // Rand
      schalePfad(ctx, x0, y0, m, 2);
      ctx.strokeStyle = bereit ? 'rgba(255,224,120,.95)' : 'rgba(120,230,215,.7)'; ctx.lineWidth = 2; ctx.shadowColor = bereit ? '#ffc21a' : '#1aa89a'; ctx.shadowBlur = (bereit ? 14 : 8) + hell * 16; ctx.stroke();
      ctx.restore();
      var sx = B.sx + dx, sy = B.sy, sw = B.sw, sh = B.sh;
      ctx.save();   // Schild: Türkis, bereit = Gold
      ctx.shadowColor = 'rgba(10,50,50,.5)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1.5;
      rundRecht(ctx, sx, sy, sw, sh, sh / 2, sh / 2);
      g = ctx.createLinearGradient(0, sy, 0, sy + sh);
      if (bereit) { g.addColorStop(0, '#fff8d0'); g.addColorStop(0.5, '#ffcf3a'); g.addColorStop(1, '#c8780a'); }
      else { g.addColorStop(0, '#d4fff6'); g.addColorStop(0.5, '#22a898'); g.addColorStop(1, '#0c5a52'); }
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#f4fffc'; ctx.lineWidth = Math.max(1.2, sh * 0.065); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; rundRecht(ctx, sx + sh * 0.25, sy + sh * 0.1, sw - sh * 0.5, sh * 0.32, sh * 0.16, sh * 0.16); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.strokeStyle = bereit ? 'rgba(110,60,0,.85)' : 'rgba(5,50,45,.85)'; ctx.lineWidth = Math.max(2, sh * 0.12);
      var txt = bereit ? 'Los!' : String(V.tw[i] - 1), fs = bereit ? sh * 0.5 : sh * 0.7;
      ctx.font = '900 ' + Math.round(fs) + 'px ' + SCHRIFT;
      var tx = sx + sh * 0.92 + (sw - sh * 0.92) / 2 - sh * 0.08;
      ctx.strokeText(txt, tx, sy + sh * 0.53); ctx.fillText(txt, tx, sy + sh * 0.53);
      ctx.restore();
      waageBild(sx + sh * 0.48, sy + sh * 0.5, sh * 0.8, bereit ? 0.6 + hell * 0.4 : hell);
    }
    // 14.12. nachts: Brieftaube – Post-Schale mit himmelblauem Schimmer, Schild mit weißer Taube und Brief.
    // Die Zahl zeigt, nach wie vielen „Neue Münzen“ sie wieder losfliegt.
    function taubeBild(cx, cy, z) {
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      var gm = ctx.createRadialGradient(cx - z * 0.15, cy - z * 0.2, z * 0.05, cx, cy, z * 0.62); gm.addColorStop(0, '#8ad2ff'); gm.addColorStop(1, '#1a5aa8');
      ctx.beginPath(); ctx.arc(cx, cy + z * 0.02, z * 0.6, 0, 6.2832); ctx.fillStyle = gm; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = Math.max(1, z * 0.05); ctx.stroke();
      ctx.fillStyle = '#fff6dc'; ctx.strokeStyle = '#b08a4a'; ctx.lineWidth = Math.max(0.7, z * 0.03);   // Brief
      rundRecht(ctx, cx - z * 0.2, cy + z * 0.12, z * 0.4, z * 0.26, z * 0.03, z * 0.03); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - z * 0.2, cy + z * 0.12); ctx.lineTo(cx, cy + z * 0.27); ctx.lineTo(cx + z * 0.2, cy + z * 0.12); ctx.stroke();
      ctx.fillStyle = '#e8402a'; ctx.beginPath(); ctx.arc(cx, cy + z * 0.25, z * 0.045, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#7a9ac0'; ctx.lineWidth = Math.max(0.7, z * 0.03);
      ctx.beginPath(); ctx.moveTo(cx - z * 0.05, cy - z * 0.05); ctx.quadraticCurveTo(cx - z * 0.35, cy - z * 0.45, cx - z * 0.52, cy - z * 0.3); ctx.quadraticCurveTo(cx - z * 0.32, cy - z * 0.1, cx - z * 0.05, cy + z * 0.02); ctx.closePath(); ctx.fill(); ctx.stroke();   // Flügel hinten
      ctx.beginPath(); ctx.moveTo(cx + z * 0.05, cy - z * 0.05); ctx.quadraticCurveTo(cx + z * 0.3, cy - z * 0.5, cx + z * 0.5, cy - z * 0.38); ctx.quadraticCurveTo(cx + z * 0.3, cy - z * 0.12, cx + z * 0.05, cy + z * 0.02); ctx.closePath(); ctx.fill(); ctx.stroke();   // Flügel vorn
      ctx.beginPath(); ctx.moveTo(cx - z * 0.2, cy + z * 0.02); ctx.lineTo(cx - z * 0.38, cy + z * 0.1); ctx.lineTo(cx - z * 0.36, cy - z * 0.04); ctx.closePath(); ctx.fill(); ctx.stroke();   // Schwanz
      ctx.beginPath(); ctx.ellipse(cx, cy, z * 0.24, z * 0.12, -0.15, 0, 6.2832); ctx.fill(); ctx.stroke();   // Körper
      ctx.beginPath(); ctx.arc(cx + z * 0.24, cy - z * 0.08, z * 0.1, 0, 6.2832); ctx.fill(); ctx.stroke();   // Kopf
      ctx.fillStyle = '#f0a030'; ctx.beginPath(); ctx.moveTo(cx + z * 0.33, cy - z * 0.1); ctx.lineTo(cx + z * 0.42, cy - z * 0.06); ctx.lineTo(cx + z * 0.33, cy - z * 0.03); ctx.closePath(); ctx.fill();   // Schnabel
      ctx.fillStyle = '#1a2a3a'; ctx.beginPath(); ctx.arc(cx + z * 0.26, cy - z * 0.1, Math.max(0.8, z * 0.025), 0, 6.2832); ctx.fill();   // Auge
      ctx.restore();
    }
    function maleTaube(i, dx, tj) {
      var p = L.pos[i], B = stabMass(i), m = B.m, x0 = p.x0 + dx, y0 = p.yT, w = B.w, h = B.h, g;
      var tp = V.pop['tb' + i], qt = 0;
      if (tp) { qt = (tj - tp) / 700; if (qt >= 1) { delete V.pop['tb' + i]; qt = 0; } }
      var hell = qt ? Math.sin(qt * Math.PI) : 0;
      ctx.save();   // himmelblauer Schimmer im Glas
      schalePfad(ctx, x0, y0, m, 0); ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, 'rgba(140,200,255,' + (0.16 + hell * 0.3) + ')'); g.addColorStop(0.6, 'rgba(255,255,255,.04)'); g.addColorStop(1, 'rgba(140,200,255,.1)');
      ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
      ctx.restore();
      ctx.save();   // Rand
      schalePfad(ctx, x0, y0, m, 2);
      ctx.strokeStyle = 'rgba(160,215,255,.8)'; ctx.lineWidth = 2; ctx.shadowColor = '#3a8ae0'; ctx.shadowBlur = 9 + hell * 16; ctx.stroke();
      ctx.restore();
      var sx = B.sx + dx, sy = B.sy, sw = B.sw, sh = B.sh;
      ctx.save();   // Schild: Himmelblau
      ctx.shadowColor = 'rgba(10,30,70,.5)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1.5;
      rundRecht(ctx, sx, sy, sw, sh, sh / 2, sh / 2);
      g = ctx.createLinearGradient(0, sy, 0, sy + sh); g.addColorStop(0, '#e6f6ff'); g.addColorStop(0.5, '#4a9ae8'); g.addColorStop(1, '#1a4a90');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#f6fbff'; ctx.lineWidth = Math.max(1.2, sh * 0.065); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; rundRecht(ctx, sx + sh * 0.25, sy + sh * 0.1, sw - sh * 0.5, sh * 0.32, sh * 0.16, sh * 0.16); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(10,30,80,.85)'; ctx.lineWidth = Math.max(2, sh * 0.12);
      var txt = String(V.tb[i]);
      ctx.font = '900 ' + Math.round(sh * 0.7) + 'px ' + SCHRIFT;
      var tx = sx + sh * 0.92 + (sw - sh * 0.92) / 2 - sh * 0.08;
      ctx.strokeText(txt, tx, sy + sh * 0.53); ctx.fillText(txt, tx, sy + sh * 0.53);
      ctx.restore();
      taubeBild(sx + sh * 0.48, sy + sh * 0.5, sh * 0.8);
    }
    // 15.12. nachts: Zaubertrank – grün-violetter Schimmer mit stillen Bläschen im Glas, Schild mit kleiner Zauberflasche.
    // Braut er noch, ist das Schild violett mit der Zahl der „Neue Münzen“ bis „Los!“; bereit = Gold.
    function trankBei(x, y) {
      if (!L || !G) return -1;
      for (var i = 0; i < L.pos.length && i < G.r.length; i++) {
        if (!G.tk[i]) continue;
        var B = stabMass(i), pd = Math.max(8, B.sh * 0.35);
        if (x >= B.sx - pd && x <= B.sx + B.sw + pd && y >= B.sy - pd && y <= B.sy + B.sh + pd) return i;
      }
      return -1;
    }
    function trankBild(cx, cy, z, hell) {
      var g, fy = cy + z * 0.14, fr = z * 0.36;
      ctx.save();
      ctx.shadowColor = '#7dffb0'; ctx.shadowBlur = z * (0.2 + hell * 0.7);
      ctx.beginPath(); ctx.arc(cx, fy, fr, 0, 6.2832);   // runder Bauch
      ctx.rect(cx - z * 0.11, cy - z * 0.42, z * 0.22, z * 0.3);   // Hals
      ctx.fillStyle = 'rgba(235,250,255,.35)'; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
      ctx.save(); ctx.beginPath(); ctx.arc(cx, fy, fr * 0.9, 0, 6.2832); ctx.clip();   // Trank
      g = ctx.createLinearGradient(0, fy - fr * 0.2, 0, fy + fr); g.addColorStop(0, '#b6ffcf'); g.addColorStop(0.45, '#3ad27a'); g.addColorStop(1, '#6a2ab8');
      ctx.fillStyle = g; ctx.fillRect(cx - fr, fy - fr * 0.18, fr * 2, fr * 1.2);
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      [[-0.35, 0.3, 0.1], [0.18, 0.5, 0.08], [0.32, 0.12, 0.06]].forEach(function (b) { ctx.beginPath(); ctx.arc(cx + b[0] * fr, fy + b[1] * fr, Math.max(0.8, b[2] * fr * 1.4), 0, 6.2832); ctx.fill(); });
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = Math.max(1, z * 0.05);
      ctx.beginPath(); ctx.arc(cx, fy, fr, -Math.PI / 2 + 0.33, -Math.PI / 2 - 0.33 + 6.2832); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - z * 0.11, cy - z * 0.42); ctx.lineTo(cx - z * 0.11, fy - fr * 0.94); ctx.moveTo(cx + z * 0.11, cy - z * 0.42); ctx.lineTo(cx + z * 0.11, fy - fr * 0.94); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(cx - fr * 0.45, fy - fr * 0.35, fr * 0.14, fr * 0.24, 0.5, 0, 6.2832); ctx.fill();   // Glanz
      g = ctx.createLinearGradient(0, cy - z * 0.56, 0, cy - z * 0.4); g.addColorStop(0, '#e0a870'); g.addColorStop(1, '#8a5428');   // Korken
      ctx.fillStyle = g; rundRecht(ctx, cx - z * 0.13, cy - z * 0.56, z * 0.26, z * 0.16, z * 0.04, z * 0.04); ctx.fill();
      ctx.restore();
    }
    function maleTrank(i, dx, tj) {
      var p = L.pos[i], B = stabMass(i), m = B.m, x0 = p.x0 + dx, y0 = p.yT, w = B.w, h = B.h, g;
      var bereit = V.tk[i] === 1, sp = V.pop['tk' + i], qs = 0;
      if (sp) { qs = (tj - sp) / 800; if (qs >= 1) { delete V.pop['tk' + i]; qs = 0; } }
      var hell = qs ? Math.sin(qs * Math.PI) : 0;
      ctx.save();   // grün-violetter Schimmer mit stillen Bläschen
      schalePfad(ctx, x0, y0, m, 0); ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, 'rgba(170,110,255,' + (0.16 + (bereit ? 0.06 : 0) + hell * 0.25) + ')'); g.addColorStop(0.5, 'rgba(90,230,150,.03)'); g.addColorStop(1, 'rgba(80,240,150,' + (0.04 + hell * 0.2) + ')');
      ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
      ctx.strokeStyle = 'rgba(210,255,230,.5)'; ctx.lineWidth = Math.max(0.8, w * 0.01);
      for (var q = 0; q < 5; q++) { ctx.beginPath(); ctx.arc(x0 + w * (0.25 + ((q * 41) % 52) / 100), y0 + h * (0.45 + ((q * 29) % 45) / 100), Math.max(1.2, w * (0.018 + (q % 3) * 0.008)), 0, 6.2832); ctx.stroke(); }
      ctx.restore();
      ctx.save();   // Rand: golden, wenn er bereit ist
      schalePfad(ctx, x0, y0, m, 2);
      ctx.strokeStyle = bereit ? 'rgba(255,220,120,.9)' : 'rgba(160,255,200,.7)'; ctx.lineWidth = 2; ctx.shadowColor = bereit ? '#ffc21a' : '#2ac878'; ctx.shadowBlur = (bereit ? 14 : 8) + hell * 18; ctx.stroke();
      ctx.restore();
      var sx = B.sx + dx, sy = B.sy, sw = B.sw, sh = B.sh;
      ctx.save();   // Schild: Violett, bereit = Gold
      ctx.shadowColor = 'rgba(30,10,50,.5)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1.5;
      rundRecht(ctx, sx, sy, sw, sh, sh / 2, sh / 2);
      g = ctx.createLinearGradient(0, sy, 0, sy + sh);
      if (bereit) { g.addColorStop(0, '#fff8d0'); g.addColorStop(0.5, '#ffcf3a'); g.addColorStop(1, '#c8780a'); }
      else { g.addColorStop(0, '#efdcff'); g.addColorStop(0.5, '#7a3ac8'); g.addColorStop(1, '#3a1470'); }
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#f6f8ff'; ctx.lineWidth = Math.max(1.2, sh * 0.065); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; rundRecht(ctx, sx + sh * 0.25, sy + sh * 0.1, sw - sh * 0.5, sh * 0.32, sh * 0.16, sh * 0.16); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.strokeStyle = bereit ? 'rgba(110,60,0,.85)' : 'rgba(40,10,70,.85)'; ctx.lineWidth = Math.max(2, sh * 0.12);
      var txt = bereit ? 'Los!' : String(V.tk[i] - 1), fs = bereit ? sh * 0.5 : sh * 0.7;
      ctx.font = '900 ' + Math.round(fs) + 'px ' + SCHRIFT;
      var tx = sx + sh * 0.92 + (sw - sh * 0.92) / 2 - sh * 0.08;
      ctx.strokeText(txt, tx, sy + sh * 0.53); ctx.fillText(txt, tx, sy + sh * 0.53);
      ctx.restore();
      trankBild(sx + sh * 0.45, sy + sh * 0.52, sh * 0.82, bereit ? 0.5 + hell * 0.5 : hell);
    }
    // 15.12. nachts: Sternschnuppe – nachtblauer Schimmer mit stillen Sternchen im Glas, Schild mit goldenem Stern und
    // dreifarbigem Schweif. Ruht sie, ist das Schild nachtblau mit der Zahl der „Neue Münzen“ bis „Los!“; bereit = Gold.
    function schnuppeBei(x, y) {
      if (!L || !G) return -1;
      for (var i = 0; i < L.pos.length && i < G.r.length; i++) {
        if (!G.sn[i]) continue;
        var B = stabMass(i), pd = Math.max(8, B.sh * 0.35);
        if (x >= B.sx - pd && x <= B.sx + B.sw + pd && y >= B.sy - pd && y <= B.sy + B.sh + pd) return i;
      }
      return -1;
    }
    function schnuppeBild(cx, cy, z, hell) {
      ctx.save(); ctx.lineCap = 'round';
      [[-0.1, '255,160,215'], [0, '255,244,180'], [0.1, '160,210,255']].forEach(function (s) {
        var ax = cx - z * 0.6 + s[0] * z, ay = cy + z * 0.5 + s[0] * z * 0.6, bx = cx - z * 0.02, by = cy + z * 0.02;
        var gs = ctx.createLinearGradient(ax, ay, bx, by); gs.addColorStop(0, 'rgba(' + s[1] + ',0)'); gs.addColorStop(0.35, 'rgba(' + s[1] + ',.55)'); gs.addColorStop(1, 'rgba(' + s[1] + ',1)');
        ctx.strokeStyle = gs; ctx.lineWidth = Math.max(1.4, z * 0.11); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      });
      var sx = cx + z * 0.1, sy = cy - z * 0.08, sr = z * 0.4;
      ctx.shadowColor = '#ffd84a'; ctx.shadowBlur = z * (0.3 + hell * 0.6);
      var gst = ctx.createRadialGradient(sx - sr * 0.25, sy - sr * 0.3, sr * 0.05, sx, sy, sr); gst.addColorStop(0, '#fffbe6'); gst.addColorStop(0.5, '#ffd84a'); gst.addColorStop(1, '#e8960e');
      stabStern(ctx, sx, sy, sr); ctx.fillStyle = gst; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
      ctx.strokeStyle = '#a8620a'; ctx.lineWidth = Math.max(0.8, z * 0.035); ctx.lineJoin = 'round'; ctx.stroke();
      ctx.fillStyle = '#5a3008';
      ctx.beginPath(); ctx.arc(sx - sr * 0.17, sy - sr * 0.02, Math.max(0.8, sr * 0.07), 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(sx + sr * 0.17, sy - sr * 0.02, Math.max(0.8, sr * 0.07), 0, 6.2832); ctx.fill();
      ctx.strokeStyle = '#5a3008'; ctx.lineWidth = Math.max(0.7, sr * 0.06); ctx.beginPath(); ctx.arc(sx, sy + sr * 0.06, sr * 0.14, 0.3, 2.84); ctx.stroke();
      ctx.fillStyle = 'rgba(255,140,120,.45)'; ctx.beginPath(); ctx.arc(sx - sr * 0.3, sy + sr * 0.1, sr * 0.07, 0, 6.2832); ctx.arc(sx + sr * 0.3, sy + sr * 0.1, sr * 0.07, 0, 6.2832); ctx.fill();
      ctx.restore();
    }
    function maleSchnuppe(i, dx, tj) {
      var p = L.pos[i], B = stabMass(i), m = B.m, x0 = p.x0 + dx, y0 = p.yT, w = B.w, h = B.h, g;
      var bereit = V.sn[i] === 1, sp = V.pop['sn' + i], qs = 0;
      if (sp) { qs = (tj - sp) / 800; if (qs >= 1) { delete V.pop['sn' + i]; qs = 0; } }
      var hell = qs ? Math.sin(qs * Math.PI) : 0;
      ctx.save();   // nachtblauer Schimmer mit stillen Sternchen
      schalePfad(ctx, x0, y0, m, 0); ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, 'rgba(120,140,255,' + (0.18 + (bereit ? 0.08 : 0) + hell * 0.3) + ')'); g.addColorStop(0.6, 'rgba(170,160,255,.04)'); g.addColorStop(1, 'rgba(255,220,150,.1)');
      ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
      ctx.fillStyle = 'rgba(255,248,210,.5)';
      for (var q = 0; q < 6; q++) { ctx.beginPath(); ctx.arc(x0 + w * (0.22 + ((q * 37) % 58) / 100), y0 + h * (0.3 + ((q * 53) % 60) / 100), Math.max(0.8, w * 0.013), 0, 6.2832); ctx.fill(); }
      ctx.restore();
      ctx.save();   // Rand: golden, wenn sie bereit ist
      schalePfad(ctx, x0, y0, m, 2);
      ctx.strokeStyle = bereit ? 'rgba(255,220,120,.9)' : 'rgba(170,180,255,.7)'; ctx.lineWidth = 2; ctx.shadowColor = bereit ? '#ffc21a' : '#5a6ae0'; ctx.shadowBlur = (bereit ? 14 : 8) + hell * 18; ctx.stroke();
      ctx.restore();
      var sx = B.sx + dx, sy = B.sy, sw = B.sw, sh = B.sh;
      ctx.save();   // Schild: Nachtblau, bereit = Gold
      ctx.shadowColor = 'rgba(10,10,50,.5)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1.5;
      rundRecht(ctx, sx, sy, sw, sh, sh / 2, sh / 2);
      g = ctx.createLinearGradient(0, sy, 0, sy + sh);
      if (bereit) { g.addColorStop(0, '#fff8d0'); g.addColorStop(0.5, '#ffcf3a'); g.addColorStop(1, '#c8780a'); }
      else { g.addColorStop(0, '#dfe4ff'); g.addColorStop(0.5, '#3a4ab8'); g.addColorStop(1, '#141a5a'); }
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#f6f8ff'; ctx.lineWidth = Math.max(1.2, sh * 0.065); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; rundRecht(ctx, sx + sh * 0.25, sy + sh * 0.1, sw - sh * 0.5, sh * 0.32, sh * 0.16, sh * 0.16); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.strokeStyle = bereit ? 'rgba(110,60,0,.85)' : 'rgba(10,10,60,.85)'; ctx.lineWidth = Math.max(2, sh * 0.12);
      var txt = bereit ? 'Los!' : String(V.sn[i] - 1), fs = bereit ? sh * 0.5 : sh * 0.7;
      ctx.font = '900 ' + Math.round(fs) + 'px ' + SCHRIFT;
      var tx = sx + sh * 0.92 + (sw - sh * 0.92) / 2 - sh * 0.08;
      ctx.strokeText(txt, tx, sy + sh * 0.53); ctx.fillText(txt, tx, sy + sh * 0.53);
      ctx.restore();
      schnuppeBild(sx + sh * 0.45, sy + sh * 0.52, sh * 0.78, bereit ? 0.5 + hell * 0.5 : hell);
    }
    function maleWuerfel(i, dx, tj) {
      var p = L.pos[i], B = wuerfelMass(i), m = B.m, x0 = p.x0 + dx, y0 = p.yT, w = B.w, h = B.h, g;
      var bereit = V.wu[i] === 1, rp = V.pop['wr' + i], qr = 0;
      if (rp) { qr = (tj - rp) / 750; if (qr >= 1) { delete V.pop['wr' + i]; qr = 0; } }
      var hell = qr ? Math.sin(qr * Math.PI) : 0;
      ctx.save();   // zarter Lila-Schimmer im Glas
      schalePfad(ctx, x0, y0, m, 0); ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, 'rgba(230,170,255,' + (0.2 + (bereit ? 0.08 : 0) + hell * 0.25) + ')'); g.addColorStop(0.6, 'rgba(200,160,255,.04)'); g.addColorStop(1, 'rgba(255,200,160,.1)');
      ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
      ctx.restore();
      ctx.save();   // Rand: golden, wenn er bereit ist
      schalePfad(ctx, x0, y0, m, 2);
      ctx.strokeStyle = bereit ? 'rgba(255,220,120,.9)' : 'rgba(220,180,255,.6)'; ctx.lineWidth = 2; ctx.shadowColor = bereit ? '#ffc21a' : '#a86ae0'; ctx.shadowBlur = (bereit ? 14 : 8) + hell * 16; ctx.stroke();
      ctx.restore();
      var sx = B.sx + dx, sy = B.sy, sw = B.sw, sh = B.sh;
      ctx.save();   // Schild: roter Samt, bereit = Gold
      ctx.shadowColor = 'rgba(60,10,30,.5)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1.5;
      rundRecht(ctx, sx, sy, sw, sh, sh / 2, sh / 2);
      g = ctx.createLinearGradient(0, sy, 0, sy + sh);
      if (bereit) { g.addColorStop(0, '#fff8d0'); g.addColorStop(0.5, '#ffcf3a'); g.addColorStop(1, '#c8780a'); }
      else { g.addColorStop(0, '#ffd8e4'); g.addColorStop(0.5, '#c83a5e'); g.addColorStop(1, '#7a1430'); }
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#fff5f8'; ctx.lineWidth = Math.max(1.2, sh * 0.065); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; rundRecht(ctx, sx + sh * 0.25, sy + sh * 0.1, sw - sh * 0.5, sh * 0.32, sh * 0.16, sh * 0.16); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.strokeStyle = bereit ? 'rgba(110,60,0,.85)' : 'rgba(80,10,30,.85)'; ctx.lineWidth = Math.max(2, sh * 0.12);
      var txt = bereit ? 'Los!' : String(V.wu[i] - 1), fs = bereit ? sh * 0.5 : sh * 0.7;
      ctx.font = '900 ' + Math.round(fs) + 'px ' + SCHRIFT;
      var tx = sx + sh * 0.92 + (sw - sh * 0.92) / 2 - sh * 0.08;
      ctx.strokeText(txt, tx, sy + sh * 0.53); ctx.fillText(txt, tx, sy + sh * 0.53);
      ctx.restore();
      var dxw = sx + sh * 0.45, dyw = sy + sh * 0.5, zw = sh * 0.7, aug = V.wa[i] || 5, rw = 0, sk = 1;
      if (qr && !redMo) { // Würfeln: er hüpft heraus, kullert und zeigt am Ende die neue Zahl
        var qe = Math.min(1, qr / 0.8);
        if (qe < 1) aug = 1 + (Math.floor(qr * 23) % 6);
        rw = (1 - qe) * 9; sk = 1 + 0.7 * Math.sin(Math.min(1, qr) * Math.PI);
        dyw -= Math.sin(qe * Math.PI) * sh * 0.9;
      }
      wuerfelBild(dxw, dyw, zw * sk, aug, rw);
    }
    // 14.12. nachts: Kristallkugel – rechnet still im Hintergrund „Neue Münzen“ einmal zur Probe durch (auf einer Kopie)
    // und zeigt das Ergebnis als durchsichtige Münzen genau dort, wo sie hinfallen würden. Nach jedem Zug neu.
    var VOR = { key: '', liste: null, t: -1, akt: null };
    function vorschau() {
      if (!G || !G.kk || !G.kk.some(Boolean) || G.won || G.auf === 'knobel') return null;
      var key = G.rs + '|' + G.gb + '|' + G.top + '|' + G.kf + '|' + JSON.stringify(G.r) + (G.boss ? '|' + G.boss.z + '|' + G.boss.hp : '');
      if (VOR.key !== key) {
        VOR.key = key; VOR.liste = [];
        try { var K = JSON.parse(JSON.stringify(G)), ev = geben(K); if (ev.length && ev[0].typ === 'geben') VOR.liste = ev[0].liste; } catch (e) { VOR.liste = []; }
      }
      return VOR.liste;
    }
    function maleKugel(i, dx, tj) {
      var p = L.pos[i], m = schaleMass(p.s), x0 = p.x0 + dx, y0 = p.yT, w = m.w, h = m.h, g;
      ctx.save();   // geheimnisvoller lila-blauer Schimmer oben im Glas
      schalePfad(ctx, x0, y0, m, 0); ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, 'rgba(170,140,255,.24)'); g.addColorStop(0.5, 'rgba(120,140,255,.05)'); g.addColorStop(1, 'rgba(160,120,255,.1)');
      ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
      ctx.restore();
      ctx.save();
      schalePfad(ctx, x0, y0, m, 2);
      ctx.strokeStyle = 'rgba(190,170,255,.7)'; ctx.lineWidth = 2; ctx.shadowColor = '#7a5aff'; ctx.shadowBlur = 12; ctx.stroke();
      ctx.restore();
      var R = Math.max(11, w * 0.21), cx = p.cx + dx, cy = y0 + w * 0.08 + R;
      ctx.save();   // runde Plakette mit Sternenhimmel und Goldrand
      ctx.shadowColor = 'rgba(20,10,60,.55)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
      g = ctx.createRadialGradient(cx, cy - R * 0.3, R * 0.1, cx, cy, R); g.addColorStop(0, '#4a3aa0'); g.addColorStop(1, '#140c3a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      g = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.5, '#e8b03a'); g.addColorStop(1, '#8a5a0e');
      ctx.strokeStyle = g; ctx.lineWidth = Math.max(1.6, R * 0.12); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      [[-0.55, -0.4, 0.06], [0.58, -0.28, 0.05], [0.42, 0.5, 0.04], [-0.5, 0.42, 0.045]].forEach(function (s) { ctx.beginPath(); ctx.arc(cx + s[0] * R, cy + s[1] * R, Math.max(0.8, s[2] * R), 0, 6.2832); ctx.fill(); });
      g = ctx.createLinearGradient(cx - R * 0.4, 0, cx + R * 0.4, 0); g.addColorStop(0, '#fff0a0'); g.addColorStop(0.5, '#e0a030'); g.addColorStop(1, '#8a5a10');   // goldener Fuß
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - R * 0.26, cy + R * 0.34); ctx.lineTo(cx + R * 0.26, cy + R * 0.34); ctx.lineTo(cx + R * 0.42, cy + R * 0.66); ctx.lineTo(cx - R * 0.42, cy + R * 0.66); ctx.closePath(); ctx.fill();
      var kr = R * 0.5, ky = cy - R * 0.08;   // die Kugel
      ctx.shadowColor = '#b89aff'; ctx.shadowBlur = R * 0.6;
      g = ctx.createRadialGradient(cx - kr * 0.35, ky - kr * 0.4, kr * 0.05, cx, ky, kr); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, '#d8ccff'); g.addColorStop(0.75, '#7a5ae0'); g.addColorStop(1, '#3a2290');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, ky, kr, 0, 6.2832); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = Math.max(1, kr * 0.1); ctx.lineCap = 'round';   // Nebel-Wirbel in der Kugel
      ctx.beginPath(); ctx.arc(cx + kr * 0.08, ky + kr * 0.1, kr * 0.5, 0.3, 2.6); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.ellipse(cx - kr * 0.38, ky - kr * 0.42, kr * 0.2, kr * 0.12, -0.7, 0, 6.2832); ctx.fill();
      ctx.restore();
    }
    function maleSpiegel(i, dx, tj) {
      var p = L.pos[i], m = schaleMass(p.s), x0 = p.x0 + dx, y0 = p.yT, w = m.w, h = m.h, g;
      var sp = V.pop['s' + i], hell = 0, qs = 0;
      if (sp) { qs = (tj - sp) / 750; if (qs >= 1) { delete V.pop['s' + i]; qs = 0; } else hell = Math.sin(Math.min(1, qs) * Math.PI); }
      ctx.save();   // silbrig-lila Schimmer im Glas + Spiegel-Glanzstreifen
      schalePfad(ctx, x0, y0, m, 0); ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      g = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h);
      g.addColorStop(0, 'rgba(225,205,255,.20)'); g.addColorStop(0.5, 'rgba(170,150,255,.05)'); g.addColorStop(1, 'rgba(255,215,250,.18)');
      ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
      function streifen(pos, br, a) {
        ctx.save(); ctx.translate(x0 + w * pos, y0 + h * 0.5); ctx.rotate(-0.45);
        g = ctx.createLinearGradient(-br / 2, 0, br / 2, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,' + a + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(-br / 2, -h, br, h * 2); ctx.restore();
      }
      streifen(0.28, w * 0.16, 0.16); streifen(0.46, w * 0.06, 0.2);
      if (hell > 0 && !redMo) streifen(-0.3 + qs * 1.6, w * 0.4, 0.55 * hell);
      ctx.restore();
      ctx.save();   // lila Rand
      schalePfad(ctx, x0, y0, m, 2);
      ctx.strokeStyle = 'rgba(220,195,255,' + (0.62 + hell * 0.35) + ')'; ctx.lineWidth = 2; ctx.shadowColor = '#9a62ff'; ctx.shadowBlur = 10 + hell * 18; ctx.stroke();
      ctx.restore();
      // Schild oben: Handspiegel + Zahl
      var r = Math.max(9, w * 0.16), sw = r * 3.3, sh = r * 2, sx = x0 + w / 2 - sw / 2, sy = y0 + w * 0.08;
      ctx.save();
      ctx.shadowColor = 'rgba(40,10,80,.5)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1.5;
      rundRecht(ctx, sx, sy, sw, sh, sh / 2, sh / 2);
      g = ctx.createLinearGradient(0, sy, 0, sy + sh); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#d6cbf2'); g.addColorStop(1, '#8a64d2');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#f6efff'; ctx.lineWidth = Math.max(1.2, r * 0.13); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; rundRecht(ctx, sx + sh * 0.25, sy + sh * 0.1, sw - sh * 0.5, sh * 0.32, sh * 0.16, sh * 0.16); ctx.fill();
      handspiegel(sx + sh * 0.6, sy + sh * 0.46, sh * 0.38);
      ctx.fillStyle = '#fff'; ctx.font = '900 ' + Math.round(sh * 0.7) + 'px ' + SCHRIFT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(50,10,90,.75)'; ctx.lineWidth = Math.max(2, sh * 0.12); ctx.lineJoin = 'round';
      ctx.strokeText(String(V.sg[i]), sx + sw * 0.68, sy + sh * 0.53); ctx.fillText(String(V.sg[i]), sx + sw * 0.68, sy + sh * 0.53);
      ctx.restore();
      funkelStern(sx - sh * 0.18, sy + sh * 0.2, sh * 0.2, 0.85 + hell * 0.15);   // zwei kleine Sternchen am Schild
      funkelStern(sx + sw + sh * 0.14, sy + sh * 0.78, sh * 0.15, 0.75 + hell * 0.25);
    }
    function maleOfen(i, dx, tj) {
      var p = L.pos[i], m = schaleMass(p.s), x0 = p.x0 + dx, y0 = p.yT, w = m.w, h = m.h, g, k;
      var op = V.pop['o' + i], hell = 0;
      if (op) { var qo = (tj - op) / 700; if (qo >= 1) delete V.pop['o' + i]; else hell = Math.sin(Math.min(1, qo) * Math.PI); }
      var yb = y0 + h - w * 0.07;   // Boden der Schale
      ctx.save();
      schalePfad(ctx, x0, y0, m, 0); ctx.clip();
      ctx.globalCompositeOperation = 'lighter';   // warmer Schein von unten über die Münzen
      g = ctx.createRadialGradient(x0 + w / 2, yb, 1, x0 + w / 2, yb, w * (0.95 + hell * 0.6));
      g.addColorStop(0, 'rgba(255,150,50,' + (0.55 + hell * 0.4) + ')'); g.addColorStop(0.5, 'rgba(255,90,20,' + (0.22 + hell * 0.3) + ')'); g.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
      ctx.restore();
      // Flammen am Fuß der Schale (zwischen den Kohlen), davor die Glut-Kohlen auf dem Brett
      var yf = y0 + h + w * 0.03;
      ctx.save();
      [[0.14, 0.26], [0.36, 0.34], [0.64, 0.3], [0.86, 0.24]].forEach(function (f) { flamme(x0 + w * f[0], yf, w * f[1] * (1 + hell * 0.45), w * 0.2); });
      for (k = 0; k < 6; k++) { // Glut-Kohlen
        var kx = x0 + w * (0.06 + k * 0.176), ky = yf + (k % 2) * w * 0.02, kr = w * 0.09;
        g = ctx.createRadialGradient(kx - kr * 0.3, ky - kr * 0.35, 1, kx, ky, kr);
        g.addColorStop(0, '#ffe08a'); g.addColorStop(0.4, '#f0641e'); g.addColorStop(1, '#4a1206');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(kx, ky, kr, kr * 0.6, 0, 0, 6.2832); ctx.fill();
      }
      ctx.restore();
      ctx.save();   // glühender Rand
      schalePfad(ctx, x0, y0, m, 2);
      ctx.strokeStyle = 'rgba(255,150,70,' + (0.55 + hell * 0.4) + ')'; ctx.lineWidth = 2; ctx.shadowColor = '#ff6a1a'; ctx.shadowBlur = 10 + hell * 14; ctx.stroke();
      ctx.restore();
      // Ofen-Schild oben: kleine Flamme + Zahl
      var r = Math.max(9, w * 0.16), sw = r * 3.3, sh = r * 2, sx = x0 + w / 2 - sw / 2, sy = y0 + w * 0.08;
      ctx.save();
      ctx.shadowColor = 'rgba(80,20,0,.5)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1.5;
      rundRecht(ctx, sx, sy, sw, sh, sh / 2, sh / 2);
      g = ctx.createLinearGradient(0, sy, 0, sy + sh); g.addColorStop(0, '#ffb45a'); g.addColorStop(0.5, '#f0641e'); g.addColorStop(1, '#b8340e');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = Math.max(1.2, r * 0.13); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; rundRecht(ctx, sx + sh * 0.25, sy + sh * 0.1, sw - sh * 0.5, sh * 0.32, sh * 0.16, sh * 0.16); ctx.fill();
      ctx.save(); ctx.translate(0, 0); flamme(sx + sh * 0.62, sy + sh * 0.82, sh * 0.66, sh * 0.5); ctx.restore();
      ctx.fillStyle = '#fff'; ctx.font = '900 ' + Math.round(sh * 0.7) + 'px ' + SCHRIFT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(110,30,0,.75)'; ctx.lineWidth = Math.max(2, sh * 0.12); ctx.lineJoin = 'round';
      ctx.strokeText(String(V.bo[i]), sx + sw * 0.64, sy + sh * 0.53); ctx.fillText(String(V.bo[i]), sx + sw * 0.64, sy + sh * 0.53);
      ctx.restore();
    }
    // 14.12. nachts: Magnet-Schale – roter Hufeisen-Magnet mit Silber-Spitzen hängt oben über der Schale, feine blaue
    // Feldlinien darunter (stehen still). Wenn er zieht, schwingt er kurz.

    // 14.12. nachts: Küken (sitzt im Nest unten in der Schale, bis die Schale leer ist) – rund, flauschig, Flügel unten
    function kuekenMalen(cx, cy, z, flap, nest) {
      var g;
      ctx.save();
      if (nest) { // Strohnest
        g = ctx.createLinearGradient(0, cy + z * 0.2, 0, cy + z * 1.05); g.addColorStop(0, '#d8a058'); g.addColorStop(1, '#7a4a18');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy + z * 0.62, z * 1.45, z * 0.48, 0, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = 'rgba(255,225,150,.75)'; ctx.lineWidth = Math.max(0.8, z * 0.07); ctx.lineCap = 'round';
        for (var k = 0; k < 7; k++) { var a = -1.2 + k * 0.4; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a + 3.3) * z * 1.3, cy + z * 0.55 + Math.sin(a) * z * 0.12); ctx.quadraticCurveTo(cx, cy + z * (0.5 + 0.12 * (k % 3)), cx + Math.cos(a) * z * 1.3, cy + z * 0.62 - Math.sin(a) * z * 0.1); ctx.stroke(); }
      } else { // Füßchen beim Hüpfen
        ctx.strokeStyle = '#f08a10'; ctx.lineWidth = Math.max(1.2, z * 0.12); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx - z * 0.3, cy + z * 0.75); ctx.lineTo(cx - z * 0.35, cy + z * 1.05); ctx.moveTo(cx + z * 0.3, cy + z * 0.75); ctx.lineTo(cx + z * 0.35, cy + z * 1.05); ctx.stroke();
      }
      g = ctx.createRadialGradient(cx - z * 0.35, cy - z * 0.35, z * 0.1, cx, cy, z * 1.1);
      g.addColorStop(0, '#fffbd0'); g.addColorStop(0.55, '#ffd83a'); g.addColorStop(1, '#e8a010');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, z, z * 0.9, 0, 0, 6.2832); ctx.fill();   // Körper
      ctx.fillStyle = '#f0b422';   // Flügel (liegen an – beim Hüpfen flattern sie ein bisschen zur Seite)
      [-1, 1].forEach(function (sd) {
        ctx.save(); ctx.translate(cx + sd * z * 0.78, cy + z * 0.05); ctx.rotate(sd * (0.35 + (flap || 0) * 0.7));
        ctx.beginPath(); ctx.ellipse(0, z * 0.12, z * 0.24, z * 0.42, 0, 0, 6.2832); ctx.fill(); ctx.restore();
      });
      var hx = cx + z * 0.05, hy = cy - z * 0.78, hr = z * 0.6;
      g = ctx.createRadialGradient(hx - hr * 0.35, hy - hr * 0.4, hr * 0.1, hx, hy, hr * 1.1);
      g.addColorStop(0, '#fffde0'); g.addColorStop(0.6, '#ffe04a'); g.addColorStop(1, '#eeb020');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 6.2832); ctx.fill();   // Kopf
      ctx.strokeStyle = '#f2b828'; ctx.lineWidth = Math.max(1, z * 0.1); ctx.lineCap = 'round';   // Federschopf
      ctx.beginPath(); ctx.moveTo(hx, hy - hr * 0.9); ctx.quadraticCurveTo(hx - hr * 0.15, hy - hr * 1.45, hx + hr * 0.2, hy - hr * 1.35);
      ctx.moveTo(hx + hr * 0.12, hy - hr * 0.9); ctx.quadraticCurveTo(hx + hr * 0.25, hy - hr * 1.3, hx + hr * 0.5, hy - hr * 1.15); ctx.stroke();
      ctx.fillStyle = 'rgba(255,130,140,.5)';   // Bäckchen
      ctx.beginPath(); ctx.ellipse(hx - hr * 0.55, hy + hr * 0.25, hr * 0.2, hr * 0.13, 0, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.ellipse(hx + hr * 0.55, hy + hr * 0.25, hr * 0.2, hr * 0.13, 0, 0, 6.2832); ctx.fill();
      [-1, 1].forEach(function (sd) { // Augen
        ctx.fillStyle = '#1a1020'; ctx.beginPath(); ctx.arc(hx + sd * hr * 0.36, hy - hr * 0.05, hr * 0.17, 0, 6.2832); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx + sd * hr * 0.36 - hr * 0.06, hy - hr * 0.12, hr * 0.06, 0, 6.2832); ctx.fill();
      });
      ctx.fillStyle = '#ff8a1a';   // Schnabel
      ctx.beginPath(); ctx.moveTo(hx - hr * 0.2, hy + hr * 0.18); ctx.lineTo(hx + hr * 0.2, hy + hr * 0.18); ctx.lineTo(hx, hy + hr * 0.46); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffb04a'; ctx.beginPath(); ctx.moveTo(hx - hr * 0.2, hy + hr * 0.18); ctx.lineTo(hx + hr * 0.2, hy + hr * 0.18); ctx.lineTo(hx, hy + hr * 0.04); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // 14.12. nachts: Glückskäfer – roter Panzer mit schwarzen Punkten, sitzt rechts oben am Glas, warmer Goldschein (steht still)
    function kaeferPunkt(t) { var p = L.pos[t], m = schaleMass(p.s), z = Math.max(9, m.w * 0.2); return { x: p.cx + m.w * 0.3, y: p.yT + m.w * 0.62, z: z }; }
    function kaeferMalen(x, y, z, fluegel, rot) {
      var g;
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
      if (fluegel) { // durchsichtige Flügel beim Fliegen
        ctx.fillStyle = 'rgba(230,245,255,.55)'; ctx.strokeStyle = 'rgba(160,190,220,.7)'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.ellipse(-z * 0.75, -z * 0.15, z * 0.75, z * 0.32, -0.5 - fluegel * 0.5, 0, 6.2832); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(z * 0.75, -z * 0.15, z * 0.75, z * 0.32, 0.5 + fluegel * 0.5, 0, 6.2832); ctx.fill(); ctx.stroke();
      }
      // Fühler + Kopf
      ctx.strokeStyle = '#1a1414'; ctx.lineWidth = Math.max(1, z * 0.07); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-z * 0.15, -z * 0.95); ctx.quadraticCurveTo(-z * 0.3, -z * 1.3, -z * 0.5, -z * 1.35);
      ctx.moveTo(z * 0.15, -z * 0.95); ctx.quadraticCurveTo(z * 0.3, -z * 1.3, z * 0.5, -z * 1.35); ctx.stroke();
      ctx.fillStyle = '#1a1414'; ctx.beginPath(); ctx.arc(-z * 0.5, -z * 1.35, z * 0.08, 0, 6.2832); ctx.arc(z * 0.5, -z * 1.35, z * 0.08, 0, 6.2832); ctx.fill();
      g = ctx.createRadialGradient(-z * 0.1, -z * 0.95, z * 0.05, 0, -z * 0.8, z * 0.45); g.addColorStop(0, '#4a4040'); g.addColorStop(1, '#0e0a0a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -z * 0.78, z * 0.42, z * 0.32, 0, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-z * 0.2, -z * 0.82, z * 0.09, 0, 6.2832); ctx.arc(z * 0.2, -z * 0.82, z * 0.09, 0, 6.2832); ctx.fill();
      // Beinchen
      ctx.strokeStyle = '#1a1414'; ctx.lineWidth = Math.max(1, z * 0.08);
      for (var b = -1; b <= 1; b++) { ctx.beginPath(); ctx.moveTo(-z * 0.7, b * z * 0.32); ctx.lineTo(-z * 1.0, b * z * 0.45 + z * 0.12); ctx.moveTo(z * 0.7, b * z * 0.32); ctx.lineTo(z * 1.0, b * z * 0.45 + z * 0.12); ctx.stroke(); }
      // Panzer
      ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1.5;
      g = ctx.createRadialGradient(-z * 0.3, -z * 0.35, z * 0.1, 0, 0, z * 0.95); g.addColorStop(0, '#ff8a7a'); g.addColorStop(0.45, '#e8282a'); g.addColorStop(1, '#8a0a10');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, z * 0.8, z * 0.88, 0, 0, 6.2832); ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#2a0606'; ctx.lineWidth = Math.max(1, z * 0.08);
      ctx.beginPath(); ctx.moveTo(0, -z * 0.62); ctx.lineTo(0, z * 0.86); ctx.stroke();
      ctx.fillStyle = '#140c0c';
      [[-0.42, -0.28, 0.17], [0.42, -0.28, 0.17], [-0.48, 0.25, 0.15], [0.48, 0.25, 0.15], [-0.2, 0.58, 0.12], [0.2, 0.58, 0.12]].forEach(function (d) {
        ctx.beginPath(); ctx.arc(d[0] * z, d[1] * z, d[2] * z, 0, 6.2832); ctx.fill();
      });
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-z * 0.32, -z * 0.42, z * 0.18, z * 0.1, -0.6, 0, 6.2832); ctx.fill();
      ctx.restore();
    }
    function maleKaefer(i, dx, sc) {
      var K = kaeferPunkt(i), x = K.x + dx, z = K.z * (sc || 1);
      ctx.save();   // weicher Goldschein dahinter – man sieht sofort: da wartet etwas
      var g = ctx.createRadialGradient(x, K.y, 0, x, K.y, z * 2.1);
      g.addColorStop(0, 'rgba(255,236,150,.85)'); g.addColorStop(0.5, 'rgba(255,210,90,.35)'); g.addColorStop(1, 'rgba(255,200,80,0)');
      ctx.fillStyle = g; ctx.fillRect(x - z * 2.2, K.y - z * 2.2, z * 4.4, z * 4.4);
      ctx.restore();
      kaeferMalen(x, K.y, z, 0, 0.25);
    }
    function maleKuekenSchale(i, dx, sc) {
      var p = L.pos[i], m = schaleMass(p.s), z = Math.max(8, m.w * 0.21) * (sc || 1);
      ctx.save();   // feiner goldgelber Schein am Rand: hier sitzt ein Küken
      schalePfad(ctx, p.x0 + dx, p.yT, m, 2);
      ctx.strokeStyle = 'rgba(255,220,90,.9)'; ctx.lineWidth = 2.5; ctx.shadowColor = '#ffd23a'; ctx.shadowBlur = 12; ctx.stroke();
      ctx.restore();
      kuekenMalen(p.cx + dx - m.w * 0.24, p.yB - m.lip * 0.9 - z * 0.75, z, 0, 1);
    }
    function maleMagnet(i, dx, tj) {
      var p = L.pos[i], m = schaleMass(p.s), w = m.w * 0.58, R = w * 0.5, r = w * 0.22, Lg = w * 0.42, g;
      var cx = p.cx + dx, cy = p.yT - Lg * 0.25, rot = -0.08;   // haengt ueber der Schale, die Spitzen ragen nur ein Stueck hinein
      var k0 = V.kip[i + '_ma'];
      if (k0 && !redMo) { var q = (tj - k0) / 650; if (q >= 1) delete V.kip[i + '_ma']; else rot += Math.sin(q * Math.PI * 3) * 0.16 * (1 - q); }
      ctx.save();   // feiner blauer Schein an der Schale
      schalePfad(ctx, p.x0 + dx, p.yT, m, 2);
      ctx.strokeStyle = 'rgba(130,200,255,.55)'; ctx.lineWidth = 2; ctx.shadowColor = '#5ab4ff'; ctx.shadowBlur = 10; ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.translate(cx, cy); ctx.rotate(rot);
      // Feldlinien unter der Öffnung
      ctx.strokeStyle = 'rgba(160,220,255,.55)'; ctx.lineWidth = Math.max(1, w * 0.035); ctx.setLineDash([w * 0.06, w * 0.06]);
      [0.75, 1.15].forEach(function (f) { ctx.beginPath(); ctx.ellipse(0, Lg, (R + r) / 2 * f, Lg * 0.45 * f, 0, 0.2, Math.PI - 0.2); ctx.stroke(); });
      ctx.setLineDash([]);
      // Hufeisen
      ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
      ctx.beginPath();
      ctx.moveTo(-R, Lg); ctx.lineTo(-R, 0); ctx.arc(0, 0, R, Math.PI, 0); ctx.lineTo(R, Lg); ctx.lineTo(r, Lg); ctx.lineTo(r, 0);
      ctx.arc(0, 0, r, 0, Math.PI, true); ctx.lineTo(-r, Lg); ctx.closePath();
      g = ctx.createLinearGradient(-R, 0, R, 0);
      g.addColorStop(0, '#ff7a7a'); g.addColorStop(0.3, '#e8303a'); g.addColorStop(0.75, '#b8141e'); g.addColorStop(1, '#7a0a12');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.save(); ctx.clip();   // Silber-Spitzen
      g = ctx.createLinearGradient(-R, 0, R, 0);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, '#c8d0dc'); g.addColorStop(0.75, '#8a94a4'); g.addColorStop(1, '#5a6474');
      ctx.fillStyle = g; ctx.fillRect(-R - 1, Lg * 0.58, R * 2 + 2, Lg * 0.5);
      ctx.fillStyle = 'rgba(40,50,70,.35)'; ctx.fillRect(-R - 1, Lg * 0.58, R * 2 + 2, Math.max(1, w * 0.025));
      ctx.restore();
      ctx.strokeStyle = 'rgba(70,10,14,.65)'; ctx.lineWidth = 1; ctx.stroke();
      // Glanz auf dem Bogen
      ctx.beginPath(); ctx.arc(0, 0, (R + r) / 2 + w * 0.04, Math.PI * 1.12, Math.PI * 1.45);
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = Math.max(1.5, w * 0.06); ctx.lineCap = 'round'; ctx.stroke();
      ctx.restore();
    }
    // 14.12. nachts: Zauberhut – schwarzer Zylinder mit lila Band und goldenem Stern, sitzt schräg oben auf der Schale
    function hutPunkt(t) { var p = L.pos[t], m = schaleMass(p.s), w = m.w * 0.76; return { x: p.cx, y: p.yT + w * 0.5, w: w }; }
    function maleHut(i, dx) {
      var H = hutPunkt(i), x = H.x + dx, y = H.y, w = H.w, g;
      ctx.save();
      ctx.translate(x, y); ctx.rotate(-0.12);
      ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      // Krempe
      g = ctx.createLinearGradient(0, w * 0.04, 0, w * 0.2);
      g.addColorStop(0, '#3a3450'); g.addColorStop(1, '#0e0c18');
      ctx.beginPath(); ctx.ellipse(0, w * 0.12, w * 0.5, w * 0.12, 0, 0, 6.2832); ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      // Zylinder
      var hw = w * 0.31, ht = w * 0.62;
      g = ctx.createLinearGradient(-hw, 0, hw, 0);
      g.addColorStop(0, '#15121f'); g.addColorStop(0.32, '#4a4466'); g.addColorStop(0.5, '#2a2538'); g.addColorStop(1, '#0c0a14');
      ctx.beginPath(); ctx.moveTo(-hw, w * 0.1); ctx.lineTo(-hw * 0.94, w * 0.1 - ht); ctx.ellipse(0, w * 0.1 - ht, hw * 0.94, w * 0.07, 0, Math.PI, 0);
      ctx.lineTo(hw, w * 0.1); ctx.ellipse(0, w * 0.1, hw, w * 0.07, 0, 0, Math.PI); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, w * 0.1 - ht, hw * 0.94, w * 0.07, 0, 0, 6.2832); ctx.fillStyle = '#3c3654'; ctx.fill();
      // lila Band
      var by = w * 0.1 - ht * 0.28, bh = ht * 0.22;
      g = ctx.createLinearGradient(0, by - bh, 0, by);
      g.addColorStop(0, '#c08cff'); g.addColorStop(1, '#6a2cc0');
      ctx.beginPath(); ctx.moveTo(-hw * 0.985, by); ctx.lineTo(-hw * 0.965, by - bh); ctx.ellipse(0, by - bh, hw * 0.965, w * 0.06, 0, Math.PI, 0, true);
      ctx.lineTo(hw * 0.985, by); ctx.ellipse(0, by, hw * 0.985, w * 0.065, 0, 0, Math.PI); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
      // goldener Stern auf dem Band
      var sz = bh * 0.95, sy = by - bh * 0.42 + w * 0.05;
      ctx.beginPath();
      for (var k = 0; k < 10; k++) { var rr = k % 2 ? sz * 0.42 : sz, an = -Math.PI / 2 + k * Math.PI / 5; ctx.lineTo(Math.cos(an) * rr, sy + Math.sin(an) * rr); }
      ctx.closePath(); g = ctx.createLinearGradient(0, sy - sz, 0, sy + sz); g.addColorStop(0, '#fff3a0'); g.addColorStop(1, '#e8a010');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#8a5a08'; ctx.lineWidth = 1; ctx.stroke();
      // Glanzkante links
      ctx.beginPath(); ctx.moveTo(-hw * 0.62, w * 0.06); ctx.lineTo(-hw * 0.6, w * 0.1 - ht * 0.92);
      ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = Math.max(1.5, w * 0.04); ctx.lineCap = 'round'; ctx.stroke();
      // drei kleine Funkel-Sterne über dem Hut (stehen still)
      ctx.fillStyle = '#fff6c0';
      [[hw * 1.25, -ht * 0.95, w * 0.07], [-hw * 1.35, -ht * 0.62, w * 0.05], [hw * 0.15, -ht * 1.3, w * 0.055]].forEach(function (f) {
        var fx = f[0], fy = f[1], fz = f[2];
        ctx.beginPath(); ctx.moveTo(fx, fy - fz); ctx.quadraticCurveTo(fx, fy, fx + fz, fy); ctx.quadraticCurveTo(fx, fy, fx, fy + fz);
        ctx.quadraticCurveTo(fx, fy, fx - fz, fy); ctx.quadraticCurveTo(fx, fy, fx, fy - fz); ctx.fill();
      });
      ctx.restore();
    }
    function blasePunkt(t) { var p = L.pos[t], m = schaleMass(p.s), r = m.w * 0.36; return { x: p.cx, y: p.yT + r * 0.3, r: r }; }
    function maleBlase(i, dx) {
      var B = blasePunkt(i), x = B.x + dx, y = B.y, r = B.r;
      ctx.save();
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.clip();
      var g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.1, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,.05)'); g.addColorStop(0.7, 'rgba(210,240,255,.16)'); g.addColorStop(0.92, 'rgba(255,200,240,.42)'); g.addColorStop(1, 'rgba(255,255,255,.75)');
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.restore();
      var grB = 0.42 * L.pos[i].s;
      muenzeFlug(RB, x, y + L.D * grB / 2, grB, 0.12);   // kleine Regenbogen-Münze, leicht schräg
      ctx.save();
      var sg = ctx.createLinearGradient(x - r, y - r, x + r, y + r);   // schillernder Rand
      sg.addColorStop(0, 'rgba(140,220,255,.9)'); sg.addColorStop(0.35, 'rgba(255,170,230,.85)'); sg.addColorStop(0.65, 'rgba(255,240,150,.85)'); sg.addColorStop(1, 'rgba(150,255,200,.85)');
      ctx.strokeStyle = sg; ctx.lineWidth = Math.max(1.5, r * 0.07);
      ctx.beginPath(); ctx.arc(x, y, r - ctx.lineWidth / 2, 0, 6.2832); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(1.5, r * 0.09); ctx.lineCap = 'round';   // Glanz
      ctx.beginPath(); ctx.arc(x, y, r * 0.72, Math.PI * 1.1, Math.PI * 1.42); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.arc(x + r * 0.42, y + r * 0.38, r * 0.07, 0, 6.2832); ctx.fill();
      ctx.restore();
    }
    function felsForm(i) { // feste, unregelmäßige Felsform je Schale
      var rnd = zufallsFolge(i * 97 + 13), a = [];
      for (var k = 0; k < 11; k++) a.push(0.86 + rnd() * 0.16);
      return a;
    }
    function felsStein(cx, cy, rx, ry, F, risse, moos) { // ein kantiger Brocken mit Licht von links oben
      var k, a, n = F.length, P = [], g;
      for (k = 0; k < n; k++) { a = Math.PI + k / n * 6.2832; P.push([cx + Math.cos(a) * rx * F[k], cy + Math.sin(a) * ry * (Math.sin(a) > 0.3 ? 0.92 : F[k])]); }
      function umriss() { ctx.beginPath(); for (var j = 0; j < n; j++) { var q = P[j], q2 = P[(j + 1) % n]; if (!j) ctx.moveTo((P[n - 1][0] + q[0]) / 2, (P[n - 1][1] + q[1]) / 2); ctx.quadraticCurveTo(q[0], q[1], (q[0] + q2[0]) / 2, (q[1] + q2[1]) / 2); } ctx.closePath(); }
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 9; ctx.shadowOffsetY = 4;
      umriss();
      g = ctx.createRadialGradient(cx - rx * 0.4, cy - ry * 0.5, ry * 0.1, cx, cy, Math.max(rx, ry) * 1.15);
      g.addColorStop(0, '#e2dccf'); g.addColorStop(0.45, '#a39a8b'); g.addColorStop(1, '#504840');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = 'rgba(40,34,28,.85)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.save(); ctx.clip();
      // Kanten: helle Fläche oben links, dunkle Fläche unten rechts
      ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.moveTo(cx - rx, cy - ry * 0.1); ctx.lineTo(cx - rx * 0.2, cy - ry); ctx.lineTo(cx + rx * 0.1, cy - ry * 0.2); ctx.lineTo(cx - rx * 0.4, cy + ry * 0.2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.moveTo(cx + rx * 0.2, cy + ry); ctx.lineTo(cx + rx, cy - ry * 0.1); ctx.lineTo(cx + rx, cy + ry); ctx.closePath(); ctx.fill();
      if (moos) { ctx.fillStyle = 'rgba(110,160,70,.5)'; ctx.beginPath(); ctx.ellipse(cx + rx * 0.25, cy - ry * 0.85, rx * 0.4, ry * 0.2, 0.15, 0, 6.2832); ctx.fill(); }
      ctx.fillStyle = 'rgba(60,50,40,.35)';   // Sprenkel
      for (k = 0; k < 7; k++) { ctx.beginPath(); ctx.arc(cx + Math.cos(k * 2.4) * rx * 0.6, cy + Math.sin(k * 1.7) * ry * 0.55, Math.max(1, rx * 0.035), 0, 6.2832); ctx.fill(); }
      ctx.strokeStyle = 'rgba(30,24,18,.8)'; ctx.lineWidth = Math.max(1.3, rx * 0.04); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (k = 0; k < risse; k++) {   // Risse: je weniger übrig, desto mehr
        var sx = cx + (k % 2 ? 1 : -1) * rx * (0.12 + k * 0.16), sy = cy - ry;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + rx * 0.14 * (k % 2 ? -1 : 1), sy + ry * 0.5); ctx.lineTo(sx - rx * 0.06, sy + ry * 0.95); ctx.lineTo(sx + rx * 0.12, sy + ry * 1.4); ctx.stroke();
      }
      ctx.restore(); ctx.restore();
    }
    function maleFels(p, i, n, dx, auf) {
      var m = schaleMass(p.s), cx = p.cx + dx, y1 = p.yB - m.lip * 0.3, F = felsForm(i);
      if (auf >= 1) return;
      // großer Brocken unten (verdeckt die Münzen darunter), ein kleinerer liegt obendrauf
      var rx = m.w * 0.52, ry = Math.min(m.w * 0.5, (y1 - p.yT) * 0.3), cy = y1 - ry;
      var rx2 = m.w * 0.32, ry2 = ry * 0.62, cx2 = cx + m.w * 0.08, cy2 = cy - ry - ry2 * 0.55;
      ctx.save();
      ctx.globalAlpha = 1 - auf * auf;
      ctx.translate(cx, cy); ctx.scale(1 + auf * 0.18, 1 + auf * 0.18); ctx.translate(-cx, -cy);
      if (n >= 2) felsStein(cx2, cy2, rx2, ry2, F.slice(0, 8), 0, false);
      felsStein(cx, cy, rx, ry, F, Math.max(0, 4 - n), true);
      var fs = Math.max(11, Math.min(21, m.w * 0.16));
      schrift2('bröckelt', cx, cy - fs * 0.45, fs, 'rgba(40,30,20,.92)');
      schrift2('noch ' + n, cx, cy + fs * 0.75, fs, 'rgba(40,30,20,.92)');
      ctx.restore();
    }
    function maleTresor(p, dx, auf) { // Stahltür mit Rad und goldenem Schlüsselloch; auf 0…1 = schwingt nach links auf
      var m = schaleMass(p.s), x0 = p.x0 + dx, yT = p.yT, hD = m.h - m.lip * 0.55, cx = p.cx + dx, g;
      if (auf >= 1) return;
      ctx.save();
      ctx.globalAlpha = 1 - Math.max(0, auf - 0.6) / 0.4;
      ctx.translate(x0, 0); ctx.scale(Math.max(0.02, 1 - auf * 0.92), 1); ctx.translate(-x0, 0);
      ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
      rundRecht(ctx, x0 + 2, yT, m.w - 4, hD, m.ro - 2, m.ru - 2);
      g = ctx.createLinearGradient(x0, 0, x0 + m.w, 0);
      g.addColorStop(0, '#4d5870'); g.addColorStop(0.18, '#c8d0de'); g.addColorStop(0.32, '#f4f7fb'); g.addColorStop(0.5, '#a8b2c4'); g.addColorStop(0.85, '#7a8498'); g.addColorStop(1, '#3a4256');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#2a3040'; ctx.lineWidth = 1.2; ctx.stroke();
      var r = Math.min(m.w * 0.36, hD * 0.27), dy = yT + hD * 0.4, k, a;
      ctx.fillStyle = 'rgba(30,36,50,.5)';   // Nieten am Rand
      for (k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x0 + m.w * (k % 2 ? 0.86 : 0.14), yT + hD * (k < 2 ? 0.1 : 0.9), Math.max(1.5, m.w * 0.025), 0, 6.2832); ctx.fill(); }
      g = ctx.createRadialGradient(cx - r * 0.3, dy - r * 0.3, r * 0.1, cx, dy, r);
      g.addColorStop(0, '#f6f8fb'); g.addColorStop(0.7, '#9aa4b6'); g.addColorStop(1, '#5a6478');
      ctx.beginPath(); ctx.arc(cx, dy, r, 0, 6.2832); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#2a3040'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, dy, r * 0.78, 0, 6.2832); ctx.strokeStyle = 'rgba(40,46,60,.45)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#5a6478';   // Riegel-Bolzen
      for (k = 0; k < 8; k++) { a = k * Math.PI / 4; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r * 0.89, dy + Math.sin(a) * r * 0.89, r * 0.06, 0, 6.2832); ctx.fill(); }
      ctx.strokeStyle = '#3a4256'; ctx.lineWidth = Math.max(1.6, r * 0.1); ctx.lineCap = 'round';   // Rad mit drei Speichen
      for (k = 0; k < 3; k++) { a = -Math.PI / 2 + k * 2.094; ctx.beginPath(); ctx.moveTo(cx, dy); ctx.lineTo(cx + Math.cos(a) * r * 0.55, dy + Math.sin(a) * r * 0.55); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(cx, dy, r * 0.55, 0, 6.2832); ctx.lineWidth = Math.max(1.2, r * 0.07); ctx.stroke();
      g = ctx.createRadialGradient(cx - r * 0.06, dy - r * 0.06, 1, cx, dy, r * 0.2); g.addColorStop(0, '#fff3b0'); g.addColorStop(1, '#c98a10');
      ctx.beginPath(); ctx.arc(cx, dy, r * 0.2, 0, 6.2832); ctx.fillStyle = g; ctx.fill();   // goldenes Schlüsselloch
      ctx.fillStyle = '#2a1a04'; ctx.beginPath(); ctx.arc(cx, dy - r * 0.04, r * 0.06, 0, 6.2832); ctx.fill(); ctx.fillRect(cx - r * 0.025, dy - r * 0.02, r * 0.05, r * 0.12);
      // darunter in zwei Zeilen: „geht auf mit“ und die Schlüssel-Münze
      var fs = Math.max(11, Math.min(20, m.w * 0.17)), c = sprM(SCHL, p.s, true), ch = Math.min(fs * 2, hD * 0.2), sc = ch / c.lh, ty = dy + r + fs * 0.95;
      ctx.font = '800 ' + fs + 'px ' + SCHRIFT;
      var wT = ctx.measureText('geht auf mit').width;
      if (wT > m.w * 0.92) { fs = fs * m.w * 0.92 / wT; ctx.font = '800 ' + fs + 'px ' + SCHRIFT; }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(3, fs * 0.24); ctx.strokeStyle = 'rgba(30,36,50,.92)'; ctx.lineJoin = 'round';
      ctx.strokeText('geht auf mit', cx, ty); ctx.fillStyle = '#fff'; ctx.fillText('geht auf mit', cx, ty);
      ctx.drawImage(c, cx - c.lw * sc / 2, ty + fs * 0.7, c.lw * sc, ch);
      ctx.restore();
    }
    // Würfe (Endgegner-Streiche, Treffer-Sterne, eingesammelte Kristalle)
    function maleWurf(w, t) {
      var q = (t - w.t0) / w.dur;
      if (q < 0 || q >= 1) return;
      var e = eio(q), x = w.x0 + (w.x1 - w.x0) * e, y = w.y0 + (w.y1 - w.y0) * e - Math.sin(q * Math.PI) * (w.bogen || 40) * U, z = (w.z || 12) * U;
      ctx.save();
      if (w.art === 'eis') schneeflocke(x, y, z * (0.8 + 0.4 * q));
      else if (w.art === 'fels') {
        ctx.translate(x, y); ctx.rotate(q * 6);
        var g = ctx.createRadialGradient(-z * 0.3, -z * 0.3, 1, 0, 0, z); g.addColorStop(0, '#d8d2c6'); g.addColorStop(1, '#5e574c');
        ctx.beginPath(); ctx.moveTo(-z, 0); ctx.lineTo(-z * 0.5, -z * 0.85); ctx.lineTo(z * 0.6, -z * 0.8); ctx.lineTo(z, 0); ctx.lineTo(z * 0.4, z * 0.85); ctx.lineTo(-z * 0.6, z * 0.75); ctx.closePath();
        ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#3a342c'; ctx.lineWidth = 1.2; ctx.stroke();
      } else if (w.art === 'tinte') {
        ctx.fillStyle = '#3a1a5a';
        ctx.beginPath(); ctx.arc(x, y, z * 0.8, 0, 6.2832); ctx.arc(x - z * 0.6, y + z * 0.3, z * 0.4, 0, 6.2832); ctx.arc(x + z * 0.5, y - z * 0.5, z * 0.35, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.arc(x - z * 0.25, y - z * 0.3, z * 0.2, 0, 6.2832); ctx.fill();
      } else if (w.art === 'kristall') maleStein(x, y, z * 0.9);
      else if (w.art === 'kaefer') kaeferMalen(x, y, z * 0.75, redMo ? 0.5 : 0.5 + 0.5 * Math.sin(q * 60), (w.x1 - w.x0) * 0.004);
      else if (w.art === 'kueken') kuekenMalen(x, y, z * 0.8, redMo ? 0.5 : 0.5 + 0.5 * Math.sin(q * 40), 0);
      else if (w.art === 'honig') { // dicker goldener Honigtropfen
        ctx.translate(x, y); ctx.rotate(Math.sin(q * 6) * 0.3);
        var gH = ctx.createRadialGradient(-z * 0.3, z * 0.1, 1, 0, z * 0.2, z); gH.addColorStop(0, '#fff0a0'); gH.addColorStop(0.5, '#f6b82c'); gH.addColorStop(1, '#c87808');
        ctx.beginPath(); ctx.moveTo(0, -z * 1.1); ctx.bezierCurveTo(z * 0.35, -z * 0.5, z * 0.85, 0, z * 0.75, z * 0.4); ctx.arc(0, z * 0.35, z * 0.75, 0.05, Math.PI - 0.05); ctx.bezierCurveTo(-z * 0.85, 0, -z * 0.35, -z * 0.5, 0, -z * 1.1); ctx.closePath();
        ctx.fillStyle = gH; ctx.fill(); ctx.strokeStyle = '#9a5a08'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(-z * 0.3, z * 0.25, z * 0.14, z * 0.25, 0.3, 0, 6.2832); ctx.fill();
      }
      else if (w.art === 'rakete') { ctx.translate(x, y); ctx.rotate(0.18 * q); maleRakete(0, 0, z, 1); }
      else if (w.art === 'herz') maleHerz(x, y, z * (0.7 + 0.3 * Math.sin(q * Math.PI)));
      else if (w.art === 'falter') falterBild(x, y, z, redMo ? 1 : 0.3 + 0.7 * Math.abs(Math.sin(q * 22)));
      else if (w.art === 'wirbel') { // kleiner Wirbelwind
        ctx.translate(x, y); ctx.rotate(q * 9); ctx.lineCap = 'round';
        for (var wi = 0; wi < 3; wi++) { ctx.strokeStyle = wi === 1 ? 'rgba(255,255,255,.95)' : 'rgba(130,200,255,.95)'; ctx.lineWidth = Math.max(1.5, z * 0.2); ctx.beginPath(); ctx.arc(0, 0, z * (1 - wi * 0.28), wi * 2.1, wi * 2.1 + 4.2); ctx.stroke(); }
      }
      else { // Treffer-Stern
        ctx.translate(x, y); ctx.rotate(q * 4);
        ctx.shadowColor = '#ffd24a'; ctx.shadowBlur = 14;
        ctx.beginPath();
        for (var k = 0; k < 10; k++) { var rr = k % 2 ? z * 0.45 : z, an = -Math.PI / 2 + k * Math.PI / 5; ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
        ctx.closePath(); ctx.fillStyle = '#ffe27a'; ctx.fill(); ctx.strokeStyle = '#b8700e'; ctx.lineWidth = 1.5; ctx.stroke();
      }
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
      maleRegale();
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
        var zielOk = V.sel != null && V.sel !== i && G.r[V.sel] && kannZiehen(G, V.sel, i) > 0;
        if (V.ps[i]) { // 14.12. Sparschwein: Münzen fallen hinten in den Schlitz
          for (j = V.fl.length - 1; j >= 0; j--) { var fs0 = V.fl[j], fps = flugPos(fs0, t); if (fps && fps.an === i) muenzeFlug(fs0.v, fps.x + dx, fps.y, fs0.s1, 0); }
          var kw = V.kip[i + '_s'], wk = 0;
          if (kw) { var qw = (t - kw) / 600; if (qw >= 1) delete V.kip[i + '_s']; else wk = 0.16 * Math.exp(-4 * qw) * Math.sin(qw * 16); }
          if (V.kb[i]) { bild(vorn, bx, bY); maleKorb(p, dx, V.pf[i] | 0, V.kb[i], wk); }   // der Korb steht vor der Schale
          else if (V.wb[i]) { bild(vorn, bx, bY); maleBrunnen(p, dx, V.wb[i], wk); }
          else { maleSchwein(p, dx, V.pf[i] | 0, wk); bild(vorn, bx, bY); }
          if (zielOk) { schalePfad(ctx, p.x0 + dx, p.yT, m, 3); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,150,200,.95)'; ctx.shadowColor = '#ff7ab0'; ctx.shadowBlur = 14; ctx.stroke(); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; }
          continue;
        }
        if (V.ts[i] && !auE) { // 14.12. Tresor: Tür zu, die Regenbogen-Münzen liegen dahinter
          bild(vorn, bx, bY); maleTresor(p, dx, 0);
          for (j = V.fl.length - 1; j >= 0; j--) { var ft = V.fl[j], fpt = flugPos(ft, t); if (fpt && fpt.an === i) muenzeFlug(ft.v, fpt.x + dx, fpt.y, ft.s1 * (1 - 0.4 * Math.max(0, (t - ft.t0) / ft.dur - 0.68) / 0.32), 0); }
          if (zielOk) { schalePfad(ctx, p.x0 + dx, p.yT, m, 3); ctx.lineWidth = 3; ctx.strokeStyle = '#ffe27a'; ctx.shadowColor = '#ffd24a'; ctx.shadowBlur = 16; ctx.stroke(); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; }
          continue;
        }
        if (V.fe[i] && !(auE && auE.fels)) { bild(vorn, bx, bY); maleFels(p, i, V.fe[i], dx, 0); continue; }   // Felsbrocken verdeckt die Münzen
        var r = V.r[i], mg = V.mg[i], pop = V.pop[i], ng = 0, lift = 0, liftP = 0, mp = 0, pp = 1;
        if (V.sel === i) { ng = gruppe(r); liftP = Math.min(1, (t - V.selT) / (redMo ? 1 : 150)); lift = L.lift * s * eo(liftP); }
        if (mg) mp = Math.max(0, Math.min(1, (t - mg.t0) / mg.dur));
        if (pop) { pp = (t - pop.t0) / 720; if (pp >= 1) { delete V.pop[i]; pop = null; } }
        if (V.nur[i] && !V.eis[i]) maleSchild(p, V.nur[i], dx);
        // Münzen, die gerade in diese Schale hinein- oder aus ihr herausgleiten, liegen hinter allen anderen
        for (j = V.fl.length - 1; j >= 0; j--) { var fa = V.fl[j], fpa = flugPos(fa, t); if (fpa && fpa.an === i) muenzeFlug(fa.v, fpa.x + dx, fpa.y, fa.s1, 0); }
        for (j = 0; j < V.fl.length; j++) { var fb = V.fl[j], fpb = flugPos(fb, t); if (fpb && fpb.ab === i) muenzeFlug(fb.v, fpb.x + dx, fpb.y, fb.s0, 0); }
        // 14.12. nachts: Kristallkugel – durchsichtige Münzen zeigen, was beim nächsten „Neue Münzen“ hier landen würde
        if (VOR.t !== t) { VOR.t = t; VOR.akt = V.fl.length || Object.keys(V.mg).length ? null : vorschau(); }
        if (VOR.akt && V.sel !== i) for (var vk = 0; vk < VOR.akt.length; vk++) {
          var ve = VOR.akt[vk];
          if (ve.t !== i) continue;
          ctx.save(); ctx.globalAlpha = 0.36; ctx.shadowColor = '#9a7aff'; ctx.shadowBlur = 12 * U;
          for (var vj = Math.min(ve.n, CAP - r.length) - 1; vj >= 0; vj--) { var PV = mpos(i, r.length + vj); muenzeK(ve.v, PV.x + dx, PV.y, s, LEAN, false, einP, 1); }
          ctx.restore();
        }
        // 14.12. nachts: Zauberspiegel – über der obersten Münze schwebt ihr durchsichtiges Spiegelbild (steht still):
        // genau diese Münze schenkt er als Nächstes
        if (V.sg[i] && V.sel !== i && !mg && r.length && r.length < CAP && r[r.length - 1] > 0 && r[r.length - 1] !== SCHL) {
          var PS = mpos(i, r.length);
          ctx.save(); ctx.globalAlpha = V.sg[i] === 1 ? 0.5 : 0.34; ctx.shadowColor = '#b48cff'; ctx.shadowBlur = 14 * U;
          muenzeK(r[r.length - 1], PS.x + dx, PS.y, s, LEAN, false, einP, 1);
          ctx.restore();
        }
        for (j = r.length - 1; j >= 0; j--) { // von hinten nach vorn: die vorderste Münze ganz zuletzt
          var P = mpos(i, j), x = P.x + dx, y = P.y, w = LEAN, sc = 1, oben = ng && j >= r.length - ng;
          if (mg) y += (mpos(i, (r.length - 1) / 2).y - y) * mp * mp * 0.85; // rücken zur Mitte zusammen
          var kp = V.kip[i + '_' + j];
          if (kp) { var qk = (t - kp) / 520; if (qk >= 1) delete V.kip[i + '_' + j]; else w += 0.3 * Math.exp(-5 * qk) * Math.cos(qk * 13); }
          if (oben) { y -= lift; ctx.shadowColor = '#ffdc5a'; ctx.shadowBlur = 16 * liftP * U; }
          var gl = V.glut && schmilzt(r[j], V.glut.lo) && (!V.glut.nur || V.glut.nur[i]); // diese Münzen schmelzen gleich ein: glühen orange und zittern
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
        if (V.fe[i]) maleFels(p, i, V.fe[i], dx, auE && auE.fels ? aufP : 0);
        if (V.ts[i] && auE) maleTresor(p, dx, aufP);
        if (V.gl[i]) maleGlueckSchale(p, dx, !!V.kr[i]);
        if (V.kr[i]) { var kp2 = V.pop['k' + i], ks = 1; if (kp2) { var qk2 = (t - kp2) / 600; if (qk2 >= 1) delete V.pop['k' + i]; else ks = 1 + 0.6 * Math.sin(Math.min(1, qk2 * 1.4) * Math.PI); } maleKristallSchale(p, dx, ks); }
        if (V.sb[i]) maleBlase(i, dx);
        if (V.zh[i]) maleHut(i, dx);
        if (V.rk[i]) maleRaketeSchale(i, dx);
        if (V.bo[i]) maleOfen(i, dx, t);
        if (V.wd[i]) maleWende(i, dx, t);
        if (V.sg[i]) maleSpiegel(i, dx, t);
        if (V.bm[i]) maleBlume(i, dx, t);
        if (V.su[i]) maleSpieluhr(i, dx, t);
        if (V.kk[i]) maleKugel(i, dx, t);
        if (V.pu[i]) malePuppe(i, dx, t);
        if (V.kl[i]) maleKurbel(i, dx, t);
        if (V.wu[i]) maleWuerfel(i, dx, t);
        if (V.ch[i]) maleCham(i, dx, t);
        if (V.zs[i]) maleStab(i, dx, t);
        if (V.tw[i]) maleWaage(i, dx, t);
        if (V.tb[i]) maleTaube(i, dx, t);
        if (V.sn[i]) maleSchnuppe(i, dx, t);
        if (V.tk[i]) maleTrank(i, dx, t);
        if (V.hz[i]) maleHerzSchale(i, dx, t);
        if (G.auf === 'sortier' && sortiertSchale(i)) maleHaken(i, dx);
        if (V.hn[i]) maleHonig(i, dx);
        if (V.ma[i]) maleMagnet(i, dx, t);
        if (V.kf === i) { var fp = V.pop['f' + i], fs = 1; if (fp) { var qf = (t - fp) / 600; if (qf >= 1) delete V.pop['f' + i]; else fs = 0.3 + 0.7 * Math.min(1, qf * 2) + 0.35 * Math.sin(Math.min(1, qf * 1.4) * Math.PI); } maleKaefer(i, dx, fs); }
        if (V.ku[i]) { var up = V.pop['u' + i], us = 1; if (up) { var qu = (t - up) / 600; if (qu >= 1) delete V.pop['u' + i]; else us = 1 + 0.5 * Math.sin(Math.min(1, qu * 1.4) * Math.PI); } maleKuekenSchale(i, dx, us); }
        var offenI = !V.eis[i] && !V.fe[i] && !V.ts[i];
        var rbZ = rbAn && r.length < CAP && offenI && !(r.length && r[r.length - 1] === SCHL);
        if (V.sel === i || (hammerAn && r.length && offenI) || rbZ) {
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
      for (i = 0; i < V.wf.length; i++) maleWurf(V.wf[i], t);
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
      if (V.ev.length || V.fl.length || V.pt.length || V.bl.length || V.wf.length || V.sh || V.ein || V.glut || hammerAn || rbAn) return true;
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
        if (AC.state === 'suspended' && !document.hidden) { var pr = AC.resume(); if (pr && pr.catch) pr.catch(function () { }); }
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
    function tonMagnet() { // Magnet: kurzes helles Sirren nach oben
      if (!bereit()) return;
      var t = AC.currentTime;
      osz('sine', 520, t, 0.28, 0.03, 1250); osz('triangle', 1040, t + 0.05, 0.22, 0.015, 2100);
    }
    function tonRakete() { // Raketen-Start: aufsteigende Töne + heller Pfiff
      if (!bereit()) return;
      var t = AC.currentTime;
      for (var i = 0; i < 8; i++) osz('triangle', 220 * Math.pow(2, i / 4), t + i * 0.05, 0.16, 0.035);
      osz('sine', 1760, t + 0.42, 0.35, 0.03);
    }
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
    // 14.12.: neue Geräusche (ohne Stimme)
    function tonTreffer() { if (!bereit()) return; var t = AC.currentTime; osz('triangle', 190, t, 0.2, 0.09, 80); osz('sine', 1500, t, 0.1, 0.03, 700); osz('sine', 2400, t + 0.03, 0.08, 0.015, 1200); }
    function tonKnirsch() { if (!bereit()) return; var t = AC.currentTime; for (var i = 0; i < 4; i++) osz('triangle', 110 + Math.random() * 120, t + i * 0.045, 0.06, 0.06, 60); }
    function tonSchwein() { if (!bereit()) return; var t = AC.currentTime; osz('sine', 330, t, 0.13, 0.06, 470); osz('sine', 300, t + 0.16, 0.14, 0.06, 430); tonRegenbogen(); }
    function tonTresor() { if (!bereit()) return; var t = AC.currentTime; osz('triangle', 95, t, 0.16, 0.1, 70); osz('sine', 1800, t + 0.02, 0.05, 0.02); osz('triangle', 140, t + 0.18, 0.12, 0.07, 90); setTimeout(tonRegenbogen, 260); }
    function tonBoss() { if (!bereit()) return; var t = AC.currentTime; for (var i = 0; i < 3; i++) osz('sine', 720 + i * 60, t + i * 0.11, 0.09, 0.04, 520 + i * 40); }
    // 14.12. nachts: Küken gerettet = zwei helle Piepser
    // 14.12. nachts: Wunschbrunnen = Platsch ins Wasser · Wunsch = glitzernder Harfen-Lauf
    function tonPlatsch() { if (!bereit()) return; var t = AC.currentTime; osz('sine', 900, t, 0.12, 0.05, 240); osz('sine', 1800, t + 0.04, 0.08, 0.02, 600); }
    function tonWunsch() { if (!bereit()) return; var t = AC.currentTime, n = [0, 4, 7, 11, 14]; for (var i = 0; i < n.length; i++) osz('sine', 1046 * Math.pow(2, n[i] / 12), t + i * 0.055, 0.28, 0.03); }
    function tonKaefer() { if (!bereit()) return; var t = AC.currentTime, n = [0, 5, 9, 12]; for (var i = 0; i < n.length; i++) osz('triangle', 1318 * Math.pow(2, n[i] / 12), t + i * 0.07, 0.18, 0.03); }
    function tonStab() { if (!bereit()) return; var t = AC.currentTime; [1047, 1319, 1568, 2093, 2637].forEach(function (f, i) { osz('triangle', f, t + i * 0.06, 0.4, 0.035); osz('sine', f * 2, t + i * 0.06 + 0.02, 0.25, 0.012); }); }
    function tonTrank() { if (!bereit()) return; var t = AC.currentTime; for (var i = 0; i < 5; i++) osz('sine', 300 + i * 90 + (i % 2) * 60, t + i * 0.07, 0.08, 0.035, 520 + i * 110); osz('triangle', 880, t + 0.38, 0.3, 0.03, 1320); }
    function tonSchnuppe() { if (!bereit()) return; var t = AC.currentTime; osz('sine', 520, t, 0.42, 0.04, 1240); for (var i = 0; i < 6; i++) osz('triangle', 1250 + i * 170, t + 0.1 + i * 0.055, 0.09, 0.016); }
    function tonTaube() { if (!bereit()) return; var t = AC.currentTime; for (var i = 0; i < 4; i++) osz('triangle', 300 + i * 45, t + i * 0.045, 0.03, 0.014); osz('sine', 560, t + 0.2, 0.2, 0.035, 470); osz('sine', 500, t + 0.42, 0.26, 0.03, 420); }
    function tonWaage() { if (!bereit()) return; var t = AC.currentTime; [[880, 0], [1175, 0.13], [1175, 0.3], [880, 0.43]].forEach(function (n) { osz('triangle', n[0], t + n[1], 0.32, 0.038); osz('sine', n[0] * 2, t + n[1] + 0.01, 0.2, 0.01); }); }
    function tonWuerfel() { if (!bereit()) return; var t = AC.currentTime; for (var i = 0; i < 7; i++) osz('square', 420 + (i % 3) * 90, t + i * 0.07, 0.03, 0.022); osz('triangle', 1318, t + 0.55, 0.35, 0.04); osz('triangle', 1760, t + 0.62, 0.4, 0.035); }
    function tonKurbel() { if (!bereit()) return; var t = AC.currentTime; for (var i = 0; i < 5; i++) osz('square', 260 + i * 35, t + i * 0.07, 0.035, 0.02); }
    function tonFalter() { if (!bereit()) return; var t = AC.currentTime, n = [0, 7, 12, 16, 19, 24]; for (var i = 0; i < n.length; i++) osz('triangle', 784 * Math.pow(2, n[i] / 12), t + i * 0.06, 0.25, 0.03); }
    function tonSpieluhr() { if (!bereit()) return; var t = AC.currentTime, n = [0, 4, 7, 12, 11, 7, 9, 12]; for (var i = 0; i < n.length; i++) osz('sine', 1046 * Math.pow(2, n[i] / 12), t + i * 0.1, 0.32, 0.026); }
    function tonPiep() { if (!bereit()) return; var t = AC.currentTime; osz('sine', 2200, t, 0.09, 0.05, 2900); osz('sine', 2400, t + 0.13, 0.11, 0.05, 3200); }
    function tonKristall() { if (!bereit()) return; var t = AC.currentTime, n = [0, 7, 12, 19]; for (var i = 0; i < n.length; i++) osz('sine', 1568 * Math.pow(2, n[i] / 12), t + i * 0.05, 0.3, 0.03); }
    // 14.12. abends: Glücksschale = kleines Glockenspiel nach oben · Seifenblase = weiches „Plopp“ mit Glitzer
    function tonGlueck() { if (!bereit()) return; var t = AC.currentTime, n = [0, 4, 7, 12, 16]; for (var i = 0; i < n.length; i++) osz('triangle', 784 * Math.pow(2, n[i] / 12), t + 0.25 + i * 0.06, 0.22, 0.035); }
    function tonBlase() { if (!bereit()) return; var t = AC.currentTime; osz('sine', 520, t, 0.09, 0.07, 1300); osz('sine', 2400, t + 0.05, 0.12, 0.02, 3000); osz('sine', 3100, t + 0.1, 0.1, 0.015); }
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
      else if (G.auf === 'knobel') {
        if (!hatZug(G) && !keinZugGesagt && !kurz) { keinZugGesagt = true; hinweis('🧩 Kein Zug mehr möglich – tippe ↩ Zurück (kostet hier nichts) oder nimm eine Extra-Schale.', 5200); }
      }
      else if (frei(G) > 0) {
        if (lern) g = '👇 Hol dir neue Münzen';
        else if (!keinZugGesagt && !kurz) { keinZugGesagt = true; hinweis('Kein Zug mehr? 👇 Hol dir neue Münzen', 4000); }
      }
      if (z) keinZugGesagt = false;
      grund = g; zeigeHint();
      var knob = G.auf === 'knobel', gsp = btnGeben.querySelector('span'), gso = knob ? '🧩 Ohne Nachschub' : 'Neue Münzen';
      if (gsp && gsp.textContent !== gso) gsp.textContent = gso;
      if (btnGeben.classList.contains('mt-aus') !== knob) btnGeben.classList.toggle('mt-aus', knob);
      var puls = !knob && !G.won && !hammerAn && !rbAn && V.sel == null && !z && frei(G) > 0;
      if (btnGeben.classList.contains('mt-puls') !== puls) btnGeben.classList.toggle('mt-puls', puls);
      var b = turboBtns[1].querySelector('.mt-badge');
      b.textContent = G.ex >= 2 ? '0' : 'noch ' + (2 - G.ex);
      turboBtns[1].classList.toggle('mt-leer', G.ex >= 2);
      turboBtns[2].classList.toggle('mt-an', hammerAn);
      turboBtns[2].classList.toggle('mt-leer', G.auf === 'knobel');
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

    function domPunkt(el) { // Mitte eines Knopfs/Bilds oben, umgerechnet ins Spielfeld (liegt meist oberhalb davon)
      var cr = cv.getBoundingClientRect(), br = el.getBoundingClientRect();
      if (!br.width || !cr.width) return { x: BW / 2, y: -30 };
      var sx = BW / cr.width;
      return { x: (br.left + br.width / 2 - cr.left) * sx, y: (br.top + br.height / 2 - cr.top) * sx };
    }
    // 14.12. nachts: Sortier-Level – was gerade zu sehen ist (die Ansicht hinkt der Rechnung beim Fliegen etwas hinterher)
    function sortiertSchale(i) { var r = V.r[i]; return !!r && !dicht(G, i) && !schwein(G, i) && !V.ku[i] && r.length >= SORT_MIN && rein(r) > 0; }
    function sortiertV() { var n = 0; for (var i = 0; i < V.r.length; i++) if (sortiertSchale(i)) n++; return n; }
    function maleHaken(i, dx) { // grüner Haken oben rechts: diese Schale zählt
      var p = L.pos[i], m = schaleMass(p.s), w = m.w, r = Math.max(8, w * 0.16), cx = p.x0 + dx + w * 0.86, cy = p.yT + r * 0.55;
      ctx.save();
      ctx.shadowColor = 'rgba(0,60,10,.45)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1.5;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.2832);
      var g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, 1, cx, cy, r); g.addColorStop(0, '#b8ffb0'); g.addColorStop(0.5, '#4cc85a'); g.addColorStop(1, '#1e8a32');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#f0fff0'; ctx.lineWidth = Math.max(1.2, r * 0.13); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - r * 0.45, cy + r * 0.02); ctx.lineTo(cx - r * 0.1, cy + r * 0.38); ctx.lineTo(cx + r * 0.5, cy - r * 0.35);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, r * 0.26); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.restore();
    }
    // 21.12.: die eigene Aufgaben-Zeile (Handy) bekommt dieselben Farben wie der Kopf (Endgegner rot, Kristalle blau …)
    var ZIEL_KL = ['mt-boss', 'mt-kris', 'mt-fleiss', 'mt-sparen', 'mt-liefern', 'mt-auftrag', 'mt-rettung', 'mt-sortier'];
    function hud() {
      hudFuellen();
      var k = 'mt-zielreihe';
      for (var i = 0; i < ZIEL_KL.length; i++) if (elHud2.classList.contains(ZIEL_KL[i])) k += ' ' + ZIEL_KL[i];
      if (elZielR.className !== k) elZielR.className = k;
    }
    function hudFuellen() {
      elLvl.textContent = 'Level ' + zahlText(G.lv);
      var W = welt(), kris = G.auf === 'kristall', boss = !!G.boss, fr, i, j;
      bossBild();
      if (elHud2.classList.contains('mt-kris') !== kris) elHud2.classList.toggle('mt-kris', kris);
      // Zeile oben: Name der Welt (im Endgegner-Level sein Name)
      var wt = boss ? '👑 ' + bossInfo(G.lv).name : W.th.sym + ' ' + 'Welt ' + zahlText(W.nr) + ' · ' + W.name;
      if (elWelt.textContent !== wt) elWelt.textContent = wt;
      if (boss) {
        elZielW.style.display = 'none'; elZiel.innerHTML = '';
        fr = G.boss.max ? Math.max(0, V.hp) / G.boss.max : 0;
        elFill.style.width = fr <= 0 ? '0' : Math.max(5, Math.round(fr * 100)) + '%';
        elBarTxt.textContent = V.hp > 0 ? '❤ ' + V.hp + ' / ' + G.boss.max : 'Besiegt!';
        elBossZ.textContent = V.hp > 0 ? String(Math.max(1, V.bz)) : '✔';
        elBossB.setAttribute('aria-label', bossInfo(G.lv).name);
        return;
      }
      elZielW.style.display = '';
      // 14.12. abends: Fleiß- und Sparschwein-Aufgabe zählen genauso in der Leiste mit
      var zm = kris ? 'kristall' : G.auf === 'fleiss' || G.auf === 'sparen' || G.auf === 'liefern' || G.auf === 'auftrag' || G.auf === 'rettung' || G.auf === 'knobel' || G.auf === 'sortier' ? G.auf : '';
      if (elHud2.classList.contains('mt-fleiss') !== (zm === 'fleiss' || zm === 'knobel')) elHud2.classList.toggle('mt-fleiss', zm === 'fleiss' || zm === 'knobel');
      if (elHud2.classList.contains('mt-sparen') !== (zm === 'sparen')) elHud2.classList.toggle('mt-sparen', zm === 'sparen');
      if (elHud2.classList.contains('mt-liefern') !== (zm === 'liefern')) elHud2.classList.toggle('mt-liefern', zm === 'liefern');
      if (elHud2.classList.contains('mt-auftrag') !== (zm === 'auftrag')) elHud2.classList.toggle('mt-auftrag', zm === 'auftrag');
      if (elHud2.classList.contains('mt-rettung') !== (zm === 'rettung')) elHud2.classList.toggle('mt-rettung', zm === 'rettung');
      if (elHud2.classList.contains('mt-sortier') !== (zm === 'sortier')) elHud2.classList.toggle('mt-sortier', zm === 'sortier');
      if (zm) {
        var dk = zm === 'kristall' ? '1' : zm === 'fleiss' ? '2' : zm === 'sparen' ? '3' : zm === 'auftrag' ? '5' : zm === 'rettung' ? '6' : zm === 'knobel' ? '7' : zm === 'sortier' ? '8' : '4';
        if (elZielW.getAttribute('data-k') !== dk) { elZielW.innerHTML = zm === 'kristall' ? IK.kristall : zm === 'fleiss' ? '✨' : zm === 'sparen' ? '🐷' : zm === 'auftrag' ? '🎯' : zm === 'rettung' ? '🐣' : zm === 'knobel' ? '🧩' : zm === 'sortier' ? '🗂️' : '🧺'; elZielW.setAttribute('data-k', dk); }
        elZiel.innerHTML = zm === 'auftrag' ? miniHTML(G.agV, S.sorte) : '';
        var nn = zm === 'kristall' ? V.krN : zm === 'fleiss' ? V.vs : zm === 'sparen' ? V.psN : zm === 'auftrag' ? V.agN : zm === 'rettung' ? V.kuN : zm === 'knobel' ? V.vs : zm === 'sortier' ? sortiertV() : V.lfN,
          zz = zm === 'kristall' ? G.krZ : zm === 'fleiss' ? G.vsZ : zm === 'sparen' ? G.psZ : zm === 'auftrag' ? G.agZ : zm === 'rettung' ? G.kuZ : zm === 'knobel' ? G.vsZ : zm === 'sortier' ? G.soZ : G.lfZ;
        fr = zz ? Math.min(1, nn / zz) : 0;
        elFill.style.width = fr <= 0 ? '0' : Math.max(6, Math.round(fr * 100)) + '%';
        elBarTxt.textContent = (zm === 'kristall' ? 'Kristalle: ' : zm === 'fleiss' ? 'Verschmolzen: ' : zm === 'sparen' ? 'Sparschwein: ' : zm === 'auftrag' ? 'Ab ' + G.agV + ': ' : zm === 'rettung' ? 'Gerettet: ' : zm === 'knobel' ? 'Verschmolzen: ' : zm === 'sortier' ? 'Sortiert: ' : 'Geliefert: ') + Math.min(nn, zz) + ' von ' + zz;
        return;
      }
      if (elZielW.getAttribute('data-k') !== '0') { elZielW.textContent = '🎯'; elZielW.setAttribute('data-k', '0'); }
      elZiel.innerHTML = miniHTML(G.zi, S.sorte);
      var cnt = 0, da = 0;
      for (i = 0; i < V.r.length; i++) for (j = 0; j < V.r[i].length; j++) { var c0 = V.r[i][j]; if (c0 === SCHL) continue; if (c0 === V.top) cnt++; if (c0 > da) da = c0; }
      var span = Math.max(1, G.zi - G.st);
      fr = V.top >= G.zi ? 1 : (V.top - G.st + Math.min(0.9, cnt / CAP)) / span;
      elFill.style.width = fr <= 0 ? '0' : Math.max(6, Math.round(fr * 100)) + '%';
      /* 09.12.: nur zeigen, was wirklich auf dem Tisch liegt (vorher stand hier der Startwert des Levels, z. B. „3“, obwohl noch keine 3 da war) */
      elBarTxt.innerHTML = V.top >= G.zi ? 'Geschafft!' : da ? 'Höchste Münze: ' + da : 'Los geht’s!';
    }

    /* ---------- Animationen zu den Ereignissen der Spiellogik ---------- */
    function rohrMitte(t) { var p = L.pos[t]; return { x: p.cx, y: p.yc0 + p.s * (4.5 * L.step + 0.5 * L.D) }; }
    function schweinZiel(t) {
      var p = L.pos[t];
      if (V.kb[t]) { var K = korbMass(p); return { x: K.cx, y: K.yt + L.D * p.s * 0.4 }; }   // in die Korb-Öffnung
      if (V.wb[t]) { var Bm = brunnenMass(p); return { x: Bm.cx, y: Bm.yo + L.D * p.s * 0.2 }; }   // ins Brunnen-Wasser
      var M = schweinMass(p); return { x: M.cx, y: M.schlitz + L.D * p.s * 0.45 };
    }
    function tresorZiel(t) { var p = L.pos[t], m = schaleMass(p.s), hD = m.h - m.lip * 0.55; return { x: p.cx, y: p.yT + hD * 0.4 + L.D * p.s * 0.5 }; }

    function spiele(ev, liftVon) {
      var t = jetzt(), k = redMo ? 0.02 : 1;
      ev.forEach(function (e) {
        var i;
        if (e.typ === 'zug') {
          var pa = L.pos[e.a], pb = L.pos[e.b], la = V.r[e.a].length, lb = V.r[e.b].length;
          var lift = liftVon === e.a ? L.lift * pa.s : 0;
          V.r[e.a].length = la - e.n;
          for (i = 0; i < e.n; i++) (function (i) {
            // 14.12.: ins Sparschwein fallen die Münzen in den Schlitz, der Schlüssel fliegt ins Schlüsselloch des Tresors
            var zz = e.schwein ? schweinZiel(e.b) : e.tresor ? tresorZiel(e.b) : mpos(e.b, lb + i);
            var f = { v: e.v, art: 1, a: e.a, b: e.b, x0: mpos(e.a, la - 1 - i).x, y0: mpos(e.a, la - 1 - i).y - lift, x1: zz.x, y1: zz.y,
              top0: pa.top, top1: e.schwein ? Math.min(pb.top, zz.y - L.D * pb.s * 1.3) : pb.top, s0: pa.s, s1: pb.s, t0: t + i * 80 * k, dur: 470 * k };
            V.fl.push(f);
            plan(f.t0 + f.dur, function (fast) {
              var ix = V.fl.indexOf(f); if (ix >= 0) V.fl.splice(ix, 1);
              if (e.brunnen) { if (!fast) { V.kip[e.b + '_s'] = jetzt(); if (i === 0) tonPlatsch(); } return; }
              if (e.schwein) { V.pf[e.b] = Math.min(CAP, (V.pf[e.b] | 0) + 1); if (!fast) { V.kip[e.b + '_s'] = jetzt(); klimper(); } return; }
              if (e.tresor) { if (!fast) { klimper(); vib(15); } return; }
              V.r[e.b].push(e.v);
              if (!fast) { V.kip[e.b + '_' + (V.r[e.b].length - 1)] = jetzt(); klimper(); if (i === 0) vib(8); }
            });
          })(i);
          t += (e.n - 1) * 80 * k + 470 * k;
        } else if (e.typ === 'wunsch') { // 14.12. nachts: Wunschbrunnen – eine Münze steigt aus dem Wasser und fliegt zu ihrer Schale
          (function () {
            var tW = t, pW = L.pos[e.t], pZ = L.pos[e.ziel], Bw = pW ? brunnenMass(pW) : null, lz = V.r[e.ziel] ? V.r[e.ziel].length : 0, fW = null;
            plan(tW, function (fast) {
              if (fast || !Bw || !pZ) return;
              var zz = mpos(e.ziel, lz);
              fW = { v: e.v, art: 2, b: e.ziel, x0: Bw.cx, y0: Bw.yo, x1: zz.x, y1: zz.y, top1: pZ.top, s0: pW.s * 0.6, s1: pZ.s, t0: jetzt(), dur: 640 * k };
              V.fl.push(fW);
              V.bl.push({ x: Bw.cx, y: Bw.yo, t0: jetzt(), dur: 480, r: L.D * 1.2 * pW.s });
              funken(Bw.cx, Bw.yo, 22, 120, ['#fff', '#bfe8ff', '#7ac4f0', '#ffe27a']);
              tonWunsch(); vib(15);
            });
            plan(tW + 640 * k, function (fast) {
              if (fW) { var ix = V.fl.indexOf(fW); if (ix >= 0) V.fl.splice(ix, 1); }
              V.r[e.ziel].push(e.v); V.wb[e.t] = e.rest;
              if (e.leer) { V.ps[e.t] = 0; V.pf[e.t] = 0; }
              if (fast) return;
              V.kip[e.ziel + '_' + (V.r[e.ziel].length - 1)] = jetzt(); klimper();
              if (e.leer) { var m4 = rohrMitte(e.t); funken(m4.x, m4.y, 24, 130, ['#fff', '#bfe8ff', '#ffe27a']); tonAuf(); }
              hinweis(e.leer ? '⛲ Letzter Wunsch erfüllt – aus dem Brunnen wird jetzt eine normale Schale.' : '⛲ Wunsch erfüllt: eine ' + e.v + '! Noch ' + e.rest + (e.rest === 1 ? ' Wunsch.' : ' Wünsche.'), 3200);
            });
            t += 640 * k + 120 * k;
          })();
        } else if (e.typ === 'schwein') { // Sparschwein voll: es quiekt, glitzert und schenkt eine Regenbogen-Münze
          plan(t, function (fast) {
            V.pf[e.t] = 0;
            if (e.n) { V.psN = Math.max(V.psN, e.n); hud(); }
            if (fast) return;
            var M = schweinMass(L.pos[e.t]);
            V.kip[e.t + '_s'] = jetzt();
            V.bl.push({ x: M.cx, y: M.cy, t0: jetzt(), dur: 520, r: L.D * 1.4 * L.pos[e.t].s });
            funken(M.cx, M.cy, 30, 160, ['#fff', '#ffb0c8', '#ffd24a', '#ff7ab0', '#a46cff']);
            tonSchwein(); vib([20, 30, 20]);
            if (G.auf === 'sparen' && e.n && e.n < G.psZ) hinweis('🐷 Sparschwein ' + e.n + ' von ' + G.psZ + ' ist voll – weiter so!', 3800);
            else if (G.auf !== 'sparen') hinweis('🐷 Das Sparschwein ist voll – eine Regenbogen-Münze für dich!', 3800);
          });
          t += 380 * k;
        } else if (e.typ === 'korb') { // Bestell-Korb voll: geliefert! Er wünscht sich eine neue Zahl
          plan(t, function (fast) {
            V.pf[e.t] = 0; V.kb[e.t] = e.neu;
            if (e.n) { V.lfN = Math.max(V.lfN, e.n); hud(); }
            if (fast) return;
            var K = korbMass(L.pos[e.t]);
            V.kip[e.t + '_s'] = jetzt();
            V.bl.push({ x: K.cx, y: K.yt + K.bh * 0.4, t0: jetzt(), dur: 520, r: L.D * 1.4 * L.pos[e.t].s });
            funken(K.cx, K.yt, 30, 160, ['#fff', '#ffe27a', '#ffb347', '#e8344a', '#7ad0ff']);
            tonAuf(); setTimeout(tonRegenbogen, 300); vib([20, 30, 20]);
            if (e.n && e.n < G.lfZ) hinweis('🧺 Lieferung ' + e.n + ' von ' + G.lfZ + ' fertig! Jetzt wünscht sich der Korb die ' + e.neu + '.', 4200);
          });
          t += 380 * k;
        } else if (e.typ === 'korbneu') { // die gewünschte Zahl ist eingeschmolzen: der Korb wünscht sich eine andere
          plan(t, function (fast) {
            V.kb[e.t] = e.v;
            if (fast) return;
            V.kip[e.t + '_s'] = jetzt();
            hinweis('🧺 Die alte Zahl ist eingeschmolzen – der Korb wünscht sich jetzt die ' + e.v + '.', 4200);
          });
        } else if (e.typ === 'tresor') { // der Schlüssel steckt: die Tür schwingt auf
          var tT2 = t + 120 * k, dT2 = 900 * k;
          plan(tT2, function (fast) {
            if (fast) return;
            V.auf[e.t] = { t0: tT2, dur: dT2 };
            tonTresor(); vib(25);
            hinweis('🔓 Der Tresor ist offen – 3 Regenbogen-Münzen für dich!', 3800);
          });
          plan(tT2 + dT2, function (fast) {
            delete V.auf[e.t]; V.ts[e.t] = 0;
            if (!fast) { var m = rohrMitte(e.t); funken(m.x, m.y, 28, 150, ['#fff', '#ff5a5a', '#ffe14a', '#62d36a', '#4aa8ff', '#a46cff']); }
          });
          t = tT2 + dT2 + 120 * k;
        } else if (e.typ === 'magnet') { // Magnet zieht passende Muenzen zu sich (erst wenn die neuen Muenzen gelandet sind)
          (function (e, tM) {
            plan(tM, function (fast) {
              var la = V.r[e.a].length, lb = V.r[e.b].length, j;
              V.r[e.a].length = Math.max(0, la - e.n);
              if (fast) { for (j = 0; j < e.n; j++) V.r[e.b].push(e.v); return; }
              var pa = L.pos[e.a], pb = L.pos[e.b], t0 = tM;   // nach Plan (wie beim normalen Zug), damit das Verschmelzen erst danach kommt
              V.kip[e.b + '_ma'] = t0;
              tonMagnet();
              for (j = 0; j < e.n; j++) (function (j) {
                var q0 = mpos(e.a, la - 1 - j), q1 = mpos(e.b, lb + j);
                var f = { v: e.v, art: 1, a: e.a, b: e.b, x0: q0.x, y0: q0.y, x1: q1.x, y1: q1.y, top0: pa.top, top1: pb.top, s0: pa.s, s1: pb.s, t0: t0 + j * 70 * k, dur: 480 * k };
                V.fl.push(f);
                plan(f.t0 + f.dur, function (fast2) {
                  var ix = V.fl.indexOf(f); if (ix >= 0) V.fl.splice(ix, 1);
                  V.r[e.b].push(e.v);
                  if (!fast2) { V.kip[e.b + '_' + (V.r[e.b].length - 1)] = jetzt(); klimper(); }
                });
              })(j);
              if (V.maHin !== G.lv) { V.maHin = G.lv; hinweis('🧲 Der Magnet zieht passende Münzen zu sich!', 3500); }
            });
          })(e, t);
          t += (e.n - 1) * 70 * k + 480 * k + 60 * k;
        } else if (e.typ === 'taube') { // Brieftaube: bringt die oberen Münzen ihrer Schale dorthin, wo sie passen
          (function (e, tT) {
            plan(tT, function (fast) {
              V.tb[e.a] = e.nz;
              var la = V.r[e.a].length, lb = V.r[e.b].length, j;
              V.r[e.a].length = Math.max(0, la - e.n);
              if (fast) { for (j = 0; j < e.n; j++) V.r[e.b].push(e.v); return; }
              var pa = L.pos[e.a], pb = L.pos[e.b], t0 = tT, pT = stabPunkt(e.a);
              V.pop['tb' + e.a] = t0;
              tonTaube();
              funken(pT.x, pT.y, 12, 80, ['#ffffff', '#d8eeff', '#9ad0ff']);
              for (j = 0; j < e.n; j++) (function (j) {
                var q0 = mpos(e.a, la - 1 - j), q1 = mpos(e.b, lb + j);
                var f = { v: e.v, art: 1, a: e.a, b: e.b, x0: q0.x, y0: q0.y, x1: q1.x, y1: q1.y, top0: pa.top, top1: pb.top, s0: pa.s, s1: pb.s, t0: t0 + j * 70 * k, dur: 520 * k };
                V.fl.push(f);
                plan(f.t0 + f.dur, function (fast2) {
                  var ix = V.fl.indexOf(f); if (ix >= 0) V.fl.splice(ix, 1);
                  V.r[e.b].push(e.v);
                  if (!fast2) { V.kip[e.b + '_' + (V.r[e.b].length - 1)] = jetzt(); klimper(); }
                });
              })(j);
              if (V.tbHin !== G.lv) { V.tbHin = G.lv; hinweis('🕊️ Die Brieftaube bringt die Münzen dahin, wo sie passen!', 3500); }
            });
          })(e, t);
          t += (e.n - 1) * 70 * k + 520 * k + 60 * k;
        } else if (e.typ === 'taubeZ') { // Brieftaube zählt runter
          (function (e, tZ) { plan(tZ, function () { V.tb[e.t] = e.n; }); })(e, t);
        } else if (e.typ === 'herz') { // Herz-Schalen: drei kleine Herzen fliegen zur Freundin, dort wachsen die obersten Münzen
          (function (e, tH) {
            var dH = 650 * k, wHz = [];
            plan(tH, function (fast) {
              if (fast) return;
              var pa = rohrMitte(e.a), pb = rohrMitte(e.b);
              for (var j = 0; j < 3; j++) { var wj = { art: 'herz', x0: pa.x, y0: pa.y - L.D * 0.5, x1: pb.x, y1: pb.y - L.D * 0.5, t0: jetzt() + j * 90, dur: dH, z: 11 - j * 1.5, bogen: 50 + j * 18 }; wHz.push(wj); V.wf.push(wj); }
            });
            plan(tH + dH + 200 * k, function (fast) {
              wHz.forEach(function (wj) { var ix = V.wf.indexOf(wj); if (ix >= 0) V.wf.splice(ix, 1); });
              var rH = V.r[e.b], j;
              for (j = Math.max(0, rH.length - e.k); j < rH.length; j++) { rH[j] = e.nv; if (!fast) V.kip[e.b + '_' + j] = jetzt(); }
              if (fast) return;
              V.pop['h' + e.b] = jetzt(); V.pop['h' + e.a] = jetzt();
              var pH = rohrMitte(e.b);
              funken(pH.x, pH.y, 22, 120, ['#fff', '#ffd0e4', '#ff7aa8', '#e8336f']);
              tonAuf(); vib(15);
              if (V.hzHin !== G.lv) { V.hzHin = G.lv; hinweis('💞 Die Partner-Schale freut sich mit! ' + e.k + (e.k === 1 ? ' Münze ist' : ' Münzen sind') + ' jetzt eine Zahl größer.', 3800); }
            });
          })(e, t);
          t += 1050 * k;   // 650 Flug + 400 Pause
        } else if (e.typ === 'wende') { // Wende-Schale: zählt runter – bei 0 dreht sich der Stapel um
          (function (e, tW) {
            plan(tW, function (fast) {
              V.wd[e.t] = e.n;
              if (!e.dreh) return;
              V.r[e.t].reverse();
              if (fast) return;
              var rW = V.r[e.t], jw, jn = jetzt();
              for (jw = 0; jw < rW.length; jw++) V.kip[e.t + '_' + jw] = jn;
              V.pop['w' + e.t] = jn;
              var pW = rohrMitte(e.t);
              funken(pW.x, pW.y, 22, 120, ['#ffffff', '#c8f4ff', '#5fd0f0', '#1a8ab8']);
              klimper(); vib(15);
              if (V.wdHin !== G.lv) { V.wdHin = G.lv; hinweis('🔄 Umgedreht! Was unten lag, liegt jetzt oben.', 3600); }
            });
          })(e, t);
          if (e.dreh) t += 600 * k;
        } else if (e.typ === 'spieluhr') { // Spieluhr: zählt runter – bei 0 spielt sie und legt gleiche Münzen zusammen
          (function (e, tU) {
            plan(tU, function (fast) {
              V.su[e.t] = e.n;
              if (!e.neu) return;
              V.r[e.t] = e.r.slice();
              if (fast) return;
              var ju = jetzt();
              for (var q = 0; q < V.r[e.t].length; q++) V.kip[e.t + '_' + q] = ju;
              V.pop['u' + e.t] = ju;
              var pU = rohrMitte(e.t);
              funken(pU.x, pU.y, 16, 100, ['#ffffff', '#ffd6e0', '#ff8aa8', '#ffd35a']);
              tonSpieluhr(); vib(12);
              if (V.suHin !== G.lv) { V.suHin = G.lv; hinweis('🎵 Die Spieluhr hat aufgeräumt – gleiche Münzen liegen jetzt zusammen.', 3600); }
            });
          })(e, t);
          if (e.neu) t += 560 * k;
        } else if (e.typ === 'stab') { // Zauberstab: lädt sich auf – oder verzaubert die oberen Münzen einer Schale
          (function (e, tS) {
            plan(tS, function (fast) {
              V.zs[e.t] = e.zs;
              if (!e.zauber) return;
              var rz = V.r[e.b], jz = jetzt();
              for (var q = Math.max(0, rz.length - e.k); q < rz.length; q++) { if (rz[q] === e.v) rz[q] = e.nv; if (!fast) V.kip[e.b + '_' + q] = jz; }
              if (fast) return;
              V.pop['zs' + e.t] = jz;
              var p0 = stabPunkt(e.t), p1 = rohrMitte(e.b);
              for (var s = 1; s <= 6; s++) { var f = s / 7; funken(p0.x + (p1.x - p0.x) * f, p0.y + (p1.y - p0.y) * f - Math.sin(f * Math.PI) * 30, 3, 40, ['#ffffff', '#ffe98a', '#e0b8ff']); }
              funken(p1.x, p1.y, 18, 110, ['#ffffff', '#ffe98a', '#d8a8ff']);
              tonStab(); klimper(); vib([10, 30, 10]);
              hinweis('🪄 Simsalabim! Die oberen Münzen sind jetzt eine Zahl größer.', 3200);
            });
          })(e, t);
          if (e.zauber) t += 480 * k;
        } else if (e.typ === 'waage') { // Tauschwaage: lädt sich auf – oder tauscht die oberen Münzen zweier Schalen
          (function (e, tW) {
            plan(tW, function (fast) {
              V.tw[e.t] = e.tw;
              if (!e.tausch) return;
              var ra = V.r[e.t], rb = V.r[e.b], jw = jetzt(), q;
              ra.length = Math.max(0, ra.length - e.ga.length); rb.length = Math.max(0, rb.length - e.gb.length);
              for (q = 0; q < e.gb.length; q++) { ra.push(e.gb[q]); if (!fast) V.kip[e.t + '_' + (ra.length - 1)] = jw; }
              for (q = 0; q < e.ga.length; q++) { rb.push(e.ga[q]); if (!fast) V.kip[e.b + '_' + (rb.length - 1)] = jw; }
              if (fast) return;
              V.pop['tw' + e.t] = jw;
              var p0 = rohrMitte(e.t), p1 = rohrMitte(e.b);
              for (var s = 1; s <= 6; s++) {
                var f = s / 7;
                funken(p0.x + (p1.x - p0.x) * f, p0.y + (p1.y - p0.y) * f - Math.sin(f * Math.PI) * 34, 3, 40, ['#ffffff', '#ffe98a', '#9af0e2']);
                funken(p1.x + (p0.x - p1.x) * f, p1.y + (p0.y - p1.y) * f + Math.sin(f * Math.PI) * 22, 2, 30, ['#ffffff', '#9af0e2']);
              }
              funken(p0.x, p0.y, 12, 90, ['#ffffff', '#ffe98a', '#9af0e2']); funken(p1.x, p1.y, 12, 90, ['#ffffff', '#ffe98a', '#9af0e2']);
              tonWaage(); klimper(); vib([10, 30, 10]);
              hinweis('⚖️ Getauscht! Die oberen Münzen haben die Schalen gewechselt.', 3200);
            });
          })(e, t);
          if (e.tausch) t += 480 * k;
        } else if (e.typ === 'cham') { // Chamäleon: zählt runter – bei 0 färbt es die obere Gruppe seiner Schale passend um
          (function (e, tC) {
            plan(tC, function (fast) {
              V.ch[e.t] = e.ch;
              if (!e.neu) return;
              var rc = V.r[e.t], jc = jetzt();
              for (var q = Math.max(0, rc.length - e.k); q < rc.length; q++) { if (rc[q] === e.v) rc[q] = e.w; if (!fast) V.kip[e.t + '_' + q] = jc; }
              if (fast) return;
              V.pop['cm' + e.t] = jc;
              var cF = farbe(e.w, S.sorte), pC = rohrMitte(e.t);
              funken(pC.x, pC.y, 16, 100, ['#ffffff', hslText(cF, 20), hslText(cF, 0), '#c8ff9a']);
              klimper(); vib(12);
              if (V.chHin !== G.lv) { V.chHin = G.lv; hinweis('🦎 Das Chamäleon hat die oberen Münzen umgefärbt – jetzt passen sie zu den anderen.', 3800); }
            });
          })(e, t);
          if (e.neu) t += 520 * k;
        } else if (e.typ === 'trank') { // Zaubertrank: braut (zählt runter) – oder verwandelt die ganze Schale
          (function (e, tT) {
            plan(tT, function (fast) {
              V.tk[e.t] = e.tk;
              if (!e.brau) return;
              V.r[e.t] = e.r.slice();
              if (fast) return;
              var jt = jetzt();
              V.pop['tk' + e.t] = jt;
              for (var q = 0; q < V.r[e.t].length; q++) V.kip[e.t + '_' + q] = jt;
              var pT = mpos(e.t, Math.max(0, V.r[e.t].length - 1)), pS = stabPunkt(e.t);
              funken(pS.x, pS.y, 18, 110, ['#ffffff', '#b6ffcf', '#3ad27a', '#c8a0ff', '#8a4ae8']);
              funken(pT.x, pT.y, 14, 90, ['#ffffff', '#b6ffcf', '#c8a0ff']);
              tonTrank(); vib([8, 30, 8]);
              hinweis('🧪 Zaubertrank! Alle Münzen in der Schale haben jetzt die Zahl ' + e.v + '.', 3400);
            });
          })(e, t);
          if (e.brau) t += 420 * k;
        } else if (e.typ === 'schnuppe') { // Sternschnuppe: zählt runter – oder erfüllt einen Wunsch (danach kommt die Lieferung)
          (function (e, tS) {
            plan(tS, function (fast) {
              V.sn[e.t] = e.sn;
              if (!e.wunsch || fast) return;
              V.pop['sn' + e.t] = jetzt();
              var pS = stabPunkt(e.t);
              funken(pS.x, pS.y, 24, 130, ['#ffffff', '#fff3a0', '#ffd24a', '#b8d8ff', '#ffb8e0']);
              tonSchnuppe(); vib([6, 24, 6]);
              hinweis('🌠 Wunsch erfüllt – lauter gleiche Münzen!', 3200);
            });
          })(e, t);
          if (e.wunsch) t += 380 * k;
        } else if (e.typ === 'wuerfel') { // Glückswürfel: lädt sich auf – oder wird geworfen und bringt etwas Gutes
          (function (e, tW) {
            var dW = 750 * k;
            plan(tW, function (fast) {
              V.wu[e.t] = e.wu;
              if (!e.wurf) return;
              V.wa[e.t] = e.augen;
              if (fast) return;
              V.pop['wr' + e.t] = jetzt();
              tonWuerfel(); vib([8, 30, 8]);
            });
            if (!e.wurf) return;
            plan(tW + dW, function (fast) {
              var jw = jetzt();
              if (e.ziele) e.ziele.forEach(function (z) { if (V.r[z[0]][z[1]] === e.v) { V.r[z[0]][z[1]] = e.nv; if (!fast) { V.kip[z[0] + '_' + z[1]] = jw; } } });
              if (e.b != null) { var rb = V.r[e.b]; for (var q = Math.max(0, rb.length - e.k); q < rb.length; q++) { rb[q] = e.nv; if (!fast) V.kip[e.b + '_' + q] = jw; } }
              if (fast) return;
              var pW = wuerfelPunkt(e.t);
              funken(pW.x, pW.y, e.augen === 6 ? 30 : 16, 120, ['#ffffff', '#fff3a0', '#ffd24a', '#ff9ac8']);
              if (e.ziele) { var seenW = {}; e.ziele.forEach(function (z) { if (!seenW[z[0]]) { seenW[z[0]] = 1; var pm = rohrMitte(z[0]); funken(pm.x, pm.y, 10, 80); } }); klimper(); }
              if (e.b != null) { var pg = rohrMitte(e.b); funken(pg.x, pg.y, 14, 90); klimper(); }
              if (e.augen === 6) tonGlueck();
              hinweis('🎲 Du hast eine ' + e.augen + ' gewürfelt – ' + (e.art === 'klein' ? 'die kleinsten Münzen werden eine Zahl größer!' :
                e.art === 'gruppe' ? 'die größte Gruppe oben wird eine Zahl größer!' :
                e.augen === 6 ? (e.rb ? 'Hauptgewinn: Regenbogen-Münzen für dich!' : 'leider ist gerade kein Platz für eine Regenbogen-Münze.') :
                e.rb ? 'eine Regenbogen-Münze für dich!' : 'leider ist gerade kein Platz für eine Regenbogen-Münze.'), 3800);
            });
          })(e, t);
          if (e.wurf) t += 820 * k;
        } else if (e.typ === 'kurbel') { // Kurbel-Schale: dreht sich – die unterste Münze kommt nach oben (oder lädt sich auf)
          (function (e, tK) {
            plan(tK, function (fast) {
              V.kl[e.t] = e.kl;
              if (!e.dreh) return;
              V.r[e.t] = e.r.slice();
              if (fast) return;
              var jk = jetzt();
              V.pop['kr' + e.t] = jk;
              for (var q = 0; q < V.r[e.t].length; q++) V.kip[e.t + '_' + q] = jk;
              var pT = mpos(e.t, Math.max(0, V.r[e.t].length - 1));
              funken(pT.x, pT.y, 12, 90, ['#ffffff', '#ffe9a0', '#ffd24a', '#c8d8ff']);
              tonKurbel(); vib(10);
            });
          })(e, t);
          if (e.dreh) t += 260 * k;
        } else if (e.typ === 'falter') { // Schmetterling: jede Verschmelzung zählt – schlüpft er, flattert er von Schale zu Schale
          (function (e, tF) {
            var dF = 420 * k, wF = null, orte = [], war = {};
            plan(tF, function (fast) {
              V.pu[e.t] = e.pu;
              if (fast) return;
              if (!e.schlupf) { V.pop['pw' + e.t] = jetzt(); return; }
              V.pop['pf' + e.t] = jetzt();
              var pP = puppePunkt(e.t);
              funken(pP.x, pP.y, 18, 110, ['#ffffff', '#ffe680', '#ff9ac8', '#9ae0ff']);
              tonFalter(); vib([8, 20, 8]);
            });
            if (!e.schlupf) return;
            e.ziele.forEach(function (z) { if (!war[z[0]]) { war[z[0]] = 1; orte.push(z[0]); } });
            orte.forEach(function (b, oi) {
              plan(tF + 300 * k + oi * dF, function (fast) {
                if (fast) return;
                var pa = oi ? rohrMitte(orte[oi - 1]) : puppePunkt(e.t), pb = rohrMitte(b);
                wF = { art: 'falter', x0: pa.x, y0: pa.y, x1: pb.x, y1: pb.y, t0: jetzt(), dur: dF, z: 22, bogen: 45 }; V.wf.push(wF);
              });
              plan(tF + 300 * k + (oi + 1) * dF, function (fast) {
                if (wF) { var ix = V.wf.indexOf(wF); if (ix >= 0) V.wf.splice(ix, 1); wF = null; }
                var jf = jetzt();
                e.ziele.forEach(function (z) { if (z[0] === b && V.r[b][z[1]] === e.v) { V.r[b][z[1]] = e.nv; if (!fast) V.kip[b + '_' + z[1]] = jf; } });
                if (fast) return;
                var pm = rohrMitte(b);
                funken(pm.x, pm.y, 12, 90, ['#ffffff', '#ffd0f0', '#b0e0ff', '#ffe680']); klimper();
                if (oi === orte.length - 1 && V.faHin !== G.lv) { V.faHin = G.lv; hinweis('🦋 Ein Schmetterling ist geschlüpft – er hat die kleinsten Münzen eine Zahl größer gezaubert!', 3800); }
              });
            });
          })(e, t);
          if (e.schlupf) t += (300 + 420 * Math.max(1, e.ziele.length ? e.ziele.map(function (z) { return z[0]; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).length : 1) + 150) * k;
        } else if (e.typ === 'blume') { // Sonnenblume: jede Verschmelzung gießt sie – blüht sie auf, schenkt sie 2 Regenbogen-Münzen
          (function (e, tB) {
            plan(tB, function (fast) {
              V.bm[e.t] = e.bm;
              if (fast) return;
              var jb = jetzt();
              if (!e.blueht) { V.pop['gw' + e.t] = jb; return; }
              V.pop['blu' + e.t] = jb;
              var pB = blumePunkt(e.t);
              funken(pB.x, pB.y, 26, 130, ['#fff6b0', '#ffe14a', '#f2a81a', '#9ade6a']);
              tonGlueck(); vib([10, 30, 10]);
              if (V.bmHin !== G.lv) { V.bmHin = G.lv; hinweis('🌻 Die Sonnenblume blüht – 2 Regenbogen-Münzen für dich!', 3600); }
            });
          })(e, t);
          if (e.blueht) t += 520 * k;
        } else if (e.typ === 'spiegel') { // Zauberspiegel: zählt runter – bei 0 legt er ein Spiegelbild der obersten Münze dazu
          (function (e, tS) {
            plan(tS, function (fast) {
              V.sg[e.t] = e.n;
              if (!e.neu) return;
              var rS = V.r[e.t];
              rS.push(e.v);
              if (fast) return;
              var jn = jetzt();
              V.kip[e.t + '_' + (rS.length - 1)] = jn;
              V.pop['s' + e.t] = jn;
              var pS = rohrMitte(e.t);
              funken(pS.x, pS.y, 20, 110, ['#ffffff', '#f0e6ff', '#c8a8ff', '#8a58e0']);
              klimper(); vib(12);
              if (V.sgHin !== G.lv) { V.sgHin = G.lv; hinweis('🪞 Spiegelbild! Der Zauberspiegel schenkt dir eine Münze mehr.', 3600); }
            });
          })(e, t);
          if (e.neu) t += 480 * k;
        } else if (e.typ === 'ofen') { // Backofen: zählt runter – bei 0 werden die obersten gleichen Münzen eine Zahl größer
          (function (e, tO) {
            plan(tO, function (fast) {
              V.bo[e.t] = e.n;
              if (e.warte && !fast && V.boW !== G.lv) { V.boW = G.lv; hinweis('🔥 Die größte Zahl bäckt der Ofen nicht – leg kleinere Münzen hinein, dann heizt er weiter.', 4200); }
              if (!e.k) return;
              var rO = V.r[e.t], j;
              for (j = Math.max(0, rO.length - e.k); j < rO.length; j++) { rO[j] = e.nv; if (!fast) V.kip[e.t + '_' + j] = jetzt(); }
              if (fast) return;
              V.pop['o' + e.t] = jetzt();
              var pO = rohrMitte(e.t);
              funken(pO.x, pO.y, 24, 130, ['#fff3c0', '#ffd27a', '#ff9a3a', '#f0641e']);
              tonAuf(); vib(15);
              if (V.boHin !== G.lv) { V.boHin = G.lv; hinweis('🔥 Frisch gebacken! ' + e.k + (e.k === 1 ? ' Münze ist' : ' Münzen sind') + ' jetzt eine Zahl größer.', 3800); }
            });
          })(e, t);
          if (e.k) t += 520 * k;
        } else if (e.typ === 'honig') { // Honigtopf: Zahl zählt runter, bei 0 ist der Honig weg
          plan(t, function (fast) {
            V.hn[e.t] = e.n;
            if (fast || e.n) return;
            var pH = L.pos[e.t];
            funken(pH.cx, pH.yT + L.D * pH.s * 0.4, 18, 110, ['#fff6c8', '#ffd84a', '#f5a623', '#d4860e']);
            tonAuf();
            hinweis(e.fusion ? '🍯 Der Honig ist weg – aus dieser Schale kannst du jetzt wieder Münzen nehmen.' : '🍯 Der Honig ist weggetropft – die Schale ist wieder frei.', 3600);
          });
          if (!e.n) t += 200 * k;
        } else if (e.typ === 'broeckel') { // Felsbrocken bröckelt ein Stück
          plan(t, function (fast) {
            V.fe[e.t] = e.n;
            if (fast) return;
            V.sh = { t: e.t, t0: jetzt() };
            var m = rohrMitte(e.t);
            funken(m.x, m.y - L.D * 0.4, 10, 90, ['#d8d2c6', '#a8a094', '#8a8478', '#6a6458']);
            tonKnirsch();
          });
          t += 160 * k;
        } else if (e.typ === 'felsweg') { // Felsbrocken zerfällt
          var tF = t, dF2 = 650 * k;
          plan(tF, function (fast) {
            if (fast) return;
            V.auf[e.t] = { t0: tF, dur: dF2, fels: 1 };
            var m = rohrMitte(e.t);
            funken(m.x, m.y, 32, 170, ['#d8d2c6', '#a8a094', '#8a8478', '#6a6458', '#fff']);
            tonKnirsch(); tonAuf(); vib(25);
            hinweis('🪨 Der Felsbrocken ist zerbröselt – die Münzen darunter gehören dir!', 3600);
          });
          plan(tF + dF2, function () { delete V.auf[e.t]; V.fe[e.t] = 0; });
          t += dF2 + 100 * k;
        } else if (e.typ === 'boss') { // der Endgegner stellt etwas an
          (function () {
            var tB = t, bn = bossInfo(G.lv).name, wo = e.t, BP = domPunkt(elBossB), wObj = null;
            BP.y = Math.max(BP.y, -L.D);
            plan(tB, function (fast) {
              V.bz = G.boss ? G.boss.z : 0; hud();
              if (fast) return;
              elHud2.classList.remove('mt-streich'); void elHud2.offsetWidth; elHud2.classList.add('mt-streich');
              tonBoss(); vib([10, 40, 10]);
              hinweis(wo < 0 ? bn + ' wollte etwas anstellen, hat aber nichts gefunden. 😄' :
                e.art === 'klau' ? '🖐️ ' + bn + (e.n === 1 ? ' hat eine Münze stibitzt!' : ' hat 2 Münzen stibitzt!') :
                e.art === 'frost' ? '❄️ ' + bn + (e.n === 1 ? ' hat eine Schale eingefroren – sie taut bei der nächsten Verschmelzung wieder auf.' : ' hat eine Schale eingefroren – sie taut nach 2 Verschmelzungen wieder auf.') :
                e.art === 'fels' ? '🪨 ' + bn + ' hat einen Felsbrocken geworfen – er bröckelt bei „Neue Münzen“.' :
                e.art === 'tinte' ? '🫧 ' + bn + ' hat Münzen mit Tinte verkleckst – sie zeigen sich wieder, sobald sie vorn liegen.' :
                e.art === 'wirbel' ? '🌀 ' + bn + ' hat eine Schale durchgewirbelt – was unten lag, liegt jetzt oben.' :
                e.art === 'honig' ? '🍯 ' + bn + ' hat Honig in eine Schale gekippt – herausnehmen geht erst nach einer Verschmelzung dort oder nach ' + e.n + '× „Neue Münzen“.' :
                '🗑️ ' + bn + ' hat dir 2 kleine Münzen hingeworfen.', 4400);
            });
            if (wo < 0) { t += 500 * k; return; }
            var p = L.pos[wo];
            if (e.art === 'klau') { // Münzen fliegen hoch zum Endgegner
              var weg = [];
              plan(tB + 300 * k, function (fast) {
                var r = V.r[wo];
                for (var q = 0; q < e.n && r.length; q++) {
                  var P = mpos(wo, r.length - 1); r.length--;
                  if (!fast) { var f = { v: e.v, art: 3, x0: P.x, y0: P.y, x1: BP.x, y1: BP.y, s0: p.s, s1: 0.5, t0: jetzt() + q * 90, dur: 700 }; V.fl.push(f); weg.push(f); }
                }
              });
              plan(tB + 1200 * k, function () { weg.forEach(function (f) { var ix = V.fl.indexOf(f); if (ix >= 0) V.fl.splice(ix, 1); }); });
              t += 1300 * k;
            } else if (e.art === 'muell') { // zwei kleine Münzen plumpsen herein
              for (var q = 0; q < e.n; q++) (function (q) {
                var f = { v: e.v, art: 2, b: wo, x0: BP.x, y0: BP.y, x1: 0, y1: 0, top1: p.top, s0: 0.6, s1: p.s, t0: tB + 300 * k + q * 120 * k, dur: 650 * k };
                plan(f.t0, function (fast) { if (fast) return; var P = mpos(wo, Math.min(CAP - 1, V.r[wo].length + q)); f.x1 = P.x; f.y1 = P.y; V.fl.push(f); });
                plan(f.t0 + f.dur, function (fast) {
                  var ix = V.fl.indexOf(f); if (ix >= 0) V.fl.splice(ix, 1);
                  V.r[wo].push(e.v);
                  if (!fast) { V.kip[wo + '_' + (V.r[wo].length - 1)] = jetzt(); klimper(); }
                });
              })(q);
              t += 1300 * k;
            } else { // Eiskristall, Felsbrocken oder Tintenklecks fliegt hinüber
              var zW = rohrMitte(wo), dW = 700 * k;
              plan(tB + 250 * k, function (fast) { if (fast) return; wObj = { art: e.art === 'frost' ? 'eis' : e.art, x0: BP.x, y0: BP.y, x1: zW.x, y1: zW.y, t0: jetzt(), dur: dW, z: 15, bogen: 30 }; V.wf.push(wObj); });
              plan(tB + 250 * k + dW, function (fast) {
                if (wObj) { var ix = V.wf.indexOf(wObj); if (ix >= 0) V.wf.splice(ix, 1); }
                if (e.art === 'frost') { V.eis[wo] = e.n || 2; V.gs[wo] = 0; }
                else if (e.art === 'fels') V.fe[wo] = e.n || 2;
                else if (e.art === 'honig') V.hn[wo] = e.n || 3;
                else if (e.art === 'wirbel') { V.r[wo].reverse(); if (!fast) { var rw = V.r[wo], jw = jetzt(); for (var q4 = 0; q4 < rw.length; q4++) V.kip[wo + '_' + q4] = jw; } }
                else { var r = V.r[wo]; for (var q2 = 0; q2 < r.length - 1; q2++) if (r[q2] > 0 && r[q2] !== SCHL) r[q2] = -r[q2]; }
                if (fast) return;
                V.sh = { t: wo, t0: jetzt() };
                funken(zW.x, zW.y, 22, 130, e.art === 'frost' ? ['#fff', '#e0f6ff', '#9ad7ff'] : e.art === 'fels' ? ['#d8d2c6', '#8a8478', '#6a6458'] : e.art === 'honig' ? ['#fff6c8', '#ffd84a', '#f5a623'] : e.art === 'wirbel' ? ['#ffffff', '#cdeeff', '#7fc8ff'] : ['#3a1a5a', '#6a3a8a', '#2a1040']);
                if (e.art === 'fels') tonKnirsch(); else tonNein();
              });
              t += 250 * k + dW + 200 * k;
            }
          })();
        } else if (e.typ === 'treffer') { // Verschmelzung trifft den Endgegner: ein Stern fliegt hinauf
          (function () {
            var tH = t, BP2 = domPunkt(elBossB), von = e.t >= 0 ? rohrMitte(e.t) : { x: BW / 2, y: BH * 0.45 }, wH = null, dH = 650 * k;
            BP2.y = Math.max(BP2.y, -L.D);
            plan(tH, function (fast) { if (fast) return; wH = { art: 'stern', x0: von.x, y0: von.y, x1: BP2.x, y1: BP2.y, t0: jetzt(), dur: dH, z: 13, bogen: 50 }; V.wf.push(wH); });
            plan(tH + dH, function (fast) {
              if (wH) { var ix = V.wf.indexOf(wH); if (ix >= 0) V.wf.splice(ix, 1); }
              V.hp = e.hp; hud();
              if (e.hp <= 0) elHud2.classList.add('mt-besiegt');
              if (fast) return;
              elHud2.classList.remove('mt-autsch'); void elHud2.offsetWidth; elHud2.classList.add('mt-autsch');
              tonTreffer(); vib(20);
            });
            t += (e.hp <= 0 ? dH + 450 : 180) * k;
          })();
        } else if (e.typ === 'kueken') { // 14.12. nachts: Küken gerettet – hüpft aus der leeren Schale zur Anzeige
          (function () {
            var tU = t, dU = 760 * k, wU = null, pU = L.pos[e.t], zU = domPunkt(elZielW);
            zU.y = Math.max(zU.y, -L.D);
            plan(tU, function (fast) {
              V.ku[e.t] = 0;
              if (fast || !pU) return;
              wU = { art: 'kueken', x0: pU.cx, y0: pU.yB - L.lip * pU.s * 2, x1: zU.x, y1: zU.y, t0: jetzt(), dur: dU, z: 15, bogen: 90 }; V.wf.push(wU);
              funken(pU.cx, pU.yB - L.lip * pU.s, 14, 100, ['#fff', '#fff3a0', '#ffd23a', '#ffb02a']);
              tonPiep(); vib(12);
            });
            plan(tU + dU, function (fast) {
              if (wU) { var ix = V.wf.indexOf(wU); if (ix >= 0) V.wf.splice(ix, 1); }
              V.kuN = Math.max(V.kuN, e.n); hud();
              if (e.neu >= 0) {
                V.ku[e.neu] = 1; if (e.liste) V.r[e.neu] = e.liste.slice();
                if (!fast) { V.pop['u' + e.neu] = jetzt(); var m3 = rohrMitte(e.neu); funken(m3.x, m3.y, 10, 70, ['#fff', '#fff3a0', '#ffd23a']); }
              }
              if (!fast && e.n < G.kuZ) hinweis('🐣 Küken ' + e.n + ' von ' + G.kuZ + ' gerettet!' + (e.neu >= 0 ? ' Ein neues versteckt sich schon unter anderen Münzen.' : ''), 3200);
            });
            t += (e.n >= G.kuZ ? dU + 300 : 220) * k;
          })();
        } else if (e.typ === 'kristall') { // Kristall eingesammelt: fliegt nach oben zur Anzeige
          (function () {
            var tK = t, dK = 700 * k, wK = null, pK = L.pos[e.t], zK = domPunkt(elZielW);
            zK.y = Math.max(zK.y, -L.D);
            plan(tK, function (fast) {
              V.kr[e.t] = 0;
              if (fast || !pK) return;
              wK = { art: 'kristall', x0: pK.cx, y0: pK.yB - L.lip * pK.s, x1: zK.x, y1: zK.y, t0: jetzt(), dur: dK, z: 14, bogen: 60 }; V.wf.push(wK);
              funken(pK.cx, pK.yB - L.lip * pK.s, 16, 110, ['#fff', '#bff4ff', '#7ee0ff', '#5ab0ff']);
              tonKristall();
            });
            plan(tK + dK, function (fast) {
              if (wK) { var ix = V.wf.indexOf(wK); if (ix >= 0) V.wf.splice(ix, 1); }
              V.krN = Math.max(V.krN, e.n); hud();
              if (e.neu >= 0) { V.kr[e.neu] = 1; if (!fast) { V.pop['k' + e.neu] = jetzt(); var m2 = rohrMitte(e.neu); funken(m2.x, m2.y, 12, 80, ['#fff', '#bff4ff', '#7ee0ff']); } }
              if (!fast && !e.still && e.n < G.krZ) hinweis('💎 Kristall ' + e.n + ' von ' + G.krZ + '!' + (e.neu >= 0 ? ' Ein neuer funkelt schon woanders.' : ''), 3000);
            });
            t += (e.n >= G.krZ ? dK + 300 : 200) * k;
          })();
        } else if (e.typ === 'kaefer') { // Glückskäfer fliegt von oben herein und setzt sich auf eine Schale
          (function () {
            var wF = null, dF = 900 * k;
            plan(t, function (fast) {
              if (!S.gesehen.kaefer) kaeferNeu = true;   // Erklär-Fenster, sobald alles ruhig ist
              if (fast) return;
              var KP = kaeferPunkt(e.t);
              wF = { art: 'kaefer', x0: BW * (KP.x < BW / 2 ? 0.95 : 0.05), y0: -20, x1: KP.x, y1: KP.y, t0: jetzt(), dur: dF, z: 17, bogen: -40 }; V.wf.push(wF);
            });
            plan(t + dF, function (fast) {
              if (wF) { var ix = V.wf.indexOf(wF); if (ix >= 0) V.wf.splice(ix, 1); }
              V.kf = e.t;
              if (fast) return;
              V.pop['f' + e.t] = jetzt();
              var KP2 = kaeferPunkt(e.t); funken(KP2.x, KP2.y, 12, 90, ['#fff', '#ffe27a', '#ff8a7a']);
              tonKaefer(); vib(10);
              hinweis('🐞 Ein Glückskäfer ist gelandet! Tippe ihn an – er hat ein Geschenk für dich.', 4800);
            });
          })();
          t += dF;
        } else if (e.typ === 'kaeferweg') { // angetippt: er fliegt davon und lässt sein Geschenk da
          (function () {
            var wG = null, dG = 800 * k;
            plan(t, function (fast) {
              V.kf = -2;
              if (fast) return;
              var KP = kaeferPunkt(e.t);
              wG = { art: 'kaefer', x0: KP.x, y0: KP.y, x1: KP.x < BW / 2 ? -30 : BW + 30, y1: -30, t0: jetzt(), dur: dG, z: 17, bogen: 30 }; V.wf.push(wG);
              funken(KP.x, KP.y, 22, 130, ['#fff', '#ffe27a', '#ff6a5a', '#ffd23a']);
              tonKaefer(); vib([10, 20, 10]);
              plan(jetzt() + dG, function () { var ix = V.wf.indexOf(wG); if (ix >= 0) V.wf.splice(ix, 1); });
            });
          })();
          t += 250 * k;
        } else if (e.typ === 'hut') { // Zauberhut: Puff, Glitzer, und die Überraschung wird verraten
          plan(t, function (fast) {
            if (!e.kf) V.zh[e.t] = 0;
            if (fast) return;
            if (e.kf) {
              hinweis(e.art === 'stern' ? '🐞 Der Glückskäfer schenkt dir einen Bonus-Stern ⭐ – er gehört dir, sobald du das Level schaffst.' :
                e.art === 'klein' ? '🐞 Der Glückskäfer hat die kleinsten Münzen (' + e.v + ') aus den gemischten Schalen mitgenommen – ab in den Regenbogen!' :
                '🐞 Der Glückskäfer schenkt dir 2 Regenbogen-Münzen!', 4400);
              return;
            }
            var pH = hutPunkt(e.t);
            V.bl.push({ x: pH.x, y: pH.y - pH.w * 0.2, t0: jetzt(), dur: 520, r: pH.w * 0.9 });
            funken(pH.x, pH.y - pH.w * 0.25, 34, 170, ['#fff', '#d8b4ff', '#ffe27a', '#a46cff', '#7ad0ff']);
            tonAuf(); setTimeout(tonRegenbogen, 220); vib([10, 30, 10]);
            hinweis(e.art === 'stern' ? '🎩 Simsalabim! Ein Bonus-Stern ⭐ – er gehört dir, sobald du das Level schaffst.' :
              e.art === 'klein' ? '🎩 Simsalabim! Die kleinsten Münzen (' + e.v + ') aus den gemischten Schalen sind weggezaubert – ab in den Regenbogen!' :
              '🎩 Simsalabim! 2 Regenbogen-Münzen für dich!', 4200);
          });
          t += 300 * k;
        } else if (e.typ === 'blase') { // Seifenblase platzt: Glitzern, ein „Plopp“ – die zwei Regenbogen-Münzen fliegen gleich heraus
          plan(t, function (fast) {
            V.sb[e.t] = 0;
            if (fast) return;
            var pB = blasePunkt(e.t);
            V.bl.push({ x: pB.x, y: pB.y, t0: jetzt(), dur: 420, r: pB.r * 1.6 });
            funken(pB.x, pB.y, 26, 140, ['#fff', '#e8f8ff', '#ffd6f4', '#c9f2ff', '#fff6b0']);
            tonBlase(); vib([10, 20, 10]);
            hinweis('🫧 Plopp! Die Seifenblase ist geplatzt – 2 Regenbogen-Münzen für dich!', 3600);
          });
          t += 260 * k;
        } else if (e.typ === 'geben') {
          var pend = {}, idx = 0, vonRB = (e.gratis || e.turbo) ? rbZielPunkt() : e.schwein != null && L.pos[e.schwein] ? schweinZiel(e.schwein) :
            e.wuerfel != null && L.pos[e.wuerfel] ? wuerfelPunkt(e.wuerfel) : e.blume != null && L.pos[e.blume] ? blumePunkt(e.blume) : e.blase != null && L.pos[e.blase] ? blasePunkt(e.blase) : e.kf && L.pos[e.hut] ? kaeferPunkt(e.hut) : e.hut != null && L.pos[e.hut] ? hutPunkt(e.hut) : null; // Regenbogen-Münze kommt aus dem Regenbogen-Knopf, dem Sparschwein bzw. der Seifenblase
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
            var nv = e.nv || e.v + 1;
            V.r[e.t] = e.gl ? [nv, nv, nv] : [nv, nv];
            if (nv > V.top) V.top = nv;
            if (V.nur[e.t]) V.nur[e.t] = nv;
            if (e.rk) { // die Rakete startet mit Feuerschweif nach oben
              V.rk[e.t] = 0;
              if (!fast) {
                var RP = raketePunkt(e.t);
                var wR = { art: 'rakete', x0: RP.x, y0: RP.y, x1: RP.x + L.D * 0.4, y1: -RP.z * 4, t0: jetzt(), dur: 1100, bogen: 0.001, z: RP.z / U };
                V.wf.push(wR);
                plan(jetzt() + 1150, function () { var ix = V.wf.indexOf(wR); if (ix >= 0) V.wf.splice(ix, 1); });
                funken(RP.x, RP.y + RP.z, 26, 150, ['#fff', '#ffe27a', '#ff9a2a', '#ff4a2a']);
                tonRakete();
                hinweis('🚀 Raketen-Schale: Die Münzen sind gleich 2 Zahlen höher gesprungen!', 3800);
              }
            }
            for (var q = 0; q < V.eis.length; q++) if (V.eis[q] > 1) V.eis[q]--; // Eis/Geschenk zählen sichtbar mit
            V.vs++;
            if (e.ag) { // Auftrags-Level: wieder eine große Münze fertig
              V.agN = Math.max(V.agN | 0, e.ag);
              if (!fast) {
                var mA = rohrMitte(e.t);
                funken(mA.x, mA.y - L.D * 0.4, 16, 120, ['#fff', '#ffe27a', '#ff6a5a', '#ffd24a']);
                tonAuf();
                if (e.ag < G.agZ) hinweis('🎯 Auftrag ' + e.ag + ' von ' + G.agZ + ' erfüllt!', 2200);
              }
            }
            hud();
            if (!fast) {
              V.pop[e.t] = { t0: jetzt(), n: e.gl ? 3 : 2 };
              var m = rohrMitte(e.t);
              V.bl.push({ x: m.x, y: m.y, t0: jetzt(), dur: 460, r: L.D * 1.25 * L.pos[e.t].s });
              funken(mpos(e.t, 0).x, m.y, 18, 120);
              funken(m.x, m.y, 8, 70);
              if (e.gl) { funken(m.x, m.y - L.D * 0.3, 22, 140, ['#fff', '#fff3a0', '#ffd24a', '#7fe07a', '#3fbf5a']); tonGlueck(); }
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
            if (!e.still) { hinweis('✨ ' + wer + ' brauchst du nicht mehr – sie schmelzen in deinen Regenbogen', 4400); if (!S.gesehen.weg) wegNeu = true; }
            if (fast) return;
            V.glut = { lo: e.lo, t0: jetzt(), nur: e.nur || null };   // nur = vom Zauberhut: nur diese Schalen
            tonGlut(); vib(15);
          });
          plan(tG + dG, function (fast) {
            V.glut = null;
            var ziel = rbZielPunkt(), n3 = 0, t3 = jetzt();
            for (var a = 0; a < V.r.length; a++) {
              if (e.nur && !e.nur[a]) continue;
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
      if (G.auf === 'sortier') hud();
      lage();
      if (!G.won && !DLG && wegNeu) { wegNeu = false; zeigeNeu('weg'); return; }
      if (!G.won && !DLG && kaeferNeu) { kaeferNeu = false; zeigeNeu('kaefer'); return; }   // beim ersten Glückskäfer kurz erklären // beim ersten Einschmelzen kurz erklären
      if (!G.won && !DLG && festgefahren(G)) zeigeFest();   // 14.12.: ins Sparschwein oder in den Tresor geht vielleicht noch etwas
    }

    /* ---------- Spielzüge ---------- */
    function merke() {
      hist.push(JSON.stringify({ r: G.r, sp: G.sp, eis: G.eis, gs: G.gs, nur: G.nur, top: G.top, vs: G.vs, topf: G.topf,
        fe: G.fe, ts: G.ts, ps: G.ps, pf: G.pf, kr: G.kr, krN: G.krN, boss: G.boss, gl: G.gl, bl: G.bl, psN: G.psN, kb: G.kb, lfN: G.lfN, agN: G.agN, zh: G.zh, rk: G.rk, hn: G.hn, ma: G.ma, ku: G.ku, kuN: G.kuN, wb: G.wb, bo: G.bo, hz: G.hz, wd: G.wd, sg: G.sg, bm: G.bm, su: G.su, kk: G.kk, pu: G.pu, kl: G.kl, wu: G.wu, ch: G.ch, zs: G.zs, tw: G.tw, tb: G.tb, sn: G.sn, tk: G.tk, kf: G.kf, wz: G.wz }));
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
      G.rad = (G.auf === 'boss' && !stGet(G.lv)) ? 1 : 0; // Glücksrad nur beim ersten Sieg über diesen Endgegner
      var st = G.tu === 0 ? 3 : G.tu <= 2 ? 2 : 1;
      G.sterne = st;
      var erstSieg = !stGet(G.lv);
      stSetze(G.lv, st, G.tu === 0);
      G.turmVor = turmMeter();
      if (S.max < G.lv + 1) S.max = Math.min(MAX_LV, G.lv + 1);
      G.turmNach = turmMeter();
      // Endgegner besiegt: sein Schatz kommt ins Album (je Reise eine bessere Ausgabe: Bronze, Silber, Gold …)
      G.fund = null;
      if (G.auf === 'boss') {
        var wi = weltInfo(G.lv), idx = themaNr(wi.w), stufe = wi.reise + 1;
        if (!(S.al instanceof Array)) S.al = [];
        while (S.al.length < ALLE_THEMEN.length) S.al.push(0);
        if ((S.al[idx] | 0) < stufe) { S.al[idx] = stufe; G.fund = { th: wi.th, stufe: stufe, neu: 1 }; }
        else G.fund = { th: wi.th, stufe: S.al[idx], neu: 0 };
      }
      G.truhe = truheOeffnen();
      if (G.hs) { S.bs = (S.bs | 0) + (G.hs | 0); sumCache = -1; }   // Bonus-Stern vom Zauberhut
      // 14.12. nachts: Jubiläum – jedes 100. Level feiert beim ersten Sieg (1.000er, 10.000er … noch größer), bis Level 999.999
      G.jub = erstSieg ? jubLohn(G.lv) : 0;
      if (G.jub) { S.bs = (S.bs | 0) + G.jub; sumCache = -1; }
      // Reise geschafft: der letzte Endgegner aller 32 Welten ist besiegt – große Feier + 30 Sterne
      var rl = THEMEN.length * WELT_LEN;
      G.reise = erstSieg && G.lv % rl === 0 ? G.lv / rl : 0;
      if (G.reise) { S.bs = (S.bs | 0) + REISE_LOHN; sumCache = -1; }
      // 14.12. nachts: Bonus-Runde „Drei Truhen“ – ab Level 525 alle 50 Level (beim ersten Sieg)
      var tAb = (reiseMotto(G.lv) || {}).truhen || 50;   // Schatz-Reise: alle 25 Level
      G.dt = erstSieg && G.lv >= NEU.truhen && (G.lv - NEU.truhen) % tAb === 0 ? 1 : 0;
      G.ta = taZaehlen(erstSieg);
      G.fest = festZaehlen();
      // Erfolge zählen (erst beim Sieg – so kann man mit „Zurück“ nichts doppelt zählen)
      var Z = S.e;
      Z.vs = (Z.vs | 0) + (G.vs | 0); Z.kr = (Z.kr | 0) + (G.krN | 0); Z.ps = (Z.ps | 0) + (G.psN | 0);
      if ((G.top | 0) > (Z.top | 0)) Z.top = G.top | 0;
      if (G.rad) Z.bo = (Z.bo | 0) + 1;
      Z.wz = (Z.wz | 0) + (G.wz | 0);
      if ((S.tr | 0) > (Z.tr | 0)) Z.tr = S.tr | 0;
      G.erf = erfPruefen();
      var nachher = sterneGesamt();
      // 14.12. abends: auch Sachen melden, die man schon hatte, bevor es sie gab (alter Spielstand mit vielen Sternen) – höchstens 2 auf einmal
      neuFrei = FREI.filter(function (f) { return f.ab <= nachher && (f.ab > vorher || f.ab > (S.fz | 0)); })
        .sort(function (a, b) { return a.ab - b.ab; }).slice(0, 2);
      neuFrei.forEach(function (f) { if (f.ab > (S.fz | 0)) S.fz = f.ab; });
    }

    var REISE_LOHN = 30;
    // 14.12. nachts: Vorschau – was kommt als Nächstes? (neue Besonderheit, sonst die nächste Welt) – damit man immer weiß: da kommt noch was
    function baldNeu(lv) {
      var best = null, k;
      for (k in NEU) if (NEU[k] > lv && (NEU_TEXT[k] || k === 'boss') && (!best || NEU[k] < NEU[best])) best = k;
      if (best && NEU[best] - lv <= 40) return { n: NEU[best] - lv, txt: best === 'boss' ? '👑 Endgegner' : NEU_TEXT[best][0] + ' ' + NEU_TEXT[best][1], welt: 0 };
      var nw = (weltNr(lv) + 1) * WELT_LEN + 1;
      if (nw > MAX_LV) return null;
      var wi = weltInfo(nw);
      return { n: nw - lv, txt: wi.th.sym + ' ' + wi.name, welt: 1 };
    }
    function jubLohn(lv) { return lv % 100 ? 0 : lv % 100000 === 0 ? 500 : lv % 10000 === 0 ? 100 : lv % 1000 === 0 ? 25 : 5; }
    function jubName(lv) { return lv % 100000 === 0 ? 'Riesen-Jubiläum' : lv % 10000 === 0 ? 'Großes Jubiläum' : lv % 1000 === 0 ? 'Tausender-Jubiläum' : 'Jubiläum'; }
    function wackel(t) { V.sh = { t: t, t0: jetzt() }; tonNein(); vib(18); los(); }

    function stabKlick(t) {
      flush(); audioAn();
      var b = V.sel, grund = stabGeht(G, t, b);
      if (grund) {
        wackel(grund === 'laden' || grund === 'wahl' ? t : b);
        hinweis(grund === 'laden' ? '🪄 Der Zauberstab lädt sich noch auf. Verschmelzungen bis „Los!“: ' + (G.zs[t] - 1) :
          grund === 'wahl' ? '🪄 Tippe zuerst die Schale an, deren obere Münzen größer werden sollen – und dann den Zauberstab.' :
          grund === 'top' ? '🪄 Die größte Münze kann er nicht noch größer zaubern – nimm eine andere Schale.' :
          grund === 'nur' ? '🪄 Die Zahl-Schale verzaubert er nicht – nimm eine andere Schale.' :
          grund === 'leer' ? '🪄 Hier liegt nichts – nimm eine Schale mit Münzen.' :
          grund === 'rb' ? '🪄 Oben liegt keine Zahl-Münze – nimm eine andere Schale.' : '🪄 Diese Schale geht gerade nicht – nimm eine andere.', 4400);
        if (grund !== 'laden' && grund !== 'wahl') V.sel = null;
        lage(); return;
      }
      V.sel = null;
      merke();
      nachAktion(stabZaubern(G, t, b));
    }
    function waageKlick(t) {
      flush(); audioAn();
      var b = V.sel, grund = waageGeht(G, t, b);
      if (grund) {
        wackel(grund === 'laden' || grund === 'wahl' || grund === 'eigen' ? t : b);
        hinweis(grund === 'laden' ? '⚖️ Die Tauschwaage lädt sich noch auf. Verschmelzungen bis „Los!“: ' + (G.tw[t] - 1) :
          grund === 'wahl' ? '⚖️ Tippe zuerst eine andere Schale an – und dann die Waage. Dann tauschen die oberen Münzen der beiden Schalen den Platz.' :
          grund === 'eigen' ? '⚖️ Die Schale mit der Waage ist gerade zu – warte, bis sie wieder frei ist.' :
          grund === 'gleich' ? '⚖️ Oben liegt in beiden Schalen dieselbe Zahl – da gibt es nichts zu tauschen.' :
          grund === 'voll' ? '⚖️ Dafür ist zu wenig Platz – nimm eine Schale mit weniger Münzen.' :
          grund === 'nur' ? '⚖️ Mit der Zahl-Schale tauscht sie nicht – nimm eine andere Schale.' :
          grund === 'leer' ? '⚖️ In beiden Schalen liegt nichts – nimm eine Schale mit Münzen.' :
          grund === 'schl' ? '⚖️ Den Schlüssel tauscht sie nicht – bring ihn lieber zum Tresor.' : '⚖️ Diese Schale geht gerade nicht – nimm eine andere.', 4400);
        if (grund !== 'laden' && grund !== 'wahl' && grund !== 'eigen') V.sel = null;
        lage(); return;
      }
      V.sel = null;
      merke();
      nachAktion(waageTauschen(G, t, b));
    }
    function trankKlick(t) {
      flush(); audioAn();
      if (DLG || G.won) return;
      var grund = trankGeht(G, t);
      if (grund) {
        wackel(t);
        hinweis(grund === 'warte' ? '🧪 Der Zaubertrank braut noch – noch ' + (G.tk[t] - 1) + ' × „Neue Münzen“, dann steht „Los!“ auf dem Schild.' :
          grund === 'leer' ? '🧪 Leg erst Münzen in diese Schale – dann bekommen alle die Zahl der obersten.' :
          grund === 'oben' ? '🧪 Oben muss eine Zahl-Münze liegen – in ihre Zahl verwandelt der Trank alle anderen.' :
          grund === 'top' ? '🧪 In die größte Zahl kann der Trank nicht verwandeln – leg eine kleinere Münze obendrauf.' :
          grund === 'gleich' ? '🧪 Hier haben schon alle Münzen dieselbe Zahl – heb dir den Trank auf.' : '🧪 Die Schale ist gerade zu.', 4200);
        lage(); return;
      }
      hammerAn = false; rbAn = false; V.sel = null;
      merke();
      nachAktion(trankBrauen(G, t));
    }
    function schnuppeKlick(t) {
      flush(); audioAn();
      if (DLG || G.won) return;
      var grund = schnuppeGeht(G, t);
      if (grund) {
        wackel(t);
        hinweis(grund === 'warte' ? '🌠 Die Sternschnuppe sammelt neuen Glanz – noch ' + (G.sn[t] - 1) + ' × „Neue Münzen“, dann steht wieder „Los!“ auf dem Schild.' : '🌠 Die Schale ist gerade zu.', 4000);
        lage(); return;
      }
      if (frei(G) === 0) { zeigeFest(); return; }
      hammerAn = false; rbAn = false; V.sel = null;
      merke();
      nachAktion(schnuppeWuenschen(G, t));
    }
    function wuerfelKlick(t) {
      flush(); audioAn();
      var grund = wuerfelGeht(G, t);
      if (grund) {
        wackel(t);
        hinweis(grund === 'warte' ? '🎲 Der Würfel ruht sich noch aus – noch ' + (G.wu[t] - 1) + ' × „Neue Münzen“, dann steht wieder „Los!“ auf dem Schild.' : '🎲 Die Schale ist gerade zu.', 4000);
        lage(); return;
      }
      merke();
      nachAktion(wuerfeln(G, t));
    }
    function kurbelKlick(t) {
      flush(); audioAn();
      var grund = kurbelGeht(G, t);
      if (grund) {
        wackel(t);
        hinweis(grund === 'leer' ? '🔧 Die Kurbel braucht eine Pause – bei jedem „Neue Münzen“ kommt ein Dreh dazu.' :
          grund === 'wenig' ? '🔧 Zum Kurbeln braucht die Schale mindestens 2 Münzen.' :
          grund === 'gleich' ? '🔧 Hier liegen nur gleiche Münzen – Kurbeln würde nichts ändern.' : '🔧 Die Schale ist gerade zu.', 3800);
        lage(); return;
      }
      merke();
      nachAktion(kurbelDrehen(G, t));
      if (V.klHin !== G.lv) { V.klHin = G.lv; hinweis('🔧 Kurbel gedreht – die unterste Münze ist jetzt ganz oben.', 3200); }
    }
    function tippSchacht(t) {
      flush(); audioAn();
      if (DLG || G.won || t < 0 || t >= G.r.length) return;
      if (G.kf === t && V.sel == null && !hammerAn && !rbAn) { // Glückskäfer antippen = Geschenk
        merke();
        nachAktion(kaeferFangen(G));
        return;
      }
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
      if (G.fe[t]) {
        wackel(t); V.sel = null;
        hinweis('🪨 Darauf liegt ein Felsbrocken. Er bröckelt bei jedem „Neue Münzen“ – noch ' + G.fe[t] + '-mal.', 4400);
        lage(); return;
      }
      var schlDa = false;
      for (var q0 = 0; q0 < G.r.length; q0++) if (G.r[q0].indexOf(SCHL) >= 0) schlDa = true;
      if (G.ts[t] && (V.sel == null || rbAn || hammerAn)) {
        wackel(t); V.sel = null;
        hinweis(schlDa ? '🔐 Tippe die Schlüssel-Münze an und dann den Tresor – dann geht er auf!' : '🔐 Im Tresor liegen 3 Regenbogen-Münzen. Bald rollt eine Schlüssel-Münze herein – die passt hier hinein.', 4600);
        lage(); return;
      }
      if (schwein(G, t) && (V.sel == null || rbAn || hammerAn)) {
        if (rbAn || hammerAn) wackel(t);
        hinweis('🐷 Füttere das Sparschwein: Tippe erst eine Schale an, dann das Schwein. Bei 10 Münzen gibt es eine Regenbogen-Münze!', 4600);
        lage(); return;
      }
      if (rbAn) { // Turbo „Regenbogen“: eine Regenbogen-Münze auf diese Schale
        if (G.r[t].length >= CAP) { wackel(t); hinweis('Diese Schale ist voll. Tippe eine Schale mit Platz an.'); return; }
        if (G.r[t].length && G.r[t][G.r[t].length - 1] === SCHL) { wackel(t); hinweis('Auf die Schlüssel-Münze passt nichts drauf – bring sie zum Tresor.'); return; }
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
        var n = hammer(G, t), evH = [];
        if (G.ku[t] && !G.r[t].length) { V.r[t] = []; pruefe(G, evH); }   // Küken freigeklopft
        G.tu++; hammerAn = false;
        if (evH.length) { hinweis('🔨 Weg damit!'); nachAktion(evH); return; }
        sync();
        for (var i = 0; i < n; i++) funken(mpos(t, n0 - 1 - i).x, mpos(t, n0 - 1 - i).y - 0.5 * L.D * p.s, 5, 90, ['#fff', '#ffd9a0', '#ffb070']);
        tonNein(); klimper(); vib(25);
        hinweis('🔨 Weg damit! ' + n + (n === 1 ? ' Münze' : ' Münzen') + ' entfernt.');
        sichern(); hud(); nachRuhe();
        return;
      }
      if (V.sel == null && G.hn[t]) { // Honigtopf: herausnehmen geht nicht
        wackel(t);
        hinweis('🍯 Diese Schale klebt – hier kannst du nur Münzen hineinlegen. Der Honig ist weg nach einer Verschmelzung hier oder nach noch ' + G.hn[t] + '× „Neue Münzen“.', 5000);
        lage(); return;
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
        if (G.ts[t]) hinweis('In den Tresor passt nur die Schlüssel-Münze.', 4000);
        else if (schwein(G, t) && hand === SCHL) hinweis('Den Schlüssel frisst das Sparschwein nicht – der gehört in den Tresor 🔐.', 4400);
        else if (hand === SCHL) hinweis('Die Schlüssel-Münze gehört in den Tresor 🔐 – tippe ihn an.', 4000);
        else if (oben === SCHL) hinweis('Auf die Schlüssel-Münze passt nichts drauf – bring sie zum Tresor.', 4000);
        else if (G.wb[t]) hinweis('⛲ In den Wunschbrunnen kommen immer 3 gleiche Münzen auf einmal – nicht die größte Zahl und keine Regenbogen-Münze.', 4800);
        else if (G.kb[t]) hinweis('🧺 Der Korb wünscht sich nur ' + G.kb[t] + 'er (oder Regenbogen-Münzen).', 4200);
        else if (schwein(G, t)) hinweis('🐷 Das passt nicht ins Sparschwein.', 3200);
        else if (G.r[t].length >= CAP) hinweis('Diese Schale ist voll. Such dir eine mit Platz aus.');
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
      if (G.auf === 'knobel') { hinweis('🧩 Im Knobel-Level gibt es keine neuen Münzen – sortiere, was schon da ist.', 4200); lage(); return; }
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
        ['sp', 'eis', 'gs', 'nur', 'fe', 'ts', 'ps', 'pf', 'kr', 'gl', 'bl', 'kb', 'zh', 'rk', 'hn', 'ma', 'ku', 'wb', 'bo', 'hz', 'wd', 'sg', 'bm', 'su', 'kk', 'pu', 'kl', 'wu', 'ch', 'zs', 'tw', 'tb', 'sn', 'tk'].forEach(function (k) { if (s[k] instanceof Array) G[k] = s[k]; });
        G.r = s.r; G.top = s.top; G.vs = s.vs;
        if (typeof s.topf === 'number') G.topf = s.topf;
        if (typeof s.krN === 'number') G.krN = s.krN;
        if (typeof s.psN === 'number') G.psN = s.psN;
        if (typeof s.wz === 'number') G.wz = s.wz;
        if (typeof s.lfN === 'number') G.lfN = s.lfN;
        if (typeof s.agN === 'number') G.agN = s.agN;
        if (typeof s.kuN === 'number') G.kuN = s.kuN;
        if (typeof s.kf === 'number') G.kf = s.kf;
        if (s.boss && G.boss) G.boss = s.boss;
        ergaenze(G);
        if (G.auf !== 'knobel') G.tu++;   // im Knobel-Level darf man frei ausprobieren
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
        if (G.auf === 'knobel') { hammerAn = false; hinweis('🧩 Im Knobel-Level brauchst du jede Münze – der Hammer macht hier Pause. Verzettelt? ↩ Zurück oder ✨ Aufräumen.', 4800); lage(); return; }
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
      weg: ['✨', 'Wohin verschwinden die kleinen Münzen?', 'Sobald du eine neue größte Münze hast, brauchst du die kleinsten Zahlen nicht mehr. Sie leuchten kurz orange und fliegen dann in deinen Regenbogen unten. Bei ' + TOPF + ' Stück ist er voll – dann bekommst du eine Regenbogen-Münze geschenkt. Es geht nichts verloren, was du noch brauchst.'],
      // 14.12. Nachtschicht
      schwein: ['🐷', 'Sparschwein', 'Es frisst jede Münze, die du hineinlegst – prima für Münzen, die gerade im Weg sind. Bei 10 Münzen platzt es und schenkt dir eine Regenbogen-Münze.'],
      kristall: ['💎', 'Kristall-Level', 'Hier zählt keine Ziel-Münze: An manchen Schalen funkelt ein Kristall. Verschmilz dort 10 gleiche Münzen – dann gehört er dir. Sammle so viele, wie oben in der Leiste stehen.'],
      fels: ['🪨', 'Felsbrocken', 'Auf einer Schale liegt ein Felsbrocken. Bei jedem „Neue Münzen“ bröckelt er ein Stück – die Zahl zeigt, wie oft noch. Die Münzen darunter gehören dann dir.'],
      tresor: ['🔐', 'Tresor', 'Im Tresor liegen 3 Regenbogen-Münzen. Bald rollt eine goldene Schlüssel-Münze herein. Tippe sie an und dann den Tresor – schon geht er auf.'],
      // 14.12. abends
      gluck: ['🍀', 'Glücksschale', 'Die Schale mit dem Kleeblatt bringt Glück: Verschmelzen dort 10 gleiche Münzen, bekommst du 3 statt 2 neue Münzen.'],
      fleiss: ['✨', 'Fleiß-Level', 'Hier zählt jede Verschmelzung – egal mit welcher Zahl. Oben in der Leiste steht, wie oft du verschmelzen sollst.'],
      blase: ['🫧', 'Seifenblase', 'Über einer Schale schwebt eine Seifenblase. Verschmilz in dieser Schale 10 gleiche Münzen – dann platzt sie und schenkt dir 2 Regenbogen-Münzen.'],
      sparen: ['🐷', 'Sparschwein-Level', 'Mach das Sparschwein so oft voll, wie oben in der Leiste steht. Jedes Mal gibt es dazu eine Regenbogen-Münze.'],
      // 14.12. nachts
      hut: ['🎩', 'Zauberhut', 'Auf einer Schale sitzt ein Zauberhut. Verschmilz dort 10 gleiche Münzen – dann zaubert er dir eine Überraschung: 2 Regenbogen-Münzen, einen Bonus-Stern oder er räumt die kleinsten Münzen aus gemischten Schalen weg.'],
      magnet: ['🧲', 'Magnet-Schale', 'Über einer Schale hängt ein Magnet. Bei jedem „Neue Münzen“ zieht er passende Münzen aus anderen Schalen zu sich – die gleiche Zahl, die schon bei ihm liegt. Ist seine Schale leer, holt er sich selbst eine Gruppe. Ein echter Helfer!'],
      honig: ['🍯', 'Honigtopf', 'In einer Schale klebt Honig: Du kannst Münzen hineinlegen, aber nicht herausnehmen. Der Honig ist weg, sobald du dort 10 gleiche Münzen verschmilzt – oder von selbst, wenn du so oft „Neue Münzen“ geholt hast, wie auf dem Schild steht.'],
      rakete: ['🚀', 'Raketen-Schale', 'In einer Schale steht eine kleine Rakete mit „+2“. Verschmilzt du dort 10 gleiche Münzen, springen sie gleich 2 Zahlen höher statt nur einer – aus zehn 7ern werden zwei 9er! Danach fliegt die Rakete davon.'],
      sortier: ['🗂️', 'Sortier-Level', 'Hier zählt Ordnung: Sorge dafür, dass gleichzeitig mehrere Schalen sortiert sind – in jeder mindestens 6 Münzen, alle mit derselben Zahl (Regenbogen-Münzen zählen mit). Sortierte Schalen bekommen einen grünen Haken. Oben steht, wie viele es sein müssen. Aber Vorsicht: Bei 10 gleichen verschmelzen sie – dann ist die Schale wieder fast leer!'],
      trank: ['🧪', 'Zaubertrank', 'Auf einer Schale steht ein Zaubertrank. Steht „Los!“ auf dem Schild, tippe ihn an: Alle Münzen in dieser Schale bekommen die Zahl der obersten Münze – aus einem bunten Haufen wird ein ordentlicher Stapel. Ist die Schale dann voll, verschmilzt sie sofort. Danach braut er 5-mal „Neue Münzen“ lang einen neuen Trank. In die größte Zahl kann er nicht verwandeln.'],
      schnuppe: ['🌠', 'Sternschnuppe', 'Auf einer Schale leuchtet eine Sternschnuppe. Steht „Los!“ auf dem Schild, tippe sie an und wünsch dir was: Sofort kommen neue Münzen – alle mit der Zahl, die oben in ihrer Schale liegt, und sie fallen am liebsten dahin, wo sie passen. Danach sammelt sie 5-mal „Neue Münzen“ lang neuen Glanz. Nur die größte Zahl kann sie nicht herbeiwünschen.'],
      taube: ['🕊️', 'Brieftaube', 'Auf einer Schale sitzt eine Brieftaube – das ist die Post-Schale. Leg Münzen hinein, die gerade nirgends passen! Bei jedem zweiten „Neue Münzen“ fliegt die Taube los und bringt die oberen gleichen Münzen dorthin, wo oben dieselbe Zahl liegt – am liebsten macht sie eine Schale voll. Die Zahl auf dem Schild zeigt, wann sie wieder fliegt.'],
      waage: ['⚖️', 'Tauschwaage', 'In einer Schale steht eine goldene Waage. Jede Verschmelzung lädt sie auf. Steht „Los!“ auf dem Schild, tippe zuerst eine andere Schale an und dann die Waage: Die oberen gleichen Münzen der beiden Schalen tauschen den Platz! So bringst du Münzen dorthin, wo sie passen.'],
      stab: ['🪄', 'Zauberstab', 'In einer Schale steckt ein Zauberstab. Jede Verschmelzung lädt ihn auf. Steht „Los!“ auf dem Schild, tippe zuerst eine Schale an und dann den Zauberstab: Ihre oberen gleichen Münzen werden eine Zahl größer! Du entscheidest selbst, wo es am meisten hilft.'],
      welten3: ['🗺️', 'Und noch mehr neue Welten', 'Ab Reise 9 kommen auf jeder Reise noch einmal 8 ganz neue Welten dazu – dann sind drei von vier Welten neu.'],
      welten2: ['🗺️', 'Noch mehr neue Welten', 'Ab Reise 7 kommen auf jeder Reise noch einmal 8 ganz neue Welten dazu – dann ist die Hälfte aller Welten neu.'],
      welten: ['🗺️', 'Neue Welten', 'Ab Reise 5 tauchen auf jeder Reise 8 ganz neue Welten zwischen den bekannten auf.'],
      cham: ['🦎', 'Chamäleon', 'In einer Schale sitzt ein Chamäleon. Alle paar „Neue Münzen“ färbt es die oberen Münzen in seiner Schale um – passend zu den Münzen, die in den anderen Schalen oben am häufigsten liegen (höchstens 2 Zahlen größer oder kleiner). Es trägt schon die Farbe, in die es als Nächstes umfärbt. So kannst du dort Restmünzen ablegen!'],
      wuerfel: ['🎲', 'Glückswürfel', 'In einer Schale liegt ein Glückswürfel. Steht auf dem Schild „Los!“, tippe drauf und würfle: Bei 1 oder 2 gibt es eine Regenbogen-Münze, bei 3 oder 4 werden die kleinsten Münzen eine Zahl größer, bei 5 die größte Gruppe oben – und bei 6 gibt es zwei Regenbogen-Münzen! Danach ruht er sich 4-mal „Neue Münzen“ lang aus.'],
      kurbel: ['🔧', 'Kurbel-Schale', 'An einer Schale ist eine Kurbel. Tippe oben auf die Kurbel – dann dreht sie sich, und die unterste Münze kommt ganz nach oben. So holst du verschüttete Münzen wieder hervor! Die goldenen Punkte zeigen, wie oft du noch kurbeln kannst. Bei jedem „Neue Münzen“ kommt ein Dreh dazu.'],
      falter: ['🦋', 'Schmetterling', 'An einer Schale hängt eine Puppe. Jedes Mal, wenn irgendwo Münzen verschmelzen, wächst der Schmetterling darin – die Zahl auf dem Schild zeigt, wie oft noch. Dann schlüpft er und flattert über das Feld: Bis zu 8 der kleinsten Münzen werden eine Zahl größer. Danach hängt eine neue Puppe da.'],
      orakel: ['🔮', 'Kristallkugel', 'Auf einer Schale steht eine Kristallkugel. Sie verrät dir, was beim nächsten „Neue Münzen“ passiert: Durchsichtige Münzen zeigen genau, welche Münzen kommen und in welche Schale sie fallen. Nach jedem Zug schaut sie neu nach – so kannst du in Ruhe planen.'],
      spieluhr: ['🎵', 'Spieluhr', 'In einer Schale steht eine Spieluhr. Immer wenn du Münzen hineinlegst (und bei jedem „Neue Münzen“), zählt die Zahl auf dem Schild runter – bei 0 spielt sie eine kleine Melodie und räumt ihre Schale auf: Gleiche Münzen rücken zusammen, die größte Gruppe kommt nach oben. Danach zieht sie sich neu auf.'],
      blume: ['🌻', 'Sonnenblume', 'Auf einer Schale wächst eine Sonnenblume. Jede Verschmelzung – egal in welcher Schale – gießt sie ein bisschen. Die Zahl neben dem Tropfen zeigt, wie oft noch. Dann blüht sie auf und schenkt dir 2 Regenbogen-Münzen. Danach wächst eine neue – die braucht etwas länger.'],
      spiegel: ['🪞', 'Zauberspiegel', 'In einer Schale steht ein Zauberspiegel. Bei jedem „Neue Münzen“ zählt die Zahl auf dem Schild runter – bei 0 zaubert er ein Spiegelbild der obersten Münze: eine Münze mehr, einfach geschenkt! Danach lädt er sich neu auf. Regenbogen-Münzen spiegelt er nicht, und ist die Schale voll, wartet er.'],
      wende: ['🔄', 'Wende-Schale', 'Diese Schale dreht sich ab und zu einmal um! Bei jedem „Neue Münzen“ zählt die Zahl auf dem Schild runter. Bei 0 kippt sie: Was ganz unten lag, liegt jetzt oben – praktisch, um an vergrabene Münzen zu kommen. Liegt nur eine Zahl drin, wartet sie.'],
      truhen: ['🗝️', 'Drei Truhen', 'Bonus-Runde: Alle 50 Level findest du nach dem Sieg einen Schlüssel. Er passt in eine von drei Truhen – such dir eine aus und hol dir 3, 5 oder sogar 12 Sterne!'],
      herz: ['💞', 'Herz-Schalen', 'Zwei Schalen tragen ein Herz – sie sind beste Freundinnen. Verschmilzt du in einer davon 10 gleiche Münzen, freut sich die andere mit: Ihre obersten gleichen Münzen werden eine Zahl größer. Ist sie dann voll, verschmilzt sie gleich mit – eine Kettenreaktion! Nur die größte Zahl wächst nicht.'],
      ofen: ['🔥', 'Backofen', 'In einer Schale glüht ein Backofen. Leg Münzen hinein: Bei jedem „Neue Münzen“ zählt die Zahl auf dem Schild runter. Bei 0 sind die obersten gleichen Münzen fertig gebacken – und eine Zahl größer! Danach heizt der Ofen neu auf. Nur die größte Zahl bäckt er nicht.'],
      kaefer: ['🐞', 'Glückskäfer', 'Ab jetzt landet manchmal ein Glückskäfer auf einer Schale. Tippe ihn an – er fliegt davon und lässt dir ein Geschenk da: 2 Regenbogen-Münzen, einen Bonus-Stern, oder er nimmt die kleinsten Münzen aus gemischten Schalen mit.'],
      knobel: ['🧩', 'Knobel-Level', 'Hier kommen keine neuen Münzen – alles, was du brauchst, liegt schon da. Sortiere so, dass 10 gleiche in einer Schale landen, dann verschmelzen sie. Oben steht, wie oft. Verzettelt? ↩ Zurück kostet hier nichts – probier ruhig aus.'],
      brunnen: ['⛲', 'Wunschbrunnen', 'Wirf 3 gleiche Münzen in den Wunschbrunnen – dafür wünscht er dir eine Münze, die eine Zahl größer ist, und legt sie dahin, wo sie passt. Er hat 3 Wünsche, danach wird er zu einer ganz normalen Schale. Nur mit der größten Zahl geht es nicht.'],
      rettung: ['🐣', 'Küken-Rettung', 'Unter den Münzen in manchen Schalen sitzt ein Küken im Nest. Räum seine Schale ganz leer – dann hüpft es heraus und ist gerettet. Auf die Küken fallen keine neuen Münzen. Oben in der Leiste siehst du, wie viele noch fehlen.'],
      auftrag: ['🎯', 'Auftrags-Level', 'Hier gibt es einen Auftrag: Bastle mehrmals eine große Münze – oben in der Leiste steht, ab welcher Zahl sie zählt und wie oft. Jede Verschmelzung, die so eine Münze (oder eine noch größere) ergibt, zählt.'],
      liefern: ['🧺', 'Bestell-Korb', 'Über dem Korb steht, welche Münze er sich wünscht. Leg 10 Münzen mit genau dieser Zahl hinein (Regenbogen-Münzen zählen auch). Dann ist eine Lieferung fertig: Du bekommst eine Regenbogen-Münze, und der Korb wünscht sich eine neue Zahl. Liefere so oft, wie oben in der Leiste steht.']
    };
    function neuImLevel() { // was liegt in diesem Level wirklich auf dem Tisch? (auch bei einem geladenen Spielstand)
      var k = [], t, da = {};
      for (t = 0; t < G.r.length; t++) {
        if (G.eis[t]) da[G.gs[t] ? 'gs' : 'eis'] = 1;
        if (G.nur[t]) da.nur = 1;
        if (G.ps[t]) da[G.kb[t] ? 'liefern' : 'schwein'] = 1;
        if (G.fe[t] && !G.boss) da.fels = 1;
        if (G.ts[t]) da.tresor = 1;
        if (G.gl[t]) da.gluck = 1;
        if (G.bl[t]) da.blase = 1;
        if (G.zh[t]) da.hut = 1;
        if (G.rk[t]) da.rakete = 1;
        if (G.hn[t]) da.honig = 1;
        if (G.ma[t]) da.magnet = 1;
        if (G.wb[t]) da.brunnen = 1;
        if (G.bo[t]) da.ofen = 1;
        if (G.hz[t]) da.herz = 1;
        if (G.wd[t]) da.wende = 1;
        if (G.sg[t]) da.spiegel = 1;
        if (G.bm[t]) da.blume = 1;
        if (G.su[t]) da.spieluhr = 1;
        if (G.kk[t]) da.orakel = 1;
        if (G.pu[t]) da.falter = 1;
        if (G.kl[t]) da.kurbel = 1;
        if (G.wu[t]) da.wuerfel = 1;
        if (G.ch[t]) da.cham = 1;
        if (G.zs[t]) da.stab = 1;
        if (G.tw[t]) da.waage = 1;
        if (G.tb[t]) da.taube = 1;
        if (G.sn[t]) da.schnuppe = 1;
        if (G.tk[t]) da.trank = 1;
        for (var j = 0; j < G.r[t].length; j++) if (G.r[t][j] < 0) da.verd = 1;
      }
      if (G.auf === 'kristall' || G.auf === 'fleiss' || G.auf === 'sparen' || G.auf === 'auftrag' || G.auf === 'rettung' || G.auf === 'knobel' || G.auf === 'sortier') da[G.auf] = 1;
      if (G.lv >= NEU.rb) k.push('rb', 'rbt');
      ['kristall', 'fleiss', 'sparen', 'liefern', 'auftrag', 'rettung', 'knobel', 'sortier', 'eis', 'nur', 'verd', 'gs', 'schwein', 'fels', 'tresor', 'gluck', 'blase', 'hut', 'rakete', 'honig', 'magnet', 'brunnen', 'ofen', 'herz', 'wende', 'spiegel', 'blume', 'spieluhr', 'orakel', 'falter', 'kurbel', 'wuerfel', 'cham', 'stab', 'waage', 'taube', 'schnuppe', 'trank'].forEach(function (n) { if (da[n]) k.push(n); });
      if (G.bonus) k.push('bonus');
      return k.filter(function (n) { return !S.gesehen[n]; });
    }
    function zielText() { // Was ist in diesem Level zu tun? (ein Satz)
      if (G.auf === 'boss') return 'Level ' + zahlText(G.lv) + ': Besiege ' + bossInfo(G.lv).name + '! Jede Verschmelzung ist ein Treffer.';
      if (G.auf === 'kristall') return 'Level ' + zahlText(G.lv) + ': Sammle ' + G.krZ + ' Kristalle 💎 – verschmilz Münzen in Schalen mit Kristall.';
      if (G.auf === 'fleiss') return 'Level ' + zahlText(G.lv) + ': Verschmilz ' + G.vsZ + '-mal ✨ – egal welche Zahl.';
      if (G.auf === 'sparen') return 'Level ' + zahlText(G.lv) + ': Mach das Sparschwein ' + G.psZ + '-mal voll 🐷.';
      if (G.auf === 'liefern') return 'Level ' + zahlText(G.lv) + ': Füll den Bestell-Korb ' + G.lfZ + '-mal 🧺 – mit der Zahl, die er sich wünscht.';
      if (G.auf === 'auftrag') return 'Level ' + zahlText(G.lv) + ': Bastle ' + G.agZ + '-mal eine Münze mit ' + G.agV + ' oder mehr 🎯';
      if (G.auf === 'rettung') return 'Level ' + zahlText(G.lv) + ': Rette ' + G.kuZ + ' Küken 🐣 – räum ihre Schalen ganz leer.';
      if (G.auf === 'sortier') return 'Level ' + zahlText(G.lv) + ': Sortiere ' + G.soZ + ' Schalen 🗂️ – in jeder mindestens ' + SORT_MIN + ' Münzen mit derselben Zahl.';
      if (G.auf === 'knobel') return 'Level ' + zahlText(G.lv) + ': Knobel-Level 🧩 – keine neuen Münzen! Sortiere immer 10 gleiche in eine Schale und verschmilz ' + G.vsZ + '-mal.';
      return 'Level ' + zahlText(G.lv) + ': Bastle eine Münze mit der Zahl ' + G.zi + '.';
    }
    function zeigeNeu(keys) {
      if (typeof keys === 'string') keys = [keys];
      if (!keys.length || DLG) return false;
      var html = '<h2>' + (keys.length === 1 && keys[0] === 'weg' ? '' : 'Neu! ') + (keys.length === 1 ? NEU_TEXT[keys[0]][1] : 'Das gibt es jetzt') + '</h2><div class="mt-liste">';
      keys.forEach(function (n) {
        var T = NEU_TEXT[n], sym = n === 'rb' ? miniHTML(RB, S.sorte) : n === 'rbt' || n === 'weg' ? IK.regenbogen : n === 'kristall' ? IK.kristall : n === 'tresor' ? miniHTML(SCHL, S.sorte) : T[0];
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
      lv = Math.max(1, Math.min(MAX_LV, lv | 0));
      G = neu(lv, S.df == null ? 0 : S.df, (Date.now() ^ (Math.random() * 0x7fffffff)) | 0);
      hist = []; V.sel = null; hammerAn = false; rbAn = false; wegNeu = false; V.pt = [];
      elHud2.classList.remove('mt-besiegt', 'mt-autsch', 'mt-streich');
      sync(); kulMalen(); anordnen(); hud(); sichern(); lage(); male();
      if (!still) {
        var R = regeln(lv, G.df);
        var extra = lv === 2 ? ' 10 gleiche verschmelzen zur nächsten Zahl.' : lv === 3 ? ' Wird es eng, helfen die Turbos unten – so oft du willst.' :
          (lv === 4 && R.schloss.length) ? ' Die Schale mit dem 🔒 geht von selbst auf.' : G.bonus ? ' ⭐ Bonus-Level: viele Regenbogen-Münzen!' : '';
        hinweis(zielText() + extra, extra ? 5500 : 3800);
      }
      var wi = weltInfo(lv);
      if (G.auf === 'boss') zeigeBoss();
      else zeigeNeu(neuImLevel());
      if (wi.erstes === lv && !still && lv > 1) { if (DLG) DLG._nachZu = weltKarte; else weltKarte(); }
    }
    // 14.12.: große Tafel beim Betreten einer neuen Welt (blendet sich von selbst aus)
    var wtEl = null, wtTimer = 0;
    function weltKarte() {
      if (tot || !G) return;
      if (wtEl && wtEl.parentNode) wtEl.parentNode.removeChild(wtEl);
      clearTimeout(wtTimer);
      var wi = weltInfo(G.lv);
      var lb = weltLieb(G.lv), lbT = lb && NEU_TEXT[lb] ? '<em>Hier oft: ' + NEU_TEXT[lb][0] + ' ' + NEU_TEXT[lb][1] + '</em>' : '';
      var moW = reiseMotto(G.lv);
      wtEl = h('div', 'mt-wtitel', '<div><small>' + wi.th.sym + ' WELT ' + wi.nr + (wi.reise ? ' · REISE ' + (wi.reise + 1) : '') + '</small><b>' + wi.name + '</b>' + (wi.th.neu && wi.reise === neuWeltReise(wi.th) ? '<em>✨ Ganz neue Welt!</em>' : '') + lbT + (moW ? '<em>' + moW.sym + ' ' + moW.name + '</em>' : '') + '</div>');
      root.appendChild(wtEl);
      tonAuf();
      wtTimer = setTimeout(function () { if (wtEl && wtEl.parentNode) wtEl.parentNode.removeChild(wtEl); wtEl = null; }, redMo ? 1800 : 2700);
    }
    function bossTut(bi) {
      var l = bi.arten.map(function (a) { return BOSS_TUT[a][0]; });   // „a, b und c“
      return l.length > 2 ? l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1] : l.join(' und ');
    }
    function zeigeBoss() { // Endgegner stellt sich vor
      var bi = bossInfo(G.lv), wi = weltInfo(G.lv), erst = !S.gesehen.boss;
      var html = '<h2>👑 Endgegner!</h2><canvas class="mt-bossbild" width="240" height="240"></canvas>' +
        '<p style="margin:2px 0 4px"><b style="font-size:1.2em">' + bi.name + '</b></p>' +
        '<p>' + bi.ruf + ' ' + bossTut(bi) + ' ' + bi.arten.map(function (a) { return BOSS_TUT[a][1]; }).join('') + '</p>' +
        '<div class="mt-liste">' +
        (bi.mal ? '<div><i>🎖️</i><span>' + bi.ruf + ' war schon da und trägt jetzt <b>' + bossSchmuck(bi.mal).map(function (s) { return SCHMUCK_NAME[s]; }).join(' und ') + '</b>.</span></div>' : '') +
        '<div><i>✨</i><span>Jede Verschmelzung ist ein <b>Treffer</b>. Nach <b>' + G.boss.max + ' Treffern</b> gibt ' + bi.ruf + ' auf.</span></div>' +
        (erst ? '<div><i>⏳</i><span>Die rote Zahl oben am Bild zeigt, nach wie vielen „Neue Münzen“ der nächste Streich kommt.</span></div>' : '') +
        '<div><i>' + wi.th.ssym + '</i><span>Hier wird der Schatz dieser Welt bewacht: <b>' + wi.th.schatz + '</b>. Gewinnst du, kommt er in dein Album.</span></div>' +
        '</div>' + gb('ok', '', 'Los geht’s!', '', '', 'mt-haupt');
      S.gesehen.boss = 1; sichern();
      var b = fenster('boss', html);
      var c = b.querySelector('.mt-bossbild');
      c.style.background = bi.grund;
      try { maleBossFigur(c.getContext('2d', { willReadFrequently: true }), bi.fig, 240, bi.mal); } catch (e) { /* Bild ist nur Schmuck */ }
      tonBoss();
      b._klick = function () { zu(); lage(); };
    }

    /* ---------- Fenster ---------- */
    function zu() {
      if (DLG) {
        if (DLG._stop) DLG._stop();
        var nachZu = DLG._nachZu;
        root.removeChild(DLG); DLG = null; dlgArt = '';
        if (nachZu) setTimeout(nachZu, 60);
      }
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
        S.df = +a.charAt(1); S.nv = NEUHEITEN_V;
        zu(); neuesLevel(1);
      };
    }

    // 14.12. nachts: Wer schon gespielt hat, sieht einmal, was alles dazugekommen ist – mit Knopf zu „Was kommt noch?“
    var NEUHEITEN_V = 1;
    function zeigeNeuheiten(dann) {
      var b = fenster('neuheiten', '<h2>🎉 Das Münz-Türmchen ist gewachsen!</h2><div class="mt-liste">' +
        '<div><i>🗺️</i><span><b>56 Welten</b> mit eigenem Bild – jede Reise zu einer anderen Tageszeit.</span></div>' +
        '<div><i>👑</i><span><b>Alle 20 Level ein Endgegner</b> – 60 verschiedene Tiere, jedes bewacht einen Schatz fürs Album.</span></div>' +
        '<div><i>✨</i><span><b>Über 30 Überraschungen</b> wie Magnet, Backofen, Zauberstab oder Brieftaube – sie kommen nach und nach.</span></div>' +
        '<div><i>🧭</i><span><b>Reisen mit eigenem Motto</b>, Schatz-Truhen, Glücksrad und Jubiläen.</span></div>' +
        '<div><i>🎨</i><span><b>26 Münz-Sorten</b> zum Freischalten mit deinen Sternen.</span></div>' +
        '</div><p class="mt-klein">Es geht bis Level 999.999. Was als Nächstes kommt, siehst du jederzeit unter „⚙ ' + MENUE + '“ → „🔭 Was kommt noch?“.</p>' +
        gb('ausblick', '🔭', 'Was kommt noch?', 'Die nächsten Überraschungen', '›') +
        gb('ok', '', 'Weiterspielen', '', '', 'mt-haupt'));
      b._klick = function (a) { if (a === 'ausblick') { zeigeAusblick(dann); return; } zu(); if (dann) dann(); };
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
        gb('level', '🗺️', 'Level aussuchen', 'Jetzt: Level ' + zahlText(G.lv) + ' · Welt ' + zahlText(welt().nr), '›') +
        gb('ausblick', '🔭', 'Was kommt noch?', 'Die nächsten Überraschungen', '›') +
        gb('turm', '🗼', 'Dein Türmchen', meterText(turmMeter()) + ' hoch', '›') +
        gb('album', '📖', 'Album', albumZahl() + ' von ' + ALLE_THEMEN.length + ' Schätzen · Endgegner-Galerie', '›') +
        gb('erfolge', '🏆', 'Erfolge und Sterne', sterneGesamt() + ' Sterne · Stufe ' + stufe(), '›') +
        gb('ton', S.ton ? '🔊' : '🔇', 'Ton', '', schalter(S.ton)) +
        gb('vib', '📳', 'Vibration', '', schalter(S.vib)) +
        gb('schwer', STUFEN[S.df].sym, 'Schwierigkeit', STUFEN[S.df].name, '›') +
        gb('sorte', IK.muenze, 'Münz-Sorte', sorte.name, '›') +
        gb('bg', symHTML(bg), 'Hintergrund', bg.name, '›') +
        gb('hilfe', '❓', 'So geht’s', '', '›') +
        gb('neu', '🔄', 'Level neu starten', 'Dieses Level noch einmal von vorn') + '<div class="mt-stand"></div>');
      if (vonVorn) vonVorn.fuelle(b.querySelector('.mt-stand'), function (sym, titel, unter) { return gb('stand', sym, titel, unter, '›'); });
      b._klick = function (a, n) {
        if (a === 'heim') { if (!zumStart()) { flush(); sichern(); if (typeof opts.heim === 'function') opts.heim(); } }
        else if (a === 'level') zeigeLevel();
        else if (a === 'turm') zeigeTurm();
        else if (a === 'ausblick') zeigeAusblick();
        else if (a === 'album') zeigeAlbum();
        else if (a === 'sterne') zeigeSterne();
        else if (a === 'erfolge') zeigeErfolge();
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
      var n = sterneGesamt(), html = '<h2>' + (art === 'sorte' ? 'Münz-Sorte' : 'Hintergrund') + '</h2><p class="mt-klein">Du hast ⭐ ' + zahlText(n) + ' Sterne. Mit Sternen schaltest du Neues frei.</p>';
      FREI.forEach(function (f) {
        if (f.art !== art) return;
        var frei2 = n >= f.ab, gew = (art === 'sorte' ? S.sorte : S.bg) === f.id;
        var bildchen = art === 'sorte' ? '<canvas data-sorte="' + f.id + '" width="10" height="10"></canvas>' : '';
        html += '<button type="button" class="mt-gb ' + (gew ? 'mt-gew' : '') + (frei2 ? '' : ' mt-zuu') + '" data-a="' + f.id + '"><i>' + (frei2 ? symHTML(f) : '🔒') + '</i><span>' + f.name +
          '<small>' + (frei2 ? f.text : 'Gibt es ab ' + zahlText(f.ab) + ' Sternen – dir fehlen noch ' + zahlText(f.ab - n)) + '</small></span>' + bildchen + (gew ? '<b>✔</b>' : '') + '</button>';
      });
      var b = fenster('auswahl', html);
      var cs = b.querySelectorAll('canvas[data-sorte]');
      for (var i = 0; i < cs.length; i++) {
        var c = cs[i], rx = 17 * U, ry = rx * 0.8, th = ry * 0.26, w = 2 * rx, d = Math.min(3, window.devicePixelRatio || 1);
        var bw = (w + 4) * 3, bh = 2 * ry + th + 3;
        c.width = bw * d; c.height = bh * d; c.style.width = bw + 'px'; c.style.height = bh + 'px';
        var x = c.getContext('2d', { willReadFrequently: true }); x.scale(d, d);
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
      else { root.classList.remove('mt-bg-' + S.bg); S.bg = f.id; root.classList.add('mt-bg-' + S.bg); SPR = {}; kulMalen(); }
      sichern(); hud(); male();
    }

    function zeigeErfolge() {
      var n = sterneGesamt(), heute = S.tg === tagText(0);
      var html = '<h2>🏆 Erfolge</h2><p><b>⭐ ' + n + ' Sterne · Sammler-Stufe ' + stufe() + '</b></p>' +
        '<div class="mt-fund mt-truhe"><i>' + TRUHE_SVG + '</i><span><b>Tages-Truhe</b><br><small class="mt-klein">' +
        (heute ? 'Für heute schon geholt ✔ – morgen gibt es die nächste.' : 'Wartet auf dich – schaff heute ein Level!') +
        (S.tr > 1 ? '<br>' + S.tr + ' Tage hintereinander gespielt' : '') + '</small></span></div>';
      // Tagesaufgaben
      var T = taHeute();
      html += '<h3 class="mt-erfkopf">📋 Heutige Aufgaben</h3><div class="mt-liste mt-erfliste mt-taliste">';
      T.a.forEach(function (x) {
        var d = TA[x[0]], ok = x[1] >= d[2], pz = Math.max(3, Math.min(100, Math.round(100 * x[1] / d[2])));
        html += '<div' + (ok ? ' class="mt-taok"' : '') + '><i>' + d[0] + '</i><span><b>' + d[1] + '</b>' +
          '<small>' + (ok ? '✔ Geschafft: +' + TA_STERNE + ' ⭐' : x[1] + ' von ' + d[2] + ' · +' + TA_STERNE + ' ⭐') + '</small>' +
          '<u class="mt-erfbar"><s style="width:' + pz + '%"></s></u></span></div>';
      });
      html += '</div><p class="mt-klein">' + (T.b ? 'Alle drei geschafft – morgen gibt es neue Aufgaben! 🎉' : 'Alle drei geschafft: +' + TA_ALLE + ' ⭐ extra.') + '</p>';
      // Fest der Woche
      var F = festHeute(), fn = F.m < FEST_ZIEL.length ? FEST_ZIEL[F.m] : 0, fv = F.m ? FEST_ZIEL[F.m - 1] : 0;
      html += '<h3 class="mt-erfkopf">' + F.sym + ' Fest der Woche: ' + F.name + '</h3>' +
        '<p class="mt-klein mt-links">Sammle ' + F.ding + ' ' + F.sym + ' – jede Verschmelzung zählt 1, jedes geschaffte Level 5 extra. ' + (festRest(F).charAt(0).toUpperCase() + festRest(F).slice(1)) + '.</p>' +
        '<div class="mt-festleiste">' + FEST_ZIEL.map(function (z, i) {
          return '<span' + (i < F.m ? ' class="mt-ok"' : '') + '><b>' + (i < F.m ? '✔' : '+' + FEST_LOHN[i] + ' ⭐') + '</b><small>' + zahlText(z) + '</small></span>';
        }).join('') + '</div>' +
        '<p class="mt-klein mt-links"><b>' + zahlText(F.n) + ' ' + F.ding + '</b>' + (fn ? ' · nächste Belohnung bei ' + zahlText(fn) : ' · alles geholt – nächste Woche kommt ein neues Fest!') + '</p>' +
        (fn ? '<u class="mt-erfbar mt-festbar"><s style="width:' + Math.max(3, Math.round(100 * (F.n - fv) / (fn - fv))) + '%"></s></u>' : '');
      html += '<h3 class="mt-erfkopf">🏆 Abzeichen</h3><div class="mt-liste mt-erfliste">';
      ERFOLGE.forEach(function (e) {
        var w = erfWert(e.id), st = erfStufe(e, w), nz = erfZiel(e, st), vz = st ? erfZiel(e, st - 1) : 0;
        var pz = Math.max(3, Math.min(100, Math.round(100 * (w - vz) / Math.max(1, nz - vz))));
        html += '<div><i>' + erfAbzeichen(e, st) + '</i><span><b>' + e.name + '</b>' + (st ? ' · ' + erfName(st) : '') +
          '<small>' + e.text + ': ' + zahlText(w) + ' · ' + erfName(st + 1) + ' bei ' + zahlText(nz) + '</small>' +
          '<u class="mt-erfbar"><s style="width:' + pz + '%"></s></u></span></div>';
      });
      html += '</div>' + gb('sterne', '⭐', 'Was schalte ich mit Sternen frei?', '', '›') + gb('ok', '', 'Alles klar', '', '', 'mt-haupt');
      var b = fenster('erfolge', html);
      b._klick = function (a) { if (a === 'sterne') zeigeSterne(); else { zu(); lage(); } };
    }

    function zeigeSterne() {
      var n = sterneGesamt(), st = stufe(), bis = st * STERNE_JE_STUFE - n;
      var html = '<h2>Deine Sterne</h2><p><b>⭐ ' + n + ' Sterne · Sammler-Stufe ' + st + '</b></p>' +
        '<p class="mt-klein">Noch ' + bis + (bis === 1 ? ' Stern' : ' Sterne') + ' bis Stufe ' + (st + 1) + '. Jedes Level bringt bis zu 3 Sterne: 3 ohne Turbo, 2 mit 1–2 Turbos, sonst 1.</p>' +
        '<p class="mt-klein">' + TRUHE_SVG + ' Jeden Tag schenkt dir das erste geschaffte Level eine Tages-Truhe mit Bonus-Sternen' +
        (S.tr > 1 ? ' – gerade ' + S.tr + ' Tage hintereinander!' : '.') + '</p><div class="mt-liste">';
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
        '<div><i>🐷</i><span><b>Sparschwein:</b> frisst jede Münze. Bei 10 Stück gibt es eine Regenbogen-Münze.</span></div>' +
        '<div><i>🪨</i><span><b>Felsbrocken</b> bröckeln mit jedem „Neue Münzen“.</span></div>' +
        '<div><i>🔐</i><span><b>Tresor:</b> geht mit der goldenen Schlüssel-Münze auf – drin sind 3 Regenbogen-Münzen.</span></div>' +
        '<div><i>' + IK.kristall + '</i><span><b>Kristall-Level:</b> Verschmilz Münzen in Schalen mit Kristall, bis du alle hast.</span></div>' +
        '<div><i>🍀</i><span><b>Glücksschale:</b> Verschmelzen dort gibt 3 statt 2 neue Münzen.</span></div>' +
        '<div><i>🫧</i><span><b>Seifenblase:</b> platzt beim Verschmelzen in ihrer Schale und schenkt 2 Regenbogen-Münzen.</span></div>' +
        '<div><i>✨</i><span><b>Fleiß-Level:</b> Jede Verschmelzung zählt – so oft, wie oben steht.</span></div>' +
        '<div><i>🐷</i><span><b>Sparschwein-Level:</b> Mach das Sparschwein so oft voll, wie oben steht.</span></div>' +
        '<div><i>🎩</i><span><b>Zauberhut:</b> Verschmilz in seiner Schale – dann zaubert er eine Überraschung.</span></div>' +
        '<div><i>🍯</i><span><b>Honigtopf:</b> Nur hineinlegen, nicht herausnehmen – bis dort verschmolzen wird oder der Honig weggetropft ist.</span></div>' +
        '<div><i>🧲</i><span><b>Magnet-Schale:</b> Bei jedem „Neue Münzen“ zieht der Magnet passende Münzen aus anderen Schalen zu sich.</span></div>' +
        '<div><i>🎉</i><span><b>Jubiläum:</b> Jedes 100. Level wird gefeiert – mit Bonus-Sternen. Bei 1.000, 10.000 und 100.000 gibt es richtig viele.</span></div>' +
        '<div><i>🗂️</i><span><b>Sortier-Level:</b> Mehrere Schalen gleichzeitig sortieren – in jeder mindestens 6 gleiche Münzen.</span></div>' +
        '<div><i>🗝️</i><span><b>Drei Truhen:</b> Ab Level 525 gibt es alle 50 Level eine Bonus-Runde – such dir eine Truhe aus.</span></div>' +
        '<div><i>🪄</i><span><b>Zauberstab:</b> Steht „Los!“ auf dem Schild: erst eine Schale antippen, dann den Zauberstab – ihre oberen Münzen werden eine Zahl größer.</span></div>' +
        '<div><i>⚖️</i><span><b>Tauschwaage:</b> Steht „Los!“ auf dem Schild: erst eine andere Schale antippen, dann die Waage – die oberen Münzen der beiden Schalen tauschen den Platz.</span></div>' +
        '<div><i>🧪</i><span><b>Zaubertrank:</b> Steht „Los!“ auf dem Schild, tippe ihn an – alle Münzen seiner Schale bekommen die Zahl der obersten.</span></div>' +
        '<div><i>🌠</i><span><b>Sternschnuppe:</b> Steht „Los!“ auf dem Schild, tippe sie an – sofort kommen neue Münzen, alle mit der Zahl oben in ihrer Schale.</span></div>' +
        '<div><i>🕊️</i><span><b>Brieftaube:</b> Leg Münzen in die Post-Schale – bei jedem zweiten „Neue Münzen“ bringt die Taube sie dorthin, wo oben dieselbe Zahl liegt.</span></div>' +
        '<div><i>🦎</i><span><b>Chamäleon:</b> Färbt die oberen Münzen in seiner Schale passend zu den anderen um – seine Farbe verrät, in welche.</span></div>' +
        '<div><i>🎲</i><span><b>Glückswürfel:</b> Steht „Los!“ auf dem Schild, tippe drauf und würfle – jede Zahl bringt etwas Gutes.</span></div>' +
        '<div><i>🔧</i><span><b>Kurbel-Schale:</b> Tippe auf die Kurbel – die unterste Münze kommt nach oben. Die goldenen Punkte zeigen, wie oft noch.</span></div>' +
        '<div><i>🦋</i><span><b>Schmetterling:</b> Verschmilz ein paar Mal Münzen – dann schlüpft er und macht die kleinsten Münzen eine Zahl größer.</span></div>' +
        '<div><i>🔮</i><span><b>Kristallkugel:</b> Durchsichtige Münzen zeigen, was beim nächsten „Neue Münzen“ wohin fällt.</span></div>' +
        '<div><i>🎵</i><span><b>Spieluhr:</b> Leg ein paar Mal Münzen hinein – dann spielt sie eine Melodie und legt gleiche Münzen zusammen.</span></div>' +
        '<div><i>🌻</i><span><b>Sonnenblume:</b> Jede Verschmelzung gießt sie. Blüht sie auf, gibt es 2 Regenbogen-Münzen.</span></div>' +
        '<div><i>🪞</i><span><b>Zauberspiegel:</b> Legt nach ein paar „Neue Münzen“ eine Kopie der obersten Münze dazu – eine Münze mehr, geschenkt.</span></div>' +
        '<div><i>🔄</i><span><b>Wende-Schale:</b> Dreht sich nach ein paar „Neue Münzen“ einmal um – was unten lag, liegt dann oben.</span></div>' +
        '<div><i>💞</i><span><b>Herz-Schalen:</b> Verschmelzen in der einen macht die obersten Münzen der anderen eine Zahl größer.</span></div>' +
        '<div><i>🔥</i><span><b>Backofen:</b> Was oben in seiner Schale liegt, wird nach ein paar „Neue Münzen“ eine Zahl größer gebacken.</span></div>' +
        '<div><i>🐞</i><span><b>Glückskäfer:</b> Landet manchmal auf einer Schale – antippen, dann gibt es ein Geschenk.</span></div>' +
        '<div><i>🧩</i><span><b>Knobel-Level:</b> Keine neuen Münzen – sortiere, was da ist. Zurück kostet dort nichts.</span></div>' +
        '<div><i>⛲</i><span><b>Wunschbrunnen:</b> 3 gleiche Münzen hinein – eine Münze, die eine Zahl größer ist, kommt heraus. 3 Wünsche.</span></div>' +
        '<div><i>🐣</i><span><b>Küken-Rettung:</b> Räum die Schalen mit einem Küken ganz leer – dann hüpft es heraus.</span></div>' +
        '<div><i>🚀</i><span><b>Raketen-Schale:</b> Verschmilz in ihr – dann springen die Münzen gleich 2 Zahlen höher.</span></div>' +
        '<div><i>🎯</i><span><b>Auftrags-Level:</b> Bastle mehrmals eine große Münze – ab welcher Zahl und wie oft, steht oben in der Leiste.</span></div>' +
        '<div><i>🧺</i><span><b>Liefer-Level:</b> Der Bestell-Korb wünscht sich eine Zahl – leg ihm 10 solche Münzen hinein, so oft, wie oben steht.</span></div>' +
        '<div><i>' + TRUHE_SVG + '</i><span><b>Tages-Truhe:</b> Das erste geschaffte Level am Tag schenkt Bonus-Sterne. Spielst du mehrere Tage hintereinander, wird sie größer.</span></div>' +
        '<div><i>🎡</i><span><b>Glücksrad:</b> Besiegst du einen Endgegner zum ersten Mal, darfst du einmal drehen – für Bonus-Sterne.</span></div>' +
        '<div><i>🎪</i><span><b>Fest der Woche:</b> Jede Woche ein anderes Fest – sammle beim Spielen Tulpen, Popcorn, Muscheln … und hol dir bis zu 50 ⭐. Zu finden unter „Erfolge“.</span></div>' +
        '<div><i>📋</i><span><b>Tagesaufgaben:</b> Jeden Tag 3 neue kleine Aufgaben – je +2 ⭐, alle drei zusammen +3 ⭐ extra. Zu finden unter „Erfolge“.</span></div>' +
        '<div><i>🏆</i><span><b>Erfolge:</b> Sammle Abzeichen in Bronze, Silber, Gold und immer höheren Stufen – zu finden unter „Erfolge“.</span></div>' +
        '<div><i>👑</i><span><b>Endgegner:</b> Am Ende jeder Welt (alle 20 Level) wartet einer. Jede Verschmelzung trifft ihn. Besiegt, gibt er seinen Schatz her.</span></div>' +
        '<div><i>🗼</i><span><b>Dein Türmchen</b> wächst mit jedem Level einen Meter – schaffst du es bis ins Weltall?</span></div>' +
        '</div>' + gb('ok', '', 'Verstanden', '', '', 'mt-haupt'));
      b._klick = function () { zu(); lage(); };
    }

    // 14.12.: Level aussuchen = Reisekarte. Eine Reise hat 32 Welten zu je 20 Leveln; danach beginnt die nächste Reise
    // (gleiche Welten zu einer anderen Tageszeit, schönere Schatz-Ausgabe). Bis Level 999.999 sind das über 2.000 Reisen.
    var kachelBilder = {};
    function kachelBild(w) { // kleines Bild der Welt für die Kachel (wird gemerkt)
      var info = weltInfo(w * WELT_LEN + 1), key = info.th.id + '_' + info.zeit + '_' + info.deko;
      if (kachelBilder[key]) return kachelBilder[key];
      var gw = 206, gh = 406, c = document.createElement('canvas'), x;
      c.width = gw; c.height = gh; x = c.getContext('2d', { willReadFrequently: true });
      x.scale(0.5, 0.5);
      try { maleKulisse(x, 412, 812, info); } catch (e) { x.fillStyle = '#3a2a6a'; x.fillRect(0, 0, 412, 812); }
      return (kachelBilder[key] = c);
    }
    function weltSterne(w) { var n = 0, a = w * WELT_LEN + 1; for (var i = a; i < a + WELT_LEN; i++) n += stGet(i); return n; }
    function zeigeLevel(arg) {
      if (arg == null) arg = { w: weltNr(G.lv) };
      if (arg.r != null) { zeigeReise(arg.r); return; }
      var w = Math.max(0, Math.min(weltNr(S.max), arg.w)), wi = weltInfo(w * WELT_LEN + 1), a = w * WELT_LEN + 1, bi = bossInfo(a + WELT_LEN - 1);
      var html = '<h2>' + wi.th.sym + ' ' + wi.name + '</h2>' +
        '<div class="mt-reise"><button type="button" data-a="w' + (w - 1) + '"' + (w > 0 ? '' : ' disabled') + ' aria-label="Welt davor">◀</button>' +
        '<b>Welt ' + zahlText(wi.nr) + '<br><small class="mt-klein">⭐ ' + weltSterne(w) + ' von ' + WELT_LEN * 3 + '</small></b>' +
        '<button type="button" data-a="w' + (w + 1) + '"' + (w < weltNr(S.max) ? '' : ' disabled') + ' aria-label="Nächste Welt">▶</button></div>' +
        '<div class="mt-lvls">';
      for (var i = a; i < a + WELT_LEN && i <= MAX_LV; i++) {
        var s = stGet(i), offen = i <= S.max, boss = istBoss(i);
        html += '<button type="button" class="mt-lv' + (i === G.lv ? ' mt-gew' : '') + '" data-a="' + i + '"' + (offen ? '' : ' disabled') + '>' +
          (boss ? '👑' : '<span' + (i >= 10000 ? ' class="mt-z5"' : i >= 1000 ? ' class="mt-z4"' : '') + '>' + i + '</span>') + '<small>' + (offen ? (s ? '★★★'.slice(0, s) : '') + (mdGet(i) ? '🏅' : '') : '🔒') + '</small></button>';
      }
      var ende = Math.min(MAX_LV, a + WELT_LEN - 1);   // 15.12. nachts: die letzte Welt endet bei 999.999 – dort gibt es keinen Endgegner mehr
      html += '</div><p class="mt-klein">' + (ende === a + WELT_LEN - 1 ? '👑 = Endgegner ' + bi.name + ' · ' : '') + 'Level ' + zahlText(a) + '–' + zahlText(ende) + '</p>' +
        gb('karte', '🗺️', 'Alle Welten', 'Reisekarte mit allen Welten', '›');
      var b = fenster('level', html);
      b._klick = function (x) {
        if (x === 'karte') { zeigeReise(Math.floor(w / THEMEN.length)); return; }
        if (x.charAt(0) === 'w') { zeigeLevel({ w: +x.slice(1) }); return; }
        var lv = +x; if (!(lv > 0) || lv > S.max) return;
        zu(); if (lv !== G.lv || G.won) neuesLevel(lv); else lage();
      };
    }
    function zeigeReise(r) {
      var maxW = weltNr(S.max), maxR = Math.floor(maxW / THEMEN.length);
      r = Math.max(0, Math.min(maxR, r | 0));
      var w0 = r * THEMEN.length, info0 = weltInfo(w0 * WELT_LEN + 1), moK = reiseMotto(w0 * WELT_LEN + 1);
      var html = '<h2>🗺️ Reisekarte</h2>' +
        '<div class="mt-reise"><button type="button" data-a="r' + (r - 1) + '"' + (r > 0 ? '' : ' disabled') + ' aria-label="Reise davor">◀</button>' +
        '<b>Reise ' + (r + 1) + '<br><small class="mt-klein">' + ZEIT_KURZ[info0.zeit] + (info0.deko ? ' · ' + DEKO_KURZ[info0.deko] : '') + ' · Schätze in ' + AUSGABE[Math.min(4, r)] + (moK ? '<br>' + moK.sym + ' ' + moK.name : '') + '</small></b>' +
        '<button type="button" data-a="r' + (r + 1) + '"' + (r < maxR ? '' : ' disabled') + ' aria-label="Nächste Reise">▶</button></div>' +
        '<div class="mt-welten">';
      for (var w = w0; w < w0 + THEMEN.length; w++) {
        var wi = weltInfo(w * WELT_LEN + 1), zuu = w > maxW, besiegt = stGet((w + 1) * WELT_LEN) > 0;
        html += '<button type="button" class="mt-wk' + (w === weltNr(G.lv) ? ' mt-gew' : '') + (zuu ? ' mt-zuu' : '') + '" data-a="w' + w + '"' + (zuu ? ' disabled' : '') + '>' +
          '<canvas data-w="' + w + '" width="184" height="116"></canvas><span>Welt ' + zahlText(wi.nr) + '<small>' + wi.th.name + '</small></span>' +
          '<i>' + (zuu ? '🔒' : besiegt ? '👑' : wi.th.sym) + '</i></button>';
      }
      html += '</div><div class="mt-sprung"><label for="mt-spr">Zu Level</label><input id="mt-spr" type="number" inputmode="numeric" min="1" max="' + S.max + '" placeholder="1 – ' + S.max + '"><button type="button" data-a="spring">Los ▶</button></div>' +
        '<p class="mt-klein">Erreicht: Level ' + S.max.toLocaleString('de-DE') + '.<br>Nach ' + THEMEN.length + ' Welten beginnt die nächste Reise – zu einer anderen Tageszeit, mit Herbstlaub, Schnee oder Lampions im Bild, neuen Endgegnern und einem eigenen Motto. Ab Reise 5 tauchen außerdem 8 ganz neue Welten auf, ab Reise 7 und ab Reise 9 je noch einmal 8.' +
        (moK ? '<br>Diese Reise: <b>' + moK.sym + ' ' + moK.name + '</b> – ' + moK.txt : '') + '</p>' +
        gb('ausblick', '🔭', 'Was kommt noch?', 'Die nächsten Überraschungen', '›');
      var b = fenster('karte', html);
      var cs = b.querySelectorAll('canvas[data-w]');
      for (var i = 0; i < cs.length; i++) {
        var c = cs[i], src = kachelBild(+c.getAttribute('data-w')), x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(src, 0, src.height * 0.3, src.width, src.width * 116 / 184, 0, 0, 184, 116);   // Mittelstück der Welt
      }
      var akt = b.querySelector('.mt-wk.mt-gew'); if (akt && akt.scrollIntoView) akt.scrollIntoView({ block: 'nearest' });
      var inp = b.querySelector('#mt-spr');
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') b._klick('spring'); });
      b._klick = function (x) {
        if (x === 'ausblick') { zeigeAusblick(); return; }
        if (x.charAt(0) === 'r') { zeigeReise(+x.slice(1)); return; }
        if (x.charAt(0) === 'w') { zeigeLevel({ w: +x.slice(1) }); return; }
        if (x === 'spring') {
          var lv = Math.floor(+inp.value);
          if (!(lv >= 1)) { hinweis('Gib eine Level-Zahl ein, zum Beispiel ' + Math.max(1, Math.floor(S.max / 2)) + '.'); return; }
          if (lv > S.max) { hinweis('Höchstes Level bisher: ' + S.max + ' – weiter geht es noch nicht.', 3800); inp.value = S.max; return; }
          zu(); neuesLevel(lv);
        }
      };
    }

    // 14.12. nachts: „Was kommt noch?“ – die nächsten Überraschungen auf einen Blick, damit man sieht: es kommt immer wieder Neues
    function ausblickListe(ab) {
      var L2 = [], k, n, rl = THEMEN.length * WELT_LEN;
      for (k in NEU) if (NEU_TEXT[k] && NEU[k] > ab) L2.push({ lv: NEU[k], sym: NEU_TEXT[k][0], t: 'Neu: ' + NEU_TEXT[k][1], neu: 1 });
      var nb = Math.ceil((ab + 1) / WELT_LEN) * WELT_LEN;
      if (nb <= MAX_LV) { var bi = bossInfo(nb), wb = weltInfo(nb); L2.push({ lv: nb, sym: '👑', t: 'Endgegner ' + bi.name, txt: 'Sein Schatz: ' + wb.th.ssym + ' ' + wb.th.schatz }); }
      var nw = (weltNr(ab) + 1) * WELT_LEN + 1;
      for (n = 0; n < 2 && nw <= MAX_LV; n++, nw += WELT_LEN) {
        var wi = weltInfo(nw), ganzNeu = wi.th.neu && wi.reise === neuWeltReise(wi.th);
        L2.push({ lv: nw, sym: wi.th.sym, t: 'Welt ' + zahlText(wi.nr) + ': ' + wi.name, txt: ganzNeu ? '✨ Ganz neue Welt!' : '', neu: ganzNeu ? 1 : 0 });
      }
      for (n = 1; n <= 2; n++) {
        var rs = (Math.floor((ab - 1) / rl) + n) * rl + 1; if (rs > MAX_LV) break;
        var ri = weltInfo(rs), mo = reiseMotto(rs);
        L2.push({ lv: rs, sym: '🧭', t: 'Reise ' + (ri.reise + 1) + ' beginnt', txt: ZEIT_KURZ[ri.zeit] + (ri.deko ? ' · ' + DEKO_KURZ[ri.deko] : '') + (mo ? ' · ' + mo.sym + ' ' + mo.name : '') + ' · Schätze in ' + ri.ausgabe });
      }
      var nj = Math.ceil((ab + 1) / 100) * 100, nt = Math.ceil((ab + 1) / 1000) * 1000;
      if (nj <= MAX_LV) L2.push({ lv: nj, sym: nj % 1000 ? '🎉' : '🏆', t: jubName(nj), txt: '+' + jubLohn(nj) + ' ⭐ Jubiläums-Sterne' });
      if (nt !== nj && nt <= MAX_LV) L2.push({ lv: nt, sym: '🏆', t: jubName(nt), txt: '+' + jubLohn(nt) + ' ⭐ Jubiläums-Sterne' });
      L2.sort(function (a, b) { return a.lv - b.lv || (b.neu | 0) - (a.neu | 0); });
      return L2;
    }
    function zeigeAusblick(dann) {
      var ab = S.max, L2 = ausblickListe(ab).slice(0, 9), fr = naechstesFrei();
      var html = '<h2>🔭 Was kommt noch?</h2><p>Du bist bis Level <b>' + zahlText(ab) + '</b> gekommen.<br>Das wartet als Nächstes auf dich:</p><div class="mt-turmliste">';
      L2.forEach(function (e, i) {
        html += '<div class="' + (i ? (e.neu ? 'mt-kommtneu' : 'mt-kommt') : 'mt-jetzt') + '"><i>' + e.sym + '</i><span>' + e.t +
          (e.txt ? '<br><small class="mt-klein">' + e.txt + '</small>' : '') +
          (i ? '' : '<br><small class="mt-klein">noch ' + zahlText(e.lv - ab) + ' Level</small>') + '</span><b>Level ' + zahlText(e.lv) + '</b></div>';
      });
      html += '</div>' + (fr ? '<p class="mt-klein">🎨 Als Nächstes freischalten: <b>' + fr.name + '</b> – noch ' + zahlText(fr.ab - sterneGesamt()) + ' ⭐</p>' : '') +
        '<p class="mt-klein">… und danach geht es immer weiter: neue Reisen, neue Endgegner, Schätze und Jubiläen – bis Level 999.999.</p>' +
        gb('ok', '', 'Weiterspielen', '', '', 'mt-haupt');
      var b = fenster('ausblick', html);
      b._klick = function () { zu(); lage(); if (typeof dann === 'function') dann(); };
    }
    // 14.12.: Dein Türmchen wächst mit jedem Level einen Meter – mit Meilensteinen von der Giraffe bis zum Weltall
    function zeigeTurm() {
      var m = turmMeter(), nx = turmNaechstes(m), html = '<h2>🗼 Dein Türmchen</h2>' +
        '<p>Jedes geschaffte Level legt einen Meter drauf.<br>Dein Türmchen ist jetzt <b>' + meterText(m) + '</b> hoch.</p><div class="mt-turmliste">';
      TURM.forEach(function (t) {
        var da = m >= t[0], jetzt2 = nx && nx[0] === t[0];
        html += '<div class="' + (da ? 'mt-da' : jetzt2 ? 'mt-jetzt' : 'mt-fern') + '"><i>' + t[1] + '</i><span>' + t[2].charAt(0).toUpperCase() + t[2].slice(1) +
          (jetzt2 ? '<br><small class="mt-klein">noch ' + meterText(t[0] - m) + '</small>' : '') + '</span><b>' + (da ? '✔ ' : '') + meterText(t[0]) + '</b></div>';
      });
      html += '</div>' + gb('ok', '', 'Weiter bauen', '', '', 'mt-haupt');
      var b = fenster('turm', html);
      var akt = b.querySelector('.mt-jetzt'); if (akt && akt.scrollIntoView) akt.scrollIntoView({ block: 'center' });
      b._klick = function () { zu(); lage(); };
    }
    // 14.12.: Schatz-Album – jeder Endgegner bewacht den Schatz seiner Welt, auf jeder Reise in einer schöneren Ausgabe
    // 14.12. nachts: Endgegner-Galerie – alle Tiere der zwölf Familien; wen man schon besiegt hat, sieht man in Farbe, die anderen als Schattenriss
    function galerieDaten() {
      var zahl = {}, erst = {}, s, w, lv;
      for (s = 0; s < BOSS_SAETZE.length; s++) BOSS_ART.forEach(function (a, ai) {
        for (w = s * THEMEN.length; w < (s + 1) * THEMEN.length; w++) if (w % 5 === ai) { erst[BOSS_SAETZE[s][a]] = { lv: (w + 1) * WELT_LEN, s: s }; break; }
      });
      for (lv = WELT_LEN; lv < S.max; lv += WELT_LEN) {
        w = weltNr(lv);
        var f = BOSS_SAETZE[Math.floor(w / THEMEN.length) % BOSS_SAETZE.length][BOSS_ART[w % 5]];
        zahl[f] = (zahl[f] | 0) + 1;
      }
      return { zahl: zahl, erst: erst };
    }
    function zeigeGalerie() {
      var D = galerieDaten(), liste = Object.keys(D.erst).sort(function (a, b) { return D.erst[a].lv - D.erst[b].lv; }), n = 0, html = '';
      liste.forEach(function (f) {
        var z = D.zahl[f] | 0, art = BOSS_NAMEN[f][0].split(' ').slice(0, -1).join(' ');
        if (z) n++;
        html += '<div class="mt-schatz' + (z ? ' mt-ed' + Math.min(4, D.erst[f].s) : ' mt-zuu') + '"><canvas width="132" height="132" data-f="' + f + '"></canvas>' + (z ? art : '???') +
          '<small>' + (z ? z + '× besiegt' : 'ab Level ' + zahlText(D.erst[f].lv)) + '</small></div>';
      });
      var b = fenster('album', '<h2>📖 Album</h2><div class="mt-reiter"><button type="button" data-a="sch">📖 Schätze</button><button type="button" class="mt-an" data-a="gal">👑 Endgegner</button></div>' +
        '<p><b>' + n + ' von ' + liste.length + ' Endgegnern besiegt</b></p>' +
        '<p class="mt-klein">Jede Reise bringt neue Endgegner-Tiere. Wen du schon besiegt hast, siehst du hier in Farbe – die anderen warten noch als Schattenriss auf dich.</p>' +
        '<div class="mt-album mt-galerie">' + html + '</div>' + gb('ok', '', 'Schön!', '', '', 'mt-haupt'));
      [].forEach.call(b.querySelectorAll('canvas[data-f]'), function (c) {
        var f = c.getAttribute('data-f'), x = c.getContext('2d', { willReadFrequently: true });
        try {
          maleBossFigur(x, f, 132);
          if (D.zahl[f]) c.style.background = BOSS_GRUND[D.erst[f].s ? 1 + (D.erst[f].s - 1) % 4 : 0];
          else { x.globalCompositeOperation = 'source-in'; x.fillStyle = 'rgba(74,62,120,.5)'; x.fillRect(0, 0, 132, 132); x.globalCompositeOperation = 'source-over'; }
        } catch (e) { /* Bild ist nur Schmuck */ }
      });
      b._klick = function (a) { if (a === 'sch') { zeigeAlbum(); return; } if (a === 'gal') return; zu(); lage(); };
    }
    function zeigeAlbum() {
      if (!(S.al instanceof Array)) S.al = [];
      var n = 0, html = '';
      ALLE_THEMEN.forEach(function (th, i) {
        var st = S.al[i] | 0; if (st) n++;
        html += '<div class="mt-schatz' + (st ? ' mt-ed' + Math.min(4, st - 1) : ' mt-zuu') + '"><i>' + th.ssym + '</i>' + (st ? th.schatz : '???') +
          '<small>' + (st ? AUSGABE[Math.min(4, st - 1)] : th.sym + ' ' + th.name + (th.neu && S.max < neuWeltAb(i - THEMEN.length) ? ' · ab Level ' + zahlText(neuWeltAb(i - THEMEN.length)) : '')) + '</small></div>';
      });
      var b = fenster('album', '<h2>📖 Album</h2><div class="mt-reiter"><button type="button" class="mt-an" data-a="sch">📖 Schätze</button><button type="button" data-a="gal">👑 Endgegner</button></div>' +
        '<p><b>' + n + ' von ' + ALLE_THEMEN.length + ' Schätzen</b></p>' +
        '<p class="mt-klein">Jeder Endgegner bewacht den Schatz seiner Welt. Auf jeder neuen Reise gibt es ihn in einer schöneren Ausgabe: Bronze, Silber, Gold, Diamant und Regenbogen.</p>' +
        '<div class="mt-album">' + html + '</div>' + gb('ok', '', 'Schön!', '', '', 'mt-haupt'));
      b._klick = function (a) { if (a === 'gal') { zeigeGalerie(); return; } if (a === 'sch') return; zu(); lage(); };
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

    // 14.12. abends: Glücksrad – wer einen Endgegner zum ersten Mal besiegt, darf einmal drehen (Bonus-Sterne, alle 20 Level, endlos)
    var RAD = [1, 3, 2, 5, 1, 2, 3, 10], RAD_GEW = [2, 2, 2, 2, 2, 2, 2, 1];
    var RAD_FARBE = ['#4a9ae9', '#e9584a', '#5cc24a', '#a66be0', '#2fb8a8', '#f28a2e', '#f07aa8', '#f5c23a'];
    function maleRad(cv, rot) {
      var x = cv.getContext('2d'), d = cv._d, S2 = cv.width / d, r = S2 / 2 - 4, cx = S2 / 2, cy = S2 / 2 + 6, seg = 6.2832 / RAD.length, i;
      x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, S2, S2 + 12);
      // äußerer Goldring mit Lämpchen
      var g = x.createLinearGradient(0, cy - r, 0, cy + r); g.addColorStop(0, '#fff0a0'); g.addColorStop(0.5, '#e0a428'); g.addColorStop(1, '#8a5a10');
      x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.fillStyle = g; x.fill();
      for (i = 0; i < 16; i++) { var la = i * 6.2832 / 16; x.beginPath(); x.arc(cx + Math.cos(la) * (r - 5), cy + Math.sin(la) * (r - 5), 2.6, 0, 6.2832); x.fillStyle = i % 2 ? '#fff8d8' : '#ffd24a'; x.fill(); }
      var ri = r - 11;
      x.save(); x.translate(cx, cy); x.rotate(rot);
      for (i = 0; i < RAD.length; i++) {
        var a0 = -Math.PI / 2 + i * seg, a1 = a0 + seg;
        var sg = x.createRadialGradient(0, 0, ri * 0.2, 0, 0, ri);
        sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.18, RAD_FARBE[i]); sg.addColorStop(1, RAD_FARBE[i]);
        x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, ri, a0, a1); x.closePath(); x.fillStyle = sg; x.fill();
        x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 2; x.stroke();
        // Zahl + Stern, nach außen gelesen
        x.save(); x.rotate(a0 + seg / 2 + Math.PI / 2);
        x.font = '900 ' + Math.round(ri * (RAD[i] >= 10 ? 0.2 : 0.22)) + 'px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.lineWidth = 4; x.strokeStyle = 'rgba(40,20,60,.75)'; x.strokeText('+' + RAD[i], 0, -ri * 0.62); x.fillStyle = '#fff'; x.fillText('+' + RAD[i], 0, -ri * 0.62);
        x.beginPath();
        for (var k = 0; k < 10; k++) { var sa = -Math.PI / 2 + k * Math.PI / 5, sr = k % 2 ? ri * 0.045 : ri * 0.1; x.lineTo(Math.cos(sa) * sr, -ri * 0.36 + Math.sin(sa) * sr); }
        x.closePath(); x.fillStyle = '#ffd84a'; x.fill(); x.strokeStyle = '#9a5806'; x.lineWidth = 1.2; x.stroke();
        x.restore();
      }
      x.restore();
      // Nabe
      g = x.createRadialGradient(cx - 5, cy - 6, 2, cx, cy, ri * 0.18); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.6, '#f2be38'); g.addColorStop(1, '#9a6a10');
      x.beginPath(); x.arc(cx, cy, ri * 0.17, 0, 6.2832); x.fillStyle = g; x.fill(); x.strokeStyle = '#7a4a08'; x.lineWidth = 2; x.stroke();
      // Zeiger oben (steht still)
      x.beginPath(); x.moveTo(cx - 13, 2); x.lineTo(cx + 13, 2); x.lineTo(cx, 30); x.closePath();
      g = x.createLinearGradient(cx - 13, 0, cx + 13, 0); g.addColorStop(0, '#fff3b0'); g.addColorStop(1, '#c98a12');
      x.fillStyle = g; x.fill(); x.strokeStyle = '#6a3a04'; x.lineWidth = 2; x.lineJoin = 'round'; x.stroke();
    }
    function tonTick() { if (bereit()) osz('triangle', 1900, AC.currentTime, 0.025, 0.03); }
    function zeigeRad() {
      var bi = bossInfo(G.lv);
      var b = fenster('rad', '<h2 class="mt-band">Glücksrad</h2><div class="mt-siegin">' +
        '<p><b>' + bi.name + '</b> ist besiegt – zur Belohnung darfst du einmal am Glücksrad drehen!</p>' +
        '<div class="mt-rad"><canvas class="mt-radcv"></canvas></div><p class="mt-radtxt">&nbsp;</p>' +
        gb('drehen', '', 'Drehen!', '', '', 'mt-haupt') + '</div>', true);
      b.classList.add('mt-siegbox');
      var cv = b.querySelector('.mt-radcv'), gr = Math.round(Math.min(250, root.clientWidth * 0.62, root.clientHeight * 0.36));
      cv._d = Math.max(1, Math.min(window.devicePixelRatio || 1, 2.5));
      cv.width = Math.round(gr * cv._d); cv.height = Math.round((gr + 12) * cv._d); cv.style.width = gr + 'px'; cv.style.height = (gr + 12) + 'px';
      maleRad(cv, 0);
      var gedreht = false;
      b._klick = function (a, knopf) {
        if (a === 'weiter') { zeigeSieg(); return; }
        if (a !== 'drehen' || gedreht) return;
        gedreht = true; knopf.disabled = true; knopf.style.opacity = '.55';
        // Ergebnis zuerst auslosen, dann so drehen, dass der Zeiger genau dort stehen bleibt
        var sum = 0, i, w = Math.random() * RAD_GEW.reduce(function (s, v) { return s + v; }, 0), idx = 0;
        for (i = 0; i < RAD.length; i++) { sum += RAD_GEW[i]; if (w < sum) { idx = i; break; } }
        var seg = 6.2832 / RAD.length, ziel = 6.2832 * 5 + (6.2832 - (idx + 0.5) * seg) + (Math.random() - 0.5) * seg * 0.6;
        var dauer = redMo ? 900 : 4200, t0 = jetzt(), letzt = 0;
        // Sterne sofort gutschreiben (nur einmal drehen – und nichts geht verloren, falls die Seite beim Drehen neu lädt)
        var n = RAD[idx];
        G.rad = 0; S.bs = (S.bs | 0) + n; sumCache = -1;
        var nachher = sterneGesamt();
        FREI.forEach(function (f) { if (f.ab <= nachher && f.ab > (S.fz | 0) && neuFrei.length < 2 && neuFrei.indexOf(f) < 0) { neuFrei.push(f); S.fz = f.ab; } });
        sichern();
        var erledigt = false;
        setTimeout(function () { if (!erledigt && !tot) fertig(); }, dauer + 600); // Sicherung, falls der Bildschirm keine Bilder malt
        function fertig() {
          if (erledigt) return; erledigt = true;
          maleRad(cv, ziel);
          b.querySelector('.mt-radtxt').innerHTML = n >= 10 ? '🎉 <b>Volltreffer: +' + n + ' ⭐!</b>' : '<b>+' + n + ' ⭐ für dich!</b>';
          tonGlueck(); vib([20, 40, 20]); if (n >= 10) konfetti(DLG);
          knopf.outerHTML = gb('weiter', '', 'Weiter ▶', '', '', 'mt-haupt');
        }
        if (document.hidden) { fertig(); return; }
        (function lauf() {
          if (tot || erledigt) return;
          var p = Math.min(1, (jetzt() - t0) / dauer), e = 1 - Math.pow(1 - p, 3), rot = ziel * e;
          var nr = Math.floor((rot + seg / 2) / seg); if (nr !== letzt) { letzt = nr; tonTick(); }
          maleRad(cv, rot);
          if (p < 1 && !document.hidden) requestAnimationFrame(lauf); else fertig();
        })();
      };
    }

    // 14.12. nachts: Bonus-Runde „Drei Truhen“ – such dir eine aus! Darin liegen +3, +5 oder +12 Sterne.
    // Danach gehen auch die anderen beiden auf, damit man sieht, was drin gewesen wäre.
    function maleTruhe(cv, auf, n, gross) {
      var x = cv.getContext('2d'), d = cv._d, W = cv.width / d, H = cv.height / d, g, k;
      x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H);
      var bw = W * 0.86, bh = H * 0.29, bx = (W - bw) / 2, by = H * 0.64, lh = H * 0.18, cx = W / 2;
      function gold(y0, y1) { var gg = x.createLinearGradient(0, y0, 0, y1); gg.addColorStop(0, '#fff3b0'); gg.addColorStop(0.45, '#f0b62e'); gg.addColorStop(1, '#8a5a0c'); return gg; }
      x.fillStyle = 'rgba(0,0,0,.32)'; x.beginPath(); x.ellipse(cx, by + bh + H * 0.02, bw * 0.56, H * 0.045, 0, 0, 6.2832); x.fill();
      if (auf > 0) { // goldener Schein aus der offenen Truhe
        g = x.createRadialGradient(cx, by, 2, cx, by, W * 0.62);
        g.addColorStop(0, 'rgba(255,244,170,' + (0.95 * auf) + ')'); g.addColorStop(0.45, 'rgba(255,200,60,' + (0.4 * auf) + ')'); g.addColorStop(1, 'rgba(255,190,40,0)');
        x.fillStyle = g; x.fillRect(0, 0, W, H);
      }
      if (auf >= 0.5) { // offen: der Deckel ist nach hinten geklappt – man sieht seine Innenseite
        var oa = Math.min(1, (auf - 0.5) * 2), ob = by - H * 0.03, ot = ob - lh * (0.55 + 0.6 * oa);
        var offenD = function () { x.beginPath(); x.moveTo(bx + bw * 0.02, ob); x.lineTo(bx - bw * 0.03, ot + lh * 0.3); x.quadraticCurveTo(cx, ot - lh * 0.4, bx + bw * 1.03, ot + lh * 0.3); x.lineTo(bx + bw * 0.98, ob); x.closePath(); };
        offenD(); g = x.createLinearGradient(0, ot, 0, ob); g.addColorStop(0, '#6a3812'); g.addColorStop(1, '#2e1504');
        x.fillStyle = g; x.fill(); x.strokeStyle = '#3e1e06'; x.lineWidth = 1.5; x.stroke();
        x.save(); offenD(); x.clip(); x.fillStyle = gold(ot - lh * 0.4, ob); [0.12, 0.8].forEach(function (f) { x.fillRect(bx + bw * f, ot - lh, bw * 0.08, ob - ot + lh * 2); }); x.restore();
        x.beginPath(); x.moveTo(bx - bw * 0.03, ot + lh * 0.3); x.quadraticCurveTo(cx, ot - lh * 0.4, bx + bw * 1.03, ot + lh * 0.3);
        x.strokeStyle = gold(ot - lh * 0.4, ot + lh * 0.3); x.lineWidth = Math.max(2, H * 0.022); x.stroke();
      }
      // Körper: Holzbretter, Goldbeschläge, Schloss
      g = x.createLinearGradient(0, by, 0, by + bh); g.addColorStop(0, '#b8742f'); g.addColorStop(0.5, '#8a4f1c'); g.addColorStop(1, '#5a2e0b');
      rundRecht(x, bx, by, bw, bh, 3, 7); x.fillStyle = g; x.fill(); x.strokeStyle = '#3e1e06'; x.lineWidth = 1.5; x.stroke();
      x.strokeStyle = 'rgba(55,26,5,.55)'; x.lineWidth = 1;
      for (k = 1; k < 3; k++) { x.beginPath(); x.moveTo(bx + 3, by + bh * k / 3); x.lineTo(bx + bw - 3, by + bh * k / 3); x.stroke(); }
      x.fillStyle = gold(by, by + bh);
      [0.12, 0.8].forEach(function (f) { x.fillRect(bx + bw * f, by, bw * 0.08, bh); });
      x.fillStyle = gold(by + bh * 0.84, by + bh); rundRecht(x, bx, by + bh * 0.84, bw, bh * 0.16, 2, 6); x.fill();
      var sw = bw * 0.2, sh = bh * 0.5, sx = cx - sw / 2, sy = by + bh * 0.06;
      rundRecht(x, sx, sy, sw, sh, sw * 0.25, sw * 0.3); x.fillStyle = gold(sy, sy + sh); x.fill(); x.strokeStyle = '#6a3e06'; x.lineWidth = 1; x.stroke();
      x.fillStyle = '#2a1404'; x.beginPath(); x.arc(cx, sy + sh * 0.38, sw * 0.13, 0, 6.2832); x.fill();
      x.beginPath(); x.moveTo(cx - sw * 0.08, sy + sh * 0.42); x.lineTo(cx + sw * 0.08, sy + sh * 0.42); x.lineTo(cx, sy + sh * 0.76); x.closePath(); x.fill();
      // offen: dunkles Inneres mit Goldglanz
      if (auf > 0) {
        g = x.createLinearGradient(0, by - H * 0.035, 0, by + H * 0.035); g.addColorStop(0, '#2a1404'); g.addColorStop(1, '#5a2e0c');
        rundRecht(x, bx + bw * 0.03, by - H * 0.035, bw * 0.94, H * 0.06, H * 0.02, H * 0.02); x.fillStyle = g; x.fill();
        x.save(); x.globalCompositeOperation = 'lighter'; rundRecht(x, bx + bw * 0.1, by - H * 0.026, bw * 0.8, H * 0.04, H * 0.02, H * 0.02);
        x.fillStyle = 'rgba(255,210,80,' + (0.7 * auf) + ')'; x.fill(); x.restore();
      }
      // Deckel zu: gewölbt, hebt sich beim Öffnen erst ein Stück (ab der Hälfte ist er nach hinten geklappt, s. oben)
      var ly = by - auf * lh * 0.7, ls = 1 - auf * 0.7, top = ly - lh * 1.22 * ls;
      if (auf < 0.5) {
      function deckel() { x.beginPath(); x.moveTo(bx, ly); x.lineTo(bx, ly - lh * 0.42 * ls); x.quadraticCurveTo(cx, top, bx + bw, ly - lh * 0.42 * ls); x.lineTo(bx + bw, ly); x.closePath(); }
      deckel(); g = x.createLinearGradient(0, top, 0, ly);
      g.addColorStop(0, '#d8924a'); g.addColorStop(0.6, '#9a5a22'); g.addColorStop(1, '#6e3a12');
      x.fillStyle = g; x.fill(); x.strokeStyle = '#3e1e06'; x.lineWidth = 1.5; x.stroke();
      x.save(); deckel(); x.clip(); x.fillStyle = gold(top, ly); [0.12, 0.8].forEach(function (f) { x.fillRect(bx + bw * f, top - 2, bw * 0.08, ly - top + 4); }); x.restore();
      x.fillStyle = gold(ly - H * 0.025, ly + H * 0.008); x.fillRect(bx, ly - H * 0.025, bw, H * 0.03);
      x.fillStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.ellipse(bx + bw * 0.36, ly - lh * 0.74 * ls, bw * 0.2, Math.max(0.5, lh * 0.11 * ls), -0.12, 0, 6.2832); x.fill();
      }
      // Inhalt: ein Stern mit der Zahl steigt heraus
      if (auf > 0.25 && n) {
        var q = (auf - 0.25) / 0.75, yS = by - H * 0.14 - q * H * 0.3, r = W * (0.18 + 0.06 * q) * (gross ? 1.1 : 0.84);
        if (gross && q > 0.6) { // Glitzer um den Stern
          x.save(); x.globalAlpha = (q - 0.6) / 0.4; x.fillStyle = '#fffbe0';
          [[-1.2, -0.7, 0.2], [1.25, -0.5, 0.16], [-1.0, 0.75, 0.13], [1.1, 0.8, 0.18]].forEach(function (s) {
            var gx = cx + s[0] * r, gy = yS + s[1] * r, gz = r * s[2];
            x.beginPath(); x.moveTo(gx, gy - gz * 2); x.quadraticCurveTo(gx, gy, gx + gz * 2, gy); x.quadraticCurveTo(gx, gy, gx, gy + gz * 2); x.quadraticCurveTo(gx, gy, gx - gz * 2, gy); x.quadraticCurveTo(gx, gy, gx, gy - gz * 2); x.fill();
          });
          x.restore();
        }
        x.save(); x.globalAlpha = Math.min(1, q * 1.6) * (gross ? 1 : 0.8);
        x.shadowColor = 'rgba(120,70,0,.5)'; x.shadowBlur = 6; x.shadowOffsetY = 2;
        x.beginPath();
        for (k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.47 : r; x.lineTo(cx + Math.cos(a) * rr, yS + Math.sin(a) * rr); }
        x.closePath();
        g = x.createRadialGradient(cx - r * 0.3, yS - r * 0.35, 1, cx, yS, r * 1.1); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.5, '#ffd24a'); g.addColorStop(1, '#d08a10');
        x.fillStyle = g; x.fill(); x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0;
        x.strokeStyle = '#8a5206'; x.lineWidth = 1.4; x.lineJoin = 'round'; x.stroke();
        x.font = '900 ' + Math.round(r * (n >= 10 ? 0.62 : 0.72)) + 'px ' + SCHRIFT; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.lineWidth = Math.max(2.5, r * 0.14); x.strokeStyle = 'rgba(90,40,0,.85)'; x.strokeText('+' + n, cx, yS + r * 0.12);
        x.fillStyle = '#fff'; x.fillText('+' + n, cx, yS + r * 0.12);
        x.restore();
      }
    }
    function zeigeTruhen() {
      var preise = [3, 5, 12], i, j, tmp;
      for (i = preise.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); tmp = preise[i]; preise[i] = preise[j]; preise[j] = tmp; }
      var html = '<h2 class="mt-band">Drei Truhen</h2><div class="mt-siegin">' +
        '<p>🗝️ <b>Bonus-Runde!</b> Du hast einen Schlüssel gefunden. Er passt in eine der drei Truhen – such dir eine aus!</p><div class="mt-truhen">';
      for (i = 0; i < 3; i++) html += '<button type="button" class="mt-truhe" data-a="t' + i + '" aria-label="Truhe ' + (i + 1) + '"><canvas></canvas></button>';
      html += '</div><p class="mt-truhtxt">Tippe auf eine Truhe!</p><p class="mt-klein mt-truhrest"></p><div class="mt-truhknopf"></div></div>';
      var b = fenster('truhen', html, true);
      b.classList.add('mt-siegbox');
      var cvs = [].slice.call(b.querySelectorAll('.mt-truhe canvas')), cw = Math.round(Math.max(70, Math.min(118, (root.clientWidth * 0.82 - 24) / 3))), ch = Math.round(cw * 1.42);
      cvs.forEach(function (cv) {
        cv._d = Math.max(1, Math.min(window.devicePixelRatio || 1, 2.5));
        cv.width = Math.round(cw * cv._d); cv.height = Math.round(ch * cv._d); cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
        maleTruhe(cv, 0, 0, false);
      });
      var wahl = -1;
      function oeffne(i, gross, fertig) {
        var cv = cvs[i], t0 = jetzt(), dauer = 700, done = false;
        cv.parentNode.classList.add(gross ? 'mt-twahl' : 'mt-tzu');
        function ende() { if (done) return; done = true; maleTruhe(cv, 1, preise[i], gross); if (fertig) fertig(); }
        if (document.hidden || redMo) { ende(); return; }
        setTimeout(function () { if (!tot) ende(); }, dauer + 500);   // Sicherung, falls der Bildschirm keine Bilder malt
        (function lauf() {
          if (tot || done) return;
          var p = Math.min(1, (jetzt() - t0) / dauer);
          maleTruhe(cv, eo(p), preise[i], gross);
          if (p < 1) requestAnimationFrame(lauf); else ende();
        })();
      }
      b._klick = function (a) {
        if (a === 'weiter') { zeigeSieg(); return; }
        if (!/^t[0-2]$/.test(a) || wahl >= 0) return;
        wahl = +a.charAt(1);
        var n = preise[wahl];
        // Sterne sofort gutschreiben (nichts geht verloren, falls die Seite neu lädt)
        G.dt = 0; S.bs = (S.bs | 0) + n; sumCache = -1;
        var nachher = sterneGesamt();
        FREI.forEach(function (f) { if (f.ab <= nachher && f.ab > (S.fz | 0) && neuFrei.length < 2 && neuFrei.indexOf(f) < 0) { neuFrei.push(f); S.fz = f.ab; } });
        sichern();
        cvs.forEach(function (cv) { cv.parentNode.disabled = true; });
        klimper();
        oeffne(wahl, true, function () {
          if (tot) return;
          b.querySelector('.mt-truhtxt').innerHTML = n >= 10 ? '🎉 <b>Volltreffer: +' + n + ' ⭐!</b>' : '<b>+' + n + ' ⭐ für dich!</b>';
          tonGlueck(); vib([20, 40, 20]); if (n >= 10) konfetti(DLG);
          setTimeout(function () {
            if (tot) return;
            var rest = [];
            for (var q = 0; q < 3; q++) if (q !== wahl) { oeffne(q, false); rest.push('+' + preise[q] + ' ⭐'); }
            b.querySelector('.mt-truhrest').textContent = 'In den anderen Truhen lag: ' + rest.join(' und ') + '.';
            b.querySelector('.mt-truhknopf').innerHTML = gb('weiter', '', 'Weiter ▶', '', '', 'mt-haupt');
          }, redMo ? 0 : 750);
        });
      };
    }

    function zeigeSieg() {
      if (tot || !G.won) return;
      if (G.rad) { zeigeRad(); return; }
      if (G.dt) { zeigeTruhen(); return; }
      var st = G.sterne || 1, i, wi = weltInfo(G.lv), boss = G.auf === 'boss', html = '';
      // 14.12.: dunkles Glas mit Goldband, facettierte Sterne, Messingschild mit Welt und Level
      html += '<h2 class="mt-band">' + (boss ? 'Besiegt! 👑' : 'Geschafft!') + '</h2><div class="mt-siegin"><div class="mt-wst">';
      for (i = 0; i < 3; i++) html += '<b' + (i < st ? '' : ' class="mt-aus"') + '>' + (i < st ? STERN_SVG : STERN_LEER) + '</b>';
      html += '</div><div class="mt-schild">' + wi.th.sym + ' ' + wi.name + '<small>Welt ' + zahlText(wi.nr) + ' · Level ' + G.lv.toLocaleString('de-DE') + '</small></div>';
      html += boss ? '<p>' + bossInfo(G.lv).name + ' gibt auf und zieht beleidigt ab. 😄</p>' :
        G.auf === 'kristall' ? '<p>Alle ' + G.krZ + ' Kristalle 💎 eingesammelt!</p>' :
        G.auf === 'fleiss' ? '<p>' + G.vsZ + '-mal verschmolzen ✨ – fleißig, fleißig!</p>' :
        G.auf === 'sparen' ? '<p>Das Sparschwein war ' + G.psZ + '-mal voll 🐷 – gut gespart!</p>' :
        G.auf === 'liefern' ? '<p>' + G.lfZ + ' Lieferungen fertig 🧺 – der Korb ist glücklich!</p>' :
        G.auf === 'auftrag' ? '<p>Auftrag erfüllt 🎯 – ' + G.agZ + '-mal eine Münze ab ' + G.agV + ' gebastelt!</p>' :
        G.auf === 'rettung' ? '<p>Alle ' + G.kuZ + ' Küken gerettet 🐣 – sie piepsen vor Freude!</p>' :
        G.auf === 'knobel' ? '<p>Knobel-Rätsel gelöst 🧩 – richtig schlau sortiert!</p>' :
        G.auf === 'sortier' ? '<p>' + G.soZ + ' Schalen schön sortiert 🗂️ – Ordnung ist das halbe Leben!</p>' :
        '<p>Du hast die Münze mit der Zahl ' + miniHTML(G.zi, S.sorte) + ' gebastelt.</p>';
      html += G.tu === 0 ? '<div class="mt-medaille">🏅 Ohne Turbo geschafft!</div>' :
        '<p class="mt-klein">Mit ' + G.tu + (G.tu === 1 ? ' Turbo' : ' Turbos') + ' – prima! Ganz ohne Turbo gibt es 3 Sterne.</p>';
      if (G.reise) {
        var wn = weltInfo(Math.min(MAX_LV, G.lv + 1)), zt = TAGESZEIT[wn.zeit] || '', moN = reiseMotto(Math.min(MAX_LV, G.lv + 1));
        html += '<div class="mt-fund mt-jub mt-reise"><i>🌍</i><span><b>Reise ' + G.reise + ' geschafft!</b><br>Du hast alle ' + THEMEN.length + ' Welten bereist: +' + REISE_LOHN + ' ⭐' +
          '<br><small class="mt-klein">Als Nächstes: dieselben Welten ' + zt + (wn.deko ? ', ' + DEKO_TXT[wn.deko] : '') + ' – mit anderen Endgegnern und besseren Schätzen.</small>' +
          (moN ? '<br><small class="mt-klein">Motto der neuen Reise: <b>' + moN.sym + ' ' + moN.name + '</b> – ' + moN.txt + '</small>' : '') + '</span></div>';
      }
      if (G.jub) html += '<div class="mt-fund mt-jub"><i>' + (G.lv % 1000 ? '🎉' : '🏆') + '</i><span><b>' + jubName(G.lv) + ': Level ' + zahlText(G.lv) + '!</b><br>+' + G.jub + ' ⭐ Jubiläums-Sterne' +
        (G.lv % 1000 ? '<br><small class="mt-klein">Bei jedem 100. Level wird gefeiert – bei Level ' + zahlText(Math.ceil((G.lv + 1) / 1000) * 1000) + ' gibt es ' + jubLohn(Math.ceil((G.lv + 1) / 1000) * 1000) + ' ⭐!</small>' : '') + '</span></div>';
      if (G.fund) {
        var F = G.fund;
        html += '<div class="mt-fund"><i>' + F.th.ssym + '</i><span>' + (F.neu ? '<b>Schatz gefunden!</b><br>' : '<b>Den Schatz hast du schon.</b><br>') +
          F.th.schatz + ' · Ausgabe ' + AUSGABE[Math.min(4, F.stufe - 1)] + '<br><small class="mt-klein">liegt jetzt in deinem 📖 Album</small></span></div>';
      }
      if (G.truhe) html += '<div class="mt-fund mt-truhe"><i>' + TRUHE_SVG + '</i><span><b>Tages-Truhe: +' + G.truhe + ' ⭐</b><br><small class="mt-klein">' +
        (S.tr >= 5 ? S.tr + ' Tage hintereinander gespielt – die größte Truhe! 🎉' :
          S.tr > 1 ? S.tr + ' Tage hintereinander gespielt – die Truhe wird größer!' : 'Komm morgen wieder – dann wird die Truhe größer!') + '</small></span></div>';
      if (G.fest) { // Fest der Woche: schmale Zeile, bei einer Belohnung ein eigenes Kästchen
        var FW = festHeute(), fz = FW.m < FEST_ZIEL.length ? FEST_ZIEL[FW.m] : 0;
        html += '<div class="mt-festzeile"><i>' + FW.sym + '</i><span><b>' + FW.name + ': +' + G.fest.plus + ' ' + FW.ding + '</b>' +
          (fz ? '<u class="mt-erfbar"><s style="width:' + Math.max(3, Math.round(100 * FW.n / fz)) + '%"></s></u><small>' + zahlText(FW.n) + ' von ' + zahlText(fz) + ' bis zur nächsten Belohnung</small>'
            : '<small>Alle Fest-Belohnungen geholt – ' + zahlText(FW.n) + ' gesammelt!</small>') + '</span></div>';
        G.fest.neu.forEach(function (i) {
          html += '<div class="mt-fund mt-tagauf"><i>🎉</i><span><b>Fest-Belohnung ' + (i + 1) + ' von ' + FEST_ZIEL.length + ': +' + FEST_LOHN[i] + ' ⭐</b>' +
            (i === FEST_ZIEL.length - 1 ? '<br>Fest ganz geschafft – der Fest-Pokal gehört dir! 🏆' : '<br>' + FW.name + ' ' + FW.sym) + '</span></div>';
        });
      }
      if (G.ta) { // Tagesaufgaben
        G.ta.f.slice(0, 2).forEach(function (id) {
          html += '<div class="mt-fund mt-tagauf"><i>' + TA[id][0] + '</i><span><b>📋 Tagesaufgabe geschafft: +' + TA_STERNE + ' ⭐</b><br>' + TA[id][1] + '</span></div>';
        });
        if (G.ta.alle) html += '<div class="mt-fund mt-tagauf"><i>🎉</i><span><b>Alle Tagesaufgaben geschafft!</b><br>+' + TA_ALLE + ' ⭐ extra – morgen gibt es neue.</span></div>';
      }
      (G.erf || []).forEach(function (q) {
        var e = erfNach(q[0]); if (!e) return;
        html += '<div class="mt-fund mt-erfolg"><i>' + erfAbzeichen(e, q[1]) + '</i><span><b>🏆 Neuer Erfolg: ' + e.name + '</b><br>' +
          erfName(q[1]) + ' · ' + e.text + ': ' + zahlText(erfZiel(e, q[1] - 1)) + '</span></div>';
      });
      // Türmchen: wie hoch ist es jetzt, was kommt als Nächstes?
      var m = turmMeter(), nx = turmNaechstes(m), la = turmLetztes(m), vor = G.turmVor == null ? m : G.turmVor;
      if (la && la[0] > vor && la[0] <= m) html += '<p><b>🎉 Dein Türmchen ist jetzt so hoch wie ' + la[2] + ' ' + la[1] + '!</b></p>';
      var von = la ? la[0] : 0, pz = nx ? Math.max(3, Math.round(100 * (m - von) / Math.max(1, nx[0] - von))) : 100;
      html += '<div class="mt-turmzeile"><i>🗼</i><div style="flex:1">Dein Türmchen: <b>' + meterText(m) + '</b>' +
        (nx ? '<br><small class="mt-klein">Nächstes Ziel: ' + nx[1] + ' ' + nx[2] + ' (' + meterText(nx[0]) + ')</small>' : '') +
        '<div class="mt-turmbar"><u style="width:' + pz + '%"></u></div></div></div>';
      var bn = G.lv < MAX_LV ? baldNeu(G.lv) : null;
      if (bn && !(bn.welt && bn.n === 1)) html += '<p class="mt-klein mt-bald">🔜 ' + (bn.n === 1 ? 'Im nächsten Level: ' : 'Noch ' + bn.n + ' Level bis ' + (bn.welt ? 'zur nächsten Welt: ' : 'zu etwas Neuem: ')) + '<b>' + bn.txt + '</b></p>';
      neuFrei.forEach(function (f) {
        html += '<div class="mt-neu"><p>🎁 <b>Neu für dich: ' + f.name + '</b></p>' + gb('nimm-' + f.id, symHTML(f), 'Gleich ausprobieren', '', '', 'mt-neben') + '</div>';
      });
      var nf = naechstesFrei(), n = sterneGesamt();
      html += '<p class="mt-klein">⭐ ' + n + ' Sterne · Sammler-Stufe ' + stufe() + (nf ? '<br>Noch ' + (nf.ab - n) + ' ⭐ bis: ' + nf.name : '') + '</p>';
      var ende = G.lv >= MAX_LV, naechsteWelt = !ende && weltInfo(G.lv + 1).erstes === G.lv + 1;
      if (ende) html += '<p><b>🏆 Unglaublich: Du hast alle ' + MAX_LV.toLocaleString('de-DE') + ' Level geschafft!</b></p>';
      // 15.12. nachts: die beiden Knöpfe stehen unten fest – auch wenn viele Belohnungen auf einmal kommen, sieht man „Weiter ▶“ immer
      html += '<div class="mt-siegfuss">' + (ende ? '' : gb('weiter', '', naechsteWelt ? 'Nächste Welt ▶' : 'Weiter ▶', '', '', 'mt-haupt')) + gb('nochmal', '', '🔄 Nochmal spielen', '', '', 'mt-neben') + '</div></div>';
      kurz = ''; zeigeHint();
      var b = fenster('sieg', html, true);
      b.classList.add('mt-siegbox');
      hud();
      tonSieg(); vib([30, 60, 30]);
      konfetti(DLG);
      if (G.jub || G.reise) setTimeout(function () { if (DLG === b.parentNode) { konfetti(DLG); tonGlueck(); } }, 900);   // Jubiläum: gleich noch eine Runde Konfetti
      b._klick = function (a, knopf) {
        if (a === 'weiter') {
          var fertig = G.lv; neuFrei = [];
          zu(); neuesLevel(Math.min(MAX_LV, fertig + 1));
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
      var px = (e.clientX - r.left) * sx, py = (e.clientY - r.top) * sy;
      if (V.sel == null && !hammerAn && !rbAn && !DLG && G && !G.won) {
        var tk = kurbelBei(px, py); if (tk >= 0) { e.preventDefault(); kurbelKlick(tk); return; }
        var tw = wuerfelBei(px, py); if (tw >= 0) { e.preventDefault(); wuerfelKlick(tw); return; }
        var tsn = schnuppeBei(px, py); if (tsn >= 0) { e.preventDefault(); schnuppeKlick(tsn); return; }
        var ttk = trankBei(px, py); if (ttk >= 0) { e.preventDefault(); trankKlick(ttk); return; }
      }
      if (!hammerAn && !rbAn && !DLG && G && !G.won) { // Zauberstab: erst Schale antippen, dann ihn (ist er nicht bereit, darf man normal hineinlegen)
        var tz = stabBei(px, py); if (tz >= 0 && (V.sel == null || G.zs[tz] === 1)) { e.preventDefault(); stabKlick(tz); return; }
        var tw = waageBei(px, py); if (tw >= 0 && (V.sel == null || (G.tw[tw] === 1 && V.sel !== tw))) { e.preventDefault(); waageKlick(tw); return; }
      }
      var t = schachtBei(px, py);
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
    elZielR.addEventListener('click', function () { flush(); audioAn(); zeigeLevel(); });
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
        if (AC && S.ton) { try { var pr2 = AC.resume(); if (pr2 && pr2.catch) pr2.catch(function () { }); } catch (e) { } }
        male(); los();
      }
    }
    document.addEventListener('visibilitychange', sichtbar);
    if (window.SpielBilder) SpielBilder.wieder(root, function () { if (!tot) { male(); los(); } });   // nach einem Handy-Ausfall neu malen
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
      else if (festgefahren(G)) { if (!offen) zeigeFest(); }
      else if (!offen) {
        if (!G.zg && !G.gb) hinweis(zielText(), 3800);
        else hinweis('Schön, dass du wieder da bist! Es geht genau da weiter.', 3200);
        var danach = function () { if (G.auf === 'boss' && !G.zg && !G.gb) zeigeBoss(); else zeigeNeu(neuImLevel()); };
        if (S.nv < NEUHEITEN_V) { S.nv = NEUHEITEN_V; sichern(); zeigeNeuheiten(danach); }
        else danach();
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
        unter: neuling ? '10 gleiche verschmelzen – bau die große Ziel-Münze!' : (function () { var F = festHeute(); return F.sym + ' ' + F.name + ': ' + zahlText(F.n) + ' ' + F.ding + ' · ' + festRest(F); })(),
        // ganz weit hinten kürzer, damit die drei Schildchen auch auf schmalen Handys nebeneinander passen
        pillen: neuling ? [] : [{ sym: '⭐', wert: zahlText(n), titel: 'Deine Sterne' }, { sym: welt().th.sym, wert: G.lv >= 10000 ? zahlText(G.lv) : 'Level ' + zahlText(G.lv), titel: 'Welt ' + zahlText(welt().nr) + ': ' + welt().name + ' · Level ' + zahlText(G.lv) },
          { sym: '🗼', wert: turmMeter() >= 10000 ? zahlText(Math.round(turmMeter() / 1000)) + ' km' : meterText(turmMeter()), titel: 'So hoch ist dein Türmchen: ' + meterText(turmMeter()) }],
        heim: typeof opts.heim === 'function' ? function () { flush(); if (G && S.df != null) sichern(); opts.heim(); } : null,
        haupt: { text: 'Spielen', unter: neuling ? 'Los geht\'s mit Level 1' : 'Level ' + zahlText(G.lv) + ' · ' + (G.auf === 'boss' ? 'Endgegner!' : G.auf === 'kristall' ? 'Kristalle sammeln' : G.auf === 'fleiss' ? 'Fleiß-Level' : G.auf === 'sparen' ? 'Sparschwein-Level' : G.auf === 'liefern' ? 'Liefer-Level' : G.auf === 'auftrag' ? 'Auftrags-Level' : G.auf === 'rettung' ? 'Küken-Rettung' : G.auf === 'knobel' ? 'Knobel-Level' : G.auf === 'sortier' ? 'Sortier-Level' : 'Ziel: Münze ' + G.zi) },
        kacheln: neuling ? [] : [
          { sym: '🗺️', text: 'Welten', unter: 'Level aussuchen', fn: function () { zeigeLevel(); }, farbe: ['#ffe48a', '#f2b632', '#7a4a06'], titel: 'Reisekarte: Welten und Level aussuchen' },
          { sym: '🗼', text: 'Dein Türmchen', unter: meterText(turmMeter()), fn: function () { zeigeTurm(); }, farbe: ['#ffe48a', '#f2b632', '#7a4a06'], titel: 'Wie hoch ist dein Türmchen schon?' },
          { sym: '📖', text: 'Album', unter: albumZahl() + ' von ' + ALLE_THEMEN.length, fn: function () { zeigeAlbum(); }, farbe: ['#ffe48a', '#f2b632', '#7a4a06'], titel: 'Die Schätze der Endgegner' },
          { sym: '🏆', text: 'Erfolge', unter: taFertig() < 3 ? '📋 Heute ' + taFertig() + ' von 3' : n + ' ⭐ · Stufe ' + stufe(), fn: function () { zeigeErfolge(); }, farbe: ['#ffe48a', '#f2b632', '#7a4a06'], titel: 'Deine Erfolge, Sterne und was du damit freischaltest' },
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

    /* 19.12.: ↺ Spielstand zurücksetzen (gemeinsamer Baustein SpielStand; steht im Zahnrad-Menü) */
    var vonVorn = window.SpielStand ? window.SpielStand.fuer({
      platz: container, opts: opts, key: KEY, welt: { a: '#7a4214', b: '#2e1503', c: '#ffcf5a', g: ['#fff3b0', '#ffbf1b'], l: ['#8ef06a', '#3aae2c', '#21721a'] },
      behalten: ['df', 'ton', 'vib', 'nv'], bleibt: 'Schwierigkeit, Ton und Vibration',
      kurz: function () { return 'Level ' + zahlText(S.max) + ' · ⭐ ' + zahlText(sterneGesamt()); },
      weg: function () { return [['🗺️', 'Dein Weg bis Level ' + zahlText(S.max)], ['⭐', 'Sterne: ' + zahlText(sterneGesamt())], ['🗼', 'Dein Türmchen: ' + meterText(turmMeter())], ['📖', 'Album, Erfolge und alles Freigeschaltete']]; },
      leer: function () { return S.df == null || (S.max <= 1 && !sterneGesamt() && !(G && G.zg)); }
    }) : null;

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
        hintergrund: function (id) { root.classList.remove('mt-bg-' + S.bg); S.bg = id; root.classList.add('mt-bg-' + S.bg); SPR = {}; kulMalen(); sichern(); male(); },
        sterne: function (n) { S.ss = ''; for (var i = 1; n > 0; i++, n -= 3) stSetze(i, Math.min(3, n), 0); if (S.max < i) S.max = i; sichern(); hud(); },
        album: function (a) { S.al = a; sichern(); },
        max: function (m) { S.max = Math.max(1, Math.min(MAX_LV, m)); sichern(); },
        sieg: function () { flush(); G.won = 1; siegBuchen(); sichern(); zeigeSieg(); },
        boss: function (hp) { if (G.boss) { G.boss.hp = hp; sync(); hud(); } },
        fenster: function (name, x) { ({ mehr: zeigeMehr, sterne: zeigeSterne, erfolge: zeigeErfolge, rad: zeigeRad, hilfe: zeigeHilfe, level: zeigeLevel, fest: zeigeFest, start: zeigeWillkommen, turm: zeigeTurm, album: zeigeAlbum, boss: zeigeBoss, sieg: zeigeSieg, welt: weltKarte,
          reise: function () { zeigeReise(x | 0); }, sorte: function () { zeigeAuswahl('sorte'); }, bg: function () { zeigeAuswahl('bg'); } })[name](); },
        tipp: tippSchacht, geben: gebenKlick, turbo: turbo,
        zustand: function () { return { G: G, V: V, L: L, S: S, dlg: dlgArt, hint: hintEl.textContent, raf: !!raf }; },
        setze: function (r, top, mehr) {
          flush(); G.r = r; if (top) G.top = top;
          FELDER.slice(1).forEach(function (k) { G[k] = (G[k] || []).slice(0, r.length); });
          ergaenze(G);
          if (mehr) for (var k in mehr) G[k] = mehr[k];
          sync(); anordnen(); hud(); lage(); male();
        },
        pruefe: function () { var ev = []; pruefe(G, ev); nachAktion(ev); return ev; }
      }
    };
  }

  window.MuenzTuermchen = {
    start: function (platz, opts) { return (window.SpielStand ? window.SpielStand.huelle(start) : start)(platz, opts); },
    _sim: sim,
    _simReihe: simReihe,
    _welt: { male: maleKulisse, THEMEN: THEMEN, ALLE: ALLE_THEMEN, themaNr: themaNr, info: weltInfo, boss: bossInfo, figur: maleBossFigur },
    _muenze: { male: maleFront, PAL: PAL },   // Prüfseite sorten.html
    _logik: { kaeferFangen: kaeferFangen, kurbelDrehen: kurbelDrehen, wuerfeln: wuerfeln, stabZaubern: stabZaubern, waageTauschen: waageTauschen, schnuppeWuenschen: schnuppeWuenschen, trankBrauen: trankBrauen, hatZug: hatZug, knobelLoesbar: knobelLoesbar, neu: neu, regeln: regeln, zielZahl: zielZahl, geben: geben, ziehen: ziehen, kannZiehen: kannZiehen, besterZug: besterZug,
      aufraeumen: aufraeumen, hammer: hammer, extraSchacht: extraSchacht, frei: frei, STUFEN: STUFEN,
      einbau: einbau, ausbau: ausbau, pruefe: pruefe, RB: RB, SCHL: SCHL, TOPF: TOPF,
      weltNr: weltNr, istBoss: istBoss, aufgabe: aufgabe, bossDaten: bossDaten, festgefahren: festgefahren, NEU: NEU }
  };
})();
