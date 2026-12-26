// Spiele-Ecke – Flipper-Halle: 10 eigene Flipper-Tische mit Rampen, Oberdeck, Multiball und Aufgaben.
// Echte Kugel-Physik, 3D-Bild wie am Automaten, Töne und Musik werden live erzeugt.
// Alles bleibt auf dem Gerät (ein Eintrag „spiele-ecke-flipper“ im Speicher: Rekorde, Einstellungen), nichts geht ins Internet.
/* Flipper-Halle – Teil 1: Physik.
   Die Kugel rollt auf dem schrägen Tisch (Einheiten: Tisch ~600 breit, Kugel-Radius 15).
   Wände sind dicke Linien, Pfosten und Bumper Kreise, die Flipper drehbare Keulen.
   Rampen und Drahtwege fährt die Kugel als „Schiene“ entlang (mit Steigung, Gefälle und Zurückrollen).
   Gerechnet wird in festen kleinen Schritten (960 je Sekunde), damit nichts durch Wände tunnelt. */
(function (FH) {
  'use strict';
  var DEG = Math.PI / 180;
  var BR = 15;            // Kugel-Radius
  var G = 1380;           // Hangabtrieb auf dem Tisch (Einheiten / s²) – 10.12.: „rollt einen Tick zu schnell“ → von 1500 runter
  var GZ = 13000;         // volle Erdanziehung – für das Hochfahren der Rampen
  var STEP = 1 / 960;
  var VMAX = 6500;
  var WUP = 27, WDOWN = 15;   // Flipper-Drehtempo (rad/s) beim Hochschlagen / Zurückfallen – 10.12.: „einen Zahn mehr Kraft“ (vorher 24)
  var MAT = {
    holz: { e: 0.45, mu: 0.02 },
    metall: { e: 0.40, mu: 0.015 },
    gummi: { e: 0.76, mu: 0.05 },
    plastik: { e: 0.50, mu: 0.02 },
    ziel: { e: 0.32, mu: 0.03 }
  };
  FH.K = { DEG: DEG, BR: BR, G: G, STEP: STEP };

  function bogen(cx, cy, r, a0, a1, n) {
    var p = [];
    for (var i = 0; i <= n; i++) {
      var a = (a0 + (a1 - a0) * i / n) * DEG;
      p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return p;
  }
  FH.bogen = bogen;

  function seg(ax, ay, bx, by, rr, mat) {
    var ex = bx - ax, ey = by - ay, m = MAT[mat] || MAT.metall;
    return { t: 's', ax: ax, ay: ay, bx: bx, by: by, ex: ex, ey: ey, ll: ex * ex + ey * ey || 1e-9, rr: rr, e: m.e, mu: m.mu, mat: mat, aktiv: true };
  }
  function kreis(x, y, R, mat) {
    var m = MAT[mat] || MAT.metall;
    return { t: 'c', x: x, y: y, R: R, e: m.e, mu: m.mu, mat: mat, aktiv: true };
  }
  function linie(a, b) {
    var ex = b[0] - a[0], ey = b[1] - a[1];
    return { ax: a[0], ay: a[1], bx: b[0], by: b[1], ex: ex, ey: ey, ll: ex * ex + ey * ey || 1e-9, _n: 0 };
  }

  function Welt(T) {
    this.T = T; this.W = T.W; this.H = T.H;
    this.koll = []; this.ausl = []; this.loecher = []; this.rails = {}; this.flipper = [];
    this.ziele = []; this.zielById = {}; this.spinner = []; this.bumper = []; this.schleudern = [];
    this.kugeln = []; this.zeit = 0; this.nId = 1; this.ausN = 0; this.wandT = 0;
    this.emit = function () {};
    this.frage = function () { return null; };
    this.bauen();
  }
  FH.Welt = Welt;
  var W = Welt.prototype;

  W.bauen = function () {
    var T = this.T, w = this;
    // Obere Ebenen (Plattformen über dem Spielfeld): Nummer → Höhe und Umriss. Alles mit „eb: n“ gehört zu Ebene n;
    // eine Kugel stößt nur mit Dingen ihrer eigenen Ebene zusammen. Rollt sie über eine offene Kante, fällt sie runter.
    this.ebenen = {};
    (T.ebenen || []).forEach(function (E, i) { var nr = E.nr || i + 1; E.nr = nr; w.ebenen[nr] = E; });
    (T.waende || []).forEach(function (wd) {
      var p = wd.p, rr = (wd.d || 8) / 2, mat = wd.mat || 'metall', n = p.length, m = wd.zu ? n : n - 1;
      for (var i = 0; i < m; i++) {
        var a = p[i], b = p[(i + 1) % n], s = seg(a[0], a[1], b[0], b[1], rr, mat);
        if (wd.ow) s.ow = wd.ow;
        if (wd.e != null) s.e = wd.e;
        if (wd.eb) s.eb = wd.eb;
        w.koll.push(s);
      }
    });
    (T.pfosten || []).forEach(function (pf) { var c = kreis(pf.x, pf.y, pf.r || 7, pf.mat || 'gummi'); if (pf.eb) c.eb = pf.eb; w.koll.push(c); });
    (T.bumper || []).forEach(function (bd) {
      var c = kreis(bd.x, bd.y, bd.r || 28, 'gummi');
      c.e = 0.45; c.kick = bd.kick || 1350; c.ev = 'bumper';
      c.obj = { def: bd, id: bd.id, blitz: 0, cd: 0, n: 0 };
      if (bd.eb) c.eb = bd.eb;
      w.bumper.push(c.obj); w.koll.push(c);
    });
    // Drehteller: eine sich drehende Scheibe im Boden, die die Kugel mitnimmt und herumschleudert
    this.teller = (T.teller || []).map(function (td) { return { def: td, id: td.id, x: td.x, y: td.y, r: td.r || 46, w: td.w || 7, a: 0, eb: td.eb || 0, an: td.an !== false }; });
    (T.schleudern || []).forEach(function (sd) {
      var o = { def: sd, id: sd.id, blitz: 0, cd: 0 };
      var f = seg(sd.a[0], sd.a[1], sd.c[0], sd.c[1], 3, 'gummi');
      f.kick = sd.kick || 1100; f.kickMin = 110; f.ev = 'schleuder'; f.obj = o;
      w.koll.push(f, seg(sd.a[0], sd.a[1], sd.b[0], sd.b[1], 3, 'gummi'), seg(sd.b[0], sd.b[1], sd.c[0], sd.c[1], 3, 'plastik'));
      [sd.a, sd.b, sd.c].forEach(function (q) { w.koll.push(kreis(q[0], q[1], 6, 'gummi')); });
      w.schleudern.push(o);
    });
    (T.ziele || []).forEach(function (zd) {
      var s = seg(zd.a[0], zd.a[1], zd.b[0], zd.b[1], zd.d ? zd.d / 2 : 4, 'ziel');
      var o = { def: zd, id: zd.id, art: zd.art || 'steh', bank: zd.bank, unten: false, koll: s, blitz: 0, cd: 0 };
      s.ev = 'ziel'; s.obj = o;
      if (zd.eb) s.eb = zd.eb;
      w.koll.push(s); w.ziele.push(o); w.zielById[zd.id] = o;
    });
    (T.flipper || []).forEach(function (fd) {
      w.flipper.push({ def: fd, id: fd.id, seite: fd.seite, x: fd.x, y: fd.y, len: fd.len || 86, r0: fd.r0 || 13, r1: fd.r1 || 7,
        ruhe: fd.ruhe * DEG, hoch: fd.hoch * DEG, a: fd.ruhe * DEG, w: 0, an: false, eb: fd.eb || 0 });
    });
    (T.spinner || []).forEach(function (sd) {
      var l = linie(sd.a, sd.b); l.typ = 'spin'; l.eb = sd.eb || 0;
      l.obj = { def: sd, id: sd.id, a: 0, w: 0, halb: 0 };
      w.spinner.push(l.obj); w.ausl.push(l);
    });
    (T.schalter || []).forEach(function (sd) { var l = linie(sd.a, sd.b); l.typ = 'sch'; l.id = sd.id; l.def = sd; l.eb = sd.eb || 0; w.ausl.push(l); });
    if (T.kickback) { var kb = T.kickback, l = linie(kb.a, kb.b); l.typ = 'kick'; l.id = kb.id || 'kickback'; l.def = kb; w.ausl.push(l); }
    (T.rampen || []).forEach(function (rd) {
      var R = w.baueRail(rd);
      if (rd.ein) { var l = linie(rd.ein[0], rd.ein[1]); l.typ = 'rampe'; l.rail = R; l.eb = rd.einEbene || 0; w.ausl.push(l); }
    });
    (T.loecher || []).forEach(function (ld) {
      w.loecher.push({ def: ld, id: ld.id, x: ld.x, y: ld.y, r: ld.r || 16, vmax: ld.vmax || 1500, eb: ld.eb || 0 });
    });
    var A = T.abschuss;
    if (A) {
      var ps = seg(A.x0, A.y, A.x1, A.y, 4, 'metall'); ps.e = 0.05; ps.plunger = true;
      this.plunger = { def: A, koll: ps, zug: 0, ziehen: false, rueck: 0 };
      this.koll.push(ps);
    }
    this.gitter();
  };

  W.baueRail = function (rd) {
    var p = rd.p, segs = [], s = 0;
    for (var i = 0; i < p.length - 1; i++) {
      var a = p[i], b = p[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
      var l3 = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, l2 = Math.sqrt(dx * dx + dy * dy) || 1e-6;
      segs.push({ x: a[0], y: a[1], z: a[2], dx: dx, dy: dy, dz: dz, len: l3, ux: dx / l2, uy: dy / l2, dyds: dy / l3, dzds: dz / l3, s0: s });
      s += l3;
    }
    var R = { id: rd.id, def: rd, segs: segs, L: s, fr: rd.art === 'draht' ? 110 : 240, ux0: segs[0].ux, uy0: segs[0].uy };
    this.rails[rd.id] = R;
    return R;
  };

  W.gitter = function () {
    var C = 40, w = this;
    this.C = C; this.gx0 = -100; this.gy0 = -100;
    this.gw = Math.ceil((this.W + 200) / C); this.gh = Math.ceil((this.H + 200) / C);
    var n = this.gw * this.gh;
    this.zellen = []; this.azellen = [];
    for (var i = 0; i < n; i++) { this.zellen.push([]); this.azellen.push([]); }
    function rein(liste, o, x0, y0, x1, y1) {
      var i0 = Math.max(0, Math.floor((x0 - w.gx0) / C)), i1 = Math.min(w.gw - 1, Math.floor((x1 - w.gx0) / C));
      var j0 = Math.max(0, Math.floor((y0 - w.gy0) / C)), j1 = Math.min(w.gh - 1, Math.floor((y1 - w.gy0) / C));
      for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) liste[j * w.gw + i].push(o);
    }
    this.koll.forEach(function (c) {
      var m = BR + 3;
      if (c.t === 's') {
        var ex = c.rr + m + (c.plunger ? 60 : 0);
        rein(w.zellen, c, Math.min(c.ax, c.bx) - ex, Math.min(c.ay, c.by) - ex, Math.max(c.ax, c.bx) + ex, Math.max(c.ay, c.by) + ex);
      } else rein(w.zellen, c, c.x - c.R - m, c.y - c.R - m, c.x + c.R + m, c.y + c.R + m);
    });
    this.ausl.forEach(function (l) {
      var m = 12;
      rein(w.azellen, l, Math.min(l.ax, l.bx) - m, Math.min(l.ay, l.by) - m, Math.max(l.ax, l.bx) + m, Math.max(l.ay, l.by) + m);
    });
  };
  W.zelle = function (x, y) {
    var i = Math.floor((x - this.gx0) / this.C), j = Math.floor((y - this.gy0) / this.C);
    if (i < 0 || j < 0 || i >= this.gw || j >= this.gh) return -1;
    return j * this.gw + i;
  };

  // ───────── Kugeln ─────────
  W.neueKugel = function (x, y, vx, vy) {
    var b = { id: this.nId++, x: x, y: y, vx: vx || 0, vy: vy || 0, px: x, py: y, modus: 'feld', z: 0, still: 0, rail: null, s: 0, v: 0, k: 0, loch: null, halt: 0, eb: 0, fz: 0 };
    this.kugeln.push(b);
    return b;
  };
  W.imSpiel = function () {
    var n = 0;
    for (var i = 0; i < this.kugeln.length; i++) if (this.kugeln[i].modus !== 'weg') n++;
    return n;
  };
  W.imKanal = function (b) {
    var A = this.T.abschuss;
    return !!A && b.modus === 'feld' && b.x > A.x0 - 4 && b.x < A.x1 + 4 && b.y > A.kanalY;
  };
  /** Kugel liegt ruhig auf der Abschussfeder? */
  W.bereit = function () {
    var A = this.T.abschuss; if (!A) return null;
    for (var i = 0; i < this.kugeln.length; i++) {
      var b = this.kugeln[i];
      if (this.imKanal(b) && b.y > A.y - BR - 30 && Math.abs(b.vy) < 120) return b;
    }
    return null;
  };

  // ───────── Ein Zeitschritt ─────────
  W.schritt = function (dt) {
    this.zeit += dt;
    var i, f;
    for (i = 0; i < this.flipper.length; i++) {
      f = this.flipper[i];
      var tgt = f.an ? f.hoch : f.ruhe, diff = tgt - f.a;
      if (diff === 0) { f.w = 0; continue; }
      var sp = (f.an ? WUP : WDOWN) * dt;
      if (Math.abs(diff) <= sp) { f.w = diff / dt; f.a = tgt; }
      else { var sg = diff > 0 ? 1 : -1; f.a += sg * sp; f.w = sg * sp / dt; }
    }
    var pl = this.plunger;
    if (pl) {
      if (pl.ziehen) pl.zug = Math.min(1, pl.zug + dt / 0.9);
      pl.koll.ay = pl.koll.by = pl.def.y + pl.zug * 40;
      if (pl.rueck > 0) pl.rueck = Math.max(0, pl.rueck - dt * 6);
    }
    for (i = 0; i < this.spinner.length; i++) {
      var o = this.spinner[i];
      if (o.w !== 0) {
        o.a += o.w * dt;
        o.w *= (1 - 0.55 * dt);
        if (Math.abs(o.w) < 1.2) {   // langsam: pendelt aus und hängt wieder senkrecht
          var ziel = Math.round(o.a / Math.PI) * Math.PI;
          o.a += (ziel - o.a) * Math.min(1, dt * 6);
          if (Math.abs(o.w) < 0.4 && Math.abs(ziel - o.a) < 0.01) { o.w = 0; o.a = ziel; }
        }
        var h = Math.floor(o.a / Math.PI + 0.5);
        if (h !== o.halb) { o.halb = h; this.emit('spinner', { id: o.id, obj: o }); }
      }
    }
    for (i = 0; i < this.teller.length; i++) { var tl = this.teller[i]; if (tl.an) tl.a += tl.w * dt; }
    var K = this.kugeln;
    for (i = 0; i < K.length; i++) {
      var b = K[i];
      if (b.modus === 'feld') this.feldSchritt(b, dt);
      else if (b.modus === 'rail') this.railSchritt(b, dt);
      else if (b.modus === 'loch') {
        if (b.halt < 1e8) { b.halt -= dt; if (b.halt <= 0) this.auswurf(b); }
      }
    }
    // Kugeln untereinander
    for (i = 0; i < K.length; i++) {
      var a = K[i]; if (a.modus !== 'feld') continue;
      for (var j = i + 1; j < K.length; j++) {
        var c = K[j]; if (c.modus !== 'feld' || c.eb !== a.eb) continue;
        var dx = c.x - a.x, dy = c.y - a.y, d2 = dx * dx + dy * dy;
        if (d2 >= 4 * BR * BR || d2 < 1e-9) continue;
        var d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ov = (2 * BR - d) / 2;
        a.x -= nx * ov; a.y -= ny * ov; c.x += nx * ov; c.y += ny * ov;
        var rel = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
        if (rel < 0) {
          var imp = -(1 + 0.9) * rel / 2;
          a.vx -= imp * nx; a.vy -= imp * ny; c.vx += imp * nx; c.vy += imp * ny;
          if (-rel > 300) this.emit('klack', { v: -rel });
        }
      }
    }
    for (i = K.length - 1; i >= 0; i--) if (K[i].modus === 'weg') K.splice(i, 1);
  };

  W.feldSchritt = function (b, dt) {
    b.px = b.x; b.py = b.y;
    b.vy += G * dt;
    var damp = 1 - 0.07 * dt;
    b.vx *= damp; b.vy *= damp;
    var s2 = b.vx * b.vx + b.vy * b.vy;
    if (s2 > VMAX * VMAX) { var fk = VMAX / Math.sqrt(s2); b.vx *= fk; b.vy *= fk; }
    // Drehteller: nimmt die Kugel mit (ihre Geschwindigkeit nähert sich der der Scheibe an dieser Stelle)
    var eb = b.eb, i, tl;
    for (i = 0; i < this.teller.length; i++) {
      tl = this.teller[i];
      if (!tl.an || tl.eb !== eb) continue;
      var tx = b.x - tl.x, ty = b.y - tl.y;
      if (tx * tx + ty * ty > tl.r * tl.r) continue;
      var k = Math.min(1, (tl.def.griff || 2.6) * dt);
      b.vx += (-tl.w * ty - b.vx) * k; b.vy += (tl.w * tx - b.vy) * k;
    }
    if (b.fz > 0) b.fz = Math.max(0, b.fz - dt * 420);   // fällt gerade von einer Plattform (nur fürs Bild)
    b.x += b.vx * dt; b.y += b.vy * dt;
    var z = this.zelle(b.x, b.y);
    if (z >= 0) {
      var L = this.zellen[z];
      for (i = 0; i < L.length; i++) {
        var c = L[i];
        if (!c.aktiv || (c.eb || 0) !== eb) continue;
        if (c.t === 's') this.segStoss(b, c); else this.kreisStoss(b, c);
      }
    }
    for (i = 0; i < this.flipper.length; i++) if (this.flipper[i].eb === eb) this.flipStoss(b, this.flipper[i]);
    // Auslöser (Schalter, Spinner, Rampen-Eingänge, Kickback)
    var z0 = this.zelle(b.px, b.py), n = ++this.ausN;
    if (z0 >= 0) this.pruefeAusl(b, this.azellen[z0], n);
    if (z >= 0 && z !== z0) this.pruefeAusl(b, this.azellen[z], n);
    if (b.modus !== 'feld') return;
    // Löcher
    for (i = 0; i < this.loecher.length; i++) {
      var h = this.loecher[i], dx = b.x - h.x, dy = b.y - h.y, d2 = dx * dx + dy * dy;
      if (h.eb !== eb || h.def.nurAus) continue;   // nurAus = nur ein Auswurf (Tunnel-Ende), fängt selbst nichts
      if (d2 < h.r * h.r) {
        var rein = h.def.rein, sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);   // Nische: fängt nur Kugeln, die aus dieser Richtung hineinrollen
        if (rein && b.vx * rein[0] + b.vy * rein[1] <= (h.def.reinMin || 0) * sp) continue;
        if (sp < h.vmax || d2 < h.r * h.r * 0.3) { this.fang(b, h); return; }
      }
    }
    // Plattform verlassen (offene Kante) → fällt aufs Spielfeld darunter
    if (eb && !this.aufEbene(b, eb)) {
      b.fz = this.ebenen[eb] ? this.ebenen[eb].z : 0; b.eb = 0; b.still = 0;
      this.emit('ebeneRunter', { kugel: b, eb: eb });
      return;
    }
    // Abfluss
    if (b.y > this.H + 2 * BR) { b.modus = 'weg'; this.emit('abfluss', { kugel: b }); return; }
    // Sicherheitsnetz: aus dem Tisch geflogen?
    if (!(b.x > -40 && b.x < this.W + 40 && b.y > -60) || b.x !== b.x || b.y !== b.y) {
      this.zurAbschuss(b);
      this.emit('rausgeflogen', { kugel: b });
      return;
    }
    // hängt die Kugel irgendwo fest?
    if (b.vx * b.vx + b.vy * b.vy < 144) b.still += dt; else b.still = 0;
    if (b.still > 3.2) {
      b.still = 0;
      if (this.imKanal(b) || this.wiege(b)) return;
      b.vy -= 520; b.vx += (Math.random() - 0.5) * 500;
      this.emit('haengt', { kugel: b });
    }
  };
  /** Liegt die Kugel auf einem Flipper? Hochgehalten (gewollt festgehalten) oder einfach aufliegend – dann kann der Spieler
      sie jederzeit selbst spielen, also wird sie nie als „hängt fest“ weggeschubst (10.12.: „kurz bevor ich flippern möchte,
      zappelt die Kugel weg“). */
  W.wiege = function (b) {
    for (var i = 0; i < this.flipper.length; i++) {
      var f = this.flipper[i];
      if (f.eb !== b.eb) continue;
      if (f.an && Math.abs(b.x - f.x) < f.len + 20 && Math.abs(b.y - f.y) < 70) return true;
      var ca = Math.cos(f.a), sa = Math.sin(f.a), t = ((b.x - f.x) * ca + (b.y - f.y) * sa) / f.len;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      var dx = b.x - f.x - ca * f.len * t, dy = b.y - f.y - sa * f.len * t, rad = f.r0 + (f.r1 - f.r0) * t + BR + 4;
      if (dx * dx + dy * dy < rad * rad) return true;
    }
    return false;
  };
  /** Ist die Kugel noch über der Fläche ihrer Plattform? (Umriss = Vieleck p; ein wenig Rand zählt noch dazu) */
  W.aufEbene = function (b, eb) {
    var E = this.ebenen[eb]; if (!E) return false;
    var p = E.p, x = b.x, y = b.y, drin = false;
    for (var i = 0, j = p.length - 1; i < p.length; j = i++) {
      if (((p[i][1] > y) !== (p[j][1] > y)) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) drin = !drin;
    }
    return drin;
  };
  W.zurAbschuss = function (b) {
    var A = this.T.abschuss;
    b.modus = 'feld'; b.rail = null; b.loch = null; b.eb = 0; b.fz = 0;
    b.x = A.kx; b.y = A.ky; b.vx = 0; b.vy = 0; b.px = b.x; b.py = b.y; b.still = 0;
  };

  W.stoss = function (b, nx, ny, pen, e, mu, c) {
    b.x += nx * pen; b.y += ny * pen;
    var vn = b.vx * nx + b.vy * ny;
    if (vn >= 0) return 0;
    if (vn > -45) e = 0;
    var tx = b.vx - vn * nx, ty = b.vy - vn * ny, tl = Math.sqrt(tx * tx + ty * ty), k = 1;
    // Reibung höchstens so stark, wie die Kugel gerade gegen die Wand drückt: Stöße bremsen wie bisher, aber wer nur an einer
    // Führung entlangrollt (z. B. die Rinne hinunter zum Flipper), wird nicht mehr wie in Honig abgebremst (10.12.)
    if (tl > 1e-9) k = 1 - Math.min(mu * tl, 0.2 * (1 + e) * -vn) / tl;
    b.vx = tx * k - e * vn * nx;
    b.vy = ty * k - e * vn * ny;
    var gekickt = false;
    if (c.kick && -vn > (c.kickMin || 0)) {
      var out = b.vx * nx + b.vy * ny;
      if (out < c.kick) { b.vx += (c.kick - out) * nx; b.vy += (c.kick - out) * ny; }
      gekickt = true;
    }
    if (c.ev && c.obj) {
      var o = c.obj;
      if (c.ev === 'schleuder' && !gekickt) { if (-vn > 250) this.emit('wand', { v: -vn, mat: 'gummi' }); return -vn; }
      if (this.zeit > o.cd) {
        o.cd = this.zeit + 0.08;
        o.blitz = 1;
        if (c.ev === 'ziel' && o.art === 'fall') {
          if (o.unten || -vn < 60) return -vn;
          o.unten = true; c.aktiv = false;
        }
        this.emit(c.ev, { obj: o, id: o.id, v: -vn, kugel: b, bank: o.bank });
      }
    } else if (-vn > 260 && this.zeit > this.wandT) {
      this.wandT = this.zeit + 0.03;
      this.emit('wand', { v: -vn, mat: c.mat });
    }
    return -vn;
  };

  W.segStoss = function (b, c) {
    var t = ((b.x - c.ax) * c.ex + (b.y - c.ay) * c.ey) / c.ll;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    var qx = c.ax + c.ex * t, qy = c.ay + c.ey * t, dx = b.x - qx, dy = b.y - qy, R = c.rr + BR, d2 = dx * dx + dy * dy;
    if (d2 >= R * R) return;
    if (c.ow) {   // Einweg-Tor: nur von der festen Seite aus eine Wand
      var seite = (b.px - c.ax) * c.ow[0] + (b.py - c.ay) * c.ow[1];
      if (seite < 0) return;
    }
    var d = Math.sqrt(d2), nx, ny;
    if (d < 1e-6) { var l = Math.sqrt(c.ll); nx = -c.ey / l; ny = c.ex / l; }
    else { nx = dx / d; ny = dy / d; }
    this.stoss(b, nx, ny, R - d, c.e, c.mu, c);
  };
  W.kreisStoss = function (b, c) {
    var dx = b.x - c.x, dy = b.y - c.y, R = c.R + BR, d2 = dx * dx + dy * dy;
    if (d2 >= R * R) return;
    var d = Math.sqrt(d2), nx, ny;
    if (d < 1e-6) { nx = 0; ny = -1; } else { nx = dx / d; ny = dy / d; }
    this.stoss(b, nx, ny, R - d, c.e, c.mu, c);
  };
  W.flipStoss = function (b, f) {
    var ca = Math.cos(f.a), sa = Math.sin(f.a), ex = f.len * ca, ey = f.len * sa;
    var t = ((b.x - f.x) * ex + (b.y - f.y) * ey) / (f.len * f.len);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    var px = f.x + ex * t, py = f.y + ey * t, rad = f.r0 + (f.r1 - f.r0) * t;
    var dx = b.x - px, dy = b.y - py, R = rad + BR, d2 = dx * dx + dy * dy;
    if (d2 >= R * R) return;
    var d = Math.sqrt(d2), nx, ny;
    if (d < 1e-6) { nx = 0; ny = -1; } else { nx = dx / d; ny = dy / d; }
    var qx = px + nx * rad, qy = py + ny * rad;
    var svx = -f.w * (qy - f.y), svy = f.w * (qx - f.x);
    b.x += nx * (R - d); b.y += ny * (R - d);
    var rvx = b.vx - svx, rvy = b.vy - svy, vn = rvx * nx + rvy * ny;
    if (vn >= 0) return;
    var e = vn > -60 ? 0 : 0.42, mu = 0.06;
    var tx = rvx - vn * nx, ty = rvy - vn * ny, tl = Math.sqrt(tx * tx + ty * ty), k = 1;
    // Reibung am Flipper-Gummi: höchstens so stark, wie die Kugel gerade gegen den Flipper drückt. Bei einem Schlag bleibt sie
    // wie bisher; liegt die Kugel nur auf und rollt, bremst fast nichts mehr (10.12.: „als würde sie kleben“ – vorher kroch
    // sie mit Schneckentempo den Flipper hinunter)
    if (tl > 1e-9) k = 1 - Math.min(mu * tl, 0.12 * (1 + e) * -vn) / tl;
    rvx = tx * k - e * vn * nx; rvy = ty * k - e * vn * ny;
    b.vx = rvx + svx; b.vy = rvy + svy;
    if (-vn > 200) this.emit('flipperTreffer', { v: -vn, id: f.id });
  };

  W.pruefeAusl = function (b, L, n) {
    for (var i = 0; i < L.length; i++) {
      var l = L[i];
      if (l._n === n) continue;
      l._n = n;
      if ((l.eb || 0) !== b.eb) continue;
      var s0 = l.ex * (b.py - l.ay) - l.ey * (b.px - l.ax), s1 = l.ex * (b.y - l.ay) - l.ey * (b.x - l.ax);
      if (s0 === s1 || (s0 > 0) === (s1 > 0)) continue;
      var f = s0 / (s0 - s1), ix = b.px + (b.x - b.px) * f, iy = b.py + (b.y - b.py) * f;
      var t = ((ix - l.ax) * l.ex + (iy - l.ay) * l.ey) / l.ll;
      if (t < -0.02 || t > 1.02) continue;
      var dir = s1 > 0 ? 1 : -1;
      if (l.typ === 'sch') this.emit('schalter', { id: l.id, dir: dir, kugel: b });
      else if (l.typ === 'spin') {
        var len = Math.sqrt(l.ll), quer = Math.abs((b.vx * -l.ey + b.vy * l.ex) / len);
        var o = l.obj;
        o.w += dir * quer * 0.014;
        if (o.w > 70) o.w = 70; if (o.w < -70) o.w = -70;
        b.vx *= 0.96; b.vy *= 0.96;
      } else if (l.typ === 'kick') {
        if (b.vy > 0 && this.frage('kickback', { kugel: b })) {
          var v = l.def.v || [0, -2600];
          b.vx = v[0]; b.vy = v[1];
          this.emit('kickback', { kugel: b });
        }
      } else if (l.typ === 'rampe') {
        var R = l.rail, vin = b.vx * R.ux0 + b.vy * R.uy0;
        if (vin > 0) { this.aufRail(b, R, Math.sqrt(b.vx * b.vx + b.vy * b.vy) * 0.95, 0); return; }
      }
    }
  };

  // ───────── Löcher (Kugel wird gefangen, gehalten, wieder ausgeworfen) ─────────
  W.fang = function (b, h) {
    b.modus = 'loch'; b.loch = h; b.x = h.x; b.y = h.y; b.vx = 0; b.vy = 0; b.still = 0;
    var halt = this.frage('loch', { id: h.id, kugel: b });
    if (halt === 'weg') { b.modus = 'weg'; b.halt = 0; }
    else b.halt = halt == null ? 0.9 : halt;
    this.emit('loch', { id: h.id, kugel: b });
  };
  /** Kugel aus dem Loch werfen (auch vorzeitig von den Regeln aus). */
  W.auswurf = function (b) {
    var h = b.loch; if (!h) return;
    // Tunnel: die Kugel ist unter dem Tisch zu einem anderen Loch gerollt und kommt dort heraus (oder fährt im Kugel-Aufzug hoch)
    if (h.def.nach) { var h2 = this.lochById(h.def.nach); if (h2) { h = h2; b.x = h.x; b.y = h.y; } }
    var d = h.def, a = d.aus || [0, 800];
    b.loch = null; b.modus = 'feld'; b.still = 0; b.eb = h.eb; b.fz = 0;
    if (a.rampe) { this.aufRail(b, this.rails[a.rampe], a.v || 1800, 0); }
    else {
      var j = 1 + (Math.random() - 0.5) * 0.08, L = Math.sqrt(a[0] * a[0] + a[1] * a[1]) || 1;
      b.vx = a[0] * j + (Math.random() - 0.5) * 30; b.vy = a[1] * j;
      b.x = h.x + a[0] / L * (h.r + 3); b.y = h.y + a[1] / L * (h.r + 3);
      b.px = b.x; b.py = b.y;
    }
    this.emit('auswurf', { id: h.id, kugel: b });
  };
  /** Neue Kugel direkt in ein Loch legen (z. B. für den Multiball aus der Sperre). */
  W.kugelInLoch = function (id, halt) {
    for (var i = 0; i < this.loecher.length; i++) if (this.loecher[i].id === id) {
      var h = this.loecher[i], b = this.neueKugel(h.x, h.y, 0, 0);
      b.modus = 'loch'; b.loch = h; b.halt = halt == null ? 0.5 : halt; b.eb = h.eb;
      return b;
    }
    return null;
  };
  W.lochById = function (id) {
    for (var i = 0; i < this.loecher.length; i++) if (this.loecher[i].id === id) return this.loecher[i];
    return null;
  };

  // ───────── Rampen und Drahtwege ─────────
  W.aufRail = function (b, R, v, s) {
    b.modus = 'rail'; b.rail = R; b.s = s; b.v = Math.min(v, 4200); b.k = 0;
    this.railPos(b);
    this.emit('rampeRein', { id: R.id, kugel: b });
  };
  W.railPos = function (b) {
    var R = b.rail, sg = R.segs, k = b.k;
    while (k < sg.length - 1 && b.s > sg[k].s0 + sg[k].len) k++;
    while (k > 0 && b.s < sg[k].s0) k--;
    b.k = k;
    var g = sg[k], f = (b.s - g.s0) / g.len;
    f = f < 0 ? 0 : f > 1 ? 1 : f;
    b.x = g.x + g.dx * f; b.y = g.y + g.dy * f; b.z = g.z + g.dz * f;
    return g;
  };
  W.railSchritt = function (b, dt) {
    var R = b.rail, sg = R.segs, g = sg[b.k];
    var ag = G * g.dyds - GZ * g.dzds, a = ag;
    if (Math.abs(b.v) > 5) a -= R.fr * (b.v > 0 ? 1 : -1);
    else if (Math.abs(ag) < 120) a = 300;   // nie auf einem flachen Stück liegen bleiben
    b.v += a * dt;
    if (b.v > 4200) b.v = 4200; if (b.v < -4200) b.v = -4200;
    b.s += b.v * dt;
    if (b.s >= R.L) {
      var last = sg[sg.length - 1];
      b.modus = 'feld'; b.rail = null; b.z = 0; b.eb = R.def.nachEbene || 0; b.fz = 0;
      b.x = last.x + last.dx; b.y = last.y + last.dy; b.px = b.x; b.py = b.y;
      var v = Math.max(200, b.v);
      if (R.def.ausVmax) v = Math.min(v, R.def.ausVmax);   // z. B. sanft auf einer Plattform absetzen
      b.vx = last.ux * v; b.vy = last.uy * v;
      this.emit('rampe', { id: R.id, kugel: b });
      return;
    }
    if (b.s <= 0) {
      var g0 = sg[0];
      b.modus = 'feld'; b.rail = null; b.z = 0; b.eb = R.def.einEbene || 0; b.fz = 0;
      b.x = g0.x - g0.ux * 3; b.y = g0.y - g0.uy * 3; b.px = b.x; b.py = b.y;
      b.vx = g0.ux * b.v; b.vy = g0.uy * b.v;
      this.emit('rampeZurueck', { id: R.id, kugel: b });
      return;
    }
    this.railPos(b);
  };

  // ───────── Abschuss und Rütteln ─────────
  W.ziehen = function (an) {
    var pl = this.plunger; if (!pl) return;
    if (an) { pl.ziehen = true; return; }
    if (!pl.ziehen) return;
    pl.ziehen = false;
    this.abschiessen(pl.zug);
  };
  W.abschiessen = function (staerke) {
    var pl = this.plunger; if (!pl) return false;
    var A = pl.def, v = (A.vmin || 1900) + staerke * ((A.vmax || 3400) - (A.vmin || 1900)), los = false;
    for (var i = 0; i < this.kugeln.length; i++) {
      var b = this.kugeln[i];
      if (this.imKanal(b) && b.y > A.y - BR - 34) {
        b.vy = -v * (1 + (Math.random() - 0.5) * 0.025); b.vx = 0; b.y = Math.min(b.y, A.y - BR - 4); los = true;
      }
    }
    pl.rueck = pl.zug; pl.zug = 0; pl.ziehen = false;
    pl.koll.ay = pl.koll.by = A.y;
    if (los) this.emit('abschuss', { staerke: staerke });
    return los;
  };
  W.schubs = function (richtung) {
    for (var i = 0; i < this.kugeln.length; i++) {
      var b = this.kugeln[i];
      if (b.modus !== 'feld' || this.imKanal(b)) continue;
      b.vx += richtung * 150 + (Math.random() - 0.5) * 60;
      b.vy -= 170;
    }
  };

  // ───────── Fallziele ─────────
  W.bankHoch = function (bank) {
    var w = this;
    this.ziele.forEach(function (o) {
      if (o.bank !== bank || o.art !== 'fall' || !o.unten) return;
      // liegt gerade eine Kugel auf dem Ziel? Dann ein Stückchen wegschieben, damit sie nicht drin steckt.
      w.kugeln.forEach(function (b) {
        if (b.modus !== 'feld') return;
        var c = o.koll, t = ((b.x - c.ax) * c.ex + (b.y - c.ay) * c.ey) / c.ll;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        var dx = b.x - (c.ax + c.ex * t), dy = b.y - (c.ay + c.ey * t);
        if (dx * dx + dy * dy < (BR + 6) * (BR + 6)) { b.y += dy >= 0 ? 12 : -12; }
      });
      o.unten = false; o.koll.aktiv = true; o.blitz = 1;
    });
  };
  W.bankRunter = function (bank) {
    this.ziele.forEach(function (o) { if (o.bank === bank && o.art === 'fall') { o.unten = true; o.koll.aktiv = false; } });
  };
  W.bankFertig = function (bank) {
    var alle = true, irgend = false;
    this.ziele.forEach(function (o) { if (o.bank === bank) { irgend = true; if (!o.unten) alle = false; } });
    return irgend && alle;
  };
})(window.FlipperHalle = window.FlipperHalle || {});
/* Flipper-Halle – Teil 2: Bild in 3D-Optik.
   Man schaut schräg von vorn auf den Tisch (wie am echten Automaten). Das flache Spielfeld wird einmal gemalt
   und perspektivisch verzerrt; Wände, Pfosten, Bumper, Flipper, Rampen und Kugeln bekommen echte Höhe.
   Was sich nicht bewegt, wird nur bei Größenänderung neu gezeichnet – pro Bild kommen nur Kugeln, Flipper,
   Lichter und Ziele dazu. */
(function (FH) {
  'use strict';
  var DEG = Math.PI / 180, TAU = Math.PI * 2;

  function cv(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); c.getContext('2d', { willReadFrequently: true }); return c; }
  function rgb(hex) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mische(a, b, t) {
    var A = rgb(a), B = rgb(b);
    return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * t) + ',' + Math.round(A[1] + (B[1] - A[1]) * t) + ',' + Math.round(A[2] + (B[2] - A[2]) * t) + ')';
  }
  function hex(a, b, t) {
    var A = rgb(a), B = rgb(b), r = '#';
    for (var i = 0; i < 3; i++) { var v = Math.round(A[i] + (B[i] - A[i]) * t); r += (v < 16 ? '0' : '') + v.toString(16); }
    return r;
  }
  function rgba(c, a) { var A = rgb(c); return 'rgba(' + A[0] + ',' + A[1] + ',' + A[2] + ',' + a + ')'; }
  function hell(c, t) { return hex(c, '#ffffff', t); }
  function dunkel(c, t) { return hex(c, '#000000', t); }
  FH.farbe = { rgb: rgb, mische: mische, hex: hex, rgba: rgba, hell: hell, dunkel: dunkel };
  FH.cv = cv;

  /** kleiner Zufallsgenerator mit festem Startwert – damit die Kunst immer gleich aussieht */
  function rng(seed) {
    var s = seed >>> 0 || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  FH.rng = rng;

  // ───────── Kamera ─────────
  function Kamera(T, w, h) {
    this.W = T.W; this.H = T.H; this.M = T.rand || 34; this.D = 2.6 * T.H;
    // Kippwinkel: so schräg wie möglich (3D), aber der Tisch soll dabei kaum kleiner werden
    var res = [], kmax = 0, i;
    for (var ph = 18; ph <= 44; ph += 2) { var r = this.passe(ph * DEG, w, h); res.push(r); if (r.k > kmax) kmax = r.k; }
    var wahl = res[0];
    for (i = 0; i < res.length; i++) if (res[i].k >= kmax * 0.965 && res[i].phi >= 24 * DEG - 1e-6) wahl = res[i];
    if (wahl.phi < 24 * DEG - 1e-6) wahl = res[3];
    this.phi = wahl.phi; this.cos = wahl.c; this.sin = wahl.s; this.k = wahl.k; this.ox = wahl.ox; this.oy = wahl.oy;
  }
  Kamera.prototype.passe = function (phi, w, h) {
    var c = Math.cos(phi), s = Math.sin(phi), D = this.D, M = this.M, W = this.W, H = this.H, mx = M * 0.3;
    // unten (nah, durch die Perspektive am breitesten) darf vom Holzrand seitlich etwas abgeschnitten werden
    var pts = [[-M, -M, 0], [W + M, -M, 0], [-mx, H + M, 0], [W + mx, H + M, 0], [-M, -M, 50], [W + M, -M, 50], [-mx, H + M, 40], [W + mx, H + M, 40]];
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], X = p[0] - W / 2, Y = p[1] - H / 2, Z = p[2], dep = D - Y * s - Z * c, f = D / dep;
      var sx = X * f, sy = (Y * c - Z * s) * f;
      if (sx < x0) x0 = sx; if (sx > x1) x1 = sx; if (sy < y0) y0 = sy; if (sy > y1) y1 = sy;
    }
    var k = Math.min(w / (x1 - x0), h * 0.995 / (y1 - y0));
    return { phi: phi, c: c, s: s, k: k, ox: (w - (x0 + x1) * k) / 2, oy: (h - (y0 + y1) * k) / 2 };
  };
  Kamera.prototype.P = function (x, y, z) {
    var X = x - this.W / 2, Y = y - this.H / 2, dep = this.D - Y * this.sin - z * this.cos, f = this.k * this.D / dep;
    return [this.ox + X * f, this.oy + (Y * this.cos - z * this.sin) * f, f];
  };
  Kamera.prototype.tiefe = function (x, y, z) { return this.D - (y - this.H / 2) * this.sin - z * this.cos; };
  FH.Kamera = Kamera;

  // ───────── Formen der Lichter (Einsätze im Spielfeld) ─────────
  function lichtForm(L) {
    var g = L.g || 10, w = (L.w || 0) * DEG, pts, i;
    switch (L.form) {
      case 'pfeil': pts = [[0, -1.55], [1.05, 0.7], [0, 0.25], [-1.05, 0.7]]; break;
      case 'dreieck': pts = [[0, -1.05], [0.95, 0.7], [-0.95, 0.7]]; break;
      case 'rechteck': var a = (L.g2 || g * 0.55) / g; pts = [[-1, -a], [1, -a], [1, a], [-1, a]]; break;
      case 'raute': pts = [[0, -1.25], [0.8, 0], [0, 1.25], [-0.8, 0]]; break;
      case 'stern': pts = []; for (i = 0; i < 10; i++) { var r = i % 2 ? 0.48 : 1.15, an = -Math.PI / 2 + i * Math.PI / 5; pts.push([Math.cos(an) * r, Math.sin(an) * r]); } break;
      default: pts = []; for (i = 0; i < 20; i++) pts.push([Math.cos(i / 20 * TAU), Math.sin(i / 20 * TAU)]);
    }
    var cw = Math.cos(w), sw = Math.sin(w);
    return pts.map(function (p) { return [L.x + (p[0] * cw - p[1] * sw) * g, L.y + (p[0] * sw + p[1] * cw) * g]; });
  }
  FH.lichtForm = lichtForm;

  // ───────── Hilfen für die Tisch-Kunst (flach, in Tisch-Koordinaten) ─────────
  var KH = {
    rng: rng, rgba: rgba, hell: hell, dunkel: dunkel, hex: hex,
    pfad: function (x, p, zu) { x.beginPath(); for (var i = 0; i < p.length; i++) { if (i) x.lineTo(p[i][0], p[i][1]); else x.moveTo(p[i][0], p[i][1]); } if (zu !== false) x.closePath(); },
    sterne: function (x, n, x0, y0, x1, y1, seed) {
      var r = rng(seed || 7);
      for (var i = 0; i < n; i++) {
        var sx = x0 + r() * (x1 - x0), sy = y0 + r() * (y1 - y0), g = 0.6 + r() * 1.6;
        x.fillStyle = 'rgba(255,255,240,' + (0.35 + r() * 0.6).toFixed(2) + ')';
        x.beginPath(); x.arc(sx, sy, g, 0, TAU); x.fill();
      }
    },
    text: function (x, s, px, py, gr, farbe, o) {
      o = o || {};
      x.save(); x.translate(px, py); if (o.w) x.rotate(o.w * DEG);
      x.font = (o.dick === false ? '' : '800 ') + gr + 'px ' + (o.schrift || 'system-ui, sans-serif');
      x.textAlign = o.ausr || 'center'; x.textBaseline = 'middle';
      if (o.abstand) { try { x.letterSpacing = o.abstand + 'px'; } catch (e) {} }
      if (o.rand) { x.lineWidth = o.randB || gr * 0.18; x.strokeStyle = o.rand; x.lineJoin = 'round'; x.strokeText(s, 0, 0); }
      if (o.leuchten) { x.shadowColor = o.leuchten; x.shadowBlur = gr * 0.6; }
      x.fillStyle = farbe; x.fillText(s, 0, 0);
      x.restore();
    },
    nebel: function (x, cx, cy, rx, ry, a, farbe) {
      x.save(); x.translate(cx, cy); x.scale(1, ry / rx);
      var g = x.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, rgba(farbe || '#ffffff', a)); g.addColorStop(1, rgba(farbe || '#ffffff', 0));
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, rx, 0, TAU); x.fill(); x.restore();
    },
    verlauf: function (x, x0, y0, x1, y1, stops) {
      var g = x.createLinearGradient(x0, y0, x1, y1);
      stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
      return g;
    }
  };
  FH.KH = KH;

  function umrissPfad(x, T) { KH.pfad(x, T.umriss); }

  function holz(x, X, Y, B, H, farbe) {
    x.fillStyle = farbe || '#2a1a10'; x.fillRect(X, Y, B, H);
    var r = rng(99);
    x.globalAlpha = 0.16;
    for (var i = 0; i < 70; i++) {
      var yy = Y + r() * H;
      x.strokeStyle = r() < 0.5 ? '#000' : '#7a5232'; x.lineWidth = 0.6 + r() * 1.6;
      x.beginPath(); x.moveTo(X, yy); x.bezierCurveTo(X + B * 0.3, yy + (r() - 0.5) * 20, X + B * 0.7, yy + (r() - 0.5) * 20, X + B, yy + (r() - 0.5) * 10); x.stroke();
    }
    x.globalAlpha = 1;
  }

  function lichtAus(x, L) {
    var p = lichtForm(L), g = L.g || 10;
    KH.pfad(x, p);
    x.fillStyle = dunkel(L.farbe, 0.6); x.fill();
    var gr = x.createRadialGradient(L.x, L.y - g * 0.35, 0, L.x, L.y, g * 1.5);
    gr.addColorStop(0, rgba(L.farbe, 0.42)); gr.addColorStop(1, rgba(L.farbe, 0.02));
    x.fillStyle = gr; x.fill();
    x.lineWidth = 1.1; x.strokeStyle = 'rgba(255,255,255,0.28)'; x.stroke();
    if (L.sym) KH.text(x, L.sym, L.x, L.y + 1, L.ts || g * 1.05, 'rgba(255,255,255,0.5)', { dick: false });
    if (L.text) KH.text(x, L.text, L.x, L.y + 0.5, L.ts || g * 0.62, 'rgba(255,255,255,0.55)', {});
  }

  /** Das flache Spielfeld als Bild (Tisch-Koordinaten × ts Pixel). */
  function textur(T, ts) {
    var M = T.rand || 34, W = T.W, H = T.H;
    var c = cv((W + 2 * M) * ts, (H + 2 * M) * ts), x = c.getContext('2d');
    x.setTransform(ts, 0, 0, ts, M * ts, M * ts);
    holz(x, -M, -M, W + 2 * M, H + 2 * M, T.farben.gehaeuse);
    x.save(); umrissPfad(x, T); x.clip();
    T.kunst(x, T, KH);
    // Rollen-Schalter (Drahtbügel) und Fallziel-Schlitze
    // (alles mit „eb“ liegt auf einer oberen Plattform und wird dort gezeichnet, nicht auf dem Spielfeld)
    (T.teller || []).forEach(function (td) { if (td.eb) return; x.fillStyle = 'rgba(0,0,0,0.55)'; x.beginPath(); x.arc(td.x, td.y, (td.r || 46) + 4, 0, TAU); x.fill(); });
    (T.schalter || []).forEach(function (s) {
      if (!s.sicht || s.eb) return;
      var mx = (s.a[0] + s.b[0]) / 2, my = (s.a[1] + s.b[1]) / 2;
      x.strokeStyle = 'rgba(220,225,235,0.75)'; x.lineWidth = 1.6;
      x.beginPath(); x.moveTo(mx, my - 9); x.lineTo(mx, my + 9); x.stroke();
    });
    (T.ziele || []).forEach(function (z) {
      if (z.art !== 'fall' || z.eb) return;
      x.strokeStyle = 'rgba(0,0,0,0.75)'; x.lineWidth = 8; x.lineCap = 'butt';
      x.beginPath(); x.moveTo(z.a[0], z.a[1]); x.lineTo(z.b[0], z.b[1]); x.stroke();
    });
    (T.lichter || []).forEach(function (L) { if (!L.eb) lichtAus(x, L); });
    (T.loecher || []).forEach(function (h) {
      if (h.eb) return;
      var r = (h.r || 16) + 4;
      var g = x.createRadialGradient(h.x, h.y, r * 0.2, h.x, h.y, r);
      g.addColorStop(0, '#000'); g.addColorStop(0.75, '#0b0b0e'); g.addColorStop(1, '#3a3a44');
      x.fillStyle = g; x.beginPath(); x.arc(h.x, h.y, r, 0, TAU); x.fill();
      x.strokeStyle = '#a9b0bb'; x.lineWidth = 2.4; x.beginPath(); x.arc(h.x, h.y, r, 0, TAU); x.stroke();
    });
    if (T.kunst2) T.kunst2(x, T, KH);
    x.restore();
    // Kante des Spielfelds
    x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,0.6)'; umrissPfad(x, T); x.stroke();
    return c;
  }
  FH.textur = textur;

  // ───────── Kleine fertige Bilder: Kugel, Leuchtschein ─────────
  var kugelBildCache = null;
  function kugelBild() {
    if (kugelBildCache) return kugelBildCache;
    var n = 96, c = cv(n, n), x = c.getContext('2d'), r = n / 2;
    var g = x.createRadialGradient(r * 0.72, r * 0.6, r * 0.04, r, r, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.12, '#f1f3f7'); g.addColorStop(0.42, '#a7afbb');
    g.addColorStop(0.78, '#555c68'); g.addColorStop(1, '#1b1e24');
    x.fillStyle = g; x.beginPath(); x.arc(r, r, r - 0.5, 0, TAU); x.fill();
    // Spiegelung des hellen Spielfelds unten
    x.save(); x.beginPath(); x.arc(r, r, r - 0.5, 0, TAU); x.clip();
    var g2 = x.createRadialGradient(r, r * 1.75, r * 0.1, r, r * 1.7, r * 0.75);
    g2.addColorStop(0, 'rgba(255,240,220,0.55)'); g2.addColorStop(1, 'rgba(255,240,220,0)');
    x.fillStyle = g2; x.fillRect(0, 0, n, n);
    x.fillStyle = 'rgba(255,255,255,0.9)'; x.beginPath(); x.ellipse(r * 0.66, r * 0.5, r * 0.2, r * 0.12, -0.6, 0, TAU); x.fill();
    x.restore();
    kugelBildCache = c;
    return c;
  }
  var glanzCache = {};
  function glanz(farbe) {
    if (glanzCache[farbe]) return glanzCache[farbe];
    var c = cv(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, rgba(farbe, 0.95)); g.addColorStop(0.22, rgba(farbe, 0.55)); g.addColorStop(0.55, rgba(farbe, 0.16)); g.addColorStop(1, rgba(farbe, 0));
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    glanzCache[farbe] = c;
    return c;
  }
  FH.glanz = glanz;

  function blinkt(z, t) {
    if (z === 1) return 1;
    if (z === 2) return (t * 2.1) % 1 < 0.55 ? 1 : 0;
    if (z === 3) return (t * 6.5) % 1 < 0.5 ? 1 : 0;
    if (z === 4) return 0.45 + 0.55 * Math.abs(Math.sin(t * 3.2));
    return 0;
  }

  // ───────── Das Bild ─────────
  function Bild(canvas, T, welt) {
    this.c = canvas; this.x = canvas.getContext('2d'); this.T = T; this.welt = welt;
    this.wackel = 0; this.blitze = {}; this.popups = [];
  }
  FH.Bild = Bild;
  var B = Bild.prototype;

  B.groesse = function (cssW, cssH) {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    this.dpr = dpr;
    this.c.width = Math.max(2, Math.round(cssW * dpr)); this.c.height = Math.max(2, Math.round(cssH * dpr));
    this.c.style.width = cssW + 'px'; this.c.style.height = cssH + 'px';
    this.cam = new Kamera(this.T, this.c.width, this.c.height);
    this.baue();
  };

  B.baue = function () {
    var cam = this.cam, T = this.T, w = this.c.width, h = this.c.height;
    var sNah = cam.P(T.W / 2, T.H + cam.M, 0)[2];
    var ts = Math.min(2.6, sNah * 1.08);
    var tex = textur(T, ts);
    var st = this.stat = cv(w, h), x = st.getContext('2d');
    var hg = x.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, Math.max(w, h) * 0.8);
    hg.addColorStop(0, '#16121c'); hg.addColorStop(1, '#030205');
    x.fillStyle = hg; x.fillRect(0, 0, w, h);
    this.verzerre(x, tex, ts);
    this.statisch3d(x);
    var ob = this.ober = cv(w, h);
    this.oberZeichnen(ob.getContext('2d'));
    this.ebBild = null;
    if (T.ebenen && T.ebenen.length) { this.ebBild = cv(w, h); this.ebeneZeichnen(this.ebBild.getContext('2d')); }
    var me = this;
    this.lp = (T.lichter || []).map(function (L) {
      var z = me.ebZ(L.eb) + 0.6;
      return { L: L, eb: L.eb || 0, p: lichtForm(L).map(function (q) { return cam.P(q[0], q[1], z); }), c: cam.P(L.x, L.y, z) };
    });
    this.kugelBild = kugelBild();
  };

  /** flaches Spielfeld Zeile für Zeile perspektivisch auf den Bildschirm legen */
  B.verzerre = function (x, tex, ts) {
    var c = this.cam, T = this.T, M = c.M;
    var oben = c.P(T.W / 2, -M, 0)[1], unten = c.P(T.W / 2, T.H + M, 0)[1];
    x.imageSmoothingEnabled = true;
    for (var j = Math.floor(oben); j < Math.ceil(unten); j++) {
      var q = (j + 0.5 - c.oy) / (c.k * c.D), Y = q * c.D / (c.cos + q * c.sin), y = Y + T.H / 2;
      if (y < -M || y > T.H + M) continue;
      var q2 = (j + 1.5 - c.oy) / (c.k * c.D), y2 = q2 * c.D / (c.cos + q2 * c.sin) + T.H / 2;
      var f = c.k * c.D / (c.D - Y * c.sin), hw = (T.W / 2 + M) * f;
      var sy = (y + M) * ts, sh = Math.max(1, (y2 - y) * ts);
      if (sy + sh > tex.height) sh = tex.height - sy;
      if (sh <= 0) continue;
      x.drawImage(tex, 0, sy, tex.width, sh, c.ox - hw, j, 2 * hw, 1.7);
    }
  };

  // ── Zeichen-Helfer in 3D ──
  B.pfadZ = function (x, pts, z, zu) {
    var cam = this.cam;
    x.beginPath();
    for (var i = 0; i < pts.length; i++) { var q = cam.P(pts[i][0], pts[i][1], pts[i].length > 2 ? pts[i][2] + z : z); if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }
    if (zu) x.closePath();
  };
  B.ellipse = function (x, X, Y, Z, r) {
    var cam = this.cam, a = cam.P(X, Y - r, Z), b = cam.P(X, Y + r, Z), m = cam.P(X, Y, Z);
    x.beginPath(); x.ellipse(m[0], (a[1] + b[1]) / 2, Math.max(0.5, r * m[2]), Math.max(0.5, (b[1] - a[1]) / 2), 0, 0, TAU);
  };
  /** senkrechte Walze (Pfosten, Bumper) */
  B.walze = function (x, X, Y, z0, z1, r, seite, oben) {
    var cam = this.cam;
    var a0 = cam.P(X, Y - r, z0), b0 = cam.P(X, Y + r, z0), m0 = cam.P(X, Y, z0);
    var a1 = cam.P(X, Y - r, z1), b1 = cam.P(X, Y + r, z1), m1 = cam.P(X, Y, z1);
    var rx0 = r * m0[2], ry0 = Math.max(0.5, (b0[1] - a0[1]) / 2), cy0 = (a0[1] + b0[1]) / 2;
    var rx1 = r * m1[2], ry1 = Math.max(0.5, (b1[1] - a1[1]) / 2), cy1 = (a1[1] + b1[1]) / 2;
    if (seite) {
      var g = x.createLinearGradient(m0[0] - rx0, 0, m0[0] + rx0, 0);
      g.addColorStop(0, dunkel(seite, 0.55)); g.addColorStop(0.35, hell(seite, 0.25)); g.addColorStop(0.6, seite); g.addColorStop(1, dunkel(seite, 0.6));
      x.fillStyle = g;
      x.beginPath(); x.ellipse(m0[0], cy0, rx0, ry0, 0, 0, Math.PI); x.lineTo(m1[0] - rx1, cy1); x.ellipse(m1[0], cy1, rx1, ry1, 0, Math.PI, TAU); x.closePath(); x.fill();
    }
    if (oben) { x.fillStyle = oben; x.beginPath(); x.ellipse(m1[0], cy1, rx1, ry1, 0, 0, TAU); x.fill(); }
    return [m1[0], cy1, rx1, ry1];
  };
  /** dicke Linie mit Höhe (Wände): Schicht für Schicht von unten nach oben */
  B.wandLinie = function (x, pts, zu, d, h, fU, fS, fO, glanzF) {
    var cam = this.cam, n = Math.max(2, Math.round(h / 4)), sx = 0, sy = 0;
    for (var i = 0; i < pts.length; i++) { sx += pts[i][0]; sy += pts[i][1]; }
    var s = cam.P(sx / pts.length, sy / pts.length, h / 2)[2], lw = Math.max(1, d * s);
    x.lineJoin = 'round'; x.lineCap = 'round';
    for (i = 0; i <= n; i++) {
      x.strokeStyle = i === n ? fO : mische(fU, fS, i / n);
      x.lineWidth = lw;
      this.pfadZ(x, pts, h * i / n, zu); x.stroke();
    }
    if (glanzF) { x.strokeStyle = glanzF; x.lineWidth = Math.max(0.7, lw * 0.3); this.pfadZ(x, pts, h + 0.5, zu); x.stroke(); }
  };
  /** Fläche mit Höhe (Schleudern, Ziele) */
  B.block = function (x, pts, z0, h, fS, fO, rand) {
    var n = Math.max(2, Math.round(h / 3.5));
    for (var i = 0; i <= n; i++) {
      x.fillStyle = i === n ? fO : mische(dunkel(fS, 0.5), fS, i / n);
      this.pfadZ(x, pts, z0 + h * i / n, true); x.fill();
    }
    if (rand) { x.strokeStyle = rand; x.lineWidth = Math.max(0.8, this.cam.P(pts[0][0], pts[0][1], z0 + h)[2] * 1.4); this.pfadZ(x, pts, z0 + h, true); x.stroke(); }
  };
  function quaderUm(a, b, dicke) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / l * dicke / 2, ny = dx / l * dicke / 2;
    return [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]];
  }

  B.statisch3d = function (x) {
    var T = this.T, F = T.farben, me = this, cam = this.cam;
    // Schatten der Rampen auf dem Spielfeld
    (T.rampen || []).concat(T.drahtwege || []).forEach(function (rd) {
      var p = rd.p, b = (rd.b || (rd.art === 'draht' ? 30 : 46)) / 2;
      x.fillStyle = 'rgba(0,0,0,0.2)';
      for (var i = 0; i < p.length - 1; i++) {
        if (p[i][2] < 10 && p[i + 1][2] < 10) continue;
        var q = quaderUm([p[i][0] + 5, p[i][1] + 8], [p[i + 1][0] + 5, p[i + 1][1] + 8], b * 2);
        me.pfadZ(x, q, 0, true); x.fill();
      }
    });
    var waende = (T.waende || []).filter(function (w) { return w.art !== 'unsichtbar' && !w.eb; });
    function maxY(w) { var m = -1e9; w.p.forEach(function (p) { if (p[1] > m) m = p[1]; }); return m; }
    waende.sort(function (a, b) { return (a.art === 'rand' ? -1e6 : maxY(a)) - (b.art === 'rand' ? -1e6 : maxY(b)); });
    waende.forEach(function (w) {
      var d = w.d || 8;
      if (w.art === 'rand') me.wandLinie(x, w.p, w.zu, d + 4, w.h || 44, '#120b06', F.randSeite || '#3a2414', F.randOben || '#6b4a2c', 'rgba(255,230,200,0.35)');
      else if (w.art === 'gummi') me.wandLinie(x, w.p, w.zu, d, w.h || 14, '#7d7a74', '#e8e4dc', '#fbf8f2', null);
      else if (w.art === 'tor') me.wandLinie(x, w.p, w.zu, 3, w.h || 20, '#4a4f58', '#aab2bd', '#e6eaf0', null);
      else me.wandLinie(x, w.p, w.zu, d, w.h || 26, dunkel(F.leit || '#5a5066', 0.6), F.leit || '#5a5066', F.leitOben || '#a69bb5', 'rgba(255,255,255,0.4)');
    });
    // Schleudern (Plastik-Dreiecke; das Gummi wird dynamisch gezeichnet)
    (T.schleudern || []).forEach(function (s) {
      me.block(x, [s.a, s.b, s.c], 0, 24, F.schleuder || '#6a2d8a', hell(F.schleuder || '#6a2d8a', 0.25), F.schleuderRand || '#ffb347');
    });
    // Pfosten
    (T.pfosten || []).filter(function (p) { return !p.eb; }).sort(function (a, b) { return a.y - b.y; }).forEach(function (p) { me.pfosten(x, p); });
    (T.schleudern || []).forEach(function (s) { [s.a, s.b, s.c].forEach(function (q) { me.pfosten(x, { x: q[0], y: q[1], r: 6, h: 26 }); }); });
    // Spinner-Halter
    (T.spinner || []).forEach(function (s) {
      if (s.eb) return;
      [s.a, s.b].forEach(function (q) { me.walze(x, q[0], q[1], 0, 34, 3, '#9aa3ae', '#e8ecf2'); });
    });
  };
  B.pfosten = function (x, p, z0) {
    var r = p.r || 7, h = p.h || 24, gum = (p.mat || 'gummi') === 'gummi', z = z0 || 0;
    this.walze(x, p.x, p.y, z, z + h, r * 0.55, this.T.farben.pfosten || '#c9ced6', null);
    if (gum) {
      this.walze(x, p.x, p.y, z + 4, z + 13, r, '#d8d4cc', '#f7f4ee');
    }
    this.walze(x, p.x, p.y, z + h - 3, z + h, r * 0.62, '#c9ced6', '#f4f6fa');
  };
  /** Höhe einer Ebene (0 = Spielfeld). */
  B.ebZ = function (eb) {
    if (!eb) return 0;
    var E = this.T.ebenen || [];
    for (var i = 0; i < E.length; i++) if ((E[i].nr || i + 1) === eb) return E[i].z || 56;
    return 0;
  };

  // ── Obere Ebenen: Plexiglas-Plattformen auf Stützen, mit allem, was darauf liegt (ein eigenes, festes Bild) ──
  B.ebeneZeichnen = function (x) {
    var T = this.T, me = this, cam = this.cam, F = T.farben;
    (T.ebenen || []).forEach(function (E, ei) {
      var nr = E.nr || ei + 1, z = E.z || 56, f = E.farbe || '#8fd8ff', dick = 7, p = E.p, i;
      var cx = 0, cy = 0; p.forEach(function (q) { cx += q[0]; cy += q[1]; }); cx /= p.length; cy /= p.length;
      var s = cam.P(cx, cy, z)[2];
      // Schatten auf dem Spielfeld, dann die Stützen
      x.fillStyle = 'rgba(0,0,0,0.24)'; me.pfadZ(x, p.map(function (q) { return [q[0] + 9, q[1] + 14]; }), 0, true); x.fill();
      (E.stuetzen || p).slice().sort(function (a, b) { return a[1] - b[1]; }).forEach(function (q) {
        me.walze(x, q[0], q[1], 0, z - dick, 4.5, '#8a929c', null);
      });
      // Plattenkante (Dicke) und Platte
      for (i = 0; i <= 4; i++) {
        x.strokeStyle = mische(dunkel(f, 0.55), dunkel(f, 0.1), i / 4); x.lineWidth = Math.max(1.2, s * 2.4); x.lineJoin = 'round';
        me.pfadZ(x, p, z - dick + dick * i / 4, true); x.stroke();
      }
      var q0 = cam.P(cx, cy - 120, z), q1 = cam.P(cx, cy + 120, z);
      var g = x.createLinearGradient(q0[0], q0[1], q1[0], q1[1]);
      g.addColorStop(0, rgba(hell(f, 0.25), E.deckung || 0.62)); g.addColorStop(1, rgba(dunkel(f, 0.15), (E.deckung || 0.62) + 0.12));
      x.fillStyle = g; me.pfadZ(x, p, z, true); x.fill();
      if (E.kunst) { x.save(); me.pfadZ(x, p, z, true); x.clip(); E.kunst(x, me, KH, z); x.restore(); }
      x.strokeStyle = rgba(hell(f, 0.6), 0.95); x.lineWidth = Math.max(1, s * 1.6); me.pfadZ(x, p, z, true); x.stroke();
      // was auf der Platte liegt: Einsätze, Löcher, Schalter, Fallziel-Schlitze, Drehteller-Mulde
      (T.lichter || []).forEach(function (L) {
        if ((L.eb || 0) !== nr) return;
        var pts = lichtForm(L);
        x.fillStyle = dunkel(L.farbe, 0.55); me.pfadZ(x, pts, z + 0.4, true); x.fill();
        x.strokeStyle = 'rgba(255,255,255,0.3)'; x.lineWidth = 1; x.stroke();
        if (L.sym || L.text) {
          var c = cam.P(L.x, L.y, z + 0.4), gr = Math.max(6, (L.ts || (L.sym ? (L.g || 10) * 1.05 : (L.g || 10) * 0.62)) * c[2]);
          x.font = (L.sym ? '' : '800 ') + gr.toFixed(1) + 'px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
          x.globalAlpha = 0.5; x.fillStyle = '#fff'; x.fillText(L.sym || L.text, c[0], c[1]); x.globalAlpha = 1;
        }
      });
      (T.loecher || []).forEach(function (h) {
        if ((h.eb || 0) !== nr) return;
        var r = (h.r || 16) + 4;
        me.ellipse(x, h.x, h.y, z + 0.3, r); x.fillStyle = '#050507'; x.fill();
        x.strokeStyle = '#c5ccd6'; x.lineWidth = Math.max(1, s * 2.2); x.stroke();
      });
      (T.schalter || []).forEach(function (sd) {
        if (!sd.sicht || (sd.eb || 0) !== nr) return;
        var mx = (sd.a[0] + sd.b[0]) / 2, my = (sd.a[1] + sd.b[1]) / 2, a = cam.P(mx, my - 9, z + 0.5), b = cam.P(mx, my + 9, z + 0.5);
        x.strokeStyle = 'rgba(230,235,245,0.85)'; x.lineWidth = Math.max(1, s * 1.6); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
      });
      (T.ziele || []).forEach(function (zd) {
        if (zd.art !== 'fall' || (zd.eb || 0) !== nr) return;
        var a = cam.P(zd.a[0], zd.a[1], z + 0.3), b = cam.P(zd.b[0], zd.b[1], z + 0.3);
        x.strokeStyle = 'rgba(0,0,0,0.8)'; x.lineWidth = Math.max(2, s * 8); x.lineCap = 'butt'; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
      });
      // Wände und Pfosten der Plattform
      var wd = (T.waende || []).filter(function (w) { return (w.eb || 0) === nr && w.art !== 'unsichtbar'; });
      wd.sort(function (a, b) { return Math.max.apply(null, a.p.map(function (q) { return q[1]; })) - Math.max.apply(null, b.p.map(function (q) { return q[1]; })); });
      wd.forEach(function (w) {
        var pts = w.p.map(function (q) { return [q[0], q[1], z]; }), d = w.d || 8;
        if (w.art === 'gummi') me.wandLinie(x, pts, w.zu, d, w.h || 14, '#7d7a74', '#e8e4dc', '#fbf8f2', null);
        else me.wandLinie(x, pts, w.zu, d, w.h || 22, dunkel(F.leit || '#5a5066', 0.6), F.leit || '#5a5066', F.leitOben || '#a69bb5', 'rgba(255,255,255,0.4)');
      });
      (T.pfosten || []).filter(function (q) { return (q.eb || 0) === nr; }).sort(function (a, b) { return a.y - b.y; }).forEach(function (q) { me.pfosten(x, q, z); });
      (T.spinner || []).forEach(function (sd) {
        if ((sd.eb || 0) !== nr) return;
        [sd.a, sd.b].forEach(function (q) { me.walze(x, q[0], q[1], z, z + 34, 3, '#9aa3ae', '#e8ecf2'); });
      });
      if (E.kunstOben) E.kunstOben(x, me, KH, z);
    });
  };
  /** Drehteller (dreht sich, darum jedes Bild neu) */
  B.tellerZeichnen = function (x, ebOben) {
    var me = this, cam = this.cam;
    (this.welt.teller || []).forEach(function (tl) {
      if ((tl.eb > 0) !== ebOben) return;
      var z = me.ebZ(tl.eb) + 0.4, r = tl.r, f = tl.def.farbe || '#5ae7ff', n = 24, i, pts = [];
      for (i = 0; i < n; i++) { var an = i / n * TAU; pts.push([tl.x + Math.cos(an) * r, tl.y + Math.sin(an) * r]); }
      x.fillStyle = dunkel(f, 0.62); me.pfadZ(x, pts, z, true); x.fill();
      for (i = 0; i < 6; i++) {   // Speichen-Muster dreht sich mit
        var a0 = tl.a + i * TAU / 6, a1 = a0 + TAU / 12, seg = [[tl.x, tl.y]];
        for (var k = 0; k <= 4; k++) { var an2 = a0 + (a1 - a0) * k / 4; seg.push([tl.x + Math.cos(an2) * r * 0.94, tl.y + Math.sin(an2) * r * 0.94]); }
        x.fillStyle = rgba(f, tl.an ? 0.55 : 0.25); me.pfadZ(x, seg, z + 0.1, true); x.fill();
      }
      x.strokeStyle = rgba(hell(f, 0.5), 0.9); x.lineWidth = Math.max(1, cam.P(tl.x, tl.y, z)[2] * 2.2); me.pfadZ(x, pts, z + 0.2, true); x.stroke();
      me.walze(x, tl.x, tl.y, z, z + 5, 7, '#c9ced6', '#f4f6fa');
    });
  };

  // ── Rampen, Drahtwege und hohe Deko (liegt über den Kugeln auf dem Feld) ──
  B.oberZeichnen = function (x) {
    var T = this.T, cam = this.cam, me = this, F = T.farben;
    if (T.deko3d) T.deko3d(x, this, KH);
    var teile = [];
    (T.rampen || []).concat(T.drahtwege || []).forEach(function (rd) {
      var p = rd.p, n = p.length, draht = rd.art === 'draht', b = (rd.b || (draht ? 30 : 46)) / 2, i;
      var nrm = [];
      for (i = 0; i < n; i++) {
        var a = p[Math.max(0, i - 1)], c = p[Math.min(n - 1, i + 1)], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.sqrt(dx * dx + dy * dy) || 1;
        nrm.push([-dy / l, dx / l]);
      }
      // Stützen
      var seit = 0;
      for (i = 0; i < n; i++) {
        if (i > 0) seit += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
        if (p[i][2] > 18 && (seit > 110 || i === n - 2)) {
          seit = 0;
          teile.push({ t: cam.tiefe(p[i][0], p[i][1], 0) + 5, f: stuetze.bind(null, p[i], nrm[i], b) });
        }
      }
      for (i = 0; i < n - 1; i++) {
        var A = p[i], C = p[i + 1], nA = nrm[i], nC = nrm[i + 1];
        var dep = cam.tiefe((A[0] + C[0]) / 2, (A[1] + C[1]) / 2, (A[2] + C[2]) / 2);
        teile.push({ t: dep, f: (draht ? drahtStueck : plastikStueck).bind(null, A, C, nA, nC, b, rd) });
      }
    });
    teile.sort(function (a, b) { return b.t - a.t; });
    teile.forEach(function (o) { o.f(); });
    if (T.deko3dOben) T.deko3dOben(x, this, KH);
    (T.blitzer || []).forEach(function (bl) {
      var m = me.walze(x, bl.x, bl.y, 0, 6, 12, '#222', null);
      var g = x.createRadialGradient(m[0] - m[2] * 0.3, m[1] - m[3] * 1.4, 1, m[0], m[1] - m[3], m[2] * 1.1);
      g.addColorStop(0, hell(bl.farbe, 0.6)); g.addColorStop(0.6, rgba(bl.farbe, 0.75)); g.addColorStop(1, rgba(dunkel(bl.farbe, 0.4), 0.9));
      x.fillStyle = g; x.beginPath(); x.ellipse(m[0], m[1] - m[3] * 0.4, m[2], m[2] * 0.95, 0, Math.PI, TAU); x.ellipse(m[0], m[1] - m[3] * 0.4, m[2], m[3], 0, 0, Math.PI); x.fill();
    });

    function P(q, nn, off, dz) { return cam.P(q[0] + nn[0] * off, q[1] + nn[1] * off, q[2] + (dz || 0)); }
    function quad(a, b, c, d) { x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(c[0], c[1]); x.lineTo(d[0], d[1]); x.closePath(); }
    function plastikStueck(A, C, nA, nC, b, rd) {
      var f = rd.farbe || '#7dff9a', wh = 15;
      var la = P(A, nA, -b), lc = P(C, nC, -b), ra = P(A, nA, b), rc = P(C, nC, b);
      var la2 = P(A, nA, -b, wh), lc2 = P(C, nC, -b, wh), ra2 = P(A, nA, b, wh), rc2 = P(C, nC, b, wh);
      x.fillStyle = rgba(f, 0.34); quad(la, lc, rc, ra); x.fill();
      x.fillStyle = rgba(hell(f, 0.35), 0.26); quad(la, lc, lc2, la2); x.fill(); quad(ra, rc, rc2, ra2); x.fill();
      var s = lc[2];
      x.lineWidth = Math.max(1, s * 1.8); x.strokeStyle = rgba(hell(f, 0.6), 0.95);
      x.beginPath(); x.moveTo(la2[0], la2[1]); x.lineTo(lc2[0], lc2[1]); x.moveTo(ra2[0], ra2[1]); x.lineTo(rc2[0], rc2[1]); x.stroke();
      x.lineWidth = Math.max(0.7, s * 0.9); x.strokeStyle = rgba(dunkel(f, 0.3), 0.7);
      x.beginPath(); x.moveTo(la[0], la[1]); x.lineTo(lc[0], lc[1]); x.moveTo(ra[0], ra[1]); x.lineTo(rc[0], rc[1]); x.stroke();
    }
    function drahtStueck(A, C, nA, nC, b, rd) {
      var BR = FH.K.BR, wires = [[-BR * 0.55, 0], [BR * 0.55, 0], [-BR * 1.02, BR * 0.85], [BR * 1.02, BR * 0.85]];
      wires.forEach(function (wv) {
        var a = P(A, nA, wv[0], wv[1]), c = P(C, nC, wv[0], wv[1]), s = a[2];
        x.lineCap = 'round';
        x.strokeStyle = '#59606b'; x.lineWidth = Math.max(1.2, s * 2.6);
        x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(c[0], c[1]); x.stroke();
        x.strokeStyle = '#eef2f7'; x.lineWidth = Math.max(0.6, s * 1.0);
        x.beginPath(); x.moveTo(a[0], a[1] - s * 0.5); x.lineTo(c[0], c[1] - s * 0.5); x.stroke();
      });
    }
    function stuetze(q, nn, b) {
      var BR = FH.K.BR, a = cam.P(q[0], q[1], 0), c = cam.P(q[0], q[1], q[2]), s = a[2];
      x.strokeStyle = '#7d8590'; x.lineWidth = Math.max(1, s * 2.2); x.lineCap = 'round';
      x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(c[0], c[1]); x.stroke();
      var l = P(q, nn, -b - 2), r = P(q, nn, b + 2), l2 = P(q, nn, -b - 2, BR * 0.9), r2 = P(q, nn, b + 2, BR * 0.9);
      x.strokeStyle = '#aeb6c1'; x.lineWidth = Math.max(0.8, s * 1.4);
      x.beginPath(); x.moveTo(l2[0], l2[1]); x.lineTo(l[0], l[1]); x.lineTo(r[0], r[1]); x.lineTo(r2[0], r2[1]); x.stroke();
      x.fillStyle = 'rgba(0,0,0,0.25)'; me.ellipse(x, q[0], q[1], 0, 5); x.fill();
    }
  };

  // ───────── Bild für Bild ─────────
  B.zeichne = function (S, t, dt) {
    var x = this.x, T = this.T, cam = this.cam, me = this, welt = this.welt, i;
    x.setTransform(1, 0, 0, 1, 0, 0);
    if (this.wackel > 0) { this.wackel = Math.max(0, this.wackel - dt); var a = this.wackel * 40 * this.dpr; x.translate(Math.sin(t * 90) * a, -Math.abs(Math.cos(t * 70)) * a * 0.6); }
    x.drawImage(this.stat, 0, 0);
    var gi = S.gi == null ? 1 : S.gi;
    if (gi < 1) { x.fillStyle = 'rgba(0,0,0,' + ((1 - gi) * 0.6).toFixed(3) + ')'; x.fillRect(0, 0, this.c.width, this.c.height); }
    this.lichterZeichnen(x, S.lichter || {}, t, false);
    this.tellerZeichnen(x, false);
    // Bewegliches, von hinten nach vorn – erst alles unten auf dem Spielfeld, dann die Plattform(en) und was darauf ist
    var L = [], LO = [];
    function rein(eb, e) { (eb ? LO : L).push(e); }
    welt.bumper.forEach(function (o) { rein(o.def.eb, [o.def.y + (o.def.r || 28) * 0.7, 0, o]); });
    welt.ziele.forEach(function (o) { rein(o.def.eb, [Math.max(o.def.a[1], o.def.b[1]), 1, o]); });
    welt.spinner.forEach(function (o) { rein(o.def.eb, [Math.max(o.def.a[1], o.def.b[1]), 2, o]); });
    welt.schleudern.forEach(function (o) { L.push([o.def.c[1], 3, o]); });
    welt.flipper.forEach(function (o) { rein(o.eb, [o.y + 18, 4, o]); });
    if (welt.plunger) L.push([welt.plunger.def.y, 5, welt.plunger]);
    welt.kugeln.forEach(function (b) { if (b.modus === 'feld' || b.modus === 'loch') rein(b.eb || b.fz > 0, [b.y + 6, 6, b]); });
    this.liste(x, L, t, dt);
    if (this.ebBild) {
      x.drawImage(this.ebBild, 0, 0);
      this.lichterZeichnen(x, S.lichter || {}, t, true);
      this.tellerZeichnen(x, true);
      this.liste(x, LO, t, dt);
    }
    x.drawImage(this.ober, 0, 0);
    welt.kugeln.forEach(function (b) { if (b.modus === 'rail') me.kugelZ(x, b); });
    // Blitzer und Leuchtfeuer
    x.globalCompositeOperation = 'lighter';
    for (var id in this.blitze) {
      var bz = this.blitze[id];
      bz.t -= dt;
      if (bz.t <= 0) { delete this.blitze[id]; continue; }
      var st = Math.min(1, bz.t / bz.d * 1.6), p = cam.P(bz.x, bz.y, 20), r = (bz.r || 170) * p[2];
      x.globalAlpha = st;
      x.drawImage(glanz(bz.farbe), p[0] - r, p[1] - r * 0.8, 2 * r, 1.6 * r);
    }
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
    this.popupsZ(x, dt);
  };

  B.liste = function (x, L, t, dt) {
    L.sort(function (a, b) { return a[0] - b[0]; });
    for (var i = 0; i < L.length; i++) {
      var o = L[i][2];
      switch (L[i][1]) {
        case 0: this.bumperZ(x, o, t, dt); break;
        case 1: this.zielZ(x, o, dt); break;
        case 2: this.spinnerZ(x, o); break;
        case 3: this.schleuderZ(x, o, dt); break;
        case 4: this.flipperZ(x, o); break;
        case 5: this.plungerZ(x, o); break;
        case 6: this.kugelZ(x, o); break;
      }
    }
  };

  B.blitz = function (id, farbe, dauer) {
    var bl = null;
    (this.T.blitzer || []).forEach(function (b) { if (b.id === id) bl = b; });
    if (!bl) return;
    this.blitze[id] = { x: bl.x, y: bl.y, farbe: farbe || bl.farbe, t: dauer || 0.35, d: dauer || 0.35, r: bl.r || 190 };
  };
  B.popup = function (txt, x, y, farbe) {
    if (this.popups.length > 8) this.popups.shift();
    this.popups.push({ txt: txt, x: x, y: y, t: 0, farbe: farbe || '#ffe08a' });
  };
  B.popupsZ = function (x, dt) {
    var cam = this.cam, dpr = this.dpr;
    for (var i = this.popups.length - 1; i >= 0; i--) {
      var p = this.popups[i];
      p.t += dt;
      if (p.t > 1.3) { this.popups.splice(i, 1); continue; }
      var q = cam.P(p.x, p.y, 40), a = p.t < 0.15 ? p.t / 0.15 : 1 - Math.max(0, (p.t - 0.8) / 0.5);
      x.globalAlpha = Math.max(0, a);
      x.font = '900 ' + Math.round(15 * dpr) + 'px system-ui, sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.lineWidth = 3.5 * dpr; x.strokeStyle = 'rgba(0,0,0,0.85)'; x.lineJoin = 'round';
      var yy = q[1] - p.t * 38 * dpr;
      x.strokeText(p.txt, q[0], yy); x.fillStyle = p.farbe; x.fillText(p.txt, q[0], yy);
    }
    x.globalAlpha = 1;
  };

  B.lichterZeichnen = function (x, Z, t, oben) {
    var dpr = this.dpr;
    for (var i = 0; i < this.lp.length; i++) {
      var lp = this.lp[i], L = lp.L, z = Z[L.id];
      if (!z || (lp.eb > 0) !== !!oben) continue;
      var f = L.farbe, st = z;
      if (typeof z === 'object') { st = z.z; if (z.f) f = z.f; }
      var an = blinkt(st, t + (L.phase || 0));
      if (!an) continue;
      var p = lp.p;
      x.globalAlpha = an;
      x.beginPath(); x.moveTo(p[0][0], p[0][1]);
      for (var j = 1; j < p.length; j++) x.lineTo(p[j][0], p[j][1]);
      x.closePath();
      x.fillStyle = hell(f, 0.45); x.fill();
      x.globalCompositeOperation = 'lighter';
      var r = (L.g || 10) * 2.6 * lp.c[2];
      x.drawImage(glanz(f), lp.c[0] - r, lp.c[1] - r * 0.8, 2 * r, 1.6 * r);
      x.globalCompositeOperation = 'source-over';
      if (L.text || L.sym) {
        var gr = Math.max(7, (L.ts || (L.sym ? (L.g || 10) * 1.05 : (L.g || 10) * 0.62)) * lp.c[2]);
        x.font = (L.sym ? '' : '800 ') + gr.toFixed(1) + 'px system-ui, sans-serif';
        x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillStyle = L.sym ? '#fff' : 'rgba(30,12,0,0.9)';
        x.fillText(L.sym || L.text, lp.c[0], lp.c[1] + gr * 0.04);
      }
      x.globalAlpha = 1;
    }
  };

  B.kugelZ = function (x, b) {
    var cam = this.cam, BR = FH.K.BR, boden = b.modus === 'rail' ? b.z : this.ebZ(b.eb), z = b.modus === 'rail' ? b.z : boden + (b.fz || 0);
    if (b.y > this.T.H + BR) return;
    if (b.modus === 'loch') { if (b.loch && b.loch.def.nach) return; z = boden - 7; }   // im Tunnel unter dem Tisch: unsichtbar
    var sh = cam.P(b.x + 3, b.y + 6, boden > 0 || b.modus === 'rail' ? boden : 0);
    x.fillStyle = 'rgba(0,0,0,0.4)';
    x.beginPath(); x.ellipse(sh[0], sh[1], BR * sh[2] * 0.95, BR * sh[2] * 0.62, 0, 0, TAU); x.fill();
    var p = cam.P(b.x, b.y, z + BR), r = BR * p[2];
    if (b.modus === 'loch') x.globalAlpha = 0.75;
    x.drawImage(this.kugelBild, p[0] - r, p[1] - r, 2 * r, 2 * r);
    x.globalAlpha = 1;
  };

  B.flipperZ = function (x, f) {
    var ca = Math.cos(f.a), sa = Math.sin(f.a), tx = f.x + f.len * ca, ty = f.y + f.len * sa;
    var d = Math.asin(Math.max(-1, Math.min(1, (f.r0 - f.r1) / f.len))), o = Math.PI / 2 - d, pts = [], i, an;
    for (i = 0; i <= 8; i++) { an = f.a - o + i * (2 * o) / 8; pts.push([tx + f.r1 * Math.cos(an), ty + f.r1 * Math.sin(an)]); }
    for (i = 0; i <= 10; i++) { an = f.a + o + i * (TAU - 2 * o) / 10; pts.push([f.x + f.r0 * Math.cos(an), f.y + f.r0 * Math.sin(an)]); }
    var F = this.T.farben, zb = this.ebZ(f.eb);
    x.fillStyle = 'rgba(0,0,0,0.35)'; this.pfadZ(x, pts.map(function (p) { return [p[0] + 4, p[1] + 6]; }), zb, true); x.fill();
    this.block(x, pts, zb, 17, F.flipper || '#e9e5dc', hell(F.flipper || '#f4f1ea', 0.5), null);
    x.strokeStyle = F.flipperGummi || '#d6402b'; x.lineWidth = Math.max(1, this.cam.P(f.x, f.y, zb + 8)[2] * 3.4);
    this.pfadZ(x, pts, zb + 8, true); x.stroke();
    this.walze(x, f.x, f.y, zb + 17, zb + 19, f.r0 * 0.45, '#b9c0ca', '#f2f5f9');
  };
  B.bumperZ = function (x, o, t, dt) {
    var d = o.def, r = d.r || 28, F = this.T.farben, lit = o.blitz, zb = this.ebZ(d.eb);
    if (o.blitz > 0) o.blitz = Math.max(0, o.blitz - dt * 4);
    this.walze(x, d.x, d.y, zb, zb + 5, r * 1.06, '#1b1b1f', '#2a2a30');
    this.walze(x, d.x, d.y, zb + 5, zb + 27, r * 0.8, F.bumperKoerper || '#d9d2c4', null);
    var kap = F.bumperKappe || '#ff8a1c';
    var m = this.walze(x, d.x, d.y, zb + 27, zb + 40, r * 0.98, kap, lit > 0 ? hell(kap, 0.55 * lit + 0.15) : hell(kap, 0.12));
    if (this.T.bumperDeko) this.T.bumperDeko(x, m, lit, o, this);
    if (lit > 0) {
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = lit;
      var g = r * 2.8 * this.cam.P(d.x, d.y, zb + 40)[2];
      x.drawImage(glanz(F.bumperLicht || '#ffd27a'), m[0] - g, m[1] - g * 0.75, 2 * g, 1.5 * g);
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    }
  };
  B.zielZ = function (x, o, dt) {
    if (o.blitz > 0) o.blitz = Math.max(0, o.blitz - dt * 4);
    if (o.art === 'fall' && o.unten) return;
    var d = o.def, f = d.farbe || '#ffcf3a', q = quaderUm(d.a, d.b, o.art === 'fall' ? 7 : 6), zb = this.ebZ(d.eb);
    this.block(x, q, zb, o.art === 'fall' ? 26 : 22, f, o.blitz > 0 ? '#ffffff' : hell(f, 0.3), 'rgba(0,0,0,0.45)');
    if (o.blitz > 0) {
      var m = this.cam.P((d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2, zb + 14), g = 50 * m[2];
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = o.blitz;
      x.drawImage(glanz(f), m[0] - g, m[1] - g, 2 * g, 2 * g);
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    }
  };
  B.spinnerZ = function (x, o) {
    var d = o.def, ax = d.a[0], ay = d.a[1], bx = d.b[0], by = d.b[1], dx = bx - ax, dy = by - ay, l = Math.sqrt(dx * dx + dy * dy) || 1;
    var ux = dx / l, uy = dy / l, nx = -uy, ny = ux, mx = (ax + bx) / 2, my = (ay + by) / 2, hl = l / 2 - 4, zA = 30 + this.ebZ(d.eb), hh = 20;
    var s = Math.sin(o.a), c = Math.cos(o.a);
    var e1 = [mx - ux * hl, my - uy * hl, zA], e2 = [mx + ux * hl, my + uy * hl, zA];
    var e3 = [e2[0] + nx * hh * s, e2[1] + ny * hh * s, zA - hh * c], e4 = [e1[0] + nx * hh * s, e1[1] + ny * hh * s, zA - hh * c];
    var cam = this.cam, P1 = cam.P(e1[0], e1[1], e1[2]), P2 = cam.P(e2[0], e2[1], e2[2]), P3 = cam.P(e3[0], e3[1], e3[2]), P4 = cam.P(e4[0], e4[1], e4[2]);
    var hellig = 0.35 + 0.5 * Math.abs(c);
    x.fillStyle = mische('#3c434d', '#f1f4f8', hellig);
    x.beginPath(); x.moveTo(P1[0], P1[1]); x.lineTo(P2[0], P2[1]); x.lineTo(P3[0], P3[1]); x.lineTo(P4[0], P4[1]); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(0,0,0,0.5)'; x.lineWidth = 1; x.stroke();
    if (this.T.spinnerDeko) this.T.spinnerDeko(x, [P1, P2, P3, P4], c);
    x.strokeStyle = '#dfe4ea'; x.lineWidth = Math.max(1, P1[2] * 2);
    x.beginPath(); x.moveTo(P1[0], P1[1]); x.lineTo(P2[0], P2[1]); x.stroke();
  };
  B.schleuderZ = function (x, o, dt) {
    var d = o.def, k = o.blitz;
    if (o.blitz > 0) o.blitz = Math.max(0, o.blitz - dt * 7);
    var dx = d.c[0] - d.a[0], dy = d.c[1] - d.a[1], l = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = dy / l, ny = -dx / l;
    if ((d.b[0] - d.a[0]) * nx + (d.b[1] - d.a[1]) * ny > 0) { nx = -nx; ny = -ny; }
    var bulge = 4 + k * 9, mxp = (d.a[0] + d.c[0]) / 2 + nx * bulge, myp = (d.a[1] + d.c[1]) / 2 + ny * bulge;
    var cam = this.cam, a = cam.P(d.a[0] + nx * 4, d.a[1] + ny * 4, 10), m = cam.P(mxp, myp, 10), c = cam.P(d.c[0] + nx * 4, d.c[1] + ny * 4, 10);
    x.strokeStyle = k > 0 ? '#ffffff' : '#ece8e0'; x.lineWidth = Math.max(1.5, m[2] * 5); x.lineCap = 'round';
    x.beginPath(); x.moveTo(a[0], a[1]); x.quadraticCurveTo(m[0], m[1], c[0], c[1]); x.stroke();
    if (k > 0) {
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = k;
      var g = 80 * m[2]; x.drawImage(glanz(this.T.farben.schleuderRand || '#ffb347'), m[0] - g, m[1] - g, 2 * g, 2 * g);
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    }
  };
  B.plungerZ = function (x, pl) {
    var A = pl.def, mx = (A.x0 + A.x1) / 2, y = A.y + pl.zug * 40 + 5 - pl.rueck * 8;
    this.walze(x, mx, y, 4, 16, 10, '#c7ccd4', '#eef1f5');
    var cam = this.cam, a = cam.P(mx, y + 10, 10), b = cam.P(mx, A.y + 70, 10);
    x.strokeStyle = '#8b939e'; x.lineWidth = Math.max(1, a[2] * 2);
    x.beginPath();
    var n = 9;
    for (var i = 0; i <= n; i++) { var yy = a[1] + (b[1] - a[1]) * i / n, xx = a[0] + (i % 2 ? 6 : -6) * a[2]; if (i) x.lineTo(xx, yy); else x.moveTo(xx, yy); }
    x.stroke();
  };

  /** kleines Vorschaubild (von oben) für die Flipper-Halle */
  FH.vorschau = function (T, w, h) {
    var M = T.rand || 34, ts = Math.min(w / (T.W + 2 * M), h / (T.H + 2 * M));
    var tex = textur(T, ts), c = cv(w, h), x = c.getContext('2d');
    x.fillStyle = '#0a080d'; x.fillRect(0, 0, w, h);
    var ox = (w - tex.width) / 2, oy = (h - tex.height) / 2;
    x.drawImage(tex, ox, oy);
    x.setTransform(ts, 0, 0, ts, ox + M * ts, oy + M * ts);
    x.lineCap = 'round'; x.lineJoin = 'round';
    (T.waende || []).forEach(function (wd) {
      if (wd.art === 'unsichtbar') return;
      x.strokeStyle = wd.art === 'rand' ? '#6b4a2c' : wd.art === 'gummi' ? '#f2efe8' : (T.farben.leitOben || '#a69bb5');
      x.lineWidth = Math.max(3, (wd.d || 8)); KH.pfad(x, wd.p, !!wd.zu); x.stroke();
    });
    (T.rampen || []).concat(T.drahtwege || []).forEach(function (rd) {
      x.strokeStyle = rd.art === 'draht' ? 'rgba(220,226,235,0.9)' : rgba(rd.farbe || '#7dff9a', 0.7);
      x.lineWidth = rd.art === 'draht' ? 8 : 26; KH.pfad(x, rd.p, false); x.stroke();
    });
    (T.ebenen || []).forEach(function (E) {
      x.fillStyle = rgba(E.farbe || '#8fd8ff', 0.5); KH.pfad(x, E.p); x.fill();
      x.strokeStyle = rgba(hell(E.farbe || '#8fd8ff', 0.5), 0.95); x.lineWidth = 3; x.stroke();
    });
    (T.bumper || []).forEach(function (b) { x.fillStyle = T.farben.bumperKappe || '#ff8a1c'; x.beginPath(); x.arc(b.x, b.y, b.r || 28, 0, TAU); x.fill(); });
    (T.flipper || []).forEach(function (f) {
      x.strokeStyle = '#fff'; x.lineWidth = 18;
      x.beginPath(); x.moveTo(f.x, f.y); x.lineTo(f.x + (f.len || 86) * Math.cos(f.ruhe * DEG), f.y + (f.len || 86) * Math.sin(f.ruhe * DEG)); x.stroke();
    });
    return c;
  };
})(window.FlipperHalle = window.FlipperHalle || {});
/* Flipper-Halle – Teil 3: Ton. Alle Geräusche und die Musik werden live erzeugt (keine Dateien),
   Ansagen spricht die eingebaute deutsche Stimme des Geräts (wenn es eine hat). */
(function (FH) {
  'use strict';
  var NOTEN = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, H: 11 };
  function frequenz(n) {
    var m = /^([A-H])([#b]?)(-?\d)$/.exec(n);
    if (!m) return 0;
    var st = NOTEN[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (Number(m[3]) + 1);
    return 440 * Math.pow(2, (st - 69) / 12);
  }
  FH.frequenz = frequenz;

  function Ton(ein) { this.ein = ein; this.ac = null; this.miv = 0; this.tempo = 1; }
  FH.Ton = Ton;
  var T = Ton.prototype;

  T.wach = function () {
    try {
      if (!this.ac) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        var ac = this.ac = new AC();
        var k = ac.createDynamicsCompressor();
        k.threshold.value = -16; k.ratio.value = 4; k.attack.value = 0.003; k.release.value = 0.2;
        this.haupt = ac.createGain(); this.haupt.gain.value = 0.85;
        this.haupt.connect(k); k.connect(ac.destination);
        this.fx = ac.createGain(); this.fx.gain.value = 1; this.fx.connect(this.haupt);
        this.mu = ac.createGain(); this.mu.gain.value = 0.3; this.mu.connect(this.haupt);
        var n = ac.sampleRate, b = ac.createBuffer(1, n, n), d = b.getChannelData(0);
        for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        this.nb = b;
      }
      if (this.ac.state === 'suspended') this.ac.resume();
    } catch (e) {}
  };
  T.bereit = function () { return !!(this.ac && this.ac.state === 'running' && this.ein.ton); };

  T.osz = function (typ, f0, f1, dauer, vol, wann, ziel) {
    var ac = this.ac, t = wann || ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = typ; o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dauer);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g); g.connect(ziel || this.fx); o.start(t); o.stop(t + dauer + 0.03);
  };
  T.rausch = function (fc, q, dauer, vol, wann, typ, ziel) {
    var ac = this.ac, t = wann || ac.currentTime, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = this.nb; fl.type = typ || 'bandpass'; fl.frequency.value = fc; fl.Q.value = q;
    g.gain.setValueAtTime(Math.max(0.0002, vol), t); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    s.connect(fl); fl.connect(g); g.connect(ziel || this.fx);
    s.start(t, Math.random() * 0.5); s.stop(t + dauer + 0.03);
  };
  T.folge = function (fs, typ, abst, vol, laenge, start) {
    var t = (start || this.ac.currentTime);
    for (var i = 0; i < fs.length; i++) if (fs[i]) this.osz(typ, fs[i], fs[i], laenge || abst * 1.7, vol, t + i * abst);
  };

  /** Geräusch abspielen (n = Name). */
  T.sp = function (n, o) {
    if (!this.bereit()) return;
    o = o || {};
    try {
      switch (n) {
        case 'flipper': this.rausch(1900, 0.7, 0.05, 0.32); this.osz('sine', 150, 55, 0.08, 0.55); break;
        case 'flipperZu': this.rausch(1100, 0.9, 0.035, 0.1); break;
        case 'bumper': var f = o.f || 1; this.osz('square', 560 * f, 150 * f, 0.09, 0.16); this.rausch(3200, 1.1, 0.045, 0.32); this.osz('sine', 95, 45, 0.12, 0.5); break;
        case 'schleuder': this.rausch(950, 1, 0.07, 0.55); this.osz('sine', 190, 70, 0.09, 0.45); break;
        case 'wand': var v = Math.min(1, (o.v || 400) / 3200); this.rausch(o.mat === 'gummi' ? 750 : 2600, 1.6, 0.03, 0.05 + 0.22 * v); break;
        case 'klack': this.rausch(3600, 2, 0.03, 0.22); break;
        case 'ziel': this.rausch(1600, 2, 0.05, 0.35); this.osz('triangle', 320, 210, 0.07, 0.22); break;
        case 'fallziel': this.rausch(820, 1.4, 0.09, 0.5); this.osz('sine', 230, 85, 0.13, 0.38); break;
        case 'spinner': this.osz('square', 2300 + Math.random() * 400, 1700, 0.018, 0.06); break;
        case 'schalter': this.osz('sine', 1320, 1320, 0.14, 0.1); this.osz('sine', 2640, 2640, 0.09, 0.04); break;
        case 'rampeRein': this.rausch(420, 0.6, 0.35, 0.14, null, 'lowpass'); break;
        case 'rampe': this.folge([523, 659, 784, 1047], 'triangle', 0.06, 0.16); break;
        case 'loch': this.osz('sine', 170, 48, 0.28, 0.6); this.rausch(380, 1, 0.16, 0.32); break;
        case 'auswurf': this.rausch(620, 1, 0.09, 0.5); this.osz('sine', 110, 280, 0.09, 0.4); break;
        case 'abschuss': this.rausch(520, 0.7, 0.2, 0.38, null, 'lowpass'); this.osz('sine', 85, 260, 0.13, 0.35); break;
        case 'kickback': this.rausch(700, 1, 0.12, 0.6); this.osz('sine', 80, 300, 0.12, 0.5); break;
        case 'abfluss': this.osz('triangle', 392, 98, 0.9, 0.22); this.osz('triangle', 370, 92, 0.9, 0.12, this.ac.currentTime + 0.05); break;
        case 'jackpot':
          this.folge([523, 659, 784, 1047, 1319, 1568], 'square', 0.075, 0.09);
          this.folge([1047, 1319, 1568], 'triangle', 0, 0.12, 0.9, this.ac.currentTime + 0.5); break;
        case 'super':
          this.folge([392, 523, 659, 784, 1047, 1319, 1568, 2093], 'square', 0.06, 0.1);
          this.folge([1047, 1319, 1568, 2093], 'triangle', 0, 0.12, 1.3, this.ac.currentTime + 0.55); break;
        case 'multiball':
          for (var i = 0; i < 4; i++) this.osz('sawtooth', 520, 1180, 0.2, 0.1, this.ac.currentTime + i * 0.22);
          break;
        case 'extra': this.folge([784, 988, 1175, 1568, 1976], 'square', 0.08, 0.1); break;
        case 'skill': this.folge([659, 880, 1109, 1319], 'triangle', 0.07, 0.18); break;
        case 'modus': this.folge([440, 415, 392, 370, 349], 'triangle', 0.11, 0.2, 0.3); this.osz('sine', 73, 73, 1.2, 0.3); break;
        case 'geschafft': this.folge([523, 659, 784, 1047, 784, 1047, 1319], 'square', 0.08, 0.09); break;
        case 'kombo': this.folge([880, 1175, 1568].slice(0, Math.min(3, 1 + (o.n || 1))), 'triangle', 0.05, 0.16); break;
        case 'retter': this.folge([659, 784, 988], 'triangle', 0.08, 0.16); break;
        case 'gesperrt': this.osz('sine', 150, 50, 0.4, 0.6); this.folge([330, 262, 196], 'triangle', 0.12, 0.16, 0.3, this.ac.currentTime + 0.25); break;
        case 'tilt': this.osz('square', 110, 100, 0.7, 0.22); break;
        case 'warnung': this.osz('square', 220, 220, 0.18, 0.15); break;
        case 'bonus': this.osz('square', 700 + (o.n || 0) * 45, 700 + (o.n || 0) * 45, 0.05, 0.07); break;
        case 'start': this.folge([392, 523, 659, 784, 1047], 'triangle', 0.09, 0.16); break;
        case 'ende': this.folge([784, 659, 523, 392, 262], 'triangle', 0.16, 0.16, 0.4); break;
        case 'rekord': this.folge([523, 659, 784, 1047, 784, 1047, 1319, 1568], 'square', 0.1, 0.1); break;
        case 'licht': this.osz('sine', 1760, 1760, 0.08, 0.05); break;
        case 'klick': this.osz('square', 900, 900, 0.03, 0.05); break;
      }
    } catch (e) {}
  };

  // ───────── Musik: kleiner Takt-Sequenzer ─────────
  function zerlege(muster) {
    return String(muster).trim().split(/\s+/).map(function (tok) {
      if (tok === '.' || tok === '-') return null;
      if (tok === 'x') return ['x'];
      return tok.split('+').map(frequenz).filter(function (f) { return f > 0; });
    });
  }
  T.musikStart = function (def) {
    this.musikStop();
    if (!def || !this.ac) return;
    this.mdef = { bpm: def.bpm || 110, teil: def.teil || 4, spuren: def.spuren.map(function (s) { return { inst: s.inst, vol: s.vol || 0.2, len: s.len || 1, n: zerlege(s.muster) }; }) };
    this.mstep = 0; this.mnext = this.ac.currentTime + 0.2; this.tempo = 1;
    var me = this;
    this.miv = setInterval(function () { me.musikTick(); }, 45);
  };
  T.musikStop = function () { if (this.miv) clearInterval(this.miv); this.miv = 0; };
  T.musikTick = function () {
    var ac = this.ac; if (!ac || !this.mdef) return;
    if (!this.ein.musik || !this.ein.ton || ac.state !== 'running' || this.mpause) { this.mnext = ac.currentTime + 0.1; return; }
    var d = this.mdef, sd = 60 / (d.bpm * this.tempo) / d.teil;
    while (this.mnext < ac.currentTime + 0.3) {
      for (var i = 0; i < d.spuren.length; i++) {
        var sp = d.spuren[i], n = sp.n[this.mstep % sp.n.length];
        if (n) this.instr(sp.inst, n, this.mnext, sd * sp.len, sp.vol);
      }
      this.mnext += sd; this.mstep++;
    }
  };
  T.instr = function (inst, fs, t, dauer, vol) {
    var ac = this.ac, me = this;
    try {
      if (inst === 'kick') { this.osz('sine', 140, 42, 0.18, vol * 2.2, t, this.mu); return; }
      if (inst === 'snare') { this.rausch(1900, 0.8, 0.13, vol * 1.4, t, 'bandpass', this.mu); return; }
      if (inst === 'hihat') { this.rausch(8000, 1, 0.04, vol * 0.8, t, 'highpass', this.mu); return; }
      fs.forEach(function (f) {
        if (inst === 'glocke') { me.osz('sine', f, f, 1.2, vol, t, me.mu); me.osz('sine', f * 2.76, f * 2.76, 0.5, vol * 0.3, t, me.mu); return; }
        if (inst === 'pling') { me.osz('square', f, f, Math.min(0.25, dauer), vol * 0.45, t, me.mu); return; }
        var o = ac.createOscillator(), g = ac.createGain(), ende = t + Math.max(0.06, dauer * 0.95);
        o.type = inst === 'bass' ? 'triangle' : inst === 'saege' ? 'sawtooth' : inst === 'quadrat' ? 'square' : 'sine';
        o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
        g.gain.setValueAtTime(vol * 0.8, Math.max(t + 0.02, ende - 0.05)); g.gain.exponentialRampToValueAtTime(0.0001, ende + 0.04);
        var ziel = g;
        if (inst === 'saege' || inst === 'quadrat') { var fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 1400; o.connect(fl); fl.connect(g); }
        else o.connect(g);
        g.connect(me.mu); o.start(t); o.stop(ende + 0.06);
        if (inst === 'orgel') {   // Orgel: Obertöne dazu
          [2, 3].forEach(function (h, i) {
            var o2 = ac.createOscillator(), g2 = ac.createGain();
            o2.type = 'sine'; o2.frequency.setValueAtTime(f * h, t);
            g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(vol * (i ? 0.18 : 0.38), t + 0.02);
            g2.gain.exponentialRampToValueAtTime(0.0001, ende + 0.04);
            o2.connect(g2); g2.connect(me.mu); o2.start(t); o2.stop(ende + 0.06);
          });
        }
      });
    } catch (e) {}
  };

  // ───────── Ansagen ─────────
  T.stimme = function () {
    if (this._st) return this._st;
    var ss = window.speechSynthesis; if (!ss) return null;
    /* Stimme in der Sprache der Seite (de/en/es), am liebsten eine Männerstimme */
    var spr = String(document.documentElement.lang || 'de').slice(0, 2).toLowerCase();
    var vs = ss.getVoices() || [], de = vs.filter(function (v) { return String(v.lang).toLowerCase().indexOf(spr) === 0; });
    var MANN = /stefan|conrad|killian|florian|ralf|markus|guy|davis|christopher|eric|roger|andrew|brian|tony|alvaro|álvaro|jorge|pablo|raul|raúl|dario|gonzalo|male/i;
    var best = null;
    de.forEach(function (v) { if (!best || /google|natural|neural|online/i.test(v.name)) best = v; });
    de.forEach(function (v) { if (MANN.test(v.name) && !(best && MANN.test(best.name) && !/natural|neural|online/i.test(v.name))) best = v; });
    this._st = best;
    return best;
  };
  T.sag = function (txt, o) {
    if (!this.ein.ansage || !this.ein.ton || !txt) return;
    var ss = window.speechSynthesis;
    if (!ss || !window.SpeechSynthesisUtterance) return;
    var v = this.stimme(); if (!v) return;
    try {
      o = o || {};
      if (o.vorrang) ss.cancel(); else if (ss.pending) return;
      var u = new SpeechSynthesisUtterance(txt);
      u.voice = v; u.lang = v.lang; u.rate = o.tempo || 1.08; u.pitch = o.hoehe || 1; u.volume = 1;
      ss.speak(u);
    } catch (e) {}
  };
  T.still = function () { try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {} };
})(window.FlipperHalle = window.FlipperHalle || {});
/* Flipper-Halle – Teil 4: Regeln. Ein gemeinsames Regelwerk für alle Tische; jeder Tisch beschreibt nur,
   welche Schüsse, Ziele, Spuk-Aufgaben (Modi), Multiball und Finale er hat.
   Bausteine: Bahnen oben (Bonus ×2…×5, Skill-Shot), Bumper, Schleudern, Spinner, Steh-Ziele (öffnen die Sperre),
   Fall-Ziele (öffnen den Modus-Start), Modi mit Zeit, Multiball mit Jackpot + Super-Jackpot, Finale (Wizard-Modus),
   Kombos, Extra-Kugel, Kickback, Kugel-Retter, Bonus am Kugel-Ende, Rütteln mit TILT. */
(function (FH) {
  'use strict';
  function fmt(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function kurz(n) {
    if (n >= 1e6) { var m = n / 1e6; return (m >= 100 ? Math.round(m) : m.toFixed(m >= 10 ? 1 : 2).replace(/0$/, '').replace(/\.$/, '')).toString().replace('.', ',') + ' M'; }
    return fmt(n);
  }
  FH.fmt = fmt; FH.kurz = kurz;

  function Regeln(sp, R) { this.sp = sp; this.R = R; this.g = null; }
  FH.Regeln = Regeln;
  var P = Regeln.prototype;

  P.neuesSpiel = function () {
    var R = this.R;
    this.g = {
      punkte: 0, kugel: 1, extra: 0, bonusX: 1, z: {}, kz: {}, gespielt: {}, geschafft: {}, runde: 1,
      sperren: 0, sperreLit: false, modusBereit: false, finaleBereit: false, extraLit: false,
      extraNaechste: R.extra ? R.extra.nach : 1e9, rampen: 0, skillWert: R.bahnen ? (R.bahnen.skill || 250000) : 0,
      bumperN: 0, jackpotWert: R.multiball ? R.multiball.wert : 0, kickback: false, tilt: 0, tiltAus: false,
      mb: null, finale: null, modus: null, kombo: { n: 0, bis: 0 }, lanes: [], skill: null, retterBis: 0,
      steh: {}, ersterAbschuss: true, jackpots: 0, extrasGesamt: 0, bk: {}, lit: {}
    };
  };

  P.kugelStart = function () {
    var g = this.g, R = this.R, sp = this.sp;
    g.kz = {}; g.bonusX = 1; g.tilt = 0; g.tiltAus = false; g.ersterAbschuss = true;
    g.kickback = !!R.kickback; g.retterBis = 0; g.kombo = { n: 0, bis: 0 };
    if (R.bahnen) {
      g.lanes = R.bahnen.schalter.map(function () { return false; });
      g.skill = { lane: Math.floor(Math.random() * R.bahnen.schalter.length), bis: 1e9 };
    }
    sp.gi = 1;
    sp.neueKugel();
    var nr = g.kugel + (g.extraNochmal ? ' – OTRA VEZ' : '');
    sp.dmd.zeige({ z1: 'BOLA ' + g.kugel, z2: g.extraNochmal ? '¡BOLA EXTRA!' : 'MANTÉN Y SUELTA = LANZAR', dauer: 2.2, prio: 2 });
    g.extraNochmal = false;
    if (nr && g.kugel > 1) {}
  };

  // ───────── Punkte und Meldungen ─────────
  P.punkte = function (n, wo, farbe) {
    var g = this.g; if (!g || g.tiltAus) return;
    n = Math.round(n * (g.runde > 1 ? 1 + 0.5 * (g.runde - 1) : 1));
    g.punkte += n;
    if (wo && n >= 1000) this.sp.bild.popup('+' + kurz(n), wo.x, wo.y, farbe);
  };
  P.melde = function (z1, z2, dauer, prio, stil) { this.sp.dmd.zeige({ z1: z1, z2: z2 || '', dauer: dauer || 1.6, prio: prio || 1, stil: stil }); };
  function ort(i) { return i && i.kugel ? { x: i.kugel.x, y: i.kugel.y } : null; }

  // ───────── Ereignisse vom Tisch ─────────
  P.ereignis = function (n, i) {
    var g = this.g, R = this.R, sp = this.sp;
    if (!g) return;
    if (n === 'abschuss') {
      if (g.ersterAbschuss) {
        g.ersterAbschuss = false;
        g.retterBis = sp.zeit + (R.retter || 10);
        if (g.skill) g.skill.bis = sp.zeit + 7;
      }
      return;
    }
    if (g.tiltAus) return;
    switch (n) {
      case 'bumper':
        g.bumperN++; g.kz.bumper = (g.kz.bumper || 0) + 1;
        var B = R.bumper || {}, sup = B.super && g.bumperN >= B.super;
        if (B.super && g.bumperN === B.super) this.melde('SÚPER-' + (B.name || 'BUMPER'), 'CADA GOLPE VALE MÁS', 1.8, 2);
        this.punkte(sup ? (B.superWert || 5000) : (B.wert || 1000), ort(i));
        this.modusZaehlt('bumper', i);
        break;
      case 'schleuder': this.punkte((R.schleuder && R.schleuder.wert) || 110); break;
      case 'spinner':
        g.kz.spins = (g.kz.spins || 0) + 1;
        this.punkte((R.spinner && R.spinner.wert) || 200);
        this.modusZaehlt('spinner', i);
        break;
      case 'ziel': this.ziel(i); break;
      case 'schalter':
        if (R.bahnen && R.bahnen.schalter.indexOf(i.id) >= 0) this.bahn(R.bahnen.schalter.indexOf(i.id), i);
        else if (R.rollover && R.rollover[i.id]) { this.punkte(R.rollover[i.id]); }
        break;
      case 'rampe': case 'rampeZurueck': break;
    }
    if (n !== 'loch') { var k = this.schussVon(n, i); if (k) this.schuss(k, i); }
  };

  P.schussVon = function (n, i) {
    var S = this.R.schuesse || {};
    for (var k in S) {
      var s = S[k];
      if (s.ev !== n) continue;
      if (s.id && s.id !== i.id) continue;
      if (s.bank && s.bank !== i.bank) continue;
      if (s.dir && s.dir !== i.dir) continue;
      return k;
    }
    return null;
  };

  P.schuss = function (k, i) {
    var g = this.g, R = this.R, S = R.schuesse[k], sp = this.sp, now = sp.zeit, wo = ort(i);
    g.z[k] = (g.z[k] || 0) + 1;
    if (S.rampe) { g.rampen++; g.kz.rampen = (g.kz.rampen || 0) + 1; this.pruefeExtra(); }
    if (S.wert) this.punkte(S.wert, wo);
    if (S.zaehlt) g.kz[S.zaehlt] = (g.kz[S.zaehlt] || 0) + 1;
    // Super-Schuss: leuchtet, nachdem eine Ziel-Gruppe (z. B. oben auf dem Deck) komplett war
    if (g.lit[k]) {
      var sw = g.lit[k]; delete g.lit[k];
      this.punkte(sw, wo, '#ffe26b');
      this.melde('SÚPER-' + (S.name || k.toUpperCase()), '+' + kurz(sw * this.rundenF()), 2.2, 3, 'blink');
      sp.ton.sp('jackpot'); sp.blitzAlle();
    } else if (S.meldung && !g.mb && !g.finale) this.melde(S.meldung[0], S.meldung[1] || '', 1.5, 1);
    // Kombo: große Schüsse kurz hintereinander
    if (R.kombo && R.kombo.schuesse.indexOf(k) >= 0) {
      if (now < g.kombo.bis) {
        g.kombo.n++;
        var kw = R.kombo.wert * (g.kombo.n - 1);
        this.punkte(kw, wo, '#9fe8ff');
        this.melde('COMBO ×' + g.kombo.n, '+' + kurz(kw), 1.3, 1);
        sp.ton.sp('kombo', { n: g.kombo.n });
        if (g.kombo.n === 3) sp.ton.sag('¡Combo!');
        g.kz.kombos = (g.kz.kombos || 0) + 1;
      } else g.kombo.n = 1;
      g.kombo.bis = now + (R.kombo.fenster || 4);
    }
    // Multiball: Jackpots
    if (g.mb) {
      var M = R.multiball;
      if (!g.mb.superLit && M.jackpot.indexOf(k) >= 0) this.jackpot(wo);
      else if (g.mb.superLit && M.superSchuss === k && S.ev !== 'loch') this.superJackpot(wo);
    }
    // Finale: alle Pfeile
    if (g.finale) {
      var oi = g.finale.offen.indexOf(k);
      if (oi >= 0) {
        g.finale.offen.splice(oi, 1);
        this.punkte(g.finale.wert, wo, '#ffe26b');
        this.melde(R.finale.name, kurz(g.finale.wert * this.rundenF()), 1.4, 2, 'blink');
        sp.ton.sp('jackpot'); sp.blitzAlle();
        if (!g.finale.offen.length) {
          g.finale.offen = this.finaleSchuesse();
          g.finale.wert = Math.round(g.finale.wert * 1.5);
          this.melde('¡TODO ACERTADO!', 'AHORA TODO ×1,5', 2.2, 3, 'blink');
          sp.ton.sag('¡Les diste a todas!');
        }
      }
    }
    if (g.modus) this.modusSchuss(k, wo);
    if (g.extraLit && R.extra && R.extra.schuss === k) {
      g.extraLit = false; g.extra++; g.extrasGesamt++;
      this.melde('¡BOLA EXTRA!', '¡TIRA OTRA VEZ!', 2.4, 3, 'blink');
      sp.ton.sp('extra'); sp.ton.sag('¡Bola extra!', { vorrang: true }); sp.blitzAlle();
    }
  };
  P.rundenF = function () { return this.g.runde > 1 ? 1 + 0.5 * (this.g.runde - 1) : 1; };

  P.pruefeExtra = function () {
    var g = this.g, R = this.R;
    if (!R.extra || g.extraLit || g.rampen < g.extraNaechste) return;
    g.extraLit = true;
    g.extraNaechste = Math.round(g.extraNaechste * 2.4);
    this.melde('BOLA EXTRA ENCENDIDA', R.extra.text || '', 2.2, 2);
    this.sp.ton.sp('skill');
  };

  P.bahn = function (idx, i) {
    var g = this.g, R = this.R, B = R.bahnen, sp = this.sp;
    if (g.skill && sp.zeit < g.skill.bis) {
      var tr = g.skill.lane === idx;
      g.skill = null;
      if (tr) {
        this.punkte(g.skillWert, ort(i), '#b3ff6b');
        this.melde('¡TIRO MAESTRO!', '+' + kurz(g.skillWert), 2, 3, 'blink');
        sp.ton.sp('skill'); sp.ton.sag('¡Tiro maestro!');
        g.skillWert += B.skillPlus || 100000;
      }
    } else g.skill = null;
    this.punkte(B.wert || 3000);
    if (g.lanes[idx]) return;
    g.lanes[idx] = true;
    sp.ton.sp('schalter');
    if (g.lanes.every(Boolean)) {
      g.lanes = g.lanes.map(function () { return false; });
      if (g.bonusX < 5) { g.bonusX++; this.melde('BONUS ×' + g.bonusX, B.name || 'TODOS LOS CARRILES', 1.8, 2); }
      else { this.punkte(100000); this.melde('BONUS MÁX.', '+100.000', 1.5, 2); }
      sp.ton.sp('geschafft');
    }
  };
  /** Bahnwechsel: jeder Flipperdruck schiebt die leuchtenden Bahnen eins weiter. */
  P.flipperDruck = function (seite) {
    var g = this.g; if (!g || !g.lanes.length) return;
    var n = g.lanes.length;
    if (seite === 'l') { g.lanes.push(g.lanes.shift()); if (g.skill) g.skill.lane = (g.skill.lane + n - 1) % n; }
    else { g.lanes.unshift(g.lanes.pop()); if (g.skill) g.skill.lane = (g.skill.lane + 1) % n; }
  };

  P.ziel = function (i) {
    var g = this.g, R = this.R, sp = this.sp, o = i.obj;
    var SB = R.stehBank, FB = R.fallBank;
    if (SB && i.bank === SB.bank) {
      this.punkte(SB.wert || 5000, ort(i));
      if (!g.steh[i.id]) {
        g.steh[i.id] = true;
        var ids = sp.welt.ziele.filter(function (z) { return z.bank === SB.bank; }).map(function (z) { return z.id; });
        if (ids.every(function (id) { return g.steh[id]; })) {
          g.steh = {};
          this.stehFertig();
        }
      }
    } else if (FB && i.bank === FB.bank) {
      this.punkte(FB.wert || 5000, ort(i));
      if (sp.welt.bankFertig(FB.bank)) this.fallFertig();
    } else if (!this.bankZiel(i)) this.punkte(5000, ort(i));
  };
  /** weitere Ziel-Gruppen (z. B. die Ziele oben auf dem Deck): alle getroffen → Bonus, und ein Super-Schuss leuchtet */
  P.bankZiel = function (i) {
    var g = this.g, sp = this.sp, L = this.R.banken || [], B = null;
    for (var j = 0; j < L.length; j++) if (L[j].bank === i.bank) B = L[j];
    if (!B) return false;
    this.punkte(B.wert || 10000, ort(i));
    var bk = g.bk[B.bank] = g.bk[B.bank] || {};
    bk[i.id] = true;
    var ids = sp.welt.ziele.filter(function (z) { return z.bank === B.bank; }).map(function (z) { return z.id; });
    if (ids.every(function (id) { return bk[id]; })) {
      g.bk[B.bank] = {};
      g.kz[B.bank] = (g.kz[B.bank] || 0) + 1;
      this.punkte(B.fertigWert || 100000);
      if (B.leuchtet && !g.lit[B.leuchtet]) {
        g.lit[B.leuchtet] = (B.superWert || 500000) * (1 + 0.5 * ((g.kz[B.bank] || 1) - 1));
        this.melde(B.name || 'TODAS LAS DIANAS', B.text || 'SÚPER TIRO ENCENDIDO', 2.2, 2);
      } else this.melde(B.name || 'TODAS LAS DIANAS', '+' + kurz((B.fertigWert || 100000) * this.rundenF()), 1.8, 2);
      sp.ton.sp('geschafft');
    }
    return true;
  };
  P.stehFertig = function () {
    var g = this.g, R = this.R, sp = this.sp, SB = R.stehBank;
    this.punkte(SB.fertigWert || 25000);
    if (SB.fertig === 'sperre' && R.sperre) {
      if (g.mb || g.finale) { this.melde(SB.name || 'DIANAS', '+25.000', 1.4, 1); return; }
      if (g.sperreLit) { this.punkte(50000); this.melde(R.texte.sperreName || 'BLOQUEO', 'YA ABIERTO – +50.000', 1.6, 1); return; }
      g.sperreLit = true;
      this.melde(R.texte.sperreAuf || 'BLOQUEO ABIERTO', R.texte.sperreAuf2 || '', 2.2, 2);
      sp.ton.sp('skill'); sp.ton.sag(R.texte.sperreAnsage || '');
    } else if (SB.fertig === 'kickback') { g.kickback = true; this.melde('KICKBACK ACTIVO', '', 1.6, 1); }
  };
  P.fallFertig = function () {
    var g = this.g, R = this.R, sp = this.sp;
    this.punkte(R.fallBank.fertigWert || 25000);
    sp.ton.sp('skill');
    if (g.finaleBereit) return;
    g.modusBereit = true;
    this.melde(R.texte.modusAuf || 'MODO LISTO', R.texte.modusAuf2 || '', 2.2, 2);
    sp.ton.sag(R.texte.modusAnsage || '');
  };

  // ───────── Löcher und Kickback (der Tisch fragt nach) ─────────
  P.frage = function (n, i) {
    var g = this.g, sp = this.sp, R = this.R;
    if (!g) return n === 'loch' ? 0.8 : null;
    if (n === 'kickback') {
      if (g.kickback && !g.tiltAus) {
        g.kickback = false;
        this.melde('¡KICKBACK!', '', 1.2, 2);
        sp.ton.sp('kickback');
        return true;
      }
      return false;
    }
    if (n === 'loch') return this.loch(i.id, i.kugel);
    return null;
  };
  P.loch = function (id, kugel) {
    var g = this.g, R = this.R, sp = this.sp;
    if (g.tiltAus) return 0.5;
    var k = this.schussVon('loch', { id: id });
    if (k) this.schuss(k, { kugel: kugel });
    var M = R.multiball;
    if (g.mb && g.mb.superLit && M.superSchuss === k) { this.superJackpot({ x: kugel.x, y: kugel.y }); return 1.8; }
    if (id === R.modusLoch) {
      if (g.finaleBereit && !g.finale && !g.mb) { this.startFinale(); return 3.4; }
      if (g.modusBereit && !g.modus && !g.finale) { this.startModus(); return 3.0; }
      return 0.7;
    }
    if (R.sperre && id === R.sperre.loch && g.sperreLit && !g.mb && !g.finale) {
      g.sperren++; g.sperreLit = false;
      this.punkte(25000 * g.sperren, { x: kugel.x, y: kugel.y });
      if (g.sperren >= R.sperre.anzahl) { this.startMultiball(); return 2.2; }
      this.melde((R.texte.kugelGesperrt || 'BOLA BLOQUEADA') + ' ' + g.sperren, 'FALTAN ' + (R.sperre.anzahl - g.sperren) + ' PARA MULTIBALL', 2.4, 3);
      sp.ton.sp('gesperrt'); sp.ton.sag((R.texte.sperreSag || 'Bola bloqueada') + ' ' + g.sperren + '!');
      sp.nachschub(1, true, 1.2);
      return 'weg';
    }
    return 0.8;
  };

  // ───────── Multiball ─────────
  P.startMultiball = function () {
    var g = this.g, R = this.R, M = R.multiball, sp = this.sp;
    g.mb = { jackpots: 0, superLit: false };
    g.sperren = 0;
    this.melde(M.name, '¡MULTIBALL!', 3, 4, 'blink');
    sp.ton.sp('multiball'); sp.ton.sag(M.ansage || '¡Multiball!', { vorrang: true });
    sp.blitzAlle(); sp.ton.tempo = 1.18;
    sp.nachschub((M.kugeln || 3) - 1, true, 1.4);
    g.retterBis = sp.zeit + (M.retter || 15);
    g.z.multiballs = (g.z.multiballs || 0) + 1;
  };
  P.jackpot = function (wo) {
    var g = this.g, M = this.R.multiball, sp = this.sp, w = g.jackpotWert;
    this.punkte(w, wo, '#ffd23a');
    g.jackpots++; g.mb.jackpots++;
    g.jackpotWert += M.plus || 250000;
    this.melde('¡JACKPOT!', kurz(w * this.rundenF()), 2.2, 4, 'blink');
    sp.ton.sp('jackpot'); sp.ton.sag('¡Jackpot!', { vorrang: true }); sp.blitzAlle();
    if (M.superSchuss && g.mb.jackpots % (M.superNach || 3) === 0) {
      g.mb.superLit = true;
      this.melde('SÚPER JACKPOT', this.R.texte.superWo || '¡ENCENDIDO!', 2, 3);
    }
  };
  P.superJackpot = function (wo) {
    var g = this.g, M = this.R.multiball, sp = this.sp, w = (M.superWert || 5000000) + g.jackpotWert;
    this.punkte(w, wo, '#ff6b6b');
    g.mb.superLit = false;
    this.melde('¡¡SÚPER JACKPOT!!', kurz(w * this.rundenF()), 3, 5, 'blink');
    sp.ton.sp('super'); sp.ton.sag('¡Súper jackpot!', { vorrang: true }); sp.blitzAlle(); sp.bild.wackel = 0.25;
  };
  P.endeMultiball = function () {
    var g = this.g; g.mb = null;
    this.sp.ton.tempo = 1;
    this.melde('FIN DEL MULTIBALL', 'JACKPOTS: ' + g.jackpots, 1.8, 2);
  };

  // ───────── Modi (Aufgaben mit Zeit) ─────────
  P.naechsterModus = function () {
    var g = this.g, L = this.R.modi || [];
    for (var i = 0; i < L.length; i++) if (!g.gespielt[L[i].id]) return L[i];
    return null;
  };
  P.startModus = function () {
    var g = this.g, R = this.R, sp = this.sp, d = this.naechsterModus();
    if (!d) return;
    g.modusBereit = false;
    g.modus = { def: d, rest: d.dauer || 40, n: 0, fi: 0, offen: d.jeEinmal ? d.jeEinmal.slice() : null };
    g.gespielt[d.id] = true;
    this.melde(d.titel || d.name, d.text, 3.2, 4);
    sp.ton.sp('modus'); sp.ton.sag(d.ansage || d.name);
    sp.spaeter(3.5, function () { sp.welt.bankHoch(R.fallBank.bank); });   // erst wenn die Kugel wieder draußen ist
    g.kickback = !!R.kickback || g.kickback;
  };
  P.modusZiel = function (m) { var d = m.def; return d.jeEinmal ? d.jeEinmal.length : (d.ziel || 3); };
  P.modusZaehlt = function (art, i) {
    var g = this.g, m = g.modus; if (!m || m.def.zaehlt !== art) return;
    m.n++;
    this.punkte(m.def.wert, ort(i), '#d7a8ff');
    if (m.n >= this.modusZiel(m)) this.modusGeschafft();
  };
  P.modusSchuss = function (k, wo) {
    var g = this.g, m = g.modus, d = m.def, tr = false;
    if (d.schuesse && d.schuesse.indexOf(k) >= 0) tr = true;
    if (d.folge && d.folge[m.fi % d.folge.length] === k) { tr = true; m.fi++; }
    if (m.offen && m.offen.indexOf(k) >= 0) { m.offen.splice(m.offen.indexOf(k), 1); tr = true; }
    if (!tr) return;
    m.n++;
    var w = d.wert * (1 + 0.25 * (m.n - 1));
    this.punkte(w, wo, '#d7a8ff');
    this.sp.ton.sp('kombo', { n: m.n });
    if (m.n >= this.modusZiel(m)) this.modusGeschafft();
    else this.melde(d.name, m.n + ' DE ' + this.modusZiel(m) + ' · +' + kurz(w * this.rundenF()), 1.4, 2);
  };
  P.modusGeschafft = function () {
    var g = this.g, sp = this.sp, d = g.modus.def, w = d.wert * this.modusZiel(g.modus) * 0.75;
    this.punkte(w);
    g.geschafft[d.id] = true;
    g.kz.modi = (g.kz.modi || 0) + 1;
    this.melde(d.name + ' – ¡LOGRADO!', '+' + kurz(w * this.rundenF()), 2.6, 4, 'blink');
    sp.ton.sp('geschafft'); sp.ton.sag('¡Lo lograste!', { vorrang: true }); sp.blitzAlle();
    g.modus = null;
    this.nachModus();
  };
  P.modusVorbei = function (still) {
    var g = this.g; if (!g.modus) return;
    var d = g.modus.def;
    g.modus = null;
    g.kz.modi = (g.kz.modi || 0) + 0.5;
    if (!still) this.melde('¡TIEMPO!', d.name + ' – FIN', 1.8, 3);
    this.nachModus();
  };
  P.nachModus = function () {
    var g = this.g, R = this.R, sp = this.sp;
    if (!this.naechsterModus() && R.finale) {
      g.finaleBereit = true; g.modusBereit = false;
      sp.welt.bankRunter(R.fallBank.bank);
      this.melde(R.texte.finaleAuf || 'GRAN FINAL LISTO', R.texte.finaleAuf2 || '', 3, 3, 'blink');
      sp.ton.sag(R.texte.finaleAnsage || '¡El gran final te espera!');
    } else if (sp.welt.bankFertig(R.fallBank.bank)) g.modusBereit = true;
  };

  // ───────── Finale ─────────
  P.finaleSchuesse = function () {
    var S = this.R.schuesse, l = [];
    for (var k in S) if (S[k].finale !== false && S[k].pfeil) l.push(k);
    return l;
  };
  P.startFinale = function () {
    var g = this.g, R = this.R, F = R.finale, sp = this.sp;
    g.finaleBereit = false;
    g.finale = { wert: F.wert || 2000000, offen: this.finaleSchuesse() };
    this.melde(F.name, F.text || '¡A TODAS LAS FLECHAS!', 3.4, 5, 'blink');
    sp.ton.sp('multiball'); sp.ton.sag(F.ansage || F.name, { vorrang: true });
    sp.blitzAlle(); sp.ton.tempo = 1.28;
    sp.nachschub((F.kugeln || 4) - 1, true, 1.6);
    g.retterBis = sp.zeit + (F.retter || 20);
    sp.spaeter(3.9, function () { sp.welt.bankHoch(R.fallBank.bank); });
    g.z.finale = (g.z.finale || 0) + 1;
  };
  P.endeFinale = function () {
    var g = this.g, sp = this.sp;
    g.finale = null; g.gespielt = {}; g.runde++;
    sp.ton.tempo = 1;
    this.melde('FINAL TERMINADO', 'RONDA ' + g.runde + ': TODO VALE MÁS', 3, 4);
    sp.ton.sag('¡Ronda ' + g.runde + '!');
  };

  // ───────── Zeit, Rütteln, Kugel weg ─────────
  P.tick = function (dt) {
    var g = this.g, sp = this.sp; if (!g) return;
    if (g.modus && !sp.lochBelegt()) {
      g.modus.rest -= dt;
      if (g.modus.rest <= 0) this.modusVorbei();
    }
    if (g.tilt > 0) g.tilt = Math.max(0, g.tilt - dt * 0.5);
  };
  P.schubs = function () {
    var g = this.g, sp = this.sp; if (!g || g.tiltAus) return;
    g.tilt += 1;
    if (g.tilt >= 5) {
      g.tiltAus = true;
      this.melde('TILT', 'DEMASIADAS SACUDIDAS', 3, 6, 'blink');
      sp.ton.sp('tilt'); sp.gi = 0.25;
      sp.welt.flipper.forEach(function (f) { f.an = false; });
    } else if (g.tilt >= 3) { this.melde('¡CUIDADO!', 'NO SACUDAS TANTO', 1.4, 3); sp.ton.sp('warnung'); }
  };
  P.abfluss = function () {
    var g = this.g, sp = this.sp, R = this.R;
    if (!g) return;
    var rest = sp.welt.imSpiel() + sp.wartend();
    if (!g.tiltAus && sp.zeit < g.retterBis) {
      sp.nachschub(1, true, 0.9);
      if (rest === 0) { this.melde('BOLA SALVADA', '¡SIGUE!', 1.8, 3); sp.ton.sp('retter'); sp.ton.sag('¡Bola salvada!'); }
      return;
    }
    if (rest >= 2) return;
    if (rest === 1) {
      if (g.mb) this.endeMultiball();
      if (g.finale) this.endeFinale();
      return;
    }
    this.kugelEnde();
  };
  P.kugelEnde = function () {
    var g = this.g, R = this.R, sp = this.sp, me = this;
    if (g.modus) this.modusVorbei(true);
    if (g.mb) { g.mb = null; }
    if (g.finale) { this.endeFinale(); }
    sp.ton.tempo = 1;
    var zeilen = [], summe = 0;
    if (!g.tiltAus) (R.bonus || []).forEach(function (b) {
      var n = Math.floor(g.kz[b.z] || 0);
      if (n > 0) { zeilen.push([b.name, n, n * b.wert]); summe += n * b.wert; }
    });
    var gesamt = summe * g.bonusX;
    sp.ton.sp('abfluss');
    sp.bonusZeigen(zeilen, g.bonusX, gesamt, function () {
      me.punkte(gesamt);
      if (g.extra > 0) { g.extra--; g.extraNochmal = true; me.kugelStart(); sp.ton.sag('¡Otra vez!'); }
      else if (g.kugel < (R.kugeln || 3)) { g.kugel++; me.kugelStart(); }
      else sp.spielEnde();
    });
  };

  // ───────── Lichter auf dem Tisch (werden jedes Bild aus dem Spielstand berechnet) ─────────
  P.lichter = function (t) {
    var g = this.g, R = this.R, sp = this.sp, L = {}, i;
    if (!g || sp.zustand === 'vorfuehrung' || sp.zustand === 'ende') return this.lichtShow(t);
    if (R.bahnen) R.bahnen.lichter.forEach(function (id, k) {
      L[id] = g.skill && sp.zeit < g.skill.bis && g.skill.lane === k ? 3 : g.lanes[k] ? 1 : 0;
    });
    if (R.bonusLichter) R.bonusLichter.forEach(function (id, k) { L[id] = g.bonusX >= k + 2 ? 1 : 0; });
    if (R.stehBank && R.stehBank.lichter) {
      var sz = sp.welt.ziele.filter(function (z) { return z.bank === R.stehBank.bank; });
      R.stehBank.lichter.forEach(function (id, k) { L[id] = sz[k] && g.steh[sz[k].id] ? 1 : g.sperreLit ? 0 : 0; });
    }
    if (R.fallBank && R.fallBank.lichter) {
      var fz = sp.welt.ziele.filter(function (z) { return z.bank === R.fallBank.bank; });
      R.fallBank.lichter.forEach(function (id, k) { L[id] = g.modusBereit || g.finaleBereit ? 3 : fz[k] && fz[k].unten ? 1 : 0; });
    }
    (R.banken || []).forEach(function (B) {
      if (!B.lichter) return;
      var bz = sp.welt.ziele.filter(function (z) { return z.bank === B.bank; }), bk = g.bk[B.bank] || {};
      B.lichter.forEach(function (id, k) { L[id] = bz[k] && bk[bz[k].id] ? 1 : B.leuchtet && g.lit[B.leuchtet] ? 3 : 0; });
    });
    if (R.sperre && R.sperre.lichter) R.sperre.lichter.forEach(function (id, k) {
      L[id] = g.mb ? 3 : k < g.sperren ? 1 : (k === g.sperren && g.sperreLit ? 2 : 0);
    });
    if (R.modusLichter) R.modusLichter.forEach(function (id, k) {
      var d = R.modi[k]; if (!d) return;
      L[id] = g.finale ? 3 : g.modus && g.modus.def.id === d.id ? 3 : g.geschafft[d.id] ? 1 : g.gespielt[d.id] ? 4 : 0;
    });
    // Pfeile vor den Schüssen
    var S = R.schuesse || {}, M = R.multiball;
    for (var k in S) {
      var s = S[k]; if (!s.pfeil) continue;
      var z = 0;
      if (g.finale && g.finale.offen.indexOf(k) >= 0) z = { z: 3, f: ['#ff5ad1', '#ffd23a', '#5ae7ff', '#8cff6b'][Math.floor(t * 4) % 4] };
      else if (g.mb && g.mb.superLit && M.superSchuss === k) z = { z: 3, f: '#ff3b3b' };
      else if (g.mb && !g.mb.superLit && M.jackpot.indexOf(k) >= 0) z = { z: 3, f: '#ffd23a' };
      else if (g.modus && this.modusWill(k)) z = { z: 2, f: g.modus.def.farbe || R.modusFarbe || '#c77dff' };
      else if (g.lit[k]) z = { z: 3, f: '#ffe26b' };
      else if (g.extraLit && R.extra && R.extra.schuss === k) z = { z: 2, f: '#ff9a2e' };
      else if (R.sperre && g.sperreLit && !g.mb && this.schussVon('loch', { id: R.sperre.loch }) === k) z = { z: 2, f: '#3dff7a' };
      else if ((g.modusBereit && !g.modus || g.finaleBereit) && this.schussVon('loch', { id: R.modusLoch }) === k) z = { z: 2, f: R.modusFarbe || '#c77dff' };
      else if (R.kombo && sp.zeit < g.kombo.bis && R.kombo.schuesse.indexOf(k) >= 0) z = { z: 4, f: '#ffffff' };
      L[s.pfeil] = z;
    }
    if (R.jackpotLicht) L[R.jackpotLicht] = g.mb ? 3 : g.finale ? 4 : 0;
    if (R.retterLicht) L[R.retterLicht] = sp.zeit < g.retterBis ? (g.retterBis - sp.zeit < 2.5 ? 3 : 2) : g.extra > 0 ? 1 : 0;
    if (R.kickback && R.kickback.licht) L[R.kickback.licht] = g.kickback ? 1 : 0;
    if (R.extra && R.extra.licht) L[R.extra.licht] = g.extraLit ? 2 : 0;
    if (R.finale && R.finale.licht) L[R.finale.licht] = g.finale ? 3 : g.finaleBereit ? 2 : 0;
    if (R.lichterExtra) R.lichterExtra(L, g, t, sp);
    if (g.tiltAus) for (i in L) L[i] = 0;
    return L;
  };
  P.modusWill = function (k) {
    var m = this.g.modus, d = m.def;
    if (d.schuesse) return d.schuesse.indexOf(k) >= 0;
    if (d.folge) return d.folge[m.fi % d.folge.length] === k;
    if (m.offen) return m.offen.indexOf(k) >= 0;
    return false;
  };
  P.lichtShow = function (t) {
    var L = {}, alle = this.R.alleLichter || [], n = alle.length;
    for (var i = 0; i < n; i++) {
      var ph = (t * 1.3 + i / n) % 1;
      L[alle[i]] = ph < 0.22 ? 1 : 0;
    }
    return L;
  };

  // ───────── Was soll ich tun? ─────────
  P.hinweise = function () {
    var g = this.g, R = this.R, X = R.texte || {}, h = [];
    if (!g) return (R.hilfe || []).slice();
    if (g.finale) h.push('🌟 ' + R.finale.name + ': dale a todas las flechas que parpadean en colores. ¡Cada una vale ' + kurz(g.finale.wert * this.rundenF()) + '!');
    if (g.mb) h.push('💰 Multiball en marcha: jackpot en las flechas amarillas que parpadean' + (g.mb.superLit ? ' – ahora, el SÚPER JACKPOT (parpadea en rojo): ' + (X.superWo || '') : '') + '.');
    if (g.modus) {
      var d = g.modus.def;
      h.push('⏱️ ' + (d.titel || d.name) + ': ' + d.text + ' Quedan ' + Math.ceil(g.modus.rest) + ' segundos, ' + g.modus.n + ' de ' + this.modusZiel(g.modus) + ' logrados (flechas moradas).');
    }
    if (g.finaleBereit) h.push('🌟 ' + (X.finaleWeg || '¡El gran final te espera! Tira al inicio de modo.'));
    else if (g.modusBereit && !g.modus) h.push('🚪 ' + (X.modusWeg2 || 'El inicio de modo está abierto: ¡tira ahí!'));
    else if (!g.modus && !g.finale) {
      var nm = this.naechsterModus();
      h.push('🧱 ' + (X.modusWeg || 'Derriba las dianas abatibles.') + (nm ? ' Lo siguiente: ' + (nm.titel || nm.name) + '.' : ''));
    }
    if (!g.mb && !g.finale && R.sperre) h.push(g.sperreLit ? '🔓 ' + (X.sperreWeg2 || '¡El bloqueo está abierto!') + ' (' + g.sperren + ' de ' + R.sperre.anzahl + ')' : '🎯 ' + (X.sperreWeg || 'Dale a las dianas fijas.') + ' (' + g.sperren + ' de ' + R.sperre.anzahl + ' bolas bloqueadas)');
    if (R.oberdeck) {
      var od = R.oberdeck, sk = od.schuss && g.lit[od.schuss];
      h.push(sk ? '💎 ' + od.name + ': El ' + od.lochName + ' brilla. ¡Tíralo con el flipper pequeño de arriba (vale ' + kurz(sk * this.rundenF()) + ')!'
        : '🛗 ' + od.hinweis);
    }
    if (g.extraLit) h.push('⭐ ' + (X.extraWeg || '¡Recoge la bola extra!'));
    else if (R.extra) h.push('⭐ Bola extra tras ' + g.extraNaechste + ' rampas (llevas ' + g.rampen + ').');
    if (R.bahnen) h.push('🔆 ' + (X.bahnenWeg || 'Enciende todos los carriles de arriba') + ' – bonus ahora ×' + g.bonusX + '. Consejo: cada toque de flipper mueve las luces.');
    if (R.kombo) h.push('🔁 Combo: ' + (X.komboWeg || 'acierta rampas una tras otra') + ' para ganar puntos extra.');
    return h;
  };

  /** Zeile unten in der Anzeige: was gerade läuft */
  P.status = function () {
    var g = this.g; if (!g) return '';
    if (g.tiltAus) return 'TILT';
    if (g.finale) return this.R.finale.kurz || 'FINAL';
    if (g.modus) return (g.modus.def.kurz || g.modus.def.name) + ' ' + Math.max(0, Math.ceil(g.modus.rest));
    if (g.mb) return 'MULTIBALL';
    if (g.bonusX > 1) return 'BONUS ×' + g.bonusX;
    return '';
  };
})(window.FlipperHalle = window.FlipperHalle || {});
/* Flipper-Halle – gemeinsamer Unterbau der Tische (erprobt auf der Spukvilla):
   Rand mit Bogen oben, Abschuss-Gang rechts, linker Gang (Orbit) mit Kickback, Ein-/Ausbahnen, Schleudern, Flipper.
   Ein Tisch gibt nur noch sein Oberteil an (Fläche etwa x 75–545, y 100–820) und ruft FH.mitGrund(T, o).
   Rampen enden am besten bei (82, 850) links bzw. (482, 850) rechts – dort rollen sie in die Einbahnen. */
(function (FH) {
  'use strict';

  FH.grund = function (o) {
    o = o || {};
    var bogen = FH.bogen, F = o.farben || {};
    var G = {
      umriss: [[15, 1220]].concat(bogen(305, 305, 290, 180, 360, 40)).concat([[595, 1220]]),
      waende: [
        { art: 'rand', d: 10, h: 46, mat: 'holz', p: [[15, 1186]].concat(bogen(305, 305, 290, 180, 360, 36)).concat([[595, 1186]]) },
        { art: 'leit', d: 8, h: 30, p: [[550, 1186], [550, 380]] },                                   // Abschuss-Gang
        { art: 'tor', d: 4, h: 22, p: [[551, 376], [592, 333]], ow: [-0.72, -0.69] },                 // Tor oben rechts
        { art: 'leit', d: 8, h: 30, p: [[68, 352], [68, 600]] },                                      // linker Gang
        { art: 'tor', d: 4, h: 22, p: [[19, 330], [69, 353]], ow: [0.42, -0.91] },                    // Tor oben links
        { art: 'leit', d: 8, h: 26, p: [[58, 830], [58, 990], [165, 1034]] },                         // Ein-/Ausbahn links
        { art: 'leit', d: 8, h: 26, p: [[506, 830], [506, 990], [403, 1034]] },                       // Ein-/Ausbahn rechts
        { art: 'gummi', d: 8, h: 16, p: [[546, 700], [516, 768]] }                                   // Schräge über der rechten Ausbahn
      ],
      pfosten: [
        { x: 68, y: 600, r: 6 }, { x: 550, y: 380, r: 5, mat: 'metall' }, { x: 516, y: 768, r: 6 },
        { x: 58, y: 830, r: 4 }, { x: 506, y: 830, r: 4 }
      ],
      schleudern: [
        { id: 'sl', a: [112, 860], b: [112, 948], c: [162, 980], kick: 1100 },
        { id: 'sr', a: [456, 860], b: [456, 948], c: [406, 980], kick: 1100 }
      ],
      flipper: [
        { id: 'fl', seite: 'l', x: 175, y: 1050, len: 86, r0: 13, r1: 7, ruhe: 28, hoch: -28 },
        { id: 'fr', seite: 'r', x: 393, y: 1050, len: 86, r0: 13, r1: 7, ruhe: 152, hoch: 208 }
      ],
      spinner: o.spinnerL ? [{ id: o.spinnerL, a: [22, 470], b: [63, 470] }] : [],
      schalter: [
        { id: 'orbitL', a: [20, 420], b: [64, 420], sicht: true },
        { id: 'ausL', a: [20, 905], b: [54, 905], sicht: true },
        { id: 'einL', a: [62, 905], b: [106, 905], sicht: true },
        { id: 'einR', a: [462, 905], b: [502, 905], sicht: true },
        { id: 'ausR', a: [510, 905], b: [546, 905], sicht: true }
      ],
      kickback: { a: [20, 1000], b: [54, 1000], v: [0, -2550] },   // schießt die Kugel durch den linken Gang einmal rundherum
      abschuss: { x0: 556, x1: 588, y: 1140, kx: 572, ky: 1121, kanalY: 380, vmin: 1900, vmax: 3400 },
      lichter: [
        { id: 'pfOrbit', x: 42, y: 652, form: 'pfeil', g: 12, farbe: F.orbit || '#ffe066' },
        { id: 'lX2', x: 236, y: 834, form: 'kreis', g: 11, farbe: F.bonus || '#5ec8ff', text: '2×', ts: 10 },
        { id: 'lX3', x: 268, y: 834, form: 'kreis', g: 11, farbe: F.bonus || '#5ec8ff', text: '3×', ts: 10 },
        { id: 'lX4', x: 300, y: 834, form: 'kreis', g: 11, farbe: F.bonus || '#5ec8ff', text: '4×', ts: 10 },
        { id: 'lX5', x: 332, y: 834, form: 'kreis', g: 11, farbe: F.bonus || '#5ec8ff', text: '5×', ts: 10 },
        { id: 'lNochmal', x: 284, y: 1004, form: 'rechteck', g: 28, g2: 9, farbe: F.nochmal || '#3dff7a', text: 'RESCATE', ts: 9 },
        { id: 'lExtra', x: 42, y: 712, form: 'rechteck', g: 18, g2: 8, farbe: F.extra || '#ff9a2e', text: 'EXTRA', ts: 8 },
        { id: 'lKick', x: 37, y: 966, form: 'rechteck', g: 14, g2: 7, farbe: F.kick || '#ff5a5a', text: 'KICK', ts: 8 }
      ]
    };
    if (o.ohneSchraege) {   // Tische mit eigenem Aufbau rechts (z. B. dritter Flipper) brauchen die Gummi-Schräge nicht
      G.waende = G.waende.filter(function (w) { return w.art !== 'gummi'; });
      G.pfosten = G.pfosten.filter(function (p) { return !(p.x === 516 && p.y === 768); });
    }
    return G;
  };

  /** Hängt den Unterbau an einen Tisch: Listen werden zusammengefügt (Unterbau zuerst), Einzelnes nur, wenn der Tisch nichts hat. */
  FH.mitGrund = function (T, o) {
    var G = FH.grund(o);
    ['waende', 'pfosten', 'schleudern', 'flipper', 'spinner', 'schalter', 'lichter'].forEach(function (k) {
      T[k] = (G[k] || []).concat(T[k] || []);
    });
    if (!T.umriss) T.umriss = G.umriss;
    if (T.kickback === undefined) T.kickback = G.kickback;
    if (!T.abschuss) T.abschuss = G.abschuss;
    T.W = T.W || 600; T.H = T.H || 1200; T.rand = T.rand || 34;
    return T;
  };

  /** Oberdeck: eine erhöhte Plexiglas-Ebene (Kuppel-Form) mit eigenem kleinen Flipper (rechte Taste), 3 Zielen und einem
      Loch oben in der Kuppel, das durch einen Geheimgang unter dem Tisch wieder herausführt (Standard: aus dem Modus-Loch).
      Hinauf kommt die Kugel über eine Grube im Spielfeld: Sie fällt hinein, und ein Aufzug (Drahtweg) bringt sie hoch.
      Wer oben den kleinen Flipper verpasst, fällt vorne links von der Kante zurück aufs Spielfeld.
      o: { titel, name, farbe, sym, kasten: [x0, y0, x1, y1], z, grube: [x, y], grubeWo, lochName, tunnel, liftV } */
  FH.oberdeck = function (T, o) {
    var k = o.kasten || [100, 640, 222, 820], x0 = k[0], y0 = k[1], x1 = k[2], y1 = k[3], Z = o.z || 44;
    var r = (x1 - x0) / 2, cx = x0 + r, cy = y0 + r, f = o.farbe || '#8fd8ff', b = FH.bogen, D = Math.PI / 180;
    var gx = o.grube[0], gy = o.grube[1], R = T.regeln, nm = o.name || 'PLATAFORMA', titel = o.titel || 'Plataforma';
    var ln = o.lochName || 'Tesoro', LN = ln.toUpperCase();
    ['waende', 'pfosten', 'flipper', 'ziele', 'loecher', 'rampen', 'lichter'].forEach(function (n) { T[n] = T[n] || []; });
    // Lichter, die unter der Plattform lägen, wandern mit nach oben (sonst wären sie verdeckt)
    T.lichter.forEach(function (L) { if (!L.eb && L.x > x0 + 8 && L.x < x1 - 8 && L.y < y1 - 8 && (L.y > cy || Math.hypot(L.x - cx, L.y - cy) < r - 8)) L.eb = 1; });
    T.ebenen = (T.ebenen || []).concat([{
      nr: 1, z: Z, farbe: f, deckung: o.deckung || 0.5,
      p: [[x0, y1]].concat(b(cx, cy, r, 180, 360, 18)).concat([[x1, y1]]),
      stuetzen: [[x0 + 9, y1 - 6], [x1 - 9, y1 - 6], [x0 + 9, cy - 4], [x1 - 9, cy - 4]],
      kunst: function (x, B, KH, z) {
        var c = B.cam.P(cx - 4, y1 - 96, z), s = c[2];
        x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffffff';
        x.globalAlpha = 0.5; x.font = '800 ' + Math.max(6, 10.5 * s).toFixed(1) + 'px system-ui, sans-serif'; x.fillText(nm, c[0], c[1]);
        if (o.sym) { var c2 = B.cam.P(cx - 6, cy + 22, z); x.globalAlpha = 0.75; x.font = Math.max(8, 24 * s).toFixed(1) + 'px system-ui, sans-serif'; x.fillText(o.sym, c2[0], c2[1]); }
        x.restore();
      }
    }]);
    // Wand: Schräge links unten, linke Seite, Kuppel, rechte Seite bis zum Flipper-Drehpunkt (vorne links bleibt eine Lücke offen)
    T.waende.push({ art: 'leit', d: 7, h: 18, eb: 1,
      p: [[x0 + 11, y1 - 36], [x0 + 4, y1 - 58]].concat(b(cx, cy, r - 4, 180, 360, 18)).concat([[x1 - 4, y1 - 86], [x1 - 11, y1 - 66]]) });
    T.pfosten.push({ x: x0 + 11, y: y1 - 36, r: 5, eb: 1 });
    // Flipper-Länge so, dass zwischen Flipperspitze und Schräge links immer eine Lücke für die Kugel bleibt
    T.flipper.push({ id: 'fdeck', seite: 'r', x: x1 - 14, y: y1 - 56, len: o.flen || Math.round(Math.min(54, (x1 - x0 - 69) / 0.866)), r0: 10, r1: 6, ruhe: 150, hoch: 210, eb: 1 });
    // 3 Ziele an der Kuppel-Innenseite (oben in der Mitte bleibt Platz für das Loch)
    [196, 238, 302].forEach(function (a, i) {
      var rr = r - 12, a0 = (a - 13) * D, a1 = (a + 13) * D, am = a * D;
      T.ziele.push({ id: 'deck' + (i + 1), a: [cx + rr * Math.cos(a0), cy + rr * Math.sin(a0)], b: [cx + rr * Math.cos(a1), cy + rr * Math.sin(a1)], art: 'steh', bank: 'deck', farbe: f, eb: 1 });
      T.lichter.push({ id: 'lDeck' + (i + 1), x: Math.round(cx + (r - 28) * Math.cos(am)), y: Math.round(cy + (r - 28) * Math.sin(am)), form: 'kreis', g: 5.5, farbe: f, eb: 1 });
    });
    // Loch oben in der Kuppel: fängt nur Kugeln, die von unten hineinrollen (also mit dem kleinen Flipper hochgeschossen) –
    // wer nur oben an der Kuppel entlangrollt, rollt drüber weg
    T.loecher.push({ id: 'deckLoch', x: cx, y: y0 + 28, r: 14, vmax: o.lochV || 1100, rein: [0, -1], reinMin: 0.35, eb: 1, nach: o.tunnel || 'deckAus' });
    // Ausgang des Geheimgangs: oben im linken Gang – die Kugel schießt hoch und einmal oben herum
    if (!o.tunnel) T.loecher.push({ id: 'deckAus', x: 44, y: 392, r: 13, nurAus: true, aus: [0, -1750] });
    T.lichter.push({ id: 'pfDeckLoch', x: cx, y: y0 + 56, form: 'pfeil', g: 8, farbe: o.lochFarbe || '#ffe26b', eb: 1 });
    // Grube im Spielfeld + Aufzug (Drahtweg) hinauf aufs Deck
    T.loecher.push({ id: 'grube', x: gx, y: gy, r: 17, vmax: o.grubeV || 950, aus: { rampe: 'deckLift', v: o.liftV || 2050 } });
    T.lichter.push({ id: 'pfGrube', x: gx, y: gy + 38, form: 'pfeil', g: 11, farbe: f });
    // Der Aufzug legt die Kugel oben rechts in der Kuppel ab; sie rollt die rechte Wand hinunter dem kleinen Flipper zu
    var ex = x1 - 20, ey = cy - 6, a1x = gx - 58, a1y = gy - 48, b1x = x1 + 40, b1y = cy - 44;
    T.rampen.push({ id: 'deckLift', art: 'draht', nachEbene: 1, ausVmax: o.ausV || 320,
      p: [[gx, gy, 0], [gx - 1, gy - 6, 18], [gx - 6, gy - 22, 46], [gx - 20, gy - 42, 68], [a1x, a1y, 80], [(a1x + b1x) / 2, (a1y + b1y) / 2, 82],
        [b1x, b1y, Z + 34], [x1 + 8, cy - 28, Z + 22], [ex, ey, Z]] });
    // Regeln: Schüsse, Ziel-Gruppe, Hilfe
    R.schuesse.grube = { ev: 'loch', id: 'grube', pfeil: 'pfGrube', wert: 15000, name: 'ASCENSOR', meldung: [nm, 'EL ASCENSOR SUBE'] };
    R.schuesse.deck = { ev: 'rampe', id: 'deckLift', wert: 10000, rampe: true, zaehlt: 'deckfahrt', finale: false, meldung: [nm, 'ARRIBA: DERECHA = MINI FLIPPER'] };
    R.schuesse.deckLoch = { ev: 'loch', id: 'deckLoch', pfeil: 'pfDeckLoch', wert: 50000, name: LN, meldung: [LN + '!', 'POR EL PASADIZO SECRETO'] };
    R.banken = (R.banken || []).concat([{ bank: 'deck', name: nm, text: LN + ' BRILLA', wert: 10000, fertigWert: 75000, leuchtet: 'deckLoch', superWert: 500000, lichter: ['lDeck1', 'lDeck2', 'lDeck3'] }]);
    if (R.multiball && R.multiball.jackpot.indexOf('deckLoch') < 0) R.multiball.jackpot.push('deckLoch');
    R.oberdeck = { name: titel, lochName: ln, schuss: 'deckLoch',
      hinweis: 'Tira al foso de la ' + (o.grubeWo || 'derecha') + ' (flecha): el ascensor sube la bola ' + (o.auf || 'a la ' + titel) + '. Arriba, el botón derecho mueve el flipper pequeño: da a 3 dianas y se enciende el ' + ln + '.' };
    R.bonus = (R.bonus || []).concat([{ name: nm, z: 'deckfahrt', wert: 15000 }]);
    if (R.hilfe) {
      var tx = '🛗 ' + titel + ': Si la bola cae en el foso de la ' + (o.grubeWo || 'derecha') + ', un ascensor la sube a la plataforma. Arriba hay un flipper pequeño (botón derecho), 3 dianas y el ' + ln + ' – lleva por un pasadizo secreto bajo la mesa al pasillo izquierdo, y la bola da una vuelta completa por arriba. ¡Con las 3 dianas, el ' + ln + ' da muchísimos puntos!';
      var wo = -1; R.hilfe.forEach(function (h, i) { if (h.indexOf('⚠️') === 0) wo = i; });
      if (wo >= 0) R.hilfe.splice(wo, 0, tx); else R.hilfe.push(tx);
    }
    R.alleLichter = T.lichter.map(function (L) { return L.id; });
    // Beschriftung unter der Grube (flach aufs Spielfeld)
    var k2 = T.kunst2;
    T.kunst2 = function (x, T2, K) {
      if (k2) k2(x, T2, K);
      K.text(x, o.grubeText || 'ASCENSOR', gx, gy + 62, 9.5, f, { rand: 'rgba(0,0,0,0.75)', randB: 3 });
    };
    return T;
  };

  /** Gemeinsame Mal-Hilfen für die Tische */
  FH.malen = {
    // dunkle Gänge links + Abschuss-Gang, mit Pfeil-Winkeln in Fahrtrichtung
    gaenge: function (x, farbeL, farbeR) {
      x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(15, 330, 53, 280); x.fillRect(550, 340, 50, 880);
      var i;
      for (i = 0; i < 4; i++) FH.malen.winkel(x, 42, 560 - i * 50, 9, farbeL || 'rgba(255,224,102,0.35)');
      for (i = 0; i < 7; i++) FH.malen.winkel(x, 572, 1040 - i * 90, 9, farbeR || 'rgba(185,140,255,0.3)');
    },
    winkel: function (x, cx, cy, s, farbe) {
      x.strokeStyle = farbe; x.lineWidth = 3; x.lineCap = 'round'; x.lineJoin = 'round';
      x.beginPath(); x.moveTo(cx - s, cy + s * 0.6); x.lineTo(cx, cy - s * 0.4); x.lineTo(cx + s, cy + s * 0.6); x.stroke();
    },
    // Schutzblech unten mit Tischname
    schuerze: function (x, K, f0, f1, linie) {
      x.fillStyle = K.verlauf(x, 0, 1110, 0, 1215, [[0, f0], [1, f1]]);
      x.fillRect(10, 1112, 540, 110);
      x.fillStyle = linie; x.fillRect(10, 1110, 540, 3);
    },
    titel: function (x, K, name, unter, farbe, rand, leuchten, sym) {
      K.text(x, name, 284, 1158, name.length > 10 ? 34 : 40, farbe, { rand: rand, randB: 6, leuchten: leuchten, abstand: 2 });
      K.text(x, unter, 284, 1192, 13, K.rgba(farbe, 0.7), { dick: false });
      if (sym) { K.text(x, sym, 72, 1160, 30, '#fff', {}); K.text(x, sym, 496, 1160, 30, '#fff', {}); }
    }
  };
})(window.FlipperHalle = window.FlipperHalle || {});
/* Flipper-Halle – Teil 5: das Spiel (Anzeige oben, Tisch, Steuerung, Menüs, Bestenliste, Vorführung).
   Start: FlipperHalle.start(container, { speicher, heim, onNext }) → { destroy, back }. */
(function (FH) {
  'use strict';
  var STEP = FH.K.STEP, fmt = FH.fmt, kurz = FH.kurz;
  FH.tische = FH.tische || [];
  FH.tisch = function (def) { FH.tische.push(def); };

  var CSS = [
    '.fl{position:absolute;inset:0;display:flex;flex-direction:column;background:#060409;color:#f4efe8;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;overflow:hidden;touch-action:none;-webkit-tap-highlight-color:transparent}',
    '.fl *{box-sizing:border-box}',
    '.fl-kopf{flex:0 0 auto;display:flex;align-items:center;justify-content:center;gap:8px;padding:5px 6px;background:linear-gradient(#17111f,#08060b);border-bottom:1px solid #241a2e}',
    '.fl-k{flex:0 0 auto;width:60px;height:100%;max-height:64px;border:0;border-radius:12px;background:#251c30;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer;padding:0;font:inherit}',
    '.fl-k b{font-size:20px;line-height:1}.fl-k span{font-size:11px;font-weight:700;opacity:.85}',
    '.fl-k:active,.fl-gk:active{transform:scale(.96)}',
    '.fl-dmd{display:block;flex:0 0 auto;border-radius:6px;background:#000;box-shadow:0 0 0 2px #2b1a0c,0 0 22px rgba(255,110,20,.2)}',
    '.fl-feld{position:relative;flex:1 1 auto;overflow:hidden}',
    '.fl-feld canvas{position:absolute;left:0;top:0;display:block}',
    '.fl-tipp{position:absolute;left:8px;bottom:12px;max-width:min(52%,250px);padding:9px 12px;border-radius:14px;background:rgba(20,12,28,.9);border:2px solid #ff9a3c;color:#fff;font-size:14px;line-height:1.3;font-weight:700;pointer-events:none;opacity:0;transform:translateY(8px);transition:opacity .25s,transform .25s}',
    '.fl-tipp.an{opacity:1;transform:none}',
    '.fl-tipp i{display:block;height:7px;margin-top:7px;border-radius:4px;background:#3a2a1a;overflow:hidden}.fl-tipp i u{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffd27a,#ff5a1f)}',
    '.fl-seite{position:absolute;top:14px;max-height:calc(100% - 28px);overflow:hidden;padding:14px 14px 6px;border-radius:16px;background:rgba(20,12,28,.8);border:1px solid #3d2e4c;font-size:15px;line-height:1.42;display:none;pointer-events:none}',
    '.fl-seite.zu{display:block}',
    '@media (max-height:560px){.fl-seite{font-size:13px;padding:10px 11px 2px;top:8px;max-height:calc(100% - 16px)}.fl-seite h3{font-size:15px;margin-bottom:5px}.fl-seite li{margin-bottom:5px}}',
    '.fl-seite h3{margin:0 0 8px;font-size:17px}',
    '.fl-seite ul{margin:0;padding:0;list-style:none}.fl-seite li{margin-bottom:9px}',
    '.fl-zonen{position:absolute;inset:0;display:flex;pointer-events:none;opacity:0;transition:opacity .6s}',
    '.fl-zonen.an{opacity:1}',
    '.fl-zonen div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:30%;font-size:17px;font-weight:800;text-align:center;color:#fff;text-shadow:0 2px 6px #000;background:rgba(255,154,60,.13);border:2px dashed rgba(255,190,120,.6)}',
    '.fl-zonen div b{font-size:42px;margin-bottom:4px}',
    '.fl-ov{position:absolute;inset:0;z-index:5;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(6,3,10,.6);touch-action:pan-y}',
    '.fl-ov.zu{display:flex}',
    '.fl-box{width:min(460px,100%);max-height:100%;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;background:linear-gradient(#1d1526,#130d1a);border:1px solid #3d2e4c;border-radius:20px;padding:18px 16px;box-shadow:0 14px 50px rgba(0,0,0,.6);touch-action:pan-y}',
    '.fl-titel{font-size:26px;font-weight:900;text-align:center;line-height:1.15}',
    '.fl-unter{margin:8px 0 0;text-align:center;font-size:15px;line-height:1.45;opacity:.88}',
    '.fl-rek{margin:10px 0 2px;text-align:center;font-size:16px;font-weight:800;color:#ffd27a}',
    '.fl-punkte{font-size:36px;font-weight:900;text-align:center;color:#ffb347;margin-top:6px;letter-spacing:.5px}',
    '.fl-gk{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;margin-top:10px;padding:10px 16px;border:0;border-radius:14px;background:#2b2137;color:#fff;font:inherit;font-size:18px;font-weight:800;text-align:left;cursor:pointer}',
    '.fl-gk b{font-size:22px;width:30px;text-align:center;flex:0 0 auto}',
    '.fl-gk.haupt{background:linear-gradient(#ffa24a,#e8621c);color:#1c0c02}',
    '.fl-gk.warn{background:#5a1f26}',
    '.fl-zwei{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}',
    '.fl-zwei .fl-gk{margin-top:0;font-size:15px;min-height:50px;padding:8px 10px;gap:8px}',
    '.fl-zwei .fl-gk b{width:24px;font-size:19px}',
    '.fl-was{margin-top:12px;padding:12px 12px 6px;border-radius:14px;background:#120c18;border:1px solid #33263f;font-size:15px;line-height:1.42}',
    '.fl-was h3{margin:0 0 6px;font-size:16px}',
    '.fl-was ul{margin:0;padding:0;list-style:none}.fl-was li{margin-bottom:8px}',
    '.fl-liste{margin:12px auto 0;padding-left:30px;max-width:300px;font-size:18px;font-weight:800;line-height:1.65}',
    '.fl-liste small{font-weight:400;opacity:.6;font-size:13px;margin-left:6px}.fl-liste .neu{color:#ffd27a}',
    '.fl-hilfe{font-size:15px;line-height:1.48}.fl-hilfe p{margin:9px 0}',
    '.fl-steuer{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}',
    '.fl-steuer div{padding:12px 8px;border-radius:14px;background:#2a1f35;text-align:center;font-size:15px;font-weight:700;line-height:1.3}',
    '.fl-steuer div b{display:block;font-size:32px;margin-bottom:4px}',
    '.fl-steuer .breit{grid-column:1/3}',
    '.fl-klein{margin-top:10px;font-size:13px;opacity:.7;text-align:center;line-height:1.4}',
    '.fl-halle{position:absolute;inset:0;z-index:6;display:none;overflow:auto;-webkit-overflow-scrolling:touch;padding:14px 12px 24px;background:radial-gradient(ellipse at top,#2a1838,#08050c 70%);touch-action:pan-y}',
    '.fl-halle.zu{display:block}',
    '.fl-hk{display:flex;align-items:center;gap:10px}.fl-hk .fl-k{height:56px}',
    '.fl-hk h1{margin:0;font-size:26px;font-weight:900;flex:1}',
    '.fl-ht{margin:10px 2px 14px;font-size:15px;line-height:1.45;opacity:.85}',
    '.fl-karten{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}',
    '.fl-karte{display:flex;gap:12px;align-items:stretch;padding:10px;border:1px solid #3d2e4c;border-radius:18px;background:linear-gradient(#21182b,#150e1c);color:#fff;font:inherit;text-align:left;cursor:pointer}',
    '.fl-karte canvas{flex:0 0 auto;width:84px;height:150px;border-radius:10px;background:#000}',
    '.fl-karte div{display:flex;flex-direction:column;gap:5px;min-width:0}',
    '.fl-karte h2{margin:0;font-size:20px;font-weight:900}',
    '.fl-karte p{margin:0;font-size:14px;line-height:1.35;opacity:.85}',
    '.fl-karte em{font-style:normal;font-size:14px;font-weight:800;color:#ffd27a;margin-top:auto}',
    '.fl-karte span{display:inline-flex;align-self:flex-start;padding:8px 14px;border-radius:12px;background:linear-gradient(#ffa24a,#e8621c);color:#1c0c02;font-weight:900;font-size:16px}',
    '.fl-bald{margin-top:16px;padding:12px 14px;border-radius:14px;border:1px dashed #4a3a5a;font-size:14px;line-height:1.45;opacity:.85}'
  ].join('\n');
  function stil() {
    if (document.getElementById('fl-stil')) return;
    var s = document.createElement('style'); s.id = 'fl-stil'; s.textContent = CSS; document.head.appendChild(s);
  }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function txt(tag, cls, t) { var e = document.createElement(tag); if (cls) e.className = cls; e.textContent = t; return e; }
  function knopf(cls, sym, wort, fn) {
    var b = document.createElement('button'); b.type = 'button'; b.className = cls;
    var i = document.createElement('b'); i.textContent = sym; var s = document.createElement('span'); s.textContent = wort;
    b.append(i, s);
    b.addEventListener('click', function (e) { e.stopPropagation(); fn(b, e); });
    return b;
  }
  function datum(ms) { var d = new Date(ms); return d.getDate() + '.' + (d.getMonth() + 1) + '.' + String(d.getFullYear()).slice(2); }

  // ───────── Punkt-Anzeige (wie die orange Matrix-Anzeige alter Automaten) ─────────
  function Dmd(c) {
    this.c = c; this.x = c.getContext('2d');
    this.lo = FH.cv(128, 32); this.lx = this.lo.getContext('2d');
    this.ti = FH.cv(128, 32); this.tx = this.ti.getContext('2d');
    this.q = []; this.akt = null; this.letzt = -1; this.farbe = '#ff7a1a';
  }
  FH.Dmd = Dmd;
  Dmd.prototype.groesse = function (w, h) {
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr);
    this.c.style.width = w + 'px'; this.c.style.height = h + 'px';
    if (this.c.width === W && this.c.height === H) return;
    this.c.width = W; this.c.height = H;
    var zw = W / 128, zh = H / 32, r = Math.min(zw, zh) * 0.43;
    var m = this.maske = FH.cv(W, H), mx = m.getContext('2d');
    mx.fillStyle = '#040201'; mx.fillRect(0, 0, W, H); mx.globalCompositeOperation = 'destination-out';
    var a = this.aus = FH.cv(W, H), ax = a.getContext('2d');
    ax.fillStyle = '#000'; ax.fillRect(0, 0, W, H); ax.fillStyle = '#2a1406';
    for (var j = 0; j < 32; j++) for (var i = 0; i < 128; i++) {
      var cx = (i + 0.5) * zw, cy = (j + 0.5) * zh;
      mx.beginPath(); mx.arc(cx, cy, r, 0, 6.2832); mx.fill();
      ax.beginPath(); ax.arc(cx, cy, r, 0, 6.2832); ax.fill();
    }
    this.letzt = -1;
  };
  Dmd.prototype.zeige = function (m) {
    if (m.ersetzen) { this.q = []; this.akt = null; }
    var p = m.prio || 1;
    if (this.akt && p > (this.akt.prio || 1)) this.akt = null;
    this.q = this.q.filter(function (q) { return (q.prio || 1) >= p - 1; });
    this.q.push(m);
    if (this.q.length > 4) this.q.shift();
  };
  Dmd.prototype.text = function (s, x, y, gr, ausr, duenn) {
    var lx = this.lx;
    lx.font = (duenn ? '' : 'bold ') + gr + 'px Arial, Helvetica, sans-serif';
    lx.textAlign = ausr || 'center'; lx.textBaseline = 'middle';
    var w = lx.measureText(s).width, max = ausr && ausr !== 'center' ? 80 : 125;
    if (w > max) { lx.save(); lx.translate(x, y); lx.scale(max / w, 1); lx.fillText(s, 0, 0); lx.restore(); }
    else lx.fillText(s, x, y);
  };
  Dmd.prototype.zeichne = function (t, std) {
    if (!this.maske || t - this.letzt < 1 / 30) return;
    this.letzt = t;
    var lx = this.lx;
    lx.setTransform(1, 0, 0, 1, 0, 0); lx.fillStyle = '#000'; lx.fillRect(0, 0, 128, 32);
    if (this.akt && t >= this.akt.bis) this.akt = null;
    if (!this.akt && this.q.length) { this.akt = this.q.shift(); this.akt.t0 = t; this.akt.bis = t + (this.akt.dauer || 1.6); }
    lx.fillStyle = '#fff'; lx.strokeStyle = '#fff';
    if (this.akt) this.meldung(this.akt, t); else if (std) std(this, t);
    var tx = this.tx;
    tx.globalCompositeOperation = 'source-over'; tx.drawImage(this.lo, 0, 0);
    tx.globalCompositeOperation = 'multiply'; tx.fillStyle = this.farbe; tx.fillRect(0, 0, 128, 32);
    tx.globalCompositeOperation = 'source-over';
    var x = this.x, W = this.c.width, H = this.c.height;
    x.globalCompositeOperation = 'source-over'; x.drawImage(this.aus, 0, 0);
    x.globalCompositeOperation = 'lighter'; x.imageSmoothingEnabled = false; x.drawImage(this.ti, 0, 0, W, H);
    x.globalCompositeOperation = 'source-over'; x.drawImage(this.maske, 0, 0);
  };
  Dmd.prototype.meldung = function (m, t) {
    var lx = this.lx, dt = t - m.t0;
    if (m.stil === 'blink') {
      if ((dt * 4) % 1 < 0.5) { lx.lineWidth = 1; lx.strokeRect(0.5, 0.5, 127, 31); lx.strokeRect(2.5, 2.5, 123, 27); }
      if ((dt * 5) % 1 > 0.72) return;
    }
    var z1 = m.z1 || '';
    if (dt < 0.12) { lx.save(); lx.translate(64, 16); var s = 0.4 + dt / 0.12 * 0.6; lx.scale(s, s); lx.translate(-64, -16); }
    if (m.z2) { this.text(z1, 64, 11, 13); this.text(m.z2, 64, 25, 9); }
    else this.text(z1, 64, 16, 15);
    if (dt < 0.12) lx.restore();
  };

  // ───────── Der Vorführ-Spieler (spielt in der Pause zwischen den Spielen, prüft auch die Tische) ─────────
  function Bot(w) { this.w = w; this.halt = {}; this.ziel = {}; this.zieht = -1; this.n = 0; this.pause = {}; this.oft = {}; }
  FH.Bot = Bot;
  Bot.prototype.zug = function (dt) {
    var w = this.w, BR = FH.K.BR;
    if (this.zieht < 0 && w.bereit()) { this.zieht = 0.2 + Math.random() * 0.75; w.ziehen(true); }
    if (this.zieht >= 0) { this.zieht -= dt; if (this.zieht < 0) w.ziehen(false); }
    if (++this.n % 600 === 0) this.ziel = {};
    for (var i = 0; i < w.flipper.length; i++) {
      var f = w.flipper[i], h = this.halt[f.id] || 0;
      if (h > 0) { this.halt[f.id] = h - dt; f.an = true; continue; }
      f.an = false;
      // Liegt die Kugel nur noch still auf dem Flipper, kurz loslassen – sonst hält er sie für immer fest.
      var p = this.pause[f.id] || 0;
      if (p > 0) { this.pause[f.id] = p - dt; continue; }
      var ca = Math.cos(f.ruhe), sa = Math.sin(f.ruhe);
      for (var j = 0; j < w.kugeln.length; j++) {
        var b = w.kugeln[j]; if (b.modus !== 'feld' || b.eb !== f.eb) continue;
        var dx = b.x - f.x, dy = b.y - f.y, along = dx * ca + dy * sa;
        if (along < -12 || along > f.len + 14) continue;
        var cl = Math.max(0, Math.min(f.len, along)), px = f.x + ca * cl, py = f.y + sa * cl;
        if (b.y > py + 4 || Math.hypot(b.x - px, b.y - py) > BR + 30) continue;
        var key = f.id + '_' + b.id, tz = this.ziel[key];
        if (tz == null) tz = this.ziel[key] = 0.2 + Math.random() * 0.65;
        var langsam = Math.hypot(b.vx, b.vy) < 90;
        if (along / f.len >= tz || langsam) {
          this.oft[f.id] = langsam ? (this.oft[f.id] || 0) + 1 : 0;
          if (this.oft[f.id] > 14) { this.oft[f.id] = 0; this.pause[f.id] = 0.9; break; }
          this.halt[f.id] = 0.14 + Math.random() * 0.08; f.an = true; delete this.ziel[key]; break;
        }
      }
    }
  };

  /** Rechen-Prüfung ohne Bild: der Vorführ-Spieler spielt viele Kugeln, gezählt wird alles, was passiert. */
  FH._sim = function (o) {
    o = o || {};
    var T = FH.tische.filter(function (t) { return t.id === o.tisch; })[0] || FH.tische[0];
    var w = new FH.Welt(T), bot = new Bot(w), A = T.abschuss, dt = STEP, sek = o.sekunden || 600;
    var st = { ev: {}, kugeln: 0, dauer: [], haengt: [], raus: [], rampen: {}, zurueck: {}, loecher: {}, schalter: {}, ziele: {}, abfluss: { mitte: 0, links: 0, rechts: 0 } };
    var resets = [];
    w.emit = function (n, i) {
      st.ev[n] = (st.ev[n] || 0) + 1;
      if (n === 'rampe') st.rampen[i.id] = (st.rampen[i.id] || 0) + 1;
      if (n === 'rampeZurueck') st.zurueck[i.id] = (st.zurueck[i.id] || 0) + 1;
      if (n === 'loch') st.loecher[i.id] = (st.loecher[i.id] || 0) + 1;
      if (n === 'schalter') st.schalter[i.id + (i.dir > 0 ? '+' : '-')] = (st.schalter[i.id + (i.dir > 0 ? '+' : '-')] || 0) + 1;
      if (n === 'ziel') { st.ziele[i.id] = (st.ziele[i.id] || 0) + 1; if (i.obj.art === 'fall' && w.bankFertig(i.bank)) resets.push({ t: w.zeit + 1.5, bank: i.bank }); }
      if (n === 'haengt') st.haengt.push([Math.round(i.kugel.x), Math.round(i.kugel.y)]);
      if (n === 'rausgeflogen') st.raus.push([Math.round(i.kugel.px), Math.round(i.kugel.py)]);
      if (n === 'abfluss') { var x = i.kugel.x; st.abfluss[x < T.W * 0.2 ? 'links' : x > T.W * 0.75 ? 'derecha' : 'mitte']++; }
    };
    w.frage = function (n) { return n === 'loch' ? 0.5 : n === 'kickback' ? !!o.kickback : null; };
    var t = 0, bt = 0, n = 0;
    w.zurAbschuss(w.neueKugel(A.kx, A.ky));
    while (t < sek) {
      if ((n & 7) === 0) bot.zug(dt * 8);
      w.schritt(dt); t += dt; bt += dt; n++;
      for (var r = resets.length - 1; r >= 0; r--) if (w.zeit >= resets[r].t) { w.bankHoch(resets[r].bank); resets.splice(r, 1); }
      if (w.imSpiel() === 0) { st.kugeln++; st.dauer.push(Math.round(bt)); bt = 0; w.zurAbschuss(w.neueKugel(A.kx, A.ky)); }
    }
    var s = 0; st.dauer.forEach(function (d) { s += d; });
    st.mittel = st.dauer.length ? Math.round(s / st.dauer.length) : null;
    return st;
  };

  function lade(key) { try { return JSON.parse(localStorage.getItem(key) || 'null') || {}; } catch (e) { return {}; } }

  FH.start = function (host, opts) {
    opts = opts || {};
    var KEY = opts.speicher || 'spiele-ecke-flipper';
    var S = lade(KEY);
    S.ein = S.ein || {}; ['ton', 'musik', 'ansage', 'vib'].forEach(function (k) { if (S.ein[k] == null) S.ein[k] = 1; });
    S.hs = S.hs || {}; S.st = S.st || {}; S.tipps = S.tipps || {}; S.letzte = S.letzte || {};
    function speichern() { if (tot) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
    function vib(ms) {
      if (!S.ein.vib || !navigator.vibrate) return;
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;   // erst nach dem ersten Antippen
      try { navigator.vibrate(ms); } catch (e) {}
    }
    stil();

    var wurzel = el('div', 'fl');
    var kopf = el('div', 'fl-kopf');
    var bMenue = knopf('fl-k', '☰', 'Menú', function () { menueKnopf(); });
    var dmdC = el('canvas', 'fl-dmd');
    var bZiele = knopf('fl-k', '📋', 'Metas', function () { zieleKnopf(); });
    kopf.append(bMenue, dmdC, bZiele);
    var feld = el('div', 'fl-feld'), tischC = el('canvas', 'fl-tisch');
    var tipp = el('div', 'fl-tipp', '🚀 <span>Lanzar: mantén presionado a la <u>derecha</u> y suelta</span><i><u></u></i>');
    var tippBar = tipp.querySelector('i u'), tippText = tipp.querySelector('span');
    var zonen = el('div', 'fl-zonen', '<div><b>👈</b>Toca a la izquierda<br>= flipper izquierdo</div><div><b>👉</b>Toca a la derecha<br>= flipper derecho</div>');
    var seiteL = el('div', 'fl-seite'), seiteR = el('div', 'fl-seite');
    feld.append(tischC, seiteL, seiteR, zonen, tipp);
    var FEIN = !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches);
    var ov = el('div', 'fl-ov'), halle = el('div', 'fl-halle');
    wurzel.append(kopf, feld, ov, halle);
    host.appendChild(wurzel);

    var dmd = new Dmd(dmdC), ton = new FH.Ton(S.ein), sitz = null, ovArt = null, tot = false;

    // ───────── Eine Tisch-Sitzung ─────────
    function Sitzung(T) {
      var me = this;
      this.T = T; this.welt = new FH.Welt(T); this.bild = new FH.Bild(tischC, T, this.welt);
      if (!T.regeln.texte) T.regeln.texte = {};
      this.regeln = new FH.Regeln(this, T.regeln);
      this.dmd = dmd; this.ton = ton; this.zustand = 'vorfuehrung'; this.zeit = 0; this.acc = 0; this.gi = 1;
      this.timer = []; this.nsN = 0; this.nsT = 0; this.nsAuto = true; this.halt = { l: 0, r: 0 }; this.zieht = false;
      this.bot = new Bot(this.welt); this.bw = 0; this.bh = 0; this.malT = 0;
      this.welt.emit = function (n, i) { me.ereignis(n, i); };
      this.welt.frage = function (n, i) { return me.frage(n, i); };
      this.neueKugel();
    }
    var Z = Sitzung.prototype;
    Z.neueKugel = function () { var A = this.T.abschuss, b = this.welt.neueKugel(A.kx, A.ky); this.welt.zurAbschuss(b); return b; };
    Z.nachschub = function (n, auto, verz) { this.nsN += n; this.nsAuto = auto !== false; this.nsT = Math.max(this.nsT, this.zeit + (verz == null ? 0.8 : verz)); };
    Z.wartend = function () { return this.nsN; };
    Z.kanalBelegt = function () { var w = this.welt; return w.kugeln.some(function (b) { return w.imKanal(b); }); };
    Z.lochBelegt = function () { return this.welt.kugeln.some(function (b) { return b.modus === 'loch'; }); };
    Z.spaeter = function (s, fn) { this.timer.push({ t: this.zeit + s, fn: fn }); };
    Z.blitzAlle = function () { var me = this; (this.T.blitzer || []).forEach(function (b) { me.bild.blitz(b.id, null, 0.55); }); };

    Z.ereignis = function (n, i) {
      var spielt = this.zustand === 'spiel';
      if (spielt) {
        switch (n) {
          case 'bumper': ton.sp('bumper', { f: 0.85 + (this.welt.bumper.indexOf(i.obj) % 3) * 0.14 }); vib(10); break;
          case 'schleuder': ton.sp('schleuder'); vib(8); break;
          case 'wand': ton.sp('wand', i); break;
          case 'klack': ton.sp('klack'); break;
          case 'ziel': ton.sp(i.obj.art === 'fall' ? 'fallziel' : 'ziel'); break;
          case 'spinner': ton.sp('spinner'); break;
          case 'schalter': if (!(this.T.regeln.bahnen && this.T.regeln.bahnen.schalter.indexOf(i.id) >= 0)) ton.sp('licht'); break;
          case 'rampeRein': ton.sp('rampeRein'); break;
          case 'rampe':
            ton.sp('rampe');
            var rb = this.T.rampenBlitz && this.T.rampenBlitz[i.id];
            if (rb) this.bild.blitz(rb, null, 0.4);
            break;
          case 'loch': ton.sp('loch'); vib(15); break;
          case 'ebeneRunter': ton.sp('klack'); vib(6); break;
          case 'auswurf': ton.sp('auswurf'); break;
          case 'abschuss': ton.sp('abschuss'); break;
          case 'haengt': dmd.zeige({ z1: 'BOLA LIBERADA', z2: 'ESTABA ATASCADA', dauer: 1.2, prio: 1 }); break;
        }
        if (n === 'abfluss') this.regeln.abfluss();
        else this.regeln.ereignis(n, i);
      } else if (this.zustand === 'vorfuehrung' && n === 'abfluss' && this.welt.imSpiel() === 0) {
        var me = this; this.spaeter(1.1, function () { if (me.zustand === 'vorfuehrung' && me.welt.imSpiel() === 0) me.neueKugel(); });
      } else if (n === 'ziel' && i.obj.art === 'fall' && this.welt.bankFertig(i.bank)) {
        var w = this.welt; this.spaeter(1.5, function () { w.bankHoch(i.bank); });
      }
    };
    Z.frage = function (n, i) {
      if (this.zustand === 'spiel') return this.regeln.frage(n, i);
      if (n === 'loch') return 0.7;
      if (n === 'kickback') return true;
      return null;
    };

    Z.frame = function (dt, t) {
      if (this.zustand === 'pause') {
        if (t - this.malT > 0.25) { this.malT = t; this.bild.zeichne({ lichter: this.regeln.lichter(t), gi: 0.55 }, t, 0); }
        dmd.zeichne(t, function (d) { d.text('PAUSA', 64, 11, 14); d.text('TOCA ▶ PARA SEGUIR', 64, 25, 9); });
        return;
      }
      if (this.zustand !== 'spiel' && this.zustand !== 'bonus') this.bot.zug(dt);
      this.acc += dt;
      var n = 0;
      while (this.acc >= STEP && n < 90) { this.welt.schritt(STEP); this.acc -= STEP; n++; }
      if (n >= 90) this.acc = 0;
      this.zeit += dt;
      for (var i = 0; i < this.timer.length; i++) {
        if (this.zeit >= this.timer[i].t) { var f = this.timer[i].fn; this.timer.splice(i, 1); i--; f(); }
      }
      if (this.nsN > 0 && this.zeit >= this.nsT && !this.kanalBelegt()) {
        this.nsN--; this.neueKugel(); this.nsT = this.zeit + 1.3;
        var w = this.welt;
        if (this.nsAuto) this.spaeter(0.55, function () { w.abschiessen(0.72 + Math.random() * 0.22); });
      }
      if (this.zustand === 'spiel') this.regeln.tick(dt);
      this.tippZeigen();
      var L = this.zustand === 'spiel' || this.zustand === 'bonus' ? this.regeln.lichter(t) : this.regeln.lichtShow(t);
      this.bild.zeichne({ lichter: L, gi: this.gi }, t, dt);
      var me = this;
      dmd.zeichne(t, function (d, tt) { me.anzeige(d, tt); });
    };
    Z.anzeige = function (d, t) {
      var g = this.regeln.g;
      if ((this.zustand === 'spiel' || this.zustand === 'bonus') && g) {
        d.text(fmt(g.punkte), 64, 12, 17);
        d.text('BOLA ' + g.kugel + (g.extra ? ' +' + g.extra : ''), 2, 27, 8, 'left');
        var s = this.regeln.status(); if (s) d.text(s, 126, 27, 8, 'right');
        return;
      }
      var T = this.T, best = (S.hs[T.id] || [])[0];
      var seiten = [[T.name.toUpperCase(), 'PALACIO DEL PINBALL'], ['TU RÉCORD', best ? fmt(best.p) : 'AÚN NINGUNO'], ['TOCA', '▶ EMPEZAR']];
      if (S.letzte[T.id] != null) seiten.push(['ÚLTIMA PARTIDA', fmt(S.letzte[T.id])]);
      var sei = seiten[Math.floor(t / 2.8) % seiten.length];
      d.text(sei[0], 64, 11, 12); d.text(sei[1], 64, 25, 10);
    };
    Z.tippZeigen = function () {
      var zeig = this.zustand === 'spiel' && !!this.welt.bereit() && this.nsN === 0 && !this.timer.length;
      zeig = zeig || (this.zustand === 'spiel' && this.zieht);
      if (zeig !== this.tippAn) { this.tippAn = zeig; tipp.classList.toggle('an', zeig); }
      if (zeig) {
        var pl = this.welt.plunger, z = pl ? pl.zug : 0;
        tippBar.style.width = Math.round(z * 100) + '%';
        var neu = this.zieht ? '¡Suelta para lanzar! Cuanto más tiempo, más fuerte.' : 'Lanzar: mantén presionado a la derecha y suelta';
        if (tippText.textContent !== neu) tippText.textContent = neu;
      }
    };

    Z.spielStart = function () {
      var w = this.welt, me = this;
      ton.wach();
      w.kugeln.length = 0; this.timer = []; this.nsN = 0; this.acc = 0; this.gi = 1;
      var baenke = {};
      w.ziele.forEach(function (z) { if (z.bank) baenke[z.bank] = 1; });
      for (var b in baenke) w.bankHoch(b);
      w.flipper.forEach(function (f) { f.an = false; });
      this.halt = { l: 0, r: 0 }; this.zieht = false;
      this.zustand = 'spiel';
      this.regeln.neuesSpiel();
      dmd.zeige({ z1: this.T.name.toUpperCase(), z2: '¡MUCHA SUERTE!', dauer: 1.6, prio: 9, ersetzen: true });
      this.regeln.kugelStart();
      ton.sp('start'); ton.tempo = 1; ton.mpause = false; ton.musikStart(this.T.musik);
      ton.sag(this.T.regeln.texte.start || '¡Mucha suerte!');
      var st = S.st[this.T.id] = S.st[this.T.id] || { spiele: 0 };
      st.spiele++; speichern();
      if (!FEIN && (S.tipps.zonen || 0) < 3) {
        S.tipps.zonen = (S.tipps.zonen || 0) + 1;
        zonen.classList.add('an');
        setTimeout(function () { zonen.classList.remove('an'); }, 3600);
      }
    };
    Z.bonusZeigen = function (zeilen, x, gesamt, fertig) {
      var me = this, t = 0.9, seq = [];
      this.zustand = 'bonus'; this.gi = 0.4;
      zeilen.forEach(function (z) { seq.push({ z1: z[0] + ' × ' + z[1], z2: kurz(z[2]), dauer: 0.75 }); });
      if (x > 1) seq.push({ z1: 'BONUS × ' + x, z2: 'MULTIPLICADOR', dauer: 0.85 });
      seq.push({ z1: 'BONUS', z2: fmt(gesamt), dauer: 1.3 });
      dmd.zeige({ z1: 'BOLA PERDIDA', z2: '', dauer: 0.9, prio: 9, ersetzen: true });
      seq.forEach(function (m, i) {
        me.spaeter(t, function () { m.prio = 9; m.ersetzen = true; dmd.zeige(m); ton.sp('bonus', { n: i }); });
        t += m.dauer;
      });
      this.spaeter(t + 0.15, function () { me.gi = 1; me.zustand = 'spiel'; fertig(); });
    };
    Z.spielEnde = function () {
      var me = this, p = this.regeln.g.punkte, T = this.T;
      this.zustand = 'ende';
      ton.musikStop(); ton.sp('ende');
      var liste = S.hs[T.id] = S.hs[T.id] || [], e = { p: p, d: Date.now() };
      liste.push(e); liste.sort(function (a, b) { return b.p - a.p; });
      var platz = liste.indexOf(e) + 1;
      if (liste.length > 10) liste.length = 10;
      S.letzte[T.id] = p;
      var st = S.st[T.id] = S.st[T.id] || { spiele: 0 }, g = this.regeln.g;
      st.jackpots = (st.jackpots || 0) + g.jackpots; st.finale = (st.finale || 0) + (g.z.finale || 0);
      speichern();
      dmd.zeige({ z1: 'FIN DEL JUEGO', z2: fmt(p), dauer: 3, prio: 9, ersetzen: true });
      if (platz === 1 && liste.length > 1) { ton.sp('rekord'); ton.sag('¡Nuevo récord!', { vorrang: true }); }
      this.spaeter(1.8, function () {
        if (sitz !== me) return;
        endePanel(p, platz, e);
        me.zustand = 'vorfuehrung'; me.neueKugel();
      });
    };
    Z.druck = function (seite, an) {
      var h = this.halt;
      h[seite] = Math.max(0, h[seite] + (an ? 1 : -1));
      var aktiv = h[seite] > 0;
      if (this.zustand !== 'spiel') return;
      var g = this.regeln.g;
      if (g && g.tiltAus) return;
      var anders = false;
      this.welt.flipper.forEach(function (f) { if (f.seite === seite && f.an !== aktiv) { f.an = aktiv; anders = true; } });
      if (anders) { ton.sp(aktiv ? 'flipper' : 'flipperZu'); if (aktiv) { vib(7); this.regeln.flipperDruck(seite); } }
      if (seite === 'r') {
        if (an && !this.zieht && this.welt.bereit()) { this.zieht = true; this.welt.ziehen(true); }
        else if (!aktiv && this.zieht) { this.zieht = false; this.welt.ziehen(false); }
      }
    };
    Z.schubs = function (r) {
      if (this.zustand !== 'spiel') return;
      this.welt.schubs(r); this.bild.wackel = 0.14; vib(25); ton.sp('klack');
      this.regeln.schubs();
    };
    Z.weg = function () { ton.musikStop(); ton.still(); this.zustand = 'weg'; };

    // ───────── Fenster (Start, Pause, Hilfe, Ende) ─────────
    function zeigeOv(teile, art) {
      ov.textContent = '';
      var box = el('div', 'fl-box');
      teile.forEach(function (t) { if (t) box.appendChild(t); });
      ov.appendChild(box); ov.classList.add('zu'); ovArt = art;
      box.scrollTop = 0;
    }
    function zuOv() { ov.classList.remove('zu'); ov.textContent = ''; ovArt = null; }
    function heimKnopf() { var mit = startDa(); return (mit || opts.heim) ? knopf('fl-gk', '🏠', mit ? 'Pantalla de inicio' : 'Todos los juegos', function () { zuOv(); if (sitz && sitz.zustand === 'spiel') pause(true); if (!zumStart() && opts.heim) opts.heim(); }) : null; }
    function halleKnopf() { return FH.tische.length > 1 ? knopf('fl-gk', '🎰', 'Otra mesa', function () { zeigeHalle(); }) : null; }

    function startPanel() {
      var T = sitz.T, best = (S.hs[T.id] || [])[0];
      zeigeOv([
        txt('div', 'fl-titel', T.emoji + ' ' + T.name),
        txt('p', 'fl-unter', T.text),
        txt('p', 'fl-rek', best ? '🏆 Tu récord: ' + fmt(best.p) : '🏆 Aún no hay récord. ¡Adelante!'),
        knopf('fl-gk haupt', '▶', 'Empezar', los),
        knopf('fl-gk', '❓', 'Cómo se juega', function () { regelPanel('start'); }),
        halleKnopf(), heimKnopf()
      ], 'start');
    }
    function los() {
      zuOv(); ton.wach();
      if (!S.tipps.steuerung) { steuerPanel(true); return; }
      sitz.spielStart();
    }
    function steuerPanel(dannLos) {
      var pc = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
      var st = el('div', 'fl-steuer',
        '<div><b>👈</b>Toca a la izquierda<br>= flipper izquierdo</div><div><b>👉</b>Toca a la derecha<br>= flipper derecho</div>' +
        '<div class="breit"><b>🚀</b>Lanzar: mantén presionado a la <u>derecha</u> y suelta; cuanto más tiempo, más fuerte</div>' +
        '<div class="breit"><b>👆</b>Sacudir: desliza el dedo rápido hacia arriba (no muy seguido, ¡o TILT!)</div>');
      zeigeOv([
        txt('div', 'fl-titel', '🕹️ Controles'),
        st,
        pc ? el('p', 'fl-klein', 'En PC: ⬅ / ➡ (o Shift izq./der.) = flippers · mantén Espacio = lanzar · ⬆ = sacudir · P = pausa') : null,
        knopf('fl-gk haupt', '👍', dannLos ? 'Entendido. ¡A jugar!' : 'Entendido', function () {
          S.tipps.steuerung = 1; speichern();
          if (dannLos) { zuOv(); sitz.spielStart(); } else zurueckPanel();
        })
      ], 'steuer');
    }
    function regelPanel(von) {
      var T = sitz.T, h = el('div', 'fl-hilfe');
      (T.regeln.hilfe || []).forEach(function (s) { h.appendChild(txt('p', '', s)); });
      zeigeOv([
        txt('div', 'fl-titel', T.emoji + ' ' + T.name + ' – cómo se juega'),
        h,
        knopf('fl-gk', '🕹️', 'Ver controles', function () { steuerPanel(false); }),
        knopf('fl-gk haupt', '⬅', 'Atrás', zurueckPanel)
      ], 'regeln');
    }
    function zurueckPanel() {
      if (sitz && sitz.zustand === 'pause') pausePanel();
      else if (sitz && sitz.zustand === 'spiel') zuOv();
      else startPanel();
    }
    function schalter(sym, name, k) {
      var b = knopf('fl-gk', sym, '', function () {
        S.ein[k] = S.ein[k] ? 0 : 1; speichern(); setze();
        if (k === 'ton' && !S.ein.ton) ton.still();
        if (k === 'ansage' && !S.ein.ansage) ton.still();
      });
      function setze() { b.querySelector('span').textContent = name + (S.ein[k] ? ': sí' : ': no'); b.style.opacity = S.ein[k] ? 1 : 0.6; }
      setze();
      return b;
    }
    function zieleListe() {
      var box = el('div', 'fl-was');
      box.appendChild(txt('h3', '', '📋 ¿Qué tengo que hacer?'));
      var ul = document.createElement('ul');
      sitz.regeln.hinweise().forEach(function (s) { ul.appendChild(txt('li', '', s)); });
      box.appendChild(ul);
      return box;
    }
    /* 19.12.: ⚙️ Einstellungen auch vom Startbildschirm aus, mit „↺ Spielstand zurücksetzen“ (gemeinsamer Baustein SpielStand) */
    var vonVorn = window.SpielStand ? window.SpielStand.fuer({
      platz: host, opts: opts, key: KEY, welt: { a: '#5a1a7a', b: '#0b0612', c: '#ff7a1a', g: ['#fff', '#ffd0f0'], l: ['#ffb04a', '#ff6a1a', '#b83a0a'] },
      behalten: ['ein', 'tisch'], bleibt: 'sonido, música y vibración',
      kurz: function () { return '🏆 ' + fmt(bestes()); },
      weg: function () { return [['🏆', 'Tu mejor récord: ' + fmt(bestes())], ['🎰', 'Mesas con récords: ' + window.SpielStand.zaehle(S.hs)], ['🎱', 'Partidas jugadas: ' + spielZahl()]]; },
      leer: function () { return !bestes(); }
    }) : null;
    function bestes() { var m = 0, k; for (k in S.hs) (S.hs[k] || []).forEach(function (x) { if (x.p > m) m = x.p; }); return m; }
    function spielZahl() { var n = 0, k; for (k in S.st) n += (S.st[k] && S.st[k].spiele) || 0; return n; }
    function vonVornZeilen() {
      return vonVorn ? vonVorn.fuelle(el('div'), function (sym, titel, unter) {
        var b = knopf('fl-gk', sym, titel, function () {}), s = txt('small', '', unter);
        s.style.cssText = 'display:block;font-size:13px;font-weight:600;opacity:.7'; b.querySelector('span').appendChild(s); return b;
      }) : null;
    }
    function einstellPanel() {
      var vier = el('div', 'fl-zwei');
      vier.append(schalter('🔊', 'Sonido', 'ton'), schalter('🎵', 'Música', 'musik'), schalter('🗣️', 'Locutor', 'ansage'), schalter('📳', 'Vibración', 'vib'));
      zeigeOv([txt('div', 'fl-titel', '⚙️ Ajustes'), vier, vonVornZeilen(), knopf('fl-gk haupt', '⬅', 'Atrás', zurueckPanel)], 'einst');
    }
    function pausePanel() {
      var neu = knopf('fl-gk', '🔄', 'Nuevo juego', function () {
        if (!neu.dataset.sicher) { neu.dataset.sicher = 1; neu.classList.add('warn'); neu.querySelector('span').textContent = '¿Seguro? Toca otra vez'; return; }
        zuOv(); sitz.spielStart();
      });
      var zwei = el('div', 'fl-zwei');
      zwei.append(schalter('🔊', 'Sonido', 'ton'), schalter('🎵', 'Música', 'musik'), schalter('🗣️', 'Locutor', 'ansage'), schalter('📳', 'Vibración', 'vib'));
      zeigeOv([
        txt('div', 'fl-titel', '⏸ Pausa'),
        knopf('fl-gk haupt', '▶', 'Seguir jugando', weiter),
        zieleListe(),
        zwei,
        knopf('fl-gk', '📜', 'Reglas de esta mesa', function () { regelPanel('pause'); }),
        knopf('fl-gk', '🕹️', 'Controles', function () { steuerPanel(false); }),
        neu, halleKnopf(), heimKnopf(), vonVornZeilen()
      ], 'pause');
    }
    function endePanel(p, platz, e) {
      var T = sitz.T, liste = S.hs[T.id] || [], ol = el('ol', 'fl-liste');
      liste.slice(0, 5).forEach(function (x) {
        var li = document.createElement('li'); li.textContent = fmt(x.p);
        li.appendChild(txt('small', '', datum(x.d)));
        if (x === e) li.className = 'neu';
        ol.appendChild(li);
      });
      zeigeOv([
        txt('div', 'fl-titel', 'Fin del juego'),
        txt('div', 'fl-punkte', fmt(p)),
        txt('p', 'fl-rek', platz === 1 ? (liste.length > 1 ? '🏆 ¡NUEVO RÉCORD!' : '🏆 ¡Tu primer récord!') : 'Puesto ' + platz + ' en tu lista de récords'),
        ol,
        knopf('fl-gk haupt', '🔄', 'Otra vez', function () { zuOv(); sitz.spielStart(); }),
        halleKnopf(), heimKnopf()
      ], 'ende');
      try { if (opts.onNext) opts.onNext(); } catch (er) {}
    }
    function pause(still) {
      if (!sitz || (sitz.zustand !== 'spiel' && sitz.zustand !== 'bonus')) return;
      sitz.vorPause = sitz.zustand; sitz.zustand = 'pause';
      sitz.welt.flipper.forEach(function (f) { f.an = false; });
      sitz.halt = { l: 0, r: 0 };
      if (sitz.zieht) { sitz.zieht = false; sitz.welt.plunger.ziehen = false; }
      ton.mpause = true; ton.still();
      tipp.classList.remove('an'); sitz.tippAn = false;
      if (!still) pausePanel();
    }
    function weiter() {
      zuOv();
      if (sitz && sitz.zustand === 'pause') { sitz.zustand = sitz.vorPause || 'spiel'; ton.mpause = false; ton.wach(); }
    }
    function menueKnopf() {
      ton.wach();
      if (!sitz) return;
      if (sitz.zustand === 'spiel' || sitz.zustand === 'bonus') pause();
      else if (sitz.zustand === 'pause') pausePanel();
      else startPanel();
    }
    function zieleKnopf() {
      ton.wach();
      if (!sitz) return;
      if (sitz.zustand === 'spiel' || sitz.zustand === 'bonus') { pause(); return; }
      if (sitz.zustand === 'pause') { pausePanel(); return; }
      regelPanel('start');
    }

    // ───────── Flipper-Halle (Tisch-Auswahl) ─────────
    function zeigeHalle() {
      zuOv();
      if (sitz) { sitz.weg(); }
      halle.textContent = '';
      var hk = el('div', 'fl-hk');
      if (startDa() || opts.heim) hk.appendChild(knopf('fl-k', '🏠', startDa() ? 'Inicio' : 'Juegos', function () { if (!zumStart() && opts.heim) opts.heim(); }));
      hk.appendChild(txt('h1', '', '🎰 Palacio del Pinball'));
      halle.append(hk, txt('p', 'fl-ht', 'Elige una mesa. Cada una tiene sus rampas, multiball, misiones y un gran final.'));
      var karten = el('div', 'fl-karten');
      FH.tische.forEach(function (T) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'fl-karte';
        var c = FH.vorschau(T, 168, 300); c.className = '';
        var d = document.createElement('div'), best = (S.hs[T.id] || [])[0];
        d.append(txt('h2', '', T.emoji + ' ' + T.name), txt('p', '', T.text), txt('em', '', best ? '🏆 ' + fmt(best.p) : '🏆 aún sin récord'), txt('span', '', '▶ Jugar'));
        b.append(c, d);
        b.addEventListener('click', function () { oeffne(T.id); });
        karten.appendChild(b);
      });
      halle.appendChild(karten);
      if (FH.tische.length < 10) halle.appendChild(txt('p', 'fl-bald', '🔨 Vienen más mesas en camino: llegarán poco a poco.'));
      halle.classList.add('zu');
      halle.scrollTop = 0;
      sitz = null;
    }
    function oeffne(id) {
      var T = FH.tische.filter(function (t) { return t.id === id; })[0] || FH.tische[0];
      if (sitz) sitz.weg();
      halle.classList.remove('zu');
      sitz = new Sitzung(T);
      S.tisch = T.id; speichern();
      passe();
      startPanel();
    }

    // ───────── Größe ─────────
    function passe() {
      var W = wurzel.clientWidth, H = wurzel.clientHeight;
      if (W < 60 || H < 60) return;
      /* Vollbild: links Platz für die Eck-Knöpfe, oben für die Kamera (kommt beides aus dem CSS der Seite) */
      var eck = parseFloat(getComputedStyle(bMenue).marginLeft) || 0, obenR = parseFloat(getComputedStyle(kopf).paddingTop) || 5;
      var frei = W - 2 * 60 - 26 - eck;
      var dh = Math.round(Math.max(30, Math.min(frei / 4, H * 0.12, 110)));
      var kh = Math.round(dh + 5 + obenR);
      kopf.style.height = kh + 'px';
      dmd.groesse(dh * 4, dh);
      var fh = H - kh - 1;
      feld.style.height = fh + 'px';
      if (sitz && (sitz.bw !== W || sitz.bh !== fh)) { sitz.bw = W; sitz.bh = fh; sitz.bild.groesse(W, fh); seitenPassen(); }
    }

    // ───────── Seitenfelder auf breiten Bildschirmen: „Was soll ich tun?“ und Steuerung ─────────
    var seitenAn = false, seitenT = -1, seitenL = '', seitenR = '';
    function seitenPassen() {
      seitenAn = false;
      if (sitz && sitz.bild.cam) {
        var cam = sitz.bild.cam, dpr = sitz.bild.dpr || 1, T = sitz.T, M = T.rand || 34, FW = feld.clientWidth;
        var links = cam.P(-M * 0.3, T.H + M, 0)[0] / dpr, rechts = cam.P(T.W + M * 0.3, T.H + M, 0)[0] / dpr;
        var frei = Math.min(links, FW - rechts) - 24, b = Math.min(330, frei);
        if (frei >= 190) {
          seitenAn = true;
          seiteL.style.width = seiteR.style.width = b + 'px';
          seiteL.style.left = Math.round(links - 12 - b) + 'px';
          seiteR.style.left = Math.round(rechts + 12) + 'px';
        }
      }
      // der Abschuss-Tipp steht dann rechts neben dem Tisch (bei der Feder), sonst unten links
      tipp.style.left = seitenAn ? Math.round(rechts + 12) + 'px' : '';
      tipp.style.maxWidth = seitenAn ? b + 'px' : '';
      seiteL.classList.toggle('zu', seitenAn); seiteR.classList.toggle('zu', seitenAn);
      seitenT = -1; seitenL = seitenR = '';
    }
    function liste(box, titel, zeilen) {
      box.textContent = '';
      box.appendChild(txt('h3', '', titel));
      var ul = document.createElement('ul');
      zeilen.forEach(function (s) { ul.appendChild(txt('li', '', s)); });
      box.appendChild(ul);
    }
    function seitenFuellen(t) {
      if (!seitenAn || !sitz || (t - seitenT < 0.5 && seitenT >= 0)) return;
      seitenT = t;
      var R = sitz.regeln, g = R.g, T = sitz.T, spielt = !!g && (sitz.zustand === 'spiel' || sitz.zustand === 'bonus' || sitz.zustand === 'pause');
      var kurzH = feld.clientHeight < 560;
      var L = spielt ? R.hinweise().slice(0, kurzH ? 3 : 8) : (T.regeln.hilfe || []).slice(0, kurzH ? 2 : 5);
      var kl = (spielt ? 'a' : 'b') + L.join('|');
      if (kl !== seitenL) { seitenL = kl; liste(seiteL, spielt ? '📋 ¿Qué tengo que hacer?' : T.emoji + ' ' + T.name + ' – cómo se juega', L); }
      var Z = [], best = (S.hs[T.id] || [])[0];
      if (spielt) Z.push('🎱 Bola ' + g.kugel + ' de ' + (T.regeln.kugeln || 3) + (g.extra ? ' (+' + g.extra + ' extra)' : ''), '✖️ Bonus ×' + g.bonusX);
      Z.push('🏆 Récord: ' + (best ? fmt(best.p) : 'ninguno aún'));
      if (FEIN) Z.push('⬅ / ➡ (o Shift): flippers', '⌨️ Mantén Espacio y suelta: lanzar', '⬆ Flecha arriba: sacudir', 'P: pausa');
      else {
        Z.push('👈 Toca a la izquierda: flipper izquierdo', '👉 Toca a la derecha: flipper derecho', '🚀 Mantén a la derecha y suelta: lanzar', '👆 Desliza rápido hacia arriba: sacudir');
        if (feld.clientHeight < 560) Z.push('📱 Consejo: pon el teléfono en vertical y la mesa se verá mucho más grande.');
      }
      var kr = Z.join('|');
      if (kr !== seitenR) { seitenR = kr; liste(seiteR, '🕹️ Partida y controles', Z); }
    }
    var ro = window.ResizeObserver ? new ResizeObserver(function () { passe(); }) : null;
    if (ro) ro.observe(wurzel);
    function beiGroesse() { passe(); }
    window.addEventListener('resize', beiGroesse);

    // ───────── Eingabe ─────────
    var zeiger = {};
    function seiteVon(e) { var r = feld.getBoundingClientRect(); return e.clientX - r.left < r.width / 2 ? 'l' : 'r'; }
    feld.addEventListener('pointerdown', function (e) {
      e.preventDefault(); ton.wach();
      if (!sitz || ovArt) return;
      try { feld.setPointerCapture(e.pointerId); } catch (er) {}
      var s = seiteVon(e);
      zeiger[e.pointerId] = { s: s, y0: e.clientY, t0: performance.now(), schub: false };
      sitz.druck(s, true);
    }, { passive: false });
    feld.addEventListener('pointermove', function (e) {
      var z = zeiger[e.pointerId]; if (!z || !sitz) return;
      if (!z.schub && z.y0 - e.clientY > 45 && performance.now() - z.t0 < 320) { z.schub = true; sitz.schubs(z.s === 'l' ? 1 : -1); }
    });
    function hoch(e) {
      var z = zeiger[e.pointerId]; if (!z) return;
      delete zeiger[e.pointerId];
      if (sitz) sitz.druck(z.s, false);
    }
    feld.addEventListener('pointerup', hoch);
    feld.addEventListener('pointercancel', hoch);
    feld.addEventListener('lostpointercapture', hoch);
    wurzel.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    var TL = { ArrowLeft: 'l', ShiftLeft: 'l', KeyA: 'l', KeyY: 'l', KeyZ: 'l', ArrowRight: 'r', ShiftRight: 'r', KeyL: 'r', KeyM: 'r' };
    var unten = {};
    function tasteRunter(e) {
      if (!wurzel.isConnected || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return;
      if (startBild) { if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) { e.preventDefault(); var lk = startBild.el.querySelector('.sb-los'); if (lk) lk.click(); } return; }
      if (!sitz) return;
      if (e.code === 'KeyP' || e.code === 'Escape') { if (!e.repeat) { if (sitz.zustand === 'pause') weiter(); else pause(); } e.preventDefault(); return; }
      if (ovArt) { if ((e.code === 'Enter' || e.code === 'Space') && ovArt === 'start' && !e.repeat) { e.preventDefault(); los(); } return; }
      if (e.repeat) { if (TL[e.code] || e.code === 'Space') e.preventDefault(); return; }
      ton.wach();
      if (TL[e.code]) { e.preventDefault(); if (!unten[e.code]) { unten[e.code] = 1; sitz.druck(TL[e.code], true); } return; }
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowDown') {
        e.preventDefault();
        if (sitz.zustand === 'spiel' && sitz.welt.bereit() && !sitz.zieht) { sitz.zieht = 'taste'; sitz.welt.ziehen(true); }
        return;
      }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); sitz.schubs(Math.random() < 0.5 ? -1 : 1); }
    }
    function tasteHoch(e) {
      if (!sitz) return;
      if (TL[e.code] && unten[e.code]) { delete unten[e.code]; sitz.druck(TL[e.code], false); }
      if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowDown') && sitz.zieht === 'taste') { sitz.zieht = false; sitz.welt.ziehen(false); }
    }
    window.addEventListener('keydown', tasteRunter);
    window.addEventListener('keyup', tasteHoch);
    function sichtbarkeit() { if (document.hidden) pause(); }
    document.addEventListener('visibilitychange', sichtbarkeit);

    // ───────── Bild-Schleife ─────────
    var letzt = performance.now(), warWeg = false, raf = 0;
    // Akku-Schonung (12.12.2026): volle 60 Bilder pro Sekunde nur, solange gespielt wird; Halle, Vorführung und Pause laufen mit 30.
    var akkuT = 0;
    function akkuRuhe(now) {
      var fps = sitz && (sitz.zustand === 'spiel' || sitz.zustand === 'bonus') ? 60 : 30;
      if (akkuT && now - akkuT < 1000 / fps - 4) return true;
      akkuT = now; return false;
    }
    function frame(now) {
      if (tot) return;
      raf = requestAnimationFrame(frame);
      if (!wurzel.isConnected) {
        if (!warWeg) { warWeg = true; pause(); ton.mpause = true; ton.still(); speichern(); }
        return;
      }
      if (warWeg) { warWeg = false; passe(); if (sitz && sitz.zustand !== 'pause') ton.mpause = false; }
      if (document.hidden) { letzt = now; return; }
      if (akkuRuhe(now)) return;
      var dt = Math.min(0.05, Math.max(0, (now - letzt) / 1000));
      letzt = now;
      if (sitz && sitz.bw) { sitz.frame(dt, now / 1000); seitenFuellen(now / 1000); }
      else if (!sitz) dmd.zeichne(now / 1000, function (d) { d.text('PALACIO DEL PINBALL', 64, 11, 13); d.text('ELIGE UNA MESA', 64, 25, 9); });
    }

    // ───────── Startbildschirm (12.12.2026): gemeinsamer Baukasten im Neon-Spielhallen-Look ─────────
    var startBild = null;
    var KUGEL_SVG = '<svg viewBox="0 0 140 132" aria-hidden="true"><defs><radialGradient id="flKugelGlanz" cx=".36" cy=".3" r=".78">' +
      '<stop offset="0" stop-color="#fff"/><stop offset=".16" stop-color="#eef2f8"/><stop offset=".5" stop-color="#9aa6ba"/><stop offset=".82" stop-color="#465066"/><stop offset="1" stop-color="#1c2230"/></radialGradient></defs>' +
      '<path d="M10 14C30 22 42 30 52 42" stroke="#ff7a1a" stroke-width="14" stroke-linecap="round" opacity=".3"/><path d="M14 16C32 24 42 32 50 42" stroke="#ffd0a0" stroke-width="4" stroke-linecap="round" opacity=".7"/>' +
      '<circle cx="76" cy="58" r="35" fill="url(#flKugelGlanz)" stroke="#0c0f18" stroke-width="2.4"/>' +
      '<ellipse cx="63" cy="43" rx="11" ry="7.5" fill="#fff" opacity=".92" transform="rotate(-28 63 43)"/>' +
      '<path d="M98 72a26 26 0 0 1-17 13" fill="none" stroke="#ff3dbb" stroke-width="3.4" stroke-linecap="round" opacity=".85"/>' +
      '<path d="M54 76a26 26 0 0 0 10 8" fill="none" stroke="#5ae0ff" stroke-width="3" stroke-linecap="round" opacity=".8"/>' +
      '<g stroke="#0c0f18" stroke-width="2.6" stroke-linejoin="round"><path d="M14 104c-4-6 2-12 8-9l38 20c4 3 2 9-3 8z" fill="#e0342b"/><path d="M126 104c4-6-2-12-8-9L80 115c-4 3-2 9 3 8z" fill="#e0342b"/></g>' +
      '<path d="M22 99 54 116M118 99 86 116" stroke="#ff8a7a" stroke-width="2.4" stroke-linecap="round"/>' +
      '<circle cx="19" cy="100" r="4" fill="#fff" stroke="#0c0f18" stroke-width="2"/><circle cx="121" cy="100" r="4" fill="#fff" stroke="#0c0f18" stroke-width="2"/>' +
      '</svg>';
    function startRekord() { if (!sitz) return null; var b = (S.hs[sitz.T.id] || [])[0]; return b ? b.p : null; }
    function zeigeStartbild() {
      if (!window.SpielStartbild || opts.ohneStartbild || startBild || !FH.tische.length) return;
      var demo = !!sitz, T = sitz && sitz.T, rek = startRekord();
      if (demo) zuOv();   /* der Vorführ-Automat spielt dahinter, das Start-Fenster kommt erst bei Bedarf */
      wurzel.classList.add('fl-imstart');
      startBild = window.SpielStartbild.zeige(wurzel, {
        hintergrund: demo ? 'demo' : 'voll', z: 30, klasse: 'sb-flipper', css: START_CSS,
        welt: { a: '#5a1a7a', b: '#0b0612', c: '#ff7a1a', h: '#ffe0c0', g: ['#fff', '#ffd0f0'], l: ['#ffb04a', '#ff6a1a', '#b83a0a'] },
        titel: 'Palacio del|Pinball'.split('|'), titelGroesse: [54, 64],
        figurHtml: KUGEL_SVG,
        unter: '¡10 mesas únicas con rampas, multiball y un gran final!',
        pillen: rek != null ? [{ sym: '🏆', wert: fmt(rek), titel: 'Tu récord en esta mesa' }] : [],
        heim: opts.heim ? function () { speichern(); opts.heim(); } : null,
        haupt: demo && sitz.zustand === 'pause' ? { text: 'Seguir jugando', unter: T.emoji + ' ' + T.name + ' · tu bola te espera', fn: function () { weiter(); } }
                    : demo ? { text: 'Jugar', unter: T.emoji + ' ' + T.name + (rek != null ? ' · 🏆 ' + fmt(rek) : ' · aún sin récord'), fn: function () { los(); } }
                    : { text: 'Elegir mesa', unter: FH.tische.length + ' mesas te esperan' },
        kacheln: demo ? [
          { sym: '🎰', text: 'Otra mesa', unter: FH.tische.length + ' mesas', fn: function () { zeigeHalle(); }, farbe: ['#5ae0ff', '#1ab0ff', '#0a5a8a'], titel: 'Elegir otra mesa de pinball' },
          { sym: '❓', text: 'Cómo se juega', unter: 'Reglas y consejos', fn: function () { regelPanel('start'); }, farbe: ['#ff7ad8', '#ff3dbb', '#8a0a5a'], titel: 'Reglas de esta mesa' },
          { sym: '🕹️', text: 'Controles', unter: 'cómo usar los flippers', fn: function () { steuerPanel(false); }, farbe: ['#9cff7a', '#3fe04a', '#1a7a20'], titel: 'Cómo se usan los flippers' },
          { sym: '⚙️', text: 'Ajustes', unter: 'Sonido, música, vibración', fn: function () { einstellPanel(); }, farbe: ['#ffd24a', '#ffa01a', '#8a5000'], titel: 'Sonido, música y vibración, y empezar desde cero' }
        ] : [],
        beimZu: function () { startBild = null; wurzel.classList.remove('fl-imstart'); passe(); if (sitz && !ovArt && sitz.zustand !== 'spiel' && sitz.zustand !== 'bonus') startPanel(); }
      });
    }
    /* 12.12.: Zurück und 🏠 im Spiel führen zum Startbildschirm – dort weiterspielen oder etwas anderes wählen (sein Wunsch) */
    function startDa() { return !!window.SpielStartbild && !(opts && opts.ohneStartbild); }
    function zumStart() {
      if (tot || startBild || !startDa() || !FH.tische.length) return false;
      if (sitz && (sitz.zustand === 'spiel' || sitz.zustand === 'bonus')) pause(true);   /* die Kugel wartet */
      speichern(); zeigeStartbild(); return !!startBild;
    }
    var START_CSS = '' +
      '.fl-imstart .fl-kopf{visibility:hidden}' +
      /* Neon-Spielhalle: lila Leuchten oben, Retro-Gitterboden unten */
      '.sb-flipper.sb-voll .sb-grund{background:radial-gradient(120% 70% at 50% 25%,#3a1450 0%,#12061e 60%,#060409 100%)}' +
      '.sb-flipper.sb-voll .sb-grund::after{top:60%;bottom:-20%;left:-60%;right:-60%;background:linear-gradient(rgba(255,61,187,.6) 2px,rgba(0,0,0,0) 2px) 0 0/100% 34px,linear-gradient(90deg,rgba(255,122,26,.55) 2px,rgba(0,0,0,0) 2px) 50% 0/46px 100%;' +
        'transform:perspective(240px) rotateX(58deg);transform-origin:50% 0;-webkit-mask:linear-gradient(rgba(0,0,0,0),#000 45%);mask:linear-gradient(rgba(0,0,0,0),#000 45%)}' +
      /* Neon-Schriftzug */
      '.sb-flipper .sb-zl .sb-r{color:#1a0610;-webkit-text-stroke:.09em #ff7a1a;text-shadow:0 0 .12em #ff7a1a,0 0 .35em #ff4a00,0 0 .8em rgba(255,74,0,.55)}' +
      '.sb-flipper .sb-zl.sb-z2 .sb-r{-webkit-text-stroke-color:#ff3dbb;text-shadow:0 0 .12em #ff3dbb,0 0 .35em #ff00a0,0 0 .8em rgba(255,0,160,.55)}' +
      '.sb-flipper .sb-zl .sb-f{background-image:linear-gradient(#fff 45%,#ffe0c0)}' +
      '.sb-flipper .sb-zl.sb-z2{animation:sbNeon 3.2s linear 1.2s 5}' +
      '@keyframes sbNeon{0%,90%,100%{opacity:1}91%{opacity:.35}92%{opacity:1}95%{opacity:.55}96%{opacity:1}}' +
      /* Neon-Knöpfe: dunkles Glas, leuchtender Rand in der eigenen Farbe */
      '.sb-flipper .sb-kachel{background:rgba(16,6,26,.8);border-radius:14px;box-shadow:inset 0 0 0 2px var(--k1),0 0 14px var(--k2),inset 0 0 16px rgba(255,255,255,.04)}' +
      '.sb-flipper .sb-kachel:active{transform:scale(.97);box-shadow:inset 0 0 0 2px #fff,0 0 22px var(--k2)}' +
      '.sb-flipper .sb-kachel::before{content:none}' +
      '.sb-flipper .sb-ks{background:none;border-radius:50%;box-shadow:inset 0 0 0 2px var(--k1),0 0 10px var(--k2)}' +
      '.sb-flipper .sb-kt b{color:var(--k1);text-shadow:0 0 9px var(--k2)}' +
      '.sb-flipper .sb-kt small{color:#e0d0f0;text-shadow:none}' +
      '.sb-flipper .sb-heim,.sb-flipper .sb-pille{background:rgba(12,4,20,.75);border-color:rgba(255,122,26,.6);box-shadow:0 0 10px rgba(255,122,26,.3)}' +
      '.sb-flipper .sb-figur svg{width:150px;height:141px}' +
      '.sb-flipper .sb-maskott{width:150px;height:144px}' +
      '.sb-kurz.sb-flipper .sb-figur svg{width:110px;height:104px}' +
      '.sb-kurz.sb-flipper .sb-maskott{width:110px;height:106px}' +
      '.sb-quer.sb-flipper .sb-figur svg{width:76px;height:72px}' +
      '.sb-quer.sb-flipper .sb-maskott{width:80px;height:74px}';

    // Start: letzter Tisch (oder die Halle, wenn es mehrere gibt und noch keiner gewählt wurde)
    if (!FH.tische.length) { wurzel.appendChild(txt('p', 'fl-unter', 'No se encontraron mesas.')); }
    else if (S.tisch && FH.tische.some(function (t) { return t.id === S.tisch; })) oeffne(S.tisch);
    else if (FH.tische.length > 1) { passe(); zeigeHalle(); }
    else oeffne(FH.tische[0].id);
    requestAnimationFrame(function () { passe(); });
    zeigeStartbild();
    raf = requestAnimationFrame(frame);

    function back() {
      if (startBild) return false;   // Startbildschirm: die Seite darf gehen
      if (ovArt === 'regeln' || ovArt === 'steuer' || ovArt === 'einst') { zurueckPanel(); return true; }
      if (zumStart()) return true;
      if (ovArt === 'pause') { weiter(); return true; }
      if (sitz && (sitz.zustand === 'spiel' || sitz.zustand === 'bonus')) { pause(); return true; }
      if (halle.classList.contains('zu')) return false;
      if (FH.tische.length > 1) { zeigeHalle(); return true; }
      return false;
    }
    function destroy() {
      speichern(); tot = true; cancelAnimationFrame(raf);
      if (startBild) { var sb0 = startBild; startBild = null; sb0.zu(true); }
      if (sitz) sitz.weg();
      ton.musikStop(); ton.still();
      window.removeEventListener('resize', beiGroesse);
      window.removeEventListener('keydown', tasteRunter);
      window.removeEventListener('keyup', tasteHoch);
      document.removeEventListener('visibilitychange', sichtbarkeit);
      if (ro) ro.disconnect();
      if (ton.ac) { try { ton.ac.close(); } catch (e) {} ton.ac = null; }
      if (wurzel.parentNode) wurzel.parentNode.removeChild(wurzel);
    }
    return {
      destroy: destroy, back: back, zumStart: zumStart,
      wartet: function () { return !!(sitz && /^(spiel|pause|bonus)$/.test(sitz.zustand)); },   // die Kugel wartet – das liegt nur hier im Speicher
      _test: {
        sitz: function () { return sitz; }, S: function () { return S; }, oeffne: oeffne, halle: zeigeHalle,
        los: function () { zuOv(); S.tipps.steuerung = 1; sitz.spielStart(); }, pause: pause, weiter: weiter,
        ov: function () { return ovArt; }, passe: passe
      }
    };
  };
  var spielStart = FH.start;
  FH.start = function (platz, opts) { return (window.SpielStand ? window.SpielStand.huelle(spielStart) : spielStart)(platz, opts); };
})(window.FlipperHalle = window.FlipperHalle || {});
/* Flipper-Halle – Tisch 1: 👻 Spukvilla (eigener Tisch: Villa mit Treppe, Kamin, Dachboden, Gruft und Kürbis-Bumpern). */
(function (FH) {
  'use strict';
  var TAU = Math.PI * 2, bogen = FH.bogen;

  // ───────── kleine Mal-Hilfen ─────────
  function wolke(x, cx, cy, b, h, a) {
    x.fillStyle = 'rgba(40,24,70,' + (a || 0.55) + ')';
    for (var i = -2; i <= 2; i++) { x.beginPath(); x.ellipse(cx + i * b * 0.22, cy + Math.abs(i) * h * 0.12, b * 0.3, h * (1 - Math.abs(i) * 0.18), 0, 0, TAU); x.fill(); }
  }
  function fledermaus(x, cx, cy, s, w) {
    x.save(); x.translate(cx, cy); x.rotate(w || 0); x.scale(s, s);
    x.beginPath();
    x.moveTo(0, -3);
    x.quadraticCurveTo(4, -8, 10, -9); x.quadraticCurveTo(16, -9, 22, -4);
    x.quadraticCurveTo(18, -3, 17, 1); x.quadraticCurveTo(14, -2, 11, 2); x.quadraticCurveTo(8, -1, 4, 3);
    x.lineTo(2, 4); x.lineTo(0, 6); x.lineTo(-2, 4); x.lineTo(-4, 3);
    x.quadraticCurveTo(-8, -1, -11, 2); x.quadraticCurveTo(-14, -2, -17, 1); x.quadraticCurveTo(-18, -3, -22, -4);
    x.quadraticCurveTo(-16, -9, -10, -9); x.quadraticCurveTo(-4, -8, 0, -3);
    x.closePath(); x.fillStyle = '#06030b'; x.fill();
    x.restore();
  }
  function grab(x, cx, cy, w, h, dreh, kreuz) {
    x.save(); x.translate(cx, cy); x.rotate(dreh || 0);
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.beginPath(); x.ellipse(3, h * 0.5, w * 0.7, 5, 0, 0, TAU); x.fill();
    var g = x.createLinearGradient(-w / 2, 0, w / 2, 0);
    g.addColorStop(0, '#4b5260'); g.addColorStop(0.5, '#6b7382'); g.addColorStop(1, '#3a404c');
    x.fillStyle = g;
    if (kreuz) {
      x.fillRect(-w * 0.12, -h * 0.5, w * 0.24, h); x.fillRect(-w * 0.4, -h * 0.25, w * 0.8, w * 0.24);
    } else {
      x.beginPath(); x.moveTo(-w / 2, h / 2); x.lineTo(-w / 2, -h / 2 + w / 2); x.arc(0, -h / 2 + w / 2, w / 2, Math.PI, 0); x.lineTo(w / 2, h / 2); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(20,20,26,0.75)'; x.lineWidth = 1.2;
      x.beginPath(); x.moveTo(-w * 0.25, -h * 0.05); x.lineTo(w * 0.25, -h * 0.05); x.moveTo(-w * 0.25, h * 0.12); x.lineTo(w * 0.2, h * 0.12); x.stroke();
    }
    x.fillStyle = '#1f3a1c';
    for (var i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(i * w * 0.13 - 2, h / 2 + 1); x.lineTo(i * w * 0.13, h / 2 - 6); x.lineTo(i * w * 0.13 + 2, h / 2 + 1); x.fill(); }
    x.restore();
  }
  function netz(x, cx, cy, r, a0, a1) {
    x.strokeStyle = 'rgba(230,230,255,0.22)'; x.lineWidth = 0.8;
    var n = 7, i, k;
    for (i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.stroke(); }
    for (k = 1; k <= 5; k++) {
      var rr = r * k / 5.4;
      x.beginPath();
      for (i = 0; i <= n; i++) { var b = a0 + (a1 - a0) * i / n, px = cx + Math.cos(b) * rr, py = cy + Math.sin(b) * rr; if (i) x.quadraticCurveTo(cx + Math.cos(b - (a1 - a0) / n / 2) * rr * 0.86, cy + Math.sin(b - (a1 - a0) / n / 2) * rr * 0.86, px, py); else x.moveTo(px, py); }
      x.stroke();
    }
  }
  function winkel(x, cx, cy, s, farbe) {   // kleiner Pfeil-Winkel auf dem Boden (Fahrtrichtung)
    x.strokeStyle = farbe; x.lineWidth = 3; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(cx - s, cy + s * 0.6); x.lineTo(cx, cy - s * 0.4); x.lineTo(cx + s, cy + s * 0.6); x.stroke();
  }

  // ───────── Spielfeld-Kunst (flach) ─────────
  function kunst(x, T, K) {
    var i, r = K.rng(1313);
    // Nachthimmel oben → Garten unten
    x.fillStyle = K.verlauf(x, 0, 0, 0, 1200, [[0, '#140b30'], [0.27, '#271348'], [0.45, '#1f1b40'], [0.62, '#16291f'], [1, '#0a130d']]);
    x.fillRect(-40, -40, 700, 1300);
    K.sterne(x, 170, 25, 25, 585, 600, 77);
    // Mond
    K.nebel(x, 140, 140, 175, 175, 0.24, '#fff0b8');
    x.fillStyle = K.verlauf(x, 100, 100, 180, 190, [[0, '#fffbe8'], [1, '#e2cf92']]);
    x.beginPath(); x.arc(140, 140, 52, 0, TAU); x.fill();
    x.fillStyle = 'rgba(150,128,80,0.3)';
    [[124, 124, 11], [160, 150, 8], [136, 166, 6], [158, 118, 5], [112, 150, 4]].forEach(function (c) { x.beginPath(); x.arc(c[0], c[1], c[2], 0, TAU); x.fill(); });
    wolke(x, 112, 186, 110, 13); wolke(x, 215, 112, 80, 9, 0.45); wolke(x, 470, 88, 120, 13); wolke(x, 520, 300, 70, 9, 0.4);
    fledermaus(x, 150, 118, 1.25, 0.1); fledermaus(x, 214, 176, 0.85, -0.2); fledermaus(x, 468, 150, 0.8, 0.15); fledermaus(x, 88, 262, 0.7, -0.1);
    // Hügel mit Kürbisfeld hinter den Bumpern
    x.fillStyle = '#100a1f';
    x.beginPath(); x.moveTo(230, 400); x.quadraticCurveTo(330, 230, 600, 250); x.lineTo(600, 420); x.closePath(); x.fill();
    K.nebel(x, 366, 278, 125, 95, 0.22, '#ff7b1c');
    // kahler Baum rechts oben
    x.strokeStyle = '#07040d'; x.lineCap = 'round';
    function ast(x0, y0, l, w, d) {
      if (d > 5 || l < 6) return;
      var x1 = x0 + Math.cos(w) * l, y1 = y0 + Math.sin(w) * l;
      x.lineWidth = Math.max(1, 7 - d * 1.3); x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
      ast(x1, y1, l * 0.72, w - 0.45 - r() * 0.2, d + 1); ast(x1, y1, l * 0.68, w + 0.4 + r() * 0.2, d + 1);
    }
    ast(520, 300, 44, -1.75, 0);
    // linker Gang und Abschuss-Gang dunkler, mit Richtungs-Winkeln
    x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(15, 330, 53, 280); x.fillRect(550, 340, 50, 880);
    for (i = 0; i < 4; i++) winkel(x, 42, 560 - i * 50, 9, 'rgba(255,224,102,0.35)');
    for (i = 0; i < 7; i++) winkel(x, 572, 1040 - i * 90, 9, 'rgba(185,140,255,0.3)');
    // Weg zur Villa (Pflastersteine)
    K.pfad(x, [[238, 530], [330, 530], [402, 1070], [166, 1070]]);
    x.fillStyle = 'rgba(38,34,46,0.9)'; x.fill();
    x.save(); K.pfad(x, [[238, 530], [330, 530], [402, 1070], [166, 1070]]); x.clip();
    for (i = 0; i < 260; i++) {
      var sx = 160 + r() * 250, sy = 530 + r() * 540;
      x.fillStyle = 'rgba(' + (70 + r() * 40 | 0) + ',' + (66 + r() * 34 | 0) + ',' + (80 + r() * 40 | 0) + ',0.55)';
      x.beginPath(); x.ellipse(sx, sy, 6 + r() * 6, 4 + r() * 3, r() * 3, 0, TAU); x.fill();
    }
    x.restore();
    // Friedhof links und rechts
    grab(x, 112, 702, 24, 32, -0.12); grab(x, 168, 742, 20, 28, 0.08, true); grab(x, 98, 790, 22, 30, 0.1);
    grab(x, 430, 700, 24, 32, 0.1); grab(x, 486, 742, 20, 28, -0.08, true); grab(x, 440, 790, 22, 30, -0.12);
    // Spinnennetz in der rechten Ecke über den Spinnen
    netz(x, 546, 420, 95, Math.PI * 0.5, Math.PI * 1.05);
    // großer Geist zwischen den Schleudern
    x.save(); x.globalAlpha = 0.14; x.fillStyle = '#e8e4ff';
    x.beginPath(); x.arc(284, 900, 40, Math.PI, 0);
    x.lineTo(324, 975); for (i = 0; i < 5; i++) { x.quadraticCurveTo(316 - i * 16, 990, 308 - i * 16, 975); }
    x.closePath(); x.fill();
    x.globalAlpha = 0.3; x.fillStyle = '#0a0612';
    x.beginPath(); x.ellipse(270, 898, 7, 10, 0, 0, TAU); x.ellipse(298, 898, 7, 10, 0, 0, TAU); x.fill();
    x.beginPath(); x.ellipse(284, 925, 9, 7, 0, 0, TAU); x.fill();
    x.restore();
    // Bodennebel
    for (i = 0; i < 9; i++) K.nebel(x, 40 + r() * 520, 640 + r() * 420, 90 + r() * 70, 26 + r() * 18, 0.08, '#d9d4ff');
    // Das Innere der Villa
    x.save();
    K.pfad(x, [[170, 530], [170, 415], [250, 378], [284, 360], [318, 378], [398, 415], [398, 530]]);
    x.clip();
    x.fillStyle = '#24131f'; x.fillRect(160, 350, 250, 190);
    for (i = 0; i < 12; i++) {   // Treppe links
      var yy = 528 - i * 12;
      x.fillStyle = i % 2 ? '#4d2e40' : '#3b2232'; x.fillRect(170, yy - 12, 80, 12);
      x.fillStyle = 'rgba(255,220,180,0.13)'; x.fillRect(170, yy - 12, 80, 2);
    }
    x.fillStyle = '#5a2418'; x.fillRect(250, 355, 68, 180);   // Kamin aus Ziegeln
    x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 1;
    for (yy = 358; yy < 535; yy += 10) for (var xx = 250 - ((yy / 10) % 2) * 7; xx < 318; xx += 14) x.strokeRect(xx, yy, 14, 10);
    K.nebel(x, 284, 432, 44, 38, 0.7, '#ff7a1a');
    K.nebel(x, 284, 440, 22, 18, 0.6, '#ffd36b');
    x.fillStyle = '#2c2032'; x.fillRect(318, 355, 80, 180);   // Dachboden: schräge Bretter
    x.strokeStyle = 'rgba(255,255,255,0.08)';
    for (i = 0; i < 16; i++) { x.beginPath(); x.moveTo(318 + i * 10, 535); x.lineTo(278 + i * 10, 355); x.stroke(); }
    x.restore();
    // Schutzblech unten (Schürze)
    x.fillStyle = K.verlauf(x, 0, 1110, 0, 1215, [[0, '#1c1028'], [1, '#0a0610']]);
    x.fillRect(10, 1112, 540, 110);
    x.fillStyle = '#7a4bb0'; x.fillRect(10, 1110, 540, 3);
  }

  function kunst2(x, T, K) {
    var o = { rand: 'rgba(0,0,0,0.7)', randB: 3 };
    K.text(x, 'ESCALERA', 205, 542, 11, '#a6ffc6', o);
    K.text(x, 'CHIMENEA', 284, 538, 11, '#ffc08a', o);
    K.text(x, 'DESVÁN', 363, 542, 10, '#d9c2ff', o);
    K.text(x, 'CRIPTA', 134, 562, 11, '#e0c2ff', o);
    K.text(x, 'CANDELABRO', 42, 520, 9, '#ffe9a0', { w: -90, rand: 'rgba(0,0,0,0.7)', randB: 3 });
    K.text(x, 'CASA EMBRUJADA', 284, 1158, 40, '#d6b8ff', { rand: '#1a0b2a', randB: 6, leuchten: '#8a4bff', abstand: 2 });
    K.text(x, 'Cripta · Chimenea · Hora Fantasma', 284, 1192, 13, 'rgba(214,184,255,0.7)', { dick: false });
    K.text(x, '🎃', 72, 1160, 30, '#fff', {}); K.text(x, '🎃', 496, 1160, 30, '#fff', {});
  }

  // ───────── 3D-Deko: Dach, Türmchen, Schornstein, Torbögen ─────────
  function deko3d(x, B) {
    var cam = B.cam, i, j;
    function P(X, Y, Z) { return cam.P(X, Y, Z); }
    // Dachfläche hinter der Dachkante
    var dach = [[170, 415], [250, 378], [284, 360], [318, 378], [398, 415]];
    for (i = 0; i < dach.length - 1; i++) {
      var a = dach[i], b = dach[i + 1];
      var q = [P(a[0], a[1], 26), P(b[0], b[1], 26), P(b[0], b[1] - 16, 46), P(a[0], a[1] - 16, 46)];
      x.beginPath(); x.moveTo(q[0][0], q[0][1]); for (j = 1; j < 4; j++) x.lineTo(q[j][0], q[j][1]); x.closePath();
      x.fillStyle = i % 2 ? '#352744' : '#2b1f3a'; x.fill();
      x.strokeStyle = 'rgba(0,0,0,0.55)'; x.lineWidth = 1; x.stroke();
      x.strokeStyle = 'rgba(0,0,0,0.3)';
      for (j = 1; j < 4; j++) {   // Schindel-Reihen
        var t = j / 4, l = P(a[0], a[1] - 16 * t, 26 + 20 * t), rr = P(b[0], b[1] - 16 * t, 26 + 20 * t);
        x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(rr[0], rr[1]); x.stroke();
      }
      x.strokeStyle = '#7d5ca0'; x.lineWidth = Math.max(1, q[2][2] * 2);
      x.beginPath(); x.moveTo(q[3][0], q[3][1]); x.lineTo(q[2][0], q[2][1]); x.stroke();
    }
    // Schornstein mit Rauch
    B.block(x, [[276, 347], [292, 347], [292, 361], [276, 361]], 0, 66, '#6a2a1c', '#8a3a28', 'rgba(0,0,0,0.5)');
    for (i = 0; i < 4; i++) {
      var s = P(286 + i * 6, 350 - i * 8, 76 + i * 14);
      x.fillStyle = 'rgba(205,200,225,' + (0.2 - i * 0.04).toFixed(2) + ')';
      x.beginPath(); x.arc(s[0], s[1], (9 + i * 4) * s[2], 0, TAU); x.fill();
    }
    // Türmchen an den Ecken
    [[180, 424], [388, 424]].forEach(function (tp) {
      var m = B.walze(x, tp[0], tp[1], 0, 58, 12, '#3b2b4d', '#4b3a60');
      var w1 = P(tp[0] - 4, tp[1] + 14, 30), w2 = P(tp[0] + 4, tp[1] + 14, 44);
      x.fillStyle = '#ffd36b'; x.fillRect(w1[0], w2[1], w2[0] - w1[0], w1[1] - w2[1]);
      x.fillStyle = 'rgba(255,211,107,0.25)'; x.fillRect(w1[0] - 3, w2[1] - 3, w2[0] - w1[0] + 6, w1[1] - w2[1] + 6);
      var sp = P(tp[0], tp[1], 96);
      x.fillStyle = '#1e1430';
      x.beginPath(); x.moveTo(m[0] - m[2] * 1.25, m[1]); x.lineTo(sp[0], sp[1]); x.lineTo(m[0] + m[2] * 1.25, m[1]);
      x.ellipse(m[0], m[1], m[2] * 1.25, m[3] * 1.25, 0, 0, Math.PI); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(160,120,210,0.6)'; x.lineWidth = 1; x.beginPath(); x.moveTo(m[0], m[1] + m[3] * 1.2); x.lineTo(sp[0], sp[1]); x.stroke();
    });
    // Torbögen über den drei Eingängen
    [[170, 240, 54], [240, 328, 46], [328, 398, 54]].forEach(function (tb) {
      var x0 = tb[0], x1 = tb[1], y = 525, n = 16, k;
      B.walze(x, x0, y, 0, 30, 5, '#4a3560', '#6a5080');
      B.walze(x, x1, y, 0, 30, 5, '#4a3560', '#6a5080');
      x.lineCap = 'round';
      x.beginPath();
      for (k = 0; k <= n; k++) { var t = k / n, q2 = P(x0 + (x1 - x0) * t, y, 30 + (tb[2] - 30) * Math.sin(t * Math.PI)); if (k) x.lineTo(q2[0], q2[1]); else x.moveTo(q2[0], q2[1]); }
      var f = P(x0, y, 30)[2];
      x.strokeStyle = '#2c1f3d'; x.lineWidth = Math.max(2, f * 9); x.stroke();
      x.strokeStyle = '#8f6cb8'; x.lineWidth = Math.max(1, f * 2.4); x.stroke();
    });
  }

  function kuerbis(x, m, lit) {
    var cx = m[0], cy = m[1], rx = m[2], ry = m[3];
    x.strokeStyle = 'rgba(120,40,0,0.55)'; x.lineWidth = Math.max(1, rx * 0.06);
    [0.35, 0.7].forEach(function (k) { x.beginPath(); x.ellipse(cx, cy, rx * k, ry * 0.98, 0, 0, TAU); x.stroke(); });
    var an = lit > 0.05;
    x.fillStyle = an ? 'rgba(255,236,140,' + (0.65 + 0.35 * lit).toFixed(2) + ')' : 'rgba(55,18,0,0.88)';
    function auge(ax) { x.beginPath(); x.moveTo(ax - rx * 0.14, cy - ry * 0.02); x.lineTo(ax, cy - ry * 0.42); x.lineTo(ax + rx * 0.14, cy - ry * 0.02); x.closePath(); x.fill(); }
    auge(cx - rx * 0.36); auge(cx + rx * 0.36);
    x.beginPath(); x.moveTo(cx - rx * 0.56, cy + ry * 0.18);
    var z = 6;
    for (var i = 1; i <= z; i++) x.lineTo(cx - rx * 0.56 + rx * 1.12 * i / z, cy + ry * (i % 2 ? 0.34 : 0.18));
    x.lineTo(cx + rx * 0.4, cy + ry * 0.55); x.lineTo(cx - rx * 0.4, cy + ry * 0.55); x.closePath(); x.fill();
    x.fillStyle = '#3d6b2a'; x.fillRect(cx - rx * 0.08, cy - ry * 1.05, rx * 0.16, ry * 0.35);
  }

  // ───────── Lichter ─────────
  var lichter = [
    { id: 'pfRampeL', x: 205, y: 578, form: 'pfeil', g: 13, farbe: '#57e389' },
    { id: 'pfKamin', x: 284, y: 566, form: 'pfeil', g: 13, farbe: '#ff9a3c' },
    { id: 'pfRampeR', x: 363, y: 578, form: 'pfeil', g: 13, farbe: '#b98cff' },
    { id: 'pfGruft', x: 152, y: 590, form: 'pfeil', g: 12, farbe: '#e0a6ff', w: -18 },
    { id: 'pfOrbit', x: 42, y: 652, form: 'pfeil', g: 12, farbe: '#ffe066' },
    { id: 'pfSpinnen', x: 478, y: 590, form: 'pfeil', g: 12, farbe: '#ff5a5a', w: 72 },
    { id: 'lMitternacht', x: 284, y: 700, form: 'stern', g: 22, farbe: '#ffd23a', sym: '🌙', ts: 16 },
    { id: 'lJackpot', x: 284, y: 778, form: 'rechteck', g: 32, g2: 10, farbe: '#ffd23a', text: 'JACKPOT', ts: 10 },
    { id: 'lX2', x: 236, y: 834, form: 'kreis', g: 11, farbe: '#5ec8ff', text: '2×', ts: 10 },
    { id: 'lX3', x: 268, y: 834, form: 'kreis', g: 11, farbe: '#5ec8ff', text: '3×', ts: 10 },
    { id: 'lX4', x: 300, y: 834, form: 'kreis', g: 11, farbe: '#5ec8ff', text: '4×', ts: 10 },
    { id: 'lX5', x: 332, y: 834, form: 'kreis', g: 11, farbe: '#5ec8ff', text: '5×', ts: 10 },
    { id: 'lNochmal', x: 284, y: 1004, form: 'rechteck', g: 28, g2: 9, farbe: '#3dff7a', text: 'RESCATE', ts: 9 },
    { id: 'lExtra', x: 42, y: 712, form: 'rechteck', g: 18, g2: 8, farbe: '#ff9a2e', text: 'EXTRA', ts: 8 },
    { id: 'lKick', x: 37, y: 966, form: 'rechteck', g: 14, g2: 7, farbe: '#ff5a5a', text: 'KICK', ts: 8 },
    { id: 'lB1', x: 324, y: 194, form: 'kreis', g: 9, farbe: '#ffcf5a', sym: '🕯️', ts: 11 },
    { id: 'lB2', x: 372, y: 194, form: 'kreis', g: 9, farbe: '#ffcf5a', sym: '🕯️', ts: 11 },
    { id: 'lB3', x: 420, y: 194, form: 'kreis', g: 9, farbe: '#ffcf5a', sym: '🕯️', ts: 11 },
    { id: 'lZ1', x: 264, y: 501, form: 'rechteck', g: 8, g2: 5, farbe: '#ff9a3c' },
    { id: 'lZ2', x: 284, y: 501, form: 'rechteck', g: 8, g2: 5, farbe: '#ff9a3c' },
    { id: 'lZ3', x: 304, y: 501, form: 'rechteck', g: 8, g2: 5, farbe: '#ff9a3c' },
    { id: 'lG1', x: 118, y: 532, form: 'raute', g: 7, farbe: '#3dff7a' },
    { id: 'lG2', x: 134, y: 542, form: 'raute', g: 7, farbe: '#3dff7a' },
    { id: 'lG3', x: 150, y: 532, form: 'raute', g: 7, farbe: '#3dff7a' },
    { id: 'lSp1', x: 514, y: 516, form: 'kreis', g: 9, farbe: '#ff5a5a', sym: '🕷️', ts: 10 },
    { id: 'lSp2', x: 514, y: 561, form: 'kreis', g: 9, farbe: '#ff5a5a', sym: '🕷️', ts: 10 },
    { id: 'lSp3', x: 514, y: 606, form: 'kreis', g: 9, farbe: '#ff5a5a', sym: '🕷️', ts: 10 }
  ];
  var MS = ['📚', '🧪', '💃', '🕸️', '🍷', '⚰️'];
  for (var mi = 0; mi < 6; mi++) {
    var wk = (200 + mi * 28) * Math.PI / 180;
    lichter.push({ id: 'lM' + (mi + 1), x: Math.round(284 + 95 * Math.cos(wk)), y: Math.round(700 + 95 * Math.sin(wk)), form: 'kreis', g: 12, farbe: '#c77dff', sym: MS[mi], ts: 12 });
  }

  var T = {
    id: 'spukvilla', name: 'Casa Embrujada', emoji: '👻',
    text: 'Fantasmas, calabazas y una escalera embrujada. Encierra 3 bolas en la cripta: ¡llega la Hora Fantasma!',
    W: 600, H: 1200, rand: 34,
    farben: {
      gehaeuse: '#1a0e22', randSeite: '#2b1a3a', randOben: '#5c3d75', leit: '#3b2f4a', leitOben: '#a08cc0',
      schleuder: '#3d1b5c', schleuderRand: '#9dff6b', pfosten: '#c9ced6', flipper: '#efe9dc', flipperGummi: '#7a2bd6',
      bumperKappe: '#ff7b1c', bumperKoerper: '#2c1d12', bumperLicht: '#ffb040'
    },
    umriss: [[15, 1220]].concat(bogen(305, 305, 290, 180, 360, 40)).concat([[595, 1220]]),
    waende: [
      { art: 'rand', d: 10, h: 46, mat: 'holz', p: [[15, 1186]].concat(bogen(305, 305, 290, 180, 360, 36)).concat([[595, 1186]]) },
      { art: 'leit', d: 8, h: 30, p: [[550, 1186], [550, 380]] },                                   // Abschuss-Gang
      { art: 'tor', d: 4, h: 22, p: [[551, 376], [592, 333]], ow: [-0.72, -0.69] },                 // Tor oben rechts
      { art: 'leit', d: 8, h: 30, p: [[68, 352], [68, 600]] },                                      // linker Gang
      { art: 'tor', d: 4, h: 22, p: [[19, 330], [69, 353]], ow: [0.42, -0.91] },                    // Tor oben links
      { art: 'leit', d: 8, h: 28, p: [[170, 525], [170, 415], [250, 378], [284, 360], [318, 378], [398, 415], [398, 525]] },  // Villa
      { art: 'leit', d: 8, h: 28, p: [[240, 525], [250, 490], [250, 380]] },                        // Kamin links
      { art: 'leit', d: 8, h: 28, p: [[328, 525], [318, 490], [318, 380]] },                        // Kamin rechts
      { art: 'leit', d: 6, h: 22, p: [[300, 122], [300, 170]] },                                    // Bahnen oben
      { art: 'leit', d: 6, h: 22, p: [[348, 122], [348, 170]] },
      { art: 'leit', d: 6, h: 22, p: [[396, 122], [396, 170]] },
      { art: 'leit', d: 6, h: 22, p: [[444, 122], [444, 170]] },
      { art: 'leit', d: 8, h: 26, p: [[58, 830], [58, 990], [165, 1034]] },                         // Ein-/Ausbahn links
      { art: 'leit', d: 8, h: 26, p: [[506, 830], [506, 990], [403, 1034]] },                       // Ein-/Ausbahn rechts
      { art: 'leit', d: 8, h: 26, p: [[170, 440], [108, 465]] },                                   // Dach über der Gruft
      { art: 'gummi', d: 8, h: 16, p: [[546, 700], [516, 768]] }                                   // Schräge über der rechten Ausbahn
    ],
    pfosten: [
      { x: 68, y: 600, r: 6 }, { x: 550, y: 380, r: 5, mat: 'metall' },
      { x: 170, y: 525, r: 7 }, { x: 240, y: 525, r: 6 }, { x: 328, y: 525, r: 6 }, { x: 398, y: 525, r: 7 },
      { x: 516, y: 768, r: 6 },
      { x: 284, y: 354, r: 9, mat: 'holz' },
      { x: 58, y: 830, r: 4 }, { x: 506, y: 830, r: 4 },
      { x: 300, y: 122, r: 4, mat: 'metall' }, { x: 348, y: 122, r: 4, mat: 'metall' }, { x: 396, y: 122, r: 4, mat: 'metall' }, { x: 444, y: 122, r: 4, mat: 'metall' }
    ],
    bumper: [
      { id: 'k1', x: 322, y: 250, r: 28, kick: 1350 },
      { id: 'k2', x: 412, y: 240, r: 28, kick: 1350 },
      { id: 'k3', x: 370, y: 326, r: 28, kick: 1350 }
    ],
    schleudern: [
      { id: 'sl', a: [112, 860], b: [112, 948], c: [162, 980], kick: 1100 },
      { id: 'sr', a: [456, 860], b: [456, 948], c: [406, 980], kick: 1100 }
    ],
    ziele: [
      { id: 's1', a: [538, 500], b: [538, 532], art: 'steh', bank: 'spinnen', farbe: '#e83b3b' },
      { id: 's2', a: [538, 545], b: [538, 577], art: 'steh', bank: 'spinnen', farbe: '#e83b3b' },
      { id: 's3', a: [538, 590], b: [538, 622], art: 'steh', bank: 'spinnen', farbe: '#e83b3b' },
      { id: 'z1', a: [254, 478], b: [274, 478], art: 'fall', bank: 'kamin', farbe: '#d9662b' },
      { id: 'z2', a: [274, 478], b: [294, 478], art: 'fall', bank: 'kamin', farbe: '#d9662b' },
      { id: 'z3', a: [294, 478], b: [314, 478], art: 'fall', bank: 'kamin', farbe: '#d9662b' }
    ],
    flipper: [
      { id: 'fl', seite: 'l', x: 175, y: 1050, len: 86, r0: 13, r1: 7, ruhe: 28, hoch: -28 },
      { id: 'fr', seite: 'r', x: 393, y: 1050, len: 86, r0: 13, r1: 7, ruhe: 152, hoch: 208 }
    ],
    spinner: [{ id: 'kron', a: [22, 470], b: [63, 470] }],
    schalter: [
      { id: 'bahn1', a: [310, 150], b: [338, 150], sicht: true },
      { id: 'bahn2', a: [358, 150], b: [386, 150], sicht: true },
      { id: 'bahn3', a: [406, 150], b: [434, 150], sicht: true },
      { id: 'orbitL', a: [20, 420], b: [64, 420], sicht: true },
      { id: 'ausL', a: [20, 905], b: [54, 905], sicht: true },
      { id: 'einL', a: [62, 905], b: [106, 905], sicht: true },
      { id: 'einR', a: [462, 905], b: [502, 905], sicht: true },
      { id: 'ausR', a: [510, 905], b: [546, 905], sicht: true }
    ],
    kickback: { a: [20, 1000], b: [54, 1000], v: [0, -2550] },   // schießt die Kugel durch den linken Gang einmal rundherum
    rampen: [
      { id: 'treppe', art: 'plastik', farbe: '#57e389', b: 46, ein: [[172, 505], [248, 505]],
        p: [[205, 505, 0], [203, 470, 14], [201, 420, 30], [199, 360, 42], [194, 300, 50], [178, 252, 53], [148, 232, 54], [118, 246, 52], [100, 290, 49], [94, 380, 45], [91, 480, 39], [89, 600, 29], [86, 720, 16], [83, 820, 4], [82, 850, 0]] },
      { id: 'dachboden', art: 'plastik', farbe: '#b98cff', b: 46, ein: [[320, 505], [396, 505]],
        p: [[362, 505, 0], [365, 470, 14], [370, 420, 30], [376, 360, 42], [384, 300, 50], [400, 252, 53], [430, 228, 55], [465, 236, 53], [490, 268, 50], [502, 330, 46], [500, 430, 40], [496, 540, 32], [492, 660, 22], [488, 760, 10], [484, 830, 2], [482, 850, 0]] }
    ],
    loecher: [
      { id: 'gruft', x: 130, y: 492, r: 16, vmax: 1500, aus: [90, 640], rein: [-0.25, -1] },
      { id: 'kamin', x: 284, y: 425, r: 16, vmax: 1700, aus: [-210, 930] }
    ],
    abschuss: { x0: 556, x1: 588, y: 1140, kx: 572, ky: 1121, kanalY: 380, vmin: 1900, vmax: 3400 },
    lichter: lichter,
    blitzer: [
      { id: 'blitzL', x: 42, y: 78, farbe: '#b46bff' },
      { id: 'blitzR', x: 566, y: 78, farbe: '#57e389' },
      { id: 'blitzM', x: 305, y: -12, farbe: '#ff9a3c' }
    ],
    rampenBlitz: { treppe: 'blitzL', dachboden: 'blitzR' },
    kunst: kunst, kunst2: kunst2, deko3d: deko3d,
    bumperDeko: function (x, m, lit) { kuerbis(x, m, lit); },
    musik: {
      bpm: 104, teil: 2, spuren: [
        { inst: 'bass', vol: 0.3, len: 1.8, muster: 'D2 . D2 . F2 . D2 . A1 . A1 . C#2 . A1 . Bb1 . Bb1 . D2 . Bb1 . A1 . A1 . E2 . C#2 .' },
        { inst: 'orgel', vol: 0.09, len: 0.9, muster: 'D4 F4 A4 D5 C#5 A4 E4 C#4 D4 F4 A4 C5 Bb4 G4 E4 C#4 D4 . . A3 D4 . F4 . E4 . C#4 . A3 . . .' },
        { inst: 'glocke', vol: 0.09, muster: 'D5 . . . . . . . . . . . . . . . A4 . . . . . . . . . . . . . . .' },
        { inst: 'kick', vol: 0.2, muster: 'x . . . x . . . x . . . x . x .' },
        { inst: 'hihat', vol: 0.09, muster: '. x . x . x . x . x . x . x . x' },
        { inst: 'snare', vol: 0.13, muster: '. . x . . . x . . . x . . . x x' }
      ]
    },
    regeln: {
      kugeln: 3, retter: 10,
      bumper: { wert: 1000, super: 50, superWert: 5000, name: 'CALABAZA' },
      schleuder: { wert: 110 }, spinner: { wert: 300 },
      rollover: { ausL: 5000, ausR: 5000, einL: 1000, einR: 1000 },
      bahnen: { schalter: ['bahn1', 'bahn2', 'bahn3'], lichter: ['lB1', 'lB2', 'lB3'], skill: 250000, skillPlus: 100000, wert: 3000, name: 'VELAS ENCENDIDAS' },
      schuesse: {
        rampeL: { ev: 'rampe', id: 'treppe', pfeil: 'pfRampeL', rampe: true, wert: 25000 },
        rampeR: { ev: 'rampe', id: 'dachboden', pfeil: 'pfRampeR', rampe: true, wert: 25000 },
        orbit: { ev: 'schalter', id: 'orbitL', dir: -1, pfeil: 'pfOrbit', wert: 20000 },
        gruft: { ev: 'loch', id: 'gruft', pfeil: 'pfGruft', wert: 10000 },
        kamin: { ev: 'loch', id: 'kamin', pfeil: 'pfKamin', wert: 15000, finale: false },
        spinnen: { ev: 'ziel', bank: 'spinnen', pfeil: 'pfSpinnen' }
      },
      kombo: { schuesse: ['rampeL', 'rampeR', 'orbit'], wert: 50000, fenster: 4 },
      stehBank: { bank: 'spinnen', wert: 5000, fertigWert: 25000, fertig: 'sperre', name: 'ARAÑAS', lichter: ['lSp1', 'lSp2', 'lSp3'] },
      fallBank: { bank: 'kamin', wert: 7500, fertigWert: 25000, lichter: ['lZ1', 'lZ2', 'lZ3'] },
      sperre: { loch: 'gruft', anzahl: 3, lichter: ['lG1', 'lG2', 'lG3'] },
      modusLoch: 'kamin',
      multiball: { name: 'HORA FANTASMA', ansage: '¡Hora Fantasma! ¡Multiball!', kugeln: 3, wert: 1000000, plus: 250000,
        jackpot: ['rampeL', 'rampeR', 'orbit'], superSchuss: 'gruft', superNach: 3, superWert: 5000000, retter: 15 },
      modi: [
        { id: 'bibliothek', name: 'BIBLIOTECA', titel: '📚 Biblioteca Embrujada', kurz: 'BIBLIOTECA', text: 'Gira el candelabro del pasillo izquierdo: ¡30 vueltas!', ansage: '¡La biblioteca! ¡Gira el candelabro!', zaehlt: 'spinner', ziel: 30, wert: 15000, dauer: 60, farbe: '#ffe066' },
        { id: 'kueche', name: 'COCINA BRUJA', titel: '🧪 Cocina de la Bruja', kurz: 'COCINA', text: 'Remueve el caldero: ¡15 golpes a las calabazas!', ansage: '¡La cocina de la bruja! ¡Dale a las calabazas!', zaehlt: 'bumper', ziel: 15, wert: 25000, dauer: 60, farbe: '#7dff6b' },
        { id: 'ballsaal', name: 'SALÓN DE BAILE', titel: '💃 Salón de Baile Fantasma', kurz: 'SALÓN DE BAILE', text: 'Baila con los fantasmas: alterna rampa izquierda y derecha, 3 veces.', ansage: '¡El salón de baile! ¡Alterna las rampas!', folge: ['rampeL', 'rampeR'], ziel: 3, wert: 200000, dauer: 60, farbe: '#ff8ad8' },
        { id: 'dachboden', name: 'DESVÁN', titel: '🕸️ Desván', kurz: 'DESVÁN', text: 'Sube al desván: ¡3 veces la rampa derecha!', ansage: '¡Al desván!', schuesse: ['rampeR'], ziel: 3, wert: 200000, dauer: 60, farbe: '#b98cff' },
        { id: 'keller', name: 'BODEGA', titel: '🍷 Bodega', kurz: 'BODEGA', text: 'Dale una vez a cada flecha que parpadea: ambas rampas, pasillo izquierdo, cripta, arañas.', ansage: '¡La bodega! ¡Dale a todas las flechas!', jeEinmal: ['rampeL', 'rampeR', 'orbit', 'gruft', 'spinnen'], wert: 120000, dauer: 75, farbe: '#ff5a5a' },
        { id: 'gruft', name: 'LA CRIPTA', titel: '⚰️ La Cripta', kurz: 'CRIPTA', text: '¡Despierta al conde! Tira 3 veces a la cripta.', ansage: '¡La cripta! ¡Despierta al conde!', schuesse: ['gruft'], ziel: 3, wert: 250000, dauer: 60, farbe: '#e0a6ff' }
      ],
      finale: { name: 'BAILE DE MEDIANOCHE', kurz: 'MEDIANOCHE', text: '¡A TODAS LAS FLECHAS!', ansage: '¡Medianoche! ¡Empieza el baile!', wert: 2000000, kugeln: 4, retter: 20, licht: 'lMitternacht' },
      extra: { nach: 10, schuss: 'orbit', licht: 'lExtra', text: 'EN EL PASILLO IZQUIERDO' },
      kickback: { licht: 'lKick' },
      bonusLichter: ['lX2', 'lX3', 'lX4', 'lX5'],
      modusLichter: ['lM1', 'lM2', 'lM3', 'lM4', 'lM5', 'lM6'],
      jackpotLicht: 'lJackpot', retterLicht: 'lNochmal', modusFarbe: '#c77dff',
      bonus: [
        { name: 'CALABAZAS', z: 'bumper', wert: 500 },
        { name: 'RAMPAS', z: 'rampen', wert: 10000 },
        { name: 'CANDELABRO', z: 'spins', wert: 100 },
        { name: 'COMBOS', z: 'kombos', wert: 25000 },
        { name: 'CUARTOS EMBRUJADOS', z: 'modi', wert: 100000 }
      ],
      texte: {
        start: '¡Bienvenidos a la Casa Embrujada!',
        sperreName: 'CRIPTA', sperreAuf: 'CRIPTA ABIERTA', sperreAuf2: 'TIRA A LA CRIPTA', sperreAnsage: '¡La cripta está abierta!',
        kugelGesperrt: 'BOLA EN LA CRIPTA', sperreSag: 'Bola atrapada',
        modusAuf: 'PASADIZO ABIERTO', modusAuf2: '¡A LA CHIMENEA!', modusAnsage: '¡El pasadizo secreto está abierto!',
        finaleAuf: 'LLEGA LA MEDIANOCHE', finaleAuf2: '¡A LA CHIMENEA!', finaleAnsage: '¡Ya casi es medianoche! ¡A la chimenea!',
        superWo: '¡EN LA CRIPTA!',
        finaleWeg: '¡Se acerca la medianoche! Tira a la chimenea (en el centro de la casa) y empezará el Baile de Medianoche con 4 bolas.',
        modusWeg2: 'El pasadizo secreto está abierto: ¡tira a la chimenea del centro de la casa!',
        modusWeg: 'Derriba los 3 ladrillos frente a la chimenea (centro de la casa).',
        sperreWeg2: 'La cripta está abierta: ¡tira dentro, a la izquierda!',
        sperreWeg: 'Dale a las 3 arañas de la derecha y se abrirá la cripta.',
        extraWeg: 'La bola extra te espera: ¡tira al pasillo izquierdo (candelabro)!',
        bahnenWeg: 'Enciende las 3 velas de arriba (pasa por los carriles)',
        komboWeg: 'acierta rampas y pasillo izquierdo uno tras otro'
      },
      hilfe: [
        '👻 ¡Bienvenidos a la Casa Embrujada! Objetivo: hacer todos los puntos que puedas; tienes 3 bolas.',
        '🕯️ Arriba: pasa por los 3 carriles de velas y sube tu bonus (hasta ×5). Cada toque de flipper mueve las luces. Al lanzar, un carril parpadea rápido: si entras justo en ese, ¡te llevas el tiro maestro!',
        '🎃 Las calabazas son bumpers: cada golpe da puntos. Después de 50 golpes valen cinco veces más.',
        '🕷️ Dale a las 3 arañas de la derecha y se abre la cripta (izquierda). 3 bolas en la cripta = HORA FANTASMA: ¡multiball con 3 bolas! Hay jackpots en ambas rampas y en el pasillo izquierdo, y luego el súper jackpot en la cripta.',
        '🧱 Derriba los 3 ladrillos frente a la chimenea (centro) y tira a la chimenea: empieza un cuarto embrujado – Biblioteca, Cocina de la Bruja, Salón de Baile, Desván, Bodega o Cripta. Cada uno tiene su propia misión contra reloj.',
        '🌙 ¿Jugaste los 6 cuartos embrujados? Entonces te espera en la chimenea el BAILE DE MEDIANOCHE: 4 bolas, y cada flecha de color da muchísimos puntos.',
        '🔁 Combo: acierta rampas y pasillo izquierdo uno tras otro. ⭐ Después de 10 rampas se enciende la bola extra en el pasillo izquierdo.',
        '🛟 Kickback: a la izquierda del todo, un resorte devuelve tu bola al juego mientras KICK esté encendido. Después del lanzamiento, la luz RESCATE salva tu bola unos segundos.',
        '⚠️ Sacudir ayuda, pero si te pasas: TILT, y pierdes la bola.'
      ]
    }
  };
  T.regeln.alleLichter = lichter.map(function (L) { return L.id; });
  FH.oberdeck(T, { titel: 'Balcón Fantasma', auf: 'al Balcón Fantasma', name: 'BALCÓN FANTASMA', farbe: '#9fd8ff', sym: '👻', kasten: [116, 644, 236, 824], grube: [430, 700], lochName: 'Armario Embrujado' });
  FH.tisch(T);
})(window.FlipperHalle = window.FlipperHalle || {});
/* Flipper-Halle – Tisch 2: 🗿 Tempel-Expedition (eigener Tisch: Dschungel-Tempel mit Götzen-Altar, Hängebrücke, Loren-Bahn, Minenschacht). */
(function (FH) {
  'use strict';
  var TAU = Math.PI * 2, bogen = FH.bogen, M = FH.malen;
  var AX = 234, AY = 448;   // Mitte des Götzen-Altars

  // ───────── kleine Mal-Hilfen ─────────
  function blatt(x, cx, cy, l, w, farbe) {
    x.save(); x.translate(cx, cy); x.rotate(w);
    x.fillStyle = farbe; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.5, -l * 0.32, l, 0); x.quadraticCurveTo(l * 0.5, l * 0.32, 0, 0); x.fill();
    x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 0); x.lineTo(l * 0.92, 0); x.stroke();
    x.restore();
  }
  function ranke(x, r, x0, y0, l, dx) {   // hängende Liane mit Blättern
    x.strokeStyle = '#1f4a22'; x.lineWidth = 3; x.lineCap = 'round';
    x.beginPath(); x.moveTo(x0, y0);
    var px = x0, py = y0;
    for (var i = 1; i <= 8; i++) {
      var nx = x0 + Math.sin(i * 0.9) * dx, ny = y0 + l * i / 8;
      x.quadraticCurveTo(px + dx * 0.5, (py + ny) / 2, nx, ny); px = nx; py = ny;
    }
    x.stroke();
    for (i = 1; i <= 8; i++) blatt(x, x0 + Math.sin(i * 0.9) * dx, y0 + l * i / 8, 12 + r() * 8, (i % 2 ? 0.6 : 2.5) + r() * 0.4, i % 3 ? '#2f7a33' : '#3f9a3c');
  }
  function steinplatte(x, cx, cy, s, farbe) {
    x.fillStyle = farbe; x.fillRect(cx - s / 2, cy - s / 2, s, s);
    x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 1.2; x.strokeRect(cx - s / 2 + 0.5, cy - s / 2 + 0.5, s - 1, s - 1);
  }
  function gesicht(x, cx, cy, s, a) {   // eingeritztes Steingesicht im Boden
    x.save(); x.globalAlpha = a; x.translate(cx, cy); x.scale(s, s);
    x.strokeStyle = '#d8c58a'; x.lineWidth = 4; x.lineJoin = 'round';
    x.strokeRect(-60, -70, 120, 140);
    x.beginPath(); x.moveTo(-40, -30); x.lineTo(-12, -30); x.lineTo(-12, -14); x.lineTo(-40, -14); x.closePath(); x.stroke();
    x.beginPath(); x.moveTo(40, -30); x.lineTo(12, -30); x.lineTo(12, -14); x.lineTo(40, -14); x.closePath(); x.stroke();
    x.beginPath(); x.moveTo(0, -20); x.lineTo(-10, 18); x.lineTo(10, 18); x.closePath(); x.stroke();
    x.beginPath(); x.moveTo(-30, 40); x.lineTo(30, 40); x.moveTo(-30, 50); x.lineTo(30, 50);
    for (var i = -24; i <= 24; i += 12) { x.moveTo(i, 40); x.lineTo(i, 50); }
    x.stroke();
    x.beginPath(); x.moveTo(-60, -50); x.lineTo(-80, -30); x.lineTo(-80, 30); x.lineTo(-60, 50); x.moveTo(60, -50); x.lineTo(80, -30); x.lineTo(80, 30); x.lineTo(60, 50); x.stroke();
    x.restore();
  }

  // ───────── Spielfeld-Kunst (flach) ─────────
  function kunst(x, T, K) {
    var i, r = K.rng(2024);
    x.fillStyle = K.verlauf(x, 0, 0, 0, 1200, [[0, '#0a1f14'], [0.3, '#143823'], [0.6, '#1d3a1c'], [1, '#231a0e']]);
    x.fillRect(-40, -40, 700, 1300);
    // Lichtstrahlen durch das Blätterdach
    x.save(); x.globalAlpha = 0.07; x.fillStyle = '#fff3b0';
    for (i = 0; i < 5; i++) { x.beginPath(); x.moveTo(120 + i * 95, -20); x.lineTo(170 + i * 95, -20); x.lineTo(60 + i * 120, 900); x.lineTo(10 + i * 120, 900); x.closePath(); x.fill(); }
    x.restore();
    // ferne Tempel-Umrisse oben
    x.fillStyle = 'rgba(8,24,14,0.9)';
    [[430, 230, 150], [190, 250, 110]].forEach(function (p) {
      for (var s = 0; s < 5; s++) { var b = p[2] - s * p[2] / 5.5; x.fillRect(p[0] - b / 2, p[1] - s * 22, b, 23); }
    });
    // Blätterdach oben
    for (i = 0; i < 70; i++) blatt(x, r() * 600, 20 + r() * 110, 26 + r() * 26, r() * TAU, ['#12391c', '#1a4a22', '#226028', '#0e2e16'][i % 4]);
    ranke(x, r, 96, 40, 170, 10); ranke(x, r, 520, 60, 150, -9); ranke(x, r, 250, 30, 90, 7);
    // Gänge
    M.gaenge(x, 'rgba(255,214,102,0.35)', 'rgba(220,200,150,0.3)');
    // Steinweg von den Flippern zum Altar
    x.save(); K.pfad(x, [[196, 540], [272, 540], [370, 1070], [180, 1070]]); x.clip();
    for (var yy = 520; yy < 1080; yy += 26) for (var xx = 160 + ((yy / 26) % 2) * 13; xx < 390; xx += 26) steinplatte(x, xx, yy, 25, ['#4b4a3c', '#55533f', '#5d5a44', '#46453a'][(xx * 7 + yy * 3) % 4 | 0]);
    x.restore();
    // großes Steingesicht im Boden
    gesicht(x, 284, 860, 1.05, 0.22);
    // Fluss rechts mit Wellen
    x.fillStyle = 'rgba(30,90,110,0.45)';
    x.beginPath(); x.moveTo(420, 560); x.quadraticCurveTo(470, 640, 450, 720); x.quadraticCurveTo(430, 800, 470, 860); x.lineTo(500, 860); x.quadraticCurveTo(462, 800, 482, 720); x.quadraticCurveTo(500, 640, 452, 560); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(180,230,240,0.25)'; x.lineWidth = 1.5;
    for (i = 0; i < 8; i++) { var wy = 580 + i * 36; x.beginPath(); x.moveTo(448, wy); x.quadraticCurveTo(456, wy - 4, 464, wy); x.stroke(); }
    // Farn und Büsche unten an den Seiten
    for (i = 0; i < 26; i++) blatt(x, 70 + r() * 90, 660 + r() * 150, 22 + r() * 16, -1.2 - r() * 1.6, i % 2 ? '#2a6a2c' : '#1d5222');
    for (i = 0; i < 26; i++) blatt(x, 410 + r() * 90, 660 + r() * 150, 22 + r() * 16, -1.8 + r() * 1.6, i % 2 ? '#2a6a2c' : '#1d5222');
    // Altar-Inneres: Steinboden mit Goldschein
    x.save(); x.beginPath(); x.arc(AX, AY, 56, 0, TAU); x.clip();
    for (yy = AY - 60; yy < AY + 60; yy += 16) for (xx = AX - 60; xx < AX + 64; xx += 16) steinplatte(x, xx, yy, 15.5, (xx + yy) % 32 ? '#5a5642' : '#666149');
    K.nebel(x, AX, AY - 4, 50, 44, 0.55, '#ffcf4a');
    x.restore();
    // Minenschacht: Holzbretter rund ums Loch
    x.save(); x.translate(505, 470);
    x.fillStyle = '#4a3220'; for (i = -2; i <= 2; i++) x.fillRect(-30, i * 11 - 5, 60, 9);
    x.restore();
    M.schuerze(x, K, '#1e2a12', '#0b1006', '#c9a24a');
  }

  function kunst2(x, T, K) {
    var o = { rand: 'rgba(0,0,0,0.75)', randB: 3 };
    K.text(x, 'PUENTE COLGANTE', 118, 598, 10, '#ffd98a', o);
    K.text(x, 'ALTAR', AX, AY + 108, 11, '#ffe27a', o);
    K.text(x, 'VAGONETA', 361, 614, 11, '#e3e8ef', o);
    K.text(x, 'MINA', 470, 410, 10, '#ffb27a', o);
    K.text(x, 'PUENTE DE SOGA', 42, 520, 9, '#ffe9a0', { w: -90, rand: 'rgba(0,0,0,0.7)', randB: 3 });
    M.titel(x, K, 'TEMPLO', 'Altar · Vagoneta · Ídolo Dorado', '#ffd36b', '#2a1a06', '#c98a1a', '🗿');
  }

  // ───────── 3D-Deko: Stufen-Pyramide mit goldenem Götzen, Minen-Tor ─────────
  function deko3d(x, B) {
    var cam = B.cam, i;
    // kleine Stufen-Pyramide hinten im Altar
    for (i = 0; i < 3; i++) {
      var b = 26 - i * 7, y0 = AY - 46 + i * 2;
      B.block(x, [[AX - b, y0 - 9], [AX + b, y0 - 9], [AX + b, y0 + 9], [AX - b, y0 + 9]], i * 9, 9, '#6d6a52', '#8d8a6c', 'rgba(0,0,0,0.45)');
    }
    // Götze aus Gold
    var m = B.walze(x, AX, AY - 44, 27, 40, 6, '#c9901a', '#ffd54a');
    var k = cam.P(AX, AY - 44, 47);
    var g = x.createRadialGradient(k[0] - 2 * k[2], k[1] - 3 * k[2], 1, k[0], k[1], 9 * k[2]);
    g.addColorStop(0, '#fff3b0'); g.addColorStop(0.5, '#ffcc33'); g.addColorStop(1, '#8a5a00');
    x.fillStyle = g; x.beginPath(); x.arc(k[0], k[1], 8 * k[2], 0, TAU); x.fill();
    x.fillStyle = '#5a3400'; x.fillRect(k[0] - 4 * k[2], k[1] - 1.5 * k[2], 2.4 * k[2], 2 * k[2]); x.fillRect(k[0] + 1.6 * k[2], k[1] - 1.5 * k[2], 2.4 * k[2], 2 * k[2]);
    void m;
    // Minen-Tor hinter dem Schacht
    B.walze(x, 484, 448, 0, 44, 4, '#6a4426', '#8a5a34');
    B.walze(x, 526, 448, 0, 44, 4, '#6a4426', '#8a5a34');
    B.block(x, [[478, 444], [532, 444], [532, 452], [478, 452]], 44, 7, '#6a4426', '#8f6036', 'rgba(0,0,0,0.5)');
    var l = cam.P(505, 448, 38);
    x.fillStyle = '#ffd36b'; x.beginPath(); x.arc(l[0], l[1], 3.2 * l[2], 0, TAU); x.fill();
    x.fillStyle = 'rgba(255,211,107,0.25)'; x.beginPath(); x.arc(l[0], l[1], 8 * l[2], 0, TAU); x.fill();
    // Fackeln an den Bahnen oben
    [[300, 122], [444, 122]].forEach(function (p) {
      var f = cam.P(p[0], p[1], 34);
      var gg = x.createRadialGradient(f[0], f[1] - 4 * f[2], 0, f[0], f[1] - 4 * f[2], 11 * f[2]);
      gg.addColorStop(0, 'rgba(255,240,170,0.95)'); gg.addColorStop(0.4, 'rgba(255,150,40,0.7)'); gg.addColorStop(1, 'rgba(255,80,0,0)');
      x.fillStyle = gg; x.beginPath(); x.arc(f[0], f[1] - 4 * f[2], 11 * f[2], 0, TAU); x.fill();
    });
  }

  function steinkopf(x, m, lit) {
    var cx = m[0], cy = m[1], rx = m[2], ry = m[3];
    x.fillStyle = 'rgba(0,0,0,0.25)';
    x.fillRect(cx - rx * 0.62, cy - ry * 0.5, rx * 1.24, ry * 0.18);
    var an = lit > 0.05;
    x.fillStyle = an ? 'rgba(120,255,140,' + (0.6 + 0.4 * lit).toFixed(2) + ')' : 'rgba(20,30,18,0.85)';
    x.fillRect(cx - rx * 0.5, cy - ry * 0.15, rx * 0.32, ry * 0.3);
    x.fillRect(cx + rx * 0.18, cy - ry * 0.15, rx * 0.32, ry * 0.3);
    x.fillStyle = 'rgba(30,26,16,0.8)';
    x.fillRect(cx - rx * 0.4, cy + ry * 0.35, rx * 0.8, ry * 0.2);
    x.strokeStyle = 'rgba(255,230,150,0.4)'; x.lineWidth = Math.max(1, rx * 0.05);
    x.beginPath(); x.ellipse(cx, cy, rx * 0.86, ry * 0.86, 0, 0, TAU); x.stroke();
  }

  // ───────── Lichter ─────────
  var lichter = [
    { id: 'pfRampeL', x: 118, y: 626, form: 'pfeil', g: 13, farbe: '#ffc65a' },
    { id: 'pfAltar', x: AX, y: AY + 82, form: 'pfeil', g: 13, farbe: '#ffe066' },
    { id: 'pfRampeR', x: 361, y: 588, form: 'pfeil', g: 13, farbe: '#dfe6ef' },
    { id: 'pfMine', x: 486, y: 520, form: 'pfeil', g: 12, farbe: '#ff8a3c', w: 12 },
    { id: 'pfSchlangen', x: 500, y: 600, form: 'pfeil', g: 11, farbe: '#7dff6b', w: 72 },
    { id: 'lGoetze', x: 284, y: 700, form: 'stern', g: 22, farbe: '#ffd23a', sym: '🗿', ts: 16 },
    { id: 'lJackpot', x: 284, y: 778, form: 'rechteck', g: 32, g2: 10, farbe: '#ffd23a', text: 'JACKPOT', ts: 10 },
    { id: 'lF1', x: 324, y: 194, form: 'kreis', g: 9, farbe: '#ff9a3c', sym: '🔥', ts: 11 },
    { id: 'lF2', x: 372, y: 194, form: 'kreis', g: 9, farbe: '#ff9a3c', sym: '🔥', ts: 11 },
    { id: 'lF3', x: 420, y: 194, form: 'kreis', g: 9, farbe: '#ff9a3c', sym: '🔥', ts: 11 },
    { id: 'lA1', x: AX - 25, y: AY + 64, form: 'rechteck', g: 8, g2: 5, farbe: '#ffd23a' },
    { id: 'lA2', x: AX, y: AY + 64, form: 'rechteck', g: 8, g2: 5, farbe: '#ffd23a' },
    { id: 'lA3', x: AX + 25, y: AY + 64, form: 'rechteck', g: 8, g2: 5, farbe: '#ffd23a' },
    { id: 'lS1', x: 466, y: 446, form: 'raute', g: 7, farbe: '#ff8a3c' },
    { id: 'lS2', x: 460, y: 468, form: 'raute', g: 7, farbe: '#ff8a3c' },
    { id: 'lS3', x: 466, y: 490, form: 'raute', g: 7, farbe: '#ff8a3c' },
    { id: 'lT1', x: 514, y: 556, form: 'kreis', g: 9, farbe: '#7dff6b', sym: '🐍', ts: 10 },
    { id: 'lT2', x: 514, y: 598, form: 'kreis', g: 9, farbe: '#7dff6b', sym: '🐍', ts: 10 },
    { id: 'lT3', x: 514, y: 640, form: 'kreis', g: 9, farbe: '#7dff6b', sym: '🐍', ts: 10 }
  ];
  var MS = ['🐍', '🌉', '🚃', '🪨', '🗺️', '🕸️'];
  for (var mi = 0; mi < 6; mi++) {
    var wk = (200 + mi * 28) * Math.PI / 180;
    lichter.push({ id: 'lM' + (mi + 1), x: Math.round(284 + 95 * Math.cos(wk)), y: Math.round(700 + 95 * Math.sin(wk)), form: 'kreis', g: 12, farbe: '#ffb84a', sym: MS[mi], ts: 12 });
  }

  var altarWand = bogen(AX, AY, 58, 130, 410, 26);
  var T = {
    id: 'tempel', name: 'Expedición al Templo', emoji: '🗿',
    text: 'Selva, serpientes y un ídolo dorado. Sube a la vagoneta, encierra 3 bolas en la mina: ¡empieza el Asalto al Templo!',
    farben: {
      gehaeuse: '#1a140a', randSeite: '#3a2a14', randOben: '#8a6a32', leit: '#5f5c4a', leitOben: '#c2bc96',
      schleuder: '#5a3a12', schleuderRand: '#ffd36b', pfosten: '#c9ced6', flipper: '#f1e6c8', flipperGummi: '#c0392b',
      bumperKappe: '#7a8a6a', bumperKoerper: '#3a3424', bumperLicht: '#9dff8a'
    },
    waende: [
      { art: 'leit', d: 8, h: 30, p: altarWand },                                                   // Altar-Ring
      { art: 'leit', d: 6, h: 22, p: [[300, 122], [300, 170]] },                                    // Bahnen oben
      { art: 'leit', d: 6, h: 22, p: [[348, 122], [348, 170]] },
      { art: 'leit', d: 6, h: 22, p: [[396, 122], [396, 170]] },
      { art: 'leit', d: 6, h: 22, p: [[444, 122], [444, 170]] }
    ],
    pfosten: [
      { x: Math.round(altarWand[0][0]), y: Math.round(altarWand[0][1]), r: 6 },
      { x: Math.round(altarWand[altarWand.length - 1][0]), y: Math.round(altarWand[altarWand.length - 1][1]), r: 6 },
      { x: 300, y: 122, r: 4, mat: 'metall' }, { x: 348, y: 122, r: 4, mat: 'metall' }, { x: 396, y: 122, r: 4, mat: 'metall' }, { x: 444, y: 122, r: 4, mat: 'metall' }
    ],
    bumper: [
      { id: 'k1', x: 322, y: 250, r: 28, kick: 1350 },
      { id: 'k2', x: 412, y: 240, r: 28, kick: 1350 },
      { id: 'k3', x: 370, y: 326, r: 28, kick: 1350 }
    ],
    ziele: [
      { id: 't1', a: [538, 540], b: [538, 572], art: 'steh', bank: 'schlangen', farbe: '#3fae3a' },
      { id: 't2', a: [538, 582], b: [538, 614], art: 'steh', bank: 'schlangen', farbe: '#3fae3a' },
      { id: 't3', a: [538, 624], b: [538, 656], art: 'steh', bank: 'schlangen', farbe: '#3fae3a' },
      { id: 'a1', a: [197, 492], b: [221, 492], art: 'fall', bank: 'altar', farbe: '#c9a24a' },
      { id: 'a2', a: [221, 492], b: [246, 492], art: 'fall', bank: 'altar', farbe: '#c9a24a' },
      { id: 'a3', a: [246, 492], b: [271, 492], art: 'fall', bank: 'altar', farbe: '#c9a24a' }
    ],
    schalter: [
      { id: 'bahn1', a: [310, 150], b: [338, 150], sicht: true },
      { id: 'bahn2', a: [358, 150], b: [386, 150], sicht: true },
      { id: 'bahn3', a: [406, 150], b: [434, 150], sicht: true }
    ],
    rampen: [
      { id: 'bruecke', art: 'plastik', farbe: '#e0a84a', b: 44, ein: [[88, 600], [150, 600]],
        p: [[118, 600, 0], [117, 560, 12], [116, 500, 28], [116, 440, 38], [118, 380, 46], [126, 320, 51], [144, 268, 53], [172, 228, 50], [205, 200, 40], [238, 186, 26], [262, 186, 12], [278, 192, 0]] },
      { id: 'lore', art: 'draht', farbe: '#d6dbe3', b: 32, ein: [[330, 560], [392, 560]],
        p: [[361, 560, 0], [362, 520, 14], [364, 460, 30], [366, 400, 42], [370, 350, 50], [384, 300, 56], [410, 268, 58], [444, 252, 58], [476, 258, 56], [500, 282, 53], [512, 330, 49], [512, 420, 43], [507, 520, 35], [500, 630, 24], [493, 730, 13], [487, 800, 5], [484, 830, 1], [482, 850, 0]] }
    ],
    loecher: [
      { id: 'mine', x: 505, y: 470, r: 16, vmax: 1500, aus: [-240, 620], rein: [0.15, -1] },
      { id: 'altar', x: AX, y: AY - 2, r: 17, vmax: 2000, aus: [-120, 900] }
    ],
    lichter: lichter,
    blitzer: [
      { id: 'blitzL', x: 42, y: 78, farbe: '#ffc65a' },
      { id: 'blitzR', x: 566, y: 78, farbe: '#dfe6ef' },
      { id: 'blitzM', x: 305, y: -12, farbe: '#7dff6b' }
    ],
    rampenBlitz: { bruecke: 'blitzL', lore: 'blitzR' },
    kunst: kunst, kunst2: kunst2, deko3d: deko3d,
    bumperDeko: function (x, m, lit) { steinkopf(x, m, lit); },
    musik: {
      bpm: 126, teil: 2, spuren: [
        { inst: 'bass', vol: 0.3, len: 1.6, muster: 'C2 . C2 G1 C2 . G1 . F1 . F1 C2 F1 . C2 . Ab1 . Ab1 Eb2 Bb1 . Bb1 F2 G1 . G1 D2 G1 . B1 .' },
        { inst: 'saege', vol: 0.06, len: 1.2, muster: 'G4 . C5 . D5 Eb5 . D5 C5 . G4 . F4 . . . Ab4 . G4 F4 Eb4 . F4 . G4 . . . D4 . . .' },
        { inst: 'quadrat', vol: 0.05, len: 0.8, muster: 'C5 . . . . . . . . . . . . . . . Eb5 . . . . . . . D5 . . . B4 . . .' },
        { inst: 'kick', vol: 0.22, muster: 'x . . x x . . . x . . x x . x .' },
        { inst: 'snare', vol: 0.12, muster: '. . x . . . x . . . x . . x x x' },
        { inst: 'hihat', vol: 0.07, muster: 'x x x x x x x x x x x x x x x x' }
      ]
    },
    regeln: {
      kugeln: 3, retter: 10,
      bumper: { wert: 1000, super: 50, superWert: 5000, name: 'CABEZA DE PIEDRA' },
      schleuder: { wert: 110 }, spinner: { wert: 300 },
      rollover: { ausL: 5000, ausR: 5000, einL: 1000, einR: 1000 },
      bahnen: { schalter: ['bahn1', 'bahn2', 'bahn3'], lichter: ['lF1', 'lF2', 'lF3'], skill: 250000, skillPlus: 100000, wert: 3000, name: 'ANTORCHAS ENCENDIDAS' },
      schuesse: {
        rampeL: { ev: 'rampe', id: 'bruecke', pfeil: 'pfRampeL', rampe: true, wert: 25000 },
        rampeR: { ev: 'rampe', id: 'lore', pfeil: 'pfRampeR', rampe: true, wert: 25000 },
        orbit: { ev: 'schalter', id: 'orbitL', dir: -1, pfeil: 'pfOrbit', wert: 20000 },
        mine: { ev: 'loch', id: 'mine', pfeil: 'pfMine', wert: 10000 },
        altar: { ev: 'loch', id: 'altar', pfeil: 'pfAltar', wert: 15000, finale: false },
        schlangen: { ev: 'ziel', bank: 'schlangen', pfeil: 'pfSchlangen' }
      },
      kombo: { schuesse: ['rampeL', 'rampeR', 'orbit'], wert: 50000, fenster: 4 },
      stehBank: { bank: 'schlangen', wert: 5000, fertigWert: 25000, fertig: 'sperre', name: 'SERPIENTES', lichter: ['lT1', 'lT2', 'lT3'] },
      fallBank: { bank: 'altar', wert: 7500, fertigWert: 25000, lichter: ['lA1', 'lA2', 'lA3'] },
      sperre: { loch: 'mine', anzahl: 3, lichter: ['lS1', 'lS2', 'lS3'] },
      modusLoch: 'altar',
      multiball: { name: 'ASALTO AL TEMPLO', ansage: '¡Asalto al Templo! ¡Multiball!', kugeln: 3, wert: 1000000, plus: 250000,
        jackpot: ['rampeL', 'rampeR', 'orbit'], superSchuss: 'altar', superNach: 3, superWert: 5000000, retter: 15 },
      modi: [
        { id: 'grube', name: 'FOSO DE SERPIENTES', titel: '🐍 Foso de Serpientes', kurz: 'FOSO', text: 'Fuera serpientes: ¡15 golpes a las cabezas de piedra!', ansage: '¡El foso de serpientes! ¡Dale a las cabezas de piedra!', zaehlt: 'bumper', ziel: 15, wert: 25000, dauer: 60, farbe: '#7dff6b' },
        { id: 'bruecke', name: 'PUENTE COLGANTE', titel: '🌉 Puente Colgante', kurz: 'PUENTE', text: 'Cruza el puente tambaleante: ¡3 veces la rampa izquierda!', ansage: '¡El puente colgante! ¡Rampa izquierda!', schuesse: ['rampeL'], ziel: 3, wert: 200000, dauer: 60, farbe: '#ffc65a' },
        { id: 'lore', name: 'PASEO EN VAGONETA', titel: '🚃 Paseo en Vagoneta', kurz: 'VAGONETA', text: 'Sube a la vagoneta: ¡3 veces la rampa de alambre derecha!', ansage: '¡Paseo en vagoneta! ¡Rampa derecha!', schuesse: ['rampeR'], ziel: 3, wert: 200000, dauer: 60, farbe: '#dfe6ef' },
        { id: 'kugel', name: 'ROCA RODANTE', titel: '🪨 Roca Rodante', kurz: 'ROCA', text: '¡Corre! Alterna rampa izquierda y derecha, 3 veces.', ansage: '¡Una roca rueda! ¡Alterna las rampas!', folge: ['rampeL', 'rampeR'], ziel: 3, wert: 200000, dauer: 60, farbe: '#c9a24a' },
        { id: 'karte', name: 'MAPA DEL TESORO', titel: '🗺️ Mapa del Tesoro', kurz: 'MAPA', text: 'Dale una vez a cada flecha que parpadea: ambas rampas, pasillo izquierdo, mina, serpientes.', ansage: '¡El mapa del tesoro! ¡Dale a todas las flechas!', jeEinmal: ['rampeL', 'rampeR', 'orbit', 'mine', 'schlangen'], wert: 120000, dauer: 75, farbe: '#ff8a3c' },
        { id: 'seil', name: 'PUENTE DE SOGA', titel: '🕸️ Puente de Soga', kurz: 'SOGA', text: 'Gira la rueda de soga del pasillo izquierdo: ¡30 vueltas!', ansage: '¡El puente de soga! ¡Gira la rueda!', zaehlt: 'spinner', ziel: 30, wert: 15000, dauer: 60, farbe: '#ffe066' }
      ],
      finale: { name: 'ÍDOLO DORADO', kurz: 'ÍDOLO', text: '¡A TODAS LAS FLECHAS!', ansage: '¡El ídolo dorado despierta!', wert: 2000000, kugeln: 4, retter: 20, licht: 'lGoetze' },
      extra: { nach: 10, schuss: 'orbit', licht: 'lExtra', text: 'EN EL PASILLO IZQUIERDO' },
      kickback: { licht: 'lKick' },
      bonusLichter: ['lX2', 'lX3', 'lX4', 'lX5'],
      modusLichter: ['lM1', 'lM2', 'lM3', 'lM4', 'lM5', 'lM6'],
      jackpotLicht: 'lJackpot', retterLicht: 'lNochmal', modusFarbe: '#ffb84a',
      bonus: [
        { name: 'CABEZAS DE PIEDRA', z: 'bumper', wert: 500 },
        { name: 'RAMPAS', z: 'rampen', wert: 10000 },
        { name: 'RUEDA DE SOGA', z: 'spins', wert: 100 },
        { name: 'COMBOS', z: 'kombos', wert: 25000 },
        { name: 'AVENTURAS', z: 'modi', wert: 100000 }
      ],
      texte: {
        start: '¡Bienvenidos al templo!',
        sperreName: 'MINA', sperreAuf: 'MINA ABIERTA', sperreAuf2: 'TIRA AL POZO', sperreAnsage: '¡El pozo de la mina está abierto!',
        kugelGesperrt: 'BOLA EN LA MINA', sperreSag: 'Bola en la mina',
        modusAuf: 'ALTAR ABIERTO', modusAuf2: '¡TIRA AL ALTAR!', modusAnsage: '¡El altar está abierto!',
        finaleAuf: 'EL ÍDOLO ESPERA', finaleAuf2: '¡TIRA AL ALTAR!', finaleAnsage: '¡El ídolo dorado espera! ¡Al altar!',
        superWo: '¡EN EL ALTAR!',
        finaleWeg: 'El ídolo dorado espera: tira al altar (centro izquierda) y empezará el gran final con 4 bolas.',
        modusWeg2: 'El altar está abierto: ¡tira ahí (el anillo de piedra, centro izquierda)!',
        modusWeg: 'Derriba las 3 losas de piedra frente al altar (el anillo de piedra, centro izquierda).',
        sperreWeg2: 'El pozo de la mina está abierto: ¡tira a la mina, a la derecha!',
        sperreWeg: 'Dale a las 3 serpientes de la derecha y se abrirá el pozo de la mina.',
        extraWeg: 'La bola extra te espera: ¡tira al pasillo izquierdo (puente de soga)!',
        bahnenWeg: 'Enciende las 3 antorchas de arriba (pasa por los carriles)',
        komboWeg: 'acierta rampas y pasillo izquierdo uno tras otro'
      },
      hilfe: [
        '🗿 ¡Bienvenidos a la Expedición al Templo! Objetivo: hacer todos los puntos que puedas; tienes 3 bolas.',
        '🔥 Arriba: pasa por los 3 carriles de antorchas y sube tu bonus (hasta ×5). Cada toque de flipper mueve las luces. Al lanzar, un carril parpadea rápido: si entras justo en ese, ¡te llevas el tiro maestro!',
        '🗿 Las cabezas de piedra son bumpers: cada golpe da puntos. Después de 50 golpes valen cinco veces más.',
        '🌉 A la izquierda sube el puente colgante: te lleva directo a las cabezas de piedra. 🚃 A la derecha viajas en vagoneta por la rampa de alambre.',
        '🐍 Dale a las 3 serpientes de la derecha y se abre el pozo de la mina. 3 bolas en la mina = ASALTO AL TEMPLO: ¡multiball con 3 bolas! Jackpots en ambas rampas y en el pasillo izquierdo, y luego el súper jackpot en el altar.',
        '🪨 Derriba las 3 losas de piedra frente al altar y tira dentro: empieza una aventura – Foso de Serpientes, Puente Colgante, Paseo en Vagoneta, Roca Rodante, Mapa del Tesoro o Puente de Soga.',
        '🌟 ¿Superaste las 6 aventuras? Entonces te espera en el altar el ÍDOLO DORADO: 4 bolas, y cada flecha de color da muchísimos puntos.',
        '🔁 Combo: acierta rampas y pasillo izquierdo uno tras otro. ⭐ Después de 10 rampas se enciende la bola extra en el pasillo izquierdo.',
        '🛟 Kickback: a la izquierda del todo, un resorte devuelve tu bola al juego mientras KICK esté encendido. Después del lanzamiento, la luz RESCATE salva tu bola unos segundos.',
        '⚠️ Sacudir ayuda, pero si te pasas: TILT, y pierdes la bola.'
      ]
    }
  };
  FH.mitGrund(T, { spinnerL: 'seil', farben: { orbit: '#ffe066', bonus: '#5ec8ff' } });
  T.regeln.alleLichter = T.lichter.map(function (L) { return L.id; });
  FH.oberdeck(T, { titel: 'Plataforma del Sol', auf: 'a la Plataforma del Sol', name: 'PLATAFORMA DEL SOL', farbe: '#ffd27a', sym: '☀️', kasten: [116, 644, 236, 824], grube: [430, 700], lochName: 'Tesoro Dorado' });
  FH.tisch(T);
})(window.FlipperHalle = window.FlipperHalle || {});
/* Flipper-Halle – Tisch 3: 🤖 Maschinen-Aufstand (eigener Tisch: Roboterfabrik mit Roboterkopf, Reaktor, Schmelzofen,
   Fließband-Rampe, Kabel-Drahtrampe und drittem Flipper oben rechts). */
(function (FH) {
  'use strict';
  var TAU = Math.PI * 2, M = FH.malen;
  var KX = 436;   // Mitte des Roboterkopfs

  // ───────── kleine Mal-Hilfen ─────────
  function platine(x, r, x0, y0, x1, y1, n, farbe) {   // Leiterbahnen mit Lötpunkten
    x.strokeStyle = farbe; x.fillStyle = farbe; x.lineWidth = 2; x.lineJoin = 'round';
    for (var i = 0; i < n; i++) {
      var px = x0 + r() * (x1 - x0), py = y0 + r() * (y1 - y0);
      x.beginPath(); x.moveTo(px, py);
      for (var k = 0; k < 3; k++) {
        if (r() < 0.5) px += (r() - 0.5) * 120; else py += (r() - 0.5) * 120;
        x.lineTo(px, py);
      }
      x.stroke();
      x.beginPath(); x.arc(px, py, 3.2, 0, TAU); x.fill();
    }
  }
  function warnstreifen(x, x0, y0, b, h) {
    x.save(); x.beginPath(); x.rect(x0, y0, b, h); x.clip();
    x.fillStyle = '#f2c230'; x.fillRect(x0, y0, b, h);
    x.fillStyle = '#1a1a1a';
    for (var i = -h; i < b + h; i += 18) { x.beginPath(); x.moveTo(x0 + i, y0 + h); x.lineTo(x0 + i + 9, y0 + h); x.lineTo(x0 + i + 9 + h, y0); x.lineTo(x0 + i + h, y0); x.closePath(); x.fill(); }
    x.restore();
  }
  function zahnrad(x, cx, cy, r, z, farbe, w) {
    x.save(); x.translate(cx, cy); x.rotate(w || 0);
    x.fillStyle = farbe; x.beginPath();
    for (var i = 0; i < z * 2; i++) {
      var a0 = i * Math.PI / z, rr = i % 2 ? r * 0.8 : r;
      x.lineTo(Math.cos(a0) * rr, Math.sin(a0) * rr); x.lineTo(Math.cos(a0 + Math.PI / z) * rr, Math.sin(a0 + Math.PI / z) * rr);
    }
    x.closePath(); x.fill();
    x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(0, 0, r * 0.32, 0, TAU); x.fill();
    x.restore();
  }

  // ───────── Spielfeld-Kunst (flach) ─────────
  function kunst(x, T, K) {
    var i, r = K.rng(808);
    x.fillStyle = K.verlauf(x, 0, 0, 0, 1200, [[0, '#0b1422'], [0.35, '#122238'], [0.7, '#16263a'], [1, '#0a0f18']]);
    x.fillRect(-40, -40, 700, 1300);
    // Blechplatten mit Nieten
    x.strokeStyle = 'rgba(140,170,210,0.12)'; x.lineWidth = 2;
    for (var yy = 0; yy < 1120; yy += 120) { x.beginPath(); x.moveTo(0, yy); x.lineTo(600, yy); x.stroke(); }
    for (var xx = 0; xx < 600; xx += 150) { x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx, 1120); x.stroke(); }
    x.fillStyle = 'rgba(170,200,230,0.22)';
    for (yy = 0; yy < 1120; yy += 120) for (xx = 0; xx < 600; xx += 150) [[8, 8], [142, 8], [8, 112], [142, 112]].forEach(function (p) { x.beginPath(); x.arc(xx + p[0], yy + p[1], 2.4, 0, TAU); x.fill(); });
    // Leiterbahnen
    platine(x, r, 60, 380, 540, 1050, 26, 'rgba(60,220,255,0.16)');
    platine(x, r, 120, 120, 520, 400, 12, 'rgba(255,80,80,0.12)');
    // große Zahnräder im Hintergrund
    zahnrad(x, 120, 230, 70, 12, 'rgba(120,150,190,0.12)', 0.1);
    zahnrad(x, 240, 330, 52, 10, 'rgba(120,150,190,0.1)', 0.3);
    zahnrad(x, 470, 760, 64, 12, 'rgba(120,150,190,0.08)', 0);
    // Roboter-Umriss im Boden (Mitte)
    x.save(); x.globalAlpha = 0.16; x.strokeStyle = '#7fe8ff'; x.lineWidth = 4;
    x.strokeRect(234, 640, 100, 80); x.strokeRect(220, 730, 128, 150);
    x.beginPath(); x.arc(262, 680, 12, 0, TAU); x.arc(306, 680, 12, 0, TAU); x.stroke();
    x.beginPath(); x.moveTo(284, 640); x.lineTo(284, 612); x.stroke(); x.beginPath(); x.arc(284, 606, 6, 0, TAU); x.stroke();
    x.restore();
    // Gänge
    M.gaenge(x, 'rgba(90,230,255,0.4)', 'rgba(255,90,90,0.35)');
    // Warnstreifen vor dem Reaktor und am Ofen
    warnstreifen(x, KX - 30, 386, 60, 8);
    warnstreifen(x, 132, 506, 66, 7);
    // Schmelzofen: Glut
    K.nebel(x, 165, 480, 46, 40, 0.55, '#ff6a1a'); K.nebel(x, 165, 480, 22, 18, 0.7, '#ffd34a');
    // Reaktor-Kanal (innen im Kopf)
    x.save(); K.pfad(x, [[KX - 30, 380], [KX - 26, 300], [KX, 288], [KX + 26, 300], [KX + 30, 380]]); x.clip();
    x.fillStyle = '#0a1a24'; x.fillRect(KX - 40, 280, 80, 110);
    K.nebel(x, KX, 322, 34, 40, 0.8, '#3df0ff');
    x.restore();
    // Kopf-Innenfläche (unter den Wänden)
    x.fillStyle = '#1c2a3c';
    K.pfad(x, [[372, 380], [372, 262], [KX, 206], [500, 262], [500, 380], [KX + 30, 380], [KX + 26, 300], [KX, 288], [KX - 26, 300], [KX - 30, 380]]); x.fill();
    // Funken
    for (i = 0; i < 40; i++) { x.fillStyle = 'rgba(255,' + (180 + r() * 70 | 0) + ',80,' + (0.25 + r() * 0.4).toFixed(2) + ')'; x.fillRect(80 + r() * 440, 420 + r() * 600, 2, 2); }
    M.schuerze(x, K, '#14202e', '#070b12', '#ff4040');
  }

  function kunst2(x, T, K) {
    var o = { rand: 'rgba(0,0,0,0.8)', randB: 3 };
    K.text(x, 'CINTA', 106, 674, 9, '#ffb36b', o);
    K.text(x, 'HORNO', 165, 528, 10, '#ffd34a', o);
    K.text(x, 'REACTOR', KX, 444, 10, '#7fe8ff', o);
    K.text(x, 'CABLE', 328, 616, 10, '#e3e8ef', o);
    K.text(x, 'SENSORES', 520, 632, 8, '#ff9a9a', { w: -90, rand: 'rgba(0,0,0,0.8)', randB: 3 });
    K.text(x, 'RUEDA ELÉCTRICA', 42, 520, 9, '#7fe8ff', { w: -90, rand: 'rgba(0,0,0,0.7)', randB: 3 });
    M.titel(x, K, 'MÁQUINAS', 'Reactor · Horno · Fusión del Núcleo', '#9fe8ff', '#06121c', '#1ab8ff', '🤖');
  }

  // ───────── 3D-Deko: Roboterkopf mit Augen und Antennen, Ofen-Schornstein ─────────
  function deko3d(x, B) {
    var cam = B.cam;
    // Gesichtsplatte des Kopfs (oben auf den Wänden)
    var umr = [[372, 262], [KX, 206], [500, 262], [500, 300], [372, 300]];
    B.block(x, umr, 28, 6, '#3b5068', '#5a7896', 'rgba(0,0,0,0.5)');
    // Augen
    [[KX - 28, 258], [KX + 28, 258]].forEach(function (a) {
      var p = cam.P(a[0], a[1], 36);
      var g = x.createRadialGradient(p[0], p[1], 0, p[0], p[1], 16 * p[2]);
      g.addColorStop(0, '#fff0f0'); g.addColorStop(0.3, '#ff3030'); g.addColorStop(1, 'rgba(255,0,0,0)');
      x.fillStyle = g; x.beginPath(); x.arc(p[0], p[1], 16 * p[2], 0, TAU); x.fill();
      x.fillStyle = '#ff2a2a'; x.beginPath(); x.ellipse(p[0], p[1], 9 * p[2], 5 * p[2], 0, 0, TAU); x.fill();
    });
    // Antennen
    [[400, 240], [472, 240]].forEach(function (a) {
      B.walze(x, a[0], a[1], 34, 70, 2.5, '#9aa3ae', null);
      var k = cam.P(a[0], a[1], 74);
      x.fillStyle = '#3df0ff'; x.beginPath(); x.arc(k[0], k[1], 5 * k[2], 0, TAU); x.fill();
      x.fillStyle = 'rgba(61,240,255,0.25)'; x.beginPath(); x.arc(k[0], k[1], 11 * k[2], 0, TAU); x.fill();
    });
    // Ofen: kleiner Schornstein hinter dem Loch
    B.walze(x, 150, 452, 0, 52, 9, '#5a4a44', '#2a1a14');
    for (var i = 0; i < 3; i++) {
      var s = cam.P(146 - i * 4, 448 - i * 8, 62 + i * 12);
      x.fillStyle = 'rgba(180,180,190,' + (0.22 - i * 0.06).toFixed(2) + ')';
      x.beginPath(); x.arc(s[0], s[1], (7 + i * 4) * s[2], 0, TAU); x.fill();
    }
  }

  function zahnradBumper(x, m, lit) {
    var cx = m[0], cy = m[1], rx = m[2], ry = m[3], i, z = 10;
    x.fillStyle = 'rgba(30,40,55,0.55)';
    x.beginPath();
    for (i = 0; i < z * 2; i++) {
      var a = i * Math.PI / z, rr = i % 2 ? 0.74 : 0.96;
      x.lineTo(cx + Math.cos(a) * rx * rr, cy + Math.sin(a) * ry * rr); x.lineTo(cx + Math.cos(a + Math.PI / z) * rx * rr, cy + Math.sin(a + Math.PI / z) * ry * rr);
    }
    x.closePath(); x.fill();
    x.fillStyle = lit > 0.05 ? 'rgba(120,240,255,' + (0.6 + 0.4 * lit).toFixed(2) + ')' : 'rgba(40,60,80,0.9)';
    x.beginPath(); x.ellipse(cx, cy, rx * 0.36, ry * 0.36, 0, 0, TAU); x.fill();
  }

  // ───────── Lichter ─────────
  var lichter = [
    { id: 'pfRampeL', x: 119, y: 648, form: 'pfeil', g: 13, farbe: '#ff9a3c' },
    { id: 'pfOfen', x: 182, y: 552, form: 'pfeil', g: 12, farbe: '#ffd34a', w: -20 },
    { id: 'pfReaktor', x: KX, y: 420, form: 'pfeil', g: 12, farbe: '#3df0ff' },
    { id: 'pfRampeR', x: 328, y: 590, form: 'pfeil', g: 13, farbe: '#dfe6ef' },
    { id: 'pfSensoren', x: 486, y: 610, form: 'pfeil', g: 11, farbe: '#ff5a5a', w: 60 },
    { id: 'lKern', x: 284, y: 700, form: 'stern', g: 22, farbe: '#3df0ff', sym: '☢️', ts: 16 },
    { id: 'lJackpot', x: 284, y: 778, form: 'rechteck', g: 32, g2: 10, farbe: '#ffd23a', text: 'JACKPOT', ts: 10 },
    { id: 'lL1', x: 244, y: 192, form: 'kreis', g: 9, farbe: '#3df0ff', sym: '⚡', ts: 11 },
    { id: 'lL2', x: 292, y: 192, form: 'kreis', g: 9, farbe: '#3df0ff', sym: '⚡', ts: 11 },
    { id: 'lL3', x: 340, y: 192, form: 'kreis', g: 9, farbe: '#3df0ff', sym: '⚡', ts: 11 },
    { id: 'lR1', x: KX - 19, y: 398, form: 'rechteck', g: 8, g2: 5, farbe: '#3df0ff' },
    { id: 'lR2', x: KX, y: 398, form: 'rechteck', g: 8, g2: 5, farbe: '#3df0ff' },
    { id: 'lR3', x: KX + 19, y: 398, form: 'rechteck', g: 8, g2: 5, farbe: '#3df0ff' },
    { id: 'lO1', x: 200, y: 458, form: 'raute', g: 7, farbe: '#ff8a3c' },
    { id: 'lO2', x: 206, y: 480, form: 'raute', g: 7, farbe: '#ff8a3c' },
    { id: 'lO3', x: 200, y: 502, form: 'raute', g: 7, farbe: '#ff8a3c' },
    { id: 'lS1', x: 516, y: 486, form: 'kreis', g: 9, farbe: '#ff5a5a', sym: '📡', ts: 10 },
    { id: 'lS2', x: 516, y: 530, form: 'kreis', g: 9, farbe: '#ff5a5a', sym: '📡', ts: 10 },
    { id: 'lS3', x: 516, y: 574, form: 'kreis', g: 9, farbe: '#ff5a5a', sym: '📡', ts: 10 }
  ];
  var MS = ['⚙️', '🔌', '🏭', '⚡', '🔧', '🛰️'];
  for (var mi = 0; mi < 6; mi++) {
    var wk = (200 + mi * 28) * Math.PI / 180;
    lichter.push({ id: 'lM' + (mi + 1), x: Math.round(284 + 95 * Math.cos(wk)), y: Math.round(700 + 95 * Math.sin(wk)), form: 'kreis', g: 12, farbe: '#3df0ff', sym: MS[mi], ts: 12 });
  }

  var T = {
    id: 'maschinen', name: 'Rebelión Robot', emoji: '🤖',
    text: '¡Los robots se volvieron locos! Calienta el horno, encierra 3 bolas y estalla la rebelión. ¡Con un tercer flipper!',
    farben: {
      gehaeuse: '#0c1118', randSeite: '#25303e', randOben: '#6a7d94', leit: '#4a5a6e', leitOben: '#b8c8da',
      schleuder: '#1d3a5a', schleuderRand: '#3df0ff', pfosten: '#c9ced6', flipper: '#e8edf2', flipperGummi: '#d62b2b',
      bumperKappe: '#8aa0b8', bumperKoerper: '#26303c', bumperLicht: '#3df0ff'
    },
    waende: [
      // Roboterkopf mit Reaktor-Kanal
      { art: 'leit', d: 8, h: 30, p: [[KX - 30, 380], [372, 380], [372, 262], [KX, 206], [500, 262], [500, 380], [KX + 30, 380]] },
      { art: 'leit', d: 8, h: 30, p: [[KX - 30, 380], [KX - 26, 300], [KX, 288], [KX + 26, 300], [KX + 30, 380]] },
      // Bahnen oben
      { art: 'leit', d: 6, h: 22, p: [[220, 120], [220, 168]] },
      { art: 'leit', d: 6, h: 22, p: [[268, 120], [268, 168]] },
      { art: 'leit', d: 6, h: 22, p: [[316, 120], [316, 168]] },
      { art: 'leit', d: 6, h: 22, p: [[364, 120], [364, 168]] },
      // Leitblech über dem dritten Flipper (Kugeln rollen auf den Flipper statt dahinter zu klemmen)
      { art: 'leit', d: 6, h: 24, p: [[546, 650], [526, 680]] },
      { art: 'gummi', d: 8, h: 16, p: [[546, 752], [520, 806]] }                                   // Schräge unter dem dritten Flipper
    ],
    pfosten: [
      { x: KX - 30, y: 380, r: 6 }, { x: KX + 30, y: 380, r: 6 }, { x: 372, y: 380, r: 6 }, { x: 500, y: 380, r: 6 },
      { x: 520, y: 806, r: 6 },
      { x: 220, y: 120, r: 4, mat: 'metall' }, { x: 268, y: 120, r: 4, mat: 'metall' }, { x: 316, y: 120, r: 4, mat: 'metall' }, { x: 364, y: 120, r: 4, mat: 'metall' }
    ],
    bumper: [
      { id: 'k1', x: 196, y: 262, r: 27, kick: 1350 },
      { id: 'k2', x: 286, y: 244, r: 27, kick: 1350 },
      { id: 'k3', x: 240, y: 336, r: 27, kick: 1350 }
    ],
    ziele: [
      { id: 's1', a: [538, 470], b: [538, 502], art: 'steh', bank: 'sensoren', farbe: '#e83b3b' },
      { id: 's2', a: [538, 514], b: [538, 546], art: 'steh', bank: 'sensoren', farbe: '#e83b3b' },
      { id: 's3', a: [538, 558], b: [538, 590], art: 'steh', bank: 'sensoren', farbe: '#e83b3b' },
      { id: 'r1', a: [KX - 29, 362], b: [KX - 10, 362], art: 'fall', bank: 'reaktor', farbe: '#2aa8d8' },
      { id: 'r2', a: [KX - 10, 362], b: [KX + 10, 362], art: 'fall', bank: 'reaktor', farbe: '#2aa8d8' },
      { id: 'r3', a: [KX + 10, 362], b: [KX + 29, 362], art: 'fall', bank: 'reaktor', farbe: '#2aa8d8' }
    ],
    flipper: [
      { id: 'fo', seite: 'r', x: 522, y: 700, len: 62, r0: 11, r1: 6, ruhe: 152, hoch: 206 }
    ],
    schalter: [
      { id: 'bahn1', a: [230, 148], b: [258, 148], sicht: true },
      { id: 'bahn2', a: [278, 148], b: [306, 148], sicht: true },
      { id: 'bahn3', a: [326, 148], b: [354, 148], sicht: true }
    ],
    rampen: [
      { id: 'band', art: 'plastik', farbe: '#ff8a2a', b: 44, ein: [[88, 620], [150, 620]],
        p: [[119, 620, 0], [118, 580, 12], [117, 520, 28], [116, 460, 38], [117, 400, 45], [120, 340, 50], [124, 292, 52], [128, 254, 48], [134, 226, 36], [142, 208, 20], [152, 200, 8], [164, 198, 0]] },
      { id: 'kabel', art: 'draht', farbe: '#d6dbe3', b: 32, ein: [[300, 560], [356, 560]],
        p: [[328, 560, 0], [329, 520, 14], [331, 460, 30], [334, 400, 42], [338, 340, 52], [345, 280, 58], [360, 230, 62], [390, 195, 64], [430, 180, 64], [470, 185, 63], [505, 205, 61], [526, 245, 58], [532, 300, 55], [530, 380, 50], [524, 480, 42], [516, 580, 32], [506, 680, 20], [496, 760, 10], [488, 815, 3], [484, 838, 1], [482, 850, 0]] }
    ],
    loecher: [
      { id: 'ofen', x: 165, y: 480, r: 16, vmax: 1500, aus: [60, 700], rein: [-0.5, -0.85] },
      { id: 'reaktor', x: KX, y: 322, r: 17, vmax: 2000, aus: [-160, 900] }
    ],
    lichter: lichter,
    blitzer: [
      { id: 'blitzL', x: 42, y: 78, farbe: '#ff8a2a' },
      { id: 'blitzR', x: 566, y: 78, farbe: '#3df0ff' },
      { id: 'blitzM', x: 305, y: -12, farbe: '#ff3030' }
    ],
    rampenBlitz: { band: 'blitzL', kabel: 'blitzR' },
    kunst: kunst, kunst2: kunst2, deko3d: deko3d,
    bumperDeko: function (x, m, lit) { zahnradBumper(x, m, lit); },
    musik: {
      bpm: 128, teil: 2, spuren: [
        { inst: 'bass', vol: 0.3, len: 0.9, muster: 'E2 E2 E3 E2 G2 E2 B2 E2 D2 D2 D3 D2 A2 D2 F#2 D2 C2 C2 C3 C2 G2 C2 E2 C2 B1 B1 B2 B1 F#2 B1 D#2 B1' },
        { inst: 'quadrat', vol: 0.05, len: 0.5, muster: 'E5 . B4 . G4 . E5 . F#5 . D5 . A4 . F#5 . G5 . E5 . C5 . G5 . F#5 . D#5 . B4 . . .' },
        { inst: 'saege', vol: 0.045, len: 2.5, muster: 'E3 . . . . . . . D3 . . . . . . . C3 . . . . . . . B2 . . . . . . .' },
        { inst: 'kick', vol: 0.24, muster: 'x . . . x . . . x . . . x . . .' },
        { inst: 'snare', vol: 0.12, muster: '. . . . x . . . . . . . x . . x' },
        { inst: 'hihat', vol: 0.08, muster: '. . x . . . x . . . x . . . x x' }
      ]
    },
    regeln: {
      kugeln: 3, retter: 10,
      bumper: { wert: 1000, super: 50, superWert: 5000, name: 'ENGRANAJE' },
      schleuder: { wert: 110 }, spinner: { wert: 300 },
      rollover: { ausL: 5000, ausR: 5000, einL: 1000, einR: 1000 },
      bahnen: { schalter: ['bahn1', 'bahn2', 'bahn3'], lichter: ['lL1', 'lL2', 'lL3'], skill: 250000, skillPlus: 100000, wert: 3000, name: 'CARGA COMPLETA' },
      schuesse: {
        rampeL: { ev: 'rampe', id: 'band', pfeil: 'pfRampeL', rampe: true, wert: 25000 },
        rampeR: { ev: 'rampe', id: 'kabel', pfeil: 'pfRampeR', rampe: true, wert: 25000 },
        orbit: { ev: 'schalter', id: 'orbitL', dir: -1, pfeil: 'pfOrbit', wert: 20000 },
        ofen: { ev: 'loch', id: 'ofen', pfeil: 'pfOfen', wert: 10000 },
        reaktor: { ev: 'loch', id: 'reaktor', pfeil: 'pfReaktor', wert: 15000, finale: false },
        sensoren: { ev: 'ziel', bank: 'sensoren', pfeil: 'pfSensoren' }
      },
      kombo: { schuesse: ['rampeL', 'rampeR', 'orbit'], wert: 50000, fenster: 4 },
      stehBank: { bank: 'sensoren', wert: 5000, fertigWert: 25000, fertig: 'sperre', name: 'SENSORES', lichter: ['lS1', 'lS2', 'lS3'] },
      fallBank: { bank: 'reaktor', wert: 7500, fertigWert: 25000, lichter: ['lR1', 'lR2', 'lR3'] },
      sperre: { loch: 'ofen', anzahl: 3, lichter: ['lO1', 'lO2', 'lO3'] },
      modusLoch: 'reaktor',
      multiball: { name: 'REBELIÓN', ansage: '¡Rebelión de las máquinas! ¡Multiball!', kugeln: 3, wert: 1000000, plus: 250000,
        jackpot: ['rampeL', 'rampeR', 'orbit'], superSchuss: 'reaktor', superNach: 3, superWert: 5000000, retter: 15 },
      modi: [
        { id: 'zahnrad', name: 'ENGRANAJES', titel: '⚙️ Engranajes', kurz: 'ENGRANAJE', text: 'Pon en marcha el mecanismo: ¡15 golpes a los engranajes!', ansage: '¡Los engranajes! ¡Dales fuerte!', zaehlt: 'bumper', ziel: 15, wert: 25000, dauer: 60, farbe: '#3df0ff' },
        { id: 'kurz', name: 'CORTOCIRCUITO', titel: '🔌 Cortocircuito', kurz: 'CORTO', text: 'Gira la rueda eléctrica del pasillo izquierdo: ¡30 vueltas!', ansage: '¡Cortocircuito! ¡Gira la rueda eléctrica!', zaehlt: 'spinner', ziel: 30, wert: 15000, dauer: 60, farbe: '#ffe066' },
        { id: 'band', name: 'CINTA', titel: '🏭 Cinta Transportadora', kurz: 'CINTA', text: 'A la cinta transportadora: ¡3 veces la rampa izquierda!', ansage: '¡La cinta transportadora! ¡Rampa izquierda!', schuesse: ['rampeL'], ziel: 3, wert: 200000, dauer: 60, farbe: '#ff8a2a' },
        { id: 'spannung', name: 'ALTA TENSIÓN', titel: '⚡ Alta Tensión', kurz: 'TENSIÓN', text: 'Corriente al cable: ¡3 veces la rampa de alambre del centro!', ansage: '¡Alta tensión! ¡La rampa de alambre!', schuesse: ['rampeR'], ziel: 3, wert: 200000, dauer: 60, farbe: '#dfe6ef' },
        { id: 'werkstatt', name: 'TALLER', titel: '🔧 Taller', kurz: 'TALLER', text: 'Atornilla al ritmo: alterna rampa izquierda y central, 3 veces.', ansage: '¡El taller! ¡Alterna las rampas!', folge: ['rampeL', 'rampeR'], ziel: 3, wert: 200000, dauer: 60, farbe: '#ffb36b' },
        { id: 'sensor', name: 'CONTROL DE SENSORES', titel: '🛰️ Control de Sensores', kurz: 'CONTROL', text: 'Dale una vez a cada flecha que parpadea: ambas rampas, pasillo izquierdo, horno, sensores.', ansage: '¡Control de sensores! ¡Dale a todas las flechas!', jeEinmal: ['rampeL', 'rampeR', 'orbit', 'ofen', 'sensoren'], wert: 120000, dauer: 75, farbe: '#ff5a5a' }
      ],
      finale: { name: 'FUSIÓN DEL NÚCLEO', kurz: 'NÚCLEO', text: '¡A TODAS LAS FLECHAS!', ansage: '¡Atención! ¡Fusión del núcleo!', wert: 2000000, kugeln: 4, retter: 20, licht: 'lKern' },
      extra: { nach: 10, schuss: 'orbit', licht: 'lExtra', text: 'EN EL PASILLO IZQUIERDO' },
      kickback: { licht: 'lKick' },
      bonusLichter: ['lX2', 'lX3', 'lX4', 'lX5'],
      modusLichter: ['lM1', 'lM2', 'lM3', 'lM4', 'lM5', 'lM6'],
      jackpotLicht: 'lJackpot', retterLicht: 'lNochmal', modusFarbe: '#3df0ff',
      bonus: [
        { name: 'ENGRANAJES', z: 'bumper', wert: 500 },
        { name: 'RAMPAS', z: 'rampen', wert: 10000 },
        { name: 'RUEDA ELÉCTRICA', z: 'spins', wert: 100 },
        { name: 'COMBOS', z: 'kombos', wert: 25000 },
        { name: 'MISIONES', z: 'modi', wert: 100000 }
      ],
      texte: {
        start: '¡Bienvenidos a la fábrica de robots!',
        sperreName: 'HORNO', sperreAuf: 'HORNO CALIENTE', sperreAuf2: 'TIRA AL HORNO', sperreAnsage: '¡El horno está caliente!',
        kugelGesperrt: 'BOLA EN EL HORNO', sperreSag: 'Bola en el horno',
        modusAuf: 'REACTOR ABIERTO', modusAuf2: '¡TIRA AL REACTOR!', modusAnsage: '¡El reactor está abierto!',
        finaleAuf: 'NÚCLEO AL ROJO', finaleAuf2: '¡TIRA AL REACTOR!', finaleAnsage: '¡El núcleo se sobrecalienta! ¡Al reactor!',
        superWo: '¡EN EL REACTOR!',
        finaleWeg: 'El núcleo se sobrecalienta: tira al reactor (el pecho del robot, arriba a la derecha) y empezará la Fusión del Núcleo con 4 bolas.',
        modusWeg2: 'El reactor está abierto: ¡tira al pecho del robot (arriba a la derecha)!',
        modusWeg: 'Derriba las 3 dianas azules del pecho del robot (arriba a la derecha).',
        sperreWeg2: 'El horno está caliente: ¡tira dentro, a la izquierda!',
        sperreWeg: 'Dale a los 3 sensores de la derecha y se calentará el horno.',
        extraWeg: 'La bola extra te espera: ¡tira al pasillo izquierdo (rueda eléctrica)!',
        bahnenWeg: 'Enciende los 3 rayos de arriba (pasa por los carriles)',
        komboWeg: 'acierta rampas y pasillo izquierdo uno tras otro'
      },
      hilfe: [
        '🤖 ¡Bienvenidos a la fábrica de robots! Objetivo: hacer todos los puntos que puedas; tienes 3 bolas.',
        '🕹️ Novedad: ¡un tercer flipper arriba a la derecha! Se mueve junto con el flipper derecho: con él tiras al horno o a los engranajes.',
        '⚡ Arriba: pasa por los 3 carriles de rayos y sube tu bonus (hasta ×5). Cada toque de flipper mueve las luces. Al lanzar, un carril parpadea rápido: si entras justo en ese, ¡te llevas el tiro maestro!',
        '⚙️ Los engranajes son bumpers: cada golpe da puntos. Después de 50 golpes valen cinco veces más.',
        '📡 Dale a los 3 sensores de la derecha y se calienta el horno (izquierda). 3 bolas en el horno = REBELIÓN: ¡multiball con 3 bolas! Jackpots en ambas rampas y en el pasillo izquierdo, y luego el súper jackpot en el reactor.',
        '☢️ Derriba las 3 dianas azules del pecho del robot y tira al reactor: empieza una misión – Engranajes, Cortocircuito, Cinta Transportadora, Alta Tensión, Taller o Control de Sensores.',
        '🌟 ¿Completaste las 6 misiones? Entonces te espera en el reactor la FUSIÓN DEL NÚCLEO: 4 bolas, y cada flecha de color da muchísimos puntos.',
        '🔁 Combo: acierta rampas y pasillo izquierdo uno tras otro. ⭐ Después de 10 rampas se enciende la bola extra en el pasillo izquierdo.',
        '🛟 Kickback: a la izquierda del todo, un resorte devuelve tu bola al juego mientras KICK esté encendido. Después del lanzamiento, la luz RESCATE salva tu bola unos segundos.',
        '⚠️ Sacudir ayuda, pero si te pasas: TILT, y pierdes la bola.'
      ]
    }
  };
  FH.mitGrund(T, { spinnerL: 'strom', ohneSchraege: true, farben: { orbit: '#7fe8ff', bonus: '#3df0ff', kick: '#ff5a5a' } });
  T.regeln.alleLichter = T.lichter.map(function (L) { return L.id; });
  FH.oberdeck(T, { titel: 'Puente Grúa', auf: 'al Puente Grúa', name: 'PUENTE GRÚA', farbe: '#9fe0ff', sym: '⚙️', kasten: [140, 656, 252, 828], grube: [392, 676], lochName: 'Cuadro Eléctrico' });
  FH.tisch(T);
})(window.FlipperHalle = window.FlipperHalle || {});
/* Flipper-Halle – Tisch 4: 🏴‍☠️ Piratenbucht (eigener Tisch: Piratenschiff mit Kanonendeck, Planke, Takelage, Schatzhöhle, Kraken). */
(function (FH) {
  'use strict';
  var TAU = Math.PI * 2, M = FH.malen;
  var KX = 176;   // Mitte des Schiffs (links oben)

  // ───────── kleine Mal-Hilfen ─────────
  function welle(x, x0, y, b, farbe) {
    x.strokeStyle = farbe; x.lineWidth = 2; x.lineCap = 'round';
    x.beginPath(); x.moveTo(x0, y);
    for (var i = 0; i < b; i += 16) x.quadraticCurveTo(x0 + i + 8, y - 6, x0 + i + 16, y);
    x.stroke();
  }
  function palme(x, cx, cy, s, w) {
    x.save(); x.translate(cx, cy); x.rotate(w || 0); x.scale(s, s);
    x.strokeStyle = '#6b4a24'; x.lineWidth = 6; x.lineCap = 'round';
    x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(8, -30, 4, -62); x.stroke();
    x.fillStyle = '#2f8a3a';
    for (var i = 0; i < 6; i++) {
      x.save(); x.translate(4, -62); x.rotate(i * 1.05);
      x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(16, -10, 34, 4); x.quadraticCurveTo(16, -2, 0, 0); x.fill();
      x.restore();
    }
    x.restore();
  }
  function kompass(x, cx, cy, r, a) {
    x.save(); x.globalAlpha = a; x.translate(cx, cy);
    x.strokeStyle = '#f4e2b0'; x.lineWidth = 2;
    x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); x.beginPath(); x.arc(0, 0, r * 0.82, 0, TAU); x.stroke();
    x.fillStyle = '#f4e2b0';
    for (var i = 0; i < 8; i++) {
      var l = i % 2 ? r * 0.55 : r * 0.95;
      x.save(); x.rotate(i * Math.PI / 4);
      x.beginPath(); x.moveTo(0, -l); x.lineTo(r * 0.09, 0); x.lineTo(0, r * 0.09); x.lineTo(-r * 0.09, 0); x.closePath(); x.fill();
      x.restore();
    }
    x.font = '800 ' + (r * 0.22) + 'px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('N', 0, -r * 1.14);
    x.restore();
  }

  // ───────── Spielfeld-Kunst (flach) ─────────
  function kunst(x, T, K) {
    var i, r = K.rng(1717);
    // Meer: oben tief, unten Lagune und Sandstrand
    x.fillStyle = K.verlauf(x, 0, 0, 0, 1200, [[0, '#06223a'], [0.35, '#0b3a5a'], [0.62, '#0f5a6e'], [0.8, '#1d7a7a'], [1, '#c9a96a']]);
    x.fillRect(-40, -40, 700, 1300);
    for (i = 0; i < 46; i++) welle(x, r() * 560, 40 + r() * 820, 30 + r() * 50, 'rgba(180,230,255,' + (0.08 + r() * 0.12).toFixed(2) + ')');
    // Sandbank unten
    x.fillStyle = 'rgba(214,184,120,0.85)';
    x.beginPath(); x.moveTo(-20, 980); x.quadraticCurveTo(140, 900, 300, 960); x.quadraticCurveTo(460, 1010, 620, 930); x.lineTo(620, 1240); x.lineTo(-20, 1240); x.closePath(); x.fill();
    // Schatzkarten-Linie zum X
    x.save(); x.setLineDash([10, 9]); x.strokeStyle = 'rgba(190,40,30,0.55)'; x.lineWidth = 3;
    x.beginPath(); x.moveTo(KX, 400); x.bezierCurveTo(240, 560, 380, 560, 330, 760); x.stroke(); x.restore();
    x.strokeStyle = 'rgba(190,40,30,0.75)'; x.lineWidth = 5; x.lineCap = 'round';
    x.beginPath(); x.moveTo(318, 750); x.lineTo(342, 772); x.moveTo(342, 750); x.lineTo(318, 772); x.stroke();
    kompass(x, 430, 620, 56, 0.25);
    // Krake im Wasser (Silhouette rechts oben)
    x.fillStyle = 'rgba(40,10,60,0.55)';
    x.beginPath(); x.ellipse(370, 280, 70, 56, 0, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(40,10,60,0.5)'; x.lineWidth = 12;
    for (i = 0; i < 6; i++) { var a = 0.3 + i * 0.5; x.beginPath(); x.moveTo(370 + Math.cos(a) * 50, 300 + Math.sin(a) * 30); x.quadraticCurveTo(370 + Math.cos(a) * 110, 330 + Math.sin(a) * 70, 370 + Math.cos(a + 0.4) * 130, 300 + Math.sin(a + 0.4) * 110); x.stroke(); }
    // Palmen-Insel unten links und rechts
    palme(x, 120, 780, 1, -0.1); palme(x, 470, 800, 0.9, 0.15);
    // Gänge
    M.gaenge(x, 'rgba(255,224,140,0.35)', 'rgba(140,220,255,0.3)');
    // Schiffsdeck (unter den Wänden)
    x.save(); K.pfad(x, [[112, 380], [112, 262], [KX, 206], [240, 262], [240, 380]]); x.clip();
    x.fillStyle = '#5a3a1e'; x.fillRect(100, 200, 150, 190);
    x.strokeStyle = 'rgba(0,0,0,0.3)'; x.lineWidth = 1.4;
    for (var xx = 112; xx < 240; xx += 12) { x.beginPath(); x.moveTo(xx, 200); x.lineTo(xx, 390); x.stroke(); }
    x.restore();
    // Kanonendeck-Kanal
    x.save(); K.pfad(x, [[KX - 30, 380], [KX - 26, 300], [KX, 288], [KX + 26, 300], [KX + 30, 380]]); x.clip();
    x.fillStyle = '#1a1008'; x.fillRect(KX - 40, 280, 80, 110);
    K.nebel(x, KX, 322, 30, 36, 0.6, '#ffb040');
    x.restore();
    // Schatzhöhle rechts: Felsen
    x.fillStyle = '#3a3a40';
    x.beginPath(); x.ellipse(505, 470, 40, 30, 0, 0, TAU); x.fill();
    K.nebel(x, 505, 470, 34, 26, 0.5, '#ffd34a');
    M.schuerze(x, K, '#3a2410', '#120a04', '#e0b050');
  }

  function kunst2(x, T, K) {
    var o = { rand: 'rgba(0,0,0,0.8)', randB: 3 };
    K.text(x, 'PLANCHA', 285, 616, 10, '#ffd59a', o);
    K.text(x, 'JARCIAS', 363, 616, 9, '#d6ecff', o);
    K.text(x, 'CAÑONES', KX, 444, 10, '#ffcf6b', o);
    K.text(x, 'CUEVA', 470, 418, 10, '#ffe27a', o);
    K.text(x, 'TIMÓN', 42, 520, 9, '#ffe9a0', { w: -90, rand: 'rgba(0,0,0,0.7)', randB: 3 });
    M.titel(x, K, 'PIRATAS', 'Cañones · Plancha · Tesoro', '#ffe0a0', '#3a1a06', '#e09030', '🏴‍☠️');
  }

  // ───────── 3D-Deko: Mast mit Segel und Flagge, Kanonen, Truhe ─────────
  function deko3d(x, B) {
    var cam = B.cam;
    // Reling
    B.block(x, [[112, 262], [KX, 206], [240, 262], [240, 272], [KX, 218], [112, 272]], 28, 5, '#6a4424', '#9a6a3a', 'rgba(0,0,0,0.4)');
    // Mast
    B.walze(x, KX, 262, 30, 118, 3.5, '#6a4424', '#8a5a34');
    // Segel (gewölbt)
    var a = cam.P(KX - 34, 262, 108), b = cam.P(KX + 34, 262, 108), c = cam.P(KX + 30, 262, 60), d = cam.P(KX - 30, 262, 60);
    var g = x.createLinearGradient(a[0], a[1], c[0], c[1]);
    g.addColorStop(0, '#f2ead6'); g.addColorStop(1, '#cdbf9c');
    x.fillStyle = g;
    x.beginPath(); x.moveTo(a[0], a[1]); x.quadraticCurveTo((a[0] + b[0]) / 2, a[1] - 4 * a[2], b[0], b[1]);
    x.quadraticCurveTo(b[0] + 10 * b[2], (b[1] + c[1]) / 2, c[0], c[1]);
    x.quadraticCurveTo((c[0] + d[0]) / 2, c[1] + 6 * c[2], d[0], d[1]);
    x.quadraticCurveTo(d[0] - 10 * d[2], (d[1] + a[1]) / 2, a[0], a[1]); x.fill();
    x.strokeStyle = 'rgba(80,60,30,0.6)'; x.lineWidth = 1; x.stroke();
    // Totenkopf aufs Segel
    var m = cam.P(KX, 262, 86);
    x.fillStyle = '#1a1a1a'; x.beginPath(); x.arc(m[0], m[1], 8 * m[2], 0, TAU); x.fill();
    x.fillStyle = '#f2ead6'; x.beginPath(); x.arc(m[0] - 3 * m[2], m[1] - 1 * m[2], 2 * m[2], 0, TAU); x.arc(m[0] + 3 * m[2], m[1] - 1 * m[2], 2 * m[2], 0, TAU); x.fill();
    // Flagge
    var f0 = cam.P(KX, 262, 118), f1 = cam.P(KX + 22, 262, 112), f2 = cam.P(KX, 262, 104);
    x.fillStyle = '#111'; x.beginPath(); x.moveTo(f0[0], f0[1]); x.lineTo(f1[0], f1[1]); x.lineTo(f2[0], f2[1]); x.closePath(); x.fill();
    // Kanonen an der Bordwand
    [[120, 340], [232, 340]].forEach(function (p, i) {
      var k0 = cam.P(p[0], p[1], 20), k1 = cam.P(p[0] + (i ? 14 : -14), p[1] + 6, 22);
      x.strokeStyle = '#222'; x.lineWidth = 7 * k0[2]; x.lineCap = 'round';
      x.beginPath(); x.moveTo(k0[0], k0[1]); x.lineTo(k1[0], k1[1]); x.stroke();
    });
    // Schatztruhe hinter der Höhle
    B.block(x, [[490, 446], [520, 446], [520, 456], [490, 456]], 0, 16, '#7a4a1a', '#a8702c', 'rgba(0,0,0,0.5)');
    var t = cam.P(505, 451, 18);
    x.fillStyle = '#ffd23a'; x.fillRect(t[0] - 3 * t[2], t[1] - 2 * t[2], 6 * t[2], 4 * t[2]);
  }

  function krake(x, m, lit) {
    var cx = m[0], cy = m[1], rx = m[2], ry = m[3], an = lit > 0.05;
    x.fillStyle = an ? 'rgba(255,240,140,' + (0.7 + 0.3 * lit).toFixed(2) + ')' : '#f4f0e8';
    x.beginPath(); x.ellipse(cx - rx * 0.32, cy - ry * 0.05, rx * 0.2, ry * 0.24, 0, 0, TAU); x.ellipse(cx + rx * 0.32, cy - ry * 0.05, rx * 0.2, ry * 0.24, 0, 0, TAU); x.fill();
    x.fillStyle = '#1a0a20';
    x.beginPath(); x.ellipse(cx - rx * 0.3, cy, rx * 0.08, ry * 0.12, 0, 0, TAU); x.ellipse(cx + rx * 0.34, cy, rx * 0.08, ry * 0.12, 0, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(60,10,70,0.6)'; x.lineWidth = Math.max(1, rx * 0.07);
    x.beginPath(); x.arc(cx, cy + ry * 0.2, rx * 0.28, 0.3, Math.PI - 0.3); x.stroke();
  }

  // ───────── Lichter ─────────
  var lichter = [
    { id: 'pfPlanke', x: 285, y: 590, form: 'pfeil', g: 13, farbe: '#ffb84a' },
    { id: 'pfTakelage', x: 363, y: 590, form: 'pfeil', g: 13, farbe: '#bfe4ff' },
    { id: 'pfSchiff', x: KX, y: 420, form: 'pfeil', g: 12, farbe: '#ffcf4a' },
    { id: 'pfHoehle', x: 486, y: 520, form: 'pfeil', g: 12, farbe: '#ffd23a', w: 12 },
    { id: 'pfFaesser', x: 500, y: 600, form: 'pfeil', g: 11, farbe: '#ff7a3c', w: 72 },
    { id: 'lSchatz', x: 284, y: 700, form: 'stern', g: 22, farbe: '#ffd23a', sym: '💰', ts: 16 },
    { id: 'lJackpot', x: 284, y: 778, form: 'rechteck', g: 32, g2: 10, farbe: '#ffd23a', text: 'JACKPOT', ts: 10 },
    { id: 'lA1', x: 324, y: 194, form: 'kreis', g: 9, farbe: '#7fd8ff', sym: '⚓', ts: 11 },
    { id: 'lA2', x: 372, y: 194, form: 'kreis', g: 9, farbe: '#7fd8ff', sym: '⚓', ts: 11 },
    { id: 'lA3', x: 420, y: 194, form: 'kreis', g: 9, farbe: '#7fd8ff', sym: '⚓', ts: 11 },
    { id: 'lK1', x: KX - 19, y: 398, form: 'rechteck', g: 8, g2: 5, farbe: '#ffb040' },
    { id: 'lK2', x: KX, y: 398, form: 'rechteck', g: 8, g2: 5, farbe: '#ffb040' },
    { id: 'lK3', x: KX + 19, y: 398, form: 'rechteck', g: 8, g2: 5, farbe: '#ffb040' },
    { id: 'lH1', x: 466, y: 446, form: 'raute', g: 7, farbe: '#ffd23a' },
    { id: 'lH2', x: 460, y: 468, form: 'raute', g: 7, farbe: '#ffd23a' },
    { id: 'lH3', x: 466, y: 490, form: 'raute', g: 7, farbe: '#ffd23a' },
    { id: 'lF1', x: 514, y: 556, form: 'kreis', g: 9, farbe: '#ff7a3c', sym: '🛢️', ts: 10 },
    { id: 'lF2', x: 514, y: 598, form: 'kreis', g: 9, farbe: '#ff7a3c', sym: '🛢️', ts: 10 },
    { id: 'lF3', x: 514, y: 640, form: 'kreis', g: 9, farbe: '#ff7a3c', sym: '🛢️', ts: 10 }
  ];
  var MS = ['🦑', '🌀', '🪵', '🪢', '⚔️', '🗺️'];
  for (var mi = 0; mi < 6; mi++) {
    var wk = (200 + mi * 28) * Math.PI / 180;
    lichter.push({ id: 'lM' + (mi + 1), x: Math.round(284 + 95 * Math.cos(wk)), y: Math.round(700 + 95 * Math.sin(wk)), form: 'kreis', g: 12, farbe: '#ffb84a', sym: MS[mi], ts: 12 });
  }

  var T = {
    id: 'piraten', name: 'Bahía Pirata', emoji: '🏴‍☠️',
    text: '¡Ah del barco! Por la plancha, arriba por las jarcias y a la cueva del tesoro. Mete 3 bolas ahí: ¡empieza la Travesía Pirata!',
    farben: {
      gehaeuse: '#1a1006', randSeite: '#4a2e14', randOben: '#a8743a', leit: '#6a4424', leitOben: '#c8965a',
      schleuder: '#7a2a1a', schleuderRand: '#ffd36b', pfosten: '#c9ced6', flipper: '#f4ead6', flipperGummi: '#1a1a1a',
      bumperKappe: '#a050c0', bumperKoerper: '#2a1030', bumperLicht: '#ffd36b'
    },
    waende: [
      // Schiff mit Kanonendeck-Kanal
      { art: 'leit', d: 8, h: 30, p: [[KX - 30, 380], [112, 380], [112, 262], [KX, 206], [240, 262], [240, 380], [KX + 30, 380]] },
      { art: 'leit', d: 8, h: 30, p: [[KX - 30, 380], [KX - 26, 300], [KX, 288], [KX + 26, 300], [KX + 30, 380]] },
      // Bahnen oben
      { art: 'leit', d: 6, h: 22, p: [[300, 122], [300, 170]] },
      { art: 'leit', d: 6, h: 22, p: [[348, 122], [348, 170]] },
      { art: 'leit', d: 6, h: 22, p: [[396, 122], [396, 170]] },
      { art: 'leit', d: 6, h: 22, p: [[444, 122], [444, 170]] }
    ],
    pfosten: [
      { x: KX - 30, y: 380, r: 6 }, { x: KX + 30, y: 380, r: 6 }, { x: 112, y: 380, r: 6 }, { x: 240, y: 380, r: 6 },
      { x: 300, y: 122, r: 4, mat: 'metall' }, { x: 348, y: 122, r: 4, mat: 'metall' }, { x: 396, y: 122, r: 4, mat: 'metall' }, { x: 444, y: 122, r: 4, mat: 'metall' }
    ],
    bumper: [
      { id: 'k1', x: 322, y: 250, r: 28, kick: 1350 },
      { id: 'k2', x: 412, y: 240, r: 28, kick: 1350 },
      { id: 'k3', x: 370, y: 326, r: 28, kick: 1350 }
    ],
    ziele: [
      { id: 'f1', a: [538, 540], b: [538, 572], art: 'steh', bank: 'faesser', farbe: '#b8632a' },
      { id: 'f2', a: [538, 582], b: [538, 614], art: 'steh', bank: 'faesser', farbe: '#b8632a' },
      { id: 'f3', a: [538, 624], b: [538, 656], art: 'steh', bank: 'faesser', farbe: '#b8632a' },
      { id: 'c1', a: [KX - 29, 362], b: [KX - 10, 362], art: 'fall', bank: 'kanonen', farbe: '#c98a2a' },
      { id: 'c2', a: [KX - 10, 362], b: [KX + 10, 362], art: 'fall', bank: 'kanonen', farbe: '#c98a2a' },
      { id: 'c3', a: [KX + 10, 362], b: [KX + 29, 362], art: 'fall', bank: 'kanonen', farbe: '#c98a2a' }
    ],
    schalter: [
      { id: 'bahn1', a: [310, 150], b: [338, 150], sicht: true },
      { id: 'bahn2', a: [358, 150], b: [386, 150], sicht: true },
      { id: 'bahn3', a: [406, 150], b: [434, 150], sicht: true }
    ],
    rampen: [
      { id: 'planke', art: 'plastik', farbe: '#d89a4a', b: 44, ein: [[256, 560], [314, 560]],
        p: [[285, 560, 0], [286, 520, 14], [288, 460, 30], [290, 400, 42], [292, 340, 50], [290, 280, 56], [280, 232, 60], [258, 194, 62], [225, 174, 62], [190, 172, 61], [156, 182, 60], [126, 206, 58], [106, 246, 55], [96, 300, 51], [92, 380, 46], [90, 480, 38], [88, 600, 27], [86, 720, 15], [84, 800, 6], [83, 835, 1], [82, 850, 0]] },
      { id: 'takelage', art: 'draht', farbe: '#d6dbe3', b: 32, ein: [[332, 560], [394, 560]],
        p: [[363, 560, 0], [364, 520, 14], [366, 460, 28], [370, 400, 40], [376, 350, 48], [386, 300, 53], [402, 256, 56], [430, 232, 57], [465, 238, 55], [490, 268, 52], [502, 330, 48], [502, 430, 41], [497, 540, 32], [492, 660, 22], [488, 760, 10], [484, 830, 2], [482, 850, 0]] }
    ],
    loecher: [
      { id: 'hoehle', x: 505, y: 470, r: 16, vmax: 1500, aus: [-240, 620], rein: [0.15, -1] },
      { id: 'kanone', x: KX, y: 322, r: 17, vmax: 2000, aus: [150, 900] }
    ],
    lichter: lichter,
    blitzer: [
      { id: 'blitzL', x: 42, y: 78, farbe: '#ffb84a' },
      { id: 'blitzR', x: 566, y: 78, farbe: '#7fd8ff' },
      { id: 'blitzM', x: 305, y: -12, farbe: '#ff4a3a' }
    ],
    rampenBlitz: { planke: 'blitzL', takelage: 'blitzR' },
    kunst: kunst, kunst2: kunst2, deko3d: deko3d,
    bumperDeko: function (x, m, lit) { krake(x, m, lit); },
    musik: {
      bpm: 112, teil: 3, spuren: [
        { inst: 'bass', vol: 0.3, len: 1.6, muster: 'D2 . A1 D2 . A1 G1 . D2 G1 . D2 C2 . G1 C2 . G1 A1 . E2 A1 . C#2 D2 . A1 D2 . . .' },
        { inst: 'orgel', vol: 0.07, len: 0.8, muster: 'A4 . D5 . E5 F5 . E5 D5 . C5 . B4 . G4 . A4 . . . . . F4 . A4 . D5 . C#5 . E5 .' },
        { inst: 'glocke', vol: 0.06, muster: 'D5 . . . . . . . . . . . A4 . . . . . . . . . . . . . . . . . . .' },
        { inst: 'kick', vol: 0.2, muster: 'x . . x . . x . . x . .' },
        { inst: 'snare', vol: 0.11, muster: '. . . . . . x . . . . x' },
        { inst: 'hihat', vol: 0.07, muster: 'x . x x . x x . x x . x' }
      ]
    },
    regeln: {
      kugeln: 3, retter: 10,
      bumper: { wert: 1000, super: 50, superWert: 5000, name: 'KRAKEN' },
      schleuder: { wert: 110 }, spinner: { wert: 300 },
      rollover: { ausL: 5000, ausR: 5000, einL: 1000, einR: 1000 },
      bahnen: { schalter: ['bahn1', 'bahn2', 'bahn3'], lichter: ['lA1', 'lA2', 'lA3'], skill: 250000, skillPlus: 100000, wert: 3000, name: 'LEVAR ANCLAS' },
      schuesse: {
        rampeL: { ev: 'rampe', id: 'planke', pfeil: 'pfPlanke', rampe: true, wert: 25000 },
        rampeR: { ev: 'rampe', id: 'takelage', pfeil: 'pfTakelage', rampe: true, wert: 25000 },
        orbit: { ev: 'schalter', id: 'orbitL', dir: -1, pfeil: 'pfOrbit', wert: 20000 },
        hoehle: { ev: 'loch', id: 'hoehle', pfeil: 'pfHoehle', wert: 10000 },
        kanone: { ev: 'loch', id: 'kanone', pfeil: 'pfSchiff', wert: 15000, finale: false },
        faesser: { ev: 'ziel', bank: 'faesser', pfeil: 'pfFaesser' }
      },
      kombo: { schuesse: ['rampeL', 'rampeR', 'orbit'], wert: 50000, fenster: 4 },
      stehBank: { bank: 'faesser', wert: 5000, fertigWert: 25000, fertig: 'sperre', name: 'BARRILES', lichter: ['lF1', 'lF2', 'lF3'] },
      fallBank: { bank: 'kanonen', wert: 7500, fertigWert: 25000, lichter: ['lK1', 'lK2', 'lK3'] },
      sperre: { loch: 'hoehle', anzahl: 3, lichter: ['lH1', 'lH2', 'lH3'] },
      modusLoch: 'kanone',
      multiball: { name: 'TRAVESÍA PIRATA', ansage: '¡Travesía pirata! ¡Multiball!', kugeln: 3, wert: 1000000, plus: 250000,
        jackpot: ['rampeL', 'rampeR', 'orbit'], superSchuss: 'kanone', superNach: 3, superWert: 5000000, retter: 15 },
      modi: [
        { id: 'krake', name: 'ATAQUE DEL KRAKEN', titel: '🦑 Ataque del Kraken', kurz: 'KRAKEN', text: 'Ahuyenta al kraken: ¡15 golpes a los bumpers del kraken!', ansage: '¡Ataca el kraken!', zaehlt: 'bumper', ziel: 15, wert: 25000, dauer: 60, farbe: '#c070e0' },
        { id: 'strudel', name: 'REMOLINO', titel: '🌀 Remolino', kurz: 'REMOLINO', text: 'Gira el timón del pasillo izquierdo: ¡30 vueltas!', ansage: '¡Un remolino! ¡Gira el timón!', zaehlt: 'spinner', ziel: 30, wert: 15000, dauer: 60, farbe: '#7fd8ff' },
        { id: 'planke', name: 'POR LA PLANCHA', titel: '🪵 Por la Plancha', kurz: 'PLANCHA', text: '3 veces por la plancha: ¡la rampa del centro!', ansage: '¡Por la plancha!', schuesse: ['rampeL'], ziel: 3, wert: 200000, dauer: 60, farbe: '#ffb84a' },
        { id: 'takelage', name: 'JARCIAS', titel: '🪢 Jarcias', kurz: 'JARCIAS', text: 'Sube por las jarcias: ¡3 veces la rampa de alambre derecha!', ansage: '¡Arriba, a las jarcias!', schuesse: ['rampeR'], ziel: 3, wert: 200000, dauer: 60, farbe: '#bfe4ff' },
        { id: 'entern', name: 'ABORDAJE', titel: '⚔️ Abordaje', kurz: 'ABORDAJE', text: 'Saca el sable: alterna plancha y jarcias, 3 veces.', ansage: '¡Al abordaje! ¡Alterna las rampas!', folge: ['rampeL', 'rampeR'], ziel: 3, wert: 200000, dauer: 60, farbe: '#ff7a3c' },
        { id: 'schatz', name: 'BÚSQUEDA DEL TESORO', titel: '🗺️ Búsqueda del Tesoro', kurz: 'TESORO', text: 'Dale una vez a cada flecha que parpadea: ambas rampas, pasillo izquierdo, cueva, barriles.', ansage: '¡Búsqueda del tesoro! ¡Dale a todas las flechas!', jeEinmal: ['rampeL', 'rampeR', 'orbit', 'hoehle', 'faesser'], wert: 120000, dauer: 75, farbe: '#ffd23a' }
      ],
      finale: { name: 'TESORO DE LOS SIETE MARES', kurz: 'TESORO', text: '¡A TODAS LAS FLECHAS!', ansage: '¡El tesoro de los siete mares!', wert: 2000000, kugeln: 4, retter: 20, licht: 'lSchatz' },
      extra: { nach: 10, schuss: 'orbit', licht: 'lExtra', text: 'EN EL PASILLO IZQUIERDO' },
      kickback: { licht: 'lKick' },
      bonusLichter: ['lX2', 'lX3', 'lX4', 'lX5'],
      modusLichter: ['lM1', 'lM2', 'lM3', 'lM4', 'lM5', 'lM6'],
      jackpotLicht: 'lJackpot', retterLicht: 'lNochmal', modusFarbe: '#ffb84a',
      bonus: [
        { name: 'KRAKENS', z: 'bumper', wert: 500 },
        { name: 'RAMPAS', z: 'rampen', wert: 10000 },
        { name: 'TIMÓN', z: 'spins', wert: 100 },
        { name: 'COMBOS', z: 'kombos', wert: 25000 },
        { name: 'AVENTURAS', z: 'modi', wert: 100000 }
      ],
      texte: {
        start: '¡A bordo, capitán!',
        sperreName: 'CUEVA', sperreAuf: 'CUEVA ABIERTA', sperreAuf2: 'TIRA A LA CUEVA', sperreAnsage: '¡La cueva del tesoro está abierta!',
        kugelGesperrt: 'BOLA EN LA CUEVA', sperreSag: 'Bola en la cueva',
        modusAuf: 'CAÑONES LISTOS', modusAuf2: '¡TIRA AL BARCO!', modusAnsage: '¡Los cañones están listos!',
        finaleAuf: 'TESORO A LA VISTA', finaleAuf2: '¡TIRA AL BARCO!', finaleAnsage: '¡Tesoro a la vista! ¡Al barco!',
        superWo: '¡EN EL BARCO!',
        finaleWeg: 'Tesoro a la vista: tira a la cubierta de cañones del barco (arriba a la izquierda) y empezará el gran final con 4 bolas.',
        modusWeg2: 'Los cañones están listos: ¡tira a la cubierta de cañones del barco (arriba a la izquierda)!',
        modusWeg: 'Derriba las 3 dianas de cañón en la proa del barco (arriba a la izquierda).',
        sperreWeg2: 'La cueva del tesoro está abierta: ¡tira dentro, a la derecha!',
        sperreWeg: 'Dale a los 3 barriles de la derecha y se abrirá la cueva del tesoro.',
        extraWeg: 'La bola extra te espera: ¡tira al pasillo izquierdo (timón)!',
        bahnenWeg: 'Enciende las 3 anclas de arriba (pasa por los carriles)',
        komboWeg: 'acierta rampas y pasillo izquierdo uno tras otro'
      },
      hilfe: [
        '🏴‍☠️ ¡Ah del barco, bienvenidos a Bahía Pirata! Objetivo: hacer todos los puntos que puedas; tienes 3 bolas.',
        '⚓ Arriba: pasa por los 3 carriles de anclas y sube tu bonus (hasta ×5). Cada toque de flipper mueve las luces. Al lanzar, un carril parpadea rápido: si entras justo en ese, ¡te llevas el tiro maestro!',
        '🦑 Los krakens son bumpers: cada golpe da puntos. Después de 50 golpes valen cinco veces más.',
        '🪵 En el centro, la bola cruza la plancha (lleva por encima del barco hacia la izquierda); justo a su derecha, la bola trepa por las jarcias (rampa de alambre).',
        '🛢️ Dale a los 3 barriles de la derecha y se abre la cueva del tesoro. 3 bolas en la cueva = TRAVESÍA PIRATA: ¡multiball con 3 bolas! Jackpots en ambas rampas y en el pasillo izquierdo, y luego el súper jackpot en la cubierta de cañones.',
        '💣 Derriba las 3 dianas de cañón en la proa y tira a la cubierta de cañones: empieza una aventura – Ataque del Kraken, Remolino, Plancha, Jarcias, Abordaje o Búsqueda del Tesoro.',
        '💰 ¿Superaste las 6 aventuras? Entonces te espera el TESORO DE LOS SIETE MARES: 4 bolas, y cada flecha de color da muchísimos puntos.',
        '🔁 Combo: acierta rampas y pasillo izquierdo uno tras otro. ⭐ Después de 10 rampas se enciende la bola extra en el pasillo izquierdo.',
        '🛟 Kickback: a la izquierda del todo, un resorte devuelve tu bola al juego mientras KICK esté encendido. Después del lanzamiento, la luz RESCATE salva tu bola unos segundos.',
        '⚠️ Sacudir ayuda, pero si te pasas: TILT, y pierdes la bola.'
      ]
    }
  };
  FH.mitGrund(T, { spinnerL: 'steuerrad', farben: { orbit: '#ffe066', bonus: '#7fd8ff' } });
  T.regeln.alleLichter = T.lichter.map(function (L) { return L.id; });
  FH.oberdeck(T, { titel: 'Nido de Cuervo', auf: 'al Nido de Cuervo', name: 'NIDO DE CUERVO', farbe: '#ffcf8a', sym: '⚓', kasten: [116, 644, 236, 824], grube: [430, 700], lochName: 'Cofre del Tesoro' });
  FH.tisch(T);
})(window.FlipperHalle = window.FlipperHalle || {});
/* Flipper-Halle – Tisch 5: 🚀 Raumstation (eigener Tisch: Andock-Schleuse hinter 4 Meteoriten-Zielen, Wurmloch zwischen
   den Rampenbeinen, zwei Warp-Räder, Asteroiden-Bumper, Raketenrampe und Warp-Drahtrampe). */
(function (FH) {
  'use strict';
  var TAU = Math.PI * 2, M = FH.malen;
  var DX = 296, DY = 420;   // Andock-Schleuse
  var WX = 132, WY = 340;   // Wurmloch

  // ───────── kleine Mal-Hilfen ─────────
  function planet(x, K, cx, cy, r, f0, f1, ring) {
    if (ring) { x.strokeStyle = ring; x.lineWidth = 5; x.beginPath(); x.ellipse(cx, cy, r * 1.9, r * 0.45, -0.25, Math.PI * 0.95, Math.PI * 2.05); x.stroke(); }
    var g = x.createRadialGradient(cx - r * 0.4, cy - r * 0.4, r * 0.1, cx, cy, r);
    g.addColorStop(0, f0); g.addColorStop(1, f1);
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill();
    x.save(); x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.clip();
    x.strokeStyle = 'rgba(255,255,255,0.12)'; x.lineWidth = r * 0.12;
    for (var i = -2; i <= 2; i++) { x.beginPath(); x.ellipse(cx, cy + i * r * 0.32, r * 1.1, r * 0.08, -0.25, 0, TAU); x.stroke(); }
    x.restore();
    if (ring) { x.strokeStyle = ring; x.lineWidth = 5; x.beginPath(); x.ellipse(cx, cy, r * 1.9, r * 0.45, -0.25, Math.PI * 0.05, Math.PI * 0.95); x.stroke(); }
  }
  function spirale(x, cx, cy, r, farbe) {
    x.strokeStyle = farbe; x.lineWidth = 2.4; x.lineCap = 'round';
    for (var a = 0; a < 3; a++) {
      x.beginPath();
      for (var t = 0; t < 1; t += 0.02) {
        var w = a * TAU / 3 + t * 5.2, rr = r * (1 - t * 0.85);
        if (t === 0) x.moveTo(cx + Math.cos(w) * rr, cy + Math.sin(w) * rr); else x.lineTo(cx + Math.cos(w) * rr, cy + Math.sin(w) * rr);
      }
      x.stroke();
    }
  }

  // ───────── Spielfeld-Kunst (flach) ─────────
  function kunst(x, T, K) {
    var i, r = K.rng(4242);
    x.fillStyle = K.verlauf(x, 0, 0, 0, 1200, [[0, '#04020f'], [0.4, '#0d0730'], [0.75, '#160a3a'], [1, '#070312']]);
    x.fillRect(-40, -40, 700, 1300);
    // Nebel
    K.nebel(x, 140, 520, 220, 160, 0.35, '#7a2a9a');
    K.nebel(x, 460, 380, 200, 180, 0.3, '#1a5aa8');
    K.nebel(x, 300, 860, 260, 120, 0.25, '#a82a6a');
    // Sterne
    for (i = 0; i < 260; i++) {
      var sx = r() * 600, sy = r() * 1110, sg = r() < 0.08 ? 2.4 : 1.2;
      x.fillStyle = 'rgba(255,255,255,' + (0.3 + r() * 0.6).toFixed(2) + ')';
      x.beginPath(); x.arc(sx, sy, sg, 0, TAU); x.fill();
    }
    // Sternbild-Linien
    x.strokeStyle = 'rgba(160,200,255,0.18)'; x.lineWidth = 1.2;
    K.pfad(x, [[430, 640], [470, 700], [520, 690], [500, 760], [450, 780]]); x.stroke();
    // Planeten
    planet(x, K, 104, 760, 46, '#ffb36b', '#8a3a1a', 'rgba(255,220,170,0.55)');
    planet(x, K, 470, 720, 26, '#7ad8ff', '#1a3a8a', null);
    // Umlaufbahnen um die Schleuse
    x.save(); x.setLineDash([6, 8]); x.strokeStyle = 'rgba(120,220,255,0.25)'; x.lineWidth = 2;
    x.beginPath(); x.ellipse(DX, DY + 20, 120, 60, 0, 0, TAU); x.stroke();
    x.beginPath(); x.ellipse(DX, DY + 20, 170, 90, 0, 0, TAU); x.stroke();
    x.restore();
    // Wurmloch
    K.nebel(x, WX, WY, 40, 40, 0.7, '#b04aff');
    spirale(x, WX, WY, 36, 'rgba(230,180,255,0.55)');
    // Gänge
    M.gaenge(x, 'rgba(255,106,213,0.35)', 'rgba(106,213,255,0.3)');
    // Boden der Andock-Schleuse
    x.fillStyle = '#0a0a22'; x.beginPath(); x.arc(DX, DY, 52, 0, TAU); x.fill();
    K.nebel(x, DX, DY, 34, 34, 0.7, '#3df0ff');
    x.strokeStyle = 'rgba(61,240,255,0.4)'; x.lineWidth = 2;
    for (i = 0; i < 12; i++) { var w = i * TAU / 12; x.beginPath(); x.moveTo(DX + Math.cos(w) * 24, DY + Math.sin(w) * 24); x.lineTo(DX + Math.cos(w) * 44, DY + Math.sin(w) * 44); x.stroke(); }
    M.schuerze(x, K, '#140a30', '#06030f', '#ff6ad5');
  }

  function kunst2(x, T, K) {
    var o = { rand: 'rgba(0,0,0,0.85)', randB: 3 };
    K.text(x, 'COHETE', 146, 598, 10, '#ff9ae6', o);
    K.text(x, 'WARP', 428, 612, 10, '#9ae6ff', o);
    K.text(x, 'ACOPLE', DX, 544, 10, '#7fe8ff', o);
    K.text(x, 'AGUJERO DE GUSANO', WX, 436, 8, '#e0b0ff', o);
    K.text(x, 'SATÉLITES', 530, 636, 8, '#ffe066', { w: -90, rand: 'rgba(0,0,0,0.8)', randB: 3 });
    K.text(x, 'RUEDA WARP', 42, 520, 9, '#ff9ae6', { w: -90, rand: 'rgba(0,0,0,0.7)', randB: 3 });
    M.titel(x, K, 'ESTACIÓN', 'Cohete · Warp · Supernova', '#d8c8ff', '#140a30', '#8a6aff', '🚀');
  }

  // ───────── 3D-Deko: Andock-Turm mit Sonnensegeln in der Schleuse ─────────
  function deko3d(x, B) {
    var cam = B.cam;
    B.walze(x, DX, 384, 0, 48, 8, '#8a90a8', '#c8d0e8');
    // Sonnensegel links und rechts
    [[[252, 377], [284, 377], [284, 390], [252, 390]], [[308, 377], [340, 377], [340, 390], [308, 390]]].forEach(function (p) {
      B.block(x, p, 44, 3, '#1a2a7a', '#3a6ae0', 'rgba(0,0,0,0.5)');
      for (var k = 1; k < 4; k++) {
        var a = cam.P(p[0][0] + k * 8, 377, 47), b = cam.P(p[0][0] + k * 8, 390, 47);
        x.strokeStyle = 'rgba(180,210,255,0.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
      }
    });
    // Ring oben am Turm
    var m = cam.P(DX, 384, 52);
    x.strokeStyle = '#d8e0f8'; x.lineWidth = 3 * m[2];
    x.beginPath(); x.ellipse(m[0], m[1], 16 * m[2], 6 * m[2], 0, 0, TAU); x.stroke();
    // Blinklicht
    var l = cam.P(DX, 384, 60);
    var g = x.createRadialGradient(l[0], l[1], 0, l[0], l[1], 10 * l[2]);
    g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#ff4ad5'); g.addColorStop(1, 'rgba(255,74,213,0)');
    x.fillStyle = g; x.beginPath(); x.arc(l[0], l[1], 10 * l[2], 0, TAU); x.fill();
  }

  function asteroid(x, m, lit) {
    var cx = m[0], cy = m[1], rx = m[2], ry = m[3];
    x.fillStyle = 'rgba(60,50,70,0.55)';
    [[-0.35, -0.2, 0.22], [0.3, 0.1, 0.18], [-0.05, 0.38, 0.14], [0.35, -0.38, 0.1]].forEach(function (k) {
      x.beginPath(); x.ellipse(cx + k[0] * rx, cy + k[1] * ry, k[2] * rx, k[2] * ry, 0, 0, TAU); x.fill();
    });
    if (lit > 0.05) {
      x.strokeStyle = 'rgba(255,150,60,' + (0.5 + 0.5 * lit).toFixed(2) + ')'; x.lineWidth = Math.max(1.5, rx * 0.1);
      x.beginPath(); x.ellipse(cx, cy, rx * 0.92, ry * 0.92, 0, 0, TAU); x.stroke();
    }
  }

  // ───────── Lichter ─────────
  var lichter = [
    { id: 'pfRampeL', x: 178, y: 606, form: 'pfeil', g: 13, farbe: '#ff6ad5' },
    { id: 'pfRampeR', x: 388, y: 606, form: 'pfeil', g: 13, farbe: '#6ad5ff' },
    { id: 'pfDock', x: DX, y: 516, form: 'pfeil', g: 12, farbe: '#3df0ff' },
    { id: 'pfWurm', x: WX, y: 412, form: 'pfeil', g: 11, farbe: '#c07aff' },
    { id: 'pfSat', x: 482, y: 512, form: 'pfeil', g: 11, farbe: '#ffe066', w: 80 },
    { id: 'lNova', x: 284, y: 700, form: 'stern', g: 22, farbe: '#ff6ad5', sym: '💥', ts: 16 },
    { id: 'lJackpot', x: 284, y: 778, form: 'rechteck', g: 32, g2: 10, farbe: '#ffd23a', text: 'JACKPOT', ts: 10 },
    { id: 'lB1', x: 274, y: 130, form: 'kreis', g: 9, farbe: '#ffe066', sym: '⭐', ts: 10 },
    { id: 'lB2', x: 322, y: 130, form: 'kreis', g: 9, farbe: '#ffe066', sym: '⭐', ts: 10 },
    { id: 'lB3', x: 370, y: 130, form: 'kreis', g: 9, farbe: '#ffe066', sym: '⭐', ts: 10 },
    { id: 'lD1', x: 258, y: 486, form: 'raute', g: 7, farbe: '#3df0ff' },
    { id: 'lD2', x: 284, y: 486, form: 'raute', g: 7, farbe: '#3df0ff' },
    { id: 'lD3', x: 309, y: 486, form: 'raute', g: 7, farbe: '#3df0ff' },
    { id: 'lD4', x: 334, y: 486, form: 'raute', g: 7, farbe: '#3df0ff' },
    { id: 'lW1', x: WX - 15, y: 382, form: 'raute', g: 7, farbe: '#c07aff' },
    { id: 'lW2', x: WX, y: 388, form: 'raute', g: 7, farbe: '#c07aff' },
    { id: 'lW3', x: WX + 15, y: 382, form: 'raute', g: 7, farbe: '#c07aff' },
    { id: 'lS1', x: 520, y: 466, form: 'kreis', g: 9, farbe: '#ffe066', sym: '🛰️', ts: 10 },
    { id: 'lS2', x: 520, y: 510, form: 'kreis', g: 9, farbe: '#ffe066', sym: '🛰️', ts: 10 },
    { id: 'lS3', x: 520, y: 554, form: 'kreis', g: 9, farbe: '#ffe066', sym: '🛰️', ts: 10 }
  ];
  var MS = ['☄️', '🌀', '🚀', '💫', '👩‍🚀', '📡'];
  for (var mi = 0; mi < 6; mi++) {
    var wk = (200 + mi * 28) * Math.PI / 180;
    lichter.push({ id: 'lM' + (mi + 1), x: Math.round(284 + 95 * Math.cos(wk)), y: Math.round(700 + 95 * Math.sin(wk)), form: 'kreis', g: 12, farbe: '#ff6ad5', sym: MS[mi], ts: 12 });
  }

  var ring = FH.bogen(DX, DY, 56, 150, 390, 24);
  var T = {
    id: 'station', name: 'Estación Espacial', emoji: '🚀',
    text: '¡Al espacio! Rampa cohete, ruedas warp y un agujero de gusano: mete 3 bolas y estalla la Tormenta Estelar.',
    farben: {
      gehaeuse: '#0a0618', randSeite: '#2a1a4a', randOben: '#8a7ad8', leit: '#3a3a6a', leitOben: '#b8b0f0',
      schleuder: '#2a1a5a', schleuderRand: '#ff6ad5', pfosten: '#c9ced6', flipper: '#f0ecff', flipperGummi: '#ff3da8',
      bumperKappe: '#7a6a8a', bumperKoerper: '#1a1440', bumperLicht: '#ff9a3c'
    },
    waende: [
      { art: 'leit', d: 8, h: 30, p: ring },                                    // Andock-Ring (unten offen)
      { art: 'leit', d: 6, h: 22, p: [[250, 120], [250, 168]] },
      { art: 'leit', d: 6, h: 22, p: [[298, 120], [298, 168]] },
      { art: 'leit', d: 6, h: 22, p: [[346, 120], [346, 168]] },
      { art: 'leit', d: 6, h: 22, p: [[394, 120], [394, 168]] }
    ],
    pfosten: [
      { x: ring[0][0], y: ring[0][1], r: 6 }, { x: ring[ring.length - 1][0], y: ring[ring.length - 1][1], r: 6 },
      { x: 250, y: 120, r: 4, mat: 'metall' }, { x: 298, y: 120, r: 4, mat: 'metall' }, { x: 346, y: 120, r: 4, mat: 'metall' }, { x: 394, y: 120, r: 4, mat: 'metall' }
    ],
    bumper: [
      { id: 'k1', x: 236, y: 286, r: 27, kick: 1350 },
      { id: 'k2', x: 356, y: 286, r: 27, kick: 1350 },
      { id: 'k3', x: 296, y: 224, r: 27, kick: 1350 }
    ],
    ziele: [
      { id: 's1', a: [538, 450], b: [538, 482], art: 'steh', bank: 'satelliten', farbe: '#e8c23a' },
      { id: 's2', a: [538, 494], b: [538, 526], art: 'steh', bank: 'satelliten', farbe: '#e8c23a' },
      { id: 's3', a: [538, 538], b: [538, 570], art: 'steh', bank: 'satelliten', farbe: '#e8c23a' },
      { id: 'm1', a: [246, 462], b: [271, 462], art: 'fall', bank: 'meteore', farbe: '#2ab8d8' },
      { id: 'm2', a: [271, 462], b: [296, 462], art: 'fall', bank: 'meteore', farbe: '#2ab8d8' },
      { id: 'm3', a: [296, 462], b: [321, 462], art: 'fall', bank: 'meteore', farbe: '#2ab8d8' },
      { id: 'm4', a: [321, 462], b: [346, 462], art: 'fall', bank: 'meteore', farbe: '#2ab8d8' }
    ],
    spinner: [{ id: 'warprad', a: [362, 582], b: [414, 582] }],
    schalter: [
      { id: 'bahn1', a: [256, 148], b: [292, 148], sicht: true },
      { id: 'bahn2', a: [304, 148], b: [340, 148], sicht: true },
      { id: 'bahn3', a: [352, 148], b: [388, 148], sicht: true }
    ],
    rampen: [
      { id: 'rakete', art: 'plastik', farbe: '#ff6ad5', b: 44, ein: [[150, 580], [206, 580]],
        p: [[178, 580, 0], [177, 530, 14], [176, 470, 28], [177, 410, 40], [180, 350, 48], [186, 300, 54], [192, 262, 58], [190, 222, 60], [172, 196, 61], [146, 188, 61], [120, 196, 60], [102, 222, 58], [93, 262, 56], [90, 320, 52], [89, 400, 46], [88, 480, 38], [87, 580, 28], [86, 700, 16], [84, 790, 7], [83, 830, 2], [82, 850, 0]] },
      { id: 'warp', art: 'draht', farbe: '#9ad8ff', b: 32, ein: [[360, 556], [416, 556]],
        p: [[388, 556, 0], [389, 510, 14], [391, 450, 28], [395, 390, 40], [402, 340, 50], [414, 296, 56], [432, 258, 60], [458, 228, 62], [488, 222, 62], [512, 240, 61], [526, 280, 58], [530, 350, 53], [527, 440, 46], [521, 540, 36], [514, 640, 25], [505, 730, 14], [494, 800, 5], [486, 836, 1], [482, 850, 0]] }
    ],
    loecher: [
      { id: 'wurmloch', x: WX, y: WY, r: 16, vmax: 1500, aus: [160, 520] },
      { id: 'schleuse', x: DX, y: DY, r: 17, vmax: 2000, aus: [-150, 900] }
    ],
    lichter: lichter,
    blitzer: [
      { id: 'blitzL', x: 42, y: 78, farbe: '#ff6ad5' },
      { id: 'blitzR', x: 566, y: 78, farbe: '#6ad5ff' },
      { id: 'blitzM', x: 305, y: -12, farbe: '#ffe066' }
    ],
    rampenBlitz: { rakete: 'blitzL', warp: 'blitzR' },
    kunst: kunst, kunst2: kunst2, deko3d: deko3d,
    bumperDeko: function (x, m, lit) { asteroid(x, m, lit); },
    musik: {
      bpm: 118, teil: 2, spuren: [
        { inst: 'bass', vol: 0.3, len: 0.9, muster: 'A1 . A2 . A1 . G2 . F1 . F2 . F1 . E2 . D2 . D2 . D2 . F2 . E2 . E2 . G#1 . B1 .' },
        { inst: 'glocke', vol: 0.035, muster: 'A4 C5 E5 A5 . E5 C5 . F4 A4 C5 F5 . C5 A4 . D5 F5 A5 D6 . A5 F5 . E5 G#5 B5 E6 . B5 G#5 .' },
        { inst: 'saege', vol: 0.04, len: 3.5, muster: 'A3 . . . . . . . F3 . . . . . . . D3 . . . . . . . E3 . . . . . . .' },
        { inst: 'kick', vol: 0.22, muster: 'x . . . x . . . x . . . x . . .' },
        { inst: 'snare', vol: 0.1, muster: '. . . . x . . . . . . . x . . .' },
        { inst: 'hihat', vol: 0.07, muster: '. x . x . x . x . x . x . x . x' }
      ]
    },
    regeln: {
      kugeln: 3, retter: 10,
      bumper: { wert: 1000, super: 50, superWert: 5000, name: 'ASTEROIDE' },
      schleuder: { wert: 110 }, spinner: { wert: 300 },
      rollover: { ausL: 5000, ausR: 5000, einL: 1000, einR: 1000 },
      bahnen: { schalter: ['bahn1', 'bahn2', 'bahn3'], lichter: ['lB1', 'lB2', 'lB3'], skill: 250000, skillPlus: 100000, wert: 3000, name: 'RUTA ESTELAR' },
      schuesse: {
        rampeL: { ev: 'rampe', id: 'rakete', pfeil: 'pfRampeL', rampe: true, wert: 25000 },
        rampeR: { ev: 'rampe', id: 'warp', pfeil: 'pfRampeR', rampe: true, wert: 25000 },
        orbit: { ev: 'schalter', id: 'orbitL', dir: -1, pfeil: 'pfOrbit', wert: 20000 },
        wurm: { ev: 'loch', id: 'wurmloch', pfeil: 'pfWurm', wert: 10000 },
        dock: { ev: 'loch', id: 'schleuse', pfeil: 'pfDock', wert: 15000, finale: false },
        satelliten: { ev: 'ziel', bank: 'satelliten', pfeil: 'pfSat' }
      },
      kombo: { schuesse: ['rampeL', 'rampeR', 'orbit'], wert: 50000, fenster: 4 },
      stehBank: { bank: 'satelliten', wert: 5000, fertigWert: 25000, fertig: 'sperre', name: 'SATÉLITES', lichter: ['lS1', 'lS2', 'lS3'] },
      fallBank: { bank: 'meteore', wert: 7500, fertigWert: 30000, lichter: ['lD1', 'lD2', 'lD3', 'lD4'] },
      sperre: { loch: 'wurmloch', anzahl: 3, lichter: ['lW1', 'lW2', 'lW3'] },
      modusLoch: 'schleuse',
      multiball: { name: 'TORMENTA ESTELAR', ansage: '¡Tormenta estelar! ¡Multiball!', kugeln: 3, wert: 1000000, plus: 250000,
        jackpot: ['rampeL', 'rampeR', 'orbit'], superSchuss: 'dock', superNach: 3, superWert: 5000000, retter: 15 },
      modi: [
        { id: 'meteor', name: 'LLUVIA DE METEOROS', titel: '☄️ Lluvia de Meteoros', kurz: 'METEORO', text: 'Destroza los asteroides: ¡15 golpes a los bumpers!', ansage: '¡Lluvia de meteoros! ¡Dale a los asteroides!', zaehlt: 'bumper', ziel: 15, wert: 25000, dauer: 60, farbe: '#ff9a3c' },
        { id: 'warp', name: 'MOTOR WARP', titel: '🌀 Motor Warp', kurz: 'WARP', text: 'Gira las ruedas warp (pasillo izquierdo y delante de la rampa warp): ¡30 vueltas!', ansage: '¡Motor warp! ¡Gira las ruedas!', zaehlt: 'spinner', ziel: 30, wert: 15000, dauer: 60, farbe: '#6ad5ff' },
        { id: 'rakete', name: 'DESPEGUE', titel: '🚀 Despegue', kurz: 'COHETE', text: 'Enciende el cohete: ¡3 veces la rampa izquierda!', ansage: '¡Despegue! ¡Rampa izquierda!', schuesse: ['rampeL'], ziel: 3, wert: 200000, dauer: 60, farbe: '#ff6ad5' },
        { id: 'hyper', name: 'HIPERESPACIO', titel: '💫 Hiperespacio', kurz: 'HIPER', text: 'Al hiperespacio: ¡3 veces la rampa warp derecha!', ansage: '¡Hiperespacio! ¡Rampa derecha!', schuesse: ['rampeR'], ziel: 3, wert: 200000, dauer: 60, farbe: '#9ad8ff' },
        { id: 'spazier', name: 'PASEO ESPACIAL', titel: '👩‍🚀 Paseo Espacial', kurz: 'PASEO', text: 'Sin gravedad, de aquí para allá: alterna rampa izquierda y derecha, 3 veces.', ansage: '¡Paseo espacial! ¡Alterna las rampas!', folge: ['rampeL', 'rampeR'], ziel: 3, wert: 200000, dauer: 60, farbe: '#c8b8ff' },
        { id: 'funk', name: 'MENSAJE DE RADIO', titel: '📡 Mensaje de Radio', kurz: 'RADIO', text: 'Dale una vez a cada flecha que parpadea: ambas rampas, pasillo izquierdo, agujero de gusano, satélites.', ansage: '¡Mensaje de radio! ¡Dale a todas las flechas!', jeEinmal: ['rampeL', 'rampeR', 'orbit', 'wurm', 'satelliten'], wert: 120000, dauer: 75, farbe: '#ffe066' }
      ],
      finale: { name: 'SUPERNOVA', kurz: 'NOVA', text: '¡A TODAS LAS FLECHAS!', ansage: '¡Supernova! ¡Todo brilla!', wert: 2000000, kugeln: 4, retter: 20, licht: 'lNova' },
      extra: { nach: 10, schuss: 'orbit', licht: 'lExtra', text: 'EN EL PASILLO IZQUIERDO' },
      kickback: { licht: 'lKick' },
      bonusLichter: ['lX2', 'lX3', 'lX4', 'lX5'],
      modusLichter: ['lM1', 'lM2', 'lM3', 'lM4', 'lM5', 'lM6'],
      jackpotLicht: 'lJackpot', retterLicht: 'lNochmal', modusFarbe: '#ff6ad5',
      bonus: [
        { name: 'ASTEROIDES', z: 'bumper', wert: 500 },
        { name: 'RAMPAS', z: 'rampen', wert: 10000 },
        { name: 'RUEDAS WARP', z: 'spins', wert: 100 },
        { name: 'COMBOS', z: 'kombos', wert: 25000 },
        { name: 'MISIONES', z: 'modi', wert: 100000 }
      ],
      texte: {
        start: '¡Bienvenidos a bordo!',
        sperreName: 'AGUJERO DE GUSANO', sperreAuf: 'AGUJERO ABIERTO', sperreAuf2: 'TIRA AL AGUJERO', sperreAnsage: '¡El agujero de gusano está abierto!',
        kugelGesperrt: 'BOLA EN EL AGUJERO', sperreSag: 'Bola en el agujero de gusano',
        modusAuf: 'ESCLUSA ABIERTA', modusAuf2: '¡ACOPLA EN EL CENTRO!', modusAnsage: '¡La esclusa está abierta! ¡Acopla la nave!',
        finaleAuf: 'ESTRELLA AL ROJO', finaleAuf2: '¡ACOPLA EN EL CENTRO!', finaleAnsage: '¡La estrella brilla al rojo! ¡Acopla para la supernova!',
        superWo: '¡EN LA ESCLUSA!',
        finaleWeg: 'La estrella brilla al rojo: tira a la esclusa de acople del centro y llegará la Supernova con 4 bolas.',
        modusWeg2: 'La esclusa está abierta: ¡tira al centro y acopla!',
        modusWeg: 'Derriba las 4 dianas azules de meteorito del centro: detrás está la esclusa de acople.',
        sperreWeg2: 'El agujero de gusano está abierto: ¡tira a la izquierda, entre las patas de la rampa!',
        sperreWeg: 'Dale a los 3 satélites de la derecha y se abrirá el agujero de gusano.',
        extraWeg: 'La bola extra te espera: ¡tira al pasillo izquierdo (rueda warp)!',
        bahnenWeg: 'Enciende las 3 estrellas de arriba (pasa por los carriles)',
        komboWeg: 'acierta rampas y pasillo izquierdo uno tras otro'
      },
      hilfe: [
        '🚀 ¡Bienvenidos a la estación espacial! Objetivo: hacer todos los puntos que puedas; tienes 3 bolas.',
        '⭐ Arriba: pasa por los 3 carriles de estrellas y sube tu bonus (hasta ×5). Cada toque de flipper mueve las luces. Al lanzar, un carril parpadea rápido: si entras justo en ese, ¡te llevas el tiro maestro!',
        '☄️ Los asteroides son bumpers: cada golpe da puntos. Después de 50 golpes valen cinco veces más.',
        '🌀 Dos ruedas warp giran cuando pasa la bola: una en el pasillo izquierdo y otra delante de la rampa warp, a la derecha.',
        '🛰️ Dale a los 3 satélites de la derecha y se abre el agujero de gusano (a la izquierda, entre las patas de la rampa cohete). 3 bolas dentro = TORMENTA ESTELAR: ¡multiball con 3 bolas! Jackpots en ambas rampas y en el pasillo izquierdo, y luego el súper jackpot en la esclusa.',
        '🛸 Derriba los 4 meteoritos azules del centro y acopla en la esclusa de detrás: empieza una misión – Lluvia de Meteoros, Motor Warp, Despegue, Hiperespacio, Paseo Espacial o Mensaje de Radio.',
        '💥 ¿Completaste las 6 misiones? Entonces te espera en la esclusa la SUPERNOVA: 4 bolas, y cada flecha de color da muchísimos puntos.',
        '🔁 Combo: acierta rampas y pasillo izquierdo uno tras otro. ⭐ Después de 10 rampas se enciende la bola extra en el pasillo izquierdo.',
        '🛟 Kickback: a la izquierda del todo, un resorte devuelve tu bola al juego mientras KICK esté encendido. Después del lanzamiento, la luz RESCATE salva tu bola unos segundos.',
        '⚠️ Sacudir ayuda, pero si te pasas: TILT, y pierdes la bola.'
      ]
    }
  };
  FH.mitGrund(T, { spinnerL: 'warpL', farben: { orbit: '#ff9ae6', bonus: '#6ad5ff' } });
  T.regeln.alleLichter = T.lichter.map(function (L) { return L.id; });
  FH.oberdeck(T, { titel: 'Plataforma de Acople', auf: 'a la Plataforma de Acople', name: 'PLATAFORMA DE ACOPLE', farbe: '#8ff0ff', sym: '🛸', kasten: [116, 644, 236, 824], grube: [430, 700], lochName: 'Núcleo Warp' });
  FH.tisch(T);
})(window.FlipperHalle = window.FlipperHalle || {});
/* Flipper-Halle – Tisch 6: 🏁 Boxenstopp (eigener Tisch: Rennstrecke mit Startampel-Brücke über 5 Fallzielen,
   Reifenstapel-Bumper, Garage mit Kugel-Sperre, Box-Mulde, Drehzahl-Rad, Steilkurve und Zielgerade). */
(function (FH) {
  'use strict';
  var TAU = Math.PI * 2, M = FH.malen;
  var BX = 322, BY = 450;   // Box-Mulde (Aufgaben)
  var AY = 500, AX0 = 165, AW = 25;   // Startampel: 5 Fallziele ab x 165

  function karo(x, x0, y0, b, h, n) {   // Zielflaggen-Muster
    var s = h / n;
    for (var i = 0; i * s < b; i++) for (var k = 0; k < n; k++) {
      x.fillStyle = (i + k) % 2 ? '#111' : '#f2f2f2'; x.fillRect(x0 + i * s, y0 + k * s, Math.min(s, b - i * s), s);
    }
  }
  function kerbs(x, pts, b) {   // rot-weiße Randsteine entlang eines Pfads
    for (var i = 0; i < pts.length - 1; i++) {
      x.strokeStyle = i % 2 ? '#f2f2f2' : '#d81e1e'; x.lineWidth = b; x.lineCap = 'butt';
      x.beginPath(); x.moveTo(pts[i][0], pts[i][1]); x.lineTo(pts[i + 1][0], pts[i + 1][1]); x.stroke();
    }
  }

  // ───────── Spielfeld-Kunst (flach) ─────────
  function kunst(x, T, K) {
    var i, r = K.rng(2626);
    x.fillStyle = K.verlauf(x, 0, 0, 0, 1200, [[0, '#2a2c31'], [0.5, '#24262b'], [1, '#18191c']]);
    x.fillRect(-40, -40, 700, 1300);
    for (i = 0; i < 900; i++) { x.fillStyle = 'rgba(255,255,255,' + (r() * 0.06).toFixed(3) + ')'; x.fillRect(r() * 600, r() * 1110, 2, 2); }
    // Rennstrecke (Oval) mit Randsteinen
    x.strokeStyle = '#3a3d44'; x.lineWidth = 64;
    x.beginPath(); x.ellipse(300, 560, 210, 330, 0, 0, TAU); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = 3;
    x.beginPath(); x.ellipse(300, 560, 242, 362, 0, 0, TAU); x.stroke();
    x.setLineDash([22, 18]); x.beginPath(); x.ellipse(300, 560, 210, 330, 0, 0, TAU); x.stroke(); x.setLineDash([]);
    var kp = []; for (i = 0; i <= 40; i++) { var w = Math.PI * 0.55 + i * Math.PI * 0.9 / 40; kp.push([300 + Math.cos(w) * 178, 560 + Math.sin(w) * 298]); }
    kerbs(x, kp, 9);
    // Reifenspuren
    x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 5; x.lineCap = 'round';
    for (i = 0; i < 7; i++) { var sx = 120 + r() * 360, sy = 600 + r() * 260; x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(sx + 40, sy - 60, sx + 20 + r() * 60, sy - 130); x.stroke(); }
    // Startaufstellung
    x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 3;
    for (i = 0; i < 4; i++) { var gx = 120 + (i % 2) * 40, gy = 640 + i * 34; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx, gy + 14); x.lineTo(gx + 26, gy + 14); x.stroke(); }
    // Startlinie unter der Ampel
    karo(x, AX0 - 6, AY - 34, 5 * AW + 12, 18, 3);
    // Box-Gasse
    x.fillStyle = 'rgba(255,210,58,0.12)'; x.fillRect(470, 420, 70, 250);
    x.strokeStyle = 'rgba(255,210,58,0.5)'; x.lineWidth = 2; x.setLineDash([8, 8]);
    x.beginPath(); x.moveTo(470, 420); x.lineTo(470, 670); x.stroke(); x.setLineDash([]);
    // Box-Mulde: gelbes Feld
    x.fillStyle = 'rgba(255,210,58,0.2)'; x.beginPath(); x.arc(BX, BY, 30, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(255,210,58,0.7)'; x.lineWidth = 3; x.beginPath(); x.arc(BX, BY, 30, 0, TAU); x.stroke();
    M.gaenge(x, 'rgba(255,90,70,0.35)', 'rgba(255,255,255,0.25)');
    M.schuerze(x, K, '#2a0a0a', '#0a0404', '#ff3a2a');
  }

  function kunst2(x, T, K) {
    var o = { rand: 'rgba(0,0,0,0.85)', randB: 3 };
    K.text(x, 'PERALTE', 118, 598, 9, '#ff9a8a', o);
    K.text(x, 'RECTA FINAL', 361, 614, 9, '#f2f2f2', o);
    K.text(x, 'BOXES', BX + 30, BY + 34, 10, '#ffd23a', o);
    K.text(x, 'GARAJE', 466, 412, 9, '#ffd23a', o);
    K.text(x, 'SALIDA', AX0 + 62, AY - 46, 10, '#ffffff', o);
    K.text(x, 'CONOS', 520, 690, 8, '#ff9a3c', { w: -90, rand: 'rgba(0,0,0,0.8)', randB: 3 });
    K.text(x, 'PASILLO', 42, 520, 9, '#ff9a8a', { w: -90, rand: 'rgba(0,0,0,0.7)', randB: 3 });
    M.titel(x, K, 'GRAN CARRERA', 'Peralte · Recta Final · Bandera a Cuadros', '#ffffff', '#2a0a0a', '#ff3a2a', '🏁');
  }

  // ───────── 3D-Deko: Startampel-Brücke, Garage, Zielflagge ─────────
  function deko3d(x, B) {
    var cam = B.cam, i;
    // Ampel-Brücke über den Fallzielen
    B.walze(x, AX0 - 9, AY - 6, 0, 70, 3.5, '#8a8f98', '#c0c6d0');
    B.walze(x, AX0 + 5 * AW + 9, AY - 6, 0, 70, 3.5, '#8a8f98', '#c0c6d0');
    B.block(x, [[AX0 - 12, AY - 12], [AX0 + 5 * AW + 12, AY - 12], [AX0 + 5 * AW + 12, AY - 2], [AX0 - 12, AY - 2]], 66, 9, '#1a1a1e', '#3a3d44', 'rgba(0,0,0,0.6)');
    var t = (typeof performance !== 'undefined' ? performance.now() : 0) / 1000, an = Math.floor(t % 4 * 1.5);
    for (i = 0; i < 5; i++) {
      var p = cam.P(AX0 + AW / 2 + i * AW, AY - 2, 70);
      var farbe = an >= 5 ? '#3dff6a' : (i < an ? '#ff2a2a' : '#4a1010');
      if (an >= 5 || i < an) {
        var g = x.createRadialGradient(p[0], p[1], 0, p[0], p[1], 11 * p[2]);
        g.addColorStop(0, farbe); g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.beginPath(); x.arc(p[0], p[1], 11 * p[2], 0, TAU); x.fill();
      }
      x.fillStyle = farbe; x.beginPath(); x.arc(p[0], p[1], 4.2 * p[2], 0, TAU); x.fill();
    }
    // Garage hinter dem Sperr-Loch
    B.block(x, [[484, 424], [528, 424], [528, 444], [484, 444]], 0, 26, '#5a5e66', '#7a808a', 'rgba(0,0,0,0.5)');
    var tor = [cam.P(488, 444, 2), cam.P(524, 444, 2), cam.P(524, 444, 20), cam.P(488, 444, 20)];
    x.fillStyle = '#20232a'; x.beginPath(); tor.forEach(function (q, k) { if (k) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(255,210,58,0.6)'; x.lineWidth = 1;
    for (i = 1; i < 4; i++) { var a = cam.P(488, 444, i * 5), b2 = cam.P(524, 444, i * 5); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b2[0], b2[1]); x.stroke(); }
    // Zielflagge links oben
    B.walze(x, 88, 240, 0, 92, 2.2, '#9aa0aa', null);
    var f0 = cam.P(88, 240, 92), f1 = cam.P(120, 240, 88), f2 = cam.P(120, 240, 70), f3 = cam.P(88, 240, 74);
    x.save(); x.beginPath(); x.moveTo(f0[0], f0[1]); x.lineTo(f1[0], f1[1]); x.lineTo(f2[0], f2[1]); x.lineTo(f3[0], f3[1]); x.closePath(); x.clip();
    var bb = Math.abs(f1[0] - f0[0]) + 4, hh = Math.abs(f3[1] - f0[1]) + 6;
    karo(x, Math.min(f0[0], f1[0]) - 2, Math.min(f0[1], f1[1]) - 3, bb, hh, 4);
    x.restore();
  }

  function reifen(x, m, lit) {
    var cx = m[0], cy = m[1], rx = m[2], ry = m[3], i;
    x.strokeStyle = 'rgba(0,0,0,0.75)'; x.lineWidth = Math.max(2, rx * 0.28);
    x.beginPath(); x.ellipse(cx, cy, rx * 0.72, ry * 0.72, 0, 0, TAU); x.stroke();
    x.strokeStyle = 'rgba(120,120,130,0.6)'; x.lineWidth = Math.max(1, rx * 0.05);
    for (i = 0; i < 12; i++) {
      var w = i * TAU / 12;
      x.beginPath(); x.moveTo(cx + Math.cos(w) * rx * 0.6, cy + Math.sin(w) * ry * 0.6); x.lineTo(cx + Math.cos(w) * rx * 0.86, cy + Math.sin(w) * ry * 0.86); x.stroke();
    }
    x.fillStyle = lit > 0.05 ? 'rgba(255,210,58,' + (0.6 + 0.4 * lit).toFixed(2) + ')' : '#c9ced6';
    x.beginPath(); x.ellipse(cx, cy, rx * 0.3, ry * 0.3, 0, 0, TAU); x.fill();
  }

  // ───────── Lichter ─────────
  var lichter = [
    { id: 'pfRampeL', x: 118, y: 626, form: 'pfeil', g: 13, farbe: '#ff4a3a' },
    { id: 'pfRampeR', x: 361, y: 588, form: 'pfeil', g: 13, farbe: '#f2f2f2' },
    { id: 'pfBox', x: BX, y: BY + 40, form: 'pfeil', g: 11, farbe: '#ffd23a' },
    { id: 'pfGarage', x: 486, y: 520, form: 'pfeil', g: 12, farbe: '#ffd23a', w: 12 },
    { id: 'pfPylonen', x: 500, y: 600, form: 'pfeil', g: 11, farbe: '#ff9a3c', w: 72 },
    { id: 'lFlagge', x: 284, y: 700, form: 'stern', g: 22, farbe: '#ffffff', sym: '🏁', ts: 16 },
    { id: 'lJackpot', x: 284, y: 778, form: 'rechteck', g: 32, g2: 10, farbe: '#ffd23a', text: 'JACKPOT', ts: 10 },
    { id: 'lL1', x: 324, y: 194, form: 'kreis', g: 9, farbe: '#ff4a3a', sym: '🏎️', ts: 10 },
    { id: 'lL2', x: 372, y: 194, form: 'kreis', g: 9, farbe: '#ff4a3a', sym: '🏎️', ts: 10 },
    { id: 'lL3', x: 420, y: 194, form: 'kreis', g: 9, farbe: '#ff4a3a', sym: '🏎️', ts: 10 },
    { id: 'lG1', x: 466, y: 446, form: 'raute', g: 7, farbe: '#ffd23a' },
    { id: 'lG2', x: 460, y: 468, form: 'raute', g: 7, farbe: '#ffd23a' },
    { id: 'lG3', x: 466, y: 490, form: 'raute', g: 7, farbe: '#ffd23a' },
    { id: 'lP1', x: 514, y: 556, form: 'kreis', g: 9, farbe: '#ff9a3c', sym: '🔶', ts: 10 },
    { id: 'lP2', x: 514, y: 598, form: 'kreis', g: 9, farbe: '#ff9a3c', sym: '🔶', ts: 10 },
    { id: 'lP3', x: 514, y: 640, form: 'kreis', g: 9, farbe: '#ff9a3c', sym: '🔶', ts: 10 }
  ];
  for (var ai = 0; ai < 5; ai++) lichter.push({ id: 'lA' + (ai + 1), x: AX0 + AW / 2 + ai * AW, y: AY + 24, form: 'kreis', g: 7, farbe: '#ff2a2a' });
  var MS = ['🛞', '⚙️', '↩️', '🏎️', '🔀', '⏱️'];
  for (var mi = 0; mi < 6; mi++) {
    var wk = (200 + mi * 28) * Math.PI / 180;
    lichter.push({ id: 'lM' + (mi + 1), x: Math.round(284 + 95 * Math.cos(wk)), y: Math.round(700 + 95 * Math.sin(wk)), form: 'kreis', g: 12, farbe: '#ff4a3a', sym: MS[mi], ts: 12 });
  }

  var ziele = [
    { id: 'p1', a: [538, 540], b: [538, 572], art: 'steh', bank: 'pylonen', farbe: '#ff8a1a' },
    { id: 'p2', a: [538, 582], b: [538, 614], art: 'steh', bank: 'pylonen', farbe: '#ff8a1a' },
    { id: 'p3', a: [538, 624], b: [538, 656], art: 'steh', bank: 'pylonen', farbe: '#ff8a1a' }
  ];
  for (var di = 0; di < 5; di++) ziele.push({ id: 'a' + (di + 1), a: [AX0 + di * AW, AY], b: [AX0 + (di + 1) * AW, AY], art: 'fall', bank: 'ampel', farbe: '#d82a2a' });

  var T = {
    id: 'boxenstopp', name: 'Gran Carrera', emoji: '🏁',
    text: '¡A fondo! Derriba el semáforo de salida, entra en boxes y estaciona 3 bolas en el garaje: así empieza el Gran Premio.',
    farben: {
      gehaeuse: '#111214', randSeite: '#3a0d0d', randOben: '#d23a2a', leit: '#3a3d44', leitOben: '#c8ccd4',
      schleuder: '#b81d1d', schleuderRand: '#ffffff', pfosten: '#c9ced6', flipper: '#f4f4f4', flipperGummi: '#d61d1d',
      bumperKappe: '#2a2a2e', bumperKoerper: '#141416', bumperLicht: '#ffd23a'
    },
    waende: [
      { art: 'leit', d: 6, h: 24, p: [[AX0 - 4, AY + 2], [AX0 + 62, AY - 40], [AX0 + 5 * AW + 4, AY + 2]] },   // Dach hinter der Ampel (nichts bleibt liegen)
      { art: 'leit', d: 6, h: 22, p: [[300, 122], [300, 170]] },
      { art: 'leit', d: 6, h: 22, p: [[348, 122], [348, 170]] },
      { art: 'leit', d: 6, h: 22, p: [[396, 122], [396, 170]] },
      { art: 'leit', d: 6, h: 22, p: [[444, 122], [444, 170]] }
    ],
    pfosten: [
      { x: 300, y: 122, r: 4, mat: 'metall' }, { x: 348, y: 122, r: 4, mat: 'metall' }, { x: 396, y: 122, r: 4, mat: 'metall' }, { x: 444, y: 122, r: 4, mat: 'metall' }
    ],
    bumper: [
      { id: 'k1', x: 322, y: 250, r: 28, kick: 1350 },
      { id: 'k2', x: 412, y: 240, r: 28, kick: 1350 },
      { id: 'k3', x: 370, y: 326, r: 28, kick: 1350 }
    ],
    ziele: ziele,
    spinner: [{ id: 'drehzahl', a: [196, 566], b: [248, 566] }],
    schalter: [
      { id: 'bahn1', a: [310, 150], b: [338, 150], sicht: true },
      { id: 'bahn2', a: [358, 150], b: [386, 150], sicht: true },
      { id: 'bahn3', a: [406, 150], b: [434, 150], sicht: true }
    ],
    rampen: [
      { id: 'steilkurve', art: 'plastik', farbe: '#e83a2a', b: 44, ein: [[88, 600], [150, 600]],
        p: [[118, 600, 0], [117, 560, 12], [116, 500, 28], [116, 440, 38], [118, 380, 46], [126, 320, 51], [144, 268, 53], [172, 228, 50], [205, 200, 40], [238, 186, 26], [262, 186, 12], [278, 192, 0]] },
      { id: 'zielgerade', art: 'draht', farbe: '#e8ecf2', b: 32, ein: [[330, 560], [392, 560]],
        p: [[361, 560, 0], [362, 520, 14], [364, 460, 30], [366, 400, 42], [370, 350, 50], [384, 300, 56], [410, 268, 58], [444, 252, 58], [476, 258, 56], [500, 282, 53], [512, 330, 49], [512, 420, 43], [507, 520, 35], [500, 630, 24], [493, 730, 13], [487, 800, 5], [484, 830, 1], [482, 850, 0]] }
    ],
    loecher: [
      { id: 'garage', x: 505, y: 470, r: 16, vmax: 1500, aus: [-240, 620], rein: [0.15, -1] },
      { id: 'box', x: BX, y: BY, r: 16, vmax: 1700, aus: [-20, 760] }
    ],
    lichter: lichter,
    blitzer: [
      { id: 'blitzL', x: 42, y: 78, farbe: '#ff3a2a' },
      { id: 'blitzR', x: 566, y: 78, farbe: '#ffffff' },
      { id: 'blitzM', x: 305, y: -12, farbe: '#ffd23a' }
    ],
    rampenBlitz: { steilkurve: 'blitzL', zielgerade: 'blitzR' },
    kunst: kunst, kunst2: kunst2, deko3d: deko3d,
    bumperDeko: function (x, m, lit) { reifen(x, m, lit); },
    musik: {
      bpm: 142, teil: 2, spuren: [
        { inst: 'bass', vol: 0.3, len: 0.8, muster: 'E2 E2 E2 E2 E2 E2 G2 A2 E2 E2 E2 E2 D2 D2 B1 D2 C2 C2 C2 C2 C2 C2 D2 E2 B1 B1 B1 B1 D2 D2 D#2 D#2' },
        { inst: 'quadrat', vol: 0.05, len: 0.6, muster: 'E4 . G4 . A4 . B4 . D5 . B4 . A4 . G4 . E4 . . . G4 A4 B4 . E5 . D5 . B4 . A4 .' },
        { inst: 'saege', vol: 0.04, len: 1.5, muster: 'E3 . . . E3 . . . C3 . . . D3 . . .' },
        { inst: 'kick', vol: 0.22, muster: 'x . . x x . . . x . . x x . . .' },
        { inst: 'snare', vol: 0.12, muster: '. . . . x . . . . . . . x . . .' },
        { inst: 'hihat', vol: 0.05, muster: 'x x x x x x x x x x x x x x x x' }
      ]
    },
    regeln: {
      kugeln: 3, retter: 10,
      bumper: { wert: 1000, super: 50, superWert: 5000, name: 'NEUMÁTICOS' },
      schleuder: { wert: 110 }, spinner: { wert: 300 },
      rollover: { ausL: 5000, ausR: 5000, einL: 1000, einR: 1000 },
      bahnen: { schalter: ['bahn1', 'bahn2', 'bahn3'], lichter: ['lL1', 'lL2', 'lL3'], skill: 250000, skillPlus: 100000, wert: 3000, name: 'POLE POSITION' },
      schuesse: {
        rampeL: { ev: 'rampe', id: 'steilkurve', pfeil: 'pfRampeL', rampe: true, wert: 25000 },
        rampeR: { ev: 'rampe', id: 'zielgerade', pfeil: 'pfRampeR', rampe: true, wert: 25000 },
        orbit: { ev: 'schalter', id: 'orbitL', dir: -1, pfeil: 'pfOrbit', wert: 20000 },
        garage: { ev: 'loch', id: 'garage', pfeil: 'pfGarage', wert: 10000 },
        box: { ev: 'loch', id: 'box', pfeil: 'pfBox', wert: 15000, finale: false },
        pylonen: { ev: 'ziel', bank: 'pylonen', pfeil: 'pfPylonen' }
      },
      kombo: { schuesse: ['rampeL', 'rampeR', 'orbit'], wert: 50000, fenster: 4 },
      stehBank: { bank: 'pylonen', wert: 5000, fertigWert: 25000, fertig: 'sperre', name: 'CONOS', lichter: ['lP1', 'lP2', 'lP3'] },
      fallBank: { bank: 'ampel', wert: 6000, fertigWert: 35000, lichter: ['lA1', 'lA2', 'lA3', 'lA4', 'lA5'] },
      sperre: { loch: 'garage', anzahl: 3, lichter: ['lG1', 'lG2', 'lG3'] },
      modusLoch: 'box',
      multiball: { name: 'GRAN PREMIO', ansage: '¡Gran Premio! ¡Multiball!', kugeln: 3, wert: 1000000, plus: 250000,
        jackpot: ['rampeL', 'rampeR', 'orbit'], superSchuss: 'box', superNach: 3, superWert: 5000000, retter: 15 },
      modi: [
        { id: 'reifen', name: 'CAMBIO DE NEUMÁTICOS', titel: '🛞 Cambio de Neumáticos', kurz: 'NEUMÁTICOS', text: 'Neumáticos nuevos, rápido: ¡15 golpes a las pilas de neumáticos!', ansage: '¡Cambio de neumáticos! ¡Dale a los neumáticos!', zaehlt: 'bumper', ziel: 15, wert: 25000, dauer: 60, farbe: '#ffd23a' },
        { id: 'vollgas', name: 'A FONDO', titel: '⚙️ A Fondo', kurz: 'A FONDO', text: 'Acelera: la rueda de revoluciones del centro y la rueda del pasillo izquierdo, ¡30 vueltas!', ansage: '¡A fondo! ¡Gira las ruedas!', zaehlt: 'spinner', ziel: 30, wert: 15000, dauer: 60, farbe: '#ff9a3c' },
        { id: 'steil', name: 'PERALTE', titel: '↩️ Peralte', kurz: 'CURVA', text: 'A la curva: ¡3 veces la rampa izquierda!', ansage: '¡Peralte! ¡Rampa izquierda!', schuesse: ['rampeL'], ziel: 3, wert: 200000, dauer: 60, farbe: '#ff4a3a' },
        { id: 'ziel', name: 'RECTA FINAL', titel: '🏎️ Recta Final', kurz: 'RECTA', text: 'A toda velocidad: ¡3 veces la rampa de alambre derecha!', ansage: '¡Recta final! ¡Rampa derecha!', schuesse: ['rampeR'], ziel: 3, wert: 200000, dauer: 60, farbe: '#f2f2f2' },
        { id: 'ueberholen', name: 'ADELANTAMIENTO', titel: '🔀 Adelantamiento', kurz: 'ADELANTAR', text: 'Por la izquierda, por la derecha: alterna las dos rampas, 3 veces.', ansage: '¡Adelantamiento! ¡Alterna las rampas!', folge: ['rampeL', 'rampeR'], ziel: 3, wert: 200000, dauer: 60, farbe: '#ff6a5a' },
        { id: 'quali', name: 'CLASIFICACIÓN', titel: '⏱️ Clasificación', kurz: 'CLASIF.', text: 'Dale una vez a cada flecha que parpadea: ambas rampas, pasillo izquierdo, garaje, conos.', ansage: '¡Clasificación! ¡Dale a todas las flechas!', jeEinmal: ['rampeL', 'rampeR', 'orbit', 'garage', 'pylonen'], wert: 120000, dauer: 75, farbe: '#ffd23a' }
      ],
      finale: { name: 'BANDERA A CUADROS', kurz: 'META', text: '¡A TODAS LAS FLECHAS!', ansage: '¡Última vuelta! ¡La bandera a cuadros te espera!', wert: 2000000, kugeln: 4, retter: 20, licht: 'lFlagge' },
      extra: { nach: 10, schuss: 'orbit', licht: 'lExtra', text: 'EN EL PASILLO IZQUIERDO' },
      kickback: { licht: 'lKick' },
      bonusLichter: ['lX2', 'lX3', 'lX4', 'lX5'],
      modusLichter: ['lM1', 'lM2', 'lM3', 'lM4', 'lM5', 'lM6'],
      jackpotLicht: 'lJackpot', retterLicht: 'lNochmal', modusFarbe: '#ff4a3a',
      bonus: [
        { name: 'NEUMÁTICOS', z: 'bumper', wert: 500 },
        { name: 'RAMPAS', z: 'rampen', wert: 10000 },
        { name: 'REVOLUCIONES', z: 'spins', wert: 100 },
        { name: 'COMBOS', z: 'kombos', wert: 25000 },
        { name: 'CARRERAS', z: 'modi', wert: 100000 }
      ],
      texte: {
        start: '¡Enciendan motores!',
        sperreName: 'GARAJE', sperreAuf: 'GARAJE ABIERTO', sperreAuf2: 'TIRA AL GARAJE', sperreAnsage: '¡El garaje está abierto!',
        kugelGesperrt: 'BOLA ESTACIONADA', sperreSag: 'Bola estacionada',
        modusAuf: 'BOXES LIBRES', modusAuf2: '¡A BOXES!', modusAnsage: '¡Boxes libres!',
        finaleAuf: 'ÚLTIMA VUELTA', finaleAuf2: '¡A BOXES!', finaleAnsage: '¡Última vuelta! ¡A boxes!',
        superWo: '¡EN BOXES!',
        finaleWeg: 'Última vuelta: tira a los boxes amarillos (centro, a la derecha del semáforo) y llegará la Bandera a Cuadros con 4 bolas.',
        modusWeg2: 'Boxes libres: ¡tira al hueco amarillo a la derecha del semáforo!',
        modusWeg: 'Derriba las 5 dianas rojas del semáforo (bajo el puente del semáforo).',
        sperreWeg2: 'El garaje está abierto: ¡tira dentro, a la derecha!',
        sperreWeg: 'Dale a los 3 conos de la derecha y se abrirá el garaje.',
        extraWeg: 'La bola extra te espera: ¡tira al pasillo izquierdo!',
        bahnenWeg: 'Enciende los 3 bólidos de arriba (pasa por los carriles)',
        komboWeg: 'acierta rampas y pasillo izquierdo uno tras otro'
      },
      hilfe: [
        '🏁 ¡Bienvenidos al circuito! Objetivo: hacer todos los puntos que puedas; tienes 3 bolas.',
        '🏎️ Arriba: pasa por los 3 carriles y sube tu bonus (hasta ×5). Cada toque de flipper mueve las luces. Al lanzar, un carril parpadea rápido: si entras justo en ese, ¡te llevas el tiro maestro!',
        '🛞 Las pilas de neumáticos son bumpers: cada golpe da puntos. Después de 50 golpes valen cinco veces más.',
        '🚦 Bajo el puente del semáforo hay 5 dianas rojas. Derríbalas todas = boxes libres. Luego tira al hueco amarillo de boxes: empieza una carrera – Cambio de Neumáticos, A Fondo, Peralte, Recta Final, Adelantamiento o Clasificación.',
        '🔶 Dale a los 3 conos de la derecha y se abre el garaje. 3 bolas estacionadas = GRAN PREMIO: ¡multiball con 3 bolas! Jackpots en ambas rampas y en el pasillo izquierdo, y luego el súper jackpot en boxes.',
        '⚙️ La rueda de revoluciones del centro y la rueda del pasillo izquierdo giran cuando pasa la bola.',
        '🏁 ¿Ganaste las 6 carreras? Entonces te espera en boxes la BANDERA A CUADROS: 4 bolas, y cada flecha de color da muchísimos puntos.',
        '🔁 Combo: acierta rampas y pasillo izquierdo uno tras otro. ⭐ Después de 10 rampas se enciende la bola extra en el pasillo izquierdo.',
        '🛟 Kickback: a la izquierda del todo, un resorte devuelve tu bola al juego mientras KICK esté encendido. Después del lanzamiento, la luz RESCATE salva tu bola unos segundos.',
        '⚠️ Sacudir ayuda, pero si te pasas: TILT, y pierdes la bola.'
      ]
    }
  };
  FH.mitGrund(T, { spinnerL: 'gang', farben: { orbit: '#ff9a8a', bonus: '#ffd23a' } });
  T.regeln.alleLichter = T.lichter.map(function (L) { return L.id; });
  FH.oberdeck(T, { titel: 'Tribuna', auf: 'a la Tribuna', name: 'TRIBUNA', farbe: '#ffe27a', sym: '🏁', kasten: [116, 644, 236, 824], grube: [430, 700], lochName: 'Trofeo' });
  FH.tisch(T);
})(window.FlipperHalle = window.FlipperHalle || {});
/* Flipper-Halle – Tisch 7: 🦖 Dino-Insel (eigener Tisch: dritter Flipper links „Dino-Schwanz“, Vulkan-Krater mit 3 Fallzielen,
   Nest mit Kugel-Sperre, Riesen-Eier als Bumper, Fluss-Rutsche und Baumwipfel-Drahtbahn). */
(function (FH) {
  'use strict';
  var TAU = Math.PI * 2, M = FH.malen;
  var CX = 264, CY = 430;   // Vulkan-Krater

  function farn(x, cx, cy, s, w, farbe) {
    x.save(); x.translate(cx, cy); x.rotate(w); x.scale(s, s);
    x.strokeStyle = farbe; x.fillStyle = farbe; x.lineWidth = 2.4;
    x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(10, -40, 4, -80); x.stroke();
    for (var i = 1; i < 9; i++) {
      var t = i / 9, px = 10 * 2 * t * (1 - t) + 4 * t * t, py = -80 * t, l = 26 * (1 - t * 0.7);
      x.beginPath(); x.ellipse(px - l * 0.5, py, l * 0.5, 3.5, -0.4, 0, TAU); x.fill();
      x.beginPath(); x.ellipse(px + l * 0.5, py, l * 0.5, 3.5, 0.4, 0, TAU); x.fill();
    }
    x.restore();
  }
  function spur(x, cx, cy, w, s, farbe) {   // Dino-Fußabdruck
    x.save(); x.translate(cx, cy); x.rotate(w); x.scale(s, s); x.fillStyle = farbe;
    x.beginPath(); x.ellipse(0, 4, 7, 8, 0, 0, TAU); x.fill();
    [[-8, -9, -0.5], [0, -13, 0], [8, -9, 0.5]].forEach(function (z) { x.beginPath(); x.ellipse(z[0], z[1], 3, 7, z[2], 0, TAU); x.fill(); });
    x.restore();
  }

  // ───────── Spielfeld-Kunst (flach) ─────────
  function kunst(x, T, K) {
    var i, r = K.rng(6565);
    x.fillStyle = K.verlauf(x, 0, 0, 0, 1200, [[0, '#1a2a10'], [0.4, '#24381a'], [0.75, '#2e3a1a'], [1, '#141a0a']]);
    x.fillRect(-40, -40, 700, 1300);
    // Vulkan-Glut im Hintergrund
    K.nebel(x, CX, CY - 20, 150, 120, 0.35, '#ff5a1a');
    // Fluss entlang der Rutsche
    x.strokeStyle = 'rgba(60,160,220,0.35)'; x.lineWidth = 46; x.lineCap = 'round';
    K.pfad(x, [[178, 640], [176, 500], [182, 360], [210, 260], [270, 200]]); x.stroke();
    x.strokeStyle = 'rgba(200,240,255,0.25)'; x.lineWidth = 2;
    for (i = 0; i < 14; i++) { var wy = 260 + i * 28; x.beginPath(); x.moveTo(166, wy); x.quadraticCurveTo(176, wy - 6, 188, wy); x.stroke(); }
    // Fußspuren quer übers Feld
    for (i = 0; i < 9; i++) spur(x, 140 + i * 34 + (i % 2) * 10, 900 - i * 34, 0.6 + (i % 2) * 0.2, 0.9, 'rgba(20,14,6,0.45)');
    // Fossil-Skelett unten
    x.save(); x.globalAlpha = 0.22; x.strokeStyle = '#f4ecd6'; x.lineWidth = 4; x.lineCap = 'round';
    x.beginPath(); x.moveTo(200, 760); x.quadraticCurveTo(284, 720, 370, 760); x.stroke();
    for (i = 0; i < 7; i++) { var bx = 222 + i * 22; x.beginPath(); x.moveTo(bx, 748 - Math.sin(i / 6 * Math.PI) * 14); x.lineTo(bx + 4, 772 - Math.sin(i / 6 * Math.PI) * 4); x.stroke(); }
    x.beginPath(); x.ellipse(384, 762, 16, 9, 0.3, 0, TAU); x.stroke();
    x.restore();
    // Farne
    for (i = 0; i < 8; i++) farn(x, 90 + r() * 420, 880 + r() * 120, 0.6 + r() * 0.4, (r() - 0.5) * 0.9, 'rgba(60,120,40,0.55)');
    farn(x, 470, 760, 0.9, 0.3, 'rgba(70,140,50,0.5)'); farn(x, 120, 520, 0.7, -0.4, 'rgba(70,140,50,0.4)');
    // Krater-Boden
    x.fillStyle = '#2a1a10'; x.beginPath(); x.arc(CX, CY, 48, 0, TAU); x.fill();
    K.nebel(x, CX, CY + 8, 30, 26, 0.7, '#ff7a1a');
    // Nest
    x.strokeStyle = 'rgba(160,120,60,0.8)'; x.lineWidth = 3;
    for (i = 0; i < 14; i++) { var nw = i * TAU / 14; x.beginPath(); x.moveTo(505 + Math.cos(nw) * 14, 470 + Math.sin(nw) * 12); x.lineTo(505 + Math.cos(nw + 0.9) * 26, 470 + Math.sin(nw + 0.9) * 20); x.stroke(); }
    M.gaenge(x, 'rgba(160,255,100,0.35)', 'rgba(255,200,90,0.3)');
    M.schuerze(x, K, '#24300e', '#0a0e04', '#9aff6a');
  }

  function kunst2(x, T, K) {
    var o = { rand: 'rgba(0,0,0,0.85)', randB: 3 };
    K.text(x, 'RÍO', 206, 642, 10, '#9ad8ff', o);
    K.text(x, 'COPAS', 380, 632, 9, '#d8f0a0', o);
    K.text(x, 'VOLCÁN', CX, CY + 100, 10, '#ffb06a', o);
    K.text(x, 'NIDO', 466, 412, 10, '#ffe066', o);
    K.text(x, 'HUELLAS', 520, 690, 8, '#ffe066', { w: -90, rand: 'rgba(0,0,0,0.8)', randB: 3 });
    K.text(x, 'LIANA', 42, 520, 9, '#c8ff9a', { w: -90, rand: 'rgba(0,0,0,0.7)', randB: 3 });
    M.titel(x, K, 'ISLA DINO', 'Volcán · Río · Terremoto Jurásico', '#e8ffc8', '#1a2a08', '#7ad83a', '🦖');
  }

  // ───────── 3D-Deko: Vulkan mit Lava und Rauch, Baumstümpfe ─────────
  function deko3d(x, B) {
    var cam = B.cam, i;
    var by = CY - 26, rb = 22, rt = 9, h = 40;
    var b0 = cam.P(CX - rb, by, 0), b1 = cam.P(CX + rb, by, 0), t1 = cam.P(CX + rt, by, h), t0 = cam.P(CX - rt, by, h);
    var g = x.createLinearGradient(0, t0[1], 0, b0[1]);
    g.addColorStop(0, '#6a3a20'); g.addColorStop(1, '#3a2010');
    x.fillStyle = g;
    x.beginPath(); x.moveTo(b0[0], b0[1]); x.lineTo(b1[0], b1[1]); x.lineTo(t1[0], t1[1]); x.lineTo(t0[0], t0[1]); x.closePath(); x.fill();
    // Lava-Rinnen
    x.strokeStyle = '#ff7a1a'; x.lineWidth = 2.2;
    [[-4, -10], [3, 8], [6, 14]].forEach(function (s) {
      var a = cam.P(CX + s[0] * 0.6, by, h - 2), b = cam.P(CX + s[1], by, 8);
      x.beginPath(); x.moveTo(a[0], a[1]); x.quadraticCurveTo((a[0] + b[0]) / 2 + 3, (a[1] + b[1]) / 2, b[0], b[1]); x.stroke();
    });
    // Krater oben mit Glut
    var k = cam.P(CX, by, h);
    var gl = x.createRadialGradient(k[0], k[1], 0, k[0], k[1], 16 * k[2]);
    gl.addColorStop(0, '#fff2a0'); gl.addColorStop(0.4, '#ff8a1a'); gl.addColorStop(1, 'rgba(255,60,0,0)');
    x.fillStyle = gl; x.beginPath(); x.arc(k[0], k[1], 16 * k[2], 0, TAU); x.fill();
    x.fillStyle = '#ff5a10'; x.beginPath(); x.ellipse(k[0], k[1], rt * k[2], rt * 0.4 * k[2], 0, 0, TAU); x.fill();
    // Rauch
    for (i = 0; i < 4; i++) {
      var s = cam.P(CX - 4 + i * 5, by - i * 6, h + 14 + i * 12);
      x.fillStyle = 'rgba(150,140,130,' + (0.3 - i * 0.06).toFixed(2) + ')';
      x.beginPath(); x.arc(s[0], s[1], (8 + i * 4) * s[2], 0, TAU); x.fill();
    }
    // Baumstumpf mit Nest-Rand
    B.walze(x, 528, 438, 0, 22, 9, '#5a3a1a', '#8a6a3a');
  }

  function ei(x, m, lit) {
    var cx = m[0], cy = m[1], rx = m[2], ry = m[3];
    x.fillStyle = 'rgba(70,130,50,0.7)';
    [[-0.4, -0.2, 0.16], [0.25, -0.35, 0.12], [0.35, 0.2, 0.15], [-0.1, 0.35, 0.11], [0.02, -0.02, 0.1]].forEach(function (f) {
      x.beginPath(); x.ellipse(cx + f[0] * rx, cy + f[1] * ry, f[2] * rx, f[2] * ry * 0.8, 0.4, 0, TAU); x.fill();
    });
    if (lit > 0.05) {
      x.strokeStyle = 'rgba(160,255,110,' + (0.5 + 0.5 * lit).toFixed(2) + ')'; x.lineWidth = Math.max(1.5, rx * 0.1);
      x.beginPath(); x.ellipse(cx, cy, rx * 0.92, ry * 0.92, 0, 0, TAU); x.stroke();
    }
  }

  // ───────── Lichter ─────────
  var lichter = [
    { id: 'pfRampeL', x: 178, y: 628, form: 'pfeil', g: 13, farbe: '#3ab8ff' },
    { id: 'pfRampeR', x: 380, y: 606, form: 'pfeil', g: 13, farbe: '#c8f08a' },
    { id: 'pfVulkan', x: CX, y: CY + 70, form: 'pfeil', g: 12, farbe: '#ff7a1a' },
    { id: 'pfNest', x: 486, y: 520, form: 'pfeil', g: 12, farbe: '#ffe066', w: 12 },
    { id: 'pfSpuren', x: 500, y: 600, form: 'pfeil', g: 11, farbe: '#ffe066', w: 72 },
    { id: 'lBeben', x: 284, y: 700, form: 'stern', g: 22, farbe: '#9aff6a', sym: '🦖', ts: 16 },
    { id: 'lJackpot', x: 284, y: 778, form: 'rechteck', g: 32, g2: 10, farbe: '#ffd23a', text: 'JACKPOT', ts: 10 },
    { id: 'lB1', x: 348, y: 194, form: 'kreis', g: 9, farbe: '#9aff6a', sym: '🦕', ts: 10 },
    { id: 'lB2', x: 396, y: 194, form: 'kreis', g: 9, farbe: '#9aff6a', sym: '🦕', ts: 10 },
    { id: 'lB3', x: 444, y: 194, form: 'kreis', g: 9, farbe: '#9aff6a', sym: '🦕', ts: 10 },
    { id: 'lV1', x: CX - 26, y: CY + 54, form: 'rechteck', g: 8, g2: 5, farbe: '#ff7a1a' },
    { id: 'lV2', x: CX, y: CY + 54, form: 'rechteck', g: 8, g2: 5, farbe: '#ff7a1a' },
    { id: 'lV3', x: CX + 26, y: CY + 54, form: 'rechteck', g: 8, g2: 5, farbe: '#ff7a1a' },
    { id: 'lN1', x: 466, y: 446, form: 'raute', g: 7, farbe: '#ffe066' },
    { id: 'lN2', x: 460, y: 468, form: 'raute', g: 7, farbe: '#ffe066' },
    { id: 'lN3', x: 466, y: 490, form: 'raute', g: 7, farbe: '#ffe066' },
    { id: 'lS1', x: 514, y: 556, form: 'kreis', g: 9, farbe: '#ffe066', sym: '👣', ts: 10 },
    { id: 'lS2', x: 514, y: 598, form: 'kreis', g: 9, farbe: '#ffe066', sym: '👣', ts: 10 },
    { id: 'lS3', x: 514, y: 640, form: 'kreis', g: 9, farbe: '#ffe066', sym: '👣', ts: 10 }
  ];
  var MS = ['🥚', '🌿', '🛶', '🌴', '🌋', '🦴'];
  for (var mi = 0; mi < 6; mi++) {
    var wk = (200 + mi * 28) * Math.PI / 180;
    lichter.push({ id: 'lM' + (mi + 1), x: Math.round(284 + 95 * Math.cos(wk)), y: Math.round(700 + 95 * Math.sin(wk)), form: 'kreis', g: 12, farbe: '#9aff6a', sym: MS[mi], ts: 12 });
  }

  var krater = FH.bogen(CX, CY, 52, 140, 400, 24);
  var kL = krater[0], kR = krater[krater.length - 1], dy = CY + 40, dw = (kR[0] - kL[0]) / 3;
  var T = {
    id: 'dino', name: 'Isla Dino', emoji: '🦖',
    text: '¡Aventura prehistórica con tercer flipper! Despierta al volcán, baja por el río y pon 3 bolas en el nido: ¡Alerta Dino!',
    farben: {
      gehaeuse: '#0e140a', randSeite: '#3a2a12', randOben: '#8aa84a', leit: '#4a3a22', leitOben: '#c8a870',
      schleuder: '#3a6a2a', schleuderRand: '#ffe066', pfosten: '#c9ced6', flipper: '#f4ecd6', flipperGummi: '#2a8a3a',
      bumperKappe: '#efe6c8', bumperKoerper: '#3a3020', bumperLicht: '#9aff6a'
    },
    waende: [
      { art: 'leit', d: 8, h: 30, p: krater },                                   // Krater-Rand (unten offen)
      { art: 'leit', d: 6, h: 22, p: [[324, 122], [324, 170]] },
      { art: 'leit', d: 6, h: 22, p: [[372, 122], [372, 170]] },
      { art: 'leit', d: 6, h: 22, p: [[420, 122], [420, 170]] },
      { art: 'leit', d: 6, h: 22, p: [[468, 122], [468, 170]] },
      // dritter Flipper links: Leitblech darüber, Gummi darunter
      { art: 'leit', d: 6, h: 24, p: [[72, 590], [92, 620]] },
      { art: 'gummi', d: 8, h: 16, p: [[72, 692], [98, 746]] }
    ],
    pfosten: [
      { x: kL[0], y: kL[1], r: 6 }, { x: kR[0], y: kR[1], r: 6 }, { x: 98, y: 746, r: 6 },
      { x: 324, y: 122, r: 4, mat: 'metall' }, { x: 372, y: 122, r: 4, mat: 'metall' }, { x: 420, y: 122, r: 4, mat: 'metall' }, { x: 468, y: 122, r: 4, mat: 'metall' }
    ],
    bumper: [
      { id: 'k1', x: 346, y: 252, r: 27, kick: 1350 },
      { id: 'k2', x: 436, y: 246, r: 27, kick: 1350 },
      { id: 'k3', x: 392, y: 322, r: 27, kick: 1350 }
    ],
    ziele: [
      { id: 'e1', a: [538, 540], b: [538, 572], art: 'steh', bank: 'spuren', farbe: '#d8b84a' },
      { id: 'e2', a: [538, 582], b: [538, 614], art: 'steh', bank: 'spuren', farbe: '#d8b84a' },
      { id: 'e3', a: [538, 624], b: [538, 656], art: 'steh', bank: 'spuren', farbe: '#d8b84a' },
      { id: 'v1', a: [kL[0], dy], b: [kL[0] + dw, dy], art: 'fall', bank: 'vulkan', farbe: '#d85a1a' },
      { id: 'v2', a: [kL[0] + dw, dy], b: [kL[0] + 2 * dw, dy], art: 'fall', bank: 'vulkan', farbe: '#d85a1a' },
      { id: 'v3', a: [kL[0] + 2 * dw, dy], b: [kR[0], dy], art: 'fall', bank: 'vulkan', farbe: '#d85a1a' }
    ],
    flipper: [
      { id: 'fo', seite: 'l', x: 96, y: 640, len: 62, r0: 11, r1: 6, ruhe: 28, hoch: -26 }
    ],
    schalter: [
      { id: 'bahn1', a: [334, 150], b: [362, 150], sicht: true },
      { id: 'bahn2', a: [382, 150], b: [410, 150], sicht: true },
      { id: 'bahn3', a: [430, 150], b: [458, 150], sicht: true }
    ],
    rampen: [
      { id: 'fluss', art: 'plastik', farbe: '#3aa8e0', b: 44, ein: [[150, 600], [206, 600]],
        p: [[178, 600, 0], [177, 560, 12], [176, 500, 28], [177, 440, 38], [180, 380, 46], [188, 320, 51], [204, 272, 53], [228, 234, 50], [254, 208, 40], [276, 194, 26], [292, 190, 12], [304, 192, 0]] },
      { id: 'wipfel', art: 'draht', farbe: '#c8e0a0', b: 32, ein: [[352, 580], [408, 580]],
        p: [[380, 580, 0], [381, 540, 14], [383, 480, 30], [386, 420, 42], [392, 370, 50], [406, 320, 56], [430, 286, 58], [462, 270, 58], [490, 280, 56], [508, 306, 53], [516, 350, 49], [514, 430, 43], [508, 520, 35], [500, 630, 24], [493, 730, 13], [487, 800, 5], [484, 830, 1], [482, 850, 0]] }
    ],
    loecher: [
      { id: 'nest', x: 505, y: 470, r: 16, vmax: 1500, aus: [-240, 620], rein: [0.15, -1] },
      { id: 'krater', x: CX, y: CY + 8, r: 17, vmax: 2000, aus: [-120, 900] }
    ],
    lichter: lichter,
    blitzer: [
      { id: 'blitzL', x: 42, y: 78, farbe: '#3ab8ff' },
      { id: 'blitzR', x: 566, y: 78, farbe: '#9aff6a' },
      { id: 'blitzM', x: 305, y: -12, farbe: '#ff7a1a' }
    ],
    rampenBlitz: { fluss: 'blitzL', wipfel: 'blitzR' },
    kunst: kunst, kunst2: kunst2, deko3d: deko3d,
    bumperDeko: function (x, m, lit) { ei(x, m, lit); },
    musik: {
      bpm: 108, teil: 2, spuren: [
        { inst: 'bass', vol: 0.3, len: 1.1, muster: 'D2 . D2 A1 C2 . D2 . F2 . E2 . D2 . C2 A1 D2 . D2 A1 C2 . D2 . G2 . F2 . E2 . C2 .' },
        { inst: 'orgel', vol: 0.06, len: 0.9, muster: 'D4 F4 G4 A4 . C5 A4 G4 F4 . G4 . A4 . . . D5 C5 A4 G4 . F4 G4 A4 E4 . D4 . . . . .' },
        { inst: 'glocke', vol: 0.03, muster: 'A5 . . . . . . . . . . . D5 . . . . . . . . . . . F5 . . . . . . .' },
        { inst: 'kick', vol: 0.22, muster: 'x . . x . . x . x . . x . . x .' },
        { inst: 'snare', vol: 0.1, muster: '. . . . x . . . . . . . x . x .' },
        { inst: 'hihat', vol: 0.05, muster: 'x . x . x . x . x . x . x . x x' }
      ]
    },
    regeln: {
      kugeln: 3, retter: 10,
      bumper: { wert: 1000, super: 50, superWert: 5000, name: 'HUEVO GIGANTE' },
      schleuder: { wert: 110 }, spinner: { wert: 300 },
      rollover: { ausL: 5000, ausR: 5000, einL: 1000, einR: 1000 },
      bahnen: { schalter: ['bahn1', 'bahn2', 'bahn3'], lichter: ['lB1', 'lB2', 'lB3'], skill: 250000, skillPlus: 100000, wert: 3000, name: 'RASTRO DINO' },
      schuesse: {
        rampeL: { ev: 'rampe', id: 'fluss', pfeil: 'pfRampeL', rampe: true, wert: 25000 },
        rampeR: { ev: 'rampe', id: 'wipfel', pfeil: 'pfRampeR', rampe: true, wert: 25000 },
        orbit: { ev: 'schalter', id: 'orbitL', dir: -1, pfeil: 'pfOrbit', wert: 20000 },
        nest: { ev: 'loch', id: 'nest', pfeil: 'pfNest', wert: 10000 },
        vulkan: { ev: 'loch', id: 'krater', pfeil: 'pfVulkan', wert: 15000, finale: false },
        spuren: { ev: 'ziel', bank: 'spuren', pfeil: 'pfSpuren' }
      },
      kombo: { schuesse: ['rampeL', 'rampeR', 'orbit'], wert: 50000, fenster: 4 },
      stehBank: { bank: 'spuren', wert: 5000, fertigWert: 25000, fertig: 'sperre', name: 'HUELLAS', lichter: ['lS1', 'lS2', 'lS3'] },
      fallBank: { bank: 'vulkan', wert: 7500, fertigWert: 25000, lichter: ['lV1', 'lV2', 'lV3'] },
      sperre: { loch: 'nest', anzahl: 3, lichter: ['lN1', 'lN2', 'lN3'] },
      modusLoch: 'krater',
      multiball: { name: 'ALERTA DINO', ansage: '¡Alerta dino! ¡Multiball!', kugeln: 3, wert: 1000000, plus: 250000,
        jackpot: ['rampeL', 'rampeR', 'orbit'], superSchuss: 'vulkan', superNach: 3, superWert: 5000000, retter: 15 },
      modi: [
        { id: 'eier', name: 'CASCARÓN', titel: '🥚 Cascarón', kurz: 'HUEVOS', text: 'Los huevos gigantes se tambalean: ¡15 golpes a los bumpers!', ansage: '¡Los huevos se tambalean! ¡Dales!', zaehlt: 'bumper', ziel: 15, wert: 25000, dauer: 60, farbe: '#efe6c8' },
        { id: 'liane', name: 'SALTO DE LIANA', titel: '🌿 Salto de Liana', kurz: 'LIANA', text: 'Balancéate: la rueda de liana del pasillo izquierdo, ¡30 vueltas!', ansage: '¡Salto de liana! ¡Gira la rueda!', zaehlt: 'spinner', ziel: 30, wert: 15000, dauer: 60, farbe: '#9aff6a' },
        { id: 'fluss', name: 'PASEO POR EL RÍO', titel: '🛶 Paseo por el Río', kurz: 'RÍO', text: 'Al bote: ¡3 veces el tobogán del río, a la izquierda!', ansage: '¡Paseo por el río! ¡Rampa izquierda!', schuesse: ['rampeL'], ziel: 3, wert: 200000, dauer: 60, farbe: '#3ab8ff' },
        { id: 'wipfel', name: 'COPAS', titel: '🌴 Copas de los Árboles', kurz: 'COPAS', text: 'Arriba, a los árboles: ¡3 veces la vía de alambre derecha!', ansage: '¡A las copas! ¡Rampa derecha!', schuesse: ['rampeR'], ziel: 3, wert: 200000, dauer: 60, farbe: '#c8f08a' },
        { id: 'ausbruch', name: 'ERUPCIÓN', titel: '🌋 Erupción', kurz: 'ERUPCIÓN', text: 'Huye de la lava: alterna río y copas de los árboles, 3 veces.', ansage: '¡Erupción! ¡Alterna las rampas!', folge: ['rampeL', 'rampeR'], ziel: 3, wert: 200000, dauer: 60, farbe: '#ff7a1a' },
        { id: 'fossil', name: 'CAZA DE FÓSILES', titel: '🦴 Caza de Fósiles', kurz: 'FÓSIL', text: 'Dale una vez a cada flecha que parpadea: ambas rampas, pasillo izquierdo, nido, huellas.', ansage: '¡Caza de fósiles! ¡Dale a todas las flechas!', jeEinmal: ['rampeL', 'rampeR', 'orbit', 'nest', 'spuren'], wert: 120000, dauer: 75, farbe: '#f4ecd6' }
      ],
      finale: { name: 'TERREMOTO JURÁSICO', kurz: 'TERREMOTO', text: '¡A TODAS LAS FLECHAS!', ansage: '¡La tierra tiembla! ¡Terremoto jurásico!', wert: 2000000, kugeln: 4, retter: 20, licht: 'lBeben' },
      extra: { nach: 10, schuss: 'orbit', licht: 'lExtra', text: 'EN EL PASILLO IZQUIERDO' },
      kickback: { licht: 'lKick' },
      bonusLichter: ['lX2', 'lX3', 'lX4', 'lX5'],
      modusLichter: ['lM1', 'lM2', 'lM3', 'lM4', 'lM5', 'lM6'],
      jackpotLicht: 'lJackpot', retterLicht: 'lNochmal', modusFarbe: '#9aff6a',
      bonus: [
        { name: 'HUEVOS GIGANTES', z: 'bumper', wert: 500 },
        { name: 'RAMPAS', z: 'rampen', wert: 10000 },
        { name: 'LIANA', z: 'spins', wert: 100 },
        { name: 'COMBOS', z: 'kombos', wert: 25000 },
        { name: 'AVENTURAS', z: 'modi', wert: 100000 }
      ],
      texte: {
        start: '¡Bienvenidos a Isla Dino!',
        sperreName: 'NIDO', sperreAuf: 'NIDO ABIERTO', sperreAuf2: 'TIRA AL NIDO', sperreAnsage: '¡El nido está abierto!',
        kugelGesperrt: 'BOLA EN EL NIDO', sperreSag: 'Bola en el nido',
        modusAuf: 'EL VOLCÁN RETUMBA', modusAuf2: '¡TIRA AL CRÁTER!', modusAnsage: '¡El volcán retumba!',
        finaleAuf: 'LA TIERRA TIEMBLA', finaleAuf2: '¡TIRA AL CRÁTER!', finaleAnsage: '¡La tierra tiembla! ¡Al cráter!',
        superWo: '¡EN EL CRÁTER!',
        finaleWeg: 'La tierra tiembla: tira al cráter del volcán (centro izquierda) y llegará el Terremoto Jurásico con 4 bolas.',
        modusWeg2: 'El volcán retumba: ¡tira al cráter (centro izquierda)!',
        modusWeg: 'Derriba las 3 dianas naranjas frente al cráter del volcán (centro izquierda).',
        sperreWeg2: 'El nido está abierto: ¡tira dentro, a la derecha!',
        sperreWeg: 'Dale a las 3 huellas de la derecha y se abrirá el nido.',
        extraWeg: 'La bola extra te espera: ¡tira al pasillo izquierdo (liana)!',
        bahnenWeg: 'Enciende los 3 dinos de arriba (pasa por los carriles)',
        komboWeg: 'acierta rampas y pasillo izquierdo uno tras otro'
      },
      hilfe: [
        '🦖 ¡Bienvenidos a Isla Dino! Objetivo: hacer todos los puntos que puedas; tienes 3 bolas.',
        '🦎 Novedad: un tercer flipper a la izquierda, ¡la cola del dino! Se mueve junto con el flipper izquierdo y lanza la bola al río o hacia el volcán.',
        '🦕 Arriba: pasa por los 3 carriles y sube tu bonus (hasta ×5). Cada toque de flipper mueve las luces. Al lanzar, un carril parpadea rápido: si entras justo en ese, ¡te llevas el tiro maestro!',
        '🥚 Los huevos gigantes son bumpers: cada golpe da puntos. Después de 50 golpes valen cinco veces más.',
        '👣 Dale a las 3 huellas de la derecha y se abre el nido. 3 bolas en el nido = ALERTA DINO: ¡multiball con 3 bolas! Jackpots en ambas rampas y en el pasillo izquierdo, y luego el súper jackpot en el cráter.',
        '🌋 Derriba las 3 dianas naranjas frente al volcán y tira al cráter: empieza una aventura – Cascarón, Salto de Liana, Paseo por el Río, Copas de los Árboles, Erupción o Caza de Fósiles.',
        '🦴 ¿Superaste las 6 aventuras? Entonces te espera en el cráter el TERREMOTO JURÁSICO: 4 bolas, y cada flecha de color da muchísimos puntos.',
        '🔁 Combo: acierta rampas y pasillo izquierdo uno tras otro. ⭐ Después de 10 rampas se enciende la bola extra en el pasillo izquierdo.',
        '🛟 Kickback: a la izquierda del todo, un resorte devuelve tu bola al juego mientras KICK esté encendido. Después del lanzamiento, la luz RESCATE salva tu bola unos segundos.',
        '⚠️ Sacudir ayuda, pero si te pasas: TILT, y pierdes la bola.'
      ]
    }
  };
  FH.mitGrund(T, { spinnerL: 'liane', farben: { orbit: '#c8ff9a', bonus: '#9aff6a' } });
  T.regeln.alleLichter = T.lichter.map(function (L) { return L.id; });
  FH.oberdeck(T, { titel: 'Roca del Nido', auf: 'a la Roca del Nido', name: 'ROCA DEL NIDO', farbe: '#b8f58a', sym: '🥚', kasten: [122, 690, 236, 866], grube: [430, 700], lochName: 'Ámbar' });
  FH.tisch(T);
})(window.FlipperHalle = window.FlipperHalle || {});
/* Flipper-Halle – Tisch 8: 🎪 Jahrmarkt (eigener Tisch: Riesenrad-Haus mit Ticket-Zielen, 4 Karussell-Bumper „Autoscooter“,
   Losbude mit Kugel-Sperre, Enten-Schießbude, Riesenrutsche und Achterbahn-Drahtrampe, Walzer-Musik). */
(function (FH) {
  'use strict';
  var TAU = Math.PI * 2, M = FH.malen;
  var KX = 436;   // Mitte vom Riesenrad-Haus

  function lichterkette(x, x0, y0, x1, y1, durch, n, farben) {
    for (var i = 0; i <= n; i++) {
      var t = i / n, px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * durch;
      var f = farben[i % farben.length];
      x.fillStyle = f; x.globalAlpha = 0.25; x.beginPath(); x.arc(px, py, 7, 0, TAU); x.fill();
      x.globalAlpha = 0.9; x.beginPath(); x.arc(px, py, 2.6, 0, TAU); x.fill();
    }
    x.globalAlpha = 1;
  }

  // ───────── Spielfeld-Kunst (flach) ─────────
  function kunst(x, T, K) {
    var i, r = K.rng(3131);
    x.fillStyle = K.verlauf(x, 0, 0, 0, 1200, [[0, '#1a0a2a'], [0.5, '#2a0a36'], [1, '#12061e']]);
    x.fillRect(-40, -40, 700, 1300);
    // Strahlen wie ein Zirkuszelt
    for (i = 0; i < 24; i++) {
      var a0 = Math.PI + i * Math.PI / 24, a1 = a0 + Math.PI / 24;
      x.fillStyle = i % 2 ? 'rgba(200,40,90,0.16)' : 'rgba(255,210,90,0.07)';
      x.beginPath(); x.moveTo(300, 1150); x.lineTo(300 + Math.cos(a0) * 1400, 1150 + Math.sin(a0) * 1400); x.lineTo(300 + Math.cos(a1) * 1400, 1150 + Math.sin(a1) * 1400); x.closePath(); x.fill();
    }
    // Lichterketten
    var bunt = ['#ffe066', '#ff5a9a', '#5ad8ff', '#9aff6a'];
    lichterkette(x, 80, 420, 300, 430, 40, 14, bunt);
    lichterkette(x, 90, 760, 480, 760, 50, 22, bunt);
    lichterkette(x, 300, 620, 470, 560, 30, 10, bunt);
    // Konfetti
    for (i = 0; i < 160; i++) { x.fillStyle = bunt[i % 4]; x.globalAlpha = 0.25 + r() * 0.35; x.save(); x.translate(r() * 600, r() * 1100); x.rotate(r() * 3); x.fillRect(-3, -1.5, 6, 3); x.restore(); }
    x.globalAlpha = 1;
    // Eintrittskarten
    [[150, 880, -0.3], [430, 900, 0.25], [300, 640, 0.1]].forEach(function (k) {
      x.save(); x.translate(k[0], k[1]); x.rotate(k[2]); x.globalAlpha = 0.3;
      x.fillStyle = '#ffd23a'; x.fillRect(-26, -13, 52, 26);
      x.fillStyle = '#2a0a36'; x.beginPath(); x.arc(-26, 0, 6, 0, TAU); x.arc(26, 0, 6, 0, TAU); x.fill();
      x.restore();
    });
    x.globalAlpha = 1;
    M.gaenge(x, 'rgba(255,90,154,0.4)', 'rgba(255,224,102,0.3)');
    // Losbude: Glitzern um das Loch
    K.nebel(x, 165, 480, 44, 38, 0.55, '#ff5a9a'); K.nebel(x, 165, 480, 20, 18, 0.6, '#ffe066');
    // Kassen-Kanal im Haus
    x.save(); K.pfad(x, [[KX - 30, 380], [KX - 26, 300], [KX, 288], [KX + 26, 300], [KX + 30, 380]]); x.clip();
    x.fillStyle = '#1a0a24'; x.fillRect(KX - 40, 280, 80, 110);
    K.nebel(x, KX, 322, 34, 40, 0.8, '#ffe066');
    x.restore();
    x.fillStyle = '#3a1030';
    K.pfad(x, [[372, 380], [372, 262], [KX, 206], [500, 262], [500, 380], [KX + 30, 380], [KX + 26, 300], [KX, 288], [KX - 26, 300], [KX - 30, 380]]); x.fill();
    M.schuerze(x, K, '#3a0a24', '#12040c', '#ff5a9a');
  }

  function kunst2(x, T, K) {
    var o = { rand: 'rgba(0,0,0,0.85)', randB: 3 };
    K.text(x, 'TOBOGÁN', 106, 674, 10, '#ffb0d0', o);
    K.text(x, 'CASETA', 165, 528, 10, '#ffe066', o);
    K.text(x, 'NORIA', KX, 444, 10, '#ffe066', o);
    K.text(x, 'MONTAÑA RUSA', 328, 616, 9, '#e8ecf2', o);
    K.text(x, 'PATOS', 520, 690, 8, '#9ae8ff', { w: -90, rand: 'rgba(0,0,0,0.8)', randB: 3 });
    K.text(x, 'CARRUSEL', 42, 520, 9, '#ffb0d0', { w: -90, rand: 'rgba(0,0,0,0.7)', randB: 3 });
    M.titel(x, K, 'LA FERIA', 'Noria · Montaña Rusa · Fuegos Artificiales', '#ffe0f0', '#3a0a24', '#ff5a9a', '🎪');
  }

  // ───────── 3D-Deko: Riesenrad auf dem Haus, Losbuden-Zelt ─────────
  function deko3d(x, B) {
    var cam = B.cam, i;
    B.block(x, [[372, 262], [KX, 206], [500, 262], [500, 300], [372, 300]], 28, 6, '#8a2a5a', '#d84a8a', 'rgba(0,0,0,0.5)');
    var WY = 246, WZ = 74, WR = 50;
    // Punkt auf dem Rad – die Rad-Ebene ist zur Kamera gekippt, damit es rund aussieht
    var wp = function (w, rr, dz) { return cam.P(KX + Math.cos(w) * rr, WY - Math.sin(w) * rr * 0.75, WZ + Math.sin(w) * rr * 0.66 + (dz || 0)); };
    // Stützen
    x.strokeStyle = '#d8dce6'; x.lineWidth = 3; x.lineCap = 'round';
    [[KX - 34, 34], [KX + 34, 34]].forEach(function (s) { var a = cam.P(s[0], WY + 22, s[1]), b = cam.P(KX, WY, WZ); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); });
    // Rad
    var hub = cam.P(KX, WY, WZ), n = 8, rand = [];
    for (i = 0; i <= 36; i++) rand.push(wp(i * TAU / 36, WR));
    x.strokeStyle = '#ffd0e8'; x.lineWidth = 2.4 * hub[2];
    x.beginPath(); rand.forEach(function (p, k) { if (k) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.stroke();
    x.lineWidth = 1.2 * hub[2]; x.strokeStyle = 'rgba(255,208,232,0.7)';
    var bunt = ['#ffe066', '#ff5a9a', '#5ad8ff', '#9aff6a'];
    for (i = 0; i < n; i++) {
      var wi = i * TAU / n + 0.2, p = wp(wi, WR);
      x.beginPath(); x.moveTo(hub[0], hub[1]); x.lineTo(p[0], p[1]); x.stroke();
      var g = wp(wi, WR, -7);
      x.fillStyle = bunt[i % 4]; x.fillRect(g[0] - 5 * g[2], g[1] - 3 * g[2], 10 * g[2], 7 * g[2]);
      x.fillStyle = 'rgba(255,255,255,0.8)'; x.beginPath(); x.arc(p[0], p[1], 2 * p[2], 0, TAU); x.fill();
    }
    x.fillStyle = '#ffe066'; x.beginPath(); x.arc(hub[0], hub[1], 4 * hub[2], 0, TAU); x.fill();
    // Losbuden-Zelt hinter dem Sperr-Loch
    B.block(x, [[134, 440], [166, 440], [166, 452], [134, 452]], 0, 18, '#c82a5a', '#ff7aa8', 'rgba(0,0,0,0.5)');
    var d0 = cam.P(132, 446, 18), d1 = cam.P(168, 446, 18), sp = cam.P(150, 446, 34);
    x.fillStyle = '#ffe066'; x.beginPath(); x.moveTo(d0[0], d0[1]); x.lineTo(sp[0], sp[1]); x.lineTo(d1[0], d1[1]); x.closePath(); x.fill();
    x.fillStyle = '#ff3a7a'; x.beginPath(); x.moveTo(d0[0], d0[1]); x.lineTo(sp[0], sp[1]); x.lineTo((d0[0] + d1[0]) / 2, d0[1]); x.closePath(); x.fill();
  }

  function karussell(x, m, lit) {
    var cx = m[0], cy = m[1], rx = m[2], ry = m[3], i, n = 10;
    for (i = 0; i < n; i++) {
      var a0 = i * TAU / n, a1 = a0 + TAU / n;
      x.fillStyle = i % 2 ? 'rgba(230,40,90,0.75)' : 'rgba(255,255,255,0.75)';
      x.beginPath(); x.moveTo(cx, cy); x.ellipse(cx, cy, rx * 0.9, ry * 0.9, 0, a0, a1); x.closePath(); x.fill();
    }
    x.fillStyle = lit > 0.05 ? 'rgba(255,240,140,' + (0.7 + 0.3 * lit).toFixed(2) + ')' : '#d8a82a';
    x.beginPath(); x.ellipse(cx, cy, rx * 0.26, ry * 0.26, 0, 0, TAU); x.fill();
  }

  // ───────── Lichter ─────────
  var lichter = [
    { id: 'pfRampeL', x: 119, y: 648, form: 'pfeil', g: 13, farbe: '#ff5a9a' },
    { id: 'pfLos', x: 182, y: 552, form: 'pfeil', g: 12, farbe: '#ffe066', w: -20 },
    { id: 'pfRad', x: KX, y: 420, form: 'pfeil', g: 12, farbe: '#ffe066' },
    { id: 'pfRampeR', x: 328, y: 590, form: 'pfeil', g: 13, farbe: '#e8ecf2' },
    { id: 'pfEnten', x: 500, y: 600, form: 'pfeil', g: 11, farbe: '#5ad8ff', w: 72 },
    { id: 'lFeuerwerk', x: 284, y: 700, form: 'stern', g: 22, farbe: '#ffe066', sym: '🎆', ts: 16 },
    { id: 'lJackpot', x: 284, y: 778, form: 'rechteck', g: 32, g2: 10, farbe: '#ffd23a', text: 'JACKPOT', ts: 10 },
    { id: 'lL1', x: 244, y: 192, form: 'kreis', g: 9, farbe: '#ff5a9a', sym: '🎈', ts: 10 },
    { id: 'lL2', x: 292, y: 192, form: 'kreis', g: 9, farbe: '#ff5a9a', sym: '🎈', ts: 10 },
    { id: 'lL3', x: 340, y: 192, form: 'kreis', g: 9, farbe: '#ff5a9a', sym: '🎈', ts: 10 },
    { id: 'lT1', x: KX - 19, y: 398, form: 'rechteck', g: 8, g2: 5, farbe: '#5ad8ff' },
    { id: 'lT2', x: KX, y: 398, form: 'rechteck', g: 8, g2: 5, farbe: '#5ad8ff' },
    { id: 'lT3', x: KX + 19, y: 398, form: 'rechteck', g: 8, g2: 5, farbe: '#5ad8ff' },
    { id: 'lO1', x: 200, y: 458, form: 'raute', g: 7, farbe: '#ffe066' },
    { id: 'lO2', x: 206, y: 480, form: 'raute', g: 7, farbe: '#ffe066' },
    { id: 'lO3', x: 200, y: 502, form: 'raute', g: 7, farbe: '#ffe066' },
    { id: 'lE1', x: 514, y: 556, form: 'kreis', g: 9, farbe: '#5ad8ff', sym: '🦆', ts: 10 },
    { id: 'lE2', x: 514, y: 598, form: 'kreis', g: 9, farbe: '#5ad8ff', sym: '🦆', ts: 10 },
    { id: 'lE3', x: 514, y: 640, form: 'kreis', g: 9, farbe: '#5ad8ff', sym: '🦆', ts: 10 }
  ];
  var MS = ['🚗', '🎠', '🛝', '🎢', '🐭', '🎟️'];
  for (var mi = 0; mi < 6; mi++) {
    var wk = (200 + mi * 28) * Math.PI / 180;
    lichter.push({ id: 'lM' + (mi + 1), x: Math.round(284 + 95 * Math.cos(wk)), y: Math.round(700 + 95 * Math.sin(wk)), form: 'kreis', g: 12, farbe: '#ff5a9a', sym: MS[mi], ts: 12 });
  }

  var T = {
    id: 'jahrmarkt', name: 'La Feria', emoji: '🎪',
    text: '¡Feria con noria! Derriba los patos, mete 3 bolas en la caseta de rifas y llega la Locura de Feria con fuegos artificiales.',
    farben: {
      gehaeuse: '#140a1c', randSeite: '#4a1030', randOben: '#ff5a9a', leit: '#5a2a4a', leitOben: '#ffd0e8',
      schleuder: '#c82a5a', schleuderRand: '#ffe066', pfosten: '#c9ced6', flipper: '#fff4e0', flipperGummi: '#e8326a',
      bumperKappe: '#ffffff', bumperKoerper: '#3a1030', bumperLicht: '#ffe066'
    },
    waende: [
      // Riesenrad-Haus mit Kassen-Kanal (spitzes Dach – nichts bleibt liegen)
      { art: 'leit', d: 8, h: 30, p: [[KX - 30, 380], [372, 380], [372, 262], [KX, 206], [500, 262], [500, 380], [KX + 30, 380]] },
      { art: 'leit', d: 8, h: 30, p: [[KX - 30, 380], [KX - 26, 300], [KX, 288], [KX + 26, 300], [KX + 30, 380]] },
      { art: 'leit', d: 6, h: 22, p: [[220, 120], [220, 168]] },
      { art: 'leit', d: 6, h: 22, p: [[268, 120], [268, 168]] },
      { art: 'leit', d: 6, h: 22, p: [[316, 120], [316, 168]] },
      { art: 'leit', d: 6, h: 22, p: [[364, 120], [364, 168]] }
    ],
    pfosten: [
      { x: KX - 30, y: 380, r: 6 }, { x: KX + 30, y: 380, r: 6 }, { x: 372, y: 380, r: 6 }, { x: 500, y: 380, r: 6 },
      { x: 220, y: 120, r: 4, mat: 'metall' }, { x: 268, y: 120, r: 4, mat: 'metall' }, { x: 316, y: 120, r: 4, mat: 'metall' }, { x: 364, y: 120, r: 4, mat: 'metall' }
    ],
    bumper: [
      { id: 'k1', x: 200, y: 250, r: 25, kick: 1350 },
      { id: 'k2', x: 290, y: 240, r: 25, kick: 1350 },
      { id: 'k3', x: 245, y: 330, r: 25, kick: 1350 },
      { id: 'k4', x: 162, y: 344, r: 23, kick: 1300 }
    ],
    ziele: [
      { id: 'd1', a: [538, 540], b: [538, 572], art: 'steh', bank: 'enten', farbe: '#e8c23a' },
      { id: 'd2', a: [538, 582], b: [538, 614], art: 'steh', bank: 'enten', farbe: '#e8c23a' },
      { id: 'd3', a: [538, 624], b: [538, 656], art: 'steh', bank: 'enten', farbe: '#e8c23a' },
      { id: 't1', a: [KX - 29, 362], b: [KX - 10, 362], art: 'fall', bank: 'tickets', farbe: '#2aa8d8' },
      { id: 't2', a: [KX - 10, 362], b: [KX + 10, 362], art: 'fall', bank: 'tickets', farbe: '#2aa8d8' },
      { id: 't3', a: [KX + 10, 362], b: [KX + 29, 362], art: 'fall', bank: 'tickets', farbe: '#2aa8d8' }
    ],
    schalter: [
      { id: 'bahn1', a: [230, 148], b: [258, 148], sicht: true },
      { id: 'bahn2', a: [278, 148], b: [306, 148], sicht: true },
      { id: 'bahn3', a: [326, 148], b: [354, 148], sicht: true }
    ],
    rampen: [
      { id: 'rutsche', art: 'plastik', farbe: '#ff5a9a', b: 44, ein: [[88, 620], [150, 620]],
        p: [[119, 620, 0], [118, 580, 12], [117, 520, 28], [116, 460, 38], [117, 400, 45], [120, 340, 50], [124, 292, 52], [128, 254, 48], [134, 226, 36], [142, 208, 20], [152, 200, 8], [164, 198, 0]] },
      { id: 'achterbahn', art: 'draht', farbe: '#e8ecf2', b: 32, ein: [[300, 560], [356, 560]],
        p: [[328, 560, 0], [329, 520, 14], [331, 460, 30], [334, 400, 42], [338, 340, 52], [345, 280, 58], [360, 230, 62], [390, 195, 64], [430, 180, 64], [470, 185, 63], [505, 205, 61], [526, 245, 58], [532, 300, 55], [530, 380, 50], [524, 480, 42], [516, 580, 32], [506, 680, 20], [496, 760, 10], [488, 815, 3], [484, 838, 1], [482, 850, 0]] }
    ],
    loecher: [
      { id: 'losbude', x: 165, y: 480, r: 16, vmax: 1500, aus: [60, 700], rein: [-0.5, -0.85] },
      { id: 'kasse', x: KX, y: 322, r: 17, vmax: 2000, aus: [-160, 900] }
    ],
    lichter: lichter,
    blitzer: [
      { id: 'blitzL', x: 42, y: 78, farbe: '#ff5a9a' },
      { id: 'blitzR', x: 566, y: 78, farbe: '#5ad8ff' },
      { id: 'blitzM', x: 305, y: -12, farbe: '#ffe066' }
    ],
    rampenBlitz: { rutsche: 'blitzL', achterbahn: 'blitzR' },
    kunst: kunst, kunst2: kunst2, deko3d: deko3d,
    bumperDeko: function (x, m, lit) { karussell(x, m, lit); },
    musik: {
      bpm: 168, teil: 1, spuren: [
        { inst: 'bass', vol: 0.28, len: 0.9, muster: 'C2 . . G1 . . C2 . . G1 . . F1 . . C2 . . G1 . . C2 . .' },
        { inst: 'orgel', vol: 0.04, len: 0.5, muster: '. E4 E4 . D4 D4 . E4 E4 . D4 D4 . F4 F4 . E4 E4 . D4 D4 . E4 E4' },
        { inst: 'glocke', vol: 0.035, muster: 'G5 . E5 C5 . E5 G5 . . A5 G5 F5 E5 . . D5 . . G5 . E5 C5 . .' },
        { inst: 'kick', vol: 0.18, muster: 'x . . x . .' },
        { inst: 'snare', vol: 0.06, muster: '. . . . . x' },
        { inst: 'hihat', vol: 0.04, muster: '. x x . x x' }
      ]
    },
    regeln: {
      kugeln: 3, retter: 10,
      bumper: { wert: 1000, super: 50, superWert: 5000, name: 'AUTOS DE CHOQUE' },
      schleuder: { wert: 110 }, spinner: { wert: 300 },
      rollover: { ausL: 5000, ausR: 5000, einL: 1000, einR: 1000 },
      bahnen: { schalter: ['bahn1', 'bahn2', 'bahn3'], lichter: ['lL1', 'lL2', 'lL3'], skill: 250000, skillPlus: 100000, wert: 3000, name: 'GLOBOS' },
      schuesse: {
        rampeL: { ev: 'rampe', id: 'rutsche', pfeil: 'pfRampeL', rampe: true, wert: 25000 },
        rampeR: { ev: 'rampe', id: 'achterbahn', pfeil: 'pfRampeR', rampe: true, wert: 25000 },
        orbit: { ev: 'schalter', id: 'orbitL', dir: -1, pfeil: 'pfOrbit', wert: 20000 },
        los: { ev: 'loch', id: 'losbude', pfeil: 'pfLos', wert: 10000 },
        rad: { ev: 'loch', id: 'kasse', pfeil: 'pfRad', wert: 15000, finale: false },
        enten: { ev: 'ziel', bank: 'enten', pfeil: 'pfEnten' }
      },
      kombo: { schuesse: ['rampeL', 'rampeR', 'orbit'], wert: 50000, fenster: 4 },
      stehBank: { bank: 'enten', wert: 5000, fertigWert: 25000, fertig: 'sperre', name: 'PATOS', lichter: ['lE1', 'lE2', 'lE3'] },
      fallBank: { bank: 'tickets', wert: 7500, fertigWert: 25000, lichter: ['lT1', 'lT2', 'lT3'] },
      sperre: { loch: 'losbude', anzahl: 3, lichter: ['lO1', 'lO2', 'lO3'] },
      modusLoch: 'kasse',
      multiball: { name: 'LOCURA DE FERIA', ansage: '¡Locura de feria! ¡Multiball!', kugeln: 3, wert: 1000000, plus: 250000,
        jackpot: ['rampeL', 'rampeR', 'orbit'], superSchuss: 'rad', superNach: 3, superWert: 5000000, retter: 15 },
      modi: [
        { id: 'scooter', name: 'AUTOS DE CHOQUE', titel: '🚗 Autos de Choque', kurz: 'CHOQUE', text: '¡Pum! ¡15 golpes a los autos de choque!', ansage: '¡Autos de choque! ¡Pum!', zaehlt: 'bumper', ziel: 15, wert: 25000, dauer: 60, farbe: '#ff5a9a' },
        { id: 'karussell', name: 'CARRUSEL', titel: '🎠 Carrusel', kurz: 'CARRUSEL', text: 'Gira el carrusel del pasillo izquierdo: ¡30 vueltas!', ansage: '¡Carrusel! ¡Hazlo girar!', zaehlt: 'spinner', ziel: 30, wert: 15000, dauer: 60, farbe: '#ffe066' },
        { id: 'rutsche', name: 'TOBOGÁN GIGANTE', titel: '🛝 Tobogán Gigante', kurz: 'TOBOGÁN', text: 'Arriba y abajo: ¡3 veces el tobogán, a la izquierda!', ansage: '¡Tobogán gigante! ¡Rampa izquierda!', schuesse: ['rampeL'], ziel: 3, wert: 200000, dauer: 60, farbe: '#ffb0d0' },
        { id: 'achter', name: 'MONTAÑA RUSA', titel: '🎢 Montaña Rusa', kurz: 'MONTAÑA', text: 'Agárrate fuerte: ¡3 veces la montaña rusa del centro!', ansage: '¡Montaña rusa! ¡Rampa central!', schuesse: ['rampeR'], ziel: 3, wert: 200000, dauer: 60, farbe: '#e8ecf2' },
        { id: 'maus', name: 'RATÓN LOCO', titel: '🐭 Ratón Loco', kurz: 'RATÓN', text: 'Zigzag: alterna tobogán y montaña rusa, 3 veces.', ansage: '¡Ratón loco! ¡Alterna las rampas!', folge: ['rampeL', 'rampeR'], ziel: 3, wert: 200000, dauer: 60, farbe: '#9aff6a' },
        { id: 'buden', name: 'CASETAS DE FERIA', titel: '🎟️ Casetas de Feria', kurz: 'CASETAS', text: 'Dale una vez a cada flecha que parpadea: ambas rampas, pasillo izquierdo, caseta de rifas, patos.', ansage: '¡Casetas de feria! ¡Dale a todas las flechas!', jeEinmal: ['rampeL', 'rampeR', 'orbit', 'los', 'enten'], wert: 120000, dauer: 75, farbe: '#5ad8ff' }
      ],
      finale: { name: 'FUEGOS ARTIFICIALES', kurz: 'FUEGO', text: '¡A TODAS LAS FLECHAS!', ansage: '¡Grandes fuegos artificiales!', wert: 2000000, kugeln: 4, retter: 20, licht: 'lFeuerwerk' },
      extra: { nach: 10, schuss: 'orbit', licht: 'lExtra', text: 'EN EL PASILLO IZQUIERDO' },
      kickback: { licht: 'lKick' },
      bonusLichter: ['lX2', 'lX3', 'lX4', 'lX5'],
      modusLichter: ['lM1', 'lM2', 'lM3', 'lM4', 'lM5', 'lM6'],
      jackpotLicht: 'lJackpot', retterLicht: 'lNochmal', modusFarbe: '#ff5a9a',
      bonus: [
        { name: 'AUTOS DE CHOQUE', z: 'bumper', wert: 500 },
        { name: 'RAMPAS', z: 'rampen', wert: 10000 },
        { name: 'CARRUSEL', z: 'spins', wert: 100 },
        { name: 'COMBOS', z: 'kombos', wert: 25000 },
        { name: 'ATRACCIONES', z: 'modi', wert: 100000 }
      ],
      texte: {
        start: '¡Bienvenidos a la feria!',
        sperreName: 'CASETA', sperreAuf: 'CASETA ABIERTA', sperreAuf2: 'TIRA A LA CASETA', sperreAnsage: '¡La caseta de rifas está abierta!',
        kugelGesperrt: 'BOLETO GANADOR', sperreSag: 'Boleto ganador',
        modusAuf: 'BOLETOS COMPRADOS', modusAuf2: '¡A LA NORIA!', modusAnsage: '¡Boletos comprados! ¡A la noria!',
        finaleAuf: 'FUEGOS LISTOS', finaleAuf2: '¡A LA NORIA!', finaleAnsage: '¡Los fuegos artificiales están listos! ¡A la noria!',
        superWo: '¡EN LA NORIA!',
        finaleWeg: 'Los fuegos artificiales están listos: tira a la taquilla bajo la noria (arriba a la derecha) y tendrás 4 bolas.',
        modusWeg2: 'Boletos comprados: ¡tira a la taquilla bajo la noria (arriba a la derecha)!',
        modusWeg: 'Derriba las 3 dianas azules de boleto frente a la taquilla de la noria (arriba a la derecha).',
        sperreWeg2: 'La caseta de rifas está abierta: ¡tira dentro, a la izquierda!',
        sperreWeg: 'Dale a los 3 patos de la derecha y se abrirá la caseta de rifas.',
        extraWeg: 'La bola extra te espera: ¡tira al pasillo izquierdo (carrusel)!',
        bahnenWeg: 'Enciende los 3 globos de arriba (pasa por los carriles)',
        komboWeg: 'acierta rampas y pasillo izquierdo uno tras otro'
      },
      hilfe: [
        '🎪 ¡Bienvenidos a la feria! Objetivo: hacer todos los puntos que puedas; tienes 3 bolas.',
        '🎈 Arriba: pasa por los 3 carriles de globos y sube tu bonus (hasta ×5). Cada toque de flipper mueve las luces. Al lanzar, un carril parpadea rápido: si entras justo en ese, ¡te llevas el tiro maestro!',
        '🚗 Los 4 bumpers del carrusel son autos de choque: cada golpe da puntos. Después de 50 golpes valen cinco veces más.',
        '🦆 Dale a los 3 patos de la derecha y se abre la caseta de rifas (izquierda). 3 boletos ganadores = LOCURA DE FERIA: ¡multiball con 3 bolas! Jackpots en ambas rampas y en el pasillo izquierdo, y luego el súper jackpot en la noria.',
        '🎡 Derriba las 3 dianas azules de boleto frente a la noria y tira a la taquilla: empieza una atracción – Autos de Choque, Carrusel, Tobogán Gigante, Montaña Rusa, Ratón Loco o Casetas de Feria.',
        '🎆 ¿Completaste las 6 atracciones? Entonces te esperan en la noria los FUEGOS ARTIFICIALES: 4 bolas, y cada flecha de color da muchísimos puntos.',
        '🔁 Combo: acierta rampas y pasillo izquierdo uno tras otro. ⭐ Después de 10 rampas se enciende la bola extra en el pasillo izquierdo.',
        '🛟 Kickback: a la izquierda del todo, un resorte devuelve tu bola al juego mientras KICK esté encendido. Después del lanzamiento, la luz RESCATE salva tu bola unos segundos.',
        '⚠️ Sacudir ayuda, pero si te pasas: TILT, y pierdes la bola.'
      ]
    }
  };
  FH.mitGrund(T, { spinnerL: 'karussell', farben: { orbit: '#ffb0d0', bonus: '#ffe066' } });
  T.regeln.alleLichter = T.lichter.map(function (L) { return L.id; });
  FH.oberdeck(T, { titel: 'Caseta de Tiro', auf: 'a la Caseta de Tiro', name: 'CASETA DE TIRO', farbe: '#ff9ed8', sym: '🎯', kasten: [140, 656, 252, 828], grube: [430, 700], lochName: 'Premio Gordo' });
  FH.tisch(T);
})(window.FlipperHalle = window.FlipperHalle || {});
/* Flipper-Halle – Tisch 9: 🐉 Drachenburg (eigener Tisch: Burg in der Mitte mit Türmen und Burgtor hinter dem Fallgitter,
   Drache auf dem Dach, 4 Schild-Bumper links und rechts, Verlies mit Kugel-Sperre, Drachenflug-Rampe und Turmtreppe). */
(function (FH) {
  'use strict';
  var TAU = Math.PI * 2, M = FH.malen;
  var BX = 300;   // Mitte der Burg

  function mauer(x, x0, y0, x1, y1, h, farbe) {   // Ziegel-Muster
    x.strokeStyle = farbe; x.lineWidth = 1.2;
    for (var y = y0, r = 0; y < y1; y += h, r++) {
      x.beginPath(); x.moveTo(x0, y); x.lineTo(x1, y); x.stroke();
      for (var xx = x0 + (r % 2) * h; xx < x1; xx += h * 2) { x.beginPath(); x.moveTo(xx, y); x.lineTo(xx, y + h); x.stroke(); }
    }
  }

  // ───────── Spielfeld-Kunst (flach) ─────────
  function kunst(x, T, K) {
    var i, r = K.rng(9191);
    x.fillStyle = K.verlauf(x, 0, 0, 0, 1200, [[0, '#0a0c1a'], [0.45, '#141a2e'], [0.8, '#1a1a26'], [1, '#0a0a10']]);
    x.fillRect(-40, -40, 700, 1300);
    // Mond und Sterne
    K.nebel(x, 470, 140, 90, 90, 0.35, '#c8d0ff');
    x.fillStyle = '#e8ecff'; x.beginPath(); x.arc(478, 150, 30, 0, TAU); x.fill();
    x.fillStyle = '#141a2e'; x.beginPath(); x.arc(492, 142, 26, 0, TAU); x.fill();
    for (i = 0; i < 120; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.2 + r() * 0.5).toFixed(2) + ')'; x.fillRect(r() * 600, r() * 520, 1.6, 1.6); }
    // Burghof-Pflaster unten
    mauer(x, 60, 620, 540, 1110, 22, 'rgba(160,160,190,0.09)');
    // Drache als Schatten übers Feld
    x.save(); x.globalAlpha = 0.2; x.fillStyle = '#c82a2a';
    x.beginPath(); x.moveTo(284, 760); x.quadraticCurveTo(150, 640, 70, 700); x.quadraticCurveTo(140, 700, 170, 760); x.quadraticCurveTo(120, 760, 110, 800);
    x.quadraticCurveTo(200, 790, 284, 820); x.quadraticCurveTo(368, 790, 458, 800); x.quadraticCurveTo(448, 760, 398, 760); x.quadraticCurveTo(428, 700, 498, 700);
    x.quadraticCurveTo(418, 640, 284, 760); x.closePath(); x.fill();
    x.restore();
    // Fackel-Schein
    [[120, 600], [460, 600], [200, 900], [370, 900]].forEach(function (p) { K.nebel(x, p[0], p[1], 40, 40, 0.3, '#ff8a2a'); });
    // Banner
    [[90, 760, '#a81a1a'], [480, 760, '#1a3aa8']].forEach(function (b) {
      x.fillStyle = b[2]; x.globalAlpha = 0.55; x.beginPath(); x.moveTo(b[0] - 14, b[1] - 40); x.lineTo(b[0] + 14, b[1] - 40); x.lineTo(b[0] + 14, b[1] + 20); x.lineTo(b[0], b[1] + 8); x.lineTo(b[0] - 14, b[1] + 20); x.closePath(); x.fill();
      x.globalAlpha = 1;
    });
    M.gaenge(x, 'rgba(255,138,42,0.4)', 'rgba(160,170,255,0.3)');
    // Verlies: Gitter
    x.fillStyle = '#0a0a10'; x.beginPath(); x.arc(165, 480, 26, 0, TAU); x.fill();
    K.nebel(x, 165, 480, 30, 26, 0.4, '#ff5a1a');
    // Burg-Innenhof und Tor-Kanal
    x.fillStyle = '#2a2a38';
    K.pfad(x, [[250, 380], [250, 262], [312, 188], [350, 262], [350, 380], [BX + 30, 380], [BX + 26, 300], [BX, 288], [BX - 26, 300], [BX - 30, 380]]); x.fill();
    mauer(x, 250, 200, 350, 380, 12, 'rgba(0,0,0,0.25)');
    x.save(); K.pfad(x, [[BX - 30, 380], [BX - 26, 300], [BX, 288], [BX + 26, 300], [BX + 30, 380]]); x.clip();
    x.fillStyle = '#120a08'; x.fillRect(BX - 40, 280, 80, 110);
    K.nebel(x, BX, 322, 34, 40, 0.8, '#ff7a1a');
    x.restore();
    M.schuerze(x, K, '#1a1a2a', '#08080e', '#ff7a1a');
  }

  function kunst2(x, T, K) {
    var o = { rand: 'rgba(0,0,0,0.85)', randB: 3 };
    K.text(x, 'VUELO DEL DRAGÓN', 104, 674, 8, '#ffb07a', o);
    K.text(x, 'MAZMORRA', 165, 528, 10, '#ffb07a', o);
    K.text(x, 'PORTÓN', BX, 444, 10, '#ffe0a0', o);
    K.text(x, 'ESCALERA', 428, 652, 9, '#c8d0ff', o);
    K.text(x, 'CABALLEROS', 520, 690, 8, '#c8d0ff', { w: -90, rand: 'rgba(0,0,0,0.8)', randB: 3 });
    K.text(x, 'CADENA', 42, 520, 9, '#ffb07a', { w: -90, rand: 'rgba(0,0,0,0.7)', randB: 3 });
    M.titel(x, K, 'CASTILLO DRAGÓN', 'Portón · Escalera de la Torre · Rey Dragón', '#ffe0a0', '#2a0a06', '#ff7a1a', '🐉');
  }

  // ───────── 3D-Deko: Türme, Dachfläche, Drache, Tor-Bogen ─────────
  function deko3d(x, B) {
    var cam = B.cam;
    B.block(x, [[250, 262], [312, 188], [350, 262], [350, 290], [250, 290]], 28, 6, '#4a4a5a', '#6a6a7e', 'rgba(0,0,0,0.5)');
    // Türme mit Kegeldach und Fahne
    [[250, 268, '#a81a1a'], [350, 268, '#1a3aa8']].forEach(function (t) {
      B.walze(x, t[0], t[1], 0, 58, 12, '#5a5a6a', '#7a7a8e');
      var a = cam.P(t[0] - 15, t[1], 58), b = cam.P(t[0] + 15, t[1], 58), s = cam.P(t[0], t[1], 88);
      x.fillStyle = '#8a1a1a'; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(s[0], s[1]); x.lineTo(b[0], b[1]); x.closePath(); x.fill();
      x.fillStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.moveTo((a[0] + b[0]) / 2, a[1]); x.lineTo(s[0], s[1]); x.lineTo(b[0], b[1]); x.closePath(); x.fill();
      var f0 = cam.P(t[0], t[1], 100), f1 = cam.P(t[0] + 16, t[1], 96), f2 = cam.P(t[0], t[1], 92);
      x.strokeStyle = '#ccc'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(s[0], s[1]); x.lineTo(f0[0], f0[1]); x.stroke();
      x.fillStyle = t[2]; x.beginPath(); x.moveTo(f0[0], f0[1]); x.lineTo(f1[0], f1[1]); x.lineTo(f2[0], f2[1]); x.closePath(); x.fill();
      var fe = cam.P(t[0], t[1] + 13, 40);
      x.fillStyle = '#ffd36b'; x.beginPath(); x.ellipse(fe[0], fe[1], 2.6 * fe[2], 4 * fe[2], 0, 0, TAU); x.fill();
    });
    // Tor-Bogen über dem Kanal (hochgezogenes Fallgitter)
    var g0 = cam.P(BX - 30, 384, 30), g1 = cam.P(BX + 30, 384, 30), gt = cam.P(BX, 384, 46);
    x.strokeStyle = '#7a7a8e'; x.lineWidth = 6 * g0[2]; x.lineCap = 'round';
    x.beginPath(); x.moveTo(g0[0], g0[1]); x.quadraticCurveTo(gt[0], gt[1] - 8 * gt[2], g1[0], g1[1]); x.stroke();
    x.strokeStyle = '#3a3a44'; x.lineWidth = 1.6 * g0[2];
    for (var i = -2; i <= 2; i++) { var p0 = cam.P(BX + i * 10, 384, 34), p1 = cam.P(BX + i * 10, 384, 44 - Math.abs(i) * 3); x.beginPath(); x.moveTo(p0[0], p0[1]); x.lineTo(p1[0], p1[1]); x.stroke(); }
    // Drache auf dem Dach
    var D = function (px, py, pz) { return cam.P(px, py, pz); };
    var fl = [D(BX - 4, 236, 52), D(BX - 52, 206, 104), D(BX - 30, 232, 72), D(BX - 44, 238, 80)];
    var fr = [D(BX + 4, 236, 52), D(BX + 52, 206, 104), D(BX + 30, 232, 72), D(BX + 44, 238, 80)];
    [fl, fr].forEach(function (f) {
      x.fillStyle = 'rgba(176,40,40,0.85)';
      x.beginPath(); x.moveTo(f[0][0], f[0][1]); x.lineTo(f[1][0], f[1][1]); x.quadraticCurveTo(f[3][0], f[3][1], f[2][0], f[2][1]); x.closePath(); x.fill();
      x.strokeStyle = '#5a0a0a'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(f[0][0], f[0][1]); x.lineTo(f[1][0], f[1][1]); x.stroke();
    });
    var k0 = D(BX, 246, 40), k1 = D(BX + 2, 234, 64), k2 = D(BX + 10, 226, 80), kk = D(BX + 18, 228, 84), sn = D(BX + 30, 232, 82);
    x.strokeStyle = '#8a1a1a'; x.lineWidth = 9 * k1[2]; x.lineCap = 'round';
    x.beginPath(); x.moveTo(k0[0], k0[1]); x.quadraticCurveTo(k1[0], k1[1], k2[0], k2[1]); x.stroke();
    x.fillStyle = '#9a2020'; x.beginPath(); x.ellipse(kk[0], kk[1], 10 * kk[2], 6 * kk[2], 0.15, 0, TAU); x.fill();
    x.beginPath(); x.moveTo(kk[0] + 4 * kk[2], kk[1] - 3 * kk[2]); x.lineTo(sn[0], sn[1]); x.lineTo(kk[0] + 4 * kk[2], kk[1] + 4 * kk[2]); x.closePath(); x.fill();
    x.strokeStyle = '#e8d8b0'; x.lineWidth = 1.8;
    x.beginPath(); x.moveTo(kk[0] - 4 * kk[2], kk[1] - 4 * kk[2]); x.lineTo(kk[0] - 10 * kk[2], kk[1] - 12 * kk[2]); x.moveTo(kk[0], kk[1] - 5 * kk[2]); x.lineTo(kk[0] - 3 * kk[2], kk[1] - 14 * kk[2]); x.stroke();
    var au = x.createRadialGradient(kk[0] + 2 * kk[2], kk[1] - 1, 0, kk[0] + 2 * kk[2], kk[1] - 1, 5 * kk[2]);
    au.addColorStop(0, '#fff6a0'); au.addColorStop(1, 'rgba(255,200,0,0)');
    x.fillStyle = au; x.beginPath(); x.arc(kk[0] + 2 * kk[2], kk[1] - 1, 5 * kk[2], 0, TAU); x.fill();
    var fe2 = x.createRadialGradient(sn[0] + 8, sn[1], 0, sn[0] + 8, sn[1], 16 * kk[2]);
    fe2.addColorStop(0, 'rgba(255,240,140,0.9)'); fe2.addColorStop(0.5, 'rgba(255,120,20,0.6)'); fe2.addColorStop(1, 'rgba(255,60,0,0)');
    x.fillStyle = fe2; x.beginPath(); x.arc(sn[0] + 8, sn[1], 16 * kk[2], 0, TAU); x.fill();
  }

  function schild(x, m, lit) {
    var cx = m[0], cy = m[1], rx = m[2], ry = m[3];
    x.fillStyle = lit > 0.05 ? 'rgba(255,150,40,' + (0.6 + 0.4 * lit).toFixed(2) + ')' : 'rgba(150,30,30,0.85)';
    x.beginPath(); x.moveTo(cx - rx * 0.55, cy - ry * 0.55); x.lineTo(cx + rx * 0.55, cy - ry * 0.55); x.lineTo(cx + rx * 0.5, cy + ry * 0.1);
    x.quadraticCurveTo(cx + rx * 0.3, cy + ry * 0.55, cx, cy + ry * 0.7); x.quadraticCurveTo(cx - rx * 0.3, cy + ry * 0.55, cx - rx * 0.5, cy + ry * 0.1); x.closePath(); x.fill();
    x.strokeStyle = '#ffd36b'; x.lineWidth = Math.max(1.2, rx * 0.08);
    x.stroke();
    x.beginPath(); x.moveTo(cx, cy - ry * 0.45); x.lineTo(cx, cy + ry * 0.5); x.moveTo(cx - rx * 0.38, cy - ry * 0.12); x.lineTo(cx + rx * 0.38, cy - ry * 0.12); x.stroke();
  }

  // ───────── Lichter ─────────
  var lichter = [
    { id: 'pfRampeL', x: 119, y: 648, form: 'pfeil', g: 13, farbe: '#ff7a1a' },
    { id: 'pfVerlies', x: 182, y: 552, form: 'pfeil', g: 12, farbe: '#ffb07a', w: -20 },
    { id: 'pfTor', x: BX, y: 420, form: 'pfeil', g: 12, farbe: '#ffe0a0' },
    { id: 'pfRampeR', x: 428, y: 626, form: 'pfeil', g: 13, farbe: '#c8d0ff' },
    { id: 'pfRitter', x: 500, y: 586, form: 'pfeil', g: 11, farbe: '#c8d0ff', w: 72 },
    { id: 'lKoenig', x: 284, y: 700, form: 'stern', g: 22, farbe: '#ffd23a', sym: '👑', ts: 16 },
    { id: 'lJackpot', x: 284, y: 778, form: 'rechteck', g: 32, g2: 10, farbe: '#ffd23a', text: 'JACKPOT', ts: 10 },
    { id: 'lF1', x: 244, y: 132, form: 'kreis', g: 9, farbe: '#ff7a1a', sym: '🔥', ts: 10 },
    { id: 'lF2', x: 292, y: 132, form: 'kreis', g: 9, farbe: '#ff7a1a', sym: '🔥', ts: 10 },
    { id: 'lF3', x: 340, y: 132, form: 'kreis', g: 9, farbe: '#ff7a1a', sym: '🔥', ts: 10 },
    { id: 'lG1', x: BX - 19, y: 398, form: 'rechteck', g: 8, g2: 5, farbe: '#ffe0a0' },
    { id: 'lG2', x: BX, y: 398, form: 'rechteck', g: 8, g2: 5, farbe: '#ffe0a0' },
    { id: 'lG3', x: BX + 19, y: 398, form: 'rechteck', g: 8, g2: 5, farbe: '#ffe0a0' },
    { id: 'lV1', x: 200, y: 458, form: 'raute', g: 7, farbe: '#ff7a1a' },
    { id: 'lV2', x: 206, y: 480, form: 'raute', g: 7, farbe: '#ff7a1a' },
    { id: 'lV3', x: 200, y: 502, form: 'raute', g: 7, farbe: '#ff7a1a' },
    { id: 'lR1', x: 514, y: 556, form: 'kreis', g: 9, farbe: '#c8d0ff', sym: '🛡️', ts: 10 },
    { id: 'lR2', x: 514, y: 598, form: 'kreis', g: 9, farbe: '#c8d0ff', sym: '🛡️', ts: 10 },
    { id: 'lR3', x: 514, y: 640, form: 'kreis', g: 9, farbe: '#c8d0ff', sym: '🛡️', ts: 10 }
  ];
  var MS = ['🔥', '⛓️', '🐉', '🏰', '🛡️', '💎'];
  for (var mi = 0; mi < 6; mi++) {
    var wk = (200 + mi * 28) * Math.PI / 180;
    lichter.push({ id: 'lM' + (mi + 1), x: Math.round(284 + 95 * Math.cos(wk)), y: Math.round(700 + 95 * Math.sin(wk)), form: 'kreis', g: 12, farbe: '#ff7a1a', sym: MS[mi], ts: 12 });
  }

  var T = {
    id: 'drachenburg', name: 'Castillo del Dragón', emoji: '🐉',
    text: '¡Un dragón vigila el castillo! Vence a los caballeros, encierra 3 bolas en la mazmorra: ¡empieza el Asalto al Castillo!',
    farben: {
      gehaeuse: '#0c0c14', randSeite: '#2a2a3a', randOben: '#8a8aa8', leit: '#4a4a5a', leitOben: '#c8c8d8',
      schleuder: '#6a1a1a', schleuderRand: '#ffb040', pfosten: '#c9ced6', flipper: '#f0e8d8', flipperGummi: '#a81a1a',
      bumperKappe: '#8a9ab0', bumperKoerper: '#22222e', bumperLicht: '#ff7a1a'
    },
    waende: [
      // Burg mit Tor-Kanal (spitzes Dach)
      { art: 'leit', d: 8, h: 30, p: [[BX - 30, 380], [250, 380], [250, 262], [312, 188], [350, 262], [350, 380], [BX + 30, 380]] },
      { art: 'leit', d: 8, h: 30, p: [[BX - 30, 380], [BX - 26, 300], [BX, 288], [BX + 26, 300], [BX + 30, 380]] },
      { art: 'leit', d: 6, h: 22, p: [[220, 120], [220, 168]] },
      { art: 'leit', d: 6, h: 22, p: [[268, 120], [268, 168]] },
      { art: 'leit', d: 6, h: 22, p: [[316, 120], [316, 168]] },
      { art: 'leit', d: 6, h: 22, p: [[364, 120], [364, 168]] }
    ],
    pfosten: [
      { x: BX - 30, y: 380, r: 6 }, { x: BX + 30, y: 380, r: 6 }, { x: 250, y: 380, r: 6 }, { x: 350, y: 380, r: 6 },
      { x: 220, y: 120, r: 4, mat: 'metall' }, { x: 268, y: 120, r: 4, mat: 'metall' }, { x: 316, y: 120, r: 4, mat: 'metall' }, { x: 364, y: 120, r: 4, mat: 'metall' }
    ],
    bumper: [
      { id: 'k1', x: 186, y: 250, r: 25, kick: 1350 },
      { id: 'k2', x: 204, y: 336, r: 25, kick: 1350 },
      { id: 'k3', x: 414, y: 250, r: 25, kick: 1350 },
      { id: 'k4', x: 396, y: 336, r: 25, kick: 1350 }
    ],
    ziele: [
      { id: 'r1', a: [538, 540], b: [538, 572], art: 'steh', bank: 'ritter', farbe: '#9aa8d8' },
      { id: 'r2', a: [538, 582], b: [538, 614], art: 'steh', bank: 'ritter', farbe: '#9aa8d8' },
      { id: 'r3', a: [538, 624], b: [538, 656], art: 'steh', bank: 'ritter', farbe: '#9aa8d8' },
      { id: 'g1', a: [BX - 29, 362], b: [BX - 10, 362], art: 'fall', bank: 'gitter', farbe: '#c8a050' },
      { id: 'g2', a: [BX - 10, 362], b: [BX + 10, 362], art: 'fall', bank: 'gitter', farbe: '#c8a050' },
      { id: 'g3', a: [BX + 10, 362], b: [BX + 29, 362], art: 'fall', bank: 'gitter', farbe: '#c8a050' }
    ],
    schalter: [
      { id: 'bahn1', a: [230, 148], b: [258, 148], sicht: true },
      { id: 'bahn2', a: [278, 148], b: [306, 148], sicht: true },
      { id: 'bahn3', a: [326, 148], b: [354, 148], sicht: true }
    ],
    rampen: [
      { id: 'drachenflug', art: 'plastik', farbe: '#d84a2a', b: 44, ein: [[88, 620], [150, 620]],
        p: [[119, 620, 0], [118, 580, 12], [117, 520, 28], [116, 460, 38], [117, 400, 45], [120, 340, 50], [124, 292, 52], [128, 254, 48], [134, 226, 36], [142, 208, 20], [152, 200, 8], [164, 198, 0]] },
      { id: 'turmtreppe', art: 'draht', farbe: '#c8d0ff', b: 32, ein: [[400, 600], [456, 600]],
        p: [[428, 600, 0], [430, 560, 12], [434, 500, 28], [442, 440, 40], [456, 380, 48], [472, 326, 54], [488, 282, 57], [504, 250, 58], [522, 258, 57], [532, 300, 55], [532, 380, 50], [526, 480, 42], [516, 580, 32], [506, 680, 20], [496, 760, 10], [488, 815, 3], [484, 838, 1], [482, 850, 0]] }
    ],
    loecher: [
      { id: 'verlies', x: 165, y: 480, r: 16, vmax: 1500, aus: [60, 700], rein: [-0.5, -0.85] },
      { id: 'burgtor', x: BX, y: 322, r: 17, vmax: 2000, aus: [-160, 900] }
    ],
    lichter: lichter,
    blitzer: [
      { id: 'blitzL', x: 42, y: 78, farbe: '#ff7a1a' },
      { id: 'blitzR', x: 566, y: 78, farbe: '#c8d0ff' },
      { id: 'blitzM', x: 305, y: -12, farbe: '#ff3a1a' }
    ],
    rampenBlitz: { drachenflug: 'blitzL', turmtreppe: 'blitzR' },
    kunst: kunst, kunst2: kunst2, deko3d: deko3d,
    bumperDeko: function (x, m, lit) { schild(x, m, lit); },
    musik: {
      bpm: 100, teil: 2, spuren: [
        { inst: 'bass', vol: 0.3, len: 1.1, muster: 'A1 . A1 . A1 . G1 . F1 . F1 . F1 . E1 . A1 . A1 . C2 . D2 . E2 . E2 . E1 .' },
        { inst: 'orgel', vol: 0.05, len: 3, muster: 'A3 . . . C4 . . . F3 . . . E3 . . . A3 . . . C4 . . . D4 . . . E4 . . .' },
        { inst: 'quadrat', vol: 0.04, len: 0.8, muster: 'E5 . . A4 C5 . B4 . A4 . . . G4 . . . F4 . . A4 C5 . D5 . E5 . . . . . . .' },
        { inst: 'kick', vol: 0.24, muster: 'x . . . x . . x x . . . x . . .' },
        { inst: 'snare', vol: 0.1, muster: '. . . . x . . . . . . . x . . x' },
        { inst: 'hihat', vol: 0.05, muster: '. . x . . . x . . . x . . . x .' }
      ]
    },
    regeln: {
      kugeln: 3, retter: 10,
      bumper: { wert: 1000, super: 50, superWert: 5000, name: 'ESCUDO' },
      schleuder: { wert: 110 }, spinner: { wert: 300 },
      rollover: { ausL: 5000, ausR: 5000, einL: 1000, einR: 1000 },
      bahnen: { schalter: ['bahn1', 'bahn2', 'bahn3'], lichter: ['lF1', 'lF2', 'lF3'], skill: 250000, skillPlus: 100000, wert: 3000, name: 'ANTORCHAS' },
      schuesse: {
        rampeL: { ev: 'rampe', id: 'drachenflug', pfeil: 'pfRampeL', rampe: true, wert: 25000 },
        rampeR: { ev: 'rampe', id: 'turmtreppe', pfeil: 'pfRampeR', rampe: true, wert: 25000 },
        orbit: { ev: 'schalter', id: 'orbitL', dir: -1, pfeil: 'pfOrbit', wert: 20000 },
        verlies: { ev: 'loch', id: 'verlies', pfeil: 'pfVerlies', wert: 10000 },
        tor: { ev: 'loch', id: 'burgtor', pfeil: 'pfTor', wert: 15000, finale: false },
        ritter: { ev: 'ziel', bank: 'ritter', pfeil: 'pfRitter' }
      },
      kombo: { schuesse: ['rampeL', 'rampeR', 'orbit'], wert: 50000, fenster: 4 },
      stehBank: { bank: 'ritter', wert: 5000, fertigWert: 25000, fertig: 'sperre', name: 'CABALLEROS', lichter: ['lR1', 'lR2', 'lR3'] },
      fallBank: { bank: 'gitter', wert: 7500, fertigWert: 25000, lichter: ['lG1', 'lG2', 'lG3'] },
      sperre: { loch: 'verlies', anzahl: 3, lichter: ['lV1', 'lV2', 'lV3'] },
      modusLoch: 'burgtor',
      multiball: { name: 'ASALTO AL CASTILLO', ansage: '¡Asalto al castillo! ¡Multiball!', kugeln: 3, wert: 1000000, plus: 250000,
        jackpot: ['rampeL', 'rampeR', 'orbit'], superSchuss: 'tor', superNach: 3, superWert: 5000000, retter: 15 },
      modi: [
        { id: 'feuer', name: 'FUEGO DE DRAGÓN', titel: '🔥 Fuego de Dragón', kurz: 'FUEGO', text: 'Arriba los escudos: ¡15 golpes a los bumpers!', ansage: '¡Fuego de dragón! ¡Arriba los escudos!', zaehlt: 'bumper', ziel: 15, wert: 25000, dauer: 60, farbe: '#ff7a1a' },
        { id: 'kette', name: 'PUENTE LEVADIZO', titel: '⛓️ Puente Levadizo', kurz: 'PUENTE', text: 'Sube el puente levadizo: la cadena del pasillo izquierdo, ¡30 vueltas!', ansage: '¡El puente levadizo! ¡Gira la cadena!', zaehlt: 'spinner', ziel: 30, wert: 15000, dauer: 60, farbe: '#c8c8d8' },
        { id: 'flug', name: 'VUELO DEL DRAGÓN', titel: '🐉 Vuelo del Dragón', kurz: 'VUELO', text: 'Vuela con el dragón: ¡3 veces la rampa izquierda!', ansage: '¡Vuelo del dragón! ¡Rampa izquierda!', schuesse: ['rampeL'], ziel: 3, wert: 200000, dauer: 60, farbe: '#d84a2a' },
        { id: 'turm', name: 'ESCALERA', titel: '🏰 Escalera de la Torre', kurz: 'TORRE', text: 'Sube a la torre: ¡3 veces la escalera de alambre derecha!', ansage: '¡Escalera de la torre! ¡Rampa derecha!', schuesse: ['rampeR'], ziel: 3, wert: 200000, dauer: 60, farbe: '#c8d0ff' },
        { id: 'turnier', name: 'TORNEO DE CABALLEROS', titel: '🛡️ Torneo de Caballeros', kurz: 'TORNEO', text: 'Lanza a la izquierda, lanza a la derecha: alterna las dos rampas, 3 veces.', ansage: '¡Torneo de caballeros! ¡Alterna las rampas!', folge: ['rampeL', 'rampeR'], ziel: 3, wert: 200000, dauer: 60, farbe: '#ffd36b' },
        { id: 'schatz', name: 'CÁMARA DEL TESORO', titel: '💎 Cámara del Tesoro', kurz: 'TESORO', text: 'Dale una vez a cada flecha que parpadea: ambas rampas, pasillo izquierdo, mazmorra, caballeros.', ansage: '¡La cámara del tesoro! ¡Dale a todas las flechas!', jeEinmal: ['rampeL', 'rampeR', 'orbit', 'verlies', 'ritter'], wert: 120000, dauer: 75, farbe: '#7ad8ff' }
      ],
      finale: { name: 'REY DRAGÓN', kurz: 'REY', text: '¡A TODAS LAS FLECHAS!', ansage: '¡El Rey Dragón despierta!', wert: 2000000, kugeln: 4, retter: 20, licht: 'lKoenig' },
      extra: { nach: 10, schuss: 'orbit', licht: 'lExtra', text: 'EN EL PASILLO IZQUIERDO' },
      kickback: { licht: 'lKick' },
      bonusLichter: ['lX2', 'lX3', 'lX4', 'lX5'],
      modusLichter: ['lM1', 'lM2', 'lM3', 'lM4', 'lM5', 'lM6'],
      jackpotLicht: 'lJackpot', retterLicht: 'lNochmal', modusFarbe: '#ff7a1a',
      bonus: [
        { name: 'ESCUDOS', z: 'bumper', wert: 500 },
        { name: 'RAMPAS', z: 'rampen', wert: 10000 },
        { name: 'CADENA', z: 'spins', wert: 100 },
        { name: 'COMBOS', z: 'kombos', wert: 25000 },
        { name: 'HAZAÑAS', z: 'modi', wert: 100000 }
      ],
      texte: {
        start: '¡Bienvenidos al Castillo del Dragón!',
        sperreName: 'MAZMORRA', sperreAuf: 'MAZMORRA ABIERTA', sperreAuf2: 'TIRA A LA MAZMORRA', sperreAnsage: '¡La mazmorra está abierta!',
        kugelGesperrt: 'BOLA EN LA MAZMORRA', sperreSag: 'Bola en la mazmorra',
        modusAuf: 'PORTÓN ABIERTO', modusAuf2: '¡TIRA AL PORTÓN!', modusAnsage: '¡El portón del castillo está abierto!',
        finaleAuf: 'EL DRAGÓN DESPIERTA', finaleAuf2: '¡TIRA AL PORTÓN!', finaleAnsage: '¡El dragón despierta! ¡Al portón!',
        superWo: '¡EN EL PORTÓN!',
        finaleWeg: 'El dragón despierta: tira al portón del castillo (arriba en el centro) y llegará el Rey Dragón con 4 bolas.',
        modusWeg2: 'El portón está abierto: ¡tira al centro del castillo!',
        modusWeg: 'Derriba las 3 dianas doradas del rastrillo frente al portón (arriba en el centro).',
        sperreWeg2: 'La mazmorra está abierta: ¡tira dentro, a la izquierda!',
        sperreWeg: 'Dale a los 3 caballeros de la derecha y se abrirá la mazmorra.',
        extraWeg: 'La bola extra te espera: ¡tira al pasillo izquierdo (cadena)!',
        bahnenWeg: 'Enciende las 3 antorchas de arriba (pasa por los carriles)',
        komboWeg: 'acierta rampas y pasillo izquierdo uno tras otro'
      },
      hilfe: [
        '🐉 ¡Bienvenidos al Castillo del Dragón! Objetivo: hacer todos los puntos que puedas; tienes 3 bolas.',
        '🔥 Arriba: pasa por los 3 carriles de antorchas y sube tu bonus (hasta ×5). Cada toque de flipper mueve las luces. Al lanzar, un carril parpadea rápido: si entras justo en ese, ¡te llevas el tiro maestro!',
        '🛡️ Los 4 escudos a la izquierda y derecha del castillo son bumpers: cada golpe da puntos. Después de 50 golpes valen cinco veces más.',
        '⚔️ Dale a los 3 caballeros de la derecha y se abre la mazmorra (izquierda). 3 bolas en la mazmorra = ASALTO AL CASTILLO: ¡multiball con 3 bolas! Jackpots en ambas rampas y en el pasillo izquierdo, y luego el súper jackpot en el portón.',
        '🏰 Derriba las 3 dianas doradas del rastrillo frente al portón y tira dentro: empieza una hazaña – Fuego de Dragón, Puente Levadizo, Vuelo del Dragón, Escalera de la Torre, Torneo de Caballeros o Cámara del Tesoro.',
        '👑 ¿Lograste las 6 hazañas? Entonces te espera en el portón el REY DRAGÓN: 4 bolas, y cada flecha de color da muchísimos puntos.',
        '🔁 Combo: acierta rampas y pasillo izquierdo uno tras otro. ⭐ Después de 10 rampas se enciende la bola extra en el pasillo izquierdo.',
        '🛟 Kickback: a la izquierda del todo, un resorte devuelve tu bola al juego mientras KICK esté encendido. Después del lanzamiento, la luz RESCATE salva tu bola unos segundos.',
        '⚠️ Sacudir ayuda, pero si te pasas: TILT, y pierdes la bola.'
      ]
    }
  };
  FH.mitGrund(T, { spinnerL: 'kette', farben: { orbit: '#ffb07a', bonus: '#ffd23a' } });
  T.regeln.alleLichter = T.lichter.map(function (L) { return L.id; });
  FH.oberdeck(T, { titel: 'Almenas', auf: 'a las Almenas', name: 'ALMENAS', farbe: '#ffb38a', sym: '🔥', kasten: [140, 656, 252, 828], grube: [430, 700], lochName: 'Tesoro del Dragón' });
  FH.tisch(T);
})(window.FlipperHalle = window.FlipperHalle || {});
/* Flipper-Halle – Tisch 10: 🌊 Tiefsee (eigener Tisch: U-Boot mit Tauchkammer hinter 3 Luken-Zielen, Quallen-Bumper,
   Muschel mit Kugel-Sperre, Perlen-Ziele, dritter Flipper rechts, Strömungs-Rampe und Tauchrohr aus Draht). */
(function (FH) {
  'use strict';
  var TAU = Math.PI * 2, M = FH.malen;
  var KX = 176;   // Mitte vom U-Boot (links oben)

  function seegras(x, cx, cy, h, w, farbe) {
    x.strokeStyle = farbe; x.lineWidth = 5; x.lineCap = 'round';
    x.beginPath(); x.moveTo(cx, cy);
    x.bezierCurveTo(cx + w, cy - h * 0.33, cx - w, cy - h * 0.66, cx + w * 0.5, cy - h); x.stroke();
  }
  function fisch(x, cx, cy, s, farbe, dreh) {
    x.save(); x.translate(cx, cy); x.scale(dreh ? -s : s, s); x.fillStyle = farbe;
    x.beginPath(); x.ellipse(0, 0, 14, 7, 0, 0, TAU); x.fill();
    x.beginPath(); x.moveTo(-12, 0); x.lineTo(-22, -7); x.lineTo(-22, 7); x.closePath(); x.fill();
    x.restore();
  }

  // ───────── Spielfeld-Kunst (flach) ─────────
  function kunst(x, T, K) {
    var i, r = K.rng(7373);
    x.fillStyle = K.verlauf(x, 0, 0, 0, 1200, [[0, '#06263e'], [0.45, '#0a3a56'], [0.8, '#0a2a40'], [1, '#04121e']]);
    x.fillRect(-40, -40, 700, 1300);
    // Lichtstrahlen von oben
    for (i = 0; i < 6; i++) {
      var sx = 60 + i * 95;
      x.fillStyle = 'rgba(160,230,255,0.06)';
      x.beginPath(); x.moveTo(sx, -20); x.lineTo(sx + 40, -20); x.lineTo(sx + 140, 900); x.lineTo(sx + 60, 900); x.closePath(); x.fill();
    }
    // Wal-Silhouette
    x.fillStyle = 'rgba(0,10,20,0.35)';
    x.beginPath(); x.moveTo(140, 700); x.quadraticCurveTo(300, 600, 460, 690); x.quadraticCurveTo(500, 700, 520, 660); x.lineTo(530, 720); x.quadraticCurveTo(500, 720, 470, 730); x.quadraticCurveTo(300, 800, 140, 700); x.fill();
    // Fische
    for (i = 0; i < 14; i++) fisch(x, 80 + r() * 440, 420 + r() * 480, 0.6 + r() * 0.5, 'rgba(255,' + (140 + r() * 100 | 0) + ',80,0.35)', r() < 0.5);
    // Blasen
    for (i = 0; i < 70; i++) { x.strokeStyle = 'rgba(200,240,255,' + (0.15 + r() * 0.3).toFixed(2) + ')'; x.lineWidth = 1.2; x.beginPath(); x.arc(r() * 600, r() * 1100, 2 + r() * 6, 0, TAU); x.stroke(); }
    // Sandgrund mit Seegras und Korallen
    x.fillStyle = 'rgba(200,170,110,0.35)';
    x.beginPath(); x.moveTo(-20, 990); x.quadraticCurveTo(200, 930, 300, 970); x.quadraticCurveTo(450, 1010, 620, 950); x.lineTo(620, 1240); x.lineTo(-20, 1240); x.closePath(); x.fill();
    for (i = 0; i < 14; i++) seegras(x, 70 + r() * 460, 1000 + r() * 80, 60 + r() * 60, 10 + r() * 14, 'rgba(40,160,90,' + (0.35 + r() * 0.3).toFixed(2) + ')');
    [[130, 1010, '#ff6a8a'], [440, 1000, '#ffa04a']].forEach(function (k) {
      x.strokeStyle = k[2]; x.globalAlpha = 0.5; x.lineWidth = 6; x.lineCap = 'round';
      for (var a = -2; a <= 2; a++) { x.beginPath(); x.moveTo(k[0], k[1]); x.quadraticCurveTo(k[0] + a * 10, k[1] - 30, k[0] + a * 16, k[1] - 50); x.stroke(); }
      x.globalAlpha = 1;
    });
    M.gaenge(x, 'rgba(122,255,224,0.35)', 'rgba(160,220,255,0.3)');
    // Muschel-Schimmer
    K.nebel(x, 505, 470, 34, 26, 0.5, '#ffe0f0');
    // U-Boot-Rumpf von oben: runde Schattierung, Plattennähte, Nieten, Bullaugen
    x.save(); K.pfad(x, [[112, 380], [112, 262], [KX, 206], [240, 262], [240, 380]]); x.clip();
    var hg = x.createLinearGradient(112, 0, 240, 0);
    hg.addColorStop(0, '#5a2006'); hg.addColorStop(0.28, '#e0882a'); hg.addColorStop(0.42, '#ffc464'); hg.addColorStop(0.7, '#c4581a'); hg.addColorStop(1, '#4a1a04');
    x.fillStyle = hg; x.fillRect(100, 196, 150, 196);
    x.strokeStyle = 'rgba(60,20,0,0.45)'; x.lineWidth = 1.5;
    for (var yy = 232; yy < 380; yy += 24) { x.beginPath(); x.moveTo(108, yy); x.lineTo(244, yy); x.stroke(); }
    x.fillStyle = 'rgba(60,20,0,0.6)';
    for (yy = 238; yy < 380; yy += 12) { [122, 230].forEach(function (nx) { x.beginPath(); x.arc(nx, yy, 1.7, 0, TAU); x.fill(); }); }
    [300, 334, 366].forEach(function (by) {
      [129, 223].forEach(function (bx) {
        x.fillStyle = '#3a2410'; x.beginPath(); x.arc(bx, by, 7, 0, TAU); x.fill();
        var bg = x.createRadialGradient(bx - 1, by - 1, 0, bx, by, 5);
        bg.addColorStop(0, '#fffbd0'); bg.addColorStop(1, '#ffb040');
        x.fillStyle = bg; x.beginPath(); x.arc(bx, by, 5, 0, TAU); x.fill();
      });
    });
    x.restore();
    x.save(); K.pfad(x, [[KX - 30, 380], [KX - 26, 300], [KX, 288], [KX + 26, 300], [KX + 30, 380]]); x.clip();
    x.fillStyle = '#04121e'; x.fillRect(KX - 40, 280, 80, 110);
    K.nebel(x, KX, 322, 30, 36, 0.7, '#7affe0');
    x.restore();
    M.schuerze(x, K, '#0a2a3a', '#020a10', '#7affe0');
  }

  function kunst2(x, T, K) {
    var o = { rand: 'rgba(0,0,0,0.85)', randB: 3 };
    K.text(x, 'CORRIENTE', 285, 616, 9, '#a8f0ff', o);
    K.text(x, 'TUBO DE BUCEO', 363, 640, 9, '#e0f4ff', o);
    K.text(x, 'CÁMARA DE BUCEO', KX, 444, 9, '#7affe0', o);
    K.text(x, 'OSTRA', 466, 418, 9, '#ffe0f0', o);
    K.text(x, 'PERLAS', 530, 640, 8, '#ffe0f0', { w: -90, rand: 'rgba(0,0,0,0.8)', randB: 3 });
    K.text(x, 'TURBINA', 42, 520, 9, '#a8f0ff', { w: -90, rand: 'rgba(0,0,0,0.7)', randB: 3 });
    M.titel(x, K, 'MAR PROFUNDO', 'Cámara de Buceo · Corriente · Atlántida', '#c8f8ff', '#042030', '#1ab8c8', '🌊');
  }

  // ───────── 3D-Deko: U-Boot mit Turm, Bullaugen, Periskop und Blasen ─────────
  function deko3d(x, B) {
    var cam = B.cam, i, w;
    // Turm (ovales Segel) mit Tiefenruder
    var turm = [];
    for (i = 0; i < 24; i++) { w = i * TAU / 24; turm.push([KX + Math.cos(w) * 17, 248 + Math.sin(w) * 25]); }
    B.block(x, [[KX - 36, 238], [KX + 36, 238], [KX + 32, 247], [KX - 32, 247]], 22, 4, '#9a4010', '#e8883a', 'rgba(60,20,0,0.6)');
    B.block(x, turm, 6, 32, '#c85a1a', '#f4a446', 'rgba(60,20,0,0.65)');
    // Luke oben auf dem Turm
    var lu = cam.P(KX, 254, 38);
    x.fillStyle = '#5a2a0a'; x.beginPath(); x.ellipse(lu[0], lu[1], 7 * lu[2], 5 * lu[2], 0, 0, TAU); x.fill();
    x.strokeStyle = '#ffd080'; x.lineWidth = 1.2; x.stroke();
    // Bullaugen vorn am Turm
    [-7, 7].forEach(function (dx) {
      var p = cam.P(KX + dx, 272, 26);
      x.fillStyle = '#3a2410'; x.beginPath(); x.arc(p[0], p[1], 4.6 * p[2], 0, TAU); x.fill();
      var g = x.createRadialGradient(p[0], p[1], 0, p[0], p[1], 3.4 * p[2]);
      g.addColorStop(0, '#fffbd0'); g.addColorStop(1, '#ffb040');
      x.fillStyle = g; x.beginPath(); x.arc(p[0], p[1], 3.4 * p[2], 0, TAU); x.fill();
    });
    // Periskop
    B.walze(x, KX + 5, 236, 38, 62, 2.6, '#9aa0a8', '#c8ced6');
    var p0 = cam.P(KX + 5, 236, 62), p1 = cam.P(KX + 5, 225, 62);
    x.strokeStyle = '#9aa0a8'; x.lineWidth = 5 * p0[2]; x.lineCap = 'round'; x.beginPath(); x.moveTo(p0[0], p0[1]); x.lineTo(p1[0], p1[1]); x.stroke();
    x.fillStyle = '#bff8ff'; x.beginPath(); x.arc(p1[0], p1[1], 2 * p1[2], 0, TAU); x.fill();
    // Blasen aus dem Periskop
    for (i = 0; i < 5; i++) {
      var b = cam.P(KX + 8 + (i % 2) * 6, 230 - i * 7, 70 + i * 9);
      x.strokeStyle = 'rgba(220,250,255,' + (0.75 - i * 0.12).toFixed(2) + ')'; x.lineWidth = 1.4;
      x.beginPath(); x.arc(b[0], b[1], (2 + i * 0.8) * b[2], 0, TAU); x.stroke();
    }
    // Muschel hinter dem Sperr-Loch – zur Kamera gekippt, damit sie aufrecht steht
    var mx = 505, my = 452, mr = 21, mu = [];
    for (i = 0; i <= 14; i++) { w = Math.PI + i * Math.PI / 14; mu.push(cam.P(mx + Math.cos(w) * mr, my + Math.sin(w) * mr * 0.55, 3 - Math.sin(w) * mr * 0.8)); }
    var m0 = cam.P(mx, my, 3);
    var gm = x.createRadialGradient(m0[0], m0[1], 2, m0[0], m0[1], mr * 1.5 * m0[2]);
    gm.addColorStop(0, '#fff4f8'); gm.addColorStop(0.6, '#f6b8cc'); gm.addColorStop(1, '#d87898');
    x.fillStyle = gm; x.beginPath(); x.moveTo(m0[0], m0[1]); mu.forEach(function (q) { x.lineTo(q[0], q[1]); }); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(150,60,90,0.75)'; x.lineWidth = 1.3;
    for (i = 1; i < 14; i += 2) { x.beginPath(); x.moveTo(m0[0], m0[1]); x.lineTo(mu[i][0], mu[i][1]); x.stroke(); }
    x.beginPath(); mu.forEach(function (q, k) { if (k) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.stroke();
    var pe = cam.P(mx, my - 3, 9), pg = x.createRadialGradient(pe[0] - 1.5, pe[1] - 1.5, 0, pe[0], pe[1], 5 * pe[2]);
    pg.addColorStop(0, '#ffffff'); pg.addColorStop(0.7, '#f4e8f0'); pg.addColorStop(1, '#c8b0c0');
    x.fillStyle = pg; x.beginPath(); x.arc(pe[0], pe[1], 5 * pe[2], 0, TAU); x.fill();
  }

  function qualle(x, m, lit) {
    var cx = m[0], cy = m[1], rx = m[2], ry = m[3], i;
    x.fillStyle = lit > 0.05 ? 'rgba(200,170,255,' + (0.6 + 0.4 * lit).toFixed(2) + ')' : 'rgba(170,140,230,0.55)';
    x.beginPath(); x.ellipse(cx, cy - ry * 0.1, rx * 0.7, ry * 0.55, 0, Math.PI, TAU); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(230,210,255,0.8)'; x.lineWidth = Math.max(1, rx * 0.06);
    for (i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(cx + i * rx * 0.25, cy - ry * 0.1); x.quadraticCurveTo(cx + i * rx * 0.3 + rx * 0.1, cy + ry * 0.3, cx + i * rx * 0.25, cy + ry * 0.6); x.stroke(); }
  }

  // ───────── Lichter ─────────
  var lichter = [
    { id: 'pfRampeL', x: 285, y: 590, form: 'pfeil', g: 13, farbe: '#7affe0' },
    { id: 'pfRampeR', x: 363, y: 590, form: 'pfeil', g: 13, farbe: '#e0f4ff' },
    { id: 'pfKammer', x: KX, y: 420, form: 'pfeil', g: 12, farbe: '#7affe0' },
    { id: 'pfMuschel', x: 484, y: 516, form: 'pfeil', g: 12, farbe: '#ffc8e0', w: 12 },
    { id: 'pfPerlen', x: 486, y: 566, form: 'pfeil', g: 11, farbe: '#ffe0f0', w: 80 },
    { id: 'lAtlantis', x: 284, y: 700, form: 'stern', g: 22, farbe: '#7affe0', sym: '🏛️', ts: 16 },
    { id: 'lJackpot', x: 284, y: 778, form: 'rechteck', g: 32, g2: 10, farbe: '#ffd23a', text: 'JACKPOT', ts: 10 },
    { id: 'lB1', x: 324, y: 194, form: 'kreis', g: 9, farbe: '#7affe0', sym: '🫧', ts: 10 },
    { id: 'lB2', x: 372, y: 194, form: 'kreis', g: 9, farbe: '#7affe0', sym: '🫧', ts: 10 },
    { id: 'lB3', x: 420, y: 194, form: 'kreis', g: 9, farbe: '#7affe0', sym: '🫧', ts: 10 },
    { id: 'lL1', x: KX - 19, y: 398, form: 'rechteck', g: 8, g2: 5, farbe: '#7affe0' },
    { id: 'lL2', x: KX, y: 398, form: 'rechteck', g: 8, g2: 5, farbe: '#7affe0' },
    { id: 'lL3', x: KX + 19, y: 398, form: 'rechteck', g: 8, g2: 5, farbe: '#7affe0' },
    { id: 'lH1', x: 466, y: 446, form: 'raute', g: 7, farbe: '#ffc8e0' },
    { id: 'lH2', x: 460, y: 468, form: 'raute', g: 7, farbe: '#ffc8e0' },
    { id: 'lH3', x: 466, y: 490, form: 'raute', g: 7, farbe: '#ffc8e0' },
    { id: 'lP1', x: 514, y: 516, form: 'kreis', g: 8, farbe: '#ffe0f0', sym: '⚪', ts: 9 },
    { id: 'lP2', x: 514, y: 560, form: 'kreis', g: 8, farbe: '#ffe0f0', sym: '⚪', ts: 9 },
    { id: 'lP3', x: 514, y: 604, form: 'kreis', g: 8, farbe: '#ffe0f0', sym: '⚪', ts: 9 }
  ];
  var MS = ['🪼', '🌀', '🐬', '🤿', '🦈', '🐚'];
  for (var mi = 0; mi < 6; mi++) {
    var wk = (200 + mi * 28) * Math.PI / 180;
    lichter.push({ id: 'lM' + (mi + 1), x: Math.round(284 + 95 * Math.cos(wk)), y: Math.round(700 + 95 * Math.sin(wk)), form: 'kreis', g: 12, farbe: '#7affe0', sym: MS[mi], ts: 12 });
  }

  var T = {
    id: 'tiefsee', name: 'Mar Profundo', emoji: '🌊',
    text: '¡A sumergirse con tercer flipper! Junta perlas, mete 3 bolas en la ostra y empieza el Canto de Ballenas. Abajo del todo te espera la Atlántida.',
    farben: {
      gehaeuse: '#04121e', randSeite: '#0a2a3a', randOben: '#3aa8c8', leit: '#1a4a5a', leitOben: '#a8e0f0',
      schleuder: '#0a5a6a', schleuderRand: '#7affe0', pfosten: '#c9ced6', flipper: '#f0fbff', flipperGummi: '#1ab8c8',
      bumperKappe: '#c8a8ff', bumperKoerper: '#1a2a4a', bumperLicht: '#7affe0'
    },
    waende: [
      // U-Boot mit Tauchkammer-Kanal (spitzer Bug oben)
      { art: 'leit', d: 8, h: 30, p: [[KX - 30, 380], [112, 380], [112, 262], [KX, 206], [240, 262], [240, 380], [KX + 30, 380]] },
      { art: 'leit', d: 8, h: 30, p: [[KX - 30, 380], [KX - 26, 300], [KX, 288], [KX + 26, 300], [KX + 30, 380]] },
      { art: 'leit', d: 6, h: 22, p: [[300, 122], [300, 170]] },
      { art: 'leit', d: 6, h: 22, p: [[348, 122], [348, 170]] },
      { art: 'leit', d: 6, h: 22, p: [[396, 122], [396, 170]] },
      { art: 'leit', d: 6, h: 22, p: [[444, 122], [444, 170]] },
      // dritter Flipper rechts: Leitblech darüber, Gummi-Schräge darunter
      { art: 'leit', d: 6, h: 24, p: [[546, 650], [526, 680]] },
      { art: 'gummi', d: 8, h: 16, p: [[546, 752], [520, 806]] }
    ],
    pfosten: [
      { x: KX - 30, y: 380, r: 6 }, { x: KX + 30, y: 380, r: 6 }, { x: 112, y: 380, r: 6 }, { x: 240, y: 380, r: 6 }, { x: 520, y: 806, r: 6 },
      { x: 300, y: 122, r: 4, mat: 'metall' }, { x: 348, y: 122, r: 4, mat: 'metall' }, { x: 396, y: 122, r: 4, mat: 'metall' }, { x: 444, y: 122, r: 4, mat: 'metall' }
    ],
    bumper: [
      { id: 'k1', x: 322, y: 250, r: 28, kick: 1350 },
      { id: 'k2', x: 412, y: 240, r: 28, kick: 1350 },
      { id: 'k3', x: 370, y: 326, r: 28, kick: 1350 }
    ],
    ziele: [
      { id: 'p1', a: [538, 500], b: [538, 532], art: 'steh', bank: 'perlen', farbe: '#f0d0e0' },
      { id: 'p2', a: [538, 544], b: [538, 576], art: 'steh', bank: 'perlen', farbe: '#f0d0e0' },
      { id: 'p3', a: [538, 588], b: [538, 620], art: 'steh', bank: 'perlen', farbe: '#f0d0e0' },
      { id: 'l1', a: [KX - 29, 362], b: [KX - 10, 362], art: 'fall', bank: 'luken', farbe: '#2ab8c8' },
      { id: 'l2', a: [KX - 10, 362], b: [KX + 10, 362], art: 'fall', bank: 'luken', farbe: '#2ab8c8' },
      { id: 'l3', a: [KX + 10, 362], b: [KX + 29, 362], art: 'fall', bank: 'luken', farbe: '#2ab8c8' }
    ],
    flipper: [
      { id: 'fo', seite: 'r', x: 522, y: 700, len: 62, r0: 11, r1: 6, ruhe: 152, hoch: 206 }
    ],
    schalter: [
      { id: 'bahn1', a: [310, 150], b: [338, 150], sicht: true },
      { id: 'bahn2', a: [358, 150], b: [386, 150], sicht: true },
      { id: 'bahn3', a: [406, 150], b: [434, 150], sicht: true }
    ],
    rampen: [
      { id: 'stroemung', art: 'plastik', farbe: '#2ac8d8', b: 44, ein: [[256, 560], [314, 560]],
        p: [[285, 560, 0], [286, 520, 14], [288, 460, 30], [290, 400, 42], [292, 340, 50], [290, 280, 56], [280, 232, 60], [258, 194, 62], [225, 174, 62], [190, 172, 61], [156, 182, 60], [126, 206, 58], [106, 246, 55], [96, 300, 51], [92, 380, 46], [90, 480, 38], [88, 600, 27], [86, 720, 15], [84, 800, 6], [83, 835, 1], [82, 850, 0]] },
      { id: 'tauchrohr', art: 'draht', farbe: '#d6eef8', b: 32, ein: [[332, 560], [394, 560]],
        p: [[363, 560, 0], [364, 520, 14], [366, 460, 28], [370, 400, 40], [376, 350, 48], [386, 300, 53], [402, 256, 56], [430, 232, 57], [465, 238, 55], [490, 268, 52], [502, 330, 48], [502, 430, 41], [497, 540, 32], [492, 660, 22], [488, 760, 10], [484, 830, 2], [482, 850, 0]] }
    ],
    loecher: [
      { id: 'muschel', x: 505, y: 470, r: 16, vmax: 1500, aus: [-240, 620], rein: [0.15, -1] },
      { id: 'kammer', x: KX, y: 322, r: 17, vmax: 2000, aus: [150, 900] }
    ],
    lichter: lichter,
    blitzer: [
      { id: 'blitzL', x: 42, y: 78, farbe: '#7affe0' },
      { id: 'blitzR', x: 566, y: 78, farbe: '#c8a8ff' },
      { id: 'blitzM', x: 305, y: -12, farbe: '#3aa8ff' }
    ],
    rampenBlitz: { stroemung: 'blitzL', tauchrohr: 'blitzR' },
    kunst: kunst, kunst2: kunst2, deko3d: deko3d,
    bumperDeko: function (x, m, lit) { qualle(x, m, lit); },
    musik: {
      bpm: 92, teil: 2, spuren: [
        { inst: 'bass', vol: 0.28, len: 2, muster: 'C2 . . . G1 . . . A1 . . . E1 . . . F1 . . . C2 . . . F1 . . . G1 . . .' },
        { inst: 'glocke', vol: 0.035, muster: 'C5 E5 G5 E5 B4 D5 G5 D5 A4 C5 E5 C5 G4 B4 E5 B4 F4 A4 C5 A4 E4 G4 C5 G4 F4 A4 C5 A4 G4 B4 D5 B4' },
        { inst: 'saege', vol: 0.03, len: 3.5, muster: 'C4 . . . B3 . . . A3 . . . G3 . . . F3 . . . E3 . . . F3 . . . G3 . . .' },
        { inst: 'kick', vol: 0.18, muster: 'x . . . . . . . x . . . . . . .' },
        { inst: 'snare', vol: 0.06, muster: '. . . . . . . . . . . . x . . .' },
        { inst: 'hihat', vol: 0.035, muster: '. . x . . . x . . . x . . . x .' }
      ]
    },
    regeln: {
      kugeln: 3, retter: 10,
      bumper: { wert: 1000, super: 50, superWert: 5000, name: 'MEDUSA' },
      schleuder: { wert: 110 }, spinner: { wert: 300 },
      rollover: { ausL: 5000, ausR: 5000, einL: 1000, einR: 1000 },
      bahnen: { schalter: ['bahn1', 'bahn2', 'bahn3'], lichter: ['lB1', 'lB2', 'lB3'], skill: 250000, skillPlus: 100000, wert: 3000, name: 'BURBUJAS' },
      schuesse: {
        rampeL: { ev: 'rampe', id: 'stroemung', pfeil: 'pfRampeL', rampe: true, wert: 25000 },
        rampeR: { ev: 'rampe', id: 'tauchrohr', pfeil: 'pfRampeR', rampe: true, wert: 25000 },
        orbit: { ev: 'schalter', id: 'orbitL', dir: -1, pfeil: 'pfOrbit', wert: 20000 },
        muschel: { ev: 'loch', id: 'muschel', pfeil: 'pfMuschel', wert: 10000 },
        kammer: { ev: 'loch', id: 'kammer', pfeil: 'pfKammer', wert: 15000, finale: false },
        perlen: { ev: 'ziel', bank: 'perlen', pfeil: 'pfPerlen' }
      },
      kombo: { schuesse: ['rampeL', 'rampeR', 'orbit'], wert: 50000, fenster: 4 },
      stehBank: { bank: 'perlen', wert: 5000, fertigWert: 25000, fertig: 'sperre', name: 'PERLAS', lichter: ['lP1', 'lP2', 'lP3'] },
      fallBank: { bank: 'luken', wert: 7500, fertigWert: 25000, lichter: ['lL1', 'lL2', 'lL3'] },
      sperre: { loch: 'muschel', anzahl: 3, lichter: ['lH1', 'lH2', 'lH3'] },
      modusLoch: 'kammer',
      multiball: { name: 'CANTO DE BALLENAS', ansage: '¡Canto de ballenas! ¡Multiball!', kugeln: 3, wert: 1000000, plus: 250000,
        jackpot: ['rampeL', 'rampeR', 'orbit'], superSchuss: 'kammer', superNach: 3, superWert: 5000000, retter: 15 },
      modi: [
        { id: 'quallen', name: 'BAILE DE MEDUSAS', titel: '🪼 Baile de Medusas', kurz: 'MEDUSAS', text: 'Las medusas bailan: ¡15 golpes a los bumpers!', ansage: '¡Baile de medusas! ¡Dale a las medusas!', zaehlt: 'bumper', ziel: 15, wert: 25000, dauer: 60, farbe: '#c8a8ff' },
        { id: 'turbine', name: 'TURBINA', titel: '🌀 Turbina', kurz: 'TURBINA', text: 'A toda máquina: la turbina del pasillo izquierdo, ¡30 vueltas!', ansage: '¡Turbina! ¡A toda potencia!', zaehlt: 'spinner', ziel: 30, wert: 15000, dauer: 60, farbe: '#7affe0' },
        { id: 'delfin', name: 'SALTO DEL DELFÍN', titel: '🐬 Salto del Delfín', kurz: 'DELFÍN', text: 'Salta con los delfines: ¡3 veces la corriente del centro!', ansage: '¡Salto del delfín! ¡Rampa central!', schuesse: ['rampeL'], ziel: 3, wert: 200000, dauer: 60, farbe: '#2ac8d8' },
        { id: 'tauchen', name: 'INMERSIÓN', titel: '🤿 Inmersión', kurz: 'BUCEO', text: 'Hacia el fondo: ¡3 veces el tubo de buceo, a la derecha!', ansage: '¡Inmersión! ¡Rampa derecha!', schuesse: ['rampeR'], ziel: 3, wert: 200000, dauer: 60, farbe: '#e0f4ff' },
        { id: 'hai', name: 'ALERTA TIBURÓN', titel: '🦈 Alerta Tiburón', kurz: 'TIBURÓN', text: 'Escapa rápido: alterna corriente y tubo de buceo, 3 veces.', ansage: '¡Alerta tiburón! ¡Alterna las rampas!', folge: ['rampeL', 'rampeR'], ziel: 3, wert: 200000, dauer: 60, farbe: '#9ab0c8' },
        { id: 'perlen', name: 'CAZA DE PERLAS', titel: '🐚 Caza de Perlas', kurz: 'PERLAS', text: 'Dale una vez a cada flecha que parpadea: ambas rampas, pasillo izquierdo, ostra, perlas.', ansage: '¡Caza de perlas! ¡Dale a todas las flechas!', jeEinmal: ['rampeL', 'rampeR', 'orbit', 'muschel', 'perlen'], wert: 120000, dauer: 75, farbe: '#ffe0f0' }
      ],
      finale: { name: 'ATLÁNTIDA', kurz: 'ATLÁNTIDA', text: '¡A TODAS LAS FLECHAS!', ansage: '¡La ciudad hundida de la Atlántida!', wert: 2000000, kugeln: 4, retter: 20, licht: 'lAtlantis' },
      extra: { nach: 10, schuss: 'orbit', licht: 'lExtra', text: 'EN EL PASILLO IZQUIERDO' },
      kickback: { licht: 'lKick' },
      bonusLichter: ['lX2', 'lX3', 'lX4', 'lX5'],
      modusLichter: ['lM1', 'lM2', 'lM3', 'lM4', 'lM5', 'lM6'],
      jackpotLicht: 'lJackpot', retterLicht: 'lNochmal', modusFarbe: '#7affe0',
      bonus: [
        { name: 'MEDUSAS', z: 'bumper', wert: 500 },
        { name: 'RAMPAS', z: 'rampen', wert: 10000 },
        { name: 'TURBINA', z: 'spins', wert: 100 },
        { name: 'COMBOS', z: 'kombos', wert: 25000 },
        { name: 'INMERSIONES', z: 'modi', wert: 100000 }
      ],
      texte: {
        start: '¡A sumergirse!',
        sperreName: 'OSTRA', sperreAuf: 'OSTRA ABIERTA', sperreAuf2: 'TIRA A LA OSTRA', sperreAnsage: '¡La ostra está abierta!',
        kugelGesperrt: 'PERLA EN LA OSTRA', sperreSag: 'Perla en la ostra',
        modusAuf: 'ESCOTILLA ABIERTA', modusAuf2: '¡A LA CÁMARA DE BUCEO!', modusAnsage: '¡La escotilla está abierta!',
        finaleAuf: 'ATLÁNTIDA A LA VISTA', finaleAuf2: '¡A LA CÁMARA DE BUCEO!', finaleAnsage: '¡La Atlántida a la vista! ¡A la cámara de buceo!',
        superWo: '¡EN LA CÁMARA DE BUCEO!',
        finaleWeg: 'La Atlántida a la vista: tira a la cámara de buceo del submarino (arriba a la izquierda) y vas a la Atlántida con 4 bolas.',
        modusWeg2: 'La escotilla está abierta: ¡tira a la cámara de buceo del submarino (arriba a la izquierda)!',
        modusWeg: 'Derriba las 3 dianas de escotilla en la proa del submarino (arriba a la izquierda).',
        sperreWeg2: 'La ostra está abierta: ¡tira dentro, a la derecha!',
        sperreWeg: 'Dale a las 3 perlas de la derecha y se abrirá la ostra.',
        extraWeg: 'La bola extra te espera: ¡tira al pasillo izquierdo (turbina)!',
        bahnenWeg: 'Enciende las 3 burbujas de arriba (pasa por los carriles)',
        komboWeg: 'acierta rampas y pasillo izquierdo uno tras otro'
      },
      hilfe: [
        '🌊 ¡Bienvenidos al Mar Profundo! Objetivo: hacer todos los puntos que puedas; tienes 3 bolas.',
        '🕹️ Aquí hay un tercer flipper a la derecha. Se mueve junto con el flipper derecho: con él le das a la ostra o tiras de vuelta al centro.',
        '🫧 Arriba: pasa por los 3 carriles de burbujas y sube tu bonus (hasta ×5). Cada toque de flipper mueve las luces. Al lanzar, un carril parpadea rápido: si entras justo en ese, ¡te llevas el tiro maestro!',
        '🪼 Las medusas son bumpers: cada golpe da puntos. Después de 50 golpes valen cinco veces más.',
        '⚪ Dale a las 3 perlas de la derecha y se abre la ostra. 3 bolas en la ostra = CANTO DE BALLENAS: ¡multiball con 3 bolas! Jackpots en ambas rampas y en el pasillo izquierdo, y luego el súper jackpot en la cámara de buceo.',
        '🤿 Derriba las 3 dianas de escotilla en la proa del submarino y tira a la cámara de buceo: empieza una inmersión – Baile de Medusas, Turbina, Salto del Delfín, Inmersión, Alerta Tiburón o Caza de Perlas.',
        '🏛️ ¿Completaste las 6? Entonces te espera en la cámara de buceo la ATLÁNTIDA: 4 bolas, y cada flecha de color da muchísimos puntos.',
        '🔁 Combo: acierta rampas y pasillo izquierdo uno tras otro. ⭐ Después de 10 rampas se enciende la bola extra en el pasillo izquierdo.',
        '🛟 Kickback: a la izquierda del todo, un resorte devuelve tu bola al juego mientras KICK esté encendido. Después del lanzamiento, la luz RESCATE salva tu bola unos segundos.',
        '⚠️ Sacudir ayuda, pero si te pasas: TILT, y pierdes la bola.'
      ]
    }
  };
  FH.mitGrund(T, { spinnerL: 'turbine', ohneSchraege: true, farben: { orbit: '#a8f0ff', bonus: '#7affe0' } });
  T.regeln.alleLichter = T.lichter.map(function (L) { return L.id; });
  FH.oberdeck(T, { titel: 'Arrecife de Coral', auf: 'al Arrecife de Coral', name: 'ARRECIFE DE CORAL', farbe: '#7af0d0', sym: '🐙', kasten: [116, 644, 236, 824], grube: [392, 676], lochName: 'Cofre del Kraken' });
  FH.tisch(T);
})(window.FlipperHalle = window.FlipperHalle || {});
