/* Spiele-Ecke – Malen nach Zahlen (Spielkern)
 * Ein Bild besteht aus Flächen mit Zahlen, unten stehen die Farbtöpfe: Farbe wählen, Fläche antippen – sie wird bunt.
 * Ohne Werbung, ohne Geld, ohne Abo – alle Hilfen unbegrenzt. Die Bilder werden hier selbst erzeugt (Mandalas, Landschaften,
 * Tiere & Blumen, Glasfenster, Patchwork) oder aus einem eigenen Foto gemacht; das Foto bleibt immer auf dem Gerät.
 * Beim Laden passiert nichts außer: window.MalenSpiel = { start: function (container, opts) {...} }
 * opts: speicher   – Schlüssel im Gerätespeicher (Vorgabe „spiele-ecke-malen“)
 *       heim()     – Knopf „🏠 Alle Spiele“ im Menü
 *       onNext()   – nach einem fertigen Bild (gute Gelegenheit, nach einer neuen Fassung zu schauen)
 *       fotoWaehlen(fertig) – eigene Foto-Auswahl der einbettenden App; fertig(src, name), src = Adresse oder Datei
 */
(function () {
'use strict';
var TAU = Math.PI * 2;

/* ================= kleine Helfer ================= */
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function lrng(seed) {   /* fester Zufall: gleicher Startwert = gleiches Bild, auf jedem Gerät */
  var s = (seed >>> 0) || 0x9e3779b9;
  return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
function hashText(t) { var h = 2166136261, i; for (i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mkCanvas(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); c.getContext('2d', { willReadFrequently: true }); return c; }
function warte() { return new Promise(function (r) { setTimeout(r, 0); }); }
function hexRgb(h) { var v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; }
function rgbHex(r, g, b) { return '#' + ((1 << 24) | (clamp(Math.round(r), 0, 255) << 16) | (clamp(Math.round(g), 0, 255) << 8) | clamp(Math.round(b), 0, 255)).toString(16).slice(1); }
function hsl(h, s, l) {
  h = (((h % 360) + 360) % 360) / 360;
  var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  var f = function (t) { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 0.5) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
  return s ? rgbHex(f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255) : rgbHex(l * 255, l * 255, l * 255);
}
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function hell(hex) { var c = hexRgb(hex); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; }
/* Farbraum Lab: Abstände dort entsprechen ungefähr dem, was das Auge als „verschieden“ sieht */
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
  return rgbHex(ga(X * 3.2406 - Y * 1.5372 - Z * 0.4986), ga(-X * 0.9689 + Y * 1.8758 + Z * 0.0415), ga(X * 0.0557 - Y * 0.2040 + Z * 1.0570));
}
function labVon(hex) { var c = hexRgb(hex); return zuLab(c[0], c[1], c[2]); }
function dE(a, b) { var e0 = a[0] - b[0], e1 = a[1] - b[1], e2 = a[2] - b[2]; return Math.sqrt(e0 * e0 + e1 * e1 + e2 * e2); }

/* ================= Bild → Flächen ================= */
/* Jeder Bildpunkt bekommt die nächste Farbe einer festen Liste (für selbst gemalte Bilder) */
function quantFest(d, N, pal) {
  var P = pal.map(labVon), cache = new Int16Array(32768).fill(-1), q = new Uint8Array(N), i, o, key, j, L, best, bd, dd;
  for (i = 0; i < N; i++) {
    o = i * 4; key = ((d[o] >> 3) << 10) | ((d[o + 1] >> 3) << 5) | (d[o + 2] >> 3); j = cache[key];
    if (j < 0) {
      L = zuLab((d[o] & 248) + 4, (d[o + 1] & 248) + 4, (d[o + 2] & 248) + 4); best = 0; bd = 1e18;
      for (j = 0; j < P.length; j++) { dd = (L[0] - P[j][0]) * (L[0] - P[j][0]) + (L[1] - P[j][1]) * (L[1] - P[j][1]) + (L[2] - P[j][2]) * (L[2] - P[j][2]); if (dd < bd) { bd = dd; best = j; } }
      cache[key] = j = best;
    }
    q[i] = j;
  }
  return q;
}
/* Fotos und Bildzeichen: die K wichtigsten Farben suchen (k-Means in Lab, fester Startwert), fast gleiche zusammenlegen */
function quantKMeans(d, N, K, seed) {
  var rng = lrng(seed), step = Math.max(1, Math.floor(N / 30000)), S = [], i, j, o, it;
  for (i = Math.floor(rng() * step); i < N; i += step) { o = i * 4; S.push(zuLab(d[o], d[o + 1], d[o + 2])); }
  var M = S.length, C = [], D = new Float64Array(M), sum, t, best, bd, dd, cs, cn;
  function ab(p, c) { var e0 = p[0] - c[0], e1 = p[1] - c[1], e2 = p[2] - c[2]; return e0 * e0 + e1 * e1 + e2 * e2; }
  C.push(S[Math.floor(rng() * M)].slice());
  for (i = 0; i < M; i++) D[i] = ab(S[i], C[0]);
  while (C.length < K) {
    sum = 0; for (i = 0; i < M; i++) sum += D[i];
    if (sum <= 0) break;
    t = rng() * sum; for (i = 0; i < M - 1; i++) { t -= D[i]; if (t <= 0) break; }
    C.push(S[i].slice());
    for (j = 0; j < M; j++) { dd = ab(S[j], C[C.length - 1]); if (dd < D[j]) D[j] = dd; }
  }
  for (it = 0; it < 16; it++) {
    cs = []; cn = [];
    for (j = 0; j < C.length; j++) { cs.push([0, 0, 0]); cn.push(0); }
    for (i = 0; i < M; i++) {
      best = 0; bd = 1e18; for (j = 0; j < C.length; j++) { dd = ab(S[i], C[j]); if (dd < bd) { bd = dd; best = j; } }
      cs[best][0] += S[i][0]; cs[best][1] += S[i][1]; cs[best][2] += S[i][2]; cn[best]++;
    }
    for (j = 0; j < C.length; j++) if (cn[j]) C[j] = [cs[j][0] / cn[j], cs[j][1] / cn[j], cs[j][2] / cn[j]];
  }
  /* seltene, aber auffällige Farben (Augen, Nase, Halsband) gehen im Durchschnitt sonst unter: Gibt es eine Gruppe von Punkten,
     die weit von allen Farben weg ist, bekommt sie eine eigene Farbe (höchstens 3 solche). */
  var selten = C.map(function () { return false; }), extra, weit, u, v, best2, bestN, nn, s3;
  for (extra = 0; extra < 3; extra++) {
    weit = [];
    for (i = 0; i < M; i++) { bd = 1e18; for (j = 0; j < C.length; j++) { dd = ab(S[i], C[j]); if (dd < bd) bd = dd; } if (bd > 22 * 22) weit.push(i); }
    if (weit.length < Math.max(6, M * 0.0015)) break;
    if (weit.length > 700) { u = []; for (i = 0; i < 700; i++) u.push(weit[Math.floor(i * weit.length / 700)]); weit = u; }
    best2 = -1; bestN = 0;
    for (u = 0; u < weit.length; u++) { nn = 0; for (v = 0; v < weit.length; v++) if (ab(S[weit[u]], S[weit[v]]) < 18 * 18) nn++; if (nn > bestN) { bestN = nn; best2 = weit[u]; } }
    if (bestN < 5) break;
    s3 = [0, 0, 0]; nn = 0;
    for (u = 0; u < weit.length; u++) if (ab(S[weit[u]], S[best2]) < 18 * 18) { s3[0] += S[weit[u]][0]; s3[1] += S[weit[u]][1]; s3[2] += S[weit[u]][2]; nn++; }
    C.push([s3[0] / nn, s3[1] / nn, s3[2] / nn]); cn.push(nn); selten.push(true);
  }
  /* zu ähnliche Farben (Abstand unter 10) wären unten kaum zu unterscheiden – zusammenlegen */
  var weg = true;
  while (weg && C.length > 2) {
    weg = false;
    for (i = 0; i < C.length && !weg; i++) for (j = i + 1; j < C.length && !weg; j++) {
      if (Math.sqrt(ab(C[i], C[j])) < 10) {
        var a = cn[i] || 1, b = cn[j] || 1;
        C[i] = [(C[i][0] * a + C[j][0] * b) / (a + b), (C[i][1] * a + C[j][1] * b) / (a + b), (C[i][2] * a + C[j][2] * b) / (a + b)];
        cn[i] = a + b; selten[i] = selten[i] && selten[j]; C.splice(j, 1); cn.splice(j, 1); selten.splice(j, 1); weg = true;
      }
    }
  }
  var cache = new Int16Array(32768).fill(-1), q = new Uint8Array(N), key, L;
  for (i = 0; i < N; i++) {
    o = i * 4; key = ((d[o] >> 3) << 10) | ((d[o + 1] >> 3) << 5) | (d[o + 2] >> 3); j = cache[key];
    if (j < 0) {
      L = zuLab((d[o] & 248) + 4, (d[o + 1] & 248) + 4, (d[o + 2] & 248) + 4); best = 0; bd = 1e18;
      for (j = 0; j < C.length; j++) { dd = ab(L, C[j]); if (dd < bd) { bd = dd; best = j; } }
      cache[key] = j = best;
    }
    q[i] = j;
  }
  /* etwas kräftiger („klare Farben“) */
  return { q: q, pal: C.map(function (c) { return ausLab(c[0], c[1] * 1.1, c[2] * 1.1); }), selten: selten };
}
/* Glätten: ein Bildpunkt nimmt die häufigste Farbe seiner 3×3-Umgebung an (sanft: nur wenn er dort fast allein ist) */
function glaetten(q, w, h, sanft) {
  var N = w * h, t = new Uint8Array(N), cnt = new Int32Array(256), nb = [], x, y, p, c, k, i, dx, dy, xx, yy, best, bc;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    p = y * w + x; c = q[p]; nb.length = 0;
    for (dy = -1; dy <= 1; dy++) {
      yy = y + dy; if (yy < 0 || yy >= h) continue;
      for (dx = -1; dx <= 1; dx++) { xx = x + dx; if (xx < 0 || xx >= w) continue; k = q[yy * w + xx]; if (!cnt[k]) nb.push(k); cnt[k]++; }
    }
    best = c; bc = cnt[c];
    if (!sanft || bc <= 2) for (i = 0; i < nb.length; i++) if (cnt[nb[i]] > bc) { bc = cnt[nb[i]]; best = nb[i]; }
    for (i = 0; i < nb.length; i++) cnt[nb[i]] = 0;
    t[p] = best;
  }
  q.set(t);
}
/* zusammenhängende Flächen gleicher Farbe (Nachbarn oben/unten/links/rechts) */
function flaechenSuchen(q, w, h) {
  var N = w * h, lab = new Int32Array(N).fill(-1), st = new Int32Array(N), n = 0, farbe = [], fl = [], p, sp, v, c, x, a;
  for (p = 0; p < N; p++) {
    if (lab[p] >= 0) continue;
    c = q[p]; lab[p] = n; sp = 0; st[sp++] = p; a = 0;
    while (sp) {
      v = st[--sp]; a++; x = v % w;
      if (x > 0 && lab[v - 1] < 0 && q[v - 1] === c) { lab[v - 1] = n; st[sp++] = v - 1; }
      if (x < w - 1 && lab[v + 1] < 0 && q[v + 1] === c) { lab[v + 1] = n; st[sp++] = v + 1; }
      if (v >= w && lab[v - w] < 0 && q[v - w] === c) { lab[v - w] = n; st[sp++] = v - w; }
      if (v + w < N && lab[v + w] < 0 && q[v + w] === c) { lab[v + w] = n; st[sp++] = v + w; }
    }
    farbe.push(c); fl.push(a); n++;
  }
  return { lab: lab, n: n, farbe: farbe, fl: fl };
}
/* Für jede markierte (zu kleine/zu dünne) Fläche: in welchen Nachbarn geht sie auf? Der mit der längsten gemeinsamen Grenze,
   bei ähnlich langer Grenze der farblich nähere. Nur in größere Nachbarn – so entstehen keine Tausch-Kreise. */
function nachbarZiel(F, w, h, mark, palLab) {
  var lab = F.lab, n = F.n, N = w * h, m = new Map(), p, a, b, x;
  function add(a2, b2) { var k = a2 * n + b2; m.set(k, (m.get(k) || 0) + 1); }
  for (p = 0; p < N; p++) {
    a = lab[p]; x = p % w;
    if (x < w - 1) { b = lab[p + 1]; if (a !== b) { if (mark[a]) add(a, b); if (mark[b]) add(b, a); } }
    if (p + w < N) { b = lab[p + w]; if (a !== b) { if (mark[a]) add(a, b); if (mark[b]) add(b, a); } }
  }
  var ziel = new Int32Array(n).fill(-1), wert = new Float64Array(n).fill(-1);
  m.forEach(function (cnt, k) {
    var a2 = Math.floor(k / n), b2 = k - a2 * n, s;
    if (F.fl[b2] < F.fl[a2] || (F.fl[b2] === F.fl[a2] && b2 < a2)) return;
    s = cnt / (1 + (palLab ? dE(palLab[F.farbe[a2]], palLab[F.farbe[b2]]) : 0) / 30);
    if (s > wert[a2]) { wert[a2] = s; ziel[a2] = b2; }
  });
  return ziel;
}
/* Flächen mit vorgegebenen Nummern (Glasfenster, Patchwork): Fläche a geht in b auf, dann Nummern lückenlos machen */
function umnummern(F, ziel) {
  var lab = F.lab, N = lab.length, i, t, neu = new Int32Array(F.n).fill(-1), n = 0, farbe = [], fl = [];
  for (i = 0; i < F.n; i++) { t = i; var guard = 0; while (ziel[t] >= 0 && guard++ < 50) t = ziel[t]; ziel[i] = t === i ? -1 : t; }
  for (i = 0; i < N; i++) { t = ziel[lab[i]]; if (t >= 0) lab[i] = t; }
  for (i = 0; i < N; i++) { t = lab[i]; if (neu[t] < 0) { neu[t] = n++; farbe.push(F.farbe[t]); fl.push(0); } lab[i] = neu[t]; fl[lab[i]]++; }
  return { lab: lab, n: n, farbe: farbe, fl: fl };
}
/* Abstand jedes Bildpunkts zum Rand seiner Fläche (Chamfer) → Radius des größten Kreises, der hineinpasst, und dessen Mitte
   (dort steht später die Zahl) */
function radien(lab, n, w, h) {
  var N = w * h, D = new Float32Array(N), x, y, p, a, v, S2 = Math.SQRT2;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    p = y * w + x; a = lab[p];
    D[p] = (x === 0 || y === 0 || x === w - 1 || y === h - 1 || lab[p - 1] !== a || lab[p + 1] !== a || lab[p - w] !== a || lab[p + w] !== a) ? 0.5 : 1e9;
  }
  for (y = 1; y < h; y++) for (x = 1; x < w - 1; x++) {
    p = y * w + x; v = D[p];
    if (D[p - 1] + 1 < v) v = D[p - 1] + 1; if (D[p - w] + 1 < v) v = D[p - w] + 1;
    if (D[p - w - 1] + S2 < v) v = D[p - w - 1] + S2; if (D[p - w + 1] + S2 < v) v = D[p - w + 1] + S2; D[p] = v;
  }
  for (y = h - 2; y >= 0; y--) for (x = w - 2; x >= 1; x--) {
    p = y * w + x; v = D[p];
    if (D[p + 1] + 1 < v) v = D[p + 1] + 1; if (D[p + w] + 1 < v) v = D[p + w] + 1;
    if (D[p + w + 1] + S2 < v) v = D[p + w + 1] + S2; if (D[p + w - 1] + S2 < v) v = D[p + w - 1] + S2; D[p] = v;
  }
  var r = new Float32Array(n), px = new Float32Array(n), py = new Float32Array(n);
  for (p = 0; p < N; p++) { a = lab[p]; if (D[p] > r[a]) { r[a] = D[p]; px[a] = p % w + 0.5; py[a] = ((p / w) | 0) + 0.5; } }
  return { r: r, px: px, py: py, D: D };
}
/* Umrisse als Linienzüge: Grenzkanten zwischen zwei Flächen werden zu Ketten verbunden, die an Kreuzungspunkten enden.
   Beide Nachbarn benutzen dieselbe Kette – darum passt alles nach dem Glätten lückenlos zusammen. */
function linienZiehen(lab, w, h) {
  var W1 = w + 1, visH = new Uint8Array((h + 1) * w), visV = new Uint8Array(h * W1), ketten = [], DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  function L(x, y) { return (x < 0 || y < 0 || x >= w || y >= h) ? -1 : lab[y * w + x]; }
  function bH(x, y) { if (x < 0 || x >= w || y < 1 || y > h - 1) return false; var a = lab[(y - 1) * w + x], b = lab[y * w + x]; return a !== b; }
  function bV(x, y) { if (y < 0 || y >= h || x < 1 || x > w - 1) return false; var a = lab[y * w + x - 1], b = lab[y * w + x]; return a !== b; }
  function hat(x, y, d) { return d === 0 ? bV(x, y - 1) : d === 1 ? bH(x, y) : d === 2 ? bV(x, y) : bH(x - 1, y); }
  function besucht(x, y, d) { return d === 0 ? visV[(y - 1) * W1 + x] : d === 1 ? visH[y * w + x] : d === 2 ? visV[y * W1 + x] : visH[y * w + x - 1]; }
  function markiere(x, y, d) { if (d === 0) visV[(y - 1) * W1 + x] = 1; else if (d === 1) visH[y * w + x] = 1; else if (d === 2) visV[y * W1 + x] = 1; else visH[y * w + x - 1] = 1; }
  function grad(x, y) { return (bV(x, y - 1) ? 1 : 0) + (bH(x, y) ? 1 : 0) + (bV(x, y) ? 1 : 0) + (bH(x - 1, y) ? 1 : 0); }
  function seiten(x, y, d) {
    if (d === 1) return [L(x, y - 1), L(x, y)]; if (d === 3) return [L(x - 1, y - 1), L(x - 1, y)];
    if (d === 2) return [L(x - 1, y), L(x, y)]; return [L(x - 1, y - 1), L(x, y - 1)];
  }
  function lauf(x0, y0, d, ring) {
    var pts = [x0, y0], x = x0, y = y0, s = seiten(x, y, d), guard = 0, k, nd, zur;
    for (;;) {
      markiere(x, y, d); x += DX[d]; y += DY[d]; pts.push(x, y);
      if ((x === x0 && y === y0) || grad(x, y) !== 2) break;
      zur = (d + 2) & 3; nd = -1;
      for (k = 0; k < 4; k++) if (k !== zur && hat(x, y, k)) { nd = k; break; }
      if (nd < 0 || besucht(x, y, nd)) break;
      d = nd; if (++guard > 8e6) break;
    }
    ketten.push({ a: s[0], b: s[1], p: kettePolieren(pts, ring) });
  }
  var x, y, d, g;
  for (y = 0; y <= h; y++) for (x = 0; x <= w; x++) {
    g = grad(x, y); if (!g || g === 2) continue;
    for (d = 0; d < 4; d++) if (hat(x, y, d) && !besucht(x, y, d)) lauf(x, y, d, false);
  }
  for (y = 1; y < h; y++) for (x = 0; x < w; x++) if (bH(x, y) && !visH[y * w + x]) lauf(x, y, 1, true);   /* Ringe ohne Kreuzung */
  for (y = 0; y < h; y++) for (x = 1; x < w; x++) if (bV(x, y) && !visV[y * W1 + x]) lauf(x, y, 2, true);
  return ketten;
}
/* Treppchen glätten (Enden bleiben fest), dann überflüssige Punkte weglassen (Douglas-Peucker, 0,35 Bildpunkte) */
function kettePolieren(pts, ring) {
  var n = pts.length / 2, a = Float64Array.from(pts), b = new Float64Array(a.length), i, k, im, ip, tmp;
  if (n > 2) for (k = 0; k < 3; k++) {
    for (i = 0; i < n; i++) {
      if (!ring && (i === 0 || i === n - 1)) { b[2 * i] = a[2 * i]; b[2 * i + 1] = a[2 * i + 1]; continue; }
      im = i - 1; ip = i + 1;
      if (ring) { if (im < 0) im = n - 2; if (ip > n - 1) ip = 1; }
      b[2 * i] = (a[2 * im] + 2 * a[2 * i] + a[2 * ip]) / 4; b[2 * i + 1] = (a[2 * im + 1] + 2 * a[2 * i + 1] + a[2 * ip + 1]) / 4;
    }
    if (ring) { b[2 * (n - 1)] = b[0]; b[2 * (n - 1) + 1] = b[1]; }
    tmp = a; a = b; b = tmp;
  }
  var keep = new Uint8Array(n), st, s, e, md, mi, dx, dy, ll, dd, t2, qx, qy;
  keep[0] = 1; keep[n - 1] = 1;
  st = (ring && n > 4) ? [0, (n / 2) | 0, (n / 2) | 0, n - 1] : [0, n - 1];
  if (ring && n > 4) keep[(n / 2) | 0] = 1;
  while (st.length) {
    e = st.pop(); s = st.pop(); md = 0; mi = -1;
    dx = a[2 * e] - a[2 * s]; dy = a[2 * e + 1] - a[2 * s + 1]; ll = dx * dx + dy * dy;
    for (i = s + 1; i < e; i++) {
      if (ll > 1e-9) { t2 = clamp(((a[2 * i] - a[2 * s]) * dx + (a[2 * i + 1] - a[2 * s + 1]) * dy) / ll, 0, 1); qx = a[2 * s] + t2 * dx; qy = a[2 * s + 1] + t2 * dy; }
      else { qx = a[2 * s]; qy = a[2 * s + 1]; }
      dd = (a[2 * i] - qx) * (a[2 * i] - qx) + (a[2 * i + 1] - qy) * (a[2 * i + 1] - qy);
      if (dd > md) { md = dd; mi = i; }
    }
    if (mi > 0 && md > 0.35 * 0.35) { keep[mi] = 1; st.push(s, mi, mi, e); }
  }
  var out = [];
  for (i = 0; i < n; i++) if (keep[i]) out.push(a[2 * i], a[2 * i + 1]);
  return Float32Array.from(out);
}
/* Farbtöpfe sortieren: erst Grau/Weiß/Schwarz (hell → dunkel), dann nach Farbton – so sieht die Leiste aufgeräumt aus */
function palOrdnung(pal) {
  var idx = [], i;
  for (i = 0; i < pal.length; i++) idx.push(i);
  function key(h) { var L = labVon(h), C = Math.sqrt(L[1] * L[1] + L[2] * L[2]), hue; if (C < 12) return -2 + (100 - L[0]) / 100; hue = (Math.atan2(L[2], L[1]) * 180 / Math.PI + 360 + 20) % 360; return Math.floor(hue / 22) + L[0] / 1000; }
  idx.sort(function (a, b) { return key(pal[a]) - key(pal[b]); });
  return idx;
}
/* Die ganze Umwandlung. src: { w, h, d (RGBA) [, pal] } oder { w, h, lab, n, farbe, pal } (Flächen schon vorgegeben)
   o: { K, amin, rmin, seed }; melde(anteil, text) zeigt den Fortschritt */
function palOhneDoppelte(p) {   /* fast gleiche Farben wären in der Leiste nicht zu unterscheiden – nur eine davon behalten */
  var out = [], L = [], i, j, l, ok;
  for (i = 0; i < p.length; i++) {
    l = labVon(p[i]); ok = true;
    for (j = 0; j < L.length; j++) if (dE(l, L[j]) < 6) { ok = false; break; }
    if (ok) { out.push(p[i]); L.push(l); }
  }
  return out;
}
async function flaechenBauen(src, o, melde) {
  var w = src.w, h = src.h, N = w * h, q = null, pal, palLab, F, i, p, runde, mark, anz, ziel, t, fest = !!src.fertigeKarte, selten = null;

  melde(0.03, 'Die Farben werden gemischt …'); await warte();
  if (src.lab) { pal = src.pal.slice(); F = { lab: src.lab, n: src.n, farbe: Array.prototype.slice.call(src.farbe), fl: [] }; for (i = 0; i < F.n; i++) F.fl.push(0); for (p = 0; p < N; p++) F.fl[F.lab[p]]++; }
  else {
    if (src.pal) { pal = palOhneDoppelte(src.pal); q = quantFest(src.d, N, pal); }
    else { var km = quantKMeans(src.d, N, o.K, o.seed || 7); q = km.q; pal = km.pal; selten = km.selten; }
    melde(0.15, 'Die Kanten werden geglättet …'); await warte();
    glaetten(q, w, h, !!src.pal); await warte();
    if (!src.pal) { glaetten(q, w, h, false); await warte(); }
  }
  palLab = pal.map(labVon);
  /* zu kleine Flächen in den Nachbarn geben (eine gespeicherte Karte bleibt genau, wie sie ist) */
  for (runde = 0; runde < 12 && !fest; runde++) {
    melde(0.25 + runde * 0.025, 'Die Flächen werden eingeteilt …');
    if (q) F = flaechenSuchen(q, w, h);
    mark = new Uint8Array(F.n); anz = 0;
    for (i = 0; i < F.n; i++) if (F.fl[i] < o.amin * (selten && selten[F.farbe[i]] ? 0.3 : 1)) { mark[i] = 1; anz++; }
    if (!anz) break;
    ziel = nachbarZiel(F, w, h, mark, palLab);
    if (q) { anz = 0; for (p = 0; p < N; p++) { t = ziel[F.lab[p]]; if (t >= 0) { q[p] = F.farbe[t]; anz++; } } if (!anz) break; }
    else F = umnummern(F, ziel);
    await warte();
  }
  /* zu dünne Flächen (keine Zahl passt hinein, schwer zu treffen) ebenso */
  var R;
  for (runde = 0; runde < 8 && !fest; runde++) {
    melde(0.6 + runde * 0.03, 'Platz für die Zahlen wird gesucht …'); await warte();
    R = radien(F.lab, F.n, w, h);
    mark = new Uint8Array(F.n); anz = 0;
    for (i = 0; i < F.n; i++) if (R.r[i] < o.rmin * (selten && selten[F.farbe[i]] ? 0.75 : 1)) { mark[i] = 1; anz++; }
    if (!anz) break;
    ziel = nachbarZiel(F, w, h, mark, palLab);
    if (q) { anz = 0; for (p = 0; p < N; p++) { t = ziel[F.lab[p]]; if (t >= 0) { q[p] = F.farbe[t]; anz++; } } if (!anz) break; F = flaechenSuchen(q, w, h); }
    else F = umnummern(F, ziel);
  }
  R = radien(F.lab, F.n, w, h);
  /* nur benutzte Farben, ordentlich sortiert */
  melde(0.86, 'Die Farbtöpfe werden gefüllt …'); await warte();
  var benutzt = new Uint8Array(pal.length), ord, neu = [], palNeu = [];
  for (i = 0; i < F.n; i++) benutzt[F.farbe[i]] = 1;
  ord = (fest ? pal.map(function (x, k) { return k; }) : palOrdnung(pal)).filter(function (k) { return benutzt[k]; });
  for (i = 0; i < ord.length; i++) { neu[ord[i]] = i; palNeu.push(pal[ord[i]]); }
  var farbe = new Uint8Array(F.n);
  for (i = 0; i < F.n; i++) farbe[i] = neu[F.farbe[i]];
  /* Bildpunkte je Fläche (zum schnellen Ausmalen) und Rahmen */
  var start = new Int32Array(F.n + 1), idx = new Int32Array(N), pos, x0 = new Int32Array(F.n).fill(1e9), y0 = new Int32Array(F.n).fill(1e9), x1 = new Int32Array(F.n), y1 = new Int32Array(F.n), x, y, a;
  for (p = 0; p < N; p++) start[F.lab[p] + 1]++;
  for (i = 0; i < F.n; i++) start[i + 1] += start[i];
  pos = start.slice(0, F.n);
  for (p = 0; p < N; p++) {
    a = F.lab[p]; idx[pos[a]++] = p; x = p % w; y = (p / w) | 0;
    if (x < x0[a]) x0[a] = x; if (x > x1[a]) x1[a] = x; if (y < y0[a]) y0[a] = y; if (y > y1[a]) y1[a] = y;
  }
  /* große Flächen bekommen zusätzliche Zahlen – sonst sieht man beim Hineinzoomen nicht, welche Farbe hier hingehört */
  var extra = [], gs = Math.max(36, Math.round(Math.max(w, h) / 14)), gx, gy, pp;
  for (gy = Math.round(gs / 2); gy < h; gy += gs) for (gx = Math.round(gs / 2) + ((gy / gs) & 1 ? Math.round(gs / 2) : 0); gx < w; gx += gs) {
    pp = gy * w + gx; a = F.lab[pp];
    if (R.D[pp] < 5 || R.r[a] < 9) continue;
    if (Math.abs(gx + 0.5 - R.px[a]) < gs * 0.6 && Math.abs(gy + 0.5 - R.py[a]) < gs * 0.6) continue;
    extra.push(a, gx + 0.5, gy + 0.5, Math.min(R.D[pp], 12));
  }
  melde(0.9, 'Die Linien werden gezogen …'); await warte();
  var ketten = linienZiehen(F.lab, w, h);
  melde(1, 'Fertig!');
  return {
    w: w, h: h, n: F.n, lab: F.lab, farbe: farbe, pal: palNeu, r: R.r, px: R.px, py: R.py, start: start, idx: idx,
    x0: x0, y0: y0, x1: x1, y1: y1, ketten: ketten, extra: Float32Array.from(extra), linien: src.linien || 'weg', blei: !!src.blei
  };
}
/* Die fertige Flächenkarte wird beim ersten Öffnen aufgehoben (als Lauflängen: Wert, Anzahl). So bleibt ein angefangenes Bild
   für immer genau gleich – auch wenn sich später das Gerät, der Browser oder die Bild-Erzeuger ändern. */
function karteVerpacken(B) {
  var lab = B.lab, N = lab.length, runs = [], i = 0, v, n;
  while (i < N) { v = lab[i]; n = 1; while (i + n < N && lab[i + n] === v && n < 65535) n++; runs.push(v, n); i += n; }
  return { w: B.w, h: B.h, n: B.n, farbe: Uint8Array.from(B.farbe), pal: B.pal.slice(), rl: Uint16Array.from(runs), linien: B.linien, blei: B.blei };
}
function karteAuspacken(d) {
  var lab = new Int32Array(d.w * d.h), rl = d.rl, i, p = 0;
  for (i = 0; i < rl.length; i += 2) { lab.fill(rl[i], p, p + rl[i + 1]); p += rl[i + 1]; }
  if (p !== d.w * d.h) return null;
  return { w: d.w, h: d.h, lab: lab, n: d.n, farbe: d.farbe, pal: d.pal, linien: d.linien, blei: d.blei, fertigeKarte: true };
}

/* ================= Bilder, die hier selbst entstehen ================= */
var GROESSEN = [
  { id: 'klein', name: 'Klein', lang: 440, K: 10, felder: 80, text: 'wenige, große Felder', zeit: 'gut eine halbe Stunde', rmin: 3.4, st: 0 },
  { id: 'mittel', name: 'Mittel', lang: 640, K: 15, felder: 250, text: 'mehr Felder', zeit: '1 bis 2 Stunden', rmin: 3, st: 1 },
  { id: 'gross', name: 'Groß', lang: 900, K: 20, felder: 500, text: 'viele Felder', zeit: 'ein paar Stunden', rmin: 2.8, st: 2 },
  { id: 'riesig', name: 'Riesig', lang: 1280, K: 26, felder: 1000, text: 'sehr viele kleine Felder', zeit: 'viele Stunden – zum Versinken', rmin: 2.6, st: 3 }
];
function groesse(id) { for (var i = 0; i < GROESSEN.length; i++) if (GROESSEN[i].id === id) return GROESSEN[i]; return GROESSEN[1]; }
function masse(gr, asp) {   /* Bildmaße in Bildpunkten der Flächenkarte */
  var L = groesse(gr).lang;
  if (asp === 'h') return { w: Math.round(L * 0.75), h: L };
  if (asp === '1') return { w: Math.round(L * 0.86), h: Math.round(L * 0.86) };
  return { w: L, h: Math.round(L * 0.75) };
}
/* harmonische Farben: verwandte Farbtöne, verschieden hell, keine zwei zu ähnlich */
function harmonie(r, n, weich) {
  var basis = r() * 360, typ = Math.floor(r() * 4), f = [], i, hue, s, l, tries, ok, j, L;
  for (i = 0; i < n; i++) {
    for (tries = 0; tries < 30; tries++) {
      hue = typ === 0 ? basis + (r() - 0.5) * 140 : typ === 1 ? basis + (i % 2) * 180 + (r() - 0.5) * 50 : typ === 2 ? basis + (i % 3) * 120 + (r() - 0.5) * 40 : basis + i * 360 / n + (r() - 0.5) * 20;
      s = weich ? 0.35 + r() * 0.35 : 0.45 + r() * 0.45; l = 0.28 + r() * 0.6;
      L = labVon(hsl(hue, s, l)); ok = true;
      for (j = 0; j < f.length; j++) if (dE(L, labVon(f[j])) < 17) { ok = false; break; }
      if (ok) break;
    }
    f.push(hsl(hue, s, l));
  }
  return f;
}
function kreis(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0.5, r), 0, TAU); c.fill(); }
function vieleck(c, pts) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); }
function farbWahl(r, n, nicht, nicht2) { var k, t = 0; do { k = Math.floor(r() * n); } while ((k === nicht || k === nicht2) && t++ < 20); return k; }

/* ---- 🌸 Mandala ---- */
var DICHTE = [1, 2.5, 4.5, 9];   /* wie viel mehr Einzelteile je Größe (Klein … Riesig) */
var MANDALA_SEG = [0.13, 0.07, 0.045, 0.028];   /* Breite eines Musterteils im Verhältnis zur Bildgröße */
function mandalaRinge(c, cx, cy, R0, R1, ringe, pal, r, seg, N0, st, vorher) {
  var anz = pal.length, rad = [R0], gw = [], sum = 0, i, k, a;
  for (i = 0; i < ringe; i++) { gw.push(0.7 + r() * 0.6); sum += gw[i]; }
  for (i = 0; i < ringe; i++) rad.push(rad[i] + (R1 - R0) * gw[i] / sum);
  for (i = ringe; i >= 1; i--) {
    var r0 = rad[i - 1], r1 = rad[i], dick = r1 - r0, f1 = farbWahl(r, anz, vorher), f2 = farbWahl(r, anz, f1), f3 = farbWahl(r, anz, f1, f2);
    var umf = TAU * (r0 + r1) / 2, n2 = N0 * Math.max(1, Math.round(umf / seg / N0)), sw = TAU / n2, off = (i % 2) ? sw / 2 : 0, motiv = Math.floor(r() * 6);
    var innen = st >= 1 && motiv !== 1 && r() < 0.8, punkt = dick > seg * 0.7 && r() < 0.7;
    c.fillStyle = pal[f1]; kreis(c, cx, cy, r1);
    for (k = 0; k < n2; k++) {
      a = k * sw + off;
      c.fillStyle = pal[f2]; mandalaMotiv(c, motiv, cx, cy, r0, r1, a, sw);
      if (innen) { c.fillStyle = pal[f3]; mandalaMotiv(c, motiv, cx, cy, r0 + dick * 0.22, r0 + dick * 0.72, a, sw * 0.55); }
      if (punkt) { c.fillStyle = pal[f3]; kreis(c, cx + Math.cos(a + sw / 2) * (r1 - dick * 0.2), cy + Math.sin(a + sw / 2) * (r1 - dick * 0.2), Math.min(dick * 0.13, r1 * Math.sin(sw / 2) * 0.32)); }
    }
    vorher = f1;
  }
  return vorher;
}
function malMandala(c, w, h, spec) {
  var r = lrng(spec.seed), st = groesse(spec.gr).st, S = Math.min(w, h), cx = w / 2, cy = h / 2, R = S * 0.47, k, a;
  var pal = harmonie(r, 7 + st * 2, false), anz = pal.length, bg = Math.floor(r() * anz);
  var N0 = [6, 8, 10, 12][Math.floor(r() * 4)], seg = S * MANDALA_SEG[st], ringe = [3, 5, 7, 9][st] + Math.floor(r() * 2);
  c.fillStyle = pal[bg]; c.fillRect(0, 0, w, h);
  /* Ecken: vier gleiche Viertel-Mandalas */
  var eSeed = Math.floor(r() * 4294967296), eR = S * (0.27 + r() * 0.06), eF = farbWahl(r, anz, bg);
  for (k = 0; k < 4; k++) {
    var ex = k % 2 ? w : 0, ey = k > 1 ? h : 0;
    mandalaRinge(c, ex, ey, eR * 0.28, eR, [1, 2, 3, 4][st], pal, lrng(eSeed), seg, 8, st, bg);
    c.fillStyle = pal[eF]; kreis(c, ex, ey, eR * 0.28);
  }
  /* das große Mandala, von außen nach innen */
  var innen = R * (0.1 + r() * 0.05), v = mandalaRinge(c, cx, cy, innen, R, ringe, pal, r, seg, N0, st, bg);
  var fm = farbWahl(r, anz, v), fm2 = farbWahl(r, anz, fm), fm3 = farbWahl(r, anz, fm, fm2);
  c.fillStyle = pal[fm]; kreis(c, cx, cy, innen);
  c.fillStyle = pal[fm2]; for (k = 0; k < N0; k++) { a = k * TAU / N0; mandalaMotiv(c, 0, cx, cy, innen * 0.3, innen * 0.95, a, TAU / N0); }
  c.fillStyle = pal[fm3]; kreis(c, cx, cy, innen * 0.32);
  return { pal: pal };
}
function mandalaMotiv(c, m, cx, cy, r0, r1, a, sw) {
  var rm = (r0 + r1) / 2, ca = Math.cos(a), sa = Math.sin(a);
  function P(rr, aa) { return [cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr]; }
  var p0 = P(r0, a), p1 = P(r1 * 0.98, a), q1 = P(rm * 1.08, a - sw * 0.48), q2 = P(rm * 1.08, a + sw * 0.48), t;
  c.beginPath();
  if (m === 0 || m === 5) {   /* Blütenblatt */
    c.moveTo(p0[0], p0[1]); c.quadraticCurveTo(q1[0], q1[1], p1[0], p1[1]); c.quadraticCurveTo(q2[0], q2[1], p0[0], p0[1]);
  } else if (m === 1) {   /* Kugel */
    t = Math.min((r1 - r0) * 0.42, rm * Math.sin(sw / 2) * 0.85); c.arc(cx + ca * rm, cy + sa * rm, Math.max(0.5, t), 0, TAU);
  } else if (m === 2) {   /* Zacke */
    var b1 = P(r0, a - sw * 0.5), b2 = P(r0, a + sw * 0.5); c.moveTo(b1[0], b1[1]); c.lineTo(p1[0], p1[1]); c.lineTo(b2[0], b2[1]);
  } else if (m === 3) {   /* Bogen nach außen */
    t = Math.min(r1 - r0, r1 * Math.sin(sw / 2)) * 0.95; c.arc(cx + ca * (r1 - t), cy + sa * (r1 - t), Math.max(0.5, t), 0, TAU);
  } else {   /* Tropfen */
    t = Math.min((r1 - r0) * 0.3, r1 * Math.sin(sw / 2) * 0.7); var m2 = P(r1 - t * 1.1, a);
    c.arc(m2[0], m2[1], Math.max(0.5, t), 0, TAU); c.moveTo(p0[0], p0[1]);
    var s1 = P(r1 - t * 1.1, a - Math.asin(Math.min(1, t / (r1 - t * 1.1)))), s2 = P(r1 - t * 1.1, a + Math.asin(Math.min(1, t / (r1 - t * 1.1))));
    c.lineTo(s1[0], s1[1]); c.lineTo(s2[0], s2[1]);
  }
  c.closePath(); c.fill();
}
/* kleine Formen für Schmuck */
function stern(c, x, y, R, n) { var pts = [], i, a; for (i = 0; i < n * 2; i++) { a = -Math.PI / 2 + i * Math.PI / n; pts.push(x + Math.cos(a) * R * (i % 2 ? 0.45 : 1), y + Math.sin(a) * R * (i % 2 ? 0.45 : 1)); } vieleck(c, pts); }
function herz(c, x, y, s) { c.beginPath(); c.moveTo(x, y + s * 0.9); c.bezierCurveTo(x - s * 1.4, y + s * 0.05, x - s * 0.75, y - s * 0.95, x, y - s * 0.3); c.bezierCurveTo(x + s * 0.75, y - s * 0.95, x + s * 1.4, y + s * 0.05, x, y + s * 0.9); c.fill(); }
function bluemchen(c, x, y, s, f1, f2) { var i, a; c.fillStyle = f1; for (i = 0; i < 5; i++) { a = i * TAU / 5 - Math.PI / 2; kreis(c, x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.42); } c.fillStyle = f2; kreis(c, x, y, s * 0.36); }

/* ---- 🏞️ Landschaft ---- */
var LANDSCHAFT_NAMEN = ['Sommertag', 'Abendrot', 'Herbstwald', 'Winterland', 'Frühlingswiese'];
/* Farben je Jahreszeit. Was sich berühren kann (Baum/Hügel, Berg/Schatten/Himmel), ist im Farbraum deutlich verschieden –
   sonst würden beim Einteilen zwei Flächen zu einer verschmelzen. Hinten liegende Berge sind heller (Dunst). */
var LS = [
  { himmel: ['#5fb4ea', '#94d0f3', '#cdebfa'], huegel: ['#5e9e48', '#84bb5c', '#a9d276', '#c9e594'], gras: '#3f7a32', berg: ['#a3b2c9', '#6a7a96'], bergS: ['#8394b0', '#4f5c76'],
    laub: ['#24502d', '#357040', '#4b8f55'], licht: '#8fd07a', nadel: ['#1a3f2c', '#2b5e45'], frucht: '#e2483d', acker: ['#d9c45a', '#b4cc5e', '#ecdf96'],
    blumen: ['#e2483d', '#f7c93a', '#f58fb0', '#a48be0', '#ffffff'], sonne: ['#ffe27a', '#ffd23f', '#ffb627'], wolke: ['#c2d3e3', '#ffffff'], see: ['#4f9fd2', '#8fcdf0'] },
  { himmel: ['#3d2c6e', '#7a3d8a', '#c94f7c', '#f08a5d', '#fbc77a'], huegel: ['#3b5e48', '#4f7a54', '#6b965e', '#8eb26e'], gras: '#1c2e22', berg: ['#8a5f8f', '#5b3d6b'], bergS: ['#6d4774', '#432c52'],
    laub: ['#152419', '#2a4024', '#4e6332'], licht: '#a3b964', nadel: ['#0d1611', '#1d3024'], frucht: '#f7c93a', acker: ['#a6955a', '#c7a866', '#7f8f4a'],
    blumen: ['#e2483d', '#f7c93a', '#f58fb0', '#ffffff'], sonne: ['#ffd36b', '#ffb347', '#ff8c42'], wolke: ['#b9708a', '#f7cfd6'], see: ['#5a5a9a', '#e39aa0'] },
  { himmel: ['#7fb0d8', '#a9cbe6', '#d6e6f2'], huegel: ['#8a6a2d', '#a5823a', '#c39a4a', '#d9b56a'], gras: '#5c4216', berg: ['#a3b2c9', '#6a7a96'], bergS: ['#8394b0', '#4f5c76'],
    laub: ['#b5402a', '#d2691e', '#e8a33d'], licht: '#f5d36a', nadel: ['#2f5d3a', '#3f7748'], frucht: '#6e2812', acker: ['#c98f45', '#a26b2a', '#e3c47f'],
    blumen: ['#b5402a', '#f7c93a', '#a48be0'], sonne: ['#ffe27a', '#ffd23f', '#ffb627'], wolke: ['#bccbdc', '#ffffff'], see: ['#5a8fb8', '#9cc7e3'] },
  { himmel: ['#6f93c4', '#9cb7dc', '#cddcef'], huegel: ['#eef2f7', '#d7e0ea', '#c0ccdb', '#ffffff'], gras: null, berg: ['#b7bfd8', '#7d84a8'], bergS: ['#9aa2c2', '#626a8e'],
    laub: ['#3e5163', '#5a7186', '#ffffff'], licht: '#ffffff', nadel: ['#244a3c', '#3a6656'], frucht: null, acker: null,
    blumen: null, sonne: ['#f4f1e1', '#e2dcc4'], wolke: ['#b4c4da', '#ffffff'], see: ['#a8c8e0', '#e4f0f9'] },
  { himmel: ['#79c6ee', '#acdcf5', '#dcf1fb'], huegel: ['#4c9a3f', '#6db64e', '#95cf68', '#c3e58e'], gras: '#2b6426', berg: ['#a3b2c9', '#6a7a96'], bergS: ['#8394b0', '#4f5c76'],
    laub: ['#e57a9c', '#f5afc4', '#ffe3ec'], licht: '#ffffff', nadel: ['#245e33', '#3a8048'], frucht: '#e2483d', acker: ['#e8d84a', '#b8dc6a', '#f6ee9a'],
    blumen: ['#e2483d', '#f7c93a', '#a48be0', '#ffffff', '#f08a2c'], sonne: ['#ffe27a', '#ffd23f', '#ffb627'], wolke: ['#c2d3e3', '#ffffff'], see: ['#5aa7d6', '#8fcdf0'] }
];
function malLandschaft(c, w, h, spec) {
  var r = lrng(spec.seed), st = groesse(spec.gr).st, D = [1, 2.2, 3.5, 5.5][st], thema = spec.seed % 5, T = LS[thema], pal = {}, i, k, j, x, S = Math.min(w, h);
  var winter = thema === 3, abend = thema === 1, herbst = thema === 2, fruehling = thema === 4;
  function F(col) { pal[col] = 1; c.fillStyle = col; }
  function anzahl(basis, proD) { return Math.max(0, Math.round(basis + proD * D * (0.8 + r() * 0.4))); }
  /* Dinge gleicher Art bekommen Abstand – sonst verschmelzen gleichfarbige Nachbarn zu einem großen Klecks */
  var belegt = [];
  function frei(px, py, rad, art) {
    for (var q = 0; q < belegt.length; q++) { var b = belegt[q]; if (b[3] === art && Math.abs(b[0] - px) < (b[2] + rad) && Math.abs(b[1] - py) < (b[2] + rad) && Math.hypot(b[0] - px, b[1] - py) < (b[2] + rad) * 0.9) return false; }
    belegt.push([px, py, rad, art]); return true;
  }
  var hor = h * (0.36 + r() * 0.1);
  /* Himmel in welligen Bändern */
  F(T.himmel[0]); c.fillRect(0, 0, w, h);
  for (i = 1; i < T.himmel.length; i++) {
    var yb = hor * i / T.himmel.length, amp = h * 0.02 * (0.5 + r()), ph = r() * TAU, fr = 1 + r() * 2;
    F(T.himmel[i]); c.beginPath(); c.moveTo(0, h);
    for (x = 0; x <= w + 1; x += w / 40) c.lineTo(x, yb + Math.sin(x / w * TAU * fr + ph) * amp);
    c.lineTo(w, h); c.closePath(); c.fill();
  }
  if (abend) { F('#fff3b0'); for (k = anzahl(2, 3); k > 0; k--) { var stx = r() * w, sty = r() * hor * 0.4, str = S * 0.012 + 4; if (frei(stx, sty, str * 2, 'stern')) stern(c, stx, sty, str, 4); } }
  /* Sonne oder Wintermond */
  var sx = w * (0.12 + r() * 0.76), sy = hor * (0.25 + r() * 0.3), sr = S * (0.06 + r() * 0.035);
  belegt.push([sx, sy, sr * 2.3, 'wolke']);
  if (winter) { F(T.sonne[0]); kreis(c, sx, sy, sr); F(T.sonne[1]); kreis(c, sx + sr * 0.3, sy - sr * 0.2, sr * 0.25); kreis(c, sx - sr * 0.35, sy + sr * 0.25, sr * 0.18); }
  else {
    if (st >= 1) { F(T.sonne[0]); var nS = 8 + st * 4; for (k = 0; k < nS; k++) { var aa = k / nS * TAU; vieleck(c, [sx + Math.cos(aa - 0.12) * sr * 1.25, sy + Math.sin(aa - 0.12) * sr * 1.25, sx + Math.cos(aa) * sr * (1.9 + (k % 2) * 0.4), sy + Math.sin(aa) * sr * (1.9 + (k % 2) * 0.4), sx + Math.cos(aa + 0.12) * sr * 1.25, sy + Math.sin(aa + 0.12) * sr * 1.25]); } }
    F(T.sonne[1]); kreis(c, sx, sy, sr * 1.15); F(T.sonne[2]); kreis(c, sx, sy, sr * 0.85);
    if (st >= 2) { F(T.sonne[1]); kreis(c, sx, sy, sr * 0.45); }
  }
  /* Wolken (nie vor der Sonne) */
  for (k = anzahl(1, 0.9); k > 0; k--) {
    var wx = r() * w, wy = hor * (0.12 + r() * 0.45), wr = S * (0.03 + r() * 0.025), teile = 3 + Math.floor(r() * 3);
    if (!frei(wx, wy, wr * teile * 0.6, 'wolke')) continue;
    F(T.wolke[0]); for (i = 0; i < teile; i++) kreis(c, wx + (i - teile / 2) * wr * 1.1, wy + wr * 0.35, wr * (0.8 + r() * 0.4));
    F(T.wolke[1]); for (i = 0; i < teile; i++) kreis(c, wx + (i - teile / 2) * wr * 1.1, wy - (i % 2) * wr * 0.3, wr * (0.75 + r() * 0.4));
  }
  /* Berge mit Schattenseite und Schneekappe */
  for (k = 0; k < 2; k++) {
    var by = hor + h * 0.035 * k, pk = [], nP = anzahl(3, 1.3), fuss = by + h * 0.15;
    for (i = 0; i <= nP; i++) pk.push(i * w / nP + ((i > 0 && i < nP) ? (r() - 0.5) * w / nP * 0.5 : 0), by - h * (0.06 + r() * 0.16) * (k ? 0.75 : 1));
    F(T.berg[k]); c.beginPath(); c.moveTo(0, fuss); for (i = 0; i < pk.length; i += 2) c.lineTo(pk[i], pk[i + 1]); c.lineTo(w, fuss); c.closePath(); c.fill();
    for (i = 2; i < pk.length - 2; i += 2) {
      var px = pk[i], py = pk[i + 1], lx = pk[i - 2], ly = pk[i - 1], rx = pk[i + 2], ry = pk[i + 3];
      if (py >= ly || py >= ry) continue;   /* nur echte Gipfel */
      if (st >= 1) { F(T.bergS[k]); vieleck(c, [px, py, rx, ry, rx, fuss, px + (rx - px) * 0.25, fuss]); }
      if (!abend && by - py > h * 0.09) {
        var t1 = 0.28 + r() * 0.1, L1x = px + (lx - px) * t1, L1y = py + (ly - py) * t1, R1x = px + (rx - px) * t1, R1y = py + (ry - py) * t1, tief = Math.max(L1y, R1y);
        F('#ffffff'); vieleck(c, [px, py, L1x, L1y, L1x + (R1x - L1x) * 0.33, tief - (by - py) * 0.04, L1x + (R1x - L1x) * 0.66, tief + (by - py) * 0.05, R1x, R1y]);
      }
    }
  }
  /* Hügel von hinten nach vorn; auf jedem Hügel stehen seine Bäume, Häuser und Büsche */
  var nH = 3 + (st >= 2 ? 1 : 0) + (st >= 3 ? 1 : 0), boden = [];
  for (k = 0; k < nH; k++) boden.push([hor + (h - hor) * (0.1 + k * 0.8 / nH), h * (0.022 + r() * 0.035), r() * TAU, 0.6 + r() * 1.2]);
  function bodenY(xx, kk) { var b = boden[kk]; return b[0] + Math.sin(xx / w * TAU * b[3] + b[2]) * b[1]; }
  function huegelPfad(kk) { c.beginPath(); c.moveTo(0, h + 2); for (var xx = 0; xx <= w + 1; xx += w / 60) c.lineTo(xx, bodenY(xx, kk)); c.lineTo(w, h + 2); c.closePath(); }
  var dinge = [], gruenLaub = ['#24502d', '#357040', '#4b8f55'];
  function baum(kk) {
    var bx, bs, q;
    for (q = 0; q < 6; q++) { bx = r() * w; bs = S * (0.045 + kk * 0.02 + r() * 0.025); if (frei(bx, bodenY(bx, kk) - bs * 1.2, bs * 0.8, 'baum')) break; }
    if (q === 6) return;
    var nadel = winter ? r() < 0.75 : r() < 0.4, laub = (fruehling && r() < 0.5) ? gruenLaub : T.laub, frucht = st >= 2 && T.frucht && !nadel && r() < 0.6, fp = [];
    for (q = 0; q < 4; q++) fp.push((r() - 0.5) * 1.1, 0.85 + r() * 0.8);
    dinge.push({ k: kk, y: bodenY(bx, kk), mal: function () {
      var byy = bodenY(bx, kk) + bs * 0.1, q2;
      F('#7a5230'); c.fillRect(bx - bs * 0.1, byy - bs * 0.65, bs * 0.2, bs * 0.7);
      if (nadel) {
        var stufen = st >= 2 ? 4 : 3;
        for (q2 = 0; q2 < stufen; q2++) { F(T.nadel[q2 % 2]); vieleck(c, [bx - bs * (0.8 - q2 * 0.14), byy - bs * (0.45 + q2 * 0.4), bx, byy - bs * (1.25 + q2 * 0.4), bx + bs * (0.8 - q2 * 0.14), byy - bs * (0.45 + q2 * 0.4)]); }
        if (winter) { F('#ffffff'); vieleck(c, [bx - bs * 0.22, byy - bs * (0.98 + stufen * 0.4), bx, byy - bs * (1.25 + (stufen - 1) * 0.4), bx + bs * 0.22, byy - bs * (0.98 + stufen * 0.4)]); }
      } else {
        for (q2 = 0; q2 < 5; q2++) { F(laub[q2 % 3]); kreis(c, bx + (q2 - 2) * bs * 0.3, byy - bs * (1.0 + (q2 % 2) * 0.32), bs * 0.42); }
        F(laub[1]); kreis(c, bx, byy - bs * 1.5, bs * 0.48);
        if (st >= 1) { F(T.licht); kreis(c, bx - bs * 0.2, byy - bs * 1.62, bs * 0.16); kreis(c, bx + bs * 0.32, byy - bs * 1.18, bs * 0.12); }
        if (frucht) { F(T.frucht); for (q2 = 0; q2 < 8; q2 += 2) kreis(c, bx + fp[q2] * bs, byy - bs * fp[q2 + 1], bs * 0.075); }
      }
    } });
  }
  function busch(kk) {
    var bx, bs, q;
    for (q = 0; q < 5; q++) { bx = r() * w; bs = S * (0.03 + kk * 0.012 + r() * 0.02); if (frei(bx, bodenY(bx, kk) - bs * 0.5, bs * 1.1, 'baum')) break; }
    if (q === 5) return;
    var beeren = st >= 2 && T.frucht && r() < 0.5, laub = (fruehling && r() < 0.5) ? gruenLaub : T.laub;
    dinge.push({ k: kk, y: bodenY(bx, kk) + 0.5, mal: function () {
      var byy = bodenY(bx, kk) + bs * 0.25;
      F(laub[0]); kreis(c, bx - bs * 0.55, byy - bs * 0.45, bs * 0.55); kreis(c, bx + bs * 0.55, byy - bs * 0.45, bs * 0.55);
      F(laub[2]); kreis(c, bx, byy - bs * 0.7, bs * 0.62);
      if (beeren) { F(T.frucht); kreis(c, bx - bs * 0.25, byy - bs * 0.75, bs * 0.12); kreis(c, bx + bs * 0.3, byy - bs * 0.55, bs * 0.12); }
    } });
  }
  function haus(kk) {
    var hx = w * (0.1 + r() * 0.8), hb = S * (0.1 + kk * 0.025 + st * 0.006), wand = ['#f3d9b1', '#e8c39e', '#f6e6c8', '#d9a066', '#f2f0e6'][Math.floor(r() * 5)],
      dach = ['#b5452f', '#8c3b2a', '#6b4b3a', '#c0623a'][Math.floor(r() * 4)], dach2 = ['#d9704f', '#a8523c', '#8a6450', '#e08a58'][Math.floor(r() * 4)];
    belegt.push([hx, bodenY(hx, kk) - hb * 0.6, hb * 0.75, 'baum']);
    dinge.push({ k: kk, y: bodenY(hx, kk) + 0.3, mal: function () {
      var hy = bodenY(hx, kk) + hb * 0.06;
      if (st >= 1) { F('#7a5230'); c.fillRect(hx + hb * 0.22, hy - hb * 1.12, hb * 0.12, hb * 0.3); }
      F(wand); c.fillRect(hx - hb / 2, hy - hb * 0.75, hb, hb * 0.8);
      F(dach); vieleck(c, [hx - hb * 0.62, hy - hb * 0.72, hx, hy - hb * 1.22, hx + hb * 0.62, hy - hb * 0.72]);
      if (winter) { F('#ffffff'); vieleck(c, [hx - hb * 0.62, hy - hb * 0.72, hx, hy - hb * 1.22, hx + hb * 0.62, hy - hb * 0.72, hx + hb * 0.5, hy - hb * 0.8, hx, hy - hb * 1.1, hx - hb * 0.5, hy - hb * 0.8]); }
      else if (st >= 2) {
        F(dach2);
        [[0.22, 0.38], [0.58, 0.72]].forEach(function (b) {
          var y1 = hy - hb * 0.72 - b[0] * hb * 0.5, y2 = hy - hb * 0.72 - b[1] * hb * 0.5, w1 = hb * 0.62 * (1 - b[0]), w2 = hb * 0.62 * (1 - b[1]);
          vieleck(c, [hx - w1, y1, hx + w1, y1, hx + w2, y2, hx - w2, y2]);
        });
      }
      F('#5a3620'); c.fillRect(hx - hb * 0.1, hy - hb * 0.38, hb * 0.2, hb * 0.43);
      F(abend ? '#ffd65a' : '#9ed3f0'); c.fillRect(hx - hb * 0.4, hy - hb * 0.6, hb * 0.2, hb * 0.18); c.fillRect(hx + hb * 0.2, hy - hb * 0.6, hb * 0.2, hb * 0.18);
      if (st >= 3) kreis(c, hx, hy - hb * 0.9, hb * 0.07);
    } });
  }
  var nB = anzahl(3, 3.2), nBu = anzahl(1, 2), nHaus = st >= 3 ? 2 + (r() < 0.5 ? 1 : 0) : st >= 2 ? 1 + (r() < 0.5 ? 1 : 0) : (r() < 0.65 ? 1 : 0), mitSee = r() < 0.5;
  for (j = 0; j < nHaus; j++) haus(Math.min(1 + j, nH - 2));
  if (st >= 2) {   /* Gartenzaun: Pfosten vor zwei Latten, schön viele kleine Felder */
    var zk = nH - 2, zx0 = w * (0.04 + r() * 0.4), zl = w * (0.3 + r() * 0.25), zp = Math.max(6, S * 0.012), zh = S * 0.065, zab = zp * 3.2;
    var holz = winter ? ['#7a5a3a', '#5e4128'] : ['#efe6d6', '#b9ad98'];
    dinge.push({ k: zk, y: 1e9, mal: function () {
      var n = Math.floor(zl / zab), q, xx, yy, oben = [], unten = [], lt;
      F(holz[1]);
      for (lt = 0; lt < 2; lt++) {
        oben = []; unten = [];
        for (q = 0; q <= n * 2; q++) { xx = zx0 + q * zab / 2; yy = bodenY(xx, zk) + h * 0.012 - zh * (0.32 + lt * 0.36); oben.push(xx, yy); unten.unshift(xx, yy + zp * 0.95); }
        vieleck(c, oben.concat(unten));   /* unten ist schon rückwärts (unshift) – so schließt sich der Streifen */
      }
      F(holz[0]);
      for (q = 0; q <= n; q++) { xx = zx0 + q * zab; yy = bodenY(xx, zk) + h * 0.012; vieleck(c, [xx - zp / 2, yy, xx - zp / 2, yy - zh, xx, yy - zh - zp * 0.7, xx + zp / 2, yy - zh, xx + zp / 2, yy]); }
    } });
  }
  for (j = 0; j < nB; j++) baum(Math.floor(r() * (nH - 1)));
  for (j = 0; j < nBu; j++) busch(1 + Math.floor(r() * (nH - 1)));
  dinge.sort(function (a, b) { return a.k - b.k || a.y - b.y; });
  var di = 0, ackerHuegel = st >= 1 ? [1, 2] : [1];
  for (k = 0; k < nH; k++) {
    F(T.huegel[k % 4]); huegelPfad(k); c.fill();
    if (T.acker && ackerHuegel.indexOf(k) >= 0) {
      /* Äcker: schräge Streifen auf dem Hügel */
      var nSt = anzahl(3, 2.5), schr = (r() - 0.5) * w * 0.6, sb = w * 1.6 / nSt;
      c.save(); huegelPfad(k); c.clip();
      for (j = 0; j < nSt; j++) {
        if (j % 3 === 2) continue;
        F(T.acker[j % 3]); var xa = -w * 0.3 + j * sb;
        vieleck(c, [xa, bodenY(0, k) - h * 0.1, xa + sb, bodenY(0, k) - h * 0.1, xa + sb + schr, h + 2, xa + schr, h + 2]);
      }
      c.restore();
    }
    if (k === 1 && mitSee) {
      var lx2 = w * (0.2 + r() * 0.5), ly2 = bodenY(lx2, 1) + (h - hor) * 0.1, lw = w * (0.16 + r() * 0.12), lh = (h - hor) * 0.11;
      F(T.see[0]); c.beginPath(); c.ellipse(lx2, ly2, lw, lh, 0, 0, TAU); c.fill();
      F(T.see[1]); for (i = 0; i < 2 + st * 2; i++) { c.beginPath(); c.ellipse(lx2 + (r() - 0.5) * lw * 1.1, ly2 + (r() - 0.5) * lh * 0.9, lw * (0.12 + r() * 0.16), Math.max(lh * 0.1, 4), 0, 0, TAU); c.fill(); }
    }
    if (k >= 1 && k < nH - 1 && T.blumen && st >= 1) {   /* kleine Blumen auf der Wiese weiter hinten */
      for (j = anzahl(0, 3); j > 0; j--) { var mx0 = r() * w, my0 = bodenY(mx0, k) + (bodenY(mx0, k + 1) - bodenY(mx0, k)) * (0.25 + r() * 0.5), ms0 = S * 0.011 + 2;
        if (frei(mx0, my0, ms0 * 2.2, 'blume')) bluemchen(c, mx0, my0, ms0, T.blumen[j % T.blumen.length], '#ffd23f'); }
    }
    while (di < dinge.length && dinge[di].k === k) dinge[di++].mal();
  }
  /* vorne: Steine, Grasbüschel, Blumen – und je nach Jahreszeit etwas Besonderes */
  var vorn = nH - 1;
  function vornY(f) { var xx = r() * w, yy = bodenY(xx, vorn); return [xx, yy + (h - yy) * (0.12 + f * r())]; }
  for (k = anzahl(1, 1.2); k > 0; k--) { var sp = vornY(0.8), ss = S * (0.018 + r() * 0.02); if (!frei(sp[0], sp[1], ss * 1.6, 'stein')) continue; F('#9a958c'); c.beginPath(); c.ellipse(sp[0], sp[1], ss * 1.4, ss, 0, 0, TAU); c.fill(); F('#c9c4ba'); c.beginPath(); c.ellipse(sp[0] - ss * 0.35, sp[1] - ss * 0.3, ss * 0.6, ss * 0.38, 0, 0, TAU); c.fill(); }
  if (T.gras) for (k = anzahl(3, 4); k > 0; k--) { var gp = vornY(0.85), gs = S * (0.02 + r() * 0.015); if (!frei(gp[0], gp[1], gs, 'gras')) continue; F(T.gras); vieleck(c, [gp[0] - gs * 0.6, gp[1], gp[0] - gs * 0.7, gp[1] - gs * 1.3, gp[0] - gs * 0.15, gp[1] - gs * 0.2, gp[0], gp[1] - gs * 1.7, gp[0] + gs * 0.15, gp[1] - gs * 0.2, gp[0] + gs * 0.7, gp[1] - gs * 1.3, gp[0] + gs * 0.6, gp[1]]); }
  if (T.blumen) {
    var letzte = -1;
    for (k = anzahl(5, 7); k > 0; k--) {
      var bp = vornY(0.8), fr2 = S * (0.013 + r() * 0.012) * (bp[1] / h + 0.4), fi = Math.floor(r() * T.blumen.length);
      if (fi === letzte) fi = (fi + 1) % T.blumen.length;
      if (!frei(bp[0], bp[1], fr2 * 2.3, 'blume')) continue;
      bluemchen(c, bp[0], bp[1], fr2 * 1.6, T.blumen[fi], '#ffd23f'); letzte = fi;
    }
    for (i = 0; i < T.blumen.length; i++) pal[T.blumen[i]] = 1;
    pal['#ffd23f'] = 1;
  }
  if (herbst) for (k = anzahl(1, 3); k > 0; k--) { var hp = vornY(0.85); if (!frei(hp[0], hp[1], S * 0.02, 'blatt')) continue; F(T.laub[Math.floor(r() * 3)]); c.beginPath(); c.ellipse(hp[0], hp[1], S * 0.016, S * 0.008 + 2, r() * Math.PI, 0, TAU); c.fill(); }
  if (fruehling && st >= 1) for (k = anzahl(0, 0.8); k > 0; k--) { var fx = r() * w, fy = hor + (h - hor) * r() * 0.7, fs = S * 0.02, ff = ['#f58fb0', '#a48be0', '#f7c93a', '#f08a2c'][Math.floor(r() * 4)]; F(ff); kreis(c, fx - fs * 0.6, fy - fs * 0.4, fs * 0.65); kreis(c, fx + fs * 0.6, fy - fs * 0.4, fs * 0.65); F('#5b3a29'); c.fillRect(fx - fs * 0.15, fy - fs * 0.9, fs * 0.3, fs * 1.3); }
  if (winter && st >= 1 && r() < 0.8) {
    var mx = w * (0.15 + r() * 0.7), my = bodenY(mx, vorn) + (h - bodenY(mx, vorn)) * 0.55, ms = S * 0.05;
    F('#ffffff'); kreis(c, mx, my, ms); kreis(c, mx, my - ms * 1.5, ms * 0.72);
    F('#d3dff0'); kreis(c, mx + ms * 0.35, my + ms * 0.2, ms * 0.45);
    F('#ffffff'); kreis(c, mx, my - ms * 2.55, ms * 0.5);
    F('#e2483d'); c.fillRect(mx - ms * 0.55, my - ms * 2.12, ms * 1.1, ms * 0.22);
    F('#2b2b2b'); c.fillRect(mx - ms * 0.55, my - ms * 3.0, ms * 1.1, ms * 0.12); c.fillRect(mx - ms * 0.35, my - ms * 3.55, ms * 0.7, ms * 0.6);
    F('#f08a2c'); vieleck(c, [mx, my - ms * 2.6, mx + ms * 0.7, my - ms * 2.5, mx, my - ms * 2.42]);
  }
  for (i = 0; i < gruenLaub.length; i++) if (fruehling) pal[gruenLaub[i]] = 1;
  return { pal: Object.keys(pal) };
}

/* ---- 🐾 Tiere & Blumen (große Bildzeichen mit Schmuckrand) ---- */
var MOTIVE = [['🐶', 'Hund'], ['🐕', 'Hund'], ['🐩', 'Pudel'], ['🐱', 'Katze'], ['🦊', 'Fuchs'], ['🦉', 'Eule'], ['🦋', 'Schmetterling'], ['🐞', 'Marienkäfer'],
  ['🐝', 'Biene'], ['🐢', 'Schildkröte'], ['🐠', 'Fisch'], ['🐬', 'Delfin'], ['🦜', 'Papagei'], ['🐸', 'Frosch'], ['🐰', 'Hase'], ['🐻', 'Bär'],
  ['🐼', 'Panda'], ['🦁', 'Löwe'], ['🐯', 'Tiger'], ['🦄', 'Einhorn'], ['🐴', 'Pferd'], ['🐮', 'Kuh'], ['🐷', 'Schwein'], ['🐔', 'Huhn'],
  ['🦆', 'Ente'], ['🐧', 'Pinguin'], ['🦚', 'Pfau'], ['🦩', 'Flamingo'], ['🐿️', 'Eichhörnchen'], ['🦔', 'Igel'], ['🐑', 'Schaf'], ['🐘', 'Elefant'],
  ['🌻', 'Sonnenblume'], ['🌷', 'Tulpe'], ['🌹', 'Rose'], ['🌺', 'Hibiskus'], ['🌸', 'Kirschblüte'], ['🌼', 'Blüte'], ['🍄', 'Pilz'], ['🍓', 'Erdbeere'],
  ['🍒', 'Kirschen'], ['🍎', 'Apfel'], ['🍉', 'Melone'], ['🍋', 'Zitrone'], ['🍍', 'Ananas'], ['🌵', 'Kaktus'], ['🌳', 'Baum'], ['🏡', 'Häuschen'],
  ['⛵', 'Segelboot'], ['🎈', 'Luftballon'], ['☕', 'Kaffee'], ['🧁', 'Törtchen'], ['🍰', 'Kuchen'], ['🐳', 'Wal'], ['🐙', 'Krake'], ['🦢', 'Schwan']];
var EMOJI_SCHRIFT = '"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji","Segoe UI Symbol",sans-serif';
function malMotiv(c, w, h, spec) {
  var r = lrng(spec.seed), st = groesse(spec.gr).st, D = DICHTE[st], dicht = Math.pow(D, 0.65), S = Math.min(w, h), m = MOTIVE[spec.m % MOTIVE.length], i, k, x, y, s;
  var bgp = harmonie(r, 4, true).map(function (x) { var L = labVon(x); return ausLab(Math.max(L[0], 80), L[1] * 0.6, L[2] * 0.6); });
  var akz = harmonie(r, 3, false), art = Math.floor(r() * 4), cx = w / 2, cy = h / 2, rb = S * 0.06;
  c.fillStyle = bgp[0]; c.fillRect(0, 0, w, h);
  /* Hintergrund-Muster: je größer das Bild, desto feiner */
  if (art === 0) { var nS = Math.round(10 * dicht) * 2; for (k = 0; k < nS; k += 2) { c.fillStyle = bgp[1 + (k / 2) % 2]; var a0 = k / nS * TAU; vieleck(c, [cx, cy, cx + Math.cos(a0) * S * 2, cy + Math.sin(a0) * S * 2, cx + Math.cos(a0 + TAU / nS) * S * 2, cy + Math.sin(a0 + TAU / nS) * S * 2]); } }
  else if (art === 1) {   /* Zielscheibe: Ringe, außen in Stücke geteilt */
    var nR = Math.round(4 * dicht), RR = Math.max(w, h) * 0.75, seg0 = S * 0.42 / dicht;
    for (k = nR; k >= 1; k--) {
      var rk = RR * k / nR, nSeg = k > 1 ? Math.max(6, Math.round(TAU * rk / seg0 / 2) * 2) : 1;
      c.fillStyle = bgp[k % 3]; kreis(c, cx, cy, rk);
      if (nSeg > 1) { c.fillStyle = bgp[(k + 1) % 3]; for (i = 0; i < nSeg; i += 2) { var a1 = i * TAU / nSeg + k * 0.3, a2 = a1 + TAU / nSeg; c.beginPath(); c.moveTo(cx + Math.cos(a1) * RR * (k - 1) / nR, cy + Math.sin(a1) * RR * (k - 1) / nR); c.arc(cx, cy, rk, a1, a2); c.arc(cx, cy, RR * (k - 1) / nR, a2, a1, true); c.closePath(); c.fill(); } }
    }
  }
  else if (art === 2) { var g = S / (3 * dicht + 1); for (i = 0; i * g < h + g; i++) for (k = 0; k * g < w + g; k++) if ((i + k) % 2) { c.fillStyle = bgp[1 + ((i >> 1) + (k >> 1)) % 2]; c.fillRect(k * g, i * g, g, g); } }
  else { var g2 = S / (2.5 * dicht + 1); for (i = 0; i * g2 < h + g2; i++) for (k = 0; k * g2 < w + g2; k++) { c.fillStyle = bgp[1 + (i + k) % 3]; kreis(c, k * g2 + (i % 2) * g2 / 2, i * g2, g2 * 0.3); } }
  /* Streu-Schmuck: Herzen, Sterne, Blümchen */
  if (st >= 1) for (k = Math.round(4 + D * 5); k > 0; k--) {
    x = rb * 1.5 + r() * (w - rb * 3); y = rb * 1.5 + r() * (h - rb * 3); s = S * (0.022 + r() * 0.016); i = Math.floor(r() * 3);
    if (i === 0) { c.fillStyle = akz[0]; herz(c, x, y, s); } else if (i === 1) { c.fillStyle = akz[1]; stern(c, x, y, s * 1.2, 5); } else bluemchen(c, x, y, s * 1.3, akz[2], bgp[3]);
  }
  /* Rahmen, ab „Mittel“ mit Zacken */
  c.fillStyle = bgp[3]; c.fillRect(0, 0, w, rb); c.fillRect(0, h - rb, w, rb); c.fillRect(0, 0, rb, h); c.fillRect(w - rb, 0, rb, h);
  if (st >= 1) {
    var nx = Math.max(4, Math.round((w - 2 * rb) / (rb * 1.25))), ny = Math.max(3, Math.round((h - 2 * rb) / (rb * 1.25))), sx = (w - 2 * rb) / nx, sy2 = (h - 2 * rb) / ny;
    c.fillStyle = akz[0];
    for (k = 0; k < nx; k++) { x = rb + k * sx; vieleck(c, [x, rb, x + sx, rb, x + sx / 2, rb * 0.22]); vieleck(c, [x, h - rb, x + sx, h - rb, x + sx / 2, h - rb * 0.22]); }
    for (k = 0; k < ny; k++) { y = rb + k * sy2; vieleck(c, [rb, y, rb, y + sy2, rb * 0.22, y + sy2 / 2]); vieleck(c, [w - rb, y, w - rb, y + sy2, w - rb * 0.22, y + sy2 / 2]); }
    c.fillStyle = akz[1]; c.fillRect(0, 0, rb, rb); c.fillRect(w - rb, 0, rb, rb); c.fillRect(0, h - rb, rb, rb); c.fillRect(w - rb, h - rb, rb, rb);
  } else {
    c.fillStyle = akz[0]; c.fillRect(rb, rb, w - 2 * rb, rb * 0.45); c.fillRect(rb, h - rb * 1.45, w - 2 * rb, rb * 0.45); c.fillRect(rb, rb, rb * 0.45, h - 2 * rb); c.fillRect(w - rb * 1.45, rb, rb * 0.45, h - 2 * rb);
  }
  c.textAlign = 'center'; c.textBaseline = 'middle';
  /* kleine Begleiter ringsherum */
  if (st >= 1) {
    var kl = [0, 4, 8, 12][st], ks = S * (st >= 3 ? 0.12 : 0.15);
    c.font = Math.round(ks) + 'px ' + EMOJI_SCHRIFT;
    for (k = 0; k < kl; k++) {
      var aa = k / kl * TAU + 0.4, ex = cx + Math.cos(aa) * (w / 2 - rb * 1.6 - ks * 0.55), ey = cy + Math.sin(aa) * (h / 2 - rb * 1.6 - ks * 0.55);
      c.fillText(MOTIVE[(spec.m + 7 + k * 5) % MOTIVE.length][0], ex, ey);
    }
  }
  c.font = Math.round(S * (st >= 1 ? 0.5 : 0.62)) + 'px ' + EMOJI_SCHRIFT;
  c.fillText(m[0], cx, cy + S * 0.03);
  return { K: [10, 15, 20, 26][st] };
}
/* Kann das Gerät Bildzeichen malen? (sonst bleibt die Sorte weg) */
var emojiOk = null;
function emojiGeht() {
  if (emojiOk !== null) return emojiOk;
  try {
    var c = mkCanvas(40, 40), x = c.getContext('2d'), d, i, bunt = 0;
    x.font = '32px ' + EMOJI_SCHRIFT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🐶', 20, 21);
    d = x.getImageData(0, 0, 40, 40).data;
    for (i = 0; i < d.length; i += 4) if (d[i + 3] > 100 && (Math.abs(d[i] - d[i + 1]) > 30 || Math.abs(d[i + 1] - d[i + 2]) > 30)) bunt++;
    emojiOk = bunt > 40;
  } catch (e) { emojiOk = false; }
  return emojiOk;
}

/* ---- 🪟 Glasfenster: Mosaik aus Glasstücken, die Farben ergeben ein Bild ---- */
function quelleGlas(spec, w, h) {
  var r = lrng(spec.seed), st = groesse(spec.gr).st, anz = [80, 250, 500, 1050][st], z = Math.sqrt(w * h / anz), gw = Math.ceil(w / z), gh = Math.ceil(h / z);
  var pts = [], i, k, x, y;
  for (i = 0; i < gh; i++) for (k = 0; k < gw; k++) pts.push((k + 0.15 + r() * 0.7) * z, (i + 0.15 + r() * 0.7) * z);
  /* Motiv klein vormalen: Hintergrund in Ringen, in der Mitte ein Bildzeichen oder eine Sonne */
  var mw = Math.max(40, Math.round(w / 6)), mh = Math.max(30, Math.round(h / 6)), mc = mkCanvas(mw, mh), m = mc.getContext('2d'), pal = harmonie(r, 6 + st * 2, false);
  for (k = 5; k >= 1; k--) { m.fillStyle = pal[k % pal.length]; kreis(m, mw / 2, mh / 2, Math.max(mw, mh) * 0.8 * k / 5); }
  if (emojiGeht() && r() < 0.75) {
    m.font = Math.round(Math.min(mw, mh) * 0.7) + 'px ' + EMOJI_SCHRIFT; m.textAlign = 'center'; m.textBaseline = 'middle';
    m.fillText(MOTIVE[spec.seed % MOTIVE.length][0], mw / 2, mh / 2 + Math.min(mw, mh) * 0.03);
  } else {
    m.fillStyle = pal[0]; for (k = 0; k < 12; k++) { var a = k / 12 * TAU; vieleck(m, [mw / 2, mh / 2, mw / 2 + Math.cos(a - 0.15) * mw, mh / 2 + Math.sin(a - 0.15) * mw, mw / 2 + Math.cos(a + 0.15) * mw, mh / 2 + Math.sin(a + 0.15) * mw]); }
    m.fillStyle = pal[1]; kreis(m, mw / 2, mh / 2, Math.min(mw, mh) * 0.22);
  }
  var md = m.getImageData(0, 0, mw, mh).data, km = quantKMeans(md, mw * mh, 6 + st * 2, spec.seed), farbe = [];
  for (i = 0; i < pts.length / 2; i++) { x = clamp(Math.floor(pts[2 * i] / w * mw), 0, mw - 1); y = clamp(Math.floor(pts[2 * i + 1] / h * mh), 0, mh - 1); farbe.push(km.q[y * mw + x]); }
  /* jeder Bildpunkt gehört zum nächsten Punkt (die Punkte liegen in einem Gitter – es reicht, die Nachbarzellen zu prüfen) */
  var lab = new Int32Array(w * h), best, bd, dd, gx, gy, jx, jy, q;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    gx = Math.floor(x / z); gy = Math.floor(y / z); best = 0; bd = 1e18;
    for (jy = gy - 1; jy <= gy + 1; jy++) { if (jy < 0 || jy >= gh) continue; for (jx = gx - 1; jx <= gx + 1; jx++) { if (jx < 0 || jx >= gw) continue; q = jy * gw + jx; dd = (pts[2 * q] - x) * (pts[2 * q] - x) + (pts[2 * q + 1] - y) * (pts[2 * q + 1] - y); if (dd < bd) { bd = dd; best = q; } } }
    lab[y * w + x] = best;
  }
  return { w: w, h: h, lab: lab, n: pts.length / 2, farbe: farbe, pal: km.pal, linien: 'immer', blei: true };
}

/* ---- 🧵 Patchwork: Flickendecke aus klassischen Quilt-Mustern ---- */
var QUILT = ['neun', 'dreieck', 'stern', 'blockhaus', 'windrad', 'kreuz', 'gaense'];
function quiltTeil(typ, u, v, ringe) {   /* welches Stück des Blocks liegt bei (u, v) – und ist es „hell“ (0), „dunkel“ (1) oder „Mitte“ (2)? */
  var i = Math.floor(u * 3), j = Math.floor(v * 3), fu = u * 3 - i, fv = v * 3 - j, k, s, d, a;
  if (typ === 'neun') return [i + j * 3, (i + j) % 2];
  if (typ === 'kreuz') return [i + j * 3, (i === 1 || j === 1) ? ((i === 1 && j === 1) ? 2 : 1) : 0];
  if (typ === 'dreieck') { i = Math.floor(u * 2); j = Math.floor(v * 2); fu = u * 2 - i; fv = v * 2 - j; s = ((i + j) % 2) ? (fu > fv ? 1 : 0) : (fu + fv > 1 ? 1 : 0); return [(i + j * 2) * 2 + s, s]; }
  if (typ === 'windrad') { i = Math.floor(u * 2); j = Math.floor(v * 2); fu = u * 2 - i; fv = v * 2 - j; s = (i === j) ? (fu > fv ? 1 : 0) : (fu + fv > 1 ? 1 : 0); if (i === 1 && j === 0) s = 1 - s; return [(i + j * 2) * 2 + s, s]; }
  if (typ === 'stern') {
    if ((i + j) % 2 === 0) return [i + j * 3, (i === 1 && j === 1) ? 2 : 0];   /* Ecken und Mitte */
    k = (fu > fv ? 1 : 0) + (fu + fv > 1 ? 2 : 0); d = (i === 1) ? (j === 0 ? 3 : 0) : (i === 0 ? 1 : 2);
    return [9 + (i + j * 3) * 4 + k, (k === d || (k ^ 3) === d) ? 1 : 0];
  }
  if (typ === 'gaense') { j = Math.floor(v * 4); fv = v * 4 - j; s = (fv < 1 - Math.abs(u - 0.5) * 2) ? 1 : 0; return [j * 2 + s, s]; }
  /* Blockhaus: Mitte, dann Streifen rundherum; zwei Seiten hell, zwei dunkel */
  d = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)); a = Math.min(ringe, Math.floor(d * 2 * (ringe + 0.5)));
  if (a === 0) return [0, 2];
  s = Math.abs(u - 0.5) >= Math.abs(v - 0.5) ? (u > 0.5 ? 1 : 3) : (v > 0.5 ? 2 : 0);
  return [a * 4 + s, (s === 0 || s === 3) ? 0 : 1];
}
function quellePatch(spec, w, h) {
  var r = lrng(spec.seed), st = groesse(spec.gr).st, bloecke = [9, 28, 56, 115][st], bs = Math.sqrt(w * h / bloecke), cols = Math.max(2, Math.round(w / bs)), rows = Math.max(2, Math.round(h / bs));
  var stoffe = harmonie(r, 8 + st * 2, true), creme = '#f7efdf', pal = [creme].concat(stoffe), lab = new Int32Array(w * h), farbe = [], key = new Map(), x, y, bi, bj, t, u, v, typ, f, k;
  var bl = [];
  for (bj = 0; bj < rows; bj++) for (bi = 0; bi < cols; bi++) {
    typ = QUILT[Math.floor(r() * QUILT.length)];
    bl.push({ typ: typ, hell: r() < 0.5 ? 0 : 1 + Math.floor(r() * stoffe.length), dunkel: 1 + Math.floor(r() * stoffe.length), mitte: 1 + Math.floor(r() * stoffe.length), ringe: 2 + Math.min(3, st) });
  }
  var bw = w / cols, bh = h / rows;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    bi = Math.min(cols - 1, Math.floor(x / bw)); bj = Math.min(rows - 1, Math.floor(y / bh)); u = (x + 0.5) / bw - bi; v = (y + 0.5) / bh - bj;
    var b = bl[bj * cols + bi]; t = quiltTeil(b.typ, u, v, b.ringe);
    k = (bj * cols + bi) * 128 + t[0]; f = key.get(k);
    if (f === undefined) { f = farbe.length; key.set(k, f); farbe.push(t[1] === 2 ? b.mitte : t[1] === 1 ? b.dunkel : b.hell); }
    lab[y * w + x] = f;
  }
  return { w: w, h: h, lab: lab, n: farbe.length, farbe: farbe, pal: pal, linien: 'immer' };
}

/* ---- Sorten und Namen ---- */
var SORTEN = [
  { id: 'mandala', name: '🌸 Mandalas', kurz: 'Mandala', asp: '1' },
  { id: 'landschaft', name: '🏞️ Landschaften', kurz: 'Landschaft' },
  { id: 'motiv', name: '🐾 Tiere & Blumen', kurz: 'Tiere & Blumen', emoji: true },
  { id: 'glas', name: '🪟 Glasfenster', kurz: 'Glasfenster' },
  { id: 'patch', name: '🧵 Patchwork', kurz: 'Patchwork' }
];
function sorte(id) { for (var i = 0; i < SORTEN.length; i++) if (SORTEN[i].id === id) return SORTEN[i]; return SORTEN[0]; }
function bildSpec(typ, nr, asp) {
  var s = sorte(typ), seed = hashText(typ + ':' + nr), sp = { typ: typ, nr: nr, seed: seed, asp: s.asp || asp };
  if (typ === 'motiv') sp.m = nr % MOTIVE.length;
  return sp;
}
function bildName(sp) {
  if (sp.typ === 'foto') return sp.name || 'Mein Foto';
  if (sp.typ === 'landschaft') return LANDSCHAFT_NAMEN[sp.seed % 5] + ' Nr. ' + sp.nr;
  if (sp.typ === 'motiv') return MOTIVE[sp.m % MOTIVE.length][1] + ' Nr. ' + sp.nr;
  return sorte(sp.typ).kurz + ' Nr. ' + sp.nr;
}
/* fertige Bildquelle für die Umwandlung (oder für die bunte Vorschau, wenn w/h klein sind) */
function quelleMalen(sp, w, h, fotoBild) {
  if (sp.typ === 'glas') return quelleGlas(sp, w, h);
  if (sp.typ === 'patch') return quellePatch(sp, w, h);
  var cv = mkCanvas(w, h), c = cv.getContext('2d'), info;
  if (sp.typ === 'foto') { c.imageSmoothingQuality = 'high'; c.drawImage(fotoBild, 0, 0, w, h); info = { K: sp.K || groesse(sp.gr).K }; }
  else if (sp.typ === 'mandala') info = malMandala(c, w, h, sp);
  else if (sp.typ === 'landschaft') info = malLandschaft(c, w, h, sp);
  else info = malMotiv(c, w, h, sp);
  return { w: w, h: h, d: c.getImageData(0, 0, w, h).data, pal: info.pal || null, K: info.K, cv: cv };
}
/* bunte Vorschau „so sieht es fertig aus“ */
function vorschauMalen(sp, cv, fotoBild, gr) {
  var m = masse('klein', sp.asp), f = Math.min(1, (gr || 300) / Math.max(m.w, m.h)), w = Math.round(m.w * f), h = Math.round(m.h * f), spk = {};
  for (var k in sp) spk[k] = sp[k];
  spk.gr = sp.gr || 'mittel';
  cv.width = w; cv.height = h;
  var x = cv.getContext('2d', { willReadFrequently: true }), Q = quelleMalen(spk, w, h, fotoBild), i, p;
  if (Q.cv) { x.drawImage(Q.cv, 0, 0); return; }
  var img = x.createImageData(w, h), d = img.data, rgb = Q.pal.map(hexRgb);
  for (p = 0; p < w * h; p++) {
    var c = rgb[Q.farbe[Q.lab[p]]], rand = (p % w < w - 1 && Q.lab[p] !== Q.lab[p + 1]) || (p + w < w * h && Q.lab[p] !== Q.lab[p + w]);
    i = p * 4; d[i] = rand ? 60 : c[0]; d[i + 1] = rand ? 50 : c[1]; d[i + 2] = rand ? 45 : c[2]; d[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
}

/* ================= Fotos und Flächenkarten sicher auf dem Gerät aufheben (Geräte-Datenbank) =================
   Schlüssel: „f…“ = eigenes Foto (Ausschnitt als JPEG), „k…“ = Flächenkarte eines Bildes (siehe karteVerpacken) */
var IDB = { db: null, mem: {} };
function idbOeffnen() {
  return new Promise(function (ok) {
    if (IDB.db) return ok(IDB.db);
    try {
      var rq = indexedDB.open('malen-bilder', 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore('bilder'); };
      rq.onsuccess = function () { IDB.db = rq.result; ok(IDB.db); };
      rq.onerror = function () { ok(null); };
    } catch (e) { ok(null); }
  });
}
function fotoAblegen(id, blob) {
  IDB.mem[id] = blob;
  return idbOeffnen().then(function (db) {
    if (!db) return false;
    return new Promise(function (ok) { try { var t = db.transaction('bilder', 'readwrite'); t.objectStore('bilder').put(blob, id); t.oncomplete = function () { ok(true); }; t.onerror = function () { ok(false); }; } catch (e) { ok(false); } });
  });
}
function fotoHolen(id) {
  if (IDB.mem[id]) return Promise.resolve(IDB.mem[id]);
  return idbOeffnen().then(function (db) {
    if (!db) return null;
    return new Promise(function (ok) { try { var rq = db.transaction('bilder').objectStore('bilder').get(id); rq.onsuccess = function () { ok(rq.result || null); }; rq.onerror = function () { ok(null); }; } catch (e) { ok(null); } });
  });
}
function fotoLoeschen(id) {
  delete IDB.mem[id];
  idbOeffnen().then(function (db) { if (db) try { db.transaction('bilder', 'readwrite').objectStore('bilder').delete(id); } catch (e) {} });
}
function idbSchluessel() {
  return idbOeffnen().then(function (db) {
    if (!db) return null;
    return new Promise(function (ok) { try { var rq = db.transaction('bilder').objectStore('bilder').getAllKeys(); rq.onsuccess = function () { ok(rq.result || []); }; rq.onerror = function () { ok(null); }; } catch (e) { ok(null); } });
  });
}
function bildAusBlob(blob) {
  return new Promise(function (ok, nein) {
    var url = URL.createObjectURL(blob), im = new Image();
    im.onload = function () { URL.revokeObjectURL(url); ok(im); };
    im.onerror = function () { URL.revokeObjectURL(url); nein(new Error('Bild')); };
    im.src = url;
  });
}
function b64Aus(u8) { var s = '', i; for (i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); }
function b64Ein(t) { try { var s = atob(t || ''), u = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; } catch (e) { return new Uint8Array(0); } }

/* ================= Aussehen ================= */
var CSS = '' +
  '.mz{position:absolute;inset:0;display:flex;flex-direction:column;background:#efe3cc;color:#4a2f1c;user-select:none;-webkit-user-select:none;overflow:hidden;font-size:17px;-webkit-touch-callout:none}' +
  '.mz button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
  '.mz-kopf{flex:none;display:flex;align-items:center;gap:8px;padding:6px 8px;background:#fff8ea;border-bottom:2px solid #dcc4a0}' +
  '.mz-k{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:48px;padding:0 14px;border-radius:14px;border:2px solid #b78d5e;background:#fffdf7;font-weight:800;font-size:17px;box-shadow:0 3px 0 #b78d5e;white-space:nowrap}' +
  '.mz-k:active{transform:translateY(2px);box-shadow:0 1px 0 #b78d5e}' +
  '.mz-k.mz-gold{background:linear-gradient(#ffd56b,#f5ac2f);border-color:#a8661c;box-shadow:0 3px 0 #a8661c;color:#3b2210}' +
  '.mz-k.mz-gruen{background:linear-gradient(#8fd46a,#5aae3c);border-color:#3c7f26;box-shadow:0 3px 0 #3c7f26;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.35)}' +
  '.mz-titel{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}' +
  '.mz-titel b{font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.mz-balken{position:relative;height:16px;border-radius:8px;background:#eadbc0;overflow:hidden}' +
  '.mz-balken i{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,#f6c445,#ee8a3c);border-radius:8px;transition:width .35s}' +
  '.mz-balken span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;color:#4a2f1c;white-space:nowrap}' +
  '.mz-feld{position:relative;flex:1 1 0;min-height:0}' +
  '.mz-cv{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:pointer}' +
  '.mz-wz{position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:8px;z-index:2}' +
  '.mz-w{width:62px;height:62px;border-radius:16px;border:2px solid #b78d5e;background:rgba(255,253,247,.94);box-shadow:0 3px 0 #b78d5e;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font-size:24px;line-height:1;font-weight:800}' +
  '.mz-w small{font-size:11px}' +
  '.mz-w:active{transform:translateY(2px);box-shadow:0 1px 0 #b78d5e}' +
  '.mz-unten{flex:none;display:flex;align-items:stretch;gap:8px;padding:8px 8px calc(8px + env(safe-area-inset-bottom));background:#fff8ea;border-top:2px solid #dcc4a0}' +
  '.mz-unten .mz-w{flex:none;align-self:center}' +
  '.mz-farben{flex:1;min-width:0;display:flex;gap:9px;overflow-x:auto;overflow-y:hidden;padding:7px 4px 8px;scrollbar-width:thin;overscroll-behavior:contain}' +
  '.mz-topf{flex:none;position:relative;width:var(--tw,70px);height:calc(var(--tw,70px) + 8px);border-radius:16px;border:3px solid rgba(0,0,0,.2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;box-shadow:0 3px 0 rgba(0,0,0,.28);transition:transform .15s}' +
  '.mz-topf b{font-size:calc(var(--tw,70px) * .4);line-height:1;font-weight:900}' +
  '.mz-topf small{font-size:12px;font-weight:800}' +
  '.mz-topf.mz-an{transform:translateY(-5px) scale(1.07);border-color:#2b190c;box-shadow:0 0 0 3px #fff,0 0 0 6px #2b190c,0 7px 12px rgba(0,0,0,.35)}' +
  '.mz-topf.mz-voll::after{content:"✓";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:calc(var(--tw,70px) * .62);font-weight:900;color:#fff;text-shadow:0 2px 5px rgba(0,0,0,.7)}' +
  '.mz-topf.mz-voll b,.mz-topf.mz-voll small{opacity:.2}' +
  '.mz-topf.mz-puls{animation:mzPuls .55s ease-in-out 3}' +
  '@keyframes mzPuls{50%{transform:translateY(-8px) scale(1.18)}}' +
  '.mz-ov{position:absolute;inset:0;z-index:20;background:rgba(62,40,22,.5);overflow-y:auto;padding:12px 10px 40px;-webkit-overflow-scrolling:touch}' +
  '.mz-karte{max-width:860px;margin:0 auto;background:#fffaf0;border-radius:22px;border:3px solid #b78d5e;box-shadow:0 10px 30px rgba(0,0,0,.35);padding:14px 14px 18px}' +
  '.mz-karte.mz-schmal{max-width:520px}' +
  '.mz-karte h2{margin:2px 0 10px;font-size:25px;text-align:center}' +
  '.mz-karte h3{margin:16px 4px 8px;font-size:20px}' +
  '.mz-leg{font-size:17px;line-height:1.45;margin:6px 2px}' +
  '.mz-reihe{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:12px 0 0}' +
  '.mz-reihe .mz-k{flex:1 1 200px}' +
  '.mz-gross{width:100%;min-height:62px;font-size:21px;margin-top:12px}' +
  '.mz-sorten{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:6px 0 12px}' +
  '.mz-sorte{min-height:54px;padding:0 16px;border-radius:27px;border:2px solid #b78d5e;background:#fff;font-weight:800;font-size:18px;box-shadow:0 3px 0 #b78d5e}' +
  '.mz-sorte.mz-an{background:linear-gradient(#ffd56b,#f5ac2f);border-color:#a8661c;box-shadow:0 3px 0 #a8661c}' +
  '.mz-raster{display:grid;grid-template-columns:repeat(auto-fill,minmax(var(--kw,160px),1fr));gap:12px}' +
  '.mz-bild{position:relative;border:3px solid #b78d5e;border-radius:16px;background:#fff;padding:6px;display:flex;flex-direction:column;gap:6px;align-items:stretch;font-weight:800;font-size:15px;box-shadow:0 3px 0 #b78d5e;text-align:center}' +
  '.mz-bild canvas,.mz-bild img{width:100%;height:auto;border-radius:10px;display:block;background:#f3ece0}' +
  '.mz-bild small{display:block;font-size:13px;opacity:.75}' +
  '.mz-weg{position:absolute;right:2px;top:2px;width:44px;height:44px;border-radius:50%;border:2px solid #b78d5e;background:#fffdf6;font-size:20px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 0 #b78d5e;z-index:1}' +
  '.mz-quer{display:flex;gap:12px;overflow-x:auto;padding:4px 2px 10px}' +
  '.mz-quer .mz-bild{flex:none;width:var(--kw,170px)}' +
  '.mz-wahl{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:8px 0}' +
  '.mz-wahl button{min-height:84px;border-radius:18px;border:3px solid #b78d5e;background:#fff;box-shadow:0 3px 0 #b78d5e;font-weight:900;font-size:21px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:8px}' +
  '.mz-wahl button small{font-size:14px;font-weight:700;opacity:.8}' +
  '.mz-wahl button.mz-an{background:linear-gradient(#fff1c4,#ffd56b);border-color:#a8661c}' +
  '.mz-wahl.mz-eins{grid-template-columns:1fr}' +
  '.mz-wahl button.mz-gw{flex-direction:row;justify-content:flex-start;text-align:left;gap:14px;min-height:76px;padding:8px 14px}' +
  '.mz-gw canvas{flex:none;width:104px;height:auto;border-radius:8px;background:#f3ece0;box-shadow:0 1px 3px rgba(0,0,0,.25)}' +
  '.mz-gw span{display:flex;flex-direction:column;gap:2px;font-size:22px}' +
  '.mz-wahl button.mz-gw small{font-size:16px;line-height:1.25}' +
  '.mz-chips{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:6px 0}' +
  '.mz-chips button{min-height:52px;min-width:90px;padding:0 14px;border-radius:14px;border:2px solid #b78d5e;background:#fff;font-weight:800;font-size:17px;box-shadow:0 3px 0 #b78d5e}' +
  '.mz-chips button.mz-an{background:linear-gradient(#ffd56b,#f5ac2f);border-color:#a8661c}' +
  '.mz-lauf{height:22px;border-radius:11px;background:#eadbc0;overflow:hidden;margin:16px 0 6px}' +
  '.mz-lauf i{display:block;height:100%;width:2%;background:linear-gradient(90deg,#f6c445,#ee8a3c);transition:width .25s}' +
  '.mz-zbox{position:relative;border:3px solid #7a4a2a;border-radius:12px;overflow:hidden;background:#2b1d12;line-height:0;margin:6px 0}' +
  '.mz-zbox canvas{width:100%;height:auto;display:block;touch-action:none}' +
  '.mz-toast{position:absolute;left:50%;bottom:130px;transform:translate(-50%,20px);opacity:0;pointer-events:none;z-index:30;background:#3b2414;color:#fff6e4;padding:12px 18px;border-radius:16px;font-weight:800;font-size:18px;box-shadow:0 6px 18px rgba(0,0,0,.4);transition:opacity .25s,transform .25s;max-width:min(90%,560px);text-align:center}' +
  '.mz-toast.mz-an{opacity:1;transform:translate(-50%,0)}' +
  '.mz-hilfe li{margin:8px 0;font-size:18px;line-height:1.4}' +
  '.mz-fin{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;left:-9999px}' +
  '.mz-topf small{white-space:nowrap}' +
  '.mz-zeile .mz-wz{flex-direction:row;left:8px;right:8px;justify-content:center}' +
  '.mz-eng .mz-wz{display:grid;grid-template-columns:repeat(2,auto)}' +
  '.mz-zwei .mz-farben{display:grid;grid-template-columns:repeat(var(--sp,8),var(--tw,70px));grid-auto-flow:row;gap:10px 9px;padding:9px 10px 8px}' +
  '@media (min-width:700px){.mz{--tw:78px}.mz-w{width:68px;height:68px}}' +
  '@media (max-width:420px){.mz{--tw:62px}.mz-k{padding:0 10px;font-size:16px}.mz-topf small{font-size:11px}}';

/* ================= das Spiel ================= */
function start(container, opts) {
  opts = opts || {};
  var KEY = opts.speicher || 'spiele-ecke-malen', dead = false;
  if (!document.getElementById('mz-stil')) { var st0 = document.createElement('style'); st0.id = 'mz-stil'; st0.textContent = CSS; document.head.appendChild(st0); }
  var root = document.createElement('div'); root.className = 'mz';
  root.innerHTML =
    '<div class="mz-kopf"><button type="button" class="mz-k" data-a="bilder" title="Alle Bilder, Weitermalen und eigene Fotos">🖼️ Bilder</button>' +
    '<div class="mz-titel"><b class="mz-name">Malen nach Zahlen</b><div class="mz-balken"><i></i><span></span></div></div>' +
    '<button type="button" class="mz-k" data-a="mehr" title="Ton, Hilfe und mehr">☰ Mehr</button></div>' +
    '<div class="mz-feld"><canvas class="mz-cv"></canvas><div class="mz-wz">' +
    '<button type="button" class="mz-w" data-a="suche" title="Zeigt dir eine Fläche, die noch fehlt">🔍<small>Wo fehlt\'s?</small></button>' +
    '<button type="button" class="mz-w" data-a="plus" title="Näher ran">➕<small>Näher</small></button>' +
    '<button type="button" class="mz-w" data-a="minus" title="Weiter weg">➖<small>Weiter</small></button>' +
    '<button type="button" class="mz-w" data-a="ganz" title="Das ganze Bild zeigen">⤢<small>Ganz</small></button></div></div>' +
    '<div class="mz-unten"><button type="button" class="mz-w" data-a="undo" title="Die zuletzt gemalte Fläche wieder leer machen">↶<small>Zurück</small></button><div class="mz-farben"></div></div>' +
    '<div class="mz-ov" hidden></div><div class="mz-toast"></div>';
  container.appendChild(root);
  var $ = function (s) { return root.querySelector(s); };
  var cv = $('.mz-cv'), ctx = cv.getContext('2d'), feld = $('.mz-feld'), farbenEl = $('.mz-farben'), ovEl = $('.mz-ov'), toastEl = $('.mz-toast');
  var nameEl = $('.mz-name'), balkenEl = $('.mz-balken i'), prozentEl = $('.mz-balken span');

  /* ---- Speicher ---- */
  var store;
  try { store = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { store = null; }
  if (!store || typeof store !== 'object') store = {};
  if (!Array.isArray(store.werke)) store.werke = [];
  if (store.ton === undefined) store.ton = true;
  if (store.vib === undefined) store.vib = true;
  if (!store.zahl) store.zahl = 'normal';
  if (!store.finger) store.finger = 'schiebt';
  if (!store.sorte) store.sorte = 'mandala';
  function sichern() {
    if (dead) return;   /* Spiel ist zu: nichts mehr speichern – sonst käme ein zurückgesetzter Stand wieder */
    /* der Name steht mit drin, damit die Startseite „Zuletzt: …“ zeigen kann, ohne das Spiel zu laden */
    for (var i = 0; i < store.werke.length; i++) if (!store.werke[i].name) store.werke[i].name = bildName(store.werke[i].spec);
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { toast('Der Speicher ist voll – lösche ein altes Bild unter „Meine Werke“.', 3500); } }

  /* ---- Zustand ---- */
  var zeile = false, zweiReihen = false, eng = false;
  var G = null, W0 = 0, H0 = 0, dpr = 1, cam = { z: 1, x: 0, y: 0 }, sel = -1, basis = null, bctx = null, bimg = null, pfad = null, pfadNeu = true, dirty = true;
  var effekte = [], suchRing = null, camAni = null, zeitraffer = null, raf = 0, sichernT = 0, thumbT = 0, PAPIER = [252, 250, 245], wakeLock = null, ladeTicket = 0;

  /* ---- Töne (leise, abschaltbar) ---- */
  var AC = null;
  function ton(art) {
    if (!store.ton) return;
    try {
      if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
      var t = AC.currentTime, noten = art === 'plopp' ? [[660, 0, 0.09]] : art === 'falsch' ? [[220, 0, 0.12]] : art === 'farbe' ? [[784, 0, 0.12], [1047, 0.1, 0.2]] : [[523, 0, 0.15], [659, 0.13, 0.15], [784, 0.26, 0.15], [1047, 0.39, 0.4]];
      noten.forEach(function (n) {
        var o = AC.createOscillator(), g = AC.createGain();
        o.type = art === 'falsch' ? 'triangle' : 'sine'; o.frequency.setValueAtTime(n[0], t + n[1]);
        if (art === 'plopp') o.frequency.exponentialRampToValueAtTime(n[0] * 0.55, t + n[1] + n[2]);
        g.gain.setValueAtTime(0.0001, t + n[1]); g.gain.exponentialRampToValueAtTime(art === 'plopp' ? 0.12 : 0.09, t + n[1] + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + n[1] + n[2]);
        o.connect(g); g.connect(AC.destination); o.start(t + n[1]); o.stop(t + n[1] + n[2] + 0.05);
      });
    } catch (e) {}
  }
  function vib(ms) {   /* nur nach echtem Antippen – sonst meckert der Browser */
    var ua = navigator.userActivation;
    if (store.vib && navigator.vibrate && (!ua || ua.hasBeenActive)) try { navigator.vibrate(ms); } catch (e) { /* egal */ }
  }
  var toastT = 0;
  function toast(t, ms) { toastEl.textContent = t; toastEl.classList.add('mz-an'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('mz-an'); }, ms || 2200); }
  function wachBleiben(an) {
    try {
      if (an && !wakeLock && navigator.wakeLock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(function (l) { wakeLock = l; l.addEventListener('release', function () { wakeLock = null; }); }).catch(function () {});
      if (!an && wakeLock) { wakeLock.release(); wakeLock = null; }
    } catch (e) {}
  }

  /* ================= Bild öffnen ================= */
  function werkVon(id) { for (var i = 0; i < store.werke.length; i++) if (store.werke[i].id === id) return store.werke[i]; return null; }
  async function bildLaden(werk) {
    var ticket = ++ladeTicket, sp = werk.spec, m = masse(sp.gr, sp.asp), gr = groesse(sp.gr), fotoBild = null;
    zeigeLaden('Dein Bild wird vorbereitet …', 0.02);
    try {
      var karte = await fotoHolen('k' + werk.id), Q = karte && karte.rl ? karteAuspacken(karte) : null;
      if (!Q && sp.typ === 'foto') {
        var blob = await fotoHolen(sp.fid);
        if (!blob) { if (ticket === ladeTicket) { hideOv(); toast('Das Foto zu diesem Bild ist nicht mehr auf dem Gerät.', 3500); zeigeBilder(); } return; }
        fotoBild = await bildAusBlob(blob);
      }
      await warte();
      if (!Q) Q = quelleMalen(sp, m.w, m.h, fotoBild);
      var B = await flaechenBauen(Q, { K: Q.K || gr.K, amin: Math.max(6, m.w * m.h / (gr.felder * 8)), rmin: gr.rmin, seed: sp.seed || 7 }, function (a, t) { if (ticket === ladeTicket && (!ovArt || ovArt === 'laden')) zeigeLaden(t, a); });   /* hat man inzwischen etwas anderes offen, bleibt das stehen */
      if (ticket !== ladeTicket || dead) return;
      if (!Q.fertigeKarte) fotoAblegen('k' + werk.id, karteVerpacken(B));   /* ab jetzt bleibt dieses Bild genau so */
      oeffne(werk, B);
    } catch (e) {
      if (ticket === ladeTicket) { hideOv(); toast('Das Bild ließ sich nicht vorbereiten 😕 – probier ein anderes.', 3500); zeigeBilder(); }
    }
  }
  function oeffne(werk, B) {
    if (werk.n && werk.n !== B.n && werk.bits) {   /* nur ohne gespeicherte Karte denkbar (Speicher geleert): lieber sauber neu anfangen */
      werk.bits = ''; werk.reihe = ''; werk.fertig = false; werk.pct = 0;
      setTimeout(function () { toast('Dieses Bild musste neu vorbereitet werden – es fängt leider von vorne an.', 4000); }, 600);
    }
    var i, bits = b64Ein(werk.bits), reihe = b64Ein(werk.reihe);
    G = B; G.werk = werk; G.gefuellt = new Uint8Array(G.n); G.reihe = [];
    G.rest = new Int32Array(G.pal.length); G.rgb = G.pal.map(hexRgb);
    for (i = 0; i < G.n; i++) { if (bits.length && (bits[i >> 3] >> (i & 7)) & 1) G.gefuellt[i] = 1; else G.rest[G.farbe[i]]++; }
    if (reihe.length >= 2) { var r16 = new Uint16Array(reihe.buffer, reihe.byteOffset, reihe.length >> 1); for (i = 0; i < r16.length; i++) if (r16[i] < G.n && G.gefuellt[r16[i]]) G.reihe.push(r16[i]); }
    werk.n = G.n;
    store.aktuell = werk.id; werk.t = Date.now(); sichern();
    basis = mkCanvas(G.w, G.h); bctx = basis.getContext('2d'); bimg = bctx.createImageData(G.w, G.h);
    sel = -1;
    for (i = 0; i < G.pal.length; i++) if (G.rest[i] > 0) { sel = i; break; }
    allesMalen();
    farbenBauen(); fortschritt();
    nameEl.textContent = bildName(werk.spec);
    pfadNeu = true; if (!ovArt || ovArt === 'laden') hideOv(); groesseAnpassen(); ganzesBild(false);
    wachBleiben(true);
    if (ovArt) return;
    if (!store.hilfeGesehen) { store.hilfeGesehen = true; sichern(); zeigeHilfe(); }
    else if (fertigAlle()) setTimeout(function () { if (G && fertigAlle()) zeigeFertig(false); }, 300);
  }
  function fertigAlle() { for (var i = 0; i < G.rest.length; i++) if (G.rest[i] > 0) return false; return true; }

  /* ---- die Farbschicht (in Bildgröße) ---- */
  function flaecheMalen(r, sonder) {
    var d = bimg.data, s = G.start[r], e = G.start[r + 1], i, p, o, x, y, c, w = G.w, hl = (!G.gefuellt[r] && G.farbe[r] === sel);
    if (G.gefuellt[r] && !sonder) { c = G.rgb[G.farbe[r]]; for (i = s; i < e; i++) { o = G.idx[i] * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; } }
    else if (sonder) { for (i = s; i < e; i++) { p = G.idx[i]; o = p * 4; x = p % w; y = (p / w) | 0; c = ((x + y) % 6) < 3; d[o] = 255; d[o + 1] = c ? 120 : 175; d[o + 2] = c ? 120 : 175; d[o + 3] = 255; } }
    else if (hl) {   /* Felder der gewählten Farbe: zart gestreift, damit man sieht, wo sie hingehört */
      c = G.rgb[G.farbe[r]];
      var h1 = [Math.round(c[0] * 0.35 + 255 * 0.65), Math.round(c[1] * 0.35 + 255 * 0.65), Math.round(c[2] * 0.35 + 255 * 0.65)], h2 = [Math.round(c[0] * 0.18 + 235 * 0.82), Math.round(c[1] * 0.18 + 235 * 0.82), Math.round(c[2] * 0.18 + 235 * 0.82)];
      for (i = s; i < e; i++) { p = G.idx[i]; o = p * 4; x = p % w; y = (p / w) | 0; c = ((x + y) % 8) < 3 ? h1 : h2; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; }
    } else { for (i = s; i < e; i++) { o = G.idx[i] * 4; d[o] = PAPIER[0]; d[o + 1] = PAPIER[1]; d[o + 2] = PAPIER[2]; d[o + 3] = 255; } }
  }
  function flaecheZeigen(r, sonder) { flaecheMalen(r, sonder); bctx.putImageData(bimg, 0, 0, G.x0[r], G.y0[r], G.x1[r] - G.x0[r] + 1, G.y1[r] - G.y0[r] + 1); neuZeichnen(); }
  function allesMalen() { for (var r = 0; r < G.n; r++) flaecheMalen(r); bctx.putImageData(bimg, 0, 0); neuZeichnen(); }
  function farbeWaehlen(c, still) {
    if (!G || c === sel) return;
    var alt = sel, r; sel = c;
    for (r = 0; r < G.n; r++) if (!G.gefuellt[r] && (G.farbe[r] === alt || G.farbe[r] === c)) flaecheMalen(r);
    bctx.putImageData(bimg, 0, 0); neuZeichnen();
    [].forEach.call(farbenEl.children, function (b, i) { b.classList.toggle('mz-an', i === sel); });
    var b2 = farbenEl.children[sel];
    if (b2 && b2.scrollIntoView) try { b2.scrollIntoView({ inline: 'center', block: 'nearest', behavior: still ? 'auto' : 'smooth' }); } catch (e) {}
    if (!still) vib(8);
  }
  function farbenBauen() {
    var h = '', i, c, txt;
    farbenEl.style.setProperty('--sp', Math.ceil(G.pal.length / 2));   /* bei zwei Reihen: oben die erste Hälfte, unten die zweite */
    for (i = 0; i < G.pal.length; i++) {
      c = G.pal[i]; txt = hell(c) > 0.6 ? '#2b190c' : '#ffffff';
      h += '<button type="button" class="mz-topf' + (i === sel ? ' mz-an' : '') + (G.rest[i] ? '' : ' mz-voll') + '" data-a="farbe" data-i="' + i + '" style="background:' + c + ';color:' + txt + (txt === '#ffffff' ? ';text-shadow:0 1px 2px rgba(0,0,0,.45)' : '') + '" aria-label="Farbe ' + (i + 1) + '"><b>' + (i + 1) + '</b><small>' + (G.rest[i] ? 'noch ' + G.rest[i] : 'fertig') + '</small></button>';
    }
    farbenEl.innerHTML = h;
    var b = farbenEl.children[sel]; if (b && b.scrollIntoView) try { b.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {}
  }
  function topfAktualisieren(c) {
    var b = farbenEl.children[c]; if (!b) return;
    b.classList.toggle('mz-voll', !G.rest[c]);
    b.querySelector('small').textContent = G.rest[c] ? 'noch ' + G.rest[c] : 'fertig';
  }
  function fortschritt() {
    if (!G) { balkenEl.style.width = '0'; prozentEl.textContent = ''; return; }
    var f = 0, i; for (i = 0; i < G.n; i++) f += G.gefuellt[i];
    var pz = G.n ? Math.floor(f / G.n * 100) : 0;
    balkenEl.style.width = (G.n ? f / G.n * 100 : 0) + '%'; prozentEl.textContent = pz + ' %  ·  ' + f + ' von ' + G.n + (root.clientWidth < 440 ? '' : ' Feldern');
    G.werk.pct = pz;
  }

  /* ---- malen, zurücknehmen ---- */
  function malen(r, sx, sy) {
    G.gefuellt[r] = 1; G.reihe.push(r); var c = G.farbe[r]; G.rest[c]--;
    flaecheZeigen(r); pfadNeu = true; topfAktualisieren(c); fortschritt();
    effekte.push({ art: 'ring', x: sx, y: sy, t0: performance.now(), farbe: G.pal[c] });
    ton('plopp'); vib(10);
    spaeterSichern();
    if (!G.rest[c]) {
      ton('farbe'); vib(30);
      if (fertigAlle()) { G.werk.fertig = true; sichernJetzt(); setTimeout(function () { zeigeFertig(true); }, 450); return; }
      toast('✓ Farbe ' + (c + 1) + ' ist fertig!', 1800);
      var i, k; for (i = 1; i <= G.pal.length; i++) { k = (c + i) % G.pal.length; if (G.rest[k] > 0) { farbeWaehlen(k, false); break; } }
    }
  }
  function zuruecknehmen() {
    if (!G || !G.reihe.length) { toast('Es gibt nichts zum Zurücknehmen.', 1600); return; }
    var r = G.reihe.pop(), c = G.farbe[r];
    G.gefuellt[r] = 0; G.rest[c]++; G.werk.fertig = false;
    flaecheZeigen(r); pfadNeu = true; topfAktualisieren(c); fortschritt(); spaeterSichern(); vib(8);
  }
  function versuch(sx, sy) {
    if (!G || zeitraffer) return;
    var mx = Math.floor((sx - cam.x) / cam.z), my = Math.floor((sy - cam.y) / cam.z);
    if (mx < 0 || my < 0 || mx >= G.w || my >= G.h) return;
    var r = G.lab[my * G.w + mx], c = G.farbe[r];
    if (G.gefuellt[r]) return;
    if (sel >= 0 && c === sel) { malen(r, sx, sy); return; }
    if (sel < 0 || !G.rest[sel]) { farbeWaehlen(c); toast('Farbe ' + (c + 1) + ' gewählt – jetzt die Fläche antippen.', 2000); return; }
    /* falsche Farbe: nichts wird bunt, die Fläche blinkt kurz, unten hüpft die richtige Zahl */
    ton('falsch'); vib([20, 40, 20]);
    flaecheZeigen(r, true); setTimeout(function () { if (G && !G.gefuellt[r]) flaecheZeigen(r); }, 380);
    var b = farbenEl.children[c];
    if (b) { b.classList.remove('mz-puls'); void b.offsetWidth; b.classList.add('mz-puls'); try { b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } catch (e) {} }
    toast('Hier gehört die ' + (c + 1) + ' hin – tippe unten die ' + (c + 1) + ' an.', 2300);
  }

  /* ---- Speichern ---- */
  function spaeterSichern() { clearTimeout(sichernT); sichernT = setTimeout(sichernJetzt, 900); }
  function sichernJetzt() {
    clearTimeout(sichernT);
    if (!G) return;
    var bits = new Uint8Array((G.n + 7) >> 3), i;
    for (i = 0; i < G.n; i++) if (G.gefuellt[i]) bits[i >> 3] |= 1 << (i & 7);
    var r16 = Uint16Array.from(G.reihe.slice(-60000));
    G.werk.bits = b64Aus(bits); G.werk.reihe = b64Aus(new Uint8Array(r16.buffer)); G.werk.t = Date.now();
    if (Date.now() - thumbT > 12000 || G.werk.fertig || !G.werk.thumb) { thumbT = Date.now(); G.werk.thumb = kleinesBild(220); }
    sichern();
  }
  function kleinesBild(bw) {   /* Vorschau für die Bilderliste: gemalte Flächen bunt, offene weiß mit zarten Linien */
    var f = bw / G.w, w = bw, h = Math.max(1, Math.round(G.h * f)), c = mkCanvas(w, h), x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data, X, Y, p, r, o, col, sx, sy;
    for (Y = 0; Y < h; Y++) for (X = 0; X < w; X++) {
      sx = Math.min(G.w - 1, Math.floor((X + 0.5) / f)); sy = Math.min(G.h - 1, Math.floor((Y + 0.5) / f)); p = sy * G.w + sx; r = G.lab[p]; o = (Y * w + X) * 4;
      if (G.gefuellt[r]) { col = G.rgb[G.farbe[r]]; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; }
      else {
        var rand = (sx + 2 < G.w && G.lab[p + 2] !== r) || (sy + 2 < G.h && G.lab[p + 2 * G.w] !== r);
        d[o] = rand ? 185 : 250; d[o + 1] = rand ? 175 : 248; d[o + 2] = rand ? 165 : 243;
      }
      d[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    try { return c.toDataURL('image/jpeg', 0.82); } catch (e) { return ''; }
  }

  /* ================= Kamera (Verschieben und Zoomen) ================= */
  function groesseAnpassen() {
    /* hochkant (Handy, Tablet): Knöpfe als Reihe oben; schmales Handy: zwei Reihen Farbtöpfe */
    var warGanz = G && W0 > 0 && Math.abs(cam.z - zGanz()) < cam.z * 0.01, aend = false;   /* war das ganze Bild zu sehen, bleibt es so */
    var RW = root.clientWidth, RH = root.clientHeight;
    if (RW && RH) {
      var z1 = RH > RW * 1.2 && RW < 900, z2 = z1 && RH > RW * 1.55;
      if (z1 !== zeile || z2 !== zweiReihen) { zeile = z1; zweiReihen = z2; root.classList.toggle('mz-zeile', zeile); root.classList.toggle('mz-zwei', zweiReihen); aend = true; }
    }
    var W = feld.clientWidth, H = feld.clientHeight, d = Math.min(3, window.devicePixelRatio || 1);
    if (!W || !H) return;
    var e1 = !zeile && H < 312; if (e1 !== eng) { eng = e1; root.classList.toggle('mz-eng', eng); aend = true; }   /* wenig Höhe (Handy quer): Knöpfe 2 × 2 */
    if (aend || W !== W0 || H !== H0 || d !== dpr) {
      var war = W0 > 0 && G;
      W0 = W; H0 = H; dpr = d; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      if (war) { if (warGanz) cam.z = zGanz(); begrenzen(); }
      neuZeichnen();
    }
    var tw = clamp(Math.round(Math.min(W, 900) / 9.5), 58, 84); root.style.setProperty('--tw', tw + 'px');
  }
  /* Platz für die Knöpfe: hochkant liegen sie als Reihe oben, sonst als Spalte rechts – das ganze Bild soll nie darunter liegen */
  function rand() { return zeile ? { t: 74, r: 0 } : { t: 0, r: eng ? 146 : 76 }; }
  function zGanz() { if (!G) return 1; var R = rand(); return Math.min((W0 - 16 - R.r) / G.w, (H0 - 16 - R.t) / G.h); }
  function mitteX(bw) { var R = rand(), x = (W0 - bw) / 2; if (x + bw > W0 - R.r - 4) x = Math.max(4, (W0 - R.r - bw) / 2); return x; }
  function mitteY(bh) { var R = rand(), y = (H0 - bh) / 2; if (y < R.t + 4) y = R.t + Math.max(4, (H0 - R.t - bh) / 2); return y; }
  function zMax() { return G ? Math.max(zGanz() * 3, 26 / (groesse(G.werk.spec.gr).rmin * 2)) : 4; }
  function begrenzen() {
    if (!G) return;
    cam.z = clamp(cam.z, zGanz() * 0.9, zMax());
    var bw = G.w * cam.z, bh = G.h * cam.z;
    if (bw <= W0) cam.x = mitteX(bw); else cam.x = clamp(cam.x, W0 * 0.5 - bw, W0 * 0.5);
    if (bh <= H0) cam.y = mitteY(bh); else cam.y = clamp(cam.y, H0 * 0.5 - bh, H0 * 0.5);
    neuZeichnen();
  }
  function ganzesBild(sanft) { if (!G) return; var z = zGanz(); fahre(z, mitteX(G.w * z), mitteY(G.h * z), sanft); }
  function zoomUm(f, sx, sy) {
    if (!G) return;
    var nz = clamp(cam.z * f, zGanz() * 0.9, zMax());
    cam.x = sx - (sx - cam.x) * nz / cam.z; cam.y = sy - (sy - cam.y) * nz / cam.z; cam.z = nz; begrenzen();
  }
  function fahre(z, x, y, sanft) {
    if (!sanft) { camAni = null; cam.z = z; cam.x = x; cam.y = y; begrenzen(); return; }
    camAni = { t0: performance.now(), d: 480, a: { z: cam.z, x: cam.x, y: cam.y }, b: { z: z, x: x, y: y } }; neuZeichnen();
  }
  function knopfZoom(f) { var R = rand(), z0 = cam.z, nz = clamp(z0 * f, zGanz() * 0.9, zMax()), sx = (W0 - R.r) / 2, sy = R.t + (H0 - R.t) / 2; fahre(nz, sx - (sx - cam.x) * nz / z0, sy - (sy - cam.y) * nz / z0, true); }

  /* ---- „Wo fehlt noch was?“ ---- */
  function suchen() {
    if (!G) return;
    var c = (sel >= 0 && G.rest[sel] > 0) ? sel : -1, i, r, best = -1, bd = 1e18, mx = (W0 / 2 - cam.x) / cam.z, my = (H0 / 2 - cam.y) / cam.z, dd;
    if (c < 0) for (i = 0; i < G.pal.length; i++) if (G.rest[i] > 0) { c = i; farbeWaehlen(i); break; }
    if (c < 0) { toast('Alles ist schon bunt! 🎉', 1800); return; }
    for (r = 0; r < G.n; r++) if (!G.gefuellt[r] && G.farbe[r] === c) { dd = (G.px[r] - mx) * (G.px[r] - mx) + (G.py[r] - my) * (G.py[r] - my); if (dd < bd) { bd = dd; best = r; } }
    if (best < 0) return;
    var z = Math.max(cam.z, Math.min(zMax(), 22 / Math.max(1, G.r[best])));
    if (G.r[best] * cam.z >= 22) z = cam.z;
    fahre(z, W0 / 2 - G.px[best] * z, H0 / 2 - G.py[best] * z, true);
    suchRing = { r: best, t0: performance.now() + 380 }; vib(10);
  }

  /* ================= Zeichnen ================= */
  /* Linien: dunkel, solange eine Seite noch leer ist. Gemalte Ränder bekommen zusätzlich einen feinen Strich in ihrer Farbe –
     der deckt die Treppchen der Farbschicht ab, so bleiben die Kanten auch ganz nah glatt. */
  var pfadFarbe = [], pfadVoll = [];
  function pfadBauen() {
    pfad = new Path2D(); pfadFarbe = []; pfadVoll = [];
    var i, j, k, p, K = G.ketten, blei = G.linien === 'immer', fa, fb, pf, liste;
    function zug(pp, q) { pp.moveTo(q[0], q[1]); for (j = 2; j < q.length; j += 2) pp.lineTo(q[j], q[j + 1]); }
    for (i = 0; i < K.length; i++) {
      k = K[i]; p = k.p; fa = k.a >= 0 && G.gefuellt[k.a]; fb = k.b >= 0 && G.gefuellt[k.b];
      if (fa || fb) {   /* beide gemalt: breiterer Strich (keine Linie mehr darüber), sonst schmaler unter der Linie */
        var cf = G.farbe[fa ? k.a : k.b]; liste = (fa && fb && !blei) ? pfadVoll : pfadFarbe;
        pf = liste[cf] || (liste[cf] = new Path2D()); zug(pf, p);
      }
      if (blei || !(fa && fb)) zug(pfad, p);
    }
    pfadNeu = false;
  }
  /* Zeichnen darf nie hängen bleiben: Ein Fehler in einem Bild darf das nächste nicht verhindern */
  function zeichnen(t) {
    raf = -1;   /* während des Zeichnens kein zweites Bild anfordern */
    try { zeichnenInnen(t); }
    catch (e) { raf = 0; dirty = true; try { console.error(e); } catch (e2) { /* egal */ } }
  }
  function zeichnenInnen(t) {
    if (dead) return;
    var weiter = false, i;
    if (camAni) {
      var u = clamp((t - camAni.t0) / camAni.d, 0, 1), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      cam.z = camAni.a.z + (camAni.b.z - camAni.a.z) * e; cam.x = camAni.a.x + (camAni.b.x - camAni.a.x) * e; cam.y = camAni.a.y + (camAni.b.y - camAni.a.y) * e;
      if (u >= 1) { camAni = null; begrenzen(); } else weiter = true;
      dirty = true;
    }
    if (zeitraffer) { zeitrafferSchritt(t); weiter = true; dirty = true; }
    if (effekte.length || suchRing) { weiter = true; dirty = true; }
    if (dirty) {
      dirty = false;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#efe3cc'; ctx.fillRect(0, 0, cv.width, cv.height);
      if (G) {
        var z = cam.z * dpr;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = 'rgba(80,50,20,.22)'; ctx.fillRect(cam.x * dpr + 4 * dpr, cam.y * dpr + 5 * dpr, G.w * z, G.h * z);
        ctx.setTransform(z, 0, 0, z, cam.x * dpr, cam.y * dpr);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(basis, 0, 0);
        if (pfadNeu) pfadBauen();
        var blei = G.linien === 'immer';
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        if (!zeitraffer) {
          ctx.lineWidth = 1.7; for (i = 0; i < pfadVoll.length; i++) if (pfadVoll[i]) { ctx.strokeStyle = G.pal[i]; ctx.stroke(pfadVoll[i]); }
          ctx.lineWidth = 1.15; for (i = 0; i < pfadFarbe.length; i++) if (pfadFarbe[i]) { ctx.strokeStyle = G.pal[i]; ctx.stroke(pfadFarbe[i]); }
        }
        ctx.strokeStyle = G.blei ? 'rgba(45,38,34,.9)' : blei ? 'rgba(80,62,48,.75)' : 'rgba(70,64,60,.6)';
        ctx.lineWidth = G.blei ? Math.max(1.6, Math.min(3.2, cam.z * 1.1)) / cam.z : Math.max((blei ? 1.3 : 1.05) / cam.z, blei ? 0.6 : 0.5);
        if (!zeitraffer || zeitraffer.linien) ctx.stroke(pfad);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (!zeitraffer) zahlenMalen();
        ctx.strokeStyle = '#b78d5e'; ctx.lineWidth = 2; ctx.strokeRect(cam.x - 1, cam.y - 1, G.w * cam.z + 2, G.h * cam.z + 2);
        /* Effekte: Farbring beim Malen, pulsierender Ring bei „Wo fehlt's?“ */
        for (i = effekte.length - 1; i >= 0; i--) {
          var ef = effekte[i], a = Math.max(0, (t - ef.t0) / 380);
          if (a >= 1) { effekte.splice(i, 1); continue; }
          ctx.globalAlpha = 1 - a; ctx.strokeStyle = ef.farbe; ctx.lineWidth = 5 * (1 - a) + 1;
          ctx.beginPath(); ctx.arc(ef.x, ef.y, 8 + a * 40, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
        }
        if (suchRing) {
          var sa = (t - suchRing.t0) / 1800;
          if (sa >= 1 || G.gefuellt[suchRing.r]) suchRing = null;
          else if (sa > 0) {
            var rx = cam.x + G.px[suchRing.r] * cam.z, ry = cam.y + G.py[suchRing.r] * cam.z, rr = Math.max(18, G.r[suchRing.r] * cam.z) + 10 + Math.sin(sa * TAU * 3) * 6;
            ctx.strokeStyle = '#e8432f'; ctx.lineWidth = 5; ctx.globalAlpha = Math.min(1, (1 - sa) * 2.5);
            ctx.beginPath(); ctx.arc(rx, ry, rr, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
          }
        }
      } else {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = 'rgba(74,47,28,.55)'; ctx.font = '700 20px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('Tippe oben auf „🖼️ Bilder“', W0 / 2, H0 / 2);
      }
    }
    raf = weiter ? requestAnimationFrame(zeichnen) : 0;
  }
  function zahlenMalen() {
    var z = cam.z, gross = store.zahl === 'gross', minF = gross ? 12 : 9.5, maxF = gross ? 40 : 30, r, sx, sy, rr, fs, x0 = -40, y0 = -40, x1 = W0 + 40, y1 = H0 + 40, i, E = G.extra;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    function zahl(r2, mx, my, rad) {
      sx = cam.x + mx * z; sy = cam.y + my * z; if (sx < x0 || sx > x1 || sy < y0 || sy > y1) return;
      rr = rad * z; fs = Math.min(maxF, rr * (gross ? 1.45 : 1.2));
      if (fs < minF) return;   /* zu klein zum Lesen – beim Näherkommen erscheint die Zahl */
      var c = G.farbe[r2], txt = String(c + 1); if (txt.length > 1) fs *= 0.86;
      ctx.font = '800 ' + fs.toFixed(1) + 'px system-ui,-apple-system,"Segoe UI",sans-serif';
      ctx.fillStyle = c === sel ? '#2b190c' : 'rgba(90,84,80,.78)';
      ctx.fillText(txt, sx, sy + fs * 0.04);
    }
    for (r = 0; r < G.n; r++) if (!G.gefuellt[r]) zahl(r, G.px[r], G.py[r], G.r[r]);
    if (z > zGanz() * 1.6) for (i = 0; i < E.length; i += 4) if (!G.gefuellt[E[i]]) zahl(E[i], E[i + 1], E[i + 2], E[i + 3]);
  }
  function neuZeichnen() { dirty = true; if (!raf) raf = requestAnimationFrame(zeichnen); }

  /* ================= Finger, Stift und Maus ================= */
  var zeiger = {}, geste = null;
  function pos(e) { var b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }
  function anz() { return Object.keys(zeiger).length; }
  cv.addEventListener('pointerdown', function (e) {
    if (!G) return;
    try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    var p = pos(e); zeiger[e.pointerId] = { x: p.x, y: p.y, typ: e.pointerType };
    camAni = null;
    if (anz() === 1) {
      geste = { art: e.pointerType === 'pen' ? 'stift' : 'tipp', x0: p.x, y0: p.y, t0: performance.now(), id: e.pointerId, gemalt: {} };
      if (e.pointerType === 'pen' && !store.stiftGesehen) { store.stiftGesehen = true; sichern(); toast('✏️ Stift erkannt: Der Stift malt, der Finger schiebt.', 3200); }
      if (geste.art === 'stift') wischMalen(p.x, p.y);
    } else if (anz() === 2) { geste = { art: 'zwei' }; }
    e.preventDefault();
  });
  cv.addEventListener('pointermove', function (e) {
    var z = zeiger[e.pointerId]; if (!z || !G) return;
    var p = pos(e), dx = p.x - z.x, dy = p.y - z.y, ids = Object.keys(zeiger);
    if (ids.length >= 2) {
      var A = zeiger[ids[0]], B = zeiger[ids[1]], ax0 = A.x, ay0 = A.y, bx0 = B.x, by0 = B.y;
      z.x = p.x; z.y = p.y;
      var d0 = Math.hypot(ax0 - bx0, ay0 - by0) || 1, d1 = Math.hypot(A.x - B.x, A.y - B.y) || 1;
      cam.x += ((A.x + B.x) - (ax0 + bx0)) / 2; cam.y += ((A.y + B.y) - (ay0 + by0)) / 2;
      zoomUm(d1 / d0, (A.x + B.x) / 2, (A.y + B.y) / 2); geste = { art: 'zwei' }; neuZeichnen();
    } else if (geste) {
      z.x = p.x; z.y = p.y;
      if (geste.art === 'stift' || geste.art === 'wisch') { wischMalen(p.x, p.y); return; }
      if (geste.art === 'tipp' && Math.hypot(p.x - geste.x0, p.y - geste.y0) > 9) geste.art = (store.finger === 'malt' && e.pointerType === 'touch') ? 'wisch' : 'schieb';
      if (geste.art === 'wisch') { wischMalen(geste.x0, geste.y0); wischMalen(p.x, p.y); return; }
      if (geste.art === 'schieb') { cam.x += dx; cam.y += dy; begrenzen(); neuZeichnen(); }
    }
    e.preventDefault();
  });
  function hoch(e) {
    var z = zeiger[e.pointerId]; if (!z) return;
    delete zeiger[e.pointerId];
    if (geste && geste.art === 'tipp' && geste.id === e.pointerId && e.type === 'pointerup' && performance.now() - geste.t0 < 900) versuch(geste.x0, geste.y0);
    if (!anz()) geste = null;
    else if (geste && geste.art === 'zwei') geste = { art: 'nach' };   /* nach dem Zoomen nicht aus Versehen malen */
  }
  cv.addEventListener('pointerup', hoch); cv.addEventListener('pointercancel', hoch);
  cv.addEventListener('wheel', function (e) { if (!G) return; e.preventDefault(); var p = pos(e); camAni = null; zoomUm(e.deltaY < 0 ? 1.15 : 1 / 1.15, p.x, p.y); neuZeichnen(); }, { passive: false });
  function wischMalen(sx, sy) {   /* Stift (oder Finger, wenn so eingestellt): alles Richtige unter der Spitze wird bunt */
    var mx = Math.floor((sx - cam.x) / cam.z), my = Math.floor((sy - cam.y) / cam.z);
    if (mx < 0 || my < 0 || mx >= G.w || my >= G.h) return;
    var r = G.lab[my * G.w + mx];
    if (G.gefuellt[r] || geste.gemalt[r]) return;
    geste.gemalt[r] = 1;
    if (G.farbe[r] === sel) malen(r, sx, sy);
    else if (geste.art === 'stift' && Object.keys(geste.gemalt).length === 1) versuch(sx, sy);
  }

  /* ================= Knöpfe ================= */
  root.addEventListener('click', function (e) {
    var t = e.target.closest('[data-a]'); if (!t || !root.contains(t)) return;
    var a = t.getAttribute('data-a');
    if (a === 'farbe') { var i = +t.getAttribute('data-i'); if (G) { farbeWaehlen(i); if (!G.rest[i]) toast('Farbe ' + (i + 1) + ' ist schon fertig ✓', 1500); } return; }
    if (a === 'plus') { knopfZoom(2); return; }
    if (a === 'minus') { knopfZoom(0.5); return; }
    if (a === 'ganz') { ganzesBild(true); return; }
    if (a === 'suche') { suchen(); return; }
    if (a === 'undo') { zuruecknehmen(); return; }
    if (a === 'bilder') { zeigeBilder(); return; }
    if (a === 'mehr') { zeigeMehr(); return; }
    ovAktion(a, t);
  });

  /* ================= Fenster (Bilder, Größe, Foto, Mehr, Fertig) ================= */
  var ovArt = null;
  function ov(html, art) { ovArt = art; ovEl.innerHTML = html; ovEl.hidden = false; ovEl.scrollTop = 0; }
  function hideOv() { ovEl.hidden = true; ovEl.innerHTML = ''; ovArt = null; fzEnde(); }
  function zeigeLaden(text, a) {
    if (ovArt !== 'laden') ov('<div class="mz-karte mz-schmal"><h2>🎨 Einen Moment …</h2><p class="mz-leg mz-ladetext" style="text-align:center"></p><div class="mz-lauf"><i></i></div><p class="mz-leg" style="text-align:center;opacity:.75;font-size:15px">Große Bilder brauchen ein paar Sekunden.</p></div>', 'laden');
    var tx = ovEl.querySelector('.mz-ladetext'), b = ovEl.querySelector('.mz-lauf i');
    if (tx) tx.textContent = text; if (b) b.style.width = Math.round(clamp(a, 0.02, 1) * 100) + '%';
  }
  var BILD_SEITE = 12, bilderZahl = BILD_SEITE;
  function hochkant() { return H0 > W0 * 1.05; }
  function zeigeBilder() {
    if (G) sichernJetzt();
    var h = '<div class="mz-karte"><h2>🎨 Malen nach Zahlen</h2>', offen = store.werke.filter(function (w) { return !w.fertig; }).sort(function (a, b) { return (b.t || 0) - (a.t || 0); }), i, w, s;
    if (offen.length) {
      h += '<h3>▶ Weitermalen</h3><div class="mz-quer">';
      for (i = 0; i < offen.length; i++) { w = offen[i]; h += '<button type="button" class="mz-bild" data-a="werk" data-id="' + w.id + '">' + (w.thumb ? '<img alt="" src="' + w.thumb + '">' : '') + '<span>' + esc(bildName(w.spec)) + '<small>' + (w.pct || 0) + ' % gemalt · ' + groesse(w.spec.gr).name + '</small></span></button>'; }
      h += '</div>';
    }
    h += '<h3>Neues Bild aussuchen</h3><div class="mz-sorten">';
    for (i = 0; i < SORTEN.length; i++) { s = SORTEN[i]; if (s.emoji && !emojiGeht()) continue; h += '<button type="button" class="mz-sorte' + (store.sorte === s.id ? ' mz-an' : '') + '" data-a="sorte" data-s="' + s.id + '">' + s.name + '</button>'; }
    h += '<button type="button" class="mz-sorte' + (store.sorte === 'foto' ? ' mz-an' : '') + '" data-a="sorte" data-s="foto">📷 Eigenes Foto</button>';
    h += '<button type="button" class="mz-sorte' + (store.sorte === 'werke' ? ' mz-an' : '') + '" data-a="sorte" data-s="werke">🖼️ Meine Werke</button></div>';
    h += '<div class="mz-inhalt"></div>';
    h += '<div class="mz-reihe">' + (startDa() ? '<button type="button" class="mz-k" data-a="heim">🏠 Startbildschirm</button>' : typeof opts.heim === 'function' ? '<button type="button" class="mz-k" data-a="heim">🏠 Alle Spiele</button>' : '') + (G ? '<button type="button" class="mz-k mz-gruen" data-a="zu">✕ Weiter malen</button>' : '') + '</div></div>';
    ov(h, 'bilder');
    bilderZahl = BILD_SEITE; inhaltZeigen();
  }
  function inhaltZeigen() {
    var box = ovEl.querySelector('.mz-inhalt'); if (!box) return;
    var s = store.sorte, h = '', i, w;
    if (s === 'foto') {
      h = '<p class="mz-leg" style="text-align:center">Mach aus einem eigenen Foto ein Bild zum Ausmalen – zum Beispiel von deinem Hund.<br>' +
        (typeof opts.fotoWaehlen === 'function' ? 'Du suchst das Foto selbst aus deinen Bildern aus.' : 'Das Foto bleibt auf deinem Gerät, es wird nirgends hochgeladen.') + '</p>' +
        '<button type="button" class="mz-k mz-gold mz-gross" data-a="fwahl">🖼️ Foto auswählen</button>';
      box.innerHTML = h; return;
    }
    if (s === 'werke') {
      var alle = store.werke.slice().sort(function (a, b) { return (b.t || 0) - (a.t || 0); });
      if (!alle.length) { box.innerHTML = '<p class="mz-leg" style="text-align:center">Hier erscheinen deine Bilder, sobald du mit einem angefangen hast.</p>'; return; }
      if (wegL) h += '<div class="mz-reihe" style="margin:0 0 10px"><span class="mz-leg">🗑️ „' + esc(bildName(wegL.w.spec)) + '“ gelöscht</span><button type="button" class="mz-k" data-a="holen">↶ Zurückholen</button></div>';
      h += '<div class="mz-raster">';
      for (i = 0; i < alle.length; i++) { w = alle[i]; h += '<div style="position:relative"><button type="button" class="mz-bild" style="width:100%" data-a="werk" data-id="' + w.id + '">' + (w.thumb ? '<img alt="" src="' + w.thumb + '">' : '') + '<span>' + (w.fertig ? '🏅 ' : '') + esc(bildName(w.spec)) + '<small>' + (w.fertig ? 'fertig' : (w.pct || 0) + ' % gemalt') + ' · ' + groesse(w.spec.gr).name + '</small></span></button>' +
        '<button type="button" class="mz-weg" data-a="weg" data-id="' + w.id + '" title="Dieses Bild aus der Liste nehmen">🗑️</button></div>'; }
      box.innerHTML = h + '</div>'; return;
    }
    var asp = hochkant() ? 'h' : 'q';
    h = '<div class="mz-raster">';
    for (i = 0; i < bilderZahl; i++) { var sp = bildSpec(s, i + 1, asp); h += '<button type="button" class="mz-bild" data-a="neu" data-s="' + s + '" data-nr="' + (i + 1) + '" data-asp="' + sp.asp + '"><canvas data-s="' + s + '" data-nr="' + (i + 1) + '" data-asp="' + sp.asp + '" width="4" height="3"></canvas><span>' + esc(bildName(sp)) + '</span></button>'; }
    h += '</div><button type="button" class="mz-k mz-gross" data-a="mehrbilder">⬇ Noch mehr Bilder</button>';
    box.innerHTML = h;
    vorschauenNachUndNach();
  }
  function vorschauenNachUndNach() {   /* Vorschaubilder nacheinander malen, damit nichts hakt */
    var liste = [].slice.call(ovEl.querySelectorAll('.mz-inhalt canvas[data-s]')).filter(function (c) { return !c._fertig; }), i = 0;
    (function weiter() {
      if (dead || i >= liste.length || !liste[i].isConnected) return;
      var c = liste[i++]; c._fertig = true;
      try { var sp = bildSpec(c.getAttribute('data-s'), +c.getAttribute('data-nr'), c.getAttribute('data-asp')); sp.gr = 'mittel'; vorschauMalen(sp, c); } catch (e) {}
      setTimeout(weiter, 0);
    })();
  }
  var neuSpec = null;
  function zeigeGroesse(sp, istFoto) {
    neuSpec = sp; var h = '<div class="mz-karte mz-schmal"><h2>Wie groß soll das Bild sein?</h2><div class="mz-wahl mz-eins">', i, g;
    for (i = 0; i < GROESSEN.length; i++) {
      g = GROESSEN[i];
      h += '<button type="button" class="mz-gw" data-a="gr" data-g="' + g.id + '">' + (istFoto ? '' : '<canvas data-g="' + g.id + '" width="4" height="3"></canvas>') +
        '<span><b>' + g.name + '</b><small>' + g.text + '</small><small>' + g.zeit + '</small></span></button>';
    }
    h += '</div><p class="mz-leg" style="text-align:center;font-size:15px">Größer = mehr und kleinere Felder. Du kannst jederzeit aufhören – alles wird gespeichert.</p>' +
      '<div class="mz-reihe"><button type="button" class="mz-k" data-a="' + (istFoto ? 'fzurueck2' : 'bilder2') + '">‹ Zurück</button></div></div>';
    ov(h, istFoto ? 'foto3' : 'groesse');
    /* je Größe ein kleines Vorschaubild – nacheinander, damit nichts hakt */
    var liste = [].slice.call(ovEl.querySelectorAll('.mz-gw canvas')), j = 0;
    (function weiter() {
      if (dead || j >= liste.length || !liste[j].isConnected) return;
      var cv2 = liste[j++], s2 = {}; for (var k in sp) s2[k] = sp[k]; s2.gr = cv2.getAttribute('data-g');
      try { vorschauMalen(s2, cv2, null, 240); } catch (e) {}
      setTimeout(weiter, 0);
    })();
  }
  function neuesWerk(sp) {
    var w = { id: 'w' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), spec: sp, t: Date.now(), pct: 0 };
    store.werke.unshift(w);
    if (store.werke.length > 300) endgueltigWeg(store.werke.pop());
    sichern(); return w;
  }
  function endgueltigWeg(w) {   /* Karte und (wenn sonst keiner es braucht) Foto aus der Geräte-Datenbank nehmen */
    fotoLoeschen('k' + w.id);
    if (w.spec.typ === 'foto' && !store.werke.concat(aufgehoben() || [w]).some(function (x) { return x.spec.fid === w.spec.fid; })) fotoLoeschen(w.spec.fid);
  }
  /* Bilder aus aufgehobenen Spielständen (nach „Spielstand zurücksetzen“) – ihre Karten und Fotos müssen liegen bleiben */
  function aufgehoben() {
    var r = []; try { (JSON.parse(localStorage.getItem(KEY + '-vorher') || 'null') || []).forEach(function (x) { r = r.concat(JSON.parse(x.d).werke || []); }); } catch (e) { return null; }
    return r;
  }
  function aufraeumen() {   /* Reste von gelöschten Bildern (z. B. Seite zu, bevor „Zurückholen“ verfiel) */
    idbSchluessel().then(function (keys) {
      if (!keys || dead) return;
      var ids = {}, fids = {}, alt = aufgehoben(); if (!alt) return;   /* nicht lesbar: lieber nichts wegräumen */
      store.werke.concat(alt).forEach(function (w) { ids['k' + w.id] = 1; if (w.spec.fid) fids[w.spec.fid] = 1; });
      if (wegL) { ids['k' + wegL.w.id] = 1; if (wegL.w.spec.fid) fids[wegL.w.spec.fid] = 1; }
      keys.forEach(function (k) { k = String(k); if ((k.charAt(0) === 'k' && !ids[k]) || (k.charAt(0) === 'f' && !fids[k])) fotoLoeschen(k); });
    });
  }
  var wegL = null;
  function ovAktion(a, t) {
    if (a === 'zu') { hideOv(); if (!G) zeigeBilder(); return; }
    if (a === 'heim') { if (!zumStart() && typeof opts.heim === 'function') { if (G) sichernJetzt(); opts.heim(); } return; }
    if (a === 'sorte') { store.sorte = t.getAttribute('data-s'); sichern(); [].forEach.call(ovEl.querySelectorAll('.mz-sorte'), function (b) { b.classList.toggle('mz-an', b === t); }); bilderZahl = BILD_SEITE; inhaltZeigen(); return; }
    if (a === 'mehrbilder') { bilderZahl += BILD_SEITE; var y = ovEl.scrollTop; inhaltZeigen(); ovEl.scrollTop = y; return; }
    if (a === 'neu') { zeigeGroesse(bildSpec(t.getAttribute('data-s'), +t.getAttribute('data-nr'), t.getAttribute('data-asp')), false); return; }
    if (a === 'bilder2') { zeigeBilder(); return; }
    if (a === 'gr') {
      var sp = {}, k; for (k in neuSpec) sp[k] = neuSpec[k]; sp.gr = t.getAttribute('data-g');
      if (ovArt === 'foto3') { fotoFertig(sp); return; }
      bildLaden(neuesWerk(sp)); return;
    }
    if (a === 'werk') { var w = werkVon(t.getAttribute('data-id')); if (w) { if (G && G.werk === w) hideOv(); else { if (G) sichernJetzt(); bildLaden(w); } } return; }
    if (a === 'weg') { var i, id = t.getAttribute('data-id'), alt = wegL; for (i = 0; i < store.werke.length; i++) if (store.werke[i].id === id) { wegL = { w: store.werke[i], i: i }; store.werke.splice(i, 1); break; } if (alt && alt !== wegL) endgueltigWeg(alt.w); if (G && G.werk.id === id) { G = null; nameEl.textContent = 'Malen nach Zahlen'; farbenEl.innerHTML = ''; fortschritt(); neuZeichnen(); } sichern(); var y1 = ovEl.scrollTop; zeigeBilder(); ovEl.scrollTop = y1; toast('Aus der Liste genommen. Zurückholen geht gleich darüber.', 2600); return; }
    if (a === 'holen') { if (wegL) { store.werke.splice(Math.min(wegL.i, store.werke.length), 0, wegL.w); wegL = null; sichern(); var y2 = ovEl.scrollTop; zeigeBilder(); ovEl.scrollTop = y2; toast('Wieder da! 👍', 1500); } return; }
    if (a === 'fwahl') { fotoWaehlen(); return; }
    if (a === 'fasp') { if (FZ) { FZ.asp = t.getAttribute('data-asp'); FZ.crop = null; zeigeZuschnitt(); } return; }
    if (a === 'fzoom') { if (FZ && FZ.cv) fzZoom(+t.getAttribute('data-d') > 0 ? 1.25 : 0.8, FZ.cw / 2, FZ.ch / 2); return; }
    if (a === 'fweiter') { if (FZ && FZ.cv) { FZ.crop = { sx: -FZ.x / FZ.z, sy: -FZ.y / FZ.z, sw: FZ.cw / FZ.z, sh: FZ.ch / FZ.z }; zeigeFotoFarben(); } return; }
    if (a === 'fzurueck') { if (FZ) zeigeZuschnitt(); return; }
    if (a === 'ffarb') { if (FZ) { FZ.K = +t.getAttribute('data-k'); zeigeFotoFarben(); } return; }
    if (a === 'fgroesse') { if (FZ) zeigeGroesse({ typ: 'foto', name: FZ.name, asp: FZ.asp, K: FZ.K, seed: 11 }, true); return; }
    if (a === 'fzurueck2') { if (FZ) zeigeFotoFarben(); return; }
    if (a === 'hilfe') { zeigeHilfe(); return; }
    if (a === 'ton') { store.ton = !store.ton; sichern(); zeigeMehr(); if (store.ton) ton('plopp'); return; }
    if (a === 'vib') { store.vib = !store.vib; sichern(); zeigeMehr(); return; }
    if (a === 'zahl') { store.zahl = store.zahl === 'gross' ? 'normal' : 'gross'; sichern(); zeigeMehr(); neuZeichnen(); return; }
    if (a === 'finger') { store.finger = store.finger === 'malt' ? 'schiebt' : 'malt'; sichern(); zeigeMehr(); return; }
    if (a === 'raffer') { hideOv(); zeitrafferStart(); return; }
    if (a === 'ansehen') { hideOv(); ganzesBild(true); return; }
    if (a === 'stopp') { zeitrafferEnde(); return; }
  }
  function zeigeMehr() {
    var h = '<div class="mz-karte mz-schmal"><h2>☰ Mehr</h2><div class="mz-wahl">' +
      '<button type="button" data-a="hilfe">❓ So geht’s<small>alles in Ruhe erklärt</small></button>' +
      '<button type="button" data-a="ton">' + (store.ton ? '🔊 Töne: an' : '🔇 Töne: aus') + '<small>antippen zum Umschalten</small></button>' +
      '<button type="button" data-a="vib">' + (store.vib ? '📳 Rütteln: an' : '📴 Rütteln: aus') + '<small>kurzes Brummen beim Malen</small></button>' +
      '<button type="button" data-a="zahl">' + (store.zahl === 'gross' ? '🔢 Zahlen: groß' : '🔢 Zahlen: normal') + '<small>groß = besser lesbar</small></button>' +
      '<button type="button" data-a="finger">' + (store.finger === 'malt' ? '🖌️ Wischen malt' : '✋ Wischen schiebt') + '<small>' + (store.finger === 'malt' ? 'mit einem Finger über die Felder wischen = malen; schieben mit zwei Fingern' : 'ein Finger schiebt das Bild; malen = antippen') + '</small></button>' +
      (G && G.reihe.length ? '<button type="button" data-a="raffer">🎞️ Zeitraffer<small>so ist dein Bild bisher entstanden</small></button>' : '') +
      '</div><p class="mz-leg" style="text-align:center;font-size:15px">Mit einem Eingabestift gilt immer: Stift malt, Finger schiebt.</p><div class="mz-wahl mz-eins mz-stand"></div>' +
      '<div class="mz-reihe">' + (startDa() ? '<button type="button" class="mz-k" data-a="heim">🏠 Startbildschirm</button>' : typeof opts.heim === 'function' ? '<button type="button" class="mz-k" data-a="heim">🏠 Alle Spiele</button>' : '') + '<button type="button" class="mz-k mz-gruen" data-a="zu">✕ Schließen</button></div></div>';
    ov(h, 'mehr');
    if (stand) stand.fuelle(ovEl.querySelector('.mz-stand'), function (sym, titel, unter) { return '<button type="button"><span>' + sym + ' ' + esc(titel) + '</span><small>' + esc(unter) + '</small></button>'; });
  }
  /* ↺ Spielstand zurücksetzen (gemeinsamer Baustein in startbild.js) */
  var stand = window.SpielStand ? window.SpielStand.fuer({
    platz: root, opts: opts, key: KEY,
    welt: { a: '#c9702a', b: '#4a1f08', c: '#ffd9a0', g: ['#ffd84a', '#ff8a2b'], l: ['#ff8ac8', '#e8379a', '#9a1660'] },
    behalten: ['ton', 'vib', 'zahl', 'finger', 'hilfeGesehen'], bleibt: 'alle Einstellungen und die Fotos in deiner Galerie',
    kurz: function () { return 'Bilder: ' + store.werke.length; },
    weg: function () {
      var f = store.werke.filter(function (w) { return w.fertig; }).length, o = store.werke.length - f, p = store.werke.filter(function (w) { return w.spec.typ === 'foto'; }).length, r = [];
      if (f) r.push(['🏅', 'Fertige Bilder: ' + f]);
      if (o) r.push(['🎨', 'Angefangene Bilder: ' + o]);
      if (p) r.push(['📷', 'Malbilder aus eigenen Fotos: ' + p]);
      return r;
    },
    leer: function () { return !store.werke.length; }
  }) : null;
  function zeigeHilfe() {
    ov('<div class="mz-karte mz-schmal mz-hilfe"><h2>❓ So geht’s</h2><ol style="padding-left:24px;margin:0">' +
      '<li>Tippe unten einen <b>Farbtopf</b> an. Alle Felder mit seiner Zahl werden zart <b>gestreift</b> – dort gehört die Farbe hin.</li>' +
      '<li>Tippe ins Bild auf ein gestreiftes Feld – <b>es wird bunt</b>. 🎨</li>' +
      '<li>Ein Finger <b>schiebt</b> das Bild. Mit zwei Fingern – oder mit <b>➕ ➖</b> – kommst du näher ran. Die Zahlen erscheinen, sobald die Felder groß genug sind.</li>' +
      '<li><b>🔍 Wo fehlt’s?</b> fährt dich zu einem Feld, das noch fehlt. So oft du willst – alles ist kostenlos.</li>' +
      '<li>Aus Versehen getippt? <b>↶ Zurück</b> macht das letzte Feld wieder leer. Falsche Farben malen gar nicht erst.</li>' +
      '<li>Alles wird <b>von selbst gespeichert</b>. Unter <b>🖼️ Bilder</b> findest du „Weitermalen“, neue Bilder und eigene Fotos.</li>' +
      '<li>✏️ Hast du einen <b>Eingabestift</b> fürs Tablet? Damit geht es besonders fein: Der Stift malt – auch einfach über die Felder streichen –, der Finger schiebt.</li></ol>' +
      '<button type="button" class="mz-k mz-gruen mz-gross" data-a="zu">👍 Los geht’s</button></div>', 'hilfe');
  }
  function zeigeFertig(neu) {
    clearTimeout(toastT); toastEl.classList.remove('mz-an');
    if (neu) { ton('fertig'); vib([30, 60, 30, 60, 80]); konfetti(); if (typeof opts.onNext === 'function') try { opts.onNext(); } catch (e) {} }
    ganzesBild(true);
    ov('<div class="mz-karte mz-schmal" style="margin-top:12vh"><h2>🎉 Fertig!</h2><p class="mz-leg" style="text-align:center;font-size:20px">Was für ein schönes Bild!<br>Es liegt jetzt unter <b>🖼️ Meine Werke</b>.</p>' +
      '<div class="mz-wahl"><button type="button" data-a="raffer">🎞️ Zeitraffer<small>so ist dein Bild entstanden</small></button>' +
      '<button type="button" data-a="ansehen">🖼️ Bild ansehen<small>ganz in Ruhe, ohne Zahlen</small></button></div>' +
      '<button type="button" class="mz-k mz-gold mz-gross" data-a="bilder2">🎨 Neues Bild aussuchen</button></div>', 'fertig');
  }
  function konfetti() {
    var f = ['#e2483d', '#f7c93a', '#6dbb4c', '#3f7fd6', '#f58fb0', '#a48be0'], i;
    for (i = 0; i < 70; i++) effekte.push({ art: 'ring', x: Math.random() * W0, y: Math.random() * H0 * 0.8, t0: performance.now() + Math.random() * 900, farbe: f[i % f.length] });
    neuZeichnen();
  }

  /* ---- 🎞️ Zeitraffer: das Bild entsteht noch einmal in der Reihenfolge, in der es gemalt wurde ---- */
  function zeitrafferStart() {
    if (!G || !G.reihe.length) return;
    var i; for (i = 0; i < G.n; i++) flaecheMalenRaffer(i, false);
    bctx.putImageData(bimg, 0, 0);
    zeitraffer = { t0: performance.now(), i: 0, dauer: clamp(G.reihe.length * 40, 4000, 14000), linien: true };
    ganzesBild(false);
    ov('<div style="position:absolute;left:50%;bottom:16px;transform:translateX(-50%)"><button type="button" class="mz-k mz-gold" data-a="stopp">⏹ Zeitraffer beenden</button></div>', 'raffer');
    ovEl.style.background = 'transparent'; ovEl.style.pointerEvents = 'none'; ovEl.firstChild.style.pointerEvents = 'auto';
    neuZeichnen();
  }
  function flaecheMalenRaffer(r, an) {
    var d = bimg.data, s = G.start[r], e = G.start[r + 1], i, o, c = an ? G.rgb[G.farbe[r]] : PAPIER;
    for (i = s; i < e; i++) { o = G.idx[i] * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; }
  }
  function zeitrafferSchritt(t) {
    var z = zeitraffer, soll = Math.floor(clamp((t - z.t0) / z.dauer, 0, 1) * G.reihe.length);
    if (soll > z.i) { while (z.i < soll) flaecheMalenRaffer(G.reihe[z.i++], true); bctx.putImageData(bimg, 0, 0); }
    if (z.i >= G.reihe.length) { z.linien = false; if (t - z.t0 > z.dauer + 1800) zeitrafferEnde(); }
  }
  function zeitrafferEnde() {
    if (!zeitraffer) return;
    zeitraffer = null; ovEl.style.background = ''; ovEl.style.pointerEvents = ''; hideOv(); allesMalen(); neuZeichnen();
    if (G && fertigAlle()) zeigeFertig(false);
  }

  /* ================= 📷 eigenes Foto ================= */
  var FZ = null, fotoIn = null;
  function fotoWaehlen() {
    if (typeof opts.fotoWaehlen === 'function') {   /* eigene Foto-Auswahl der App; gibt sie „false“ zurück, nimmt das Spiel die normale Dateiauswahl */
      var r;
      try { r = opts.fotoWaehlen(function (src, name) { if (!dead && src) fotoLaden(src, name); }); }
      catch (e) { toast('Die Bilder gehen gerade nicht auf. Versuch es gleich nochmal.', 3000); return; }
      if (r !== false) return;
    }
    if (!fotoIn) {
      fotoIn = document.createElement('input'); fotoIn.type = 'file'; fotoIn.accept = 'image/*'; fotoIn.className = 'mz-fin'; fotoIn.tabIndex = -1; fotoIn.setAttribute('aria-hidden', 'true');
      fotoIn.addEventListener('change', function () { var f = fotoIn.files && fotoIn.files[0]; if (f) fotoLaden(f, f.name); });
      root.appendChild(fotoIn);
    }
    fotoIn.value = ''; fotoIn.click();
  }
  function fotoName(n) {
    n = String(n || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_]+/g, ' ').replace(/[<>&"]/g, '').trim();
    if (!/[a-zäöüß]{3}/i.test(n.replace(/^(img|dsc|dscn|pxl|mvimg|vid|wp|photo|screenshot|bildschirmfoto)\b/i, ''))) n = '';
    if (n.length > 30) n = n.slice(0, 28) + '…';
    return n || 'Mein Foto';
  }
  function fotoLaden(src, name) {
    var img = new Image(), url = typeof src === 'string' ? src : null, eigen = false;
    if (!url) { try { url = URL.createObjectURL(src); eigen = true; } catch (e) { toast('Dieses Foto kann ich leider nicht öffnen.', 3000); return; } }
    zeigeLaden('Dein Foto wird geöffnet …', 0.3);
    function fertig() { if (eigen) try { URL.revokeObjectURL(url); } catch (e) {} }
    img.onload = function () {
      var iw = img.naturalWidth, ih = img.naturalHeight, f, c;
      if (dead) return fertig();
      if (!iw || !ih) { fertig(); hideOv(); toast('Dieses Foto kann ich leider nicht öffnen. Probier ein anderes.', 3000); return; }
      f = Math.min(1, 1800 / Math.max(iw, ih)); c = mkCanvas(iw * f, ih * f);
      try { var x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); x.getImageData(0, 0, 1, 1); }
      catch (e) { fertig(); hideOv(); toast('Dieses Foto kann ich leider nicht öffnen. Probier ein anderes.', 3000); return; }
      fertig();
      FZ = { src: c, name: fotoName(name), asp: hochkant() ? 'h' : 'q', K: 18 };
      zeigeZuschnitt();
    };
    img.onerror = function () { fertig(); if (!dead) { hideOv(); toast('Dieses Foto kann ich leider nicht öffnen. Probier ein anderes.', 3000); } };
    img.src = url;
  }
  function aspVerh(a) { return a === 'h' ? 4 / 3 : a === '1' ? 1 : 3 / 4; }   /* Höhe ÷ Breite */
  function zeigeZuschnitt() {
    var h = '<div class="mz-karte mz-schmal"><h2>✂️ Ausschnitt wählen</h2>' +
      '<p class="mz-leg">Schieb das Foto mit dem Finger, bis das Wichtige im Rahmen ist. Mit zwei Fingern – oder mit ➖ ➕ – weiter weg oder näher ran.</p>' +
      '<div class="mz-chips">' + [['h', '▯ Hochkant'], ['q', '▭ Quer'], ['1', '▢ Quadrat']].map(function (a) { return '<button type="button" data-a="fasp" data-asp="' + a[0] + '"' + (FZ.asp === a[0] ? ' class="mz-an"' : '') + '>' + a[1] + '</button>'; }).join('') + '</div>' +
      '<div class="mz-zbox"><canvas class="mz-zc" width="4" height="3"></canvas></div>' +
      '<div class="mz-reihe" style="margin-top:6px"><button type="button" class="mz-k" data-a="fzoom" data-d="-1">➖ Weiter weg</button><button type="button" class="mz-k" data-a="fzoom" data-d="1">➕ Näher ran</button></div>' +
      '<button type="button" class="mz-k mz-gruen mz-gross" data-a="fweiter">Weiter ›</button>' +
      '<div class="mz-reihe"><button type="button" class="mz-k" data-a="fwahl">🖼️ Anderes Foto</button><button type="button" class="mz-k" data-a="bilder2">✕ Abbrechen</button></div></div>';
    ov(h, 'foto1');
    var c = ovEl.querySelector('.mz-zc'), d = Math.min(2, window.devicePixelRatio || 1), iw = FZ.src.width, ih = FZ.src.height, vh = aspVerh(FZ.asp);
    var bw = Math.min(c.parentNode.offsetWidth || 320, (ovEl.clientHeight - 330) / vh);
    c.style.width = Math.max(200, bw) + 'px'; c.style.margin = '0 auto';
    FZ.cv = c; FZ.cw = Math.round(Math.max(200, bw) * d); FZ.ch = Math.round(FZ.cw * vh); c.width = FZ.cw; c.height = FZ.ch;
    FZ.zmin = Math.max(FZ.cw / iw, FZ.ch / ih); FZ.pt = {};
    if (FZ.crop) { FZ.z = FZ.cw / FZ.crop.sw; FZ.x = -FZ.crop.sx * FZ.z; FZ.y = -FZ.crop.sy * FZ.z; }
    else { FZ.z = FZ.zmin; FZ.x = (FZ.cw - iw * FZ.z) / 2; FZ.y = (FZ.ch - ih * FZ.z) / 2; }
    c.addEventListener('pointerdown', fzDown); c.addEventListener('pointermove', fzMove); c.addEventListener('pointerup', fzUp); c.addEventListener('pointercancel', fzUp);
    c.addEventListener('wheel', function (e) { e.preventDefault(); var p = fzPos(e); fzZoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, p.x, p.y); }, { passive: false });
    fzMal();
  }
  function fzEnde() { if (FZ) FZ.cv = null; }
  function fzMal() {
    if (!FZ || !FZ.cv) return;
    var c = FZ.cv.getContext('2d'), iw, ih, n, x, y;
    FZ.z = clamp(FZ.z, FZ.zmin, FZ.zmin * 8); iw = FZ.src.width * FZ.z; ih = FZ.src.height * FZ.z;
    FZ.x = clamp(FZ.x, FZ.cw - iw, 0); FZ.y = clamp(FZ.y, FZ.ch - ih, 0);
    c.fillStyle = '#2b1d12'; c.fillRect(0, 0, FZ.cw, FZ.ch); c.imageSmoothingQuality = 'high'; c.drawImage(FZ.src, FZ.x, FZ.y, iw, ih);
    c.fillStyle = 'rgba(255,255,255,.35)';
    for (n = 1; n < 3; n++) { x = Math.round(FZ.cw * n / 3); y = Math.round(FZ.ch * n / 3); c.fillRect(x, 0, 1, FZ.ch); c.fillRect(0, y, FZ.cw, 1); }
  }
  function fzZoom(f, px, py) { if (!FZ || !FZ.cv) return; var nz = clamp(FZ.z * f, FZ.zmin, FZ.zmin * 8); FZ.x = px - (px - FZ.x) * nz / FZ.z; FZ.y = py - (py - FZ.y) * nz / FZ.z; FZ.z = nz; fzMal(); }
  function fzPos(e) { var b = FZ.cv.getBoundingClientRect(); return { x: (e.clientX - b.left) * FZ.cw / (b.width || 1), y: (e.clientY - b.top) * FZ.ch / (b.height || 1) }; }
  function fzDown(e) { if (!FZ || !FZ.cv) return; FZ.pt[e.pointerId] = fzPos(e); try { FZ.cv.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); }
  function fzMove(e) {
    if (!FZ || !FZ.cv || !FZ.pt[e.pointerId]) return;
    var p = FZ.pt[e.pointerId], q = fzPos(e), ids = Object.keys(FZ.pt), A, B, a0, b0, d0, d1; e.preventDefault();
    if (ids.length >= 2) {
      A = ids[0]; B = ids[1]; a0 = FZ.pt[A]; b0 = FZ.pt[B]; FZ.pt[e.pointerId] = q;
      d0 = Math.hypot(a0.x - b0.x, a0.y - b0.y) || 1; d1 = Math.hypot(FZ.pt[A].x - FZ.pt[B].x, FZ.pt[A].y - FZ.pt[B].y) || 1;
      FZ.x += (FZ.pt[A].x + FZ.pt[B].x - a0.x - b0.x) / 2; FZ.y += (FZ.pt[A].y + FZ.pt[B].y - a0.y - b0.y) / 2;
      fzZoom(d1 / d0, (FZ.pt[A].x + FZ.pt[B].x) / 2, (FZ.pt[A].y + FZ.pt[B].y) / 2);
    } else { FZ.x += q.x - p.x; FZ.y += q.y - p.y; FZ.pt[e.pointerId] = q; fzMal(); }
  }
  function fzUp(e) { if (FZ && FZ.pt) delete FZ.pt[e.pointerId]; }
  function zeigeFotoFarben() {
    var h = '<div class="mz-karte mz-schmal"><h2>🎨 Wie viele Farben?</h2><div style="max-width:340px;margin:0 auto"><canvas class="mz-fvor" style="width:100%;border-radius:12px;display:block;background:#eee"></canvas></div>' +
      '<div class="mz-chips">' + [[10, 'Wenige', 'einfach'], [18, 'Mittel', 'schön'], [26, 'Viele', 'genau']].map(function (k) { return '<button type="button" data-a="ffarb" data-k="' + k[0] + '"' + (FZ.K === k[0] ? ' class="mz-an"' : '') + '>' + k[1] + ' <small style="opacity:.7">(' + k[2] + ')</small></button>'; }).join('') + '</div>' +
      '<p class="mz-leg" style="text-align:center;font-size:15px">So ungefähr sieht dein Bild fertig gemalt aus.</p>' +
      '<button type="button" class="mz-k mz-gruen mz-gross" data-a="fgroesse">Weiter ›</button>' +
      '<div class="mz-reihe"><button type="button" class="mz-k" data-a="fzurueck">‹ Ausschnitt ändern</button><button type="button" class="mz-k" data-a="bilder2">✕ Abbrechen</button></div></div>';
    ov(h, 'foto2');
    var c = ovEl.querySelector('.mz-fvor'), vh = aspVerh(FZ.asp), w = 240, hh = Math.round(w * vh), x;
    c.width = w; c.height = hh; x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high';
    x.drawImage(FZ.src, FZ.crop.sx, FZ.crop.sy, FZ.crop.sw, FZ.crop.sh, 0, 0, w, hh);
    try {
      var img = x.getImageData(0, 0, w, hh), km = quantKMeans(img.data, w * hh, FZ.K, 11), rgb = km.pal.map(hexRgb), i, o, cc;
      glaetten(km.q, w, hh, false);
      for (i = 0; i < w * hh; i++) { cc = rgb[km.q[i]]; o = i * 4; img.data[o] = cc[0]; img.data[o + 1] = cc[1]; img.data[o + 2] = cc[2]; }
      x.putImageData(img, 0, 0);
    } catch (e) {}
  }
  function fotoFertig(sp) {
    /* den Ausschnitt in Riesig-Größe als Bilddatei auf dem Gerät ablegen – daraus entsteht das Bild jedes Mal neu, genau gleich */
    var m = masse('riesig', FZ.asp), c = mkCanvas(m.w, m.h), x = c.getContext('2d');
    x.imageSmoothingQuality = 'high'; x.drawImage(FZ.src, FZ.crop.sx, FZ.crop.sy, FZ.crop.sw, FZ.crop.sh, 0, 0, m.w, m.h);
    zeigeLaden('Dein Foto wird aufgehoben …', 0.05);
    c.toBlob(function (blob) {
      if (dead) return;
      if (!blob) { hideOv(); toast('Das Foto ließ sich nicht aufheben 😕', 3000); return; }
      var fid = 'f' + Date.now().toString(36);
      fotoAblegen(fid, blob).then(function (ok) {
        if (!ok) toast('Hinweis: Das Foto bleibt nur, bis die Seite geschlossen wird.', 3500);
        sp.fid = fid; sp.seed = hashText(fid); FZ = null;
        bildLaden(neuesWerk(sp));
      });
    }, 'image/jpeg', 0.92);
  }

  /* ================= Startbildschirm (12.12.2026): gemeinsamer Baukasten im Maler-Look ================= */
  var startBild = null;
  var PALETTE_SVG = '<svg viewBox="0 0 150 140" aria-hidden="true"><defs><linearGradient id="mzHolz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2c98a"/><stop offset="1" stop-color="#cf9550"/></linearGradient></defs><path d="M75 10C38 10 12 32 12 62c0 26 20 44 46 46 12 1 16-6 14-14-2-9 4-15 13-14 9 1 18 6 30 2 14-5 23-17 23-32C138 28 110 10 75 10z" fill="url(#mzHolz)" stroke="#4a2a10" stroke-width="3"/><ellipse cx="84" cy="92" rx="9" ry="6.5" fill="#fff6e8" stroke="#4a2a10" stroke-width="2.4"/><circle cx="46" cy="40" r="11" fill="#ff5d5d" stroke="#4a2a10" stroke-width="2"/><circle cx="42" cy="36" r="3.4" fill="#fff" opacity=".6"/><text x="48" y="46" text-anchor="middle" font-family="SpielSchrift,Arial Black,sans-serif" font-size="11" fill="#fff" stroke="#4a2a10" stroke-width=".6">1</text><circle cx="76" cy="30" r="11" fill="#ffc83a" stroke="#4a2a10" stroke-width="2"/><circle cx="72" cy="26" r="3.4" fill="#fff" opacity=".6"/><text x="78" y="36" text-anchor="middle" font-family="SpielSchrift,Arial Black,sans-serif" font-size="11" fill="#fff" stroke="#4a2a10" stroke-width=".6">2</text><circle cx="106" cy="40" r="11" fill="#3ac06a" stroke="#4a2a10" stroke-width="2"/><circle cx="102" cy="36" r="3.4" fill="#fff" opacity=".6"/><text x="108" y="46" text-anchor="middle" font-family="SpielSchrift,Arial Black,sans-serif" font-size="11" fill="#fff" stroke="#4a2a10" stroke-width=".6">3</text><circle cx="116" cy="70" r="11" fill="#3a8cff" stroke="#4a2a10" stroke-width="2"/><circle cx="112" cy="66" r="3.4" fill="#fff" opacity=".6"/><text x="118" y="76" text-anchor="middle" font-family="SpielSchrift,Arial Black,sans-serif" font-size="11" fill="#fff" stroke="#4a2a10" stroke-width=".6">4</text><circle cx="40" cy="72" r="11" fill="#b86aff" stroke="#4a2a10" stroke-width="2"/><circle cx="36" cy="68" r="3.4" fill="#fff" opacity=".6"/><text x="42" y="78" text-anchor="middle" font-family="SpielSchrift,Arial Black,sans-serif" font-size="11" fill="#fff" stroke="#4a2a10" stroke-width=".6">5</text><circle cx="70" cy="62" r="3.6" fill="#3a1f08"/><circle cx="90" cy="62" r="3.6" fill="#3a1f08"/><circle cx="71.2" cy="60.8" r="1.2" fill="#fff"/><circle cx="91.2" cy="60.8" r="1.2" fill="#fff"/><path d="M71 71q9 8 18 0" fill="none" stroke="#3a1f08" stroke-width="2.6" stroke-linecap="round"/><circle cx="64" cy="70" r="3.6" fill="#ff8a7a" opacity=".55"/><circle cx="96" cy="70" r="3.6" fill="#ff8a7a" opacity=".55"/><g transform="translate(22 120)"><rect x="0" y="2" width="70" height="8" rx="4" fill="#d8343f" stroke="#4a1010" stroke-width="2"/><rect x="70" y="1" width="14" height="10" fill="#c9ced8" stroke="#3a3a3a" stroke-width="1.8"/><path d="M84 1c10 0 20 3 24 5-4 2-14 5-24 5z" fill="#3a8cff" stroke="#14306a" stroke-width="1.8" stroke-linejoin="round"/></g></svg>';
  function zeigeStartbild(letztes) {
    if (!window.SpielStartbild || opts.ohneStartbild || startBild) return;
    var fertig = store.werke.filter(function (w) { return w.fertig; }).length;
    var kacheln = [
      { sym: '🖼️', text: 'Neues Bild', unter: 'viele Motive', fn: function () { if (!store.sorte || store.sorte === 'foto' || store.sorte === 'werke') store.sorte = SORTEN[0].id; zeigeBilder(); }, farbe: ['#ff5d5d', '#ff5d5d', '#9a1a1a'], titel: 'Ein neues Bild zum Ausmalen aussuchen' },
      { sym: '📷', text: 'Eigenes Foto', unter: 'wird zum Malbild', fn: function () { store.sorte = 'foto'; zeigeBilder(); }, farbe: ['#ffc83a', '#ffc83a', '#8a5a00'], titel: 'Aus einem eigenen Foto ein Bild zum Ausmalen machen' },
      { sym: '🏅', text: 'Meine Werke', unter: fertig ? fertig + ' fertig' : 'alle deine Bilder', fn: function () { store.sorte = 'werke'; zeigeBilder(); }, farbe: ['#3ac06a', '#3ac06a', '#16602e'], titel: 'Deine angefangenen und fertigen Bilder' },
      { sym: '❓', text: 'So geht\'s', unter: 'kurz erklärt', fn: function () { zeigeHilfe(); }, farbe: ['#3a8cff', '#3a8cff', '#14306a'], titel: 'So funktioniert Malen nach Zahlen' },
      { sym: '⚙️', text: 'Einstellungen', unter: 'Töne, Zahlen, Wischen', fn: function () { zeigeMehr(); }, farbe: ['#b86aff', '#b86aff', '#4a1a8a'], titel: 'Töne, Zahlen, Wischen – und ganz von vorn anfangen' }
    ];
    startBild = window.SpielStartbild.zeige(root, {
      hintergrund: 'voll', z: 30, klasse: 'sb-malen', css: START_CSS,
      welt: { a: '#fbf6ee', b: '#3a1f08', c: '#ffe2b8', h: '#ffe8c8', g: ['#ffd84a', '#ff8a2b'], l: ['#ff8ac8', '#e8379a', '#9a1660'] },
      titel: 'Malen|nach Zahlen'.split('|'), titelGroesse: [64, 44],
      figurHtml: PALETTE_SVG,
      unter: 'Jede Zahl ist eine Farbe – tippen, und das Bild wird bunt.',
      pillen: fertig ? [{ sym: '🏅', wert: String(fertig), titel: 'Fertig gemalte Bilder' }] : [],
      heim: typeof opts.heim === 'function' ? function () { if (G) sichernJetzt(); opts.heim(); } : null,
      haupt: letztes ? { text: 'Weitermalen', unter: bildName(letztes.spec) + ' · ' + (letztes.pct || 0) + ' % gemalt' }
                     : { text: 'Bild aussuchen', unter: 'Mandalas, Landschaften, Tiere & mehr', fn: function () { if (G) zeigeBilder(); } },
      kacheln: kacheln,
      beimZu: function () { startBild = null; if (!dead && !G && ovEl.hidden) zeigeBilder(); }
    });
  }
  /* 12.12.: Zurück und 🏠 im Spiel führen zum Startbildschirm – dort weiterspielen oder etwas anderes wählen (sein Wunsch) */
  function startDa() { return !!window.SpielStartbild && !(opts && opts.ohneStartbild); }
  function zumStart() {
    if (dead || startBild || !startDa()) return false;
    if (!ovEl.hidden && ovArt === 'laden') return false;
    if (zeitraffer) zeitrafferEnde();
    if (G) sichernJetzt();
    if (!ovEl.hidden) hideOv();
    var w = G && store.aktuell ? werkVon(store.aktuell) : null;
    zeigeStartbild(w && !w.fertig ? w : null); return !!startBild;
  }
  var START_CSS = '' +
    '@media (max-height:610px) and (orientation:portrait){.sb-malen .sb-unter{display:none}}' +   /* ganz kleine Handys: Platz für die Knöpfe */
    /* Leinwand mit Farbklecksen in den Ecken */
    '.sb-malen.sb-voll .sb-grund{background:radial-gradient(circle at 6% 8%,#ff5d5d 0 34px,rgba(255,93,93,0) 35px),radial-gradient(circle at 12% 15%,#ff5d5d 0 12px,rgba(255,93,93,0) 13px),' +
      'radial-gradient(circle at 96% 20%,#3a8cff 0 40px,rgba(58,140,255,0) 41px),radial-gradient(circle at 88% 27%,#3a8cff 0 10px,rgba(58,140,255,0) 11px),' +
      'radial-gradient(circle at 3% 62%,#ffc83a 0 30px,rgba(255,200,58,0) 31px),radial-gradient(circle at 98% 70%,#3ac06a 0 28px,rgba(58,192,106,0) 29px),' +
      'radial-gradient(circle at 92% 64%,#3ac06a 0 9px,rgba(58,192,106,0) 10px),radial-gradient(circle at 8% 96%,#b86aff 0 36px,rgba(184,106,255,0) 37px),' +
      'repeating-linear-gradient(0deg,rgba(120,90,50,.05) 0 1px,rgba(0,0,0,0) 1px 4px),repeating-linear-gradient(90deg,rgba(120,90,50,.05) 0 1px,rgba(0,0,0,0) 1px 4px),' +
      'radial-gradient(120% 80% at 50% 35%,#fffdf8 0%,#f6efe2 70%,#e9dcc4 100%)}' +
    '.sb-malen.sb-voll .sb-grund::after{content:none}' +
    '.sb-malen .sb-strahl{background:repeating-conic-gradient(rgba(255,170,60,.16) 0deg 9deg,rgba(255,170,60,0) 9deg 22.5deg)}' +
    '.sb-malen .sb-maskott::before{background:radial-gradient(circle at 50% 45%,rgba(255,255,255,.95),rgba(255,226,184,.5) 45%,rgba(255,226,184,0) 70%)}' +
    '.sb-malen .sb-zl .sb-f{background-image:linear-gradient(#ffffff 30%,#ffe8c8)}' +
    '.sb-malen .sb-unter{color:#4a2a10;background:rgba(255,255,255,.8);box-shadow:0 2px 8px rgba(74,42,16,.12)}' +
    '.sb-malen .sb-heim,.sb-malen .sb-pille{background:#3a1f08;border-color:#3a1f08}' +
    /* Farbtopf-Knöpfe: weiß mit Farbe, die oben herunterläuft */
    '.sb-malen .sb-kachel{background:#fffdf8;color:var(--k3);border-radius:14px;padding-top:16px;box-shadow:inset 0 0 0 2.5px var(--k1),0 4px 0 rgba(74,42,16,.25),0 8px 14px rgba(74,42,16,.2)}' +
    '.sb-malen .sb-kachel:active{box-shadow:inset 0 0 0 2.5px var(--k1),0 1px 0 rgba(74,42,16,.25)}' +
    '.sb-malen .sb-kachel::before{left:0;right:0;top:0;height:22px;border-radius:12px 12px 0 0;background:radial-gradient(circle at 18% 100%,var(--k1) 0 6px,rgba(0,0,0,0) 6.5px),radial-gradient(circle at 52% 100%,var(--k1) 0 8px,rgba(0,0,0,0) 8.5px),radial-gradient(circle at 80% 100%,var(--k1) 0 5px,rgba(0,0,0,0) 5.5px),linear-gradient(var(--k1),var(--k1)) 0 0/100% 12px no-repeat}' +
    '.sb-malen .sb-ks{background:var(--k1);border-radius:50%;box-shadow:inset 0 -3px 0 rgba(0,0,0,.18)}' +
    '.sb-malen .sb-kt b{color:var(--k3);text-shadow:none}' +
    '.sb-malen .sb-kt small{color:#6b5030;text-shadow:none;opacity:1}' +
    '.sb-malen .sb-figur svg{width:160px;height:149px}' +
    '.sb-malen .sb-maskott{width:160px;height:150px}' +
    '.sb-kurz.sb-malen .sb-figur svg{width:118px;height:110px}' +
    '.sb-kurz.sb-malen .sb-maskott{width:118px;height:112px}' +
    '.sb-quer.sb-malen .sb-figur svg{width:80px;height:75px}' +
    '.sb-quer.sb-malen .sb-maskott{width:84px;height:78px}';

  /* ================= Zurück-Taste (Handy) und Größe ================= */
  function back() {
    if (startBild) return false;   // Startbildschirm: die Seite darf gehen
    if (zeitraffer) { zeitrafferEnde(); return true; }
    if (ovEl.hidden) return zumStart();
    if (ovArt === 'laden') return true;
    if (ovArt === 'foto2' && FZ) { zeigeZuschnitt(); return true; }
    if (ovArt === 'foto3' && FZ) { zeigeFotoFarben(); return true; }
    if (ovArt === 'foto1' || ovArt === 'groesse') { zeigeBilder(); return true; }
    if (ovArt === 'bilder' && !G) return zumStart();
    hideOv(); if (!G) zeigeBilder(); return true;
  }
  var ro = null;
  function beiGroesse() { var war = W0; groesseAnpassen(); if (G && war && W0 && war !== W0) ganzesBild(false); neuZeichnen(); }
  if (window.ResizeObserver) { ro = new ResizeObserver(beiGroesse); ro.observe(feld); } else window.addEventListener('resize', beiGroesse);
  function sichtbar() { if (document.visibilityState === 'visible') { if (G) wachBleiben(true); } else { if (G) sichernJetzt(); } }
  document.addEventListener('visibilitychange', sichtbar);
  if (window.SpielBilder) SpielBilder.wieder(feld, function () { if (!dead) { neuZeichnen(); if (FZ && FZ.cv) fzMal(); } });   // nach einem Handy-Ausfall neu malen
  function geht() { if (G && !dead) sichernJetzt(); }
  window.addEventListener('pagehide', geht);

  /* ---- Start: das zuletzt gemalte Bild öffnen, sonst die Bilderauswahl ---- */
  groesseAnpassen(); neuZeichnen();
  var letztes = store.aktuell && werkVon(store.aktuell);
  /* mit Startbildschirm wird die Bilder-Auswahl erst danach aufgebaut – so ruckelt nichts beim Erscheinen */
  var mitStart = !!window.SpielStartbild && !opts.ohneStartbild;
  if (letztes && !letztes.fertig) bildLaden(letztes); else if (!mitStart) zeigeBilder();
  zeigeStartbild(letztes && !letztes.fertig ? letztes : null);
  setTimeout(aufraeumen, 1500);

  return {
    destroy: function () {
      if (dead) return;
      if (G) sichernJetzt();
      dead = true; ladeTicket++; clearTimeout(sichernT);
      if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); }
      wachBleiben(false); if (raf) cancelAnimationFrame(raf);
      if (ro) ro.disconnect(); document.removeEventListener('visibilitychange', sichtbar); window.removeEventListener('pagehide', geht);
      if (root.parentNode) root.parentNode.removeChild(root);
    },
    back: back,
    zumStart: zumStart,
    busy: function () { return false; },   /* Spiele bremsen nie ein Update */
    _pruef: function () {   /* nur für die Testseite: Einblick und Zeitmessung */
      return { cam: cam, G: G, sel: sel, zGanz: zGanz(), zMax: zMax(), W0: W0, H0: H0, malen: malen, farbeWaehlen: farbeWaehlen, neu: neuZeichnen,
        messen: function (n, pfadAuch) { var t0 = performance.now(); for (var i = 0; i < n; i++) { dirty = true; if (pfadAuch) pfadNeu = true; zeichnen(performance.now()); } return (performance.now() - t0) / n; } };
    },
    pause: function () { if (G) sichernJetzt(); wachBleiben(false); },
    resume: function () { groesseAnpassen(); neuZeichnen(); if (G) wachBleiben(true); }
  };
}

window.MalenSpiel = { start: window.SpielStand ? window.SpielStand.huelle(start) : start, _kern: { flaechenBauen: flaechenBauen, quelleMalen: quelleMalen, bildSpec: bildSpec, masse: masse, groesse: groesse } };
})();
