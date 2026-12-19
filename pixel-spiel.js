/* Spiele-Ecke – Pixel-Kleben (09.12.2026): das Klebebild mit Steinchen, ganz ohne Werbung
   Wie die echten Klebebilder (Diamond Painting / Pixel-Mosaik): Auf der Unterlage stehen nummerierte Felder, unten liegen
   Schälchen mit Steinchen in jeder Farbe. Farbe antippen, dann die Felder mit derselben Nummer bekleben – antippen oder
   einfach drüberfahren. Falsche Felder nehmen nichts an, also kann nichts kaputtgehen.
   - Bilder: eingebaute Motive (selbst gemalt) oder ein eigenes Foto. Das Foto bleibt auf dem Gerät, gespeichert wird nur das Raster.
   - Eingabestift: wird von selbst erkannt (pointerType „pen“) – dann klebt der Stift und der Finger schiebt das Bild.
   - Das Bild ist in Platten zu 20 × 20 Feldern geteilt (wie die Steckplatten echter Pixel-Bilder) – jede Platte ein kleiner Erfolg.
   - Speichern: Liste + Einstellungen im localStorage (KEY), die großen Raster + der Fortschritt in der IndexedDB (DBNAME).
   Aufruf: window.PixelKleben.start(container, { heim, fotoWaehlen, onNext }) → { destroy, back } */
(function () {
  'use strict';
  var KEY = 'spiele-ecke-pixel';
  var DBNAME = 'spiele-ecke-pixel-bilder';
  var PLATTE = 20;           // Kantenlänge einer Platte in Feldern
  var TEXT_AB = 11;          // ab dieser Feldgröße (CSS-Punkte) stehen die Nummern auf den Feldern
  var GROESSEN = [{ n: 'Klein', l: 50, k: 12 }, { n: 'Mittel', l: 100, k: 20 }, { n: 'Groß', l: 160, k: 30 }, { n: 'Riesig', l: 250, k: 30 }];
  var FARBZAHLEN = [{ k: 12, t: 'einfach' }, { k: 20, t: 'gut' }, { k: 30, t: 'genau' }, { k: 40, t: 'sehr genau' }];
  var FORMATE = [{ n: '▯ Hochkant', r: 4 / 5 }, { n: '▭ Quer', r: 5 / 4 }, { n: '◻ Quadrat', r: 1 }];
  var WEISS = [255, 255, 255], SCHWARZ = [0, 0, 0];
  var SCHRIFT = 'system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';

  /* ---------- kleine Helfer ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function mkCanvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { willReadFrequently: true }); return c; }
  function lrng(seed) {
    var s = seed >>> 0;
    return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function hexRgb(h) { var v = parseInt(String(h).slice(1), 16) || 0; return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; }
  function mix(c, d, t) { return [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t]; }
  function farbStr(c) { return 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')'; }
  function hell(c) { return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; }
  function masse(L, r) { return r >= 1 ? { w: L, h: Math.max(8, Math.round(L / r)) } : { w: Math.max(8, Math.round(L * r)), h: L }; }
  function dauer(n) { var m = n * 0.35 / 60; return m < 50 ? 'ca. ' + Math.max(5, Math.round(m / 5) * 5) + ' Min.' : 'ca. ' + Math.max(1, Math.round(m / 60)) + ' Std.'; }
  function rundRect(x, a, b, w, h, r) {
    x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r);
    x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
  }

  /* Farbraum Lab: dort entspricht der Abstand zweier Farben ungefähr dem, was das Auge als „verschieden“ sieht */
  function zuLab(r, g, b) {
    function li(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    function f(t) { return t > 0.008856 ? Math.pow(t, 1 / 3) : 7.787 * t + 16 / 116; }
    var R = li(r), G = li(g), B = li(b),
      X = f((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047), Y = f(R * 0.2126 + G * 0.7152 + B * 0.0722), Z = f((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883);
    return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
  }
  function ausLab(L, A, Bb) {
    var fy = (L + 16) / 116, fx = fy + A / 500, fz = fy - Bb / 200;
    function fi(t) { var t3 = t * t * t; return t3 > 0.008856 ? t3 : (t - 16 / 116) / 7.787; }
    function ga(v) { v = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(Math.max(0, v), 1 / 2.4) - 0.055; return clamp(Math.round(v * 255), 0, 255); }
    var X = fi(fx) * 0.95047, Y = fi(fy), Z = fi(fz) * 1.08883;
    return '#' + ((1 << 24) | (ga(X * 3.2406 - Y * 1.5372 - Z * 0.4986) << 16) | (ga(-X * 0.9689 + Y * 1.8758 + Z * 0.0415) << 8) | ga(X * 0.0557 - Y * 0.2040 + Z * 1.0570)).toString(16).slice(1);
  }

  /* ---------- Bild → Klebebild ----------
     Je Feld den Mittelwert der Bildpunkte, dann die K wichtigsten Farben suchen (k-Means++ in Lab, fester Startwert →
     gleiches Bild ergibt immer dasselbe Klebebild). Fast gleiche Farben werden zusammengelegt (sonst sähen zwei Schälchen
     gleich aus), einzelne Ausreißer-Felder geglättet, ganz seltene Farben verteilt – außer sie stechen heraus (Augen,
     Glanzpunkte). Die Nummern laufen nach Farbton und Helligkeit, damit ähnliche Farben nebeneinander liegen.
     Fotos werden vorher etwas kräftiger gemacht (Kontrast gedehnt, Farben ×1,12) – sonst wirken sie matschig. */
  function umrechnen(src, cr, w, h, K, foto) {
    var n = w * h, U = n > 30000 ? 2 : n > 9000 ? 3 : 4, cw = w * U, ch = h * U, UU = U * U;
    var c = mkCanvas(cw, ch), x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, cw, ch);
    x.imageSmoothingEnabled = true; try { x.imageSmoothingQuality = 'high'; } catch (e) {}
    x.drawImage(src, cr.sx, cr.sy, cr.sw, cr.sh, 0, 0, cw, ch);
    var d = x.getImageData(0, 0, cw, ch).data, P = new Float32Array(n * 3), i, j, q, o, r, g, b, px, py, lab;
    for (py = 0; py < h; py++) for (px = 0; px < w; px++) {
      r = 0; g = 0; b = 0;
      for (j = 0; j < U; j++) { o = ((py * U + j) * cw + px * U) * 4; for (q = 0; q < U; q++, o += 4) { r += d[o]; g += d[o + 1]; b += d[o + 2]; } }
      lab = zuLab(r / UU, g / UU, b / UU); i = (py * w + px) * 3; P[i] = lab[0]; P[i + 1] = lab[1]; P[i + 2] = lab[2];
    }
    if (foto) {
      var hist = new Int32Array(101), lo = 0, hi = 100, acc = 0, f;
      for (i = 0; i < n; i++) hist[clamp(Math.round(P[i * 3]), 0, 100)]++;
      for (j = 0; j <= 100; j++) { acc += hist[j]; if (acc >= n * 0.01) { lo = j; break; } }
      acc = 0; for (j = 100; j >= 0; j--) { acc += hist[j]; if (acc >= n * 0.01) { hi = j; break; } }
      /* sanft: um die Mitte herum höchstens 20 % mehr Kontrast – sonst wird ein brauner Hund vor hellem Himmel fast schwarz */
      if (hi - lo > 15 && hi - lo < 92) {
        f = Math.min(1.2, 94 / (hi - lo)); acc = (lo + hi) / 2;
        for (i = 0; i < n; i++) P[i * 3] = clamp(acc + (P[i * 3] - acc) * f, 0, 100);
      }
      for (i = 0; i < n; i++) { P[i * 3 + 1] *= 1.12; P[i * 3 + 2] *= 1.12; }
    }
    var rng = lrng(20261209), C = [], D = new Float32Array(n), A = new Uint8Array(n), sum, t, best, bd, dd, it, cs, cn, wechsel;
    function ab(p, cc) { var e0 = P[p * 3] - cc[0], e1 = P[p * 3 + 1] - cc[1], e2 = P[p * 3 + 2] - cc[2]; return e0 * e0 + e1 * e1 + e2 * e2; }
    function ab2(a2, b2) { var e0 = a2[0] - b2[0], e1 = a2[1] - b2[1], e2 = a2[2] - b2[2]; return e0 * e0 + e1 * e1 + e2 * e2; }
    function mittel() {
      cs = []; cn = [];
      for (j = 0; j < C.length; j++) { cs.push([0, 0, 0]); cn.push(0); }
      for (i = 0; i < n; i++) { q = A[i]; cs[q][0] += P[i * 3]; cs[q][1] += P[i * 3 + 1]; cs[q][2] += P[i * 3 + 2]; cn[q]++; }
      for (j = 0; j < C.length; j++) if (cn[j]) C[j] = [cs[j][0] / cn[j], cs[j][1] / cn[j], cs[j][2] / cn[j]];
    }
    q = Math.floor(rng() * n); C.push([P[q * 3], P[q * 3 + 1], P[q * 3 + 2]]);
    for (i = 0; i < n; i++) D[i] = ab(i, C[0]);
    while (C.length < K) {
      sum = 0; for (i = 0; i < n; i++) sum += D[i];
      if (sum <= 1e-6) break;
      t = rng() * sum; for (i = 0; i < n - 1; i++) { t -= D[i]; if (t <= 0) break; }
      C.push([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]);
      for (j = 0; j < n; j++) { dd = ab(j, C[C.length - 1]); if (dd < D[j]) D[j] = dd; }
    }
    for (it = 0; it < 12; it++) {
      wechsel = 0;
      for (i = 0; i < n; i++) {
        best = 0; bd = 1e12; for (j = 0; j < C.length; j++) { dd = ab(i, C[j]); if (dd < bd) { bd = dd; best = j; } }
        if (A[i] !== best) wechsel++;
        A[i] = best;
      }
      mittel();
      if (it > 0 && wechsel < n * 0.001) break;
    }
    /* fast gleiche Farben zusammenlegen */
    var grenze = K <= 12 ? 9 : K <= 20 ? 7 : K <= 30 ? 5.5 : 5, alias = [], m1, m2;
    for (j = 0; j < C.length; j++) alias.push(j);
    function wurzel(j2) { while (alias[j2] !== j2) j2 = alias[j2]; return j2; }
    for (m1 = 0; m1 < C.length; m1++) for (m2 = m1 + 1; m2 < C.length; m2++) {
      if (!cn[m1] || !cn[m2] || wurzel(m1) === wurzel(m2)) continue;
      if (Math.sqrt(ab2(C[m1], C[m2])) < grenze) alias[wurzel(m2)] = wurzel(m1);
    }
    for (i = 0; i < n; i++) A[i] = wurzel(A[i]);
    mittel();
    /* einzelne Ausreißer glätten: hat ein Feld keinen gleichfarbigen direkten Nachbarn, aber 5 von 8 Nachbarn teilen eine Farbe, bekommt es die */
    var A2 = new Uint8Array(A), z = new Int32Array(C.length), kand = [], zx, zy, nb, mx, mc, allein;
    for (py = 0; py < h; py++) for (px = 0; px < w; px++) {
      i = py * w + px; allein = true; kand.length = 0;
      for (zy = -1; zy <= 1; zy++) for (zx = -1; zx <= 1; zx++) {
        if ((!zx && !zy) || px + zx < 0 || py + zy < 0 || px + zx >= w || py + zy >= h) continue;
        nb = A[(py + zy) * w + px + zx]; if (!z[nb]) kand.push(nb); z[nb]++;
        if (nb === A[i] && (!zx || !zy)) allein = false;
      }
      if (allein) { mx = 0; mc = -1; for (j = 0; j < kand.length; j++) if (z[kand[j]] > mx) { mx = z[kand[j]]; mc = kand[j]; } if (mx >= 5) A2[i] = mc; }
      for (j = 0; j < kand.length; j++) z[kand[j]] = 0;
    }
    A = A2;
    /* ganz seltene Farben in die ähnlichste geben – auffällige (Augen, Glanzlichter) bleiben */
    var zahl = new Int32Array(C.length), minC = Math.max(3, Math.round(n * 0.0006));
    for (i = 0; i < n; i++) zahl[A[i]]++;
    for (j = 0; j < C.length; j++) {
      if (!zahl[j] || zahl[j] >= minC) continue;
      best = -1; bd = 1e12;
      for (m2 = 0; m2 < C.length; m2++) if (m2 !== j && zahl[m2] >= minC) { dd = ab2(C[j], C[m2]); if (dd < bd) { bd = dd; best = m2; } }
      if (best < 0 || (zahl[j] >= 3 && Math.sqrt(bd) > 22)) continue;
      for (i = 0; i < n; i++) if (A[i] === j) A[i] = best;
      zahl[best] += zahl[j]; zahl[j] = 0;
    }
    /* Nummern: erst Grautöne, dann nach Farbton; innerhalb einer Gruppe von dunkel nach hell */
    function gruppe(cc) { var cr2 = Math.sqrt(cc[1] * cc[1] + cc[2] * cc[2]); if (cr2 < 10) return -1; return Math.floor(((Math.atan2(cc[2], cc[1]) * 180 / Math.PI) + 380) % 360 / 30); }
    var reihe = [];
    for (j = 0; j < C.length; j++) if (zahl[j]) reihe.push(j);
    reihe.sort(function (p1, p2) { var g1 = gruppe(C[p1]), g2 = gruppe(C[p2]); return g1 !== g2 ? g1 - g2 : C[p1][0] - C[p2][0]; });
    var neu = new Uint8Array(C.length), pal = [], G = new Uint8Array(n);
    for (j = 0; j < reihe.length; j++) { neu[reihe[j]] = j + 1; pal.push(ausLab(clamp(C[reihe[j]][0], 0, 100), C[reihe[j]][1], C[reihe[j]][2])); }
    for (i = 0; i < n; i++) G[i] = neu[A[i]];
    return { w: w, h: h, pal: pal, g: G };
  }

  /* ---------- eingebaute Motive (selbst gemalt, frei von fremden Rechten) ---------- */
  function wolke(x, cx, cy, s, f) {
    x.fillStyle = f;
    [[0, 0, 52, 15], [-24, -9, 26, 14], [18, -11, 30, 16], [40, -2, 20, 10]].forEach(function (e) { x.beginPath(); x.ellipse(cx + e[0] * s, cy + e[1] * s, e[2] * s, e[3] * s, 0, 0, 6.2832); x.fill(); });
  }
  function herzPfad(x, cx, cy, s) {
    x.beginPath(); x.moveTo(cx, cy + s * 0.9);
    x.bezierCurveTo(cx - s * 1.3, cy + s * 0.1, cx - s * 0.9, cy - s * 0.95, cx, cy - s * 0.35);
    x.bezierCurveTo(cx + s * 0.9, cy - s * 0.95, cx + s * 1.3, cy + s * 0.1, cx, cy + s * 0.9);
    x.closePath();
  }
  function stern4(x, cx, cy, s) {
    x.beginPath(); x.moveTo(cx, cy - s); x.quadraticCurveTo(cx, cy, cx + s, cy); x.quadraticCurveTo(cx, cy, cx, cy + s);
    x.quadraticCurveTo(cx, cy, cx - s, cy); x.quadraticCurveTo(cx, cy, cx, cy - s); x.fill();
  }
  function blatt(x, r, l, w, c) {
    x.fillStyle = c; x.beginPath(); x.moveTo(0, -(r - l)); x.quadraticCurveTo(w, -(r - l / 2), 0, -r); x.quadraticCurveTo(-w, -(r - l / 2), 0, -(r - l)); x.closePath(); x.fill();
  }
  function malSonne(x) {
    var g = x.createLinearGradient(0, 0, 0, 240), i, y, k, r = lrng(7);
    g.addColorStop(0, '#26215c'); g.addColorStop(0.35, '#7b3f8c'); g.addColorStop(0.62, '#e0607a'); g.addColorStop(0.84, '#f8a04a'); g.addColorStop(1, '#ffd77a');
    x.fillStyle = g; x.fillRect(0, 0, 500, 242);
    x.fillStyle = '#fff6d0';
    for (i = 0; i < 26; i++) { x.globalAlpha = 0.45 + r() * 0.55; x.beginPath(); x.arc(r() * 500, r() * 85, 1 + r() * 1.6, 0, 6.2832); x.fill(); }
    x.globalAlpha = 1;
    var s = x.createRadialGradient(320, 205, 4, 320, 210, 60); s.addColorStop(0, '#fffbe0'); s.addColorStop(0.55, '#ffd166'); s.addColorStop(1, '#ff9f43');
    x.fillStyle = s; x.beginPath(); x.arc(320, 212, 58, 0, 6.2832); x.fill();
    wolke(x, 120, 112, 1, '#f3a0b5'); wolke(x, 410, 82, 0.8, '#c98ac0'); wolke(x, 225, 168, 0.65, '#ffc2a0');
    x.fillStyle = '#4a2a5e'; x.beginPath(); x.moveTo(0, 242); x.quadraticCurveTo(70, 186, 150, 226); x.quadraticCurveTo(185, 236, 215, 242); x.closePath(); x.fill();
    var m = x.createLinearGradient(0, 240, 0, 400); m.addColorStop(0, '#3d4f9a'); m.addColorStop(1, '#141c48');
    x.fillStyle = m; x.fillRect(0, 240, 500, 160);
    x.fillStyle = '#ffd27a';
    for (i = 0; i < 14; i++) { y = 246 + i * 11; var bw = 112 - i * 6 + (i % 2) * 14; x.globalAlpha = 0.9 - i * 0.05; x.fillRect(320 - bw / 2, y, bw, 4); }
    x.globalAlpha = 1;
    x.strokeStyle = 'rgba(150,175,255,.4)'; x.lineWidth = 2;
    for (i = 0; i < 9; i++) { y = 262 + i * 15; x.beginPath(); for (k = -20; k < 520; k += 42) { var a = k + (i % 2) * 21; x.moveTo(a, y); x.quadraticCurveTo(a + 10, y - 5, a + 21, y); } x.stroke(); }
    x.fillStyle = '#1b1430';
    x.beginPath(); x.moveTo(118, 300); x.lineTo(192, 300); x.lineTo(180, 313); x.lineTo(130, 313); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(157, 297); x.lineTo(157, 218); x.lineTo(190, 295); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(152, 297); x.lineTo(152, 232); x.lineTo(126, 295); x.closePath(); x.fill();
    x.strokeStyle = '#2a1a3a'; x.lineWidth = 3; x.lineCap = 'round';
    [[78, 66], [108, 90], [430, 150]].forEach(function (p) { x.beginPath(); x.moveTo(p[0] - 11, p[1]); x.quadraticCurveTo(p[0] - 5, p[1] - 8, p[0], p[1]); x.quadraticCurveTo(p[0] + 5, p[1] - 8, p[0] + 11, p[1]); x.stroke(); });
  }
  function malWiese(x) {
    var g = x.createLinearGradient(0, 0, 0, 230), r = lrng(11), i, bl = [];
    g.addColorStop(0, '#6ec6ff'); g.addColorStop(1, '#e3f6ff'); x.fillStyle = g; x.fillRect(0, 0, 500, 260);
    var s = x.createRadialGradient(420, 70, 5, 420, 70, 70); s.addColorStop(0, '#fffbd0'); s.addColorStop(0.45, '#ffe066'); s.addColorStop(0.5, 'rgba(255,224,102,.5)'); s.addColorStop(1, 'rgba(255,224,102,0)');
    x.fillStyle = s; x.fillRect(340, 0, 160, 150);
    wolke(x, 120, 70, 0.9, '#ffffff'); wolke(x, 280, 45, 0.6, '#ffffff');
    x.fillStyle = '#8fd16a'; x.beginPath(); x.moveTo(0, 215); x.quadraticCurveTo(140, 160, 280, 205); x.quadraticCurveTo(400, 175, 500, 200); x.lineTo(500, 400); x.lineTo(0, 400); x.closePath(); x.fill();
    var w = x.createLinearGradient(0, 230, 0, 400); w.addColorStop(0, '#5fb043'); w.addColorStop(1, '#2f7a2a');
    x.fillStyle = w; x.beginPath(); x.moveTo(0, 250); x.quadraticCurveTo(250, 215, 500, 245); x.lineTo(500, 400); x.lineTo(0, 400); x.closePath(); x.fill();
    var farben = ['#ff4d5a', '#ffd23f', '#ffffff', '#b46cff', '#ff8fc8', '#ff9f1c', '#5aa9ff'];
    for (i = 0; i < 75; i++) { var t = Math.pow(r(), 0.8); bl.push({ x: r() * 500, y: 238 + t * 150, s: 4 + t * 15, c: farben[Math.floor(r() * farben.length)], a: r() * 6.28 }); }
    bl.sort(function (a, b) { return a.y - b.y; });
    bl.forEach(function (b) {
      var f, an;
      x.strokeStyle = '#2e7d32'; x.lineWidth = Math.max(1.2, b.s * 0.22); x.beginPath(); x.moveTo(b.x, b.y); x.lineTo(b.x + b.s * 0.2, b.y + b.s * 2.2); x.stroke();
      x.fillStyle = b.c;
      for (f = 0; f < 5; f++) { an = b.a + f * 1.2566; x.beginPath(); x.arc(b.x + Math.cos(an) * b.s * 0.7, b.y + Math.sin(an) * b.s * 0.7, b.s * 0.52, 0, 6.2832); x.fill(); }
      x.fillStyle = b.c === '#ffd23f' ? '#8a5a1a' : '#ffcf33'; x.beginPath(); x.arc(b.x, b.y, b.s * 0.38, 0, 6.2832); x.fill();
    });
    [[150, 150, '#ff8a3d'], [330, 120, '#4aa3ff']].forEach(function (p) {
      x.fillStyle = p[2];
      x.beginPath(); x.ellipse(p[0] - 9, p[1] - 5, 10, 7, -0.5, 0, 6.2832); x.fill(); x.beginPath(); x.ellipse(p[0] + 9, p[1] - 5, 10, 7, 0.5, 0, 6.2832); x.fill();
      x.beginPath(); x.ellipse(p[0] - 7, p[1] + 6, 6, 5, 0.4, 0, 6.2832); x.fill(); x.beginPath(); x.ellipse(p[0] + 7, p[1] + 6, 6, 5, -0.4, 0, 6.2832); x.fill();
      x.fillStyle = '#2a1a10'; x.fillRect(p[0] - 1.5, p[1] - 9, 3, 18);
    });
  }
  function malPfote(x) {
    var g = x.createLinearGradient(0, 0, 400, 400), r = lrng(5), i;
    g.addColorStop(0, '#fff0d9'); g.addColorStop(1, '#ffd2a6'); x.fillStyle = g; x.fillRect(0, 0, 400, 400);
    for (i = 0; i < 16; i++) { herzPfad(x, 20 + r() * 360, 20 + r() * 360, 8 + r() * 10); x.fillStyle = ['#ff8fa3', '#ffb3c1', '#f4978e'][i % 3]; x.fill(); }
    x.fillStyle = '#6b3e26';
    x.beginPath(); x.moveTo(200, 180); x.bezierCurveTo(265, 180, 300, 250, 292, 290); x.bezierCurveTo(285, 330, 240, 335, 200, 320);
    x.bezierCurveTo(160, 335, 115, 330, 108, 290); x.bezierCurveTo(100, 250, 135, 180, 200, 180); x.fill();
    [[112, 150, -0.45], [170, 100, -0.15], [230, 100, 0.15], [288, 150, 0.45]].forEach(function (z) { x.beginPath(); x.ellipse(z[0], z[1], 31, 40, z[2], 0, 6.2832); x.fill(); });
    x.fillStyle = '#8f5a3a';
    [[104, 138, -0.45], [162, 88, -0.15], [222, 88, 0.15], [280, 138, 0.45]].forEach(function (z) { x.beginPath(); x.ellipse(z[0], z[1], 9, 13, z[2], 0, 6.2832); x.fill(); });
    x.beginPath(); x.ellipse(165, 225, 22, 12, -0.5, 0, 6.2832); x.fill();
    herzPfad(x, 205, 268, 30); x.fillStyle = '#ff8fa3'; x.fill();
  }
  function malHerz(x) {
    var i, j;
    x.fillStyle = '#fff4e6'; x.fillRect(0, 0, 400, 400);
    x.fillStyle = '#ffd6e0';
    for (j = 0; j < 16; j++) for (i = 0; i < 16; i++) if ((i + j) % 2 === 0) { x.beginPath(); x.arc(12 + i * 25, 12 + j * 25, 3, 0, 6.2832); x.fill(); }
    var bunt = ['#e63946', '#f77f00', '#fcbf49', '#55a630', '#2a9d8f', '#277da1', '#7b2cbf'];
    x.save(); herzPfad(x, 200, 205, 150); x.clip();
    for (i = 0; i < bunt.length; i++) { x.fillStyle = bunt[i]; x.fillRect(0, 60 + i * 42, 400, 44); }
    x.restore();
    herzPfad(x, 200, 205, 150); x.lineWidth = 10; x.strokeStyle = '#ffffff'; x.stroke(); x.lineWidth = 4; x.strokeStyle = '#7a2848'; x.stroke();
    x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(130, 120, 26, 14, -0.7, 0, 6.2832); x.fill();
    x.fillStyle = '#ffc300';
    [[60, 60, 16], [345, 70, 12], [350, 330, 18], [50, 320, 11], [200, 30, 9]].forEach(function (p) { stern4(x, p[0], p[1], p[2]); });
  }
  function malMandala(x) {
    var g = x.createRadialGradient(200, 200, 20, 200, 200, 290), j, a;
    g.addColorStop(0, '#2f4a8a'); g.addColorStop(1, '#0f1736'); x.fillStyle = g; x.fillRect(0, 0, 400, 400);
    x.save(); x.translate(200, 200);
    [{ r: 188, n: 32, l: 18, w: 6, c: '#f9c74f' }, { r: 170, n: 24, l: 34, w: 11, c: '#4cc9f0' }, { r: 140, n: 16, l: 46, w: 18, c: '#f94144', i: '#ffd6a5' },
      { r: 100, n: 12, l: 44, w: 19, c: '#90be6d', i: '#f9f7f3' }, { r: 64, n: 8, l: 40, w: 20, c: '#c77dff', i: '#f9c74f' }, { r: 30, n: 8, l: 22, w: 10, c: '#f8961e' }
    ].forEach(function (q) {
      for (var k = 0; k < q.n; k++) {
        x.save(); x.rotate(k * 6.2832 / q.n);
        blatt(x, q.r, q.l, q.w, q.c);
        if (q.i) blatt(x, q.r - q.l * 0.22, q.l * 0.55, q.w * 0.45, q.i);
        x.restore();
      }
    });
    x.fillStyle = '#f9f7f3';
    for (j = 0; j < 16; j++) { a = j * 6.2832 / 16 + 0.2; x.beginPath(); x.arc(Math.cos(a) * 118, Math.sin(a) * 118, 4, 0, 6.2832); x.fill(); }
    x.fillStyle = '#f9c74f'; x.beginPath(); x.arc(0, 0, 14, 0, 6.2832); x.fill();
    x.fillStyle = '#f94144'; x.beginPath(); x.arc(0, 0, 6, 0, 6.2832); x.fill();
    x.restore();
  }
  var MOTIVE = [
    { key: 'pfote', name: 'Pfötchen', album: 'Für Hundefreunde', text: 'Selbst gemalt', w: 400, h: 400, mal: malPfote },
    { key: 'sonne', name: 'Sonnenuntergang am Meer', album: 'Natur & Fröhliches', text: 'Natur', w: 500, h: 400, mal: malSonne },
    { key: 'wiese', name: 'Blumenwiese', album: 'Natur & Fröhliches', text: 'Natur', w: 500, h: 400, mal: malWiese },
    { key: 'herz', name: 'Regenbogen-Herz', album: 'Natur & Fröhliches', text: 'Fröhlich', w: 400, h: 400, mal: malHerz },
    { key: 'mandala', name: 'Mandala', album: 'Natur & Fröhliches', text: 'Muster', w: 400, h: 400, mal: malMandala }
  ];
  var ALBEN = ['Für Hundefreunde', 'Berühmte Gemälde', 'Natur & Fröhliches'];
  /* eingebaute Motive + berühmte Gemälde (gemaelde.js, gemeinfrei aus dem Metropolitan Museum) */
  function alleMotive() {
    var g = (window.PixelKlebenGemaelde || []).map(function (q) {
      return { key: q.key, name: q.name, album: q.album, text: q.kuenstler + ', ' + q.jahr, w: q.w, h: q.h, src: q.src, kunst: q.kuenstler + ', ' + q.jahr };
    });
    return MOTIVE.concat(g);
  }

  /* ---------- Aussehen ---------- */
  var CSS = [
    '.pk-root{position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden;background:#2b2118;color:#2a1d12;font-family:' + SCHRIFT + ';-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none}',
    '.pk-root *{box-sizing:border-box}',
    '.pk-root [hidden]{display:none!important}',
    '.pk-root button{font-family:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.pk-root button:disabled{opacity:.5;cursor:default}',
    '.pk-bar{flex:0 0 auto;display:flex;align-items:center;gap:8px;padding:6px 8px;min-height:54px;background:#4a3524;color:#fff}',
    '.pk-bar h1{flex:1 1 auto;min-width:0;margin:0;font-size:19px;font-weight:800;line-height:1.15;text-align:center}',
    '.pk-bar h1 span,.pk-bar h1 small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.pk-bar h1 small{font-size:14px;font-weight:600;opacity:.9}',
    '.pk-kb{flex:0 0 auto;min-height:44px;padding:6px 12px;border:0;border-radius:12px;background:#fff3e0;color:#3a2412!important;font-size:16px;font-weight:700;box-shadow:0 2px 0 rgba(0,0,0,.25)}',
    '.pk-kb:active,.pk-ab:active,.pk-gross:active{transform:translateY(1px);box-shadow:none}',
    '.pk-brett{position:relative;flex:1 1 0;min-height:0;overflow:hidden;touch-action:none;background:#3a2b1e}',
    '.pk-cv{position:absolute;left:0;top:0;width:100%;height:100%;display:block;touch-action:none}',
    '.pk-zoom{position:absolute;right:8px;bottom:10px;display:flex;flex-direction:column;gap:10px}',
    '.pk-zoom button{width:52px;height:52px;padding:0;border:0;border-radius:50%;background:rgba(255,248,236,.95);font-size:24px;line-height:52px;color:#3a2412;box-shadow:0 2px 6px rgba(0,0,0,.4)}',
    '.pk-karte{position:absolute;left:8px;top:8px;border:2px solid rgba(255,255,255,.95);border-radius:5px;box-shadow:0 2px 8px rgba(0,0,0,.45);background:#fff;touch-action:none;cursor:pointer}',
    '.pk-toast{position:absolute;left:50%;bottom:18px;z-index:40;transform:translateX(-50%);width:max-content;max-width:calc(100% - 40px);padding:10px 16px;border-radius:14px;background:rgba(30,20,12,.94);color:#fff;font-size:17px;font-weight:600;line-height:1.35;text-align:center;pointer-events:none;opacity:0;transition:opacity .25s}',
    '.pk-toast.pk-an{opacity:1}',
    '.pk-farben{position:relative;flex:0 0 auto;display:flex;gap:4px;overflow-x:auto;overflow-y:hidden;padding:7px 8px 5px;background:#4a3524;scrollbar-width:thin;touch-action:pan-x}',
    '.pk-fb{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:3px;width:64px;padding:5px 2px 4px;border:0;border-radius:14px;background:transparent;color:#fff!important}',
    '.pk-fb i{display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:50%;font-style:normal;font-size:20px;font-weight:800;border:2px solid rgba(255,255,255,.6);box-shadow:inset 0 -4px 0 rgba(0,0,0,.2),0 2px 3px rgba(0,0,0,.35)}',
    '.pk-fb small{font-size:12.5px;font-weight:700;white-space:nowrap}',
    '.pk-fb.pk-sel{background:#fff3e0;color:#3a2412!important}',
    '.pk-fb.pk-sel i{border:3px solid #3a2412}',
    '.pk-fb.pk-fertig{width:46px}',
    '.pk-fb.pk-fertig i{width:34px;height:34px;font-size:16px;opacity:.7}',
    '.pk-fb.pk-fertig small{font-size:11px;opacity:.75}',
    '.pk-fb:first-child{margin-left:auto}.pk-fb:last-child{margin-right:auto}',
    '.pk-aktion{flex:0 0 auto;display:grid;grid-template-columns:repeat(4,minmax(0,220px));justify-content:center;gap:6px;padding:6px 8px 8px;background:#4a3524}',
    '.pk-ab{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:58px;padding:4px 2px;border:0;border-radius:12px;background:#fff3e0;color:#3a2412!important;font-size:14px;font-weight:700;line-height:1.1;box-shadow:0 2px 0 rgba(0,0,0,.25)}',
    '.pk-ab b{font-size:22px;line-height:1.1}',
    '.pk-ab.pk-an{background:#ffc94d;box-shadow:inset 0 2px 5px rgba(0,0,0,.3)}',
    '.pk-gal{flex:1 1 0;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px 12px 28px;background:#f6ecdf;touch-action:pan-y}',
    '.pk-foto{display:flex;align-items:center;gap:14px;width:100%;padding:14px 16px;border:0;border-radius:18px;background:linear-gradient(135deg,#ff9a5a,#e8574a);color:#fff!important;font-size:20px;font-weight:800;text-align:left;line-height:1.25;box-shadow:0 4px 0 #a8372c}',
    '.pk-foto b{font-size:42px;line-height:1}',
    '.pk-foto small{display:block;margin-top:3px;font-size:15px;font-weight:600}',
    '.pk-gal h2{margin:20px 4px 8px;font-size:19px;color:#4a3524}',
    '.pk-karten{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}',
    '.pk-kt{position:relative;display:flex;flex-direction:column;align-items:stretch;padding:8px;border:0;border-radius:16px;background:#fff;box-shadow:0 2px 6px rgba(74,53,36,.25);text-align:left;color:#2a1d12!important;cursor:pointer;font-size:15px}',
    '.pk-kt canvas,.pk-kt img{display:block;width:100%;height:auto;aspect-ratio:5/4;object-fit:contain;background:#efe4d4;border-radius:10px}',
    '.pk-kt img{image-rendering:pixelated}',
    '.pk-kt img.pk-gem{image-rendering:auto;object-fit:cover}',
    '.pk-gal h3.pk-album{margin:14px 4px 7px;font-size:16px;font-weight:800;color:#8a6440}',
    '.pk-kunst{margin:6px 0 0!important;font-size:14px;color:#7a6450;text-align:center}',
    '.pk-kt b{display:block;margin:7px 2px 0;font-size:16px;line-height:1.2}',
    '.pk-kt span{display:block;margin:2px 2px 0;font-size:14px;color:#6a5440}',
    '.pk-balken{height:8px;margin:6px 2px 0;border-radius:4px;background:#eadccb;overflow:hidden}',
    '.pk-balken i{display:block;height:100%;background:#5aa04a}',
    '.pk-weg{position:absolute;right:2px;top:2px;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.94);font-size:19px;box-shadow:0 1px 4px rgba(0,0,0,.3)}',
    '.pk-holen{display:flex;align-items:center;gap:10px;margin:12px 0 0;padding:10px 12px;border-radius:14px;background:#fff3c4;font-size:16px}',
    '.pk-holen span{flex:1}',
    '.pk-fuss{margin:24px 4px 0;font-size:14px;color:#7a6450;text-align:center}',
    '.pk-ov{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;padding:10px;background:rgba(25,16,8,.62)}',
    '.pk-card{width:100%;max-width:560px;max-height:100%;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:18px 16px 16px;border-radius:20px;background:#fffaf2;color:#2a1d12;box-shadow:0 10px 30px rgba(0,0,0,.45);font-size:17px;line-height:1.45;touch-action:pan-y}',
    '.pk-card h2{margin:0 0 10px;font-size:22px;line-height:1.25}',
    '.pk-card h3{margin:14px 0 6px;font-size:17px;color:#6a4a2a}',
    '.pk-card p{margin:6px 0}',
    '.pk-card ol{margin:6px 0;padding-left:26px}',
    '.pk-card li{margin:6px 0}',
    '.pk-gross{display:block;width:100%;min-height:56px;margin:14px 0 0;padding:12px;border:0;border-radius:16px;background:#5aa04a;color:#fff!important;font-size:20px;font-weight:800;box-shadow:0 4px 0 #3c7a30}',
    '.pk-reihe{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}',
    '.pk-reihe .pk-kb{flex:1 1 auto}',
    '.pk-chips{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:6px}',
    '.pk-chip{min-height:48px;padding:7px 4px;border:2px solid #d9c6ae;border-radius:12px;background:#fff;font-size:16px;font-weight:700;text-align:center;line-height:1.2}',
    '.pk-chip small{display:block;font-size:12.5px;font-weight:600;color:#7a6450}',
    '.pk-chip.pk-cur{border-color:#e8574a;background:#ffe9dc;box-shadow:inset 0 0 0 1px #e8574a}',
    '.pk-vorbox{position:relative;display:flex;justify-content:center;min-height:140px}',
    '.pk-vor{display:block;max-width:100%;max-height:40vh;width:auto;height:auto;border-radius:8px;background:#efe4d4;image-rendering:pixelated}',
    '.pk-vorbox .pk-warte{position:absolute;inset:0;border-radius:10px;background:rgba(255,250,242,.88)}',
    '.pk-rahmen{border:10px solid #7a4a26;border-radius:6px;box-shadow:inset 0 0 0 2px #c48a52,0 4px 10px rgba(0,0,0,.35);margin:6px auto 0}',
    '.pk-zuschnitt{display:block;margin:0 auto;border-radius:10px;touch-action:none;background:#2b1d12}',
    '.pk-schalter{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;margin:6px 0;padding:9px 12px;border:2px solid #e3d3bf;border-radius:14px;background:#fff;text-align:left;font-size:16px;line-height:1.3}',
    '.pk-schalter span{flex:1}',
    '.pk-schalter em{flex:0 0 auto;font-style:normal;font-weight:800;padding:5px 12px;border-radius:10px;background:#e2d8cc;color:#5a4a3a}',
    '.pk-schalter.pk-an em{background:#5aa04a;color:#fff}',
    '.pk-leise{font-size:15px;color:#6a5440}',
    '.pk-tipp{margin-top:12px!important;padding:10px 12px;border-radius:12px;background:#fff1c9}',
    '.pk-warte{display:flex;align-items:center;justify-content:center;min-height:110px;font-size:18px;font-weight:700;color:#6a5440}',
    '.pk-fin{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}',
    '@media (max-width:380px){.pk-ab{font-size:12.5px}.pk-fb{width:58px}.pk-fb i{width:44px;height:44px}.pk-bar .pk-kb{padding:6px 9px;font-size:15px}}',
    /* Handy quer: alles flacher, damit das Bild Platz hat */
    '@media (max-height:520px){.pk-bar{min-height:44px;padding:3px 8px}.pk-bar .pk-kb{min-height:38px}.pk-bar h1{font-size:17px}.pk-bar h1 small{font-size:13px}' +
      '.pk-farben{padding:4px 8px 3px}.pk-fb{flex-direction:row;width:auto;padding:3px 8px 3px 3px;gap:5px}.pk-fb i{width:38px;height:38px;font-size:17px}.pk-fb.pk-fertig i{width:28px;height:28px}' +
      '.pk-aktion{padding:4px 8px 5px}.pk-ab{flex-direction:row;gap:6px;min-height:44px}.pk-ab b{font-size:19px}.pk-zoom button{width:44px;height:44px;line-height:44px;font-size:20px}}'
  ].join('\n');
  function css() {
    if (document.getElementById('pk-css')) return;
    var s = document.createElement('style'); s.id = 'pk-css'; s.textContent = CSS; document.head.appendChild(s);
  }

  /* =================================================================================================== */
  function start(container, op) {
    var opts = op || {}, dead = false, ALLE = alleMotive();
    css();
    var root = el('div', 'pk-root');
    container.appendChild(root);

    /* ---------- Speicher ---------- */
    var store = { v: 1, opt: { look: 'stein', ton: true, flaeche: false, gross: false, karte: true, stift: false, stiftAus: false, schieben: false }, liste: [], willkommen: false, weg: null, foto: { gr: 1, k: 0 } };
    function laden() {
      try {
        var d = JSON.parse(localStorage.getItem(KEY) || 'null'), k;
        if (!d || d.v !== 1) return;
        if (d.opt) for (k in store.opt) if (k in d.opt) store.opt[k] = d.opt[k];
        store.liste = Array.isArray(d.liste) ? d.liste.filter(function (m) { return m && m.id && m.w > 0 && m.h > 0; }) : [];
        store.willkommen = !!d.willkommen; store.weg = d.weg && d.weg.m ? d.weg : null;
        if (d.foto) store.foto = { gr: clamp(+d.foto.gr || 0, 0, 3), k: +d.foto.k || 0 };
      } catch (e) {}
    }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
    laden();
    store.opt.schieben = false;   // „✋ Schieben“ gilt nur bis zum nächsten Öffnen – sonst wundert man sich, warum der Finger nicht mehr klebt

    var db = null, dbStatus = 0, dbWarte = [], memDB = {}, dbWarnung = false;   // dbStatus: 0 = noch zu, 1 = offen, 2 = geht nicht (dann nur im Arbeitsspeicher)
    function dbBereit(cb) {
      if (dbStatus) { cb(); return; }
      dbWarte.push(cb);
      if (dbWarte.length > 1) return;
      var fertig = function (st) { if (dbStatus) return; dbStatus = st; var w = dbWarte; dbWarte = []; w.forEach(function (f) { try { f(); } catch (e) {} }); };
      try {
        var r = indexedDB.open(DBNAME, 1);
        r.onupgradeneeded = function () { try { r.result.createObjectStore('bilder', { keyPath: 'id' }); } catch (e) {} };
        r.onsuccess = function () { db = r.result; fertig(1); };
        r.onerror = function () { fertig(2); };
        setTimeout(function () { fertig(2); }, 6000);
      } catch (e) { fertig(2); }
    }
    function dbPut(rec, cb) {
      dbBereit(function () {
        if (dbStatus !== 1) { memDB[rec.id] = rec; warnen(); if (cb) cb(false); return; }
        try {
          var t = db.transaction('bilder', 'readwrite'); t.objectStore('bilder').put(rec);
          t.oncomplete = function () { if (cb) cb(true); };
          t.onerror = t.onabort = function () { memDB[rec.id] = rec; warnen(); if (cb) cb(false); };
        } catch (e) { memDB[rec.id] = rec; warnen(); if (cb) cb(false); }
      });
    }
    function dbGet(id, cb) {
      dbBereit(function () {
        if (memDB[id]) { cb(memDB[id]); return; }
        if (dbStatus !== 1) { cb(null); return; }
        try { var q = db.transaction('bilder', 'readonly').objectStore('bilder').get(id); q.onsuccess = function () { cb(q.result || null); }; q.onerror = function () { cb(null); }; }
        catch (e) { cb(null); }
      });
    }
    function dbDel(id) {
      delete memDB[id];
      dbBereit(function () { if (dbStatus === 1) { try { db.transaction('bilder', 'readwrite').objectStore('bilder').delete(id); } catch (e) {} } });
    }
    function warnen() {
      if (dbWarnung) return; dbWarnung = true;
      toast('⚠️ Dieser Browser hebt die Bilder gerade nicht auf. Am besten die Spiele aufs Handy legen (Startbildschirm).', 5000);
    }
    /* Weggelegtes nach 14 Tagen endgültig löschen */
    if (store.weg && Date.now() - (store.weg.t || 0) > 14 * 864e5) { dbDel(store.weg.m.id); store.weg = null; save(); }

    /* ---------- Zustand ---------- */
    var schirm = '', ovEl = null, ovArt = '', toastEl = null, toastT = 0;
    var B = null, sel = 0, zuege = [], strich = null, falschZahl = 0, platteFertig = 0;
    var tintN = [], tintS = [], tintF = [];
    var V = { W: 0, H: 0, dpr: 1, cx: 0, cy: 0, z: 1, zMin: 1, zMax: 1 }, vorher = null, anim = null;
    var cv = null, ctx = null, brett = null, karteEl = null, farbenEl = null, titelEl = null, fbEls = [], schiebKnopf = null, ro = null;
    var ovCv = null, ovCx = null, ovImg = null, ovDirty = true;
    var atlas = null, atlasKey = '', ringe = [], blitz = null, rafId = 0;
    var zeiger = {}, geste = null, langT = 0;
    var FZ = null, fotoIn = null, GQ = null, zr = 0;

    function toast(t, ms) {
      if (dead) return;
      if (!toastEl || !toastEl.isConnected) { toastEl = el('div', 'pk-toast'); root.appendChild(toastEl); }
      toastEl.textContent = t;
      var unten = 18;
      if (schirm === 'spiel' && brett && brett.isConnected && !ovEl) { var rr = root.getBoundingClientRect(), rb = brett.getBoundingClientRect(); unten = Math.max(18, rr.bottom - rb.bottom + 14); }
      toastEl.style.bottom = unten + 'px';
      toastEl.classList.add('pk-an');
      clearTimeout(toastT); toastT = setTimeout(function () { if (toastEl) toastEl.classList.remove('pk-an'); }, ms || 2200);
    }
    function vib(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }

    /* ---------- Ton (leise, abschaltbar) ---------- */
    var AC = null, letzterKlick = 0;
    function tonWecken() {
      if (!store.opt.ton) return;
      try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; }
    }
    function klick() {
      if (!store.opt.ton || !AC) return;
      var t = performance.now(); if (t - letzterKlick < 40) return; letzterKlick = t;
      try {
        var a = AC, n = a.currentTime, o = a.createOscillator(), g = a.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(2300 + Math.random() * 500, n); o.frequency.exponentialRampToValueAtTime(900, n + 0.04);
        g.gain.setValueAtTime(0.0001, n); g.gain.exponentialRampToValueAtTime(0.07, n + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, n + 0.045);
        o.connect(g); g.connect(a.destination); o.start(n); o.stop(n + 0.05);
      } catch (e) {}
    }
    function toene(freqs, lang, laut) {
      if (!store.opt.ton || !AC) return;
      try {
        var a = AC, n = a.currentTime;
        freqs.forEach(function (f, i) {
          var o = a.createOscillator(), g = a.createGain(), t0 = n + i * 0.11;
          o.type = 'sine'; o.frequency.value = f;
          g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + lang);
          o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + lang + 0.02);
        });
      } catch (e) {}
    }
    function glocke(gross) { toene(gross ? [784, 1047, 1319] : [1047, 1319], 0.35, 0.1); }
    function fanfare() { toene([523, 659, 784, 1047, 1319, 1568], 0.5, 0.12); }

    /* ---------- Bildschirm anlassen, solange geklebt wird ---------- */
    var wl = null, wachWunsch = false;
    function wachHalten(an) {
      wachWunsch = an;
      try {
        if (an && !wl && navigator.wakeLock && document.visibilityState === 'visible') {
          navigator.wakeLock.request('screen').then(function (l) { if (!wachWunsch || dead) { l.release(); return; } wl = l; l.addEventListener('release', function () { wl = null; }); }).catch(function () {});
        }
        if (!an && wl) { wl.release().catch(function () {}); wl = null; }
      } catch (e) {}
    }
    function sichtbar() { if (document.visibilityState === 'visible') { if (wachWunsch) wachHalten(true); } else speichernJetzt(); }
    function groesseSpaeter() { requestAnimationFrame(groesse); }
    document.addEventListener('visibilitychange', sichtbar);
    if (window.SpielBilder) SpielBilder.wieder(root, function () { if (schirm === 'spiel') anfordern(); if (FZ && FZ.cv) fzMal(); });   // nach einem Handy-Ausfall neu malen
    window.addEventListener('pagehide', speichernJetzt);
    window.addEventListener('resize', groesseSpaeter);

    /* ---------- Bild-Daten ---------- */
    function plat(b, i) { var x = i % b.w, y = (i / b.w) | 0; return ((y / PLATTE) | 0) * b.pw + ((x / PLATTE) | 0); }
    function neuZaehlen() {
      var i, j;
      B.done.fill(0); B.rest.fill(0); B.prest.fill(0); B.pvoll.fill(0);
      for (i = 0; i < B.n; i++) { B.rest[B.g[i]]++; j = plat(B, i); B.prest[j]++; B.pvoll[j]++; }
      for (i = 0; i < B.cnt; i++) { j = B.ord[i]; B.done[j] = 1; B.rest[B.g[j]]--; B.prest[plat(B, j)]--; }
    }
    function aufbauen(rec, meta) {
      var n = rec.w * rec.h, K = rec.pal.length, i, j, cnt = 0;
      var b = {
        id: rec.id, meta: meta, w: rec.w, h: rec.h, n: n, pal: rec.pal.slice(), rgb: rec.pal.map(hexRgb),
        g: rec.g instanceof Uint8Array ? rec.g : new Uint8Array(rec.g), ord: new Uint16Array(n), cnt: 0, alt: rec.alt || null,
        done: new Uint8Array(n), rest: new Int32Array(K + 1), pw: Math.ceil(rec.w / PLATTE), ph: Math.ceil(rec.h / PLATTE)
      };
      b.prest = new Int32Array(b.pw * b.ph); b.pvoll = new Int32Array(b.pw * b.ph);
      /* Fortschritt übernehmen – doppelte oder kaputte Einträge fallen raus */
      if (rec.ord) for (i = 0; i < Math.min(rec.cnt | 0, rec.ord.length); i++) { j = rec.ord[i]; if (j < n && !b.done[j]) { b.done[j] = 1; b.ord[cnt++] = j; } }
      b.cnt = cnt;
      B = b; neuZaehlen();
      return b;
    }
    function rekord() { return { id: B.id, w: B.w, h: B.h, pal: B.pal, g: B.g, ord: B.ord, cnt: B.cnt, alt: B.alt }; }
    var speichernT = 0;
    function merken() { if (!speichernT) speichernT = setTimeout(speichernJetzt, 1500); }
    function speichernJetzt() {
      if (speichernT) { clearTimeout(speichernT); speichernT = 0; }
      if (!B || dead) return;
      var m = B.meta;
      m.cnt = B.cnt; m.fertig = B.cnt >= B.n; m.zuletzt = Date.now(); m.sel = sel;
      if (V.W) m.view = { cx: +V.cx.toFixed(2), cy: +V.cy.toFixed(2), z: +(V.z / V.dpr).toFixed(3) };
      save();
      dbPut(rekord());
    }
    /* kleines Vorschaubild für die Bilder-Übersicht (so, wie es gerade aussieht) */
    function vorschauMachen() {
      if (!B) return;
      var L = 150, s = L / Math.max(B.w, B.h), k = mkCanvas(B.w, B.h), kx = k.getContext('2d'), im = kx.createImageData(B.w, B.h), d = im.data, i, c;
      for (i = 0; i < B.n; i++) { c = B.done[i] ? B.rgb[B.g[i] - 1] : mix(B.rgb[B.g[i] - 1], WEISS, 0.72); d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; }
      kx.putImageData(im, 0, 0);
      var v = mkCanvas(Math.max(1, Math.round(B.w * s)), Math.max(1, Math.round(B.h * s))), vx = v.getContext('2d');
      vx.imageSmoothingEnabled = B.w > L; vx.drawImage(k, 0, 0, v.width, v.height);
      try { B.meta.vor = v.toDataURL('image/jpeg', 0.85); } catch (e) {}
    }

    /* =========================== Bilder-Übersicht =========================== */
    function nachZeit(a, b) { return (b.zuletzt || 0) - (a.zuletzt || 0); }
    function karteHtml(m) {
      var p = m.n ? Math.floor(m.cnt * 100 / m.n) : 0;
      if (!m.fertig && p > 99) p = 99;
      return '<div class="pk-kt" role="button" tabindex="0" data-a="bild" data-id="' + esc(m.id) + '">' +
        (m.vor ? '<img alt="" src="' + esc(m.vor) + '">' : '<canvas width="5" height="4"></canvas>') +
        '<b>' + esc(m.name) + '</b><span>' + (m.fertig ? 'Fertig 🎉 · ' + fmt(m.n) + ' Steinchen' : p + ' % · ' + esc(m.gr || '') + ' · ' + fmt(m.n - m.cnt) + ' übrig') + '</span>' +
        (m.fertig ? '' : '<div class="pk-balken"><i style="width:' + p + '%"></i></div>') +
        '<button type="button" class="pk-weg" data-a="weg" data-id="' + esc(m.id) + '" title="Weglegen (kann zurückgeholt werden)" aria-label="Weglegen">🗑️</button></div>';
    }
    function zeigeGalerie() {
      if (B) { vorschauMachen(); speichernJetzt(); }
      aufraeumenSpiel();
      B = null; schirm = 'galerie'; wachHalten(false);
      root.innerHTML = ''; ovEl = null; ovArt = '';
      var bar = el('div', 'pk-bar', (startDa() ? '<button type="button" class="pk-kb" data-a="heim">🏠 Start</button>' : typeof opts.heim === 'function' ? '<button type="button" class="pk-kb" data-a="heim">🏠 Spiele</button>' : '') +
        '<h1><span>🎨 Pixel-Kleben</span></h1><button type="button" class="pk-kb" data-a="hilfe">❓ Hilfe</button>');
      var gal = el('div', 'pk-gal'), h = '';
      h += '<button type="button" class="pk-foto" data-a="foto"><b>📷</b><span>Bild aus eigenem Foto<small>' +
        (typeof opts.fotoWaehlen === 'function' ? 'Deine Hunde, die Familie, der Urlaub … – du suchst das Foto selbst aus.' : 'Deine Hunde, die Familie, der Urlaub … – das Foto bleibt auf deinem Gerät.') + '</small></span></button>';
      if (store.weg) h += '<div class="pk-holen"><span>🗑️ „' + esc(store.weg.m.name) + '“ weggelegt</span><button type="button" class="pk-kb" data-a="holen">↶ Zurückholen</button></div>';
      var offen = store.liste.filter(function (m) { return !m.fertig; }).sort(nachZeit), fertig = store.liste.filter(function (m) { return m.fertig; }).sort(nachZeit);
      if (offen.length) { h += '<h2>▶ Weitermachen</h2><div class="pk-karten">'; offen.forEach(function (m) { h += karteHtml(m); }); h += '</div>'; }
      h += '<h2>✨ Neue Bilder zum Kleben</h2>';
      ALBEN.forEach(function (al) {
        var drin = ALLE.filter(function (m) { return m.album === al; });
        if (!drin.length) return;
        h += '<h3 class="pk-album">' + esc(al) + '</h3><div class="pk-karten">';
        drin.forEach(function (m) {
          var i = ALLE.indexOf(m);
          h += '<button type="button" class="pk-kt" data-a="motiv" data-i="' + i + '">' +
            (m.src ? '<img class="pk-gem" alt="" src="' + m.src + '">' : '<canvas class="pk-mv" data-i="' + i + '" width="200" height="160"></canvas>') +
            '<b>' + esc(m.name) + '</b><span>' + esc(m.text) + '</span></button>';
        });
        h += '</div>';
      });
      if (fertig.length) { h += '<h2>🖼️ Meine Werke</h2><div class="pk-karten">'; fertig.forEach(function (m) { h += karteHtml(m); }); h += '</div>'; }
      h += '<p class="pk-fuss">Ohne Werbung · ohne Kaufen · alles bleibt auf deinem Gerät</p>';
      gal.innerHTML = h;
      root.appendChild(bar); root.appendChild(gal);
      bar.addEventListener('click', klick2); gal.addEventListener('click', klick2);
      [].forEach.call(gal.querySelectorAll('canvas.pk-mv'), function (c) {
        var m = ALLE[+c.getAttribute('data-i')], x;
        c.width = 300; c.height = Math.round(300 * m.h / m.w); x = c.getContext('2d', { willReadFrequently: true }); x.scale(300 / m.w, 300 / m.w); m.mal(x);
      });
    }
    function weglegen(id) {
      var i, m = null;
      for (i = 0; i < store.liste.length; i++) if (store.liste[i].id === id) { m = store.liste[i]; break; }
      if (!m) return;
      store.liste.splice(i, 1);
      if (store.weg && store.weg.m.id !== id) dbDel(store.weg.m.id);   // nur das zuletzt Weggelegte lässt sich zurückholen
      store.weg = { m: m, i: i, t: Date.now() }; save();
      zeigeGalerie();
    }
    function zurueckholen() {
      if (!store.weg) return;
      store.liste.splice(Math.min(store.weg.i, store.liste.length), 0, store.weg.m); store.weg = null; save();
      zeigeGalerie(); toast('Wieder da! 👍', 1600);
    }
    function oeffneBild(id) {
      var m = null; store.liste.forEach(function (q) { if (q.id === id) m = q; });
      if (!m) return;
      zeigeOv('warte', '<div class="pk-warte">⏳ Einen Moment …</div>');
      dbGet(id, function (rec) {
        if (dead) return;
        if (!rec || !rec.g || !rec.pal) { schliesseOv(); toast('Dieses Bild ist leider nicht mehr da 😕', 3000); return; }
        aufbauen(rec, m); zeigeSpiel();
      });
    }

    /* =========================== Kleben =========================== */
    function zeigeSpiel() {
      schliesseOv(); aufraeumenSpiel();
      schirm = 'spiel'; zuege = []; ringe = []; blitz = null; anim = null; geste = null; zeiger = {}; strich = null; vorher = null; atlas = null; atlasKey = '';
      var K = B.pal.length, k;
      tintN = [null]; tintS = [null]; tintF = [null];
      /* offene Felder: blasse Farbe (man ahnt das Bild); gewählte Farbe halb kräftig – deutlich anders als die fertig beklebten
         (bei ganz hellen Farben etwas dunkler statt heller, sonst sähe man sie nicht); die übrigen noch blasser */
      for (k = 1; k <= K; k++) {
        var c0 = B.rgb[k - 1];
        tintN.push(mix(c0, WEISS, 0.6)); tintF.push(mix(c0, WEISS, 0.76));
        tintS.push(hell(c0) > 0.8 ? mix(c0, [110, 90, 70], 0.3) : mix(c0, WEISS, 0.45));
      }
      sel = 0; for (k = 1; k <= K; k++) if (B.rest[k]) { sel = k; break; }
      if (B.meta.sel && B.rest[B.meta.sel]) sel = B.meta.sel;
      ovCv = mkCanvas(B.w, B.h); ovCx = ovCv.getContext('2d'); ovImg = ovCx.createImageData(B.w, B.h); ovAlles();
      root.innerHTML = ''; ovEl = null; ovArt = '';
      var bar = el('div', 'pk-bar', '<button type="button" class="pk-kb" data-a="galerie">‹ Bilder</button><h1><span></span><small></small></h1><button type="button" class="pk-kb" data-a="mehr">☰ Mehr</button>');
      titelEl = bar.querySelector('h1'); titelEl.firstChild.textContent = B.meta.name;
      brett = el('div', 'pk-brett');
      cv = el('canvas', 'pk-cv'); ctx = cv.getContext('2d', { alpha: false });
      karteEl = el('canvas', 'pk-karte'); karteEl.hidden = true;
      var zoom = el('div', 'pk-zoom', '<button type="button" data-a="plus" title="Näher ran" aria-label="Näher ran">➕</button><button type="button" data-a="minus" title="Weiter weg" aria-label="Weiter weg">➖</button>');
      brett.appendChild(cv); brett.appendChild(karteEl); brett.appendChild(zoom);
      farbenEl = el('div', 'pk-farben');
      var akt = el('div', 'pk-aktion',
        '<button type="button" class="pk-ab" data-a="zurueck" title="Nimmt den letzten Strich wieder ab"><b>↶</b>Zurück</button>' +
        '<button type="button" class="pk-ab" data-a="suchen" title="Zeigt, wo die gewählte Farbe noch fehlt"><b>🔍</b>Wo fehlt’s?</button>' +
        '<button type="button" class="pk-ab" data-a="ganz" title="Zeigt das ganze Bild – nochmal tippen: zurück zur Stelle"><b>🗺️</b>Ganzes Bild</button>' +
        '<button type="button" class="pk-ab" data-a="schieben" title="An: ein Finger schiebt das Bild, Antippen klebt weiter"><b>✋</b>Schieben</button>');
      schiebKnopf = akt.lastChild;
      root.appendChild(bar); root.appendChild(brett); root.appendChild(farbenEl); root.appendChild(akt);
      bar.addEventListener('click', klick2); zoom.addEventListener('click', klick2); akt.addEventListener('click', klick2);
      farbenEl.addEventListener('click', farbKlick);
      cv.addEventListener('pointerdown', runter); cv.addEventListener('pointermove', bewegen);
      cv.addEventListener('pointerup', hoch); cv.addEventListener('pointercancel', hoch); cv.addEventListener('lostpointercapture', hoch);
      cv.addEventListener('wheel', rad, { passive: false });
      cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      karteEl.addEventListener('pointerdown', karteTipp);
      karteEl.addEventListener('pointermove', function (e) { if (e.buttons || e.pointerType !== 'mouse') karteTipp(e); });
      farbenBauen(); titelAktualisieren(); schiebAnzeigen();
      if (window.ResizeObserver) { ro = new ResizeObserver(function () { groesse(); }); ro.observe(brett); }
      V.W = 0; groesse();
      var vw = B.meta.view;
      if (vw && vw.z > 0) { V.cx = vw.cx; V.cy = vw.cy; V.z = vw.z * V.dpr; } else { V.cx = B.w / 2; V.cy = B.h / 2; V.z = V.zMin; }
      begrenze(); anfordern();
      setTimeout(function () { farbeInSicht(true); }, 60);
      wachHalten(true);
      if (!store.willkommen) zeigeWillkommen();
      else if (B.cnt >= B.n) toast('Dieses Bild ist fertig 🎉 Unter „☰ Mehr“ kannst du es als Foto speichern.', 3500);
    }
    function aufraeumenSpiel() {
      if (ro) { ro.disconnect(); ro = null; }
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      langAus(); zeitrafferStop();
      cv = null; ctx = null; brett = null; karteEl = null; farbenEl = null; titelEl = null; fbEls = []; schiebKnopf = null;
    }
    function titelAktualisieren() {
      if (!titelEl || !B) return;
      var p = Math.floor(B.cnt * 100 / B.n); if (B.cnt < B.n && p > 99) p = 99;
      titelEl.lastChild.textContent = B.cnt >= B.n ? 'Fertig! 🎉' : p + ' % geschafft · ' + fmt(B.n - B.cnt) + ' übrig';
    }
    function schiebAnzeigen() { if (schiebKnopf) schiebKnopf.classList.toggle('pk-an', !!store.opt.schieben); }
    function farbenBauen() {
      farbenEl.innerHTML = ''; fbEls = [null];
      for (var k = 1; k <= B.pal.length; k++) {
        var b = el('button', 'pk-fb', '<i></i><small></small>'), c = B.rgb[k - 1];
        b.type = 'button'; b.setAttribute('data-k', k);
        b.firstChild.style.background = B.pal[k - 1]; b.firstChild.style.color = hell(c) > 0.6 ? '#1a1208' : '#ffffff';
        farbenEl.appendChild(b); fbEls.push(b);
      }
      farbenAktualisieren();
    }
    function farbenAktualisieren() {
      for (var k = 1; k < fbEls.length; k++) {
        var b = fbEls[k], r = B.rest[k];
        b.classList.toggle('pk-fertig', !r); b.classList.toggle('pk-sel', k === sel);
        b.firstChild.textContent = r ? k : '✓';
        b.lastChild.textContent = r ? 'noch ' + fmt(r) : 'fertig';
        b.title = r ? 'Farbe ' + k + ': noch ' + r + ' Steinchen' : 'Farbe ' + k + ' ist fertig';
      }
    }
    function farbeInSicht(sofort) {
      var b = fbEls[sel]; if (!b || !farbenEl) return;
      var l = b.offsetLeft - farbenEl.clientWidth / 2 + b.offsetWidth / 2;
      try { farbenEl.scrollTo({ left: l, behavior: sofort ? 'auto' : 'smooth' }); } catch (e) { farbenEl.scrollLeft = l; }
    }
    function waehle(k) {
      if (!B || !k || k === sel) return;
      sel = k; B.meta.sel = k; ovAlles(); farbenAktualisieren(); farbeInSicht(); anfordern();
    }
    function farbKlick(e) {
      var b = e.target.closest('.pk-fb'); if (!b || !B) return;
      tonWecken();
      var k = +b.getAttribute('data-k');
      if (!B.rest[k]) { toast('Farbe ' + k + ' ist schon fertig ✓', 1500); return; }
      if (k === sel) { suchen(); return; }   // nochmal auf die gewählte Farbe = zeigen, wo sie fehlt
      waehle(k);
    }

    /* ---------- Übersichtsbild (1 Bildpunkt je Feld) ---------- */
    function ovFarbe(i) { var k = B.g[i]; if (B.done[i]) return B.rgb[k - 1]; return k === sel ? tintS[k] : (sel ? tintF[k] : tintN[k]); }
    function ovPixel(i) { var c = ovFarbe(i), o = i * 4, d = ovImg.data; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; ovDirty = true; }
    function ovAlles() { if (!ovImg) return; for (var i = 0; i < B.n; i++) ovPixel(i); }

    /* ---------- Ein Feld malen: Zustand 0 = offen, 1 = offen + gewählte Farbe, 2 = beklebt, 3 = offen (andere Farbe gewählt) ---------- */
    function malZelle(x, px, py, S, k, st, mitText) {
      var c = B.rgb[k - 1], lw = Math.max(1, Math.round(S / 30));
      if (st === 2) {
        if (store.opt.look === 'pixel') {
          x.fillStyle = farbStr(c); x.fillRect(px, py, S, S);
          x.fillStyle = farbStr(mix(c, SCHWARZ, 0.22)); x.fillRect(px + S - lw, py, lw, S); x.fillRect(px, py + S - lw, S, lw);
          return;
        }
        var m = Math.max(1, S * 0.06), a = px + m, b = py + m, s = S - 2 * m, q = s * 0.26;
        x.fillStyle = farbStr(mix(c, SCHWARZ, 0.5)); x.fillRect(px, py, S, S);
        x.save(); rundRect(x, a, b, s, s, S * 0.2); x.clip();
        x.fillStyle = farbStr(c); x.fillRect(a, b, s, s);
        x.fillStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.moveTo(a, b); x.lineTo(a + s, b); x.lineTo(a, b + s); x.closePath(); x.fill();
        x.fillStyle = 'rgba(0,0,0,.16)'; x.beginPath(); x.moveTo(a + s, b + s); x.lineTo(a + s, b); x.lineTo(a, b + s); x.closePath(); x.fill();
        x.fillStyle = farbStr(mix(c, WEISS, 0.1)); x.fillRect(a + q, b + q, s - 2 * q, s - 2 * q);
        x.restore();
        if (S >= 6) { x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.arc(a + s * 0.27, b + s * 0.25, Math.max(0.6, s * 0.07), 0, 6.2832); x.fill(); }
        return;
      }
      var t = st === 1 ? tintS[k] : st === 3 ? tintF[k] : tintN[k];
      x.fillStyle = farbStr(t); x.fillRect(px, py, S, S);
      x.fillStyle = st === 1 ? farbStr(mix(c, SCHWARZ, 0.3)) : 'rgba(90,70,50,.2)';
      x.fillRect(px + S - lw, py, lw, S); x.fillRect(px, py + S - lw, S, lw);
      if (mitText && S / V.dpr >= TEXT_AB) {
        var fs = Math.round(S * (k < 10 ? 0.5 : 0.42) * (store.opt.gross ? 1.18 : 1));
        x.font = (st === 1 ? '800 ' : '600 ') + fs + 'px ' + SCHRIFT; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillStyle = st === 1 ? (hell(t) > 0.55 ? '#1a1208' : '#ffffff') : st === 3 ? 'rgba(60,45,30,.58)' : 'rgba(40,28,16,.8)';
        x.fillText(String(k), px + S / 2, py + S / 2 + S * 0.04);
      }
    }
    function atlasFuer(S) {
      var key = S + '|' + store.opt.look + '|' + (store.opt.gross ? 1 : 0) + '|' + V.dpr + '|' + B.id;
      if (atlas && atlasKey === key) return atlas;
      var K = B.pal.length, c = mkCanvas((K + 1) * S, 4 * S), x = c.getContext('2d'), k, st;
      for (k = 1; k <= K; k++) for (st = 0; st < 4; st++) malZelle(x, k * S, st * S, S, k, st, true);
      atlas = c; atlasKey = key; return c;
    }

    /* ---------- Ansicht ---------- */
    function skala() { return V.z >= TEXT_AB * V.dpr ? Math.round(V.z) : V.z; }
    function ursprung() {
      var S = skala(), ox = V.W / 2 - V.cx * S, oy = V.H / 2 - V.cy * S;
      if (S >= TEXT_AB * V.dpr) { ox = Math.round(ox); oy = Math.round(oy); }
      return { S: S, ox: ox, oy: oy };
    }
    function zelleBei(p) { var o = ursprung(); return { fx: (p.x - o.ox) / o.S, fy: (p.y - o.oy) / o.S }; }
    function arbeitsZoom() { return (store.opt.stift ? 18 : 30) * V.dpr; }
    function groesse() {
      if (!cv || !brett || !B) return;
      var r = brett.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      var W = Math.max(2, Math.round(r.width * dpr)), H = Math.max(2, Math.round(r.height * dpr));
      if (W === V.W && H === V.H && dpr === V.dpr) return;
      var zc = V.W ? V.z / V.dpr : 0;
      V.W = W; V.H = H; V.dpr = dpr; cv.width = W; cv.height = H;
      V.zMin = Math.min(W / B.w, H / B.h) * 0.94;
      V.zMax = Math.max(V.zMin * 2, 60 * dpr);
      if (zc) V.z = zc * dpr;
      atlas = null; begrenze(); anfordern();
    }
    function begrenze() {
      V.z = clamp(V.z, V.zMin, V.zMax);
      var S = skala(), rx = V.W / 2 / S, ry = V.H / 2 / S;
      if (B.w * S <= V.W) V.cx = B.w / 2; else V.cx = clamp(V.cx, rx * 0.6, B.w - rx * 0.6);
      if (B.h * S <= V.H) V.cy = B.h / 2; else V.cy = clamp(V.cy, ry * 0.6, B.h - ry * 0.6);
    }
    function anfordern() { if (!rafId && !dead) rafId = requestAnimationFrame(zeichne); }
    function fahre(cx, cy, z, dann) { anim = { a: { cx: V.cx, cy: V.cy, z: V.z }, b: { cx: cx, cy: cy, z: clamp(z, V.zMin, V.zMax) }, t0: performance.now(), dur: 480, dann: dann }; anfordern(); }

    function zeichne() {
      rafId = 0;
      if (dead || !B || !ctx || schirm !== 'spiel') return;
      var jetzt = performance.now(), weiter = false;
      if (anim) {
        var f = Math.min(1, (jetzt - anim.t0) / anim.dur), e = 1 - Math.pow(1 - f, 3);
        V.cx = anim.a.cx + (anim.b.cx - anim.a.cx) * e; V.cy = anim.a.cy + (anim.b.cy - anim.a.cy) * e;
        V.z = Math.exp(Math.log(anim.a.z) + (Math.log(anim.b.z) - Math.log(anim.a.z)) * e);
        if (f >= 1) { var dann = anim.dann; anim = null; if (dann) dann(); } else weiter = true;
      }
      begrenze();
      var o = ursprung(), S = o.S, ox = o.ox, oy = o.oy, bw = B.w * S, bh = B.h * S, zellen = S >= TEXT_AB * V.dpr;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#3a2b1e'; ctx.fillRect(0, 0, V.W, V.H);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(ox + 4 * V.dpr, oy + 5 * V.dpr, bw, bh);
      if (zellen) zeichneZellen(S, ox, oy);
      else { if (ovDirty) { ovCx.putImageData(ovImg, 0, 0); ovDirty = false; } ctx.drawImage(ovCv, ox, oy, bw, bh); }
      plattenLinien(S, ox, oy, bw, bh, zellen);
      if (!zellen) plattenSchilder(S, ox, oy);
      if (ringe.length && zeichneRinge(S, ox, oy, jetzt)) weiter = true;
      if (blitz && zeichneBlitz(S, ox, oy, jetzt)) weiter = true;
      karteMalen();
      if (weiter) anfordern();
    }
    function zeichneZellen(S, ox, oy) {
      var x0 = Math.max(0, Math.floor(-ox / S)), y0 = Math.max(0, Math.floor(-oy / S)), x1 = Math.min(B.w, Math.ceil((V.W - ox) / S)), y1 = Math.min(B.h, Math.ceil((V.H - oy) / S));
      var A = S <= 72 ? atlasFuer(S) : null, x, y, i, k, st, w = B.w, g = B.g, dn = B.done, s = sel;
      for (y = y0; y < y1; y++) {
        i = y * w + x0;
        for (x = x0; x < x1; x++, i++) {
          k = g[i]; st = dn[i] ? 2 : (k === s ? 1 : (s ? 3 : 0));
          if (A) ctx.drawImage(A, k * S, st * S, S, S, ox + x * S, oy + y * S, S, S);
          else malZelle(ctx, ox + x * S, oy + y * S, S, k, st, true);
        }
      }
    }
    function plattenLinien(S, ox, oy, bw, bh, zellen) {
      var PS = PLATTE * S, i, lw, v;
      if (PS / V.dpr < 26) return;
      lw = Math.max(1, Math.round(V.dpr * (zellen ? 1.6 : 1)));
      ctx.fillStyle = zellen ? 'rgba(80,45,15,.7)' : 'rgba(80,45,15,.45)';
      for (i = 1; i < B.pw; i++) { v = Math.round(ox + i * PS - lw / 2); if (v > -lw && v < V.W) ctx.fillRect(v, oy, lw, bh); }
      for (i = 1; i < B.ph; i++) { v = Math.round(oy + i * PS - lw / 2); if (v > -lw && v < V.H) ctx.fillRect(ox, v, bw, lw); }
    }
    /* angefangene Platten zeigen in der Übersicht „noch N“ */
    function plattenSchilder(S, ox, oy) {
      var PS = PLATTE * S, fs, px, py, p, rest, cx, cy, t;
      if (PS / V.dpr < 64) return;
      fs = Math.round(Math.min(PS * 0.2, 16 * V.dpr));
      ctx.font = '800 ' + fs + 'px ' + SCHRIFT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      for (py = 0; py < B.ph; py++) for (px = 0; px < B.pw; px++) {
        p = py * B.pw + px; rest = B.prest[p];
        if (!rest || rest === B.pvoll[p]) continue;
        cx = ox + (px * PLATTE + Math.min(PLATTE, B.w - px * PLATTE) / 2) * S; cy = oy + (py * PLATTE + Math.min(PLATTE, B.h - py * PLATTE) / 2) * S;
        if (cx < -PS || cx > V.W + PS || cy < -PS || cy > V.H + PS) continue;
        t = 'noch ' + rest;
        ctx.lineWidth = Math.max(2, fs * 0.3); ctx.strokeStyle = 'rgba(40,25,10,.85)'; ctx.strokeText(t, cx, cy);
        ctx.fillStyle = '#ffffff'; ctx.fillText(t, cx, cy);
      }
    }
    /* wenige Felder: große rote Kreise; viele Felder: ein pulsierender roter Rahmen je Feld (sonst decken die Kreise die Nummern zu) */
    function zeichneRinge(S, ox, oy, jetzt) {
      var lebt = false, i, r, alter, x, y, rad, viele = ringe.length > 12, lw;
      for (i = 0; i < ringe.length; i++) {
        r = ringe[i]; alter = jetzt - r.t0;
        if (alter < 0) { lebt = true; continue; }
        if (alter > 4500) continue;
        lebt = true;
        ctx.globalAlpha = alter > 3800 ? (4500 - alter) / 700 : 1;
        if (viele) {
          x = ox + (r.i % B.w) * S; y = oy + ((r.i / B.w) | 0) * S;
          lw = Math.max(2 * V.dpr, S * 0.14) * (0.75 + 0.25 * Math.sin(alter / 130));
          ctx.strokeStyle = '#e8263a'; ctx.lineWidth = lw; ctx.strokeRect(x + lw / 2, y + lw / 2, S - lw, S - lw);
          continue;
        }
        x = ox + ((r.i % B.w) + 0.5) * S; y = oy + (((r.i / B.w) | 0) + 0.5) * S;
        rad = Math.max(S * 0.85, 15 * V.dpr) * (1 + 0.18 * Math.sin(alter / 130));
        ctx.beginPath(); ctx.arc(x, y, rad, 0, 6.2832);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6 * V.dpr; ctx.stroke();
        ctx.strokeStyle = '#e8263a'; ctx.lineWidth = 3 * V.dpr; ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (!lebt) ringe = [];
      return lebt;
    }
    function zeichneBlitz(S, ox, oy, jetzt) {
      var alter = jetzt - blitz.t0;
      if (alter > 500) { blitz = null; return false; }
      var x = ox + (blitz.i % B.w) * S + Math.sin(alter / 25) * 2.5 * V.dpr, y = oy + ((blitz.i / B.w) | 0) * S, lw = Math.max(2, S * 0.12);
      ctx.strokeStyle = 'rgba(232,38,58,' + (1 - alter / 500).toFixed(2) + ')'; ctx.lineWidth = lw;
      ctx.strokeRect(x + lw / 2, y + lw / 2, S - lw, S - lw);
      return true;
    }
    function karteMalen() {
      if (!karteEl) return;
      var zeig = !!store.opt.karte && V.z > V.zMin * 2.2;
      karteEl.hidden = !zeig;
      if (!zeig) return;
      var L = 96, s = L / Math.max(B.w, B.h), cw = Math.max(10, Math.round(B.w * s)), ch = Math.max(10, Math.round(B.h * s)), d = V.dpr;
      if (karteEl.width !== Math.round(cw * d) || karteEl.height !== Math.round(ch * d)) { karteEl.width = Math.round(cw * d); karteEl.height = Math.round(ch * d); karteEl.style.width = cw + 'px'; karteEl.style.height = ch + 'px'; }
      if (ovDirty) { ovCx.putImageData(ovImg, 0, 0); ovDirty = false; }
      var k = karteEl.getContext('2d'), o = ursprung(), f = karteEl.width / B.w;
      k.imageSmoothingEnabled = B.w > karteEl.width; k.drawImage(ovCv, 0, 0, karteEl.width, karteEl.height);
      k.lineWidth = 2 * d; k.strokeStyle = '#e8263a';
      k.strokeRect((-o.ox / o.S) * f, (-o.oy / o.S) * f, (V.W / o.S) * f, (V.H / o.S) * f);
    }
    function karteTipp(e) {
      e.preventDefault(); e.stopPropagation();
      var r = karteEl.getBoundingClientRect();
      V.cx = clamp((e.clientX - r.left) / r.width, 0, 1) * B.w; V.cy = clamp((e.clientY - r.top) / r.height, 0, 1) * B.h; anim = null; anfordern();
    }

    /* ---------- Finger, Stift, Maus ----------
       Stift: klebt immer (die aufliegende Hand wird übergangen). Finger mit erkanntem Stift: schiebt und zoomt.
       Finger ohne Stift: ein Finger klebt, zwei Finger schieben/zoomen; „✋ Schieben“ = ein Finger schiebt, Antippen klebt.
       In der Übersicht (Felder zu klein zum Treffen): Antippen geht näher ran, Ziehen schiebt. */
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * V.dpr, y: (e.clientY - r.top) * V.dpr }; }
    function finger() { var a = [], id; for (id in zeiger) if (zeiger[id].typ === 'touch') a.push(id); return a; }
    function runter(e) {
      if (!B || dead) return;
      e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      tonWecken(); anim = null;
      var p = pos(e), typ = e.pointerType || 'mouse', zc, art;
      if (typ === 'pen' && !store.opt.stift && !store.opt.stiftAus) {
        store.opt.stift = true; save();
        toast('✏️ Stift erkannt! Ab jetzt klebt der Stift – mit dem Finger schiebst du das Bild.', 4200);
      }
      zeiger[e.pointerId] = { x: p.x, y: p.y, x0: p.x, y0: p.y, typ: typ, t0: performance.now() };
      if (typ === 'touch' && finger().length >= 2) {
        if (geste && geste.art === 'kleben' && zeiger[geste.id] && zeiger[geste.id].typ === 'pen') return;   // Hand liegt auf, während der Stift klebt
        strichEnde(); langAus(); geste = { art: 'zoom' }; return;
      }
      /* Der Stift hat Vorrang: lag der Handballen schon auf (und schob das Bild), übernimmt jetzt der Stift */
      if (geste && typ === 'pen' && geste.art !== 'kleben') { langAus(); geste = null; }
      if (geste) return;   // z. B. der Handballen, während der Stift klebt
      zc = skala() / V.dpr;
      if ((typ === 'touch' && (store.opt.stift || store.opt.schieben)) || (typ === 'mouse' && (e.button === 1 || e.button === 2 || store.opt.schieben))) art = 'schieben';
      else if (zc < (typ === 'touch' ? 9 : 5)) art = 'tipp';
      else art = 'kleben';
      geste = { art: art, id: String(e.pointerId), last: zelleBei(p), start: zelleBei(p), lang: false,
        tippKlebt: art === 'schieben' && store.opt.schieben && !(typ === 'touch' && store.opt.stift) && e.button !== 2 && e.button !== 1 };
      if (art === 'kleben') { strich = { n: 0 }; tippKleben(geste.last); }
      if (art !== 'schieben' || geste.tippKlebt) langStart(geste.id);
    }
    function bewegen(e) {
      var z = zeiger[e.pointerId]; if (!z) return;
      e.preventDefault();
      var p = pos(e), vx = z.x, vy = z.y;
      z.x = p.x; z.y = p.y;
      if (Math.abs(p.x - z.x0) + Math.abs(p.y - z.y0) > 10 * V.dpr) langAus();
      if (!geste) return;
      if (geste.art === 'zoom') {
        var f = finger(); if (f.length < 2) return;
        var a = zeiger[f[0]], b = zeiger[f[1]], ich = z === a || z === b;
        if (!ich) return;
        var a0x = z === a ? vx : a.x, a0y = z === a ? vy : a.y, b0x = z === b ? vx : b.x, b0y = z === b ? vy : b.y;
        var d0 = Math.sqrt((a0x - b0x) * (a0x - b0x) + (a0y - b0y) * (a0y - b0y)) || 1, d1 = Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)) || 1;
        zoomUm(d1 / d0, (a0x + b0x) / 2, (a0y + b0y) / 2, (a.x + b.x) / 2, (a.y + b.y) / 2);
        return;
      }
      if (geste.id !== String(e.pointerId)) return;
      if (geste.art === 'kleben') { strichBis(zelleBei(p)); return; }
      var S = skala(); V.cx -= (p.x - vx) / S; V.cy -= (p.y - vy) / S; anfordern();
    }
    function zoomUm(f, m0x, m0y, m1x, m1y) {
      var bx = V.cx + (m0x - V.W / 2) / V.z, by = V.cy + (m0y - V.H / 2) / V.z;
      V.z = clamp(V.z * f, V.zMin, V.zMax);
      V.cx = bx - (m1x - V.W / 2) / V.z; V.cy = by - (m1y - V.H / 2) / V.z;
      anfordern();
    }
    function hoch(e) {
      var z = zeiger[e.pointerId]; if (!z) return;
      delete zeiger[e.pointerId];
      langAus();
      if (!geste) return;
      if (geste.art === 'zoom') {
        var f = finger();
        if (f.length === 1) geste = { art: 'schieben', id: String(f[0]), tippKlebt: false };
        else if (!f.length) geste = null;
        return;
      }
      if (geste.id !== String(e.pointerId)) return;
      var weit = Math.abs(z.x - z.x0) + Math.abs(z.y - z.y0) > 9 * V.dpr, kurz = performance.now() - z.t0 < 700, ok = e.type === 'pointerup';
      if (geste.art === 'kleben') {
        var n = strich ? strich.n : 0; strichEnde();
        if (!n && ok && !weit && !geste.lang) falschGetippt(geste.start);
      } else if (geste.art === 'tipp') {
        if (ok && !weit && kurz) tippZoom(z.x0, z.y0);
      } else if (geste.tippKlebt && ok && !weit && kurz && !geste.lang && skala() / V.dpr >= 5) {
        strich = { n: 0 }; tippKleben(geste.start); var n2 = strich.n; strichEnde();
        if (!n2) falschGetippt(geste.start);
      }
      geste = null;
    }
    function rad(e) { e.preventDefault(); if (!B) return; var p = pos(e); anim = null; zoomUm(e.deltaY < 0 ? 1.15 : 1 / 1.15, p.x, p.y, p.x, p.y); }
    /* lange drücken = die Farbe dieses Feldes nehmen */
    function langStart(id) {
      langAus();
      langT = setTimeout(function () {
        langT = 0;
        if (!geste || geste.id !== id || (strich && strich.n)) return;
        var z = zeiger[id]; if (!z || !B) return;
        var c = zelleBei({ x: z.x, y: z.y }), x = Math.floor(c.fx), y = Math.floor(c.fy), i;
        if (x < 0 || y < 0 || x >= B.w || y >= B.h) return;
        i = y * B.w + x;
        if (B.done[i]) return;
        geste.lang = true;
        if (B.g[i] !== sel) { waehle(B.g[i]); toast('🎨 Farbe ' + B.g[i] + ' genommen', 1600); vib(25); }
      }, 550);
    }
    function langAus() { if (langT) { clearTimeout(langT); langT = 0; } }

    function passt(x, y) { if (x < 0 || y < 0 || x >= B.w || y >= B.h) return false; var i = y * B.w + x; return !B.done[i] && B.g[i] === sel; }
    /* Antippen: das Feld unter dem Finger – liegt es knapp daneben, das nächste passende Feld (großzügig für dicke Finger) */
    function tippKleben(c) {
      var x = Math.floor(c.fx), y = Math.floor(c.fy), best = -1, bd = 0.45 * 0.45, nx, ny, dx, dy, d;
      if (passt(x, y)) { setze(y * B.w + x); return; }
      for (ny = y - 1; ny <= y + 1; ny++) for (nx = x - 1; nx <= x + 1; nx++) {
        if (!passt(nx, ny)) continue;
        dx = Math.max(nx - c.fx, 0, c.fx - (nx + 1)); dy = Math.max(ny - c.fy, 0, c.fy - (ny + 1)); d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = ny * B.w + nx; }
      }
      if (best >= 0) setze(best);
    }
    function strichBis(c) {
      var l = geste.last, dx = c.fx - l.fx, dy = c.fy - l.fy, st = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 0.34)), j, x, y;
      for (j = 1; j <= st; j++) { x = Math.floor(l.fx + dx * j / st); y = Math.floor(l.fy + dy * j / st); if (passt(x, y)) setze(y * B.w + x); }
      geste.last = c;
    }
    function setze(i) { if (store.opt.flaeche) flaeche(i); else klebe(i); }
    function klebe(i) {
      var k = B.g[i];
      B.done[i] = 1; B.ord[B.cnt++] = i; B.rest[k]--;
      if (!--B.prest[plat(B, i)]) platteFertig++;
      if (strich) strich.n++;
      ovPixel(i); klick(); anfordern();
    }
    /* 🪣 ganze zusammenhängende Fläche derselben Nummer */
    function flaeche(i0) {
      var k = B.g[i0], q = [i0], w = B.w, i, x;
      function nb(j) { if (j >= 0 && j < B.n && !B.done[j] && B.g[j] === k) { klebe(j); q.push(j); } }
      klebe(i0);
      while (q.length) { i = q.pop(); x = i % w; nb(i - w); nb(i + w); if (x > 0) nb(i - 1); if (x < w - 1) nb(i + 1); }
    }
    function strichEnde() {
      if (!strich) return;
      var n = strich.n; strich = null;
      if (!n) return;
      zuege.push(n); if (zuege.length > 500) zuege.shift();
      nachKleben();
    }
    function nachKleben() {
      farbenAktualisieren(); titelAktualisieren(); merken();
      if (B.cnt >= B.n) { platteFertig = 0; bildFertig(); return; }
      if (sel && !B.rest[sel]) { platteFertig = 0; farbeFertig(sel); return; }
      if (platteFertig) { toast(platteFertig > 1 ? '✓ ' + platteFertig + ' Platten fertig!' : '✓ Platte fertig – prima!', 1800); glocke(false); platteFertig = 0; }
    }
    function farbeFertig(k) {
      var K = B.pal.length, j, c, n2 = 0;
      for (j = 1; j <= K; j++) { c = ((k - 1 + j) % K) + 1; if (B.rest[c]) { n2 = c; break; } }
      glocke(true); vib([20, 40, 20]);
      if (n2) { waehle(n2); toast('🎉 Farbe ' + k + ' ist fertig! Weiter mit Farbe ' + n2 + '.', 2800); }
    }
    function bildFertig() {
      B.alt = null; speichernJetzt(); vorschauMachen(); save();
      sel = 0; ovAlles(); farbenAktualisieren(); titelAktualisieren(); anfordern();
      fanfare(); vib([30, 60, 30, 60, 60]);
      setTimeout(function () { if (!dead && B && schirm === 'spiel') zeigeFertig(); }, 700);
      try { if (typeof opts.onNext === 'function') opts.onNext(); } catch (e) {}
    }
    function falschGetippt(c) {
      var x = Math.floor(c.fx), y = Math.floor(c.fy), i;
      if (x < 0 || y < 0 || x >= B.w || y >= B.h) return;
      i = y * B.w + x; if (B.done[i]) return;
      blitz = { i: i, t0: performance.now() }; anfordern(); vib(15);
      falschZahl++;
      if (falschZahl <= 3 || falschZahl % 8 === 0) toast('Hier gehört Farbe ' + B.g[i] + ' hin. Lange drücken = diese Farbe nehmen.', 2600);
    }
    function zurueck() {
      if (!zuege.length) { toast('Nichts mehr zum Zurücknehmen.', 1600); return; }
      var n = zuege.pop(), j, i, k = 0;
      for (j = 0; j < n && B.cnt > 0; j++) { i = B.ord[--B.cnt]; B.done[i] = 0; k = B.g[i]; B.rest[k]++; B.prest[plat(B, i)]++; }
      if (!sel || !B.rest[sel]) { sel = k; B.meta.sel = k; }
      ovAlles(); farbenAktualisieren(); titelAktualisieren(); anfordern(); merken();
      toast('↶ ' + n + ' Steinchen wieder abgenommen', 1600);
    }
    /* 🔍 Wo fehlt's? Rote Kreise um die fehlenden Felder der gewählten Farbe; ist keins zu sehen, fährt das Bild zum nächsten. */
    function ringeImBild() {
      var o = ursprung(), S = o.S, x0 = Math.max(0, Math.floor(-o.ox / S)), y0 = Math.max(0, Math.floor(-o.oy / S)),
        x1 = Math.min(B.w, Math.ceil((V.W - o.ox) / S)), y1 = Math.min(B.h, Math.ceil((V.H - o.oy) / S)), x, y, i, a = [], t = performance.now();
      for (y = y0; y < y1 && a.length < 80; y++) for (x = x0; x < x1 && a.length < 80; x++) { i = y * B.w + x; if (!B.done[i] && B.g[i] === sel) a.push(i); }
      ringe = a.map(function (j) { return { i: j, t0: t }; });
      anfordern();
      return a.length;
    }
    function suchen() {
      if (!B) return;
      if (B.cnt >= B.n) { toast('Alles fertig! 🎉'); return; }
      var K = B.pal.length, k, best = 0;
      if (!sel || !B.rest[sel]) { for (k = 1; k <= K; k++) if (B.rest[k] && (!best || B.rest[k] < B.rest[best])) best = k; waehle(best); }
      var r = B.rest[sel], text = '🔍 Farbe ' + sel + ': noch ' + fmt(r) + (r === 1 ? ' Feld' : ' Felder');
      var sicht = (skala() / V.dpr >= 6 || r <= 80) ? ringeImBild() : 0;
      if (sicht) { toast(text + (sicht > 12 ? ' – die rot umrandeten sind es.' : ' – siehst du die roten Kreise?'), 2600); return; }
      var i, x, y, d, bi = -1, bd = Infinity;
      for (i = 0; i < B.n; i++) if (!B.done[i] && B.g[i] === sel) { x = i % B.w + 0.5 - V.cx; y = ((i / B.w) | 0) + 0.5 - V.cy; d = x * x + y * y; if (d < bd) { bd = d; bi = i; } }
      if (bi < 0) return;
      fahre(bi % B.w + 0.5, ((bi / B.w) | 0) + 0.5, Math.max(V.z, arbeitsZoom()), ringeImBild);
      toast(text + ' – ich zeig’s dir.', 2200);
    }
    function ganzesBild() {
      if (V.z <= V.zMin * 1.05 && vorher) { var v = vorher; vorher = null; fahre(v.cx, v.cy, v.z); return; }
      vorher = V.z > V.zMin * 1.05 ? { cx: V.cx, cy: V.cy, z: V.z } : null;
      fahre(B.w / 2, B.h / 2, V.zMin);
    }
    /* Antippen in der Übersicht: näher ran – passt eine ganze Platte gut auf den Schirm, genau auf diese Platte */
    function tippZoom(px, py) {
      var c = zelleBei({ x: px, y: py });
      if (c.fx < 0 || c.fy < 0 || c.fx >= B.w || c.fy >= B.h) return;
      var pX = Math.floor(c.fx / PLATTE), pY = Math.floor(c.fy / PLATTE), pw = Math.min(PLATTE, B.w - pX * PLATTE), ph = Math.min(PLATTE, B.h - pY * PLATTE);
      var zp = Math.min(V.W / pw, V.H / ph) * 0.92, ziel = clamp(Math.max(zp, arbeitsZoom() * 0.8), V.zMin, V.zMax);
      vorher = null;
      if (zp >= ziel * 0.98) fahre(pX * PLATTE + pw / 2, pY * PLATTE + ph / 2, ziel); else fahre(c.fx, c.fy, ziel);
    }
    function vonVorn() {
      B.alt = B.ord.slice(0, B.cnt); B.cnt = 0; neuZaehlen(); zuege = [];
      sel = 1; B.meta.sel = 1; ovAlles(); farbenAktualisieren(); titelAktualisieren(); speichernJetzt(); schliesseOv(); anfordern();
      toast('↺ Neu angefangen. Aus Versehen? ☰ Mehr → „Alten Stand zurückholen“.', 4200);
    }
    function altHolen() {
      if (!B.alt) return;
      var a = B.alt, i, j; B.alt = null;
      for (i = 0; i < a.length; i++) { j = a[i]; if (j < B.n && !B.done[j]) { B.done[j] = 1; B.ord[B.cnt++] = j; } }
      neuZaehlen(); zuege = [];
      if (!B.rest[sel]) for (i = 1; i <= B.pal.length; i++) if (B.rest[i]) { sel = i; break; }
      ovAlles(); farbenAktualisieren(); titelAktualisieren(); speichernJetzt(); schliesseOv(); anfordern();
      toast('↶ Alles wieder da!', 2000);
    }

    /* ---------- Als Foto speichern (mit Holzrahmen) ---------- */
    function bildDatei() {
      toast('📥 Einen Moment …', 1500);
      setTimeout(function () {
        if (!B || dead) return;
        var S = clamp(Math.floor(2400 / Math.max(B.w, B.h)), 4, 24), rand = Math.round(Math.max(B.w, B.h) * S * 0.035) + 8, k, st, i;
        var c = mkCanvas(B.w * S + 2 * rand, B.h * S + 2 * rand), x = c.getContext('2d');
        x.fillStyle = '#7a4a26'; x.fillRect(0, 0, c.width, c.height);
        x.fillStyle = '#c48a52'; x.fillRect(rand - 4, rand - 4, B.w * S + 8, B.h * S + 8);
        var A = mkCanvas((B.pal.length + 1) * S, 3 * S), ax = A.getContext('2d');
        for (k = 1; k <= B.pal.length; k++) { malZelle(ax, k * S, 0, S, k, 0, false); malZelle(ax, k * S, 2 * S, S, k, 2, false); }
        for (i = 0; i < B.n; i++) { k = B.g[i]; st = B.done[i] ? 2 : 0; x.drawImage(A, k * S, st * S, S, S, rand + (i % B.w) * S, rand + ((i / B.w) | 0) * S, S, S); }
        var name = B.meta.name;
        c.toBlob(function (blob) { if (blob) teilen(blob, name); else toast('Das Speichern hat leider nicht geklappt.', 2600); }, 'image/png');
      }, 40);
    }
    function teilen(blob, name) {
      var datei = (String(name || '').replace(/[^\wäöüÄÖÜß \-]+/g, '').trim() || 'Pixelbild') + '.png';
      try {
        var f = new File([blob], datei, { type: 'image/png' });
        if (navigator.canShare && navigator.share && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: datei }).catch(function () {}); return; }
      } catch (e) {}
      var url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = datei; document.body.appendChild(a); a.click(); a.parentNode.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
      toast('📥 Gespeichert – du findest es bei deinen Downloads.', 3000);
    }

    /* =========================== Fenster (Karten) =========================== */
    function zeigeOv(art, html) {
      if (ovEl) { ovEl.parentNode && ovEl.parentNode.removeChild(ovEl); zeitrafferStop(); }
      ovArt = art; ovEl = el('div', 'pk-ov', '<div class="pk-card">' + html + '</div>');
      ovEl.addEventListener('click', function (e) {
        if (e.target === ovEl) { if (ovArt === 'hilfe' || ovArt === 'mehr') schliesseOv(); else if (ovArt === 'willkommen') aktion('willkommen'); return; }
        klick2(e);
      });
      root.appendChild(ovEl);
      return ovEl.firstChild;
    }
    function schliesseOv() { zeitrafferStop(); if (ovEl && ovEl.parentNode) ovEl.parentNode.removeChild(ovEl); ovEl = null; ovArt = ''; if (FZ) FZ.cv = null; }
    function klick2(e) {
      var b = e.target.closest('[data-a]');
      if (!b || !root.contains(b) || b.disabled) return;
      tonWecken();
      aktion(b.getAttribute('data-a'), b);
    }
    function aktion(a, b) {
      var i;
      switch (a) {
        case 'heim': if (!zumStart() && typeof opts.heim === 'function') { if (B) { vorschauMachen(); speichernJetzt(); } opts.heim(); } break;
        case 'hilfe': zeigeHilfe(); break;
        case 'zu': schliesseOv(); break;
        case 'willkommen': store.willkommen = true; save(); schliesseOv(); break;
        case 'foto': fotoWaehlen(); break;
        case 'motiv': motivWaehlen(ALLE[+b.getAttribute('data-i')]); break;
        case 'bild': oeffneBild(b.getAttribute('data-id')); break;
        case 'weg': weglegen(b.getAttribute('data-id')); break;
        case 'holen': zurueckholen(); break;
        case 'galerie': schliesseOv(); zeigeGalerie(); break;
        case 'mehr': zeigeMehr(); break;
        case 'plus': fahre(V.cx, V.cy, V.z * 1.7); break;
        case 'minus': fahre(V.cx, V.cy, V.z / 1.7); break;
        case 'zurueck': zurueck(); break;
        case 'suchen': suchen(); break;
        case 'ganz': ganzesBild(); break;
        case 'schieben':
          store.opt.schieben = !store.opt.schieben; schiebAnzeigen();
          toast(store.opt.schieben ? '✋ Jetzt schiebt ein Finger das Bild. Antippen klebt weiter. Nochmal drücken = aus.' : '👆 Ein Finger klebt wieder.', 3000);
          break;
        case 'look': store.opt.look = b.getAttribute('data-v'); save(); atlas = null; anfordern(); mehrNeu(); break;
        case 'opt': i = b.getAttribute('data-o'); store.opt[i] = !store.opt[i]; save(); atlas = null; anfordern(); if (i === 'ton' && store.opt.ton) { tonWecken(); klick(); } mehrNeu(); break;
        case 'stiftaus': store.opt.stift = false; store.opt.stiftAus = true; save(); mehrNeu(); toast('👆 Jetzt klebt auch der Finger wieder.', 2200); break;
        case 'stiftan': store.opt.stift = true; store.opt.stiftAus = false; save(); mehrNeu(); break;
        case 'speichern': bildDatei(); break;
        case 'vonvorn': vonVorn(); break;
        case 'altholen': altHolen(); break;
        case 'zeitraffer': if (ovEl) zeitraffer(ovEl.querySelector('canvas')); break;
        /* eigenes Foto */
        case 'fmt': FZ.fmt = +b.getAttribute('data-i'); FZ.crop = null; zeigeZuschnitt(); break;
        case 'fzoom': if (FZ && FZ.cv) fzZoom(+b.getAttribute('data-d') > 0 ? 1.25 : 0.8, FZ.cw / 2, FZ.ch / 2); break;
        case 'fweiter': fotoWeiter(); break;
        case 'zuschnitt': zeigeZuschnitt(); break;
        case 'gr': GQ.gr = +b.getAttribute('data-i'); groesseNeu(); break;
        case 'kz': GQ.k = +b.getAttribute('data-k'); groesseNeu(); break;
        case 'los': neuesBild(GQ); break;
      }
    }
    function mehrNeu() { if (ovArt !== 'mehr') return; var sc = ovEl.firstChild.scrollTop; zeigeMehr(); ovEl.firstChild.scrollTop = sc; }
    function schalter(o, t, s) {
      var an = !!store.opt[o];
      return '<button type="button" class="pk-schalter' + (an ? ' pk-an' : '') + '" data-a="opt" data-o="' + o + '"><span><b>' + t + '</b><br><small class="pk-leise">' + s + '</small></span><em>' + (an ? 'An' : 'Aus') + '</em></button>';
    }
    function zeigeMehr() {
      var o = store.opt, h = '<h2>☰ Mehr</h2>';
      h += '<h3>Aussehen der Steinchen</h3><div class="pk-chips">' +
        '<button type="button" class="pk-chip' + (o.look === 'stein' ? ' pk-cur' : '') + '" data-a="look" data-v="stein">💎 Steinchen<small>glitzernd geschliffen</small></button>' +
        '<button type="button" class="pk-chip' + (o.look === 'pixel' ? ' pk-cur' : '') + '" data-a="look" data-v="pixel">🟥 Pixel<small>eckig wie ein Mosaik</small></button></div>';
      h += '<h3>Bedienung</h3>';
      if (o.stift) h += '<p class="pk-leise">✏️ <b>Stift erkannt:</b> Der Stift klebt, mit dem Finger schiebst du das Bild.</p><button type="button" class="pk-schalter pk-an" data-a="stiftaus"><span><b>✏️ Stift-Bedienung</b><br><small class="pk-leise">Ausschalten, wenn auch der Finger kleben soll.</small></span><em>An</em></button>';
      else if (o.stiftAus) h += '<button type="button" class="pk-schalter" data-a="stiftan"><span><b>✏️ Stift-Bedienung</b><br><small class="pk-leise">Der Stift klebt, der Finger schiebt das Bild.</small></span><em>Aus</em></button>';
      else h += '<p class="pk-leise">👆 Ein Finger klebt, zwei Finger schieben und zoomen. Mit einem Eingabestift geht es noch leichter – den erkennt das Spiel von selbst.</p>';
      h += schalter('flaeche', '🪣 Ganze Fläche auf einmal', 'Ein Tipp beklebt alle zusammenhängenden Felder mit derselben Nummer.');
      h += schalter('gross', '🔢 Große Zahlen', 'Die Nummern auf den Feldern werden größer.');
      h += schalter('karte', '🗺️ Kleine Übersichtskarte', 'Zeigt oben links, wo du gerade im Bild bist. Antippen springt dorthin.');
      h += schalter('ton', '🔊 Klick-Geräusch', 'Ein leises Klicken bei jedem Steinchen.');
      if (B) {
        h += '<h3>Dieses Bild</h3>';
        h += '<button type="button" class="pk-schalter" data-a="speichern"><span>📥 Als Foto speichern' + (B.cnt < B.n ? ' (so, wie es gerade ist)' : '') + '</span></button>';
        if (B.alt && !B.cnt) h += '<button type="button" class="pk-schalter" data-a="altholen"><span>↶ Alten Stand zurückholen (' + fmt(B.alt.length) + ' Steinchen)</span></button>';
        else if (B.cnt) h += '<button type="button" class="pk-schalter" data-a="vonvorn"><span>↺ Von vorn beginnen<br><small class="pk-leise">Keine Sorge: Der alte Stand lässt sich zurückholen.</small></span></button>';
      }
      h += '<button type="button" class="pk-schalter" data-a="hilfe"><span>❓ So geht’s</span></button>';
      if (startDa()) h += '<button type="button" class="pk-schalter" data-a="heim"><span>🏠 Startbildschirm</span></button>'; else if (typeof opts.heim === 'function') h += '<button type="button" class="pk-schalter" data-a="heim"><span>🏠 Alle Spiele</span></button>';
      h += '<button type="button" class="pk-gross" data-a="zu">✓ Fertig</button>';
      zeigeOv('mehr', h);
    }
    function zeigeHilfe() {
      zeigeOv('hilfe', '<h2>❓ So geht’s</h2><ol>' +
        '<li><b>Bild aussuchen:</b> eins von den Bildern – oder „📷 Bild aus eigenem Foto“.</li>' +
        '<li><b>Näher ran:</b> Tippe ins Bild (oder zwei Finger auseinander, oder ➕). Dann siehst du die Nummern.</li>' +
        '<li><b>Farbe nehmen:</b> Unten liegen die Steinchen – jede Farbe hat eine Nummer. Tippe eine an.</li>' +
        '<li><b>Kleben:</b> Tippe auf Felder mit derselben Nummer – oder fahr einfach drüber. Falsche Felder nehmen nichts an.</li>' +
        '<li><b>Verschieben:</b> mit zwei Fingern – oder unten „✋ Schieben“ einschalten.</li></ol>' +
        '<h3>Hilfen</h3>' +
        '<p>🔍 <b>Wo fehlt’s?</b> zeigt dir mit roten Kreisen, wo die gewählte Farbe noch fehlt. (Geht auch: die gewählte Farbe unten nochmal antippen.)</p>' +
        '<p>↶ <b>Zurück</b> nimmt den letzten Strich wieder ab.</p>' +
        '<p>🗺️ <b>Ganzes Bild</b> zeigt alles auf einmal – nochmal tippen, und du bist wieder da, wo du warst.</p>' +
        '<p>🎨 <b>Lange auf ein Feld drücken</b> nimmt gleich seine Farbe.</p>' +
        '<p>🧩 Das Bild ist in <b>Platten</b> geteilt – in der Übersicht steht auf angefangenen Platten, wie viele noch fehlen.</p>' +
        '<h3>✏️ Mit Stift</h3><p>Am leichtesten geht es mit einem <b>Eingabestift</b> („Touch-Stift“). Erkennt das Spiel deinen Stift, klebt der Stift – und mit dem Finger schiebst du das Bild.</p>' +
        '<p>💾 Alles wird von selbst gespeichert. Du kannst jederzeit aufhören und später weitermachen.</p>' +
        '<button type="button" class="pk-gross" data-a="zu">👍 Alles klar</button>');
    }
    function zeigeWillkommen() {
      zeigeOv('willkommen', '<h2>👋 Willkommen beim Pixel-Kleben!</h2><ol>' +
        '<li>🔍 <b>Tippe ins Bild</b> – dann gehst du näher ran und siehst die Nummern.</li>' +
        '<li>🎨 <b>Unten eine Farbe antippen.</b></li>' +
        '<li>👆 <b>Felder mit derselben Nummer bekleben:</b> antippen oder einfach drüberfahren.</li>' +
        '<li>✌️ <b>Verschieben</b> mit zwei Fingern – oder unten „✋ Schieben“.</li></ol>' +
        '<p class="pk-tipp">✏️ <b>Tipp:</b> Am besten klebst du mit einem <b>Eingabestift</b> – damit triffst du die kleinen Felder viel leichter als mit dem Finger. Erkennt das Spiel deinen Stift, klebt der Stift und der Finger schiebt das Bild.</p>' +
        '<button type="button" class="pk-gross" data-a="willkommen">👍 Los geht’s</button>');
    }
    function zeigeFertig() {
      var c = zeigeOv('fertig', '<h2>🎉 Geschafft!</h2><p>Dein Bild <b>„' + esc(B.meta.name) + '“</b> ist fertig – alle ' + fmt(B.n) + ' Steinchen kleben.' +
        (B.meta.kunst ? ' Das Original hat ' + esc(B.meta.kunst.replace(/, [^,]*$/, '')) + ' gemalt.' : '') + '</p>' +
        '<div class="pk-vorbox"><canvas class="pk-vor pk-rahmen"></canvas></div>' +
        '<div class="pk-reihe"><button type="button" class="pk-kb" data-a="zeitraffer">▶ Nochmal im Zeitraffer</button><button type="button" class="pk-kb" data-a="speichern">📥 Als Foto speichern</button></div>' +
        '<button type="button" class="pk-gross" data-a="galerie">🖼️ Zu meinen Bildern</button>' +
        '<div class="pk-reihe"><button type="button" class="pk-kb" data-a="zu">✕ Bild noch anschauen</button></div>');
      zeitraffer(c.querySelector('canvas'));
    }
    /* Zeitraffer: das Bild entsteht in ein paar Sekunden noch einmal, Steinchen für Steinchen in der echten Reihenfolge */
    function zeitraffer(vc) {
      zeitrafferStop();
      if (!vc || !B) return;
      var w = B.w, h = B.h, s = Math.max(1, Math.floor(440 / Math.max(w, h))), kl = mkCanvas(w, h), kx = kl.getContext('2d'), im = kx.createImageData(w, h), d = im.data, i, c, n = B.cnt, p = 0, vx, t0 = 0, dur = 5000;
      vc.width = w * s; vc.height = h * s; vx = vc.getContext('2d', { willReadFrequently: true });
      for (i = 0; i < B.n; i++) { c = mix(B.rgb[B.g[i] - 1], WEISS, 0.72); d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; }
      function schritt(jetzt) {
        zr = 0;
        if (dead || !B || !vc.isConnected) return;
        if (!t0) t0 = jetzt;
        var ziel = Math.min(n, Math.ceil(n * Math.min(1, (jetzt - t0) / dur)));   // nach der Uhr – auch auf langsamen Geräten in 5 Sekunden fertig
        for (; p < ziel; p++) { i = B.ord[p]; c = B.rgb[B.g[i] - 1]; d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; }
        kx.putImageData(im, 0, 0); vx.imageSmoothingEnabled = false; vx.drawImage(kl, 0, 0, vc.width, vc.height);
        if (p < n) zr = requestAnimationFrame(schritt);
      }
      zr = requestAnimationFrame(schritt);
    }
    function zeitrafferStop() { if (zr) { cancelAnimationFrame(zr); zr = 0; } }

    /* =========================== Neues Bild: Motiv oder eigenes Foto =========================== */
    function motivWaehlen(m) {
      if (!m) return;
      if (m.src) {   // Gemälde: erst das Bild öffnen; mehr Farben vorgewählt, weil Gemälde viele Farbtöne haben
        var img = new Image();
        zeigeOv('warte', '<div class="pk-warte">⏳ Einen Moment …</div>');
        img.onload = function () {
          if (dead) return;
          var c2 = mkCanvas(img.naturalWidth, img.naturalHeight); c2.getContext('2d').drawImage(img, 0, 0);
          zeigeGroesse({ quelle: 'motiv:' + m.key, foto: true, src: c2, crop: { sx: 0, sy: 0, sw: c2.width, sh: c2.height }, r: c2.width / c2.height, name: m.name, gr: 1, k: 30, kunst: m.kunst });
        };
        img.onerror = function () { if (!dead) { schliesseOv(); toast('Das Bild geht gerade nicht auf 😕', 2600); } };
        img.src = m.src;
        return;
      }
      var W = 1000, H = Math.round(W * m.h / m.w), c = mkCanvas(W, H), x = c.getContext('2d');
      x.scale(W / m.w, H / m.h); m.mal(x);
      zeigeGroesse({ quelle: 'motiv:' + m.key, foto: false, src: c, crop: { sx: 0, sy: 0, sw: W, sh: H }, r: m.w / m.h, name: m.name, gr: 1, k: 0 });
    }
    function fotoName(n) {
      n = String(n || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_]+/g, ' ').replace(/[<>&"]/g, '').trim();
      /* Kamera-Namen wie „IMG_20261209_1432“ sagen nichts – dann „Mein Foto 3“ */
      if (!/[a-zäöüß]{3}/i.test(n.replace(/^(img|dsc|dscn|pxl|mvimg|vid|wp|photo|screenshot|bildschirmfoto)\b/i, ''))) n = '';
      if (n.length > 28) n = n.slice(0, 26) + '…';
      var z = 1; store.liste.forEach(function (m) { if (/^Mein Foto \d+$/.test(m.name)) z = Math.max(z, +m.name.slice(10) + 1); });
      return n || 'Mein Foto ' + z;
    }
    function fotoWaehlen() {
      if (typeof opts.fotoWaehlen === 'function') {   // Auswahl der einbettenden App – der Spieler tippt selbst ein Foto an
        var r;   // gibt sie „false“ zurück, hat sie gerade keine eigene Auswahl → dann die normale Dateiauswahl
        try { r = opts.fotoWaehlen(function (src, name) { if (!dead && src) fotoLaden(src, name); }); }
        catch (e) { toast('Die Bilder gehen gerade nicht auf. Versuch es gleich nochmal.', 3000); return; }
        if (r !== false) return;
      }
      if (!fotoIn) {
        fotoIn = el('input', 'pk-fin'); fotoIn.type = 'file'; fotoIn.accept = 'image/*';
        fotoIn.setAttribute('aria-hidden', 'true'); fotoIn.tabIndex = -1;
        fotoIn.addEventListener('change', function () { var f = fotoIn.files && fotoIn.files[0]; if (f) fotoLaden(f, f.name); });
      }
      if (!fotoIn.isConnected) root.appendChild(fotoIn);
      fotoIn.value = ''; fotoIn.click();
    }
    /* Foto öffnen und gleich verkleinert abmalen (höchstens 2000 Punkte) – schont alte Tablets; das Original bleibt, wie es ist */
    function fotoLaden(src, name) {
      var img = new Image(), url = typeof src === 'string' ? src : null, eigen = false;
      if (!url) { try { url = URL.createObjectURL(src); eigen = true; } catch (e) { toast('Dieses Foto kann ich leider nicht öffnen.', 3000); return; } }
      toast('📷 Foto wird geöffnet …', 1500);
      function frei() { if (eigen) { try { URL.revokeObjectURL(url); } catch (e) {} } }
      img.onload = function () {
        var iw = img.naturalWidth, ih = img.naturalHeight, f, c, cx;
        if (dead) { frei(); return; }
        if (!iw || !ih) { frei(); toast('Dieses Foto kann ich leider nicht öffnen. Probier ein anderes.', 3000); return; }
        f = Math.min(1, 2000 / Math.max(iw, ih)); c = mkCanvas(Math.max(1, Math.round(iw * f)), Math.max(1, Math.round(ih * f)));
        try { cx = c.getContext('2d'); try { cx.imageSmoothingQuality = 'high'; } catch (e2) {} cx.drawImage(img, 0, 0, c.width, c.height); cx.getImageData(0, 0, 1, 1); }
        catch (e) { frei(); toast('Dieses Foto kann ich leider nicht öffnen. Probier ein anderes.', 3000); return; }
        frei();
        FZ = { src: c, name: fotoName(name), fmt: iw > ih * 1.1 ? 1 : (ih > iw * 1.1 ? 0 : 2), crop: null };
        zeigeZuschnitt();
      };
      img.onerror = function () { frei(); if (!dead) toast('Dieses Foto kann ich leider nicht öffnen. Probier ein anderes.', 3000); };
      img.src = url;
    }
    /* Schritt 1: Ausschnitt – Format wählen, Foto mit dem Finger schieben, mit zwei Fingern / ➖ ➕ / Mausrad zoomen */
    function zeigeZuschnitt() {
      if (!FZ) return;
      var f = FORMATE[FZ.fmt], h = '<h2>✂️ Ausschnitt wählen</h2><p class="pk-leise">Schieb das Foto mit dem Finger, bis das Wichtige im Rahmen ist. Mit zwei Fingern – oder mit ➖ ➕ – weiter weg oder näher ran.</p><div class="pk-chips" style="grid-template-columns:repeat(3,1fr);margin-bottom:10px">';
      FORMATE.forEach(function (q, i) { h += '<button type="button" class="pk-chip' + (i === FZ.fmt ? ' pk-cur' : '') + '" data-a="fmt" data-i="' + i + '">' + q.n + '</button>'; });
      h += '</div><canvas class="pk-zuschnitt"></canvas>' +
        '<div class="pk-reihe"><button type="button" class="pk-kb" data-a="fzoom" data-d="-1">➖ Weiter weg</button><button type="button" class="pk-kb" data-a="fzoom" data-d="1">➕ Näher ran</button></div>' +
        '<button type="button" class="pk-gross" data-a="fweiter">Weiter ›</button>' +
        '<div class="pk-reihe"><button type="button" class="pk-kb" data-a="foto">🖼️ Anderes Foto</button><button type="button" class="pk-kb" data-a="zu">✕ Abbrechen</button></div>';
      var card = zeigeOv('zuschnitt', h), cz = card.querySelector('canvas'), d = Math.min(2, window.devicePixelRatio || 1);
      var breite = Math.max(200, Math.min(card.clientWidth - 32, 520)), hoehe = Math.max(180, root.clientHeight * 0.46);
      var cssW = Math.round(Math.min(breite, hoehe * f.r)), cssH = Math.round(cssW / f.r);
      cz.style.width = cssW + 'px'; cz.style.height = cssH + 'px';
      FZ.cv = cz; FZ.cw = Math.round(cssW * d); FZ.ch = Math.round(cssH * d); cz.width = FZ.cw; cz.height = FZ.ch;
      var iw = FZ.src.width, ih = FZ.src.height;
      FZ.zmin = Math.max(FZ.cw / iw, FZ.ch / ih); FZ.pt = {};
      if (FZ.crop && FZ.crop.fmt === FZ.fmt) { FZ.z = FZ.cw / FZ.crop.sw; FZ.x = -FZ.crop.sx * FZ.z; FZ.y = -FZ.crop.sy * FZ.z; }
      else { FZ.z = FZ.zmin; FZ.x = (FZ.cw - iw * FZ.z) / 2; FZ.y = (FZ.ch - ih * FZ.z) / 2; }
      cz.addEventListener('pointerdown', fzDown); cz.addEventListener('pointermove', fzMove);
      cz.addEventListener('pointerup', fzUp); cz.addEventListener('pointercancel', fzUp); cz.addEventListener('wheel', fzWheel, { passive: false });
      fzMal();
    }
    function fzMal() {
      if (!FZ || !FZ.cv) return;
      var c = FZ.cv.getContext('2d'), iw, ih, x, y, n;
      FZ.z = clamp(FZ.z, FZ.zmin, FZ.zmin * 8); iw = FZ.src.width * FZ.z; ih = FZ.src.height * FZ.z;
      FZ.x = clamp(FZ.x, FZ.cw - iw, 0); FZ.y = clamp(FZ.y, FZ.ch - ih, 0);
      c.fillStyle = '#2b1d12'; c.fillRect(0, 0, FZ.cw, FZ.ch);
      try { c.imageSmoothingQuality = 'high'; } catch (e) {}
      c.drawImage(FZ.src, FZ.x, FZ.y, iw, ih);
      c.fillStyle = 'rgba(255,255,255,.35)';
      for (n = 1; n < 3; n++) { x = Math.round(FZ.cw * n / 3); y = Math.round(FZ.ch * n / 3); c.fillRect(x, 0, 1, FZ.ch); c.fillRect(0, y, FZ.cw, 1); }
    }
    function fzZoom(f, px, py) {
      if (!FZ || !FZ.cv) return;
      var nz = clamp(FZ.z * f, FZ.zmin, FZ.zmin * 8);
      FZ.x = px - (px - FZ.x) * nz / FZ.z; FZ.y = py - (py - FZ.y) * nz / FZ.z; FZ.z = nz; fzMal();
    }
    function fzPos(e) { var r = FZ.cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * FZ.cw / (r.width || 1), y: (e.clientY - r.top) * FZ.ch / (r.height || 1) }; }
    function fzDown(e) { if (!FZ || !FZ.cv) return; FZ.pt[e.pointerId] = fzPos(e); try { FZ.cv.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); }
    function fzMove(e) {
      if (!FZ || !FZ.pt || !FZ.pt[e.pointerId]) return;
      var p = FZ.pt[e.pointerId], q = fzPos(e), ids = Object.keys(FZ.pt), A, B2, a0, b0, a1, b1, d0, d1;
      e.preventDefault();
      if (ids.length >= 2) {
        A = ids[0]; B2 = ids[1]; a0 = FZ.pt[A]; b0 = FZ.pt[B2];
        FZ.pt[e.pointerId] = q; a1 = FZ.pt[A]; b1 = FZ.pt[B2];
        d0 = Math.sqrt((a0.x - b0.x) * (a0.x - b0.x) + (a0.y - b0.y) * (a0.y - b0.y)) || 1;
        d1 = Math.sqrt((a1.x - b1.x) * (a1.x - b1.x) + (a1.y - b1.y) * (a1.y - b1.y)) || 1;
        FZ.x += (a1.x + b1.x - a0.x - b0.x) / 2; FZ.y += (a1.y + b1.y - a0.y - b0.y) / 2;
        fzZoom(d1 / d0, (a1.x + b1.x) / 2, (a1.y + b1.y) / 2);
      } else { FZ.x += q.x - p.x; FZ.y += q.y - p.y; FZ.pt[e.pointerId] = q; fzMal(); }
    }
    function fzUp(e) { if (FZ && FZ.pt) delete FZ.pt[e.pointerId]; }
    function fzWheel(e) { if (!FZ || !FZ.cv) return; e.preventDefault(); var p = fzPos(e); fzZoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, p.x, p.y); }
    function fotoWeiter() {
      if (!FZ || !FZ.cv) return;
      FZ.crop = { fmt: FZ.fmt, sx: -FZ.x / FZ.z, sy: -FZ.y / FZ.z, sw: FZ.cw / FZ.z, sh: FZ.ch / FZ.z };
      zeigeGroesse({ quelle: 'foto', foto: true, src: FZ.src, crop: FZ.crop, r: FORMATE[FZ.fmt].r, name: FZ.name, gr: store.foto.gr, k: store.foto.k });
    }
    /* Schritt 2: Größe und Farben, mit Vorschau „So wird dein Bild“ */
    function zeigeGroesse(Q) {
      GQ = Q;
      var kk = Q.k || GROESSEN[Q.gr].k, h = '<h2>🧩 So wird dein Bild</h2><div class="pk-vorbox"><canvas class="pk-vor" width="4" height="3"></canvas><div class="pk-warte" hidden>⏳ Ich rechne …</div></div>' +
        (Q.kunst ? '<p class="pk-kunst">🖼️ „' + esc(Q.name) + '“ von ' + esc(Q.kunst) + '</p>' : '') +
        '<p class="pk-leise pk-info" style="text-align:center;margin-top:8px">&nbsp;</p><h3>Wie groß?</h3><div class="pk-chips">';
      GROESSEN.forEach(function (g, i) { var m = masse(g.l, Q.r); h += '<button type="button" class="pk-chip' + (i === Q.gr ? ' pk-cur' : '') + '" data-a="gr" data-i="' + i + '">' + g.n + '<small>' + m.w + ' × ' + m.h + ' Felder<br>' + dauer(m.w * m.h) + '</small></button>'; });
      h += '</div><h3>Wie viele Farben?</h3><div class="pk-chips">';
      FARBZAHLEN.forEach(function (f) { h += '<button type="button" class="pk-chip' + (f.k === kk ? ' pk-cur' : '') + '" data-a="kz" data-k="' + f.k + '">' + f.k + '<small>' + f.t + '</small></button>'; });
      h += '</div><p class="pk-leise">Größer = mehr Steinchen, das Bild dauert länger. Mehr Farben = mehr Einzelheiten.</p>' +
        '<button type="button" class="pk-gross" data-a="los" disabled>▶ Los geht’s</button><div class="pk-reihe">' +
        (Q.foto && FZ ? '<button type="button" class="pk-kb" data-a="zuschnitt">‹ Ausschnitt ändern</button>' : '') + '<button type="button" class="pk-kb" data-a="zu">✕ Abbrechen</button></div>';
      zeigeOv('groesse', h);
      groesseRechnen();
    }
    function groesseNeu() { var sc = ovEl ? ovEl.firstChild.scrollTop : 0; zeigeGroesse(GQ); if (ovEl) ovEl.firstChild.scrollTop = sc; }
    function groesseRechnen() {
      var Q = GQ, card = ovEl && ovEl.firstChild; if (!card || !Q) return;
      var m = masse(GROESSEN[Q.gr].l, Q.r), K = Q.k || GROESSEN[Q.gr].k, key = m.w + 'x' + m.h + '|' + K;
      var warte = card.querySelector('.pk-warte'), los = card.querySelector('[data-a="los"]'), token;
      if (Q.erg && Q.key === key) { los.disabled = false; malVorschau(); return; }
      warte.hidden = false; los.disabled = true;
      token = Q.token = (Q.token || 0) + 1;
      setTimeout(function () {
        if (dead || GQ !== Q || Q.token !== token || !ovEl) return;
        try { Q.erg = umrechnen(Q.src, Q.crop, m.w, m.h, K, Q.foto); Q.key = key; }
        catch (e) { Q.erg = null; toast('Das hat leider nicht geklappt – probier ein anderes Bild.', 3000); }
        warte.hidden = true; los.disabled = !Q.erg; malVorschau();
      }, 50);
    }
    function malVorschau() {
      var Q = GQ, card = ovEl && ovEl.firstChild, r = Q && Q.erg; if (!card || !r) return;
      var vc = card.querySelector('canvas.pk-vor'), s = Math.max(1, Math.floor(480 / Math.max(r.w, r.h))), k = mkCanvas(r.w, r.h), kx = k.getContext('2d'), im = kx.createImageData(r.w, r.h), d = im.data, rgb = r.pal.map(hexRgb), i, c;
      for (i = 0; i < r.w * r.h; i++) { c = rgb[r.g[i] - 1]; d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; }
      kx.putImageData(im, 0, 0);
      vc.width = r.w * s; vc.height = r.h * s; var vx = vc.getContext('2d', { willReadFrequently: true }); vx.imageSmoothingEnabled = false; vx.drawImage(k, 0, 0, vc.width, vc.height);
      var info = card.querySelector('.pk-info');
      if (info) info.textContent = r.pal.length + ' Farben · ' + fmt(r.w * r.h) + ' Steinchen · ' + dauer(r.w * r.h);
    }
    function neuesBild(Q) {
      var r = Q && Q.erg; if (!r) return;
      var n = r.w * r.h, id = 'b' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
      var meta = { id: id, name: Q.name, quelle: Q.quelle, w: r.w, h: r.h, k: r.pal.length, n: n, cnt: 0, fertig: false, zuletzt: Date.now(), gr: GROESSEN[Q.gr].n };
      if (Q.kunst) meta.kunst = Q.kunst;
      var rec = { id: id, w: r.w, h: r.h, pal: r.pal.slice(), g: r.g, ord: new Uint16Array(n), cnt: 0, alt: null };
      store.liste.unshift(meta);
      if (Q.foto) store.foto = { gr: Q.gr, k: Q.k || 0 };
      save(); dbPut(rec);
      GQ = null; FZ = null;
      aufbauen(rec, meta); zeigeSpiel(); vorschauMachen(); save();
    }

    /* =========================== Startbildschirm (12.12.2026): gemeinsamer Baukasten im Mosaik-Look =========================== */
    var startBild = null;
    var HERZ_SVG = '<svg viewBox="0 0 150 140" aria-hidden="true"><circle cx="14" cy="96" r="6" fill="#4cc9f0" stroke="#1a2a3a" stroke-width="1.4"/><circle cx="12" cy="94" r="1.8" fill="#fff" opacity=".75"/><circle cx="136" cy="92" r="6" fill="#ffd166" stroke="#1a2a3a" stroke-width="1.4"/><circle cx="134" cy="90" r="1.8" fill="#fff" opacity=".75"/><circle cx="128" cy="108" r="6" fill="#06d6a0" stroke="#1a2a3a" stroke-width="1.4"/><circle cx="126" cy="106" r="1.8" fill="#fff" opacity=".75"/><circle cx="22" cy="112" r="6" fill="#b388ff" stroke="#1a2a3a" stroke-width="1.4"/><circle cx="20" cy="110" r="1.8" fill="#fff" opacity=".75"/><circle cx="51" cy="20" r="7.6" fill="#ff7aa8" stroke="#5a0a22" stroke-width="1.6"/><circle cx="48" cy="17" r="2.3" fill="#fff" opacity=".75"/><circle cx="67" cy="20" r="7.6" fill="#ff7aa8" stroke="#5a0a22" stroke-width="1.6"/><circle cx="64" cy="17" r="2.3" fill="#fff" opacity=".75"/><circle cx="99" cy="20" r="7.6" fill="#ff7aa8" stroke="#5a0a22" stroke-width="1.6"/><circle cx="96" cy="17" r="2.3" fill="#fff" opacity=".75"/><circle cx="115" cy="20" r="7.6" fill="#ff7aa8" stroke="#5a0a22" stroke-width="1.6"/><circle cx="112" cy="17" r="2.3" fill="#fff" opacity=".75"/><circle cx="35" cy="36" r="7.6" fill="#ff5d8f" stroke="#5a0a22" stroke-width="1.6"/><circle cx="32" cy="33" r="2.3" fill="#fff" opacity=".75"/><circle cx="51" cy="36" r="7.6" fill="#ff5d8f" stroke="#5a0a22" stroke-width="1.6"/><circle cx="48" cy="33" r="2.3" fill="#fff" opacity=".75"/><circle cx="67" cy="36" r="7.6" fill="#ff5d8f" stroke="#5a0a22" stroke-width="1.6"/><circle cx="64" cy="33" r="2.3" fill="#fff" opacity=".75"/><circle cx="83" cy="36" r="7.6" fill="#ff5d8f" stroke="#5a0a22" stroke-width="1.6"/><circle cx="80" cy="33" r="2.3" fill="#fff" opacity=".75"/><circle cx="99" cy="36" r="7.6" fill="#ff5d8f" stroke="#5a0a22" stroke-width="1.6"/><circle cx="96" cy="33" r="2.3" fill="#fff" opacity=".75"/><circle cx="115" cy="36" r="7.6" fill="#ff5d8f" stroke="#5a0a22" stroke-width="1.6"/><circle cx="112" cy="33" r="2.3" fill="#fff" opacity=".75"/><circle cx="131" cy="36" r="7.6" fill="#ff5d8f" stroke="#5a0a22" stroke-width="1.6"/><circle cx="128" cy="33" r="2.3" fill="#fff" opacity=".75"/><circle cx="35" cy="52" r="7.6" fill="#f2416f" stroke="#5a0a22" stroke-width="1.6"/><circle cx="32" cy="49" r="2.3" fill="#fff" opacity=".75"/><circle cx="51" cy="52" r="7.6" fill="#f2416f" stroke="#5a0a22" stroke-width="1.6"/><circle cx="48" cy="49" r="2.3" fill="#fff" opacity=".75"/><circle cx="67" cy="52" r="7.6" fill="#f2416f" stroke="#5a0a22" stroke-width="1.6"/><circle cx="64" cy="49" r="2.3" fill="#fff" opacity=".75"/><circle cx="83" cy="52" r="7.6" fill="#f2416f" stroke="#5a0a22" stroke-width="1.6"/><circle cx="80" cy="49" r="2.3" fill="#fff" opacity=".75"/><circle cx="99" cy="52" r="7.6" fill="#f2416f" stroke="#5a0a22" stroke-width="1.6"/><circle cx="96" cy="49" r="2.3" fill="#fff" opacity=".75"/><circle cx="115" cy="52" r="7.6" fill="#f2416f" stroke="#5a0a22" stroke-width="1.6"/><circle cx="112" cy="49" r="2.3" fill="#fff" opacity=".75"/><circle cx="131" cy="52" r="7.6" fill="#f2416f" stroke="#5a0a22" stroke-width="1.6"/><circle cx="128" cy="49" r="2.3" fill="#fff" opacity=".75"/><circle cx="51" cy="68" r="7.6" fill="#e02a5a" stroke="#5a0a22" stroke-width="1.6"/><circle cx="48" cy="65" r="2.3" fill="#fff" opacity=".75"/><circle cx="67" cy="68" r="7.6" fill="#e02a5a" stroke="#5a0a22" stroke-width="1.6"/><circle cx="64" cy="65" r="2.3" fill="#fff" opacity=".75"/><circle cx="83" cy="68" r="7.6" fill="#e02a5a" stroke="#5a0a22" stroke-width="1.6"/><circle cx="80" cy="65" r="2.3" fill="#fff" opacity=".75"/><circle cx="99" cy="68" r="7.6" fill="#e02a5a" stroke="#5a0a22" stroke-width="1.6"/><circle cx="96" cy="65" r="2.3" fill="#fff" opacity=".75"/><circle cx="115" cy="68" r="7.6" fill="#e02a5a" stroke="#5a0a22" stroke-width="1.6"/><circle cx="112" cy="65" r="2.3" fill="#fff" opacity=".75"/><circle cx="67" cy="84" r="7.6" fill="#c91c4a" stroke="#5a0a22" stroke-width="1.6"/><circle cx="64" cy="81" r="2.3" fill="#fff" opacity=".75"/><circle cx="83" cy="84" r="7.6" fill="#c91c4a" stroke="#5a0a22" stroke-width="1.6"/><circle cx="80" cy="81" r="2.3" fill="#fff" opacity=".75"/><circle cx="99" cy="84" r="7.6" fill="#c91c4a" stroke="#5a0a22" stroke-width="1.6"/><circle cx="96" cy="81" r="2.3" fill="#fff" opacity=".75"/><circle cx="83" cy="100" r="7.6" fill="#b0123c" stroke="#5a0a22" stroke-width="1.6"/><circle cx="80" cy="97" r="2.3" fill="#fff" opacity=".75"/><circle cx="59" cy="52" r="5.6" fill="#fff" stroke="#3a0616" stroke-width="1.8"/><circle cx="60" cy="53" r="2.8" fill="#3a0616"/><circle cx="91" cy="52" r="5.6" fill="#fff" stroke="#3a0616" stroke-width="1.8"/><circle cx="92" cy="53" r="2.8" fill="#3a0616"/><path d="M66 66q9 9 18 0" fill="none" stroke="#3a0616" stroke-width="3" stroke-linecap="round"/><g transform="translate(30 120)"><rect x="0" y="0" width="74" height="11" rx="5.5" fill="#7c5cff" stroke="#2a1a6a" stroke-width="2"/><rect x="10" y="2" width="30" height="3" rx="1.5" fill="#fff" opacity=".45"/><path d="M74 1.5l14 4-14 4z" fill="#c9c2e8" stroke="#2a1a6a" stroke-width="1.8" stroke-linejoin="round"/><circle cx="90" cy="5.5" r="4.4" fill="#ffd166" stroke="#1a2a3a" stroke-width="1.4"/></g></svg>';
    function galerieZu(text) {   /* nach dem Schließen zu einem Abschnitt der Bilder-Übersicht rollen */
      var z = [].filter.call(root.querySelectorAll('.pk-gal h2'), function (x) { return x.textContent.indexOf(text) >= 0; })[0];
      if (z) z.scrollIntoView({ block: 'start' });
    }
    function zeigeStartbild() {
      if (!window.SpielStartbild || opts.ohneStartbild || startBild) return;
      var offen = store.liste.filter(function (m) { return !m.fertig; }).sort(nachZeit), fertig = store.liste.filter(function (m) { return m.fertig; });
      var m0 = offen[0], p0 = m0 && m0.n ? Math.min(99, Math.floor(m0.cnt * 100 / m0.n)) : 0;
      var kacheln = [
        { sym: '🖼️', text: 'Neues Bild', unter: ALLE.length + ' Motive', fn: function () { galerieZu('Neue Bilder'); }, farbe: ['#4cc9f0', '#2a9fd0', '#14628a'], titel: 'Ein neues Bild zum Kleben aussuchen' },
        { sym: '📷', text: 'Eigenes Foto', unter: 'wird zum Mosaik', fn: function () { fotoWaehlen(); }, farbe: ['#ffd166', '#f0a81a', '#8a5a00'], titel: 'Aus einem eigenen Foto ein Bild zum Kleben machen' }
      ];
      if (fertig.length) kacheln.push({ sym: '🏆', text: 'Meine Werke', unter: fertig.length + (fertig.length === 1 ? ' fertiges Bild' : ' fertige Bilder'), fn: function () { galerieZu('Meine Werke'); }, farbe: ['#06d6a0', '#14a878', '#0a6a4a'], titel: 'Deine fertigen Bilder' });
      kacheln.push({ sym: '❓', text: 'So geht\'s', unter: 'kurz erklärt', fn: function () { zeigeHilfe(); }, farbe: ['#b388ff', '#8a5cf0', '#4a2a9a'], titel: 'So funktioniert Pixel-Kleben' });
      startBild = window.SpielStartbild.zeige(root, {
        hintergrund: 'voll', z: 30, klasse: 'sb-pixel', css: START_CSS,
        welt: { a: '#2a2040', b: '#160f26', c: '#ff7aa8', h: '#ffd6e6', g: ['#fff3b0', '#ffb84a'], l: ['#ff8ab8', '#f2416f', '#9a1440'] },
        titel: 'Pixel|Kleben'.split('|'), titelGroesse: [62, 62],
        figurHtml: HERZ_SVG,
        unter: 'Steinchen für Steinchen entsteht ein Kunstwerk – ganz in Ruhe.',
        pillen: fertig.length ? [{ sym: '🏆', wert: String(fertig.length), titel: 'Fertige Bilder' }] : [],
        heim: typeof opts.heim === 'function' ? function () { opts.heim(); } : null,
        haupt: m0 ? { text: 'Weiterkleben', unter: m0.name + ' · ' + p0 + ' % geschafft', fn: function () { oeffneBild(m0.id); } }
                  : { text: 'Bild aussuchen', unter: 'Gemälde, Tiere & mehr', fn: function () { galerieZu('Neue Bilder'); } },
        kacheln: kacheln,
        beimZu: function () { startBild = null; }
      });
    }
    /* 12.12.: Zurück und 🏠 im Spiel führen zum Startbildschirm – dort weiterspielen oder etwas anderes wählen (sein Wunsch) */
    function startDa() { return !!window.SpielStartbild && !(opts && opts.ohneStartbild); }
    function zumStart() {
      if (dead || !startDa()) return false;
      if (startBild && startBild.el.isConnected) return false;
      startBild = null;
      if (ovEl && ovArt === 'warte') return false;
      if (ovEl) { if (ovArt === 'willkommen') { store.willkommen = true; save(); } schliesseOv(); }
      if (schirm === 'spiel') zeigeGalerie();   /* speichert das Bild – „Weiterkleben“ holt es zurück */
      zeigeStartbild(); return !!startBild;
    }
    var START_CSS = '' +
      /* bunte Mosaik-Fliesen, zur Mitte hin dunkel, damit Schrift und Knöpfe gut lesbar bleiben */
      '.sb-pixel.sb-voll .sb-grund{background:radial-gradient(ellipse 85% 62% at 50% 42%,rgba(22,15,38,.94) 0%,rgba(22,15,38,.82) 55%,rgba(22,15,38,.45) 100%),' +
        'conic-gradient(from 90deg,#ff7aa8 25%,#ffd166 0 50%,#06d6a0 0 75%,#4cc9f0 0) 0 0/44px 44px,' +
        'conic-gradient(from 0deg,#b388ff 25%,#ff9f43 0 50%,#4cc9f0 0 75%,#ff5d8f 0) 11px 11px/66px 66px,#2a2040}' +
      '.sb-pixel.sb-voll .sb-grund::after{background:linear-gradient(rgba(10,6,20,.55) 2px,rgba(0,0,0,0) 2px) 0 0/22px 22px,linear-gradient(90deg,rgba(10,6,20,.55) 2px,rgba(0,0,0,0) 2px) 0 0/22px 22px}' +
      '.sb-pixel .sb-zl .sb-f{background-image:linear-gradient(#ffffff 30%,#ffd6e6)}' +
      /* Mosaik-Knöpfe: kräftige Farbe, abgeschrägte Kante wie ein Glasstein */
      '.sb-pixel .sb-kachel{border-radius:8px;box-shadow:inset 3px 3px 0 rgba(255,255,255,.4),inset -3px -3px 0 rgba(0,0,0,.25),0 4px 0 var(--k3),0 8px 14px rgba(0,0,0,.35)}' +
      '.sb-pixel .sb-kachel:active{box-shadow:inset 3px 3px 0 rgba(255,255,255,.4),inset -3px -3px 0 rgba(0,0,0,.25),0 1px 0 var(--k3)}' +
      '.sb-pixel .sb-kachel::before{left:0;right:0;top:0;bottom:0;height:auto;border-radius:8px;background:radial-gradient(circle,rgba(255,255,255,.22) 1.6px,rgba(0,0,0,0) 2.2px) 0 0/10px 10px}' +
      '.sb-pixel .sb-ks{border-radius:8px;background:rgba(255,255,255,.28);box-shadow:inset 2px 2px 0 rgba(255,255,255,.35),inset -2px -2px 0 rgba(0,0,0,.15)}' +
      '.sb-pixel .sb-figur svg{width:160px;height:149px}' +
      '.sb-pixel .sb-maskott{width:160px;height:150px}' +
      '.sb-kurz.sb-pixel .sb-figur svg{width:118px;height:110px}' +
      '.sb-kurz.sb-pixel .sb-maskott{width:118px;height:112px}' +
      '.sb-quer.sb-pixel .sb-figur svg{width:80px;height:75px}' +
      '.sb-quer.sb-pixel .sb-maskott{width:84px;height:78px}';

    /* =========================== Start, Zurück-Taste, Aufräumen =========================== */
    function back() {
      if (dead) return false;
      if (startBild) { if (startBild.el.isConnected) return false; startBild = null; }   // Startbildschirm: die Seite darf gehen
      if (ovEl) { if (ovArt === 'warte') return true; if (ovArt === 'willkommen') { store.willkommen = true; save(); } schliesseOv(); return true; }
      if (schirm === 'spiel') { if (!zumStart()) zeigeGalerie(); return true; }
      return zumStart();
    }
    function destroy() {
      if (dead) return;
      if (B) { vorschauMachen(); speichernJetzt(); }
      if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); }
      dead = true; wachHalten(false); aufraeumenSpiel(); clearTimeout(toastT);
      document.removeEventListener('visibilitychange', sichtbar); window.removeEventListener('pagehide', speichernJetzt); window.removeEventListener('resize', groesseSpaeter);
      if (root.parentNode) root.parentNode.removeChild(root);
      try { if (AC) AC.close(); } catch (e) {}
    }
    zeigeGalerie();
    zeigeStartbild();

    return {
      destroy: destroy, back: back, zumStart: zumStart,
      /* nur für die Testseite */
      _test: {
        zustand: function () { return { schirm: schirm, ov: ovArt, sel: sel, cnt: B ? B.cnt : 0, n: B ? B.n : 0, k: B ? B.pal.length : 0, w: B ? B.w : 0, h: B ? B.h : 0, z: V.z / V.dpr, zMin: V.zMin / V.dpr, cx: V.cx, cy: V.cy, stift: store.opt.stift, liste: store.liste.length }; },
        motiv: function (i, gr, k) { motivWaehlen(MOTIVE[i]); if (gr != null) GQ.gr = gr; if (k) GQ.k = k; GQ.erg = null; GQ.key = ''; GQ.erg = umrechnen(GQ.src, GQ.crop, masse(GROESSEN[GQ.gr].l, GQ.r).w, masse(GROESSEN[GQ.gr].l, GQ.r).h, GQ.k || GROESSEN[GQ.gr].k, GQ.foto); neuesBild(GQ); },
        fuellen: function (anteil, farbe) { if (!B) return 0; strich = { n: 0 }; var alt = sel, i, z = 0, lim = Math.floor(B.n * anteil); for (i = 0; i < B.n && z < lim; i++) if (!B.done[i] && (!farbe || B.g[i] === farbe)) { sel = B.g[i]; klebe(i); z++; } sel = alt && B.rest[alt] ? alt : sel; strichEnde(); ovAlles(); farbenAktualisieren(); anfordern(); return z; },
        ansicht: function (cx, cy, zc) { V.cx = cx; V.cy = cy; V.z = zc * V.dpr; anim = null; anfordern(); },
        aktion: function (a) { aktion(a, null); },
        speichern: speichernJetzt,
        zeichnen: function () { var t = performance.now(); if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } zeichne(); return performance.now() - t; },
        foto: function (src, name) { fotoLaden(src, name); }
      }
    };
  }

  window.PixelKleben = { start: start, _umrechnen: umrechnen, _motive: MOTIVE };
})();
