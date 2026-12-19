// Spiele-Ecke – Sternenwache: Raumstation halten, Welle um Welle, in echtem 3D (three.js, eigene Datei loch-three.js).
// Alles bleibt auf dem Gerät (Eintrag „spiele-ecke-sterne“ im Speicher), nichts geht ins Internet.
/* Spiele-Ecke – Sternenwache in echtem 3D (17.12.2026, three.js).
   Nur das Bild: Weltraum mit Nebel, Planeten und Sonnen je Sektor, die Raumstation in der Mitte, Gegner aus allen Richtungen,
   Laserschüsse, Explosionen mit Funken, Trümmern und Lichtblitz. Die Spielregeln bleiben in sterne.js (Ebene x/y wie bisher) –
   für die Tiefe fliegt jeder Gegner auf seiner eigenen schrägen Bahn heran (etwas über oder unter der Ebene, an der Station
   kommen alle zusammen). Blick: mit dem Finger wischen dreht, zwei Finger oder Mausrad holen heran, Doppeltippen = zurück.
   Klappt 3D nicht (alter Browser, kein WebGL), gibt neu() null zurück – dann malt sterne.js flach wie früher.
   Aufruf: SternWelt3D.neu(feld, { TYP, tipp(clientX, clientY), verloren() }) */
(function () {
  'use strict';
  var T = null, PI = Math.PI;

  // ═════════════════════ Kleine Helfer ═════════════════════
  var NOISE = [
    'float hash(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}',
    'float rausch(vec3 x){vec3 i=floor(x);vec3 f=fract(x);f=f*f*(3.0-2.0*f);',
    ' return mix(mix(mix(hash(i),hash(i+vec3(1.,0.,0.)),f.x),mix(hash(i+vec3(0.,1.,0.)),hash(i+vec3(1.,1.,0.)),f.x),f.y),',
    '  mix(mix(hash(i+vec3(0.,0.,1.)),hash(i+vec3(1.,0.,1.)),f.x),mix(hash(i+vec3(0.,1.,1.)),hash(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}',
    'float fbm(vec3 p){float s=0.0,a=0.5;for(int i=0;i<5;i++){s+=a*rausch(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=0.5;}return s;}'
  ].join('\n');
  function zufall(a) {
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function richtung(v) { var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return new T.Vector3(v[0] / l, v[1] / l, v[2] / l); }
  var glowTexCache = null, funkelTexCache = null;
  function glowTex() {
    if (glowTexCache) return glowTexCache;
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var x = c.getContext('2d', { willReadFrequently: true }), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.75)'); g.addColorStop(0.45, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    glowTexCache = new T.CanvasTexture(c);
    return glowTexCache;
  }
  /** Stern mit vier Strahlen – für Sonnen und die Mündung */
  function funkelTex() {
    if (funkelTexCache) return funkelTexCache;
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var x = c.getContext('2d', { willReadFrequently: true }), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(255,255,255,.8)'); g.addColorStop(0.35, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    x.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 2; i++) {
      var s = x.createLinearGradient(0, 128, 256, 128);
      s.addColorStop(0, 'rgba(255,255,255,0)'); s.addColorStop(0.5, 'rgba(255,255,255,.55)'); s.addColorStop(1, 'rgba(255,255,255,0)');
      x.save(); x.translate(128, 128); x.rotate(i * PI / 2); x.translate(-128, -128); x.fillStyle = s; x.fillRect(0, 125, 256, 6); x.restore();
    }
    funkelTexCache = new T.CanvasTexture(c);
    return funkelTexCache;
  }
  function glowMat(farbe, deckung) {
    return new T.SpriteMaterial({ map: glowTex(), color: farbe, transparent: true, opacity: deckung === undefined ? 1 : deckung, blending: T.AdditiveBlending, depthWrite: false });
  }
  /** Gitter-Bild für die Sonnensegel der Station */
  function segelTex() {
    var c = document.createElement('canvas'); c.width = 128; c.height = 64;
    var x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#0a1b4a'; x.fillRect(0, 0, 128, 64);
    for (var i = 0; i < 8; i++) for (var j = 0; j < 4; j++) {
      var g = x.createLinearGradient(i * 16, j * 16, i * 16 + 16, j * 16 + 16);
      g.addColorStop(0, '#1d4fb8'); g.addColorStop(1, '#0d2a72');
      x.fillStyle = g; x.fillRect(i * 16 + 1, j * 16 + 1, 14, 14);
    }
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    return t;
  }

  // ═════════════════════ Die zehn Sektoren: eigener Himmel, eigene Kulisse ═════════════════════
  // neb: Nebelfarben · planet: typ 0 Fels/Mond, 1 Gasriese, 2 Erde, 3 Lava, 4 Eis · Extras: mond, guertel, ring, haufen,
  // sonne2 (Doppelsonne), grosseSonne, kristalle, galaxie, loch
  var WELTEN = [
    { neb: [0x2848d8, 0x6a5cff, 0x8fb8ff], seed: 1.7, planet: { typ: 2, r: 430, dir: [-0.42, -0.55, -0.72], dist: 1900, a: 0x174fb0, b: 0x3c8f45, c: 0xf2f6ff, atmo: 0x5aa8ff }, mond: { r: 60, dir: [0.4, -0.36, -0.84], dist: 900, a: 0xa4a4b0 } },
    { neb: [0x5038c0, 0xc8702a, 0x9f96d8], seed: 4.2, planet: { typ: 1, r: 430, dir: [0.4, -0.56, -0.73], dist: 1800, a: 0xd8a568, b: 0x8a5432, c: 0xfff0c8, atmo: 0xffd8a0 }, guertel: true },
    { neb: [0xd0284a, 0x8a1a6a, 0xff8a6a], seed: 7.9, planet: { typ: 3, r: 380, dir: [-0.4, -0.58, -0.71], dist: 1600, a: 0x2a0d08, b: 0xff4a10, c: 0xffd04a, atmo: 0xff6a2a } },
    { neb: [0x1a7ad0, 0x2ad0c8, 0xbff0ff], seed: 2.3, planet: { typ: 4, r: 330, dir: [0.38, -0.52, -0.77], dist: 1800, a: 0xcfeaff, b: 0x5a9ad8, c: 0xffffff, atmo: 0x9fe0ff, ring: true } },
    { neb: [0x1aa890, 0x3a6ad8, 0xfff0c0], seed: 9.1, planet: { typ: 0, r: 340, dir: [-0.38, -0.58, -0.72], dist: 1500, a: 0x8a7a68 }, haufen: [0.22, -0.28, -0.93] },
    { neb: [0xb03ad0, 0xff7a3a, 0xffd0a0], seed: 5.5, planet: { typ: 0, r: 380, dir: [0.38, -0.6, -0.7], dist: 1600, a: 0xc08050 }, sonne2: true },
    { neb: [0xff6a10, 0xffb030, 0xfff0c0], seed: 3.3, planet: { typ: 3, r: 300, dir: [0.38, -0.58, -0.72], dist: 1500, a: 0x1a0a06, b: 0xff6a10, c: 0xffe070, atmo: 0xffa040 }, grosseSonne: [-0.16, -0.28, -0.95] },
    { neb: [0x10c8d0, 0x8a4aff, 0xc0ffff], seed: 6.6, planet: { typ: 4, r: 420, dir: [-0.38, -0.56, -0.74], dist: 1800, a: 0xb8a8ff, b: 0x4a3ac8, c: 0xe8f8ff, atmo: 0x8af0ff }, kristalle: true },
    { neb: [0x8a3ad0, 0x3a5aff, 0xffd0f0], seed: 8.8, planet: { typ: 1, r: 430, dir: [0.38, -0.56, -0.74], dist: 1800, a: 0x9a7ad8, b: 0x4a3a98, c: 0xf0e0ff, atmo: 0xc8a8ff }, galaxie: [-0.14, -0.3, -0.94] },
    { neb: [0x5a2ad0, 0x22104a, 0xffb050], seed: 1.1, planet: null, loch: [-0.2, -0.4, -0.9] }
  ];

  // ═════════════════════ Shader ═════════════════════
  var HIMMEL_V = 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  var HIMMEL_F = NOISE + '\nuniform vec3 cA; uniform vec3 cB; uniform vec3 cC; uniform float seed; varying vec3 vD;\n' +
    'void main(){ vec3 d = normalize(vD); vec3 p = d * 2.3 + vec3(seed, seed * 0.7, seed * 1.3);\n' +
    ' float n = fbm(p); float n2 = fbm(p * 1.7 + vec3(n * 1.8) + 3.0);\n' +
    ' float band = exp(-pow(dot(d, normalize(vec3(0.25, 1.0, 0.35))) * 3.0, 2.0));\n' +
    ' vec3 col = vec3(0.0015, 0.002, 0.009);\n' +
    ' col += cA * pow(smoothstep(0.36, 0.92, n2), 1.6) * 0.6;\n' +
    ' col += cB * pow(smoothstep(0.42, 0.95, n), 1.8) * 0.5 * (0.4 + band);\n' +
    ' col += cC * band * 0.05 * (0.4 + n);\n' +
    ' col *= 0.4 + 0.6 * smoothstep(0.2, 0.62, fbm(p * 3.1 + 7.0));\n' +
    ' gl_FragColor = vec4(col, 1.0); }';
  var PLANET_V = 'varying vec3 vN; varying vec3 vP; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }';
  var PLANET_F = NOISE + '\nuniform vec3 cA; uniform vec3 cB; uniform vec3 cC; uniform vec3 atmo; uniform vec3 sonne; uniform int typ; uniform float seed;\n' +
    'varying vec3 vN; varying vec3 vP; varying vec3 vV;\n' +
    'void main(){ vec3 p = normalize(vP); vec3 n = normalize(vN); vec3 L = normalize((viewMatrix * vec4(sonne, 0.0)).xyz);\n' +
    ' float dif = max(dot(n, L), 0.0); vec3 col; vec3 glut = vec3(0.0); vec3 q = p * 1.0 + vec3(seed);\n' +
    ' if (typ == 1) { float b = p.y * 7.0 + fbm(q * 3.0) * 1.8; col = mix(cA, cB, 0.5 + 0.5 * sin(b * 2.6)); col = mix(col, cC, smoothstep(0.55, 0.95, fbm(q * 7.0 + vec3(0.0, p.y * 9.0, 0.0))) * 0.45); }\n' +
    ' else if (typ == 2) { float h = fbm(q * 2.6); col = h > 0.5 ? mix(cB, vec3(0.55, 0.48, 0.32), smoothstep(0.56, 0.78, h)) : cA * (0.55 + 0.7 * h);\n' +
    '   col = mix(col, vec3(0.95), smoothstep(0.82, 0.95, abs(p.y))); float w = smoothstep(0.52, 0.78, fbm(q * 4.2 + 3.0)); col = mix(col, cC, w * 0.85); }\n' +
    ' else if (typ == 3) { float h = fbm(q * 3.2); float riss = smoothstep(0.045, 0.0, abs(h - 0.5)); col = cA * (0.7 + h); glut = cB * riss * 1.6 + cC * pow(riss, 5.0) * 1.2; }\n' +
    ' else if (typ == 4) { float h = fbm(q * 3.4); col = mix(cB, cA, h); col = mix(col, cC, smoothstep(0.62, 0.9, h)); col = mix(col, cC, smoothstep(0.72, 0.92, abs(p.y))); }\n' +
    ' else { float h = fbm(q * 4.0); float k = rausch(q * 26.0); col = mix(cA * 0.5, cA, h) * (0.78 + 0.3 * k); }\n' +
    ' vec3 V = normalize(vV); float rand = pow(1.0 - max(dot(n, V), 0.0), 2.5);\n' +
    ' vec3 farbe = col * (dif * 1.25 + 0.025) + glut * (1.0 - dif * 0.4) + atmo * rand * (0.15 + dif) * 0.9;\n' +
    ' gl_FragColor = vec4(farbe, 1.0); }';
  var ATMO_F = 'uniform vec3 atmo; uniform vec3 sonne; varying vec3 vN; varying vec3 vP; varying vec3 vV;\n' +
    'void main(){ vec3 n = normalize(vN); vec3 V = normalize(vV); vec3 L = normalize((viewMatrix * vec4(sonne, 0.0)).xyz);\n' +
    ' float f = pow(1.0 - abs(dot(n, V)), 3.0); float l = 0.25 + max(dot(n, L), 0.0);\n' +
    ' gl_FragColor = vec4(atmo * f * l * 1.4, f * l); }';
  var RING_F = NOISE + '\nuniform vec3 cA; uniform vec3 cC; uniform float r0; uniform float r1; varying vec3 vP;\n' +
    'void main(){ float r = (length(vP.xy) - r0) / (r1 - r0); float b = rausch(vec3(r * 40.0, 0.0, 0.0)) * 0.6 + rausch(vec3(r * 140.0, 3.0, 0.0)) * 0.4;\n' +
    ' float a = smoothstep(0.0, 0.08, r) * smoothstep(1.0, 0.85, r) * (0.25 + 0.75 * b) * 0.75; gl_FragColor = vec4(mix(cA, cC, b) * a, a); }';
  var RING_V = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  // Scheibe des Schwarzen Lochs: wirbelt ganz langsam
  var SCHEIBE_F = NOISE + '\nuniform float zeit; uniform float r0; uniform float r1; varying vec3 vP;\n' +
    'void main(){ float r = (length(vP.xy) - r0) / (r1 - r0); float w = atan(vP.y, vP.x);\n' +
    ' float n = fbm(vec3(cos(w) * 2.0 + r * 3.0, sin(w) * 2.0 - zeit * 0.05, r * 6.0 - zeit * 0.08));\n' +
    ' float a = smoothstep(0.0, 0.06, r) * pow(1.0 - r, 1.6) * (0.35 + 0.9 * n);\n' +
    ' vec3 c = mix(vec3(1.0, 0.95, 0.8), vec3(1.0, 0.45, 0.1), smoothstep(0.0, 0.6, r)); gl_FragColor = vec4(c * a * 2.4, a); }';
  // Spielebene: feine Kreise alle 25 Meter, die Reichweite als leuchtender gestrichelter Ring, außen weich ausgeblendet
  var EBENE_V = 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  var EBENE_F = 'uniform float weite; uniform vec3 farbe; uniform vec3 rfarbe; varying vec2 vP;\n' +
    'float linie(float r, float m, float b){ return smoothstep(b, 0.0, abs(r - m)); }\n' +
    'void main(){ float r = length(vP); float a = 0.0;\n' +
    ' for (int i = 1; i <= 4; i++) a += linie(r, float(i) * 25.0, 0.35) * 0.09;\n' +
    ' float w = atan(vP.y, vP.x); float strich = step(0.45, fract(w * 30.0 / 6.2831853));\n' +
    ' float rw = linie(r, weite, 0.55) * (0.35 + 0.5 * strich); float innen = smoothstep(weite, weite * 0.4, r) * 0.045;\n' +
    ' a *= smoothstep(108.0, 92.0, r);\n' +
    ' vec3 c = farbe * a + rfarbe * (rw + innen); gl_FragColor = vec4(c, max(a, rw + innen)); }';
  // Lebensring um die Station: Bogen nach Lebenspunkten, Farbe grün → gelb → rot
  var HP_F = 'uniform float anteil; uniform vec3 farbe; varying vec3 vP;\n' +
    'void main(){ float w = atan(vP.x, vP.y) / 6.2831853 + 0.5; float an = step(w, anteil);\n' +
    ' vec3 c = mix(vec3(0.25, 0.3, 0.45) * 0.5, farbe * 1.6, an); gl_FragColor = vec4(c, 0.55 + 0.4 * an); }';
  // Schutzschild: Glaskugel, die nur am Rand leuchtet (und bei Treffern aufblitzt)
  var SCHILD_V = 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }';
  var SCHILD_F = 'uniform float staerke; uniform float blitz; uniform vec3 farbe; varying vec3 vN; varying vec3 vV;\n' +
    'void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2); float a = (f * 0.55 + 0.03) * staerke + blitz * (0.12 + f * 0.6);\n' +
    ' gl_FragColor = vec4(farbe * a, a); }';
  // Funken: runde, weiche Punkte, die zum Rand hin ausblenden
  var FUNKEN_V = 'attribute vec3 farbe; attribute float gr; attribute float alpha; uniform float skal; varying vec3 vC; varying float vA;\n' +
    'void main(){ vC = farbe; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = max(1.5, gr * skal / -mv.z); }';
  var FUNKEN_F = 'varying vec3 vC; varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c) * 2.0; float a = smoothstep(1.0, 0.0, d); a *= a;\n' +
    ' gl_FragColor = vec4(vC * a * vA, a * vA); }';

  // ═════════════════════ Formen der Gegner (17.12.2026: „bei den Gegnern noch einen drauflegen“) ═════════════════════
  // Jeder Gegner ist EIN Körper aus vielen Teilen – zusammengeschweißt, also nur ein Zeichen-Aufruf (schont das Handy).
  // Jedes Teil hat seine eigene Farbe und eigenes Leuchten (Augen, Fenster, Düsen, Kanten), das auch im Schatten strahlt.
  // Vorne ist +z (dorthin schauen die Schiffe = zur Station), oben +y, Größe etwa Radius 1 (wird mit der Gegner-Größe skaliert).
  var GEO = null, LEUCHT = { value: 1 };
  function klemm(v, a, b) { return v < a ? a : v > b ? b : v; }
  function farbe(h, k) { var c = new T.Color(h); return k === undefined ? c : c.multiplyScalar(k); }
  function mische(a, b, t) { return new T.Color(a).lerp(new T.Color(b), t); }
  /** Ein Bauteil: Form + Farbe + Leuchten (oder eine Funktion (x, y, z) → [Farbe, Leuchten] für Verläufe), gedreht und skaliert */
  function teil(geo, f, l, pos, rot, sk) {
    var g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    var s3 = typeof sk === 'number' ? new T.Vector3(sk, sk, sk) : sk ? new T.Vector3(sk[0], sk[1], sk[2]) : new T.Vector3(1, 1, 1);
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(pos ? pos[0] : 0, pos ? pos[1] : 0, pos ? pos[2] : 0),
      new T.Quaternion().setFromEuler(new T.Euler(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0)), s3));
    var P = g.attributes.position.array, n = P.length / 3, c = new Float32Array(n * 3), e = new Float32Array(n * 3);
    var fn = typeof f === 'function', cf = fn ? null : farbe(f), cl = fn || !l ? null : farbe(l);
    for (var i = 0; i < n; i++) {
      if (fn) { var q = f(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); cf = q[0]; cl = q[1]; }
      c[i * 3] = cf.r; c[i * 3 + 1] = cf.g; c[i * 3 + 2] = cf.b;
      if (cl) { e[i * 3] = cl.r; e[i * 3 + 1] = cl.g; e[i * 3 + 2] = cl.b; }
    }
    return { p: P, n: g.attributes.normal.array, c: c, e: e };
  }
  function schweisse(teile) {
    var n = 0, i, o = 0;
    for (i = 0; i < teile.length; i++) n += teile[i].p.length;
    var P = new Float32Array(n), N = new Float32Array(n), C = new Float32Array(n), E = new Float32Array(n);
    for (i = 0; i < teile.length; i++) { var q = teile[i]; P.set(q.p, o); N.set(q.n, o); C.set(q.c, o); E.set(q.e, o); o += q.p.length; }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3));
    g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('leucht', new T.BufferAttribute(E, 3));
    g.computeBoundingSphere();
    return g;
  }
  /** Metall-Stoff, der die Leucht-Farben der Teile dazurechnet (LEUCHT.value lässt alle zusammen leicht pulsieren) */
  function leuchtEinbau(sh) {
    sh.uniforms.leuchtK = LEUCHT;
    sh.vertexShader = 'attribute vec3 leucht;\nvarying vec3 vLeucht;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvLeucht = leucht;');
    sh.fragmentShader = 'uniform float leuchtK;\nvarying vec3 vLeucht;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += vLeucht * leuchtK;');
  }
  function leuchtSchluessel() { return 'sw-leucht'; }
  function leuchtMat(o) {
    var m = new T.MeshStandardMaterial(o);
    m.vertexColors = true; m.onBeforeCompile = leuchtEinbau; m.customProgramCacheKey = leuchtSchluessel;
    return m;
  }
  function keil(pkte, tiefe, fase) {
    var sh = new T.Shape(); sh.moveTo(pkte[0][0], pkte[0][1]);
    for (var i = 1; i < pkte.length; i++) sh.lineTo(pkte[i][0], pkte[i][1]);
    sh.closePath();
    return new T.ExtrudeGeometry(sh, fase ? { depth: tiefe, bevelEnabled: true, bevelThickness: fase, bevelSize: fase, bevelSegments: 1 } : { depth: tiefe, bevelEnabled: false });
  }
  function nachVorn(v) { var q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize()); var e = new T.Euler().setFromQuaternion(q); return [e.x, e.y, e.z]; }

  function baueFormen(TYP) {
    if (GEO) return GEO;
    GEO = { form: {} };
    var BOX = new T.BoxGeometry(1, 1, 1), ZYL = new T.CylinderGeometry(1, 1, 1, 24), KUGEL = new T.SphereGeometry(1, 16, 10), OKT = new T.OctahedronGeometry(1, 0);
    var DUNKEL = 0x15131c, DUESE = 0xffa040;
    function scheibe(t, f, l, pos, r) { t.push(teil(ZYL, f, l, pos, [PI / 2, 0, 0], [r, 0.02, r])); }   // flache Scheibe nach vorn/hinten
    function duese(t, x, y, z, r, len, gluehen) {
      t.push(teil(new T.CylinderGeometry(r * 0.85, r, len, 16), DUNKEL, null, [x, y, z], [PI / 2, 0, 0], 1));
      scheibe(t, 0xffc080, farbe(gluehen || DUESE, 3), [x, y, z - len / 2 - 0.012], r * 0.75);
    }

    // ── Quadrat → Würfel-Drohne: gepanzerter Würfel mit leuchtendem Auge ──
    (function () {
      var F = TYP.q.farbe, rumpf = mische(F, 0x262a3c, 0.62), platte = mische(F, 0xd8deec, 0.5), gl = farbe(F, 2.6), t = [];
      t.push(teil(BOX, rumpf, null, 0, 0, 1.12));
      [[0, 0.62, 0, 0.98, 0.1, 0.94], [0, -0.62, 0, 0.98, 0.1, 0.94], [0.62, 0, 0, 0.1, 0.98, 0.94], [-0.62, 0, 0, 0.1, 0.98, 0.94]].forEach(function (q) {
        t.push(teil(BOX, platte, null, [q[0], q[1], q[2]], 0, [q[3], q[4], q[5]]));
      });
      [[0, 0.675, 0, 0.07, 0.02, 0.8], [0.675, 0, 0, 0.02, 0.07, 0.8], [-0.675, 0, 0, 0.02, 0.07, 0.8]].forEach(function (q) {
        t.push(teil(BOX, gl, farbe(F, 1.3), [q[0], q[1], q[2]], 0, [q[3], q[4], q[5]]));
      });
      t.push(teil(BOX, DUNKEL, null, [0, 0, 0.6], 0, [0.96, 0.96, 0.08]));
      t.push(teil(ZYL, farbe(F), farbe(F, 3.2), [0, 0, 0.655], [PI / 2, 0, 0], [0.3, 0.08, 0.3]));
      t.push(teil(ZYL, 0xffffff, farbe(0xffffff, 3), [0, 0, 0.7], [PI / 2, 0, 0], [0.1, 0.02, 0.1]));
      t.push(teil(new T.TorusGeometry(0.37, 0.05, 8, 32), platte, farbe(F, 0.3), [0, 0, 0.66], 0, 1));
      [-0.46, 0.46].forEach(function (x) { t.push(teil(BOX, gl, gl, [x, 0, 0.655], 0, [0.05, 0.84, 0.04])); });
      [-0.46, 0.46].forEach(function (y) { t.push(teil(BOX, gl, gl, [0, y, 0.655], 0, [0.84, 0.05, 0.04])); });
      duese(t, 0, 0, -0.72, 0.3, 0.3);
      t.push(teil(new T.CylinderGeometry(0.022, 0.022, 0.55, 6), platte, null, [0.32, 0.92, -0.2], 0, 1));
      t.push(teil(KUGEL, gl, gl, [0.32, 1.2, -0.2], 0, 0.06));
      GEO.form.q = { geo: schweisse(t), flammen: [[0, 0, -1.02, 0.8, 0xff9a40]], metall: 0.72, rau: 0.32, schiff: 0.16 };
    })();

    // ── Pfeil → Pfeil-Jäger: schlanker Jäger mit gepfeilten Flügeln und zwei Düsen ──
    (function () {
      var F = TYP.p.farbe, rumpf = mische(F, 0x2c2f3a, 0.5), hell = mische(F, 0xffffff, 0.3), gl = farbe(F, 2.8), t = [];
      t.push(teil(new T.ConeGeometry(0.27, 1.15, 12), hell, null, [0, 0, 0.7], [PI / 2, 0, 0], 1));
      t.push(teil(new T.CylinderGeometry(0.27, 0.23, 0.95, 12), rumpf, null, [0, 0, -0.35], [PI / 2, 0, 0], 1));
      [1, -1].forEach(function (s) {
        t.push(teil(keil([[0.18 * s, 0.25], [1.12 * s, -0.62], [1.08 * s, -0.8], [0.2 * s, -0.72]], 0.06), rumpf, null, [0, 0.03, 0], [PI / 2, 0, 0], 1));
        t.push(teil(BOX, gl, gl, [1.1 * s, 0, -0.71], 0, [0.07, 0.09, 0.3]));
        t.push(teil(BOX, farbe(F), farbe(F, 1.5), [0.64 * s, 0.04, -0.17], [0, Math.atan2(0.94 * s, -0.87), 0], [0.035, 0.02, 1.15]));
      });
      t.push(teil(KUGEL, 0x0e2a44, farbe(0x3aa8ff, 0.55), [0, 0.19, 0.28], 0, [0.16, 0.12, 0.42]));
      t.push(teil(BOX, rumpf, null, [0, 0.33, -0.62], [-0.4, 0, 0], [0.05, 0.42, 0.4]));
      t.push(teil(BOX, gl, gl, [0, 0.53, -0.71], [-0.4, 0, 0], [0.06, 0.05, 0.2]));
      [0.15, -0.15].forEach(function (x) { duese(t, x, -0.02, -0.92, 0.12, 0.28); });
      GEO.form.p = { geo: schweisse(t), flammen: [[0.15, -0.02, -1.17, 0.55, 0xffa040], [-0.15, -0.02, -1.17, 0.55, 0xffa040]], metall: 0.72, rau: 0.3, schiff: 0.38 };
    })();

    // ── Brocken → glühender Asteroid: zerklüfteter Fels mit Lava-Rissen ──
    (function () {
      var F = TYP.b.farbe, g = new T.IcosahedronGeometry(1, 4), pos = g.attributes.position, merk = {}, z = zufall(23);
      for (var i = 0; i < pos.count; i++) {
        var x = pos.getX(i), y = pos.getY(i), w = pos.getZ(i), k = x.toFixed(3) + ',' + y.toFixed(3) + ',' + w.toFixed(3);
        if (!merk[k]) merk[k] = 0.84 + 0.2 * (Math.sin(x * 2.3 + 1) * Math.sin(y * 2.9 + 2) * Math.sin(w * 2.1 + 0.5) * 0.5 + 0.5) + z() * 0.08
          - 0.16 * Math.max(0, Math.sin(x * 5.1 + w * 3.3 + 0.7) - 0.6) * 2.5;
        pos.setXYZ(i, x * merk[k], y * merk[k], w * merk[k]);
      }
      g.scale(1.08, 0.86, 1); g.computeVertexNormals();
      // Lava-Risse wie bei einer Kruste aus Platten: Grenzen zwischen den nächsten zwei von 13 Punkten auf der Kugel
      var fels1 = farbe(0x171312), fels2 = farbe(0x3e3632), lava = farbe(0xff5a14), schwarz = farbe(0x0c0807), zp = zufall(41), pk = [];
      for (var j = 0; j < 11; j++) { var u = zp() * 2 - 1, wq = zp() * PI * 2, sq = Math.sqrt(1 - u * u); pk.push([Math.cos(wq) * sq, u, Math.sin(wq) * sq]); }
      var t = [teil(g, function (x, y, w) {
        var r = Math.sqrt(x * x + y * y + w * w), nx = x / r, ny = y / r, nz = w / r, d1 = 9, d2 = 9;
        for (var q = 0; q < pk.length; q++) { var dx = nx - pk[q][0], dy = ny - pk[q][1], dz = nz - pk[q][2], d = dx * dx + dy * dy + dz * dz; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
        var rand = Math.sqrt(d2) - Math.sqrt(d1), c = fels1.clone().lerp(fels2, klemm((r - 0.84) * 2.6, 0, 1));
        if (rand < 0.04) { var k = 1 - rand / 0.04; return [c.lerp(schwarz, 0.6), lava.clone().multiplyScalar(0.4 + 1.5 * k)]; }
        return [c, null];
      })];
      [[0.78, 0.38, 0.25, 0.3], [-0.55, -0.5, 0.45, 0.24], [0.1, 0.62, -0.7, 0.22]].forEach(function (q) {
        t.push(teil(new T.DodecahedronGeometry(1, 0), fels1.clone().lerp(fels2, 0.5), null, [q[0], q[1], q[2]], [q[0] * 3, q[1] * 3, 0], q[3]));
      });
      GEO.form.b = { geo: schweisse(t), flammen: [], metall: 0.06, rau: 0.92, flach: true };
    })();

    // ── Schütze → Kanonenboot: Sechseck-Rumpf, Geschützturm mit langem Rohr, Seitengondeln ──
    (function () {
      var F = TYP.s.farbe, rumpf = mische(F, 0x221f33, 0.6), hell = mische(F, 0xe4e0ff, 0.45), gl = farbe(F, 2.8), t = [];
      t.push(teil(new T.CylinderGeometry(0.95, 0.72, 0.3, 6), rumpf, null, 0, 0, 1));
      t.push(teil(new T.CylinderGeometry(0.7, 0.38, 0.26, 6), DUNKEL, null, [0, -0.27, 0], 0, 1));
      t.push(teil(new T.CylinderGeometry(0.56, 0.78, 0.12, 6), hell, null, [0, 0.21, 0], 0, 1));
      for (var i = 0; i < 6; i++) { var a = i * PI / 3 + PI / 6; t.push(teil(BOX, gl, gl, [Math.sin(a) * 0.805, 0.12, Math.cos(a) * 0.805], [0, a, 0], [0.84, 0.045, 0.03])); }
      t.push(teil(new T.CylinderGeometry(0.3, 0.36, 0.24, 14), rumpf, null, [0, 0.38, 0], 0, 1));
      t.push(teil(new T.SphereGeometry(0.26, 14, 8, 0, PI * 2, 0, PI / 2), hell, null, [0, 0.48, 0], 0, 1));
      t.push(teil(new T.CylinderGeometry(0.075, 0.095, 1.0, 10), DUNKEL, null, [0, 0.47, 0.55], [PI / 2, 0, 0], 1));
      t.push(teil(new T.CylinderGeometry(0.12, 0.12, 0.14, 12), rumpf, farbe(F, 0.6), [0, 0.47, 1.02], [PI / 2, 0, 0], 1));
      scheibe(t, gl, farbe(0xffffff, 2.6), [0, 0.47, 1.1], 0.07);
      [1, -1].forEach(function (s) {
        t.push(teil(BOX, hell, null, [0.98 * s, -0.02, -0.05], 0, [0.22, 0.2, 0.7]));
        t.push(teil(BOX, gl, gl, [0.98 * s, -0.02, 0.31], 0, [0.16, 0.12, 0.03]));
        duese(t, 0.98 * s, -0.02, -0.46, 0.09, 0.12, 0xc8a0ff);
      });
      t.push(teil(ZYL, gl, gl, [0, -0.41, 0], 0, [0.22, 0.02, 0.22]));
      GEO.form.s = { geo: schweisse(t), flammen: [[0.98, -0.02, -0.6, 0.42, 0xc8a0ff], [-0.98, -0.02, -0.6, 0.42, 0xc8a0ff]], metall: 0.7, rau: 0.3, schiff: 0.12, ring: 1 };
      // Kreisender Ring mit vier Lichtern (dreht sich ums Boot)
      var rt = [teil(new T.TorusGeometry(1.32, 0.035, 6, 64), farbe(F, 1.6), null, 0, [PI / 2, 0, 0], 1)];
      for (i = 0; i < 4; i++) { a = i * PI / 2; rt.push(teil(KUGEL, farbe(0xffffff, 1.6), null, [Math.cos(a) * 1.32, 0, Math.sin(a) * 1.32], 0, 0.09)); }
      GEO.sRing = schweisse(rt);
    })();

    // ── Teiler → Kristall-Träger: glühender Kern, Kristall-Splitter, zwei angedockte Pfeil-Jäger (die fliegen beim Platzen los) ──
    (function () {
      var F = TYP.t.farbe, Fp = TYP.p.farbe, glas = mische(F, 0x06281f, 0.6), hell = mische(F, 0xffffff, 0.2), t = [];
      t.push(teil(new T.IcosahedronGeometry(0.36, 1), farbe(F), farbe(F, 3.2), 0, 0, 1));
      [[0, 1, 0], [0, -1, 0], [1, 0.2, 0.3], [-1, 0.2, -0.3], [0.3, 0.1, 1], [-0.3, 0.1, -1], [0.7, -0.6, -0.5], [-0.7, -0.6, 0.5], [0.6, 0.7, -0.6], [-0.6, 0.6, 0.7]].forEach(function (d, i) {
        var v = new T.Vector3(d[0], d[1], d[2]).normalize(), lang = 0.5 + (i % 3) * 0.1;
        t.push(teil(OKT, function (x, y, w) {
          var k = klemm((Math.sqrt(x * x + y * y + w * w) - 0.3) / 0.8, 0, 1);
          return [glas.clone().lerp(hell, k * 0.6), farbe(F, 0.22 + k * 1.5)];
        }, null, [v.x * 0.55, v.y * 0.55, v.z * 0.55], nachVorn(v), [0.19, lang, 0.19]));
      });
      t.push(teil(new T.TorusGeometry(0.62, 0.035, 6, 40), hell, farbe(F, 2.4), 0, [PI / 2, 0, 0], 1));
      var pr = mische(Fp, 0x30343f, 0.4);
      [1, -1].forEach(function (s) {
        t.push(teil(new T.ConeGeometry(0.15, 0.6, 8), pr, null, [0.82 * s, 0, 0.06], [PI / 2, 0, 0], 1));
        t.push(teil(keil([[0, 0.12], [0.26, -0.2], [-0.26, -0.2]], 0.03), pr, null, [0.82 * s, 0.015, -0.06], [PI / 2, 0, 0], 1));
        t.push(teil(BOX, farbe(Fp, 2.5), farbe(Fp, 2.5), [0.82 * s, 0, -0.25], 0, [0.08, 0.06, 0.04]));
      });
      GEO.form.t = { geo: schweisse(t), flammen: [], metall: 0.35, rau: 0.16 };
    })();

    // ── Mutterschiffe: je Sektor eines von dreien (Untertasse, Schlachtkreuzer, Kristall-Königin) ──
    (function () {
      var F = TYP.boss.farbe, rumpf = mische(F, 0x1c1418, 0.82), hell = mische(F, 0xc8c0c8, 0.62), gl = farbe(F, 2.6), gold = farbe(0xffd27a), t = [], i, a, x, w;
      // 1) Untertasse mit Kuppel, Lichterkranz, vier Geschütztürmen und Hangar-Licht
      var prof = [[0, -0.3], [0.3, -0.29], [0.62, -0.22], [0.9, -0.1], [1.02, -0.02], [1.03, 0.02], [0.96, 0.07], [0.72, 0.13], [0.48, 0.17], [0.3, 0.19], [0, 0.2]].map(function (p) { return new T.Vector2(p[0], p[1]); });
      t.push(teil(new T.LatheGeometry(prof, 56), rumpf, null, 0, 0, 1));
      t.push(teil(new T.TorusGeometry(1.02, 0.045, 8, 72), gl, gl, 0, [PI / 2, 0, 0], 1));
      t.push(teil(new T.TorusGeometry(0.84, 0.022, 6, 72), DUNKEL, null, [0, 0.1, 0], [PI / 2, 0, 0], 1));
      t.push(teil(new T.TorusGeometry(0.5, 0.02, 6, 60), DUNKEL, null, [0, 0.17, 0], [PI / 2, 0, 0], 1));
      for (i = 0; i < 16; i++) { a = i / 16 * PI * 2; t.push(teil(BOX, i % 2 ? hell : mische(hell, 0x000000, 0.35), null, [Math.cos(a) * 0.93, 0.045, Math.sin(a) * 0.93], [0, -a, -0.5], [0.12, 0.02, 0.3])); }
      for (i = 0; i < 18; i++) { a = i / 18 * PI * 2; t.push(teil(KUGEL, gold, farbe(0xffd27a, 3), [Math.cos(a) * 0.9, -0.11, Math.sin(a) * 0.9], 0, 0.045)); }
      t.push(teil(new T.SphereGeometry(0.34, 28, 14, 0, PI * 2, 0, PI / 2), 0x3a0a14, farbe(F, 1.1), [0, 0.17, 0], 0, 1));
      t.push(teil(new T.TorusGeometry(0.34, 0.03, 6, 40), hell, null, [0, 0.18, 0], [PI / 2, 0, 0], 1));
      for (i = 0; i < 8; i++) { a = i / 8 * PI * 2 + PI / 8; t.push(teil(BOX, gl, farbe(F, 1.6), [Math.cos(a) * 0.72, 0.14, Math.sin(a) * 0.72], [0, -a, -0.21], [0.4, 0.02, 0.03])); }
      for (i = 0; i < 4; i++) {
        a = i / 4 * PI * 2 + PI / 4; x = Math.cos(a) * 0.55; w = Math.sin(a) * 0.55;
        t.push(teil(new T.CylinderGeometry(0.09, 0.11, 0.08, 10), DUNKEL, null, [x, 0.2, w], 0, 1));
        t.push(teil(new T.CylinderGeometry(0.025, 0.025, 0.24, 6), hell, null, [x + Math.cos(a) * 0.12, 0.24, w + Math.sin(a) * 0.12], [0, -a, -PI / 2], 1));
      }
      t.push(teil(new T.TorusGeometry(0.34, 0.035, 6, 36), 0xffa040, farbe(0xff8a30, 2.6), [0, -0.29, 0], [PI / 2, 0, 0], 1));
      t.push(teil(ZYL, farbe(F), farbe(F, 2.8), [0, -0.305, 0], 0, [0.24, 0.02, 0.24]));
      GEO.form.boss0 = { geo: schweisse(t), flammen: [[0, -0.42, 0, 0.9, F]], metall: 0.78, rau: 0.26, ring: 2 };
      var rt = [teil(new T.TorusGeometry(1.32, 0.028, 6, 96), farbe(F, 1.5), null, 0, [PI / 2, 0, 0], 1)];
      for (i = 0; i < 8; i++) { a = i / 8 * PI * 2; rt.push(teil(KUGEL, i % 2 ? farbe(0xffd27a, 1.6) : farbe(0xffffff, 1.6), null, [Math.cos(a) * 1.32, 0, Math.sin(a) * 1.32], 0, 0.06)); }
      GEO.bossRing = schweisse(rt);

      // 2) Schlachtkreuzer: langer Keil mit Brücke, Fensterreihen und drei großen Triebwerken
      t = [];
      var unten = [[0, 1.3], [0.7, -0.75], [0.55, -1.0], [-0.55, -1.0], [-0.7, -0.75]];
      t.push(teil(keil(unten, 0.2, 0.02), rumpf, null, [0, 0.0, 0], [PI / 2, 0, 0], 1));
      t.push(teil(keil([[0, 0.78], [0.45, -0.6], [0.35, -0.86], [-0.35, -0.86], [-0.45, -0.6]], 0.12, 0.015), hell, null, [0, 0.14, 0], [PI / 2, 0, 0], 1));
      t.push(teil(keil([[0, 0.9], [0.38, -0.72], [-0.38, -0.72]], 0.1), DUNKEL, null, [0, -0.2, 0], [PI / 2, 0, 0], 1));
      t.push(teil(BOX, hell, null, [0, 0.26, -0.55], 0, [0.36, 0.24, 0.3]));
      t.push(teil(BOX, rumpf, null, [0, 0.42, -0.6], 0, [0.62, 0.08, 0.18]));
      t.push(teil(BOX, 0xffd890, farbe(0xffd890, 2.5), [0, 0.42, -0.505], 0, [0.5, 0.03, 0.02]));
      t.push(teil(BOX, 0xffd890, farbe(0xffd890, 2.2), [0, 0.28, -0.395], 0, [0.26, 0.03, 0.02]));
      [1, -1].forEach(function (s) {
        var p0 = new T.Vector2(0.7 * s, -0.75), p1 = new T.Vector2(0, 1.3), wi = Math.atan2(p1.x - p0.x, p1.y - p0.y), nx = 0.95 * s, nz = -0.32;
        for (var k = 0; k < 11; k++) {
          var q = 0.08 + k * 0.075, px = p0.x + (p1.x - p0.x) * q + nx * 0.012, pz = p0.y + (p1.y - p0.y) * q + nz * 0.012;
          t.push(teil(BOX, 0xffd890, farbe(0xffd890, 2.4), [px, -0.1, pz], [0, wi, 0], [0.02, 0.035, 0.09]));
        }
      });
      t.push(teil(BOX, gl, gl, [0, 0.145, 0.05], 0, [0.04, 0.012, 1.3]));
      [-0.32, 0, 0.32].forEach(function (x) { duese(t, x, -0.08, -1.08, 0.17, 0.3); });
      [[0.2, 0.2], [-0.2, 0.2], [0.13, 0.46], [-0.13, 0.46]].forEach(function (q) {
        t.push(teil(new T.CylinderGeometry(0.06, 0.075, 0.06, 10), DUNKEL, null, [q[0], 0.175, q[1]], 0, 1));
        t.push(teil(new T.CylinderGeometry(0.018, 0.018, 0.18, 6), hell, null, [q[0], 0.195, q[1] + 0.09], [PI / 2, 0, 0], 1));
      });
      GEO.form.boss1 = { geo: schweisse(t), flammen: [[-0.32, -0.08, -1.35, 0.7, 0xff9a40], [0, -0.08, -1.35, 0.8, 0xff9a40], [0.32, -0.08, -1.35, 0.7, 0xff9a40]], metall: 0.75, rau: 0.3, schiff: 0.05 };

      // 3) Kristall-Königin: glühendes Herz in einer Krone aus Kristallen, goldene Ringe
      t = [];
      var glas = mische(F, 0x1a0010, 0.7), hellK = mische(F, 0xff2a8a, 0.45), herzL = farbe(0xff3a6a, 2.4);
      function kristall(x, y, w) { var k = klemm((Math.sqrt(x * x + y * y + w * w) - 0.35) / 0.95, 0, 1); return [glas.clone().lerp(hellK, k), hellK.clone().multiplyScalar(0.04 + k * k * 1.1)]; }
      t.push(teil(new T.IcosahedronGeometry(0.3, 2), 0xff7a9a, herzL, 0, 0, 1));
      t.push(teil(new T.IcosahedronGeometry(0.4, 1), 0x2a0a18, null, 0, [0.3, 0.2, 0], [1, 0.32, 1]));   // dunkler Gürtel ums Herz
      t.push(teil(new T.TorusGeometry(0.45, 0.06, 8, 40), 0x2a0a18, null, 0, [PI / 2, 0, 0], 1));
      for (i = 0; i < 10; i++) {
        a = i / 10 * PI * 2; var v = new T.Vector3(Math.cos(a), i % 2 ? 0.25 : -0.12, Math.sin(a)).normalize(), lang = i % 2 ? 0.42 : 0.55;
        t.push(teil(OKT, kristall, null, [v.x * 0.66, v.y * 0.66, v.z * 0.66], nachVorn(v), [0.15, lang, 0.15]));
      }
      t.push(teil(OKT, kristall, null, [0, 0.68, 0], 0, [0.26, 0.58, 0.26]));
      t.push(teil(OKT, kristall, null, [0, -0.58, 0], 0, [0.2, 0.42, 0.2]));
      t.push(teil(new T.TorusGeometry(0.62, 0.035, 8, 56), gold, farbe(0xffd27a, 0.8), 0, [PI / 2, 0, 0], 1));
      t.push(teil(new T.TorusGeometry(0.5, 0.028, 8, 48), gold, farbe(0xffd27a, 0.6), 0, [PI / 2 - 0.5, 0, 0.3], 1));
      GEO.form.boss2 = { geo: schweisse(t), flammen: [], metall: 0.25, rau: 0.3 };
    })();

    GEO.schuss = new T.CylinderGeometry(0.2, 0.2, 3.2, 6, 1); GEO.schuss.rotateX(PI / 2);
    GEO.truemmer = new T.TetrahedronGeometry(0.6, 0);
    GEO.welle = new T.RingGeometry(0.9, 1, 96); GEO.welle.rotateX(-PI / 2);
    (function () {
      var weiss = 0xcfe9e2, mint = 0x3affb0, ml = farbe(0x3affb0, 2.2), t = [], sx;
      t.push(teil(KUGEL, weiss, null, [0, 0, 0], 0, [0.62, 0.38, 1.05]));
      t.push(teil(new T.ConeGeometry(0.34, 0.9, 12), weiss, null, [0, 0, 1.25], [PI / 2, 0, 0], 1));
      t.push(teil(KUGEL, 0x0b3a30, farbe(0x6ffff0, 1.6), [0, 0.22, 0.5], 0, [0.26, 0.16, 0.36]));   // Cockpit
      t.push(teil(BOX, mint, ml, [0, 0.36, -0.1], 0, [0.08, 0.05, 1.3]));                             // Rücken-Streifen
      for (sx = -1; sx <= 1; sx += 2) {
        t.push(teil(keil([[0, 0.5], [sx * 1.15, -0.3], [sx * 1.15, -0.62], [0, -0.55]], 0.08, 0.02), weiss, null, [sx * 0.3, 0.0, 0], [PI / 2, 0, 0], 1));
        t.push(teil(new T.CylinderGeometry(0.2, 0.24, 1.0, 12), 0x2a3038, null, [sx * 1.25, -0.02, -0.35], [PI / 2, 0, 0], 1));
        t.push(teil(new T.TorusGeometry(0.22, 0.04, 6, 16), mint, ml, [sx * 1.25, -0.02, 0.15], 0, 1));
        t.push(teil(ZYL, 0xc0ffe8, farbe(mint, 3), [sx * 1.25, -0.02, -0.86], [PI / 2, 0, 0], [0.16, 0.02, 0.16]));
        t.push(teil(BOX, mint, ml, [sx * 0.8, -0.02, -0.25], 0, [0.5, 0.04, 0.06]));
      }
      GEO.drohne = schweisse(t);
    })();
    GEO.komet = new T.IcosahedronGeometry(1.6, 1);
    return GEO;
  }

  // ═════════════════════ Die Welt ═════════════════════
  function neu(feld, o) {
    T = window.THREE;
    if (!T || !T.WebGLRenderer) return null;
    var handy = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || Math.min(screen.width, screen.height) < 600;
    var r;
    try { r = new T.WebGLRenderer({ antialias: true, powerPreference: handy ? 'default' : 'high-performance' }); } catch (e) { return null; }
    if (!r || !r.getContext()) return null;
    if (window.SpielBilder) SpielBilder.drei(T, r, null);   // nach einem Handy-Ausfall: Licht und Spiegelungen neu
    var pr = Math.min(handy ? 1.6 : 2, window.devicePixelRatio || 1);
    r.setPixelRatio(pr);
    r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
    var cvs = r.domElement; cvs.className = 'st-3d';
    feld.insertBefore(cvs, feld.firstChild);
    var TYP = o.TYP;
    baueFormen(TYP);
    var sz = new T.Scene();
    var kam = new T.PerspectiveCamera(40, 1, 1, 7000);
    var breite = 1, hoehe = 1, tot = false, weg = false, uhr = 0;

    // ── Licht + Spiegelungen ──
    var sonneDir = richtung([0.45, 0.78, 0.48]);
    var sonne = new T.DirectionalLight(0xfff0dc, 2.6); sonne.position.copy(sonneDir).multiplyScalar(100); sz.add(sonne);
    var gegenlicht = new T.DirectionalLight(0x7a9aff, 1.1); gegenlicht.position.set(-60, -20, -80); sz.add(gegenlicht);
    var sonne2 = new T.DirectionalLight(0x9fc8ff, 0); sonne2.position.set(-80, 30, -40); sz.add(sonne2);
    var himmelLicht = new T.HemisphereLight(0x6a80ff, 0x241038, 0.55); sz.add(himmelLicht);
    var blitzLicht = new T.PointLight(0xffb070, 0, 140, 1); sz.add(blitzLicht);
    (function umgebung() {
      var es = new T.Scene();
      var kugel = new T.Mesh(new T.SphereGeometry(50, 32, 16), new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true }));
      var p = kugel.geometry.attributes.position, c = new Float32Array(p.count * 3);
      for (var i = 0; i < p.count; i++) {
        var y = p.getY(i) / 50, a = new T.Color(0x0a1030).lerp(new T.Color(0x3a4a9a), Math.max(0, y)).lerp(new T.Color(0x2a1030), Math.max(0, -y) * 0.6);
        c[i * 3] = a.r; c[i * 3 + 1] = a.g; c[i * 3 + 2] = a.b;
      }
      kugel.geometry.setAttribute('color', new T.BufferAttribute(c, 3)); es.add(kugel);
      [[sonneDir.x * 40, sonneDir.y * 40, sonneDir.z * 40, 0xffffff, 14], [-30, -8, -30, 0x6a9aff, 9], [10, 35, -25, 0xbfd0ff, 7]].forEach(function (q) {
        var m = new T.Mesh(new T.PlaneGeometry(q[4], q[4] * 0.6), new T.MeshBasicMaterial({ color: q[3], side: T.DoubleSide }));
        m.position.set(q[0], q[1], q[2]); m.lookAt(0, 0, 0); es.add(m);
      });
      var pm = new T.PMREMGenerator(r);
      sz.environment = pm.fromScene(es, 0.04).texture; sz.environmentIntensity = 0.9;
      pm.dispose();
    })();

    // ── Himmel: Nebel einmal je Sektor in einen Würfel gemalt (kostet danach nichts mehr) ──
    var himmelMat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, vertexShader: HIMMEL_V, fragmentShader: HIMMEL_F,
      uniforms: { cA: { value: new T.Color() }, cB: { value: new T.Color() }, cC: { value: new T.Color() }, seed: { value: 0 } } });
    var himmelSz = new T.Scene(); himmelSz.add(new T.Mesh(new T.SphereGeometry(100, 64, 32), himmelMat));
    var wuerfel = new T.WebGLCubeRenderTarget(handy ? 768 : 1024, { type: T.HalfFloatType });
    var wuerfelKam = new T.CubeCamera(1, 500, wuerfel);
    sz.background = wuerfel.texture;

    // Sterne: viele kleine und ein paar helle, fest am Himmel
    function sternFeld(n, rad, gr, hell, samen, rund) {
      var g = new T.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), z = zufall(samen);
      var farben = [new T.Color(0xffffff), new T.Color(0xcfe0ff), new T.Color(0xfff0d0), new T.Color(0xffd0c0), new T.Color(0xc8d8ff)];
      for (var i = 0; i < n; i++) {
        var u = z() * 2 - 1, w = z() * PI * 2, s = Math.sqrt(1 - u * u);
        pos[i * 3] = Math.cos(w) * s * rad; pos[i * 3 + 1] = u * rad; pos[i * 3 + 2] = Math.sin(w) * s * rad;
        var f = farben[Math.floor(z() * farben.length)], h = hell * (0.35 + z() * 0.65);
        col[i * 3] = f.r * h; col[i * 3 + 1] = f.g * h; col[i * 3 + 2] = f.b * h;
      }
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
      return new T.Points(g, new T.PointsMaterial({ size: gr * pr, sizeAttenuation: false, vertexColors: true, map: rund ? glowTex() : null,
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
    }
    sz.add(sternFeld(handy ? 1800 : 2600, 3200, 1.6, 1, 3, false));
    sz.add(sternFeld(90, 3100, 5, 1.2, 9, true));

    // ── Spielebene + Station ──
    var ebeneMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: EBENE_V, fragmentShader: EBENE_F,
      uniforms: { weite: { value: 46 }, farbe: { value: new T.Color(0x8fb0ff) }, rfarbe: { value: new T.Color(0x7fe8ff) } } });
    var ebene = new T.Mesh(new T.CircleGeometry(112, 128), ebeneMat); ebene.rotation.x = -PI / 2; ebene.renderOrder = -1; sz.add(ebene);

    var station = new T.Group(); sz.add(station);
    var metall = new T.MeshStandardMaterial({ color: 0xdfe6f5, metalness: 0.78, roughness: 0.3 });
    var dunkel = new T.MeshStandardMaterial({ color: 0x3a4566, metalness: 0.65, roughness: 0.42 });
    var gold = new T.MeshStandardMaterial({ color: 0xffc95a, metalness: 0.95, roughness: 0.22 });
    var leucht = new T.MeshBasicMaterial({ color: 0x9ff6ff, toneMapped: false });
    var segelMat = new T.MeshStandardMaterial({ map: segelTex(), metalness: 0.55, roughness: 0.25, emissive: 0x0a2a7a, emissiveIntensity: 0.35 });
    var kern = new T.Mesh(new T.SphereGeometry(4, 40, 24), metall); station.add(kern);
    var guertel = new T.Mesh(new T.TorusGeometry(4.05, 0.5, 12, 48), dunkel); guertel.rotation.x = PI / 2; station.add(guertel);
    var fenster = new T.InstancedMesh(new T.BoxGeometry(0.55, 0.3, 0.25), leucht, 24), mx = new T.Object3D();
    for (var i = 0; i < 24; i++) {
      var fw = (i % 12) / 12 * PI * 2 + (i >= 12 ? PI / 12 : 0), fy = i < 12 ? 1.35 : -1.35, fr = Math.sqrt(16 - fy * fy) + 0.02;
      mx.position.set(Math.cos(fw) * fr, fy, Math.sin(fw) * fr); mx.lookAt(0, fy, 0); mx.updateMatrix(); fenster.setMatrixAt(i, mx.matrix);
    }
    station.add(fenster);
    var wohnring = new T.Group(); station.add(wohnring);
    var ringM = new T.Mesh(new T.TorusGeometry(7.6, 0.78, 14, 80), metall); ringM.rotation.x = PI / 2; wohnring.add(ringM);
    var ringL = new T.Mesh(new T.TorusGeometry(7.6, 0.2, 6, 80), leucht); ringL.rotation.x = PI / 2; ringL.position.y = 0.62; wohnring.add(ringL);
    var ringU = new T.Mesh(new T.TorusGeometry(7.6, 0.2, 6, 80), leucht); ringU.rotation.x = PI / 2; ringU.position.y = -0.62; wohnring.add(ringU);
    for (i = 0; i < 4; i++) {
      var sp = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 3.2, 10), dunkel);
      sp.rotation.z = PI / 2; var sg = new T.Group(); sg.rotation.y = i * PI / 2; sp.position.x = 5.6; sg.add(sp); wohnring.add(sg);
    }
    var navR = new T.Mesh(new T.SphereGeometry(0.28, 10, 8), new T.MeshBasicMaterial({ color: 0xff3a4a, toneMapped: false })); navR.position.set(8.5, 0, 0); wohnring.add(navR);
    var navG = new T.Mesh(new T.SphereGeometry(0.28, 10, 8), new T.MeshBasicMaterial({ color: 0x3aff8a, toneMapped: false })); navG.position.set(-8.5, 0, 0); wohnring.add(navG);
    // Sonnensegel: vier Flügel zwischen den Speichen, leicht schräg wie ein Windrad (drehen mit dem Ring)
    for (i = 0; i < 4; i++) {
      var fl = new T.Group(); fl.rotation.y = i * PI / 2 + PI / 4; wohnring.add(fl);
      var seg = new T.Mesh(new T.BoxGeometry(2.5, 0.12, 2.3), segelMat); seg.position.x = 5.6; seg.rotation.x = 0.42; fl.add(seg);
      var rahmen = new T.Mesh(new T.BoxGeometry(2.7, 0.08, 0.14), gold); rahmen.position.set(5.6, 0, 0); fl.add(rahmen);
    }
    // unten: kurze Antenne mit goldener Schüssel
    var mast = new T.Mesh(new T.CylinderGeometry(0.3, 0.45, 3.2, 10), dunkel); mast.position.y = -5; station.add(mast);
    var schuessel = new T.Mesh(new T.SphereGeometry(1.5, 22, 10, 0, PI * 2, 0, PI / 2.6), gold); schuessel.rotation.x = PI; schuessel.position.y = -6.2; station.add(schuessel);
    station.scale.setScalar(1.18);
    // oben: der drehbare Geschützturm (zielt auf den Gegner, der gerade dran ist)
    var turm = new T.Group(); turm.position.y = 3.7; station.add(turm);
    turm.add(new T.Mesh(new T.CylinderGeometry(1.5, 1.95, 1.0, 22), dunkel));
    var kopf = new T.Group(); kopf.position.y = 0.9; turm.add(kopf);
    var gehaeuse = new T.Mesh(new T.BoxGeometry(2.6, 1.3, 2.3), metall); kopf.add(gehaeuse);
    var lauf = new T.Group(); kopf.add(lauf);
    [-0.48, 0.48].forEach(function (z) { var l = new T.Mesh(new T.CylinderGeometry(0.2, 0.26, 4.2, 12), dunkel); l.rotation.z = -PI / 2; l.position.set(2.3, 0, z); lauf.add(l); });
    var muendung = new T.Object3D(); muendung.position.set(4.5, 0, 0); lauf.add(muendung);
    var zusatzRohre = new T.Group(); zusatzRohre.visible = false; lauf.add(zusatzRohre);
    [-1.25, 1.25].forEach(function (z) {
      var l = new T.Mesh(new T.CylinderGeometry(0.15, 0.2, 3.2, 10), dunkel); l.rotation.z = -PI / 2; l.position.set(1.9, 0.15, z); zusatzRohre.add(l);
      var h = new T.Mesh(new T.BoxGeometry(1.2, 0.7, 0.55), metall); h.position.set(0.4, 0.1, z); zusatzRohre.add(h);
      var r = new T.Mesh(new T.TorusGeometry(0.2, 0.05, 6, 14), leucht); r.rotation.y = PI / 2; r.position.set(3.4, 0.15, z); zusatzRohre.add(r);
    });
    var feuer = new T.Sprite(new T.SpriteMaterial({ map: funkelTex(), color: 0x9ff6ff, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
    feuer.scale.setScalar(0.001); muendung.add(feuer);
    var kernGlow = new T.Sprite(glowMat(0x6ff3ff, 0.35)); kernGlow.scale.setScalar(16); station.add(kernGlow);
    var schildMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: SCHILD_V, fragmentShader: SCHILD_F,
      uniforms: { staerke: { value: 0 }, blitz: { value: 0 }, farbe: { value: new T.Color(0x5aa8ff) } } });
    var schild = new T.Mesh(new T.SphereGeometry(12.6, 48, 24), schildMat); station.add(schild);
    var hpMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: RING_V, fragmentShader: HP_F,
      uniforms: { anteil: { value: 1 }, farbe: { value: new T.Color(0x5cf08f) } } });
    var hpRing = new T.Mesh(new T.RingGeometry(10.4, 11.2, 128), hpMat); hpRing.rotation.x = -PI / 2; hpRing.position.y = -0.3; station.add(hpRing);
    var stationTreffer = 0, stationGlut = new T.Color();

    // ── Die Station wächst mit ihrer Klasse (Mk II … Mk X): man sieht, wie weit man schon ist ──
    var ausbau = [], mkJetzt = -1, gyro1 = null, gyro2 = null, funkler = null, aura = null, mkLicht = null;
    function abKlasse(obj, k, eltern) { obj.visible = false; (eltern || station).add(obj); ausbau.push({ o: obj, k: k }); return obj; }
    (function () {
      var i, a, g;
      mkLicht = new T.MeshBasicMaterial({ color: 0x9ff6ff, toneMapped: false });
      // Mk II: Außenring mit Lichterkette, über vier Streben am Wohnring befestigt (dreht mit)
      g = abKlasse(new T.Group(), 1, wohnring);
      var ar = new T.Mesh(new T.TorusGeometry(9.4, 0.17, 8, 120), metall); ar.rotation.x = PI / 2; g.add(ar);
      var arL = new T.Mesh(new T.TorusGeometry(9.4, 0.07, 6, 120), leucht); arL.rotation.x = PI / 2; arL.position.y = 0.2; g.add(arL);
      for (i = 0; i < 4; i++) { var st = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 1.2, 8), dunkel); st.rotation.z = PI / 2; var sg = new T.Group(); sg.rotation.y = i * PI / 2; st.position.x = 8.85; sg.add(st); g.add(sg); }
      var lk = new T.InstancedMesh(new T.SphereGeometry(0.2, 8, 6), mkLicht, 16), lo = new T.Object3D();
      for (i = 0; i < 16; i++) { a = i / 16 * PI * 2; lo.position.set(Math.cos(a) * 9.4, 0.25, Math.sin(a) * 9.4); lo.updateMatrix(); lk.setMatrixAt(i, lo.matrix); }
      g.add(lk);
      // Mk III: vier Wohn-Module auf dem Wohnring, mit Fensterreihen
      g = abKlasse(new T.Group(), 2, wohnring);
      for (i = 0; i < 4; i++) {
        a = i * PI / 2 + PI / 4;
        var mg = new T.Group(); mg.position.set(Math.cos(a) * 7.6, 0, Math.sin(a) * 7.6); mg.rotation.y = -a; g.add(mg);
        mg.add(new T.Mesh(new T.CylinderGeometry(0.95, 0.95, 2.6, 18), metall));
        var dk = new T.Mesh(new T.SphereGeometry(0.95, 18, 8, 0, PI * 2, 0, PI / 2), gold); dk.position.y = 1.3; mg.add(dk);
        for (var j = 0; j < 3; j++) { var fe = new T.Mesh(new T.BoxGeometry(0.12, 0.28, 0.5), leucht); fe.position.set(0.95, -0.6 + j * 0.6, 0); mg.add(fe); var fe2 = fe.clone(); fe2.position.x = -0.95; mg.add(fe2); }
      }
      // Mk IV: vier Sensor-Arme schräg nach oben, mit leuchtenden Spitzen
      g = abKlasse(new T.Group(), 3);
      for (i = 0; i < 4; i++) {
        var arm = new T.Group(); arm.rotation.y = i * PI / 2 + PI / 4; g.add(arm);
        var st2 = new T.Mesh(new T.CylinderGeometry(0.12, 0.2, 5.2, 8), dunkel); st2.position.set(4.2, 3.6, 0); st2.rotation.z = -0.95; arm.add(st2);
        var sp = new T.Mesh(new T.SphereGeometry(0.32, 12, 8), mkLicht); sp.position.set(6.3, 5.1, 0); arm.add(sp);
        var sps = new T.Sprite(glowMat(0x9ff6ff, 0.8)); sps.position.copy(sp.position); sps.scale.setScalar(2.4); arm.add(sps);
      }
      // Mk VI und VII: zwei schräge Kreisel-Ringe, die sich gegeneinander drehen
      function kreisel(neig) {
        var k = new T.Group(); k.rotation.x = neig;
        var kr = new T.Mesh(new T.TorusGeometry(10.2, 0.12, 6, 120), gold); kr.rotation.x = PI / 2; k.add(kr);
        for (var q = 0; q < 6; q++) { var kn = new T.Mesh(new T.SphereGeometry(0.32, 10, 8), mkLicht); var w = q / 6 * PI * 2; kn.position.set(Math.cos(w) * 10.2, 0, Math.sin(w) * 10.2); k.add(kn); }
        return k;
      }
      gyro1 = abKlasse(new T.Group(), 5); gyro1.add(kreisel(0.42));
      gyro2 = abKlasse(new T.Group(), 6); gyro2.add(kreisel(-0.42));
      // Mk VIII: Lichtfunken, die um die Station kreisen
      funkler = abKlasse(new T.Group(), 7);
      for (i = 0; i < 18; i++) { var fs = new T.Sprite(glowMat(i % 3 ? 0x9ff6ff : 0xffd27a, 0.9)); fs.scale.setScalar(1.1 + (i % 4) * 0.25); fs.userData = { w: i / 18 * PI * 2, h: Math.sin(i * 2.3) * 3, r: 11 + (i % 3) * 0.6 }; funkler.add(fs); }
      // Mk IX: goldene Krone aus Zacken auf dem Außenring
      g = abKlasse(new T.Group(), 8, wohnring);
      for (i = 0; i < 12; i++) { a = i / 12 * PI * 2; var z = new T.Mesh(new T.ConeGeometry(0.35, 1.8, 8), gold); z.position.set(Math.cos(a) * 9.4, 1.05, Math.sin(a) * 9.4); g.add(z); }
      // Mk X: goldene Aura
      aura = abKlasse(new T.Sprite(glowMat(0xffd27a, 0.32)), 9); aura.scale.setScalar(34);
    })();
    function setzeKlasse(k) {
      if (k === mkJetzt) return;
      var hoch = mkJetzt >= 0 && k > mkJetzt;
      mkJetzt = k;
      for (var i = 0; i < ausbau.length; i++) ausbau[i].o.visible = k >= ausbau[i].k;
      // Mk V: alles Leuchtende wird golden, der Gürtel um den Kern auch
      leucht.color.set(k >= 4 ? 0xffe08a : 0x9ff6ff); mkLicht.color.set(k >= 4 ? 0xffe08a : 0x9ff6ff);
      guertel.material = k >= 4 ? gold : dunkel;
      if (hoch) {   // Ausbau-Moment: Lichtblitz und Ringwelle
        druckwelle(new T.Vector3(0, 0, 0), new T.Color(0xffd27a), 60, 1.2); druckwelle(new T.Vector3(0, 0, 0), new T.Color(0x9ff6ff), 40, 0.8);
        blitz(new T.Vector3(0, 3, 0), new T.Color(0xfff0c0), 50, 0.9, funkelTex());
        spruehen(new T.Vector3(0, 2, 0), new T.Color(0xffd27a), handy ? 80 : 140, 40, 2.4);
      }
    }

    // ── Pools: Gegner, Schüsse, Funken, Trümmer, Blitze, Druckwellen ──
    var szGegner = new T.Group(); sz.add(szGegner);
    var pools = { q: [], p: [], b: [], s: [], t: [], boss0: [], boss1: [], boss2: [] }, aktiv = [], bild = 0;
    var ringMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: 0.85 });
    var GOLD = new T.Color(0xffd84d);
    function gegnerModell(art) {
      var gtyp = art.slice(0, 4) === 'boss' ? 'boss' : art, F = GEO.form[art], farbe = new T.Color(TYP[gtyp].farbe), grp = new T.Group();
      var teile = { typ: art, gtyp: gtyp, form: F };
      var mat = leuchtMat({ color: 0xffffff, metalness: F.metall, roughness: F.rau, flatShading: !!F.flach, emissive: farbe, emissiveIntensity: 0 });
      var koerper = new T.Mesh(F.geo, mat); grp.add(koerper);
      var glow = new T.Sprite(glowMat(farbe, 0.35)); glow.scale.setScalar(gtyp === 'boss' ? 2.5 : 2.8); grp.add(glow);
      var fl = [];
      F.flammen.forEach(function (q) { var s = new T.Sprite(glowMat(q[4], 0.95)); s.position.set(q[0], q[1], q[2]); s.scale.setScalar(q[3]); s.userData.gr = q[3]; koerper.add(s); fl.push(s); });
      if (F.ring) { var ring = new T.Mesh(F.ring === 2 ? GEO.bossRing : GEO.sRing, ringMat); koerper.add(ring); teile.ring = ring; }
      teile.koerper = koerper; teile.mat = mat; teile.glow = glow; teile.farbe = farbe; teile.flammen = fl;
      grp.userData = teile;
      return grp;
    }
    function holeGegner(g) {
      var art = g.typ === 'boss' ? 'boss' + (Math.max(0, weltNr) % 3) : g.typ;
      var m = pools[art].pop() || gegnerModell(art);
      m.visible = true; szGegner.add(m);
      return m;
    }
    function gibGegner(m) { m.visible = false; szGegner.remove(m); pools[m.userData.typ].push(m); }

    var szSchuss = new T.Group(); sz.add(szSchuss);
    var schussPool = [], schussAktiv = [];
    var schussMat = new T.MeshBasicMaterial({ color: 0xbff8ff, toneMapped: false }), kritMat = new T.MeshBasicMaterial({ color: 0xffe66b, toneMapped: false });
    function holeSchuss(krit) {
      var m = schussPool.pop();
      if (!m) { m = new T.Mesh(GEO.schuss, schussMat); var gl = new T.Sprite(glowMat(0x6ff3ff, 0.7)); gl.scale.setScalar(2.6); m.add(gl); m.userData.gl = gl; }
      m.material = krit ? kritMat : schussMat; m.userData.gl.material.color.set(krit ? 0xffd040 : 0x6ff3ff);
      m.scale.setScalar(krit ? 1.45 : 1); m.visible = true; szSchuss.add(m);
      return m;
    }
    var gkPool = [], gkAktiv = [];
    function holeGk() {
      var s = gkPool.pop();
      if (!s) { s = new T.Sprite(glowMat(0xd6a0ff, 1)); s.scale.setScalar(3.2); }
      s.visible = true; szSchuss.add(s);
      return s;
    }

    // Funken (ein einziges Punkte-Bündel für alles)
    var FMAX = handy ? 1100 : 1800, fPos = new Float32Array(FMAX * 3), fCol = new Float32Array(FMAX * 3), fGr = new Float32Array(FMAX), fA = new Float32Array(FMAX);
    var funkGeo = new T.BufferGeometry();
    funkGeo.setAttribute('position', new T.BufferAttribute(fPos, 3).setUsage(T.DynamicDrawUsage));
    funkGeo.setAttribute('farbe', new T.BufferAttribute(fCol, 3).setUsage(T.DynamicDrawUsage));
    funkGeo.setAttribute('gr', new T.BufferAttribute(fGr, 1).setUsage(T.DynamicDrawUsage));
    funkGeo.setAttribute('alpha', new T.BufferAttribute(fA, 1).setUsage(T.DynamicDrawUsage));
    funkGeo.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
    var funkMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: FUNKEN_V, fragmentShader: FUNKEN_F, uniforms: { skal: { value: 600 } } });
    var funkPunkte = new T.Points(funkGeo, funkMat); funkPunkte.frustumCulled = false; sz.add(funkPunkte);
    var funken = [];
    function funke(x, y, z, vx, vy, vz, farbe, gr, leben, zieh) {
      if (funken.length >= FMAX) funken.shift();
      funken.push({ x: x, y: y, z: z, vx: vx, vy: vy, vz: vz, r: farbe.r, g: farbe.g, b: farbe.b, gr: gr, l: leben, lm: leben, zieh: zieh || 0.9 });
    }
    var tmpC = new T.Color(), weiss = new T.Color(1.6, 1.5, 1.3);
    function spruehen(p, farbe, n, kraft, gr) {
      for (var i = 0; i < n; i++) {
        var u = Math.random() * 2 - 1, w = Math.random() * PI * 2, s = Math.sqrt(1 - u * u), v = kraft * (0.3 + Math.random() * 0.9);
        tmpC.copy(Math.random() < 0.25 ? weiss : farbe).multiplyScalar(1.2 + Math.random() * 0.8);
        funke(p.x, p.y, p.z, Math.cos(w) * s * v, u * v * 0.8, Math.sin(w) * s * v, tmpC, (gr || 1.6) * (0.6 + Math.random() * 0.8), 0.45 + Math.random() * 0.6, 0.93);
      }
    }
    // Trümmer: kleine kantige Stücke, die davonwirbeln und kleiner werden
    var truemmerPool = [], truemmer = [];
    function truemmerWurf(p, farbe, n, kraft, gr) {
      for (var i = 0; i < n; i++) {
        var m = truemmerPool.pop();
        if (!m) m = new T.Mesh(GEO.truemmer, new T.MeshStandardMaterial({ metalness: 0.4, roughness: 0.5, flatShading: true }));
        m.material.color.copy(farbe).multiplyScalar(0.45); m.material.emissive.copy(farbe); m.material.emissiveIntensity = 0.6;
        var u = Math.random() * 2 - 1, w = Math.random() * PI * 2, s = Math.sqrt(1 - u * u), v = kraft * (0.4 + Math.random() * 0.8);
        m.position.copy(p); m.scale.setScalar(gr * (0.5 + Math.random() * 0.8)); m.visible = true; sz.add(m);
        truemmer.push({ m: m, vx: Math.cos(w) * s * v, vy: u * v * 0.7, vz: Math.sin(w) * s * v, rx: (Math.random() - 0.5) * 9, ry: (Math.random() - 0.5) * 9, l: 0.9 + Math.random() * 0.6, lm: 1.5, gr: m.scale.x });
      }
    }
    // Lichtblitze (Sprite, wächst schnell und verblasst) und Druckwellen (flacher Ring)
    var blitzPool = [], blitze = [];
    function blitz(p, farbe, gr, dauer, tex) {
      var s = blitzPool.pop();
      if (!s) s = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
      s.material.map = tex || glowTex(); s.material.color.copy(farbe); s.position.copy(p); s.visible = true; sz.add(s);
      blitze.push({ s: s, gr: gr, l: dauer, lm: dauer });
    }
    var wellePool = [], wellen = [];
    function druckwelle(p, farbe, bis, dauer) {
      var m = wellePool.pop();
      if (!m) m = new T.Mesh(GEO.welle, new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false }));
      m.material.color.copy(farbe); m.position.copy(p); m.visible = true; sz.add(m);
      wellen.push({ m: m, bis: bis, l: dauer, lm: dauer });
    }
    var wackeln = 0, kritT = 0;   // kritT: Volltreffer-Krachen höchstens alle 0,05 s

    // ── Drohnen + Komet ──
    var drohnen = [], drohnenMat = null;
    function drohneModell() {
      var g = new T.Group();
      if (!drohnenMat) drohnenMat = leuchtMat({ metalness: 0.5, roughness: 0.3, envMapIntensity: 1.2 });
      var k = new T.Mesh(GEO.drohne, drohnenMat); k.scale.setScalar(0.75); g.add(k);
      [-0.94, 0.94].forEach(function (x) { var s = new T.Sprite(glowMat(0x5affb0, 0.85)); s.position.set(x, 0, -0.8); s.scale.setScalar(1.1); g.add(s); });
      g.add(new T.Sprite(glowMat(0x5affb0, 0.2))).scale.setScalar(3.4);
      sz.add(g); return g;
    }
    var komet = new T.Group(); komet.visible = false; sz.add(komet);
    komet.add(new T.Mesh(GEO.komet, new T.MeshStandardMaterial({ color: 0xffd84d, emissive: 0xffb020, emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.3, flatShading: true })));
    var kometGlow = new T.Sprite(glowMat(0xffd84d, 0.9)); kometGlow.scale.setScalar(12); komet.add(kometGlow);
    var KOMET_H = 14;

    // ── Kulisse je Sektor ──
    var kulisse = null, weltNr = -1, zeitU = [];
    function weg3(obj) {
      obj.traverse(function (k) {
        if (k.geometry && !istFeste(k.geometry)) k.geometry.dispose();
        if (k.material) [].concat(k.material).forEach(function (m) { m.dispose(); });
      });
    }
    function istFeste(g) { for (var k in GEO) if (GEO[k] === g) return true; return false; }
    function inRichtung(obj, dir, dist) { var d = richtung(dir); obj.position.copy(d.multiplyScalar(dist)); }
    function baueWelt(nr) {
      var w = WELTEN[nr % WELTEN.length], runde = Math.floor(nr / WELTEN.length);
      if (kulisse) { sz.remove(kulisse); weg3(kulisse); }
      kulisse = new T.Group(); sz.add(kulisse); zeitU = [];
      // Himmel neu malen (in späteren Runden etwas verschoben, damit es anders aussieht)
      himmelMat.uniforms.cA.value.set(w.neb[0]); himmelMat.uniforms.cB.value.set(w.neb[1]); himmelMat.uniforms.cC.value.set(w.neb[2]);
      himmelMat.uniforms.seed.value = w.seed + runde * 2.7;
      wuerfelKam.update(r, himmelSz);
      ebeneMat.uniforms.farbe.value.set(w.neb[2]);
      himmelLicht.color.set(w.neb[0]).lerp(new T.Color(0xffffff), 0.5);
      sonne2.intensity = 0;
      if (w.planet) {
        var P = w.planet, pu = { cA: { value: new T.Color(P.a) }, cB: { value: new T.Color(P.b || P.a) }, cC: { value: new T.Color(P.c || P.a) },
          atmo: { value: new T.Color(P.atmo || 0x000000) }, sonne: { value: sonneDir }, typ: { value: P.typ }, seed: { value: w.seed * 3 + runde } };
        var pl = new T.Mesh(new T.SphereGeometry(P.r, 96, 48), new T.ShaderMaterial({ vertexShader: PLANET_V, fragmentShader: PLANET_F, uniforms: pu }));
        inRichtung(pl, P.dir, P.dist); pl.rotation.set(0.35, runde * 1.3, 0.2); kulisse.add(pl);
        if (P.atmo) {
          var at = new T.Mesh(new T.SphereGeometry(P.r * 1.035, 96, 48), new T.ShaderMaterial({ vertexShader: PLANET_V, fragmentShader: ATMO_F, uniforms: pu,
            transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
          at.position.copy(pl.position); kulisse.add(at);
        }
        if (P.ring) {
          var rg = new T.Mesh(new T.RingGeometry(P.r * 1.35, P.r * 2.3, 160, 1), new T.ShaderMaterial({ vertexShader: RING_V, fragmentShader: RING_F, transparent: true, depthWrite: false, side: T.DoubleSide,
            blending: T.AdditiveBlending, uniforms: { cA: { value: new T.Color(0x9fc8ff) }, cC: { value: new T.Color(0xffffff) }, r0: { value: P.r * 1.35 }, r1: { value: P.r * 2.3 } } }));
          rg.position.copy(pl.position); rg.rotation.set(-1.15, 0.2, 0.4); kulisse.add(rg);
        }
      }
      if (w.mond) {
        var md = new T.Mesh(new T.SphereGeometry(w.mond.r, 48, 24), new T.ShaderMaterial({ vertexShader: PLANET_V, fragmentShader: PLANET_F,
          uniforms: { cA: { value: new T.Color(w.mond.a) }, cB: { value: new T.Color(w.mond.a) }, cC: { value: new T.Color(w.mond.a) }, atmo: { value: new T.Color(0) }, sonne: { value: sonneDir }, typ: { value: 0 }, seed: { value: 5.1 } } }));
        inRichtung(md, w.mond.dir, w.mond.dist); kulisse.add(md);
      }
      if (w.guertel) {   // Asteroidengürtel rings um die Station, weit draußen
        var n = handy ? 170 : 260, ag = new T.DodecahedronGeometry(1, 0), am = new T.MeshStandardMaterial({ color: 0x8a6a52, metalness: 0.1, roughness: 0.9, flatShading: true });
        var a = new T.InstancedMesh(ag, am, n), o3 = new T.Object3D(), z = zufall(77 + runde);
        for (var i = 0; i < n; i++) {
          var wi = z() * PI * 2, ra = 150 + z() * 120, s = 1.5 + Math.pow(z(), 3) * 9;
          o3.position.set(Math.cos(wi) * ra, (z() - 0.5) * 26 - 8, Math.sin(wi) * ra); o3.rotation.set(z() * 6, z() * 6, z() * 6); o3.scale.set(s, s * (0.6 + z() * 0.5), s * (0.7 + z() * 0.5));
          o3.updateMatrix(); a.setMatrixAt(i, o3.matrix);
        }
        kulisse.add(a);
      }
      if (w.haufen) {   // Sternhaufen: dichte Wolke heller Sterne
        var hg = new T.BufferGeometry(), hn = 700, hp = new Float32Array(hn * 3), hc = new Float32Array(hn * 3), hz = zufall(31 + runde), hd = richtung(w.haufen).multiplyScalar(2600);
        for (i = 0; i < hn; i++) {
          var gs = function () { return (hz() + hz() + hz() - 1.5) * 260; };
          hp[i * 3] = hd.x + gs(); hp[i * 3 + 1] = hd.y + gs() * 0.7; hp[i * 3 + 2] = hd.z + gs();
          var hf = new T.Color().setHSL(0.08 + hz() * 0.6, 0.7, 0.75).multiplyScalar(0.8 + hz());
          hc[i * 3] = hf.r; hc[i * 3 + 1] = hf.g; hc[i * 3 + 2] = hf.b;
        }
        hg.setAttribute('position', new T.BufferAttribute(hp, 3)); hg.setAttribute('color', new T.BufferAttribute(hc, 3));
        kulisse.add(new T.Points(hg, new T.PointsMaterial({ size: 3.4 * pr, sizeAttenuation: false, vertexColors: true, map: glowTex(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })));
        var hglow = new T.Sprite(glowMat(0x9fd8ff, 0.28)); hglow.position.copy(hd); hglow.scale.setScalar(1500); kulisse.add(hglow);
      }
      if (w.sonne2) {   // Doppelsonne: zwei Sonnen am Himmel, zwei Lichter
        [[[-0.2, -0.3, -0.93], 0xffb070, 560], [[0.17, -0.24, -0.96], 0x9fc8ff, 400]].forEach(function (q) {
          var sd = richtung(q[0]).multiplyScalar(3000), s1 = new T.Sprite(new T.SpriteMaterial({ map: funkelTex(), color: q[1], transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
          s1.position.copy(sd); s1.scale.setScalar(q[2]); kulisse.add(s1);
          var s2 = new T.Sprite(glowMat(q[1], 0.5)); s2.position.copy(sd); s2.scale.setScalar(q[2] * 3); kulisse.add(s2);
        });
        sonne2.intensity = 1.4; sonne2.color.set(0x9fc8ff);
      }
      if (w.grosseSonne) {   // Sonnenwind: eine riesige Sonne ganz nah
        var gd = richtung(w.grosseSonne).multiplyScalar(2800);
        var gs1 = new T.Sprite(new T.SpriteMaterial({ map: funkelTex(), color: 0xffc070, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); gs1.position.copy(gd); gs1.scale.setScalar(1300); kulisse.add(gs1);
        var gs2 = new T.Sprite(glowMat(0xff8a30, 0.55)); gs2.position.copy(gd); gs2.scale.setScalar(3200); kulisse.add(gs2);
        sonne2.intensity = 1.2; sonne2.color.set(0xffa050); sonne2.position.copy(richtung(w.grosseSonne).multiplyScalar(100));
      }
      if (w.kristalle) {   // Kristallnebel: schwebende, leuchtende Kristalle
        var kn = handy ? 70 : 110, kg = new T.OctahedronGeometry(1, 0); kg.scale(0.55, 1.6, 0.55);
        var km = new T.MeshStandardMaterial({ color: 0x9ff0ff, emissive: 0x30c8ff, emissiveIntensity: 0.55, metalness: 0.3, roughness: 0.1, transparent: true, opacity: 0.85, flatShading: true });
        var ki = new T.InstancedMesh(kg, km, kn), ko = new T.Object3D(), kz = zufall(55 + runde);
        for (i = 0; i < kn; i++) {
          var kw = kz() * PI * 2, kr = 118 + kz() * 180, ks = 2 + Math.pow(kz(), 2) * 12;
          ko.position.set(Math.cos(kw) * kr, (kz() - 0.6) * 110, Math.sin(kw) * kr); ko.rotation.set(kz() * 1.2, kz() * 6, kz() * 1.2); ko.scale.setScalar(ks);
          ko.updateMatrix(); ki.setMatrixAt(i, ko.matrix);
        }
        kulisse.add(ki);
      }
      if (w.galaxie) {   // Galaxienrand: eine Spiralgalaxie füllt den Himmel
        var c = document.createElement('canvas'); c.width = c.height = 512;
        var x = c.getContext('2d', { willReadFrequently: true }), gz = zufall(99 + runde);
        x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512);
        x.globalCompositeOperation = 'lighter';
        var kg2 = x.createRadialGradient(256, 256, 0, 256, 256, 90); kg2.addColorStop(0, 'rgba(255,240,210,.95)'); kg2.addColorStop(1, 'rgba(255,200,150,0)');
        x.fillStyle = kg2; x.fillRect(0, 0, 512, 512);
        for (i = 0; i < 9000; i++) {
          var arm = i % 2, t = gz(), rr = 18 + t * 230, ww = arm * PI + t * 5.2 + (gz() - 0.5) * (0.5 - t * 0.25), st = (gz() - 0.5) * 22 * (1 - t * 0.4);
          var px = 256 + Math.cos(ww) * rr + Math.cos(ww + PI / 2) * st, py = 256 + Math.sin(ww) * rr * 0.62 + Math.sin(ww + PI / 2) * st * 0.62;
          x.fillStyle = gz() < 0.2 ? 'rgba(255,190,230,.35)' : 'rgba(170,190,255,.28)'; x.fillRect(px, py, 1.6, 1.6);
        }
        var gt = new T.CanvasTexture(c); gt.colorSpace = T.SRGBColorSpace;
        var gal = new T.Sprite(new T.SpriteMaterial({ map: gt, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.9 }));
        gal.position.copy(richtung(w.galaxie).multiplyScalar(3000)); gal.scale.setScalar(2600); gal.material.rotation = 0.5; kulisse.add(gal);
      }
      if (w.loch) {   // Schwarzes Loch mit glühender Scheibe
        var ld = richtung(w.loch).multiplyScalar(1700);
        var sl = new T.Mesh(new T.SphereGeometry(110, 48, 24), new T.MeshBasicMaterial({ color: 0x000000 })); sl.position.copy(ld); kulisse.add(sl);
        var su = { zeit: { value: 0 }, r0: { value: 135 }, r1: { value: 470 } };
        var sch = new T.Mesh(new T.RingGeometry(135, 470, 200, 4), new T.ShaderMaterial({ vertexShader: RING_V, fragmentShader: SCHEIBE_F, uniforms: su, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }));
        sch.position.copy(ld); sch.rotation.set(-1.25, 0, 0.25); kulisse.add(sch); zeitU.push(su.zeit);
        var lr = new T.Sprite(glowMat(0xffb060, 0.6)); lr.position.copy(ld); lr.scale.setScalar(380); kulisse.add(lr);
        sonne2.intensity = 0.8; sonne2.color.set(0xffa060); sonne2.position.copy(richtung(w.loch).multiplyScalar(100));
      }
      weltNr = nr;
    }

    // ── Blick: drehen, heranholen, zurück ──
    var BLICK0 = { th: 0, ph: 1.0, z: 0.56 }, blick = { th: BLICK0.th, ph: BLICK0.ph, z: BLICK0.z }, soll = { th: BLICK0.th, ph: BLICK0.ph, z: BLICK0.z };
    var grundDist = 250, fahrt = false, zeiger = {}, ziehAb = null, pinchAb = 0, letzterTipp = 0, letzterTippXY = [0, 0];
    function passeKamera() {
      var tanY = Math.tan(kam.fov * PI / 360), t = Math.min(tanY, tanY * kam.aspect);
      grundDist = 104 / Math.sin(Math.atan(t)) * (kam.aspect < 1 ? 0.92 : 0.86);
      // Gegner im Bild so groß zeichnen, dass ein Würfel im normalen Blick gut 38 Pixel breit ist (Handy ~1,75×, großer PC ~1,1×)
      var pxProEinheit = (hoehe / 2) / (tanY * grundDist * BLICK0.z);
      VIS = klemme(38 / (5.5 * pxProEinheit), 1.1, 1.75); VIS_BOSS = 1 + (VIS - 1) * 0.5;
    }
    function klemme(v, a, b) { return v < a ? a : v > b ? b : v; }
    function zeigerXY() { var a = []; for (var k in zeiger) a.push(zeiger[k]); return a; }
    function runter(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      try { cvs.setPointerCapture(e.pointerId); } catch (x) {}
      zeiger[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: Date.now(), weit: false };
      var z = zeigerXY();
      if (z.length === 2) { pinchAb = Math.hypot(z[0].x - z[1].x, z[0].y - z[1].y) || 1; ziehAb = { z: soll.z }; z[0].weit = z[1].weit = true; }
    }
    function bewegt(e) {
      var p = zeiger[e.pointerId]; if (!p) return;
      var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (!p.weit && Math.hypot(p.x - p.x0, p.y - p.y0) > 7) p.weit = true;
      var z = zeigerXY();
      if (z.length >= 2) {
        var d = Math.hypot(z[0].x - z[1].x, z[0].y - z[1].y) || 1;
        soll.z = klemme(ziehAb.z * pinchAb / d, 0.22, 1.25);
      } else if (p.weit) {
        soll.th -= dx * 0.0065; soll.ph = klemme(soll.ph - dy * 0.0055, 0.12, 2.1);
        fahrt = false;
      }
    }
    function hoch(e) {
      var p = zeiger[e.pointerId]; delete zeiger[e.pointerId];
      if (!p || p.weit || zeigerXY().length) return;
      if (Date.now() - p.t0 > 450) return;
      var jetzt = Date.now();
      if (jetzt - letzterTipp < 320 && Math.hypot(e.clientX - letzterTippXY[0], e.clientY - letzterTippXY[1]) < 40) { zurueck(); letzterTipp = 0; return; }
      letzterTipp = jetzt; letzterTippXY = [e.clientX, e.clientY];
      if (o.tipp) o.tipp(e.clientX, e.clientY);
    }
    function rad(e) { e.preventDefault(); soll.z = klemme(soll.z * Math.exp(e.deltaY * 0.0011), 0.22, 1.25); }
    function abbruch(e) { delete zeiger[e.pointerId]; }
    cvs.addEventListener('pointerdown', runter);
    cvs.addEventListener('pointermove', bewegt);
    cvs.addEventListener('pointerup', hoch);
    cvs.addEventListener('pointercancel', abbruch);
    cvs.addEventListener('wheel', rad, { passive: false });
    function zurueck() { soll.th = Math.round((soll.th - BLICK0.th) / (PI * 2)) * PI * 2 + BLICK0.th; soll.ph = BLICK0.ph; soll.z = BLICK0.z; }
    function veraendert() { var dth = ((soll.th - BLICK0.th) % (PI * 2) + PI * 3) % (PI * 2) - PI; return Math.abs(dth) > 0.08 || Math.abs(soll.ph - BLICK0.ph) > 0.06 || Math.abs(soll.z - BLICK0.z) > 0.05; }
    /* Das Handy wirft das 3D-Bild im Hintergrund gern weg und gibt es beim Zurückkommen wieder her (19.12.): kurz warten und
       weiterspielen; erst wenn es 6 Sekunden lang (bei sichtbarem Spiel) nicht wiederkommt, geht es im einfachen Bild weiter. */
    var verloren = false, warteT = 0;
    function warteAufBild() { clearTimeout(warteT); warteT = setTimeout(function () { if (weg || !verloren) return; if (document.hidden) { warteAufBild(); return; } if (o.verloren) o.verloren(); }, 6000); }
    cvs.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (weg) return; verloren = true; warteAufBild(); });
    cvs.addEventListener('webglcontextrestored', function () { clearTimeout(warteT); if (weg) return; verloren = false; if (weltNr >= 0) wuerfelKam.update(r, himmelSz); });

    // ── Rechnen: Gegner-Höhe, Bildschirm-Lage ──
    function neigung(id) { var f = (id * 0.6180339887) % 1; return (f - 0.5) * 0.62; }
    var VIS = 1.4, VIS_BOSS = 1.2;   // wird in passeKamera nach Bildschirmgröße gesetzt
    function visF(g) { return g.typ === 'boss' ? VIS_BOSS : VIS; }
    function bildPos(g, v) {   // wo der Gegner im Bild steht (etwas weiter außen als im Spiel)
      var d = Math.sqrt(g.x * g.x + g.y * g.y) || 1, f = (d + g.gr * (visF(g) - 1) * 0.6) / d;
      return v.set(g.x * f, hoeheVon(g), g.y * f);
    }
    function hoeheVon(g) { var d = Math.sqrt(g.x * g.x + g.y * g.y); return g.typ === 'boss' ? d * 0.12 + 2 : d * neigung(g.id); }
    var vTmp = new T.Vector3(), vTmp2 = new T.Vector3(), vMuendung = new T.Vector3();
    function projiziere(x, y, h) {
      vTmp.set(x, h, y).project(kam);
      return { x: (vTmp.x * 0.5 + 0.5) * breite, y: (-vTmp.y * 0.5 + 0.5) * hoehe, vor: vTmp.z < 1 };
    }

    // ── Ereignisse aus dem Spiel ──
    function posVon(e) {
      for (var i = 0; i < aktiv.length; i++) { var g = aktiv[i].g; if (Math.abs(g.x - e.x) < 0.01 && Math.abs(g.y - e.y) < 0.01) return aktiv[i].m.position.clone(); }
      return new T.Vector3(e.x, 0, e.y);
    }
    function ereignis(e) {
      if (weg) return;
      var p, f;
      switch (e.art) {
        case 'tod': {
          p = posVon(e); f = new T.Color(TYP[e.typ].farbe);
          var gr = { q: 1, p: 0.8, b: 1.5, s: 1.1, t: 1.2, boss: 3.4 }[e.typ] || 1, vs = e.typ === 'boss' ? VIS_BOSS : VIS, tg = TYP[e.typ].gr * vs;
          spruehen(p, f, Math.round((handy ? 22 : 32) * gr), 26 * Math.sqrt(gr) * vs, 1.8 * Math.sqrt(gr));
          truemmerWurf(p, f, e.typ === 'boss' ? 14 : e.typ === 'b' ? 7 : 4, 18 * Math.sqrt(gr) * vs, tg * 0.3);
          blitz(p, f.clone().lerp(new T.Color(0xffffff), 0.4), tg * 4, 0.32);
          druckwelle(p, f, tg * (gr >= 1.4 ? 4 : 2.6), gr >= 1.4 ? 0.55 : 0.38);
          blitzLicht.position.copy(p); blitzLicht.color.copy(f); blitzLicht.intensity = Math.max(blitzLicht.intensity, 2.5 * gr);
          break;
        }
        case 'bossweg':
          p = posVon(e); f = new T.Color(0xff6a4a);
          druckwelle(p, new T.Color(0xffd07a), 70, 1.1); blitz(p, new T.Color(0xfff0c0), 70, 0.7, funkelTex());
          spruehen(p, new T.Color(0xffd07a), handy ? 70 : 120, 55, 3);
          wackeln = Math.max(wackeln, 1.2); break;
        case 'treffer':
          stationTreffer = 0.22; wackeln = Math.max(wackeln, 0.18);
          if (schildMat.uniforms.staerke.value > 0.05) schildMat.uniforms.blitz.value = 1;
          else {
            var w = Math.random() * PI * 2;
            p = new T.Vector3(Math.cos(w) * 7.5, (Math.random() - 0.3) * 3, Math.sin(w) * 7.5);
            spruehen(p, new T.Color(0xffa040), 12, 14, 1.4);
          }
          break;
        case 'krit': {   // 💥 Volltreffer kracht (18.12.): goldener Lichtblitz, Funken, bei dicken Brocken ein kleiner Ring
          if (kritT > 0) break;   // höchstens ~20 pro Sekunde (am Handy ~10) – sonst flimmert es und frisst Akku
          kritT = handy ? 0.1 : 0.05; p = posVon(e); f = new T.Color(0xffd84d);
          spruehen(p, f, handy ? 10 : 16, 20, 1.5);
          blitz(p, new T.Color(0xfff2b0), (e.typ === 'boss' ? 16 : 7) * VIS, 0.22);
          if (e.typ === 'boss' || e.typ === 'b') druckwelle(p, f, 10 * VIS, 0.3);
          break;
        }
        case 'dorn':
          p = posVon(e); spruehen(p, new T.Color(0x7ef0a8), handy ? 8 : 12, 16, 1.2);
          break;
        case 'schock':
          druckwelle(new T.Vector3(0, 0, 0), new T.Color(0xffa060), 150, 0.9);
          druckwelle(new T.Vector3(0, 0, 0), new T.Color(0xffe0a0), 110, 0.6);
          blitz(new T.Vector3(0, 0, 0), new T.Color(0xffb070), 40, 0.45);
          wackeln = Math.max(wackeln, 0.6); break;
        case 'kometfang':
          p = new T.Vector3(e.x, KOMET_H, e.y);
          spruehen(p, new T.Color(0xffd84d), 60, 30, 2.4); blitz(p, new T.Color(0xfff0a0), 30, 0.5, funkelTex()); druckwelle(p, new T.Color(0xffd84d), 26, 0.6);
          break;
        case 'tot':
          p = new T.Vector3(0, 0, 0);
          spruehen(p, new T.Color(0x6ff3ff), handy ? 130 : 200, 48, 3); spruehen(p, new T.Color(0xffa040), handy ? 90 : 140, 36, 2.6);
          truemmerWurf(p, new T.Color(0xc8d4f0), 22, 30, 1.4);
          blitz(p, new T.Color(0xffffff), 90, 1.0, funkelTex()); druckwelle(p, new T.Color(0x9ff6ff), 160, 1.4);
          blitzLicht.position.set(0, 5, 0); blitzLicht.color.set(0xffd0a0); blitzLicht.intensity = 12;
          wackeln = 1.6; tot = true; station.visible = false; break;
      }
    }

    // ── Jedes Bild ──
    var balken = [];
    var dockAn = false, dockGemerkt = null;
    /* Kamera-Abstand, bei dem die Station (gut 21 Einheiten breit, mit Außenring) zielPx Pixel breit ist */
    function zoomFuer(zielPx) {
      // gemessen statt geschätzt: wie viele Pixel ist 1 Einheit an der Station gerade breit? (klappt bei Hoch- und Querformat)
      // Kamera vorher genau auf den jetzigen Blick stellen – gleich nach dem Start (z. B. eingebettet in eine App) hat sie evtl. noch kein Bild gezeichnet
      var dist = grundDist * blick.z, sp = Math.sin(blick.ph);
      kam.position.set(Math.sin(blick.th) * sp * dist, Math.cos(blick.ph) * dist, Math.cos(blick.th) * sp * dist);
      kam.up.set(0, blick.ph > PI / 2 ? -1 : 1, 0);
      kam.lookAt(0, 0, 0);
      kam.updateMatrixWorld();
      var a = new T.Vector3(0, 0, 0).project(kam), b = new T.Vector3().setFromMatrixColumn(kam.matrixWorld, 0).multiplyScalar(10).project(kam);
      var px = Math.sqrt(Math.pow((b.x - a.x) * breite / 2, 2) + Math.pow((b.y - a.y) * hoehe / 2, 2)) / 10;
      return px > 0 ? klemme(blick.z * px * 21 / zielPx, 0.16, 0.62) : 0.27;
    }
    function dock(an, zielPx) {
      if (an && !dockAn) { dockGemerkt = { th: soll.th, ph: soll.ph, z: soll.z }; dockAn = true; }
      if (an) { soll.ph = 1.06; soll.z = zielPx > 0 ? zoomFuer(zielPx) : 0.27; }
      else if (!an && dockAn) {
        dockAn = false;
        if (dockGemerkt) { var d = (dockGemerkt.th - blick.th) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; soll.th = blick.th + d; soll.ph = dockGemerkt.ph; soll.z = dockGemerkt.z; dockGemerkt = null; }
      }
    }
    /** Kleiner Jubel an der Station (Kauf in der Werft, Forschung) */
    function feier(art) {
      if (weg) return;
      var f = new T.Color(art === 'labor' ? 0xc89bff : art === 'frei' ? 0xffd27a : 0x7ff0ff), p = new T.Vector3(0, 4, 0);
      spruehen(p, f, handy ? 40 : 70, 26, 1.8);
      druckwelle(new T.Vector3(0, 0.5, 0), f, art === 'frei' ? 30 : 22, 0.6);
      blitz(p, f.clone().lerp(new T.Color(0xffffff), 0.5), art === 'frei' ? 28 : 18, 0.45, funkelTex());
    }
    function zeichne(L, W, inf, dt) {
      if (weg || verloren) return;
      uhr += dt;
      var imDock = !!inf.dock;
      if (imDock) L = null;
      if (inf.sektor !== weltNr) baueWelt(inf.sektor);
      bild++;
      // Blick
      if ((inf.fahrt || imDock) && !zeigerXY().length) soll.th += dt * (imDock ? 0.16 : 0.06);
      var k = Math.min(1, dt * 9);
      blick.th += (soll.th - blick.th) * k; blick.ph += (soll.ph - blick.ph) * k; blick.z += (soll.z - blick.z) * k;
      var dist = grundDist * blick.z, sp = Math.sin(blick.ph);
      kam.position.set(Math.sin(blick.th) * sp * dist, Math.cos(blick.ph) * dist, Math.cos(blick.th) * sp * dist);
      if (kritT > 0) kritT -= dt;
      if (wackeln > 0) { var wa = wackeln * wackeln * 2.2; kam.position.x += (Math.random() - 0.5) * wa; kam.position.y += (Math.random() - 0.5) * wa; wackeln = Math.max(0, wackeln - dt * 2.2); }
      kam.up.set(0, blick.ph > PI / 2 ? -1 : 1, 0);
      kam.lookAt(0, 0, 0);
      for (var z = 0; z < zeitU.length; z++) zeitU[z].value = uhr;

      LEUCHT.value = 0.9 + 0.12 * Math.sin(uhr * 3.1);
      // Station
      var lebt = !L || !L.tot;
      if (lebt && tot) { tot = false; station.visible = true; }
      if (!lebt && !tot) { tot = true; station.visible = false; }
      wohnring.rotation.y += dt * 0.12;
      if (inf.klasse !== undefined) setzeKlasse(inf.klasse);
      zusatzRohre.visible = !!(W && W.multi > 0);
      if (mkJetzt >= 5) { gyro1.rotation.y += dt * 0.35; gyro2.rotation.y -= dt * 0.28; }
      if (mkJetzt >= 7) for (var fk = 0; fk < funkler.children.length; fk++) {
        var fq = funkler.children[fk], ud = fq.userData, fw = ud.w + uhr * 0.5;
        fq.position.set(Math.cos(fw) * ud.r, ud.h + Math.sin(uhr * 1.3 + fk) * 0.6, Math.sin(fw) * ud.r);
      }
      if (mkJetzt >= 9) aura.material.opacity = 0.26 + 0.08 * Math.sin(uhr * 1.6);
      navR.visible = navG.visible = (uhr % 1.6) < 0.25;
      hpRing.visible = ebene.visible = !imDock;   // im Dock keine Anzeigen, nur die Station
      ebeneMat.uniforms.weite.value = W.weite;
      var fr = L ? Math.max(0, Math.min(1, L.hp / W.hpMax)) : 1;
      hpMat.uniforms.anteil.value = fr;
      hpMat.uniforms.farbe.value.set(fr > 0.5 ? 0x5cf08f : fr > 0.25 ? 0xffd84d : 0xff5a6a);
      var sa = L && W.schild > 0 ? Math.max(0, L.schild / W.schild) : 0;
      schildMat.uniforms.staerke.value += (sa - schildMat.uniforms.staerke.value) * Math.min(1, dt * 6);
      schildMat.uniforms.blitz.value = Math.max(0, schildMat.uniforms.blitz.value - dt * 3.5);
      schild.visible = schildMat.uniforms.staerke.value > 0.01 || schildMat.uniforms.blitz.value > 0.01;
      if (stationTreffer > 0) { stationTreffer = Math.max(0, stationTreffer - dt); }
      stationGlut.setRGB(stationTreffer * 1.1, stationTreffer * 0.12, stationTreffer * 0.08);
      metall.emissive.copy(stationGlut); dunkel.emissive.copy(stationGlut);
      kernGlow.material.opacity = 0.28 + (fr < 0.25 ? 0.2 * Math.abs(Math.sin(uhr * 5)) : 0);
      kernGlow.material.color.set(fr < 0.25 ? 0xff6a6a : 0x6ff3ff);
      // Turm zielt (Drehung aus dem Spiel, Neigung zum nächsten Gegner)
      var wi = L ? L.winkel : imDock ? uhr * 0.35 : -PI / 2, nah = null, nd = Infinity, i, g, m;
      if (L) for (i = 0; i < L.gegner.length; i++) { g = L.gegner[i]; if (g.weg) continue; var dd = g.x * g.x + g.y * g.y; if (dd < nd) { nd = dd; nah = g; } }
      var sollGier = -wi, diff = sollGier - kopf.rotation.y;
      while (diff > PI) diff -= PI * 2; while (diff < -PI) diff += PI * 2;
      kopf.rotation.y += diff * Math.min(1, dt * 14);
      var sollNick = nah ? Math.atan2(hoeheVon(nah) - 5.4, Math.sqrt(nd) - 2.5) : 0;
      lauf.rotation.z += (klemme(sollNick, -0.7, 0.9) - lauf.rotation.z) * Math.min(1, dt * 8);
      if (feuer.userData.l > 0) { feuer.userData.l -= dt; var fl = Math.max(0, feuer.userData.l / 0.09); feuer.scale.setScalar(5.5 * fl + 0.001); feuer.material.opacity = fl; }

      // Gegner
      balken.length = 0;
      if (L) for (i = 0; i < L.gegner.length; i++) {
        g = L.gegner[i];
        if (g.weg) continue;
        m = g._m;
        if (!m || m.userData.g !== g) {
          m = g._m = holeGegner(g); m.userData.g = g; aktiv.push({ g: g, m: m });
          var ft = new T.Color(TYP[g.typ].farbe);
          bildPos(g, vTmp2); blitz(vTmp2, ft, g.gr * 3 * visF(g), 0.35); druckwelle(vTmp2, ft, g.gr * 2.6 * visF(g), 0.4);
        }
        m.userData.f = bild; m.visible = true;
        var U = m.userData, vf = visF(g);
        bildPos(g, m.position); var h = m.position.y;
        var auf = Math.min(1, g.alter * 3.5), sk = g.gr * vf * (auf < 1 ? 0.3 + 0.7 * auf * auf : 1);
        m.scale.setScalar(sk);
        // Schiffe schauen zur Station und schaukeln leicht, der Fels taumelt, Kristalle und Untertassen drehen sich
        if (U.form.schiff !== undefined) { U.koerper.lookAt(0, 0, 0); U.koerper.rotateZ(Math.sin(uhr * 1.7 + g.id * 1.3) * U.form.schiff); }
        else if (g.typ === 'b') U.koerper.rotation.set(g.rot * 0.5, g.rot * 0.8, g.rot * 0.3);
        else U.koerper.rotation.set(Math.sin(uhr * 0.6 + g.id) * 0.07, g.rot * 0.55, Math.cos(uhr * 0.5 + g.id) * 0.07);
        if (U.ring) { U.ring.rotation.y = uhr * (U.typ === 's' ? 1.3 : -0.45); U.ring.rotation.x = U.typ === 's' ? Math.sin(uhr * 0.9 + g.id) * 0.3 : 0; }
        for (var fi = 0; fi < U.flammen.length; fi++) {
          var fs = U.flammen[fi]; fs.scale.setScalar(fs.userData.gr * (0.78 + 0.34 * Math.abs(Math.sin(uhr * 23 + fi * 1.7 + g.id))));
        }
        // Abgas-Funken hinter den Düsen
        if (U.flammen.length && Math.random() < (handy ? 0.16 : 0.3)) {
          var fq = U.flammen[(bild + g.id) % U.flammen.length]; fq.getWorldPosition(vTmp2);
          funke(vTmp2.x, vTmp2.y, vTmp2.z, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, tmpC.copy(fq.material.color).multiplyScalar(1.4), 0.5 + sk * 0.16, 0.35, 0.9);
        }
        var bl = g.blitz > 0;
        U.mat.emissiveIntensity = bl ? 1.7 : 0;
        if (bl) m.scale.setScalar(sk * 1.07);
        U.glow.material.color.copy(g.sturm ? GOLD : U.farbe);
        U.glow.material.opacity = (bl ? 0.9 : g.sturm ? 0.75 : 0.3) * auf * (g.typ === 'boss' ? 0.55 : 1);
        if ((g.typ === 'boss' || g.typ === 'b' || g.typ === 't') && g.hp < g.hpMax) balken.push({ x: m.position.x, y: m.position.z, h: h + g.gr * vf * (g.typ === 'boss' ? 0.7 : 1.25), f: g.hp / g.hpMax, farbe: TYP[g.typ].farbe, gr: g.gr * vf });
      }
      if (imDock) for (i = 0; i < aktiv.length; i++) aktiv[i].m.visible = false;   // im Dock nur versteckt, nicht weggeräumt
      else for (i = aktiv.length - 1; i >= 0; i--) {
        var a = aktiv[i];
        if (a.m.userData.f !== bild || a.g.weg) { if (a.g._m === a.m) a.g._m = null; a.m.userData.g = null; gibGegner(a.m); aktiv.splice(i, 1); }
      }

      // Schüsse der Station und der Drohnen
      muendung.getWorldPosition(vMuendung);
      var neue = 0, kritNeu = false;
      if (L) for (i = 0; i < L.kugeln.length; i++) {
        var b = L.kugeln[i], zg = b.z;
        if (!b._m) {
          b._m = holeSchuss(b.krit); schussAktiv.push(b);
          var ausStation = b.x * b.x + b.y * b.y < 13 * 13;
          b._h0 = ausStation ? vMuendung.y : 3;
          if (ausStation) { neue++; if (b.krit) kritNeu = true; }
          b._d0 = Math.max(1, Math.hypot(zg.x - b.x, zg.y - b.y));
        }
        b._f = bild; b._m.visible = true;
        var zh = hoeheVon(zg), rest = Math.hypot(zg.x - b.x, zg.y - b.y), pr2 = klemme(1 - rest / b._d0, 0, 1);
        b._m.position.set(b.x, b._h0 + (zh - b._h0) * pr2, b.y);
        vTmp2.set(zg.x, zh, zg.y); b._m.lookAt(vTmp2);
      }
      if (imDock) for (i = 0; i < schussAktiv.length; i++) schussAktiv[i]._m.visible = false;
      else for (i = schussAktiv.length - 1; i >= 0; i--) {
        b = schussAktiv[i];
        if (b._f !== bild) {
          if (b.z && !b.z.weg && b._m) { vTmp2.copy(b._m.position); spruehen(vTmp2, b.krit ? new T.Color(0xffe66b) : new T.Color(0xbff8ff), b.krit ? 10 : 5, 12, 1.1); }
          b._m.visible = false; szSchuss.remove(b._m); schussPool.push(b._m); b._m = null; schussAktiv.splice(i, 1);
        }
      }
      if (neue) { feuer.userData.l = 0.09; feuer.material.color.set(kritNeu ? 0xffe066 : 0x9ff6ff); }
      // Schüsse der Schützen
      if (L) for (i = 0; i < L.gk.length; i++) {
        var q = L.gk[i];
        if (!q._m) {
          q._m = holeGk(); gkAktiv.push(q);
          var best = null, bd = Infinity;
          for (var j = 0; j < L.gegner.length; j++) { var sg = L.gegner[j]; if (sg.typ !== 's') continue; var d2 = (sg.x - q.x) * (sg.x - q.x) + (sg.y - q.y) * (sg.y - q.y); if (d2 < bd) { bd = d2; best = sg; } }
          q._s = best ? neigung(best.id) : 0;
        }
        q._f = bild; q._m.visible = true;
        q._m.position.set(q.x, Math.sqrt(q.x * q.x + q.y * q.y) * q._s, q.y);
      }
      if (imDock) for (i = 0; i < gkAktiv.length; i++) gkAktiv[i]._m.visible = false;
      else for (i = gkAktiv.length - 1; i >= 0; i--) {
        q = gkAktiv[i];
        if (q._f !== bild) { spruehen(q._m.position, new T.Color(0xd6a0ff), 6, 10, 1.2); q._m.visible = false; szSchuss.remove(q._m); gkPool.push(q._m); q._m = null; gkAktiv.splice(i, 1); }
      }
      // Drohnen
      var nDr = imDock ? W.drohnen : L && !L.tot ? W.drohnen : 0;
      while (drohnen.length < nDr) drohnen.push(drohneModell());
      for (i = 0; i < drohnen.length; i++) {
        var dr = drohnen[i]; dr.visible = i < nDr;
        if (!dr.visible) continue;
        var da = (L ? L.zeit : uhr) * 0.9 + i * 2 * PI / nDr;
        var dh = 3 + Math.sin(uhr * 1.7 + i * 1.9) * 0.8;
        dr.position.set(Math.cos(da) * 20, dh, Math.sin(da) * 20);
        dr.lookAt(Math.cos(da + 0.3) * 20, dh, Math.sin(da + 0.3) * 20);
        dr.rotateZ(-0.45);
      }
      // Komet
      komet.visible = !!(L && L.komet);
      if (komet.visible) {
        komet.position.set(L.komet.x, KOMET_H, L.komet.y);
        komet.rotation.y += dt * 2; komet.rotation.x += dt * 1.3;
        kometGlow.scale.setScalar(11 + Math.sin(uhr * 7) * 2.5);
        var spv = Math.hypot(L.komet.vx, L.komet.vy) || 1;
        for (i = 0; i < (handy ? 2 : 3); i++) funke(komet.position.x - L.komet.vx / spv * 1.5, KOMET_H + (Math.random() - 0.5) * 1.2, komet.position.z - L.komet.vy / spv * 1.5,
          -L.komet.vx / spv * 4 + (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 2, -L.komet.vy / spv * 4 + (Math.random() - 0.5) * 3, tmpC.set(1.6, 1.1, 0.35), 2.4, 0.7, 0.96);
      }
      // Sturm: goldener Schimmer über der Ebene
      ebeneMat.uniforms.rfarbe.value.set(inf.sturm ? 0xffd84d : 0x7fe8ff);

      // Funken, Trümmer, Blitze, Druckwellen
      var n = 0;
      for (i = 0; i < funken.length; i++) {
        var fu = funken[i]; fu.l -= dt;
        if (fu.l <= 0) continue;
        fu.x += fu.vx * dt; fu.y += fu.vy * dt; fu.z += fu.vz * dt; var zf = Math.pow(fu.zieh, dt * 60); fu.vx *= zf; fu.vy *= zf; fu.vz *= zf;
        var al = fu.l / fu.lm;
        fPos[n * 3] = fu.x; fPos[n * 3 + 1] = fu.y; fPos[n * 3 + 2] = fu.z;
        fCol[n * 3] = fu.r; fCol[n * 3 + 1] = fu.g; fCol[n * 3 + 2] = fu.b; fGr[n] = fu.gr * (0.5 + al * 0.5); fA[n] = Math.min(1, al * 1.6);
        funken[n++] = fu;
      }
      funken.length = n;
      funkGeo.setDrawRange(0, n);
      funkGeo.attributes.position.needsUpdate = funkGeo.attributes.farbe.needsUpdate = funkGeo.attributes.gr.needsUpdate = funkGeo.attributes.alpha.needsUpdate = true;
      for (i = truemmer.length - 1; i >= 0; i--) {
        var tr = truemmer[i]; tr.l -= dt;
        if (tr.l <= 0) { tr.m.visible = false; sz.remove(tr.m); truemmerPool.push(tr.m); truemmer.splice(i, 1); continue; }
        tr.m.position.x += tr.vx * dt; tr.m.position.y += tr.vy * dt; tr.m.position.z += tr.vz * dt;
        tr.vx *= 0.985; tr.vy *= 0.985; tr.vz *= 0.985; tr.m.rotation.x += tr.rx * dt; tr.m.rotation.y += tr.ry * dt;
        tr.m.scale.setScalar(tr.gr * Math.min(1, tr.l / 0.5)); tr.m.material.emissiveIntensity = 0.6 * Math.min(1, tr.l);
      }
      for (i = blitze.length - 1; i >= 0; i--) {
        var bz = blitze[i]; bz.l -= dt;
        if (bz.l <= 0) { bz.s.visible = false; sz.remove(bz.s); blitzPool.push(bz.s); blitze.splice(i, 1); continue; }
        var t = 1 - bz.l / bz.lm; bz.s.scale.setScalar(bz.gr * (0.35 + 0.65 * Math.sqrt(t))); bz.s.material.opacity = (1 - t) * (1 - t);
      }
      for (i = wellen.length - 1; i >= 0; i--) {
        var we = wellen[i]; we.l -= dt;
        if (we.l <= 0) { we.m.visible = false; sz.remove(we.m); wellePool.push(we.m); wellen.splice(i, 1); continue; }
        var tw = 1 - we.l / we.lm; we.m.scale.setScalar(Math.max(0.01, we.bis * (1 - (1 - tw) * (1 - tw)))); we.m.material.opacity = (1 - tw) * 0.9;
      }
      blitzLicht.intensity = Math.max(0, blitzLicht.intensity - dt * 14);

      funkMat.uniforms.skal.value = r.domElement.height / (2 * Math.tan(kam.fov * PI / 360));
      r.render(sz, kam);
      return neue ? { schuesse: neue, krit: kritNeu } : null;
    }

    var versatzX = 0, versatzY = 0, gemerkt = null;
    function setzeVersatz() {
      if (versatzX || versatzY) kam.setViewOffset(breite, hoehe, versatzX, versatzY, breite, hoehe);
      else kam.clearViewOffset();
    }
    function groesse(w, h) {
      if (weg) return;
      breite = Math.max(1, w); hoehe = Math.max(1, h);
      r.setSize(breite, hoehe, false);
      kam.aspect = breite / hoehe; setzeVersatz(); kam.updateProjectionMatrix(); passeKamera();
    }
    /* Startbildschirm: die Station an eine andere Stelle des Bildes schieben (in CSS-Pixeln; 0, 0 = wieder mittig) */
    function versatz(dx, dy) {
      if (weg) return;
      versatzX = Math.round(dx || 0); versatzY = Math.round(dy || 0);
      setzeVersatz(); kam.updateProjectionMatrix();
    }
    function kometTreffer(cx, cy, L) {
      if (!L || !L.komet) return false;
      var rc = cvs.getBoundingClientRect(), p = projiziere(L.komet.x, L.komet.y, KOMET_H);
      var rand = projiziere(L.komet.x + 9, L.komet.y, KOMET_H), rr = Math.max(40, Math.hypot(rand.x - p.x, rand.y - p.y));
      return Math.hypot(cx - rc.left - p.x, cy - rc.top - p.y) <= rr;
    }
    function aufgeben() {
      if (weg) return;
      weg = true;
      cvs.removeEventListener('pointerdown', runter); cvs.removeEventListener('pointermove', bewegt); cvs.removeEventListener('pointerup', hoch);
      cvs.removeEventListener('pointercancel', abbruch); cvs.removeEventListener('wheel', rad);
      try {
        sz.traverse(function (k) { if (k.geometry && !istFeste(k.geometry)) k.geometry.dispose(); if (k.material) [].concat(k.material).forEach(function (m) { m.dispose(); }); });
        wuerfel.dispose(); if (sz.environment) sz.environment.dispose();
        r.dispose(); r.forceContextLoss();
      } catch (e) {}
      if (cvs.parentNode) cvs.parentNode.removeChild(cvs);
    }
    groesse(feld.clientWidth, feld.clientHeight);
    baueWelt(0);
    return {
      zeichne: zeichne, ereignis: ereignis, groesse: groesse, projiziere: projiziere, kometTreffer: kometTreffer, balken: balken,
      zurueck: zurueck, veraendert: veraendert, weg: aufgeben, versatz: versatz, dock: dock, feier: feier,
      /* Startbildschirm: beim Öffnen den Blick merken, beim Schließen auf dem kürzesten Weg dorthin zurückdrehen */
      blickMerken: function () { gemerkt = { th: soll.th, ph: soll.ph, z: soll.z }; },
      blickZurueck: function () {
        if (!gemerkt) return;
        var d = (gemerkt.th - blick.th) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI;
        soll.th = blick.th + d; soll.ph = gemerkt.ph; soll.z = gemerkt.z; gemerkt = null;
      }, neuStation: function () { tot = false; station.visible = true; },
      _blick: function (th, ph, z) { soll.th = blick.th = th; soll.ph = blick.ph = ph; soll.z = blick.z = z; }
    };
  }

  window.SternWelt3D = { neu: neu };
})();
/* Spiele-Ecke – Sternenwache (09.12.2026): ein eigenes Weltraum-Aufbauspiel, ganz ohne Werbung.
   In der Mitte steht die Station, ein leuchtendes Strich-Dreieck. Sie dreht sich von selbst zum nächsten Gegner
   und schießt aus der Spitze. Von allen Seiten kommen Wellen von Strich-Gegnern – endlos, alle 10 Wellen ein Mutterschiff.
   Gespielt wird mit Köpfchen: ⚡ Energie (gilt für die Runde) steckt man in drei Werkstätten – ⚔️ Angriff, 🛡️ Schutz,
   💰 Ertrag. Fällt die Station, gibt es 💎 Kristalle; die bleiben für immer und machen die Station in der Werft dauerhaft
   stärker (und schalten Neues frei). Dazu 📜 Aufträge, goldene Kometen zum Antippen, Energiestürme, Wochenend-Bonus.
   Keine Wartezeiten, kein Laden, kein Internet.
   Aufruf: Sternenwache.start(container, { heim, onNext }) → { destroy, back, _test } */
(function () {
  'use strict';
  var KEY = 'spiele-ecke-sterne';

  // ═════════════════════ Zahlen und Gleichgewicht ═════════════════════
  var BAL = {
    R: 100, stationR: 7, spitze: 9,
    hpBasis: 5, d: 0.955, gEnde: 1.045, gBuckel: 0.13, gMitte: 14, gBreite: 14,
    dmgBasis: 1.5, dmgExp: 0.7,
    lohnBasis: 1, lohnG: 1.075,
    tempo: 9, fenster: 14, nachlauf: 20, pause: 1.2,
    nBasis: 6, nProWelle: 0.45, nMax: 26,
    kugel: 170, gKugel: 30, schockCd: 25,
    kristWelle: 0.05, kristG: 1.055, sprungAnteil: 0.85, sprungAbstand: 30, sprungEnergie: 0.85,
    repar: 0.001, abwehr: 0.025, pM: 1.06, pB: 1.05,
    klBasis: 25000, klG: 150, labBasis: 250, labG: 1.32,
    // 18.12. Idle-Umbau: wie stark die endlosen Stufen wirken (so lässt es sich im sim.html nachstellen)
    // (alles „sanft“: jede Stufe bringt etwas, aber immer weniger – sonst wächst es mit der Energie ins Unendliche)
    // (nachgerechnet 18.12. im sim.html, 🧑 Mensch-Spieler: Rekord 1 h ≈ 103, 5 h ≈ 409, 20 h ≈ 780, Mk X nach ≈ 20 h, Runden Ø 25 min)
    wucht: 0.85, jaeger: 1.05, dorn: 2.8, gratis: 0.25, rabatt: 0.95, tempoU: 1.05, multiU: 0.35,
    abwehrU: 0.07, reparU: 0.007, schildU: 0.28, stossU: 2.1, kritU: 0.15, weiteU: 2.8, fundU: 0.21
  };
  var TYP = {
    q: { name: 'Cuadrados', mehr: 'Cuadrados', hp: 1, sp: 1, dmg: 1, lohn: 1, gr: 4.2, farbe: '#ff5c8a', ab: 1, w: 10 },
    p: { name: 'Flechas', mehr: 'Flechas', hp: 0.45, sp: 1.9, dmg: 0.7, lohn: 0.8, gr: 3.6, farbe: '#ffd34d', ab: 3, w: 4 },
    b: { name: 'Colosos', mehr: 'Colosos', hp: 4, sp: 0.55, dmg: 2.2, lohn: 3, gr: 6.5, farbe: '#ff8c42', ab: 6, w: 2.5 },
    s: { name: 'Tiradores', mehr: 'Tiradores', hp: 1.3, sp: 0.9, dmg: 1.2, lohn: 1.8, gr: 4.6, farbe: '#b48cff', ab: 12, w: 2, halt: 55 },
    t: { name: 'Divisores', mehr: 'Divisores', hp: 2, sp: 0.8, dmg: 1, lohn: 1.6, gr: 5.5, farbe: '#5cffb0', ab: 20, w: 2 },
    boss: { name: 'Naves nodriza', mehr: 'Naves nodriza', hp: 8, sp: 0.33, dmg: 3, lohn: 12, gr: 12, farbe: '#ff4b4b', ab: 10 }
  };
  var SEKTOREN = ['Órbita Lunar', 'Cinturón de Asteroides', 'Nebulosa Roja', 'Anillos de Hielo', 'Cúmulo Estelar', 'Soles Gemelos', 'Viento Solar', 'Nebulosa de Cristal', 'Borde de la Galaxia', 'Agujero Negro'];
  var HUES = [228, 262, 330, 196, 168, 286, 18, 186, 300, 250];

  // Die Gegner wachsen entlang derselben Kurve wie eine gut ausgebaute Station (am Anfang schnell, später ruhiger) –
  // nur jede Welle ein paar Prozent mehr (BAL.d). So wird es gleichmäßig schwerer, und jede dauerhafte Verbesserung
  // aus der Werft schiebt die Grenze spürbar ein Stück weiter. Endlos: die Kurve geht immer weiter.
  var HPLOG = [0, 0], hpLogD = 0;
  function hpLog(w) {
    if (hpLogD !== BAL.d) { HPLOG = [0, 0]; hpLogD = BAL.d; }
    while (HPLOG.length <= w) {
      var k = HPLOG.length, b = (k - BAL.gMitte) / BAL.gBreite;
      HPLOG.push(HPLOG[k - 1] + Math.log((BAL.gEnde + BAL.gBuckel * Math.exp(-b * b)) / BAL.d));
    }
    return HPLOG[w];
  }
  function gHp(w) { return BAL.hpBasis * Math.exp(hpLog(w)); }
  function gDmg(w) { return BAL.dmgBasis * Math.exp(hpLog(w) * BAL.dmgExp); }
  function gLohn(w) { return BAL.lohnBasis * Math.pow(BAL.lohnG, w - 1); }
  function anzahl(w) { return Math.min(BAL.nMax, BAL.nBasis + Math.floor(w * BAL.nProWelle)); }
  function kristFuer(w) { return (1 + w * BAL.kristWelle) * Math.pow(BAL.kristG, w - 1); }
  function kristBis(n) { var s = 0; for (var w = 1; w <= n; w++) s += kristFuer(w); return s; }
  function sektor(w) {
    var i = Math.floor((Math.max(1, w) - 1) / 25), rund = Math.floor(i / SEKTOREN.length);
    return { nr: i + 1, i: i, name: SEKTOREN[i % SEKTOREN.length] + (rund ? ' ' + roemisch(rund + 1) : '') };
  }
  function roemisch(n) {
    var z = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']], s = '';
    for (var i = 0; i < z.length; i++) while (n >= z[i][0]) { s += z[i][1]; n -= z[i][0]; }
    return s;
  }
  function mulberry(a) {
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  // Zahlen schön anzeigen: 1.234 · 12,3 Tsd. · 4,56 Mio. · 7,8 Mrd. · 9,1 Bio. – danach im Idle-Stil aa, ab, ac … az, ba …
  // (18.12.2026, sein Wunsch „mit aa ab usw so idle Style“: so bleiben auch riesige Zahlen kurz und man sieht, wie es kracht)
  var NAMEN = ['mil', 'M', 'mil M', 'bill.'];
  var ABC = 'abcdefghijklmnopqrstuvwxyz';
  function idleName(i) { return ABC.charAt(Math.floor(i / 26) % 26) + ABC.charAt(i % 26); }   // 0 = aa (10^15), 1 = ab, … 26 = ba
  function komma(x) { return String(x).replace('.', ','); }
  // FEIN ist nur ganz kurz > 0: wenn „jetzt → nach dem Kauf“ sonst gleich aussähe, zeigt die Kachel mehr Nachkommastellen
  var FEIN = 0;
  function fmt(n) {
    if (!isFinite(n)) return '∞';
    if (n < 0) return '−' + fmt(-n);
    if (n < 10 && n % 1 > 0.05) return komma(Math.round(n * 10) / 10);
    if (n < 1000) return String(Math.floor(n));
    if (n < 10000) { var g = String(Math.floor(n)); return g.slice(0, -3) + '.' + g.slice(-3); }
    var e = Math.floor(Math.log(n) / Math.LN10 / 3 + 1e-9);
    var v = n / Math.pow(1000, e);
    var m = FEIN ? Math.pow(10, FEIN) : 1;
    v = v < 10 ? Math.floor(v * 100 * m) / (100 * m) : v < 100 ? Math.floor(v * 10 * m) / (10 * m) : Math.floor(v * m) / m;
    return komma(v) + ' ' + (e - 1 < NAMEN.length ? NAMEN[e - 1] : idleName(e - 1 - NAMEN.length));
  }
  function kz(x) { var m = Math.pow(10, 2 + FEIN); return komma(Math.round(x * m) / m); }
  function kz1(x) { var m = Math.pow(10, 1 + FEIN); return komma(Math.round(x * m) / m); }
  function pct(x) { var m = Math.pow(10, 1 + FEIN); return komma(Math.round(x * 100 * m) / m) + ' %'; }

  // ═════════════════════ Verbesserungen ═════════════════════
  // In der Runde (⚡ Energie) – drei Werkstätten: a = Angriff, s = Schutz, e = Ertrag
  // 18.12.2026 Idle-Umbau (sein Wunsch: „Level 52 und alles voll? Nope“): KEINE Verbesserung ist mehr irgendwann voll.
  // Bis zur alten Grenze wirkt jede Stufe wie bisher, danach wächst sie weiter – Prozent-Werte nähern sich sanft einem Höchstwert
  // (wie in Idle-Spielen, damit nichts kippt), alles andere wächst einfach immer weiter. ab = erst ab Welle so-und-so zu haben.
  var UP = [
    { id: 'schaden', w: 'a', sym: '💥', name: 'Daño', text: 'Cada disparo pega más fuerte.', c0: 5, kc: 1.17, max: 1e9, meil: 1.1, zeig: function (W) { return fmt(W.dmg); } },
    { id: 'tempo', w: 'a', sym: '🔫', name: 'Cadencia', text: 'Más disparos por segundo.', c0: 8, kc: 1.3, max: 1e9, zeig: function (W) { return kz(W.rate) + ' por seg.'; } },
    { id: 'weite', w: 'a', sym: '📡', name: 'Alcance', text: 'Alcanza enemigos desde más lejos.', c0: 10, kc: 1.36, max: 1e9, zeig: function (W) { return kz1(W.weite) + ' metros'; } },
    { id: 'krit', w: 'a', sym: '🎯', name: 'Tiro certero', text: 'Algunos disparos pegan varias veces más fuerte.', c0: 30, kc: 1.33, max: 1e9, frei: 'f_krit', zeig: function (W) { return pct(W.krit); } },
    { id: 'wucht', w: 'a', sym: '💢', name: 'Impacto', text: 'Los tiros certeros hacen aún más daño.', c0: 120, kc: 1.35, max: 1e9, frei: 'f_krit', zeig: function (W) { return '×' + kz(W.kritX) + ' por tiro certero'; } },
    { id: 'multi', w: 'a', sym: '🔱', name: 'Disparo múltiple', text: 'Dispara a varios enemigos a la vez.', c0: 60, kc: 1.55, max: 1e9, frei: 'f_multi', zeig: function (W) { return multiText(W.multi); } },
    { id: 'jaeger', w: 'a', sym: '👾', name: 'Cazador de nodrizas', text: 'Más daño a las naves nodriza.', c0: 200, kc: 1.35, max: 1e9, ab: 20, zeig: function (W) { return '×' + kz(W.bossF) + ' de daño'; } },
    { id: 'panzer', w: 's', sym: '🧱', name: 'Blindaje', text: 'Más vida para la estación.', c0: 5, kc: 1.17, max: 1e9, meil: 1.1, zeig: function (W) { return fmt(W.hpMax) + ' ❤'; } },
    { id: 'repar', w: 's', sym: '🔧', name: 'Reparación', text: 'La estación se repara sola sin parar.', c0: 10, kc: 1.3, max: 1e9, zeig: function (W) { return pct(W.reparP) + ' por seg.'; } },
    { id: 'abwehr', w: 's', sym: '🪨', name: 'Resistencia', text: 'Los golpes duelen menos.', c0: 14, kc: 1.33, max: 1e9, zeig: function (W) { return '−' + pct(W.abwehr); } },
    { id: 'schild', w: 's', sym: '🛡️', name: 'Escudo', text: 'Absorbe daño en cada oleada.', c0: 30, kc: 1.4, max: 1e9, frei: 'f_schild', zeig: function (W) { return fmt(W.schild) + ' por oleada'; } },
    { id: 'stoss', w: 's', sym: '💨', name: 'Retroceso', text: 'Cada impacto empuja a los enemigos hacia atrás.', c0: 30, kc: 1.45, max: 1e9, frei: 'f_stoss', zeig: function (W) { return kz(W.stoss) + ' metros'; } },
    { id: 'dorn', w: 's', sym: '🌵', name: 'Espinas', text: 'Quien embiste la estación también recibe daño.', c0: 150, kc: 1.35, max: 1e9, ab: 30, zeig: function (W) { return fmt(W.dmg * W.dorn) + ' de vuelta'; } },
    { id: 'beute', w: 'e', sym: '⚡', name: 'Botín', text: 'Más energía por cada enemigo vencido.', c0: 8, kc: 1.21, max: 1e9, meil: 1.05, zeig: function (W) { return '×' + kz(W.beute); } },
    { id: 'bonus', w: 'e', sym: '🎁', name: 'Bono de oleada', text: 'Energía extra tras cada oleada superada.', c0: 10, kc: 1.24, max: 1e9, meil: 1.05, zeig: function (W, w) { return '+' + fmt(W.bonus * gLohn(w) * W.beute) + ' ⚡'; } },
    { id: 'zins', w: 'e', sym: '🏦', name: 'Intereses', text: 'La energía ahorrada crece tras cada oleada.', c0: 20, kc: 1.5, max: 1e9, frei: 'f_zins', zeig: function (W) { return pct(W.zins) + ' por oleada'; } },
    { id: 'fund', w: 'e', sym: '💎', name: 'Hallazgo de cristales', text: 'Más cristales al final de la ronda.', c0: 40, kc: 1.45, max: 1e9, frei: 'f_fund', zeig: function (W) { return '+' + pct(W.fund); } },
    { id: 'glueck', w: 'e', sym: '🍀', name: 'Golpe de suerte', text: 'A veces una compra sale gratis.', c0: 100, kc: 1.3, max: 1e9, ab: 20, zeig: function (W) { return pct(W.gratis) + ' gratis'; } }
  ];
  var WERK = { a: '⚔️ Ataque', s: '🛡️ Defensa', e: '💰 Ingresos' };
  function multiText(m) { var r = m % 1; return m < 1 ? pct(m) : (Math.floor(m) + 1) + ' objetivos' + (r > 0.00001 ? ' + ' + pct(r) : ''); }
  // bis zur alten Grenze g wie bisher – danach: gl = gleichmäßig weiter, sanft = nähert sich h (wird nie ganz voll)
  function bis(s, g) { return s < g ? s : g; }
  function ueber(s, g) { return s > g ? s - g : 0; }
  // sanft: nähert sich h wie u/(u+k) – auch Stufe 400 bringt noch ein sichtbares Stückchen (k = 1/(1−q), q nur als „Tempo“)
  function sanftK(q) { return 1 / (1 - q); }
  function sanft(s, g, h, q) { var u = ueber(s, g), k = sanftK(q); return h * u / (u + k); }
  /** Wie viel bringt die nächste Stufe noch – im Vergleich zu einer frühen Stufe? (für 💡 Bester Kauf und den Auto-Kauf) */
  function zuwachs(id, s) {
    // (Zuwachs einer sanften Stufe = h·k / ((u+k)(u+k+1)), geteilt durch den Zuwachs einer frühen Stufe; nur = nur sanft ab 0)
    function sf(g, h, q, frueh) { if (s < g) return 1; var u = s - g, k = sanftK(q); return h * k / ((u + k) * (u + k + 1)) / frueh; }
    function nur(q) { var k = sanftK(q); return k * (k + 1) / ((s + k) * (s + k + 1)); }
    switch (id) {
      case 'tempo': return sf(20, BAL.tempoU, 0.98, 0.12);
      case 'weite': return sf(15, BAL.weiteU, 0.92, 3);
      case 'krit': return sf(20, BAL.kritU, 0.96, 0.02);
      case 'multi': return sf(8, BAL.multiU, 0.96, 0.125);
      case 'repar': return sf(20, BAL.reparU, 0.97, BAL.repar);
      case 'abwehr': return sf(20, BAL.abwehrU, 0.95, BAL.abwehr);
      case 'schild': return sf(12, BAL.schildU, 0.96, 0.08);
      case 'stoss': return sf(10, BAL.stossU, 0.9, 1.2);
      case 'zins': return sf(10, 0.05, 0.93, 0.01);
      case 'fund': return sf(20, BAL.fundU, 0.96, 0.05);
      case 'wucht': case 'jaeger': return nur(0.96);
      case 'dorn': return nur(0.95);
      case 'glueck': return nur(0.97);
    }
    return 1;
  }
  // Für immer (💎 Kristalle) – die Werft
  var WERFT = [
    { id: 'w_schaden', w: 'a', sym: '💥', name: 'Cañón más fuerte', text: 'Más daño para siempre (+6 % por nivel).', c0: 3, kc: 1.15, max: 1e9, zeig: function (n) { return '×' + fmt(Math.pow(BAL.pM, n)) + ' de daño'; } },
    { id: 'w_tempo', w: 'a', sym: '🔫', name: 'Recarga rápida', text: 'Más cadencia para siempre.', c0: 6, kc: 1.35, max: 15, zeig: function (n) { return '+' + pct(0.04 * n) + ' de cadencia'; } },
    { id: 'f_krit', w: 'a', sym: '🎯', name: 'Tiro certero', text: 'Desbloquea «Tiro certero»: algunos disparos pegan el triple.', c0: 60, kc: 1, max: 1 },
    { id: 'f_multi', w: 'a', sym: '🔱', name: 'Disparo múltiple', text: 'Desbloquea «Disparo múltiple»: dos enemigos a la vez.', c0: 1500, kc: 1, max: 1 },
    { id: 'f_drohne', w: 'a', sym: '🛸', name: 'Dron escolta', text: 'Pequeños drones giran alrededor de la estación y también disparan.', c0: 5000, kc: 6, max: 3, zeig: function (n) { return n + (n === 1 ? ' dron' : ' drones'); } },
    { id: 'w_panzer', w: 's', sym: '🧱', name: 'Casco reforzado', text: 'Más vida para siempre (+6 % por nivel).', c0: 3, kc: 1.15, max: 1e9, zeig: function (n) { return '×' + fmt(Math.pow(BAL.pM, n)) + ' ❤'; } },
    { id: 'w_repar', w: 's', sym: '🔧', name: 'Taller a bordo', text: 'La estación se repara desde el principio.', c0: 6, kc: 1.4, max: 10, zeig: function (n) { return pct(BAL.repar * 0.5 * n) + ' por seg.'; } },
    { id: 'f_schild', w: 's', sym: '🛡️', name: 'Escudo', text: 'Desbloquea «Escudo»: absorbe daño.', c0: 120, kc: 1, max: 1 },
    { id: 'f_stoss', w: 's', sym: '💨', name: 'Retroceso', text: 'Desbloquea «Retroceso»: los impactos empujan a los enemigos.', c0: 250, kc: 1, max: 1 },
    { id: 'f_schock', w: 's', sym: '🌀', name: 'Onda expansiva', text: 'Un botón en el juego: lanza a todos los enemigos hacia atrás y les pega fuerte.', c0: 400, kc: 1, max: 1 },
    { id: 'w_beute', w: 'e', sym: '⚡', name: 'Red de botín', text: 'Más energía para siempre (+5 % por nivel).', c0: 3, kc: 1.15, max: 1e9, zeig: function (n) { return '×' + fmt(Math.pow(BAL.pB, n)) + ' ⚡'; } },
    { id: 'w_start', w: 'e', sym: '🚀', name: 'Capital inicial', text: 'Empieza cada ronda con energía.', c0: 4, kc: 1.3, max: 1e9, zeig: function (n) { return fmt(startkapital(n)) + ' ⚡ al empezar'; } },
    { id: 'w_kristall', w: 'e', sym: '💎', name: 'Buscacristales', text: 'Más cristales en cada ronda.', c0: 8, kc: 1.3, max: 20, zeig: function (n) { return '+' + pct(0.05 * n) + ' 💎'; } },
    { id: 'f_zins', w: 'e', sym: '🏦', name: 'Intereses', text: 'Desbloquea «Intereses»: la energía ahorrada crece.', c0: 40, kc: 1, max: 1 },
    { id: 'f_fund', w: 'e', sym: '🔎', name: 'Hallazgo de cristales', text: 'Desbloquea «Hallazgo de cristales»: aún más cristales por ronda.', c0: 800, kc: 1, max: 1 },
    { id: 'f_sprung', w: 'e', sym: '⏩', name: 'Salto inicial', text: 'Empieza justo antes de tu récord – con la energía adecuada.', c0: 300, kc: 1, max: 1 },
    { id: 'f_auto', w: 'e', sym: '🤖', name: 'Compra automática', text: 'Desbloquea «Compra automática»: la estación compra sola la mejor opción durante la ronda (se puede activar y desactivar).', c0: 15000, kc: 1, max: 1 }
  ];
  var UPI = {}, WFI = {};
  UP.forEach(function (d) { UPI[d.id] = d; });
  WERFT.forEach(function (d) { WFI[d.id] = d; });

  // ═════════════════════ Ausbau ohne Ende (17.12.2026) ═════════════════════
  // Sein Wunsch: „Der Kern ist geschickt und lange investieren – irgendwie alles gestuft.“ Dazu Vorschläge von Sonnet und Fable.
  // 🏅 Meilensteine: Schaden, Panzerung, Beute und Wellen-Bonus bekommen bei Stufe 10, 25, 50, 75, 100 und danach alle 50 einen Schub
  // (Schaden/Panzerung ×1,1, Beute/Wellen-Bonus ×1,05 – mehr schaukelt die Energie hoch, im Rechen-Spieler ausprobiert)
  var MEIL = [10, 25, 50, 75, 100];
  function meilAnz(s) { var n = 0; for (var i = 0; i < MEIL.length; i++) if (s >= MEIL[i]) n++; if (s >= 150) n += Math.floor((s - 100) / 50); return n; }
  function meilNaechst(s) { for (var i = 0; i < MEIL.length; i++) if (s < MEIL[i]) return MEIL[i]; return 100 + (Math.floor((s - 100) / 50) + 1) * 50; }
  // 🏗️ Stations-Klassen (Mk I, II, III …): jede Klasse macht alles in der Runde 5 % billiger (18.12.: in der Runde ist ja nichts mehr voll)
  // und hebt in der Werft die Grenzen von Schnellladung und Bordwerkstatt; alle 3 Klassen eine Drohne mehr
  var KLASSE_AB = 50, KLASSE_MAX = 9, KLASSE_PLUS = { w_tempo: 5, w_repar: 3 };   // Rabatt je Klasse: BAL.rabatt
  function maxVon(S, d) {
    var k = (S && S.klasse) || 0;
    if (d.id === 'f_drohne') return Math.min(6, d.max + Math.floor(k / 3));   // alle 3 Klassen eine Drohne mehr, höchstens 6
    return KLASSE_PLUS[d.id] ? d.max + KLASSE_PLUS[d.id] * k : d.max;
  }
  function wirdHoeher(S, d) { var k = (S && S.klasse) || 0; return k < KLASSE_MAX && maxVon({ klasse: k + 1 }, d) > maxVon(S, d); }
  function klassePreis(k) { return BAL.klBasis * Math.pow(BAL.klG, k); }   // Mk II 25 Tsd., Mk III 3,75 Mio., Mk IV 560 Mio. … (17.12. per Mensch-Spieler nachgerechnet: Mk X nach ~20 Std.)
  function klasseName(k) { return 'Mk ' + roemisch(k + 1); }
  function klasseKaufen(S) {
    var k = S.klasse || 0, c = klassePreis(k);
    if (S.rekord < KLASSE_AB || k >= KLASSE_MAX || S.kristalle < c) return false;
    S.kristalle -= c; S.klasse = k + 1; S._wv = (S._wv || 0) + 1;
    return true;
  }
  // 🔬 Forschungslabor = der Upgrade-Generator: Jede Forschung würfelt Karten, eine davon nimmt man – sie wirkt für immer.
  // Seltenheit: Normal ×1, Selten ×2, Episch ×3, Legendär ×5. Je 10 Forschungen steigt das Labor eine Stufe:
  // ab Stufe 2 einmal gratis neu würfeln, ab Stufe 3 jede Stufe öfter Legendär (bis +15 %), ab Stufe 4 vier Karten.
  var LAB_AB = 40;
  var LAB = [
    { id: 'schaden', sym: '💥', name: 'Daño', p: 5, mal: 1, txt: ' % de daño' },
    { id: 'huelle', sym: '🧱', name: 'Casco', p: 5, mal: 1, txt: ' % de vida' },
    { id: 'beute', sym: '⚡', name: 'Energía', p: 4, mal: 1, txt: ' % de energía' },
    { id: 'boss', sym: '👾', name: 'Cazador de nodrizas', p: 10, mal: 1, txt: ' % de daño a naves nodriza' },
    { id: 'start', sym: '🚀', name: 'Capital inicial', p: 10, mal: 1, txt: ' % de capital inicial' },
    { id: 'kristall', sym: '💎', name: 'Cristales', p: 3, max: 30, txt: ' % de cristales' },
    { id: 'tempo', sym: '🔫', name: 'Cadencia', p: 2, max: 20, txt: ' % de cadencia' },
    { id: 'weite', sym: '📡', name: 'Alcance', p: 1, max: 8, txt: ' m de alcance' },
    { id: 'repar', sym: '🔧', name: 'Reparación', p: 0.05, max: 20, txt: ' % de reparación por seg.' },
    { id: 'komet', sym: '☄️', name: 'Cometas', p: 10, max: 15, txt: ' % de cometas (más a menudo y más botín)' },
    { id: 'drohne', sym: '🛸', name: 'Drones', p: 10, mal: 1, txt: ' % de daño de drones', brauch: 'f_drohne' },
    { id: 'krit', sym: '🎯', name: 'Potencia certera', p: 10, max: 30, mal: 1, txt: ' % de daño certero', brauch: 'f_krit' },
    { id: 'schock', sym: '🌀', name: 'Onda expansiva', p: 1, max: 10, txt: ' s menos de recarga', brauch: 'f_schock' }
  ];
  var LABI = {}; LAB.forEach(function (a) { LABI[a.id] = a; });
  var SELTEN = [
    { name: 'Común', f: 1, w: 62, farbe: '#9aa6d8' }, { name: 'Rara', f: 2, w: 28, farbe: '#4ad6ff' },
    { name: 'Épica', f: 3, w: 8, farbe: '#c07cff' }, { name: 'Legendaria', f: 5, w: 2, farbe: '#ffcf4a' }
  ];
  function laborPreis(n) { var c = BAL.labBasis * Math.pow(BAL.labG, n); return c < 1e6 ? Math.ceil(c) : c; }
  function laborStufe(n) { return 1 + Math.floor(n / 10); }
  function laborKarten(n) { return laborStufe(n) >= 4 ? 4 : 3; }
  function laborLegendaer(n) { return SELTEN[3].w + Math.min(15, Math.max(0, laborStufe(n) - 2)); }
  function labGesamt(a, u) {   // Gesamtwirkung von u Punkten als Text
    if (a.mal) return '×' + kz(Math.pow(1 + a.p / 100, u)) + a.txt.replace(' % ', ' ');
    return '+' + kz(Math.round(a.p * u * 100) / 100) + a.txt;
  }
  function labKarte(a, u) { return a.mal ? '+' + kz(Math.round((Math.pow(1 + a.p / 100, u) - 1) * 1000) / 10) + a.txt : '+' + kz(Math.round(a.p * u * 100) / 100) + a.txt; }
  function laborWuerfeln(S) {
    var Lb = S.labor, rnd = mulberry((Lb.seed || 1) + Lb.n * 7919 + (Lb.wurf || 0) * 104729), topf = [], aus = [], i;
    LAB.forEach(function (a) { if ((!a.brauch || S.werft[a.brauch]) && (!a.max || (Lb.k[a.id] || 0) < a.max)) topf.push(a); });
    var anz = Math.min(laborKarten(Lb.n), topf.length), leg = laborLegendaer(Lb.n);
    for (i = 0; i < anz; i++) {
      var a = topf.splice(Math.floor(rnd() * topf.length), 1)[0], x = rnd() * 100, r;
      r = x < leg ? 3 : x < leg + SELTEN[2].w ? 2 : x < leg + SELTEN[2].w + SELTEN[1].w ? 1 : 0;
      var u = SELTEN[r].f;
      if (a.max) u = Math.min(u, a.max - (Lb.k[a.id] || 0));
      aus.push({ a: a.id, r: r, u: u });
    }
    return aus;
  }
  function forschen(S) {
    var Lb = S.labor;
    if (S.rekord < LAB_AB || Lb.angebot) return false;
    var c = laborPreis(Lb.n);
    if (S.kristalle < c) return false;
    S.kristalle -= c; Lb.wurf = 0; Lb.angebot = laborWuerfeln(S);
    return Lb.angebot.length > 0;
  }
  function laborNeu(S) {
    var Lb = S.labor;
    if (!Lb.angebot || laborStufe(Lb.n) < 2 || Lb.wurf) return false;
    Lb.wurf = 1; Lb.angebot = laborWuerfeln(S);
    return true;
  }
  function laborNehmen(S, i) {
    var Lb = S.labor, k = Lb.angebot && Lb.angebot[i];
    if (!k) return null;
    Lb.k[k.a] = (Lb.k[k.a] || 0) + k.u; Lb.n++; Lb.angebot = null; Lb.wurf = 0; S._wv = (S._wv || 0) + 1;
    return k;
  }
  // 🏆 Erfolge in 5 Stufen (Bronze bis Rubin) – jede Stufe gibt für immer +2 % Kristalle
  var ERF_STUFE = ['Bronce', 'Plata', 'Oro', 'Diamante', 'Rubí'], ERF_FARBE = ['#d0884a', '#cfd8e8', '#ffcf4a', '#7fe8ff', '#ff5a7a'];
  var ERF = [
    { id: 'gegner', sym: '⚔️', ziel: [100, 1000, 10000, 100000, 1000000], text: function (z) { return fmt(z) + ' enemigos vencidos'; } },
    { id: 'boss', sym: '👾', ziel: [1, 10, 50, 250, 1000], text: function (z) { return fmt(z) + (z === 1 ? ' nave nodriza vencida' : ' naves nodriza vencidas'); } },
    { id: 'welle', sym: '🌊', ziel: [25, 50, 100, 200, 300], text: function (z) { return 'Oleada ' + fmt(z) + ' alcanzada'; } },
    { id: 'komet', sym: '☄️', ziel: [5, 25, 100, 300, 1000], text: function (z) { return fmt(z) + ' cometas dorados atrapados'; } },
    { id: 'kauf', sym: '🛒', ziel: [100, 1000, 10000, 50000, 250000], text: function (z) { return fmt(z) + ' mejoras compradas'; } },
    { id: 'kristall', sym: '💎', ziel: [1000, 1e5, 1e7, 1e9, 1e12], text: function (z) { return fmt(z) + ' cristales reunidos'; } },
    { id: 'auftrag', sym: '📜', ziel: [5, 25, 100, 250, 500], text: function (z) { return fmt(z) + ' misiones cumplidas'; } },
    { id: 'labor', sym: '🔬', ziel: [5, 25, 50, 100, 200], text: function (z) { return '{0} investigaciones'.replace('{0}', fmt(z)); } }
  ];
  function erfWert(S, L, id) {
    switch (id) {
      case 'gegner': return S.besiegt + (L && !L.abgerechnet ? L.kills : 0);
      case 'boss': return S.stat.boss || 0;
      case 'welle': return Math.max(S.rekord, L && !L.wunsch && !L.abgerechnet ? L.welle : 0);
      case 'komet': return S.kometen || 0;
      case 'kauf': return S.stat.kauf || 0;
      case 'kristall': return S.gesamtKristalle;
      case 'auftrag': return S.auftr ? S.auftr.stufe : 0;
      case 'labor': return S.labor.n;
    }
    return 0;
  }
  function erfStufe(e, v) { var n = 0; for (var i = 0; i < e.ziel.length; i++) if (v >= e.ziel[i]) n++; return n; }
  function erfPruefen(S, L) {   // trägt neue Stufen ein und gibt sie zurück
    var neu = [], anz = 0;
    for (var i = 0; i < ERF.length; i++) {
      var e = ERF[i], t = erfStufe(e, erfWert(S, L, e.id)), alt = S.erf[e.id] || 0;
      if (t > alt) { S.erf[e.id] = t; neu.push({ e: e, t: t }); alt = t; }
      anz += alt;
    }
    if (anz !== S._eAnz) { S._eAnz = anz; S._wv = (S._wv || 0) + 1; }
    return neu;
  }

  function kosten(d, s) { return Math.ceil(d.c0 * Math.pow(d.kc, s)); }
  /** Preis einer Verbesserung in der Runde – jede 🏗️ Stations-Klasse macht sie 5 % billiger */
  function upKosten(S, d, s) { var k = (S && S.klasse) || 0, c = d.c0 * Math.pow(d.kc, s) * Math.pow(BAL.rabatt, k); return c < 1e15 ? Math.ceil(c) : c; }
  function startkapital(n) { return n ? Math.round(15 * n * Math.pow(1.1, n)) : 0; }
  /** Freigeschaltet? frei = in der Werft gekauft, ab = Rekord oder jetzige Welle hat diese Welle erreicht */
  function istFrei(S, d, L) { return (!d.frei || (S.werft[d.frei] || 0) > 0) && (!d.ab || Math.max(S.rekord || 0, L ? L.welle : 0) >= d.ab); }
  function grund(S) { return rechne({}, S.werft, S); }

  /** Alle Werte der Station aus den Stufen der Runde (st) und der Werft (wf). */
  function rechne(st, wf, X) {
    function s(k) { return st[k] || 0; }
    function f(k) { return wf[k] || 0; }
    var lk = (X && X.labor && X.labor.k) || {};
    function la(k) { return lk[k] || 0; }
    function lm(k) { return Math.pow(1 + LABI[k].p / 100, la(k)); }
    function ms(k) { return Math.pow(UPI[k].meil, meilAnz(s(k))); }
    var W = {};
    W.dmg = 3 * (1 + 0.25 * s('schaden')) * Math.pow(1.05, s('schaden')) * Math.pow(BAL.pM, f('w_schaden')) * ms('schaden') * lm('schaden');
    // (18.12.: alles endlos – bis zur alten Grenze wie bisher, danach weiter; siehe bis/ueber/sanft)
    var t = s('tempo'), wt = s('weite'), kr = s('krit'), mu = s('multi'), rp = s('repar'), ab = s('abwehr'), sd = s('schild'), so = s('stoss'), zi = s('zins'), fu = s('fund');
    W.rate = 1.1 * (1 + 0.12 * bis(t, 20) + sanft(t, 20, BAL.tempoU, 0.98)) * (1 + 0.04 * f('w_tempo')) * (1 + 0.02 * la('tempo'));
    W.weite = 46 + 3 * bis(wt, 15) + sanft(wt, 15, BAL.weiteU, 0.92) + la('weite');
    W.krit = kr ? 0.05 + 0.02 * bis(kr, 20) + sanft(kr, 20, BAL.kritU, 0.96) : 0;
    W.kritX = 3 * lm('krit') * (1 + sanft(s('wucht'), 0, BAL.wucht, 0.96));
    W.multi = 0.125 * bis(mu, 8) + sanft(mu, 8, BAL.multiU, 0.96);   // über 1: so viele Ziele mehr (der Rest ist die Chance auf eins mehr)
    W.hpMax = 40 * (1 + 0.25 * s('panzer')) * Math.pow(1.05, s('panzer')) * Math.pow(BAL.pM, f('w_panzer')) * ms('panzer') * lm('huelle');
    W.reparP = BAL.repar * bis(rp, 20) + sanft(rp, 20, BAL.reparU, 0.97) + BAL.repar * 0.5 * f('w_repar') + 0.0005 * la('repar');
    W.repar = W.reparP * W.hpMax;
    W.abwehr = BAL.abwehr * bis(ab, 20) + sanft(ab, 20, BAL.abwehrU, 0.95);
    W.schild = (0.08 * bis(sd, 12) + sanft(sd, 12, BAL.schildU, 0.96)) * W.hpMax;
    W.stoss = 1.2 * bis(so, 10) + sanft(so, 10, BAL.stossU, 0.9);
    W.dorn = sanft(s('dorn'), 0, BAL.dorn, 0.95);
    W.beute = (1 + 0.15 * s('beute')) * Math.pow(BAL.pB, f('w_beute')) * ms('beute') * lm('beute');
    W.bonus = (4 + 4 * s('bonus')) * ms('bonus');
    W.zins = 0.01 * bis(zi, 10) + sanft(zi, 10, 0.05, 0.93);
    W.fund = 0.05 * bis(fu, 20) + sanft(fu, 20, BAL.fundU, 0.96);
    W.gratis = sanft(s('glueck'), 0, BAL.gratis, 0.97);
    W.kristall = (1 + W.fund) * (1 + 0.05 * f('w_kristall')) * (1 + 0.03 * la('kristall')) * (1 + 0.02 * ((X && X._eAnz) || 0));
    W.drohnen = f('f_drohne');
    W.drohnenF = 0.45 * lm('drohne');
    W.bossF = lm('boss') * (1 + sanft(s('jaeger'), 0, BAL.jaeger, 0.96));
    W.startF = lm('start');
    W.kometF = 1 + 0.1 * la('komet');
    W.schockCd = BAL.schockCd - la('schock');
    return W;
  }
  function werte(S, L) {
    if (!L._w || L._wv !== S._wv) { L._w = rechne(L.stufen, S.werft, S); L._wv = S._wv; }
    return L._w;
  }

  // ═════════════════════ Spielstand ═════════════════════
  function neuS() {
    return { v: 1, kristalle: 0, gesamtKristalle: 0, werft: {}, rekord: 0, runden: 0, besiegt: 0,
      einst: { tempo: 1, tipps: true, ton: true, menge: 1, sprung: 1, sprungVoll: true, schussTon: true, flach: false, fahrt: false, auto: false }, tipp: {}, lauf: null,
      willkommen: false, auftr: null, kometen: 0, _wv: 0,
      klasse: 0, labor: { n: 0, k: {}, angebot: null, wurf: 0, seed: 1 + Math.floor(Math.random() * 1e9) }, stat: { boss: 0, kauf: 0 }, erf: {} };
  }
  function ergaenze(d) {
    var n = neuS(), k;
    for (k in n) if (d[k] === undefined) d[k] = n[k];
    for (k in n.einst) if (d.einst[k] === undefined) d.einst[k] = n.einst[k];
    if (!d.labor.k) d.labor.k = {};
    d._wv = 0; d._eAnz = 0;
    for (k in d.erf) d._eAnz += d.erf[k] || 0;
    return d;
  }

  // ═════════════════════ 📜 Aufträge (Nebenaufgaben, endlos) ═════════════════════
  function rund5(x) { return x < 20 ? Math.max(1, Math.round(x)) : Math.round(x / 5) * 5; }
  function typenBis(w) { var a = []; for (var k in TYP) if (k !== 'boss' && TYP[k].ab <= Math.max(1, w)) a.push(k); return a; }
  function neuerAuftrag(S, rnd) {
    var A = S.auftr, k = A.stufe, moegl = ['kills', 'kaufe', 'komet'], r = rnd || Math.random;
    if (S.rekord >= 4) moegl.push('typ', 'sauber');
    if (S.rekord >= 8) moegl.push('welle');
    if (S.rekord >= 10) moegl.push('boss');
    if (S.werft.f_schock) moegl.push('schock');
    var belegt = A.liste.map(function (q) { return q.art; });
    var frei = moegl.filter(function (a) { return belegt.indexOf(a) < 0; });
    if (!frei.length) frei = moegl;
    var art = frei[Math.floor(r() * frei.length)], q = { art: art, stand: 0, fertig: false, k: k }, f = 1;
    // Ziele wachsen erst schnell, dann nur noch langsam – jeder Auftrag bleibt in ein, zwei Runden schaffbar
    if (art === 'kills') q.ziel = rund5(Math.min(60 * Math.pow(1.25, k), 400 + 40 * k));
    else if (art === 'kaufe') q.ziel = rund5(Math.min(20 * Math.pow(1.2, k), 60 + 6 * k));
    else if (art === 'typ') {
      var ty = typenBis(S.rekord); q.typ = ty[Math.floor(r() * ty.length)];
      q.ziel = Math.max(5, rund5(Math.min(22 * Math.pow(1.25, k), 150 + 15 * k) * ({ q: 1, p: 0.7, b: 0.35, s: 0.35, t: 0.35 })[q.typ]));
    } else if (art === 'sauber') { q.ziel = Math.min(10, 3 + Math.floor(k / 3)); f = 1.2; }
    else if (art === 'welle') { q.ziel = Math.max(10, S.rekord + (k < 10 ? 2 : 0)); f = 1.6; }
    else if (art === 'boss') { q.ziel = Math.min(6, 1 + Math.floor(k / 4)); f = 1.4; }
    else if (art === 'komet') { q.ziel = Math.min(8, 2 + Math.floor(k / 3)); f = 1.1; }
    else if (art === 'schock') { q.ziel = Math.min(8, 3 + Math.floor(k / 2)); }
    // Belohnung wächst mit dem Rekord mit: ein Auftrag ist immer so viel wert wie mehrere Wellen (bleibt so für immer lohnend)
    q.lohn = Math.round(Math.max(10 + 3 * k, Math.min(10, 3 + 0.25 * k) * kristFuer(Math.max(10, S.rekord))) * f);
    return q;
  }
  function auftragText(q) {
    switch (q.art) {
      case 'kills': return 'Destruye ' + fmt(q.ziel) + ' enemigos';
      case 'kaufe': return 'Compra ' + fmt(q.ziel) + ' mejoras';
      case 'typ': return 'Destruye ' + fmt(q.ziel) + ' ' + (q.ziel === 1 ? TYP[q.typ].name : TYP[q.typ].mehr);
      case 'sauber': return 'Supera ' + q.ziel + ' oleadas sin recibir ni un golpe';
      case 'welle': return 'Llega a la oleada ' + q.ziel + ' en una ronda';
      case 'boss': return 'Destruye ' + q.ziel + ' ' + (q.ziel === 1 ? 'Naves nodriza' : 'Naves nodriza');
      case 'komet': return 'Atrapa ' + q.ziel + ' cometas dorados (¡tócalos!)';
      case 'schock': return 'Usa la onda expansiva ' + q.ziel + '×';
    }
    return '';
  }
  function sichereAuftraege(S) {
    if (!S.auftr || !S.auftr.liste) S.auftr = { stufe: 0, liste: [] };
    while (S.auftr.liste.length < 3) S.auftr.liste.push(neuerAuftrag(S));
  }
  function zaehle(S, art, typ, n, ev) {
    var A = S.auftr; if (!A) return;
    for (var i = 0; i < A.liste.length; i++) {
      var q = A.liste[i];
      if (q.fertig || q.art !== art || (q.typ && q.typ !== typ)) continue;
      if (art === 'welle') q.stand = Math.max(q.stand, n); else q.stand += n;
      if (q.stand >= q.ziel) { q.stand = q.ziel; q.fertig = true; if (ev) ev.push({ art: 'auftrag', q: q }); }
    }
  }
  function abholen(S, i) {
    var A = S.auftr, q = A && A.liste[i];
    if (!q || !q.fertig) return 0;
    S.kristalle += q.lohn; S.gesamtKristalle += q.lohn; A.stufe++;
    A.liste.splice(i, 1);
    A.liste.splice(i, 0, neuerAuftrag(S));
    return q.lohn;
  }

  // ═════════════════════ Eine Runde ═════════════════════
  // Sprungstart: bis 85 % des Rekords – aber nie mehr als 30 Wellen davor (sonst dauert eine Runde später über eine Stunde)
  function sprungMax(S) { var R = S.rekord || 0; return Math.max(1, Math.floor(Math.max(R * BAL.sprungAnteil, R - BAL.sprungAbstand) / 10) * 10); }
  function sprungEnergie(S, s) {
    var sum = 0, wb = grund(S).beute;
    for (var w = 1; w < s; w++) sum += (anzahl(w) * 1.25 + 8) * gLohn(w);
    return sum * wb * BAL.sprungEnergie;
  }
  function neuerLauf(S, start, seed) {
    start = Math.max(1, start || 1);
    var L = { welle: start, startWelle: start, energie: startkapital(S.werft.w_start || 0) * grund(S).startF, stufen: {}, kristallLauf: 0,
      kills: 0, zeit: 0, gid: 0, gegner: [], kugeln: [], gk: [], dT: [], feuerT: 0, schockCd: 0, winkel: -Math.PI / 2,
      seed: seed || (Date.now() % 1e9), laeuft: false, tot: false, pause: false, komet: null, kometT: 35, kaeufe: 0, wBonus: 1 };
    L.rng = mulberry(L.seed);
    if (start > 1) {
      L.energie += sprungEnergie(S, start);
      L.kristallLauf = kristBis(start - 1) * grund(S).kristall;
    }
    L.hp = werte(S, L).hpMax;
    L.kometT = 30 + L.rng() * 40;
    welleStart(S, L, null);
    return L;
  }
  function laufDaten(L) {
    return { welle: L.welle, startWelle: L.startWelle, hp: L.hp, energie: L.energie, stufen: L.stufen,
      kristallLauf: L.kristallLauf, kills: L.kills, zeit: L.zeit, seed: L.seed, kaeufe: L.kaeufe, wunsch: L.wunsch ? 1 : 0 };
  }
  function ausDaten(S, d) {
    var L = neuerLauf(S, 1, d.seed);
    L.welle = d.welle; L.startWelle = d.startWelle || 1; L.stufen = d.stufen || {}; L._w = null; L.wunsch = !!d.wunsch;
    L.energie = d.energie || 0; L.kristallLauf = d.kristallLauf || 0; L.kills = d.kills || 0; L.zeit = d.zeit || 0; L.kaeufe = d.kaeufe || 0;
    L.hp = Math.max(1, Math.min(d.hp || 1, werte(S, L).hpMax));
    welleStart(S, L, null);
    return L;
  }
  /** Mischung der Gegnersorten in Welle w: neue Sorten kommen über 6 Wellen sanft dazu. Damit eine neue Sorte die Welle
   *  nicht schlagartig schwerer macht, wird alles so umgerechnet, dass die Welle im Schnitt genau auf der Kurve liegt. */
  function mischung(w) {
    var m = { typen: [], gew: [], sum: 0, hp: 0, dmg: 0, lohn: 0 };
    for (var k in TYP) {
      if (k === 'boss' || TYP[k].ab > w) continue;
      var g = TYP[k].w * Math.min(1, (w - TYP[k].ab + 1) / 6);
      m.typen.push(k); m.gew.push(g); m.sum += g;
      m.hp += g * TYP[k].hp; m.dmg += g * TYP[k].dmg; m.lohn += g * TYP[k].lohn;
    }
    m.hp /= m.sum; m.dmg /= m.sum; m.lohn /= m.sum;
    return m;
  }
  function plan(w, R, sturm) {
    var n = anzahl(w), boss = w % 10 === 0, arr = [], i, m = mischung(w);
    if (boss) n = Math.ceil(n * 0.6);
    if (sturm) n = Math.ceil(n * 1.3);
    for (i = 0; i < n; i++) {
      var x = R() * m.sum, ty = m.typen[0];
      for (var j = 0; j < m.typen.length; j++) { x -= m.gew[j]; if (x <= 0) { ty = m.typen[j]; break; } }
      arr.push({ t: BAL.fenster * i / n, typ: ty });
    }
    if (boss) arr.push({ t: BAL.fenster * 0.45, typ: 'boss' });
    arr.sort(function (a, b) { return a.t - b.t; });
    return arr;
  }
  function welleStart(S, L, ev) {
    var W = werte(S, L);
    L.sturm = L.welle >= 8 && L.welle % 10 !== 0 && L.rng() < 0.12;
    L.plan = plan(L.welle, L.rng, L.sturm); L.spawnI = 0; L.wZeit = 0; L.wPause = 0; L.mix = mischung(L.welle);
    L.schild = W.schild; L.wSchaden = 0; L.kaeufeWelle = 0;
    if (ev && L.sturm) ev.push({ art: 'sturm' });
  }
  function spawn(L, typ, x, y, hpF) {
    var T = TYP[typ], w = L.welle, a;
    if (x === undefined) { a = L.rng() * Math.PI * 2; x = Math.cos(a) * BAL.R; y = Math.sin(a) * BAL.R; }
    var m = L.mix || mischung(w), boss = typ === 'boss';
    var hp = gHp(w) * T.hp / (boss ? 1 : m.hp) * (hpF || 1);
    var g = { id: ++L.gid, typ: typ, x: x, y: y, hp: hp, hpMax: hp, pend: 0, sp: BAL.tempo * T.sp * Math.min(1.5, 1 + w * 0.004),
      dmg: gDmg(w) * T.dmg / (boss ? 1 : m.dmg), lohn: gLohn(w) * T.lohn / (boss ? 1 : m.lohn) * (L.sturm ? 2 : 1), gr: T.gr, halt: T.halt || 0, hitT: 0,
      schussT: 1 + L.rng() * 1.5, ph: L.rng() * 6.28, rot: L.rng() * 6.28, alter: 0, blitz: 0, sturm: !!L.sturm, weg: false };
    L.gegner.push(g);
    return g;
  }
  /** Ziel suchen: der Gegner, der der Station am nächsten ist – im Umkreis r um (ox, oy) und noch nicht „verplant“. */
  function ziel(L, ox, oy, r, ausser) {
    var best = null, bd = Infinity, r2 = r * r;
    for (var i = 0; i < L.gegner.length; i++) {
      var g = L.gegner[i];
      if (g.weg || g === ausser || g.hp - g.pend <= 0 || (ausser && ausser.length && ausser.indexOf(g) >= 0)) continue;
      var dx = g.x - ox, dy = g.y - oy;
      if (dx * dx + dy * dy > r2) continue;
      var d = g.x * g.x + g.y * g.y;
      if (d < bd) { bd = d; best = g; }
    }
    return best;
  }
  function schuss(L, W, ox, oy, z, faktor) {
    var krit = W.krit > 0 && L.rng() < W.krit, dmg = W.dmg * faktor * (krit ? W.kritX : 1) * (z.typ === 'boss' ? W.bossF : 1);
    z.pend += dmg;
    L.kugeln.push({ x: ox, y: oy, z: z, dmg: dmg, krit: krit, vx: 0, vy: 0 });
  }
  function trifft(S, L, W, dmg, ev) {
    dmg *= 1 - W.abwehr;
    if (L.schild > 0) { var a = Math.min(L.schild, dmg); L.schild -= a; dmg -= a; }
    L.hp -= dmg; L.wSchaden += dmg;
    if (ev) ev.push({ art: 'treffer' });
    if (L.hp <= 0) { L.hp = 0; L.tot = true; L.laeuft = false; if (ev) ev.push({ art: 'tot' }); }
  }
  function schubs(g, s) {
    var d = Math.sqrt(g.x * g.x + g.y * g.y) || 0.001, nd = Math.min(BAL.R, d + s);
    g.x *= nd / d; g.y *= nd / d;
  }
  function triffG(S, L, W, g, dmg, ev) {
    g.pend = Math.max(0, g.pend - dmg); g.hp -= dmg; g.blitz = 0.1;
    if (g.hp <= 0) { tod(S, L, W, g, ev); return; }
    if (W.stoss > 0 && g.typ !== 'boss') schubs(g, W.stoss * (g.typ === 'b' ? 0.5 : 1));
  }
  /** 🌵 Dornen: wer die Station rammt, bekommt ein Vielfaches des Schuss-Schadens zurück */
  function dornen(S, L, W, g, ev) {
    if (g.weg) return;
    g.hp -= W.dmg * W.dorn; g.blitz = 0.1;
    if (ev) ev.push({ art: 'dorn', x: g.x, y: g.y });
    if (g.hp <= 0) tod(S, L, W, g, ev);
  }
  function tod(S, L, W, g, ev) {
    if (g.weg) return;
    g.weg = true; g.hp = 0;
    L.energie += g.lohn * W.beute; L.kills++;
    zaehle(S, 'kills', null, 1, ev); zaehle(S, 'typ', g.typ, 1, ev);
    if (g.typ === 'boss') {
      if (S.stat) S.stat.boss = (S.stat.boss || 0) + 1;
      var k = (4 + L.welle * 0.3) * W.kristall * L.wBonus;
      L.kristallLauf += k; zaehle(S, 'boss', null, 1, ev);
      if (ev) ev.push({ art: 'bossweg', x: g.x, y: g.y, k: k });
    }
    if (g.typ === 't') for (var j = 0; j < 2; j++) { var c = spawn(L, 'p', g.x + (j ? 3 : -3), g.y + (j ? -3 : 3), 0.8); c.alter = 1; }
    if (ev) ev.push({ art: 'tod', x: g.x, y: g.y, typ: g.typ });
  }
  function welleEnde(S, L, W, ev) {
    var w = L.welle, bonus = W.bonus * gLohn(w) * W.beute, zins = L.energie * W.zins, k = kristFuer(w) * W.kristall * L.wBonus;
    L.energie += bonus + zins; L.kristallLauf += k;
    if (L.wSchaden === 0) zaehle(S, 'sauber', null, 1, ev);
    L.welle = w + 1; L.plan = null; L.wPause = BAL.pause;
    if (!L.wunsch) zaehle(S, 'welle', null, L.welle, ev);   // bei frei gewählter Start-Welle zählt der Auftrag „Erreiche Welle …“ nicht
    if (ev) ev.push({ art: 'welle', w: w, plus: bonus + zins, k: k });
  }
  function schritt(S, L, dt, ev) {
    if (L.tot || !L.laeuft || L.pause) return;
    var W = werte(S, L), i, j, g, d;
    L.zeit += dt; L.wZeit += dt;
    if (L.schockCd > 0) L.schockCd = Math.max(0, L.schockCd - dt);
    // Welle: Gegner kommen lassen, Ende erkennen, kurze Atempause
    if (L.plan) {
      while (L.spawnI < L.plan.length && L.plan[L.spawnI].t <= L.wZeit) {
        var p = L.plan[L.spawnI++];
        spawn(L, p.typ);
        if (p.typ === 'boss' && ev) ev.push({ art: 'boss' });
      }
      if (L.spawnI >= L.plan.length && (L.gegner.length === 0 || L.wZeit > BAL.fenster + BAL.nachlauf)) welleEnde(S, L, W, ev);
    } else {
      L.wPause -= dt;
      if (L.wPause <= 0) welleStart(S, L, ev);
    }
    if (W.repar > 0 && L.hp < W.hpMax) L.hp = Math.min(W.hpMax, L.hp + W.repar * dt);
    // ☄️ Goldener Komet (nur antippen – die Station schießt nicht auf ihn)
    if (L.komet) {
      var km = L.komet; km.x += km.vx * dt; km.y += km.vy * dt; km.t += dt;
      if (km.t > 2 && km.x * km.x + km.y * km.y > 125 * 125) { L.komet = null; if (ev) ev.push({ art: 'kometweg' }); }
    } else if (L.welle >= 3) {
      L.kometT -= dt;
      if (L.kometT <= 0) {
        var a0 = L.rng() * Math.PI * 2, a1 = a0 + Math.PI + (L.rng() - 0.5) * 1.2, sp = 15;
        var sx = Math.cos(a0) * 118, sy = Math.sin(a0) * 118, tx = Math.cos(a1) * 118, ty = Math.sin(a1) * 118, dd = Math.sqrt((tx - sx) * (tx - sx) + (ty - sy) * (ty - sy));
        L.komet = { x: sx, y: sy, vx: (tx - sx) / dd * sp, vy: (ty - sy) / dd * sp, t: 0 };
        L.kometT = (70 + L.rng() * 60) / W.kometF;
        if (ev) ev.push({ art: 'komet' });
      }
    }
    // Gegner bewegen sich, docken an und schlagen zu; Schützen bleiben auf Abstand
    for (i = 0; i < L.gegner.length; i++) {
      g = L.gegner[i];
      if (g.weg) continue;
      g.alter += dt; if (g.blitz > 0) g.blitz -= dt;
      g.rot += dt * (g.typ === 'boss' ? 0.4 : 1.2);
      d = Math.sqrt(g.x * g.x + g.y * g.y) || 0.001;
      var nx = -g.x / d, ny = -g.y / d, an = BAL.stationR + g.gr * 0.8;
      if (g.halt && d <= g.halt) {
        g.schussT -= dt;
        if (g.schussT <= 0) { g.schussT = 2.6; L.gk.push({ x: g.x, y: g.y, dmg: g.dmg }); }
      } else if (d > an) {
        var v = g.sp * dt;
        if (g.typ === 'p') { var wob = Math.cos(g.alter * 3.2 + g.ph) * 0.55; g.x += (nx - ny * wob) * v; g.y += (ny + nx * wob) * v; }
        else { g.x += nx * v; g.y += ny * v; }
        g.hitT = Math.min(g.hitT, 0.15);
      } else {
        g.hitT -= dt;
        if (g.hitT <= 0) { g.hitT = 1; trifft(S, L, W, g.dmg, ev); if (L.tot) return; if (W.dorn > 0) dornen(S, L, W, g, ev); }
      }
    }
    // Schüsse der Schützen
    for (i = L.gk.length - 1; i >= 0; i--) {
      var k = L.gk[i];
      d = Math.sqrt(k.x * k.x + k.y * k.y) || 0.001;
      if (d < BAL.stationR + 1) { L.gk.splice(i, 1); trifft(S, L, W, k.dmg, ev); if (L.tot) return; continue; }
      var st = Math.min(1, BAL.gKugel * dt / d); k.x -= k.x * st; k.y -= k.y * st;
    }
    // Die Station schießt aus der Spitze
    L.feuerT -= dt;
    if (L.feuerT <= 0) {
      var z = ziel(L, 0, 0, W.weite, null);
      if (z) {
        var wi = Math.atan2(z.y, z.x); L.winkel = wi;
        schuss(L, W, Math.cos(wi) * BAL.spitze, Math.sin(wi) * BAL.spitze, z, 1);
        if (W.multi > 0) {   // 🔱 Mehrfachschuss: bis 100 % ein zweites Ziel, darüber immer mehr Ziele (höchstens 6 extra)
          var nM = Math.floor(W.multi), schon = [z];
          if (W.multi % 1 > 0 && L.rng() < W.multi % 1) nM++;
          for (var m = 0; m < nM && m < 6; m++) {
            var z2 = ziel(L, 0, 0, W.weite, schon); if (!z2) break;
            schon.push(z2); schuss(L, W, Math.cos(wi) * BAL.spitze, Math.sin(wi) * BAL.spitze, z2, 1);
          }
        }
        L.feuerT += 1 / W.rate; if (L.feuerT < 0) L.feuerT = 0;
      } else L.feuerT = 0;
    }
    // Drohnen
    for (j = 0; j < W.drohnen; j++) {
      var da = L.zeit * 0.9 + j * 2 * Math.PI / W.drohnen, dx = Math.cos(da) * 20, dy = Math.sin(da) * 20;
      L.dT[j] = (L.dT[j] || 0) - dt;
      if (L.dT[j] <= 0) {
        var zd = ziel(L, dx, dy, 42, null);
        if (zd) { schuss(L, W, dx, dy, zd, W.drohnenF); L.dT[j] = 1 / (W.rate * 0.8); } else L.dT[j] = 0;
      }
    }
    // Kugeln fliegen (sie folgen ihrem Ziel; ist es schon weg, suchen sie sich in der Nähe ein neues)
    for (i = L.kugeln.length - 1; i >= 0; i--) {
      var b = L.kugeln[i]; z = b.z;
      if (z.weg) {
        z = ziel(L, b.x, b.y, 30, null);
        if (!z) { L.kugeln.splice(i, 1); continue; }
        b.z = z; z.pend += b.dmg;
      }
      var ddx = z.x - b.x, ddy = z.y - b.y, dd2 = Math.sqrt(ddx * ddx + ddy * ddy) || 0.001, sch = BAL.kugel * dt;
      b.vx = ddx / dd2; b.vy = ddy / dd2;
      if (dd2 <= sch + z.gr * 0.7) {
        L.kugeln.splice(i, 1);
        if (b.krit && ev) ev.push({ art: 'krit', x: z.x, y: z.y, n: b.dmg, typ: z.typ });   // fürs Krachen: Zahl + Funken am Gegner
        triffG(S, L, W, z, b.dmg, ev);
      }
      else { b.x += b.vx * sch; b.y += b.vy * sch; }
    }
    // Besiegte Gegner aufräumen
    for (i = 0, j = 0; i < L.gegner.length; i++) if (!L.gegner[i].weg) L.gegner[j++] = L.gegner[i];
    L.gegner.length = j;
  }
  function kaufen(S, L, id, menge, ev) {
    var d = UPI[id], n = 0, gratis = 0;
    if (!d || !L || L.tot || !istFrei(S, d, L)) return 0;
    var alt = werte(S, L), s0 = L.stufen[id] || 0, mx = maxVon(S, d), gl = alt.gratis || 0;
    while (n < menge) {
      var s = L.stufen[id] || 0;
      if (s >= mx) break;
      var c = upKosten(S, d, s);
      if (L.energie < c) break;
      L.energie -= c; L.stufen[id] = s + 1; n++;
      if (gl > 0 && L.rng() < gl) { L.energie += c; gratis++; }   // 🍀 Glücksgriff: diese Stufe war gratis
    }
    if (gratis && ev) ev.push({ art: 'gratis', n: gratis });
    if (n) {
      L._w = null;
      var W = werte(S, L);
      if (W.hpMax > alt.hpMax) L.hp += W.hpMax - alt.hpMax;
      if (W.schild > alt.schild) L.schild += W.schild - alt.schild;
      L.kaeufeWelle += n; L.kaeufe += n;
      if (S.stat) S.stat.kauf = (S.stat.kauf || 0) + n;
      zaehle(S, 'kaufe', null, n, ev);
      if (d.meil && meilAnz(s0 + n) > meilAnz(s0) && ev) ev.push({ art: 'meil', d: d, s: s0 + n });
    }
    return n;
  }
  function werftKaufen(S, id, L) {
    var d = WFI[id], s = S.werft[id] || 0;
    if (!d || s >= maxVon(S, d)) return false;
    var c = kosten(d, s);
    if (S.kristalle < c) return false;
    var alt = L ? werte(S, L) : null;
    S.kristalle -= c; S.werft[id] = s + 1; S._wv = (S._wv || 0) + 1;
    if (id === 'f_sprung') S.einst.sprung = sprungMax(S);   // gerade freigeschaltet: gleich „ganz vorn“ vorwählen
    if (L && !L.tot) { var W = werte(S, L); if (W.hpMax > alt.hpMax) L.hp += W.hpMax - alt.hpMax; }
    return true;
  }
  function schock(S, L, ev) {
    if (!(S.werft.f_schock > 0) || !L || L.schockCd > 0 || L.tot || !L.laeuft || L.pause) return false;
    var W = werte(S, L), liste = L.gegner.slice();
    L.schockCd = W.schockCd;
    for (var i = 0; i < liste.length; i++) {
      var g = liste[i]; if (g.weg) continue;
      var d = Math.sqrt(g.x * g.x + g.y * g.y);
      if (d > W.weite * 1.5) continue;
      if (g.typ !== 'boss') schubs(g, 28); else schubs(g, 8);
      g.hitT = 0.8;
      triffG(S, L, W, g, W.dmg * 6, ev);
    }
    zaehle(S, 'schock', null, 1, ev);
    if (ev) ev.push({ art: 'schock' });
    return true;
  }
  function fangeKomet(S, L, ev) {
    if (!L || !L.komet || L.tot) return null;
    var km = L.komet, W = werte(S, L), r;
    L.komet = null; S.kometen = (S.kometen || 0) + 1;
    if (L.rng() < 0.5) { r = { art: 'k', n: Math.max(1, Math.round((2 + L.welle / 8) * W.kristall * L.wBonus)) }; L.kristallLauf += r.n; }
    else { r = { art: 'e', n: 15 * gLohn(L.welle) * W.beute }; L.energie += r.n; }
    if (W.kometF > 1) { var mehr = r.n * (W.kometF - 1); if (r.art === 'k') { mehr = Math.round(mehr); L.kristallLauf += mehr; } else L.energie += mehr; r.n += mehr; }
    zaehle(S, 'komet', null, 1, ev);
    if (ev) ev.push({ art: 'kometfang', x: km.x, y: km.y, r: r });
    return r;
  }
  function laufEnde(S, L) {
    if (L.abgerechnet) return L.abgerechnet;
    var k = Math.floor(L.kristallLauf), altMax = sprungMax(S);
    S.kristalle += k; S.gesamtKristalle += k;
    // Frei gewählte Start-Welle (17.12.2026): als Rekord zählt sie erst, wenn man dort mindestens 3 Wellen geschafft hat –
    // sonst könnte man sich per Sprungstart Kristalle für Wellen holen, die man nie gespielt hat
    L.neuRekord = L.welle > S.rekord && (!L.wunsch || L.welle - L.startWelle >= 3);
    if (L.neuRekord) S.rekord = L.welle;
    // Sprungstart: wer „ganz vorn“ gewählt hatte, bleibt ganz vorn. Scheitert ein Sprung sofort, geht's nächstes Mal sanfter los.
    if (S.einst.sprungVoll || (S.einst.sprung > 1 && S.einst.sprung === altMax)) S.einst.sprung = sprungMax(S);
    if (L.startWelle > 1 && !L.wunsch && L.welle - L.startWelle < 3) {
      S.einst.sprung = L.startWelle > 10 ? L.startWelle - 10 : 1;
      L.sprungZurueck = S.einst.sprung;
    }
    S.runden++; S.besiegt += L.kills; S.lauf = null;
    L.abgerechnet = k || -1;
    return k;
  }

  // ═════════════════════ Rechen-Bot fürs Gleichgewicht (nur für Tests) ═════════════════════
  var GEW = {
    klug: function (id, S, L, W) {
      var w = L.welle;
      switch (id) {
        case 'schaden': return 1;
        case 'tempo': return 1.4;
        case 'weite': return (w >= 11 && W.weite < 56) ? 5 : (W.weite < 52 ? 0.5 : 0.2);
        case 'krit': return 1.3;
        case 'multi': return 1.3;
        case 'panzer': return 0.85;
        case 'repar': return 0.9;
        case 'abwehr': return 0.8;
        case 'schild': return 0.6;
        case 'stoss': return 0.35;
        case 'beute': return w < 30 ? 1.6 : 0.4;
        case 'bonus': return w < 30 ? 1 : 0.3;
        case 'zins': return w < 25 ? 1.3 : 0.2;
        case 'fund': return 0.4;
        case 'wucht': return W.krit >= 0.2 ? 1.1 : 0.4;
        case 'jaeger': return w % 10 >= 6 || w % 10 === 0 ? 0.9 : 0.35;   // kurz vor dem nächsten Mutterschiff lohnt er sich
        case 'dorn': return 0.4;
        case 'glueck': return w < 40 ? 0.9 : 0.5;
      }
      return 0;
    },
    einfach: function (id) { return id === 'schaden' || id === 'panzer' ? 1 : 0; },
    angriff: function (id) { return id === 'schaden' || id === 'tempo' ? 1 : 0; }
  };
  /** 💡 Bester Kauf: welche Verbesserung bringt jetzt am meisten fürs Geld? (gleiche Rechnung wie der kluge Rechen-Spieler) */
  function besteWahl(S, L, strat) {
    var W = werte(S, L), best = null, bs = Infinity, bc = 0, i, d, s, c;
    for (i = 0; i < UP.length; i++) {
      d = UP[i]; s = L.stufen[d.id] || 0;
      if (s >= maxVon(S, d) || !istFrei(S, d, L)) continue;
      var g = GEW[strat || 'klug'](d.id, S, L, W) * zuwachs(d.id, s); if (g <= 0) continue;
      c = upKosten(S, d, s);
      if (c / g < bs) { bs = c / g; best = d; bc = c; }
    }
    return best ? { d: best, c: bc } : null;
  }
  function botKauf(S, L, strat, ev) {
    var i, d, s;
    if (strat === 'zufall') {
      var opt = [];
      for (i = 0; i < UP.length; i++) { d = UP[i]; s = L.stufen[d.id] || 0; if (s < maxVon(S, d) && istFrei(S, d, L) && L.energie >= upKosten(S, d, s)) opt.push(d); }
      if (opt.length && L.rng() < 0.6) { kaufen(S, L, opt[Math.floor(L.rng() * opt.length)].id, 1, ev); return true; }
      return false;
    }
    var b = besteWahl(S, L, strat);
    if (b && L.energie >= b.c) { kaufen(S, L, b.d.id, 1, ev); return true; }
    return false;
  }
  var LGEW = { schaden: 1, huelle: 0.9, beute: 0.8, kristall: 1.3, boss: 0.5, start: 0.3, tempo: 0.9, weite: 0.4, repar: 0.5, komet: 0.4, drohne: 0.6, krit: 0.7, schock: 0.3 };
  function botKarte(S) {
    var a = S.labor.angebot, best = 0, bw = -1;
    for (var i = 0; i < a.length; i++) { var w = (LGEW[a[i].a] || 0.3) * a[i].u; if (w > bw) { bw = w; best = i; } }
    return best;
  }
  var WGEW = { w_schaden: 1, w_panzer: 0.9, w_beute: 1, w_kristall: 0.9, w_start: 0.4, w_tempo: 0.8, w_repar: 0.7,
    f_krit: 3, f_multi: 2.5, f_schild: 2.5, f_stoss: 1.2, f_schock: 1.5, f_zins: 3, f_fund: 1.5, f_sprung: 2, f_drohne: 1.4 };
  function botWerft(S, nurSchaden) {
    for (var runde = 0; runde < 500; runde++) {
      var best = null, bs = Infinity, bc = 0;
      for (var i = 0; i < WERFT.length; i++) {
        var d = WERFT[i], s = S.werft[d.id] || 0;
        if (s >= maxVon(S, d)) continue;
        var g = nurSchaden ? (d.id === 'w_schaden' || d.id === 'w_panzer' ? 1 : 0) : WGEW[d.id];
        if (!g) continue;
        var c = kosten(d, s);
        if (c / g < bs) { bs = c / g; best = d; bc = c; }
      }
      if (!nurSchaden && S.rekord >= KLASSE_AB && (S.klasse || 0) < KLASSE_MAX) { c = klassePreis(S.klasse || 0); if (c / 3 < bs) { bs = c / 3; best = 'klasse'; bc = c; } }
      if (!nurSchaden && S.rekord >= LAB_AB) { c = laborPreis(S.labor.n); if (c / 3 < bs) { bs = c / 3; best = 'labor'; bc = c; } }
      if (!best || S.kristalle < bc) return;
      if (best === 'klasse') klasseKaufen(S);
      else if (best === 'labor') { if (forschen(S)) laborNehmen(S, botKarte(S)); else return; }
      else werftKaufen(S, best.id, null);
    }
  }
  // 🧑 Menschen-Spieler (17.12.2026, sein Wunsch: „nachrechnen, dass man Stunden als Mensch und nicht als Automat zocken kann“):
  // Kein Auto-Kauf. Schaut nur alle paar Sekunden in den Laden und tippt dann ein paar Mal – meistens auf den 💡 besten Kauf,
  // sonst auf das Günstigste in irgendeiner Werkstatt. Fängt nicht jeden Kometen. In der Werft kauft er quer durch,
  // große Sachen (Station ausbauen, Freischalten) sofort, wenn das Geld reicht; im Labor nimmt er die seltenste Karte.
  function menschBlick(S, L, R, tipps) {
    for (var n = 0; n < tipps; n++) {
      var b = besteWahl(S, L, 'klug'), d = null;
      if (b && L.energie >= b.c && R() < 0.65) d = b.d;
      else {
        var wk = ['a', 's', 'e'][Math.floor(R() * 3)], bc = Infinity;
        for (var i = 0; i < UP.length; i++) {
          var u = UP[i], s = L.stufen[u.id] || 0;
          if (u.w !== wk || s >= maxVon(S, u) || !istFrei(S, u, L)) continue;
          var c = upKosten(S, u, s); if (c <= L.energie && c < bc) { bc = c; d = u; }
        }
        if (!d && b && L.energie >= b.c) d = b.d;
      }
      if (!d) return n;
      kaufen(S, L, d.id, 1, null);
    }
    return tipps;
  }
  function menschWerft(S, R) {
    for (var runde = 0; runde < 2000; runde++) {
      if (S.rekord >= KLASSE_AB && (S.klasse || 0) < KLASSE_MAX && S.kristalle >= klassePreis(S.klasse || 0)) { klasseKaufen(S); continue; }
      var Lb = S.labor;
      if (S.rekord >= LAB_AB && S.kristalle >= laborPreis(Lb.n) && R() < 0.5) {
        if (forschen(S)) {
          var a = Lb.angebot, best = 0;
          for (var j = 1; j < a.length; j++) if (a[j].r > a[best].r || (a[j].r === a[best].r && (LGEW[a[j].a] || 0) > (LGEW[a[best].a] || 0))) best = j;
          laborNehmen(S, best); continue;
        }
      }
      var opt = [];
      for (var i = 0; i < WERFT.length; i++) {
        var d = WERFT[i], s = S.werft[d.id] || 0;
        if (d.id === 'f_auto' || s >= maxVon(S, d) || !WGEW[d.id]) continue;
        var c = kosten(d, s); if (c <= S.kristalle) opt.push({ d: d, c: c });
      }
      if (!opt.length) return;
      var frei = opt.filter(function (x) { return x.d.id.charAt(0) === 'f'; });
      var x = R();
      var wahl = frei.length && x < 0.6 ? frei[0] : x < 0.75 ? opt.reduce(function (m, y) { return y.c < m.c ? y : m; }) : opt[Math.floor(R() * opt.length)];
      werftKaufen(S, wahl.d.id, null);
    }
  }
  /** Viele Runden am Stück durchrechnen (ohne Bild): wie weit kommt man, wie lange dauert es? */
  function simKarriere(o) {
    o = o || {};
    var S = neuS(), aus = [], summe = 0, strat = o.strat || 'klug', mensch = strat === 'mensch', MR = mulberry(o.seed || 4242);
    var blickT = o.blick || 6, tipps = o.tipps || 5;
    sichereAuftraege(S);
    for (var r = 0; r < (o.runden || 20); r++) {
      var start = (o.sprung !== false && S.werft.f_sprung) ? Math.min(S.einst.sprung, sprungMax(S)) : 1;
      var L = neuerLauf(S, start, 1000 + r * 7919);
      // „Bereit?“-Pause wie im echten Spiel: erst in Ruhe einkaufen, dann geht's los
      if (mensch) { while (menschBlick(S, L, MR, 20) === 20) {} }
      else for (var nb = 0, fehl = 0; nb < 5000 && fehl < 40; nb++) { if (botKauf(S, L, strat)) fehl = 0; else fehl++; }
      L.laeuft = true;
      var t = 0, dt = 0.05, kt = 0, bt = blickT, maxT = o.maxZeit || 7200, ev = [];
      while (!L.tot && t < maxT) {
        schritt(S, L, dt, ev); ev.length = 0; t += dt; kt -= dt; bt -= dt;
        if (mensch) {
          if (bt <= 0) { bt = blickT * (0.6 + MR() * 0.8); menschBlick(S, L, MR, tipps); }
          if (kt <= 0) {
            kt = 0.5;
            if (S.werft.f_schock && L.hp < 0.45 * werte(S, L).hpMax && MR() < 0.3) schock(S, L, null);
            if (L.komet && MR() < 0.08) fangeKomet(S, L, null);
          }
        } else if (kt <= 0) {
          kt = 0.5;
          var n = 0; while (n++ < 60 && botKauf(S, L, strat)) {}
          if (S.werft.f_schock && L.hp < 0.5 * werte(S, L).hpMax) schock(S, L, null);
          if (L.komet && L.rng() < 0.03) fangeKomet(S, L, null);
        }
      }
      var k = laufEnde(S, L), auftr = 0;
      for (var i = 0; i < 3; i++) if (S.auftr.liste[i].fertig) { auftr += abholen(S, i); i = -1; }
      summe += t;
      erfPruefen(S, null);
      aus.push({ r: r + 1, start: start, welle: L.welle, rek: S.rekord, kl: S.klasse, lab: S.labor.n, min: Math.round(t / 6) / 10, summeMin: Math.round(summe / 60), krist: k, auftr: auftr, kges: S.gesamtKristalle, erf: S._eAnz, stufen: JSON.stringify(L.stufen) });
      if (mensch) menschWerft(S, MR); else botWerft(S, o.werftNurSchaden);
      if (o.bisMin && summe / 60 >= o.bisMin) break;
    }
    aus.werft = JSON.stringify(S.werft); aus.labor = JSON.stringify(S.labor.k); aus.erf = S._eAnz;
    return aus;
  }

  // ═════════════════════ Aussehen ═════════════════════
  var CSS = [
    '.st{position:absolute;inset:0;display:flex;flex-direction:column;background:#070b1d;color:#eef2ff;font:16px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}',
    '.st *{box-sizing:border-box}',
    '.st button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;margin:0}',
    '.st button:disabled{cursor:default}',
    '.st-kopf{display:flex;align-items:center;gap:6px;padding:6px 8px;background:#0d1433;border-bottom:1px solid #222d63;flex:0 0 auto}',
    '.st-k{min-height:44px;padding:0 11px;border-radius:12px;border:1px solid #34428a;background:#18224f;font-weight:700;font-size:15px;white-space:nowrap;flex:0 0 auto}',
    '.st-k:active{transform:scale(.97)}',
    '.st-k:disabled{opacity:.45}',
    '.st-welle{flex:1;min-width:0;text-align:center;line-height:1.15}',
    '.st-welle b{display:block;font-size:19px;white-space:nowrap}',
    '.st-welle span{display:block;font-size:12.5px;color:#9aa6d8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.st-werte{display:flex;align-items:center;gap:6px;padding:6px 8px;flex:0 0 auto;background:#0b1130}',
    '.st-hp{position:relative;flex:1;min-width:80px;height:30px;border-radius:15px;background:#2a1530;overflow:hidden;border:1px solid #4a2a55}',
    '.st-hp i{position:absolute;left:0;top:0;bottom:0;width:100%;background:linear-gradient(90deg,#2fd27a,#7ef0a8)}',
    '.st-hp.st-gelb i.st-hb{background:linear-gradient(90deg,#e0b020,#ffd84d)}',
    '.st-hp.st-rot i.st-hb{background:linear-gradient(90deg,#d8344a,#ff6a7a)}',
    '.st-hp i.st-sb{background:rgba(90,170,255,.6);width:0}',
    '.st-hp span{position:relative;display:block;text-align:center;font-weight:800;font-size:14.5px;line-height:28px;text-shadow:0 1px 2px #000;white-space:nowrap}',
    '.st-geld{padding:0 10px;height:30px;border-radius:15px;background:#18224f;border:1px solid #34428a;display:flex;align-items:center;gap:4px;font-size:15px;white-space:nowrap;flex:0 0 auto}',
    '.st-geld b{font-weight:800}',
    '.st-kr b{color:#8ff3ff}',
    '.st-haupt{flex:1;min-height:0;display:flex;flex-direction:column}',
    '.st-feld{position:relative;flex:1 1 auto;min-height:170px;overflow:hidden;touch-action:none}',
    '.st-feld canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block}',
    '.st-laden{flex:0 0 auto;height:clamp(220px,42%,370px);display:flex;flex-direction:column;background:#0d1433;border-top:1px solid #222d63}',
    '.st-quer .st-haupt{flex-direction:row}',
    '.st-quer .st-laden{height:auto;width:clamp(360px,44%,460px);border-top:0;border-left:1px solid #222d63}',
    '.st-tabs{display:flex;gap:5px;padding:7px 8px 6px;flex:0 0 auto}',
    '.st-tab{flex:1;min-width:0;min-height:50px;border-radius:12px;border:2px solid transparent;background:#18224f;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;line-height:1.1;position:relative;padding:2px}',
    '.st-tab b{font-size:19px;font-weight:400}',
    '.st-tab span{font-weight:800;font-size:13.5px;white-space:nowrap}',
    '.st-tab:not(.st-an){opacity:.72}',
    '.st-ta.st-an{border-color:#ff6b6b;background:#3a1730}',
    '.st-ts.st-an{border-color:#4dabff;background:#14285a}',
    '.st-te.st-an{border-color:#ffc940;background:#3a2e12}',
    '.st-tq.st-an{border-color:#c58cff;background:#2c1a4a}',
    '.st-punkt{position:absolute;top:-5px;right:-3px;min-width:22px;height:22px;border-radius:11px;background:#ff4b6b;color:#fff;font-weight:800;font-size:13px;line-height:22px;padding:0 6px;box-shadow:0 0 0 2px #0d1433}',
    '.st-liste{flex:1;min-height:0;overflow-y:auto;padding:2px 8px 10px;display:flex;flex-direction:column;gap:6px;overscroll-behavior:contain}',
    '.st-up{display:flex;align-items:center;gap:9px;width:100%;min-height:62px;padding:8px 9px;border-radius:14px;border:1px solid #2f3c7e;background:#151e48;text-align:left;flex:0 0 auto}',
    '.st-up:active{transform:scale(.985)}',
    '.st-up{position:relative}',
    '.st-start3d .st-kopf,.st-start3d .st-werte,.st-start3d .st-laden,.st-start3d .st-feld>:not(.st-3d){visibility:hidden}',
    '.st-start3d .st-feld{position:absolute;left:0;top:0;width:100%;height:100%;z-index:1}',   /* .st-haupt hat keine eigene Lage: also ganz .st füllen (auch eingebettet nie übers Fenster hinaus) */
    '.st-start3d .st-ov{visibility:hidden}',   /* der 3D-Startbildschirm ist in der Mitte durchsichtig: das Willkommen darunter erst nach „Spielen“ zeigen */
    '.st-bk{display:none;position:absolute;top:-5px;right:12px;padding:1px 8px;border-radius:9px;background:#ffcf4a;color:#3a2600;font-size:12px;font-weight:800;line-height:17px;box-shadow:0 2px 0 #b8860b;pointer-events:none}',
    '.st-up.st-best{border-color:#ffcf4a;box-shadow:inset 0 0 0 1px #ffcf4a66}',
    '.st-up.st-best .st-bk{display:block}',
    '.st-tab.st-hatbest::after{content:"💡";position:absolute;top:-6px;left:-2px;font-size:14px}',
    '.st-auto{display:flex;align-items:center;gap:8px;width:100%;min-height:46px;padding:6px 12px;border-radius:12px;border:2px dashed #3b4a8f;background:#111a42;color:#cfd8ff;font-weight:700;font-size:15px;flex:0 0 auto;text-align:left}',
    '.st-auto b{color:#ff8a8a}',
    '.st-auto.st-an{border-style:solid;border-color:#3ad07a;background:#10301f}',
    '.st-auto.st-an b{color:#7ef0a8}',
    '.st-auto span{margin-left:auto;font-size:12.5px;font-weight:600;color:#9aa6d8;text-align:right}',
    '.st-erf{display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:12px;background:#141c44;border:1px solid #26306a;flex:0 0 auto}',
    '.st-erf>b{font-size:22px;font-weight:400;width:30px;text-align:center}',
    '.st-erf>div{flex:1;min-width:0}',
    '.st-erf>div>span{display:block;font-size:14px;font-weight:700}',
    '.st-ebar{height:8px;border-radius:4px;background:#0b1130;margin-top:4px;overflow:hidden}',
    '.st-ebar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffcf4a,#ff9a3a)}',
    '.st-erf small{display:block;font-size:12px;color:#9aa6d8;margin-top:2px}',
    '.st-medal{display:flex;gap:3px;flex:0 0 auto}',
    '.st-medal i{width:13px;height:13px;border-radius:50%;background:#2a3366;box-shadow:inset 0 1px 2px rgba(0,0,0,.5)}',
    '.st-klasse{display:block;width:100%;padding:10px 12px;border-radius:14px;border:2px solid #ffcf4a;background:linear-gradient(180deg,#3a2c08,#221a06);color:#fff3c4;text-align:left;flex:0 0 auto}',
    '.st-klasse b{display:block;font-size:16.5px}',
    '.st-klasse span{display:block;font-size:13px;color:#e8d79a;margin:2px 0 7px;line-height:1.35}',
    '.st-klasse i{display:inline-block;font-style:normal;font-weight:800;padding:6px 14px;border-radius:10px;background:#5a4a1a;color:#ffe9a0}',
    '.st-klasse.st-kann i{background:linear-gradient(180deg,#38c8e8,#1d93b8);color:#fff}',
    '.st-lkopf{padding:6px 4px 2px;flex:0 0 auto}',
    '.st-lkopf b{display:block;font-size:18px}',
    '.st-lkopf span{display:block;font-size:13.5px;color:#9aa6d8}',
    '.st-karten{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;flex:0 0 auto;padding-top:2px}',
    '.st-karten.st-k4{grid-template-columns:repeat(2,1fr)}',
    '@media (min-width:700px){.st-karten.st-k4{grid-template-columns:repeat(4,1fr)}}',
    '.st-karten.st-k2{grid-template-columns:repeat(2,1fr)}.st-karten.st-k1{grid-template-columns:1fr}',
    '.st-karte{display:flex;flex-direction:column;align-items:center;gap:3px;padding:10px 5px 9px;min-width:0;border-radius:16px;border:3px solid var(--rf);background:radial-gradient(120% 90% at 50% 0%,#28327a,#111843);color:#eef2ff;box-shadow:0 0 14px -3px var(--rf);text-align:center;animation:st-kein .35s ease-out both}',
    '.st-karte:nth-child(2){animation-delay:.08s}.st-karte:nth-child(3){animation-delay:.16s}.st-karte:nth-child(4){animation-delay:.24s}',
    '@keyframes st-kein{from{transform:translateY(14px) scale(.9);opacity:0}to{transform:none;opacity:1}}',
    '.st-karte:active{transform:scale(.97)}',
    '.st-karte{position:relative;overflow:hidden}',
    '.st-karte::after{content:"";position:absolute;top:-20%;bottom:-20%;left:-70%;width:45%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.32),transparent);transform:skewX(-15deg);animation:st-glanz 1.1s .4s ease-out both;pointer-events:none}',
    '.st-karte:nth-child(2)::after{animation-delay:.55s}.st-karte:nth-child(3)::after{animation-delay:.7s}.st-karte:nth-child(4)::after{animation-delay:.85s}',
    '@keyframes st-glanz{from{left:-70%}to{left:140%}}',
    '.st-karte i{font-style:normal;font-size:12px;font-weight:800;color:var(--rf);letter-spacing:.5px}',
    '.st-karte b{font-size:34px;font-weight:400;line-height:1.15}',
    '.st-karte span{font-weight:800;font-size:15px;line-height:1.2}',
    '.st-karte em{font-style:normal;font-size:13.5px;color:#cfe0ff;min-height:34px;line-height:1.25}',
    '.st-karte u{text-decoration:none;margin-top:4px;padding:6px 18px;border-radius:10px;background:var(--rf);color:#0b1130;font-weight:800}',
    '.st-neu{display:block;width:100%;min-height:46px;border-radius:12px;border:2px solid #4ad6ff;background:#10264a;color:#cfefff;font-weight:800;font-size:16px;flex:0 0 auto}',
    '.st .st-gross.st-nicht{background:#2a3366;box-shadow:0 3px 0 #1a2150;color:#b8c2ee}',
    '.st-forsch{flex:0 0 auto}',
    '.st-meine{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;flex:0 0 auto}',
    '.st-meine div{display:grid;grid-template-columns:auto 1fr;column-gap:7px;align-items:center;padding:6px 8px;border-radius:10px;background:#141c44;border:1px solid #26306a;min-width:0}',
    '.st-meine b{grid-row:span 2;font-size:21px;font-weight:400}',
    '.st-meine span{font-weight:700;font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.st-meine em{font-style:normal;font-size:12.5px;color:#7ef0a8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.st-tl.st-an{border-color:#c07cff;background:#2a1a4a}',
    '.st-sym{font-size:25px;width:34px;text-align:center;flex:0 0 auto}',
    '.st-ut{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}',
    '.st-ut b{font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.st-ut small{font-weight:600;color:#9aa6d8;font-size:13px;margin-left:5px}',
    '.st-uw{font-size:14.5px;color:#cfd7ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.st-uw em{font-style:normal;color:#7ef0a8;font-weight:800}',
    '.st-ux{font-size:12.5px;color:#8f9bcc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.st-preis{position:relative;flex:0 0 auto;min-width:84px;max-width:44%;height:44px;padding:0 8px;border-radius:11px;background:#2a3363;overflow:hidden;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;white-space:nowrap}',
    '.st-fill{position:absolute;left:0;top:0;bottom:0;width:0;background:rgba(255,255,255,.13)}',
    '.st-preis span{position:relative}',
    '.st-up.st-kann .st-preis{background:linear-gradient(180deg,#3ad07a,#22a35a);color:#fff;box-shadow:0 2px 0 #157a40}',
    '.st-up.st-kann.st-kr .st-preis{background:linear-gradient(180deg,#38c8e8,#1d93b8);box-shadow:0 2px 0 #12607a}',
    '.st-up.st-max .st-preis{background:#16314a;color:#7ef0a8}',
    '.st-up.st-zu{opacity:.6;border-style:dashed}',
    '.st-up.st-blink{animation:st-blink .35s}',
    /* 18.12.2026 Idle-Laden: Kacheln im Raster + Leiste 1× / 10× / Max */
    '.st-mrow{display:flex;align-items:center;gap:6px;flex:0 0 auto;padding:2px 0 1px}',
    '.st-mrow>span{font-size:13.5px;font-weight:700;color:#9aa6d8;margin-right:1px}',
    '.st-mk{min-height:40px;min-width:50px;padding:0 12px;border-radius:12px;border:1px solid #34428a;background:#18224f;font-weight:800;font-size:15px;flex:0 0 auto}',
    '.st-mk:active{transform:scale(.96)}',
    '.st-mk.st-an{background:#2b6be0;border-color:#5b95ff;color:#fff}',
    '.st-mk.st-mauto{margin-left:auto;font-size:14px;padding:0 10px}',
    '.st-mk.st-mauto.st-an{background:#10301f;border-color:#3ad07a;color:#7ef0a8}',
    '.st-gitter{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px 7px;flex:0 0 auto;padding-top:4px}',
    '.st-up.st-ka{flex-direction:column;align-items:stretch;gap:2px;min-height:0;padding:8px 8px 7px;border-radius:15px;background:linear-gradient(180deg,#1a2458,#131b45)}',
    '.st-kk{display:flex;align-items:center;gap:6px;min-height:34px}',
    '.st-ka .st-sym{font-size:22px;width:28px;flex:0 0 auto}',
    '.st-kn{display:flex;flex-direction:column;min-width:0;flex:1}',
    '.st-kk b{font-size:14.5px;line-height:1.12;overflow-wrap:break-word}',
    '.st-kst{font-size:12px;color:#8f9bcc;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.25}',
    '.st-ka .st-uw{display:flex;flex-direction:column;white-space:normal;line-height:1.2;min-height:33px;margin-top:2px}',
    '.st-ka .st-uw i{font-style:normal;font-weight:800;font-size:15px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.st-ka .st-uw em{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.st-ka.st-zu .st-uw{font-size:12.5px;color:#9aa6d8;line-height:1.3}',
    '.st-ka .st-preis{max-width:none;width:100%;min-width:0;height:36px;margin-top:3px;font-size:14.5px}',
    '.st-ka .st-bk{top:-8px;right:8px;font-size:11.5px}',
    '.st-ston{position:absolute;right:10px;bottom:10px;min-height:40px;padding:0 11px;border-radius:20px;border:1px solid rgba(130,160,255,.45);background:rgba(16,24,64,.62);color:#dfe6ff;font-weight:700;font-size:13.5px;z-index:5;opacity:.85}',
    '.st-ston[hidden]{display:none}',
    '.st-ston.st-aus{opacity:.62;color:#9aa6d8}',
    '.st-mitschock .st-ston{bottom:92px}',
    '.st-mitston .st-funk{right:112px}',
    '@keyframes st-blink{0%{background:#2f6a52}100%{background:#151e48}}',
    '.st-q{display:block;width:100%;padding:10px 12px;border-radius:14px;border:1px solid #3b2d6a;background:#1a1740;text-align:left;flex:0 0 auto}',
    '.st-q b{display:block;font-size:16px;margin-bottom:6px}',
    '.st-qbar{position:relative;height:22px;border-radius:11px;background:#2a2560;overflow:hidden}',
    '.st-qbar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#8a5cff,#c58cff)}',
    '.st-qbar span{position:relative;display:block;text-align:center;font-size:13.5px;font-weight:700;line-height:22px}',
    '.st-qlohn{margin-top:6px;font-size:14px;color:#cfd7ff}',
    '.st-q.st-fertig{border-color:#3fd07a;background:#14322a}',
    '.st-q.st-fertig .st-qlohn{display:block;width:100%;min-height:46px;border-radius:12px;background:linear-gradient(180deg,#3ad07a,#22a35a);box-shadow:0 2px 0 #157a40;color:#fff;font-weight:800;font-size:16.5px;text-align:center;line-height:46px}',
    '.st-qinfo{font-size:13.5px;color:#9aa6d8;padding:2px 4px 4px;line-height:1.4}',
    '.st-ov{position:absolute;inset:0;z-index:20;background:rgba(4,7,20,.82);display:flex;align-items:center;justify-content:center;padding:12px}',
    '.st-ov[hidden]{display:none}',
    '.st-box{width:100%;max-width:540px;max-height:100%;overflow-y:auto;background:#121a44;border:1px solid #34428a;border-radius:18px;padding:18px 18px 16px;box-shadow:0 10px 40px rgba(0,0,0,.5)}',
    '.st-box h2{margin:0 0 10px;font-size:22px;line-height:1.25}',
    '.st-box h3{margin:14px 0 6px;font-size:17px;color:#bcd0ff}',
    '.st-box p{margin:0 0 10px;font-size:16px;line-height:1.45;color:#dfe5ff}',
    '.st-box ul{margin:0 0 10px;padding-left:20px}',
    '.st-box li{margin:0 0 7px;font-size:16px;line-height:1.4;color:#dfe5ff}',
    '.st .st-gross{display:block;width:100%;min-height:54px;border-radius:14px;border:0;background:linear-gradient(180deg,#3ad07a,#22a35a);box-shadow:0 3px 0 #157a40;color:#fff;font-weight:800;font-size:18px;margin-top:10px;padding:0 12px}',
    '.st .st-zweit{display:block;width:100%;min-height:50px;border-radius:14px;border:1px solid #3a4890;background:#1b2552;font-weight:700;font-size:16.5px;margin-top:8px;padding:0 12px}',
    '.st-chips{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 6px}',
    '.st-chip{min-height:44px;padding:0 14px;border-radius:22px;border:1px solid #3a4890;background:#1b2552;font-weight:700;font-size:15.5px}',
    '.st-chip.st-an{background:#2b6be0;border-color:#5b95ff}',
    '.st-zeile{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid #26326e;font-size:16px}',
    '.st-zeile .st-chip{flex:0 0 auto}',
    '.st-klein{font-size:14px;color:#9aa6d8}',
    '.st-banner{position:absolute;left:50%;top:10px;transform:translateX(-50%);padding:8px 16px;border-radius:14px;background:rgba(16,24,64,.9);border:1px solid #3a4a9a;font-weight:800;font-size:16px;opacity:0;transition:opacity .3s;pointer-events:none;white-space:nowrap;max-width:94%;overflow:hidden;text-overflow:ellipsis;z-index:5}',
    '.st-banner.st-zeig{opacity:1}',
    '.st-funk{position:absolute;left:8px;right:8px;bottom:8px;display:flex;gap:8px;align-items:center;padding:8px 8px 8px 12px;border-radius:14px;background:rgba(14,40,30,.94);border:1px solid #3fae6a;font-size:15px;line-height:1.35;z-index:6}',
    '.st-funk[hidden]{display:none}',
    '.st-funk span{flex:1}',
    '.st-funk button{flex:0 0 auto;width:42px;height:42px;border-radius:12px;border:1px solid #3fae6a;background:#163a2a;font-size:17px}',
    '.st-mitschock .st-funk{right:92px}',
    '.st-schock{position:absolute;right:10px;bottom:10px;width:74px;height:74px;border-radius:50%;border:2px solid #ff9b5c;background:radial-gradient(#5a2a1a,#2a120c);display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800;font-size:13px;z-index:6;line-height:1.05}',
    '.st-schock[hidden]{display:none}',
    '.st-schock b{font-size:26px;font-weight:400}',
    '.st-schock.st-lade{opacity:.55;border-color:#6a4a3a}',
    '.st-mitte{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(88%,360px);text-align:center;padding:16px;border-radius:18px;background:rgba(12,18,50,.92);border:1px solid #3a4a9a;z-index:7;max-height:96%;overflow-y:auto}',
    '.st-mitte[hidden]{display:none}',
    '.st-mit3d .st-mitte{top:auto;bottom:10px;transform:translateX(-50%);max-height:calc(100% - 20px)}',   /* 3D: unten, damit die Station darüber zu sehen bleibt */
    '.st-mitte h3{margin:0 0 6px;font-size:20px}',
    '.st-mitte p{margin:0 0 4px;font-size:15.5px;line-height:1.4;color:#dfe5ff}',
    '.st-mitte .st-gross{margin-top:10px}',
    '.st-werft{position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;background:#0a1030}',
    '.st-wpanel{flex:1;min-height:0;display:flex;flex-direction:column}',
    '.st-dock{display:none}',
    '.st-werft3d .st-kopf,.st-werft3d .st-werte,.st-werft3d .st-laden,.st-werft3d .st-feld>:not(.st-3d){visibility:hidden}',
    '.st-werft3d .st-feld{position:absolute;left:0;top:0;width:100%;height:100%;z-index:1}',
    '.st-werft3d .st-werft{background:radial-gradient(120% 60% at 50% 18%,rgba(60,120,255,.10),rgba(7,11,29,0) 60%)}',
    '.st-werft3d .st-wkopf{background:linear-gradient(180deg,rgba(13,20,51,.92),rgba(13,20,51,.55));border-bottom:1px solid rgba(120,160,255,.18);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}',
    '.st-werft3d .st-dock{display:flex;flex:0 0 auto;height:clamp(150px,31vh,290px);align-items:flex-end;justify-content:center;padding-bottom:8px;pointer-events:none}',
    '.st-dock span{display:inline-flex;align-items:center;gap:6px;padding:5px 13px;border-radius:999px;background:rgba(8,14,40,.72);border:1px solid rgba(255,207,74,.55);color:#ffe9a0;font-weight:800;font-size:14px;box-shadow:0 0 18px -4px rgba(255,207,74,.6)}',
    '.st-werft3d .st-wpanel{background:linear-gradient(180deg,rgba(16,24,66,.93),rgba(9,14,40,.97) 120px);border-top:1px solid rgba(140,180,255,.35);border-radius:20px 20px 0 0;box-shadow:0 -10px 30px -10px rgba(80,140,255,.45);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}',
    '.st-werft3d .st-wfuss{background:transparent}',
    '.st-werft3d .st-feld>.st-banner{visibility:visible;top:78px;white-space:normal;text-align:center;width:max-content;max-width:90%;background:rgba(16,24,64,.82);border-color:rgba(255,207,74,.6)}',
    '.st-quer.st-werft3d .st-feld>.st-banner{left:calc((100% - 560px) / 2);max-width:calc(100% - 600px)}',
    '.st-ziel{margin:8px 0 2px;padding:8px 10px;border-radius:12px;background:linear-gradient(180deg,rgba(255,207,74,.16),rgba(255,207,74,.06));border:1px solid rgba(255,207,74,.45);color:#fff0c0;font-size:15px;line-height:1.35}',
    '.st-klasse .st-ksicht{display:block;margin:-3px 0 8px;font-size:13px;color:#fff0b8;font-weight:700}',
    /* breites Fenster: Station links groß, Werft rechts */
    '.st-quer.st-werft3d .st-werft{display:grid;grid-template-columns:1fr minmax(400px,560px);grid-template-rows:auto 1fr}',
    '.st-quer.st-werft3d .st-wkopf{grid-column:1/3}',
    '.st-quer.st-werft3d .st-dock{height:auto;grid-column:1;grid-row:2;padding-bottom:22px}',
    '.st-quer.st-werft3d .st-wpanel{grid-column:2;grid-row:2;border-radius:20px 0 0 0;border-top:0;border-left:1px solid rgba(140,180,255,.35)}',
    '.st-werft[hidden]{display:none}',
    '.st-wkopf{display:flex;align-items:center;gap:10px;padding:10px 12px;background:#0d1433;border-bottom:1px solid #222d63;flex:0 0 auto}',
    '.st-wkopf div{flex:1;min-width:0}',
    '.st-wkopf b{display:block;font-size:19px}',
    '.st-wkopf span{display:block;font-size:13.5px;color:#9aa6d8}',
    '.st-wfuss{flex:0 0 auto;padding:6px 10px 10px;background:#0d1433;border-top:1px solid #222d63}',
    '.st-wfuss .st-gross{margin-top:4px}',
    '.st-wfuss .st-klein{margin:2px 2px 0}',
    '.st-wliste{max-width:720px;width:100%;margin:0 auto}',
    '.st-wliste .st-uw{white-space:normal;line-height:1.3}',
    '.st-werft .st-tabs{max-width:720px;width:100%;margin:0 auto}',
    /* 17.12.2026: echtes 3D – das 3D-Bild liegt unten, die flache Leinwand darüber zeigt nur noch Zahlen und Balken */
    '.st-feld canvas.st-3d{z-index:0;touch-action:none;cursor:grab}',
    '.st-feld canvas.st-3d:active{cursor:grabbing}',
    '.st-mit3d .st-feld canvas[data-r="cv"]{pointer-events:none;z-index:1}',
    '.st-blick{position:absolute;left:10px;bottom:10px;min-height:44px;padding:0 12px;border-radius:22px;border:1px solid #4a5aa8;background:rgba(16,24,64,.85);font-weight:700;font-size:14.5px;z-index:6}',
    '.st-blick[hidden]{display:none}',
    '.st-wahl{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:7px;margin:6px 0 10px}',
    '.st-sek{position:relative;min-height:64px;padding:8px 9px;border-radius:14px;border:2px solid transparent;text-align:left;display:flex;flex-direction:column;justify-content:center;gap:2px;line-height:1.15;color:#fff;box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)}',
    '.st-sek b{font-size:15px;padding-right:13px;overflow-wrap:break-word}',
    '@media (max-width:420px){.st-sek b{font-size:13.5px;letter-spacing:-.2px}}',
    '.st-sek span{font-size:12.5px;opacity:.85}',
    '.st-sek i{position:absolute;right:7px;top:6px;font-style:normal;font-size:13px}',
    '.st-sek.st-an{border-color:#fff;box-shadow:0 0 0 2px rgba(255,255,255,.35),0 0 18px rgba(140,200,255,.45)}',
    '.st-zahl{display:flex;align-items:center;gap:6px;margin:6px 0 4px}',
    '.st-zahl button{flex:0 0 auto;min-width:54px;min-height:50px;border-radius:14px;border:1px solid #3a4890;background:#1b2552;font-weight:800;font-size:17px}',
    '.st-zahl b{flex:1;text-align:center;font-size:22px;white-space:nowrap}',
    '.st-hinweis{padding:9px 11px;border-radius:12px;background:#2a2142;border:1px solid #6a4aa8;font-size:14.5px;line-height:1.4;margin:6px 0}',
    '.st-ruhig{padding:9px 11px;border-radius:12px;background:#13304a;border:1px solid #3a7ab8;font-size:14.5px;line-height:1.4;margin:0 0 10px}',
    '.st-alt{display:block;width:100%;text-align:left;padding:10px 12px;border-radius:14px;border:1px solid #3a4890;background:#1b2552;margin-top:8px}',
    '.st-alt b{display:block;font-size:16px}',
    '.st-alt span{display:block;font-size:13.5px;color:#9aa6d8;margin-top:2px}',
    '@media (max-height:540px){.st-k{min-height:38px}.st-kopf{padding:4px 8px}.st-werte{padding:4px 8px}.st-hp,.st-geld{height:28px}.st-hp span{line-height:26px}.st-tab{min-height:42px}.st-tab b{font-size:16px}.st-up{min-height:54px;padding:5px 8px}.st-preis{height:40px}.st-welle span{display:none}}',
    '@media (max-width:380px){.st-k{padding:0 8px;font-size:14px}.st-welle b{font-size:17px}.st-geld{padding:0 7px;font-size:14px}.st-tab span{font-size:12.5px}.st-ux{display:none}}'
  ].join('\n');
  function stil() {
    if (document.getElementById('st-stil')) return;
    var s = document.createElement('style'); s.id = 'st-stil'; s.textContent = CSS;
    document.head.appendChild(s);
  }
  var HTML =
    '<div class="st-kopf">' +
      '<button type="button" class="st-k" data-a="mehr">☰ Más</button>' +
      '<div class="st-welle"><b data-r="welle">Guardia Estelar</b><span data-r="sektor"></span></div>' +
      '<button type="button" class="st-k" data-a="pause" data-r="pauseK">⏸ Pausa</button>' +
      '<button type="button" class="st-k" data-a="tempo" data-r="tempoK" title="Velocidad: 1×, 2× o 3× más rápido">⏩ 1×</button>' +
    '</div>' +
    '<div class="st-werte">' +
      '<div class="st-hp" data-r="hp" title="Vida de la estación (azul = escudo)"><i class="st-hb" data-r="hpBalken"></i><i class="st-sb" data-r="schildBalken"></i><span data-r="hpText">❤</span></div>' +
      '<div class="st-geld" title="Energía: con ella compras mejoras abajo">⚡ <b data-r="energie">0</b></div>' +
      '<div class="st-geld st-kr" title="Cristales de esta ronda: son tuyos para siempre y al final van al Astillero">💎 <b data-r="kristalle">0</b></div>' +
    '</div>' +
    '<div class="st-haupt">' +
      '<div class="st-feld" data-r="feld"><canvas data-r="cv"></canvas>' +
        '<div class="st-banner" data-r="banner"></div>' +
        '<div class="st-funk" data-r="funk" hidden><span data-r="funkText"></span><button type="button" data-a="funkZu" aria-label="Cerrar consejo">✕</button></div>' +
        '<button type="button" class="st-schock" data-a="schock" data-r="schockK" hidden title="Onda expansiva: lanza a todos los enemigos hacia atrás"><b>🌀</b><span data-r="schockText">Onda</span></button>' +
        '<button type="button" class="st-ston" data-a="ston" data-r="stonK" hidden title="Sonido de disparo sí o no – solo los disparos, los demás sonidos siguen">🔊 Disparos</button>' +
        '<button type="button" class="st-blick" data-a="blick" data-r="blickK" hidden title="Volver a la vista inicial (o toca dos veces)">⟲ Vista inicial</button>' +
        '<div class="st-mitte" data-r="mitte" hidden></div>' +
      '</div>' +
      '<div class="st-laden">' +
        '<div class="st-tabs">' +
          '<button type="button" class="st-tab st-ta" data-a="tab" data-w="a"><b>⚔️</b><span>Ataque</span></button>' +
          '<button type="button" class="st-tab st-ts" data-a="tab" data-w="s"><b>🛡️</b><span>Defensa</span></button>' +
          '<button type="button" class="st-tab st-te" data-a="tab" data-w="e"><b>💰</b><span>Ganancia</span></button>' +
          '<button type="button" class="st-tab st-tq" data-a="tab" data-w="q"><b>📜</b><span>Misiones</span><i class="st-punkt" data-r="qPunkt" hidden></i></button>' +
        '</div>' +
        '<div class="st-liste" data-r="liste"></div>' +
      '</div>' +
    '</div>' +
    '<div class="st-ov" data-r="ov" hidden></div>' +
    '<div class="st-werft" data-r="werft" hidden></div>';

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function formSvg(typ, gr) {
    var T = TYP[typ], n = { q: 4, p: 3, b: 5, s: 4, t: 6, boss: 8 }[typ], rot = { q: Math.PI / 4, p: 0, b: -Math.PI / 2, s: 0, t: 0, boss: Math.PI / 8 }[typ], pts = [];
    for (var i = 0; i < n; i++) { var a = rot + i * 2 * Math.PI / n; pts.push((Math.cos(a) * 8).toFixed(1) + ',' + (Math.sin(a) * 8).toFixed(1)); }
    return '<svg viewBox="-11 -11 22 22" width="' + (gr || 26) + '" height="' + (gr || 26) + '" style="vertical-align:middle"><polygon points="' + pts.join(' ') + '" fill="none" stroke="' + T.farbe + '" stroke-width="2"/></svg>';
  }

  // ═════════════════════ Das Spiel auf dem Bildschirm ═════════════════════
  function start(container, op) {
    var opts = op || {}, dead = false;
    var S = laden(), L = null, ev = [];
    sichereAuftraege(S);
    stil();
    var wurzel = document.createElement('div');
    wurzel.className = 'st';
    wurzel.innerHTML = HTML;
    container.appendChild(wurzel);
    var R = {};
    [].forEach.call(wurzel.querySelectorAll('[data-r]'), function (e) { R[e.getAttribute('data-r')] = e; });
    var cv = R.cv, ctx = cv.getContext('2d'), dpr = 1, cw = 0, ch = 0, bg = null, bgHue = -1;
    var tab = 'a', karten = [], wtab = 'a', uiT = 0, last = 0, raf = 0, uhr = 0, speicherT = 0;
    var teile = [], texte = [], ringe = [], bannerT = 0, funkT = 0, blitz = 0, winkelAnz = -Math.PI / 2, totT = 0, ovArt = '', bestaetigen = '', kritZahlT = 0;
    var rbo = null, w3 = null, cssW = 0, cssH = 0;

    // ── 3D-Bild (17.12.2026): an, wenn three.js da ist und es nicht abgeschaltet wurde; sonst flach wie früher ──
    function starte3D() {
      if (w3 || dead || S.einst.flach || !window.SternWelt3D || !window.THREE) return false;
      try {
        w3 = window.SternWelt3D.neu(R.feld, {
          TYP: TYP,
          tipp: function (cx, cy) { if (L && L.komet && !L.tot && w3 && w3.kometTreffer(cx, cy, L)) { fangeKomet(S, L, ev); verarbeiteEv(); ui(); speichernBald(); } },
          verloren: function () { stoppe3D(); banner('🖼️ La vista 3D falló un momento – ahora en vista sencilla', 3.5); }
        });
      } catch (e) { w3 = null; }
      wurzel.classList.toggle('st-mit3d', !!w3);
      if (w3) { cw = 0; cssW = cssH = 0; overlayVoll = true; groesse(); }
      return !!w3;
    }
    function stoppe3D() {
      if (!w3) return;
      try { w3.weg(); } catch (e) {}
      w3 = null; wurzel.classList.remove('st-mit3d'); R.blickK.hidden = true; cw = 0; groesse();
    }

    function laden() {
      try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.v === 1) return ergaenze(d); } catch (e) {}
      return neuS();
    }
    function speichern() {
      try {
        S.lauf = L && !L.tot ? laufDaten(L) : null;
        var kopie = {}; for (var k in S) if (k !== '_wv') kopie[k] = S[k];
        localStorage.setItem(KEY, JSON.stringify(kopie));
      } catch (e) {}
      speicherT = 0;
    }
    function speichernBald() { speicherT = 1.5; }

    // ── Töne (17.12.2026 neu: kräftiger, mit Laser-Schuss und echtem Knall; alles live erzeugt, abschaltbar) ──
    // Ein Mischpult mit Begrenzer davor, damit viele Explosionen auf einmal nie kratzen. Der Schuss-Ton ist extra abschaltbar.
    var ac = null, tonZ = {}, tonAus = null, rausch = null;
    function audio() {
      if (ac) return ac;
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ac = new AC();
      var komp = ac.createDynamicsCompressor();
      komp.threshold.value = -14; komp.knee.value = 10; komp.ratio.value = 6; komp.attack.value = 0.002; komp.release.value = 0.18;
      tonAus = ac.createGain(); tonAus.gain.value = 0.95; tonAus.connect(komp); komp.connect(ac.destination);
      var n = Math.floor(ac.sampleRate * 1.5), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      rausch = b;
      return ac;
    }
    function ton(art, stark) {
      if (!S.einst.ton || dead) return;
      if ((art === 'schuss' || art === 'krit') && S.einst.schussTon === false) return;
      var jetzt = Date.now(), min = { schuss: 70, krit: 90, boom: 45, au: 180, kauf: 50, schild: 140, warp: 120 }[art] || 0;
      if (tonZ[art] && jetzt - tonZ[art] < min) return;
      tonZ[art] = jetzt;
      try {
        if (!audio()) return;
        if (ac.state === 'suspended') ac.resume();
        if (art === 'nix') return;
        var t = ac.currentTime + 0.004, s = stark || 1;
        var osc = function (typ, f0, f1, dauer, vol, ab) {
          var o = ac.createOscillator(), g = ac.createGain();
          o.type = typ; o.frequency.setValueAtTime(f0, t + ab);
          if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + ab + dauer);
          g.gain.setValueAtTime(0.0001, t + ab);
          g.gain.exponentialRampToValueAtTime(vol, t + ab + 0.006);
          g.gain.exponentialRampToValueAtTime(0.0001, t + ab + dauer);
          o.connect(g); g.connect(tonAus); o.start(t + ab); o.stop(t + ab + dauer + 0.05);
        };
        var knall = function (dauer, vol, f0, f1, ab, art2) {
          var q = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
          q.buffer = rausch; q.loop = true; q.playbackRate.value = 0.8 + Math.random() * 0.4;
          f.type = art2 || 'lowpass'; f.frequency.setValueAtTime(f0, t + ab); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + ab + dauer); f.Q.value = 0.8;
          g.gain.setValueAtTime(0.0001, t + ab); g.gain.exponentialRampToValueAtTime(vol, t + ab + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + ab + dauer);
          q.connect(f); f.connect(g); g.connect(tonAus); q.start(t + ab, Math.random() * 0.5); q.stop(t + ab + dauer + 0.05);
        };
        var p = 0.92 + Math.random() * 0.16;
        switch (art) {
          case 'schuss': osc('square', 1650 * p, 240 * p, 0.075, 0.03, 0); osc('sine', 980 * p, 170 * p, 0.1, 0.07, 0); break;
          case 'krit': osc('sawtooth', 2300 * p, 300, 0.11, 0.04, 0); osc('sine', 1320, 1980, 0.14, 0.06, 0.01); break;
          case 'boom': knall(0.32 * s, 0.32 * s, 2600, 160, 0); osc('sine', 150, 42, 0.24 * s, 0.32 * s, 0); break;
          case 'boomGross': knall(1.2, 0.55, 3200, 80, 0); osc('sine', 95, 28, 1.0, 0.6, 0); knall(0.7, 0.35, 900, 50, 0.14); osc('triangle', 60, 25, 0.8, 0.3, 0.05); break;
          case 'au': osc('sine', 120, 45, 0.24, 0.42, 0); knall(0.2, 0.22, 1600, 250, 0); break;
          case 'schild': osc('triangle', 520, 1500, 0.16, 0.09, 0); knall(0.12, 0.08, 6000, 2500, 0, 'highpass'); break;
          case 'kauf': osc('sine', 880, 0, 0.07, 0.11, 0); osc('sine', 1320, 0, 0.12, 0.1, 0.055); break;
          case 'welle': osc('triangle', 523, 0, 0.16, 0.12, 0); osc('triangle', 659, 0, 0.16, 0.12, 0.09); osc('triangle', 784, 0, 0.24, 0.12, 0.18); osc('sine', 1568, 0, 0.3, 0.05, 0.18); break;
          case 'alarm': osc('square', 440, 660, 0.35, 0.045, 0); osc('square', 660, 440, 0.35, 0.045, 0.38); osc('sine', 110, 0, 0.7, 0.15, 0); break;
          case 'sieg': [523, 659, 784, 1046].forEach(function (f, i) { osc('triangle', f, 0, i === 3 ? 0.45 : 0.16, 0.13, i * 0.1); osc('sine', f * 2, 0, 0.2, 0.04, i * 0.1); }); break;
          case 'tot': knall(2.2, 0.6, 2800, 40, 0); osc('sawtooth', 320, 35, 1.6, 0.12, 0); osc('sine', 70, 22, 1.8, 0.55, 0); break;
          case 'schock': osc('sine', 160, 35, 0.7, 0.5, 0); knall(0.8, 0.35, 400, 4000, 0, 'bandpass'); break;
          case 'komet': [1175, 1480, 1760, 2350].forEach(function (f, i) { osc('sine', f, 0, 0.18, 0.07, i * 0.05); }); break;
          case 'warp': osc('sine', 260, 900, 0.18, 0.05, 0); break;
        }
      } catch (e) {}
    }

    // ── Hilfen ──
    function setT(el, t) { if (el.textContent !== t) el.textContent = t; }
    function banner(t, dauer) { R.banner.textContent = t; R.banner.classList.add('st-zeig'); bannerT = dauer || 2.4; }
    function funk(t) { R.funkText.textContent = '📻 ' + t; R.funk.hidden = false; funkT = 10; }
    function W0() { return L ? werte(S, L) : grund(S); }
    function welleJetzt() { return L ? L.welle : 1; }

    // ── Runden ──
    function wochenende() { var d = new Date().getDay(); return d === 0 || d === 6; }
    function neueRunde(startW, wunsch) {
      vomStart = false;
      if (L && !L.tot) speichern();
      var grenze = S.werft.f_sprung ? sprungMax(S) : 1;
      var sw = wunsch ? Math.max(1, Math.min(9999, startW || 1)) : Math.min(startW || 1, grenze);
      L = neuerLauf(S, sw);
      // 🎯 Frei gewählte Welle jenseits des Sprungstarts: passende Energie ja, geschenkte Kristalle nein
      if (wunsch && sw > grenze) { L.wunsch = true; L.kristallLauf = 0; }
      L.wBonus = wochenende() ? 1.5 : 1;
      if (w3) w3.neuStation();
      teile = []; texte = []; ringe = []; totT = 0; blitz = 0;
      schliesseOv(); schliesseWerft();
      if (L.energie >= 5) { L.laeuft = false; zeigeMitte(); }
      else { L.laeuft = true; R.mitte.hidden = true; mitteVersatz(); }
      if (L.wBonus > 1) banner('🎉 Fin de semana: ¡50 % más cristales!', 3.5);
      speichern(); baueKarten(); ui();
    }
    function weiter() {
      if (!L || L.tot) return;
      vomStart = false;
      L.laeuft = true; L.pause = false; last = 0;
      R.mitte.hidden = true; mitteVersatz(); ui();
    }
    function pausiere() {
      if (!L || L.tot || !L.laeuft || L.pause) return;
      L.pause = true; speichern(); zeigeMitte(); ui();
    }
    function zeigeMitte() {
      var m = R.mitte, h = '';
      if (!L || L.tot) {
        h = '<h3>🚀 Guardia Estelar</h3>' + (S.rekord ? '<p>Tu récord: oleada ' + S.rekord + '</p>' : '<p>¡Defiende la estación todo lo que puedas!</p>') +
          '<button type="button" class="st-gross" data-a="neu">▶ Empezar nueva ronda</button>' +
          (S.runden ? '<button type="button" class="st-zweit" data-a="werft">🛠️ Astillero · 💎 ' + fmt(S.kristalle) + '</button>' : '') +
          '<button type="button" class="st-zweit" data-a="wahl">🎯 Elegir oleada</button>';
      } else if (L.pause) {
        h = '<h3>⏸ Pausa</h3><p>Puedes comprar con calma aquí abajo.</p><button type="button" class="st-gross" data-a="weiter">▶ Continuar</button>';
      } else if (!L.laeuft) {
        if (L.fortsetzen) h = '<h3>Tu ronda te espera</h3><p>Sigues en la oleada ' + L.welle + '.</p><button type="button" class="st-gross" data-a="weiter">▶ Seguir jugando</button>';
        else h = '<h3>¿Todo listo?</h3><p>Tienes ⚡ ' + fmt(L.energie) + ' para empezar. Primero compra algo abajo – y luego:</p>' +
          '<button type="button" class="st-gross" data-a="weiter">▶ Adelante' + (L.welle > 1 ? ' (oleada ' + L.welle + ')' : '') + '</button>' +
          (L.energie >= 20 ? '<button type="button" class="st-zweit" data-a="verteilen" title="El taller compra por ti mejoras adecuadas – una mezcla inteligente de ataque, defensa y ganancia.">🤖 Compra automática</button>' : '');
      } else { m.hidden = true; mitteVersatz(); return; }
      m.innerHTML = h; m.hidden = false;
      mitteVersatz();
    }
    /* 3D: Steht unten ein Fenster (Bereit?, Pause …), rückt die Station ins freie Stück darüber */
    function mitteVersatz() {
      if (!w3 || !w3.versatz || startBild || werftOffen()) return;
      var m = R.mitte, fh = R.feld.clientHeight;
      if (m.hidden || !fh) { w3.versatz(0, 0); return; }
      var frei = fh - m.offsetHeight - 20;
      w3.versatz(0, Math.max(0, Math.round(fh / 2 - Math.max(60, frei / 2))));
    }

    // ── Laden-Liste (Werkstätten + Aufträge) ──
    var erfEls = [];
    function baueKarten() {
      var h = '';
      karten = []; erfEls = [];
      [].forEach.call(wurzel.querySelectorAll('.st-laden .st-tab'), function (b) { b.classList.toggle('st-an', b.getAttribute('data-w') === tab); });
      if (tab === 'q') {
        h = '<div class="st-qinfo">Misiones extra – cada una da 💎 cristales. Al completar una, llega otra nueva.</div>';
        S.auftr.liste.forEach(function (q, i) {
          h += '<button type="button" class="st-q" data-a="abholen" data-i="' + i + '"><b></b><div class="st-qbar"><i></i><span></span></div><div class="st-qlohn"></div></button>';
        });
        // 🏆 Erfolge (5 Stufen je Erfolg, jede Stufe +2 % Kristalle für immer)
        h += '<div class="st-qinfo">🏆 <b>Logros</b> – cada nivel da +2 % 💎 para siempre <span data-e="bon"></span></div>';
        ERF.forEach(function (e) { h += '<div class="st-erf" data-e="' + e.id + '"><b>' + e.sym + '</b><div><span></span><div class="st-ebar"><i></i></div><small></small></div><span class="st-medal"><i></i><i></i><i></i><i></i><i></i></span></div>'; });
        R.liste.innerHTML = h;
        karten = [].slice.call(R.liste.querySelectorAll('.st-q'));
        karten.forEach(function (el) { el._sig = ''; });
        erfEls = [].slice.call(R.liste.querySelectorAll('.st-erf'));
        erfEls.forEach(function (el) { el._sig = ''; el._e = ERF.filter(function (e) { return e.id === el.getAttribute('data-e'); })[0]; });
        aktualisiereKarten();
        return;
      }
      // 18.12.2026 Knopf-Übersicht (sein Wunsch „pro Kategorie in eine Button-Übersicht, Idle-Style“): Kacheln im Raster,
      // oben die Wahl 1× / 10× / Max – antippen kauft sofort. Gesperrtes steht hinten (sichtbar, aber zu).
      var defs = UP.filter(function (d) { return d.w === tab; });
      defs.sort(function (a, b) { return (istFrei(S, a, L) ? 0 : 1) - (istFrei(S, b, L) ? 0 : 1); });
      var me = S.einst.menge;
      h += '<div class="st-mrow"><span>Comprar:</span>' +
        [[1, '1×', 'Un nivel por toque'], [10, '10×', 'Diez niveles por toque'], [0, 'Máx', 'Tantos niveles como te alcance la energía']].map(function (o) {
          return '<button type="button" class="st-mk' + (me === o[0] ? ' st-an' : '') + '" data-a="kmenge" data-v="' + o[0] + '" title="' + o[2] + '">' + o[1] + '</button>';
        }).join('') +
        (S.werft.f_auto ? '<button type="button" class="st-mk st-mauto' + (S.einst.auto ? ' st-an' : '') + '" data-a="auto" title="' + (S.einst.auto ? 'Compra automática activada: compra sola la 💡 mejor compra' : 'Compra automática: toca para activarla') + '">🤖 ' + (S.einst.auto ? 'Auto sí' : 'Auto no') + '</button>' : '') +
        '</div><div class="st-gitter">';
      defs.forEach(function (d) {
        h += '<button type="button" class="st-up st-ka" data-a="kauf" data-id="' + d.id + '" title="' + esc(d.text) + '"><span class="st-bk">💡 Mejor compra</span>' +
          '<span class="st-kk"><span class="st-sym">' + d.sym + '</span><span class="st-kn"><b>' + esc(d.name) + '</b><small class="st-kst"></small></span></span>' +
          '<span class="st-uw"></span>' +
          '<span class="st-preis"><i class="st-fill"></i><span></span></span></button>';
      });
      h += '</div>';
      R.liste.innerHTML = h;
      karten = [].slice.call(R.liste.querySelectorAll('.st-up'));
      karten.forEach(function (el) { el._sig = ''; el._d = UPI[el.getAttribute('data-id')]; el._small = el.querySelector('.st-kst'); el._uw = el.querySelector('.st-uw'); el._fill = el.querySelector('.st-fill'); el._preis = el.querySelector('.st-preis span'); });
      aktualisiereKarten();
    }
    function mengeKosten(d, s, en) {
      var m = S.einst.menge, n = 0, sum = 0, c;
      var bis = m === 1 ? 1 : m === 10 ? 10 : 1e6;
      var mx = maxVon(S, d);
      while (n < bis && s + n < mx) {
        c = upKosten(S, d, s + n);
        if (m === 0 && sum + c > en && n > 0) break;
        if (m === 0 && n > 2000) break;
        sum += c; n++;
      }
      return { n: n, sum: sum };
    }
    function aktualisiereKarten() {
      if (tab === 'q') {
        karten.forEach(function (el, i) {
          var q = S.auftr.liste[i]; if (!q) return;
          var sig = q.art + q.ziel + '|' + q.stand + '|' + q.fertig;
          if (el._sig === sig) return; el._sig = sig;
          el.classList.toggle('st-fertig', q.fertig);
          el.querySelector('b').textContent = (q.fertig ? '✅ ' : '📜 ') + auftragText(q);
          el.querySelector('.st-qbar i').style.width = Math.min(100, q.stand / q.ziel * 100) + '%';
          el.querySelector('.st-qbar span').textContent = fmt(q.stand) + ' / ' + fmt(q.ziel);
          el.querySelector('.st-qlohn').textContent = q.fertig ? '✓ Recoger: 💎 ' + fmt(q.lohn) : 'Premio: 💎 ' + fmt(q.lohn);
        });
        var bon = R.liste.querySelector('[data-e="bon"]');
        if (bon) setT(bon, S._eAnz ? '(ahora +' + (2 * S._eAnz) + ' %)' : '');
        erfEls.forEach(function (el) {
          var e = el._e, tt = S.erf[e.id] || 0, v = erfWert(S, L, e.id), sig = tt + '|' + Math.floor(v);
          if (el._sig === sig) return; el._sig = sig;
          var voll = tt >= e.ziel.length, z = voll ? e.ziel[e.ziel.length - 1] : e.ziel[tt];
          el.querySelector('div > span').textContent = e.text(z);
          el.querySelector('.st-ebar i').style.width = (voll ? 100 : Math.min(100, v / z * 100)) + '%';
          el.querySelector('small').textContent = voll ? '✓ ¡Los 5 niveles logrados!' : fmt(Math.floor(v)) + ' / ' + fmt(z) + ' · siguiente nivel: ' + ERF_STUFE[tt];
          [].forEach.call(el.querySelectorAll('.st-medal i'), function (m, i) { m.style.background = i < tt ? ERF_FARBE[i] : ''; });
        });
        return;
      }
      var W = W0(), w = welleJetzt(), st = L ? L.stufen : {}, en = L && !L.tot ? L.energie : 0;
      var bw = L && !L.tot ? besteWahl(S, L) : null, bestId = bw ? bw.d.id : '';
      [].forEach.call(wurzel.querySelectorAll('.st-laden .st-tab'), function (b) { var w2 = b.getAttribute('data-w'); b.classList.toggle('st-hatbest', !!bw && w2 === bw.d.w && w2 !== tab); });
      karten.forEach(function (el) {
        var d = el._d, s = st[d.id] || 0, fr = istFrei(S, d, L), istMax = s >= maxVon(S, d), cls, uw, preis, small, fill = 0;
        if (!fr) {
          cls = 'st-zu'; small = '🔒';
          if (d.frei && !(S.werft[d.frei] > 0)) { uw = 'En el 🛠️ Astillero'; preis = '💎 Astillero'; }
          else { uw = esc(d.text); preis = '🔒 desde la oleada ' + d.ab; }
        }
        else if (istMax) {
          cls = 'st-max'; small = 'Nivel ' + s; preis = '✓ Al máximo';
          uw = '<i>' + esc(d.zeig(W, w, st)) + '</i>';
        }
        else {
          var mk = mengeKosten(d, s, en), nach = {}, k;
          for (k in st) nach[k] = st[k];
          nach[d.id] = s + Math.max(1, mk.n);
          var W2 = rechne(nach, S.werft, S);
          small = 'Nivel ' + fmt(s) + (d.meil ? ' · 🏅 ' + meilNaechst(s) : '');
          var za = d.zeig(W, w, st), zb = d.zeig(W2, w, nach);
          while (za === zb && FEIN < 3) { FEIN++; za = d.zeig(W, w, st); zb = d.zeig(W2, w, nach); }   // nie „gleich“ – nichts ist voll
          FEIN = 0;
          uw = '<i>' + esc(za) + '</i><em>→ ' + esc(zb) + '</em>';
          var kann = L && !L.tot && en >= mk.sum;
          cls = kann ? 'st-kann' : 'st-nicht';
          preis = (mk.n > 1 ? fmt(mk.n) + '× ' : '') + '⚡ ' + fmt(mk.sum);
          fill = kann ? 0 : Math.min(100, en / mk.sum * 100);
          if (d.id === bestId) cls += ' st-best';
        }
        var sig = cls + '|' + small + '|' + uw + '|' + preis + '|' + Math.round(fill / 4);
        if (el._sig === sig) return;
        el._sig = sig;
        el.className = 'st-up st-ka ' + cls;
        setT(el._small, small);
        if (el._uw.innerHTML !== uw) el._uw.innerHTML = uw;
        setT(el._preis, preis);
        el._fill.style.width = fill + '%';
      });
    }
    function kaufKlick(el) {
      var d = UPI[el.getAttribute('data-id')];
      if (!d) return;
      if (!istFrei(S, d, L)) {
        if (d.frei && !(S.werft[d.frei] > 0)) banner('🔒 Esto se desbloquea en el 🛠️ Astillero con 💎');
        else banner('🔒 ' + d.name + ' se desbloquea en la oleada ' + d.ab);
        return;
      }
      if (!L || L.tot) { banner('Primero empieza una ronda ▶'); return; }
      var s = L.stufen[d.id] || 0;
      if (s >= maxVon(S, d)) { banner('✓ ' + d.name + ' ya está al máximo'); return; }
      var m = S.einst.menge, n = kaufen(S, L, d.id, m === 0 ? 1e6 : m, ev);
      if (!n) { banner('Aún no tienes suficiente ⚡ – te faltan ' + fmt(upKosten(S, d, s) - L.energie)); return; }
      ton('kauf');
      el.classList.remove('st-blink'); void el.offsetWidth; el.classList.add('st-blink');
      // 💥 Großeinkauf kracht: ab 10 Stufen auf einmal funkt es an der Station
      if (n >= 10) { if (w3) { try { w3.feier('kauf'); } catch (x) {} } else ringe.push({ r: 8, l: 0.6 }); texte.push({ x: 0, y: -14, t: '+' + fmt(n) + ' ' + d.sym, l: 1.6, f: '#7ef0a8' }); }
      if (!L.laeuft && !L.fortsetzen && !L.pause) zeigeMitte();
      verarbeiteEv(); speichernBald(); aktualisiereKarten(); ui();
    }

    // ── Overlays ──
    function oeffneOv(art, html) { ovArt = art; R.ov.innerHTML = '<div class="st-box">' + html + '</div>'; R.ov.hidden = false; }
    function schliesseOv() {
      var war = ovArt; ovArt = ''; R.ov.hidden = true; R.ov.innerHTML = ''; bestaetigen = '';
      if (war === 'willkommen') { S.willkommen = true; speichern(); if (!L) neueRunde(1); }
      if (war === 'ende' || war === 'mehr' || war === 'wahl' || war === 'vonvorn' || war === 'frueher') zeigeMitte();
    }
    function zeigeWillkommen() {
      oeffneOv('willkommen', '<h2>🚀 ¡Bienvenidos a la Guardia Estelar!</h2><ul>' +
        '<li>En el centro está tu <b>estación</b>. Su cañón apunta y dispara solo – no tienes que hacer nada.</li>' +
        (w3 ? '<li>👆 Desliza por la pantalla para girar la vista. Con dos dedos acercas la imagen.</li>' : '') +
        '<li>Cada enemigo vencido te da <b>⚡ energía</b>. Con ella compras mejoras abajo: ⚔️ Ataque, 🛡️ Defensa o 💰 Ganancia.</li>' +
        '<li>Tarde o temprano son demasiados – y la estación cae. No pasa nada: recibes <b>💎 cristales</b>. Son tuyos para siempre y en el 🛠️ Astillero te hacen cada vez más fuerte.</li>' +
        '<li>📜 Las misiones dan cristales extra. Si pasa un <b>☄️ cometa dorado</b>: ¡tócalo!</li>' +
        '<li>Comprar con cabeza te lleva más lejos y más rápido. El 📻 operador de radio te da un consejo de vez en cuando.</li></ul>' +
        '<button type="button" class="st-gross" data-a="ovzu">▶ ¡Vamos!</button>');
    }
    function zeigeHilfe() {
      var g = '';
      ['q', 'p', 'b', 's', 't', 'boss'].forEach(function (k) {
        var t = { q: 'nada especial', p: 'veloces, vuelan en zigzag', b: 'grandes y lentos, aguantan mucho', s: 'guardan distancia y disparan – 📡 Alcance ayuda', t: 'se parten en dos flechas', boss: 'cada 10 oleadas, traen 💎 cristales' }[k];
        g += '<li>' + formSvg(k) + ' <b>' + TYP[k].name + '</b> – ' + t + (TYP[k].ab > 1 && k !== 'boss' ? ' <span class="st-klein">(desde la oleada ' + TYP[k].ab + ')</span>' : '') + '</li>';
      });
      oeffneOv('hilfe', '<h2>❓ Cómo se juega Guardia Estelar</h2>' +
        '<p>La estación dispara sola. Tú solo decides en qué gastas tu <b>⚡ energía</b>:</p><ul>' +
        '<li><b>⚔️ Ataque</b> – daño, cadencia, alcance …</li><li><b>🛡️ Defensa</b> – blindaje, reparación, resistencia …</li>' +
        '<li><b>💰 Ganancia</b> – más energía. Si la compras pronto, luego rinde el doble.</li></ul>' +
        '<p>Cuando cae la estación, recibes <b>💎 cristales</b>. En el <b>🛠️ Astillero</b> te hacen más fuerte para siempre y desbloquean cosas nuevas – así llegas más lejos cada vez.</p>' +
        '<h3>Extras</h3><ul><li>📜 <b>Misiones</b>: tareas extra con premio de 💎.</li><li>☄️ <b>Cometa dorado</b>: ¡tócalo mientras cruza la pantalla!</li>' +
        '<li>⚡ <b>Tormenta de energía</b>: algunas oleadas dan el doble de energía.</li><li>🎉 <b>Fin de semana</b>: 50 % más cristales.</li>' +
        '<li>⏩ Arriba a la derecha puedes hacer que el juego vaya <b>2× o 3× más rápido</b>.</li></ul>' +
        '<h3>Los enemigos</h3><ul>' + g + '</ul>' +
        '<button type="button" class="st-gross" data-a="ovzu">✓ Entendido</button>');
    }
    function zeigeMehr() {
      var e = S.einst;
      function chip(a, wert, akt, text) { return '<button type="button" class="st-chip' + (akt ? ' st-an' : '') + '" data-a="' + a + '" data-v="' + wert + '">' + text + '</button>'; }
      var laeuft = L && !L.tot;
      oeffneOv('mehr', '<h2>☰ Más</h2>' +
        '<div class="st-klein">Velocidad del juego</div><div class="st-chips">' + chip('setTempo', 1, e.tempo === 1, '1× normal') + chip('setTempo', 2, e.tempo === 2, '2× más rápido') + chip('setTempo', 3, e.tempo === 3, '3× rapidísimo') + '</div>' +
        '<div class="st-klein">Comprar por toque</div><div class="st-chips">' + chip('setMenge', 1, e.menge === 1, '1 nivel') + chip('setMenge', 10, e.menge === 10, '10 niveles') + chip('setMenge', 0, e.menge === 0, 'Lo máximo') + '</div>' +
        '<div class="st-zeile"><span>📻 Consejos por radio</span>' + chip('setTipps', e.tipps ? 0 : 1, e.tipps, e.tipps ? '✓ Sí' : 'No') + '</div>' +
        '<div class="st-zeile"><span>🔊 Sonidos</span>' + chip('setTon', e.ton ? 0 : 1, e.ton, e.ton ? '✓ Sí' : 'No') + '</div>' +
        '<div class="st-zeile"><span>🔫 Sonido de disparo</span>' + chip('setSchuss', e.schussTon ? 0 : 1, e.schussTon, e.schussTon ? '✓ Sí' : 'No') + '</div>' +
        (moegl3D() ? '<div class="st-klein">Imagen</div><div class="st-chips">' + chip('setBild', 0, !e.flach, '🌌 Espacio 3D') + chip('setBild', 1, e.flach, '▫️ Sencillo (ahorra batería)') + '</div>' +
          (w3 ? '<div class="st-zeile"><span>🎥 La vista gira sola despacio</span>' + chip('setFahrt', e.fahrt ? 0 : 1, e.fahrt, e.fahrt ? '✓ Sí' : 'No') + '</div>' +
            '<p class="st-klein">👆 Girar la vista: desliza por la pantalla · acercar: dos dedos o rueda del ratón · doble toque: vista inicial</p>' : '') : '') +
        '<button type="button" class="st-zweit" data-a="wahl">🎯 Elegir oleada – empieza donde quieras</button>' +
        '<button type="button" class="st-zweit" data-a="werft">🛠️ Astillero – más fuerte para siempre (💎 ' + fmt(S.kristalle) + ')</button>' +
        '<button type="button" class="st-zweit" data-a="hilfe">❓ Cómo se juega</button>' +
        (laeuft ? '<button type="button" class="st-zweit" data-a="aufgeben">🏳️ Terminar ronda (igual recibes los cristales)</button>' : '') +
        '<button type="button" class="st-zweit" data-a="vonvorn">🔄 Empezar desde cero</button>' +
        (frueherListe().length ? '<button type="button" class="st-zweit" data-a="frueher">↩ Partida anterior (' + frueherListe().length + ')</button>' : '') +
        (startDa() ? '<button type="button" class="st-zweit" data-a="heim">🏠 Pantalla de inicio</button>' : opts.heim ? '<button type="button" class="st-zweit" data-a="heim">🏠 Todos los juegos</button>' : '') +
        '<p class="st-klein" style="margin-top:12px">Récord: oleada ' + (S.rekord || '–') + ' · Rondas: ' + S.runden + ' · Enemigos vencidos: ' + fmt(S.besiegt + (L && !L.abgerechnet ? L.kills : 0)) + ' · Cristales reunidos: ' + fmt(S.gesamtKristalle) + '</p>' +
        '<button type="button" class="st-gross" data-a="ovzu">✓ Listo</button>');
    }
    /* Was kann man sich in der Werft jetzt leisten? (macht Lust auf „nur noch eine Runde“) */
    function werftZiel() {
      var n = 0, billig = null, kl = false;
      WERFT.forEach(function (d) {
        var s = S.werft[d.id] || 0;
        if (d.id === 'f_auto' || s >= maxVon(S, d)) return;
        var c = kosten(d, s);
        if (c <= S.kristalle) n++;
        else if (!billig || c < billig.c) billig = { d: d, c: c };
      });
      if (S.rekord >= KLASSE_AB && (S.klasse || 0) < KLASSE_MAX && S.kristalle >= klassePreis(S.klasse || 0)) kl = true;
      if (kl) return '<p class="st-ziel">🏗️ Tus 💎 alcanzan para <b>ampliar a ' + klasseName((S.klasse || 0) + 1) + '</b> – ¡al Astillero!</p>';
      if (n) return '<p class="st-ziel">🛠️ Tus 💎 ya alcanzan para <b>' + n + (n === 1 ? ' mejora' : ' mejoras') + '</b> en el Astillero.</p>';
      if (billig) return '<p class="st-ziel">🎯 Próxima meta: <b>' + esc(billig.d.name) + '</b> – faltan 💎 ' + fmt(billig.c - S.kristalle) + '</p>';
      return '';
    }
    function zeigeEnde() {
      var k = Math.max(0, L.abgerechnet), erst = S.runden === 1;
      oeffneOv('ende', '<h2>💥 La estación ha caído</h2>' +
        '<p>Resististe hasta la <b>oleada ' + L.welle + '</b>.' + (L.neuRekord && S.runden > 1 ? ' <b>🎉 ¡Nuevo récord!</b>' : '') + '</p>' +
        '<p style="font-size:19px">💎 <b>+' + fmt(k) + '</b> cristales <span class="st-klein">(ahora ' + fmt(S.kristalle) + ')</span></p>' +
        (L.sprungZurueck ? '<p>⏩ El salto fue demasiado lejos – la próxima vez empiezas en la <b>' + (L.sprungZurueck > 1 ? 'Oleada ' + L.sprungZurueck : 'Oleada 1') + '</b>. Consejo: ¡compra antes de tocar «Adelante»!</p>' : '') +
        (erst ? '<p>Los cristales no se pierden nunca. En el <b>🛠️ Astillero</b> hacen tu estación más fuerte para siempre – así llegas un poco más lejos cada vez.</p>' : '') +
        (L.wunsch ? '<p class="st-klein">🎯 Oleada inicial elegida ' + L.startWelle + ': solo hay cristales por las oleadas que superes allí.' +
          (!L.neuRekord && L.welle > S.rekord ? ' Cuenta como récord en cuanto superes 3 oleadas allí.' : '') + '</p>' : '') +
        werftZiel() +
        '<button type="button" class="st-gross" data-a="werft">🛠️ Al Astillero (gastar 💎)</button>' +
        '<button type="button" class="st-zweit" data-a="neu">▶ Jugar otra vez</button>' +
        '<button type="button" class="st-zweit" data-a="wahl">🎯 Elegir oleada</button>');
    }

    // ── 🎯 Welle wählen (17.12.2026): jeder darf überall starten – wer nicht stark genug ist, hat halt Pech 😄 ──
    var wahlN = 0;
    /* Vom Startbildschirm geöffnet? Dann führen „Abbrechen“ und „Fertig“ dorthin zurück statt ins Spiel */
    var vomStart = false;
    function moegl3D() { return !!(window.SternWelt3D && window.THREE); }
    function sprungGrenze() { return S.werft.f_sprung ? sprungMax(S) : 1; }
    function zeigeWahl(n) {
      var rek = S.rekord || 0, sm = sprungGrenze();
      if (n === undefined) n = wahlN || Math.max(1, sm);
      wahlN = n = Math.max(1, Math.min(9999, Math.round(n)));
      var nSek = Math.max(10, Math.min(40, sektor(Math.max(rek, n)).i + 3)), aktSek = sektor(n).i, i;
      var h = '<h2>🎯 Elegir oleada</h2><p>Empieza en la oleada que quieras' + (rek ? ' – tu récord es la <b>oleada ' + rek + '</b>' : '') + '.</p>';
      h += '<div class="st-wahl">';
      for (i = 0; i < nSek; i++) {
        var w = i * 25 + 1, hue = HUES[i % HUES.length];
        h += '<button type="button" class="st-sek' + (aktSek === i ? ' st-an' : '') + '" data-a="wahlW" data-v="' + w + '" style="background:linear-gradient(135deg,hsl(' + hue + ',62%,36%),hsl(' + hue + ',66%,13%))">' +
          (rek >= w ? '<i title="Ya estuviste aquí">✓</i>' : '') + '<b>' + esc(sektor(w).name) + '</b><span>desde la oleada ' + w + '</span></button>';
      }
      h += '</div><div class="st-klein">Ajuste exacto</div><div class="st-zahl">' +
        '<button type="button" data-a="wahlW" data-v="' + (n - 10) + '">−10</button><button type="button" data-a="wahlW" data-v="' + (n - 1) + '">−1</button>' +
        '<b>Oleada ' + n + '</b>' +
        '<button type="button" data-a="wahlW" data-v="' + (n + 1) + '">+1</button><button type="button" data-a="wahlW" data-v="' + (n + 10) + '">+10</button></div>';
      if (n > 1 && n <= sm) h += '<div class="st-ruhig">⏩ Salto inicial: recibes la ⚡ energía adecuada y, al instante, los 💎 cristales de todas las oleadas anteriores.</div>';
      else if (n > 1) {
        h += '<div class="st-hinweis">⚠️ Elección libre: recibes ⚡ energía adecuada para comprar – pero 💎 cristales solo por las oleadas que de verdad superes allí.' +
          (n > rek + 25 ? ' Sin muchas mejoras del Astillero será muy difícil – ¡mucha suerte! 😄' : '') + '</div>';
        if (!S.werft.f_sprung && n <= sprungMax(S)) h += '<p class="st-klein">💡 Con «⏩ Salto inicial» del Astillero recibirías también al instante los cristales de las oleadas anteriores.</p>';
      }
      if (L && !L.tot) h += '<p class="st-klein">Tu ronda actual (oleada ' + L.welle + ') terminará – claro que recibes sus 💎 cristales.</p>';
      h += '<button type="button" class="st-gross" data-a="wahlLos">▶ Empezar en la oleada ' + n + ' 🚀</button><button type="button" class="st-zweit" data-a="ovzu">Cancelar</button>';
      var alt = R.ov.querySelector('.st-box'), sc = alt ? alt.scrollTop : 0;
      oeffneOv('wahl', h);
      if (sc) R.ov.querySelector('.st-box').scrollTop = sc;
    }
    function starteWahl() {
      var n = wahlN || 1, plus = 0;
      if (L && !L.tot) {
        L.tot = true; L.laeuft = false;
        plus = Math.max(0, laufEnde(S, L));
      }
      if (S.werft.f_sprung && n <= sprungMax(S)) { S.einst.sprung = n; S.einst.sprungVoll = n === sprungMax(S); }   // fürs nächste „Gleich nochmal“ merken
      neueRunde(n, true);
      if (plus) banner('💎 +' + fmt(plus) + ' cristales de la ronda anterior', 3);
      else if (L.wunsch) banner('🎯 Oleada ' + n + ' – ¡demuestra lo que puede tu estación!', 3);
    }

    // ── 🔄 Ganz von vorn + ↩ Früherer Spielstand: nichts geht verloren, der alte Stand wird vorher aufgehoben ──
    var FKEY = KEY + '-frueher';
    function frueherListe() { try { var a = JSON.parse(localStorage.getItem(FKEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
    function frueherSchreiben(a) { try { localStorage.setItem(FKEY, JSON.stringify(a)); } catch (e) {} }
    function standKopie() {
      if (L && !L.tot) S.lauf = laufDaten(L);
      var kopie = {}; for (var k in S) if (k !== '_wv') kopie[k] = S[k];
      return JSON.parse(JSON.stringify(kopie));
    }
    function werftSumme(d) { var s = 0; for (var k in (d.werft || {})) s += d.werft[k] || 0; return s; }
    function eintrag(d) { return { zeit: Date.now(), rekord: d.rekord || 0, kristalle: Math.floor(d.kristalle || 0), werft: werftSumme(d), runden: d.runden || 0, daten: d }; }
    function lohntAufheben(d) { return (d.rekord || 0) > 0 || (d.kristalle || 0) > 0 || werftSumme(d) > 0; }
    function aufheben(liste, d) {
      liste.unshift(eintrag(d));
      while (liste.length > 3) {   // höchstens drei – weg fällt der kleinste (nie der gerade aufgehobene)
        var weg = 1;
        for (var i = 2; i < liste.length; i++) if (liste[i].rekord < liste[weg].rekord || (liste[i].rekord === liste[weg].rekord && liste[i].werft < liste[weg].werft)) weg = i;
        liste.splice(weg, 1);
      }
      return liste;
    }
    function zeigeVonVorn() {
      oeffneOv('vonvorn', '<h2>🔄 ¿Empezar desde cero?</h2>' +
        '<p>Volverás a empezar desde cero:</p><ul>' +
        '<li>💎 Cristales: <b>' + fmt(S.kristalle) + '</b> → 0</li>' +
        '<li>🛠️ Astillero: <b>' + werftSumme(S) + ' niveles</b> → ninguno</li>' +
        (S.klasse ? '<li>🏗️ Estación: <b>' + klasseName(S.klasse) + '</b> → ' + klasseName(0) + '</li>' : '') +
        (S.labor.n ? '<li>🔬 Laboratorio: <b>' + S.labor.n + ' cartas</b> → ninguna</li>' : '') +
        (S._eAnz ? '<li>🏆 Logros: <b>' + S._eAnz + ' niveles</b> → ninguno</li>' : '') +
        '<li>🏆 Récord: <b>' + (S.rekord ? 'Oleada ' + S.rekord : '–') + '</b> → ninguno todavía</li>' +
        (L && !L.tot ? '<li>Tu ronda actual (oleada ' + L.welle + ')</li>' : '') +
        '</ul><p>Tus ajustes (velocidad, sonido, imagen) se mantienen.</p>' +
        '<div class="st-ruhig">💾 Tranquilo: tu partida actual se guarda. Con «↩ Partida anterior» la recuperas cuando quieras.</div>' +
        '<button type="button" class="st-gross" data-a="vonvornJa">🔄 Sí, desde cero</button><button type="button" class="st-zweit" data-a="ovzu">Cancelar</button>');
    }
    function ladeStand(d, banner0) {
      var einst = S.einst;
      S = ergaenze(d); S.einst = einst; S.willkommen = true;
      sichereAuftraege(S);
      L = null;
      if (S.lauf) { L = ausDaten(S, S.lauf); L.fortsetzen = true; L.laeuft = false; L.wBonus = wochenende() ? 1.5 : 1; }
      teile = []; texte = []; ringe = []; totT = 0; blitz = 0; wahlN = 0;
      if (w3) w3.neuStation();
      schliesseOv(); schliesseWerft();
      speichern(); baueKarten(); zeigeMitte(); ui();
      banner(banner0, 3);
    }
    function vonVorn() {
      var d = standKopie();
      if (lohntAufheben(d)) frueherSchreiben(aufheben(frueherListe(), d));
      var n = neuS(); n.willkommen = true; n.tipp = S.tipp;
      ladeStand(n, '🔄 Todo desde el principio – ¡diviértete!');
    }
    function zeigeFrueher() {
      var a = frueherListe(), h = '<h2>↩ Partida anterior</h2><p>Tócala para recuperarla. Tu partida actual pasa a esta lista – no se pierde nada.</p>';
      a.forEach(function (f, i) {
        var dt = new Date(f.zeit), wann = dt.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' }) + ' · ' + dt.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
        h += '<button type="button" class="st-alt" data-a="frueherNimm" data-i="' + i + '"><b>🏆 ' + (f.rekord ? 'Récord: oleada ' + f.rekord : 'sin récord aún') + ' · 💎 ' + fmt(f.kristalle) + ' · 🛠️ ' + f.werft + ' niveles</b>' +
          '<span>guardada el ' + wann + (f.runden ? ' · ' + f.runden + ' rondas jugadas' : '') + '</span></button>';
      });
      if (!a.length) h += '<p class="st-klein">Todavía no hay ninguna.</p>';
      h += '<button type="button" class="st-zweit" data-a="ovzu" style="margin-top:12px">Volver</button>';
      oeffneOv('frueher', h);
    }
    function nimmFrueher(i) {
      var a = frueherListe(), f = a[i];
      if (!f || !f.daten) return;
      var jetzt = standKopie();
      if (lohntAufheben(jetzt)) a[i] = eintrag(jetzt); else a.splice(i, 1);
      frueherSchreiben(a);
      ladeStand(f.daten, '↩ Partida anterior recuperada (récord: oleada ' + (f.rekord || 0) + ')');
    }

    // ── Werft ──
    function werftOffen() { return !R.werft.hidden; }
    function zeigeWerft() {
      schliesseOv();
      var h = '<div class="st-wkopf"><div><b>🛠️ Astillero</b><span>Aquí tu estación se hace más fuerte <b style="display:inline;font-size:inherit">para siempre</b>.</span></div>' +
        '<div class="st-geld st-kr">💎 <b data-w="kr"></b></div></div>' +
        '<div class="st-dock"><span data-w="dock"></span></div><div class="st-wpanel">' +
        '<div class="st-tabs">' +
          '<button type="button" class="st-tab st-ta" data-a="wtab" data-w="a"><b>⚔️</b><span>Ataque</span></button>' +
          '<button type="button" class="st-tab st-ts" data-a="wtab" data-w="s"><b>🛡️</b><span>Defensa</span></button>' +
          '<button type="button" class="st-tab st-te" data-a="wtab" data-w="e"><b>💰</b><span>Ganancia</span></button>' +
          '<button type="button" class="st-tab st-tl" data-a="wtab" data-w="l"><b>🔬</b><span>Lab</span></button>' +
        '</div><div class="st-liste" data-w="liste"></div><div class="st-wfuss" data-w="fuss"></div></div>';
      R.werft.innerHTML = h; R.werft.hidden = false;
      if (L && !L.tot && L.laeuft && !L.pause) { L.pause = true; L.werftPause = true; }
      baueWerft();
      // 3D: die Station fährt ins Dock (erst nach dem Startbildschirm-Schließen, das den Blick sonst zurückdreht)
      if (w3 && w3.dock) { wurzel.classList.add('st-werft3d'); groesse(); setTimeout(dockStart, 0); }
    }
    function dockStart() {
      if (!w3 || !werftOffen() || !wurzel.classList.contains('st-werft3d')) return;
      w3.dock(true); groesse(); dockVersatz(); setTimeout(dockVersatz, 350);
    }
    function dockVersatz() {
      var sp = w3 && werftOffen() ? R.werft.querySelector('.st-dock') : null;
      if (!sp || !wurzel.classList.contains('st-werft3d')) return;
      var f = R.feld.getBoundingClientRect(), s = sp.getBoundingClientRect(), sw = sp.offsetWidth, sh = sp.offsetHeight;   /* Größe ohne Animation */
      if (!f.width || !sw || !sh) return;
      // Station füllt den Schaufenster-Bereich – egal ob Handy hochkant oder breiter PC-Bildschirm
      if (w3.dock) w3.dock(true, wurzel.classList.contains('st-quer') ? Math.min(sh * 0.5, sw * 0.5) : Math.min(sh * 0.92, sw * 0.66));
      w3.versatz((f.left + f.width / 2) - (s.left + s.width / 2), (f.top + f.height / 2) - (s.top + s.height / 2 - 12));
    }
    function dockZu() {
      if (!wurzel.classList.contains('st-werft3d')) return;
      wurzel.classList.remove('st-werft3d');
      if (w3) { w3.dock(false); w3.versatz(0, 0); }
      groesse(); setTimeout(mitteVersatz, 30);
    }
    var KL_SICHT = ['', 'un anillo exterior con guirnalda de luces', 'cuatro módulos habitables con ventanas', 'brazos sensores con puntas luminosas', 'todas las luces se vuelven doradas', 'un anillo giratorio', 'un segundo anillo giratorio', 'un enjambre de chispas de luz', 'una corona dorada', 'un resplandor dorado'];
    function klasseHtml() {
      var k = S.klasse || 0, c = klassePreis(k), kann = S.kristalle >= c;
      if (k >= KLASSE_MAX) return '<div class="st-klasse"><b>🏗️ Tu estación: ' + klasseName(k) + '</b><span>La clase más grande – no hay nada más. ¡Genial!</span></div>';
      return '<button type="button" class="st-klasse' + (kann ? ' st-kann' : '') + '" data-a="klasse"><b>🏗️ Ampliar estación: ' + klasseName(k) + ' → ' + klasseName(k + 1) + '</b>' +
        '<span>Después todo en la ronda cuesta un 5 % menos, y en el Astillero Recarga rápida y Taller a bordo siguen subiendo' + (k % 3 === 2 ? ' – y un dron más' : '') + '.</span>' +
        '<span class="st-ksicht">✨ También se nota: ' + KL_SICHT[k + 1] + '</span>' +
        '<i>' + (kann ? '🏗️ Ampliar – ' : '') + '💎 ' + fmt(c) + '</i></button>';
    }
    function laborHtml() {
      var Lb = S.labor, st = laborStufe(Lb.n), h = '<div class="st-lkopf"><b>🔬 Laboratorio · nivel ' + st + '</b><span>Cada investigación saca cartas al azar – tú eliges una. Funciona para siempre.</span></div>';
      if (S.rekord < LAB_AB) return h + '<div class="st-qinfo">🔒 El laboratorio se abre cuando tu récord llegue a la oleada ' + LAB_AB + ' (ahora: oleada ' + S.rekord + ').</div>';
      if (Lb.angebot) {
        h += '<div class="st-qinfo">Elige una carta:</div><div class="st-karten st-k' + Lb.angebot.length + '">';
        Lb.angebot.forEach(function (k, i) {
          var a = LABI[k.a], rr = SELTEN[k.r];
          h += '<button type="button" class="st-karte" data-a="lnimm" data-i="' + i + '" style="--rf:' + rr.farbe + '"><i>' + rr.name + '</i><b>' + a.sym + '</b><span>' + esc(a.name) + '</span><em>' + esc(labKarte(a, k.u)) + '</em><u>Elegir</u></button>';
        });
        h += '</div>';
        if (st >= 2 && !Lb.wurf) h += '<button type="button" class="st-neu" data-a="lneu">🎲 Volver a tirar (1× gratis)</button>';
      } else {
        var c = laborPreis(Lb.n), kann = S.kristalle >= c;
        h += '<button type="button" class="st-gross st-forsch' + (kann ? '' : ' st-nicht') + '" data-a="forschen">🔬 Investigar – 💎 ' + fmt(c) + '</button>';
      }
      var n10 = 10 - Lb.n % 10, nst = st + 1, was = nst === 2 ? '1 tirada gratis' : nst === 4 ? '4 cartas a elegir' : 'más Legendarias';
      h += '<div class="st-qinfo">Solo ' + n10 + (n10 === 1 ? ' investigación más' : ' investigaciones más') + ' hasta el laboratorio nivel ' + nst + ' (' + was + ') · Legendaria: ' + laborLegendaer(Lb.n) + ' %</div>';
      var meine = LAB.filter(function (a) { return Lb.k[a.id]; });
      if (meine.length) {
        h += '<div class="st-qinfo"><b>Tu investigación</b> (' + Lb.n + (Lb.n === 1 ? ' carta' : ' cartas') + ')</div><div class="st-meine">';
        meine.forEach(function (a) { var u = Lb.k[a.id]; h += '<div><b>' + a.sym + '</b><span>' + esc(a.name) + '</span><em>' + esc(labGesamt(a, u)) + (a.max && u >= a.max ? ' ✓' : '') + '</em></div>'; });
        h += '</div>';
      }
      return h;
    }
    function schliesseWerft() {
      if (R.werft.hidden) return;
      R.werft.hidden = true; R.werft.innerHTML = '';
      dockZu();
      if (L && L.werftPause) { L.werftPause = false; L.pause = false; last = 0; }
      zeigeMitte(); baueKarten(); ui();
    }
    function baueWerft() {
      var liste = R.werft.querySelector('[data-w="liste"]'), fuss = R.werft.querySelector('[data-w="fuss"]'), h = '';
      [].forEach.call(R.werft.querySelectorAll('.st-tab'), function (b) { b.classList.toggle('st-an', b.getAttribute('data-w') === wtab); });
      R.werft.querySelector('[data-w="kr"]').textContent = fmt(S.kristalle);
      var dk = R.werft.querySelector('[data-w="dock"]'), ndr = S.werft.f_drohne || 0;
      if (dk) dk.textContent = '🏗️ ' + klasseName(S.klasse || 0) + (ndr ? ' · 🛸 ' + ndr + (ndr === 1 ? ' dron' : ' drones') : '');
      if (wtab === 'l') h = laborHtml();
      else {
      if (S.rekord >= KLASSE_AB) h += klasseHtml();
      WERFT.filter(function (d) { return d.w === wtab; }).forEach(function (d) {
        var s = S.werft[d.id] || 0, istMax = s >= maxVon(S, d), c = kosten(d, s), kann = !istMax && S.kristalle >= c, uw, small;
        if (d.max === 1) { small = istMax ? '✓ desbloqueado' : '🔒'; uw = esc(d.text); }
        else {
          small = 'Nivel ' + s;
          uw = s ? esc(d.zeig(s)) : 'nada aún';
          if (!istMax) uw += ' → <em>' + esc(d.zeig(s + 1)) + '</em>';
          else if (wirdHoeher(S, d)) uw += ' · <em>más con 🏗️ ' + klasseName((S.klasse || 0) + 1) + '</em>';
        }
        h += '<button type="button" class="st-up st-kr ' + (istMax ? 'st-max' : kann ? 'st-kann' : 'st-nicht') + '" data-a="wkauf" data-id="' + d.id + '">' +
          '<span class="st-sym">' + d.sym + '</span><span class="st-ut"><b>' + esc(d.name) + '<small>' + small + '</small></b><span class="st-uw">' + uw + '</span>' +
          (d.max === 1 ? '' : '<span class="st-ux">' + esc(d.text) + '</span>') + '</span>' +
          '<span class="st-preis"><i class="st-fill" style="width:' + (istMax || kann ? 0 : Math.min(100, S.kristalle / c * 100)) + '%"></i><span>' + (istMax ? (d.max === 1 ? '✓ Desbloqueado' : '✓ Al máximo') : (d.max === 1 ? '🔓 ' : '') + '💎 ' + fmt(c)) + '</span></span></button>';
      });
      }
      liste.className = 'st-liste st-wliste';
      liste.innerHTML = h;
      var f = '';
      if (L && !L.tot) f = '<button type="button" class="st-gross" data-a="wzu">✓ Volver a la ronda (oleada ' + L.welle + ')</button>';
      else {
        if (S.werft.f_sprung && sprungMax(S) > 1) {
          var max = sprungMax(S), opt = [1], v;
          for (v = Math.max(10, max - 30); v <= max; v += 10) opt.push(v);
          if (S.einst.sprung > max) S.einst.sprung = max;
          f += '<div class="st-klein">⏩ Empezar en:</div><div class="st-chips">' + opt.map(function (o) { return '<button type="button" class="st-chip' + (S.einst.sprung === o ? ' st-an' : '') + '" data-a="sprung" data-v="' + o + '">Oleada ' + o + '</button>'; }).join('') + '</div>';
        }
        f += '<button type="button" class="st-gross" data-a="neu">▶ Empezar nueva ronda</button>';
      }
      fuss.innerHTML = f;
    }

    // ── 📻 Funker: höchstens ein Tipp alle zwei Wellen, jeder Tipp nur ein paar Mal ──
    function tipp(id, text, mal) {
      if ((S.tipp[id] || 0) >= (mal || 2)) return false;
      S.tipp[id] = (S.tipp[id] || 0) + 1;
      L.letzterTipp = L.welle;
      funk(text);
      return true;
    }
    function funker(wNeu) {
      if (!S.einst.tipps || !L || (L.letzterTipp && wNeu - L.letzterTipp < 2)) return;
      var W = werte(S, L), w = wNeu - 1, st = L.stufen, billig = Infinity;
      UP.forEach(function (d) { var s = st[d.id] || 0; if (istFrei(S, d, L) && s < maxVon(S, d)) billig = Math.min(billig, upKosten(S, d, s)); });
      // neu freigeschaltet (ab Welle …): einmal kurz sagen, was es kann und wo es steht
      for (var ni = 0; ni < UP.length; ni++) {
        var nd = UP[ni];
        if (nd.ab && wNeu === nd.ab && (S.rekord || 0) < nd.ab && istFrei(S, nd, L) && tipp('neu_' + nd.id, 'Nuevo en ' + WERK[nd.w] + ': ' + nd.sym + ' ' + nd.name + ' – ' + nd.text, 1)) return;
      }
      if (wNeu % 10 === 0 && tipp('boss', 'Atención: ¡en esta oleada viene una nave nodriza! Aguanta mucho – el 💥 Daño ayuda.', 2)) return;
      if (w >= 2 && L.kaeufeWelle === 0 && L.energie >= billig * 2 && tipp('kauf', '¡Te sobra ⚡! Abajo puedes invertirla en mejoras – así la estación se hace más fuerte.', 3)) return;
      if (L.wSchaden > 0.35 * W.hpMax && tipp('schutz', 'La estación está recibiendo muchos golpes. 🧱 Blindaje o 🔧 Reparación (en 🛡️ Defensa) ayudan.', 2)) return;
      if (W.weite < 55 && L.gegner.some(function (g) { return g.typ === 's'; }) && tipp('weite', 'Los tiradores morados guardan distancia. Con 📡 Alcance (en ⚔️ Ataque) puedes darles.', 3)) return;
      if (w === 3 && !st.beute && !st.bonus && tipp('ertrag', 'Pequeño consejo: comprar 💰 Ganancia pronto vale la pena – más energía es más de todo después.', 2)) return;
      if (!st.tempo && (st.schaden || 0) >= 4 && tipp('tempo', 'No compres solo daño: la 🔫 Cadencia está barata ahora y funciona igual de bien.', 2)) return;
      if (S.werft.f_schock && L.wSchaden > 0.2 * W.hpMax && tipp('schock', '¿Se pone difícil? Toca 🌀 Onda abajo a la derecha – lanza a todos los enemigos hacia atrás.', 2)) return;
      if (S.auftr.liste.some(function (q) { return q.fertig; }) && tipp('abholen', '¡Misión 📜 cumplida! Abajo, en «Misiones», puedes recoger los 💎.', 3)) return;
    }

    // ── Ereignisse aus dem Spiel ──
    function teilchen(x, y, farbe, n, tempo) {
      if (w3) return;   // im 3D-Bild sprühen die Funken dort
      for (var i = 0; i < n && teile.length < 450; i++) {
        var a = Math.random() * Math.PI * 2, v = (0.4 + Math.random()) * (tempo || 40);
        teile.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0.4 + Math.random() * 0.5, lmax: 0.9, farbe: farbe, len: 1.5 + Math.random() * 2.5 });
      }
    }
    function verarbeiteEv() {
      for (var i = 0; i < ev.length; i++) {
        var e = ev[i];
        if (w3) { try { w3.ereignis(e); } catch (x) {} }
        switch (e.art) {
          case 'tod':
            teilchen(e.x, e.y, TYP[e.typ].farbe, e.typ === 'boss' ? 40 : e.typ === 'b' ? 16 : 9, e.typ === 'boss' ? 55 : 40);
            if (e.typ === 'boss') ton('boomGross'); else ton('boom', e.typ === 'b' ? 1.35 : e.typ === 'p' ? 0.75 : 1); break;
          case 'bossweg':
            texte.push({ x: e.x, y: e.y, t: '+💎 ' + fmt(e.k), l: 2.2 });
            banner('🏆 ¡Nave nodriza vencida! +💎 ' + fmt(e.k), 3); ton('sieg'); break;
          case 'treffer': blitz = 0.25; ton(L && L.schild > 0 ? 'schild' : 'au'); break;
          case 'welle':
            banner('✅ ¡Oleada ' + e.w + ' superada! +⚡ ' + fmt(e.plus), 2.2); ton('welle');
            if (sektor(e.w + 1).i !== sektor(e.w).i) banner('🌌 ¡Nuevo sector: ' + sektor(e.w + 1).name + '!', 3.2);
            funker(e.w + 1); speichern(); break;
          case 'boss': banner('⚠️ ¡Viene una nave nodriza!', 2.6); ton('alarm'); break;
          case 'sturm': banner('⚡ ¡Tormenta de energía! Esta oleada da el doble de energía', 3.2); break;
          case 'komet':
            ton('komet');
            if (!(S.tipp.komet >= 2)) { S.tipp.komet = (S.tipp.komet || 0) + 1; funk('¡Mira! Un ☄️ cometa dorado – ¡tócalo rápido y te llevas un premio!'); }
            break;
          case 'kometfang':
            teilchen(e.x, e.y, '#ffd84d', 26, 50);
            texte.push({ x: e.x, y: e.y, t: e.r.art === 'k' ? '+💎 ' + fmt(e.r.n) : '+⚡ ' + fmt(e.r.n), l: 2 });
            banner('☄️ ¡Cometa atrapado! ' + (e.r.art === 'k' ? '+💎 ' : '+⚡ ') + fmt(e.r.n), 2.6); ton('sieg'); break;
          case 'schock': ringe.push({ r: 8, l: 0.6 }); ton('schock'); break;
          case 'krit':   // 💥 Volltreffer-Zahl fliegt hoch (golden, Idle-Stil) – höchstens ~6 pro Sekunde, damit das Feld ruhig bleibt
            if (uhr - kritZahlT > 0.16 && texte.length < 24) { kritZahlT = uhr; texte.push({ x: e.x, y: e.y, t: fmt(e.n) + '!', l: 1.2, f: '#ffd84d', g: e.typ === 'boss' ? 1.45 : 1.15 }); }
            teilchen(e.x, e.y, '#ffd84d', 5, 35); break;
          case 'dorn': teilchen(e.x, e.y, '#7ef0a8', 6, 30); break;
          case 'gratis': texte.push({ x: 0, y: -16, t: '🍀 ' + (e.n > 1 ? e.n + '× ' : '') + '¡gratis!', l: 1.8, f: '#7ef0a8', g: 1.1 }); break;
          case 'meil':
            banner('🏅 ¡Hito! ' + e.d.name + ' nivel ' + e.s + ' – ahora ×' + kz(e.d.meil) + ' más fuerte', 3); ton('sieg');
            if (w3) { try { w3.feier('frei'); } catch (x) {} } else ringe.push({ r: 8, l: 0.6 });   // 🏅 kracht an der Station
            break;
          case 'auftrag':
            banner('📜 Misión cumplida: ' + auftragText(e.q) + ' – ¡recoge los 💎!', 3.2); ton('sieg');
            if (tab === 'q') aktualisiereKarten();
            break;
          case 'tot':
            teilchen(0, 0, '#6ff3ff', 70, 60); teilchen(0, 0, '#ffffff', 30, 40);
            ton('tot'); totT = 1.8; R.funk.hidden = true; break;
        }
      }
      ev.length = 0;
    }

    // ── Bedienung ──
    function klick(e) {
      var el = e.target.closest ? e.target.closest('[data-a]') : null;
      if (!el || !wurzel.contains(el)) return;
      var a = el.getAttribute('data-a');
      ton('nix');
      switch (a) {
        case 'mehr': zeigeMehr(); break;
        case 'ovzu': schliesseOv(); if (vomStart) { vomStart = false; zumStart(); } break;
        case 'hilfe': zeigeHilfe(); break;
        case 'heim': schliesseOv(); if (L && L.laeuft && !L.pause && !L.tot) pausiere(); speichern(); if (!zumStart() && opts.heim) opts.heim(); break;
        case 'pause': if (L && !L.tot) { if (L.laeuft && !L.pause) pausiere(); else weiter(); } break;
        case 'weiter': weiter(); break;
        case 'verteilen': {
          if (!L || L.tot) break;
          var nv = 0; while (nv < 3000 && botKauf(S, L, 'klug')) nv++;
          ton('kauf'); banner(nv ? '🤖 ' + nv + ' mejoras compradas' : '🤖 Ahora la energía no alcanza para nada', 2.4);
          speichernBald(); baueKarten(); zeigeMitte(); ui(); break;
        }
        case 'tempo': S.einst.tempo = S.einst.tempo >= 3 ? 1 : S.einst.tempo + 1; speichernBald(); ui(); banner('⏩ Velocidad: ' + S.einst.tempo + '×', 1.4); break;
        case 'setTempo': S.einst.tempo = +el.getAttribute('data-v'); speichernBald(); zeigeMehr(); ui(); break;
        case 'setMenge': S.einst.menge = +el.getAttribute('data-v'); speichernBald(); zeigeMehr(); aktualisiereKarten(); break;
        case 'kmenge': S.einst.menge = +el.getAttribute('data-v'); speichernBald(); baueKarten(); break;
        case 'ston': S.einst.schussTon = S.einst.schussTon === false; speichernBald(); ui(); banner(S.einst.schussTon ? '🔊 Sonido de disparo activado' : '🔇 Sonido de disparo desactivado – lo demás sigue sonando', 1.6); if (S.einst.schussTon) ton('schuss'); break;
        case 'setTipps': S.einst.tipps = el.getAttribute('data-v') === '1'; if (!S.einst.tipps) R.funk.hidden = true; speichernBald(); zeigeMehr(); break;
        case 'setTon': S.einst.ton = el.getAttribute('data-v') === '1'; speichernBald(); zeigeMehr(); break;
        case 'setSchuss': S.einst.schussTon = el.getAttribute('data-v') === '1'; speichernBald(); zeigeMehr(); if (S.einst.schussTon) ton('schuss'); break;
        case 'setBild':
          S.einst.flach = el.getAttribute('data-v') === '1'; speichernBald();
          if (S.einst.flach) stoppe3D(); else if (!starte3D()) banner('🖼️ El 3D no funciona ahora en este dispositivo', 3);
          zeigeMehr(); break;
        case 'setFahrt': S.einst.fahrt = el.getAttribute('data-v') === '1'; speichernBald(); zeigeMehr(); break;
        case 'blick': if (w3) w3.zurueck(); R.blickK.hidden = true; break;
        case 'wahl': zeigeWahl(); break;
        case 'wahlW': zeigeWahl(+el.getAttribute('data-v')); break;
        case 'wahlLos': starteWahl(); break;
        case 'vonvorn': zeigeVonVorn(); break;
        case 'vonvornJa': vonVorn(); break;
        case 'frueher': zeigeFrueher(); break;
        case 'frueherNimm': nimmFrueher(+el.getAttribute('data-i')); break;
        case 'aufgeben':
          if (bestaetigen !== 'aufgeben') { bestaetigen = 'aufgeben'; el.textContent = '🏳️ ¿Seguro? Toca otra vez'; break; }
          schliesseOv(); if (L && !L.tot) { L.tot = true; L.laeuft = false; ev.push({ art: 'tot' }); verarbeiteEv(); } break;
        case 'tab': tab = el.getAttribute('data-w'); baueKarten(); break;
        case 'kauf': kaufKlick(el); break;
        case 'abholen': {
          var i = +el.getAttribute('data-i'), q = S.auftr.liste[i];
          if (!q) break;
          if (!q.fertig) { banner('📜 Faltan ' + fmt(q.ziel - q.stand) + ' para el premio'); break; }
          var n = abholen(S, i); ton('sieg'); banner('💎 +' + fmt(n) + ' cristales para el Astillero', 2.6); speichern(); baueKarten(); ui(); break;
        }
        case 'funkZu': R.funk.hidden = true; break;
        case 'schock': if (L && schock(S, L, ev)) { verarbeiteEv(); ui(); } else if (L && L.schockCd > 0) banner('🌀 Lista en ' + Math.ceil(L.schockCd) + ' seg.'); break;
        case 'neu':
          if (L && L.tot && L.wunsch) neueRunde(L.startWelle, true);   // nach einer frei gewählten Welle: dort nochmal
          else neueRunde(S.werft.f_sprung ? S.einst.sprung : 1);
          break;
        case 'werft': zeigeWerft(); break;
        case 'wzu': schliesseWerft(); break;
        case 'wtab': wtab = el.getAttribute('data-w'); baueWerft(); break;
        case 'wkauf': {
          var d = WFI[el.getAttribute('data-id')], s = S.werft[d.id] || 0;
          if (s >= maxVon(S, d)) break;
          if (!werftKaufen(S, d.id, L)) { banner('Reúne ' + fmt(kosten(d, s) - S.kristalle) + ' 💎 más'); break; }
          ton('kauf'); banner(d.max === 1 ? '🔓 ' + d.name + ' – ¡ya disponible!' : '✓ ' + d.name + ' sube de nivel', 2); speichern(); baueWerft();
          if (w3 && w3.feier) w3.feier(d.max === 1 ? 'frei' : 'kauf'); break;
        }
        case 'sprung': S.einst.sprung = +el.getAttribute('data-v'); S.einst.sprungVoll = S.einst.sprung === sprungMax(S); speichernBald(); baueWerft(); break;
        case 'auto':
          S.einst.auto = !S.einst.auto; speichernBald(); baueKarten();
          banner(S.einst.auto ? '🤖 Compra automática activada – la estación compra sola' : '🤖 Compra automática desactivada', 2); break;
        case 'klasse': {
          var kp = klassePreis(S.klasse || 0);
          if (!klasseKaufen(S)) { banner('Reúne ' + fmt(kp - S.kristalle) + ' 💎 más'); break; }
          ton('sieg'); banner('🏗️ ¡Tu estación ahora es ' + klasseName(S.klasse) + '! Todo en la ronda cuesta un 5 % menos.', 3.4);
          speichern(); baueWerft(); break;
        }
        case 'forschen': {
          if (S.rekord < LAB_AB) { banner('🔒 El laboratorio se abre con récord de oleada ' + LAB_AB); break; }
          var fp = laborPreis(S.labor.n);
          if (!forschen(S)) { banner('Reúne ' + fmt(fp - S.kristalle) + ' 💎 más'); break; }
          ton('komet'); speichern(); baueWerft(); if (w3 && w3.feier) w3.feier('labor'); break;
        }
        case 'lneu': if (laborNeu(S)) { ton('kauf'); speichern(); baueWerft(); } break;
        case 'lnimm': {
          var altW = L && !L.tot ? werte(S, L) : null, kk = laborNehmen(S, +el.getAttribute('data-i'));
          if (!kk) break;
          var la = LABI[kk.a];
          if (altW) { var nW = werte(S, L); if (nW.hpMax > altW.hpMax) L.hp += nW.hpMax - altW.hpMax; }
          ton(kk.r >= 2 ? 'sieg' : 'kauf'); banner(la.sym + ' ' + la.name + ': ' + labKarte(la, kk.u) + ' – ¡para siempre!', 2.8);
          speichern(); baueWerft(); if (w3 && w3.feier) w3.feier('labor'); break;
        }
      }
    }
    wurzel.addEventListener('click', klick);
    // Komet antippen (großzügiger Trefferbereich)
    function feldTipp(e) {
      if (!L || !L.komet || L.tot || !cw) return;
      var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr, sc = skala();
      var kx = cw / 2 + L.komet.x * sc, ky = ch / 2 + L.komet.y * sc;
      if (Math.sqrt((x - kx) * (x - kx) + (y - ky) * (y - ky)) <= Math.max(36 * dpr, 14 * sc)) { fangeKomet(S, L, ev); verarbeiteEv(); ui(); speichernBald(); }
    }
    cv.addEventListener('pointerdown', feldTipp);
    function sichtbar() { if (document.hidden) pausiere(); }
    document.addEventListener('visibilitychange', sichtbar);

    // ── Größe ──
    function groesse() {
      if (dead) return;
      var quer = wurzel.clientWidth > wurzel.clientHeight * 1.05 && wurzel.clientWidth >= 600;
      if (quer !== wurzel.classList.contains('st-quer')) wurzel.classList.toggle('st-quer', quer);
      var r = R.feld.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
      if (w !== cw || h !== ch) { cw = cv.width = w; ch = cv.height = h; bgHue = -1; }
      if (w3 && (r.width !== cssW || r.height !== cssH)) { cssW = r.width; cssH = r.height; w3.groesse(cssW, cssH); if (startBild) startVersatz(); else if (werftOffen()) dockVersatz(); else mitteVersatz(); }
    }
    if (window.ResizeObserver) { rbo = new ResizeObserver(function () { groesse(); }); rbo.observe(wurzel); rbo.observe(R.feld); }
    window.addEventListener('resize', groesse);
    function skala() { return Math.min(cw, ch) / 2 / 106; }

    // ── Zeichnen ──
    function baueBg(hue) {
      bg = bg || document.createElement('canvas');
      bg.width = cw; bg.height = ch;
      var c = bg.getContext('2d', { willReadFrequently: true }), g = c.createRadialGradient(cw / 2, ch / 2, 0, cw / 2, ch / 2, Math.max(cw, ch) * 0.7);
      g.addColorStop(0, 'hsl(' + hue + ',45%,13%)'); g.addColorStop(1, 'hsl(' + hue + ',55%,4%)');
      c.fillStyle = g; c.fillRect(0, 0, cw, ch);
      var r = mulberry(7 + hue), n = Math.round(cw * ch / (4200 * dpr * dpr)), i;
      for (i = 0; i < n; i++) { var s = (r() < 0.12 ? 2 : 1) * dpr; c.fillStyle = 'rgba(255,255,255,' + (0.2 + r() * 0.6).toFixed(2) + ')'; c.fillRect(r() * cw, r() * ch, s, s); }
      var sc = skala();
      c.strokeStyle = 'hsla(' + hue + ',70%,72%,.10)'; c.lineWidth = dpr;
      for (i = 1; i <= 4; i++) { c.beginPath(); c.arc(cw / 2, ch / 2, 25 * i * sc, 0, Math.PI * 2); c.stroke(); }
      bgHue = hue;
    }
    function vieleck(x, y, r, n, rot) {
      ctx.beginPath();
      for (var i = 0; i < n; i++) { var a = rot + i * 2 * Math.PI / n; if (i) ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); else ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
      ctx.closePath();
    }
    function strich(farbe, breite, alpha) {
      ctx.strokeStyle = farbe;
      ctx.globalAlpha = alpha * 0.25; ctx.lineWidth = breite * 3.4; ctx.stroke();
      ctx.globalAlpha = alpha; ctx.lineWidth = breite; ctx.stroke();
    }
    // 3D: das Bild malt sterne-welt.js – hier darüber nur noch Lebensbalken, fliegende Zahlen und das rote Aufblitzen bei Treffern
    var overlayVoll = false;
    function zeichne3D(dt) {
      if (overlayVoll) { ctx.clearRect(0, 0, cw, ch); overlayVoll = false; }
      var imDock = (werftOffen() && wurzel.classList.contains('st-werft3d')) || !!(startBild && startBild.mit3D);
      if ((startBild && !startBild.mit3D) || (werftOffen() && !imDock)) return;   // ganz verdeckt: nichts malen (schont den Akku)
      w3.zeichne(L, imDock ? grund(S) : W0(), { sektor: sektor(welleJetzt()).i, sturm: !imDock && !!(L && L.sturm && L.plan), fahrt: !!S.einst.fahrt || !!startBild, klasse: S.klasse || 0, dock: imDock }, dt);
      if (startBild || imDock) return;   // Startbildschirm/Werft: nur die Weltraum-Szene als bewegter Hintergrund
      var i, p;
      ctx.globalCompositeOperation = 'source-over';
      for (i = 0; i < w3.balken.length; i++) {
        var b = w3.balken[i]; p = w3.projiziere(b.x, b.y, b.h);
        if (!p.vor) continue;
        var bw = (b.gr > 10 ? 74 : b.gr > 6 ? 40 : 32) * dpr, bx = p.x * dpr - bw / 2, by = p.y * dpr - 9 * dpr;
        ctx.globalAlpha = 0.85; ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(bx - dpr, by - dpr, bw + 2 * dpr, 6 * dpr);
        ctx.fillStyle = b.farbe; ctx.fillRect(bx, by, bw * b.f, 4 * dpr);
        overlayVoll = true;
      }
      ctx.textAlign = 'center';
      for (i = 0; i < texte.length; i++) {
        var tx = texte[i]; p = w3.projiziere(tx.x, tx.y, 9);
        if (!p.vor) continue;
        var ty = p.y * dpr - (2.2 - tx.l) * 14 * dpr;
        ctx.font = '800 ' + Math.round(16 * (tx.g || 1) * dpr) + 'px system-ui,sans-serif';
        ctx.globalAlpha = Math.min(1, tx.l);
        ctx.fillStyle = '#000'; ctx.fillText(tx.t, p.x * dpr + dpr, ty + dpr);
        ctx.fillStyle = tx.f || '#fff'; ctx.fillText(tx.t, p.x * dpr, ty);
        overlayVoll = true;
      }
      if (blitz > 0) {
        var g = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.3, cw / 2, ch / 2, Math.max(cw, ch) * 0.75);
        g.addColorStop(0, 'rgba(255,40,60,0)'); g.addColorStop(1, 'rgba(255,40,60,' + (blitz * 0.9).toFixed(2) + ')');
        ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
        overlayVoll = true;
      }
      ctx.globalAlpha = 1;
    }
    function zeichne(dt) {
      if (!cw || !ch) return;
      if (w3) { zeichne3D(dt); return; }
      var hue = HUES[sektor(welleJetzt()).i % HUES.length];
      if (hue !== bgHue) baueBg(hue);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.drawImage(bg, 0, 0);
      if (!L) return;
      var W = werte(S, L), cx = cw / 2, cy = ch / 2, sc = skala(), lw = 1.6 * dpr, i, g, x, y;
      if (L.sturm && L.plan) { ctx.fillStyle = 'rgba(255,210,60,.05)'; ctx.fillRect(0, 0, cw, ch); }
      // Reichweite
      ctx.setLineDash([3 * dpr, 7 * dpr]); ctx.strokeStyle = 'rgba(140,200,255,.25)'; ctx.lineWidth = dpr;
      ctx.beginPath(); ctx.arc(cx, cy, W.weite * sc, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalCompositeOperation = 'lighter';
      // Gegner
      for (i = 0; i < L.gegner.length; i++) {
        g = L.gegner[i]; x = cx + g.x * sc; y = cy + g.y * sc;
        var T = TYP[g.typ], r = g.gr * sc, al = Math.min(1, g.alter * 2.5), farbe = g.blitz > 0 ? '#ffffff' : T.farbe;
        if (g.typ === 'q') vieleck(x, y, r, 4, g.rot + Math.PI / 4);
        else if (g.typ === 'p') vieleck(x, y, r, 3, Math.atan2(-g.y, -g.x));
        else if (g.typ === 'b') vieleck(x, y, r, 5, g.rot);
        else if (g.typ === 's') vieleck(x, y, r, 4, 0);
        else if (g.typ === 't') vieleck(x, y, r, 6, g.rot);
        else vieleck(x, y, r, 8, g.rot);
        strich(farbe, lw, al);
        if (g.typ === 'b' || g.typ === 'boss' || g.typ === 't') {
          vieleck(x, y, r * 0.45, g.typ === 'boss' ? 4 : g.typ === 'b' ? 5 : 3, -g.rot * 1.5); strich(farbe, lw * 0.8, al * 0.7);
        }
        if (g.typ === 's') { ctx.beginPath(); ctx.arc(x, y, r * 0.25, 0, Math.PI * 2); strich(farbe, lw, al); }
        if (g.sturm) { ctx.beginPath(); ctx.arc(x, y, r * 1.3, 0, Math.PI * 2); strich('#ffd84d', dpr, 0.35 * al); }
        if ((g.typ === 'boss' || g.typ === 'b' || g.typ === 't') && g.hp < g.hpMax) {
          var bw = r * 2, f = g.hp / g.hpMax;
          ctx.globalAlpha = 0.9; ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x - bw / 2, y - r - 7 * dpr, bw, 3 * dpr);
          ctx.fillStyle = T.farbe; ctx.fillRect(x - bw / 2, y - r - 7 * dpr, bw * f, 3 * dpr);
        }
      }
      // Schüsse der Schützen
      ctx.globalAlpha = 1; ctx.fillStyle = '#d6b8ff';
      for (i = 0; i < L.gk.length; i++) { ctx.beginPath(); ctx.arc(cx + L.gk[i].x * sc, cy + L.gk[i].y * sc, 1.4 * sc, 0, Math.PI * 2); ctx.fill(); }
      // Kugeln der Station
      ctx.lineCap = 'round';
      for (i = 0; i < L.kugeln.length; i++) {
        var b = L.kugeln[i]; x = cx + b.x * sc; y = cy + b.y * sc;
        ctx.beginPath(); ctx.moveTo(x - b.vx * 4 * sc, y - b.vy * 4 * sc); ctx.lineTo(x, y);
        strich(b.krit ? '#ffe66b' : '#bff8ff', (b.krit ? 2.2 : 1.6) * dpr, 1);
      }
      // Drohnen
      for (i = 0; i < W.drohnen; i++) {
        var da = L.zeit * 0.9 + i * 2 * Math.PI / W.drohnen;
        vieleck(cx + Math.cos(da) * 20 * sc, cy + Math.sin(da) * 20 * sc, 3 * sc, 3, da + Math.PI / 2); strich('#9ef7c8', lw * 0.9, 0.9);
      }
      // Komet
      if (L.komet) {
        var km = L.komet, kx = cx + km.x * sc, ky = cy + km.y * sc, sp = Math.sqrt(km.vx * km.vx + km.vy * km.vy);
        ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 3 * sc;
        ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(kx - km.vx / sp * 14 * sc, ky - km.vy / sp * 14 * sc); ctx.stroke();
        ctx.beginPath(); ctx.arc(kx, ky, 4 * sc, 0, Math.PI * 2); strich('#ffe27a', lw * 1.2, 1);
        ctx.globalAlpha = 0.35 + 0.25 * Math.sin(uhr * 8); ctx.beginPath(); ctx.arc(kx, ky, 8 * sc, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1; ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(kx, ky, 2 * sc, 0, Math.PI * 2); ctx.fill();
      }
      // Station
      if (!L.tot) {
        var diff = L.winkel - winkelAnz;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        winkelAnz += diff * Math.min(1, dt * 14);
        var fr = Math.max(0, Math.min(1, L.hp / W.hpMax)), hf = fr > 0.5 ? '#5cf08f' : fr > 0.25 ? '#ffd84d' : '#ff5a6a';
        vieleck(cx, cy, 9 * sc, 3, winkelAnz); strich('#6ff3ff', 2.2 * dpr, 1);
        vieleck(cx, cy, 4 * sc, 3, winkelAnz); strich('#6ff3ff', 1.4 * dpr, 0.8);
        ctx.beginPath(); ctx.arc(cx, cy, 14 * sc, 0, Math.PI * 2); strich('rgba(255,255,255,.25)', 1.2 * dpr, 0.5);
        ctx.beginPath(); ctx.arc(cx, cy, 14 * sc, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fr); strich(hf, 2 * dpr, 0.95);
        if (L.schild > 0 && W.schild > 0) { ctx.beginPath(); ctx.arc(cx, cy, 17.5 * sc, 0, Math.PI * 2); strich('#5aa8ff', 1.4 * dpr, 0.25 + 0.55 * L.schild / W.schild); }
        if (blitz > 0) { ctx.globalAlpha = blitz; ctx.fillStyle = 'rgba(255,60,80,.6)'; ctx.beginPath(); ctx.arc(cx, cy, 12 * sc, 0, Math.PI * 2); ctx.fill(); }
      }
      // Teilchen, Schockringe, Texte
      for (i = 0; i < teile.length; i++) {
        var t = teile[i]; x = cx + t.x * sc; y = cy + t.y * sc;
        var vl = Math.sqrt(t.vx * t.vx + t.vy * t.vy) || 1;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - t.vx / vl * t.len * sc, y - t.vy / vl * t.len * sc);
        ctx.globalAlpha = Math.max(0, t.l / t.lmax); ctx.strokeStyle = t.farbe; ctx.lineWidth = 1.4 * dpr; ctx.stroke();
      }
      for (i = 0; i < ringe.length; i++) { ctx.beginPath(); ctx.arc(cx, cy, ringe[i].r * sc, 0, Math.PI * 2); strich('#ffb37a', 2.5 * dpr, Math.max(0, ringe[i].l / 0.6)); }
      ctx.globalCompositeOperation = 'source-over';
      ctx.textAlign = 'center';
      for (i = 0; i < texte.length; i++) {
        var tx = texte[i]; ctx.globalAlpha = Math.min(1, tx.l);
        ctx.font = '800 ' + Math.round(15 * (tx.g || 1) * dpr) + 'px system-ui,sans-serif';
        ctx.fillStyle = '#000'; ctx.fillText(tx.t, cx + tx.x * sc + dpr, cy + tx.y * sc - (2.2 - tx.l) * 12 * dpr + dpr);
        ctx.fillStyle = tx.f || '#fff'; ctx.fillText(tx.t, cx + tx.x * sc, cy + tx.y * sc - (2.2 - tx.l) * 12 * dpr);
      }
      ctx.globalAlpha = 1;
    }
    function bewegeEffekte(dt) {
      var i, j;
      for (i = 0, j = 0; i < teile.length; i++) { var t = teile[i]; t.l -= dt; if (t.l <= 0) continue; t.x += t.vx * dt; t.y += t.vy * dt; t.vx *= 0.96; t.vy *= 0.96; teile[j++] = t; }
      teile.length = j;
      for (i = 0, j = 0; i < ringe.length; i++) { var r = ringe[i]; r.l -= dt; r.r += 160 * dt; if (r.l > 0) ringe[j++] = r; }
      ringe.length = j;
      for (i = 0, j = 0; i < texte.length; i++) { texte[i].l -= dt; if (texte[i].l > 0) texte[j++] = texte[i]; }
      texte.length = j;
      if (blitz > 0) blitz = Math.max(0, blitz - dt * 1.5);
      if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) R.banner.classList.remove('st-zeig'); }
      if (funkT > 0) { funkT -= dt; if (funkT <= 0) R.funk.hidden = true; }
    }

    // ── Anzeige oben + Laden ──
    function ui() {
      var W = W0(), laeuft = L && !L.tot;
      setT(R.welle, L ? 'Oleada ' + L.welle : 'Guardia Estelar');
      var sk = sektor(welleJetzt());
      setT(R.sektor, 'Sector ' + sk.nr + ' · ' + sk.name + (L && L.sturm && L.plan ? ' · ⚡ Tormenta' : ''));
      var fr = L ? Math.max(0, Math.min(1, L.hp / W.hpMax)) : 1;
      R.hpBalken.style.width = (fr * 100).toFixed(1) + '%';
      R.hp.className = 'st-hp' + (fr <= 0.25 ? ' st-rot' : fr <= 0.5 ? ' st-gelb' : '');
      R.schildBalken.style.width = (L && W.schild > 0 ? Math.min(100, L.schild / W.hpMax * 100) : 0).toFixed(1) + '%';
      var hpM = W.hpMax < 1000 ? Math.round(W.hpMax) : W.hpMax;
      setT(R.hpText, '❤ ' + fmt(L ? Math.min(hpM, Math.ceil(L.hp)) : hpM) + ' / ' + fmt(hpM));
      setT(R.energie, fmt(L ? Math.floor(L.energie) : 0));
      setT(R.kristalle, fmt(L ? Math.floor(L.kristallLauf) : 0));
      setT(R.pauseK, laeuft && L.laeuft && !L.pause ? '⏸ Pausa' : '▶ Seguir');
      R.pauseK.disabled = !laeuft;
      setT(R.tempoK, '⏩ ' + S.einst.tempo + '×');
      var schockDa = !!(laeuft && S.werft.f_schock);
      R.schockK.hidden = !schockDa;
      R.feld.classList.toggle('st-mitschock', schockDa);
      if (schockDa) { R.schockK.classList.toggle('st-lade', L.schockCd > 0); setT(R.schockText, L.schockCd > 0 ? Math.ceil(L.schockCd) + ' seg.' : 'Onda'); }
      // 🔊 Schuss-Ton-Knopf im Bild (18.12., sein Wunsch): dezent über dem Schock-Knopf, nur während einer Runde
      var stDa = !!laeuft;
      if (R.stonK.hidden === stDa) R.stonK.hidden = !stDa;
      R.feld.classList.toggle('st-mitston', stDa);
      if (laeuft) { var stAn = S.einst.schussTon !== false; setT(R.stonK, stAn ? '🔊 Disparos' : '🔇 Disparos'); R.stonK.classList.toggle('st-aus', !stAn); }
      var offen = S.auftr.liste.filter(function (q) { return q.fertig; }).length;
      R.qPunkt.hidden = !offen; setT(R.qPunkt, String(offen));
      var neuE = erfPruefen(S, L);
      if (neuE.length) {
        var e0 = neuE[0];
        banner(neuE.length > 1 ? '🏆 ' + neuE.length + ' logros conseguidos: +2 % 💎 cada uno, para siempre' : '🏆 Logro ' + ERF_STUFE[e0.t - 1] + ': ' + e0.e.text(e0.e.ziel[e0.t - 1]) + '. +2 % 💎 para siempre', 3.2);
        ton('sieg'); speichernBald();
      }
      var blickZeig = !!(w3 && w3.veraendert() && R.funk.hidden);
      if (R.blickK.hidden === blickZeig) R.blickK.hidden = !blickZeig;
      aktualisiereKarten();
    }

    // ── Hauptschleife ──
    // Akku-Schonung (12.12.2026): volle 60 Bilder pro Sekunde nur, solange eine Runde wirklich läuft; davor, danach und in der Pause reichen 30.
    var akkuT = 0, autoT = 0;
    function akkuRuhe(t) {
      var fps = L && L.laeuft && !L.pause && !L.tot ? 60 : 30;
      if (akkuT && t - akkuT < 1000 / fps - 4) return true;
      akkuT = t; return false;
    }
    function frame(t) {
      if (dead) return;
      raf = requestAnimationFrame(frame);
      if (!wurzel.isConnected) { if (L && L.laeuft && !L.pause && !L.tot) pausiere(); last = 0; return; }
      if (akkuRuhe(t)) return;
      if (!cw) groesse();
      var dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
      last = t; uhr += dt;
      if (L && L.laeuft && !L.pause && !L.tot) {
        var gs = dt * S.einst.tempo, n = Math.max(1, Math.ceil(gs / 0.034));
        for (var i = 0; i < n && !L.tot; i++) schritt(S, L, gs / n, ev);
        if (ev.length) verarbeiteEv();
        // 🤖 Auto-Kauf: zweimal pro Sekunde den besten Kauf nehmen (spart auch, wenn der beste gerade zu teuer ist)
        if (S.einst.auto && S.werft.f_auto && !L.tot) {
          autoT -= dt;
          if (autoT <= 0) { autoT = 0.5; var na = 0; while (na < 40 && botKauf(S, L, 'klug', ev)) na++; if (na) { if (ev.length) verarbeiteEv(); speichernBald(); } }
        }
        // Schuss-Ton: jede neue Kugel aus der Station (Drohnen schießen leise)
        var nSchuss = 0, kritS = false;
        for (i = 0; i < L.kugeln.length; i++) {
          var kg = L.kugeln[i];
          if (kg._t) continue;
          kg._t = 1;
          if (kg.x * kg.x + kg.y * kg.y < 169) { nSchuss++; if (kg.krit) kritS = true; }
        }
        if (nSchuss) ton(kritS ? 'krit' : 'schuss');
      }
      bewegeEffekte(dt * Math.min(2, S.einst.tempo));
      if (totT > 0) { totT -= dt; if (totT <= 0 && L && L.tot) { laufEnde(S, L); speichern(); zeigeEnde(); ui(); if (opts.onNext) try { opts.onNext(); } catch (e) {} } }
      if (speicherT > 0) { speicherT -= dt; if (speicherT <= 0) speichern(); }
      zeichne(dt);
      uiT -= dt; if (uiT <= 0) { uiT = 0.15; ui(); }
    }

    // ── Startbildschirm (12.12.2026): gemeinsamer Baukasten im Weltraum-Look ──
    var startBild = null;
    var STATION_SVG = '<svg viewBox="0 0 150 124" aria-hidden="true">' +
      '<path d="M75 8v18" stroke="#9fb4e8" stroke-width="3"/><circle cx="75" cy="7" r="4.5" fill="#ff5a6a" stroke="#0b1a44" stroke-width="2"/>' +
      '<ellipse cx="75" cy="66" rx="58" ry="15" fill="none" stroke="#ffcf4a" stroke-width="5" transform="rotate(-12 75 66)" opacity=".9"/>' +
      '<g stroke="#0b1a44" stroke-width="2.6" stroke-linejoin="round">' +
        '<path d="M30 62h18M102 62h18" stroke-width="5"/>' +
        '<rect x="4" y="44" width="28" height="36" rx="3" fill="#2f6fe0"/><rect x="118" y="44" width="28" height="36" rx="3" fill="#2f6fe0"/>' +
      '</g>' +
      '<g stroke="#8fc0ff" stroke-width="1.4" opacity=".9"><path d="M18 46v32M4 56h28M4 68h28M132 46v32M118 56h28M118 68h28"/></g>' +
      '<rect x="69" y="22" width="12" height="18" rx="3" fill="#c9d6f2" stroke="#0b1a44" stroke-width="2.6"/>' +
      '<circle cx="75" cy="20" r="4" fill="#7ff3ff"/><circle cx="75" cy="20" r="8" fill="#7ff3ff" opacity=".25"/>' +
      '<circle cx="75" cy="62" r="27" fill="#e4ecff" stroke="#0b1a44" stroke-width="3"/>' +
      '<path d="M50 70a27 27 0 0 0 50 0z" fill="#b9c8ea"/>' +
      '<circle cx="75" cy="59" r="12" fill="#4fd2ff" stroke="#0b1a44" stroke-width="2.6"/>' +
      '<path d="M68 54a8 8 0 0 1 8-4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>' +
      '<defs><clipPath id="stRingVorn"><rect x="-20" y="66" width="190" height="70" transform="rotate(-12 75 66)"/></clipPath></defs>' +
      '<ellipse cx="75" cy="66" rx="58" ry="15" fill="none" stroke="#ffcf4a" stroke-width="5" transform="rotate(-12 75 66)" clip-path="url(#stRingVorn)"/>' +
      '<circle cx="58" cy="79" r="2.4" fill="#ff5a6a"/><circle cx="92" cy="79" r="2.4" fill="#5aff9a"/>' +
      '</svg>';
    /* 3D-Startbildschirm: die echte Station genau dorthin schieben, wo sonst das Maskottchen steht (über dem Schriftzug) */
    function startVersatz() {
      if (!w3 || !w3.versatz) return;
      var sp = startBild && startBild.mit3D ? wurzel.querySelector('.sb-st3d') : null;
      if (!sp) { w3.versatz(0, 0); return; }
      // Größe ohne die Hereinplopp-Animation messen (offsetWidth/-Height kennen kein scale), die Mitte am Rahmen drumherum
      // (er wächst um seine eigene Mitte) – sonst gerät die Station zu klein, wenn früh gemessen wird (langsames Handy, eingebettet in eine App)
      var f = R.feld.getBoundingClientRect(), mk = sp.closest('.sb-maskott') || sp, m = mk.getBoundingClientRect(), sw = sp.offsetWidth, sh = sp.offsetHeight;
      if (!f.width || !sw || !sh) return;
      // Station so groß, dass sie den Platz über dem Schriftzug füllt, aber nie in ihn hineinragt (großer PC-Bildschirm!)
      if (w3.dock) w3.dock(true, Math.min(sh * 1.24, f.width * 0.8));
      w3.versatz((f.left + f.width / 2) - (m.left + m.width / 2), (f.top + f.height / 2) - (m.top + m.height / 2 - sh * 0.2));
    }
    function startKacheln() {
      if (!S.willkommen) return [];
      var offen = S.auftr ? S.auftr.liste.filter(function (q) { return q.fertig; }).length : 0, Lb = S.labor;
      return [
        { sym: '🛠️', text: 'Astillero', unter: '💎 ' + fmt(S.kristalle) + ' cristales', fn: function () { wtab = wtab === 'l' ? 'a' : wtab; zeigeWerft(); }, farbe: ['#5fd0ff', '#2b7fe0', '#174a9a'], titel: 'Hazte más fuerte para siempre con cristales' },
        { sym: '🔬', text: 'Laboratorio', unter: S.rekord < LAB_AB ? '🔒 con récord de oleada ' + LAB_AB : Lb.angebot ? '¡Hay cartas esperándote!' : 'Nivel ' + laborStufe(Lb.n) + ' · ' + Lb.n + (Lb.n === 1 ? ' carta' : ' cartas'),
          fn: function () { wtab = 'l'; zeigeWerft(); }, farbe: ['#7ff0e0', '#2ab8a8', '#137a70'], titel: 'Laboratorio: saca cartas que funcionan para siempre' },
        { sym: '🎯', text: 'Elegir oleada', unter: 'empieza donde quieras', fn: function () { vomStart = true; zeigeWahl(); }, farbe: ['#8fe08a', '#45b04a', '#2a7a2e'], titel: 'Empieza en cualquier oleada – incluso más allá de tu récord' },
        { sym: '📜', text: 'Misiones', unter: offen ? offen + ' listas – ¡recógelas!' : 'cristales extra', fn: function () { tab = 'q'; baueKarten(); }, farbe: ['#ffd65c', '#f4a21f', '#b56c10'], titel: 'Tareas extra con premio' },
        { sym: '🏆', text: 'Logros', unter: (S._eAnz || 0) + ' de ' + (ERF.length * 5) + ' niveles', fn: function () {
            tab = 'q'; baueKarten();
            setTimeout(function () { var e = R.liste.querySelector('.st-erf'); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'start' }); }, 60);
          }, farbe: ['#ff9ab0', '#e0506e', '#a02a44'], titel: 'Logros en 5 niveles – cada uno da más cristales para siempre' },
        { sym: '⚙️', text: 'Ajustes', unter: 'Sonido, imagen, ayuda', fn: function () { vomStart = true; zeigeMehr(); }, farbe: ['#c9a8ff', '#8a5ae0', '#5a32a8'], titel: 'Velocidad, sonido, disparos, 3D, reinicio y ayuda' }
      ];
    }
    function startLos() {
      if (!S.willkommen) { if (ovArt !== 'willkommen') zeigeWillkommen(); return; }   /* das Willkommen liegt darunter (oder kommt neu, falls vorher ein anderes Fenster offen war) */
      if (L && !L.tot) { if (L.fortsetzen || L.pause) weiter(); }   /* „Bereit?“ bleibt stehen: erst einkaufen */
      else neueRunde(1);
    }
    function zeigeStartbild() {
      if (!window.SpielStartbild || opts.ohneStartbild || startBild) return;
      vomStart = false;
      var laeuft = L && !L.tot, mit3D = !!w3;
      startBild = window.SpielStartbild.zeige(wurzel, {
        hintergrund: mit3D ? 'demo' : 'voll', z: 30, klasse: 'sb-sterne', css: START_CSS,
        welt: { a: '#2a3fa8', b: '#070b1d', c: '#4ad6ff', h: '#a9dcff', g: ['#9ff3ff', '#4aa8ff'], l: ['#6ef09a', '#22a35a', '#11683a'] },
        titel: 'Guardia|Estelar'.split('|').filter(Boolean), titelGroesse: [56],
        figurHtml: mit3D ? '<span class="sb-st3d"></span>' : STATION_SVG, deko: ['🪐', '☄️', '✨', '🛰️'], dekoZahl: mit3D ? 4 : 6,
        unter: S.klasse ? 'Tu estación ' + klasseName(S.klasse) + ' – ¡defiéndela oleada tras oleada!' : 'Defiende tu estación espacial – oleada tras oleada, ¡todo lo que puedas!',
        pillen: [{ sym: '💎', wert: fmt(S.kristalle), titel: 'Cristales para el Astillero' }, { sym: '🏆', wert: S.rekord ? 'Oleada ' + S.rekord : '–', titel: 'Tu récord' }],
        heim: opts.heim ? function () { speichern(); opts.heim(); } : null,
        haupt: { text: laeuft && (L.fortsetzen || L.pause) ? 'Seguir jugando' : 'Jugar', unter: laeuft ? 'Tu ronda te espera – oleada ' + L.welle : (S.rekord ? 'Tu récord: oleada ' + S.rekord : '¡Defiende la estación todo lo que puedas!'), fn: startLos },
        kacheln: startKacheln(),
        beimZu: function () { startBild = null; wurzel.classList.remove('st-start3d'); if (w3 && w3.versatz) { w3.versatz(0, 0); if (w3.dock) w3.dock(false); else w3.blickZurueck(); } groesse(); ui(); setTimeout(mitteVersatz, 30); }
      });
      if (startBild) { startBild.mit3D = mit3D; wurzel.classList.toggle('st-start3d', mit3D); if (mit3D) { if (w3.dock) w3.dock(true); else if (w3.blickMerken) w3.blickMerken(); } groesse(); startVersatz(); setTimeout(startVersatz, 450); }
    }
    /* 12.12.: Zurück und 🏠 im Spiel führen zum Startbildschirm – dort weiterspielen oder etwas anderes wählen (sein Wunsch) */
    function startDa() { return !!window.SpielStartbild && !(opts && opts.ohneStartbild); }
    function zumStart() {
      if (dead || startBild || !startDa()) return false;
      if (werftOffen()) schliesseWerft();
      if (L && L.laeuft && !L.pause && !L.tot) pausiere();
      speichern(); zeigeStartbild(); return !!startBild;
    }
    var START_CSS = '' +
      /* Weltraum: Sternenfeld in drei Ebenen + leuchtender Planet am Horizont */
      '.sb-voll.sb-sterne .sb-grund{background:radial-gradient(120% 70% at 50% 28%,#1f2f78 0%,#0b1033 55%,#03050f 100%)}' +
      '.sb-voll.sb-sterne .sb-grund::after{background:radial-gradient(1.6px 1.6px at 23px 41px,#fff,rgba(255,255,255,0)),radial-gradient(1.2px 1.2px at 97px 13px,#cfe8ff,rgba(255,255,255,0)),radial-gradient(1px 1px at 151px 88px,#fff,rgba(255,255,255,0)),radial-gradient(1.4px 1.4px at 61px 127px,#ffe9b0,rgba(255,255,255,0)),radial-gradient(1px 1px at 129px 152px,#fff,rgba(255,255,255,0)) 0 0/170px 170px,' +
        'radial-gradient(2px 2px at 40px 70px,#fff,rgba(255,255,255,0)),radial-gradient(1.6px 1.6px at 190px 30px,#bfe4ff,rgba(255,255,255,0)),radial-gradient(1.8px 1.8px at 120px 200px,#fff,rgba(255,255,255,0)) 0 0/260px 260px;animation:sbFunkel 3.2s ease-in-out 8 alternate}' +
      '@keyframes sbFunkel{to{opacity:.55}}' +
      /* 3D: die echte Station dreht sich hinter dem Titel, oben und unten sanft abgedunkelt */
      '.sb-demo.sb-sterne .sb-grund{background:linear-gradient(rgba(3,5,15,.8) 0%,rgba(3,5,15,.2) 20%,rgba(3,5,15,0) 34%,rgba(3,5,15,.12) 50%,rgba(3,5,15,.82) 66%,rgba(3,5,15,.95) 100%)}' +
      '.sb-demo.sb-sterne .sb-grund::after{display:none}' +
      '.sb-demo.sb-sterne .sb-strahl{display:none}' +
      '.sb-sterne .sb-st3d{display:block;width:172px;height:142px}' +
      '.sb-kurz.sb-sterne .sb-st3d{width:112px;height:92px}' +
      '.sb-quer.sb-sterne .sb-st3d{width:90px;height:74px}' +
      '.sb-sterne .sb-deko::before{content:"";position:absolute;left:-35%;width:170%;aspect-ratio:1;top:71%;border-radius:50%;background:radial-gradient(circle at 50% 0%,#7b6cff 0%,#3a2a9a 18%,#170f4a 40%,#090620 70%);box-shadow:0 -8px 50px rgba(130,140,255,.55),inset 0 6px 14px rgba(200,190,255,.6)}' +
      '.sb-quer.sb-sterne .sb-deko::before{top:70%;left:-10%;width:120%}' +
      /* Hologramm-Knöpfe: Glas, leuchtender Rand, abgeschrägte Ecken, feine Zeilen */
      '.sb-sterne .sb-kachel{background:linear-gradient(135deg,rgba(70,130,255,.34),rgba(20,30,90,.62));border-radius:0;box-shadow:inset 0 0 0 1.5px rgba(120,220,255,.8),inset 0 0 18px rgba(80,190,255,.25);' +
        'clip-path:polygon(13px 0,100% 0,100% calc(100% - 13px),calc(100% - 13px) 100%,0 100%,0 13px);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}' +
      '.sb-sterne .sb-kachel:active{transform:scale(.97);box-shadow:inset 0 0 0 1.5px #bff3ff,inset 0 0 24px rgba(80,190,255,.5)}' +
      '.sb-sterne .sb-kachel::before{left:0;right:0;top:0;bottom:0;height:auto;border-radius:0;background:repeating-linear-gradient(rgba(255,255,255,.05) 0 1px,rgba(255,255,255,0) 1px 4px)}' +
      '.sb-sterne .sb-ks{background:radial-gradient(circle,rgba(var(--scr),.25),rgba(var(--scr),0) 70%);border-radius:50%;box-shadow:inset 0 0 0 1.5px rgba(120,220,255,.55)}' +
      '.sb-sterne .sb-kt b{color:#e6f8ff;text-shadow:0 0 8px rgba(110,215,255,.85)}' +
      '.sb-sterne .sb-kt small{color:#9fdcff;text-shadow:none}' +
      '.sb-sterne .sb-heim,.sb-sterne .sb-pille{background:rgba(10,20,60,.6);border-color:rgba(120,220,255,.5)}' +
      '.sb-sterne .sb-pille b{color:#bff3ff}' +
      '.sb-sterne .sb-logo{transform:none;animation:sbLogo .7s cubic-bezier(.2,1.5,.4,1) .12s both}' +
      '.sb-sterne .sb-zl .sb-r{text-shadow:0 .08em 0 var(--sb),0 0 .35em rgba(74,214,255,.75)}' +
      '.sb-sterne .sb-figur svg{width:172px;height:142px}' +
      '.sb-sterne .sb-maskott{width:160px;height:150px}' +
      '.sb-kurz.sb-sterne .sb-figur svg{width:112px;height:92px}' +
      '.sb-quer.sb-sterne .sb-figur svg{width:90px;height:74px}' +
      /* Großer PC-Bildschirm: mehr Platz für die 3D-Station über dem Schriftzug */
      '@media (min-width:700px) and (min-height:640px){.sb-demo.sb-sterne:not(.sb-kurz):not(.sb-quer) .sb-st3d{width:clamp(172px,38vh,420px);height:clamp(142px,28vh,310px)}.sb-demo.sb-sterne:not(.sb-kurz):not(.sb-quer) .sb-maskott{width:auto;height:auto}}';

    // ── Los geht's ──
    starte3D();
    groesse();
    if (S.lauf) { L = ausDaten(S, S.lauf); L.fortsetzen = true; L.laeuft = false; L.wBonus = wochenende() ? 1.5 : 1; }
    baueKarten(); ui(); zeigeMitte();
    if (!S.willkommen) zeigeWillkommen();
    zeigeStartbild();
    raf = requestAnimationFrame(frame);

    return {
      destroy: function () {
        if (dead) return;
        if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); }
        if (L && L.tot && !L.abgerechnet) laufEnde(S, L);
        speichern();
        dead = true; cancelAnimationFrame(raf);
        wurzel.removeEventListener('click', klick);
        document.removeEventListener('visibilitychange', sichtbar);
        window.removeEventListener('resize', groesse);
        if (rbo) rbo.disconnect();
        if (w3) { try { w3.weg(); } catch (e) {} w3 = null; }
        try { if (ac) ac.close(); } catch (e) {}
        if (wurzel.parentNode) wurzel.parentNode.removeChild(wurzel);
      },
      zumStart: zumStart,
      /** Zurück-Taste: erst Fenster bzw. Werft schließen – danach darf die Seite gehen (die Runde ist gespeichert). */
      back: function () {
        if (startBild) return false;   /* Startbildschirm: die Seite darf gehen */
        if (ovArt) { schliesseOv(); return true; }
        if (werftOffen()) { schliesseWerft(); return true; }
        if (L && L.laeuft && !L.pause && !L.tot) pausiere();
        return zumStart();
      },
      _test: {
        S: function () { return S; },
        L: function () { return L; },
        schritt: function (sek, dt) { dt = dt || 0.05; for (var t = 0; t < sek && L && !L.tot; t += dt) { schritt(S, L, dt, ev); verarbeiteEv(); } if (L && L.tot && totT > 0) { totT = 0.0001; } ui(); },
        kaufe: function (id, n) { return kaufen(S, L, id, n || 1, ev); },
        werft: function (id) { return werftKaufen(S, id, L); },
        kristalle: function (n) { S.kristalle += n; ui(); },
        neu: function (w, wunsch) { neueRunde(w || 1, !!wunsch); },
        weiter: weiter, werftZeigen: zeigeWerft, mehr: zeigeMehr, hilfe: zeigeHilfe,
        tab: function (t) { tab = t; baueKarten(); },
        komet: function () { L.kometT = 0; L.welle = Math.max(3, L.welle); },
        fang: function () { var r = fangeKomet(S, L, ev); verarbeiteEv(); return r; },
        zeichnen: function () { var t0 = performance.now(); zeichne(0.016); return performance.now() - t0; },
        w3: function () { return w3; },
        ui: ui
      }
    };
  }

  window.Sternenwache = { start: start, _sim: simKarriere, _BAL: BAL, _fmt: fmt, _rechne: rechne, _UP: UP, _WERFT: WERFT, _LAB: LAB,
    _intern: { neuS: neuS, neuerLauf: neuerLauf, schritt: schritt, botKauf: botKauf, botWerft: botWerft, werte: werte, laufEnde: laufEnde,
      sichereAuftraege: sichereAuftraege, gHp: gHp, gDmg: gDmg, gLohn: gLohn, kristFuer: kristFuer, anzahl: anzahl, TYP: TYP } };
})();
