/* Spiele-Ecke – gemeinsamer Teil für alle Seiten.
   - Merkt sich die Dateien auf dem Gerät (Service Worker) → nach dem ersten Öffnen geht alles auch ohne Internet.
   - Grundregel: eine neue Fassung wird NIE still eingespielt. Es erscheint oben der Knopf
     „🔄 Neue Version da – jetzt aktualisieren“; erst ein Tipp darauf holt sie. */
(function () {
  'use strict';
  var FASSUNG = '120 (31.12.2026)';
  var reg = null, gewollt = false, knopf = null;

  function zeigeKnopf() {
    if (knopf || !document.body) return;
    knopf = document.createElement('button');
    knopf.type = 'button'; knopf.className = 'se-update';
    knopf.textContent = '🔄 Neue Version da – jetzt aktualisieren';
    knopf.addEventListener('click', function () {
      knopf.disabled = true; knopf.textContent = '⏳ Einen Moment …';
      gewollt = true;
      if (reg && reg.waiting) reg.waiting.postMessage('jetzt');
      else location.reload();
      setTimeout(function () { location.reload(); }, 5000);   /* falls der Browser trödelt */
    });
    /* Als eigene Leiste, die nichts verdeckt: in den Spielen unter der Kopfzeile (das Spielfeld rückt ein Stück nach unten),
       auf der Startseite ganz oben über der Begrüßung. */
    var kopf = document.querySelector('.se-rahmen .se-kopf'), inhalt = document.querySelector('.se-inhalt');
    if (kopf) { knopf.className += ' se-update-fluss'; kopf.parentNode.insertBefore(knopf, kopf.nextSibling); }
    else if (inhalt) { knopf.className += ' se-update-fluss se-update-start'; inhalt.insertBefore(knopf, inhalt.firstChild); }
    else document.body.appendChild(knopf);
  }
  function beobachte(w) {
    if (!w) return;
    w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) zeigeKnopf(); });
  }
  function pruefe() { if (reg && reg.update) { try { reg.update().catch(function () {}); } catch (e) {} } }

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (r) {
        reg = r;
        if (r.waiting && navigator.serviceWorker.controller) zeigeKnopf();
        beobachte(r.installing);
        r.addEventListener('updatefound', function () { beobachte(r.installing); });
      }).catch(function () {});
    });
    /* nur neu laden, wenn der Knopf gedrückt wurde – nie von selbst */
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (gewollt) location.reload(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) pruefe(); });
    setInterval(pruefe, 30 * 60 * 1000);
  }

  /* ---------- iPhone/iPad im Browser: leuchtender Hinweis „aufs Home-Bildschirm legen“ ----------
     Safari löscht die Daten einer Seite, die eine Woche lang nicht benutzt wurde – dann wäre der Spielstand weg.
     Als Symbol auf dem Home-Bildschirm passiert das nicht. Darum leuchtet der Hinweis, solange im Browser gespielt wird,
     mit einer Anleitung, die auch ohne Handy-Erfahrung klappt (Wunsch: „für Dummies, meine Mutter ist 70“). */
  var ua = navigator.userAgent || '';
  var IPAD = /iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var APFEL = IPAD || /iPhone|iPod/.test(ua) || /[?&]apfeltest\b/.test(location.search);   /* ?apfeltest = Hinweis zum Ausprobieren auf jedem Gerät */
  var ALS_APP = navigator.standalone === true || !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  var FREMD = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);   /* anderer Browser als Safari auf dem iPhone */

  /* 12.12. (Fassung 36): „viewport-fit=cover“ steht wieder fest in jeder Seite. Die Seite zeichnet bis an
     den Rand und rückt alles Untere selbst um Knopfleiste bzw. Strich nach oben (env(safe-area-inset-bottom) an .se-rahmen).
     Ohne cover hatte Android-Chrome die Knopfleiste beim ersten Öffnen nicht abgezogen – erst nach einem App-Wechsel.
     Fehlt cover doch einmal (alte Seite im Zwischenspeicher), schalten iPhone/iPad es hier ein. */
  if (IPAD || /iPhone|iPod/.test(ua)) {
    try {
      var vpA = document.querySelector('meta[name="viewport"]');
      if (vpA && !/viewport-fit/i.test(vpA.content)) vpA.content += ', viewport-fit=cover';
    } catch (e) {}
  }

  /* sicherer Rand (Kerbe, Uhr-Leiste, Knopfleiste) in Pixeln, so wie das Gerät ihn meldet */
  var sicherRand = function (seite) {
    var p = document.createElement('div');
    p.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:env(safe-area-inset-' + seite + ');visibility:hidden;pointer-events:none';
    (document.body || document.documentElement).appendChild(p);
    var h = p.offsetHeight; p.parentNode.removeChild(p); return h;
  };

  /* Messbuch: In der installierten App merkt sich die Seite die Fenstermaße beim Öffnen und nach App-Wechseln –
     nur auf diesem Gerät, nichts wird verschickt. Ansehen: die Seite mit „#mess“ am Ende öffnen. */
  var messBuch = function (anlass, hoch, breit, unten, nav) {
    if (!ALS_APP) return;
    try {
      var vv = window.visualViewport, buch = JSON.parse(localStorage.getItem('se-mess') || '[]');
      buch.push([new Date().toTimeString().slice(0, 8), Math.round(performance.now()) + 'ms', anlass, breit + 'x' + hoch,
        'fenster ' + window.innerHeight, 'box ' + document.documentElement.clientHeight,
        'schirm ' + screen.width + 'x' + screen.height, 'frei ' + screen.availHeight, 'vv ' + (vv ? Math.round(vv.height) : '-'),
        'oben ' + sicherRand('top'), 'unten ' + unten, 'nav ' + nav, 'dpr ' + window.devicePixelRatio,
        location.pathname.split('/').pop() || 'start'].join(' | '));
      localStorage.setItem('se-mess', JSON.stringify(buch.slice(-80)));
    } catch (e) {}
  };
  if (location.hash === '#mess') {
    var zeigeMess = function () {
      var buch = [];
      try { buch = JSON.parse(localStorage.getItem('se-mess') || '[]'); } catch (e) {}
      var d = document.createElement('div');
      d.style.cssText = 'position:fixed;inset:0;z-index:20000;overflow:auto;background:#15100c;color:#fff4e0;' +
        'padding:calc(12px + env(safe-area-inset-top)) 12px calc(24px + env(safe-area-inset-bottom));font:13px/1.5 monospace';
      var k = 'min-height:44px;padding:0 16px;border:0;border-radius:12px;font:800 16px system-ui;background:#ffd27a;color:#3b2414';
      d.innerHTML = '<div style="font:800 19px system-ui;margin-bottom:10px">📏 Messbuch der Spiele-App</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><button type="button" data-m="kopie" style="' + k + '">📋 Kopieren</button>' +
        '<button type="button" data-m="zu" style="' + k + '">✖ Schließen</button></div><pre style="white-space:pre-wrap;margin:0"></pre>';
      d.querySelector('pre').textContent = buch.length ? buch.join('\n') : 'Noch nichts gemessen – erst die Spiele-App öffnen, dann hier nachsehen.';
      d.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('button'); if (!b) return;
        if (b.getAttribute('data-m') === 'zu') { d.parentNode.removeChild(d); history.replaceState(null, '', location.pathname + location.search); }
        else if (navigator.clipboard) navigator.clipboard.writeText(buch.join('\n')).then(function () { b.textContent = '✅ Kopiert'; }, function () {});
      });
      document.body.appendChild(d);
    };
    if (document.body) zeigeMess(); else document.addEventListener('DOMContentLoaded', zeigeMess);
  }

  /* ---------- Höhe der Spielfläche: gemessen statt 100dvh (12.12.2026, Fassung 37) ----------
     Android-Chrome rechnet beim ersten Öffnen der installierten App 100dvh MIT der Knopfleiste – der Rahmen war dann
     zu hoch, die Kopfzeile schob alles nach unten und die untersten Knöpfe steckten unter der Leiste, bis man kurz in
     die App-Übersicht ging. Darum misst die Seite die wirklich sichtbare Höhe (die kleinste von Fenster, sichtbarem
     Bereich und Seitenbox) und gibt sie dem Rahmen als --se-hoehe – bei jedem Größenwechsel, nach App-Wechseln und
     mehrmals kurz nach dem Start. */
  var ANDROID = /Android/i.test(ua) && !APFEL;
  var sichtHoehe = function () {
    var h = window.innerHeight || 0, vv = window.visualViewport, de = document.documentElement;
    if (vv && vv.height > 100 && (!h || vv.height < h)) h = vv.height;
    if (de && de.clientHeight > 100 && (!h || de.clientHeight < h)) h = de.clientHeight;
    return Math.round(h);
  };
  var hoehePruefen = function (anlass) {
    var de = document.documentElement, hoch = sichtHoehe(), breit = window.innerWidth, nav = 0, unten = sicherRand('bottom');
    /* geht beim Tippen die Handy-Tastatur auf, bleibt die Spielfläche so groß (die Tastatur legt sich nur darüber) */
    var akt = document.activeElement, bisher = parseFloat(de.style.getPropertyValue('--se-hoehe')) || 0;
    var tippt = akt && (/^(INPUT|TEXTAREA|SELECT)$/.test(akt.tagName) || akt.isContentEditable);
    if (tippt && bisher && hoch < bisher) hoch = bisher;
    if (hoch > 100 && bisher !== hoch) de.style.setProperty('--se-hoehe', hoch + 'px');
    if (ANDROID) {
      /* Notbremse: hochkant in der App reicht die sichtbare Fläche bis an den Bildschirmrand (nur die Uhr-Leiste oben
         fehlt), ohne dass das Gerät einen sicheren Rand meldet → alles Untere um die Leiste nach oben rücken (--se-nav) */
      var schirm = Math.max(screen.height || 0, screen.width || 0);
      if (ALS_APP && hoch > breit && schirm && schirm - hoch < 40 && unten < 1 && !document.fullscreenElement) nav = 48;   /* im Vollbild ist die Leiste weg */
      de.style.setProperty('--se-nav', nav + 'px');
      de.classList.toggle('se-navleiste', nav > 0);
    }
    messBuch(typeof anlass === 'string' ? anlass : (anlass && anlass.type) || 'start', hoch, breit, unten, nav);
  };
  hoehePruefen('start');
  window.addEventListener('resize', hoehePruefen);
  window.addEventListener('orientationchange', function () { setTimeout(function () { hoehePruefen('drehen'); }, 300); });
  window.addEventListener('load', hoehePruefen);
  window.addEventListener('pageshow', hoehePruefen);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { hoehePruefen('zurueck'); setTimeout(function () { hoehePruefen('zurueck+400'); }, 400); }
  });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { hoehePruefen('vv'); });
  [100, 500, 1500, 3000, 6000].forEach(function (ms) { setTimeout(function () { hoehePruefen('t' + ms); }, ms); });

  /* ---------- Vollbild in den Spielen (Wunsch 20.12.2026: ungestört spielen, ohne Uhr- und Tastenleiste) ----------
     Der Browser erlaubt Vollbild nur beim Antippen – darum beginnt es mit dem ersten Tipp im Spiel (meist „Spielen“).
     Nur auf Android-Handys und -Tablets; iPhone und iPad können es im Browser nicht (oder nur mit störendem ✕).
     Abschalten: Startseite → ⚙️ Einstellungen (merkt sich das Gerät unter „se-vollbild“). */
  var wurzel = document.documentElement;
  var VOLL_GEHT = !APFEL && !!wurzel.requestFullscreen && !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  var vollAn = function () { try { return localStorage.getItem('se-vollbild') !== 'aus'; } catch (e) { return true; } };
  var ruheBis = 0;   /* bis dahin zählt das Ende des Vollbilds nicht als „Zurück“ */
  var ruhe = function () { ruheBis = Date.now() + 1500; };
  if (VOLL_GEHT && document.body && document.body.classList.contains('se-spielseite')) {
    var insVollbild = function (e) {
      if (document.fullscreenElement || !vollAn()) return;
      var t = e.target;
      if (t && t.closest && t.closest('[data-sb="heim"], .se-heim, .se-update, .se-sprachwahl, a[href], input[type=file], label')) return;
      if (navigator.userActivation && !navigator.userActivation.isActive) return;
      try { var p = wurzel.requestFullscreen({ navigationUI: 'hide' }); if (p && p.catch) p.catch(function () {}); } catch (x) {}
    };
    document.addEventListener('click', insVollbild, true);
    /* auf dem Spielfeld selbst gibt es oft keinen Klick (nur Wischen) */
    document.addEventListener('pointerup', function (e) { if (e.target && e.target.tagName === 'CANVAS') insVollbild(e); }, true);
    /* Die Foto-Auswahl und ein Seitenwechsel beenden das Vollbild von selbst – das ist kein „Zurück“ */
    var dateiAuf = HTMLInputElement.prototype.click;
    HTMLInputElement.prototype.click = function () { if (this.type === 'file') ruhe(); return dateiAuf.call(this); };
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('input[type=file], label')) ruhe(); }, true);
    document.addEventListener('visibilitychange', ruhe);
    window.addEventListener('beforeunload', ruhe);
    window.addEventListener('pageshow', ruhe);
    document.addEventListener('fullscreenchange', function () {
      var an = !!document.fullscreenElement;
      wurzel.classList.toggle('se-voll', an);
      [0, 300].forEach(function (ms) { setTimeout(function () { window.dispatchEvent(new Event('resize')); }, ms); });
      if (an || Date.now() < ruheBis) return;
      /* Android nimmt die Zurück-Taste im Vollbild selbst und beendet nur das Vollbild → hier das tun, was „Zurück“ sonst tut */
      setTimeout(function () { if (!document.hidden && Date.now() >= ruheBis && !document.fullscreenElement) history.back(); }, 250);
    });
  }

  /* Speicher möglichst festhalten (Safari und installierte Apps fragen dabei nicht nach) */
  try { if ((APFEL || ALS_APP) && !/Firefox/.test(ua) && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) {}

  /* ---------- Verlassene Spiele wirklich wegräumen (26.12.2026) ----------
     Der Browser hebt eine verlassene Seite fertig aufgebaut auf, falls man „Zurück“ tippt. Bei der kleinen Startseite ist das
     praktisch, bei einem großen Spiel bleiben so mehrere Hundert MB samt allen Bildern auf der Grafikkarte liegen: Nach vier Spielen
     hintereinander waren es über 3 GB, und dann schließt das Handy die ganze App.
     Darum ruft jede neue Seite kurz in die Runde (BroadcastChannel). Eine aufgehobene Seite, die auf diesen Ruf hört, kann nicht
     antworten – der Browser wirft sie sofort weg. Spiele hören auf „se-spiel“, Startseiten auf „se-start“; so bleibt nur die letzte
     Startseite liegen. In einem zweiten Fenster offene Spiele merken davon nichts.
     Hebt ein Browser das Spiel trotzdem auf (iPhone), gibt es wenigstens seine Grafik frei und lädt sich beim Zurückkommen frisch.
     Gespeichert haben die Spiele beim Verlassen schon selbst.
     (Steht absichtlich hier unten: Der Bau der Ecke ab 18 schneidet den Vollbild-Teil bis „Speicher möglichst festhalten“ heraus.) */
  var STARTSEITE = !!document.querySelector('.se-inhalt'), hoerer = null;
  var rufe = function (name, hoeren) {
    try { var k = new BroadcastChannel(name); k.postMessage('weg'); if (hoeren) { k.onmessage = function () {}; hoerer = k; } else k.close(); } catch (e) {}   /* wer nur ruft, legt gleich auf */
  };
  rufe('se-spiel', !STARTSEITE);
  if (STARTSEITE) {
    rufe('se-start', true);
    window.addEventListener('pageshow', function (e) { if (e.persisted) rufe('se-spiel'); });
  } else {
    window.addEventListener('pagehide', function (e) {
      if (!e.persisted) return;
      [].forEach.call(document.querySelectorAll('canvas'), function (c) {
        /* erst nach „2d“ fragen: eine noch unbenutzte Fläche bekäme sonst extra eine neue Grafik */
        try { if (c.getContext('2d')) return; var g = c.getContext('webgl2') || c.getContext('webgl'), x = g && g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (f) {}
      });
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
  }

  var ICON = {
    punkte: '<svg class="se-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#eef1f6" stroke="#8e99ad" stroke-width="1.2"/><circle cx="7" cy="12" r="1.9" fill="#1c1c1e"/><circle cx="12" cy="12" r="1.9" fill="#1c1c1e"/><circle cx="17" cy="12" r="1.9" fill="#1c1c1e"/></svg>',
    teilen: '<svg class="se-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2v11.6M7.6 7.4 12 3l4.4 4.4" fill="none" stroke="#0a7cff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.3 10H6.6A1.6 1.6 0 0 0 5 11.6v7.8A1.6 1.6 0 0 0 6.6 21h10.8a1.6 1.6 0 0 0 1.6-1.6v-7.8A1.6 1.6 0 0 0 17.4 10h-1.7" fill="none" stroke="#0a7cff" stroke-width="2.2" stroke-linecap="round"/></svg>',
    plus: '<svg class="se-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" fill="#fff" stroke="#1c1c1e" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="#1c1c1e" stroke-width="2.2" stroke-linecap="round"/></svg>'
  };
  function schritt(nr, text, klein, klasse) {
    return '<li' + (klasse ? ' class="' + klasse + '"' : '') + '><b>' + nr + '</b><span>' + text + (klein ? '<small>' + klein + '</small>' : '') + '</span></li>';
  }
  function anleitung() {
    var wo = IPAD ? 'oben rechts' : 'ganz unten rechts', s = '';
    if (FREMD) {
      s += schritt('1', 'Tippe oben bei der Adresse auf dieses Zeichen: ' + ICON.teilen, 'Findest du es nicht? Öffne den Link am besten in <b>Safari</b> (das blaue Kompass-Symbol 🧭).');
      s += schritt('2', 'Schiebe die Liste nach oben und tippe auf <u>„Zum Home-Bildschirm“</u> ' + ICON.plus);
      s += schritt('3', 'Tippe auf <u>„Hinzufügen“</u>.');
    } else {
      s += schritt('1', 'Tippe ' + wo + ' auf die <u>drei Punkte</u> ' + ICON.punkte,
        'Keine drei Punkte zu sehen? Dann tippe ' + (IPAD ? 'oben' : 'unten') + ' auf dieses Zeichen: ' + ICON.teilen + ' und mach mit Schritt 3 weiter.');
      s += schritt('2', 'Tippe auf <u>„Teilen“</u> ' + ICON.teilen);
      s += schritt('3', 'Schiebe die Liste mit dem Finger nach oben und tippe auf <u>„Zum Home-Bildschirm“</u> ' + ICON.plus,
        'Steht es nicht da? Ganz unten auf „Mehr“ tippen.');
      s += schritt('4', 'Tippe oben rechts auf <u>„Hinzufügen“</u>.');
    }
    s += schritt('✓', 'Fertig! Ab jetzt öffnest du die Spiele immer über das <u>neue Bild mit den vier bunten Kästchen</u> (Herz, Würfel, Pfeil, Münze) auf deinem Handy.', '', 'se-fertig');
    return '<div class="se-apfel-kopf">⚠️ Wichtig: Leg die Spiele auf deinen Home-Bildschirm!</div>' +
      '<p class="se-apfel-warum">Sonst kann <b>dein Spielstand verloren gehen</b>. Es dauert nur eine Minute – so geht\'s:</p>' +
      '<ol class="se-schritte">' + s + '</ol>';
  }
  function apfelHinweis() {
    if (!APFEL || ALS_APP || !document.body) return;
    var inhalt = document.querySelector('.se-inhalt'), rahmen = document.querySelector('.se-rahmen');
    var leiste = document.createElement('button');
    leiste.type = 'button'; leiste.className = 'se-apfel-leiste';
    leiste.innerHTML = '⚠️ Spielstand sichern – <u>hier tippen</u>';
    if (inhalt) {
      /* Startseite: große leuchtende Anleitung gleich unter der Begrüßung; „Verstanden“ macht sie zur leuchtenden Leiste */
      var box = document.createElement('section');
      box.className = 'se-apfel'; box.setAttribute('aria-label', 'Wichtiger Hinweis');
      box.innerHTML = anleitung() + '<button type="button" class="se-knopf se-apfel-zu">👍 Verstanden – erst mal spielen</button>';
      var gruss = inhalt.querySelector('.se-gruss');
      inhalt.insertBefore(box, gruss ? gruss.nextSibling : inhalt.firstChild);
      inhalt.insertBefore(leiste, box);
      var zu = false; try { zu = sessionStorage.getItem('spiele-ecke-apfel') === 'zu'; } catch (e) {}
      var setze = function (z) { box.hidden = z; leiste.hidden = !z; try { sessionStorage.setItem('spiele-ecke-apfel', z ? 'zu' : 'auf'); } catch (e) {} };
      setze(zu);
      box.querySelector('.se-apfel-zu').addEventListener('click', function () { setze(true); });
      leiste.addEventListener('click', function () { setze(false); box.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    } else if (rahmen) {
      /* Spiel-Seite: schmale leuchtende Leiste über dem Spielfeld; ein Tipp zeigt die Anleitung darüber */
      var spiel = rahmen.querySelector('.se-spiel');
      rahmen.insertBefore(leiste, spiel || null);
      leiste.addEventListener('click', function () {
        var blatt = document.createElement('div');
        blatt.className = 'se-apfel-blatt';
        blatt.innerHTML = '<section class="se-apfel">' + anleitung() + '<button type="button" class="se-knopf se-gruen se-apfel-zu">✕ Zurück zum Spiel</button></section>';
        blatt.querySelector('.se-apfel-zu').addEventListener('click', function () { blatt.parentNode.removeChild(blatt); });
        document.body.appendChild(blatt);
      });
    }
  }
  apfelHinweis();

  /* ---------- Sprache (Wunsch 12.12.2026: Deutsch, Englisch, Spanisch) ----------
     Jede Seite gibt es dreifach (bingo.html, bingo.en.html, bingo.es.html …) – gebaut von bauen.py mit den Übersetzungen
     aus quelle\sprachen. Die Wahl steht im Speicher „spiele-ecke-sprache“; jede Seite springt gleich ganz oben im Kopf auf
     ihre passende Fassung. Wer zum ersten Mal kommt, wählt die Sprache einmal (vorgeschlagen: die des Geräts). Wer schon
     gespielt hat, bleibt bei Deutsch und findet die Wahl auf der Startseite ganz unten und unter „⚙ Einrichten“. */
  var SPRACHE_KEY = 'spiele-ecke-sprache';
  var HIER_SPRACHE = String(document.documentElement.getAttribute('lang') || 'de').slice(0, 2);
  var SPRACHEN = [['de', 'Deutsch', 'Weiter auf Deutsch'], ['en', 'English', 'Continue in English'], ['es', 'Español', 'Continuar en español']];
  var SP_DATEIEN = {"en": ["adler-spiel.en.js", "ameisen-spiel.en.js", "bingo-spiel.en.js", "boeller-spiel.en.js", "boxen-app.en.js", "fenster-spiel.en.js", "flipper-spiel.en.js", "flughafen-spiel.en.js", "gewitter-spiel.en.js", "hof-spiel.en.js", "imbiss-spiel.en.js", "kette-spiel.en.js", "knurps-spiel.en.js", "kristall-spiel.en.js", "kugel-spiel.en.js", "loch-spiel.en.js", "malen-spiel.en.js", "muenzen-spiel.en.js", "murmel-spiel.en.js", "naschwerk-spiel.en.js", "pixel-gemaelde.en.js", "pixel-spiel.en.js", "ringe-spiel.en.js", "schraube-spiel.en.js", "stapel-spiel.en.js", "startbild.en.js", "sterne-spiel.en.js", "sudoku-spiel.en.js", "turm-spiel.en.js", "wort-daten.en.js", "wort-spiel.en.js", "wuerfel-spiel.en.js"], "es": ["adler-spiel.es.js", "ameisen-spiel.es.js", "bingo-spiel.es.js", "boeller-spiel.es.js", "boxen-app.es.js", "fenster-spiel.es.js", "flipper-spiel.es.js", "flughafen-spiel.es.js", "gewitter-spiel.es.js", "hof-spiel.es.js", "imbiss-spiel.es.js", "kette-spiel.es.js", "knurps-spiel.es.js", "kristall-spiel.es.js", "kugel-spiel.es.js", "loch-spiel.es.js", "malen-spiel.es.js", "muenzen-spiel.es.js", "murmel-spiel.es.js", "naschwerk-spiel.es.js", "pixel-gemaelde.es.js", "pixel-spiel.es.js", "ringe-spiel.es.js", "schraube-spiel.es.js", "stapel-spiel.es.js", "startbild.es.js", "sterne-spiel.es.js", "sudoku-spiel.es.js", "turm-spiel.es.js", "wort-daten.es.js", "wort-spiel.es.js", "wuerfel-spiel.es.js"]};
  function seiteIn(l) {
    var p = location.pathname, ordner = p.slice(0, p.lastIndexOf('/') + 1), f = p.slice(p.lastIndexOf('/') + 1) || ('index' + '.htm' + 'l');
    var b = f.replace(/\.(en|es)(\.html?)$/, '$2'), z = l === 'de' ? b : b.replace(/(\.html?)$/, '.' + l + '$1');
    return ordner + z + location.search + location.hash;
  }
  function spracheSetzen(l) {
    try { localStorage.setItem(SPRACHE_KEY, l); } catch (e) {}
    if (l !== HIER_SPRACHE) location.replace(seiteIn(l));
  }
  function geraeteSprache() {
    var ls = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'de'];
    for (var i = 0; i < ls.length; i++) { var k = String(ls[i]).slice(0, 2).toLowerCase(); if (k === 'de' || k === 'en' || k === 'es') return k; }
    return 'en';
  }
  function stilSprache() {
    if (document.getElementById('se-sw-stil')) return;
    var st = document.createElement('style'); st.id = 'se-sw-stil';
    st.textContent = '.se-sprachwahl{position:fixed;inset:0;z-index:30000;display:flex;align-items:center;justify-content:center;overflow:auto;' +
      'padding:calc(16px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom));' +
      'background:radial-gradient(120% 90% at 50% 0%,#3a2714 0%,#1a120b 55%,#0b0806 100%);animation:seSwEin .35s ease-out}' +
      '.se-sprachwahl.se-sw-weg{opacity:0;transition:opacity .2s}' +
      '@keyframes seSwEin{from{opacity:0}to{opacity:1}}@keyframes seSwHoch{from{transform:translateY(24px) scale(.96);opacity:0}to{transform:none;opacity:1}}' +
      '.se-sw-karte{position:relative;width:min(420px,100%);margin:auto;padding:28px 20px 22px;border-radius:26px;text-align:center;color:#fff4e0;' +
      'background:linear-gradient(180deg,rgba(255,236,200,.10),rgba(255,236,200,.03));border:1px solid rgba(224,180,94,.45);' +
      'box-shadow:0 30px 70px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,240,210,.25);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;' +
      'animation:seSwHoch .45s cubic-bezier(.2,.9,.3,1.2)}' +
      '.se-sw-globus{width:76px;height:76px;margin:0 auto 12px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:42px;' +
      'background:radial-gradient(circle at 35% 30%,#fff3cf,#e0b45e 45%,#8a5a1c 100%);box-shadow:0 8px 24px rgba(224,180,94,.35),inset 0 -4px 10px rgba(0,0,0,.25)}' +
      '.se-sw-titel b{display:block;font-weight:800;font-size:19px;line-height:1.35;color:#ffe3a6}' +
      '.se-sw-titel b+b{font-size:16px;font-weight:700;color:#e9d3ad;opacity:.85}' +
      '.se-sw-liste{display:grid;gap:12px;margin-top:20px}' +
      '.se-sw-knopf{display:flex;align-items:center;gap:14px;min-height:72px;padding:10px 16px;border-radius:18px;border:1.5px solid rgba(224,180,94,.4);' +
      'background:rgba(255,236,200,.06);color:#fff4e0;text-align:left;cursor:pointer;font:inherit;transition:transform .12s,background .2s}' +
      '.se-sw-knopf:hover{background:rgba(255,236,200,.13)}.se-sw-knopf:active{transform:scale(.97)}' +
      '.se-sw-knopf i{flex:none;width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;' +
      'font-weight:900;font-size:16px;letter-spacing:.5px;color:#3b2414;background:linear-gradient(180deg,#ffe7ad,#d9a54a);box-shadow:inset 0 -3px 0 rgba(0,0,0,.18)}' +
      '.se-sw-knopf span{flex:1;display:flex;flex-direction:column}.se-sw-knopf b{font-size:21px;font-weight:800}' +
      '.se-sw-knopf small{font-size:14px;opacity:.75;margin-top:2px}.se-sw-knopf em{font-style:normal;font-size:22px;font-weight:900}' +
      '.se-sw-vor,.se-sw-vor:hover{background:linear-gradient(180deg,#ffe3a0,#e0aa4c);color:#3b2414;border-color:#fff0c8;box-shadow:0 10px 26px rgba(224,170,76,.35)}' +
      '.se-sw-vor i{background:#3b2414;color:#ffe3a0}' +
      '.se-sw-zu{position:absolute;top:10px;right:10px;width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,236,200,.12);color:#fff4e0;font-size:18px;cursor:pointer}' +
      '@media (prefers-reduced-motion:reduce){.se-sprachwahl,.se-sw-karte{animation:none}}';
    document.head.appendChild(st);
  }
  function spracheWahl(ersteMal) {
    if (!document.body || document.querySelector('.se-sprachwahl')) return;
    stilSprache();
    /* erstes Mal: vorgeschlagen ist die Sprache dieser Seite (der Kopf hat schon auf die Handy-Sprache umgeschaltet) */
    var vor = ersteMal ? (HIER_SPRACHE !== 'de' ? HIER_SPRACHE : geraeteSprache()) : HIER_SPRACHE;
    var w = document.createElement('div');
    w.className = 'se-sprachwahl'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
    w.setAttribute('aria-label', 'Sprache · Language · Idioma');
    var h = '<div class="se-sw-karte"><div class="se-sw-globus" aria-hidden="true">🌐</div>' +
      '<div class="se-sw-titel"><b>Sprache wählen</b><b>Choose your language</b><b>Elige tu idioma</b></div><div class="se-sw-liste">';
    SPRACHEN.forEach(function (s) {
      h += '<button type="button" class="se-sw-knopf' + (s[0] === vor ? ' se-sw-vor' : '') + '" data-l="' + s[0] + '" lang="' + s[0] + '">' +
        '<i aria-hidden="true">' + s[0].toUpperCase() + '</i><span><b>' + s[1] + '</b><small>' + s[2] + '</small></span>' +
        (!ersteMal && s[0] === HIER_SPRACHE ? '<em aria-hidden="true">✓</em>' : '') + '</button>';
    });
    h += '</div>' + (ersteMal ? '' : '<button type="button" class="se-sw-zu" data-l="" aria-label="Schließen · Close · Cerrar">✕</button>') + '</div>';
    w.innerHTML = h;
    function zu() { if (w.parentNode) w.parentNode.removeChild(w); }
    w.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button');
      if (!b) { if (e.target === w && !ersteMal) zu(); return; }
      var l = b.getAttribute('data-l');
      if (!l) { zu(); return; }
      w.classList.add('se-sw-weg');
      spracheSetzen(l);
      if (l === HIER_SPRACHE) setTimeout(zu, 200);
    });
    document.body.appendChild(w);
    try { (w.querySelector('.se-sw-vor') || w.querySelector('button')).focus({ preventScroll: true }); } catch (e) {}
  }
  /* Zum ersten Mal hier? Dann einmal fragen. Wer schon Spielstände hat, bleibt still bei Deutsch. */
  (function () {
    var l = null, alt = false;
    try { l = localStorage.getItem(SPRACHE_KEY); } catch (e) { return; }
    if (l) return;
    try {
      for (var i = 0; i < localStorage.length; i++) if ((localStorage.key(i) || '').indexOf('spiele-ecke-') === 0) { alt = true; break; }
    } catch (e) {}
    if (alt) { try { localStorage.setItem(SPRACHE_KEY, 'de'); } catch (e) {} return; }
    if (document.body) spracheWahl(true); else document.addEventListener('DOMContentLoaded', function () { spracheWahl(true); });
  })();
  /* Englisch/Spanisch: die Spiele dieser Sprache nach dem Öffnen der Startseite still im Hintergrund aufs Gerät holen,
     damit sie auch ohne Internet gehen (die deutschen liegen schon von Anfang an da) */
  function vorrat() {
    if (HIER_SPRACHE === 'de' || !('serviceWorker' in navigator) || !navigator.serviceWorker.controller || !document.querySelector('.se-inhalt')) return;
    var marke = HIER_SPRACHE + ' ' + FASSUNG, liste = (SP_DATEIEN && SP_DATEIEN[HIER_SPRACHE]) || [], i = 0;
    try { if (localStorage.getItem('spiele-ecke-vorrat') === marke) return; } catch (e) { return; }
    (function weiter() {
      if (i >= liste.length) { try { localStorage.setItem('spiele-ecke-vorrat', marke); } catch (e) {} return; }
      fetch(liste[i++] + '?v=' + parseInt(FASSUNG, 10)).then(function () { setTimeout(weiter, 250); }, function () {});
    })();
  }
  window.addEventListener('load', function () { setTimeout(vorrat, 4000); });

  window.SpieleEcke = {
    fassung: FASSUNG, pruefeUpdate: pruefe, sprache: HIER_SPRACHE,
    spracheWahl: function () { spracheWahl(false); }, spracheSetzen: spracheSetzen,
    vollbildGeht: VOLL_GEHT, vollbildAn: vollAn,
    vollbildSetzen: function (an) { try { if (an) localStorage.removeItem('se-vollbild'); else localStorage.setItem('se-vollbild', 'aus'); } catch (e) {} },
    spracheName: function () { for (var i = 0; i < SPRACHEN.length; i++) if (SPRACHEN[i][0] === HIER_SPRACHE) return SPRACHEN[i][1]; return 'Deutsch'; }
  };
})();

/* ═══ Vibration spürbar machen (23.12.2026) ═══
   Viele Spiele rucken nur 6 bis 25 Tausendstel – so kurz läuft der Motor in vielen Handys gar nicht an. Hier wird jeder Ruck auf
   eine spürbare Länge gebracht; ein starker Ruck wird nicht mehr vom nächsten kleinen abgewürgt. Wer Vibration (Wackeln, Rütteln)
   einschaltet, spürt sofort eine Probe. */
(function () {
  try {
    var n = window.navigator; if (!n || !n.vibrate || n.ruckSpuerbar) return;
    var alt = n.vibrate.bind(n), bis = 0;
    var ruck = function (m) {
      var a = Array.isArray(m) ? m.slice() : [m], jetzt = performance.now(), ganz = 0, i, klein = true;
      for (i = 0; i < a.length; i++) {
        a[i] = Math.max(0, +a[i] || 0);
        if (i % 2) { if (a[i] < 45) a[i] = 45; } else if (a[i] > 0) { if (a[i] >= 30) klein = false; if (a[i] < 50) a[i] = Math.round(28 + a[i] * 0.44); }
        ganz += a[i];
      }
      if (!ganz) { bis = 0; return alt(m); }
      if (jetzt < bis && ganz < bis - jetzt) return true;          /* der stärkere Ruck läuft zu Ende */
      if (klein && a.length < 2 && jetzt < bis + 40) return true;   /* viele kleine hintereinander: einzelne Ticks statt Dauerbrummen */
      bis = jetzt + ganz; return alt(a.length > 1 ? a : a[0]);
    };
    Object.defineProperty(n, 'vibrate', { configurable: true, writable: true, value: ruck });
    Object.defineProperty(n, 'ruckSpuerbar', { value: true });
    /* Probe beim Einschalten: Schalter vor und nach dem Tippen vergleichen (nach dem Tippen baut mancher sein Fenster neu) */
    var WORT = /vibr|wackel|r(ü|ue)ttel|shak|rumble|sacud|temblor/i, AN = /(^|[-_ ])(an|on)( |$)/, wahl = 'button,[role=switch],[role=button]';
    var roh = function (p) { return (p && p.innerHTML || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); };
    var text = function (b) { var t = roh(b), p = b.parentNode; return !WORT.test(t) && p && p.querySelectorAll && p.querySelectorAll(wahl).length === 1 ? roh(p) : t; };   /* Beschriftung steht manchmal neben dem Schalter */
    var stand = function (b) {
      var t = text(b); if (t.length > 110 || !WORT.test(t)) return null;
      if (AN.test(b.className || '') || b.getAttribute('aria-checked') === 'true' || b.getAttribute('aria-pressed') === 'true') return 1;
      for (var k = b.querySelectorAll('*'), i = 0; i < k.length; i++) if (typeof k[i].className === 'string' && AN.test(k[i].className)) return 1;
      return /(^|[ :✔])(an|on|activad[ao]|encendid[ao]|sí)( |$|[^a-zäöü ])/i.test(t.replace(/^\S+ /, '')) && !/(^|[ :])(aus|off|no|apagad[ao])( |$|[^a-zäöü ])/i.test(t) ? 1 : 0;
    };
    var schluessel = function (b) { return (b.getAttribute('data-a') || '') + '|' + (b.getAttribute('data-k') || '') + '|' + (b.getAttribute('data-s') || '') + '|' + (b.getAttribute('data-w') || '') + '|' + (b.getAttribute('data-schalter') || ''); };
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest && e.target.closest(wahl), vor = b ? stand(b) : null; if (vor !== 0) return; var s = schluessel(b);
      setTimeout(function () {
        var l = document.body.contains(b) ? [b] : [].slice.call(document.querySelectorAll(wahl)).filter(function (x) { return stand(x) != null && schluessel(x) === s; });
        if (l.some(function (x) { return stand(x) === 1; })) { bis = 0; ruck([90, 60, 90]); }
      }, 60);
    }, true);
  } catch (e) { /* ohne Vibration geht alles weiter */ }
})();

/* Merkt sich, wann welches Spiel hier zuletzt wirklich gespielt wurde (mindestens zehnmal getippt) – nur auf diesem Gerät.
   Daran erkennt die Startseite der anderen App, dass hier weitergespielt wurde. */
(function () {
  try {
    if (!document.body || !document.body.classList.contains('se-spielseite')) return;
    var K = 'spiele-ecke-gespielt', id = (location.pathname.split('/').pop() || '').replace(/(\.(en|es))?\.html?$/, ''), n = 0;
    if (!id) return;
    var merke = function () {
      if (n < 10) return;
      try { var d = JSON.parse(localStorage.getItem(K) || '{}') || {}; d[id] = Date.now(); localStorage.setItem(K, JSON.stringify(d)); } catch (e) { /* dann eben nicht */ }
    };
    ['pointerdown', 'keydown'].forEach(function (a) { window.addEventListener(a, function (e) { if (!e.repeat && ++n === 10) merke(); }, { capture: true, passive: true }); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) merke(); });
    window.addEventListener('pagehide', merke);
  } catch (e) { /* ohne geht es auch */ }
})();
