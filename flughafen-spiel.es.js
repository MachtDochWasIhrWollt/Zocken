/* ================= Flughafen-Fieber in 3D (17.12.2026) =================
   Malt den Flughafen als echte kleine 3D-Welt mit three.js: das Terminal ohne Dach wie ein Puppenhaus, Flieger mit
   Flügeln und Triebwerken in der Farbe deiner Fluglinie, Fluggäste als kleine Figuren mit Koffern, Autos, Busse, S-Bahn,
   Tower – mit Licht und weichen Schatten; nachts leuchten Fenster, Laternen und die Startbahn.
   Die Spiel-Logik bleibt komplett in flughafen.js, dieses Teil malt nur. Ohne WebGL malt flughafen.js wie bisher von oben. */
(function () {
'use strict';
var T = null, PI = Math.PI, WEISS = null, SCHWARZ = null;
var FOV = 30, NEIGUNG = 52 * PI / 180, SIN = Math.sin(NEIGUNG), COS = Math.cos(NEIGUNG);

function geht() {
  if (!window.THREE) return false;
  try { var c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}

/* ---------- Bau-Helfer ---------- */
function col(f) { return f && f.isColor ? f : new T.Color(f); }
function hell(f, t) { return col(f).clone().lerp(WEISS, t); }
function dunkel(f, t) { return col(f).clone().lerp(SCHWARZ, t); }
function farbig(g, f) {
  if (g.index) g = g.toNonIndexed();
  var n = g.attributes.position.count, c = col(f), a = new Float32Array(n * 3);
  for (var i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new T.BufferAttribute(a, 3));
  return g;
}
function zusammen(geos) {
  var n = 0, i;
  for (i = 0; i < geos.length; i++) { if (geos[i].index) geos[i] = geos[i].toNonIndexed(); n += geos[i].attributes.position.count; }
  var pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), cl = new Float32Array(n * 3), o = 0;
  for (i = 0; i < geos.length; i++) {
    var g = geos[i], c = g.attributes.position.count;
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.color) cl.set(g.attributes.color.array, o * 3); else cl.fill(1, o * 3, (o + c) * 3);
    o += c; g.dispose();
  }
  var e = new T.BufferGeometry();
  e.setAttribute('position', new T.BufferAttribute(pos, 3)); e.setAttribute('normal', new T.BufferAttribute(nor, 3)); e.setAttribute('color', new T.BufferAttribute(cl, 3));
  e.computeBoundingSphere();
  return e;
}
function zyl(r0, r1, h, n) { return new T.CylinderGeometry(r1, r0, h, n || 12); }   /* r0 unten, r1 oben */
function kug(r, n) { return new T.SphereGeometry(r, n || 12, Math.max(5, Math.round((n || 12) * 0.6))); }
function an(g, x, h, z) { g.translate(x, h, z); return g; }
function form(p, tiefe) {
  var s = new T.Shape(); s.moveTo(p[0][0], p[0][1]);
  for (var i = 1; i < p.length; i++) s.lineTo(p[i][0], p[i][1]);
  s.closePath();
  return new T.ExtrudeGeometry(s, { depth: tiefe, bevelEnabled: false });
}
function rundKiste(w, d, h, r, b) {   /* abgerundeter Klotz: Mitte bei x/z = 0, unten bei 0 */
  var s = new T.Shape(), x = -w / 2 + b, y = -d / 2 + b, W = w - 2 * b, D = d - 2 * b, rr = Math.max(0.01, Math.min(r - b, W / 2 - 0.01, D / 2 - 0.01));
  s.moveTo(x + rr, y); s.lineTo(x + W - rr, y); s.quadraticCurveTo(x + W, y, x + W, y + rr); s.lineTo(x + W, y + D - rr);
  s.quadraticCurveTo(x + W, y + D, x + W - rr, y + D); s.lineTo(x + rr, y + D); s.quadraticCurveTo(x, y + D, x, y + D - rr);
  s.lineTo(x, y + rr); s.quadraticCurveTo(x, y, x + rr, y);
  var g = new T.ExtrudeGeometry(s, { depth: Math.max(0.01, h - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 4 });
  g.rotateX(-PI / 2); g.translate(0, b, 0); g.deleteAttribute('uv');
  return g;
}
function leinwand(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { willReadFrequently: true }); return c; }
function texAus(c, aniso) { var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso || 4; return t; }
function rrPfad(x, X, Y, w, h, r) { r = Math.min(r, w / 2, h / 2); x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }

/* Sammelt viele Teile mit Ecken-Farben und legt sie je Material zu EINEM Körper zusammen (wenig Arbeit für das Handy) */
function Kasten() { this.t = {}; }
Kasten.prototype.roh = function (art, g) { (this.t[art] || (this.t[art] = [])).push(g.index ? g.toNonIndexed() : g); return this; };
Kasten.prototype.add = function (art, g, f) { return this.roh(art, farbig(g, f)); };
Kasten.prototype.box = function (art, f, x0, y0, x1, y1, h0, h1) {
  var g = new T.BoxGeometry(Math.max(0.01, x1 - x0), Math.max(0.01, h1 - h0), Math.max(0.01, y1 - y0));
  g.translate((x0 + x1) / 2, (h0 + h1) / 2, (y0 + y1) / 2); return this.add(art, g, f);
};
Kasten.prototype.zyl = function (art, f, x, y, r0, r1, h0, h1, n) { var g = zyl(r0, r1, Math.max(0.01, h1 - h0), n); g.translate(x, (h0 + h1) / 2, y); return this.add(art, g, f); };
Kasten.prototype.kug = function (art, f, x, y, h, r, sy, n) { var g = kug(r, n); if (sy && sy !== 1) g.scale(1, sy, 1); g.translate(x, h, y); return this.add(art, g, f); };
Kasten.prototype.geo = function (art, f, g, x, y, h, ry) { if (ry) g.rotateY(ry); g.translate(x, h || 0, y); return this.add(art, g, f); };
Kasten.prototype.teile = function (teile, x, y, a, farbe) {   /* Fahrzeug-Teile (Nase +X) an (x, y) mit Richtung a */
  for (var i = 0; i < teile.length; i++) { var p = teile[i], g = p.g.clone(); g.rotateY(-a); g.translate(x, 0, y); this.add(p.m === 'leucht' ? 'lampe' : p.m || 'glanz', g, p.f || farbe); }
};
Kasten.prototype.fertig = function (gr, M) {
  for (var art in this.t) {
    var l = this.t[art]; if (!l.length) continue;
    var m = new T.Mesh(zusammen(l), M[art]); m.castShadow = art !== 'glas' && art !== 'leucht' && art !== 'boden'; m.receiveShadow = art !== 'glas';
    m.matrixAutoUpdate = false; m.updateMatrix(); gr.add(m);
  }
  this.t = {};
};

/* ---------- Figuren (Fluggäste, Personal) ---------- */
/* Arme und Beine hängen mit dem Drehpunkt an Schulter bzw. Hüfte (Ursprung), damit sie beim Gehen schwingen können.
   Arme schwingen nur vor und zurück und bleiben immer unten. */
var HUEFTE = 0.845, SCHULTER = 1.42;
function menschGeos() {
  var torso = zyl(0.25, 0.21, 0.66, 10); torso.scale(1, 1, 0.72); torso.translate(0, 1.13, 0);
  var schulter = kug(0.22, 10); schulter.scale(1.05, 0.5, 0.75); schulter.translate(0, 1.45, 0);
  var becken = kug(0.2, 10); becken.scale(1.1, 0.42, 0.78); becken.translate(0, 0.86, 0);
  var arm = an(zyl(0.062, 0.074, 0.56, 7), 0, -0.28, 0), hand = an(kug(0.07, 8), 0, -0.6, 0.01);
  var bein = an(zyl(0.098, 0.118, 0.78, 8), 0, -0.39, 0), schuh = an(new T.BoxGeometry(0.17, 0.09, 0.29), 0, -0.8, 0.05);
  var haar = new T.SphereGeometry(0.17, 12, 6, 0, PI * 2, 0, PI * 0.52); haar.translate(0, 1.685, -0.012);
  var lang = zusammen([haar.clone(), an(new T.BoxGeometry(0.31, 0.4, 0.1), 0, 1.53, -0.13)]);
  var hals = an(zyl(0.07, 0.075, 0.14, 8), 0, 1.5, 0);
  var koffer = zusammen([farbig(an(new T.BoxGeometry(0.36, 0.5, 0.22), 0, 0.31, 0), '#ffffff'), farbig(an(new T.BoxGeometry(0.04, 0.3, 0.04), 0, 0.7, 0), '#3a4252'),
    farbig(an(new T.BoxGeometry(0.2, 0.04, 0.04), 0, 0.85, 0), '#3a4252')]);
  var hut = zusammen([farbig(an(zyl(0.17, 0.17, 0.09, 12), 0, 1.8, 0), '#ffffff'), farbig(an(zyl(0.2, 0.2, 0.02, 12), 0, 1.76, 0.03), '#ffffff')]);
  var ring = new T.TorusGeometry(0.46, 0.06, 6, 28); ring.rotateX(PI / 2); ring.translate(0, 0.06, 0);
  return {
    koerper: zusammen([farbig(torso, '#fff'), farbig(schulter, '#fff'), farbig(becken, '#e2e2e2')]),
    bein: zusammen([farbig(bein, '#fff'), farbig(schuh, '#2f3139')]), arm: arm, hand: hand,
    kopf: zusammen([an(kug(0.165, 12), 0, 1.665, 0), hals]), haar: haar, lang: lang, koffer: koffer,
    rucksack: an(new T.BoxGeometry(0.3, 0.38, 0.16), 0, 1.13, -0.255),
    tuete: an(new T.BoxGeometry(0.2, 0.26, 0.12), 0, 0.72, 0), hut: hut, ring: ring
  };
}
var HAUT = ['#f2c9a5', '#e0ad84', '#b87d55', '#8a5a3c', '#f5d6bb'], HAARE = ['#3b2a20', '#6b4a2b', '#1f1b18', '#c89b5a', '#8a8f99', '#a8432a'];

/* ---------- Fahrzeuge (Nase zeigt nach +X, Mitte bei 0, Boden bei 0) ---------- */
var fzCache = {};
function fzTeile(art, KF) {
  if (fzCache[art]) return fzCache[art];
  var t = [], L = 4.3, B = 1.85;
  function P(g, f, m) { t.push({ g: g, f: f, m: m }); }
  function kk(x0, x1, z0, z1, h0, h1, f, m) { var g = new T.BoxGeometry(x1 - x0, h1 - h0, z1 - z0); g.translate((x0 + x1) / 2, (h0 + h1) / 2, (z0 + z1) / 2); P(g, f, m); }
  function rd(x0, x1, z0, z1, h0, h1, rr, f, m) { var g = rundKiste(x1 - x0, z1 - z0, h1 - h0, rr, Math.min(0.08, rr * 0.4)); g.translate((x0 + x1) / 2, h0, (z0 + z1) / 2); P(g, f, m); }
  function rad(x, z, r0, b) { var g = zyl(r0, r0, b, 12); g.rotateX(PI / 2); g.translate(x, r0, z); P(g, '#23272e', 'matt'); var n = zyl(r0 * 0.5, r0 * 0.5, b + 0.02, 8); n.rotateX(PI / 2); n.translate(x, r0, z); P(n, '#b9c0ca', 'metall'); }
  function lichter(x, b, h) { kk(x - 0.04, x + 0.03, -b / 2 + 0.15, -b / 2 + 0.45, h, h + 0.16, '#fff6c4', 'leucht'); kk(x - 0.04, x + 0.03, b / 2 - 0.45, b / 2 - 0.15, h, h + 0.16, '#fff6c4', 'leucht'); }
  function ruecklicht(x, b, h) { kk(x - 0.03, x + 0.04, -b / 2 + 0.15, -b / 2 + 0.4, h, h + 0.14, '#e0453a', 'leucht'); kk(x - 0.03, x + 0.04, b / 2 - 0.4, b / 2 - 0.15, h, h + 0.14, '#e0453a', 'leucht'); }
  if (art === 'auto' || art === 'taxi') {
    rd(-L / 2, L / 2, -B / 2, B / 2, 0.26, 0.92, 0.38, art === 'taxi' ? '#f6c419' : null);
    rd(-L * 0.3, L * 0.2, -B * 0.44, B * 0.44, 0.88, 1.4, 0.26, '#2b3445', 'glanz');
    rd(-L * 0.28, L * 0.17, -B * 0.42, B * 0.42, 1.36, 1.46, 0.22, art === 'taxi' ? '#f6c419' : null);
    [L * 0.31, -L * 0.31].forEach(function (x) { rad(x, -B / 2 + 0.17, 0.32, 0.24); rad(x, B / 2 - 0.17, 0.32, 0.24); });
    lichter(L / 2, B, 0.58); ruecklicht(-L / 2, B, 0.6);
    if (art === 'taxi') kk(-0.25, 0.25, -0.32, 0.32, 1.46, 1.66, '#ffffff', 'leucht');
  } else if (art === 'bus') {
    L = 11.5; B = 2.5;
    rd(-L / 2, L / 2, -B / 2, B / 2, 0.36, 3.1, 0.42, '#f4f6f9');
    kk(-L / 2 + 0.6, L / 2 - 1.0, -B / 2 - 0.01, B / 2 + 0.01, 1.45, 2.6, '#2b3445');
    kk(L / 2 - 0.06, L / 2 + 0.01, -B / 2 + 0.18, B / 2 - 0.18, 1.2, 2.75, '#2b3445');
    kk(-L / 2 + 0.5, L / 2 - 0.4, -B / 2 - 0.02, B / 2 + 0.02, 0.95, 1.25, null);
    kk(-L / 2 + 1, L / 2 - 1.5, -B / 2 + 0.4, B / 2 - 0.4, 3.1, 3.35, '#d9dee6', 'metall');
    [L * 0.32, -L * 0.3].forEach(function (x) { rad(x, -B / 2 + 0.2, 0.5, 0.32); rad(x, B / 2 - 0.2, 0.5, 0.32); });
    lichter(L / 2, B, 0.7); ruecklicht(-L / 2, B, 0.8);
  } else if (art === 'tank') {
    L = 8; B = 2.5;
    rd(L / 2 - 2.0, L / 2, -B / 2, B / 2, 0.45, 2.5, 0.3, '#e6ebf1');
    kk(L / 2 - 0.05, L / 2 + 0.01, -B / 2 + 0.2, B / 2 - 0.2, 1.5, 2.25, '#2b3445');
    kk(-L / 2, L / 2 - 2, -B / 2 + 0.2, B / 2 - 0.2, 0.4, 0.62, '#3a4150', 'matt');
    var tz = zyl(1.0, 1.0, L - 2.3, 18); tz.rotateZ(-PI / 2); tz.translate(-1.15, 1.6, 0); P(tz, '#f4f6f9', 'metall');
    kk(-L / 2 + 0.4, L / 2 - 2.6, -1.03, 1.03, 1.42, 1.68, null);
    [L * 0.32, -L * 0.18, -L * 0.36].forEach(function (x) { rad(x, -B / 2 + 0.2, 0.45, 0.3); rad(x, B / 2 - 0.2, 0.45, 0.3); });
    lichter(L / 2, B, 0.75);
  } else if (art === 'catering') {
    L = 7; B = 2.5;
    rd(L / 2 - 1.8, L / 2, -B / 2, B / 2, 0.45, 2.3, 0.3, '#e6ebf1');
    kk(L / 2 - 0.05, L / 2 + 0.01, -B / 2 + 0.2, B / 2 - 0.2, 1.3, 2.05, '#2b3445');
    kk(-L / 2 + 0.3, L / 2 - 2.0, -B / 2 + 0.35, B / 2 - 0.35, 0.45, 0.9, '#5c6678', 'metall');
    rd(-L / 2, L / 2 - 2.0, -B / 2, B / 2, 0.9, 3.4, 0.15, '#ffffff');
    kk(-L / 2 - 0.01, L / 2 - 1.99, -B / 2 - 0.01, B / 2 + 0.01, 2.75, 3.05, null);
    [L * 0.32, -L * 0.3].forEach(function (x) { rad(x, -B / 2 + 0.2, 0.42, 0.3); rad(x, B / 2 - 0.2, 0.42, 0.3); });
    lichter(L / 2, B, 0.7);
  } else if (art === 'feuer') {
    L = 9; B = 2.6;
    rd(-L / 2, L / 2, -B / 2, B / 2, 0.45, 2.9, 0.35, null);
    kk(-L / 2 + 0.3, L / 2 - 0.3, -B / 2 - 0.01, B / 2 + 0.01, 1.4, 1.62, '#ffffff');
    kk(L / 2 - 0.06, L / 2 + 0.01, -B / 2 + 0.2, B / 2 - 0.2, 1.8, 2.6, '#2b3445');
    kk(L / 2 - 1.4, L / 2 - 0.9, -0.7, 0.7, 2.9, 3.1, '#3b82f6', 'leucht');
    kk(-L / 2 + 0.6, L / 2 - 2.2, -0.35, 0.35, 2.92, 3.1, '#c9ced6', 'metall');
    [L * 0.32, -L * 0.15, -L * 0.34].forEach(function (x) { rad(x, -B / 2 + 0.2, 0.5, 0.34); rad(x, B / 2 - 0.2, 0.5, 0.34); });
    lichter(L / 2, B, 0.8);
  } else if (art === 'gepaeck') {
    L = 7.6; B = 1.4;
    rd(L / 2 - 2.2, L / 2, -0.7, 0.7, 0.3, 1.0, 0.2, '#e8eef5');
    kk(L / 2 - 1.5, L / 2 - 1.3, -0.55, 0.55, 1.0, 1.55, '#3a3f4a', 'matt');
    rad(L / 2 - 0.5, -0.6, 0.28, 0.2); rad(L / 2 - 0.5, 0.6, 0.28, 0.2); rad(L / 2 - 1.8, -0.6, 0.28, 0.2); rad(L / 2 - 1.8, 0.6, 0.28, 0.2);
    for (var w = 0; w < 2; w++) {
      var wx = L / 2 - 2.6 - (w + 1) * 2.55;
      kk(wx, wx + 2.3, -0.7, 0.7, 0.32, 0.45, '#c8d1dc', 'metall');
      for (var b = 0; b < 3; b++) kk(wx + 0.15 + b * 0.72, wx + 0.75 + b * 0.72, -0.45, 0.45, 0.45, 1.0 - (b % 2) * 0.15, KF[(w * 3 + b) % KF.length]);
      rad(wx + 0.4, -0.6, 0.22, 0.16); rad(wx + 0.4, 0.6, 0.22, 0.16); rad(wx + 1.9, -0.6, 0.22, 0.16); rad(wx + 1.9, 0.6, 0.22, 0.16);
    }
  } else if (art === 'schlepper') {
    L = 4.2; B = 2.3;
    rd(-L / 2, L / 2, -B / 2, B / 2, 0.25, 1.15, 0.3, null);
    rd(-L * 0.3, L * 0.05, -B * 0.35, B * 0.35, 1.1, 1.65, 0.15, '#3a3f4a', 'glanz');
    [L * 0.3, -L * 0.3].forEach(function (x) { rad(x, -B / 2 + 0.15, 0.38, 0.32); rad(x, B / 2 - 0.15, 0.38, 0.32); });
  } else if (art === 'enteiser') {
    L = 7; B = 2.5;
    rd(-L / 2, L / 2, -B / 2, B / 2, 0.45, 2.4, 0.3, null);
    kk(L / 2 - 0.05, L / 2 + 0.01, -B / 2 + 0.2, B / 2 - 0.2, 1.4, 2.1, '#2b3445');
    var arm = zyl(0.14, 0.12, 5.2, 8); arm.rotateZ(-0.9); arm.translate(-0.2, 4.1, 0); P(arm, '#9aa3ae', 'metall');
    kk(1.6, 2.6, -0.5, 0.5, 5.6, 6.3, '#f4f6f9');
    [L * 0.3, -L * 0.3].forEach(function (x) { rad(x, -B / 2 + 0.2, 0.45, 0.3); rad(x, B / 2 - 0.2, 0.45, 0.3); });
  }
  var farb = [], rest = [], licht = [];
  t.forEach(function (p) { if (!p.f) farb.push(farbig(p.g.clone(), '#ffffff')); else if (p.m === 'leucht') licht.push(farbig(p.g.clone(), p.f)); else rest.push(farbig(p.g.clone(), p.f)); });
  return (fzCache[art] = { teile: t, farb: farb.length ? zusammen(farb) : null, rest: zusammen(rest), licht: licht.length ? zusammen(licht) : null });
}
function zugGeo() {
  var t = [];
  function P(g, f) { t.push(farbig(g, f)); }
  var b = rundKiste(4.1, 2.2, 2.75, 0.45, 0.08); b.translate(0, 0.5, 0); P(b, '#d9372b');
  P(an(new T.BoxGeometry(3.6, 0.9, 2.24), 0, 2.05, 0), '#2b3445');
  P(an(new T.BoxGeometry(4.0, 0.2, 2.23), 0, 1.4, 0), '#f4f5f7');
  var d = rundKiste(3.7, 1.7, 0.25, 0.3, 0.05); d.translate(0, 3.2, 0); P(d, '#c9ced6');
  P(an(new T.BoxGeometry(3.4, 0.4, 1.6), 0, 0.3, 0), '#2b2f36');
  return zusammen(t);
}

/* ---------- Flieger ---------- */
var flugCache = {};
function rumpfTex(farbe, F0) {
  var cw = 256, ch = 512, c = leinwand(cw, ch), x = c.getContext('2d');
  function U(a) { return ((0.75 + a / 360) % 1) * cw; }
  function V(t) { return (1 - t) * ch; }
  x.fillStyle = '#fbfcfe'; x.fillRect(0, 0, cw, ch);
  x.fillStyle = '#dfe6f0'; x.fillRect(U(130), 0, U(230) - U(130), ch);
  x.fillStyle = farbe; x.fillRect(0, V(0.17), cw, ch - V(0.17));
  x.fillRect(U(98) - 4, V(0.9), 8, V(0.17) - V(0.9)); x.fillRect(U(262) - 4, V(0.9), 8, V(0.17) - V(0.9));
  var n = Math.max(6, Math.floor(F0.L * 0.62 / 0.55)), wl = Math.max(3, 0.32 / F0.L * ch);
  x.fillStyle = '#26466f';
  for (var i = 0; i < n; i++) {
    var t = 0.24 + (0.84 - 0.24) * (i + 0.5) / n;
    rrPfad(x, U(74) - 3, V(t) - wl / 2, 6, wl, 2.5); x.fill(); rrPfad(x, U(286) - 3, V(t) - wl / 2, 6, wl, 2.5); x.fill();
  }
  x.fillStyle = '#1b2a43';
  x.fillRect(U(42), V(0.968), U(84) - U(42), V(0.935) - V(0.968)); x.fillRect(U(276), V(0.968), U(318) - U(276), V(0.935) - V(0.968));
  x.strokeStyle = 'rgba(80,95,120,.55)'; x.lineWidth = 1.5;
  [[U(70), V(0.87)], [U(290), V(0.87)], [U(70), V(0.2)], [U(290), V(0.2)]].forEach(function (p) { x.strokeRect(p[0] - 5, p[1] - wl * 1.6, 10, wl * 3.2); });
  return texAus(c, 8);
}
function flugTeile(typ, farbe, FLT, M) {
  var key = typ + '|' + farbe; if (flugCache[key]) return flugCache[key];
  var F0 = FLT[typ], L = F0.L, sp = F0.sp, fw = F0.fw, r = fw / 2, gear = 0.35 + fw * 0.25, cy = gear + r, prop = F0.mot === 'prop';
  var g0 = prop ? { x0: L * 0.14, t0: L * 0.15, pf: 0.25, t1: L * 0.1 } : { x0: L * 0.12, t0: L * 0.24, pf: sp * 0.3, t1: L * 0.065 };
  var th = 0.1 + fw * 0.06, wingH = prop ? cy + r * 0.78 : cy - r * 0.62, hellF = '#e3e8ef', teile = [], motoren = [];
  function P(g, f) { teile.push(farbig(g, f)); }
  /* Rumpf: gedrehtes Profil, Heck leicht nach oben */
  var prof = [[0, 0.16], [0.05, 0.42], [0.14, 0.72], [0.24, 0.93], [0.3, 1], [0.84, 1], [0.9, 0.95], [0.945, 0.8], [0.975, 0.55], [0.993, 0.25], [1, 0.02]];
  var rumpf = new T.LatheGeometry(prof.map(function (p) { return new T.Vector2(Math.max(0.002, p[1] * r), (p[0] - 0.5) * L); }), 22);
  var pa = rumpf.attributes.position, uv = rumpf.attributes.uv, i;
  for (i = 0; i < pa.count; i++) uv.setY(i, pa.getY(i) / L + 0.5);
  rumpf.rotateZ(-PI / 2);
  pa = rumpf.attributes.position;
  for (i = 0; i < pa.count; i++) { var tt = (pa.getX(i) + L / 2) / L; if (tt < 0.3) pa.setY(i, pa.getY(i) + (0.3 - tt) / 0.3 * r * 0.45); }
  rumpf.computeVertexNormals(); rumpf.translate(0, cy, 0);
  /* Flügel */
  var wg = form([[g0.x0, -r], [g0.x0 - g0.pf, -sp / 2], [g0.x0 - g0.pf - g0.t1, -sp / 2], [g0.x0 - g0.t0, -r], [g0.x0 - g0.t0, r], [g0.x0 - g0.pf - g0.t1, sp / 2], [g0.x0 - g0.pf, sp / 2], [g0.x0, r]], th);
  wg.rotateX(PI / 2); wg.translate(0, wingH + th, 0); P(wg, hellF);
  if (!prop) [-1, 1].forEach(function (s) { var wl = form([[0, 0], [-g0.t1, 0], [-g0.t1 * 1.1, fw * 0.55], [-g0.t1 * 0.65, fw * 0.55]], 0.08); wl.translate(g0.x0 - g0.pf, wingH + th * 0.5, s * sp / 2 - 0.04); P(wl, farbe); });
  /* Höhen- und Seitenleitwerk */
  var hx = F0.mot === 'heck' ? -L * 0.39 : -L * 0.36, hs = sp * (prop ? 0.21 : 0.17), hp = prop ? 0.2 : hs * 0.45, r2 = fw * 0.22, sth = th * 0.7;
  var finH0 = cy + r * 0.7, finH1 = finH0 + fw * 1.05 + 0.5, stabH = F0.mot === 'heck' ? finH1 - sth * 0.6 : cy + r * 0.5;
  var hg = form([[hx, -r2], [hx - hp, -(hs + r2)], [hx - hp - L * 0.05, -(hs + r2)], [hx - L * 0.11, -r2], [hx - L * 0.11, r2], [hx - hp - L * 0.05, hs + r2], [hx - hp, hs + r2], [hx, r2]], sth);
  hg.rotateX(PI / 2); hg.translate(0, stabH + sth, 0); P(hg, hellF);
  var fd = 0.16 + fw * 0.03, fin = form([[-L / 2 + L * 0.22, finH0 - r * 0.35], [-L / 2 + L * 0.02, finH0 - r * 0.35], [-L / 2 - L * 0.012, finH1], [-L / 2 + L * 0.09, finH1]], fd);
  fin.translate(0, 0, -fd / 2); P(fin, farbe);
  /* Triebwerke */
  function triebwerk(xa, xb, z, h, rr) {
    var len = xb - xa, g = zyl(rr * 0.82, rr, len, 16); g.rotateZ(-PI / 2); g.translate((xa + xb) / 2, h, z); P(g, '#d7dde6');
    var e = zyl(rr * 0.78, rr * 0.78, 0.05, 16); e.rotateZ(-PI / 2); e.translate(xb + 0.01, h, z); P(e, '#2f3542');
    var b = zyl(rr * 0.86, rr * 0.9, len * 0.24, 16); b.rotateZ(-PI / 2); b.translate(xa + len * 0.12, h, z); P(b, farbe);
  }
  var lagen = F0.mot === 'jet4' ? [0.17, 0.33] : F0.mot === 'heck' ? [] : [prop ? 0.23 : 0.18];
  lagen.forEach(function (q) { [-1, 1].forEach(function (s) {
    var z = s * sp * q, xl = g0.x0 - g0.pf * (sp * q - fw * 0.45) / (sp / 2 - fw * 0.45);
    var len = prop ? L * 0.22 : L * 0.13, br = fw * (prop ? 0.36 : 0.44), xv = xl + len * (prop ? 0.4 : 0.55);
    var h = prop ? wingH + th * 0.4 : wingH - br * 0.6;
    triebwerk(xv - len, xv, z, h, br / 2);
    if (prop) { var sp2 = kug(br * 0.28, 10); sp2.scale(1.5, 1, 1); sp2.translate(xv + 0.08, h, z); P(sp2, '#3a4252'); motoren.push({ x: xv + 0.16, z: z, h: h, r: Math.min(1.35, sp * 0.095) }); }
    else P(an(new T.BoxGeometry(len * 0.55, br * 0.5, 0.12), xv - len * 0.5, h + br * 0.48, z), hellF);
  }); });
  if (F0.mot === 'heck') [-1, 1].forEach(function (s) {
    var x0 = -L * 0.2, len = L * 0.16, br = fw * 0.42, h = cy + r * 0.4;
    triebwerk(x0 - len, x0, s * (fw / 2 + 0.55), h, br / 2);
    P(an(new T.BoxGeometry(len * 0.5, br * 0.28, 0.5), x0 - len * 0.5, h, s * (fw / 2 + 0.2)), hellF);
  });
  /* Fahrwerk (eingeklappt, sobald er fliegt) */
  var raeder = [], wr = gear * 0.42;
  function rad1(x, z) {
    var w = zyl(wr, wr, wr * 0.8, 12); w.rotateX(PI / 2); w.translate(x, wr, z); raeder.push(farbig(w, '#2b2f36'));
    var hs2 = Math.max(0.05, cy - r * 0.6 - wr), st = zyl(0.06, 0.06, hs2, 6); st.translate(x, wr + hs2 / 2, z); raeder.push(farbig(st, '#9aa3ae'));
  }
  rad1(L / 2 - fw * 1.4, 0); [-1, 1].forEach(function (s) { rad1(g0.x0 - g0.t0 * 0.5, s * (fw * 0.45 + 0.3)); });
  var tex = rumpfTex(farbe, F0);
  var C = {
    rumpf: rumpf, rumpfMat: new T.MeshStandardMaterial({ map: tex, roughness: 0.3, metalness: 0.12 }), teile: zusammen(teile), raeder: zusammen(raeder),
    motoren: motoren, tipX: g0.x0 - g0.pf - g0.t1 * 0.5, wingH: wingH + th * 0.5, sp: sp, L: L, cy: cy, r: r, finH: finH1, gear: gear
  };
  return (flugCache[key] = C);
}

/* ================= Die Welt ================= */
function Welt3D(feld, Q) {
  T = window.THREE; WEISS = new T.Color(1, 1, 1); SCHWARZ = new T.Color(0, 0, 0);
  var R = this, K0 = Q.K, TT = K0.T_TIEFE, YP = K0.Y_PROM, YS0 = K0.Y_STR0, YS1 = K0.Y_STR1;
  var handy = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || Math.min(screen.width, screen.height) < 600;
  var r = new T.WebGLRenderer({ antialias: true, powerPreference: handy ? 'default' : 'high-performance' });
  if (window.SpielBilder) SpielBilder.drei(T, r, null);   // nach einem Handy-Ausfall: Licht und Spiegelungen neu
  r.setPixelRatio(Math.min(handy ? 1.6 : 2, window.devicePixelRatio || 1));
  r.shadowMap.enabled = true; r.shadowMap.type = handy ? T.PCFShadowMap : T.PCFSoftShadowMap;
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.1; r.localClippingEnabled = true;
  r.domElement.className = 'fh-3d';
  feld.insertBefore(r.domElement, feld.firstChild);
  var rand = document.createElement('div');   /* weicher dunkler Rand wie bei einem Foto – gibt Tiefe */
  rand.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 75% 70% at 50% 52%,rgba(0,0,0,0) 58%,rgba(10,25,45,.26) 100%)';
  feld.insertBefore(rand, r.domElement.nextSibling);
  this.canvas = r.domElement;
  var sz = new T.Scene(), kam = new T.PerspectiveCamera(FOV, 1, 0.5, 3000);
  var W = 1, H = 1, ray = new T.Raycaster(), ebene = new T.Plane(new T.Vector3(0, 1, 0), 0), tv = new T.Vector3(), tv2 = new T.Vector2(), tm = new T.Matrix4(), tq = new T.Quaternion(), ts = new T.Vector3(), te = new T.Euler(), tc = new T.Color();
  var maxTex = Math.min(4096, r.capabilities.maxTextureSize || 4096);

  /* Spiegelungen: helle Kuppel als Umgebung (für Glas und Lack) */
  var es = new T.Scene(), kup = new T.Mesh(new T.SphereGeometry(10, 24, 12), new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true }));
  var kp = kup.geometry.attributes.position, kc = new Float32Array(kp.count * 3), i;
  for (i = 0; i < kp.count; i++) { var hy = kp.getY(i) / 10, c0 = hy > 0 ? 0.62 + hy * 0.5 : 0.28 + (hy + 1) * 0.14; kc[i * 3] = c0 * 0.96; kc[i * 3 + 1] = c0; kc[i * 3 + 2] = c0 * 1.06; }
  kup.geometry.setAttribute('color', new T.BufferAttribute(kc, 3)); es.add(kup);
  [[4, 6, 2], [-5, 4, -3], [0, 8, -6]].forEach(function (p) { var m = new T.Mesh(new T.PlaneGeometry(4, 2), new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide })); m.position.set(p[0], p[1], p[2]); m.lookAt(0, 0, 0); es.add(m); });
  var pm = new T.PMREMGenerator(r); sz.environment = pm.fromScene(es, 0.03).texture; pm.dispose(); sz.environmentIntensity = 0.55;

  /* Licht */
  var hemi = new T.HemisphereLight(0xffffff, 0x6b7a5a, 1.5); sz.add(hemi);
  var sonne = new T.DirectionalLight(0xfff1dc, 2.3); sonne.castShadow = true;
  var sk = handy ? 1024 : 2048; sonne.shadow.mapSize.set(sk, sk); sonne.shadow.bias = -0.0005; sonne.shadow.normalBias = 0.04;
  sz.add(sonne); sz.add(sonne.target);
  var SONNE = new T.Vector3(-0.38, 1, 0.42).normalize(), schattenWeit = 0;
  sz.fog = new T.Fog(0xbfe3ff, 200, 900);

  /* Materialien */
  var M = {
    matt: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }),
    glanz: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.06 }),
    metall: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.6 }),
    glas: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, metalness: 0.15, transparent: true, opacity: 0.3, depthWrite: false }),
    fenster: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.25, emissive: 0xffd28a, emissiveIntensity: 0 }),
    lampe: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: 0xfff0c8, emissiveIntensity: 0.15 }),
    leucht: new T.MeshBasicMaterial({ vertexColors: true }),
    flug: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.2 }),
    scheibe: new T.MeshBasicMaterial({ color: 0x3c465f, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide }),
    rot: new T.MeshBasicMaterial({ color: 0xff3b30 }), gruen: new T.MeshBasicMaterial({ color: 0x34c759 }), blitz: new T.MeshBasicMaterial({ color: 0xffffff })
  };
  var farbMats = {};
  function farbMat(f) { return farbMats[f] || (farbMats[f] = new T.MeshStandardMaterial({ color: f, roughness: 0.3, metalness: 0.22 })); }
  var farben = {};
  function fc(f) { return farben[f] || (farben[f] = new T.Color(f)); }

  /* Leuchtpunkte für die Nacht (weicher Schein um Laternen) */
  var scheinTex = (function () { var c = leinwand(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,236,190,1)'); g.addColorStop(0.35, 'rgba(255,214,150,.45)'); g.addColorStop(1, 'rgba(255,214,150,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return texAus(c); })();
  var scheinMat = new T.SpriteMaterial({ map: scheinTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 });

  /* ---- Figuren als Instanzen ---- */
  var MG = menschGeos(), MAXM = handy ? 700 : 1100;
  function im(geo, mat, n, schatten) { var m = new T.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = schatten !== false; m.receiveShadow = true; m.instanceMatrix.setUsage(T.DynamicDrawUsage); sz.add(m); return m; }
  var figMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), figMatV = new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.55 });
  var IM = {
    koerper: im(MG.koerper, figMatV, MAXM), beinL: im(MG.bein, figMatV, MAXM), beinR: im(MG.bein, figMatV, MAXM),
    armL: im(MG.arm, figMat, MAXM), armR: im(MG.arm, figMat, MAXM), handL: im(MG.hand, figMat, MAXM, false), handR: im(MG.hand, figMat, MAXM, false),
    kopf: im(MG.kopf, figMat, MAXM), haar: im(MG.haar, figMat, MAXM, false), lang: im(MG.lang, figMat, MAXM, false), rucksack: im(MG.rucksack, figMat, 400),
    koffer: im(MG.koffer, figMatV, MAXM), tuete: im(MG.tuete, figMat, 300), hut: im(MG.hut, figMat, 200), ring: im(MG.ring, new T.MeshBasicMaterial({ color: 0xffc83c, transparent: true, opacity: 0.85 }), 40, false),
    gepaeck: im(new T.BoxGeometry(0.48, 0.32, 0.36), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }), 60),
    kiste: im(new T.BoxGeometry(0.55, 0.09, 0.5), new T.MeshStandardMaterial({ color: 0xc9d2de, roughness: 0.5 }), 24)
  };
  for (var k in IM) { if (k !== 'ring') IM[k].setColorAt(0, WEISS); }
  var HIMMEL = { wiese: '#bfe3ff', berge: '#c4e0f5', hafen: '#b9e2fb', stadt: '#c9dff0', palmen: '#a6e3ff', schnee: '#dfeaf5', wueste: '#f1ddb5', zukunft: '#2a2f66' };

  /* ---- Gruppen ---- */
  var statisch = new T.Group(), seile = new T.Group(), dyn = new T.Group();
  sz.add(statisch); sz.add(seile); sz.add(dyn);
  var personal = [], lampen = [], boote = [], zug = [], zugClip = [new T.Plane(new T.Vector3(1, 0, 0), 0), new T.Plane(new T.Vector3(-1, 0, 0), 0)];
  var zugMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.1, clippingPlanes: zugClip, clipShadows: true });
  var bauKey = '', seilKey = '', texturen = [], gateTafel = null, gateZiel = null, bruecke = null, treppe = null, stauM = null, wahlM = null;
  var pool = {}, flugGr = [], hoehen = {}, welt = null, nachtWert = -1, uhr0 = performance.now(), uhr = 0;

  function leeren(gr) {
    for (var j = gr.children.length - 1; j >= 0; j--) {
      var o = gr.children[j]; gr.remove(o);
      o.traverse(function (x) { if (x.geometry && !x.userData.teilt) x.geometry.dispose(); });
    }
  }

  /* ================= Aufbau der festen Welt ================= */
  function schluessel(L) {
    var S = L.S, k2 = [S.fh, L.flTyp, L.weltName, S.linie.farbe, S.linie.name, L.gateSitzZahl, L.bauIndex, L.F.kurz];
    L.zonen.forEach(function (z) { k2.push(z.id + (L.lv(z.id) ? '1' : '0') + L.serverZahl(z.id)); });
    return k2.join('|');
  }
  function bauen(L) {
    leeren(statisch); personal = []; lampen = []; boote = []; zug = []; hoehen = {}; gateTafel = null;
    texturen.forEach(function (t) { t.dispose(); }); texturen = [];
    welt = L.welt;
    var Kx = new Kasten(), S = L.S, WB = L.WB, L0 = L.L0, FT = L.FT, X1 = L.terminalX1, w = L.welt, j, x, y;
    var zN = L.zonenNach, bi = L.bauIndex, naechst = bi >= 0 ? L.F.st[bi] : '', lv = L.lv;

    /* --- Boden: gemalt (Gras, Startbahn, Straße, Fußböden) --- */
    var X0 = WB.x0 - 70, Y0 = WB.y0 - 60, XE = WB.x1 + 70, YE = WB.y1 + 60;
    var kpx = Math.min(handy ? 8 : 10, maxTex / (XE - X0), maxTex / (YE - Y0));
    var bc = document.createElement('canvas'), bx; bc.width = Math.ceil((XE - X0) * kpx); bc.height = Math.ceil((YE - Y0) * kpx); bx = bc.getContext('2d');   // (wird nach einem Ausfall ganz neu gemalt)
    bx.setTransform(kpx, 0, 0, kpx, -X0 * kpx, -Y0 * kpx);
    Q.malBoden(bx, kpx, X0, Y0, XE, YE);
    var btex = texAus(bc, Math.min(8, r.capabilities.getMaxAnisotropy())); texturen.push(btex);
    var bg = new T.PlaneGeometry(XE - X0, YE - Y0); bg.rotateX(-PI / 2); bg.translate((X0 + XE) / 2, 0, (Y0 + YE) / 2);
    var boden = new T.Mesh(bg, new T.MeshStandardMaterial({ map: btex, roughness: 0.92, color: 0xe4e4e4 })); boden.receiveShadow = true; statisch.add(boden);
    var weit = new T.PlaneGeometry(4000, 4000); weit.rotateX(-PI / 2); weit.translate((X0 + XE) / 2, -0.05, (Y0 + YE) / 2);
    var weitM = new T.Mesh(weit, new T.MeshStandardMaterial({ color: col(w.gras).multiplyScalar(new T.Color(0xe4e4e4).r), roughness: 1 })); weitM.receiveShadow = true; statisch.add(weitM);
    if (w.wasser) {
      var yW = YS1 + 0.6 + (w.sand ? 3.4 : 1.6), wg = new T.PlaneGeometry(4000, 2000); wg.rotateX(-PI / 2); wg.translate((X0 + XE) / 2, 0.03, yW + 1000);
      var wm = new T.Mesh(wg, new T.MeshStandardMaterial({ color: w.wasser, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.88 })); wm.receiveShadow = true; statisch.add(wm);
      if (!w.sand) Kx.box('matt', '#b9b2a4', X0 - 200, yW - 0.25, XE + 200, yW + 0.05, -0.6, 0.12);
    }

    /* --- Terminal: Puppenhaus ohne Dach --- */
    var wand = '#efe9de', kante = '#cfc6b6', rahm = '#76839a', glasF = '#b9e3fa';
    Kx.box('matt', rahm, -0.3, -0.28, X1 + 0.3, 0.05, 0, 0.28);
    for (x = 0; x <= X1 + 0.01; x += 3) Kx.box('metall', rahm, x - 0.09, -0.22, x + 0.09, -0.02, 0, 4.3);
    Kx.box('metall', rahm, -0.3, -0.28, X1 + 0.3, 0.05, 4.1, 4.42);
    Kx.box('glas', glasF, 0, -0.16, X1, -0.08, 0.28, 4.1);
    Kx.box('matt', wand, -0.32, -0.28, 0, TT + 0.32, 0, 4.42); Kx.box('matt', kante, -0.38, -0.32, 0.04, TT + 0.36, 4.42, 4.58);
    Kx.box('matt', wand, X1, -0.28, X1 + 0.32, TT + 0.32, 0, 4.42); Kx.box('matt', kante, X1 - 0.04, -0.32, X1 + 0.38, TT + 0.36, 4.42, 4.58);
    [[0, 6.5], [9.5, X1]].forEach(function (s) {
      if (s[1] - s[0] < 0.2) return;
      Kx.box('matt', wand, s[0], TT, s[1], TT + 0.3, 0, 0.85); Kx.box('matt', kante, s[0], TT - 0.02, s[1], TT + 0.32, 0.85, 0.95);
      Kx.box('glas', glasF, s[0], TT + 0.11, s[1], TT + 0.19, 0.95, 2.7);
      for (var px2 = s[0] + 3; px2 < s[1] - 0.5; px2 += 3) Kx.box('metall', rahm, px2 - 0.06, TT + 0.08, px2 + 0.06, TT + 0.22, 0.95, 2.75);
      Kx.box('metall', rahm, s[0], TT + 0.06, s[1], TT + 0.24, 2.7, 2.86);
    });
    Kx.box('metall', rahm, 6.3, TT - 0.05, 6.55, TT + 0.35, 0, 3.0); Kx.box('metall', rahm, 9.45, TT - 0.05, 9.7, TT + 0.35, 0, 3.0);
    Kx.box('glas', glasF, 6.55, TT + 0.1, 7.5, TT + 0.18, 0, 2.6); Kx.box('glas', glasF, 8.5, TT + 0.1, 9.45, TT + 0.18, 0, 2.6);
    Kx.box('glanz', '#f4f6f9', 5.3, TT - 0.4, 10.7, TT + 2.9, 3.0, 3.22); Kx.box('glanz', L.S.linie.farbe, 5.3, TT + 2.85, 10.7, TT + 2.95, 2.9, 3.22);
    Kx.zyl('metall', rahm, 5.6, TT + 2.6, 0.07, 0.07, 0, 3.0, 8); Kx.zyl('metall', rahm, 10.4, TT + 2.6, 0.07, 0.07, 0, 3.0, 8);
    /* Innenwände mit Durchgängen */
    function trenn(xw, luecken) {
      var ya = 0;
      luecken.concat([[TT, TT]]).forEach(function (l) { if (l[0] - ya > 0.1) { Kx.box('matt', '#e6ebf2', xw - 0.09, ya, xw + 0.09, l[0], 0, 1.75); Kx.box('matt', '#b9c2cf', xw - 0.11, ya, xw + 0.11, l[0], 1.75, 1.85); } ya = l[1]; });
    }
    trenn(16, [[3.5, 5.2]]);
    if (zN.sicherheit) trenn(29, [[YP - 2.2, YP + 2.2]]);
    trenn(L.promX1, [[YP - 2.2, YP + 2.2]]);
    /* Schild mit dem Namen des Flughafens oben auf der Glasfront */
    var nt = textTafel('✈ ' + L.F.kurz, '#1f2c4f', '#ffffff', 1024, 128, L.schrift);
    var nb = Math.min(X1 - 4, Math.max(10, L.F.kurz.length * 1.05 + 4)), nm = new T.Mesh(new T.PlaneGeometry(nb, nb / 8), new T.MeshStandardMaterial({ map: nt, roughness: 0.5 }));
    nm.position.set(Math.min(X1 / 2, 16 + nb / 2), 4.42 + nb / 16, -0.12); nm.castShadow = true; statisch.add(nm);
    Kx.box('glanz', '#1f2c4f', nm.position.x - nb / 2 - 0.1, -0.2, nm.position.x + nb / 2 + 0.1, -0.13, 4.42, 4.42 + nb / 8 + 0.06);

    /* --- Promenade: Bänke und Pflanzen auf freien Plätzen --- */
    function pflanze(px2, py, rr) { Kx.zyl('glanz', '#c9b89b', px2, py, rr * 0.8, rr, 0, rr * 1.1, 10); Kx.kug('matt', '#4f9e5a', px2, py, rr * 1.5, rr * 1.05, 0.9, 10); Kx.kug('matt', '#6fbf6c', px2 - rr * 0.25, py - rr * 0.2, rr * 2.0, rr * 0.6, 1, 8); }
    function bank(x0, y0, b, blick) { Kx.box('glanz', '#7f92b0', x0, y0, x0 + b, y0 + 0.62, 0.38, 0.48); Kx.box('glanz', '#a8b8d0', x0, blick > 0 ? y0 - 0.02 : y0 + 0.5, x0 + b, blick > 0 ? y0 + 0.1 : y0 + 0.64, 0.45, 0.92); Kx.box('metall', '#8d97a6', x0 + 0.1, y0 + 0.25, x0 + b - 0.1, y0 + 0.37, 0, 0.38); }
    for (var sx = L.promX0; sx < L.promX1 - 4; sx += 9) {
      var hatN = false, hatS = false;
      L.zonen.forEach(function (zz) { if ((zz.art === 'laden' || zz.art === 'klein') && Math.abs(zz.x0 - sx) < 0.1) { if (zz.nord) hatN = true; else hatS = true; } });
      [[!hatN, 0, YP - 2], [!hatS, YP + 2, TT]].forEach(function (q) {
        if (!q[0]) return;
        var xa = sx, xb = Math.min(sx + 9, L.promX1), cy2 = (q[1] + q[2]) / 2, bw = (xb - xa - 2.4) / 3;
        for (var rr2 = 0; rr2 < 2; rr2++) for (var ii = 0; ii < 3; ii++) bank(xa + 1.4 + ii * bw, cy2 - 1.25 + rr2 * 1.9, bw - 0.4, rr2 ? 1 : -1);
        pflanze(xa + 0.9, q[1] + 0.9, 0.5); pflanze(xb - 0.9, q[2] - 0.9, 0.5);
      });
    }
    for (var pq = L.promX0 + 9; pq < L.promX1 - 0.5; pq += 9) { pflanze(pq, YP - 1.55, 0.45); pflanze(pq, YP + 1.55, 0.45); }

    /* --- die Stationen --- */
    L.zonen.forEach(function (z) {
      var l = lv(z.id);
      hoehen[z.id] = 2.4;
      if (z.art === 'ankunft') { haltestelle(z); hoehen[z.id] = 3.4; return; }
      if (z.art === 'abflug') { hoehen[z.id] = FT.fw * 1.6 + 2.5; return; }
      if (!l) { baustelle(z, z.id === naechst); return; }
      if (z.art === 'checkin') checkin(z);
      else if (z.art === 'sicherheit') kontrolle(z);
      else if (z.art === 'laden' || z.art === 'klein') laden(z);
      else if (z.art === 'gate') gate(z);
      else aussen(z);
    });

    function stab(x0, y0, x1, y1, h, f) {   /* Absperrung mit rot-weißen Brettern */
      var dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), n = Math.max(1, Math.round(l / 1.6));
      for (var q = 0; q <= n; q++) { var px2 = x0 + dx * q / n, py = y0 + dy * q / n; Kx.zyl('matt', '#8d97a6', px2, py, 0.05, 0.05, 0, h + 0.1, 6); }
      for (q = 0; q < n; q++) {
        var a0 = q / n, a1 = (q + 1) / n, xa = x0 + dx * a0, ya = y0 + dy * a0, xb = x0 + dx * a1, yb = y0 + dy * a1;
        Kx.box('glanz', q % 2 ? '#ffffff' : (f || '#e0453a'), Math.min(xa, xb) - 0.03, Math.min(ya, yb) - 0.03, Math.max(xa, xb) + 0.03, Math.max(ya, yb) + 0.03, h - 0.22, h);
      }
    }
    function baustelle(z, istNaechst) {
      var aussen2 = z.art === 'feld' || z.art === 'land', m = 0.35;
      stab(z.x0 + m, z.y0 + m, z.x1 - m, z.y0 + m, 0.85); stab(z.x1 - m, z.y0 + m, z.x1 - m, z.y1 - m, 0.85);
      stab(z.x0 + m, z.y1 - m, z.cx - 1.2, z.y1 - m, 0.85); stab(z.cx + 1.2, z.y1 - m, z.x1 - m, z.y1 - m, 0.85); stab(z.x0 + m, z.y0 + m, z.x0 + m, z.y1 - m, 0.85);
      for (var q = 0; q < 3; q++) { var kx = z.x0 + 1.3 + q * 0.95, ky = z.y1 - 1.1; Kx.geo('glanz', '#ff8a1a', new T.ConeGeometry(0.22, 0.65, 10), kx, ky, 0.33); Kx.zyl('glanz', '#ffffff', kx, ky, 0.15, 0.12, 0.3, 0.4, 10); Kx.box('matt', '#ff8a1a', kx - 0.25, ky - 0.25, kx + 0.25, ky + 0.25, 0, 0.04); }
      Kx.box('matt', '#b48a5a', z.x1 - 2.6, z.y0 + 1.0, z.x1 - 1.0, z.y0 + 2.2, 0, 0.18);
      for (q = 0; q < 3; q++) Kx.box('matt', '#c9774a', z.x1 - 2.5 + (q % 2) * 0.1, z.y0 + 1.1, z.x1 - 1.1, z.y0 + 2.1, 0.18 + q * 0.22, 0.38 + q * 0.22);
      if (istNaechst && aussen2) {   /* Kran über der nächsten Baustelle */
        var kx2 = z.x0 + 1.8, ky2 = z.y0 + 1.8, kh = 10;
        Kx.box('metall', '#f2c230', kx2 - 0.3, ky2 - 0.3, kx2 + 0.3, ky2 + 0.3, 0, kh);
        for (var e = 1; e < kh; e += 1.2) Kx.box('metall', '#d9a51e', kx2 - 0.34, ky2 - 0.34, kx2 + 0.34, ky2 + 0.34, e, e + 0.08);
        Kx.box('metall', '#f2c230', kx2 - 2.5, ky2 - 0.2, kx2 + 8, ky2 + 0.2, kh, kh + 0.45);
        Kx.box('glanz', '#3a4150', kx2 - 2.6, ky2 - 0.5, kx2 - 1.4, ky2 + 0.5, kh - 0.4, kh + 0.6);
        Kx.box('glanz', '#e8eef5', kx2 + 0.3, ky2 - 0.45, kx2 + 1.2, ky2 + 0.45, kh - 1.1, kh);
        Kx.box('metall', '#3a4252', kx2 + 6.4, ky2 - 0.02, kx2 + 6.44, ky2 + 0.02, 2.2, kh);
        Kx.box('glanz', '#2a63d6', kx2 + 5.7, ky2 - 0.6, kx2 + 7.1, ky2 + 0.6, 1.4, 2.2);
        hoehen[z.id] = kh + 1;
      } else hoehen[z.id] = aussen2 ? 2.2 : 1.6;
    }
    function haltestelle(z) {
      Kx.box('glas', '#cfe6f7', 1.0, 20.0, 4.6, 20.08, 0.25, 2.35);
      [[1.0, 20.05], [4.6, 20.05], [1.0, 21.35], [4.6, 21.35]].forEach(function (p) { Kx.zyl('metall', '#7d8aa0', p[0], p[1], 0.05, 0.05, 0, 2.5, 8); });
      Kx.box('glanz', '#5a7fbf', 0.8, 19.85, 4.8, 21.6, 2.5, 2.66);
      Kx.box('glanz', '#8fa7cf', 1.3, 20.15, 4.3, 20.6, 0.42, 0.5); Kx.box('leucht', '#d8e8fb', 3.7, 20.12, 4.5, 20.2, 0.6, 2.1);
      Kx.zyl('metall', '#7d8aa0', 5.3, 21.9, 0.05, 0.05, 0, 2.6, 8); Kx.geo('glanz', '#f2c94c', drehX(zyl(0.32, 0.32, 0.06, 18)), 5.3, 21.9, 2.35); Kx.geo('glanz', '#2fa36b', drehX(zyl(0.24, 0.24, 0.08, 18)), 5.3, 21.92, 2.35);
      Kx.zyl('metall', '#7d8aa0', 15.8, 22.0, 0.05, 0.05, 0, 2.3, 8); Kx.box('glanz', '#f6c419', 15.3, 21.97, 16.3, 22.03, 1.95, 2.35);
    }
    function personalDazu(px2, py, f, gier) { personal.push({ x: px2, y: py, farbe: col(f), gier: gier || 0 }); }
    function checkin(z) {
      var n = L.serverZahl('checkin'), f = S.linie.farbe;
      Kx.box('matt', '#58637a', z.x0 + 0.7, 0.45, z.x1 - 0.7, 1.11, 0, 0.48);
      Kx.box('glanz', '#2b303c', z.x0 + 0.75, 0.5, z.x1 - 0.75, 1.06, 0.48, 0.54);
      Kx.box('matt', '#2c3342', z.x0 + 0.5, 0.32, z.x0 + 1.55, 1.24, 0, 1.35);
      for (j = 0; j < 6; j++) {
        var P = L.schalterLage(z, j), auf = j < n;
        Kx.box('glanz', auf ? '#ffffff' : '#e1e5eb', P.x - 0.85, 2.05, P.x + 0.85, 2.85, 0, 1.04);
        Kx.box('glanz', auf ? f : '#c9d0da', P.x - 0.86, 2.79, P.x + 0.86, 2.88, 0.12, 0.92);
        Kx.box('matt', '#d3d9e1', P.x - 0.88, 2.0, P.x + 0.88, 2.9, 1.04, 1.1);
        if (auf) { Kx.box('glanz', '#2f3a4d', P.x - 0.3, 2.12, P.x + 0.3, 2.18, 1.1, 1.48); Kx.box('leucht', '#9cc8ff', P.x - 0.26, 2.185, P.x + 0.26, 2.19, 1.14, 1.44); }
        Kx.box('glanz', '#c3ccd8', P.x + 0.92, 2.15, P.x + 1.54, 2.75, 0, 0.3); Kx.box('matt', '#3a4252', P.x + 1.0, 1.1, P.x + 1.46, 2.15, 0.26, 0.3);
        if (auf) personalDazu(P.px, P.py, dunkel(f, 0.15), 0);
      }
      var tt = textTafel('✈  ' + S.linie.name, f, '#ffffff', 1024, 128, L.schrift), tb = z.x1 - z.x0 - 2.4;
      var tm2 = new T.Mesh(new T.PlaneGeometry(tb, tb / 8), new T.MeshStandardMaterial({ map: tt, roughness: 0.5 }));
      tm2.position.set(z.cx, 2.95 + tb / 16, 1.15); tm2.castShadow = true; statisch.add(tm2);
      Kx.box('glanz', dunkel(f, 0.3), z.cx - tb / 2 - 0.08, 1.05, z.cx + tb / 2 + 0.08, 1.13, 2.9, 3.0 + tb / 8);
      Kx.box('metall', '#9aa3ae', z.cx - tb / 2 + 0.3, 1.07, z.cx - tb / 2 + 0.35, 1.11, 3.0 + tb / 8, 4.4); Kx.box('metall', '#9aa3ae', z.cx + tb / 2 - 0.35, 1.07, z.cx + tb / 2 - 0.3, 1.11, 3.0 + tb / 8, 4.4);
      hoehen[z.id] = 4.6;
    }
    function kontrolle(z) {
      var n = L.serverZahl('sicherheit'), x0 = z.x0;
      for (j = 0; j < 6; j++) {
        var yj = L.spurY(j), auf = j < n;
        Kx.box('matt', auf ? '#58637a' : '#cbd1da', x0 + 4.7, yj - 1.2, x0 + 11.3, yj - 0.48, 0, 0.72);
        Kx.box('glanz', auf ? '#353b48' : '#dde1e8', x0 + 4.75, yj - 1.15, x0 + 11.25, yj - 0.53, 0.72, 0.76);
        Kx.box('glanz', auf ? '#8b98ad' : '#e2e6ec', x0 + 6.3, yj - 1.5, x0 + 8.4, yj - 0.18, 0, 1.55);
        Kx.box('matt', '#232a36', x0 + 6.27, yj - 1.22, x0 + 8.43, yj - 0.46, 0.76, 1.3);
        Kx.box('leucht', auf ? '#7be0a0' : '#e6e9ee', x0 + 6.6, yj - 1.42, x0 + 8.1, yj - 1.32, 1.55, 1.6);
        Kx.box('glanz', auf ? '#9aa6b8' : '#e2e6ec', x0 + 9.1, yj - 0.75, x0 + 9.5, yj - 0.55, 0, 2.15); Kx.box('glanz', auf ? '#9aa6b8' : '#e2e6ec', x0 + 9.1, yj + 0.55, x0 + 9.5, yj + 0.75, 0, 2.15);
        Kx.box('glanz', auf ? '#7d8aa0' : '#e2e6ec', x0 + 9.05, yj - 0.78, x0 + 9.55, yj + 0.78, 2.05, 2.3);
        if (auf) { Kx.box('leucht', '#7be0a0', x0 + 9.12, yj - 0.5, x0 + 9.48, yj + 0.5, 2.3, 2.33); personalDazu(x0 + 9.3, yj + 1.05, '#2d4370', -PI / 2); }
      }
      hoehen[z.id] = 2.8;
    }
    function laden(z) {
      var D = L.ST[z.id], f = D.farbe || '#6b7a8f', n = z.nord, yF = n ? z.y1 : z.y0, klo = z.id === 'toiletten', ii;
      Kx.box('matt', '#e6ebf2', z.x0 - 0.08, Math.min(z.y0, z.y1), z.x0 + 0.08, Math.max(z.y0, z.y1), 0, 2.2);
      Kx.box('matt', '#e6ebf2', z.x1 - 0.08, Math.min(z.y0, z.y1), z.x1 + 0.08, Math.max(z.y0, z.y1), 0, 2.2);
      Kx.box('glas', glasF, z.x0 + 0.1, yF - 0.04, z.cx - 1.1, yF + 0.04, 0, 2.2); Kx.box('glas', glasF, z.cx + 1.1, yF - 0.04, z.x1 - 0.1, yF + 0.04, 0, 2.2);
      Kx.box('metall', '#9aa3ae', z.cx - 1.16, yF - 0.06, z.cx - 1.04, yF + 0.06, 0, 2.2); Kx.box('metall', '#9aa3ae', z.cx + 1.04, yF - 0.06, z.cx + 1.16, yF + 0.06, 0, 2.2);
      Kx.box('glanz', klo ? '#3c8fb8' : f, z.x0, yF - 0.14, z.x1, yF + 0.14, 2.2, 2.62);
      Kx.box('glanz', hell(klo ? '#3c8fb8' : f, 0.35), z.x0, yF - 0.16, z.x1, yF + 0.16, 2.58, 2.66);
      var schild = emoTafel(D.sym, klo ? '#3c8fb8' : f), sm = new T.Mesh(new T.PlaneGeometry(1.25, 1.25), new T.MeshStandardMaterial({ map: schild, roughness: 0.5, transparent: true }));
      sm.position.set(z.cx, 3.32, yF + 0.17); statisch.add(sm);
      Kx.box('metall', '#9aa3ae', z.cx - 0.04, yF + 0.1, z.cx + 0.04, yF + 0.14, 2.66, 2.72);
      if (klo) {
        for (ii = 0; ii < 3; ii++) {
          var Lk = L.schalterLage(z, ii), ky = n ? 0.25 : TT - 2.75;
          Kx.box('glanz', '#ffffff', Lk.x - 1.15, ky, Lk.x + 1.15, ky + 2.5, 0, 2.0);
          Kx.box('glanz', '#3c8fb8', Lk.x - 0.5, n ? ky + 2.48 : ky - 0.02, Lk.x + 0.5, n ? ky + 2.52 : ky + 0.02, 0.05, 1.9);
        }
        Kx.box('glanz', '#ffffff', z.x0 + 0.5, n ? 4.2 : TT - 5.0, z.x0 + 1.6, n ? 5.0 : TT - 4.2, 0, 0.85); Kx.box('glanz', '#ffffff', z.x1 - 1.6, n ? 4.2 : TT - 5.0, z.x1 - 0.5, n ? 5.0 : TT - 4.2, 0, 0.85);
        hoehen[z.id] = 3.9; return;
      }
      var ty = n ? 1.45 : TT - 2.2;
      Kx.box('glanz', '#ffffff', z.x0 + 1, ty, z.x1 - 1, ty + 0.75, 0, 1.0);
      Kx.box('glanz', f, z.x0 + 1, n ? ty + 0.7 : ty - 0.03, z.x1 - 1, n ? ty + 0.78 : ty + 0.05, 0.12, 0.9);
      Kx.box('matt', '#d9dfe7', z.x0 + 0.95, ty - 0.03, z.x1 - 0.95, ty + 0.78, 1.0, 1.05);
      for (ii = 0; ii < 5; ii++) Kx.box('glanz', ii % 2 ? f : hell(f, 0.5), z.x0 + 1.5 + ii * (z.b - 3) / 5, ty + 0.15, z.x0 + 1.5 + ii * (z.b - 3) / 5 + 0.45, ty + 0.55, 1.05, 1.32);
      var m2 = L.serverZahl(z.id); for (ii = 0; ii < m2; ii++) { var L2 = L.schalterLage(z, ii); personalDazu(L2.px, L2.py, dunkel(f, 0.2), n ? 0 : PI); }
      var art = L.LADENDEKO[z.id] || 'regale', y1 = n ? 4.0 : TT - 4.0, y2 = n ? 6.0 : TT - 6.0, xs = [z.x0 + 1.6, z.x1 - 1.6];
      if (art === 'tische') xs.forEach(function (tx) { [y1, y2].forEach(function (tyy) {
        Kx.zyl('glanz', '#ffffff', tx, tyy, 0.42, 0.42, 0.72, 0.78, 16); Kx.zyl('metall', '#9aa3ae', tx, tyy, 0.05, 0.05, 0, 0.72, 6);
        for (var s3 = 0; s3 < 3; s3++) { var a = s3 / 3 * PI * 2 + 0.5, cx2 = tx + Math.cos(a) * 0.68, cy2 = tyy + Math.sin(a) * 0.68; Kx.zyl('glanz', hell(f, 0.45), cx2, cy2, 0.2, 0.2, 0.42, 0.5, 10); Kx.zyl('metall', '#9aa3ae', cx2, cy2, 0.03, 0.03, 0, 0.42, 5); Kx.box('glanz', hell(f, 0.3), cx2 + Math.cos(a) * 0.16 - 0.15, cy2 + Math.sin(a) * 0.16 - 0.15, cx2 + Math.cos(a) * 0.16 + 0.15, cy2 + Math.sin(a) * 0.16 + 0.15, 0.5, 0.85); }
      }); });
      else if (art === 'sofas') xs.forEach(function (tx) { [y1, y2].forEach(function (tyy) { Kx.box('glanz', '#b8860b', tx - 0.9, tyy - 0.4, tx + 0.9, tyy + 0.4, 0, 0.45); Kx.box('glanz', '#e8c77a', tx - 0.75, tyy - 0.28, tx + 0.75, tyy + 0.25, 0.45, 0.6); Kx.box('glanz', '#9a700a', tx - 0.9, tyy + 0.22, tx + 0.9, tyy + 0.4, 0.45, 0.95); }); });
      else if (art === 'spiel') {
        var bunt = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff'];
        for (ii = 0; ii < 9; ii++) Kx.kug('glanz', bunt[ii % 5], z.x0 + 1.4 + (ii * 1.9) % (z.b - 2.4), (n ? 3.6 : TT - 6.4) + (ii * 1.3) % 2.8, 0.3, 0.3 + (ii % 3) * 0.08, 1, 10);
        var rx = z.x1 - 2.6, ry = n ? 4.0 : TT - 6.0;
        Kx.box('glanz', '#4d96ff', rx, ry, rx + 1.4, ry + 0.6, 0, 1.6); var rut = new T.BoxGeometry(2.2, 0.08, 0.9); rut.rotateZ(0.55); Kx.geo('glanz', '#ff8a1a', rut, rx - 0.8, ry + 0.3, 0.95);
      } else if (art === 'sessel') for (ii = 0; ii < 4; ii++) { var sxx = z.x0 + 1.3 + ii * 2.1; Kx.box('glanz', '#5b4a8a', sxx - 0.45, y1 - 0.55, sxx + 0.45, y1 + 0.75, 0, 0.5); Kx.box('glanz', '#9b8cd6', sxx - 0.35, y1 - 0.4, sxx + 0.35, y1 + 0.55, 0.5, 0.62); Kx.box('glanz', '#5b4a8a', sxx - 0.45, n ? y1 - 0.55 : y1 + 0.55, sxx + 0.45, n ? y1 - 0.35 : y1 + 0.75, 0.5, 1.25); }
      else {
        for (ii = 0; ii < 2; ii++) {
          var rx2 = xs[ii] - 0.35, ry0 = n ? 3.0 : TT - 6.6;
          Kx.box('matt', '#ffffff', rx2, ry0, rx2 + 0.7, ry0 + 3.6, 0, 1.8);
          for (var rj = 0; rj < 5; rj++) for (var rk = 0; rk < 3; rk++) Kx.box('glanz', (rj + rk) % 2 ? f : hell(f, 0.45), rx2 - 0.06, ry0 + 0.15 + rj * 0.68, rx2 + 0.76, ry0 + 0.6 + rj * 0.68, 0.25 + rk * 0.55, 0.55 + rk * 0.55);
        }
        Kx.box('glanz', '#ffffff', z.cx + 1.3, y2 - 0.5, z.cx + 3.1, y2 + 0.5, 0, 0.8); Kx.box('glanz', hell(f, 0.3), z.cx + 1.45, y2 - 0.35, z.cx + 2.95, y2 + 0.35, 0.8, 0.98);
      }
      hoehen[z.id] = 4.0;
    }
    function gate(z) {
      var f = S.linie.farbe, n = L.gateSitzZahl, sp2 = L.sitzPlaetze, T2 = L0.tisch;
      for (j = 0; j < n && j < sp2.length; j++) {
        var P = sp2[j], yb = P.y - P.blick * 0.3;
        Kx.box('glanz', '#2a4f8f', P.x - 0.36, P.y - 0.3, P.x + 0.36, P.y + 0.3, 0.38, 0.48);
        Kx.box('glanz', '#3d68b0', P.x - 0.36, yb - 0.06, P.x + 0.36, yb + 0.06, 0.46, 0.98);
        Kx.box('metall', '#8d97a6', P.x - 0.06, P.y - 0.06, P.x + 0.06, P.y + 0.06, 0, 0.38);
      }
      Kx.box('glanz', '#ffffff', T2.x - 1.3, T2.y - 0.4, T2.x + 1.3, T2.y + 0.42, 0, 1.04);
      Kx.box('glanz', f, T2.x - 1.31, T2.y + 0.34, T2.x + 1.31, T2.y + 0.44, 0.12, 0.92);
      Kx.box('matt', '#d3d9e1', T2.x - 1.33, T2.y - 0.43, T2.x + 1.33, T2.y + 0.45, 1.04, 1.1);
      personalDazu(T2.x - 0.55, T2.y - 1.0, dunkel(f, 0.15), 0); personalDazu(T2.x + 0.55, T2.y - 1.0, dunkel(f, 0.15), 0);
      Kx.box('metall', '#7d8aa0', T2.x - 3.3, 0.55, T2.x - 3.2, 0.65, 0, 1.2); Kx.box('metall', '#7d8aa0', T2.x - 1.7, 0.55, T2.x - 1.6, 0.65, 0, 1.2);
      Kx.box('glanz', '#1f2c4f', T2.x - 3.45, 0.5, T2.x - 1.45, 0.7, 1.2, 2.35);
      gateTafel = { mesh: new T.Mesh(new T.PlaneGeometry(1.84, 1.0), new T.MeshBasicMaterial({ color: 0xffffff })), c: leinwand(256, 140) };
      gateTafel.tex = texAus(gateTafel.c); gateTafel.mesh.material.map = gateTafel.tex; texturen.push(gateTafel.tex);
      gateTafel.mesh.position.set(T2.x - 2.45, 1.775, 0.71); statisch.add(gateTafel.mesh); gateZiel = null;
      Kx.box('glanz', '#5c6678', L0.scan.x - 0.95, L0.scan.y - 0.15, L0.scan.x - 0.7, L0.scan.y + 0.15, 0, 1.05); Kx.box('leucht', '#7be0a0', L0.scan.x - 0.95, L0.scan.y - 0.1, L0.scan.x - 0.7, L0.scan.y + 0.1, 1.05, 1.1);
      Kx.box('metall', '#7d8aa0', L0.fuss.x - 0.8, -0.3, L0.fuss.x - 0.65, 0.1, 0, 2.6); Kx.box('metall', '#7d8aa0', L0.fuss.x + 0.65, -0.3, L0.fuss.x + 0.8, 0.1, 0, 2.6);
      pflanze(z.x1 - 1.2, 1.4, 0.55); pflanze(z.x1 - 1.2, TT - 1.4, 0.55); pflanze(z.x0 + 1.4, TT - 1.4, 0.5);
      hoehen[z.id] = 3.2;
    }
    function aussen(z) {
      var x0 = z.x0, y0 = z.y0, x1 = z.x1, y1 = z.y1, cx = z.cx, cy = z.cy, ii, q;
      switch (z.id) {
        case 'parkhaus':
          Kx.box('matt', '#c4c9d1', x0, y0, x1, y1, 0, 0.12);
          for (ii = 0; ii < 4; ii++) for (q = 0; q < 3; q++) Kx.box('matt', '#aab1bc', x0 + 0.5 + ii * (z.b - 1.4) / 3, y0 + 0.5 + q * (z.h - 1.4) / 2, x0 + 0.9 + ii * (z.b - 1.4) / 3, y0 + 0.9 + q * (z.h - 1.4) / 2, 0, 3.0);
          Kx.box('matt', '#b3b9c3', x0, y0, x1, y1, 3.0, 3.3);
          Kx.box('matt', '#d9dde3', x0, y0, x1, y0 + 0.25, 3.3, 4.0); Kx.box('matt', '#d9dde3', x0, y1 - 0.25, x1, y1, 3.3, 4.0); Kx.box('matt', '#d9dde3', x0, y0, x0 + 0.25, y1, 3.3, 4.0);
          Kx.box('glanz', '#f2c94c', x0, y1 - 0.27, x1, y1 + 0.02, 3.6, 3.75);
          var ramp = new T.BoxGeometry(7.5, 0.25, 2.6); ramp.rotateZ(0.42); Kx.geo('matt', '#aab1bc', ramp, x1 - 3.6, y1 - 1.6, 1.5);
          var R2 = L.zufall(99);
          for (ii = 0; ii < 2; ii++) for (q = 0; q < 6; q++) if (R2() < 0.7) Kx.teile(fzTeile('auto', L.KOFFERFARBEN).teile, x0 + 2.2 + q * 2.0, y0 + 3.75 + ii * 9, PI / 2 * (ii ? -1 : 1), L.AUTOFARBEN[Math.floor(R2() * L.AUTOFARBEN.length)]);
          hoehen[z.id] = 5.6; break;
        case 'bahn':
          Kx.box('matt', '#7b6a58', x0 - 0.3, y0 + 2.2, x1 + 0.3, y0 + 4.8, 0, 0.1);
          for (ii = Math.ceil(x0); ii < x1; ii += 0.8) Kx.box('matt', '#5a4a3a', ii - 0.12, y0 + 2.5, ii + 0.12, y0 + 4.5, 0.1, 0.18);
          Kx.box('metall', '#9aa1aa', x0 - 0.3, y0 + 2.85, x1 + 0.3, y0 + 2.95, 0.18, 0.3); Kx.box('metall', '#9aa1aa', x0 - 0.3, y0 + 4.05, x1 + 0.3, y0 + 4.15, 0.18, 0.3);
          Kx.box('matt', '#e8e2d6', x0 + 0.5, y0 + 5.0, x1 - 0.5, y0 + 9.4, 0, 0.9); Kx.box('glanz', '#f2c94c', x0 + 0.5, y0 + 5.0, x1 - 0.5, y0 + 5.2, 0.9, 0.92);
          for (ii = 0; ii < 3; ii++) Kx.zyl('metall', '#7d8aa0', x0 + 2.5 + ii * (z.b - 5) / 2, y0 + 7.8, 0.1, 0.1, 0.9, 4.0, 8);
          Kx.box('glas', '#b9e3fa', x0 + 0.8, y0 + 5.0, x1 - 0.8, y0 + 9.2, 4.0, 4.12); Kx.box('metall', '#7d8aa0', x0 + 0.8, y0 + 9.1, x1 - 0.8, y0 + 9.25, 3.9, 4.15);
          Kx.box('matt', '#2b2f36', x0 - 0.6, y0 + 1.7, x0 + 0.2, y0 + 5.3, 0, 4.0); Kx.box('matt', '#2b2f36', x1 - 0.2, y0 + 1.7, x1 + 0.6, y0 + 5.3, 0, 4.0);
          Kx.box('matt', '#e6e1d5', x0 + 2, y0 + 10.5, x1 - 2, y1, 0, 4.2); Kx.box('matt', '#cfc6b6', x0 + 1.9, y0 + 10.4, x1 - 1.9, y1 + 0.1, 4.2, 4.45);
          for (ii = x0 + 3; ii < x1 - 2.5; ii += 1.8) Kx.box('fenster', '#9fcbe8', ii, y1 + 0.01, ii + 1.0, y1 + 0.05, 1.3, 3.2);
          Kx.geo('glanz', '#2fa36b', drehX(zyl(0.7, 0.7, 0.12, 20)), cx, y1 + 0.12, 3.4); Kx.geo('leucht', '#ffffff', drehX(zyl(0.45, 0.45, 0.13, 20)), cx, y1 + 0.12, 3.4);
          zugClip[0].constant = -(x0 - 0.2); zugClip[1].constant = x1 + 0.2;
          for (ii = 0; ii < 3; ii++) { var zm = new T.Mesh(zugGeo(), zugMat); zm.castShadow = true; zm.visible = false; zm.userData.y = y0 + 3.5; statisch.add(zm); zug.push(zm); }
          hoehen[z.id] = 5.2; break;
        case 'hotel':
          Kx.box('matt', '#efe6d6', x0, y0, x1, y0 + 9, 0, 12); Kx.box('matt', '#d9cdb8', x0 - 0.2, y0 - 0.2, x1 + 0.2, y0 + 9.2, 12, 12.4);
          for (q = 0; q < 4; q++) for (ii = x0 + 1; ii < x1 - 1; ii += 2.4) { Kx.box('fenster', '#9fcbe8', ii, y0 + 9.0, ii + 1.5, y0 + 9.06, 1.2 + q * 2.8, 2.9 + q * 2.8); Kx.box('matt', '#d9cdb8', ii - 0.1, y0 + 9.0, ii + 1.6, y0 + 9.35, 1.1 + q * 2.8, 1.2 + q * 2.8); }
          Kx.box('glanz', '#b8860b', cx - 4, y0 + 9.05, cx + 4, y0 + 9.12, 10.9, 11.8); Kx.box('leucht', '#ffe7a3', cx - 3.6, y0 + 9.12, cx + 3.6, y0 + 9.14, 11.05, 11.65);
          Kx.box('glanz', '#ffffff', x0 + 2, y0 + 11, x1 - 2, y0 + 15.6, 0, 0.28); Kx.box('glanz', '#56c6ea', x0 + 2.4, y0 + 11.4, x1 - 2.4, y0 + 15.2, 0.05, 0.24);
          for (ii = 0; ii < 3; ii++) { var ux = x0 + 3 + ii * 4, uy = y0 + 16.8; Kx.zyl('metall', '#9aa3ae', ux, uy, 0.04, 0.04, 0, 2.1, 6); Kx.geo('glanz', ['#ff6b6b', '#ffd93d', '#4d96ff'][ii], new T.ConeGeometry(1.0, 0.5, 12), ux, uy, 2.2); Kx.box('glanz', '#ffffff', ux + 0.5, uy - 0.35, ux + 1.9, uy + 0.35, 0.25, 0.4); }
          hoehen[z.id] = 13.4; break;
        case 'gepaeck':
          Kx.box('matt', '#a5b2c4', x0, y0, x1, y1, 0, 0.1);
          Kx.box('matt', '#c3cdd9', x0, y0, x1, y0 + 0.3, 0, 3.2); Kx.box('matt', '#c3cdd9', x0, y0, x0 + 0.3, y1, 0, 3.2); Kx.box('matt', '#c3cdd9', x1 - 0.3, y0, x1, y1, 0, 3.2);
          Kx.box('matt', '#97a3b5', x0 - 0.1, y0 - 0.1, x1 + 0.1, y0 + 0.4, 3.2, 3.4);
          Kx.box('matt', '#58637a', x0 + 0.8, y0 + 1.7, x1 - 1.3, y0 + 2.4, 0, 0.6); Kx.box('matt', '#58637a', x0 + 2.2, y0 + 4.2, x1 - 1.3, y0 + 4.9, 0, 0.6); Kx.box('matt', '#58637a', x0 + 0.8, y0 + 2.4, x0 + 1.5, y1, 0, 0.6);
          for (ii = 0; ii < 9; ii++) Kx.box('glanz', L.KOFFERFARBEN[ii % L.KOFFERFARBEN.length], x0 + 2 + ii * 0.95, (ii % 2 ? y0 + 1.85 : y0 + 4.35), x0 + 2.45 + ii * 0.95, (ii % 2 ? y0 + 2.25 : y0 + 4.75), 0.6, 0.9);
          Kx.teile(fzTeile('gepaeck', L.KOFFERFARBEN).teile, x0 + 4.5, y1 - 2.2, 0, '#e8eef5'); Kx.teile(fzTeile('gepaeck', L.KOFFERFARBEN).teile, x0 + 8, y1 - 2.2, 0, '#e8eef5');
          hoehen[z.id] = 4.4; break;
        case 'tower':
          Kx.box('matt', '#c7cfdb', x0 + 0.5, y1 - 4.5, x1 - 0.5, y1 - 0.5, 0, 3.2); Kx.box('matt', '#aab4c2', x0 + 0.4, y1 - 4.6, x1 - 0.4, y1 - 0.4, 3.2, 3.45);
          for (ii = x0 + 1.2; ii < x1 - 1; ii += 1.6) Kx.box('fenster', '#9fcbe8', ii, y1 - 0.5, ii + 0.9, y1 - 0.45, 1.0, 2.4);
          var tx2 = cx, ty2 = cy - 1.5;
          Kx.zyl('glanz', '#e8edf3', tx2, ty2, 1.15, 0.95, 0, 15.5, 18);
          Kx.zyl('glanz', '#d3dae4', tx2, ty2, 1.9, 1.9, 15.5, 16.1, 20);
          Kx.zyl('fenster', '#6fc7ef', tx2, ty2, 1.75, 2.0, 16.1, 18.0, 20);
          Kx.zyl('glanz', '#9aa6b8', tx2, ty2, 2.15, 1.6, 18.0, 18.5, 20);
          Kx.zyl('metall', '#c9ced6', tx2, ty2, 0.05, 0.05, 18.5, 21.0, 6); Kx.kug('leucht', '#ff3b30', tx2, ty2, 21.05, 0.16, 1, 8);
          Kx.box('metall', '#9aa6b8', x0 + 1.6, y1 - 3.8, x0 + 2.0, y1 - 3.4, 3.45, 4.6); Kx.box('glanz', '#ffffff', x0 + 0.9, y1 - 3.7, x0 + 2.7, y1 - 3.5, 4.5, 5.0);
          hoehen[z.id] = 22; break;
        case 'tank':
          Kx.box('matt', '#c2c8cf', x0, y0, x1, y1, 0, 0.08);
          for (ii = 0; ii < 3; ii++) { var tx3 = x0 + 2.2 + ii * 3.4, ty3 = y0 + 3; Kx.zyl('metall', '#f4f6f9', tx3, ty3, 1.6, 1.6, 0, 3.4, 22); Kx.zyl('glanz', '#a3adbb', tx3, ty3, 1.62, 1.62, 2.2, 2.45, 22); Kx.zyl('metall', '#dfe4ea', tx3, ty3, 1.6, 0.4, 3.4, 3.9, 22); }
          Kx.box('metall', '#9aa3ae', x0 + 1, y0 + 4.8, x1 - 1, y0 + 5.0, 0.4, 0.6);
          Kx.teile(fzTeile('tank', L.KOFFERFARBEN).teile, cx, y1 - 2.0, 0, '#e0453a');
          hoehen[z.id] = 4.6; break;
        case 'catering':
          Kx.box('matt', '#e9e1d2', x0, y0, x1, y0 + 5.4, 0, 3.8); Kx.box('matt', '#d2c6b0', x0 - 0.15, y0 - 0.15, x1 + 0.15, y0 + 5.55, 3.8, 4.1);
          Kx.box('glanz', '#c2c8cf', x0, y0 + 5.4, x1, y1, 0, 0.06);
          for (ii = 0; ii < 3; ii++) Kx.box('glanz', '#d9dee6', x0 + 0.8 + ii * 3.5, y0 + 5.4, x0 + 3.2 + ii * 3.5, y0 + 5.46, 0.1, 3.0);
          Kx.teile(fzTeile('catering', L.KOFFERFARBEN).teile, x0 + 3.6, y1 - 1.8, 0, S.linie.farbe); Kx.teile(fzTeile('catering', L.KOFFERFARBEN).teile, x0 + 8.2, y1 - 1.8, 0, S.linie.farbe);
          hoehen[z.id] = 4.8; break;
        case 'terrasse':
          Kx.box('matt', '#b9c2cf', x0, y0, x1, y0 + 2, 0, 2.4);
          Kx.box('glanz', '#c79a62', x0, y0 + 2, x1, y1, 0, 0.4);
          for (ii = x0 + 0.5; ii < x1; ii += 0.5) Kx.box('matt', '#a87e4c', ii - 0.02, y0 + 2, ii + 0.02, y1, 0.4, 0.41);
          Kx.box('glas', '#cfe6f7', x0 + 0.1, y0 + 2.0, x1 - 0.1, y0 + 2.08, 0.4, 1.5); Kx.box('metall', '#6b4a2b', x0, y0 + 1.95, x1, y0 + 2.12, 1.45, 1.55);
          for (ii = 0; ii < 3; ii++) { Kx.box('glanz', '#8b6b48', x0 + 1.5 + ii * 3.4, y1 - 2.2, x0 + 3.7 + ii * 3.4, y1 - 1.6, 0.4, 0.85); }
          for (ii = 0; ii < 2; ii++) { var fx = x0 + 3 + ii * 5; Kx.zyl('metall', '#5c6678', fx, y0 + 2.6, 0.05, 0.05, 0.4, 1.4, 6); Kx.box('glanz', '#2b3445', fx - 0.25, y0 + 2.45, fx + 0.25, y0 + 2.75, 1.4, 1.7); }
          for (ii = 0; ii < 7; ii++) personal.push({ x: x0 + 1.2 + ii * 1.45, y: y0 + 2.9, farbe: col(L.PASSFARBEN[ii % L.PASSFARBEN.length]), gier: PI, h: 0.4, wackel: true });
          hoehen[z.id] = 3.6; break;
        case 'feuerwehr':
          Kx.box('glanz', '#d9372b', x0, y0, x1, y0 + 5.5, 0, 4.6); Kx.box('matt', '#b52a20', x0 - 0.15, y0 - 0.15, x1 + 0.15, y0 + 5.65, 4.6, 4.9);
          for (ii = 0; ii < 3; ii++) Kx.box('glanz', '#f0e8e6', x0 + 0.8 + ii * 3.5, y0 + 5.5, x0 + 3.2 + ii * 3.5, y0 + 5.56, 0.05, 3.4);
          Kx.box('glanz', '#c2c8cf', x0, y0 + 5.5, x1, y1, 0, 0.06);
          Kx.teile(fzTeile('feuer', L.KOFFERFARBEN).teile, x0 + 3, y1 - 1.6, -PI / 2, '#d9372b'); Kx.teile(fzTeile('feuer', L.KOFFERFARBEN).teile, x0 + 8, y1 - 1.6, -PI / 2, '#d9372b');
          hoehen[z.id] = 5.6; break;
        case 'enteisung':
          Kx.teile(fzTeile('enteiser', L.KOFFERFARBEN).teile, x0 + 2.5, cy, -PI / 2, '#f08a24'); Kx.teile(fzTeile('enteiser', L.KOFFERFARBEN).teile, x1 - 2.5, cy, -PI / 2, '#f08a24');
          hoehen[z.id] = 6.8; break;
      }
    }

    /* --- draußen: Laternen, Flutlicht, Befeuerung, Windsack --- */
    for (x = Math.ceil(L.landX0 / 10) * 10; x < X1 + 1; x += 10) {
      Kx.zyl('metall', '#7c8696', x + 0.5, YS0 - 0.55, 0.09, 0.07, 0, 5.2, 8);
      Kx.box('metall', '#7c8696', x + 0.45, YS0 - 0.55, x + 0.55, YS0 + 1.1, 5.05, 5.18);
      Kx.box('lampe', '#fff6dc', x + 0.3, YS0 + 0.8, x + 0.7, YS0 + 1.5, 4.92, 5.08);
      lampen.push([x + 0.5, YS0 + 1.15, 4.8, 2.6]);
    }
    for (x = 4.5; x < X1 - 1; x += 12) {   /* Flutlichter oben an der Glasfront leuchten aufs Vorfeld */
      if (Math.abs(x - L0.fuss.x) < 2) continue;
      Kx.box('metall', '#6b7588', x - 0.08, -0.75, x + 0.08, -0.2, 4.42, 4.56);
      Kx.box('metall', '#6b7588', x - 0.6, -0.95, x + 0.6, -0.65, 4.4, 4.75); Kx.box('lampe', '#fff6dc', x - 0.5, -1.0, x + 0.5, -0.94, 4.45, 4.7);
      lampen.push([x, -1.6, 4.3, 6]);
    }
    var lich = [], blau = [], yR = L0.yRw, rb = L0.rwB, yT = L0.yTw, tb = L0.twB;
    for (x = WB.x0 + 6; x < WB.x1 - 4; x += 6) { lich.push([x, yR - rb / 2 + 0.25]); lich.push([x, yR + rb / 2 - 0.25]); }
    for (x = L0.x0c; x < L0.x1c; x += 5) { blau.push([x, yT - tb / 2 - 0.2]); blau.push([x, yT + tb / 2 + 0.2]); }
    befeuerung(lich, '#fff1c4'); befeuerung(blau, '#5aa0ff');
    var wy = yR + rb / 2 + 2 + Math.max(0, (yT - tb / 2 - yR - rb / 2 - 4) / 2), wx2 = WB.x0 + 34;
    Kx.zyl('metall', '#c9ced6', wx2, wy, 0.06, 0.05, 0, 5, 6);
    for (j = 0; j < 4; j++) { var ws = zyl(0.42 - j * 0.07, 0.35 - j * 0.07, 0.55, 12); ws.rotateZ(-PI / 2 - 0.25); Kx.geo('glanz', j % 2 ? '#ffffff' : '#ff6a1a', ws, wx2 + 0.3 + j * 0.53, wy, 4.75 - j * 0.13); }

    /* --- Bäume, Felsen, Häuser, Boote --- */
    var arten = {};
    L.deko.forEach(function (d) { (arten[d.art] || (arten[d.art] = [])).push(d); });
    Object.keys(arten).forEach(function (art) {
      var l = arten[art];
      if (art === 'haus') { l.forEach(function (d) { haus(d); }); return; }
      if (art === 'boot') { l.forEach(function (d) { boot(d); }); return; }
      var geo = dekoGeo(art, w); if (!geo) return;
      var m = new T.InstancedMesh(geo, art === 'licht' ? M.leucht : M.matt, l.length);
      l.forEach(function (d, q) {
        var s = d.r * (art === 'fels' ? 0.8 : art === 'kaktus' ? 1.1 : 1);
        te.set(0, d.f * PI * 2, 0); tq.setFromEuler(te); ts.set(s, s * (0.88 + d.f * 0.24), s); tv.set(d.x, 0, d.y);
        tm.compose(tv, tq, ts); m.setMatrixAt(q, tm);
      });
      m.castShadow = art !== 'licht'; m.receiveShadow = true; statisch.add(m);
    });
    function haus(d) {
      var hb = d.r, ht = d.y > YS1 ? 3.6 + d.f * 3.2 : 6 + d.f * 8, fa = ['#d9d2c7', '#c9d3dd', '#e6d6c3', '#d3c8d9'][Math.floor(d.f * 4)], hy = (d.h || 4) / 2;
      Kx.box('matt', fa, d.x - hb, d.y - hy, d.x + hb, d.y + hy, 0, ht); Kx.box('matt', dunkel(fa, 0.15), d.x - hb - 0.15, d.y - hy - 0.15, d.x + hb + 0.15, d.y + hy + 0.15, ht, ht + 0.35);
      for (var q = 1.2; q < ht - 1; q += 2.6) for (var e = d.x - hb + 0.8; e < d.x + hb - 0.9; e += 1.6) { Kx.box('fenster', '#a9c8e6', e, d.y + hy, e + 0.8, d.y + hy + 0.05, q, q + 1.2); Kx.box('fenster', '#a9c8e6', e, d.y - hy - 0.05, e + 0.8, d.y - hy, q, q + 1.2); }
    }
    function boot(d) {
      var g = new T.Group(), Kb = new Kasten();
      var rumpf = form([[2.2, 0], [1.0, -0.95], [-2.0, -0.9], [-2.0, 0.9], [1.0, 0.95]], 0.9); rumpf.rotateX(PI / 2); rumpf.translate(0, 0.6, 0); Kb.add('glanz', rumpf, '#ffffff');
      Kb.box('glanz', d.f > 0.5 ? '#e0453a' : '#2a63d6', -1.4, -0.5, 0.2, 0.5, 0.6, 1.4); Kb.box('fenster', '#9fcbe8', 0.18, -0.42, 0.24, 0.42, 0.85, 1.25);
      Kb.fertig(g, M); g.position.set(d.x, 0, d.y);
      statisch.add(g); boote.push({ g: g, d: d });
    }

    /* --- Fluggastbrücke (bewegt sich mit dem Flieger) --- */
    bruecke = null; treppe = null;
    if (L.flTyp === 'propeller') {
      treppe = new T.Mesh(new T.BoxGeometry(1, 1, 1), M.glanz.clone()); treppe.material.vertexColors = false; treppe.material.color.set('#9aa5b5'); treppe.castShadow = true; treppe.visible = false; statisch.add(treppe);
    } else {
      var bt = new T.BoxGeometry(1, 1, 1);
      function teil(f, mat) { var m = new T.Mesh(bt, mat || new T.MeshStandardMaterial({ color: f, roughness: 0.45, metalness: 0.15 })); m.castShadow = true; m.receiveShadow = true; m.userData.teilt = true; statisch.add(m); return m; }
      var cf = flugTeile(L.flTyp, S.linie.farbe, L.FLT, M), hb = cf.cy - cf.r * 0.35;
      var rot = new T.Mesh(zyl(1.3, 1.3, hb + 2.6, 20), new T.MeshStandardMaterial({ color: '#7d889a', roughness: 0.45 })); rot.position.set(L0.fuss.x, (hb + 2.6) / 2, L0.fuss.y - 0.2); rot.castShadow = true; statisch.add(rot);
      bruecke = { hb: hb, fest: teil('#8f9aab'), festF: teil(null, M.fenster), tele: teil('#a1abbb'), teleF: teil(null, M.fenster), kab: teil('#7d889a'), balg: teil('#2f3a4d'), saeule: teil('#5c6678'), raeder: teil('#2b2f36') };
      bruecke.festF.material = bruecke.teleF.material = new T.MeshStandardMaterial({ color: '#9fd9f6', roughness: 0.15, metalness: 0.3, emissive: 0xffd28a, emissiveIntensity: 0 });
    }

    /* --- Stau (rot) und Auswahl (gold) --- */
    stauM = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0xe0453a, transparent: true, opacity: 0.12, depthWrite: false }));
    stauM.geometry.rotateX(-PI / 2); stauM.visible = false; statisch.add(stauM);
    wahlM = new T.Group(); var wm2 = new T.MeshBasicMaterial({ color: 0xffc428, transparent: true, opacity: 0.9, depthWrite: false });
    for (j = 0; j < 4; j++) { var wb = new T.Mesh(new T.BoxGeometry(1, 0.12, 1), wm2); wb.userData.teilt = false; wahlM.add(wb); }
    wahlM.visible = false; statisch.add(wahlM);

    Kx.fertig(statisch, M);
    /* Schein der Laternen nachts */
    lampen.forEach(function (p) { var s = new T.Sprite(scheinMat); s.position.set(p[0], p[2], p[1]); s.scale.set(p[3], p[3], 1); statisch.add(s); });
    nachtWert = -1;
  }
  function drehX(g) { g.rotateX(PI / 2); return g; }
  function befeuerung(liste, f) {
    if (!liste.length) return;
    var m = new T.InstancedMesh(zyl(0.12, 0.1, 0.3, 8), new T.MeshStandardMaterial({ color: f, roughness: 0.4, emissive: f, emissiveIntensity: 0.1 }), liste.length);
    liste.forEach(function (p, q) { tm.makeTranslation(p[0], 0.15, p[1]); m.setMatrixAt(q, tm); });
    m.userData.licht = true; statisch.add(m);
  }
  function dekoGeo(art, w) {
    var t = [];
    function P(g, f) { t.push(farbig(g, f)); }
    if (art === 'laub') {
      P(an(zyl(0.16, 0.12, 1.3, 7), 0, 0.65, 0), '#8a6a3e');
      P(an(kug(1.0, 9), 0, 2.0, 0), w.baum[0]); P(an(kug(0.68, 8), -0.32, 2.55, -0.18), w.baum[1]); P(an(kug(0.62, 8), 0.45, 1.8, 0.32), w.baum[0]);
      if (w.schnee) { var sn = kug(0.62, 8); sn.scale(1, 0.45, 1); P(an(sn, -0.3, 2.95, -0.18), '#ffffff'); }
    } else if (art === 'nadel') {
      P(an(zyl(0.14, 0.1, 1.0, 7), 0, 0.5, 0), '#7a5a36');
      P(an(new T.ConeGeometry(1.0, 1.7, 9), 0, 1.6, 0), w.baum[0]); P(an(new T.ConeGeometry(0.76, 1.4, 9), 0, 2.45, 0), w.baum[1]); P(an(new T.ConeGeometry(0.5, 1.1, 9), 0, 3.15, 0), w.baum[0]);
      if (w.schnee) { P(an(new T.ConeGeometry(0.36, 0.5, 9), 0, 3.5, 0), '#ffffff'); P(an(new T.ConeGeometry(0.8, 0.3, 9), 0, 2.85, 0), '#f4f8fc'); }
    } else if (art === 'palme') {
      var st = zyl(0.16, 0.11, 3.8, 7); st.rotateZ(0.12); st.translate(0.22, 1.9, 0); P(st, '#9a7a4e');
      for (var b = 0; b < 7; b++) { var bl = new T.ConeGeometry(0.28, 2.3, 4); bl.scale(1, 1, 0.3); bl.rotateZ(-PI / 2 - 0.35); bl.translate(1.1, 0, 0); bl.rotateY(b / 7 * PI * 2); bl.translate(0.45, 3.75, 0); P(bl, b % 2 ? w.baum[0] : w.baum[1]); }
      P(an(kug(0.16, 6), 0.55, 3.55, 0.12), '#7a5a2e'); P(an(kug(0.16, 6), 0.35, 3.5, -0.12), '#7a5a2e');
    } else if (art === 'kaktus') {
      P(an(zyl(0.26, 0.24, 2.4, 9), 0, 1.2, 0), w.baum[0]); P(an(kug(0.24, 9), 0, 2.4, 0), w.baum[0]);
      var a1 = zyl(0.14, 0.14, 0.55, 7); a1.rotateZ(PI / 2); P(an(a1, 0.42, 1.1, 0), w.baum[0]); P(an(zyl(0.14, 0.13, 0.8, 7), 0.66, 1.45, 0), w.baum[1]); P(an(kug(0.13, 7), 0.66, 1.85, 0), w.baum[1]);
      var a2 = zyl(0.12, 0.12, 0.45, 7); a2.rotateZ(PI / 2); P(an(a2, -0.36, 1.5, 0), w.baum[0]); P(an(zyl(0.12, 0.11, 0.6, 7), -0.56, 1.75, 0), w.baum[1]);
      P(an(kug(0.08, 6), 0, 2.66, 0), '#ff6a8a');
    } else if (art === 'licht') {
      var kr = new T.OctahedronGeometry(0.35, 0); kr.scale(0.7, 2.4, 0.7); P(an(kr, 0, 1.0, 0), w.baum[0]);
      var kr2 = new T.OctahedronGeometry(0.22, 0); kr2.scale(0.7, 2.2, 0.7); P(an(kr2, 0.4, 0.6, 0.15), w.baum[1]);
    } else if (art === 'fels') {
      var g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position, Rz = (function (s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })(7), off = {};
      for (var q = 0; q < p.count; q++) { var key = Math.round(p.getX(q) * 100) + ',' + Math.round(p.getY(q) * 100) + ',' + Math.round(p.getZ(q) * 100); if (off[key] === undefined) off[key] = 0.75 + Rz() * 0.45; var f = off[key]; p.setXYZ(q, p.getX(q) * f, Math.max(-0.2, p.getY(q) * f * 0.75), p.getZ(q) * f); }
      g.computeVertexNormals(); P(an(g, 0, 0.35, 0), '#b8b3a8');
    } else return null;
    return zusammen(t);
  }
  function textTafel(text, bg, fg, cw, ch, schrift) {
    var c = leinwand(cw, ch), x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, cw, ch);
    x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(0, 0, cw, ch * 0.42);
    var gr = Math.round(ch * 0.58); x.font = '900 ' + gr + 'px ' + (schrift || 'sans-serif'); x.textAlign = 'center'; x.textBaseline = 'middle';
    while (x.measureText(text).width > cw * 0.92 && gr > 12) { gr -= 4; x.font = '900 ' + gr + 'px ' + (schrift || 'sans-serif'); }
    x.fillStyle = fg; x.fillText(text, cw / 2, ch * 0.54);
    var t = texAus(c, 4); texturen.push(t); return t;
  }
  var emoCache = {};
  function emoTafel(sym, f) {
    var key = sym + f; if (emoCache[key]) return emoCache[key];
    var c = leinwand(128, 128), x = c.getContext('2d');
    x.fillStyle = f; rrPfad(x, 6, 6, 116, 116, 30); x.fill(); x.lineWidth = 8; x.strokeStyle = '#ffffff'; x.stroke();
    x.font = '74px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(sym, 64, 70);
    return (emoCache[key] = texAus(c, 4));
  }
  function gateTafelMalen(ziel, linie, schrift) {
    if (!gateTafel) return;
    var c = gateTafel.c, x = c.getContext('2d');
    x.fillStyle = '#111a30'; x.fillRect(0, 0, 256, 140);
    x.fillStyle = '#ffd56b'; x.font = '900 46px ' + (schrift || 'sans-serif'); x.textAlign = 'center'; x.textBaseline = 'middle';
    var t = '✈ ' + (ziel || '…'), gr = 46; while (x.measureText(t).width > 236 && gr > 18) { gr -= 3; x.font = '900 ' + gr + 'px ' + (schrift || 'sans-serif'); }
    x.fillText(t, 128, 56);
    x.fillStyle = '#9fd9f6'; x.font = '800 24px ' + (schrift || 'sans-serif'); x.fillText('A1 · ' + linie, 128, 108);
    gateTafel.tex.needsUpdate = true;
  }

  /* ---- Absperrbänder an Check-in und Kontrolle (ändern sich mit dem Andrang) ---- */
  function seileBauen(L) {
    leeren(seile);
    var Kx = new Kasten(), stau = L.stau;
    function seil(st, rot) {
      var f = rot ? '#e0453a' : '#2c56be';
      st.forEach(function (s) {
        var dx = s[1][0] - s[0][0], dy = s[1][1] - s[0][1], l = Math.hypot(dx, dy), n = Math.max(1, Math.round(l / 2.4));
        for (var q = 0; q <= n; q++) { var x = s[0][0] + dx * q / n, y = s[0][1] + dy * q / n; Kx.zyl('metall', '#9aa3ae', x, y, 0.05, 0.045, 0, 0.95, 6); Kx.zyl('matt', '#5c6678', x, y, 0.16, 0.16, 0, 0.04, 10); }
        Kx.box('glanz', f, Math.min(s[0][0], s[1][0]) - 0.025, Math.min(s[0][1], s[1][1]) - 0.025, Math.max(s[0][0], s[1][0]) + 0.025, Math.max(s[0][1], s[1][1]) + 0.025, 0.82, 0.92);
      });
    }
    var z = L.zonenNach.checkin;
    if (z && L.lv('checkin')) {
      var a = z.x0 + 2.2, b = z.x0 + 13.8, m = z.qm || 1, yb = 5.7 + (m - 1) * 1.75 + 0.875;
      var st = [[[a + 0.9, 4.85], [b + 0.5, 4.85]], [[a - 0.5, 4.85], [a - 0.5, yb]], [[b + 0.5, 4.85], [b + 0.5, yb]]];
      for (var q = 0; q < m; q++) { var y = 5.7 + q * 1.75 + 0.875; st.push(q % 2 === 0 ? [[a - 0.5, y], [b - 0.9, y]] : [[a + 0.9, y], [b + 0.5, y]]); }
      seil(st, stau === 'checkin');
    }
    z = L.zonenNach.sicherheit;
    if (z && L.lv('sicherheit')) {
      var x0 = z.x0, m2 = z.qm || 1, st2 = [[[x0 + 4.8, 0.9], [x0 + 4.8, 8.8]], [[x0 + 4.8, 10.2], [x0 + 4.8, 18.2]], [[x0 + 3.4, 10.2], [x0 + 4.8, 10.2]]];
      if (m2 === 1) st2.push([[x0 + 3.4, 0.9], [x0 + 3.4, 10.2]]);
      else {
        st2.push([[x0 + 3.4, 2.1], [x0 + 3.4, 18.2]], [[x0 + 2.0, 0.9], [x0 + 4.8, 0.9]]);
        if (m2 === 2) st2.push([[x0 + 2.0, 0.9], [x0 + 2.0, 18.2]]);
        else st2.push([[x0 + 2.0, 0.9], [x0 + 2.0, 16.9]], [[x0 + 0.6, 5.3], [x0 + 0.6, 18.2]], [[x0 + 0.6, 18.2], [x0 + 3.4, 18.2]]);
      }
      seil(st2, stau === 'sicherheit');
    }
    Kx.fertig(seile, M);
  }

  /* ================= Bewegtes ================= */
  function setze(m, n, x, h, y, gier, s, sy) { te.set(0, gier, 0); tq.setFromEuler(te); ts.set(s, s * (sy || 1), s); tv.set(x, h, y); tm.compose(tv, tq, ts); m.setMatrixAt(n, tm); }
  /* ein Arm oder Bein: Drehpunkt seitlich (ox) und in der Höhe (oy) versetzt, nick = Schwung vor (−) / zurück (+) */
  function glied(m, n, x, h, y, gier, s, ox, oy, nick, sy) {
    te.set(nick, gier, 0, 'YXZ'); tq.setFromEuler(te); ts.set(s, s * (sy || 1), s);
    tv.set(x + ox * s * Math.cos(gier), h + oy * s, y - ox * s * Math.sin(gier)); tm.compose(tv, tq, ts); m.setMatrixAt(n, tm);
  }
  function anteil(v) { return v - Math.floor(v); }
  function menschen(L) {
    var G = L.gaeste, n = 0, nk = 0, nt = 0, nh = 0, nr = 0, nkurz = 0, nlang = 0, nrs = 0, z = uhr, i;
    /* art: 0 = steht, 1 = geht (Arme und Beine schwingen), 2 = sitzt, 3 = arbeitet am Schalter; zieht = zieht einen Koffer */
    function figur(x, y, h, gier, s, farbe, ph, art, phase, zieht) {
      if (n >= MAXM) return;
      var sitzt = art === 2, ob = h - (sitzt ? 0.4 * s : 0), w = art === 1 ? Math.sin(phase) * 0.5 : 0;
      var bL = sitzt ? -1.2 : w, bR = sitzt ? -1.2 : -w, bs = sitzt ? 0.66 : 1;
      var aL = sitzt ? -0.32 : art === 3 ? -0.42 : art === 1 ? -w * 0.75 : 0.04, aR = sitzt ? -0.32 : art === 3 ? -0.42 : zieht ? 0.55 : art === 1 ? w * 0.75 : 0.04;
      var haut = HAUTC[Math.floor(ph * 7) % HAUTC.length];
      setze(IM.koerper, n, x, ob, y, gier, s); IM.koerper.setColorAt(n, farbe);
      var hose = BEIN[Math.floor(ph * 5) % BEIN.length];
      glied(IM.beinL, n, x, ob, y, gier, s, -0.1, HUEFTE, bL, bs); IM.beinL.setColorAt(n, hose);
      glied(IM.beinR, n, x, ob, y, gier, s, 0.1, HUEFTE, bR, bs); IM.beinR.setColorAt(n, hose);
      glied(IM.armL, n, x, ob, y, gier, s, -0.29, SCHULTER, aL); IM.armL.setColorAt(n, farbe);
      glied(IM.armR, n, x, ob, y, gier, s, 0.29, SCHULTER, aR); IM.armR.setColorAt(n, farbe);
      glied(IM.handL, n, x, ob, y, gier, s, -0.29, SCHULTER, aL); IM.handL.setColorAt(n, haut);
      glied(IM.handR, n, x, ob, y, gier, s, 0.29, SCHULTER, aR); IM.handR.setColorAt(n, haut);
      setze(IM.kopf, n, x, ob, y, gier, s); IM.kopf.setColorAt(n, haut);
      var hf = HAARC[Math.floor(ph * 13) % HAARC.length];
      if (anteil(ph * 3.7) < 0.42) { setze(IM.lang, nlang, x, ob, y, gier, s); IM.lang.setColorAt(nlang, hf); nlang++; }
      else { setze(IM.haar, nkurz, x, ob, y, gier, s); IM.haar.setColorAt(nkurz, hf); nkurz++; }
      n++;
    }
    for (i = 0; i < G.length && n < MAXM; i++) {
      var g = G[i]; if (g.zust === 'weg') continue;
      var s = g.kind ? 0.68 : 1, sitzt = g.sitz >= 0 && g.zust === 'wartet' && !g.geht && L.sitzPlaetze[g.sitz];
      var phase = z * 9 + g.ph * 6.28, bob = g.geht ? (1 - Math.abs(Math.sin(phase))) * 0.06 : 0;
      var gier = sitzt ? (L.sitzPlaetze[g.sitz].blick > 0 ? 0 : PI) : Math.atan2(g.dx || 0, g.dy || (g.dx ? 0 : -1));
      figur(g.x, g.y, bob, gier, s, fc(g.farbe), g.ph, sitzt ? 2 : g.geht ? 1 : 0, phase, g.koffer && g.geht);
      if (g.koffer && nk < MAXM) { var kd = 0.42 * s; setze(IM.koffer, nk, g.x - Math.sin(gier) * kd + Math.cos(gier) * 0.2 * s, 0, g.y - Math.cos(gier) * kd - Math.sin(gier) * 0.2 * s, gier, s * 0.95); IM.koffer.setColorAt(nk, fc(g.kofferFarbe)); nk++; }
      else if (!g.crew && !g.pilot && !g.kind && nrs < 400 && anteil(g.ph * 5.3) < 0.4) { setze(IM.rucksack, nrs, g.x, bob - (sitzt ? 0.4 * s : 0), g.y, gier, s); IM.rucksack.setColorAt(nrs, BEIN[Math.floor(g.ph * 11) % BEIN.length]); nrs++; }
      if (g.tuete && nt < 300) { setze(IM.tuete, nt, g.x - Math.cos(gier) * 0.36 * s, bob, g.y + Math.sin(gier) * 0.36 * s, gier, s); IM.tuete.setColorAt(nt, fc(g.tuete)); nt++; }
      if ((g.crew || g.pilot) && nh < 200) { setze(IM.hut, nh, g.x, bob, g.y, gier, s); IM.hut.setColorAt(nh, g.pilot ? MARINE : GOLD); nh++; }
      if (g.promi && nr < 40) { setze(IM.ring, nr, g.x, 0, g.y, z, 1 + Math.sin(z * 5) * 0.08); nr++; }
    }
    for (i = 0; i < personal.length && n < MAXM; i++) {
      var p = personal[i], wb = p.wackel ? Math.abs(Math.sin(z * 1.3 + i * 2)) * 0.06 : 0;
      figur(p.x, p.y, (p.h || 0) + wb, p.gier, 1, p.farbe, i * 0.37 + 0.11, 3, 0, false);
    }
    [IM.koerper, IM.beinL, IM.beinR, IM.armL, IM.armR, IM.handL, IM.handR, IM.kopf].forEach(function (m) { fertig(m, n); });
    fertig(IM.haar, nkurz); fertig(IM.lang, nlang); fertig(IM.rucksack, nrs);
    fertig(IM.koffer, nk); fertig(IM.tuete, nt); fertig(IM.hut, nh); fertig(IM.ring, nr);
  }
  var HAUTC = HAUT.map(function (h) { return null; }), HAARC = [], BEIN = [], MARINE = null, GOLD = null;
  function farbenLaden() {
    HAUTC = HAUT.map(function (h) { return new T.Color(h); }); HAARC = HAARE.map(function (h) { return new T.Color(h); });
    BEIN = ['#3a4252', '#2e4a78', '#4b4f58', '#5a4636', '#2b2f36'].map(function (h) { return new T.Color(h); });
    MARINE = new T.Color('#1f2c4f'); GOLD = new T.Color('#e8b53a');
  }
  farbenLaden();
  function fertig(m, c) { m.count = c; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  function kofferUndKisten(L) {
    var K2 = L.koffer, n = 0, i;
    for (i = 0; i < K2.length && n < 60; i++) {
      var k2 = K2[i], s = k2.zust === 'runter' ? Math.max(0.01, 1 - k2.t / 0.45) : 1, h = k2.zust === 'halle' ? Math.max(-0.3, 0.55 + k2.y * 0.25) : 0.55;
      setze(IM.gepaeck, n, k2.x, h, k2.y, 0, s); IM.gepaeck.setColorAt(n, fc(k2.farbe)); n++;
    }
    fertig(IM.gepaeck, n);
    var z = L.zonenNach.sicherheit, nk = 0;
    if (z && L.lv('sicherheit')) {
      var m = L.serverZahl('sicherheit');
      for (var j = 0; j < m; j++) for (var t = 0; t < 3 && nk < 24; t++) { var u = (uhr * 0.9 + t * 2.2 + j * 0.7) % 6.6; setze(IM.kiste, nk, z.x0 + 5.0 + u, 0.8, L.spurY(j) - 0.84, 0, 1); nk++; }
    }
    fertig(IM.kiste, nk);
  }
  function flieger(L, dt) {
    var FZ = L.flugzeuge, da = [], i;
    for (i = 0; i < FZ.length; i++) {
      var f = FZ[i];
      if (!f._d3 || f._d3.userData.farbe !== f.farbe) { if (f._d3) dyn.remove(f._d3); f._d3 = flugGruppe(f.typ, f.farbe, L.FLT); dyn.add(f._d3); }
      var g = f._d3, u = g.userData, z = f.z || 0, laeuft = f.zust !== 'steht' && f.zust !== 'dockt' && f.zust !== 'abdocken';
      g.position.set(f.x, z * 34, f.y);
      var nick = f.zust === 'startet' ? Math.min(0.2, z * 1.5) : f.zust === 'landet' && z > 0 ? 0.05 : 0;
      g.rotation.set(0, -f.a, nick);
      u.raeder.visible = z < 0.12;
      for (var p = 0; p < u.props.length; p++) { if (laeuft) u.props[p].rotation.x += dt * 38; u.scheiben[p].visible = laeuft; }
      var blitz = laeuft && (uhr * 1.1) % 1 < 0.1; for (p = 0; p < u.blitz.length; p++) u.blitz[p].visible = blitz;
      da.push(g);
    }
    for (i = dyn.children.length - 1; i >= 0; i--) { var o = dyn.children[i]; if (o.userData.flug && da.indexOf(o) < 0) dyn.remove(o); }
  }
  function flugGruppe(typ, farbe, FLT) {
    var C = flugTeile(typ, farbe, FLT, M), g = new T.Group();
    var m1 = new T.Mesh(C.rumpf, C.rumpfMat); m1.castShadow = true; m1.receiveShadow = true; g.add(m1);
    var m2 = new T.Mesh(C.teile, M.flug); m2.castShadow = true; m2.receiveShadow = true; g.add(m2);
    var m3 = new T.Mesh(C.raeder, M.glanz); m3.castShadow = true; g.add(m3);
    g.userData = { flug: true, farbe: farbe, raeder: m3, props: [], scheiben: [], blitz: [] };
    C.motoren.forEach(function (p) {
      var blatt = zusammen([farbig(new T.BoxGeometry(0.05, p.r * 2, 0.16), '#2b2f36'), farbig(new T.BoxGeometry(0.05, 0.16, p.r * 2), '#2b2f36')]);
      var pr = new T.Mesh(blatt, M.glanz); pr.position.set(p.x, p.h, p.z); g.add(pr); g.userData.props.push(pr);
      var sc = new T.Mesh(new T.CircleGeometry(p.r, 24), M.scheibe); sc.rotation.y = PI / 2; sc.position.set(p.x + 0.02, p.h, p.z); g.add(sc); g.userData.scheiben.push(sc);
    });
    var lg = new T.SphereGeometry(0.16, 8, 6);
    var lr = new T.Mesh(lg, M.rot); lr.position.set(C.tipX, C.wingH, -C.sp / 2); g.add(lr);
    var lgr = new T.Mesh(lg, M.gruen); lgr.position.set(C.tipX, C.wingH, C.sp / 2); g.add(lgr);
    [[C.tipX - 0.25, C.wingH, -C.sp / 2], [C.tipX - 0.25, C.wingH, C.sp / 2], [-C.L / 2, C.finH, 0]].forEach(function (q) { var b = new T.Mesh(new T.SphereGeometry(0.32, 8, 6), M.blitz); b.position.set(q[0], q[1], q[2]); b.visible = false; g.add(b); g.userData.blitz.push(b); });
    return g;
  }
  function fahrzeuge(L) {
    var zaehl = {}, S = L.S, i;
    function stelle(art, x, y, a, farbe) {
      var l = pool[art] || (pool[art] = []), n = zaehl[art] || 0; zaehl[art] = n + 1;
      var g = l[n];
      if (!g) {
        var Ft = fzTeile(art, L.KOFFERFARBEN); g = new T.Group();
        if (Ft.farb) { var mf = new T.Mesh(Ft.farb, farbMat('#ffffff')); mf.castShadow = true; g.add(mf); g.userData.farb = mf; }
        var mr = new T.Mesh(Ft.rest, M.glanz); mr.castShadow = true; mr.receiveShadow = true; g.add(mr);
        if (Ft.licht) g.add(new T.Mesh(Ft.licht, M.lampe));
        dyn.add(g); l.push(g);
      }
      g.visible = true; g.position.set(x, 0, y); g.rotation.set(0, -a, 0);
      if (g.userData.farb && g.userData.farbe !== farbe) { g.userData.farbe = farbe; g.userData.farb.material = farbMat(farbe); }
    }
    for (i = 0; i < L.autos.length; i++) { var a = L.autos[i]; stelle(a.art, a.x, a.y, a.r > 0 ? 0 : PI, a.art === 'taxi' ? '#f6c419' : a.farbe); }
    for (i = 0; i < L.dienstFz.length; i++) { var v = L.dienstFz[i]; if (v.extra && !L.lv(v.extra)) continue; stelle(v.art, v.x, v.y, v.a, v.art === 'tank' ? '#e0453a' : S.linie.farbe); }
    var zieht = null; for (i = 0; i < L.flugzeuge.length; i++) if (L.flugzeuge[i].zust === 'schiebt' || L.flugzeuge[i].zust === 'pause') zieht = L.flugzeuge[i];
    if (zieht) { var F1 = L.FLT[zieht.typ], d = F1.L / 2 + 2.4 + (zieht.zust === 'pause' ? Math.min(2.5, zieht.t * 2.5) : 0); stelle('schlepper', zieht.x + Math.cos(zieht.a) * d, zieht.y + Math.sin(zieht.a) * d, zieht.a + PI, '#f2c230'); }
    else stelle('schlepper', L.L0.standX + L.FT.sp / 2 + 1.6, -1.9, 0, '#f2c230');
    for (var art in pool) { var l = pool[art]; for (i = zaehl[art] || 0; i < l.length; i++) l[i].visible = false; }
  }
  function zugSetzen(L) {
    var Z = L.zug, da = Z && Z.zust !== 'weg' && L.lv('bahn');
    for (var i = 0; i < zug.length; i++) { var m = zug[i]; m.visible = !!da; if (da) m.position.set(Z.x + i * 4.3 + 2.05, 0, m.userData.y); }
  }
  function brueckeSetzen(L) {
    var f = L.flieger && (L.flieger.zust === 'dockt' || L.flieger.zust === 'steht' || L.flieger.zust === 'abdocken') ? L.flieger : null, b = f ? f.bruecke : 0, L0 = L.L0;
    function spann(m, x0, y0, x1, y1, h0, h1) { m.position.set((x0 + x1) / 2, (h0 + h1) / 2, (y0 + y1) / 2); m.scale.set(Math.max(0.01, Math.abs(x1 - x0)), Math.max(0.01, h1 - h0), Math.max(0.01, Math.abs(y1 - y0))); }
    if (treppe) {
      treppe.visible = b > 0.02;
      if (treppe.visible) { var C = flugTeile('propeller', L.S.linie.farbe, L.FLT, M), hb2 = C.cy - C.r * 0.35, tl = 1.9 * b, lang = Math.hypot(tl, hb2); treppe.position.set(L0.tuer.x + tl / 2, hb2 / 2, L0.tuer.y); treppe.scale.set(lang, 0.12, 0.9); treppe.rotation.set(0, 0, -Math.atan2(hb2, tl)); }
      return;
    }
    if (!bruecke) return;
    var B = L0.fuss, tx = L0.tuer.x, ty = L0.tuer.y, bx = B.x, by = B.y - 0.2, yRein = -3.4, hb = bruecke.hb;
    var e1 = Math.min(1, b / 0.65), e2 = Math.max(0, Math.min(1, (b - 0.65) / 0.35));
    var yE = yRein + (ty - yRein) * e1, yM = by - (by - yE) * 0.48, cabL = (bx - 0.9) - ((bx - 0.9) - (tx + 0.12)) * e2, cabR = bx + 1.05, wy = yE + (yM - yE) * 0.45;
    spann(bruecke.fest, bx - 0.95, yM, bx + 0.95, by - 1.1, hb, hb + 2.3); spann(bruecke.festF, bx - 0.97, yM + 0.2, bx + 0.97, by - 1.3, hb + 1.0, hb + 1.8);
    spann(bruecke.tele, bx - 0.8, yE + 0.6, bx + 0.8, yM + 0.15, hb + 0.08, hb + 2.2); spann(bruecke.teleF, bx - 0.82, yE + 0.9, bx + 0.82, yM, hb + 1.0, hb + 1.75);
    spann(bruecke.kab, cabL, yE - 1.1, cabR, yE + 1.1, hb - 0.12, hb + 2.4);
    bruecke.balg.visible = e2 > 0.05; spann(bruecke.balg, cabL - 0.16, yE - 0.95, cabL + 0.2, yE + 0.95, hb, hb + 2.2);
    spann(bruecke.saeule, bx - 0.15, wy - 0.15, bx + 0.15, wy + 0.15, 0.5, hb + 0.1); spann(bruecke.raeder, bx - 1.3, wy - 0.4, bx + 1.3, wy + 0.4, 0, 0.62);
  }
  function stauUndWahl(L) {
    var z = L.stau ? L.zonenNach[L.stau] : null;
    stauM.visible = !!z;
    if (z) { stauM.position.set(z.cx, 0.05, z.cy); stauM.scale.set(z.b, 1, z.h); stauM.material.opacity = 0.1 + 0.05 * Math.sin(uhr * 4); }
    var za = L.auswahlT > 0 ? L.zonenNach[L.auswahl] : null;
    wahlM.visible = !!za;
    if (za) {
      var al = Math.min(1, L.auswahlT) * (0.6 + 0.4 * Math.sin(uhr * 8)), d = 0.18, c = wahlM.children;
      c[0].material.opacity = al;
      c[0].position.set(za.cx, 0.1, za.y0 + d / 2); c[0].scale.set(za.b, 1, d);
      c[1].position.set(za.cx, 0.1, za.y1 - d / 2); c[1].scale.set(za.b, 1, d);
      c[2].position.set(za.x0 + d / 2, 0.1, za.cy); c[2].scale.set(d, 1, za.h);
      c[3].position.set(za.x1 - d / 2, 0.1, za.cy); c[3].scale.set(d, 1, za.h);
    }
  }
  function bootSetzen() { for (var i = 0; i < boote.length; i++) { var b = boote[i]; b.g.position.x = b.d.x + Math.sin(uhr * 0.15 + b.d.f * 6) * 3; b.g.position.y = Math.sin(uhr * 1.1 + b.d.f * 9) * 0.05; } }
  function licht(L) {
    var t = Math.max(0, Math.min(1, L.tag)), n = 1 - t, w = L.welt;
    var key = Math.round(t * 50); if (key === nachtWert) return; nachtWert = key;
    var himmel = col(HIMMEL[L.weltName] || '#bfe3ff'), nachtH = col(w.neon ? '#141836' : '#0d1a3a');
    tc.copy(nachtH).lerp(himmel, t); sz.background = tc.clone(); sz.fog.color.copy(tc);
    hemi.intensity = 0.36 + 0.62 * t; hemi.color.set(0x6a7fbf).lerp(col('#dfeeff'), t); hemi.groundColor.set(0x1a2235).lerp(col('#7a8a62'), t);
    sonne.intensity = 0.35 + 2.95 * t; sonne.color.set(0x9fb4ff).lerp(col('#ffe9cc'), t);
    sz.environmentIntensity = 0.18 + 0.22 * t;
    M.fenster.emissiveIntensity = n * 1.1; M.lampe.emissiveIntensity = 0.15 + n * 2.4; scheinMat.opacity = n * 0.75;
    if (bruecke) bruecke.festF.material.emissiveIntensity = n * 0.9;
    statisch.children.forEach(function (o) { if (o.userData.licht) o.material.emissiveIntensity = 0.1 + n * 2.6; });
    r.toneMappingExposure = 0.94 + 0.06 * t;
  }

  /* ================= Kamera, Größe, Zeichnen ================= */
  var Dist = 100, ziel = { x: 0, y: 0 };
  R.kamera = function (C) {
    var s = C.S0 * C.z, tx = C.x + C.W / (2 * s), ty = C.y + (C.H + C.OBEN - C.UNTEN) / (2 * s);
    Dist = C.H / (2 * Math.tan(FOV / 2 * PI / 180) * s); ziel.x = tx; ziel.y = ty;
    kam.position.set(tx, Dist * SIN, ty + Dist * COS); kam.lookAt(tx, 0, ty);
    kam.setViewOffset(C.W, C.H, 0, -(C.OBEN - C.UNTEN) / 2, C.W, C.H);
    kam.near = Math.max(0.3, Dist * 0.06); kam.far = Dist * 8 + 800; kam.updateProjectionMatrix(); kam.updateMatrixWorld();
    sz.fog.near = Dist * 1.5; sz.fog.far = Dist * 4.2 + 200;
    /* Schatten folgen dem Blick (auf ganze Schatten-Punkte gerundet, damit nichts flimmert) */
    var weitS = Math.max(30, Math.min(190, (C.W / s) * 0.72 + 12));
    if (Math.abs(weitS - schattenWeit) > schattenWeit * 0.08) {
      schattenWeit = weitS; var sc = sonne.shadow.camera; sc.left = -weitS; sc.right = weitS; sc.top = weitS; sc.bottom = -weitS; sc.near = 1; sc.far = 600; sc.updateProjectionMatrix();
    }
    var raster = schattenWeit * 2 / sk, sx = Math.round(tx / raster) * raster, sy = Math.round(ty / raster) * raster;
    sonne.target.position.set(sx, 0, sy); sonne.position.set(sx + SONNE.x * 250, SONNE.y * 250, sy + SONNE.z * 250);
    sonne.target.updateMatrixWorld();
  };
  R.groesse = function (w, h) { W = Math.max(1, w); H = Math.max(1, h); r.setSize(W, H, false); kam.aspect = W / H; kam.updateProjectionMatrix(); };
  R.boden = function (px, py) {
    R.kamera(Q.cam());
    tv2.set(px / W * 2 - 1, -(py / H) * 2 + 1); ray.setFromCamera(tv2, kam);
    var d = ray.ray.direction, o = ray.ray.origin;
    if (d.y > -0.02) { var tt = o.y / 0.02; return { x: o.x + d.x * tt, y: o.z + d.z * tt }; }
    var p = ray.ray.intersectPlane(ebene, tv); return p ? { x: p.x, y: p.z } : { x: ziel.x, y: ziel.y };
  };
  R.bild = function (x, y, h) {
    tv.set(x, h || 0, y).project(kam);
    return { x: (tv.x + 1) / 2 * W, y: (1 - tv.y) / 2 * H, ok: tv.z > -1 && tv.z < 1 };
  };
  R.hoehe = function (id) { return hoehen[id] === undefined ? 2.4 : hoehen[id]; };
  var box3 = new T.Box3();
  R.treffer = function (px, py, liste) {
    R.kamera(Q.cam());
    tv2.set(px / W * 2 - 1, -(py / H) * 2 + 1); ray.setFromCamera(tv2, kam);
    var best = null, bd = Infinity;
    for (var i = 0; i < liste.length; i++) {
      var q = liste[i]; box3.min.set(q.x0, 0, q.y0); box3.max.set(q.x1, q.h, q.y1);
      var p = ray.ray.intersectBox(box3, tv); if (!p) continue;
      var d = p.distanceTo(ray.ray.origin) - (q.vorrang || 0); if (d < bd) { bd = d; best = q; }
    }
    return best;
  };
  R.zeichne = function () {
    var now = performance.now(), dt = Math.min(0.1, (now - uhr0) / 1000); uhr0 = now; uhr += dt;
    var L = Q.lage();
    var key = schluessel(L); if (key !== bauKey) { bauKey = key; bauen(L); }
    var zc = L.zonenNach.checkin, zs = L.zonenNach.sicherheit;
    var skk = (zc ? zc.qm : 0) + ':' + (zs ? zs.qm : 0) + ':' + L.stau + ':' + L.lv('checkin') + ':' + L.lv('sicherheit'); if (skk !== seilKey) { seilKey = skk; seileBauen(L); }
    var zz = L.flieger ? L.flieger.ziel : ''; if (gateTafel && zz !== gateZiel) { gateZiel = zz; gateTafelMalen(zz, L.S.linie.name, L.schrift); }
    R.kamera(L.C); licht(L);
    menschen(L); kofferUndKisten(L); flieger(L, dt); fahrzeuge(L); zugSetzen(L); brueckeSetzen(L); stauUndWahl(L); bootSetzen();
    r.render(sz, kam);
  };
  R.neu = function () { bauKey = ''; seilKey = ''; };
  R.weg = function () {
    leeren(statisch); leeren(seile); leeren(dyn);
    texturen.forEach(function (t) { t.dispose(); });
    try { r.dispose(); r.forceContextLoss(); } catch (e) {}
    if (r.domElement.parentNode) r.domElement.parentNode.removeChild(r.domElement);
    if (rand.parentNode) rand.parentNode.removeChild(rand);
  };
}

window.FlughafenDrei = { geht: geht, neu: function (feld, Q) { return new Welt3D(feld, Q); } };
})();

/* Flughafen-Fieber – ein eigenes Aufbauspiel.
   Ein Flughafen von oben: Fluggäste kommen mit Bus und Taxi, checken ein, gehen durch die Sicherheitskontrolle,
   bummeln durch Café und Läden, warten am Gate und steigen in den Flieger – der rollt weg und startet.
   Jede gebaute Station bringt Geld; sind alle Stationen gebaut, geht es zum nächsten, größeren Flughafen.
   Keine Werbung, kein Laden, nichts zu kaufen.  Start: window.FlughafenFieber.start(platz, { speicher, heim, onNext })
   Alles von oben gesehen: Fluggäste sind bunte Punkte, ein Kringel zeigt, wie schnell sie bedient werden. */
(function () {
'use strict';

var EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';
var SCHRIFT = 'ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif';
/* Spielschrift für Überschriften, Zahlen und große Knöpfe: „Lilita One“ von Juan Montoreano, frei unter der
   SIL Open Font License 1.1 (scripts.sil.org/OFL). Eingebettet (ca. 10 KB), damit nichts nachgeladen wird. */
var TITEL = '"SpielSchrift",' + SCHRIFT;
function spielSchriftLaden() {
  if (document.getElementById('se-spielschrift')) return;
  var s = document.createElement('style'); s.id = 'se-spielschrift';
  s.textContent = "@font-face{font-family:'SpielSchrift';font-style:normal;font-weight:400;font-display:swap;src:url(data:font/woff2;base64," +
    'd09GMgABAAAAACmwAA8AAAAAYAQAAClUAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGhYbhFIcGAZgAIE8EQgKgaQMgYJtC4MuAAE2AiQDhlgEIAWDZAeDYwwHG7BMs6KGsl56RwaCjYMAWQujKFmbfvFfJm9KX9BJk6DJcUUJjKMEdj5chK6ho+JEFeSHUCatu/1+tRYeobFPcuH5fr/fr73PxU2bZTyS8cRQSd7w6dbM2n/tN03a/AzPu63nAGQIfD6gsAUUVFDEMXGxBAcg4p45Z9NVNvbZXDY0M63OsjkcdXV3Xd1orbuy6QlWXJjkyJ7wVatS9Ap3lv6fP2DNPR8SDSSEMEgTX0BYfj99U3NGOpyJiwLLB2QIEezu2NrkFJ96dVqVYV7y917ztysZ7lhSZBkhALRQho+f+v5STVuPDzVIQcZjQfY63PuqtUPLMCCNNPluN5lMdt1j/f1UpXqZdudCcbJZAVwAtYCWFSDpaTTvfynjd0qOM/a3O2xn7Y7JwnoFqCwAWu500zXm8SJQQAoYLsCs/r/7qS0LXSFn7KzrSQlgzDdJ4X0YsNCsxsKAUHN2V2Mti0lMH9sjh6k2s8N37vBEJBKSuCeTZDKdZpY8kaA38Qzmr9nvEO1YY4ww8Dzv6Rd/frrynfN1ESSELpxXT9VDNtO8bwsSRS9iEIG1AgL4Aq4iwt/tbg+8iUeMxdxPTRmwwQH4XHizv1UVNkUawRXIc+Hp/O/IX5Gnje3oDq5pNZPNhp/2qRJFzQJ/UnHGDXekeOKFL/4EEIRWjFQWtF9A03oBZcRJrII4GX+WYCBJpl6xZYER0fBJlzYkuY5QooySFaXQfiQEu0Wy+6RCXsHQgq0CIkAXMlwxUqxDcSAzCfGUYtBBYtoFBKlWSvaaTIESnRAmlX2flAypBTQQATqIhThK5YEIz+AhyOK6YniDjGJJpPlCfAeJsaSjZC/SLKi1hFvggjvJXyhIkbzKUAaDJ/Qll1i+ZkUF1Mrs164lI6BU1d2W1E1SutqbI2CuVCgpZp+ocJFU+CH/3RdAQcZUNR+rpeFQzQfvonKwFRCgVy0G2ICzyHsyvgHKsWAJyGB2t1sa/I41gVDch2S14RwBZsvvj2UI+d0YT7wJqDRAqOYC8605dNPh2k/hzoLDZi08ZupSv/b7J5lL57K5PK4TN4Cr5PYueDzS7CyARLbrn8di2UUw157LXMU/1X539sZu+cr/+x/85XuBEfTjCA5iP9ZjGYSPjp7zzIJMQ5HYWQhZroCcBmQtEP2ZlfgeZ8YR19nGG9xQ5HAFUNuIzCJLYe1isXDMwExKlN0kpcHz46Gog1BUdDCcsDkZHajjhKNMSqonRcVo3EUiRBt9Zem/qFocjqFPfkgB5r9EkqXAzT2sLJeyXxuGAygcmp9l/etYKc/4GgizRNy1S9oMk9F9tWzWfZjHEmXxggqnym9+Qz01ZSNsI/p775VXU6U7YI5K7wKSVhs9rpvRtgPXO35Ih5B8jvrDfFVurrkPEHEM+ByI3G9otYMrsKX2PwUXPfufDSOi0bqEToooQQAXd7dIbranXnqgX9s1rQVYV2UoLUBQRAmAVIsxh7fkxcP0o9rjHGFRQBIRtgCTfqccV+sVQREtv0ZZTkBU4pdFCEisKERiBXAR4FHacSQxySNTqRm2Xp8r+wRmYkP7PGOATfV/2paVrNLI00DsqCLmXDjDdL2DiTK3YMUZahj7TZbD75AZuv67lHJ1rF0YhiOwcfolJZYqP2UeunriEuMLkhqmao1QrmvZWMqNmRpqS9ZTuhzzfaa9WLCdwV/MYLooEnnOg4DDlkLSN3nAIVQczsi4ewyqy1mY1tv4tT/52sMAQhOQ6W7q+UvhC3m7IGmeq2MnHIHz85BsS8I0VpiW1BRKYnquMcRkpB4/CvJbLmS069T7kkY4dPJR/N3SV7GuNtMlaaoU9zzmm86tosC64FTGPxlw/TIRKghK3uhZyoXUx3S9Yb6/0xGYsAwHy1VIqqCxzGFAmlZnU4HipdockwbKnETWPXCBdXlIdknJoakgG0qqQMww2nF2KqKyM97sGub0pkbOgdhPCxSfao/+yMHENGZmPzgVkn/S+6OnfQohyPIJUQM5fPrCDZZYzQy0PoBkyKGKt+ovvNkJyS5gHtkz1Md6UEE4IO9Lugvj2wUOc2hqorscBO6EixmQDRIYfJe0MBqua/kNzkU1gKRdCIm1GNzIUW+zMCTp5mF25yGUFPfpIQdhOFUeBdk2LdC4KeEPBxw+bmxhezNcwHpHv39eUtbBRJ7bYvZTZmleR+qbWrsr7+CUf1yfp4scrFsKqgJf1+ZF5dPDt65FS7HIww1/d46ub4Jh2ByOTJSxY3dl+h9N9emYYbq6dxITVsZRbfiPZrXWtrllFR2c7oekig6cpbjiOVj1hBxw74VXaexwwU2PZj5iF2tCdV/XAgJU2i6BdxLnGp/TLFcby6gnOcAhEOgxXUN73HhHGr3XtaSkKnwd6yxhganGeQZOs2Pa+7Jcoj/Uxm1f/vFY5c9CQRaUP84kcZjWDJxl/8NaCfPjAj3t77qZLNB5rTaeCuWBUujJ7LOTMwTaEe1KCuGJaJuUjxRW+0pHwY4ZyOkhsoa0ECz3N0uaBoGjnyur4KZcNsaai94yh8xytXcOy3c+BX1TDlohcrxeYkxy2HFGbrvOVFTgq53w0oeyZsgete8JEZGoM6P/LArCpinZdFNxhqikbhaxkZjSYvsNziwSfaZP6Vhzi64/t7MoGsvzLbGlf5zQgf1fR55udjBxzuBh4/hLGZDkx1vsrh6hrf2mJnhkrvqlOQrEnGzV09wk4dJBRK8Hhk+GSboIF4QN+ZqLRhW8dKsuCP5Fi9M1Puk05bPSbF95D2dbIroAd1XJN12qd6oP6q5AKFI6UqZ7gEyvcktTU7Mei65ECAhdfB+S83JAsLT8KuBRNKmhRGd5hqOTWuKQo85WL0hk8u1ugeJnjamMPU7jCaxLN7cbo2J7UJdjcJtb3Em8almdDJJ2Os83vWLmPiTOFGtmemsRG29w3lmdmVE3s4M1S5I5fIRxovqnsa/6GTSK/Hn4+iNbGTfZT5xGrimQG6/oYM9pERudZ1Hnuy5quZ5aMVn8656Z6k9WnsNVSabLkF7Yw9B0l3zGJPUZfMvqfN0l68R4O31ZoKm7KckFZoAYmwiIN4iWjTHmUrKHg9KS5pCvY/fCS3STq2sHd8nmC3guZxySPSPplSfW68crEo8wOGuDgUz30Rxezt6LStcrhJ6StKcQ79NpEFhhTJItcDJa3qBdrvZi0wL7kAGNj0sOwoxM68Y6OczxJXE+aiPTs0qU5HlloHSzTLC78/EiWihendjM/sOjMY9taLKfCYzdX3IlPXyW7/nNGZC+z4SpwVC2m7BYIVP82LMYLHuLYrMiOpezfkh+6imteyiJRUiQDt9rX8338wfofrV/H5uMhRDuCNHfaYLWqSO51sQk3e5mGJ7ARuCXlUhO2Obq2TNLSBpNV/Qsd81bMTvU0H4Okh6zgdCSGr1eHG8FUxB5sDuQ6GyfDdPdt6dmnWc6GjkjfPSdhUsYeCqCMdtXUNm606AWkl/uFbg49og63s4Ta7ELKRYLGFu/C/+iFXarS+elz9yItZF5hs9H1HHig6QKONyUQXHTBoqbCo8f7XVt5D+jaFnCUEZn+EiBUhG9L+M9gYlqdZhzuNKYh+Tdq6NyGtxD2g4+/ukLeYP9YrYgzSgcecJWHsa7GpiguM+Y3uUyHSteYkwPVmY6+IBD8qEqX4HkU0m+nFhQkHSZ6bUVgQIDdHZWlARryQFNu8FI4s+u+9qrrS1vZzfXdN+IrQzn3EFwKlSeNnmb8ObG1M7y/E5IJjc57aB8Nd/ZmejkjmLp5D2sk6Sz93C/4WC1P6muwBYrDz09FDcf0j5VoO5uHTMu642m21vBxD/1uvMhs0PgN0Ww0b3G+KvHnZZ5phoIR+OyKtVCPOJkI2DlRI8WbRWqO9aKO0HCGVGB9aV2EHjmlB/VVU6/D1jT7G+zqWG60JKSYyKCIr8zcM+uMKvfqyTKGac9WYj3pW6JyLDrdqYKybP02M839gqcnU/0hiN/vjHLhMrHtqP5CK8jkdU5wJiKfyTLVzjz27nSdCpFgfOtDTgQ3byCxs4TEQxbA32ZrsIVbKNwWnqCsRQ+XIO6R25l+jkkk44m0cFid+BVo9h+EfJow0Cyeyh/OeVo/iCbznDA+nw/hHSf6Z2lPv0IgwzWVau+RFKqj+mY55a/VG5hI9NLi2L5OFdR2Xp3vsYzemsxB3DE1Y15jBVZhDiilMaW/FOBc+kzHXtP4PJ8JoKR2IpPHhA+EmpJPVAV2bTuDtPVseMdoW9mPwFhnKH8hvQsMw1ufFV8vLXwr85djhhnj+cIVL4LHZWmFhpQ8zsQU208w3a5FzD/2W5UPKbpwPlXlOrO2upP5zzlQSDXnEjvsCqQkLCUKvzOdnEm0HBJjYVPp+PXtJUitMhbBUgHv4Wn9FhSCX0+czsbf5rxBjltM0jkam79hru9VQtcXuaQTEBDhbB4EUkJ9m3D/19OorIlp0auIEGOABRnQYCoa77Ip+GTGTOQZkPLk37nrRMuRusJbtk90VB2IgoVTkqwx0ogRGTTkDE1pa8UBEC91O/LAyK3dIjFWSbGlJkYHhZJifr/e9iOX4e3k3J7rJKzBJ5kIU5rTmxTQcNQChq1aWD3Ec9309Xk30JY3FySln7FLkd+oTH5tn0g3SuabDxZ8InhChWNCxxWpE5hyW2UVW1s8ygjtyu3ZX8JOLw1Flan3Nle5fBhsvDhtlKssGMmYAhfjjb8Wee1V12AsDkcVrAkHlx6GOJkjGk4F6QIPb7ETP0p0OrRfPv8N4d0/T08TLAER4uxfv5GSdKuc5WdQrCOkqR3MIFapEDgy8x667aZya3v69p0q8KBh2xYyqEgLV60oS8pGvyl/l06+KX+6AWUuuFjZR+a55FONCMPBh7bfbG3GVjd3qSq60NJpjpqKer6rZHBmdQ2t31g6EPThyTKAntNTadjVSJwmiP9KLcA73iVMvMa/7UICMT4vwmsWSunWnLtoIJk57IlBSrFu2sX5gLp5bX5ViMLdcZ207N0SuWF8CxO/fHiUxxHMkQIc4GrlpqOc+cI+yUsmkGwrYxl2fmMwBv8+ZOUf24BgfXMlXSVBxrfc1pBfTcxCY2eS6ZoWXIS/utGxhR/xqGnfsFiRWL/PY2xEzS1rT4I45GMncCqKv3Nz7RaPhuwi6P/orGUqZcWsXH8d/8tAcfMgIFQjbfs9lEehHkLrgYc+QiHy/LIlGpFuPUkp5iJZP6TYDvR+KH2Bs8i9FkJNEpqWyF0PGp0oAo5ruwZSUNIWWr+10UVuoLWArRqrLOMoxL5pJ7dJfqm+hspsFX7LsbHkcsR8GubYdSICHUCuQITWwZur5skDU8yJy+TWBMkISyAfWst2zQnHxT6ujcMzriSWvQs8Rx4LfDbl25PKb67x2Vujd/eaDu7WI9zayS2ZKmTHLmtjFdQddPeNR6rMujkovM1juU10pW1Xev/W+wvmKMSplqe7zpZLmrsOk0YcPvfX2tZwuNzRHlVJp5V5TjqXErB/CKMihSJmvyFFG6ymOfr6mfvqDZIkxBlU7ibyZXV2dhAkqtS7WL3uHKOGnvKzeVS6VUwc8mcNRqX1WFOP2vKrD4Tlh7G2eqy9UhZ3zxX8TsxjlOnYa9fmzsxgru3SF4g9TmaZiudZUaV2E9esLdk+ruJ87BbPPUNBc/aKwbigoNVI3MrbtTlmKFQTnLT6YOSzGkp77EjRLSkhIOtu5mTwyR4gpTAd+IX/Lv6L4PRnTvt+OOFl92L3HqTwcHM3b3dzzGC35OHi8GXnemHipOHX/Mpb6Z6M3eDg8luve5FlrZ/+wGVoIFK8cQ5ZVXZaivHc1YhydqACu+KBPjiQ8hLVRaL+TeTS/IitFCt6kDdoP1gPgCZ8n37SS3BzOAW0v4+0uVJwvnLpL4D7fwH9rUT1K/O2EKxiPPvvNFJ8UJbBTWD66NLcBHy3wTuWKJGkcfQowjAykHpWNOhe3xwMMvTNYn91LjbESsAZ9FbhrO3HpvZOFi8pX8n3it+myzOKDNv8zKDHCJ0HXpTAtiZDjeJJCgGCwai+LaKXCfzo6cm5vWQZ6yyv0NZUY2LJLrHlxPrj+nDrqKUMZ8AHMZkqDdYrgoVEfxvWwpwOqZ7/xjjsL1LpJ+32JDSJhkr0asaC0JbZU0Z7TWt+vliwHPBrMeEgTasEc2ez8e3XO51jnVM/nWhbxWqDQFWHAbjNXfAgVOwiW6jxp0HEQ4lhc03ls/7K6TFl5CLt1ComZE2XEO8Gaz0gvyd2eDA91rvNFx9cGBeemFKWee85wv3bTq+a2rROrl4YK1RyomPluO4ZTiGCvjh9NdGZNZ7XlxnZzncJKYB0ZIhFaBNZPc0v+qoO5upUwTsmV9yrSEX/DSz1Cvdz53F87Jk+Sh5biWPqW9gT6JEKaSAxkM6fNTtcBa7qLLmlwXt/yzYuun84jvdB/zZdpnLckShHaFy1SYwrRKtxbcg0CvS+IA1xmFybaXu3AmZrz66MWGGjq2i5D+dfUjtfUYGr7aqGoIeNfsC87J6qQ+rRiafsmMXZL4xcfWRGdq5g5IH/rqoh50kOtUJtzCGrHqt+V0GTafEJlaUZ5icBBHq9a84bJwWo7iK3I3YbKO+/SCdGXip71L/ztHnT0+vHjhk0zQ/ibP/0fP5SoWqtHdtup69nM+4tpI43KbQZlZXZCzddajnLSvRqNz8oq+DKo6GHR3gBngZG6AsEkq487Yym9OTpb9a9e+yIdkc3I1KQXEYReJbSMBEFiZ5W4QlbK9LK38NxcPzsPnYf15yti9EZIby9a7kLwtIrnPVka7gpwtlIrVXPglx7TUUoDbujzD62fWcgnA4RgRZWC+JXbT/hOnw2YWAlUjrIe/dumvrwYqAPs8zM66UZIKvn/HM/lBQtxtWU7pwc3NHoBSeK1aBj3fiLKTb5VMGKCfywN5T0AA0XNUEbSQ2f8D/29D+RODXEa/agp13LDrxP8HZZoKVn7yBHrNy4NTxjYfOblBX0NUoMcuQALlV0IOj9Pti4guAkQhdg572PO2Haz3lGuVVzws8ZSXNgYIH1X25GqhYIBYUQwYo2UvslQwpctVQsWX6HMb6gE0SyyFKniL8J8NCNWtg+j28JfsQ72cvyBvO8wZfbSm9CsZsha5AoHG2VNueb2lxyP8q1dLtl3tOcOVnYuUDImgqo1ynvNxAKnOSiuaSvKirwRuQRCavaFwbOI/eusF2GV6L8cietqi67ZsEBZiM8oCswO75jvkYPHM5NhoNzBTKz217fH1JJ0ibCXpOLGbZVs8A+CQMbqH7h7OODjEOHS0Z6D+FD03YKo/LCzZvCzWDLosUcheP079mQWNNplz/rN7dMIjT2egIW2z53w0WLoCVepR9j4aWlOxP4xRFmChX33I3rNxeTu4+bhvMcdW8t+WMTEIP3/EM6mawe+5o63j96ZMxrmm/cujrEBl6QbgLiPzPLdXT7ECom3mvnmroX9BQHNHItrey4rsWt7/PE1BDqx9m31gfFltS29lkEZQJa/xjWQaQTiBfIk83QKWObo6l0CBSbS1o2Et+QL6ev3KexbZFlaecd/88OTJFmkcFmMOIeBtmeZR52DCcWsdKQCH614bkxtksxsgBecClsJon3VW0P2ZVdMFB/330BBSjSNKwLrjI1qElRUHSQh5hKBLv3zCkB9i1bbSSFWdjvT/piE6QYsOdO6A7rbiwsY5lRvlsTNquFSTacNoGlXvB0g3nqlkxKMfb2z9C+YM+O/JJb+/t9k7CcJoHI66DSARUynOLWEqpkkNlvtgX2cMWFtTlPrKU7XbtaLcGNv9FMUBOsu/HBqv5B+ajvb/PYiWygI4P47SrDU9RVB3L01WA1c7Pukd4nAiszrPx8Cz6foHa0/EUlwDI/OjqxA0zpHOh5M8+fUjtBcK1vzEg5HsPPhP7IpVoh2SM1Y4ksw17Fg1KigdCbLouG1NTtvAgoZqnYPvgXlU8yNLmFGh2nvfF0PEcJ/Rlap3j22imFHiM4A7ZnttLmvjQMW/Fm2ivmz7QtzN3Od8HtQXgzudsnfRfgst3VIWOzOt607ZycsFi1zbOVSmhL9+dA5yHCHqGGokk8GktTMmjQLGD89Ke3D213Z+bO9IYQ9xevzzPH0LiATTYQ//nUmfHuwUrr8zJ0+44qWIjuep3oK0pcLmdizO8h8rxcQCmMg9CO8GDWpxo2HajytHBOEQWCL0oJlKo2i40GzeAA0+yilo+LV78TCf7V1cf87PWbj0cGh3OjPIVsvfCSYq8kFU43rnTR8EkEr0Xfwh1lxJHulLBikowlPmgYxIsUU4eXOoF8DfCZhj1CjWMDFTcKzArB5y7iRxCUHRN8anzk9mr5xG1pb4rMEPI1aghIB4kpsRZYuZlHy/blDR/cq09HGNNzyzMfvjQ9ggO/IVC5+sBaj8hK84SBT5Y531ovswBGgrF9GE1NAcV58z3iHDHzHvr/0iP2n1VivWHSBoCM4g8IsfSRkmnNzNtOacZUYMrnxyOTisR4/pwDjI+RqoAtLkfW7qnmrs/NndPeWSOVI4AqyFUH8qKZ79EIn4YKGZhnCzDPTeVN8yUL44X/ieKhr4NWFCQC/PM4E+r1JKlbxe2P432arU9aDtSTzPmtG9/wf3n5N8CgAKolGQLZBSD6MSaEyo5zo9QSx0DRoUckt7TGm/rFATCBg1SdzaF4Nsiq9GVRK8v5NCpLpqqvTIGjAttUGR9khuKsks01e4uzEOAhMDF5Vihsz3JKlIO1juRvJ8YijVDPZAGCN9gD2IFMq79VBjmACaCzgtzGA/kKabBRXVWSmYFQLwXnkVoTN4xoswsYc/zosdtwPMt2rfFLuuJ+3130SPZI7dHDolPHZMSgJXEGBtNmUcxakHie1+3dQGNP5qeAGQ9ihYS5L1HfohaZkZ5VzypnbbIrkarkN5e2wH6LXbYWfNK+cY3oD315SZESQqSHD8OXEwo11o4BOWegAVn/zuEJWoYaBUulOCcQ4FO/wEeX0U7i+LgOUzbPEVPs+C9vUffl/TpZ0GzSq18EdbxzkGiksf9putdD+zg1sB8ESHzDnQHowM6enXfuDwl1J9CXRMVEj4rPz7t5PelD9DeCzY15daxp8kohT/Q/imwgXlvFZxoASX0E9EKtx7DevyRZW3llCKkTO54URMCQh0qDtbHnMwXmHwO9oNDVhv53uzw/z5u4d3KyQpgaML0LpPBFD+KvBSxcI3topVzbDSXDmoI18Ail1SE4e1BUpPAVVBMim8NWc/rNRpR8WZ8HI1Ki7MNImGKH2QH1fH6voZk8EKY2SdqZBly4ZUychy4v6W6TRETo8SPx3fFxPjOg41GBZ45gVcaDOaFuXq9F37MDe9p0HstSIiJ6aodwHsFeWYKeLlKZa5SLZUBn6mOC1DB0Xjq+0KzXahds1yPq84uZYihyUDSCsKSNyVtgippOpTgGCuHYPSHRUZih7yDkOFLFGYA3NhcgBHC/zGXg7SkQbLdWIVHCptQEsWJdvbReaRGe2rdrBJSesrrYtoZVIF7zpok+hwHQZbLfKOzX7goNdrjbzcVL21uZafFinBxcSRH63PeTSdlu7rSVVJ/0C9ELkH0oJcgnix7DAJMGY83bfpVFP2f1tb+ppbBltYjn+cwIhNzAW1Ci08xfP1ZB8JbpAxIIQg3RfeY9WFcB7AsUSzdEbYiWl5kb+fGLCE78drnfNJ6hCndsxvcSdALCaqHxcSNeJG5IPtVL/Xh3gtmuDMfzlu4tH15HpzfCZtbb3WWB2YMFD/oK/6r02knCFrj7ASqR4VtCInm9KeYvc5zkyrBd/g6WmDPCrdJx2XhbAmEgsp2TZCl0IHhAIQn9xiSlhuSdxmSl+N+Sz+nP5p+VA8yLdE16LyesYx6FitEZ3EqrDe7ajSTs+U3SsjjHjAprzFtFuoornMytUnRuVYQ3Y91GioQUHm6ACz/kQtgLoUDElbQpByCiz0G2UFFEz/QycGN3hiBhpodyJO63fg7+l6hlgwqiOhJhpN5R5IV5lk2B6vsi4wu01j/QaTaR9wdTj6/mwBGyMRIfdVQWVnhIXKnUiTrpMhQsF2Vvacd6QXeeyV5pQr/AsqXkavywfT9QuAC5tb7MBwoJym+ckeji63otV7sPg2eHghFN6P/lhKKCZtJQF3FnMf5ImKdbz0RPGTmw/UFcF778oVL8+D8erJ574WH1N4Htzr3HXxei9QiOUpcsMxGUTyigwVFp5x6LMHZdJDvl+dBH7VIR+x+DC/hJOTdNbf3yl1wKisgHiGi4D6EG7Q/IyQGU8iA71+0A7+TCjf6+qWUAbJcSh/uWb1Q7wJpn5++ckvVYQASm1DCWbyV1V6p8Awc5uk7wst2TJ8cmNskx5IK9HlnLTH5LLLiJfqJXBTXa8qxyTnvkjg0B0ZbtmpbtNQFzUUJ0KT4zTD7JCZ8QDYy3sSEziGaE+X5I0eulvHyA9LKPZXViMVyuC1bQ9rfxRNM1n6q4V8og5QTOce73iGz34LayvBsCcGajrJJpNj4DnSsxi8fUh0+u1Bb4W0RP0estWIqgc/9HJPYT1bTgYfv6yLpY0wENZNvxN8krODFd0CS+98fS7ESVKz7UIWncIdQLSMCBTdYXcxZ4Wyx8cX8k0QktEH8gRXSMiaEOoETJNeg7OmKpELn6/G2XLJ/4irVU4rxmiD9WFiAglwoxc0FnHhvzAzvPrVs+TPKcFtfmJx0gnSIEM02YJbtkoeWpNgthkE2/leNiqdekqilScrvFzLCQ0qqG+99ksxyhgdeAnjeyKZuliJLrpnh+HqyubyistLa1hXAZlNERYWZsP///TDaDN9lZflMMzN/WAJgnjo7s+DoULd3tEvsBqzTA1sS2TWuLL15oH9lwAJhdAkenmpLjejVlw5kH4gopK+YCHm5M9ALLzeVg4aj5Afke3UxywWZE2RdKrRXYqL4j/ASzHfkQAJOfpCc4tLhsdIhabhOgX8zGaPNPuW0wM/PJf66N1bPAyA5iU/LtkIbdiysrzuzCF1IQCywz7Ab6399ECxHx3g4iT/jY7jUkbVqgZhyHz/Gv6r84xf2lzERKMD149rzFuU9qkno880IZXvu31ZYnl75AsImmcaiCBjj5vgE1VigMwy9rR6nKhV5ZoYhx4Tir2a2GaaIFAJuV24/GVYfdHvtslZ9kNP+Hr4wlaJJz1ZtO+WDticE7asxnhba2fim+es1AnF6UY5627FwvPcjZnhIjluCiDSjnU4TiQSZIk/uIURN9e2jQfOWKZ3fDzFQmAjSZlZITgyuYNHjgwms/6EIZfGn8wf8QKqZ3H9Zk1Kve0rxewH4KxqiRG28x15a4laTMTYDqN+QAwgQvBCdTQRJsZ6u8T0EGd48KeO0/vsWcp5v4eDpRGZOjV1PeECiT3BMpYlo3X7ymZZ4ZFHbt7QVVjeMlWWaxZKAyrtyD/4HJxxSLrbfBjrNOoMrHE9DoAMIH46cDOw4IZEoPgnGjkmGDhRNHYrrEwiDayCC63wIfdemIlZb96CU/d/I1UiknJ8CLlF6YpgxPRTEF0jyDVFNF9+Exa6BUymMopHB3c/ClV+bu4slkd8XY3iNNyBv7p/iTU1/DBKdQ9S3Y10LGx/sJDjLVSDVOsh9eAcwMTqggQ9qYUxKiyVRxLPGw08ARLHiCpvi8U1YxZPwp77NGivfRxj3fGa1q2YmPixoW1yOM+6lmwTRuPTzzJ0ksSz0IWHPTONaD4Egf3ZqOsAjLMAfezNK4fm5J3n44i6kbfbpHjiRc2x4sfRABuUo5VS2JDUsYVuwOf9kuT003sLyO7/tzlH39Sf6Z+T28vM2ECLFk2YXQXfmaG0aMCiPu3RAa5ROoHM0MAFEiBPYPCpvR7ctA4lTk/C6c4wNYYETpL0KsWkvWDJ81VVzsk2N9BjlVc7IqcEnkLBQx6fCNjDOrYOfgd0TrVGIhqDkdw8Q+zim/ifcdTvQ7fi/0TozIQADJbg1+LT7KqyJxv/hiQ03ku10f2KsHC4okviqo/gMO6JdBv6MgDaKX08UZhD6PKJN9ltwljZnaVpIWC6JnnfwbOSB04tURSLwNg2qh95K4XL4Lrmc7Pb1JVwDoTaLdgQZgpx3IbeRakiECGG4JlOyUbhuja8pH7wS+Eq87DHmoo7MlO7WBOzKb2+VhPl0jmYZjaOZWTS6CLkA5O0HT7ss+f5Z6wnxpqvqkoxbJnaCca573gneWyvTbuR9YtxJwK5P/kgIdtbcfoYGze8s1037az8L2Cc+7ztbuxaeyuyJxCW1Cr/2/y6TGDpJn1q22WIbBQFku7Di10oaI/KOO80KXrI/e1Ft6CKE/e67ILGIrsOPsh+3qzNI+/+TOHaf9qoX6QjQqHDv0NYV8yBik2ppgCZogi6Tbdq3XUI3C7bu/9p4ISbZDP9Q6Fu2euv3P383Bt6PXouKUHjQZhK/WVImUXUBtG+QtVkhhLVfe3LtBPs99r7CWF14+YM9ZxnPwGAg6ktR+Gub10gyf57uCxZA3rokQWSlpQL2Y91d4ZTD1jdKIdD/Z2hFWLQI80o2RBd6Pcj4ra+Te1MnFMJuOBPA336s7XVBYjvePl1iFUkCXbtEMuvbectzl7L2UFvSvy6z6g2gJivmWbGvOcKRbKoS63Of1tW/5dzQSe4aPDTaGYPdo+jT93qtEy5RIf/rMopR/g3cgwq6d/GuUxBFZIRnLcdE1c9ITVZ0IiFZ2fCr7RnGZF2G3Iv2KGmiA6rEbYZf9kwCOZ+lMUkbHlLvHna9EF6T2th3KwO54MP92s7s5PUhNK0BFoCw+m9pDWcIQf+BNV8AeP5CX4Npb/EEd+JtBPBEQSYxWyeI9JVRbmPxxGOdy2UKSp9y9V9WSSDxhrAXJjkY79j4bSRWQr3DMrZHRhLGkjnqwTtbUniCnBzQRXzXIagfORGRi4dWX3IKwfcj+wIw8iaSIkAKW/nAKyXFzvEsQvjLIWw5gg6T54FdIZlvyLxPUil2i8g8BPIWtM6ROUh0S8jqImsEuwBuncMuhiwYy2kIncduLaw5R6kPqYLrPDk6n6FIkPOxO0JcC3fTaULgr54Uuw89b3SfoluPnDXRfiIRIpFgFweTSCQ5MjghchZE5wp2FtDtQfYcmhXguEShcdfvsJqHoFEwcodmMXY1ZlbMsOsockgi4vsSq/sSWg3Int6KiLzKqSFx+8bwEIyUR7FL3BsVtwVEmSiWyVcPLPNoCiI6HPF6C3CV3DE4W0bU75KehvEZmF4uVRHCWg5/8dtmEy8egnwhydbpRxrSnLut5BrCXimcLQ+OVkMYRFcTt7aJ7fV9JuUM02Q+pflYwpWwoH2w+3rBRCHsnbwcToBBTEhI35jOSw2HN784XSn2IYn2sYj1qNgIine5H4ViZkkLoF4F77wkRaJuCW/zmN5SAX6QtFMY6H99BfM5Ph1LoWDxii2IhgyiXCq2NToO9WSCFeJ4vX7OuYISIZTDJYo/+yWGRpmHO8wSN6JRl7gTjBf5WwmYUnOEKgTgnlgtR5Uil2qc+W5U0xxD5SkqoKSeWtSBiYpIyvJlmTzxildJqNx1uXhUkvSQMnRq2XCZ6Gpeo8fzik8uFwB353AXWEmyN8jjoFhXFqg1hzp2laSrQrkKje55Qaum5iIih7NWNdfNsbkLlDnFPB5aSaUdGrs5CuG6kb3IJs6Ie17vAwrRI6/uAarTlBsdtYXLJabjpawTc+H5b+FhyXGDdggZVa6f3Vnj3v1SonjhjQ+++OFPAIFAkIAhQ4GKHfbQoMOACQs2HLg4wIOPAEecECLCGRdcESMZz+rfgwcyPPHCGx988cOfAAIJQk4wIYQKE05BSUVNI4KWTqQo0WLoGRjFMoljFi9BoiTJUqRKky5Dpiw7LdJu1DrPdVhmic322zUr1i202r/+s9R6Xc77wwdbHPDJR9N2OOSqyw7LlmOFXNflueKa22646ZYX8k26Y9wRBd5b6Z4pdxV65Y1uxYqUKDVHmW3KVapQpVqtGnXqvdSgSaNmrVqM2G6uNvPM99pbJ/2i34D7HnrgqEHHDbvgmCEXdepz2hk/z5oN7z5q/4qkC2Xe4IUprf/GmTzibPvXeikAAA==' + ") format('woff2')}";
  document.head.appendChild(s);
}

/* ================= Welt-Maße (Draufsicht, alles in Metern: x nach rechts, y nach unten Richtung Straße) ================= */
var T_TIEFE = 19, Y_PROM = 9.5, Y_GEHWEG = 19, Y_STR0 = 22.6, Y_STR1 = 29.6;   /* Terminal 0…19, Gehweg, Straße */
var PUNKT = 0.42, GEH = 2.5, ZOOM_MAX = 3;
var FLT = {   /* Flieger von oben: Länge, Spannweite, Rumpfbreite, Sitze je Reihe (Blöcke mit Gang dazwischen), Reihen, Triebwerke */
  propeller: { L: 11, sp: 14, fw: 1.8, quer: [1, 1], reihen: 6, mot: 'prop' },
  regional:  { L: 15, sp: 15, fw: 2.1, quer: [2, 2], reihen: 10, mot: 'heck' },
  mittel:    { L: 20, sp: 20, fw: 2.6, quer: [3, 3], reihen: 14, mot: 'jet2' },
  gross:     { L: 26, sp: 26, fw: 3.4, quer: [2, 4, 2], reihen: 16, mot: 'jet2' },
  riese:     { L: 31, sp: 30, fw: 3.9, quer: [3, 4, 3], reihen: 18, mot: 'jet4' }
};
var WELT = {   /* Landschaft je Flughafen */
  wiese:   { gras: '#a9d98b', gras2: '#a1d283', baum: ['#5cad54', '#7fc66b'], art: 'laub' },
  berge:   { gras: '#9fcd8c', gras2: '#97c683', baum: ['#3d7d52', '#5a9a67'], art: 'nadel', fels: true },
  hafen:   { gras: '#a6d59d', gras2: '#9ecf94', baum: ['#56a65a', '#7cc46c'], art: 'laub', wasser: '#68bfe6' },
  stadt:   { gras: '#b5d09f', gras2: '#adc996', baum: ['#58a259', '#7abd6a'], art: 'laub', stadt: true },
  palmen:  { gras: '#bde39a', gras2: '#b4dc8f', baum: ['#3c9c57', '#63bf6d'], art: 'palme', wasser: '#4fcfe2', sand: '#f4e3b4' },
  schnee:  { gras: '#eef4fa', gras2: '#e6eef7', baum: ['#3e6e58', '#5a8a70'], art: 'nadel', schnee: true },
  wueste:  { gras: '#ecd69f', gras2: '#e5ce92', baum: ['#5e9d57', '#7cb86c'], art: 'kaktus' },
  zukunft: { gras: '#2b3459', gras2: '#2f3962', baum: ['#45d6ff', '#a184ff'], art: 'licht', neon: true }
};
var PASSFARBEN = ['#ff7a6b', '#4f9dff', '#3fc383', '#b38bff', '#ffbe3d', '#ff86bf', '#2fc0c8', '#ff9a45', '#7d8bff', '#86cf4b', '#f0647d', '#3bb0e8'];
var KOFFERFARBEN = ['#e0453a', '#2a63d6', '#f2b92f', '#2fa36b', '#8e5cc9', '#f08a24', '#2bb3a6', '#3b4252'];
var AUTOFARBEN = ['#e0453a', '#2a63d6', '#c9ced6', '#2f343c', '#f4f5f7', '#2fa36b', '#8e5cc9', '#f08a24', '#6b7a8f'];
var LADENDEKO = { cafe: 'tische', baecker: 'tische', curry: 'tische', burger: 'tische', pizza: 'tische', sushi: 'tische', eis: 'tische',
  restaurant: 'tische', fisch: 'tische', bar: 'tische', lounge: 'sofas', spielplatz: 'spiel', massage: 'sessel' };   /* sonst: Regale */
function zufall(seed) {   /* gleichbleibender Zufall (Bäume stehen immer am selben Fleck) */
  var a = seed >>> 0;
  return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ================= Stationen ================= */
/* art: fluss = jeder Fluggast muss durch; laden = ein Teil kauft ein; extra = Bonus.
   g = Geld je Fluggast (Stufe 1), c = Ausbau-Grundkosten, k = Gäste je Sekunde (Stufe 1), p = Anteil Käufer, b = Breite, ort */
var ST = {
  ankunft:    { art: 'fluss', sym: '🚌', name: 'Llegadas', txt: 'Buses y taxis traen a los pasajeros', g: 1, c: 6, k: 0.4, b: 330, ort: 'vorfahrt' },
  checkin:    { art: 'fluss', sym: '🧳', name: 'Check-in', txt: 'Entrega maletas, recibe tu tarjeta de embarque', g: 2, c: 9, k: 0.5, b: 340, ort: 'halle' },
  sicherheit: { art: 'fluss', sym: '🛂', name: 'Control de seguridad', txt: 'Bolsos por el escáner, viajeros por el arco', g: 1.5, c: 14, k: 0.45, b: 300, ort: 'halle' },
  gate:       { art: 'fluss', sym: '🚪', name: 'Puerta de embarque', txt: 'Asientos junto al avión – aquí se embarca', g: 1.2, c: 18, k: 0.6, b: 330, ort: 'halle' },
  abflug:     { art: 'fluss', sym: '✈️', name: 'Salidas', txt: 'Más vuelos – cada despegue trae dinero', g: 6, c: 24, k: 0, b: 0, ort: 'vorfeld' },
  kiosk:      { art: 'laden', sym: '📰', name: 'Quiosco', txt: 'Periódicos, agua y chicles', g: 2, c: 10, p: 0.35, b: 160, ort: 'halle', farbe: '#2a63d6', ware: ['📰', '🥤', '🍬'] },
  cafe:       { art: 'laden', sym: '☕', name: 'Cafetería', txt: 'Café y pastel antes del vuelo', g: 3, c: 14, p: 0.4, b: 190, ort: 'halle', farbe: '#7a4426', ware: ['☕', '🍰', '🥐'] },
  baecker:    { art: 'laden', sym: '🥨', name: 'Panadería', txt: 'Pretzels y sándwiches', g: 2.5, c: 12, p: 0.4, b: 170, ort: 'halle', farbe: '#a5764f', ware: ['🥨', '🥪', '🥐'] },
  curry:      { art: 'laden', sym: '🌭', name: 'Puesto de currywurst', txt: 'Currywurst con su salsa – ¡todo un clásico!', g: 3, c: 15, p: 0.35, b: 170, ort: 'halle', farbe: '#d9372b', ware: ['🌭', '🍟', '🥤'] },
  burger:     { art: 'laden', sym: '🍔', name: 'Hamburguesería', txt: 'Hamburguesas, papas fritas y batidos', g: 3.5, c: 18, p: 0.35, b: 180, ort: 'halle', farbe: '#e0862a', ware: ['🍔', '🍟', '🥤'] },
  pizza:      { art: 'laden', sym: '🍕', name: 'Pizzería', txt: 'Pizza y pasta como en Italia', g: 4, c: 20, p: 0.3, b: 180, ort: 'halle', farbe: '#2f8f46', ware: ['🍕', '🍝', '🥗'] },
  sushi:      { art: 'laden', sym: '🍣', name: 'Bar de sushi', txt: 'Sushi fresco en cinta giratoria', g: 5, c: 26, p: 0.25, b: 180, ort: 'halle', farbe: '#c0392b', ware: ['🍣', '🍱', '🍵'] },
  eis:        { art: 'laden', sym: '🍦', name: 'Heladería', txt: 'Helado de 20 sabores', g: 3, c: 16, p: 0.4, b: 160, ort: 'halle', farbe: '#e0628f', ware: ['🍦', '🍨', '🍧'] },
  schoko:     { art: 'laden', sym: '🍫', name: 'Chocolatería', txt: 'Bombones para regalar', g: 4, c: 22, p: 0.3, b: 170, ort: 'halle', farbe: '#5a3418', ware: ['🍫', '🍬', '🎁'] },
  dutyfree:   { art: 'laden', sym: '🛍️', name: 'Duty-free', txt: 'Perfumes y dulces – sin impuestos', g: 6, c: 30, p: 0.3, b: 220, ort: 'halle', farbe: '#8e5cc9', ware: ['🧴', '💄', '🍫'] },
  souvenir:   { art: 'laden', sym: '🧸', name: 'Tienda de recuerdos', txt: 'Peluches, postales y bolas de nieve', g: 3.5, c: 18, p: 0.3, b: 170, ort: 'halle', farbe: '#2bb3a6', ware: ['🧸', '🖼️', '🔮'] },
  buch:       { art: 'laden', sym: '📚', name: 'Librería', txt: 'Libros emocionantes para el vuelo', g: 3, c: 16, p: 0.3, b: 170, ort: 'halle', farbe: '#3c6f3a', ware: ['📚', '📖', '🗺️'] },
  mode:       { art: 'laden', sym: '🕶️', name: 'Moda de verano', txt: 'Gafas de sol, sombreros, trajes de baño', g: 5, c: 24, p: 0.25, b: 180, ort: 'halle', farbe: '#e8a33a', ware: ['🕶️', '👒', '👙'] },
  technik:    { art: 'laden', sym: '🎧', name: 'Electrónica', txt: 'Auriculares y cargadores', g: 6, c: 28, p: 0.25, b: 180, ort: 'halle', farbe: '#34495e', ware: ['🎧', '🔌', '📱'] },
  apotheke:   { art: 'laden', sym: '💊', name: 'Farmacia', txt: 'Apósitos y chicles para los oídos tapados', g: 3, c: 18, p: 0.2, b: 150, ort: 'halle', farbe: '#2fa36b', ware: ['💊', '🩹', '🧴'] },
  bar:        { art: 'laden', sym: '🍹', name: 'Coctelería', txt: 'Un cóctel con vista a la pista', g: 5, c: 26, p: 0.25, b: 180, ort: 'halle', farbe: '#e86d9c', ware: ['🍹', '🍸', '🥤'] },
  restaurant: { art: 'laden', sym: '🍽️', name: 'Restaurante', txt: 'Schnitzel, asado y strudel de manzana', g: 6, c: 32, p: 0.25, b: 210, ort: 'halle', farbe: '#6b4325', ware: ['🍽️', '🥩', '🥧'] },
  fisch:      { art: 'laden', sym: '🐟', name: 'Sándwich de pescado', txt: 'Fresco de la costa', g: 3, c: 16, p: 0.35, b: 160, ort: 'halle', farbe: '#2a6fb5', ware: ['🐟', '🥪', '🦐'] },
  massage:    { art: 'laden', sym: '💆', name: 'Sillones de masaje', txt: 'Relájate antes de las vacaciones', g: 5, c: 28, p: 0.15, b: 160, ort: 'halle', farbe: '#8e5cc9', ware: ['💆', '🌿', '✨'] },
  lounge:     { art: 'laden', sym: '🛋️', name: 'VIP-Lounge', txt: 'Sillones cómodos para viajeros frecuentes – caros pero finos', g: 14, c: 60, p: 0.12, b: 220, ort: 'halle', farbe: '#b8860b', ware: ['🛋️', '🥂', '🍾'] },
  spielplatz: { art: 'laden', sym: '🛝', name: 'Zona infantil', txt: 'Los niños juegan, los padres compran helado', g: 3, c: 20, p: 0.3, b: 200, ort: 'halle', farbe: '#ff8a1a', ware: ['🛝', '🧸', '🍭'] },
  wechsel:    { art: 'extra', sym: '💱', name: 'Casa de cambio', txt: 'Cambio de divisas – gana dinero por pasajero', g: 1.5, c: 40, b: 130, ort: 'halle', bonus: {} },
  toiletten:  { art: 'extra', sym: '🚻', name: 'Baños', txt: 'Recién arreglados compran más: +15 % en todas las tiendas', g: 0.5, c: 30, b: 120, ort: 'halle', bonus: { laden: 0.15 } },
  parkhaus:   { art: 'extra', sym: '🅿️', name: 'Estacionamiento', txt: 'Muchos llegan en auto: +20 % pasajeros', g: 1, c: 40, b: 240, ort: 'links', bonus: { ankunft: 0.2 } },
  bahn:       { art: 'extra', sym: '🚆', name: 'S-Bahnhof', txt: 'En tren hasta el avión: +25 % pasajeros', g: 1, c: 50, b: 260, ort: 'links', bonus: { ankunft: 0.25 } },
  hotel:      { art: 'extra', sym: '🏨', name: 'Hotel del aeropuerto', txt: 'Dormir antes del vuelo: +10 % pasajeros', g: 2, c: 60, b: 220, ort: 'links', bonus: { ankunft: 0.1 } },
  gepaeck:    { art: 'extra', sym: '🛄', name: 'Sala de equipaje', txt: 'Las maletas llegan antes al avión: +15 % salidas', g: 1, c: 40, b: 0, ort: 'keller', bonus: { abflug: 0.15 } },
  tower:      { art: 'extra', sym: '🗼', name: 'Torre de control', txt: 'Los controladores agilizan despegues: +25 % salidas', g: 1, c: 60, b: 0, ort: 'vorfeld', bonus: { abflug: 0.25 } },
  tank:       { art: 'extra', sym: '⛽', name: 'Camión cisterna', txt: 'Combustible más rápido: +15 % salidas', g: 1, c: 50, b: 0, ort: 'vorfeld', bonus: { abflug: 0.15 } },
  catering:   { art: 'extra', sym: '🥪', name: 'Cocina de a bordo', txt: 'Comida a bordo: los vuelos dan un 20 % más', g: 1.5, c: 50, b: 0, ort: 'vorfeld', bonus: { ticket: 0.2 } },
  terrasse:   { art: 'extra', sym: '🔭', name: 'Mirador', txt: 'Los visitantes del mirador pagan entrada', g: 1.5, c: 45, b: 0, ort: 'dach', bonus: {} },
  feuerwehr:  { art: 'extra', sym: '🚒', name: 'Bomberos del aeropuerto', txt: 'La seguridad es lo primero: todo da un 10 % más', g: 0.5, c: 60, b: 0, ort: 'vorfeld', bonus: { alles: 0.1 } },
  enteisung:  { art: 'extra', sym: '❄️', name: 'Deshielo', txt: 'Puntual aunque nieve: +20 % salidas', g: 1, c: 55, b: 0, ort: 'vorfeld', bonus: { abflug: 0.2 } }
};
var FLUSS = ['ankunft', 'checkin', 'sicherheit', 'gate', 'abflug'];

/* ================= Die Flughäfen ================= */
var FH = [
  { name: 'Aeródromo Prado Chico', kurz: 'Prado Chico', sym: '🌼', flieger: 'propeller', sitze: 12, welt: 'wiese',
    ziele: ['Sylt', 'Heligoland', 'Rügen', 'Borkum', 'Föhr'],
    st: ['ankunft', 'checkin', 'abflug', 'kiosk', 'sicherheit', 'cafe', 'gate', 'toiletten', 'parkhaus'] },
  { name: 'Aeropuerto Regional Valle Alto', kurz: 'Valle Alto', sym: '🏔️', flieger: 'regional', sitze: 50, welt: 'berge',
    ziele: ['Mallorca', 'Viena', 'Zúrich', 'Roma', 'Barcelona'],
    st: ['ankunft', 'checkin', 'abflug', 'sicherheit', 'gate', 'baecker', 'gepaeck', 'curry', 'toiletten', 'souvenir', 'parkhaus', 'terrasse'] },
  { name: 'Aeropuerto Puerto Bahía', kurz: 'Puerto Bahía', sym: '⚓', flieger: 'mittel', sitze: 150, welt: 'hafen',
    ziele: ['Londres', 'París', 'Lisboa', 'Estambul', 'Atenas'],
    st: ['ankunft', 'checkin', 'abflug', 'sicherheit', 'gate', 'cafe', 'fisch', 'gepaeck', 'buch', 'toiletten', 'dutyfree', 'burger', 'bahn', 'tower', 'catering'] },
  { name: 'Aeropuerto de la Capital', kurz: 'La Capital', sym: '🏛️', flieger: 'gross', sitze: 300, welt: 'stadt',
    ziele: ['Nueva York', 'Dubái', 'El Cairo', 'Toronto', 'Río de Janeiro'],
    st: ['ankunft', 'checkin', 'abflug', 'sicherheit', 'gate', 'baecker', 'pizza', 'gepaeck', 'toiletten', 'dutyfree', 'schoko', 'technik', 'bahn', 'lounge', 'tower', 'tank', 'hotel', 'feuerwehr'] },
  { name: 'Aeropuerto Isla Palmeras', kurz: 'Isla Palmeras', sym: '🌴', flieger: 'gross', sitze: 300, welt: 'palmen',
    ziele: ['Maldivas', 'Caribe', 'Bali', 'Hawái', 'Mauricio'],
    st: ['ankunft', 'checkin', 'abflug', 'sicherheit', 'gate', 'eis', 'bar', 'gepaeck', 'mode', 'toiletten', 'souvenir', 'massage', 'spielplatz', 'parkhaus', 'tower', 'catering', 'terrasse', 'hotel'] },
  { name: 'Aeropuerto Aurora Boreal', kurz: 'Aurora Boreal', sym: '❄️', flieger: 'gross', sitze: 300, welt: 'schnee',
    ziele: ['Islandia', 'Laponia', 'Groenlandia', 'Oslo', 'Svalbard'],
    st: ['ankunft', 'checkin', 'abflug', 'sicherheit', 'gate', 'cafe', 'fisch', 'gepaeck', 'enteisung', 'toiletten', 'souvenir', 'apotheke', 'restaurant', 'bahn', 'lounge', 'tower', 'tank', 'feuerwehr'] },
  { name: 'Aeropuerto Piedra del Sol', kurz: 'Piedra del Sol', sym: '🏜️', flieger: 'riese', sitze: 500, welt: 'wueste',
    ziele: ['Marrakech', 'Ciudad del Cabo', 'Singapur', 'Sídney', 'Tokio'],
    st: ['ankunft', 'checkin', 'abflug', 'sicherheit', 'gate', 'dutyfree', 'sushi', 'gepaeck', 'toiletten', 'technik', 'mode', 'bar', 'wechsel', 'lounge', 'hotel', 'tower', 'tank', 'catering', 'feuerwehr', 'terrasse'] },
  { name: 'Aeropuerto Puerto Estrella', kurz: 'Puerto Estrella', sym: '🌟', flieger: 'riese', sitze: 500, welt: 'zukunft',
    ziele: ['Tokio', 'Sídney', 'Los Ángeles', 'Hong Kong', 'Buenos Aires'],
    st: ['ankunft', 'checkin', 'abflug', 'sicherheit', 'gate', 'cafe', 'restaurant', 'gepaeck', 'toiletten', 'dutyfree', 'sushi', 'schoko', 'spielplatz', 'lounge', 'bahn', 'hotel', 'tower', 'tank', 'catering', 'feuerwehr'] }
];
var ROEM = ['', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X'];
function flughafen(n) {
  var B = FH[n % FH.length], r = Math.floor(n / FH.length);
  if (!r) return B;
  var Z = Object.assign({}, B); Z.name = B.name + (ROEM[r] || ' ' + (r + 1)); Z.kurz = B.kurz + (ROEM[r] || ' ' + (r + 1));
  return Z;
}

/* ================= Zahlen fürs Spiel ================= */
var MEILEN = [10, 25, 50, 75, 100], MAXSTUFE = 100;
function meileArt(m) { return (m === 25 || m === 100) ? 'tempo' : 'geld'; }
function meilen(l) { var g = 1, t = 1; for (var i = 0; i < MEILEN.length; i++) if (l >= MEILEN[i]) { if (meileArt(MEILEN[i]) === 'tempo') t *= 2; else g *= 2; } return { g: g, t: t }; }
function naechsteMeile(l) { for (var i = 0; i < MEILEN.length; i++) if (l < MEILEN[i]) return MEILEN[i]; return 0; }
function vorigeMeile(l) { var v = 0; for (var i = 0; i < MEILEN.length; i++) if (l >= MEILEN[i]) v = MEILEN[i]; return v; }
var BAL = { KFB: 10, VFB: 6, TFB: 1.6, WACHS: 2.35, WACHS_A: 0, BAU0: 40, KOST_W: 1.13, AUSB_A: 0, WA: [2.35, 2.6, 3.93, 3.2, 3.47, 3.61, 3.22, 3.3] };   /* Stellschrauben (Abstimmung per _kern.sim) */
function KF(a) { return Math.pow(BAL.KFB, a); }     /* Kosten je Flughafen */
function VF(a) { return Math.pow(BAL.VFB, a); }      /* Geld je Fluggast */
function TF(a) { return Math.pow(BAL.TFB, a); }    /* Fluggäste je Sekunde */
function kostW(a) { return BAL.KOST_W + BAL.AUSB_A * Math.min(a, 6); }
var SITZ_TAKT = 24;                             /* Sekunden je Flieger-Umlauf (Stufe 1) */
var LADEN = [
  { id: 'preis', sym: '💶', name: 'Precios de lujo', max: 30, je: 'Todo da un 15 % más de dinero', wert: function (l) { return 'Ahora: +' + (15 * l) + ' %'; } },
  { id: 'tempo', sym: '🏃', name: 'Personal veloz', max: 20, je: 'Todos los puestos trabajan un 10 % más rápido', wert: function (l) { return 'Ahora: +' + (10 * l) + ' % de velocidad'; } },
  { id: 'gaeste', sym: '👨‍👩‍👧', name: 'Ganas de viajar', max: 20, je: '10 % más pasajeros', wert: function (l) { return 'Ahora: +' + (10 * l) + ' % pasajeros'; } },
  { id: 'nacht', sym: '🌙', name: 'Vuelos nocturnos', max: 10, je: 'Tu aeropuerto sigue 1 hora más con el juego cerrado', wert: function (l) { return 'Ahora: ' + (2 + l) + ' horas'; } },
  { id: 'turbo', sym: '🚀', name: 'Turbo más largo', max: 6, je: 'Cada turbo dura 1 minuto más', wert: function (l) { return 'Ahora: ' + (4 + l) + ' minutos'; } },
  { id: 'start', sym: '💰', name: 'Dinero inicial', max: 8, je: 'Cada aeropuerto nuevo empieza con dinero en caja', wert: function (l, S) { return l ? 'Ahora: ' + fmtGeld(startgeld(S.fh + 1, l)) + ' en el próximo aeropuerto' : 'Nada aún'; } }
];
function ladenKosten(l) { return 2 + 2 * l; }
function startgeld(n, l) { return l ? KF(n) * 60 * Math.pow(3, l - 1) : 0; }
function turboDauer(S) { return (4 + S.laden.turbo) * 60000; }
function offlineMax(S) { return (2 + S.laden.nacht) * 3600; }

function fh(S) { return flughafen(S.fh); }
function lv(S, id) { return S.st[id] || 0; }
function extraBonus(S, was) { var s = 0, F = fh(S); for (var i = 0; i < F.st.length; i++) { var D = ST[F.st[i]]; if (D.art === 'extra' && lv(S, F.st[i]) && D.bonus[was]) s += D.bonus[was]; } return s; }
function tempoBonus(S) { return 1 + 0.1 * S.laden.tempo; }
function preisBonus(S) { return (1 + 0.15 * S.laden.preis) * (1 + extraBonus(S, 'alles')); }
function kap(S, id) {
  var l = lv(S, id); if (!l) return Infinity;
  var c, m = (1 + 0.5 * (l - 1)) * meilen(l).t * tempoBonus(S);
  if (id === 'abflug') c = fh(S).sitze / SITZ_TAKT * m * (1 + extraBonus(S, 'abflug'));
  else c = ST[id].k * TF(S.fh) * m;
  if (id === 'ankunft') c *= (1 + 0.1 * S.laden.gaeste) * (1 + extraBonus(S, 'ankunft'));
  return c;
}
function durchsatz(S) { var t = Infinity; for (var i = 0; i < FLUSS.length; i++) if (lv(S, FLUSS[i])) t = Math.min(t, kap(S, FLUSS[i])); return t === Infinity ? 0 : t; }
function engpass(S) { var t = Infinity, w = ''; for (var i = 0; i < FLUSS.length; i++) if (lv(S, FLUSS[i])) { var c = kap(S, FLUSS[i]); if (c < t - 1e-9) { t = c; w = FLUSS[i]; } } return w; }
function wertJe(S, id) {
  var l = lv(S, id); if (!l) return 0;
  return ST[id].g * l * meilen(l).g * VF(S.fh) * preisBonus(S) * (id === 'abflug' ? 1 + extraBonus(S, 'ticket') : 1);
}
function ladenKap(S, id) { var l = lv(S, id); return 0.2 * TF(S.fh) * (1 + 0.5 * (l - 1)) * meilen(l).t * tempoBonus(S); }
function ladenGaeste(S, id) { return Math.min(durchsatz(S) * ST[id].p * (1 + extraBonus(S, 'laden')), ladenKap(S, id)); }
function teilRate(S, id) {
  if (!lv(S, id)) return 0;
  if (ST[id].art === 'laden') return ladenGaeste(S, id) * wertJe(S, id);
  return durchsatz(S) * wertJe(S, id);
}
function rate(S) { var F = fh(S), r = 0; for (var i = 0; i < F.st.length; i++) r += teilRate(S, F.st[i]); return r; }
function ausbauKosten(S, id, l) { return ST[id].c * Math.pow(kostW(S.fh), l - 1) * KF(S.fh); }
function ausbauSumme(S, id, n) { var l = lv(S, id), a = ausbauKosten(S, id, l), q = kostW(S.fh); return a * (Math.pow(q, n) - 1) / (q - 1); }
function ausbauMax(S, id, geld) { var l = lv(S, id), a = ausbauKosten(S, id, l), q = kostW(S.fh); var n = Math.floor(Math.log(1 + geld * (q - 1) / a) / Math.log(q)); return Math.max(0, Math.min(n, MAXSTUFE - l)); }
function bauIndex(S) { var F = fh(S); for (var i = 0; i < F.st.length; i++) if (!lv(S, F.st[i])) return i; return -1; }
function wachs(a) { return BAL.WA ? BAL.WA[Math.min(a, BAL.WA.length - 1)] : BAL.WACHS + BAL.WACHS_A * Math.min(a, 6); }
function bauKosten(S, i) { return i < 3 ? 0 : BAL.BAU0 * Math.pow(wachs(S.fh), i - 3) * KF(S.fh); }
function anzahlGebaut(S) { var F = fh(S), n = 0; for (var i = 0; i < F.st.length; i++) if (lv(S, F.st[i])) n++; return n; }
function komplett(S) { return bauIndex(S) < 0; }
function zielZahl(S) { var l = lv(S, 'abflug'), n = 1; for (var i = 0; i < 4; i++) if (l >= [10, 25, 50, 100][i]) n++; return n; }

/* ---- Aufgaben (bringen ⭐ Sterne) ---- */
function aufgaben(S) {
  var F = fh(S), L = [], i;
  L.push({ art: 'stufe', id: 'checkin', n: 10, st: 1 });
  L.push({ art: 'flieger', n: 5, st: 1 });
  for (i = 3; i < F.st.length; i++) {
    L.push({ art: 'bau', id: F.st[i], st: i < 6 ? 1 : 2 });
    if (i === 3) L.push({ art: 'stufe', id: 'abflug', n: 10, st: 1 });
    if (i === 4) L.push({ art: 'promi', n: 1, st: 1 });
    if (i === 5) L.push({ art: 'stufe', id: 'ankunft', n: 25, st: 2 });
    if (i === 6) L.push({ art: 'flieger', n: 40, st: 2 });
    if (i === 8) L.push({ art: 'stufe', id: F.st[3], n: 25, st: 2 });
    if (i === 10) L.push({ art: 'flieger', n: 120, st: 2 });
    if (i === 12) L.push({ art: 'stufe', id: 'checkin', n: 50, st: 3 });
    if (i === 15) L.push({ art: 'promi', n: 5, st: 2 });
  }
  L.push({ art: 'stufe', id: 'abflug', n: 50, st: 3 });
  return L;
}
function aufStand(S, q) {
  if (q.art === 'bau') return lv(S, q.id) ? 1 : 0;
  if (q.art === 'stufe') return Math.min(1, lv(S, q.id) / q.n);
  if (q.art === 'flieger') return Math.min(1, (S.fluegeHier || 0) / q.n);
  if (q.art === 'promi') return Math.min(1, (S.promiHier || 0) / q.n);
  return 0;
}
function aufText(S, q) {
  var D = ST[q.id] || {};
  if (q.art === 'bau') return 'Construye ' + D.sym + ' ' + D.name;
  if (q.art === 'stufe') return D.sym + ' ' + D.name + ' al nivel ' + q.n;
  if (q.art === 'flieger') return '✈️ ' + q.n + ' despegues (' + Math.min(q.n, S.fluegeHier || 0) + '/' + q.n + ')';
  if (q.art === 'promi') return '⭐ ' + (q.n === 1 ? 'Toca a un famoso' : q.n + ' famosos tocados') + ' (' + Math.min(q.n, S.promiHier || 0) + '/' + q.n + ')';
  return '';
}

/* ---- Spielstand ---- */
function neuerStand() {
  return { v: 1, fh: 0, st: { ankunft: 1, checkin: 1, abflug: 1 }, geld: 25, gesamt: 0, verdient: 0, topf: 0, sterne: 0, sterneGes: 0,
    laden: { preis: 0, tempo: 0, gaeste: 0, nacht: 0, turbo: 0, start: 0 }, auf: [], turbo: { akkus: 2, naechster: 0, bis: 0 },
    geschenk: { tag: '', serie: 0, jahr: 0, advent: {}, gezeigt: '' }, ton: true, vib: true, modus: 1, tab: 'b',
    fluege: 0, fluegeHier: 0, promi: 0, promiHier: 0, gaeste: 0, spielzeit: 0, t: 0, kurz: '',
    linie: { name: 'Vuelos del Sol', farbe: '#e0453a' }, cam: null, zoom: 1, gesehen: {}, hafen: {}, fhMax: 0, rekord: {}, musik: true };
}
/* Sterne je Flughafen: ★ alle Stationen gebaut, ★★ alle ab Stufe 25, ★★★ alle ab Stufe 50 */
function hafenSterne(st, F) {
  var mi = Infinity; for (var i = 0; i < F.st.length; i++) mi = Math.min(mi, (st && st[F.st[i]]) || 0);
  return mi >= 50 ? 3 : mi >= 25 ? 2 : mi >= 1 ? 1 : 0;
}
function ergaenzen(S) {
  var N = neuerStand();
  if (!S || typeof S !== 'object' || !S.st) return N;
  for (var k in N) if (S[k] === undefined) S[k] = N[k];
  for (var l in N.laden) if (S.laden[l] === undefined) S.laden[l] = 0;
  if (!S.turbo || typeof S.turbo !== 'object') S.turbo = N.turbo;
  if (!S.geschenk || typeof S.geschenk !== 'object') S.geschenk = N.geschenk;
  if (!S.geschenk.advent) S.geschenk.advent = {};
  if (!S.linie || !S.linie.farbe) S.linie = N.linie;
  if (!isFinite(S.geld)) S.geld = 0;
  if (!S.hafen || typeof S.hafen !== 'object') S.hafen = {};
  if (!S.rekord || typeof S.rekord !== 'object') S.rekord = {};
  if (!(S.fhMax >= S.fh)) S.fhMax = S.fh;
  return S;
}

/* ---- Zahlen schön schreiben ---- */
var EINH = [[1e33, 'mil quint.'], [1e30, 'quint.'], [1e27, 'mil cuatr.'], [1e24, 'cuatr.'], [1e21, 'mil trill.'], [1e18, 'trill.'], [1e15, 'mil bill.'], [1e12, 'bill.'], [1e9, 'mil M'], [1e6, 'M']];
function komma(x, nk) { return x.toFixed(nk).replace('.', ','); }
function tausender(n) { return String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function fmtZahl(x) {
  if (!isFinite(x)) return '∞';
  if (x < 0) return '−' + fmtZahl(-x);
  for (var i = 0; i < EINH.length; i++) if (x >= EINH[i][0]) { var v = x / EINH[i][0]; return komma(v, v < 10 ? 2 : v < 100 ? 1 : 0) + ' ' + EINH[i][1]; }
  if (x < 10 && x % 1) return komma(x, 1);
  return tausender(x);
}
function fmtGeld(x) { return fmtZahl(x) + ' €'; }
function fmtDauer(sek) {
  sek = Math.max(0, Math.round(sek));
  if (sek < 60) return sek + ' segundos';
  var m = Math.round(sek / 60); if (m < 60) return m + (m === 1 ? ' minuto' : ' minutos');
  var h = Math.floor(sek / 3600), mm = Math.round((sek - h * 3600) / 60);
  if (h < 24) return h + (h === 1 ? ' hora' : ' horas') + (mm ? ' ' + mm + ' min' : '');
  var d = Math.floor(h / 24); return d + (d === 1 ? ' día ' : ' días ') + (h - d * 24) + ' h';
}

/* ---- Rechen-Spieler zum Abstimmen: wie lange dauert jeder Flughafen? ---- */
function sim(fhMax, maxStunden, art, fhStart) {
  var S = neuerStand(); if (fhStart) { S.fh = fhStart; S.geld = KF(fhStart) * 25; }
  var t = 0, log = [], dt = 1, bis = maxStunden * 3600, start = 0, aktiv = art !== 'gemuetlich';
  var proFh = [];
  function bestesAusbauen() {
    var F = fh(S), best = null, bw = 0, r0 = rate(S);
    for (var i = 0; i < F.st.length; i++) {
      var id = F.st[i], l = lv(S, id); if (!l || l >= MAXSTUFE) continue;
      var k = ausbauKosten(S, id, l); if (k > S.geld) continue;
      S.st[id] = l + 1; var w = (rate(S) - r0) / k; S.st[id] = l;
      if (w > bw) { bw = w; best = id; }
    }
    if (best) { S.geld -= ausbauKosten(S, best, lv(S, best)); S.st[best]++; return true; }
    return false;
  }
  function kaufrunde() {
    for (var n = 0; n < 4000; n++) {
      var i = bauIndex(S);
      if (i >= 0) {
        var k = bauKosten(S, i);
        if (k <= S.geld) { S.geld -= k; S.st[fh(S).st[i]] = 1; log.push({ fh: S.fh, t: Math.round(t - start), id: fh(S).st[i] }); continue; }
        /* Für die nächste Station sparen, wenn sie bald drin ist */
        if (k - S.geld < rate(S) * 90) return;
      }
      if (!bestesAusbauen()) return;
    }
  }
  while (t < bis && S.fh < fhMax) {
    if (aktiv) { S.geld += rate(S) * dt; t += dt; kaufrunde(); }
    else { var pause = 4 * 3600; S.geld += rate(S) * Math.min(pause, offlineMax(S)) * 0.9; t += pause; for (var j = 0; j < 300; j++) { S.geld += rate(S); t += 1; kaufrunde(); } }
    if (komplett(S)) {
      proFh.push({ fh: S.fh, name: fh(S).kurz, dauer: fmtDauer(t - start), sek: Math.round(t - start), rate: fmtGeld(rate(S)) });
      start = t; S.fh++; S.st = { ankunft: 1, checkin: 1, abflug: 1 }; S.geld = KF(S.fh) * 25;
    }
  }
  return { flughaefen: proFh, log: log };
}

/* ================= Aussehen ================= */
var CSS = '' +
  '.fh [hidden]{display:none!important}' +
  '.fh{position:absolute;inset:0;display:flex;flex-direction:column;background:#e8f0fa;color:#1f2c4f;user-select:none;-webkit-user-select:none;overflow:hidden;font-size:17px;-webkit-touch-callout:none;font-family:' + SCHRIFT + '}' +
  '.fh :where(button){font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
  /* 12.12.: Spiel-Look wie bei echten Handyspielen – Geld/Sterne schweben dünn über dem Feld, Knöpfe rund am Rand */
  '.fh-k{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:46px;padding:0 14px;border-radius:15px;border:0;background:linear-gradient(#fff,#e4ecf8);font-weight:800;font-size:17px;box-shadow:0 3px 0 #9db0cf,0 5px 10px rgba(20,40,80,.14),inset 0 1px 0 #fff;white-space:nowrap}' +
  '.fh-k:active{transform:translateY(2px);box-shadow:0 1px 0 #9db0cf,inset 0 1px 0 #fff}' +
  '.fh-k.fh-punkt::after{content:"";position:absolute;top:0;right:0;width:13px;height:13px;border-radius:50%;background:#ff4d3d;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.3)}' +
  '.fh .fh-k.fh-gold{background:linear-gradient(#ffe27f,#f7a52a);box-shadow:0 3px 0 #b56c10,0 5px 10px rgba(150,80,0,.22),inset 0 1px 0 rgba(255,255,255,.7);color:#4a2a08}' +
  '.fh .fh-k.fh-gruen{background:linear-gradient(#8fe264,#3ea52b);box-shadow:0 3px 0 #2a7a1c,0 5px 10px rgba(30,100,20,.22),inset 0 1px 0 rgba(255,255,255,.55);color:#fff;text-shadow:0 1px 0 rgba(0,0,0,.3)}' +
  '.fh .fh-k.fh-weiter{animation:fhWink 1.1s ease-in-out infinite}' +
  '.fh-oben{position:absolute;left:0;right:0;top:0;z-index:3;display:flex;flex-direction:column;gap:5px;padding:6px 6px 10px;pointer-events:none;background:linear-gradient(rgba(12,24,50,.55),rgba(12,24,50,.22) 70%,rgba(12,24,50,0))}' +
  '.fh-oben > *{pointer-events:auto}' +
  '.fh-kopf{display:flex;align-items:center;gap:6px;pointer-events:none}' +
  '.fh-kopf > *{pointer-events:auto}' +
  '.fh .fh-kopf .fh-k{min-height:40px;padding:0 12px;font-size:15.5px;border-radius:20px;background:rgba(14,26,56,.8);color:#fff;border:1.5px solid rgba(255,255,255,.28);box-shadow:0 2px 8px rgba(0,0,0,.25)}' +
  '.fh .fh-kopf .fh-k.fh-gruen{background:linear-gradient(#8fe264,#3ea52b);border-color:rgba(255,255,255,.6)}' +
  '.fh-ort{flex:0 1 auto;min-width:0;max-width:34%;display:flex;flex-direction:column;line-height:1.15;gap:2px;color:#fff;background:rgba(14,26,56,.8);border:1.5px solid rgba(255,255,255,.28);border-radius:16px;padding:3px 11px 4px}' +
  '.fh-ort b{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.fh-ort small{display:flex;align-items:center;gap:6px;font-size:11px;font-weight:800;opacity:.9;white-space:nowrap}' +
  '.fh-ortbalken{flex:1;min-width:30px;max-width:80px;height:6px;border-radius:3px;background:rgba(255,255,255,.25);overflow:hidden}' +
  '.fh-ortbalken i{display:block;height:100%;background:linear-gradient(90deg,#7ee0ff,#4aa8ff);transition:width .4s}' +
  '.fh-geld{flex:0 1 auto;min-width:0;margin:0 auto;display:flex;flex-direction:column;align-items:center;line-height:1.05;color:#fff;background:rgba(14,26,56,.8);border:1.5px solid rgba(255,214,90,.7);border-radius:20px;padding:3px 16px 4px;box-shadow:0 2px 8px rgba(0,0,0,.25)}' +
  '.fh-gz{font-family:' + TITEL + ';font-weight:400;font-size:23px;letter-spacing:.3px;white-space:nowrap;color:#ffe27f;text-shadow:0 2px 0 rgba(0,0,0,.35);transition:transform .12s}' +
  '.fh-gz.fh-hops{transform:scale(1.08)}' +
  '.fh-rate{font-size:11px;font-weight:800;opacity:.85;white-space:nowrap}' +
  '.fh-rate.fh-turbo-an{color:#ffb38a;opacity:1}' +
  '.fh-sk b{font-family:' + TITEL + ';font-weight:400;font-size:19px;color:#ffe27f}' +
  '.fh-sk.fh-hops{animation:fhHops .5s}' +
  '@keyframes fhHops{40%{transform:scale(1.25)}}' +
  '.fh-haupt{flex:1 1 0;min-height:0;display:flex;flex-direction:column}' +
  '.fh-quer .fh-haupt{flex-direction:row}' +
  '.fh-feld{position:relative;flex:none;background:#a9d98b;overflow:hidden;touch-action:none}' +
  '.fh-quer .fh-feld{flex:1 1 0;min-width:0}' +
  '.fh-cv{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}' +
  '.fh-3d{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}' +
  '.fh-stk{position:absolute;left:8px;right:8px;bottom:36px;z-index:3;max-width:460px;margin:0 auto;box-sizing:border-box;background:linear-gradient(#ffffff,#edf3fc);border-radius:20px;box-shadow:0 6px 22px rgba(10,20,50,.38),0 0 0 2px rgba(255,255,255,.7);padding:9px 9px 10px;display:flex;flex-direction:column;gap:8px;animation:fhRein .3s cubic-bezier(.2,1.3,.4,1)}' +
  '.fh-quer .fh-stk{bottom:10px}' +
  '.fh-stk[hidden]{display:none}' +
  '.fh-stk-auf .fh-zoom,.fh-stk-auf .fh-turbo,.fh-stk-auf .fh-wisch{display:none}' +
  '.fh-stk-kopf{display:flex;align-items:center;gap:9px}' +
  '.fh-stk .fh-sym{width:48px;height:48px;font-size:28px;border-radius:14px}' +
  '.fh-stk .fh-info b{font-size:16.5px}' +
  '.fh-stk .fh-info small{font-size:12.5px}' +
  '.fh-stk .fh-mt{opacity:.7;font-weight:800}' +
  '.fh-stk .fh-mt:empty{display:none}' +
  '.fh .fh-stk-x{flex:none;align-self:flex-start;width:40px;height:40px;border-radius:50%;border:0;background:#e3eaf5;color:#1f2c4f;font-size:17px;font-weight:900;padding:0;line-height:1}' +
  '.fh-stk-reihe{display:flex;gap:8px;align-items:center}' +
  '.fh .fh-stk .fh-kauf{flex:1;width:auto;min-height:52px;border-radius:15px}' +
  '.fh-stk .fh-kauf span{font-size:13.5px}' +
  '.fh-stk .fh-kauf b{font-size:20px}' +
  '.fh-stk .fh-kauf.fh-tipp::after{bottom:-12px;right:8px}' +
  '.fh .fh-stk-hin{flex:1;min-height:50px;justify-content:center;background:linear-gradient(#ffe27f,#f7a52a);color:#4a2a08;box-shadow:0 3px 0 #b56c10}' +
  '.fh-stk.fh-best{box-shadow:0 0 0 3px #f2b627,0 6px 22px rgba(242,170,30,.45)}' +
  '.fh-stk.fh-best::before{content:"💡 Mejor compra";position:absolute;top:-10px;left:66px;font-size:11px;font-weight:900;line-height:1.55;background:linear-gradient(#ffe27f,#f7a52a);color:#4a2a08;border-radius:8px;padding:0 9px;box-shadow:0 1px 3px rgba(0,0,0,.2);white-space:nowrap;pointer-events:none}' +
  '.fh-stk.fh-best.fh-sparen::before{content:"💡 Mejor compra – vale la pena ahorrar"}' +
  '.fh-plan{display:flex;gap:2px;padding:3px;border-radius:14px;background:rgba(14,26,56,.5);border:1.5px solid rgba(255,255,255,.2)}' +
  '.fh .fh-pl{flex:1 1 0;min-width:0;height:27px;border-radius:10px;border:none;background:transparent;font-size:16px;line-height:1;padding:0;position:relative;font-family:' + EMO + '}' +
  '.fh .fh-pl.fh-sicht{background:rgba(255,255,255,.88);box-shadow:0 1px 3px rgba(0,0,0,.25)}' +
  '.fh .fh-pl.fh-bau{opacity:.45;filter:grayscale(.8)}' +
  '.fh .fh-pl.fh-stau::after{content:"";position:absolute;top:1px;right:1px;width:8px;height:8px;border-radius:50%;background:#ff4d3d;border:1.5px solid #fff}' +
  '.fh-zoom{position:absolute;right:8px;bottom:28px;display:flex;flex-direction:column;gap:8px;z-index:2}' +
  '.fh .fh-zk{width:42px;height:42px;border-radius:50%;border:0;background:rgba(255,255,255,.95);font-family:' + TITEL + ';font-size:30px;font-weight:400;line-height:1;color:#1f2c4f;box-shadow:0 2px 0 #9db0cf,0 4px 10px rgba(0,0,0,.22);padding:0;display:flex;align-items:center;justify-content:center}' +
  '.fh-zk:active{transform:translateY(2px);box-shadow:0 0 0 #9db0cf,0 2px 5px rgba(0,0,0,.2)}' +
  '.fh .fh-turbo{position:absolute;left:8px;bottom:28px;z-index:2;width:62px;height:62px;border-radius:50%;border:0;background:radial-gradient(circle at 50% 32%,#ffe98f,#f6a623 72%);box-shadow:0 3px 0 #b56c10,0 6px 14px rgba(0,0,0,.28),inset 0 2px 0 rgba(255,255,255,.65);display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:25px;line-height:1;color:#4a2a08;padding:0 0 2px}' +
  '.fh-turbo small{font-size:10.5px;font-weight:900;margin-top:2px;white-space:nowrap;font-family:' + SCHRIFT + '}' +
  '.fh-turbo i{position:absolute;top:-4px;right:-4px;min-width:22px;height:22px;border-radius:11px;background:#ff4d3d;color:#fff;font-style:normal;font-size:12px;font-weight:900;display:flex;align-items:center;justify-content:center;border:2px solid #fff;padding:0 4px;box-sizing:border-box;font-family:' + SCHRIFT + '}' +
  '.fh .fh-turbo.fh-an{background:radial-gradient(circle at 50% 32%,#ffb59a,#e0452c 72%);box-shadow:0 3px 0 #8f2414,0 0 16px rgba(255,120,60,.85),inset 0 2px 0 rgba(255,255,255,.45);color:#fff;animation:fhGlut 1s ease-in-out infinite alternate}' +
  '@keyframes fhGlut{to{box-shadow:0 3px 0 #8f2414,0 0 4px rgba(255,120,60,.3),inset 0 2px 0 rgba(255,255,255,.45)}}' +
  '.fh-turbo.fh-leer{filter:grayscale(.85);opacity:.7}' +
  '.fh-turbo:active{transform:translateY(2px)}' +
  '.fh-wisch{position:absolute;left:50%;bottom:34px;transform:translateX(-50%);background:rgba(14,26,56,.86);color:#fff;font-weight:800;font-size:14px;padding:7px 13px;border-radius:18px;pointer-events:none;z-index:2;white-space:nowrap;animation:fhWisch 2.2s ease-in-out infinite}' +
  '@keyframes fhWisch{0%,100%{transform:translateX(-56%)}50%{transform:translateX(-44%)}}' +
  '.fh-seite{flex:1 1 0;min-height:0;display:flex;flex-direction:column;background:#eef3fa;position:relative;z-index:4;margin-top:-18px;border-radius:22px 22px 0 0;box-shadow:0 -6px 18px rgba(20,40,80,.2)}' +
  '.fh-quer .fh-seite{flex:none;width:clamp(300px,38%,450px);margin-top:0;border-radius:0;box-shadow:-6px 0 18px rgba(20,40,80,.2)}' +
  '.fh-quer .fh-zoom,.fh-quer .fh-turbo{bottom:10px}' +
  '.fh-quer .fh-wisch{bottom:16px}' +
  '.fh .fh-griff{position:absolute;left:50%;top:-14px;transform:translateX(-50%);z-index:6;height:28px;padding:0 14px;border-radius:14px;border:0;background:#fff;color:#1f2c4f;font-size:12.5px;font-weight:900;white-space:nowrap;box-shadow:0 2px 8px rgba(20,40,80,.28)}' +
  '.fh-griff:active{transform:translateX(-50%) translateY(1px)}' +
  '.fh-griff .fh-g2{display:none}' +
  '.fh-klein .fh-griff .fh-g1{display:none}' +
  '.fh-klein .fh-griff .fh-g2{display:inline}' +
  '.fh-quer .fh-griff{display:none}' +
  '.fh-klein:not(.fh-quer) .fh-feld{flex:1 1 0;min-height:0}' +
  '.fh-klein:not(.fh-quer) .fh-seite{flex:none;padding:20px 0 calc(8px + env(safe-area-inset-bottom))}' +
  '.fh-klein:not(.fh-quer) .fh-auf,.fh-klein:not(.fh-quer) .fh-liste{display:none}' +
  '.fh-auf{flex:none;display:flex;gap:6px;padding:17px 8px 6px;align-items:stretch}' +
  '.fh-quer .fh-auf{padding-top:8px}' +
  '.fh-aufzeichen{flex:none;width:46px;border-radius:12px;background:#dbe5f3;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:17px;line-height:1;gap:2px}' +
  '.fh-aufzeichen small{font-size:9.5px;font-weight:900;opacity:.8}' +
  '.fh-aufs{flex:1;min-width:0;display:flex;flex-direction:column}' +
  '.fh-karten{display:flex;gap:7px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;padding:2px 2px 4px;margin:-2px -2px -4px}' +
  '.fh-karten::-webkit-scrollbar{display:none}' +
  '.fh-a1{flex:1 0 128px;max-width:180px;min-height:40px;border-radius:11px;border:0;background:#fff;padding:4px 7px 5px;display:flex;flex-direction:column;justify-content:space-between;gap:2px;text-align:left;font-size:12px;font-weight:800;line-height:1.2;box-shadow:0 1px 0 #cfdbec,0 2px 6px rgba(20,40,80,.07)}' +
  '.fh-a1 em{font-style:normal;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.fh-a1 small{display:flex;justify-content:space-between;font-size:10.5px;font-weight:900;opacity:.7}' +
  '.fh-a1.fh-ok{background:linear-gradient(#f0ffe6,#d5f5c2);box-shadow:0 2px 0 #3c7f26,0 0 0 2px #6cc24a inset;animation:fhWink 1.1s ease-in-out infinite}' +
  '.fh-a1.fh-ok small{opacity:1;color:#2d6a1b}' +
  '@keyframes fhWink{50%{transform:translateY(-3px)}}' +
  '.fh-mini{height:4px;border-radius:2px;background:#dbe5f3;overflow:hidden}' +
  '.fh-mini i{display:block;height:100%;width:0;background:linear-gradient(90deg,#8fe264,#3ea52b);border-radius:3px;transition:width .3s}' +
  '.fh-tabs{flex:none;display:flex;gap:2px;margin:0 8px;padding:2px;border-radius:12px;background:#d8e2f0}' +
  '.fh-tab{flex:1;min-width:0;min-height:32px;border-radius:10px;border:0;background:transparent;font-weight:800;font-size:13.5px;white-space:nowrap;padding:0 4px;position:relative;color:#50618a}' +
  '.fh-tab.fh-an{background:#fff;color:#1f2c4f;box-shadow:0 2px 6px rgba(20,40,80,.16)}' +
  '.fh-tab i{position:absolute;top:2px;right:4px;width:10px;height:10px;border-radius:50%;background:#ff4d3d;border:2px solid #fff;display:none}' +
  '.fh-tab.fh-punkt i{display:block}' +
  '.fh-liste{flex:1 1 0;min-height:0;overflow-y:auto;padding:2px 8px calc(12px + env(safe-area-inset-bottom));overscroll-behavior:contain}' +
  '.fh-modus{display:flex;gap:3px;align-items:center;font-size:11px;font-weight:800;text-transform:none;letter-spacing:0;white-space:nowrap}' +
  '.fh-modus button{min-height:26px;min-width:38px;border-radius:13px;border:0;background:#fff;color:#1f2c4f;font-weight:900;font-size:12px;box-shadow:0 1px 0 #c3d1e6;padding:0 6px}' +
  '.fh-modus button.fh-an{background:#1f2c4f;color:#fff}' +
  '.fh-hinweis{font-size:14px;line-height:1.4;padding:8px 4px 4px;opacity:.85}' +
  '.fh-zt{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11px;font-weight:900;letter-spacing:.04em;text-transform:uppercase;color:rgba(31,44,79,.55);padding:8px 3px 5px}' +
  '.fh-zeile{position:relative;display:flex;align-items:center;gap:8px;padding:5px 6px;margin:0 0 5px;background:#fff;border-radius:13px;box-shadow:0 1px 0 #d3deee;transition:background .3s}' +
  '.fh-zeile.fh-blitz{animation:fhBlitz 1.6s}' +
  '@keyframes fhBlitz{0%,40%{background:#ffe9a6}100%{background:#fff}}' +
  '.fh-zeile.fh-neu{background:#fff8e2;border:2px dashed #e8b23a;box-shadow:none;padding:3px 4px}' +
  '.fh-zeile.fh-zu{opacity:.55;background:#f7f9fc;box-shadow:none}' +
  '.fh-sym{flex:none;width:36px;height:36px;border-radius:10px;background:linear-gradient(#f3f7fd,#e2eaf6);display:flex;align-items:center;justify-content:center;font-size:21px;line-height:1;font-family:' + EMO + '}' +
  '.fh-zeile.fh-zu .fh-sym{filter:grayscale(1)}' +
  '.fh-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}' +
  '.fh-info b{font-size:14.5px;line-height:1.2;overflow-wrap:anywhere}' +
  '.fh-info b u{text-decoration:none;font-size:10.5px;font-weight:900;background:#1f2c4f;color:#fff;border-radius:7px;padding:0 6px;margin-left:5px;vertical-align:1px;white-space:nowrap;display:inline-block;line-height:1.45}' +
  '.fh-info small{font-size:11.5px;opacity:.85;line-height:1.25}' +
  '.fh-info .fh-stau{color:#d23a2a;font-weight:900;opacity:1}' +
  '.fh-gw{color:#1f8a2e;font-weight:900;white-space:nowrap;margin-left:6px}' +
  '.fh-gw:empty{display:none}' +
  '.fh-zeile.fh-best{margin-top:10px;background:#fffdf2;box-shadow:0 0 0 2px #f2b627,0 3px 10px rgba(242,170,30,.3)}' +
  '.fh-zeile.fh-best::before{content:"💡 Mejor compra";position:absolute;top:-9px;left:50px;font-size:10.5px;font-weight:900;line-height:1.5;background:linear-gradient(#ffe27f,#f7a52a);color:#4a2a08;border-radius:8px;padding:0 8px;box-shadow:0 1px 3px rgba(0,0,0,.2);white-space:nowrap;pointer-events:none}' +
  '.fh-zeile.fh-best.fh-sparen::before{content:"💡 Mejor compra – vale la pena ahorrar"}' +
  '.fh-info .fh-mini{margin-top:2px;height:3px}' +
  '.fh .fh-kauf{flex:none;width:90px;min-height:40px;border-radius:12px;border:0;background:linear-gradient(#8fe264,#3ea52b);color:#fff;box-shadow:0 2px 0 #2a7a1c,inset 0 1px 0 rgba(255,255,255,.5);display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.08;text-shadow:0 1px 0 rgba(0,0,0,.3);padding:2px 4px;position:relative}' +
  '.fh-kauf span{font-size:10.5px;font-weight:900;white-space:nowrap}' +
  '.fh-kauf b{font-family:' + TITEL + ';font-weight:400;font-size:15px;letter-spacing:.2px;white-space:nowrap}' +
  '.fh .fh-kauf.fh-bauen{background:linear-gradient(#ffe27f,#f7a52a);box-shadow:0 3px 0 #b56c10,inset 0 1px 0 rgba(255,255,255,.7);color:#4a2a08;text-shadow:none}' +
  '.fh .fh-kauf.fh-nein{background:#e9eef5;box-shadow:0 3px 0 #cdd6e3;color:#7d8aa0;text-shadow:none}' +
  '.fh .fh-kauf.fh-fertig{background:#effbe8;box-shadow:none;color:#2d6a1b;text-shadow:none}' +
  '.fh .fh-kauf.fh-stern{background:linear-gradient(#ffe27f,#f7a52a);box-shadow:0 3px 0 #b56c10,inset 0 1px 0 rgba(255,255,255,.7);color:#4a2a08;text-shadow:none}' +
  '.fh .fh-kauf.fh-stern.fh-nein{background:#e9eef5;box-shadow:0 3px 0 #cdd6e3;color:#7d8aa0}' +
  '.fh-kauf:active{transform:translateY(2px);box-shadow:0 1px 0 #2a7a1c}' +
  '.fh-kauf.fh-pop{animation:fhPop .25s}' +
  '@keyframes fhPop{50%{transform:scale(1.1)}}' +
  '.fh-kauf.fh-tipp::after{content:"👆";position:absolute;bottom:-20px;right:6px;font-size:24px;animation:fhTipp .9s ease-in-out infinite;text-shadow:none;pointer-events:none}' +
  '.fh-kauf.fh-tipp{box-shadow:0 2px 0 #2a7a1c,0 0 0 3px #ffd56b}' +
  '@keyframes fhTipp{50%{transform:translateY(-8px)}}' +
  '.fh-feld .fh-toast{position:absolute;left:50%;top:calc(var(--fh-oben, 90px) + 4px);transform:translate(-50%,-30px);opacity:0;max-width:92%;background:rgba(31,44,79,.94);color:#fff;font-weight:800;font-size:15px;line-height:1.3;padding:8px 16px;border-radius:18px;text-align:center;transition:transform .25s,opacity .25s;pointer-events:none;z-index:3;box-shadow:0 4px 14px rgba(0,0,0,.25)}' +
  '.fh-feld .fh-toast.fh-an{transform:translate(-50%,0);opacity:1}' +
  '.fh-ov{position:absolute;inset:0;z-index:20;background:rgba(10,20,44,.62);overflow-y:auto;padding:52px 12px 30px;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column}' +
  '.fh-karte{box-sizing:border-box;width:100%;max-width:480px;margin:auto;background:linear-gradient(#ffffff,#f1f6fd);border-radius:26px;box-shadow:0 0 0 4px rgba(255,255,255,.3),0 18px 40px rgba(0,0,0,.4);padding:18px 16px 18px;animation:fhRein .35s cubic-bezier(.2,1.3,.4,1);position:relative}' +
  '@keyframes fhRein{from{transform:translateY(24px) scale(.94);opacity:0}}' +
  '.fh-karte h2{margin:2px 0 10px;font-family:' + TITEL + ';font-weight:400;font-size:29px;letter-spacing:.3px;text-align:center;line-height:1.15;color:#1d3f8f;text-shadow:0 2px 0 #d6e3f8}' +
  '.fh-gross-sym{width:96px;height:96px;margin:-62px auto 8px;border-radius:50%;background:radial-gradient(circle at 50% 35%,#ffffff,#d6e5fb);box-shadow:0 0 0 5px #fff,0 8px 20px rgba(0,0,0,.28);display:flex;align-items:center;justify-content:center;font-size:54px;line-height:1;font-family:' + EMO + '}' +
  '.fh-leg{font-size:16.5px;line-height:1.45;margin:8px 2px}' +
  '.fh-leg b{font-weight:900}' +
  '.fh-reihe{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:16px 0 0}' +
  '.fh-k.fh-zwei{flex-direction:column;gap:1px}' +
  '.fh-k.fh-zwei small{font-family:' + SCHRIFT + ';font-size:12.5px;font-weight:800;opacity:.85;letter-spacing:0}' +
  '.fh-reihe .fh-k{flex:1 1 200px;min-height:56px;font-family:' + TITEL + ';font-weight:400;font-size:20px;letter-spacing:.3px;white-space:normal;text-align:center;line-height:1.15;padding:6px 14px;border-radius:18px}' +
  '.fh-menue{display:flex;flex-direction:column;gap:8px}' +
  '.fh-menue .fh-k{justify-content:flex-start;min-height:52px;font-size:17px;white-space:normal;text-align:left;line-height:1.2;border-radius:16px;background:#fff;box-shadow:0 2px 0 #d3deee;padding:0 14px}' +
  '.fh-menue .fh-k::after{content:"›";margin-left:auto;padding-left:10px;font-size:26px;line-height:1;opacity:.35}' +
  '.fh .fh-menue .fh-k.fh-gruen{justify-content:center;margin-top:4px;font-family:' + TITEL + ';font-weight:400;font-size:20px;letter-spacing:.3px;background:linear-gradient(#8fe264,#3ea52b);box-shadow:0 3px 0 #2a7a1c,inset 0 1px 0 rgba(255,255,255,.55)}' +
  '.fh-menue .fh-k.fh-gruen::after{content:none}' +
  '.fh-hilfe p{font-size:16.5px;line-height:1.45;margin:9px 2px}' +
  '.fh-zahlen{display:grid;grid-template-columns:1fr auto;gap:8px 14px;font-size:17px;margin:6px 4px}' +
  '.fh-zahlen b{text-align:right}' +
  '.fh-advent{display:grid;grid-template-columns:repeat(6,1fr);gap:7px;margin:10px 0 4px}' +
  '.fh .fh-tuer{height:54px;min-width:0;border-radius:12px;border:2px solid #8f2414;background:linear-gradient(135deg,#d9372b,#a8261a);color:#fff;font-weight:900;font-size:20px;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 0 #6e1a10;padding:0;line-height:1}' +
  '.fh-tuer:nth-child(3n+2){background:linear-gradient(135deg,#2f8f46,#1f6a31);border-color:#164f24;box-shadow:0 3px 0 #164f24}' +
  '.fh-tuer:nth-child(4n+3){background:linear-gradient(135deg,#e0a526,#b67d10);border-color:#8a5d08;box-shadow:0 3px 0 #8a5d08}' +
  '.fh-tuer.fh-heute{animation:fhWink 1s ease-in-out infinite;outline:3px solid #ffd56b;outline-offset:2px}' +
  '.fh .fh-tuer.fh-auf{background:#f3f7fc;color:#1f2c4f;border-color:#c9d6ea;box-shadow:none;font-size:13px;flex-direction:column}' +
  '.fh-tuer.fh-spaeter{opacity:.45;filter:saturate(.6)}' +
  '.fh-geschenk-gross{width:104px;height:104px;margin:-66px auto 8px;border-radius:50%;background:radial-gradient(circle at 50% 35%,#fff5d6,#ffd26b);box-shadow:0 0 0 5px #fff,0 8px 20px rgba(0,0,0,.28);display:flex;align-items:center;justify-content:center;font-size:62px;line-height:1;animation:fhWink 1.2s ease-in-out 4;font-family:' + EMO + '}' +
  '.fh-farben{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:10px 0}' +
  '.fh .fh-farbe{width:52px;height:52px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 2px #7f97bd;padding:0}' +
  '.fh .fh-farbe.fh-an{box-shadow:0 0 0 4px #1f2c4f}' +
  '.fh-eingabe{display:block;width:100%;box-sizing:border-box;font:inherit;font-size:20px;font-weight:800;padding:11px 14px;border-radius:16px;border:2px solid #b9c9e2;background:#fff;margin:6px 0;outline:none}' +
  '.fh-eingabe:focus{border-color:#2a63d6;box-shadow:0 0 0 3px rgba(42,99,214,.18)}' +
  '.fh-reise{display:flex;align-items:center;gap:9px;padding:7px 6px;margin:0 0 5px;background:#fff;border-radius:13px;box-shadow:0 1px 0 #d3deee;font-size:13.5px}' +
  '.fh-reise b{font-size:14.5px}' +
  '.fh-reise .fh-sym{width:38px;height:38px;font-size:22px}' +
  '.fh-reise.fh-hier{background:#eef6ff;border-radius:12px}' +
  '.fh-reise.fh-zu{opacity:.5}' +
  '.fh-reise .fh-info{flex:1;min-width:0}' +
  '.fh .fh-hin{flex:none;min-height:44px;padding:0 12px;font-size:15px}' +
  '.fh-hierschild{flex:none;font-size:12.5px;font-weight:900;color:#1f4fa8;background:#dbe9ff;border-radius:10px;padding:5px 8px;white-space:nowrap}' +
  '.fh-rsterne{display:flex;align-items:center;gap:1px;margin:1px 0}' +
  '.fh-rsterne i,.fh-rlegende i{font-style:normal;color:#c8d2e2;font-size:16px;line-height:1}' +
  '.fh-rsterne i.fh-an,.fh-rlegende i.fh-an{color:#f2b31b;text-shadow:0 1px 0 #b07a0a}' +
  '.fh-rsterne small{margin-left:6px;font-weight:800;color:#6a5310}' +
  '.fh-rlegende{font-size:12px;color:#5b6a86;margin:0 2px 7px}' +
  '.fh-rlegende i{font-size:12px}' +
  '.fh-ziele{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 2px}' +
  '.fh-ziele span{font-size:13px;font-weight:800;border-radius:10px;padding:2px 8px;background:#e3ebf6}' +
  '.fh-ziele span.fh-offen{background:#2a63d6;color:#fff}' +
  '.fh-schmal .fh-ort{display:none}' +
  '.fh-schmal .fh-wisch{font-size:13px;padding:6px 11px;animation:none}' +
  '.fh-schmal .fh-gz{font-size:21px}' +
  '.fh-schmal .fh-kopf .fh-k{padding:0 10px;font-size:15px}' +
  '.fh-eng .fh-kopf{gap:4px}' +
  '.fh-eng .fh-kopf .fh-k{padding:0 8px;font-size:14px;gap:4px}' +
  '.fh-eng .fh-geld{padding:3px 10px 4px}' +
  '.fh-eng .fh-gz{font-size:19px}' +
  '.fh-eng .fh-rate{font-size:10px}' +
  '.fh-schmal .fh-tab{font-size:13px}' +
  '.fh-kurz .fh-a1{min-height:38px;padding:3px 7px 4px}' +
  '.fh-kurz .fh-auf{padding:16px 8px 5px}' +
  '.fh-quer.fh-kurz .fh-auf{padding-top:6px}' +
  '.fh-kurz .fh-tab{min-height:30px}' +
  '.fh-kurz .fh-kopf .fh-k{min-height:36px}' +
  '.fh-kurz .fh-turbo{width:54px;height:54px;font-size:21px}' +
  '.fh-kurz .fh-zk{width:38px;height:38px;font-size:22px}' +
  '.fh-imstart .fh-seite,.fh-imstart .fh-oben,.fh-imstart .fh-zoom,.fh-imstart .fh-turbo,.fh-imstart .fh-wisch,.fh-imstart .fh-toast{display:none!important}' +
  '.fh-imstart .fh-feld{flex:1 1 0;min-height:0}' +
  '.fh-winzig .fh-kauf{width:84px}' +
  '.fh-winzig .fh-sym{width:32px;height:32px;font-size:19px}' +
  '.fh-winzig .fh-info b{font-size:13.5px}' +
  '.fh-winzig .fh-tab{font-size:14px}';


/* ================= Das Spiel ================= */
function start(container, opts) {
  opts = opts || {};
  var KEY = opts.speicher || 'spiele-ecke-flughafen', dead = false;
  spielSchriftLaden();
  if (!document.getElementById('fh-stil')) { var st0 = document.createElement('style'); st0.id = 'fh-stil'; st0.textContent = CSS; document.head.appendChild(st0); }
  var root = document.createElement('div'); root.className = 'fh';
  root.innerHTML =
    '<div class="fh-haupt">' +
      '<div class="fh-feld"><canvas class="fh-cv"></canvas>' +
      '<div class="fh-oben"><div class="fh-kopf">' +
      '<button type="button" class="fh-k" data-a="mehr" title="Ayuda, aerolínea, sonido, calendario de Adviento y más">☰ Más</button>' +
      '<div class="fh-ort"><b class="fh-on"></b><small><span class="fh-os"></span><span class="fh-ortbalken"><i></i></span></small></div>' +
      '<div class="fh-geld"><b class="fh-gz">0 €</b><small class="fh-rate"></small></div>' +
      '<button type="button" class="fh-k fh-gruen fh-weiter" data-a="weiter" hidden title="Todos los puestos construidos – ¡al siguiente aeropuerto!">✈️ Seguir</button>' +
      '<button type="button" class="fh-k fh-sk" data-a="sterne" title="Tus estrellas: con ellas consigues mejoras permanentes">⭐ <b class="fh-sz">0</b></button>' +
      '</div><div class="fh-plan"></div></div>' +
        /* 12.12.: schlank – Zoom als kleine runde Knöpfe wie bei einer Landkarte, Ansturm als runder Knopf unten links auf dem Feld */
        '<div class="fh-zoom"><button type="button" class="fh-zk" data-a="naeher" title="Acercar" aria-label="Acercar">+</button><button type="button" class="fh-zk" data-a="weiterweg" title="Ver más del aeropuerto" aria-label="Alejar: ver más del aeropuerto">−</button></div>' +
        '<button type="button" class="fh-turbo" data-a="turbo" title="Turbo vacacional: todo va el doble de rápido unos minutos – gratis">🚀<small>Turbo</small><i class="fh-tz">2</i></button>' +
        '<div class="fh-toast"></div><div class="fh-wisch" hidden>👆 Desliza para mirar</div></div>' +
      '<div class="fh-seite">' +
        '<button type="button" class="fh-griff" data-a="klappen" title="Mostrar u ocultar la lista de obras"><span class="fh-g1">▼ Aeropuerto grande</span><span class="fh-g2">▲ Ver la lista</span></button>' +
        '<div class="fh-auf"><span class="fh-aufzeichen" title="Tareas – cada una te da estrellas ⭐">📋<small>Tareas</small></span>' +
          '<div class="fh-aufs"><div class="fh-karten"></div></div></div>' +
        '<div class="fh-tabs"><button type="button" class="fh-tab" data-tab="b">🏗️ Construir<i></i></button><button type="button" class="fh-tab" data-tab="r">🌍 Viajar<i></i></button><button type="button" class="fh-tab" data-tab="s">⭐ Estrellas<i></i></button></div>' +
        '<div class="fh-liste"></div>' +
      '</div>' +
    '</div>' +
    '<div class="fh-ov" hidden></div>';
  container.appendChild(root);
  var $ = function (s) { return root.querySelector(s); };
  var cv = $('.fh-cv'), ctx = cv.getContext('2d'), feld = $('.fh-feld'), liste = $('.fh-liste'), ovEl = $('.fh-ov'), toastEl = $('.fh-toast');
  var gzEl = $('.fh-gz'), rateEl = $('.fh-rate'), szEl = $('.fh-sz'), skEl = $('.fh-sk'), onEl = $('.fh-on'), osEl = $('.fh-os'), obEl = $('.fh-ortbalken i');
  var weiterEl = $('[data-a=weiter]'), turboEl = $('.fh-turbo'), tzEl = $('.fh-tz'), kartenEl = $('.fh-karten'), planEl = $('.fh-plan'), wischEl = $('.fh-wisch');

  /* ---- Speicher ---- */
  var S;
  try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
  var ersterStart = !S;
  S = ergaenzen(S);
  function sichern() {
    S.t = Date.now();
    var F = fh(S);
    S.kurz = F.sym + ' ' + F.kurz + ' · ' + anzahlGebaut(S) + '/' + F.st.length + ' puestos';
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* voll – nächstes Mal */ }
  }

  /* ---- Töne (leise, abschaltbar) ---- */
  var AC = null, kasseZeit = 0;
  function acHolen() { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; }
  function ton(art) {
    if (!S.ton) return;
    try {
      var A = acHolen(), t = A.currentTime, N, laut = 0.07, typ = 'sine';
      if (art === 'start') { startTon(); return; }
      if (art === 'kasse') { if (t - kasseZeit < 0.3) return; kasseZeit = t; N = [[1568, 0, 0.07], [2093, 0.055, 0.16]]; laut = 0.03; }
      else if (art === 'gong') { N = [[659, 0, 1.1], [523, 0.55, 1.4]]; laut = 0.05; }
      else if (art === 'kauf') N = [[587, 0, 0.07], [880, 0.05, 0.12]];
      else if (art === 'bau') N = [[392, 0, 0.1], [523, 0.08, 0.1], [659, 0.16, 0.1], [784, 0.24, 0.3]];
      else if (art === 'nein') { N = [[200, 0, 0.12]]; typ = 'triangle'; }
      else if (art === 'meile') N = [[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.12], [1047, 0.3, 0.35]];
      else if (art === 'auf') N = [[880, 0, 0.12], [1175, 0.1, 0.25]];
      else if (art === 'stern') N = [[1047, 0, 0.1], [1319, 0.08, 0.1], [1568, 0.16, 0.3]];
      else if (art === 'gold') N = [[1319, 0, 0.08], [1568, 0.06, 0.08], [1976, 0.12, 0.08], [2637, 0.18, 0.3]];
      else if (art === 'turbo') N = [[300, 0, 0.35]];
      else if (art === 'tipp') { N = [[740, 0, 0.05]]; laut = 0.04; }
      else N = [[523, 0, 0.15], [659, 0.13, 0.15], [784, 0.26, 0.15], [1047, 0.39, 0.5]];
      N.forEach(function (n) {
        var o = A.createOscillator(), g = A.createGain();
        o.type = typ; o.frequency.setValueAtTime(n[0], t + n[1]);
        if (art === 'turbo') o.frequency.exponentialRampToValueAtTime(1200, t + n[1] + n[2]);
        g.gain.setValueAtTime(0.0001, t + n[1]); g.gain.exponentialRampToValueAtTime(laut, t + n[1] + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + n[1] + n[2]);
        o.connect(g); g.connect(A.destination); o.start(t + n[1]); o.stop(t + n[1] + n[2] + 0.05);
      });
    } catch (e) {}
  }
  var rauschPuffer = null;
  function startTon() {   /* Flieger startet: tiefes, anschwellendes Rauschen – leise und weich */
    var A = acHolen(), t = A.currentTime;
    if (!rauschPuffer) { var n = A.sampleRate * 3, b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0), v = 0; for (var i = 0; i < n; i++) { v = v * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = v * 6; } rauschPuffer = b; }
    var q = A.createBufferSource(); q.buffer = rauschPuffer;
    var f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(900, t + 1.6); f.frequency.linearRampToValueAtTime(400, t + 3);
    var g = A.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 1.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 3);
    q.connect(f); f.connect(g); g.connect(A.destination); q.start(t); q.stop(t + 3.05);
  }
  /* ---- ruhige Hintergrundmusik: weiche Lounge wie in einer Abflughalle – E-Piano, warme Flächen, leiser Bass,
     zartes Rascheln, ab und zu eine kleine Melodie. Alles selbst erzeugt (keine Dateien), eigener Schalter unter „☰ Mehr“,
     schweigt, wenn das Spiel nicht zu sehen ist (Akku). Jeder Flughafen hat seine eigene Tonart. ---- */
  var MZ = null, hallPuffer = null, schellPuffer = null;
  var MZ_ACHTEL = 60 / 72 / 2;
  var MZ_FOLGE = [[0, [4, 7, 11, 14]], [-3, [3, 7, 10, 14]], [2, [3, 7, 10, 14]], [7, [5, 7, 10, 14]],
    [5, [4, 7, 11, 14]], [4, [3, 7, 10, 15]], [2, [3, 7, 10, 14]], [7, [5, 7, 10, 14]],
    [-3, [3, 7, 10, 14]], [5, [4, 7, 11, 14]], [0, [4, 7, 11, 14]], [7, [5, 7, 10, 14]],
    [-3, [3, 7, 10, 14]], [2, [3, 7, 10, 14]], [5, [4, 7, 11, 14]], [7, [5, 7, 10, 14]]];
  var MZ_PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19];
  var MZ_TONART = [0, 2, -2, 3, -4, 5, 1, -1];
  function musikDarf() { return S.ton && S.musik !== false && !dead && sichtbar && root.isConnected; }
  function musikStart() {
    if (MZ || !musikDarf()) return;
    try {
      var A = acHolen();
      if (!hallPuffer) {   /* weicher Raumhall wie in einer großen Halle */
        var n = Math.floor(A.sampleRate * 2.4); hallPuffer = A.createBuffer(2, n, A.sampleRate);
        for (var k = 0; k < 2; k++) { var d = hallPuffer.getChannelData(k); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
        var m = Math.floor(A.sampleRate * 0.12); schellPuffer = A.createBuffer(1, m, A.sampleRate); var e = schellPuffer.getChannelData(0); for (var j = 0; j < m; j++) e[j] = Math.random() * 2 - 1;
      }
      var g = A.createGain(); g.gain.setValueAtTime(0.0001, A.currentTime); g.gain.exponentialRampToValueAtTime(0.5, A.currentTime + 2.5); g.connect(A.destination);
      var hall = A.createConvolver(); hall.buffer = hallPuffer; var hg = A.createGain(); hg.gain.value = 0.32; hall.connect(hg); hg.connect(g);
      var flaeche = A.createBiquadFilter(); flaeche.type = 'lowpass'; flaeche.frequency.value = 1100; flaeche.connect(g); flaeche.connect(hall);
      MZ = { g: g, hall: hall, flaeche: flaeche, t: A.currentTime + 0.3, s: 0, r: 1 + Math.floor(Math.random() * 9999), mel: 4, iv: 0 };
      MZ.iv = setInterval(musikTakt, 140); musikTakt();
    } catch (e2) { MZ = null; }
  }
  function musikStop() {
    if (!MZ) return;
    var m = MZ; MZ = null; clearInterval(m.iv);
    try { var t = AC.currentTime; m.g.gain.cancelScheduledValues(t); m.g.gain.setValueAtTime(Math.max(0.0001, m.g.gain.value), t); m.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6); } catch (e) {}
    setTimeout(function () { try { m.g.disconnect(); } catch (e3) {} }, 900);
  }
  function musikNeu() { if (musikDarf()) musikStart(); else musikStop(); }
  function mzZufall() { MZ.r = MZ.r * 16807 % 2147483647; return (MZ.r - 1) / 2147483646; }
  function mzTon(f, t, dauer, laut, art) {
    var A = AC, o = A.createOscillator(), g = A.createGain(), anschlag = art === 'flaeche' ? 1.4 : art === 'bass' ? 0.02 : 0.006;
    o.type = art === 'bass' ? 'triangle' : art === 'flaeche' ? 'triangle' : 'sine'; o.frequency.setValueAtTime(f, t);
    if (art === 'flaeche') o.detune.setValueAtTime((mzZufall() - 0.5) * 14, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + anschlag);
    if (art === 'flaeche') { g.gain.setValueAtTime(laut, t + dauer - 1.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer); }
    else g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g);
    if (art === 'flaeche') g.connect(MZ.flaeche); else { g.connect(MZ.g); if (art !== 'bass') g.connect(MZ.hall); }
    if (art === 'piano' || art === 'glocke') {   /* E-Piano/Vibrafon: ein zweiter Ton färbt den Anschlag glockig */
      var mo = A.createOscillator(), mg = A.createGain(); mo.frequency.setValueAtTime(f * (art === 'glocke' ? 4 : 1), t);
      mg.gain.setValueAtTime(f * (art === 'glocke' ? 0.6 : 1.1), t); mg.gain.exponentialRampToValueAtTime(f * 0.02, t + 0.5);
      mo.connect(mg); mg.connect(o.frequency); mo.start(t); mo.stop(t + dauer + 0.05);
    }
    o.start(t); o.stop(t + dauer + 0.05);
  }
  function mzRascheln(t, laut) {
    var A = AC, q = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain();
    q.buffer = schellPuffer; f.type = 'highpass'; f.frequency.value = 6500;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    q.connect(f); f.connect(g); g.connect(MZ.g); q.start(t); q.stop(t + 0.11);
  }
  function mzSchritt(s, t) {
    if (s % 8 === 0 || !MZ.basis) MZ.basis = 174.61 * Math.pow(2, MZ_TONART[S.fh % MZ_TONART.length] / 12);   /* Tonart wechselt nur am Taktanfang */
    var basis = MZ.basis, takt = Math.floor(s / 8) % MZ_FOLGE.length, pos = s % 8;
    var A2 = MZ_FOLGE[takt], wurzel = A2[0], tf = function (st) { return basis * Math.pow(2, st / 12); };
    var tl = MZ_ACHTEL * 8;
    if (pos === 0) {
      A2[1].forEach(function (iv, k) { mzTon(tf(wurzel + iv), t + k * 0.018, 2.6, 0.05, 'piano'); });
      [0, 7, 16].forEach(function (iv) { mzTon(tf(wurzel + iv) / 2, t, tl + 0.6, 0.02, 'flaeche'); });
      mzTon(tf(wurzel) / 2, t, 1.5, 0.09, 'bass');
    }
    if (pos === 3 && mzZufall() < 0.7) A2[1].slice(1, 3).forEach(function (iv) { mzTon(tf(wurzel + iv), t, 1.4, 0.026, 'piano'); });
    if (pos === 4) mzTon(tf(wurzel + 7) / 2, t, 1.2, 0.065, 'bass');
    if (pos === 7 && mzZufall() < 0.5) mzTon(tf(wurzel + 12) / 2, t, 0.5, 0.05, 'bass');
    mzRascheln(t, pos % 2 ? 0.006 : pos === 0 || pos === 4 ? 0.0045 : 0.003);
    var singt = (takt % 4 < 2) && takt !== 15;   /* Melodie nur in jedem zweiten Takt-Paar – dazwischen Ruhe */
    if (singt && (pos === 0 || pos === 2 || pos === 3 || pos === 5 || pos === 6) && mzZufall() < 0.5) {
      MZ.mel = Math.max(0, Math.min(MZ_PENTA.length - 1, MZ.mel + Math.floor(mzZufall() * 5) - 2));
      mzTon(basis * 2 * Math.pow(2, MZ_PENTA[MZ.mel] / 12), t, pos === 6 ? 2.2 : 1.3, 0.045, 'glocke');
    }
  }
  function musikTakt() {
    if (!MZ || !AC) return;
    if (!root.isConnected) { musikStop(); return; }   /* in einer App ein anderer Bereich gewählt: Musik aus, resume() startet sie wieder */
    if (AC.state !== 'running') return;
    if (MZ.t < AC.currentTime - 0.2) MZ.t = AC.currentTime + 0.08;
    while (MZ.t < AC.currentTime + 0.6) { var sw = MZ.s % 2 ? MZ_ACHTEL * 0.12 : 0; mzSchritt(MZ.s, MZ.t + sw); MZ.s++; MZ.t += MZ_ACHTEL; }
  }
  function vib(ms) { var ua = navigator.userActivation; if (S.vib && navigator.vibrate && (!ua || ua.hasBeenActive)) try { navigator.vibrate(ms); } catch (e) {} }
  var toastT = 0;
  function toast(t, ms) { toastEl.textContent = t; toastEl.classList.add('fh-an'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('fh-an'); }, ms || 2600); }

  /* ================= Szene von oben: Aufbau ================= */
  var F = null, FT = FLT.propeller, flTyp = 'propeller', zonen = [], zonenNach = {};
  var WB = { x0: -30, y0: -50, x1: 100, y1: 44 }, L0 = {}, deko = [], wege = [], sitzPlaetze = [], stehPlaetze = [], dienstFz = [];
  var promX0 = 0, promX1 = 0, terminalX1 = 0, landX0 = 0;
  function WE() { return (F && WELT[F.welt]) || WELT.wiese; }
  function hatSt(id) { return F.st.indexOf(id) >= 0; }
  function zone(id, art, x0, y0, x1, y1, nord) {
    var z = { id: id, art: art, x0: x0, y0: y0, x1: x1, y1: y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, b: x1 - x0, h: y1 - y0, nord: nord !== false };
    zonen.push(z); zonenNach[id] = z; return z;
  }
  function layout() {
    F = fh(S); flTyp = F.flieger; FT = FLT[flTyp]; zonen = []; zonenNach = {};
    var x, i;
    /* Landseite links: Parkhaus, Bahnhof, Hotel */
    var land = F.st.filter(function (id) { return ST[id].ort === 'links'; });
    landX0 = -land.length * 15 - 1; x = landX0;
    land.forEach(function (id) { zone(id, 'land', x, 0.6, x + 14, 18.4); x += 15; });
    zone('ankunft', 'ankunft', -1.5, Y_GEHWEG, 17.5, Y_STR1);
    /* Terminal: Check-in, Kontrolle, Läden an der Promenade (oben und unten), Gate */
    zone('checkin', 'checkin', 0, 0, 16, T_TIEFE);
    x = 16;
    if (hatSt('sicherheit')) { zone('sicherheit', 'sicherheit', 16, 0, 29, T_TIEFE); x = 29; }
    promX0 = x;
    var halle = F.st.filter(function (id) { return ST[id].ort === 'halle' && id !== 'checkin' && id !== 'sicherheit' && id !== 'gate'; });
    for (i = 0; i < halle.length; i += 2) {
      zone(halle[i], ST[halle[i]].art === 'laden' ? 'laden' : 'klein', x, 0, x + 9, Y_PROM - 2, true);
      if (halle[i + 1]) zone(halle[i + 1], ST[halle[i + 1]].art === 'laden' ? 'laden' : 'klein', x, Y_PROM + 2, x + 9, T_TIEFE, false);
      x += 9;
    }
    if (x - promX0 < 5) x = promX0 + 5;
    promX1 = x;
    var gz = zone('gate', 'gate', x, 0, x + 18, T_TIEFE);
    terminalX1 = gz.x1;
    /* Standplatz: der Flieger steht mit der Nase zum Terminal */
    L0.standX = gz.x0 + 9; L0.nase = -2.4; L0.standY = L0.nase - FT.L / 2;
    L0.tuer = { x: L0.standX + FT.fw / 2, y: L0.nase - FT.L * 0.17 };
    L0.fuss = { x: L0.standX + FT.fw / 2 + 3.4, y: 0 };
    L0.tisch = { x: gz.x0 + 6.5, y: 2.35 }; L0.scan = { x: gz.x0 + 6.5, y: 3.55 };
    zone('abflug', 'abflug', L0.standX - FT.sp / 2 - 1, L0.nase - FT.L - 1, L0.standX + FT.sp / 2 + 1, -0.5);
    /* Extras auf dem Vorfeld (die Gepäckhalle direkt hinter dem Check-in) */
    var feld = F.st.filter(function (id) { var o = ST[id].ort; return id !== 'abflug' && (o === 'vorfeld' || o === 'dach' || o === 'keller'); });
    var mitG = feld.indexOf('gepaeck') >= 0, sx = zonenNach.abflug.x0 - 1.5;
    feld.forEach(function (id) {
      if (id === 'gepaeck') { zone(id, 'feld', 0.3, -10.6, 11.8, -1.4); return; }
      if (mitG && sx > 1 && sx - 11 < 13.5) sx = 0.5;
      zone(id, 'feld', sx - 11, -10.6, sx, -1.4); sx -= 12.5;
    });
    /* Rollweg und Startbahn */
    L0.twB = 3.4; L0.rwB = 8 + FT.L * 0.16;
    L0.yTw = Math.min(L0.nase - FT.L - 4.5, -12 - FT.sp / 2);
    L0.yRw = L0.yTw - FT.sp / 2 - 5.5 - L0.rwB / 2;
    L0.halteX = L0.standX + 9 + FT.L + 5;
    var minX = 0, maxX = terminalX1, feldX0 = 0;
    zonen.forEach(function (z) { minX = Math.min(minX, z.x0); maxX = Math.max(maxX, z.x1); if (z.art === 'feld') feldX0 = Math.min(feldX0, z.x0); });
    WB.x0 = minX - 24; WB.x1 = Math.max(maxX + 26, L0.halteX + FT.L / 2 + 16);
    WB.y0 = L0.yRw - L0.rwB / 2 - 14; WB.y1 = Y_STR1 + 13;
    L0.x0c = WB.x0 + 12; L0.x1c = WB.x1 - 12;
    L0.vorfeld = { x0: Math.min(-2, feldX0) - 4, x1: Math.max(terminalX1, L0.standX + FT.sp / 2) + 5, y0: L0.yTw + L0.twB / 2, y1: 0 };
    /* Sitze am Gate (Rücken an Rücken) und Stehplätze */
    sitzPlaetze = [];
    var ry = [6.55, 7.5, 11.5, 12.45];
    for (var paar = 0; paar < 2; paar++) for (var p = 0; p < 8; p++) for (var r2 = 0; r2 < 2; r2++) {
      var yy = ry[paar * 2 + r2], blick = r2 ? 1 : -1;
      sitzPlaetze.push({ x: gz.x0 + 4.4 + p * 0.95, y: yy, blick: blick, vorn: yy + blick * 0.62 });
    }
    stehPlaetze = [];
    for (var sr = 0; sr < 3; sr++) for (var s2 = 0; s2 < 15; s2++) stehPlaetze.push({ x: gz.x0 + 2.3 + s2 * 0.92 + (sr % 2) * 0.46, y: 15.6 + sr * 0.95 });
    dienstFzBauen(); dekoBauen(); wegeBauen(); planBauen();
  }
  function sichtZahl(l, max) { return Math.max(1, Math.min(max || 6, l < 3 ? 1 : l < 8 ? 2 : l < 16 ? 3 : l < 30 ? 4 : l < 50 ? 5 : 6)); }
  function gateSitzZahl() { var l = lv(S, 'gate'); return l ? Math.min(32, 6 + Math.floor(l / 2) * 2) : 0; }
  function spurY(j) { return 2.6 + j * 2.75; }
  function cacheLeeren() { wegeBauen(); }

  /* Schalter-Lagen: wo steht der Fluggast (x, y), wo das Personal (px, py) */
  function schalterLage(z, j) {
    var id = z.id;
    if (id === 'checkin') { var x = z.x0 + 2.6 + j * 2.2; return { x: x, y: 3.55, px: x, py: 1.6 }; }
    if (id === 'sicherheit') { var y = spurY(j); return { x: z.x0 + 5.0, y: y, px: z.x0 + 9.3, py: y + 0.95, ende: z.x0 + 11.8 }; }
    var m = serverZahl(id), klo = id === 'toiletten', xx = z.cx + (j - (m - 1) / 2) * (klo ? 2.6 : 2.1);
    return z.nord ? { x: xx, y: klo ? 1.9 : 2.95, px: xx, py: 0.95 } : { x: xx, y: klo ? T_TIEFE - 1.9 : T_TIEFE - 2.95, px: xx, py: T_TIEFE - 0.95 };
  }
  function serverZahl(id) {
    if (id === 'checkin' || id === 'sicherheit') return sichtZahl(lv(S, id));
    if (id === 'toiletten') return 3;
    if (id === 'wechsel') return 1;
    if (ST[id] && ST[id].art === 'laden') return Math.min(3, sichtZahl(lv(S, id), 3));
    return 1;
  }
  function dienstZeit(id) {   /* Sekunden je Punkt am Schalter – je höher die Stufe, desto schneller */
    var n = serverZahl(id), l = lv(S, id);
    if (id === 'checkin' || id === 'sicherheit') return Math.max(0.55, Math.min(20, n * k() / kap(S, id)));
    if (id === 'toiletten') return 2.2 + Math.random() * 1.4;
    var t = 3.4 / Math.sqrt(1 + 0.5 * (l - 1)) / Math.sqrt(meilen(l).t) / tempoBonus(S);
    return Math.max(0.6, t * (0.8 + Math.random() * 0.4));
  }
  function frei(id) { var s = server[id] || (server[id] = []), n = serverZahl(id); for (var j = 0; j < n; j++) if (!s[j]) return j; return -1; }

  /* Warteschlangen als Linie (vorne → hinten) */
  function schlangenPfad(z) {
    var id = z.id, p = [];
    if (id === 'checkin') {
      var a = z.x0 + 2.2, b = z.x0 + 13.8;
      for (var r = 0; r < 6; r++) { var y = 5.7 + r * 1.75; if (r % 2) p.push([b, y], [a, y]); else p.push([a, y], [b, y]); }
      return p;
    }
    if (id === 'sicherheit') return [[z.x0 + 4.1, 9.5], [z.x0 + 4.1, 1.4], [z.x0 + 2.7, 1.4], [z.x0 + 2.7, 17.6], [z.x0 + 1.3, 17.6], [z.x0 + 1.3, 1.4]];
    if (z.nord) return [[z.cx, 4.3], [z.cx, 6.9], [z.cx + 1.4, 8.15], [z.cx + 3.6, 8.15]];
    return [[z.cx, T_TIEFE - 4.3], [z.cx, T_TIEFE - 6.9], [z.cx + 1.4, T_TIEFE - 8.15], [z.cx + 3.6, T_TIEFE - 8.15]];
  }
  function qAbstand(z) { return Math.max(z.id === 'checkin' || z.id === 'sicherheit' ? 0.88 : 0.95, 13.5 / (S0 * 0.85) + 0.1); }
  function qLaengeM(z, m) {   /* Länge der Schlange, wenn m Bahnen offen sind */
    if (z.id === 'checkin') return m * 11.6 + (m - 1) * 1.75;
    if (z.id === 'sicherheit') return [8.1, 25.7, 43.3][m - 1];
    return schlangenVoll(z);
  }
  function schlangenLaenge(z) { return z.qm && (z.id === 'checkin' || z.id === 'sicherheit') ? qLaengeM(z, z.qm) : schlangenVoll(z); }
  function bahnenAnpassen(dt) {   /* bei viel Andrang werden weitere Bahnen der Absperrung geöffnet */
    ['checkin', 'sicherheit'].forEach(function (id) {
      var z = zonenNach[id]; if (!z) return;
      var q = Q[id] || [], bedarf = q.length * qAbstand(z) + 1.5, m = 1, mx = id === 'checkin' ? 6 : 3;
      while (m < mx && qLaengeM(z, m) < bedarf) m++;
      if (!z.qm || m > z.qm) { z.qm = m; z.qmT = 0; return; }
      if (m < z.qm) {
        var weit = 0; q.forEach(function (g) { if (g.qd !== null && g.qd !== undefined) weit = Math.max(weit, g.qd); });
        z.qmT = (z.qmT || 0) + dt;
        if (z.qmT > 3 && weit < qLaengeM(z, z.qm - 1) - 0.3) { z.qm--; z.qmT = 0; }
      } else z.qmT = 0;
    });
  }
  function qAnlauf(z) {   /* Wegpunkte bis zum Eingang der Schlange (nie durch die Bänder) */
    var m = z.qm || 1, x0 = z.x0;
    if (z.id === 'checkin') { var ex = (m - 1) % 2 ? x0 + 2.2 : x0 + 13.8; return [[ex, 5.7 + (m - 1) * 1.75 + 1.05]]; }
    if (z.id === 'sicherheit') return m === 1 ? [[x0 + 2.8, 0.45], [x0 + 4.1, 0.45]] : m === 2 ? [[x0 + 1.3, 18.7], [x0 + 2.7, 18.7]] : [[x0 + 1.0, 3.0]];
    return [];
  }
  function schlangenVoll(z) {
    if (z.ql) return z.ql;
    var p = z.qp || (z.qp = schlangenPfad(z)), l = 0;
    for (var j = 1; j < p.length; j++) l += Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]);
    return (z.ql = l);
  }
  function schlangenPunkt(z, i) { return punktBei(z, i * qAbstand(z)); }
  function punktBei(z, d) {
    var p = z.qp || (z.qp = schlangenPfad(z));
    for (var j = 1; j < p.length; j++) {
      var dx = p[j][0] - p[j - 1][0], dy = p[j][1] - p[j - 1][1], l = Math.sqrt(dx * dx + dy * dy);
      if (d <= l) return [p[j - 1][0] + dx / l * d, p[j - 1][1] + dy / l * d];
      d -= l;
    }
    var q = p[p.length - 1], q0 = p[p.length - 2], ex = q[0] - q0[0], ey = q[1] - q0[1], el = Math.sqrt(ex * ex + ey * ey) || 1;
    return [q[0] + ex / el * d, q[1] + ey / el * d];
  }

  /* Fahrzeuge am Flieger: Gepäck, Tank, Bordküche, Treppe */
  function dienstFzBauen() {
    dienstFz = [];
    var X = L0.standX, sp = FT.sp, fw = FT.fw, L = FT.L, Y = L0.standY;
    function fz(art, hx, hy, zx, zy, extra) {
      var v = { art: art, h: [hx, hy], z: [zx, zy], s: 0, x: hx, y: hy, a: 0, extra: extra || '' };
      v.l1 = Math.abs(zx - hx); v.l2 = Math.abs(zy - hy); v.len = Math.max(0.1, v.l1 + v.l2); fzSetzen(v); dienstFz.push(v);
    }
    fz('gepaeck', X - sp / 2 - 9.5, -0.8, X - fw / 2 - 3.8, Y - L * 0.22);
    var ty = Y - L * 0.1 - sp * 0.1; fz('tank', X - sp / 2 - 9, ty, X - sp * 0.3 - 4, ty, 'tank');
    fz('catering', X + sp / 2 + 1.5, Y - L * 0.3, X + fw / 2 + 3.8, Y - L * 0.3, 'catering');   /* von hinten rechts quer an die hintere Tür – nie durch die Fluggastbrücke */
  }
  function fzSetzen(v) {   /* Lage auf dem Weg Heim → Ecke → Ziel (zurück fährt er rückwärts) */
    var d = v.s * v.len, hx = v.h[0], hy = v.h[1], zx = v.z[0], zy = v.z[1];
    var a1 = zx > hx ? 0 : Math.PI, a2 = zy > hy ? Math.PI / 2 : -Math.PI / 2;
    if (d <= v.l1) { v.x = hx + (zx > hx ? 1 : -1) * d; v.y = hy; } else { v.x = zx; v.y = hy + (zy > hy ? 1 : -1) * (d - v.l1); }
    var u = Math.max(0, Math.min(1, (d - (v.l1 - 1.6)) / 3.2)), da = a2 - a1;
    while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
    v.a = v.l1 < 0.2 ? a2 : v.l2 < 0.2 ? a1 : a1 + da * u;
  }

  /* Wege als zarte Striche */
  function wegeBauen() {
    wege = []; if (!F || !zonenNach.checkin) return;
    var ci = zonenNach.checkin, sc = zonenNach.sicherheit, gz = zonenNach.gate;
    function w(p, fein) { wege.push({ p: p, fein: !!fein }); }
    w([[3.4, 21.5], [7.4, 20.5], [8, 19.0], [8, 17.3]]);
    zonen.forEach(function (z) { if (z.art === 'land' && lv(S, z.id)) w([[z.x1 - 2, 18.4], [z.x1 - 2, 20.3], [7.2, 20.3]], true); });
    w([[2.2, 5.3], [2.2, 4.35], [ci.x1, 4.35]]);
    if (sc) {
      w([[sc.x0 - 0.6, 4.35], [sc.x0 + 0.8, 4.35]], true);
      var n = serverZahl('sicherheit');
      for (var j = 0; j < n; j++) { var y = spurY(j); w([[sc.x0 + 4.2, 9.5], [sc.x0 + 5.0, y], [sc.x0 + 12.4, y], [sc.x1, Y_PROM]], true); }
    }
    w([[sc ? sc.x1 : ci.x1, Y_PROM], [promX1, Y_PROM]]);
    zonen.forEach(function (z) {
      if ((z.art !== 'laden' && z.art !== 'klein') || !lv(S, z.id)) return;
      w(z.nord ? [[z.cx, Y_PROM], [z.cx, z.y1], [z.cx, 3.2]] : [[z.cx, Y_PROM], [z.cx, z.y0], [z.cx, T_TIEFE - 3.2]], true);
    });
    w([[gz.x0, Y_PROM], [gz.x0 + 3.2, Y_PROM], [gz.x0 + 3.2, L0.scan.y], [L0.fuss.x, L0.scan.y], [L0.fuss.x, 0]]);
  }

  /* Bäume, Palmen, Häuser … (bleiben immer an derselben Stelle) */
  function dekoBauen() {
    deko = [];
    var R = zufall(4711 + S.fh * 97), w = WE(), x, y, i;
    var sperren = [
      [L0.vorfeld.x0 - 2, L0.vorfeld.y0 - 2, L0.vorfeld.x1 + 2, 1],
      [WB.x0, L0.yTw - L0.twB / 2 - 3, WB.x1, L0.yTw + L0.twB / 2 + 3],
      [WB.x0, L0.yRw - L0.rwB / 2 - 3, WB.x1, L0.yRw + L0.rwB / 2 + 3],
      [L0.x0c - 6, L0.yRw, L0.x0c + 6, L0.yTw], [L0.x1c - 6, L0.yRw, L0.x1c + 6, L0.yTw],
      [landX0 - 3, -1, terminalX1 + 3, Y_STR1 + 0.8], [WB.x0, Y_GEHWEG - 0.5, WB.x1, Y_STR1 + 0.8]
    ];
    zonen.forEach(function (z) { sperren.push([z.x0 - 1.5, z.y0 - 1.5, z.x1 + 1.5, z.y1 + 1.5]); });
    function frei(px2, py, r) { for (var j = 0; j < sperren.length; j++) { var q = sperren[j]; if (px2 + r > q[0] && px2 - r < q[2] && py + r > q[1] && py - r < q[3]) return false; } return true; }
    function baum(px2, py) { var r = 0.9 + R() * 1.0; if (frei(px2, py, r)) deko.push({ art: w.art, x: px2, y: py, r: r, f: R() }); }
    /* Süden hinter der Straße: Wald, Stadt oder Wasser */
    if (w.wasser) {
      for (x = WB.x0 + 8; x < WB.x1 - 8; x += 18 + R() * 22) deko.push({ art: 'boot', x: x, y: Y_STR1 + 7 + R() * 5, r: 1, f: R() });
      if (w.sand) for (x = WB.x0 + 3; x < WB.x1; x += 7 + R() * 8) deko.push({ art: 'palme', x: x, y: Y_STR1 + 1.9 + R() * 0.8, r: 1.1 + R() * 0.5, f: R() });
    } else if (w.stadt) {
      for (x = WB.x0 + 1; x < WB.x1; ) { var bw = 6 + R() * 7; deko.push({ art: 'haus', x: x + bw / 2, y: Y_STR1 + 6 + R() * 1.5, r: bw / 2, h: 4 + R() * 3, f: R() }); x += bw + 1.2 + R() * 2; }
      for (x = WB.x0 + 2; x < WB.x1; x += 5 + R() * 4) baum(x, Y_STR1 + 1.9);
    } else {
      for (x = WB.x0 + 1; x < WB.x1; x += 2.2 + R() * 3.2) baum(x, Y_STR1 + 2 + R() * (WB.y1 - Y_STR1 - 3.5));
      for (x = WB.x0 + 1; x < WB.x1; x += 4 + R() * 6) baum(x, Y_STR1 + 2 + R() * (WB.y1 - Y_STR1 - 3.5));
    }
    /* links und rechts neben dem Flughafen, zwischen Rollweg und Straße */
    for (i = 0; i < 90; i++) { x = WB.x0 + R() * (WB.x1 - WB.x0); y = L0.yTw + 3 + R() * (Y_GEHWEG - L0.yTw - 3); baum(x, y); }
    /* weit hinten hinter der Startbahn */
    for (x = WB.x0 + 2; x < WB.x1; x += 4 + R() * 8) baum(x, WB.y0 + 2 + R() * 7);
    if (w.fels) for (i = 0; i < 14; i++) { x = WB.x0 + R() * (WB.x1 - WB.x0); y = WB.y0 + 1 + R() * 8; if (frei(x, y, 2)) deko.push({ art: 'fels', x: x, y: y, r: 1.2 + R() * 1.6, f: R() }); }
    deko.sort(function (a, b) { return a.y - b.y; });
  }

  /* ================= Kamera (2D: wischen in alle Richtungen, zoomen) ================= */
  var W = 0, H = 0, OBEN = 46, UNTEN = 0, dpr = 1, S0 = 14, cam = { x: 0, y: 0, z: 1, zx: null, zy: null, vx: 0, vy: 0 };
  function skala() { return S0 * cam.z; }
  function sichtBreite() { return W / skala(); }
  function grundSkala() { return Math.max(11, Math.min(22, Math.min(H / 31, W / 41))); }
  function klemmX(x) { var w = W / skala(), a = WB.x0, b = WB.x1; return w >= b - a ? (a + b) / 2 - w / 2 : Math.max(a, Math.min(b - w, x)); }
  function klemmY(y) { var s = skala(), h = H / s, a = WB.y0 - OBEN / s, b = WB.y1 + UNTEN / s; return h >= b - a ? (a + b) / 2 - h / 2 : Math.max(a, Math.min(b - h, y)); }
  function camBegrenzen() { cam.x = klemmX(cam.x); cam.y = klemmY(cam.y); }
  function camZu(x, y, sofort) {
    var s = skala(); cam.zx = klemmX(x - W / s / 2); cam.zy = klemmY(y - (H + OBEN - UNTEN) / s / 2);
    if (sofort) { cam.x = cam.zx; cam.y = cam.zy; cam.zx = cam.zy = null; }
  }
  function camAufStart() { camZu(zonenNach.checkin.cx + 5, 6.5, true); }
  function zoomMin() { if (!W || !H) return 0.3; return Math.max(0.15, Math.min(1, Math.min(W / (WB.x1 - WB.x0), (H - OBEN - UNTEN) / (WB.y1 - WB.y0)) / S0)); }
  function zoomAuf(z, umX, umY) {
    var s0 = skala(); if (umX === undefined) { umX = W / 2; umY = (H + OBEN - UNTEN) / 2; }
    if (D3) {   /* 3D: der Bodenpunkt unter dem Finger bleibt stehen */
      var g0 = D3.boden(umX, umY); cam.z = Math.max(zoomMin(), Math.min(ZOOM_MAX, z));
      var g1 = D3.boden(umX, umY); cam.x += g0.x - g1.x; cam.y += g0.y - g1.y; cam.zx = cam.zy = null; camBegrenzen(); S.zoom = cam.z; return;
    }
    var wx = cam.x + umX / s0, wy = cam.y + umY / s0;
    cam.z = Math.max(zoomMin(), Math.min(ZOOM_MAX, z));
    cam.x = wx - umX / skala(); cam.y = wy - umY / skala(); cam.zx = cam.zy = null; camBegrenzen(); S.zoom = cam.z;
  }
  function kameraSchritt(dt) {
    if (cam.zx !== null) {
      var f = Math.min(1, dt * 5); cam.x += (cam.zx - cam.x) * f; cam.y += (cam.zy - cam.y) * f;
      if (Math.abs(cam.zx - cam.x) < 0.03 && Math.abs(cam.zy - cam.y) < 0.03) cam.zx = cam.zy = null;
      camBegrenzen();
    } else if (!ziehen && (Math.abs(cam.vx) > 0.2 || Math.abs(cam.vy) > 0.2)) {
      cam.x += cam.vx * dt; cam.y += cam.vy * dt; var d = Math.pow(0.04, dt); cam.vx *= d; cam.vy *= d; camBegrenzen();
    }
  }

  /* ================= Fluggäste, Koffer, Flieger, Autos ================= */
  var gaeste = [], koffer = [], pops = [], funken = [], flocken = [], autos = [], flugzeuge = [];
  var zeit = 0, spawnT = 1, promiT = 90 + Math.random() * 60, crewT = 25, autoT = 0, haltT = 2;
  var Q = {}, server = {}, gateSitze = [], stehBelegt = [];
  var flieger = null, kommt = null, fliegerPause = 2, zug = { zust: 'weg', t: 6, x: 0, v: 0 };
  var auswahl = '', auswahlT = 0, uhrTest = null;

  function k() { return Math.max(1, durchsatz(S) / 0.85); }   /* so viele echte Fluggäste stellt ein Punkt dar */
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function winter() { var m = new Date().getMonth(); return m === 11 || m === 0 || m === 1; }
  function szeneLeeren() { gaeste = []; koffer = []; autos = []; flugzeuge = []; flieger = null; kommt = null; fliegerPause = 1.2; gateSitze = []; stehBelegt = []; server = {}; Q = {}; pops = []; funken = []; zug = { zust: 'weg', t: 6, x: 0, v: 0 }; }

  function neuerGast() {
    var kind = Math.random() < 0.12;
    var g = { x: 0, y: 0, farbe: pick(PASSFARBEN), r: kind ? PUNKT * 0.74 : PUNKT, kind: kind, koffer: !kind && Math.random() < 0.72, kofferFarbe: pick(KOFFERFARBEN),
      laeden: {}, erledigt: {}, wp: [], zust: 'laufen', nach: 'checkin', zone: '', sj: -1, t: 0, t0: 1, qt: 0, k: k(), tempo: GEH * (0.85 + Math.random() * 0.3),
      sitz: -1, steh: -1, ly: (Math.random() - 0.5) * 2.2, ph: Math.random() * 6, dx: 0, dy: -1, geht: 0 };
    zonen.forEach(function (z) {
      var D = ST[z.id]; if (!lv(S, z.id)) return;
      if (D.art === 'laden' && Math.random() < D.p * (1 + extraBonus(S, 'laden')) * 0.9) g.laeden[z.id] = 1;
      if (z.id === 'toiletten' && Math.random() < 0.2) g.laeden.toiletten = 1;
      if (z.id === 'wechsel' && Math.random() < 0.16) g.laeden.wechsel = 1;
    });
    return g;
  }
  function startGaeste() {
    for (var i = 0; i < 6; i++) {
      var g = neuerGast(), P = schlangenPunkt(zonenNach.checkin, i); g.x = P[0]; g.y = P[1];
      if (lv(S, 'checkin')) { anstellen(g); g.zone = 'checkin'; g.qt = -10 + i; g.qd = i * qAbstand(zonenNach.checkin); } else { g.wp = [[8, 4.35]]; g.nach = 'sicherheit'; }
      gaeste.push(g);
    }
  }
  function anstellen(g, id) { if (id) g.zone = id; g.zust = 'schlange'; g.qd = null; g.qa = 0; g.qt = (g.crew ? -1e6 : 0) + zeit + Math.random() * 0.001; }

  /* ---- Laufen ---- */
  function geheWeg(g, dt) {
    var v = g.tempo * dt;
    while (g.wp.length) {
      var p = g.wp[0], dx = p[0] - g.x, dy = p[1] - g.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d <= v) { g.x = p[0]; g.y = p[1]; v -= d; g.wp.shift(); continue; }
      g.x += dx / d * v; g.y += dy / d * v; g.dx = dx / d; g.dy = dy / d; g.geht = 1; return false;
    }
    g.geht = 0; return true;
  }
  function geheZu(g, x, y, dt) {
    var dx = x - g.x, dy = y - g.y, d = Math.sqrt(dx * dx + dy * dy), v = g.tempo * dt;
    if (d <= v || d < 0.02) { g.x = x; g.y = y; g.geht = 0; return true; }
    g.x += dx / d * v; g.y += dy / d * v; g.dx = dx / d; g.dy = dy / d; g.geht = 1; return false;
  }

  function schritt(dt) {
    zeit += dt;
    var T = durchsatz(S), kk = k();
    /* ---- Geld: alles außer Tickets direkt, Tickets in den „Topf“ des Fliegers ---- */
    var rTicket = teilRate(S, 'abflug'), rSonst = rate(S) - rTicket;
    var dazu = rSonst * dt; S.geld += dazu; S.verdient += dazu; S.gesamt += dazu;
    S.topf += rTicket * dt;
    S.gaeste += T * dt;
    /* ---- Warteschlangen ordnen ---- */
    Q = {};
    var i, g;
    for (i = 0; i < gaeste.length; i++) { g = gaeste[i]; if (g.zust === 'schlange') (Q[g.zone] || (Q[g.zone] = [])).push(g); }
    for (var qz in Q) Q[qz].sort(function (a, b) { return a.qt - b.qt; });
    bahnenAnpassen(dt);
    /* ---- neue Fluggäste ---- */
    spawnT -= dt;
    if (spawnT <= 0) {
      spawnT = 1 / Math.max(0.05, kap(S, 'ankunft') / kk) * (0.7 + Math.random() * 0.6);
      var voll = !lv(S, 'ankunft') || T <= 0 || gaeste.length >= 95 || (Q.checkin || []).length >= Math.min(44, Math.floor(qLaengeM(zonenNach.checkin, 6) / qAbstand(zonenNach.checkin)) - 2) || (zonenNach.sicherheit && (Q.sicherheit || []).length >= Math.min(46, Math.floor(qLaengeM(zonenNach.sicherheit, 3) / qAbstand(zonenNach.sicherheit)) - 2));
      if (!voll) gaeste.push(gastKommt());
    }
    /* ---- Promi und Crew ---- */
    promiT -= dt;
    if (promiT <= 0) { promiT = 80 + Math.random() * 90; var p = gastKommt(); p.promi = true; p.farbe = '#ffc22e'; p.laeden = {}; if (lv(S, 'lounge')) p.laeden.lounge = 1; gaeste.push(p); }
    crewT -= dt;
    if (crewT <= 0) {
      crewT = 45 + Math.random() * 40;
      for (var c2 = 0; c2 < 2; c2++) { var cr = gastKommt(); cr.crew = true; cr.pilot = c2 === 0; cr.farbe = '#22386b'; cr.laeden = {}; cr.koffer = true; cr.kofferFarbe = '#1d1f24'; cr.tempo = GEH * 1.15; cr.x -= c2 * 0.9; gaeste.push(cr); }
    }
    /* ---- Gäste bewegen ---- */
    for (i = gaeste.length - 1; i >= 0; i--) if (gastSchritt(gaeste[i], dt)) gaeste.splice(i, 1);
    fliegerSchritt(dt);
    dienstFzSchritt(dt);
    strasseSchritt(dt);
    zugSchritt(dt);
    kofferSchritt(dt);
    effekteSchritt(dt);
  }
  function gastKommt() {   /* aus Bus, Taxi, Auto – oder aus Parkhaus, Bahnhof, Hotel */
    var g = neuerGast(), land = zonen.filter(function (z) { return z.art === 'land' && lv(S, z.id); });
    if (land.length && Math.random() < 0.35) {
      var z = pick(land); g.x = z.x1 - 2 + (Math.random() - 0.5); g.y = 18.2;
      g.wp = [[z.x1 - 2, 20.3 + (Math.random() - 0.5) * 0.8], [7.3 + Math.random() * 0.8, 20.3], [8, 19.0]];
    } else {
      var f = fahrzeugAnHalt();
      if (f) { g.x = f.x + (Math.random() * 2 - 1) * (f.art === 'bus' ? 4 : 1.1); g.y = Y_STR0 - 0.45; }
      else { g.x = 1.6 + Math.random() * 3.2; g.y = 21.2 + Math.random() * 0.8; }
      g.wp = [[8 + (Math.random() - 0.5) * 2.2, 20.4], [8, 19.0]];
    }
    g.nach = 'checkin';
    return g;
  }

  function gastSchritt(g, dt) {
    var z, L;
    switch (g.zust) {
      case 'laufen': if (geheWeg(g, dt)) ankommen(g); return false;
      case 'schlange':
        z = zonenNach[g.zone];
        var q = Q[g.zone] || [], pos = q.indexOf(g);
        var ab = qAbstand(z), P;
        if (g.qd === null || g.qd === undefined) {   /* erst zum Eingang der Schlange gehen */
          var an = qAnlauf(z);
          if ((g.qa || 0) < an.length) { var A2 = an[g.qa || 0]; if (geheZu(g, A2[0], A2[1], dt)) g.qa = (g.qa || 0) + 1; return false; }
          var ende = Math.max(schlangenLaenge(z), pos * ab); P = punktBei(z, ende);
          if (geheZu(g, P[0], P[1], dt)) g.qd = ende;
          return false;
        }
        if (g.qd <= 0.3) {
          var vorn = true; for (var k2 = 0; k2 < pos; k2++) { var o = q[k2]; if (o.qd !== null && o.qd !== undefined && o.qd <= 0.3) { vorn = false; break; } }
          var j = vorn ? frei(g.zone) : -1;
          if (j >= 0) { server[g.zone][j] = g; g.sj = j; g.zust = 'zumSchalter'; g.qd = null; L = schalterLage(z, j); g.wp = [[L.x, L.y]]; return false; }
        }
        var ziel = Math.max(0, pos) * ab;
        if (g.qd > ziel + 0.01) {
          var ox = g.x, oy = g.y; g.qd = Math.max(ziel, g.qd - g.tempo * (g.crew ? 2.2 : 1.35) * dt); P = punktBei(z, g.qd);
          g.x = P[0]; g.y = P[1]; var ddx = g.x - ox, ddy = g.y - oy, dl = Math.hypot(ddx, ddy); if (dl > 1e-4) { g.dx = ddx / dl; g.dy = ddy / dl; } g.geht = 1;
        } else g.geht = 0;
        return false;
      case 'zumSchalter':
        if (geheWeg(g, dt)) { g.zust = 'dienst'; g.t0 = g.t = dienstZeit(g.zone); }
        return false;
      case 'dienst':
        g.t -= dt; z = zonenNach[g.zone];
        if (g.zone === 'sicherheit') {   /* Tablett aufs Band, durch den Bogen, Sachen einsammeln */
          L = schalterLage(z, g.sj);
          var pr = 1 - Math.max(0, g.t) / g.t0, u = pr < 0.4 ? 0 : pr < 0.75 ? (pr - 0.4) / 0.35 * 0.55 : 0.55 + (pr - 0.75) / 0.25 * 0.45;
          g.x = L.x + (L.ende - L.x) * u; g.y = L.y; g.geht = pr > 0.4 ? 1 : 0;
        }
        if (g.t <= 0) { if (server[g.zone]) server[g.zone][g.sj] = null; fertig(g); }
        return false;
      case 'zumPlatz': if (geheWeg(g, dt)) { g.zust = 'wartet'; g.t = 0; } return false;
      case 'wartet': g.t += dt; return false;
      case 'boarding':
        if (geheWeg(g, dt)) {
          if (!g.phase) { g.phase = 1; g.zust = 'scan'; g.t0 = g.t = lv(S, 'gate') ? 0.45 : 0.01; }
          else { einsteigen(g); return true; }
        }
        return false;
      case 'scan':
        g.t -= dt;
        if (g.t <= 0) {
          g.zust = 'boarding';
          var B = L0.fuss, D = L0.tuer;
          g.wp = flTyp === 'propeller' ? [[B.x, 1.0], [B.x, -0.4], [D.x + 2.1, D.y], [D.x + 0.3, D.y]] : [[B.x - 0.1, 1.0], [B.x, -0.3], [B.x, D.y], [D.x + 0.25, D.y]];
        }
        return false;
      case 'weg': return true;
    }
    return false;
  }
  function ankommen(g) {
    var was = g.nach, z;
    if (was === 'checkin') {
      if (g.crew) { g.wp = [[8, 18.3], [15.2, 18.3], [15.2, 4.35], [zonenNach.checkin.x1 + 0.2, 4.35]]; g.nach = 'sicherheit'; return; }   /* Crew hat schon eingecheckt */
      if (lv(S, 'checkin')) { anstellen(g, 'checkin'); g.wp = []; }
      else { g.wp = [[8, 4.35], [zonenNach.checkin.x1, 4.35]]; g.nach = 'sicherheit'; }
      return;
    }
    if (was === 'sicherheit') {
      z = zonenNach.sicherheit;
      if (z && lv(S, 'sicherheit')) { anstellen(g, 'sicherheit'); return; }
      g.wp = z ? [[z.cx, 7], [z.x1, Y_PROM + g.ly]] : [[promX0, Y_PROM + g.ly]]; g.nach = 'promenade'; return;
    }
    if (was === 'promenade') {
      var best = null;
      for (var i = 0; i < zonen.length; i++) {
        var zz = zonen[i];
        if ((zz.art === 'laden' || zz.art === 'klein') && g.laeden[zz.id] && !g.erledigt[zz.id] && lv(S, zz.id) && zz.cx >= g.x - 1.2 && (!best || zz.cx < best.cx)) best = zz;
      }
      if (best) { g.ladenId = best.id; g.wp = [[best.cx + 1.6, Y_PROM + (best.nord ? -1.1 : 1.1)]]; g.nach = 'laden'; }
      else { g.wp = [[promX1 + 0.6, Y_PROM + g.ly * 0.6]]; g.nach = 'gate'; }
      return;
    }
    if (was === 'laden') { anstellen(g, g.ladenId); return; }
    if (was === 'gate') { gateBetreten(g); return; }
  }
  function fertig(g) {   /* an der Station fertig: Geld, Koffer, weiter */
    var id = g.zone, z = zonenNach[id], D = ST[id];
    g.erledigt[id] = 1; g.zust = 'laufen';
    if (id === 'checkin') {
      if (g.koffer) { kofferNeu(g.x, 0.78, g.kofferFarbe); g.koffer = false; }
      geldPop(g.x, g.y - 0.9, wertJe(S, id) * g.k);
      g.wp = [[g.x, 4.35], [z.x1 + 0.2, 4.35]]; g.nach = 'sicherheit'; return;
    }
    if (id === 'sicherheit') { geldPop(g.x, g.y - 0.9, wertJe(S, id) * g.k); g.wp = [[z.x0 + 12.4, g.y], [z.x1 + 0.3, Y_PROM + g.ly]]; g.nach = 'promenade'; return; }
    if (D.art === 'laden') { g.tuete = D.farbe; geldPop(g.x, g.y - 0.9, wertJe(S, id) * g.k); }
    else if (id === 'wechsel') geldPop(g.x, g.y - 0.9, wertJe(S, id) * g.k);
    g.wp = [[z.cx, z.nord ? z.y1 - 0.3 : z.y0 + 0.3], [z.cx - 1.0, Y_PROM + (z.nord ? -0.8 : 0.8)]]; g.nach = 'promenade';
  }
  function gateBetreten(g) {
    var z = zonenNach.gate, i;
    g.zone = 'gate'; g.zust = 'zumPlatz';
    if (g.crew) { g.vorrang = 1; g.wp = [[z.x0 + 3.2, Y_PROM], [z.x0 + 3.2, 3.4], [z.x0 + 3.6 + (g.pilot ? 0 : 0.95), 3.0]]; return; }
    if (g.promi) g.vorrang = 0.5;
    var n = lv(S, 'gate') ? gateSitzZahl() : 0;
    for (i = 0; i < n; i++) if (!gateSitze[i]) {
      gateSitze[i] = g; g.sitz = i; var P = sitzPlaetze[i];
      g.wp = P.blick < 0 && P.y < Y_PROM || P.blick > 0 && P.y > Y_PROM ? [[z.x0 + 3.2, Y_PROM], [z.x0 + 3.2, P.vorn], [P.x, P.vorn], [P.x, P.y]] : [[P.x, Y_PROM], [P.x, P.vorn], [P.x, P.y]];
      g.vornY = P.vorn; return;
    }
    for (i = 0; i < stehPlaetze.length; i++) if (!stehBelegt[i]) {
      stehBelegt[i] = g; g.steh = i; var Q2 = stehPlaetze[i];
      g.wp = [[z.x0 + 2.0, Y_PROM + 1.5], [z.x0 + 2.0, 15.0], [Q2.x, Q2.y]]; g.vornY = Q2.y; return;
    }
    g.wp = [[z.x0 + 2 + Math.random() * 14, 14.2 + Math.random() * 4]]; g.vornY = g.wp[0][1];
  }
  function einsteigen(g) {
    var f = flieger;
    if (f && !g.crew) { f.drin++; f.sitzFarben.push(g.farbe); }
  }

  /* ---- Flieger: landen, zum Gate rollen, einsteigen lassen, zurückstoßen, zur Startbahn, starten ---- */
  function pfadAus(pts, r) {   /* Linienzug mit runden Ecken → dichte Punkte + Länge */
    var p = [[pts[0][0], pts[0][1]]];
    for (var i = 1; i < pts.length - 1; i++) {
      var A = pts[i - 1], B = pts[i], C = pts[i + 1];
      var d1 = Math.hypot(B[0] - A[0], B[1] - A[1]), d2 = Math.hypot(C[0] - B[0], C[1] - B[1]), c = Math.min(r, d1 / 2, d2 / 2);
      var p1 = [B[0] - (B[0] - A[0]) / d1 * c, B[1] - (B[1] - A[1]) / d1 * c], p2 = [B[0] + (C[0] - B[0]) / d2 * c, B[1] + (C[1] - B[1]) / d2 * c];
      p.push(p1);
      for (var t = 1; t <= 10; t++) { var u = t / 10, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), e = u * u; p.push([a * p1[0] + b * B[0] + e * p2[0], a * p1[1] + b * B[1] + e * p2[1]]); }
    }
    p.push([pts[pts.length - 1][0], pts[pts.length - 1][1]]);
    var s = [0];
    for (i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    return { p: p, s: s, L: s[s.length - 1] };
  }
  function aufPfad(f) {
    var P = f.P, s = Math.max(0, Math.min(P.L, f.s)), i = f.pi || 1;
    if (i >= P.s.length || P.s[i - 1] > s) i = 1;
    while (i < P.s.length - 1 && P.s[i] < s) i++;
    f.pi = i;
    var a = P.p[i - 1], b = P.p[i], l = P.s[i] - P.s[i - 1] || 1, u = (s - P.s[i - 1]) / l;
    f.x = a[0] + (b[0] - a[0]) * u; f.y = a[1] + (b[1] - a[1]) * u;
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.001) f.a = Math.atan2(b[1] - a[1], b[0] - a[0]) + (f.rueck ? Math.PI : 0);
  }
  function sitzeSichtbar() { return Math.max(8, Math.min(40, Math.round(F.sitze / k()))); }
  function belegt(f) { return Math.min(F.sitze, Math.round(f.drin / Math.max(1, f.plaetze) * F.sitze)) + '/' + F.sitze; }
  function neuerFlieger(direkt) {
    var Z = F.ziele.slice(0, zielZahl(S));
    var f = { typ: flTyp, farbe: S.linie.farbe, ziel: pick(Z), zust: 'landet', s: 0, v: 32, x: 0, y: 0, a: 0, z: 1, t: 0, drin: 0, plaetze: sitzeSichtbar(), sitzFarben: [], bruecke: 0, rufT: 0, pi: 1 };
    if (direkt) { f.zust = 'dockt'; f.x = L0.standX; f.y = L0.standY; f.a = Math.PI / 2; f.z = 0; f.v = 0; return f; }
    f.P = pfadAus([[WB.x0 - 90, L0.yRw], [L0.x1c, L0.yRw]], 0); aufPfad(f);
    return f;
  }
  function standFrei() {
    for (var i = 0; i < flugzeuge.length; i++) { var o = flugzeuge[i]; if (o === flieger) continue; if (o.zust === 'schiebt' || o.zust === 'pause' || (o.zust === 'rollt_aus' && o.x > L0.standX - FT.L / 2 - 4)) return false; }
    return true;
  }
  function fliegerSchritt(dt) {
    if (!flieger) { fliegerPause -= dt; if (fliegerPause <= 0) { flieger = neuerFlieger(false); flugzeuge.push(flieger); } }
    for (var i = flugzeuge.length - 1; i >= 0; i--) if (flugSchritt(flugzeuge[i], dt)) flugzeuge.splice(i, 1);
  }
  function flugSchritt(f, dt) {
    f.t += dt;
    var rest;
    switch (f.zust) {
      case 'landet':
        f.z = Math.max(0, 1 - f.s / 95);
        if (f.z <= 0) f.v = Math.max(9, f.v - 7 * dt);
        rest = f.P.L - f.s; f.v = Math.min(f.v, 2.5 + rest * 0.55);
        f.s += f.v * dt; aufPfad(f);
        if (rest < 0.3) {
          f.zust = 'rollt_ein'; f.P = pfadAus([[L0.x1c, L0.yRw], [L0.x1c, L0.yTw], [L0.standX, L0.yTw], [L0.standX, L0.standY]], 7); f.s = 0; f.pi = 1;
          var best = 0, bd = 1e9; for (var j = 0; j < f.P.p.length; j++) { var dd = Math.hypot(f.P.p[j][0] - L0.halteX, f.P.p[j][1] - L0.yTw); if (dd < bd) { bd = dd; best = f.P.s[j]; } }
          f.sHalt = best;
        }
        return false;
      case 'rollt_ein':
        rest = f.P.L - f.s;
        f.v = Math.min(f.v + 3 * dt, 8.5, 0.7 + rest * 0.5);
        var frei2 = flieger === f && standFrei();
        f.wartet = false;
        if (!frei2 && f.s < f.sHalt + 0.5) { var bis = f.sHalt - f.s; f.v = Math.min(f.v, Math.max(0, bis * 0.8)); f.wartet = bis < 1.5 && f.v < 0.6; }
        f.s += f.v * dt; aufPfad(f);
        if (rest < 0.05) { f.s = f.P.L; aufPfad(f); f.a = Math.PI / 2; f.zust = 'dockt'; f.t = 0; f.v = 0; }
        return false;
      case 'dockt':
        f.bruecke = Math.min(1, f.bruecke + dt * 1.2);
        if (f.bruecke >= 1) { f.zust = 'steht'; f.t = 0; ton('gong'); }
        return false;
      case 'steht':
        boardingRufen(f, dt);
        var unterwegs = gaeste.some(function (g3) { return g3.zust === 'boarding' || g3.zust === 'scan'; });
        if ((f.drin >= f.plaetze && !unterwegs) || (f.t > 45 && !unterwegs) || f.t > 70) {
          f.zust = 'abdocken'; f.t = 0;
          gaeste.forEach(function (g4) { if (g4.zust === 'boarding' || g4.zust === 'scan') g4.zust = 'weg'; });
          if (!kommt) { kommt = neuerFlieger(false); flugzeuge.push(kommt); }
        }
        return false;
      case 'abdocken':
        f.bruecke = Math.max(0, f.bruecke - dt * 1.4);
        if (f.bruecke <= 0 && f.t > 1.6) {
          f.zust = 'schiebt'; f.t = 0; f.rueck = true; f.v = 0; f.pi = 1;
          f.P = pfadAus([[L0.standX, L0.standY], [L0.standX, L0.yTw], [L0.standX + 9, L0.yTw]], 6.5); f.s = 0;
          if (flieger === f) { flieger = kommt; kommt = null; }
        }
        return false;
      case 'schiebt':
        rest = f.P.L - f.s; f.v = Math.min(f.v + 1.2 * dt, 2.8, 0.35 + rest * 0.5);
        f.s += f.v * dt; aufPfad(f);
        if (rest < 0.05) { f.zust = 'pause'; f.t = 0; }
        return false;
      case 'pause':
        if (f.t > 1.3) {
          f.zust = 'rollt_aus'; f.rueck = false; f.v = 0; f.pi = 1; f.s = 0;
          f.P = pfadAus([[L0.standX + 9, L0.yTw], [L0.x0c, L0.yTw], [L0.x0c, L0.yRw], [L0.x0c + 26, L0.yRw]], 8);
          auszahlen(f);
        }
        return false;
      case 'rollt_aus':
        rest = f.P.L - f.s; f.v = Math.min(f.v + 2.5 * dt, 9.5, 1.5 + rest * 0.45);
        f.s += f.v * dt; aufPfad(f);
        if (rest < 0.1) { f.zust = 'startet'; f.t = 0; f.pi = 1; f.s = 0; f.P = pfadAus([[L0.x0c + 26, L0.yRw], [WB.x1 + 220, L0.yRw]], 0); f.lift = (L0.x1c - L0.x0c) * 0.5; ton('start'); }
        return false;
      case 'startet':
        f.v = Math.min(66, f.v + 7 * dt); f.s += f.v * dt; aufPfad(f);
        f.z = Math.max(0, Math.min(1, (f.s - f.lift) / 75));
        return f.s >= f.P.L - 1;
    }
    return false;
  }
  function boardingRufen(f, dt) {   /* wer am Gate wartet, geht nacheinander zum Flieger */
    f.rufT -= dt; if (f.rufT > 0) return;
    var naechster = null, unterwegs = 0;
    for (var i = 0; i < gaeste.length; i++) {
      var g = gaeste[i];
      if (g.zust === 'boarding' || g.zust === 'scan') unterwegs++;
      if (g.zone === 'gate' && g.zust === 'wartet' && (!naechster || (g.vorrang || 0) > (naechster.vorrang || 0) || ((g.vorrang || 0) === (naechster.vorrang || 0) && g.t > naechster.t))) naechster = g;
    }
    if (naechster && f.drin + unterwegs < f.plaetze + 2) {
      var g2 = naechster;
      if (g2.sitz >= 0) { gateSitze[g2.sitz] = null; g2.sitz = -1; }
      if (g2.steh >= 0) { stehBelegt[g2.steh] = null; g2.steh = -1; }
      g2.zust = 'boarding'; g2.phase = 0;
      g2.wp = [[g2.x, g2.vornY === undefined ? g2.y : g2.vornY], [L0.scan.x + (Math.random() - 0.5) * 0.3, L0.scan.y]];
      f.rufT = 0.55;
    } else f.rufT = 0.3;
  }
  function auszahlen(f) {
    var e = S.topf; S.topf = 0;
    S.geld += e; S.verdient += e; S.gesamt += e; S.fluege++; S.fluegeHier = (S.fluegeHier || 0) + 1;
    if (e > 0) { geldPop(f.x, f.y - 3, e, true); ton('kasse'); }
    aufgabenPruefen();
  }

  /* ---- Fahrzeuge am Flieger ---- */
  function dienstFzSchritt(dt) {
    var da = flieger && flieger.zust === 'steht';
    for (var i = 0; i < dienstFz.length; i++) {
      var v = dienstFz[i];
      if (v.extra && !lv(S, v.extra)) { v.s = 0; fzSetzen(v); continue; }
      var ziel = da && (!v.verz || flieger.t > v.verz) ? 1 : 0;
      if (v.verz === undefined) v.verz = v.art === 'tank' ? 1.5 : v.art === 'catering' ? 3 : v.art === 'treppe' ? 0 : 0.7;
      if (v.s === ziel) continue;
      var st = 4.2 * dt / v.len;
      v.s = ziel ? Math.min(1, v.s + st) : Math.max(0, v.s - st);
      fzSetzen(v);
    }
  }

  /* ---- Straße: Autos fahren vorbei, Busse und Taxis halten vor dem Eingang ---- */
  function fahrzeugAnHalt() { for (var i = 0; i < autos.length; i++) { var a = autos[i]; if (a.halt && a.zust === 'steht') return a; } return null; }
  function strasseSchritt(dt) {
    autoT -= dt;
    if (autoT <= 0) {
      autoT = 2.2 + Math.random() * 3.6;
      var west = Math.random() < 0.5;
      autos.push({ art: Math.random() < 0.15 ? 'taxi' : 'auto', farbe: pick(AUTOFARBEN), x: west ? WB.x1 + 8 : WB.x0 - 8, y: west ? Y_STR0 + 1.75 : Y_STR1 - 1.75, r: west ? -1 : 1, v: 9, vmax: 9 + Math.random() * 3, halt: false, zust: 'faehrt', t: 0 });
    }
    haltT -= dt;
    if (haltT <= 0 && !autos.some(function (a) { return a.halt; })) {
      haltT = 5 + Math.random() * 6;
      var bus = lv(S, 'ankunft') >= 5 && Math.random() < 0.45;
      autos.push({ art: bus ? 'bus' : Math.random() < 0.6 ? 'taxi' : 'auto', farbe: bus ? '#2a63d6' : pick(AUTOFARBEN), x: WB.x1 + 10, y: Y_STR0 + 1.75, r: -1, v: 10, vmax: 10, halt: true, haltX: bus ? 3.6 : 12.7, zust: 'kommt', t: 0 });
    }
    for (var i = autos.length - 1; i >= 0; i--) {
      var a = autos[i], len = a.art === 'bus' ? 11.5 : 4.3;
      if (a.halt && a.zust === 'kommt') { var rest = (a.x - a.haltX) * -a.r; a.v = Math.min(a.vmax, 0.6 + Math.max(0, rest) * 0.55); if (rest <= 0.05) { a.x = a.haltX; a.zust = 'steht'; a.t = 0; a.v = 0; } }
      else if (a.zust === 'steht') { a.t += dt; a.v = 0; if (a.t > (a.art === 'bus' ? 4.8 : 2.8)) { a.zust = 'faehrt'; a.halt = false; } }
      else a.v = Math.min(a.vmax, a.v + 3 * dt);
      for (var j = 0; j < autos.length; j++) {
        var b = autos[j]; if (b === a || b.r !== a.r) continue;
        var abst = (b.x - a.x) * a.r, lb = b.art === 'bus' ? 11.5 : 4.3;
        if (abst > 0 && abst < len / 2 + lb / 2 + 7) a.v = Math.min(a.v, b.v + Math.max(0, abst - (len / 2 + lb / 2 + 1.6)) * 0.8);
      }
      if (a.zust !== 'steht') a.x += a.r * a.v * dt;
      if (a.x < WB.x0 - 20 || a.x > WB.x1 + 20) autos.splice(i, 1);
    }
  }
  function zugSchritt(dt) {   /* S-Bahn fährt in den Bahnhof ein und wieder aus */
    var z = zonenNach.bahn; if (!z || !lv(S, 'bahn')) return;
    zug.t -= dt;
    if (zug.zust === 'weg' && zug.t <= 0) { zug.zust = 'kommt'; zug.x = z.x0 - 13; zug.v = 9; }
    else if (zug.zust === 'kommt') { var rest = z.x0 + 0.6 - zug.x; zug.v = Math.min(9, 0.4 + rest * 0.6); zug.x += zug.v * dt; if (rest < 0.03) { zug.zust = 'steht'; zug.t = 5; } }
    else if (zug.zust === 'steht' && zug.t <= 0) { zug.zust = 'faehrt'; zug.v = 0; }
    else if (zug.zust === 'faehrt') { zug.v = Math.min(10, zug.v + 3 * dt); zug.x += zug.v * dt; if (zug.x > z.x1 + 1) { zug.zust = 'weg'; zug.t = 14 + Math.random() * 10; } }
  }

  /* ---- Koffer: aufs Band hinter dem Check-in, dann weg in die Gepäckhalle ---- */
  function kofferNeu(x, y, farbe) { if (koffer.length > 40) return; koffer.push({ x: x, y: y, farbe: farbe, zust: 'band', t: 0 }); }
  function kofferSchritt(dt) {
    var v = 1.5 * (lv(S, 'gepaeck') ? 1.6 : 1), z = zonenNach.checkin;
    for (var i = koffer.length - 1; i >= 0; i--) {
      var c = koffer[i], vor = false;
      if (c.zust === 'band') {
        for (var j = 0; j < koffer.length; j++) { var o = koffer[j]; if (o !== c && o.zust === 'band' && o.x < c.x && c.x - o.x < 0.62) { vor = true; break; } }
        if (!vor) c.x -= v * dt;
        if (c.x <= z.x0 + 1.15) { c.zust = lv(S, 'gepaeck') ? 'halle' : 'runter'; c.t = 0; }
      } else if (c.zust === 'halle') { c.y -= v * dt; if (c.y < -3.2) koffer.splice(i, 1); }
      else { c.t += dt; if (c.t > 0.45) koffer.splice(i, 1); }
    }
  }

  /* ---- Effekte ---- */
  var popT = 0;
  function geldPop(x, y, betrag, gross) { if (!(betrag > 0)) return; if (!gross) { if (zeit - popT < 0.22) return; popT = zeit; } if (pops.length > 30) pops.shift(); pops.push({ x: x, y: y, t: 0, txt: '+' + fmtGeld(betrag), gross: !!gross }); }
  function konfetti(x, y, n) { for (var i = 0; i < n; i++) { var w = Math.random() * Math.PI * 2, v = 3 + Math.random() * 9; funken.push({ x: x, y: y, vx: Math.cos(w) * v, vy: Math.sin(w) * v - 5, t: 0, farbe: pick(['#e0453a', '#ffcf3a', '#2a63d6', '#2fa36b', '#ff8ef0', '#5ad1ff']), r: 0.22 + Math.random() * 0.28 }); } }
  function konfettiMitte(n) { var s = skala(); konfetti(cam.x + W / s / 2, cam.y + (H + OBEN - UNTEN) / s / 2, n); }
  function konfettiZone(z, n) { if (z) konfetti(z.cx, z.cy, n); else konfettiMitte(n); }
  function effekteSchritt(dt) {
    for (var i = pops.length - 1; i >= 0; i--) { var p = pops[i]; p.t += dt; if (p.t > (p.gross ? 2.6 : 1.3)) pops.splice(i, 1); }
    for (i = funken.length - 1; i >= 0; i--) { var f = funken[i], d = Math.pow(0.25, dt); f.t += dt; f.vx *= d; f.vy = f.vy * d + 9 * dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.t > 1.8) funken.splice(i, 1); }
    if (auswahlT > 0) auswahlT -= dt;
  }

  /* ================= Zeichnen ================= */
  var V = { x0: 0, y0: 0, x1: 1, y1: 1 }, s1 = 14, farbCache = {};
  function sieht(x0, y0, x1, y1) { return x1 > V.x0 && x0 < V.x1 && y1 > V.y0 && y0 < V.y1; }
  function px(n) { return n / s1; }
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function kreis(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); }
  function linie(c, p) { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); }
  function mischFarbe(a, b, t) {
    var key = a + b + t, v = farbCache[key]; if (v) return v;
    var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
    var r = Math.round(((x >> 16) & 255) * (1 - t) + ((y >> 16) & 255) * t), g = Math.round(((x >> 8) & 255) * (1 - t) + ((y >> 8) & 255) * t), bl = Math.round((x & 255) * (1 - t) + (y & 255) * t);
    return (farbCache[key] = 'rgb(' + r + ',' + g + ',' + bl + ')');
  }
  function hell(f, t) { return mischFarbe(f, '#ffffff', t); }
  function dunkel(f, t) { return mischFarbe(f, '#000000', t); }
  var emoCache = {}, emoAnz = 0;
  function emoBild(ch, groesse) {
    groesse = Math.max(8, Math.min(120, Math.round(groesse / 2) * 2));
    var key = ch + '|' + groesse + '|' + dpr, b = emoCache[key]; if (b) return b;
    if (emoAnz > 300) { emoCache = {}; emoAnz = 0; }
    var e = document.createElement('canvas'), n = Math.ceil(groesse * 1.3 * dpr); e.width = e.height = n;
    var x2 = e.getContext('2d', { willReadFrequently: true }); x2.font = Math.round(groesse * dpr) + 'px ' + EMO; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText(ch, n / 2, n / 2 + groesse * dpr * 0.07);
    b = { c: e, n: n / dpr }; emoCache[key] = b; emoAnz++; return b;
  }
  function emo(c, ch, x, y, groesse) { var b = emoBild(ch, groesse); c.drawImage(b.c, x - b.n / 2, y - b.n / 2, b.n, b.n); }
  function emoWelt(c, ch, x, y, m) { var b = emoBild(ch, m * s1), g = m * 1.3; c.drawImage(b.c, x - g / 2, y - g / 2, g, g); }
  function text(c, t, x, y, size, farbe, rand, gewicht, align) {
    c.font = (gewicht || 800) + ' ' + size + 'px ' + SCHRIFT; c.textAlign = align || 'center'; c.textBaseline = 'middle';
    if (rand) { c.lineWidth = Math.max(2, size / 4); c.strokeStyle = rand; c.lineJoin = 'round'; c.strokeText(t, x, y); }
    c.fillStyle = farbe; c.fillText(t, x, y);
  }
  function weltText(c, t, x, y, m, farbe, gewicht, align) { c.font = (gewicht || 900) + ' ' + m + 'px ' + SCHRIFT; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillStyle = farbe; c.fillText(t, x, y); }
  function tageszeit() {   /* 0 = Nacht, 1 = Tag (weiche Übergänge morgens und abends) */
    var d = new Date(), h = uhrTest !== null ? uhrTest : d.getHours() + d.getMinutes() / 60;
    if (h >= 8 && h <= 17) return 1; if (h >= 20.5 || h <= 5.5) return 0;
    return h < 12 ? (h - 5.5) / 2.5 : (20.5 - h) / 3.5;
  }
  function tempoFarbe(t) { return t <= 0.9 ? '#20c45a' : t <= 1.7 ? '#86cc18' : t <= 2.8 ? '#f5b324' : '#f9731b'; }

  function zeichne() {
    if (D3 && !D3.verloren) { try { zeichne3(); return; } catch (e) { d3Aus(e); } }
    var c = ctx; s1 = skala();
    V.x0 = cam.x; V.y0 = cam.y; V.x1 = cam.x + W / s1; V.y1 = cam.y + H / s1;
    var w = WE();
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = w.gras; c.fillRect(0, 0, cv.width, cv.height);
    c.setTransform(dpr * s1, 0, 0, dpr * s1, -cam.x * dpr * s1, -cam.y * dpr * s1);
    bodenMalen(c, w);
    flugfeldMalen(c);
    strasseMalen(c);
    for (var i = 0; i < zonen.length; i++) { var z = zonen[i]; if (z.art === 'land' || z.art === 'feld') { if (sieht(z.x0 - 1, z.y0 - 1, z.x1 + 1, z.y1 + 1)) aussenMalen(c, z); } }
    dienstFzMalen(c);
    autosMalen(c);
    for (i = 0; i < flugzeuge.length; i++) if (flugzeuge[i].z <= 0.02) fliegerMalen(c, flugzeuge[i]);
    var tz = w.neon ? 0.55 : tageszeit();
    if (tz < 0.99) { c.fillStyle = 'rgba(10,20,60,' + (0.54 * (1 - tz)).toFixed(3) + ')'; c.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); }
    terminalMalen(c);
    var stz = durchsatz(S) > 0 ? zonenNach[engpass(S)] : null;   /* Stau: Station pulsiert leicht rot */
    if (stz && sieht(stz.x0, stz.y0, stz.x1, stz.y1)) { c.fillStyle = 'rgba(224,69,58,' + (0.07 + 0.05 * Math.sin(zeit * 4)).toFixed(3) + ')'; c.fillRect(stz.x0, stz.y0, stz.b, stz.h); }
    wegeMalen(c);
    kofferMalen(c);
    brueckeMalen(c);
    gaesteMalen(c);
    if (auswahlT > 0 && zonenNach[auswahl]) { var za = zonenNach[auswahl], al = Math.min(1, auswahlT) * (0.6 + 0.4 * Math.sin(zeit * 8)); c.strokeStyle = 'rgba(255,196,40,' + al.toFixed(3) + ')'; c.lineWidth = px(4); rr(c, za.x0 + px(2), za.y0 + px(2), za.b - px(4), za.h - px(4), 0.5); c.stroke(); }
    for (i = 0; i < flugzeuge.length; i++) if (flugzeuge[i].z > 0.02) fliegerMalen(c, flugzeuge[i]);
    if (tz < 0.75) lichterMalen(c, (0.75 - tz) / 0.75);
    for (i = 0; i < funken.length; i++) { var f = funken[i]; c.globalAlpha = Math.max(0, 1 - f.t / 1.8); c.fillStyle = f.farbe; c.fillRect(f.x - f.r / 2, f.y - f.r / 3, f.r, f.r * 0.66); }
    c.globalAlpha = 1;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    popsMalen(c);
    schilderMalen(c);
    schneeMalen(c);
  }

  /* --- Boden: Gras, Wasser, Bäume --- */
  function bodenMalen(c, w) {
    c.fillStyle = w.gras2; c.globalAlpha = 0.6;
    for (var x = Math.floor(V.x0 / 16) * 16; x < V.x1; x += 16) c.fillRect(x, V.y0, 8, V.y1 - V.y0);
    c.globalAlpha = 1;
    if (w.wasser) {
      var yS = Y_STR1 + 0.6, yW = yS + (w.sand ? 3.4 : 1.6);
      if (w.sand) { c.fillStyle = w.sand; c.fillRect(V.x0, yS, V.x1 - V.x0, yW - yS + 0.2); }
      else { c.fillStyle = '#c9c2b4'; c.fillRect(V.x0, yS, V.x1 - V.x0, yW - yS + 0.1); }
      if (V.y1 > yW) {
        c.fillStyle = w.wasser; c.fillRect(V.x0, yW, V.x1 - V.x0, V.y1 - yW + 50);
        c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = Math.max(0.1, px(1.5)); c.beginPath();
        for (var wy = yW + 1.6; wy < Math.min(V.y1, WB.y1 + 40); wy += 2.6) {
          var ver = (wy * 3.7) % 7;
          for (var wx = Math.floor(V.x0 / 7) * 7 + ver; wx < V.x1; wx += 7) { var sx = wx + Math.sin(zeit * 0.7 + wy) * 0.5; c.moveTo(sx - 1, wy); c.quadraticCurveTo(sx, wy - 0.5, sx + 1, wy); }
        }
        c.stroke();
      }
    }
    for (var i = 0; i < deko.length; i++) { var d = deko[i]; if (d.x + 8 < V.x0 || d.x - 8 > V.x1 || d.y + 6 < V.y0 || d.y - 6 > V.y1) continue; dekoMalen(c, d, w); }
  }
  function dekoMalen(c, d, w) {
    var r = d.r, x = d.x, y = d.y;
    if (d.art === 'laub' || d.art === 'nadel') {
      c.fillStyle = 'rgba(30,50,40,.16)'; kreis(c, x + r * 0.35, y + r * 0.45, r); c.fill();
      c.fillStyle = w.baum[0]; kreis(c, x, y, r); c.fill();
      c.fillStyle = w.baum[1]; kreis(c, x - r * 0.25, y - r * 0.28, r * (d.art === 'nadel' ? 0.6 : 0.55)); c.fill();
      if (w.schnee) { c.fillStyle = '#ffffff'; kreis(c, x - r * 0.3, y - r * 0.32, r * 0.34); c.fill(); }
    } else if (d.art === 'palme') {
      c.fillStyle = 'rgba(30,50,40,.16)'; kreis(c, x + r * 0.4, y + r * 0.5, r * 0.9); c.fill();
      c.fillStyle = w.baum[0];
      for (var b = 0; b < 6; b++) { var a = b / 6 * Math.PI * 2 + d.f * 3; c.beginPath(); c.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.6, r * 0.2, a, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#8a6a3e'; kreis(c, x, y, r * 0.17); c.fill();
    } else if (d.art === 'kaktus') {
      c.fillStyle = 'rgba(80,60,30,.18)'; kreis(c, x + 0.3, y + 0.4, r * 0.6); c.fill();
      c.fillStyle = w.baum[0]; rr(c, x - r * 0.2, y - r * 0.6, r * 0.4, r * 1.2, r * 0.2); c.fill(); rr(c, x - r * 0.6, y - r * 0.15, r * 1.2, r * 0.32, r * 0.16); c.fill();
      c.fillStyle = w.baum[1]; kreis(c, x, y - r * 0.1, r * 0.12); c.fill();
    } else if (d.art === 'licht') {
      var gl = 0.35 + 0.25 * Math.sin(zeit * 2 + d.f * 9);
      c.fillStyle = 'rgba(69,214,255,' + (gl * 0.35).toFixed(3) + ')'; kreis(c, x, y, r * 1.3); c.fill();
      c.fillStyle = d.f > 0.5 ? w.baum[0] : w.baum[1]; kreis(c, x, y, r * 0.35); c.fill();
    } else if (d.art === 'haus') {
      var hw = r * 2, hh = d.h;
      c.fillStyle = 'rgba(30,40,60,.16)'; c.fillRect(x - r + 0.6, y - hh / 2 + 0.8, hw, hh);
      c.fillStyle = ['#d9d2c7', '#c9d3dd', '#e6d6c3', '#d3c8d9'][Math.floor(d.f * 4)]; c.fillRect(x - r, y - hh / 2, hw, hh);
      c.fillStyle = 'rgba(0,0,0,.07)'; c.fillRect(x - r, y - 0.15, hw, 0.3);
      c.fillStyle = 'rgba(120,140,170,.35)'; for (var q = x - r + 0.8; q < x + r - 0.8; q += 1.6) c.fillRect(q, y - hh / 2 + 0.6, 0.7, 0.5);
    } else if (d.art === 'fels') {
      c.fillStyle = 'rgba(40,40,50,.16)'; kreis(c, x + 0.4, y + 0.5, r); c.fill();
      c.fillStyle = '#b8b3a8'; c.beginPath(); c.moveTo(x - r, y + r * 0.3); c.lineTo(x - r * 0.4, y - r * 0.8); c.lineTo(x + r * 0.6, y - r * 0.6); c.lineTo(x + r, y + r * 0.4); c.lineTo(x + r * 0.1, y + r * 0.8); c.closePath(); c.fill();
      c.fillStyle = '#d2cdc2'; c.beginPath(); c.moveTo(x - r * 0.4, y - r * 0.8); c.lineTo(x + r * 0.6, y - r * 0.6); c.lineTo(x + r * 0.05, y); c.closePath(); c.fill();
    } else if (d.art === 'boot') {
      var bx = x + Math.sin(zeit * 0.15 + d.f * 6) * 3;
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(bx - 4.2, y); c.lineTo(bx - 7.5, y - 0.7); c.lineTo(bx - 7.5, y + 0.7); c.closePath(); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(bx + 2.2, y); c.quadraticCurveTo(bx + 1, y - 1, bx - 2, y - 0.9); c.lineTo(bx - 2, y + 0.9); c.quadraticCurveTo(bx + 1, y + 1, bx + 2.2, y); c.fill();
      c.fillStyle = d.f > 0.5 ? '#e0453a' : '#2a63d6'; c.fillRect(bx - 1.2, y - 0.45, 1.5, 0.9);
    }
  }

  /* --- Startbahn, Rollweg, Vorfeld --- */
  function flugfeldMalen(c) {
    var yR = L0.yRw, rb = L0.rwB, yT = L0.yTw, tb = L0.twB, x0 = WB.x0 + 4, x1 = WB.x1 - 4, x, i;
    if (sieht(x0, yR - rb / 2 - 1, x1, yR + rb / 2 + 1)) {
      c.fillStyle = '#4b5261'; c.fillRect(x0, yR - rb / 2, x1 - x0, rb);
      c.fillStyle = 'rgba(255,255,255,.88)';
      c.fillRect(x0 + 1, yR - rb / 2 + 0.45, x1 - x0 - 2, 0.2); c.fillRect(x0 + 1, yR + rb / 2 - 0.65, x1 - x0 - 2, 0.2);
      for (x = x0 + 16; x < x1 - 16; x += 7) if (x + 4 > V.x0 && x < V.x1) c.fillRect(x, yR - 0.14, 4, 0.28);
      for (var e = 0; e < 2; e++) {
        var xe = e ? x1 - 6.5 : x0 + 1.5, n = Math.max(4, Math.round(rb / 1.4));
        for (var t = 0; t < n; t++) { var yy = yR - rb / 2 + 1.1 + t * (rb - 2.2) / n; c.fillRect(xe, yy, 5, (rb - 2.2) / n * 0.55); }
        var xt = e ? x1 - 26 : x0 + 21; c.fillRect(xt, yR - rb / 4 - 0.5, 4, 0.9); c.fillRect(xt, yR + rb / 4 - 0.4, 4, 0.9);
      }
      if (s1 > 4) {
        c.save(); c.translate(x0 + 10, yR); c.rotate(Math.PI / 2); weltText(c, '09', 0, 0, 2.6, 'rgba(255,255,255,.88)'); c.restore();
        c.save(); c.translate(x1 - 10, yR); c.rotate(-Math.PI / 2); weltText(c, '27', 0, 0, 2.6, 'rgba(255,255,255,.88)'); c.restore();
      }
    }
    /* Verbindungen und Rollweg */
    c.fillStyle = '#5c6372';
    c.fillRect(L0.x0c - tb / 2, yT - tb / 2, L0.x1c - L0.x0c + tb, tb);
    c.fillRect(L0.x0c - tb / 2, yR, tb, yT - yR); c.fillRect(L0.x1c - tb / 2, yR, tb, yT - yR);
    c.strokeStyle = '#f2c94c'; c.lineWidth = Math.max(0.14, px(1.2));
    c.beginPath(); c.moveTo(L0.x0c, yR); c.lineTo(L0.x0c, yT - 4); c.quadraticCurveTo(L0.x0c, yT, L0.x0c + 4, yT); c.lineTo(L0.x1c - 4, yT); c.quadraticCurveTo(L0.x1c, yT, L0.x1c, yT - 4); c.lineTo(L0.x1c, yR); c.stroke();
    /* Haltelinie vor dem Gate (hier wartet ein Flieger, bis frei ist) */
    c.fillStyle = '#f2c94c'; c.fillRect(L0.halteX - FT.L / 2 - 1.2, yT - tb / 2 + 0.2, 0.18, tb - 0.4); c.fillRect(L0.halteX - FT.L / 2 - 0.8, yT - tb / 2 + 0.2, 0.18, tb - 0.4);
    /* Vorfeld */
    var A = L0.vorfeld;
    if (sieht(A.x0, A.y0, A.x1, A.y1)) {
      c.fillStyle = WE().neon ? '#3a4470' : '#d2d8df'; c.fillRect(A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0);
      c.strokeStyle = 'rgba(80,95,115,.11)'; c.lineWidth = px(1); c.beginPath();
      var xa = Math.max(A.x0, V.x0), xb = Math.min(A.x1, V.x1);
      for (x = Math.ceil(xa / 6) * 6; x < xb; x += 6) { c.moveTo(x, A.y0); c.lineTo(x, A.y1); }
      for (var y = Math.ceil(A.y0 / 6) * 6; y < A.y1; y += 6) { c.moveTo(xa, y); c.lineTo(xb, y); }
      c.stroke();
      /* Standplatz: gelbe Leitlinie, Haltebalken, rote Sicherheitslinie */
      var X = L0.standX;
      c.strokeStyle = '#f2c94c'; c.lineWidth = Math.max(0.14, px(1.2)); c.beginPath(); c.moveTo(X, yT); c.lineTo(X, L0.nase + 0.1); c.stroke();
      c.fillStyle = '#f2c94c'; c.fillRect(X - 1.3, L0.nase + 0.05, 2.6, 0.3);
      c.setLineDash([0.9, 0.6]); c.strokeStyle = 'rgba(214,64,52,.5)'; c.lineWidth = Math.max(0.1, px(1));
      c.strokeRect(X - FT.sp / 2 - 0.7, L0.nase - FT.L - 0.8, FT.sp + 1.4, FT.L + 0.8 + (-0.6 - L0.nase) + L0.nase + 0.2);
      c.setLineDash([]);
      if (s1 > 5) weltText(c, 'A1', X - FT.sp / 2 + 1.6, L0.nase - 1.2, 1.6, 'rgba(242,201,76,.95)');
      if (flTyp === 'propeller' && sieht(L0.fuss.x - 3, L0.tuer.y - 1, L0.tuer.x + 4, 0.5)) {   /* aufgemalter Fußweg zum Propellerflieger */
        c.fillStyle = 'rgba(255,255,255,.75)';
        var ax = L0.fuss.x, ay = -0.4, bx = L0.tuer.x + 2.1, by = L0.tuer.y, n2 = 6;
        for (i = 0; i < n2; i++) { var u = (i + 0.5) / n2, mx = ax + (bx - ax) * u, my = ay + (by - ay) * u; c.fillRect(mx - 0.75, my - 0.17, 1.5, 0.34); }
      }
    }
  }

  /* --- Straße und Gehweg --- */
  function strasseMalen(c) {
    if (!sieht(WB.x0 - 30, Y_GEHWEG - 1, WB.x1 + 30, Y_STR1 + 1)) return;
    var xa = V.x0, xb = V.x1, x;
    c.fillStyle = '#e8e2d6'; c.fillRect(landX0 - 3, Y_GEHWEG - 0.3, terminalX1 - landX0 + 6, Y_STR0 - Y_GEHWEG + 0.3);
    c.strokeStyle = 'rgba(0,0,0,.05)'; c.lineWidth = px(1); c.beginPath();
    for (x = Math.ceil(Math.max(xa, landX0 - 3) / 1.6) * 1.6; x < Math.min(xb, terminalX1 + 3); x += 1.6) { c.moveTo(x, Y_GEHWEG); c.lineTo(x, Y_STR0); }
    c.stroke();
    c.fillStyle = '#596170'; c.fillRect(xa, Y_STR0, xb - xa, Y_STR1 - Y_STR0);
    c.fillStyle = '#cbc4b6'; c.fillRect(xa, Y_STR0 - 0.2, xb - xa, 0.24); c.fillRect(xa, Y_STR1 - 0.04, xb - xa, 0.24);
    c.fillStyle = 'rgba(255,255,255,.85)';
    for (x = Math.floor(xa / 6) * 6; x < xb; x += 6) c.fillRect(x, (Y_STR0 + Y_STR1) / 2 - 0.08, 3, 0.16);
    /* Haltestelle mit Häuschen und Taxi-Platz */
    if (sieht(-3, Y_STR0, 16, Y_STR0 + 3.6)) {
      c.lineWidth = Math.max(0.1, px(1.2)); c.setLineDash([0.5, 0.4]);
      c.strokeStyle = 'rgba(255,214,80,.85)'; c.strokeRect(-2.4, Y_STR0 + 0.3, 12.0, 2.9);
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.strokeRect(10.0, Y_STR0 + 0.3, 5.4, 2.9); c.setLineDash([]);
      if (s1 > 6) { weltText(c, 'BUS', 3.6, Y_STR0 + 1.8, 1.4, 'rgba(255,214,80,.95)'); weltText(c, 'TAXI', 12.7, Y_STR0 + 1.8, 1.15, 'rgba(255,255,255,.9)'); }
      c.fillStyle = 'rgba(30,40,60,.15)'; c.fillRect(1.2, 20.3, 3.6, 1.6);
      c.fillStyle = '#5a7fbf'; rr(c, 1.0, 20.0, 3.6, 1.4, 0.2); c.fill(); c.fillStyle = '#b9d4f5'; c.fillRect(1.2, 20.2, 3.2, 0.5);
      c.fillStyle = '#2a63d6'; kreis(c, 5.3, 21.9, 0.28); c.fill();
    }
    /* Laternen */
    c.fillStyle = '#7c8696';
    for (x = Math.ceil(Math.max(xa, landX0) / 10) * 10; x < Math.min(xb, terminalX1); x += 10) { kreis(c, x + 0.5, Y_STR0 - 0.55, 0.18); c.fill(); }
  }

  /* --- Terminal mit allen Räumen --- */
  function terminalMalen(c) {
    var x0 = 0, x1 = terminalX1;
    if (!sieht(x0 - 1, -1.2, x1 + 1, T_TIEFE + 1)) return;
    c.fillStyle = 'rgba(30,45,70,.14)'; c.fillRect(x0 - 0.3, -1.2, x1 - x0 + 0.6, 1.2);
    c.fillStyle = '#f7f3ec'; c.fillRect(x0, 0, x1 - x0, T_TIEFE);
    /* Promenade mit hellen Fliesen und Pflanzen */
    c.fillStyle = '#efe8db'; c.fillRect(promX0, Y_PROM - 2, promX1 - promX0, 4);
    if (s1 > 7) { c.strokeStyle = 'rgba(160,140,110,.12)'; c.lineWidth = px(1); c.beginPath(); for (var t = Math.ceil(promX0); t < promX1; t += 2) { c.moveTo(t, Y_PROM - 2); c.lineTo(t, Y_PROM + 2); } c.stroke(); }
    for (var i = 0; i < zonen.length; i++) {
      var z = zonen[i]; if (z.art === 'land' || z.art === 'feld' || z.art === 'ankunft' || z.art === 'abflug') continue;
      if (!sieht(z.x0, z.y0, z.x1, z.y1)) continue;
      if (!lv(S, z.id)) { baustelleMalen(c, z); continue; }
      if (z.art === 'checkin') checkinMalen(c, z);
      else if (z.art === 'sicherheit') sicherheitMalen(c, z);
      else if (z.art === 'laden' || z.art === 'klein') ladenMalen(c, z);
      else if (z.art === 'gate') gateMalen(c, z);
    }
    for (var sx = promX0; sx < promX1 - 4; sx += 9) {   /* freie Plätze an der Promenade: Sitzecke */
      var hatN = false, hatS = false;
      for (var k3 = 0; k3 < zonen.length; k3++) { var zz = zonen[k3]; if ((zz.art === 'laden' || zz.art === 'klein') && Math.abs(zz.x0 - sx) < 0.1) { if (zz.nord) hatN = true; else hatS = true; } }
      if (!hatN && sieht(sx, 0, sx + 9, Y_PROM)) sitzecke(c, sx, 0, Math.min(sx + 9, promX1), Y_PROM - 2);
      if (!hatS && sieht(sx, Y_PROM, sx + 9, T_TIEFE)) sitzecke(c, sx, Y_PROM + 2, Math.min(sx + 9, promX1), T_TIEFE);
    }
    for (var px2 = promX0 + 9; px2 < promX1 - 0.5; px2 += 9) { pflanze(c, px2, Y_PROM - 1.55, 0.45); pflanze(c, px2, Y_PROM + 1.55, 0.45); }
    /* Wände: außen kräftig, Glasfront zum Vorfeld, Eingangstür zur Straße */
    c.strokeStyle = '#7d8aa0'; c.lineWidth = 0.34; c.strokeRect(x0, 0, x1 - x0, T_TIEFE);
    c.strokeStyle = '#9fd9f6'; c.lineWidth = 0.2; c.beginPath(); c.moveTo(x0 + 0.2, 0); c.lineTo(x1 - 0.2, 0); c.stroke();
    if (s1 > 6) { c.fillStyle = '#ffffff'; for (var m = x0 + 3; m < x1; m += 3) c.fillRect(m - 0.05, -0.12, 0.1, 0.24); }
    c.fillStyle = '#f7f3ec'; c.fillRect(6.5, T_TIEFE - 0.3, 3.0, 0.6);
    c.fillStyle = '#9fd9f6'; c.fillRect(6.5, T_TIEFE - 0.08, 1.2, 0.16); c.fillRect(8.3, T_TIEFE - 0.08, 1.2, 0.16);
    /* Innenwände zwischen den Bereichen (mit Durchgängen) */
    c.strokeStyle = '#b9c2cf'; c.lineWidth = 0.18; c.beginPath();
    c.moveTo(16, 0); c.lineTo(16, 3.5); c.moveTo(16, 5.2); c.lineTo(16, T_TIEFE);
    if (zonenNach.sicherheit) { c.moveTo(29, 0); c.lineTo(29, Y_PROM - 2.2); c.moveTo(29, Y_PROM + 2.2); c.lineTo(29, T_TIEFE); }
    c.moveTo(promX1, 0); c.lineTo(promX1, Y_PROM - 2.2); c.moveTo(promX1, Y_PROM + 2.2); c.lineTo(promX1, T_TIEFE);
    c.stroke();
  }
  function sitzecke(c, x0, y0, x1, y1) {   /* Bänke und Pflanzen, damit nichts leer wirkt */
    var b = x1 - x0, cy = (y0 + y1) / 2, bw = (b - 2.4) / 3;
    c.fillStyle = '#f0e9dc'; c.fillRect(x0, y0, b, y1 - y0);
    for (var r = 0; r < 2; r++) for (var i = 0; i < 3; i++) {
      var bx = x0 + 1.2 + i * bw + 0.2, by = cy - 1.25 + r * 1.9;
      c.fillStyle = 'rgba(25,35,60,.12)'; c.fillRect(bx + 0.08, by + 0.12, bw - 0.4, 0.7);
      c.fillStyle = '#7f92b0'; rr(c, bx, by, bw - 0.4, 0.7, 0.15); c.fill();
      c.fillStyle = '#a8b8d0'; c.fillRect(bx + 0.12, by + (r ? 0.42 : 0.1), bw - 0.64, 0.18);
    }
    pflanze(c, x0 + 0.9, y0 + 0.9, 0.5); pflanze(c, x1 - 0.9, y1 - 0.9, 0.5);
  }
  function pflanze(c, x, y, r) { c.fillStyle = '#c9b89b'; kreis(c, x, y, r * 1.1); c.fill(); c.fillStyle = '#4f9e5a'; kreis(c, x, y, r * 0.85); c.fill(); c.fillStyle = '#6fbf6c'; kreis(c, x - r * 0.25, y - r * 0.25, r * 0.45); c.fill(); }
  function personalMalen(c, x, y, farbe) {
    c.fillStyle = 'rgba(25,35,60,.2)'; kreis(c, x + 0.06, y + 0.09, 0.36); c.fill();
    c.fillStyle = farbe; kreis(c, x, y, 0.36); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = Math.max(0.06, px(1)); c.stroke();
    c.fillStyle = '#ffffff'; kreis(c, x, y - 0.06, 0.11); c.fill();
  }
  function seilMalen(c, stuecke, farbe) {   /* Absperrbänder mit Pfosten */
    c.lineCap = 'round'; c.strokeStyle = farbe || 'rgba(44,86,190,.85)'; c.lineWidth = Math.max(0.12, px(3)); c.beginPath();
    stuecke.forEach(function (s) { c.moveTo(s[0][0], s[0][1]); c.lineTo(s[1][0], s[1][1]); }); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = Math.max(0.03, px(0.8)); c.stroke(); c.lineCap = 'butt';
    if (s1 < 6) return;
    stuecke.forEach(function (s) {
      var dx = s[1][0] - s[0][0], dy = s[1][1] - s[0][1], l = Math.hypot(dx, dy), n = Math.max(1, Math.round(l / 2.4));
      for (var i = 0; i <= n; i++) { var x = s[0][0] + dx * i / n, y = s[0][1] + dy * i / n; c.fillStyle = 'rgba(25,35,60,.25)'; kreis(c, x + 0.05, y + 0.07, 0.24); c.fill(); c.fillStyle = '#7f8a9c'; kreis(c, x, y, 0.22); c.fill(); c.fillStyle = '#e4e8ee'; kreis(c, x, y, 0.1); c.fill(); }
    });
  }
  function checkinMalen(c, z) {
    var n = serverZahl('checkin'), farbe = S.linie.farbe, j;
    c.fillStyle = '#e2ecfa'; c.fillRect(z.x0, 0, z.b, T_TIEFE);
    /* Gepäckband hinter den Schaltern */
    c.fillStyle = '#58637a'; rr(c, z.x0 + 0.7, 0.45, z.b - 1.4, 0.66, 0.2); c.fill();
    if (s1 > 9) { c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = px(1); c.beginPath(); var o = (zeit * 1.5) % 0.5; for (var r = z.x0 + 1 - o; r < z.x1 - 0.8; r += 0.5) { c.moveTo(r, 0.5); c.lineTo(r, 1.06); } c.stroke(); }
    c.fillStyle = '#2c3342'; rr(c, z.x0 + 0.55, 0.35, 0.95, 0.86, 0.2); c.fill();
    for (j = 0; j < 6; j++) {
      var L = schalterLage(z, j), an = j < n;
      c.globalAlpha = an ? 1 : 0.32;
      c.fillStyle = 'rgba(30,40,60,.12)'; c.fillRect(L.x - 0.8, 2.15, 1.7, 0.8);
      c.fillStyle = '#ffffff'; rr(c, L.x - 0.85, 2.05, 1.7, 0.8, 0.16); c.fill(); c.strokeStyle = '#9aa8ba'; c.lineWidth = Math.max(0.05, px(1)); c.stroke();
      c.fillStyle = farbe; c.fillRect(L.x - 0.85, 2.72, 1.7, 0.13);
      c.fillStyle = '#2f3a4d'; rr(c, L.x - 0.32, 2.17, 0.64, 0.26, 0.06); c.fill();
      c.fillStyle = '#c3ccd8'; c.fillRect(L.x + 0.92, 2.15, 0.62, 0.6);
      c.globalAlpha = 1;
      if (an) personalMalen(c, L.px, L.py, dunkel(farbe, 0.15));
    }
    var a = z.x0 + 2.2, b = z.x0 + 13.8, m = z.qm || 1, yb = 5.7 + (m - 1) * 1.75 + 0.875;
    var st = [[[a + 0.9, 4.85], [b + 0.5, 4.85]], [[a - 0.5, 4.85], [a - 0.5, yb]], [[b + 0.5, 4.85], [b + 0.5, yb]]];
    for (var q = 0; q < m; q++) { var y = 5.7 + q * 1.75 + 0.875; st.push(q % 2 === 0 ? [[a - 0.5, y], [b - 0.9, y]] : [[a + 0.9, y], [b + 0.5, y]]); }
    seilMalen(c, st, engpass(S) === 'checkin' && durchsatz(S) > 0 ? 'rgba(224,69,58,.6)' : null);
  }
  function sicherheitMalen(c, z) {
    var n = serverZahl('sicherheit'), j;
    c.fillStyle = '#e6e9f2'; c.fillRect(z.x0, 0, z.b, T_TIEFE);
    c.fillStyle = '#d9dfea'; c.fillRect(z.x0 + 4.6, 0, 8.4, T_TIEFE);
    for (j = 0; j < 6; j++) {
      var y = spurY(j), an = j < n, x = z.x0;
      c.globalAlpha = an ? 1 : 0.26;
      c.fillStyle = '#58637a'; rr(c, x + 4.7, y - 1.2, 6.6, 0.72, 0.16); c.fill();
      if (an && s1 > 8) { c.fillStyle = '#c9d2de'; for (var t = 0; t < 3; t++) { var u = (zeit * 0.9 + t * 2.2 + j * 0.7) % 6.6; c.fillRect(x + 4.75 + u, y - 1.1, 0.55, 0.52); } }
      c.fillStyle = 'rgba(30,40,60,.15)'; c.fillRect(x + 6.45, y - 1.38, 2.1, 1.3);
      c.fillStyle = '#8b98ad'; rr(c, x + 6.3, y - 1.5, 2.1, 1.3, 0.25); c.fill();
      c.fillStyle = '#5c6880'; rr(c, x + 6.6, y - 1.3, 1.5, 0.9, 0.15); c.fill();
      c.fillStyle = '#9aa6b8'; rr(c, x + 9.1, y - 0.7, 0.42, 1.4, 0.12); c.fill(); c.fillStyle = '#eef2f7'; c.fillRect(x + 9.2, y - 0.48, 0.22, 0.96);
      c.globalAlpha = 1;
      if (an) personalMalen(c, x + 9.3, y + 0.95, '#2d4370');
    }
    var x0 = z.x0, rot = engpass(S) === 'sicherheit' && durchsatz(S) > 0 ? 'rgba(224,69,58,.6)' : null;
    var m = z.qm || 1, st = [[[x0 + 4.8, 0.9], [x0 + 4.8, 8.8]], [[x0 + 4.8, 10.2], [x0 + 4.8, 18.2]], [[x0 + 3.4, 10.2], [x0 + 4.8, 10.2]]];
    if (m === 1) st.push([[x0 + 3.4, 0.9], [x0 + 3.4, 10.2]]);
    else {
      st.push([[x0 + 3.4, 2.1], [x0 + 3.4, 18.2]], [[x0 + 2.0, 0.9], [x0 + 4.8, 0.9]]);
      if (m === 2) st.push([[x0 + 2.0, 0.9], [x0 + 2.0, 18.2]]);
      else st.push([[x0 + 2.0, 0.9], [x0 + 2.0, 16.9]], [[x0 + 0.6, 5.3], [x0 + 0.6, 18.2]], [[x0 + 0.6, 18.2], [x0 + 3.4, 18.2]]);
    }
    seilMalen(c, st, rot);
  }
  function ladenMalen(c, z) {
    var D = ST[z.id], f = D.farbe || '#6b7a8f', n = z.nord, yF = n ? z.y1 : z.y0, yW = n ? z.y0 : z.y1, klo = z.id === 'toiletten', i;
    c.fillStyle = klo ? '#dfeef6' : hell(f, 0.83); c.fillRect(z.x0, z.y0, z.b, z.h);
    if (klo) {
      c.strokeStyle = 'rgba(80,120,140,.12)'; c.lineWidth = px(1); c.beginPath();
      for (var tx = z.x0 + 0.8; tx < z.x1; tx += 0.8) { c.moveTo(tx, z.y0); c.lineTo(tx, z.y1); } c.stroke();
      for (i = 0; i < 3; i++) { var L = schalterLage(z, i), ky = n ? 0.25 : T_TIEFE - 2.75; c.fillStyle = '#ffffff'; c.fillRect(L.x - 1.15, ky, 2.3, 2.5); c.strokeStyle = '#9fb3c4'; c.lineWidth = Math.max(0.05, px(1)); c.strokeRect(L.x - 1.15, ky, 2.3, 2.5); c.fillStyle = '#d9e3ec'; kreis(c, L.x, n ? 0.85 : T_TIEFE - 0.85, 0.35); c.fill(); }
      c.fillStyle = '#ffffff'; rr(c, z.x0 + 0.6, n ? 4.2 : T_TIEFE - 5.0, 1.0, 0.8, 0.2); c.fill(); rr(c, z.x1 - 1.6, n ? 4.2 : T_TIEFE - 5.0, 1.0, 0.8, 0.2); c.fill();
    } else {
      var ty = n ? 1.45 : T_TIEFE - 2.2;
      c.fillStyle = 'rgba(30,40,60,.1)'; c.fillRect(z.x0 + 1.05, ty + 0.1, z.b - 2, 0.75);
      c.fillStyle = '#ffffff'; rr(c, z.x0 + 1, ty, z.b - 2, 0.75, 0.2); c.fill();
      c.fillStyle = f; c.fillRect(z.x0 + 1, n ? ty + 0.62 : ty, z.b - 2, 0.13);
      ladenDeko(c, z, D, f);
      var m = serverZahl(z.id); for (i = 0; i < m; i++) { var L2 = schalterLage(z, i); personalMalen(c, L2.px, L2.py, dunkel(f, 0.2)); }
    }
    c.strokeStyle = '#a5dcf7'; c.lineWidth = 0.18; c.beginPath(); c.moveTo(z.x0 + 0.2, yF); c.lineTo(z.cx - 1.1, yF); c.moveTo(z.cx + 1.1, yF); c.lineTo(z.x1 - 0.2, yF); c.stroke();
    c.strokeStyle = '#c3cad5'; c.lineWidth = 0.14; c.beginPath(); c.moveTo(z.x0, yW); c.lineTo(z.x0, yF); c.moveTo(z.x1, yW); c.lineTo(z.x1, yF); c.stroke();
    c.fillStyle = klo ? '#3c8fb8' : f; rr(c, z.cx - 1.9, n ? yF - 0.62 : yF + 0.1, 3.8, 0.52, 0.2); c.fill();
  }
  function ladenDeko(c, z, D, f) {
    var art = LADENDEKO[z.id] || 'regale', n = z.nord, y1 = n ? 4.0 : T_TIEFE - 4.0, y2 = n ? 6.0 : T_TIEFE - 6.0, xs = [z.x0 + 1.6, z.x1 - 1.6], i, j;
    if (art === 'tische') {
      xs.forEach(function (x) { [y1, y2].forEach(function (y) {
        c.fillStyle = hell(f, 0.55); for (var s = 0; s < 3; s++) { var a = s / 3 * Math.PI * 2 + 0.5; kreis(c, x + Math.cos(a) * 0.62, y + Math.sin(a) * 0.62, 0.2); c.fill(); }
        c.fillStyle = '#ffffff'; kreis(c, x, y, 0.42); c.fill(); c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = Math.max(0.04, px(1)); c.stroke();
      }); });
    } else if (art === 'sofas') {
      xs.forEach(function (x) { [y1, y2].forEach(function (y) { c.fillStyle = '#b8860b'; rr(c, x - 0.9, y - 0.4, 1.8, 0.8, 0.3); c.fill(); c.fillStyle = '#e8c77a'; rr(c, x - 0.7, y - 0.25, 1.4, 0.5, 0.2); c.fill(); }); });
    } else if (art === 'spiel') {
      var bunt = ['#ff6b6b', '#ffd93d', '#6bcB77', '#4d96ff', '#c77dff'];
      for (i = 0; i < 7; i++) { c.fillStyle = bunt[i % 5]; kreis(c, z.x0 + 1.4 + (i * 1.9) % (z.b - 2.4), (n ? 3.6 : T_TIEFE - 6.4) + (i * 1.3) % 2.8, 0.35 + (i % 3) * 0.12); c.fill(); }
      c.fillStyle = '#ff8a1a'; rr(c, z.x1 - 2.6, n ? 4.0 : T_TIEFE - 6.0, 1.4, 2.0, 0.5); c.fill();
    } else if (art === 'sessel') {
      for (i = 0; i < 4; i++) { var sx = z.x0 + 1.3 + i * 2.1; c.fillStyle = '#5b4a8a'; rr(c, sx - 0.45, y1 - 0.55, 0.9, 1.3, 0.35); c.fill(); c.fillStyle = '#9b8cd6'; rr(c, sx - 0.3, y1 - 0.35, 0.6, 0.8, 0.25); c.fill(); }
    } else {
      for (i = 0; i < 2; i++) {
        var rx = xs[i] - 0.35;
        c.fillStyle = '#ffffff'; rr(c, rx, n ? 3.0 : T_TIEFE - 6.6, 0.7, 3.6, 0.12); c.fill(); c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = Math.max(0.04, px(1)); c.stroke();
        for (j = 0; j < 5; j++) { c.fillStyle = j % 2 ? f : hell(f, 0.45); c.fillRect(rx + 0.12, (n ? 3.15 : T_TIEFE - 6.45) + j * 0.68, 0.46, 0.5); }
      }
      c.fillStyle = '#ffffff'; rr(c, z.cx - 0.9 + 2.2, y2 - 0.5, 1.8, 1.0, 0.2); c.fill();
    }
    if (s1 > 15 && D.ware) for (i = 0; i < 3; i++) emoWelt(c, D.ware[i], z.x0 + 2.2 + i * 2.3, n ? 1.8 : T_TIEFE - 1.8, 0.55);
  }
  function gateMalen(c, z) {
    var farbe = S.linie.farbe, n = gateSitzZahl(), i;
    c.fillStyle = '#e1eefc'; c.fillRect(z.x0, 0, z.b, T_TIEFE);
    c.fillStyle = '#d0e0f5'; rr(c, z.x0 + 3.8, 5.7, 8.8, 7.6, 0.7); c.fill();
    for (i = 0; i < n && i < sitzPlaetze.length; i++) {
      var P = sitzPlaetze[i];
      c.fillStyle = '#2a4f8f'; rr(c, P.x - 0.38, P.y - 0.34, 0.76, 0.68, 0.14); c.fill();
      c.fillStyle = '#3d68b0'; c.fillRect(P.x - 0.38, P.blick < 0 ? P.y + 0.16 : P.y - 0.34, 0.76, 0.18);
    }
    var T2 = L0.tisch;
    c.fillStyle = 'rgba(30,40,60,.12)'; c.fillRect(T2.x - 1.25, T2.y - 0.3, 2.6, 0.85);
    c.fillStyle = '#ffffff'; rr(c, T2.x - 1.3, T2.y - 0.4, 2.6, 0.82, 0.2); c.fill(); c.strokeStyle = '#9aa8ba'; c.lineWidth = Math.max(0.05, px(1)); c.stroke();
    c.fillStyle = farbe; c.fillRect(T2.x - 1.3, T2.y + 0.29, 2.6, 0.13);
    personalMalen(c, T2.x - 0.55, T2.y - 1.0, dunkel(farbe, 0.15)); personalMalen(c, T2.x + 0.55, T2.y - 1.0, dunkel(farbe, 0.15));
    c.fillStyle = '#1f2c4f'; rr(c, T2.x - 3.4, 0.5, 1.9, 1.1, 0.15); c.fill();
    if (s1 > 9 && flieger) { weltText(c, flieger.ziel, T2.x - 2.45, 1.05, 0.42, '#ffd56b', 800); }
    if (s1 > 5) weltText(c, 'A1', z.x1 - 2.4, 7.0, 1.5, hell('#2a63d6', 0.55), 900);
    pflanze(c, z.x1 - 1.2, 1.4, 0.55); pflanze(c, z.x1 - 1.2, T_TIEFE - 1.4, 0.55); pflanze(c, z.x0 + 1.4, T_TIEFE - 1.4, 0.5);
    c.fillStyle = '#7d8aa0'; c.fillRect(L0.fuss.x - 0.75, -0.17, 1.5, 0.34);
  }
  function baustelleMalen(c, z) {
    var bi = bauIndex(S), naechst = bi >= 0 && F.st[bi] === z.id, aussen = z.art === 'feld' || z.art === 'land';
    c.fillStyle = aussen ? 'rgba(236,238,242,.75)' : '#eceef2'; c.fillRect(z.x0, z.y0, z.b, z.h);
    c.save(); c.beginPath(); c.rect(z.x0, z.y0, z.b, z.h); c.clip();
    c.strokeStyle = 'rgba(120,130,150,.13)'; c.lineWidth = 0.22; c.beginPath();
    for (var d = z.x0 - z.h; d < z.x1; d += 1.4) { c.moveTo(d, z.y1); c.lineTo(d + z.h, z.y0); }
    c.stroke(); c.restore();
    var puls = naechst ? 0.6 + 0.4 * Math.sin(zeit * 4) : 1;
    c.setLineDash([0.6, 0.45]); c.strokeStyle = naechst ? 'rgba(224,160,30,' + puls.toFixed(3) + ')' : '#a9b3c4'; c.lineWidth = naechst ? Math.max(0.2, px(2.5)) : Math.max(0.1, px(1.2));
    c.strokeRect(z.x0 + 0.3, z.y0 + 0.3, z.b - 0.6, z.h - 0.6); c.setLineDash([]);
    c.globalAlpha = naechst ? 0.6 : 0.3; emoWelt(c, ST[z.id].sym, z.cx, z.cy, Math.min(3, z.h * 0.35)); c.globalAlpha = 1;
    if (s1 > 6) for (var k2 = 0; k2 < 3; k2++) { var kx = z.x0 + 1.2 + k2 * 0.9, ky = z.y1 - 1.0; c.fillStyle = '#ff8a1a'; c.beginPath(); c.moveTo(kx, ky - 0.4); c.lineTo(kx + 0.3, ky + 0.25); c.lineTo(kx - 0.3, ky + 0.25); c.closePath(); c.fill(); }
  }

  /* --- Landseite und Vorfeld-Extras --- */
  function aussenMalen(c, z) {
    if (!lv(S, z.id)) { baustelleMalen(c, z); return; }
    var x0 = z.x0, y0 = z.y0, x1 = z.x1, y1 = z.y1, cx = z.cx, cy = z.cy, i, j;
    c.fillStyle = 'rgba(30,45,70,.16)'; c.fillRect(x0 + 0.6, y0 + 0.8, z.b, z.h);
    switch (z.id) {
      case 'parkhaus':
        c.fillStyle = '#c4c9d1'; c.fillRect(x0, y0, z.b, z.h); c.fillStyle = '#b3b9c3'; c.fillRect(x0 + 0.5, y0 + 0.5, z.b - 1, z.h - 1);
        c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(0.06, px(1)); c.beginPath();
        for (i = 0; i < 2; i++) for (j = 0; j <= 6; j++) { var lx = x0 + 1.2 + j * 2.0, ly = y0 + 1.5 + i * 9; c.moveTo(lx, ly); c.lineTo(lx, ly + 4.5); }
        c.stroke();
        var R2 = zufall(99);
        for (i = 0; i < 2; i++) for (j = 0; j < 6; j++) if (R2() < 0.7) fahrzeugMalen(c, 'auto', x0 + 2.2 + j * 2.0, y0 + 3.75 + i * 9, Math.PI / 2 * (i ? -1 : 1), AUTOFARBEN[Math.floor(R2() * AUTOFARBEN.length)]);
        c.fillStyle = '#8f97a3'; c.fillRect(x1 - 2.2, y1 - 2.4, 1.6, 2.4);
        break;
      case 'bahn':
        c.fillStyle = '#cfc8bb'; c.fillRect(x0, y0, z.b, z.h);
        c.fillStyle = '#7b6a58'; c.fillRect(x0, y0 + 2.2, z.b, 2.6);
        c.strokeStyle = '#9aa1aa'; c.lineWidth = 0.12; c.beginPath(); c.moveTo(x0, y0 + 2.9); c.lineTo(x1, y0 + 2.9); c.moveTo(x0, y0 + 4.1); c.lineTo(x1, y0 + 4.1); c.stroke();
        c.fillStyle = '#e8e2d6'; c.fillRect(x0 + 0.5, y0 + 5.2, z.b - 1, 4.2); c.fillStyle = '#f2c94c'; c.fillRect(x0 + 0.5, y0 + 5.2, z.b - 1, 0.18);
        c.fillStyle = 'rgba(90,127,191,.55)'; c.fillRect(x0 + 1.5, y0 + 6.2, z.b - 3, 2.2);
        if (zug.zust !== 'weg') {
          c.save(); c.beginPath(); c.rect(x0, y0, z.b, z.h); c.clip();
          for (i = 0; i < 3; i++) { var wx = zug.x + i * 4.3; c.fillStyle = '#d9372b'; rr(c, wx, y0 + 2.4, 4.1, 2.2, 0.5); c.fill(); c.fillStyle = '#f4f5f7'; c.fillRect(wx + 0.3, y0 + 2.9, 3.5, 1.2); }
          c.restore();
        }
        c.fillStyle = '#2b2f36'; c.fillRect(x0 - 0.2, y0 + 1.9, 0.5, 3.2); c.fillRect(x1 - 0.3, y0 + 1.9, 0.5, 3.2);
        c.fillStyle = '#e6e1d5'; c.fillRect(x0 + 2, y0 + 10.5, z.b - 4, z.h - 11);
        break;
      case 'hotel':
        c.fillStyle = '#efe6d6'; c.fillRect(x0, y0, z.b, 9); c.fillStyle = '#e2d6c0'; c.fillRect(x0 + 0.6, y0 + 0.6, z.b - 1.2, 7.8);
        c.fillStyle = 'rgba(255,255,255,.5)'; for (i = 0; i < 5; i++) c.fillRect(x0 + 1.2 + i * 2.5, y0 + 1.2, 1.6, 6.6);
        c.fillStyle = '#9ed3a0'; c.fillRect(x0, y0 + 9.5, z.b, z.h - 9.5);
        c.fillStyle = '#ffffff'; rr(c, x0 + 2, y0 + 11, z.b - 4, 4.6, 0.6); c.fill();
        c.fillStyle = '#56c6ea'; rr(c, x0 + 2.4, y0 + 11.4, z.b - 4.8, 3.8, 0.5); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = Math.max(0.06, px(1)); c.beginPath(); for (i = 0; i < 4; i++) { var wv = x0 + 3.5 + i * 2.3 + Math.sin(zeit + i) * 0.3; c.moveTo(wv, y0 + 13); c.lineTo(wv + 0.8, y0 + 13.3); } c.stroke();
        for (i = 0; i < 3; i++) { c.fillStyle = ['#ff6b6b', '#ffd93d', '#4d96ff'][i]; kreis(c, x0 + 3 + i * 4, y0 + 16.6, 0.75); c.fill(); }
        break;
      case 'gepaeck':
        c.fillStyle = '#b7c3d3'; c.fillRect(x0, y0, z.b, z.h); c.fillStyle = '#a5b2c4'; c.fillRect(x0 + 0.4, y0 + 0.4, z.b - 0.8, z.h - 0.8);
        c.strokeStyle = '#58637a'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(x0 + 1.0, y1); c.lineTo(x0 + 1.0, y0 + 2); c.lineTo(x1 - 1.5, y0 + 2); c.moveTo(x0 + 2.5, y0 + 4.5); c.lineTo(x1 - 1.5, y0 + 4.5); c.stroke();
        var R3 = zufall(7); for (i = 0; i < 9; i++) { c.fillStyle = KOFFERFARBEN[i % KOFFERFARBEN.length]; var kx = x0 + 2 + ((i * 1.13 + zeit * 0.8) % (z.b - 3.5)); c.fillRect(kx, y0 + (i % 2 ? 1.8 : 4.3), 0.45, 0.35); }
        fahrzeugMalen(c, 'gepaeck', x0 + 4, y1 - 2.2, 0, '#e8eef5'); fahrzeugMalen(c, 'gepaeck', x0 + 9, y1 - 2.2, 0, '#e8eef5');
        break;
      case 'tower':
        c.fillStyle = '#c7cfdb'; c.fillRect(x0 + 0.5, y1 - 4.5, z.b - 1, 4); c.fillStyle = '#b5bfcd'; c.fillRect(x0 + 1, y1 - 4, z.b - 2, 3);
        c.fillStyle = 'rgba(30,45,70,.22)'; kreis(c, cx + 1.0, cy - 0.6, 2.3); c.fill();
        c.fillStyle = '#e8edf3'; kreis(c, cx, cy - 1.5, 2.3); c.fill();
        c.fillStyle = '#6fc7ef'; kreis(c, cx, cy - 1.5, 1.8); c.fill();
        c.fillStyle = '#9aa6b8'; kreis(c, cx, cy - 1.5, 1.25); c.fill();
        c.strokeStyle = '#ffffff'; c.lineWidth = 0.18; c.beginPath(); var ra = zeit * 1.6; c.moveTo(cx - Math.cos(ra) * 0.9, cy - 1.5 - Math.sin(ra) * 0.9); c.lineTo(cx + Math.cos(ra) * 0.9, cy - 1.5 + Math.sin(ra) * 0.9); c.stroke();
        c.fillStyle = '#e0453a'; kreis(c, cx, cy - 1.5, 0.18); c.fill();
        break;
      case 'tank':
        c.fillStyle = '#c2c8cf'; c.fillRect(x0, y0, z.b, z.h);
        for (i = 0; i < 3; i++) { var tx = x0 + 2.2 + i * 3.4, ty2 = y0 + 3; c.fillStyle = 'rgba(30,45,70,.2)'; kreis(c, tx + 0.5, ty2 + 0.6, 1.6); c.fill(); c.fillStyle = '#f4f6f9'; kreis(c, tx, ty2, 1.6); c.fill(); c.strokeStyle = '#a3adbb'; c.lineWidth = Math.max(0.06, px(1)); c.stroke(); kreis(c, tx, ty2, 1.0); c.stroke(); }
        fahrzeugMalen(c, 'tank', cx, y1 - 2.0, 0, '#e0453a');
        break;
      case 'catering':
        c.fillStyle = '#e9e1d2'; c.fillRect(x0, y0, z.b, 5.4); c.fillStyle = '#ddd2bf'; c.fillRect(x0 + 0.4, y0 + 0.4, z.b - 0.8, 4.6);
        c.fillStyle = '#c2c8cf'; c.fillRect(x0, y0 + 5.4, z.b, z.h - 5.4);
        fahrzeugMalen(c, 'catering', x0 + 3.5, y1 - 1.8, 0, S.linie.farbe); fahrzeugMalen(c, 'catering', x0 + 8, y1 - 1.8, 0, S.linie.farbe);
        break;
      case 'terrasse':
        c.fillStyle = '#c79a62'; c.fillRect(x0, y0 + 2, z.b, z.h - 2);
        c.strokeStyle = 'rgba(90,60,30,.25)'; c.lineWidth = Math.max(0.05, px(1)); c.beginPath(); for (var bq = x0 + 0.5; bq < x1; bq += 0.5) { c.moveTo(bq, y0 + 2); c.lineTo(bq, y1); } c.stroke();
        c.strokeStyle = '#6b4a2b'; c.lineWidth = 0.16; c.strokeRect(x0 + 0.1, y0 + 2.1, z.b - 0.2, z.h - 2.2);
        for (i = 0; i < 7; i++) { var bxx = x0 + 1.2 + i * 1.45, byy = y0 + 2.9 + Math.sin(zeit * 1.3 + i * 2) * 0.12; c.fillStyle = PASSFARBEN[i % PASSFARBEN.length]; kreis(c, bxx, byy, 0.34); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(0.05, px(1)); c.stroke(); }
        c.fillStyle = '#8b6b48'; for (i = 0; i < 3; i++) rr(c, x0 + 1.5 + i * 3.4, y1 - 2.2, 2.2, 0.6, 0.15), c.fill();
        break;
      case 'feuerwehr':
        c.fillStyle = '#d9372b'; c.fillRect(x0, y0, z.b, 5.5); c.fillStyle = '#c22f24'; for (i = 0; i < 5; i++) c.fillRect(x0 + 0.4 + i * 2.15, y0 + 0.4, 1.8, 4.7);
        c.fillStyle = '#c2c8cf'; c.fillRect(x0, y0 + 5.5, z.b, z.h - 5.5);
        fahrzeugMalen(c, 'feuer', x0 + 3, y1 - 1.8, -Math.PI / 2, '#d9372b'); fahrzeugMalen(c, 'feuer', x0 + 8, y1 - 1.8, -Math.PI / 2, '#d9372b');
        break;
      case 'enteisung':
        c.fillStyle = '#9aa4b2'; c.fillRect(x0, y0, z.b, z.h);
        c.strokeStyle = 'rgba(70,180,200,.6)'; c.lineWidth = 0.2; kreis(c, cx, cy, 3.2); c.stroke(); kreis(c, cx, cy, 1.6); c.stroke();
        fahrzeugMalen(c, 'enteiser', x0 + 2.5, cy, -Math.PI / 2, '#f08a24'); fahrzeugMalen(c, 'enteiser', x1 - 2.5, cy, -Math.PI / 2, '#f08a24');
        break;
    }
  }

  /* --- Fahrzeuge von oben --- */
  function fahrzeugMalen(c, art, x, y, a, farbe) {
    var L = 4.3, B = 1.85;
    if (art === 'bus') { L = 11.5; B = 2.5; } else if (art === 'tank') { L = 8; B = 2.5; } else if (art === 'catering') { L = 7; B = 2.5; } else if (art === 'feuer') { L = 9; B = 2.6; }
    else if (art === 'gepaeck') { L = 7.6; B = 1.4; } else if (art === 'schlepper') { L = 4.2; B = 2.3; } else if (art === 'treppe') { L = 6; B = 2.0; } else if (art === 'enteiser') { L = 7; B = 2.5; }
    c.save(); c.translate(x + 0.22, y + 0.32); c.rotate(a); c.fillStyle = 'rgba(25,35,55,.2)'; rr(c, -L / 2, -B / 2, L, B, 0.45); c.fill(); c.restore();
    c.save(); c.translate(x, y); c.rotate(a);
    if (art === 'auto' || art === 'taxi') {
      var f = art === 'taxi' ? '#f6c419' : farbe;
      c.fillStyle = f; rr(c, -L / 2, -B / 2, L, B, 0.55); c.fill();
      c.fillStyle = '#2b3445'; rr(c, L * 0.08, -B * 0.4, L * 0.2, B * 0.8, 0.2); c.fill(); rr(c, -L * 0.4, -B * 0.37, L * 0.13, B * 0.74, 0.18); c.fill();
      c.fillStyle = 'rgba(255,255,255,.22)'; rr(c, -L * 0.24, -B * 0.36, L * 0.3, B * 0.72, 0.2); c.fill();
      if (art === 'taxi') { c.fillStyle = '#ffffff'; c.fillRect(-0.3, -0.45, 0.6, 0.9); }
      c.fillStyle = '#fff6c4'; c.fillRect(L / 2 - 0.15, -B / 2 + 0.2, 0.12, 0.35); c.fillRect(L / 2 - 0.15, B / 2 - 0.55, 0.12, 0.35);
    } else if (art === 'bus') {
      c.fillStyle = '#f4f6f9'; rr(c, -L / 2, -B / 2, L, B, 0.5); c.fill(); c.strokeStyle = '#a7b2c2'; c.lineWidth = 0.06; c.stroke();
      c.fillStyle = '#2b3445'; c.fillRect(-L / 2 + 0.6, -B / 2 + 0.05, L - 1.6, 0.28); c.fillRect(-L / 2 + 0.6, B / 2 - 0.33, L - 1.6, 0.28); rr(c, L / 2 - 0.7, -B / 2 + 0.25, 0.45, B - 0.5, 0.15); c.fill();
      c.fillStyle = farbe; c.fillRect(-L / 2 + 0.6, -0.2, L - 2.0, 0.4);
      c.fillStyle = '#cfd6df'; c.fillRect(-L * 0.25, -0.6, 2.2, 1.2); c.fillRect(L * 0.1, -0.6, 1.6, 1.2);
    } else if (art === 'schlepper') {
      c.fillStyle = '#f2c230'; rr(c, -L / 2, -B / 2, L, B, 0.4); c.fill(); c.fillStyle = '#3a3f4a'; rr(c, -L * 0.3, -B * 0.35, L * 0.35, B * 0.7, 0.2); c.fill();
    } else if (art === 'gepaeck') {
      c.fillStyle = '#e8eef5'; rr(c, L / 2 - 2.2, -0.7, 2.2, 1.4, 0.35); c.fill(); c.fillStyle = '#3a3f4a'; rr(c, L / 2 - 1.3, -0.5, 0.8, 1.0, 0.15); c.fill();
      for (var w = 0; w < 2; w++) {
        var wx = L / 2 - 2.6 - (w + 1) * 2.55; c.fillStyle = '#c8d1dc'; rr(c, wx, -0.7, 2.3, 1.4, 0.2); c.fill();
        for (var b = 0; b < 3; b++) { c.fillStyle = KOFFERFARBEN[(w * 3 + b) % KOFFERFARBEN.length]; c.fillRect(wx + 0.2 + b * 0.68, -0.4, 0.5, 0.8); }
      }
    } else if (art === 'tank') {
      c.fillStyle = '#e6ebf1'; rr(c, L / 2 - 2.0, -B / 2, 2.0, B, 0.4); c.fill(); c.fillStyle = '#2b3445'; c.fillRect(L / 2 - 0.8, -B / 2 + 0.3, 0.4, B - 0.6);
      c.fillStyle = '#f4f6f9'; rr(c, -L / 2, -B / 2 + 0.1, L - 2.2, B - 0.2, 1.0); c.fill(); c.fillStyle = farbe; c.fillRect(-L / 2 + 0.5, -0.12, L - 3.2, 0.24);
    } else if (art === 'catering') {
      c.fillStyle = '#e6ebf1'; rr(c, L / 2 - 1.8, -B / 2, 1.8, B, 0.4); c.fill(); c.fillStyle = '#2b3445'; c.fillRect(L / 2 - 0.7, -B / 2 + 0.3, 0.35, B - 0.6);
      c.fillStyle = '#ffffff'; rr(c, -L / 2, -B / 2, L - 2.0, B, 0.2); c.fill(); c.strokeStyle = '#a7b2c2'; c.lineWidth = 0.06; c.stroke(); c.fillStyle = farbe; c.fillRect(-L / 2 + 0.3, -B / 2 + 0.3, L - 2.6, 0.3);
    } else if (art === 'treppe') {
      c.fillStyle = '#f2f4f7'; rr(c, -L / 2, -B / 2, L, B, 0.35); c.fill(); c.fillStyle = '#2b3445'; c.fillRect(L / 2 - 1.0, -B / 2 + 0.25, 0.4, B - 0.5);
      c.fillStyle = '#9aa6b8'; c.fillRect(-L / 2 + 0.5, -B / 2 - 1.3, 2.6, 1.5); c.strokeStyle = '#6b778a'; c.lineWidth = 0.06; c.beginPath(); for (var t = 0; t < 6; t++) { var tx = -L / 2 + 0.7 + t * 0.4; c.moveTo(tx, -B / 2 - 1.3); c.lineTo(tx, -B / 2 + 0.2); } c.stroke();
    } else if (art === 'feuer') {
      c.fillStyle = '#d9372b'; rr(c, -L / 2, -B / 2, L, B, 0.45); c.fill(); c.fillStyle = '#ffffff'; c.fillRect(-L / 2 + 0.5, -0.12, L - 1.5, 0.24);
      c.fillStyle = '#2b3445'; c.fillRect(L / 2 - 1.0, -B / 2 + 0.3, 0.4, B - 0.6);
      c.fillStyle = Math.sin(zeit * 10) > 0 ? '#3b82f6' : '#93c5fd'; c.fillRect(L / 2 - 1.6, -0.6, 0.35, 1.2);
    } else if (art === 'enteiser') {
      c.fillStyle = farbe; rr(c, -L / 2, -B / 2, L, B, 0.4); c.fill(); c.fillStyle = '#2b3445'; c.fillRect(L / 2 - 1.0, -B / 2 + 0.3, 0.4, B - 0.6);
      c.strokeStyle = '#7d8aa0'; c.lineWidth = 0.35; c.beginPath(); c.moveTo(-L / 2 + 1, 0); c.lineTo(L / 2 - 1.5, -B * 0.9); c.stroke();
    }
    c.restore();
  }
  function dienstFzMalen(c) {
    for (var i = 0; i < dienstFz.length; i++) {
      var v = dienstFz[i]; if (v.extra && !lv(S, v.extra)) continue;
      if (!sieht(v.x - 6, v.y - 6, v.x + 6, v.y + 6)) continue;
      fahrzeugMalen(c, v.art, v.x, v.y, v.a, v.art === 'tank' ? '#e0453a' : S.linie.farbe);
    }
    var zieht = null; for (i = 0; i < flugzeuge.length; i++) if (flugzeuge[i].zust === 'schiebt' || flugzeuge[i].zust === 'pause') zieht = flugzeuge[i];
    if (zieht) { var T = FLT[zieht.typ], d = T.L / 2 + 2.4 + (zieht.zust === 'pause' ? Math.min(2.5, zieht.t * 2.5) : 0); fahrzeugMalen(c, 'schlepper', zieht.x + Math.cos(zieht.a) * d, zieht.y + Math.sin(zieht.a) * d, zieht.a + Math.PI, '#f2c230'); }
    else fahrzeugMalen(c, 'schlepper', L0.standX + FT.sp / 2 + 1.6, -1.9, 0, '#f2c230');
  }
  function autosMalen(c) {
    for (var i = 0; i < autos.length; i++) { var a = autos[i]; if (a.x < V.x0 - 8 || a.x > V.x1 + 8 || !sieht(V.x0, Y_STR0 - 1, V.x1, Y_STR1 + 1)) continue; fahrzeugMalen(c, a.art, a.x, a.y, a.r > 0 ? 0 : Math.PI, a.farbe); }
  }

  /* --- Flieger von oben: Flügel, Triebwerke, Rumpf, aufgeschnittene Kabine mit Sitzen --- */
  function fluegelGeo(T) {
    if (T.mot === 'prop') return { x0: T.L * 0.14, t0: T.L * 0.15, pf: 0.25, t1: T.L * 0.1 };
    return { x0: T.L * 0.12, t0: T.L * 0.24, pf: T.sp * 0.3, t1: T.L * 0.065 };
  }
  function fluegelPfad(c, T) {
    var g = fluegelGeo(T), r = T.fw * 0.45;
    [-1, 1].forEach(function (s) { c.moveTo(g.x0, s * r); c.lineTo(g.x0 - g.pf, s * T.sp / 2); c.lineTo(g.x0 - g.pf - g.t1, s * T.sp / 2); c.lineTo(g.x0 - g.t0, s * r); c.closePath(); });
  }
  function hlwPfad(c, T) {
    var L = T.L, hx = T.mot === 'heck' ? -L * 0.39 : -L * 0.36, hs = T.sp * (T.mot === 'prop' ? 0.21 : 0.17), hp = T.mot === 'prop' ? 0.2 : hs * 0.45, r = T.fw * 0.22;
    [-1, 1].forEach(function (s) { c.moveTo(hx, s * r); c.lineTo(hx - hp, s * (hs + r)); c.lineTo(hx - hp - L * 0.05, s * (hs + r)); c.lineTo(hx - L * 0.11, s * r); c.closePath(); });
  }
  function rumpfPfad(c, T) {
    var L = T.L, w = T.fw / 2, n = L / 2, h = -L / 2, fw = T.fw, e = Math.min(fw * 2.4, L * 0.27);
    c.moveTo(n, 0); c.quadraticCurveTo(n, -w, n - fw * 1.25, -w); c.lineTo(h + e, -w); c.quadraticCurveTo(h + e * 0.2, -w * 0.9, h, -w * 0.22);
    c.lineTo(h, w * 0.22); c.quadraticCurveTo(h + e * 0.2, w * 0.9, h + e, w); c.lineTo(n - fw * 1.25, w); c.quadraticCurveTo(n, w, n, 0); c.closePath();
  }
  function fliegerMalen(c, f) {
    var T = FLT[f.typ], L = T.L, sp = T.sp, fw = T.fw, z = f.z || 0, sk = 1 + z * 0.45, farbe = f.farbe || '#2a63d6';
    var weit = sp * sk / 2 + 2;
    if (!sieht(f.x - weit, f.y - weit, f.x + weit + z * 14, f.y + weit + z * 18)) return;
    c.save(); c.translate(f.x + 0.7 + z * 10, f.y + 1.0 + z * 14); c.rotate(f.a);
    c.fillStyle = 'rgba(22,32,56,' + (0.2 * (1 - z * 0.55)).toFixed(3) + ')';
    c.beginPath(); rumpfPfad(c, T); fluegelPfad(c, T); hlwPfad(c, T); c.fill(); c.restore();
    c.save(); c.translate(f.x, f.y); c.rotate(f.a); if (sk !== 1) c.scale(sk, sk);
    var lw = Math.max(0.05, px(1));
    c.fillStyle = '#e1e7ee'; c.strokeStyle = '#a3afc0'; c.lineWidth = lw;
    c.beginPath(); fluegelPfad(c, T); if (T.mot !== 'heck') hlwPfad(c, T); c.fill(); c.stroke();
    triebwerke(c, T, farbe, f, lw);
    c.beginPath(); rumpfPfad(c, T); c.fillStyle = '#fbfcfe'; c.fill(); c.strokeStyle = '#9aa7ba'; c.stroke();
    c.save(); c.beginPath(); rumpfPfad(c, T); c.clip(); c.fillStyle = farbe; c.fillRect(-L / 2 - 0.1, -fw, L * 0.17, fw * 2); c.restore();
    if (z < 0.3 && s1 * sk > 3) kabine(c, T, f, Math.min(1, (0.3 - z) / 0.3));
    c.fillStyle = dunkel(farbe, 0.2); rr(c, -L / 2 + 0.05, -fw * 0.1, L * 0.18, fw * 0.2, fw * 0.1); c.fill();
    if (T.mot === 'heck') { c.beginPath(); hlwPfad(c, T); c.fillStyle = '#e1e7ee'; c.fill(); c.strokeStyle = '#a3afc0'; c.stroke(); }
    c.fillStyle = '#34425a'; c.beginPath(); c.moveTo(L / 2 - fw * 0.45, -fw * 0.3); c.quadraticCurveTo(L / 2 - fw * 0.1, -fw * 0.18, L / 2 - fw * 0.1, 0); c.quadraticCurveTo(L / 2 - fw * 0.1, fw * 0.18, L / 2 - fw * 0.45, fw * 0.3); c.lineTo(L / 2 - fw * 0.58, fw * 0.22); c.lineTo(L / 2 - fw * 0.58, -fw * 0.22); c.closePath(); c.fill();
    var g = fluegelGeo(T), tx = g.x0 - g.pf - g.t1 * 0.5;
    c.fillStyle = '#ff3b30'; kreis(c, tx, -sp / 2, 0.22); c.fill();
    c.fillStyle = '#34c759'; kreis(c, tx, sp / 2, 0.22); c.fill();
    if (f.zust !== 'steht' && f.zust !== 'dockt' && (zeit * 1.1) % 1 < 0.1) { c.fillStyle = 'rgba(255,255,255,.95)'; kreis(c, tx - 0.3, -sp / 2, 0.5); c.fill(); kreis(c, tx - 0.3, sp / 2, 0.5); c.fill(); kreis(c, -L / 2, 0, 0.45); c.fill(); }
    c.restore();
  }
  function triebwerke(c, T, farbe, f, lw) {
    var L = T.L, sp = T.sp, fw = T.fw, g = fluegelGeo(T), laeuft = f.zust !== 'steht' && f.zust !== 'dockt' && f.zust !== 'abdocken';
    var lagen = T.mot === 'jet4' ? [0.17, 0.33] : T.mot === 'heck' ? [] : [T.mot === 'prop' ? 0.23 : 0.18];
    lagen.forEach(function (q) { [-1, 1].forEach(function (s) {
      var y = s * sp * q, xl = g.x0 - g.pf * (sp * q - fw * 0.45) / (sp / 2 - fw * 0.45);
      var len = T.mot === 'prop' ? L * 0.22 : L * 0.13, br = fw * (T.mot === 'prop' ? 0.36 : 0.44), xv = xl + len * (T.mot === 'prop' ? 0.4 : 0.55);
      c.fillStyle = '#d5dbe3'; rr(c, xv - len, y - br / 2, len, br, br / 2); c.fill(); c.strokeStyle = '#9aa6b8'; c.lineWidth = lw; c.stroke();
      c.fillStyle = farbe; rr(c, xv - len * 0.24, y - br / 2, len * 0.24, br, br * 0.3); c.fill();
      if (T.mot === 'prop') {
        if (laeuft) { c.fillStyle = 'rgba(60,70,95,.22)'; c.beginPath(); c.ellipse(xv + 0.12, y, 0.18, 1.35, 0, 0, Math.PI * 2); c.fill(); }
        else { c.strokeStyle = '#3a4252'; c.lineWidth = 0.14; c.beginPath(); c.moveTo(xv + 0.12, y - 1.3); c.lineTo(xv + 0.12, y + 1.3); c.stroke(); }
        c.fillStyle = '#3a4252'; kreis(c, xv + 0.12, y, 0.16); c.fill();
      }
    }); });
    if (T.mot === 'heck') [-1, 1].forEach(function (s) {
      var y = s * (fw / 2 + 0.5), x0 = -L * 0.2, len = L * 0.16, br = fw * 0.42;
      c.fillStyle = '#d5dbe3'; rr(c, x0 - len, y - br / 2, len, br, br / 2); c.fill(); c.strokeStyle = '#9aa6b8'; c.lineWidth = lw; c.stroke();
      c.fillStyle = farbe; rr(c, x0 - len * 0.24, y - br / 2, len * 0.24, br, br * 0.3); c.fill();
    });
  }
  function kabine(c, T, f, alpha) {
    var L = T.L, fw = T.fw, xv = L / 2 - Math.max(fw * 1.15, L * 0.11), xh = -L / 2 + Math.min(fw * 2.4, L * 0.27) + 0.2, bw = fw * 0.78, A = 0, i;
    for (i = 0; i < T.quer.length; i++) A += T.quer[i];
    var slots = A + (T.quer.length - 1) * 0.8, sw = bw / slots, pitch = (xv - xh) / T.reihen, anz = A * T.reihen;
    var voll = f.plaetze ? Math.min(anz, Math.round(anz * Math.min(1, f.drin / f.plaetze))) : 0, nr = 0, dot = Math.min(pitch, sw) * 0.42;
    c.globalAlpha = alpha;
    c.fillStyle = '#e8edf4'; rr(c, xh - 0.15, -bw / 2 - 0.08, xv - xh + 0.3, bw + 0.16, 0.3); c.fill();
    for (var r = 0; r < T.reihen; r++) {
      var x = xh + pitch * (r + 0.5), yy = -bw / 2;
      for (var gi = 0; gi < T.quer.length; gi++) {
        for (var q = 0; q < T.quer[gi]; q++) {
          var y = yy + sw * 0.5;
          if (nr < voll) { var fi = Math.floor(nr * f.plaetze / anz); c.fillStyle = f.sitzFarben[fi % Math.max(1, f.sitzFarben.length)] || '#8fa3bf'; kreis(c, x, y, dot); c.fill(); }
          else { c.fillStyle = '#c4cddb'; rr(c, x - pitch * 0.3, y - sw * 0.38, pitch * 0.6, sw * 0.76, sw * 0.2); c.fill(); }
          yy += sw; nr++;
        }
        yy += sw * 0.8;
      }
    }
    c.globalAlpha = 1;
  }
  function brueckeMalen(c) {
    var B = L0.fuss, f = flieger && (flieger.zust === 'dockt' || flieger.zust === 'steht' || flieger.zust === 'abdocken') ? flieger : null, b = f ? f.bruecke : 0;
    if (!sieht(B.x - 14, L0.tuer.y - 5, B.x + 6, 2)) return;
    if (flTyp === 'propeller') {   /* eingebaute Klapptreppe an der Tür */
      if (b <= 0.02) return;
      var tx = L0.tuer.x, ty = L0.tuer.y, tl = 1.75 * b;
      c.fillStyle = 'rgba(22,32,56,.18)'; c.fillRect(tx + 0.15, ty - 0.32, tl, 0.8);
      c.fillStyle = '#9aa5b5'; rr(c, tx, ty - 0.45, tl, 0.9, 0.12); c.fill();
      c.strokeStyle = '#eef2f7'; c.lineWidth = Math.max(0.05, px(1)); c.beginPath(); for (var st = 0.3; st < tl - 0.1; st += 0.3) { c.moveTo(tx + st, ty - 0.38); c.lineTo(tx + st, ty + 0.38); } c.stroke();
      c.fillStyle = '#5c6678'; c.fillRect(tx, ty - 0.5, tl, 0.09); c.fillRect(tx, ty + 0.41, tl, 0.09);
      return;
    }
    /* Fluggastbrücke: gerader Tunnel vom Rundbau nach vorn, oben die Kabine quer an die Tür (fährt erst aus, dann an den Flieger) */
    var tx = L0.tuer.x, ty = L0.tuer.y, bx = B.x, by = B.y - 0.2, yRein = -3.4;
    var e1 = Math.min(1, b / 0.65), e2 = Math.max(0, Math.min(1, (b - 0.65) / 0.35));
    var yE = yRein + (ty - yRein) * e1, yM = by - (by - yE) * 0.48, cabL = (bx - 0.9) - ((bx - 0.9) - (tx + 0.12)) * e2, cabR = bx + 1.05;
    c.fillStyle = 'rgba(22,32,56,.2)'; c.fillRect(bx - 0.5, yE + 0.35, 1.8, by - yE); rr(c, cabL + 0.4, yE - 1.1 + 0.35, cabR - cabL, 2.2, 0.3); c.fill();
    var wy = yE + (yM - yE) * 0.45;
    c.fillStyle = '#3a4456'; c.fillRect(bx - 1.3, wy - 0.4, 0.4, 0.8); c.fillRect(bx + 0.9, wy - 0.4, 0.4, 0.8); c.fillRect(bx - 0.95, wy - 0.08, 1.9, 0.16);   /* Fahrwerk */
    c.fillStyle = '#8f9aab'; rr(c, bx - 0.92, yM - 0.15, 1.84, by - yM + 0.15, 0.25); c.fill();                /* fester Teil am Rundbau */
    c.fillStyle = '#d2d8e1'; c.fillRect(bx - 0.55, yM + 0.15, 1.1, Math.max(0, by - yM - 0.45));
    c.strokeStyle = 'rgba(80,92,112,.5)'; c.lineWidth = Math.max(0.05, px(1)); c.beginPath(); for (var t = by - 1.6; t > yM + 0.3; t -= 1.6) { c.moveTo(bx - 0.92, t); c.lineTo(bx + 0.92, t); } c.stroke();
    c.fillStyle = '#a1abbb'; rr(c, bx - 0.74, yE, 1.48, yM - yE + 0.15, 0.22); c.fill();                          /* ausfahrender Teil */
    c.fillStyle = '#e0e5ec'; c.fillRect(bx - 0.42, yE + 1.2, 0.84, Math.max(0, yM - yE - 1.2));
    c.fillStyle = '#7d889a'; rr(c, cabL, yE - 1.1, cabR - cabL, 2.2, 0.3); c.fill();                              /* Kabine quer zur Tür */
    c.fillStyle = '#c3cad5'; c.fillRect(cabL + 0.5, yE - 0.55, Math.max(0, cabR - cabL - 1.0), 1.1);
    if (e2 > 0.05) { c.fillStyle = '#2f3a4d'; c.fillRect(cabL - 0.06, yE - 0.95, 0.26, 1.9); }                     /* Faltenbalg an der Tür */
    c.fillStyle = '#9fd9f6'; c.fillRect(cabL + 0.25, yE - 1.1, Math.min(1.2, cabR - cabL - 0.5), 0.16);
    c.fillStyle = 'rgba(22,32,56,.2)'; kreis(c, bx + 0.35, B.y + 0.15, 1.3); c.fill();
    c.fillStyle = '#7d889a'; kreis(c, bx, by, 1.3); c.fill(); c.fillStyle = '#d3d9e2'; kreis(c, bx, by, 0.88); c.fill(); c.fillStyle = '#b4bdca'; kreis(c, bx, by, 0.4); c.fill();
  }
  /* --- Wege, Koffer, Fluggäste --- */
  function wegeMalen(c) {
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.setLineDash([0.5, 0.55]); c.lineDashOffset = -zeit * 1.1;
    for (var i = 0; i < wege.length; i++) {
      var w = wege[i];
      c.strokeStyle = w.fein ? 'rgba(60,82,128,.3)' : 'rgba(60,82,128,.44)'; c.lineWidth = Math.max(w.fein ? 0.07 : 0.1, px(w.fein ? 1.3 : 1.9));
      linie(c, w.p); c.stroke();
    }
    if (flieger && flieger.zust === 'steht' && flieger.bruecke >= 1) {
      c.strokeStyle = 'rgba(70,95,140,.34)'; c.lineWidth = Math.max(0.09, px(1.6));
      linie(c, flTyp === 'propeller' ? [[L0.fuss.x, 0], [L0.fuss.x, -0.4], [L0.tuer.x + 2.1, L0.tuer.y], [L0.tuer.x + 0.3, L0.tuer.y]] : [[L0.fuss.x, 0], [L0.fuss.x, L0.tuer.y], [L0.tuer.x + 0.3, L0.tuer.y]]); c.stroke();
    }
    c.setLineDash([]); c.lineDashOffset = 0; c.lineCap = 'butt';
  }
  function kofferMalen(c) {
    for (var i = 0; i < koffer.length; i++) {
      var k2 = koffer[i], sk = k2.zust === 'runter' ? Math.max(0, 1 - k2.t / 0.45) : 1;
      if (!sieht(k2.x - 1, k2.y - 1, k2.x + 1, k2.y + 1)) continue;
      c.fillStyle = k2.farbe; rr(c, k2.x - 0.24 * sk, k2.y - 0.18 * sk, 0.48 * sk, 0.36 * sk, 0.08); c.fill();
    }
  }
  function gaesteMalen(c) {
    var ringe = [], rMin = 6 / Math.max(s1, S0 * 0.85), lw = Math.max(0.05, px(1.4));
    for (var i = 0; i < gaeste.length; i++) {
      var g = gaeste[i];
      if (g.x < V.x0 - 2 || g.x > V.x1 + 2 || g.y < V.y0 - 2 || g.y > V.y1 + 2) continue;
      var r = Math.max(g.r, g.kind ? rMin * 0.76 : rMin) * (g.geht ? 1 + Math.sin(zeit * 10 + g.ph) * 0.05 : 1); g.rz = r;
      if (g.koffer) { var kx = g.x - (g.dx || 0) * r * 1.6, ky = g.y - (g.dy || 0) * r * 1.6 + 0.04; c.fillStyle = g.kofferFarbe; rr(c, kx - 0.21, ky - 0.16, 0.42, 0.32, 0.08); c.fill(); }
      c.fillStyle = 'rgba(25,35,60,.2)'; kreis(c, g.x + 0.07, g.y + 0.11, r); c.fill();
      if (g.promi) { var gl = 0.5 + 0.5 * Math.sin(zeit * 5); c.fillStyle = 'rgba(255,205,60,' + (0.25 + gl * 0.25).toFixed(3) + ')'; kreis(c, g.x, g.y, r + 0.45 + gl * 0.15); c.fill(); }
      c.fillStyle = g.farbe; kreis(c, g.x, g.y, r); c.fill();
      c.strokeStyle = dunkel(g.farbe, 0.38); c.lineWidth = lw; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.42)'; kreis(c, g.x - r * 0.3, g.y - r * 0.32, r * 0.3); c.fill();
      if (g.crew) { c.fillStyle = '#ffd56b'; kreis(c, g.x, g.y, r * 0.34); c.fill(); }
      if (g.tuete) { c.fillStyle = g.tuete; rr(c, g.x + r * 0.55, g.y + r * 0.05, 0.3, 0.3, 0.06); c.fill(); }
      if (g.zust === 'dienst' || (g.zust === 'scan' && g.t0 > 0.1)) ringe.push(g);
    }
    c.lineCap = 'round';
    for (i = 0; i < ringe.length; i++) {
      var q = ringe[i], pr = 1 - Math.max(0, q.t) / q.t0, rl = Math.max(0.13, px(3.4)), R = (q.rz || q.r) + rl * 0.5 + Math.max(0.1, px(2));
      c.lineWidth = rl + Math.max(0.08, px(2.6)); c.strokeStyle = 'rgba(255,255,255,.95)'; kreis(c, q.x, q.y, R); c.stroke();
      c.lineWidth = rl; c.strokeStyle = 'rgba(31,44,79,.16)'; kreis(c, q.x, q.y, R); c.stroke();
      c.strokeStyle = tempoFarbe(q.t0); c.beginPath(); c.arc(q.x, q.y, R, -Math.PI / 2, -Math.PI / 2 + Math.max(0.05, pr) * Math.PI * 2); c.stroke();
    }
    c.lineCap = 'butt';
    for (i = 0; i < gaeste.length; i++) { var p = gaeste[i]; if (p.promi && s1 > 6 && sieht(p.x - 1, p.y - 1, p.x + 1, p.y + 1)) emoWelt(c, '⭐', p.x, p.y - 0.05, 0.55); }
  }
  function lichterMalen(c, st) {   /* nachts: Startbahn-, Rollweg- und Laternenlichter */
    var x, yR = L0.yRw, rb = L0.rwB, yT = L0.yTw, tb = L0.twB, a = st.toFixed(3);
    c.fillStyle = 'rgba(255,244,200,' + a + ')';
    for (x = Math.ceil(Math.max(WB.x0 + 4, V.x0) / 6) * 6; x < Math.min(WB.x1 - 4, V.x1); x += 6) { kreis(c, x, yR - rb / 2 + 0.2, 0.2); c.fill(); kreis(c, x, yR + rb / 2 - 0.2, 0.2); c.fill(); }
    c.fillStyle = 'rgba(80,150,255,' + a + ')';
    for (x = Math.ceil(Math.max(L0.x0c, V.x0) / 5) * 5; x < Math.min(L0.x1c, V.x1); x += 5) { kreis(c, x, yT - tb / 2 - 0.15, 0.17); c.fill(); kreis(c, x, yT + tb / 2 + 0.15, 0.17); c.fill(); }
    c.globalCompositeOperation = 'lighter';
    var gl = c.createLinearGradient(0, 0, 0, -3.5); gl.addColorStop(0, 'rgba(255,226,160,' + (st * 0.3).toFixed(3) + ')'); gl.addColorStop(1, 'rgba(255,226,160,0)');
    c.fillStyle = gl; c.fillRect(0, -3.5, terminalX1, 3.5);
    for (x = Math.ceil(Math.max(landX0, V.x0 - 3) / 10) * 10; x < Math.min(terminalX1, V.x1 + 3); x += 10) schein(c, x + 0.5, Y_STR0 - 0.55, 3.4, '255,196,105', st * 0.34);
    for (x = L0.vorfeld.x0 + 8; x < L0.vorfeld.x1; x += 16) if (sieht(x - 9, L0.vorfeld.y0 - 9, x + 9, L0.vorfeld.y0 + 9)) schein(c, x, L0.vorfeld.y0 + 1.2, 6.5, '255,214,150', st * 0.2);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = 'rgba(255,236,180,' + a + ')';
    for (x = L0.vorfeld.x0 + 8; x < L0.vorfeld.x1; x += 16) { kreis(c, x, L0.vorfeld.y0 + 1.2, 0.3); c.fill(); }
  }
  function schein(c, x, y, r, rgb, a) {   /* weicher Lichtkegel */
    var g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /* --- Schilder über den Stationen (in Bildschirm-Pixeln, kleben am sichtbaren Teil) --- */
  var breiten = {}, NAMEKURZ = { sicherheit: 'Control', feuerwehr: 'Bomberos', terrasse: 'Mirador', schoko: 'Bombones', mode: 'Moda', curry: 'Currywurst',
    spielplatz: 'Juegos', massage: 'Masajes', souvenir: 'Recuerdos', hotel: 'Hotel', technik: 'Electrónica', restaurant: 'Comida', fisch: 'Pescado', baecker: 'Panadería', lounge: 'Sala VIP', bahn: 'S-Bahn', dutyfree: 'Duty-free', gepaeck: 'Equipaje', enteisung: 'Deshielo', wechsel: 'Cambio', toiletten: 'WC', buch: 'Libros' };
  function textBreite(c, t, font) { var key = font + t, b = breiten[key]; if (b === undefined) { c.font = font; b = breiten[key] = c.measureText(t).width; } return b; }
  function schilderMalen(c) {
    var s = s1, T = durchsatz(S), stau = T > 0 ? engpass(S) : '', bi = bauIndex(S), naechst = bi >= 0 ? F.st[bi] : '', klein = s < 8, i, abS = null;
    for (i = 0; i < zonen.length; i++) {
      var z = zonen[i], l = lv(S, z.id), D = ST[z.id];
      var zx0 = (z.x0 - cam.x) * s, zy0 = (z.y0 - cam.y) * s, zx1 = (z.x1 - cam.x) * s, zy1 = (z.y1 - cam.y) * s;
      if (zx1 < 10 || zx0 > W - 10 || zy1 < 50 || zy0 > H - 10) continue;
      var zust = !l ? (z.id === naechst ? 'naechst' : 'bau') : (z.id === stau ? 'stau' : ''), platz = zx1 - zx0 - 8;
      var name = klein ? '' : (z.art === 'abflug' ? 'Salidas' : D.name), kurz = false, w = schildBreite(c, name, l, zust, kurz), x, y;
      if (w > platz && name && z.art !== 'abflug') { kurz = true; w = schildBreite(c, name, l, zust, kurz); }
      if (w > platz && name && z.art !== 'abflug') { name = NAMEKURZ[z.id] || name.split(/[ -]/)[0]; w = schildBreite(c, name, l, zust, kurz); }
      if (w > platz && name && z.art !== 'abflug') { name = ''; w = schildBreite(c, name, l, zust, kurz); }
      if (z.art === 'abflug') {   /* über der Stand-Markierung; ist die oben aus dem Bild, steht dort der Flieger – dann kein Schild */
        x = zx0 + 2; y = zy0 - 32;
        if (y < 50) { if (flieger && /steht|dockt|abdocken/.test(flieger.zust)) continue; x = zx0 + 6; y = zy0 + 6; }
      }
      else if (z.art === 'ankunft') { x = zx0 + 4; y = zy0 + 4; }
      else { x = zx0 + 5; y = zy0 + 5; }
      x = Math.max(6, Math.min(x, zx1 - w - 4)); y = Math.max(50, y);
      if (x + w > W - 4 && zx0 > 0) x = Math.max(zx0 + 4, W - w - 4);
      if (y + 24 > zy1 - 2 || x < zx0 - 4 && zx0 > 6 || x + w > zx1 - 2) continue;
      if (z.art === 'abflug') { abS = { x: x, y: y, w: w, sym: D.sym, name: name, l: l, zust: zust, kurz: kurz }; continue; }   /* kommt nach der Fluginfo dran */
      schild(c, x, y, D.sym, name, l, zust, w, kurz);
    }
    for (i = 0; i < flugzeuge.length; i++) {   /* rollende Flieger bekommen ein Schild: wohin, kommt an, wartet */
      var wf = flugzeuge[i], wt = wf.zust === 'rollt_ein' ? (wf.wartet ? '⏳ espera a que la puerta quede libre' : '🛬 rodando hacia la puerta') : wf.zust === 'rollt_aus' && wf.ziel ? '🛫 rumbo a ' + wf.ziel : '';
      if (!wt || klein) continue;
      var wx = (wf.x - cam.x) * s, wy = (wf.y - cam.y) * s - FT.sp * 0.5 * s - 6;
      if (wx > -120 && wx < W + 120 && wy > 60 && wy < H) pille(c, wx, wy, wt);
    }
    var f = flieger;
    if (f && (f.zust === 'steht' || f.zust === 'dockt') && !klein && sieht(zonenNach.abflug.x0, zonenNach.abflug.y0, zonenNach.abflug.x1, zonenNach.abflug.y1)) {
      var za = zonenNach.abflug, rx = (za.x1 - cam.x) * s + 8, ly = (f.y - cam.y) * s + 14, fw2 = fluginfoBreite(c, f);
      if (rx + fw2 > W - 4) rx = (za.x0 - cam.x) * s - 8 - fw2;
      if (rx < 4) {   /* daneben kein Platz (Handy): in die Zeile neben das Abflug-Schild */
        rx = -1e9;
        if (abS) { var need = abS.w + 6 + fw2, sx = Math.max(4, Math.min(abS.x, W - 4 - need)); if (sx + need <= W - 4) { abS.x = sx; rx = sx + abS.w + 6; ly = abS.y + 27; } }
      }
      if (rx > -fw2 && rx < W && ly > 50 && ly < H + 20) fluginfo(c, rx + fw2 / 2, ly, f);
    }
    if (abS) schild(c, abS.x, abS.y, abS.sym, abS.name, abS.l, abS.zust, abS.w, abS.kurz);
  }
  function schildBreite(c, name, l, zust, kurz) {
    var w = 32;
    if (name) w += 6 + textBreite(c, name, '800 13px ' + SCHRIFT);
    if (l && zust !== 'bau') w += 6 + textBreite(c, name && !kurz ? 'Nivel ' + l : String(l), '900 11.5px ' + SCHRIFT) + 12;
    if (zust === 'stau') w += 6 + textBreite(c, '¡Atasco!', '900 11.5px ' + SCHRIFT) + 12;
    return w;
  }
  function schild(c, x, y, sym, name, l, zust, w, kurz) {
    var h = 26, cy = y + h / 2;
    c.fillStyle = 'rgba(20,30,55,.2)'; rr(c, x + 1, y + 2, w, h, 13); c.fill();
    c.fillStyle = zust === 'bau' ? 'rgba(244,246,250,.93)' : '#ffffff'; rr(c, x, y, w, h, 13); c.fill();
    c.lineWidth = zust === 'stau' || zust === 'naechst' ? 2.5 : 1.5;
    c.strokeStyle = zust === 'stau' ? '#e0453a' : zust === 'naechst' ? 'rgba(232,160,20,' + (0.55 + 0.45 * Math.sin(zeit * 4)).toFixed(3) + ')' : '#c9d6ea'; c.stroke();
    c.globalAlpha = zust === 'bau' ? 0.5 : 1; emo(c, sym, x + 16, cy, 17); c.globalAlpha = 1;
    var xx = x + 30;
    if (name) { text(c, name, xx, cy + 0.5, 13, zust === 'bau' ? '#7d8aa0' : '#1f2c4f', null, 800, 'left'); xx += textBreite(c, name, '800 13px ' + SCHRIFT) + 6; }
    if (l && zust !== 'bau') {
      var t = name && !kurz ? 'Nivel ' + l : String(l), tw = textBreite(c, t, '900 11.5px ' + SCHRIFT) + 12;
      c.fillStyle = '#1f2c4f'; rr(c, xx, y + 5, tw, h - 10, 8); c.fill(); text(c, t, xx + tw / 2, cy + 0.5, 11.5, '#ffffff', null, 900); xx += tw + 6;
    }
    if (zust === 'stau') { var sw = textBreite(c, '¡Atasco!', '900 11.5px ' + SCHRIFT) + 12; c.fillStyle = '#e0453a'; rr(c, xx, y + 5, sw, h - 10, 8); c.fill(); text(c, '¡Atasco!', xx + sw / 2, cy + 0.5, 11.5, '#ffffff', null, 900); }
  }
  function pille(c, x, y, t) {   /* kleines dunkles Hinweis-Schild, unten mittig bei (x, y) */
    var w = textBreite(c, t, '800 12.5px ' + SCHRIFT) + 22, h = 26, x0 = x - w / 2;
    c.fillStyle = 'rgba(20,30,55,.22)'; rr(c, x0 + 1, y - h + 2, w, h, 13); c.fill();
    c.fillStyle = 'rgba(31,44,79,.92)'; rr(c, x0, y - h, w, h, 13); c.fill();
    text(c, t, x, y - h / 2 + 0.5, 12.5, '#ffffff', null, 800);
  }
  function fluginfoBreite(c, f) { return 34 + textBreite(c, 'a ' + f.ziel, '800 12.5px ' + SCHRIFT) + 8 + textBreite(c, belegt(f), '900 12.5px ' + SCHRIFT) + 10; }
  function fluginfo(c, x, y, f) {   /* Ziel + wie voll der Flieger ist, als Kringel */
    var t = 'a ' + f.ziel, z2 = belegt(f), w1 = textBreite(c, t, '800 12.5px ' + SCHRIFT), w2 = textBreite(c, z2, '900 12.5px ' + SCHRIFT), w = 34 + w1 + 8 + w2 + 10, h = 28, x0 = x - w / 2, cy = y - h / 2;
    c.fillStyle = 'rgba(20,30,55,.22)'; rr(c, x0 + 1, y - h + 2, w, h, 14); c.fill();
    c.fillStyle = '#1f2c4f'; rr(c, x0, y - h, w, h, 14); c.fill();
    var pr = Math.min(1, f.drin / Math.max(1, f.plaetze));
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.25)'; kreis(c, x0 + 15, cy, 9); c.stroke();
    c.strokeStyle = pr >= 1 ? '#20c45a' : '#ffd56b'; c.lineCap = 'round'; c.beginPath(); c.arc(x0 + 15, cy, 9, -Math.PI / 2, -Math.PI / 2 + Math.max(0.05, pr) * Math.PI * 2); c.stroke(); c.lineCap = 'butt';
    emo(c, '✈️', x0 + 15, cy, 10);
    text(c, t, x0 + 30, cy + 0.5, 12.5, '#ffffff', null, 800, 'left');
    text(c, z2, x0 + 30 + w1 + 8, cy + 0.5, 12.5, '#ffd56b', null, 900, 'left');
  }
  function popsMalen(c) {
    if (s1 < 6) { var nur = pops.filter(function (p) { return p.gross; }); if (!nur.length) return; }
    for (var i = 0; i < pops.length; i++) {
      var p = pops[i]; if (!p.gross && s1 < 6) continue;
      var dauer = p.gross ? 2.6 : 1.3, sq = schirm(p.x, p.y, 2.2), sx = sq.x, sy = sq.y - p.t * (p.gross ? 22 : 26);
      if (!sq.ok || sx < -80 || sx > W + 80 || sy < 40 || sy > H + 20) continue;
      c.globalAlpha = Math.max(0, Math.min(1, (dauer - p.t) / (dauer * 0.4)));
      text(c, p.txt, sx, sy, p.gross ? 20 : 12.5, p.gross ? '#ffd23a' : '#1f9d47', p.gross ? '#3b2210' : '#ffffff', 900);
    }
    c.globalAlpha = 1;
  }
  function schneeMalen(c) {
    if (!winter() && !WE().schnee) { flocken.length = 0; return; }
    while (flocken.length < 16) flocken.push({ x: Math.random() * W, y: Math.random() * H, r: 2 + Math.random() * 2.2, v: 14 + Math.random() * 20, ph: Math.random() * 6 });
    c.fillStyle = 'rgba(255,255,255,.85)'; c.strokeStyle = 'rgba(110,135,175,.35)'; c.lineWidth = 0.8;
    for (var i = 0; i < flocken.length; i++) {
      var f = flocken[i]; f.y += f.v * 0.016; f.x += Math.sin(zeit + f.ph) * 0.3;
      if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
      kreis(c, f.x, f.y, f.r); c.fill(); c.stroke();
    }
  }

  /* ================= 3D-Ansicht (17.12.2026) =================
     Die Welt malt flughafen-3d.js mit three.js. Hier: was die 3D-Welt wissen muss, der Boden als Bild, die Schilder mit
     den runden Ausbau-Knöpfen direkt über den Stationen und die Stationskarte unten. Ohne WebGL bleibt alles wie bisher. */
  var D3 = null, d3L = {}, d3C = {}, knoepfe = [], gwLetzt = { g: {}, best: '' }, karte = { id: '', z: null, h: 0 }, karteEl = null;
  var knopfHalt = null, pulsId = '', pulsBis = 0;
  var D3Q = {
    K: { T_TIEFE: T_TIEFE, Y_PROM: Y_PROM, Y_STR0: Y_STR0, Y_STR1: Y_STR1 },
    cam: function () { d3C.x = cam.x; d3C.y = cam.y; d3C.z = cam.z; d3C.S0 = S0; d3C.W = W; d3C.H = H; d3C.OBEN = OBEN; d3C.UNTEN = UNTEN; return d3C; },
    lage: d3Lage,
    malBoden: malBoden3
  };
  try {
    if (window.FlughafenDrei && window.FlughafenDrei.geht() && !/[?&]flach\b/.test(location.search) && !(opts && opts.flach)) {
      D3 = window.FlughafenDrei.neu(feld, D3Q); root.classList.add('fh-drei');
      karteEl = document.createElement('div'); karteEl.className = 'fh-stk'; karteEl.hidden = true; feld.appendChild(karteEl);
      D3.canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (D3) D3.verloren = true; });
      D3.canvas.addEventListener('webglcontextrestored', function () { if (D3) { D3.verloren = false; D3.neu(); } });
    }
  } catch (e) { D3 = null; try { console.error(e); } catch (e2) {} }
  function d3Aus(e) {   /* geht in 3D etwas schief, malt das Spiel einfach wieder von oben weiter */
    try { console.error(e); } catch (e2) {}
    try { if (D3) D3.weg(); } catch (e3) {}
    D3 = null; karteZu(); root.classList.remove('fh-drei');
  }
  function d3Lage() {
    var L = d3L;
    L.S = S; L.F = F; L.FT = FT; L.flTyp = flTyp; L.zonen = zonen; L.zonenNach = zonenNach; L.L0 = L0; L.WB = WB; L.deko = deko;
    L.sitzPlaetze = sitzPlaetze; L.welt = WE(); L.weltName = F ? F.welt : 'wiese'; L.promX0 = promX0; L.promX1 = promX1; L.terminalX1 = terminalX1; L.landX0 = landX0;
    L.gateSitzZahl = gateSitzZahl(); L.bauIndex = bauIndex(S); L.stau = durchsatz(S) > 0 ? engpass(S) : '';
    L.tag = WE().neon ? 0.55 : tageszeit();
    L.gaeste = gaeste; L.koffer = koffer; L.autos = autos; L.flugzeuge = flugzeuge; L.flieger = flieger; L.zug = zug; L.dienstFz = dienstFz;
    L.auswahl = auswahl; L.auswahlT = auswahlT; L.C = D3Q.cam();
    if (!L.lv) {
      L.lv = function (id) { return lv(S, id); }; L.serverZahl = serverZahl; L.schalterLage = schalterLage; L.spurY = spurY; L.zufall = zufall;
      L.FLT = FLT; L.ST = ST; L.LADENDEKO = LADENDEKO; L.KOFFERFARBEN = KOFFERFARBEN; L.AUTOFARBEN = AUTOFARBEN; L.PASSFARBEN = PASSFARBEN; L.schrift = SCHRIFT;
    }
    return L;
  }
  function schirm(x, y, h) { if (D3) return D3.bild(x, y, h || 0); return { x: (x - cam.x) * s1, y: (y - cam.y) * s1, ok: true }; }

  /* --- der Boden als ein großes Bild: Gras, Startbahn, Straße, Fußböden im Terminal --- */
  function malBoden3(c, k, X0, Y0, X1, Y1) {
    var a0 = V.x0, a1 = V.y0, a2 = V.x1, a3 = V.y1, s0 = s1, d0 = deko, w = WE();
    V.x0 = X0; V.y0 = Y0; V.x1 = X1; V.y1 = Y1; s1 = k; deko = [];
    try {
      c.fillStyle = w.gras; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
      bodenMalen(c, w); flugfeldMalen(c); strasseMalen(c); innenBoden(c);
    } finally { deko = d0; V.x0 = a0; V.y0 = a1; V.x1 = a2; V.y1 = a3; s1 = s0; }
  }
  function fliesen(c, x0, y0, x1, y1, farbe, schritt) {
    c.strokeStyle = farbe; c.lineWidth = 0.04; c.beginPath();
    for (var x = x0 + schritt; x < x1 - 0.01; x += schritt) { c.moveTo(x, y0); c.lineTo(x, y1); }
    for (var y = y0 + schritt; y < y1 - 0.01; y += schritt) { c.moveTo(x0, y); c.lineTo(x1, y); }
    c.stroke();
  }
  function innenBoden(c) {
    var i, z, x1 = terminalX1;
    c.fillStyle = '#eadfcb'; c.fillRect(0, 0, x1, T_TIEFE); fliesen(c, 0, 0, x1, T_TIEFE, 'rgba(120,95,60,.12)', 2);
    c.fillStyle = '#e2d2b6'; c.fillRect(promX0, Y_PROM - 2, promX1 - promX0, 4); fliesen(c, promX0, Y_PROM - 2, promX1, Y_PROM + 2, 'rgba(130,100,60,.18)', 1);
    for (var sx = promX0; sx < promX1 - 4; sx += 9) {   /* freie Plätze: Sitzecke mit eigenem Boden */
      var hatN = false, hatS = false;
      for (i = 0; i < zonen.length; i++) { var zz = zonen[i]; if ((zz.art === 'laden' || zz.art === 'klein') && Math.abs(zz.x0 - sx) < 0.1) { if (zz.nord) hatN = true; else hatS = true; } }
      c.fillStyle = '#e4d6bd';
      if (!hatN) c.fillRect(sx, 0, Math.min(sx + 9, promX1) - sx, Y_PROM - 2);
      if (!hatS) c.fillRect(sx, Y_PROM + 2, Math.min(sx + 9, promX1) - sx, T_TIEFE - Y_PROM - 2);
    }
    for (i = 0; i < zonen.length; i++) {
      z = zonen[i];
      if (z.art === 'ankunft' || z.art === 'abflug') continue;
      if (!lv(S, z.id)) { baustelleBoden(c, z); continue; }
      if (z.art === 'land' || z.art === 'feld') { aussenBoden(c, z); continue; }
      if (z.art === 'checkin') { c.fillStyle = '#cfe0f8'; c.fillRect(z.x0, z.y0, z.b, z.h); fliesen(c, z.x0, z.y0, z.x1, z.y1, 'rgba(60,90,140,.08)', 1.5); }
      else if (z.art === 'sicherheit') { c.fillStyle = '#dde2ef'; c.fillRect(z.x0, z.y0, z.b, z.h); c.fillStyle = '#cbd3e4'; c.fillRect(z.x0 + 4.6, z.y0, 8.4, z.h); fliesen(c, z.x0, z.y0, z.x1, z.y1, 'rgba(60,70,100,.07)', 1.5); }
      else if (z.art === 'laden' || z.art === 'klein') {
        var klo = z.id === 'toiletten', f = ST[z.id].farbe || '#6b7a8f';
        c.fillStyle = klo ? '#cfe6f2' : hell(f, 0.7); c.fillRect(z.x0, z.y0, z.b, z.h);
        fliesen(c, z.x0, z.y0, z.x1, z.y1, klo ? 'rgba(80,120,140,.16)' : 'rgba(0,0,0,.05)', klo ? 0.8 : 1.5);
        c.fillStyle = klo ? '#3c8fb8' : f; c.globalAlpha = 0.2; c.fillRect(z.cx - 1.1, z.nord ? z.y1 - 1.2 : z.y0, 2.2, 1.2); c.globalAlpha = 1;
      }
      else if (z.art === 'gate') {
        c.fillStyle = '#d3e5fb'; c.fillRect(z.x0, z.y0, z.b, z.h); fliesen(c, z.x0, z.y0, z.x1, z.y1, 'rgba(60,90,140,.08)', 1.5);
        c.fillStyle = '#8fb2e6'; rr(c, z.x0 + 3.8, 5.7, 8.8, 7.6, 0.7); c.fill();
        weltText(c, 'A1', z.x1 - 2.4, 9.5, 1.5, hell('#2a63d6', 0.45), 900);
      }
    }
  }
  function baustelleBoden(c, z) {
    var bi = bauIndex(S), naechst = bi >= 0 && F.st[bi] === z.id, aussen = z.art === 'feld' || z.art === 'land';
    c.fillStyle = aussen ? 'rgba(214,206,190,.9)' : '#eceef2'; c.fillRect(z.x0, z.y0, z.b, z.h);
    c.save(); c.beginPath(); c.rect(z.x0, z.y0, z.b, z.h); c.clip();
    c.strokeStyle = aussen ? 'rgba(120,100,70,.18)' : 'rgba(120,130,150,.15)'; c.lineWidth = 0.22; c.beginPath();
    for (var d = z.x0 - z.h; d < z.x1; d += 1.4) { c.moveTo(d, z.y1); c.lineTo(d + z.h, z.y0); }
    c.stroke(); c.restore();
    if (naechst) { c.setLineDash([0.6, 0.45]); c.strokeStyle = 'rgba(232,160,20,.95)'; c.lineWidth = 0.24; c.strokeRect(z.x0 + 0.15, z.y0 + 0.15, z.b - 0.3, z.h - 0.3); c.setLineDash([]); }
    c.globalAlpha = naechst ? 0.5 : 0.25; emoWelt(c, ST[z.id].sym, z.cx, z.cy, Math.min(3, z.h * 0.3)); c.globalAlpha = 1;
  }
  function aussenBoden(c, z) {
    var x0 = z.x0, y0 = z.y0, x1 = z.x1, y1 = z.y1, j;
    switch (z.id) {
      case 'parkhaus':
        c.fillStyle = '#c4c9d1'; c.fillRect(x0, y0, z.b, z.h);
        c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 0.08; c.beginPath();
        for (var q = 0; q < 2; q++) for (j = 0; j <= 6; j++) { var lx = x0 + 1.2 + j * 2.0, ly = y0 + 1.5 + q * 9; c.moveTo(lx, ly); c.lineTo(lx, ly + 4.5); }
        c.stroke(); break;
      case 'bahn': c.fillStyle = '#cfc8bb'; c.fillRect(x0, y0, z.b, z.h); break;
      case 'hotel': c.fillStyle = '#9ed3a0'; c.fillRect(x0, y0 + 9.5, z.b, z.h - 9.5); c.fillStyle = '#e2d6c0'; c.fillRect(x0 + 1, y0 + 9, z.b - 2, 1.4); break;
      case 'gepaeck': c.fillStyle = '#b7c3d3'; c.fillRect(x0, y0, z.b, z.h); break;
      case 'tower': c.fillStyle = '#cfd6df'; c.fillRect(x0, y0, z.b, z.h); c.strokeStyle = '#f2c94c'; c.lineWidth = 0.15; c.strokeRect(x0 + 0.3, y0 + 0.3, z.b - 0.6, z.h - 0.6); break;
      case 'tank': c.fillStyle = '#c2c8cf'; c.fillRect(x0, y0, z.b, z.h); break;
      case 'catering': c.fillStyle = '#c2c8cf'; c.fillRect(x0, y0 + 5.4, z.b, z.h - 5.4); break;
      case 'terrasse': c.fillStyle = '#b9c2cf'; c.fillRect(x0, y0, z.b, 2); break;
      case 'feuerwehr': c.fillStyle = '#c2c8cf'; c.fillRect(x0, y0 + 5.5, z.b, z.h - 5.5); c.strokeStyle = '#f2c94c'; c.lineWidth = 0.12; for (j = 0; j < 3; j++) c.strokeRect(x0 + 0.8 + j * 3.5, y0 + 5.7, 2.4, z.h - 6.0); break;
      case 'enteisung':
        c.fillStyle = '#9aa4b2'; c.fillRect(x0, y0, z.b, z.h);
        c.strokeStyle = 'rgba(70,180,200,.7)'; c.lineWidth = 0.2; kreis(c, z.cx, z.cy, 3.2); c.stroke(); kreis(c, z.cx, z.cy, 1.6); c.stroke(); break;
    }
  }

  /* --- jedes Bild: Welt malen, darüber Schilder, Kringel, Geld-Zahlen --- */
  function zeichne3() {
    s1 = skala();
    if (karte.id && auswahl === karte.id) auswahlT = Math.max(auswahlT, 1);
    D3.zeichne();
    var c = ctx;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    funken3(c); kringel3(c); schilder3(c); popsMalen(c); schneeMalen(c);
  }
  function funken3(c) {
    for (var i = 0; i < funken.length; i++) {
      var f = funken[i], q = D3.bild(f.x, f.y, 1.2 + f.t * 0.9); if (!q.ok) continue;
      var r = Math.max(3, Math.min(12, f.r * s1 * 1.2));
      c.globalAlpha = Math.max(0, 1 - f.t / 1.8); c.fillStyle = f.farbe; c.fillRect(q.x - r / 2, q.y - r / 3, r, r * 0.66);
    }
    c.globalAlpha = 1;
  }
  function kringel3(c) {   /* Fortschritt beim Bedienen als Kringel über dem Kopf, Promis mit Stern */
    var i, g, q;
    c.lineCap = 'round';
    for (i = 0; i < gaeste.length; i++) {
      g = gaeste[i];
      if (g.promi && s1 > 5) { q = D3.bild(g.x, g.y, g.kind ? 1.6 : 2.25); if (q.ok) emo(c, '⭐', q.x, q.y - 4 - Math.abs(Math.sin(zeit * 3 + g.ph)) * 4, Math.max(14, Math.min(24, s1 * 0.6))); }
      if (s1 < 8 || !(g.zust === 'dienst' || (g.zust === 'scan' && g.t0 > 0.1))) continue;
      q = D3.bild(g.x, g.y, g.kind ? 1.55 : 2.2); if (!q.ok || q.x < -20 || q.x > W + 20 || q.y < OBEN || q.y > H) continue;
      var R = Math.max(5, Math.min(11, s1 * 0.24)), rl = Math.max(2.5, R * 0.45), pr = 1 - Math.max(0, g.t) / g.t0;
      c.lineWidth = rl + 2.6; c.strokeStyle = 'rgba(255,255,255,.95)'; kreis(c, q.x, q.y, R); c.stroke();
      c.lineWidth = rl; c.strokeStyle = 'rgba(31,44,79,.18)'; kreis(c, q.x, q.y, R); c.stroke();
      c.strokeStyle = tempoFarbe(g.t0); c.beginPath(); c.arc(q.x, q.y, R, -Math.PI / 2, -Math.PI / 2 + Math.max(0.05, pr) * Math.PI * 2); c.stroke();
    }
    c.lineCap = 'butt';
  }
  function karteHoehe() { return karte.id && karteEl ? (karte.h || karteEl.offsetHeight || 140) : 0; }
  function pulsAn(id) { pulsId = id; pulsBis = performance.now() + 380; }
  function schilder3(c) {
    knoepfe = [];
    var T = durchsatz(S), stau = T > 0 ? engpass(S) : '', bi = bauIndex(S), naechst = bi >= 0 ? F.st[bi] : '', klein = s1 < 10, winzig = s1 < 6.5, i, belegt = [];
    var oben = OBEN + 6, unten = H - UNTEN - (karte.id ? karteHoehe() + 30 : 6);
    var kand = [];
    for (i = 0; i < zonen.length; i++) {
      var z = zonen[i], l = lv(S, z.id), zust = !l ? (z.id === naechst ? 'naechst' : 'bau') : (z.id === stau ? 'stau' : '');
      if (zust === 'bau' && z.id !== auswahl && (winzig || s1 < 9)) continue;
      var q = z.art === 'abflug' ? D3.bild(z.cx, z.y1 - 1.2, 0.4) : D3.bild(z.cx, z.cy, D3.hoehe(z.id) + 0.4);
      if (!q.ok || q.x < -90 || q.x > W + 90 || q.y < oben + 34 || q.y > unten + 8) continue;
      var prio = z.id === auswahl ? 0 : zust === 'naechst' ? 1 : zust === 'stau' ? 2 : gwLetzt.best === z.id ? 3 : 5;
      kand.push({ z: z, l: l, zust: zust, x: q.x, y: q.y, prio: prio });
    }
    kand.sort(function (a, b) { return a.prio - b.prio || b.y - a.y; });
    function frei(r) { for (var j = 0; j < belegt.length; j++) { var b = belegt[j]; if (r[0] < b[2] && r[2] > b[0] && r[1] < b[3] && r[3] > b[1]) return false; } return true; }
    var flugGemalt = false;
    for (i = 0; i < kand.length; i++) {
      if (!flugGemalt && kand[i].prio > 3) { flugGemalt = true; flugSchilder3(c, belegt, frei, klein, winzig, oben, unten); }
      stationsPille(c, kand[i], belegt, frei, klein, oben);
    }
    if (!flugGemalt) flugSchilder3(c, belegt, frei, klein, winzig, oben, unten);
  }
  function flugSchilder3(c, belegt, frei, klein, winzig, oben, unten) {
    var i, q;
    if (!klein) for (i = 0; i < flugzeuge.length; i++) {   /* rollende Flieger: wohin, kommt an, wartet */
      var wf = flugzeuge[i], wt = wf.zust === 'rollt_ein' ? (wf.wartet ? '⏳ espera a que la puerta quede libre' : '🛬 rodando hacia la puerta') : wf.zust === 'rollt_aus' && wf.ziel ? '🛫 rumbo a ' + wf.ziel : '';
      if (!wt) continue;
      q = D3.bild(wf.x, wf.y, (wf.z || 0) * 34 + FLT[wf.typ].fw * 2.2 + 2);
      if (!q.ok || q.x < -120 || q.x > W + 120 || q.y < oben + 30 || q.y > unten) continue;
      var bw = textBreite(c, wt, '800 12.5px ' + SCHRIFT) + 22, r = [q.x - bw / 2, q.y - 27, q.x + bw / 2, q.y + 1];
      if (!frei(r)) continue; belegt.push(r); pille(c, q.x, q.y, wt);
    }
    var f = flieger;
    if (f && (f.zust === 'steht' || f.zust === 'dockt') && !winzig) {
      q = D3.bild(f.x, f.y, FT.fw * 2.3 + 2);
      if (q.ok && q.y > oben + 30 && q.y < unten && q.x > -100 && q.x < W + 100) {
        var fw2 = fluginfoBreite(c, f), x = Math.max(fw2 / 2 + 4, Math.min(W - fw2 / 2 - 4, q.x)), r2 = [x - fw2 / 2, q.y - 30, x + fw2 / 2, q.y + 2];
        if (frei(r2)) { belegt.push(r2); fluginfo(c, x, q.y, f); knoepfe.push({ x0: r2[0], y0: r2[1], x1: r2[2], y1: r2[3], art: 'karte', id: 'abflug' }); }
      }
    }
  }
  function stationsPille(c, k, belegt, frei, klein, oben) {
    var z = k.z, D = ST[z.id], l = k.l, zust = k.zust, best = gwLetzt.best === z.id && zust !== 'bau', gewaehlt = z.id === auswahl && auswahlT > 0;
    var name = klein ? '' : z.art === 'abflug' ? 'Salidas' : D.name.length > 13 ? (NAMEKURZ[z.id] || D.name.split(/[ -]/)[0]) : D.name;
    var lvT = l ? (klein ? String(l) : 'Nivel ' + l) : '', fN = '800 13px ' + SCHRIFT, fL = '900 11.5px ' + SCHRIFT, h = 30;
    var w = 34 + (name ? textBreite(c, name, fN) + 6 : 0) + (lvT ? textBreite(c, lvT, fL) + 18 : 0) + (zust === 'stau' ? textBreite(c, '¡Atasco!', fL) + 18 : 0) + (zust === 'bau' ? 16 : 0);
    var knopf = null;
    if (zust === 'naechst') { var bk = bauKosten(S, bauIndex(S)); knopf = { art: S.geld >= bk ? 'bau' : 'karte', t: '🏗️ ' + fmtGeld(bk) }; }
    else if (l && l < MAXSTUFE && S.geld >= ausbauKosten(S, z.id, l)) knopf = { art: 'kauf' };
    var kb = !knopf ? 0 : knopf.art === 'kauf' ? 30 : textBreite(c, knopf.t, '900 13px ' + SCHRIFT) + 22;
    var ganz = w + kb, x0 = Math.round(Math.max(4, Math.min(W - ganz - 4, k.x - ganz / 2))), y0 = Math.round(Math.max(oben, k.y - h - 9));
    var rect = [x0 - 4, y0 - 6, x0 + ganz + 4, y0 + h + 9];
    if (k.prio > 2 && !frei(rect)) return;
    belegt.push(rect);
    var p = z.id === pulsId ? Math.max(0, (pulsBis - performance.now()) / 380) : 0, sc = 1 + Math.sin(p * Math.PI) * 0.14;
    c.save();
    if (sc !== 1) { c.translate(x0 + ganz / 2, y0 + h / 2); c.scale(sc, sc); c.translate(-(x0 + ganz / 2), -(y0 + h / 2)); }
    var mx = Math.max(x0 + 14, Math.min(x0 + w - 14, k.x));
    c.fillStyle = 'rgba(20,30,55,.25)'; c.beginPath(); c.moveTo(mx - 6, y0 + h - 2); c.lineTo(mx + 6, y0 + h - 2); c.lineTo(mx, y0 + h + 8); c.closePath(); c.fill();
    c.fillStyle = zust === 'bau' ? 'rgba(244,246,250,.95)' : '#ffffff'; c.beginPath(); c.moveTo(mx - 6, y0 + h - 2); c.lineTo(mx + 6, y0 + h - 2); c.lineTo(mx, y0 + h + 6); c.closePath(); c.fill();
    if (best || gewaehlt) { c.fillStyle = gewaehlt ? 'rgba(255,196,40,.55)' : 'rgba(255,200,40,.42)'; rr(c, x0 - 4, y0 - 4, ganz + 8, h + 8, 19); c.fill(); }
    c.fillStyle = 'rgba(20,30,55,.22)'; rr(c, x0 + 1, y0 + 2, w, h, 15); c.fill();
    c.fillStyle = zust === 'bau' ? 'rgba(244,246,250,.95)' : '#ffffff'; rr(c, x0, y0, w, h, 15); c.fill();
    c.lineWidth = zust === 'stau' || zust === 'naechst' || best || gewaehlt ? 2.5 : 1.5;
    c.strokeStyle = zust === 'stau' ? '#e0453a' : zust === 'naechst' ? 'rgba(232,160,20,' + (0.6 + 0.4 * Math.sin(zeit * 4)).toFixed(3) + ')' : best || gewaehlt ? '#f2b627' : '#c9d6ea'; c.stroke();
    c.globalAlpha = zust === 'bau' ? 0.5 : 1; emo(c, D.sym, x0 + 17, y0 + h / 2, 18); c.globalAlpha = 1;
    var xx = x0 + 31;
    if (zust === 'bau') { emo(c, '🔒', xx + 5, y0 + h / 2, 11); xx += 16; }
    if (name) { text(c, name, xx, y0 + h / 2 + 0.5, 13, zust === 'bau' ? '#7d8aa0' : '#1f2c4f', null, 800, 'left'); xx += textBreite(c, name, fN) + 6; }
    if (lvT) { var tw = textBreite(c, lvT, fL) + 12; c.fillStyle = '#1f2c4f'; rr(c, xx, y0 + 6, tw, h - 12, 9); c.fill(); text(c, lvT, xx + tw / 2, y0 + h / 2 + 0.5, 11.5, '#ffffff', null, 900); xx += tw + 6; }
    if (zust === 'stau') { var sw = textBreite(c, '¡Atasco!', fL) + 12; c.fillStyle = '#e0453a'; rr(c, xx, y0 + 6, sw, h - 12, 9); c.fill(); text(c, '¡Atasco!', xx + sw / 2, y0 + h / 2 + 0.5, 11.5, '#ffffff', null, 900); }
    knoepfe.push({ x0: x0, y0: y0, x1: x0 + w, y1: y0 + h, art: 'karte', id: z.id });
    if (knopf && knopf.art === 'kauf') {   /* runder grüner Ausbau-Knopf direkt am Schild */
      var cx = x0 + w + 13, cy = y0 + h / 2, R = 16;
      c.fillStyle = '#2a7a1c'; kreis(c, cx, cy + 2, R); c.fill();
      var gr = c.createLinearGradient(0, cy - R, 0, cy + R); gr.addColorStop(0, '#9be86f'); gr.addColorStop(1, '#3ea52b');
      c.fillStyle = gr; kreis(c, cx, cy, R); c.fill(); c.lineWidth = 2; c.strokeStyle = '#ffffff'; c.stroke();
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(cx, cy - 9); c.lineTo(cx + 7.5, cy - 0.5); c.lineTo(cx + 3, cy - 0.5); c.lineTo(cx + 3, cy + 8); c.lineTo(cx - 3, cy + 8); c.lineTo(cx - 3, cy - 0.5); c.lineTo(cx - 7.5, cy - 0.5); c.closePath(); c.fill();
      knoepfe.push({ x0: cx - R - 3, y0: cy - R - 4, x1: cx + R + 4, y1: cy + R + 4, art: 'kauf', id: z.id });
    } else if (knopf) {   /* goldener Bauen-Knopf an der nächsten Baustelle */
      var bx = x0 + w - 6, bwid = kb + 6, by = y0 - 1, bh = h + 2, kann = knopf.art === 'bau';
      c.fillStyle = kann ? '#b56c10' : '#cdd6e3'; rr(c, bx, by + 3, bwid, bh, 16); c.fill();
      if (kann) { var g2 = c.createLinearGradient(0, by, 0, by + bh); g2.addColorStop(0, '#ffe27f'); g2.addColorStop(1, '#f7a52a'); c.fillStyle = g2; } else c.fillStyle = '#e9eef5';
      rr(c, bx, by, bwid, bh, 16); c.fill();
      text(c, knopf.t, bx + bwid / 2, by + bh / 2 + 0.5, 13, kann ? '#4a2a08' : '#7d8aa0', null, 900);
      knoepfe.push({ x0: bx, y0: by, x1: bx + bwid, y1: by + bh, art: knopf.art, id: z.id });
    }
    if (best && !klein) { c.fillStyle = '#ffe27f'; kreis(c, x0 + 3, y0 + 1, 9); c.fill(); emo(c, '💡', x0 + 3, y0 + 1, 12); }
    c.restore();
  }
  function knopfBei(px, py) {
    for (var i = knoepfe.length - 1; i >= 0; i--) { var k = knoepfe[i]; if (px >= k.x0 - 3 && px <= k.x1 + 3 && py >= k.y0 - 3 && py <= k.y1 + 3) return k; }
    return null;
  }
  function knopfDruecken(k) {
    if (k.art === 'kauf') { if (kaufen('st1:' + k.id)) pulsAn(k.id); return; }
    if (k.art === 'bau') { if (kaufen('bau:' + k.id)) pulsAn(k.id); return; }
    waehlen(k.id, false); ton('tipp');
  }
  function knopfLos(tippen) {
    if (!knopfHalt) return;
    var kh = knopfHalt; knopfHalt = null; halteStop();
    if (tippen && !gehalten) knopfDruecken(kh);
    gehalten = false;
  }
  function tippen3(px, py) {
    var i, best = null, bd = 34;
    for (i = 0; i < gaeste.length; i++) {
      var g = gaeste[i]; if (!g.promi || g.getippt) continue;
      var q = D3.bild(g.x, g.y, g.kind ? 0.8 : 1.1), d = Math.hypot(q.x - px, q.y - py); if (q.ok && d < bd) { bd = d; best = g; }
    }
    if (best) { promiTreffer(best); return; }
    var k = knopfBei(px, py); if (k) { knopfDruecken(k); return; }
    var l = [];
    if (flieger) l.push({ id: 'abflug', x0: flieger.x - FT.sp / 2, x1: flieger.x + FT.sp / 2, y0: flieger.y - FT.L / 2, y1: flieger.y + FT.L / 2, h: FT.fw * 2 + 1, vorrang: 4 });
    for (i = 0; i < zonen.length; i++) { var z = zonen[i]; l.push({ id: z.id, x0: z.x0, y0: z.y0, x1: z.x1, y1: z.y1, h: Math.min(D3.hoehe(z.id), 6) }); }
    var t = D3.treffer(px, py, l);
    if (t) { waehlen(t.id, false); ton('tipp'); }
    else if (karte.id) karteZu();
  }

  /* --- die Stationskarte: unten im Bild, großer Ausbau-Knopf --- */
  function modusHtml(mitText) {
    return '<span class="fh-modus" title="Cuántos niveles compra un toque en «Mejorar»">' + (mitText ? 'Por toque' : '') + [1, 10, 0].map(function (m) { return '<button type="button" data-modus="' + m + '" class="' + (S.modus === m ? 'fh-an' : '') + '">' + (m ? '×' + m : 'Máx') + '</button>'; }).join('') + '</span>';
  }
  function karteZeigen(id) {
    if (!karteEl || !ST[id]) return;
    var D = ST[id], l = lv(S, id), bi = bauIndex(S), F2 = fh(S), h, x = '<button type="button" class="fh-stk-x" data-a="karteZu" title="Cerrar">✕</button>';
    if (l) {
      h = '<div class="fh-stk-kopf"><div class="fh-sym">' + D.sym + '</div><div class="fh-info"><b>' + D.name + '<u class="fh-lv"></u></b><small><span class="fh-st"></span><span class="fh-gw" title="Cuánto dinero más por segundo da esta mejora"></span></small><div class="fh-mini"><i></i></div><small class="fh-mt"></small></div>' + x + '</div>' +
        '<div class="fh-stk-reihe"><button type="button" class="fh-kauf" data-kauf="st:' + id + '"><span class="fh-ks"></span><b class="fh-kb"></b></button>' + modusHtml(false) + '</div>';
    } else if (bi >= 0 && F2.st[bi] === id) {
      h = '<div class="fh-stk-kopf"><div class="fh-sym">' + D.sym + '</div><div class="fh-info"><b>Nuevo: ' + D.name + '</b><small>' + D.txt + '<span class="fh-gw"></span></small></div>' + x + '</div>' +
        '<div class="fh-stk-reihe"><button type="button" class="fh-kauf fh-bauen" data-kauf="bau:' + id + '"><span>🏗️ Construir ya</span><b>' + fmtGeld(bauKosten(S, bi)) + '</b></button></div>';
    } else {
      var vor = bi >= 0 ? ST[F2.st[bi]] : null;
      h = '<div class="fh-stk-kopf"><div class="fh-sym" style="filter:grayscale(1);opacity:.7">' + D.sym + '</div><div class="fh-info"><b>🔒 ' + D.name + '</b><small>' + D.txt + '</small>' + (vor ? '<small>Llega más tarde – antes toca: ' + vor.sym + ' ' + vor.name + '</small>' : '') + '</div>' + x + '</div>' +
        (vor ? '<div class="fh-stk-reihe"><button type="button" class="fh-k fh-stk-hin" data-a="zurBaustelle">🏗️ Ir a la obra</button></div>' : '');
    }
    karteEl.className = 'fh-stk'; karteEl.innerHTML = h; karteEl.hidden = false; root.classList.add('fh-stk-auf');
    karte.id = id; karte.z = { el: karteEl, alt: {} };
    tippZiel = bestesZiel(); gwLetzt = gewinnRechnen();
    zeileAkt(id, karte.z, engpass(S), durchsatz(S), gwLetzt, true);
    karte.h = karteEl.offsetHeight;
  }
  function karteZu() {
    if (!karte.id) return;
    karte.id = ''; karte.z = null; karte.h = 0;
    if (karteEl) karteEl.hidden = true;
    root.classList.remove('fh-stk-auf'); auswahlT = Math.min(auswahlT, 0.6);
  }

  /* ================= Bedienen: Wischen, Zoomen, Tippen ================= */
  var zeiger = {}, ziehen = null, pinch = null, wischGesehen = !!(S.gesehen && S.gesehen.wisch);
  function weltPunkt(e) { var r = cv.getBoundingClientRect(), s = skala(); return { x: cam.x + (e.clientX - r.left) / s, y: cam.y + (e.clientY - r.top) / s }; }
  cv.addEventListener('pointerdown', function (e) {
    zeiger[e.pointerId] = { x: e.clientX, y: e.clientY };
    try { cv.setPointerCapture(e.pointerId); } catch (e2) {}
    var ids = Object.keys(zeiger);
    if (ids.length === 2) { var a = zeiger[ids[0]], b = zeiger[ids[1]]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z }; ziehen = null; knopfLos(false); return; }
    var now = performance.now(), r0 = cv.getBoundingClientRect();
    if (D3 && ids.length === 1) {   /* der runde grüne ⬆ über einer Station: antippen = 1 Stufe, gedrückt halten = immer weiter */
      var kn = knopfBei(e.clientX - r0.left, e.clientY - r0.top);
      if (kn && kn.art === 'kauf') {
        knopfHalt = kn; gehalten = false; halteStop(); ziehen = null;
        halteT = setTimeout(function () { halteI = setInterval(function () { if (kaufen('st1:' + kn.id, true)) { gehalten = true; ton('kauf'); pulsAn(kn.id); } else halteStop(); }, 110); }, 420);
        return;
      }
    }
    ziehen = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, t: now, weg: 0, lx: e.clientX, ly: e.clientY, lt: now, lcx: cam.x, lcy: cam.y };
    if (D3) ziehen.g = D3.boden(e.clientX - r0.left, e.clientY - r0.top);
    cam.zx = cam.zy = null; cam.vx = cam.vy = 0;
  });
  cv.addEventListener('pointermove', function (e) {
    if (!zeiger[e.pointerId]) return;
    zeiger[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(zeiger);
    if (pinch && ids.length === 2) { var a = zeiger[ids[0]], b = zeiger[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y), r = cv.getBoundingClientRect(); zoomAuf(pinch.z * d / Math.max(20, pinch.d), (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); return; }
    if (!ziehen) return;
    var dx = e.clientX - ziehen.x, dy = e.clientY - ziehen.y, s = skala();
    ziehen.weg = Math.max(ziehen.weg, Math.abs(dx) + Math.abs(dy));
    var now = performance.now(), dt = (now - ziehen.lt) / 1000;
    if (D3 && ziehen.g) {   /* 3D: der angefasste Bodenpunkt bleibt unter dem Finger */
      var r1 = cv.getBoundingClientRect(), g1 = D3.boden(e.clientX - r1.left, e.clientY - r1.top);
      cam.x += ziehen.g.x - g1.x; cam.y += ziehen.g.y - g1.y; camBegrenzen();
      if (dt > 0.008) { cam.vx = (cam.x - ziehen.lcx) / dt; cam.vy = (cam.y - ziehen.lcy) / dt; ziehen.lcx = cam.x; ziehen.lcy = cam.y; ziehen.lt = now; }
    } else {
      cam.x = ziehen.cx - dx / s; cam.y = ziehen.cy - dy / s; camBegrenzen();
      if (dt > 0) { cam.vx = -(e.clientX - ziehen.lx) / s / dt; cam.vy = -(e.clientY - ziehen.ly) / s / dt; ziehen.lx = e.clientX; ziehen.ly = e.clientY; ziehen.lt = now; }
    }
    if (ziehen.weg > 30 && !wischGesehen) { wischGesehen = true; S.gesehen.wisch = 1; wischEl.hidden = true; }
  });
  function los(e) {
    var war = zeiger[e.pointerId]; delete zeiger[e.pointerId];
    if (knopfHalt) { knopfLos(true); return; }
    if (pinch) { if (Object.keys(zeiger).length < 2) pinch = null; ziehen = null; return; }
    if (!ziehen || !war) return;
    var kurz = ziehen.weg < 10 && performance.now() - ziehen.t < 500;
    if (kurz) { cam.vx = cam.vy = 0; if (D3) { var r2 = cv.getBoundingClientRect(); tippen3(e.clientX - r2.left, e.clientY - r2.top); } else tippen(weltPunkt(e)); }
    else if (performance.now() - ziehen.lt > 80) cam.vx = cam.vy = 0;
    ziehen = null;
  }
  cv.addEventListener('pointerup', los);
  cv.addEventListener('pointercancel', function (e) { delete zeiger[e.pointerId]; ziehen = null; pinch = null; knopfLos(false); });
  cv.addEventListener('wheel', function (e) {
    e.preventDefault();
    var r = cv.getBoundingClientRect();
    if (e.ctrlKey || (!e.shiftKey && Math.abs(e.deltaY) >= Math.abs(e.deltaX))) zoomAuf(cam.z * Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
    else { var s = skala(); cam.x += (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) / s; cam.zx = cam.zy = null; camBegrenzen(); }
  }, { passive: false });
  function tippen(p) {
    var rad = Math.max(1.3, 26 / skala()), i;
    for (i = 0; i < gaeste.length; i++) { var g = gaeste[i]; if (g.promi && !g.getippt && Math.hypot(p.x - g.x, p.y - g.y) < rad) { promiTreffer(g); return; } }
    if (flieger && Math.abs(p.x - flieger.x) < FT.sp / 2 && Math.abs(p.y - flieger.y) < FT.L / 2) { waehlen('abflug', false); ton('tipp'); return; }
    for (i = zonen.length - 1; i >= 0; i--) { var z = zonen[i]; if (p.x >= z.x0 && p.x < z.x1 && p.y >= z.y0 && p.y < z.y1) { waehlen(z.id, false); ton('tipp'); return; } }
  }
  function aufklappen() { if (S.klein) { S.klein = false; groesseAnpassen(); sichern(); } }
  function waehlen(id, kamera) {
    auswahl = id; auswahlT = 2.4;
    if (D3) karteZeigen(id);   /* 3D: unten geht die Karte der Station auf – dort wird ausgebaut */
    else { aufklappen(); if (S.tab !== 'b') zeigeTab('b'); }
    var zeile = S.tab === 'b' && (quer || !S.klein) ? liste.querySelector('[data-k="' + id + '"]') : null;
    if (zeile) { zeile.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); blitzeZeile(id); }
    var z = zonenNach[id];
    if (kamera) { if (z) camZu(z.cx, z.cy); }
    else if (D3 && z && karte.id) {   /* liegt die Station unter der Karte, rückt das Bild ein Stück */
      var q = D3.bild(z.cx, z.cy, 0);
      if (!q.ok || q.y > H - UNTEN - karteHoehe() - 24 || q.y < OBEN + 30) camZu(z.cx, z.cy);
    }
  }
  function promiTreffer(g) {
    g.getippt = true; g.promi = false; g.farbe = pick(PASSFARBEN);
    var e = Math.max(rate(S) * 50, 20 * KF(S.fh));
    S.geld += e; S.verdient += e; S.gesamt += e; S.promi++; S.promiHier = (S.promiHier || 0) + 1;
    konfetti(g.x, g.y, 30); geldPop(g.x, g.y - 1.2, e, true); ton('gold'); vib(25);
    toast(pick(['⭐ ¡Un famoso! Hora de autógrafos: +', '⭐ Llegó una estrella – todos quieren una foto: +', '⭐ Visita famosa: +']) + fmtGeld(e));
    aufgabenPruefen(); kopfAktualisieren();
  }

  /* ---- Lageplan oben (Sprung zu jeder Station) ---- */
  function planBauen() {
    planEl.innerHTML = zonen.filter(function (z) { return z.art !== 'feld'; }).map(function (z) { return '<button type="button" class="fh-pl" data-plan="' + z.id + '" title="' + ST[z.id].name + '">' + ST[z.id].sym + '</button>'; }).join('');
  }
  var planAlt = '';
  function planAktualisieren() {
    var s = skala(), a = cam.x, b = cam.x + W / s, c0 = cam.y + 46 / s, d = cam.y + H / s, stau = engpass(S);
    var key = Math.round(a) + ':' + Math.round(b) + ':' + Math.round(c0) + ':' + Math.round(d) + ':' + stau + ':' + anzahlGebaut(S);
    if (key === planAlt) return; planAlt = key;
    [].forEach.call(planEl.children, function (el) {
      var z = zonenNach[el.getAttribute('data-plan')]; if (!z) return;
      el.classList.toggle('fh-sicht', z.x1 > a + 1 && z.x0 < b - 1 && z.y1 > c0 + 1 && z.y0 < d - 1);
      el.classList.toggle('fh-bau', !lv(S, z.id));
      el.classList.toggle('fh-stau', z.id === stau && durchsatz(S) > 0);
    });
  }
  planEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-plan]'); if (!b) return;
    var z = zonenNach[b.getAttribute('data-plan')]; if (!z) return;
    camZu(z.cx, z.cy); ton('tipp');
    waehlen(z.id, false);
  });
  function szeneStartFlieger() { startGaeste(); flieger = neuerFlieger(true); flugzeuge.push(flieger); }
  function szeneStart() {
    if (S.cam2 && isFinite(S.cam2.x) && isFinite(S.cam2.y)) { cam.x = S.cam2.x; cam.y = S.cam2.y; camBegrenzen(); } else camAufStart();
    szeneStartFlieger();
  }

  /* ================= Kaufen ================= */
  function kaufInfo(kk) {
    var p = kk.split(':'), id = p[1];
    if (p[0] === 'bau') { var i = fh(S).st.indexOf(id); return { kosten: bauKosten(S, i), n: 1, ok: bauIndex(S) === i }; }
    if (p[0] === 'st' || p[0] === 'st1') {   /* st1 = genau eine Stufe (runder ⬆-Knopf über der Station) */
      var l = lv(S, id); if (!l || l >= MAXSTUFE) return { kosten: 0, n: 0, voll: l >= MAXSTUFE };
      var n = p[0] === 'st1' ? 1 : S.modus === 0 ? Math.max(1, ausbauMax(S, id, S.geld)) : Math.min(S.modus, MAXSTUFE - l);
      return { kosten: ausbauSumme(S, id, n), n: n, ok: true };
    }
    if (p[0] === 'laden') { var L = LADEN.filter(function (x) { return x.id === id; })[0], lv2 = S.laden[id]; return { kosten: ladenKosten(lv2), n: 1, ok: lv2 < L.max, voll: lv2 >= L.max, stern: true }; }
    return { kosten: Infinity, n: 0 };
  }
  function kaufen(kk, still) {
    var I = kaufInfo(kk), p = kk.split(':'), id = p[1];
    if (!I.ok || I.voll) return false;
    if (I.stern) {
      if (S.sterne < I.kosten) { if (!still) { ton('nein'); toast('Necesitas ⭐ ' + I.kosten + ' – las estrellas se ganan con tareas.'); } return false; }
      S.sterne -= I.kosten; S.laden[id]++; ton('stern'); skHops(); aktualisiereListe(); kopfAktualisieren(); sichern(); return true;
    }
    if (S.geld < I.kosten - 1e-9) { if (!still) { ton('nein'); toast('Ahorra ' + fmtGeld(I.kosten - S.geld) + ' más – ¡se junta solo!'); } return false; }
    S.geld -= I.kosten;
    if (p[0] === 'bau') {
      S.st[id] = 1; ton('bau'); vib(20);
      konfettiZone(zonenNach[id] || zonenNach.abflug, 40);
      toast(ST[id].sym + ' ' + ST[id].name + ' – ¡ya funciona! ' + (ST[id].art === 'extra' ? ST[id].txt : 'Da dinero desde ahora.'), 3200);
      cacheLeeren(); waehlen(id, true); baueListe();
      if (komplett(S)) setTimeout(function () { if (!dead) zeigeKomplett(); }, 900);
    } else {
      var alt = lv(S, id); S.st[id] = alt + I.n; if (!still) ton('kauf');
      MEILEN.forEach(function (m) { if (alt < m && S.st[id] >= m) meilenstein(id, m); });
      if (id === 'abflug') [10, 25, 50, 100].forEach(function (m, j) { if (alt < m && S.st[id] >= m) { var ziel = fh(S).ziele[j + 1]; setTimeout(function () { toast('🌍 ¡Nuevo destino: ' + ziel + '!', 3200); }, 700); } });
      if (sichtZahl(alt) !== sichtZahl(S.st[id]) || (id === 'gate' && Math.floor(alt / 3) !== Math.floor(S.st[id] / 3))) cacheLeeren();
    }
    geldHops(); aktualisiereListe(); kopfAktualisieren(); aufgabenPruefen(); sichern();
    return true;
  }
  function meilenstein(id, m) {
    var D = ST[id];
    konfettiZone(zonenNach[id] || zonenNach.abflug, 50); ton('meile'); vib(30);
    toast('🎉 ' + D.sym + ' ' + D.name + ' nivel ' + m + ': ' + (meileArt(m) === 'tempo' ? '¡el doble de rápido!' : '¡da el doble!'), 3200);
  }

  /* ---- Aufgaben ---- */
  var aufSchluessel = '';
  function aufgabenPruefen() {
    var Q2 = aufgaben(S), gezeigt = 0, punkt = false;
    for (var i = 0; i < Q2.length && gezeigt < 3; i++) { if (S.auf[i]) continue; gezeigt++; if (aufStand(S, Q2[i]) >= 1) punkt = true; }
    var key = S.fh + ':' + S.auf.join(',') + ':' + Q2.map(function (q, j) { return S.auf[j] ? 'x' : Math.floor(aufStand(S, q) * 20); }).slice(0, 40).join('');
    if (key !== aufSchluessel) { aufSchluessel = key; aufgabenZeigen(); }
    return punkt;
  }
  function aufgabenZeigen() {
    var Q2 = aufgaben(S), h = '', n = 0;
    for (var i = 0; i < Q2.length && n < 3; i++) {
      if (S.auf[i]) continue; n++;
      var q = Q2[i], st = aufStand(S, q), ok = st >= 1;
      h += '<button type="button" class="fh-a1' + (ok ? ' fh-ok' : '') + '" data-auf="' + i + '"><em>' + aufText(S, q) + '</em><div class="fh-mini"><i style="width:' + Math.round(st * 100) + '%"></i></div><small><span>' + (ok ? '✅ ¡Recoger!' : Math.round(st * 100) + ' %') + '</span><span>⭐ ' + q.st + '</span></small></button>';
    }
    if (!n) h = '<div class="fh-hinweis" style="padding:4px">Todas las tareas hechas – ¡genial! 🎉</div>';
    kartenEl.innerHTML = h;
  }
  function aufgabeAbholen(i) {
    var Q2 = aufgaben(S), q = Q2[i]; if (!q || S.auf[i]) return;
    if (aufStand(S, q) < 1) { ton('tipp'); toast('Todavía no: ' + aufText(S, q)); if (q.id) waehlen(q.id, true); return; }
    S.auf[i] = true; S.sterne += q.st; S.sterneGes += q.st; ton('stern'); skHops(); konfettiMitte(30);
    toast('⭐ +' + q.st + ' – ¡tarea cumplida!'); aufSchluessel = ''; aufgabenPruefen(); kopfAktualisieren(); aktualisiereListe(); sichern();
  }

  /* ================= Liste rechts ================= */
  function zeigeTab(t) {
    S.tab = t; [].forEach.call(root.querySelectorAll('.fh-tab'), function (b) { b.classList.toggle('fh-an', b.getAttribute('data-tab') === t); });
    baueListe(); liste.scrollTop = 0;
  }
  function listenReihenfolge() {   /* wie die Gäste laufen, Vorfeld-Extras am Ende */
    var F2 = fh(S), r = [];
    zonen.forEach(function (z) { if (F2.st.indexOf(z.id) >= 0) r.push(z.id); });
    F2.st.forEach(function (id) { if (r.indexOf(id) < 0) r.push(id); });
    return r;
  }
  var zeilen = {};
  function baueListe() {
    zeilen = {};
    var h = '';
    if (S.tab === 'b') {
      var modusH = modusHtml(true);
      var bi = bauIndex(S), F2 = fh(S);
      if (bi >= 0) {
        var nid = F2.st[bi], D = ST[nid];
        h += '<div class="fh-zeile fh-neu" data-k="' + nid + '"><div class="fh-sym">' + D.sym + '</div><div class="fh-info"><b>Nuevo: ' + D.name + '</b><small>' + D.txt + '<span class="fh-gw"></span></small></div>' +
          '<button type="button" class="fh-kauf fh-bauen" data-kauf="bau:' + nid + '"><span>🏗️ Construir</span><b>' + fmtGeld(bauKosten(S, bi)) + '</b></button></div>';
      } else {
        h += '<div class="fh-zeile fh-neu" style="border-style:solid;border-color:#3c7f26;background:#eefbe6"><div class="fh-sym">🎉</div><div class="fh-info"><b>¡Aeropuerto completo!</b><small>Todos los puestos están listos. ¡Al siguiente aeropuerto, más grande!</small></div>' +
          '<button type="button" class="fh-kauf" data-a="weiter"><span>✈️</span><b>Seguir</b></button></div>';
      }
      h += '<div class="fh-zt"><span>Tus puestos</span>' + modusH + '</div>';
      listenReihenfolge().forEach(function (id) {
        if (!lv(S, id)) return;
        var D2 = ST[id];
        h += '<div class="fh-zeile" data-k="' + id + '"><div class="fh-sym">' + D2.sym + '</div><div class="fh-info"><b>' + D2.name + '<u class="fh-lv"></u></b><small><span class="fh-st"></span><span class="fh-gw" title="Cuánto dinero más por segundo da esta mejora"></span></small><div class="fh-mini"><i></i></div></div>' +
          '<button type="button" class="fh-kauf" data-kauf="st:' + id + '"><span class="fh-ks"></span><b class="fh-kb"></b></button></div>';
      });
      var spaeter = F2.st.filter(function (id) { return !lv(S, id); }).slice(1);
      if (spaeter.length) {
        h += '<div class="fh-zt">Lo próximo</div>';
        spaeter.slice(0, 3).forEach(function (id) { h += '<div class="fh-zeile fh-zu"><div class="fh-sym">' + ST[id].sym + '</div><div class="fh-info"><b>🔒 ' + ST[id].name + '</b><small>' + ST[id].txt + '</small></div></div>'; });
        if (spaeter.length > 3) h += '<div class="fh-hinweis">… y ' + (spaeter.length - 3) + ' puestos más.</div>';
      }
    } else if (S.tab === 's') {
      h += '<div class="fh-hinweis">⭐ Las estrellas se ganan con <b>tareas</b>, el regalo diario y cada aeropuerto terminado. Lo que compras aquí es <b>para siempre</b> – también en cada aeropuerto nuevo.</div>';
      LADEN.forEach(function (L) {
        h += '<div class="fh-zeile" data-k="laden:' + L.id + '"><div class="fh-sym">' + L.sym + '</div><div class="fh-info"><b>' + L.name + '<u class="fh-lv"></u></b><small>' + L.je + '</small><small class="fh-st"></small></div>' +
          '<button type="button" class="fh-kauf fh-stern" data-kauf="laden:' + L.id + '"><span class="fh-ks"></span><b class="fh-kb"></b></button></div>';
      });
    } else {
      h += '<div class="fh-hinweis">Aquí ves todos los aeropuertos. Cuando un aeropuerto tiene <b>todos los puestos construidos</b>, pasas al siguiente – aviones más grandes, más tiendas, más dinero. Con <b>▶ Volar allí</b> sigues jugando en cualquier aeropuerto ya alcanzado – cada uno guarda su propio progreso.</div>';
      h += '<div class="fh-rlegende"><i class="fh-an">★</i> todos los puestos · <i class="fh-an">★★</i> todos desde nivel 25 · <i class="fh-an">★★★</i> todos desde nivel 50</div>';
      for (var a = 0; a < Math.max(FH.length, S.fhMax + 2); a++) {
        var Fa = flughafen(a), hier = a === S.fh, zu = a > S.fhMax;
        var zh = '';
        if (hier) { var nz = zielZahl(S); zh = '<div class="fh-ziele">' + Fa.ziele.map(function (zz, j) { return '<span class="' + (j < nz ? 'fh-offen' : '') + '">' + (j < nz ? '✈️ ' : '🔒 ') + zz + '</span>'; }).join('') + '</div><small>Nuevos destinos con «Salidas» en nivel 10, 25, 50 y 100.</small>'; }
        var stA = hier ? S.st : S.hafen[a] && S.hafen[a].st, nS = zu ? 0 : stA ? hafenSterne(stA, Fa) : 1, sh = '';
        for (var q = 0; q < 3; q++) sh += '<i' + (q < nS ? ' class="fh-an"' : '') + '>★</i>';
        var rek = !zu && S.rekord[a] ? ' · 🏆 ' + fmtGeld(S.rekord[a]) + '/Sek.' : '';
        var knopf = hier ? '<span class="fh-hierschild">📍 Estás aquí</span>' : zu ? '' : '<button type="button" class="fh-k fh-gruen fh-hin" data-a="reisen" data-n="' + a + '">▶ Volar allí</button>';
        h += '<div class="fh-reise' + (hier ? ' fh-hier' : '') + (zu ? ' fh-zu' : '') + '"><div class="fh-sym">' + Fa.sym + '</div><div class="fh-info"><b>' + (zu ? '🔒 ' : '') + Fa.name + '</b>' +
          (zu ? '' : '<div class="fh-rsterne">' + sh + '<small>' + rek + '</small></div>') +
          '<small>' + Fa.st.length + ' puestos · aviones de ' + Fa.sitze + ' plazas' + (hier ? ' · ' + anzahlGebaut(S) + ' construidos' : '') + '</small>' +
          (zu ? '<small>Se abre cuando ' + flughafen(a - 1).name + ' esté completo.</small>' : '') + zh + '</div>' + knopf + '</div>';
      }
      h += '<div class="fh-hinweis" style="margin-top:8px">✈️ Tu aerolínea: <b>' + esc(S.linie.name) + '</b> – cambia nombre y color en «☰ Más».</div>';
    }
    liste.innerHTML = h;
    [].forEach.call(liste.querySelectorAll('.fh-zeile[data-k]'), function (z) { zeilen[z.getAttribute('data-k')] = { el: z, alt: {} }; });
    aktualisiereListe();
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function setze(z, feld, wert, wie) { if (z.alt[feld] === wert) return; z.alt[feld] = wert; wie(wert); }
  var tippZiel = '';
  function bestesZiel() {   /* worauf zeigt der 👆? zuerst: neue Station, wenn bezahlbar; sonst der Engpass; sonst das Lohnendste */
    var bi = bauIndex(S);
    if (bi >= 0 && S.geld >= bauKosten(S, bi)) return 'bau:' + fh(S).st[bi];
    var stau = engpass(S);
    if (stau && S.geld >= ausbauKosten(S, stau, lv(S, stau))) return 'st:' + stau;
    var F2 = fh(S), best = '', bw = 0, r0 = rate(S);
    for (var i = 0; i < F2.st.length; i++) {
      var id = F2.st[i], l = lv(S, id); if (!l || l >= MAXSTUFE) continue;
      var kk = ausbauKosten(S, id, l); if (kk > S.geld) continue;
      S.st[id] = l + 1; var w = (rate(S) - r0) / kk; S.st[id] = l; if (w > bw) { bw = w; best = 'st:' + id; }
    }
    return best;
  }
  /* Was bringt welcher Kauf? Mehr Geld pro Sekunde (genau gerechnet) und wie schnell er sich bezahlt macht */
  function gewinnRechnen() {
    var r0 = rate(S), F2 = fh(S), bi = bauIndex(S), g = {}, best = '', bw = Infinity;
    for (var i = 0; i < F2.st.length; i++) {
      var id = F2.st[i], l = lv(S, id), k, n;
      if (!l) {
        if (i !== bi) continue;
        k = bauKosten(S, i); var alt = S.st[id]; S.st[id] = 1; var gb = rate(S) - r0; if (alt === undefined) delete S.st[id]; else S.st[id] = alt;
        g[id] = gb;
        if (gb > 0 && k / gb < bw) { bw = k / gb; best = id; }
        continue;
      }
      if (l >= MAXSTUFE) continue;
      var I = kaufInfo('st:' + id); n = I.n; k = I.kosten;
      S.st[id] = l + n; var gs = rate(S) - r0; S.st[id] = l;
      g[id] = gs;
      if (gs > 0 && k / gs < bw) { bw = k / gs; best = id; }
    }
    return { g: g, best: best, sek: bw };
  }
  function gewinnText(x) { return x > 0 ? '📈 +' + fmtGeld(x) + '/Sek.' : ''; }
  function aktualisiereListe() {
    var stau = engpass(S), T = durchsatz(S);
    tippZiel = bestesZiel();
    var GW = S.tab === 'b' || D3 ? gewinnRechnen() : { g: {}, best: '' };
    gwLetzt = GW;
    for (var key in zeilen) zeileAkt(key, zeilen[key], stau, T, GW, false);
    if (karte.id && karte.z) zeileAkt(karte.id, karte.z, stau, T, GW, true);
  }
  function zeileAkt(key, z, stau, T, GW, istKarte) {
    var el = z.el, btn = el.querySelector('.fh-kauf');
    {
      if (key.indexOf('laden:') === 0) {
        var id = key.slice(6), L = LADEN.filter(function (x) { return x.id === id; })[0], l = S.laden[id], I = kaufInfo('laden:' + id);
        setze(z, 'lv', l, function (v) { el.querySelector('.fh-lv').textContent = v + '/' + L.max; });
        setze(z, 'st', L.wert(l, S), function (v) { el.querySelector('.fh-st').textContent = v; });
        setze(z, 'kb', I.voll ? 'al máx.' : '⭐ ' + I.kosten, function (v) { el.querySelector('.fh-kb').textContent = v; el.querySelector('.fh-ks').textContent = I.voll ? '✓ Listo' : '⬆ Comprar'; });
        setze(z, 'nein', I.voll ? 'f' : S.sterne < I.kosten ? 'n' : 'j', function (v) { btn.classList.toggle('fh-nein', v === 'n'); btn.classList.toggle('fh-fertig', v === 'f'); btn.classList.toggle('fh-stern', v !== 'f'); });
        return;
      }
      if (S.tab === 'b' || istKarte) {
        setze(z, 'gw', gewinnText(GW.g[key] || 0), function (v) { var s3 = el.querySelector('.fh-gw'); if (s3) s3.textContent = v; });
        var istBest = GW.best === key, sparen = istBest && S.geld < kaufInfo((lv(S, key) ? 'st:' : 'bau:') + key).kosten;
        setze(z, 'best', istBest ? (sparen ? 's' : 'j') : '', function (v) { el.classList.toggle('fh-best', !!v); el.classList.toggle('fh-sparen', v === 's'); });
      }
      if (!lv(S, key)) {   /* Neu-Zeile */
        if (btn) { var bk = bauKosten(S, fh(S).st.indexOf(key)); setze(z, 'nein', S.geld >= bk, function (v) { btn.classList.toggle('fh-nein', !v); btn.classList.toggle('fh-bauen', v); }); setze(z, 'tipp', tippZiel === 'bau:' + key, function (v) { btn.classList.toggle('fh-tipp', v); }); }
        return;
      }
      var D = ST[key], lv2 = lv(S, key), I2 = kaufInfo('st:' + key), nm = naechsteMeile(lv2), vm = vorigeMeile(lv2);
      setze(z, 'lv', lv2, function (v) { el.querySelector('.fh-lv').textContent = 'Nivel ' + v; });
      var status;
      if (D.art === 'fluss') status = (key === stau && T > 0) ? '🔴 ¡Atasco!' : '👥 ' + fmtZahl(Math.round(Math.min(kap(S, key), 9e15) * 60)) + ' viajeros/min';
      else if (D.art === 'laden') status = '🛍️ ' + Math.round(Math.min(1, ladenGaeste(S, key) / Math.max(1e-9, T)) * 100) + ' % compra aquí';
      else status = '✓ ' + D.txt.split(':').pop().trim();
      if (key === 'abflug') status = (key === stau && T > 0 ? '🔴 ¡Faltan vuelos!' : '✈️ ' + fmtZahl(Math.round(kap(S, key) * 60)) + ' plazas/min');
      setze(z, 'st', status, function (v) { var s2 = el.querySelector('.fh-st'); s2.textContent = v; s2.classList.toggle('fh-stau', v.indexOf('🔴') === 0); });
      setze(z, 'mi', nm ? Math.round((lv2 - vm) / (nm - vm) * 100) : 100, function (v) { el.querySelector('.fh-mini i').style.width = v + '%'; });
      setze(z, 'mt', nm ? 'Al nivel ' + nm + ': ' + (meileArt(nm) === 'tempo' ? 'el doble de rápido' : 'el doble de dinero') : 'Nivel máximo alcanzado', function (v) { el.querySelector('.fh-mini').title = v; var mt = el.querySelector('.fh-mt'); if (mt) mt.textContent = v; });
      if (I2.voll) { setze(z, 'kb', 'al máx.', function () { el.querySelector('.fh-kb').textContent = 'Nivel 100'; el.querySelector('.fh-ks').textContent = '✓ Listo'; btn.classList.add('fh-fertig'); }); return; }
      setze(z, 'kb', fmtGeld(I2.kosten) + '|' + I2.n, function () { el.querySelector('.fh-kb').textContent = fmtGeld(I2.kosten); el.querySelector('.fh-ks').textContent = '⬆ Mejorar' + (I2.n > 1 ? ' ×' + I2.n : ''); });
      setze(z, 'nein', S.geld >= I2.kosten, function (v) { btn.classList.toggle('fh-nein', !v); });
      setze(z, 'tipp', tippZiel === 'st:' + key, function (v) { btn.classList.toggle('fh-tipp', v); });
    }
  }
  function blitzeZeile(k2) { var z = zeilen[k2]; if (!z) return; z.el.classList.remove('fh-blitz'); void z.el.offsetWidth; z.el.classList.add('fh-blitz'); }
  /* gedrückt halten = immer weiter kaufen */
  var halteT = 0, halteI = 0, gehalten = false;
  function halteStop() { clearTimeout(halteT); clearInterval(halteI); halteT = halteI = 0; }
  function haltenAn(bereich) {
    bereich.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('[data-kauf]'); if (!b || b.getAttribute('data-kauf').indexOf('st:') !== 0) return;
      gehalten = false; halteStop();
      halteT = setTimeout(function () { halteI = setInterval(function () { if (kaufen(b.getAttribute('data-kauf'), true)) { gehalten = true; b.classList.remove('fh-pop'); void b.offsetWidth; b.classList.add('fh-pop'); ton('kauf'); } else halteStop(); }, 110); }, 420);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { bereich.addEventListener(ev, halteStop); });
  }
  haltenAn(liste);
  if (karteEl) haltenAn(karteEl);
  var hopsT = 0;
  function geldHops(gross) { if (hopsT) return; gzEl.classList.add('fh-hops'); hopsT = setTimeout(function () { gzEl.classList.remove('fh-hops'); hopsT = 0; }, gross ? 260 : 130); }
  function skHops() { skEl.classList.remove('fh-hops'); void skEl.offsetWidth; skEl.classList.add('fh-hops'); }
  function kopfAktualisieren() {
    var F2 = fh(S), n = anzahlGebaut(S);
    gzEl.textContent = fmtGeld(S.geld);
    var r0 = rate(S), r = r0 * (turboAn() ? 2 : 1);
    if (r0 > (S.rekord[S.fh] || 0)) S.rekord[S.fh] = r0;
    rateEl.textContent = (turboAn() ? '🚀 ' : '') + '+' + fmtGeld(r) + (root.classList.contains('fh-eng') ? ' por seg.' : ' por segundo');
    rateEl.classList.toggle('fh-turbo-an', turboAn());
    szEl.textContent = S.sterne;
    onEl.textContent = F2.sym + ' ' + F2.kurz;
    osEl.textContent = n + '/' + F2.st.length + ' puestos';
    obEl.style.width = Math.round(n / F2.st.length * 100) + '%';
    weiterEl.hidden = !komplett(S);
    var ak = S.turbo.akkus; tzEl.textContent = turboAn() ? Math.ceil((S.turbo.bis - Date.now()) / 60000) + "'" : ak;
    turboEl.classList.toggle('fh-an', turboAn()); turboEl.classList.toggle('fh-leer', !turboAn() && !ak);
    var dot = aufgabenPruefen();
    var stern = LADEN.some(function (L) { return S.laden[L.id] < L.max && S.sterne >= ladenKosten(S.laden[L.id]); });
    root.querySelector('[data-tab=s]').classList.toggle('fh-punkt', stern && S.tab !== 's');
    root.querySelector('[data-a=mehr]').classList.toggle('fh-punkt', geschenkFaellig());
    void dot;
  }

  /* ---- Turbo „Ferienansturm“ ---- */
  function turboAn() { return Date.now() < S.turbo.bis; }
  function turboNachladen() {
    var now = Date.now(), T = S.turbo;
    if (T.akkus >= 3) { T.naechster = 0; return; }
    if (!T.naechster) T.naechster = now + 20 * 60000;
    while (T.akkus < 3 && T.naechster && now >= T.naechster) { T.akkus++; T.naechster = T.akkus < 3 ? T.naechster + 20 * 60000 : 0; }
  }
  function turboStarten() {
    if (turboAn()) { toast('🚀 El turbo ya está activo – quedan ' + Math.ceil((S.turbo.bis - Date.now()) / 60000) + ' minutos.'); return; }
    if (!S.turbo.akkus) { var m = S.turbo.naechster ? Math.max(1, Math.ceil((S.turbo.naechster - Date.now()) / 60000)) : 20; toast('El próximo turbo estará listo en ' + m + ' minutos.'); ton('nein'); return; }
    S.turbo.akkus--; S.turbo.bis = Date.now() + turboDauer(S); turboNachladen();
    ton('turbo'); vib(30); konfettiMitte(40);
    toast('🚀 ¡Turbo vacacional! ' + (4 + S.laden.turbo) + ' minutos con todo al doble de rápido.', 3200);
    kopfAktualisieren(); sichern();
  }

  /* ================= Fenster (Overlays) ================= */
  var ovArt = '', warteschlange = [], ovWartet = false;
  function zeigeOv(art, html) {
    var gleich = !ovEl.hidden && ovArt === art, y = ovEl.scrollTop;
    ovArt = art; ovEl.innerHTML = '<div class="fh-karte"' + (gleich ? ' style="animation:none"' : '') + '>' + html + '</div>'; ovEl.hidden = false; ovEl.scrollTop = gleich ? y : 0;
  }
  function hideOv() {
    ovEl.hidden = true; ovEl.innerHTML = ''; ovArt = '';
    if (startBild) { startBild.setze({ pillen: startPillen(), kacheln: startKacheln() }); return; }
    var n = warteschlange.shift();
    if (n) { ovWartet = true; setTimeout(function () { ovWartet = false; if (dead) return; if (ovEl.hidden) n(); else warteschlange.unshift(n); }, 250); }
  }
  function spaeter(f) { if (ovEl.hidden && !ovWartet && !startBild) f(); else warteschlange.push(f); }
  function zeigeWillkommen() {
    zeigeOv('willkommen', '<div class="fh-gross-sym">✈️</div><h2>¡Hola! Este es tu aeródromo</h2>' +
      '<p class="fh-leg">Tienes un pequeño aeródromo en el prado. <b>Los pasajeros llegan solos</b>, hacen el check-in y suben a tu avioneta.</p>' +
      '<p class="fh-leg">Cada puesto da dinero. Con él <b>mejoras</b> (botón verde «⬆ Mejorar») y <b>construyes puestos nuevos</b> (botón dorado «🏗️ Construir»): quiosco, control de seguridad, cafetería, puerta de embarque …</p>' +
      '<p class="fh-leg">Donde la gente se amontona pone <b>«¡Atasco!»</b> – ahí conviene mejorar. Con todos los puestos construidos, pasas al <b>siguiente aeropuerto, más grande</b>.</p>' +
      '<p class="fh-leg">¿Cómo se llamará tu aerolínea?</p><input class="fh-eingabe" maxlength="18" value="' + esc(S.linie.name) + '" aria-label="Nombre de la aerolínea">' +
      '<div class="fh-farben">' + farbKnoepfe() + '</div>' +
      '<div class="fh-reihe"><button type="button" class="fh-k fh-gruen" data-a="linieOk">¡Vamos! ✈️</button></div>');
  }
  var FARBEN = ['#e0453a', '#2a63d6', '#2fa36b', '#ff8a1a', '#8e5cc9', '#e0628f', '#1f2c4f', '#2bb3a6', '#e0a526'];
  function farbKnoepfe() { return FARBEN.map(function (f) { return '<button type="button" class="fh-farbe' + (S.linie.farbe === f ? ' fh-an' : '') + '" data-farbe="' + f + '" style="background:' + f + '" title="Este color"></button>'; }).join(''); }
  function zeigeLinie() {
    zeigeOv('linie', '<div class="fh-gross-sym">🎨</div><h2>Tu aerolínea</h2><p class="fh-leg">Nombre (aparece en los mostradores) y color para la cola y las franjas de tus aviones:</p>' +
      '<input class="fh-eingabe" maxlength="18" value="' + esc(S.linie.name) + '" aria-label="Nombre de la aerolínea"><div class="fh-farben">' + farbKnoepfe() + '</div>' +
      '<div class="fh-reihe"><button type="button" class="fh-k fh-gruen" data-a="linieOk">Listo</button></div>');
  }
  function linieUebernehmen() {
    var inp = ovEl.querySelector('.fh-eingabe'); if (inp) { var n = inp.value.trim().slice(0, 18); if (n) S.linie.name = n; }
    cacheLeeren(); sichern(); hideOv(); toast('✈️ ' + S.linie.name + ' despega. ¡Buen viaje!');
  }
  function zeigeOffline(sek, e) {
    var max = offlineMax(S), kurz = sek > max;
    zeigeOv('offline', '<div class="fh-gross-sym">💰</div><h2>¡Hola de nuevo!</h2>' +
      '<p class="fh-leg">Estuviste fuera <b>' + fmtDauer(sek) + '</b>. Mientras tanto, tu aeropuerto ganó <b>' + fmtGeld(e) + '</b>.</p>' +
      (kurz ? '<p class="fh-leg" style="font-size:15px;opacity:.8">Sin ti, el aeropuerto funciona hasta ' + (max / 3600) + ' horas. Con «🌙 Vuelos nocturnos» en ⭐ Estrellas, aún más.</p>' : '') +
      '<div class="fh-reihe"><button type="button" class="fh-k fh-gruen" data-a="einsammeln">💰 Recoger</button>' +
      (S.turbo.akkus ? '<button type="button" class="fh-k fh-gold fh-zwei" data-a="doppelt">🚀 Recoger el doble<br><small>cuesta 1 turbo</small></button>' : '') + '</div>');
    offlineBetrag = e;
  }
  var offlineBetrag = 0;
  function heute() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function gestern() { var d = new Date(Date.now() - 86400000); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function adventsTag() { var d = new Date(); return d.getMonth() === 11 && d.getDate() <= 24 ? d.getDate() : 0; }
  function adventOffen() { var d = new Date(), G = S.geschenk; if (G.jahr !== d.getFullYear()) { G.jahr = d.getFullYear(); G.advent = {}; } return G.advent; }
  function tuerLohn(t) { return { sterne: t === 24 ? 5 : t % 6 === 0 ? 3 : t % 2 ? 1 : 2, turbo: t % 3 === 0 || t === 24 ? 1 : 0 }; }
  function geschenkFaellig() {
    var at = adventsTag();
    if (at) { var A = adventOffen(); for (var t = 1; t <= at; t++) if (!A[t]) return true; return false; }
    return S.geschenk.tag !== heute();
  }
  function zeigeGeschenk() {
    var at = adventsTag();
    if (at) {
      var A = adventOffen(), h = '';
      for (var t = 1; t <= 24; t++) {
        if (A[t]) { var L = tuerLohn(t); h += '<button type="button" class="fh-tuer fh-auf" disabled><span>' + t + '</span><span>⭐' + L.sterne + (L.turbo ? ' 🚀' : '') + '</span></button>'; }
        else h += '<button type="button" class="fh-tuer' + (t === at ? ' fh-heute' : t > at ? ' fh-spaeter' : '') + '" data-tuer="' + t + '"' + (t > at ? ' disabled' : '') + '>' + t + '</button>';
      }
      zeigeOv('advent', '<h2>🎄 Calendario de Adviento</h2><p class="fh-leg" style="text-align:center">Una ventanita cada día – con ⭐ estrellas y a veces un 🚀 turbo. Puedes abrir después las que te perdiste.</p>' +
        '<div class="fh-advent">' + h + '</div><div class="fh-reihe"><button type="button" class="fh-k" data-a="zu">Cerrar</button></div>');
      return;
    }
    var G = S.geschenk, offen = G.tag !== heute();
    if (!offen) { zeigeOv('geschenk', '<div class="fh-gross-sym">🎁</div><h2>Regalo diario</h2><p class="fh-leg" style="text-align:center">Ya lo recogiste hoy – ¡mañana hay otro! Tu racha: <b>' + G.serie + ' ' + (G.serie === 1 ? 'día' : 'días') + '</b>.</p><div class="fh-reihe"><button type="button" class="fh-k" data-a="zu">Cerrar</button></div>'); return; }
    var serie = G.tag === gestern() ? G.serie + 1 : 1, st = Math.min(3, 1 + Math.floor((serie - 1) / 2));
    zeigeOv('geschenk', '<div class="fh-geschenk-gross">🎁</div><h2>Tu regalo diario</h2><p class="fh-leg" style="text-align:center">' + (serie > 1 ? '¡Ya son <b>' + serie + ' días</b> seguidos, genial! ' : '') + 'Hoy te tocan <b>⭐ ' + st + '</b> y un <b>🚀 turbo</b>.</p>' +
      '<div class="fh-reihe"><button type="button" class="fh-k fh-gruen" data-a="geschenk" data-st="' + st + '" data-serie="' + serie + '">🎁 Abrir</button></div>');
  }
  function tuerOeffnen(t) {
    var A = adventOffen(); if (A[t]) return;
    var L = tuerLohn(t); A[t] = 1; S.sterne += L.sterne; S.sterneGes += L.sterne; if (L.turbo) S.turbo.akkus = Math.min(9, S.turbo.akkus + 1);
    S.geschenk.tag = heute();
    ton('stern'); vib(15); skHops(); konfettiMitte(26);
    toast('¡Ventanita ' + t + ': ⭐ ' + L.sterne + (L.turbo ? ' y un 🚀 turbo' : '') + '!');
    sichern(); kopfAktualisieren(); aktualisiereListe(); zeigeGeschenk();
  }
  function zeigeKomplett() {
    if (!komplett(S)) return;
    var A = fh(S), N = flughafen(S.fh + 1), schonDa = S.fh + 1 <= S.fhMax;
    konfettiMitte(80); ton('fanfare');
    spaeter(function () {
      zeigeOv('komplett', '<div class="fh-gross-sym">🎉</div><h2>¡Aeropuerto completo!</h2>' +
        '<p class="fh-leg">' + A.sym + ' <b>' + A.name + '</b> está terminado – ¡ya están los ' + A.st.length + ' puestos!</p>' +
        '<p class="fh-leg">Lo siguiente: ' + N.sym + ' <b>' + N.name + '</b> con ' + N.st.length + ' puestos y aviones para ' + N.sitze + ' pasajeros.</p>' +
        (schonDa ? '<p class="fh-leg" style="font-size:15px;opacity:.85">Ya estuviste allí – tu progreso te espera. En «🌍 Viajar» cambias de aeropuerto cuando quieras.</p>' :
        '<p class="fh-leg" style="font-size:15px;opacity:.85">Recibes <b>⭐ 5</b> de regalo de despedida. Tus estrellas y todo lo de la tienda de estrellas se van contigo. El dinero se queda aquí' + (S.laden.start ? ' – a cambio recibes ' + fmtGeld(startgeld(S.fh + 1, S.laden.start)) + ' de dinero inicial' : '') + '. En «🌍 Viajar» puedes volver aquí cuando quieras.</p>') +
        '<div class="fh-reihe"><button type="button" class="fh-k fh-gruen" data-a="umziehen">' + (schonDa ? '✈️ Volar allí' : '✈️ Al siguiente aeropuerto') + '</button><button type="button" class="fh-k" data-a="zu">Quedarme un poco más</button></div>');
    });
  }
  /* Jeder Flughafen behält seinen eigenen Stand: beim Wechseln wird der jetzige weggelegt und der andere geholt */
  function hafenSichern() { S.hafen[S.fh] = { st: S.st, geld: S.geld, verdient: S.verdient, topf: S.topf, auf: S.auf, fluegeHier: S.fluegeHier, promiHier: S.promiHier }; }
  function hafenLaden(n) {
    var H = S.hafen[n];
    S.fh = n;
    if (H && H.st) { S.st = H.st; S.geld = H.geld || 0; S.verdient = H.verdient || 0; S.topf = H.topf || 0; S.auf = H.auf || []; S.fluegeHier = H.fluegeHier || 0; S.promiHier = H.promiHier || 0; }
    else { S.st = {}; fh(S).st.forEach(function (id) { S.st[id] = 10; }); S.geld = KF(n) * 25; S.verdient = 0; S.topf = 0; S.auf = []; S.fluegeHier = 0; S.promiHier = 0; }
    delete S.hafen[n];
  }
  function hafenNeuAufbauen() {
    szeneLeeren(); aufSchluessel = ''; karteZu();
    layout(); groesseAnpassen(); camAufStart(); szeneStartFlieger();
    S.tab = 'b'; zeigeTab('b'); aufgabenZeigen(); kopfAktualisieren(); sichern();
  }
  function reisen(n) {
    if (n === S.fh || n < 0 || n > S.fhMax) return;
    hideOv(); hafenSichern(); hafenLaden(n); hafenNeuAufbauen();
    var A = fh(S);
    setTimeout(function () { konfettiMitte(40); toast(A.sym + ' ¡Bienvenido de nuevo al ' + A.name + '!', 3200); ton('fanfare'); }, 300);
  }
  function umziehen() {
    if (!komplett(S)) return;
    if (S.fh + 1 <= S.fhMax) { reisen(S.fh + 1); return; }
    hafenSichern();
    S.sterne += 5; S.sterneGes += 5;
    S.fh++; S.fhMax = S.fh; S.st = { ankunft: 1, checkin: 1, abflug: 1 }; S.geld = KF(S.fh) * 25 + startgeld(S.fh, S.laden.start); S.verdient = 0; S.topf = 0; S.auf = []; S.fluegeHier = 0; S.promiHier = 0;
    hafenNeuAufbauen();
    var A = fh(S);
    setTimeout(function () { konfettiMitte(60); toast(A.sym + ' ¡Bienvenidos al ' + A.name + '!', 3600); ton('fanfare'); }, 300);
    try { if (opts.onNext) opts.onNext(); } catch (e) {}
  }
  function zeigeMehr() {
    var at = adventsTag(), alt = null;
    try { alt = localStorage.getItem(KEY + '-alt'); } catch (e) {}
    zeigeOv('mehr', '<h2>☰ Más</h2><div class="fh-menue">' +
      (startDa() ? '<button type="button" class="fh-k" data-a="heim">🏠 Pantalla de inicio</button>' : opts.heim ? '<button type="button" class="fh-k" data-a="heim">🏠 Todos los juegos</button>' : '') +
      '<button type="button" class="fh-k" data-a="hilfe">❓ Cómo se juega</button>' +
      '<button type="button" class="fh-k" data-a="kalender">' + (at ? '🎄 Calendario de Adviento' : '🎁 Regalo diario') + (geschenkFaellig() ? ' – ¡te espera!' : '') + '</button>' +
      '<button type="button" class="fh-k" data-a="linie">🎨 Aerolínea: nombre y color</button>' +
      '<button type="button" class="fh-k" data-a="zahlen">📊 Mis cifras</button>' +
      '<button type="button" class="fh-k" data-a="ton">' + (S.ton ? '🔊 Sonido activado' : '🔇 Sonido desactivado') + '</button>' +
      '<button type="button" class="fh-k" data-a="musik">' + (S.ton && S.musik !== false ? '🎵 Música activada' : '🎵 Música desactivada') + '</button>' +
      '<button type="button" class="fh-k" data-a="vib">' + (S.vib ? '📳 Vibración activada' : '📴 Vibración desactivada') + '</button>' +
      (alt ? '<button type="button" class="fh-k" data-a="zurueckholen">↩ Recuperar progreso anterior</button>' : '') +
      '<button type="button" class="fh-k" data-a="vonvorn">↺ Reiniciar progreso</button>' +
      '<button type="button" class="fh-k fh-gruen" data-a="zu" style="justify-content:center">Seguir jugando</button></div>');
  }
  function zeigeHilfe() {
    zeigeOv('hilfe', '<h2>❓ Cómo se juega</h2><div class="fh-hilfe">' +
      '<p>🚶 <b>Los pasajeros llegan solos</b>: en bus y taxi a Llegadas, luego al check-in, por el control de seguridad, pasando por cafetería y tiendas hasta la puerta de embarque – y al avión.</p>' +
      '<p>💰 <b>Cada puesto da dinero.</b> El dinero de los pasajeros se junta en el avión y llega a la caja al despegar.</p>' +
      (D3 ? '<p>👆 <b>Toca un puesto</b> del aeropuerto: abajo se abre su tarjeta – ahí lo mejoras. La <b>flecha verde redonda</b> de su letrero compra un nivel al instante (mantén presionado = muchos). El botón dorado de la obra construye el siguiente puesto.</p>' : '') +
      '<p>💡 <b>Mejor compra</b>: Cada puesto muestra cuánto <b>dinero más por segundo</b> (📈) da la mejora. El marco dorado «💡 Mejor compra» indica lo que <b>se paga solo más rápido</b> – si pone «vale la pena ahorrar», conviene esperar.</p>' +
      '<p>▼ <b>Aeropuerto grande</b>: El botoncito encima de la lista la pliega – así ves casi solo el aeropuerto. Toca «Construir» o un puesto para volver a abrirla.</p>' +
      '<p>⬆ <b>Mejorar</b> (botón verde): El puesto da más y atiende a más viajeros. En los niveles 10, 25, 50 … hay un empujón extra. Mantén presionado para comprar muchos niveles a la vez.</p>' +
      '<p>🔴 <b>«¡Atasco!»</b> marca el puesto más lento – ahí espera la gente. Mejóralo y todo irá más rápido.</p>' +
      '<p>🏗️ <b>Construye puestos nuevos</b> (botón dorado). Cuando estén todos, el aeropuerto está <b>completo</b> – y pasas al siguiente, más grande.</p>' +
      '<p>👆 <b>Desliza</b> para mirar alrededor; los botones redondos <b>+</b> y <b>−</b> de abajo a la derecha hacen zoom. En el plano de arriba, un toque te lleva a cada puesto.</p>' +
      '<p>⭐ ¿Ves un <b>viajero con estrella</b>? Tócalo – ¡es un famoso! Las <b>tareas</b> dan ⭐ estrellas para mejoras permanentes.</p>' +
      '<p>🚀 <b>Turbo vacacional</b> (botón dorado redondo, abajo a la izquierda): Todo va el doble de rápido unos minutos. Es gratis – cada 20 minutos recibes uno nuevo.</p>' +
      '<p>🌙 Aunque cierres el juego, <b>tu aeropuerto sigue funcionando</b>: hasta 2 horas, más con «Vuelos nocturnos».</p>' +
      '</div><div class="fh-reihe"><button type="button" class="fh-k fh-gruen" data-a="zu">¡Entendido!</button></div>');
  }
  function zeigeZahlen() {
    zeigeOv('zahlen', '<h2>📊 Mis cifras</h2><div class="fh-zahlen">' +
      '<span>💰 Total ganado</span><b>' + fmtGeld(S.gesamt) + '</b>' +
      '<span>🧳 Pasajeros</span><b>' + fmtZahl(Math.floor(S.gaeste)) + '</b>' +
      '<span>✈️ Despegues</span><b>' + fmtZahl(S.fluege) + '</b>' +
      '<span>🌍 Aeropuertos</span><b>' + (S.fh + 1) + '</b>' +
      '<span>⭐ Famosos vistos</span><b>' + S.promi + '</b>' +
      '<span>⭐ Estrellas reunidas</span><b>' + S.sterneGes + '</b>' +
      '<span>⏱️ Tiempo jugado</span><b>' + fmtDauer(S.spielzeit) + '</b></div>' +
      '<div class="fh-reihe"><button type="button" class="fh-k fh-gruen" data-a="zu">Cerrar</button></div>');
  }

  /* ================= Klicks ================= */
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !root.contains(b)) return;
    if (b.hasAttribute('data-plan')) return;
    if (b.hasAttribute('data-kauf')) { if (gehalten) { gehalten = false; return; } var ok = kaufen(b.getAttribute('data-kauf')); if (ok) { b.classList.remove('fh-pop'); void b.offsetWidth; b.classList.add('fh-pop'); } return; }
    if (b.hasAttribute('data-tab')) { aufklappen(); zeigeTab(b.getAttribute('data-tab')); ton('tipp'); return; }
    if (b.hasAttribute('data-modus')) { S.modus = +b.getAttribute('data-modus'); [].forEach.call(root.querySelectorAll('[data-modus]'), function (x) { x.classList.toggle('fh-an', +x.getAttribute('data-modus') === S.modus); }); aktualisiereListe(); return; }
    if (b.hasAttribute('data-auf')) { aufgabeAbholen(+b.getAttribute('data-auf')); return; }
    if (b.hasAttribute('data-tuer')) { tuerOeffnen(+b.getAttribute('data-tuer')); return; }
    if (b.hasAttribute('data-farbe')) { S.linie.farbe = b.getAttribute('data-farbe'); [].forEach.call(ovEl.querySelectorAll('.fh-farbe'), function (x) { x.classList.toggle('fh-an', x === b); }); cacheLeeren(); ton('tipp'); return; }
    var a = b.getAttribute('data-a');
    if (a === 'karteZu') { karteZu(); ton('tipp'); }
    else if (a === 'zurBaustelle') { var bi0 = bauIndex(S); if (bi0 >= 0) waehlen(fh(S).st[bi0], true); ton('tipp'); }
    else if (a === 'turbo') turboStarten();
    else if (a === 'sterne') { aufklappen(); zeigeTab('s'); }
    else if (a === 'klappen') { S.klein = !S.klein; groesseAnpassen(); ton('tipp'); sichern(); }
    else if (a === 'mehr') zeigeMehr();
    else if (a === 'zu') hideOv();
    else if (a === 'heim') { sichern(); hideOv(); if (!zumStart() && opts.heim) opts.heim(); }
    else if (a === 'hilfe') zeigeHilfe();
    else if (a === 'zahlen') zeigeZahlen();
    else if (a === 'kalender') zeigeGeschenk();
    else if (a === 'linie') zeigeLinie();
    else if (a === 'linieOk') linieUebernehmen();
    else if (a === 'ton') { S.ton = !S.ton; sichern(); musikNeu(); zeigeMehr(); }
    else if (a === 'musik') { S.musik = S.musik === false; if (S.musik && !S.ton) S.ton = true; sichern(); musikNeu(); zeigeMehr(); }
    else if (a === 'vib') { S.vib = !S.vib; sichern(); zeigeMehr(); }
    else if (a === 'weiter') zeigeKomplett();
    else if (a === 'umziehen') { hideOv(); umziehen(); }
    else if (a === 'naeher') zoomAuf(cam.z * 1.4);
    else if (a === 'weiterweg') zoomAuf(cam.z / 1.4);
    else if (a === 'einsammeln' || a === 'doppelt') {
      var e2 = offlineBetrag * (a === 'doppelt' ? 2 : 1); if (a === 'doppelt') S.turbo.akkus = Math.max(0, S.turbo.akkus - 1);
      S.geld += e2; S.verdient += e2; S.gesamt += e2; offlineBetrag = 0;
      hideOv(); konfettiMitte(40); ton('stern'); geldHops(true); toast('💰 +' + fmtGeld(e2) + ' ¡a la caja!'); kopfAktualisieren(); aktualisiereListe(); sichern();
    }
    else if (a === 'geschenk') {
      var st = +b.getAttribute('data-st'), se = +b.getAttribute('data-serie');
      S.sterne += st; S.sterneGes += st; S.turbo.akkus = Math.min(9, S.turbo.akkus + 1); S.geschenk.tag = heute(); S.geschenk.serie = se;
      hideOv(); konfettiMitte(40); ton('stern'); skHops(); toast('🎁 ⭐ ' + st + ' y un 🚀 turbo – ¡que lo disfrutes!'); kopfAktualisieren(); aktualisiereListe(); sichern();
    }
    else if (a === 'vonvorn') {
      zeigeOv('vonvorn', '<div class="fh-gross-sym">🔄</div><h2>¿Reiniciar el progreso?</h2><p class="fh-leg">Entonces <b>se borra todo</b>: todos los aeropuertos, tu dinero, tus estrellas y todo lo de la tienda de estrellas. Vuelves a empezar con el pequeño aeródromo.</p>' +
        '<p class="fh-leg" style="font-size:15px;opacity:.85">Tranquilo: antes se guarda tu progreso anterior. Justo después lo recuperas con <b>«↩ Deshacer»</b> – y también más tarde en «☰ Más».</p>' +
        '<div class="fh-reihe"><button type="button" class="fh-k" data-a="vonvornJa">↺ Sí, reiniciar</button><button type="button" class="fh-k fh-gruen" data-a="zu">No, seguir jugando</button></div>');
    }
    else if (a === 'reisen') { reisen(+b.getAttribute('data-n')); }
    else if (a === 'vonvornJa' || a === 'zurueckholen') {
      var jetzt = JSON.stringify(S), alt = null; try { alt = localStorage.getItem(KEY + '-alt'); } catch (e3) {}
      var neu = a === 'vonvornJa' ? neuerStand() : ergaenzen(JSON.parse(alt || 'null'));
      neu.ton = S.ton; neu.musik = S.musik; neu.vib = S.vib; neu.gesehen = S.gesehen; neu.geschenk = S.geschenk; if (a === 'vonvornJa') neu.linie = S.linie;
      try { localStorage.setItem(KEY + '-alt', jetzt); } catch (e4) {}
      S = neu; szeneLeeren(); aufSchluessel = ''; karteZu();
      layout(); groesseAnpassen(); camAufStart(); szeneStartFlieger(); zeigeTab(S.tab || 'b'); aufgabenZeigen(); kopfAktualisieren(); sichern(); hideOv();
      if (a === 'vonvornJa') zeigeOv('zurueck', '<div class="fh-gross-sym">🛫</div><h2>¡Aeródromo nuevo!</h2><p class="fh-leg">Tu progreso se ha reiniciado – disfruta del nuevo comienzo.</p><p class="fh-leg" style="font-size:15px;opacity:.85">¿Lo tocaste sin querer? No pasa nada:</p>' +
        '<div class="fh-reihe"><button type="button" class="fh-k" data-a="zurueckholen">↩ Deshacer</button><button type="button" class="fh-k fh-gruen" data-a="zu">¡Vamos!</button></div>');
      else toast('↩ Tu progreso anterior ha vuelto.', 3600);
    }
  });
  ovEl.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.classList.contains('fh-eingabe')) linieUebernehmen(); });

  /* ================= Startbildschirm (12.12.2026) =================
     Gemeinsamer Baukasten (SpielStartbild), Flughafen-Look: dein Flieger in deiner Fluglinien-Farbe,
     Kacheln wie Bordkarten, dahinter läuft dein Flughafen weiter. */
  var startBild = null, startCam = null;
  function flugzeugSvg(farbe) {
    var f = /^#[0-9a-f]{3,6}$/i.test(farbe || '') ? farbe : '#e0453a', o = '#16264a';
    var fenster = ''; for (var x = 46; x <= 100; x += 10) fenster += '<rect x="' + x + '" y="54" width="6.5" height="8" rx="3.2" fill="#8cc4f5" stroke="' + o + '" stroke-width="1.6"/>';
    return '<svg viewBox="0 0 140 120" aria-hidden="true"><g transform="rotate(-14 70 62)">' +
      '<path d="M8 48h-6M4 58h-4M10 68h-7" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>' +
      '<path d="M66 50 84 20h13L90 50z" fill="#c9d5e8" stroke="' + o + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M22 50 13 19c-.6-2.2.8-3.6 3-3.6h11L44 50z" fill="' + f + '" stroke="' + o + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="14" y="46" width="114" height="30" rx="15" fill="#fff" stroke="' + o + '" stroke-width="3"/>' +
      '<path d="M22 67h96c-2 4-5.5 6.5-10 6.5H32c-4.5 0-8-2.5-10-6.5z" fill="#dfe7f3"/>' +
      '<rect x="28" y="64" width="92" height="4.5" rx="2.2" fill="' + f + '"/>' + fenster +
      '<path d="M112 51c7 .8 11.5 4.2 13.5 10H112z" fill="#2c4f86" stroke="' + o + '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M18 60 5 65.5c-1.4.6-1 2.6.6 2.6H30z" fill="#c9d5e8" stroke="' + o + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M60 70 84 104h14L88 70z" fill="#eef3fa" stroke="' + o + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="78" y="84" width="18" height="10" rx="5" fill="#a9bad3" stroke="' + o + '" stroke-width="2.6"/>' +
      '</g></svg>';
  }
  function startPillen() {
    return [{ sym: '💰', wert: fmtGeld(S.geld), titel: 'Tu dinero' }, { sym: '⭐', wert: String(S.sterne), titel: 'Tus estrellas' }];
  }
  function startKacheln() {
    var at = adventsTag(), gf = geschenkFaellig();
    return [
      { sym: at ? '🎄' : '🎁', text: at ? 'Adviento' : 'Regalo', unter: gf ? '¡te espera!' : 'mañana otro', punkt: gf, bleiben: true,
        fn: function () { zeigeGeschenk(); }, farbe: ['#ff7b8c', '#e0405a', '#a82640'], titel: at ? 'Calendario de Adviento: una ventanita al día' : 'Un regalo cada día' },
      { sym: '⭐', text: 'Estrellas', unter: S.sterne + ' ⭐ · a la tienda',
        fn: function () { zeigeTab('s'); }, farbe: ['#ffd65c', '#f4a21f', '#b56c10'], titel: 'Mejoras permanentes con estrellas' },
      { sym: '🎨', text: 'Aerolínea', unter: S.linie.name, bleiben: true, fn: function () { zeigeLinie(); }, farbe: ['#b48cff', '#8455e0', '#5a32a8'], titel: 'Nombre y color de tus aviones' },
      { sym: '❓', text: 'Cómo se juega', unter: 'explicado rápido', bleiben: true, fn: function () { zeigeHilfe(); }, farbe: ['#5fd8c8', '#22a594', '#137366'], titel: 'Reglas' }
    ];
  }
  function zeigeStartbild() {
    if (!window.SpielStartbild || opts.ohneStartbild || startBild) return;
    startCam = { x: cam.x, y: cam.y, z: cam.z };
    root.classList.add('fh-imstart'); groesseAnpassen();
    cam.z = Math.max(zoomMin(), Math.min(cam.z, 0.9)); camAufStart();
    var F2 = fh(S);
    startBild = window.SpielStartbild.zeige(root, {
      hintergrund: 'demo', z: 15, klasse: 'sb-flug', css: START_CSS,
      welt: { a: '#2a7de1', b: '#0b2a63', c: '#7fd6ff', h: '#d6edff', g: ['#ffe680', '#ffa41b'], l: ['#9bf06a', '#3fae2c', '#257218'] },
      titel: 'Fiebre del|Aeropuerto'.split('|'), titelGroesse: [46, 68],
      figurHtml: flugzeugSvg(S.linie.farbe),
      unter: 'Construye tu propio aeropuerto – ¡de la pista en el prado al gran aeropuerto mundial!',
      pillen: startPillen(),
      heim: opts.heim ? function () { sichern(); opts.heim(); } : null,
      haupt: { text: 'Jugar', unter: F2.sym + ' ' + F2.kurz + ' · ' + anzahlGebaut(S) + ' de ' + F2.st.length + ' puestos construidos' },
      kacheln: startKacheln(),
      beimZu: startEnde
    });
  }
  function startEnde() {
    if (!startBild) return;
    startBild = null; root.classList.remove('fh-imstart'); groesseAnpassen();
    if (startCam) { cam.z = Math.max(zoomMin(), Math.min(ZOOM_MAX, startCam.z)); cam.x = startCam.x; cam.y = startCam.y; cam.zx = cam.zy = null; camBegrenzen(); S.zoom = cam.z; }
    kopfAktualisieren(); aktualisiereListe();
    if (!wischGesehen) { wischEl.hidden = false; setTimeout(function () { if (!dead) wischEl.hidden = true; }, 9000); }
    /* jetzt die wartenden Fenster zeigen (Willkommen zurück, Geschenk …) */
    if (ovEl.hidden) { var n = warteschlange.shift(); if (n) n(); }
  }
  /* 12.12.: Zurück und 🏠 im Spiel führen zum Startbildschirm – dort weiterspielen oder etwas anderes wählen (sein Wunsch) */
  function startDa() { return !!window.SpielStartbild && !(opts && opts.ohneStartbild); }
  function zumStart() {
    if (dead || startBild || !startDa()) return false;
    sichern(); zeigeStartbild(); return !!startBild;
  }
  var START_CSS = '' +
    /* Kacheln wie Bordkarten: farbiger Abriss links, gestrichelte Lochung, Strichcode rechts */
    '.sb-flug .sb-kachel{background:repeating-linear-gradient(90deg,#1f2c4f 0 2px,transparent 2px 4px,#1f2c4f 4px 5px,transparent 5px 8px) right 9px center/10px 50% no-repeat,#fff;color:#1f2c4f;box-shadow:inset 0 -4px 0 #c9d5e6;border-radius:13px;padding:0 24px 4px 0;align-items:stretch;gap:0;' +
      '-webkit-mask:radial-gradient(circle 7px at 46px 0,transparent 96%,#000) top/100% 51% no-repeat,radial-gradient(circle 7px at 46px 100%,transparent 96%,#000) bottom/100% 51% no-repeat;' +
      'mask:radial-gradient(circle 7px at 46px 0,transparent 96%,#000) top/100% 51% no-repeat,radial-gradient(circle 7px at 46px 100%,transparent 96%,#000) bottom/100% 51% no-repeat}' +
    '.sb-flug .sb-kachel:active{transform:translateY(2px);box-shadow:inset 0 -2px 0 #c9d5e6}' +
    '.sb-flug .sb-kachel::before{content:none}' +
    '.sb-flug .sb-ks{width:46px;height:auto;border-radius:0;background:linear-gradient(var(--k1),var(--k2));border-right:2.5px dashed rgba(255,255,255,.75);font-size:24px;box-shadow:inset 0 -4px 0 rgba(0,0,0,.18)}' +
    '.sb-flug .sb-kt{justify-content:center;padding:6px 2px 2px 10px}' +
    '.sb-flug .sb-kt b{text-shadow:none;color:#1d3f8f;font-size:16.5px;white-space:nowrap}' +
    '.sb-flug .sb-kt small{text-shadow:none;color:#5a6b8c;line-height:1.15}' +
    '.sb-flug .sb-kachel.sb-punkt::after{top:6px;right:6px}' +
    '.sb-flug .sb-figur svg{width:132px;height:114px}' +
    '.sb-kurz.sb-flug .sb-figur svg{width:100px;height:86px}' +
    '.sb-quer.sb-flug .sb-figur svg{width:86px;height:74px}';

  /* ================= Größe ================= */
  var quer = false;
  function groesseAnpassen() {
    var RW = root.clientWidth, RH = root.clientHeight; if (!RW || !RH) return;
    quer = RW >= 560 && (RW > RH * 1.3 || (RW > RH * 1.05 && RH < 520));
    root.classList.toggle('fh-quer', quer);
    root.classList.toggle('fh-schmal', RW < 470);
    root.classList.toggle('fh-eng', RW < 400);
    root.classList.toggle('fh-winzig', (quer ? Math.min(450, Math.max(300, RW * 0.38)) : RW) < 380);
    var kurz = quer ? RH < 430 : RH < 740;
    root.classList.toggle('fh-kurz', kurz);
    root.classList.toggle('fh-klein', !!S.klein);
    var imStart = root.classList.contains('fh-imstart');
    if (!quer && (S.klein || imStart)) feld.style.height = '';
    else if (!quer) feld.style.height = Math.round(Math.max(230, Math.min(RW * 1.1, RH * (kurz ? 0.4 : 0.46)))) + 'px'; else feld.style.height = '';
    W = feld.clientWidth; H = feld.clientHeight; if (!W || !H) return;
    var ob = root.querySelector('.fh-oben');
    OBEN = ob ? Math.round(ob.getBoundingClientRect().bottom - feld.getBoundingClientRect().top) - 8 : 46;
    UNTEN = quer || imStart ? 0 : 18;
    if (imStart) OBEN = 0;
    root.style.setProperty('--fh-oben', OBEN + 'px');
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    if (D3) D3.groesse(W, H);
    S0 = grundSkala();
    cam.z = Math.max(zoomMin(), Math.min(ZOOM_MAX, S.zoom || 1));
    camBegrenzen(); cacheLeeren();
  }

  /* ================= Hauptschleife ================= */
  var raf = 0, letzt = 0, uiT = 0, sichernT = 0, sichtbar = document.visibilityState !== 'hidden';
  /* Akku-Schonung (12.12.2026): ruhig 30 Bilder pro Sekunde; flüssige 60 nur, solange der Finger auf dem Spiel ist
     oder die Kamera gleitet. Man sieht keinen Unterschied, aber das Handy hat nur die halbe Arbeit und bleibt kühl. */
  var akkuT = 0, akkuFinger = -1e9;
  function akkuTipp() { akkuFinger = performance.now(); }
  ['pointerdown', 'pointermove', 'wheel'].forEach(function (n) { root.addEventListener(n, akkuTipp, { capture: true, passive: true }); });
  function akkuRuhe(now) {
    var fps = now - akkuFinger < 1500 || cam.zx !== null || Math.abs(cam.vx) > 0.2 || Math.abs(cam.vy) > 0.2 ? 60 : 30;
    if (akkuT && now - akkuT < 1000 / fps - 4) return true;
    akkuT = now; return false;
  }
  function schleife(now) {
    raf = 0; if (dead) return;
    if (!root.isConnected) { sichern(); musikStop(); return; }
    if (akkuRuhe(now)) { if (sichtbar) raf = requestAnimationFrame(schleife); return; }
    var dt = letzt ? Math.min(0.1, (now - letzt) / 1000) : 0.016; letzt = now;
    var fak = turboAn() ? 2 : 1;
    try {
      kameraSchritt(dt);
      schritt(dt * fak); S.spielzeit += dt; zeichne(); planAktualisieren();
    } catch (e) { try { console.error(e); } catch (e2) {} }
    uiT += dt; sichernT += dt;
    if (uiT > 0.25) { uiT = 0; kopfAktualisieren(); aktualisiereListe(); turboNachladen(); S.cam2 = { x: cam.x, y: cam.y }; if (karte.id) karte.h = karteEl.offsetHeight; if (startBild) startBild.setze({ pillen: startPillen() }); }
    if (sichernT > 5) { sichernT = 0; sichern(); }
    if (sichtbar) raf = requestAnimationFrame(schleife);
  }
  function weiterlaufen() { if (!raf && !dead && sichtbar) { letzt = 0; raf = requestAnimationFrame(schleife); } }
  function nachPause() {
    var sek = S.t ? (Date.now() - S.t) / 1000 : 0;
    turboNachladen();
    if (sek > 4 && rate(S) > 0) {
      var e = rate(S) * Math.min(sek, offlineMax(S)) * 0.9;
      if (sek >= 90) spaeter(function () { zeigeOffline(sek, e); });
      else { S.geld += e; S.verdient += e; S.gesamt += e; }
    }
    if (geschenkFaellig() && S.geschenk.gezeigt !== heute()) { S.geschenk.gezeigt = heute(); spaeter(zeigeGeschenk); }
    S.t = Date.now();
  }
  function sichtWechsel() {
    sichtbar = document.visibilityState !== 'hidden';
    if (!sichtbar) { sichern(); musikStop(); if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    else { nachPause(); kopfAktualisieren(); weiterlaufen(); musikNeu(); }
  }
  document.addEventListener('visibilitychange', sichtWechsel);
  root.addEventListener('pointerdown', function () { if (!MZ) musikNeu(); }, true);   /* Musik darf erst nach dem ersten Tipp starten (Browser-Regel) */
  function beimVerlassen() { if (!dead) sichern(); }
  window.addEventListener('pagehide', beimVerlassen);
  var ro = null;
  if (window.ResizeObserver) { ro = new ResizeObserver(function () { groesseAnpassen(); }); ro.observe(root); } else window.addEventListener('resize', groesseAnpassen);

  /* ---- Start ---- */
  layout(); groesseAnpassen(); szeneStart();
  zeigeTab(S.tab || 'b'); aufgabenZeigen(); kopfAktualisieren();
  zeigeStartbild();
  if (!wischGesehen && !startBild) { wischEl.hidden = false; setTimeout(function () { if (!dead) wischEl.hidden = true; }, 9000); }
  if (ersterStart) { S.t = Date.now(); spaeter(zeigeWillkommen); if (geschenkFaellig()) { S.geschenk.gezeigt = heute(); spaeter(zeigeGeschenk); } }
  else nachPause();
  if (komplett(S)) spaeter(zeigeKomplett);
  sichern();
  weiterlaufen();

  function back() {
    if (ovEl.hidden && karte.id) { karteZu(); return true; }
    if (ovEl.hidden) return zumStart();
    if (ovArt === 'offline') { var e2 = offlineBetrag; S.geld += e2; S.verdient += e2; S.gesamt += e2; offlineBetrag = 0; }
    if (ovArt === 'willkommen' || ovArt === 'linie') { linieUebernehmen(); return true; }
    hideOv(); return true;
  }
  return {
    destroy: function () {
      sichern(); dead = true; if (raf) cancelAnimationFrame(raf); halteStop(); musikStop(); if (AC) { var ac0 = AC; setTimeout(function () { try { ac0.close(); } catch (e6) {} }, 1000); } if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); }
      if (ro) ro.disconnect(); document.removeEventListener('visibilitychange', sichtWechsel); window.removeEventListener('pagehide', beimVerlassen);
      if (D3) { try { D3.weg(); } catch (e5) {} D3 = null; }
      if (root.parentNode) root.parentNode.removeChild(root);
    },
    back: back,
    zumStart: zumStart,
    busy: function () { return false; },   /* Spiele bremsen nie ein Update */
    pause: function () { sichern(); musikStop(); if (raf) { cancelAnimationFrame(raf); raf = 0; } },
    resume: function () { groesseAnpassen(); nachPause(); kopfAktualisieren(); weiterlaufen(); musikNeu(); },
    _pruef: function () {   /* nur für die Testseite */
      return { S: S, gaeste: gaeste, cam: cam, zonen: zonen, flieger: function () { return flieger; }, rate: function () { return rate(S); },
        geld: function (x) { S.geld += x; kopfAktualisieren(); aktualisiereListe(); },
        zeit: function (sek) { for (var i = 0; i < sek * 20; i++) schritt(0.05); zeichne(); },
        messen: function (n) { var t0 = performance.now(); for (var i = 0; i < n; i++) { schritt(0.016); zeichne(); } return (performance.now() - t0) / n; },
        offline: function (sek) { S.t = Date.now() - sek * 1000; nachPause(); },
        bauen: function (n) { for (var i = 0; i < (n || 1); i++) { var bi = bauIndex(S); if (bi < 0) break; S.geld += bauKosten(S, bi); kaufen('bau:' + fh(S).st[bi], true); } },
        stufe: function (id, l) { S.st[id] = l; cacheLeeren(); aktualisiereListe(); },
        d3: function () { return D3; }, karte: function () { return karte.id; }, knoepfe: function () { return knoepfe; }, tippe: function (x, y) { if (D3) tippen3(x, y); },
        promi: function () { promiT = 0; }, uhr: function (h) { uhrTest = h; }, kamera: function (x, y) { if (x === undefined) camAufStart(); else camZu(x, y, true); zeichne(); },
        reisen: function (n) { reisen(n); }, umziehen: function () { umziehen(); },
        musik: function () { return MZ ? { schritt: MZ.s, takt: Math.floor(MZ.s / 8) % 16, ac: AC && AC.state, g: MZ.g } : null; },
        flughafen: function (n, stufe) { S.fh = n; S.fhMax = Math.max(S.fhMax || 0, n); S.st = {}; fh(S).st.forEach(function (id) { S.st[id] = stufe || 12; }); szeneLeeren(); layout(); groesseAnpassen(); camAufStart(); szeneStartFlieger(); baueListe(); kopfAktualisieren(); }, flugzeuge: function () { return flugzeuge; }, gehZu: function (id) { waehlen(id, true); }, zoom: function (z) { zoomAuf(z); } };
    }
  };
}

window.FlughafenFieber = { start: start, _kern: { BAL: BAL, sim: sim, rate: rate, durchsatz: durchsatz, engpass: engpass, neuerStand: neuerStand, aufgaben: aufgaben, fmtGeld: fmtGeld, ST: ST, FH: FH } };
})();
