/* Spiele-Ecke – gemeinsamer Startbildschirm für alle Spiele (12.12.2026)
   Ein Teil für alle: jedes Spiel gibt Farbwelt, Titel, Maskottchen und Knöpfe dazu.
   SpielStartbild.zeige(wurzel, cfg) legt den Startbildschirm über das Spiel; das Spiel darf darunter als bewegter
   Hintergrund weiterlaufen (hintergrund: 'demo') oder es gibt einen eigenen bunten Hintergrund (hintergrund: 'voll').
   Akku: alle Bewegungen (Glanz, Wackeln, Schweben) hören nach einigen Durchgängen von selbst auf.
   Spielschrift „Lilita One“ von Juan Montoreano, frei unter der SIL Open Font License 1.1 (scripts.sil.org/OFL), eingebettet. */
/* ═══ Bilderschutz (19.12.2026) ═══
   Liegt das Spiel am Handy im Hintergrund, wirft das Gerät gern alles weg, was auf der Grafikkarte liegt: gemalte Bilder sind dann
   leer, in 3D fehlen Licht und Spiegelungen. Darum: gemerkte Bilder liegen im normalen Speicher (getContext mit willReadFrequently),
   alles andere wird hier beim Zurückkommen neu gemalt. */
(function () {
'use strict';
var SB = window.SpielBilder = window.SpielBilder || {}, OFFEN = [];
if (SB.fassung >= 3) return;   /* in einer App liegen mehrere Spiele auf derselben Seite: Es gilt die neueste Fassung */
SB.fassung = 3;
/* ruft fn(), sobald das Spiel (el) wieder zu sehen ist oder ein Bild darin verloren war. Ist das Spiel gerade ausgehängt (in einer
   App ein anderer Bereich gewählt), wird es nachgeholt, sobald es wieder da ist. weg() beendet das. */
SB.wieder = function (el, fn) {
  var tot = false, offen = false, uhren = [], ro = null, ich = { el: el, weg: weg };
  function los() {
    if (tot) return;
    if (!el.isConnected) { offen = true; return; }
    offen = false;
    if (document.hidden) return;
    try { fn(); } catch (e) { try { console.error(e); } catch (x) { /* egal */ } }
  }
  function plan() { uhren.forEach(clearTimeout); uhren = [40, 500, 2000].map(function (ms) { return setTimeout(los, ms); }); }
  function sicht() { if (!document.hidden) plan(); }
  function seite(e) { if (e.persisted) plan(); }
  function zurueck() { if (offen && el.isConnected) { offen = false; plan(); } }
  function weg() {
    tot = true; uhren.forEach(clearTimeout); var i = OFFEN.indexOf(ich); if (i >= 0) OFFEN.splice(i, 1);
    document.removeEventListener('visibilitychange', sicht); window.removeEventListener('pageshow', seite); window.removeEventListener('resize', zurueck); if (ro) ro.disconnect();
    el.removeEventListener('contextrestored', plan, true); el.removeEventListener('webglcontextrestored', plan, true);
  }
  document.addEventListener('visibilitychange', sicht); window.addEventListener('pageshow', seite); window.addEventListener('resize', zurueck);
  if (window.ResizeObserver) { ro = new ResizeObserver(zurueck); ro.observe(el); }   // meldet sich auch, wenn el wieder eingehängt wird
  el.addEventListener('contextrestored', plan, true); el.addEventListener('webglcontextrestored', plan, true);
  OFFEN.push(ich); return weg;
};
/* Das Spiel auf diesem Platz wird ganz abgebaut (App: ein anderes Spiel wird geöffnet): nichts mehr nachmalen, nichts mehr festhalten */
SB.wegVon = function (platz) { OFFEN.slice().forEach(function (e) { if (platz.contains(e.el)) e.weg(); }); };
/* Ist das gemalte Bild ganz leer (durchsichtig)? */
SB.leer = function (cv) {
  try {
    if (!cv || !cv.width || !cv.height) return false;
    var p = document.createElement('canvas'), x, d, i; p.width = p.height = 8; x = p.getContext('2d', { willReadFrequently: true });
    x.drawImage(cv, 0, 0, 8, 8); d = x.getImageData(0, 0, 8, 8).data;
    for (i = 3; i < d.length; i += 4) if (d[i]) return false;
    return true;
  } catch (e) { return false; }
};
/* Der Eingriff in three.js steht für sich: Er bleibt, solange die Seite offen ist, und darf deshalb nichts von einem Spiel festhalten */
function lichtMerken(T) {
  var P = T.PMREMGenerator && T.PMREMGenerator.prototype;
  if (P && P.fromScene && !P.seAlt) {
    P.seAlt = P.fromScene;
    P.fromScene = function () {
      var ziel = this.seAlt.apply(this, arguments), L = this._renderer && this._renderer.seLicht, e;
      if (L && ziel && ziel.texture) {
        e = { a: arguments, z: ziel }; L.push(e); if (L.length > 6) L.shift();
        ziel.texture.addEventListener('dispose', function () { var i = L.indexOf(e); if (i >= 0) L.splice(i, 1); });
      }
      return ziel;
    };
  }
}
/* 3D: merkt sich, woraus das Licht (Spiegelungen) eines Renderers gemacht wurde, und macht es nach einem Ausfall neu –
   gleich nach „new WebGLRenderer“ aufrufen; malen() zeichnet danach ein frisches Bild */
SB.drei = function (T, r, malen) {
  lichtMerken(T);
  r.seLicht = [];
  r.domElement.addEventListener('webglcontextrestored', function () {
    r.seLicht.slice().forEach(function (e) {
      try {
        var pm = new T.PMREMGenerator(r); pm._allocateTarget = function () { return e.z; };
        pm.seAlt.apply(pm, e.a); pm.dispose();
      } catch (x) { try { console.error(x); } catch (y) { /* egal */ } }
    });
    if (r.shadowMap) r.shadowMap.needsUpdate = true;
    if (malen) [0, 300, 1200].forEach(function (ms) { setTimeout(function () { if (r.shadowMap) r.shadowMap.needsUpdate = true; try { malen(); } catch (x) { /* Spiel ist schon zu */ } }, ms); });
  });
};
/* Ein Bild nur kurz auspacken (26.12.2026). Was als <img> auf eine Malfläche kommt, behält der Browser fertig ausgepackt in seinem
   Vorrat, auch wenn das Spiel längst zu ist: 45 bis 300 MB je Spiel, und die üblichen Messungen zeigen das nicht. Ein Bitmap ist nach
   close() wirklich weg. bitmap(adresse) liefert es, auspacken(adresse, tu) macht alles in einem: tu(bild) malt oder liest es, danach
   ist es wieder weg, höchstens drei zugleich. Auf alten Geräten ohne Bitmap kommt es wie früher als <img>. */
SB.bitmap = function (a) {
  function alt() { return new Promise(function (ok, nein) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { nein(new Error('Bild kaputt')); }; im.src = a; }); }
  return new Promise(function (ok) {
    var m = /^data:([^;,]+);base64,/.exec(a), b, u, i; if (!m || !window.createImageBitmap) return ok(alt());
    b = atob(a.slice(m[0].length)); u = new Uint8Array(b.length); for (i = 0; i < u.length; i++) u[i] = b.charCodeAt(i);
    ok(createImageBitmap(new Blob([u], { type: m[1] }), { colorSpaceConversion: 'none' }));
  }).catch(alt);
};
var packOffen = 0, packWartet = [];
function packWeiter() {
  if (packOffen >= 3 || !packWartet.length) return; packOffen++; var q = packWartet.shift();
  SB.bitmap(q[0]).then(function (im) { try { return q[1](im); } finally { if (im.close) im.close(); } }).then(q[2], q[3]).then(function () { packOffen--; packWeiter(); });
}
SB.auspacken = function (adresse, tu) { return new Promise(function (ok, nein) { packWartet.push([adresse, tu, ok, nein]); packWeiter(); }); };
/* 3D: fertig gemalte Bilder schlank machen (26.12.2026). Liegt ein gemaltes Bild auf der Grafikkarte, braucht seine Malfläche niemand
   mehr – sie belegt aber weiter Speicher (2048 × 2048 Punkte = 16 MB). Kettenkrach hatte 19 davon, rund 300 MB: So hungrige Spiele
   macht das Handy einfach zu. schlank(t) hebt statt der Malfläche ein gepacktes Bild auf (1 bis 3 MB) und gibt die Malfläche frei.
   Was schon auf der Grafikkarte liegt, bleibt, wie es ist; nach einem Ausfall kommt es aus dem gepackten Bild zurück.
   Nur für Bilder, an denen danach niemand mehr malt. Klappt etwas nicht, bleibt einfach alles beim Alten. art: 'image/jpeg' für Bilder
   ohne Durchsichtiges (schneller), sonst WebP. Meldet true, wenn es geklappt hat. */
SB.schlank = function (t, art, guete) {
  var c = t && t.image;
  if (!c || !c.getContext || !c.toBlob || c.width * c.height < 65536) return Promise.resolve(false);
  return new Promise(function (ok) {
    try {
      c.toBlob(function (b) {
        if (!b) return ok(false);
        var im = new Image(), u = URL.createObjectURL(b);
        im.onerror = function () { URL.revokeObjectURL(u); ok(false); };
        im.onload = function () {
          if (t.image !== c) { URL.revokeObjectURL(u); return ok(false); }
          t.image = im; c.width = c.height = 1; ok(true);
        };
        im.src = u;
      }, art || 'image/webp', guete || 0.92);
    } catch (e) { ok(false); }
  });
};
/* dasselbe nebenbei für viele Bilder: liefert eine Liste, in die das Spiel seine fertig gemalten Bilder legt. Gepackt wird jedes erst,
   wenn es auf der Grafikkarte liegt – dort bleibt das Original, das gepackte ist nur die Reserve für einen Ausfall. Eins nach dem
   anderen mit Pausen, damit nichts ruckelt. liste.aus = true beendet es (Spiel verlassen). */
SB.schlankAlle = function (r) {
  var liste = [], ruhe = 0;
  function da(t) { try { return r.properties.get(t).__version === t.version; } catch (e) { return false; } }
  function weiter() {
    if (liste.aus || ruhe > 90) return;
    for (var i = 0; i < liste.length; i++) if (da(liste[i])) { ruhe = 0; SB.schlank(liste.splice(i, 1)[0]).then(function () { setTimeout(weiter, 150); }); return; }
    ruhe++; setTimeout(weiter, 4000);
  }
  setTimeout(weiter, 2500);
  return liste;
};
})();
(function () {
'use strict';
if (window.SpielStartbild) return;
var SCHRIFT = 'ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif';
var TITEL = '"SpielSchrift",' + SCHRIFT;
var EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';

function schriftLaden() {
  if (document.getElementById('se-spielschrift')) return;
  var s = document.createElement('style'); s.id = 'se-spielschrift';
  s.textContent = "@font-face{font-family:'SpielSchrift';font-style:normal;font-weight:400;font-display:swap;src:url(data:font/woff2;base64," +
    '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' + ") format('woff2')}";
  document.head.appendChild(s);
}

var CSS = '' +
  '.sb{position:absolute;inset:0;z-index:var(--sbz,15);display:flex;flex-direction:column;overflow:hidden;color:#fff;font-family:' + SCHRIFT + ';font-size:16px;line-height:1.25;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;animation:sbRein .35s ease-out both;text-align:left}' +
  '.sb *{box-sizing:border-box}' +
  '.sb :where(button){font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;border:0;margin:0;padding:0;background:none}' +
  '.sb.sb-weg{animation:sbRaus .28s ease-in forwards;pointer-events:none}' +
  '@keyframes sbRein{from{opacity:0}}' +
  '@keyframes sbRaus{to{opacity:0;transform:scale(1.04)}}' +
  /* Hintergrund */
  '.sb-grund,.sb-deko{position:absolute;inset:0;pointer-events:none}' +
  '.sb-voll .sb-grund{background:radial-gradient(130% 75% at 50% 26%,var(--sc) 0%,var(--sa) 40%,var(--sb) 100%)}' +
  '.sb-voll .sb-grund::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(135deg,rgba(255,255,255,.055) 0 22px,rgba(255,255,255,0) 22px 44px)}' +
  '.sb-demo .sb-grund{background:linear-gradient(rgba(var(--sbr),.78) 0%,rgba(var(--sbr),.3) 24%,rgba(var(--sbr),.38) 50%,rgba(var(--sbr),.9) 74%,rgba(var(--sbr),.97) 100%)}' +
  '.sb-demo .sb-grund::after{content:"";position:absolute;left:0;right:0;top:0;height:62%;background:radial-gradient(55% 50% at 50% 50%,rgba(var(--scr),.42),rgba(var(--scr),0))}' +
  '.sb-deko i{position:absolute;font-style:normal;line-height:1;font-family:' + EMO + ';opacity:.3;animation:sbTreib var(--d,7s) ease-in-out var(--v,0s) 6 alternate both}' +
  '@keyframes sbTreib{from{transform:translateY(0) rotate(var(--r,0deg))}to{transform:translateY(-18px) rotate(calc(var(--r,0deg) + 12deg))}}' +
  /* oben: Heim + Pillen */
  '.sb-oben{position:relative;flex:none;display:flex;align-items:center;gap:8px;padding:calc(10px + env(safe-area-inset-top)) 12px 0}' +
  '.sb-oben .sb-luecke{flex:1}' +
  '.sb-pillen{display:flex;gap:6px;flex:none}' +
  '.sb-eng .sb-heim span{display:none}' +
  '.sb-eng .sb-pille{padding:0 10px 0 7px}' +
  '.sb-eng .sb-oben{gap:6px;padding-left:10px;padding-right:10px}' +
  '.sb .sb-heim,.sb-pille{display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 13px;border-radius:20px;background:rgba(0,0,0,.3);border:1.5px solid rgba(255,255,255,.3);box-shadow:0 2px 8px rgba(0,0,0,.2);font-size:14.5px;font-weight:800;white-space:nowrap}' +
  '.sb .sb-heim:active{transform:translateY(2px)}' +
  '.sb-pille{padding:0 12px 0 9px}' +
  '.sb-pille i{font-style:normal;font-size:18px;font-family:' + EMO + '}' +
  '.sb-pille i .sb-bild{width:24px;height:24px;display:block;margin:0 -2px}' +
  '.sb-ks .sb-bild{width:118%;height:118%;display:block;object-fit:contain;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}' +
  '.sb-pille b{font-family:' + TITEL + ';font-weight:400;font-size:18px;letter-spacing:.3px;color:#ffe27f;text-shadow:0 2px 0 rgba(0,0,0,.35)}' +
  /* Mitte: Maskottchen + Logo-Schriftzug */
  '.sb-mitte{position:relative;flex:1 1 auto;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4px 14px 8px}' +
  '.sb-maskott{position:relative;width:136px;height:136px;flex:none;display:flex;align-items:center;justify-content:center;animation:sbPlopp .6s cubic-bezier(.2,1.6,.4,1) .05s both}' +
  '.sb-strahl{position:absolute;left:50%;top:50%;width:400px;height:400px;margin:-200px 0 0 -200px;border-radius:50%;background:repeating-conic-gradient(rgba(255,255,255,.16) 0deg 9deg,rgba(255,255,255,0) 9deg 22.5deg);-webkit-mask:radial-gradient(circle,#000 12%,rgba(0,0,0,0) 66%);mask:radial-gradient(circle,#000 12%,rgba(0,0,0,0) 66%);animation:sbDreh 50s linear 2;pointer-events:none}' +
  '@keyframes sbDreh{to{transform:rotate(360deg)}}' +
  '.sb-maskott::before{content:"";position:absolute;inset:6px;border-radius:50%;background:radial-gradient(circle at 50% 42%,rgba(255,255,255,.5),rgba(var(--scr),.35) 45%,rgba(var(--scr),0) 70%)}' +
  '.sb-figur{position:relative;font-size:86px;line-height:1;font-family:' + EMO + ';filter:drop-shadow(0 8px 8px rgba(0,0,0,.35));animation:sbSchweb 2.6s ease-in-out .7s 6 alternate}' +
  '.sb-figur svg{display:block;width:112px;height:112px}' +
  '@keyframes sbSchweb{to{transform:translateY(-9px) rotate(3deg)}}' +
  '@keyframes sbPlopp{from{transform:scale(.3);opacity:0}}' +
  '.sb-logo{margin:2px 0 0;padding:0;font-weight:400;text-align:center;line-height:.98;transform:rotate(-4deg);animation:sbLogo .7s cubic-bezier(.2,1.5,.4,1) .12s both,sbWackel 3.4s ease-in-out 1s 3}' +
  '@keyframes sbLogo{from{transform:rotate(-4deg) scale(.4);opacity:0}}' +
  '@keyframes sbWackel{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(-1.5deg) scale(1.03)}}' +
  '.sb-zl{position:relative;display:block;white-space:nowrap;font-family:' + TITEL + ';letter-spacing:.02em}' +
  '.sb-zl .sb-r{display:block;color:var(--sb);-webkit-text-stroke:.17em var(--sb);text-shadow:0 .1em 0 var(--sb),0 .16em .2em rgba(0,0,0,.5)}' +
  '.sb-zl .sb-f{position:absolute;left:0;right:0;top:0;background:linear-gradient(#ffffff 30%,var(--sh) 100%);-webkit-background-clip:text;background-clip:text;color:transparent}' +
  '.sb-zl.sb-z2 .sb-f{background-image:linear-gradient(var(--sg1) 25%,var(--sg2) 100%)}' +
  '.sb-unter{margin:14px 0 0;max-width:94%;padding:6px 15px;border-radius:16px;background:rgba(0,0,0,.26);font-size:15px;font-weight:800;text-align:center;line-height:1.3;animation:sbPop .45s .3s both}' +
  /* unten: großer Spielen-Knopf + Kacheln */
  '.sb-unten{position:relative;flex:none;width:100%;max-width:520px;margin:0 auto;display:flex;flex-direction:column;align-items:stretch;gap:12px;padding:0 14px calc(14px + env(safe-area-inset-bottom))}' +
  '.sb .sb-los{position:relative;overflow:hidden;min-height:76px;border-radius:26px;background:linear-gradient(var(--sl1),var(--sl2));box-shadow:0 6px 0 var(--sl3),0 14px 26px rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.55);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:8px 14px 10px;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.28);animation:sbPop .5s cubic-bezier(.2,1.5,.4,1) .22s both,sbPuls 2.4s ease-in-out 1.4s 6}' +
  '.sb .sb-los:active{transform:translateY(5px);box-shadow:0 1px 0 var(--sl3),0 6px 12px rgba(0,0,0,.3),inset 0 2px 0 rgba(255,255,255,.55)}' +
  '.sb-los::before{content:"";position:absolute;left:8px;right:8px;top:4px;height:44%;border-radius:22px 22px 50% 50%/22px 22px 16px 16px;background:linear-gradient(rgba(255,255,255,.5),rgba(255,255,255,.06));pointer-events:none}' +
  '.sb-los::after{content:"";position:absolute;top:0;bottom:0;left:-45%;width:35%;background:linear-gradient(100deg,rgba(255,255,255,0),rgba(255,255,255,.5),rgba(255,255,255,0));transform:skewX(-20deg);animation:sbGlanz 3.4s ease-in-out 1.6s 4;pointer-events:none}' +
  '@keyframes sbGlanz{0%,55%{left:-45%}100%{left:125%}}' +
  '@keyframes sbPuls{0%,100%{transform:scale(1)}50%{transform:scale(1.035)}}' +
  '@keyframes sbPop{from{transform:scale(.6) translateY(16px);opacity:0}}' +
  '.sb-los b{position:relative;display:flex;align-items:center;gap:11px;font-family:' + TITEL + ';font-weight:400;font-size:34px;line-height:1;letter-spacing:.03em}' +
  '.sb-los b svg{width:.78em;height:.78em;flex:none;filter:drop-shadow(0 2px 0 rgba(0,0,0,.25))}' +
  '.sb-los small{position:relative;font-size:13.5px;font-weight:800;opacity:.96;text-shadow:0 1px 0 rgba(0,0,0,.3);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
  '.sb-los small:empty{display:none}' +
  'html:lang(en) .sb-los small,html:lang(es) .sb-los small{white-space:normal;text-align:center;line-height:1.15;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}' +
  '.sb-kacheln{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
  '.sb .sb-kachel{position:relative;overflow:hidden;min-height:60px;border-radius:18px;background:linear-gradient(var(--k1),var(--k2));box-shadow:0 4px 0 var(--k3),0 8px 14px rgba(0,0,0,.25),inset 0 1.5px 0 rgba(255,255,255,.45);display:flex;align-items:center;gap:9px;padding:7px 10px;text-align:left;color:#fff;animation:sbPop .45s cubic-bezier(.2,1.5,.4,1) both}' +
  '.sb .sb-kachel:active{transform:translateY(3px);box-shadow:0 1px 0 var(--k3),inset 0 1.5px 0 rgba(255,255,255,.45)}' +
  '.sb-kachel:last-child:nth-child(odd){grid-column:1/-1}' +
  '.sb-kachel::before{content:"";position:absolute;left:5px;right:5px;top:3px;height:42%;border-radius:15px 15px 40% 40%/15px 15px 10px 10px;background:linear-gradient(rgba(255,255,255,.38),rgba(255,255,255,0));pointer-events:none}' +
  '.sb-ks{position:relative;flex:none;width:40px;height:40px;border-radius:13px;background:rgba(255,255,255,.24);display:flex;align-items:center;justify-content:center;font-size:23px;line-height:1;font-family:' + EMO + '}' +
  '.sb-kt{position:relative;flex:1 1 auto;min-width:0;display:flex;flex-direction:column}' +
  '.sb-kt b{font-family:' + TITEL + ';font-weight:400;font-size:18px;letter-spacing:.02em;line-height:1.05;white-space:nowrap;text-shadow:0 2px 0 rgba(0,0,0,.22)}' +
  '.sb-kt small{font-size:11.5px;font-weight:800;opacity:.92;line-height:1.2;margin-top:2px;text-shadow:0 1px 0 rgba(0,0,0,.2)}' +
  '.sb-kt small:empty{display:none}' +
  '.sb-kachel.sb-punkt::after{content:"";position:absolute;top:7px;right:8px;width:12px;height:12px;border-radius:50%;background:#ff4d3d;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.3)}' +
  '.sb-kachel.sb-punkt .sb-kt{padding-right:11px}.sb-kachel.sb-punkt .sb-kt b{white-space:normal}' +
  '.sb-ohneAnim *,.sb-ohneAnim{animation:none!important}' +
  /* kurz (niedriges Handy) und quer */
  '.sb-kurz .sb-maskott{width:100px;height:100px}' +
  '.sb-kurz .sb-figur{font-size:62px}' +
  '.sb-kurz .sb-figur svg{width:84px;height:84px}' +
  '.sb-kurz .sb-unter{margin-top:9px;font-size:13.5px}' +
  '.sb-kurz .sb-los{min-height:64px}' +
  '.sb-kurz .sb-los b{font-size:29px}' +
  '.sb-kurz .sb-kachel{min-height:52px}' +
  '.sb-kurz .sb-unten{gap:10px}' +
  '.sb-quer{display:grid;grid-template-columns:minmax(0,1fr) minmax(290px,46%);grid-template-rows:auto minmax(0,1fr)}' +
  '.sb-quer .sb-oben{grid-column:1/-1}' +
  '.sb-quer .sb-mitte{grid-column:1;grid-row:2}' +
  '.sb-quer .sb-unten{grid-column:2;grid-row:2;justify-content:center;padding-top:6px;overflow-y:auto}' +
  '.sb-quer .sb-maskott{width:86px;height:86px}' +
  '.sb-quer .sb-figur{font-size:54px}' +
  '.sb-quer .sb-figur svg{width:72px;height:72px}' +
  '.sb-quer .sb-unter{margin-top:8px;font-size:13px}' +
  '.sb-quer .sb-los{min-height:60px}' +
  '.sb-quer .sb-los b{font-size:28px}' +
  '.sb-quer .sb-kachel{min-height:50px}' +
  '.sb-quer .sb-unten{gap:9px}';

function stilLaden() {
  if (document.getElementById('se-startbild-stil')) return;
  var s = document.createElement('style'); s.id = 'se-startbild-stil'; s.textContent = CSS; document.head.appendChild(s);
}
function rgb(h) {
  h = String(h || '#000').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&');
  var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(',');
}
function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
/* Symbol einer Kachel/Pille: eigenes Bild (bild: Adresse eines Bildes), sonst das Emoji (sym) */
function symbolHtml(x) {
  if (x.bild && /^(data:image\/|[\w.\/-]+\.(png|webp|svg)$)/.test(x.bild)) return '<img class="sb-bild" src="' + esc(x.bild) + '" alt="">';
  return esc(x.sym);
}
var PFEIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5c0-1.2 1.3-1.9 2.3-1.3l11 7.5c.9.6.9 2 0 2.6l-11 7.5C8.3 21.4 7 20.7 7 19.5z" fill="#fff"/></svg>';

/* Farbwelten-Vorgaben: a = Hauptfarbe, b = dunkel, c = hell/Leuchten, h = Schrift-Verlauf unten, g = zweite Titelzeile, l = Spielen-Knopf */
var WELT0 = { a: '#2a63d6', b: '#0c1f55', c: '#6fd0ff', h: '#cfe9ff', g: ['#ffe680', '#ffa41b'], l: ['#9bf06a', '#3fae2c', '#257218'] };

function zeige(wurzel, cfg) {
  schriftLaden(); stilLaden();
  cfg = cfg || {};
  var w = {}, k; for (k in WELT0) w[k] = WELT0[k]; for (k in (cfg.welt || {})) w[k] = cfg.welt[k];
  var root = document.createElement('div');
  root.className = 'sb ' + (cfg.hintergrund === 'demo' ? 'sb-demo' : 'sb-voll') + (cfg.klasse ? ' ' + cfg.klasse : '');
  /* eigener Look je Spiel: zusätzliche Regeln (einmal je Spiel) */
  if (cfg.css && cfg.klasse && !document.getElementById('sb-css-' + cfg.klasse)) {
    var ec = document.createElement('style'); ec.id = 'sb-css-' + cfg.klasse; ec.textContent = cfg.css; document.head.appendChild(ec);
  }
  var st = root.style;
  st.setProperty('--sa', w.a); st.setProperty('--sb', w.b); st.setProperty('--sc', w.c); st.setProperty('--sh', w.h);
  st.setProperty('--sbr', rgb(w.b)); st.setProperty('--scr', rgb(w.c));
  st.setProperty('--sg1', w.g[0]); st.setProperty('--sg2', w.g[1]);
  st.setProperty('--sl1', w.l[0]); st.setProperty('--sl2', w.l[1]); st.setProperty('--sl3', w.l[2]);
  if (cfg.z) st.setProperty('--sbz', cfg.z);

  var titel = cfg.titel || ['Spiel'], groessen = cfg.titelGroesse || [46, 62];
  var fig = cfg.maskottchen || '🎮';
  var h = '<div class="sb-grund"></div><div class="sb-deko"></div>' +
    '<div class="sb-oben">' + (cfg.heim ? '<button type="button" class="sb-heim" data-sb="heim" title="Zurück zu allen Spielen">🏠<span> Alle Spiele</span></button>' : '') +
      '<span class="sb-luecke"></span><span class="sb-pillen"></span></div>' +
    '<div class="sb-mitte"><div class="sb-maskott"><div class="sb-strahl"></div><div class="sb-figur">' + (cfg.figurHtml || (fig.indexOf('<svg') === 0 ? fig : esc(fig))) + '</div></div>' +
      '<h1 class="sb-logo">' + titel.map(function (z, i) {
        return '<span class="sb-zl sb-z' + (i + 1) + '" data-gross="' + (groessen[i] || groessen[groessen.length - 1]) + '"><span class="sb-r">' + esc(z) + '</span><span class="sb-f" aria-hidden="true">' + esc(z) + '</span></span>';
      }).join('') + '</h1>' +
      (cfg.unter ? '<p class="sb-unter">' + esc(cfg.unter) + '</p>' : '') + '</div>' +
    '<div class="sb-unten"><button type="button" class="sb-los" data-sb="los"><b>' + PFEIL + '<span class="sb-lt"></span></b><small class="sb-lu"></small></button>' +
      '<div class="sb-kacheln"></div></div>';
  root.innerHTML = h;
  var deko = root.querySelector('.sb-deko');
  if (cfg.deko && cfg.deko.length) {
    var n = cfg.hintergrund === 'demo' ? 0 : (cfg.dekoZahl || 9), s0 = 7;
    for (var i = 0; i < n; i++) {
      s0 = (s0 * 9301 + 49297) % 233280; var r1 = s0 / 233280;
      s0 = (s0 * 9301 + 49297) % 233280; var r2 = s0 / 233280;
      var d = document.createElement('i'); d.textContent = cfg.deko[i % cfg.deko.length];
      /* an den Rändern verteilt, die Mitte bleibt frei für Logo und Knöpfe */
      var links = i % 2 ? 62 + r1 * 30 : 2 + r1 * 28;
      d.style.cssText = 'left:' + links.toFixed(1) + '%;top:' + (4 + (i / n) * 84 + r2 * 6).toFixed(1) + '%;font-size:' + Math.round(22 + r2 * 24) + 'px;--r:' + Math.round(r1 * 40 - 20) + 'deg;--d:' + (5 + r2 * 4).toFixed(1) + 's;--v:' + (-r1 * 4).toFixed(1) + 's';
      deko.appendChild(d);
    }
  }
  wurzel.appendChild(root);

  function malePillen() {
    root.querySelector('.sb-pillen').innerHTML = (cfg.pillen || []).map(function (p) {
      return '<span class="sb-pille" title="' + esc(p.titel || '') + '"><i>' + symbolHtml(p) + '</i><b>' + esc(p.wert) + '</b></span>';
    }).join('');
    engPruefen();
  }
  function engPruefen() {
    root.classList.remove('sb-eng');
    var oben = root.querySelector('.sb-oben');
    if (oben && oben.clientWidth && oben.scrollWidth > oben.clientWidth + 1) root.classList.add('sb-eng');
  }
  function maleLos() {
    var H = cfg.haupt || {};
    root.querySelector('.sb-lt').textContent = H.text || 'Spielen';
    root.querySelector('.sb-lu').textContent = H.unter || '';
  }
  function maleKacheln(mitAnim) {
    root.querySelector('.sb-kacheln').innerHTML = (cfg.kacheln || []).map(function (kc, i) {
      var f = kc.farbe || ['#ff9a3d', '#f0612a', '#b63d14'];
      return '<button type="button" class="sb-kachel' + (kc.punkt ? ' sb-punkt' : '') + '" data-sb="k' + i + '" style="--k1:' + f[0] + ';--k2:' + f[1] + ';--k3:' + f[2] + ';animation-delay:' + (mitAnim ? (0.34 + i * 0.07).toFixed(2) + 's' : '0s;animation:none') + '"' + (kc.titel ? ' title="' + esc(kc.titel) + '"' : '') + '>' +
        '<span class="sb-ks">' + symbolHtml(kc) + '</span><span class="sb-kt"><b>' + esc(kc.text) + '</b><small>' + esc(kc.unter || '') + '</small></span></button>';
    }).join('');
  }
  malePillen(); maleLos(); maleKacheln(true);

  /* Knopf-Titel bleiben einzeilig: passt einer nicht, wird nur seine Schrift etwas kleiner (schmale Handys) */
  function knopfSchrift() {
    [].forEach.call(root.querySelectorAll('.sb-kt b'), function (b) {
      b.style.fontSize = '';
      var w = b.clientWidth, s = b.scrollWidth;
      if (w && s > w + 1) b.style.fontSize = Math.max(12, Math.floor(parseFloat(getComputedStyle(b).fontSize) * w / s * 10) / 10) + 'px';
    });
  }

  /* Größe: quer / kurz und Logo auf Breite einpassen */
  function einpassen() {
    var W = root.clientWidth, H = root.clientHeight; if (!W || !H) return;
    var quer = W > H * 1.15 && H < 620;
    root.classList.toggle('sb-quer', quer);
    root.classList.toggle('sb-kurz', !quer && H < 700);
    /* schmal: „Alle Spiele“ nur als 🏠, damit Geld & Co. in eine Zeile passen */
    engPruefen();
    var faktor = quer ? 0.7 : H < 700 ? 0.84 : 1;
    if (W < 380 && !quer) faktor *= 0.92;
    var mitte = root.querySelector('.sb-mitte'), max = mitte.clientWidth - 30;
    [].forEach.call(root.querySelectorAll('.sb-zl'), function (z) {
      var gross = Math.round(+z.getAttribute('data-gross') * faktor);
      z.style.fontSize = gross + 'px';
      var b = z.querySelector('.sb-r').scrollWidth;
      if (b > max) z.style.fontSize = Math.max(20, Math.floor(gross * max / b)) + 'px';
    });
    knopfSchrift();
  }
  var ro = null;
  if (window.ResizeObserver) { ro = new ResizeObserver(function () { einpassen(); }); ro.observe(root); }
  else window.addEventListener('resize', einpassen);
  einpassen();
  if (document.fonts && document.fonts.load) document.fonts.load('40px SpielSchrift').then(einpassen, function () {});

  var zu = false;
  function schliessen(sofort, danach) {
    if (zu) return; zu = true;
    if (ro) ro.disconnect(); else window.removeEventListener('resize', einpassen);
    function weg() { if (root.parentNode) root.parentNode.removeChild(root); if (danach) danach(); if (cfg.beimZu) cfg.beimZu(); }
    if (sofort) weg(); else { root.classList.add('sb-weg'); setTimeout(weg, 280); }
  }
  root.addEventListener('click', function (e) {
    var b = e.target.closest('[data-sb]'); if (!b || zu) return;
    var a = b.getAttribute('data-sb');
    if (a === 'heim') { if (cfg.heim) cfg.heim(); return; }
    if (a === 'los') { var H = cfg.haupt || {}; if (H.bleiben) { if (H.fn) H.fn(api); } else schliessen(false, function () { if (H.fn) H.fn(api); }); return; }
    var kc = (cfg.kacheln || [])[+a.slice(1)]; if (!kc) return;
    if (kc.bleiben) { if (kc.fn) kc.fn(api); } else schliessen(false, function () { if (kc.fn) kc.fn(api); });
  });
  root.addEventListener('keydown', function (e) { if (e.key === 'Escape' && cfg.haupt && !cfg.haupt.bleiben) { /* nichts: Startbild bleibt, bis man tippt */ } });

  var api = {
    el: root,
    offen: function () { return !zu; },
    zu: function (sofort) { schliessen(sofort); },
    /* Teile neu setzen, z. B. Geld in der Pille oder die Unterzeile vom Spielen-Knopf */
    setze: function (teil) {
      if (zu || !teil) return;
      if (teil.pillen) { cfg.pillen = teil.pillen; malePillen(); }
      if (teil.haupt) { cfg.haupt = Object.assign({}, cfg.haupt, teil.haupt); maleLos(); }
      if (teil.kacheln) { cfg.kacheln = teil.kacheln; maleKacheln(false); knopfSchrift(); }
    }
  };
  return api;
}

window.SpielStartbild = { zeige: zeige, schriftLaden: schriftLaden, version: 1 };
})();

/* ═══ Spielstand zurücksetzen (19.12.2026) ═══
   Für alle Spiele gleich: klare Rückfrage (was ist weg, was bleibt), der alte Stand wird vorher aufgehoben, gleich danach gibt es
   „↩ Rückgängig“ – und später noch in den Einstellungen. Aufgehoben werden die letzten zwei Stände (Eintrag <Schlüssel>-vorher).
   1) Anmelden:       window.MeinSpiel = { start: SpielStand.huelle(start) }   → das Spiel kann an Ort und Stelle neu anfangen
   2) Im Spiel:       var stand = SpielStand.fuer({ platz, opts, key, welt, kurz(), weg(), bleibt, behalten, frisch, leer(), beende() })
   3) Einstellungen:  stand.fuelle(element, function (sym, titel, unter) { return '<button …>' oder ein Element; })
   Ohne huelle (Kettenkrach) wird die Seite kurz neu geladen; beende() sichert vorher und sperrt das Speichern. */
(function () {
'use strict';
if (window.SpielStand) return;
var SP = window.SpielStand = { version: 1 }, offen = null, nach = null, NACH = 'se-stand-nach', MAX = 2;
var SCHRIFT = 'ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif', TITEL = '"SpielSchrift",' + SCHRIFT;
var EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';
var CSS = '' +
  '.sst,.sst-band{font-family:' + SCHRIFT + ';font-size:16px;line-height:1.3;color:#fff;text-align:left;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}' +
  '.sst *,.sst-band *{box-sizing:border-box}' +
  '.sst button,.sst-band button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;border:0;margin:0;width:auto}' +
  '.sst{position:absolute;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;padding:calc(12px + env(safe-area-inset-top)) 14px calc(12px + env(safe-area-inset-bottom));background:radial-gradient(90% 60% at 50% 42%,rgba(var(--scr),.26),rgba(0,0,0,0) 70%),rgba(6,3,10,.76);animation:sstRein .18s ease-out}' +
  '@keyframes sstRein{from{opacity:0}}' +
  '@keyframes sstPlopp{from{transform:scale(.8) translateY(14px);opacity:0}}' +
  '.sst-karte{position:relative;display:flex;flex-direction:column;width:min(440px,100%);max-height:100%;border-radius:28px;overflow:hidden;background:linear-gradient(var(--sa),var(--sb) 82%);box-shadow:inset 0 0 0 2px rgba(255,255,255,.2),inset 0 3px 0 rgba(255,255,255,.35),0 0 0 3px var(--sb),0 22px 60px rgba(0,0,0,.65);animation:sstPlopp .32s cubic-bezier(.2,1.4,.4,1)}' +
  '.sst-text{flex:1 1 auto;min-height:0;overflow-y:auto;padding:20px 18px 4px}' +
  '.sst-ring{width:68px;height:68px;margin:0 auto 10px;border-radius:50%;background:linear-gradient(var(--sg1),var(--sg2));box-shadow:0 4px 0 rgba(0,0,0,.35),0 10px 18px rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.7);display:flex;align-items:center;justify-content:center}' +
  '.sst-ring svg{width:40px;height:40px;display:block}' +
  '.sst h2{margin:0;padding:0;font-family:' + TITEL + ';font-weight:400;font-size:27px;line-height:1.1;letter-spacing:.01em;text-align:center;color:#fff;text-shadow:0 2px 0 var(--sb),0 3px 8px rgba(0,0,0,.4)}' +
  '.sst p{margin:10px 0 0;padding:0;font-size:15.5px;font-weight:700;text-align:center;color:rgba(255,255,255,.94)}' +
  '.sst ul{list-style:none;margin:8px 0 0;padding:3px 14px;border-radius:18px;background:rgba(0,0,0,.3);box-shadow:inset 0 2px 6px rgba(0,0,0,.3),0 1px 0 rgba(255,255,255,.1)}' +
  '.sst li{display:flex;align-items:center;gap:12px;margin:0;padding:9px 0;font-size:16.5px;font-weight:800;border-top:1px solid rgba(255,255,255,.12)}' +
  '.sst li:first-child{border-top:0}' +
  '.sst li i{flex:none;width:28px;text-align:center;font-style:normal;font-size:22px;line-height:1.1;font-family:' + EMO + '}' +
  '.sst-knoepfe{flex:none;display:flex;flex-direction:column;gap:11px;padding:14px 18px 20px}' +
  '.sst .sst-k{min-height:56px;padding:8px 14px 10px;border-radius:20px;font-family:' + TITEL + ';font-weight:400;font-size:21px;line-height:1.1;letter-spacing:.02em;text-align:center;color:var(--st);background:linear-gradient(var(--sl1),var(--sl2));box-shadow:0 4px 0 var(--sl3),0 10px 18px rgba(0,0,0,.3),inset 0 2px 0 rgba(255,255,255,.5)}' +
  '.sst .sst-k:active{transform:translateY(3px);box-shadow:0 1px 0 var(--sl3),inset 0 2px 0 rgba(255,255,255,.4)}' +
  '.sst .sst-ja{min-height:50px;font-size:18px;color:#fff;background:linear-gradient(#f07a6c,#c5332b);box-shadow:0 4px 0 #7d1611,0 10px 18px rgba(0,0,0,.3),inset 0 2px 0 rgba(255,255,255,.35)}' +
  '.sst .sst-ja:active{box-shadow:0 1px 0 #7d1611,inset 0 2px 0 rgba(255,255,255,.3)}' +
  '.sst button:focus-visible,.sst-band button:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
  '@media (max-height:620px){.sst-ring{display:none}.sst-text{padding-top:16px}.sst h2{font-size:23px}.sst li{padding:6px 0;font-size:15.5px}.sst p{font-size:14.5px;margin-top:8px}}' +
  '@media (max-height:480px){.sst-karte{width:min(600px,100%)}.sst-knoepfe{flex-direction:row;padding:10px 16px 16px}.sst .sst-k{flex:1 1 0;min-height:50px;font-size:18px}}' +
  '.sst-band{position:absolute;left:10px;right:10px;top:calc(58px + env(safe-area-inset-top));z-index:8999;display:flex;align-items:center;gap:10px;max-width:430px;margin:0 auto;padding:10px 10px 10px 16px;border-radius:22px;background:linear-gradient(var(--sa),var(--sb));box-shadow:inset 0 0 0 2px rgba(255,255,255,.24),inset 0 2px 0 rgba(255,255,255,.35),0 0 0 2px var(--sb),0 12px 28px rgba(0,0,0,.5);animation:sstPlopp .32s cubic-bezier(.2,1.4,.4,1)}' +
  '.sst-band>b{flex:1 1 auto;min-width:0;font-weight:800;font-size:16px}' +
  '.sst-band .sst-zur{flex:none;min-height:46px;padding:6px 14px 8px;border-radius:16px;font-family:' + TITEL + ';font-weight:400;font-size:17px;letter-spacing:.02em;white-space:nowrap;color:var(--st);background:linear-gradient(var(--sl1),var(--sl2));box-shadow:0 3px 0 var(--sl3),inset 0 2px 0 rgba(255,255,255,.5)}' +
  '.sst-band .sst-zur:active{transform:translateY(2px);box-shadow:0 1px 0 var(--sl3)}' +
  '.sst-band .sst-x{flex:none;width:40px;height:44px;padding:0;border-radius:14px;background:rgba(255,255,255,.14);font-size:17px;font-weight:900;text-align:center}' +
    '@media (max-height:480px) and (orientation:landscape){.sst-band{top:auto;bottom:calc(6px + env(safe-area-inset-bottom));left:calc(10px + env(safe-area-inset-left));right:auto;max-width:52%;padding:6px 8px 6px 14px}}';   /* quer: unten links, damit es keinen Knopf verdeckt */
var PFEIL = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13.5 15.5A15 15 0 1 1 9 26" fill="none" stroke="var(--sb)" stroke-width="5.6" stroke-linecap="round"/><path d="M6.5 8.5l1.2 13 12.2-4.6z" fill="var(--sb)" stroke="var(--sb)" stroke-width="2.4" stroke-linejoin="round"/></svg>';

function stil() {
  if (window.SpielStartbild && window.SpielStartbild.schriftLaden) window.SpielStartbild.schriftLaden();
  if (document.getElementById('se-stand-stil')) return;
  var s = document.createElement('style'); s.id = 'se-stand-stil'; s.textContent = CSS; document.head.appendChild(s);
}
function zahlen(h) { h = String(h || '#000').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function hell(h) { var z = zahlen(h); return (z[0] * 0.3 + z[1] * 0.59 + z[2] * 0.11) / 255; }
function farben(el, cfg) {
  var w = typeof cfg.welt === 'function' ? cfg.welt() : cfg.welt || {}, s = el.style, g = w.g || ['#ffe680', '#ffa41b'], l = w.l || ['#9bf06a', '#3fae2c', '#257218'];
  s.setProperty('--sa', w.a || '#2a63d6'); s.setProperty('--sb', w.b || '#0c1f55'); s.setProperty('--scr', zahlen(w.c || '#6fd0ff').join(','));
  s.setProperty('--sg1', g[0]); s.setProperty('--sg2', g[1]);
  s.setProperty('--sl1', l[0]); s.setProperty('--sl2', l[1]); s.setProperty('--sl3', l[2]);
  s.setProperty('--st', (hell(l[0]) + hell(l[1])) / 2 > 0.72 ? w.b || '#222' : '#fff');
}
function elem(tag, kl, text) { var e = document.createElement(tag); if (kl) e.className = kl; if (text != null) e.textContent = text; return e; }
function knopf(kl, text, fn) { var b = elem('button', kl, text); b.type = 'button'; b.addEventListener('click', function (e) { e.stopPropagation(); fn(); }); return b; }
function platzVon(cfg) { var p = cfg.platz; if (getComputedStyle(p).position === 'static') p.style.position = 'relative'; return p; }
/* im Fenster bleibt alles im Fenster: das Spiel dahinter bekommt weder Tipper noch Tasten */
function abschirmen(el) { ['click', 'pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'wheel', 'keydown', 'keyup'].forEach(function (n) { el.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); }); }

/* ---- aufgehobene Stände ---- */
function lies(t) { try { var o = JSON.parse(t || 'null'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
function liste(key) {
  var l = null; try { l = JSON.parse(localStorage.getItem(key + '-vorher') || 'null'); } catch (e) { /* leer */ }
  return Array.isArray(l) ? l.filter(function (x) { return x && typeof x.d === 'string'; }) : [];
}
/* passen nicht alle in den Speicher, fällt der älteste weg – false, wenn nicht einmal einer passt */
function merke(key, l) {
  l = l.slice(0, MAX);
  while (l.length) { try { localStorage.setItem(key + '-vorher', JSON.stringify(l)); return true; } catch (e) { l.pop(); } }
  return false;
}
function wann(z) { try { return new Date(z).toLocaleString(document.documentElement.lang || 'de', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }

/* nr = null: alles auf Anfang · sonst: den aufgehobenen Stand nr zurückholen (der jetzige wird dafür aufgehoben) */
function wechsel(cfg, nr) {
  var kurz = '', istLeer = false;
  try { kurz = String(cfg.kurz()); istLeer = !!cfg.leer(); } catch (e) { /* dann eben ohne */ }
  function mitte() {
    var art = 'platz', l = liste(cfg.key), alt = null, ist, ziel;
    try {
      alt = localStorage.getItem(cfg.key); ist = lies(alt);
      ziel = nr == null ? Object.assign({}, cfg.frisch || {}) : l[nr] ? lies(l.splice(nr, 1)[0].d) : ist;
      (cfg.behalten || []).forEach(function (k) { if (k in ist) ziel[k] = ist[k]; });
      if (alt && !istLeer) l.unshift({ z: Date.now(), k: kurz, d: alt });
      if (nr == null) {
        if (l.length && !merke(cfg.key, l)) throw new Error('voll');
        localStorage.setItem(cfg.key, JSON.stringify(ziel)); art = 'weg';
      } else {
        localStorage.setItem(cfg.key, JSON.stringify(ziel)); art = 'da';
        if (l.length) merke(cfg.key, l); else localStorage.removeItem(cfg.key + '-vorher');
      }
    } catch (e) { /* kein Platz: es bleibt alles, wie es war */ }
    nach = { key: cfg.key, art: art };
  }
  if (cfg.beende) cfg.beende();
  if (cfg.opts && cfg.opts.spielNeu) { cfg.opts.spielNeu(mitte); return; }
  mitte();
  try { sessionStorage.setItem(NACH, JSON.stringify(nach)); } catch (e) { /* dann ohne Meldung */ }
  if (cfg.opts && cfg.opts.neuLaden) cfg.opts.neuLaden(); else location.reload();
}

/* ---- Rückfrage ---- */
function taste(e) { if (offen && offen.isConnected && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); SP.zu(); } }
SP.zu = function () {
  if (!offen) return false;
  var o = offen, da = o.isConnected; offen = null; window.removeEventListener('keydown', taste, true);
  o.remove(); return da;
};
function frage(cfg) {
  SP.zu();
  var leer = false; try { leer = cfg.leer(); } catch (e) { /* lieber fragen */ }
  if (leer) { band(cfg, 'leer'); return; }
  stil();
  var v = elem('div', 'sst'), k = elem('div', 'sst-karte'), t = elem('div', 'sst-text'), ring = elem('div', 'sst-ring'), ul = elem('ul'), kn = elem('div', 'sst-knoepfe');
  farben(v, cfg); abschirmen(v);
  k.setAttribute('role', 'alertdialog'); k.setAttribute('aria-modal', 'true'); k.setAttribute('aria-label', 'Spielstand zurücksetzen?');
  ring.innerHTML = PFEIL;
  cfg.weg().forEach(function (x) { var li = elem('li'); li.append(elem('i', '', x[0]), elem('span', '', x[1])); ul.appendChild(li); });
  t.append(ring, elem('h2', '', 'Spielstand zurücksetzen?'), elem('p', '', 'Dann ist das hier weg:'), ul);
  if (cfg.bleibt) t.appendChild(elem('p', '', '✔ Das bleibt: ' + cfg.bleibt));
  t.appendChild(elem('p', '', 'Keine Sorge: Dein alter Stand wird aufgehoben. Mit „↩ Rückgängig“ ist er gleich wieder da – und auch später noch in den Einstellungen.'.replace('↩ ', '↩\u00a0')));
  var nein = knopf('sst-k', 'Nein, behalten', function () { SP.zu(); });
  kn.append(nein, knopf('sst-k sst-ja', '↺ Ja, zurücksetzen', function () { SP.zu(); wechsel(cfg, null); }));
  k.append(t, kn); v.appendChild(k);
  v.addEventListener('click', function (e) { if (e.target === v) SP.zu(); });
  platzVon(cfg).appendChild(v); offen = v;
  window.addEventListener('keydown', taste, true);
  try { nein.focus({ preventScroll: true }); } catch (e) { /* egal */ }
}

/* ---- kurze Meldung danach, mit „↩ Rückgängig“ ---- */
function band(cfg, art) {
  stil();
  var platz = platzVon(cfg), alt = platz.querySelector('.sst-band'); if (alt) alt.remove();
  var b = elem('div', 'sst-band'), uhr = 0;
  function zu() { clearTimeout(uhr); window.removeEventListener('pointerdown', weiter, true); b.remove(); }
  function weiter(e) { if (b.contains(e.target)) return; window.removeEventListener('pointerdown', weiter, true); clearTimeout(uhr); uhr = setTimeout(zu, 5000); }   /* wer weiterspielt, hat das Feld bald wieder frei – zurück geht es auch in den Einstellungen */
  farben(b, cfg); abschirmen(b); b.setAttribute('role', 'status');
  b.appendChild(elem('b', '', art === 'weg' ? 'Alles auf Anfang!' : art === 'da' ? 'Dein Spielstand ist wieder da!' :
    art === 'leer' ? 'Hier gibt es noch nichts zurückzusetzen – du fängst gerade erst an.' : 'Auf dem Gerät ist kein Platz zum Aufheben. Darum bleibt alles, wie es ist.'));
  if (art === 'weg' && liste(cfg.key).length) b.appendChild(knopf('sst-zur', '↩ Rückgängig', function () { zu(); wechsel(cfg, 0); }));
  var x = knopf('sst-x', '✕', zu); x.title = 'Schließen'; x.setAttribute('aria-label', 'Schließen'); b.appendChild(x);
  platz.appendChild(b);
  uhr = setTimeout(zu, art === 'weg' ? 20000 : 6000); if (art === 'weg') setTimeout(function () { if (b.isConnected) window.addEventListener('pointerdown', weiter, true); }, 600);
}

SP.zaehle = function (o) { var n = 0, k; for (k in o || {}) if (o[k]) n++; return n; };
SP.summe = function (o) { var n = 0, k; for (k in o || {}) n += +o[k] || 0; return n; };

/* ---- für das Spiel ---- */
SP.fuer = function (cfg) {
  var n = nach;
  if (!n) { try { n = JSON.parse(sessionStorage.getItem(NACH) || 'null'); } catch (e) { n = null; } }
  if (n && n.key === cfg.key) {
    nach = null; try { sessionStorage.removeItem(NACH); } catch (e) { /* egal */ }
    setTimeout(function () { if (cfg.platz.isConnected) band(cfg, n.art); }, 450);
  }
  function zeile(el, mach, sym, titel, unter, fn) {
    var z = mach(sym, titel, unter), h;
    if (typeof z === 'string') { h = document.createElement('div'); h.innerHTML = z; z = h.firstElementChild; }
    z.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); fn(); });
    el.appendChild(z);
  }
  return {
    fuelle: function (el, mach) {
      if (!el) return null;
      el.textContent = '';
      zeile(el, mach, '↺', 'Spielstand zurücksetzen', 'Ganz von vorn – fragt vorher nach', function () { frage(cfg); });
      liste(cfg.key).forEach(function (x, i) { zeile(el, mach, '↩', 'Alten Spielstand zurückholen', (x.k ? x.k + ' · ' : '') + wann(x.z), function () { wechsel(cfg, i); }); });
      return el;
    },
    frage: function () { frage(cfg); }
  };
};
/* start so verpacken, dass das Spiel an Ort und Stelle neu anfangen kann; wer das Spiel gestartet hat, merkt davon nichts */
SP.huelle = function (innen) {
  return function (platz, opts) {
    var o = opts || {}, api = {}, k;
    o.spielNeu = function (mitte) {
      var ende = k && (k.destroy || k.stop);
      try { if (ende) ende.call(k); } catch (e) { try { console.error(e); } catch (x) { /* egal */ } }
      mitte();
      k = innen(platz, o);
    };
    k = innen(platz, o);
    if (!k || typeof k !== 'object') return k;
    Object.keys(k).forEach(function (n) {
      Object.defineProperty(api, n, { enumerable: true, get: function () {
        var v = k[n]; if (typeof v !== 'function') return v;
        return function () {
          if ((n === 'back' || n === 'zurueck') && SP.zu()) return true;
          if (n === 'destroy' || n === 'stop') { SP.zu(); var b = platz.querySelector('.sst-band'); if (b) b.remove(); }
          return v.apply(k, arguments);
        };
      } });
    });
    return api;
  };
};
})();
