/* Spiele-Ecke – gemeinsamer Teil für alle Seiten.
   - Merkt sich die Dateien auf dem Gerät (Service Worker) → nach dem ersten Öffnen geht alles auch ohne Internet.
   - Grundregel: eine neue Fassung wird NIE still eingespielt. Es erscheint oben der Knopf
     „🔄 Neue Version da – jetzt aktualisieren“; erst ein Tipp darauf holt sie. */
(function () {
  'use strict';
  var FASSUNG = '35 (12.12.2026)';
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

  /* 12.12.: „viewport-fit=cover“ (bis unter Kerbe und Strich zeichnen) steht nicht mehr fest in den Seiten –
     Android-Chrome hat es sich beim Öffnen gemerkt und die Knöpfe erst nach einem App-Wechsel richtig gesetzt.
     Nur iPhone/iPad schalten es hier ein, dort rechnet die Seite mit den sicheren Rändern (env(safe-area-inset-*)). */
  if (IPAD || /iPhone|iPod/.test(ua)) {
    try {
      var vpA = document.querySelector('meta[name="viewport"]');
      if (vpA && !/viewport-fit/i.test(vpA.content)) vpA.content += ', viewport-fit=cover';
    } catch (e) {}
  }

  /* ---------- Android: Knöpfe nie unter der Knopfleiste (12.12.2026) ----------
     In der installierten App zeichnete Chrome die Seite bis unter die Android-Leiste mit ◀ ● ■ –
     die untersten Knöpfe waren dann verdeckt. Darum am Android-Handy ohne „viewport-fit=cover“
     (dann bleibt die Seite über der Leiste). Reicht sie trotzdem bis an den Bildschirmrand,
     rückt alles Untere um die Höhe der Leiste nach oben (--se-nav). */
  if (/Android/i.test(ua) && !APFEL) {
    try {
      var vpMeta = document.querySelector('meta[name="viewport"]');
      if (vpMeta && /viewport-fit\s*=\s*cover/i.test(vpMeta.content)) vpMeta.content = vpMeta.content.replace(/\s*,?\s*viewport-fit\s*=\s*cover/i, '');
    } catch (e) {}
    var sicherUnten = function () {
      var p = document.createElement('div');
      p.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:env(safe-area-inset-bottom);visibility:hidden;pointer-events:none';
      (document.body || document.documentElement).appendChild(p);
      var h = p.offsetHeight; p.parentNode.removeChild(p); return h;
    };
    var navPruefen = function () {
      var hoch = window.innerHeight, breit = window.innerWidth, schirm = Math.max(screen.height || 0, screen.width || 0), nav = 0;
      /* hochkant in der App: zwischen Bildschirm und Seite ist kaum Platz (nur die Uhr-Leiste oben) → die Seite steckt unter der Knopfleiste */
      if (ALS_APP && hoch > breit && schirm && schirm - hoch < 40 && sicherUnten() < 1) nav = 48;
      document.documentElement.style.setProperty('--se-nav', nav + 'px');
      document.documentElement.classList.toggle('se-navleiste', nav > 0);
    };
    navPruefen();
    window.addEventListener('resize', navPruefen);
    window.addEventListener('orientationchange', function () { setTimeout(navPruefen, 300); });
    window.addEventListener('load', navPruefen);
    /* 12.12.: das App-Fenster bekommt seine endgültige Größe manchmal erst kurz nach dem Start bzw. nach einem App-Wechsel */
    window.addEventListener('pageshow', navPruefen);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { navPruefen(); setTimeout(navPruefen, 400); } });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', navPruefen);
    setTimeout(navPruefen, 500); setTimeout(navPruefen, 1500);
  }

  /* Speicher möglichst festhalten (Safari und installierte Apps fragen dabei nicht nach) */
  try { if ((APFEL || ALS_APP) && !/Firefox/.test(ua) && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) {}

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

  window.SpieleEcke = { fassung: FASSUNG, pruefeUpdate: pruefe };
})();
