// Spiele-Ecke – Drehwurm: bunte Schrauben aus Brettern und echten 3D-Geräten drehen, drei gleiche füllen eine Kiste.
// Endlos viele, geprüft lösbare Level in 12 Welten, Endgegner mit eigener Gegenwehr und eine Werkstatt ohne Ende.
// 3D-Bild mit three.js (eigene Datei loch-three.js). Alles bleibt auf dem Gerät (Eintrag „spiele-ecke-schraube“ im Speicher), nichts geht ins Internet.
if (typeof window === "undefined") self.window = self;
/* 🔩 Schrauben-Spiel – Teil 1: Regeln und Level-Generator (19.12.2026)
   Ganz ohne Bild: Formen, Verdeckung, Kisten, Ablage, Sonderschrauben, Löser und Probespieler.
   So entsteht ein Level:
     1. Platten (2D) oder ein Gerät (3D) werden aufgebaut, jede Schraube kennt die Teile, die sie verdecken.
     2. Eine gültige Reihenfolge zum Rausdrehen wird ausgewürfelt (nach den echten Regeln).
     3. Entlang dieser Reihenfolge bekommen die Schrauben ihre Farben und die Kisten ihre Folge – damit gibt es
        IMMER mindestens einen Weg zum Sieg. Der wird zum Schluss mit den echten Regeln nachgespielt.
     4. Mehrere Einfärbungen werden von Probespielern gespielt; genommen wird die, deren Schwierigkeit zum Level passt. */
(function () {
'use strict';
var SW = window.Schraubwerk = window.Schraubwerk || {};
var TAU = Math.PI * 2;
var R2 = 0.4, R3 = 0.3;                 /* Kopf-Radius der Schrauben in 2D- und 3D-Leveln */

function zufall(seed) {
  var a = (seed >>> 0) || 1;
  return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function mische(a, R) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function aus(a, R) { return a[Math.floor(R() * a.length)]; }

/* ═════════════════ 2D: Formen ═════════════════ */
function rundPoly(p, r) {          /* Ecken abrunden */
  var out = [], n = p.length;
  for (var i = 0; i < n; i++) {
    var a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n];
    var ax = a[0] - b[0], ay = a[1] - b[1], cx = c[0] - b[0], cy = c[1] - b[1];
    var la = Math.hypot(ax, ay), lc = Math.hypot(cx, cy), d = Math.min(b[2] != null ? b[2] : r, la * 0.499, lc * 0.499);
    if (d < 0.02) { out.push([b[0], b[1]]); continue; }
    var x0 = b[0] + ax / la * d, y0 = b[1] + ay / la * d, x1 = b[0] + cx / lc * d, y1 = b[1] + cy / lc * d;
    for (var k = 0; k <= 6; k++) { var t = k / 6, u = 1 - t; out.push([u * u * x0 + 2 * u * t * b[0] + t * t * x1, u * u * y0 + 2 * u * t * b[1] + t * t * y1]); }
  }
  return out;
}
function kreis(r, n, dreh) { var a = []; for (var i = 0; i < n; i++) { var w = i / n * TAU + (dreh || 0); a.push([Math.cos(w) * r, Math.sin(w) * r]); } return a; }
function rechteck(w, h) { return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]; }
function flaeche(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
function verdichte(p, m) {
  var out = []; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / m)); for (var k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  return out;
}
/* sym: 1 = links/rechts gleich (darf auf der Mitte liegen). g: ungefähre Größe 0…1 */
var FORMEN = {
  balken: function (g, R) { var l = 2.3 + g * 3.2; return { a: rundPoly(rechteck(l, 1.12), 0.56), sym: 1, min: 2 }; },
  platte: function (g, R) { return { a: rundPoly(rechteck(2.0 + g * 2.1, 1.7 + g * 1.5), 0.34), sym: 1, min: 2 }; },
  quadrat: function (g) { var s = 1.7 + g * 1.5; return { a: rundPoly(rechteck(s, s), 0.36), sym: 1, min: 2 }; },
  scheibe: function (g) { return { a: kreis(0.95 + g * 0.85, 44), sym: 1, min: 1 }; },
  ring: function (g) { var r = 1.65 + g * 0.75; return { a: kreis(r, 52), l: [kreis(r - 1.12, 30)], sym: 1, min: 2 }; },
  dreieck: function (g) { var s = 1.75 + g * 0.8; return { a: rundPoly([[-s, -s * 0.72], [s, -s * 0.72], [0, s * 0.95]], 0.55), sym: 1, min: 2 }; },
  sechseck: function (g) { return { a: rundPoly(kreis(1.25 + g * 0.75, 6, Math.PI / 6), 0.3), sym: 1, min: 2 }; },
  winkel: function (g) { var a = 1.5 + g * 0.7, d = 1.12; return { a: rundPoly([[-a, -a], [a, -a], [a, -a + d], [-a + d, -a + d], [-a + d, a], [-a, a]], 0.42), sym: 0, min: 2 }; },
  tee: function (g) { var a = 1.6 + g * 0.6, d = 0.57; return { a: rundPoly([[-d, -a], [d, -a], [d, a - 2 * d], [a, a - 2 * d], [a, a], [-a, a], [-a, a - 2 * d], [-d, a - 2 * d]], 0.36), sym: 1, min: 2 }; },
  kreuz: function (g) { var a = 1.55 + g * 0.6, d = 0.58; return { a: rundPoly([[-d, -a], [d, -a], [d, -d], [a, -d], [a, d], [d, d], [d, a], [-d, a], [-d, d], [-a, d], [-a, -d], [-d, -d]], 0.3), sym: 1, min: 2 }; },
  stern: function (g) { var r = 1.75 + g * 0.6, p = []; for (var i = 0; i < 10; i++) { var w = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.56 : r; p.push([Math.cos(w) * q, Math.sin(w) * q]); } return { a: rundPoly(p, 0.34), sym: 1, min: 1 }; },
  herz: function (g) {
    var s = 1.45 + g * 0.45, p = []; for (var i = 0; i < 46; i++) { var t = i / 46 * TAU, x = 16 * Math.pow(Math.sin(t), 3), y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); p.push([x / 16 * s * 1.12, (y + 2.5) / 16 * s * 1.08]); } if (flaeche(p) < 0) p.reverse();
    return { a: p, sym: 1, min: 2 };
  },
  zahnrad: function (g) { var r = 1.3 + g * 0.75, n = 8 + Math.round(g * 3), p = []; for (var i = 0; i < n; i++) { var w = i / n * TAU, h = TAU / n; [[0.0, 0.86], [0.22, 0.86], [0.3, 1.08], [0.64, 1.08], [0.72, 0.86]].forEach(function (z) { p.push([Math.cos(w + z[0] * h) * r * z[1], Math.sin(w + z[0] * h) * r * z[1]]); }); } return { a: rundPoly(p, 0.1), l: r > 1.75 ? [kreis(0.42, 22)] : null, sym: 0, min: 1 }; },
  blume: function (g) { var r = 1.35 + g * 0.65, p = []; for (var i = 0; i < 60; i++) { var w = i / 60 * TAU, q = r * (0.9 + 0.15 * Math.cos(6 * w)); p.push([Math.cos(w) * q, Math.sin(w) * q]); } return { a: p, sym: 1, min: 1 }; },
  rahmen: function (g) { var w = 3.5 + g * 1.0, h = 3.1 + g * 1.0, d = 1.12; return { a: rundPoly(rechteck(w, h), 0.5), l: [rundPoly(rechteck(w - 2 * d, h - 2 * d), 0.2)], sym: 1, min: 3 }; },
  bogen: function (g) { var r = 2.1 + g * 0.7, d = 1.12, p = [], i, n = 18, w0 = Math.PI * 0.06; for (i = 0; i <= n; i++) { var w = w0 + (Math.PI - 2 * w0) * i / n; p.push([Math.cos(w) * r, Math.sin(w) * r - r * 0.55]); } for (i = n; i >= 0; i--) { w = w0 + (Math.PI - 2 * w0) * i / n; p.push([Math.cos(w) * (r - d), Math.sin(w) * (r - d) - r * 0.55]); } return { a: rundPoly(p, 0.3), sym: 1, min: 2 }; },
  pfeil: function (g) { var a = 1.75 + g * 0.6, d = 0.57; return { a: rundPoly([[-d, -a], [d, -a], [d, 0.05], [1.35, 0.05], [0, a], [-1.35, 0.05], [-d, 0.05]], 0.3), sym: 1, min: 2 }; }
};
function imPoly(p, x, y) { var d = false; for (var i = 0, j = p.length - 1; i < p.length; j = i++) { var a = p[i], b = p[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; }
function kantenAbst(p, x, y) {
  var m = 1e9; for (var i = 0, j = p.length - 1; i < p.length; j = i++) { var a = p[j], b = p[i], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l, 0, 1) : 0, ex = a[0] + dx * t - x, ey = a[1] + dy * t - y, d = ex * ex + ey * ey; if (d < m) m = d; }
  return Math.sqrt(m);
}
/* Abstand eines Punktes zur Platte: negativ = liegt drin */
function abstand(T, x, y) {
  if (Math.hypot(x - T.x, y - T.y) > T.rad + 1.2) return 9;
  var d = kantenAbst(T.poly, x, y), drin = imPoly(T.poly, x, y), i;
  for (i = 0; i < T.loch.length; i++) { d = Math.min(d, kantenAbst(T.loch[i], x, y)); if (drin && imPoly(T.loch[i], x, y)) drin = false; }
  return drin ? -d : d;
}
function ueberlappt(A, B, luft) {
  if (Math.hypot(A.x - B.x, A.y - B.y) > A.rad + B.rad + luft) return false;
  var i; for (i = 0; i < A.poly.length; i++) if (abstand(B, A.poly[i][0], A.poly[i][1]) < luft) return true;
  for (i = 0; i < B.poly.length; i++) if (abstand(A, B.poly[i][0], B.poly[i][1]) < luft) return true;
  return abstand(A, B.x, B.y) < 0 && abstand(B, A.x, A.y) < 0;
}
function platteLegen(form, x, y, dreh, spiegel) {
  var c = Math.cos(dreh), s = Math.sin(dreh), rad = 0;
  function tr(p) { return p.map(function (q) { var px = spiegel ? -q[0] : q[0], a = px * c - q[1] * s, b = px * s + q[1] * c; return [a + x, b + y]; }); }
  var poly = verdichte(tr(form.a), 0.34), loch = (form.l || []).map(tr);
  poly.forEach(function (q) { rad = Math.max(rad, Math.hypot(q[0] - x, q[1] - y)); });
  if (flaeche(poly) < 0) poly.reverse();
  return { x: x, y: y, dreh: dreh, poly: poly, loch: loch, rad: rad, s: [], lage: 0 };
}
/* mögliche Schraubenplätze einer Platte – weit auseinander, mit Abstand zum Rand */
function plaetze2(T, k, R, meide) {
  var kand = [], sch = 0.2, x, y, i;
  for (x = T.x - T.rad; x <= T.x + T.rad; x += sch) for (y = T.y - T.rad; y <= T.y + T.rad; y += sch) { var d = abstand(T, x, y); if (d < -(R2 + 0.12) && !(meide && meide(x, y))) kand.push([x, y, Math.hypot(x - T.x, y - T.y), -d]); }
  /* schmale Teile: noch einmal mit feinem Raster suchen */
  if (!kand.length) for (x = T.x - T.rad; x <= T.x + T.rad; x += 0.07) for (y = T.y - T.rad; y <= T.y + T.rad; y += 0.07) { var d2 = abstand(T, x, y); if (d2 < -(R2 + 0.05) && !(meide && meide(x, y))) kand.push([x, y, Math.hypot(x - T.x, y - T.y), -d2]); }
  if (!kand.length) return [];
  var w = [], best;
  if (k === 1) { kand.sort(function (a, b) { return b[3] - a[3]; }); return [[kand[0][0], kand[0][1]]]; }
  /* erste: ganz außen, danach immer die am weitesten entfernte */
  best = kand[0]; kand.forEach(function (c) { if (c[2] > best[2] + 0.02) best = c; }); w.push(best);
  while (w.length < k) {
    var bd = -1, b = null;
    for (i = 0; i < kand.length; i++) { var m = 1e9; for (var j = 0; j < w.length; j++) m = Math.min(m, Math.hypot(kand[i][0] - w[j][0], kand[i][1] - w[j][1])); m += Math.min(kand[i][3], 0.7) * 0.25; if (m > bd) { bd = m; b = kand[i]; } }
    if (bd < R2 * 2 + 0.24) break; w.push(b);
  }
  return w.map(function (c) { return [c[0], c[1]]; });
}
var FELD = { w: 8.8, h: 9.8 };
function geometrie2(R, o) {
  var T = [], ziel = o.N, gesamt = 0, fehl = 0, namen = o.formen, W = FELD.w * (o.weit || 1), H = FELD.h * (o.weit || 1);
  var muster = o.muster || aus(['spiegel', 'spiegel', 'dreh', 'streu'], R);
  var maxL = o.lagen;
  while (gesamt < ziel && fehl < 70) {
    var best = null, bw = -1e9;
    for (var v = 0, gut = 0; v < 70 && gut < 9; v++) {
      var art = aus(namen, R), g = clamp(o.gross + (R() - 0.5) * 0.7, 0, 1), f = FORMEN[art](g, R), neu = [], x, y, d;
      var rest = ziel - gesamt, mitte = muster !== 'streu' && (f.sym || muster === 'dreh') && R() < 0.4;
      if (muster === 'streu' || mitte || rest < 4) {
        x = mitte || (muster !== 'streu' && f.sym) ? 0 : (R() - 0.5) * W; y = (R() - 0.5) * H * (muster === 'dreh' && mitte ? 0.15 : 1);
        d = muster === 'streu' ? Math.floor(R() * 12) * Math.PI / 6 : (R() < 0.6 ? 0 : art === 'balken' || art === 'platte' || art === 'kreuz' || art === 'quadrat' ? Math.PI / 2 : Math.PI);
        if (muster !== 'streu' && art === 'quadrat' && R() < 0.5) d = Math.PI / 4;
        neu.push(platteLegen(f, x, y, d));
      } else {
        x = (0.1 + R() * 0.42) * W; y = (R() - 0.5) * H; d = Math.floor(R() * 12) * Math.PI / 6;
        neu.push(platteLegen(f, x, y, d));
        neu.push(muster === 'spiegel' ? platteLegen(f, -x, y, -d, true) : platteLegen(f, -x, -y, d + Math.PI));
      }
      var geht = true, wert = 0, lage = 0, i, j, q;
      for (q = 0; q < neu.length && geht; q++) {
        var P = neu[q];
        for (i = 0; i < P.poly.length; i++) if (Math.abs(P.poly[i][0]) > W / 2 || Math.abs(P.poly[i][1]) > H / 2) { geht = false; break; }
        if (!geht) break;
        lage = 0;
        /* jede Schraube darunter soll klar verdeckt oder klar frei sein – keine halben Sachen */
        for (i = 0; i < T.length && geht; i++) for (j = 0; j < T[i].s.length; j++) { var a = abstand(P, T[i].s[j][0], T[i].s[j][1]); if (a > -0.1 && a < R2 + 0.04) { geht = false; break; } if (a <= -0.1) wert += T[i].s[j][2] ? 0.15 : 1; }
        for (i = 0; i < T.length && geht; i++) if (T[i].lage >= lage && ueberlappt(P, T[i], 0.1)) lage = T[i].lage + 1;
        if (lage >= maxL) geht = false;
        P.lage = lage; wert -= lage * 0.35;
      }
      if (geht && neu.length === 2 && ueberlappt(neu[0], neu[1], 0.1)) geht = false;
      if (!geht) continue; gut++;
      /* Grundlage breit verteilen, danach gern schon Vorhandenes zudecken */
      wert = wert * o.tiefe - Math.hypot(neu[0].x * 0.8, neu[0].y * 0.7) * 0.12 + R() * 1.1 + (neu.length - 1) * 0.5;
      if (T.length < 3) wert = R() + (neu.length - 1) * 0.4;
      if (wert > bw) { bw = wert; best = { neu: neu, min: f.min, g: g }; }
    }
    if (!best) { fehl += 8; W *= 1.03; H *= 1.03; continue; }
    var gutGelegt = false, anz = null;
    best.neu.forEach(function (P) {
      var fl = Math.abs(flaeche(P.poly)), k = anz != null ? anz : clamp(Math.round(fl / 2.6 + (R() - 0.35) * 1.4), best.min, o.maxS || 4);
      var pl = plaetze2(P, k, R); if (!pl.length) return; if (anz == null) anz = pl.length;
      P.s = pl; gutGelegt = true;
      T.forEach(function (Q) { if (Q.lage < P.lage) Q.s.forEach(function (s) { if (abstand(P, s[0], s[1]) < 0) s[2] = 1; }); });
      T.push(P); gesamt += pl.length;
    });
    if (!gutGelegt) fehl++;
  }
  /* auf ein Vielfaches von 3 bringen */
  var zuviel = gesamt % 3, sch = 0;
  while (zuviel > 0 && sch++ < 200) { var t = T[T.length - 1 - Math.floor(R() * Math.min(T.length, 8))]; if (t.s.length > (sch > 100 ? 1 : 2)) { t.s.pop(); zuviel--; } }
  var schr = [], teile = [], deckt = [];
  T.forEach(function (P, ti) { teile.push({ poly: P.poly, loch: P.loch, x: P.x, y: P.y, lage: P.lage, auf: -1, gr: Math.abs(flaeche(P.poly)) }); deckt.push([]); P.s.forEach(function (s) { schr.push({ t: ti, x: s[0], y: s[1] }); }); });
  schr.forEach(function (s, si) { T.forEach(function (P, ti) { if (P.lage > T[s.t].lage && abstand(P, s.x, s.y) < R2 * 0.8) deckt[ti].push(si); }); });
  return { teile: teile, schr: schr, deckt: deckt, muster: muster };
}

/* ═════════════════ 3D: Teile, Strahlen, Schraubenplätze ═════════════════ */
function mMal(m, v) { return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; }
function mT(m, v) { return [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]]; }
function mm(a, b) { var o = []; for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) o.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]); return o; }
var EINS = [1, 0, 0, 0, 1, 0, 0, 0, 1];
function drehM(x, y, z) {
  var cx = Math.cos(x || 0), sx = Math.sin(x || 0), cy = Math.cos(y || 0), sy = Math.sin(y || 0), cz = Math.cos(z || 0), sz = Math.sin(z || 0);
  return mm(mm([cz, -sz, 0, sz, cz, 0, 0, 0, 1], [cy, 0, sy, 0, 1, 0, -sy, 0, cy]), [1, 0, 0, 0, cx, -sx, 0, sx, cx]);
}
var ACHSE = { y: EINS, z: [1, 0, 0, 0, 0, -1, 0, 1, 0], x: [0, 1, 0, -1, 0, 0, 0, 0, 1] };
/* Trifft ein Strahl (Start o, Richtung d) das Teil irgendwo vor sich? */
function trifft(T, o, d) {
  var lo = mT(T.m, [o[0] - T.p[0], o[1] - T.p[1], o[2] - T.p[2]]), ld = mT(T.m, d), t0 = -1e9, t1 = 1e9, i, a, b, c, g = T.g;
  if (T.f === 'box') {
    for (i = 0; i < 3; i++) { var h = g[i] / 2; if (Math.abs(ld[i]) < 1e-6) { if (Math.abs(lo[i]) > h) return false; continue; } a = (-h - lo[i]) / ld[i]; b = (h - lo[i]) / ld[i]; if (a > b) { c = a; a = b; b = c; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
    return t1 > t0 && t1 > 0.04;
  }
  if (T.f === 'keil') {
    var w = g[0] / 2, hh = g[1] / 2, l = Math.hypot(2 * hh, w), E = [[0, -1, 0, hh], [0, 0, 1, g[2] / 2], [0, 0, -1, g[2] / 2], [2 * hh / l, w / l, 0, (w * 2 * hh - hh * w) / l], [-2 * hh / l, w / l, 0, (w * 2 * hh - hh * w) / l]];
    for (i = 0; i < 5; i++) { var e = E[i], nd = e[0] * ld[0] + e[1] * ld[1] + e[2] * ld[2], ab = e[3] - (e[0] * lo[0] + e[1] * lo[1] + e[2] * lo[2]); if (Math.abs(nd) < 1e-6) { if (ab < 0) return false; continue; } a = ab / nd; if (nd > 0) t1 = Math.min(t1, a); else t0 = Math.max(t0, a); }
    return t1 > t0 && t1 > 0.04;
  }
  if (T.f === 'kug') {
    var ox = lo[0] / g[0], oy = lo[1] / g[1], oz = lo[2] / g[2], dx = ld[0] / g[0], dy = ld[1] / g[1], dz = ld[2] / g[2];
    a = dx * dx + dy * dy + dz * dz; b = 2 * (ox * dx + oy * dy + oz * dz); c = ox * ox + oy * oy + oz * oz - 1; var q = b * b - 4 * a * c; if (q <= 0) return false;
    return (-b + Math.sqrt(q)) / (2 * a) > 0.04;
  }
  /* Zylinder (auch Kegelstumpf: g[2] = oberer Radius, hier großzügig mit dem größeren gerechnet): Achse = y */
  var r = Math.max(g[0], g[2] == null ? 0 : g[2]); h = g[1] / 2;
  a = ld[0] * ld[0] + ld[2] * ld[2]; b = 2 * (lo[0] * ld[0] + lo[2] * ld[2]); c = lo[0] * lo[0] + lo[2] * lo[2] - r * r;
  if (a < 1e-9) { if (c > 0) return false; } else { q = b * b - 4 * a * c; if (q <= 0) return false; q = Math.sqrt(q); t0 = (-b - q) / (2 * a); t1 = (-b + q) / (2 * a); }
  if (Math.abs(ld[1]) < 1e-6) { if (Math.abs(lo[1]) > h) return false; } else { var s0 = (-h - lo[1]) / ld[1], s1 = (h - lo[1]) / ld[1]; if (s0 > s1) { c = s0; s0 = s1; s1 = c; } t0 = Math.max(t0, s0); t1 = Math.min(t1, s1); }
  return t1 > t0 && t1 > 0.04;
}
function senkrecht(n) { var a = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u = [a[1] * n[2] - a[2] * n[1], a[2] * n[0] - a[0] * n[2], a[0] * n[1] - a[1] * n[0]], l = Math.hypot(u[0], u[1], u[2]); u = [u[0] / l, u[1] / l, u[2] / l]; return [u, [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]]; }
function verdeckt(T, p, n) {
  var uv = senkrecht(n), r = R3 * 0.85, o = [p[0] + n[0] * 0.03, p[1] + n[1] * 0.03, p[2] + n[2] * 0.03], i;
  if (trifft(T, o, n)) return true;
  for (i = 0; i < 4; i++) { var w = i * Math.PI / 2 + 0.4, c = Math.cos(w) * r, s = Math.sin(w) * r; if (trifft(T, [o[0] + uv[0][0] * c + uv[1][0] * s, o[1] + uv[0][1] * c + uv[1][1] * s, o[2] + uv[0][2] * c + uv[1][2] * s], n)) return true; }
  return false;
}
function reihe(len) { var h = len / 2 - R3 - 0.09; if (len < R3 * 2) return null; if (h < 0.36) return h > 0.12 ? [0, -h, h] : [0]; var n = Math.max(2, Math.floor(2 * h / 0.95) + 1), o = []; for (var i = 0; i < n; i++) o.push(-h + 2 * h * i / (n - 1)); return o; }
/* alle denkbaren Schraubenplätze eines Teils: [Punkt, Richtung] */
function plaetze3(T) {
  var out = [], g = T.g, i, j, a, b;
  function dazu(p, n) {
    var N = mMal(T.m, n); if (N[1] < -0.3) return;                     /* Schrauben von unten sieht man nicht */
    if (T.nur && !T.nur.some(function (q) { return N[0] * q[0] + N[1] * q[1] + N[2] * q[2] > 0.75; })) return;
    var P = mMal(T.m, p); out.push({ p: [P[0] + T.p[0], P[1] + T.p[1], P[2] + T.p[2]], n: N, ecke: 0 });
  }
  if (T.f === 'box') {
    [[0, 1, 2], [1, 0, 2], [2, 0, 1]].forEach(function (ax) {
      a = reihe(g[ax[1]]); b = reihe(g[ax[2]]); if (!a || !b) return;
      [1, -1].forEach(function (v) { for (i = 0; i < a.length; i++) for (j = 0; j < b.length; j++) { var p = [0, 0, 0], n = [0, 0, 0]; p[ax[0]] = v * g[ax[0]] / 2; n[ax[0]] = v; p[ax[1]] = a[i]; p[ax[2]] = b[j]; dazu(p, n); } });
    });
  } else if (T.f === 'cyl') {
    [1, -1].forEach(function (v) {
      var r = v > 0 && g[2] != null ? g[2] : g[0]; if (r < R3 + 0.03) return;
      dazu([0, v * g[1] / 2, 0], [0, v, 0]);
      var q = r - R3 - 0.09; if (q > 0.62) { var k = q > 1.1 ? 6 : 4; for (i = 0; i < k; i++) { a = (i + 0.5) / k * TAU; dazu([Math.cos(a) * q, v * g[1] / 2, Math.sin(a) * q], [0, v, 0]); } }
    });
    if (g[0] > 0.55 && g[1] >= R3 * 2 + 0.08) { b = reihe(g[1]); for (j = 0; j < b.length; j++) for (i = 0; i < 8; i++) { a = i / 8 * TAU; var rr = g[2] == null ? g[0] : g[0] + (g[2] - g[0]) * (b[j] / g[1] + 0.5), ny = g[2] == null ? 0 : (g[0] - g[2]) / g[1], l = Math.hypot(1, ny); if (rr > 0.37) dazu([Math.cos(a) * rr, b[j], Math.sin(a) * rr], [Math.cos(a) / l, ny / l, Math.sin(a) / l]); } }
  } else if (T.f === 'kug') {
    [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0.7, 0.35, 0.62], [-0.7, 0.35, 0.62], [0.7, 0.35, -0.62], [-0.7, 0.35, -0.62], [0, 0.75, 0.66], [0, 0.75, -0.66], [0.75, 0.66, 0], [-0.75, 0.66, 0]].forEach(function (d) {
      if (Math.min(g[0], g[1], g[2]) < 0.42) return;
      var l = Math.hypot(d[0] / g[0], d[1] / g[1], d[2] / g[2]), p = [d[0] / l, d[1] / l, d[2] / l], n = [p[0] / g[0] / g[0], p[1] / g[1] / g[1], p[2] / g[2] / g[2]], m = Math.hypot(n[0], n[1], n[2]); dazu(p, [n[0] / m, n[1] / m, n[2] / m]);
    });
  } else if (T.f === 'keil') {
    var L = Math.hypot(g[1], g[0] / 2); a = reihe(L); b = reihe(g[2]);
    if (a && b) [1, -1].forEach(function (v) { for (i = 0; i < a.length; i++) for (j = 0; j < b.length; j++) { var t = a[i] / L + 0.5; dazu([v * g[0] / 2 * (1 - t), -g[1] / 2 + g[1] * t, b[j]], [v * g[1] / L, g[0] / 2 / L, 0]); } });
    if (g[1] > 1.1 && g[0] > 1.6) [1, -1].forEach(function (v) { dazu([0, -g[1] * 0.18, v * g[2] / 2], [0, 0, v]); });
  }
  return out;
}
function nahAnBox(D, p, r) { var l = mT(D.m, [p[0] - D.p[0], p[1] - D.p[1], p[2] - D.p[2]]), h = D.f === 'box' || D.f === 'keil' ? [D.g[0] / 2, D.g[1] / 2, D.g[2] / 2] : D.f === 'kug' ? D.g : [D.g[0], D.g[1] / 2, D.g[0]], s = 0; for (var i = 0; i < 3; i++) { var d = Math.max(0, Math.abs(l[i]) - h[i]); s += d * d; } return s < r * r; }

/* Baukasten für die Geräte (Baupläne stehen in schraube-bau.js) */
function Bau(R) { this.R = R; this.t = []; }
Bau.prototype.teil = function (f, g, x, y, z, farbe, o) {
  o = o || {}; var m = o.m || EINS; if (o.achse) m = ACHSE[o.achse]; if (o.dreh) m = mm(drehM(o.dreh[0], o.dreh[1], o.dreh[2]), m);
  this.t.push({ f: f, g: g, p: [x, y, z], m: m, farbe: farbe, auf: o.auf == null ? -1 : o.auf, s: o.s, nur: o.nur, rund: o.rund, stoff: o.stoff, deko: [], platte: o.platte || 0 });
  return this.t.length - 1;
};
Bau.prototype.box = function (w, h, d, x, y, z, farbe, o) { return this.teil('box', [w, h, d], x, y, z, farbe, o); };
Bau.prototype.cyl = function (r, h, achse, x, y, z, farbe, o) { o = o || {}; o.achse = achse; return this.teil('cyl', o.oben != null ? [r, h, o.oben] : [r, h], x, y, z, farbe, o); };
Bau.prototype.kug = function (rx, ry, rz, x, y, z, farbe, o) { return this.teil('kug', [rx, ry, rz], x, y, z, farbe, o); };
Bau.prototype.keil = function (w, h, d, x, y, z, farbe, o) { return this.teil('keil', [w, h, d], x, y, z, farbe, o); };
/* Zierde: gehört fest zu einem Teil, hat keine Schrauben */
Bau.prototype.zier = function (an, f, g, x, y, z, farbe, o) { o = o || {}; var m = o.achse ? ACHSE[o.achse] : EINS; if (o.dreh) m = mm(drehM(o.dreh[0], o.dreh[1], o.dreh[2]), m); this.t[an].deko.push({ f: f, g: g, p: [x, y, z], m: m, farbe: farbe, stoff: o.stoff, rund: o.rund }); };

/* zusätzliche Abdeckplatten auf großen Flächen – macht Geräte dicker und kniffliger */
function abdecken(B, R, anzahl, farben) {
  var gelegt = 0, v = 0;
  while (gelegt < anzahl && v++ < anzahl * 30) {
    var ti = Math.floor(R() * B.t.length), P = B.t[ti]; if (P.f !== 'box' || (P.platte || 0) >= 3) continue;
    var ax = Math.floor(R() * 3), vz = R() < 0.5 ? 1 : -1, o = [0, 1, 2].filter(function (q) { return q !== ax; }), a = P.g[o[0]], b = P.g[o[1]];
    if (a < 1.25 || b < 1.0) continue;
    var ga = Math.max(1.0, a * (P.platte ? 0.62 : 0.72) + R() * a * 0.24), gb = Math.max(0.86, b * (P.platte ? 0.66 : 0.76) + R() * b * 0.2); ga = Math.min(ga, a); gb = Math.min(gb, b);
    var g = [0, 0, 0], p = [0, 0, 0], n = [0, 0, 0]; g[ax] = 0.16; g[o[0]] = ga; g[o[1]] = gb; n[ax] = vz;
    p[ax] = vz * (P.g[ax] / 2 + 0.11 + 0.08); p[o[0]] = (R() - 0.5) * (a - ga); p[o[1]] = (R() - 0.5) * (b - gb);
    var N = mMal(P.m, n); if (N[1] < -0.3) continue;
    var W = mMal(P.m, p); W = [W[0] + P.p[0], W[1] + P.p[1], W[2] + P.p[2]];
    var neu = { f: 'box', g: g, p: W, m: P.m, farbe: aus(farben, R), auf: ti, deko: [], platte: (P.platte || 0) + 1, nur: [N], rund: 0.1 };
    /* Platz da? Stichpunkte der Platte dürfen in keinem anderen Teil (und keiner Zierde) stecken */
    var ok = true, i, j, k, q;
    for (i = -1; i <= 1 && ok; i++) for (j = -1; j <= 1 && ok; j++) { var l = [0, 0, 0]; l[ax] = 0; l[o[0]] = i * ga * 0.46; l[o[1]] = j * gb * 0.46; var w = mMal(P.m, l); w = [w[0] + W[0], w[1] + W[1], w[2] + W[2]]; for (q = 0; q < B.t.length && ok; q++) { if (nahAnBox(B.t[q], w, q === ti ? 0.02 : 0.2)) ok = false; for (k = 0; k < B.t[q].deko.length && ok; k++) if (nahAnBox(B.t[q].deko[k], w, 0.1)) ok = false; } }
    if (!ok) continue;
    B.t.push(neu); gelegt++;
  }
  return gelegt;
}
function geometrie3(R, o) {
  var plan = SW.PLAENE[o.geraet], best = null;
  for (var vers = 0; vers < 5; vers++) {
    var B = new Bau(R); plan.bau(B, R);
    if (o.platten) abdecken(B, R, o.platten, plan.farben || ['akzent', 'zweit']);
    /* Kleinteile ohne Platz für eine Schraube werden fest an das Teil darunter gebaut (fallen mit ihm ab) */
    for (var kl = B.t.length - 1; kl > 0; kl--) {
      var kt = B.t[kl]; if (kt.auf < 0 || plaetze3(kt).some(function (c) { return !kt.deko.some(function (d) { return nahAnBox(d, c.p, R3 + 0.03); }) && !trifft(B.t[kt.auf], c.p, c.n); })) continue;
      var pa = B.t[kt.auf]; pa.deko.push({ f: kt.f, g: kt.g, p: kt.p, m: kt.m, farbe: kt.farbe, stoff: kt.stoff, rund: kt.rund }); pa.deko = pa.deko.concat(kt.deko);
      B.t.forEach(function (x) { if (x.auf === kl) x.auf = kt.auf; if (x.auf > kl) x.auf--; }); B.t.splice(kl, 1);
    }
    var T = B.t, n = T.length, kinder = T.map(function () { return 0; }), i, j;
    T.forEach(function (t) { if (t.auf >= 0) kinder[t.auf]++; });
    var kand = T.map(function (t, ti) {
      return plaetze3(t).filter(function (c) {
        if (t.deko.some(function (d) { return nahAnBox(d, c.p, R3 + 0.03); })) return false;
        c.v = []; for (var q = 0; q < n; q++) if (q !== ti && verdeckt(T[q], c.p, c.n)) c.v.push(q); return true;
      });
    });
    /* von außen nach innen schälen: jedes Teil bekommt nur Schrauben, die schon abgenommene Teile verdecken dürfen */
    var weg = {}, rest = T.map(function (_, q) { return q; }), schr = [], notfall = 0, notT = [], zahl = kinder.slice();
    var schnitt = o.N / n, wunsch = T.map(function (t) { var gr = t.f === 'box' ? t.g[0] * t.g[1] + t.g[1] * t.g[2] + t.g[0] * t.g[2] : t.f === 'cyl' ? t.g[0] * t.g[0] * 3 + t.g[0] * t.g[1] * 3 : 4; return clamp(Math.round((t.s || clamp(gr / 2.6, 1, 4)) * clamp(schnitt / 2.3, 0.7, 1.6) + (R() - 0.5)), 1, 5); });
    while (rest.length) {
      var moeglich = rest.filter(function (q) { return zahl[q] === 0 && kand[q].some(function (c) { return c.v.every(function (w) { return weg[w]; }); }); });
      var q;
      if (moeglich.length) q = aus(moeglich, R); else { q = rest.filter(function (x) { return zahl[x] === 0; })[0]; if (q == null) q = rest[0]; notfall++; notT.push(q); }
      var frei = kand[q].filter(function (c) { return c.v.every(function (w) { return weg[w]; }); });
      if (!frei.length) frei = kand[q].slice().sort(function (a, b) { return a.v.length - b.v.length; }).slice(0, 1).map(function (c) { return { p: c.p, n: c.n, v: c.v.filter(function (w) { return weg[w]; }) }; });
      var wahl = [], k = wunsch[q], zu = frei.filter(function (c) { return c.v.length; }), offen = frei.filter(function (c) { return !c.v.length; });
      mische(zu, R); mische(offen, R);
      var nimm = function (liste, bis) { for (var z = 0; z < liste.length && wahl.length < bis; z++) { var c = liste[z]; if (wahl.every(function (w) { return Math.hypot(w.p[0] - c.p[0], w.p[1] - c.p[1], w.p[2] - c.p[2]) > R3 * 2 + 0.14; })) wahl.push(c); } };
      nimm(zu, Math.ceil(k * 0.6)); nimm(offen, k); nimm(zu, k);
      wahl.forEach(function (c) { schr.push({ t: q, p: c.p, n: c.n, v: c.v }); });
      weg[q] = 1; rest.splice(rest.indexOf(q), 1); if (T[q].auf >= 0) zahl[T[q].auf]--;
    }
    if (!best || notfall < best.notfall) best = { T: T, schr: schr, notfall: notfall, notT: notT };
    if (!best.notfall) break;
  }
  /* auf ein Vielfaches von 3 bringen: überzählige Schrauben weg (nie die letzte eines Teils) */
  var S = best.schr, z = S.length % 3, sch = 0, proTeil = {};
  S.forEach(function (s) { proTeil[s.t] = (proTeil[s.t] || 0) + 1; });
  while (z > 0 && sch++ < 4000) { var si = Math.floor(R() * S.length); if (proTeil[S[si].t] > 1) { proTeil[S[si].t]--; S.splice(si, 1); z--; } }
  var deckt = best.T.map(function () { return []; });
  S.forEach(function (s, si) { s.v.forEach(function (w) { deckt[w].push(si); }); delete s.v; });
  return { teile: best.T, schr: S, deckt: deckt, notfall: best.notfall, notT: best.notT, geraet: o.geraet };
}

/* ═════════════════ Regeln ═════════════════
   Z = Spielzustand. Kisten: {c Farbe, n drin, g Größe}. Ablage: Schrauben-Nummer oder -1. */
function neu(L, ohneKisten) {
  var Z = { weg: [], rest: [], kind: [], dk: [], tw: [], eis: [], uebrig: L.schr.length, zug: 0, kisten: [], qi: 0, abl: [], beutel: [], schluessel: {}, haengt: {}, kalt: 0, sperre: 0, ende: 0, voll: 0, farb: {}, droht: null, zuK: -1, zuN: 0, netz: -1, netzN: 0, schild: -1, schildN: 0, glut: {}, tinte: {}, tausch: null }, i;
  for (i = 0; i < L.schr.length; i++) { Z.weg.push(0); Z.dk.push(0); Z.eis.push(L.schr[i].eis || 0); }
  for (i = 0; i < L.teile.length; i++) { Z.rest.push(0); Z.kind.push(0); Z.tw.push(0); }
  L.schr.forEach(function (s, si) { Z.rest[s.t]++; if (s.ueber != null) Z.dk[si]++; });
  L.teile.forEach(function (t) { if (t.auf >= 0) Z.kind[t.auf]++; });
  L.deckt.forEach(function (d) { d.forEach(function (s) { Z.dk[s]++; }); });
  if (!ohneKisten) { if (L.sperre) Z.sperre = L.sperre; for (i = 0; i < L.offen; i++) Z.kisten.push(Z.qi < L.kisten.length && !(L.sperre && i === L.offen - 1) ? { c: L.kisten[Z.qi++], n: 0 } : null); for (i = 0; i < L.platz; i++) Z.abl.push(-1); }
  return Z;
}
/* schnelle Kopie eines frischen Anfangs (für die vielen Probespiele beim Bauen) */
function frisch(Z) {
  var q = []; for (var i = 0; i < Z.kisten.length; i++) q.push(Z.kisten[i] ? { c: Z.kisten[i].c, n: 0 } : null);
  return { weg: Z.weg.slice(), rest: Z.rest.slice(), kind: Z.kind.slice(), dk: Z.dk.slice(), tw: Z.tw.slice(), eis: Z.eis.slice(), uebrig: Z.uebrig, zug: 0, kisten: q, qi: Z.qi, abl: Z.abl.slice(), beutel: [], schluessel: {}, haengt: {}, kalt: 0, sperre: Z.sperre, ende: 0, voll: 0, farb: {}, droht: null, zuK: -1, zuN: 0, netz: -1, netzN: 0, schild: -1, schildN: 0, glut: {}, tinte: {}, tausch: null };
}
function kopie(Z) {
  return { weg: Z.weg.slice(), rest: Z.rest.slice(), kind: Z.kind.slice(), dk: Z.dk.slice(), tw: Z.tw.slice(), eis: Z.eis.slice(), uebrig: Z.uebrig, zug: Z.zug, qi: Z.qi, ende: Z.ende, voll: Z.voll, abl: Z.abl.slice(), beutel: Z.beutel.slice(), schluessel: Object.assign({}, Z.schluessel), haengt: Object.assign({}, Z.haengt), kalt: Z.kalt, sperre: Z.sperre, farb: Object.assign({}, Z.farb), droht: Z.droht, zuK: Z.zuK, zuN: Z.zuN, netz: Z.netz, netzN: Z.netzN, schild: Z.schild, schildN: Z.schildN, glut: Object.assign({}, Z.glut), tinte: Object.assign({}, Z.tinte), tausch: Z.tausch ? Object.assign({}, Z.tausch) : null, kisten: Z.kisten.map(function (k) { return k ? { c: k.c, n: k.n } : null; }) };
}
/* Farbe, die eine Schraube gerade zeigt: Tausch-Schrauben wechseln bei jedem Zug, bis eine der beiden raus ist */
function fb(L, Z, i) { var s = L.schr[i]; if (s.wechsel == null) return s.c; if (Z.farb[i] != null) return Z.farb[i]; return Z.zug % 2 ? L.schr[s.wechsel].c : s.c; }
function rostig(L, Z, i) { var s = L.schr[i]; return !!s.rost && !Z.weg[i] && Z.rest[s.t] >= s.rost; }
function frei1(L, Z, i) {
  var s = L.schr[i]; if (Z.weg[i] || Z.dk[i] > 0 || Z.eis[i] > 0 || s.t === Z.schild) return false;
  var sl = L.teile[s.t].schloss; if (sl != null && !Z.schluessel[sl]) return false;
  if (s.klappe != null && (Z.zug + s.klappe) % 2 !== 0) return false;
  if (s.vorher != null && !Z.weg[s.vorher]) return false; if (s.rost && Z.rest[s.t] >= s.rost) return false;
  return true;
}
function frei(L, Z, i) { var s = L.schr[i]; return frei1(L, Z, i) && (s.paar == null || Z.weg[s.paar] || frei1(L, Z, s.paar)); }
/* warum geht eine Schraube nicht? (für die Hinweise im Spiel) */
function warum(L, Z, i) {
  var s = L.schr[i];
  if (s.ueber != null && !Z.weg[s.ueber]) return 'turm'; if (Z.dk[i] > 0) return 'zu'; if (Z.eis[i] > 0) return 'eis'; if (s.t === Z.schild) return 'schild';
  var sl = L.teile[s.t].schloss; if (sl != null && !Z.schluessel[sl]) return 'schloss';
  if (s.klappe != null && (Z.zug + s.klappe) % 2 !== 0) return 'klappe';
  if (s.vorher != null && !Z.weg[s.vorher]) return 'zahl'; if (rostig(L, Z, i)) return 'rost';
  if (s.paar != null && !Z.weg[s.paar] && !frei1(L, Z, s.paar)) return 'paar';
  if ((s.heiss && !Z.kalt || Z.glut[i]) && kisteFuer(Z, fb(L, Z, i)) < 0) return 'heiss';
  return '';
}
function deckWeg(Z, s, ev) { Z.dk[s]--; if (ev && Z.dk[s] === 0 && !Z.weg[s]) ev.push({ e: 'frei', i: s }); }
function teilLos(L, Z, t, ev) {
  if (Z.tw[t] || Z.rest[t] > 0 || Z.kind[t] > 0) return;
  var se = L.teile[t].seil; if (se != null && !Z.tw[se] && (Z.rest[se] > 0 || Z.kind[se] > 0)) return;      /* Seil: fallen nur zusammen */
  Z.tw[t] = 1; if (ev) ev.push({ e: 'teil', t: t });
  (Z.haengt[t] != null ? L.teile[t].pendel[Z.haengt[t]].deckt : L.deckt[t]).forEach(function (s) { deckWeg(Z, s, ev); });
  var a = L.teile[t].auf; if (a >= 0) { Z.kind[a]--; teilLos(L, Z, a, ev); }
  if (se != null) teilLos(L, Z, se, ev);
}
function raus(L, Z, i, ev) {
  var s = L.schr[i], fa, fp; if (s.wechsel != null && Z.farb[i] == null) { fa = fb(L, Z, i); fp = fb(L, Z, s.wechsel); Z.farb[i] = fa; Z.farb[s.wechsel] = fp; }
  Z.weg[i] = 1; Z.uebrig--; Z.rest[s.t]--; if (ev && L.rost) for (fa = 0; fa < L.schr.length; fa++) if (L.schr[fa].t === s.t && L.schr[fa].rost === Z.rest[s.t] + 1 && !Z.weg[fa]) ev.push({ e: 'rostweg', i: fa });
  if (s.schluessel != null) { Z.schluessel[s.schluessel] = 1; if (ev) ev.push({ e: 'schloss', nr: s.schluessel }); }
  if (s.drunter != null) deckWeg(Z, s.drunter, ev);
  /* Pendel-Platte: hängt sie nur noch an einer Schraube, schwingt sie herunter und deckt andere Schrauben zu */
  var P = L.teile[s.t].pendel;
  if (P && Z.rest[s.t] === 1 && Z.haengt[s.t] == null) {
    var r = -1; for (var q = 0; q < L.schr.length; q++) if (L.schr[q].t === s.t && !Z.weg[q]) r = q;
    if (P[r]) { Z.haengt[s.t] = r; if (ev) ev.push({ e: 'pendel', t: s.t, i: r }); L.deckt[s.t].forEach(function (x) { deckWeg(Z, x, ev); }); P[r].deckt.forEach(function (x) { Z.dk[x]++; }); }
  }
  teilLos(L, Z, s.t, ev);
}
/* ── Gegenwehr der Endgegner ──
   Einen Zug vorher markiert er sein Ziel (Ereignis „droht“), dann schlägt er zu („angriff“). Wer das Ziel vorher wegräumt, ist ausgewichen („daneben“).
   Alles hört nach 3 Zügen von selbst auf, und wer feststeckt, wird sofort losgelassen – ein Level kann daran nie unlösbar werden. */
var WEHR = { mammut: 'frost', bohrbulle: 'schild', uhu: 'schild', eisenfaust: 'zu', krabbe: 'zu', spinne: 'netz', saegehai: 'netz', drache: 'glut', golem: 'glut', krake: 'tinte', dreiauge: 'tinte', springteufel: 'tausch' };
function naechste(L, Z, q) { return Z.tausch && Z.tausch[q] != null ? Z.tausch[q] : L.kisten[q]; }
function wehrZiel(L, Z, a) {
  var o = [], i, b = -1, bw = 1e9; function los(l) { l.forEach(function (x) { var w = (x * 37 + Z.zug * 53) % 101; if (w < bw) { bw = w; b = x; } }); return b; }
  if (a === 'zu') { Z.kisten.forEach(function (q, k) { if (q && k !== Z.zuK) o.push(k); }); return o.length >= 2 ? los(o) : -1; }
  if (a === 'netz') { Z.abl.forEach(function (x, k) { if (x < 0 && k !== Z.netz) o.push(k); }); return o.length >= 3 ? o[0] : -1; }
  if (a === 'tausch') return Z.kisten.length && Z.qi + 1 < L.kisten.length && naechste(L, Z, Z.qi) !== naechste(L, Z, Z.qi + 1) ? 0 : -1;
  for (i = 0; i < L.schr.length; i++) if (L.schr[i].paar == null && frei1(L, Z, i) && !Z.glut[i] && !Z.tinte[i] && !(a === 'glut' && L.schr[i].heiss)) o.push(i);
  if (a === 'schild') { var t = {}, l = []; o.forEach(function (x) { t[L.schr[x].t] = (t[L.schr[x].t] || 0) + 1; }); for (i in t) if (o.length - t[i] >= 3) l.push(+i); return l.length ? los(l) : -1; }
  return o.length >= 4 ? los(o) : -1;
}
function wehrGilt(L, Z, d) { var z = d.z; if (d.a === 'zu') return !!Z.kisten[z] && Z.kisten[z].c === d.c && Z.kisten[z].n >= d.n; if (d.a === 'netz') return Z.abl[z] < 0; if (d.a === 'tausch') return d.q === Z.qi; if (d.a === 'schild') return !Z.tw[z] && Z.rest[z] > 0; return !Z.weg[z] && Z.dk[z] === 0; }
function wehr(L, Z, ev) {
  var a = L.boss.wehr, d = Z.droht;
  if (d && Z.zug >= d.ab) {
    Z.droht = null; if (!wehrGilt(L, Z, d)) { if (ev) ev.push({ e: 'daneben', a: a, z: d.z }); }
    else {
      if (a === 'zu') { Z.zuK = d.z; Z.zuN = 3; } else if (a === 'netz') { Z.netz = d.z; Z.netzN = 4; } else if (a === 'schild') { Z.schild = d.z; Z.schildN = 3; } else if (a === 'glut') Z.glut[d.z] = 4; else if (a === 'tinte') { Z.tinte[d.z] = 4; var m = 0; L.schr.forEach(function (s, i) { if (m < 2 && i !== d.z && Z.dk[i] === 0 && !Z.weg[i] && !Z.tinte[i] && (i * 7 + Z.zug) % 3 === 0) { Z.tinte[i] = 4; m++; } }); }
      else if (a === 'tausch') { var q = Z.qi, x = naechste(L, Z, q), y = naechste(L, Z, q + 1); Z.tausch = Z.tausch || {}; Z.tausch[q] = y; Z.tausch[q + 1] = x; } else Z.eis[d.z] = 3;
      if (ev) ev.push({ e: 'angriff', a: a, z: d.z, i: d.z });
    }
  } else if (!d && Z.zug % L.boss.takt === L.boss.takt - 1 && Z.uebrig > 6) { var z = wehrZiel(L, Z, a); if (z >= 0) { Z.droht = { a: a, z: z, q: Z.qi, ab: Z.zug + 1 }; if (a === 'zu') { Z.droht.c = Z.kisten[z].c; Z.droht.n = Z.kisten[z].n; } if (ev) ev.push({ e: 'droht', a: a, z: z }); } }
}
function kisteAuf(L, Z, ev) { var k = Z.zuK; Z.zuK = -1; Z.zuN = 0; if (k < 0) return; if (ev) ev.push({ e: 'los', a: 'zu', z: k }); fuelle(L, Z, k, ev); kistenLauf(L, Z, ev); }
function wehrTick(L, Z, ev) {
  var i; if (Z.zuN > 0 && --Z.zuN === 0) kisteAuf(L, Z, ev); if (Z.netzN > 0 && --Z.netzN === 0) { if (ev) ev.push({ e: 'los', a: 'netz', z: Z.netz }); Z.netz = -1; } if (Z.schildN > 0 && --Z.schildN === 0) { if (ev) ev.push({ e: 'los', a: 'schild', z: Z.schild }); Z.schild = -1; }
  for (i in Z.glut) if (--Z.glut[i] <= 0 || Z.weg[i]) delete Z.glut[i]; for (i in Z.tinte) if (--Z.tinte[i] <= 0 || Z.weg[i]) delete Z.tinte[i];
}
/* steckt man nur wegen der Gegenwehr fest, lässt der Endgegner los */
function loslassen(L, Z, ev) { var da = Z.zuN > 0 || Z.netzN > 0; for (var i in Z.glut) da = true; if (!da) return false; Z.glut = {}; Z.netz = -1; Z.netzN = 0; if (ev) ev.push({ e: 'los', a: 'alles' }); if (Z.zuN > 0) kisteAuf(L, Z, ev); return true; }
function tick(L, Z, vorDk, ev) { if (L.boss) wehrTick(L, Z, ev); for (var i = 0; i < Z.eis.length; i++) if (Z.eis[i] > 0 && Z.dk[i] === 0 && (!vorDk || vorDk[i] === 0)) { Z.eis[i]--; if (ev) ev.push({ e: 'eis', i: i, n: Z.eis[i] }); } }
function irgendFrei(L, Z) { for (var i = 0; i < L.schr.length; i++) if (frei(L, Z, i)) return true; return false; }
function nachZug(L, Z, vorDk, ev) {
  Z.zug++; tick(L, Z, vorDk, ev);
  if (L.boss && L.boss.takt) wehr(L, Z, ev);
  /* nie festhängen: ist gerade gar nichts offen, springen Klappen und Eis von selbst weiter */
  var n = 0; while (Z.uebrig > 0 && !irgendFrei(L, Z) && n++ < 8) { Z.zug++; tick(L, Z, null, ev); }
}
function kisteFuer(Z, c) { var b = -1; for (var k = 0; k < Z.kisten.length; k++) { var q = Z.kisten[k]; if (q && k !== Z.zuK && q.c === c && q.n < 3 && (b < 0 || q.n > Z.kisten[b].n)) b = k; } return b; }
function ablFrei(Z) { for (var i = 0; i < Z.abl.length; i++) if (Z.abl[i] < 0 && i !== Z.netz) return i; return -1; }
function fuelle(L, Z, k, ev) {
  var q = Z.kisten[k], a; if (!q) return;
  for (a = 0; a < Z.abl.length; a++) if (Z.abl[a] >= 0 && fb(L, Z, Z.abl[a]) === q.c && q.n < 3) { if (ev) ev.push({ e: 'umzug', i: Z.abl[a], von: a, k: k, slot: q.n }); q.n++; Z.abl[a] = -1; }
  for (a = Z.beutel.length - 1; a >= 0; a--) if (fb(L, Z, Z.beutel[a]) === q.c && q.n < 3) { if (ev) ev.push({ e: 'umzug', i: Z.beutel[a], von: -1, k: k, slot: q.n }); q.n++; Z.beutel.splice(a, 1); }
}
function kistenLauf(L, Z, ev) {
  var lief = true;
  while (lief) {
    lief = false;
    for (var k = 0; k < Z.kisten.length; k++) {
      var q = Z.kisten[k]; if (!q || q.n < 3) continue;
      lief = true; Z.voll++; if (ev) ev.push({ e: 'voll', k: k, c: q.c, nr: Z.voll });
      Z.kisten[k] = Z.qi < L.kisten.length ? { c: naechste(L, Z, Z.qi++), n: 0 } : null;
      if (ev) ev.push({ e: 'neu', k: k, c: Z.kisten[k] ? Z.kisten[k].c : -1 });
      fuelle(L, Z, k, ev);
      if (Z.sperre && Z.voll >= Z.sperre) { Z.sperre = 0; var f = Z.kisten.length - 1; Z.kisten[f] = Z.qi < L.kisten.length ? { c: naechste(L, Z, Z.qi++), n: 0 } : null; if (ev) ev.push({ e: 'auf', k: f, c: Z.kisten[f] ? Z.kisten[f].c : -1 }); fuelle(L, Z, f, ev); }
    }
  }
}
function ablegen(L, Z, i, ev) {
  var c = fb(L, Z, i), k = kisteFuer(Z, c), a;
  if (k >= 0) { if (ev) ev.push({ e: 'raus', i: i, k: k, slot: Z.kisten[k].n }); Z.kisten[k].n++; return true; }
  a = ablFrei(Z); if (a < 0) return false;
  Z.abl[a] = i; if (ev) ev.push({ e: 'raus', i: i, k: -1, slot: a }); return true;
}
/* hat die Schraube (mit Partner) überhaupt Platz? */
function passt(L, Z, i) {
  var s = L.schr[i]; if (s.paar == null || Z.weg[s.paar]) return kisteFuer(Z, fb(L, Z, i)) >= 0 || !(s.heiss && !Z.kalt || Z.glut[i]) && ablFrei(Z) >= 0;
  var g = s.paar != null && !Z.weg[s.paar] ? [i, s.paar] : [i], f = 0, k, zus = {};
  Z.abl.forEach(function (a, q) { if (a < 0 && q !== Z.netz) f++; });
  for (k = 0; k < g.length; k++) { var c = fb(L, Z, g[k]), platz = 0; Z.kisten.forEach(function (q, qk) { if (q && qk !== Z.zuK && q.c === c) platz += 3 - q.n; }); platz -= zus[c] || 0; if (platz > 0) zus[c] = (zus[c] || 0) + 1; else if ((L.schr[g[k]].heiss && !Z.kalt) || Z.glut[g[k]] || --f < 0) return false; }
  return true;
}
function stand(L, Z, ev) {
  if (Z.uebrig === 0) return 'sieg';
  for (var i = 0; i < L.schr.length; i++) if (!Z.weg[i] && Z.dk[i] <= 0 && frei(L, Z, i) && passt(L, Z, i)) return '';
  if (L.boss && loslassen(L, Z, ev)) for (i = 0; i < L.schr.length; i++) if (frei(L, Z, i) && passt(L, Z, i)) return '';
  if (!Z.kalt && L.heiss) { Z.kalt = 1; for (i = 0; i < L.schr.length; i++) if (frei(L, Z, i) && passt(L, Z, i)) return ''; }
  return 'voll';
}
/* Magnet: holt die nächstgelegene freie Schraube gleicher Farbe mit, wenn in der Kiste noch Platz ist */
function zieht(L, Z, i, ev) {
  var s = L.schr[i], c = fb(L, Z, i), b = -1, bd = 1e9, q; if (kisteFuer(Z, c) < 0) return;
  for (q = 0; q < L.schr.length; q++) { var x = L.schr[q]; if (x.paar != null || x.frage || fb(L, Z, q) !== c || !frei1(L, Z, q)) continue; var d = s.p ? Math.hypot(s.p[0] - x.p[0], s.p[1] - x.p[1], s.p[2] - x.p[2]) : Math.hypot(s.x - x.x, s.y - x.y); if (d < bd) { bd = d; b = q; } }
  if (b < 0) return; if (ev) ev.push({ e: 'magnet', i: b, von: i }); ablegen(L, Z, b, ev); raus(L, Z, b, ev);
}
/* ein Zug. ev (optional) sammelt, was passiert – danach spielt das Bild es ab. null = geht nicht */
function nehmen(L, Z, i, ev) {
  if (!frei(L, Z, i) || !passt(L, Z, i)) return null;
  var s = L.schr[i], g = s.paar != null && !Z.weg[s.paar] ? [i, s.paar] : [i], vor = Z.dk.slice();
  g.forEach(function (x) { ablegen(L, Z, x, ev); raus(L, Z, x, ev); }); if (s.magnet) zieht(L, Z, i, ev);
  kistenLauf(L, Z, ev);
  nachZug(L, Z, vor, ev);
  var st = stand(L, Z, ev); if (st) { Z.ende = st; if (ev) ev.push({ e: st === 'voll' ? 'verloren' : st }); } else Z.ende = 0;
  return true;
}
/* Helfer */
function extraLoch(Z) { Z.abl.push(-1); Z.ende = 0; }
function leeren(L, Z, ev) { var n = 0; for (var a = 0; a < Z.abl.length; a++) if (Z.abl[a] >= 0) { if (ev) ev.push({ e: 'beutel', i: Z.abl[a], von: a }); Z.beutel.push(Z.abl[a]); Z.abl[a] = -1; n++; } Z.ende = 0; return n; }
/* Akkuschrauber: holt die fehlenden Schrauben für die vollste Kiste, auch von ganz unten */
function akku(L, Z, ev) {
  var b = -1, k, i; for (k = 0; k < Z.kisten.length; k++) if (Z.kisten[k] && k !== Z.zuK && (b < 0 || Z.kisten[k].n > Z.kisten[b].n)) b = k;
  if (b < 0) return 0;
  var c = Z.kisten[b].c, brauch = 3 - Z.kisten[b].n, l = [], vor = Z.dk.slice();
  for (i = 0; i < L.schr.length; i++) if (!Z.weg[i] && fb(L, Z, i) === c) l.push(i);
  l.sort(function (x, y) { return (frei(L, Z, y) ? 1 : 0) - (frei(L, Z, x) ? 1 : 0) || Z.dk[x] - Z.dk[y]; });
  l = l.slice(0, brauch); if (!l.length) return 0;
  l.forEach(function (x) { Z.eis[x] = 0; delete Z.glut[x]; delete Z.tinte[x]; ablegen(L, Z, x, ev); raus(L, Z, x, ev); });
  kistenLauf(L, Z, ev); nachZug(L, Z, vor, ev);
  var st = stand(L, Z, ev); Z.ende = st || 0; if (st && ev) ev.push({ e: st === 'voll' ? 'verloren' : st });
  return l.length;
}

/* ═════════════════ Probespieler ═════════════════
   k = Können 0…1: 0 nimmt irgendwas Passendes, 1 schaut auf die nächsten Kisten und darauf, was darunter frei wird */
function wahl(L, Z, R, k) {
  var b = -1, bw = -1e9, i, vor = {}, abl = {}, q;
  Z.abl.forEach(function (a) { if (a >= 0) { var ac = fb(L, Z, a); abl[ac] = (abl[ac] || 0) + 1; } });
  for (q = 0; q < 2 && Z.qi + q < L.kisten.length; q++) { var nk = naechste(L, Z, Z.qi + q); vor[nk] = (vor[nk] || 0) + (q ? 0.8 : 1.4); }
  var kf = [], platz = ablFrei(Z) >= 0; for (q = 0; q < Z.kisten.length; q++) { var kq = Z.kisten[q]; if (kq && q !== Z.zuK && kq.n < 3 && (kf[kq.c] == null || kq.n > Z.kisten[kf[kq.c]].n)) kf[kq.c] = q; }
  for (i = 0; i < L.schr.length; i++) {
    if (Z.weg[i] || Z.dk[i] > 0 || !frei(L, Z, i)) continue;
    var s = L.schr[i], sc = fb(L, Z, i), ki = kf[sc] == null ? -1 : kf[sc]; if (s.paar == null || Z.weg[s.paar]) { if (ki < 0 && (!platz || s.heiss && !Z.kalt || Z.glut[i])) continue; } else if (!passt(L, Z, i)) continue;
    var w = R() * (2.6 - 1.9 * k);
    if (ki >= 0) { w += 10 + Z.kisten[ki].n * (0.4 + k); }
    else { w += (vor[sc] || 0) * 1.6 * k + (abl[sc] || 0) * (0.5 + k); }
    if (s.paar != null && !Z.weg[s.paar]) w += kisteFuer(Z, fb(L, Z, s.paar)) >= 0 ? 1 : -5; if (s.magnet && ki >= 0) w += 0.8 * k;
    if (Z.rest[s.t] === 1 && Z.kind[s.t] === 0) { var d = L.deckt[s.t], auf = 0; for (q = 0; q < d.length; q++) if (Z.dk[d[q]] === 1 && !Z.weg[d[q]]) auf += s.frage ? 0.3 : kf[fb(L, Z, d[q])] != null ? 1.3 : 0.45; w += auf * k * 1.2; }
    else if (ki < 0) w += (3 - Math.min(3, Z.rest[s.t])) * 0.5 * k;
    if (w > bw) { bw = w; b = i; }
  }
  return b;
}
function probe(L, R, k) { var Z = neu(L), n = 0; while (!Z.ende && n++ < 600) { var i = wahl(L, Z, R, k); if (i < 0) { Z.ende = 'voll'; break; } nehmen(L, Z, i); } return { sieg: Z.ende === 'sieg', rest: Z.uebrig, zuege: n }; }
function quote(L, R, k, n) { var v = 0; for (var i = 0; i < n; i++) if (!probe(L, R, k).sieg) v++; return v / n; }   /* Anteil verlorener Versuche */

/* ═════════════════ Farben entlang einer gültigen Reihenfolge ═════════════════ */
function reihenfolge(L, R) {
  var Z = neu(L, true), o = [], n = 0;
  while (Z.uebrig > 0 && n++ < 2000) {
    var l = []; for (var i = 0; i < L.schr.length; i++) if (frei(L, Z, i)) l.push(i);
    if (!l.length) return null;
    /* gern an angefangenen Teilen weiterdrehen – so macht es ein Mensch auch */
    var b = null, bw = -1; for (i = 0; i < l.length; i++) { var w = R() + (Z.rest[L.schr[l[i]].t] === 1 ? 0.35 : 0); if (w > bw) { bw = w; b = l[i]; } }
    var s = L.schr[b], g = s.paar != null && !Z.weg[s.paar] ? [b, s.paar] : [b], vor = Z.dk.slice();
    g.forEach(function (x) { raus(L, Z, x); o.push(x); }); o.push(-1);      /* -1 = Zug zu Ende */
    nachZug(L, Z, vor);
  }
  return o;
}
function faerben(L, R, o) {
  var pi = o.pi, B = L.schr.length / 3, K = o.farben, M = L.offen, folge = [], i, j;
  for (i = 0; i < B; i++) { var l = []; for (j = 0; j < K; j++) { var ab = 99; for (var q = i - 1; q >= 0 && q >= i - K; q--) if (folge[q] === j) { ab = i - q; break; } if (ab > M) l.push(j); } if (!l.length) for (j = 0; j < K; j++) l.push(j); folge.push(aus(l, R)); }
  /* alle Farben sollen vorkommen */
  for (j = 0; j < K && j < B; j++) if (folge.indexOf(j) < 0) folge[Math.floor(R() * B)] = j;
  var frei3 = folge.map(function () { return 3; }), offen = [], naechst = 0, abl = 0, c = [], maxA = 0;
  var fertig = 0, sp = L.sperre || 0;
  for (i = 0; i < M - (sp ? 1 : 0) && naechst < B; i++) offen.push(naechst++);
  function nach() { for (var k = 0; k < offen.length; k++) while (offen[k] != null && frei3[offen[k]] === 0) { if (++fertig === sp && naechst < B) { offen.push(naechst); abl -= 3 - frei3[naechst]; naechst++; } if (naechst < B) { offen[k] = naechst++; abl -= 3 - frei3[offen[k]]; } else { offen.splice(k, 1); k--; break; } } }
  for (i = 0; i < pi.length; i++) {
    if (pi[i] < 0) continue;
    var spaeter = [];
    if (abl < o.maxAblage) for (j = naechst; j < Math.min(B, naechst + o.weit); j++) if (frei3[j] > 0 && !offen.some(function (q2) { return folge[q2] === folge[j]; })) spaeter.push(j);
    var z; if (!offen.length) return false;
    if (spaeter.length && R() < o.spaet * (1 - abl / (o.maxAblage + 1) * 0.6)) { z = aus(spaeter, R); abl++; maxA = Math.max(maxA, abl); } else z = aus(offen, R);
    frei3[z]--; c[pi[i]] = folge[z]; nach();
  }
  L.schr.forEach(function (s, si) { s.c = c[si]; }); L.kisten = folge; L.farben = K;
  return true;
}
function loesungPruefen(L, pi, Z0) {
  var Z = Z0 ? frisch(Z0) : neu(L), i = 0, maxA = 0;
  while (i < pi.length) { if (Z.weg[pi[i]]) { while (pi[i] !== -1) i++; i++; continue; } /* hat der Magnet schon geholt */ if (!nehmen(L, Z, pi[i])) return null; while (pi[i] !== -1) i++; i++; var a = 0; Z.abl.forEach(function (x) { if (x >= 0) a++; }); maxA = Math.max(maxA, a); if (Z.ende === 'voll') return null; }
  return Z.ende === 'sieg' ? { ablage: maxA } : null;
}

/* Schwierigkeit gezielt einstellen: Farben von zwei Schrauben tauschen, solange der sichere Lösungsweg noch aufgeht, und behalten,
   was die Probespieler näher an die gewünschte Verlust-Quote bringt. So ist jedes Level so knifflig wie geplant – und immer lösbar. */
function messe(L, seed, n, Z0, mind, maxV) {
  var v = 0, e = 0, ks = [0.25, 0.6, 1]; if (!Z0) Z0 = neu(L);
  for (var i = 0; i < n; i++) {
    if (mind != null && (v / n > maxV || (v + n - i) / n + 0.3 * (e + n - i) / n < mind - 1e-9)) return null;
    var R = zufall(seed + i * 101), Z = frisch(Z0), z = 0, mx = 0;
    while (!Z.ende && z++ < 600) { var w = wahl(L, Z, R, ks[i % 3]); if (w < 0) { Z.ende = 'voll'; break; } nehmen(L, Z, w); var a = 0; for (var q = 0; q < Z.abl.length; q++) if (Z.abl[q] >= 0) a++; if (a > mx) mx = a; }
    if (Z.ende !== 'sieg') v++; e += mx / L.platz;
  }
  return { v: v / n, e: e / n };
}
function* haerten(L, R, pi, ziel, schritte, seed) {
  var S = L.schr, n = S.length, Z0 = neu(L), m = messe(L, seed, 12, Z0), b = m.v + 0.3 * m.e, v, i, j, c;
  for (v = 0; v < schritte && m.v < ziel - 0.03; v++) {
    i = Math.floor(R() * n); j = Math.floor(R() * n); if (S[i].c === S[j].c || S[i].wechsel != null || S[j].wechsel != null) continue;
    c = S[i].c; S[i].c = S[j].c; S[j].c = c;
    if (loesungPruefen(L, pi, Z0)) { var x = messe(L, seed, 12, Z0, b, ziel + 0.13); yield 1; if (x && x.v <= ziel + 0.13) { var w = x.v + 0.3 * x.e; if (w >= b) { b = w; m = x; continue; } } }
    c = S[i].c; S[i].c = S[j].c; S[j].c = c;
  }
}

/* ═════════════════ Sonderschrauben ═════════════════ */
var NEUES = [
  { id: 'gold', ab: 6, sym: '🌟', name: 'Gold-Schraube', text: 'Bringt einen Extra-Haufen Muttern.' },
  { id: 'motiv', ab: 7, sym: '🖼️', name: 'Bilder-Brett', text: 'Diesmal sind die Platten ein ganzes Bild. Schraub es auseinander!' },
  { id: 'boss', ab: 10, sym: '👾', name: 'Endgegner', text: 'Ein Blech-Monster! Schraub es komplett auseinander, dann gehört es dir.' },
  { id: 'frage', ab: 14, sym: '❓', name: 'Geheim-Schraube', text: 'Ihre Farbe siehst du erst, wenn sie frei liegt.' },
  { id: 'eis', ab: 24, sym: '🧊', name: 'Eis-Schraube', text: 'Sie taut auf, während du andere Schrauben rausdrehst.' },
  { id: 'paar', ab: 34, sym: '🔗', name: 'Ketten-Schrauben', text: 'Die zwei hängen zusammen und kommen nur gemeinsam raus.' },
  { id: 'schloss', ab: 46, sym: '🔑', name: 'Schloss-Platte', text: 'Erst die Schraube mit dem Schlüssel rausdrehen, dann geht das Schloss auf.' },
  { id: 'klappe', ab: 58, sym: '🚪', name: 'Klappen-Schraube', text: 'Die Klappe geht bei jedem Zug auf und wieder zu.' },
  { id: 'pendel', ab: 72, sym: '🪝', name: 'Pendel-Platte', text: 'Hängt sie nur noch an einer Schraube, schwingt sie herunter – und deckt dort andere zu!' },
  { id: 'turm', ab: 82, sym: '🗼', name: 'Schrauben-Turm', text: 'Unter der oberen Schraube steckt gleich noch eine.' },
  { id: 'kiste', ab: 94, sym: '🔒', name: 'Gesperrtes Fach', text: 'Eine Kiste ist noch zu. Mach zwei andere voll, dann geht sie auf.' },
  { id: 'seil', ab: 106, sym: '🪢', name: 'Seil-Platten', text: 'Die zwei Platten sind verbunden und fallen nur zusammen.' },
  { id: 'heiss', ab: 122, sym: '🔥', name: 'Glüh-Schraube', text: 'Zu heiß für die Ablage! Sie darf nur direkt in ihre Kiste.' },
  { id: 'zahl', ab: 136, sym: '🔢', name: 'Zahlen-Schrauben', text: 'Nur der Reihe nach: erst die 1, dann die 2, dann die 3.' },
  { id: 'rost', ab: 152, sym: '🟤', name: 'Rost-Schraube', text: 'Sie klemmt, bis eine andere Schraube vom selben Teil raus ist.' },
  { id: 'wechsel', ab: 166, sym: '🔄', name: 'Tausch-Schrauben', text: 'Zwei Schrauben tauschen bei jedem Zug ihre Farbe. Die kleine unten rechts zeigt, welche gleich kommt.' },
  { id: 'magnet', ab: 182, sym: '🧲', name: 'Magnet-Schraube', text: 'Sie zieht eine zweite Schraube ihrer Farbe gleich mit in die Kiste.' }
];
function sonder(L, R, was) {
  var S = L.schr, n = S.length, anz = function (a) { return Math.max(1, Math.round(n * a)); }, frei0, i, j;
  function leer(s) { return !s.eis && s.paar == null && s.klappe == null && s.schluessel == null && !s.frage && !s.gold && s.ueber == null && s.drunter == null && !s.heiss && s.nr == null && !s.rost && s.wechsel == null && !s.magnet; }
  function mehr(id, a, fn) { if (was.indexOf(id) < 0) return; var k = anz(a), v = 0; while (k > 0 && v++ < 300) { var s = Math.floor(R() * n); if (leer(S[s]) && fn(S[s], s)) k--; } }
  if (was.indexOf('kiste') >= 0) L.sperreWunsch = 2;
  /* Schrauben-Turm: eine Schraube zieht unter eine andere um (gleiche Stelle, gleiche Platte) */
  mehr('turm', 0.06, function (s, si) {
    for (var v = 0; v < 20; v++) {
      j = Math.floor(R() * n); var q = S[j]; if (j === si || !leer(q)) continue; var z = 0; S.forEach(function (x) { if (x.t === q.t) z++; }); if (z < 2) continue;
      var merk = { t: q.t, x: q.x, y: q.y, p: q.p, n: q.n }, md = L.deckt; q.t = s.t; if (s.p) { q.p = s.p; q.n = s.n; } else { q.x = s.x; q.y = s.y; }
      L.deckt = md.map(function (d) { d = d.filter(function (x) { return x !== j; }); if (d.indexOf(si) >= 0) d.push(j); return d; }); q.ueber = si; s.drunter = j;
      if (reihenfolge(L, R)) return true; delete q.ueber; delete s.drunter; L.deckt = md; q.t = merk.t; if (s.p) { q.p = merk.p; q.n = merk.n; } else { q.x = merk.x; q.y = merk.y; }
    }
    return false;
  });
  if (was.indexOf('pendel') >= 0 && L.art === '2d') pendeln(L, R);
  if (was.indexOf('seil') >= 0) {
    var paare = Math.max(1, Math.round(L.teile.length / 11)), v0 = 0;
    while (paare > 0 && v0++ < 80) {
      i = Math.floor(R() * L.teile.length); j = Math.floor(R() * L.teile.length); var A = L.teile[i], B = L.teile[j]; if (i === j || A.seil != null || B.seil != null) continue;
      var ab = A.p ? Math.hypot(A.p[0] - B.p[0], A.p[1] - B.p[1], A.p[2] - B.p[2]) : Math.hypot(A.x - B.x, A.y - B.y); if (ab < 1.4 || ab > 4.4) continue; if (L.art === '3d' && (A.auf < 0 || B.auf < 0)) continue;
      A.seil = j; B.seil = i; if (reihenfolge(L, R)) paare--; else { delete A.seil; delete B.seil; }
    }
  }
  if (was.indexOf('zahl') >= 0) {
    var gr = n > 45 ? 2 : 1; while (gr-- > 0) { var pi = reihenfolge(L, R), l = pi ? pi.filter(function (x) { return x >= 0 && leer(S[x]); }) : []; if (l.length < 9) break;
      var i1 = Math.floor(R() * l.length * 0.4), i2 = i1 + 1 + Math.floor(R() * l.length * 0.22), i3 = i2 + 1 + Math.floor(R() * l.length * 0.22); if (i3 >= l.length) break;
      var d3 = [l[i1], l[i2], l[i3]]; S[d3[0]].nr = 1; S[d3[1]].nr = 2; S[d3[1]].vorher = d3[0]; S[d3[2]].nr = 3; S[d3[2]].vorher = d3[1]; S[d3[0]].gruppe = S[d3[1]].gruppe = S[d3[2]].gruppe = gr; }
  }
  mehr('rost', 0.1, function (s, si) { var z = 0, r = 0; S.forEach(function (x) { if (x.t === s.t) { z++; if (x.rost) r++; } }); if (z < 2 || r > 0 && z < 4 || r > 1) return false; s.rost = z; if (reihenfolge(L, R)) return true; delete s.rost; return false; });
  mehr('heiss', 0.06, function (s) { s.heiss = 1; L.heiss = 1; return true; });
  mehr('schloss', 0.02, function (s, si) {
    /* Schlüssel-Schraube muss ohne das verschlossene Teil erreichbar sein – geprüft wird es am Ende über die Reihenfolge */
    var t = Math.floor(R() * L.teile.length); if (t === s.t || L.teile[t].schloss != null || S.some(function (q) { return q.t === t && q.schluessel != null; })) return false;
    if (L.teile[t].auf >= 0 && R() < 0.3) return false;
    var nr = t; L.teile[t].schloss = nr; s.schluessel = nr;
    if (!reihenfolge(L, R)) { delete L.teile[t].schloss; delete s.schluessel; return false; } return true;
  });
  mehr('paar', 0.05, function (s, si) {
    for (var v = 0; v < 12; v++) { j = Math.floor(R() * n); var q = S[j]; if (j === si || !leer(q)) continue;
      var d = s.p ? (s.n[0] * q.n[0] + s.n[1] * q.n[1] + s.n[2] * q.n[2] > 0.9 ? Math.hypot(s.p[0] - q.p[0], s.p[1] - q.p[1], s.p[2] - q.p[2]) : 99) : (L.teile[s.t].lage === L.teile[q.t].lage || s.t === q.t ? Math.hypot(s.x - q.x, s.y - q.y) : 99);
      if (d > (s.p ? 2 : 2.6)) continue; s.paar = j; q.paar = si; if (!reihenfolge(L, R)) { delete s.paar; delete q.paar; continue; } return true; }
    return false;
  });
  mehr('eis', 0.06, function (s) { s.eis = 3 + Math.floor(R() * 3); return true; });
  mehr('klappe', 0.07, function (s) { s.klappe = R() < 0.5 ? 0 : 1; return true; });
  mehr('frage', 0.1, function (s, si) { if (!L.deckt.some(function (d) { return d.indexOf(si) >= 0; })) return false; s.frage = 1; return true; });
  mehr('gold', 0.025, function (s) { s.gold = 1; return true; });
}
/* Tausch- und Magnet-Schrauben hängen an der Farbe: erst nach dem Färben verteilen, und nur so, dass der sichere Weg weiter aufgeht */
function farbTricks(L, R, was, pi) {
  var S = L.schr, n = S.length, v, a, b, c, z;
  function leer(s) { return !s.eis && s.paar == null && s.klappe == null && s.schluessel == null && !s.frage && !s.gold && s.ueber == null && s.drunter == null && !s.heiss && s.nr == null && !s.rost && s.wechsel == null && !s.magnet && L.teile[s.t].schloss == null; }
  if (was.indexOf('wechsel') >= 0) for (z = Math.max(1, Math.round(n / 24)), v = 0; z > 0 && v < 60; v++) {
    a = Math.floor(R() * n); b = Math.floor(R() * n); if (a === b || S[a].c === S[b].c || !leer(S[a]) || !leer(S[b])) continue;
    S[a].wechsel = b; S[b].wechsel = a; if (loesungPruefen(L, pi)) { z--; continue; }
    c = S[a].c; S[a].c = S[b].c; S[b].c = c; if (loesungPruefen(L, pi)) { z--; continue; }
    S[b].c = S[a].c; S[a].c = c; delete S[a].wechsel; delete S[b].wechsel;
  }
  if (was.indexOf('magnet') >= 0) for (z = Math.max(1, Math.round(n * 0.05)), v = 0; z > 0 && v < 60; v++) { a = Math.floor(R() * n); if (!leer(S[a])) continue; S[a].magnet = 1; if (loesungPruefen(L, pi)) z--; else delete S[a].magnet; }
}

/* Pendel-Platten: für jede Schraube vorab rechnen, wie die Platte an ihr hängt und was sie dann zudeckt.
   Zugedeckt werden nur Schrauben tieferer Lagen – darum kann nie etwas festklemmen. */
function pendeln(L, R) {
  var S = L.schr, x0 = 1e9, x1 = -1e9, y0 = 1e9, ok = [], i; L.teile.forEach(function (t) { t.poly.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); }); });
  L.teile.forEach(function (t, ti) {
    if (t.seil != null || t.schloss != null) return; var ps = []; S.forEach(function (s, si) { if (s.t === ti) ps.push(si); }); if (ps.length < 2 || ps.length > 3) return;
    var P = {}, gut = 0, geht = 0; ps.forEach(function (pi) {
      var p = S[pi], dx = t.x - p.x, dy = t.y - p.y, l = Math.hypot(dx, dy); if (l < 0.35) return true;
      var w = -Math.PI / 2 - Math.atan2(dy, dx); w = Math.atan2(Math.sin(w), Math.cos(w)); if (Math.abs(w) < 0.25) return true; var c = Math.cos(w), s = Math.sin(w);
      function dr(q) { var a = q[0] - p.x, b = q[1] - p.y; return [p.x + a * c - b * s, p.y + a * s + b * c]; }
      var m = dr([t.x, t.y]), neuP = { x: m[0], y: m[1], poly: t.poly.map(dr), loch: t.loch.map(function (l) { return l.map(dr); }), rad: 0 }; neuP.poly.forEach(function (q) { neuP.rad = Math.max(neuP.rad, Math.hypot(q[0] - m[0], q[1] - m[1])); });
      if (neuP.poly.some(function (q) { return q[0] < x0 - 0.4 || q[0] > x1 + 0.4 || q[1] < y0 - 0.4; })) return true;
      var d = [], schief = S.some(function (q, qi) { if (q.t === ti) return false; var a = abstand(neuP, q.x, q.y), tief = L.teile[q.t].lage < t.lage; if (a > R2 + 0.04) return false; if (!tief || a > -0.1) return true; d.push(qi); return false; }); if (schief) return true;
      if (L.teile.some(function (q, qi) { if (qi === ti || q.lage !== t.lage) return false; var Q = { x: q.x, y: q.y, poly: q.poly, loch: q.loch, rad: 0 }; Q.poly.forEach(function (z) { Q.rad = Math.max(Q.rad, Math.hypot(z[0] - q.x, z[1] - q.y)); }); return ueberlappt(neuP, Q, 0.02); })) return true;
      gut += d.length; geht++; P[pi] = { w: w, x: m[0], y: m[1], deckt: d }; return false;
    });
    if (geht) ok.push({ ti: ti, P: P, g: gut * 2 + geht / ps.length });
  });
  ok.sort(function (a, b) { return b.g - a.g + (R() - 0.5); }); ok.slice(0, Math.max(2, Math.round(L.teile.length * 0.3))).forEach(function (o) { L.teile[o.ti].pendel = o.P; });
  if (!reihenfolge(L, R)) { L.teile.forEach(function (t) { delete t.pendel; }); return 0; }
  return ok.length;
}
/* ═════════════════ Bilder-Bretter ═════════════════
   Reihenfolge = von unten nach oben. Schrauben sitzen so, dass jede klar frei oder klar verdeckt ist. */
var Q = { r: function (w, h, r) { return { a: rundPoly(rechteck(w, h), r == null ? 0.35 : r) }; }, k: function (r) { return { a: kreis(r, r > 1.2 ? 48 : 30) }; }, e: function (a, b) { return { a: kreis(1, 46).map(function (p) { return [p[0] * a, p[1] * b]; }) }; }, p: function (p, r) { if (flaeche(p) < 0) p = p.slice().reverse(); return { a: rundPoly(p, r == null ? 0.3 : r) }; }, h: function (g) { return FORMEN.herz(g); }, s: function (g) { return FORMEN.stern(g); } };
function dr3(w, h) { return Q.p([[-w / 2, -h / 2], [w / 2, -h / 2], [0, h / 2]], 0.4); }
var MOTIVE = {
  katze: ['Katze', function (a) { a(Q.e(2.5, 2.3), 0, -2.5, 0, '#f0a04b'); a(Q.e(0.75, 1.9), 3.0, -2.2, -35, '#d9822b'); [1, -1].forEach(function (s) { a(dr3(2.2, 2.3), s * 1.45, 3.4, -s * 14, '#d9822b'); a(Q.e(1.0, 0.68), s * 1.35, -4.3, 0, '#ffe3bd'); }); a(Q.e(1.3, 1.5), 0, -2.6, 0, '#ffe3bd'); a(Q.k(2.35), 0, 1.5, 0, '#f0a04b'); a(Q.e(1.15, 0.8), 0, 0.5, 0, '#ffe3bd'); [1, -1].forEach(function (s) { a(Q.k(0.62), s * 1.05, 2.0, 0, '#fdfdf7'); }); }],
  fisch: ['Fisch', function (a) { a(dr3(2.8, 2.5), -3.0, 0, -90, '#ff8a3d'); a(dr3(2.4, 1.8), 0.2, 2.5, 10, '#ff8a3d'); a(dr3(2.0, 1.5), 0, -2.4, 180, '#ff8a3d'); a(Q.e(3.0, 2.2), 0.5, 0, 0, '#2f9fe0'); a(Q.r(1.12, 3.3, 0.5), -0.5, 0, 0, '#ffe08a'); a(Q.r(1.12, 2.4, 0.5), 1.2 - 2.9, 0, 0, '#ffe08a'); a(Q.k(0.75), 2.1, 0.6, 0, '#fdfdf7'); a(Q.e(0.9, 0.6), 0.9, -1.0, -20, '#1d74b0'); a(Q.k(0.6), 3.5, 2.6, 0, '#c8f0ff'); a(Q.k(0.75), 2.7, 4.0, 0, '#c8f0ff'); a(Q.r(7.6, 1.15, 0.5), 0, -4.2, 0, '#e2c084'); }],
  haus: ['Haus am Hügel', function (a) { a(Q.k(1.15), -3.1, 3.8, 0, '#ffd23f'); a(Q.r(8.2, 1.5, 0.6), 0, -4.1, 0, '#67b04a'); a(Q.r(1.15, 2.4), 1.7, 3.0, 0, '#8f6b5a'); a(Q.r(5.0, 4.4, 0.25), 0, -1.5, 0, '#f6dfb3'); a(dr3(6.6, 3.2), 0, 2.2, 0, '#c8472f'); a(Q.r(1.35, 2.3), 0, -2.6, 0, '#8a5a32'); [1, -1].forEach(function (s) { a(Q.r(1.35, 1.35), s * 1.65, -0.7, 0, '#8fd0f0'); }); a(Q.k(0.72), 0, 2.0, 0, '#ffe9b8'); a(Q.r(1.12, 1.9, 0.5), -3.4, -2.8, 0, '#8a5a32'); a(Q.k(1.2), -3.3, -1.1, 0, '#3f8f3a'); }],
  blume: ['Sonnenblume', function (a) { a(Q.r(1.12, 5.2, 0.5), 0, -2.2, 0, '#4d9a3f'); [1, -1].forEach(function (s) { a(Q.e(1.6, 0.72), s * 1.75, -2.5, s * 28, '#69b84c'); }); for (var i = 0; i < 8; i++) { var w = i * Math.PI / 4; a(Q.e(1.35, 0.82), Math.cos(w) * 2.35, 1.6 + Math.sin(w) * 2.35, i * 45, i % 2 ? '#ffc928' : '#ffdc5e'); } a(Q.k(1.65), 0, 1.6, 0, '#7a4a22'); a(Q.k(0.8), 0, 1.6, 0, '#a8703c'); a(Q.r(3.4, 1.3, 0.4), 0, -4.2, 0, '#c96f43'); }],
  falter: ['Schmetterling', function (a) { [1, -1].forEach(function (s) { a(Q.e(2.05, 1.75), s * 2.05, 1.9, s * 28, '#7a5be0'); a(Q.e(1.65, 1.4), s * 1.8, -1.8, -s * 30, '#b06bf0'); a(Q.k(0.95), s * 2.3, 2.1, 0, '#ffd166'); a(Q.k(0.72), s * 1.95, -2.0, 0, '#ff8fc0'); a(Q.e(0.6, 1.15), s * 0.85, 3.9, -s * 24, '#4b3a78'); }); a(Q.r(1.16, 5.6, 0.56), 0, 0, 0, '#4b3a78'); a(Q.k(0.82), 0, 2.6, 0, '#ffe3bd'); }],
  boot: ['Segelboot', function (a) { a(Q.k(1.05), 3.2, 3.9, 0, '#ffd23f'); a(Q.r(1.12, 7.0, 0.3), -0.2, 0.9, 0, '#9a6a3c'); a(Q.p([[-3.6, -1.6], [-0.95, -1.6], [-0.95, 3.4]], 0.4), 0, 0.2, 0, '#fff5e0'); a(Q.p([[0.6, -1.6], [3.7, -1.6], [0.6, 4.0]], 0.4), 0, 0.2, 0, '#ff7a59'); a(Q.p([[-3.9, 0.9], [3.9, 0.9], [2.6, -0.9], [-2.6, -0.9]], 0.35), 0, -2.6, 0, '#a5552c'); a(Q.r(8.3, 1.2, 0.55), 0, -4.1, 0, '#2f86c9'); a(Q.r(5.0, 1.12, 0.5), 0.6, -3.4, 0, '#5fb4e8'); a(Q.k(0.62), -1.6, -2.4, 0, '#ffe3bd'); a(Q.k(0.62), 1.6, -2.3, 0, '#ffe3bd'); }],
  eule: ['Eule', function (a) { a(Q.r(7.6, 1.15, 0.5), 0, -4.2, 0, '#8a5a32'); [1, -1].forEach(function (s) { a(dr3(1.7, 1.9), s * 1.7, 3.5, -s * 20, '#6b4526'); }); a(Q.e(2.75, 3.7), 0, -0.3, 0, '#8f6238'); [1, -1].forEach(function (s) { a(Q.e(0.95, 2.2), s * 2.45, -0.9, s * 8, '#6b4526'); }); a(Q.e(1.65, 1.95), 0, -1.6, 0, '#f1d9ac'); [1, -1].forEach(function (s) { a(Q.k(1.2), s * 1.15, 1.6, 0, '#fdfaf0'); a(Q.k(0.64), s * 1.1, 1.55, 0, '#ffb52e'); }); a(dr3(1.5, 1.5), 0, 0.35, 180, '#f08a24'); }],
  krone: ['Königskrone', function (a) { a(Q.p([[-3.6, -1.6], [3.6, -1.6], [3.9, 2.6], [1.9, 0.6], [0, 3.2], [-1.9, 0.6], [-3.9, 2.6]], 0.3), 0, 0, 0, '#f5bd2e'); a(Q.r(7.4, 1.5, 0.45), 0, -2.0, 0, '#d99418'); [-3.5, 0, 3.5].forEach(function (x, i) { a(Q.k(0.72), x * 0.98, i === 1 ? 3.3 : 2.8, 0, '#e8384f'); }); a(Q.k(0.85), 0, 0.5, 0, '#37a7ff'); a(Q.k(0.66), -2.4, -0.3, 0, '#3fc26a'); a(Q.k(0.66), 2.4, -0.3, 0, '#3fc26a'); a(Q.k(0.62), 0, -2.0, 0, '#e8384f'); a(Q.k(0.62), -2.1, -2.0, 0, '#37a7ff'); a(Q.k(0.62), 2.1, -2.0, 0, '#37a7ff'); a(Q.r(6.4, 1.3, 0.6), 0, -3.7, 0, '#b02a44'); }],
  rakete2: ['Comic-Rakete', function (a) { a(dr3(2.7, 2.7), 0, -3.6, 180, '#ff9a2e'); a(dr3(1.75, 2.0), 0, -3.45, 180, '#ffe066'); [1, -1].forEach(function (s) { a(Q.p([[0, 1.4], [s * 2.0, -0.6], [s * 2.0, -1.8], [0, -1.0]], 0.35), s * 1.0, -1.4, 0, '#e33b4a'); }); a(Q.p([[-1.5, -2.6], [1.5, -2.6], [1.7, 0.6], [0, 4.4], [-1.7, 0.6]], 0.5), 0, 0.2, 0, '#f2f4f8'); a(Q.p([[-1.32, 0.7], [1.32, 0.7], [0, 3.9]], 0.35), 0, 0.5, 0, '#e33b4a'); a(Q.k(1.1), 0, -0.1, 0, '#8d98a8'); a(Q.k(0.7), 0, -0.1, 0, '#8fd0f0'); a(Q.r(2.9, 1.12, 0.3), 0, -1.9, 0, '#2d6fd2'); a(Q.s(0), -3.0, 3.2, 10, '#ffe066'); a(Q.k(1.2), 3.0, 3.3, 0, '#c9b8ff'); }],
  tanne: ['Tannenbaum', function (a) { a(Q.r(1.3, 2.0, 0.2), 0, -4.0, 0, '#7a4a22'); a(dr3(7.6, 3.6), 0, -2.1, 0, '#2f7d3b'); a(dr3(6.0, 3.3), 0, 0.2, 0, '#379146'); a(dr3(4.4, 3.0), 0, 2.2, 0, '#43a653'); a(Q.s(0), 0, 4.0, 0, '#ffd23f'); [[-2.2, -2.9, '#e8384f'], [0.1, -2.8, '#37a7ff'], [2.3, -2.9, '#ffb52e'], [-1.3, -0.6, '#ffb52e'], [1.2, -0.5, '#e8384f'], [0, 1.7, '#ff8fc0']].forEach(function (k) { a(Q.k(0.64), k[0], k[1], 0, k[2]); }); }],
  schneemann: ['Schneemann', function (a) { a(Q.r(8.2, 1.2, 0.55), 0, -4.3, 0, '#dcefff'); a(Q.k(2.3), 0, -2.5, 0, '#f7fbff'); [1, -1].forEach(function (s) { a(Q.r(2.4, 1.1, 0.5), s * 2.4, -0.2, -s * 22, '#8a5a32'); }); a(Q.k(1.75), 0, 0.2, 0, '#eef6ff'); a(Q.k(1.4), 0, 2.4, 0, '#f7fbff'); a(Q.r(3.3, 1.12, 0.5), 0, 1.2, 0, '#e8384f'); a(Q.r(3.5, 1.1, 0.2), 0, 3.4, 0, '#2d3340'); a(Q.r(2.1, 1.7, 0.2), 0, 4.2, 0, '#3a4252'); a(dr3(1.75, 1.8), 0.1, 2.2, -90, '#ff8a3d'); a(Q.k(0.6), 0, -0.4, 0, '#2d3340'); a(Q.k(0.62), 0, -1.9, 0, '#2d3340'); a(Q.k(0.62), 0, -3.4, 0, '#2d3340'); }],
  eistuete: ['Eistüte', function (a) { a(dr3(4.2, 5.0), 0, -2.4, 180, '#e0a55a'); a(Q.r(1.1, 2.6, 0.4), 2.2, 3.4, -28, '#8a5a32'); a(Q.k(1.55), -1.3, 0.9, 0, '#ff8fc0'); a(Q.k(1.55), 1.3, 0.9, 0, '#8fe0b8'); a(Q.k(1.6), 0, 2.4, 0, '#fff0c9'); a(Q.r(4.8, 1.12, 0.5), 0, -0.3, 0, '#c98538'); a(Q.k(0.75), 0, 3.9, 0, '#e8384f'); a(Q.k(0.62), -0.5, 2.3, 0, '#7a4a22'); a(Q.k(0.62), 0.9, 2.5, 0, '#7a4a22'); a(Q.k(0.66), 0, -2.0, 0, '#c98538'); }],
  pilz: ['Pilzhaus', function (a) { a(Q.r(8.0, 1.2, 0.5), 0, -4.2, 0, '#67b04a'); a(Q.r(3.4, 4.4, 0.7), 0, -2.0, 0, '#f8e8cc'); var p = []; for (var i = 0; i <= 24; i++) { var w = Math.PI * i / 24; p.push([Math.cos(w) * 3.9, Math.sin(w) * 3.7]); } a(Q.p(p, 0.5), 0, 0.2, 0, '#d8342f'); a(Q.k(0.95), -1.9, 1.7, 0, '#fff6ea'); a(Q.k(0.85), 1.7, 1.4, 0, '#fff6ea'); a(Q.k(0.75), 0.1, 2.9, 0, '#fff6ea'); a(Q.r(1.4, 2.2, 0.6), 0, -2.9, 0, '#8a5a32'); a(Q.k(0.66), 0, -0.7, 0, '#8fd0f0'); a(Q.k(0.62), -3.3, -2.8, 0, '#d8342f'); }],
  wal: ['Wal', function (a) { a(Q.r(8.2, 1.2, 0.55), 0, -4.2, 0, '#2f86c9'); a(Q.r(1.3, 3.0, 0.6), 2.95, 0.5, -24, '#2f66a5'); [[2.5, 2.7, 28], [4.0 - 0.4, 2.2, -42]].forEach(function (t) { a(Q.e(1.25, 0.68), t[0], t[1], t[2], '#3f7fc0'); }); a(Q.e(3.2, 2.35), -0.5, -0.9, 0, '#3f7fc0'); a(Q.e(2.3, 1.15), -0.8, -2.2, 0, '#dff0fa'); a(Q.k(0.66), -2.2, -0.2, 0, '#fdfdf7'); a(Q.k(0.62), -2.7, -1.2, 0, '#ff9fb8'); a(Q.e(0.72, 1.3), 0.8, -1.3, 30, '#2f66a5'); a(Q.r(1.12, 2.0, 0.5), -1.0, 2.2, 0, '#9be0ff'); a(Q.e(1.2, 0.68), -2.0, 3.6, 28, '#9be0ff'); a(Q.e(1.2, 0.68), 0.0, 3.6, -28, '#c8f0ff'); }, [9, 3]],
  kaktus: ['Kaktus', function (a) { a(Q.k(1.05), 3.0, 3.7, 0, '#ffd23f'); a(Q.r(2.3, 1.14, 0.5), -1.6, -0.3, 0, '#3a9450'); a(Q.r(1.14, 2.5, 0.55), -2.6, 0.7, 0, '#4fb86b'); a(Q.r(2.2, 1.14, 0.5), 1.6, -1.0, 0, '#3a9450'); a(Q.r(1.14, 2.2, 0.55), 2.45, -0.1, 0, '#4fb86b'); a(Q.e(1.35, 3.2), 0, 0.1, 0, '#43a85c'); a(Q.r(1.1, 3.4, 0.5), 0, -0.2, 0, '#7fd08a'); a(Q.r(3.2, 2.0, 0.3), 0, -3.8, 0, '#c96f43'); a(Q.r(3.9, 1.14, 0.3), 0, -2.6, 0, '#a5552c'); for (var i = 0; i < 5; i++) { var w = i * 1.2566 + 0.3; a(Q.e(0.85, 0.6), Math.cos(w) * 0.95, 3.5 + Math.sin(w) * 0.95, w * 57.3, '#ff7fb0'); } a(Q.k(0.68), 0, 3.5, 0, '#ffe066'); }, [6, 10]],
  ballon: ['Heißluftballon', function (a) { a(Q.e(1.5, 0.8), -2.7, -3.2, 0, '#ffffff'); a(Q.e(1.5, 0.8), 2.8, -2.2, 0, '#eaf4ff'); a(Q.r(1.12, 2.2, 0.2), -0.72, -2.2, 6, '#8a5a32'); a(Q.r(1.12, 2.2, 0.2), 0.72, -2.2, -6, '#8a5a32'); a(Q.p([[-1.5, 0.6], [1.5, 0.6], [0.95, -0.6], [-0.95, -0.6]], 0.2), 0, -1.35, 0, '#a5302a'); a(Q.k(3.05), 0, 1.6, 0, '#e5483b'); a(Q.e(1.85, 3.0), 0, 1.6, 0, '#ffd45e'); a(Q.r(1.2, 5.6, 0.58), 0, 1.6, 0, '#37a7ff'); a(Q.r(5.2, 1.14, 0.5), 0, 0.3, 0, '#fff5e0'); a(Q.r(2.1, 1.5, 0.25), 0, -3.9, 0, '#b98450'); a(Q.r(2.4, 1.1, 0.4), 0, -3.1, 0, '#8a5a32'); }, [2, 5]],
  schnecke: ['Schnecke', function (a) { a(Q.r(8.0, 1.14, 0.5), 0, -4.3, 0, '#67b04a'); a(Q.r(7.2, 1.35, 0.65), 0, -3.2, 0, '#f2c38a'); a(Q.r(1.35, 3.2, 0.65), 3.0, -1.7, -8, '#f2c38a'); [1, -1].forEach(function (s) { a(Q.r(1.12, 2.1, 0.5), 2.85 + s * 0.62, 1.9, -s * 16, '#dca26a'); }); a(Q.k(1.1), 3.0, 0.4, 0, '#f7d2a2'); a(Q.k(2.6), -0.9, -0.3, 0, '#b8502f'); a(Q.k(1.85), -0.75, -0.4, 0, '#f0a04b'); a(Q.k(1.05), -0.6, -0.5, 0, '#b8502f'); a(Q.k(0.62), -3.3, 3.2, 0, '#ff8fc0'); a(Q.e(1.1, 0.62), -2.2, 3.9, 25, '#69b84c'); }, [2, 6]],
  erdbeere: ['Erdbeere', function (a) { a(Q.r(1.12, 2.0, 0.4), 0.2, 4.0, -10, '#3f8f3a'); a(Q.p([[-3.3, 1.2], [-1.8, 2.6], [1.8, 2.6], [3.3, 1.2], [1.8, -2.4], [0, -4.6], [-1.8, -2.4]], 1.0), 0, 0, 0, '#e5303f'); [-60, -28, 28, 60].forEach(function (w) { a(Q.e(0.7, 1.5), Math.sin(w / 57.3) * 1.7, 2.6 + (Math.cos(w / 57.3) - 0.9) * 1.0, -w * 1.15 + 180, '#4fb85a'); }); a(Q.e(0.72, 1.35), 0, 2.2, 0, '#3f9f4a'); [[-1.9, 0.5], [1.9, 0.5], [0, 0.2], [-1.1, -1.0], [1.1, -1.0], [0, -2.5]].forEach(function (p) { a(Q.k(0.62), p[0], p[1], 0, '#ffe08a'); }); }, [2, 1]],
  gitarre: ['Gitarre', function (a) { a(Q.k(0.72), -3.0, 2.4, 0, '#37a7ff'); a(Q.k(0.72), 3.0, 3.2, 0, '#ff6f9c'); a(Q.r(1.12, 2.0, 0.3), 3.5, 1.9, 0, '#ff6f9c'); a(Q.e(2.75, 2.15), 0, -2.5, 0, '#c9752c'); a(Q.e(2.1, 1.7), 0, 0.1, 0, '#c9752c'); a(Q.e(2.1, 1.5), 0, -2.6, 0, '#e69a4a'); a(Q.k(1.05), 0, -0.7, 0, '#5a3218'); a(Q.r(1.2, 4.6, 0.2), 0, 2.0, 0, '#70431f'); a(Q.r(1.9, 1.5, 0.35), 0, 4.2, 0, '#a5552c'); a(Q.r(2.6, 1.12, 0.25), 0, -2.8, 0, '#5a3218'); }, [5, 4]],
  drachen: ['Lenkdrachen', function (a) { a(Q.k(1.0), 3.1, 3.9, 0, '#ffd23f'); a(Q.e(1.5, 0.8), -2.8, -2.4, 0, '#ffffff'); a(Q.e(1.3, 0.75), 2.9, -1.4, 0, '#eaf4ff'); a(Q.p([[0, 3.4], [2.7, 0.7], [0, -2.9], [-2.7, 0.7]], 0.3), -0.4, 1.3, 0, '#37b3e6'); a(Q.p([[0, 2.0], [1.5, 0.55], [0, -1.5], [-1.5, 0.55]], 0.25), -0.4, 1.4, 0, '#ffd45e'); a(Q.r(1.12, 5.6, 0.4), -0.4, 1.4, 0, '#e5483b'); a(Q.r(4.6, 1.12, 0.4), -0.4, 2.0, 0, '#fff5e0'); [[0.1, -2.1, 20, '#e5483b'], [-0.7, -3.2, -22, '#ffb52e'], [0.3, -4.2, 18, '#4fb86b']].forEach(function (s) { a(Q.e(1.15, 0.62), s[0], s[1], s[2], s[3]); }); }, [2, 8]],
  anker: ['Anker', function (a) { a(Q.r(8.0, 1.12, 0.5), 0, -4.4, 0, '#5fb4e8'); a(Q.k(1.25), 0, 3.7, 0, '#f0b63c'); [1, -1].forEach(function (s) { a(Q.r(3.7, 1.25, 0.5), s * 1.75, -2.6, s * 26, '#4a739e'); a(dr3(2.0, 2.0), s * 3.25, -1.3, -s * 24, '#e5483b'); }); a(Q.r(1.35, 6.2, 0.5), 0, 0, 0, '#3c5f86'); a(Q.r(4.6, 1.25, 0.5), 0, 1.9, 0, '#4a739e'); a(Q.k(0.64), -2.0, 1.9, 0, '#ffe08a'); a(Q.k(0.64), 2.0, 1.9, 0, '#ffe08a'); a(Q.k(0.72), 0, -2.9, 0, '#f0b63c'); }, [3, 9]],
  fuchs: ['Fuchs', function (a) { a(Q.r(5.4, 1.35, 0.6), 0, -3.9, 0, '#37a7ff'); [1, -1].forEach(function (s) { a(dr3(2.3, 2.7), s * 2.05, 3.3, -s * 12, '#d05a24'); }); a(Q.p([[-3.4, 2.3], [3.4, 2.3], [2.9, -0.8], [0, -3.9], [-2.9, -0.8]], 0.9), 0, 0.5, 0, '#ef7a35'); [1, -1].forEach(function (s) { a(Q.e(1.15, 1.85), s * 1.45, -0.9, s * 26, '#fff3e2'); }); a(Q.e(0.72, 1.5), 0, 2.0, 0, '#ffb27a'); [1, -1].forEach(function (s) { a(Q.k(0.66), s * 1.4, 1.3, 0, '#2d2a33'); }); a(Q.k(0.74), 0, -2.5, 0, '#2d2a33'); }, [2, 6]],
  dino: ['Dino', function (a) { a(Q.r(8.0, 1.12, 0.5), 0, -4.4, 0, '#8a6a4a'); a(Q.p([[-4.1, -0.2], [-0.6, -0.2], [-0.6, -2.7]], 0.4), 0, 0, 0, '#4fae6a'); [[-2.1, 0.9, 32], [-0.7, 1.4, 8]].forEach(function (p) { a(dr3(1.7, 1.6), p[0], p[1], p[2], '#ffb52e'); }); [-1.3, 1.0].forEach(function (x) { a(Q.r(1.35, 2.3, 0.5), x, -3.0, 0, '#4fae6a'); }); a(Q.r(1.6, 4.2, 0.75), 1.8, 1.0, -14, '#5cc27a'); a(Q.e(2.4, 1.95), -0.2, -1.3, 0, '#5cc27a'); a(Q.e(1.3, 1.1), 0.2, -1.8, 0, '#d7f2b8'); a(Q.e(1.6, 1.05), 2.5, 3.2, 0, '#6fd48c'); a(Q.k(0.62), 2.3, 3.5, 0, '#fdfdf7'); a(Q.k(1.1), -3.0, 3.7, 0, '#ffd23f'); }, [6, 10]],
  regenbogen: ['Regenbogen', function (a) { function halb(r) { var p = []; for (var i = 0; i <= 26; i++) { var w = Math.PI * i / 26; p.push([Math.cos(w) * r, Math.sin(w) * r]); } return Q.p(p, 0.2); } a(Q.k(1.0), -3.0, 4.0, 0, '#ffd23f'); a(Q.r(8.2, 1.3, 0.55), 0, -4.1, 0, '#67b04a'); [[4.1, '#e5483b'], [3.0, '#ffb52e'], [1.9, '#37b3e6']].forEach(function (q) { a(halb(q[0]), 0, -1.9, 0, q[1]); }); [1, -1].forEach(function (s) { a(Q.e(1.5, 0.85), s * 2.6, -2.3, 0, '#ffffff'); a(Q.k(0.9), s * 3.1, -1.5, 0, '#eef6ff'); }); a(Q.k(0.68), 0, -3.4, 0, '#ff8fc0'); a(Q.k(0.66), 2.9, 3.9, 0, '#c9b8ff'); }, [2, 1]],
  mond: ['Schlafmond', function (a) { a(Q.k(3.05), -0.2, 0, 0, '#ffe28a'); a(Q.k(0.85), -1.5, -1.2, 0, '#f0c45a'); a(Q.k(0.72), 1.1, -1.5, 0, '#f0c45a'); [1, -1].forEach(function (s) { a(Q.e(0.8, 0.56), -0.2 + s * 1.1, 0.5, 0, '#7a5a2a'); }); a(Q.e(0.9, 0.6), -0.2, -0.6, 0, '#ff9f8a'); a(Q.p([[-2.6, 0], [2.4, 0], [2.9, 3.0]], 0.5), -0.2, 1.7, 0, '#4a6fd0'); a(Q.r(5.2, 1.14, 0.5), -0.2, 1.7, 0, '#f7fbff'); a(Q.k(0.8), 2.8, 4.2, 0, '#f7fbff'); a(Q.s(0), -2.8, 3.6, 8, '#fff3b0'); a(Q.e(2.2, 0.95), -1.7, -3.7, 0, '#c9d6ff'); a(Q.e(1.9, 0.85), 1.5, -4.0, 0, '#e6ecff'); a(Q.k(0.64), 3.6, -1.4, 0, '#fff3b0'); }, [11, 7]],
  astronaut: ['Astronaut', function (a) { a(Q.k(1.1), 3.1, 4.0, 0, '#b06bf0'); a(Q.s(0), -3.0, 3.8, 12, '#ffe066'); [1, -1].forEach(function (s) { a(Q.r(1.35, 3.0, 0.6), s * 2.35, -2.0, s * 10, '#c9d1dc'); a(Q.r(1.5, 1.5, 0.4), s * 1.0, -4.1, 0, '#c9d1dc'); }); a(Q.r(4.0, 3.2, 0.9), 0, -2.2, 0, '#f2f4f8'); a(Q.k(2.4), 0, 1.5, 0, '#f2f4f8'); a(Q.e(1.8, 1.4), 0, 1.5, 0, '#2f4f86'); a(Q.e(0.85, 0.6), -0.6, 2.0, 22, '#8fd0f0'); a(Q.r(2.3, 1.35, 0.25), 0, -2.3, 0, '#ff8a3d'); a(Q.r(3.2, 1.12, 0.5), 0, -0.8, 0, '#8d98a8'); }, [11]],
  wappen: ['Ritterschild', function (a) { a(Q.r(7.6, 1.3, 0.35), 0, -3.9, 0, '#8a2f3a'); a(Q.p([[-3.5, 3.6], [3.5, 3.6], [3.5, 0], [0, -4.2], [-3.5, 0]], 0.7), 0, 0.5, 0, '#3c6fc0'); a(Q.p([[-2.6, 2.8], [2.6, 2.8], [2.6, 0.2], [0, -3.0], [-2.6, 0.2]], 0.5), 0, 0.5, 0, '#f5bd2e'); a(Q.r(1.35, 5.6, 0.2), 0, 0.6, 0, '#c8372d'); a(Q.r(5.0, 1.35, 0.2), 0, 1.5, 0, '#c8372d'); a(Q.k(1.0), 0, 1.5, 0, '#fff0c9'); [1, -1].forEach(function (s) { a(Q.k(0.66), s * 2.9, 3.4, 0, '#e3b552'); }); }, [8]],
  biene: ['Biene', function (a) { [1, -1].forEach(function (s) { a(Q.e(1.2, 2.1), -0.4 + s * 1.5, 2.6, -s * 32, '#c8ecff'); }); a(dr3(1.4, 1.6), -3.5, -0.6, 90, '#3a2c22'); a(Q.e(2.9, 2.1), -0.6, -0.6, 0, '#ffc928'); a(Q.r(1.12, 3.8, 0.5), -1.6, -0.6, 0, '#3a2c22'); a(Q.r(1.12, 3.9, 0.5), 0.2, -0.6, 0, '#3a2c22'); a(Q.k(1.6), 2.5, 0.2, 0, '#ffdc5e'); a(Q.k(0.66), 2.9, 0.7, 0, '#fdfdf7'); [0, 1].forEach(function (i) { a(Q.e(0.58, 1.1), 2.1 + i * 1.3, 2.2, -14 - i * 14, '#3a2c22'); }); a(Q.e(1.3, 0.62), 1.2, -3.6, 0, '#ff8fc0'); a(Q.e(1.3, 0.62), 3.0, -3.4, 20, '#ff8fc0'); a(Q.k(0.66), 2.1, -3.2, 0, '#ffe066'); }]
};
var BILDWELT = {katze: [1, 2], fisch: [9, 3], haus: [0, 2], blume: [2], falter: [6, 2], boot: [3], eule: [4, 6], krone: [8], rakete2: [11], tanne: [7], schneemann: [7], eistuete: [5, 1], pilz: [6, 2], biene: [2]};
function motivBauen(R, id, N) {
  var T = [], W0 = FELD.w, H0 = FELD.h; MOTIVE[id][1](function (f, x, y, grad, farbe) { var P = platteLegen(f, x, y, (grad || 0) * Math.PI / 180); P.farbe = farbe; P.lage = 0; T.forEach(function (Q2) { if (Q2.lage >= P.lage && ueberlappt(P, Q2, 0.06)) P.lage = Q2.lage + 1; }); T.push(P); });
  /* später im Spiel ist das Bild zusätzlich mit Latten vernagelt */
  var ges = T.reduce(function (s, P) { return s + clamp(Math.round(Math.abs(flaeche(P.poly)) / 3.2), 1, 4); }, 0), latten = clamp(Math.round((N - ges) / 2.6), 0, 7), v = 0;
  while (latten > 0 && v++ < 60) { var L0 = platteLegen({ a: rundPoly(rechteck(2.6 + R() * 2.6, 1.12), 0.3) }, (R() - 0.5) * 5.4, (R() - 0.5) * 7, (R() - 0.5) * 1.5); if (L0.poly.some(function (p) { return Math.abs(p[0]) > W0 / 2 || Math.abs(p[1]) > H0 / 2; })) continue; if (T.some(function (q) { return q.latte && ueberlappt(q, L0, 0.15); })) continue; L0.lage = 0; T.forEach(function (Q2) { if (Q2.lage >= L0.lage && ueberlappt(L0, Q2, 0.06)) L0.lage = Q2.lage + 1; }); if (L0.lage > 8) continue; L0.farbe = ['#b98450', '#a06a3a', '#c99a63'][Math.floor(R() * 3)]; L0.latte = 1; T.push(L0); latten--; }
  var gesamt = 0; T.forEach(function (P, ti) {
    var k = clamp(Math.round(Math.abs(flaeche(P.poly)) / 2.9 * clamp(N / 34, 0.8, 1.3)), 1, 4), drueber = T.slice(ti + 1).filter(function (Q2) { return Q2.lage > P.lage && Math.hypot(Q2.x - P.x, Q2.y - P.y) < Q2.rad + P.rad; });
    P.s = plaetze2(P, k, R, function (x, y) { for (var i = 0; i < drueber.length; i++) { var a = abstand(drueber[i], x, y); if (a > -0.12 && a < R2 + 0.04) return true; } return false; }); if (!P.s.length) P.s = plaetze2(P, 1, R); gesamt += P.s.length;
  });
  var zuviel = gesamt % 3, sch = 0; while (zuviel > 0 && sch++ < 400) { var t = T[Math.floor(R() * T.length)]; if (t.s.length > 1) { t.s.pop(); zuviel--; gesamt--; } }
  sch = 0; while (gesamt % 3 && sch++ < 60) { var pz = T[Math.floor(R() * T.length)], ns = plaetze2(pz, pz.s.length + 1, R); if (ns.length > pz.s.length) { pz.s = ns; gesamt++; } }
  var schr = [], teile = [], deckt = []; T.forEach(function (P, ti) { teile.push({ poly: P.poly, loch: P.loch, x: P.x, y: P.y, lage: P.lage, auf: -1, gr: Math.abs(flaeche(P.poly)), farbe: P.farbe, latte: P.latte }); deckt.push([]); P.s.forEach(function (s) { schr.push({ t: ti, x: s[0], y: s[1] }); }); });
  schr.forEach(function (s, si) { T.forEach(function (P, ti) { if (P.lage > T[s.t].lage && abstand(P, s.x, s.y) < R2 * 0.8) deckt[ti].push(si); }); });
  if (schr.length % 3) return null; return { teile: teile, schr: schr, deckt: deckt, muster: 'motiv' };
}

/* ═════════════════ Level-Plan ═════════════════ */
var WELTEN = [
  { id: 'werkstatt', sym: '🧰', name: 'Opas Werkstatt' }, { id: 'spielzeug', sym: '🧸', name: 'Spielzeugladen' },
  { id: 'garten', sym: '🌻', name: 'Gartenlaube' }, { id: 'hafen', sym: '⚓', name: 'Alter Hafen' },
  { id: 'uhrmacher', sym: '🕰️', name: 'Uhrmacher-Stube' }, { id: 'rummel', sym: '🎡', name: 'Rummelplatz' },
  { id: 'dschungel', sym: '🌴', name: 'Dschungel-Tempel' }, { id: 'eis', sym: '❄️', name: 'Eis-Labor' },
  { id: 'burg', sym: '🏰', name: 'Ritterburg' }, { id: 'meer', sym: '🐠', name: 'Tiefsee-Station' },
  { id: 'vulkan', sym: '🌋', name: 'Vulkan-Schmiede' }, { id: 'weltraum', sym: '🚀', name: 'Raumwerft' }
];
var JE_WELT = 20;
var FORM_LISTE = [['balken', 1], ['platte', 1], ['scheibe', 2], ['quadrat', 3], ['dreieck', 6], ['winkel', 8], ['sechseck', 10], ['ring', 12], ['tee', 16], ['kreuz', 20], ['herz', 23], ['stern', 27], ['zahnrad', 31], ['bogen', 36], ['blume', 41], ['rahmen', 48], ['pfeil', 54]];
function geraeteListe(boss) { return Object.keys(SW.PLAENE).filter(function (k) { return !SW.PLAENE[k].werk && !!SW.PLAENE[k].boss === !!boss; }); }
/* Endgegner: jede Welt hat ihren eigenen (letztes Level der Welt), in der Mitte kommt ein Gast aus der Welt gegenüber.
   So sind es zwölf verschiedene, bevor sich einer wiederholt. */
var BOSSE = ['bohrbulle', 'springteufel', 'spinne', 'krabbe', 'uhu', 'krake', 'eisenfaust', 'mammut', 'drache', 'saegehai', 'golem', 'dreiauge'];
function bossFuer(zehn) { var w = Math.floor(zehn / 2) % 12; return BOSSE[zehn % 2 ? w : (w + 6) % 12]; }
/* Geräte und Bilder: erst kommt jedes einmal dran, und wenn möglich das, was zur Welt passt */
var FOLGE = { g: ['auto', 'ente', 'kamera'], m: ['katze'] };
function folge(art, k) {
  var F = FOLGE[art], alle = art === 'g' ? geraeteListe(0) : Object.keys(MOTIVE), je = art === 'g' ? 6 : 2, wo = function (id) { return (art === 'g' ? SW.PLAENE[id].W : MOTIVE[id][2] || BILDWELT[id]) || []; };
  if (!F.topf) F.topf = alle.filter(function (x) { return F.indexOf(x) < 0; });
  while (F.length <= k) {
    var n = F.length, w = Math.floor(n / je) % WELTEN.length, R = zufall(n * 131 + 17), neulich = F.slice(-9); if (!F.topf.length) F.topf = alle.slice();
    var l = F.topf.filter(function (x) { return neulich.indexOf(x) < 0; }); if (!l.length) l = F.topf; var p = l.filter(function (x) { return wo(x).indexOf(w) >= 0; }), nimm;
    if (p.length) nimm = aus(p, R); else { var bw = -1; var alt = F.slice(-24), fr = l.filter(function (x) { return alt.indexOf(x) < 0; }); mische((fr.length ? fr : l).slice(), R).forEach(function (x) { var d = 99; wo(x).forEach(function (q) { d = Math.min(d, (q - w + 12) % 12); }); if (d > bw) { bw = d; nimm = x; } }); }
    F.topf.splice(F.topf.indexOf(nimm), 1); F.push(nimm);
  }
  return F[k];
}
function schonDa(k) { var id = folge('g', k), z = 0; for (var i = 0; i < k; i++) if (FOLGE.g[i] === id) z++; return z; }
function levelInfo(n) {
  var ww = Math.floor((n - 1) / JE_WELT), pos = (n - 1) % 10 + 1, boss = pos === 10, art = pos === 3 || pos === 5 || pos === 8 || boss ? '3d' : '2d';
  var neuArt = NEUES.filter(function (x) { return x.ab === n; })[0] || null;
  var zehn = Math.floor((n - 1) / 10), g3 = null, motiv = pos === 7 ? folge('m', zehn) : null, gk = zehn * 3 + (pos === 3 ? 0 : pos === 5 ? 1 : 2);
  /* Geräte, Endgegner und Bilder der Reihe nach – erst kommen alle einmal dran, dann gemischt von vorn */
  if (boss) g3 = bossFuer(zehn); else if (art === '3d') g3 = folge('g', gk);
  var lack = boss ? Math.floor(zehn / BOSSE.length) : g3 ? schonDa(gk) : 0;
  return { n: n, art: art, boss: boss, pos: pos, lack: lack, welt: ww % WELTEN.length, runde: Math.floor(ww / WELTEN.length), thema: WELTEN[ww % WELTEN.length], geraet: g3, motiv: motiv, neu: neuArt };
}
/* Wie viele Schrauben, Farben usw. – o.frei: freies Spiel mit eigenen Wünschen */
function vorgaben(n, frei0) {
  var i = levelInfo(n), auf = Math.min(1, n / 120), welle = [0.72, 0.82, 0.8, 0.92, 0.9, 0.84, 1.0, 1.0, 1.1, 1.34][i.pos - 1];
  var N = (15 + 45 * Math.pow(auf, 0.5) + Math.min(14, Math.max(0, n - 120) * 0.03)) * welle;
  var f = n < 3 ? 3 : n < 6 ? 4 : n < 14 ? 5 : n < 30 ? 6 : n < 70 ? 7 : 8;
  if (i.pos <= 2 && n > 12) f--; if (i.boss && n > 30) f = Math.min(9, f + 1);
  var pech = n <= 4 ? 0 : clamp((0.06 + 0.42 * Math.pow(auf, 0.6)) * [0.45, 0.7, 0.75, 0.95, 0.9, 0.7, 1.05, 1, 1.2, 1.4][i.pos - 1], 0, 0.82);
  if (frei0) { N = [18, 36, 60, 90][frei0.gr]; f = [4, 6, 8][frei0.st]; pech = [0.06, 0.35, 0.7][frei0.st]; i = { n: n, art: frei0.art, boss: false, pos: 1, welt: frei0.welt, runde: 0, thema: WELTEN[frei0.welt], geraet: frei0.geraet, motiv: frei0.motiv || null, neu: null, frei: frei0 }; }
  N = Math.max(9, Math.round(N / 3) * 3);
  return { i: i, N: N, farben: Math.min(f, Math.max(3, Math.floor(N / 3 * 0.7))), pech: pech, offen: f >= 8 ? 4 : n < 3 && !frei0 ? 2 : 3, platz: 5 };
}
/* Bauen in kleinen Happen (Generator), damit das nächste Level nebenbei entstehen kann, ohne dass das Spiel ruckelt */
function baue(n, frei0) { var g = baueG(n, frei0), r; do r = g.next(); while (!r.done); return r.value; }
function* baueG(n, frei0, nochmal) {
  var v = vorgaben(n, frei0), i = v.i, seed = (frei0 ? frei0.seed : n * 104729 + 77) + (nochmal || 0) * 7919, R = zufall(seed), L, best = null, g, vers, stufe = frei0 ? [20, 60, 140][frei0.st] : n;
  var formen = FORM_LISTE.filter(function (f) { return f[1] <= stufe; }).map(function (f) { return f[0]; });
  if (formen.length > 6) { var fest = ['balken', 'platte', 'balken']; formen = fest.concat(mische(formen.slice(2), R).slice(0, 4 + Math.floor(R() * 3))); var neuF = FORM_LISTE.filter(function (f) { return f[1] === n; })[0]; if (neuF && !frei0) formen.push(neuF[0], neuF[0]); }
  var alle = NEUES.filter(function (x) { return x.ab <= stufe && x.id !== 'motiv' && x.id !== 'boss' && !(i.art === '3d' && x.id === 'pendel'); }).map(function (x) { return x.id; }), was = alle.filter(function (x) { return x === 'gold'; });
  var rest = mische(alle.filter(function (x) { return x !== 'gold'; }), R), wieviel = i.neu || stufe < 14 ? 1 : i.boss ? 3 : 1 + Math.floor(R() * 2.4);
  if (i.neu) was = ['gold', i.neu.id]; else if (R() < 0.85) was = was.concat(rest.slice(0, wieviel));
  if (nochmal > 1) { i.motiv = null; was = []; }
  for (vers = 0; vers < (i.neu ? 12 : i.motiv ? 8 : 4) && (!best || (n > 150 && !frei0 && vers < 2 && best.ab > 0.25)); vers++) {
    if (i.art === '3d') g = geometrie3(R, { geraet: i.geraet, N: v.N, platten: Math.max(0, Math.round((v.N - SW.PLAENE[i.geraet].n * 2.1) / 2.4)) });
    else if (i.motiv) g = motivBauen(R, i.motiv, v.N); else g = geometrie2(R, { N: v.N, formen: formen, lagen: stufe < 3 ? 2 : stufe < 8 ? 3 : stufe < 20 ? 5 : stufe < 60 ? 6 : 8, gross: 0.6 - Math.min(0.3, v.N / 180), tiefe: stufe < 4 ? 0.4 : 1, maxS: 4, weit: clamp(0.52 + Math.sqrt(v.N) * 0.054, 0.68, 1.02) });
    if (!g || g.schr.length < 9) continue;
    L = { n: n, info: i, art: i.art, teile: g.teile, schr: g.schr, deckt: g.deckt, offen: v.offen, platz: v.platz, geraet: i.geraet, frei: frei0 || null, muster: g.muster, motiv: i.motiv || null, boss: i.boss ? { takt: n >= 20 ? Math.max(5, 8 - Math.floor(n / 50)) : 0, wehr: WEHR[i.geraet] || 'frost' } : null };
    if (was.length) sonder(L, R, was); L.rost = L.schr.some(function (s) { return s.rost; }); var spaet = i.neu && (i.neu.id === 'wechsel' || i.neu.id === 'magnet'); if (i.neu && !spaet && vers < 11 && !dabei(L, i.neu.id)) continue;
    var K = Math.min(v.farben, Math.floor(L.schr.length / 3)), k, anz = L.schr.length > 48 ? 3 : 5;
    L.offen = Math.min(v.offen, Math.max(2, K - 1)); if (L.sperreWunsch && L.offen >= 3 && L.schr.length >= 27) L.sperre = 2;
    for (k = 0; k < anz; k++) {
      yield 1; var h = clamp(v.pech + (R() - 0.5) * 0.4, 0, 1), pi = reihenfolge(L, R); if (!pi) break; L.schr.forEach(function (s) { delete s.wechsel; delete s.magnet; });
      if (!faerben(L, R, { pi: pi, farben: K, spaet: 0.1 + h * 0.62, maxAblage: 1 + Math.round(h * 3), weit: 1 + Math.round(h * 3) })) continue;
      if (!loesungPruefen(L, pi)) continue; farbTricks(L, R, was, pi); if (spaet && vers < 11 && !dabei(L, i.neu.id)) continue;
      if (v.pech > 0.05) yield* haerten(L, R, pi, v.pech, Math.round(clamp(8200 / L.schr.length, 90, 260)), seed + k * 13);
      var p = loesungPruefen(L, pi);
      var q = messe(L, seed + k * 17 + 3, 24).v, ab = Math.abs(q - v.pech) + (q > 0.93 ? 0.3 : 0);
      if (!best || ab < best.ab) best = { ab: ab, q: q, c: L.schr.map(function (s) { return s.c; }), tr: L.schr.map(function (s) { return [s.wechsel, s.magnet]; }), kisten: L.kisten.slice(), pi: pi, ablage: p.ablage, L: L };
      if (ab < 0.13) break;
    }
  }
  if (!best) { if ((nochmal || 0) < 6) return yield* baueG(n, frei0, (nochmal || 0) + 1); throw new Error('Level ' + n + ' ließ sich nicht bauen'); }
  L = best.L; L.schr.forEach(function (s, si) { s.c = best.c[si]; delete s.wechsel; delete s.magnet; if (best.tr[si][0] != null) s.wechsel = best.tr[si][0]; if (best.tr[si][1]) s.magnet = 1; }); L.kisten = best.kisten; L.weg = best.pi; L.pech = best.q; L.sollPech = v.pech; L.sonder = was;
  return L;
}
function dabei(L, id) {
  var f = { gold: 'gold', frage: 'frage', eis: 'eis', paar: 'paar', schloss: 'schluessel', klappe: 'klappe', turm: 'ueber', heiss: 'heiss', zahl: 'nr', rost: 'rost', wechsel: 'wechsel', magnet: 'magnet' }[id];
  if (f) return L.schr.some(function (s) { return s[f] != null; }); if (id === 'pendel') return L.teile.filter(function (t) { return t.pendel; }).length >= 2; if (id === 'seil') return L.teile.some(function (t) { return t.seil != null; }); return true;
}
/* was in diesem Level an Besonderheiten steckt (für die Karten im Spiel) */
function besonders(L) { return NEUES.filter(function (x) { return x.id === 'boss' ? !!L.boss : x.id === 'motiv' ? !!L.motiv : x.id === 'kiste' ? !!L.sperre : dabei(L, x.id) && x.id !== 'pendel' || (x.id === 'pendel' && L.teile.some(function (t) { return t.pendel; })); }).map(function (x) { return x.id; }); }
var merk = {}, imBau = null;
function ablage(n, L) { var k = Object.keys(merk); if (k.length > 6) delete merk[k[0]]; return (merk[n] = L); }
function level(n) {
  if (merk[n]) return merk[n];
  if (imBau && imBau.n === n) { var b = imBau, r; imBau = null; clearTimeout(b.t); do r = b.g.next(); while (!r.done); return ablage(n, r.value); }
  return ablage(n, baue(n));
}
/* nebenbei vorbereiten: immer nur ein paar Millisekunden am Stück */
function vorbauen(n) { if (merk[n]) return; if (re) { if (!(re.auf && re.auf.h && !re.auf.h.weg)) bestelle(n); } else vorSelbst(n); }
function vorSelbst(n) {
  if (merk[n] || (imBau && imBau.n === n)) return; if (imBau) clearTimeout(imBau.t);
  var b = imBau = { n: n, g: baueG(n), t: 0 };
  (function weiter() { b.t = setTimeout(function () { if (imBau !== b) return; var t0 = Date.now(), r; try { do r = b.g.next(); while (!r.done && Date.now() - t0 < 5); } catch (e) { imBau = null; return; } if (r.done) { imBau = null; ablage(n, r.value); } else weiter(); }, 24); })();
}

/* Level holen, ohne dass das Bild stehen bleibt: baut in Häppchen, fertig = Rückruf */
function hole(n, frei0, fertig) {
  if (!frei0 && merk[n]) { fertig(merk[n]); return null; } var h = { weg: false };
  if (re && !(imBau && imBau.n === n && !frei0)) bestelle(n, frei0, fertig, h); else holeSelbst(n, frei0, fertig, h);
  return h;
}
function holeSelbst(n, frei0, fertig, h) {
  var g; if (!frei0 && imBau && imBau.n === n) { g = imBau.g; clearTimeout(imBau.t); imBau = null; } else { if (imBau) { clearTimeout(imBau.t); imBau = null; } g = baueG(n, frei0); }
  (function weiter() { if (h.weg) return; var t0 = Date.now(), r; do r = g.next(); while (!r.done && Date.now() - t0 < 14); if (r.done) { if (!frei0) ablage(n, r.value); fertig(r.value); } else setTimeout(weiter, 0); })();
}
/* ── Nebenrechner (Worker): baut die Level neben dem Spiel her, damit nichts ruckelt und alles schneller da ist ──
   Er läuft mit demselben Kern, liefert also genau dieselben Level. Geht er auf einem Gerät nicht, baut das Spiel wie bisher selbst. */
var re = null;
function art() { return [baueG, haerten, messe, sonder, geometrie2, geometrie3, motivBauen].map(function (f) { return String(f).length; }).join('-') + '-' + Object.keys(SW.PLAENE).length; }
function rechnerSein() {
  var job = null, kan = new MessageChannel(), zeichen = 0;
  kan.port1.onmessage = function () {
    if (!job) return; var j = job, t0 = Date.now(), r;
    try { do r = j.g.next(); while (!r.done && Date.now() - t0 < 25); if (r.done) { job = null; self.postMessage({ id: j.id, L: r.value }); } else { kan.port2.postMessage(0); if (t0 - zeichen > 700) { zeichen = t0; self.postMessage({ lebt: j.id }); } } } catch (x) { if (job === j) job = null; self.postMessage({ id: j.id, fehler: 1 }); }
  };
  self.onmessage = function (e) { var d = e.data, lief = !!job; job = { id: d.id, g: baueG(d.n, d.frei) }; if (!lief) kan.port2.postMessage(0); };
  self.postMessage({ bereit: art() });
}
function rechnerAn(url) {
  if (re || !url || typeof Worker === 'undefined' || typeof MessageChannel === 'undefined') return; var r; try { r = { w: new Worker(url), auf: null, da: 0, id: 0 }; } catch (e) { return; } re = r;
  r.w.onerror = function (e) { if (e && e.preventDefault) e.preventDefault(); if (re === r) rechnerAus(); };
  r.w.onmessage = function (e) {
    var d = e.data, a = r.auf; if (re !== r) return; if (d.bereit) { if (d.bereit !== art()) rechnerAus(); else r.da = 1; return; }
    if (d.lebt) { if (a && a.h && a.id === d.lebt) wache(a, 1); return; } if (!a || a.id !== d.id) return; r.auf = null; clearTimeout(a.uhr); if (d.fehler) { selbst(a); return; }
    if (!a.frei) ablage(a.n, d.L); if (a.h && !a.h.weg) a.fertig(d.L);
  };
}
function rechnerAus() { var r = re, a = r && r.auf; re = null; if (!r) return; r.auf = null; try { r.w.terminate(); } catch (e) {} if (a) { clearTimeout(a.uhr); selbst(a); } }
function selbst(a) { if (a.h) { if (!a.h.weg) holeSelbst(a.n, a.frei, a.fertig, a.h); } else if (!a.frei) vorSelbst(a.n); }
function bestelle(n, frei0, fertig, h) {
  var a = re.auf; if (a && a.n === n && !a.frei && !frei0) { if (h) { a.h = h; a.fertig = fertig; wache(a); } return; } if (a) clearTimeout(a.uhr);
  a = re.auf = { id: ++re.id, n: n, frei: frei0 || null, fertig: fertig, h: h || null, uhr: 0 }; re.w.postMessage({ id: a.id, n: n, frei: a.frei }); if (h) wache(a);
}
/* meldet er sich nicht, baut das Spiel selbst – niemand wartet vergeblich */
function wache(a, lang) { clearTimeout(a.uhr); a.uhr = setTimeout(function () { var r = re; if (!r || r.auf !== a) return; if (r.da && !lang) { wache(a, 1); return; } if (r.da) { rechnerAus(); return; } r.auf = null; selbst(a); }, lang ? 5000 : 1200); }
/* Ein guter nächster Zug für den 💡-Tipp: ein paar schlaue Probespiele ab hier, das beste gewinnt */
function tipp(L, Z) {
  var R = zufall(Z.zug * 77 + 5), st = {}, i, b = -1, bw = -1;
  for (var v = 0; v < 70; v++) {
    var X = kopie(Z), erst = v < 45 ? wahl(L, X, R, 0.4 + R() * 0.7) : -1, n = 0; X.ende = 0;
    if (erst < 0) { var l = []; for (i = 0; i < L.schr.length; i++) if (frei(L, X, i) && passt(L, X, i)) l.push(i); if (!l.length) return { i: -1, sicher: 0 }; erst = aus(l, R); }
    nehmen(L, X, erst); while (!X.ende && n++ < 400) { i = wahl(L, X, R, 0.5 + R() * 0.5); if (i < 0) break; nehmen(L, X, i); }
    var s = st[erst] = st[erst] || { n: 0, s: 0 }; s.n++; s.s += X.ende === 'sieg' ? 1 : 0.4 * (1 - X.uebrig / L.schr.length);
  }
  for (i in st) { var w = st[i].s / st[i].n + Math.min(st[i].n, 6) * 0.01; if (w > bw) { bw = w; b = +i; } }
  return { i: b, sicher: bw };
}

SW.kern = { zufall: zufall, clamp: clamp, mische: mische, aus: aus, R2: R2, R3: R3, FELD: FELD, FORMEN: FORMEN, WELTEN: WELTEN, JE_WELT: JE_WELT, NEUES: NEUES,
  Bau: Bau, geometrie2: geometrie2, geometrie3: geometrie3, neu: neu, kopie: kopie, frei: frei, warum: warum, passt: passt, stand: stand, nehmen: nehmen, extraLoch: extraLoch, leeren: leeren, akku: akku, kisteFuer: kisteFuer,
  probe: probe, quote: quote, wahl: wahl, tipp: tipp, levelInfo: levelInfo, vorgaben: vorgaben, baue: baue, level: level, vorbauen: vorbauen, hole: hole, rechnerAn: rechnerAn, rechnerAus: rechnerAus, rechnerSein: rechnerSein, rechnerDa: function () { return !!(re && re.da); }, trifft: trifft, MOTIVE: MOTIVE, motivBauen: motivBauen, geraeteListe: geraeteListe, naechste: naechste, WEHR: WEHR, BOSSE: BOSSE, folge: folge, bossFuer: bossFuer, fb: fb, rostig: rostig, irgendFrei: irgendFrei, loesungPruefen: loesungPruefen, reihenfolge: reihenfolge, faerben: faerben, mMal: mMal, besonders: besonders };
})();
/* 🔩 Drehwurm – Teil 2: Baupläne der 3D-Geräte (19.12.2026)
   y zeigt nach oben, +z zum Spieler, Boden = 0. Alles aus Kästen, Zylindern, Kugeln und Dächern.
   auf: sitzt auf diesem Teil (das untere bleibt, bis das obere ab ist). zier = fest angebaute Zierde ohne Schrauben.
   boss: 1 = Endgegner (Reihenfolge: BOSSE im Kern), W = passende Welten (HEIMAT, unten). Keine Figur hebt den Arm. */
(function () {
'use strict';
var SW = window.Schraubwerk = window.Schraubwerk || {};
var PI = Math.PI;
function raeder(b, an, xs, y, z, r, d, nabe) {
  xs.forEach(function (x) { [1, -1].forEach(function (s) {
    var w = b.cyl(r, d, 'z', x, y, s * z, 'reifen', { auf: an, nur: [[0, 0, s]] });
    b.cyl(Math.max(0.36, r * 0.62), 0.14, 'z', x, y, s * (z + d / 2 + 0.07), nabe || 'chrom', { auf: w, nur: [[0, 0, s]], s: 1 });
  }); });
}
function auge(b, an, x, y, z, r, o) { b.zier(an, 'kug', [r, r, r * 0.6], x, y, z, 'weiss', o); b.zier(an, 'kug', [r * 0.52, r * 0.52, r * 0.4], x + (o && o.schiel || 0), y - r * 0.05, z + r * 0.42, 'schwarz', o); }

var P = {};
P.auto = { name: 'Flitzer', sym: '🚗', pal: { haupt: '#e8392f', zweit: '#ffcf33', akzent: '#2f7be6' }, bau: function (b) {
  var r = b.box(4.3, 0.5, 1.9, 0, 0.85, 0, 'dunkel'), k = b.box(4.6, 0.9, 2.1, 0, 1.52, 0, 'haupt', { auf: r, rund: 0.28 });
  var c = b.box(2.3, 0.85, 1.8, -0.25, 2.38, 0, 'glas', { auf: k, rund: 0.22 }); b.box(2.45, 0.24, 1.98, -0.25, 2.92, 0, 'zweit', { auf: c, rund: 0.11 });
  b.box(1.2, 0.2, 1.75, 1.62, 2.08, 0, 'zweit', { auf: k }); b.box(0.86, 0.2, 1.75, -1.84, 2.08, 0, 'zweit', { auf: k });
  [1, -1].forEach(function (s) { b.box(1.4, 0.72, 0.14, -0.2, 1.52, s * 1.13, 'akzent', { auf: k, nur: [[0, 0, s]] }); b.zier(k, 'kug', [0.12, 0.2, 0.2], 2.3, 1.6, s * 0.72, 'licht'); b.zier(k, 'kug', [0.08, 0.15, 0.15], -2.31, 1.6, s * 0.75, 'rot'); });
  b.box(0.3, 0.64, 2.2, 2.4, 0.92, 0, 'chrom', { auf: r, nur: [[1, 0, 0]] }); b.box(0.3, 0.64, 2.2, -2.4, 0.92, 0, 'chrom', { auf: r, nur: [[-1, 0, 0]] });
  raeder(b, r, [1.42, -1.42], 0.64, 1.22, 0.64, 0.42);
} };
P.ente = { name: 'Quietsche-Ente', sym: '🦆', pal: { haupt: '#ffd22e', zweit: '#ff8a1f', akzent: '#37a7ff' }, bau: function (b) {
  var s = b.box(3.6, 0.36, 2.6, 0, 0.5, 0, 'holz', { rund: 0.16 }), k = b.kug(1.75, 1.15, 1.3, -0.1, 1.72, 0, 'haupt', { auf: s });
  var h = b.kug(0.95, 0.95, 0.92, 0.95, 3.15, 0, 'haupt', { auf: k }); b.box(0.95, 0.34, 0.9, 2.22, 3.0, 0, 'zweit', { auf: h, rund: 0.16 });
  auge(b, h, 1.55, 3.42, 0.56, 0.2); b.zier(h, 'kug', [0.2, 0.2, 0.13], 1.55, 3.42, -0.56, 'weiss'); b.zier(h, 'kug', [0.1, 0.1, 0.09], 1.6, 3.41, -0.66, 'schwarz');
  [1, -1].forEach(function (v) { b.box(1.5, 0.92, 0.26, -0.3, 1.85, v * 1.36, 'zweit', { auf: k, rund: 0.13, nur: [[0, 0, v]] }); });
  b.keil(0.9, 0.8, 0.9, -1.85, 2.15, 0, 'haupt', { auf: k, dreh: [0, 0, 0.7] });
  b.cyl(0.62, 0.22, 'y', 0.95, 4.12, 0, 'akzent', { auf: h }); b.cyl(0.4, 0.5, 'y', 0.95, 4.48, 0, 'akzent', { auf: b.t.length - 1 });
  raeder(b, s, [1.15, -1.15], 0.42, 1.5, 0.44, 0.34, 'akzent');
} };
P.kamera = { name: 'Fotokamera', sym: '📷', pal: { haupt: '#37474f', zweit: '#c98f5a', akzent: '#e5443b' }, farben: ['zweit', 'akzent', 'chrom'], bau: function (b) {
  var k = b.box(4.4, 2.7, 1.5, 0, 1.7, 0, 'haupt', { rund: 0.26 }), o = b.box(4.0, 0.42, 1.25, 0, 3.22, 0, 'chrom', { auf: k });
  var l = b.cyl(1.12, 0.6, 'z', 0.25, 1.7, 1.06, 'chrom', { auf: k }), m = b.cyl(0.96, 0.55, 'z', 0.25, 1.7, 1.64, 'dunkel', { auf: l }), n = b.cyl(0.78, 0.3, 'z', 0.25, 1.7, 2.06, 'glas', { auf: m }); b.zier(m, 'cyl', [0.9, 0.2], 0.25, 1.7, 1.94, 'akzent', { achse: 'z' });
  b.box(1.1, 0.62, 1.0, 0.25, 3.72, 0.05, 'haupt', { auf: o, rund: 0.14 }); b.cyl(0.42, 0.34, 'y', -1.45, 3.6, 0, 'akzent', { auf: o }); b.cyl(0.4, 0.3, 'y', 1.55, 3.58, 0, 'chrom', { auf: o });
  b.box(0.86, 2.2, 0.2, -1.68, 1.68, 0.86, 'zweit', { auf: k }); b.box(0.74, 1.0, 0.2, 1.78, 1.2, 0.86, 'zweit', { auf: k }); b.box(0.8, 0.7, 0.24, 1.72, 2.5, 0.88, 'licht', { auf: k });
  b.box(3.0, 1.9, 0.18, 0, 1.65, -0.86, 'zweit', { auf: k });
  [1, -1].forEach(function (s) { b.box(0.22, 0.95, 0.95, s * 2.32, 2.1, 0, 'chrom', { auf: k }); });
} };
P.burg = { name: 'Ritterburg', sym: '🏰', pal: { haupt: '#b9b2a6', zweit: '#c43b32', akzent: '#f0b429' }, farben: ['holz', 'zweit', 'akzent'], bau: function (b) {
  var g = b.box(5.0, 0.4, 4.0, 0, 0.3, 0, 'gruen', { rund: 0.16 }), m = b.box(2.5, 2.5, 2.2, 0, 1.78, 0, 'haupt', { auf: g, rund: 0.08 });
  var t = b.box(2.2, 0.35, 1.9, 0, 3.22, 0, 'stein2', { auf: m, rund: 0.06 }); var d = b.box(1.2, 1.0, 1.1, 0, 3.92, 0, 'haupt', { auf: t, rund: 0.06 }); b.keil(1.6, 0.9, 1.4, 0, 4.88, 0, 'zweit', { auf: d });
  [[1.75, 1.3], [-1.75, 1.3], [1.75, -1.3], [-1.75, -1.3]].forEach(function (q) { var a = b.cyl(0.62, 2.9, 'y', q[0], 1.95, q[1], 'haupt', { auf: g }), k = b.cyl(0.76, 0.32, 'y', q[0], 3.58, q[1], 'stein2', { auf: a }); b.cyl(0.72, 1.0, 'y', q[0], 4.26, q[1], 'zweit', { auf: k, oben: 0.08, s: 1 }); });
  var tor = b.box(1.15, 1.35, 0.18, 0, 1.2, 1.22, 'holz', { auf: m }); b.box(0.7, 0.34 + 0.35, 0.16, 0, 1.15, 1.42, 'akzent', { auf: tor, s: 1 });
  b.box(1.0, 0.8, 0.16, 0, 2.5, 1.2, 'zweit', { auf: m, s: 1 });
  [1, -1].forEach(function (s) { b.box(0.18, 1.2, 1.2, s * 1.36, 1.5, 0, 'holz', { auf: m }); });
} };
P.roboter = { name: 'Blechbert', sym: '🤖', pal: { haupt: '#35b3c9', zweit: '#f28c28', akzent: '#f5d547' }, bau: function (b) {
  var f = [1, -1].map(function (s) { return b.box(0.95, 0.42, 1.3, s * 0.68, 0.31, 0.12, 'zweit', { rund: 0.14 }); }), l = [1, -1].map(function (s, i) { return b.cyl(0.38, 0.8, 'y', s * 0.68, 0.92, 0, 'chrom', { auf: f[i] }); });
  var k = b.box(2.6, 2.1, 1.7, 0, 2.35, 0, 'haupt', { auf: l[0], rund: 0.24 }), p = b.box(1.75, 1.25, 0.2, 0, 2.45, 0.98, 'akzent', { auf: k }); b.cyl(0.42, 0.2, 'z', 0.3, 2.5, 1.2, 'rot', { auf: p });
  var h = b.cyl(0.4, 0.3, 'y', 0, 3.52, 0, 'chrom', { auf: k }), c = b.box(1.8, 1.3, 1.45, 0, 4.28, 0, 'haupt', { auf: h, rund: 0.26 });
  auge(b, c, 0.42, 4.42, 0.74, 0.24); auge(b, c, -0.42, 4.42, 0.74, 0.24); b.zier(c, 'box', [0.7, 0.1, 0.06], 0, 3.92, 0.74, 'dunkel');
  b.cyl(0.36, 0.5, 'y', 0, 5.12, 0, 'zweit', { auf: c, oben: 0.34 });
  [1, -1].forEach(function (s) {
    b.cyl(0.4, 0.24, 'x', s * 1.02, 4.28, 0, 'akzent', { auf: c, nur: [[s, 0, 0]] });
    var a = b.kug(0.46, 0.46, 0.46, s * 1.6, 3.0, 0, 'chrom', { auf: k }), u = b.box(0.62, 1.25, 0.72, s * 1.68, 2.05, 0, 'haupt', { auf: a, rund: 0.18 }); b.box(0.8, 0.5, 0.85, s * 1.68, 1.2, 0.05, 'zweit', { auf: u, rund: 0.16 });
  });
  b.box(1.5, 1.4, 0.4, 0, 2.5, -1.06, 'zweit', { auf: k, rund: 0.14 });
} };
P.rakete = { name: 'Mondrakete', sym: '🚀', pal: { haupt: '#f4f1ea', zweit: '#e33b4a', akzent: '#2d6fd2' }, farben: ['zweit', 'akzent'], bau: function (b) {
  var d = b.cyl(0.8, 0.55, 'y', 0, 0.4, 0, 'dunkel', { oben: 0.55 }), u = b.cyl(1.05, 1.5, 'y', 0, 1.44, 0, 'haupt', { auf: d }), r = b.cyl(1.1, 0.26, 'y', 0, 2.33, 0, 'zweit', { auf: u }), m = b.cyl(1.0, 1.2, 'y', 0, 3.07, 0, 'haupt', { auf: r });
  b.cyl(1.0, 1.35, 'y', 0, 4.36, 0, 'zweit', { auf: m, oben: 0.36 });
  b.zier(m, 'cyl', [0.42, 0.12], 0, 3.2, 0.98, 'chrom', { achse: 'z' }); b.zier(m, 'kug', [0.31, 0.31, 0.1], 0, 3.2, 1.02, 'glas');
  [0, 1, 2, 3].forEach(function (i) { var w = i * PI / 2 + PI / 4, x = Math.cos(w), z = -Math.sin(w), f = b.box(1.1, 1.3, 0.26, x * 1.5, 1.0, z * 1.5, 'zweit', { auf: u, dreh: [0, w, 0], rund: 0.12 }); b.box(0.68, 0.85, 0.42, x * 2.2, 0.75, z * 2.2, 'akzent', { auf: f, dreh: [0, w, 0], rund: 0.12 }); });
  [1, -1].forEach(function (s) { var t = b.cyl(0.4, 1.4, 'y', s * 1.42, 2.0, 0, 'chrom', { auf: u }); b.cyl(0.4, 0.5, 'y', s * 1.42, 2.95, 0, 'akzent', { auf: t, oben: 0.33 }); });
  b.box(0.85, 1.0, 0.16, 0, 1.45, 1.1, 'akzent', { auf: u }); b.box(0.85, 1.0, 0.16, 0, 1.45, -1.1, 'akzent', { auf: u });
} };
P.radio = { name: 'Küchenradio', sym: '📻', pal: { haupt: '#3aa69b', zweit: '#f3e3c3', akzent: '#e8643c' }, farben: ['holz', 'akzent', 'zweit'], bau: function (b) {
  var f = [1, -1].map(function (s) { return b.box(0.7, 0.3, 1.5, s * 1.6, 0.2, 0, 'dunkel', { rund: 0.1 }); });
  var k = b.box(4.8, 2.7, 1.6, 0, 1.72, 0, 'haupt', { auf: f[0], rund: 0.34 }), p = b.box(4.3, 2.2, 0.2, 0, 1.72, 0.92, 'zweit', { auf: k, rund: 0.1 });
  var l = b.cyl(0.95, 0.24, 'z', -1.05, 1.75, 1.14, 'dunkel', { auf: p }); b.cyl(0.5, 0.2, 'z', -1.05, 1.75, 1.36, 'chrom', { auf: l });
  var s = b.box(1.7, 0.72, 0.18, 1.1, 2.32, 1.12, 'licht', { auf: p }); b.zier(s, 'box', [0.05, 0.5, 0.04], 1.3, 2.32, 1.23, 'rot');
  [0.6, 1.6].forEach(function (x) { b.cyl(0.42, 0.34, 'z', x, 1.22, 1.2, 'akzent', { auf: p }); });
  var g = [1, -1].map(function (q) { return b.box(0.42, 0.7, 0.75, q * 1.6, 3.4, 0, 'chrom', { auf: k, rund: 0.1 }); }); b.box(3.8, 0.4, 0.8, 0, 3.92, 0, 'holz', { auf: g[0], rund: 0.16 });
  b.cyl(0.36, 0.3, 'y', 0.3, 3.2, 0, 'akzent', { auf: k }); b.box(3.6, 1.8, 0.2, 0, 1.7, -0.92, 'holz', { auf: k });
  [1, -1].forEach(function (q) { b.box(0.2, 1.5, 1.0, q * 2.52, 1.7, 0, 'akzent', { auf: k }); });
} };
P.leuchtturm = { name: 'Leuchtturm', sym: '🗼', pal: { haupt: '#f5f2ec', zweit: '#d8342f', akzent: '#2c86c9' }, farben: ['akzent', 'holz', 'zweit'], bau: function (b) {
  var i = b.cyl(2.3, 0.55, 'y', 0, 0.35, 0, 'stein2', { oben: 1.95 }), a = b.cyl(1.25, 1.0, 'y', 0, 1.14, 0, 'haupt', { auf: i, oben: 1.16 }), c = b.cyl(1.15, 1.0, 'y', 0, 2.16, 0, 'zweit', { auf: a, oben: 1.05 }), d = b.cyl(1.04, 1.0, 'y', 0, 3.18, 0, 'haupt', { auf: c, oben: 0.95 });
  var e = b.cyl(1.35, 0.28, 'y', 0, 3.84, 0, 'dunkel', { auf: d }), l = b.cyl(0.8, 0.95, 'y', 0, 4.47, 0, 'licht', { auf: e }); var h = b.cyl(1.1, 0.85, 'y', 0, 5.38, 0, 'zweit', { auf: l, oben: 0.3 }); b.zier(h, 'kug', [0.2, 0.2, 0.2], 0, 5.9, 0, 'gold');
  var t = b.box(0.8, 1.0, 0.3, 0, 1.1, 1.22, 'holz', { auf: a, nur: [[0, 0, 1]] });
  [[0, 2.2, 1.1], [0, 3.2, 1.0], [0, 2.2, -1.1], [0, 3.2, -1.0], [0, 1.1, -1.2]].forEach(function (q) { b.box(0.78, 0.74, 0.28, q[0], q[1], q[2], 'akzent', { auf: q[1] < 1.5 ? a : q[1] < 3 ? c : d, nur: [[0, 0, q[2] > 0 ? 1 : -1]] }); });
  [1, -1].forEach(function (s) { var k = b.box(0.28, 1.5, 0.9, s * 1.22, 2.2, 0, 'chrom', { auf: c, nur: [[s, 0, 0]] }); b.box(0.2, 0.8, 0.8, s * 1.48, 2.2, 0, 'gold', { auf: k, nur: [[s, 0, 0]] }); });
  var hs = b.box(1.0, 0.8, 0.9, 1.35, 1.02, 1.0, 'haupt', { auf: i, rund: 0.08, dreh: [0, -0.6, 0] }); b.keil(1.25, 0.6, 1.1, 1.35, 1.74, 1.0, 'akzent', { auf: hs, dreh: [0, -0.6, 0] });
  b.box(1.1, 0.62, 0.64, -1.4, 0.94, 1.0, 'holz', { auf: i, rund: 0.1, dreh: [0, 0.6, 0] });
} };
P.traktor = { name: 'Traktor', sym: '🚜', pal: { haupt: '#3f9b3a', zweit: '#ffd21f', akzent: '#d9412b' }, bau: function (b) {
  var r = b.box(4.0, 0.5, 1.0, 0, 1.1, 0, 'dunkel'), m = b.box(2.1, 1.0, 1.15, 1.1, 1.88, 0, 'haupt', { auf: r, rund: 0.18 }); b.box(1.9, 0.2, 1.0, 1.1, 2.5, 0, 'zweit', { auf: m }); b.box(0.2, 0.86, 1.0, 2.26, 1.86, 0, 'chrom', { auf: m });
  b.cyl(0.36, 0.95, 'y', 1.7, 3.05, 0, 'dunkel', { auf: b.t.length - 2 });
  var s = b.box(1.5, 0.9, 1.3, -1.0, 1.82, 0, 'akzent', { auf: r, rund: 0.14 }), k = b.box(1.35, 1.1, 1.2, -1.0, 2.85, 0, 'glas', { auf: s, rund: 0.12 }); b.box(1.8, 0.24, 1.7, -1.0, 3.55, 0, 'haupt', { auf: k });
  [1, -1].forEach(function (v) {
    var w = b.cyl(1.05, 0.5, 'z', -1.15, 1.07, v * 1.1, 'reifen', { auf: r, nur: [[0, 0, v]] }), n = b.cyl(0.72, 0.16, 'z', -1.15, 1.07, v * 1.43, 'zweit', { auf: w, nur: [[0, 0, v]] }); b.cyl(0.36, 0.14, 'z', -1.15, 1.07, v * 1.58, 'akzent', { auf: n, nur: [[0, 0, v]], s: 1 });
    var x = b.cyl(0.62, 0.4, 'z', 1.55, 0.64, v * 1.0, 'reifen', { auf: r, nur: [[0, 0, v]] }); b.cyl(0.42, 0.16, 'z', 1.55, 0.64, v * 1.28, 'zweit', { auf: x, nur: [[0, 0, v]], s: 1 });
    b.box(1.9, 0.18, 0.78, -1.15, 2.26, v * 1.1, 'haupt', { auf: s });
    b.zier(m, 'kug', [0.1, 0.17, 0.17], 2.15, 2.15, v * 0.72, 'licht');
  });
  b.box(0.66, 0.68, 0.9, -2.2, 1.15, 0, 'chrom', { auf: r, nur: [[-1, 0, 0], [0, 1, 0]] });
} };
P.geschenk = { name: 'Riesen-Geschenk', sym: '🎁', pal: { haupt: '#c8365f', zweit: '#f7e2a8', akzent: '#39a864' }, bau: function (b) {
  var k = b.box(3.4, 2.5, 3.4, 0, 1.4, 0, 'haupt', { rund: 0.14 }), d = b.box(3.7, 0.66, 3.7, 0, 3.02, 0, 'akzent', { auf: k, rund: 0.14 });
  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (q) { var x = q[0], z = q[1], s = b.box(x ? 0.2 : 0.9, 2.2, x ? 0.9 : 0.2, x * 1.83, 1.34, z * 1.83, 'zweit', { auf: k, nur: [[x, 0, z]] }); b.box(x ? 0.16 : 0.75, 0.7, x ? 0.75 : 0.16, x * 2.04, 1.34, z * 2.04, 'gold', { auf: s, nur: [[x, 0, z]], s: 1 }); });
  var a = b.box(3.5, 0.18, 0.9, 0, 3.46, 0, 'zweit', { auf: d }), c = b.box(0.9, 0.18, 3.5, 0, 3.66, 0, 'zweit', { auf: a });
  [1, -1].forEach(function (s) { b.kug(0.78, 0.5, 0.6, s * 0.82, 4.25, 0, 'zweit', { auf: c, dreh: [0, 0, s * 0.35] }); }); b.kug(0.48, 0.48, 0.48, 0, 4.2, 0, 'gold', { auf: c });
} };
P.flugzeug = { name: 'Doppeldecker', sym: '🛩️', pal: { haupt: '#e0542f', zweit: '#f6e7c8', akzent: '#2a7ab8' }, bau: function (b) {
  var r = b.cyl(0.78, 3.4, 'x', -0.1, 1.7, 0, 'haupt'), n = b.cyl(0.88, 0.5, 'x', 1.88, 1.7, 0, 'chrom', { auf: r }), p = b.cyl(0.42, 0.36, 'x', 2.34, 1.7, 0, 'zweit', { auf: n });
  b.box(0.16, 2.6, 0.64, 2.62, 1.7, 0, 'holz', { auf: p, rund: 0.08 });
  var u = b.box(1.3, 0.2, 5.0, 0.5, 1.25, 0, 'zweit', { auf: r, rund: 0.1 }), o = b.box(1.3, 0.2, 5.0, 0.5, 3.05, 0, 'zweit', { auf: u, rund: 0.1 });
  [1, -1].forEach(function (s) { b.box(0.66, 1.6, 0.3, 0.5, 2.15, s * 1.75, 'holz', { auf: u, nur: [[0, 0, s], [1, 0, 0]] }); b.box(0.9, 0.16, 0.9, 0.5, 3.26, s * 1.7, 'akzent', { auf: o }); b.cyl(0.46, 0.3, 'z', 0.7, 0.48, s * 0.8, 'reifen', { auf: r, nur: [[0, 0, s]] }); });
  var h = b.cyl(0.6, 1.5, 'x', -2.3, 1.78, 0, 'haupt', { auf: r, oben: 0.78 }); b.box(0.9, 0.18, 3.1, -2.6, 1.95, 0, 'akzent', { auf: h, rund: 0.09 }); b.box(0.9, 1.05, 0.22, -2.65, 2.65, 0, 'akzent', { auf: b.t.length - 1, rund: 0.1 });
  b.box(0.9, 0.5, 0.8, -0.85, 2.5, 0, 'glas', { auf: r, rund: 0.16 });
} };
P.schiff = { name: 'Dampfer', sym: '🚢', pal: { haupt: '#1f4e79', zweit: '#f4f1ea', akzent: '#d6392f' }, farben: ['akzent', 'holz', 'zweit'], bau: function (b) {
  var r = b.box(4.4, 1.1, 2.0, -0.1, 0.85, 0, 'haupt', { rund: 0.3 }); b.keil(2.0, 1.1, 1.05, 2.55, 0.85, 0, 'haupt', { auf: r, dreh: [PI / 2, 0, -PI / 2] });
  var d = b.box(4.5, 0.24, 2.2, -0.1, 1.55, 0, 'holz', { auf: r }), a = b.box(3.1, 0.85, 1.6, -0.4, 2.12, 0, 'zweit', { auf: d, rund: 0.1 }), c = b.box(2.3, 0.75, 1.35, -0.2, 2.96, 0, 'zweit', { auf: a, rund: 0.1 }), e = b.box(1.0, 0.72, 1.15, 0.5, 3.74, 0, 'akzent', { auf: c, rund: 0.1 });
  [-0.95, -0.1].forEach(function (x, i) { var k = b.cyl(0.38, 1.1, 'y', x, 3.9, 0, 'akzent', { auf: c }); b.cyl(0.42, 0.3, 'y', x, 4.62, 0, 'dunkel', { auf: k }); });
  [1, -1].forEach(function (s) { [-1.4, 0.0, 1.35].forEach(function (x) { b.cyl(0.4, 0.2, 'z', x, 0.95, s * 1.1, 'chrom', { auf: r, nur: [[0, 0, s]], s: 1 }); }); b.box(1.2, 0.64, 0.4, -0.9, 2.15, s * 1.02, 'akzent', { auf: a, rund: 0.14, nur: [[0, 0, s]] }); b.box(0.9, 0.66, 0.16, 0.5, 2.15, s * 0.9, 'glas', { auf: a, nur: [[0, 0, s]] }); });
  b.box(0.7, 0.4, 1.0, 1.7, 1.9, 0, 'gold', { auf: d, rund: 0.1 }); b.zier(e, 'box', [0.06, 0.34, 0.8], 1.02, 3.8, 0, 'glas');
  b.box(0.24, 0.8, 1.5, -2.42, 0.95, 0, 'chrom', { auf: r, nur: [[-1, 0, 0]] });
} };
P.wecker = { name: 'Wecker', sym: '⏰', pal: { haupt: '#e2463c', zweit: '#fff4df', akzent: '#2fa7a0' }, bau: function (b) {
  var f = [1, -1].map(function (s) { return b.cyl(0.34, 0.8, 'y', s * 1.0, 0.45, 0, 'chrom', { dreh: [0, 0, s * 0.25] }); }), k = b.cyl(1.85, 1.2, 'z', 0, 2.35, 0, 'haupt', { auf: f[0] });
  var z = b.cyl(1.55, 0.22, 'z', 0, 2.35, 0.73, 'zweit', { auf: k }); [0, 3, 6, 9].forEach(function (i) { var w = i / 12 * PI * 2; b.zier(z, 'box', [0.1, 0.1, 0.05], Math.sin(w) * 1.38, 2.35 + Math.cos(w) * 1.38, 0.86, 'dunkel'); });
  var m = b.cyl(0.5, 0.22, 'z', 0, 2.35, 0.97, 'gold', { auf: z }); b.box(0.7, 1.1, 0.14, 0, 3.05, 0.94, 'dunkel', { auf: z, rund: 0.07, s: 1 }); b.box(1.0, 0.7, 0.14, 0.95, 2.35, 0.94, 'dunkel', { auf: z, rund: 0.07, s: 1 });
  [1, -1].forEach(function (s) { var g = b.kug(0.78, 0.62, 0.7, s * 0.98, 4.2, 0, 'chrom', { auf: k, dreh: [0, 0, -s * 0.45] }); b.cyl(0.36, 0.22, 'y', s * 1.27, 4.82, 0, 'akzent', { auf: g, dreh: [0, 0, -s * 0.45], s: 1 }); });
  b.box(0.66, 0.7, 0.8, 0, 4.4, 0, 'akzent', { auf: k, rund: 0.12, nur: [[0, 1, 0]] });
  var h = b.cyl(1.4, 0.2, 'z', 0, 2.35, -0.72, 'akzent', { auf: k, nur: [[0, 0, -1]] }); [0.55, -0.55].forEach(function (x) { b.cyl(0.4, 0.26, 'z', x, 2.35, -0.96, 'gold', { auf: h, nur: [[0, 0, -1]] }); });
} };
P.haus = { name: 'Landhaus', sym: '🏡', pal: { haupt: '#f2d6a2', zweit: '#b8452f', akzent: '#3d7fb5' }, farben: ['holz', 'akzent'], bau: function (b) {
  var g = b.box(4.8, 0.34, 4.0, 0, 0.25, 0, 'gruen', { rund: 0.14 }), w = b.box(3.2, 2.0, 2.6, 0, 1.44, 0, 'haupt', { auf: g, rund: 0.06 }), d = b.keil(4.0, 1.7, 3.0, 0, 3.3, 0, 'zweit', { auf: w });
  b.box(0.75, 1.15, 0.75, 1.15, 3.9, -0.5, 'stein2', { auf: d, rund: 0.06, nur: [[0, 1, 0], [0, 0, 1], [1, 0, 0]] });
  var t = b.box(0.9, 1.35, 0.2, 0, 1.15, 1.41, 'holz', { auf: w }); b.zier(t, 'kug', [0.06, 0.06, 0.06], 0.3, 1.1, 1.54, 'gold');
  [1, -1].forEach(function (s) { var f = b.box(0.85, 0.85, 0.16, s * 1.05, 1.55, 1.39, 'glas', { auf: w }); b.box(0.85, 0.85, 0.16, s * 0.8, 1.55, -1.39, 'akzent', { auf: w }); b.box(0.18, 1.1, 1.3, s * 1.7, 1.5, 0, 'akzent', { auf: w }); });
  var v = b.box(1.5, 0.24, 1.0, 0, 0.54, 1.92, 'holz', { auf: g, rund: 0.06 });
  var b1 = b.cyl(0.34, 0.8, 'y', -1.9, 0.82, 1.45, 'holz', { auf: g }); b.kug(0.62, 0.7, 0.62, -1.9, 1.85, 1.45, 'gruen2', { auf: b1 });
  b.box(1.0, 0.55, 0.7, 1.75, 0.7, 1.5, 'zweit', { auf: g, rund: 0.1 });
} };
P.ufo = { name: 'Ufo', sym: '🛸', pal: { haupt: '#8f7be0', zweit: '#46d6b4', akzent: '#ff5fa2' }, bau: function (b) {
  var f = [0, 1, 2].map(function (i) { var w = i / 3 * PI * 2 + PI / 6; return b.cyl(0.34, 0.85, 'y', Math.cos(w) * 1.3, 0.45, Math.sin(w) * 1.3, 'chrom', {}); });
  var u = b.cyl(1.3, 0.5, 'y', 0, 1.15, 0, 'dunkel', { auf: f[0], oben: 2.2 }), t = b.cyl(2.45, 0.42, 'y', 0, 1.62, 0, 'haupt', { auf: u }), o = b.cyl(2.2, 0.5, 'y', 0, 2.1, 0, 'haupt', { auf: t, oben: 1.3 });
  for (var i = 0; i < 6; i++) { var w = i / 6 * PI * 2; b.kug(0.44, 0.44, 0.44, Math.cos(w) * 2.45, 1.64, Math.sin(w) * 2.45, i % 2 ? 'zweit' : 'akzent', { auf: t, s: 1 }); }
  var k = b.kug(1.15, 1.15, 1.15, 0, 2.6, 0, 'glas', { auf: o }); b.cyl(0.5, 0.26, 'y', 0, 3.82, 0, 'akzent', { auf: k }); b.kug(0.44, 0.44, 0.44, 0, 4.25, 0, 'gold', { auf: b.t.length - 1 });
  auge(b, k, 0.4, 2.95, 0.98, 0.22); auge(b, k, -0.4, 2.95, 0.98, 0.22);
} };
P.tresor = { name: 'Panzerschrank', sym: '🔐', pal: { haupt: '#4c5a67', zweit: '#8b9aa8', akzent: '#e0a92e' }, farben: ['zweit', 'chrom', 'akzent'], bau: function (b) {
  var f = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(function (q) { return b.cyl(0.42, 0.4, 'y', q[0] * 1.35, 0.22, q[1] * 1.0, 'dunkel'); });
  var k = b.box(3.8, 4.0, 2.8, 0, 2.42, 0, 'haupt', { auf: f[0], rund: 0.18 }), t = b.box(3.2, 3.4, 0.36, 0, 2.42, 1.6, 'zweit', { auf: k, rund: 0.12 }), p = b.box(2.2, 2.2, 0.2, 0.1, 2.42, 1.9, 'haupt', { auf: t });
  var r = b.cyl(0.85, 0.26, 'z', 0.1, 2.5, 2.14, 'akzent', { auf: p }); b.cyl(0.42, 0.3, 'z', 0.1, 2.5, 2.42, 'chrom', { auf: r });
  [1, -1].forEach(function (s) { b.box(0.66, 1.0, 0.3, -1.4, 2.42 + s * 1.05, 1.92, 'chrom', { auf: t, rund: 0.1 }); var w = b.box(0.22, 3.2, 2.2, s * 2.02, 2.42, 0, 'zweit', { auf: k }); b.box(0.2, 1.2, 1.2, s * 2.25, 2.42, 0, 'akzent', { auf: w }); });
  b.box(0.66, 1.5, 0.24, 1.42, 2.42, 1.92, 'akzent', { auf: t, rund: 0.1 });
  var d = b.box(3.2, 0.26, 2.2, 0, 4.58, 0, 'zweit', { auf: k }); b.box(1.6, 0.2, 1.2, 0, 4.82, 0, 'akzent', { auf: d }); b.box(2.8, 3.0, 0.22, 0, 2.42, -1.54, 'zweit', { auf: k });
} };
P.kaefer = { name: 'Marienkäfer', sym: '🐞', pal: { haupt: '#e0322c', zweit: '#2b2b33', akzent: '#ffcf4a' }, farben: ['akzent', 'haupt'], bau: function (b) {
  var u = b.kug(1.9, 0.8, 1.5, -0.2, 1.1, 0, 'schwarz'), h = b.kug(0.85, 0.72, 0.85, 1.85, 1.35, 0, 'schwarz', { auf: u });
  auge(b, h, 2.3, 1.72, 0.48, 0.22); b.zier(h, 'kug', [0.22, 0.22, 0.14], 2.3, 1.72, -0.48, 'weiss'); b.zier(h, 'kug', [0.11, 0.11, 0.1], 2.36, 1.71, -0.6, 'schwarz');
  [1, -1].forEach(function (s) {
    var f = b.kug(1.85, 1.05, 0.95, -0.35, 1.75, s * 0.78, 'haupt', { auf: u, dreh: [s * 0.28, 0, 0], s: 2 });
    [[-1.15, 2.42, 0.85], [0.35, 2.55, 0.8]].forEach(function (q) { b.cyl(0.4, 0.22, 'y', q[0], q[1] + 0.08, s * q[2], 'schwarz', { auf: f, dreh: [s * 0.35, 0, q[0] < 0 ? 0.3 : -0.15], s: 1 }); });
    [-1.2, 0, 1.15].forEach(function (x) { var l = b.box(0.66, 0.4, 0.95, x, 0.62, s * 1.9, 'schwarz', { auf: u, rund: 0.16, nur: [[0, 1, 0], [0, 0, s]] }); b.box(0.7, 0.34, 0.8, x, 0.28, s * 2.74, 'akzent', { auf: l, rund: 0.14 }); });
    b.cyl(0.34, 0.5, 'y', 2.0, 2.2, s * 0.3, 'akzent', { auf: h, dreh: [s * 0.3, 0, -0.2], s: 1 });
  });
} };
P.truhe = { name: 'Schatztruhe', sym: '🪙', pal: { haupt: '#8a5427', zweit: '#e2b13c', akzent: '#b5332b' }, farben: ['zweit', 'akzent', 'holz'], bau: function (b) {
  var k = b.box(4.2, 1.9, 2.6, 0, 1.1, 0, 'holz', { rund: 0.08 }), g = b.box(3.6, 0.5, 2.0, 0, 2.2, 0, 'gold', { auf: k, rund: 0.2 }), d = b.cyl(1.32, 4.2, 'x', 0, 2.42, 0, 'holz', { auf: g });
  [1.5, 0, -1.5].forEach(function (x, i) { var r = b.cyl(1.42, 0.8, 'x', x, 2.42, 0, i === 1 ? 'akzent' : 'zweit', { auf: d, s: 3 }); b.box(0.8, 1.6, 0.2, x, 1.0, 1.41, i === 1 ? 'akzent' : 'zweit', { auf: k }); });
  var s = b.box(1.0, 0.95, 0.24, 0, 1.75, 1.64, 'gold', { auf: b.t.length - 3, rund: 0.1 }); b.cyl(0.38, 0.2, 'z', 0, 1.7, 1.88, 'dunkel', { auf: s, s: 1 });
  [1, -1].forEach(function (q) { b.box(0.2, 1.2, 1.4, q * 2.21, 1.15, 0, 'zweit', { auf: k }); b.box(0.24, 0.66, 0.9, q * 2.44, 1.3, 0, 'dunkel', { auf: b.t.length - 1 }); });
} };
P.hund = { name: 'Schraub-Dackel', sym: '🐶', pal: { haupt: '#a8672f', zweit: '#e9b877', akzent: '#d93a4a' }, bau: function (b) {
  var r = b.box(3.4, 1.2, 1.3, -0.3, 1.55, 0, 'haupt', { rund: 0.5 });
  [[1.0, 1], [1.0, -1], [-1.6, 1], [-1.6, -1]].forEach(function (q) { var l = b.box(0.68, 0.85, 0.62, q[0], 0.74, q[1] * 0.5, 'haupt', { auf: r, rund: 0.2, nur: [[0, 0, q[1]], [1, 0, 0], [-1, 0, 0]] }); b.box(0.95, 0.36, 0.68, q[0] + 0.16, 0.2, q[1] * 0.62, 'zweit', { auf: l, rund: 0.16, nur: [[0, 0, q[1]], [0, 1, 0], [1, 0, 0]] }); });
  var h = b.cyl(0.52, 0.6, 'y', 1.45, 2.2, 0, 'akzent', { auf: r, dreh: [0, 0, -0.4] }), k = b.kug(0.85, 0.78, 0.74, 1.95, 2.95, 0, 'haupt', { auf: h }), s = b.box(1.2, 0.64, 0.74, 3.0, 2.72, 0, 'zweit', { auf: k, rund: 0.26 }); b.zier(s, 'kug', [0.26, 0.24, 0.28], 3.62, 2.95, 0, 'schwarz');
  auge(b, k, 2.35, 3.35, 0.5, 0.18); b.zier(k, 'kug', [0.18, 0.18, 0.12], 2.35, 3.35, -0.5, 'weiss'); b.zier(k, 'kug', [0.09, 0.09, 0.08], 2.4, 3.34, -0.6, 'schwarz');
  [1, -1].forEach(function (v) { b.box(0.72, 1.25, 0.26, 1.65, 2.75, v * 0.84, 'dunkelholz', { auf: k, rund: 0.13, nur: [[0, 0, v]] }); });
  b.cyl(0.38, 1.0, 'x', -2.4, 2.1, 0, 'haupt', { auf: r, dreh: [0, 0, -0.5], s: 1, nur: [[-1, 0, 0], [0, 1, 0]] }); b.box(1.9, 0.22, 1.5, -0.4, 2.26, 0, 'akzent', { auf: r, rund: 0.1 }); b.box(1.0, 0.2, 0.9, -0.4, 2.48, 0, 'gold', { auf: b.t.length - 1 });
} };
P.karussell = { name: 'Karussell', sym: '🎠', pal: { haupt: '#ef5a87', zweit: '#fff1d6', akzent: '#3fb6c9' }, farben: ['akzent', 'gold', 'zweit'], bau: function (b) {
  var g = b.cyl(2.5, 0.4, 'y', 0, 0.3, 0, 'haupt'), o = b.cyl(2.25, 0.24, 'y', 0, 0.63, 0, 'zweit', { auf: g }), s = b.cyl(0.7, 2.4, 'y', 0, 1.96, 0, 'gold', { auf: o }), d = b.cyl(2.45, 0.36, 'y', 0, 3.35, 0, 'zweit', { auf: s }), e = b.cyl(2.3, 1.1, 'y', 0, 4.1, 0, 'haupt', { auf: d, oben: 0.5 }); b.kug(0.48, 0.48, 0.48, 0, 5.0, 0, 'gold', { auf: e });
  for (var i = 0; i < 4; i++) { var w = i * PI / 2 + PI / 4, x = Math.cos(w) * 1.55, z = Math.sin(w) * 1.55, st = b.cyl(0.3, 0.6, 'y', x, 1.05, z, 'chrom', { auf: o, nur: [[Math.cos(w), 0, Math.sin(w)]] }), k = b.box(1.3, 0.68, 0.68, x, 1.62, z, i % 2 ? 'akzent' : 'zweit', { auf: st, rund: 0.22, dreh: [0, -w + PI / 2, 0] }), dx = -Math.sin(w), dz = Math.cos(w); b.box(0.64, 0.75, 0.64, x + dx * 0.6, 2.2, z + dz * 0.55, i % 2 ? 'akzent' : 'zweit', { auf: k, rund: 0.18, dreh: [0, -w + PI / 2, 0], nur: [[0, 1, 0], [x, 0, z].map(function (q) { return q / 1.55; })] }); }
  for (i = 0; i < 4; i++) { w = i * PI / 2; b.box(1.1, 0.7, 0.2, Math.cos(w) * 2.5, 3.35, Math.sin(w) * 2.5, i % 2 ? 'gold' : 'akzent', { auf: d, rund: 0.09, dreh: [0, PI / 2 - w, 0], nur: [[Math.cos(w), 0, Math.sin(w)]] }); }
} };
P.uboot = { name: 'U-Boot', sym: '🌊', pal: { haupt: '#f2b01e', zweit: '#d8442e', akzent: '#2b7fb8' }, bau: function (b) {
  var r = b.cyl(1.15, 3.0, 'x', 0, 1.6, 0, 'haupt'), v = b.kug(0.9, 1.12, 1.12, 1.6, 1.6, 0, 'haupt', { auf: r }), h = b.cyl(0.55, 1.0, 'x', -2.0, 1.6, 0, 'zweit', { auf: r, oben: 1.1 });
  var t = b.box(1.5, 0.9, 1.0, 0.1, 3.05, 0, 'zweit', { auf: r, rund: 0.22 }); b.cyl(0.36, 1.0, 'y', -0.2, 3.95, 0, 'chrom', { auf: t }); b.box(0.8, 0.44, 0.66, 0.02, 4.6, 0, 'chrom', { auf: b.t.length - 1, rund: 0.14 });
  [1, -1].forEach(function (s) { [-0.85, 0.55].forEach(function (x) { var f = b.cyl(0.55, 0.26, 'z', x, 1.75, s * 1.16, 'chrom', { auf: r, nur: [[0, 0, s]] }); b.cyl(0.36, 0.14, 'z', x, 1.75, s * 1.34, 'glas', { auf: f, nur: [[0, 0, s]], s: 1 }); }); b.box(1.2, 0.24, 0.9, -0.2, 0.95, s * 1.6, 'akzent', { auf: r, rund: 0.1, nur: [[0, 1, 0], [0, 0, s]] }); });
  var p = b.cyl(0.4, 0.3, 'x', -2.62, 1.6, 0, 'gold', { auf: h }); b.box(0.16, 2.0, 0.66, -2.86, 1.6, 0, 'chrom', { auf: p, rund: 0.08 }); b.box(0.8, 1.55, 0.22, -2.0, 2.78, 0, 'akzent', { auf: h, rund: 0.1 });
  b.cyl(0.5, 0.3, 'x', 2.5, 1.7, 0, 'licht', { auf: v });
} };
P.muehle = { name: 'Windmühle', sym: '🌾', pal: { haupt: '#f0e2c8', zweit: '#9a4a2c', akzent: '#3a8fb7' }, farben: ['holz', 'akzent'], bau: function (b) {
  var g = b.cyl(2.2, 0.36, 'y', 0, 0.26, 0, 'gruen'), a = b.cyl(1.4, 1.5, 'y', 0, 1.2, 0, 'haupt', { auf: g, oben: 1.15 }), c = b.cyl(1.15, 1.3, 'y', 0, 2.62, 0, 'haupt', { auf: a, oben: 0.95 }), d = b.cyl(1.15, 1.0, 'y', 0, 3.8, 0, 'zweit', { auf: c, oben: 0.4 });
  var n = b.cyl(0.5, 0.7, 'z', 0, 3.1, 1.25, 'dunkel', { auf: c }), k = b.cyl(0.46, 0.3, 'z', 0, 3.1, 2.0, 'gold', { auf: n });
  [0, 1, 2, 3].forEach(function (i) { var w = i * PI / 2 + PI / 4, x = Math.cos(w), y = Math.sin(w), f = b.box(1.7, 0.72, 0.14, x * 1.3, 3.1 + y * 1.3, 1.78, 'holz', { auf: n, dreh: [0, 0, w], rund: 0.06 }); b.box(0.8, 0.66, 0.12, x * 1.65, 3.1 + y * 1.65, 1.95, i % 2 ? 'akzent' : 'zweit', { auf: f, dreh: [0, 0, w], rund: 0.05, s: 1 }); });
  b.box(0.85, 1.15, 0.36, 0, 1.05, 1.3, 'holz', { auf: a, nur: [[0, 0, 1]] }); [1, -1].forEach(function (s) { b.box(0.3, 0.8, 0.85, s * 1.25, 1.5, 0, 'akzent', { auf: a, nur: [[s, 0, 0]] }); b.box(0.28, 0.7, 0.72, s * 1.05, 2.7, 0, 'akzent', { auf: c, nur: [[s, 0, 0]] }); });
  b.box(0.85, 1.0, 0.34, 0, 1.25, -1.28, 'akzent', { auf: a, nur: [[0, 0, -1]] });
} };
P.laster = { name: 'Schwerlaster', sym: '🚛', pal: { haupt: '#4f6b3a', zweit: '#c9b27c', akzent: '#e07b28' }, farben: ['zweit', 'akzent'], bau: function (b) {
  var r = b.box(5.2, 0.45, 1.5, 0, 1.0, 0, 'dunkel'), f = b.box(1.5, 1.5, 2.1, 1.8, 2.0, 0, 'haupt', { auf: r, rund: 0.2 }), d = b.box(1.3, 0.22, 1.9, 1.8, 2.9, 0, 'zweit', { auf: f }); b.box(0.9, 0.2, 0.9, 1.8, 3.12, 0, 'akzent', { auf: d });
  b.box(0.2, 0.7, 1.7, 2.64, 2.3, 0, 'glas', { auf: f }); b.box(0.3, 0.66, 2.2, 2.68, 1.2, 0, 'chrom', { auf: r, nur: [[1, 0, 0]] });
  var l = b.box(3.4, 0.35, 2.1, -0.8, 1.45, 0, 'haupt', { auf: r }), w = b.box(1.2, 0.5, 1.3, -0.8, 1.9, 0, 'chrom', { auf: l });
  var k = b.box(3.2, 1.5, 1.9, -0.85, 2.95, 0, 'haupt', { auf: w, rund: 0.1 });
  [0.42, -0.42].forEach(function (y) { [0.6, 0, -0.6].forEach(function (z) { b.zier(k, 'cyl', [0.24, 0.3], 0.78, 2.95 + y * 0.8, z, 'schwarz', { achse: 'x' }); }); });
  b.box(2.6, 0.2, 1.4, -0.85, 3.82, 0, 'zweit', { auf: k });
  [1, -1].forEach(function (s) { b.box(2.7, 1.1, 0.18, -0.85, 2.95, s * 1.06, 'zweit', { auf: k, nur: [[0, 0, s]] }); b.box(0.85, 0.75, 0.18, 1.75, 1.8, s * 1.15, 'zweit', { auf: f, nur: [[0, 0, s]] }); b.zier(f, 'kug', [0.1, 0.17, 0.17], 2.56, 1.65, s * 0.8, 'licht'); });
  b.box(0.2, 1.1, 1.5, -2.55, 2.95, 0, 'akzent', { auf: k });
  raeder(b, r, [1.75, -0.35, -1.75], 0.62, 1.0, 0.62, 0.42, 'zweit');
} };


/* ═════════ Geräte, die sich jedes Mal neu zusammenwürfeln ═════════ */
P.wuerfel = { name: 'Panzerwürfel', sym: '🧊', pal: { haupt: '#3d4654', zweit: '#f2a52b', akzent: '#26b3a6' }, farben: ['zweit', 'akzent', 'chrom'], bau: function (b, R) {
  var k = b.box(3.0, 3.0, 3.0, 0, 1.95, 0, 'haupt', { rund: 0.22 });
  [[0, 1], [0, -1], [1, 0], [-1, 0], [0, 0]].forEach(function (q, i) {
    var ob = i === 4, geteilt = R() < 0.6, f = ['zweit', 'akzent', 'gold', 'holz', 'chrom'];
    function pl(w, h, u, v, t, farbe, auf) { var d = 1.5 + 0.1 + t; return ob ? b.box(w, 0.16, h, u, 1.95 + d, v, farbe, { auf: auf, nur: [[0, 1, 0]] }) : q[1] ? b.box(w, h, 0.16, u, 1.95 + v, q[1] * d, farbe, { auf: auf, nur: [[0, 0, q[1]]] }) : b.box(0.16, h, w, q[0] * d, 1.95 + v, u, farbe, { auf: auf, nur: [[q[0], 0, 0]] }); }
    if (geteilt) { var sc = R() < 0.5, a = pl(sc ? 1.3 : 2.7, sc ? 2.7 : 1.3, sc ? -0.7 : 0, sc ? 0 : 0.7, 0, f[i % 2], k), c = pl(sc ? 1.3 : 2.7, sc ? 2.7 : 1.3, sc ? 0.7 : 0, sc ? 0 : -0.7, 0, f[(i + 1) % 2], k); pl(sc ? 2.3 : 1.1, sc ? 1.1 : 2.3, 0, (R() - 0.5) * 0.6, 0.28, f[2 + Math.floor(R() * 3)], R() < 0.5 ? a : c); }
    else { a = pl(2.7, 2.7, 0, 0, 0, f[i % 2], k); c = pl(1.9, 1.9, (R() - 0.5) * 0.5, (R() - 0.5) * 0.5, 0.28, f[(i + 1) % 2], a); if (R() < 0.7) pl(1.1, 1.1, (R() - 0.5) * 0.5, (R() - 0.5) * 0.5, 0.56, f[2 + Math.floor(R() * 3)], c); }
  });
} };
P.schalttafel = { name: 'Schalttafel', sym: '🎛️', pal: { haupt: '#51606f', zweit: '#e9dcc0', akzent: '#d9503f' }, farben: ['zweit', 'akzent', 'holz'], bau: function (b, R) {
  var f = b.box(3.4, 0.4, 2.2, 0, 0.3, 0, 'dunkel', { rund: 0.14 }), k = b.box(4.8, 4.2, 0.5, 0, 2.65, 0, 'haupt', { auf: f, rund: 0.16 }), fa = ['zweit', 'akzent', 'gold', 'holz', 'chrom', 'gruen'];
  [1, -1].forEach(function (s) { for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) {
    var x = (i - 0.5) * 2.25, y = 2.65 + (j - 0.5) * 2.0, c = Math.floor(R() * fa.length), a = b.box(2.05, 1.8, 0.16, x, y, s * 0.35, fa[c], { auf: k, nur: [[0, 0, s]] });
    if (R() < 0.75) { var e = R() < 0.5 ? b.cyl(0.72, 0.2, 'z', x, y, s * 0.64, fa[(c + 1) % 6], { auf: a, nur: [[0, 0, s]] }) : b.box(1.2 + R() * 0.7, 0.95 + R() * 0.6, 0.16, x, y, s * 0.63, fa[(c + 2) % 6], { auf: a, nur: [[0, 0, s]] }); if (R() < 0.45) b.cyl(0.42, 0.24, 'z', x, y, s * 0.92, fa[(c + 3) % 6], { auf: e, nur: [[0, 0, s]], s: 1 }); }
  } b.box(1.1, 1.1, 0.16, 0, 2.65, s * 0.64, 'gold', { auf: k, nur: [[0, 0, s]] }); });
  b.box(3.0, 0.2, 0.75, 0, 4.88, 0, 'akzent', { auf: k });
} };
P.totem = { name: 'Wackelturm', sym: '🗿', pal: { haupt: '#8a6bd1', zweit: '#f4b942', akzent: '#3fb59b' }, farben: ['zweit', 'akzent'], bau: function (b, R) {
  var fa = ['haupt', 'zweit', 'akzent', 'holz', 'gold', 'weiss'], y = 0.02, an = -1, c = Math.floor(R() * 6); for (var i = 0; i < 5; i++) {
    var art = Math.floor(R() * 3), w = [2.5, 2.2, 1.9, 1.7, 1.4][i] * (0.88 + R() * 0.2), h = 0.85 + R() * 0.35, o = { auf: an }; c = (c + 1 + Math.floor(R() * 2)) % 6;
    if (art === 0) an = b.box(w * 1.7, h, w * 1.5, 0, y + h / 2, 0, fa[c], Object.assign(o, { rund: 0.2, dreh: [0, (R() - 0.5) * 0.9, 0] })); else if (art === 1) an = b.cyl(w * 0.95, h, 'y', 0, y + h / 2, 0, fa[c], o); else an = b.cyl(w * 1.0, h, 'y', 0, y + h / 2, 0, fa[c], Object.assign(o, { oben: w * 0.7 }));
    y += h + 0.02; if (R() < 0.75 && i < 4) { var z = R() * TAU(), q = w * (art === 0 ? 1.02 : 1.05); [0, PI].forEach(function (d) { b.box(0.9, 0.7, 0.3, Math.cos(z + d) * q, y - h / 2, Math.sin(z + d) * q, fa[(c + 2) % 6], { auf: an, dreh: [0, PI / 2 - z - d, 0], nur: [[Math.cos(z + d), 0, Math.sin(z + d)]] }); }); }
  } b.kug(0.6, 0.6, 0.6, 0, y + 0.45, 0, 'gold', { auf: an });
} };
function TAU() { return PI * 2; }

/* ═════════ Endgegner ═════════ */
function blick(b, an, x, y, z, r, farbe) { [1, -1].forEach(function (s) { b.zier(an, 'kug', [r, r, r * 0.55], s * x, y, z, 'weiss'); b.zier(an, 'kug', [r * 0.55, r * 0.55, r * 0.4], s * x * 0.94, y - r * 0.1, z + r * 0.38, farbe || 'schwarz'); b.zier(an, 'box', [r * 2.1, r * 0.36, r * 0.5], s * x, y + r * 1.02, z + r * 0.2, 'dunkel', { dreh: [0, 0, s * 0.42] }); }); }
P.krake = { boss: 1, name: 'Krake Knacknuss', sym: '🐙', pal: { haupt: '#b8409a', zweit: '#f59ac2', akzent: '#ffd14a' }, farben: ['zweit', 'akzent', 'chrom'], bau: function (b) {
  var r = b.cyl(1.55, 0.7, 'y', 0, 1.1, 0, 'zweit', { oben: 1.25 }), k = b.kug(1.85, 1.75, 1.7, 0, 3.05, 0, 'haupt', { auf: r }); blick(b, k, 0.66, 3.25, 1.5, 0.42); b.zier(k, 'box', [0.9, 0.14, 0.12], 0, 2.35, 1.55, 'dunkel');
  for (var i = 0; i < 8; i++) { var w = i * PI / 4 + PI / 8, x = Math.cos(w), z = -Math.sin(w), a = b.box(1.4, 0.62, 0.8, x * 1.95, 0.86, z * 1.95, 'haupt', { auf: r, dreh: [0, w, -0.28], rund: 0.26 }); b.box(1.3, 0.46, 0.72, x * 2.86, 0.44, z * 2.86, 'zweit', { auf: a, dreh: [0, w, 0.1], rund: 0.22 }); }
  var h = b.cyl(0.95, 0.24, 'y', 0, 4.82, 0, 'dunkel', { auf: k }), g = b.cyl(0.66, 0.75, 'y', 0, 5.3, 0, 'dunkel', { auf: h }); b.zier(h, 'cyl', [0.7, 0.16], 0, 4.98, 0, 'akzent');
  [1, -1].forEach(function (s) { b.cyl(0.5, 0.26, 'x', s * 1.85, 3.1, 0, 'akzent', { auf: k, nur: [[s, 0, 0]] }); }); b.box(1.5, 1.1, 0.26, 0, 3.1, -1.68, 'akzent', { auf: k });
} };
P.eisenfaust = { boss: 1, name: 'Eisenfaust', sym: '🦍', pal: { haupt: '#4b5868', zweit: '#e0483b', akzent: '#f2b632' }, farben: ['zweit', 'akzent', 'chrom'], bau: function (b) {
  var f = [1, -1].map(function (s) { return b.box(1.05, 1.0, 1.3, s * 0.85, 0.55, 0, 'dunkel', { rund: 0.2 }); }), k = b.box(3.0, 2.1, 1.8, 0, 2.2, 0, 'haupt', { auf: f[0], rund: 0.34 }), p = b.box(2.0, 1.2, 0.26, 0, 2.35, 1.02, 'zweit', { auf: k }); b.cyl(0.46, 0.22, 'z', 0, 2.35, 1.26, 'licht', { auf: p });
  b.box(1.7, 0.6, 0.24, 0, 1.42, 1.0, 'akzent', { auf: k });
  var h = b.box(1.7, 1.25, 1.35, 0, 3.95, 0.25, 'haupt', { auf: k, rund: 0.3 }); blick(b, h, 0.42, 4.2, 0.92, 0.25, 'rot'); b.box(1.3, 0.64, 0.4, 0, 3.6, 1.05, 'chrom', { auf: h, rund: 0.14 }); b.box(1.2, 0.24, 1.0, 0, 4.7, 0.2, 'zweit', { auf: h });
  [1, -1].forEach(function (s) { var a = b.kug(0.72, 0.72, 0.72, s * 1.95, 3.0, 0, 'akzent', { auf: k }), u = b.box(0.95, 1.4, 1.0, s * 2.2, 1.95, 0.1, 'haupt', { auf: a, rund: 0.26 }), q = b.box(1.35, 1.1, 1.5, s * 2.25, 0.6, 0.25, 'zweit', { auf: u, rund: 0.3 }); b.box(0.9, 0.66, 0.2, s * 2.25, 0.65, 1.1, 'chrom', { auf: q }); });
  var r = b.box(2.0, 1.5, 0.5, 0, 2.5, -1.1, 'dunkel', { auf: k, rund: 0.16 }); [1, -1].forEach(function (s) { b.cyl(0.4, 1.3, 'y', s * 0.55, 3.5, -1.2, 'chrom', { auf: r }); });
} };
P.drache = { boss: 1, name: 'Drache Nietzahn', sym: '🐲', pal: { haupt: '#2f9a55', zweit: '#f2c14a', akzent: '#e0562d' }, farben: ['zweit', 'akzent'], bau: function (b) {
  var k = b.kug(1.5, 1.45, 1.9, 0, 2.0, -0.2, 'haupt'); [[0.95, 0.9], [-0.95, 0.9], [0.95, -1.2], [-0.95, -1.2]].forEach(function (q) { var l = b.box(0.85, 1.0, 0.95, q[0] * 1.15, 0.75, q[1], 'haupt', { auf: k, rund: 0.22, nur: [[q[0] > 0 ? 1 : -1, 0, 0], [0, 0, 1]] }); b.box(1.0, 0.36, 1.25, q[0] * 1.2, 0.2, q[1] + 0.2, 'zweit', { auf: l, rund: 0.14 }); });
  b.box(1.3, 1.3, 0.3, 0, 1.8, 1.65, 'zweit', { auf: k, rund: 0.13, dreh: [-0.15, 0, 0] });
  var n = b.cyl(0.72, 1.3, 'y', 0, 3.5, 0.75, 'haupt', { auf: k, oben: 0.6, dreh: [0.3, 0, 0] }), h = b.box(1.5, 1.1, 1.4, 0, 4.45, 1.1, 'haupt', { auf: n, rund: 0.34 }); blick(b, h, 0.46, 4.78, 1.72, 0.27); var m = b.box(1.15, 0.66, 0.9, 0, 4.15, 2.15, 'zweit', { auf: h, rund: 0.22 }); [1, -1].forEach(function (s) { b.zier(m, 'kug', [0.08, 0.08, 0.05], s * 0.25, 4.3, 2.6, 'dunkel'); b.cyl(0.36, 0.75, 'y', s * 0.48, 5.25, 0.75, 'akzent', { auf: h, oben: 0.12, dreh: [-0.3, 0, 0] }); });
  [1, -1].forEach(function (s) { var f = b.box(1.9, 0.24, 1.6, s * 2.1, 2.95, -0.5, 'akzent', { auf: k, dreh: [0, s * 0.25, s * 0.32], rund: 0.11 }); b.box(1.1, 0.2, 1.0, s * 2.15, 3.2, -0.5, 'zweit', { auf: f, dreh: [0, s * 0.25, s * 0.32], rund: 0.09 }); });
  var s1 = b.kug(0.85, 0.8, 0.9, 0, 1.5, -2.3, 'haupt', { auf: k }), s2 = b.kug(0.6, 0.58, 0.7, 0, 1.15, -3.3, 'haupt', { auf: s1 }); b.keil(1.0, 0.9, 0.5, 0, 1.9, -3.75, 'akzent', { auf: s2 }); b.box(0.7, 0.55, 1.0, 0, 3.5, -1.0, 'zweit', { auf: k, rund: 0.16 });
} };
P.spinne = { boss: 1, name: 'Spinne Achtbein', sym: '🕷️', pal: { haupt: '#5a3b8c', zweit: '#9de04a', akzent: '#ff8a2b' }, farben: ['zweit', 'akzent', 'chrom'], bau: function (b) {
  var k = b.kug(1.15, 0.9, 1.15, 0, 1.7, 0.7, 'haupt'), h = b.kug(1.65, 1.5, 1.75, 0, 2.35, -1.5, 'haupt', { auf: k }); blick(b, k, 0.42, 2.0, 1.62, 0.3, 'rot'); [1, -1].forEach(function (s) { b.zier(k, 'kug', [0.14, 0.14, 0.1], s * 0.82, 2.1, 1.45, 'licht'); b.zier(k, 'box', [0.16, 0.42, 0.16], s * 0.2, 1.12, 1.72, 'weiss', { dreh: [0, 0, s * 0.2] }); });
  b.box(1.3, 0.22, 1.5, 0, 3.86, -1.5, 'zweit', { auf: h, rund: 0.1 }); b.cyl(0.5, 0.24, 'y', 0, 4.1, -1.5, 'akzent', { auf: b.t.length - 1 }); b.cyl(0.85, 0.26, 'z', 0, 2.35, -3.2, 'akzent', { auf: h });
  [1, -1].forEach(function (s) { b.box(0.26, 1.1, 1.1, s * 1.62, 2.4, -1.5, 'zweit', { auf: h, rund: 0.12 }); [1.5, 0.75, -0.1, -0.95].forEach(function (z, i) { var w = (0.62 - i * 0.42) * s, a = b.box(1.7, 0.5, 0.68, s * 1.75, 1.85, z * 1.15, 'haupt', { auf: k, dreh: [0, w, s * 0.3], rund: 0.2 }); b.box(0.7, 1.7, 0.66, s * 2.75, 1.15, z * 1.5 + (1.5 - i) * 0.28, i % 2 ? 'zweit' : 'akzent', { auf: a, dreh: [0, w, s * 0.2], rund: 0.2 }); }); });
} };
P.saegehai = { boss: 1, name: 'Sägehai', sym: '🦈', pal: { haupt: '#5b7d9a', zweit: '#e6edf2', akzent: '#ff9a2e' }, lacke: [{ haupt: '#46586c', zweit: '#d9e1e8', akzent: '#e5483b' }, { haupt: '#3d8796', zweit: '#f3efe2', akzent: '#ffc23a' }], farben: ['zweit', 'akzent', 'chrom'], bau: function (b) {
  var f = b.box(3.2, 0.4, 2.0, 0, 0.3, 0, 'dunkel', { rund: 0.14 }), st = b.cyl(0.6, 0.8, 'y', 0, 0.92, 0, 'chrom', { auf: f }), k = b.cyl(1.3, 2.6, 'x', 0, 2.55, 0, 'haupt', { auf: st }), h = b.kug(1.4, 1.22, 1.22, 1.55, 2.6, 0, 'haupt', { auf: k });
  [1, -1].forEach(function (s) { b.zier(h, 'kug', [0.3, 0.3, 0.16], 2.1, 3.0, s * 0.95, 'weiss'); b.zier(h, 'kug', [0.15, 0.15, 0.12], 2.18, 2.98, s * 1.08, 'schwarz'); b.zier(h, 'box', [0.62, 0.12, 0.2], 2.05, 3.32, s * 0.95, 'dunkel', { dreh: [0, 0, -0.35] }); });
  var m = b.box(1.4, 0.4, 1.5, 2.1, 1.6, 0, 'zweit', { auf: h, rund: 0.16 }); [0, 1, 2, 3].forEach(function (i) { b.zier(m, 'keil', [0.26, 0.3, 0.2], 2.72, 1.95, -0.54 + i * 0.36, 'weiss'); });
  var sg = b.cyl(0.95, 0.2, 'z', 3.35, 2.7, 0, 'chrom', { auf: h }); for (var i = 0; i < 10; i++) { var w = i * PI / 5; b.zier(sg, 'box', [0.28, 0.28, 0.14], 3.35 + Math.cos(w) * 0.98, 2.7 + Math.sin(w) * 0.98, 0, 'chrom', { dreh: [0, 0, w + 0.5] }); } [1, -1].forEach(function (s) { b.cyl(0.42, 0.2, 'z', 3.35, 2.7, s * 0.22, 'akzent', { auf: sg, nur: [[0, 0, s]] }); });
  b.keil(1.5, 1.4, 0.36, -0.1, 4.45, 0, 'haupt', { auf: k }); var t1 = b.cyl(0.72, 1.4, 'x', -1.95, 2.6, 0, 'haupt', { auf: k, oben: 1.2 }); b.box(0.9, 2.5, 0.3, -2.95, 2.8, 0, 'akzent', { auf: t1, rund: 0.14 });
  [1, -1].forEach(function (s) { b.box(1.2, 0.24, 1.4, 0.1, 2.0, s * 1.8, 'akzent', { auf: k, dreh: [s * 0.35, 0, 0], rund: 0.11 }); [0.7, -0.15].forEach(function (x) { b.box(0.66, 0.95, 0.2, x - 0.3, 2.95, s * 1.24, 'zweit', { auf: k, nur: [[0, 0, s]], dreh: [-s * 0.3, 0, 0] }); }); }); b.box(2.0, 0.2, 1.1, -0.1, 1.2, 0, 'zweit', { auf: k, deko: 1, nur: [[0, 0, 1], [1, 0, 0]] });
} };
P.krabbe = { boss: 1, name: 'Krabbe Klemm', sym: '🦀', pal: { haupt: '#e2572b', zweit: '#ffd08a', akzent: '#2f8fb8' }, farben: ['zweit', 'akzent', 'chrom'], bau: function (b) {
  var k = b.kug(2.1, 1.1, 1.55, 0, 1.75, 0, 'haupt'); [1, -1].forEach(function (s) { var a = b.cyl(0.36, 0.7, 'y', s * 0.6, 3.0, 0.5, 'haupt', { auf: k }), e = b.kug(0.46, 0.46, 0.46, s * 0.6, 3.65, 0.5, 'weiss', { auf: a }); b.zier(e, 'kug', [0.24, 0.24, 0.16], s * 0.6, 3.65, 0.88, 'schwarz'); });
  b.box(1.6, 0.24, 1.4, 0, 2.86, -0.5, 'akzent', { auf: k, rund: 0.11 }); b.box(0.9, 0.2, 0.8, 0, 3.1, -0.5, 'zweit', { auf: b.t.length - 1 }); b.box(1.5, 0.66, 0.26, 0, 1.55, 1.56, 'zweit', { auf: k, rund: 0.12 }); b.box(1.5, 0.8, 0.26, 0, 1.7, -1.56, 'akzent', { auf: k, rund: 0.12 });
  [1, -1].forEach(function (s) { var a = b.box(1.1, 0.64, 0.7, s * 2.2, 1.85, 1.0, 'haupt', { auf: k, dreh: [0, -s * 0.5, 0], rund: 0.24 }), c = b.box(1.25, 0.95, 1.2, s * 2.75, 1.8, 1.95, 'zweit', { auf: a, rund: 0.3 }); b.box(0.5, 0.7, 1.1, s * 3.12, 1.8, 2.95, 'akzent', { auf: c, rund: 0.2 }); b.box(0.5, 0.7, 1.1, s * 2.4, 1.8, 2.95, 'akzent', { auf: c, rund: 0.2 });
    [0.35, -0.45, -1.2].forEach(function (z, i) { var l = b.box(1.2, 0.44, 0.66, s * 2.35, 1.15, z, 'haupt', { auf: k, dreh: [0, s * i * 0.25, -s * 0.4], rund: 0.18 }); b.box(0.7, 0.8, 0.66, s * 3.05, 0.5, z - i * 0.2, 'zweit', { auf: l, rund: 0.18 }); }); });
} };
/* ═════════ Nachschub: Geräte für Dschungel, Eis, Burg, Meer, Vulkan, Weltraum, Uhrmacher und Rummel ═════════ */
P.tempel = { name: 'Urwald-Tempel', sym: '🛕', pal: { haupt: '#d2b27c', zweit: '#4f9f5c', akzent: '#e2603a' }, farben: ['zweit', 'akzent', 'holz'], bau: function (b) {
  var g = b.box(5.0, 0.9, 4.4, 0, 0.45, 0, 'stein2', { rund: 0.1 }), m = b.box(3.8, 0.95, 3.3, 0, 1.39, 0, 'haupt', { auf: g, rund: 0.1, stoff: 'stein' }), o = b.box(2.7, 0.95, 2.3, 0, 2.36, 0, 'stein2', { auf: m, rund: 0.1 }), h = b.box(1.9, 1.25, 1.6, 0, 3.48, 0, 'haupt', { auf: o, rund: 0.08, stoff: 'stein' });
  var d = b.box(2.4, 0.34, 2.1, 0, 4.29, 0, 'zweit', { auf: h, rund: 0.1 }); b.keil(1.9, 0.9, 1.7, 0, 4.92, 0, 'akzent', { auf: d }); b.zier(d, 'kug', [0.24, 0.24, 0.24], 0, 5.45, 0, 'gold');
  b.box(1.5, 0.72, 0.3, 0, 0.5, 2.36, 'zweit', { auf: g }); b.box(1.3, 0.74, 0.28, 0, 1.4, 1.8, 'zweit', { auf: m }); b.box(1.1, 0.74, 0.28, 0, 2.37, 1.3, 'zweit', { auf: o }); b.box(0.86, 0.9, 0.16, 0, 3.4, 0.89, 'dunkelholz', { auf: h });
  [1, -1].forEach(function (s) { var t = b.cyl(0.6, 1.3, 'y', s * 1.95, 1.57, 1.55, 'akzent', { auf: g }); b.zier(t, 'box', [0.7, 0.2, 0.14], s * 1.95, 1.75, 2.12, 'gold'); [1, -1].forEach(function (q) { b.zier(t, 'kug', [0.12, 0.15, 0.1], s * 1.95 + q * 0.22, 2.0, 2.06, 'weiss'); }); b.kug(0.62, 0.42, 0.62, s * 1.95, 2.5, 1.55, 'gruen2', { auf: t });
    b.box(0.26, 1.0, 1.4, s * 1.5, 2.36, 0, 'zweit', { auf: o, nur: [[s, 0, 0]] }); b.zier(m, 'kug', [0.36, 0.2, 0.5], s * 1.75, 1.9, -0.9, 'gruen2'); b.zier(g, 'kug', [0.5, 0.26, 0.44], s * 2.2, 0.96, -1.6, 'gruen2'); });
} };
P.elefant = { name: 'Elefant', sym: '🐘', lacke: [{ haupt: '#e09bb6', zweit: '#4a7fd0', akzent: '#ffd05a' }, { haupt: '#c9b48e', zweit: '#2f9a8f', akzent: '#e5633b' }], pal: { haupt: '#8aa0b8', zweit: '#e0517a', akzent: '#f5bd35' }, farben: ['zweit', 'akzent'], bau: function (b) {
  var k = b.kug(1.6, 1.4, 1.85, 0, 2.6, -0.5, 'haupt'); [[0.85, 0.65], [-0.85, 0.65], [0.85, -1.5], [-0.85, -1.5]].forEach(function (q) { var l = b.box(0.98, 1.5, 0.98, q[0], 0.85, q[1], 'haupt', { auf: k, rund: 0.34 }); b.zier(l, 'box', [1.04, 0.26, 1.04], q[0], 0.16, q[1], 'zweit', { rund: 0.12 }); });
  var h = b.kug(1.15, 1.1, 1.0, 0, 3.7, 1.35, 'haupt', { auf: k }); auge(b, h, 0.44, 4.0, 2.12, 0.2); auge(b, h, -0.44, 4.0, 2.12, 0.2); [1, -1].forEach(function (s) { var oh = b.kug(0.98, 1.12, 0.43, s * 1.75, 3.8, 0.95, 'haupt', { auf: h, dreh: [0, -s * 0.32, 0] }); b.zier(oh, 'kug', [0.62, 0.74, 0.12], s * 1.86, 3.78, 1.32, 'zweit', { dreh: [0, -s * 0.32, 0] }); b.zier(h, 'cyl', [0.13, 1.0, 0.04], s * 0.52, 2.85, 2.45, 'weiss', { dreh: [1.05, 0, 0] }); });
  var r1 = b.box(0.8, 0.95, 0.76, 0, 2.95, 2.36, 'haupt', { auf: h, rund: 0.3, dreh: [-0.22, 0, 0] }), r2 = b.box(0.74, 0.9, 0.74, 0, 2.1, 2.62, 'haupt', { auf: r1, rund: 0.28, dreh: [-0.12, 0, 0] }); b.box(0.74, 0.72, 0.9, 0, 1.4, 2.86, 'haupt', { auf: r2, rund: 0.28 });
  var d = b.box(1.9, 0.3, 1.9, 0, 4.05, -0.8, 'zweit', { auf: k, rund: 0.12 }); [1, -1].forEach(function (s) { b.box(0.26, 1.3, 1.7, s * 1.55, 2.9, -0.8, 'zweit', { auf: k, rund: 0.1, nur: [[s, 0, 0]] }); }); var ko = b.box(1.5, 0.8, 1.4, 0, 4.62, -0.8, 'holz', { auf: d, rund: 0.1 }); b.cyl(0.86, 0.26, 'y', 0, 5.16, -0.8, 'akzent', { auf: ko });
  b.zier(k, 'box', [0.12, 1.1, 0.12], 0, 2.4, -2.36, 'haupt', { dreh: [0.2, 0, 0] });
} };
P.papagei = { name: 'Papagei Krächz', sym: '🦜', pal: { haupt: '#e0392f', zweit: '#2d7fe0', akzent: '#ffc82e' }, farben: ['zweit', 'akzent'], bau: function (b) {
  var f = b.box(3.4, 0.4, 2.4, 0, 0.2, 0, 'gruen', { rund: 0.16 }), st = b.cyl(0.6, 0.9, 'y', 0, 0.86, 0, 'dunkelholz', { auf: f }), q = b.box(3.8, 0.66, 0.8, 0, 1.64, 0, 'holz', { auf: st, rund: 0.3 });
  var k = b.kug(1.15, 1.5, 1.05, 0, 3.2, 0, 'haupt', { auf: q }); b.kug(0.8, 1.05, 0.5, 0, 3.0, 0.78, 'akzent', { auf: k }); var h = b.kug(1.0, 0.95, 0.95, 0, 4.95, 0.12, 'haupt', { auf: k });
  [1, -1].forEach(function (s) { b.zier(h, 'kug', [0.34, 0.38, 0.2], s * 0.5, 5.05, 0.82, 'weiss'); b.zier(h, 'kug', [0.15, 0.17, 0.12], s * 0.5, 5.05, 1.0, 'schwarz'); var fl = b.box(0.34, 1.9, 1.15, s * 1.2, 3.1, -0.12, 'zweit', { auf: k, rund: 0.16, dreh: [0, 0, s * 0.12], nur: [[s, 0, 0]] }); b.zier(fl, 'box', [0.3, 0.8, 0.9], s * 1.36, 2.1, -0.3, 'akzent', { rund: 0.14, dreh: [0, 0, s * 0.12] }); b.zier(q, 'box', [0.36, 0.3, 0.6], s * 0.45, 1.98, 0.3, 'dunkel', { rund: 0.12 }); });
  var sn = b.box(0.74, 0.8, 0.85, 0, 4.72, 1.25, 'akzent', { auf: h, rund: 0.32 }); b.zier(sn, 'box', [0.4, 0.34, 0.4], 0, 4.12, 1.3, 'dunkel', { rund: 0.15 });
  [-1, 0, 1].forEach(function (i) { b.box(0.72, 1.25, 0.28, i * 0.1 + i * 0.28, 6.0 - Math.abs(i) * 0.12, -0.15 - Math.abs(i) * 0.3, i ? 'zweit' : 'akzent', { auf: h, rund: 0.13, dreh: [-0.25, 0, -i * 0.35] }); });
  var sw = b.box(0.95, 2.1, 0.32, 0, 1.55, -1.1, 'zweit', { auf: k, rund: 0.14, dreh: [0.16, 0, 0] }); b.box(0.74, 1.1, 0.26, 0, 1.2, -1.5, 'akzent', { auf: sw, rund: 0.12, dreh: [0.16, 0, 0] });
} };
P.pinguin = { name: 'Pinguin Frack', sym: '🐧', lacke: [{ haupt: '#3a3f4a', zweit: '#ffb02e', akzent: '#3b8fd8' }, { haupt: '#2f6f86', zweit: '#ff8a3d', akzent: '#8a5be0' }], pal: { haupt: '#2f4468', zweit: '#ff9a2e', akzent: '#e5483b' }, farben: ['akzent', 'zweit'], bau: function (b) {
  var e = b.cyl(2.25, 0.45, 'y', 0, 0.22, 0.2, 'weiss', { oben: 2.1 }), k = b.kug(1.5, 1.85, 1.35, 0, 2.6, 0, 'haupt', { auf: e }); b.kug(1.12, 1.45, 0.6, 0, 2.4, 0.9, 'weiss', { auf: k }); [1, -1].forEach(function (s) { b.box(1.0, 0.42, 1.5, s * 0.72, 0.66, 1.3, 'zweit', { auf: e, rund: 0.18, nur: [[0, 1, 0]] }); b.box(0.34, 1.75, 0.95, s * 1.6, 2.6, 0, 'haupt', { auf: k, rund: 0.16, dreh: [0, 0, s * 0.2], nur: [[s, 0, 0]] }); });
  var sch = b.cyl(1.16, 0.5, 'y', 0, 4.15, 0.02, 'akzent', { auf: k }); b.box(0.74, 1.3, 0.28, 0.62, 3.5, 1.35, 'akzent', { auf: k, rund: 0.12, dreh: [0.12, 0, 0.12] }); var h = b.kug(1.15, 1.02, 1.08, 0, 5.1, 0.05, 'haupt', { auf: sch });
  [1, -1].forEach(function (s) { b.zier(h, 'kug', [0.44, 0.5, 0.26], s * 0.42, 5.12, 0.84, 'weiss'); b.zier(h, 'kug', [0.17, 0.2, 0.13], s * 0.38, 5.16, 1.06, 'schwarz'); }); b.box(0.86, 0.74, 0.8, 0, 4.72, 1.25, 'zweit', { auf: h, rund: 0.3 });
  var m = b.cyl(1.02, 0.42, 'y', 0, 6.02, 0.02, 'akzent', { auf: h, oben: 0.92 }), mo = b.kug(0.86, 0.62, 0.86, 0, 6.45, 0.02, 'akzent', { auf: m }); b.zier(mo, 'kug', [0.3, 0.3, 0.3], 0, 7.14, 0.02, 'weiss');
  var r = b.box(1.5, 1.6, 0.62, 0, 2.8, -1.45, 'zweit', { auf: k, rund: 0.22 }); b.box(0.9, 0.74, 0.26, 0, 2.5, -1.88, 'akzent', { auf: r, rund: 0.1 });
} };
P.raupe = { name: 'Pistenraupe', sym: '🚜', pal: { haupt: '#e5432f', zweit: '#f6c32f', akzent: '#3b8fd8' }, farben: ['zweit', 'akzent', 'weiss'], bau: function (b) {
  var r = b.box(4.2, 0.6, 1.7, 0, 0.95, 0, 'dunkel'); [1, -1].forEach(function (s) { var k = b.box(4.6, 1.25, 0.86, 0, 0.68, s * 1.36, 'reifen', { auf: r, rund: 0.56 }); [1.45, 0, -1.45].forEach(function (x) { b.cyl(0.42, 0.14, 'z', x, 0.68, s * 1.87, 'chrom', { auf: k, nur: [[0, 0, s]], s: 1 }); }); });
  var a = b.box(3.6, 0.8, 2.0, -0.25, 1.68, 0, 'haupt', { auf: r, rund: 0.22 }), c = b.box(1.9, 1.4, 1.8, 0.35, 2.8, 0, 'glas', { auf: a, rund: 0.26 }), d = b.box(2.1, 0.32, 2.0, 0.35, 3.66, 0, 'haupt', { auf: c, rund: 0.13 }); b.zier(c, 'box', [0.2, 1.4, 0.2], 1.22, 2.8, 0.84, 'haupt'); b.zier(c, 'box', [0.2, 1.4, 0.2], 1.22, 2.8, -0.84, 'haupt');
  [0.6, -0.6].forEach(function (z) { b.cyl(0.36, 0.3, 'x', 1.2, 4.1, z, 'licht', { auf: d, nur: [[1, 0, 0]] }); }); b.cyl(0.34, 0.42, 'y', -0.3, 4.05, 0, 'zweit', { auf: d });
  b.box(1.3, 0.85, 1.7, -1.4, 2.5, 0, 'haupt', { auf: a, rund: 0.18 }); b.zier(a, 'cyl', [0.15, 1.2], -1.75, 3.2, 0.55, 'chrom');
  b.zier(r, 'box', [0.9, 0.24, 0.3], 2.35, 0.95, 0.5, 'chrom'); b.zier(r, 'box', [0.9, 0.24, 0.3], 2.35, 0.95, -0.5, 'chrom'); var s1 = b.box(0.32, 1.45, 3.7, 2.95, 0.95, 0, 'zweit', { auf: r, rund: 0.13, dreh: [0, 0, -0.16] }); b.zier(s1, 'box', [0.3, 0.2, 3.7], 3.0, 0.2, 0, 'chrom');
  b.cyl(0.62, 3.2, 'z', -2.75, 0.75, 0, 'akzent', { auf: r }); [1, -1].forEach(function (s) { b.box(1.5, 0.74, 0.18, -0.9, 1.75, s * 1.08, 'akzent', { auf: a, nur: [[0, 0, s]] }); });
} };
P.schneekugel = { name: 'Schneekugel', sym: '🔮', pal: { haupt: '#8d3f4d', zweit: '#f1c04a', akzent: '#3aa46b' }, farben: ['zweit', 'akzent'], bau: function (b) {
  var f = b.cyl(2.35, 0.7, 'y', 0, 0.35, 0, 'haupt', { oben: 2.1 }), s = b.cyl(2.0, 0.6, 'y', 0, 1.0, 0, 'zweit', { auf: f }), e = b.cyl(1.75, 0.34, 'y', 0, 1.47, 0, 'weiss', { auf: s });
  var h = b.box(1.2, 0.95, 1.0, -0.35, 2.12, 0.1, 'akzent', { auf: e, rund: 0.06 }); b.keil(1.6, 0.8, 1.3, -0.35, 3.0, 0.1, 'haupt', { auf: h }); b.zier(h, 'box', [0.3, 0.46, 0.1], -0.35, 1.9, 0.62, 'dunkelholz');
  var t = b.cyl(0.62, 0.95, 'y', 0.85, 2.15, 0.35, 'gruen2', { auf: e, oben: 0.3 }); b.cyl(0.5, 0.8, 'y', 0.85, 2.95, 0.35, 'gruen2', { auf: t, oben: 0.06 });
  var bn = b.kug(0.46, 0.46, 0.46, 0.45, 2.05, -0.85, 'weiss', { auf: e }); b.kug(0.43, 0.43, 0.43, 0.45, 2.75, -0.85, 'weiss', { auf: bn });
  [0, 1, 2, 3, 4, 5].forEach(function (i) { var w = i * PI / 3 + PI / 6, dr = [0, PI / 2 - w, 0], sx = Math.cos(w) * 1.98, sz = Math.sin(w) * 1.98, gl = b.box(1.25, 1.9, 0.24, sx, 2.75, sz, 'scheibe', { auf: s, platte: 3, dreh: dr, rund: 0.1, nur: [[Math.cos(w), 0, Math.sin(w)]] }); [-1, 1].forEach(function (q) { b.zier(gl, 'box', [1.36, 0.13, 0.32], sx, 2.75 + q * 0.92, sz, 'gold', { rund: 0.05, dreh: dr }); b.zier(gl, 'box', [0.1, 1.9, 0.3], sx - Math.sin(w) * 0.63 * q, 2.75, sz + Math.cos(w) * 0.63 * q, 'gold', { rund: 0.04, dreh: dr }); }); });
  var d = b.cyl(2.1, 0.36, 'y', 0, 3.95, 0, 'zweit', { auf: s, oben: 1.85 }), d2 = b.cyl(1.5, 0.5, 'y', 0, 4.4, 0, 'haupt', { auf: d, oben: 0.9 }); b.kug(0.5, 0.5, 0.5, 0, 5.05, 0, 'gold', { auf: d2 });
} };
P.taucher = { name: 'Taucherhelm', sym: '🤿', pal: { haupt: '#d98f3f', zweit: '#3c8ea8', akzent: '#e5483b' }, farben: ['zweit', 'akzent', 'gold'], bau: function (b) {
  var f = b.box(4.6, 0.45, 3.0, 0, 0.23, 0, 'holz', { rund: 0.12 }), p = b.cyl(2.1, 0.95, 'y', 0, 0.95, 0, 'haupt', { auf: f, oben: 1.5, stoff: 'metall' }), r = b.cyl(1.5, 0.42, 'y', 0, 1.66, 0, 'zweit', { auf: p }), k = b.kug(1.72, 1.62, 1.66, 0, 3.15, 0, 'haupt', { auf: r, stoff: 'metall' });
  var g = b.cyl(1.06, 0.36, 'z', 0, 3.2, 1.55, 'gold', { auf: k }), gl = b.cyl(0.86, 0.22, 'z', 0, 3.2, 1.82, 'glas', { auf: g }); [-0.34, 0, 0.34].forEach(function (x) { b.zier(gl, 'box', [0.1, 1.7, 0.1], x * 1.4, 3.2, 1.98, 'gold'); });
  [1, -1].forEach(function (s) { var a = b.cyl(0.78, 0.34, 'x', s * 1.68, 3.2, 0, 'gold', { auf: k, nur: [[s, 0, 0]] }); b.cyl(0.6, 0.2, 'x', s * 1.95, 3.2, 0, 'glas', { auf: a, nur: [[s, 0, 0]] }); });
  var v = b.cyl(0.62, 0.42, 'y', 0, 4.85, 0, 'zweit', { auf: k }); b.cyl(0.42, 0.5, 'y', 0, 5.3, 0, 'akzent', { auf: v }); b.cyl(0.66, 0.3, 'z', 0, 4.1, 1.12, 'akzent', { auf: k, dreh: [-0.6, 0, 0] });
  var t = b.cyl(0.62, 0.6, 'z', 0, 3.0, -1.75, 'zweit', { auf: k }); b.box(0.8, 0.8, 0.5, 0, 3.0, -2.25, 'dunkel', { auf: t, rund: 0.2 });
} };
P.schildkroete = { name: 'Schildkröte', sym: '🐢', pal: { haupt: '#4fae6a', zweit: '#c98a44', akzent: '#ffd05a' }, farben: ['zweit', 'akzent'], bau: function (b) {
  var u = b.box(3.2, 0.5, 3.6, 0, 1.0, -0.2, 'akzent', { rund: 0.22 }), k = b.kug(2.0, 1.45, 2.2, 0, 1.75, -0.2, 'zweit', { auf: u });
  b.box(1.5, 0.36, 1.5, 0, 3.14, -0.2, 'haupt', { auf: k, rund: 0.14 }); [0, 1, 2, 3, 4, 5].forEach(function (i) { var w = i * PI / 3, x = Math.sin(w), z = Math.cos(w); b.cyl(0.66, 0.3, 'y', x * 1.42, 2.62, -0.2 + z * 1.56, i % 2 ? 'akzent' : 'haupt', { auf: k, dreh: [z * 0.72, 0, -x * 0.72] }); });
  var h = b.kug(0.86, 0.8, 0.95, 0, 2.05, 2.75, 'haupt', { auf: u }); auge(b, h, 0.36, 2.4, 3.36, 0.2); auge(b, h, -0.36, 2.4, 3.36, 0.2); b.zier(h, 'box', [0.6, 0.08, 0.1], 0, 1.8, 3.62, 'dunkel');
  [1, -1].forEach(function (s) { b.box(1.7, 0.4, 1.05, s * 2.25, 0.85, 1.25, 'haupt', { auf: u, rund: 0.18, dreh: [0, s * 0.5, -s * 0.18] }); b.box(1.15, 0.38, 0.95, s * 1.95, 0.7, -1.7, 'haupt', { auf: u, rund: 0.17, dreh: [0, -s * 0.5, -s * 0.14] }); });
  b.box(0.74, 0.36, 0.85, 0, 0.95, -2.35, 'haupt', { auf: u, rund: 0.16 });
} };
P.lok = { name: 'Dampflok', sym: '🚂', pal: { haupt: '#c8372d', zweit: '#33404f', akzent: '#f2b632' }, farben: ['akzent', 'gold', 'zweit'], bau: function (b) {
  var r = b.box(5.2, 0.5, 1.7, 0, 1.0, 0, 'dunkel'), k = b.cyl(0.98, 3.0, 'x', 0.85, 2.25, 0, 'zweit', { auf: r }); b.cyl(1.02, 0.3, 'x', 2.5, 2.25, 0, 'akzent', { auf: k }); b.zier(k, 'cyl', [1.02, 0.14], 1.5, 2.25, 0, 'gold', { achse: 'x' }); b.zier(k, 'cyl', [1.02, 0.14], 0.3, 2.25, 0, 'gold', { achse: 'x' });
  var s = b.cyl(0.4, 0.8, 'y', 1.8, 3.5, 0, 'zweit', { auf: k }); b.cyl(0.46, 0.5, 'y', 1.8, 4.15, 0, 'haupt', { auf: s, oben: 0.72 }); b.kug(0.56, 0.52, 0.56, 0.62, 3.35, 0, 'gold', { auf: k });
  var c = b.box(1.7, 2.4, 1.95, -1.55, 2.45, 0, 'haupt', { auf: r, rund: 0.12 }); b.box(2.1, 0.32, 2.35, -1.5, 3.82, 0, 'zweit', { auf: c, rund: 0.14 }); [1, -1].forEach(function (z) { b.zier(c, 'box', [0.8, 0.75, 0.08], -1.55, 3.0, z * 0.98, 'licht'); b.box(1.2, 0.8, 0.16, -1.55, 1.85, z * 1.07, 'akzent', { auf: c, nur: [[0, 0, z]] }); });
  b.keil(1.0, 0.95, 1.7, 2.85, 0.62, 0, 'akzent', { auf: r }); b.cyl(0.42, 0.36, 'x', 2.78, 3.25, 0, 'licht', { auf: k, nur: [[1, 0, 0]] });
  [1, -1].forEach(function (z) { [[-1.55, 0.86], [0.35, 0.66], [1.75, 0.66]].forEach(function (q) { var w = b.cyl(q[1], 0.36, 'z', q[0], q[1], z * 1.1, 'haupt', { auf: r, nur: [[0, 0, z]] }); b.zier(w, 'cyl', [q[1] * 0.45, 0.1], q[0], q[1], z * 1.31, 'gold', { achse: 'z' }); }); b.zier(r, 'box', [3.4, 0.2, 0.12], 0.1, 0.66, z * 1.42, 'chrom'); });
} };
P.bohrer = { name: 'Tunnelbohrer', sym: '⛏️', pal: { haupt: '#f2a72c', zweit: '#4d5866', akzent: '#e5432f' }, farben: ['zweit', 'akzent', 'chrom'], bau: function (b) {
  var r = b.box(4.0, 0.6, 1.9, -0.6, 0.9, 0, 'dunkel'); [1, -1].forEach(function (s) { var k = b.box(3.9, 1.2, 0.8, -0.6, 0.66, s * 1.36, 'reifen', { auf: r, rund: 0.54 }); [0.65, -0.6, -1.85].forEach(function (x) { b.cyl(0.42, 0.14, 'z', x, 0.66, s * 1.84, 'akzent', { auf: k, nur: [[0, 0, s]], s: 1 }); }); });
  var k = b.cyl(1.35, 2.9, 'x', -0.6, 2.4, 0, 'haupt', { auf: r }), a = b.cyl(1.5, 0.4, 'x', 1.06, 2.4, 0, 'zweit', { auf: k }), c1 = b.cyl(1.34, 0.85, 'x', 1.7, 2.4, 0, 'chrom', { auf: a, oben: 0.98 }), c2 = b.cyl(0.95, 0.85, 'x', 2.56, 2.4, 0, 'chrom', { auf: c1, oben: 0.56 }); b.zier(c2, 'cyl', [0.54, 0.85, 0.06], 3.4, 2.4, 0, 'chrom', { achse: 'x' });
  [0, 1, 2, 3, 4, 5].forEach(function (i) { var w = i * PI / 3; b.zier(c1, 'box', [0.3, 0.26, 0.26], 1.42, 2.4 + Math.cos(w) * 1.3, Math.sin(w) * 1.3, 'akzent', { dreh: [w, 0, 0] }); b.zier(c2, 'box', [0.26, 0.2, 0.2], 2.3, 2.4 + Math.cos(w + 0.5) * 0.92, Math.sin(w + 0.5) * 0.92, 'akzent', { dreh: [w + 0.5, 0, 0] }); });
  var ca = b.box(1.4, 1.0, 1.3, -0.4, 4.1, 0, 'glas', { auf: k, rund: 0.22 }); b.box(1.6, 0.28, 1.5, -0.4, 4.74, 0, 'zweit', { auf: ca, rund: 0.12 }); b.box(0.34, 1.7, 1.7, -2.2, 2.4, 0, 'zweit', { auf: k, rund: 0.14 }); [0.5, -0.5].forEach(function (z) { b.zier(k, 'cyl', [0.17, 1.1], -1.65, 4.1, z, 'chrom'); });
  [1, -1].forEach(function (s) { b.box(1.6, 0.9, 0.24, -0.7, 2.45, s * 1.36, 'zweit', { auf: k, nur: [[0, 0, s]], rund: 0.1 }); b.cyl(0.36, 0.3, 'x', 0.55, 3.85, s * 0.75, 'licht', { auf: k, nur: [[1, 0, 0]] }); });
} };
P.mondauto = { name: 'Mondauto', sym: '🛰️', pal: { haupt: '#eef1f6', zweit: '#f2b632', akzent: '#ff7a3d' }, farben: ['zweit', 'akzent'], bau: function (b) {
  var r = b.box(4.4, 0.5, 1.8, 0, 1.15, 0, 'haupt', { rund: 0.16 }); raeder(b, r, [1.65, 0, -1.65], 0.68, 1.35, 0.68, 0.62, 'akzent'); var m = b.box(2.1, 0.75, 1.7, -0.95, 1.8, 0, 'zweit', { auf: r, rund: 0.12 });
  var k = b.kug(0.95, 0.9, 0.95, 1.05, 2.45, 0, 'glas', { auf: r }); b.cyl(1.05, 0.3, 'y', 1.05, 1.6, 0, 'akzent', { auf: r }); b.cyl(0.46, 0.26, 'y', 1.05, 3.42, 0, 'akzent', { auf: k });
  var t = b.cyl(0.36, 1.2, 'y', -1.35, 2.8, 0, 'chrom', { auf: m }), s = b.cyl(0.3, 0.5, 'y', -1.35, 3.85, 0.1, 'haupt', { auf: t, oben: 1.3, dreh: [0.5, 0, 0] }); b.zier(s, 'cyl', [0.07, 0.9], -1.35, 4.45, 0.42, 'chrom', { dreh: [0.5, 0, 0] }); b.zier(s, 'kug', [0.16, 0.16, 0.16], -1.35, 4.85, 0.64, 'rot');
  [1, -1].forEach(function (z) { b.box(1.2, 0.74, 0.22, -0.95, 1.82, z * 0.97, 'akzent', { auf: m, nur: [[0, 0, z]] }); b.box(1.5, 0.16, 1.5, -2.95, 2.1, z * 0.95, 'solar', { auf: r, dreh: [z * 0.2, 0, -0.3], rund: 0.06 }); });
  b.box(0.3, 0.74, 1.6, 2.32, 1.2, 0, 'zweit', { auf: r, nur: [[1, 0, 0]] }); b.zier(r, 'box', [1.0, 0.14, 0.14], 2.6, 1.75, 0.5, 'chrom', { dreh: [0, 0, 0.4] }); b.box(0.74, 0.72, 0.8, -0.3, 2.55, 0, 'haupt', { auf: m, rund: 0.14 });
} };
P.satellit = { name: 'Satellit', sym: '📡', pal: { haupt: '#f2b840', zweit: '#e9edf4', akzent: '#ff7a3d' }, farben: ['zweit', 'akzent', 'chrom'], bau: function (b) {
  var f = b.cyl(1.25, 0.4, 'y', 0, 0.2, 0, 'dunkel'), st = b.cyl(0.6, 0.8, 'y', 0, 0.8, 0, 'chrom', { auf: f }), k = b.box(1.9, 2.2, 1.9, 0, 2.35, 0, 'haupt', { auf: st, rund: 0.12 });
  [1, -1].forEach(function (s) { var a = b.box(0.74, 0.74, 0.74, s * 1.36, 2.5, 0, 'zweit', { auf: k, rund: 0.16 }), p = b.box(1.5, 0.18, 2.3, s * 2.5, 2.5, 0, 'solar', { auf: a, rund: 0.06, dreh: [0.5, 0, 0] }); b.box(1.5, 0.18, 2.3, s * 4.06, 2.5, 0, 'solar', { auf: p, rund: 0.06, dreh: [0.5, 0, 0] }); b.box(1.2, 0.8, 0.18, 0, 1.95 + (s > 0 ? 0 : 0.2), s * 1.05, 'akzent', { auf: k, nur: [[0, 0, s]] }); });
  var d = b.cyl(1.1, 0.3, 'y', 0, 3.62, 0, 'zweit', { auf: k }), m = b.cyl(0.4, 0.6, 'y', 0, 4.07, 0, 'chrom', { auf: d }), s = b.cyl(0.36, 0.6, 'y', 0, 4.7, 0.16, 'zweit', { auf: m, oben: 1.45, dreh: [0.4, 0, 0] }); b.zier(s, 'cyl', [0.07, 1.0], 0, 5.35, 0.46, 'chrom', { dreh: [0.4, 0, 0] }); b.zier(s, 'kug', [0.18, 0.18, 0.18], 0, 5.8, 0.66, 'rot');
  b.cyl(0.42, 0.3, 'z', 0.45, 2.95, 1.05, 'glas', { auf: k }); b.cyl(0.42, 0.3, 'z', -0.45, 2.95, 1.05, 'licht', { auf: k }); b.cyl(0.62, 0.4, 'z', 0, 2.9, -1.12, 'chrom', { auf: k });
} };
P.riesenrad = { name: 'Riesenrad', sym: '🎡', pal: { haupt: '#e5447f', zweit: '#37b3e6', akzent: '#ffc82e' }, farben: ['akzent', 'zweit'], bau: function (b) {
  var my = 3.75, g = b.box(4.8, 0.45, 2.6, 0, 0.23, 0, 'holz', { rund: 0.14 }); [1, -1].forEach(function (z) { [1, -1].forEach(function (s) { b.zier(g, 'box', [0.34, 3.75, 0.3], s * 0.86, 2.05, z * 0.98, 'haupt', { dreh: [0, 0, s * 0.47], rund: 0.1 }); }); });
  var n = b.cyl(0.95, 1.1, 'z', 0, my, 0, 'haupt', { auf: g }); [1, -1].forEach(function (z) { b.cyl(0.74, 0.3, 'z', 0, my, z * 1.16, 'akzent', { auf: n, nur: [[0, 0, z]] }); });
  for (var i = 0; i < 8; i++) { var w = i * PI / 4 + PI / 8, x = Math.cos(w), y = Math.sin(w), w2 = w + PI / 8; [0.42, -0.42].forEach(function (z) { b.zier(n, 'box', [2.0, 0.14, 0.12], x * 1.3, my + y * 1.3, z, 'chrom', { dreh: [0, 0, w] }); b.zier(n, 'box', [0.13, 1.72, 0.12], Math.cos(w2) * 2.08, my + Math.sin(w2) * 2.08, z, 'weiss', { dreh: [0, 0, w2] }); });
    var k = b.box(1.0, 0.74, 1.06, x * 2.45, my + y * 2.45 - 0.16, 0, ['haupt', 'zweit', 'akzent', 'weiss'][i % 4], { auf: n, rund: 0.2 }); b.zier(k, 'box', [1.1, 0.16, 1.16], x * 2.45, my + y * 2.45 + 0.42, 0, ['zweit', 'akzent', 'haupt', 'haupt'][i % 4], { rund: 0.07 }); b.zier(k, 'box', [0.1, 0.4, 0.8], x * 2.45 + 0.4, my + y * 2.45 + 0.2, 0, 'chrom'); b.zier(k, 'box', [0.1, 0.4, 0.8], x * 2.45 - 0.4, my + y * 2.45 + 0.2, 0, 'chrom'); }
  var h = b.box(0.95, 0.95, 0.95, 1.85, 0.93, 0.75, 'zweit', { auf: g, rund: 0.1 }); b.keil(1.2, 0.5, 1.1, 1.85, 1.66, 0.75, 'haupt', { auf: h }); b.box(1.5, 0.3, 0.9, -1.6, 0.6, 0.75, 'akzent', { auf: g, rund: 0.1 });
} };
P.katapult = { name: 'Katapult', sym: '🪨', pal: { haupt: '#9a6a3a', zweit: '#8b95a1', akzent: '#c43b32' }, farben: ['akzent', 'chrom'], bau: function (b) {
  var r = [1, -1].map(function (s) { return b.box(5.0, 0.66, 0.7, 0, 1.0, s * 1.15, 'holz', { rund: 0.1 }); }); b.box(0.74, 0.66, 1.6, 2.0, 1.0, 0, 'holz', { auf: r[0], rund: 0.1 }); b.box(0.74, 0.66, 1.6, -2.0, 1.0, 0, 'holz', { auf: r[0], rund: 0.1 }); raeder(b, r[0], [1.6, -1.6], 0.75, 1.78, 0.75, 0.46, 'akzent');
  [1, -1].forEach(function (s, i) { var p = b.box(0.86, 2.4, 0.66, 0.55, 2.5, s * 1.15, 'dunkelholz', { auf: r[i], rund: 0.1 }); b.box(0.74, 0.74, 0.2, 0.55, 2.95, s * 1.6, 'zweit', { auf: p, nur: [[0, 0, s]] }); b.zier(r[i], 'box', [0.26, 2.2, 0.3], 1.3, 2.1, s * 1.15, 'holz', { dreh: [0, 0, 0.62] }); });
  var q = b.cyl(0.58, 2.9, 'z', 0.55, 4.05, 0, 'zweit', { auf: 0 }), w = b.cyl(0.62, 1.3, 'z', 0.55, 1.95, 0, 'akzent', { auf: r[0] }); b.zier(w, 'cyl', [0.66, 0.16], 0.55, 1.95, 0.35, 'gold', { achse: 'z' }); b.zier(w, 'cyl', [0.66, 0.16], 0.55, 1.95, -0.35, 'gold', { achse: 'z' });
  var a = b.box(3.9, 0.72, 0.76, -0.75, 2.85, 0, 'holz', { auf: w, rund: 0.14, dreh: [0, 0, -0.5] }), l = b.cyl(0.95, 0.45, 'y', -2.15, 3.95, 0, 'zweit', { auf: a, oben: 1.1, dreh: [0, 0, -0.2] }); b.kug(0.82, 0.78, 0.82, -2.05, 4.65, 0, 'stein2', { auf: l });
  b.zier(q, 'box', [0.5, 0.8, 0.06], 0.55, 4.75, 1.1, 'akzent'); b.zier(q, 'cyl', [0.05, 1.3], 0.82, 4.65, 1.1, 'dunkelholz');
} };
P.grammofon = { name: 'Grammofon', sym: '🎵', pal: { haupt: '#8f5a32', zweit: '#e6b23c', akzent: '#b8384a' }, farben: ['akzent', 'gold'], bau: function (b) {
  var f = b.box(4.2, 0.4, 3.6, 0, 0.2, 0, 'dunkelholz', { rund: 0.12 }), k = b.box(3.7, 1.35, 3.1, 0, 1.08, 0, 'haupt', { auf: f, rund: 0.14, stoff: 'holz' }), d = b.box(4.0, 0.32, 3.4, 0, 1.93, 0, 'dunkelholz', { auf: k, rund: 0.12 });
  var p = b.cyl(1.35, 0.24, 'y', 0.25, 2.22, 0.15, 'dunkel', { auf: d }); b.cyl(0.62, 0.16, 'y', 0.25, 2.43, 0.15, 'akzent', { auf: p }); b.box(1.9, 0.75, 0.18, 0, 1.08, 1.64, 'zweit', { auf: k }); [1, -1].forEach(function (s) { b.box(0.18, 0.8, 1.7, s * 1.94, 1.08, 0, 'zweit', { auf: k, nur: [[s, 0, 0]] }); });
  var a = b.box(0.8, 1.0, 0.8, -1.35, 2.6, -1.0, 'zweit', { auf: d, rund: 0.26 }), t1 = b.cyl(0.36, 0.9, 'y', -1.25, 3.5, -0.9, 'zweit', { auf: a, oben: 0.6, dreh: [0.35, 0, -0.2] }), t2 = b.cyl(0.64, 1.0, 'y', -1.05, 4.35, -0.55, 'zweit', { auf: t1, oben: 1.25, dreh: [0.5, 0, -0.3] }); var tr = b.cyl(1.28, 0.55, 'y', -0.8, 5.02, -0.15, 'akzent', { auf: t2, oben: 1.95, dreh: [0.5, 0, -0.3] }); for (var bl = 0; bl < 10; bl++) { var bw = bl * PI / 5, lx = Math.cos(bw) * 1.78, ly = 0.2, lz = Math.sin(bw) * 1.78, x1 = lx * Math.cos(0.3) + ly * Math.sin(0.3), y1 = ly * Math.cos(0.3) - lx * Math.sin(0.3); b.zier(tr, 'kug', [0.66, 0.17, 0.66], -0.8 + x1, 5.02 + y1 * Math.cos(0.5) - lz * Math.sin(0.5), -0.15 + y1 * Math.sin(0.5) + lz * Math.cos(0.5), 'akzent', { dreh: [0.5, 0, -0.3] }); } b.zier(tr, 'cyl', [1.3, 0.1], -0.735, 5.24, -0.02, 'zweit', { dreh: [0.5, 0, -0.3] }); b.zier(tr, 'cyl', [0.8, 0.1], -0.73, 5.27, 0.0, 'dunkel', { dreh: [0.5, 0, -0.3] }); b.zier(tr, 'cyl', [0.3, 0.14], -0.72, 5.3, 0.02, 'zweit', { dreh: [0.5, 0, -0.3] });
  b.zier(d, 'box', [0.16, 0.14, 1.3], 1.35, 2.5, -0.35, 'chrom', { dreh: [0, 0.6, 0] }); b.cyl(0.36, 0.5, 'x', 2.25, 1.3, -0.9, 'chrom', { auf: k, nur: [[1, 0, 0]] }); b.zier(k, 'box', [0.14, 0.9, 0.16], 2.56, 1.7, -0.9, 'chrom'); b.zier(k, 'cyl', [0.15, 0.5], 2.82, 2.1, -0.9, 'akzent', { achse: 'x' });
} };

/* ═════════ Die neuen Endgegner ═════════ */
P.bohrbulle = { boss: 1, name: 'Bohrbulle', sym: '🐂', pal: { haupt: '#b8402f', zweit: '#f0b13a', akzent: '#3f6fae' }, farben: ['zweit', 'akzent', 'chrom'], bau: function (b) {
  var k = b.box(2.7, 2.2, 3.2, 0, 2.45, -0.6, 'haupt', { rund: 0.55 }); b.box(2.2, 0.62, 1.7, 0, 3.75, -0.1, 'zweit', { auf: k, rund: 0.24 }); var h = b.box(1.75, 1.5, 1.4, 0, 3.15, 1.8, 'haupt', { auf: k, rund: 0.36 }); blick(b, h, 0.46, 3.5, 2.46, 0.25, 'rot');
  var m = b.box(1.4, 0.8, 0.62, 0, 2.6, 2.75, 'zweit', { auf: h, rund: 0.24 }); [1, -1].forEach(function (s) { b.zier(m, 'kug', [0.12, 0.1, 0.07], s * 0.34, 2.78, 3.05, 'dunkel'); }); b.zier(m, 'cyl', [0.3, 0.1], 0, 2.2, 3.08, 'gold', { achse: 'z' }); b.zier(m, 'cyl', [0.18, 0.12], 0, 2.2, 3.08, 'zweit', { achse: 'z' });
  [1, -1].forEach(function (s) { var a = b.cyl(0.6, 0.76, 'x', s * 1.2, 3.75, 1.75, 'dunkel', { auf: h, nur: [[0, 1, 0], [0, 0, 1], [0, 0, -1]] }); b.zier(a, 'cyl', [0.48, 1.6, 0.05], s * 2.36, 3.75, 1.75, 'chrom', s > 0 ? { achse: 'x' } : { achse: 'x', dreh: [0, PI, 0] }); [0, 1, 2].forEach(function (i) { b.zier(a, 'cyl', [0.46 - i * 0.12, 0.09], s * (1.82 + i * 0.4), 3.75, 1.75, 'dunkel', { achse: 'x', dreh: [0, 0, 0.3] }); });
    [0.75, -1.7].forEach(function (z) { var l = b.box(0.95, 1.2, 1.05, s * 0.95, 1.2, z, 'haupt', { auf: k, rund: 0.28 }); b.box(1.1, 0.62, 1.2, s * 0.95, 0.33, z + 0.06, 'dunkel', { auf: l, rund: 0.14 }); }); b.box(0.26, 1.35, 1.9, s * 1.45, 2.6, -0.7, 'akzent', { auf: k, rund: 0.12, nur: [[s, 0, 0]] }); b.cyl(0.4, 1.0, 'y', s * 0.62, 4.0, -1.55, 'chrom', { auf: k, dreh: [-0.35, 0, 0] }); });
  b.box(1.6, 1.3, 0.28, 0, 2.5, -2.3, 'akzent', { auf: k, rund: 0.12 });
} };
P.springteufel = { boss: 1, name: 'Springteufel', sym: '🤡', pal: { haupt: '#7b3fc4', zweit: '#ffcf3a', akzent: '#22b6a4' }, farben: ['zweit', 'akzent'], bau: function (b) {
  var k = b.box(3.4, 2.1, 3.4, 0, 1.05, 0, 'haupt', { rund: 0.14 }); [[0, 1], [PI / 2, 0], [PI, 0], [-PI / 2, 0]].forEach(function (q) { var x = Math.sin(q[0]), z = Math.cos(q[0]), p = b.box(2.3, 1.35, 0.24, x * 1.82, 1.05, z * 1.82, q[1] ? 'zweit' : 'akzent', { auf: k, dreh: [0, q[0], 0], rund: 0.1, nur: [[x, 0, z]] }); if (q[1]) { b.zier(p, 'box', [0.62, 0.62, 0.1], 0, 1.05, 1.96, 'haupt', { dreh: [0, 0, PI / 4], rund: 0.05 }); } });
  var r = b.box(3.8, 0.4, 3.8, 0, 2.3, 0, 'akzent', { auf: k, rund: 0.14 }); b.box(3.4, 2.5, 0.3, 0, 3.7, -1.95, 'haupt', { auf: r, rund: 0.12, dreh: [-0.14, 0, 0] });
  var an = r; [0, 1, 2].forEach(function (i) { an = b.cyl(0.92 - i * 0.08, 0.34, 'y', 0, 2.72 + i * 0.4, 0, i % 2 ? 'dunkel' : 'chrom', { auf: an }); }); var kr = b.cyl(1.5, 0.4, 'y', 0, 3.95, 0, 'zweit', { auf: an, oben: 1.1 });
  var h = b.kug(1.3, 1.2, 1.2, 0, 5.2, 0, 'weiss', { auf: kr }); blick(b, h, 0.5, 5.4, 1.02, 0.3, 'rot'); b.kug(0.44, 0.44, 0.44, 0, 5.02, 1.28, 'rot', { auf: h }); for (var i = -3; i <= 3; i++) b.zier(h, 'box', [0.24, 0.2, 0.14], i * 0.2, 4.5 + i * i * 0.028, 1.06 - i * i * 0.025, i % 2 ? 'dunkel' : 'weiss'); b.zier(h, 'kug', [0.2, 0.14, 0.1], 0.86, 4.86, 0.82, 'rosa'); b.zier(h, 'kug', [0.2, 0.14, 0.1], -0.86, 4.86, 0.82, 'rosa');
  var ha = b.cyl(1.16, 0.42, 'y', 0, 6.12, 0, 'zweit', { auf: h, oben: 1.0 }); [1, -1].forEach(function (s) { var z = b.box(0.86, 1.4, 0.86, s * 0.66, 6.85, 0, s > 0 ? 'haupt' : 'akzent', { auf: ha, rund: 0.34, dreh: [0, 0, -s * 0.5] }); b.kug(0.43, 0.43, 0.43, s * 1.28, 7.42, 0, 'gold', { auf: z }); });
  b.cyl(0.42, 0.5, 'x', 2.05, 1.5, 1.35, 'chrom', { auf: k, nur: [[1, 0, 0]] });
} };
P.uhu = { boss: 1, name: 'Uhu Ticktack', sym: '🦉', lacke: [{ haupt: '#e9e6de', zweit: '#8fb3d0', akzent: '#4467a6' }, { haupt: '#4b4f63', zweit: '#e0b34a', akzent: '#b8433c' }], pal: { haupt: '#7a5230', zweit: '#d9a441', akzent: '#2f8f7d' }, farben: ['zweit', 'akzent', 'chrom'], bau: function (b) {
  var f = b.box(4.2, 0.5, 2.8, 0, 0.25, 0, 'dunkelholz', { rund: 0.16 }), k = b.kug(1.75, 2.0, 1.5, 0, 2.75, 0, 'haupt', { auf: f }); [1, -1].forEach(function (s) { b.box(0.95, 0.42, 1.25, s * 0.72, 0.72, 0.9, 'zweit', { auf: f, rund: 0.18 }); });
  var u = b.cyl(1.25, 0.34, 'z', 0, 2.55, 1.35, 'gold', { auf: k }), z = b.cyl(1.04, 0.22, 'z', 0, 2.55, 1.63, 'weiss', { auf: u }); b.zier(z, 'box', [0.1, 0.72, 0.07], 0, 2.88, 1.78, 'dunkel'); b.zier(z, 'box', [0.1, 0.52, 0.07], 0.2, 2.42, 1.78, 'rot', { dreh: [0, 0, 1.0] }); for (var i = 0; i < 12; i++) { var w = i * PI / 6; b.zier(z, 'box', [0.08, 0.16, 0.05], Math.sin(w) * 0.88, 2.55 + Math.cos(w) * 0.88, 1.76, 'dunkel', { dreh: [0, 0, -w] }); }
  var h = b.kug(1.6, 1.18, 1.35, 0, 5.05, 0.05, 'haupt', { auf: k }); [1, -1].forEach(function (s) { var a = b.cyl(0.74, 0.34, 'z', s * 0.72, 5.15, 1.2, 'zweit', { auf: h }); b.zier(a, 'cyl', [0.58, 0.14], s * 0.72, 5.15, 1.42, 'weiss', { achse: 'z' }); b.zier(a, 'cyl', [0.3, 0.14], s * 0.68, 5.15, 1.5, 'schwarz', { achse: 'z' }); b.zier(a, 'cyl', [0.1, 0.1], s * 0.6, 5.26, 1.58, 'weiss', { achse: 'z' }); b.zier(h, 'box', [1.1, 0.2, 0.3], s * 0.72, 5.92, 1.2, 'dunkelholz', { dreh: [0, 0, s * 0.3], rund: 0.08 });
    b.keil(0.85, 0.95, 0.8, s * 1.02, 6.4, 0.05, 'zweit', { auf: h, dreh: [0, 0, -s * 0.16] }); b.box(0.4, 2.5, 1.75, s * 1.78, 2.75, -0.1, 'akzent', { auf: k, rund: 0.18, dreh: [0, 0, s * 0.1], nur: [[s, 0, 0]] }); });
  b.zier(h, 'keil', [0.5, 0.62, 0.5], 0, 4.72, 1.5, 'zweit', { dreh: [0, 0, PI] }); var ra = b.cyl(1.15, 0.28, 'z', 0, 2.85, -1.5, 'zweit', { auf: k }); for (i = 0; i < 8; i++) { w = i * PI / 4; b.zier(ra, 'box', [0.36, 0.36, 0.24], Math.sin(w) * 1.18, 2.85 + Math.cos(w) * 1.18, -1.5, 'zweit', { dreh: [0, 0, -w] }); } b.box(0.86, 0.86, 0.4, 0, 2.85, -1.86, 'chrom', { auf: ra, rund: 0.14 });
} };
P.mammut = { boss: 1, name: 'Mammut Zottel', sym: '🦣', lacke: [{ haupt: '#dfe7ee', zweit: '#f0cf8d', akzent: '#7a5be0' }, { haupt: '#5c6b80', zweit: '#f2e6cc', akzent: '#ff8a3d' }], pal: { haupt: '#8f6246', zweit: '#f2e6cc', akzent: '#55b8ea' }, farben: ['akzent', 'zweit'], bau: function (b) {
  var k = b.kug(1.8, 1.75, 2.15, 0, 2.9, -0.8, 'haupt'); [[0.95, 0.55], [-0.95, 0.55], [0.95, -1.95], [-0.95, -1.95]].forEach(function (q) { var l = b.box(1.12, 1.6, 1.12, q[0], 0.95, q[1], 'haupt', { auf: k, rund: 0.4 }); b.zier(l, 'box', [1.18, 0.3, 1.18], q[0], 0.17, q[1], 'dunkelholz', { rund: 0.12 }); });
  var h = b.kug(1.35, 1.4, 1.15, 0, 4.1, 1.35, 'haupt', { auf: k }); var ha = b.kug(0.95, 0.66, 0.86, 0, 5.48, 1.1, 'dunkelholz', { auf: h, stoff: 'gummi' }); [-0.5, 0, 0.5].forEach(function (x) { b.zier(ha, 'kug', [0.3, 0.5, 0.26], x, 5.2, 2.0 - Math.abs(x) * 0.3, 'dunkelholz', { stoff: 'gummi', dreh: [0.35, 0, -x * 0.5] }); }); blick(b, h, 0.5, 4.4, 2.3, 0.24, 'schwarz');
  [1, -1].forEach(function (s) { b.box(1.0, 1.25, 0.32, s * 1.65, 4.1, 1.05, 'haupt', { auf: h, rund: 0.15, dreh: [0, -s * 0.35, 0] }); var t = b.box(0.78, 0.78, 1.5, s * 0.9, 3.05, 2.75, 'zweit', { auf: h, rund: 0.34, dreh: [0.35, s * 0.12, 0], nur: [[0, 1, 0], [s, 0, 0]] }); b.zier(t, 'cyl', [0.36, 1.1, 0.26], s * 0.98, 2.92, 3.85, 'zweit', { dreh: [1.25, 0, 0] }); b.zier(t, 'kug', [0.37, 0.37, 0.37], s * 0.98, 2.78, 3.34, 'zweit'); b.zier(t, 'cyl', [0.27, 1.25, 0.04], s * 0.92, 3.55, 4.62, 'zweit', { dreh: [0.6, 0, 0] }); b.zier(t, 'kug', [0.27, 0.27, 0.27], s * 0.98, 3.08, 4.34, 'zweit');
    b.box(0.3, 1.5, 2.0, s * 1.8, 3.1, -0.9, 'akzent', { auf: k, rund: 0.13, nur: [[s, 0, 0]] }); });
  var r1 = b.box(0.86, 1.05, 0.8, 0, 3.05, 2.5, 'haupt', { auf: h, rund: 0.34, dreh: [-0.15, 0, 0] }), r2 = b.box(0.78, 0.95, 0.76, 0, 2.1, 2.68, 'haupt', { auf: r1, rund: 0.3 }); b.box(0.74, 0.74, 0.95, 0, 1.35, 2.9, 'dunkelholz', { auf: r2, rund: 0.28 });
  var d = b.box(2.1, 0.36, 2.3, 0, 4.7, -0.9, 'akzent', { auf: k, rund: 0.15 }); [0.55, -0.55].forEach(function (z) { b.keil(1.3, 1.0, 0.8, 0, 5.36, -0.9 + z, 'eisglas', { auf: d }); });
} };
P.golem = { boss: 1, name: 'Glutbrocken', sym: '🌋', lacke: [{ haupt: '#3f4d63', zweit: '#7288a6', akzent: '#ffb52e' }, { haupt: '#6b4a3c', zweit: '#a58668', akzent: '#e5432f' }], pal: { haupt: '#5d5361', zweit: '#8a7a76', akzent: '#ff7a24' }, farben: ['zweit', 'akzent'], bau: function (b) {
  var f = [1, -1].map(function (s) { return b.box(1.3, 0.75, 1.6, s * 0.92, 0.38, 0.1, 'haupt', { rund: 0.2, stoff: 'stein' }); }), l = [1, -1].map(function (s, i) { return b.box(1.1, 0.9, 1.15, s * 0.9, 1.18, 0, 'zweit', { auf: f[i], rund: 0.2, stoff: 'stein' }); });
  var k = b.box(3.1, 2.3, 2.1, 0, 2.8, 0, 'haupt', { auf: l[0], rund: 0.34, stoff: 'stein' }), p = b.cyl(0.9, 0.34, 'z', 0, 2.85, 1.15, 'zweit', { auf: k, stoff: 'stein' }); b.cyl(0.66, 0.24, 'z', 0, 2.85, 1.42, 'glut', { auf: p }); [[-1.1, 3.5, 0.5], [1.15, 2.1, -0.6], [1.05, 3.55, 0.4], [-1.05, 2.0, 0.7]].forEach(function (q) { b.zier(k, 'box', [0.7, 0.12, 0.1], q[0], q[1], 1.05, 'glut', { dreh: [0, 0, q[2]] }); });
  var h = b.box(1.7, 1.25, 1.45, 0, 4.65, 0.3, 'haupt', { auf: k, rund: 0.28, stoff: 'stein' }); [1, -1].forEach(function (s) { b.zier(h, 'box', [0.46, 0.24, 0.12], s * 0.42, 4.78, 1.04, 'glut', { dreh: [0, 0, s * 0.3], rund: 0.05 }); }); b.zier(h, 'box', [0.9, 0.16, 0.1], 0, 4.3, 1.04, 'glut'); var kr = b.cyl(0.8, 0.55, 'y', 0, 5.5, 0.3, 'zweit', { auf: h, oben: 0.55, stoff: 'stein' }); b.zier(kr, 'cyl', [0.4, 0.12], 0, 5.8, 0.3, 'glut');
  [1, -1].forEach(function (s) { var a = b.box(1.35, 1.2, 1.4, s * 2.1, 3.55, 0, 'zweit', { auf: k, rund: 0.26, dreh: [0, 0, s * 0.2], stoff: 'stein' }), u = b.box(1.05, 1.2, 1.1, s * 2.3, 2.35, 0.08, 'haupt', { auf: a, rund: 0.24, stoff: 'stein' }), q = b.box(1.4, 1.15, 1.5, s * 2.35, 1.15, 0.15, 'zweit', { auf: u, rund: 0.28, stoff: 'stein' }); b.box(0.9, 0.66, 0.2, s * 2.35, 1.2, 0.98, 'akzent', { auf: q }); b.keil(0.9, 0.9, 0.9, s * 2.15, 4.55, -0.1, 'haupt', { auf: a, dreh: [0, 0, -s * 0.15], stoff: 'stein' }); });
  b.box(2.0, 1.5, 0.5, 0, 3.0, -1.22, 'zweit', { auf: k, rund: 0.2, stoff: 'stein' }); b.keil(1.1, 0.9, 0.7, 0, 4.2, -0.85, 'akzent', { auf: k });
} };
P.dreiauge = { boss: 1, name: 'Dreiauge Glibber', sym: '👾', pal: { haupt: '#5cc24a', zweit: '#8a5be0', akzent: '#ffb52e' }, farben: ['zweit', 'akzent', 'chrom'], bau: function (b) {
  var r = b.cyl(1.9, 0.6, 'y', 0, 1.0, 0, 'chrom', { oben: 2.15 }); for (var i = 0; i < 6; i++) { var w = i * PI / 3 + PI / 6, x = Math.cos(w), z = -Math.sin(w), a = b.box(1.2, 0.66, 0.85, x * 2.35, 0.75, z * 2.35, 'zweit', { auf: r, dreh: [0, w, -0.35], rund: 0.28 }); b.kug(0.5, 0.42, 0.5, x * 3.1, 0.42, z * 3.1, 'haupt', { auf: a }); b.zier(r, 'kug', [0.16, 0.16, 0.16], Math.cos(w + PI / 6) * 2.08, 1.12, -Math.sin(w + PI / 6) * 2.08, 'licht'); }
  var k = b.kug(1.7, 1.55, 1.55, 0, 2.65, 0, 'haupt', { auf: r }); b.zier(k, 'box', [1.3, 0.5, 0.2], 0, 2.15, 1.45, 'dunkel', { rund: 0.1 }); for (i = -2; i <= 2; i++) b.zier(k, 'box', [0.18, 0.2, 0.12], i * 0.25, i % 2 ? 2.02 : 2.28, 1.56, 'weiss'); b.box(1.3, 0.74, 0.26, 0, 3.05, 1.5, 'zweit', { auf: k, rund: 0.12, dreh: [-0.2, 0, 0] });
  [[0, 1.5, 0.74], [1, 1.15, 0.62], [-1, 1.15, 0.62]].forEach(function (q) { var s = q[0], st = b.cyl(0.4, q[1], 'y', s * 1.15, 4.1 + q[1] / 2 - Math.abs(s) * 0.3, 0.1, 'haupt', { auf: k, dreh: [0, 0, -s * 0.45] }), ex = s * (1.15 + q[1] * 0.42), ey = 4.1 + q[1] + 0.35 - Math.abs(s) * 0.42, e = b.kug(q[2], q[2], q[2], ex, ey, 0.15, 'weiss', { auf: st }); b.zier(e, 'kug', [q[2] * 0.56, q[2] * 0.56, q[2] * 0.36], ex, ey, 0.15 + q[2] * 0.78, 'zweit'); b.zier(e, 'kug', [q[2] * 0.3, q[2] * 0.3, q[2] * 0.22], ex, ey, 0.15 + q[2] * 1.02, 'schwarz'); b.zier(e, 'box', [q[2] * 1.7, 0.2, q[2] * 1.1], ex, ey + q[2] * 0.82, 0.2, 'haupt', { rund: 0.09, dreh: [0.2, 0, s * 0.2] }); });
  [1, -1].forEach(function (s) { b.cyl(0.62, 0.36, 'x', s * 1.7, 2.75, 0, 'akzent', { auf: k, nur: [[s, 0, 0]] }); }); var p = b.box(1.7, 1.3, 0.5, 0, 2.8, -1.5, 'zweit', { auf: k, rund: 0.2 }); [1, -1].forEach(function (s) { b.cyl(0.4, 0.9, 'y', s * 0.5, 3.4, -1.7, 'akzent', { auf: p }); });
} };

/* Welches Gerät passt in welche Welt? (Nummer der Welt: 0 Werkstatt, 1 Spielzeug, 2 Garten, 3 Hafen, 4 Uhrmacher, 5 Rummel, 6 Dschungel, 7 Eis, 8 Burg, 9 Meer, 10 Vulkan, 11 Weltraum) */
var HEIMAT = { auto: [0, 1], ente: [1], kamera: [0, 4], burg: [8], roboter: [1, 0], rakete: [11], radio: [0, 4], leuchtturm: [3], traktor: [2], geschenk: [5, 1], flugzeug: [6, 3], schiff: [3, 9], wecker: [4], haus: [2], ufo: [11], tresor: [10, 0], kaefer: [2], truhe: [9, 3], hund: [1, 2], karussell: [5], uboot: [9], muehle: [2, 8], laster: [3, 10, 0], wuerfel: [7, 4], schalttafel: [11, 5], totem: [6],
  tempel: [6], elefant: [6, 5], papagei: [6], pinguin: [7], raupe: [7], schneekugel: [7, 4], taucher: [9], schildkroete: [9, 6], lok: [10, 0], bohrer: [10], mondauto: [11], satellit: [11], riesenrad: [5], katapult: [8], grammofon: [4, 5] };
Object.keys(HEIMAT).forEach(function (id) { P[id].W = HEIMAT[id]; });
/* ═════════ Maschinen der Werkstatt und der Drehwurm (nur zum Anschauen, werk: 1) ═════════ */
function w(id, name, pal, bau) { P[id] = { werk: 1, name: name, pal: pal, bau: bau }; }
w('w_wurm', 'Drehwurm', { haupt: '#ff86ad', zweit: '#ee5f8f', akzent: '#ffc93d' }, function (b) {
  var k = b.kug(1.2, 0.42, 1.2, 0, 0.42, 0, 'zweit'), i; b.kug(0.85, 0.4, 0.8, -1.5, 0.38, -0.2, 'haupt'); b.kug(0.55, 0.32, 0.5, -2.3, 0.32, 0, 'zweit');
  for (i = 1; i < 6; i++) b.kug(1.18 - i * 0.03, 0.4, 1.18 - i * 0.03, Math.sin(i * 1.0) * 0.2, 0.42 + i * 0.52, 0, i % 2 ? 'haupt' : 'zweit', { auf: k });
  var h = b.kug(1.5, 1.32, 1.36, 0.05, 4.05, 0.12, 'haupt'); [1, -1].forEach(function (s) { b.zier(h, 'kug', [0.46, 0.56, 0.3], 0.05 + s * 0.56, 4.28, 1.2, 'weiss'); b.zier(h, 'kug', [0.24, 0.3, 0.18], 0.05 + s * 0.5, 4.24, 1.44, 'schwarz'); b.zier(h, 'kug', [0.08, 0.09, 0.06], 0.05 + s * 0.44, 4.36, 1.6, 'weiss'); b.zier(h, 'kug', [0.24, 0.15, 0.1], 0.05 + s * 1.05, 3.72, 1.0, 'rosa'); });
  for (i = -3; i <= 3; i++) b.zier(h, 'kug', [0.09, 0.07, 0.07], 0.05 + i * 0.13, 3.5 + i * i * 0.018, 1.36 - i * i * 0.012, 'dunkel');
  var m = b.cyl(1.28, 0.26, 'y', 0.05, 5.2, 0.1, 'akzent'), o = b.cyl(1.0, 0.55, 'y', 0.05, 5.55, 0.1, 'akzent', { oben: 0.9 }); b.zier(o, 'box', [1.2, 0.1, 0.28], 0.05, 5.81, 0.1, 'dunkel'); b.zier(o, 'box', [0.28, 0.1, 1.2], 0.05, 5.81, 0.1, 'dunkel');
});
w('w_dreher', 'Schraubendreher', { haupt: '#e5483b', zweit: '#f2b632', akzent: '#3c7fd0' }, function (b) { b.box(3.4, 0.8, 2.4, 0, 0.4, 0, 'holz', { rund: 0.12 }); b.cyl(0.6, 0.2, 'y', 0, 0.92, 0, 'akzent'); b.cyl(0.46, 0.18, 'y', 1.1, 0.9, 0.6, 'gruen3'); b.cyl(0.46, 0.18, 'y', -1.1, 0.9, 0.6, 'zweit'); b.cyl(0.17, 2.0, 'y', 0, 2.0, 0, 'chrom'); b.cyl(0.46, 0.3, 'y', 0, 3.05, 0, 'zweit'); var g = b.cyl(0.62, 1.9, 'y', 0, 4.1, 0, 'haupt', { oben: 0.7 }); for (var i = 0; i < 8; i++) { var a = i * PI / 4; b.zier(g, 'box', [0.16, 1.5, 0.12], Math.cos(a) * 0.66, 4.1, Math.sin(a) * 0.66, 'zweit', { dreh: [0, -a + PI / 2, 0] }); } });
w('w_akku', 'Akkuschrauber', { haupt: '#ff9a1f', zweit: '#333b46', akzent: '#ffd34a' }, function (b) { b.box(1.9, 0.75, 1.5, -0.9, 0.4, 0, 'zweit', { rund: 0.2 }); b.box(1.6, 0.28, 1.2, -0.9, 0.9, 0, 'akzent'); b.box(0.95, 2.1, 0.95, -0.78, 1.95, 0, 'zweit', { rund: 0.3, dreh: [0, 0, 0.14] }); var k = b.box(2.9, 1.35, 1.35, -0.3, 3.45, 0, 'haupt', { rund: 0.45 }); b.zier(k, 'box', [1.5, 0.3, 1.42], -0.5, 3.45, 0, 'zweit', { rund: 0.1 }); b.box(0.24, 0.55, 0.5, -0.1, 2.5, 0, 'rot', { rund: 0.1 }); b.cyl(0.56, 0.45, 'x', 1.32, 3.45, 0, 'zweit'); b.cyl(0.5, 0.5, 'x', 1.75, 3.45, 0, 'chrom', { oben: 0.36 }); b.cyl(0.13, 1.1, 'x', 2.5, 3.45, 0, 'chrom'); });
w('w_amboss', 'Amboss', { haupt: '#5c6673', zweit: '#e0563b', akzent: '#f2b632' }, function (b) { b.cyl(1.35, 1.3, 'y', 0, 0.65, 0, 'dunkelholz', { oben: 1.2 }); b.box(2.0, 0.4, 1.3, 0, 1.5, 0, 'haupt'); b.box(1.2, 0.7, 0.9, 0, 2.0, 0, 'haupt'); b.box(3.0, 0.7, 1.35, 0, 2.65, 0, 'haupt', { rund: 0.14 }); b.cyl(0.35, 1.2, 'x', 2.0, 2.72, 0, 'haupt', { oben: 0.08 }); b.cyl(0.42, 0.2, 'y', -0.6, 3.1, 0, 'licht'); b.box(1.1, 0.75, 0.75, 0.35, 4.0, 0, 'chrom', { dreh: [0, 0, 0.35] }); b.cyl(0.16, 2.4, 'x', 1.55, 4.5, 0, 'holz', { dreh: [0, 0, 0.42] }); });
w('w_bank', 'Drehbank', { haupt: '#2f9a8f', zweit: '#f3e6c8', akzent: '#e5483b' }, function (b) { [1, -1].forEach(function (s) { b.box(0.9, 1.3, 1.6, s * 1.7, 0.65, 0, 'dunkel'); }); b.box(5.0, 0.5, 1.9, 0, 1.5, 0, 'haupt', { rund: 0.12 }); var k = b.box(1.5, 1.7, 1.6, -1.7, 2.6, 0, 'haupt', { rund: 0.18 }); b.zier(k, 'cyl', [0.22, 0.1], -1.95, 2.95, 0.84, 'akzent', { achse: 'z' }); b.zier(k, 'cyl', [0.22, 0.1], -1.4, 2.95, 0.84, 'licht', { achse: 'z' }); b.zier(k, 'box', [0.9, 0.3, 0.08], -1.7, 2.35, 0.82, 'zweit'); b.cyl(0.7, 0.4, 'x', -0.75, 2.65, 0, 'chrom'); b.cyl(0.3, 1.9, 'x', 0.35, 2.65, 0, 'gold'); b.box(0.7, 1.2, 1.1, 1.75, 2.35, 0, 'zweit', { rund: 0.14 }); b.cyl(0.36, 0.2, 'x', 2.2, 2.65, 0, 'akzent'); b.box(0.5, 0.7, 0.7, 0.5, 2.05, 0.6, 'akzent'); });
w('w_presse', 'Stanzpresse', { haupt: '#3c6fc0', zweit: '#f2b632', akzent: '#e5483b' }, function (b) { b.box(3.6, 0.8, 2.4, 0, 0.4, 0, 'haupt', { rund: 0.14 }); [1, -1].forEach(function (s) { b.cyl(0.22, 3.2, 'y', s * 1.35, 2.4, 0, 'chrom'); }); var k = b.box(3.4, 1.2, 2.0, 0, 4.4, 0, 'haupt', { rund: 0.2 }); b.zier(k, 'box', [2.6, 0.4, 0.08], 0, 4.4, 1.02, 'zweit'); b.box(2.3, 0.6, 1.5, 0, 2.95, 0, 'zweit', { rund: 0.1 }); b.cyl(0.5, 0.9, 'y', 0, 3.6, 0, 'chrom'); b.box(2.0, 0.2, 1.3, 0, 0.92, 0, 'chrom'); b.cyl(0.5, 0.22, 'y', 0, 1.14, 0, 'akzent'); b.cyl(0.3, 0.3, 'y', 1.1, 5.15, 0, 'licht'); });
w('w_band', 'Förderband', { haupt: '#e5483b', zweit: '#f2b632', akzent: '#3c7fd0' }, function (b) { [1.9, -1.9].forEach(function (x) { b.box(0.5, 1.7, 1.5, x, 0.85, 0, 'dunkel'); }); b.box(5.4, 0.55, 1.9, 0, 1.95, 0, 'zweit', { rund: 0.2 }); b.box(5.2, 0.16, 1.5, 0, 2.28, 0, 'reifen'); [2.6, -2.6].forEach(function (x) { b.cyl(0.36, 1.6, 'z', x, 1.95, 0, 'chrom'); }); [[-1.7, 'haupt'], [-0.1, 'akzent'], [1.5, 'gruen3']].forEach(function (q) { var k = b.box(1.1, 0.85, 1.1, q[0], 2.82, 0, q[1], { rund: 0.12 }); b.zier(k, 'cyl', [0.3, 0.12], q[0], 3.3, 0, 'chrom'); b.zier(k, 'box', [0.4, 0.06, 0.1], q[0], 3.38, 0, 'dunkel'); }); });
w('w_ofen', 'Schmelzofen', { haupt: '#8d4a35', zweit: '#f2b632', akzent: '#59616d' }, function (b) { b.box(3.6, 0.5, 2.8, 0, 0.25, 0, 'stein2'); var k = b.box(3.2, 2.6, 2.4, 0, 1.8, 0, 'haupt', { rund: 0.2, stoff: 'stein' }); b.zier(k, 'cyl', [0.95, 0.2], 0, 1.7, 1.22, 'akzent', { achse: 'z' }); b.zier(k, 'cyl', [0.74, 0.24], 0, 1.7, 1.26, 'glut', { achse: 'z', stoff: 'licht' }); b.box(3.4, 0.3, 2.6, 0, 3.25, 0, 'akzent'); b.cyl(0.55, 2.0, 'y', -0.8, 4.4, -0.3, 'akzent', { oben: 0.45 }); b.cyl(0.66, 0.25, 'y', -0.8, 5.4, -0.3, 'zweit'); b.cyl(0.6, 0.75, 'y', 0.9, 3.8, 0.3, 'chrom', { oben: 0.75 }); b.cyl(0.6, 0.12, 'y', 0.9, 4.18, 0.3, 'glut', { stoff: 'licht' }); });
w('w_arm', 'Roboterarm', { haupt: '#f2f4f7', zweit: '#ff8a2b', akzent: '#3c7fd0' }, function (b) { b.cyl(1.4, 0.45, 'y', 0, 0.22, 0, 'dunkel'); b.cyl(1.0, 0.8, 'y', 0, 0.85, 0, 'zweit', { oben: 0.85 }); b.kug(0.75, 0.75, 0.75, 0, 1.7, 0, 'haupt'); b.box(0.75, 2.5, 0.75, -0.5, 2.9, 0, 'zweit', { rund: 0.28, dreh: [0, 0, 0.38] }); b.kug(0.66, 0.66, 0.66, -1.0, 4.1, 0, 'haupt'); b.box(2.5, 0.66, 0.66, 0.2, 4.4, 0, 'zweit', { rund: 0.26, dreh: [0, 0, 0.24] }); b.kug(0.52, 0.52, 0.52, 1.4, 4.65, 0, 'haupt'); b.cyl(0.3, 0.9, 'y', 1.5, 3.95, 0, 'chrom'); [1, -1].forEach(function (s) { b.box(0.2, 0.7, 0.4, 1.5 + s * 0.36, 3.2, 0, 'dunkel', { dreh: [0, 0, s * 0.15] }); }); b.cyl(0.42, 0.2, 'y', 1.5, 2.75, 0, 'akzent'); b.cyl(0.14, 0.7, 'y', 1.5, 2.4, 0, 'chrom'); });
w('w_kran', 'Magnetkran', { haupt: '#f2b632', zweit: '#e5483b', akzent: '#3c7fd0' }, function (b) { b.box(2.4, 0.5, 2.0, -1.0, 0.25, 0, 'dunkel'); b.box(0.9, 4.2, 0.9, -1.2, 2.6, 0, 'haupt', { rund: 0.1 }); b.box(4.6, 0.7, 0.8, 0.4, 4.85, 0, 'haupt', { rund: 0.1 }); b.box(1.3, 1.1, 1.3, -1.1, 3.4, 0.35, 'glas', { rund: 0.16 }); b.box(0.9, 0.9, 1.0, -2.1, 4.6, 0, 'akzent'); b.cyl(0.07, 1.3, 'y', 2.0, 3.9, 0, 'dunkel'); b.cyl(0.95, 0.5, 'y', 2.0, 3.05, 0, 'zweit'); b.cyl(1.0, 0.16, 'y', 2.0, 2.74, 0, 'chrom'); [[1.5, 2.4, 'akzent'], [2.4, 2.35, 'gruen3'], [2.0, 2.0, 'haupt']].forEach(function (q) { b.cyl(0.36, 0.2, 'y', q[0], q[1], 0.2, q[2], { dreh: [0.5, 0, 0.4] }); }); });
w('w_fabrik', 'Schrauben-Fabrik', { haupt: '#d8604a', zweit: '#f3e6c8', akzent: '#3c7fd0' }, function (b) { b.box(5.0, 0.4, 3.2, 0, 0.2, 0, 'gruen'); var k = b.box(4.4, 1.7, 2.4, 0, 1.25, 0, 'haupt', { rund: 0.08 }); [-1.5, -0.5, 0.5, 1.5].forEach(function (x) { b.zier(k, 'box', [0.6, 0.6, 0.08], x, 1.5, 1.22, 'licht'); }); [-1.45, 0, 1.45].forEach(function (x) { b.keil(1.42, 0.8, 2.4, x, 2.5, 0, 'zweit'); }); b.cyl(0.4, 2.4, 'y', -1.8, 3.3, -0.7, 'haupt', { oben: 0.32 }); b.cyl(0.4, 2.0, 'y', -0.9, 3.1, -0.7, 'haupt', { oben: 0.32 }); b.zier(k, 'kug', [0.5, 0.4, 0.4], -1.7, 4.9, -0.7, 'weiss'); b.zier(k, 'kug', [0.66, 0.5, 0.5], -1.2, 5.3, -0.7, 'weiss'); var s = b.cyl(0.95, 0.3, 'z', 1.5, 3.5, 0.5, 'gold'); b.zier(s, 'box', [1.1, 0.26, 0.1], 1.5, 3.5, 0.66, 'dunkel'); b.zier(s, 'box', [0.26, 1.1, 0.1], 1.5, 3.5, 0.66, 'dunkel'); });
w('w_dock', 'Orbital-Werft', { haupt: '#eef1f6', zweit: '#ff8a2b', akzent: '#5aa8ff' }, function (b) { b.kug(1.15, 1.15, 1.15, 0, 2.8, 0, 'haupt'); b.cyl(2.5, 0.4, 'y', 0, 2.8, 0, 'zweit', { dreh: [0.25, 0, 0.2] }); b.kug(1.2, 1.2, 1.2, 0, 2.85, 0, 'haupt'); [1, -1].forEach(function (s) { b.cyl(0.14, 1.6, 'x', s * 2.4, 2.8 + s * 0.5, 0, 'chrom', { dreh: [0, 0, 0.2] }); b.box(1.9, 0.12, 2.2, s * 3.5, 2.8 + s * 0.72, 0, 'akzent', { dreh: [0.35, 0, 0.2], stoff: 'glas' }); }); b.cyl(0.3, 1.2, 'y', 0, 4.4, 0, 'chrom', { oben: 0.12 }); b.kug(0.24, 0.24, 0.24, 0, 5.1, 0, 'licht'); b.cyl(0.6, 0.9, 'y', 0, 1.4, 0, 'dunkel', { oben: 0.8 }); });
w('w_planet', 'Planet Mutter', { haupt: '#f0b63c', zweit: '#7a5be0', akzent: '#62e3ea' }, function (b) { var k = b.kug(2.0, 2.0, 2.0, 0, 2.9, 0, 'haupt', { stoff: 'metall' }); b.cyl(3.2, 0.14, 'y', 0, 2.9, 0, 'zweit', { dreh: [0.35, 0, 0.25] }); b.cyl(2.66, 0.18, 'y', 0, 2.9, 0, 'akzent', { dreh: [0.35, 0, 0.25] }); b.kug(2.04, 2.04, 2.04, 0, 2.9, 0, 'haupt', { stoff: 'metall' }); [[0.7, 3.5, 1.75], [-0.8, 2.9, 1.75], [0.5, 2.0, 1.75]].forEach(function (q) { b.zier(k, 'cyl', [0.42, 0.2], q[0], q[1], q[2] + 0.1, 'chrom', { achse: 'z' }); b.zier(k, 'box', [0.5, 0.12, 0.1], q[0], q[1], q[2] + 0.24, 'dunkel'); }); b.kug(0.45, 0.45, 0.45, 2.5, 5.0, 0.4, 'weiss'); });

/* Lackierung: kommt ein Gerät später noch einmal dran, sieht es anders aus (Farben gedreht) */
function hsl(hex) { var r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255, a = Math.max(r, g, b), i = Math.min(r, g, b), l = (a + i) / 2, d = a - i, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = !d ? 0 : a === r ? ((g - b) / d + 6) % 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; }
function hex(h, s, l) { h = ((h % 360) + 360) % 360; var f = function (n) { var k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l), v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return ('0' + Math.round(v * 255).toString(16)).slice(-2); }; return '#' + f(0) + f(8) + f(4); }
var DREH = [0, 205, 120, 275, 45, 160, 320, 85];
/* kein Matsch: Oliv und Senf werden zu Sonnengelb oder Apfelgrün, alles bleibt hell und satt */
function sauber(h, s, l) { h = ((h % 360) + 360) % 360; if (h > 44 && h < 100) { h = h < 64 ? 43 : 104; s = Math.max(s, 0.62); l = Math.min(0.62, Math.max(l, h < 60 ? 0.56 : 0.45)); } else if (l < 0.34 && s > 0.2) l = 0.34 + l * 0.2; return hex(h, s, l); }
SW.palette = function (id, v) { var p = P[id].pal; if (v && P[id].lacke) return P[id].lacke[(v - 1) % P[id].lacke.length]; if (P[id].boss) v = v ? ((v - 1) % 3) * 2 + 1 : 0; v = v || 0; if (!v) return p; var d = DREH[v % DREH.length], o = {}, k; for (k in p) { var c = hsl(p[k]); if (c[1] < 0.22) { c[1] = 0.34 + (v % 3) * 0.1; c[2] = Math.min(0.78, Math.max(0.36, c[2] * 0.92)); c[0] = k === 'haupt' ? 30 : c[0]; } o[k] = sauber(c[0] + d, c[1], c[2]); } return o; };

/* Anzahl Teile je Plan einmal zählen (für die Zahl der Abdeckplatten) */
Object.keys(P).forEach(function (id) { var z = 0; Object.defineProperty(P[id], 'n', { get: function () { if (!z) { var B = new SW.kern.Bau(function () { return 0.5; }); P[id].bau(B, function () { return 0.5; }); z = B.t.length; } return z; } }); });
SW.PLAENE = P;
})();
if (typeof document === "undefined") Schraubwerk.kern.rechnerSein(); else {
/* 🔩 Drehwurm – Teil 3: die 3D-Welt (19.12.2026)
   Hauptbild (Plattenstapel oder drehbares Gerät) + davor eine zweite Ebene in Bildpunkten: Kisten und Ablage, in die die
   Schrauben wirklich hineinfliegen. Gezeichnet wird nur, wenn sich etwas bewegt (Akku). Alle Formen und Texturen selbst gerechnet. */
(function () {
'use strict';
var SW = window.Schraubwerk = window.Schraubwerk || {}, T = window.THREE, PI = Math.PI, TAU = PI * 2;

/* Farben der Schrauben – jede hat dazu ihren eigenen Antrieb (Kreuz, Schlitz, Sechskant …), damit man sie auch ohne Farbe erkennt */
var FARBEN = [
  { n: 'Rot', c: '#ee2b2b' }, { n: 'Blau', c: '#1f74f2' }, { n: 'Gelb', c: '#ffc400' }, { n: 'Grün', c: '#1fae3d' }, { n: 'Lila', c: '#9136e0' },
  { n: 'Orange', c: '#ff7410' }, { n: 'Türkis', c: '#10c8d2' }, { n: 'Rosa', c: '#ff62b4' }, { n: 'Weiß', c: '#f6f6f2' }];

/* ═════════ Welten: Wand, Licht, Deko im Hintergrund, Brett und Platten ═════════ */
var THEMEN = {
  werkstatt: { w: ['#8a6038', 'planken'], l: '#ffd9a0', t: '#5d3a1f', b: ['#24484a', '#7a4b27'], p: [['holz', '#ecd0a2'], ['holz', '#b57a42'], ['metall', '#b9c3cb'], ['lack', '#d8604a'], ['holz', '#8a5a34'], ['lack', '#e9b949']] },
  spielzeug: { w: ['#f7b8cd', 'punkte'], l: '#fff3dc', t: '#e9d3b4', b: ['#fbf3ea', '#e58fb0'], p: [['acryl', '#ff86b6'], ['acryl', '#6cc4ff'], ['acryl', '#ffd45e'], ['acryl', '#93e08c'], ['acryl', '#b994ff'], ['lack', '#ffffff']] },
  garten: { w: ['#9cc77a', 'planken'], l: '#fff4c8', t: '#8a6138', b: ['#274a33', '#a87542'], p: [['holz', '#f4ecdb'], ['holz', '#a9cc90'], ['holz', '#d98a5e'], ['holz', '#e6c266'], ['holz', '#9c7148'], ['acryl', '#bdf0cc']] },
  hafen: { w: ['#4f8fb5', 'planken'], l: '#ffeccb', t: '#6b5440', b: ['#17344c', '#8d8f8c'], p: [['metall', '#9db6c5'], ['lack', '#f5efe2'], ['lack', '#e0574a'], ['holz', '#c1905c'], ['lack', '#7fc3d6'], ['metall', '#d0a06c']] },
  uhrmacher: { w: ['#4b3a2d', 'streifen'], l: '#ffd08a', t: '#42291a', b: ['#4a1f2a', '#54331c'], p: [['metall', '#e3b552'], ['metall', '#c88352'], ['metall', '#d3d8dc'], ['lack', '#2f6b58'], ['lack', '#f1e3c4'], ['metall', '#a98d52']] },
  rummel: { w: ['#6a3aa8', 'streifen'], l: '#ffc2ea', t: '#51286f', b: ['#2a1650', '#e2b24a'], p: [['acryl', '#ff7db2'], ['acryl', '#62e3ea'], ['lack', '#fff3dd'], ['acryl', '#ffcf5a'], ['acryl', '#b08cff'], ['lack', '#ff6b57']] },
  dschungel: { w: ['#4f7d58', 'quader'], l: '#eeffc0', t: '#5c4a30', b: ['#1c3527', '#77694c'], p: [['stein', '#dcd5b6'], ['stein', '#98b98a'], ['acryl', '#86ecb0'], ['holz', '#b07f4c'], ['metall', '#e2b548'], ['stein', '#c79f78']] },
  eis: { w: ['#bfe6f7', 'kacheln'], l: '#ffffff', t: '#dcebf3', b: ['#1f5b86', '#e4f2f9'], p: [['acryl', '#9be3ff'], ['acryl', '#c6cfff'], ['lack', '#ffffff'], ['metall', '#cbd9e2'], ['acryl', '#a6ffec'], ['lack', '#7cc1ef']] },
  burg: { w: ['#8b7f73', 'quader'], l: '#ffc67e', t: '#513a2a', b: ['#57222a', '#5a4632'], p: [['metall', '#a7afb8'], ['holz', '#a06e40'], ['stein', '#ddd3c3'], ['lack', '#c9962f'], ['lack', '#3d6a9c'], ['holz', '#d3a36a']] },
  meer: { w: ['#1c86a3', 'kacheln'], l: '#c4fff6', t: '#2c6477', b: ['#0b3148', '#c18c52'], p: [['acryl', '#74efe4'], ['metall', '#d39a5c'], ['acryl', '#86c2ff'], ['lack', '#f8edd8'], ['acryl', '#ffab90'], ['metall', '#a9c4c8']] },
  vulkan: { w: ['#7a3a26', 'quader'], l: '#ffa35c', t: '#3a211a', b: ['#231512', '#8d5a35'], p: [['stein', '#b3a197'], ['metall', '#dc8647'], ['metall', '#8d96a2'], ['lack', '#e5482f'], ['metall', '#f0b64a'], ['stein', '#7f7272']] },
  weltraum: { w: ['#333a80', 'paneele'], l: '#bfe0ff', t: '#3a4066', b: ['#14173a', '#aab3c6'], p: [['lack', '#f7f9fd'], ['acryl', '#93aaff'], ['metall', '#bcc5d4'], ['lack', '#ff8a4c'], ['acryl', '#7df5da'], ['metall', '#e0b878']] }
};
/* ═════════ kleine Rechenhelfer ═════════ */
var lim = function (v, a, b) { return v < a ? a : v > b ? b : v; }, misch = function (a, b, t) { return a + (b - a) * t; };
var sanft = function (t) { return t * t * (3 - 2 * t); }, raus3 = function (t) { t = 1 - t; return 1 - t * t * t; }, federn = function (t) { return 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2); };
function zuf(a, b) { return a + Math.random() * (b - a); }
function lin(hex, f) { var c = new T.Color(hex); if (f != null) c.multiplyScalar(f); return [c.r, c.g, c.b]; }
function kreis(r, n, x, y) { var a = []; for (var i = 0; i < n; i++) { var w = i / n * TAU + 0.07 + (x || 0) * 0.013; a.push([(x || 0) + Math.cos(w) * r, (y || 0) + Math.sin(w) * r]); } return a; }
function rundeck(w, h, r, s) { var a = []; s = s || 6; [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(function (e) { for (var i = 0; i <= s; i++) { var v = (e[2] + i / s) * PI / 2; a.push([e[0] * (w / 2 - r) + Math.cos(v) * r, e[1] * (h / 2 - r) + Math.sin(v) * r]); } }); return a; }
function fl(p) { for (var s = 0, i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }

/* Platte mit weich gerundeter Kante und echten Löchern (glatte Glanzlichter statt Facetten). Liegt auf z = 0, oben z = d */
function plattenGeo(aussen, loecher, d, b, uv, ringe, bl) {
  var pos = [], nor = [], uvs = [], far = [], idx = [], con = [aussen.slice()].concat((loecher || []).map(function (l) { return l.slice(); })), prof = [[b * 0.4, 0, -0.75], [0, b * 0.5, 0], [0, d - b, 0]], i, j, k;
  ringe = ringe || 3; uv = uv || 0.2; for (i = 1; i <= ringe; i++) { var a = i / ringe * PI / 2; prof.push([b * (1 - Math.cos(a)), d - b + b * Math.sin(a), Math.sin(a)]); }
  var oben = [], unten = [];
  con.forEach(function (c, ci) {
    if ((fl(c) > 0) !== (ci === 0)) c.reverse(); var n = c.length, nn = [], start = pos.length / 3;
    for (i = 0; i < n; i++) { var p = c[(i + n - 1) % n], q = c[i], r = c[(i + 1) % n], ax = q[1] - p[1], ay = p[0] - q[0], bx = r[1] - q[1], by = q[0] - r[0], la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1, x = ax / la + bx / lb, y = ay / la + by / lb, l = Math.hypot(x, y) || 1; nn.push([x / l, y / l]); }
    for (j = 0; j < prof.length; j++) for (i = 0; i < n; i++) { var P = prof[j], s = Math.sqrt(Math.max(0, 1 - P[2] * P[2])), eb = P[0] * (ci && bl ? bl / b : 1), X = c[i][0] - nn[i][0] * eb, Y = c[i][1] - nn[i][1] * eb; pos.push(X, Y, P[1]); nor.push(nn[i][0] * s, nn[i][1] * s, P[2]); uvs.push(X * uv, Y * uv); var hl = j < 2 ? 0.62 : j === 2 ? 0.8 : j === prof.length - 1 ? 1.12 : 1.42; far.push(hl, hl, hl); if (j === 0) { (unten[ci] = unten[ci] || []).push(new T.Vector2(X, Y)); } if (j === prof.length - 1) (oben[ci] = oben[ci] || []).push(new T.Vector2(X, Y)); }
    for (j = 0; j < prof.length - 1; j++) for (i = 0; i < n; i++) { var A = start + j * n + i, B = start + j * n + (i + 1) % n, C = A + n, D = B + n; idx.push(A, B, D, A, D, C); }
  });
  [[oben, d, 1], [unten, 0, -1]].forEach(function (q) {
    var f = T.ShapeUtils.triangulateShape(q[0][0], q[0].slice(1)), s = pos.length / 3;
    q[0].forEach(function (c) { c.forEach(function (v) { pos.push(v.x, v.y, q[1]); nor.push(0, 0, q[2]); uvs.push(v.x * uv, v.y * uv); far.push(1, 1, 1); }); });
    f.forEach(function (t) { if (q[2] > 0) idx.push(s + t[0], s + t[1], s + t[2]); else idx.push(s + t[0], s + t[2], s + t[1]); });
  });
  var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); g.setAttribute('kante', new T.Float32BufferAttribute(far, 3)); g.setIndex(idx); return g;
}
/* Kasten mit runden Kanten */
function kasten(w, h, d, r) {
  r = Math.min(r, w * 0.49, h * 0.49, d * 0.49); var n = 7, g = new T.BoxGeometry(w, h, d, n, n, n), p = g.attributes.position, m = g.attributes.normal, u = g.attributes.uv, H = [w / 2, h / 2, d / 2], dm = [w, h, d];
  for (var i = 0; i < p.count; i++) {
    var v = [p.getX(i), p.getY(i), p.getZ(i)], inn = [], q = [], l = 0, k;
    for (k = 0; k < 3; k++) { var t = Math.round((v[k] / dm[k] + 0.5) * n), s = t <= 3 ? -1 : 1, e = t <= 3 ? 3 - t : t - 4, voll = Math.abs(Math.abs(v[k]) - H[k]) < 1e-5 && (k === (Math.abs(m.getX(i)) > 0.5 ? 0 : Math.abs(m.getY(i)) > 0.5 ? 1 : 2)); inn[k] = s * (H[k] - r); q[k] = voll ? s * r : s * r * Math.tan(e / 3 * PI / 4); l += q[k] * q[k]; }
    l = Math.sqrt(l); p.setXYZ(i, inn[0] + q[0] / l * r, inn[1] + q[1] / l * r, inn[2] + q[2] / l * r); m.setXYZ(i, q[0] / l, q[1] / l, q[2] / l);
    var mx = Math.abs(q[0]) >= r * 0.999, my = Math.abs(q[1]) >= r * 0.999; u.setXY(i, (mx ? p.getZ(i) : p.getX(i)) * 0.3, (mx ? p.getY(i) : my ? p.getZ(i) : p.getY(i)) * 0.3);
  }
  return g;
}
function walze(r, h, ro) { if (ro == null) ro = r; var b = Math.min(0.07, h * 0.3, r * 0.3, Math.max(0.02, ro * 0.3)), p = [new T.Vector2(0, -h / 2)], i, a; for (i = 0; i <= 4; i++) { a = i / 4 * PI / 2; p.push(new T.Vector2(r - b + Math.sin(a) * b, -h / 2 + b - Math.cos(a) * b)); } for (i = 0; i <= 4; i++) { a = i / 4 * PI / 2; p.push(new T.Vector2(ro - b + Math.cos(a) * b, h / 2 - b + Math.sin(a) * b)); } p.push(new T.Vector2(0, h / 2)); return new T.LatheGeometry(p, 40); }
function dach(w, h, d) { var g = plattenGeo([[-w / 2 + 0.02, -h / 2], [w / 2 - 0.02, -h / 2], [0, h / 2]].reduce(function (a, q, i, l) { var n = l[(i + 1) % 3], v = l[(i + 2) % 3], r = 0.07, x = Math.hypot(n[0] - q[0], n[1] - q[1]), y = Math.hypot(v[0] - q[0], v[1] - q[1]); a.push([q[0] + (v[0] - q[0]) / y * r, q[1] + (v[1] - q[1]) / y * r], [q[0] + ((n[0] - q[0]) / x + (v[0] - q[0]) / y) * r * 0.3, q[1] + ((n[1] - q[1]) / x + (v[1] - q[1]) / y) * r * 0.3], [q[0] + (n[0] - q[0]) / x * r, q[1] + (n[1] - q[1]) / x * r]); return a; }, []), [], d, 0.05, 0.3); g.translate(0, 0, -d / 2); return g; }
/* mehrere Formen zu einer verschmelzen, Farbe steckt in den Ecken */
function verschmelze(l) {
  var n = 0, o = 0; l = l.map(function (q) { var g = q.g.index ? q.g.toNonIndexed() : q.g.clone(); if (q.m) g.applyMatrix4(q.m); n += g.attributes.position.count; return { g: g, c: q.c }; });
  var P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
  l.forEach(function (q) { var k = q.g.attributes.position.count; P.set(q.g.attributes.position.array, o * 3); N.set(q.g.attributes.normal.array, o * 3); for (var i = 0; i < k; i++) C.set(q.c, (o + i) * 3); o += k; q.g.dispose(); });
  var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); return g;
}
function ver(x, y, z) { return new T.Matrix4().makeTranslation(x, y, z); }

/* ═════════ Schrauben: Kopf mit echter Vertiefung, Scheibe, Gewinde ═════════ */
function antrieb(k, s) {
  var o = [], i, w; s = s || 1; function z(a) { return a.map(function (p) { return [p[0] * s, p[1] * s]; }); }
  switch (k) {
    case 0: w = 0.062; o = [[[w, w], [w, 0.235], [-w, 0.235], [-w, w], [-0.235, w], [-0.235, -w], [-w, -w], [-w, -0.235], [w, -0.235], [w, -w], [0.235, -w], [0.235, w]]]; break;
    case 1: o = [rundeck(0.5, 0.13, 0.03, 2)]; break;
    case 2: o = [kreis(0.205, 6)]; break;
    case 3: { var a = []; for (i = 0; i < 36; i++) { w = i / 36 * TAU; var r = 0.185 + 0.05 * Math.cos(6 * w); a.push([Math.cos(w) * r, Math.sin(w) * r]); } o = [a]; break; }
    case 4: o = [rundeck(0.31, 0.31, 0.03, 2)]; break;
    case 5: o = [[[0, 0.25], [-0.225, -0.14], [0.225, -0.14]]]; break;
    case 6: o = [kreis(0.078, 14, -0.145, 0), kreis(0.078, 14, 0.145, 0)]; break;
    case 7: { var h = []; for (i = 0; i < 28; i++) { w = i / 28 * TAU; h.push([Math.pow(Math.sin(w), 3) * 0.225, (13 * Math.cos(w) - 5 * Math.cos(2 * w) - 2 * Math.cos(3 * w) - Math.cos(4 * w)) / 16 * 0.215 + 0.02]); } o = [h]; break; }
    default: { var b = []; for (i = 0; i < 40; i++) { w = i / 40 * TAU; r = 0.16 + 0.075 * Math.cos(4 * w + PI); b.push([Math.cos(w) * r, Math.sin(w) * r]); } o = [b]; }
  }
  return o.map(z);
}
var GEO = {};
function schraubeGeo(k) {
  if (GEO['s' + k]) return GEO['s' + k];
  var c = k < 0 ? '#59606b' : FARBEN[k].c, zp = [new T.Vector2(0, -0.8), new T.Vector2(0.05, -0.8)], i; for (i = 0; i <= 8; i++) { zp.push(new T.Vector2(0.185, -0.7 + i * 0.082), new T.Vector2(0.135, -0.66 + i * 0.082)); } zp.push(new T.Vector2(0.17, 0.01));
  var sch = new T.LatheGeometry([new T.Vector2(0.15, 0), new T.Vector2(0.43, 0), new T.Vector2(0.45, 0.012), new T.Vector2(0.45, 0.028), new T.Vector2(0.42, 0.045), new T.Vector2(0.2, 0.045)], 34), auf = new T.Matrix4().makeRotationX(PI / 2);
  var li = [{ g: new T.LatheGeometry(zp, 12), c: lin('#cfd4da'), m: auf }, { g: sch, c: lin('#e9edf1'), m: auf }, { g: plattenGeo(kreis(0.39, 36), k < 0 ? [] : antrieb(k), 0.135, 0.062, 0.2, 4, 0.018), c: lin(c), m: ver(0, 0, 0.035) }];
  if (k >= 0) li.push({ g: new T.CircleGeometry(0.31, 22), c: lin(c, 0.16), m: ver(0, 0, 0.085) });
  return (GEO['s' + k] = verschmelze(li));
}
function ringGeo() { return GEO.ring || (GEO.ring = new T.TorusGeometry(0.46, 0.05, 10, 36)); }
/* Kiste in Schrauben-Maß: drei Fächer, im Fachboden das Antriebs-Zeichen */
var KB = 3.24, KH = 1.5;
function kisteGeo(c) {
  if (GEO['k' + c]) return GEO['k' + c];
  var f = FARBEN[c].c, l = [{ g: plattenGeo(rundeck(KB, KH, 0.3), [-1, 0, 1].map(function (x) { return kreis(0.445, 30, x, 0); }), 0.62, 0.13, 0.2, 5, 0.04), c: lin(f, 0.92) }, { g: plattenGeo(rundeck(KB - 0.06, KH - 0.06, 0.28), [], 0.12, 0.04), c: lin(f, 0.16) }];
  [-1, 0, 1].forEach(function (x) { antrieb(c, 1.1).forEach(function (a) { l.push({ g: plattenGeo(a, [], 0.05, 0.015, 0.2, 1), c: lin(f, 0.55), m: ver(x, 0, 0.1) }); }); });
  return (GEO['k' + c] = verschmelze(l));
}
function deckelGeo(c) {
  if (GEO['d' + c]) return GEO['d' + c]; var f = FARBEN[c].c, l = [{ g: plattenGeo(rundeck(KB + 0.08, KH + 0.08, 0.32), [], 0.22, 0.1, 0.2, 5), c: lin(f) }];
  antrieb(c, 1.75).forEach(function (a) { l.push({ g: plattenGeo(a, [], 0.08, 0.03, 0.2, 2), c: c === 8 ? lin('#8a97a6') : lin('#ffffff', 0.95), m: ver(0, 0, 0.19) }); }); return (GEO['d' + c] = verschmelze(l));
}
function ablageGeo(n) { if (GEO['a' + n]) return GEO['a' + n]; var b = n * 1.14 + 0.34, l = []; for (var i = 0; i < n; i++) l.push(kreis(0.47, 30, (i - (n - 1) / 2) * 1.14, 0)); return (GEO['a' + n] = verschmelze([{ g: plattenGeo(rundeck(b, 1.34, 0.42), l, 0.36, 0.1, 0.2, 4), c: lin('#c3cad3') }, { g: plattenGeo(rundeck(b - 0.06, 1.28, 0.4), [], 0.07, 0.02), c: lin('#20242b') }])); }
var KARTEN = {};
function bild(txt, farbe, gr) {   /* kleine Textur mit Zeichen */
  var k = txt + farbe + gr; if (KARTEN[k]) return KARTEN[k]; var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d', { willReadFrequently: true }); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 ' + (gr || 92) + 'px "SpielSchrift","Segoe UI","Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.fillStyle = farbe || '#fff'; if (txt === '⤵') { [['rgba(10,20,40,.6)', 30], ['#fff', 16]].forEach(function (q) { x.strokeStyle = x.fillStyle = q[0]; x.lineWidth = q[1]; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.arc(44, 78, 40, -PI * 0.62, -0.12); x.stroke(); x.beginPath(); x.moveTo(62, 76); x.lineTo(102, 70); x.lineTo(86, 106); x.closePath(); if (q[1] > 20) { x.lineWidth = 16; x.stroke(); } else { x.lineWidth = 5; x.stroke(); } x.fill(); }); txt = ''; } if (txt === '?') { [['rgba(10,18,34,.75)', 36], ['#fff', 20]].forEach(function (q) { x.strokeStyle = x.fillStyle = q[0]; x.lineWidth = q[1]; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.arc(64, 45, 25, PI * 1.02, PI * 0.26); x.quadraticCurveTo(64, 72, 64, 82); x.stroke(); x.beginPath(); x.arc(64, 109, q[1] > 20 ? 18 : 11, 0, TAU); x.fill(); }); txt = ''; } if (farbe && txt) { x.lineWidth = 14; x.strokeStyle = 'rgba(10,20,40,.55)'; x.lineJoin = 'round'; x.strokeText(txt, 64, 70); } x.fillText(txt, 64, 70);
  var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return (KARTEN[k] = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
}
/* ═════════ Texturen: Holz, gebürstetes Metall, Stein ═════════ */
var TEX = {};
function tex(art) {
  if (TEX[art]) return TEX[art]; var n = 256, c = document.createElement('canvas'); c.width = c.height = n; var x = c.getContext('2d', { willReadFrequently: true }), i, j; x.fillStyle = '#fff'; x.fillRect(0, 0, n, n);
  if (art === 'holz') { for (i = 0; i < 74; i++) { var y = Math.random() * n, a = 0.05 + Math.random() * 0.16; for (j = -1; j < 2; j++) { x.strokeStyle = 'rgba(70,32,8,' + a + ')'; x.lineWidth = 0.6 + Math.random() * 2.4; x.beginPath(); x.moveTo(0, y + j * n); for (var k = 1; k <= 8; k++) x.lineTo(k * 32, y + j * n + Math.sin(k / 8 * TAU + i) * 3.4 * (k < 8 ? 1 : 1) - Math.sin(i) * 3.4); x.stroke(); } } for (i = 0; i < 2; i++) { var ax = 40 + Math.random() * 170, ay = 40 + Math.random() * 170; for (k = 6; k > 0; k--) { x.strokeStyle = 'rgba(70,32,8,.16)'; x.lineWidth = 1.6; x.beginPath(); x.ellipse(ax, ay, k * 4.6, k * 2.1, 0, 0, TAU); x.stroke(); } } }
  else if (art === 'metall') { for (i = 0; i < 900; i++) { x.strokeStyle = (i % 2 ? 'rgba(0,0,0,' : 'rgba(255,255,255,') + (0.03 + Math.random() * 0.05) + ')'; y = Math.random() * n; x.beginPath(); x.moveTo(0, y); x.lineTo(n, y); x.stroke(); } }
  else if (art === 'filz') { for (i = 0; i < 9000; i++) { a = Math.random(); x.strokeStyle = (a < 0.55 ? 'rgba(0,0,0,' : 'rgba(255,255,255,') + (0.05 + Math.random() * 0.09) + ')'; var fx = Math.random() * n, fy = Math.random() * n, fw = Math.random() * TAU; x.lineWidth = 0.7; x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx + Math.cos(fw) * 4, fy + Math.sin(fw) * 4); x.stroke(); } }
  else { for (i = 0; i < 2600; i++) { a = Math.random(); x.fillStyle = (a < 0.6 ? 'rgba(30,24,20,' : 'rgba(255,255,255,') + (0.03 + Math.random() * 0.09) + ')'; x.beginPath(); x.arc(Math.random() * n, Math.random() * n, 0.6 + Math.random() * 3.6, 0, TAU); x.fill(); } }
  var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return (TEX[art] = t);
}
var MAT = {};
function stoff(art, farbe, kante) {
  var k = art + farbe + (kante || ''); if (MAT[k]) return MAT[k]; var m, f = new T.Color(farbe);
  if (kante) { m = stoff(art, farbe).clone(); m.vertexColors = true; return (MAT[k] = m); }
  if (art === 'holz') m = new T.MeshStandardMaterial({ color: f, map: tex('holz'), roughness: 0.52, metalness: 0 });
  else if (art === 'metall') m = new T.MeshStandardMaterial({ color: f, map: tex('metall'), roughness: 0.3, metalness: 0.82 });
  else if (art === 'politur') m = new T.MeshStandardMaterial({ color: f, roughness: 0.17, metalness: 0.9, envMapIntensity: 1.25 });
  else if (art === 'stein') m = new T.MeshStandardMaterial({ color: f, map: tex('stein'), roughness: 0.82, metalness: 0 });
  else if (art === 'acryl') m = new T.MeshStandardMaterial({ color: f, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.8, envMapIntensity: 1.2 });
  else if (art === 'klar') m = new T.MeshStandardMaterial({ color: f, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.4, depthWrite: false, envMapIntensity: 1.6 });
  else if (art === 'glas') m = new T.MeshStandardMaterial({ color: f, roughness: 0.05, metalness: 0.25, envMapIntensity: 1.6 });
  else if (art === 'licht') m = new T.MeshStandardMaterial({ color: f, emissive: f, emissiveIntensity: 0.55, roughness: 0.3 });
  else if (art === 'filz') m = new T.MeshStandardMaterial({ color: f, map: tex('filz'), roughness: 0.96, metalness: 0, envMapIntensity: 0.5 });
  else if (art === 'gummi') m = new T.MeshStandardMaterial({ color: f, roughness: 0.78, metalness: 0 });
  else m = new T.MeshStandardMaterial({ color: f, roughness: 0.27, metalness: 0.04 });
  return (MAT[k] = m);
}
var FEST = { dunkel: ['lack', '#39404a'], chrom: ['metall', '#dfe5ea'], reifen: ['gummi', '#23262b'], glas: ['glas', '#8fcdf0'], licht: ['licht', '#ffe9a0'], rot: ['lack', '#d92b2b'], weiss: ['lack', '#fbfbf8'], schwarz: ['lack', '#191a1f'], holz: ['holz', '#b9814a'], dunkelholz: ['holz', '#70431f'], gold: ['metall', '#efb93c'], gruen: ['stein', '#6fae4e'], gruen2: ['stein', '#4f9a3f'], stein2: ['stein', '#8f887d'], gruen3: ['lack', '#2fae52'], rosa: ['lack', '#ff6f9c'], glut: ['licht', '#ff5a10'], scheibe: ['klar', '#d6f1ff'], eisglas: ['acryl', '#9fe2ff'], solar: ['glas', '#3566c8'] };
var PALSTOFF = { haupt: 'lack', zweit: 'lack', akzent: 'lack' };

/* ═════════ Funken (zweite Ebene) ═════════ */
function Funken(max) {
  this.max = max; this.p = []; var g = this.g = new T.BufferGeometry(); this.P = new Float32Array(max * 3); this.C = new Float32Array(max * 4); this.S = new Float32Array(max);
  g.setAttribute('position', new T.BufferAttribute(this.P, 3)); g.setAttribute('farbe', new T.BufferAttribute(this.C, 4)); g.setAttribute('gr', new T.BufferAttribute(this.S, 1));
  this.m = new T.Points(g, new T.ShaderMaterial({ uniforms: { pr: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'attribute vec4 farbe; attribute float gr; uniform float pr; varying vec4 f; void main(){ f=farbe; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=gr*pr; }',
    fragmentShader: 'varying vec4 f; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=length(q); float k=smoothstep(1.,.15,d)*.55+smoothstep(.42,.0,d)*.8; gl_FragColor=vec4(f.rgb*1.15,f.a*min(k,1.)); if(gl_FragColor.a<.01) discard; }' }));
  this.m.frustumCulled = false; this.m.renderOrder = 90; g.setDrawRange(0, 0);
}
Funken.prototype.los = function (x, y, farbe, n, o) { o = o || {}; var c = new T.Color(farbe); for (var i = 0; i < n; i++) { if (this.p.length >= this.max) this.p.shift(); var w = Math.random() * TAU, v = (o.v || 170) * (0.35 + Math.random() * 0.8); this.p.push({ x: x + zuf(-1, 1) * (o.b || 4), y: y + zuf(-1, 1) * (o.h || 4), a: Math.cos(w) * v, b: Math.sin(w) * v + (o.auf || 50), t: 0, l: zuf(0.35, 0.8) * (o.l || 1), s: zuf(5, 13) * (o.s || 1), g: o.g == null ? 420 : o.g, c: Math.random() < 0.3 ? [1, 1, 1] : [c.r, c.g, c.b] }); } };
Funken.prototype.tick = function (dt) { var k = 0; for (var i = this.p.length - 1; i >= 0; i--) { var q = this.p[i]; q.t += dt; if (q.t > q.l) { this.p.splice(i, 1); continue; } q.b -= q.g * dt; q.x += q.a * dt; q.y += q.b * dt; } for (i = 0; i < this.p.length; i++) { q = this.p[i]; this.P[i * 3] = q.x; this.P[i * 3 + 1] = q.y; this.P[i * 3 + 2] = 200; this.C[i * 4] = q.c[0]; this.C[i * 4 + 1] = q.c[1]; this.C[i * 4 + 2] = q.c[2]; this.C[i * 4 + 3] = 1 - Math.pow(q.t / q.l, 2); this.S[i] = q.s; k++; } this.g.setDrawRange(0, k); ['position', 'farbe', 'gr'].forEach(function (n) { this.g.attributes[n].needsUpdate = true; }, this); return k > 0; };

/* ═════════ Die Welt ═════════ */
function Welt(huelle, o) {
  o = o || {}; this.huelle = huelle; this.ton = o.ton || function () {}; this.handy = /Android|iPhone|iPad|Mobile/.test(navigator.userAgent);
  var r = this.r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (window.SpielBilder) SpielBilder.drei(T, r, (function (w) { return function () { if (!w.tot) w.neuZeichnen(true); }; })(this));   // nach einem Handy-Ausfall: Licht und Spiegelungen neu
  r.setPixelRatio(Math.min(this.handy ? 1.75 : 2, window.devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.04; r.autoClear = false; r.setClearColor(0, 0);
  this.bg = document.createElement('canvas'); this.bg.className = 'sw-bg'; r.domElement.className = 'sw-3d'; this.pult = document.createElement('div'); this.pult.className = 'sw-pult'; huelle.appendChild(this.bg); huelle.appendChild(this.pult); huelle.appendChild(r.domElement);
  var self = this; r.domElement.addEventListener('webglcontextlost', function (e) { e.preventDefault(); }); r.domElement.addEventListener('webglcontextrestored', function () { self.neuZeichnen(true); });
  this.szene = new T.Scene(); this.hud = new T.Scene(); this.cam = new T.PerspectiveCamera(12, 1, 1, 300); this.hcam = new T.OrthographicCamera(0, 100, 0, -100, -900, 900); this.hcam.position.z = 0;
  /* Studio: ergibt die Spiegelungen auf Lack, Metall und Schrauben */
  var es = new T.Scene(), raum = new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true })), rp = raum.geometry.attributes.position, rc = []; for (var i = 0; i < rp.count; i++) { var h = rp.getY(i) / 20, a = h > 0 ? [0.62 + h * 0.5, 0.66 + h * 0.5, 0.74 + h * 0.5] : [0.42 + h * 0.22, 0.36 + h * 0.2, 0.32 + h * 0.18]; rc.push(a[0], a[1], a[2]); } raum.geometry.setAttribute('color', new T.Float32BufferAttribute(rc, 3)); es.add(raum);
  [[9, 5, -7, 11, 9, 5], [5, 9, 11, 5, 8, 3.2], [3, 10, -13, -2, 3, 2.4], [10, 2.4, 0, 14, -5, 4]].forEach(function (q) { var p = new T.Mesh(new T.PlaneGeometry(q[0], q[1]), new T.MeshBasicMaterial({ color: new T.Color(q[5], q[5] * 0.98, q[5] * 0.93), side: T.DoubleSide })); p.position.set(q[2], q[3], q[4]); p.lookAt(0, 0, 0); es.add(p); });
  var pm = new T.PMREMGenerator(r); this.env = pm.fromScene(es, 0.02).texture; pm.dispose(); this.szene.environment = this.hud.environment = this.env; this.szene.environmentIntensity = 0.72; this.hud.environmentIntensity = 0.85;
  this.hemi = new T.HemisphereLight(0xffffff, 0x6b5a50, 0.55); this.szene.add(this.hemi);
  var so = this.sonne = new T.DirectionalLight(0xfff2dd, 2.3); so.castShadow = true; so.shadow.mapSize.set(this.handy ? 1024 : 2048, this.handy ? 1024 : 2048); so.shadow.bias = -0.0006; so.shadow.normalBias = 0.02; so.shadow.radius = 4; this.szene.add(so); this.szene.add(so.target);
  var hl = new T.DirectionalLight(0xffffff, 1.5); hl.position.set(-200, 320, 600); this.hud.add(hl);
  this.matS = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.12, envMapIntensity: 1.1 }); this.matK = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.05 }); this.matA = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.55 });
  this.matGold = stoff('metall', '#ffc93d'); this.matEis = new T.MeshStandardMaterial({ color: 0xd8f3ff, transparent: true, opacity: 0.27, roughness: 0.05, flatShading: true, envMapIntensity: 1.7, depthWrite: false }); this.matEisR = new T.MeshStandardMaterial({ color: 0xe9f9ff, transparent: true, opacity: 0.92, roughness: 0.12, flatShading: true, envMapIntensity: 1.3 }); this.matEisZ = new T.MeshBasicMaterial({ color: 0x1f5f9e, toneMapped: false }); this.matLoch = new T.MeshBasicMaterial({ color: 0x0c0a0a }); this.matRost = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0.05, flatShading: true, envMapIntensity: 0.6 });
  this.matSchein = new T.MeshBasicMaterial({ color: 0xfff6c0, transparent: true, opacity: 0.9, depthTest: false, toneMapped: false });
  this.wurzel = new T.Group(); this.szene.add(this.wurzel); this.hw = new T.Group(); this.hud.add(this.hw); this.funken = new Funken(260); this.hud.add(this.funken.m); this.funken.m.material.uniforms.pr.value = r.getPixelRatio();
  this.zeit = 0; this.an = []; this.gier = 0.5; this.nick = 0.3; this.vg = 0; this.vn = 0; this.zoom = 1; this.schiebX = 0; this.schiebY = 0; this.wackel = 0;
  this.raender = { oben: 46, unten: 84 }; this.teile = []; this.schr = []; this.kb = []; this.abl = []; this.vor = []; this.thema = null; this.letzte = 0; this.dreck = 3; this.tot = false;
  this._lauf = function (t) { self.lauf(t); }; this.raf = requestAnimationFrame(this._lauf);
}
var W = Welt.prototype;
W.neuZeichnen = function (schatten) { this.dreck = Math.max(this.dreck, 2); if (schatten) this.r.shadowMap.needsUpdate = true; };
/* Zeitleiste: ab wann, wie lange, was */
W.anim = function (ab, dauer, fn, ende, haupt) { this.an.push({ a: this.zeit + ab, d: Math.max(0.001, dauer), f: fn, e: ende, h: haupt }); };
W.nach = function (ab, fn) { this.an.push({ a: this.zeit + ab, d: 0.001, f: null, e: fn }); };
W.lauf = function (t) {
  if (this.tot) return; this.raf = requestAnimationFrame(this._lauf);
  var dt = this.letzte ? Math.min(0.05, (t - this.letzte) / 1000) : 0.016; this.letzte = t; if (document.hidden || this.pause) return; this.schritt(dt);
};
W.schritt = function (dt) {
  var bew = false, schatten = false; this.zeit += dt;
  if (this.an.length) { var l = this.an, rest = []; this.an = []; for (var i = 0; i < l.length; i++) { var q = l[i]; if (this.zeit < q.a) { rest.push(q); if (q.f) bew = bew || q.a - this.zeit < 0.05; continue; } var p = Math.min(1, (this.zeit - q.a) / q.d); if (q.f) q.f(p); bew = true; if (q.h) schatten = true; if (p >= 1) { if (q.e) q.e(); } else rest.push(q); } this.an = rest.concat(this.an); }
  if (Math.abs(this.vg) + Math.abs(this.vn) > 0.004 && !this.haelt) { this.gier += this.vg * dt; this.nick = lim(this.nick + this.vn * dt, -0.35, 1.25); var f = Math.pow(0.02, dt); this.vg *= f; this.vn *= f; bew = true; this.kamera(); }
  if (this.auto) { this.gier += this.auto * dt; bew = true; this.kamera(); }
  if (this.wackel > 0.001) { this.wackel *= Math.pow(0.006, dt); bew = true; this.kamera(); }
  if (this.funken.p.length) { this.funken.tick(dt); bew = true; }
  if (this.konf) { bew = true; this.konfTick(dt); }
  if (bew) this.dreck = Math.max(this.dreck, 1);
  if (this.dreck > 0) { this.dreck--; if (schatten) this.r.shadowMap.needsUpdate = true; this.male(); }
};
W.male = function () { var r = this.r; r.clear(); if (this.L || this.schau) r.render(this.szene, this.cam); if (!this.ohneHud) { r.clearDepth(); r.render(this.hud, this.hcam); } };

/* ───── Größe, Kamera, Platz für Kisten und Ablage ───── */
W.groesse = function () {
  var w = this.huelle.clientWidth, h = this.huelle.clientHeight; if (!w || !h) return; var neu = w !== this.cw || h !== this.ch; this.cw = w; this.ch = h;
  if (neu) { this.r.setSize(w, h); this.r.domElement.style.width = w + 'px'; this.r.domElement.style.height = h + 'px'; this.hcam.right = w; this.hcam.top = 0; this.hcam.left = 0; this.hcam.bottom = -h; this.hcam.updateProjectionMatrix(); if (this.thema) this.hintergrund(); }
  this.ordne(); this.kamera(); this.neuZeichnen(true);
};
/* Platz unter dem Feld freihalten (Sprechblase), weich */
W.platzUnten = function (px) { var self = this, v = this.feldUnten || 0; if (v === px) return; this.an = this.an.filter(function (q) { return !q.pu; }); this.anim(0, 0.28, function (t) { self.feldUnten = misch(v, px, sanft(t)); if (self.L) { self.ordne(); self.kamera(); self.neuZeichnen(); } }); this.an[this.an.length - 1].pu = 1; };
W.ordne = function () {
  if (this.quer) return this.ordneQuer(); if (!this.cw) return; var L = this.L, w = this.cw, R = this.raender, n = L ? L.offen : 3, b = Math.min(w, 620), vor = this.vorschauAn === false ? 0 : 1.55, s = Math.min((b - 18) / (n * KB + (n - 1) * 0.22 + (vor ? vor + 0.2 : 0)), this.ch < 560 ? 26 : w > 700 ? 40 : 35), ges = (n * KB + (n - 1) * 0.22 + (vor ? vor + 0.2 : 0)) * s, x0 = (w - ges) / 2, y = R.oben + 8 + KH * s / 2;
  this.ks = s; this.kPos = []; for (var i = 0; i < n; i++) this.kPos.push([x0 + (KB / 2 + i * (KB + 0.22)) * s, y]);
  this.vPos = [[x0 + ges - vor * s / 2, y - KH * s * 0.16], [x0 + ges - vor * s / 2, y + KH * s * 0.33]];
  var na = Math.max(5, this.abl.length), sa = Math.min(s * 1.08, (b - 16) / (na * 1.14 + 0.34), this.ch < 560 ? 26 : 36), ya = y + KH * s / 2 + 9 + 0.67 * sa; this.as = sa; this.aPos = []; for (i = 0; i < na; i++) this.aPos.push([w / 2 + (i - (na - 1) / 2) * 1.14 * sa, ya]); this.aY = ya; this.aX = w / 2; this.aB = (na * 1.14 + 0.34) * sa;
  this.feld = { x: 0, y: ya + 0.67 * sa + 8, w: w, h: this.ch - R.unten - (this.feldUnten || 0) - (ya + 0.67 * sa + 8) };
  var pb = Math.min(w - 8, Math.max(ges, this.aB) + 22), po = R.oben + 1; this.setzeHud(s, sa, (w - pb) / 2, po, pb, ya + 0.67 * sa + 6 - po);
};
W.setzeHud = function (s, sa, px, py, pb, ph) {
  var self = this; this.kb.forEach(function (k, i) { if (k && !k.unterwegs) { k.g.position.set(self.kPos[i][0], -self.kPos[i][1], 0); k.g.scale.setScalar(s); } });
  this.vor.forEach(function (v, i) { v.position.set(self.vPos[i][0], -self.vPos[i][1], -30); v.scale.setScalar(s * (i ? 0.34 : 0.45)); });
  if (this.ablM) { this.ablM.position.set(this.aX, -this.aY, 0); this.ablM.scale.setScalar(sa); }
  this.abl.forEach(function (a, i) { if (a.m && a.m.parent === self.hw && !a.unterwegs) { a.m.position.set(self.aPos[i][0], -self.aPos[i][1], 0.1 * sa); a.m.scale.setScalar(sa); } });
  this.pult.style.cssText = 'display:' + (this.ohneHud ? 'none' : 'block') + ';left:' + px + 'px;width:' + pb + 'px;top:' + py + 'px;height:' + ph + 'px'; this.pultMass = [px, py, pb, ph];
  (this.wo || []).forEach(function (o) { var u = o.userData; if (u.slot != null && self.aPos[u.slot]) { o.position.set(self.aPos[u.slot][0], -self.aPos[u.slot][1], 60); o.scale.setScalar(sa); } else if (u.vor) self.vorOrt(o); });
  if (this.geordnet) this.geordnet(this);
};
/* quer und am PC: links Kisten (zwei nebeneinander) und Ablage, rechts davon das große Spielfeld */
W.ordneQuer = function () {
  if (!this.cw) return; var L = this.L, q = this.quer, R = this.raender, n = L ? L.offen : 3, cb = q.links, na = Math.max(5, this.abl.length), plaetze = n + (this.vorschauAn === false ? 0 : 1), zeilen = Math.ceil(plaetze / 2);
  var s = Math.min((cb - 34) / (2 * KB + 0.3), (this.ch - R.oben - 40) / (zeilen * (KH + 0.26) + 2.0), 56), x0 = cb / 2 - (KB + 0.15) * s + KB * s / 2, y = R.oben + 14 + KH * s / 2, i; this.ks = s; this.kPos = [];
  function platz(i) { return [x0 + (i % 2) * (KB + 0.3) * s, y + Math.floor(i / 2) * (KH + 0.26) * s]; }
  for (i = 0; i < n; i++) this.kPos.push(platz(i)); var v = platz(n); this.vPos = [[v[0] - KB * s * 0.2, v[1]], [v[0] + KB * s * 0.27, v[1]]];
  var sa = Math.min(s * 1.12, (cb - 30) / (na * 1.14 + 0.34), 50), ya = platz(plaetze - 1)[1] + KH * s / 2 + 12 + 0.67 * sa; this.as = sa; this.aPos = []; for (i = 0; i < na; i++) this.aPos.push([cb / 2 + (i - (na - 1) / 2) * 1.14 * sa, ya]);
  this.aY = ya; this.aX = cb / 2; this.aB = (na * 1.14 + 0.34) * sa; this.feld = { x: cb, y: q.oben || 6, w: this.cw - cb - (q.rechts || 0), h: this.ch - (q.oben || 6) - 8 - (this.feldUnten || 0) };
  this.setzeHud(s, sa, 8, R.oben + 2, cb - 14, ya + 0.67 * sa + 10 - R.oben);
};
/* Umriss aus den echten Körpern: je Höhe und Himmelsrichtung der äußerste Punkt */
function umriss(gruppen) {
  var f = {}, v = new T.Vector3(); gruppen.forEach(function (g) { g.updateMatrixWorld(true); g.traverse(function (m) { if (!m.isMesh || m.isInstancedMesh || !m.geometry.attributes.position) return; var p = m.geometry.attributes.position; for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); var r = v.x * v.x + v.z * v.z, se = Math.round(Math.atan2(v.x, v.z) / TAU * 24), k = Math.round(v.y / 0.3) * 100 + se, o = 'o' + se, u = 'u' + se; if (!f[k] || r > f[k][3]) f[k] = [v.x, v.y, v.z, r]; if (!f[o] || v.y > f[o][1] + 1e-3 || (v.y > f[o][1] - 1e-3 && r > f[o][3])) f[o] = [v.x, v.y, v.z, r]; if (!f[u] || v.y < f[u][1]) f[u] = [v.x, v.y, v.z, r]; } }); }); return Object.keys(f).map(function (k) { return f[k]; });
}
/* Rahmen im Bild (links, rechts, unten, oben) bei Drehung g, Neigung n, Blickhöhe my und Abstand D */
function rahmen(pk, g, n, my, D) {
  var cg = Math.cos(g), sg = Math.sin(g), cn = Math.cos(n), sn = Math.sin(n), a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (var i = 0; i < pk.length; i++) { var p = pk[i], y = p[1] - my, q = p[0] * sg + p[2] * cg, k = D / (D - q * cn - y * sn), X = (p[0] * cg - p[2] * sg) * k, Y = (y * cn - q * sn) * k; if (X < a) a = X; if (X > b) b = X; if (Y < c) c = Y; if (Y > d) d = Y; } return [a, b, c, d];
}
/* passt immer: hoch für jede Drehung, breit genau für diese – beim Drehen atmet die Größe nur ganz leicht */
W.einpassen = function (f, my, fov) {
  var fw = f.w - Math.max(18, f.w * 0.04), fh = Math.max(60, f.h - 14), g = this.gier, n = this.nick, u = this.umr, tan = 2 * Math.tan(fov * PI / 360), pu = this.puB || 40, v, b, i, j;
  for (j = 0; j < 3; j++) {
    var D = this.ch / (pu * tan), key = n.toFixed(3) + '|' + Math.round(pu) + '|' + fw + '|' + fh, w = this.umrW; if (!w || w.k !== key) { w = { k: key, c: 1e9, d: -1e9, b: 0 }; for (i = 0; i < 24; i++) { b = rahmen(u, i / 24 * TAU, n, my, D); w.c = Math.min(w.c, b[2]); w.d = Math.max(w.d, b[3]); w.b = Math.max(w.b, b[1] - b[0]); } this.umrW = w; }
    v = rahmen(u, g, n, my, D); pu = Math.min(fh / (w.d - w.c), fw / (v[1] - v[0]), 1.14 * fw / w.b, 150);
  }
  this.puB = pu; var li = -v[0] * pu - fw / 2, re = v[1] * pu - fw / 2; return { pu: pu, x: li > 0 ? li : re > 0 ? -re : 0, y: (w.c + w.d) / 2 * pu };
};
W.kamera = function () {
  if (!this.cw) return; var c = this.cam, f = this.feldFest ? this.feldFest : this.schau ? this.schauFeld || { x: 0, y: 0, w: this.cw, h: this.ch } : this.feld || { x: 0, y: 0, w: this.cw, h: this.ch }, d3 = this.schau || (this.L && this.L.art === '3d'), m = this.mass || { hw: 4.6, hh: 5.1, y: 0 };
  c.fov = d3 ? 22 : 11; var pu = Math.min((f.w - (this.schau ? 10 : 14)) / (2 * m.hw), Math.max(60, f.h - 8) / (2 * m.hh)) * this.zoom, ein = d3 && this.umr && this.umr.length ? this.einpassen(f, m.y, 22) : null; if (ein) pu = ein.pu * this.zoom; var D = this.ch / (2 * pu * Math.tan(c.fov * PI / 360)), wx = this.wackel * zuf(-1, 1) * 0.05, wy = this.wackel * zuf(-1, 1) * 0.05;
  this.pu = pu; c.aspect = this.cw / this.ch; c.near = Math.max(0.5, D - 14); c.far = D + 16;
  if (d3) { var n = this.nick; c.position.set(Math.sin(this.gier) * Math.cos(n) * D + wx, m.y + Math.sin(n) * D + wy, Math.cos(this.gier) * Math.cos(n) * D); c.lookAt(wx, m.y + wy, 0); }
  else { var t = 0.1; c.position.set(wx, -Math.sin(t) * D + wy, Math.cos(t) * D); c.lookAt(wx, wy, 0.4); }
  c.setViewOffset(this.cw, this.ch, this.cw / 2 - (f.x + f.w / 2) - this.schiebX - (ein ? ein.x * this.zoom : 0), this.ch / 2 - (f.y + f.h / 2) - this.schiebY - (ein ? ein.y * this.zoom : 0), this.cw, this.ch); c.updateProjectionMatrix(); c.updateMatrixWorld(true); if (d3) { this.aufrecht(); this.schattenAn(); }
  /* Licht kommt immer von links oben aus Sicht des Spielers */
  var s = this.sonne, q = s.shadow.camera, e = d3 ? 5.2 : Math.max(m.hw, m.hh) + 1.2; if (d3) { var g = this.gier - 0.75; s.position.set(Math.sin(g) * 9, 13 + m.y, Math.cos(g) * 9); s.target.position.set(0, m.y, 0); this.r.shadowMap.needsUpdate = true; } else { s.position.set(-5.5, 8, 15); s.target.position.set(0, 0, 0); }
  if (q.right !== e) { q.left = q.bottom = -e; q.right = q.top = e; q.near = 1; q.far = 40; q.updateProjectionMatrix(); }
  this.neuZeichnen();
};

/* Zeichen auf schräg liegenden Schrauben stehen immer aufrecht */
var QA = new T.Quaternion(), VA = new T.Vector3();
W.aufrecht = function () {
  var c = this.cam, i; for (i = 0; i < this.schr.length; i++) { var s = this.schr[i], e = s && s.ex, l = e && (e.karten || (e.karten = [e.frage, e.key, e.flamme, e.nr, e.eisG, e.schlossK, e.mag].filter(Boolean))); if (!l || !l.length) continue; s.g.getWorldQuaternion(QA).invert(); VA.setFromMatrixColumn(c.matrixWorld, 1).applyQuaternion(QA); if (VA.x * VA.x + VA.y * VA.y < 0.002) continue; var w = Math.atan2(-VA.x, VA.y); for (var j = 0; j < l.length; j++) l[j].rotation.z = w; }
};

/* ───── Hintergrund: gemalte, unscharfe Kulisse ───── */
W.setzeThema = function (id, runde) { var th = THEMEN[id] || THEMEN.werkstatt; if (this.thema === th && this.runde === runde) return; this.thema = th; this.runde = runde || 0; this.sonne.color.set(th.l).lerp(new T.Color('#ffffff'), 0.62); if (this.cw) this.hintergrund(); };
function wandTex(art, farbe) {
  var n = 512, c = document.createElement('canvas'); c.width = c.height = n; var x = c.getContext('2d', { willReadFrequently: true }), i, j, d = 'rgba(0,0,0,', l = 'rgba(255,255,255,'; x.fillStyle = farbe; x.fillRect(0, 0, n, n);
  function fuge(a, b, w, h) { x.fillStyle = d + '.34)'; x.fillRect(a, b, w, h); x.fillStyle = l + '.16)'; if (w > h) x.fillRect(a, b + h, w, 2); else x.fillRect(a + w, b, 2, h); }
  if (art === 'planken') for (i = 0; i < 6; i++) { x.fillStyle = (i % 2 ? d : l) + (0.04 + (i * 7 % 5) * 0.015) + ')'; x.fillRect(i * n / 6, 0, n / 6, n); for (j = 0; j < 26; j++) { x.fillStyle = d + '.06)'; x.fillRect((i + Math.random()) * n / 6, Math.random() * n, 1.5, 60 + Math.random() * 160); } fuge(i * n / 6, 0, 5, n); }
  else if (art === 'quader') for (j = 0; j < 5; j++) { for (i = -1; i < 4; i++) { var q = i * n / 3 + (j % 2) * n / 6; x.fillStyle = (Math.random() < 0.5 ? d : l) + (Math.random() * 0.13) + ')'; x.fillRect(q, j * n / 5, n / 3, n / 5); fuge(q, j * n / 5, 7, n / 5); } fuge(0, j * n / 5, n, 7); }
  else if (art === 'kacheln') for (i = 0; i < 7; i++) for (j = 0; j < 7; j++) { x.fillStyle = (Math.random() < 0.5 ? d : l) + (Math.random() * 0.1) + ')'; x.fillRect(i * n / 7, j * n / 7, n / 7, n / 7); fuge(i * n / 7, j * n / 7, 4, n / 7); fuge(i * n / 7, j * n / 7, n / 7, 4); }
  else if (art === 'streifen') for (i = 0; i < 8; i++) { if (i % 2) { x.fillStyle = d + '.17)'; x.fillRect(i * n / 8, 0, n / 8, n); } x.fillStyle = l + '.14)'; x.fillRect(i * n / 8, 0, 3, n); }
  else if (art === 'punkte') { x.fillStyle = l + '.45)'; for (i = 0; i < 8; i++) for (j = 0; j < 8; j++) { x.beginPath(); x.arc((i + (j % 2) * 0.5) * n / 8, (j + 0.5) * n / 8, 11, 0, TAU); x.fill(); } }
  else for (i = 0; i < 3; i++) for (j = 0; j < 4; j++) { fuge(i * n / 3, 0, 6, n); fuge(0, j * n / 4, n, 6); x.fillStyle = l + '.5)'; [[14, 14], [n / 3 - 12, 14], [14, n / 4 - 12], [n / 3 - 12, n / 4 - 12]].forEach(function (p) { x.beginPath(); x.arc(i * n / 3 + p[0], j * n / 4 + p[1], 4, 0, TAU); x.fill(); }); }
  var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; return t;
}
var WELTGERAET = { werkstatt: ['auto', 'radio', 'traktor', 'laster'], spielzeug: ['ente', 'roboter', 'geschenk', 'karussell', 'auto'], garten: ['muehle', 'kaefer', 'haus', 'traktor'], hafen: ['schiff', 'leuchtturm', 'uboot', 'truhe'], uhrmacher: ['wecker', 'kamera', 'radio', 'tresor'], rummel: ['karussell', 'geschenk', 'ufo', 'flugzeug'], dschungel: ['totem', 'truhe', 'kaefer', 'flugzeug'], eis: ['ente', 'uboot', 'roboter', 'kamera'], burg: ['burg', 'truhe', 'tresor', 'haus'], meer: ['uboot', 'schiff', 'truhe', 'leuchtturm'], vulkan: ['tresor', 'wuerfel', 'totem', 'laster'], weltraum: ['rakete', 'ufo', 'roboter', 'schalttafel'] };
W.hintergrund = function () {
  var th = this.thema, id = Object.keys(THEMEN).filter(function (k) { return THEMEN[k] === th; })[0], breit = this.cw > this.ch, w = breit ? 900 : Math.round(900 * this.cw / this.ch), h = breit ? Math.round(900 * this.ch / this.cw) : 900, schl = id + this.runde + '_' + w + 'x' + h; if (this.bgS === schl) return; this.bgS = schl;
  var K = SW.kern, R = K.zufall(Object.keys(THEMEN).indexOf(id) * 97 + this.runde * 31 + 5), sz = new T.Scene(), self = this, as = w / h, H = 15, B = H * as, nacht = this.runde % 2, wt = wandTex(th.w[1], th.w[0]), eig = [], merkT = this.teile; wt.repeat.set((B + 8) / 8, (H + 8) / 8); sz.environment = this.env; sz.environmentIntensity = nacht ? 0.3 : 0.5;
  function m(g, mat, x, y, z, eigen) { var q = new T.Mesh(g, mat); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; if (eigen) eig.push(g); sz.add(q); return q; }
  var wm = new T.MeshStandardMaterial({ map: wt, roughness: 0.8 }); m(new T.PlaneGeometry(B + 8, H + 8), wm, 0, 0, -1.2, 1);
  var n = breit ? 2 : 3, bm = stoff('holz', th.t), liste = WELTGERAET[id], z = Math.floor(R() * 4), fa = th.p;
  for (var i = 0; i < n; i++) {
    var y = H / 2 - (i + 1) * H / (n + (breit ? 0.25 : 0.12)) + 0.9; m(kasten(B + 6, 0.36, 2.6, 0.08), bm, 0, y - 0.18, 0, 1); for (var k = -1; k <= 1; k++) m(kasten(0.3, 0.9, 1.6, 0.08), bm, k * (B / 2 - 0.9), y - 0.75, -0.3, 1);
    var x = -B / 2 + R() * 1.2 - 0.6;
    while (x < B / 2 + 1.5) {
      var r = R(), q;
      if (r < 0.46) { var gid = liste[z++ % liste.length], g = K.geometrie3(K.zufall(77), { geraet: gid, N: 24, platten: 0 }), ms = this.mass3(g.teile), gr = new T.Group(), s = Math.min(3.3 / (ms.y * 2 + 0.6), 1.5 / ms.r * 1.15), pal = SW.palette(gid, Math.floor(R() * 3)); g.teile.forEach(function (t) { gr.add(self.baueTeil3(t, pal).g); }); gr.scale.setScalar(s); gr.position.set(x + ms.r * s, y + 0.02, 0.1); gr.rotation.y = R() * 1.6 - 0.5; sz.add(gr); x += ms.r * s * 2 + 0.35; }
      else if (r < 0.66) { for (k = 0; k < 4 + R() * 4; k++) { var bh = 1.5 + R() * 0.9, bb = 0.3 + R() * 0.22, f = fa[Math.floor(R() * fa.length)]; q = m(kasten(bb, bh, 1.3, 0.05), stoff('lack', f[1]), x + bb / 2, y + bh / 2, 0, 1); if (R() < 0.15) q.rotation.z = 0.1; x += bb + 0.03; } x += 0.35; }   /* Bücher / Ordner */
      else if (r < 0.82) { for (k = 0; k < 2; k++) { f = fa[Math.floor(R() * fa.length)]; var dr = 0.42 + R() * 0.2, dh = 0.9 + R() * 0.8; m(walze(dr, dh), stoff('glas', f[1]), x + dr, y + dh / 2, 0.1 * k, 1); m(walze(dr * 0.9, 0.22), stoff('metall', '#d9b25a'), x + dr, y + dh + 0.1, 0.1 * k, 1); x += dr * 2 + 0.16; } x += 0.2; }              /* Gläser mit Kleinkram */
      else { f = fa[Math.floor(R() * fa.length)]; var kw = 1.3 + R() * 0.8, kh = 0.9 + R() * 0.6; m(kasten(kw, kh, 1.5, 0.07), stoff('holz', '#b98552'), x + kw / 2, y + kh / 2, 0, 1); m(kasten(kw * 0.5, kh * 0.4, 0.08, 0.03), stoff('lack', f[1]), x + kw / 2, y + kh / 2, 0.78, 1); if (R() < 0.6) m(new T.SphereGeometry(0.4, 18, 12), stoff('lack', f[1]), x + kw / 2, y + kh + 0.38, 0, 1); x += kw + 0.3; }                                                        /* Kisten */
      x += R() * 0.7;
    }
  }
  var so = new T.DirectionalLight(new T.Color(th.l), nacht ? 1.0 : 2.2); so.position.set(-B * 0.5, H * 0.75, 12); so.castShadow = true; so.shadow.mapSize.set(1024, 1024); var sc = so.shadow.camera; sc.left = -B / 2 - 4; sc.right = B / 2 + 4; sc.top = H / 2 + 4; sc.bottom = -H / 2 - 4; sc.far = 60; sz.add(so);
  var la = new T.PointLight(new T.Color(th.l), nacht ? 170 : 90, 30, 1.6); la.position.set(0, 1.5, 6.5); sz.add(la);
  var c = new T.PerspectiveCamera(24, as, 1, 100); c.position.set(0, 0.6, H / 2 / Math.tan(12 * PI / 180)); c.lookAt(0, 0, 0); var r3 = this.r, pr = r3.getPixelRatio(); r3.setPixelRatio(1); r3.setSize(w, h, false); r3.shadowMap.needsUpdate = true; r3.clear(); r3.render(sz, c);
  /* punktweise auslesen (nicht abmalen): ein aus dem 3D-Bild abgemaltes Bild liegt auf der Grafikkarte und geht am Handy im Hintergrund verloren */
  var gl3 = r3.getContext(), bw = r3.domElement.width, bh = r3.domElement.height, roh = new Uint8Array(bw * bh * 4), gz = document.createElement('canvas'), gx = gz.getContext('2d', { willReadFrequently: true }), gi, zl = bw * 4;
  gl3.readPixels(0, 0, bw, bh, gl3.RGBA, gl3.UNSIGNED_BYTE, roh); gz.width = bw; gz.height = bh; gi = gx.createImageData(bw, bh);
  for (i = 0; i < bh; i++) gi.data.set(roh.subarray((bh - 1 - i) * zl, (bh - i) * zl), i * zl);
  gx.putImageData(gi, 0, 0);
  var a = document.createElement('canvas'); a.width = Math.round(w / 2); a.height = Math.round(h / 2); a.getContext('2d', { willReadFrequently: true }).drawImage(gz, 0, 0, a.width, a.height); r3.setPixelRatio(pr); r3.setSize(this.cw, this.ch, false); eig.forEach(function (g) { g.dispose(); }); wt.dispose(); wm.dispose(); if (so.shadow.map) so.shadow.map.dispose(); this.teile = merkT; w = a.width; h = a.height;
  /* Tiefenunschärfe, warmer Lichtkegel, dunkler Rand */
  var b = this.bg; b.width = w; b.height = h; var z2 = b.getContext('2d', { willReadFrequently: true }); for (i = 0; i < 30; i++) { var rr = Math.sqrt(i / 30) * 4.2, v = i * 2.4; z2.globalAlpha = 1 / (i + 1); z2.drawImage(a, Math.cos(v) * rr - 3, Math.sin(v) * rr - 3, w + 6, h + 6); } z2.globalAlpha = 1;
  var lc = new T.Color(th.l).convertLinearToSRGB(), rgb = [lc.r, lc.g, lc.b].map(function (q) { return Math.round(q * 255); }).join(','), g2 = z2.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.45, Math.max(w, h) * 0.55); g2.addColorStop(0, 'rgba(' + rgb + ',.26)'); g2.addColorStop(1, 'rgba(' + rgb + ',0)'); z2.fillStyle = g2; z2.fillRect(0, 0, w, h);
  g2 = z2.createRadialGradient(w / 2, h * 0.47, Math.min(w, h) * 0.3, w / 2, h * 0.5, Math.max(w, h) * 0.72); g2.addColorStop(0, 'rgba(14,7,18,' + (nacht ? 0.22 : 0.1) + ')'); g2.addColorStop(1, 'rgba(14,7,18,' + (nacht ? 0.82 : 0.66) + ')'); z2.fillStyle = g2; z2.fillRect(0, 0, w, h); g2 = z2.createLinearGradient(0, 0, 0, h * 0.3); g2.addColorStop(0, 'rgba(14,7,18,.5)'); g2.addColorStop(1, 'rgba(14,7,18,0)'); z2.fillStyle = g2; z2.fillRect(0, 0, w, h * 0.3);
  this.r.shadowMap.needsUpdate = true; this.neuZeichnen(true);
};

/* ───── Aufbau eines Levels ───── */
function leeren(g) { while (g.children.length) { var c = g.children[0]; g.remove(c); c.traverse && c.traverse(function (m) { if (m.geometry && m.geometry.eigen) m.geometry.dispose(); }); } }
W.weg = function () { this.an = []; leeren(this.wurzel); leeren(this.hw); this.teile = []; this.schr = []; this.kb = []; this.abl = []; this.vor = []; this.ablM = null; this.schein = null; if (this.konf) this.hud.remove(this.konf.m); this.konf = null; this.funken.p = []; this.funken.tick(0); this.boden = null; this.umr = this.umrW = null; this.puB = 0; };
function geo3(t) { var g = t.g, k = t.f + g.join('|') + (t.rund || ''); if (GEO[k]) return GEO[k]; var q; if (t.f === 'box') q = kasten(g[0], g[1], g[2], t.rund || 0.07); else if (t.f === 'cyl') q = walze(g[0], g[1], g[2]); else if (t.f === 'kug') { q = new T.SphereGeometry(1, 36, 22); q.scale(g[0], g[1], g[2]); } else q = dach(g[0], g[1], g[2]); return (GEO[k] = q); }
function mat4(m, p) { return new T.Matrix4().set(m[0], m[1], m[2], p[0], m[3], m[4], m[5], p[1], m[6], m[7], m[8], p[2], 0, 0, 0, 1); }
W.farbe3 = function (n, pal, st) { if (FEST[n] && !(pal && pal[n])) return stoff(st || FEST[n][0], FEST[n][1]); return stoff(st || PALSTOFF[n] || 'lack', (pal && pal[n]) || '#888888'); };
W.baueTeil3 = function (t, pal) {
  var g = new T.Group(), self = this; g.position.set(t.p[0], t.p[1], t.p[2]);
  [t].concat(t.deko || []).forEach(function (q) { var m = new T.Mesh(geo3(q), self.farbe3(q.farbe, pal, q.stoff)); m.applyMatrix4(mat4(q.m, [q.p[0] - t.p[0], q.p[1] - t.p[1], q.p[2] - t.p[2]])); m.castShadow = m.receiveShadow = true; g.add(m); });
  return { g: g, p0: g.position.clone() };
};
W.ladeLevel = function (L, Z, o) {
  o = o || {}; this.weg(); this.L = L; this.schau = null; this.auto = 0; this.ohneHud = false; this.zoom = 1; this.schiebX = this.schiebY = 0; this.vg = this.vn = 0; this.gier = L.art === '3d' ? 0.55 : 0; this.nick = 0.3;
  this.setzeThema(L.info.thema.id, L.info.runde || 0); var self = this, K = SW.kern, th = this.thema; if (!this.cw) this.groesse();
  if (L.art === '3d') { this.mass = this.mass3(L.teile); this.schattenBauen(); var pal = SW.palette(L.geraet, L.info.lack); L.teile.forEach(function (t) { var q = self.baueTeil3(t, pal); self.wurzel.add(q.g); self.teile.push(q); }); this.R = K.R3; }
  else { this.R = K.R2; this.baue2(L, th); }
  L.schr.forEach(function (s, i) { self.schr.push(self.baueSchraube(L, s, i)); });
  L.schr.forEach(function (s, i) { if (s.paar != null && s.paar > i) self.kette(L, i, s.paar); });
  L.teile.forEach(function (t, i) { if (t.seil != null && t.seil > i) self.seil(L, i, t.seil); });
  if (L.art === '3d') this.messen();
  for (var i = 0; i < Z.abl.length; i++) this.abl.push({ m: null, bereit: 0 });
  this.Zneu = Z; this.abgleich(L, Z, true); this.groesse(); if (!o.still) this.auftritt(); this.neuZeichnen(true);
};
/* Umriss des Geräts (samt offener Klappen); der Schatten richtet sich danach */
W.messen = function () { var ex = 1, ez = 1, u = this.umr = umriss(this.teile.map(function (q) { return q.g; })); this.schr.forEach(function (s) { if (s.ex.klappe) [-0.5, 0.5].forEach(function (x) { var v = s.g.localToWorld(new T.Vector3(x, 0.95, 1.16)); u.push([v.x, v.y, v.z, 0]); }); }); u.forEach(function (p) { ex = Math.max(ex, Math.abs(p[0])); ez = Math.max(ez, Math.abs(p[2])); }); if (this.boden) this.boden.scale.set(ex * 1.28, ez * 1.28, 1); };
W.mass3 = function (teile) { var r = 1.5, hoch = 0; teile.forEach(function (t) { var g = t.g, e = t.f === 'kug' ? Math.max(g[0], g[1], g[2]) : t.f === 'cyl' ? Math.hypot(Math.max(g[0], g[2] || 0), g[1] / 2) : Math.hypot(g[0], g[1], g[2]) / 2; r = Math.max(r, Math.min(Math.hypot(t.p[0], t.p[2]) + e * 0.8, 3.7)); hoch = Math.max(hoch, t.p[1] + Math.min(e, t.f === 'box' ? g[1] / 2 + 0.2 : e)); }); return { hw: r * 0.94, hh: Math.max(2.3, hoch / 2 + 0.75), y: hoch / 2 - 0.1, r: r }; };
W.schattenBauen = function () {
  if (!MAT.bodenschatten) { var c = document.createElement('canvas'), x, v; c.width = c.height = 128; x = c.getContext('2d', { willReadFrequently: true }); v = x.createRadialGradient(64, 64, 4, 64, 64, 64); [[0, 1], [0.35, 0.82], [0.62, 0.42], [0.84, 0.12], [1, 0]].forEach(function (q) { v.addColorStop(q[0], 'rgba(0,0,0,' + q[1] + ')'); }); x.fillStyle = v; x.fillRect(0, 0, 128, 128); TEX.bodenschatten = new T.CanvasTexture(c); MAT.bodenschatten = new T.MeshBasicMaterial({ map: TEX.bodenschatten, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.5 }); }
  var m = this.boden = new T.Mesh(GEO.bodenschatten || (GEO.bodenschatten = new T.PlaneGeometry(2, 2)), MAT.bodenschatten); m.rotation.x = -PI / 2; m.position.y = -0.5; m.scale.set(this.mass.r * 1.2, this.mass.r * 1.2, 1); m.renderOrder = -5; this.wurzel.add(m);
};
/* von oben kräftig, von der Seite und von unten unsichtbar; je weniger vom Gerät übrig ist, desto schwächer */
W.schattenAn = function () { var b = this.boden; if (!b) return; var n = 0, l = this.teile; for (var i = 0; i < l.length; i++) if (l[i].g.visible) n++; var o = 0.58 * lim((this.nick - 0.03) / 0.3, 0, 1) * (l.length ? Math.sqrt(n / l.length) : 1); b.material.opacity = o; b.visible = o > 0.01; };
/* Plattenstapel auf dem Werkbrett */
var DICKE = 0.17, SCHICHT = 0.315;
W.baue2 = function (L, th) {
  var self = this, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, farb = []; L.teile.forEach(function (t) { t.poly.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); });
  var ver2 = this.versatz = [(x0 + x1) / 2, (y0 + y1) / 2], w = x1 - x0 + 0.7, h = y1 - y0 + 0.7; this.mass = { hw: w / 2 + 0.3, hh: h / 2 + 0.34, y: 0 };
  var br = new T.Mesh(plattenGeo(rundeck(w, h, 0.5), [], 0.34, 0.03, 0.2, 2), stoff('filz', th.b[0])); br.position.z = -0.36; br.receiveShadow = true; br.geometry.eigen = 1; this.wurzel.add(br);
  var hart = /^#(7a4b27|a87542|54331c|77694c|5a4632|8d5a35)$/.test(th.b[1]), ra = new T.Mesh(plattenGeo(rundeck(w + 0.5, h + 0.5, 0.74), [rundeck(w - 0.12, h - 0.12, 0.42)], 0.62, 0.13, 0.16, 5, 0.07), stoff(hart ? 'holz' : 'lack', th.b[1])); ra.position.z = -0.4; ra.castShadow = ra.receiveShadow = true; ra.geometry.eigen = 1; this.wurzel.add(ra);
  var ecke = new T.Group(), eg = GEO.ecke || (GEO.ecke = plattenGeo([[0, 0], [1.15, 0], [1.15, 0.3], [0.42, 0.42], [0.3, 1.15], [0, 1.15]].map(function (p) { return [p[0] - 0.12, p[1] - 0.12]; }), [kreis(0.07, 12, 0.8, 0.04), kreis(0.07, 12, 0.04, 0.8)], 0.1, 0.035)), rn = GEO.niet || (GEO.niet = new T.SphereGeometry(0.1, 14, 8)); [[1, 1, PI], [-1, 1, -PI / 2], [-1, -1, 0], [1, -1, PI / 2]].forEach(function (e) { var q = new T.Group(), m = new T.Mesh(eg, stoff('metall', '#e2b552')); m.castShadow = true; q.add(m); [[0.8, 0.04], [0.04, 0.8]].forEach(function (n) { var k = new T.Mesh(rn, stoff('metall', '#f6d98a')); k.scale.z = 0.5; k.position.set(n[0], n[1], 0.1); q.add(k); }); q.rotation.z = e[2]; q.position.set(e[0] * (w / 2 + 0.2), e[1] * (h / 2 + 0.2), 0.2); ecke.add(q); }); this.wurzel.add(ecke);
  this.brett = [br, ra, ecke];
  var lo = new T.InstancedMesh(GEO.loch || (GEO.loch = new T.CircleGeometry(0.2, 18)), this.matLoch, L.schr.length), m4 = new T.Matrix4(); L.schr.forEach(function (s, i) { lo.setMatrixAt(i, m4.makeTranslation(s.x - ver2[0], s.y - ver2[1], -0.016)); }); this.wurzel.add(lo);
  L.teile.forEach(function (t, ti) {
    /* Farbe so wählen, dass Nachbarn sich unterscheiden */
    var nah = {}; for (var q = 0; q < ti; q++) if (Math.hypot(L.teile[q].x - t.x, L.teile[q].y - t.y) < 3.6) nah[farb[q]] = 1; var k = (ti * 5 + (L.n || 1) * 2) % th.p.length, v = 0; while (nah[k] && v++ < th.p.length) k = (k + 1) % th.p.length; farb[ti] = k;
    var gr = new T.Group(), z = t.lage * SCHICHT; gr.position.set(t.x - ver2[0], t.y - ver2[1], z);
    var lo2 = t.loch.map(function (l) { return l.map(function (p) { return [p[0] - t.x, p[1] - t.y]; }); }); L.schr.forEach(function (s) { if (s.t === ti) lo2.push(kreis(0.2, 14, s.x - t.x, s.y - t.y)); });
    var g = plattenGeo(t.poly.map(function (p) { return [p[0] - t.x, p[1] - t.y]; }), lo2, DICKE, 0.055, 0.21); g.eigen = 1; g.setAttribute('color', g.attributes.kante); var m = new T.Mesh(g, t.latte ? stoff('holz', t.farbe, 1) : t.farbe ? stoff('lack', t.farbe, 1) : stoff(th.p[k][0], th.p[k][1], 1)); m.castShadow = m.receiveShadow = true; m.renderOrder = t.lage; gr.add(m); if (t.pendel) { var pz = new T.Mesh(GEO.karte || (GEO.karte = new T.PlaneGeometry(1, 1)), bild('⤵', '#ffffff', 100)), bp = [0, 0], bd = -1; t.poly.forEach(function (p) { for (var f = 0; f < 0.8; f += 0.2) { var x = (p[0] - t.x) * f, y = (p[1] - t.y) * f, d = 9; L.schr.forEach(function (s) { if (s.t === ti) d = Math.min(d, Math.hypot(s.x - t.x - x, s.y - t.y - y)); }); d -= f * 0.3; if (d > bd) { bd = d; bp = [x, y]; } } }); pz.position.set(bp[0], bp[1], DICKE + 0.012); pz.scale.setScalar(0.62); pz.renderOrder = t.lage; gr.add(pz); }
    self.wurzel.add(gr); self.teile.push({ g: gr, p0: gr.position.clone() });
  });
};
var Zp = new T.Vector3(0, 0, 1);
W.baueSchraube = function (L, s, i) {
  var t = this.teile[s.t], d3 = L.art === '3d', k = this.R / 0.4, g = new T.Group(), m = new T.Mesh(schraubeGeo(s.frage ? -1 : s.c), this.matS); m.castShadow = true; g.add(m); g.scale.setScalar(k);
  if (d3) { g.position.set(s.p[0] - t.p0.x, s.p[1] - t.p0.y, s.p[2] - t.p0.z); g.quaternion.setFromUnitVectors(Zp, new T.Vector3(s.n[0], s.n[1], s.n[2]).normalize()); }
  else g.position.set(s.x - this.versatz[0] - t.p0.x, s.y - this.versatz[1] - t.p0.y, DICKE - 0.02);
  m.rotation.z = d3 ? zuf(-0.4, 0.4) : zuf(-0.5, 0.5); t.g.add(g); var o = { g: g, m: m, p0: g.position.clone(), q0: g.quaternion.clone(), i: i, ex: {} }, e = o.ex, self = this;
  function karte(txt, farbe, gr, z, skal) { var q = new T.Mesh(GEO.karte || (GEO.karte = new T.PlaneGeometry(1, 1)), bild(txt, farbe, gr)); q.position.z = z; q.scale.setScalar(skal); q.renderOrder = 30; g.add(q); return q; }
  if (s.gold) { e.gold = new T.Mesh(ringGeo(), this.matGold); e.gold.position.z = 0.06; g.add(e.gold); }
  if (s.frage) e.frage = karte('?', '#ffffff', 100, 0.185, 0.7);
  if (s.schluessel != null) { e.key = karte('🔑', '', 84, 0.2, 0.66); if (!e.gold) { e.gold = new T.Mesh(ringGeo(), this.matGold); e.gold.position.z = 0.06; g.add(e.gold); } }
  if (L.teile[s.t].schloss != null) { var sl = e.schloss = new T.Group(), kap = new T.Mesh(GEO.kap || (GEO.kap = plattenGeo(kreis(0.47, 34), [], 0.16, 0.09, 0.2, 4)), stoff('metall', '#7d8794')); kap.castShadow = true; sl.add(kap); sl.position.z = 0.13; g.add(sl); var kk = karte('🔒', '', 88, 0.18, 0.62); g.remove(kk); sl.add(kk); e.schlossK = kk; }
  if (s.eis) this.eisDran(o, s.eis);
  if (s.klappe != null) { var kl = e.klappe = new T.Group(), gk = stoff('metall', '#b9c2cc'); var de = new T.Mesh(GEO.klappe || (GEO.klappe = plattenGeo(rundeck(1.02, 0.98, 0.2), [0, 1, 2].map(function (i) { return rundeck(0.5, 0.07, 0.03, 2).map(function (p) { return [p[0], p[1] - 0.1 + i * 0.17]; }); }), 0.07, 0.028, 0.2, 3, 0.012)), gk); de.position.y = -0.5; de.castShadow = true; kl.add(de);
    var gr = new T.Mesh(GEO.griff || (GEO.griff = kasten(0.42, 0.1, 0.14, 0.04)), stoff('lack', '#ffb020')); gr.position.set(0, -0.84, 0.12); gr.castShadow = true; kl.add(gr); var sc = new T.Mesh(GEO.scharnier || (GEO.scharnier = new T.CylinderGeometry(0.08, 0.08, 0.84, 14).rotateZ(PI / 2)), stoff('metall', '#ffc44a')); sc.position.z = 0.03; kl.add(sc); kl.position.set(0, 0.52, 0.17); g.add(kl); }
  /* Glüh-Schraube, Zahlen, Turm */
  if (s.heiss) { e.heiss = new T.Mesh(ringGeo(), stoff('licht', '#ff5a1e')); e.heiss.scale.setScalar(1.06); e.heiss.position.z = 0.05; g.add(e.heiss); e.flamme = karte('🔥', '', 84, 0.2, 0.6); e.flamme.position.y = 0.02; }
  if (s.nr) { e.nr = new T.Group(); var sb = new T.Mesh(GEO.schild || (GEO.schild = plattenGeo(kreis(0.27, 26), [], 0.07, 0.03)), stoff('lack', s.gruppe ? '#2f4b8f' : '#ffffff')); sb.position.z = 0.16; e.nr.add(sb); var nk = karte(String(s.nr), s.gruppe ? '#ffffff' : '#2a2f3a', 96, 0.245, 0.42); g.remove(nk); e.nr.add(nk); g.add(e.nr); }
  /* Rost: bröckelige Kruste um den Kopf */
  if (s.rost) { var rk = GEO.rost; if (!rk) { var rl = []; for (var ri = 0; ri < 22; ri++) { var rw = ri / 22 * TAU + (ri * 13 % 7) * 0.03, rr = 0.1 + (ri * 7 % 5) * 0.016; rl.push({ g: new T.IcosahedronGeometry(rr, 0), c: lin(['#8a4318', '#b5602a', '#6e3413', '#c97a3a'][ri * 5 % 4]), m: new T.Matrix4().makeTranslation(Math.cos(rw) * 0.45, Math.sin(rw) * 0.45, 0.04 + (ri * 3 % 4) * 0.025) }); } [[0.2, 0.27], [-0.27, 0.16], [-0.14, -0.3], [0.31, -0.13]].forEach(function (p, i) { rl.push({ g: new T.IcosahedronGeometry(0.1 + i % 2 * 0.025, 0), c: lin(['#a5561f', '#8a4318'][i % 2]), m: new T.Matrix4().makeTranslation(p[0], p[1], 0.15).multiply(new T.Matrix4().makeScale(1, 1, 0.5)) }); }); rk = GEO.rost = verschmelze(rl); } e.rost = new T.Mesh(rk, this.matRost); e.rost.castShadow = true; g.add(e.rost); }
  if (s.magnet) { e.magr = new T.Mesh(ringGeo(), stoff('metall', '#dfe6ec')); e.magr.position.z = 0.06; g.add(e.magr); e.mag = karte('🧲', '', 84, 0.2, 0.62); }
  if (s.wechsel != null) { var mi = e.mini = new T.Group(), mb = new T.Mesh(GEO.schild || (GEO.schild = plattenGeo(kreis(0.27, 26), [], 0.07, 0.03)), stoff('lack', '#ffffff')), ms = e.miniS = new T.Mesh(schraubeGeo(s.wechselC != null ? s.wechselC : L.schr[s.wechsel].c), this.matS); ms.scale.setScalar(0.44); ms.position.z = 0.07; mi.add(mb); mi.add(ms); mi.position.set(0.34, -0.34, 0.17); g.add(mi); }
  if (s.drunter != null) { g.translateZ(0.2 * k); o.p0.copy(g.position); }
  if (s.ueber != null) { m.scale.set(1.2, 1.2, 1); }
  return o;
};
W.eisDran = function (o, n) {
  var e = o.ex, ei = e.eis = new T.Group(), zg = e.eisG = new T.Group(), kr = new T.Mesh(GEO.eis || (GEO.eis = new T.IcosahedronGeometry(0.53, 1).scale(1, 1, 0.62)), this.matEis), zk = GEO.eisK, i;
  if (!zk) { var l = []; for (i = 0; i < 11; i++) { var w = i / 11 * TAU, gr = 0.13 + (i * 7 % 5) * 0.018; l.push({ g: new T.OctahedronGeometry(gr, 0), c: lin('#ffffff'), m: new T.Matrix4().makeRotationZ(w).multiply(new T.Matrix4().makeTranslation(0.5, 0, 0.03 + (i % 3) * 0.02)).multiply(new T.Matrix4().makeScale(1.15, 0.95, 1.1)) }); } zk = GEO.eisK = verschmelze(l); }
  kr.position.z = 0.06; kr.renderOrder = 20; ei.add(kr); ei.add(new T.Mesh(zk, this.matEisR));
  var sc = new T.Mesh(GEO.eisS || (GEO.eisS = new T.CircleGeometry(0.25, 26)), this.matEisZ), z = new T.Mesh(GEO.karte || (GEO.karte = new T.PlaneGeometry(1, 1)), bild(String(n), '#ffffff', 96)); sc.position.set(0.33, -0.33, 0.4); sc.renderOrder = 28; z.position.set(0.33, -0.33, 0.42); z.scale.setScalar(0.46); z.renderOrder = 30; zg.add(sc); zg.add(z); ei.add(zg); e.eisZ = z; o.g.add(ei); e.karten = null;
};
/* Tausch-Schrauben zeigen ihre Farbe; weich = mit kleiner Drehung */
W.wechselStand = function (L, Z, weich) {
  var self = this, K = SW.kern, los = 0; L.schr.forEach(function (s, i) {
    if (s.wechsel == null || Z.weg[i]) return; var o = self.schr[i], e = o.ex, fest = Z.farb[i] != null, c = K.fb(L, Z, i), c2 = L.schr[s.wechsel].c === c ? s.c : L.schr[s.wechsel].c, g1 = schraubeGeo(c);
    o.soll = [g1, schraubeGeo(c2), !fest];      /* immer das neueste Ziel – auch wenn beim schnellen Tippen noch eine ältere Drehung läuft */
    function setze() { o.m.geometry = o.soll[0]; e.miniS.geometry = o.soll[1]; e.mini.visible = o.soll[2]; }
    if (!weich || o.m.geometry === g1) { setze(); o.m.scale.x = 1; e.mini.scale.setScalar(1); return; } los = 1;
    self.anim(0.2, 0.32, function (t) { if (t > 0.5) setze(); o.m.scale.x = Math.max(0.06, Math.abs(Math.cos(t * PI))); e.mini.scale.setScalar(1 - Math.sin(t * PI) * 0.5); }, function () { if (self.L === L) setze(); o.m.scale.x = 1; e.mini.scale.setScalar(1); }, true);
  }); if (los) this.nach(0.2, function () { self.ton('wechsel'); });
};
/* Seil zwischen zwei Platten */
W.seil = function (L, i, j) {
  var self = this, d3 = L.art === '3d', tief = Math.max(L.teile[i].lage || 0, L.teile[j].lage || 0);
  function punkt(ti, an) {
    var t = L.teile[ti], b = null, bw = -1e9; if (d3) { var s = L.schr.filter(function (q) { return q.t === ti; })[0], n = new T.Vector3(s.n[0], s.n[1], s.n[2]); return { p: new T.Vector3(s.p[0], s.p[1], s.p[2]).addScaledVector(n, 0.2).add(new T.Vector3(0, 0.36, 0)), n: n }; }
    for (var r = 0.25; r < 0.95; r += 0.15) t.poly.forEach(function (q) { var x = t.x + (q[0] - t.x) * r, y = t.y + (q[1] - t.y) * r, m = 9; L.schr.forEach(function (s) { if (L.teile[s.t].lage >= t.lage) m = Math.min(m, Math.hypot(s.x - x, s.y - y)); }); t.loch.forEach(function (l) { l.forEach(function (z) { m = Math.min(m, Math.hypot(z[0] - x, z[1] - y)); }); }); var w = Math.min(m, 0.75) - Math.hypot(x - L.teile[an].x, y - L.teile[an].y) * 0.05; if (w > bw) { bw = w; b = [x, y]; } });
    return { p: new T.Vector3(b[0] - self.versatz[0], b[1] - self.versatz[1], t.lage * SCHICHT + DICKE + 0.05), n: new T.Vector3(0, 0, 1) };
  }
  var A = punkt(i, j), B = punkt(j, i), M = A.p.clone().lerp(B.p, 0.5), g = new T.Group(); if (d3) { M.add(A.n.clone().add(B.n).multiplyScalar(0.35)); M.y -= 0.1; } else { M.z = tief * SCHICHT + 0.55; M.y -= 0.25; }
  var kurve = new T.CatmullRomCurve3([A.p, A.p.clone().lerp(M, 0.45).add(new T.Vector3(0, 0, d3 ? 0 : 0.16)), M, B.p.clone().lerp(M, 0.45).add(new T.Vector3(0, 0, d3 ? 0 : 0.16)), B.p]), r = new T.Mesh(new T.TubeGeometry(kurve, 30, 0.075, 8), stoff('lack', '#f3e2b8')); r.geometry.eigen = 1; r.castShadow = true; g.add(r);
  [A, B].forEach(function (q) { var k = new T.Mesh(GEO.oese || (GEO.oese = new T.TorusGeometry(0.15, 0.05, 10, 20)), stoff('metall', '#f0b63c')); k.position.copy(q.p); k.quaternion.setFromUnitVectors(Zp, q.n); k.castShadow = true; g.add(k); }); this.wurzel.add(g); this.teile[i].seil = this.teile[j].seil = g;
};
W.kette = function (L, i, j) {
  var a = this.schr[i], b = this.schr[j], A = new T.Vector3(), B = new T.Vector3(), g = new T.Group(); this.wurzel.updateMatrixWorld(true); a.g.localToWorld(A.set(0, 0, 0.2)); b.g.localToWorld(B.set(0, 0, 0.2)); this.wurzel.worldToLocal(A); this.wurzel.worldToLocal(B);
  var l = A.distanceTo(B), n = Math.max(3, Math.round(l / 0.17)), geo = GEO.glied || (GEO.glied = new T.TorusGeometry(0.085, 0.026, 8, 14).scale(1.35, 0.85, 1)), dir = B.clone().sub(A).normalize(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), dir), m = new T.InstancedMesh(geo, stoff('metall', '#d7dde3'), n + 1), o = new T.Object3D();
  var auf = new T.Vector3(0, 0, 1).applyQuaternion(a.q0); for (var k = 0; k <= n; k++) { var t = k / n; o.position.copy(A).lerp(B, t).addScaledVector(auf, -Math.sin(t * PI) * 0.05); o.quaternion.copy(q).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), k % 2 ? PI / 2 : 0)); o.updateMatrix(); m.setMatrixAt(k, o.matrix); }
  m.castShadow = true; g.add(m); this.wurzel.add(g); a.ex.kette = b.ex.kette = g;
};
/* ───── Gegenwehr der Endgegner: Zielmarke, Deckel auf der Kiste, Netz oder Biss in der Ablage, Klammern, Glut, Tinte ─────
   Alles wird aus dem Spielzustand neu gesetzt – darum stimmt es auch nach „Zurück“ und nach dem Wiederkommen. */
var WB = {};
function wbild(art) {
  if (WB[art]) return WB[art]; var c = document.createElement('canvas'); c.width = c.height = 192; var x = c.getContext('2d', { willReadFrequently: true }), i, w, j; x.translate(96, 96); x.lineCap = x.lineJoin = 'round';
  if (art === 'ziel') { [['rgba(60,0,0,.65)', 20], ['#ff3b22', 12]].forEach(function (q) { x.strokeStyle = q[0]; x.lineWidth = q[1]; x.beginPath(); x.arc(0, 0, 74, 0, TAU); x.stroke(); for (i = 0; i < 4; i++) { x.save(); x.rotate(i * PI / 2); x.beginPath(); x.moveTo(0, -88); x.lineTo(0, -58); x.stroke(); x.restore(); } }); }
  else if (art === 'warn') { x.beginPath(); x.moveTo(0, -78); x.lineTo(82, 66); x.lineTo(-82, 66); x.closePath(); x.lineWidth = 26; x.strokeStyle = '#7a1206'; x.stroke(); x.lineWidth = 14; x.strokeStyle = '#ffcf2e'; x.stroke(); x.fillStyle = '#ffcf2e'; x.fill(); x.strokeStyle = '#4a1204'; x.lineWidth = 20; x.beginPath(); x.moveTo(0, -34); x.lineTo(0, 14); x.stroke(); x.fillStyle = '#4a1204'; x.beginPath(); x.arc(0, 44, 12, 0, TAU); x.fill(); }
  else if (art === 'netz') { x.strokeStyle = 'rgba(20,20,30,.55)'; x.lineWidth = 11; for (j = 0; j < 2; j++) { for (i = 0; i < 8; i++) { w = i * PI / 4 + 0.2; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(w) * 88, Math.sin(w) * 88); x.stroke(); } [28, 54, 80].forEach(function (r) { x.beginPath(); for (i = 0; i <= 8; i++) { w = i * PI / 4 + 0.2; var v = w - PI / 8; if (!i) x.moveTo(Math.cos(w) * r, Math.sin(w) * r); else x.quadraticCurveTo(Math.cos(v) * r * 0.8, Math.sin(v) * r * 0.8, Math.cos(w) * r, Math.sin(w) * r); } x.stroke(); }); x.strokeStyle = '#ffffff'; x.lineWidth = 6; } }
  else if (art === 'biss') { x.fillStyle = '#8d1f1a'; x.beginPath(); x.ellipse(0, 0, 84, 70, 0, 0, TAU); x.fill(); x.fillStyle = '#4a0d0c'; x.beginPath(); x.ellipse(0, 0, 66, 44, 0, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.strokeStyle = 'rgba(40,10,10,.5)'; x.lineWidth = 3; [-1, 1].forEach(function (s) { for (i = -2; i <= 2; i++) { var px = i * 29, py = s * (66 - i * i * 5); x.beginPath(); x.moveTo(px - 15, py); x.lineTo(px + 15, py); x.lineTo(px, py - s * 40); x.closePath(); x.fill(); x.stroke(); } }); }
  else if (art === 'tinte' || art === 'glibber') { var g = x.createRadialGradient(-20, -26, 6, 0, 0, 84); if (art === 'tinte') { g.addColorStop(0, '#6a4a9a'); g.addColorStop(1, '#1d1230'); } else { g.addColorStop(0, '#c8ff8a'); g.addColorStop(1, '#3f9a2a'); } x.fillStyle = g; x.beginPath(); for (i = 0; i <= 40; i++) { w = i / 40 * TAU; var r = 66 + Math.sin(w * 7) * 9 + Math.sin(w * 3 + 1) * 8; if (i) x.lineTo(Math.cos(w) * r, Math.sin(w) * r); else x.moveTo(Math.cos(w) * r, Math.sin(w) * r); } x.fill(); [[70, -44, 11], [-74, 40, 13], [58, 62, 9]].forEach(function (q) { x.beginPath(); x.arc(q[0], q[1], q[2], 0, TAU); x.fill(); }); x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.ellipse(-26, -34, 15, 8, -0.6, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.font = '900 84px "SpielSchrift","Segoe UI",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 12; x.strokeText('?', 0, 6); x.fillText('?', 0, 6); }
  else if (art === 'klammer' || art === 'uhr') { x.fillStyle = art === 'uhr' ? '#f2d27a' : '#aeb8c4'; x.strokeStyle = 'rgba(20,24,34,.7)'; x.lineWidth = 8; x.beginPath(); if (art === 'uhr') x.arc(0, 0, 80, 0, TAU); else for (i = 0; i < 6; i++) { w = i * PI / 3; x[i ? 'lineTo' : 'moveTo'](Math.cos(w) * 86, Math.sin(w) * 86); } x.closePath(); x.fill(); x.stroke(); if (art === 'uhr') { x.fillStyle = '#fffdf4'; x.beginPath(); x.arc(0, 0, 62, 0, TAU); x.fill(); x.strokeStyle = '#3a2a1a'; x.lineWidth = 12; x.beginPath(); x.moveTo(0, -42); x.lineTo(0, 0); x.lineTo(28, 16); x.stroke(); } else { x.strokeStyle = '#4a5563'; x.lineWidth = 16; x.beginPath(); x.moveTo(-34, -34); x.lineTo(34, 34); x.moveTo(34, -34); x.lineTo(-34, 34); x.stroke(); } }
  var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return (WB[art] = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
}
W.wehrWeg = function () { (this.wo || []).forEach(function (o) { if (o.parent) o.parent.remove(o); }); this.wo = []; };
/* ohneNeu: was dieser Zug gerade erst auslöst, kommt mit eigenem Auftritt (wehrAuftritt) */
W.wehrStand = function (L, Z) {
  this.wehrWeg(); if (!L.boss || !L.boss.takt) return; var self = this, K = GEO.karte || (GEO.karte = new T.PlaneGeometry(1, 1)), b = L.boss.wehr, hai = L.geraet === 'saegehai', i;
  function dran(wo, mat, x, y, z, s, ord) { var m = new T.Mesh(K, mat); m.position.set(x, y, z); m.scale.setScalar(s); m.renderOrder = ord || 34; wo.add(m); self.wo.push(m); return m; }
  function zahl(wo, n, x, y, z, s) { dran(wo, self.zahlG || (self.zahlG = (function () { var c = document.createElement('canvas'); c.width = c.height = 96; var q = c.getContext('2d', { willReadFrequently: true }); q.fillStyle = '#fff'; q.beginPath(); q.arc(48, 48, 45, 0, TAU); q.fill(); q.fillStyle = '#b3261a'; q.beginPath(); q.arc(48, 48, 37, 0, TAU); q.fill(); var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }); })()), x, y, z, s, 36); dran(wo, bild(String(n), '#ffffff', 92), x, y - s * 0.02, z + 0.01, s * 0.8, 37); }
  function slot(k) { var g = new T.Group(); g.userData.slot = k; g.position.set(self.aPos[k][0], -self.aPos[k][1], 60); g.scale.setScalar(self.as); self.hw.add(g); self.wo.push(g); return g; }
  function schr(i) { return self.schr[i].g; }
  var d = Z.droht; if (d) {
    if (d.a === 'zu' && this.kb[d.z]) { dran(this.kb[d.z].g, wbild('warn'), 0, 0.1, 0.95, 1.15); }
    else if (d.a === 'netz' && this.aPos[d.z]) dran(slot(d.z), wbild('ziel'), 0, 0, 0.5, 1.15);
    else if (d.a === 'tausch') { var gt = new T.Group(); gt.userData.vor = 1; this.hw.add(gt); this.wo.push(gt); this.vorOrt(gt); dran(gt, wbild('warn'), 0, 0, 0.6, 1.15); }
    else if (d.a === 'schild') { this.randUm(d.z, '#ff3b22'); L.schr.forEach(function (s, q) { if (s.t === d.z && !Z.weg[q] && Z.dk[q] === 0) dran(schr(q), wbild('ziel'), 0, 0, 0.3, 1.35); }); }
    else if (this.schr[d.z]) dran(schr(d.z), wbild('ziel'), 0, 0, 0.3, 1.35);
  }
  if (Z.zuN > 0 && this.kb[Z.zuK]) { var kg = this.kb[Z.zuK].g, de = new T.Mesh(deckelGeo(this.kb[Z.zuK].c), this.matK); de.position.z = 0.6; kg.add(de); this.wo.push(de); var ba = new T.Mesh(GEO.riegel || (GEO.riegel = plattenGeo(rundeck(KB + 0.3, 0.42, 0.14), [], 0.16, 0.06, 0.2, 3)), stoff('metall', '#8e99a6')); ba.position.z = 0.86; ba.renderOrder = 33; kg.add(ba); this.wo.push(ba); zahl(kg, Z.zuN, KB / 2 - 0.1, KH / 2 - 0.1, 1.2, 0.8); }
  if (Z.netzN > 0 && this.aPos[Z.netz]) { var sg = slot(Z.netz); dran(sg, wbild(hai ? 'biss' : 'netz'), 0, 0, 0.4, 1.14); zahl(sg, Z.netzN, 0.36, 0.4, 0.6, 0.52); }
  if (Z.schildN > 0) { var erst = true; this.randUm(Z.schild, L.geraet === 'uhu' ? '#ffcf5a' : '#e6edf5'); L.schr.forEach(function (s, q) { if (s.t !== Z.schild || Z.weg[q] || Z.dk[q] > 0) return; dran(schr(q), wbild(L.geraet === 'uhu' ? 'uhr' : 'klammer'), 0, 0, 0.24, 1.12); if (erst) { zahl(schr(q), Z.schildN, 0.38, 0.38, 0.3, 0.46); erst = false; } }); }
  for (i in Z.glut) if (!Z.weg[i]) { var rg = new T.Mesh(ringGeo(), stoff('licht', '#ff5a1e')); rg.scale.setScalar(1.08); rg.position.z = 0.06; schr(i).add(rg); this.wo.push(rg); dran(schr(i), bild('🔥', '', 84), 0, 0.02, 0.2, 0.6, 31); zahl(schr(i), Z.glut[i], 0.38, 0.38, 0.28, 0.42); }
  for (i in Z.tinte) if (!Z.weg[i]) dran(schr(i), wbild(L.geraet === 'dreiauge' ? 'glibber' : 'tinte'), 0, 0, 0.24, 1.2);
  this.neuZeichnen();
};
var RAND = {};
W.randUm = function (t, farbe) {
  var self = this, q = this.teile[t]; if (!q) return; var mat = RAND[farbe] || (RAND[farbe] = new T.MeshBasicMaterial({ color: farbe, side: T.BackSide, toneMapped: false }));
  q.g.children.slice().forEach(function (m) { if (!m.isMesh || m.userData.rand || m.isInstancedMesh) return; var g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); var s = g.boundingBox.getSize(new T.Vector3()), c = g.boundingBox.getCenter(new T.Vector3()); if (Math.max(s.x * m.scale.x, s.y * m.scale.y, s.z * m.scale.z) < 0.7) return; var h = new T.Mesh(g, mat), f = new T.Vector3(1 + 0.13 / Math.max(0.2, s.x * m.scale.x), 1 + 0.13 / Math.max(0.2, s.y * m.scale.y), 1 + 0.13 / Math.max(0.2, s.z * m.scale.z)); h.userData.rand = 1; h.quaternion.copy(m.quaternion); h.scale.copy(m.scale).multiply(f); h.position.copy(m.position).add(c.clone().multiply(m.scale).multiply(new T.Vector3(1 - f.x, 1 - f.y, 1 - f.z)).applyQuaternion(m.quaternion)); q.g.add(h); self.wo.push(h); });
};
/* Ziel auf der Rückseite? Dann dreht sich das Gerät sanft hin, sonst bleibt alles stehen */
W.hinschauen = function (a, z) {
  var L = this.L; if (!L || L.art !== '3d' || this.haelt || a === 'zu' || a === 'netz' || a === 'tausch') return; var self = this, i = z; if (a === 'schild') { i = -1; L.schr.forEach(function (s, q) { if (s.t === z && self.schr[q].g.visible && (i < 0 || !self.sichtbar(i, self.Zjetzt) && self.sichtbar(q, self.Zjetzt))) i = q; }); } if (i < 0 || !this.Zjetzt || this.sichtbar(i, this.Zjetzt)) return;
  var n = L.schr[i].n, g0 = this.gier, d = ((Math.atan2(n[0], n[2]) - g0 + PI) % TAU + TAU) % TAU - PI, n0 = this.nick, nz = n[1] > 0.8 ? 0.85 : 0.3; if (Math.abs(n[1]) > 0.9) d = 0; this.anim(0, 0.55, function (t) { self.gier = g0 + d * sanft(t); self.nick = misch(n0, nz, sanft(t)); self.kamera(); });
};
W.vorOrt = function (g) { g.position.set(this.vPos[1][0], -(this.vPos[0][1] + this.vPos[1][1]) / 2, 40); g.scale.setScalar(this.ks * 0.75); };
/* ein neuer Schlag: Wackeln, Funken am Ziel, dann steht das Zeichen da */
W.wehrOrt = function (a, z) { if (a === 'zu') return this.kPos[z]; if (a === 'netz') return this.aPos[z]; if (a === 'tausch') return this.vPos[0]; var L = this.L, i = z; if (a === 'schild') { i = -1; L.schr.forEach(function (s, q) { if (s.t === z && i < 0) i = q; }); } if (i < 0 || !this.schr[i]) return [this.cw / 2, this.ch / 2]; return this.schraubenPx(i); };
/* ───── Bild genau auf den Spielzustand setzen (Laden, Zurück) ───── */
W.pendelPose = function (L, ti, si, f) { var q = this.teile[ti], s = L.schr[si], P = L.teile[ti].pendel[si], w = P.w * f, px = s.x - this.versatz[0], py = s.y - this.versatz[1], dx = q.p0.x - px, dy = q.p0.y - py, c = Math.cos(w), n = Math.sin(w); q.g.position.set(px + dx * c - dy * n, py + dx * n + dy * c, q.p0.z); q.g.rotation.z = w; };
W.abgleich = function (L, Z, leise) {
  var self = this; if (!leise) { this.an = []; this.funken.p = []; } leeren(this.hw); this.kb = []; this.vor = [];
  L.teile.forEach(function (t, i) { var q = self.teile[i]; q.g.visible = !Z.tw[i]; q.g.position.copy(q.p0); q.g.rotation.set(0, 0, 0); q.g.scale.setScalar(1); if (Z.haengt[i] != null) self.pendelPose(L, i, Z.haengt[i], 1); if (q.seil) q.seil.visible = !Z.tw[i]; });
  L.schr.forEach(function (s, i) {
    var o = self.schr[i], e = o.ex, k = self.R / 0.4; o.bereit = 0; o.ab = 0; if (o.g.parent !== self.teile[s.t].g) self.teile[s.t].g.add(o.g); o.g.visible = !Z.weg[i]; o.g.position.copy(o.p0); o.g.quaternion.copy(o.q0); o.g.scale.setScalar(k);
    if (e.frage) { var zu = Z.dk[i] > 0; e.frage.visible = zu; o.m.geometry = schraubeGeo(zu ? -1 : s.c); } if (Z.eis[i] > 0 && !e.eis) self.eisDran(o, Z.eis[i]); if (e.eis) { e.eis.scale.setScalar(1); e.eis.visible = Z.eis[i] > 0; if (Z.eis[i] > 0) e.eisZ.material = bild(String(Z.eis[i]), '#ffffff', 96); }
    if (e.schloss) { e.schloss.visible = !Z.schluessel[L.teile[s.t].schloss]; e.schloss.position.set(0, 0, 0.13); e.schloss.scale.setScalar(1); } if (e.klappe) e.klappe.rotation.x = (Z.zug + s.klappe) % 2 ? 0 : -1.95; if (e.kette) e.kette.visible = !Z.weg[i]; ['gold', 'key', 'nr'].forEach(function (q) { if (e[q]) e[q].visible = true; }); ['heiss', 'flamme'].forEach(function (q) { if (e[q]) e[q].visible = !Z.kalt; }); if (e.rost) { e.rost.visible = SW.kern.rostig(L, Z, i); e.rost.scale.setScalar(1); } if (e.mag) e.mag.visible = e.magr.visible = true;
  }); this.wechselStand(L, Z);
  while (this.abl.length < Z.abl.length) this.abl.push({ m: null, bereit: 0 }); this.abl.length = Z.abl.length; this.ablageBauen(); this.vorschauBauen(L, Z);
  this.ordne(); for (var k = 0; k < Z.kisten.length; k++) { var q = Z.kisten[k]; this.kb.push(q ? this.kisteBauen(q.c, k, q.n) : Z.sperre && k === Z.kisten.length - 1 ? this.fachZu(k, Z.sperre - Z.voll) : null); }
  Z.abl.forEach(function (i, a) { self.abl[a] = { m: null, bereit: 0 }; if (i >= 0) { var m = self.hudSchraube(SW.kern.fb(L, Z, i)); self.hw.add(m); self.abl[a].m = m; } }); this.ordne(); this.warnung(Z); this.wehrStand(L, Z); this.neuZeichnen(true);
};
W.hudSchraube = function (c) { var m = new T.Mesh(schraubeGeo(c), this.matS); m.rotation.x = -0.16; return m; };
W.ablageBauen = function () { if (this.ablM) this.hw.remove(this.ablM); var m = this.ablM = new T.Mesh(ablageGeo(Math.max(5, this.abl.length)), this.matA); m.rotation.x = -0.16; this.hw.add(m); };
W.kisteBauen = function (c, k, voll) {
  var g = new T.Group(), m = new T.Mesh(kisteGeo(c), this.matK), o = { g: g, c: c, k: k, bereit: 0, land: 0, s: [] }; g.add(m); g.rotation.x = -0.16; for (var i = 0; i < voll; i++) { var s = new T.Mesh(schraubeGeo(c), this.matS); s.position.set(i - 1, 0, 0.2); g.add(s); } g.position.set(this.kPos[k][0], -this.kPos[k][1], 0); g.scale.setScalar(this.ks); this.hw.add(g); return o;
};
W.fachZu = function (k, n) {
  var g = new T.Group(), m = new T.Mesh(plattenGeo(rundeck(KB, KH, 0.3), [], 0.5, 0.14, 0.3, 5), stoff('metall', '#7f8a97')), o = { g: g, c: -1, k: k, zu: n, bereit: 0, land: 0, s: [] }; m.geometry.eigen = 1; g.add(m);
  var s = new T.Mesh(GEO.karte || (GEO.karte = new T.PlaneGeometry(1, 1)), bild('🔒', '', 88)), z = o.zahl = new T.Mesh(GEO.karte, bild('noch ' + n, '#ffffff', 34)); s.position.set(-0.85, 0, 0.6); s.scale.setScalar(1.05); z.position.set(0.5, 0, 0.6); z.scale.setScalar(2.0); g.add(s, z); g.rotation.x = -0.16; g.position.set(this.kPos[k][0], -this.kPos[k][1], 0); g.scale.setScalar(this.ks); this.hw.add(g); return o;
};
W.vorschauBauen = function (L, Z) { var self = this; this.vor.forEach(function (v) { self.hw.remove(v); }); this.vor = []; if (this.vorschauAn === false) return; for (var i = 0; i < 2 && Z.qi + i < L.kisten.length; i++) { var m = new T.Mesh(deckelGeo(SW.kern.naechste(L, Z, Z.qi + i)), this.matK); m.rotation.x = -0.16; this.hw.add(m); this.vor.push(m); } if (this.kPos) this.vor.forEach(function (v, i) { v.position.set(self.vPos[i][0], -self.vPos[i][1], -30); v.scale.setScalar(self.ks * (i ? 0.34 : 0.45)); }); };
W.warnung = function (Z) { var f = 0; Z.abl.forEach(function (a) { if (a < 0) f++; }); var b = f === 0 ? 0.75 : f === 1 ? 0.34 : 0; if (this.matA.warn !== b) { this.matA.warn = b; this.matA.emissive.set('#ff2a12'); this.matA.emissiveIntensity = b * 0.55; } return f; };
/* Auftritt: Teile setzen sich zusammen */
W.auftritt = function () {
  var self = this, d3 = this.L.art === '3d', n = this.teile.length, je = Math.min(0.035, 0.7 / n);
  this.teile.forEach(function (q, i) { if (!q.g.visible || (self.Zneu && self.Zneu.haengt[i] != null)) return; var p = q.p0, vx = d3 ? p.x * 0.9 : zuf(-0.4, 0.4), vy = d3 ? 3.2 : 0, vz = d3 ? p.z * 0.9 : 5; q.g.visible = false; self.anim(0.05 + i * je, 0.42, function (t) { q.g.visible = true; var k = 1 - raus3(t), f = 1 - k; q.g.position.set(p.x + vx * k, p.y + vy * k, p.z + vz * k); q.g.rotation.z = d3 ? 0 : k * 0.25 * (i % 2 ? 1 : -1); q.g.scale.setScalar(misch(0.6, 1, f)); }, function () { q.g.rotation.z = 0; }, true); self.an[self.an.length - 1].auftr = 1; });
  if (d3) { var g0 = this.gier; this.anim(0, 0.05 + n * je + 0.6, function (t) { self.gier = g0 + (1 - sanft(t)) * 2.2; self.kamera(); }, null, true); }
  this.kb.forEach(function (k, i) { if (!k) return; var y = k.g.position.y; k.g.position.y = y + 160; self.anim(0.1 + i * 0.07, 0.36, function (t) { k.g.position.y = -self.kPos[i][1] + 160 * (1 - federn(t)); }); });
  return 0.05 + n * je + 0.45;
};

/* ───── Einen Zug abspielen: alle Zeiten werden vorab gerechnet, schnelles Tippen bringt nichts durcheinander ───── */
var DREHZ = 0.2, FLUG = 0.3;
W.punktPx = function (o, aus) { var v = aus || new T.Vector3(); o.getWorldPosition(v); var tiefe = v.clone().applyMatrix4(this.cam.matrixWorldInverse).z; v.project(this.cam); return { x: (v.x + 1) / 2 * this.cw, y: (1 - v.y) / 2 * this.ch, k: this.ch / (2 * Math.tan(this.cam.fov * PI / 360) * -tiefe) }; };
/* schon getippt, während sich das Gerät noch zusammensetzt? Dann steht es sofort fertig da (sonst tauchen gefallene Teile wieder auf) */
W.auftrittFertig = function () { var l = this.an.filter(function (q) { return q.auftr; }); if (!l.length) return; this.an = this.an.filter(function (q) { return !q.auftr; }); l.forEach(function (q) { q.f(1); if (q.e) q.e(); }); };
W.spieleZug = function (ev, L, Z, o) {
  o = o || {}; this.auftrittFertig(); var self = this, jetzt = this.zeit, nr = 0, ab = jetzt, faellt = {}, serie = o.serie || 0; this.hinweisWeg();
  ev.forEach(function (e) {
    var s, q, k;
    switch (e.e) {
      case 'raus': {
        s = self.schr[e.i]; var st = jetzt + nr * 0.07, z = e.k >= 0 ? self.kb[e.k] : self.abl[e.slot]; nr++; ab = s.ab = st + DREHZ; var la = Math.max(ab + FLUG, (z.bereit || 0) + 0.04); z.land = Math.max(z.land || 0, la);
        self.schraubeRaus(s, L.schr[e.i].wechsel != null ? Object.assign({}, L.schr[e.i], { c: SW.kern.fb(L, Z, e.i) }) : L.schr[e.i], st - jetzt, la - jetzt, e.k >= 0 ? z : null, e.slot, e.k >= 0 ? serie + nr - 1 : -1, e.k >= 0 ? null : z); break; }
      case 'teil': k = Math.max(ab, faellt[-1] || 0); faellt[-1] = k + 0.09; faellt[e.t] = k; if (L.boss && Z.uebrig === 0) { (faellt.rest = faellt.rest || []).push(e.t); faellt.ab = k; } else self.teilFaellt(e.t, k - jetzt, L); break;
      case 'frei': s = self.schr[e.i]; if (L.schr[e.i].frage) (function (s, c) { self.anim(Math.max(0, (faellt[-1] || ab) - jetzt) + 0.1, 0.34, function (t) { if (t > 0.5 && s.ex.frage.visible) { s.ex.frage.visible = false; s.m.geometry = schraubeGeo(c); } var w = Math.cos(t * PI); s.g.scale.setScalar(self.R / 0.4 * (1 + Math.sin(t * PI) * 0.35)); s.m.scale.x = Math.max(0.05, Math.abs(w)); }, function () { s.m.scale.x = 1; s.g.scale.setScalar(self.R / 0.4); s.ex.frage.visible = false; s.m.geometry = schraubeGeo(c); self.ton('frage'); }, true); })(s, L.schr[e.i].c); break;
      case 'eis': (function (s, n) { self.nach(0.16, function () { if (n > 0) { s.ex.eisZ.material = bild(String(n), '#ffffff', 96); self.ton('eis'); self.anim(0, 0.2, function (t) { s.ex.eis.scale.setScalar(1 + Math.sin(t * PI) * 0.18); }); } else { s.ex.eis.visible = false; self.ton('eisweg'); var p = self.punktPx(s.g); self.funken.los(p.x, -p.y, '#bfe9ff', 22, { v: 150, s: 1.2 }); self.neuZeichnen(true); } }); })(self.schr[e.i], e.n); break;
      case 'schloss': L.schr.forEach(function (x, i) { if (L.teile[x.t].schloss !== e.nr) return; var so = self.schr[i].ex.schloss; self.anim(DREHZ + 0.25, 0.5, function (t) { so.position.z = 0.13 + t * 2.4; so.position.y = -t * t * 3; so.rotation.x = t * 4; so.scale.setScalar(1 - t * 0.7); }, function () { so.visible = false; so.rotation.x = 0; }, true); }); self.nach(DREHZ + 0.25, function () { self.ton('schloss'); }); break;
      case 'voll': self.kb.forEach(function (x) { if (x && x.zu) { x.zu--; if (x.zu > 0) x.zahl.material = bild('noch ' + x.zu, '#ffffff', 34); } }); q = self.kb[e.k]; q.fertig = q.land + 0.06; self.kisteVoll(q, q.fertig - jetzt, serie); faellt.k = q.fertig; break;
      case 'neu': { var alt = self.kb[e.k]; if (e.c < 0) { self.kb[e.k] = null; break; } q = self.kisteBauen(e.c, e.k, 0); q.bereit = alt.fertig + 0.46; self.kb[e.k] = q; q.unterwegs = 1; q.g.visible = false; (function (q, a) { self.anim(a, 0.26, function (t) { var p = self.kPos[q.k], v = self.vPos[0], f = raus3(t); q.g.visible = true; q.g.position.set(misch(v[0], p[0], f), -misch(v[1], p[1], f) + Math.sin(t * PI) * 22, 30 * (1 - t)); q.g.scale.setScalar(self.ks * misch(0.45, 1, f)); }, function () { q.unterwegs = 0; self.ordne(); }); })(q, q.bereit - 0.26 - jetzt); var zq = Z.qi; self.nach(q.bereit - 0.26 - jetzt, function () { if (self.L === L) self.vorschauBauen(L, { qi: Math.min(zq, L.kisten.length), tausch: Z.tausch }); }); break; }
      case 'auf': { var zu = self.kb[e.k], t1 = (faellt.k || jetzt) + 0.25; self.anim(t1 - jetzt, 0.4, function (t) { zu.unterwegs = 1; zu.g.position.y = -self.kPos[e.k][1] + t * t * 200; zu.g.rotation.z = t * 0.8; }, function () { self.hw.remove(zu.g); self.ton('schloss'); }); if (e.c < 0) { self.kb[e.k] = null; break; } q = self.kisteBauen(e.c, e.k, 0); q.unterwegs = 1; q.g.visible = false; q.bereit = t1 + 0.6; self.kb[e.k] = q; (function (q) { self.anim(q.bereit - 0.26 - jetzt, 0.26, function (t) { q.g.visible = true; q.g.scale.setScalar(self.ks * federn(t)); }, function () { q.unterwegs = 0; self.ordne(); }); })(q); self.nach(q.bereit - 0.2 - jetzt, function () { if (self.L === L) self.vorschauBauen(L, { qi: Math.min(Z.qi, L.kisten.length), tausch: Z.tausch }); }); break; }
      case 'rostweg': (function (o) { self.nach(0.18, function () { var p = self.punktPx(o.g); self.ton('rost'); self.funken.los(p.x, -p.y, '#b5602a', 16, { v: 120, s: 1.2 }); }); self.anim(0.18, 0.24, function (t) { o.ex.rost.scale.set(1 + t * 0.5, 1 + t * 0.5, 1 - t * 0.9); }, function () { o.ex.rost.visible = false; o.ex.rost.scale.setScalar(1); }, true); })(self.schr[e.i]); break;
      case 'magnet': (function (o, v) { self.nach(0.03, function () { var p = self.punktPx(o.g); self.ton('magnet'); self.funken.los(p.x, -p.y, '#dff3ff', 14, { v: 110, s: 1.1 }); }); })(self.schr[e.i], e.von); break;
      case 'pendel': (function (ti, si, a) { self.anim(a, 1.0, function (t) { var f = 1 - Math.exp(-5.5 * t) * Math.cos(t * 13); self.pendelPose(L, ti, si, t >= 1 ? 1 : f); }, null, true); self.nach(a, function () { self.ton('pendel'); }); })(e.t, e.i, ab - jetzt); break;
      case 'droht': self.nach(0.42, function () { self.ton('droht'); self.hinschauen(e.a, e.z); if (self.drohtFn) self.drohtFn(e.a, e.z); }); break;
      case 'daneben': self.nach(0.2, function () { var p = self.wehrOrt(e.a, e.z); self.ton('daneben'); if (self.danebenFn) self.danebenFn(p[0], p[1]); }); break;
      case 'los': if (e.a === 'zu' || e.a === 'alles') self.nach(0.2, function () { self.ton('schloss'); }); break;
      case 'angriff': (function (a, z) {
        if (a === 'frost') { var o = self.schr[z]; if (!o.ex.eis) { self.eisDran(o, 3); } o.ex.eis.visible = false; }
        self.nach(0.42, function () { self.wackel = 1.3; self.ton('angriff', a); var p = self.wehrOrt(a, z); self.funken.los(p[0], -p[1], { frost: '#bfe9ff', zu: '#ffcf2e', netz: '#ffffff', schild: '#ffd98a', glut: '#ff7a2a', tinte: '#9a6ad8', tausch: '#ff9ad0' }[a] || '#ffffff', 30, { v: 210, s: 1.3 }); if (self.angriffFn) self.angriffFn(a, z); self.bossSprung();
          if (a === 'frost' && Z.eis[z] > 0) { var e2 = self.schr[z].ex; e2.eis.visible = true; e2.eisZ.material = bild(String(Z.eis[z]), '#ffffff', 96); self.anim(0, 0.35, function (t) { e2.eis.scale.setScalar(Math.max(0.01, federn(t))); }, null, true); }
          if (a === 'tausch') self.vor.forEach(function (v, i) { var x = v.position.x, y = v.position.y; self.anim(0, 0.4, function (t) { v.position.set(x + Math.sin(t * PI) * (i ? -26 : 26), y + Math.sin(t * PI * 3) * 4, -30); v.rotation.z = Math.sin(t * PI * 2) * 0.5; }, function () { v.rotation.z = 0; }); }); self.nach(0.24, function () { if (self.L === L && a === 'tausch') self.vorschauBauen(L, Z); }); });
      })(e.a, e.z); break;
      case 'umzug': { q = self.kb[e.k]; var a = e.von >= 0 ? self.abl[e.von] : null, t0 = Math.max(q.bereit, a ? (a.land || 0) : 0) + 0.02 + (faellt.u = (faellt.u || 0) + 0.05); q.land = Math.max(q.land, t0 + 0.28); self.umzug(a, e, q, t0 - jetzt, L, serie); if (a) self.abl[e.von] = { m: null, bereit: t0 + 0.05, land: 0 }; break; }
    }
  });
  if (L.boss) { var neuS = ev.some(function (e) { return e.e === 'angriff' || e.e === 'droht'; }); if (neuS) { this.wehrWeg(); this.nach(0.44, function () { if (self.L === L && self.Zjetzt === Z) self.wehrStand(L, Z); }); } else this.nach(0.16, function () { if (self.L === L && self.Zjetzt === Z) self.wehrStand(L, Z); }); this.Zjetzt = Z; }
  this.wechselStand(L, Z, true);
  if (Z.kalt) this.schr.forEach(function (s) { if (s.ex.heiss && s.ex.heiss.visible) { s.ex.heiss.visible = s.ex.flamme.visible = false; } });
  if (faellt.rest) this.bossKnall(faellt.rest, Math.max(faellt.ab - jetzt, 0) + 0.15, L);
  var warn = this.warnung(Z); L.schr.forEach(function (s, i) { var e = self.schr[i].ex; if (!e.klappe || Z.weg[i]) return; var ziel = (Z.zug + s.klappe) % 2 ? 0 : -1.95, von = e.klappe.rotation.x; if (Math.abs(ziel - von) < 0.01) return; self.anim(0.14, 0.22, function (t) { e.klappe.rotation.x = misch(von, ziel, sanft(t)); }, function () { self.ton('klappe'); }, true); });
  var ende = 0; this.an.forEach(function (q) { ende = Math.max(ende, q.a + q.d - jetzt); }); return { dauer: ende, frei: warn };
};
W.schraubeRaus = function (s, L, ab, land, kiste, slot, stufe, ablO) {
  var self = this, n = new T.Vector3(0, 0, 1).applyQuaternion(s.q0), hoch = this.L.art === '3d' ? 0.55 : 0.72, e = s.ex, dreh0 = s.m.rotation.z; ['eis', 'schloss', 'klappe', 'kette', 'frage', 'key', 'heiss', 'flamme', 'nr', 'rost', 'mag', 'magr', 'mini'].forEach(function (k) { if (e[k]) e[k].visible = false; }); if (e.frage) s.m.geometry = schraubeGeo(L.c); if (s.soll) { s.soll = [schraubeGeo(L.c), s.soll[1], false]; s.m.geometry = s.soll[0]; }
  this.nach(ab, function () { self.ton('dreh'); });
  this.anim(ab, DREHZ, function (t) { s.m.rotation.z = dreh0 + t * TAU * 2.4; s.g.position.copy(s.p0).addScaledVector(n, hoch * sanft(t)); }, function () { self.abflug(s, L, land - ab - DREHZ, kiste, slot, stufe, ablO); }, true);
};
W.abflug = function (s, L, dauer, kiste, slot, stufe, ablO) {
  var self = this, p = this.punktPx(s.g), m = this.hudSchraube(L.c), q = new T.Quaternion(), k0 = p.k * this.R / 0.4, zq = new T.Quaternion().setFromEuler(new T.Euler(-0.16, 0, 0)); s.g.getWorldQuaternion(q); q.premultiply(this.cam.quaternion.clone().invert()); s.g.visible = false; this.hw.add(m); if (ablO) { ablO.m = m; ablO.unterwegs = 1; }
  var ziel = function () { return kiste ? [kiste.g.position.x + (slot - 1) * self.ks, kiste.g.position.y + 0.03 * self.ks] : [self.aPos[slot][0], -self.aPos[slot][1]]; }, sz = kiste ? this.ks : this.as, bog = Math.min(60, 24 + Math.abs(p.x - ziel()[0]) * 0.12);
  if (L.gold) { this.nach(0, function () { self.ton('gold'); if (self.goldFn) self.goldFn(p.x, p.y); }); this.funken.los(p.x, -p.y, '#ffd24a', 18, { v: 140, s: 1.1 }); }
  this.anim(0, dauer, function (t) { var z = ziel(), f = sanft(t); m.position.set(misch(p.x, z[0], f) + Math.sin(t * PI) * bog * (p.x < self.cw / 2 ? -0.5 : 0.5), misch(-p.y, z[1], f), 260 * (1 - t) + 30); m.quaternion.copy(q).slerp(zq, f); m.rotateZ(t * TAU * 1.5); m.scale.setScalar(misch(k0, sz, f) * (1 + Math.sin(t * PI) * 0.18)); }, function () {
    if (kiste) { self.hw.remove(m); m.position.set(slot - 1, 0, 0.2); m.rotation.set(0, 0, zuf(-0.3, 0.3)); m.scale.setScalar(1); kiste.g.add(m); self.anim(0, 0.16, function (t) { if (!kiste.unterwegs) kiste.g.scale.setScalar(self.ks * (1 + Math.sin(t * PI) * 0.06)); m.position.z = 0.2 + 0.25 * (1 - t); }); self.funken.los(kiste.g.position.x + (slot - 1) * self.ks, kiste.g.position.y, FARBEN[L.c].c, 7, { v: 90, s: 0.8 }); self.ton('klack', stufe); }
    else { ablO.unterwegs = 0; m.position.set(self.aPos[slot] ? self.aPos[slot][0] : m.position.x, self.aPos[slot] ? -self.aPos[slot][1] : m.position.y, 0.1 * self.as); m.rotation.set(-0.16, 0, zuf(-0.3, 0.3)); self.ton('ablage'); }
  });
};
W.umzug = function (a, e, q, ab, L, stufe) {
  var self = this, m, c = q.c; this.nach(ab, function () { m = a && a.m; if (!m) { m = self.hudSchraube(c); m.position.set(self.aX - self.aB / 2 - 20, -self.aY, 40); m.scale.setScalar(self.as * 0.8); self.hw.add(m); } var x = m.position.x, y = m.position.y, s0 = m.scale.x; self.anim(0, 0.24, function (t) { var f = sanft(t); m.position.set(misch(x, q.g.position.x + (e.slot - 1) * self.ks, f), misch(y, q.g.position.y, f) , 120 * Math.sin(t * PI) + 20); m.scale.setScalar(misch(s0, self.ks, f)); }, function () { self.hw.remove(m); m.position.set(e.slot - 1, 0, 0.2); m.rotation.set(0, 0, 0.1); m.scale.setScalar(1); q.g.add(m); self.ton('klack', stufe + e.slot); }); });
};
W.kisteVoll = function (q, ab, serie) {
  var self = this, d = new T.Mesh(deckelGeo(q.c), this.matK); d.visible = false; q.g.add(d); q.unterwegs = 1;
  this.anim(ab, 0.13, function (t) { d.visible = true; d.position.z = 0.6 + 2.6 * (1 - t * t); d.position.y = 0.9 * (1 - t); d.rotation.x = -1.1 * (1 - t); }, function () { self.ton('kiste', serie); self.funken.los(q.g.position.x, q.g.position.y, FARBEN[q.c].c, 30, { v: 230, s: 1.25, b: self.ks * 1.2, h: self.ks * 0.4 }); if (self.kisteFn) self.kisteFn(q.g.position.x, -q.g.position.y, q.c); });
  this.anim(ab + 0.13, 0.12, function (t) { var k = Math.sin(t * PI) * 0.14; q.g.scale.set(self.ks * (1 + k), self.ks * (1 - k), self.ks); });
  this.anim(ab + 0.25, 0.26, function (t) { q.g.position.y = -self.kPos[q.k][1] + t * t * 190; q.g.rotation.z = t * t * 0.5 * (q.k % 2 ? -1 : 1); q.g.scale.setScalar(self.ks * (1 - t * 0.3)); }, function () { self.hw.remove(q.g); });
};
W.teilFaellt = function (ti, ab, L) {
  var self = this, q = this.teile[ti], t = L.teile[ti], d3 = L.art === '3d', p = q.p0, gr = d3 ? Math.max(t.g[0], t.g[1], t.g[2] || 0) / 3.4 : Math.sqrt(t.gr || 4) / 2.6, n = new T.Vector3(); gr = lim(gr, 0.6, 1.5); this.nach(ab, function () { if (q.seil) q.seil.visible = false; self.ton('fall', gr); if (gr > 1.15) self.wackel = Math.max(self.wackel, 0.9); });
  if (d3) { L.schr.forEach(function (s) { if (s.t === ti) n.add(new T.Vector3(s.n[0], s.n[1], s.n[2])); }); n.y *= 0.5; if (n.lengthSq() < 0.02) n.set(p.x, 0, p.z); if (n.lengthSq() < 0.02) n.set(Math.sin(this.gier), 0, Math.cos(this.gier)); n.normalize(); var rx = zuf(-2.4, 2.4), rz = zuf(-2.4, 2.4); this.anim(ab, 0.72, function (f) { var s = f * 0.72; q.g.position.set(p.x + n.x * 5.4 * s, p.y + n.y * 3 * s + 3.4 * s - 15 * s * s, p.z + n.z * 5.4 * s); q.g.rotation.set(rx * s, 0, rz * s); q.g.scale.setScalar(f > 0.6 ? Math.max(0.001, 1 - (f - 0.6) / 0.4) : 1); }, function () { q.g.visible = false; self.schattenAn(); }, true); }
  else { var w = zuf(-1.5, 1.5), vx = zuf(-1.6, 1.6), ba = null, r0 = 0; this.anim(ab, 0.74, function (f) { if (!ba) { ba = q.g.position.clone(); r0 = q.g.rotation.z; } var s = f * 0.74; q.g.position.set(ba.x + vx * s, ba.y + 1.6 * s - 24 * s * s, p.z + Math.min(1, f * 5) * (1.6 + (9 - t.lage) * 0.12)); q.g.rotation.set(s * 0.9, 0, r0 + w * s); }, function () { q.g.visible = false; }, true); }
};
/* „Geht nicht“: was darüberliegt, wackelt kurz */
W.nein = function (i, L, Z, was) {
  var self = this, s = this.schr[i], p = s.p0; this.anim(0, 0.3, function (t) { var k = Math.sin(t * PI * 5) * (1 - t) * 0.07; s.g.position.set(p.x + k, p.y, p.z); }, function () { s.g.position.copy(p); }, true);
  if (was === 'zu') L.deckt.forEach(function (d, ti) { if (Z.haengt[ti] != null) d = L.teile[ti].pendel[Z.haengt[ti]].deckt; if (Z.tw[ti] || d.indexOf(i) < 0) return; var q = self.teile[ti].g, r0 = Z.haengt[ti] != null ? L.teile[ti].pendel[Z.haengt[ti]].w : 0; self.anim(0, 0.34, function (t) { var k = Math.sin(t * PI * 4) * (1 - t); if (L.art === '3d') q.scale.setScalar(1 + Math.abs(k) * 0.045); else q.rotation.z = r0 + k * 0.045; }, function () { q.rotation.z = r0; q.scale.setScalar(1); }, true); });
};
/* Leuchtring als Tipp */
W.hinweis = function (i, lang) {
  this.hinweisWeg(); var self = this, s = this.schr[i], r = this.schein = new T.Mesh(GEO.schein || (GEO.schein = new T.RingGeometry(0.5, 0.64, 40)), this.matSchein); r.position.z = 0.22; r.renderOrder = 80; s.g.add(r);
  if (this.L.art === '3d') { var n = this.L.schr[i].n, ziel = Math.atan2(n[0], n[2]), g0 = this.gier, d = ((ziel - g0 + PI) % TAU + TAU) % TAU - PI, n0 = this.nick, nz = n[1] > 0.8 ? 0.85 : 0.3; if (Math.abs(n[1]) > 0.9) d = 0; if (Math.abs(d) > 0.5 || n[1] > 0.8) this.anim(0, 0.5, function (t) { self.gier = g0 + d * sanft(t); self.nick = misch(n0, nz, sanft(t)); self.kamera(); }); }
  this.anim(0, lang || 3.2, function (t) { var k = 0.5 + 0.5 * Math.sin(t * (lang || 3.2) * 7); r.scale.setScalar(1 + k * 0.22); }, function () { if (self.schein === r) self.hinweisWeg(); }); this.an[this.an.length - 1].hin = 1;
};
W.hinweisWeg = function () { this.an = this.an.filter(function (q) { return !q.hin; }); if (this.schein) { if (this.schein.parent) this.schein.parent.remove(this.schein); this.schein = null; this.neuZeichnen(); } };
/* Extra-Loch, Ablage leeren */
/* Ablage kurz pulsieren lassen („hier oben ist sie“) */
W.ablageZeigen = function () { var self = this; this.anim(1.1, 2.6, function (t) { if (self.ablM) self.ablM.scale.setScalar(self.as * (1 + Math.abs(Math.sin(t * PI * 3)) * 0.1)); }, function () { self.ordne(); }, true); };
W.lochDazu = function (Z) { var self = this; this.abl.push({ m: null, bereit: 0 }); this.ablageBauen(); this.ordne(); this.warnung(Z); this.anim(0, 0.35, function (t) { self.ablM.scale.setScalar(self.as * (1 + Math.sin(t * PI) * 0.08)); }, function () { self.ordne(); }); };
W.ablageLeeren = function (ev, Z) { var self = this; ev.forEach(function (e, n) { if (e.e !== 'beutel') return; var a = self.abl[e.von], m = a.m; self.abl[e.von] = { m: null, bereit: 0 }; if (!m) return; var x = m.position.x, y = m.position.y, s = m.scale.x; self.anim(n * 0.05, 0.4, function (t) { m.position.set(misch(x, self.cw + 60, t * t), y + Math.sin(t * PI) * 60, 80); m.rotation.z = t * 9; m.scale.setScalar(s * (1 - t * 0.3)); }, function () { self.hw.remove(m); }); }); this.warnung(Z); };

W.bossSprung = function () { var g = this.wurzel, self = this; this.anim(0, 0.4, function (t) { var k = Math.sin(t * PI); g.position.y = k * 0.28; g.rotation.y = Math.sin(t * PI * 2) * 0.06; }, function () { g.position.y = 0; g.rotation.y = 0; self.neuZeichnen(true); }, true); };
/* Der letzte Rest zittert und glüht, dann fliegt der ganze Endgegner in die Luft: alle Teile und ein Schwall Schrauben */
W.bossKnall = function (rest, ab, L) {
  var self = this, g0 = this.wurzel, v = new T.Vector3(), mitte = new T.Vector3(), Z = 0.75; rest.forEach(function (t) { mitte.add(self.teile[t].p0); }); mitte.multiplyScalar(1 / rest.length); mitte.y = Math.max(1.2, mitte.y);
  function px() { v.copy(mitte); g0.localToWorld(v); v.project(self.cam); return [(v.x + 1) / 2 * self.cw, (1 - v.y) / 2 * self.ch]; }
  this.nach(ab, function () { self.ton('bossweg'); });
  this.anim(ab, Z, function (t) { self.wackel = Math.max(self.wackel, t * 1.5); rest.forEach(function (r) { var q = self.teile[r]; q.g.position.set(q.p0.x + zuf(-1, 1) * 0.09 * t, q.p0.y + zuf(-1, 1) * 0.06 * t, q.p0.z + zuf(-1, 1) * 0.09 * t); q.g.scale.setScalar(1 + Math.sin(t * PI * 9) * 0.05 * t + t * 0.08); }); }, null, true);
  for (var i = 0; i < 7; i++) this.nach(ab + i * 0.1, function () { var p = px(); self.funken.los(p[0] + zuf(-40, 40), -p[1] + zuf(-40, 40), ['#ffd24a', '#ff7a2a', '#ffffff'][Math.floor(Math.random() * 3)], 8, { v: 160, s: 1.1 }); });
  this.nach(ab + Z, function () {
    var p = px(); self.wackel = 4.2; self.ton('bumm'); self.ton('bumm2'); ['#ffd24a', '#ff7a2a', '#ffffff', '#ff4f9a', '#62e3ea'].forEach(function (c) { self.funken.los(p[0], -p[1], c, 34, { v: 430, s: 1.7, l: 1.5, auf: 90 }); });
    [[0, '#ffffff', 0.9], [0.09, '#ffd24a', 0.75]].forEach(function (q) { var m = new T.Mesh(GEO.welle || (GEO.welle = new T.RingGeometry(0.8, 1, 64)), new T.MeshBasicMaterial({ color: q[1], transparent: true, opacity: q[2], depthTest: false, depthWrite: false, toneMapped: false })); m.position.set(p[0], -p[1], 150); m.renderOrder = 88; m.visible = false; self.hud.add(m); self.anim(q[0], 0.6, function (t) { m.visible = true; m.scale.setScalar(20 + raus3(t) * Math.max(self.cw, self.ch) * 0.62); m.material.opacity = q[2] * (1 - t); }, function () { self.hud.remove(m); m.material.dispose(); }); });
    self.teile.forEach(function (q, i) { var w = i * 2.4 + zuf(-0.4, 0.4), r = zuf(2.6, 6.2), h = zuf(5, 10.5), rx = zuf(-7, 7), rz = zuf(-7, 7), s0 = zuf(0.6, 0.9); q.g.visible = true; q.g.traverse(function (m) { if (m !== q.g && m.parent === q.g && !m.isMesh) m.visible = false; }); self.anim(0, 1.35, function (t) { var s = t * 1.35; q.g.position.set(mitte.x + Math.sin(w) * r * s, mitte.y + h * s - 9.5 * s * s, mitte.z + Math.cos(w) * r * s); q.g.rotation.set(rx * s, 0, rz * s); q.g.scale.setScalar(s0 * (t > 0.75 ? Math.max(0.001, 1 - (t - 0.75) / 0.25) : 1)); }, function () { q.g.visible = false; q.g.rotation.set(0, 0, 0); }, true); });
    var n = 46, o = new T.Object3D(), l = []; for (var i = 0; i < n; i++) { var w = Math.random() * TAU; l.push({ x: Math.sin(w) * zuf(1.5, 7), z: Math.cos(w) * zuf(1.5, 7), h: zuf(6, 13), a: zuf(-9, 9), b: zuf(-9, 9), g: zuf(0.55, 0.85) }); } var ms = []; for (var c = 0; c < 6; c++) { var mm = new T.InstancedMesh(schraubeGeo([0, 1, 2, 3, 4, 6][c]), self.matS, 8); mm.frustumCulled = false; ms.push(mm); g0.add(mm); }
    self.anim(0, 1.5, function (t) { var s = t * 1.5; ms.forEach(function (mm, c) { for (var k = 0; k < 8; k++) { var q = l[c * 7 + k]; o.position.set(mitte.x + q.x * s, mitte.y + q.h * s - 9.5 * s * s, mitte.z + q.z * s); o.rotation.set(q.a * s, q.b * s, 0); o.scale.setScalar(q.g * (t > 0.8 ? (1 - t) / 0.2 : 1) + 0.001); o.updateMatrix(); mm.setMatrixAt(k, o.matrix); } mm.instanceMatrix.needsUpdate = true; }); }, function () { ms.forEach(function (mm) { g0.remove(mm); mm.dispose(); }); }, true);
  });
  this.nach(ab + Z + 1.45, function () {});
};
W.treff = function () { var self = this, g0 = this.wurzel; this.wackel = Math.max(this.wackel, 0.7); this.anim(0, 0.32, function (t) { var k = Math.sin(t * PI) * 0.07; g0.scale.set(1 + k, 1 - k, 1 + k); }, function () { g0.scale.set(1, 1, 1); self.neuZeichnen(true); }, true); };
/* ───── Antippen ───── */
W.schraubenPx = function (i) { var s = this.L.schr[i], v; if (this.L.art === '3d') v = new T.Vector3(s.p[0] + s.n[0] * 0.1, s.p[1] + s.n[1] * 0.1, s.p[2] + s.n[2] * 0.1); else v = new T.Vector3(s.x - this.versatz[0], s.y - this.versatz[1], this.L.teile[s.t].lage * SCHICHT + 0.3); v.project(this.cam); return [(v.x + 1) / 2 * this.cw, (1 - v.y) / 2 * this.ch]; };
W.sichtbar = function (i, Z) {
  var L = this.L, s = L.schr[i]; if (Z.weg[i]) return false; if (L.art !== '3d') return true; var c = this.cam.position, d = [c.x - s.p[0], c.y - s.p[1], c.z - s.p[2]], l = Math.hypot(d[0], d[1], d[2]); d = [d[0] / l, d[1] / l, d[2] / l]; if (d[0] * s.n[0] + d[1] * s.n[1] + d[2] * s.n[2] < 0.16) return false;
  var o = [s.p[0] + s.n[0] * 0.16, s.p[1] + s.n[1] * 0.16, s.p[2] + s.n[2] * 0.16]; for (var t = 0; t < L.teile.length; t++) if (!Z.tw[t] && t !== s.t && SW.kern.trifft(L.teile[t], o, d)) return false; return true;
};
W.treffer = function (x, y, Z) {
  var L = this.L, K = SW.kern, b = -1, bw = 1e9, r = Math.max(26, Math.min(44, this.pu * this.R * 1.5)); for (var i = 0; i < L.schr.length; i++) { if (Z.weg[i]) continue; var p = this.schraubenPx(i), d = Math.hypot(p[0] - x, p[1] - y); if (d > r) continue; var zu = Z.dk[i] > 0, w = d + (K.frei(L, Z, i) ? 0 : zu ? 16 : 7); if (w >= bw) continue; if (L.art === '3d' && !this.sichtbar(i, Z)) continue; bw = w; b = i; } return b;
};
W.drehen = function (dx, dy) { if (this.L && this.L.art !== '3d' && !this.schau) return; this.gier -= dx * 0.0085; this.nick = lim(this.nick + dy * 0.007, -0.35, 1.25); this.kamera(); };
W.zoomen = function (f, x, y) { var z = lim(this.zoom * f, 1, 2.6), k = z / this.zoom; this.zoom = z; if (z === 1) { this.schiebX = this.schiebY = 0; } else { this.schiebX *= k; this.schiebY *= k; } this.kamera(); };
W.schieben = function (dx, dy) { if (this.zoom <= 1.01) return; var g = this.feld, mx = g.w * (this.zoom - 1) / 2, my = g.h * (this.zoom - 1) / 2 + 20; this.schiebX = lim(this.schiebX + dx, -mx, mx); this.schiebY = lim(this.schiebY + dy, -my, my); this.kamera(); };

/* ───── Jubel ───── */
W.konfetti = function (n) {
  n = n || 110; var m = new T.InstancedMesh(GEO.konf || (GEO.konf = new T.PlaneGeometry(1, 0.62)), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }), n), l = []; m.frustumCulled = false; m.renderOrder = 95;
  for (var i = 0; i < n; i++) { var li = i % 2; l.push({ x: li ? -10 : this.cw + 10, y: -this.ch * zuf(0.5, 0.75), a: (li ? 1 : -1) * zuf(0.25, 1.1) * Math.min(this.cw, 620), b: zuf(0.75, 1.45) * Math.min(this.ch, 820), r: zuf(0, 6), s: zuf(-9, 9), g: zuf(7, 13), t: zuf(2, 4) }); m.setColorAt(i, new T.Color(FARBEN[i % 9].c)); } this.konf = { m: m, l: l, t: 0 }; this.hud.add(m); this.konfTick(0);
};
W.konfTick = function (dt) { var k = this.konf, o = new T.Object3D(), da = false; k.t += dt; for (var i = 0; i < k.l.length; i++) { var q = k.l[i]; q.a *= Math.pow(0.25, dt); q.b = Math.max(q.b - 900 * dt, -190); q.x += (q.a + Math.sin(k.t * 3 + i) * 26) * dt; q.y += q.b * dt; q.r += q.s * dt; if (q.y > -this.ch - 20) da = true; o.position.set(q.x, q.y, 300); o.rotation.set(q.r, q.r * 0.7, q.r * 0.4); o.scale.setScalar(q.g); o.updateMatrix(); k.m.setMatrixAt(i, o.matrix); } k.m.instanceMatrix.needsUpdate = true; if (!da || k.t > 6) { this.hud.remove(k.m); this.konf = null; } };
/* 3D-Gerät baut sich zum Sieg glänzend wieder zusammen */
W.zusammenbau = function () {
  if (!this.L) return 0; if (this.L.art !== '3d') { var s0 = this, nn = this.teile.length; this.teile.forEach(function (q, i) { var p = q.p0, w = i * 2.4; q.g.rotation.set(0, 0, 0); q.g.visible = false; if (s0.L.teile[i].latte) return; s0.anim(0.1 + i * 0.7 / nn, 0.42, function (t) { var k = 1 - raus3(t); q.g.visible = true; q.g.position.set(p.x + Math.sin(w) * 7 * k, p.y + Math.cos(w) * 7 * k, p.z + 3 * k); q.g.rotation.z = k * 2.5; q.g.scale.setScalar(1 - k * 0.4); }, function () { q.g.position.copy(p); q.g.rotation.z = 0; q.g.scale.setScalar(1); }, true); }); return 1.2; }
  var self = this, n = this.teile.length; this.teile.forEach(function (q, i) { var p = q.p0, w = i * 2.4; q.g.rotation.set(0, 0, 0); q.g.scale.setScalar(1); q.g.visible = false; self.anim(0.1 + i * 0.6 / n, 0.45, function (t) { q.g.visible = true; var k = 1 - raus3(t); q.g.position.set(p.x + Math.sin(w) * 5 * k, p.y + 4 * k, p.z + Math.cos(w) * 5 * k); q.g.rotation.y = k * 3; q.g.scale.setScalar(1 - k * 0.6); }, function () { q.g.rotation.y = 0; }, true); });
  var g0 = this.gier, n0 = this.nick, vorn = 0.5 + TAU * Math.ceil((g0 - 0.5) / TAU + 0.55);      /* eine gute Drehung, am Ende schaut das Gerät nach vorn */
  this.anim(0.1, 1.7, function (t) { self.gier = misch(g0, vorn, sanft(t)); self.nick = misch(n0, 0.28, t); self.kamera(); }, null, true); if (this.L.boss) this.weisseFahne(1.2, vorn); return 1.3;
};
/* Der besiegte Endgegner gibt auf: neben ihm steht eine weiße Fahne */
W.weisseFahne = function (ab, gier) {
  var self = this, f = new T.Group(), r = this.mass.r - 0.42, a = gier + 0.36, st = new T.Mesh(new T.CylinderGeometry(0.06, 0.075, 3.1, 14), stoff('holz', '#a8743c')), kn = new T.Mesh(new T.SphereGeometry(0.13, 18, 12), this.matGold), fu = new T.Mesh(walze(0.34, 0.16), stoff('holz', '#7a4b27')), tg = new T.PlaneGeometry(1.5, 0.98, 24, 6), tu = new T.Mesh(tg, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, side: T.DoubleSide }));
  function wehen(z) { var p = tg.attributes.position; for (var i = 0; i < p.count; i++) { var x = p.getX(i) + 0.75; p.setZ(i, Math.sin(x * 4.2 - z) * 0.13 * Math.min(1, x * 1.6)); } p.needsUpdate = true; tg.computeVertexNormals(); }
  wehen(0); st.position.y = 1.55; kn.position.y = 3.16; fu.position.y = 0.08; tu.position.set(0.79, 2.52, 0); [st, kn, fu, tu].forEach(function (m) { m.castShadow = true; if (m !== kn) m.geometry.eigen = 1; f.add(m); }); kn.geometry.eigen = 1;
  f.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); f.rotation.y = gier; f.visible = false; this.wurzel.add(f);
  this.anim(ab, 0.5, function (t) { f.visible = true; f.scale.setScalar(Math.max(0.01, federn(t))); }, function () { f.scale.setScalar(1); }, true); this.anim(ab, 2.6, function (t) { wehen(t * 14 * (1 - t * 0.45)); f.rotation.z = Math.sin(t * 16) * 0.1 * (1 - t); }, null, true); this.nach(ab, function () { self.ton('klack', 2); });
};
/* Gerät zum Anschauen (Startbild, Sammlung) */
W.zeigeGeraet = function (id, o) {
  o = o || {}; this.weg(); this.L = null; this.schau = id; this.ohneHud = true; this.zoom = 1; this.schiebX = this.schiebY = 0; this.vg = this.vn = 0; this.schauFeld = o.feld || null; this.setzeThema(o.thema || 'werkstatt', o.runde || 0); var K = SW.kern, g = this.nurTeile(id), self = this, pal = SW.palette(id, o.lack);
  if (o.metall) { pal = { haupt: o.metall, zweit: o.metall, akzent: o.metall }; }
  this.mass = this.mass3(g.teile); this.schattenBauen(); g.teile.forEach(function (t) { var q = self.baueTeil3(t, pal); if (o.metall) q.g.children.forEach(function (m, i) { m.material = stoff('politur', i ? '#' + new T.Color(o.metall).multiplyScalar(0.8).getHexString() : o.metall); }); self.wurzel.add(q.g); self.teile.push(q); });
  this.R = K.R3; var L = { art: '3d', teile: g.teile.map(function () { return {}; }) }; if (!o.ohneSchrauben) g.schr.forEach(function (s, i) { s.c = o.schraubenFarbe != null ? o.schraubenFarbe : (i * 5) % 9; self.schr.push(self.baueSchraube(L, s, i)); }); this.messen();
  this.gier = 0.6; this.nick = 0.26; this.auto = o.auto || 0; this.groesse(); this.neuZeichnen(true);
};
W.nurTeile = function (id) { var K = SW.kern, p = SW.PLAENE[id]; if (!p.werk) return K.geometrie3(K.zufall(77), { geraet: id, N: 34, platten: 0 }); var b = new K.Bau(K.zufall(7)); p.bau(b, K.zufall(7)); return { teile: b.t, schr: [] }; };
/* kleines Standbild eines Geräts (für die Sammlung) */
W.foto = function (id, px, o) {
  var alt = { L: this.L }; if (!this.fotoM) this.fotoM = {}; var k = id + px + (o && o.metall || '') + (o && o.dunkel ? 'd' : '') + (o && o.lack || ''); if (this.fotoM[k]) return this.fotoM[k]; var K = SW.kern, g = this.nurTeile(id), sz = new T.Scene(), self = this, pal = SW.palette(id, o && o.lack), mass = this.mass3(g.teile), L = { art: '3d', teile: g.teile.map(function () { return {}; }) }, te = this.teile, R = this.R; sz.environment = this.env; sz.environmentIntensity = 0.85; this.teile = []; this.R = K.R3;
  var fotoG = [], dunkel = new T.MeshBasicMaterial({ color: 0x2a2233 }); g.teile.forEach(function (t) { var q = self.baueTeil3(t, pal); q.g.children.forEach(function (m, i) { if (o && o.dunkel) m.material = dunkel; else if (o && o.metall) m.material = stoff('politur', i ? '#' + new T.Color(o.metall).multiplyScalar(0.8).getHexString() : o.metall); }); sz.add(q.g); fotoG.push(q.g); self.teile.push(q); }); if (!(o && o.dunkel)) g.schr.forEach(function (s, i) { s.c = (i * 5) % 9; self.baueSchraube(L, s, i); });
  this.teile = te; this.R = R; var l = new T.DirectionalLight(0xfff2dd, 2.1); l.position.set(-5, 10, 9); sz.add(l); sz.add(new T.HemisphereLight(0xffffff, 0x6b5a50, 0.6));
  var c = new T.PerspectiveCamera(22, 1, 1, 80), D = Math.max(mass.hw, mass.hh) / Math.tan(11 * PI / 180) * 1.02, r = this.r, pr = r.getPixelRatio(), gr = new T.Vector2(); r.getSize(gr); c.position.set(Math.sin(0.6) * Math.cos(0.3) * D, mass.y + Math.sin(0.3) * D, Math.cos(0.6) * Math.cos(0.3) * D); c.lookAt(0, mass.y, 0); (function (pk) { var b, h, i; for (i = 0; i < 3; i++) { b = rahmen(pk, 0.6, 0.3, mass.y, D); h = Math.max(b[1] - b[0], b[3] - b[2]) / 2 * 1.05; D = h / Math.tan(11 * PI / 180); } c.position.set(Math.sin(0.6) * Math.cos(0.3) * D, mass.y + Math.sin(0.3) * D, Math.cos(0.6) * Math.cos(0.3) * D); c.lookAt(0, mass.y, 0); c.setViewOffset(px, px, (b[0] + b[1]) / 4 / h * px, -(b[2] + b[3]) / 4 / h * px, px, px); c.updateProjectionMatrix(); })(umriss(fotoG)); r.setPixelRatio(1); r.setSize(px, px, false); r.clear(); r.render(sz, c); var ca = document.createElement('canvas'); ca.width = ca.height = px; ca.getContext('2d', { willReadFrequently: true }).drawImage(r.domElement, 0, 0, px, px); r.setPixelRatio(pr); r.setSize(gr.x, gr.y, false); this.dreck = 2; this.r.shadowMap.needsUpdate = true; return (this.fotoM[k] = ca.toDataURL('image/png'));
};
W.bildchen = function (id, px, o) {
  o = o || {}; if (!this.bildM) this.bildM = {}; var k = id + px + (o.metall || '') + (o.dunkel ? 'd' : ''); if (this.bildM[k]) return this.bildM[k]; var K = SW.kern, g = null, v = 0; while (!g && v < 60) { g = K.motivBauen(K.zufall(5 + v), id, 12 + v % 8 * 3); v++; } var c = document.createElement('canvas'); c.width = c.height = px; var x = c.getContext('2d', { willReadFrequently: true }), s = px / 11.4; x.translate(px / 2, px / 2); x.scale(s, -s); x.lineJoin = 'round';
  (g ? g.teile : []).forEach(function (t) { x.beginPath(); t.poly.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); if (o.dunkel) { x.fillStyle = '#2a2233'; x.fill(); return; } x.shadowColor = 'rgba(20,12,6,.45)'; x.shadowBlur = px * 0.02; x.shadowOffsetY = px * 0.012; x.fillStyle = o.metall ? new T.Color(o.metall).lerp(new T.Color(t.farbe), 0.16).getStyle() : t.farbe; x.fill(); x.shadowColor = 'transparent'; x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 0.14; x.stroke(); });
  if (!o.dunkel && g) g.schr.forEach(function (q, i) { x.fillStyle = '#fff'; x.beginPath(); x.arc(q.x, q.y, 0.42, 0, TAU); x.fill(); x.fillStyle = FARBEN[i * 5 % 8].c; x.beginPath(); x.arc(q.x, q.y, 0.32, 0, TAU); x.fill(); });
  return (this.bildM[k] = c.toDataURL('image/png'));
};
/* ═════════ Symbole: alle aus demselben Lack und Metall wie das Spiel, einmal gerendert ═════════ */
function bogen(ra, ri, a0, a1, n) { var o = [], i; n = n || 22; for (i = 0; i <= n; i++) { var w = a0 + (a1 - a0) * i / n; o.push([Math.cos(w) * ra, Math.sin(w) * ra]); } for (i = n; i >= 0; i--) { w = a0 + (a1 - a0) * i / n; o.push([Math.cos(w) * ri, Math.sin(w) * ri]); } return o; }
function zacken(n, ra, ri, p0) { var o = []; for (var i = 0; i < n * 2; i++) { var w = (p0 == null ? PI / 2 : p0) + i * PI / n, r = i % 2 ? ri : ra; o.push([Math.cos(w) * r, Math.sin(w) * r]); } return o; }
function rundP(p, r) { var o = [], n = p.length; for (var i = 0; i < n; i++) { var a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), q = Math.min(r, la * 0.45, lc * 0.45), s = [b[0] + (a[0] - b[0]) / la * q, b[1] + (a[1] - b[1]) / la * q], e = [b[0] + (c[0] - b[0]) / lc * q, b[1] + (c[1] - b[1]) / lc * q]; for (var k = 0; k <= 4; k++) { var t = k / 4; o.push([(1 - t) * (1 - t) * s[0] + 2 * t * (1 - t) * b[0] + t * t * e[0], (1 - t) * (1 - t) * s[1] + 2 * t * (1 - t) * b[1] + t * t * e[1]]); } } return o; }
function zahnradP(z, ra, ri) { var o = []; for (var i = 0; i < z; i++) { var w = i / z * TAU, b = TAU / z; [[0, ri], [0.16, ri], [0.28, ra], [0.62, ra], [0.74, ri]].forEach(function (q) { o.push([Math.cos(w + q[0] * b) * q[1], Math.sin(w + q[0] * b) * q[1]]); }); } return o; }
function g3(s, f) { s.ka(1.6, 1.6, 1.6, 0.2, 0, 0, 0, 'lack', f); [[0, 0, 0.82, 0, 0], [0.82, 0, 0, 0, PI / 2], [0, 0.82, 0, -PI / 2, 0]].forEach(function (q) { var m = s.geo(schraubeGeo(2).clone(), 'lack', '#ffffff'); m.material = s.W.matS; m.position.set(q[0], q[1], q[2]); m.rotation.set(q[3], q[4], 0); m.scale.setScalar(1.15); }); s.g.rotation.set(0.5, -0.65, 0); }
var SYMBOLE = {
  mutter: function (s) { s.pl(rundP(kreis(1.12, 6), 0.16), [kreis(0.52, 32)], 0.6, 'metall', '#ffc531', 0, 0.16); s.pl(kreis(0.6, 32), [kreis(0.44, 32)], 0.5, 'metall', '#b97a12', 0.02, 0.05); },
  stern: function (s) { s.pl(rundP(zacken(5, 1.2, 0.56), 0.16), [], 0.5, 'metall', '#ffc531', 0, 0.2); },
  sternleer: function (s) { s.pl(rundP(zacken(5, 1.2, 0.56), 0.16), [], 0.4, 'lack', '#56606c', 0, 0.2); },
  zurueck: function (s) { s.pl(rundP(bogen(0.98, 0.52, -PI * 0.62, PI * 0.62).concat([]), 0.06), [], 0.42, 'lack', '#2f8cff', 0, 0.13, [0.1, 0, 0]); s.pl(rundP([[-1.2, 0.72], [-0.05, 1.28], [-0.05, 0.1]], 0.12), [], 0.46, 'lack', '#2f8cff', -0.02, 0.13); },
  loch: function (s) { s.pl(rundeck(2.1, 2.1, 0.55), [kreis(0.66, 36)], 0.46, 'metall', '#cfd8e0', 0, 0.14); s.pl(rundeck(2.0, 2.0, 0.5), [], 0.1, 'lack', '#20242b', -0.02, 0.03); var a = 0.17, b = 0.56; s.pl([[a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a], [-a, -b], [a, -b], [a, -a], [b, -a], [b, a]], [], 0.36, 'lack', '#2fc252', 0.4, 0.08, [0.72, 0.72, 0]); },
  magnet: function (s) { var l = bogen(1.05, 0.46, 0, PI); l.push([-1.05 + 0.59, -0.5]); l = [[1.05, -0.45]].concat(bogen(1.05, 0.46, 0, PI).slice(0, 23), [[-1.05, -0.45], [-0.46, -0.45]], bogen(1.05, 0.46, 0, PI).slice(23), [[0.46, -0.45]]); s.pl(l, [], 0.5, 'lack', '#ee3030', 0, 0.14, [0, 0.12, 0]); [1, -1].forEach(function (v) { s.pl(rundeck(0.6, 0.5, 0.08), [], 0.52, 'metall', '#e6ebf0', -0.01, 0.1, [v * 0.755, -0.55, 0]); }); },
  birne: function (s) { s.ku(0.86, 0, 0.3, 0.2, 'licht', '#ffd22e'); s.wa(0.5, 0.3, 0, -0.5, 0.2, 'metall', '#cfd8e0'); s.wa(0.46, 0.26, 0, -0.76, 0.2, 'metall', '#a9b3bd'); s.wa(0.3, 0.2, 0, -0.98, 0.2, 'lack', '#39404a'); s.ku(0.2, -0.3, 0.62, 0.86, 'lack', '#fffbe6'); },
  flagge: function (s) { s.wa(0.1, 2.3, -0.62, 0, 0, 'metall', '#e6ebf0'); s.ku(0.18, -0.62, 1.2, 0, 'metall', '#ffc531'); s.pl(rundP([[-0.55, 1.05], [1.05, 0.72], [0.5, 0.3], [1.05, -0.16], [-0.55, 0.0]], 0.12), [], 0.26, 'lack', '#ee3030', -0.08, 0.1); s.wa(0.6, 0.22, -0.62, -1.1, 0, 'lack', '#2fae52'); },
  hammer: function (s) { s.gr(0.6); s.ka(0.36, 2.2, 0.36, 0.14, 0, -0.35, 0, 'holz', '#b9814a'); s.ka(1.5, 0.66, 0.66, 0.14, 0, 0.72, 0, 'metall', '#aeb8c2'); s.ka(0.3, 0.74, 0.74, 0.1, 0.6, 0.72, 0, 'lack', '#ee3030'); },
  pokal: function (s) { var p = [[0, -1.15], [0.62, -1.15], [0.62, -0.95], [0.2, -0.82], [0.14, -0.4], [0.5, -0.1], [0.78, 0.4], [0.84, 1.05], [0.74, 1.05], [0.66, 0.45], [0, 0.0]].map(function (q) { return new T.Vector2(q[0], q[1]); }); s.geo(new T.LatheGeometry(p, 40), 'metall', '#ffc531'); [1, -1].forEach(function (v) { var m = s.geo(new T.TorusGeometry(0.36, 0.09, 12, 26), 'metall', '#ffc531'); m.position.set(v * 0.86, 0.5, 0); }); },
  auftrag: function (s) { s.pl(rundeck(1.8, 2.3, 0.24), [], 0.24, 'holz', '#b9814a', 0, 0.08); s.pl(rundeck(1.5, 1.85, 0.1), [], 0.06, 'lack', '#fffdf6', 0.25, 0.02, [0, -0.1, 0]); s.pl(rundeck(0.8, 0.34, 0.12), [], 0.24, 'metall', '#cfd8e0', 0.24, 0.07, [0, 1.0, 0]); [0.42, -0.1, -0.62].forEach(function (y, i) { s.pl(rundeck(0.7, 0.12, 0.05), [], 0.04, 'lack', '#9aa4ae', 0.3, 0.01, [0.26, y, 0]); s.pl(kreis(0.17, 20), [], 0.08, 'lack', i < 2 ? '#2fc252' : '#d5dbe0', 0.3, 0.03, [-0.42, y, 0]); }); },
  kalender: function (s) { s.pl(rundeck(2.0, 2.0, 0.3), [], 0.34, 'lack', '#fffdf6', 0, 0.1, [0, -0.08, 0]); s.pl(rundeck(2.02, 0.66, 0.24), [], 0.4, 'lack', '#ee3030', 0, 0.1, [0, 0.64, 0]); [0.5, -0.5].forEach(function (x) { s.wa(0.1, 0.5, x, 1.02, 0.3, 'metall', '#cfd8e0'); }); s.pl(rundP(zacken(5, 0.56, 0.26), 0.06), [], 0.14, 'metall', '#ffc531', 0.33, 0.06, [0, -0.42, 0]); },
  dreher: function (s) { s.gr(-0.75); s.wa(0.4, 1.1, 0, 0.68, 0, 'lack', '#ff8a2b'); s.wa(0.28, 0.2, 0, 0.06, 0, 'lack', '#39404a'); s.wa(0.12, 1.1, 0, -0.55, 0, 'metall', '#dfe5ea'); s.ka(0.36, 0.24, 0.1, 0.03, 0, -1.1, 0, 'metall', '#dfe5ea'); },
  zahnrad: function (s) { s.pl(zahnradP(8, 1.16, 0.84), [kreis(0.4, 30)], 0.44, 'metall', '#b9c4cf', 0, 0.12); },
  flamme: function (s) { s.pl(rundP([[0, 1.3], [0.36, 0.62], [0.62, 0.8], [0.9, -0.1], [0.66, -0.82], [0, -1.1], [-0.66, -0.82], [-0.9, -0.15], [-0.52, 0.5], [-0.3, 0.4]], 0.3), [], 0.4, 'licht', '#ff5a1e', 0, 0.16); s.pl(rundP([[0.02, 0.42], [0.44, -0.2], [0.36, -0.74], [0, -0.9], [-0.36, -0.74], [-0.44, -0.24]], 0.2), [], 0.24, 'licht', '#ffd22e', 0.34, 0.12); },
  orden: function (s) { [1, -1].forEach(function (v) { s.pl(rundP([[0.1 * v, 0.1], [0.62 * v, -0.02], [0.8 * v, -1.2], [0.46 * v, -0.95], [0.2 * v, -1.2]], 0.05), [], 0.2, 'lack', v > 0 ? '#ee3030' : '#c62323', 0, 0.06); }); s.pl(zacken(14, 0.98, 0.82), [], 0.4, 'metall', '#ffc531', 0.12, 0.1, [0, 0.32, 0]); s.pl(kreis(0.6, 34), [], 0.12, 'lack', '#fff3cf', 0.5, 0.04, [0, 0.32, 0]); s.pl(rundP(zacken(5, 0.46, 0.2), 0.05), [], 0.12, 'metall', '#e09a12', 0.6, 0.05, [0, 0.32, 0]); },
  schloss: function (s) { var m = s.geo(new T.TorusGeometry(0.5, 0.15, 14, 30, PI), 'metall', '#dfe5ea'); m.position.set(0, 0.3, 0.25); [1, -1].forEach(function (v) { s.wa(0.15, 0.5, v * 0.5, 0.1, 0.25, 'metall', '#dfe5ea'); }); s.pl(rundeck(1.7, 1.3, 0.28), [], 0.56, 'metall', '#ffc531', 0, 0.14, [0, -0.5, 0]); s.pl(kreis(0.2, 20), [], 0.08, 'lack', '#4a3208', 0.54, 0.02, [0, -0.38, 0]); s.pl(rundeck(0.16, 0.44, 0.06), [], 0.08, 'lack', '#4a3208', 0.54, 0.02, [0, -0.62, 0]); },
  herz: function (s) { var h = []; for (var i = 0; i < 48; i++) { var w = i / 48 * TAU; h.push([Math.pow(Math.sin(w), 3) * 1.15, (13 * Math.cos(w) - 5 * Math.cos(2 * w) - 2 * Math.cos(3 * w) - Math.cos(4 * w)) / 16 * 1.12 + 0.1]); } s.pl(h, [], 0.5, 'lack', '#f0304a', 0, 0.22); },
  haus: function (s) { s.pl(rundeck(1.5, 1.3, 0.14), [], 0.7, 'lack', '#fff3dc', 0, 0.08, [0, -0.5, 0]); s.pl(rundP([[-1.2, 0.05], [1.2, 0.05], [0, 1.15]], 0.14), [], 0.86, 'lack', '#ee3030', -0.06, 0.1); s.pl(rundeck(0.46, 0.7, 0.1), [], 0.1, 'holz', '#8a5a32', 0.66, 0.03, [0, -0.76, 0]); },
  ton: function (s) { s.pl(rundP([[-1.05, 0.36], [-0.55, 0.36], [0.1, 0.95], [0.1, -0.95], [-0.55, -0.36], [-1.05, -0.36]], 0.12), [], 0.46, 'lack', '#2f8cff', 0, 0.12); s.pl(bogen(0.62, 0.42, -0.85, 0.85, 12), [], 0.3, 'lack', '#2f8cff', 0.06, 0.06); s.pl(bogen(1.12, 0.9, -0.85, 0.85, 14), [], 0.3, 'lack', '#2f8cff', 0.06, 0.06); },
  note: function (s) { s.ku(0.4, -0.5, -0.72, 0.2, 'lack', '#9136e0', [1.15, 0.85, 0.7]); s.ku(0.4, 0.62, -0.5, 0.2, 'lack', '#9136e0', [1.15, 0.85, 0.7]); s.ka(0.16, 1.6, 0.2, 0.06, -0.12, 0.12, 0.2, 'lack', '#9136e0'); s.ka(0.16, 1.6, 0.2, 0.06, 1.0, 0.34, 0.2, 'lack', '#9136e0'); s.pl(rundP([[-0.2, 0.72], [1.08, 0.98], [1.08, 1.4], [-0.2, 1.14]], 0.08), [], 0.26, 'lack', '#9136e0', 0.06, 0.06); },
  handy: function (s) { s.pl(rundeck(1.24, 2.2, 0.26), [], 0.3, 'lack', '#39404a', 0, 0.1); s.pl(rundeck(1.02, 1.8, 0.14), [], 0.06, 'glas', '#62c7ff', 0.29, 0.02); [1, -1].forEach(function (v) { s.pl(bogen(1.06, 0.92, -0.6, 0.6, 8).map(function (p) { return [p[0] * v, p[1]]; }), [], 0.14, 'lack', '#ff8a2b', 0.05, 0.04); }); },
  kiste: function (s) { var m = new T.Mesh(kisteGeo(3), s.W.matK); m.scale.setScalar(0.66); s.g.add(m); },
  seil: function (s) { var k = new T.TorusGeometry(0.62, 0.2, 14, 40), m = s.geo(k, 'lack', '#f0d9a2'); m.rotation.set(0.3, 0.5, 0); m = s.geo(new T.TorusGeometry(0.62, 0.2, 14, 40), 'lack', '#e2c17c'); m.rotation.set(0.3, -0.7, 0.3); },
  bild: function (s) { s.pl(rundeck(2.3, 2.0, 0.16), [rundeck(1.7, 1.4, 0.08)], 0.36, 'holz', '#b9814a', 0, 0.1); s.pl(rundeck(1.8, 1.5, 0.08), [], 0.1, 'lack', '#8fd0f0', 0.05, 0.02); s.pl(kreis(0.24, 20), [], 0.1, 'lack', '#ffd23f', 0.16, 0.03, [0.45, 0.32, 0]); s.pl(rundP([[-0.85, -0.68], [0.85, -0.68], [0.3, 0.05], [0.0, -0.25], [-0.35, 0.22]], 0.06), [], 0.12, 'lack', '#2fae52', 0.16, 0.03); },
  wuerfel: function (s) { s.gr(0.2); s.ka(1.5, 1.5, 1.5, 0.26, 0, 0, 0, 'lack', '#9136e0'); [[0, 0, 0.78], [0.42, 0.42, 0.78], [-0.42, -0.42, 0.78], [0.42, -0.42, 0.78], [-0.42, 0.42, 0.78]].forEach(function (p) { s.ku(0.17, p[0], p[1], p[2], 'lack', '#ffffff', [1, 1, 0.4]); }); },
  wuerfel3: function (s) { g3(s, '#2f8cff'); },
  tonne: function (s) { s.wa(0.8, 1.5, 0, -0.25, 0, 'lack', '#ee3030'); s.wa(0.92, 0.24, 0, 0.62, 0, 'lack', '#c62323'); s.ka(0.5, 0.2, 0.3, 0.06, 0, 0.82, 0, 'lack', '#c62323'); }
};
/* Schrauben-Besonderheiten als Bild: dieselbe Schraube wie im Spiel auf einem Stück Platte */
var SCHAU = { gold: { gold: 1, c: 2 }, frage: { frage: 1, c: 1 }, eis: { eis: 3, c: 1 }, schloss: { schluessel: 0, c: 2 }, klappe: { klappe: 0, c: 3 }, heiss: { heiss: 1, c: 0 }, zahl: { nr: 1, c: 4 }, turm: { c: 6 }, pendel: { c: 5 }, paar: { c: 0 }, rost: { rost: 2, c: 1 }, wechsel: { wechsel: 0, wechselC: 3, c: 0 }, magnet: { magnet: 1, c: 2 } };
W.symbol = function (name, px) {
  if (!this.symM) this.symM = {}; px = px || 112; var k = name + px; if (this.symM[k]) return this.symM[k];
  if (name.indexOf('foto:') === 0) return (this.symM[k] = this.foto(name.slice(5), px));
  var sz = new T.Scene(), g = new T.Group(), self = this, eig = [], d; sz.add(g); sz.environment = this.env; sz.environmentIntensity = 1.0; g.rotation.set(-0.24, 0.34, 0);
  function dazu(geo, art, f) { var m = new T.Mesh(geo, stoff(art, f)); eig.push(geo); g.add(m); return m; }
  var s = { W: this, g: g, gr: function (w) { g.rotation.z = w; }, geo: dazu,
    pl: function (p, l, d, art, f, z, b, v) { var m = dazu(plattenGeo(p, l, d, b || 0.1, 0.3, 4, b ? Math.min(b, 0.1) : 0.06), art, f); m.position.set(v ? v[0] : 0, v ? v[1] : 0, (z || 0) - 0.2); return m; },
    ka: function (w, h, d, r, x, y, z, art, f) { var m = dazu(kasten(w, h, d, r), art, f); m.position.set(x, y, z); return m; }, wa: function (r, h, x, y, z, art, f) { var m = dazu(walze(r, h), art, f); m.position.set(x, y, z); return m; }, ku: function (r, x, y, z, art, f, sk) { var m = dazu(new T.SphereGeometry(r, 30, 20), art, f); m.position.set(x, y, z); if (sk) m.scale.set(sk[0], sk[1], sk[2]); return m; } };
  if (SYMBOLE[name]) SYMBOLE[name](s);
  else if ((d = SCHAU[name.slice(2)]) && name.indexOf('n_') === 0) {
    var mT2 = this.teile, mR = this.R, art = name.slice(2); s.pl(rundeck(2.3, 2.3, 0.5), [], 0.26, 'holz', '#e0b27a', -0.1, 0.09); this.R = 0.4; this.teile = [{ g: new T.Group(), p0: new T.Vector3() }]; var fs = Object.assign({ t: 0, p: [0, 0, 0], n: [0, 0, 1] }, d), o = this.baueSchraube({ art: '3d', teile: [{}] }, fs, 0); o.m.rotation.z = 0.3; if (o.ex.klappe) o.ex.klappe.rotation.x = -1.2; this.teile[0].g.scale.setScalar(1.75); if (art === 'turm') { o.m.scale.set(1.2, 1.2, 1); var o2 = this.baueSchraube({ art: '3d', teile: [{}] }, { t: 0, p: [0, 0, 0.2], n: [0, 0, 1], c: 0 }, 1); o2.m.rotation.z = 0.2; }
    if (art === 'pendel') { var z2 = new T.Mesh(GEO.karte || (GEO.karte = new T.PlaneGeometry(1, 1)), bild('⤵', '#ffffff', 100)); z2.position.set(0.28, -0.3, 0.04); z2.scale.setScalar(0.5); this.teile[0].g.add(z2); o.g.position.set(-0.3, 0.3, 0); }
    if (art === 'schloss') { o.g.position.set(-0.28, 0.28, 0); var o3 = this.baueSchraube({ art: '3d', teile: [{ schloss: 1 }] }, { t: 0, p: [0.28, -0.28, 0.02], n: [0, 0, 1], c: 1 }, 1); }
    if (art === 'paar') { this.teile[0].g.scale.setScalar(1.45); o.g.position.set(-0.42, 0.2, 0); this.baueSchraube({ art: '3d', teile: [{}] }, { t: 0, p: [0.42, -0.2, 0], n: [0, 0, 1], c: 2 }, 1); for (var gk = -2; gk <= 2; gk++) { var gl = new T.Mesh(GEO.glied || (GEO.glied = new T.TorusGeometry(0.085, 0.026, 8, 14).scale(1.35, 0.85, 1)), stoff('metall', '#d7dde3')); gl.position.set(gk * 0.15, -gk * 0.072, 0.25); gl.rotation.set(gk % 2 ? PI / 2 : 0, 0, -0.45); this.teile[0].g.add(gl); } }
    g.add(this.teile[0].g); this.teile[0].g.position.z = 0.02; this.teile = mT2; this.R = mR;
  }
  var l = new T.DirectionalLight(0xfff6e8, 2.3); l.position.set(-4, 7, 8); sz.add(l); sz.add(new T.HemisphereLight(0xffffff, 0x8a7a70, 0.7)); var c = new T.OrthographicCamera(-1.42, 1.42, 1.42, -1.42, -20, 40); c.position.set(0, 0, 10);
  var r = this.r, pr = r.getPixelRatio(), gr = new T.Vector2(); r.getSize(gr); r.setPixelRatio(1); r.setSize(px, px, false); r.clear(); r.render(sz, c); var ca = document.createElement('canvas'); ca.width = ca.height = px; ca.getContext('2d', { willReadFrequently: true }).drawImage(r.domElement, 0, 0, px, px); r.setPixelRatio(pr); r.setSize(gr.x, gr.y, false); eig.forEach(function (x) { x.dispose(); }); this.dreck = 2; this.r.shadowMap.needsUpdate = true; return (this.symM[k] = ca.toDataURL('image/png'));
};
W.zu = function () { this.tot = true; cancelAnimationFrame(this.raf); this.weg(); try { this.r.dispose(); this.r.forceContextLoss(); } catch (e) {} Object.keys(GEO).forEach(function (k) { GEO[k].dispose && GEO[k].dispose(); delete GEO[k]; }); Object.keys(MAT).forEach(function (k) { MAT[k].dispose(); delete MAT[k]; }); Object.keys(KARTEN).forEach(function (k) { KARTEN[k].map.dispose(); KARTEN[k].dispose(); delete KARTEN[k]; }); Object.keys(TEX).forEach(function (k) { TEX[k].dispose(); delete TEX[k]; }); this.r.domElement.remove(); this.bg.remove(); this.pult.remove(); };
SW.Welt = Welt; SW.FARBEN = FARBEN; SW.THEMEN = THEMEN; SW.antrieb = antrieb;
})();
/* 🔩 Drehwurm – Teil 4: Klänge und Vibration (19.12.2026) – alles selbst erzeugt, keine Dateien, keine Stimme.
   Ratschen beim Rausdrehen, Klack beim Landen (bei Serien immer eine Stufe höher), Akkord bei voller Kiste, Scheppern fallender Teile. */
(function () {
'use strict';
var SW = window.Schraubwerk = window.Schraubwerk || {};
var LEITER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31];
function hz(h) { return 392 * Math.pow(2, h / 12); }
function Ton() { this.an = true; this.musik = false; this.vib = true; this.A = null; this.zeit = {}; this.mT = 0; }
var P = Ton.prototype;
P.ac = function () {
  if (!this.A) {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    var A = this.A = new AC(), n, i, k, d;
    this.komp = A.createDynamicsCompressor(); this.komp.threshold.value = -14; this.komp.ratio.value = 5;
    this.haupt = A.createGain(); this.haupt.gain.value = 1.45;
    n = Math.floor(A.sampleRate * 0.9); var ib = A.createBuffer(2, n, A.sampleRate);
    for (k = 0; k < 2; k++) { d = ib.getChannelData(k); for (i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.6); }
    this.hall = A.createConvolver(); this.hall.buffer = ib; this.hallG = A.createGain(); this.hallG.gain.value = 0.16;
    this.haupt.connect(this.komp); this.haupt.connect(this.hall); this.hall.connect(this.hallG); this.hallG.connect(this.komp);
    /* weiche Grenze: auch wenn ganz viel auf einmal klingt, kratzt nichts */
    var ws = A.createWaveShaper(), kv = new Float32Array(1025); for (i = 0; i < 1025; i++) { var x0 = (i / 512 - 1), ax = Math.abs(x0); kv[i] = (x0 < 0 ? -1 : 1) * (ax < 0.5 ? ax : 0.5 + 0.38 * Math.tanh((ax - 0.5) / 0.38)); } ws.curve = kv; this.komp.connect(ws); ws.connect(A.destination);
    n = A.sampleRate; this.rausch = A.createBuffer(1, n, n); d = this.rausch.getChannelData(0); for (i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  if (this.A.state === 'suspended') try { this.A.resume(); } catch (e) {}
  return this.A;
};
P.darf = function (k, ab) { var t = this.A.currentTime; if (this.zeit[k] && t - this.zeit[k] < ab) return false; this.zeit[k] = t; return true; };
P.osz = function (typ, f0, f1, t0, dauer, laut, ziel) {
  var A = this.A, o = A.createOscillator(), g = A.createGain(); o.type = typ; o.frequency.setValueAtTime(f0, t0); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dauer);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut, t0 + Math.min(0.006, dauer * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
  o.connect(g); g.connect(ziel || this.haupt); o.start(t0); o.stop(t0 + dauer + 0.02);
};
P.krach = function (t0, dauer, laut, typ, f0, f1, q) {
  var A = this.A, s = A.createBufferSource(), fl = A.createBiquadFilter(), g = A.createGain(); s.buffer = this.rausch; s.loop = true;
  fl.type = typ || 'bandpass'; fl.frequency.setValueAtTime(f0, t0); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t0 + dauer); fl.Q.value = q || 1;
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut, t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
  s.connect(fl); fl.connect(g); g.connect(this.haupt); s.start(t0, Math.random() * 0.5); s.stop(t0 + dauer + 0.02);
};
P.glocke = function (f, t0, laut, lang) { lang = lang || 1; this.osz('sine', f, f, t0, lang, laut); this.osz('sine', f * 2.76, f * 2.76, t0, lang * 0.4, laut * 0.28); this.osz('triangle', f * 2, f * 2, t0, lang * 0.3, laut * 0.14); };
P.spiel = function (art, x) {
  if (!this.an) return; var A = this.ac(); if (!A) return; var t = A.currentTime, i, f;
  try {
    switch (art) {
      case 'dreh': /* Ratsche: schnelle kleine Klicks, werden höher */
        for (i = 0; i < 8; i++) this.krach(t + i * 0.03, 0.02, 0.3 - i * 0.014, 'bandpass', 1650 + i * 150, 0, 3.5);
        this.osz('sawtooth', 110, 260, t, 0.24, 0.03); break;
      case 'klack': /* Schraube landet in der Kiste – Serie klettert die Leiter hoch */
        this.krach(t, 0.035, 0.2, 'bandpass', 2900, 1500, 3); this.osz('triangle', 1500, 800, t, 0.05, 0.07);
        this.glocke(hz(LEITER[Math.min(LEITER.length - 1, x || 0)]), t, 0.075, 0.5); break;
      case 'ablage': this.krach(t, 0.05, 0.26, 'bandpass', 1500, 800, 2.4); this.osz('triangle', 420, 300, t, 0.1, 0.13); break;
      case 'knapp': this.osz('triangle', 330, 330, t, 0.12, 0.09); this.osz('triangle', 294, 294, t + 0.14, 0.2, 0.09); break;
      case 'kiste':
        this.krach(t, 0.07, 0.24, 'lowpass', 900, 300, 1); this.osz('sine', 170, 90, t, 0.16, 0.2);
        [0, 4, 7, 12].forEach(function (h, k) { this.glocke(hz(h + (x || 0) % 5), t + 0.05 + k * 0.045, 0.08, 1.1); }, this); this.krach(t + 0.1, 0.4, 0.03, 'highpass', 7000); break;
      case 'fall': f = x || 1; /* Teil fällt: je größer, desto tiefer */
        this.krach(t, 0.4, 0.05, 'bandpass', 900, 260, 1.2); this.krach(t + 0.34, 0.09, 0.16 * f, 'lowpass', 1300 / f, 300, 1); this.osz('sine', 210 / f, 80, t + 0.34, 0.16, 0.18); this.osz('triangle', 620 / f, 560 / f, t + 0.35, 0.22, 0.035); break;
      case 'nein': this.krach(t, 0.05, 0.2, 'bandpass', 900, 500, 2.5); this.osz('triangle', 230, 170, t, 0.14, 0.15); break;
      case 'eis': this.krach(t, 0.12, 0.14, 'bandpass', 3900, 0, 1.5); this.osz('sine', 2400, 3100, t, 0.07, 0.02); break;
      case 'eisweg': for (i = 0; i < 7; i++) this.osz('sine', 1900 + Math.random() * 2400, 0, t + i * 0.03, 0.22, 0.035); this.krach(t, 0.25, 0.07, 'highpass', 3800); break;
      case 'schloss': this.krach(t, 0.05, 0.2, 'bandpass', 2200, 1200, 3); this.glocke(hz(12), t + 0.08, 0.09, 0.8); this.glocke(hz(19), t + 0.18, 0.08, 1); break;
      case 'klappe': if (!this.darf('klappe', 0.08)) return; this.krach(t, 0.03, 0.18, 'bandpass', 1900, 1300, 2.2); break;
      case 'frage': this.osz('sine', 500, 1100, t, 0.16, 0.06); this.glocke(hz(14), t + 0.12, 0.05, 0.5); break;
      case 'gold': [12, 16, 19, 24].forEach(function (h, k) { this.glocke(hz(h), t + k * 0.06, 0.07, 0.8); }, this); break;
      case 'pendel': this.krach(t, 0.3, 0.06, 'bandpass', 700, 1600, 2); this.osz('triangle', 520, 300, t, 0.3, 0.05); this.osz('triangle', 300, 420, t + 0.28, 0.25, 0.035); break;
      case 'rost': for (i = 0; i < 5; i++) this.krach(t + i * 0.035, 0.05, 0.14 - i * 0.02, 'bandpass', 1300 - i * 130, 600, 1.6); this.osz('triangle', 300, 190, t, 0.12, 0.08); break;
      case 'magnet': this.osz('sine', 330, 760, t, 0.16, 0.09); this.osz('triangle', 165, 380, t, 0.16, 0.06); this.krach(t + 0.15, 0.03, 0.16, 'bandpass', 2300, 1300, 3); break;
      case 'wechsel': if (!this.darf('wechsel', 0.08)) return; this.osz('sine', 640, 880, t, 0.07, 0.04); this.osz('sine', 880, 660, t + 0.08, 0.08, 0.035); break;
      case 'droht': this.osz('triangle', 196, 196, t, 0.16, 0.09); this.osz('triangle', 185, 185, t + 0.2, 0.26, 0.1); break;
      case 'daneben': this.krach(t, 0.2, 0.06, 'bandpass', 1800, 4200, 1.5); this.glocke(hz(12), t + 0.08, 0.07, 0.6); this.glocke(hz(16), t + 0.16, 0.07, 0.7); break;
      case 'angriff': this.osz('triangle', 150, 60, t, 0.4, 0.16); this.krach(t, 0.3, 0.12, 'lowpass', 900, 200, 1);      /* Grundschlag, dann je nach Trick */
        if (x === 'frost') for (i = 0; i < 5; i++) this.osz('sine', 2300 - i * 240, 0, t + 0.1 + i * 0.04, 0.2, 0.025);
        else if (x === 'zu' || x === 'schild') { this.krach(t + 0.05, 0.06, 0.22, 'bandpass', 1500, 700, 2); this.osz('triangle', 520, 260, t + 0.05, 0.14, 0.09); this.krach(t + 0.16, 0.05, 0.14, 'bandpass', 2400, 1300, 3); }
        else if (x === 'netz') { this.krach(t + 0.05, 0.26, 0.09, 'bandpass', 3200, 900, 2); this.osz('sine', 900, 300, t + 0.05, 0.24, 0.05); }
        else if (x === 'glut') { this.krach(t + 0.04, 0.5, 0.12, 'bandpass', 500, 1500, 0.8); this.krach(t + 0.2, 0.4, 0.04, 'highpass', 4000); }
        else if (x === 'tinte') { this.osz('sine', 420, 120, t + 0.04, 0.2, 0.14); this.osz('sine', 300, 90, t + 0.16, 0.2, 0.1); this.krach(t + 0.05, 0.22, 0.1, 'lowpass', 1200, 300, 2); }
        else if (x === 'tausch') [0, 5, 2, 7].forEach(function (h, k) { this.osz('triangle', hz(h), hz(h + 3), t + 0.05 + k * 0.07, 0.1, 0.07); }, this); break;
      case 'bossweg': this.osz('sawtooth', 70, 190, t, 0.75, 0.05); this.osz('triangle', 90, 240, t, 0.75, 0.12); for (i = 0; i < 12; i++) this.krach(t + i * 0.06, 0.035, 0.05 + i * 0.009, 'bandpass', 1500 + i * 120, 0, 4); break;
      case 'bumm': this.osz('sine', 130, 34, t, 0.9, 0.42); this.osz('triangle', 80, 40, t, 0.5, 0.2); this.krach(t, 0.7, 0.34, 'lowpass', 1500, 90, 0.8); break;
      case 'bumm2': for (i = 0; i < 9; i++) { f = 380 + Math.random() * 700; this.krach(t + 0.28 + i * 0.1 + Math.random() * 0.05, 0.07, 0.26, 'bandpass', 1400 + Math.random() * 1200, 600, 1.6); this.osz('triangle', f, f * 0.94, t + 0.28 + i * 0.1, 0.16, 0.03); } break;
      case 'akku': this.osz('sawtooth', 90, 420, t, 0.5, 0.05); this.osz('square', 180, 840, t, 0.5, 0.012); this.krach(t, 0.5, 0.12, 'bandpass', 900, 3200, 1.6); break;
      case 'leeren': this.krach(t, 0.35, 0.22, 'bandpass', 500, 3000, 1.2); this.osz('triangle', 300, 620, t, 0.3, 0.05); break;
      case 'loch': this.krach(t, 0.22, 0.12, 'bandpass', 700, 1700, 2); this.glocke(hz(7), t + 0.2, 0.08, 0.6); break;
      case 'zurueck': this.krach(t, 0.16, 0.1, 'bandpass', 3000, 1200, 1.8); this.osz('sine', 620, 430, t, 0.13, 0.08); break;
      case 'tipp': this.glocke(hz(12), t, 0.06, 0.6); this.glocke(hz(17), t + 0.1, 0.05, 0.7); break;
      case 'muenze': if (!this.darf('muenze', 0.04)) return; this.glocke(hz(21 + (x || 0) % 5), t, 0.04, 0.35); break;
      case 'kauf': this.krach(t, 0.04, 0.12, 'bandpass', 2400, 1300, 3); this.glocke(hz(9), t, 0.06, 0.5); this.glocke(hz(16), t + 0.07, 0.06, 0.6); break;
      case 'knopf': this.osz('sine', 560, 840, t, 0.06, 0.07); break;
      case 'stern': this.glocke(hz([12, 16, 19][x || 0]), t, 0.11, 1.1); this.krach(t, 0.25, 0.03, 'highpass', 7000); break;
      case 'neu': [0, 7, 12, 16].forEach(function (h, k) { this.glocke(hz(h + 5), t + k * 0.09, 0.06, 0.9); }, this); break;
      case 'verloren': [7, 5, 2, 0].forEach(function (h, k) { this.osz('triangle', hz(h - 5), hz(h - 6), t + k * 0.17, 0.28, 0.08); }, this); break;
      case 'sieg':
        [[0, 0], [4, 0.12], [7, 0.24], [12, 0.36], [7, 0.5], [12, 0.62], [16, 0.76]].forEach(function (n, k) { this.glocke(hz(n[0]), t + n[1], k === 6 ? 0.14 : 0.1, k === 6 ? 2 : 0.8); this.osz('triangle', hz(n[0] - 12), 0, t + n[1], 0.28, 0.06); }, this);
        for (i = 0; i < 10; i++) this.osz('sine', hz(LEITER[(i * 3) % LEITER.length] + 12), 0, t + 0.95 + i * 0.06, 0.35, 0.025); break;
      case 'gross': this.krach(t, 0.5, 0.2, 'lowpass', 500, 90, 1); this.osz('sine', 120, 45, t, 0.5, 0.25); [0, 4, 7, 11, 14, 19].forEach(function (h, k) { this.glocke(hz(h), t + 0.12 + k * 0.07, 0.09, 1.6); }, this); break;
    }
  } catch (e) {}
};
/* Vibration: Android direkt, iPhone (ab iOS 18) über einen unsichtbaren Schalter */
var iosS = null, IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function iosTick() { try { if (!iosS) { var l = document.createElement('label'); l.setAttribute('aria-hidden', 'true'); l.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none'; var c = document.createElement('input'); c.type = 'checkbox'; c.setAttribute('switch', ''); c.tabIndex = -1; l.appendChild(c); document.body.appendChild(l); iosS = l; } iosS.click(); } catch (e) {} }
P.ruck = function (art) {
  if (!this.vib || !this.beruehrt) return;
  var ms = { dreh: [7, 22, 7, 22, 7], klack: 14, kiste: [24, 40, 34], fall: 18, angriff: [18, 30, 34], bumm: [80, 40, 120, 40, 60], nein: [14, 40, 14], sieg: [30, 60, 30, 60, 60], verloren: [60, 60, 60], knopf: 7 }[art] || 9;
  if (navigator.vibrate && !IOS) { try { navigator.vibrate(ms); } catch (e) {} return; }
  if (IOS) { var n = Array.isArray(ms) ? Math.ceil(ms.length / 2) : 1; for (var i = 0; i < n; i++) setTimeout(iosTick, i * 80); }
};
/* leise Werkstatt-Musik: gezupfter Bass, weiche Akkorde, kleine Melodie – würfelt sich immer neu zusammen */
var AKK = [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 5]];
P.musikAn = function (an) {
  this.musik = !!an; clearInterval(this.mT); this.mT = 0; if (!this.musik || !this.an) return; var A = this.ac(); if (!A) return;
  var s = this, b = 60 / 84 / 2, pos = 0, n = A.currentTime + 0.3; if (!this.musikG) { this.musikG = A.createGain(); this.musikG.gain.value = 0.34; this.musikG.connect(this.haupt); }
  this.mT = setInterval(function () {
    if (!s.musik || !s.an || !s.A || document.hidden || s.A.state !== 'running') return; var j = s.A.currentTime; if (n < j) n = j + 0.05;
    while (n < j + 0.5) {
      var a = AKK[Math.floor(pos / 8) % 4], p = pos % 8;
      if (p === 0 || p === 3 || p === 6) s.osz('triangle', hz(a[p === 3 ? 2 : 0] - 24), 0, n, 0.5, 0.1, s.musikG);
      if (p === 2 || p === 5) a.forEach(function (h) { s.osz('sine', hz(h - 12), 0, n, 0.7, 0.022, s.musikG); });
      if (p % 2 === 0 && Math.random() < 0.5) s.osz('sine', hz(a[Math.floor(Math.random() * 4)] + (Math.random() < 0.4 ? 12 : 0)), 0, n, 0.9, 0.035, s.musikG);
      n += b * (pos % 2 ? 0.9 : 1.1); pos++;
    }
  }, 180);
};
P.schlafen = function () { if (this.A && this.A.state === 'running') try { this.A.suspend(); } catch (e) {} };
P.wach = function () { if (this.A && this.A.state === 'suspended') try { this.A.resume(); } catch (e) {} };
P.zu = function () { clearInterval(this.mT); if (this.A) try { this.A.close(); } catch (e) {} this.A = null; };
SW.Ton = Ton;
})();
/* 🔩 Drehwurm – Teil 5: Werkstatt-Rechnung (19.12.2026)
   Maschinen ohne Ende, Meisterbriefe nach der Überholung, Sammlung, Aufträge, Sternen-Truhe. Nur Zahlen, kein Bild. */
(function () {
'use strict';
var SW = window.Schraubwerk = window.Schraubwerk || {};
/* Zahlen kurz: 999 · 1,23K · 45,6M · 789B · T · aa · ab … */
var NACH = ['', 'K', 'M', 'B', 'T'];
function nach(k) { if (k < 5) return NACH[k]; k -= 5; return String.fromCharCode(97 + Math.floor(k / 26) % 26) + String.fromCharCode(97 + k % 26); }
function zahl(n) {
  if (!isFinite(n)) return '∞'; if (n < 0) return '-' + zahl(-n);
  if (n < 1000) { if (n < 10 && n % 1 > 0.05 && n % 1 < 0.95) return n.toFixed(1).replace('.', ','); return String(Math.floor(n + 1e-9)); }
  var k = Math.floor(Math.log(n) / Math.LN10 / 3 + 1e-9), v = n / Math.pow(1000, k); if (v >= 999.5) { v /= 1000; k++; }
  return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : v.toFixed(0)).replace('.', ',') + nach(k);
}
var MASCHINEN = [
  { id: 'w_dreher', name: 'Schrauber', k: 15, e: 0.4 },
  { id: 'w_akku', name: 'Akkuschrauber', k: 285, e: 2.4 },
  { id: 'w_amboss', name: 'Amboss', k: 7.7e3, e: 14.5 },
  { id: 'w_bank', name: 'Drehbank', k: 270e3, e: 90 },
  { id: 'w_presse', name: 'Stanzpresse', k: 11.6e6, e: 600 },
  { id: 'w_band', name: 'Förderband', k: 590e6, e: 4.1e3 },
  { id: 'w_ofen', name: 'Schmelzofen', k: 35e9, e: 29e3 },
  { id: 'w_arm', name: 'Roboterarm', k: 2.3e12, e: 215e3 },
  { id: 'w_kran', name: 'Magnetkran', k: 175e12, e: 1.6e6 },
  { id: 'w_fabrik', name: 'Schrauben-Fabrik', k: 14.5e15, e: 12.8e6 },
  { id: 'w_dock', name: 'Orbital-Werft', k: 1.3e18, e: 103e6 },
  { id: 'w_planet', name: 'Planet Mutter', k: 130e18, e: 860e6 }
];
var WUCHS = 1.14, P = { hand: 0.6, kiste: 2, sieg: 40, brief: 0.02, prod: 1.25, bExp: 0.16, bDiv: 3e5, bMal: 4, welt: 1.08 };   /* die Stellschrauben, nachgerechnet mit __oek in test.html */
function mal(v) { return '×' + (v < 100 ? v.toFixed(v < 10 ? 2 : 1).replace(/\.?0+$/, '').replace('.', ',') : zahl(v)); }
/* Meister-Werkbank: kostet Meisterbriefe, geht endlos weiter (außer wo max steht) */
var MEISTER = [
  { id: 'prod', sym: 'zahnrad', name: 'Geölte Maschinen', text: 'Alle Maschinen schaffen mehr', k: 1, w: 1.55, zeig: function (l) { return mal(Math.pow(P.prod, l)); } },
  { id: 'hand', sym: 'dreher', name: 'Goldene Hände', text: 'Mehr Muttern fürs Schrauben', k: 1, w: 1.6, zeig: function (l) { return mal(1 + l * 0.5); } },
  { id: 'preis', sym: 'mutter', name: 'Großeinkauf', text: 'Maschinen werden billiger', k: 2, w: 1.7, zeig: function (l) { return '−' + Math.round((1 - Math.pow(0.95, l)) * 100) + ' %'; } },
  { id: 'lager', sym: 'kiste', name: 'Großes Lager', text: 'Deine Werkstatt arbeitet länger ohne dich', k: 1, w: 1.6, max: 10, zeig: function (l) { return (4 + l * 2) + ' Std.'; } },
  { id: 'gurt', sym: 'magnet', name: 'Werkzeug-Gürtel', text: 'Mehr Helfer aus jeder Truhe', k: 3, w: 2.2, max: 6, zeig: function (l) { return '+' + l; } },
  { id: 'start', sym: 'flagge', name: 'Schneller Start', text: 'Nach der Überholung sind Maschinen schon ausgebaut', k: 2, w: 1.8, max: 20, zeig: function (l) { return l ? 'Stufe ' + l * 10 : '–'; } }
];
var EDITION = [{ ab: 1, name: 'Original', plus: 0.03 }, { ab: 2, name: 'Silber', plus: 0.06, metall: '#dfe6ee' }, { ab: 4, name: 'Gold', plus: 0.11, metall: '#ffc531' }];
function perk(S, id) { return (S.meister.p && S.meister.p[id]) || 0; }
function sterne(S) { var s = 0; for (var k in S.sterne) s += S.sterne[k]; return s; }
function edition(n) { return n >= EDITION[2].ab ? 3 : n >= EDITION[1].ab ? 2 : n >= 1 ? 1 : 0; }
function albumPlus(S) { var p = 0; for (var k in S.album) { var e = edition(S.album[k]); for (var i = 0; i < e; i++) p += EDITION[i].plus; } return p; }
/* jede geschaffte Welt (20 Level) macht die Werkstatt für immer 8 % schneller – so bleibt auch nach Hunderten Stunden immer etwas zu bauen */
function welten(S) { return Math.floor(Math.max(0, (S.level || 1) - 1) / 20); }
function boni(S) { var st = sterne(S); return { welten: Math.pow(P.welt, welten(S)) - 1, sterne: st * 0.02, album: albumPlus(S), briefe: (S.meister.ges || 0) * P.brief, prod: Math.pow(P.prod, perk(S, 'prod')) }; }
function faktor(S) { var b = boni(S); return (1 + b.sterne) * (1 + b.album) * (1 + b.briefe) * (1 + b.welten) * b.prod; }
function meilen(l) { var n = 0; if (l >= 10) n++; if (l >= 25) n++; if (l >= 50) n += Math.floor(l / 25) - 1; return n + Math.floor(l / 100); }
function naechste(l) { return l < 10 ? 10 : l < 25 ? 25 : (Math.floor(l / 25) + 1) * 25; }
function vorige(l) { return l < 10 ? 0 : l < 25 ? 10 : Math.floor(l / 25) * 25; }
function einkRoh(i, l) { return MASCHINEN[i].e * l * Math.pow(2, meilen(l)); }
function eink(S) { var s = 0; for (var i = 0; i < MASCHINEN.length; i++) s += einkRoh(i, S.masch[i] || 0); return s * faktor(S); }
function rabatt(S) { return Math.pow(0.95, perk(S, 'preis')); }
function preis(S, i, anz) { var l = S.masch[i] || 0, p = MASCHINEN[i].k * Math.pow(WUCHS, l) * rabatt(S); return Math.ceil(p * (Math.pow(WUCHS, anz) - 1) / (WUCHS - 1)); }
function maxAnz(S, i) { var l = S.masch[i] || 0, p = MASCHINEN[i].k * Math.pow(WUCHS, l) * rabatt(S), n = Math.floor(Math.log(S.muttern * (WUCHS - 1) / p + 1) / Math.log(WUCHS) + 1e-9); while (n > 0 && preis(S, i, n) > S.muttern) n--; return Math.max(0, n); }
function offen(S, i) { return i === 0 || (S.masch[i] || 0) > 0 || (S.masch[i - 1] || 0) >= 5 || S.seit >= MASCHINEN[i].k * 0.5; }
function anzahl(S, i, modus) { return modus === 'max' ? Math.max(1, maxAnz(S, i)) : modus === 'meile' ? naechste(S.masch[i] || 0) - (S.masch[i] || 0) : modus; }
function kaufe(S, i, anz) { var p = preis(S, i, anz); if (p > S.muttern) return 0; S.muttern -= p; S.masch[i] = (S.masch[i] || 0) + anz; S.stat.ausbau += anz; return anz; }
/* 💡 Bester Kauf: was sich am schnellsten bezahlt macht – bis zur nächsten Verdopplung mitgerechnet */
function bester(S) {
  var b = null, f = faktor(S), e0 = Math.max(0.1, eink(S));
  for (var i = 0; i < MASCHINEN.length; i++) {
    if (!offen(S, i)) continue; var l = S.masch[i] || 0, z = naechste(l) - l;
    [[1, 0], [z, 1]].forEach(function (q) { var p = preis(S, i, q[0]), plus = (einkRoh(i, l + q[0]) - einkRoh(i, l)) * f, warte = Math.max(0, p - S.muttern) / e0, w = plus / (p + warte * e0 * 0.6); if (!b || w > b.w) b = { w: w, i: i, n: q[0], meile: q[1], preis: p, plus: plus }; });
  }
  if (b && b.preis > S.muttern && b.n > 1) { var m = maxAnz(S, b.i); if (m > 0) { b.n = Math.min(b.n, m); b.preis = preis(S, b.i, b.n); } else { b.n = 1; b.preis = preis(S, b.i, 1); } }
  return b;
}
/* Lohn fürs Schrauben: immer ein Stück vom laufenden Verdienst, damit Schrauben nie unwichtig wird */
function handwert(S) { return (1 + P.hand * eink(S)) * (1 + perk(S, 'hand') * 0.5); }
function kistenwert(S) { return (4 + P.kiste * eink(S)) * (1 + perk(S, 'hand') * 0.5); }
function siegwert(S, info, serie, neu) { var b = (20 + Math.min(400, info.n * 2) + P.sieg * eink(S)) * (info.boss ? 4 : info.art === '3d' ? 1.4 : 1) * (1 + perk(S, 'hand') * 0.5); return b * (1 + 0.1 * Math.min(10, serie)) * (neu ? 1 : 0.4); }
function zeitwert(S, sek, min) { return Math.max(min || 0, sek * eink(S)); }
function helferPreis(S) { return Math.ceil(zeitwert(S, 150, 90)); }
/* Überholung: Meisterbriefe für alles, was die Werkstatt seit der letzten verdient hat */
function briefe(S) { return Math.floor(Math.pow(S.seit / P.bDiv, P.bExp) * P.bMal); }
function ueberholen(S) {
  var n = briefe(S); S.meister.frei = (S.meister.frei || 0) + n; S.meister.ges = (S.meister.ges || 0) + n; S.meister.mal = (S.meister.mal || 0) + 1; S.seit = 0; S.muttern = 100;
  var st = perk(S, 'start') * 10; S.masch = MASCHINEN.map(function (m, i) { return Math.max(0, st - i * 15); }); return n;
}
function perkPreis(S, i) { var m = MEISTER[i]; return Math.ceil(m.k * Math.pow(m.w, perk(S, m.id))); }
function perkKauf(S, i) { var m = MEISTER[i], p = perkPreis(S, i); if ((m.max && perk(S, m.id) >= m.max) || p > (S.meister.frei || 0)) return false; S.meister.frei -= p; S.meister.p[m.id] = perk(S, m.id) + 1; return true; }
function offlineStd(S) { return 4 + perk(S, 'lager') * 2; }

/* ═════════ Aufträge: immer drei, jeder erledigte wird durch einen neuen, größeren ersetzt ═════════ */
var KISTEN = ['Mach # rote Kisten voll', 'Mach # blaue Kisten voll', 'Mach # gelbe Kisten voll', 'Mach # grüne Kisten voll', 'Mach # lila Kisten voll', 'Mach # orange Kisten voll', 'Mach # türkise Kisten voll', 'Mach # rosa Kisten voll', 'Mach # weiße Kisten voll'];
var AUFTRAG = {
  schrauben: { sym: 'dreher', ziel: function (k) { return 60 + k * 40; }, text: function (a) { return 'Dreh ' + zahl(a.z) + ' Schrauben raus'; } },
  kisten: { sym: 'kiste', ziel: function (k) { return 4 + k * 2; }, text: function (a) { return KISTEN[a.x].replace('#', a.z); } },
  geraet: { sym: 'foto:rakete', ab: 3, ziel: function (k) { return 2 + k; }, text: function (a) { return 'Zerleg ' + a.z + ' 3D-Geräte'; } },
  ohne: { sym: 'stern', ziel: function (k) { return 3 + k; }, text: function (a) { return 'Schaff ' + a.z + ' Level ohne Helfer'; } },
  boss: { sym: 'foto:krake', ab: 10, ziel: function (k) { return 1 + Math.floor(k / 3); }, text: function (a) { return a.z === 1 ? 'Besieg einen Endgegner' : 'Besieg ' + a.z + ' Endgegner'; } },
  gold: { sym: 'n_gold', ab: 8, ziel: function (k) { return 4 + k * 2; }, text: function (a) { return 'Finde ' + a.z + ' Gold-Schrauben'; } },
  ausbau: { sym: 'hammer', ziel: function (k) { return 15 + k * 15; }, text: function (a) { return `Bau Maschinen ${a.z}-mal aus`; } },
  serie: { sym: 'flamme', ab: 5, ziel: function (k) { return 3 + k; }, text: function (a) { return 'Gewinn ' + a.z + ' Level hintereinander'; } },
  bild: { sym: 'bild', ab: 8, ziel: function (k) { return 1 + Math.floor(k / 2); }, text: function (a) { return a.z === 1 ? 'Schraub ein Bilder-Brett ab' : 'Schraub ' + a.z + ' Bilder-Bretter ab'; } }
};
function neuerAuftrag(S) {
  var da = S.auftr.map(function (a) { return a.t; }), l = Object.keys(AUFTRAG).filter(function (t) { return da.indexOf(t) < 0 && t !== S.auftrZuletzt && S.level >= (AUFTRAG[t].ab || 0); }), t = l[Math.floor(Math.random() * l.length)], k = S.auftrK[t] || 0, a = { t: t, z: AUFTRAG[t].ziel(k), n: 0, k: k };
  if (t === 'kisten') a.x = Math.floor(Math.random() * Math.min(8, 3 + Math.floor(S.level / 6))); return a;
}
function auftraegeFuellen(S) { while (S.auftr.length < 3) S.auftr.push(neuerAuftrag(S)); }
function auftragLohn(S, a) { return Math.ceil(zeitwert(S, 240 + a.k * 30, 120 + a.k * 60)); }
function fort(S, t, n, x) { var f = false; S.auftr.forEach(function (a) { if (a.t !== t || a.n >= a.z) return; if (t === 'kisten' && a.x !== x) return; if (t === 'serie') a.n = Math.min(a.z, n); else a.n = Math.min(a.z, a.n + n); if (a.n >= a.z) f = true; }); return f; }
var HELFER = ['loch', 'magnet', 'akku'];
function helferPlus(S, n) { var g = {}; for (var i = 0; i < n; i++) { var h = HELFER[Math.floor(Math.random() * 3)]; S.helf[h]++; g[h] = (g[h] || 0) + 1; } return g; }
var TRUHE = 15;
function truhen(S) { return Math.floor(sterne(S) / TRUHE) - (S.truhen || 0); }

SW.werk = { P: P, zahl: zahl, MASCHINEN: MASCHINEN, MEISTER: MEISTER, EDITION: EDITION, AUFTRAG: AUFTRAG, HELFER: HELFER, TRUHE: TRUHE, perk: perk, sterne: sterne, edition: edition, boni: boni, faktor: faktor, naechste: naechste, vorige: vorige, meilen: meilen, einkRoh: einkRoh, eink: eink, preis: preis, maxAnz: maxAnz, offen: offen, anzahl: anzahl, kaufe: kaufe, bester: bester,
  handwert: handwert, kistenwert: kistenwert, siegwert: siegwert, zeitwert: zeitwert, helferPreis: helferPreis, briefe: briefe, ueberholen: ueberholen, perkPreis: perkPreis, perkKauf: perkKauf, offlineStd: offlineStd, auftraegeFuellen: auftraegeFuellen, auftragLohn: auftragLohn, fort: fort, helferPlus: helferPlus, truhen: truhen };
})();
/* 🔩 Drehwurm – Teil 6: Aussehen der Oberfläche (19.12.2026)
   Alles aus einem Guss: Petrol-Filz, Messing-Schilder mit kleinen Schrauben, cremefarbene Lack-Karten, Lack-Knöpfe. */
(function () {
'use strict';
var SW = window.Schraubwerk = window.Schraubwerk || {};
var TI = '"SpielSchrift",ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif', SC = 'ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif';
/* kleine Schlitzschraube als Zierde der Messing-Schilder */
var NIET = 'radial-gradient(circle at 38% 32%,#fff6d8 0 12%,#e9bd55 34%,#a8741a 78%,#6d4708 100%)';
SW.CSS = `
.dw{position:absolute;inset:0;overflow:hidden;background:#14343a;color:#fff;font-family:${SC};font-size:16px;line-height:1.28;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;
  --ink:#40301f;--creme1:#fffdf6;--creme2:#f3e6cb;--rand:#cdb688;--petrol:#12343a}
.dw *{box-sizing:border-box}
.dw button{font:inherit;color:inherit;border:0;margin:0;padding:0;background:none;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.dw img{display:block;-webkit-user-drag:none;pointer-events:none}
.dw [hidden]{display:none!important}
.dw .sw-bg,.dw .sw-3d{position:absolute;inset:0;width:100%;height:100%}
.dw .sw-3d{touch-action:none;outline:0}
.dw .sw-pult{position:absolute;border-radius:24px;background:linear-gradient(rgba(16,24,34,.62),rgba(16,24,34,.42));box-shadow:inset 0 1.5px 0 rgba(255,255,255,.18),inset 0 0 0 1px rgba(255,255,255,.07),0 8px 22px rgba(0,0,0,.28);transition:opacity .25s}
.dw.ist-ruhe .sw-pult{opacity:0}
/* ── Kopf ── */
.dw-kopf{position:absolute;z-index:5;left:0;right:0;top:0;height:calc(54px + env(safe-area-inset-top));padding:calc(6px + env(safe-area-inset-top)) 8px 0;display:flex;align-items:flex-start;gap:8px;pointer-events:none}
.dw-kopf>*{pointer-events:auto}
.dw .dw-rund{flex:none;width:44px;height:44px;border-radius:15px;background:linear-gradient(var(--creme1),var(--creme2));box-shadow:0 3px 0 #b79a63,0 6px 14px rgba(0,0,0,.35),inset 0 1.5px 0 #fff;display:flex;align-items:center;justify-content:center}
.dw .dw-rund:active{transform:translateY(2px);box-shadow:0 1px 0 #b79a63,inset 0 1.5px 0 #fff}
.dw-rund img{width:33px;height:33px}
.dw-schild{position:relative;flex:1 1 auto;min-width:0;height:44px;border-radius:13px;background:linear-gradient(#ffe9a8,#e9bd55 46%,#cf9830);box-shadow:0 3px 0 #8a5c14,0 6px 14px rgba(0,0,0,.35),inset 0 1.5px 0 rgba(255,255,255,.75),inset 0 -1px 0 rgba(120,70,0,.35);color:#4a2c06;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 22px;overflow:hidden}
.dw-schild::before,.dw-schild::after{content:"";position:absolute;top:50%;width:10px;height:10px;margin-top:-5px;border-radius:50%;background:linear-gradient(35deg,transparent 43%,#6d4708 43% 57%,transparent 57%),${NIET};box-shadow:0 1px 1px rgba(80,40,0,.5)}
.dw-schild::before{left:7px}.dw-schild::after{right:7px}
.dw-schild b{font-family:${TI};font-weight:400;font-size:19px;line-height:1;letter-spacing:.02em;text-shadow:0 1px 0 rgba(255,255,255,.55);white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.dw-balken{position:relative;display:block;width:100%;max-width:210px;height:8px;margin-top:5px;border-radius:5px;background:rgba(90,50,0,.35);box-shadow:inset 0 1px 2px rgba(60,30,0,.45);overflow:hidden}
.dw-balken i{display:block;height:100%;width:0;border-radius:5px;background:linear-gradient(#9cf07a,#33a83a);transition:width .35s ease-out}
.dw-schild b.ist-zwei{white-space:normal;line-height:.98;text-wrap:balance}.dw-schild b.ist-zwei+.dw-balken{height:5px;margin-top:2px}
.dw-schild.ist-boss{background:linear-gradient(#ff9a8a,#e0432f 46%,#a92416);color:#fff;box-shadow:0 3px 0 #6d120a,0 6px 14px rgba(0,0,0,.35),inset 0 1.5px 0 rgba(255,255,255,.5)}
.dw-schild.ist-boss b{text-shadow:0 1.5px 0 rgba(80,0,0,.55)}
.dw-schild.ist-boss .dw-balken{background:rgba(60,0,0,.5)}.dw-schild.ist-boss .dw-balken i{background:linear-gradient(#ffe27a,#ff9a1f)}
.dw-geld{flex:none;display:flex;align-items:center;gap:4px;height:44px;padding:0 12px 0 5px;border-radius:15px;background:linear-gradient(rgba(16,24,34,.82),rgba(16,24,34,.68));box-shadow:0 3px 0 rgba(0,0,0,.45),inset 0 1.5px 0 rgba(255,255,255,.2);font-family:${TI};font-size:18px;color:#ffe08a;letter-spacing:.01em;white-space:nowrap}
.dw-geld img{width:30px;height:30px}
.dw-gz{display:flex;flex-direction:column;align-items:flex-start;gap:2px;line-height:1}.dw-gz small{display:flex;align-items:center;gap:2px;font:800 12px/1 ${SC};letter-spacing:0;color:#b9f09a}.dw-gz small[hidden]{display:none}.dw-gz small img{width:14px;height:14px}.dw-gz em{font-style:normal}
.dw-geld.ist-plus{animation:dwPuls .3s}
@keyframes dwPuls{50%{transform:scale(1.09)}}
/* ── Helfer-Leiste ── */
.dw-leiste{position:absolute;z-index:5;left:50%;bottom:0;transform:translateX(-50%);width:100%;max-width:560px;padding:0 8px calc(9px + env(safe-area-inset-bottom));display:flex;gap:7px}
.dw .dw-helf{position:relative;flex:1 1 0;min-width:0;height:72px;border-radius:19px;background:linear-gradient(var(--creme1),var(--creme2));box-shadow:0 4px 0 #b79a63,0 9px 18px rgba(0,0,0,.34),inset 0 2px 0 #fff;color:var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;transition:filter .2s}
.dw .dw-helf:active{transform:translateY(3px);box-shadow:0 1px 0 #b79a63,inset 0 2px 0 #fff}
.dw-helf img{width:41px;height:41px;filter:drop-shadow(0 2px 2px rgba(60,40,10,.35))}
.dw-helf span{font-size:13px;font-weight:800;line-height:1;letter-spacing:-.01em}
.dw-helf i{position:absolute;top:-6px;right:-3px;min-width:25px;height:25px;padding:0 6px;border-radius:13px;background:linear-gradient(#63d967,#25983b);border:2px solid #fff;color:#fff;font:400 14px/21px ${TI};text-align:center;box-shadow:0 2px 5px rgba(0,0,0,.35)}
.dw-helf i.ist-preis{background:linear-gradient(#ffd45e,#e29a1c);color:#4a2c06;display:flex;align-items:center;gap:1px;padding:0 5px 0 1px}
.dw-helf i.ist-preis img{width:18px;height:18px;filter:none}
.dw-helf.ist-aus{filter:grayscale(.7) opacity(.62)}
.dw-helf.ist-winkt{animation:dwWink .5s 3}
@keyframes dwWink{50%{transform:translateY(-7px)}}
/* ── Sprechblase vom Wurm ── */
.dw-blase{position:absolute;z-index:6;left:50%;transform:translateX(-50%);width:min(94%,430px);display:flex;align-items:flex-end;gap:6px;pointer-events:none;animation:dwHoch .35s cubic-bezier(.2,1.4,.4,1) both}
.dw-blase img{width:74px;height:74px;flex:none;margin:0 -2px -6px 0;filter:drop-shadow(0 4px 5px rgba(0,0,0,.4))}
.dw-blase p{position:relative;flex:1;margin:0;padding:11px 14px;border-radius:18px 18px 18px 5px;background:linear-gradient(var(--creme1),#f8eeda);color:var(--ink);font-size:15.5px;font-weight:750;box-shadow:0 4px 0 #cdb688,0 10px 20px rgba(0,0,0,.35)}
@keyframes dwHoch{from{transform:translate(-50%,26px);opacity:0}}
.dw-toast{position:absolute;z-index:60;left:50%;transform:translateX(-50%);width:max-content;max-width:min(92%,440px);padding:10px 17px;border-radius:17px;background:rgba(16,24,34,.92);box-shadow:0 6px 18px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.16);font-size:15.5px;font-weight:750;text-align:center;animation:dwHoch .25s both;pointer-events:none}
.dw-toast.hat-knopf{pointer-events:auto;display:flex;align-items:center;gap:12px;padding:8px 8px 8px 16px}
.dw-plus{position:absolute;z-index:7;transform:translate(-50%,-50%);font-family:${TI};font-size:20px;color:#ffe27f;text-shadow:0 2px 0 #5a3500,0 0 6px rgba(60,30,0,.8);pointer-events:none;white-space:nowrap;animation:dwPlus .95s ease-out both;display:flex;align-items:center;gap:2px}
.dw-plus img{width:22px;height:22px}
@keyframes dwPlus{0%{opacity:0;margin-top:10px}18%{opacity:1}70%{opacity:1}100%{opacity:0;margin-top:-34px}}
/* ── Auftakt-Schild ── */
.dw-auftakt{position:absolute;z-index:8;left:50%;top:44%;transform:translate(-50%,-50%);padding:14px 34px 15px;border-radius:22px;background:linear-gradient(#ffe9a8,#e9bd55 46%,#cf9830);box-shadow:0 5px 0 #8a5c14,0 18px 40px rgba(0,0,0,.5),inset 0 2px 0 rgba(255,255,255,.8);color:#4a2c06;text-align:center;pointer-events:none;animation:dwAuf 1.5s both;white-space:nowrap}
.dw-auftakt b{display:block;font:400 33px/1 ${TI};text-shadow:0 1.5px 0 rgba(255,255,255,.55)}
.dw-auftakt small{display:block;margin-top:6px;font-size:15px;font-weight:850}
.dw-auftakt em{display:inline-block;margin-top:8px;padding:3px 13px;border-radius:12px;font-style:normal;font-size:14px;font-weight:850;color:#fff}
@keyframes dwAuf{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}14%{opacity:1;transform:translate(-50%,-50%) scale(1.05)}22%{transform:translate(-50%,-50%)}80%{opacity:1;transform:translate(-50%,-50%)}100%{opacity:0;transform:translate(-50%,-64%)}}
/* ── Knöpfe ── */
.dw .dw-k{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:8px 18px 9px;border-radius:17px;font-weight:850;font-size:16.5px;line-height:1.12;color:#fff;text-shadow:0 1.5px 0 rgba(0,0,0,.25);background:linear-gradient(var(--o),var(--u));box-shadow:0 4px 0 var(--d),0 8px 16px rgba(0,0,0,.22),inset 0 2px 0 rgba(255,255,255,.45);--o:#7fdc63;--u:#34a23a;--d:#1f6d28}
.dw .dw-k:active{transform:translateY(3px);box-shadow:0 1px 0 var(--d),inset 0 2px 0 rgba(255,255,255,.45)}
.dw .dw-k.gold{--o:#ffdf7a;--u:#eaa928;--d:#a56d0d;color:#4a2c06;text-shadow:0 1px 0 rgba(255,255,255,.5)}
.dw .dw-k.blau{--o:#6cb7ff;--u:#2a76dc;--d:#1a4f9c}
.dw .dw-k.rot{--o:#ff8a78;--u:#dc3d2a;--d:#962013}
.dw .dw-k.hell{--o:#fffdf6;--u:#eadbb9;--d:#b79a63;color:var(--ink);text-shadow:none}
.dw .dw-k.gross{min-height:64px;border-radius:22px;font-family:${TI};font-weight:400;font-size:27px;letter-spacing:.02em}
.dw .dw-k img{width:30px;height:30px;margin:-4px 0}
.dw-toast .dw-k{white-space:nowrap;flex:none}
.dw .dw-k small{display:block;font-family:${SC};font-size:12.5px;font-weight:800;opacity:.9;letter-spacing:0;margin-top:2px}
.dw .dw-k[disabled],.dw .dw-k.ist-aus{--o:#d9d3c4;--u:#b9b1a0;--d:#8f8775;color:#6f6757;text-shadow:none;cursor:default}
.dw .dw-k.hat-punkt::after{content:"";position:absolute;top:-4px;right:-3px;width:15px;height:15px;border-radius:50%;background:#ff4d3d;border:2.5px solid #fff}
/* ── Karten (Sieg, Verloren, Neues …) ── */
.dw-karte-huelle{position:absolute;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(8,18,22,.62);animation:dwEin .2s both}
.dw-karte-huelle.unten,.dw-karte-huelle.rechts{z-index:25}
.dw-karte-huelle.unten{align-items:flex-end;background:linear-gradient(rgba(8,18,22,0) 35%,rgba(8,18,22,.72));padding:10px 10px calc(10px + env(safe-area-inset-bottom));pointer-events:none}
.dw-karte-huelle.rechts{justify-content:flex-end;background:linear-gradient(90deg,rgba(8,18,22,0) 45%,rgba(8,18,22,.72));padding:14px 18px;pointer-events:none}
@keyframes dwEin{from{opacity:0}}
.dw-karte{position:relative;pointer-events:auto;width:100%;max-width:430px;max-height:100%;overflow:auto;border-radius:27px;background:linear-gradient(var(--creme1),var(--creme2));color:var(--ink);box-shadow:0 6px 0 #b79a63,0 24px 60px rgba(0,0,0,.5),inset 0 2px 0 #fff;padding:18px 17px 18px;text-align:center;animation:dwKarte .42s cubic-bezier(.2,1.35,.4,1) both;scrollbar-width:none}
@keyframes dwKarte{from{transform:translateY(60px) scale(.94);opacity:0}}
.dw-karte h2{margin:0;font:400 28px/1.05 ${TI};color:#8a4b12;letter-spacing:.01em}
.dw-karte p{margin:8px 0 0;font-size:16px;font-weight:700}
.dw-karte .bildgross{width:128px;height:128px;margin:2px auto 4px}
.dw-knoepfe{display:flex;gap:10px;margin-top:15px}.dw-knoepfe>*{flex:1 1 0;min-width:0}
.dw-knoepfe.unter{flex-direction:column}.dw-knoepfe.unter>*{flex:none}
.dw-sterne{display:flex;justify-content:center;gap:4px;margin:-2px 0 6px}
.dw-sterne img{width:62px;height:62px}.dw-sterne img:nth-child(2){width:78px;height:78px;margin-top:-8px}
.dw-sterne img.da{animation:dwStern .5s cubic-bezier(.2,1.7,.4,1) both}
@keyframes dwStern{from{transform:scale(0) rotate(-120deg)}}
.dw-lohn{display:flex;flex-wrap:wrap;justify-content:center;gap:7px;margin-top:11px}
.dw-lohn span{display:inline-flex;align-items:center;gap:5px;height:40px;padding:0 13px 0 6px;border-radius:14px;background:#fff;box-shadow:inset 0 0 0 2px #ecdcb8;font:400 19px/1 ${TI};color:#8a5408}
.dw-lohn span img{width:30px;height:30px}.dw-lohn small{font:800 12.5px/1 ${SC};color:#8b7750}
.dw-fortz{display:flex;align-items:center;gap:11px;margin-top:9px;padding:7px 12px 7px 8px;border-radius:17px;background:rgba(255,255,255,.75);box-shadow:inset 0 0 0 2px #ecdcb8;text-align:left;font-weight:800;font-size:14.5px;line-height:1.2}
.dw-fortz>img{width:46px;height:46px;flex:none}.dw-fortz>div{flex:1;min-width:0}
.dw-leist{display:block;height:11px;border-radius:7px;background:#dccba5;box-shadow:inset 0 1.5px 2px rgba(90,60,10,.35);overflow:hidden;margin-top:5px}
.dw-leist i{display:block;height:100%;border-radius:7px;background:linear-gradient(#ffdf7a,#eaa928);transition:width .5s}
.dw-leist.gruen i{background:linear-gradient(#9cf07a,#33a83a)}
/* ── Blätter (Level, Werkstatt, Sammlung …) ── */
.dw-blatt{position:absolute;inset:0;z-index:30;display:flex;flex-direction:column;background:radial-gradient(120% 70% at 50% 0,#2c6a6c 0,#194649 45%,#0d2a30 100%);animation:dwBlatt .28s cubic-bezier(.2,.9,.3,1) both}
.dw-blatt::before{content:"";position:absolute;inset:0;opacity:.5;pointer-events:none;background:repeating-linear-gradient(45deg,rgba(255,255,255,.022) 0 2px,transparent 2px 5px),repeating-linear-gradient(-45deg,rgba(0,0,0,.05) 0 2px,transparent 2px 5px)}
@keyframes dwBlatt{from{transform:translateY(36px);opacity:0}}
.dw-blatt>*{position:relative}
.dw-bkopf{flex:none;display:flex;align-items:center;gap:8px;width:100%;max-width:1180px;margin:0 auto;padding:calc(8px + env(safe-area-inset-top)) 10px 8px}
.dw .dw-zurueck{flex:none;height:44px;padding:0 13px 0 7px;border-radius:15px;background:linear-gradient(var(--creme1),var(--creme2));box-shadow:0 3px 0 #b79a63,0 6px 14px rgba(0,0,0,.3),inset 0 1.5px 0 #fff;color:var(--ink);font-weight:850;font-size:15px;display:flex;align-items:center;gap:3px}
.dw-zurueck img{width:30px;height:30px}
.dw-binhalt{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.3) transparent}
.dw-breite{width:100%;max-width:1180px;margin:0 auto;padding:4px 12px 20px}
.dw-bfuss{flex:none;width:100%;max-width:1180px;margin:0 auto;padding:9px 12px calc(11px + env(safe-area-inset-bottom));display:flex;gap:10px;align-items:stretch;border-top:1px solid rgba(255,255,255,.1)}
.dw-reiter{display:flex;gap:7px;width:100%;max-width:1180px;margin:0 auto;padding:2px 12px 9px}
.dw .dw-reiter button{position:relative;flex:1 1 0;min-width:0;height:44px;border-radius:15px;background:rgba(255,255,255,.12);box-shadow:inset 0 1px 0 rgba(255,255,255,.14);font-weight:850;font-size:15px;color:#dcefe9;display:flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap}
.dw-reiter button img{width:27px;height:27px;flex:none;margin-left:-3px}
.dw .dw-reiter button.an{background:linear-gradient(#ffe9a8,#e9bd55 46%,#cf9830);box-shadow:0 3px 0 #8a5c14,inset 0 1.5px 0 rgba(255,255,255,.75);color:#4a2c06}
.dw-reiter button.hat-punkt::after{content:"";position:absolute;top:-3px;right:-2px;width:14px;height:14px;border-radius:50%;background:#ff4d3d;border:2px solid #fff}
.dw .dw-stueck{border-radius:21px;background:linear-gradient(var(--creme1),var(--creme2));color:var(--ink);box-shadow:0 4px 0 #b79a63,0 10px 22px rgba(0,0,0,.26),inset 0 2px 0 #fff}
.dw-raster{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr))}
.dw-h3{margin:15px 2px 9px;font:400 20px/1.1 ${TI};letter-spacing:.02em;color:#ffe6a6;text-shadow:0 2px 0 rgba(0,0,0,.35)}
.dw-hin{margin:2px 2px 10px;font-size:14.5px;font-weight:700;color:#cfe6e0}
/* Werkstatt */
.dw-verd{display:flex;align-items:center;gap:12px;padding:10px 14px;margin-bottom:12px;border-radius:21px;background:linear-gradient(rgba(8,24,28,.66),rgba(8,24,28,.5));box-shadow:inset 0 1.5px 0 rgba(255,255,255,.14)}
.dw-verd img{width:50px;height:50px}.dw-verd b{display:block;font:400 25px/1.05 ${TI};color:#ffe08a}.dw-verd small{font-size:13.5px;font-weight:750;color:#cfe6e0}
.dw-masch{display:flex;align-items:center;gap:10px;padding:9px 10px 10px 8px}
.dw-masch .mb{position:relative;flex:none;width:78px;height:78px;border-radius:17px;background:radial-gradient(circle at 50% 35%,#3d8486,#173f44);box-shadow:inset 0 2px 5px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center}
.dw-masch .mb img{width:74px;height:74px}.dw-masch .mb i{position:absolute;left:-4px;top:-5px;min-width:27px;height:24px;padding:0 7px;border-radius:12px;background:linear-gradient(#ffe9a8,#dca535);border:2px solid #fff;color:#4a2c06;font:400 14px/20px ${TI};text-align:center}
.dw-masch .mt{flex:1;min-width:0;text-align:left}.dw-masch .mt b{display:block;font:400 18px/1.1 ${TI};color:#7a430f;overflow-wrap:break-word}.dw-masch .mt span{font-size:13.5px;font-weight:800;color:#7d6a45}
.dw .dw-kauf{flex:none;width:104px;min-height:62px;border-radius:17px;padding:5px 6px 7px;flex-direction:column;gap:2px;font:400 17px/1 ${TI}}
.dw .dw-kauf em{font:850 12.5px/1 ${SC};font-style:normal;opacity:.95}.dw .dw-kauf span{display:flex;align-items:center;gap:2px;white-space:nowrap}.dw .dw-kauf span img{width:22px;height:22px;margin:-2px 0 -2px -3px}
.dw-masch.ist-best{outline:3.5px solid #ffd45e;outline-offset:-1px}
.dw-masch.ist-zu{filter:saturate(.35);opacity:.78}
.dw-mal{display:flex;flex:none;border-radius:17px;overflow:hidden;background:rgba(255,255,255,.13);box-shadow:inset 0 1px 0 rgba(255,255,255,.16)}
.dw .dw-mal button{min-width:45px;padding:0 8px;min-height:52px;font-weight:850;font-size:15.5px}.dw .dw-mal button.an{background:linear-gradient(#ffe9a8,#dca535);color:#4a2c06}
/* Level-Wahl */
.dw-welt{margin-bottom:13px;border-radius:23px;overflow:hidden;box-shadow:0 10px 22px rgba(0,0,0,.28),inset 0 0 0 1.5px rgba(255,255,255,.13);background:rgba(6,22,26,.42)}
.dw .dw-wkopf{position:relative;width:100%;min-height:82px;padding:8px 14px 8px 92px;text-align:left;display:flex;flex-direction:column;justify-content:center;background:linear-gradient(90deg,rgba(10,20,26,.62),rgba(10,20,26,.34) 55%,rgba(10,20,26,.05)),linear-gradient(100deg,var(--w1),var(--w2));overflow:hidden}
.dw-wkopf img{position:absolute;left:6px;bottom:-4px;width:84px;height:84px;filter:drop-shadow(0 4px 5px rgba(0,0,0,.4))}
.dw-wkopf b{font:400 22px/1.05 ${TI};text-shadow:0 2px 3px rgba(0,0,0,.55)}.dw-wkopf small{margin-top:4px;font-size:14px;font-weight:800;text-shadow:0 1px 2px rgba(0,0,0,.6);display:flex;align-items:center;gap:4px}
.dw-wkopf small img{position:static;width:20px;height:20px;filter:none}
.dw-level{display:grid;grid-template-columns:repeat(5,1fr);gap:9px;padding:13px 11px 14px}
.dw .dw-lv{position:relative;height:66px;border-radius:17px;background:linear-gradient(var(--creme1),var(--creme2));box-shadow:0 3.5px 0 #b79a63,inset 0 1.5px 0 #fff;color:#7a430f;font:400 21px/1 ${TI};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}
.dw .dw-lv:active{transform:translateY(2px)}
.dw-lv span.st{display:flex}.dw-lv span.st img{width:17px;height:17px;margin:0 -1px}
.dw .dw-lv.zu{background:rgba(255,255,255,.1);box-shadow:inset 0 1px 0 rgba(255,255,255,.1);color:rgba(255,255,255,.5);cursor:default}
.dw .dw-lv.jetzt{background:linear-gradient(#9cf07a,#34a23a);box-shadow:0 3.5px 0 #1f6d28,0 0 0 3.5px #ffe27f,inset 0 1.5px 0 rgba(255,255,255,.6);color:#fff;text-shadow:0 2px 0 rgba(0,60,0,.4)}
.dw-lv .art{position:absolute;right:-3px;top:-6px;width:30px;height:30px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.35))}.dw-lv.zu .art{filter:grayscale(1) opacity(.55)}
/* Sammlung */
.dw-samm{display:grid;gap:11px;grid-template-columns:repeat(auto-fill,minmax(106px,1fr))}
.dw .dw-fig{position:relative;padding:7px 5px 9px;border-radius:20px;text-align:center;background:radial-gradient(circle at 50% 30%,#3d8486,#173f44);box-shadow:0 3.5px 0 #0a2226,inset 0 1.5px 0 rgba(255,255,255,.22),inset 0 0 0 1.5px rgba(255,255,255,.08)}
.dw-fig img.f{width:88px;height:88px;margin:0 auto}.dw-fig b{display:block;margin-top:1px;font-size:13.5px;font-weight:850;line-height:1.1;min-height:2.2em;display:flex;align-items:center;justify-content:center}
.dw-fig .ed{display:flex;justify-content:center;gap:5px;margin-top:4px}.dw-fig .ed i{width:13px;height:13px;border-radius:50%;background:rgba(0,0,0,.35);box-shadow:inset 0 1px 2px rgba(0,0,0,.5)}.dw-fig .ed i.e1{background:radial-gradient(circle at 35% 30%,#ffd9b8,#c87a3d)}.dw-fig .ed i.e2{background:radial-gradient(circle at 35% 30%,#fff,#a9b5c0)}.dw-fig .ed i.e3{background:radial-gradient(circle at 35% 30%,#fff3c0,#e6a21c)}
.dw-fig.zu b{color:rgba(255,255,255,.55)}
/* Auswahl-Chips, Schalter */
.dw-wahl{display:flex;flex-wrap:wrap;gap:9px}
.dw .dw-wahl button{flex:1 1 92px;min-height:62px;padding:7px 8px;border-radius:17px;background:rgba(255,255,255,.12);box-shadow:inset 0 1px 0 rgba(255,255,255,.14);font-weight:850;font-size:15.5px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px}
.dw .dw-wahl[data-k=gr] button,.dw .dw-wahl[data-k=st] button{flex-basis:70px;padding:7px 4px;font-size:15px}
.dw .dw-k[data-best]{padding:6px 10px 8px;gap:5px}.dw .dw-k[data-best] small{white-space:nowrap;font-size:12px}
.dw-wahl button img{width:44px;height:44px}.dw-wahl button small{font-size:12.5px;font-weight:750;opacity:.8}
.dw .dw-wahl button.an{background:linear-gradient(var(--creme1),var(--creme2));color:var(--ink);box-shadow:0 3.5px 0 #b79a63,0 0 0 3px #ffd45e}
.dw-zeile{display:flex;align-items:center;gap:12px;text-align:left;width:100%}
.dw .dw-zeile{padding:10px 13px;min-height:64px}
.dw-zeile>img{width:42px;height:42px;flex:none}.dw-zeile>div{flex:1;min-width:0}.dw-zeile b{display:block;font-size:17px;font-weight:850}.dw-zeile small{display:block;font-size:13.5px;font-weight:700;color:#85724d;line-height:1.25}
.dw-schalter{flex:none;width:64px;height:36px;border-radius:18px;background:#b9ad92;box-shadow:inset 0 2px 4px rgba(60,40,10,.4);position:relative;transition:background .2s}.dw-schalter::after{content:"";position:absolute;left:4px;top:4px;width:28px;height:28px;border-radius:50%;background:linear-gradient(#fff,#e8e0cf);box-shadow:0 2px 4px rgba(0,0,0,.35);transition:left .2s}
.an>.dw-schalter{background:linear-gradient(#34a23a,#5cc95c)}.an>.dw-schalter::after{left:32px}
/* Anschauen */
.dw-schau{position:absolute;inset:0;z-index:31;pointer-events:none;display:flex;flex-direction:column;justify-content:space-between}
.dw-schau>*{pointer-events:auto}.dw-schau .unten{padding:0 14px calc(16px + env(safe-area-inset-bottom));text-align:center;max-width:560px;width:100%;margin:0 auto}
/* Seitenfeld am PC */
.dw-seite{position:absolute;z-index:4;left:8px;border-radius:24px;padding:12px 15px 14px;background:linear-gradient(rgba(16,24,34,.62),rgba(16,24,34,.42));box-shadow:inset 0 1.5px 0 rgba(255,255,255,.18);font-weight:750;font-size:14.5px;overflow:hidden;cursor:pointer}
.dw-seite h4{margin:0 0 7px;font:400 17px/1 ${TI};color:#ffe08a;letter-spacing:.02em}
.dw-seite div.z{display:flex;align-items:center;gap:9px;margin-top:7px}.dw-seite div.z img{width:34px;height:34px;flex:none}.dw-seite div.z span{flex:1;min-width:0;line-height:1.2}.dw-seite .dw-leist{background:rgba(0,0,0,.4);height:8px;margin-top:4px}
.dw-lade{position:absolute;inset:0;z-index:45;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:rgba(10,30,34,.78);font:400 21px/1.1 ${TI};animation:dwEin .25s both}
.dw-werkelt{position:relative;width:170px;height:128px}.dw-werkelt img{position:absolute;left:0;top:4px;width:118px;height:118px;transform-origin:60% 90%;animation:dwWackel .55s ease-in-out infinite alternate}.dw-werkelt svg{position:absolute;right:0;bottom:10px;width:62px;height:62px;filter:drop-shadow(0 4px 4px rgba(0,0,0,.45));animation:dwSchraub 1.1s cubic-bezier(.5,.05,.4,1) infinite}
@keyframes dwSchraub{to{transform:rotate(-360deg)}}
@keyframes dwWackel{from{transform:rotate(-9deg)}to{transform:rotate(9deg)}}
/* ── quer und PC ── */
.dw.quer .dw-kopf{right:auto;width:var(--li);padding-right:6px}.dw.quer:not(.weit) .dw-kopf{width:calc(var(--li) + 96px)}.dw.quer:not(.weit) .dw-kopf .dw-schild{padding:0 9px}.dw.quer:not(.weit) .dw-kopf .dw-schild::before,.dw.quer:not(.weit) .dw-kopf .dw-schild::after{display:none}
.dw.quer .dw-leiste{left:auto;right:0;top:0;bottom:0;transform:none;width:var(--re);padding:8px 8px 8px 0;flex-direction:column;justify-content:center}
.dw.quer .dw-helf{flex:0 1 92px;width:100%;min-height:0;height:auto}
.dw.quer .dw-geld{position:static;padding-right:10px}
.dw.flach .dw-helf img{width:33px;height:33px}.dw.flach .dw-helf span{font-size:12px}.dw.flach .dw-helf i{right:-1px;top:-3px;min-width:21px;height:21px;font-size:12px;line-height:17px;padding:0 4px}
.dw.flach .dw-kopf{height:48px;padding-top:4px;gap:6px}.dw.flach .dw-rund,.dw.flach .dw-schild,.dw.flach .dw-geld{height:40px}.dw.flach .dw-rund{width:40px}
.dw.flach .dw-karte{padding:11px 14px 13px}.dw.flach .dw-sterne img{width:44px;height:44px}.dw.flach .dw-sterne img:nth-child(2){width:54px;height:54px}.dw.flach .dw-karte h2{font-size:22px}.dw.flach .dw-fortz{margin-top:6px;padding:4px 10px 4px 6px}.dw.flach .dw-fortz>img{width:34px;height:34px}.dw.flach .dw-knoepfe{margin-top:9px}.dw.flach .dw-karte .bildgross{width:80px;height:80px}.dw.flach .dw-k.gross{min-height:52px;font-size:23px}
.dw.weit .dw-level{grid-template-columns:repeat(10,1fr)}
.dw.weit .dw-samm{grid-template-columns:repeat(auto-fill,minmax(142px,1fr));gap:14px}.dw.weit .dw-fig img.f{width:118px;height:118px}.dw.weit .dw-fig b{font-size:15px}
.dw:not(.weit) .dw-reiter button{font-size:14px;gap:3px}
.dw.schmal .dw-geld{font-size:16px;padding-right:9px}.dw.schmal .dw-schild b{font-size:17px}.dw.schmal .dw-helf span{font-size:12px}.dw.schmal .dw-kauf{width:94px;font-size:15.5px}.dw.schmal .dw-masch .mb{width:64px;height:64px}.dw.schmal .dw-masch .mb img{width:62px;height:62px}
@media (prefers-reduced-motion:reduce){.dw *{animation-duration:.01s!important}}
`;
/* eigener Startbildschirm: freier Blick auf das Gerät in der Mitte */
SW.CSS_START = `
.sb-dw .sb-grund{background:linear-gradient(rgba(10,28,32,.7) 0%,rgba(10,28,32,.12) 24%,rgba(10,28,32,0) 46%,rgba(10,28,32,.62) 66%,rgba(10,28,32,.9) 100%)!important}
.sb-dw .sb-grund::after{display:none}
.sb-dw .sb-mitte{justify-content:flex-start;padding-top:8px}
.sb-dw .sb-maskott{display:none}
.sb-dw .sb-logo{position:relative;padding-left:74px}
.sb-dw .sb-logo::before{content:"";position:absolute;left:-10px;bottom:-26px;width:94px;height:94px;background:var(--wurm) center/contain no-repeat;filter:drop-shadow(0 5px 6px rgba(0,0,0,.45))}
.sb-dw .sb-unter{position:absolute;bottom:8px;margin:0;background:rgba(10,28,32,.62);max-width:92%}
.sb-dw .sb-kacheln{grid-template-columns:repeat(3,1fr)}
.sb.sb-dw .sb-kachel{flex-direction:column;justify-content:center;text-align:center;gap:2px;min-height:92px;padding:7px 4px 8px;grid-column:auto;color:#40301f;background:linear-gradient(#fffdf6,#f3e6cb);box-shadow:0 4px 0 #b79a63,0 9px 18px rgba(0,0,0,.34),inset 0 2px 0 #fff}
.sb.sb-dw .sb-kachel::before{display:none}
.sb-dw .sb-ks{width:50px;height:50px;background:none;margin:-2px 0}
.sb-dw .sb-kt{flex:none;max-width:100%;width:100%;align-items:center}
.sb-dw .sb-kt b{font-size:16px;text-shadow:none;color:#7a430f;max-width:100%}
.sb-dw .sb-kt small{font-size:11.5px;text-shadow:none;color:#85724d;margin-top:1px;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.sb.sb-dw .sb-kachel.sb-punkt .sb-kt{padding-right:0}
.sb-dw.sb-quer .sb-unten{padding-top:0}
.sb-dw.sb-quer .sb-grund{background:linear-gradient(90deg,rgba(10,28,32,.1) 0%,rgba(10,28,32,.14) 42%,rgba(10,28,32,.66) 62%,rgba(10,28,32,.8) 100%)!important}
.sb-dw.sb-quer.sb-kurz .sb-logo{padding-left:58px;margin-top:16px}.sb-dw.sb-quer.sb-kurz .sb-logo::before{width:62px;height:62px;left:-6px;bottom:-30px}
.sb-dw.sb-quer .sb-kachel{min-height:74px}.sb-dw.sb-quer .sb-ks{width:40px;height:40px}
.sb-dw.sb-kurz .sb-kachel{min-height:82px}
.sb-dw.sb-kurz .sb-logo::before{width:76px;height:76px;left:-4px;bottom:-28px}
.sb-dw.sb-kurz .sb-ks{width:42px;height:42px}
`;
})();
/* 🔩 Drehwurm – Teil 7: das Spiel (19.12.2026)
   Level spielen, Helfer, Belohnungen, Werkstatt, Sammlung, Aufträge, Level-Wahl, Einstellungen mit Zurücksetzen und Rückgängig.
   Drehwurm.start(kasten, { speicher, heim, ohneStartbild }) */
(function () {
'use strict';
var SW = window.Schraubwerk, K = SW.kern, WK = SW.werk, FASSUNG = 2;   /* FASSUNG hochzählen, wenn sich gebaute Level ändern: angefangene Runden beginnen dann neu */
function leer() {
  return { v: 1, level: 1, sterne: {}, muttern: 0, gesamt: 0, seit: 0, masch: WK.MASCHINEN.map(function () { return 0; }), meister: { frei: 0, ges: 0, mal: 0, p: {} }, helf: { loch: 3, magnet: 3, akku: 2 }, album: {}, bilder: {}, auftr: [], auftrK: {}, auftrZuletzt: '', auftrF: 0,
    truhen: 0, serie: 0, bestSerie: 0, tag: { d: '', kette: 0, best: 0 }, gesehen: {}, fehl: {}, ein: { ton: true, musik: false, vib: true, vor: true }, lauf: null, zeit: 0, stat: { schrauben: 0, kisten: 0, siege: 0, bosse: 0, ausbau: 0, geraete: 0 } };
}
function start(kasten, opts) {
  opts = opts || {}; var KEY = opts.speicher || 'spiele-ecke-schraube', S = laden(), tot = false;
  function laden() {
    var d = null, n = leer(); try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    (function misch(z, q) { if (!q || typeof q !== 'object') return; for (var k in q) { if (z[k] && typeof z[k] === 'object' && !Array.isArray(z[k]) && q[k] && typeof q[k] === 'object' && Object.keys(z[k]).length) misch(z[k], q[k]); else if (z[k] === undefined || z[k] === null || typeof z[k] === typeof q[k]) z[k] = q[k]; } })(n, d);
    WK.MASCHINEN.forEach(function (_, i) { n.masch[i] = Math.max(0, Math.floor(+n.masch[i] || 0)); }); ['muttern', 'gesamt', 'seit'].forEach(function (k) { if (!isFinite(n[k]) || n[k] < 0) n[k] = 0; }); n.level = Math.max(1, Math.floor(+n.level || 1)); n.auftr = (Array.isArray(n.auftr) ? n.auftr : []).filter(function (a) { return a && WK.AUFTRAG[a.t]; }); return n;
  }
  var sT = 0; function sichern(sofort) { clearTimeout(sT); if (sofort) { S.zeit = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} } else sT = setTimeout(function () { sichern(true); }, 350); }

  /* ═════════ Grundgerüst ═════════ */
  if (window.SpielStartbild) SpielStartbild.schriftLaden();
  if (!document.getElementById('dw-stil')) { var st0 = document.createElement('style'); st0.id = 'dw-stil'; st0.textContent = SW.CSS; document.head.appendChild(st0); }
  var root = document.createElement('div'); root.className = 'dw ist-ruhe'; if (getComputedStyle(kasten).position === 'static') kasten.style.position = 'relative'; kasten.appendChild(root);
  var ton = new SW.Ton(), W = new SW.Welt(root, { ton: function (a, x) { ton.spiel(a, x); if (RUCK[a]) ton.ruck(a); } }), RUCK = { dreh: 1, klack: 1, kiste: 1, fall: 1, angriff: 1, bumm: 1 };
  function sy(n, px) { return W.symbol(n, px || 112); }
  function im(n, kl) { return '<img src="' + sy(n) + '" alt=""' + (kl ? ' class="' + kl + '"' : '') + '>'; }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var zahl = WK.zahl, $ = function (q) { return root.querySelector(q); };
  function klick(e, fn) { e.addEventListener('click', function (ev) { ton.beruehrt = true; ton.spiel('knopf'); ton.ruck('knopf'); fn.call(e, ev); }); return e; }
  function beim(wurzel, q, fn) { [].forEach.call(wurzel.querySelectorAll(q), function (b) { klick(b, function (ev) { fn(b, ev); }); }); }
  var kopf = el('<div class="dw-kopf"><button type="button" class="dw-rund" title="Menü">' + im('zahnrad') + '</button><div class="dw-schild"><b></b><span class="dw-balken"><i></i></span></div><button type="button" class="dw-geld" title="Deine Muttern. Deine Werkstatt macht jede Sekunde neue – tippe hier, um sie auszubauen">' + im('mutter') + '<div class="dw-gz"><span></span><small hidden>' + im('hammer') + '<em></em></small></div></button></div>');
  var leiste = el('<div class="dw-leiste"></div>'), seite = el('<div class="dw-seite" hidden></div>');
  var HELF = [{ id: 'zurueck', sym: 'zurueck', name: 'Zurück', titel: 'Den letzten Zug zurücknehmen – so oft du willst' }, { id: 'loch', sym: 'loch', name: 'Loch', titel: 'Ein Loch mehr in der Ablage' }, { id: 'magnet', sym: 'magnet', name: 'Leeren', titel: 'Holt alle Schrauben aus der Ablage – sie kommen von selbst wieder, wenn ihre Kiste da ist' }, { id: 'akku', sym: 'foto:w_akku', name: 'Akku', titel: 'Macht die vollste Kiste sofort fertig' }, { id: 'tipp', sym: 'birne', name: 'Tipp', titel: 'Zeigt eine gute Schraube' }];
  HELF.forEach(function (x) { var b = el('<button type="button" class="dw-helf" title="' + esc(x.titel) + '">' + im(x.sym) + '<span>' + x.name + '</span></button>'); x.b = b; klick(b, function () { helfer(x.id); }); leiste.appendChild(b); });
  root.appendChild(kopf); root.appendChild(leiste); root.appendChild(seite); klick(seite, function () { blattAuftraege(); }); klick(kopf.children[0], pause); klick(kopf.children[2], function () { blattWerkstatt(); });

  /* ═════════ Größe ═════════ */
  var breit = 0, hoch = 0;
  function masse() {
    var w = root.clientWidth, h = root.clientHeight; if (!w || !h) return; breit = w; hoch = h; var quer = w > h * 1.18 && w >= 540, flach = h < 480;
    root.classList.toggle('quer', quer); root.classList.toggle('flach', flach); root.classList.toggle('weit', w >= 900); root.classList.toggle('schmal', w < 372);
    var li = quer ? Math.round(K.clamp(w * 0.3, 236, 440)) : 0, re = quer ? (flach ? 78 : 104) : 0; root.style.setProperty('--li', li + 'px'); root.style.setProperty('--re', re + 'px');
    W.raender = { oben: quer ? (flach ? 48 : 58) : kopf.offsetHeight || 54, unten: quer ? 0 : (leiste.offsetHeight || 84) + 4 }; W.quer = quer ? { links: li, rechts: re, oben: 8 } : null; if (karteOffen && karteOffen.o.lage) { karteOffen.classList.toggle('rechts', quer); karteOffen.classList.toggle('unten', !quer); } schauFeld(); W.groesse(); if (L) namePasst(); seiteMalen(); if (modus === 'start') { clearTimeout(masse.t); masse.t = setTimeout(function () { if (modus === 'start' && !tot) { schauFeld(); W.kamera(); W.neuZeichnen(true); } }, 120); }
  }
  var ro = window.ResizeObserver ? new ResizeObserver(function () { masse(); }) : null; if (ro) ro.observe(root); window.addEventListener('resize', masse);
  /* wo steht das Gerät, wenn es nur angeschaut oder gefeiert wird */
  function schauFeld() {
    W.feldFest = null; var r = root.getBoundingClientRect();
    if (modus === 'sieg' && karteOffen) { var k = karteOffen.querySelector('.dw-karte').getBoundingClientRect(); W.feldFest = W.quer ? { x: 0, y: 6, w: k.left - r.left - 6, h: hoch - 12 } : { x: 0, y: 8, w: breit, h: Math.max(120, k.top - r.top - 14) }; }
    else if (modus === 'start' && startbild) { var m = startbild.el.querySelector('.sb-mitte'), lo = startbild.el.querySelector('.sb-logo'); if (m && lo) { var a = m.getBoundingClientRect(), b = lo.getBoundingClientRect(); W.feldFest = { x: a.left - r.left, y: b.bottom - r.top + 4, w: a.width, h: Math.max(90, a.bottom - b.bottom - 44) }; } }
    else if (modus === 'schau') W.feldFest = { x: 0, y: 62, w: breit, h: Math.max(120, hoch - 62 - 168) };
  }

  /* ═════════ Kleinigkeiten: Geld, Hinweise, Zahlen-Schildchen ═════════ */
  var geldT = 0; function geldZeigen(puls) { var g = kopf.children[2]; var gs = g.querySelector('span'), gt = zahl(S.muttern), gn = gt.length !== gs.textContent.length; gs.textContent = gt; var ge = WK.eink(S), gk = g.querySelector('small'), gm = gk.querySelector('em'), gp = ge > 0 ? '+' + zahl(ge) + '/Sek.' : ''; if (gm.textContent !== gp) { gn = gn || gm.textContent.length !== gp.length; gm.textContent = gp; gk.hidden = !gp; } if (gn && L) namePasst(); if (puls) { g.classList.remove('ist-plus'); void g.offsetWidth; g.classList.add('ist-plus'); } [].forEach.call(root.querySelectorAll('[data-geld]'), function (e) { e.textContent = zahl(S.muttern); }); }
  function plus(n) { S.muttern += n; S.gesamt += n; S.seit += n; }
  function schwebe(x, y, text) { if (root.querySelectorAll('.dw-plus').length > 4) return; var e = el('<div class="dw-plus">' + text + '</div>'); e.style.left = K.clamp(x, 40, breit - 40) + 'px'; e.style.top = y + 'px'; root.appendChild(e); setTimeout(function () { e.remove(); }, 960); }
  var toastE = null, toastT = 0, toastZ = {};
  function toast(text, o) { o = o || {}; if (o.einmal && toastZ[text] && Date.now() - toastZ[text] < 3500) return; toastZ[text] = Date.now(); if (toastE) toastE.remove(); clearTimeout(toastT); var e = toastE = el('<div class="dw-toast' + (o.knopf ? ' hat-knopf' : '') + '"><span>' + text + '</span></div>'); if (o.knopf) { var b = el('<button type="button" class="dw-k gold">' + o.knopf + '</button>'); klick(b, function () { e.remove(); o.fn(); }); e.appendChild(b); } e.style.bottom = (W.quer ? 22 : 104) + 'px'; root.appendChild(e); toastT = setTimeout(function () { e.remove(); if (toastE === e) toastE = null; }, o.lang || 2300); }
  var blaseE = null; function blase(text, feldBleibt) { if (blaseE) { blaseE.remove(); blaseE = null; } if (!text) { if (!feldBleibt) W.platzUnten(0); return; } blaseE = el('<div class="dw-blase">' + im('foto:w_wurm') + '<p>' + text + '</p></div>'); blaseE.style.bottom = (W.quer ? 14 : 100) + 'px'; if (W.quer && W.feld) blaseE.style.left = (W.feld.x + W.feld.w / 2) + 'px'; root.appendChild(blaseE); W.platzUnten(blaseE.offsetHeight + (W.quer ? 10 : 12)); }

  /* ═════════ Werkstatt läuft mit (auch wenn man weg war) ═════════ */
  var letzteZeit = Date.now();
  function verdiene() { var j = Date.now(), dt = Math.max(0, (j - letzteZeit) / 1000); letzteZeit = j; if (dt > 0) plus(WK.eink(S) * Math.min(dt, WK.offlineStd(S) * 3600)); }
  function offline(zeigen) {
    var j = Date.now(), dt = S.zeit ? Math.max(0, (j - S.zeit) / 1000) : 0; letzteZeit = j; if (dt < 5 || !S.zeit) return; var mx = WK.offlineStd(S) * 3600, n = WK.eink(S) * Math.min(dt, mx); if (n < 1) return;
    plus(n); sichern(true); if (dt < 120 || !zeigen) return; var st = Math.floor(Math.min(dt, mx) / 3600), mi = Math.round(Math.min(dt, mx) / 60) % 60;
    karte({ bild: 'foto:w_fabrik', titel: 'Deine Werkstatt war fleißig!', html: '<p>Du warst ' + (st ? st + ' Std. ' : '') + mi + ' Min. weg.' + (dt > mx ? ' Das Lager war danach voll.' : '') + '</p><div class="dw-lohn"><span>' + im('mutter') + '+' + zahl(n) + '</span></div>', knoepfe: [{ text: 'Super!', art: 'gross', fn: function () { ton.spiel('kiste'); geldZeigen(true); startNeu(); } }] });
  }
  var uhr = setInterval(function () { if (document.hidden || tot) return; verdiene(); geldZeigen(); if (blattOffen && blattOffen.tick) blattOffen.tick(); geldT++; if (geldT % 15 === 0) sichern(true); if (geldT % 4 === 0 && modus === 'start') startNeu(); }, 1000);
  function sicht() { if (document.hidden) { verdiene(); sichern(true); ton.schlafen(); } else { offline(modus === 'start'); ton.wach(); W.neuZeichnen(true); } }
  document.addEventListener('visibilitychange', sicht); function wegDa() { sichern(true); } window.addEventListener('pagehide', wegDa);

  /* ═════════ Karten (kleine Fenster) und Blätter (ganze Seiten) ═════════ */
  var karteOffen = null, blattOffen = null;
  function karteZu() { if (karteOffen) { karteOffen.remove(); karteOffen = null; } }
  function karte(o) {
    karteZu(); var k = karteOffen = el('<div class="dw-karte-huelle' + (o.lage ? ' ' + (W.quer ? 'rechts' : o.lage) : '') + '"><div class="dw-karte">' + (o.bild ? im(o.bild, 'bildgross') : '') + (o.oben || '') + '<h2>' + o.titel + '</h2>' + (o.html || '') + '<div class="dw-knoepfe haupt' + (o.unter ? ' unter' : '') + '"></div></div></div>');
    var kn = k.querySelector('.dw-knoepfe.haupt'); if (o.neben) kn.parentNode.appendChild(el('<div class="dw-knoepfe neben"></div>')); (o.knoepfe || []).forEach(function (q) { if (!q) return; var b = el('<button type="button" class="dw-k ' + (q.art || '') + (q.punkt ? ' hat-punkt' : '') + (q.aus ? ' ist-aus' : '') + '">' + (q.sym ? im(q.sym) : '') + '<span>' + q.text + (q.unter ? '<small>' + q.unter + '</small>' : '') + '</span></button>'); klick(b, function () { if (q.aus) return; if (!q.bleibt) karteZu(); if (q.fn) q.fn(); }); (q.ziel ? k.querySelector(q.ziel) : kn).appendChild(b); });
    k.o = o; root.appendChild(k); return k;
  }
  function blattZu(ohneFn) { if (!blattOffen) return; var b = blattOffen; blattOffen = null; b.remove(); W.pause = false; W.neuZeichnen(true); geldZeigen(); sichern(); if (!ohneFn && b.zu) b.zu(); startNeu(); }
  function blatt(titel, fuell, o) {
    o = o || {}; var alt = blattOffen, scroll = alt && alt.titel === titel ? alt.querySelector('.dw-binhalt').scrollTop : 0; if (alt) alt.remove();
    var b = el('<div class="dw-blatt"' + (alt ? ' style="animation:none"' : '') + '><div class="dw-bkopf"><button type="button" class="dw-zurueck">' + im('zurueck') + 'Zurück</button><div class="dw-schild"><b>' + titel + '</b></div>' + (o.geld ? '<div class="dw-geld">' + im('mutter') + '<span data-geld></span></div>' : '') + '</div><div class="dw-binhalt"><div class="dw-breite"></div></div></div>');
    b.titel = titel; b.zu = o.zu; blattOffen = b; root.appendChild(b); klick(b.querySelector('.dw-zurueck'), function () { blattZu(); }); if (o.reiter) { var r = el('<div class="dw-reiter">' + o.reiter.map(function (q) { return '<button type="button" class="' + (q.id === o.an ? 'an' : '') + (q.punkt ? ' hat-punkt' : '') + '" data-r="' + q.id + '">' + (q.sym ? im(q.sym) : '') + '<span>' + q.text + '</span></button>'; }).join('') + '</div>'); b.insertBefore(r, b.children[1]); beim(r, 'button', function (x) { o.wechsel(x.getAttribute('data-r')); }); }
    var inh = b.querySelector('.dw-breite'); fuell(inh, b); if (o.fuss) { var f = el('<div class="dw-bfuss"></div>'); o.fuss(f); b.appendChild(f); } b.querySelector('.dw-binhalt').scrollTop = scroll; W.pause = true; geldZeigen(); return b;
  }

  /* ═════════ Ein Level spielen ═════════ */
  var modus = '', L = null, Z = null, akt = [], lauf = null, kombi = 0, holt = null, ladeE = null, tippLauf = 0;
  function anwenden(z, a) { if (typeof a === 'number') return K.nehmen(L, z, a); if (a === 'L' || a === 'G') { K.extraLoch(z); return true; } if (a === 'M') { K.leeren(L, z); z.ende = K.stand(L, z) || 0; return true; } if (a === 'A') { K.akku(L, z); return true; } return null; }
  function nachspielen() { var z = K.neu(L); for (var i = 0; i < akt.length; i++) if (!anwenden(z, akt[i])) { akt = akt.filter(function (a) { return a === 'G'; }); z = K.neu(L); akt.forEach(function (a) { anwenden(z, a); }); break; } return z; }
  function laden2(an) { clearTimeout(laden2.t); if (ladeE) { ladeE.remove(); ladeE = null; } if (an) laden2.t = setTimeout(function () { ladeE = el('<div class="dw-lade">' + '<div class="dw-werkelt">' + im('foto:w_wurm') + '<svg viewBox="-20 -20 40 40"><circle r="18" fill="#8f5d06"/><circle r="16.4" cy="-.8" fill="#f8bf2b"/><path d="M-11 -8A14 14 0 0 1 5 -13" fill="none" stroke="#fff3c4" stroke-width="2.4" stroke-linecap="round"/><path d="M-3 -10.5h6v7.5h7.5v6H3v7.5h-6v-7.5h-7.5v-6H-3z" fill="#8f5d06"/></svg></div><span>Wird zusammengeschraubt …</span></div>'); root.appendChild(ladeE); }, 220); }
  /* o = { n } oder { n, frei, art: 'frei'|'tag' } */
  function beginne(o, alteZuege) {
    if (holt) holt.weg = true; if (startbild) { startbild.zu(true); startbild = null; } blattZu(true); karteZu(); blase(); laden2(true); modus = 'laedt';
    holt = K.hole(o.n, o.frei || null, function (LL) {
      if (tot) return; holt = null; laden2(false); L = LL; lauf = o; var fehl = S.fehl[schluessel()] || 0; akt = alteZuege ? alteZuege.slice() : fehl >= 3 ? ['G'] : []; modus = 'spiel'; kombi = 0; W.feldFest = null; W.vorschauAn = S.ein.vor !== false;
      root.classList.remove('ist-ruhe'); kopf.hidden = leiste.hidden = false; masse(); Z = nachspielen(); W.ladeLevel(L, Z); if (Z.ende === 'sieg') { akt = []; Z = K.neu(L); W.ladeLevel(L, Z); } merkLauf(); kopfMalen(); leisteMalen(); seiteMalen(); geldZeigen();
      var neu = !alteZuege || !alteZuege.length; if (neu) auftakt(); else if (Z.ende === 'voll') verloren();
      setTimeout(function () { if (!tot && modus !== 'laedt') K.vorbauen(!lauf.frei && lauf.n === S.level ? S.level + 1 : S.level); }, 1500);
    });
  }
  function schluessel() { return lauf.frei ? lauf.art : String(lauf.n); }
  function merkLauf() { S.lauf = { f: FASSUNG, n: lauf.n, frei: lauf.frei || null, art: lauf.art || '', akt: akt }; sichern(); }
  function spiele(n) { beginne({ n: n }); }
  function weiterspielen() { var l = S.lauf; if (l && l.f === FASSUNG && l.n && l.akt && l.akt.some(function (a) { return a !== 'G'; })) beginne({ n: l.n, frei: l.frei, art: l.art }, l.akt); else spiele(S.level); }
  function ohneHelfer() { return !akt.some(function (a) { return a === 'L' || a === 'M' || a === 'A' || a === 'T'; }); }
  function geraetName() { return L.motiv ? K.MOTIVE[L.motiv][0] : L.geraet ? SW.PLAENE[L.geraet].name : ''; }
  function titelText() { return lauf.art === 'tag' ? 'Tagesgerät' : lauf.frei ? 'Freies Schrauben' : 'Level ' + lauf.n; }
  function kopfMalen() { var s = kopf.children[1], boss = !!L.boss; s.classList.toggle('ist-boss', boss); s.querySelector('b').textContent = boss ? SW.PLAENE[L.geraet].name : titelText(); namePasst(); balken(); }
  /* Name oben: wird kleiner oder zweizeilig, statt abgeschnitten zu werden */
  function namePasst() { var b = kopf.children[1].querySelector('b'); b.style.fontSize = ''; b.classList.remove('ist-zwei'); var da = b.clientWidth, will = b.scrollWidth; if (!da || will <= da) return; var g = parseFloat(getComputedStyle(b).fontSize) * da / will * 0.98; if (g < 13 && /\s/.test(b.textContent)) { b.classList.add('ist-zwei'); b.style.fontSize = '13px'; will = b.scrollWidth; if (will > b.clientWidth) b.style.fontSize = Math.max(10, 13 * b.clientWidth / will * 0.98) + 'px'; } else b.style.fontSize = Math.max(10, g) + 'px'; }
  function balken() { var g = L.schr.length, p = Z.uebrig / g; kopf.querySelector('.dw-balken i').style.width = (L.boss ? p : 1 - p) * 100 + '%'; }
  function schwere() { var p = L.sollPech; return L.boss ? ['Endgegner', '#c22c1b'] : p < 0.16 ? ['Leicht', '#2f9a3a'] : p < 0.34 ? ['Mittel', '#2a76dc'] : p < 0.52 ? ['Knifflig', '#b06a08'] : ['Harte Nuss', '#8a2fc0']; }
  /* Wie wehrt sich welcher Endgegner? karte = beim ersten Mal erklärt, gleich = Ankündigung einen Zug vorher */
  var WEHRT = {
    bohrbulle: ['Er spannt alle paar Züge ein ganzes Teil fest. Nach drei Zügen lässt er es los.', 'Gleich spannt er das markierte Teil fest!', 'Schraub ihm das Teil vorher ab, dann greift er ins Leere.'],
    uhu: ['Er hält für ein Teil einfach die Zeit an. Nach drei Zügen tickt sie weiter.', 'Gleich hält er für das markierte Teil die Zeit an!', 'Schraub ihm das Teil vorher ab, dann verpasst er es.'],
    eisenfaust: ['Er haut dir eine Kiste zu. Nach drei Zügen geht sie wieder auf.', 'Gleich haut er die markierte Kiste zu!', 'Mach die Kiste vorher voll, dann haut er daneben.'],
    krabbe: ['Sie klemmt dir eine Kiste zu. Nach drei Zügen lässt sie los.', 'Gleich klemmt sie die markierte Kiste zu!', 'Mach die Kiste vorher voll, dann schnappt sie daneben.'],
    spinne: ['Sie spinnt ein Loch in deiner Ablage zu. Nach ein paar Zügen reißt das Netz.', 'Gleich spinnt sie das markierte Loch zu!', 'Leg vorher eine Schraube hinein, dann spinnt sie daneben.'],
    saegehai: ['Er beißt sich in deiner Ablage fest. Nach ein paar Zügen lässt er los.', 'Gleich beißt er ins markierte Loch!', 'Leg vorher eine Schraube hinein, dann beißt er daneben.'],
    drache: ['Sein Feuer macht Schrauben glühend heiß. Dann dürfen sie nur direkt in ihre Kiste, nicht in die Ablage.', 'Gleich speit er Feuer auf die markierte Schraube!', 'Dreh sie vorher heraus, dann pustet er daneben.'],
    golem: ['Seine Glut macht Schrauben glühend heiß. Dann dürfen sie nur direkt in ihre Kiste, nicht in die Ablage.', 'Gleich glüht die markierte Schraube!', 'Dreh sie vorher heraus, dann bleibt alles kühl.'],
    krake: ['Er spritzt Tinte auf Schrauben. Drei Züge lang siehst du ihre Farbe nicht, also merk sie dir.', 'Gleich spritzt er Tinte – merk dir die Farben!', 'Dreh sie vorher heraus, dann spritzt er daneben.'],
    dreiauge: ['Er spuckt Glibber auf Schrauben. Drei Züge lang siehst du ihre Farbe nicht, also merk sie dir.', 'Gleich spuckt er Glibber – merk dir die Farben!', 'Dreh sie vorher heraus, dann spuckt er daneben.'],
    springteufel: ['Er vertauscht die nächsten Kisten in deiner Vorschau. Schau nach jedem Schreck neu hin.', 'Gleich vertauscht er die nächsten zwei Kisten!', 'Mach vorher eine Kiste voll, dann klappt sein Trick nicht.'],
    mammut: ['Es friert alle paar Züge eine Schraube ein. Sie taut von selbst wieder auf.', 'Gleich friert es die markierte Schraube ein!', 'Dreh sie vorher heraus, dann friert nichts ein.']
  }, drohtZ = 0;
  W.drohtFn = function () { if (L && L.boss && modus === 'spiel' && drohtZ++ < 4) toast('⚠️ ' + (WEHRT[L.geraet] || ['', 'Gleich schlägt er zu!'])[1]); };
  W.danebenFn = function (x, y) { if (!L || modus === 'start') return; var g = WK.kistenwert(S) * 2; plus(g); geldZeigen(true); schwebe(x, y, 'Ausgewichen! +' + zahl(g) + im('mutter')); };
  function auftakt() {
    drohtZ = 0;
    var neu = L.info.neu, w = L.info, sch = schwere(), ersteWelt = !lauf.frei && lauf.n > 1 && (lauf.n - 1) % K.JE_WELT === 0 && lauf.n === S.level && !S.gesehen['w' + lauf.n];
    function banner() { var a = el('<div class="dw-auftakt"><b>' + (L.boss ? esc(SW.PLAENE[L.geraet].name) : titelText()) + '</b>' + (geraetName() && !L.boss ? '<small>' + esc(geraetName()) + '</small>' : L.boss ? '<small>' + ({ spinne: 'Schraub sie auseinander!', krabbe: 'Schraub sie auseinander!', mammut: 'Schraub es auseinander!' }[L.geraet] || 'Schraub ihn auseinander!') + '</small>' : '') + '<em style="background:' + sch[1] + '">' + sch[0] + '</em></div>'); if (W.quer) a.style.left = (W.feld.x + W.feld.w / 2) + 'px'; root.appendChild(a); setTimeout(function () { a.remove(); }, 1500); if (akt[0] === 'G') setTimeout(function () { if (modus === 'spiel') toast('🎁 Geschenk vom Wurm: ein Loch mehr in der Ablage'); }, 1600); anleitung(); }
    function neues() { if (neu && !S.gesehen[neu.id]) { S.gesehen[neu.id] = 1; ton.spiel('neu'); karte({ bild: symNeu(neu.id), titel: neu.id === 'boss' ? esc(SW.PLAENE[L.geraet].name) : neu.name, html: '<p>' + (neu.id === 'boss' ? 'Dein erster Endgegner! ' : '') + neu.text + '</p>', knoepfe: [{ text: 'Los geht’s', art: 'gross', fn: banner }] }); } else if (L.boss && L.boss.takt && WEHRT[L.geraet] && !S.gesehen['b_' + L.geraet]) { S.gesehen['b_' + L.geraet] = 1; ton.spiel('neu'); karte({ bild: 'foto:' + L.geraet, titel: `${esc(SW.PLAENE[L.geraet].name)} wehrt sich!`, html: '<p>' + WEHRT[L.geraet][0] + '</p><p><b>Einen Zug vorher siehst du eine Warnung.</b> ' + WEHRT[L.geraet][2] + ' Dafür gibt es Muttern extra!</p>', knoepfe: [{ text: 'Los geht’s', art: 'gross', fn: banner }] }); } else banner(); }
    if (ersteWelt) { S.gesehen['w' + lauf.n] = 1; ton.spiel('gross'); karte({ bild: 'foto:' + (L.geraet || weltGeraet(w.welt)), titel: w.thema.name, html: '<p>' + (w.runde ? 'Runde ' + (w.runde + 1) + ': alte Bekannte, neue Tricks.' : 'Eine neue Welt! Neue Geräte, neue Bretter.') + '</p>' + (lauf.n > 1 ? '<p><b>Geschenk:</b> Deine Werkstatt läuft für immer 8 % schneller.</p>' : ''), knoepfe: [{ text: 'Auf geht’s', art: 'gross', fn: neues }] }); } else neues();
  }
  function symNeu(id) { return { motiv: 'bild', boss: 'foto:' + (L && L.geraet || 'krake'), kiste: 'schloss', seil: 'seil' }[id] || 'n_' + id; }
  function weltGeraet(w) { return ['laster', 'ente', 'kaefer', 'schiff', 'wecker', 'riesenrad', 'tempel', 'pinguin', 'burg', 'taucher', 'lok', 'rakete'][w % 12]; }
  /* Die ersten Level erklären sich selbst */
  function anleitung() {
    if (lauf.frei) return; var n = lauf.n, z = akt.length;
    if (n === 1 && z < 4) { if (z === 0) blase('Tippe auf eine Schraube, die frei liegt. Sie fliegt in die Kiste mit ihrer Farbe!'); else if (z === 1) blase('Super! <b>Drei gleiche</b> machen eine Kiste voll.'); else if (z === 3) blase('', true); var g = besteFreie(); if (g >= 0) W.hinweis(g, 30); }
    else if (n === 2 && z === 0) { blase('Keine passende Kiste da? Dann wartet die Schraube oben in der <b>Ablage</b> mit den 5 Löchern. Die darf nur nicht voll werden!'); W.ablageZeigen(); }
    else if (n === 3 && z === 0) blase('Ein echtes Gerät! <b>Wische</b>, um es zu drehen – auch hinten sind Schrauben.');
    else if (n === 4 && z === 0) blase('Oben rechts siehst du, welche Kisten <b>als Nächstes</b> kommen. Schau voraus!');
    else if (n === 5 && z === 0) blase('Verdreht? <b>Zurück</b> geht immer und kostet nichts.');
    else if (z > 0 && blaseE && n !== 1) blase('', true);
  }
  function besteFreie() { var b = -1; for (var i = 0; i < L.schr.length; i++) if (K.frei(L, Z, i) && K.kisteFuer(Z, K.fb(L, Z, i)) >= 0) { b = i; break; } return b; }
  var WARUM = { zu: 'Da liegt noch etwas drüber', eis: 'Eingefroren – taut beim Weiterschrauben auf', schild: 'Wird festgehalten – nach ein paar Zügen ist es wieder frei', schloss: 'Verschlossen – erst die Schraube mit dem 🔑', klappe: 'Klappe zu – nach dem nächsten Zug ist sie offen', zahl: 'Erst die kleinere Zahl', paar: 'Angekettet – der Partner steckt noch fest', turm: 'Erst die obere Schraube', rost: 'Festgerostet – erst eine andere Schraube vom selben Teil', heiss: 'Zu heiß für die Ablage – erst wenn ihre Kiste da ist' };
  function dreh(i) {
    if (modus !== 'spiel' || Z.ende || karteOffen || blattOffen) return; var was = K.warum(L, Z, i);
    if (was || !K.passt(L, Z, i)) { W.nein(i, L, Z, was); ton.spiel('nein'); ton.ruck('nein'); toast(WARUM[was] || 'Dafür ist in der Ablage kein Platz mehr', { einmal: 1 }); return; }
    var ev = []; if (!K.nehmen(L, Z, i, ev)) return; akt.push(i); var inKiste = ev[0].k >= 0; if (!inKiste) kombi = 0; var r = W.spieleZug(ev, L, Z, { serie: kombi }); if (inKiste) kombi++; nachZug(ev, r);
  }
  function nachZug(ev, r) {
    var geld = 0, voll = 0, g = 0; tippLauf++; ev.forEach(function (e) { if (e.e === 'raus') { geld += WK.handwert(S); S.stat.schrauben++; WK.fort(S, 'schrauben', 1); if (L.schr[e.i].gold) { g++; WK.fort(S, 'gold', 1); } } else if (e.e === 'voll') { geld += WK.kistenwert(S); voll++; S.stat.kisten++; WK.fort(S, 'kisten', 1, e.c); } });
    if (g) geld += g * WK.handwert(S) * 15; plus(geld); balken(); geldZeigen(); leisteMalen(); anleitung(); merkLauf(); if (seite.hidden === false) seiteMalen();
    if (Z.ende === 'sieg') { modus = 'ende'; blase(); gewonnen(r.dauer); } else if (Z.ende === 'voll') { modus = 'ende'; W.nach(r.dauer + 0.35, function () { modus = 'spiel'; verloren(); }); } else if (r.frei === 1) W.nach(0.5, function () { ton.spiel('knapp'); });
  }
  W.kisteFn = function (x, y) { if (modus !== 'start' && L) { schwebe(x, y, '+' + zahl(WK.kistenwert(S)) + im('mutter')); geldZeigen(true); if (L.boss && Z.uebrig > 0) W.treff(); } };
  W.goldFn = function (x, y) { schwebe(x, y, '+' + zahl(WK.handwert(S) * 15) + im('mutter')); geldZeigen(true); };

  /* ── Helfer ── */
  function leisteMalen() {
    HELF.forEach(function (x) { var alt = x.b.querySelector('i'), neu = null; if (x.id in S.helf) { var n = S.helf[x.id]; neu = n > 0 ? '<i>' + n + '</i>' : '<i class="ist-preis">' + im('mutter') + zahl(WK.helferPreis(S)) + '</i>'; } if (alt) alt.remove(); if (neu) x.b.appendChild(el(neu)); });
    var leerA = !Z || Z.abl.every(function (a) { return a < 0; }); HELF[0].b.classList.toggle('ist-aus', !akt.some(function (a) { return a !== 'G'; })); HELF[2].b.classList.toggle('ist-aus', leerA); HELF[1].b.classList.toggle('ist-aus', !!Z && Z.abl.length >= 8);
  }
  function zahlHelfer(id) { if (S.helf[id] > 0) { S.helf[id]--; return true; } var p = WK.helferPreis(S); if (S.muttern >= p) { S.muttern -= p; geldZeigen(); return true; } ton.spiel('nein'); toast('Dafür fehlen dir noch ' + zahl(p - S.muttern) + ' Muttern'); return false; }
  function helfer(id) {
    if (modus !== 'spiel' || !L) return; karteZu();
    if (id === 'zurueck') return zurueckZug();
    if (id === 'tipp') { if (Z.ende) return; var t0 = tippLauf; setTimeout(function () { if (modus !== 'spiel' || t0 !== tippLauf) return; var t = K.tipp(L, Z); if (t.i >= 0) { if (akt.indexOf('T') < 0) akt.push('T'); ton.spiel('tipp'); W.hinweis(t.i, 4); } }, 20); return; }
    var ev = [], r;
    if (id === 'loch') { if (Z.abl.length >= 8) return toast('Mehr Löcher passen nicht in die Ablage'); if (!zahlHelfer(id)) return; K.extraLoch(Z); akt.push('L'); W.lochDazu(Z); ton.spiel('loch'); }
    else if (id === 'magnet') { if (Z.abl.every(function (a) { return a < 0; })) return toast('Die Ablage ist schon leer'); if (!zahlHelfer(id)) return; K.leeren(L, Z, ev); Z.ende = 0; akt.push('M'); W.ablageLeeren(ev, Z); ton.spiel('leeren'); toast('Die Schrauben kommen von selbst wieder, sobald ihre Kiste da ist', { lang: 3000 }); }
    else if (id === 'akku') { if (!zahlHelfer(id)) return; akt.push('A'); K.akku(L, Z, ev); ton.spiel('akku'); r = W.spieleZug(ev, L, Z, { serie: kombi }); nachZug(ev, r); return; }
    leisteMalen(); merkLauf();
  }
  function zurueckZug() {
    var i = akt.length - 1; while (i >= 0 && (akt[i] === 'T')) i--; if (i < 0 || akt[i] === 'G') return toast('Weiter zurück geht es nicht'); var a = akt[i]; akt.splice(i, 1); if (a === 'L') S.helf.loch++; if (a === 'M') S.helf.magnet++; if (a === 'A') S.helf.akku++;
    Z = nachspielen(); kombi = 0; tippLauf++; modus = 'spiel'; W.abgleich(L, Z); ton.spiel('zurueck'); balken(); leisteMalen(); merkLauf(); if (Z.ende === 'voll') W.nach(0.4, verloren);
  }
  function nochmal() { var k = schluessel(); S.fehl[k] = (S.fehl[k] || 0) + 1; S.serie = 0; beginne(lauf); }

  /* ── Verloren: nie eine Sackgasse ── */
  function verloren() {
    ton.spiel('verloren'); ton.ruck('verloren'); var k = schluessel(), v = S.fehl[k] || 0, p = zahl(WK.helferPreis(S)), hat = function (id) { return S.helf[id] > 0 ? `noch ${S.helf[id]} da` : `kostet ${p} Muttern`; }, kann = function (id) { return S.helf[id] > 0 || S.muttern >= WK.helferPreis(S); };
    karte({ lage: 'unten', titel: 'Die Ablage ist voll!', html: '<p>Kein Problem – such dir etwas aus:</p>', unter: 1, knoepfe: [
      { sym: 'zurueck', text: 'Einen Zug zurück', unter: 'kostet nichts', art: 'blau', fn: zurueckZug }, { sym: 'loch', text: 'Ein Loch mehr', unter: hat('loch'), art: Z.abl.length < 8 ? '' : 'ist-aus', aus: !kann('loch') || Z.abl.length >= 8, fn: function () { helfer('loch'); } }, { sym: 'magnet', text: 'Ablage leeren', unter: hat('magnet'), art: 'gold', aus: !kann('magnet'), fn: function () { helfer('magnet'); } },
      { sym: 'zurueck', text: 'Von vorn', unter: v >= 2 ? 'mit einem Loch geschenkt' : '', art: 'hell', fn: nochmal }, v >= 4 && !lauf.frei && lauf.n === S.level ? { sym: 'flagge', text: 'Level überspringen', art: 'hell', fn: function () { S.level++; S.fehl[k] = 0; sichern(); spiele(S.level); } } : null] });
  }

  /* ── Gewonnen ── */
  function gewonnen(dauer) {
    if (opts.onNext) { try { opts.onNext(); } catch (e) {} }   /* die Seite schaut dann kurz nach einer neuen Fassung */
    if (toastE) { toastE.remove(); toastE = null; clearTimeout(toastT); }      /* eine letzte Warnung des Endgegners gilt jetzt nicht mehr */
    var tag = lauf.art === 'tag', frei = !!lauf.frei, n = lauf.n, info = L.info, mitH = akt.filter(function (a) { return a === 'L' || a === 'M' || a === 'A'; }).length, tipps = akt.indexOf('T') >= 0 ? 1 : 0, st = mitH + tipps === 0 ? 3 : mitH <= 1 ? 2 : 1, alt = S.sterne[n] || 0, erst = !frei && n === S.level, vorT = WK.truhen(S);
    S.serie = frei && !tag ? S.serie : S.serie + 1; S.bestSerie = Math.max(S.bestSerie, S.serie); var geld = tag ? Math.max(WK.siegwert(S, { n: S.level, art: '3d' }, S.serie, true) * 3, 300) : frei ? WK.siegwert(S, { n: Math.min(S.level, 60), art: L.art }, 0, false) : WK.siegwert(S, info, S.serie, erst); plus(geld);
    if (!frei) { if (st > alt) S.sterne[n] = st; if (erst) S.level = n + 1; S.fehl[n] = 0; } S.stat.siege++; S.lauf = null;
    var fig = null; if ((erst || tag) && L.geraet) { S.album[L.geraet] = (S.album[L.geraet] || 0) + 1; fig = { id: L.geraet, n: S.album[L.geraet], name: SW.PLAENE[L.geraet].name, bild: 'foto:' + L.geraet }; S.stat.geraete++; } if (erst && L.motiv) { S.bilder[L.motiv] = (S.bilder[L.motiv] || 0) + 1; fig = { id: L.motiv, n: S.bilder[L.motiv], name: K.MOTIVE[L.motiv][0], src: W.bildchen(L.motiv, 112) }; }
    if (L.geraet) WK.fort(S, 'geraet', 1); if (L.motiv) WK.fort(S, 'bild', 1); if (L.boss) { WK.fort(S, 'boss', 1); S.stat.bosse++; } if (st === 3) WK.fort(S, 'ohne', 1); WK.fort(S, 'serie', S.serie);
    var helf = null; if (L.boss && erst) helf = WK.helferPlus(S, 3 + WK.perk(S, 'gurt')); if (tag) { helf = WK.helferPlus(S, 3 + WK.perk(S, 'gurt')); var g = heute(-1); S.tag.kette = S.tag.d === g ? S.tag.kette + 1 : 1; S.tag.best = Math.max(S.tag.best, S.tag.kette); S.tag.d = heute(0); }
    sichern(true); var bauD = 0; W.nach(Math.max(0.2, dauer - 0.15), function () {
      if (modus !== 'ende') return; modus = 'sieg'; root.classList.add('ist-ruhe'); kopf.hidden = leiste.hidden = seite.hidden = true; W.ohneHud = true; ton.spiel(L.boss ? 'gross' : 'sieg'); ton.ruck('sieg'); W.konfetti(L.boss ? 170 : 110); siegKarte({ st: st, geld: geld, fig: fig, helf: helf, truhe: WK.truhen(S) > vorT, tag: tag, frei: frei }); masse(); bauD = W.zusammenbau();
    });
  }
  function helfText(h) { var s = { loch: 'loch', magnet: 'magnet', akku: 'foto:w_akku' }; return Object.keys(h || {}).map(function (k) { return '<span>' + im(s[k]) + '+' + h[k] + '</span>'; }).join(''); }
  function editionZeile(f) { var e = WK.edition(f.n), na = WK.EDITION[e]; return '<div class="dw-fortz"><img src="' + (f.src || sy(f.bild)) + '" alt=""><div>' + (f.n === 1 ? `${esc(f.name)} – neu in der Sammlung!` : f.n === WK.EDITION[e - 1].ab ? `${esc(f.name)} gibt es jetzt in ${WK.EDITION[e - 1].name}!` : esc(f.name)) + (na ? '<span class="dw-leist"><i style="width:' + (100 * f.n / na.ab) + '%"></i></span><small>' + f.n + ' von ' + na.ab + ' bis ' + na.name + '</small>' : '<br><small>Alles gesammelt ✓</small>') + '</div></div>'; }
  function siegKarte(o) {
    var s = ''; for (var i = 0; i < 3; i++) s += '<img src="' + sy(i < o.st ? 'stern' : 'sternleer') + '" alt="" class="' + (i < o.st ? 'da' : '') + '" style="animation-delay:' + (0.25 + i * 0.2) + 's">'; var naechst = K.levelInfo(S.level), wa = naechst.boss ? 'Endgegner!' : naechst.motiv ? 'Bilder-Brett' : naechst.geraet ? SW.PLAENE[naechst.geraet].name : '2D-Brett', tr = WK.sterne(S) % WK.TRUHE;
    var html = '<div class="dw-lohn"><span>' + im('mutter') + '+' + zahl(o.geld) + '</span>' + (S.serie > 1 && !o.frei ? '<span>' + im('flamme') + S.serie + '<small>in Folge</small></span>' : '') + helfText(o.helf) + '</div>' + (o.fig ? editionZeile(o.fig) : '') + (!o.frei ? '<div class="dw-fortz">' + im('foto:truhe') + '<div>' + (WK.truhen(S) > 0 ? 'Sternen-Truhe ist offen!' : 'Sternen-Truhe<span class="dw-leist gruen"><i style="width:' + 100 * tr / WK.TRUHE + '%"></i></span>') + '</div></div>' : '');
    karte({ lage: 'unten', oben: o.frei && !o.tag ? '' : '<div class="dw-sterne">' + s + '</div>', titel: L.boss ? `${esc(SW.PLAENE[L.geraet].name)} ist besiegt!` : o.tag ? 'Tagesgerät geschafft! ' + (S.tag.kette > 1 ? S.tag.kette + ' Tage in Folge' : '') : ['Geschafft!', 'Gut geschraubt!', 'Perfekt geschraubt!'][o.st - 1], html: html, unter: 1, neben: 1, knoepfe: [
      { text: o.frei ? 'Weiter im Spiel' : 'Weiter', unter: 'Level ' + S.level + ' · ' + wa, art: 'gross', fn: function () { spiele(S.level); } },
      { ziel: '.neben', sym: 'hammer', text: 'Werkstatt', art: 'hell', punkt: kannKaufen(), bleibt: 1, fn: function () { blattWerkstatt(); } }, WK.truhen(S) > 0 ? { ziel: '.neben', sym: 'foto:truhe', text: 'Truhe', art: 'gold', punkt: 1, bleibt: 1, fn: function () { blattAuftraege(); } } : { ziel: '.neben', sym: 'flagge', text: 'Level', art: 'hell', bleibt: 1, fn: function () { blattLevel(); } }] });
    for (i = 0; i < o.st; i++) (function (i) { setTimeout(function () { if (modus === 'sieg') ton.spiel('stern', i); }, 420 + i * 200); })(i);
  }
  function kannKaufen() { var b = WK.bester(S); return !!b && b.preis <= S.muttern && S.level > 1; }

  /* ═════════ Seitenfeld (nur am PC / breit): laufende Aufträge ═════════ */
  function auftragZeile(a) { return '<div class="z">' + im(WK.AUFTRAG[a.t].sym) + '<span>' + WK.AUFTRAG[a.t].text(a) + (a.n >= a.z ? '<br><b style="color:#9cf07a">✓ Geschafft – hier abholen</b>' : '<span class="dw-leist gruen"><i style="width:' + 100 * a.n / a.z + '%"></i></span>') + '</span></div>'; }
  function seiteMalen() { var m = W.pultMass; if (!W.quer || !m || modus !== 'spiel' || hoch - (m[1] + m[3]) < 210) { seite.hidden = true; return; } WK.auftraegeFuellen(S); seite.hidden = false; seite.style.top = (m[1] + m[3] + 10) + 'px'; seite.style.width = m[2] + 'px'; seite.innerHTML = '<h4>Deine Aufträge</h4>' + S.auftr.map(auftragZeile).join(''); }

  /* ═════════ Pause-Karte ═════════ */
  function pause() {
    if (modus !== 'spiel') return; karte({ titel: titelText(), html: `<p>${esc(geraetName() || L.info.thema.name)} · ${Z.uebrig === 1 ? 'noch 1 Schraube' : `noch ${Z.uebrig} Schrauben`}</p>`, unter: 1, knoepfe: [{ text: 'Weiterspielen', art: 'gross' }, { sym: 'zurueck', text: 'Von vorn anfangen', art: 'hell', fn: function () { if (akt.some(function (a) { return typeof a === 'number'; })) nochmal(); } }, { sym: 'flagge', text: 'Level wählen', art: 'hell', fn: function () { blattLevel(); } }, { sym: 'hammer', text: 'Werkstatt', art: 'hell', punkt: kannKaufen(), fn: function () { blattWerkstatt(); } }, { sym: 'zahnrad', text: 'Einstellungen', art: 'hell', fn: function () { blattEin(); } }, { sym: 'haus', text: 'Startseite', art: 'hell', fn: zumStart }] });
  }

  /* ═════════ Level-Wahl ═════════ */
  var weltAuf = {};
  function blattLevel() {
    var jetzt = Math.floor((S.level - 1) / K.JE_WELT); if (weltAuf[jetzt] == null) weltAuf[jetzt] = true;
    var b = blatt('Level wählen', function (inh) {
      var h = '<p class="dw-hin">Alles, was du schon erreicht hast, kannst du jederzeit nochmal spielen.</p>';
      for (var w = Math.max(jetzt + 1, 11); w >= 0; w--) {
        var t = K.WELTEN[w % 12], th = SW.THEMEN[t.id], zu = w > jetzt, ab = w * K.JE_WELT + 1, st = 0, i; for (i = 0; i < 20; i++) st += S.sterne[ab + i] || 0;
        h += '<div class="dw-welt" data-w="' + w + '"><button type="button" class="dw-wkopf" style="--w1:' + th.b[0] + ';--w2:' + th.w[0] + '">' + im(zu ? 'schloss' : 'foto:' + weltGeraet(w)) + '<b>' + t.name + (w >= 12 ? ' ' + (Math.floor(w / 12) + 1) : '') + '</b><small>' + (zu ? 'Ab Level ' + ab : 'Level ' + ab + '–' + (ab + 19) + ' &nbsp;' + im('stern') + st + ' / 60') + '</small></button>';
        if (!zu && weltAuf[w]) { h += '<div class="dw-level">'; for (i = 0; i < 20; i++) { var n = ab + i, q = K.levelInfo(n), off = n <= S.level, s = S.sterne[n] || 0, art = q.boss ? 'foto:' + q.geraet : q.motiv ? 'bild' : q.geraet ? 'wuerfel3' : ''; h += '<button type="button" class="dw-lv' + (!off ? ' zu' : n === S.level ? ' jetzt' : '') + '" data-n="' + n + '" title="' + (q.geraet ? esc(SW.PLAENE[q.geraet].name) : q.motiv ? 'Bilder-Brett' : 'Brett') + '">' + n + (off && n < S.level ? '<span class="st">' + [0, 1, 2].map(function (z) { return im(z < s ? 'stern' : 'sternleer'); }).join('') + '</span>' : '') + (art === 'wuerfel3' ? '<img class="art" src="' + sy('wuerfel3') + '" alt="">' : art ? '<img class="art" src="' + sy(art) + '" alt="">' : '') + '</button>'; } h += '</div>'; }
        h += '</div>';
      }
      inh.innerHTML = h; beim(inh, '.dw-wkopf', function (k) { var w = +k.parentNode.getAttribute('data-w'); if (w > jetzt) return toast('Diese Welt öffnet sich ab Level ' + (w * 20 + 1)); weltAuf[w] = !weltAuf[w]; blattLevel(); });
      beim(inh, '.dw-lv', function (k) { var n = +k.getAttribute('data-n'); if (n > S.level) return toast(`Level ${n} kommt noch – schaff erst Level ${S.level}`); spiele(n); });
    });
    if (!b.gescrollt) { b.gescrollt = 1; var j = b.querySelector('.dw-lv.jetzt'); if (j && !blattLevel.war) { var r = j.getBoundingClientRect(), c = b.querySelector('.dw-binhalt'); c.scrollTop += r.top - c.getBoundingClientRect().top - c.clientHeight / 2; } blattLevel.war = 1; b.zu = function () { blattLevel.war = 0; }; }
  }

  /* ═════════ Werkstatt ═════════ */
  var reiterW = 'm', kaufMal = 1;
  function blattWerkstatt(r) {
    if (r) reiterW = r; verdiene(); var br = WK.briefe(S), b, zeilen = [];
    var fuss = reiterW !== 'm' ? null : function (f) { f.appendChild(el('<div class="dw-mal">' + [[1, '1×'], [10, '10×'], ['max', 'Max']].map(function (q) { return '<button type="button" data-m="' + q[0] + '" class="' + (kaufMal === q[0] ? 'an' : '') + '">' + q[1] + '</button>'; }).join('') + '</div>')); beim(f, '[data-m]', function (x) { var m = x.getAttribute('data-m'); kaufMal = m === 'max' ? 'max' : +m; blattWerkstatt(); }); var k = el('<button type="button" class="dw-k gold" style="flex:1" data-best>' + im('birne') + '<span>Bester Kauf<small></small></span></button>'); k.addEventListener('click', function () { var x = WK.bester(S); if (!x || x.preis > S.muttern) { ton.spiel('nein'); toast(`Noch ${dauer((x.preis - S.muttern) / Math.max(0.1, WK.eink(S)))} sparen – oder ein Level spielen`); return; } kaufen(x.i, x.n); }); f.appendChild(k); };
    b = blatt('Werkstatt', function (inh) {
      if (reiterW === 'm') {
        inh.innerHTML = '<div class="dw-verd">' + im('mutter') + '<div><b data-eink></b><small data-boni></small></div></div><div class="dw-raster"></div>'; var ra = inh.querySelector('.dw-raster'), gezeigt = 0;
        WK.MASCHINEN.forEach(function (m, i) {
          var off = WK.offen(S, i); if (!off && gezeigt++ > 0) return; var e = el('<div class="dw-stueck dw-masch' + (off ? '' : ' ist-zu') + '"><div class="mb">' + (off ? im('foto:' + m.id) : '<img src="' + W.foto(m.id, 112, { dunkel: 1 }) + '" alt="">') + (off ? '<i></i>' : '') + '</div><div class="mt"><b>' + (off ? m.name : 'Noch geheim') + '</b><span></span>' + (off ? '<span class="dw-leist"><i></i></span>' : '') + '</div>' + (off ? '<button type="button" class="dw-k dw-kauf"><em></em><span>' + im('mutter') + '<u style="text-decoration:none"></u></span></button>' : '') + '</div>'); ra.appendChild(e);
          if (!off) { e.querySelector('.mt span').textContent = `Bau erst ${WK.MASCHINEN[i - 1].name} auf Stufe 5 aus`; return; } zeilen.push({ i: i, e: e }); var kb = e.querySelector('.dw-kauf'); kb.addEventListener('click', function () { var n = WK.anzahl(S, i, kaufMal); if (WK.preis(S, i, n) > S.muttern) { ton.spiel('nein'); toast('Dafür fehlen noch ' + zahl(WK.preis(S, i, n) - S.muttern) + ' Muttern'); return; } kaufen(i, n); });
        });
      } else if (reiterW === 'h') {
        inh.innerHTML = '<p class="dw-hin">Helfer bekommst du auch aus Truhen, Aufträgen und von Endgegnern.</p><div class="dw-raster"></div>'; [['loch', 'loch', 'Ein Loch mehr', 'Vergrößert die Ablage um einen Platz'], ['magnet', 'magnet', 'Ablage leeren', 'Holt alle wartenden Schrauben weg, bis ihre Kiste kommt'], ['akku', 'foto:w_akku', 'Akkuschrauber', 'Macht die vollste Kiste sofort fertig']].forEach(function (q) {
          var p = WK.helferPreis(S), e = el('<div class="dw-stueck dw-masch"><div class="mb">' + im(q[1]) + '<i>' + S.helf[q[0]] + '</i></div><div class="mt"><b>' + q[2] + '</b><span>' + q[3] + '</span></div><button type="button" class="dw-k dw-kauf' + (S.muttern < p ? ' ist-aus' : '') + '"><em>Kaufen</em><span>' + im('mutter') + zahl(p) + '</span></button></div>'); inh.querySelector('.dw-raster').appendChild(e);
          e.querySelector('button').addEventListener('click', function () { if (S.muttern < p) { ton.spiel('nein'); return toast('Dafür fehlen noch ' + zahl(p - S.muttern) + ' Muttern'); } S.muttern -= p; S.helf[q[0]]++; ton.spiel('kauf'); sichern(); if (L) leisteMalen(); blattWerkstatt(); }); });
      } else {
        var ok = br >= 3; inh.innerHTML = '<div class="dw-stueck" style="padding:14px 15px 16px;text-align:center;margin-bottom:14px"><div style="display:flex;align-items:center;gap:12px;text-align:left"><img src="' + sy('orden') + '" style="width:84px;height:84px" alt=""><div><b style="font:400 21px/1.1 \'SpielSchrift\',sans-serif;color:#7a430f">Große Überholung</b><div style="font-size:14.5px;font-weight:700;margin-top:4px">Maschinen und Muttern fangen neu an. Dafür gibt es <b>Meisterbriefe</b>: jeder macht alles für immer 2 % schneller, und du kaufst damit Meister-Werkzeug. Level, Sterne und Sammlung bleiben.</div></div></div><button type="button" class="dw-k ' + (ok ? 'gold' : 'ist-aus') + '" style="width:100%;margin-top:13px">' + im('orden') + '<span>' + (ok ? 'Überholen: +' + br + ' Meisterbriefe' : 'Noch etwas weiter ausbauen') + '<small>' + (ok ? 'Warten lohnt sich auch – es werden immer mehr' : 'Ab 3 Meisterbriefen möglich – jetzt ' + br) + '</small></span></button></div><h3 class="dw-h3">Meister-Werkzeug · ' + im2('orden') + ' ' + zahl(S.meister.frei || 0) + ' übrig</h3><div class="dw-raster"></div>';
        klick(inh.querySelector('.dw-k'), function () { if (!ok) return toast('Deine Werkstatt muss noch mehr verdienen'); karte({ bild: 'orden', titel: 'Wirklich überholen?', html: '<p>Maschinen und Muttern fangen neu an.<br>Du bekommst <b>' + WK.briefe(S) + ' Meisterbriefe</b>.</p>', knoepfe: [{ text: 'Lieber nicht', art: 'hell' }, { text: 'Ja, überholen', art: 'gold', fn: function () { var n = WK.ueberholen(S); ton.spiel('gross'); sichern(true); blattWerkstatt('b'); toast('+' + n + ' Meisterbriefe! Such dir Werkzeug aus.', { lang: 3500 }); } }] }); });
        WK.MEISTER.forEach(function (m, i) { var l = WK.perk(S, m.id), p = WK.perkPreis(S, i), voll = m.max && l >= m.max, kann = !voll && p <= (S.meister.frei || 0), e = el('<div class="dw-stueck dw-masch"><div class="mb">' + im(m.sym) + '<i>' + l + '</i></div><div class="mt"><b>' + m.name + '</b><span>' + m.text + '<br>' + m.zeig(l) + (voll ? '' : ' → ' + m.zeig(l + 1)) + '</span></div><button type="button" class="dw-k dw-kauf ' + (kann ? 'gold' : 'ist-aus') + '"><em>' + (voll ? 'Fertig' : 'Ausbauen') + '</em>' + (voll ? '' : '<span>' + im('orden') + zahl(p) + '</span>') + '</button></div>'); inh.querySelector('.dw-raster').appendChild(e); e.querySelector('button').addEventListener('click', function () { if (!WK.perkKauf(S, i)) { ton.spiel('nein'); return toast(voll ? 'Schon ganz ausgebaut' : 'Dafür fehlen dir Meisterbriefe'); } ton.spiel('kauf'); sichern(); blattWerkstatt(); }); });
      }
    }, { an: reiterW, reiter: [{ id: 'm', sym: 'hammer', text: 'Maschinen' }, { id: 'h', sym: 'magnet', text: 'Helfer' }, { id: 'b', sym: 'orden', text: 'Meister', punkt: perkDa() }], wechsel: function (x) { blattWerkstatt(x); }, fuss: fuss, geld: 1 });
    function kaufen(i, n) { var l = S.masch[i], v = WK.meilen(l), neuOff = WK.MASCHINEN.map(function (_, q) { return WK.offen(S, q); }).join(); if (!WK.kaufe(S, i, n)) return; WK.fort(S, 'ausbau', n); ton.spiel(WK.meilen(S.masch[i]) > v ? 'gross' : 'kauf'); ton.ruck('klack'); sichern(); if (WK.meilen(S.masch[i]) > v) toast(`${WK.MASCHINEN[i].name} Stufe ${WK.naechste(l)}: doppelt so schnell!`); if (neuOff !== WK.MASCHINEN.map(function (_, q) { return WK.offen(S, q); }).join()) blattWerkstatt(); else b.tick(); geldZeigen(); }
    b.tick = function () {
      if (reiterW !== 'm') return; var bo = WK.boni(S), f = WK.faktor(S), be = WK.bester(S); b.querySelector('[data-eink]').textContent = '+' + zahl(WK.eink(S)) + ' / Sek.'; b.querySelector('[data-boni]').textContent = 'Sterne +' + zahl(Math.round(bo.sterne * 100)) + ' %' + (bo.welten ? ' · Welten +' + zahl(Math.round(bo.welten * 100)) + ' %' : '') + ' · Sammlung +' + Math.round(bo.album * 100) + ' %' + (bo.briefe ? ' · Meister +' + zahl(Math.round(bo.briefe * 100)) + ' %' : '');
      zeilen.forEach(function (z) { var i = z.i, l = S.masch[i], n = WK.anzahl(S, i, kaufMal), p = WK.preis(S, i, n), e = z.e, kb = e.querySelector('.dw-kauf'); e.querySelector('.mb i').textContent = l; e.querySelector('.mt span').textContent = l ? '+' + zahl(WK.einkRoh(i, l) * f) + ' / Sek.' : 'bringt ' + zahl(WK.einkRoh(i, 1) * f) + ' / Sek.'; e.querySelector('.dw-leist i').style.width = 100 * (l - WK.vorige(l)) / (WK.naechste(l) - WK.vorige(l)) + '%'; e.querySelector('.dw-leist').title = `Ab Stufe ${WK.naechste(l)} doppelt so schnell`; kb.querySelector('em').textContent = n + '× ausbauen'; kb.querySelector('u').textContent = zahl(p); kb.classList.toggle('ist-aus', p > S.muttern); e.classList.toggle('ist-best', !!be && be.i === i); });
      var bk = b.querySelector('[data-best]'); if (bk && be) { bk.querySelector('small').textContent = be.n + '× ' + WK.MASCHINEN[be.i].name + ' · ' + zahl(be.preis); bk.classList.toggle('ist-aus', be.preis > S.muttern); }
    }; if (reiterW === 'm') b.tick();
  }
  function im2(n) { return '<img src="' + sy(n) + '" alt="" style="display:inline-block;width:26px;height:26px;vertical-align:-6px">'; }
  function dauer(s) { return s < 90 ? Math.max(1, Math.round(s)) + ' Sek.' : s < 5400 ? Math.round(s / 60) + ' Min.' : Math.round(s / 3600) + ' Std.'; }
  function perkDa() { return WK.MEISTER.some(function (m, i) { return WK.perkPreis(S, i) <= (S.meister.frei || 0) && !(m.max && WK.perk(S, m.id) >= m.max); }) || (WK.briefe(S) >= 3 && WK.briefe(S) >= (S.meister.ges || 0)); }

  /* ═════════ Sammlung ═════════ */
  var reiterS = 'g';
  function blattSammlung(r) {
    if (r) reiterS = r; var gl = K.geraeteListe(0), bl = K.geraeteListe(1), mo = Object.keys(K.MOTIVE); function da(l, o) { return l.filter(function (k) { return o[k]; }).length; }
    blatt('Sammlung', function (inh) {
      var liste = reiterS === 'g' ? gl : reiterS === 'b' ? bl : mo, quelle = reiterS === 'm' ? S.bilder : S.album; inh.innerHTML = '<p class="dw-hin">' + (reiterS === 'm' ? 'Jedes abgeschraubte Bilder-Brett landet hier.' : 'Jedes zerlegte Gerät kommt in die Sammlung und macht deine Werkstatt schneller (jetzt +' + Math.round(WK.boni(S).album * 100) + ' %).') + '</p><div class="dw-samm"></div>'; var ra = inh.querySelector('.dw-samm'), i = 0;
      (function weiter() { if (!ra.isConnected && i) return; var t0 = Date.now(); while (i < liste.length && Date.now() - t0 < 30) { var id = liste[i++], n = quelle[id] || 0, e = WK.edition(n), me = e > 1 ? WK.EDITION[e - 1].metall : '', src = reiterS === 'm' ? W.bildchen(id, 118, { dunkel: !n, metall: me }) : n ? W.foto(id, 118, me ? { metall: me } : null) : W.foto(id, 118, { dunkel: 1 }); ra.appendChild(figur(id, n, e, src)); } if (i < liste.length) setTimeout(weiter, 0); })();
    }, { an: reiterS, reiter: [{ id: 'g', sym: 'foto:rakete', text: da(gl, S.album) + ' / ' + gl.length }, { id: 'm', sym: 'bild', text: da(mo, S.bilder) + ' / ' + mo.length }, { id: 'b', sym: 'foto:krake', text: da(bl, S.album) + ' / ' + bl.length }], wechsel: function (x) { blattSammlung(x); } });
    function figur(id, n, e, src) { var name = reiterS === 'm' ? K.MOTIVE[id][0] : SW.PLAENE[id].name, f = el('<button type="button" class="dw-fig' + (n ? '' : ' zu') + '"><img class="f" src="' + src + '" alt=""><b>' + (n ? esc(name) : '???') + '</b><span class="ed">' + [1, 2, 3].map(function (q) { return '<i class="' + (e >= q ? 'e' + q : '') + '"></i>'; }).join('') + '</span></button>'); klick(f, function () { if (!n) return toast('Noch nicht gefunden – weiterschrauben!'); if (reiterS === 'm') return toast(esc(name) + ': ' + n + '× abgeschraubt'); anschauen(id, e); }); return f; }
  }
  function anschauen(id, e) {
    var vorher = modus, n = S.album[id] || 0; blattOffen.remove(); blattOffen = null; W.pause = false; modus = 'schau'; root.classList.add('ist-ruhe'); kopf.hidden = leiste.hidden = seite.hidden = true; if (startbild) startbild.el.style.display = 'none'; if (karteOffen) karteOffen.style.display = 'none';
    var s = el('<div class="dw-schau"><div class="dw-bkopf"><button type="button" class="dw-zurueck">' + im('zurueck') + 'Zurück</button><div class="dw-schild"><b>' + esc(SW.PLAENE[id].name) + '</b></div></div><div class="unten"><div class="dw-wahl"></div><p class="dw-hin" style="margin:11px 0 0">' + (e < 3 ? `Noch ${WK.EDITION[e].ab - n}× zerlegen bis ${WK.EDITION[e].name}` : 'Alle drei Ausführungen gesammelt!') + '<br>Zum Drehen wischen</p></div></div>'); root.appendChild(s); schauE = s;
    function zeig(q) { var ed = WK.EDITION[q - 1]; schauFeld(); W.zeigeGeraet(id, { thema: 'werkstatt', metall: ed.metall || '', auto: 0.35 }); clearTimeout(zeig.t); zeig.t = setTimeout(function () { W.auto = 0; }, 20000); [].forEach.call(s.querySelectorAll('.dw-wahl button'), function (b, i) { b.classList.toggle('an', i === q - 1); }); }
    WK.EDITION.forEach(function (ed, i) { var hat = e > i, b = el('<button type="button"><span>' + (hat ? ed.name : '🔒 ' + ed.name) + '</span><small>+' + Math.round(ed.plus * 100) + ' % Tempo</small></button>'); klick(b, function () { if (hat) zeig(i + 1); else toast(`${ed.name} gibt es ab ${ed.ab}× zerlegt`); }); s.querySelector('.dw-wahl').appendChild(b); });
    schauZu = function () { s.remove(); schauE = null; schauZu = null; clearTimeout(zeig.t); W.auto = 0; W.feldFest = null; if (karteOffen) karteOffen.style.display = ''; if (startbild) startbild.el.style.display = ''; modus = vorher; if (vorher === 'start') startGeraet(); else if (L) { if (vorher === 'spiel') { root.classList.remove('ist-ruhe'); kopf.hidden = leiste.hidden = false; } W.ladeLevel(L, vorher === 'sieg' ? K.neu(L) : Z, { still: 1 }); if (vorher === 'sieg') { W.ohneHud = true; } masse(); } blattSammlung(); };
    klick(s.querySelector('.dw-zurueck'), function () { schauZu(); }); zeig(Math.max(1, e));
  }
  var schauE = null, schauZu = null;

  /* ═════════ Aufträge, Sternen-Truhe ═════════ */
  function offeneAuftraege() { return S.auftr.filter(function (a) { return a.n >= a.z; }).length; }
  function holeAuftrag(a) { var l = WK.auftragLohn(S, a), h = WK.helferPlus(S, 1); plus(l); S.auftrK[a.t] = (S.auftrK[a.t] || 0) + 1; S.auftrF++; S.auftrZuletzt = a.t; S.auftr.splice(S.auftr.indexOf(a), 1); WK.auftraegeFuellen(S); return { l: l, h: h }; }
  function belohnung(l, h, titel, bild) { ton.spiel('gross'); sichern(true); karte({ bild: bild, titel: titel, html: '<div class="dw-lohn"><span>' + im('mutter') + '+' + zahl(l) + '</span>' + helfText(h) + '</div>', knoepfe: [{ text: 'Einsacken', art: 'gross', fn: function () { geldZeigen(true); if (L) leisteMalen(); if (blattOffen && blattOffen.titel === 'Aufträge') blattAuftraege(); } }] }); }
  function blattAuftraege() {
    WK.auftraegeFuellen(S); var fertig = S.auftr.filter(function (a) { return a.n >= a.z; }), tr = WK.truhen(S), st = WK.sterne(S), hoehe = karteOffen;
    blatt('Aufträge', function (inh) {
      inh.innerHTML = '<div class="dw-raster"></div><h3 class="dw-h3">Sternen-Truhe</h3><div class="dw-stueck dw-zeile tr">' + im('foto:truhe') + '<div><b>' + (tr > 0 ? (tr > 1 ? tr + ' Truhen sind offen!' : 'Deine Truhe ist offen!') : (WK.TRUHE - st % WK.TRUHE === 1 ? 'Noch 1 Stern' : `Noch ${WK.TRUHE - st % WK.TRUHE} Sterne`)) + '</b>' + (tr > 0 ? '<small>Muttern und Helfer warten auf dich</small>' : '<span class="dw-leist gruen"><i style="width:' + 100 * (st % WK.TRUHE) / WK.TRUHE + '%"></i></span>') + '</div>' + (tr > 0 ? '<button type="button" class="dw-k gold">Öffnen</button>' : '') + '</div><h3 class="dw-h3">Das hast du schon geschafft</h3><div class="dw-stueck" style="padding:12px 15px;font-weight:750;line-height:1.75">' + [['Schrauben rausgedreht', S.stat.schrauben], ['Kisten gefüllt', S.stat.kisten], ['Level gewonnen', S.stat.siege], ['Endgegner zerlegt', S.stat.bosse], ['Längste Siegesserie', S.bestSerie], ['Aufträge erledigt', S.auftrF]].map(function (q) { return '<div style="display:flex;justify-content:space-between"><span>' + q[0] + '</span><b>' + zahl(q[1]) + '</b></div>'; }).join('') + '</div>';
      S.auftr.forEach(function (a) { var f = a.n >= a.z, e = el('<div class="dw-stueck dw-zeile">' + im(WK.AUFTRAG[a.t].sym) + '<div><b>' + WK.AUFTRAG[a.t].text(a) + '</b><span class="dw-leist gruen"><i style="width:' + 100 * a.n / a.z + '%"></i></span><small style="margin-top:4px">' + zahl(a.n) + ' von ' + zahl(a.z) + ' · +' + zahl(WK.auftragLohn(S, a)) + ' Muttern und ein Helfer</small></div>' + (f ? '<button type="button" class="dw-k">Abholen</button>' : '') + '</div>'); if (f) klick(e.querySelector('button'), function () { var r = holeAuftrag(a); belohnung(r.l, r.h, 'Auftrag erledigt!', WK.AUFTRAG[a.t].sym); }); inh.querySelector('.dw-raster').appendChild(e); });
      var tb = inh.querySelector('.tr button'); if (tb) klick(tb, truheAuf);
    }, { geld: 1, fuss: fertig.length + tr > 1 ? function (f) { var b = el('<button type="button" class="dw-k" style="flex:1">' + im('foto:truhe') + 'Alles abholen</button>'); klick(b, function () { var l = 0, h = {}; function dazu(r) { l += r.l; for (var k in r.h) h[k] = (h[k] || 0) + r.h[k]; } fertig.forEach(function (a) { dazu(holeAuftrag(a)); }); while (WK.truhen(S) > 0) dazu(truheHolen()); belohnung(l, h, 'Alles abgeholt!', 'foto:truhe'); }); f.appendChild(b); } : null });
  }
  function truheHolen() { S.truhen++; var l = Math.ceil(WK.zeitwert(S, 420, 250 + S.truhen * 50)); plus(l); return { l: l, h: WK.helferPlus(S, 2 + WK.perk(S, 'gurt')) }; }
  function truheAuf() { var r = truheHolen(); belohnung(r.l, r.h, 'Sternen-Truhe!', 'foto:truhe'); }

  /* ═════════ Tagesgerät und Freies Schrauben ═════════ */
  function heute(d) { var t = new Date(Date.now() + d * 864e5); return t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2); }
  function tagGeraet() { var s = 0; heute(0).split('').forEach(function (c) { s = (s * 31 + c.charCodeAt(0)) % 1000003; }); var R = K.zufall(s + 11), l = K.geraeteListe(0).concat(K.geraeteListe(1)); return { seed: s + 1, geraet: l[Math.floor(R() * l.length)], welt: Math.floor(R() * 12) }; }
  function tagesgeraet() {
    var g = tagGeraet(), fertig = S.tag.d === heute(0); karte({ bild: 'foto:' + g.geraet, titel: 'Gerät des Tages', html: '<p>' + esc(SW.PLAENE[g.geraet].name) + (fertig ? '<br>Heute schon geschafft! Morgen wartet ein neues.' : '<br>Dreifacher Lohn und drei Helfer') + '</p>' + (S.tag.kette ? '<div class="dw-lohn"><span>' + im('flamme') + S.tag.kette + '<small>' + (S.tag.kette === 1 ? 'Tag' : 'Tage in Folge') + '</small></span></div>' : ''),
      knoepfe: [{ text: 'Schließen', art: 'hell' }, { text: fertig ? 'Nochmal' : 'Los geht’s', art: fertig ? 'blau' : 'gold', fn: function () { beginne({ n: 1, art: fertig ? 'frei' : 'tag', frei: { gr: 1, st: S.level < 15 ? 0 : 1, art: '3d', welt: g.welt, geraet: g.geraet, seed: g.seed } }); } }] });
  }
  var wunsch = { art: '3d', gr: 1, st: 1, geraet: '' };
  function blattFrei() {
    function reihe(titel, k, l) { return '<h3 class="dw-h3">' + titel + '</h3><div class="dw-wahl" data-k="' + k + '">' + l.map(function (q) { return '<button type="button" data-v="' + q[0] + '" class="' + (String(wunsch[k]) === String(q[0]) ? 'an' : '') + '">' + (q[2] ? (q[2].indexOf('data:') === 0 ? '<img src="' + q[2] + '" alt="">' : im(q[2])) : '') + '<span>' + q[1] + '</span>' + (q[3] ? '<small>' + q[3] + '</small>' : '') + '</button>'; }).join('') + '</div>'; }
    var ger = K.geraeteListe(0).concat(K.geraeteListe(1)).filter(function (k) { return S.album[k]; });
    blatt('Freies Schrauben', function (inh) {
      inh.innerHTML = '<p class="dw-hin">Einfach schrauben, so wie du magst. Jedes Mal neu gebaut.</p>' + reihe('Was?', 'art', [['2d', 'Bretter', 'kiste'], ['3d', '3D-Gerät', 'foto:rakete'], ['bild', 'Bild', 'bild']]) + reihe('Wie groß?', 'gr', [[0, 'Klein'], [1, 'Mittel'], [2, 'Groß'], [3, 'Riesig']]) + reihe('Wie schwer?', 'st', [[0, 'Gemütlich'], [1, 'Normal'], [2, 'Knifflig']]) + (wunsch.art === '3d' && ger.length ? reihe('Welches Gerät?', 'geraet', [['', 'Überraschung', 'wuerfel']].concat(ger.map(function (k) { return [k, SW.PLAENE[k].name, 'foto:' + k]; }))) : '');
      beim(inh, '.dw-wahl button', function (b) { var k = b.parentNode.getAttribute('data-k'), v = b.getAttribute('data-v'); wunsch[k] = k === 'gr' || k === 'st' ? +v : v; blattFrei(); });
    }, { fuss: function (f) { var b = el('<button type="button" class="dw-k gross" style="flex:1">Los geht’s</button>'); klick(b, function () { var l = K.geraeteListe(0), m = Object.keys(K.MOTIVE), z = function (a) { return a[Math.floor(Math.random() * a.length)]; }; beginne({ n: 1, art: 'frei', frei: { gr: wunsch.art === 'bild' ? Math.min(2, wunsch.gr) : wunsch.gr, st: wunsch.st, art: wunsch.art === '3d' ? '3d' : '2d', motiv: wunsch.art === 'bild' ? z(m) : null, welt: Math.floor(Math.random() * 12), geraet: wunsch.art === '3d' ? (wunsch.geraet && S.album[wunsch.geraet] ? wunsch.geraet : z(l)) : null, seed: Math.floor(Math.random() * 1e9) } }); }); f.appendChild(b); } });
  }

  /* ═════════ Einstellungen: Ton, Anleitung, Zurücksetzen mit Rückgängig ═════════ */
  function altDa() { try { return !!localStorage.getItem(KEY + '-alt'); } catch (e) { return false; } }
  function blattEin() {
    blatt('Einstellungen', function (inh) {
      function schalter(k, sym, name, text) { return '<button type="button" class="dw-stueck dw-zeile' + (S.ein[k] ? ' an' : '') + '" data-s="' + k + '">' + im(sym) + '<div><b>' + name + '</b><small>' + text + '</small></div><span class="dw-schalter"></span></button>'; }
      function zeile(k, sym, name, text) { return '<button type="button" class="dw-stueck dw-zeile" data-z="' + k + '">' + im(sym) + '<div><b>' + name + '</b><small>' + text + '</small></div></button>'; }
      inh.innerHTML = '<div class="dw-raster">' + schalter('ton', 'ton', 'Geräusche', 'Ratschen, Klacken, Scheppern') + schalter('musik', 'note', 'Musik', 'Leise Werkstatt-Musik') + schalter('vib', 'handy', 'Vibration', 'Kurzes Ruckeln beim Schrauben') + schalter('vor', 'kiste', 'Nächste Kisten zeigen', 'Aus = schwerer, für Profis') + '</div><h3 class="dw-h3">Hilfe</h3><div class="dw-raster">' + zeile('hilfe', 'birne', 'So wird gespielt', 'Alles auf einen Blick') + zeile('neues', 'n_eis', 'Besondere Schrauben', 'Was es alles gibt und wie es geht') + '</div><h3 class="dw-h3">Spielstand</h3><div class="dw-raster">' + zeile('weg', 'tonne', '↺ Spielstand zurücksetzen', 'Ganz von vorn anfangen – mit Rückfrage') + (altDa() ? zeile('alt', 'zurueck', '↩ Alten Spielstand zurückholen', 'Macht das letzte Zurücksetzen rückgängig') : '') + '</div>';
      beim(inh, '[data-s]', function (b) { var k = b.getAttribute('data-s'); S.ein[k] = !S.ein[k]; einAnwenden(); sichern(); if (k === 'vor' && L && modus === 'spiel') { W.vorschauAn = S.ein.vor; W.abgleich(L, Z); } blattEin(); });
      beim(inh, '[data-z]', function (b) { ({ hilfe: hilfe, neues: besondere, weg: zuruecksetzen, alt: altHolen })[b.getAttribute('data-z')](); });
    });
  }
  function hilfe() { karte({ bild: 'foto:w_wurm', titel: 'So wird gespielt', html: '<p style="text-align:left">🔩 Tippe freie Schrauben an. Sie fliegen in die Kiste mit ihrer Farbe.<br><br>📦 Drei gleiche machen eine Kiste voll. Dann kommt die nächste.<br><br>⏳ Ohne passende Kiste wartet die Schraube in der Ablage. Ist die voll, geht es nicht weiter – dann hilft „Zurück“ oder ein Helfer.<br><br>🔄 3D-Geräte drehst du durch Wischen. Mit zwei Fingern wird alles größer.<br><br>⭐ Drei Sterne gibt es ohne Helfer. „Zurück“ ist immer erlaubt.</p>', knoepfe: [{ text: 'Alles klar', art: 'gross' }] }); }
  function besondere() { blatt('Besondere Schrauben', function (inh) { inh.innerHTML = '<div class="dw-raster">' + K.NEUES.map(function (x) { var da = S.level >= x.ab; return '<div class="dw-stueck dw-zeile"' + (da ? '' : ' style="opacity:.62"') + '>' + im(da ? { motiv: 'bild', boss: 'foto:krake', kiste: 'schloss', seil: 'seil' }[x.id] || 'n_' + x.id : 'schloss') + '<div><b>' + (da ? x.name : 'Noch geheim') + '</b><small>' + (da ? x.text : 'Kommt ab Level ' + x.ab) + '</small></div></div>'; }).join('') + '</div>'; }, { zu: blattEin }); }
  function zuruecksetzen() {
    karte({ bild: 'tonne', titel: 'Wirklich von vorn anfangen?', html: '<p>Weg sind dann: Level ' + S.level + ', ' + WK.sterne(S) + ' Sterne, deine Werkstatt, Muttern, Helfer, Sammlung und Aufträge.</p><p>Du kannst es danach wieder rückgängig machen.</p>', knoepfe: [{ text: 'Behalten', art: 'gross', fn: null }, { text: 'Ja, alles auf Anfang', art: 'rot', fn: function () { try { localStorage.setItem(KEY + '-alt', JSON.stringify(S)); } catch (e) {} var ein = S.ein; S = leer(); S.ein = ein; L = null; sichern(true); blattZu(true); zumStart(); toast('Alles auf Anfang gestellt', { knopf: '↩ Rückgängig', fn: altHolen, lang: 12000 }); } }] });
  }
  function altHolen() { var a = null; try { a = localStorage.getItem(KEY + '-alt'); } catch (e) {} if (!a) return; try { localStorage.setItem(KEY, a); localStorage.removeItem(KEY + '-alt'); } catch (e) {} S = laden(); L = null; letzteZeit = Date.now(); einAnwenden(); blattZu(true); zumStart(); toast('Dein alter Spielstand ist wieder da'); }
  function einAnwenden() { ton.an = S.ein.ton; ton.vib = S.ein.vib; ton.musikAn(S.ein.musik && S.ein.ton && ton.beruehrt); }

  /* ═════════ Startbildschirm ═════════ */
  var startbild = null;
  function startGeraet() { var l = K.geraeteListe(0), g = K.levelInfo(S.level), id = g.geraet || l[(S.level * 7) % l.length]; schauFeld(); W.zeigeGeraet(id, { thema: g.thema.id, runde: g.runde, lack: g.geraet ? g.lack : 0, auto: 0.3 }); clearTimeout(startGeraet.t); startGeraet.t = setTimeout(function () { if (modus === 'start') W.auto = 0; }, 24000); }
  function startTeile() {
    var l = S.lauf, off = l && l.f === FASSUNG && l.akt && l.akt.some(function (a) { return typeof a === 'number'; }), g = K.levelInfo(S.level), was = g.boss ? 'Endgegner' : g.motiv ? 'Bilder-Brett' : g.geraet ? SW.PLAENE[g.geraet].name : K.WELTEN[g.welt].name;
    return { pillen: [{ bild: sy('stern'), wert: zahl(WK.sterne(S)), titel: 'Deine Sterne' }, { bild: sy('mutter'), wert: zahl(S.muttern), titel: 'Deine Muttern' }], haupt: { text: off ? 'Weiter' : 'Spielen', unter: off && l.frei ? (l.art === 'tag' ? 'Tagesgerät' : 'Freies Schrauben') + ' · angefangen' : 'Level ' + (off ? l.n : S.level) + ' · ' + (off && l.n !== S.level ? 'angefangen' : was), fn: weiterspielen },
      kacheln: [{ bild: sy('flagge'), text: 'Level', unter: 'frei wählen', bleiben: 1, fn: function () { blattLevel(); } }, { bild: sy('hammer'), text: 'Werkstatt', unter: '+' + zahl(WK.eink(S)) + ' / Sek.', punkt: kannKaufen() || perkDa(), bleiben: 1, fn: function () { blattWerkstatt(); } }, { bild: sy('pokal'), text: 'Sammlung', unter: Object.keys(S.album).length + Object.keys(S.bilder).length + ' gefunden', bleiben: 1, fn: function () { blattSammlung(); } }, { bild: sy('auftrag'), text: 'Aufträge', unter: offeneAuftraege() + Math.max(0, WK.truhen(S)) > 0 ? 'abholen!' : 'und Truhe', punkt: offeneAuftraege() + Math.max(0, WK.truhen(S)) > 0, bleiben: 1, fn: function () { blattAuftraege(); } }, { bild: sy('kalender'), text: 'Tagesgerät', unter: S.tag.d === heute(0) ? 'geschafft ✓' : 'heute neu', punkt: S.tag.d !== heute(0) && S.level > 5, bleiben: 1, fn: tagesgeraet }, { bild: sy('dreher'), text: 'Freispiel', unter: 'wie du magst', bleiben: 1, fn: function () { blattFrei(); } }] };
  }
  function startNeu() { if (startbild && startbild.offen()) startbild.setze(startTeile()); }
  function zumStart() {
    if (holt) { holt.weg = true; holt = null; } laden2(false); if (schauE) { schauE.remove(); schauE = null; schauZu = null; } blattZu(true); karteZu(); blase(); if (startbild) { startbild.zu(true); startbild = null; } modus = 'start'; root.classList.add('ist-ruhe'); kopf.hidden = leiste.hidden = seite.hidden = true; sichern(true); W.pause = false; WK.auftraegeFuellen(S);
    if (!window.SpielStartbild) { spiele(S.level); return; } root.style.setProperty('--wurm', 'url(' + sy('foto:w_wurm', 160) + ')');
    var t = startTeile(); startbild = SpielStartbild.zeige(root, { hintergrund: 'demo', z: 20, klasse: 'sb-dw', css: SW.CSS_START, titel: ['Drehwurm'], titelGroesse: [58], unter: 'Schraub alles auseinander!', maskottchen: '🪱', welt: { a: '#1f6468', b: '#0a1c20', c: '#ffd98a', h: '#ffd062', g: ['#fff0b8', '#ffb52e'], l: ['#a4f27a', '#3fae2c', '#1f6d28'] }, pillen: t.pillen, haupt: t.haupt, kacheln: t.kacheln, heim: opts.heim });
    var z = el('<button type="button" class="sb-heim" title="Einstellungen" style="padding:0 7px">' + im('zahnrad') + '</button>'); z.firstChild.style.cssText = 'width:27px;height:27px'; startbild.el.querySelector('.sb-oben').appendChild(z); klick(z, function () { blattEin(); }); masse(); startGeraet();
    setTimeout(function () { if (!tot && modus === 'start') K.vorbauen(S.lauf && !S.lauf.frei && S.lauf.f === FASSUNG ? S.lauf.n : S.level); }, 700);      /* „Spielen“ soll sofort losgehen */
  }

  /* ═════════ Finger und Maus ═════════ */
  var fl = W.r.domElement, pt = {}, zug = null, zwei = 0;
  function xy(e) { var r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function ab(e) { ton.beruehrt = true; ton.wach(); if (S.ein.musik && S.ein.ton && !ton.mT) ton.musikAn(true); var p = xy(e); pt[e.pointerId] = p; try { fl.setPointerCapture(e.pointerId); } catch (x) {} var l = Object.keys(pt); if (l.length === 2) { zug = null; zwei = Math.hypot(pt[l[0]][0] - pt[l[1]][0], pt[l[0]][1] - pt[l[1]][1]); } else if (l.length === 1) zug = { x: p[0], y: p[1], lx: p[0], ly: p[1], t: performance.now(), weit: false, vx: 0, vy: 0 }; W.vg = W.vn = 0; }
  function be(e) { if (!pt[e.pointerId]) return; var p = xy(e), v = pt[e.pointerId]; pt[e.pointerId] = p; var l = Object.keys(pt); if (l.length === 2) { var d = Math.hypot(pt[l[0]][0] - pt[l[1]][0], pt[l[0]][1] - pt[l[1]][1]); if (zwei > 10) W.zoomen(d / zwei); zwei = d; W.schieben((p[0] - v[0]) / 2, (p[1] - v[1]) / 2); return; }
    if (!zug) return; if (!zug.weit && Math.hypot(p[0] - zug.x, p[1] - zug.y) > 9) { zug.weit = true; W.haelt = true; W.auto = 0; } if (!zug.weit) return; var dx = p[0] - zug.lx, dy = p[1] - zug.ly, j = performance.now(), dt = Math.max(8, j - zug.t); zug.vx = zug.vx * 0.5 + dx / dt * 0.5; zug.vy = zug.vy * 0.5 + dy / dt * 0.5; zug.lx = p[0]; zug.ly = p[1]; zug.t = j; if (W.schau || (L && L.art === '3d' && W.L)) W.drehen(dx, dy); else W.schieben(dx, dy); }
  function auf(e) { if (!pt[e.pointerId]) return; var p = pt[e.pointerId]; delete pt[e.pointerId]; W.haelt = false; if (Object.keys(pt).length) { zug = null; return; } if (!zug) return; if (!zug.weit) { if (e.type !== 'pointercancel' && modus === 'spiel' && L && !Z.ende) { var i = W.treffer(p[0], p[1], Z); if (i >= 0) dreh(i); } } else if (performance.now() - zug.t < 60 && (W.schau || (L && L.art === '3d'))) { W.vg = K.clamp(-zug.vx * 8.5, -9, 9); W.vn = K.clamp(zug.vy * 2.2, -1.8, 1.8); } zug = null; }
  fl.addEventListener('pointerdown', ab); fl.addEventListener('pointermove', be); fl.addEventListener('pointerup', auf); fl.addEventListener('pointercancel', auf); fl.addEventListener('wheel', function (e) { e.preventDefault(); W.zoomen(e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false }); fl.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  function taste(e) { if (!root.isConnected || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return; if (e.key === 'Escape') { zurueck(); return; } if (modus !== 'spiel' || karteOffen || blattOffen) { if (e.key === 'Enter' && karteOffen && !blattOffen && e.target === document.body) { var b = karteOffen.querySelector('.dw-k.gross'); if (b) b.click(); } return; } if (e.key === 'z' || e.key === 'Backspace') zurueckZug(); else if (L.art === '3d' && /^Arrow/.test(e.key)) { W.drehen(e.key === 'ArrowLeft' ? 40 : e.key === 'ArrowRight' ? -40 : 0, e.key === 'ArrowUp' ? 30 : e.key === 'ArrowDown' ? -30 : 0); e.preventDefault(); } }
  window.addEventListener('keydown', taste);
  function zurueck() { if (karteOffen && !(modus === 'sieg' && karteOffen.o.lage) && karteOffen.style.display !== 'none') { var o = karteOffen.o; if (o.lage) { karteZu(); zurueckZug(); return true; } var k = karteOffen.querySelector('.dw-k.gross') || karteOffen.querySelector('.dw-k'); if (modus === 'spiel' && k && /Los|Auf|Her/.test(k.textContent)) k.click(); else karteZu(); return true; } if (schauZu) { schauZu(); return true; } if (blattOffen) { blattZu(); return true; } if (modus !== 'start') { zumStart(); return true; } return false; }

  K.rechnerAn(opts.rechner); einAnwenden(); if (S.ein.musik) { /* Musik erst nach dem ersten Tippen (Browser-Regel) */ }
  if (opts.ohneStartbild) { masse(); weiterspielen(); } else zumStart(); offline(true);
  var spiel = { zumStart: zumStart, S: function () { return S; } };
  return { spiel: spiel, zurueck: zurueck, beenden: function () { tot = true; sichern(true); clearInterval(uhr); if (ro) ro.disconnect(); window.removeEventListener('resize', masse); window.removeEventListener('keydown', taste); window.removeEventListener('pagehide', wegDa); document.removeEventListener('visibilitychange', sicht); ton.zu(); W.zu(); K.rechnerAus(); root.remove(); },
    _test: { W: W, K: K, WK: WK, ton: ton, S: function () { return S; }, setze: function (o) { Object.assign(S, o); sichern(true); geldZeigen(); startNeu(); }, L: function () { return L; }, Z: function () { return Z; }, modus: function () { return modus; }, spiele: spiele, beginne: beginne, dreh: dreh, helfer: helfer, akt: function () { return akt; }, blatt: { level: blattLevel, werkstatt: blattWerkstatt, sammlung: blattSammlung, auftraege: blattAuftraege, frei: blattFrei, ein: blattEin, tag: tagesgeraet, neues: besondere, anschauen: anschauen }, verloren: verloren, pause: pause, zurueckZug: zurueckZug, masse: masse,
      vor: function (s) { for (var t = 0; t < s; t += 0.04) W.schritt(0.04); W.male(); }, loese: function (n) { var z = 0; n = n || 999; while (n-- > 0 && modus === 'spiel' && !Z.ende && z++ < 500) { var t = K.tipp(L, Z); if (t.i < 0) break; dreh(t.i); W.schritt(0.04); } return modus + ' ' + Z.uebrig; } } };
}
window.Drehwurm = { start: start };
})();
}
